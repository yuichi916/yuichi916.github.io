# -*- coding: utf-8 -*-
"""頼みたいこと・仕事の依頼（irai.html）の動作確認。外への通信はすべて横取りし、Google フォームには届かない。

  set PYTHONUTF8=1 && python tests/irai_test.py

見ること: 入力の確かめ（未選択・空・短すぎ・宛先の形）、送る中身（entry と値）、送れたあとの画面、
機械よけ（見えない欄・開いてすぐ）、通信の失敗で中身が消えないこと、スマホ幅ではみ出さないこと。
"""
import functools
import http.server
import socketserver
import sys
import tempfile
import threading
import urllib.parse
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
PORT = 8781
URL = f"http://127.0.0.1:{PORT}/irai.html"
SHOTS = Path(tempfile.gettempdir()) / "irai_shots"
FORM = "https://docs.google.com/forms/d/e/1FAIpQLSd0WUokcR0niZOxNHjgecKuNDGaL8Kq4KslaOXOQZLczzbx8w/formResponse"
GC_STUB = "window.__gc = []; window.goatcounter = { count: (o) => window.__gc.push(o) };"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(("127.0.0.1", PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


class Net:
    """外への通信を横取りする。Google フォームへの POST は中身を記録する。"""

    def __init__(self, fail=False):
        self.posts = []
        self.fail = fail

    def __call__(self, route):
        req = route.request
        u = req.url
        if u.startswith(f"http://127.0.0.1:{PORT}/"):
            return route.continue_()
        if u.startswith(FORM):
            if self.fail:
                return route.abort()
            self.posts.append(dict(urllib.parse.parse_qsl(req.post_data or "", keep_blank_values=True)))
            return route.fulfill(status=200, body="ok")
        return route.fulfill(status=204, body="")  # フォント・GoatCounter など


def open_page(browser, net, width=1280, height=900):
    ctx = browser.new_context(viewport={"width": width, "height": height})
    ctx.add_init_script(GC_STUB)
    ctx.route("**/*", net)
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.clock.install()
    page.goto(URL)
    page.clock.fast_forward(5000)  # 開いてすぐの送信（機械よけ）に当たらないように
    return ctx, page, errors


def fill(page, kind="仕事の依頼", body="ゲームの効果音を10個作ってほしいです。", reply="someone@example.com", name="", topic=False):
    if kind:
        page.get_by_label(kind, exact=True).check()
    page.locator("#f-body").fill(body)
    page.locator("#f-reply").fill(reply)
    page.locator("#f-name").fill(name)
    if topic:
        page.locator("#f-topic").check()


def main():
    SHOTS.mkdir(exist_ok=True)
    httpd = serve()
    fails = []

    def ok(cond, msg):
        print(("OK   " if cond else "FAIL ") + msg)
        if not cond:
            fails.append(msg)

    with sync_playwright() as p:
        b = p.chromium.launch()

        # 1) 何も書かずに送る → 3つの注意、通信なし
        net = Net()
        ctx, page, errors = open_page(b, net)
        page.locator("#f-send").click()
        ok(page.locator("#e-kind").is_visible() and page.locator("#e-body").is_visible() and page.locator("#e-reply").is_visible(),
           "空で送ると3つの欄に注意が出る")
        ok(page.evaluate("document.activeElement.name") == "kind", "最初のまちがった欄にフォーカスが移る")
        ok(not net.posts, "空のときは送らない")
        page.screenshot(path=str(SHOTS / "1_empty.png"), full_page=True)
        # 書き直すと注意が消える
        page.get_by_label("頼みたいこと", exact=True).check()
        ok(not page.locator("#e-kind").is_visible(), "選び直すと注意が消える")
        ctx.close()

        # 1b) 下まで読んでから空で送る（スマホ幅）→ 移った先の欄が上の帯に隠れない
        net = Net()
        ctx, page, errors = open_page(b, net, 390, 700)
        page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
        page.locator("#f-send").click()
        page.wait_for_timeout(200)
        bar = page.evaluate("document.querySelector('.bar').getBoundingClientRect().bottom")
        top = page.evaluate("document.activeElement.getBoundingClientRect().top")
        ok(top >= bar, f"フォーカスした欄が上の帯の下に出る（帯 {round(bar)} / 欄 {round(top)}）")
        ctx.close()

        # 2) 宛先の形と、短すぎる内容
        net = Net()
        ctx, page, errors = open_page(b, net)
        fill(page, body="おねがい", reply="abc")
        page.locator("#f-send").click()
        ok(page.locator("#e-body").inner_text() == "もう少しくわしく書いてください", "4文字の内容は短すぎと出る")
        ok("@ID" in page.locator("#e-reply").inner_text(), "宛先が abc だと形の注意が出る")
        ok(not net.posts, "まちがいがあるときは送らない")
        for good in ["a.b@example.co.jp", "@ViewsEngineer", "＠Views_Engineer", "https://x.com/ViewsEngineer", "twitter.com/abc"]:
            page.locator("#f-reply").fill(good)
            page.locator("#f-body").fill("十分な長さの内容です")
            page.evaluate("document.getElementById('e-reply').hidden = true")
            # 確かめだけ走らせたいので、送信の通信は数で見る
            before = len(net.posts)
            page.locator("#f-send").click()
            page.wait_for_timeout(300)
            ok(len(net.posts) == before + 1, f"宛先 {good} は通る")
            if page.locator("#iraiDone").is_visible():
                page.goto(URL)
                page.clock.fast_forward(5000)
                fill(page)
        ctx.close()

        # 3) 正しく書いて送る → 中身と、送れたあとの画面
        net = Net()
        ctx, page, errors = open_page(b, net)
        fill(page, kind="頼みたいこと", body="  将棋の詰み判定を\n作ってほしい  ", reply="＠ViewsEngineer", name="たなか", topic=True)
        page.screenshot(path=str(SHOTS / "3_filled.png"), full_page=True)
        page.locator("#f-send").click()
        expect(page.locator("#iraiDone")).to_be_visible()
        ok(len(net.posts) == 1, "1回だけ送る")
        got = net.posts[0] if net.posts else {}
        want = {"entry.692179555": "頼みたいこと", "entry.1718590606": "将棋の詰み判定を\n作ってほしい",
                "entry.137694437": "@ViewsEngineer", "entry.2142079161": "たなか", "entry.1150882893": "はい"}
        ok(got == want, f"送る中身が合う {got}")
        ok(not page.locator("#iraiForm").is_visible(), "送ったあとは入力欄を隠す")
        ok(page.evaluate("document.activeElement.id") == "iraiDone", "送ったあとは「届きました」にフォーカス")
        ok(page.evaluate("window.__gc.map(o => o.path)") == ["irai/sent"], "送った数だけを数える（中身は数えない）")
        page.screenshot(path=str(SHOTS / "3_done.png"), full_page=True)
        ok(not errors, f"スクリプトの失敗なし {errors}")
        ctx.close()

        # 4) 題材のチェックなし・呼び名なし
        net = Net()
        ctx, page, errors = open_page(b, net)
        fill(page)
        page.locator("#f-send").click()
        expect(page.locator("#iraiDone")).to_be_visible()
        ok(net.posts and net.posts[0]["entry.1150882893"] == "いいえ" and net.posts[0]["entry.2142079161"] == "",
           "チェックなしは「いいえ」、呼び名は空で送る")
        ctx.close()

        # 5) 機械よけ: 見えない欄が埋まっている → 届いたふりをして送らない。
        #    開いてすぐ → 送らないが、人が押したときのために「届きました」とは出さず、もう一度押してもらう
        net = Net()
        ctx, page, errors = open_page(b, net)
        fill(page)
        page.evaluate("document.getElementById('f-site').value = 'http://spam.example'")
        page.locator("#f-send").click()
        ok(page.locator("#iraiDone").is_visible() and not net.posts, "見えない欄が埋まっていたら送らない")
        ctx.close()
        net = Net()
        ctx = b.new_context()
        ctx.route("**/*", net)
        page = ctx.new_page()
        page.clock.install()
        page.goto(URL)
        page.locator("#f-send").click()
        ok(page.locator("#e-body").inner_text() != "" and not page.locator("#iraiDone").is_visible(), "開いてすぐ空のまま押しても「届きました」と出さない")
        fill(page)
        page.locator("#f-send").click()
        ok(not net.posts and not page.locator("#iraiDone").is_visible(), "開いて3秒以内の送信は送らず「届きました」とも出さない")
        ok("もう一度" in page.locator("#f-out").inner_text(), "もう一度押すように伝える")
        page.clock.fast_forward(5000)
        page.locator("#f-send").click()
        page.locator("#iraiDone").wait_for(state="visible", timeout=5000)
        ok(len(net.posts) == 1, "3秒たってから押せば、書いた中身のまま送れる")
        ok(not page.locator("#f-site").is_visible(), "見えない欄は人には見えない")
        ctx.close()

        # 6) 通信の失敗 → 注意を出し、書いた中身は残す。もう一度押せる
        net = Net(fail=True)
        ctx, page, errors = open_page(b, net)
        fill(page, body="消えては困る長い文章です。")
        page.locator("#f-send").click()
        expect(page.locator("#f-out")).to_contain_text("送れませんでした")
        ok(page.locator("#f-body").input_value() == "消えては困る長い文章です。", "失敗しても内容が残る")
        ok(page.locator("#f-send").is_enabled() and page.locator("#iraiForm").is_visible(), "失敗のあとももう一度押せる")
        ctx.close()

        # 7) スマホ幅と PC 幅で、横にはみ出さない
        for w, h, tag in [(390, 844, "m"), (1280, 900, "pc")]:
            net = Net()
            ctx, page, errors = open_page(b, net, w, h)
            sw = page.evaluate("document.documentElement.scrollWidth")
            ok(sw <= w, f"{w}px 幅で横にはみ出さない（{sw}）")
            box = page.locator("#f-send").bounding_box()
            ok(box and box["height"] >= 44, f"{w}px 幅で送るボタンが押しやすい高さ（{box and round(box['height'])}）")
            page.screenshot(path=str(SHOTS / f"7_{tag}.png"), full_page=True)
            ctx.close()

        b.close()
    httpd.shutdown()
    print(f"\n画像: {SHOTS}")
    if fails:
        print(f"{len(fails)} 件 FAIL")
        sys.exit(1)
    print("ALL OK")


if __name__ == "__main__":
    main()
