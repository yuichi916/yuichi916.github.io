# -*- coding: utf-8 -*-
# ツナラベ！ 終章（ユイと 2 戦・本気・結末・解禁）の通しの確認（実画面・Python Playwright、channel="chrome"）。
# ※ 2026-11-26 物語を「あと十二段」（24 話・結末 3）に作り直したので、この確認は旧物語（hf1・hf2・rf1・rf2）前提で通らない。役目は e2e_s1.py（route・resume・legacy）と story.test.mjs が引き継いだ。
# ※ 2026-11-28 honki_input（本気の 2 秒の操作を持ち越さない）は、12 話を使う形で e2e_s1.py の honki_input に移した。
# 使い方: python _dev/tsunagu-naraberu/serve.py & python _dev/tsunagu-naraberu/e2e_m5.py <出力の場所> [名前の絞り込み]
# 確かめること:
#  third_speaker  終章 1 の会話: 右の立ち絵がりん → ユイに入れ替わる（名前と絵が食い違わない）
#  honki_time     終章 2: 90 秒で一度だけ本気（2 秒止まる・せりふの箱が出る・そのあと進む・曲がピンチの曲）
#  honki_danger   ユイの盤が危なくなったら本気。やり直した試合でも一度だけ
#  honki_pause    本気の間に一時停止しても、戻れば続きから動く
#  ending_one     片方だけ終えた: その道すじの結末 → 選ぶ画面に案内、もう一人の札が目立つ
#  ending_true    両方終えた: 本当の結末 2 場面 → ユイが使える（CPU 戦の一覧に 2 枚・試合ができる）。もう一度終えても結末は出ない
#  old_save       3 話で終わっていた保存: 選ぶ画面は「終章から」、題名は「つづきから（終章）」
#  honki_input    本気の 2 秒とよーいの間の操作（はじく・クリック・右クリック）は、解けたあとに持ち越さない。コントローラーの Start で一時停止できる
#  ending_resume  本当の結末の途中で閉じた人は、選ぶ画面で札を選ぶと結末の続き（最初から）が出る
#  ad_race        結果の画面で「メニュー」の広告を待つ間に「つぎへ」を押しても、会話が裏に残らない
#  replay_done    全部終えた人が札を選ぶと、1 話から遊び直せる
import json
import os
import sys
import time
import traceback

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from e2e_m2a import BASE, new_page  # noqa: E402
from e2e_m4 import PC, PHONE, done, report, talk, to_match  # noqa: E402

OUT = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] else 'e2e_m5_out'
ONLY = sys.argv[2] if len(sys.argv) > 2 else ''


def rt(ids, upto, is_done=False, losses=None):
    k = ids.index(upto) if upto else len(ids)
    return {'current': upto or ids[-1], 'cleared': ids[:k], 'losses': losses or {}, 'skipped': [], 'done': is_done, 'strong': False}


H, R = ['h1', 'h2', 'h3', 'hf1', 'hf2'], ['r1', 'r2', 'r3', 'rf1', 'rf2']
FULL = {'current': 'rf2', 'cleared': R, 'losses': {}, 'skipped': [], 'done': True, 'strong': False}


def with_save(pg, save, lang='ja'):
    pg.goto(f'{BASE}?lang={lang}')
    pg.wait_for_function('window.__tn', timeout=15000)
    pg.evaluate('(s) => { localStorage.clear(); localStorage.setItem("tn-story-v2", JSON.stringify(s)); localStorage.setItem("tn-settings-v2", "{}"); }', save)
    pg.reload()
    pg.wait_for_function('window.__tn && window.__tn.screen === "title"', timeout=15000)


def start(pg, route, sid):
    pg.evaluate(f"() => {{ window.__tn.startStory('{route}', '{sid}'); }}")
    pg.wait_for_function('window.__tn.screen === "story"', timeout=8000)


def base_save(upto='hf1', rin=None, seen=False):
    return {'v': 2, 'last': 'hinata', 'seenTrue': seen, 'routes': {'hinata': rt(H, upto), 'rin': rin or rt(R, 'r1')}}


WIN = """() => { const m = window.__tn.match, b = m.players[1].board; m.rescues[1] = 0;
  if (b.grid) { for (let y = 1; y < 13; y++) for (let x = 0; x < 6; x++) b.grid[y][x] = 1 + ((x + y * 2) % 4); b.piece = null; b.phase = 'spawn'; }
  else { for (let y = 12; y < 24; y++) for (let x = 0; x < 6; x++) { const i = y * 6 + x; b.C[i] = 1 + ((x + y * 2) % 5); b.S[i] = 0; b.Gd[i] = 0; } b.grace = 1; b.stop = 0; }
  window.__tn.advance(3); return m.result; }"""
LOSE = """() => { const m = window.__tn.match, b = m.players[0].board; m.rescues[0] = 0;
  for (let y = 1; y < 13; y++) for (let x = 0; x < 6; x++) b.grid[y][x] = 1 + ((x + y * 2) % 4); b.piece = null; b.phase = 'spawn'; window.__tn.advance(3); return m.result; }"""
HK = 'window.__tn.story.honki'


def win_now(pg, touch=False):
    pg.evaluate(WIN)
    pg.wait_for_function('window.__tn.screen === "result"', timeout=8000)
    pg.wait_for_timeout(200)
    (pg.tap if touch else pg.click)('#btnStoryNext')
    pg.wait_for_function('window.__tn.screen === "story"', timeout=8000)


def right_img(pg):
    return pg.evaluate("(() => { const i = document.querySelector('#story .stp.r'); return { src: i.src.split('/chara/')[1], vis: i.style.visibility !== 'hidden', name: document.querySelector('#story .stname').textContent }; })()")


def run_third(browser, out):
    rep = report('third_speaker')
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, PC)
    try:
        with_save(pg, base_save('hf1'))
        start(pg, 'hinata', 'hf1')
        pg.wait_for_timeout(400)
        seen = []
        for _ in range(4):
            pg.wait_for_timeout(350)
            seen.append(right_img(pg))
            if len(seen) == 3:
                pg.screenshot(path=os.path.join(out, 'third_yui.png'))
            if len(seen) < 4:
                pg.click('#story .sttext')
        rep['notes'].append(json.dumps(seen, ensure_ascii=False))
        want = ['rin/', 'rin/', 'yui/', 'yui/']
        for s, w in zip(seen, want):
            if not (s['src'] or '').startswith(w) or not s['vis']:
                fail(f'right portrait {s} (want {w})')
        if [s['name'] for s in seen] != ['りん', 'ひなた', 'ユイ', 'ひなた']:
            fail(f"names {[s['name'] for s in seen]}")
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        pg.screenshot(path=os.path.join(out, 'third_zz.png'))
    return done(rep, ctx, errs)


def to_honki_match(pg, touch=False, route='hinata', sid='hf2'):
    start(pg, route, sid)
    to_match(pg, touch)
    pg.wait_for_function('window.__tn.match && window.__tn.match.frame > 20', timeout=8000)


def run_honki_time(browser, out):
    rep = report('honki_time')
    fail = rep['fails'].append
    for size, lang in [(PC, 'ja'), (PHONE, 'en')]:
        ctx, pg, errs = new_page(browser, size)
        try:
            with_save(pg, base_save('hf2'), lang)
            to_honki_match(pg, size[3])
            if pg.evaluate(HK + '.done'):
                fail('honki at the start')
            pg.evaluate('window.__tn.match.frame = 90 * 60 - 20')
            pg.wait_for_function(HK + '.done', timeout=5000)
            pg.wait_for_timeout(500)
            f0 = pg.evaluate('window.__tn.match.frame')
            box = pg.evaluate("(() => { const e = document.getElementById('honkiBox'); const r = e.getBoundingClientRect(); return { on: !e.hidden, text: e.textContent.trim(), l: r.left, r: r.right, t: r.top, b: r.bottom, W: innerWidth }; })()")
            pg.screenshot(path=os.path.join(out, f'honki_{size[0]}_{lang}.png'))
            pg.wait_for_timeout(700)
            f1 = pg.evaluate('window.__tn.match.frame')
            pg.wait_for_function(f'window.__tn.match.frame > {f1} + 20', timeout=5000)
            off = pg.evaluate("document.getElementById('honkiBox').hidden")
            info = pg.evaluate("({ mul: window.__tn.match.attackMul(1), bgm: window.__tn.audio.bgmName, hk: window.__tn.story.honki })")
            rep['notes'].append(f'{size[0]} {lang}: {box} frames {f0}->{f1} {info}')
            if not box['on'] or len(box['text']) < 5 or box['l'] < 0 or box['r'] > box['W'] + 1:
                fail(f'honki box {box}')
            if f1 != f0:
                fail(f'the boards ran during honki ({f0} -> {f1})')
            if not off:
                fail('the honki box stayed')
            if info['bgm'] != 'pinch':
                fail(f"bgm {info['bgm']} (want pinch)")
            # 二度は起きない
            pg.evaluate('window.__tn.match.frame = 100 * 60')
            pg.wait_for_timeout(500)
            if pg.evaluate(HK + '.count') != 1:
                fail('honki happened twice')
        except Exception as e:  # noqa: BLE001
            fail(f'{size[0]} {lang} exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
            pg.screenshot(path=os.path.join(out, f'honki_{size[0]}_zz.png'))
        done(rep, ctx, errs)
    return rep


def run_honki_danger(browser, out):
    rep = report('honki_danger')
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, PC)
    try:
        with_save(pg, base_save('hf2'))
        to_honki_match(pg)
        for k in range(2):
            pg.evaluate('() => { window.__tn.match.frame = 25 * 60; const g = window.__tn.match.players[1].board.grid; for (let k = 0; k < 42; k++) g[12 - Math.floor(k / 6)][k % 6] = 6; }')
            pg.wait_for_function(HK + '.done', timeout=5000)
            pg.wait_for_timeout(2600)
            pg.evaluate(LOSE)
            pg.wait_for_function('window.__tn.screen === "result"', timeout=6000)
            pg.click('#btnStoryRetry')
            pg.wait_for_function('window.__tn.screen === "play" && window.__tn.story.phase === "match" && !window.__tn.match.result && window.__tn.match.frame > 20', timeout=12000)
            if pg.evaluate(HK + '.done'):
                fail(f'honki state stayed after retry {k + 1}')
        rep['notes'].append('danger twice ok')
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        pg.screenshot(path=os.path.join(out, 'honki_danger_zz.png'))
    return done(rep, ctx, errs)


def run_honki_pause(browser, out):
    rep = report('honki_pause')
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, PC)
    try:
        with_save(pg, base_save('hf2'))
        to_honki_match(pg)
        pg.evaluate('window.__tn.match.frame = 90 * 60')
        pg.wait_for_function(HK + '.done', timeout=5000)
        pg.wait_for_timeout(400)
        pg.keyboard.press('p')
        pg.wait_for_function('window.__tn.screen === "pause"', timeout=3000)
        vis = pg.evaluate("!document.getElementById('honkiBox').hidden && getComputedStyle(document.getElementById('honkiBox')).display !== 'none'")
        pg.screenshot(path=os.path.join(out, 'honki_pause.png'))
        if vis:
            fail('the honki box is over the pause menu')
        pg.wait_for_timeout(2600)
        pg.keyboard.press('p')
        pg.wait_for_function('window.__tn.screen === "play"', timeout=3000)
        f0 = pg.evaluate('window.__tn.match.frame')
        pg.wait_for_function(f'window.__tn.match.frame > {f0} + 30', timeout=6000)
        # メニューへ戻って別の試合をしても、止まったままにならない
        pg.evaluate('window.__tn.match.frame = 90 * 60')
        pg.evaluate("() => { window.__tn.openScreen('menu'); window.__tn.settings.mode = 'cpu'; window.__tn.startMatch(); }")
        pg.wait_for_function('window.__tn.screen === "play" && window.__tn.match.frame > 30', timeout=8000)
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        pg.screenshot(path=os.path.join(out, 'honki_pause_zz.png'))
    return done(rep, ctx, errs)


def names_until_pick(pg, touch=False, limit=30):
    out = []
    for _ in range(limit):
        if pg.evaluate('window.__tn.screen') != 'story':
            break
        pg.wait_for_timeout(240)
        out.append(pg.evaluate("document.querySelector('#story .sttext').textContent"))
        (pg.tap if touch else pg.click)('#story .sttext')
        pg.wait_for_timeout(120)
    return out


def run_ending_one(browser, out):
    rep = report('ending_one')
    fail = rep['fails'].append
    for size, lang in [(PHONE, 'ja'), (('small', 360, 640, True), 'en'), (PC, 'en')]:
        ctx, pg, errs = new_page(browser, size)
        try:
            with_save(pg, base_save('hf2'), lang)
            to_honki_match(pg, size[3])
            win_now(pg, size[3])
            lines = names_until_pick(pg, size[3])
            if lang == 'ja' and (not any('片づけは両方の派で' in x for x in lines) or any('ツナラベ' in x for x in lines)):
                fail(f'the route ending did not play (or the true one did): {lines}')
            if lang == 'en' and not any('Both sides clean up together' in x for x in lines):
                fail(f'the route ending did not play in English: {lines}')
            pg.wait_for_function('window.__tn.screen === "heroPick"', timeout=8000)
            pg.wait_for_timeout(300)
            info = pg.evaluate("""() => { const n = document.getElementById('pickNote'); const r = n.getBoundingClientRect(); const cards = [...document.querySelectorAll('.herocard')].map(c => c.getBoundingClientRect());
              return { text: n.hidden ? '' : n.textContent, toast: document.getElementById('toast').classList.contains('on'), over: cards.some(c => r.bottom > c.top + 1 && r.top < c.bottom - 1),
                next: [...document.querySelectorAll('.herocard.next')].map(c => c.dataset.hero), focus: document.activeElement && document.activeElement.dataset.hero || null,
                prog: document.querySelector('[data-hero=hinata] .prog').textContent, out: r.left < -1 || r.right > innerWidth + 1 }; }""")
            pg.screenshot(path=os.path.join(out, f'ending_one_{size[0]}_{lang}.png'))
            rep['notes'].append(f'{size[0]} {lang}: {info}')
            if not info['text'] or info['over'] or info['out'] or info['toast'] or info['next'] != ['rin'] or info['prog'] not in ('クリア', 'Cleared'):
                fail(f'{size[0]} {lang}: {info}')
            if not size[3] and info['focus'] != 'rin':
                fail(f"focus is on {info['focus']} (want rin)")
        except Exception as e:  # noqa: BLE001
            fail(f'{size[0]} {lang} exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
            pg.screenshot(path=os.path.join(out, f'ending_one_{size[0]}_zz.png'))
        done(rep, ctx, errs)
    return rep


def run_ending_true(browser, out):
    rep = report('ending_true')
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, PC)
    try:
        with_save(pg, base_save('hf2', rin=FULL))
        to_honki_match(pg)
        win_now(pg)
        lines = names_until_pick(pg)
        rep['notes'].append(f'{len(lines)} lines')
        if not any('それにしよう' in x for x in lines) or not any('ツナラベ、いっくよ' in x for x in lines):
            fail(f'the true ending did not play: {lines}')
        pg.wait_for_function('window.__tn.screen === "heroPick"', timeout=8000)
        pg.wait_for_timeout(300)
        note = pg.evaluate("document.getElementById('pickNote').textContent")
        pg.screenshot(path=os.path.join(out, 'ending_true_pick.png'))
        if 'ユイ' not in note:
            fail(f'note {note}')
        # ユイが一覧に並び、試合ができる
        pg.evaluate("() => { window.__tn.settings.mode = 'cpu'; window.__tn.openScreen('setup'); }")
        pg.wait_for_timeout(500)
        cards = pg.evaluate("[...document.querySelectorAll('.cards[data-player=\"0\"] .ccard')].map(c => c.dataset.set)")
        pg.screenshot(path=os.path.join(out, 'ending_true_setup.png'))
        if cards != [f'char:0:{i}' for i in ['hinata', 'momo', 'yuiT', 'rin', 'suzu', 'yuiN']]:
            fail(f'cards {cards}')
        pg.click('[data-set="char:0:yuiT"]'); pg.wait_for_timeout(200)
        pg.click('[data-set="char:1:yuiN"]'); pg.wait_for_timeout(200)
        pg.click('#btnGo')
        pg.wait_for_function('window.__tn.screen === "play" && window.__tn.match.frame > 20', timeout=12000)
        kinds = pg.evaluate('window.__tn.match.players.map(p => p.kind)')
        pg.wait_for_timeout(600)
        pg.screenshot(path=os.path.join(out, 'ending_true_match.png'))
        if kinds != ['tsunagu', 'naraberu']:
            fail(f'kinds {kinds}')
        # CPU 戦のユイでは本気にならない
        pg.evaluate('window.__tn.match.frame = 91 * 60')
        pg.wait_for_timeout(600)
        if pg.evaluate(HK + '.count'):
            fail('honki in a CPU battle')
        # もう一度終えても、結末は出ない
        start(pg, 'hinata', 'hf2')
        to_match(pg)
        pg.wait_for_function('window.__tn.match && window.__tn.match.frame > 20', timeout=8000)
        win_now(pg)
        again = names_until_pick(pg)
        pg.wait_for_function('window.__tn.screen === "heroPick"', timeout=8000)
        if any('それにしよう' in x for x in again) or len(again) > 5:
            fail(f'the ending played again: {again}')
        # 戦績にユイの 2 行
        pg.evaluate("() => window.__tn.openScreen('records')")
        rows = pg.evaluate("[...document.querySelectorAll('#recBody .rtable:last-of-type th')].map(t => t.textContent)")
        if not any('ユイ' in x and 'つなぐ派' in x for x in rows) or not any('ユイ' in x and 'ならべる派' in x for x in rows):
            fail(f'records rows {rows}')
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        pg.screenshot(path=os.path.join(out, 'ending_true_zz.png'))
    return done(rep, ctx, errs)


def run_old_save(browser, out):
    rep = report('old_save')
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, PC)
    try:
        old = {'v': 2, 'last': 'rin', 'routes': {'hinata': {'current': 'h1', 'cleared': [], 'losses': {}, 'skipped': [], 'done': False},
                                                 'rin': {'current': 'r3', 'cleared': ['r1', 'r2', 'r3'], 'losses': {}, 'skipped': [], 'done': True}}}
        with_save(pg, old)
        cont = pg.evaluate("[document.getElementById('btnContinue').hidden, document.getElementById('btnContinue').textContent]")
        pg.evaluate("() => window.__tn.openScreen('menu')")
        pg.wait_for_timeout(200)
        sub = pg.evaluate("document.getElementById('menuStorySub').textContent")
        pg.click('[data-menu="story"]')
        pg.wait_for_function('window.__tn.screen === "heroPick"', timeout=5000)
        prog = pg.evaluate("document.querySelector('[data-hero=rin] .prog').textContent")
        rep['notes'].append(f'{cont} {sub} {prog}')
        if cont != [False, 'つづきから（終章）'] or sub != 'つづきから（終章）' or prog != '終章から':
            fail(f'{cont} {sub} {prog}')
        pg.click('[data-hero="rin"]')
        pg.wait_for_function('window.__tn.screen === "story" && window.__tn.story.stage === "rf1"', timeout=5000)
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        pg.screenshot(path=os.path.join(out, 'old_save_zz.png'))
    return done(rep, ctx, errs)


def run_honki_input(browser, out):
    rep = report('honki_input')
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, PHONE)
    cdp = ctx.new_cdp_session(pg)
    try:
        with_save(pg, base_save('hf2'))
        to_honki_match(pg, True)
        pg.evaluate('window.__tn.match.frame = 90 * 60')
        pg.wait_for_function(HK + '.done', timeout=5000)
        B = pg.evaluate('window.__tn.boardBox(0)')
        id0 = pg.evaluate('window.__tn.match.players[0].board.pieceId')
        x, y = B['X'] + 3 * B['s'], B['Y'] + 4 * B['s']
        for _ in range(4):   # 下へはじく
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
            for k in range(1, 5):
                cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y + k * B['s'] * 0.8}]})
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            pg.wait_for_timeout(60)
        left = pg.evaluate(HK + '.left')
        pg.wait_for_function(HK + '.left <= 0', timeout=5000)
        pg.wait_for_timeout(350)
        id1 = pg.evaluate('window.__tn.match.players[0].board.pieceId')
        rep['notes'].append(f'left {left:.2f} after the flicks, pieceId {id0} -> {id1}')
        if left <= 0.2:
            fail('the flicks were too slow to test')
        if id1 - id0 > 1:
            fail(f'flicks during honki dropped {id1 - id0} pairs')
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        pg.screenshot(path=os.path.join(out, 'honki_input_zz.png'))
    done(rep, ctx, errs)
    # マウス（つなぐ派: 左クリックで落とす・右クリックで回す）と、コントローラーの Start
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fakepad.js'), encoding='utf-8') as f:
        init = f.read()
    ctx, pg, errs = new_page(browser, PC, init)
    try:
        with_save(pg, base_save('hf2'))
        to_honki_match(pg)
        pg.evaluate('window.__tn.match.frame = 90 * 60')
        pg.wait_for_function(HK + '.done', timeout=5000)
        B = pg.evaluate('window.__tn.boardBox(0)')
        id0 = pg.evaluate('window.__tn.match.players[0].board.pieceId')
        for _ in range(3):
            pg.mouse.click(B['X'] + 4.5 * B['s'], B['Y'] + 6 * B['s'], button='right')
        pg.mouse.click(B['X'] + 4.5 * B['s'], B['Y'] + 6 * B['s'])
        pg.evaluate('window.__fakePad.press(9)'); pg.wait_for_timeout(120); pg.evaluate('window.__fakePad.release(9)')
        pg.wait_for_timeout(120)
        sc = pg.evaluate('window.__tn.screen')
        if sc != 'pause':
            fail(f'Start did not pause during honki ({sc})')
        else:
            pg.keyboard.press('p')
            pg.wait_for_function('window.__tn.screen === "play"', timeout=3000)
        pg.wait_for_function(HK + '.left <= 0', timeout=5000)
        pg.wait_for_timeout(350)
        id1 = pg.evaluate('window.__tn.match.players[0].board.pieceId')
        rot = pg.evaluate('window.__tn.match.players[0].board.piece && window.__tn.match.players[0].board.piece.rot')
        rep['notes'].append(f'mouse: pieceId {id0} -> {id1}, rot {rot}')
        if id1 != id0 or rot not in (0, None):
            fail(f'mouse input during honki carried over (pieceId {id0} -> {id1}, rot {rot})')
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        pg.screenshot(path=os.path.join(out, 'honki_input2_zz.png'))
    return done(rep, ctx, errs)


def run_ending_resume(browser, out):
    rep = report('ending_resume')
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, PC)
    try:
        save = {'v': 2, 'last': 'hinata', 'seenTrue': False, 'routes': {'hinata': {'current': 'hf2', 'cleared': H, 'losses': {}, 'skipped': [], 'done': True, 'strong': False}, 'rin': FULL}}
        with_save(pg, save)
        pg.evaluate("() => window.__tn.openScreen('menu')")
        pg.click('[data-menu="story"]')
        pg.wait_for_function('window.__tn.screen === "heroPick"', timeout=5000)
        pg.click('[data-hero="rin"]')
        pg.wait_for_function('window.__tn.screen === "story"', timeout=5000)
        lines = names_until_pick(pg)
        rep['notes'].append(f'{len(lines)} lines')
        if not any('ツナラベ、いっくよ' in x for x in lines):
            fail(f'the pending true ending did not play: {lines}')
        pg.wait_for_function('window.__tn.screen === "heroPick"', timeout=8000)
        if 'ユイ' not in pg.evaluate("document.getElementById('pickNote').textContent"):
            fail('no unlock note')
        if not pg.evaluate('window.__tn.story.progress.seenTrue'):
            fail('seenTrue not saved')
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        pg.screenshot(path=os.path.join(out, 'ending_resume_zz.png'))
    return done(rep, ctx, errs)


def run_ad_race(browser, out):
    rep = report('ad_race')
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, PC)
    try:
        pg.goto(f'{BASE}?pgmock=1&pglang=en')
        pg.wait_for_function('window.__tn && window.__tn.screen === "heroPick"', timeout=15000)
        pg.evaluate('(s) => { localStorage.setItem("pgmock:tn-story-v2", JSON.stringify(s)); localStorage.setItem("pgmock:tn-settings-v2", "{}"); }', base_save('h2'))
        pg.reload()
        pg.wait_for_function('window.__tn && window.__tn.screen === "title"', timeout=15000)
        start(pg, 'hinata', 'h2')
        to_match(pg)
        pg.wait_for_function('window.__tn.match && window.__tn.match.frame > 20', timeout=8000)
        pg.evaluate(WIN)
        pg.wait_for_function('window.__tn.screen === "result"', timeout=8000)
        pg.wait_for_timeout(200)
        # メニュー（広告が開くまで 0.4 秒）→ すぐ つぎへ
        pg.evaluate("() => { const menu = [...document.querySelectorAll('#result button')].find(b => /menu/i.test(b.id) || /Menu/.test(b.textContent)); menu.click(); document.getElementById('btnStoryNext').click(); }")
        pg.wait_for_timeout(3600)
        info = pg.evaluate("({ sc: window.__tn.screen, stage: window.__tn.story.stage, log: window.__pgLog.filter(l => l.type === 'interstitial').length })")
        rep['notes'].append(str(info))
        if info['sc'] != 'menu':
            fail(f'expected the menu, got {info}')
        # メニューでキーが効く（会話が裏でキーを取っていない）
        pg.keyboard.press('ArrowDown'); pg.wait_for_timeout(100)
        pg.evaluate("() => { window.__enter = 0; document.activeElement && document.activeElement.addEventListener('click', () => { window.__enter++; }, { once: true }); }")
        pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
        if not pg.evaluate('window.__enter'):
            fail('Enter in the menu was swallowed')
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        pg.screenshot(path=os.path.join(out, 'ad_race_zz.png'))
    return done(rep, ctx, errs)


def run_replay_done(browser, out):
    rep = report('replay_done')
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, PC)
    try:
        save = {'v': 2, 'last': 'rin', 'seenTrue': True, 'routes': {'hinata': {'current': 'hf2', 'cleared': H, 'losses': {}, 'skipped': [], 'done': True, 'strong': False}, 'rin': FULL}}
        with_save(pg, save)
        pg.evaluate("() => window.__tn.openScreen('menu')")
        pg.click('[data-menu="story"]')
        pg.wait_for_function('window.__tn.screen === "heroPick"', timeout=5000)
        pg.click('[data-hero="hinata"]')
        pg.wait_for_function('window.__tn.screen === "story" && window.__tn.story.stage === "h1"', timeout=5000)
        p = pg.evaluate('window.__tn.story.progress.routes.hinata')
        if not p['done'] or p['cleared'] != H:
            fail(f'replaying lost the progress: {p}')
        if not pg.evaluate("(() => { window.__tn.openScreen('setup'); return document.querySelectorAll('.cards[data-player=\"0\"] .ccard').length; })()") == 6:
            fail('Yui was locked again')
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        pg.screenshot(path=os.path.join(out, 'replay_done_zz.png'))
    return done(rep, ctx, errs)


def main():
    os.makedirs(OUT, exist_ok=True)
    runs = [('third_speaker', run_third), ('honki_time', run_honki_time), ('honki_danger', run_honki_danger), ('honki_pause', run_honki_pause),
            ('ending_one', run_ending_one), ('ending_true', run_ending_true), ('old_save', run_old_save),
            ('honki_input', run_honki_input), ('ending_resume', run_ending_resume), ('ad_race', run_ad_race), ('replay_done', run_replay_done)]
    bad = []
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome', headless=True, args=['--autoplay-policy=no-user-gesture-required'])
        for key, fn in runs:
            if ONLY and ONLY not in key:
                continue
            t0 = time.time()
            rep = fn(browser, OUT)
            print(f"{key}: {'PASS' if not rep['fails'] else 'FAIL'} ({time.time() - t0:.1f}s) {rep['notes']}", flush=True)
            for f in rep['fails']:
                print('   - ' + f, flush=True)
            if rep['fails']:
                bad.append(key)
        browser.close()
    print('ALL PASS' if not bad else f'FAILED: {bad}', flush=True)
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
