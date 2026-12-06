# 伏せる × 手元のLLM

「[伏せる](https://yuichi916.github.io/fuseru.html)」のルールが見逃す人名を、手元のLLMに挙げさせる実験の一式です。
LLMに頼むのは「この文に出てくる人名を挙げて」だけで、伏せるのはこれまでどおりコードです。

サイト全体のリポジトリなので、必要な所だけを取ってくるのがおすすめです。

```bash
git clone --depth 1 --filter=blob:none --sparse https://github.com/yuichi916/yuichi916.github.io
cd yuichi916.github.io
git sparse-checkout set --no-cone 'assets/fuseru*' data/fuseru/ scripts/fuseru/ _dev/fuseru/ _dev/fuseru-llm/
```

`build_demo.py` で試作ページを作り直すときは、公開版の `fuseru.html` も要ります（`git sparse-checkout add fuseru.html`）。

| ファイル | すること |
|---|---|
| `eval_hybrid.mjs` | ルール＋LLMの一覧で、75件のテスト文の漏れ・適合率・再現率を数える |
| `eval_rewrite.mjs` | LLMに伏せ字の文ごと書かせるやり方と比べる |
| `check_thinking.mjs` | Qwen3 の考えるモードと `max_tokens` で、答えの欄が空になるかを見る |
| `verify_cors.py` | llama-server の起動のしかたごとに、別の Origin のページから何ができるかを Chrome で確かめる |
| `build_demo.py` | 公開版の `fuseru.html` から、手元のLLMを呼べる試作ページ（`_dev/fuseru-llm/`）を作る |
| `shoot_demo.py` | 試作ページの画面を撮る（記事の画像） |
| `cache/` | 記事の数字を出したときのLLMの答え |

## LLMを動かさずに、同じ数字を出す

`cache/` に答えが残っているので、Node.js（18以上）だけで数え直せます。

```bash
cd scripts/fuseru/llm
node eval_hybrid.mjs --set h2 --no-llm                          # ルールだけ：人名の漏れ 90か所中35
node eval_hybrid.mjs --set h2 --model qwen3-1.7b --merge v1     # 10
node eval_hybrid.mjs --set h2 --model qwen3-coder-30b --merge v1  # 8
node eval_hybrid.mjs --set h2 --model gpt-oss-20b --merge v1    # 2
node eval_hybrid.mjs --set h2 --model gpt-oss-20b --merge v3    # 0（外れを見て直した版）
node eval_hybrid.mjs --set h2 --model qwen3-1.7b --concat 15    # 15件ずつまとめて渡す：23
node eval_rewrite.mjs --model gpt-oss-20b --list-masked         # 書かせる：10、挙げさせる（伏せたあとの文から）：12
node eval_rewrite.mjs --model qwen3-1.7b --list-masked          # 書かせる：31、挙げさせる（伏せたあとの文から）：14
```

- `--set h2` は `../cases_heldout2.json` の75件です。
- `--merge v1` は初めて通したときの足し方、`v3` は外れを見たあとに直した足し方（空白を無視して探す、括弧を分ける、漢字の前後、ルールとの重なり）です。
- `--model` は `cache/` のファイル名の頭です（`qwen3-1.7b`、`qwen3-coder-30b`、`gpt-oss-20b`、`qwen3-1.7b-think`）。
- `--concat` で答えがあるのは、`qwen3-1.7b` の 3・5・8・15、`gpt-oss-20b` の 3・15、`qwen3-coder-30b` の 15 です。
- `cache/` にない組み合わせを指定すると、llama-server に聞きにいきます。

## LLMを動かして測り直す

```bash
cd scripts/fuseru/llm
python -c "import secrets; open('llm.key', 'w').write(secrets.token_urlsafe(24))"   # 鍵を作る。.gitignore 済み
llama-server -hf lmstudio-community/gpt-oss-20b-GGUF -hff gpt-oss-20b-MXFP4.gguf --host 127.0.0.1 --port 8083 \
  --api-key-file llm.key -c 8192 --fit on -fa on --jinja -t 16
node eval_hybrid.mjs --set h2 --model my-gpt-oss --port 8083 --merge v1 --key-file llm.key   # 別の端末で
```

`--model` に新しい名前を付けると、答えを `cache/my-gpt-oss_h2.json` に残します。2回目からはそこを読みます。

- 鍵は `python -c` で作ってください。Windows PowerShell 5.1 の `>` は UTF-16 で書くので、llama-server が鍵を読めません。
- 行の終わりの `\` は bash の書き方です。PowerShell では `` ` `` に替えるか、1行にまとめます。
- `-hf` は Hugging Face からモデルを取ってきます。手元に .gguf があれば `-m <ファイル>` でも同じです。Qwen3-1.7B は `-hf unsloth/Qwen3-1.7B-GGUF:Q4_K_M` です。

使ったモデルは次の3つです。

- Qwen3-1.7B Q4_K_M（[unsloth/Qwen3-1.7B-GGUF](https://huggingface.co/unsloth/Qwen3-1.7B-GGUF)）
- gpt-oss-20b MXFP4（[lmstudio-community/gpt-oss-20b-GGUF](https://huggingface.co/lmstudio-community/gpt-oss-20b-GGUF)）
- Qwen3-Coder-30B-A3B-Instruct UD-Q4_K_XL（[unsloth/Qwen3-Coder-30B-A3B-Instruct-GGUF](https://huggingface.co/unsloth/Qwen3-Coder-30B-A3B-Instruct-GGUF)）

## 試作ページ

```bash
cd scripts/fuseru/llm
llama-server -hf unsloth/Qwen3-1.7B-GGUF:Q4_K_M --host 127.0.0.1 --port 8083 \
  --cors-origins http://127.0.0.1:8790 --api-key-file llm.key \
  -c 8192 --fit on -fa on --jinja -t 16
python -m http.server 8790 --bind 127.0.0.1 --directory ../../..    # 別の端末で。リポジトリの一番上を配信する
```

http://127.0.0.1:8790/_dev/fuseru-llm/ を開き、`llm.key` の中身を「LLMの鍵」に入れて、「手元のLLMで人名を探す」を押します。
鍵はページのメモリに置くだけで、保存しません。

`localhost:8790` で開くとつながりません。ブラウザが送る Origin が `--cors-origins` に書いた `http://127.0.0.1:8790` と違うからです。
`shoot_demo.py` の定例メモの文では、Qwen3-1.7B が足すのは KAITO MIYAZAWA の1件です。斎藤・森・林まで足されるのは gpt-oss-20b のときです。

`--cors-origins` と `--api-key-file` は外さないでください。何も指定しないと、ブラウザで開いたほかのページからも手元のLLMを呼べます。

公開版との違いは `build_demo.py` に並べた置き換えだけです。公開版を直したら、`python scripts/fuseru/llm/build_demo.py` で作り直します。

## テスト文と数え方

- テスト文は架空の75件です（`../cases_heldout2.json`）。検出器のコードを見せずに、別のAI（Claude）のセッションに書いてもらいました。
- ルールは、このテストに初めて通した時点の版（`../../../_dev/fuseru/fuseru-core.frozen.js`）で固定しています。
- 漏れは、伏せるべき所の文字が1文字でも伏せられずに残ったら1か所と数えます。
- 適合率・再現率は、種類が同じで範囲が半分以上重なれば当たり（IoU 0.5以上）です。
