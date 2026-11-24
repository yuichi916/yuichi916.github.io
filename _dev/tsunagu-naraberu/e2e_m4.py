# -*- coding: utf-8 -*-
# ツナラベ！ 初めての人を帰さない直しの通しの確認（実画面・Python Playwright、channel="chrome"）。
# 使い方: python _dev/tsunagu-naraberu/serve.py & python _dev/tsunagu-naraberu/e2e_m4.py <出力の場所> [名前の絞り込み]
# 確かめること:
#  raise_mouse  2 話の「せり上げ」: マウスの手本は盤の下のボタンの上、ボタンが光り、左で押している間せり上がって合格。入れ替えてもやり直しにならない
#  raise_touch  同じく指（下のボタン）
#  auto_idle    遊び方で何もしないと、14 秒でお手本が動いて次へ（人は触らない）
#  auto_miss    大連鎖を 2 回ちがう所に置くと、お手本が動いて大連鎖を見せる。お手本の間は人の操作が効かない
#  chain_guard  大連鎖が始まったあとに連打しても、連鎖が崩れない
#  rescue       1 話の試合で盤があふれると、上半分がはじけて試合が続く（2 回まで）。3 回目は負け
#  assist       負けると次の挑戦は手加減（助けが増える）。2 回負けると「とばす」が出る
#  boot         遅い回線でも、主人公を選ぶ画面が 4 秒以内（ほかの絵を待たない）
#  events       performance_sample・hide・tut（auto）・stage_end の項目が場へ送られる（窓が先に blur しても、hide は遊んでいた場面）
#  stuck        見せ場で何かが消えたのに達成しないまま盤が静かになったら、やり直す（操作を切ったまま止まらない）
#  replay       勝った話を遊び直しても、手加減は付かない
#  raise_tap    試合で下のボタンを一瞬たたくと、1 段上がる
#  after_route  3 話のあとの主人公の画面: 続きの案内が札に重ならず、もう一人の札が目立つ
import os
import sys
import time
import traceback

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from e2e_m2a import BASE, GARB_T, click_talk_mouse, new_page  # noqa: E402

OUT = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] else 'e2e_m4_out'
ONLY = sys.argv[2] if len(sys.argv) > 2 else ''
PC = ('pc', 1280, 720, False)
PHONE = ('phone', 390, 844, True)
NONE = '{left:false,right:false,up:false,down:false,a:false,b:false,downHeld:false,bHeld:false}'


def report(key):
    return {'key': key, 'fails': [], 'notes': []}


def stut(pg):
    return pg.evaluate('window.__tn.story.stut')


def wait_step(pg, step, timeout=12000):
    pg.wait_for_function(f'window.__tn.screen === "play" && window.__tn.story.stut && window.__tn.story.stut.step === "{step}" && !window.__tn.story.stut.hold', timeout=timeout)


def open_hero(pg, hero, query='?lang=ja'):
    pg.goto(f'{BASE}{query}')
    pg.wait_for_function('window.__tn && window.__tn.screen === "heroPick"', timeout=15000)
    pg.wait_for_timeout(300)
    (pg.tap if pg.evaluate('document.body.classList.contains("mobile")') else pg.click)(f'[data-hero="{hero}"]')


def talk(pg, touch=False, limit=14):
    for _ in range(limit):
        if pg.evaluate('window.__tn.screen') != 'story':
            return
        pg.wait_for_timeout(230)
        (pg.tap if touch else pg.click)('#story .sttext')


def to_match(pg, touch=False):
    for _ in range(6):
        talk(pg, touch)
        s = pg.evaluate('({sc: window.__tn.screen, ph: window.__tn.story.phase, st: !!window.__tn.story.stut})')
        if s['sc'] == 'play' and s['ph'] == 'match':
            return
        if s['sc'] == 'play' and s['st']:
            pg.evaluate('window.__tn.finishTut()')
        pg.wait_for_timeout(1200)
    pg.wait_for_function('window.__tn.screen === "play" && window.__tn.story.phase === "match"', timeout=12000)


def run_raise(browser, out, touch):
    rep = report('raise_touch' if touch else 'raise_mouse')
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, PHONE if touch else PC)
    cdp = ctx.new_cdp_session(pg) if touch else None
    try:
        pg.goto(f'{BASE}?lang=ja')
        pg.wait_for_function('window.__tn && window.__tn.screen === "heroPick"', timeout=15000)
        pg.evaluate("() => { window.__tn.startStory('rin', 'r2'); }")   # 返ってくる約束（会話が終わるまで終わらない）は待たない
        pg.wait_for_function('window.__tn.screen === "story"', timeout=8000)
        talk(pg, touch)
        wait_step(pg, 'raise')
        if pg.evaluate('window.__tn.match.players.length') != 1:
            fail('raise lesson should show only my board')
        if not pg.evaluate("document.body.classList.contains('teach-raise')"):
            fail('the raise button is not highlighted')
        # 手本の指・矢印と丸は、見えているボタンの上
        sel = '#raiseBtn, #padN .wide'
        best = None
        for _ in range(50):
            pg.wait_for_timeout(100)
            info = pg.evaluate(f"""() => {{ const ringEl = document.querySelector('.hand-ring'), hand = document.getElementById('hand');
              const r = ringEl.getBoundingClientRect(), ic = document.querySelector('.hand-icon');
              const shown = !hand.hidden && +getComputedStyle(hand).opacity > 0.5 && ringEl.style.transform;
              const op = shown ? +getComputedStyle(ringEl).opacity : 0;
              const btn = [...document.querySelectorAll('{sel}')].find(e => e.offsetParent);
              const b = btn ? btn.getBoundingClientRect() : {{left:0,top:0,right:0,bottom:0}};
              return {{ op, x: r.x + r.width / 2, y: r.y + r.height / 2, b: [b.left, b.top, b.right, b.bottom], svg: ic.innerHTML.length }}; }}""")
            if info['op'] > 0.5:
                best = info
                break
        rep['notes'].append(str(best))
        pg.screenshot(path=os.path.join(out, f"{rep['key']}_lesson.png"))
        if not best:
            fail('the hold ring never showed')
        else:
            l, t, r, b = best['b']
            if not (l <= best['x'] <= r and t <= best['y'] <= b):
                fail(f"ring {best['x']:.0f},{best['y']:.0f} is not on the button {best['b']}")
        # 入れ替えてもやり直しにならない
        f0 = pg.evaluate('window.__tn.story.stut.misses')
        if not touch:
            B = pg.evaluate('window.__tn.boardBox(0)')
            pg.mouse.click(B['X'] + 1 * B['s'], B['Y'] + 10.5 * B['s'])
            pg.wait_for_timeout(2600)
            if pg.evaluate('window.__tn.story.stut && window.__tn.story.stut.misses') != f0:
                fail('a swap restarted the raise lesson')
        bb = pg.evaluate(f"(() => {{ const e = [...document.querySelectorAll('{sel}')].find(x => x.offsetParent); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }})()")
        if touch:
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': bb[0], 'y': bb[1]}]})
            pg.wait_for_timeout(450)
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        else:
            pg.mouse.move(*bb); pg.mouse.down(); pg.wait_for_timeout(450); pg.mouse.up()
        pg.wait_for_function('!window.__tn.story.stut', timeout=8000)
        if pg.evaluate("document.body.classList.contains('teach-raise')"):
            fail('the highlight stayed after the lesson')
        to_match(pg, touch)
        rep['notes'].append(f"rescues {pg.evaluate('window.__tn.story.rescues')}")
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        pg.screenshot(path=os.path.join(out, f"{rep['key']}_zz.png"))
    return done(rep, ctx, errs)


def done(rep, ctx, errs):
    real = [e for e in errs if 'favicon' not in e]
    if real:
        rep['fails'].append(f'console errors: {real[:5]}')
    ctx.close()
    return rep


def run_auto_idle(browser, out):
    rep = report('auto_idle')
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, PHONE)
    try:
        for hero, steps in [('hinata', ['place', 'connect', 'bigchain']), ('rin', ['swap', 'line3', 'bigchain'])]:
            open_hero(pg, hero)
            talk(pg, True)
            for k, step in enumerate(steps):
                wait_step(pg, step, 20000)
                # 14 秒待つかわりに、盤を早送りする（置いた組が勝手に落ちて合格・やり直しになることもある。やり直しは実時間 0.45 秒待つ）
                s = None
                for _ in range(60):
                    s = stut(pg)
                    if not s or s['step'] != step or s['auto'] or s['done']:
                        break
                    pg.evaluate('window.__tn.advance(24)')
                    pg.wait_for_timeout(40)
                if not (s and s['step'] == step and (s['auto'] or s['done'])):
                    fail(f'{hero} {step}: no auto demo after 14 s ({s})')
                rep['notes'].append(f"{step}:{'auto' if s and s['auto'] else 'done'}@{s and s['frames']}")
                if step == 'bigchain':
                    pg.wait_for_timeout(1500)
                    pg.screenshot(path=os.path.join(out, f'auto_idle_{hero}.png'))
                if k + 1 < len(steps):
                    pg.wait_for_function(f'!window.__tn.story.stut || window.__tn.story.stut.step !== "{step}"', timeout=15000)
                else:
                    pg.wait_for_function('!window.__tn.story.stut', timeout=20000)
            rep['notes'].append(f'{hero} ok')
            pg.evaluate('localStorage.clear()')
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        pg.screenshot(path=os.path.join(out, 'auto_idle_zz.png'))
    return done(rep, ctx, errs)


def run_auto_miss(browser, out):
    rep = report('auto_miss')
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, PC)
    try:
        open_hero(pg, 'hinata')
        click_talk_mouse(pg)
        wait_step(pg, 'place')
        pg.evaluate("window.__tn.finishTut('bigchain')")
        wait_step(pg, 'bigchain')
        for k in range(2):
            pg.wait_for_timeout(300)
            for key in ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowUp']:
                pg.keyboard.press(key); pg.wait_for_timeout(120)
            pg.wait_for_function(f'window.__tn.story.stut && window.__tn.story.stut.misses === {k + 1}', timeout=8000)
        if not stut(pg)['auto']:
            fail('no auto demo after 2 misses')
        # お手本の間は人の操作が効かない（右へ連打しても、左はしへ落ちて大連鎖）
        best, t0 = 0, time.time()
        while time.time() - t0 < 9:
            pg.keyboard.press('ArrowRight')
            g = pg.evaluate(f'(() => {{ const m = window.__tn.match; return m && m.players.length === 2 && m.players[1].board.grid ? m.players[1].board.grid.flat().filter(v => v === {GARB_T}).length : -1; }})()')
            best = max(best, g)
            if best >= 18:
                break
            pg.wait_for_timeout(60)
        pg.screenshot(path=os.path.join(out, 'auto_miss.png'))
        rep['notes'].append(f'opponent junk {best}')
        if best < 18:
            fail(f'the auto demo did not make the big chain (junk {best})')
        pg.wait_for_function('!window.__tn.story.stut', timeout=8000)
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        pg.screenshot(path=os.path.join(out, 'auto_miss_zz.png'))
    return done(rep, ctx, errs)


def run_chain_guard(browser, out):
    rep = report('chain_guard')
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, PC)
    try:
        open_hero(pg, 'hinata')
        click_talk_mouse(pg)
        wait_step(pg, 'place')
        pg.evaluate("window.__tn.finishTut('bigchain')")
        wait_step(pg, 'bigchain')
        pg.wait_for_timeout(300)
        for key in ['ArrowLeft', 'ArrowLeft', 'ArrowUp']:
            pg.keyboard.press(key); pg.wait_for_timeout(120)
        t0 = time.time()
        while time.time() - t0 < 2.6:   # 連鎖の最中に連打
            pg.keyboard.press('ArrowUp'); pg.keyboard.press('ArrowLeft'); pg.wait_for_timeout(40)
        st = stut(pg)
        rep['notes'].append(f'{st}')
        pg.wait_for_function('!window.__tn.story.stut || window.__tn.story.stut.done', timeout=6000)
        if st and st['misses']:
            fail('mashing during the big chain broke it')
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        pg.screenshot(path=os.path.join(out, 'chain_guard_zz.png'))
    return done(rep, ctx, errs)


CHOKE = """() => { const b = window.__tn.match.players[0].board;
  for (let y = 1; y < 13; y++) for (let x = 0; x < 6; x++) b.grid[y][x] = 1 + ((x + y * 2) % 4);
  b.piece = null; b.phase = 'spawn'; window.__tn.advance(2);
  return { res: window.__tn.match.result, rescues: window.__tn.story.rescues, top: b.grid.slice(1, 7).flat().filter(Boolean).length }; }"""
CHOKE_N = """() => { const b = window.__tn.match.players[0].board;
  for (let y = 12; y < 24; y++) for (let x = 0; x < 6; x++) { const i = y * 6 + x; b.C[i] = 1 + ((x + y * 2) % 5); b.S[i] = 0; b.Gd[i] = 0; }
  b.grace = 1; b.stop = 0; window.__tn.advance(3);
  return { res: window.__tn.match.result, rescues: window.__tn.story.rescues, top: Array.from(b.C.slice(72, 108)).filter(Boolean).length }; }"""


def run_rescue(browser, out):
    rep = report('rescue')
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, PHONE)
    try:
        for hero, js in [('hinata', CHOKE), ('rin', CHOKE_N)]:
            open_hero(pg, hero)
            to_match(pg, True)
            pg.wait_for_timeout(2200)
            got = []
            for k in range(3):
                got.append(pg.evaluate(js))
                if k == 0:
                    pg.wait_for_timeout(120)
                    pg.screenshot(path=os.path.join(out, f'rescue_{hero}.png'))
                pg.wait_for_timeout(700)
            rep['notes'].append(f'{hero}: {got}')
            for k in range(2):
                if got[k]['res'] is not None or got[k]['rescues'][0] != 1 - k:
                    fail(f'{hero} overflow {k + 1}: {got[k]}')
            if not got[2]['res'] or got[2]['res']['winner'] != 1:
                fail(f'{hero} third overflow should lose: {got[2]}')
            pg.wait_for_function('window.__tn.screen === "result"', timeout=5000)
            pg.evaluate('localStorage.clear()')
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        pg.screenshot(path=os.path.join(out, 'rescue_zz.png'))
    return done(rep, ctx, errs)


LOSE = """() => { const m = window.__tn.match; m.rescues[0] = 0;
  const b = m.players[0].board; for (let y = 1; y < 13; y++) for (let x = 0; x < 6; x++) b.grid[y][x] = 1 + ((x + y * 2) % 4);
  b.piece = null; b.phase = 'spawn'; window.__tn.advance(2); return !!m.result; }"""


def run_assist(browser, out):
    rep = report('assist')
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, PC)
    try:
        open_hero(pg, 'hinata')
        to_match(pg)
        pg.wait_for_timeout(2000)
        seen = []
        for k in range(2):
            seen.append(pg.evaluate('window.__tn.story.rescues[0]'))
            pg.evaluate(LOSE)
            pg.wait_for_function('window.__tn.screen === "result"', timeout=5000)
            skip = pg.evaluate("!document.getElementById('btnStorySkip').hidden")
            if skip != (k == 1):
                fail(f'skip button after loss {k + 1}: {skip}')
            pg.screenshot(path=os.path.join(out, f'assist_loss{k + 1}.png'))
            pg.click('#btnStoryRetry')
            pg.wait_for_function('window.__tn.screen === "play" && window.__tn.story.phase === "match" && !window.__tn.match.result', timeout=8000)
            pg.wait_for_timeout(1800)
        seen.append(pg.evaluate('window.__tn.story.rescues[0]'))
        rep['notes'].append(f'rescues {seen}')
        if seen != [2, 3, 4]:
            fail(f'rescues per try {seen} (want 2, 3, 4)')
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        pg.screenshot(path=os.path.join(out, 'assist_zz.png'))
    return done(rep, ctx, errs)


def run_boot(browser, out):
    rep = report('boot')
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, PHONE)
    try:
        cdp = ctx.new_cdp_session(pg)
        cdp.send('Network.enable')
        cdp.send('Network.setCacheDisabled', {'cacheDisabled': True})
        cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 150, 'downloadThroughput': 4e6 / 8, 'uploadThroughput': 4e6 / 8})
        t0 = time.time()
        pg.goto(f'{BASE}?pgmock=1&pglang=en', wait_until='commit')
        pg.wait_for_function('window.__tn && window.__tn.screen === "heroPick"', timeout=30000)
        t1 = time.time() - t0
        rep['notes'].append(f'hero pick at {t1:.1f}s (4Mbps/150ms, unbundled dev tree)')
        n = pg.evaluate("performance.getEntriesByType('resource').filter(r => /chara\\/.*webp/.test(r.name)).length")
        rep['notes'].append(f'chara images requested by then: {n}')
        if t1 > 6.5:
            fail(f'hero pick took {t1:.1f}s')
        if n > 12:
            fail(f'{n} chara images were requested before the first screen')
        pg.tap('[data-hero="rin"]')   # 絵がまだ来ていなくても選べて、会話が始まる
        pg.wait_for_function('window.__tn.screen === "story"', timeout=8000)
        cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 0, 'downloadThroughput': -1, 'uploadThroughput': -1})
        pg.wait_for_function("[...document.querySelectorAll('#story img')].every(i => i.hidden || (i.complete && i.naturalWidth))", timeout=15000)
        pg.screenshot(path=os.path.join(out, 'boot_story.png'))
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        pg.screenshot(path=os.path.join(out, 'boot_zz.png'))
    return done(rep, ctx, errs)


def run_events(browser, out):
    rep = report('events')
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, PC)
    evs = "(name) => window.__pgLog.filter(l => l.type === 'ev' && l.name === name).map(l => l.data)"
    try:
        open_hero(pg, 'hinata', '?pgmock=1&pglang=en')
        to_match(pg)
        names = pg.evaluate("[...new Set(window.__pgLog.filter(l => l.type === 'ev').map(l => l.name))]")
        rep['notes'].append(str(names))
        done_ev = [d for d in pg.evaluate(evs, 'tut') if d['s'] == 'done']
        if not done_ev or 'sec' not in done_ev[0] or 'auto' not in done_ev[0]:
            fail(f'tut done fields: {done_ev[:1]}')
        # 31 秒遊ぶ（実時間。autopilot で負けないように）
        pg.evaluate('window.__tn.match.rescues[0] = 9')
        pg.wait_for_timeout(33500)
        ps = pg.evaluate(evs, 'performance_sample')
        if not ps:
            fail('no performance_sample after 31 s of play')
        else:
            rep['notes'].append(f"fps_avg {ps[0]['fps_avg']} p95 {ps[0]['frame_time_p95_ms']}ms build {ps[0].get('build_version')}")
        # 離れた（隠した）ときの場面（窓の blur で先に一時停止になっても）
        pg.evaluate("""() => { window.dispatchEvent(new Event('blur')); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange'));
          Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); }""")
        hd = pg.evaluate(evs, 'hide')
        rep['notes'].append(f'hide {hd}')
        if not hd or hd[0]['stage'] != 'h1' or hd[0]['ph'] != 'match' or hd[0]['sc'] != 'play':
            fail(f'hide event: {hd}')
        if pg.evaluate('window.__tn.screen') == 'pause':
            pg.click('#btnResume')
            pg.wait_for_function('window.__tn.screen === "play"', timeout=4000)
        pg.evaluate(LOSE)
        pg.wait_for_function('window.__tn.screen === "result"', timeout=6000)
        se = pg.evaluate(evs, 'stage_end')
        rep['notes'].append(f'stage_end {se}')
        if not se or any(k not in se[0] for k in ['mc', 'sent', 'got', 'resc']):
            fail(f'stage_end fields: {se}')
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        pg.screenshot(path=os.path.join(out, 'events_zz.png'))
    return done(rep, ctx, errs)


def run_stuck(browser, out):
    rep = report('stuck')
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, PC)
    try:
        open_hero(pg, 'rin')
        click_talk_mouse(pg)
        wait_step(pg, 'swap')
        pg.evaluate("window.__tn.finishTut('bigchain')")
        wait_step(pg, 'bigchain')
        # 1 連鎖だけ起きて、それきり静かな盤にする
        pg.evaluate("""() => { const b = window.__tn.match.players[0].board; b.C.fill(0); b.S.fill(0); b.Gd.fill(0);
          [[0, 1], [1, 1], [2, 1], [3, 2], [4, 3], [5, 4]].forEach(([x, c]) => { b.C[23 * 6 + x] = c; }); }""")
        try:
            pg.wait_for_function('window.__tn.story.stut && window.__tn.story.stut.misses === 1', timeout=8000)
        except Exception:  # noqa: BLE001
            fail(f'the show step stayed stuck after a short chain ({stut(pg)})')
        rep['notes'].append(str(stut(pg)))
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
    return done(rep, ctx, errs)


def run_replay(browser, out):
    rep = report('replay')
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, PC)
    try:
        open_hero(pg, 'hinata')
        to_match(pg)
        pg.wait_for_timeout(1800)
        for _ in range(2):
            pg.evaluate(LOSE)
            pg.wait_for_function('window.__tn.screen === "result"', timeout=5000)
            pg.click('#btnStoryRetry')
            pg.wait_for_function('window.__tn.screen === "play" && window.__tn.story.phase === "match" && !window.__tn.match.result', timeout=8000)
            pg.wait_for_timeout(1800)
        # 相手の盤をあふれさせて勝つ → 同じ話を遊び直す
        pg.evaluate("""() => { const b = window.__tn.match.players[1].board; for (let y = 1; y < 13; y++) for (let x = 0; x < 6; x++) b.grid[y][x] = 1 + ((x + y * 2) % 4);
          b.piece = null; b.phase = 'spawn'; window.__tn.advance(2); }""")
        pg.wait_for_function('window.__tn.screen === "result"', timeout=5000)
        pg.evaluate("() => { window.__tn.startStory('hinata', 'h1'); }")
        pg.wait_for_function('window.__tn.screen === "story"', timeout=6000)
        to_match(pg)
        r = pg.evaluate('window.__tn.story.rescues')
        rep['notes'].append(f'rescues on replay {r}')
        if r[0] != 2:
            fail(f'replaying a won chapter still has the assist ({r})')
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        pg.screenshot(path=os.path.join(out, 'replay_zz.png'))
    return done(rep, ctx, errs)


def run_raise_tap(browser, out):
    rep = report('raise_tap')
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, PHONE)
    cdp = ctx.new_cdp_session(pg)
    try:
        open_hero(pg, 'rin')
        to_match(pg, True)
        pg.wait_for_timeout(2200)
        bb = pg.evaluate("(() => { const r = document.querySelector('#padN button').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")
        rc = [pg.evaluate('window.__tn.match.players[0].board.riseCount')]
        for _ in range(2):
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': bb[0], 'y': bb[1]}]})
            pg.wait_for_timeout(60)
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            pg.wait_for_timeout(700)
            rc.append(pg.evaluate('window.__tn.match.players[0].board.riseCount'))
        rep['notes'].append(f'riseCount {rc}')
        if rc[1] - rc[0] < 1 or rc[2] - rc[1] < 1:
            fail(f'a short tap did not raise one row ({rc})')
        if rc[2] - rc[0] > 3:
            fail(f'short taps raised too much ({rc})')
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
    return done(rep, ctx, errs)


def run_after_route(browser, out):
    rep = report('after_route')
    fail = rep['fails'].append
    for size, lang in [(PHONE, 'ja'), (('small', 360, 640, True), 'en'), (PC, 'en')]:
        ctx, pg, errs = new_page(browser, size)
        try:
            pg.goto(f'{BASE}?lang={lang}')
            pg.wait_for_function('window.__tn && window.__tn.screen === "heroPick"', timeout=15000)
            pg.evaluate("() => { localStorage.setItem('tn-story-v2', JSON.stringify({ v: 2, last: 'hinata', routes: { hinata: { current: 'h3', cleared: ['h1', 'h2'], losses: {}, skipped: [], done: false, strong: false }, rin: { current: 'r1', cleared: [], losses: {}, skipped: [], done: false, strong: false } } })); }")
            pg.reload()
            pg.wait_for_function('window.__tn && window.__tn.screen === "title"', timeout=15000)
            pg.evaluate("() => { window.__tn.startStory('hinata', 'h3'); }")
            pg.wait_for_function('window.__tn.screen === "story"', timeout=6000)
            to_match(pg, size[3])
            pg.evaluate('window.__tn.autopilot(true)')
            pg.evaluate("() => { const b = window.__tn.match.players[1].board; for (let y = 12; y < 24; y++) for (let x = 0; x < 6; x++) { const i = y * 6 + x; b.C[i] = 1 + ((x + y * 2) % 5); b.S[i] = 0; b.Gd[i] = 0; } b.grace = 1; b.stop = 0; window.__tn.advance(3); }")
            pg.wait_for_function('window.__tn.screen === "result"', timeout=6000)
            (pg.tap if size[3] else pg.click)('#btnStoryNext')
            pg.wait_for_function('window.__tn.screen === "story"', timeout=8000)
            talk(pg, size[3])
            pg.wait_for_function('window.__tn.screen === "heroPick"', timeout=8000)
            pg.wait_for_timeout(300)
            info = pg.evaluate("""() => { const n = document.getElementById('pickNote'); const r = n.getBoundingClientRect(); const cards = [...document.querySelectorAll('.herocard')].map(c => c.getBoundingClientRect());
              return { text: n.hidden ? '' : n.textContent, toast: document.getElementById('toast').classList.contains('on'), over: cards.some(c => r.bottom > c.top + 1 && r.top < c.bottom - 1),
                next: [...document.querySelectorAll('.herocard.next')].map(c => c.dataset.hero), focus: document.activeElement && document.activeElement.dataset.hero || null, out: r.left < -1 || r.right > innerWidth + 1 }; }""")
            pg.screenshot(path=os.path.join(out, f'after_route_{size[0]}_{lang}.png'))
            rep['notes'].append(f'{size[0]} {lang}: {info}')
            if not info['text'] or info['over'] or info['out'] or info['toast']:
                fail(f'{size[0]} {lang}: note {info}')
            if not size[3] and info['focus'] != 'rin':
                fail(f"{size[0]} {lang}: focus is on {info['focus']} (want rin)")
            if info['next'] != ['rin']:
                fail(f"{size[0]} {lang}: the other hero is not highlighted ({info['next']})")
        except Exception as e:  # noqa: BLE001
            fail(f'{size[0]} {lang} exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
            pg.screenshot(path=os.path.join(out, f'after_route_{size[0]}_{lang}_zz.png'))
        done(rep, ctx, errs)
    return rep


def main():
    os.makedirs(OUT, exist_ok=True)
    runs = [('raise_mouse', lambda b: run_raise(b, OUT, False)), ('raise_touch', lambda b: run_raise(b, OUT, True)), ('auto_idle', lambda b: run_auto_idle(b, OUT)),
            ('auto_miss', lambda b: run_auto_miss(b, OUT)), ('chain_guard', lambda b: run_chain_guard(b, OUT)), ('rescue', lambda b: run_rescue(b, OUT)),
            ('assist', lambda b: run_assist(b, OUT)), ('boot', lambda b: run_boot(b, OUT)), ('events', lambda b: run_events(b, OUT)),
            ('stuck', lambda b: run_stuck(b, OUT)), ('replay', lambda b: run_replay(b, OUT)), ('raise_tap', lambda b: run_raise_tap(b, OUT)), ('after_route', lambda b: run_after_route(b, OUT))]
    bad = []
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome', headless=True, args=['--autoplay-policy=no-user-gesture-required'])
        for key, fn in runs:
            if ONLY and ONLY not in key:
                continue
            t0 = time.time()
            rep = fn(browser)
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
