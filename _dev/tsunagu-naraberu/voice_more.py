"""読みが合うテイクが無かった台詞に、eleven_v4 のテイクを足す（gen_voice_v2.py の続き）。
使い方: python voice_more.py <id>:<key>[,<key>...] [...] [--n 6]
"""
import sys
import gen_voice_v2 as g

argv = sys.argv[1:]
n = 6
if "--n" in argv:
    i = argv.index("--n"); n = int(argv[i + 1]); del argv[i:i + 2]
lines = g.lines_from_js()
for spec in argv:
    cid, keys = spec.split(":")
    for key in keys.split(","):
        d = g.direction(cid, key)
        sent = (d + " " if d else "") + g.speak(lines[cid][key])
        have = len(list(g.TAKES.glob(f"{cid}_{key}_eleven_v4_*.mp3")))
        for k in range(have, have + n):
            (g.TAKES / f"{cid}_{key}_eleven_v4_{k}.mp3").write_bytes(g.tts(g.VOICE_ID[cid], sent, "eleven_v4"))
        print(cid, key, "takes", have + n, flush=True)
