"""会話の表情（11/28 に足した 6 つ）の候補の一覧: 6 表情（行）× 4 候補（列）の顔まわり。左端はいまの normal。
使い方: python talk_sheet.py <id|all>  → out/<id>/talk_sheet.png
"""
import json, pathlib, sys
from PIL import Image, ImageDraw

HERE = pathlib.Path(__file__).parent
T = 220
TALK = ["surprise", "think", "worry", "pout", "serious", "sad"]
IDS = ["hinata", "rin", "momo", "suzu", "yui", "akari", "shizuku", "koma", "akariY", "shizukuY"]


def crop(img, box):
    x0, y0, x1, y1 = box
    w, h = x1 - x0, y1 - y0
    cx, cy, r = (x0 + x1) / 2, (y0 + y1) / 2, max(w, h) * 0.8
    return img.crop((int(cx - r), int(cy - r), int(cx + r), int(cy + r))).resize((T, T))


def sheet(cid):
    out = HERE / "out" / cid
    box = json.loads((HERE / "faces.json").read_text(encoding="utf-8"))[cid]
    picks = json.loads((out / "picks.json").read_text(encoding="utf-8")) if (out / "picks.json").exists() else {}
    normal = Image.open(out / picks.get("normal", "normal_0.png")).convert("RGB")
    S = Image.new("RGB", (T * 5 + 90, T * len(TALK)), (30, 28, 40))
    d = ImageDraw.Draw(S)
    for r, ex in enumerate(TALK):
        d.text((6, r * T + T // 2), ex, fill=(255, 255, 255))
        S.paste(crop(normal, box), (90, r * T))
        for k in range(4):
            p = out / f"{ex}_{k}.png"
            if p.exists():
                S.paste(crop(Image.open(p).convert("RGB"), box), (90 + T * (k + 1), r * T))
                d.text((90 + T * (k + 1) + 6, r * T + 6), str(k), fill=(255, 230, 120))
    S.save(out / "talk_sheet.png")
    print(cid, out / "talk_sheet.png")


if __name__ == "__main__":
    which = sys.argv[1] if len(sys.argv) > 1 else "all"
    for cid in (IDS if which == "all" else [which]):
        sheet(cid)
