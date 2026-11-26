"""選んだ表情を透過 WebP に書き出す。
使い方: python export.py <id|all>
入力: out/<id>/picks.json {"normal": "normal_2.png", ...}（無ければ <expr>_0.png）、out/<id>/base.png
出力: assets/tsunagu-naraberu/chara/<id>/<expr>.webp, select.webp, cutin.webp と out/<id>/dark_check.png
背景抜き: rembg(isnet-anime) のマスクを基本の1枚で1回だけ作り、全表情で共有する（顔以外は同じ絵なので輪郭も同じ）。
"""
import json, pathlib, sys
import numpy as np
from PIL import Image, ImageFilter
from rembg import new_session, remove
from common import EXPR

HERE = pathlib.Path(__file__).parent
DEST = HERE.parents[2] / "assets" / "tsunagu-naraberu" / "chara"
H = 720
_session = None
# 生成で付いたステッカー風の縁取りを落とすため、輪郭を内側へ削る幅（px）
ERODE = {"suzu": 2}
# 縁から BAND px 以内にある黄色っぽい画素（生成で付いた縁取りの名残）を透明にするキャラ
STICKER_BAND = {"suzu": 18}
# 下端を切り落とす高さ（基本の1枚の画素。崩れた手を写さない）
CROP_BOTTOM = {"rin": 1000}
# 白い背景を外からの塗りつぶしで抜くキャラ（輪郭の線を残す。rembg は線の外側を削る）。
# 値は、線に囲まれたすき間（髪の房のあいだ・首の横など）を入れる矩形。基本の1枚の画素。服や目の白は入れない
# （もも・すずは縁取りつきの絵なので rembg のまま）
HOLES = {
    "yui": [(184, 268, 222, 414), (200, 443, 232, 505)],
    "hinata": [(678, 124, 740, 288), (70, 246, 110, 382), (490, 384, 546, 480), (283, 408, 412, 482), (606, 358, 626, 390), (581, 382, 600, 430), (590, 444, 630, 470)],
    "rin": [(560, 155, 600, 295), (215, 240, 236, 362), (232, 340, 252, 388), (285, 375, 398, 438), (234, 386, 272, 431), (552, 748, 575, 830), (474, 356, 490, 383)],
    "akari": [], "shizuku": [], "koma": [(640, 420, 812, 655), (610, 640, 720, 860)], "akariY": [(100, 190, 250, 560), (560, 270, 760, 560)], "shizukuY": [],
}
# 顔の外に飛んだ汗・涙・きらめき（本体とつながっていない小さなかたまり）を消すキャラ
ONE_PIECE = {"akari", "shizuku", "koma", "akariY", "shizukuY"}
# 会話の回想にだけ出る人（表情は一部だけ。足りない分は picks で近い表情を当てる）
FLASHBACK = {"akariY", "shizukuY"}


def alpha_of(img, erode=0, band=0):
    global _session
    if _session is None:
        _session = new_session("isnet-anime")
    a = remove(img, session=_session, only_mask=True, post_process_mask=True)
    a = np.array(a.convert("L"), dtype=np.float32)
    # 白い背景の残りを削る: ほぼ白で、マスクが中間値の画素は透明に寄せる
    rgb = np.array(img.convert("RGB"), dtype=np.float32)
    white = (rgb.min(axis=2) > 245)
    a[white & (a < 200)] = 0
    if band:
        # 縁取りの名残: 外側の透明部分とつながっている黄色っぽい画素のかたまりだけを消す
        # （髪飾りやハイライトの黄色は外とつながっていないので残る）。band は外から何px まで追うか
        from scipy import ndimage
        r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
        yellow = (r > 180) & (g > 150) & (b < 160) & (r - b > 60) & (a > 0)
        outside = a < 30
        near = ndimage.binary_dilation(outside, iterations=band)
        lab, n = ndimage.label(yellow & near)
        touch = np.unique(lab[ndimage.binary_dilation(outside, iterations=2) & (lab > 0)])
        a[np.isin(lab, touch[touch > 0])] = 0
    a = Image.fromarray(a.clip(0, 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3 + 2 * erode)).filter(ImageFilter.GaussianBlur(0.8))
    return a


def flood_rgba(img, holes=()):
    """真っ白な背景を、絵の外側とつながっている部分と、holes の矩形に入るすき間だけ透明にする。
    線と背景の境の画素は、いちばん濃い隣の画素を基準に透け具合を決め、白を引いた色に戻す。"""
    from scipy import ndimage
    rgb = np.asarray(img.convert("RGB")).astype(np.float32)
    mn = rgb.min(axis=2)
    lab, n = ndimage.label(mn >= 248)
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    bg = np.isin(lab, edge[edge > 0])
    lab2, n2 = ndimage.label((mn >= 250) & ~bg)
    area = np.bincount(lab2.ravel())
    for x0, y0, x1, y1 in holes:  # 矩形に 7 割以上入っているかたまり（表情で口や頬の形が変わっても拾う）
        inside = np.bincount(lab2[y0:y1, x0:x1].ravel(), minlength=len(area))
        ids = [i for i in np.nonzero(inside)[0] if i and area[i] >= 20 and inside[i] >= area[i] * 0.7]
        bg |= np.isin(lab2, ids)
    near = ndimage.binary_dilation(bg, iterations=3) & ~bg
    ref = ndimage.minimum_filter(mn, size=7)
    al = np.ones_like(mn)
    al[bg] = 0
    al[near] = np.clip((255 - mn[near]) / np.maximum(255 - ref[near], 1), 0, 1)
    out = rgb.copy()
    k = near & (al > 0.02)
    out[k] = np.clip((rgb[k] - (1 - al[k])[:, None] * 255) / al[k][:, None], 0, 255)
    return Image.fromarray(np.dstack([out, al * 255]).round().astype(np.uint8), "RGBA")


def one_piece(rgba):
    """いちばん大きいかたまりだけを残す"""
    from scipy import ndimage
    arr = np.asarray(rgba).copy()
    lab, n = ndimage.label(arr[..., 3] > 8)
    if n > 1:
        area = np.bincount(lab.ravel()); area[0] = 0
        arr[(lab > 0) & (lab != area.argmax()), 3] = 0
    return Image.fromarray(arr, "RGBA")


def defringe(img, a):
    """縁の白いにじみを消す: 半透明の縁は、内側の色を広げて塗り直す。"""
    rgb = np.array(img.convert("RGB"), dtype=np.float32)
    al = np.array(a, dtype=np.float32) / 255
    solid = al > 0.95
    fill = rgb.copy()
    src = Image.fromarray(np.where(solid[..., None], rgb, 0).astype(np.uint8))
    m = Image.fromarray((solid * 255).astype(np.uint8))
    for _ in range(4):  # 内側の色を外へ広げる
        src = src.filter(ImageFilter.MaxFilter(3))
        m = m.filter(ImageFilter.MaxFilter(3))
    spread = np.array(src, dtype=np.float32)
    edge = (al > 0) & ~solid
    fill[edge] = spread[edge]
    return Image.fromarray(fill.clip(0, 255).astype(np.uint8))


def to_rgba(img, a):
    out = defringe(img, a).convert("RGBA")
    out.putalpha(a)
    return out


def crop_box(a):
    bb = a.getbbox()
    return (max(0, bb[0] - 8), max(0, bb[1] - 8), min(a.width, bb[2] + 8), min(a.height, bb[3] + 8))


def export(cid):
    out = HERE / "out" / cid
    picks_p = out / "picks.json"
    picks = json.loads(picks_p.read_text(encoding="utf-8")) if picks_p.exists() else {}
    base = Image.open(out / "base.png").convert("RGB")
    flood = cid in HOLES
    a = flood_rgba(base, HOLES[cid]).getchannel("A") if flood else alpha_of(base, ERODE.get(cid, 0), STICKER_BAND.get(cid, 0))
    cut_out = (lambda im: flood_rgba(im, HOLES[cid])) if flood else (lambda im: to_rgba(im, a))
    box = crop_box(a)
    if cid in CROP_BOTTOM: box = (box[0], box[1], box[2], min(box[3], CROP_BOTTOM[cid]))
    dest = DEST / cid
    dest.mkdir(parents=True, exist_ok=True)
    checks = []
    for ex in EXPR:
        src = Image.open(out / picks.get(ex, f"{ex}_0.png")).convert("RGB")
        rgba = cut_out(src).crop(box)
        if cid in ONE_PIECE: rgba = one_piece(rgba)
        rgba = rgba.resize((round(rgba.width * H / rgba.height), H), Image.LANCZOS)
        rgba.save(dest / f"{ex}.webp", "WEBP", quality=86, method=6)
        checks.append(rgba)
    # 選択画面用: 基本の1枚の全体（normal と同じ切り抜き）
    sel = cut_out(base).crop(box)
    if cid in ONE_PIECE: sel = one_piece(sel)
    sel.resize((round(sel.width * 900 / sel.height), 900), Image.LANCZOS).save(dest / "select.webp", "WEBP", quality=86, method=6)
    if cid in ONE_PIECE:   # 新しい人たちはカットインを使わない
        dark_sheet(checks, out, cid, dest)
        return
    # カットイン用: attack の顔まわりを横長に
    fx0, fy0, fx1, fy1 = json.loads((HERE / "faces.json").read_text(encoding="utf-8"))[cid]
    fw, fh = fx1 - fx0, fy1 - fy0
    cx, cy = (fx0 + fx1) / 2, (fy0 + fy1) / 2
    cw, ch = fw * 2.6, fh * 1.25
    cbox = (int(cx - cw / 2), int(cy - ch * 0.48), int(cx + cw / 2), int(cy + ch * 0.52))
    att = Image.open(out / picks.get("attack", "attack_0.png")).convert("RGB")
    cut = cut_out(att).crop(cbox)
    cut.resize((720, round(cut.height * 720 / cut.width)), Image.LANCZOS).save(dest / "cutin.webp", "WEBP", quality=86, method=6)
    dark_sheet(checks, out, cid, dest)


def dark_sheet(checks, out, cid, dest):
    # 暗い背景に重ねた確認画像（白い縁が残っていないか）
    w = sum(c.width for c in checks)
    sheet = Image.new("RGBA", (w, H), (13, 11, 31, 255))
    x = 0
    for c in checks:
        sheet.alpha_composite(c, (x, 0)); x += c.width
    sheet.convert("RGB").save(out / "dark_check.png")
    sizes = {p.name: p.stat().st_size // 1024 for p in dest.glob("*.webp")}
    print(cid, sizes, flush=True)


if __name__ == "__main__":
    which = sys.argv[1] if len(sys.argv) > 1 else "all"
    for cid in (["hinata", "momo", "rin", "suzu", "yui"] if which == "all" else [which]):
        export(cid)
