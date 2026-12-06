# -*- coding: utf-8 -*-
"""名前を伏せた当て比べの画像。組ごとに az 0（正面）と az 90（横）× 縦長 390×844・横長 1280×720。
   ゲームで最も小さく出る大きさ（正面の高さ＝短辺の 0.35 倍）で、暗い空に同じ色の点を置く（色で答えが分からないように全部同じ色）。
   python blind.py <out_dir> <front>...   → <out_dir>/<番号>.png と <out_dir>/key.json"""
import sys, os, json, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import cams as C

out_dir, fronts = sys.argv[1], sys.argv[2:]
os.makedirs(out_dir, exist_ok=True)
for f in os.listdir(out_dir):
    if f.endswith('.png') or f == 'key.json': os.remove(os.path.join(out_dir, f))
VPS = [(390, 844, 2), (1280, 720, 1)]          # css の幅・高さ・画素の倍率（スマホは 2 倍で撮る）
items = []
for fr in fronts:
    z = np.load(os.path.join(HERE, 'out', f'{fr}.npz')); P = z['P'] + C.B
    side = json.load(open(os.path.join(HERE, 'out', f'{fr}.json'), encoding='utf-8'))['side']
    q0, _ = C.proj_np(P, C.pose(0)); hpx = q0[:, 1].max() - q0[:, 1].min()
    for az in (0, 90):
        q, _ = C.proj_np(P, C.pose(az))
        for (cw, ch, dpr) in VPS:
            short = min(cw, ch); u_css = 0.35 * short                    # 正面の高さ [css px]
            ps_css = max(2.2, min(3.6, 0.35 * 720 / 110)) * short / 720   # 星の半径（ゲームの h.ps）[css px]
            s = u_css / hpx
            c = (q - [q[:, 0].mean(), (q[:, 1].max() + q[:, 1].min()) / 2]) * s
            cx, cy = cw / 2, ch * 0.38
            im = Image.new('RGB', (cw * dpr, ch * dpr), (8, 10, 22))
            glow = Image.new('RGB', im.size, (0, 0, 0)); dg = ImageDraw.Draw(glow); d = ImageDraw.Draw(im)
            for x, y in c:
                X, Y = (cx + x) * dpr, (cy + y) * dpr; r = ps_css * dpr
                dg.ellipse((X - r * 2.4, Y - r * 2.4, X + r * 2.4, Y + r * 2.4), fill=(150, 105, 50))
            im = Image.blend(im, glow.filter(ImageFilter.GaussianBlur(3 * dpr)), 0.6); d = ImageDraw.Draw(im)
            for x, y in c:
                X, Y = (cx + x) * dpr, (cy + y) * dpr; r = ps_css * dpr
                d.ellipse((X - r, Y - r, X + r, Y + r), fill=(255, 214, 140))
            items.append((im, {'front': fr, 'side': side, 'az': az, 'vp': f'{cw}x{ch}'}))
random.seed(7); random.shuffle(items)
key = {}
for i, (im, k) in enumerate(items):
    name = f'{i + 1:02d}.png'; im.save(os.path.join(out_dir, name)); key[name] = k
json.dump(key, open(os.path.join(out_dir, 'key.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(items), 'images →', out_dir)
