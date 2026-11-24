# -*- coding: utf-8 -*-
# ツナラベ！ 動きの重さを測る（実画面・Python Playwright、channel="chrome"）。遅いスマホの代わりに CPU を絞り、画素の多い画面で見る。
# 使い方: python perf_probe.py <出力 json> [base] [stage,stage] [phone|pc]   （base の既定 http://127.0.0.1:8861）
# 1 通りごとに: 操作なし（自動操作）で 20 秒遊び、コマの間・JS の時間（進める／描く／CPU の考える時間）を出す。
# 画面のない Chrome の描画は実機より軽いので、比べるのは「直す前と後の差」だけ。実機の値は performance_sample で見る。
import json
import os
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from e2e_m4 import to_match  # noqa: E402

OUT = sys.argv[1]
BASE = sys.argv[2] if len(sys.argv) > 2 else 'http://127.0.0.1:8861'
STAGES = sys.argv[3].split(',') if len(sys.argv) > 3 else ['h1', 'r1']
ONLY = sys.argv[4] if len(sys.argv) > 4 else ''
CASES = [('phone', {'width': 412, 'height': 800}, 2.625, True, 6), ('pc', {'width': 1280, 'height': 720}, 1, False, 4)]
HOOK = """() => {
  const st = window.__pp = { raf: [], draw: 0, all: 0, n: 0, calls: {} };
  const raf = window.requestAnimationFrame.bind(window);
  let last = 0;
  window.requestAnimationFrame = cb => raf(ts => {
    const a = performance.now(); cb(ts); const b = performance.now();
    if (st.on) { if (last) st.raf.push(ts - last); last = ts; st.all += b - a; st.n++; } else last = 0;
  });
  const P = CanvasRenderingContext2D.prototype;
  for (const k of ['createRadialGradient', 'createLinearGradient', 'fill', 'stroke', 'drawImage', 'fillText', 'strokeText', 'save', 'clip', 'measureText']) {
    const f = P[k]; P[k] = function (...a) { if (st.on) st.calls[k] = (st.calls[k] || 0) + 1; return f.apply(this, a); };
  }
}"""


def probe(browser, name, size, dpr, mobile, rate, sid):
    ctx = browser.new_context(viewport=size, device_scale_factor=dpr, is_mobile=mobile, has_touch=mobile)
    pg = ctx.new_page()
    pg.add_init_script('(' + HOOK + ')()')
    pg.goto(f'{BASE}/tsunagu-naraberu.html?lang=ja')
    pg.wait_for_function('window.__tn && window.__tn.screen', timeout=20000); pg.wait_for_timeout(1500)
    route = 'hinata' if sid[0] == 'h' else 'rin'
    pg.evaluate(f"() => {{ window.__tn.startStory('{route}', '{sid}'); }}")
    pg.wait_for_function('window.__tn.screen === "story"', timeout=8000)
    pg.evaluate('() => { window.__tn.autopilot(true); }')
    to_match(pg, mobile)
    pg.wait_for_function('window.__tn.match && window.__tn.match.frame > 60', timeout=30000)
    cdp = ctx.new_cdp_session(pg)
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': rate})
    pg.wait_for_timeout(1500)
    f0 = pg.evaluate('window.__tn.match ? window.__tn.match.frame : 0')
    pg.evaluate('() => { window.__pp.on = true; }')
    pg.wait_for_timeout(12000)
    r = pg.evaluate("""() => { const p = window.__pp; p.on = false; const s = p.raf.slice().sort((a, b) => a - b), at = q => s[Math.min(s.length - 1, Math.floor(s.length * q))];
      const c = {}; for (const k in p.calls) c[k] = +(p.calls[k] / p.n).toFixed(1);
      return { n: p.n, fps: +(1000 * s.length / s.reduce((a, b) => a + b, 0)).toFixed(1), p50: +at(0.5).toFixed(1), p95: +at(0.95).toFixed(1), max: +s[s.length - 1].toFixed(1), over50: s.filter(v => v > 50).length, js: +(p.all / p.n).toFixed(2), calls: c,
        canvas: [document.querySelector('#stage').width, document.querySelector('#stage').height] }; }""")
    r['frames'] = pg.evaluate('window.__tn.match ? window.__tn.match.frame : 0') - f0
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': 1})
    ctx.close()
    return {'case': name, 'stage': sid, 'rate': rate, **r}


def main():
    out = []
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome', headless=True, args=['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'])
        for name, size, dpr, mobile, rate in CASES:
            if ONLY and name != ONLY:
                continue
            for sid in STAGES:
                try:
                    r = probe(b, name, size, dpr, mobile, rate, sid)
                except Exception as e:
                    r = {'case': name, 'stage': sid, 'error': str(e)[:300]}
                print(json.dumps(r, ensure_ascii=False), flush=True)
                out.append(r)
        b.close()
    json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


main()
