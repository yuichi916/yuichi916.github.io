# -*- coding: utf-8 -*-
"""題名の空のおまけ「横から見たハート」: 動画（言葉なし Short 7作目 FwSvbwfPPAo）の星の並びを hanabi/duck.js へ書き出す。
   来歴: E:\\code-shorts\\fwduck\\stars.npz（solve.py が torch で最適化した 212 個。正面＝ハート、真横＝アヒル）と、
   同じフォルダの cams.py（カメラ）・tl.py（回し方）。duck.js の「BEGIN DUCK DATA」〜「END DUCK DATA」の間だけを書き換え、関数は残す。
   使い方: python _dev/hanabi-duck-export.py"""
import io, json, math, os, re, sys
import numpy as np

SRC = r"E:\code-shorts\fwduck"
sys.path.insert(0, SRC)
import cams as C   # noqa: E402
import tl          # noqa: E402

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "hanabi", "duck.js")
d = np.load(os.path.join(SRC, "stars.npz"))
P = np.round(d["P"].astype(float), 1)          # 花火の開く点 B からの相対 [m]、z が上
lab = d["lab"]
eye = [int(i) for i in np.nonzero(lab == 2)[0]]
assert P.shape == (212, 3) and eye, (P.shape, len(eye))


def proj(az):
    """cams.py と同じカメラで、B の写る点を原点にした px（x 右・y 下）"""
    cam = C.pose(az)
    q, _ = C.proj_np(P + C.B, cam)
    o, _ = C.proj_np(C.B[None], cam)
    return q - o[0]


q0 = proj(0.0)
HPX = float(q0[:, 1].max() - q0[:, 1].min())
REF = []
for az in (0.0, 45.0, 90.0):
    q = proj(az)
    for i in (0, 53, 106, 159, eye[0]):
        REF.append({"az": az, "i": i, "x": round(float(q[i, 0]), 3), "y": round(float(q[i, 1]), 3)})
ORB = [[round(t, 3), round(float(tl.orb_az(t)), 4)] for t in np.arange(0.05, 0.80, 0.05)]
CAM = {"RC": C.RC, "HC": C.HC, "BZ": float(C.B[2]), "PITCH": round(C.PITCH, 9), "FY": round(C.FY, 6)}

lines = [
    "// ---- BEGIN DUCK DATA（_dev/hanabi-duck-export.py が書く。手で直さない）",
    f"export const DUCK_P = {json.dumps(P.tolist(), separators=(',', ':'))};",
    f"export const DUCK_EYE = {json.dumps(eye)};",
    f"export const DUCK_HPX = {HPX:.6f};",
    f"export const DUCK_REF = {json.dumps(REF, separators=(',', ':'))};",
    f"export const DUCK_ORB_REF = {json.dumps(ORB, separators=(',', ':'))};",
    f"const CAM = {json.dumps(CAM, separators=(',', ':'))};",
    "// ---- END DUCK DATA",
]
block = "\n".join(lines)
if os.path.exists(OUT):
    src = io.open(OUT, encoding="utf-8").read()
    pat = re.compile(r"// ---- BEGIN DUCK DATA.*?// ---- END DUCK DATA", re.S)
    assert len(pat.findall(src)) == 1, "印の行が 1 組ない"
    src = pat.sub(lambda m: block, src)
else:
    src = "// 一筆花火 2 — 題名の空のおまけ「横から見たハート」\n" + block + "\n"
io.open(OUT, "w", encoding="utf-8", newline="\n").write(src)
print("書いた", os.path.normpath(OUT), "星", len(P), "目", len(eye), "ハートの高さ", f"{HPX:.1f}px", "PITCH", f"{math.degrees(C.PITCH):.2f}°")
