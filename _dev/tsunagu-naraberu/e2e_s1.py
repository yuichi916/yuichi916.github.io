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
# 書き出した版（stage の index.html）も確かめられる。言語は Bridge が決めるので ?lang は効かない
PAGE = BASE if BASE.endswith('.html') else BASE + '/tsunagu-naraberu.html'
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
    pg.goto(f'{PAGE}?lang={lang}', timeout=90000)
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
    # 2026-11-28: 先にやらせる。始めは手の影なし、さわらずに 6 秒で薄い手の影が 1 回だけ
    s = st(pg)['stut']
    if s['watch'] or s['step'] != 'place' or s['hinting']:
        fail(rep, f'tutorial should start with the player trying, no hand yet: {s}')
    pg.wait_for_timeout(2500)
    if st(pg)['stut']['hinting']:
        fail(rep, 'the hand shadow came before the player stalled')
    for _ in range(40):
        if st(pg)['stut']['hinting']:
            break
        pg.wait_for_timeout(200)
    if not st(pg)['stut']['hinting']:
        fail(rep, f'no hand shadow after stalling: {st(pg)["stut"]}')
    pg.screenshot(path=f'{OUT}/first_2_hint.png')
    if pg.evaluate("!document.getElementById('hand').classList.contains('faint')"):
        fail(rep, 'the hand shadow is not faint')
    for _ in range(30):
        if not st(pg)['stut']['hinting']:
            break
        pg.wait_for_timeout(200)
    if st(pg)['stut']['hinting']:
        fail(rep, 'the hand shadow kept looping')
    # 1 話の 3 つ目: 大連鎖を自分で起こすと、消した色が向こうの盤に降り、盤の外の 1 行が言う
    pg.evaluate("window.__tn.finishTut('bigchain')")
    pg.wait_for_function('window.__tn.story.stut && window.__tn.story.stut.step === "bigchain" && !window.__tn.story.stut.hold', timeout=15000)
    for k in ('ArrowLeft', 'ArrowLeft', 'ArrowUp'):
        pg.keyboard.press(k); pg.wait_for_timeout(120)
    for _ in range(60):
        s = st(pg)['stut']
        if not s or s['fell']:
            break
        pg.wait_for_timeout(200)
    s = st(pg)['stut']
    if s and not s['fell']:
        fail(rep, f'the cleared colors did not fall on the other board: {s}')
    elif s and '向こうの町' not in pg.inner_text('#tutMsg'):
        fail(rep, 'the fall line did not show')
    pg.screenshot(path=f'{OUT}/first_3_fall.png')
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
    pg.evaluate(f"() => {{ window.__tn.startStory('{route}', '{ids[0]}'); }}")
    pg.set_default_timeout(30000)
    for i, sid in enumerate(ids):
        print('  ', sid, flush=True)
        pg.wait_for_function(f'window.__tn.story.stage === "{sid}"', timeout=30000)
        if not to_match(pg):
            fail(rep, f'{sid}: no match {st(pg)}')
            break
        s = st(pg)
        want_coop = sid.endswith('11')
        if want_coop != bool(s['coop']):
            fail(rep, f'{sid}: coop {s["coop"]}')
        # 2026-11-28 盾は 8 話に移した（6 話はおそい時間だけ。1 話で教える仕掛けは 1 つ）
        if sid[1:] in ('8', '10') and not s['shield']:
            fail(rep, f'{sid}: no shield')
        if sid[1:] == '6':   # おそい時間は連鎖の間だけ効くので、試合の決まりを見る
            rules = pg.evaluate('window.__tn.match.rules') or {}
            if rules.get('shield') or not rules.get('slow'):
                fail(rep, f'{sid}: want slow time only, rules {rules}')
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
        if scr(pg) == 'menu':
            break
        skip_talk(pg, 2)
        pg.wait_for_timeout(400)
    if scr(pg) != 'menu':
        fail(rep, f'after ending: {scr(pg)} (should be the menu, not a second hero pick)')
    p = st(pg)['progress']
    if not p['routes'][route]['done']:
        fail(rep, 'route not done')
    if not pg.evaluate("document.getElementById('toast').textContent.trim()"):
        fail(rep, 'no note after ending')
    other = 'rin' if route == 'hinata' else 'hinata'
    pg.click('[data-menu="story"]')
    pg.wait_for_timeout(500)
    if scr(pg) != 'storymap' or not pg.evaluate(f"!!document.querySelector('#storymap [data-mapstage=\"{other[0]}1\"]')"):
        fail(rep, f'the story entry after the ending does not lead to {other}: {scr(pg)}')
    done(f'route_{route}', rep, ctx, errs)


def run_resume(browser):
    """途中で閉じても、同じ話の続きから（題名の「つづきから（第 5 話）」）"""
    rep = {}
    ctx, pg, errs = page(browser, save={})
    pg.evaluate("() => { window.__tn.startStory('rin', 'r5'); }")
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
    pg.evaluate("() => { window.__tn.startStory('hinata', 'h2'); }")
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
    if st(pg)['stut']['watch']:
        fail(rep, 'trials should start with the player trying')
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
    if inside(pg, '#tutLine') is False:
        fail(rep, '#tutLine outside the screen')
    pg.screenshot(path=f'{OUT}/phone_try.png')
    if st(pg)['stut']['watch']:
        fail(rep, 'the phone tutorial should start with the player trying')
    done('phone', rep, ctx, errs)


def run_english(browser):
    """英語: 会話・章の札・地図・設定に日本語が出ない"""
    rep = {}
    ctx, pg, errs = page(browser, lang='en', save={'tn-settings-v2': '{}'})
    pg.evaluate("() => { window.__tn.startStory('rin', 'r4'); }")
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
    # 会話の送りが VS（試合の前の顔合わせ）で止まると、VS は自分で試合へ進むので、その前にメニューを開くと試合に戻ってしまう。
    # 遊ぶ人は VS から別の画面へ移れない（Enter・クリックで試合に入るだけ）ので、試合に入ってからメニューを開く
    if scr(pg) == 'vs':
        pg.keyboard.press('Enter')
        pg.wait_for_function('window.__tn.screen === "play"', timeout=6000)
    pg.evaluate("window.__tn.openScreen('menu')")
    pg.wait_for_timeout(400)
    for sel, how in (('#menu', ''), ('#storymap', '[data-menu="story"]'), ('#versus', '[data-menu="versus"]')):
        if how:
            pg.evaluate("window.__tn.openScreen('menu')")
            pg.wait_for_timeout(300)
            pg.click(how)
            pg.wait_for_timeout(500)
        t = pg.evaluate(f"document.querySelector('{sel}').innerText")
        if JP.search(t):
            fail(rep, f'japanese in {sel}: {JP.search(t).group(0)}')
    pg.evaluate("window.__tn.openScreen('menu')")
    pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('[data-menu=options]').click()")
    for tab in ('sound', 'view', 'play', 'easy', 'data'):
        pg.click(f'[data-otab="{tab}"]')
        t = pg.evaluate("document.querySelector('#optBody').innerText").replace('日本語', '')
        if JP.search(t):
            fail(rep, f'japanese in options {tab}: {JP.search(t).group(0)}')
    done('english', rep, ctx, errs)


FULL_DONE = lambda r, n: {'current': f'{r[0]}12', 'cleared': [f'{r[0]}{i}' for i in range(1, n + 1)], 'losses': {}, 'skipped': [], 'done': True, 'strong': False}


def run_climb_skip(browser):
    """十二段のぼり: VS を押してとばしても、その段の試合のまま始まる。遊ぶ人の強さの設定は書きかわらない"""
    rep = {}
    ctx, pg, errs = page(browser, save={'tn-settings-v2': '{}'})
    pg.evaluate("window.__tn.settings.level = 'つよい'")
    pg.evaluate("window.__tn.openScreen('menu')")
    pg.wait_for_timeout(300)
    pg.click('[data-menu="climb"]')
    pg.wait_for_function('window.__tn.screen === "vs"', timeout=8000)
    pg.evaluate('window.__m0 = window.__tn.match')
    pg.click('#vs')
    pg.wait_for_function('window.__tn.screen === "play"', timeout=8000)
    if not pg.evaluate('window.__tn.match === window.__m0'):
        fail(rep, 'skipping the VS built a different match (the floor is lost)')
    lv = pg.evaluate('window.__tn.settings.level')
    if lv != 'つよい':
        fail(rep, f'the climb changed the saved level: {lv}')
    done('climb_skip', rep, ctx, errs)


def run_late_more(browser):
    """Playgama の保存が起動のあとに届いても、稽古の星・のぼりの記録が既定値で消されない"""
    rep = {}
    more = {'v': 1, 'dojo': {'t-c2a': 3}, 'streak': 4, 'last': '2026-11-25', 'climbBest': 7}
    ctx = browser.new_context(viewport={'width': 1280, 'height': 720})
    ctx.add_init_script(script="if (!sessionStorage.getItem('seeded')) { localStorage.clear(); localStorage.setItem('pgmock:tn-more-v1', " + json.dumps(json.dumps(more)) + "); sessionStorage.setItem('seeded', '1'); }")
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.goto(f'{PAGE}?pgmock=1&pgslow=6500', timeout=90000)
    pg.wait_for_function('window.__tn && window.__tn.screen && window.__tn.screen !== "loading"', timeout=90000)
    pg.wait_for_timeout(7500)   # 遅れた保存が届くまで
    pg.evaluate("window.__tn.settings.mode = 'cpu'; window.__tn.startMatch()")
    pg.wait_for_function('window.__tn.screen === "play"', timeout=8000)
    pg.evaluate('window.__tn.win(0)')
    pg.wait_for_timeout(1500)
    raw = pg.evaluate("localStorage.getItem('pgmock:tn-more-v1')")
    got = json.loads(raw) if raw else {}
    if isinstance(got, str):
        got = json.loads(got)
    if (got.get('dojo') or {}).get('t-c2a') != 3 or got.get('climbBest') != 7 or got.get('streak', 0) < 4:
        fail(rep, f'late save was overwritten: {str(got)[:160]}')
    done('late_more', rep, ctx, errs)


def run_focus_locked(browser):
    """キーボード: 物語の地図で矢印を押すと、まだ灯っていない段（押せない）で止まらずに次のボタンへ行く。上の矢印ははしごを上へ"""
    rep = {}
    r = lambda cur, cl: {'current': cur, 'cleared': cl, 'losses': {}, 'skipped': [], 'done': False, 'strong': False}
    story = {'v': 3, 'last': 'hinata', 'seenTrue': False, 'bonus': False, 'legacyYui': False, 'kept': [], 'routes': {'hinata': r('h5', ['h1', 'h2', 'h3', 'h4']), 'rin': r('r1', [])}}
    ctx, pg, errs = page(browser, save={'tn-story-v3': json.dumps(story)})
    pg.evaluate("window.__tn.openScreen('menu')")
    pg.wait_for_timeout(400)
    pg.click('[data-menu="story"]')
    pg.wait_for_timeout(500)
    pg.evaluate("document.querySelector('#storymap [data-rung=\"1\"]').focus()")
    pg.keyboard.press('ArrowUp')
    pg.wait_for_timeout(120)
    if pg.evaluate("document.activeElement.dataset.rung") != '2':
        fail(rep, f"ArrowUp from step 1 should go to step 2: {pg.evaluate('document.activeElement.dataset.rung')}")
    seen = []
    for _ in range(6):
        pg.keyboard.press('ArrowUp')
        pg.wait_for_timeout(120)
        seen.append(pg.evaluate("(document.activeElement && (document.activeElement.dataset.mapstage || document.activeElement.dataset.menu || document.activeElement.textContent.trim().slice(0, 12))) || ''"))
    if any(seen[i] == seen[i + 1] for i in range(len(seen) - 1)) or pg.evaluate('!!document.activeElement.disabled'):
        fail(rep, f'focus got stuck: {seen}')
    done('focus_locked', rep, ctx, errs)


def mock_page(browser, query=''):
    """偽の Playgama（本物と同じく、一時停止を理由ごとに持つ）で開く。保存はまっさら"""
    ctx = browser.new_context(viewport={'width': 1280, 'height': 720})
    ctx.add_init_script(script="if (!sessionStorage.getItem('seeded')) { localStorage.clear(); sessionStorage.setItem('seeded', '1'); }")
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.goto(f'{PAGE}?pgmock=1&pglang=ja{query}', timeout=90000)
    pg.wait_for_function('window.__tn && window.__tn.screen && window.__tn.screen !== "loading"', timeout=90000)
    pg.mouse.click(300, 25)
    return ctx, pg, errs


def board_moving(pg, ms=1500):
    """盤の時間が進んでいるか（課題がやり直しになると数え直すので、0.1 秒ごとに見て一度でも増えたら進んでいる）"""
    last = None
    for _ in range(ms // 100):
        s = st(pg)['stut']
        if s and s['done']:
            return True
        f = s['frames'] if s else None
        if last is not None and f is not None and f > last:
            return True
        last = f
        pg.wait_for_timeout(100)
    return False


def to_raise_step(pg):
    for _ in range(80):
        s = st(pg)
        if s['stut'] and s['stut']['step'] == 'raise' and scr(pg) == 'play':
            return True
        if scr(pg) == 'story':
            pg.evaluate("document.querySelector('#story .stskip').click()")
        pg.wait_for_timeout(300)
    return False


def run_focus_lost(browser):
    """2026-11-27 依頼主「せり上げの練習で進まない」: 枠の外を押して焦点が外れた（広告を閉じたあとも同じ）まま練習に入っても、盤が止まらない"""
    rep = {}
    ctx, pg, errs = mock_page(browser)
    pg.evaluate("() => { window.__tn.startStory('rin', 'r2'); }")
    pg.wait_for_function('window.__tn.screen === "story"', timeout=15000)
    pg.evaluate("window.dispatchEvent(new Event('blur'))")   # 本物の Bridge は、これだけで理由 visibility の一時停止を出す
    if not to_raise_step(pg):
        fail(rep, f'did not reach the raise step: {scr(pg)} {st(pg)["stut"]}')
    elif scr(pg) != 'play' or not board_moving(pg):
        fail(rep, f'the practice board is frozen after the focus left: screen={scr(pg)} stut={st(pg)["stut"]}')
    done('focus_lost', rep, ctx, errs)


def run_pause_enter(browser):
    """場が会話の間に一時停止を出したまま練習に入ったら、黙って止めずに一時停止の画面を出す。解けて「つづける」で動く"""
    rep = {}
    ctx, pg, errs = mock_page(browser)
    pg.evaluate("() => { window.__tn.startStory('rin', 'r2'); }")
    pg.wait_for_function('window.__tn.screen === "story"', timeout=15000)
    pg.evaluate("window.__pgEmit('pause_state_changed', true)")
    for _ in range(80):
        s = st(pg)
        if s['stut'] and s['stut']['step'] == 'raise' and scr(pg) in ('play', 'pause'):
            break
        if scr(pg) == 'story':
            pg.evaluate("document.querySelector('#story .stskip').click()")
        pg.wait_for_timeout(300)
    pg.wait_for_timeout(1200)
    if scr(pg) != 'pause':
        fail(rep, f'entered the practice while the platform paused, but no pause screen: {scr(pg)}')
    pg.evaluate("window.__pgEmit('pause_state_changed', false)")
    pg.wait_for_timeout(300)
    if scr(pg) == 'pause':
        pg.click('#btnResume')
    pg.wait_for_timeout(300)
    if scr(pg) != 'play' or not board_moving(pg):
        fail(rep, f'the practice did not move after resuming: screen={scr(pg)} stut={st(pg)["stut"]}')
    done('pause_enter', rep, ctx, errs)


def run_tut_pause(browser):
    """遊び方の途中で一時停止したら、次の課題へ勝手に進んで一時停止の画面から出されない"""
    rep = {}
    ctx, pg, errs = page(browser, save={'tn-settings-v2': json.dumps({'demoFirst': False})})
    pg.evaluate("() => { window.__tn.startStory('hinata', 'h1'); }")
    skip_talk(pg)
    pg.wait_for_function('window.__tn.story.stut && window.__tn.screen === "play"', timeout=15000)
    pg.wait_for_timeout(600)
    idx = pg.evaluate('window.__tn.story.stut.idx')
    pg.evaluate("() => { const s = window.__tn.story.stut; window.__tn.finishTut(s.step === 'place' ? 'connect' : null); }")
    pg.keyboard.press('p')
    pg.wait_for_function('window.__tn.screen === "pause"', timeout=3000)
    pg.wait_for_timeout(3000)
    if scr(pg) != 'pause':
        fail(rep, f'the tutorial moved on while paused: {scr(pg)}')
    pg.keyboard.press('p')
    pg.wait_for_timeout(2500)
    now = pg.evaluate('window.__tn.story.stut && window.__tn.story.stut.idx')
    if now is None or now <= idx:
        fail(rep, f'the next step did not come after resuming: {idx} -> {now}')
    done('tut_pause', rep, ctx, errs)


def run_bonus(browser):
    """おまけの一戦: 相手はいつもシズク（おまかせでも）、勝つと結びの会話としるし。遊ぶ人のキャラと強さは書きかわらない"""
    rep = {}
    story = {'v': 3, 'last': 'rin', 'seenTrue': True, 'bonus': False, 'legacyYui': False, 'routes': {'hinata': FULL_DONE('h', 12), 'rin': FULL_DONE('r', 12)}}
    sets = {'chars': ['hinata', 'rin'], 'level': 'かんたん', 'oppRandom': True, 'mode': 'cpu'}
    ctx, pg, errs = page(browser, save={'tn-story-v3': json.dumps(story), 'tn-settings-v2': json.dumps(sets)})
    pg.evaluate("window.__tn.openScreen('menu')")
    pg.wait_for_timeout(400)
    pg.click('[data-menu="story"]')
    pg.wait_for_timeout(500)
    pg.click('[data-mapbonus]')
    pg.wait_for_function('window.__tn.screen === "story"', timeout=10000)
    skip_talk(pg)
    pg.wait_for_function('window.__tn.screen === "vs"', timeout=10000)
    vs = pg.evaluate("document.querySelector('#vs').innerText")
    pg.click('#vs')
    pg.wait_for_function('window.__tn.screen === "play"', timeout=8000)
    kinds = pg.evaluate('window.__tn.match.players.map(p => p.kind)')
    rep_note = f'vs={vs[:40]!r} kinds={kinds}'
    print('   ', rep_note)
    if 'シズク' not in vs and 'しずく' not in vs:
        fail(rep, f'the bonus opponent is not Shizuku: {vs[:60]!r}')
    pg.evaluate('window.__tn.win(0)')
    try:
        pg.wait_for_function('window.__tn.screen === "story"', timeout=6000)
    except Exception:
        fail(rep, f'no closing talk after winning the bonus: {scr(pg)}')
    skip_talk(pg)
    pg.wait_for_timeout(600)
    saved = json.loads(pg.evaluate("localStorage.getItem('tn-story-v3')") or '{}')
    if saved.get('bonus') is not True:
        fail(rep, 'winning the bonus was not saved')
    s2 = json.loads(pg.evaluate("localStorage.getItem('tn-settings-v2')") or '{}')
    if s2.get('chars') != ['hinata', 'rin'] or s2.get('level') != 'かんたん':
        fail(rep, f"the bonus changed the saved settings: {s2.get('chars')} {s2.get('level')}")
    done('bonus', rep, ctx, errs)


def run_log_keys(browser):
    """会話のログ: 開いたら、ログの「もどる」に当てて Enter で閉じられる"""
    rep = {}
    ctx, pg, errs = page(browser, save={})
    pg.evaluate("() => { window.__tn.startStory('hinata', 'h1'); }")
    pg.wait_for_function('window.__tn.screen === "story"', timeout=10000)
    pg.wait_for_timeout(2600)
    for _ in range(3):
        pg.keyboard.press('Enter')
        pg.wait_for_timeout(250)
    pg.click('#story .stlogbtn')
    pg.wait_for_timeout(300)
    if pg.evaluate("document.querySelector('#story .stlog').hidden"):
        fail(rep, 'the log did not open')
    pg.evaluate("document.querySelector('#story .stlog button').focus()")
    pg.keyboard.press('Enter')
    pg.wait_for_timeout(300)
    if not pg.evaluate("document.querySelector('#story .stlog').hidden"):
        fail(rep, 'Enter on the log back button did not close the log')
    done('log_keys', rep, ctx, errs)


VISIBLE_TEXT_JS = r"""
(sel) => { const root = document.querySelector(sel); if (!root) return null;
  const out = []; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const el = n.parentElement, t = n.textContent.trim(); if (!t || !el) continue;
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    if (r.width < 1 || r.height < 1 || cs.visibility === 'hidden' || +cs.opacity === 0 || el.closest('[hidden]') || (el.closest('details:not([open])') && !el.closest('summary'))) continue;
    out.push(t);
  }
  return out; }
"""


def run_one_pick(browser):
    """主人公を選ぶのは初めの 1 回だけ: 選ぶ画面は絵と名前だけ。メニューは 5 つの一語。物語は地図（いまの話と次の番号だけ）へ行き、もう一度選ばせない"""
    rep = {}
    ctx, pg, errs = page(browser, save={})
    if scr(pg) != 'heroPick':
        fail(rep, f'first screen {scr(pg)}')
    pg.wait_for_timeout(900)
    names = pg.evaluate("[...document.querySelectorAll('#heroPick [data-hero]')].map(b => [b.dataset.hero, b.innerText.trim()])")
    if sorted(names) != [['hinata', 'ひなた'], ['rin', 'りん']]:
        fail(rep, f'hero buttons should show the name only: {names}')
    words = pg.evaluate(VISIBLE_TEXT_JS, '#heroPick')
    if sum(len(w) for w in words) > 20:
        fail(rep, f'too much text on the hero pick: {words}')
    pg.screenshot(path=f'{OUT}/one_pick_1.png')
    pg.click('[data-hero="hinata"]')
    pg.wait_for_function('window.__tn.screen === "story"', timeout=15000)
    pg.evaluate("window.__tn.openScreen('menu')")
    pg.wait_for_timeout(700)
    items = pg.evaluate("[...document.querySelectorAll('#menu [data-menu]')].filter(b => b.offsetParent).map(b => [b.dataset.menu, b.innerText.trim()])")
    if [m for m, _ in items] != ['story', 'dojo', 'climb', 'versus', 'options']:
        fail(rep, f'menu entries: {items}')
    if any(len(w) > 6 or '\n' in w for _, w in items):
        fail(rep, f'menu entries should be one word each: {items}')
    if pg.evaluate("document.querySelectorAll('.maptab, .herocard').length"):
        fail(rep, 'a second place to choose the hero is still there')
    pg.screenshot(path=f'{OUT}/one_pick_2_menu.png')
    pg.click('[data-menu="story"]')
    pg.wait_for_timeout(600)
    if scr(pg) != 'storymap':
        fail(rep, f'the story entry should open the story map, not {scr(pg)}')
    txt = pg.evaluate("document.querySelector('#storymap').innerText")
    if '？？？' in txt or '???' in txt:
        fail(rep, 'the story map lists hidden episodes as ???')
    rungs = pg.evaluate("[...document.querySelectorAll('#storymap [data-rung]')].map(r => [r.dataset.rung, r.dataset.state, r.innerText.trim()]).sort((a, b) => a[0] - b[0])")
    if len(rungs) != 12 or rungs[0][1] != 'cur' or rungs[1][1] != 'next' or any(r[2] for r in rungs[2:]):
        fail(rep, f'the map should show only the current and the next step: {rungs}')
    pg.screenshot(path=f'{OUT}/one_pick_3_map.png')
    pg.click('#btnMapGo')
    pg.wait_for_function('window.__tn.screen === "story" && window.__tn.story.stage === "h1"', timeout=10000)
    done('one_pick', rep, ctx, errs)


def run_versus(browser):
    """対戦は 1 段下: メニューの「対戦」から CPU・ふたりで・れんしゅう・戦績。キャラえらびから戻ると対戦の画面、その次はメニュー"""
    rep = {}
    ctx, pg, errs = page(browser, save={'tn-settings-v2': '{}'})
    pg.evaluate("window.__tn.openScreen('menu')")
    pg.wait_for_timeout(400)
    pg.click('#menu [data-menu="versus"]')
    pg.wait_for_timeout(400)
    if scr(pg) != 'versus':
        fail(rep, f'versus: {scr(pg)}')
    got = pg.evaluate("[...document.querySelectorAll('#versus [data-menu]')].filter(b => b.offsetParent).map(b => b.dataset.menu)")
    if got != ['cpu', '2p', 'practice', 'records']:
        fail(rep, f'versus entries: {got}')
    pg.screenshot(path=f'{OUT}/versus.png')
    pg.click('#versus [data-menu="cpu"]')
    pg.wait_for_timeout(400)
    if scr(pg) != 'setup':
        fail(rep, f'cpu: {scr(pg)}')
    pg.click('#setup [data-back]')
    pg.wait_for_timeout(400)
    if scr(pg) != 'versus':
        fail(rep, f'back from the setup: {scr(pg)}')
    pg.click('#versus [data-back]')
    pg.wait_for_timeout(400)
    if scr(pg) != 'menu':
        fail(rep, f'back from versus: {scr(pg)}')
    done('versus', rep, ctx, errs)


def run_setup_row(browser):
    """キャラえらび: 左右の大きな絵（あなた・あいて）と顔の 1 列だけ。顔の列は光っている側を変える。説明の文は出さない"""
    rep = {}
    ctx, pg, errs = page(browser, save={'tn-settings-v2': '{}'})
    pg.evaluate("window.__tn.settings.mode = 'cpu'; window.__tn.openScreen('setup')")
    pg.wait_for_timeout(700)
    rows = pg.evaluate("document.querySelectorAll('#setup .sufaces').length")
    old = pg.evaluate("document.querySelectorAll('#setup .ccard, #setup .cards').length")
    if rows != 1 or old:
        fail(rep, f'one face row only: rows={rows} old cards={old}')
    words = pg.evaluate(VISIBLE_TEXT_JS, '#setup')
    if sum(len(w) for w in words) > 70:
        fail(rep, f'too much text on the setup: {sum(len(w) for w in words)} {words}')
    sides = pg.evaluate("[...document.querySelectorAll('#setup .sface')].map(b => b.dataset.set.split(':')[1])")
    if not sides or set(sides) != {'0'}:
        fail(rep, f'the face row should first change your character: {sides}')
    pg.screenshot(path=f'{OUT}/setup_1.png')
    pg.click('#suR')
    pg.wait_for_timeout(300)
    sides = pg.evaluate("[...document.querySelectorAll('#setup .sface')].map(b => b.dataset.set)")
    if not sides or any(not x.startswith('char:1:') for x in sides) or 'char:1:random' not in sides:
        fail(rep, f'after tapping the opponent, the row should change the opponent (with random): {sides}')
    pg.click('[data-set="char:1:momo"]')
    pg.wait_for_timeout(300)
    name = pg.evaluate("document.querySelector('#suR .suname').textContent")
    if name != 'もも':
        fail(rep, f'opponent name {name!r}')
    pg.screenshot(path=f'{OUT}/setup_2.png')
    pg.click('#btnGo')
    pg.wait_for_function('["vs", "play"].includes(window.__tn.screen)', timeout=10000)
    chars = pg.evaluate('window.__tn.settings.chars')
    if chars[1] != 'momo':
        fail(rep, f'chars after start {chars}')
    done('setup_row', rep, ctx, errs)


def run_opening(browser):
    """オープニング: はじめての人に自動で流れる。Enter で次の場面、とばすと主人公を選ぶ画面。2 回目は流れない。題名から見直せて、終わると題名へ"""
    rep = {}
    ctx = browser.new_context(viewport={'width': 1280, 'height': 720})
    ctx.add_init_script(script="if (!sessionStorage.getItem('seeded')) { localStorage.clear(); sessionStorage.setItem('seeded', '1'); }")
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.goto(f'{PAGE}?lang=ja&op=1', timeout=90000)
    pg.wait_for_function('window.__tn && window.__tn.screen && window.__tn.screen !== "loading"', timeout=90000)
    if scr(pg) != 'opening':
        fail(rep, f'first screen should be the opening: {scr(pg)}')
    pg.wait_for_timeout(1500)
    first = pg.evaluate("[document.getElementById('opening').dataset.scene, document.getElementById('opLine').textContent]")
    if first[0] != 'rain' or '色の雨' not in first[1]:
        fail(rep, f'first scene {first}')
    pg.screenshot(path=f'{OUT}/opening_1.png')
    pg.keyboard.press('Enter')
    pg.wait_for_timeout(500)
    if pg.evaluate("document.getElementById('opening').dataset.scene") != 'tide':
        fail(rep, 'Enter did not go to the next scene')
    for _ in range(2):
        pg.keyboard.press('Enter')
        pg.wait_for_timeout(400)
    pg.wait_for_timeout(1600)
    pg.screenshot(path=f'{OUT}/opening_2_duel.png')
    pg.click('#btnOpSkip')
    pg.wait_for_timeout(500)
    if scr(pg) != 'heroPick':
        fail(rep, f'after skipping: {scr(pg)}')
    pg.reload()
    pg.wait_for_function('window.__tn && window.__tn.screen && window.__tn.screen !== "loading"', timeout=90000)
    if scr(pg) != 'heroPick':
        fail(rep, f'the opening played again after it was skipped: {scr(pg)}')
    pg.evaluate("window.__tn.openScreen('title')")
    pg.wait_for_timeout(800)
    pg.click('#btnOpening')
    pg.wait_for_timeout(400)
    if scr(pg) != 'opening':
        fail(rep, f'the title button did not replay the opening: {scr(pg)}')
    for _ in range(5):
        pg.keyboard.press('Enter')
        pg.wait_for_timeout(300)
    pg.wait_for_timeout(500)
    if scr(pg) != 'title':
        fail(rep, f'after the replay ends: {scr(pg)}')
    done('opening', rep, ctx, errs)


def run_pick_leave(browser):
    """りんを選んで世界が回っている間に「メニュー」を押したら、物語はメニューにかぶさって始まらない"""
    rep = {}
    ctx, pg, errs = page(browser, save={})
    pg.click('[data-hero="rin"]')
    pg.wait_for_timeout(200)
    pg.click('#btnPickMenu')
    pg.wait_for_timeout(1800)
    if scr(pg) != 'menu':
        fail(rep, f'story took over after leaving the pick: {scr(pg)}')
    done('pick_leave', rep, ctx, errs)


def run_raise_hold(browser):
    """2026-11-28 依頼主「右クリック押しっぱなしでせりあがらない」: よーいの間に右クリックを押しはじめ、押したまま試合が動いたら上がる"""
    rep = {}
    ctx, pg, errs = page(browser, save={'tn-op': '1'})
    pg.mouse.click(300, 25)
    pg.evaluate("() => { window.__tn.startStory('rin', 'r3'); }")
    for _ in range(200):
        s = st(pg)
        if scr(pg) == 'play' and s['phase'] == 'match':
            break
        if scr(pg) == 'story':
            pg.evaluate("document.querySelector('#story .stskip') && document.querySelector('#story .stskip').click()")
        elif s['stut'] and not s['stut']['done']:
            pg.evaluate('window.__tn.finishTut()')
        elif scr(pg) == 'vs':
            pg.keyboard.press('Enter')
        pg.wait_for_timeout(100)
    frame = pg.evaluate('window.__tn.match.frame')
    box = pg.evaluate('window.__tn.boardBox(0)')
    pg.mouse.move(box['X'] + 3 * box['s'], box['Y'] + 6 * box['s'])
    pg.mouse.down(button='right')
    pg.wait_for_timeout(3500)
    rc = pg.evaluate('window.__tn.match.players[0].board.riseCount')
    pg.mouse.up(button='right')
    if frame != 0:
        fail(rep, f'the press did not start during the countdown (frame {frame})')
    if rc < 2:
        fail(rep, f'holding the right button from the countdown did not raise the stack (rises {rc})')
    done('raise_hold', rep, ctx, errs)


def run_click_swap(browser):
    """2026-11-28「操作がつっかかる」: ならべる派のマウスで、パネルの真ん中寄りを動かさずにクリックしても、近い境目の 2 枚が入れ替わる"""
    rep = {}
    ctx, pg, errs = page(browser, save={'tn-op': '1'})
    pg.mouse.click(300, 25)
    pg.evaluate("() => { window.__tn.startStory('rin', 'r3'); }")
    for _ in range(200):
        s = st(pg)
        if scr(pg) == 'play' and s['phase'] == 'match' and pg.evaluate('window.__tn.match.frame') > 60:
            break
        if scr(pg) == 'story':
            pg.evaluate("document.querySelector('#story .stskip') && document.querySelector('#story .stskip').click()")
        elif s['stut'] and not s['stut']['done']:
            pg.evaluate('window.__tn.finishTut()')
        elif scr(pg) == 'vs':
            pg.keyboard.press('Enter')
        pg.wait_for_timeout(100)
    snap = "() => { const b = window.__tn.match.players[0].board; return { C: Array.from(b.C), rc: b.riseCount, rise: b.rise }; }"
    swapped = False
    for attempt in range(6):
        box = pg.evaluate('window.__tn.boardBox(0)')
        a = pg.evaluate(snap)
        # 下から 2 段目の、2 列目の右寄り（2.3 マス）→ 近い境目は 1 と 2 の間（境目からは 0.3 マス離れている）
        x = box['X'] + 2.3 * box['s']
        y = box['Y'] + (11 - 1 + 0.5 - a['rise']) * box['s']
        pg.mouse.click(x, y)
        pg.wait_for_timeout(120)
        b = pg.evaluate(snap)
        if a['rc'] != b['rc']:
            continue
        diff = [i for i in range(len(a['C'])) if a['C'][i] != b['C'][i]]
        if len(diff) == 2 and diff[1] == diff[0] + 1 and diff[0] % 6 == 1 and a['C'][diff[0]] == b['C'][diff[1]]:
            swapped = True
            break
        rep.setdefault('tries', []).append(diff)
    if not swapped:
        fail(rep, 'a click on the middle of a panel did not swap the two panels at the nearest border')
    done('click_swap', rep, ctx, errs)


def run_talk_frames(browser):
    """2026-11-28「会話の立ち絵に動き・まばたき・口パク」: 話しているあいだ目と口の絵に入れ替わり、重ねた絵が元の絵を透かさない（四角い穴が開かない）"""
    rep = {}
    ctx, pg, errs = page(browser, save={'tn-op': '1'})
    pg.mouse.click(300, 25)
    pg.evaluate("() => { window.__tn.startStory('rin', 'r5'); }")
    pg.wait_for_function('window.__tn.screen === "story"', timeout=30000)
    seen = None
    for _ in range(12):
        for _ in range(50):
            seen = pg.evaluate("() => { const i = [...document.querySelectorAll('#story .stp')].find(i => !i.hidden && i.src.startsWith('blob:')); return i ? { src: i.src, base: new URL(`assets/tsunagu-naraberu/chara/${i.dataset.id}/${i.dataset.expr}.webp`, location.href).href } : null; }")
            if seen:
                break
            pg.wait_for_timeout(50)
        if seen or scr(pg) != 'story':
            break
        pg.mouse.click(640, 360)
        pg.wait_for_timeout(300)
    if not seen:
        fail(rep, 'no blink or mouth frame was shown while the characters talked')
        done('talk_frames', rep, ctx, errs)
        return
    # 元の絵より透けた画素があれば、重ね方がまちがっている（差し替えの絵は元の絵の上に重ねるだけ）
    worse = pg.evaluate("""async ({ src, base }) => {
      const load = u => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = u; });
      const [a, b] = await Promise.all([load(src), load(base)]);
      const px = im => { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
      const A = px(a), B = px(b);
      let n = 0;
      for (let i = 3; i < A.length; i += 4) if (A[i] + 8 < B[i]) n++;
      return { n, w: a.naturalWidth, h: a.naturalHeight, bw: b.naturalWidth };
    }""", seen)
    rep['frame'] = {'base': '/'.join(seen['base'].split('/')[-2:]), **worse}
    if worse['w'] != worse['bw']:
        fail(rep, 'the talk frame is not the same size as the sprite')
    if worse['n'] > 0:
        fail(rep, f"the talk frame is see-through where the sprite is not ({worse['n']} pixels)")
    done('talk_frames', rep, ctx, errs)


# 落ちてくる組の真上へ、マウスの左ボタンの押下を送る（組の位置を読むのと同じ瞬間に送るので、押すまでに組がずれない）
CLICK_ON_PIECE = """() => {
  const b = window.__tn.match.players[0].board, p = b.piece, box = window.__tn.boardBox(0);
  if (!p || !box) return null;
  const x = box.X + (p.x + 0.5) * box.s, y = box.Y + (p.y - 0.5) * box.s, cv = document.getElementById('stage');
  for (const type of ['pointermove', 'pointerdown', 'pointerup'])
    cv.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse', button: 0, buttons: type === 'pointerdown' ? 1 : 0, clientX: x, clientY: y, bubbles: true, cancelable: true }));
  return { id: b.pieceId, rot: p.rot };
}"""


def click_drop_case(browser, save):
    """つなぐ派の試合で組の真上を 4 回左クリックし、そのたびに落ちたか・回ったかを返す"""
    ctx, pg, errs = page(browser, save=save)
    pg.mouse.click(300, 25)
    pg.evaluate("() => { window.__tn.startStory('hinata', 'h3'); }")
    for _ in range(200):
        s = st(pg)
        if scr(pg) == 'play' and s['phase'] == 'match' and pg.evaluate('window.__tn.match.frame') > 60 and pg.evaluate('!!window.__tn.match.players[0].board.piece'):
            break
        if scr(pg) == 'story':
            pg.evaluate("document.querySelector('#story .stskip') && document.querySelector('#story .stskip').click()")
        elif s['stut'] and not s['stut']['done']:
            pg.evaluate('window.__tn.finishTut()')
        elif scr(pg) == 'vs':
            pg.keyboard.press('Enter')
        pg.wait_for_timeout(100)
    kind = pg.evaluate("window.__tn.match && window.__tn.match.players[0].kind")
    got = []
    for _ in range(4):
        pg.wait_for_function('!!window.__tn.match.players[0].board.piece', timeout=8000)
        a = pg.evaluate(CLICK_ON_PIECE)
        pg.wait_for_timeout(220)
        b = pg.evaluate("() => { const b = window.__tn.match.players[0].board; return { id: b.pieceId, rot: b.piece ? b.piece.rot : null }; }")
        got.append('drop' if b['id'] != a['id'] else ('rotate' if b['rot'] != a['rot'] else 'none'))
        pg.wait_for_timeout(500)
    ctx.close()
    return kind, got, errs


def run_click_drop(browser):
    """2026-11-28「ぷよの左クリックが状況によって落とすのと回すのが変わって操作しづらい」: 左クリックは、組の真上を押しても落とす。
    「クリックで落とす」を切ったときは、左クリックはいつも回す"""
    rep = {}
    kind, got, errs = click_drop_case(browser, {'tn-op': '1'})
    rep['on'] = got
    if kind != 'tsunagu':
        fail(rep, f'h3 is not a linker match ({kind})')
    if got != ['drop'] * 4:
        fail(rep, f'a left click on the falling pair did not always drop it: {got}')
    kind, got2, errs2 = click_drop_case(browser, {'tn-op': '1', 'tn-settings-v2': json.dumps({'mouseDrop': False})})
    rep['off'] = got2
    if got2 != ['rotate'] * 4:
        fail(rep, f'with click-to-drop off, a left click on the pair did not always rotate it: {got2}')
    if errs or errs2:
        fail(rep, 'errors: ' + ' | '.join((errs + errs2)[:4]))
    RESULTS['click_drop'] = rep
    print('click_drop', 'PASS' if not rep.get('fail') else 'FAIL ' + json.dumps(rep['fail'], ensure_ascii=False), json.dumps({k: v for k, v in rep.items() if k != 'fail'}), flush=True)


HONKI_SAVE = {'v': 3, 'last': 'hinata', 'seenTrue': False, 'bonus': False, 'legacyYui': False,
              'routes': {'hinata': {'current': 'h12', 'cleared': [f'h{i}' for i in range(1, 12)], 'losses': {}, 'skipped': [], 'done': False, 'strong': False},
                         'rin': {'current': 'r1', 'cleared': [], 'losses': {}, 'skipped': [], 'done': False, 'strong': False}}}
HK = 'window.__tn.story.honki'


def honki_page(browser, touch):
    """ひなたの 12 話の試合を始め、90 秒にして本気の 2 秒（両方の盤が止まる）に入ったところで返す"""
    size = (390, 844) if touch else (1280, 720)
    ctx = browser.new_context(viewport={'width': size[0], 'height': size[1]}, is_mobile=touch, has_touch=touch)
    seed = {'tn-op': '1', 'tn-story-v3': json.dumps(HONKI_SAVE), 'tn-settings-v2': '{}'}
    ctx.add_init_script(script=f"if (!sessionStorage.getItem('seeded')) {{ localStorage.clear(); const s = {json.dumps(seed)}; for (const k in s) localStorage.setItem(k, s[k]); sessionStorage.setItem('seeded', '1'); }}")
    if not touch:
        with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fakepad.js'), encoding='utf-8') as f:
            ctx.add_init_script(script=f.read())
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.on('console', lambda c: errs.append('console ' + c.text[:200]) if c.type == 'error' and 'favicon' not in c.text else None)
    pg.goto(f'{PAGE}?lang=ja', timeout=90000)
    pg.wait_for_function('window.__tn && window.__tn.screen && window.__tn.screen !== "loading"', timeout=90000)
    pg.evaluate("() => { window.__tn.startStory('hinata', 'h12'); }")
    for _ in range(300):
        s = st(pg)
        if scr(pg) == 'play' and s['phase'] == 'match' and pg.evaluate('window.__tn.match.frame') > 20:
            break
        if scr(pg) == 'story':
            pg.evaluate("document.querySelector('#story .stskip') && document.querySelector('#story .stskip').click()")
        elif s['stut'] and not s['stut']['done']:
            pg.evaluate('window.__tn.finishTut()')
        elif scr(pg) == 'vs':
            pg.keyboard.press('Enter')
        pg.wait_for_timeout(100)
    pg.evaluate('window.__tn.match.frame = 90 * 60')
    pg.wait_for_function(HK + '.done && ' + HK + '.left > 1.5', timeout=5000, polling=16)   # 本気の 2 秒の始まりで捕まえる（重いときも、はじく間が収まるように）
    return ctx, pg, errs


def run_honki_input(browser):
    """本気の 2 秒（両方の盤が止まる）に押した操作は、解けたあとに持ち越さない。コントローラーの Start で一時停止できる
    （旧 e2e_m5 honki_input を、物語の作り直し後の 12 話に移した）"""
    rep = {}
    ctx, pg, errs = honki_page(browser, True)
    B = pg.evaluate('window.__tn.boardBox(0)')
    id0 = pg.evaluate('window.__tn.match.players[0].board.pieceId')
    cdp = ctx.new_cdp_session(pg)
    x, y = B['X'] + 3 * B['s'], B['Y'] + 4 * B['s']
    inside = 0   # 本気の 2 秒の間に終わったはじき（重いときは 1 回が遅いので、残り 0.4 秒を切ったらやめる）
    for _ in range(4):   # 下へはじく（すぐ落とす）
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
        for k in range(1, 5):
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y + k * B['s'] * 0.8}]})
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        left = pg.evaluate(HK + '.left')
        if left <= 0:
            break
        inside += 1
        if left < 0.4:
            break
        pg.wait_for_timeout(60)
    pg.wait_for_function(HK + '.left <= 0', timeout=5000)
    pg.wait_for_timeout(350)
    id1 = pg.evaluate('window.__tn.match.players[0].board.pieceId')
    rep['touch'] = f'{inside} flicks inside the honki pause, pieceId {id0} -> {id1}'
    if inside < 2:
        fail(rep, f'only {inside} flicks landed inside the honki pause (too slow to test)')
    if id1 - id0 > 1:
        fail(rep, f'flicks during honki dropped {id1 - id0} pairs after it ended')
    errs_t = errs
    ctx.close()
    # マウス（右クリックで回す・左クリックで落とす）と、コントローラーの Start
    ctx, pg, errs = honki_page(browser, False)
    B = pg.evaluate('window.__tn.boardBox(0)')
    id0 = pg.evaluate('window.__tn.match.players[0].board.pieceId')
    for _ in range(3):
        pg.mouse.click(B['X'] + 4.5 * B['s'], B['Y'] + 6 * B['s'], button='right')
    pg.mouse.click(B['X'] + 4.5 * B['s'], B['Y'] + 6 * B['s'])
    pg.evaluate('window.__fakePad.press(9)'); pg.wait_for_timeout(120); pg.evaluate('window.__fakePad.release(9)')
    pg.wait_for_timeout(120)
    if scr(pg) != 'pause':
        fail(rep, f'Start did not pause during honki ({scr(pg)})')
    else:
        pg.keyboard.press('p')
        pg.wait_for_function('window.__tn.screen === "play"', timeout=3000)
    pg.wait_for_function(HK + '.left <= 0', timeout=5000)
    pg.wait_for_timeout(350)
    id1 = pg.evaluate('window.__tn.match.players[0].board.pieceId')
    rot = pg.evaluate('window.__tn.match.players[0].board.piece && window.__tn.match.players[0].board.piece.rot')
    rep['mouse'] = f'pieceId {id0} -> {id1}, rot {rot}'
    if id1 != id0 or rot not in (0, None):
        fail(rep, f'mouse input during honki carried over (pieceId {id0} -> {id1}, rot {rot})')
    done('honki_input', rep, ctx, errs_t + errs)
    print('   ', json.dumps({k: v for k, v in rep.items() if k != 'fail'}, ensure_ascii=False), flush=True)


# 見本の盤 2 枚の、描かれている画素の数と、絵の指紋（変わったかを見る）と、画面の中か
PICK_DEMO_JS = """() => [...document.querySelectorAll('#heroPick .pkdemo')].map(c => {
  const r = c.getBoundingClientRect(), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let ink = 0, sum = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 200) { ink++; sum = (sum + d[i - 3] * 3 + d[i - 2] * 5 + d[i - 1] * 7 + i) % 1000003; }
  return { kind: c.dataset.kind, hero: c.closest('[data-hero]').dataset.hero, ink, sum, inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.width > 40,
           cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
})"""


def run_pick_demo(browser):
    """2026-11-28 依頼主「最初の主人公選択で、つなぐ派とならべる派のパズルがどういうものかを視覚的に分かるようにしてから選べるように」:
    選ぶ画面に、その子のパズルが動く見本の盤が 2 枚（字の説明は足さない）。見本を押してもその子を選べる。動きを減らす設定では動かさない"""
    rep = {}
    for size, mobile in (((1280, 720), False), ((390, 844), True)):
        ctx, pg, errs = page(browser, size=size, mobile=mobile, save={'tn-op': '1'})
        if scr(pg) != 'heroPick':
            fail(rep, f'{size}: first screen {scr(pg)}')
        # 4 秒のあいだ 0.4 秒ごとに見る（「つなげて消す」が消え終わったあとの約 1 秒は盤が空になる）
        snaps = []
        for _ in range(10):
            pg.wait_for_timeout(400)
            snaps.append(pg.evaluate(PICK_DEMO_JS))
        a = snaps[-1]
        rep[f'{size[0]}'] = [(d['kind'], max(sn[i]['ink'] for sn in snaps)) for i, d in enumerate(a)]
        if sorted((d['hero'], d['kind']) for d in a) != [('hinata', 'tsunagu'), ('rin', 'naraberu')]:
            fail(rep, f'{size}: demos should be linkers for hinata and liners for rin: {a}')
        for i, d in enumerate(a):
            if not all(sn[i]['inside'] for sn in snaps):
                fail(rep, f'{size}: the {d["kind"]} demo is off the screen')
            if max(sn[i]['ink'] for sn in snaps) < 200:
                fail(rep, f'{size}: the {d["kind"]} demo draws almost nothing')
            if len({sn[i]['sum'] for sn in snaps}) < 3:
                fail(rep, f'{size}: the {d["kind"]} demo hardly moved in 4 s')
        words = pg.evaluate(VISIBLE_TEXT_JS, '#heroPick')
        if sum(len(w) for w in words) > 20:
            fail(rep, f'{size}: too much text on the hero pick: {words}')
        # 見本の盤の真ん中を押すと、その子の物語が始まる
        rin = [d for d in a if d['hero'] == 'rin'][0]
        (pg.touchscreen.tap if mobile else pg.mouse.click)(rin['cx'], rin['cy'])
        try:
            pg.wait_for_function('window.__tn.screen === "story"', timeout=8000)
            stage = pg.evaluate('window.__tn.story.stage') or ''
            if not stage.startswith('r'):
                fail(rep, f'{size}: pressing the liners demo did not pick rin (stage {stage})')
        except Exception:  # noqa: BLE001
            fail(rep, f'{size}: pressing the liners demo did not start a story ({scr(pg)})')
        if errs:
            fail(rep, f'{size}: errors: ' + ' | '.join(errs[:3]))
        ctx.close()
    # 動きを減らす設定: 絵は出すが動かさない（描くのは開いたときの 1 回だけ。描いた回数を数える）
    ctx, pg, errs = page(browser, save={'tn-op': '1', 'tn-settings-v2': json.dumps({'reduceMotion': True})})
    pg.evaluate("() => { window.__pickPaints = 0; const cr = CanvasRenderingContext2D.prototype.clearRect; CanvasRenderingContext2D.prototype.clearRect = function (...a) { if (this.canvas.classList.contains('pkdemo')) window.__pickPaints++; return cr.apply(this, a); }; }")
    pg.evaluate("window.__tn.openScreen('heroPick')")   # 設定の保存がある人は題名から始まる
    pg.wait_for_timeout(3000)
    b = pg.evaluate(PICK_DEMO_JS)
    paints = pg.evaluate('window.__pickPaints')
    rep['calm'] = {'demos': [(d['kind'], d['ink']) for d in b], 'paints': paints}
    if len(b) != 2:
        fail(rep, f'reduce motion: {len(b)} demos on the hero pick')
    for d in b:
        if d['ink'] < 200:
            fail(rep, f'reduce motion: the {d["kind"]} demo draws almost nothing')
    if paints != 2:
        fail(rep, f'reduce motion: the demos were painted {paints} times in 3 s (want once each)')
    done('pick_demo', rep, ctx, errs)
    print('   ', json.dumps({k: v for k, v in rep.items() if k != 'fail'}, ensure_ascii=False), flush=True)


def story_to_result(pg, route, sid, winner=0):
    """物語の話を始めて試合まで進め、この勝ち負けで終えて結果の画面を出す"""
    pg.evaluate(f"() => {{ window.__tn.startStory('{route}', '{sid}'); }}")
    for _ in range(200):
        s = st(pg)
        if scr(pg) == 'play' and s['phase'] == 'match' and pg.evaluate('window.__tn.match.frame') > 20:
            break
        if scr(pg) == 'story':
            pg.evaluate("document.querySelector('#story .stskip') && document.querySelector('#story .stskip').click()")
        elif s['stut'] and not s['stut']['done']:
            pg.evaluate('window.__tn.finishTut()')
        elif scr(pg) == 'vs':
            pg.keyboard.press('Enter')
        pg.wait_for_timeout(100)
    pg.evaluate(f'window.__tn.win({winner})')
    pg.wait_for_function('window.__tn.screen === "result"', timeout=15000)
    pg.wait_for_timeout(300)


def run_auto_next(browser):
    """2026-11-29 依頼主「10 分以上離脱させない仕組みを確実に」: 勝ったら結果の画面に見通しの 1 行が出て、何もしなくても次の会話へ進む。
    結果の画面のほかの所を押したら進まない。負けたときは自動では進まない"""
    rep = {}
    ctx, pg, errs = page(browser, save={'tn-op': '1'})
    pg.mouse.click(300, 25)
    story_to_result(pg, 'hinata', 'h2')
    goal = pg.evaluate("() => { const e = document.getElementById('resultGoal'); return e.hidden ? null : e.textContent; }")
    rep['goal'] = goal
    if goal != 'あと 5 話でコマが仲間に':   # 1 話をとばして 2 話に勝った（勝った・とばした話が 1 つ）
        fail(rep, f'goal line after winning h2: {goal}')
    if not pg.evaluate("() => document.getElementById('btnStoryNext').classList.contains('autonext')"):
        fail(rep, 'the next button does not show the auto-advance line')
    try:
        pg.wait_for_function('window.__tn.screen === "story"', timeout=9000)
    except Exception:  # noqa: BLE001
        fail(rep, f'did not move on by itself after a win (screen {scr(pg)})')
    # 止める: 結果の画面のほかの所を押す
    pg.evaluate("() => window.__tn.openScreen('menu')")
    pg.wait_for_timeout(300)
    story_to_result(pg, 'hinata', 'h3')
    box = pg.evaluate("() => { const r = document.getElementById('resultTitle').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }")
    pg.mouse.click(box[0], box[1])
    pg.wait_for_timeout(8000)
    if scr(pg) != 'result':
        fail(rep, f'moved on although the player touched the result screen ({scr(pg)})')
    # 負けたら自動では進まない・見通しも出さない
    pg.evaluate("() => window.__tn.openScreen('menu')")
    pg.wait_for_timeout(300)
    story_to_result(pg, 'hinata', 'h3', winner=1)
    lost = pg.evaluate("() => ({ goal: !document.getElementById('resultGoal').hidden, auto: document.getElementById('btnStoryNext').classList.contains('autonext') })")
    pg.wait_for_timeout(7500)
    if lost['goal'] or lost['auto'] or scr(pg) != 'result':
        fail(rep, f'after a loss: {lost}, screen {scr(pg)}')
    done('auto_next', rep, ctx, errs)


def main():
    runs = [('first', run_first), ('route_hinata', lambda b: run_route(b, 'hinata')), ('route_rin', lambda b: run_route(b, 'rin')), ('resume', run_resume),
            ('legacy', run_legacy), ('settings', run_settings), ('dojo', run_dojo), ('phone', run_phone), ('english', run_english), ('pick_leave', run_pick_leave),
            ('climb_skip', run_climb_skip), ('late_more', run_late_more), ('focus_locked', run_focus_locked), ('tut_pause', run_tut_pause), ('bonus', run_bonus), ('log_keys', run_log_keys),
            ('focus_lost', run_focus_lost), ('pause_enter', run_pause_enter), ('one_pick', run_one_pick), ('versus', run_versus), ('setup_row', run_setup_row), ('opening', run_opening), ('raise_hold', run_raise_hold), ('click_swap', run_click_swap), ('talk_frames', run_talk_frames), ('click_drop', run_click_drop), ('honki_input', run_honki_input), ('pick_demo', run_pick_demo), ('auto_next', run_auto_next)]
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
