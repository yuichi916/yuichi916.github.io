# 「正解の外側」サーガ 台本と組み立ての道具

seikai-00 / 02 / 03 / 04 / 01-3 / final の6ページは、ここの台本から作る。HTML と `assets/seikai/saga/saga-*.js` は手で直さない。

```
python tools/seikai-saga/mkbgs.py       # 背景の表 bgs.json を作る（saga/bg-*.jpg があればそれを使う）
python tools/seikai-saga/compile.py     # 台本 → ページ6枚。検査に落ちたら書かない
python -m http.server 8137              # 別の窓で。サイトの一番上の階層で動かす
python tools/seikai-saga/e2e.py         # 6本を自動で最後まで進めて、エラーと 404 を数える
```

- `src/*.txt` … 台本。`名前：せりふ`、`％機械の記録`、`@命令`、`=== 背景 曲 | 札`、`#### 章`。命令の一覧は compile.py の `OPS`。
- `voice.py` … 第三部のカイとリーンの声と、読み方の表。声のファイル名は台詞の原文から決まるので、台詞を1字でも直したら作り直す（環境変数 `ELEVENLABS_API_KEY`）。
- 表示と仕掛けは `assets/seikai/saga/saga-engine.js`。直したら `SAGA_VER=2 python …/compile.py` のように版を上げる。
- 正典は `docs/SEIKAI_SAGA.md`。名前の扱い・表紙に書いてはいけないことは、そちらの §4・§5・§18。
