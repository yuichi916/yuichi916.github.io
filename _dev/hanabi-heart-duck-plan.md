# 一筆花火2 おまけ「横から見たハート」実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 題名の空にハートをひと筆で描くと、ハートの花火が開き、空が90°回ってアヒルに見える（約4秒）。

**Architecture:** 判定は raku.js に heartScore を足す（星の判定と同じ下ごしらえを使う）。動画の星212個の3D座標と、回し方・投影・画面への収め方は新しい duck.js（DOM なし・node で検査できる）。main.js は題名の空の線（tdUp/tdFx）から duck.js を呼び、毎コマ fx の光の粒で星を描く。新しい描画の仕組みは足さない。

**Tech Stack:** 素の ES modules（ブラウザ・node 両方）、検査は node の .mjs、画面の確かめは Python Playwright（channel="chrome"）。

**Spec:** `E:\wt\hitofude-pro\_dev\hanabi-heart-duck-design.md`

## Global Constraints
- 触るのは `hanabi/`・`tests/`・`_dev/` だけ。`hitofude.html`・`core.js` には触らない
- 字は出さない（実績の名前を除く）
- 星の判定（starScore / STAR_OK）と落書き帳の入口は今のまま動く
- 初めて起動した人でも開く（DB.meta.wins などの条件をつけない）。「おしい」の一言は出さない
- 星は最初から最後まで同じ色（変身に見せない）。目の星だけ、アヒルが見えたあと青白く光る
- 回し方は動画 v4b と同じキー: (0s,0°) (0.20s,6°) (0.367s,25°) (0.50s,70°) (0.80s,90°)、単調な3次補間（PCHIP）
- 新しい音源は足さない（audio.js の boom / whoosh / note / ui から選ぶ）
- コミットは `feat/hitofude-pro` に。push と公開（サイト・Playgama）はしない（依頼主の了解が要る）
- コミットの末尾: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`

## Review Focus
1. 4秒の演出の途中で「始める」などを押して題名画面を離れる → 演出が止まり、戻ったとき空にまた線が引ける（S.tdGo が 1 のまま残らない）→ Task 3 の画面の確かめに入れた
2. 星を描いた人の線がハートと取られる → 落書き帳が開かなくなる → Task 1 の検査（星の90通りはどれもハートでない）と Task 3 の画面の確かめ
3. 小さすぎるハート（今の星と同じ「短辺 18% 未満」）→ 何も起きない（小さなアヒルが出て崩れない）→ Task 3
4. 2回目以降に描く → また見られる。実績と「初めて」の計測は1回だけ → Task 3
5. 縦長のスマホ（390×844）で画面の端にハートを描く → アヒル（ハートより横に広い）も画面に収まる → Task 2 の fitDuck の検査と Task 3 の撮影

---

### Task 1: ハートの判定 heartScore

**Files:**
- Modify: `hanabi/raku.js`（starScore の下に足す。resample / fitBox / rot をそのまま使う）
- Create: `tests/hanabi_duck_test.mjs`

**Interfaces:**
- Produces: `export function heartScore(pts: number[][]): number`（0〜1。pts は画面の [x, y] の列）、`export const HEART_OK: number`

- [ ] **Step 1: 失敗する検査を書く** — `tests/hanabi_duck_test.mjs`（hanabi_raku_test.mjs と同じ ok() と乱数 rnd の書き方）
  - ハートの手書き: 型は sim.js の SHAPES.heart と同じ式。書き始めを 8 か所（上のくぼみ・下のとがり・左右など、曲線の 0〜7/8）× 向き 2（時計回り・反時計回り）× ゆがみ 6 通り（なし / noise 14 / noise 22+smooth / rot ±0.25 + noise 12 / sx 1.3 / sy 1.3 / gap 40）→ **全部 `heartScore >= HEART_OK`**
  - ハートでない形: hanabi_raku_test.mjs の `others` と同じ14形（丸・二重丸・渦・八の字・三角・四角・五角・六角・家の輪郭・三つ輪・とげとげ星の輪郭・ぎざぎざ・七芒星。ハートは除く）＋ **下向きの三角（▽）・楕円（横 1.4 倍）・しずく形** → **全部 `heartScore < HEART_OK - 0.04`**
  - 星の90通り（hanabi_raku_test.mjs の star(s, d, o) と同じ作り）→ **全部 `heartScore < HEART_OK`**、かつ `starScore > heartScore`
  - でたらめな落書き 3000 本（hanabi_raku_test.mjs と同じ作り）→ **開くのは 0 本**
  - 終わりに `hanabi_duck_test: ALL PASS` / `FAIL n` を出し、失敗で exit 1

- [ ] **Step 2: 走らせて落ちるのを見る** — `node tests/hanabi_duck_test.mjs` → `heartScore` が無いので import で落ちる

- [ ] **Step 3: `heartScore(pts)` を raku.js に書く**
  - 閉じているか: starScore と同じ（書き終わりが書き始めから大きさの 0.42 以内）
  - 回った角度の合計: 250〜470°（ハートは一周。星は 2 周なので落ちる）
  - 型との近さ: 型は SHAPES.heart の式を書き始め 16 通り × 2 向きで resample した列。fitBox でそろえ、rot(−0.35〜0.35, 0.07 刻み) で一番近いものとの平均距離 → `1 - best / 0.7071`（starScore と同じ換算）
  - ▽と分けられないときは、上のくぼみ（型の上の真ん中付近で線が下へ折れ返る）を条件に足す。どう分けるかは検査が決める
  - `HEART_OK` は 0.78 から始め、検査が全部通る値にする

- [ ] **Step 4: 走らせて通るのを見る** — `node tests/hanabi_duck_test.mjs` → `ALL PASS`。`node tests/hanabi_raku_test.mjs` も `ALL PASS`（星の判定が変わっていない）

- [ ] **Step 5: コミット** — `git add hanabi/raku.js tests/hanabi_duck_test.mjs` → `feat(hanabi): 題名の空のハートの判定`

---

### Task 2: 星の並びと回し方 duck.js

**Files:**
- Create: `_dev/hanabi-duck-export.py`（`E:\code-shorts\fwduck\stars.npz` と `E:\code-shorts\fwduck\cams.py` の定数を読み、duck.js のデータ部分を書き出す。来歴を残すため）
- Create: `hanabi/duck.js`
- Modify: `tests/hanabi_duck_test.mjs`（足す）

**Interfaces:**
- Consumes: なし
- Produces（すべて duck.js から export）:
  - `DUCK_P: number[][]` — 212 個の [x, y, z]（m、花火の開く点からの相対、z が上。小数 1 桁）
  - `DUCK_EYE: number[]` — 目の星の番号（stars.npz の lab == 2）
  - `DUCK_HPX: number` — 動画のカメラでの az 0 のハートの高さ（px）。duckXY の単位を px に戻すため
  - `DUCK_REF: {az: number, i: number, x: number, y: number}[]` — 書き出し時に cams.proj_np で計算した答え（az 0・45・90 × 星 4 個）。検査で投影が動画と一致するかを見るため
  - `orbitAz(t: number): number` — 秒 → 度。t ≤ 0 は 0、t ≥ 0.80 は 90。キーは Global Constraints の5点、PCHIP（Fritsch–Carlson）
  - `duckXY(az: number): number[][]` — 212 個の [x, y]。cams.py の pose / proj_np と同じ式（RC 2000・HC 30・B の高さ 382・PITCH は cams.py と同じ値）で投影し、花火の開く点の写る位置を原点に、**az 0 のハートの高さを 1** とした単位（x 右・y 下）
  - `fitDuck(box: {x0: number, y0: number, x1: number, y1: number}, W: number, H: number): {ox: number, oy: number, u: number}` — 描いたハートの外枠 box（ワールド座標の px）から、原点 (ox, oy) と倍率 u（px / ハートの高さ）を決める。ハートの高さ = box の高さを `[0.35, 0.70] × min(W, H)` に収めた値、az 0 のハートの外枠の中心 = box の中心。そのうえで az 0 と az 90 の両方の外枠が `[0.04W, 0.96W] × [0.04H, 0.96H]` に入るよう ox, oy をずらし、ずらしても入らなければ u を縮める
  - `HD = { open: 0.35, hold: 0.30, orb: 0.80, duck: 1.50, drop: 1.00 }` — 各場面の長さ（秒）。合計 3.95 秒

- [ ] **Step 1: 失敗する検査を足す**
  - `DUCK_P.length === 212`、`DUCK_EYE.length >= 1`
  - `DUCK_REF` の全部で `duckXY(az)[i]` を ×（ハートの高さ）に戻した値が答えと 0.5px 以内（`DUCK_HPX` を掛けて px に戻す）
  - 向きの検査: az 0 の点の集まりと SHAPES.heart の曲線（400 点）の平均の最近傍距離（双方向、ハートの高さ単位）が **0.03 未満**、az 90 では **0.08 超**（左右や上下の取り違えをここで落とす）
  - `orbitAz`: 0→0、0.20→6、0.367→25、0.50→70、0.80→90、1.5→90、0〜0.8 を 0.01 刻みで単調に増える
  - `fitDuck`: 画面 390×844・1280×720・907×510 × 描いた位置（中央・左上の隅・右下の隅・画面より大きい）で、az 0 と az 90 の外枠が 4% の余白の内側。中央に描いた中くらいのハートでは u が box の高さと 1px 以内で一致

- [ ] **Step 2: 走らせて落ちるのを見る** — `node tests/hanabi_duck_test.mjs` → duck.js が無いので落ちる

- [ ] **Step 3: 書き出しと duck.js を書く** — `python _dev/hanabi-duck-export.py` で `hanabi/duck.js` の先頭のデータ（DUCK_P・DUCK_EYE・DUCK_REF・投影の定数）を書き、関数はその下に手で書く。書き出しは関数の部分を消さない（データの部分を印の行で挟んで置き換える）

- [ ] **Step 4: 走らせて通るのを見る** — `node tests/hanabi_duck_test.mjs` → `ALL PASS`

- [ ] **Step 5: コミット** — `git add _dev/hanabi-duck-export.py hanabi/duck.js tests/hanabi_duck_test.mjs` → `feat(hanabi): 横から見るとアヒルになるハートの星の並び`

---

### Task 3: 題名の空につなぐ・実績・計測

**Files:**
- Modify: `hanabi/main.js`（import、tdUp、tdFx、titleFx、題名画面の出入り 165 行目付近、achCheck の呼び出し）
- Modify: `hanabi/ach.js`（raku10 の下に1つ）
- Create: `_dev/hanabi-duck-check.py`（画面の確かめ）

**Interfaces:**
- Consumes: Task 1 の `heartScore`・`HEART_OK`、Task 2 の `DUCK_P`・`DUCK_EYE`・`orbitAz`・`duckXY`・`fitDuck`・`HD`
- Produces: `S.hd`（演出中の状態 `{t, ox, oy, u, seen}`、無ければ null）、`DB.meta.duck`（見た回数）、実績 `duck`、`window.HANABI.S` から読める

- [ ] **Step 1: 画面の確かめを先に書く** — `_dev/hanabi-duck-check.py <配信フォルダ> <index までの道> <出力>`（hanabi-e2e.py と同じ起動: hanabi-serve.py・channel="chrome"・pageerror と console.error を集める）。題名画面で最初のタップ（S.entryOn を外す）のあと、マウスでなぞる。1280×720 と 390×844 で:
  - ハート（画面中央・短辺の 50%）→ 火が届いたあと `S.hd` ができる。演出の 0.5・1.0・1.6・2.5 秒で撮る（`out/<幅>_<秒>.png`）。終わると `S.hd === null`・`S.tdGo === 0`・`DB.meta.duck === 1`・実績 duck を持つ。その後、また線が引ける
  - 2回目のハート → `DB.meta.duck === 2`、実績の知らせは出ない
  - 演出の 1.0 秒で題名画面の「始める」ボタンを押す → 題名画面に戻ったとき `S.hd === null`・`S.tdGo === 0`、線が引ける
  - 星 → 今までどおり落書き帳が開く（`S.mode === 'raku'`）、`S.hd` はできない
  - 小さなハート（短辺の 12%）・丸 → `S.hd` はできない
  - 全体を通して `fx.count` の最大が 8,000 未満、演出の終わりから 3 秒で元の水準に戻る、pageerror と console.error が 0 件
  - 端にハート（390×844 の左下）→ 1.6 秒の撮影でアヒルが画面に収まっている（目で見る）

- [ ] **Step 2: 走らせて落ちるのを見る** — `python _dev/hanabi-duck-check.py E:/wt/hitofude-pro hanabi/index.html E:/tmp/duck_check` → `S.hd` ができないので FAIL

- [ ] **Step 3: main.js と ach.js を書く**
  - `tdUp`: 今の starScore と同じ大きさの条件で `heartScore(k.scr)` も計る。`hs >= HEART_OK && hs > sc` なら `k.heart = 1; k.heatLv = 3; S.tdGo = 1`（星の分かれ道より先に見る。音はまだ鳴らさない）
  - `tdFx`: 線に沿う花火の型を `k.heart ? 'meoto'` に（星は今のまま 'kin'）。火が書き終わりに届いたら、星と同じ所で `if (k.heart) tdHeart(k)`（書き終わりの大きな菊は k.heart のときは出さない）
  - `tdHeart(k)`: k.pts の外枠から `fitDuck` で ox, oy, u を決め、`S.hd = { t: 0, ox, oy, u, seen: 0 }`（画面の位置は `ox + x·u, oy + y·u`）。`audio.boom(1.6, 0)`、`R.flash` を 0.25
  - `hdFx(dt)`（titleFx の tdFx の直後で呼ぶ）: 場面は HD の順に open → hold → orb → duck → drop
    - open: 星 i は原点から `duckXY(0)[i]` へ ease-out で広がる
    - hold: 止まる
    - orb: `az = orbitAz(t − open − hold)`。振り切り（25→70°）の始まりで `audio.whoosh(1.2)`
    - duck: 90° のまま。始まりで `seen = 1` にし、`DB.meta.duck = (DB.meta.duck || 0) + 1`・save・`achCheck({})`・`PF.ev('title_heart', { n: DB.meta.duck })`・`track('title/heart')`、小さな音（`audio.note` を 2 つ）。目の星は 0.18 秒で青白く光る（fx.light と大きめの粒）
    - drop: 星は重力つきの粒を1つずつ放って消える（垂れる柳）。drop の終わりで `S.hd = null; S.tdGo = 0`
    - 星の描き方: open〜duck の毎コマ、各星の位置に `fx.add(x, y, 0, 0, 0.10, 2.6, 0, 0, 色, 色の終わり, 1.2)`（命 0.1 秒で尾になる）。色は PALETTES.meoto の2色
  - 題名画面の出入り（165 行目）: `S.td = null; S.tdGo = 0` のところで `S.hd = null` も。題名画面を離れるとき（S.mode が title でなくなる所）も `S.hd = null; S.tdGo = 0`
  - ach.js: `A('duck', '横から見た', 'Seen From the Side', '題名の空で、何かを横から見る', 'See something from the side in the title sky', (c) => c.meta?.duck > 0)`

- [ ] **Step 4: 走らせて通るのを見る** — `python _dev/hanabi-duck-check.py E:/wt/hitofude-pro hanabi/index.html E:/tmp/duck_check` → 全部 ok。`node tests/hanabi_test.mjs`・`node tests/hanabi_raku_test.mjs`・`node tests/hanabi_duck_test.mjs` も全部通る

- [ ] **Step 5: 撮影を見る** — `E:/tmp/duck_check` の 0.5 秒（ハート）・1.0 秒（回る途中）・1.6 秒（アヒル）を別のエージェントに見せ、「ハートに見えるか・アヒルに見えるか・途中が汚くないか・画面からはみ出していないか」を欠陥だけ挙げさせる。直したら Step 4 からやり直す

- [ ] **Step 6: コミット** — `git add hanabi/main.js hanabi/ach.js _dev/hanabi-duck-check.py` → `feat(hanabi): 題名の空にハートを描くと、横から見たアヒルが見える`

---

## 終わったあと（計画の外・依頼主の了解が要る）
- 依頼主に手元で遊んでもらう（`hanabi\start.cmd`）。撮影と短い録画を見せる
- 了解を得てから: サイトへの反映（体験版にも入る）、Playgama の更新（send_playgama_catalog_update。遊んでいる全員にすぐ届く）
