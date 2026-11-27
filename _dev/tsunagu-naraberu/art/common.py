"""生成の共通設定。正本は docs/tsunagu-naraberu-stylebook.md（変えるときは両方そろえる）。"""
import base64, io
import requests
from PIL import Image

HOST = "http://127.0.0.1:7860/sdapi/v1"
COMMON = ("masterpiece, best quality, amazing quality, anime style, cute, 1girl, solo, teenage, cowboy shot, looking at viewer, "
          "upper body focus, simple background, white background, soft shading, thick outline, bright colors")
NEG = ("nsfw, nude, cleavage, underwear, revealing clothes, lowres, worst quality, bad quality, bad anatomy, bad hands, "
       "extra fingers, missing fingers, extra arms, deformed, blurry, text, watermark, signature, logo, multiple girls, "
       "multiple views, frame, border, dark background, sticker, outline, white outline, yellow outline, outer glow")
# 年かさの人・人形は、先頭の「teenage, cute, 1girl」を置きかえる
WHO = {
    "akari": "1girl, solo, (elderly:1.3), (old woman:1.3), wrinkled skin",
    "shizuku": "1girl, solo, (elderly:1.3), (old woman:1.3), wrinkled skin",
    "koma": "cute, 1boy, solo, (clockwork doll:1.3), (automaton:1.2), doll joints",
}


def common_of(cid):
    return COMMON.replace("cute, 1girl, solo, teenage", WHO[cid]) if cid in WHO else COMMON


def neg_of(cid):
    if cid in ("akari", "shizuku"):
        return NEG + ", young, child, teenage"
    return NEG.replace("multiple girls", "multiple boys, girl") if cid == "koma" else NEG


# 外見だけ（表情の語は入れない）
LOOK = {
    "hinata": "orange hair, twintails, star hair ornament, yellow hairclip, amber eyes, coral hoodie, white shirt, black shorts, energetic, fang",
    "momo": "pink hair, long hair, wavy hair, cream beret, droopy eyes, pink eyes, white cardigan, pastel ribbon, long pink skirt",
    "rin": "cyan hair, bob cut, square hair ornament, block hairclip, blue eyes, tsurime, navy blazer, white shirt, blue necktie, pleated skirt",
    "yui": "(split-color hair:1.2), (light orange-red hair:1.1), light blue hair, medium hair, side braid, ahoge, heterochromia, amber eyes, aqua eyes, white parka, open parka, pale yellow shirt, orange and aqua striped scarf, black shorts",
    "suzu": "mint green hair, short hair, purple streaked hair, cat ear hood, oversized purple hoodie, denim shorts, green eyes, fang",
    "akari": "gray orange hair, hair bun, star hair ornament, amber eyes, thick eyebrows, coral haori, brown kimono, holding wooden cane, dignified",
    "shizuku": "silver blue hair, short hair, bob cut, square hair ornament, blue eyes, round eyewear, navy blue shawl, high collar, long dress, dignified",
    "koma": "gray hair, short hair, small top hat, clock on hat, brass monocle, yellow eyes, brown vest, white shirt, bow tie, brass gears, winding key on back",
    "akariY": "orange hair, low side braid, star hair ornament, amber eyes, coral kimono, brown hakama, fang",
    "shizukuY": "light blue hair, long straight hair, square hair ornament, blue eyes, navy long dress, white collar, teal ribbon, shawl",
}
EXPR = {
    "normal": "smile, closed mouth",
    "happy": "(closed eyes:1.3), (^_^:1.2), (open mouth smile:1.2), happy, blush",
    "attack": "(shouting:1.4), (wide open mouth:1.3), (v-shaped eyebrows:1.3), determined, fierce",
    "ouch": "(wince:1.3), (one eye closed:1.3), (open mouth:1.2), surprised, sweatdrop, >_<",
    "pinch": "(worried:1.3), (nervous sweat:1.3), (wavy mouth:1.3), frown, panicking",
    "win": "(laughing:1.3), (open mouth:1.2), (closed eyes:1.1), sparkle, happy",
    "lose": "(crying:1.4), (streaming tears:1.3), (open mouth:1.1), sad, frown",
    # 2026-11-28 会話の表情（考える・困る・決意・しんみりは、前髪で眉が隠れて見分けがつかなかったので、目の形を強めて 0.72 で描き直す）
# 2026-11-28 会話の表情（依頼主「立ち絵が泣き顔だらけ」: 会話に試合の負け・ピンチ・痛いの顔を使っていた）。涙の顔は山場の lose だけ
    "surprise": "(surprised:1.3), (wide-eyed:1.3), (small open mouth:1.2), raised eyebrows",
    "think": "(looking to the side:1.5), (eyes looking away:1.4), (pensive:1.3), (thinking:1.3), (closed mouth:1.2), one eyebrow raised",
    "worry": "(worried:1.4), (raised inner eyebrows:1.4), (troubled eyebrows:1.4), (eyebrows visible through hair:1.3), (wavy mouth:1.2), (slightly open mouth:1.1)",
    "pout": "(pout:1.4), (puffed cheeks:1.3), (annoyed:1.2), blush, v-shaped eyebrows",
    "serious": "(serious:1.4), (narrowed eyes:1.4), (sharp eyes:1.3), (v-shaped eyebrows:1.3), (eyebrows visible through hair:1.2), (closed mouth:1.2), determined",
    "sad": "(sad:1.4), (half-closed eyes:1.4), (looking down:1.4), (downcast eyes:1.3), (frown:1.1), (closed mouth:1.1)",
}
# 表情ごとに足すネガティブ（会話の表情は涙・汗を出さない）
NEG_EXPR = {k: "tears, crying, streaming tears, sweat, sweatdrop, nervous sweat" for k in ("surprise", "think", "worry", "pout", "serious", "sad", "normal")}
# 11/28 選別: もも の瞳に同心円・しま模様、決意の瞳が猫の目（縦長）になった → 模様の瞳と縦長の瞳を出さない
for _k in ("surprise", "think", "worry", "pout", "serious", "sad"):
    NEG_EXPR[_k] += ", heart-shaped pupils, symbol-shaped pupils, ringed eyes, spiral eyes"
NEG_EXPR["serious"] += ", slit pupils, cat eyes, snake eyes"
# 表情ごとの描き直しの強さ（normal は基本の1枚に近く、ほかは大きく変える）
DENOISE = {"normal": 0.4, "attack": 0.7, "happy": 0.7, "win": 0.68, "surprise": 0.66, "pout": 0.66, "think": 0.72, "serious": 0.72, "worry": 0.72, "sad": 0.72}
DENOISE_DEFAULT = 0.62


def b64png(img):
    buf = io.BytesIO(); img.save(buf, "PNG"); return base64.b64encode(buf.getvalue()).decode()


def post(path, payload, timeout=3600):
    r = requests.post(f"{HOST}/{path}", json=payload, timeout=timeout)
    r.raise_for_status()
    return [Image.open(io.BytesIO(base64.b64decode(s))) for s in r.json()["images"]]
