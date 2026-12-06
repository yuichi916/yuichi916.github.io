# -*- coding: utf-8 -*-
"""カメラと形の正本。世界は z が上 [m]。花火の中心 B のまわりを、カメラが水平に回る。
   方位 az=0 は南から北を見る（正面＝ハート）、az=90 は東から西を見る（真横＝アヒル）"""
import math
import numpy as np

W, H = 1080, 1920
B = np.array([0.0, 0.0, 382.0])        # 花火の開く点
RC, HC = 2000.0, 30.0                  # カメラの回る半径と高さ
VFOV = 27.4
FY = (H / 2) / math.tan(math.radians(VFOV) / 2)
BY = 760.0                             # 花火の中心が来る画面の y
_E = math.atan2(B[2] - HC, RC)         # 花火の中心を見上げる角
PITCH = _E - math.atan((H / 2 - BY) / FY)   # B が BY に来る見上げ角（地平線は y≈1448）


def pose(az_deg, rc=RC, hc=HC, pitch=None):
    """方位 az（度）のカメラ: 位置 p と、前 f・右 r・上 u"""
    a = math.radians(az_deg)
    p = np.array([B[0] + rc * math.sin(a), B[1] - rc * math.cos(a), hc])
    hd = np.array([-math.sin(a), math.cos(a), 0.0])          # 水平に花火の方へ
    pt = PITCH if pitch is None else pitch
    f = hd * math.cos(pt) + np.array([0, 0, 1.0]) * math.sin(pt)
    r = np.cross(f, [0, 0, 1.0]); r /= np.linalg.norm(r)
    u = np.cross(r, f)
    return p, f, r, u


def proj_np(P, cam):
    p, f, r, u = cam
    q = P - p
    z = q @ f
    return np.stack([W / 2 + FY * (q @ r) / z, H / 2 - FY * (q @ u) / z], -1), z


# ---- 形（画面の座標。x 右・y 下、B の写る点 (540, BY) が中心）----
SHAPE_H = 640.0          # 絵の高さ [px]


def _cr(pts, n=40, closed=False):
    """Catmull-Rom で点をつなぐ"""
    P = list(pts)
    P = ([P[-1]] + P + [P[0], P[1]]) if closed else ([P[0]] + P + [P[-1]])
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = (np.array(P[i + k - 1], float) for k in range(4))
        for k in range(n):
            t = k / n
            out.append(0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    if not closed:
        out.append(np.array(P[-2], float))
    return np.array(out)


def _place(curves, flip=False):
    """単位の座標（y 上）→ 画面（y 下）。高さ SHAPE_H、外接箱の中心を (540, BY) に"""
    allp = np.concatenate(curves)
    lo, hi = allp.min(0), allp.max(0)
    s = SHAPE_H / (hi[1] - lo[1])
    c = (lo + hi) / 2
    out = []
    for cv in curves:
        q = (cv - c) * s
        if flip:
            q[:, 0] *= -1
        out.append(np.stack([W / 2 + q[:, 0], BY - q[:, 1]], -1))
    return out


def heart():
    t = np.linspace(0, 2 * np.pi, 1600, endpoint=False)
    x = 16 * np.sin(t) ** 3
    y = 13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t)
    return _place([np.stack([x, y], -1)])


# アヒル（横向き、くちばしが右）。単位は高さ≈1
DUCK_BODY = [(-0.02, 0.70), (0.06, 0.55), (0.20, 0.47), (0.38, 0.46), (0.52, 0.50), (0.58, 0.60),
             (0.60, 0.74), (0.66, 0.88), (0.78, 0.97), (0.90, 0.96), (0.99, 0.88), (1.02, 0.80)]
DUCK_BEAK = [(1.02, 0.80), (1.12, 0.81), (1.27, 0.75), (1.18, 0.70), (1.03, 0.68)]
DUCK_FRONT = [(1.03, 0.68), (0.98, 0.61), (1.04, 0.52), (1.08, 0.38), (1.03, 0.20), (0.90, 0.07),
              (0.66, 0.00), (0.40, 0.01), (0.18, 0.08), (0.05, 0.24), (0.00, 0.44), (-0.02, 0.70)]
DUCK_WING = [(0.30, 0.38), (0.40, 0.26), (0.55, 0.22), (0.70, 0.27), (0.76, 0.36)]
DUCK_EYE = (0.86, 0.80)


FLIP = True            # アヒルを左向きに（遠近で上の段がずれるのを減らす）


def duck():
    body = _cr(DUCK_BODY, 30)
    beak = np.concatenate([_cr(DUCK_BEAK[:3], 30), _cr(DUCK_BEAK[2:], 30)])
    front = _cr(DUCK_FRONT, 30)
    wing = _cr(DUCK_WING, 30)
    a = np.linspace(0, 2 * np.pi, 24, endpoint=False)
    eye = np.stack([DUCK_EYE[0] + 0.035 * np.cos(a), DUCK_EYE[1] + 0.035 * np.sin(a)], -1)
    outline = np.concatenate([body, beak, front])
    return _place([outline, wing, eye], flip=FLIP)


def duck_beak():
    beak = np.concatenate([_cr(DUCK_BEAK[:3], 30), _cr(DUCK_BEAK[2:], 30)])
    allc = [_cr(DUCK_BODY, 30), beak, _cr(DUCK_FRONT, 30), _cr(DUCK_WING, 30), np.array([DUCK_EYE])]
    return _place(allc, flip=FLIP)[1]


def resample(pl, step):
    """折れ線を長さ step ごとの点に"""
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pl, axis=0), axis=1))]
    n = max(2, int(d[-1] / step) + 1)
    s = np.linspace(0, d[-1], n)
    return np.stack([np.interp(s, d, pl[:, 0]), np.interp(s, d, pl[:, 1])], -1)
