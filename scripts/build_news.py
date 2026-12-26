#!/usr/bin/env python3
"""知らせの台帳 data/news.json と数字 data/news-stats.json から、
トップ index.html の帯「実績（固定）＋このごろ」と、一覧 shirase.html を作る。

    python scripts/build_news.py            # 作る
    python scripts/build_news.py --check    # 検査だけ（書きこまない）

知らせを足すとき:
  1. data/news.json の news の先頭に1件足す（新しい順。リンクのない知らせは出さない）
  2. 数字を取り直すなら python scripts/fetch_news_stats.py --token <鍵>（X は --x で）
  3. このスクリプトを回す → python scripts/build_agent_view.py → python scripts/generate_sitemap.py

帯の決まり:
  - 上の段「実績」は pinned を順番どおりに出す（入れ替わらない）。数字は数え上げ、stamp は赤い判子。
  - 下の段「このごろ」は、実績と同じ先を指す知らせを除き（同じことが2回並ばないように）、
    先頭の1件を絵と大きな数字で、続く3件を1行ずつ出す。先頭に立つ知らせには lead（絵）が要る。
  - {views:ID} は再生回数、{since:ID} は「公開N日で」（公開時刻と数字を取った時刻から出す。暗算しない）、
    {x} は X のフォロワーを百の位で切り下げた数（増えても嘘にならない）。
  - 絵は img（URL かサイト内のパス）・imgShape（tall 3:4／cover 5:8／wide 16:9／photo 4:3）・imgCrop（切り取る範囲を
    左上右下の割合で）を書けば、assets/news/auto/<元と切り方から決まる名前>.webp を作る（もうあれば作らない。
    使われなくなった絵は auto/ の中だけ消す）。実績の X は icon: "x" でロゴを出す。
<!-- BUILD:名前 --> から <!-- /BUILD:名前 --> の間だけを書きかえ、ほかは触らない。
"""
from __future__ import annotations

import hashlib
import html
import io
import json
import math
import re
import sys
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
NEWS = ROOT / "data" / "news.json"
STATS = ROOT / "data" / "news-stats.json"
INDEX = ROOT / "index.html"
PAGE = ROOT / "shirase.html"
THUMBS = ROOT / "assets" / "news" / "auto"   # ここだけ自動で作り、自動で消す（assets/news/ の手置きの絵には触らない）
SHAPES = {"tall": (240, 320), "cover": (160, 256), "wide": (320, 180), "photo": (256, 192)}   # 書き出す大きさ（表示の2倍以上）
CHECK = "--check" in sys.argv
USED: set[str] = set()
ROWS = 3                 # 先頭のあとに1行ずつ出す数
TILT = ["-7deg", "5deg", "-4deg"]   # 判子の傾き（順番に）
JST = timezone(timedelta(hours=9))

INK = ('<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="kgr-ink">'
       '<feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="7"/>'
       '<feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3 2.45"/>'
       '<feComposite in="SourceGraphic" operator="in"/></filter></svg>')
PEN = ('<svg class="kgr-pen" viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true">'
       '<path d="M3 9 C 38 4, 86 12, 128 7 S 182 4, 197 8"/></svg>')


X_ICON = ('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17'
          'l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>')


def esc(s: str) -> str:
    return html.escape(s, quote=True)


def thumb(spec: dict) -> tuple[str, str, int, int]:
    """絵の元を切り取って形に合わせて縮め、assets/news/ に webp で置く。返り値は (パス, 形, 幅, 高さ)。"""
    src, shape, crop = spec["img"], spec.get("imgShape", "wide"), spec.get("imgCrop")
    w, h = SHAPES[shape]
    key = hashlib.sha1(json.dumps([src, crop, shape, w, h]).encode()).hexdigest()[:10]
    out = THUMBS / f"{key}.webp"
    USED.add(out.name)
    if not out.exists():
        assert not CHECK, f"絵がまだない（build_news.py を回す）: {src}"
        from PIL import Image, ImageOps
        if src.startswith("https://"):
            req = urllib.request.Request(src, headers={"User-Agent": "Mozilla/5.0"})
            data = urllib.request.urlopen(req, timeout=30).read()
        else:
            data = (ROOT / src).read_bytes()
        im = Image.open(io.BytesIO(data)).convert("RGB")
        if crop:
            W, H = im.size
            im = im.crop((round(crop[0] * W), round(crop[1] * H), round(crop[2] * W), round(crop[3] * H)))
        im = ImageOps.fit(im, (w, h), Image.LANCZOS)
        THUMBS.mkdir(parents=True, exist_ok=True)
        im.save(out, "WEBP", quality=82, method=6)
        print("  絵を作った:", out.name, "←", src)
    return f"assets/news/auto/{out.name}", shape, w, h


def pic(spec: dict) -> str:
    if spec.get("icon") == "x":
        return f'<span class="kgr-pi icon">{X_ICON}</span>'
    if not spec.get("img"):
        return ""
    path, shape, w, h = thumb(spec)
    return f'<span class="kgr-pi {shape}"><img src="{path}" alt="" width="{w // 4}" height="{h // 4}" decoding="async"></span>'


def load():
    news = json.loads(NEWS.read_text(encoding="utf-8"))
    stats = json.loads(STATS.read_text(encoding="utf-8"))
    return news, stats


class Filler:
    """台帳の {views:ID}・{since:ID}・{x} を数字に置きかえる。"""

    def __init__(self, stats: dict):
        self.yt = stats["youtube"]
        self.fetched = datetime.fromisoformat(stats["fetched"])
        self.x = stats["x_followers"]

    def since(self, vid: str) -> str:
        pub = datetime.fromisoformat(self.yt[vid]["published"].replace("Z", "+00:00"))
        d = self.fetched - pub
        assert d.total_seconds() > 0, vid
        if d >= timedelta(days=1):
            return f"公開{d.days}日で"
        h = math.ceil(d.total_seconds() / 3600)
        return "公開から1日たたずに" if h >= 20 else f"公開から{h}時間たたずに"

    def __call__(self, s: str) -> str:
        s = re.sub(r"\{views:([\w-]{11})\}", lambda m: f"{self.yt[m.group(1)]['views']:,}", s)
        s = re.sub(r"\{since:([\w-]{11})\}", lambda m: self.since(m.group(1)), s)
        s = s.replace("{x}", f"{self.x // 100 * 100:,}")
        assert "{" not in s and "}" not in s, f"置きかえ残り: {s}"
        return s


def href(link: str) -> str:
    """外は新しいタブ、サイト内は相対のまま。サイト内の先が無ければ止める。"""
    if link.startswith("https://"):
        return f'href="{esc(link)}" target="_blank" rel="noopener"'
    assert not link.startswith(("http://", "/")), link
    h = link.split("#")[0].split("?")[0]
    target = ROOT / h / "index.html" if h.endswith("/") else ROOT / h
    assert target.exists(), f"リンク先がない: {link}"
    return f'href="{esc(link)}"'


def md(date: str) -> str:
    _, m, d = date.split("-")
    return f"{int(m)}.{d}"


def ymd(date: str) -> str:
    return date.replace("-", ".")


def num(s: str) -> int:
    assert re.fullmatch(r"[\d,]+", s), s
    return int(s.replace(",", ""))


def pinned_html(pinned: list[dict], fill: Filler, asof: str) -> str:
    cells, k = [], 0
    for i, x in enumerate(pinned):
        if x.get("stamp"):
            val = f'<span class="kgr-stamp" style="--r:{TILT[k % len(TILT)]}">{esc(x["stamp"])}</span>'
            k += 1
        else:
            big = fill(x["big"])
            val = f'<b data-n="{num(big)}">{esc(big)}</b><small>{esc(x["unit"])}</small>'
        if x.get("badge"):   # 横長のバッジ（ベスト20など）は切り抜かず、4枚の下に横いっぱいの1段で出す
            cells.append(f'        <li class="kgr-wide"><a {href(x["link"])} data-start="pin-{i + 1}">'
                         f'<span class="kgr-pb"><img src="{esc(x["badge"])}" alt="{esc(x.get("badgeAlt", ""))}" width="250" height="56" decoding="async"></span>'
                         f'<span class="kgr-pk">{esc(x["kicker"])}</span>'
                         f'<span class="kgr-pv">{val}</span>'
                         f'<span class="kgr-pc">{esc(fill(x["cap"]))}</span>'
                         f'<span class="kgr-pg">{esc(x["go"])} →</span></a></li>')
            continue
        cells.append(f'        <li><a {href(x["link"])} data-start="pin-{i + 1}">'
                     f'<span class="kgr-pk">{esc(x["kicker"])}</span>{pic(x)}'
                     f'<span class="kgr-pv">{val}</span>'
                     f'<span class="kgr-pc">{esc(fill(x["cap"]))}</span>'
                     f'<span class="kgr-pg">{esc(x["go"])} →</span></a></li>')
    return f'''    <!-- 実績：入れ替わらない。数字は取り直したときに変わる -->
    <div class="kgr-pin">
      <div class="kgr-pin-h">
        <h2>実績</h2>
        <p>ひとりとAIで、<br>ここまで。</p>
        <small>数字は {md(asof)} 時点</small>
      </div>
      <ul class="kgr-pins">
{chr(10).join(cells)}
      </ul>
    </div>'''


def band_html(data: dict, fill: Filler, asof: str) -> str:
    news = data["news"]
    pin_links = {x["link"] for x in data["pinned"]}
    flow = [n for n in news if n["link"] not in pin_links]
    lead, rows = flow[0], flow[1:1 + ROWS]
    assert "lead" in lead, f"先頭に立つ知らせに lead（絵）がない: {lead['text']}"
    assert len(rows) == ROWS, "このごろの行が足りない"
    L = lead["lead"]
    if L.get("big"):
        big = fill(L["big"])
        head = (f'<span class="kgr-ti">{esc(L["title"])}</span>'
                f'<span class="kgr-big"><b data-n="{num(big)}">{esc(big)}</b><small>{esc(L["unit"])}</small>{PEN}</span>')
    else:
        head = f'<span class="kgr-ti solo">{esc(fill(L.get("title") or lead["text"]))}</span>'
    sub = f'\n          <span class="kgr-sub">{esc(fill(L["sub"]))}</span>' if L.get("sub") else ""
    img, shape, w, h = thumb(L)
    row_html = "\n".join(
        f'        <li><a {href(r["link"])} data-d="{r["date"]}" data-start="news-{i}">'
        f'<time datetime="{r["date"]}">{md(r["date"])}</time>'
        f'<span class="kgr-t">{esc(fill(r["text"]))}</span>'
        f'<span class="kgr-ar"><span class="lb">{esc(r["linkLabel"])}</span> →</span></a></li>'
        for i, r in enumerate(rows, 2))
    return f'''<section class="kgr" id="shirase" aria-label="実績と、このごろの知らせ">
  {INK}
  <div class="kgr-in">
{pinned_html(data["pinned"], fill, asof)}
    <div class="kgr-head">
      <h2>このごろ</h2>
      <p class="kgr-up"><span>NEWS</span> {md(news[0]["date"])} 更新</p>
      <p class="kgr-go"><a href="shirase.html" data-start="news-all">知らせをぜんぶ →</a></p>
    </div>
    <div class="kgr-body">
      <a class="kgr-lead" {href(lead["link"])} data-d="{lead["date"]}" data-start="news-1">
        <span class="kgr-ph {shape}"><img src="{img}" alt="" width="{w // 2}" height="{h // 2}" decoding="async"></span>
        <span class="kgr-lt">
          <span class="kgr-d"><time datetime="{lead["date"]}">{md(lead["date"])}</time><i class="kgr-k">{esc(lead["kind"])}</i></span>
          {head}{sub}
          <span class="kgr-cta">{esc(lead["linkLabel"])}を見る →</span>
        </span>
      </a>
      <ol class="kgr-list">
{row_html}
      </ol>
    </div>
  </div>
</section>'''


def page_html(data: dict, fill: Filler, asof: str) -> str:
    rows = "\n".join(
        f'        <li><a {href(n["link"])} data-d="{n["date"]}" data-start="shirase-{i}">'
        f'<time datetime="{n["date"]}">{ymd(n["date"])}</time>'
        f'<i class="kgr-k">{esc(n["kind"])}</i>'
        f'<span class="kgr-t">{esc(fill(n["text"]))}</span>'
        f'<span class="kgr-ar"><span class="lb">{esc(n["linkLabel"])}</span> →</span></a></li>'
        for i, n in enumerate(data["news"], 1))
    return f'''<section class="kgr kgr-page" id="shirase" aria-label="実績と、知らせの一覧">
  {INK}
  <div class="kgr-in">
{pinned_html(data["pinned"], fill, asof)}
    <div class="kgr-head">
      <h2>このごろ</h2>
      <p class="kgr-up"><span>NEWS</span> {md(data["news"][0]["date"])} 更新</p>
    </div>
    <ol class="kgr-list kgr-all">
{rows}
    </ol>
  </div>
</section>'''


def put(path: Path, name: str, block: str, check: bool) -> bool:
    s = path.read_text(encoding="utf-8")
    pat = re.compile(rf"(<!-- BUILD:{name} -->\n).*?(<!-- /BUILD:{name} -->)", re.S)
    assert len(pat.findall(s)) == 1, f"{path.name} に BUILD:{name} の目印が1組ない"
    new = pat.sub(lambda m: m.group(1) + block + "\n" + m.group(2), s)
    if new == s:
        return False
    if not check:
        path.write_text(new, encoding="utf-8")
    return True


def prune(check: bool) -> None:
    """台帳から消えた絵を assets/news/ から消す。"""
    if not THUMBS.exists():
        return
    stale = [f for f in THUMBS.glob("*.webp") if f.name not in USED]
    if check:
        assert not stale, f"使われていない絵がある（build_news.py を回す）: {[f.name for f in stale]}"
    for f in stale:
        f.unlink()
        print("  使われなくなった絵を消した:", f.name)


def main() -> None:
    check = CHECK
    data, stats = load()
    fill = Filler(stats)
    dates = [n["date"] for n in data["news"]]
    assert dates == sorted(dates, reverse=True), "news は新しい順に並べる"
    for n in data["news"]:
        assert n.get("link") and n.get("linkLabel") and n.get("kind"), f"項目が足りない: {n}"
    asof = datetime.fromisoformat(stats["fetched"]).astimezone(JST).date().isoformat()
    changed = [put(INDEX, "news", band_html(data, fill, asof), check),
               put(PAGE, "shirase", page_html(data, fill, asof), check)]
    prune(check)
    if check:
        if any(changed):
            sys.exit("index.html / shirase.html が台帳とずれている。build_news.py を回す")
        print("ok（ずれなし）")
    else:
        print("ok", "書きかえ:", [p.name for p, c in zip((INDEX, PAGE), changed) if c] or "なし",
              "| 数字は", stats["fetched"])


if __name__ == "__main__":
    main()
