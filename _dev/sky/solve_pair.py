# -*- coding: utf-8 -*-
"""正面（az=0）から front の形、真横（az=90）から side の絵に見える星の置き方を解く。
   E:\\code-shorts\\fwduck\\solve.py を写し、正面と横を引数で選べるようにしたもの（解き方は同じ）。
   python solve_pair.py <front> <side> [--step S] [--seed K]   → out/<front>.npz・out/<front>.json・E:/tmp/sky_solve/<front>_views.jpg
   python solve_pair.py --eval <stars.npz> <front> <side> [--out name] → 解かずに同じ物差しで測る（out/<name>.json）"""
import sys, os, math, json, argparse
import numpy as np
import torch
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import cams as C
import shapes as S
def NP(x): return np.from_dlpack(x.detach().cpu().contiguous())

ap = argparse.ArgumentParser()
ap.add_argument('--eval', default=None)
ap.add_argument('--out', default=None)
ap.add_argument('--step', type=float, default=13.0)   # 線の上の星の間隔 [px]
ap.add_argument('--seed', type=int, default=0)
ap.add_argument('--tag', default='')       # 試しの名前（out/<front>_<tag>.* に書く。採るときは名前を外して解き直すか写す）
ap.add_argument('--count', action='store_true')
ap.add_argument('--noflip', action='store_true')   # 横の絵を右向きのまま置く（遠近で上の段がずれる向きを変える）   # 星の数だけ数えて終わる（間隔を決めるため）
ap.add_argument('front'); ap.add_argument('side')
A = ap.parse_args()
DEV = "cuda"
STEP = A.step
torch.manual_seed(A.seed)
CA, CB = C.pose(0), C.pose(90)

front = S.FRONTS[A.front]()[0]
parts, mark_i = S.SIDES[A.side](flip=not A.noflip)
Hd = C.resample(np.vstack([front, front[:1]]), 2.0)
close = lambda p, k: np.vstack([p, p[:1]]) if k == mark_i else p
Dparts = [C.resample(close(p, k), 2.0) for k, p in enumerate(parts)]
Dd = np.vstack(Dparts)
Dlab = np.concatenate([np.full(len(p), k) for k, p in enumerate(Dparts)])

T = lambda a: torch.tensor(np.asarray(a), device=DEV, dtype=torch.float32)
camt = [tuple(T(v) for v in c) for c in (CA, CB)]
tgt = [T(Hd), T(Dd)]


def proj(P, cam):
    p, f, r, u = cam
    q = P - p
    z = q @ f
    return torch.stack([C.W / 2 + C.FY * (q @ r) / z, C.H / 2 - C.FY * (q @ u) / z], -1)


def measure(P):
    """2 つの向きそれぞれ: 星が線から外れる（星→線）と、線のすき間（線→星）の平均と最大 [px]"""
    out = {}
    for k, nm in enumerate(("v0", "v90")):
        q = proj(P, camt[k])
        d2 = ((q[:, None] - tgt[k][None]) ** 2).sum(-1)
        pe = d2.min(1).values.sqrt(); ce = d2.min(0).values.sqrt()
        out[nm] = {"off_mean": round(float(pe.mean()), 3), "off_max": round(float(pe.max()), 3),
                   "gap_mean": round(float(ce.mean()), 3), "gap_max": round(float(ce.max()), 3)}
    return out


if A.eval:
    z = np.load(A.eval)
    P = T(z["P"] + C.B)
    res = {"front": A.front, "side": A.side, "n": int(len(z["P"])), "src": A.eval.replace("\\", "/"), **measure(P),
           "rmax": round(float(np.linalg.norm(z["P"], axis=1).max()), 1)}
    name = A.out or f"{A.front}_eval"
    json.dump(res, open(os.path.join(HERE, "out", f"{name}.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(json.dumps(res, ensure_ascii=False))
    sys.exit(0)


def ray(cam, xy):
    p, f, r, u = cam
    d = f[None] + ((xy[:, 0] - C.W / 2) / C.FY)[:, None] * r[None] - ((xy[:, 1] - C.H / 2) / C.FY)[:, None] * u[None]
    return p, d / np.linalg.norm(d, axis=1, keepdims=True)


def tri(cA, a, cB, b):
    pa, da = ray(cA, a); pb, db = ray(cB, b)
    w0 = pa - pb
    A_ = (da * da).sum(1); B_ = (da * db).sum(1); C_ = (db * db).sum(1); D_ = (da * w0).sum(1); E_ = (db * w0).sum(1)
    den = A_ * C_ - B_ * B_
    s = (B_ * E_ - C_ * D_) / den; t = (A_ * E_ - B_ * D_) / den
    return ((pa + s[:, None] * da) + (pb + t[:, None] * db)) / 2


# 初めの置き方: 両方の線を STEP ごとに区切り、高さ（y）の帯ごとに組にする（solve.py と同じ）
hs = C.resample(np.vstack([front, front[:1]]), STEP)[:-1]
ds = np.vstack([C.resample(close(p, k), STEP) for k, p in enumerate(parts)])
BAND = 7.0
pa, pb = [], []
y0 = min(hs[:, 1].min(), ds[:, 1].min())
while y0 < max(hs[:, 1].max(), ds[:, 1].max()):
    yc = y0 + BAND / 2
    hb = hs[(hs[:, 1] >= y0) & (hs[:, 1] < y0 + BAND)]; db = ds[(ds[:, 1] >= y0) & (ds[:, 1] < y0 + BAND)]
    y0 += BAND
    if len(hb) == 0 and len(db) == 0: continue
    if len(hb) == 0: hb = hs[[np.abs(hs[:, 1] - yc).argmin()]]
    if len(db) == 0: db = ds[[np.abs(ds[:, 1] - yc).argmin()]]
    hb = hb[np.argsort(hb[:, 0])]; db = db[np.argsort(db[:, 0])]
    n = max(len(hb), len(db))
    for k in range(n):
        pa.append(hb[k * len(hb) // n]); pb.append(db[k * len(db) // n])
pa, pb = np.array(pa), np.array(pb)
N = len(pa)
if A.count: print(A.front, A.side, STEP, N); sys.exit(0)
print(A.front, "→", A.side, "星", N, "（正面の点", len(hs), "横の点", len(ds), "） 間隔", STEP, flush=True)
P0 = tri(CA, pa, CB, pb) + np.random.default_rng(1 + A.seed).normal(0, 0.5, (N, 3))
P = T(P0).clone().requires_grad_(True)
opt = torch.optim.Adam([P], lr=2.0)
sp = [STEP, STEP]
for it in range(6001):
    if it == 3000:
        for g_ in opt.param_groups: g_["lr"] = 0.5
    loss = 0
    for k in range(2):
        q = proj(P, camt[k])
        d2 = ((q[:, None] - tgt[k][None]) ** 2).sum(-1)
        prec = d2.min(1).values
        cov = d2.min(0).values
        dd = ((q[:, None] - q[None]) ** 2).sum(-1).add(torch.eye(N, device=DEV) * 1e6).add(1e-4).sqrt()
        rep = torch.relu(0.6 * sp[k] - dd).pow(2).sum() / N
        loss = loss + prec.mean() * 4 + prec.max() * 0.5 + cov.mean() * 2.0 + cov.topk(30).values.mean() * 0.3 + rep * 0.3
    rr = (P - T(C.B)).norm(dim=1)
    loss = loss + torch.relu(rr - 420).pow(2).mean()
    opt.zero_grad(); loss.backward(); opt.step()

P = P.detach()
qB = proj(P, camt[1])
d2 = ((qB[:, None] - tgt[1][None]) ** 2).sum(-1)
lab = NP(T(Dlab)[d2.argmin(1)].long())
mark = lab == mark_i
Prel = NP(P) - C.B
os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
NAME = A.front + (f"_{A.tag}" if A.tag else "")
np.savez(os.path.join(HERE, "out", f"{NAME}.npz"), P=Prel, lab=lab, mark=mark)
res = {"front": A.front, "side": A.side, "n": int(N), "step": STEP, "seed": A.seed, **measure(P),
       "rmax": round(float(np.linalg.norm(Prel, axis=1).max()), 1), "mark": int(mark.sum()), "flip": not A.noflip}
json.dump(res, open(os.path.join(HERE, "out", f"{NAME}.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(json.dumps(res, ensure_ascii=False))

# 確認の絵: 0・30・60・90度
from PIL import Image, ImageDraw
tiles = []
for az in (0, 30, 60, 90):
    im = Image.new("RGB", (C.W, C.H), (8, 10, 22)); d = ImageDraw.Draw(im)
    q, _ = C.proj_np(NP(P), C.pose(az))
    for (x, y), mk in zip(q, mark):
        col = (120, 200, 255) if (mk and az >= 60) else (255, 200, 120)
        d.ellipse((x - 6, y - 6, x + 6, y + 6), fill=col)
    d.text((30, 30), f"{A.front}->{A.side} az {az}", fill=(255, 255, 255))
    tiles.append(im.resize((540, 960)))
sheet = Image.new("RGB", (1080, 1920))
for i, t_ in enumerate(tiles): sheet.paste(t_, ((i % 2) * 540, (i // 2) * 960))
os.makedirs("E:/tmp/sky_solve", exist_ok=True)
sheet.save(f"E:/tmp/sky_solve/{NAME}_views.jpg", quality=88)
print("ok")
