# ツナラベ！ M1「最初の 5 分」の通しの確認（実画面・Python Playwright、channel="chrome"）。
# 使い方: python _dev/tsunagu-naraberu/serve.py & python _dev/tsunagu-naraberu/e2e_m1.py <出力の場所> [組み合わせの絞り込み]
# 組み合わせ: 窓 1280x720・390x844（タッチ）・800x800 × ?lang=ja / en × サイト / Bridge のまね役（?pgmock=1）。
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


def run_combo(browser, size, lang, mode, out):
    name, W, H, touch = size
    key = f'{name}_{lang}_{mode}'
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
        # 会話の送りは #story のどこを押してもよい。字の箱は 1 話の終わりの「世界が回る」間は休んでいて押せないので、画面の真ん中を押す
        if touch:
            pg.touchscreen.tap(W / 2, H / 2)
        else:
            pg.mouse.click(W / 2, H / 2)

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

    try:
        url = f'{BASE}?lang={lang}' + (f'&pgmock=1&pglang={lang}' if mode == 'pgmock' else '')
        t0 = time.time()
        pg.goto(url)
        # 2026-11-26〜: 初めての人は「主人公をえらぶ」から（ひなた＝つなぐ派で 1 話へ）
        pg.wait_for_function('window.__tn && window.__tn.screen === "heroPick"', timeout=15000)
        pg.wait_for_timeout(300)
        if touch:
            pg.tap('[data-hero="hinata"]')
        else:
            pg.click('[data-hero="hinata"]')
        pg.wait_for_function('window.__tn && window.__tn.screen === "story"', timeout=15000)
        pg.wait_for_timeout(300)
        shot('1_talk')
        jp_check('talk')
        boxes('talk', [['#story .stbox', '#story .stskip'], ['#story .stskip', '#story .stname']])
        talk_through()
        pg.wait_for_function('window.__tn.screen === "play" && window.__tn.story.stut && window.__tn.story.stut.step === "place"', timeout=10000)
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
            # 2026-11-28〜: 先にやらせる。手の影は、さわらずに 6 秒たってから 1 回だけ薄く出る
            pg.wait_for_function('window.__tn.story.stut && window.__tn.story.stut.hinting', timeout=12000)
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

        # 2: 課題 1・2・3 を本物の操作で
        for step, col in [('place', 0), ('connect', 3), ('bigchain', 0)]:
            cur = story()['stut']
            if not cur or cur['step'] != step:
                fail(f'2 expected step {step}, got {cur}')
                break
            # 2026-11-28〜: 大連鎖の課題は、相手の盤が入ってくる間（hold）は押しても効かない
            pg.wait_for_function(f'window.__tn.story.stut && window.__tn.story.stut.step === "{step}" && !window.__tn.story.stut.hold', timeout=15000)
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
        talk_through(60)   # 2026-11-28〜: 1 話の終わりの会話は「世界が回る」場面つきで長い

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
        talk_through(90)   # 勝ったあとの会話（山場の一枚絵つき）と 2 話の始めの会話
        if screen() == 'vs':
            pg.wait_for_function('window.__tn.screen === "play"', timeout=6000)
        pg.wait_for_function('window.__tn.screen === "play" && window.__tn.story.phase === "match" && window.__tn.story.stage === "h2"', timeout=10000)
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
        junk = pg.evaluate(f'window.__tn.match.players[0].board.grid.flat().filter(v => v === {GARB_T}).length')
        shot('5_s2')
        jp_check('s2 match')
        if junk != 6:
            fail(f'4 s2 own junk {junk} != 6')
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
            # 2026-11-23〜: 英語の題名は英字のロゴの画像（brand/logo_en.webp）。日本語のロゴの画像は出さない
            logo = pg.evaluate("(() => { const i = document.querySelector('#title .logoimg'); const r = i.getBoundingClientRect(); return { imgShown: getComputedStyle(i).display !== 'none' && r.width > 0 && i.complete && i.naturalWidth > 0, src: i.getAttribute('src'), alt: i.alt }; })()")
            if not logo['imgShown'] or not (logo['src'] or '').endswith('logo_en.webp'):
                fail(f'5 en title does not show the English logo image: {logo}')
            if JP.search(logo['alt'] or ''):
                fail(f'5 en title logo alt has Japanese: {logo["alt"]!r}')
        if cont['hidden'] or '2' not in cont['text']:
            fail(f'4 continue button {cont}')
        if touch:
            pg.tap('#btnContinue')
        else:
            pg.click('#btnContinue')
        pg.wait_for_function('window.__tn.screen === "story" && window.__tn.story.stage === "h2"', timeout=8000)
        talk_through(60)
        pg.wait_for_timeout(300)
        # 6: メニュー（とじて開く）
        pg.evaluate('window.__tn.openScreen("menu")')
        pg.wait_for_timeout(400)
        shot('7_menu')
        jp_check('menu')
        boxes('menu', [['#menu .mbtn', '#menu h2']])
    except Exception as e:  # noqa: BLE001
        if str(e) != 'stop':
            line = [f.lineno for f in traceback.extract_tb(e.__traceback__) if f.filename == __file__][-1:]
            fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400] + f' (e2e_m1.py line {line})')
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


def main():
    os.makedirs(OUT, exist_ok=True)
    reports = []
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome', headless=True)
        for size in SIZES:
            for lang in ['ja', 'en']:
                for mode in ['site', 'pgmock']:
                    key = f'{size[0]}_{lang}_{mode}'
                    if ONLY and ONLY not in key:
                        continue
                    t0 = time.time()
                    rep = run_combo(browser, size, lang, mode, OUT)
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
