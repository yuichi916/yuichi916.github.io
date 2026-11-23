# ツナラベ！ M2a「主人公を選ぶ・コントローラー・マウス」の通しの確認（実画面・Python Playwright、channel="chrome"）。M1 の確認を引き継ぐ。
# 使い方: python _dev/tsunagu-naraberu/serve.py & python _dev/tsunagu-naraberu/e2e_m2a.py <出力の場所> [組み合わせの絞り込み]
# 組み合わせ: 窓 1280x720・390x844（タッチ）・800x800 × ?lang=ja / en × サイト（ひなた）/ Bridge のまね役（?pgmock=1、りん）。
# ほかに: mouse_only（キーを一度も押さず、りんの 3 話まで・せり上げ）・pad_only（まねのコントローラーだけで、ひなた）・v1（M1 の保存の読み替え）。
# 確かめること（計画 Task 9 の 1〜9）:
#  1 開いてから最初の組を人の手で動かせる（課題 1）まで 10 秒以内（会話はクリックで進める）
#  2 課題 1・2 は本物の操作（パソコン=マウス、スマホ=指のなぞり）で達成。課題 3 で相手の盤におじゃま 18 以上
#  3 試合は autopilot で勝ち、「つぎへ」を 2 回続けて押しても 2 話は 1 回だけ始まる
#  4 2 話の試合で自分の盤におじゃま 6。再読み込み → 題名に「つづきから」、押すと 2 話から
#  5 en では画面の文字に日本語 0
#  6 見えている文字の箱が画面の外に出ず、重ならない（会話・課題の 1 行・結果・メニュー）
#  7 課題の途中で 1280x720 → 800x800 に変えても、手本の手が盤の中
#  8 まね役: get 1 回・game_ready 1 回・広告は 1 話を勝つ前 0 回、1 話の「つぎへ」で 1 回
#  9 コンソールのエラー 0（favicon を除く）
#  M2a: 開くと主人公を選ぶ画面・札を押して 10 秒以内に最初の課題、盤の下の操作の絵と主人公の札が重ならない
import json
import os
import re
import sys
import time
import traceback

from playwright.sync_api import sync_playwright

BASE = os.environ.get('TN_BASE', 'http://127.0.0.1:8861/tsunagu-naraberu.html')
OUT = sys.argv[1] if len(sys.argv) > 1 else 'e2e_out'
ONLY = sys.argv[2] if len(sys.argv) > 2 else ''
JP = re.compile(r'[぀-ヿ一-鿿]')
SIZES = [('pc', 1280, 720, False), ('phone', 390, 844, True), ('square', 800, 800, False)]
GARB_T = 6
GARB_N = 9
FAKEPAD = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fakepad.js')

BOXES_JS = r"""
(groups) => {
  const W = innerWidth, H = innerHeight, out = [];
  const visible = el => {
    if (el.hidden || el.closest('[hidden]')) return false;
    const ov = el.closest('.overlay');
    if (ov && !ov.classList.contains('on')) return false;
    const st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden' || +st.opacity === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  for (const sels of groups) {
    const els = [];
    for (const s of sels) for (const el of document.querySelectorAll(s)) if (visible(el)) els.push([s, el.getBoundingClientRect()]);
    for (const [s, r] of els) if (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1) out.push(`out: ${s} [${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}] in ${W}x${H}`);
    for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
      const [sa, a] = els[i], [sb, b] = els[j];
      if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) {
        const inA = a.left <= b.left && a.right >= b.right && a.top <= b.top && a.bottom >= b.bottom;
        const inB = b.left <= a.left && b.right >= a.right && b.top <= a.top && b.bottom >= a.bottom;
        if (!inA && !inB) out.push(`overlap: ${sa} x ${sb}`);
      }
    }
  }
  return out;
}
"""


def run_combo(browser, size, lang, mode, out, hero='hinata'):
    name, W, H, touch = size
    key = f'{name}_{lang}_{mode}_{hero}'
    first_step = 'place' if hero == 'hinata' else 'swap'
    stage2 = 'h2' if hero == 'hinata' else 'r2'
    rep = {'key': key, 'fails': [], 'notes': [], 'shots': []}
    fail = rep['fails'].append
    note = rep['notes'].append
    ctx = browser.new_context(viewport={'width': W, 'height': H}, has_touch=touch, is_mobile=touch, device_scale_factor=1)
    pg = ctx.new_page()
    errs = []
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
    cdp = ctx.new_cdp_session(pg) if touch else None
    jp_seen = []

    def shot(tag):
        p = os.path.join(out, f'{key}_{tag}.png')
        pg.screenshot(path=p)
        rep['shots'].append(p)

    def jp_check(where):
        if lang != 'en':
            return
        txt = pg.evaluate('document.body.innerText')
        hits = JP.findall(txt)
        if hits:
            jp_seen.append(f'{where}: {"".join(hits[:30])}')

    def boxes(where, groups):
        for m in pg.evaluate(BOXES_JS, groups):
            fail(f'6 {where}: {m}')

    def screen():
        return pg.evaluate('window.__tn ? window.__tn.screen : null')

    def story():
        return pg.evaluate('window.__tn.story')

    def tap_talk():
        if touch:
            pg.tap('#story .sttext')
        else:
            pg.click('#story .sttext')

    def talk_through(limit=12):
        n = 0
        while screen() == 'story' and n < limit:
            pg.wait_for_timeout(220)
            tap_talk()
            n += 1
        return n

    def board():
        return pg.evaluate('window.__tn.boardBox(0)')

    def touch_path(points, ms):
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': points[0][0], 'y': points[0][1]}]})
        for x, y in points[1:]:
            pg.wait_for_timeout(ms / max(1, len(points) - 1))
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y}]})
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})

    def act_to_col(col):
        B = board()
        s = B['s']
        if touch:
            piece_x = pg.evaluate('window.__tn.match.players[0].board.piece ? window.__tn.match.players[0].board.piece.x : 2')
            dx = (col - piece_x) * s
            x0, y0 = B['X'] + s * 3, B['Y'] + s * 7
            if dx:
                touch_path([(x0 + dx * i / 8 + (4 if dx > 0 else -4) * (i == 8), y0) for i in range(9)], 320)
                pg.wait_for_timeout(250)
            # 下へはらう（1 秒に 12 マス以上の速さ）。負荷で遅れて「はらう」にならなかったら、まだ宙にある組をもう一度はらう
            locks0 = pg.evaluate('window.__tn.story.stut ? window.__tn.story.stut.idx : -1')
            pg.evaluate('window.__e2eCells0 = window.__tn.match.players[0].board.grid.flat().filter(v => v).length')
            for _ in range(3):
                touch_path([(x0, y0), (x0, y0 + s * 3.5)], 20)
                pg.wait_for_timeout(500)
                still = pg.evaluate('(() => { const st = window.__tn.story.stut; const b = window.__tn.match && window.__tn.match.players[0].board; return !!(st && !st.done && b && b.piece && b.piece.y <= 3 && b.grid.flat().filter(v => v).length === (window.__e2eCells0 ?? -1)); })()')
                if not still or pg.evaluate('window.__tn.story.stut ? window.__tn.story.stut.idx : -1') != locks0:
                    break
                note('2 flick retried (touch too slow under load)')
        else:
            x, y = B['X'] + s * (col + 0.5), B['Y'] + s * 8
            pg.mouse.move(x, y, steps=5)
            pg.wait_for_timeout(350)
            pg.mouse.click(x, y)

    def rise():
        return pg.evaluate('(window.__tn.match && window.__tn.match.players[0].board.rise) || 0')

    def ncell(x, row):
        B = board(); s = B['s']
        return B['X'] + (x + 0.5) * s, B['Y'] + (row - 0.5 - rise()) * s

    def n_drag(x0, x1, row):
        (ax, ay), (bx, by) = ncell(x0, row), ncell(x1, row)
        if touch:
            touch_path([(ax + (bx - ax) * i / 8, ay) for i in range(9)], 360)
        else:
            pg.mouse.move(ax, ay); pg.mouse.down(); pg.mouse.move(bx, by, steps=6); pg.wait_for_timeout(120); pg.mouse.up()

    def n_raise(ms=1000):
        if touch:
            r = pg.evaluate("(() => { const b = document.querySelector('#padN button'); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': r[0], 'y': r[1]}]})
            pg.wait_for_timeout(ms)
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        else:
            x, y = ncell(3, 6)
            pg.mouse.move(x, y); pg.mouse.down(button='right'); pg.wait_for_timeout(ms); pg.mouse.up(button='right')

    def rin_tutorial():
        # swap: 境目のクリック（指はなぞる）
        if touch:
            n_drag(0, 1, 11)
        else:
            B = board(); s = B['s']
            pg.mouse.click(B['X'] + 1 * s, B['Y'] + (11 - 0.5 - rise()) * s)
        pg.wait_for_function('!window.__tn.story.stut || window.__tn.story.stut.step !== "swap"', timeout=12000)
        n_drag(3, 2, 11)
        pg.wait_for_function('window.__tn.story.stut && window.__tn.story.stut.step === "raise"', timeout=12000)
        pg.wait_for_timeout(500)
        boxes('tutorial raise', [['#tutLine'], ['#ctlBar']])
        n_raise(1000)
        pg.wait_for_function('window.__tn.story.stut && window.__tn.story.stut.step === "bigchain" && !window.__tn.story.stut.hold', timeout=12000)   # 相手の盤が入りきるまで待つ
        n_drag(1, 0, 10)
        best = 0
        for _ in range(90):
            g = pg.evaluate(f'(() => {{ const m = window.__tn.match; return m && m.players.length === 2 ? m.players[1].board.C.filter(v => v === {GARB_N}).length : -1; }})()')
            best = max(best, g)
            if best >= 12:
                break
            pg.wait_for_timeout(100)
        shot('3_bigchain')
        note(f'2 opponent junk cells {best}')
        if best < 12:
            fail(f'2 opponent junk cells {best} < 12')
        pg.wait_for_function('!window.__tn.story.stut', timeout=8000)

    def pick_hero():
        pg.wait_for_function('window.__tn && window.__tn.screen === "heroPick"', timeout=15000)
        pg.wait_for_timeout(300)
        shot('0_pick')
        jp_check('pick')
        boxes('pick', [['#heroPick .herocard', '#pickDevices', '#heroPick h2', '#btnPickMenu']])
        sel = f'[data-hero="{hero}"]'
        if touch:
            pg.tap(sel)
        else:
            pg.click(sel)

    try:
        url = f'{BASE}?lang={lang}' + (f'&pgmock=1&pglang={lang}' if mode == 'pgmock' else '')
        t0 = time.time()
        pg.goto(url)
        pick_hero()
        pg.wait_for_function('window.__tn && window.__tn.screen === "story"', timeout=15000)
        pg.wait_for_timeout(300)
        shot('1_talk')
        jp_check('talk')
        boxes('talk', [['#story .stbox', '#story .stskip'], ['#story .stskip', '#story .stname']])
        talk_through()
        pg.wait_for_function('window.__tn.screen === "play" && window.__tn.story.stut && window.__tn.story.stut.step === "' + first_step + '"', timeout=10000)
        t_play = time.time() - t0
        note(f'1 first move possible at {t_play:.1f}s')
        if t_play > 10:
            fail(f'1 first move at {t_play:.1f}s > 10s')
        pg.wait_for_timeout(900)
        shot('2_tut1')
        jp_check('tutorial')
        boxes('tutorial', [['#tutLine']])
        tl = pg.evaluate("document.getElementById('tutLine').getBoundingClientRect().bottom")
        if tl > board()['Y'] + 1:
            fail(f'6 tutorial: tutLine bottom {tl:.0f} over board top {board()["Y"]:.0f}')

        # 7: 窓の大きさを変えても手本の手は盤の中
        if name == 'pc':
            pg.set_viewport_size({'width': 800, 'height': 800})
            pg.wait_for_timeout(500)
            outside, seen = 0, 0
            for _ in range(24):
                r = pg.evaluate("""() => {
                  const h = document.getElementById('hand'); if (h.hidden || +getComputedStyle(h).opacity < 0.2) return null;
                  const i = h.querySelector('.hand-icon').getBoundingClientRect(); const B = window.__tn.boardBox(0);
                  return { cx: i.left + i.width / 2, cy: i.top + i.height / 2, B };
                }""")
                if r:
                    seen += 1
                    B = r['B']
                    if not (B['X'] - B['s'] <= r['cx'] <= B['X'] + 7 * B['s'] and B['Y'] - B['s'] <= r['cy'] <= B['Y'] + 13 * B['s']):
                        outside += 1
                pg.wait_for_timeout(120)
            shot('2b_resized')
            if seen == 0:
                fail('7 hand never visible after resize')
            if outside:
                fail(f'7 hand outside board after resize ({outside}/{seen})')
            pg.set_viewport_size({'width': W, 'height': H})
            pg.wait_for_timeout(400)

        # 2: 課題を本物の操作で（ひなた: 置く・つなげる・大連鎖、りん: 入れ替え・3 つ並べる・大連鎖・せり上げ）
        if hero == 'rin':
            rin_tutorial()
        for step, col in ([('place', 0), ('connect', 3), ('bigchain', 0)] if hero == 'hinata' else []):
            cur = story()['stut']
            if not cur or cur['step'] != step:
                fail(f'2 expected step {step}, got {cur}')
                break
            if step == 'bigchain':
                pg.wait_for_function('window.__tn.story.stut && window.__tn.story.stut.step === "bigchain" && !window.__tn.story.stut.hold', timeout=8000)   # 相手の盤が入ってくる間は押しても効かない
            act_to_col(col)
            if step != 'bigchain':
                pg.wait_for_function(f'!window.__tn.story.stut || window.__tn.story.stut.step !== "{step}"', timeout=12000)
                continue
            best = 0
            for _ in range(80):
                g = pg.evaluate(f'(() => {{ const m = window.__tn.match; return m && m.players.length === 2 ? m.players[1].board.grid.flat().filter(v => v === {GARB_T}).length : -1; }})()')
                best = max(best, g)
                if best >= 18:
                    break
                pg.wait_for_timeout(100)
            shot('3_bigchain')
            note(f'2 opponent junk {best}')
            if best < 18:
                fail(f'2 opponent junk {best} < 18')
        pg.wait_for_function('window.__tn.screen === "story"', timeout=10000)
        talk_through()

        # 3: 試合は autopilot で勝つ（負けたら もう一回）
        won = False
        for attempt in range(4):
            pg.wait_for_function('window.__tn.screen === "play" && window.__tn.story.phase === "match"', timeout=10000)
            pg.evaluate('window.__tn.autopilot(true)')
            res = pg.evaluate("""() => { for (let i = 0; i < 400 && window.__tn.match && !window.__tn.match.result; i++) window.__tn.advance(60); return window.__tn.match && window.__tn.match.result; }""")
            pg.wait_for_function('window.__tn.screen === "result"', timeout=5000)
            pg.evaluate('window.__tn.autopilot(false)')
            if res and res['winner'] == 0:
                won = True
                break
            note(f'3 s1 lost once ({res})')
            pg.click('#btnStoryRetry')
        if not won:
            fail('3 could not win s1')
            raise RuntimeError('stop')
        pg.wait_for_timeout(400)
        shot('4_result')
        jp_check('result')
        boxes('result', [['#result h2', '#resultTip', '#result .btns button', '#resultStats .stat']])
        heads = pg.evaluate("[...document.querySelectorAll('#resultStats .stat b')].map(b => b.textContent)")
        for h in heads:
            parts = re.split(r' \u00b7 |\u30fb', h)
            if len(parts) > 1 and parts[0].strip() == parts[1].split('(')[0].split('\uff08')[0].strip():
                fail(f'6 result: name shown twice: {h}')
        log_before = pg.evaluate('(window.__pgLog || []).filter(e => e.type === "interstitial").length') if mode == 'pgmock' else 0
        if touch:
            pg.evaluate("() => { const b = document.getElementById('btnStoryNext'); b.click(); b.click(); }")
        else:
            # キーボードだけで進める: 結果の画面で Enter（2 回続けて押しても 1 回だけ進む）
            pg.keyboard.press('Enter')
            pg.keyboard.press('Enter')
        # 広告（まね役は 0.4 秒で開き 2 秒で閉じる）が開いている間に、次の場面が始まらない
        behind = False
        for _ in range(40):
            s = pg.evaluate("(() => ({ sc: window.__tn.screen, ad: window.bridge && window.bridge.advertisement ? window.bridge.advertisement.interstitialState : 'none' }))()")
            if s['ad'] in ('loading', 'opened') and s['sc'] != 'result':
                behind = True
            if s['sc'] == 'story':
                break
            pg.wait_for_timeout(100)
        if behind:
            fail('1/ads: next scene started while the ad was open')
        if screen() != 'story':
            fail('kbd: Enter on story result did not go to the next scene')
            pg.evaluate("() => document.getElementById('btnStoryNext').click()")
        pg.wait_for_timeout(200)
        pg.evaluate("() => document.getElementById('btnStoryNext').click()")
        talk_through(20)
        if screen() == 'vs':
            pg.wait_for_function('window.__tn.screen === "play"', timeout=6000)
        pg.wait_for_function('window.__tn.screen === "play" && window.__tn.story.phase === "match" && window.__tn.story.stage === "' + stage2 + '"', timeout=10000)
        st = story()
        if st['tries'] != 1:
            fail(f'3 s2 started {st["tries"]} times')
        if mode == 'pgmock':
            log = pg.evaluate('(window.__pgLog || []).map(e => e.type)')
            inter = log.count('interstitial')
            if log_before != 0:
                fail(f'8 interstitial before s1 win: {log_before}')
            if inter != 1:
                fail(f'8 interstitial after s1 next: {inter} (want 1)')
            if log.count('get') != 1:
                fail(f'8 storage.get calls {log.count("get")}')
            if log.count('game_ready') != 1:
                fail(f'8 game_ready {log.count("game_ready")}')
            note(f'8 pgLog types {sorted(set(log))}')

        # 4: 2 話の試合: 自分の盤におじゃま 6
        pg.wait_for_timeout(500)
        shot('5_s2')
        jp_check('s2 match')
        if hero == 'hinata':
            junk = pg.evaluate(f'window.__tn.match.players[0].board.grid.flat().filter(v => v === {GARB_T}).length')
            if junk != 6:
                fail(f'4 s2 own junk {junk} != 6')
        boxes('s2 match', [['#ctlBar']])
        # 広告の間は試合が進まない（Bridge が区切りの外で広告を出しても）
        if mode == 'pgmock':
            pg.wait_for_function('window.__tn.match && window.__tn.match.frame > 30', timeout=6000)
            pg.evaluate("window.bridge.advertisement.showInterstitial('probe')")
            pg.wait_for_function("window.bridge.advertisement.interstitialState === 'opened'", timeout=3000)
            f0 = pg.evaluate('window.__tn.match.frame')
            pg.wait_for_timeout(800)
            f1 = pg.evaluate('window.__tn.match.frame')
            if f1 != f0:
                fail(f'1/ads: match ran during the ad ({f0} -> {f1} frames)')
            pg.wait_for_function("window.bridge.advertisement.interstitialState === 'closed'", timeout=8000)
            # 広告が開いている最中に新しい試合が始まっても（VS のタイマーなど）、広告が閉じるまでは進まない
            pg.evaluate("window.bridge.advertisement.showInterstitial('probe2', 6000)")
            pg.wait_for_function("window.bridge.advertisement.interstitialState === 'opened'", timeout=3000)
            pg.evaluate("() => { window.__tn.startMatch(); }")
            pg.wait_for_timeout(2400)
            g0 = pg.evaluate('window.__tn.match ? window.__tn.match.frame : -1')
            pg.wait_for_timeout(1000)
            g1 = pg.evaluate('window.__tn.match ? window.__tn.match.frame : -1')
            if g1 != g0:
                fail(f'1/ads: a match started behind the ad ran ({g0} -> {g1} frames)')
            pg.wait_for_function("window.bridge.advertisement.interstitialState === 'closed'", timeout=8000)
        pg.reload()
        pg.wait_for_function('window.__tn && window.__tn.screen === "title"', timeout=15000)
        pg.wait_for_timeout(500)
        cont = pg.evaluate("(() => { const b = document.getElementById('btnContinue'); return { hidden: b.hidden, text: b.textContent }; })()")
        shot('6_title')
        jp_check('title')
        boxes('title', [['#btnStart', '#btnContinue']])
        if lang == 'en':
            logo = pg.evaluate("(() => { const i = document.querySelector('#title .logoimg'); const r = i.getBoundingClientRect(); return { imgShown: getComputedStyle(i).display !== 'none' && r.width > 0, text: document.querySelector('#title .logo').innerText }; })()")
            if logo['imgShown']:
                fail('5 en title shows the Japanese logo image')
            if 'Tsuna' not in logo['text']:
                fail(f'5 en title has no text logo: {logo["text"]!r}')
        if cont['hidden'] or '2' not in cont['text']:
            fail(f'4 continue button {cont}')
        if touch:
            pg.tap('#btnContinue')
        else:
            pg.click('#btnContinue')
        pg.wait_for_function('window.__tn.screen === "story" && window.__tn.story.stage === "' + stage2 + '"', timeout=8000)
        talk_through(20)
        pg.wait_for_timeout(300)
        # 6: メニュー（とじて開く）
        pg.evaluate('window.__tn.openScreen("menu")')
        pg.wait_for_timeout(400)
        shot('7_menu')
        jp_check('menu')
        boxes('menu', [['#menu .mbtn', '#menu h2']])
    except Exception as e:  # noqa: BLE001
        if str(e) != 'stop':
            fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
            try:
                shot('zz_error')
            except Exception:  # noqa: BLE001
                pass
    real_errs = [e for e in errs if 'favicon' not in e]
    if real_errs:
        fail(f'9 console errors: {real_errs[:5]}')
    if jp_seen:
        fail(f'5 Japanese in en: {jp_seen[:4]}')
    ctx.close()
    return rep


def autopilot_win(pg):
    for _ in range(4):
        pg.wait_for_function('window.__tn.screen === "play" && window.__tn.story.phase === "match"', timeout=15000)
        pg.evaluate('window.__tn.autopilot(true)')
        res = pg.evaluate("""() => { for (let i = 0; i < 400 && window.__tn.match && !window.__tn.match.result; i++) window.__tn.advance(60); return window.__tn.match && window.__tn.match.result; }""")
        pg.wait_for_function('window.__tn.screen === "result"', timeout=6000)
        pg.evaluate('window.__tn.autopilot(false)')
        if res and res['winner'] == 0:
            return True
        pg.wait_for_timeout(300)
        pg.click('#btnStoryRetry')
    return False


def new_page(browser, size, init=None):
    name, W, H, touch = size
    ctx = browser.new_context(viewport={'width': W, 'height': H}, has_touch=touch, is_mobile=touch, device_scale_factor=1)
    if init:
        ctx.add_init_script(init)
    pg = ctx.new_page()
    errs = []
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
    return ctx, pg, errs


def click_talk_mouse(pg, limit=20):
    for _ in range(limit):
        if pg.evaluate('window.__tn.screen') != 'story':
            return
        pg.wait_for_timeout(220)
        pg.click('#story .sttext')


# マウスだけ（キーを一度も押さない）: りんの 1〜3 話。試合中に右ボタンと盤の横のボタンでせり上げ。3 話のあと主人公を選ぶ画面で「クリア」
def run_mouse_only(browser, out):
    rep = {'key': 'mouse_only_rin', 'fails': [], 'notes': [], 'shots': []}
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, ('pc', 1280, 720, False), "window.__keys = 0; addEventListener('keydown', () => { window.__keys++; }, true);")
    try:
        pg.goto(f'{BASE}?lang=en')
        pg.wait_for_function('window.__tn && window.__tn.screen === "heroPick"', timeout=15000)
        pg.click('[data-hero="rin"]')
        click_talk_mouse(pg)
        pg.wait_for_function('window.__tn.screen === "play" && window.__tn.story.stut', timeout=10000)
        cur = pg.evaluate("document.getElementById('stage').style.cursor")
        if cur != 'grab':
            fail(f'mouse: cursor on the Liners board is {cur!r} (want grab)')
        B = pg.evaluate('window.__tn.boardBox(0)'); s = B['s']
        rise = lambda: pg.evaluate('(window.__tn.match && window.__tn.match.players[0].board.rise) || 0')
        pg.wait_for_timeout(600)
        pg.mouse.click(B['X'] + 1 * s, B['Y'] + (11 - 0.5 - rise()) * s)
        pg.wait_for_function('window.__tn.story.stut.step === "line3"', timeout=12000)
        def drag(x0, x1, row):
            B = pg.evaluate('window.__tn.boardBox(0)'); s = B['s']   # 課題ごとに盤の位置が変わる（相手の盤が出る）ので毎回測る
            y = B['Y'] + (row - 0.5 - rise()) * s
            pg.mouse.move(B['X'] + (x0 + 0.5) * s, y); pg.mouse.down(); pg.mouse.move(B['X'] + (x1 + 0.5) * s, y, steps=6); pg.wait_for_timeout(120); pg.mouse.up()
        # 境目（2 と 3 の間）で押して左へ動かす: 押した瞬間に入れ替えず、つかんで運ぶ（にぎる形になる）
        B = pg.evaluate('window.__tn.boardBox(0)'); s = B['s']
        y = B['Y'] + (11 - 0.5 - rise()) * s
        pg.mouse.move(B['X'] + 3.0 * s, y); pg.mouse.down(); pg.mouse.move(B['X'] + 2.4 * s, y, steps=5); pg.wait_for_timeout(80)
        cur = pg.evaluate("document.getElementById('stage').style.cursor")
        pg.wait_for_timeout(80); pg.mouse.up()
        if cur != 'grabbing':
            fail(f'mouse: border press then move did not turn into a drag (cursor {cur!r})')
        pg.wait_for_function('window.__tn.story.stut && window.__tn.story.stut.step === "raise"', timeout=12000)
        pg.wait_for_timeout(400)
        B = pg.evaluate('window.__tn.boardBox(0)'); s = B['s']
        pg.mouse.move(B['X'] + 3 * s, B['Y'] + 6 * s); pg.mouse.down(button='right'); pg.wait_for_timeout(1000); pg.mouse.up(button='right')
        pg.wait_for_function('window.__tn.story.stut && window.__tn.story.stut.step === "bigchain" && !window.__tn.story.stut.hold', timeout=12000)   # 相手の盤が入りきるまで待つ
        drag(1, 0, 10)
        pg.wait_for_function('!window.__tn.story.stut', timeout=8000)
        click_talk_mouse(pg)
        # 試合: 右ボタンと盤の横のボタンでせり上がる
        pg.wait_for_function('window.__tn.screen === "play" && window.__tn.story.phase === "match"', timeout=10000)
        pg.wait_for_timeout(1800)
        B = pg.evaluate('window.__tn.boardBox(0)'); s = B['s']
        pg.mouse.move(B['X'] + 3 * s, B['Y'] + 6 * s)
        pg.wait_for_timeout(200)
        rc0 = pg.evaluate('window.__tn.match.players[0].board.riseCount')
        pg.mouse.down(button='right'); pg.wait_for_timeout(150); pg.mouse.up(button='right')   # 1〜2 段（長く押すと天井まで上がって、次のボタンで上がる余地がなくなる）
        rc1 = pg.evaluate('window.__tn.match.players[0].board.riseCount')
        vis = pg.evaluate("!document.getElementById('raiseBtn').hidden && !document.getElementById('ctlBar').hidden")
        if not vis:
            fail('mouse: raise button not shown during a Liners match')
        bb = pg.evaluate("(() => { const r = document.getElementById('raiseBtn').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")
        pg.mouse.move(*bb); pg.mouse.down(); pg.wait_for_timeout(150); pg.mouse.up()
        rc2 = pg.evaluate('window.__tn.match.players[0].board.riseCount')
        # 左でつかんだまま右を押す（2 つ目のボタンは pointermove で来る）: せり上がり、右を離すと止まる
        B = pg.evaluate('window.__tn.boardBox(0)'); s = B['s']
        pg.mouse.move(B['X'] + 2.5 * s, B['Y'] + (11.5 - rise()) * s); pg.mouse.down(); pg.wait_for_timeout(60)
        pg.mouse.down(button='right'); pg.wait_for_timeout(150); pg.mouse.up(button='right')
        held_after = pg.evaluate('window.__tn.raiseHeld')
        rc3 = pg.evaluate('window.__tn.match.players[0].board.riseCount')
        pg.mouse.up()
        rep['notes'].append(f'riseCount {rc0} -> {rc1} (right) -> {rc2} (button) -> {rc3} (left+right)')
        if rc3 <= rc2:
            fail('mouse: right button while holding left did not raise')
        if held_after:
            fail('mouse: raise still held after releasing the right button (chord)')
        if rc1 <= rc0:
            fail('mouse: right button did not raise')
        if rc2 <= rc1:
            fail('mouse: raise button did not raise')
        pg.screenshot(path=os.path.join(out, 'mouse_only_match.png'))
        # 1〜3 話を勝ち進む（マウスで「つぎへ」・会話）
        for ch in ['r1', 'r2', 'r3']:
            if not autopilot_win(pg):
                fail(f'could not win {ch}')
                raise RuntimeError('stop')
            pg.wait_for_timeout(300)
            pg.click('#btnStoryNext')
            pg.wait_for_function('window.__tn.screen === "story" || window.__tn.screen === "heroPick"', timeout=12000)
            click_talk_mouse(pg)
            if ch != 'r3':
                pg.wait_for_function('window.__tn.screen === "story" || window.__tn.screen === "vs" || window.__tn.screen === "play"', timeout=10000)
                click_talk_mouse(pg)
        pg.wait_for_function('window.__tn.screen === "heroPick"', timeout=12000)
        prog = pg.evaluate("document.querySelector('[data-hero=rin] .prog').textContent")
        pg.screenshot(path=os.path.join(out, 'mouse_only_after_r3.png'))
        if prog != 'Cleared':
            fail(f'rin card after r3: {prog!r}')
        if pg.evaluate('window.__keys') != 0:
            fail(f'keyboard was used: {pg.evaluate("window.__keys")}')
    except Exception as e:  # noqa: BLE001
        if str(e) != 'stop':
            fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
            pg.screenshot(path=os.path.join(out, 'mouse_only_zz_error.png'))
    real = [e for e in errs if 'favicon' not in e]
    if real:
        fail(f'console errors: {real[:5]}')
    ctx.close()
    return rep


# コントローラーだけ（まねのコントローラー。マウス・キーを使わない）: ひなたの 1 話。PlayStation の id で ×○□△ の札
def run_pad_only(browser, out, ps=False):
    key = 'pad_only_ps' if ps else 'pad_only'
    rep = {'key': key, 'fails': [], 'notes': [], 'shots': []}
    fail = rep['fails'].append
    with open(FAKEPAD, encoding='utf-8') as f:
        init = f.read()
    if ps:
        init += "\nwindow.__fakePad.setId('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)');"
    ctx, pg, errs = new_page(browser, ('pc', 1280, 720, False), init)
    def tap(i, hold=90):
        pg.evaluate(f'window.__fakePad.press({i})'); pg.wait_for_timeout(hold); pg.evaluate(f'window.__fakePad.release({i})'); pg.wait_for_timeout(110)
    def talk_pad(limit=20):
        for _ in range(limit):
            if pg.evaluate('window.__tn.screen') != 'story':
                return
            tap(0); pg.wait_for_timeout(120)
    try:
        pg.goto(f'{BASE}?lang=en')
        pg.wait_for_function('window.__tn && window.__tn.screen === "heroPick"', timeout=15000)
        pg.wait_for_timeout(400)
        tap(0)   # 先頭の札（ひなた）に選択が当たっている
        pg.wait_for_function('window.__tn.screen === "story"', timeout=6000)
        pg.wait_for_timeout(300)
        talk_pad()
        pg.wait_for_function('window.__tn.screen === "play" && window.__tn.story.stut && window.__tn.story.stut.step === "place"', timeout=10000)
        tap(14); tap(14)
        pg.wait_for_timeout(300)
        line = pg.evaluate("document.getElementById('tutLine').innerHTML")
        dev = pg.evaluate('window.__tn.lastDevice')
        pg.screenshot(path=os.path.join(out, f'{key}_tut.png'))
        if dev != 'pad':
            fail(f'lastDevice {dev} (want pad)')
        if 'class="pg' not in line:
            fail(f'tutLine has no controller badge: {line[:120]}')
        if ps and '\u00d7' not in line and '×' not in line and 'pg-dpad' not in line:
            fail(f'ps badge missing: {line[:160]}')
        # コントローラーのあと、マウスを動かさずにホイールだけ回しても「マウスで遊んでいる」に切り替わる（盤の上の形が指す形に）。
        # 右回し→左回しで向きを元に戻す（左の壁ぎわなので、先に左へ回すと壁で 1 列ずれる）
        wheel = "(d) => { const c = document.getElementById('stage'), B = window.__tn.boardBox(0); c.dispatchEvent(new WheelEvent('wheel', { deltaY: d, clientX: B.X + B.s * 3, clientY: B.Y + B.s * 6, bubbles: true, cancelable: true })); }"
        pg.evaluate(wheel, 100); pg.wait_for_timeout(200)
        cur = pg.evaluate("document.getElementById('stage').style.cursor")
        dev2 = pg.evaluate('window.__tn.lastDevice')
        pg.evaluate(wheel, -100); pg.wait_for_timeout(200)
        if dev2 != 'mouse' or cur != 'pointer':
            fail(f'wheel after pad: lastDevice {dev2}, cursor {cur!r} (want mouse / pointer)')
        tap(12)
        pg.wait_for_function('window.__tn.story.stut && window.__tn.story.stut.step === "connect"', timeout=10000)
        pg.wait_for_timeout(300)
        tap(15); tap(12)
        pg.wait_for_function('window.__tn.story.stut && window.__tn.story.stut.step === "bigchain" && !window.__tn.story.stut.hold', timeout=10000)   # 相手の盤が入ってくる間は押しても効かない
        pg.wait_for_timeout(150)
        tap(14); tap(14); tap(12)
        pg.wait_for_function('!window.__tn.story.stut', timeout=12000)
        talk_pad()
        if not autopilot_win(pg):
            fail('could not win h1')
            raise RuntimeError('stop')
        pg.wait_for_timeout(500)
        tap(0)   # 結果の「つぎへ」
        pg.wait_for_function('window.__tn.screen === "story"', timeout=8000)
        pg.wait_for_timeout(300)
        # 会話の「とばす」は Y
        tap(3)
        pg.wait_for_function('window.__tn.screen !== "story" || window.__tn.story.stage === "h2"', timeout=8000)
        rep['notes'].append(f'rumbles {pg.evaluate("window.__fakePad.rumbles")}')
    except Exception as e:  # noqa: BLE001
        if str(e) != 'stop':
            fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
            pg.screenshot(path=os.path.join(out, f'{key}_zz_error.png'))
    real = [e for e in errs if 'favicon' not in e]
    if real:
        fail(f'console errors: {real[:5]}')
    ctx.close()
    return rep


# 遊び方で盤が 1 枚から 2 枚に変わるところ（ひなたの課題 2 → 3）: 自分の盤は横へすべり、相手の盤が入ってくる。
# 動き終わるまで盤は止まっていて（組が落ちない）、終わったら動き出す
SLIDE_JS = r"""
() => {
  window.__slide = []; window.__slideDone = false; window.__slideT0 = 0;
  const tick = () => {
    const st = window.__tn.story.stut;
    if (st && st.step === 'bigchain') {
      const now = performance.now();
      if (!window.__slideT0) window.__slideT0 = now;
      const B = window.__tn.boardBox(0), m = window.__tn.match;
      window.__slide.push([Math.round(now - window.__slideT0), Math.round(B.X), B.s, m ? m.frame : -1, m ? m.players.length : 0]);
      if (now - window.__slideT0 > 1600) { window.__slideDone = true; return; }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
"""


def run_tut_slide(browser, out):
    rep = {'key': 'tut_slide', 'fails': [], 'notes': [], 'shots': []}
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, ('pc', 1280, 720, False))
    def keys(*ks):
        for k in ks:
            pg.keyboard.press(k); pg.wait_for_timeout(120)
    try:
        pg.goto(f'{BASE}?lang=ja')
        pg.wait_for_function('window.__tn && window.__tn.screen === "heroPick"', timeout=15000)
        pg.click('[data-hero="hinata"]')
        click_talk_mouse(pg)
        pg.wait_for_function('window.__tn.screen === "play" && window.__tn.story.stut && window.__tn.story.stut.step === "place"', timeout=10000)
        pg.wait_for_timeout(300)
        keys('ArrowLeft', 'ArrowLeft', 'ArrowUp')
        pg.wait_for_function('window.__tn.story.stut && window.__tn.story.stut.step === "connect"', timeout=12000)
        pg.wait_for_timeout(300)
        xa = pg.evaluate('window.__tn.boardBox(0).X')
        pg.evaluate(SLIDE_JS)
        keys('ArrowRight', 'ArrowUp')
        pg.wait_for_function('window.__slideT0 && performance.now() - window.__slideT0 > 300', timeout=15000)
        pg.screenshot(path=os.path.join(out, 'tut_slide_mid.png'))
        pg.wait_for_function('window.__slideDone === true', timeout=8000)
        pg.screenshot(path=os.path.join(out, 'tut_slide_end.png'))
        smp = pg.evaluate('window.__slide')
        xb = smp[-1][1]
        mid = [x for (_, x, _, _, _) in smp if min(xa, xb) + 1 < x < max(xa, xb) - 1]
        rep['notes'].append(f'X {round(xa)} -> {xb}, {len(mid)} frames in between, frames {smp[0][3]}..{smp[-1][3]}')
        if abs(xa - xb) < 20:
            fail(f'board did not move between 1 and 2 boards ({xa} -> {xb})')
        if len(mid) < 5:
            fail(f'board jumped to the 2-board place ({len(mid)} frames in between)')
        early = [f for (ms, _, _, f, _) in smp if ms <= 500]
        if early and max(early) - min(early) > 1:
            fail(f'the board ran while sliding (frame {min(early)} -> {max(early)} in the first 0.5 s)')
        if smp[-1][3] <= smp[0][3]:
            fail(f'the board did not start after sliding (frame {smp[0][3]} -> {smp[-1][3]})')
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        pg.screenshot(path=os.path.join(out, 'tut_slide_zz_error.png'))
    real = [e for e in errs if 'favicon' not in e]
    if real:
        fail(f'console errors: {real[:5]}')
    ctx.close()
    return rep


# りんの遊び方: せり上げの課題で G を押したまま大連鎖の課題へ進んでも、離すまではせり上がらない（大連鎖の階段が崩れない）
def run_raise_carry(browser, out):
    rep = {'key': 'raise_carry', 'fails': [], 'notes': [], 'shots': []}
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, ('pc', 1280, 720, False))
    rise = lambda: pg.evaluate('(window.__tn.match && window.__tn.match.players[0].board.rise) || 0')
    def drag(x0, x1, row):
        B = pg.evaluate('window.__tn.boardBox(0)'); s = B['s']
        y = B['Y'] + (row - 0.5 - rise()) * s
        pg.mouse.move(B['X'] + (x0 + 0.5) * s, y); pg.mouse.down(); pg.mouse.move(B['X'] + (x1 + 0.5) * s, y, steps=6); pg.wait_for_timeout(120); pg.mouse.up()
    try:
        pg.goto(f'{BASE}?lang=ja')
        pg.wait_for_function('window.__tn && window.__tn.screen === "heroPick"', timeout=15000)
        pg.click('[data-hero="rin"]')
        click_talk_mouse(pg)
        pg.wait_for_function('window.__tn.screen === "play" && window.__tn.story.stut && window.__tn.story.stut.step === "swap"', timeout=10000)
        pg.wait_for_timeout(600)
        drag(0, 1, 11)
        pg.wait_for_function('window.__tn.story.stut && window.__tn.story.stut.step === "line3"', timeout=12000)
        pg.wait_for_timeout(300)
        drag(3, 2, 11)
        pg.wait_for_function('window.__tn.story.stut && window.__tn.story.stut.step === "raise"', timeout=12000)
        pg.wait_for_timeout(300)
        pg.keyboard.down('g')   # 押したまま次の課題へ
        pg.wait_for_function('window.__tn.story.stut && window.__tn.story.stut.step === "bigchain" && !window.__tn.story.stut.hold', timeout=12000)
        r0 = pg.evaluate('window.__tn.match.players[0].board.riseCount')
        pg.wait_for_timeout(700)
        r1 = pg.evaluate('window.__tn.match.players[0].board.riseCount')
        pg.keyboard.up('g')
        pg.wait_for_timeout(200)
        pg.keyboard.down('g'); pg.wait_for_timeout(400); pg.keyboard.up('g')   # 押し直せば、せり上がる
        r2 = pg.evaluate('window.__tn.match.players[0].board.riseCount')
        rep['notes'].append(f'riseCount {r0} -> {r1} (held from the raise step) -> {r2} (pressed again)')
        if r1 > r0:
            fail(f'raise held from the raise step lifted the bigchain board ({r0} -> {r1})')
        if r2 <= r1:
            fail(f'pressing G again did not raise ({r1} -> {r2})')
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        pg.screenshot(path=os.path.join(out, 'raise_carry_zz_error.png'))
    real = [e for e in errs if 'favicon' not in e]
    if real:
        fail(f'console errors: {real[:5]}')
    ctx.close()
    return rep


# 相手の盤が入ってくる間に一時停止しても、手本の手は一時停止の画面の上に出ない。戻ると手本が出る
def run_pause_slide(browser, out):
    rep = {'key': 'pause_slide', 'fails': [], 'notes': [], 'shots': []}
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, ('pc', 1280, 720, False))
    def keys(*ks):
        for k in ks:
            pg.keyboard.press(k); pg.wait_for_timeout(120)
    hand_shown = "!document.getElementById('hand').hidden"
    try:
        pg.goto(f'{BASE}?lang=ja')
        pg.wait_for_function('window.__tn && window.__tn.screen === "heroPick"', timeout=15000)
        pg.click('[data-hero="hinata"]')
        click_talk_mouse(pg)
        pg.wait_for_function('window.__tn.screen === "play" && window.__tn.story.stut && window.__tn.story.stut.step === "place"', timeout=10000)
        pg.wait_for_timeout(300)
        keys('ArrowLeft', 'ArrowLeft', 'ArrowUp')
        pg.wait_for_function('window.__tn.story.stut && window.__tn.story.stut.step === "connect"', timeout=12000)
        pg.wait_for_timeout(300)
        keys('ArrowRight', 'ArrowUp')
        pg.wait_for_function('window.__tn.story.stut && window.__tn.story.stut.step === "bigchain" && window.__tn.story.stut.hold', timeout=12000)
        pg.keyboard.press('Escape')
        pg.wait_for_function('window.__tn.screen === "pause"', timeout=3000)
        pg.wait_for_timeout(1400)   # すべり終わりの時刻を過ぎても
        shown = pg.evaluate(hand_shown)
        pg.screenshot(path=os.path.join(out, 'pause_slide.png'))
        if shown:
            fail('demo hand is playing over the pause menu')
        pg.keyboard.press('Escape')
        pg.wait_for_function('window.__tn.screen === "play"', timeout=3000)
        pg.wait_for_timeout(400)
        if not pg.evaluate(hand_shown):
            fail('demo hand did not come back after resuming')
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        pg.screenshot(path=os.path.join(out, 'pause_slide_zz_error.png'))
    real = [e for e in errs if 'favicon' not in e]
    if real:
        fail(f'console errors: {real[:5]}')
    ctx.close()
    return rep


# 試合中に予告が出ても、相殺の説明（画面のまん中の大きな文字）は出さない
def run_no_offset_hint(browser, out):
    rep = {'key': 'no_offset_hint', 'fails': [], 'notes': [], 'shots': []}
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, ('pc', 1280, 720, False))
    try:
        pg.goto(f'{BASE}?lang=ja')
        pg.wait_for_function('window.__tn && window.__tn.screen === "heroPick"', timeout=15000)
        pg.evaluate("window.__tn.settings.mode = 'cpu'; window.__tn.startMatch()")
        pg.wait_for_function('window.__tn.screen === "play" && window.__tn.match && window.__tn.match.frame > 10', timeout=10000)
        pg.evaluate('window.__tn.match.players[0].pending.D = 3')
        seen = ''
        for _ in range(12):
            pg.wait_for_timeout(100)
            st = pg.evaluate("(() => { const el = document.getElementById('toast'); return el.classList.contains('on') ? el.textContent : ''; })()")
            if st:
                seen = st
                break
        rep['notes'].append(f'toast {seen!r}')
        if '相殺' in seen or '予告' in seen:
            pg.screenshot(path=os.path.join(out, 'no_offset_hint_zz.png'))
            fail(f'offset hint shown over the boards: {seen!r}')
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        pg.screenshot(path=os.path.join(out, 'no_offset_hint_zz_error.png'))
    real = [e for e in errs if 'favicon' not in e]
    if real:
        fail(f'console errors: {real[:5]}')
    ctx.close()
    return rep


# コントローラーの割り当てを変えても、メニューは固定のボタンで動く: a を RB にする → 画面に残る → B で戻る → A で決める・十字キーで選ぶ
def run_pad_remap(browser, out):
    rep = {'key': 'pad_remap', 'fails': [], 'notes': [], 'shots': []}
    fail = rep['fails'].append
    with open(FAKEPAD, encoding='utf-8') as f:
        init = f.read()
    init += "\ntry { if (!sessionStorage.getItem('e2e')) { sessionStorage.setItem('e2e', '1'); localStorage.setItem('tn-settings-v2', '{}'); } } catch (e) {}"
    ctx, pg, errs = new_page(browser, ('pc', 1280, 720, False), init)
    def tap(i, hold=90):
        pg.evaluate(f'window.__fakePad.press({i})'); pg.wait_for_timeout(hold); pg.evaluate(f'window.__fakePad.release({i})'); pg.wait_for_timeout(140)
    try:
        pg.goto(f'{BASE}?lang=en')
        pg.wait_for_function('window.__tn && window.__tn.screen === "title"', timeout=15000)
        pg.evaluate("document.getElementById('btnOptCtrl').click()")
        pg.wait_for_function('window.__tn.screen === "controls"', timeout=5000)
        pg.wait_for_timeout(200)   # 画面を出したあとの自動のフォーカス（30ms 後）が終わってから当てる
        pg.evaluate("document.querySelector('[data-padbind=a]').focus()")
        tap(0)   # A で割り当て待ちに
        pg.wait_for_function("document.querySelector('[data-padbind=a]').classList.contains('wait')", timeout=3000)
        tap(5)   # RB を a に（RB はもとは b。押しても画面から出ない）
        pg.wait_for_timeout(300)
        pad = pg.evaluate('JSON.parse(JSON.stringify(window.__tn.settings.pad))')
        scr = pg.evaluate('window.__tn.screen')
        rep['notes'].append(f'pad {pad}')
        if pad['a'] != [5] or 5 in pad['b']:
            fail(f'remap result {pad}')
        if scr != 'controls':
            fail(f'left the controls screen after assigning RB: {scr}')
        # 十字キーで選ぶ（割り当てに関係なく）
        before = pg.evaluate("document.activeElement && document.activeElement.dataset.padbind")
        tap(13)
        after = pg.evaluate("document.activeElement && (document.activeElement.dataset.padbind || document.activeElement.textContent)")
        if after == before:
            fail(f'D-pad down did not move focus on the controls screen ({before!r} -> {after!r})')
        tap(1)   # B で戻る
        pg.wait_for_function('window.__tn.screen === "options"', timeout=3000)
        pg.wait_for_timeout(200)
        pg.evaluate("document.getElementById('btnOptCtrl').focus()")
        tap(0)   # A はいまも決定
        pg.wait_for_function('window.__tn.screen === "controls"', timeout=3000)
        pg.screenshot(path=os.path.join(out, 'pad_remap.png'))
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        pg.screenshot(path=os.path.join(out, 'pad_remap_zz_error.png'))
    real = [e for e in errs if 'favicon' not in e]
    if real:
        fail(f'console errors: {real[:5]}')
    ctx.close()
    return rep


# M1 で遊んだ人（tn-story-v1 で 2 話の途中）: 題名の「つづきから」でひなたの 2 話
def run_v1(browser, out):
    rep = {'key': 'v1_migration', 'fails': [], 'notes': [], 'shots': []}
    fail = rep['fails'].append
    init = "try { if (!sessionStorage.getItem('e2e')) { sessionStorage.setItem('e2e', '1'); localStorage.setItem('tn-settings-v2', '{}'); localStorage.setItem('tn-story-v1', JSON.stringify({ v: 1, current: 's2', cleared: ['s1'], losses: {}, skipped: [] })); } } catch (e) {}"
    ctx, pg, errs = new_page(browser, ('pc', 1280, 720, False), init)
    try:
        pg.goto(f'{BASE}?lang=ja')
        pg.wait_for_function('window.__tn && window.__tn.screen === "title"', timeout=15000)
        cont = pg.evaluate("(() => { const b = document.getElementById('btnContinue'); return { hidden: b.hidden, text: b.textContent }; })()")
        if cont['hidden'] or '2' not in cont['text']:
            fail(f'continue {cont}')
        pg.click('#btnContinue')
        pg.wait_for_function('window.__tn.screen === "story"', timeout=6000)
        st = pg.evaluate('window.__tn.story')
        if st['stage'] != 'h2':
            fail(f'stage {st["stage"]}')
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
    real = [e for e in errs if 'favicon' not in e]
    if real:
        fail(f'console errors: {real[:5]}')
    ctx.close()
    return rep


def main():
    os.makedirs(OUT, exist_ok=True)
    reports = []
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome', headless=True)
        for size in SIZES:
            for lang in ['ja', 'en']:
                for mode in ['site', 'pgmock']:
                    hero = 'hinata' if mode == 'site' else 'rin'
                    key = f'{size[0]}_{lang}_{mode}_{hero}'
                    if ONLY and ONLY not in key:
                        continue
                    t0 = time.time()
                    rep = run_combo(browser, size, lang, mode, OUT, hero)
                    rep['sec'] = round(time.time() - t0, 1)
                    reports.append(rep)
                    print(f"{key}: {'PASS' if not rep['fails'] else 'FAIL'} ({rep['sec']}s) {rep['notes']}", flush=True)
                    for f in rep['fails']:
                        print('   - ' + f, flush=True)
        for fn, key in [(lambda: run_mouse_only(browser, OUT), 'mouse_only_rin'), (lambda: run_pad_only(browser, OUT), 'pad_only'),
                        (lambda: run_pad_only(browser, OUT, ps=True), 'pad_only_ps'), (lambda: run_pad_remap(browser, OUT), 'pad_remap'),
                        (lambda: run_v1(browser, OUT), 'v1_migration'), (lambda: run_tut_slide(browser, OUT), 'tut_slide'),
                        (lambda: run_no_offset_hint(browser, OUT), 'no_offset_hint'), (lambda: run_raise_carry(browser, OUT), 'raise_carry'),
                        (lambda: run_pause_slide(browser, OUT), 'pause_slide')]:
            if ONLY and ONLY not in key:
                continue
            t0 = time.time()
            rep = fn()
            rep['sec'] = round(time.time() - t0, 1)
            reports.append(rep)
            print(f"{key}: {'PASS' if not rep['fails'] else 'FAIL'} ({rep['sec']}s) {rep['notes']}", flush=True)
            for f in rep['fails']:
                print('   - ' + f, flush=True)
        browser.close()
    with open(os.path.join(OUT, 'report.json'), 'w', encoding='utf-8') as f:
        json.dump(reports, f, ensure_ascii=False, indent=1)
    bad = [r for r in reports if r['fails']]
    print('ALL PASS' if not bad and reports else f'FAILED: {[r["key"] for r in bad]}', flush=True)
    sys.exit(0 if not bad and reports else 1)


if __name__ == '__main__':
    main()
