"""題名の一枚絵の全身を、透過 WebP に書き出す。決まりの正本は docs/tsunagu-naraberu-stylebook.md の「題名の一枚絵・全身」。
使い方: python export_kv.py <id> <候補の番号>     例: python export_kv.py hinata 2
入力: out/kv/<id>_<k>.png（gen_kv.py が作る 1248x1824）
出力: assets/tsunagu-naraberu/kv/<id>.webp（高さ 1400 まで）と out/kv/<id>_check.png（暗い背景に置いた確認用）
背景抜き: 絵の外側とつながる白と、rembg(isnet-anime) が背景とみなした白いすき間（腕と体のあいだ・髪の房のあいだ）を透明にする。
線と背景の境は、いちばん濃い隣の画素を基準に透け具合を決め、白を引いた色に戻す（export.py の flood_rgba と同じ考え）。
"""
import pathlib, sys
import numpy as np
from PIL import Image
from scipy import ndimage

from export import alpha_of, one_piece

HERE = pathlib.Path(__file__).parent
DEST = HERE.parents[2] / "assets" / "tsunagu-naraberu" / "kv"
MAX_H = 1400
# 生成で付いた水色の縁取り（ひなた）: 外の透明とつながる水色を、外から BAND px まで消す
BAND = {"hinata": 18}
# 床に落ちた淡い水色の影（りん）: 絵の下からこの割合より下にある淡い水色を消す（紺の服・黒い靴は残る）
SHADOW_BELOW = {"rin": 0.7}


def clean(rgba, cid):
    arr = np.asarray(rgba).copy()
    r, g, b, a = (arr[..., i].astype(np.int32) for i in range(4))
    if cid in BAND:
        cyan = (b > r + 40) & (g > r + 20) & (a > 0)
        outside = a < 30
        near = ndimage.binary_dilation(outside, iterations=BAND[cid])
        lab, _ = ndimage.label(cyan & near)
        touch = np.unique(lab[ndimage.binary_dilation(outside, iterations=2) & (lab > 0)])
        kill = np.isin(lab, touch[touch > 0])
        # 髪の房と頭のすき間が水色で埋まり、外とつながらないかたまりも残る。ひなたの絵には水色の所がないので、強い水色はすべて消す
        kill |= cyan
        arr[kill, 3] = 0
        # 消した縁のすぐ内側の半端な水色の画素も落とす
        ring = ndimage.binary_dilation(kill, iterations=2) & cyan
        arr[ring, 3] = 0
    if cid in SHADOW_BELOW:
        y0 = int(arr.shape[0] * SHADOW_BELOW[cid])
        pale = (b > 190) & (r < 225) & (b - r > 20) & (np.minimum(np.minimum(r, g), b) < 240)
        pale[:y0] = False
        arr[pale, 3] = 0
    return one_piece(Image.fromarray(arr, "RGBA"))


def cut(img):
    rgb = np.asarray(img.convert("RGB")).astype(np.float32)
    mn = rgb.min(axis=2)
    white = mn >= 246
    lab, _ = ndimage.label(white)
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    bg = np.isin(lab, edge[edge > 0])
    # 外とつながらない白いすき間: rembg が背景とみなし、200 画素以上のかたまり
    rem = np.asarray(alpha_of(img)) < 40
    area = np.bincount(lab.ravel())
    inside = np.bincount(lab[rem & white].ravel(), minlength=len(area))
    ids = [i for i in np.nonzero(inside)[0] if i and area[i] >= 200 and inside[i] >= area[i] * 0.8]
    bg |= np.isin(lab, ids)
    near = ndimage.binary_dilation(bg, iterations=3) & ~bg
    ref = ndimage.minimum_filter(mn, size=7)
    al = np.ones_like(mn)
    al[bg] = 0
    al[near] = np.clip((255 - mn[near]) / np.maximum(255 - ref[near], 1), 0, 1)
    out = rgb.copy()
    k = near & (al > 0.02)
    out[k] = np.clip((rgb[k] - (1 - al[k])[:, None] * 255) / al[k][:, None], 0, 255)
    return one_piece(Image.fromarray(np.dstack([out, al * 255]).round().astype(np.uint8), "RGBA"))


def main(cid, k):
    src = HERE / "out" / "kv" / f"{cid}_{k}.png"
    rgba = clean(cut(Image.open(src)), cid)
    bb = rgba.getchannel("A").getbbox()
    rgba = rgba.crop((max(0, bb[0] - 6), max(0, bb[1] - 6), min(rgba.width, bb[2] + 6), min(rgba.height, bb[3] + 6)))
    if rgba.height > MAX_H:
        rgba = rgba.resize((round(rgba.width * MAX_H / rgba.height), MAX_H), Image.LANCZOS)
    DEST.mkdir(parents=True, exist_ok=True)
    rgba.save(DEST / f"{cid}.webp", "WEBP", quality=90, method=6)
    check = Image.new("RGBA", rgba.size, (24, 20, 48, 255))
    check.alpha_composite(rgba)
    check.convert("RGB").save(HERE / "out" / "kv" / f"{cid}_check.png")
    print(cid, k, rgba.size, (DEST / f"{cid}.webp").stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main(sys.argv[1], int(sys.argv[2]))
