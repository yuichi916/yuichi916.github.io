"""ユイの基本の1枚: 生成では赤橙になる片側の髪とマフラーを、つなぐ派のコーラルへ寄せる（形は変えない）。
使い方: python recolor_yui.py <元の絵.png> → out/yui/base.png
採用した元の絵: seed 4109（gen_base.py の yui のプロンプト、832x1216、28 step、cfg 5.5、Euler a）。
除外の語は common.NEG に「cyan outline, blue outline, coral ornament, starfish, white hair, bare legs, floating hair ornament」を足した。
"""
import pathlib, sys
import numpy as np
from PIL import Image

HERE = pathlib.Path(__file__).parent


def hsv(a):
    mx, mn = a.max(2), a.min(2)
    d = mx - mn
    dd = np.where(d > 1e-6, d, 1)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    h = np.where(mx == r, ((g - b) / dd) % 6, np.where(mx == g, (b - r) / dd + 2, (r - g) / dd + 4)) * 60
    return h, np.where(mx > 0, d / np.where(mx > 0, mx, 1), 0), mx


def rgb(h, s, v):
    c = v * s
    hp = (h % 360) / 60
    x = c * (1 - np.abs(hp % 2 - 1))
    z = np.zeros_like(c)
    k = hp.astype(int) % 6
    m = v - c
    return np.stack([np.choose(k, [c, x, z, z, x, c]) + m, np.choose(k, [x, c, c, x, z, z]) + m, np.choose(k, [z, z, x, c, c, x]) + m], 2)


def ramp(x, lo, hi, soft):
    return np.clip((x - lo) / soft, 0, 1) * np.clip((hi - x) / soft, 0, 1)


def mix(a, w, o):
    return a * (1 - w[..., None]) + o * w[..., None]


def recolor(img):
    a = np.asarray(img.convert("RGB")).astype(np.float32) / 255
    yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    # 髪（色相 2〜23 度・あざやか）。肌は彩度が低いので入らない
    h, s, v = hsv(a)
    w = ramp(h, 2, 23, 3) * np.clip((s - 0.55) / 0.2, 0, 1) * ((xx > 330) & (yy < 620))
    a = mix(a, w, rgb(h - 4, s * 0.68, np.clip(v * 1.02, 0, 1)))
    # マフラーの橙（30 度前後）。琥珀の目（y 365 付近）は範囲の外
    h, s, v = hsv(a)
    w = ramp(h, 18, 48, 4) * np.clip((s - 0.7) / 0.15, 0, 1) * ((yy > 425) & (yy < 960) & (xx > 285) & (xx < 600))
    a = mix(a, w, rgb(h - 16, s * 0.68, v))
    return Image.fromarray((a * 255).clip(0, 255).astype(np.uint8))


if __name__ == "__main__":
    recolor(Image.open(sys.argv[1])).save(HERE / "out" / "yui" / "base.png")
