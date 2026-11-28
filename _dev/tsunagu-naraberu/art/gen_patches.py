"""会話の立ち絵のまばたき（目を閉じた顔）と口パク（口のもう一方の形）の小さな差し替え絵。
書き出した立ち絵（assets/.../chara/<id>/<expr>.webp）の上に、決まった矩形で重ねるだけで目（口）だけが変わる。

使い方:
  python gen_patches.py check              書き出しの再現を確かめる（元の絵→export.py と同じ変換→今の webp と比べる）
  python gen_patches.py grid <id|all>      顔の拡大（座標の目盛りつき）→ out/patch/grid_<id>.png。parts.json の矩形を決める用
  python gen_patches.py gen <id|all> [expr|all] [e|m|em] [n=3] [seed0=7000]
                                           目・口を inpaint した候補 → out/patch/<id>/<expr>.<e|m>_<k>.png
  python gen_patches.py build              選んだ候補（out/patch/picks.json、無ければ _0）から差し替え絵と patches.json
  python gen_patches.py qc [id|all]        拡大の確認シート（基本 | 目を閉じた | 口）→ out/patch/qc_<id>.png

parts.json（base.png の画素座標）: {"<id>": {"eyes": [x0,y0,x1,y1], "eyeL"/"eyeR": [...]（任意）, "mouth": [...],
  "<expr>": {同じ形の上書き}, "skip_e": [目を閉じている表情], "skip_m": [...]}}
差し替え絵の透け具合は、ぼかした型（目・口のまわりだけ 1、外へなめらかに 0）× 立ち絵の透け具合。
だから矩形に重ねると、型の内側だけが描き直した絵になり、外は元の立ち絵のまま（つなぎ目が出ない）。
ナナシ（nanashi）はユイの絵から compose_bg.nanashi と同じ色の変換で作る。
"""
import json, pathlib, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

import export as X
from common import common_of, neg_of, LOOK, EXPR, NEG_EXPR, b64png, post

HERE = pathlib.Path(__file__).parent
OUT = HERE / "out" / "patch"
CHARA = X.DEST
IDS = ["hinata", "rin", "momo", "suzu", "yui", "koma", "akari", "shizuku", "akariY", "shizukuY"]
EXPRS = list(EXPR)
PARTS_P = HERE / "parts.json"


def picks_of(cid):
    p = HERE / "out" / cid / "picks.json"
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}


def src_name(cid, ex):
    return picks_of(cid).get(ex, f"{ex}_0.png")


class Exporter:
    """export.py と同じ変換（切り抜き→矩形→リサイズ）を、任意の元の絵にかける"""
    def __init__(self, cid):
        self.cid = cid
        out = HERE / "out" / cid
        base = Image.open(out / "base.png").convert("RGB")
        self.flood = cid in X.HOLES
        if self.flood:
            a = X.flood_rgba(base, X.HOLES[cid]).getchannel("A")
        else:
            a = X.alpha_of(base, X.ERODE.get(cid, 0), X.STICKER_BAND.get(cid, 0))
        self.a = a
        box = X.crop_box(a)
        if cid in X.CROP_BOTTOM:
            box = (box[0], box[1], box[2], min(box[3], X.CROP_BOTTOM[cid]))
        self.box = box
        cw, ch = box[2] - box[0], box[3] - box[1]
        self.size = (round(cw * X.H / ch), X.H)
        self.sx, self.sy = self.size[0] / cw, self.size[1] / ch

    def rgba(self, img):
        img = img.convert("RGB")
        r = X.flood_rgba(img, X.HOLES[self.cid]) if self.flood else X.to_rgba(img, self.a)
        r = r.crop(self.box)
        if self.cid in X.ONE_PIECE:
            r = X.one_piece(r)
        return r.resize(self.size, Image.LANCZOS)

    def mask(self, m):
        """base.png の座標の型（L）を立ち絵の座標へ"""
        return m.crop(self.box).resize(self.size, Image.LANCZOS)

    def to_sprite(self, b):
        x0, y0, x1, y1 = b
        return ((x0 - self.box[0]) * self.sx, (y0 - self.box[1]) * self.sy, (x1 - self.box[0]) * self.sx, (y1 - self.box[1]) * self.sy)


def load_parts():
    return json.loads(PARTS_P.read_text(encoding="utf-8")) if PARTS_P.exists() else {}


def key_of(parts, cid, ex):
    """parts.json に書いた表情のキー。無ければ、同じ元の絵を指す表情のキー"""
    p = parts.get(cid, {})
    if ex in p:
        return ex
    for ex2 in EXPRS:
        if ex2 in p and src_name(cid, ex2) == src_name(cid, ex):
            return ex2
    raise KeyError(f"{cid} {ex}: parts.json に矩形がない")


def is_open(parts, cid, key):
    return key in parts.get(cid, {}).get("open_m", [])


def mask_boxes(parts, cid, key, kind):
    """型の楕円（base.png 座標、ふくらませた後）"""
    p = parts[cid][key]
    if kind == "e":
        g = parts[cid].get("grow_e", 7)
        return [[b[0] - g, b[1] - g, b[2] + g, b[3] + g] for b in (p["eyeL"], p["eyeR"])]
    x0, y0, x1, y1 = p["mouth"]
    if is_open(parts, cid, key):
        x0, y0, x1, y1 = x0 - 13, y0 - p.get("grow_top", 12), x1 + 13, y1 + 13   # 元の口の線が型のふちに残らないように広めに（上は鼻にかからないよう parts で狭められる）
    else:  # 閉じた口を開ける: 下へ広げる（口は下へ開く）
        x0, y0, x1, y1 = x0 - 12, y0 - 8, x1 + 12, y1 + 18
        cx = (x0 + x1) / 2
        if x1 - x0 < 52:
            x0, x1 = cx - 26, cx + 26
        if y1 - y0 < 36:
            y1 = y0 + 36
    return [[x0, y0, x1, y1]]


def shape_mask(size, boxes, blur=4, kind="e"):
    """目は角の丸い四角（楕円だと目じりが外に出る）、口は楕円"""
    m = Image.new("L", size, 0)
    d = ImageDraw.Draw(m)
    for x0, y0, x1, y1 in boxes:
        if kind == "e":
            d.rounded_rectangle([x0, y0, x1, y1], radius=int(min(x1 - x0, y1 - y0) * 0.42), fill=255)
        else:
            d.ellipse([x0, y0, x1, y1], fill=255)
    return m.filter(ImageFilter.GaussianBlur(blur)) if blur else m


# ---------------------------------------------------------------- 生成（inpaint）
EYE_P = {
    "normal": "(closed eyes:1.4), relaxed, calm", "happy": "(closed eyes:1.4), happy", "win": "(closed eyes:1.4), happy",
    "attack": "(closed eyes:1.4), determined, v-shaped eyebrows", "ouch": "(closed eyes:1.4), wince",
    "pinch": "(closed eyes:1.4), worried", "lose": "(closed eyes:1.4), crying, tears, sad",
    "surprise": "(closed eyes:1.4), raised eyebrows", "think": "(closed eyes:1.4), pensive",
    "worry": "(closed eyes:1.4), worried, troubled eyebrows", "pout": "(closed eyes:1.4), pout, annoyed",
    "serious": "(closed eyes:1.4), serious, v-shaped eyebrows", "sad": "(closed eyes:1.4), sad",
}
EYE_NEG = (", open eyes, pupils, iris, eyeball, looking at viewer, half-closed eyes, one eye closed, wink, heterochromia, empty eyes, "
           "^_^, ^^, >_<, laughing, white dots, sparkle, eyelash highlights, shiny eyelashes")
# 閉じた口 → 小さく開けた口（しゃべる）
M_OPEN = {
    "normal": "smile, (open mouth:1.3), (small mouth:1.1), talking", "think": "pensive, (small open mouth:1.3), talking",
    "pout": "(pout:1.1), puffed cheeks, (small open mouth:1.3)", "serious": "serious, (small open mouth:1.3), talking",
    "sad": "sad, (small open mouth:1.3), talking", "pinch": "worried, (wavy mouth:1.2), (open mouth:1.3)",
    "surprise": "surprised, (small open mouth:1.3)", "worry": "worried, (wavy mouth:1.2), (open mouth:1.3)",
    "ouch": "wince, (open mouth:1.3)", "attack": "(open mouth:1.3)", "happy": "smile, (open mouth:1.3)",
    "win": "smile, (open mouth:1.3)", "lose": "sad, (open mouth:1.3)",
}
# 開いた口 → 小さく・閉じぎみ
M_CLOSE = {
    # 笑顔の開いた口は「少し開けた口」でも同じ大きさになった（もも・すず・ユイ）→ 閉じた笑顔の口
    "happy": "smile, (closed mouth:1.3), (small mouth:1.2)", "win": "smile, (closed mouth:1.3), (small mouth:1.2)",
    "attack": "determined, (small open mouth:1.3), (slightly open mouth:1.2)", "ouch": "wince, (wavy mouth:1.2), (slightly open mouth:1.2), (small mouth:1.2)",
    "lose": "sad, (slightly open mouth:1.3), (small mouth:1.2)", "worry": "worried, (wavy mouth:1.3), (closed mouth:1.2)",
    "surprise": "surprised, (closed mouth:1.3), (small mouth:1.2)", "pinch": "worried, (wavy mouth:1.3), (closed mouth:1.2)",
    "normal": "smile, (closed mouth:1.3)", "think": "(closed mouth:1.3)", "pout": "(pout:1.2), (closed mouth:1.3)",
    "serious": "serious, (closed mouth:1.3)", "sad": "sad, (closed mouth:1.3)",
}
DEN = {"e": 0.95, "m": 0.75}
FILL = {"e": 0, "m": 1}  # 目は周りの色で埋めてから描く（元の目の影が残らない）


def erase_mouth(src, mask, box):
    """開いた口を、まわりの肌の色でいったん消す（inpaint の下地。描き直しは SD がする）。
    0.92 の埋め描きでも口の大きさが変わらなかった（型の中の口の色が残り、同じ大きさの口が描かれた）ため"""
    from scipy import ndimage
    a = np.asarray(src).astype(np.float32)
    core = np.asarray(mask) > 128
    ring = ndimage.binary_dilation(core, iterations=8) & ~core
    px = a[ring]
    lum = px.mean(axis=1)
    px = px[lum > np.percentile(lum, 40)]           # 線や影を除いた、明るい側の肌
    skin = np.median(px, axis=0)
    # 型のぼかしの中まで全部消す（ふちを半分だけ消すと、元の口の輪が薄く残り、SD がそれをなぞった＝11/28 の選別で「影の輪」）
    # 消すのは元の口だけ（parts の矩形＋5px の楕円）。SD の型（＋13px）まで消すと、あごの線まで消えて黒くにじんだ
    hm = Image.new("L", src.size, 0)
    ImageDraw.Draw(hm).ellipse([box[0] - 6, box[1] - 6, box[2] + 6, box[3] + 6], fill=255)
    hard = np.asarray(hm) > 0
    # 平らな肌色で埋めると、ほおの赤みやあごの線が丸く消えて見えた → まわりから流し込む（OpenCV の Telea）
    import cv2
    filled = cv2.inpaint(np.asarray(src.convert("RGB")), (hard * 255).astype(np.uint8), 9, cv2.INPAINT_TELEA)
    soft = np.asarray(Image.fromarray((hard * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5))).astype(np.float32)[..., None] / 255
    out = a * (1 - soft) + filled.astype(np.float32) * soft
    return Image.fromarray(out.clip(0, 255).astype(np.uint8))


def setting(kind, is_open_m, k):
    """候補 k ごとの (inpainting_fill, 描き直しの強さ)。
    目: 偶数=周りの色で埋めて 0.95（影が残らない）、奇数=元の絵から 1.0（線がくっきり）。11/28 の試しで両方に当たりがあった
    口: 閉じた口を開ける=元の絵から 0.75、開いた口を小さく=埋めて 0.92（0.75 では形がほとんど変わらなかった）"""
    if kind == "e":
        return (0, 0.95) if k % 2 == 0 else (1, 1.0)
    return (1, 0.8) if is_open_m else (1, 0.75)   # 開いた口は erase_mouth で消した下地から


def look_e(cid):
    return ", ".join(w for w in LOOK[cid].split(", ") if not w.endswith("eyes") and w != "heterochromia" and w != "tsurime")


def payload_for(cid, key, kind, src, mask, seed, den):
    base = common_of(cid).replace(", looking at viewer", "")
    if kind == "e":
        prompt = f"{base}, {look_e(cid)}, {EYE_P[key]}"
        neg = neg_of(cid) + EYE_NEG + ("" if key == "lose" else ", tears, crying")
    else:
        if is_open(load_parts(), cid, key):
            prompt = f"{base}, {LOOK[cid]}, {M_CLOSE[key]}"
            neg = neg_of(cid) + ", (wide open mouth:1.3), (open mouth:1.1), shouting, tongue, teeth, laughing" + (", open mouth" if key in ("surprise", "worry", "pinch") else "")
        else:
            prompt = f"{base}, {LOOK[cid]}, {M_OPEN[key]}"
            neg = neg_of(cid) + ", closed mouth, wide open mouth, shouting, tongue out"
        neg += ", tears, crying" if key != "lose" else ""
    bb = mask.getbbox()
    w, h = bb[2] - bb[0], bb[3] - bb[1]
    pad = max(32, (460 - max(w, h)) // 2)
    return {
        "init_images": [b64png(src)], "mask": b64png(mask),
        "prompt": prompt, "negative_prompt": neg,
        "denoising_strength": den, "inpainting_fill": FILL[kind], "inpaint_full_res": True,
        "inpaint_full_res_padding": int(pad), "mask_blur": 2, "inpainting_mask_invert": 0,
        "width": 768, "height": 768, "steps": 24, "cfg_scale": 6, "sampler_name": "Euler a", "seed": seed,
    }


def gen(cid, exprs, kinds, n, seed0, den=None, k0=0, force=False):
    parts = load_parts()
    od = OUT / cid
    od.mkdir(parents=True, exist_ok=True)
    done = set()
    for ex in exprs:
        key = key_of(parts, cid, ex)
        if key in done:
            continue
        done.add(key)
        src = Image.open(HERE / "out" / cid / src_name(cid, key)).convert("RGB")
        for kind in kinds:
            if kind == "e" and key in parts[cid].get("skip_e", []):
                continue
            mask = shape_mask(src.size, mask_boxes(parts, cid, key, kind), kind=kind)
            nk = n + 1 if kind == "e" else n   # 目は 2 つの描き方を交互に、1 枚多く
            for k in range(k0, k0 + nk):
                dst = od / f"{key}.{kind}_{k}.png"
                if dst.exists() and not force:
                    continue
                fill, d = setting(kind, is_open(parts, cid, key), k)
                init = erase_mouth(src, mask, parts[cid][key]["mouth"]) if kind == "m" and is_open(parts, cid, key) else src
                pl = payload_for(cid, key, kind, init, mask, seed0 + k, den or d)
                pl["inpainting_fill"] = fill
                post("img2img", pl)[0].convert("RGB").save(dst)
                print(cid, key, kind, k, flush=True)


# ---------------------------------------------------------------- check / grid
def check():
    for cid in IDS:
        ex_ = Exporter(cid)
        diffs = []
        for ex in EXPRS:
            mine = np.asarray(ex_.rgba(Image.open(HERE / "out" / cid / src_name(cid, ex)))).astype(np.float32)
            cur = np.asarray(Image.open(CHARA / cid / f"{ex}.webp").convert("RGBA")).astype(np.float32)
            if mine.shape != cur.shape:
                diffs.append(f"{ex}:shape{mine.shape}!={cur.shape}")
                continue
            on = (cur[..., 3] > 250) & (mine[..., 3] > 250)
            diffs.append(f"{ex}:{np.abs(mine[on, :3] - cur[on, :3]).mean():.2f}")
        print(cid, ex_.box, ex_.size, " ".join(diffs), flush=True)


def font(sz):
    try:
        return ImageFont.truetype("arial.ttf", sz)
    except OSError:
        return ImageFont.load_default()


def grid(cid, zoom=2):
    """顔の矩形のまわりを拡大し、10px ごとの目盛り（50px ごとに数字）を描く。表情ごとに 1 枚"""
    fx0, fy0, fx1, fy1 = json.loads((HERE / "faces.json").read_text(encoding="utf-8"))[cid]
    x0, y0, x1, y1 = fx0 - 10, fy0 - 10, fx1 + 10, fy1 + 10
    parts = load_parts()
    tiles = []
    seen = {}
    for ex in EXPRS:
        name = src_name(cid, ex)
        if name in seen:
            continue
        seen[name] = ex
        img = Image.open(HERE / "out" / cid / name).convert("RGB").crop((x0, y0, x1, y1))
        img = img.resize((img.width * zoom, img.height * zoom), Image.LANCZOS)
        d = ImageDraw.Draw(img)
        f = font(14)
        for gx in range((x0 // 10 + 1) * 10, x1, 10):
            X_ = (gx - x0) * zoom
            d.line([X_, 0, X_, 8 if gx % 50 else 16], fill=(255, 0, 0))
            if gx % 50 == 0:
                d.text((X_ + 2, 16), str(gx), fill=(255, 0, 0), font=f)
        for gy in range((y0 // 10 + 1) * 10, y1, 10):
            Y_ = (gy - y0) * zoom
            d.line([0, Y_, 8 if gy % 50 else 16, Y_], fill=(0, 0, 255))
            if gy % 50 == 0:
                d.text((18, Y_ - 7), str(gy), fill=(0, 0, 255), font=f)
        if cid in parts:
            key = key_of(parts, cid, ex)
            for kind in ("e", "m"):
                if kind == "e" and key in parts[cid].get("skip_e", []):
                    continue
                if kind == "e" and "eyeL" not in parts[cid][key]:
                    continue
                for b in mask_boxes(parts, cid, key, kind):
                    xy = [(b[0] - x0) * zoom, (b[1] - y0) * zoom, (b[2] - x0) * zoom, (b[3] - y0) * zoom]
                    if kind == "e":
                        d.rounded_rectangle(xy, radius=int(min(xy[2] - xy[0], xy[3] - xy[1]) * 0.42), outline=(0, 200, 0), width=2)
                    else:
                        d.ellipse(xy, outline=(255, 0, 255), width=2)
        d.text((img.width - 120, 4), ex, fill=(0, 0, 0), font=font(20))
        tiles.append(img)
    cols = 4
    tw, th = tiles[0].size
    rows = (len(tiles) + cols - 1) // cols
    S = Image.new("RGB", (tw * cols, th * rows), (40, 40, 40))
    for i, t in enumerate(tiles):
        S.paste(t, ((i % cols) * tw, (i // cols) * th))
    OUT.mkdir(parents=True, exist_ok=True)
    S.save(OUT / f"grid_{cid}.png")
    print(OUT / f"grid_{cid}.png", flush=True)


# ---------------------------------------------------------------- 書き出し
def nanashi_rgb(rgb):
    """compose_bg.nanashi と同じ色の変換（灰の子）。rgb: float32 (h, w, 3)"""
    lum = rgb @ np.array([0.3, 0.59, 0.11], np.float32)
    t = np.clip(lum / 255, 0, 1) ** 1.25
    out = np.stack([22 + t * 138, 22 + t * 140, 32 + t * 156], axis=-1)
    sat = rgb.max(axis=-1) - rgb.min(axis=-1)
    eye = np.clip((sat - 90) / 120, 0, 1)[..., None] * 0.22
    return out * (1 - eye) + rgb * eye


def save_patch(arr, path):
    Image.fromarray(arr.clip(0, 255).round().astype(np.uint8), "RGBA").save(path, "WEBP", quality=85, method=6, alpha_quality=90)


def build(only=None):
    parts = load_parts()
    pp = OUT / "picks.json"
    picks = json.loads(pp.read_text(encoding="utf-8")) if pp.exists() else {}
    man_p = CHARA / "patches.json"
    man = json.loads(man_p.read_text(encoding="utf-8")) if man_p.exists() else {}
    report = []
    for cid in (only or IDS):
        exp = Exporter(cid)
        man[cid] = {}
        for ex in EXPRS:
            key = key_of(parts, cid, ex)
            ent = {}
            base = np.asarray(Image.open(CHARA / cid / f"{ex}.webp").convert("RGBA")).astype(np.float32)
            for kind in ("e", "m"):
                for old in (CHARA / cid / f"{ex}.{kind}.webp",):
                    if old.exists():
                        old.unlink()
                if kind == "e" and key in parts[cid].get("skip_e", []):
                    continue
                k = picks.get(cid, {}).get(f"{key}.{kind}", 0)
                if k is None:  # 選べる候補がない → 作らない
                    continue
                cand = OUT / cid / f"{key}.{kind}_{k}.png"
                if not cand.exists():
                    report.append(f"MISSING {cand.name} ({cid} {ex})")
                    continue
                src = Image.open(HERE / "out" / cid / src_name(cid, key)).convert("RGB")
                m = np.asarray(exp.mask(shape_mask(src.size, mask_boxes(parts, cid, key, kind), kind=kind))).astype(np.float32) / 255
                inp = np.asarray(exp.rgba(Image.open(cand))).astype(np.float32)
                al = m * base[..., 3] / 255
                thin = (m > 0.05) & (inp[..., 3] < 250) & (base[..., 3] > 250)
                if thin.any():
                    report.append(f"ALPHA {cid} {ex}.{kind}: {int(thin.sum())}px")
                ys, xs = np.nonzero(al > 2 / 255)
                x0, y0, x1, y1 = int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1
                ring = (m > 0.04) & (m < 0.5)
                seam = float(np.abs(inp[ring, :3] - base[ring, :3]).mean()) if ring.any() else 0
                patch = np.dstack([inp[y0:y1, x0:x1, :3], al[y0:y1, x0:x1] * 255])
                save_patch(patch, CHARA / cid / f"{ex}.{kind}.webp")
                ent[kind] = [x0, y0, x1 - x0, y1 - y0]
                report.append(f"{cid} {ex}.{kind} k={k} rect={ent[kind]} seam={seam:.1f}")
                if cid == "yui":  # ナナシは同じ矩形に、色だけ変えて
                    (CHARA / "nanashi").mkdir(exist_ok=True)
                    nb = np.asarray(Image.open(CHARA / "nanashi" / f"{ex}.webp").convert("RGBA")).astype(np.float32)
                    npatch = np.dstack([nanashi_rgb(inp[y0:y1, x0:x1, :3]), m[y0:y1, x0:x1] * nb[y0:y1, x0:x1, 3]])
                    save_patch(npatch, CHARA / "nanashi" / f"{ex}.{kind}.webp")
                    man.setdefault("nanashi", {}).setdefault(ex, {})[kind] = ent[kind]
            if ent:
                man[cid][ex] = ent
    man = {c: man[c] for c in IDS + ["nanashi"] if c in man}
    man_p.write_text(json.dumps(man, ensure_ascii=False, separators=(",", ":")).replace('},"', '},\n"'), encoding="utf-8")
    (OUT / "build_report.txt").write_text("\n".join(report), encoding="utf-8")
    tot = sum(p.stat().st_size for p in CHARA.glob("*/*.?.webp"))
    print("\n".join(r for r in report if not r.startswith(tuple(IDS)) or "seam" in r and float(r.split("seam=")[1]) > 6))
    print("patches:", len(list(CHARA.glob("*/*.?.webp"))), "files,", tot // 1024, "KB", flush=True)


# ---------------------------------------------------------------- 確認シート
def face_rect(exp, cid):
    fx0, fy0, fx1, fy1 = json.loads((HERE / "faces.json").read_text(encoding="utf-8"))[cid]
    a, b, c, d = exp.to_sprite((fx0 - 10, fy0 - 20, fx1 + 10, fy1 + 5))
    return int(a), int(b), int(c), int(d)


def qc(cid, zoom=2):
    """表情ごとに 基本 | 目を閉じた | 口 を並べる（顔の拡大）。2 組ずつ横に"""
    man = json.loads((CHARA / "patches.json").read_text(encoding="utf-8"))
    src_id = "yui" if cid == "nanashi" else cid
    exp = Exporter(src_id)
    r = face_rect(exp, src_id)
    tiles = []
    for ex in EXPRS:
        base = Image.open(CHARA / cid / f"{ex}.webp").convert("RGBA")
        row = []
        for kind in (None, "e", "m"):
            im = base.copy()
            if kind and kind in man.get(cid, {}).get(ex, {}):
                x, y, w, h = man[cid][ex][kind]
                im.alpha_composite(Image.open(CHARA / cid / f"{ex}.{kind}.webp").convert("RGBA"), (x, y))
            elif kind:
                im = Image.new("RGBA", base.size, (60, 60, 60, 255))
            bg = Image.new("RGBA", base.size, (235, 228, 240, 255))
            bg.alpha_composite(im)
            c = bg.crop(r).convert("RGB")
            c = c.resize((c.width * zoom, c.height * zoom), Image.LANCZOS)
            ImageDraw.Draw(c).text((6, 4), f"{ex} {kind or 'base'}", fill=(200, 0, 0), font=font(18))
            row.append(c)
        tiles.append(row)
    tw, th = tiles[0][0].size
    cols = 2
    S = Image.new("RGB", (tw * 3 * cols + 20, th * ((len(tiles) + 1) // cols)), (20, 20, 20))
    for i, row in enumerate(tiles):
        for j, c in enumerate(row):
            S.paste(c, ((i % cols) * (tw * 3 + 20) + j * tw, (i // cols) * th))
    S.save(OUT / f"qc_{cid}.png")
    print(OUT / f"qc_{cid}.png", flush=True)


def cands(cid, key, kind, zoom=2):
    """候補の一覧（元 | 候補 0..n）"""
    parts = load_parts()
    src = Image.open(HERE / "out" / cid / src_name(cid, key)).convert("RGB")
    bb = shape_mask(src.size, mask_boxes(parts, cid, key, kind), kind=kind).getbbox()
    box = (bb[0] - 30, bb[1] - 30, bb[2] + 30, bb[3] + 30)
    ims = [src] + [Image.open(p).convert("RGB") for p in sorted((OUT / cid).glob(f"{key}.{kind}_*.png"))]
    tiles = [im.crop(box).resize((int((box[2] - box[0]) * zoom), int((box[3] - box[1]) * zoom)), Image.LANCZOS) for im in ims]
    S = Image.new("RGB", (sum(t.width for t in tiles), tiles[0].height), (0, 0, 0))
    x = 0
    for i, t in enumerate(tiles):
        S.paste(t, (x, 0))
        ImageDraw.Draw(S).text((x + 4, 2), "src" if i == 0 else str(i - 1), fill=(255, 0, 0), font=font(18))
        x += t.width
    return S


def cand_sheet(cid, exprs, per=6, zoom=1.5):
    """候補の一覧。1 枚に per 行（行の左端に「表情.種類」）。cands_<id>_<i>.png"""
    parts = load_parts()
    rows, seen = [], set()
    for ex in exprs:
        key = key_of(parts, cid, ex)
        if key in seen:
            continue
        seen.add(key)
        for kind in ("e", "m"):
            if list((OUT / cid).glob(f"{key}.{kind}_*.png")):
                r = cands(cid, key, kind, zoom)
                lab = Image.new("RGB", (r.width + 150, r.height), (0, 0, 0))
                lab.paste(r, (150, 0))
                ImageDraw.Draw(lab).text((6, r.height // 2 - 10), f"{key}.{kind}", fill=(255, 255, 255), font=font(22))
                rows.append(lab)
    for i in range(0, len(rows), per):
        chunk = rows[i:i + per]
        W_ = max(r.width for r in chunk)
        S = Image.new("RGB", (W_, sum(r.height for r in chunk) + 4 * len(chunk)), (90, 90, 90))
        y = 0
        for r in chunk:
            S.paste(r, (0, y)); y += r.height + 4
        p = OUT / f"cands_{cid}_{i // per}.png"
        S.save(p)
        print(p, flush=True)


if __name__ == "__main__":
    cmd = sys.argv[1]
    arg = sys.argv[2] if len(sys.argv) > 2 else "all"
    ids = IDS if arg == "all" else arg.split(",")
    if cmd == "check":
        check()
    elif cmd == "grid":
        for cid in ids:
            grid(cid)
    elif cmd == "gen":
        ex = sys.argv[3] if len(sys.argv) > 3 else "all"
        kinds = sys.argv[4] if len(sys.argv) > 4 else "em"
        n = int(sys.argv[5]) if len(sys.argv) > 5 else 3
        seed0 = int(sys.argv[6]) if len(sys.argv) > 6 else 7000
        den = float(sys.argv[7]) if len(sys.argv) > 7 and float(sys.argv[7]) > 0 else None
        k0 = int(sys.argv[8]) if len(sys.argv) > 8 else 0   # 候補の番号の始まり（足すときは 4 など）
        for cid in ids:
            gen(cid, EXPRS if ex == "all" else ex.split(","), list(kinds), n, seed0, den, k0)
    elif cmd == "cands":
        ex = sys.argv[3] if len(sys.argv) > 3 else "all"
        for cid in ids:
            cand_sheet(cid, EXPRS if ex == "all" else ex.split(","))
    elif cmd == "build":
        build(None if arg == "all" else ids)
    elif cmd == "qc":
        for cid in (IDS + ["nanashi"] if arg == "all" else ids):
            qc(cid)
