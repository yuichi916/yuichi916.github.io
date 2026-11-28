# -*- coding: utf-8 -*-
"""Playgama の決まり（提出前の点検）を、書き出した版（stage）で 1 つずつ確かめる。一筆花火 2 の _dev/qa/rule2_check.py をツナラベ！に合わせたもの。
Bridge は代役（pg_mock_bridge.js: 広告・消音・保存まで動く）。
使い方: (cd E:/tmp/tsunarabe_pg/stage && python -m http.server 8873) と別に
        python _dev/tsunagu-naraberu/pg_rule_check.py [url]"""
import io
import json
import os
import sys

from playwright.sync_api import sync_playwright

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", line_buffering=True)
U = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8873/index.html"
HERE = os.path.dirname(os.path.abspath(__file__))
MOCK = open(os.path.join(HERE, "pg_mock_bridge.js"), encoding="utf-8").read()
FAILS = []
BOOT = "() => window.__tn && window.__tn.screen && window.__tn.screen !== 'loading'"
JA = lambda t: any("぀" <= c <= "ヿ" for c in t)


def ok(c, n, i=""):
    print(("OK  " if c else "NG  ") + n + ("  " + str(i).replace("\n", " ")[:300] if i != "" else ""))
    if not c:
        FAILS.append(n)


def new(b, vp=(1280, 720), mob=False, loc="en-US", mock="{}", seed=None):
    ctx = b.new_context(viewport={"width": vp[0], "height": vp[1]}, is_mobile=mob, has_touch=mob, locale=loc)
    ctx.add_init_script("window.__mock = " + mock + ";")
    if seed:   # 代役の保存の箱（__mock_<key>）に入れておく
        ctx.add_init_script("if (!sessionStorage.getItem('seeded')) { const s = " + json.dumps(seed) + "; for (const k in s) localStorage.setItem('__mock_' + k, s[k]); sessionStorage.setItem('seeded', '1'); }")
    pg = ctx.new_page()
    pg._errs, pg._reqs = [], []
    ctx.route("**/playgama-bridge.js", lambda r: r.fulfill(body=MOCK, content_type="application/javascript"))
    pg.on("pageerror", lambda e: pg._errs.append(str(e)[:200]))
    pg.on("console", lambda m: pg._errs.append(m.text[:150]) if m.type == "error" and "favicon" not in m.text else None)
    pg.on("request", lambda r: pg._reqs.append(r.url))
    return ctx, pg


def boot(pg, qs=""):
    pg.goto(U + qs, wait_until="load")
    pg.wait_for_function(BOOT, timeout=40000)


def climb_out(pg):
    """メニューから「のぼり」を始め、灯が尽きるまで負ける（もう一度は「もう一度のぼる」）"""
    pg.evaluate("() => window.__tn.openScreen('menu')")
    pg.wait_for_timeout(400)
    pg.click('[data-menu="climb"]')
    for _ in range(3):
        pg.wait_for_function("() => window.__tn.screen === 'play' || window.__tn.screen === 'vs'", timeout=15000)
        if pg.evaluate("() => window.__tn.screen") == "vs":
            pg.keyboard.press("Enter")
        pg.wait_for_function("() => window.__tn.screen === 'play'", timeout=8000)
        pg.evaluate("() => window.__tn.win(1)")
        pg.wait_for_function("() => window.__tn.screen === 'result'", timeout=15000)
        pg.wait_for_timeout(400)
        if pg.evaluate("() => !document.getElementById('btnStoryRetry').hidden"):
            pg.click("#btnStoryRetry")


TEXT_JS = "() => [...document.querySelectorAll('.overlay.on, #bar, .bar')].map(e => e.innerText).join(' ')"


def main():
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chrome")
        # 1 言葉・読み込みの順・外への通信・題名・game_ready・保存の読み出し
        for loc, want in (("en-US", "en"), ("ja-JP", "ja"), ("fr-FR", "en"), ("de-DE", "en")):
            ctx, pg = new(b, loc=loc, mock="{ initMs: 600 }", seed={"tn-op": "1"})
            boot(pg)
            pg.wait_for_timeout(1500)
            d = pg.evaluate("""() => { const R = performance.getEntriesByType('resource'); return { br: bridge.platform.language, title: document.title,
              early: R.filter(r => r.startTime < __cnt.initDone - 3 && !/playgama-bridge|\.css$|favicon\.svg$/.test(r.name)).map(r => [r.name.split('/').slice(-2).join('/'), Math.round(r.startTime)]),
              cnt: __cnt }; }""")
            txt = pg.evaluate(TEXT_JS)
            ok(JA(txt) == (want == "ja"), f"{loc}: 画面の言葉は {want}（場の言葉 {d['br']}）", txt[:60])
            if loc == "en-US":
                ok(not d["early"], "Bridge が起き終わるまで、ゲームのプログラム・絵・字を読まない（見た目の決まり .css とページのアイコンだけ）", d["early"][:8])
                ok(d["title"] == "Tsunarabe!", "頁の題名が申請と同じ", d["title"])
                ext = sorted({u.split("/")[2] for u in pg._reqs if not u.startswith(("http://127.0.0.1", "data:", "blob:"))})
                ok(all("playgama" in x for x in ext), "外への通信は Playgama だけ", ext)
                m = [x[1] for x in d["cnt"]["msg"]]
                ok(m.count("game_ready") == 1, "game_ready は 1 回", m[:6])
                ok(d["cnt"]["get"] == 1, "保存の読み出しは起動時に 1 回", d["cnt"]["get"])
            ok(not pg._errs, f"{loc}: エラー・見つからないファイルなし", pg._errs[:3])
            ctx.close()
        # 1b ブラウザは日本語・場は英語 → 場に従う
        ctx, pg = new(b, loc="ja-JP", mock="{ lang: 'en' }", seed={"tn-op": "1"})
        boot(pg)
        pg.wait_for_timeout(1200)
        ok(not JA(pg.evaluate(TEXT_JS)), "ブラウザが日本語でも、場が英語なら英語")
        ctx.close()
        # 2 音の合成なし・ゲームから localStorage に書かない（遊んでから見る）
        ctx, pg = new(b, seed={"tn-op": "1"})
        boot(pg)
        pg.mouse.click(640, 500)
        pg.wait_for_timeout(2500)
        pg.evaluate("() => { const a = window.__tn.audio; a.ensure && a.ensure(); for (const k of ['move', 'ok', 'back']) a[k] && a[k](); a.sfx && a.sfx('chain', 1); }")
        pg.wait_for_timeout(1500)
        c = pg.evaluate("() => __cnt")
        ok(c["osc"] == 0, "音の合成（発振器）は 0", c["osc"])
        ok(not c["ls"], "ゲームから localStorage・sessionStorage への書き込みなし", c["ls"][:3])
        ctx.close()
        # 3 起動時に場が消音 → 鳴らさない
        ctx, pg = new(b, mock="{ mute: 1 }", seed={"tn-op": "1"})
        boot(pg)
        pg.mouse.click(640, 500)
        pg.wait_for_timeout(2000)
        s = pg.evaluate("() => ({ pf: window.__tn.audio.platformMuted, mine: window.__tn.audio.muted })")
        ok(s["pf"] is True, "場が消音で始めたら鳴らない", s)
        ctx.close()
        # 4 読み直しても、進み・消音・選んだ言葉が残る
        ctx, pg = new(b, seed={"tn-op": "1"})
        boot(pg)
        pg.wait_for_timeout(800)
        pg.evaluate("() => document.getElementById('btnMute') && document.getElementById('btnMute').click()")
        pg.evaluate("() => { window.__tn.openScreen('options'); }")
        pg.wait_for_timeout(300)
        pg.evaluate("() => { const t = document.querySelector('[data-otab=\"data\"]'); t && t.click(); }")   # 言葉の札は「データ」の見出し
        pg.wait_for_timeout(200)
        pg.evaluate("() => { const l = document.querySelector('[data-lang=\"ja\"]'); l && l.click(); }")
        pg.wait_for_timeout(2000)
        before = pg.evaluate("() => ({ muted: window.__tn.audio.muted, lang: document.documentElement.lang })")
        pg.reload(wait_until="load")
        pg.wait_for_function(BOOT, timeout=40000)
        pg.wait_for_timeout(1200)
        after = pg.evaluate("() => ({ muted: window.__tn.audio.muted, lang: document.documentElement.lang })")
        ok(before == after and after["lang"] == "ja" and after["muted"] is True, "読み直しても、消音と選んだ言葉が残る", (before, after))
        ctx.close()
        # 5 読み込み中は押せない札を出さない
        ctx, pg = new(b, mock="{ initMs: 4000 }")
        pg.goto(U, wait_until="commit")
        pg.wait_for_timeout(2000)
        v = pg.evaluate("() => [...document.querySelectorAll('button, a')].filter(x => { const r = x.getBoundingClientRect(), s = getComputedStyle(x); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && +s.opacity > 0.05; }).map(x => x.id || x.className || x.textContent.trim().slice(0, 12))")
        ok(not v, "読み込み中に押せない札が見えない", v[:8])
        pg.wait_for_function(BOOT, timeout=40000)
        ctx.close()
        # 6 長押しで絵の保存・文字の選択が出ない
        ctx, pg = new(b, vp=(390, 844), mob=True, seed={"tn-op": "1"})
        boot(pg)
        # -webkit-touch-callout は iPhone の Safari だけの指定で、Chrome は値を返さない → ページの見た目の決まりに書いてあるかを見る
        cs = pg.evaluate("async () => { const s = getComputedStyle(document.body), i = document.querySelector('img'), html = await (await fetch(location.href)).text(); return { callout: /body\{[^}]*-webkit-touch-callout:none/.test(html), select: s.userSelect || s.webkitUserSelect, drag: i ? getComputedStyle(i).webkitUserDrag : null }; }")
        ok(cs["callout"] and cs["select"] == "none" and cs["drag"] == "none", "長押しで絵の保存・文字の選択・絵のドラッグが出ない", cs)
        ctx.close()
        # 6b 操作の形は Bridge の端末の種類に従う（要件 1.5.4: 画面の幅で決めない・タブレットの横向きも指）
        for dev, vp, mob, want in (("desktop", (500, 800), False, False), ("mobile", (1280, 720), True, True), ("tablet", (1024, 768), True, True)):
            ctx, pg = new(b, vp=vp, mob=mob, mock="{ device: '" + dev + "' }", seed={"tn-op": "1"})
            boot(pg)
            got = pg.evaluate("() => document.body.classList.contains('mobile')")
            ok(got == want, f"端末 {dev}・窓 {vp[0]}x{vp[1]}: 指の操作 {want}", got)
            ctx.close()
        # 7 報酬つき広告（のぼりで灯が尽きたら「広告を見てつづける」）: 最後まで見た・途中で閉じた・失敗・対応していない場
        for mode, want in (("", "ok"), ("rewCancel: 1", "no"), ("rewFail: 1", "no"), ("noRew: 1", "none")):
            ctx, pg = new(b, mock="{ adMs: 700, " + mode + " }", seed={"tn-op": "1"})
            boot(pg)
            pg.wait_for_timeout(600)
            climb_out(pg)
            btn = pg.evaluate("() => { const e = document.getElementById('btnRevive'); return { shown: !e.hidden && !!e.offsetParent, text: e.textContent }; }")
            if want == "none":
                ok(not btn["shown"], "報酬つき広告に対応していない場では、つづける札を出さない", btn)
                ctx.close()
                continue
            ok(btn["shown"] and "ad" in btn["text"].lower() and "light" in btn["text"].lower(), f"灯が尽きたら、広告と報酬を書いた札が出る（{mode or '最後まで見る'}）", btn)
            pg.click("#btnRevive")
            pg.wait_for_timeout(2600)
            sc = pg.evaluate("() => window.__tn.screen")
            if want == "ok":
                ok(sc in ("vs", "play"), "最後まで見たら、灯 1 つで同じ段からつづく", sc)
                pg.wait_for_function("() => window.__tn.screen === 'play'", timeout=8000)
                pg.evaluate("() => window.__tn.win(1)")
                pg.wait_for_function("() => window.__tn.screen === 'result'", timeout=15000)
                pg.wait_for_timeout(300)
                again = pg.evaluate("() => !document.getElementById('btnRevive').hidden")
                ok(not again, "つづけるのは 1 回ののぼりにつき 1 回", again)
            else:
                still = pg.evaluate("() => ({ sc: window.__tn.screen, btn: !document.getElementById('btnRevive').hidden, menu: !!document.getElementById('btnMenu') })")
                ok(still["sc"] == "result" and still["btn"], f"途中で閉じた・失敗したら灯は戻らず、結果の画面のまま（{mode}）", still)
            ok(not pg._errs, f"報酬つき広告まわりのエラーなし（{mode or '最後まで見る'}）", pg._errs[:3])
            ctx.close()
        b.close()
    print("結果 NG", FAILS if FAILS else 0)


main()
