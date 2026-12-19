# -*- coding: utf-8 -*-
"""題名の空の図鑑「横から見ると」を本物のブラウザで確かめる（マウスでなぞる）。hanabi-duck-check.py と同じ作り。
   1280x720 と 390x844 で: 採った組ごとに 演出が開く・題名の字が消える・空の外枠が屋根より上・見つけた記録・支度金 +4・sky_find 1 回、
   同じ形の 2 回目（開くが増えない）、ハートの初めて（title_heart 1 回）、前の版の保存（meta.duck だけ）、星は落書き帳、小さな形・でたらめな線 12 本は開かない、
   途中で始める→戻る、知らせは星が消えてから、火が線を走る途中で帳面を開いても導火線の音が残らない。
   python _dev/hanabi-sky-check.py <配信フォルダ> <index までの道> <出力>"""
import asyncio, json, math, os, subprocess, sys
from playwright.async_api import async_playwright

SITE, PATH, OUT = sys.argv[1:4]
PORT = 8798
os.makedirs(OUT, exist_ok=True)
fails = []


def check(ok, msg):
    print(("ok   " if ok else "FAIL ") + msg, flush=True)
    if not ok:
        fails.append(msg)


def star_pts(cx, cy, r, n=12, s=3):
    v = [(cx + r * math.cos(-math.pi / 2 + i * 2 * math.pi / 5), cy + r * math.sin(-math.pi / 2 + i * 2 * math.pi / 5)) for i in range(5)]
    out = []
    for i in range(5):
        a, b = v[(s + i * 2) % 5], v[(s + (i + 1) * 2) % 5]
        out += [(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) for k in range(n)]
    return out + [v[s]]


def scribbles(cx, cy, r):
    """どの組も開かないはずの線 12 本（名前, 点）"""
    P = lambda f, n=80: [f(i / n) for i in range(n + 1)]
    C = lambda x, y: (cx + r * x, cy + r * y)
    poly = lambda vs: [C(a[0] + (b[0] - a[0]) * k / 10, a[1] + (b[1] - a[1]) * k / 10) for a, b in zip(vs, vs[1:]) for k in range(10)] + [C(*vs[-1])]
    return [
        ("途中でやめた丸（半分）", P(lambda u: C(math.cos(math.pi * u), math.sin(math.pi * u)))),
        ("途中でやめた丸（3/4）", P(lambda u: C(math.cos(1.5 * math.pi * u), math.sin(1.5 * math.pi * u)))),
        ("ぐるぐる（渦）", P(lambda u: C(u * math.cos(18 * u), u * math.sin(18 * u)), 120)),
        ("丸を 2 周", P(lambda u: C(math.cos(4 * math.pi * u), math.sin(4 * math.pi * u)), 140)),
        ("ジグザグ", poly([(-1, 0.4), (-0.5, -0.4), (0, 0.4), (0.5, -0.4), (1, 0.4)])),
        ("波線", P(lambda u: C(-1 + 2 * u, 0.3 * math.sin(6 * math.pi * u)))),
        ("まっすぐな線", P(lambda u: C(-1 + 2 * u, 0.1 * u))),
        ("L の字", poly([(-0.8, -0.8), (-0.8, 0.8), (0.8, 0.8)])),
        ("8 の字", P(lambda u: C(math.sin(2 * math.pi * u), 0.5 * math.sin(4 * math.pi * u)), 100)),
        ("四角", poly([(-0.8, -0.8), (0.8, -0.8), (0.8, 0.8), (-0.8, 0.8), (-0.8, -0.8)])),
        ("三角", poly([(0, -0.9), (0.85, 0.6), (-0.85, 0.6), (0, -0.9)])),
        ("五角", poly([(math.cos(-math.pi / 2 + i * 2 * math.pi / 5) * 0.9, math.sin(-math.pi / 2 + i * 2 * math.pi / 5) * 0.9) for i in range(6)])),
    ]


async def on_sky(pg, pts):
    """描き始めを、空（canvas#c）の上の点にずらす（閉じた形は輪を回すだけ。開いた線はそのまま）"""
    ids = await pg.evaluate("(ps) => ps.map(([x, y]) => (document.elementFromPoint(x, y) || {}).id)", [list(p) for p in pts])
    return ids


async def draw(pg, pts, dt=0.0, closed=False):
    pts = list(pts)
    if closed:
        ids = await on_sky(pg, pts[:-1])
        k = next((i for i, x in enumerate(ids) if x == "c"), None)
        if k is None:
            raise RuntimeError("空の上に描き始められる点がない")
        ring = pts[:-1]; pts = ring[k:] + ring[:k] + [ring[k]]
    at = await pg.evaluate(f"() => (document.elementFromPoint({pts[0][0]}, {pts[0][1]}) || {{}}).id")
    if at != "c":
        raise RuntimeError(f"描き始め {pts[0][0]:.0f},{pts[0][1]:.0f} が空でない（{at!r}）")
    await pg.mouse.move(*pts[0]); await pg.mouse.down()
    for p in pts[1:]:
        await pg.mouse.move(*p); await asyncio.sleep(dt)
    await pg.mouse.up()


async def shape_pts(pg, sid, cx, cy, h):
    """frontTpl(id)（中心 0・高さ 1・y 下）を、画面の (cx, cy) に高さ h で置く。点を増やしてなめらかに"""
    T = await pg.evaluate("async (id) => (await import(new URL('raku.js', location.href).href)).frontTpl(id)", sid)
    out = []
    for i in range(len(T)):
        a, b = T[i], T[(i + 1) % len(T)]
        for k in range(3):
            u = k / 3; out.append((cx + (a[0] + (b[0] - a[0]) * u) * h, cy + (a[1] + (b[1] - a[1]) * u) * h))
    return out + [out[0]]


SHAPE_JS = """async () => { const D = await import(new URL('duck.js', location.href).href), h = HANABI.S.hd; if (!h || !h.pair) return null;
  const sag = D.duckSag(D.HD.open + D.HD.hold + D.HD.orb + D.HD.duck); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let a = 0; a <= 90; a++) for (const [x, y] of D.projXY(h.pair.P, h.pair.hpx, a)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const land = innerWidth >= innerHeight, Wd = land ? Math.round((720 * innerWidth) / innerHeight) : 720, Hd = land ? 720 : Math.round((720 * innerHeight) / innerWidth);
  const b = HANABI.R.band; return { left: h.ox + x0 * h.u, right: h.ox + x1 * h.u, top: h.oy + y0 * h.u, bottom: h.oy + (y1 + sag) * h.u, roof: (b.rect[1] + 0.3 * b.rect[3]) * Hd, W: Wd }; }"""


def sky_ok(sh):
    return sh and sh["left"] >= 0.04 * sh["W"] - 1 and sh["right"] <= 0.96 * sh["W"] + 1 and sh["top"] >= 0 and sh["bottom"] <= sh["roof"] + 1


HOOK = """() => { HANABI.__ev = []; const pe = HANABI.PF.ev.bind(HANABI.PF); HANABI.PF.ev = (n, d) => { HANABI.__ev.push([n, JSON.parse(JSON.stringify(d || {}))]); return pe(n, d); };
  HANABI.__toast = []; new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.classList?.contains('pop') || n.classList?.contains('achtoast')) HANABI.__toast.push({ text: n.textContent, hd: HANABI.S.hd ? +HANABI.S.hd.t.toFixed(2) : null }); }))).observe(document.body, { childList: true }); }"""
EVN = "(name) => HANABI.__ev.filter((e) => e[0] === name)"
PURSE = "() => HANABI.rakuRec().purse || 0"


async def ready(pg):
    await pg.wait_for_function("() => window.HANABI && HANABI.S.booted && HANABI.S.mode === 'title'", timeout=20000)


async def idle(pg):
    await pg.wait_for_function("() => !HANABI.S.td && !HANABI.S.tdGo && !HANABI.S.hd", timeout=12000)


async def opened(pg, secs=3.0):
    for _ in range(int(secs / 0.1)):
        st = await pg.evaluate("() => ({ hd: HANABI.S.hd ? HANABI.S.hd.pair.id : null, mode: HANABI.S.mode })")
        if st["hd"] or st["mode"] != "title":
            return st
        await asyncio.sleep(0.1)
    return {"hd": None, "mode": "title"}


async def play_through(pg):
    """演出の終わりまで 0.08 秒ごとに見る。題名の濃さと、空の外枠を返す"""
    sh = await pg.evaluate(SHAPE_JS)
    smp = []
    while True:
        st = await pg.evaluate("() => HANABI.S.hd ? { t: HANABI.S.hd.t, op: +getComputedStyle(document.getElementById('title')).opacity } : null")
        if st is None:
            break
        smp.append(st); await asyncio.sleep(0.08)
    return sh, smp


async def one(b, VW, VH):
    tag = f"{VW}x{VH}"
    ctx = await b.new_context(viewport={"width": VW, "height": VH}, locale="en-US")
    await ctx.route("**/sdk.crazygames.com/**", lambda r: r.abort())
    pg = await ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append("pageerror " + str(e)[:300]))
    pg.on("console", lambda m: errs.append("console.error " + m.text[:300]) if m.type == "error" else None)
    url = f"http://127.0.0.1:{PORT}/{PATH}?title=1&noentry=1"
    await pg.goto(url, wait_until="load"); await ready(pg)
    await pg.evaluate(HOOK)
    m = min(VW, VH)
    ids = await pg.evaluate("() => HANABI.SKY.map((p) => p.id)")
    check(len(ids) >= 3, f"{tag} 組が 3 つ以上ある {ids}")

    # 1) 採った組ごとに、初めて → 2 回目
    for n, sid in enumerate(ids, 1):
        await idle(pg)
        p0 = await pg.evaluate(PURSE); duck0 = await pg.evaluate("() => HANABI.DB.meta.duck || 0")
        await draw(pg, await shape_pts(pg, sid, VW / 2, VH * 0.42, m * 0.3), closed=True)
        st = await opened(pg)
        check(st["hd"] == sid, f"{tag} {sid}: 描くと、その組の演出が開く {st}")
        if st["hd"] != sid:
            continue
        sh, smp = await play_through(pg)
        late = [x for x in smp if x["t"] >= 1.0]
        check(late and all(x["op"] < 0.05 for x in late), f"{tag} {sid}: 演出の間は題名の字が消えている（最大 {max([x['op'] for x in late] or [-1])}）")
        check(sky_ok(sh), f"{tag} {sid}: 回る途中も垂れる分も、町の屋根より上の空に収まる {sh}")
        await asyncio.sleep(0.3)
        r = await pg.evaluate(f"() => ({{ found: HANABI.skyRec().found[{json.dumps(sid)}], purse: ({PURSE})(), duck: HANABI.DB.meta.duck || 0, saved: JSON.parse(localStorage.getItem('hanabi2') || '{{}}').meta?.sky?.found?.[{json.dumps(sid)}] }})")
        ev = await pg.evaluate(EVN, "sky_find")
        check(r["found"] == 1 and r["saved"] == 1, f"{tag} {sid}: 星が消えたあと、見つけた記録が付き保存される {r}")
        check(r["purse"] == p0 + 4, f"{tag} {sid}: 支度金 +4（{p0} → {r['purse']}）")
        mine = [e for e in ev if e[1].get("id") == sid]
        check(len(mine) == 1 and mine[0][1].get("n") == n, f"{tag} {sid}: sky_find が 1 回・n は見つけた数 {n} {mine}")
        if sid == "heart":
            th = await pg.evaluate(EVN, "title_heart")
            check(len(th) == 1 and r["duck"] == duck0 + 1, f"{tag} ハートの初めて: title_heart 1 回・meta.duck +1 {th} duck {duck0}→{r['duck']}")
        # 2 回目
        await idle(pg)
        await draw(pg, await shape_pts(pg, sid, VW / 2, VH * 0.42, m * 0.3), closed=True)
        st = await opened(pg)
        check(st["hd"] == sid, f"{tag} {sid}: 2 回目も開く {st}")
        await play_through(pg); await asyncio.sleep(0.3)
        r2 = await pg.evaluate(f"() => ({{ purse: ({PURSE})(), duck: HANABI.DB.meta.duck || 0 }})")
        ev2 = [e for e in await pg.evaluate(EVN, "sky_find") if e[1].get("id") == sid]
        check(r2["purse"] == r["purse"] and len(ev2) == 1, f"{tag} {sid}: 2 回目は支度金も sky_find も増えない {r2} sky_find {len(ev2)}")
        if sid == "heart":
            th = await pg.evaluate(EVN, "title_heart")
            check(len(th) == 1 and r2["duck"] == r["duck"] + 1, f"{tag} ハートの 2 回目: title_heart は増えず・meta.duck は増える {len(th)} duck {r['duck']}→{r2['duck']}")

    # 1b) 全部そろった: 記録・線の見た目・実績。設定の「線」は 金 → 星空 → 金（落書き帳がまだなので虹は出ない）
    st = await pg.evaluate("() => ({ all: HANABI.skyRec().all, skin: HANABI.DB.meta.skin, ach: !!(HANABI.DB.meta.ach || {}).skyall })")
    check(st == {"all": 1, "skin": "sora", "ach": True}, f"{tag} 全部の組を見つけると、そろった記録・星空の線・実績 skyall {st}")
    await idle(pg)
    await pg.evaluate("() => HANABI.openSettings('title')")
    LAB = "() => { const e = document.getElementById('pzSkin'); return e.classList.contains('hidden') ? null : e.textContent; }"
    labs = [await pg.evaluate(LAB)]
    for _ in range(3):
        await pg.evaluate("() => document.getElementById('pzSkin').click()"); labs.append(await pg.evaluate(LAB))
    check(labs == ["Line: Starry", "Line: Gold", "Line: Starry", "Line: Gold"], f"{tag} 設定の線は 星空 → 金 → 星空 → 金（虹は出ない） {labs}")
    await pg.evaluate("() => document.getElementById('pzSkin').click()")   # 星空に戻す（あとで星空の線を撮る）
    await pg.evaluate("() => document.getElementById('pzResume').click()")
    await ready(pg)

    # 2) 知らせは星が消えたあと
    ts = await pg.evaluate("() => HANABI.__toast")
    during = [x for x in ts if x["hd"] is not None]
    gifts = [x for x in ts if "Coins +4" in x["text"] or "支度金 +4" in x["text"]]
    check(not during, f"{tag} 演出の間に知らせが出ない {during[:3]}")
    check(len(gifts) == len(ids), f"{tag} 支度金 +4 の知らせは、見つけた組の数だけ（{len(gifts)} / {len(ids)}） {[x['text'] for x in ts][:6]}")

    # 3) 星は落書き帳・小さな形とでたらめな線は開かない
    await idle(pg)
    for sid in ids:
        await draw(pg, await shape_pts(pg, sid, VW * 0.5, VH * 0.3, m * 0.15), closed=True)
        st = await opened(pg, 2.5)
        check(st["hd"] is None and st["mode"] == "title", f"{tag} 小さな {sid}（短辺の 15%）では何も開かない {st}")
        await idle(pg)
    adopted = {"三角": "tri", "四角": "square", "五角": "pentagon"}   # 採った組と同じ形は「開かない側」から外す（三角は 12/19 にヒツジの組として採った。開くことは 1) で確かめる）
    for i, (name, _) in enumerate(scribbles(VW / 2, VH * 0.4, m * 0.18)):
        if adopted.get(name) in ids:
            continue
        # 開いた線は描き始めをずらせないので、描き始めが空（ボタンでない）になる高さを選ぶ
        for cy in (0.4, 0.25, 0.62, 0.15):
            pts = scribbles(VW / 2, VH * cy, m * 0.18)[i][1]
            if (await on_sky(pg, pts[:1]))[0] == "c":
                break
        try:
            await draw(pg, pts, closed=name in ("四角", "三角", "五角"))
        except RuntimeError as e:
            check(False, f"{tag} {name}: {e}"); continue
        st = await opened(pg, 2.5)
        check(st["hd"] is None and st["mode"] == "title", f"{tag} {name}では開かない {st}")
        await idle(pg)

    # 4) 演出の途中で始める → 題名へ戻る
    try:
        await draw(pg, await shape_pts(pg, ids[1], VW / 2, VH * 0.42, m * 0.3), closed=True)
        await pg.wait_for_function("() => HANABI.S.hd && HANABI.S.hd.t >= 1.0", timeout=8000)
        await pg.evaluate("() => document.getElementById('playBtn').click()")
        await pg.wait_for_function("() => HANABI.S.mode !== 'title'", timeout=8000)
        mid = await pg.evaluate("() => ({ hd: HANABI.S.hd, hdOn: document.body.classList.contains('hdOn') })")
        # 星空の線で、夜を少し遊んで撮る（引いている途中＝これから燃える線）
        await pg.wait_for_function("() => HANABI.S.mode === 'play'", timeout=10000)
        await asyncio.sleep(1.4)
        sh = await pg.evaluate("() => { const s = HANABI.S.st, X = innerWidth / HANABI.W, Y = innerHeight / HANABI.H; return s.shells.filter((x) => x.rise <= 0).map((x) => ({ x: x.x * X, y: x.y * Y })); }")
        sh.sort(key=lambda a: a["x"])
        skin = await pg.evaluate("() => HANABI.DB.meta.skin")
        await pg.mouse.move(sh[0]["x"], sh[0]["y"]); await pg.mouse.down()
        for a, c in zip(sh, sh[1:6]):
            for k in range(1, 11):
                await pg.mouse.move(a["x"] + (c["x"] - a["x"]) * k / 10, a["y"] + (c["y"] - a["y"]) * k / 10); await asyncio.sleep(0.012)
        await pg.screenshot(path=f"{OUT}/line_sora{'' if VW > VH else '_' + str(VW)}.png")
        await pg.mouse.up()
        check(skin == "sora", f"{tag} 星空の線で遊んで撮った（line_sora{'' if VW > VH else '_' + str(VW)}.png・線 {skin}）")
        await asyncio.sleep(0.8)
        await pg.evaluate("() => document.getElementById('pzQuit').click()")
        await pg.wait_for_function("() => HANABI.S.mode === 'title'", timeout=8000)
        await asyncio.sleep(0.5)
        await draw(pg, [(VW * 0.3 + i * 4, VH * 0.15) for i in range(30)])
        drew = await pg.evaluate("() => !!HANABI.S.td")
        check(mid["hd"] is None and not mid["hdOn"] and drew, f"{tag} 途中で始めると S.hd は消え hdOn が外れ、戻ると線が引ける {mid} 線 {drew}")
    except Exception as e:
        check(False, f"{tag} 途中で始めて戻る: {str(e)[:160]}")
    await asyncio.sleep(2.0)

    # 5) 星は今までどおり落書き帳
    await idle(pg)
    await draw(pg, star_pts(VW / 2, VH * 0.7, m * 0.22))
    try:
        await pg.wait_for_function("() => HANABI.S.mode === 'raku'", timeout=8000); ok = True
    except Exception:
        ok = False
    check(ok and not await pg.evaluate("() => !!HANABI.S.hd"), f"{tag} 星は今までどおり落書き帳が開く")
    check(not errs, f"{tag} エラーなし {errs[:3]}")
    await ctx.close()

    # 6) 前の版の保存（meta.duck だけ）→ ハートは見つけた扱い・支度金 +4 は 1 回だけ
    ctx = await b.new_context(viewport={"width": VW, "height": VH}, locale="en-US")
    await ctx.route("**/sdk.crazygames.com/**", lambda r: r.abort())
    pg = await ctx.new_page()
    await pg.goto(url, wait_until="load"); await ready(pg)
    await pg.evaluate("() => localStorage.setItem('hanabi2', JSON.stringify({ meta: { duck: 3 } }))")
    got = []
    for _ in range(3):
        await pg.reload(wait_until="load"); await ready(pg)
        got.append(await pg.evaluate("() => ({ heart: HANABI.skyRec().found.heart, purse: HANABI.rakuRec().purse || 0, n: Object.keys(HANABI.skyRec().found).length })"))
    check(all(g["heart"] == 1 and g["purse"] == 4 and g["n"] == 1 for g in got), f"{tag} 前の版の保存: ハートは見つけた扱い・支度金 +4 は読み直しても 1 回だけ {got}")
    await ctx.close()

    # 7) 帳面の「空の図鑑」
    await book_check(b, VW, VH, url)
    # 8) 祝いの場面（大一番の勝利・完走）に、見つけた形の花火
    await celebrate_check(b, VW, VH, url)
    # 9) 火が線を走っている途中で帳面を開いても、導火線の音が残らない
    await fuse_check(b, VW, VH, url)


BOOK = """() => { const L = document.getElementById('bookList'), hs = [...L.querySelectorAll('.bookhead')].map((e) => e.textContent.trim());
  const it = [...L.querySelectorAll('.bookitem.sky')].map((e) => ({ text: e.textContent, btn: e.tagName === 'BUTTON' && /Watch again/.test(e.textContent), q: e.textContent.includes('？') }));
  const over = [...L.querySelectorAll('.bookitem, .bookhead')].filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5).map((e) => e.textContent.slice(0, 20));
  return { head: hs.find((h) => h.startsWith('Sky Book')) || null, it, over, ev: HANABI.__ev.filter((e) => e[0] === 'sky_book').length }; }"""


WATCH = "() => { const e = [...document.querySelectorAll('#bookList .bookitem.sky')].find((x) => /Watch again/.test(x.textContent)); if (e) e.click(); return !!e; }"


async def book_page(b, VW, VH, url, meta, ua=None):
    ctx = await b.new_context(viewport={"width": VW, "height": VH}, locale="en-US", **({"user_agent": ua} if ua else {}))
    await ctx.route("**/sdk.crazygames.com/**", lambda r: r.abort())
    pg = await ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append("pageerror " + str(e)[:300]))
    await pg.goto(url, wait_until="load"); await ready(pg)
    base = {"xp": 0, "wins": 0, "best": 0, "runs": 0, "taught": {"td": 1}, "seen": {}}
    await pg.evaluate("(m) => localStorage.setItem('hanabi2', JSON.stringify({ meta: m }))", {**base, **meta})
    await pg.reload(wait_until="load"); await ready(pg)
    await pg.evaluate(HOOK)
    return ctx, pg, errs


async def book_check(b, VW, VH, url):
    tag = f"{VW}x{VH}"
    n_all = None
    # 何も見つけていない・夜を越えていない → 節が無い
    ctx, pg, errs = await book_page(b, VW, VH, url, {})
    n_all = await pg.evaluate("() => HANABI.SKY.length")
    await pg.evaluate("() => HANABI.openBook()"); await asyncio.sleep(0.3)
    bk = await pg.evaluate(BOOK)
    check(bk["head"] is None and not bk["it"] and bk["ev"] == 0, f"{tag} 図鑑: 何も見つけていない・夜を越えていない保存では「空の図鑑」が無い {bk['head']} 項 {len(bk['it'])} sky_book {bk['ev']}")
    await ctx.close()
    # 夜を 1 つ越えた → 出る・全部「？」・sky_book は開くたびに 1 回
    ctx, pg, errs = await book_page(b, VW, VH, url, {"best": 1})
    await pg.evaluate("() => HANABI.openBook()"); await asyncio.sleep(0.3)
    bk = await pg.evaluate(BOOK)
    check(bk["head"] == f"Sky Book 0 / {n_all}" and len(bk["it"]) == n_all and all(x["q"] and not x["btn"] for x in bk["it"]), f"{tag} 図鑑: best 1 で出て、枠は全部「？」 {bk['head']} {[x['text'] for x in bk['it']]}")
    check(bk["ev"] == 1, f"{tag} 図鑑: sky_book が 1 回 {bk['ev']}")
    await pg.evaluate("() => document.getElementById('bkBack').click()"); await asyncio.sleep(0.2)
    await pg.evaluate("() => HANABI.openBook()"); await asyncio.sleep(0.2)
    check((await pg.evaluate(BOOK))["ev"] == 2, f"{tag} 図鑑: 開き直すと sky_book がもう 1 回")
    check(not errs, f"{tag} 図鑑（best 1）: エラーなし {errs[:3]}")
    await ctx.close()
    # 1 組見つけた → 1 / N・絵と「もう一度見る」。押す → 題名で演出（記録・支度金・計測は増えない）
    ctx, pg, errs = await book_page(b, VW, VH, url, {"best": 1, "sky": {"found": {"circle": 1}}})
    await pg.evaluate("() => HANABI.openBook()"); await asyncio.sleep(0.3)
    await pg.evaluate("() => { const h = [...document.querySelectorAll('#bookList .bookhead')].find((e) => e.textContent.trim().startsWith('Sky Book')); if (h) h.scrollIntoView({ block: 'start' }); }")
    await asyncio.sleep(0.3)
    await pg.screenshot(path=f"{OUT}/book_{VW}.png")
    bk = await pg.evaluate(BOOK)
    btn = [x for x in bk["it"] if x["btn"]]
    check(bk["head"] == f"Sky Book 1 / {n_all}" and len(btn) == 1 and "Cat" in btn[0]["text"] and sum(x["q"] for x in bk["it"]) == n_all - 1, f"{tag} 図鑑: 1 組見つけた保存で 1 / {n_all}・その枠に名前と Watch again {bk['head']} {[x['text'] for x in bk['it']]}")
    check(not bk["over"], f"{tag} 図鑑: 枠が画面の横にはみ出さない（book_{VW}.png） {bk['over'][:3]}")
    p0 = await pg.evaluate(PURSE)
    await pg.evaluate(WATCH)
    st = await opened(pg)
    vis = await pg.evaluate("() => ({ title: !document.getElementById('title').classList.contains('hidden'), book: !document.getElementById('book').classList.contains('hidden'), mode: HANABI.S.mode })")
    check(st["hd"] == "circle" and vis == {"title": True, "book": False, "mode": "title"}, f"{tag} 図鑑: Watch again で題名へ戻り、その組の演出が始まる {st} {vis}")
    if st["hd"] == "circle":
        sh, _ = await play_through(pg); await asyncio.sleep(0.3)
        r = await pg.evaluate(f"() => ({{ purse: ({PURSE})(), n: Object.keys(HANABI.skyRec().found).length }})")
        ev = await pg.evaluate(EVN, "sky_find")
        check(sky_ok(sh), f"{tag} 図鑑: 見直しの演出も屋根より上の空に収まる {sh}")
        check(r["purse"] == p0 and r["n"] == 1 and not ev, f"{tag} 図鑑: 見直しでは支度金も記録も sky_find も増えない {r} sky_find {len(ev)}")
    # もう一度 → 途中で「あそぶ」 → 演出が止まる
    await idle(pg)
    await pg.evaluate("() => HANABI.openBook()"); await asyncio.sleep(0.2)
    await pg.evaluate(WATCH)
    try:
        await pg.wait_for_function("() => HANABI.S.hd && HANABI.S.hd.t >= 1.0", timeout=8000)
        await pg.evaluate("() => document.getElementById('playBtn').click()")
        await pg.wait_for_function("() => HANABI.S.mode !== 'title'", timeout=8000)
        mid = await pg.evaluate("() => ({ hd: HANABI.S.hd, hdOn: document.body.classList.contains('hdOn') })")
        check(mid["hd"] is None and not mid["hdOn"], f"{tag} 図鑑: 見直しの途中で始めると演出が止まる {mid}")
    except Exception as e:
        check(False, f"{tag} 図鑑: 見直しの途中で始める: {str(e)[:160]}")
    check(not errs, f"{tag} 図鑑（1 組）: エラーなし {errs[:3]}")
    await ctx.close()


# 祝いの S.seq のうち、形の花火（sky の札つき）を包んで、撃った組と足した火花の数を残す
WRAP = """() => { HANABI.__shots ||= []; const q = HANABI.S.seq.filter((e) => e.sky); q.forEach((e) => { const f0 = e.f; e.f = () => { const n = f0(); HANABI.__shots.push({ id: e.sky, n }); return n; }; }); return q.map((e) => e.sky); }"""
MAXCNT = """() => { HANABI.__max = 0; HANABI.__mon = 1; const lp = () => { HANABI.__max = Math.max(HANABI.__max, HANABI.fx.count); if (HANABI.__mon) requestAnimationFrame(lp); }; lp(); }"""
ANDROID = "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36"
ALL3 = {"best": 1, "sky": {"found": {"heart": 1, "circle": 1, "drop": 1}}}


async def celebrate_check(b, VW, VH, url):
    tag = f"{VW}x{VH}"
    # ふつうの端末: 1 回 130 個まで・完走で見つけた組の数だけ・負けでは 0
    ctx, pg, errs = await book_page(b, VW, VH, url, ALL3)
    try:
        r = await pg.evaluate("() => HANABI.SKY.map((p) => ({ id: p.id, n: HANABI.skyShell(p, HANABI.W / 2, HANABI.H / 3, 160), stars: p.P.length }))")
        check(all(0 < x["n"] <= 130 for x in r), f"{tag} 祝い: skyShell は 1 回 130 個まで {[(x['id'], x['n']) for x in r]}")
        await asyncio.sleep(2.5)
        q0 = await pg.evaluate("() => { HANABI.beginRun({ seed: 5 }); HANABI.runOver(false); return HANABI.S.seq.filter((e) => e.sky).length; }")
        check(q0 == 0, f"{tag} 祝い: runOver(false) では形の花火 0 発 {q0}")
        await pg.evaluate("() => document.getElementById('ovTitleBtn').click()"); await ready(pg); await asyncio.sleep(0.5)
        await pg.evaluate("() => { HANABI.beginRun({ seed: 5 }); HANABI.S.run.nightsCleared = 24; HANABI.S.run.won = true; HANABI.runOver(true); }")
        ids = await pg.evaluate(WRAP)
        name = "won_shapes.png" if VW > VH else f"won_shapes_{VW}.png"
        await asyncio.sleep(1.9); await pg.screenshot(path=f"{OUT}/{name.replace('.png', '_early.png')}")   # 1・2 発目が開いている所も
        await asyncio.sleep(1.1); await pg.screenshot(path=f"{OUT}/{name}")
        shots = await pg.evaluate("() => HANABI.__shots")
        check(sorted(ids) == sorted(ALL3["sky"]["found"]) and len(shots) == len(ids) and all(s["n"] > 0 for s in shots), f"{tag} 祝い: runOver(true) で見つけた組の数だけ形の花火（{name}） 積んだ {ids} 撃った {shots}")
    except Exception as e:
        check(False, f"{tag} 祝い（ふつう）: {str(e)[:200]}")
    check(not errs, f"{tag} 祝い（ふつう）: エラーなし {errs[:3]}")
    await ctx.close()
    # 低い端末（Android の UA → lowEnd・火花の枠 7,000）: 1 つおき・大一番の 40 発に重ねても 7,000 以下、形の発にも火花が入る
    ctx, pg, errs = await book_page(b, VW, VH, url, ALL3, ua=ANDROID)
    try:
        r = await pg.evaluate("() => HANABI.SKY.map((p) => ({ id: p.id, n: HANABI.skyShell(p, HANABI.W / 2, HANABI.H / 3, 160), stars: p.P.length }))")
        check(all(0 < x["n"] <= min(130, (x["stars"] + 1) // 2) for x in r), f"{tag} 祝い（lowEnd）: 星 1 つおき・130 個まで {[(x['id'], x['n'], x['stars']) for x in r]}")
        await asyncio.sleep(2.5)
        await pg.evaluate(MAXCNT)
        n40 = await pg.evaluate("() => { const n0 = HANABI.S.seq.length; HANABI.bossWin({ world: 1, night: 4 }); return HANABI.S.seq.length - n0; }")
        ids = await pg.evaluate(WRAP)
        await asyncio.sleep(3.5)
        await pg.evaluate("() => { HANABI.__mon = 0; }")
        mx, shots = await pg.evaluate("() => [HANABI.__max, HANABI.__shots]")
        check(n40 == 40 and sorted(ids) == sorted(ALL3["sky"]["found"]), f"{tag} 祝い: 大一番の 40 発のうち見つけた組の数だけが形の花火（増やさない） 発 {n40} 形 {ids}")
        exp = {x["id"]: x["n"] for x in r}
        check(len(shots) == len(ids) and all(s["n"] >= 0.9 * exp[s["id"]] for s in shots), f"{tag} 祝い（lowEnd）: 大一番の形の発にも火花が 9 割以上入る（枠が埋まって形が欠けない） {shots} 空の時 {exp}")
        check(0 < mx <= 7000, f"{tag} 祝い（lowEnd）: 大一番の 40 発に重ねても火花は最大 {mx}（7,000 以下）")
    except Exception as e:
        check(False, f"{tag} 祝い（lowEnd）: {str(e)[:200]}")
    check(not errs, f"{tag} 祝い（lowEnd）: エラーなし {errs[:3]}")
    await ctx.close()


# audio.fuse の呼び出しを全部残す（最後の値が今の導火線の音の大きさ）
FUSE_HOOK = """() => { HANABI.__fz = []; const f = HANABI.audio.fuse.bind(HANABI.audio); HANABI.audio.fuse = (l, h) => { HANABI.__fz.push(l); return f(l, h); }; }"""
FUSE_LAST = "() => ({ mode: HANABI.S.mode, td: !!HANABI.S.td, book: !document.getElementById('book').classList.contains('hidden'), title: !document.getElementById('title').classList.contains('hidden'), last: HANABI.__fz.length ? HANABI.__fz[HANABI.__fz.length - 1] : null, n: HANABI.__fz.length })"


async def fuse_check(b, VW, VH, url):
    """題名の空にふつうの線（波線）を引いて離し、火が走っている途中で「妖怪図鑑・お守り帳」を開く。
       帳面の間も、題名へ戻ったあとも、最後の audio.fuse の大きさが 0（前の版 0936b859 と同じ）"""
    tag = f"{VW}x{VH}"
    ctx, pg, errs = await book_page(b, VW, VH, url, {})
    try:
        await asyncio.sleep(1.5)
        await pg.evaluate(FUSE_HOOK)
        # 長い波線: 描き始めが空（ボタンでない）になる高さを選ぶ
        for cy in (0.28, 0.2, 0.36, 0.14):
            pts = [(VW * 0.08 + i * VW * 0.84 / 39, VH * cy + min(VW, VH) * 0.08 * math.sin(i / 2.4)) for i in range(40)]
            if (await on_sky(pg, pts[:1]))[0] == "c":
                break
        await draw(pg, pts)
        st = await pg.evaluate("() => { const k = HANABI.S.td; return k ? { flameOn: k.flameOn, run: k.flameS < k.len - 1, sky: k.sky || null, star: k.star } : null; }")
        check(st and st["flameOn"] and st["run"] and not st["sky"] and not st["star"], f"{tag} 導火線: 波線を離すと、ふつうの線で火が走り出す {st}")
        await pg.evaluate("() => { const e = [...document.querySelectorAll('#titleMenu button')].find((x) => /Book/.test(x.textContent)); if (e) e.click(); else HANABI.openBook(); }")
        await asyncio.sleep(2.5)
        r = await pg.evaluate(FUSE_LAST)
        check(r["book"] and not r["td"] and r["last"] == 0, f"{tag} 導火線: 火が走る途中で帳面を開くと、帳面の間は導火線の音が 0 {r}")
        await pg.evaluate("() => document.getElementById('bkBack').click()")
        await asyncio.sleep(2.0)
        r2 = await pg.evaluate(FUSE_LAST)
        check(r2["title"] and r2["mode"] == "title" and r2["last"] == 0, f"{tag} 導火線: 題名へ戻ったあとも導火線の音は 0 {r2}")
    except Exception as e:
        check(False, f"{tag} 導火線: {str(e)[:200]}")
    check(not errs, f"{tag} 導火線: エラーなし {errs[:3]}")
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
