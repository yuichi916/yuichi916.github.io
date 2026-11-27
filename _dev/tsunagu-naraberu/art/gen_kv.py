"""題名の一枚絵に使う全身の候補を reForge で作る。決まりの正本は docs/tsunagu-naraberu-stylebook.md の「題名の一枚絵・全身」。
使い方: python gen_kv.py <hinata|rin|all> [n=6] [seed0=3000]
出力: out/kv/<id>_<k>.png と out/kv/<id>_meta.json
"""
import base64, json, pathlib, sys
import requests

from common import LOOK, NEG

API = "http://127.0.0.1:7860/sdapi/v1/txt2img"
HERE = pathlib.Path(__file__).parent
HEAD = ("masterpiece, best quality, amazing quality, anime style, cute, 1girl, solo, teenage, full body, standing, looking up, "
        "(reaching up:1.2), (outstretched arm:1.1), wind, hair blowing, simple background, white background, soft shading, thick outline, bright colors")
MOOD = {
    "hinata": "open mouth smile, energetic, fang",
    "rin": "slight smile, closed mouth, calm, determined",
}
KV_NEG = NEG + ", cropped, out of frame, cut off feet, feet out of frame"


def gen(cid, n, seed0):
    out = HERE / "out" / "kv"
    out.mkdir(parents=True, exist_ok=True)
    meta = []
    for k in range(n):
        seed = seed0 + k
        payload = {
            "prompt": f"{HEAD}, {LOOK[cid]}, {MOOD[cid]}", "negative_prompt": KV_NEG,
            "width": 832, "height": 1216, "steps": 28, "cfg_scale": 5.5, "sampler_name": "Euler a", "seed": seed, "batch_size": 1,
            "enable_hr": True, "hr_scale": 1.5, "hr_upscaler": "R-ESRGAN 4x+ Anime6B", "denoising_strength": 0.4, "hr_second_pass_steps": 14,
            "override_settings": {"sd_model_checkpoint": "waiIllustriousSDXL_v170"},
        }
        r = requests.post(API, json=payload, timeout=3600)
        r.raise_for_status()
        img = base64.b64decode(r.json()["images"][0])
        (out / f"{cid}_{k}.png").write_bytes(img)
        meta.append({"k": k, "seed": seed, "prompt": payload["prompt"]})
        print(cid, k, seed, flush=True)
    (out / f"{cid}_meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    who = sys.argv[1] if len(sys.argv) > 1 else "all"
    n = int(sys.argv[2]) if len(sys.argv) > 2 else 6
    seed0 = int(sys.argv[3]) if len(sys.argv) > 3 else 3000
    for cid in (["hinata", "rin"] if who == "all" else [who]):
        gen(cid, n, seed0)
