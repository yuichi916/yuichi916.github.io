"""一枚絵の候補の一覧（縮小）。使い方: python cg_sheet.py <パターン> [列=2] [幅=672] → out/cg/sheet_<パターン>.jpg"""
import pathlib, sys
from PIL import Image, ImageDraw, ImageFont

HERE = pathlib.Path(__file__).parent
OUT = HERE / "out" / "cg"
pat = sys.argv[1]
cols = int(sys.argv[2]) if len(sys.argv) > 2 else 2
tw = int(sys.argv[3]) if len(sys.argv) > 3 else 672
fs = sorted(OUT.glob(f"{pat}.png"))
th = round(tw * 768 / 1344)
S = Image.new("RGB", (tw * cols, th * ((len(fs) + cols - 1) // cols)), (0, 0, 0))
try:
    f = ImageFont.truetype("arial.ttf", 18)
except OSError:
    f = ImageFont.load_default()
for i, p in enumerate(fs):
    im = Image.open(p).convert("RGB").resize((tw, th), Image.LANCZOS)
    ImageDraw.Draw(im).text((6, 4), p.stem, fill=(255, 255, 0), font=f)
    S.paste(im, ((i % cols) * tw, (i // cols) * th))
name = pat.replace("*", "x")
S.save(OUT / f"sheet_{name}.jpg", quality=88)
print(OUT / f"sheet_{name}.jpg")
