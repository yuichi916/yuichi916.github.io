# -*- coding: utf-8 -*-
"""題名の空のおまけ「横から見たハート」を本物のブラウザで確かめる（マウスでなぞる）。
   1280x720 と 390x844 で: ハート→アヒル（撮影）・2 回目・途中で始める→戻る・星は落書き帳・小さなハートと丸では開かない・火花の数・エラー。
   python _dev/hanabi-duck-check.py <配信フォルダ> <index までの道> <出力>"""
import asyncio, math, os, subprocess, sys
from playwright.async_api import async_playwright

SITE, PATH, OUT = sys.argv[1:4]
PORT = 8798
os.makedirs(OUT, exist_ok=True)
fails = []


def check(ok, msg):
    print(("ok   " if ok else "FAIL ") + msg, flush=True)
    if not ok:
        fails.append(msg)


HX = lambda t: 16 * math.sin(t) ** 3 / 17
HY = lambda t: -(13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 17


def heart_pts(cx, cy, h, n=72, s0=0.5):
    # 描き始めは下のとがり（s0=0.5）。題名画面の真ん中の帯はボタンなので、空から描き始める（線は描き始めさえ空なら、ボタンの上も続く）
    s = h / 1.75   # 型の高さはおよそ 1.75
    return [(cx + HX(2 * math.pi * (s0 + i / n)) * s, cy + (HY(2 * math.pi * (s0 + i / n)) + 0.12) * s) for i in range(n + 1)]


def star_pts(cx, cy, r, n=12, s=3):
    # 描き始めは左下の角（s=3）。上の角は題名画面のボタンや字に当たりやすい
    v = [(cx + r * math.cos(-math.pi / 2 + i * 2 * math.pi / 5), cy + r * math.sin(-math.pi / 2 + i * 2 * math.pi / 5)) for i in range(5)]
    out = []
    for i in range(5):
        a, b = v[(s + i * 2) % 5], v[(s + (i + 1) * 2) % 5]
        out += [(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) for k in range(n)]
    return out + [v[s]]


def circle_pts(cx, cy, r, n=60):
    return [(cx + r * math.cos(2 * math.pi * i / n), cy + r * math.sin(2 * math.pi * i / n)) for i in range(n + 1)]


async def draw(pg, pts, dt=0.0):
    # 描き始めが空（canvas#c）でないと線にならない（ボタンを押してしまう）。確かめの置き方の誤りをここで止める
    at = await pg.evaluate(f"() => (document.elementFromPoint({pts[0][0]}, {pts[0][1]}) || {{}}).id")
    if at != "c":
        raise RuntimeError(f"描き始め {pts[0][0]:.0f},{pts[0][1]:.0f} が空でない（{at!r}）")
    await pg.mouse.move(*pts[0]); await pg.mouse.down()
    for p in pts[1:]:
        await pg.mouse.move(*p); await asyncio.sleep(dt)
    await pg.mouse.up()


SHAPE_JS = """async () => { const D = await import(new URL('duck.js', location.href).href), h = HANABI.S.hd; if (!h) return null;
  const sag = D.duckSag ? D.duckSag(D.HD.open + D.HD.hold + D.HD.orb + D.HD.duck) : 0; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let a = 0; a <= 90; a++) for (const [x, y] of D.duckXY(a)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  // ゲームの中の座標は短い辺が 720（main.js の resize）。画面の寸法でなく、この座標で比べる
  const land = innerWidth >= innerHeight, Wd = land ? Math.round((720 * innerWidth) / innerHeight) : 720, Hd = land ? 720 : Math.round((720 * innerHeight) / innerWidth);
  const b = HANABI.R.band; return { left: h.ox + x0 * h.u, right: h.ox + x1 * h.u, top: h.oy + y0 * h.u, bottom: h.oy + (y1 + sag) * h.u, roof: (b.rect[1] + 0.3 * b.rect[3]) * Hd, W: Wd }; }"""


def sky_ok(sh):
    # 回る途中も垂れる分も含めて、町の屋根（帯の上から 3 割）より上の空・左右 4% の内側に収まる
    return sh and sh["left"] >= 0.04 * sh["W"] - 1 and sh["right"] <= 0.96 * sh["W"] + 1 and sh["top"] >= 0 and sh["bottom"] <= sh["roof"] + 1


async def hd_t(pg):
    return await pg.evaluate("() => HANABI.S.hd ? HANABI.S.hd.t : null")


async def one(b, VW, VH):
    tag = f"{VW}x{VH}"
    ctx = await b.new_context(viewport={"width": VW, "height": VH}, locale="en-US")
    await ctx.route("**/sdk.crazygames.com/**", lambda r: r.abort())
    pg = await ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append("pageerror " + str(e)[:300]))
    pg.on("console", lambda m: errs.append("console.error " + m.text[:300]) if m.type == "error" else None)
    await pg.goto(f"http://127.0.0.1:{PORT}/{PATH}?title=1&noentry=1", wait_until="load")
    await pg.wait_for_function("() => window.HANABI && HANABI.S.booted && HANABI.S.mode === 'title'", timeout=20000)
    await pg.evaluate("""() => { HANABI.__fxMax = 0; HANABI.__toasts = 0; HANABI.__bursts = 0; const ob = HANABI.fx.burst; HANABI.__burstAt = []; HANABI.fx.burst = function (...a) { HANABI.__bursts++; HANABI.__burstAt.push((HANABI.S.hd ? HANABI.S.hd.t.toFixed(2) : '-') + ' ' + (new Error().stack.split(String.fromCharCode(10))[2] || '').trim()); return ob.apply(this, a); }; (function f() { HANABI.__fxMax = Math.max(HANABI.__fxMax, HANABI.fx.count); requestAnimationFrame(f); })();
      new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.classList?.contains('achtoast') && /Seen From the Side/.test(n.textContent)) HANABI.__toasts++; }))).observe(document.body, { childList: true }); }""")
    await asyncio.sleep(2.0)
    base = await pg.evaluate("() => HANABI.__fxMax")
    m = min(VW, VH)

    # 1) まんなかのハート → アヒル（測るだけ。撮影は 1 枚に数秒かかることがあり、その間に演出が進むので 2 回目で撮る）
    await draw(pg, heart_pts(VW / 2, VH / 2, m * 0.5))
    await pg.evaluate("() => { HANABI.__bursts = 0; HANABI.__burstAt = []; }")   # 描き終えてから、ほかの花火（線に沿う花火・背景の花火）が上がらないか
    try:
        await pg.wait_for_function("() => !!HANABI.S.hd", timeout=8000); got = True
    except Exception:
        got = False
    why = "" if got else await pg.evaluate("() => ({ mode: HANABI.S.mode, td: HANABI.S.td && { heart: HANABI.S.td.heart, star: HANABI.S.td.star, n: HANABI.S.td.pts.length, len: Math.round(HANABI.S.td.len) }, tdGo: HANABI.S.tdGo, entryOn: HANABI.S.entryOn, titleHidden: document.getElementById('title').classList.contains('hidden'), title: document.getElementById('title').className })")
    check(got, f"{tag} ハートを描くと演出が始まる {why}")
    if got:
        await pg.evaluate("() => { HANABI.__fxMax = 0; }")
        sh = await pg.evaluate(SHAPE_JS)
        check(sky_ok(sh), f"{tag} まんなかのハートも、回る途中も垂れる分も、町の屋根より上の空に収まる {sh}")
        smp = []   # 0.08 秒ごとに、演出の時刻・題名の濃さ・描いた線・実績の知らせ・ほかの花火の数
        while True:
            st = await pg.evaluate("() => HANABI.S.hd ? { t: HANABI.S.hd.t, op: +getComputedStyle(document.getElementById('title')).opacity, td: !!HANABI.S.td, ts: HANABI.__toasts, nb: HANABI.__bursts } : null")
            if st is None:
                break
            smp.append(st); await asyncio.sleep(0.08)
        late = [x for x in smp if x["t"] >= 1.0]
        nb = smp[-1]["nb"] if smp else -1
        check(nb == 0, f"{tag} 描き終えてからアヒルまで、ほかの花火が上がらない（{nb} 発） {await pg.evaluate('() => HANABI.__burstAt.slice(0, 3)') if nb else ''}")
        check(smp and not any(x["td"] for x in smp), f"{tag} ハートが開くと、描いた線は消える（回る星の上に残らない） 残った時刻 {[round(x['t'], 2) for x in smp if x['td']][:5]}")
        check(late and all(x["op"] < 0.05 for x in late) and any(x["t"] > 3.3 for x in late), f"{tag} 演出の間（垂れて消えるまで）は題名の字とボタンが消えている（空だけ） 測った {len(late)} 回・最大 {max([x['op'] for x in late] or [-1])}・最後 {(late[-1]['t'] if late else -1):.2f} 秒")
        check(smp and all(x["ts"] == 0 for x in smp), f"{tag} 実績の知らせは演出の間に出ない（アヒルを隠さない） 出た時刻 {[round(x['t'], 2) for x in smp if x['ts']][:3]}")
        await asyncio.sleep(0.4)
        op_after = float(await pg.evaluate("() => getComputedStyle(document.getElementById('title')).opacity"))
        check(op_after > 0.95, f"{tag} 終わると題名が戻る（{op_after}）")
        st = await pg.evaluate("() => ({ tdGo: HANABI.S.tdGo, duck: HANABI.DB.meta.duck, ach: !!(HANABI.DB.meta.ach || {}).duck, fxMax: HANABI.__fxMax })")
        check(st["tdGo"] == 0 and st["duck"] == 1 and st["ach"], f"{tag} 終わると記録・実績・また線が引ける状態 {st}")
        # 実績は保存まで（メモリの上だけだと、次に来た時にまた「実績」の知らせが出る）
        saved = await pg.evaluate("() => { const j = JSON.parse(localStorage.getItem('hanabi2') || '{}'); return { duck: j.meta?.duck, ach: !!j.meta?.ach?.duck }; }")
        check(saved["duck"] == 1 and saved["ach"], f"{tag} 記録と実績が保存されている（読み直しても知らせが重ならない） {saved}")
        check(st["fxMax"] < 8000, f"{tag} 演出中の火花の数の最大 {st['fxMax']} < 8000（ふだん {base}）")
        await asyncio.sleep(3.0)
        now = await pg.evaluate("() => HANABI.fx.count")
        check(now <= max(base * 1.5, base + 600), f"{tag} 3 秒後に火花の数が元に戻る（{now}、ふだんの最大 {base}）")
        check(await pg.evaluate("() => HANABI.__toasts") == 1, f"{tag} 実績の知らせが 1 回出た")

    # 2) 2 回目のハート（撮影。ファイル名は狙った時刻、実際に撮り始めた時刻は記録に出す）
    await draw(pg, heart_pts(VW / 2, VH / 2, m * 0.45))
    try:
        await pg.wait_for_function("() => !!HANABI.S.hd", timeout=8000)
        shot = {}
        for t in (0.5, 1.0, 1.6, 2.0, 2.5, 3.3):
            await pg.wait_for_function(f"() => !HANABI.S.hd || HANABI.S.hd.t >= {t}", timeout=8000)
            tt = await hd_t(pg)
            if tt is None:
                break
            shot[t] = round(tt, 2); await pg.screenshot(path=f"{OUT}/{VW}_{t}.png")
        print(f"     {tag} 撮影（狙った時刻: 撮り始めた時刻） {shot}", flush=True)
        await pg.wait_for_function("() => !HANABI.S.hd", timeout=8000)
    except Exception:
        pass
    await asyncio.sleep(1.5)
    st = await pg.evaluate("() => ({ duck: HANABI.DB.meta.duck, toasts: HANABI.__toasts })")
    check(st["duck"] == 2 and st["toasts"] == 1, f"{tag} 2 回目も見られ、実績の知らせは出ない {st}")

    # 3) 演出の途中で始める → 題名へ戻る
    await draw(pg, heart_pts(VW / 2, VH / 2, m * 0.5))
    try:
        await pg.wait_for_function("() => HANABI.S.hd && HANABI.S.hd.t >= 1.0", timeout=8000)
        bb = await pg.evaluate("() => { const r = document.getElementById('playBtn').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }")
        await pg.mouse.click(*bb)   # 見えないボタンは押せない（演出の間は始まらない）
        await asyncio.sleep(0.3)
        check(await pg.evaluate("() => HANABI.S.mode") == "title", f"{tag} 演出の間に PLAY の場所を押しても始まらない")
        await pg.evaluate("() => document.getElementById('playBtn').click()")   # ほかの道（遊び場の合図など）で題名を離れた時の代わり
        await pg.wait_for_function("() => HANABI.S.mode !== 'title'", timeout=8000)
        await asyncio.sleep(0.8)
        await pg.evaluate("() => document.getElementById('pzQuit').click()")
        await pg.wait_for_function("() => HANABI.S.mode === 'title'", timeout=8000)
        await asyncio.sleep(0.5)
        st = await pg.evaluate("() => ({ hd: !!HANABI.S.hd, tdGo: HANABI.S.tdGo })")
        await draw(pg, [(VW * 0.3 + i * 4, VH * 0.15) for i in range(30)])
        drew = await pg.evaluate("() => !!HANABI.S.td")
        check(not st["hd"] and st["tdGo"] == 0 and drew, f"{tag} 途中で始めて戻っても、演出は消え、また線が引ける {st} 線 {drew}")
    except Exception as e:
        check(False, f"{tag} 途中で始めて戻る: {str(e)[:160]}")
    await asyncio.sleep(3.0)

    # 4) 小さなハート・丸ではアヒルが開かない（空の図鑑で、丸はネコの組が開く。ここではハートの組でないことだけを見る: hanabi-sky-check.py）
    for name, pts in (("小さなハート", heart_pts(VW * 0.3, VH * 0.2, m * 0.12)), ("丸", circle_pts(VW / 2, VH * 0.75, m * 0.2))):
        await pg.wait_for_function("() => !HANABI.S.td && !HANABI.S.tdGo", timeout=8000)
        await draw(pg, pts)
        seen = False
        for _ in range(30):
            if await pg.evaluate("() => !!HANABI.S.hd && (!HANABI.S.hd.pair || HANABI.S.hd.pair.id === 'heart')"):
                seen = True; break
            await asyncio.sleep(0.1)
        check(not seen, f"{tag} {name}ではアヒルが開かない")
        await asyncio.sleep(1.5)

    # 5) 端にハート（縦長のみ）: アヒルが画面に収まるか、撮影を目で見る
    if VW < VH:
        await pg.wait_for_function("() => !HANABI.S.td && !HANABI.S.tdGo", timeout=8000)
        await draw(pg, heart_pts(VW * 0.25, VH * 0.82, m * 0.4))
        try:
            await pg.wait_for_function("() => HANABI.S.hd && HANABI.S.hd.t >= 1.6", timeout=8000)
            sh = await pg.evaluate(SHAPE_JS)
            await pg.screenshot(path=f"{OUT}/{VW}_corner_1.6.png")
            check(sky_ok(sh), f"{tag} 町の上の隅に描いたハートも、町の屋根より上の空に収まる {sh}")
            await pg.wait_for_function("() => !HANABI.S.hd", timeout=8000)
            check(True, f"{tag} 端のハート（撮影 {VW}_corner_1.6.png）")
        except Exception as e:
            check(False, f"{tag} 端のハート: {str(e)[:120]}")

    # 6) 星は今までどおり落書き帳
    await pg.wait_for_function("() => !HANABI.S.td && !HANABI.S.tdGo", timeout=8000)
    await draw(pg, star_pts(VW / 2, VH * 0.7, m * 0.22))
    try:
        await pg.wait_for_function("() => HANABI.S.mode === 'raku'", timeout=8000); ok = True
    except Exception:
        ok = False
    check(ok and not await pg.evaluate("() => !!HANABI.S.hd"), f"{tag} 星は今までどおり落書き帳が開く")

    check(not errs, f"{tag} エラーなし {errs[:3]}")
    await ctx.close()


async def main():
    srv = subprocess.Popen([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "hanabi-serve.py"), str(PORT), SITE], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    await asyncio.sleep(1.5)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(headless=False, channel="chrome", args=["--window-position=-2600,0", "--autoplay-policy=no-user-gesture-required"])
            for vw, vh in ((1280, 720), (390, 844)):
                await one(b, vw, vh)
            await b.close()
    finally:
        srv.terminate()
    print(f"FAIL {len(fails)}" if fails else "ALL PASS")
    sys.exit(1 if fails else 0)


asyncio.run(main())
