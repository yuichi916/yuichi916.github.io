"""声のない人たち（ユイ・コマ・アカリ・シズク）の声を選ぶための試し録り（2026-11-28 依頼主「声は選んで」）。
候補ごとに、気分のちがう台詞 3 つを eleven_v4 で 2 本ずつ作り、読み（かなで聞く CTC 2 つと whisper）・声の高さを測る。
使い方: python voice_audition.py gen     試し録りを作る（E:/tmp/tsunarabe_voice/audition/<人>_<候補>_<台詞>_<k>.mp3）
        python voice_audition.py judge   測って audition.json と audition.html を書く
"""
import html, json, pathlib, re, sys
import numpy as np
import gen_voice_v2 as g

AUD = pathlib.Path("E:/tmp/tsunarabe_voice/audition")
# 候補（ElevenLabs の声の一覧から、年・性別・説明で絞った）。名前は一覧の表示名
CAND = {
    "yui": {"Koume": "nvAEN8lxUT4UJcAyxcCQ", "Mitsuki": "gARvXPexe5VF3cKZBian", "itsuki": "oAlEJuW30knHWhA6cF0e", "Kurumin": "UiDW9qKjB9LaJDdoINsZ"},
    "koma": {"Toru": "wGSNAQwhUbFf1J43d5Tw", "KouSudo": "d8K4L6ChE4wBDRh6uxtN", "Oira": "Mw7z4OZeUftXQhplQJxC", "Masaki": "WgK8RclhnOEJ7ks32p7h"},
    "akari": {"Chieko": "xE6NbKmUvY3BhBzNAYsV", "Kinako": "t3iNwCjYhE9IEQPVBlys", "Imoko": "BEpnUAbmbxOaW1cCYscA", "Hijiri": "nMLAJvHm96aMWubKsf0q"},
    "shizuku": {"Chieko": "xE6NbKmUvY3BhBzNAYsV", "Ayana": "sMn4G4mQjSqzhvSaltjg", "Naoko": "ap9zmSxmFHMISXHjqIvs", "Hijiri": "nMLAJvHm96aMWubKsf0q"},
}
KEYS = ["select", "c4", "lose"]
TAG = {"yui": "[playful]", "koma": "[confident]", "akari": "[confident]", "shizuku": "[calm]"}
N = 2


def gen():
    lines = g.lines_from_js()
    AUD.mkdir(parents=True, exist_ok=True)
    for cid, cands in CAND.items():
        for name, vid in cands.items():
            for key in KEYS:
                d = g.KIND_TAG.get(key) or (TAG[cid] if key == "c4" else "")
                sent = (d + " " if d else "") + g.speak(lines[cid][key])
                for k in range(N):
                    p = AUD / f"{cid}_{name}_{key}_{k}.mp3"
                    if not p.exists():
                        p.write_bytes(g.tts(vid, sent, "eleven_v4"))
            print(cid, name, flush=True)


def f0_median(path):
    import librosa
    y, sr = librosa.load(str(path), sr=22050)
    f0, vflag, _ = librosa.pyin(y, fmin=70, fmax=900, sr=sr, frame_length=1024)
    f = f0[vflag & ~np.isnan(f0)]
    return float(np.median(f)) if len(f) >= 5 else 0.0


def judge():
    from faster_whisper import WhisperModel
    wm = WhisperModel("small", device="cpu", compute_type="int8")
    km = g.kana_models()
    lines = g.lines_from_js()
    rows = []
    for cid, cands in CAND.items():
        for name in cands:
            r = {"id": cid, "name": name, "vid": cands[name], "takes": []}
            for key in KEYS:
                want = g.hira(g.speak(lines[cid][key]))
                for k in range(N):
                    p = AUD / f"{cid}_{name}_{key}_{k}.mp3"
                    segs, _ = wm.transcribe(str(p), language="ja", beam_size=5)
                    heard = "".join(s.text for s in segs).strip()
                    k1, k2 = (re.sub(r"[^ぁ-ゖ]", "", g.kata2hira(h)) for h in g.kana_hear(km, p))
                    c = {"file": p.name, "key": key, "whisper": heard, "w": round(g.ratio(want, g.hira(heard)), 2), "kana": [k1, k2],
                         "kr": round(min(g.ratio(want, k1), g.ratio(want, k2)), 2), "range": round(g.prosody(p), 1)}
                    c["ok"], _ = g.judge(c, want, g.RANGE[g.LEVEL[key]])
                    c["f0"] = round(f0_median(p))
                    r["takes"].append(c)
            t = r["takes"]
            r["ok"] = sum(c["ok"] for c in t)
            r["kr"] = round(float(np.mean([c["kr"] for c in t])), 2)
            r["f0"] = round(float(np.median([c["f0"] for c in t if c["f0"]])))
            rows.append(r)
            print(cid, name, "ok", r["ok"], "/", len(t), "kana", r["kr"], "f0", r["f0"], flush=True)
    (AUD / "audition.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")
    body = []
    for r in rows:
        au = "".join(f'<audio controls preload="none" src="{c["file"]}"></audio>' for c in r["takes"] if c["file"].endswith("_0.mp3"))
        body.append(f'<tr><td>{r["id"]}</td><td>{html.escape(r["name"])}</td><td>{r["ok"]}/{len(r["takes"])}</td><td>{r["kr"]}</td><td>{r["f0"]}Hz</td><td>{au}</td></tr>')
    (AUD / "audition.html").write_text('<!doctype html><meta charset="utf-8"><title>声の試し録り</title><style>body{font-family:sans-serif;background:#14121f;color:#eee}td{padding:4px 8px;border-bottom:1px solid #333}audio{height:30px;width:190px}</style>'
                                       f'<table><tr><th>人</th><th>候補</th><th>読みが合う</th><th>かな一致</th><th>高さ</th><th>選ぶ・勝負の声・負け</th></tr>{"".join(body)}</table>', encoding="utf-8")


if __name__ == "__main__":
    {"gen": gen, "judge": judge}[sys.argv[1]]()
