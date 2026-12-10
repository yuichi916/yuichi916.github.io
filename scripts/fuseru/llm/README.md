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
| `eval_hybrid.mjs` | ルール＋LLMの一覧で、テスト文の漏れ・適合率・再現率を数える |
| `eval_rewrite.mjs` | LLMに伏せ字の文ごと書かせるやり方と比べる |
| `cloud_roundtrip.mjs` | 伏せた文を Claude に渡し、返事の `[人名1]` が元の名前に戻るかを数える |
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

# 12月8日に足した分（10月の日本語モデルの表から選び直した Gemma 4 12B など）
node eval_hybrid.mjs --set h2 --model gemma4-12b --merge v1                        # 0
node eval_hybrid.mjs --set h2 --model rep2-gemma4-12b --merge v1                   # 2回目も0（rep3- は3回目）
node eval_hybrid.mjs --set h2 --model gemma4-12b --merge v1 --concat 15            # 長い文書5本をそのまま：2
node eval_hybrid.mjs --set h2 --model gemma4-12b --merge v1 --concat 15 --chunk 180  # 180字ずつに切って：1
node eval_hybrid.mjs --set h3 --no-llm                                             # 新しい75件、ルールだけ：153か所中66
node eval_hybrid.mjs --set h3 --model gemma4-12b --merge v1                        # 4
node eval_hybrid.mjs --set h3 --model gemma4-12b --merge v3                        # 直した版でも4（残る名前が入れ替わる）
node eval_hybrid.mjs --set h3 --model gpt-oss-20b --merge v1                       # 5
```

- `--set h2` は `../cases_heldout2.json` の75件です。
- `--set h3` は `../cases_heldout3.json` の75件です。モデルを Gemma 4 12B に決めたあとで、別のAI（Claude）のセッションに新しく書いてもらいました。印は人名だけです（153か所）。
- 新しい75件の印は、2026-12-09 に記事の筆者が `review/gold_review_h3.html` で1件ずつ見直しました。直す所はありませんでした（`review/h3_review_2026-12-09.txt`）。選考用の75件の印は見直していません。見直しのページは `python review/make_review.py h3` で作り直せます。
- `--merge v1` は初めて通したときの足し方、`v3` は外れを見たあとに直した足し方（空白を無視して探す、括弧を分ける、漢字の前後、ルールとの重なり）です。
- `--model` は `cache/` のファイル名の頭です。h2 は `qwen3-1.7b`、`qwen3-coder-30b`、`gpt-oss-20b`、`qwen3-1.7b-think`、`gemma4-12b`、`gemma4-e4b`、`llama31-swallow-8b`、`qwen3-swallow-8b`、`qwen35-9b`、`llmjp41-8b`、`sarashina22-3b`（最後の2つは答えが取れず、すべて空）。同じ75件を流し直した答えは `rep2-` と `rep3-` を頭に付けた名前です（`gemma4-12b`、`gpt-oss-20b`、`qwen3-1.7b`）。h3 は `gemma4-12b`、`gemma4-e4b`、`llama31-swallow-8b`、`qwen3-swallow-8b`、`qwen35-9b`、`gpt-oss-20b`。
- `--concat` で答えがあるのは、`qwen3-1.7b` の 3・5・8・15、`gpt-oss-20b` の 3・15、`qwen3-coder-30b` の 15、`gemma4-12b` の 15 です。
- `--chunk 180` は、まとめた文書を、改行か「。」の切れ目で180字以内に切って別々に聞き、返ってきた名前を合わせます。答えがあるのは `--concat 15` の `gemma4-12b`、`gpt-oss-20b`、`qwen3-1.7b` です。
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

主に使ったモデルは次のとおりです。ほかの日本語モデルのファイルは [RTX 4070（12GB）で動く日本語ローカルLLM 実測表](https://yuichi916.github.io/local-llm-ja.html) に載せています。

- Gemma 4 12B Q4_K_M（[unsloth/gemma-4-12b-it-GGUF](https://huggingface.co/unsloth/gemma-4-12b-it-GGUF)、`-hf unsloth/gemma-4-12b-it-GGUF:Q4_K_M`）
- Qwen3-1.7B Q4_K_M（[unsloth/Qwen3-1.7B-GGUF](https://huggingface.co/unsloth/Qwen3-1.7B-GGUF)）
- gpt-oss-20b MXFP4（[lmstudio-community/gpt-oss-20b-GGUF](https://huggingface.co/lmstudio-community/gpt-oss-20b-GGUF)）
- Qwen3-Coder-30B-A3B-Instruct UD-Q4_K_XL（[unsloth/Qwen3-Coder-30B-A3B-Instruct-GGUF](https://huggingface.co/unsloth/Qwen3-Coder-30B-A3B-Instruct-GGUF)）

## 伏せた文を Claude に渡す（12月10日）

伏せた文だけを Claude に渡し、返事の `[人名1]` などが元の名前に戻るかを数えます。返事は `cache/cloud-*.json` に残してあるので、送らずに同じ数字を出せます。

```bash
node cloud_roundtrip.mjs --set h3 --task summary        --name sonnet-5.5      # 3行で要約：戻せない記号が残った件 1（2回目 sonnet-5.5-r2 は 0）
node cloud_roundtrip.mjs --set h3 --task translate      --name sonnet-5.5      # 英訳：46（sonnet-5.5-r2 も 46、opus-5.5 は 44）
node cloud_roundtrip.mjs --set h3 --task translate-keep --name sonnet-5.5      # 英訳＋「記号はそのまま残して」：1（opus-5.5 は 0）
node cloud_roundtrip.mjs --set h2 --concat 15 --task translate-keep --name sonnet-5.5   # 長い文書4本：1
```

- 伏せ方は記事の表と同じ（凍結版のルール＋Gemma 4 12B の答え、足し方 v1）。人名の記号が1つも無い文は送っていません。
- 「伏せた名前が返事に出てきた件」は、伏せすぎた所（`[人名1]稿`、`[人名1]因不明`）から名前を言い当てられた文です。7回の測定を合わせると m002・m029・m049 の3件でした。
- 自分で送るときは `--via claude --model claude-sonnet-5-5` を足します（ログイン済みの Claude Code を、設定・記憶・道具を切って呼びます。作業フォルダなどの環境情報は約1,000トークン自動で付きます）。`--url` で OpenAI 互換の API にも送れますが、こちらは偽のサーバーでしか試していません。
- テスト文を書いたのも Claude です。ほかのクラウドのAIでは測っていません。

## 試作ページ

```bash
cd scripts/fuseru/llm
llama-server -hf unsloth/gemma-4-12b-it-GGUF:Q4_K_M --host 127.0.0.1 --port 8083 \
  --cors-origins http://127.0.0.1:8790 --api-key-file llm.key \
  -c 8192 --fit on -fa on --jinja -t 16
python -m http.server 8790 --bind 127.0.0.1 --directory ../../..    # 別の端末で。リポジトリの一番上を配信する
```

http://127.0.0.1:8790/_dev/fuseru-llm/ を開き、`llm.key` の中身を「LLMの鍵」に入れて、「手元のLLMで人名を探す」を押します。
鍵はページのメモリに置くだけで、保存しません。

`localhost:8790` で開くとつながりません。ブラウザが送る Origin が `--cors-origins` に書いた `http://127.0.0.1:8790` と違うからです。
`shoot_demo.py` の定例メモの文では、Gemma 4 12B が KAITO MIYAZAWA・斎藤・小松・森・林を足します（「小松ひなた」のひなたは残ります）。Qwen3-1.7B が足すのは KAITO MIYAZAWA の1件です。

`--cors-origins` と `--api-key-file` は外さないでください。何も指定しないと、ブラウザで開いたほかのページからも手元のLLMを呼べます。

公開版との違いは `build_demo.py` に並べた置き換えだけです。公開版を直したら、`python scripts/fuseru/llm/build_demo.py` で作り直します。

## テスト文と数え方

- テスト文は架空の75件です（`../cases_heldout2.json`）。検出器のコードを見せずに、別のAI（Claude）のセッションに書いてもらいました。
- `../cases_heldout3.json` は、モデルを選んだあとに同じやり方で書いてもらった75件です。前のテスト文と、どのモデルを試すかも見せていません。
- ルールは、このテストに初めて通した時点の版（`../../../_dev/fuseru/fuseru-core.frozen.js`）で固定しています。
- 漏れは、伏せるべき所の文字が1文字でも伏せられずに残ったら1か所と数えます。
- 適合率・再現率は、種類が同じで範囲が半分以上重なれば当たり（IoU 0.5以上）です。
