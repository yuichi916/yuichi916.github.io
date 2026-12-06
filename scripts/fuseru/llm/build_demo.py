# 公開版の fuseru.html と assets/fuseru-app.js から、手元のLLMを呼べる試作ページを作る。
#   python scripts/fuseru/llm/build_demo.py      （リポジトリの一番上で）
# できるもの：_dev/fuseru-llm/index.html と _dev/fuseru-llm/fuseru-app-llm.js
# 公開版との違いは、ここに並べた置き換えだけ。どれか1つでも見つからなければ止まる。
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[3]
OUT = ROOT / '_dev' / 'fuseru-llm'


def sub_once(text, old, new, label, regex=False):
    n = len(re.findall(old, text, flags=re.S)) if regex else text.count(old)
    if n != 1:
        sys.exit(f'置き換えに失敗：{label}（{n}か所）。公開版が変わったら build_demo.py を直す')
    return re.sub(old, lambda m: new, text, count=1, flags=re.S) if regex else text.replace(old, new, 1)


html = (ROOT / 'fuseru.html').read_text(encoding='utf-8')
rules = [
    # 通信先を 127.0.0.1:8083 の1か所だけ開け、表示回数の計測は外す
    (r'<!-- 通信ゼロの約束をブラウザに守らせる設定。.*?-->',
     '<!-- 試作版。公開版の CSP から、connect-src を手元の llama-server（127.0.0.1:8083）の1か所だけ開けた。\n'
     '     表示回数の計測（GoatCounter）は外した -->', 'CSP の説明', True),
    ("img-src 'self' data: https://viewsengineer.goatcounter.com; connect-src 'none';",
     "img-src 'self' data:; connect-src http://127.0.0.1:8083;", 'CSP', False),
    ('<meta name="robots" content="index, follow, max-image-preview:large">',
     '<meta name="robots" content="noindex">', 'robots', False),
    ('<title>伏せる — ', '<title>試作：手元のLLMで人名を足す — 伏せる — ', 'title', False),
    (r'<link rel="canonical"[^>]*>\n', '', 'canonical', True),
    (r'(?:<meta (?:property="og:|name="twitter:)[^>]*>\n)+', '', 'og・twitter', True),
    (r'<script type="application/ld\+json">.*?</script>\n', '', 'ld+json', True),
    # アイコンは読まない（必要な所だけ取ってきたとき、ルート直下の favicon.svg が無くても 404 を出さない）
    ('href="favicon.svg"', 'href="data:,"', 'favicon', False),
    ('<link rel="stylesheet" href="assets/fuseru.css">',
     '<link rel="stylesheet" href="../../assets/fuseru.css">\n<link rel="stylesheet" href="fuseru-llm.css">', 'CSS', False),
    ('<a class="zero" href="#how">通信ゼロ</a>', '<a class="zero" href="#how">試作版</a>', '右上の札', False),
    ('<a class="back" href="index.html">← Views Engineer</a>',
     '<a class="back" href="../../fuseru.html">← 公開版</a>', '上の戻るリンク', False),
    ('<a href="index.html">← Views Engineer のトップにもどる</a>',
     '<a href="../../fuseru.html">← 公開版の「伏せる」にもどる</a>', '下の戻るリンク', False),
    (r'(<p class="lead">名前・電話.*?</p>)',
     None, '説明の下に試作の札', True),
    ('<button type="button" class="btn" id="btn-add">選んだ所を伏せる</button>',
     '<button type="button" class="btn" id="btn-add">選んだ所を伏せる</button>\n'
     '        <label class="sel llm-key">LLMの鍵\n'
     '          <input type="password" id="llm-key" autocomplete="off" spellcheck="false" placeholder="--api-key-file の中身（なければ空）">\n'
     '        </label>\n'
     '        <button type="button" class="btn llm" id="btn-llm">手元のLLMで人名を探す</button>\n'
     '        <span class="llm-note" id="llm-note" aria-live="polite"></span>', 'LLMのボタン', False),
    (r'<!-- 表示回数の計測（GoatCounter）.*?<img class="gc"[^>]*>\n', '', 'GoatCounter', True),
    ('<script src="data/fuseru/', '<script src="../../data/fuseru/', None, False),
    ('<script src="assets/fuseru-core.js"></script>', '<script src="../../assets/fuseru-core.js"></script>', 'core', False),
    # fuseru-llm.js が先。app は読み込んだ時点で window.FuseruLLM があればボタンをつなぐ
    ('<script src="assets/fuseru-app.js"></script>',
     '<script src="fuseru-llm.js"></script>\n<script src="fuseru-app-llm.js"></script>', 'app', False),
]
TAG = ('    <p class="lead demo-tag">試作版です。ルールで見つからない人名を、このPCの中で動くLLM（127.0.0.1:8083）に探させます。'
       'この版だけは文章を 127.0.0.1:8083 に送ります。下の「仕組み」の説明は公開版のものです。</p>')
for old, new, label, rx in rules:
    if label is None:  # data/fuseru/ の3本は、まとめて置き換える
        html = html.replace(old, new)
        continue
    if new is None:
        new = r'\1'
        m = re.search(old, html, flags=re.S)
        if not m:
            sys.exit(f'置き換えに失敗：{label}')
        html = html[:m.end()] + '\n' + TAG + html[m.end():]
        continue
    html = sub_once(html, old, new, label, rx)

app = (ROOT / 'assets' / 'fuseru-app.js').read_text(encoding='utf-8')
app = sub_once(app, "  F.TYPES.forEach(function (t) { state.enabled[t.key] = t.on; });\n",
               "  F.TYPES.forEach(function (t) { state.enabled[t.key] = t.on; });\n" + r'''
  // ---------------------------------------------------------------- 試作：手元のLLMで人名を足す
  // LLMが挙げた名前は「手で足した所」と同じ仕組み（state.include）に入れる。伏せるのは今までどおりコード
  var llmBtn = $('btn-llm');
  if (llmBtn && window.FuseruLLM) llmBtn.addEventListener('click', function () {
    var note = $('llm-note'); var text = src.value; if (!text) return;
    llmBtn.disabled = true; note.textContent = '探しています…';
    var t0 = performance.now();
    var keyBox = $('llm-key');
    window.FuseruLLM.findNames(text, keyBox ? keyBox.value.trim() : '').then(function (names) {
      var added = 0;
      names.forEach(function (n) {
        if (text.indexOf(n) < 0) return;
        if (state.include.some(function (m) { return m.type === 'person' && m.value === n; })) return;
        // ルールがすでに人名として伏せている所は足さない
        var covered = state.spans.some(function (s) { return s.type === 'person' && s.value === n; });
        if (covered) return;
        state.include.push({ type: 'person', value: n, llm: true }); added++;
      });
      note.textContent = 'LLMが ' + added + ' 件を足しました（' + ((performance.now() - t0) / 1000).toFixed(1) + '秒）';
      render();
    }).catch(function (e) { note.textContent = 'LLMにつながりません：' + e.message; })
      .finally(function () { llmBtn.disabled = false; });
  });
''', 'LLMのボタンの処理')
app = sub_once(app, "    var manualKeys = {};\n",
               "    var manualKeys = {}, llmKeys = {};\n"
               "    state.include.forEach(function (m) { if (m.llm) llmKeys[F.keyOf(m.type, m.value)] = true; });\n", 'llmKeys')
app = sub_once(app, "(s.rule === 'manual' ? ' manual' : '')",
               "(s.rule === 'manual' ? (llmKeys[k] ? ' llm' : ' manual') : '')", 'LLMの印')
app = '/* build_demo.py が assets/fuseru-app.js から作った試作版。直接は直さない */\n' + app

OUT.mkdir(parents=True, exist_ok=True)
(OUT / 'index.html').write_text(html, encoding='utf-8', newline='\n')
(OUT / 'fuseru-app-llm.js').write_text(app, encoding='utf-8', newline='\n')
print('できました：', OUT / 'index.html', OUT / 'fuseru-app-llm.js')
