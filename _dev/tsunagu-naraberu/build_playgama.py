# -*- coding: utf-8 -*-
"""ツナラベ！を Playgama 用の 1 つのフォルダ（stage/）と zip に書き出す。
   使い方: python _dev/tsunagu-naraberu/build_playgama.py [出力の場所]   （既定 E:\\tmp\\tsunarabe_pg）
   作るもの: <出力>/stage/（index.html・playgama-bridge-config.json・fonts/・favicon.svg・assets/tsunagu-naraberu/）と
             <出力>/tsunarabe-playgama.zip
   守ること（Playgama の要件と SDK の必須手順）:
   - Bridge の CDN を <head> の最初の script に置き、初期化を待ってからゲームの module を読む（SDK 2）
   - 外を読まない: Google Fonts は使う字だけの woff2 を同梱し、SEO・共有用の行と noscript は消す（要件 1.2.5）
   - 題名は Tsunarabe!、既定の言語は英語（要件 3.4.1・3.5.1）
   - 文の辞書は text-pg.js の上書きを重ねて焼き直す（ほかのゲームの名前を zip に残さない：要件 4.2.3）
   - 広告の置き場所だけを設定に書き、間隔は Bridge に任せる（SDK 7）
   - module と最初の画面の絵を先読みする（遅い回線で最初の画面まで 7 秒かかっていた：2026-11-24）"""
import hashlib
import html as htmllib
import io
import json
import re
import shutil
import subprocess
import sys
import urllib.request
import zipfile
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[2]
GAME = ROOT / "assets" / "tsunagu-naraberu"
DEFAULT_OUT = Path(r"E:\tmp\tsunarabe_pg")
BRIDGE = '<script src="https://bridge.playgama.com/v2/stable/playgama-bridge.js"></script>'
PLACEMENTS = ["again", "setup", "menu", "stage_next", "stage_retry", "stage_skip"]
REWARDED = ["climb_continue"]   # のぼりで灯が尽きたら「広告を見てつづける」（2026-11-28）
CONFIG = {"platforms": {}, "advertisement": {"interstitial": {"placements": [{"id": p} for p in PLACEMENTS]},
                                             "rewarded": {"placements": [{"id": p} for p in REWARDED]}}}
FONTS = [("M PLUS Rounded 1c", [500, 800, 900], "all"), ("JetBrains Mono", [500, 600], "ascii")]
FONT_UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) "
           "Chrome/124.0 Safari/537.36")
# 読み込み係（index.html に inline で入れる。中身は pg_loader.js、pg_loader.test.mjs が確かめる）
LOADER = "<script>\n" + Path(__file__).with_name("pg_loader.js").read_text(encoding="utf-8") + "</script>"


def fetch(url, cache, binary=False):
    cache.mkdir(parents=True, exist_ok=True)
    key = cache / hashlib.sha1(url.encode()).hexdigest()
    if key.exists():
        data = key.read_bytes()
    else:
        req = urllib.request.Request(url, headers={"User-Agent": FONT_UA})
        with urllib.request.urlopen(req, timeout=60) as r:
            data = r.read()
        key.write_bytes(data)
    return data if binary else data.decode("utf-8")


def used_chars(stage):
    """画面に出うる字: index.html と、assets の js の文字列（コメントは入れない）"""
    text = (stage / "index.html").read_text(encoding="utf-8")
    lit = re.compile(r"'(?:[^'\\\n]|\\.)*'|\"(?:[^\"\\\n]|\\.)*\"|`[^`]*`")
    for p in (stage / "assets" / "tsunagu-naraberu").glob("*.js"):
        text += "".join(lit.findall(p.read_text(encoding="utf-8")))
    ascii_ = "".join(chr(c) for c in range(0x20, 0x7F))
    return "".join(sorted({c for c in text + ascii_ if ord(c) >= 0x20})), ascii_


def embed_fonts(stage, cache):
    chars, ascii_ = used_chars(stage)
    (stage / "fonts").mkdir(exist_ok=True)
    faces, total = [], 0
    for fam, weights, which in FONTS:
        text = chars if which == "all" else ascii_
        for w in weights:
            css = fetch("https://fonts.googleapis.com/css2?family=" + quote(fam) + f":wght@{w}&text=" + quote(text), cache)
            m = re.search(r"url\((https://[^)]+)\)", css)
            if not m:
                raise RuntimeError(f"font css without url: {fam} {w}: {css[:200]}")
            name = f"{fam.split()[0].lower()}{''.join(fam.split()[1:2]).lower()}{w}.woff2"
            data = fetch(m.group(1), cache, binary=True)
            (stage / "fonts" / name).write_bytes(data)
            total += len(data)
            faces.append(f"@font-face{{font-family:'{fam}';font-weight:{w};font-display:swap;src:url(fonts/{name}) format('woff2')}}")
    print(f"  fonts {len(faces)} files {total / 1e6:.2f}MB ({len(chars)} chars)")
    return "<style>" + "".join(faces) + "</style>"


def make_index(src_html):
    h = src_html
    drop = [
        r'<meta name="robots"[^>]*>\s*', r'<meta name="description"[^>]*>\s*', r'<meta property="og:[^>]*>\s*',
        r'<meta name="twitter:[^>]*>\s*', r'<link rel="canonical"[^>]*>\s*', r'<link rel="preconnect"[^>]*>\s*',
        r'<link href="https://fonts\.googleapis\.com/css2\?[^"]+"[^>]*>\s*',
        r'<script type="application/ld\+json">.*?</script>\s*', r'<noscript>.*?</noscript>\s*',
    ]
    for pat in drop:
        h = re.sub(pat, "", h, flags=re.S)
    h, n = re.subn(r"<title>.*?</title>", "<title>Tsunarabe!</title>", h, count=1, flags=re.S)
    if n != 1:
        raise RuntimeError("title")
    h, n = re.subn(r'<html lang="[^"]*">', '<html lang="en">', h, count=1)
    if n != 1:
        raise RuntimeError("html lang")
    h, n = re.subn(r"<head>", "<head>\n" + BRIDGE, h, count=1)
    if n != 1:
        raise RuntimeError("head")
    h, n = re.subn(r'<script type="module" src="assets/tsunagu-naraberu/app\.js"></script>', lambda m: LOADER, h, count=1)
    if n != 1:
        raise RuntimeError("module script")
    return h


def reachable_modules(game):
    """app.js から静的な import でたどれる module（dynamic import の検証用のまね役は入らない）"""
    seen, todo = [], ["app.js"]
    while todo:
        n = todo.pop(0)
        if n in seen:
            continue
        seen.append(n)
        todo += re.findall(r"from '\./([\w-]+\.js)'", (game / n).read_text(encoding="utf-8"))
    return seen


def preloads(stage):
    """Bridge の初期化が終わってから読み始めるもの（読み込み係 pg_loader.js が先読みの指示にする）: ゲームの module 全部と、
    最初の画面（主人公を選ぶ）の 2 人の札の絵。起動前の HTML には先読みを置かない（Playgama の決まり: Bridge のあとでゲームを読む）"""
    base = "assets/tsunagu-naraberu/"
    pre = [f"{base}{n}" for n in reachable_modules(stage / "assets" / "tsunagu-naraberu")]
    pre += [f"{base}chara/{h}/select.webp" for h in ("hinata", "rin")]
    return "<script>window.__tnPre=" + json.dumps(pre) + "</script>"


def pre_boot(h, static):
    """ゲームの module を読むまで（Bridge の初期化を待つ数秒）に見える画面を Playgama 用にする:
    サイトへのリンクを隠す（body.noext）・アイコンを最初から絵で入れる・文字だけの data-i18n の中身を英語に（要件 3.4.1・1.2.6）"""
    en, icons = static["en"], static["icons"]
    h, n = re.subn(r'<body\b([^>]*)>', lambda m: f'<body{m.group(1)} class="noext preboot">', h, count=1)
    if n != 1 or 'class=' in h[h.index('<body'):h.index('<body') + 60].split('class="noext preboot"')[0]:
        raise RuntimeError("body tag")
    # Bridge の初期化が終わるまでゲームの絵・字形を読まない（Playgama の決まり。2026-11-28）: 絵は src を data-pgsrc にしておき
    # （読み込み係が戻す）、起動前（body.preboot）は背景の絵の層を出さず、端末の字形で描く
    h, n = re.subn(r'(<img\b[^>]*?\s)src="(assets/[^"]+)"', r'\1data-pgsrc="\2"', h)
    if n < 8:
        raise RuntimeError(f"img tags {n}")
    h = h.replace("</head>", '<style>body.preboot #world{display:none}body.preboot *{font-family:system-ui,-apple-system,"Segoe UI",sans-serif!important}</style>\n</head>', 1)

    def icon(m):
        name = m.group(3)
        if name not in icons:
            raise RuntimeError(f"unknown icon {name}")
        return m.group(1) + icons[name] + m.group(4)
    h = re.sub(r'(<(button|span)\b[^>]*\bdata-icon="(\w+)"[^>]*>)\s*(</\2>)', icon, h)

    def text(m):
        key = m.group(3)
        return m.group(1) + htmllib.escape(en[key], quote=False) + m.group(4) if key in en else m.group(0)
    h = re.sub(r'(<(\w+)\b[^>]*\bdata-i18n="([^"]+)"[^>]*>)[^<]*(</\2>)', text, h)
    return h


def check_tracked():
    """ゲームのフォルダに git に入れていないファイル（仮の絵など）があれば止める"""
    r = subprocess.run(["git", "ls-files", "--others", "--exclude-standard", "--", "."], cwd=GAME, capture_output=True, encoding="utf-8")
    left = [ln for ln in (r.stdout or "").splitlines() if ln.strip()]
    if left:
        raise RuntimeError(f"untracked files in the game folder (commit them or remove them): {left[:8]}")


def build(out=DEFAULT_OUT, allow_untracked=False):
    out = Path(out)
    if not allow_untracked:
        check_tracked()
    stage = out / "stage"
    if stage.exists():
        shutil.rmtree(stage)
    stage.mkdir(parents=True)
    shutil.copytree(GAME, stage / "assets" / "tsunagu-naraberu", ignore=shutil.ignore_patterns("*.test.mjs", "__pycache__", "cutin.webp"))   # cutin: もう使っていない絵
    shutil.copy2(ROOT / "favicon.svg", stage / "favicon.svg")
    subprocess.run(["node", str(Path(__file__).with_name("pg_bake_text.mjs")), str(stage)], check=True)
    index = make_index((ROOT / "tsunagu-naraberu.html").read_text(encoding="utf-8"))
    static = json.loads(subprocess.run(["node", str(Path(__file__).with_name("pg_static.mjs")), str(stage)],
                                       capture_output=True, check=True, encoding="utf-8").stdout)
    index = pre_boot(index, static)
    (stage / "index.html").write_text(index, encoding="utf-8")
    style = embed_fonts(stage, out / "fontcache")
    index = index.replace("</head>", preloads(stage) + "\n" + style + "\n</head>", 1)
    (stage / "index.html").write_text(index, encoding="utf-8")
    (stage / "playgama-bridge-config.json").write_text(json.dumps(CONFIG, indent=1), encoding="utf-8")
    zpath = out / "tsunarabe-playgama.zip"
    if zpath.exists():
        zpath.unlink()
    with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED) as z:
        for p in sorted(stage.rglob("*")):
            if p.is_file():
                z.write(p, p.relative_to(stage).as_posix())
    files = [p for p in stage.rglob("*") if p.is_file()]
    print(f"  {len(files)} files, zip {zpath.stat().st_size / 1e6:.1f}MB -> {zpath}")
    return zpath


if __name__ == "__main__":
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    build(Path(args[0]) if args else DEFAULT_OUT, allow_untracked="--allow-untracked" in sys.argv)
