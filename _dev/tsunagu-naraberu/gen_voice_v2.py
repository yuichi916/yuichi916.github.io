"""試合の掛け声を作り直す（2026-11-28 依頼主「声が不自然」）。台詞の正本は assets/tsunagu-naraberu/characters.js。
使い方: python gen_voice_v2.py gen [id ...]      テイクを作る（E:/tmp/tsunarabe_voice/takes/<id>_<key>_<model>_<k>.mp3）
        python gen_voice_v2.py pick [id ...]     テイクを選んで assets/tsunagu-naraberu/voice/<id>_<key>.mp3 に置く（あとで norm_voice.py）

前の作り方（gen_voice_el.py）が不自然だった理由と、変えたこと:
- 安定度 0.0（いちばん揺れる）＋全行に感情の指示 2 つ＋「声の高さの幅がいちばん大きいテイク」を選んでいた → 高さの幅 20〜30 半音、読み違いも残った
- いまは「強さの段」（2〜5）を台詞ごとに決め、指示は強さ 3 から 1 つだけ、叫ぶ指示は強さ 5 だけ。安定度 0.5（Natural）
- テイクは eleven_v4 を 3 本・eleven_v3 を 2 本。読みが合っている（whisper と、かなで聞く CTC 2 つ）中から、強さに合った高さの幅に近いものを選ぶ
"""
import json, os, pathlib, re, subprocess, sys, difflib
import requests

ROOT = pathlib.Path(__file__).resolve().parents[2]
ASSET = ROOT / "assets" / "tsunagu-naraberu"
OUT = ASSET / "voice"
TAKES = pathlib.Path("E:/tmp/tsunarabe_voice/takes")
VOICE_ID = {"hinata": "HxuFAkkGVeQs1sDIMF5g", "rin": "JTlYtJrcTzPC71hMLOxo", "momo": "hMK7c1GPJmptCzI4bQIu", "suzu": "B8gJV1IhpuegLxdpXFOE",
            # 2026-11-28 依頼主「声は選んで」: voice_audition.py の試し録り（候補 4 つ×台詞 3 つ×2 本）から、読み・高さ・人物に合うかで選んだ
            "yui": "nvAEN8lxUT4UJcAyxcCQ",      # Koume – Sweet & Playful（いたずら好きの子）
            "koma": "wGSNAQwhUbFf1J43d5Tw",     # Toru – 少年から青年の落ち着いた声（えらそうな時計じかけの子）
            "akari": "xE6NbKmUvY3BhBzNAYsV",    # Chieko – Warm, Witty Grandma（ただ 1 つの年配の女の人の声。気の強いおばあさん）
            "shizuku": "ap9zmSxmFHMISXHjqIvs"}  # Naoko – Composed, Delicate（ていねいで静かな人。高さ 164Hz でアカリと聞き分けられる）
# 強さの段（2 ふだん・3 少し張る・4 強く・5 いちばん強い）
LEVEL = {"select": 2, "start": 3, "c1": 2, "c2": 2, "c3": 3, "c4": 4, "c5": 5, "ouch": 3, "danger": 3, "win": 4, "lose": 2,
         "f1": 3, "f2": 4, "f3": 4, "f4": 5, "off": 3, "hurt": 3}   # f1〜f4 決め技・off 相殺・hurt 重い被弾（11/28）
# 強さ 3〜5 で付ける指示（1 つだけ）。人物の性格に合わせる: もも・りんは叫ばせない
TAG = {
    "hinata": {3: "[excited]", 4: "[excited]", 5: "[shouting]"},
    "momo": {3: "[cheerful]", 4: "[cheerful]", 5: "[excited]"},
    "rin": {3: "[confident]", 4: "[determined]", 5: "[intense]"},
    "suzu": {3: "[playful]", 4: "[excited]", 5: "[shouting]"},
    "yui": {3: "[playful]", 4: "[excited]", 5: "[shouting]"},
    "koma": {3: "[confident]", 4: "[determined]", 5: "[intense]"},
    "akari": {3: "[confident]", 4: "[excited]", 5: "[shouting]"},
    "shizuku": {3: "[calm]", 4: "[determined]", 5: "[intense]"},
}
# 台詞の種類で強さ 2 でも付ける指示（悲しい・痛いは指示がないと明るく読まれる）
KIND_TAG = {"lose": "[disappointed]", "ouch": "[startled]", "danger": "[nervous]", "hurt": "[pained]"}
# 高さの幅（半音、10〜90%）の目安
RANGE = {2: 9.0, 3: 12.0, 4: 15.0, 5: 18.0}
# 読み間違えやすい語は送る文だけ仮名に（表示用の台詞は漢字のまま）
READ = {"くっ…！": "くぅ…！", "きゃっ…！": "きゃあ…！", "にひっ": "にひひ", "うわわっ！": "うわわ！", "にゃあっ！": "にゃあ！",
        "立て直す": "たてなおす", "すずの勝ち": "すずのかち", "解析完了": "かいせきかんりょう", "最適解": "さいてきかい",
        "証明、終了": "しょうめい、しゅうりょう", "びっくり箱": "びっくりばこ", "大・爆・発": "だい、ばく、はつ",
        "計算ミス": "けいさんミス", "計算どおり": "けいさんどおり", "当然の結果": "とうぜんのけっか", "負けない": "まけない",
        "勝ちっ": "かち", "よろしくね": "ヨロシクね", "勝っちゃった": "かっちゃった", "負けちゃった": "まけちゃった", "次は": "つぎは",
        # 試し録りで、どの声も同じに読み違えた語（11/28）: 浅葱→あさにじ・茜→あかん。打鐘・大時計は聞き取りの側がずれる
        "浅葱": "あさぎ", "茜": "あかね", "大時計": "おおどけい", "打鐘": "だしょう", "年の功": "としのこう", "五十年": "ごじゅうねん",
        "分です": "ぶんです", "正午の鐘": "しょうごのかね", "十二打": "じゅうにだ", "定刻": "ていこく", "誤差": "ごさ", "長針と短針": "ちょうしんとたんしん", "秒針": "びょうしん", "腰": "こし", "参りましょう": "まいりましょう"}
MODELS = [("eleven_v4", 3), ("eleven_v3", 2)]


def lines_from_js():
    # 台詞は辞書（text-ja.js）から引く。Node の既定は英語なので、先に日本語にする（英語で 189 本作ってしまった 11/28）
    base = "file:///" + str(ASSET).replace("\\", "/")
    # 物語で会う人たち（EXTRA）も入れる。ユイ・コマは 2 人分のキャラで声は 1 つなので、声の名前（voiceId）でまとめる
    js = f"const i = await import('{base}/i18n.js'); i.setLang('ja'); const m = await import('{base}/characters.js'); console.log(JSON.stringify([...m.CHARACTERS, ...m.EXTRA]));"
    out = subprocess.run(["node", "--input-type=module", "-e", js], capture_output=True, text=True, encoding="utf-8", check=True)
    d = {}
    for c in json.loads(out.stdout):
        d.setdefault(c.get("voiceId") or c["id"], c["lines"])
    assert re.search(r"[ぁ-ん]", d["hinata"]["c1"]), d["hinata"]["c1"]
    return d


def speak(text):
    t = text
    for k, v in READ.items():
        t = t.replace(k, v)
    t = re.sub(r"[っッ]+(?=[！!？?、。ー〜…♪\s]|$)", "", t)
    t = t.replace("〜", "ー").replace("♪", "").replace("…", "、").replace("・", "、")
    t = re.sub(r"、+(?=[！!？?。])", "", t).replace("。、", "。")
    return re.sub(r"^、+", "", t)


OVERRIDE = {("rin", "win"): "[confident]", ("momo", "lose"): "[sad]", ("akari", "lose"): "[thoughtful]", ("shizuku", "lose"): "[thoughtful]"}


def direction(cid, key):
    if (cid, key) in OVERRIDE:
        return OVERRIDE[(cid, key)]
    lv = LEVEL[key]
    if lv >= 3 and key not in KIND_TAG:
        return TAG[cid][lv]
    return KIND_TAG.get(key, "")


def tts(voice_id, text, model):
    body = {"text": text, "model_id": model, "language_code": "ja", "voice_settings": {"stability": 0.5, "similarity_boost": 0.8}}
    r = requests.post(f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}?output_format=mp3_44100_96",
                      headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "Content-Type": "application/json"}, json=body, timeout=180)
    r.raise_for_status()
    return r.content


def gen(ids):
    lines = lines_from_js()
    TAKES.mkdir(parents=True, exist_ok=True)
    for cid in ids:
        for key, text in lines[cid].items():
            if key not in LEVEL:
                continue
            d = direction(cid, key)
            sent = (d + " " if d else "") + speak(text)
            for model, n in MODELS:
                for k in range(n):
                    p = TAKES / f"{cid}_{key}_{model}_{k}.mp3"
                    if p.exists():
                        continue
                    p.write_bytes(tts(VOICE_ID[cid], sent, model))
            print(cid, key, sent, flush=True)


def prosody(path):
    import numpy as np, librosa
    y, sr = librosa.load(str(path), sr=22050)
    f0, vflag, _ = librosa.pyin(y, fmin=120, fmax=900, sr=sr, frame_length=1024)
    f = f0[vflag & ~np.isnan(f0)]
    if len(f) < 5:
        return 0.0
    st = 12 * np.log2(f / np.median(f))
    return float(np.percentile(st, 90) - np.percentile(st, 10))


def hira(t):
    import pykakasi
    kk = pykakasi.kakasi()
    s = "".join(x["hira"] for x in kk.convert(t))
    return re.sub(r"[^ぁ-ゖ]", "", s.replace("ー", ""))


def ratio(a, b):
    return difflib.SequenceMatcher(None, a, b).ratio() if a and b else 0.0


def load16(fn):
    import torch
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(fn), "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True)
    return torch.frombuffer(bytearray(r.stdout), dtype=torch.float32)


def kana_models():
    """かなで聞く CTC を 2 つ（言葉の知識で直さないので、読み違いが見える。memory feedback_voice_kana_asr）"""
    import torch
    from transformers import Wav2Vec2ForCTC, AutoTokenizer
    from huggingface_hub import hf_hub_download
    out = []
    for mn in ["vumichien/wav2vec2-large-xlsr-japanese-hiragana", "AndrewMcDowell/wav2vec2-xls-r-1b-japanese-hiragana-katakana"]:
        tk = AutoTokenizer.from_pretrained(mn); md = Wav2Vec2ForCTC.from_pretrained(mn).eval()
        try:
            sd = torch.load(hf_hub_download(mn, "pytorch_model.bin"), map_location="cpu")
        except Exception:
            from safetensors.torch import load_file
            sd = load_file(hf_hub_download(mn, "model.safetensors"))
        c = md.wav2vec2.encoder.pos_conv_embed.conv
        with torch.no_grad():
            if hasattr(c, "parametrizations"):
                c.parametrizations.weight.original0.copy_(sd["wav2vec2.encoder.pos_conv_embed.conv.weight_g"])
                c.parametrizations.weight.original1.copy_(sd["wav2vec2.encoder.pos_conv_embed.conv.weight_v"])
        del sd
        out.append((tk, md))
    return out


def kana_hear(models, fn):
    import torch
    x = load16(fn)
    x = torch.cat([torch.zeros(4000), x, torch.zeros(4000)]); x = (x - x.mean()) / torch.sqrt(x.var() + 1e-7)
    res = []
    for tk, md in models:
        with torch.no_grad():
            lg = md(x[None]).logits
        res.append(tk.decode(lg.argmax(-1)[0].tolist()))
    return res


def kata2hira(t):
    return "".join(chr(ord(c) - 0x60) if "ァ" <= c <= "ヶ" else c for c in t)


def judge(c, want, target):
    """読みが合うか（ok）と、選ぶ順（score 小さいほど良い）。11/28: もも「よろしくね」を CTC が 2 つとも「やらしくね」と聞いたのに通っていた
    → 2 つが同じ聞き取りで、台詞と 0.93 未満しか合わなければ読み違い（memory feedback_voice_kana_asr）"""
    k1, k2 = c["kana"]
    # 2 つの聞き取りが、台詞の同じ所を同じ字に聞き違えた（「よろしく」→ 2 つとも「やらしく」）なら読み違い
    def align(k):   # 台詞の 1 字ごとに、聞こえた字（同じ長さで置きかわった所だけ）
        m = {}
        for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, want, k, autojunk=False).get_opcodes():
            if op in ("equal", "replace") and i2 - i1 == j2 - j1:
                for d in range(i2 - i1):
                    m[i1 + d] = k[j1 + d]
        return m
    a1, a2 = align(k1), align(k2)
    same_wrong = any(i in a2 and a1[i] == a2[i] != want[i] for i in a1)
    bad = bool(re.search(r"[A-Za-z]", c["whisper"]))
    short = len(want) <= 4   # 短いかけ声（えいっ・にひっ）は、かなの聞き取り自体が当てにならない
    ok = (short or (c["w"] >= 0.75 and c["kr"] >= 0.7)) and not bad and not same_wrong
    return ok, round((0 if ok else 100) + abs(c["range"] - target) - 8 * c["kr"], 2)


def load_report():
    rp = ROOT / "_dev" / "tsunagu-naraberu" / "voice_report_v2.json"
    return rp, (json.loads(rp.read_text(encoding="utf-8")) if rp.exists() else [])


def place(entry, cands):
    cands.sort(key=lambda c: c["score"])
    best = cands[0]
    (OUT / f"{entry['id']}_{entry['key']}.mp3").write_bytes((TAKES / best["file"]).read_bytes())
    entry["best"], entry["others"] = best, cands[1:]
    flag = "" if best["ok"] else "  ⚠ 読みが合うテイクなし"
    print(f"{entry['id']} {entry['key']} {entry['line']} → {best['file']} 幅{best['range']} かな{best['kana']}{flag}", flush=True)


def repick(ids):
    """記録（voice_report_v2.json）の聞き取りから、いまの基準で選び直す（聞き取りはやり直さない）"""
    lines = lines_from_js()
    rp, report = load_report()
    for e in report:
        if e["id"] not in ids:
            continue
        want = hira(speak(lines[e["id"]][e["key"]]))
        cands = [e["best"], *e["others"]]
        for c in cands:
            c["ok"], c["score"] = judge(c, want, e["target"])
        place(e, cands)
    rp.write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")


def pick(ids, only=None):
    lines = lines_from_js()
    from faster_whisper import WhisperModel
    wm = WhisperModel("small", device="cpu", compute_type="int8")
    km = kana_models()
    rp, report = load_report()
    for cid in ids:
        for key, text in lines[cid].items():
            if key not in LEVEL or (only and key not in only):
                continue
            want = hira(speak(text))
            target = RANGE[LEVEL[key]]
            cands = []
            for p in sorted(TAKES.glob(f"{cid}_{key}_*.mp3")):
                segs, _ = wm.transcribe(str(p), language="ja", beam_size=5)
                heard = "".join(s.text for s in segs).strip()
                w = ratio(want, hira(heard))
                k1, k2 = (re.sub(r"[^ぁ-ゖ]", "", kata2hira(h)) for h in kana_hear(km, p))
                kr = min(ratio(want, k1), ratio(want, k2))
                rg = prosody(p)
                c = {"file": p.name, "whisper": heard, "w": round(w, 2), "kana": [k1, k2], "kr": round(kr, 2), "range": round(rg, 1)}
                c["ok"], c["score"] = judge(c, want, target)
                cands.append(c)
            if not cands:
                continue
            report = [e for e in report if not (e["id"] == cid and e["key"] == key)]
            entry = {"id": cid, "key": key, "line": text, "level": LEVEL[key], "target": target}
            place(entry, cands)
            report.append(entry)
            rp.write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    argv = sys.argv[2:]
    only = None
    if "--only" in argv:
        i = argv.index("--only"); only = set(argv[i + 1].split(",")); del argv[i:i + 2]
    cmd, ids = sys.argv[1], argv or list(VOICE_ID)
    if cmd == "pick":
        pick(ids, only)
    else:
        {"gen": gen, "repick": repick}[cmd](ids)
