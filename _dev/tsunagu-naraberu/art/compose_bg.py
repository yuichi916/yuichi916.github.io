"""選んだ背景を仕上げて assets/tsunagu-naraberu/bg/ に書き出す。灰でできた子（ナナシ）の絵も、ユイの絵から作る。
使い方: python compose_bg.py
- 割れた空（sky_break_asagi / sky_break_akane）: 輪の中に、さかさの町を入れる
- 最上階（asagi_attic）: 丸い窓をれんがでふさぎ、1 つだけ外す
"""
import pathlib
import random

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter

HERE = pathlib.Path(__file__).parent
SRC = HERE / "out" / "bg"
GAME = HERE.parents[2] / "assets" / "tsunagu-naraberu"
DEST = GAME / "bg"
PICK = {
    "akane_dusk": "akane_dusk_1", "akane_roof": "akane_roof_0", "akane_tower": "akane_tower_0", "akane_home": "akane_home_2",
    "asagi_town": "asagi_town_1", "asagi_tide": "asagi_tide_3", "asagi_library": "asagi_library_2", "asagi_over": "asagi_over_1",
    "awai_bridge": "awai_bridge_0", "awai_shop": "awai_shop_3", "awai_clock": "awai_clock_3",
    "gray_storm": "gray_storm_1", "bridge_star": "bridge_star_1", "dawn_open": "dawn_open_2",
}


def load(name):
    return Image.open(SRC / f"{name}.png").convert("RGB")


def save(img, name, q=80):
    DEST.mkdir(parents=True, exist_ok=True)
    img.save(DEST / f"{name}.webp", "WEBP", quality=q, method=6)
    print(name, (DEST / f"{name}.webp").stat().st_size // 1024, "KB", flush=True)


def circle_mask(size, c, r, blur):
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).ellipse([c[0] - r, c[1] - r, c[0] + r, c[1] + r], fill=255)
    return m.filter(ImageFilter.GaussianBlur(blur))


def sky_break(town, tint):
    """雲が割れた輪の中に、空の向こうの町をさかさに"""
    base = load("sky_break_0")
    c, r = (672, 372), 338
    t = load(town).transpose(Image.ROTATE_180)
    t = t.resize((1120, 640), Image.LANCZOS)
    layer = Image.new("RGB", base.size)
    layer.paste(t, (c[0] - 560, c[1] - 320))
    haze = Image.new("RGB", base.size, tint)
    layer = Image.blend(ImageEnhance.Brightness(layer).enhance(1.18), haze, 0.14)
    out = Image.composite(layer, base, circle_mask(base.size, c, r, 26))
    # 輪のふちの光を上に足す
    rim = ImageChops.subtract(circle_mask(base.size, c, r + 12, 14), circle_mask(base.size, c, r - 18, 18))
    out = ImageChops.screen(out, Image.composite(Image.new("RGB", base.size, (190, 170, 255)), Image.new("RGB", base.size), rim.point(lambda v: int(v * 0.75))))
    return out


def attic():
    """丸い窓をれんがでふさぐ（1 つだけ外れていて、橙の光がもれる）"""
    base = load("asagi_attic_2")
    c, r = (672, 398), 118
    rnd = random.Random(7)
    bricks = Image.new("RGB", base.size, (24, 30, 44))
    d = ImageDraw.Draw(bricks)
    w, h = 46, 21
    hole = None
    for row, y in enumerate(range(c[1] - r - h, c[1] + r + h, h)):
        off = 0 if row % 2 else -w // 2
        for x in range(c[0] - r - w + off, c[0] + r + w, w):
            k = rnd.uniform(0.75, 1.15)
            col = tuple(int(v * k) for v in (62, 78, 98))
            box = [x + 2, y + 2, x + w - 2, y + h - 2]
            d.rounded_rectangle(box, 3, fill=col)
            d.line([box[0] + 2, box[1] + 2, box[2] - 2, box[1] + 2], fill=tuple(min(255, int(v * 1.25)) for v in col))
            if hole is None and row == 4 and x <= c[0] + 18 < x + w:
                hole = box
    d.rectangle(hole, fill=(255, 214, 150))
    shade = circle_mask(base.size, c, r - 12, 34).point(lambda v: 110 + int(v * 0.55))
    bricks = ImageChops.multiply(bricks, Image.merge("RGB", [shade] * 3))
    ImageDraw.Draw(bricks).rectangle(hole, fill=(255, 220, 160))
    out = Image.composite(bricks, base, circle_mask(base.size, c, r, 2))
    glow = Image.new("RGB", base.size)
    gd = ImageDraw.Draw(glow)
    hx, hy = (hole[0] + hole[2]) // 2, (hole[1] + hole[3]) // 2
    gd.ellipse([hx - 34, hy - 26, hx + 34, hy + 26], fill=(150, 96, 40))
    gd.polygon([(hx - 10, hy), (hx + 10, hy), (hx - 150, 700), (hx - 270, 700)], fill=(64, 42, 20))
    glow = glow.filter(ImageFilter.GaussianBlur(26))
    return ImageChops.screen(out, glow)


def nanashi():
    """灰の子: ユイの絵の色をぬき、下を灰の粒にほどく"""
    src, dst = GAME / "chara" / "yui", GAME / "chara" / "nanashi"
    dst.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(3)
    for p in sorted(src.glob("*.webp")):
        if p.name == "cutin.webp":
            continue
        a = np.asarray(Image.open(p).convert("RGBA")).astype(np.float32)
        lum = a[..., :3] @ np.array([0.3, 0.59, 0.11], np.float32)
        t = np.clip(lum / 255, 0, 1) ** 1.25
        rgb = np.stack([22 + t * 138, 22 + t * 140, 32 + t * 156], axis=-1)
        sat = a[..., :3].max(axis=-1) - a[..., :3].min(axis=-1)
        eye = np.clip((sat - 90) / 120, 0, 1)[..., None] * 0.22     # 色の名残をわずかに
        rgb = rgb * (1 - eye) + a[..., :3] * eye
        h, w = lum.shape
        cell = max(3, h // 150)
        noise = np.kron(rng.random((h // cell + 1, w // cell + 1)), np.ones((cell, cell)))[:h, :w]
        fade = np.clip((np.arange(h) / h - 0.58) / 0.42, 0, 1)[:, None]
        al = a[..., 3] * np.where(noise < fade * 1.05, 0, 1)
        Image.fromarray(np.dstack([rgb, al]).clip(0, 255).astype(np.uint8), "RGBA").save(dst / p.name, "WEBP", quality=84, method=6)
    print("nanashi", len(list(dst.glob("*.webp"))), flush=True)


if __name__ == "__main__":
    for name, src in PICK.items():
        save(load(src), name)
    save(sky_break("asagi_over_1", (60, 120, 200)), "sky_break_asagi", 82)
    save(sky_break("akane_dusk_1", (220, 120, 110)), "sky_break_akane", 82)
    save(attic(), "asagi_attic")
    nanashi()
