# -*- coding: utf-8 -*-
# ツナラベ！「あと十二段」の通しの確かめ（実画面・Python Playwright、channel="chrome"）。
# 使い方: python e2e_s1.py <出力の場所> [base] [名前の一部]   （base の既定 http://127.0.0.1:8861）
# 1 つずつ: 初めての人の流れ／両方の道すじの全 12 話と結末とおまけ／途中で閉じても続きから／前の物語の保存／設定が残る・一時停止から設定／
#          稽古の星が残る／スマホで遊び方と会話がはみ出さない／英語に日本語が出ない
import json
import os
import re
import sys

from playwright.sync_api import sync_playwright

OUT = sys.argv[1]
BASE = sys.argv[2] if len(sys.argv) > 2 else 'http://127.0.0.1:8861'
ONLY = sys.argv[3] if len(sys.argv) > 3 else ''
os.makedirs(OUT, exist_ok=True)
JP = re.compile('[぀-ヿ㐀-鿿]')
RESULTS = {}


def page(browser, size=(1280, 720), mobile=False, lang='ja', save=None):
    ctx = browser.new_context(viewport={'width': size[0], 'height': size[1]}, is_mobile=mobile, has_touch=mobile)
    if save is not None:   # 最初の読み込みのときだけ、保存を決まった中身にする（読み直しでは消さない）
        ctx.add_init_script(script=f"if (!sessionStorage.getItem('seeded')) {{ localStorage.clear(); const s = {json.dumps(save)}; for (const k in s) localStorage.setItem(k, s[k]); sessionStorage.setItem('seeded', '1'); }}")
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.on('console', lambda c: errs.append('console ' + c.text[:200]) if c.type == 'error' and 'favicon' not in c.text else None)
    pg.goto(f'{BASE}/tsunagu-naraberu.html?lang={lang}', timeout=90000)
    pg.wait_for_function('window.__tn && window.__tn.screen && window.__tn.screen !== "loading"', timeout=90000)
    return ctx, pg, errs


def scr(pg):
    return pg.evaluate('window.__tn.screen')


def st(pg):
    return pg.evaluate('window.__tn.story')


def skip_talk(pg, limit=40):
    for _ in range(limit):
        if scr(pg) != 'story':
            return
        pg.wait_for_timeout(380)
        pg.evaluate("document.querySelector('#story .stskip').click()")
        pg.wait_for_timeout(250)


def to_match(pg):
    for _ in range(60):
        s = st(pg)
        if scr(pg) == 'play' and s['phase'] == 'match':
            return True
        if scr(pg) == 'story':
            skip_talk(pg, 3)
        elif s['stut'] and not s['stut']['done']:
            pg.evaluate('window.__tn.finishTut()')
            pg.wait_for_timeout(1200)
        elif scr(pg) == 'vs':
            pg.keyboard.press('Enter')
        pg.wait_for_timeout(300)
    return False


def fail(rep, msg):
    rep.setdefault('fail', []).append(msg)


def done(name, rep, ctx, errs):
    if errs:
        fail(rep, 'errors: ' + ' | '.join(errs[:4]))
    ctx.close()
    RESULTS[name] = rep
    print(name, 'PASS' if not rep.get('fail') else 'FAIL ' + json.dumps(rep['fail'], ensure_ascii=False), flush=True)


def run_first(browser):
    """初めての人: 主人公を選ぶ → 章の札と会話 → お手本 → やってみる → 試合 → 勝つ → 次の話"""
    rep = {}
    ctx, pg, errs = page(browser, save={})
    if scr(pg) != 'heroPick':
        fail(rep, f'first screen {scr(pg)}')
    pg.click('[data-hero="hinata"]')
    pg.wait_for_function('window.__tn.screen === "story"', timeout=15000)
    pg.wait_for_timeout(700)
    if pg.evaluate("document.querySelector('.stcard').hidden"):
        fail(rep, 'no chapter card')
    pg.screenshot(path=f'{OUT}/first_1_chapter.png')
    skip_talk(pg)
    pg.wait_for_function('window.__tn.story.stut', timeout=15000)
    s = st(pg)['stut']
    if not s['watch'] or s['step'] != 'place':
        fail(rep, f'tutorial starts with watch: {s}')
    pg.wait_for_timeout(1500)
    pg.screenshot(path=f'{OUT}/first_2_watch.png')
    pg.mouse.click(640, 400)
    pg.wait_for_timeout(500)
    if st(pg)['stut']['watch']:
        fail(rep, 'click did not end the demo')
    pg.evaluate("window.__tn.finishTut('chain2')")
    pg.wait_for_function('window.__tn.story.stut && window.__tn.story.stut.step === "chain2"', timeout=15000)
    if not st(pg)['stut']['watch']:
        fail(rep, 'chain lesson should start with a demo')
    for _ in range(40):
        s = st(pg)['stut']
        if s and s['note'] >= 2:
            break
        pg.wait_for_timeout(250)
    if not (st(pg)['stut'] and st(pg)['stut']['note'] >= 2):
        fail(rep, 'chain lesson notes did not count to 2')
    pg.screenshot(path=f'{OUT}/first_3_chain_note.png')
    if not to_match(pg):
        fail(rep, f'no match: {st(pg)}')
    pg.evaluate('window.__tn.win(0)')
    pg.wait_for_function('window.__tn.screen === "result"', timeout=15000)
    pg.click('#btnStoryNext')
    pg.wait_for_function('window.__tn.screen === "story"', timeout=15000)
    skip_talk(pg)
    pg.wait_for_function('window.__tn.story.stage === "h2"', timeout=20000)
    p = st(pg)['progress']
    if 'h1' not in p['routes']['hinata']['cleared']:
        fail(rep, 'h1 not saved as cleared')
    done('first', rep, ctx, errs)


def run_route(browser, route):
    """道すじの全 12 話: 仕掛けが話のとおり・勝つと次の話・最後は結末から主人公を選ぶ画面"""
    rep = {}
    ctx, pg, errs = page(browser, save={})
    ids = [f'{route[0]}{i}' for i in range(1, 13)]
    pg.evaluate(f"window.__tn.startStory('{route}', '{ids[0]}')")
    for i, sid in enumerate(ids):
        pg.wait_for_function(f'window.__tn.story.stage === "{sid}"', timeout=30000)
        if not to_match(pg):
            fail(rep, f'{sid}: no match {st(pg)}')
            break
        s = st(pg)
        want_coop = sid.endswith('11')
        if want_coop != bool(s['coop']):
            fail(rep, f'{sid}: coop {s["coop"]}')
        if sid[1:] in ('6', '10') and not s['shield']:
            fail(rep, f'{sid}: no shield')
        if not s['arena']:
            fail(rep, f'{sid}: no arena background')
        if i in (1, 5, 10):
            pg.wait_for_timeout(1800)
            pg.screenshot(path=f'{OUT}/route_{sid}.png')
        pg.evaluate('window.__tn.win(0)')
        pg.wait_for_function('window.__tn.screen === "result"', timeout=15000)
        pg.click('#btnStoryNext')
        pg.wait_for_timeout(600)
        skip_talk(pg)
    for _ in range(40):
        if scr(pg) == 'heroPick':
            break
        skip_talk(pg, 2)
        pg.wait_for_timeout(400)
    if scr(pg) != 'heroPick':
        fail(rep, f'after ending: {scr(pg)}')
    p = st(pg)['progress']
    if not p['routes'][route]['done']:
        fail(rep, 'route not done')
    if pg.evaluate("document.querySelector('#pickNote').hidden"):
        fail(rep, 'no note after ending')
    done(f'route_{route}', rep, ctx, errs)


def run_resume(browser):
    """途中で閉じても、同じ話の続きから（題名の「つづきから（第 5 話）」）"""
    rep = {}
    ctx, pg, errs = page(browser, save={})
    pg.evaluate("window.__tn.startStory('rin', 'r5')")
    pg.wait_for_timeout(1500)
    pg.reload()
    pg.wait_for_function('window.__tn && window.__tn.screen && window.__tn.screen !== "loading"', timeout=90000)
    pg.wait_for_timeout(800)
    txt = pg.evaluate("document.querySelector('#btnContinue').hidden ? '' : document.querySelector('#btnContinue').textContent")
    if '5' not in txt:
        fail(rep, f'continue button: {txt!r} on {scr(pg)}')
    pg.evaluate("document.querySelector('#btnContinue').click()")
    pg.wait_for_function('window.__tn.story.stage === "r5"', timeout=15000)
    done('resume', rep, ctx, errs)


def run_legacy(browser):
    """前の物語（v2）を両方終えていた人: 新しい物語は 1 話から、ユイは使えるまま"""
    rep = {}
    route = lambda c, d: {'current': c, 'cleared': [], 'losses': {}, 'skipped': [], 'done': d, 'strong': False}
    v2 = {'v': 2, 'last': 'rin', 'seenTrue': True, 'routes': {'hinata': route('hf2', True), 'rin': route('rf2', True)}}
    ctx, pg, errs = page(browser, save={'tn-story-v2': json.dumps(v2), 'tn-settings-v2': '{}'})
    p = st(pg)['progress']
    if not p['legacyYui'] or p['routes']['rin']['current'] != 'r1':
        fail(rep, f'migrated: {p}')
    pg.evaluate("window.__tn.settings.mode = 'cpu'; window.__tn.openScreen('setup')")
    pg.wait_for_timeout(500)
    if not pg.evaluate("!!document.querySelector('[data-set=\"char:0:yuiT\"]')"):
        fail(rep, 'yui not in the roster')
    done('legacy', rep, ctx, errs)


def run_settings(browser):
    """設定の見出し・残る・一時停止から設定へ行って戻る"""
    rep = {}
    ctx, pg, errs = page(browser, save={'tn-settings-v2': '{}'})
    pg.evaluate("window.__tn.openScreen('menu'); document.querySelector('[data-menu=options]').click()")
    pg.wait_for_timeout(400)
    pg.click('[data-otab="easy"]')
    pg.click('[data-opt="textSpeed:instant"]')
    pg.click('[data-otab="view"]')
    pg.click('[data-opt="arenaDim:dark"]')
    pg.reload()
    pg.wait_for_function('window.__tn && window.__tn.screen && window.__tn.screen !== "loading"', timeout=90000)
    s = pg.evaluate('[window.__tn.settings.textSpeed, window.__tn.settings.arenaDim]')
    if s != ['instant', 'dark']:
        fail(rep, f'settings not saved: {s}')
    pg.evaluate("window.__tn.startStory('hinata', 'h2')")
    pg.wait_for_timeout(600)
    to_match(pg)
    pg.evaluate("document.querySelector('#btnPause').click()")
    pg.wait_for_timeout(300)
    pg.click('#btnPauseOpt')
    pg.wait_for_timeout(400)
    if scr(pg) != 'options':
        fail(rep, f'pause->options: {scr(pg)}')
    pg.evaluate("document.querySelector('#options [data-back]').click()")
    pg.wait_for_timeout(300)
    if scr(pg) != 'pause':
        fail(rep, f'options->back: {scr(pg)}')
    pg.click('#btnResume')
    pg.wait_for_timeout(300)
    if scr(pg) != 'play':
        fail(rep, f'resume: {scr(pg)}')
    done('settings', rep, ctx, errs)


def run_dojo(browser):
    """稽古: 1 題目を解くと星が残り、2 題目が開く"""
    rep = {}
    ctx, pg, errs = page(browser, save={'tn-settings-v2': '{}'})
    pg.evaluate("window.__tn.openScreen('menu'); document.querySelector('[data-menu=dojo]').click()")
    pg.wait_for_timeout(500)
    if pg.evaluate("!!document.querySelector('[data-dojo=\"1\"]')"):
        fail(rep, 'trial 2 open before trial 1')
    pg.click('[data-dojo="0"]')
    pg.wait_for_function('window.__tn.story.stut', timeout=15000)
    pg.evaluate('window.__tn.finishTut()')
    pg.wait_for_function('window.__tn.screen === "dojo"', timeout=15000)
    pg.reload()
    pg.wait_for_function('window.__tn && window.__tn.screen && window.__tn.screen !== "loading"', timeout=90000)
    pg.evaluate("window.__tn.openScreen('menu'); document.querySelector('[data-menu=dojo]').click()")
    pg.wait_for_timeout(500)
    if not pg.evaluate("!!document.querySelector('[data-dojo=\"1\"]')"):
        fail(rep, 'trial 2 did not open (stars not saved)')
    done('dojo', rep, ctx, errs)


def inside(pg, sel):
    return pg.evaluate("(sel) => { const e = document.querySelector(sel); if (!e || e.hidden || !e.offsetParent && getComputedStyle(e).position !== 'fixed') return null; const r = e.getBoundingClientRect(); return r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; }", sel)


def run_phone(browser):
    """スマホ縦: 会話の箱・遊び方の 1 行・やってみるのボタンが画面に収まり、指で進む"""
    rep = {}
    ctx, pg, errs = page(browser, size=(360, 640), mobile=True, save={})
    pg.tap('[data-hero="rin"]')
    pg.wait_for_function('window.__tn.screen === "story"', timeout=15000)
    pg.wait_for_timeout(2600)
    pg.tap('#story', position={'x': 180, 'y': 300})
    pg.wait_for_timeout(900)
    if inside(pg, '#story .stbox') is False:
        fail(rep, 'talk box outside the screen')
    pg.screenshot(path=f'{OUT}/phone_talk.png')
    skip_talk(pg)
    pg.wait_for_function('window.__tn.story.stut', timeout=15000)
    pg.wait_for_timeout(800)
    for sel in ('#tutLine', '#btnTutTry'):
        if inside(pg, sel) is False:
            fail(rep, f'{sel} outside the screen')
    pg.screenshot(path=f'{OUT}/phone_watch.png')
    pg.tap('#btnTutTry')
    pg.wait_for_timeout(500)
    if st(pg)['stut']['watch']:
        fail(rep, 'try button did not end the demo')
    done('phone', rep, ctx, errs)


def run_english(browser):
    """英語: 会話・章の札・地図・設定に日本語が出ない"""
    rep = {}
    ctx, pg, errs = page(browser, lang='en', save={'tn-settings-v2': '{}'})
    pg.evaluate("window.__tn.startStory('rin', 'r4')")
    pg.wait_for_timeout(700)
    for _ in range(30):
        if scr(pg) != 'story':
            break
        t = pg.evaluate("document.querySelector('.sttext').textContent + ' ' + document.querySelector('.stname').textContent + ' ' + document.querySelector('.stcard').textContent")
        if JP.search(t):
            fail(rep, f'japanese in talk: {t[:60]}')
            break
        pg.keyboard.press('Enter')
        pg.wait_for_timeout(200)
        pg.keyboard.press('Enter')
        pg.wait_for_timeout(200)
    pg.evaluate("window.__tn.openScreen('menu')")
    pg.wait_for_timeout(400)
    for sel in ('#mapBody', '#menu .mapside'):
        t = pg.evaluate(f"document.querySelector('{sel}').innerText")
        if JP.search(t):
            fail(rep, f'japanese in {sel}: {JP.search(t).group(0)}')
    pg.evaluate("document.querySelector('[data-menu=options]').click()")
    for tab in ('sound', 'view', 'play', 'easy', 'data'):
        pg.click(f'[data-otab="{tab}"]')
        t = pg.evaluate("document.querySelector('#optBody').innerText").replace('日本語', '')
        if JP.search(t):
            fail(rep, f'japanese in options {tab}: {JP.search(t).group(0)}')
    done('english', rep, ctx, errs)


def main():
    runs = [('first', run_first), ('route_hinata', lambda b: run_route(b, 'hinata')), ('route_rin', lambda b: run_route(b, 'rin')), ('resume', run_resume),
            ('legacy', run_legacy), ('settings', run_settings), ('dojo', run_dojo), ('phone', run_phone), ('english', run_english)]
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome', headless=True)
        for name, fn in runs:
            if ONLY and ONLY not in name:
                continue
            try:
                fn(b)
            except Exception as e:
                RESULTS[name] = {'fail': [f'exception: {str(e)[:300]}']}
                print(name, 'FAIL exception', str(e)[:300], flush=True)
        b.close()
    json.dump(RESULTS, open(f'{OUT}/e2e_s1.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    bad = [k for k, v in RESULTS.items() if v.get('fail')]
    print('ALL PASS' if not bad else f'FAILED: {bad}')
    sys.exit(1 if bad else 0)


main()
