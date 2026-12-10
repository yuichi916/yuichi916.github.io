"""75件のテスト文に付いた「人名の正解の印」を、人が目で見直すためのページを作る。
   python make_review.py      →  gold_review.html（選考用の75件）
   python make_review.py h3   →  gold_review_h3.html（モデルを決めたあとの新しい75件）
   ブラウザで開くだけ。どこにも送らない"""
import json, html, sys
from pathlib import Path

SET = sys.argv[1] if len(sys.argv) > 1 else "h2"
FUSERU = Path(__file__).resolve().parents[2]   # scripts/fuseru
SRC = {"h2": FUSERU / "cases_heldout2.json", "h3": FUSERU / "cases_heldout3.json"}[SET]
cases = json.loads(SRC.read_text(encoding="utf-8"))


def occ(text, v):
    o, i = [], text.find(v)
    while i >= 0:
        o.append((i, i + len(v)))
        i = text.find(v, i + 1)
    return o


rows = []
n_person = 0
for c in cases:
    spans = []
    for e in c["expect"]:
        if e["type"] != "person":
            continue
        for k, sp in enumerate(occ(c["text"], e["value"])):
            if "at" not in e or k in e["at"]:
                spans.append(sp)
    spans = sorted(set(spans))
    n_person += len(spans)
    t, out, last = c["text"], [], 0
    for a, b in spans:
        if a < last:
            continue
        out.append(html.escape(t[last:a]))
        out.append(f"<mark>{html.escape(t[a:b])}</mark>")
        last = b
    out.append(html.escape(t[last:]))
    names = "、".join(dict.fromkeys(t[a:b] for a, b in spans)) or "（人名なし）"
    rows.append(f"""<li data-id="{html.escape(c['id'])}"><p class="t">{''.join(out).replace(chr(10), '<br>')}</p>
<p class="n">印の付いた人名：{html.escape(names)}</p>
<label><input type="radio" name="{html.escape(c['id'])}" value="ok" checked> 合っている</label>
<label><input type="radio" name="{html.escape(c['id'])}" value="ng"> 直す所がある</label>
<input class="memo" placeholder="例：「森」も人名／「宮崎」は地名" ></li>""")

page = f"""<!doctype html><html lang="ja"><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>正解の印の見直し（{SET}・75件）</title>
<style>
body{{font:16px/1.8 "BIZ UDGothic",sans-serif;max-width:46rem;margin:2rem auto;padding:0 1rem;color:#1d1d1b;background:#f5f1e6}}
h1{{font:600 1.4rem "Yu Mincho",serif}} ol{{padding-left:2.2rem}} li{{border-top:1px solid #c9c1ad;padding:.8rem 0}}
mark{{background:none;border-bottom:3px solid #b23a26}} .n{{color:#555;font-size:.9rem;margin:.2rem 0}}
label{{margin-right:1rem}} .memo{{width:100%;margin-top:.3rem;font:inherit;padding:.2rem}}
button{{font:inherit;padding:.4rem 1rem;margin:1rem 0}} textarea{{width:100%;height:8rem}}
</style>
<h1>人名の正解の印を見直す（{"新しい75件" if SET == "h3" else "選考用の75件"}・{n_person}か所）</h1>
<p>朱の下線が「伏せるべき人名」として付けた印です。各件で次の2つだけ見てください。</p>
<ol style="padding-left:1.4rem"><li>下線の中に、人名でないものが混ざっていないか</li><li>下線の付いていない人名が残っていないか（名字だけ・読みがな・ローマ字も人名）</li></ol>
<p>直す所があれば「直す所がある」を選んで、欄に一言書いてください。最後に下のボタンで結果を作り、チャットに貼ってください。このページはどこにも通信しません。</p>
<ol>{''.join(rows)}</ol>
<button id="b">結果を作る</button><textarea id="o" readonly></textarea>
<script>
document.getElementById('b').onclick=()=>{{const r=[];document.querySelectorAll('li[data-id]').forEach(li=>{{const v=li.querySelector('input[type=radio]:checked').value;const m=li.querySelector('.memo').value.trim();if(v==='ng'||m)r.push(li.dataset.id+'\\t'+v+'\\t'+m);}});const o=document.getElementById('o');o.value='{SET} 見直し '+new Date().toISOString().slice(0,10)+'（直す所 '+r.filter(x=>x.includes('\\tng')).length+'件）\\n'+(r.join('\\n')||'全部合っている');o.select();}};
</script></html>"""
out = Path(__file__).with_name("gold_review.html" if SET == "h2" else f"gold_review_{SET}.html")
out.write_text(page, encoding="utf-8")
print(len(cases), "cases,", n_person, "person spans ->", out)
