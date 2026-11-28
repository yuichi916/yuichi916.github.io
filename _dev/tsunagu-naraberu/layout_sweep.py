# ツナラベ！ 画面の大きさの点検（Playgama の要件 1.6.x・1.4.5）。実画面・Python Playwright（channel="chrome"）。
# 使い方: python _dev/tsunagu-naraberu/layout_sweep.py <出力の場所> [base の URL] [大きさの絞り込み] [画面の絞り込み]
#   base の既定は手元の http://127.0.0.1:8861/tsunagu-naraberu.html（書き出した stage は .../index.html）
# 大きさ × 言語 ja/en × 画面（主人公を選ぶ・物語の会話・遊び方の課題・試合・一時停止・結果・題名・メニュー・設定）で:
#  ① ページのスクロールが出ない ② 見えている字が画面の外に出ない（画面の中の巡回で届くものは scroll として記録だけ。要件 1.6.3）
#  ②' 大事な要素（はじめる・主人公の札・会話の文・結果の題と次へのボタン）は巡回なしで画面の中 ③ 別の要素の字どうしが 2px 以上重ならない
#  ④ 字の大きさ 11px 以上 ⑤ スマホの大きさでは長押しで字が選ばれず、メニューも出ない（user-select・touch-callout・contextmenu）
# 失敗は fails.json に 1 行ずつ、その画面のスクショを <大きさ>_<言語>_<画面>.png に残す。
import json
import os
import sys
import time
import traceback

from playwright.sync_api import sync_playwright

OUT = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] else 'layout_out'
BASE = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] else 'http://127.0.0.1:8861/tsunagu-naraberu.html'
ONLY_SIZE = sys.argv[3] if len(sys.argv) > 3 else ''
ONLY_SCREEN = sys.argv[4] if len(sys.argv) > 4 else ''
SIZES = [(360, 640, True), (390, 844, True), (844, 390, True), (640, 360, True), (360, 360, True), (800, 800, False), (1024, 1024, False),   # 360x360: Playgama の正方形の最小（一筆花火 2 の点検）
         (1280, 720, False), (1366, 768, False), (1920, 1080, False)]

CHECK_JS = r"""
() => {
  const W = innerWidth, H = innerHeight, out = [];
  const de = document.documentElement;
  if (de.scrollWidth > W + 1 || de.scrollHeight > H + 1) out.push(`scroll: page ${de.scrollWidth}x${de.scrollHeight} in ${W}x${H}`);
  const shown = el => {
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      if (e.hidden) return false;
      const st = getComputedStyle(e);
      if (st.display === 'none' || st.visibility === 'hidden' || +st.opacity < 0.05) return false;
      if (e.classList.contains('overlay') && !e.classList.contains('on')) return false;
    }
    return true;
  };
  const scroller = el => { for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const st = getComputedStyle(e); if (/(auto|scroll)/.test(st.overflowY) && e.scrollHeight > e.clientHeight + 1) return e; } return null; };
  // スクロール枠の外に切れて見えない部分は、重なりに数えない
  const clipped = (el, r) => {
    let L = r.left, T = r.top, R = r.right, B = r.bottom;
    for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) {
      const st = getComputedStyle(e);
      if (st.overflowX === 'visible' && st.overflowY === 'visible') continue;
      const c = e.getBoundingClientRect();
      L = Math.max(L, c.left); T = Math.max(T, c.top); R = Math.min(R, c.right); B = Math.min(B, c.bottom);
    }
    return R - L > 0.5 && B - T > 0.5 ? { left: L, top: T, right: R, bottom: B } : null;
  };
  // 別の画面（overlay）や上の帯に覆われて見えない字も数えない
  const layerOf = e => e && e.closest ? e.closest('section.overlay, header.bar') : null;
  const pe = document.createElement('style'); pe.textContent = '*{pointer-events:auto!important}'; document.head.appendChild(pe);
  const covered = (el, r) => {
    const hit = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2);
    if (!hit || el.contains(hit) || hit.contains(el)) return false;
    const a = layerOf(el), b = layerOf(hit);
    return !!b && a !== b;
  };
  const items = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.nodeValue.trim()) continue;
    const el = n.parentElement;
    if (!el || ['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(el.tagName) || !shown(el)) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    const rects = [...range.getClientRects()].filter(r => r.width > 0.5 && r.height > 0.5);
    if (!rects.length) continue;
    const st = getComputedStyle(el);
    const fs = parseFloat(st.fontSize);
    const label = (el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : '')) + ' "' + n.nodeValue.trim().slice(0, 16) + '"';
    if (fs < 11) out.push(`small: ${label} ${fs}px`);
    for (const r of rects) {
      if (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1) { out.push(`${scroller(el) ? 'scroll' : 'out'}: ${label} [${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}]`); break; }
    }
    const vis = rects.map(r => clipped(el, r)).filter(Boolean);
    if (vis.length && !covered(el, vis[0])) items.push({ el, label, rects: vis });
  }
  pe.remove();
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const A = items[i], B = items[j];
    if (A.el === B.el || A.el.contains(B.el) || B.el.contains(A.el)) continue;
    let hit = false;
    for (const a of A.rects) { for (const b of B.rects) {
      if (a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2) { hit = true; break; }
    } if (hit) break; }
    if (hit) out.push(`overlap: ${A.label} x ${B.label}`);
  }
  // 大事な要素は巡回なしで見える
  for (const sel of ['#btnStart', '[data-hero]', '#story .sttext', '#resultTitle', '#btnAgain', '#btnStoryNext']) {
    for (const el of document.querySelectorAll(sel)) {
      if (!shown(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      if (r.top < 0 || r.bottom > H + 1 || r.left < 0 || r.right > W + 1) out.push(`key: ${sel} [${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}] in ${W}x${H}`);
    }
  }
  return out;
}
"""

PRESS_JS = r"""
() => {
  const out = [];
  const bs = getComputedStyle(document.body);
  if (bs.userSelect !== 'none' && bs.webkitUserSelect !== 'none') out.push('press: body text can be selected');
  if ((bs.webkitTouchCallout || 'none') !== 'none') out.push('press: -webkit-touch-callout is not none');
  for (const sel of ['#stage', '#story', 'body']) {
    const el = document.querySelector(sel); if (!el) continue;
    const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    el.dispatchEvent(ev);
    if (!ev.defaultPrevented) out.push(`press: context menu not prevented on ${sel}`);
  }
  return out;
}
"""


def goto(pg, query):
    pg.goto(BASE + query)
    pg.wait_for_function('window.__tn && ["heroPick","title","story","play"].includes(window.__tn.screen)', timeout=20000)


def to_screen(pg, name):
    """name の画面にする。返り値は実際の画面の名前"""
    tn = 'window.__tn'
    if name == 'heroPick':
        return pg.evaluate(f'{tn}.screen')
    if name in ('story', 'tut'):
        pg.click('[data-hero="hinata"]')
        pg.wait_for_function(f'{tn}.screen === "story"', timeout=6000)
        if name == 'story':
            pg.wait_for_timeout(700)
            return 'story'
        for _ in range(14):
            if pg.evaluate(f'{tn}.screen') != 'story':
                break
            pg.wait_for_timeout(260)
            # 会話は画面のどこを押しても進む。1 話の終わりの「世界が回る」の間は字の箱が休んでいて押せないので、人と同じく真ん中を押す
            vp = pg.viewport_size
            pg.mouse.click(vp['width'] / 2, vp['height'] / 2)
        pg.wait_for_function(f'{tn}.screen === "play" && {tn}.story.stut', timeout=8000)
        pg.wait_for_timeout(900)
        return 'tut'
    if name in ('play', 'pause', 'result'):
        pg.evaluate(f"{tn}.settings.mode = 'cpu'; {tn}.startMatch()")
        pg.wait_for_function(f'{tn}.screen === "play" && {tn}.match && {tn}.match.frame > 5', timeout=10000)
        pg.evaluate(f'{tn}.advance(600)')
        pg.wait_for_timeout(400)
        if name == 'play':
            return 'play'
        if name == 'pause':
            pg.keyboard.press('p')
            pg.wait_for_function(f'{tn}.screen === "pause"', timeout=3000)
            pg.wait_for_timeout(400)
            return 'pause'
        pg.evaluate(f'{tn}.autopilot(true)')
        pg.evaluate(f'() => {{ for (let i = 0; i < 800 && {tn}.match && !{tn}.match.result; i++) {tn}.advance(60); }}')
        pg.wait_for_function(f'{tn}.screen === "result"', timeout=8000)
        pg.wait_for_timeout(1200)
        return 'result'
    pg.evaluate(f"{tn}.openScreen('{name}')")
    pg.wait_for_function(f'{tn}.screen === "{name}"', timeout=3000)
    pg.wait_for_timeout(1600 if name == 'title' else 500)
    return name


SCREENS = ['heroPick', 'story', 'tut', 'play', 'pause', 'result', 'title', 'menu', 'storymap', 'versus', 'setup', 'options', 'dojo', 'records']


def main():
    os.makedirs(OUT, exist_ok=True)
    fails, scrolls, n = [], [], 0
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome', headless=True)
        for W, H, touch in SIZES:
            size = f'{W}x{H}'
            if ONLY_SIZE and ONLY_SIZE != size:
                continue
            for lang in ['ja', 'en']:
                for scr in SCREENS:
                    if ONLY_SCREEN and ONLY_SCREEN != scr:
                        continue
                    ctx = browser.new_context(viewport={'width': W, 'height': H}, has_touch=touch, is_mobile=touch, device_scale_factor=1)
                    pg = ctx.new_page()
                    errs = []
                    pg.on('pageerror', lambda e: errs.append(str(e)))
                    key = f'{size}_{lang}_{scr}'
                    try:
                        goto(pg, f'?lang={lang}')
                        got = to_screen(pg, scr)
                        probs = pg.evaluate(CHECK_JS)
                        if touch and scr in ('play', 'story', 'tut'):
                            probs += pg.evaluate(PRESS_JS)
                        probs += [f'pageerror: {e[:160]}' for e in errs]
                        notes = [x for x in probs if x.startswith('scroll:')]
                        probs = [x for x in probs if not x.startswith('scroll:')]
                        for x in notes:
                            scrolls.append({'key': key, 'screen': got, 'note': x})
                    except Exception as e:  # noqa: BLE001
                        got, probs = '?', ['exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:300]]
                    n += 1
                    if probs:
                        pg.screenshot(path=os.path.join(OUT, key + '.png'))
                        for pr in probs:
                            fails.append({'key': key, 'screen': got, 'problem': pr})
                        print(f'{key}: {len(probs)} problems: {probs[:3]}', flush=True)
                    ctx.close()
        browser.close()
    with open(os.path.join(OUT, 'fails.json'), 'w', encoding='utf-8') as f:
        json.dump(fails, f, ensure_ascii=False, indent=1)
    with open(os.path.join(OUT, 'scrolls.json'), 'w', encoding='utf-8') as f:
        json.dump(scrolls, f, ensure_ascii=False, indent=1)
    print(f'checked {n} screens, {len(fails)} problems in {len({x["key"] for x in fails})} screens; '
          f'{len({x["key"] for x in scrolls})} screens need scrolling inside the game for some items', flush=True)
    sys.exit(0 if not fails else 1)


if __name__ == '__main__':
    t0 = time.time()
    try:
        main()
    finally:
        print(f'{time.time() - t0:.0f}s', flush=True)
