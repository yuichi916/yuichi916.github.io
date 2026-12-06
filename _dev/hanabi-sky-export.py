# -*- coding: utf-8 -*-
"""題名の空の図鑑「横から見ると」: _dev/sky で解いた組の星の並びを hanabi/sky.js へ書き出す。
   来歴: _dev/sky/pairs.json（採った組。先頭のハート→アヒルは duck.js にあるので書かない）と、
   _dev/sky/out/<id>.npz（solve_pair.py が torch で最適化した星。正面＝id の形、真横＝side の絵）、_dev/sky/cams.py（カメラ）。
   sky.js の「BEGIN SKY DATA」〜「END SKY DATA」の間だけを書き換え、関数は残す。
   使い方: python _dev/hanabi-sky-export.py"""
import io, json, os, re, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "sky"))
import cams as C   # noqa: E402

OUT = os.path.join(HERE, "..", "hanabi", "sky.js")
pairs = json.load(io.open(os.path.join(HERE, "sky", "pairs.json"), encoding="utf-8"))
assert pairs[0]["id"] == "heart", "先頭はハート→アヒル"


def proj(P, az):
    """cams.py と同じカメラで、B の写る点を原点にした px（x 右・y 下）"""
    cam = C.pose(az)
    q, _ = C.proj_np(P + C.B, cam)
    o, _ = C.proj_np(C.B[None], cam)
    return q - o[0]


data, ref = {}, {}
for p in pairs[1:]:
    d = np.load(os.path.join(HERE, "sky", "out", f"{p['id']}.npz"))
    P = np.round(d["P"].astype(float), 1)
    mark = [int(i) for i in np.nonzero(d["mark"])[0]]
    n = len(P)
    assert 150 <= n <= 260, (p["id"], n)
    q0 = proj(P, 0.0)
    hpx = float(q0[:, 1].max() - q0[:, 1].min())
    data[p["id"]] = {"ja": p["ja"], "en": p["en"], "hpx": round(hpx, 6), "mark": mark, "P": P.tolist()}
    R = []
    for az in (0.0, 45.0, 90.0):
        q = proj(P, az)
        for i in (0, n // 4, n // 2, (3 * n) // 4):
            R.append({"az": az, "i": i, "x": round(float(q[i, 0]), 3), "y": round(float(q[i, 1]), 3)})
    ref[p["id"]] = R

lines = [
    "// ---- BEGIN SKY DATA（_dev/hanabi-sky-export.py が書く。手で直さない）",
    f"export const SKY_DATA = {json.dumps(data, ensure_ascii=False, separators=(',', ':'))};",
    f"export const SKY_REF = {json.dumps(ref, separators=(',', ':'))};",
    "// ---- END SKY DATA",
]
block = "\n".join(lines)
if os.path.exists(OUT):
    src = io.open(OUT, encoding="utf-8").read()
    pat = re.compile(r"// ---- BEGIN SKY DATA.*?// ---- END SKY DATA", re.S)
    assert len(pat.findall(src)) == 1, "印の行が 1 組ない"
    src = pat.sub(lambda m: block, src)
else:
    src = "// 一筆花火 2 — 題名の空の図鑑「横から見ると」の組\n" + block + "\n"
io.open(OUT, "w", encoding="utf-8", newline="\n").write(src)
print("書いた", os.path.normpath(OUT), {k: len(v["P"]) for k, v in data.items()})
