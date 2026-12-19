# -*- coding: utf-8 -*-
"""空の図鑑の組: 正面の形（FRONTS）と横の絵（SIDES）。
   単位の座標は y 上・高さ ≈ 1。cams._place で画面（1080×1920 の動画の座標、高さ SHAPE_H）に置く。
   正面の式は hanabi/raku.js の frontTpl と同じ（どちらかを変えたら両方変える）"""
import math
import numpy as np
import cams as C

_T = np.linspace(0, 2 * math.pi, 1600, endpoint=False)


def _poly(corners, n=400):
    """角を直線でつないだ閉じた線（角は丸めない）"""
    P = np.array(corners + corners[:1], float)
    seg = np.linalg.norm(np.diff(P, axis=0), axis=1); d = np.r_[0, np.cumsum(seg)]
    s = np.linspace(0, d[-1], n, endpoint=False)
    return np.stack([np.interp(s, d, P[:, 0]), np.interp(s, d, P[:, 1])], -1)


def _arc(cx, cy, r, a0, a1, n):
    a = np.radians(np.linspace(a0, a1, n))
    return np.stack([cx + r * np.cos(a), cy + r * np.sin(a)], -1)


def front_unit(fid):
    """正面の形の閉じた線（単位の座標、y 上）"""
    t = _T
    if fid == 'heart':
        return np.stack([16 * np.sin(t) ** 3, 13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t)], -1)
    if fid == 'circle':
        return np.stack([np.cos(t), np.sin(t)], -1)
    if fid == 'drop':
        return np.stack([np.sin(t) * np.sin(t / 2), np.cos(t)], -1)
    if fid == 'square':
        return _poly([(-1, -1), (1, -1), (1, 1), (-1, 1)])
    if fid == 'tri':
        return _poly([(math.cos(math.radians(a)), math.sin(math.radians(a))) for a in (90, 210, 330)])
    if fid == 'moon':
        # 外の弧: 中心 (0,0) 半径 1 の 50°→310°（左側を通る）。内の弧: 端どうしを通る半径 0.85 の円（中心 (0.275,0)）で戻る
        a0 = math.radians(50); ex, ey = math.cos(a0), math.sin(a0)
        cx = ex - math.sqrt(0.85 ** 2 - ey ** 2)
        b0 = math.degrees(math.atan2(-ey, ex - cx)); b1 = math.degrees(math.atan2(ey, ex - cx))
        outer = _arc(0, 0, 1, 50, 310, 800)
        inner = _arc(cx, 0, 0.85, b0 + 360, b1, 800)[1:-1]   # 310° の端から、左の内側を通って 50° の端へ（時計回り）
        return np.vstack([outer, inner])
    raise KeyError(fid)


FRONTS = {fid: (lambda fid=fid: C._place([front_unit(fid)])) for fid in ('heart', 'circle', 'drop', 'square', 'tri', 'moon')}

# ---- 横の絵（右向きに描き、置くときに左右を返す。アヒルと同じ）。線の列と印の点
CAT_BODY = [(0.84, 0.00), (0.74, 0.02), (0.72, 0.20), (0.72, 0.42), (0.75, 0.57), (0.83, 0.63), (0.90, 0.70), (0.90, 0.78),
            (0.86, 0.86), (0.83, 0.92), (0.81, 0.97), (0.78, 0.99), (0.72, 0.93), (0.64, 1.03), (0.60, 1.03), (0.57, 0.90), (0.54, 0.76), (0.48, 0.66),
            (0.34, 0.56), (0.19, 0.44), (0.09, 0.28), (0.10, 0.10), (0.20, 0.00), (0.50, 0.00), (0.84, 0.00)]
CAT_TAIL = [(0.10, 0.12), (-0.03, 0.17), (-0.08, 0.32), (-0.02, 0.46)]
CAT_EYE = (0.80, 0.80)

PENG_BODY = [(0.20, 0.03), (0.10, 0.20), (0.08, 0.45), (0.14, 0.70), (0.22, 0.88), (0.32, 0.98), (0.44, 0.97), (0.52, 0.90),
             (0.56, 0.86), (0.72, 0.82), (0.56, 0.79), (0.52, 0.74), (0.50, 0.55), (0.48, 0.30), (0.42, 0.10), (0.50, 0.02),
             (0.30, 0.00), (0.20, 0.03)]
PENG_WING = [(0.28, 0.66), (0.22, 0.48), (0.17, 0.30)]
PENG_EYE = (0.42, 0.88)

RAB_BODY = [(0.08, 0.04), (0.02, 0.20), (0.06, 0.36), (0.18, 0.48), (0.36, 0.54), (0.47, 0.60), (0.49, 0.72), (0.42, 0.86),
            (0.36, 1.00), (0.44, 0.98), (0.55, 0.80), (0.58, 0.92), (0.58, 1.02), (0.65, 0.96), (0.66, 0.80), (0.74, 0.72),
            (0.80, 0.62), (0.74, 0.56), (0.64, 0.52), (0.62, 0.36), (0.66, 0.08), (0.74, 0.02), (0.50, 0.00), (0.30, 0.02),
            (0.08, 0.04)]
RAB_EYE = (0.66, 0.68)

FISH_BODY = [(0.00, 0.50), (0.12, 0.70), (0.35, 0.82), (0.62, 0.78), (0.80, 0.62), (0.86, 0.50), (0.80, 0.38), (0.62, 0.22),
             (0.35, 0.18), (0.12, 0.30), (0.00, 0.50)]
FISH_TAIL = [(0.00, 0.50), (-0.22, 0.78), (-0.16, 0.50), (-0.22, 0.22), (0.00, 0.50)]
FISH_EYE = (0.66, 0.58)

WHALE_BODY = [(0.00, 0.40), (0.10, 0.62), (0.35, 0.78), (0.70, 0.80), (0.95, 0.70), (1.10, 0.52), (1.12, 0.38), (1.00, 0.28),
              (0.70, 0.20), (0.40, 0.22), (0.15, 0.30), (0.00, 0.40)]
WHALE_TAIL = [(0.00, 0.40), (-0.18, 0.62), (-0.10, 0.42), (-0.22, 0.24), (0.00, 0.40)]
WHALE_EYE = (0.86, 0.48)

# ---- 羊（2027 年の干支・未）。もこもこの胴（上と後ろにふくらみ）、前に下がった頭、4 本の脚
def _sheep_body():
    pts = []
    n = 72
    for i in range(n + 1):
        t = 2 * math.pi * i / n          # 0 = 右（頭の側）から反時計回り
        bx, by = 0.44 + 0.40 * math.cos(t), 0.56 + 0.24 * math.sin(t)
        top = max(0.0, math.sin(t))      # ふくらみは上半分と後ろに強く、腹は弱く
        bump = (0.045 + 0.035 * top) * abs(math.sin(7 * t))
        pts.append((bx + bump * math.cos(t), by + bump * math.sin(t)))
    return pts
SHEEP_BODY = _sheep_body()
SHEEP_HEAD = [(0.80, 0.70), (0.90, 0.72), (0.99, 0.66), (1.07, 0.54), (1.10, 0.44), (1.05, 0.37), (0.96, 0.38), (0.88, 0.46), (0.83, 0.52)]
SHEEP_EAR = [(0.90, 0.66), (0.80, 0.62), (0.88, 0.60)]
def _leg(x):
    return [(x, 0.36), (x, 0.18), (x, 0.0)]
SHEEP_EYE = (0.99, 0.56)


def _side(parts, eye, flip=True):
    """線の列（Catmull-Rom）と印の点を置く。印は小さな輪にして最後の線に足す（アヒルの目と同じ作り）"""
    curves = [C._cr(p, 30) for p in parts]
    a = np.linspace(0, 2 * np.pi, 24, endpoint=False)
    ring = np.stack([eye[0] + 0.035 * np.cos(a), eye[1] + 0.035 * np.sin(a)], -1)
    placed = C._place(curves + [ring], flip=flip)
    return placed, len(placed) - 1


def _duck(flip=True):   # アヒルは動画と同じ向きだけ（cams.FLIP）
    outline, wing, eye = C.duck()
    return [outline, wing, eye], 2


SIDES = {
    'duck': _duck,
    'cat': lambda flip=True: _side([CAT_BODY, CAT_TAIL], CAT_EYE, flip),
    'penguin': lambda flip=True: _side([PENG_BODY, PENG_WING], PENG_EYE, flip),
    'rabbit': lambda flip=True: _side([RAB_BODY], RAB_EYE, flip),
    'fish': lambda flip=True: _side([FISH_BODY, FISH_TAIL], FISH_EYE, flip),
    'whale': lambda flip=True: _side([WHALE_BODY, WHALE_TAIL], WHALE_EYE, flip),
    'sheep': lambda flip=True: _side([SHEEP_BODY, SHEEP_HEAD, SHEEP_EAR, _leg(0.16), _leg(0.30), _leg(0.58), _leg(0.70)], SHEEP_EYE, flip),
}
