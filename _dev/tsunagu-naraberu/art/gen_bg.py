"""物語の背景の候補を reForge で作る。プロンプトの正本は docs/tsunagu-naraberu-stylebook.md の「背景」。
使い方: python gen_bg.py <id|all> [n=4] [seed0=2000]
出力: out/bg/<id>_<k>.png（1344x768）と out/bg/<id>_meta.json
"""
import json
import pathlib
import sys

from common import post

HERE = pathlib.Path(__file__).parent
COMMON_BG = ("masterpiece, best quality, amazing quality, very aesthetic, anime background, scenery, no humans, wide shot, "
             "soft shading, painterly, beautiful lighting, depth of field, cohesive color palette")
NEG_BG = ("1girl, 1boy, people, person, character, face, animal, text, watermark, signature, logo, lowres, worst quality, bad quality, "
          "blurry, frame, border, photorealistic, 3d render, modern car, power lines, japanese text, sign, oversaturated")
# 茜町 = 珊瑚色と琥珀、浅葱町 = 青緑と藍。あわい = その 2 色のあいだの薄紫と生成り
BGS = {
    "akane_dusk": "hillside town seen from above, warm coral and orange tiled roofs, wooden balconies, small kites flying, sunset, golden hour, paper lanterns, narrow stone stairs, cozy, fantasy",
    "akane_roof": "wooden rooftop terrace at night, view over a hillside town of orange tiled roofs, glowing colorful round orbs falling from the sky like gentle rain, starry indigo sky, paper lanterns, magical, fantasy",
    "akane_tower": "tall wooden pagoda watchtower with many carved steps rising above a hillside town, japanese fantasy town, orange tiled roofs, stone stairs, morning light, pale golden sky, autumn red trees, kites in the sky",
    "akane_home": "old wooden house interior at evening, sunken hearth with embers, closed paper screens, cushions, a worn kite hanging on the wall, warm amber light, quiet, fantasy",
    "asagi_town": "canal town, blue slate stone buildings, arched stone bridges, teal glass lanterns, thin mist, water reflections, twilight, cool teal and indigo, fantasy",
    "asagi_tide": "stone street at night, glowing colorful square tiles rising out of shallow water on the ground, blue stone buildings, teal lanterns, magical, fantasy",
    "asagi_library": "huge circular library interior, towering bookshelves, ladders, teal lanterns, shafts of blue light, floating dust, quiet, fantasy",
    "asagi_attic": "attic room with a bricked-up large round window, stacks of old ledgers and papers, single candle, blue shadows, dusty, quiet, fantasy",
    "awai_bridge": "long ancient stone bridge floating in a luminous pale lavender void, floating stone fragments, soft clouds above and below, surreal, quiet, fantasy",
    "awai_shop": "small cozy round room full of lost things, shelves with gloves, umbrellas, toys, buttons and letters, hanging lamps, round window showing a pale starry void, warm lavender light, fantasy",
    "awai_clock": "inside a giant clock tower, huge brass gears and pendulum, floating wooden platforms, glowing clock dial, warm light rays, lavender haze, fantasy",
    "sky_break": "night sky with storm clouds parting in a huge circle, light pouring through the opening, dramatic, awe, fantasy",
    "gray_storm": "storm of gray ash and countless floating gray stones over the dark silhouettes of rooftops, monochrome gray sky, cracks of faint coral and teal light on the horizon, ominous, desolate, fantasy",
    "bridge_star": "narrow ancient stone bridge crossing an endless starry sky, stars above and stars reflected below, milky way, indigo night, calm, silent, side view, fantasy",
    "dawn_open": "vast open sky at dawn, streams of colorful light, small paper lanterns floating upward, distant hillside town, hopeful, coral and teal clouds, fantasy",
}


def gen(bid, n, seed0):
    out = HERE / "out" / "bg"
    out.mkdir(parents=True, exist_ok=True)
    meta = []
    for k in range(n):
        seed = seed0 + k
        payload = {
            "prompt": f"{COMMON_BG}, {BGS[bid]}", "negative_prompt": NEG_BG,
            "width": 1344, "height": 768, "steps": 28, "cfg_scale": 5.0,
            "sampler_name": "Euler a", "seed": seed, "batch_size": 1,
        }
        post("txt2img", payload)[0].save(out / f"{bid}_{k}.png")
        meta.append({"k": k, "seed": seed, "prompt": payload["prompt"]})
        print(bid, k, seed, flush=True)
    (out / f"{bid}_meta.json").write_text(json.dumps({"negative": NEG_BG, "items": meta}, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    which = sys.argv[1] if len(sys.argv) > 1 else "all"
    n = int(sys.argv[2]) if len(sys.argv) > 2 else 4
    seed0 = int(sys.argv[3]) if len(sys.argv) > 3 else 2000
    for bid in (BGS if which == "all" else which.split(",")):
        gen(bid, n, seed0)
