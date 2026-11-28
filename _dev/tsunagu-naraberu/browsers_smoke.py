# -*- coding: utf-8 -*-
"""書き出した版（stage）を Chrome・Edge・Firefox・WebKit（Safari と同じ描画の仕組み）で開いて、起動・主人公えらびの見本・対戦・設定がエラーなしで動くかを見る
（Playgama の決まり 1.7.3「Chrome・Firefox・Opera・Safari・Edge の今の版で正しく動く」。2026-11-29）。Bridge は代役（pg_mock_bridge.js）。
使い方: (serve.py 8873 で stage を配って) python _dev/tsunagu-naraberu/browsers_smoke.py [url]"""
import io
import os
import sys

from playwright.sync_api import sync_playwright

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", line_buffering=True)
U = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8873/index.html"
MOCK = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "pg_mock_bridge.js"), encoding="utf-8").read()
INK = "() => [...document.querySelectorAll('#heroPick .pkdemo')].map(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++; return n; })"
FAILS = []


def one(p, name, launch):
    try:
        b = launch()
    except Exception as e:  # noqa: BLE001
        print(f"--  {name}: 起動できない（{str(e)[:120]}）")
        return
    ctx = b.new_context(viewport={"width": 1280, "height": 720}, locale="en-US")
    ctx.add_init_script("window.__mock = {};")
    ctx.route("**/playgama-bridge.js", lambda r: r.fulfill(body=MOCK, content_type="application/javascript"))
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    res = {}
    try:
        pg.goto(U, wait_until="load", timeout=60000)
        pg.wait_for_function("() => window.__tn && window.__tn.screen && window.__tn.screen !== 'loading'", timeout=60000)
        res["first"] = pg.evaluate("() => window.__tn.screen")
        pg.wait_for_timeout(2500)
        res["demo_ink"] = pg.evaluate(INK)
        pg.evaluate("() => { window.__tn.settings.chars = ['hinata', 'rin']; window.__tn.demo(7); }")
        pg.wait_for_function("() => window.__tn.screen === 'play'", timeout=15000)
        f0 = pg.evaluate("() => window.__tn.match.frame")
        pg.wait_for_timeout(4000)
        res["frames_4s"] = pg.evaluate("() => window.__tn.match.frame") - f0
        pg.evaluate("() => window.__tn.openScreen('options')")
        pg.wait_for_timeout(400)
        res["options"] = pg.evaluate("() => document.querySelectorAll('#optBody [data-otab]').length")
    except Exception as e:  # noqa: BLE001
        res["exception"] = str(e)[:200]
    # 盤が進んでいれば合格（Windows の試験用 WebKit は描き直しが毎秒 10 回ほどで、試合もゆっくり進む。速さは測らない）
    good = "exception" not in res and res.get("first") == "heroPick" and all(n > 200 for n in res.get("demo_ink", [0])) and res.get("frames_4s", 0) > 20 and res.get("options", 0) >= 5 and not errs
    print(("OK  " if good else "NG  ") + f"{name}: {res} errors {errs[:2]}")
    if not good:
        FAILS.append(name)
    b.close()


with sync_playwright() as p:
    one(p, "Chrome", lambda: p.chromium.launch(channel="chrome"))
    one(p, "Edge", lambda: p.chromium.launch(channel="msedge"))
    one(p, "Firefox", lambda: p.firefox.launch())
    one(p, "WebKit（Safari と同じ描画の仕組み）", lambda: p.webkit.launch())
print("結果 NG", FAILS if FAILS else 0)
