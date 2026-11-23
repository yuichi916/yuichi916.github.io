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
   - 広告の置き場所だけを設定に書き、間隔は Bridge に任せる（SDK 7）"""
import hashlib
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
CONFIG = {"platforms": {}, "advertisement": {"interstitial": {"placements": [{"id": p} for p in PLACEMENTS]}}}
FONTS = [("M PLUS Rounded 1c", [500, 800, 900], "all"), ("JetBrains Mono", [500, 600], "ascii")]
FONT_UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) "
           "Chrome/124.0 Safari/537.36")
LOADER = """<script>
/* Bridge を初期化してからゲームを読む（Playgama SDK の必須手順 2）。4 秒で返事が無ければ、そのまま始める */
window.__tnBridgeInit = Promise.race([
  (window.bridge && window.bridge.initialize ? window.bridge.initialize() : Promise.resolve()),
  new Promise(function (r) { setTimeout(r, 4000); })
]).catch(function (e) { console.warn('bridge', e); });
window.__tnBridgeInit.then(function () {
  var s = document.createElement('script'); s.type = 'module'; s.src = 'assets/tsunagu-naraberu/app.js'; document.body.appendChild(s);
});
</script>"""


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
    assert n == 1, "title"
    h, n = re.subn(r'<html lang="[^"]*">', '<html lang="en">', h, count=1)
    assert n == 1, "html lang"
    h, n = re.subn(r"<head>", "<head>\n" + BRIDGE, h, count=1)
    assert n == 1, "head"
    h, n = re.subn(r'<script type="module" src="assets/tsunagu-naraberu/app\.js"></script>', lambda m: LOADER, h, count=1)
    assert n == 1, "module script"
    return h


def build(out=DEFAULT_OUT):
    out = Path(out)
    stage = out / "stage"
    if stage.exists():
        shutil.rmtree(stage)
    stage.mkdir(parents=True)
    shutil.copytree(GAME, stage / "assets" / "tsunagu-naraberu", ignore=shutil.ignore_patterns("*.test.mjs", "__pycache__"))
    shutil.copy2(ROOT / "favicon.svg", stage / "favicon.svg")
    subprocess.run(["node", str(Path(__file__).with_name("pg_bake_text.mjs")), str(stage)], check=True)
    index = make_index((ROOT / "tsunagu-naraberu.html").read_text(encoding="utf-8"))
    (stage / "index.html").write_text(index, encoding="utf-8")
    style = embed_fonts(stage, out / "fontcache")
    index = index.replace("</head>", style + "\n</head>", 1)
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
    build(Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_OUT)
