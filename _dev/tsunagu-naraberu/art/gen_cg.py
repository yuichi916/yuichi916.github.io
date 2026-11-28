"""物語の一枚絵（イベント CG、1344x768）。キャラの外見は common.LOOK、色はスタイルブック（茜＝珊瑚・橙、浅葱＝青緑・藍、あわい＝薄紫）。
使い方:
  python gen_cg.py scene <id> [n=4] [seed0=9000]   1 枚の絵として txt2img（2 人以上は Forge Couple で左右に分ける）→ out/cg/<id>_s<k>.png
  python gen_cg.py layer <name> [n=4] [seed0=9100] 重ねる用のキャラ・空の町（白い背景）→ out/cg/layer_<name>_<k>.png
  python gen_cg.py compose <id> [n=3] [den=0.5] [seed0=9200]
                                                   背景＋さかさの町＋キャラを重ねて img2img で 1 枚の絵に → out/cg/<id>_c<k>.png
  python gen_cg.py final <id> <file>               選んだ候補を assets/tsunagu-naraberu/cg/<id>.webp に（q82、200KB 以下）
文字は入れない（ネガティブに text 類）。
"""
import json, pathlib, sys
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

from common import LOOK as _LOOK, NEG, b64png, post

# 「coral」はサンゴ礁が描かれる（11/28 の試しで背景がサンゴ礁になった）→ 一枚絵では色の名前に言いかえる
LOOK = {k: v.replace("coral hoodie", "salmon pink hoodie, open hoodie, white t-shirt with yellow star print").replace("coral", "salmon pink") for k, v in _LOOK.items()}

HERE = pathlib.Path(__file__).parent
OUT = HERE / "out" / "cg"
GAME = HERE.parents[2] / "assets" / "tsunagu-naraberu"
BG = GAME / "bg"
DEST = GAME / "cg"
W, H = 1344, 768
Q = ("masterpiece, best quality, amazing quality, very aesthetic, anime style, anime coloring, soft shading, thick outline, "
     "beautiful lighting, detailed background, cinematic composition")
NEG_CG = (NEG.replace("multiple girls, multiple views, frame, border, dark background, sticker, outline, white outline, yellow outline, outer glow",
                      "multiple views, frame, border, sticker")
          + ", japanese text, english text, letters, sign, speech bubble, username, cropped head, extra legs, fused bodies, merged characters, "
            "mismatched eye colors, slit pupils, heart-shaped pupils, star-shaped pupils, symbol-shaped pupils, sparkling eyes")
HINATA = "1girl, " + LOOK["hinata"]
RIN = "1girl, " + LOOK["rin"]
YUI = "1girl, " + LOOK["yui"]

SCENES = {
    # 1 人: 普通の txt2img
    "cg_town_h": {"prompt": f"{Q}, 1girl, solo, {LOOK['hinata']}, (from behind:1.3), (looking up:1.3), standing on wooden rooftop at night, "
                             "full body, small figure, wind, hair blowing, (upside-down town hanging in the sky:1.3), (inverted city above:1.2), "
                             "teal roofs and blue stone towers hanging downward from the sky, warm orange tiled roofs below, paper lanterns, "
                             "glowing colorful orbs falling like rain between the two towns, warm orange and teal light, starry indigo sky, wide shot, fantasy"},
    "cg_town_r": {"prompt": f"{Q}, 1girl, solo, {LOOK['rin']}, (from behind:1.2), from side, (looking up:1.3), standing by the sea at night, "
                             "shallow tide water on stone pavement, reflections, blue stone buildings, teal lanterns, full body, small figure, "
                             "(upside-down town hanging in the sky:1.3), (inverted city above:1.2), warm orange tiled roofs and paper lanterns hanging downward from the sky, "
                             "glowing colorful square tiles floating up, warm orange and teal light, starry sky, wide shot, fantasy"},
    "cg_yui": {"prompt": f"{Q}, 1girl, solo, {LOOK['yui']}, white hooded jacket, bare hands, (mischievous smile:1.3), (smug:1.1), closed mouth, looking at viewer, "
                          "leaning forward, (index finger on own lips:1.1), upper body, close-up, inside a small cozy round shop full of lost things, shelves with umbrellas, toys, "
                          "buttons and letters, hanging lamps, (lavender light:1.2), purple ambient light, round window with pale starry void, depth of field, fantasy",
               "neg": ", gloves, black gloves, fur trim, fur-trimmed hood, coat, red hair, blonde hair"},
    # 2 人以上: Forge Couple（1 行目＝全体、以降＝左から順の領域）
    "cg_bridge": {"couple": [
        f"{Q}, 2girls, side by side, standing on a narrow ancient stone bridge crossing an endless starry sky, milky way, stars reflected below, "
        "(reaching out to each other:1.2), hands almost touching, full body, side view, left half warm orange-pink light, right half teal light, night, fantasy",
        f"{HINATA}, open mouth smile, reaching out, outstretched arm, facing right, warm light",
        f"{RIN}, gentle smile, reaching out, outstretched arm, facing left, teal light"]},
    "cg_end": {"couple": [
        f"{Q}, 3girls, festival at night, crowd of paper lanterns in warm orange and teal blue mixing in the air, lantern light, "
        "streams of colorful light, joyful, laughing, cowboy shot, standing together, confetti, fireworks, orange and teal and lavender, fantasy",
        f"{HINATA}, (open mouth smile:1.2), arm up, cheering, happy",
        f"{YUI}, (happy:1.2), smile, holding a lantern, looking at viewer",
        f"{RIN}, smile, blush, happy, holding a teal lantern"]},
}


# 重ねる用の人（白い背景で 1 人ずつ作る。1 枚に 2 人を描かせると色が混ざる＝スタイルブックの決まり）
LAYER_HEAD = "masterpiece, best quality, amazing quality, anime style, 1girl, solo, teenage, simple background, white background, soft shading, thick outline"
LAYERS = {
    "h_back": f"{LAYER_HEAD}, {LOOK['hinata']}, (from behind:1.4), (back view:1.2), facing away, (looking up:1.3), full body, standing, wind, hair blowing, hands at sides",
    "r_back": f"{LAYER_HEAD}, {LOOK['rin']}, (from behind:1.3), (three-quarter back view:1.1), facing away, (looking up:1.3), full body, standing, wind, hair blowing, hand on own chest",
    "y_close": f"{LAYER_HEAD}, {LOOK['yui']}, (mischievous smile:1.3), smug, closed mouth, looking at viewer, (leaning forward:1.2), (index finger raised:1.1), hand up, upper body, cowboy shot",
    "h_reach": f"{LAYER_HEAD}, {LOOK['hinata']}, (from side:1.3), (profile:1.1), facing right, (reaching out:1.3), (outstretched arm:1.3), open mouth smile, full body, standing, wind, hair blowing",
    "r_reach": f"{LAYER_HEAD}, {LOOK['rin']}, (from side:1.3), (profile:1.1), facing left, (reaching out:1.3), (outstretched arm:1.3), gentle smile, full body, standing, wind, hair blowing",
    "h_joy": f"{LAYER_HEAD}, {LOOK['hinata']}, (open mouth smile:1.3), (arm up:1.2), cheering, happy, looking at viewer, cowboy shot, upper body",
    "y_joy": f"{LAYER_HEAD}, {LOOK['yui']}, (teal and orange striped scarf:1.3), white hooded jacket, (happy:1.2), (smile:1.2), open mouth, holding a glowing round lantern with both hands, looking at viewer, cowboy shot, upper body",
    "r_joy": f"{LAYER_HEAD}, {LOOK['rin']}, (smile:1.3), blush, happy, (holding a glowing blue lantern:1.2), lantern, looking at viewer, cowboy shot, upper body",
}
LAYER_NEG = NEG + ", cropped, out of frame, multiple girls, speech bubble, breath, cloud, gloves, fur trim"


def layer(name, n, seed0):
    OUT.mkdir(parents=True, exist_ok=True)
    for k in range(n):
        p = {"prompt": LAYERS[name], "negative_prompt": LAYER_NEG + (", cut off feet" if "full body" in LAYERS[name] else ""),
             "width": 832, "height": 1216, "steps": 28, "cfg_scale": 5.5, "sampler_name": "Euler a", "seed": seed0 + k}
        post("txt2img", p)[0].convert("RGB").save(OUT / f"layer_{name}_{k}.png")
        print("layer", name, k, flush=True)


# 新しく作る背景の土台（人なし）。gen_bg.py と同じ書き方
COMMON_BG = ("masterpiece, best quality, amazing quality, very aesthetic, anime background, scenery, no humans, wide shot, "
             "soft shading, painterly, beautiful lighting, depth of field, cohesive color palette")
NEG_BG = ("1girl, 1boy, people, person, character, face, animal, text, watermark, signature, logo, lowres, worst quality, bad quality, "
          "blurry, frame, border, photorealistic, 3d render, modern car, power lines, japanese text, sign, oversaturated")
BASES = {
    "tide": "seaside stone promenade of a blue stone town at night, shallow tide water flooding the stone pavement, mirror reflections on the water, "
            "blue slate stone buildings with teal glass lanterns on the left side, calm sea to the right, (wide open starry night sky:1.3), "
            "(sky occupying the upper half:1.2), glowing colorful square tiles floating up from the water, cool teal and indigo, quiet, fantasy",
    "bridge": "standing view on top of a long narrow ancient stone bridge, (stone pavement of the bridge in the foreground:1.2), low stone parapets, "
              "the bridge stretching far across an endless starry sky, milky way, stars above and stars below, (left side warm orange-pink glow:1.2), "
              "(right side teal glow:1.2), distant tiny town lights on both ends, night, calm, wide shot, fantasy",
    "festival": "night sky festival above a hillside town, countless paper lanterns floating in the air, (warm orange lanterns and teal blue lanterns mixing together:1.3), "
                "streams of colorful light ribbons, fireworks, lavender haze, festival stalls far below, joyful, warm and cool light, fantasy",
}


def base(name, n, seed0):
    OUT.mkdir(parents=True, exist_ok=True)
    for k in range(n):
        p = {"prompt": f"{COMMON_BG}, {BASES[name]}", "negative_prompt": NEG_BG, "width": W, "height": H, "steps": 28, "cfg_scale": 5.0,
             "sampler_name": "Euler a", "seed": seed0 + k}
        post("txt2img", p)[0].convert("RGB").save(OUT / f"base_{name}_{k}.png")
        print("base", name, k, flush=True)


# ---------------------------------------------------------------- 重ねる道具
def bg(name):
    return Image.open(BG / f"{name}.webp").convert("RGB").resize((W, H), Image.LANCZOS)


def smooth(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def sky_town(img, src, top, bottom, darken=1.0, haze=(70, 90, 160), haze_k=0.35):
    """空にさかさの町: src（上から見下ろした町）を 180 度回して、上端 top〜下端 bottom の帯に置き、下へ向かって空に溶かす"""
    t = src.transpose(Image.ROTATE_180).resize((W, bottom - top), Image.LANCZOS)
    t = ImageEnhance.Brightness(t).enhance(darken)
    a = np.asarray(t).astype(np.float32)
    hz = np.linspace(0, 1, a.shape[0])[:, None, None] ** 1.5 * haze_k
    a = a * (1 - hz) + np.array(haze, np.float32) * hz
    out = np.asarray(img).astype(np.float32).copy()
    al = 1 - smooth((np.arange(top, bottom) - (bottom - (bottom - top) * 0.38)) / ((bottom - top) * 0.38))
    out[max(top, 0):bottom] = out[max(top, 0):bottom] * (1 - al[max(-top, 0):, None, None]) + a[max(-top, 0):] * al[max(-top, 0):, None, None]
    return Image.fromarray(out.clip(0, 255).astype(np.uint8))


def particles(img, seed, n, colors, y0, y1, square=False, streak=0, r0=2, r1=5):
    """光の粒（ぼかして足し合わせる）。square=True は四角いタイル、streak は落ちる尾の長さ"""
    rng = np.random.default_rng(seed)
    lay = Image.new("RGB", img.size, (0, 0, 0))
    d = ImageDraw.Draw(lay)
    for _ in range(n):
        x, y = rng.uniform(0, W), rng.uniform(y0, y1)
        r = rng.uniform(r0, r1)
        c = tuple(int(v) for v in colors[rng.integers(len(colors))])
        if streak:
            d.line([x, y - streak * r / 3, x, y], fill=tuple(v // 3 for v in c), width=max(1, int(r * 0.8)))
        if square:
            d.rectangle([x - r, y - r, x + r, y + r], fill=c)
        else:
            d.ellipse([x - r, y - r, x + r, y + r], fill=c)
    glow = lay.filter(ImageFilter.GaussianBlur(6))
    core = lay.filter(ImageFilter.GaussianBlur(0.8))
    a = np.asarray(img).astype(np.float32) / 255
    g = (np.asarray(glow).astype(np.float32) * 1.6 + np.asarray(core).astype(np.float32)) / 255
    return Image.fromarray(((1 - (1 - a) * (1 - np.clip(g, 0, 1))) * 255).astype(np.uint8))


def grade(img, left=None, right=None, k=0.25):
    """左右で光の色を変える（左＝珊瑚、右＝青緑など）。soft light 寄りの乗算"""
    a = np.asarray(img).astype(np.float32) / 255
    x = np.linspace(0, 1, W)[None, :, None]
    col = np.array(left, np.float32) / 255 * (1 - x) + np.array(right, np.float32) / 255 * x
    out = a * (1 - k) + a * col * 2 * k
    return Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8))


def grade_v(img, top, bottom, k=0.25, y0=0.3, y1=0.6):
    """上下で光の色を変える（y0 より上＝top の色、y1 より下＝bottom の色）"""
    a = np.asarray(img).astype(np.float32) / 255
    t = smooth((np.linspace(0, 1, H) - y0) / (y1 - y0))[:, None, None]
    col = np.array(top, np.float32) / 255 * (1 - t) + np.array(bottom, np.float32) / 255 * t
    out = a * (1 - k) + a * col * 2 * k
    return Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8))


def mix_lanterns(img, seed=5, to_h=182, p_left=0.2, p_right=0.8):
    """橙のちょうちん（明るい暖色のかたまり）を、ひとつずつ選んで青緑に。右ほど多く＝2 つの町の色が混ざる"""
    from scipy import ndimage
    a = np.asarray(img).astype(np.float32) / 255
    h, s, v = hsv_np(a)
    lamp = (h >= 15) & (h <= 50) & (s >= 0.45) & (v >= 0.55)
    lab, n = ndimage.label(ndimage.binary_dilation(lamp, iterations=2))
    rng = np.random.default_rng(seed)
    cx = ndimage.center_of_mass(lamp, lab, range(1, n + 1))
    pick = np.zeros(n + 1, bool)
    for i, c in enumerate(cx, 1):
        if not np.isnan(c[1]):
            t = c[1] / W
            pick[i] = rng.random() < p_left + (p_right - p_left) * t
    w = (pick[lab] & lamp).astype(np.float32)
    w = np.asarray(Image.fromarray((w * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1))).astype(np.float32) / 255
    new = rgb_np(np.full_like(h, to_h), s * 0.85, v)
    out = a * (1 - w[..., None]) + new * w[..., None]
    return Image.fromarray((out * 255).clip(0, 255).astype(np.uint8))


def cut(name, k):
    """白い背景の人を切り抜く（isnet-anime）→ RGBA を人の外接矩形で"""
    import export as X
    im = Image.open(OUT / f"layer_{name}_{k}.png").convert("RGB")
    a = X.alpha_of(im)
    r = im.convert("RGBA"); r.putalpha(a)
    r = X.one_piece(r)   # 吐く息・汗など、体から離れた小さなかたまりは捨てる
    return r.crop(r.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())


def light(rgba, mul=(0.7, 0.7, 0.85), rim=None, rim_k=0.6, rim_dir=(0, -1)):
    """人の色を場の光に寄せる: 全体に乗算し、輪郭の rim_dir 側に縁の光"""
    a = np.asarray(rgba).astype(np.float32)
    rgb = a[..., :3] * np.array(mul, np.float32)
    if rim is not None:
        al = a[..., 3] / 255
        sh = np.roll(np.roll(al, -rim_dir[1] * 5, 0), -rim_dir[0] * 5, 1)
        edge = np.clip(al - sh, 0, 1)
        edge = np.asarray(Image.fromarray((edge * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))).astype(np.float32) / 255 * al
        rgb = rgb + edge[..., None] * np.array(rim, np.float32) * rim_k
    return Image.fromarray(np.dstack([rgb.clip(0, 255), a[..., 3]]).astype(np.uint8), "RGBA")


def place(img, rgba, cx, foot, height, flip=False):
    """人を、足もと foot（y）・真ん中 cx・高さ height で置く。置いた矩形を返す"""
    if flip:
        rgba = rgba.transpose(Image.FLIP_LEFT_RIGHT)
    s = height / rgba.height
    r = rgba.resize((round(rgba.width * s), round(height)), Image.LANCZOS)
    x, y = int(cx - r.width / 2), int(foot - r.height)
    base = img.convert("RGB")
    base.paste(r.convert("RGB"), (x, y), r.getchannel("A"))
    PEOPLE.paste(255, (x, y), r.getchannel("A"))   # 人のいる所（あとで下絵に戻す所から外す）
    one = Image.new("L", (W, H), 0); one.paste(255, (x, y), r.getchannel("A")); PERSONS.append(one)
    return base, (x, y, x + r.width, y + r.height), r


PEOPLE = Image.new("L", (W, H), 0)
PERSONS = []   # 置いた順の 1 人ずつの型


def img2img(img, prompt, den, seed, neg=None, mask=None, pad=96, size=(W, H)):
    p = {"init_images": [b64png(img)], "prompt": prompt, "negative_prompt": neg or NEG_CG, "denoising_strength": den,
         "width": size[0], "height": size[1], "steps": 30, "cfg_scale": 5.5, "sampler_name": "Euler a", "seed": seed}
    if mask is not None:
        p.update({"mask": b64png(mask), "inpainting_fill": 1, "inpaint_full_res": True, "inpaint_full_res_padding": pad,
                  "mask_blur": 8, "inpainting_mask_invert": 0})
    return post("img2img", p)[0].convert("RGB")


# ---------------------------------------------------------------- 1 枚ごとの組み立て（PICK = 使う候補）
CORAL, TEAL, AMBER, LAV = (255, 138, 101), (77, 208, 225), (255, 207, 63), (181, 123, 255)
PICK = {"h_back": 0, "r_back": 0, "y_close": 0, "h_reach": 0, "r_reach": 0, "h_joy": 0, "y_joy": 0, "r_joy": 0, "tide": 0, "festival": 0}
PICK_P = OUT / "picks.json"


def picks():
    p = dict(PICK)
    if PICK_P.exists():
        p.update(json.loads(PICK_P.read_text(encoding="utf-8")))
    return p


def rough(cid):
    """重ねただけの下絵（img2img の元）。返り値: 下絵, 人の矩形のリスト"""
    P = picks()
    PEOPLE.paste(0, (0, 0, W, H)); PERSONS.clear()
    if cid == "cg_town_h":
        img = bg("akane_roof")
        img = sky_town(img, Image.open(BG / "asagi_over.webp").convert("RGB"), -60, 270, darken=0.9, haze=(40, 60, 130), haze_k=0.45)
        img = grade_v(img, TEAL, CORAL, 0.3, 0.3, 0.62)   # 上＝浅葱の青緑、下＝茜の珊瑚
        img = particles(img, 11, 160, [CORAL, TEAL, AMBER, LAV], 140, 640, streak=6)
        h = light(cut("h_back", P["h_back"]), mul=(0.6, 0.58, 0.72), rim=TEAL, rim_k=0.7, rim_dir=(0, -1))
        img, box, _ = place(img, h, 930, 748, 440)
        return img, [box]
    if cid == "cg_town_r":
        img = Image.open(OUT / f"base_tide_{P['tide']}.png").convert("RGB")
        img = sky_town(img, Image.open(BG / "akane_dusk.webp").convert("RGB"), -30, 290, darken=0.8, haze=(60, 50, 110))
        img = grade_v(img, (255, 165, 80), TEAL, 0.3, 0.22, 0.5)   # 空の茜町を橙へ（夕焼けの赤紫を寄せる）、下は浅葱の青緑
        img = particles(img, 12, 70, [CORAL, TEAL, AMBER, LAV], 200, 700, square=True, r0=3, r1=7)
        img = particles(img, 13, 90, [CORAL, AMBER, TEAL], 120, 520, streak=5)
        r = light(cut("r_back", P["r_back"]), mul=(0.6, 0.66, 0.8), rim=CORAL, rim_k=0.6, rim_dir=(0, -1))
        img, box, rr = place(img, r, 470, 690, 430)
        # 水面の映り込み（さかさ・薄く）
        ref = rr.transpose(Image.FLIP_TOP_BOTTOM).filter(ImageFilter.GaussianBlur(2.5))
        ra = np.asarray(ref).astype(np.float32); ra[..., 3] *= 0.32
        ref = Image.fromarray(ra.astype(np.uint8), "RGBA")
        img.paste(ref.convert("RGB"), (box[0], box[3] - 6), ref.getchannel("A"))
        return img, [box]
    if cid == "cg_yui":
        img = ImageEnhance.Brightness(bg("awai_shop")).enhance(0.9).filter(ImageFilter.GaussianBlur(1.2))
        y = light(cut("y_close", P["y_close"]), mul=(0.95, 0.9, 1.0), rim=LAV, rim_k=0.5, rim_dir=(1, -1))
        img, box, _ = place(img, y, 640, 840, 900)
        return img, [box]
    if cid == "cg_bridge":
        img = grade(Image.open(OUT / f"base_bridge_{P.get('bridge', 0)}.png").convert("RGB"), CORAL, TEAL, 0.28)
        h = light(cut("h_reach", P["h_reach"]), mul=(0.85, 0.75, 0.75), rim=CORAL, rim_k=0.6, rim_dir=(-1, 0))
        r = light(cut("r_reach", P["r_reach"]), mul=(0.68, 0.8, 0.88), rim=TEAL, rim_k=0.6, rim_dir=(1, 0))
        foot, ht = P.get("bridge_foot", 720), P.get("bridge_h", 500)
        hs, rs = ht / h.height, ht * 0.97 / r.height
        gap = P.get("bridge_gap", 18)   # 手の先のすき間（届きそうで届かない＝題名の一枚絵と同じ）
        img, b1, _ = place(img, h, W / 2 - gap / 2 - h.width * hs / 2, foot, ht)
        img, b2, _ = place(img, r, W / 2 + gap / 2 + r.width * rs / 2, foot, ht * 0.97)
        return img, [b1, b2]
    if cid == "cg_end":
        img = Image.open(OUT / f"base_festival_{P['festival']}.png").convert("RGB")
        img = mix_lanterns(img)   # 生成ではちょうちんが橙ばかりだった → 青緑を混ぜる
        img = particles(img, 14, 120, [CORAL, TEAL, AMBER, LAV], 0, 600)
        r = light(cut("r_joy", P["r_joy"]), mul=(0.8, 0.88, 0.95), rim=TEAL, rim_k=0.5, rim_dir=(1, -1))
        h = light(cut("h_joy", P["h_joy"]), mul=(0.95, 0.85, 0.8), rim=CORAL, rim_k=0.5, rim_dir=(-1, -1))
        yl = cut("y_joy", P["y_joy"])
        # 生成では髪の片側が赤橙になる → 立ち絵（recolor_yui.py）と同じく珊瑚へ。上 45%（髪）だけ
        ya = np.asarray(yl).astype(np.float32)
        hm = np.zeros(ya.shape[:2], np.float32); hm[: int(ya.shape[0] * 0.45)] = 1
        yrgb = hue_move(Image.fromarray(ya[..., :3].astype(np.uint8)), hm, 2, 30, -4, 0.55, 0.68, rel=True, v_mul=1.02)
        yl = Image.fromarray(np.dstack([np.asarray(yrgb), ya[..., 3]]).astype(np.uint8), "RGBA")
        y = light(yl, mul=(0.92, 0.88, 0.95), rim=LAV, rim_k=0.5, rim_dir=(0, -1))
        img, b3, _ = place(img, r, 1060, 800, 640)
        img, b1, _ = place(img, h, 290, 800, 650)
        img, b2, _ = place(img, y, 672, 820, 690)
        return img, [b1, b2, b3]
    raise KeyError(cid)


UNIFY = {
    "cg_town_h": f"{Q}, 1girl, solo, {LOOK['hinata']}, from behind, looking up, standing on a wooden rooftop at night, full body, "
                 "a town of blue stone buildings and teal lights hanging upside down in the sky, warm orange town lights below, "
                 "glowing colorful orbs falling like gentle rain, starry indigo sky, wide shot, fantasy",
    "cg_town_r": f"{Q}, 1girl, solo, {LOOK['rin']}, from behind, looking up, standing in shallow water at night, reflection, full body, "
                 "blue stone town with teal lanterns, a warm orange town with paper lanterns hanging upside down in the sky, "
                 "glowing colorful square tiles floating up, starry sky, wide shot, fantasy",
    "cg_yui": f"{Q}, 1girl, solo, {LOOK['yui']}, mischievous smile, smug, looking at viewer, leaning forward, upper body, "
              "inside a small round shop full of lost things, shelves, hanging lamps, lavender light, depth of field, fantasy",
    "cg_bridge": f"{Q}, 2girls, {LOOK['hinata']}, {LOOK['rin']}, two girls reaching out to each other on an ancient stone bridge, "
                 "hands almost touching, starry night sky, milky way, warm orange-pink light on the left, teal light on the right, full body, fantasy",
    "cg_end": f"{Q}, 3girls, festival at night, paper lanterns in warm orange and teal blue mixing, joyful, smile, cowboy shot, "
              "streams of colorful light, fireworks, lavender haze, fantasy",
}


KEEP_TOP = {"cg_town_h": (230, 330), "cg_town_r": (200, 330)}   # 下絵のまま残す空の帯（y0 まで全部、y1 で 0）
PASS2 = {"cg_town_h": 0.22}


def compose(cid, n, den, seed0):
    OUT.mkdir(parents=True, exist_ok=True)
    img, boxes = rough(cid)
    img.save(OUT / f"{cid}_rough.png")
    neg = NEG_CG + (", multiple girls, 2girls" if cid in ("cg_town_h", "cg_town_r", "cg_yui") else "")
    for k in range(n):
        out = img2img(img, UNIFY[cid], den, seed0 + k, neg=neg)
        if cid in KEEP_TOP:
            # さかさの町は img2img で模様に化ける（0.45 で町の形が消えた）→ 空の帯は下絵に戻し、弱い 2 回目でなじませる
            y0, y1 = KEEP_TOP[cid]
            m = np.clip((y1 - np.arange(H)) / (y1 - y0), 0, 1)[:, None, None]
            pm = np.asarray(PEOPLE.filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.GaussianBlur(8))).astype(np.float32)[..., None] / 255
            m = m * (1 - pm)
            out = Image.fromarray((np.asarray(img).astype(np.float32) * m + np.asarray(out).astype(np.float32) * (1 - m)).astype(np.uint8))
            if cid in PASS2:   # 茜町（さかさ）は 0.22 でも雲に化けた（11/28）→ 浅葱町だけ 2 回目をかける
                out = img2img(out, UNIFY[cid], PASS2[cid], seed0 + k, neg=neg)
        out.save(OUT / f"{cid}_c{k}.png")
        print(cid, "compose", k, flush=True)
    (OUT / f"{cid}_compose_meta.json").write_text(json.dumps({"picks": picks(), "den": den, "seed0": seed0, "prompt": UNIFY[cid], "boxes": boxes}, indent=1), encoding="utf-8")


# ---------------------------------------------------------------- ユイの一枚絵の仕上げ（立ち絵と同じ色の決まりに寄せる）
def hsv_np(a):
    mx, mn = a.max(2), a.min(2)
    d = mx - mn
    dd = np.where(d > 1e-6, d, 1)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    h = np.where(mx == r, ((g - b) / dd) % 6, np.where(mx == g, (b - r) / dd + 2, (r - g) / dd + 4)) * 60
    return h, np.where(mx > 0, d / np.where(mx > 0, mx, 1), 0), mx


def rgb_np(h, s, v):
    c = v * s
    hp = (h % 360) / 60
    x = c * (1 - np.abs(hp % 2 - 1))
    z = np.zeros_like(c)
    k = hp.astype(int) % 6
    m = v - c
    return np.stack([np.choose(k, [c, x, z, z, x, c]) + m, np.choose(k, [x, c, c, x, z, z]) + m, np.choose(k, [z, z, x, c, c, x]) + m], 2)


def ellipse_mask(box, blur=3):
    m = Image.new("L", (W, H), 0)
    ImageDraw.Draw(m).ellipse(box, fill=255)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(blur))).astype(np.float32) / 255


def hue_move(img, mask, h0, h1, to, s_min=0.25, s_mul=1.0, rel=False, v_mul=1.0):
    """mask の中で、色相 h0〜h1・彩度 s_min 以上の画素の色相を to へ（rel=True なら to だけずらす）。明るさと陰影はそのまま"""
    a = np.asarray(img).astype(np.float32) / 255
    h, s, v = hsv_np(a)
    sel = ((h >= h0) & (h <= h1) & (s >= s_min)).astype(np.float32)
    sel = np.asarray(Image.fromarray((sel * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))).astype(np.float32) / 255
    w = sel * mask
    nh = h + to if rel else np.full_like(h, to)
    new = rgb_np(nh, np.clip(s * s_mul, 0, 1), np.clip(v * v_mul, 0, 1))
    out = a * (1 - w[..., None]) + new * w[..., None]
    return Image.fromarray((out * 255).clip(0, 255).astype(np.uint8))


def scarf_stripes(img, zone, to_h=178, to_s=0.6):
    """マフラーの白いしまを水色に: 橙のしま（色相 8〜45・彩度 0.45 以上）を半径 12px で閉じた内側にある、白っぽい画素だけ。
    しまの外（パーカーの白）は閉じても入らない。inpaint（0.6/0.85）では白いしまが残った"""
    from scipy import ndimage
    a = np.asarray(img).astype(np.float32) / 255
    h, s, v = hsv_np(a)
    z = ellipse_mask(zone, 0) > 0.5
    orange = (h >= 8) & (h <= 45) & (s >= 0.45) & z
    yy, xx = np.mgrid[-12:13, -12:13]
    closed = ndimage.binary_closing(orange, structure=(xx * xx + yy * yy) <= 144, iterations=1)
    r_b = (a[..., 0] - a[..., 2]) * 255
    skin = ndimage.binary_dilation((r_b > 32) & (a[..., 0] > 0.7) & ~orange, iterations=5)   # 手（肌）は変えない（11/28 指が水色になった）
    cream = closed & ~orange & ~skin & (s < 0.2) & (v > 0.55)
    w = np.asarray(Image.fromarray((cream * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))).astype(np.float32) / 255
    new = rgb_np(np.full_like(h, to_h), np.full_like(s, to_s), v * 0.9)
    out = a * (1 - w[..., None]) + new * w[..., None]
    return Image.fromarray((out * 255).clip(0, 255).astype(np.uint8))


def fix_yui_color(src, out, eyeL, eyeR, hair, scarf):
    img = Image.open(OUT / src).convert("RGB")
    im = scarf_stripes(img, scarf)
    im = hue_move(im, ellipse_mask(eyeL), 150, 205, 30, 0.2, 1.15, v_mul=1.35)
    im = hue_move(im, ellipse_mask(eyeR), 8, 50, 178, 0.5)
    im = hue_move(im, ellipse_mask(hair, 12), 18, 45, -14, 0.5, 0.85, rel=True)
    im.save(OUT / out)
    print("fix_yui_color", out, flush=True)


def fix_yui(src, out, eyeL, eyeR, hair, scarf, hand, seed=9500, n=3, den=0.9):
    """eyeL/eyeR: 見る人の左右の目の楕円、hair: 橙の髪の側の楕円、scarf: マフラーの楕円（手の肌色は外す）。
    1) マフラーを橙×水色のしまに inpaint  2) 目の色を立ち絵と同じ（左＝琥珀、右＝水色）に  3) 橙の髪とマフラーを珊瑚へ"""
    img = Image.open(OUT / src).convert("RGB")
    a = np.asarray(img).astype(np.float32)
    # 手は楕円で外す（肌の色で外すと、白っぽいしまも肌とみなされて残った）
    sm = ellipse_mask(scarf, 0) * (1 - ellipse_mask(hand, 4))
    smask = Image.fromarray((sm * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))
    prompt = f"{Q}, 1girl, solo, {LOOK['yui']}, (orange and teal striped scarf:1.5), (teal stripes:1.3), mischievous smile, finger to lips"
    for k in range(n):
        im = img2img(img, prompt, den, seed + k, mask=smask, pad=64, size=(768, 768), neg=NEG_CG + ", white stripes, cream stripes")
        im = hue_move(im, ellipse_mask(eyeL), 150, 205, 30, 0.2, 1.15, v_mul=1.35)
        im = hue_move(im, ellipse_mask(eyeR), 8, 50, 178, 0.5)
        im = hue_move(im, ellipse_mask(hair, 12), 18, 45, -14, 0.5, 0.85, rel=True)
        im.save(OUT / f"{out}_{k}.png")
        print("fix_yui", k, flush=True)


# ---------------------------------------------------------------- 仕上げの部分描き直し（選んだ候補の小さなまちがいを inpaint で）
RIN_HEAD = f"{Q}, 1girl, solo, {LOOK['rin']}, (light cyan hair:1.2), (square hair ornament:1.3), (rectangular hairclip:1.2), from side, profile"
FIXES = {
    # 一枚の絵に 2 人の外見を並べたので、りんの髪飾りがひなたの星になった・髪が濃い青緑になった
    "cg_bridge": [
        {"box": (800, 232, 928, 365), "prompt": RIN_HEAD, "den": 0.55, "neg": ", star hair ornament, star, dark hair, teal hair"},
        # 袖とフードに星の柄が出た（立ち絵の星は T シャツの胸だけ）
        {"box": (490, 333, 545, 385), "prompt": f"{Q}, 1girl, solo, plain salmon pink hoodie sleeve", "den": 0.75, "neg": ", star, star print"},
        {"box": (410, 368, 468, 425), "prompt": f"{Q}, 1girl, solo, plain salmon pink hoodie", "den": 0.75, "neg": ", star, star print"},
        # 1 回目で髪飾りが X の形（文字に見える）になった → 飾りのまわりだけ、四角い髪留めに
        {"box": (846, 228, 902, 282), "prompt": f"{Q}, 1girl, solo, light cyan hair, (rectangular hairclip:1.4), (block hairclip:1.2), hair ornament", "den": 0.7,
         "neg": ", x hair ornament, cross, x, star, letter"},
    ],
}


def fix(cid, src, out, only=None):
    img = Image.open(OUT / src).convert("RGB")
    for i, e in enumerate(FIXES[cid]):
        if only is not None and i not in only:
            continue
        m = Image.new("L", (W, H), 0)
        ImageDraw.Draw(m).ellipse(e["box"], fill=255)
        m = m.filter(ImageFilter.GaussianBlur(4))
        img = img2img(img, e["prompt"], e["den"], 9600 + i, neg=NEG_CG + e.get("neg", ""), mask=m, pad=e.get("pad", 80), size=e.get("size", (768, 768)))
        print(cid, "fix", i, flush=True)
    img.save(OUT / out)
    print(OUT / out, flush=True)


# 1 人ずつ、その人だけの言葉で描き直す（全体に 1 つの言葉で img2img すると、ひなたの星の髪飾りが玉に、ユイの髪がお団子になった）
PERSON_PROMPT = {
    "cg_end": [   # rough() で置いた順: りん, ひなた, ユイ
        f"{Q}, 1girl, solo, {LOOK['rin']}, (square hair ornament:1.2), smile, blush, holding a glowing blue lantern, festival at night, lantern light",
        f"{Q}, 1girl, solo, {LOOK['hinata']}, (star hair ornament:1.3), open mouth smile, arm up, cheering, festival at night, lantern light",
        f"{Q}, 1girl, solo, {LOOK['yui']}, (teal and orange striped scarf:1.2), open mouth smile, holding a glowing orange lantern, festival at night, lantern light",
    ],
}


def regions(cid, n, den, seed0):
    from scipy import ndimage
    img, boxes = rough(cid)
    img.save(OUT / f"{cid}_rough.png")
    masks = [np.asarray(p).astype(np.float32) / 255 for p in PERSONS]
    for k in range(n):
        out = img
        for i, prompt in enumerate(PERSON_PROMPT[cid]):
            vis = masks[i].copy()
            for later in masks[i + 1:]:
                vis *= 1 - later
            vb = ndimage.binary_dilation(vis > 0.5, iterations=10)
            m = Image.fromarray((vb * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))
            x0, y0, x1, y1 = m.getbbox()
            asp = (y1 - y0) / max(1, x1 - x0)
            size = (704, int(min(1216, max(512, round(704 * asp / 64) * 64))))
            out = img2img(out, prompt, den, seed0 + 10 * k + i, neg=NEG_CG + ", multiple girls", mask=m, pad=40, size=size)
            print(cid, "region", k, i, flush=True)
        out.save(OUT / f"{cid}_r{k}.png")


def rin_hair(src, out, zone):
    """りんの髪を立ち絵の薄いシアンへ（2 人を 1 枚に描くと濃い青になる）。zone の楕円の中の、明るい青の大きなかたまりだけ"""
    from scipy import ndimage
    im = Image.open(OUT / src).convert("RGB")
    a = np.asarray(im).astype(np.float32) / 255
    h, s, v = hsv_np(a)
    hair = (v > 0.6) & (h > 180) & (h < 235) & (s > 0.3) & (ellipse_mask(zone, 0) > 0.5)
    lab, n = ndimage.label(hair)
    area = np.bincount(lab.ravel()); area[0] = 0
    keep = ndimage.binary_closing(np.isin(lab, np.nonzero(area >= 400)[0]), iterations=2)
    m = np.asarray(Image.fromarray((keep * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32) / 255
    hue_move(im, m, 180, 235, 192, 0.3, 0.72, v_mul=1.18).save(OUT / out)
    print(OUT / out, flush=True)


def couple_args(direction="Horizontal"):
    return {"Forge Couple": {"args": [True, True, "Basic", "", direction, "First Line", 0.5, [], "{ }", False, True, None, False, 0.75, None, None, None]}}


def scene(cid, n, seed0):
    OUT.mkdir(parents=True, exist_ok=True)
    sc = SCENES[cid]
    for k in range(n):
        p = {"negative_prompt": NEG_CG, "width": W, "height": H, "steps": 30, "cfg_scale": 5.5, "sampler_name": "Euler a", "seed": seed0 + k}
        if "couple" in sc:
            p["prompt"] = "\n".join(sc["couple"])
            p["alwayson_scripts"] = couple_args()
        else:
            p["prompt"] = sc["prompt"]
            p["negative_prompt"] += ", multiple girls, 2girls" + sc.get("neg", "")
        post("txt2img", p)[0].convert("RGB").save(OUT / f"{cid}_s{k}.png")
        print(cid, "scene", k, flush=True)
    (OUT / f"{cid}_scene_meta.json").write_text(json.dumps({"scene": sc, "neg": NEG_CG, "seed0": seed0}, ensure_ascii=False, indent=1), encoding="utf-8")


def final(cid, name):
    DEST.mkdir(parents=True, exist_ok=True)
    im = Image.open(OUT / name).convert("RGB")
    if im.size != (W, H):
        im = im.resize((W, H), Image.LANCZOS)
    q = 82
    while True:
        im.save(DEST / f"{cid}.webp", "WEBP", quality=q, method=6)
        kb = (DEST / f"{cid}.webp").stat().st_size / 1024
        if kb <= 200 or q <= 60:
            break
        q -= 4
    print(cid, name, f"q{q}", f"{kb:.0f}KB", flush=True)


if __name__ == "__main__":
    cmd, cid = sys.argv[1], sys.argv[2]
    if cmd == "scene":
        for c in (SCENES if cid == "all" else cid.split(",")):
            scene(c, int(sys.argv[3]) if len(sys.argv) > 3 else 4, int(sys.argv[4]) if len(sys.argv) > 4 else 9000)
    elif cmd == "rough":
        for c in cid.split(","):
            rough(c)[0].save(OUT / f"{c}_rough.png"); print(OUT / f"{c}_rough.png")
    elif cmd == "compose":
        for c in cid.split(","):
            compose(c, int(sys.argv[3]) if len(sys.argv) > 3 else 3, float(sys.argv[4]) if len(sys.argv) > 4 else 0.5,
                    int(sys.argv[5]) if len(sys.argv) > 5 else 9200)
    elif cmd == "fixyui":   # python gen_cg.py fixyui cg_yui_s1.png  （座標は 11/28 に選んだ s1 のもの）
        fix_yui(cid, "cg_yui_f", eyeL=(655, 308, 712, 350), eyeR=(770, 300, 820, 336), hair=(700, 20, 960, 640), scarf=(600, 345, 840, 640), hand=(662, 372, 792, 612))
    elif cmd == "fixyui2":  # inpaint なし（色の決まりだけ寄せる）
        fix_yui_color(cid, "cg_yui_g.png", eyeL=(655, 308, 712, 350), eyeR=(770, 300, 820, 336), hair=(700, 20, 960, 640), scarf=(600, 345, 840, 640))
    elif cmd == "fix":   # python gen_cg.py fix cg_bridge cg_bridge_c1.png cg_bridge_f.png [0,1,2]
        fix(cid, sys.argv[3], sys.argv[4], [int(x) for x in sys.argv[5].split(",")] if len(sys.argv) > 5 else None)
    elif cmd == "regions":   # python gen_cg.py regions cg_end 3 0.4
        regions(cid, int(sys.argv[3]) if len(sys.argv) > 3 else 3, float(sys.argv[4]) if len(sys.argv) > 4 else 0.4,
                int(sys.argv[5]) if len(sys.argv) > 5 else 9700)
    elif cmd == "rinhair":   # python gen_cg.py rinhair cg_bridge_f2.png cg_bridge_f3.png 796,222,934,348
        rin_hair(cid, sys.argv[3], tuple(int(x) for x in sys.argv[4].split(",")))
    elif cmd == "base":
        for c in cid.split(","):
            base(c, int(sys.argv[3]) if len(sys.argv) > 3 else 4, int(sys.argv[4]) if len(sys.argv) > 4 else 9300)
    elif cmd == "layer":
        for c in (LAYERS if cid == "all" else cid.split(",")):
            layer(c, int(sys.argv[3]) if len(sys.argv) > 3 else 4, int(sys.argv[4]) if len(sys.argv) > 4 else 9100)
    elif cmd == "final":
        final(cid, sys.argv[3])
