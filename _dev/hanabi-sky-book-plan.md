# 一筆花火2 題名の空の図鑑「横から見ると」実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 題名の空に描く「正面の形 → 横から見ると別の絵」の組を 2〜3 つ足し（ハート→アヒルと合わせて N 組）、見つけた組を並べる「空の図鑑」と、本編に効くご褒美（支度金・線の見た目・祝いの場面の形の花火）を入れる。

**Architecture:** 星の並びは _dev の中で解く（E:\code-shorts\fwduck の solve.py・cams.py を写して、正面と横の線を差し替えられる形に）。解いた組は書き出しで新しい `hanabi/sky.js` のデータになり、投影と画面への収め方は `duck.js` の関数を組ごとに使える形に広げる。形の判定は `raku.js` に表を足し、`main.js` の題名の空の演出（今の tdHeart / hdFx）を組ごとに流す。図鑑は今の帳面（openBook）に 1 節足す。

**Tech Stack:** 素の ES modules（ブラウザ・node 両方）、検査は node の .mjs、星の並びは Python + torch（CUDA）、画面の確かめは Python Playwright（channel="chrome"）。

**Spec:** `E:\wt\hitofude-pro\_dev\hanabi-sky-book-design.md`

## Global Constraints
- 触るのは `hanabi/`・`tests/`・`_dev/` だけ。`E:\code-shorts\fwduck` は写して使い、変えない
- 足す組は 2〜3 つ（N = 3〜4）。条件を満たす組が 2 つに届かなければ、止めて依頼主に相談する
- 組の条件: ひと筆で描ける正面の形／横の絵は拡大せずに 1 秒で何か分かる（名前を伏せた当て比べ、390×844 と 1280×720 の両方）／正面も横も同じ星だけ／星の数は 150〜260 個
- カメラ・回し方・場面の長さ・収め方・明るさは今のものを全部の組で使う（HD・orbitAz・duckSag・hdLife、fitDuck と同じ規則）
- 開くのは、いちばん近い形が境目を超え、2 番目に近い形より十分近いときだけ。大きさの門は今と同じ（短辺の 18% 未満は何も起きない）
- 星（コンの落書き帳）の秘密と、今のハート→アヒルの動きを壊さない（`tests/hanabi_raku_test.mjs`・`tests/hanabi_duck_test.mjs`・`_dev/hanabi-duck-check.py` が今のまま通る）
- 演出の間は題名の字とボタンを消し、ほかの花火を上げず、描いた線を消す。知らせ（実績・支度金）は星が消えてから
- 色は組ごとに 1 色（ハートは今の桃色）。光る印は組ごとに 1 か所まで
- 図鑑の字は題・数（n / N）・組の名前・「もう一度見る」だけ。遊び方の説明は書かない
- ご褒美: 初めて見つけた組ごとに支度金 +4 枚を `DB.meta.raku.purse` へ（上限 `PURSE_MAX = 12` は変えない）。N 組そろうと線の見た目が 1 つ増える
- 形の花火は大一番に勝った時（bossWin）と祭りの完走（runOver(true)）だけ。ふつうの夜の終わり・夜の途中の満開には足さない
- すでにアヒルを見た人（`DB.meta.duck > 0`）はハートの組を見つけた扱いにし、支度金も 1 回だけ渡す。実績「横から見た」は残す
- 計測: `PF.ev('sky_find', { id, n })` は初めて見つけた時だけ。図鑑の節を見せた時 `PF.ev('sky_book')`。`PF.ev('title_heart')`・`track('title/heart')` は初めての時だけに直す
- 保存は `DB.meta` と `save()` だけを通す（Playgama 版 window.HANABI_PG は Bridge 保存。localStorage を直接触らない）
- 低性能端末（lowEnd、火花の枠 7,000）で枠を超えない。新しい音源は足さない（audio.js の boom / whoosh / note / ui から選ぶ）
- コミットは `feat/hitofude-pro` に。main への push・Playgama への送信はしない（依頼主の了解が要る）。`bash.exe.stackdump`・`NUL`・`_dev/qa/` はコミットしない
- コミットの末尾: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
- Short（設計の 7）はこの計画に入れない。図鑑が Playgama に出たあとの別の作業

## Review Focus
1. ふつうに線を引く人の、丸っぽい線・途中でやめた線・ぐるぐる書き・ジグザグ → どの組も開かない（星も今までどおり）→ Task 3 の判定の検査（閉じていない線・二重の丸・渦）と Task 4 の画面の確かめ（でたらめな線 12 本）
2. 前の版でアヒルを見た人の保存（`meta.duck = 3`、`meta.sky` なし）を読み込み、2 回読み直す → ハートは見つけた扱い、支度金は +4 が 1 回だけ → Task 4 の画面の確かめ
3. 演出の途中で「始める」を押す・図鑑の「もう一度見る」の途中で戻る → 演出が止まり、題名の空にまた線が引ける（`S.tdGo`・`hdOn` が残らない）→ Task 4・Task 5 の画面の確かめ
4. 縦長（390×844）で、画面の端に描いた形・図鑑の枠 → 横の絵が町の屋根より上に収まり、図鑑の枠が横にはみ出さない → Task 2 の fitPair の検査と Task 5 の撮影
5. 低性能端末で大一番に勝つ（40 発＋形の花火） → 形の花火 1 つの火花は 130 個まで、合計で枠 7,000 を超えない → Task 6 の検査

---

### Task 1: 組の星の並びを解き、当て比べて、組を選ぶ（_dev だけ）

**Files:**
- Create: `_dev/sky/cams.py`（`E:\code-shorts\fwduck\cams.py` をそのまま写す）
- Create: `_dev/sky/shapes.py`（正面の形と横の絵）
- Create: `_dev/sky/solve_pair.py`（`E:\code-shorts\fwduck\solve.py` を写し、正面と横を引数で選べる形に）
- Create: `_dev/sky/blind.py`（名前を伏せた当て比べの画像）
- Create: `_dev/sky/pairs.json`、`_dev/sky/out/<id>.npz`、`_dev/sky/out/<id>.json`

**Interfaces:**
- Produces:
  - `shapes.FRONTS: dict[str, () -> list[np.ndarray]]` — id は `heart`・`circle`・`drop`・`square`・`tri`・`moon`。単位の座標（y 上、高さ ≈ 1）の閉じた線。式は次のとおり（Task 3 の raku.js の型と同じ式。0 ≤ t < 2π）
    - heart: cams.heart() と同じ式
    - circle: (cos t, sin t)
    - drop: (sin t · sin(t/2), cos t)（上がとがる）
    - square: 角 (−1,−1)(1,−1)(1,1)(−1,1)
    - tri: 角が 90°・210°・330° の正三角形（上がとがる）
    - moon: 外の弧＝中心 (0,0) 半径 1 の 50°→310°（左回りに左側を通る）、内の弧＝中心 (0.55,0) 半径 0.85 で端どうしをつなぐ（左にふくらむ三日月）
  - `shapes.SIDES: dict[str, () -> (list[np.ndarray], tuple | None)]` — id は `duck`（cams.duck() と同じ）・`cat`・`penguin`・`rabbit`・`fish`・`whale`。返すのは線の列（1 本目が外形、残りは羽・耳などの内の線）と光る印の点（無ければ None）。単位は DUCK_* と同じ（高さ ≈ 1、cams._place で置く）。横幅は高さの 1.0〜1.5 倍を目安に（魚・クジラは横に長くなるので、試す順は候補の表のとおり後ろ）
  - `python _dev/sky/solve_pair.py <front> <side> [--step S] [--seed K]` → `_dev/sky/out/<front>.npz`（`P`: B からの相対 [x,y,z]・`lab`: いちばん近い横の線の番号・`mark`: 印の星の bool）と `_dev/sky/out/<front>.json`（`n`・`step`・2 つの向きそれぞれの「星が線から外れる 平均/最大 px」「線のすき間 平均/最大 px」・`rmax`）
  - `python _dev/sky/solve_pair.py --eval E:/code-shorts/fwduck/stars.npz heart duck` → 今のアヒルの星を同じ物差しで測った json（解かない）
  - `python _dev/sky/blind.py <out_dir> <front>...` → 組ごとに az 0 と az 90 × 390×844 と 1280×720 の画像を、名前の分からない番号のファイル名で書き、答えを `<out_dir>/key.json` に。見た目はゲームに合わせる（暗い空に組の色の点、ハートの高さはゲームで最も小さく出る大きさ＝短辺の 0.35 倍、点の半径は `ps = 2.2` を画面の大きさに換算）
  - `_dev/sky/pairs.json` — 採った組の列 `[{ "id": front, "side", "ja", "en", "step", "stats", "blind" }]`。先頭は `heart`（side `duck`）

- [ ] **Step 1: 物差しを先に作る** — `solve_pair.py --eval` で今の `stars.npz`（ハート→アヒル）を測り、`_dev/sky/out/heart_ref.json` に残す。この値が新しい組の合格の物差しになる
- [ ] **Step 2: 写した道具が同じ答えを出すか確かめる** — `python _dev/sky/solve_pair.py heart duck` → 星 212 個、「星が線から外れる」「線のすき間」の平均と最大が heart_ref.json の 1.2 倍以内。外れたら写し方の誤り（新しい組に進まない）
- [ ] **Step 3: 候補を順に解く** — circle→cat、drop→penguin、square→rabbit、tri→fish、moon→whale の順。星の数が 150〜260 になるように `--step` を決める。合格: 2 つの向きとも、外れの平均と最大・すき間の最大が heart_ref の 1.5 倍以内、`rmax ≤ 420`。落ちた組は、横の絵の線を直すか組み合わせを入れ替えて（例: tri→penguin）もう一度。ここで受かった組が 3 つになったら、先の候補はいったん解かない（Step 4 で落ちたら戻って次を解く）
- [ ] **Step 4: 名前を伏せて当て比べる** — `python _dev/sky/blind.py E:/tmp/sky_blind heart <受かった組>`。新しい確認役（Agent、general-purpose）に画像だけを渡し、「それぞれ何が描かれているか、1〜2 語で。分からなければ『不明』」と聞く（名前・組の話はしない）。合格: 横の絵が 2 つの画面の大きさとも当たる（猫/ネコ/cat のような言い換えは可）、正面が形の名前で当たる。対照のアヒルが当たらなければ、当て比べの画像の作りが悪い（直してやり直す）
- [ ] **Step 5: 組を決める** — 当て比べで落ちた組があれば Step 3 に戻って次の候補を解き、Step 4 を新しい確認役でやり直す。両方に合格した組を候補の順に最大 3 つ `pairs.json` に書く（`blind` に確認役の答えをそのまま残す）。候補を全部試して 2 つに届かなければ、ここで止めて依頼主に相談する
- [ ] **Step 6: コミット** — `git add _dev/sky/*.py _dev/sky/pairs.json _dev/sky/out/` → `feat(hanabi): 空の図鑑の組の星の並びを解く道具と結果`

---

### Task 2: 組のデータと投影（sky.js・duck.js を組ごとに）

**Files:**
- Create: `_dev/hanabi-sky-export.py`（`pairs.json` の heart 以外の組を `hanabi/sky.js` の印の行のあいだへ書く。関数の部分は消さない）
- Create: `hanabi/sky.js`
- Modify: `hanabi/duck.js`（投影と収め方を組ごとに使える形に。今の export はそのまま）
- Create: `tests/hanabi_sky_test.mjs`

**Interfaces:**
- Consumes: Task 1 の `_dev/sky/pairs.json`・`_dev/sky/out/<id>.npz`、duck.js の `DUCK_P`・`DUCK_EYE`・`DUCK_HPX`・`duckSag`・`HD`
- Produces:
  - duck.js: `projXY(P: number[][], hpx: number, az: number): number[][]`（今の duckXY の式を P と hpx で）、`fitPair(pair: {P, hpx}, box: {x0,y0,x1,y1}, W: number, H: number): {ox, oy, u}`（今の fitDuck の規則を組ごとの外枠で。外枠は組ごとに 1 回だけ計算して持つ）。`duckXY(az)` と `fitDuck(box, W, H)` はこれを呼ぶだけにする（答えは今と同じ）
  - sky.js: `SKY: Pair[]`（先頭がハート、あとは pairs.json の順）、`SKY_N: number`、`skyById(id: string): Pair | undefined`、`nextSkin(cur: string, rakuAll: boolean, skyAll: boolean): string`
  - `Pair = { id: string, ja: string, en: string, P: number[][], hpx: number, mark: number[], colors: [number[], number[]], markColor: number[] }`。id は正面の形の id（`heart`・`circle` など）、ja / en は横の絵の名前。ハートの組は `{ id: 'heart', ja: 'アヒル', en: 'Duck', P: DUCK_P, hpx: DUCK_HPX, mark: DUCK_EYE }`、`colors`・`markColor` は今の main.js の `HD_C1`・`HD_C2`・`HD_EYE` と同じ値（sky.js で fx.js の PALETTES から同じ式で作り、main.js の定数はこれに置き換える）。ほかの組の色は作る人が決める（組どうしで見分けがつく 1 色）
  - `nextSkin`: `''`（金）→ `'niji'`（rakuAll のとき）→ `'sora'`（skyAll のとき）→ `''` の順に、開いているものだけを回す

- [ ] **Step 1: 失敗する検査を書く** — `tests/hanabi_sky_test.mjs`（hanabi_duck_test.mjs と同じ ok() の書き方）
  - `SKY[0].id === 'heart'`、`SKY_N === SKY.length`、`SKY_N` は 3〜4、id がすべて違う
  - どの組も `P.length` が 150〜260、`mark` は 0〜1 か所（印の星どうしが高さの 0.1 以内に集まる）
  - 書き出しの答え `SKY_REF`（az 0・45・90 × 星 4 個、書き出し時に cams.proj_np で計算）と `projXY` が 0.5px 以内
  - az 0 の点の集まりと、その組の正面の形の型（`frontTpl(id)`、Task 3）の平均の最近傍距離（双方向、高さの単位）が 0.035 未満 — Task 3 より前は、Task 1 の式を検査の中に写して比べる
  - `duckXY(az)` と `projXY(DUCK_P, DUCK_HPX, az)` が az 0〜90 で一致、`fitDuck` と `fitPair(SKY[0], …)` が一致
  - `fitPair`: どの組も、画面 390×844・1280×720・907×510 × 描いた位置（中央・左上の隅・右下の隅・画面より大きい）で、az 0〜90 の外枠に `duckSag(HD 合計)` を足しても 4% の余白の内側
  - `nextSkin`: `('', false, false) → ''`、`('', true, false) → 'niji'`、`('niji', true, true) → 'sora'`、`('sora', true, true) → ''`、`('', false, true) → 'sora'`、`('niji', false, true) → 'sora'`（もう開いていない見た目からは次の開いているものへ）
- [ ] **Step 2: 走らせて落ちるのを見る** — `node tests/hanabi_sky_test.mjs` → sky.js が無いので落ちる
- [ ] **Step 3: 書き出しと sky.js・duck.js を書く** — `python _dev/hanabi-sky-export.py` で sky.js のデータ（`SKY_DATA`・`SKY_REF`）を書き、関数は印の行の下に手で書く
- [ ] **Step 4: 走らせて通るのを見る** — `node tests/hanabi_sky_test.mjs` → `ALL PASS`、`node tests/hanabi_duck_test.mjs` → `ALL PASS`（今のアヒルの答えが変わっていない）
- [ ] **Step 5: コミット** — `git add _dev/hanabi-sky-export.py hanabi/sky.js hanabi/duck.js tests/hanabi_sky_test.mjs` → `feat(hanabi): 空の図鑑の組のデータと投影`

---

### Task 3: 形の判定の表（raku.js）

**Files:**
- Modify: `hanabi/raku.js`（heartScore の下に足す。resample / fitBox / rot と、heartScore の「何周したか」「輪をずらして合わせる」をそのまま使う）
- Modify: `tests/hanabi_sky_test.mjs`（足す）

**Interfaces:**
- Consumes: Task 2 の `SKY`（検査で `SKY.map((p) => p.id)` を使う）
- Produces:
  - `frontTpl(id: string): number[][]` — 正面の形の型（Task 1 の式、閉じた線、中心 0・高さ 1）。図鑑の影にも使う
  - `frontScore(pts: number[][], id: string): number` — 0〜1。閉じていない線・一周でない線（何周したかが 300〜420°の外）は 0。`heart` は今の `heartScore` を返す（くぼみ・とがりの検査ごと）
  - `skyMatch(pts: number[][], ids: string[]): { id: string, score: number } | null` — ids の中でいちばん近い形が、その形の境目 `FRONT_OK[id]` 以上で、2 番目より `SKY_MARGIN` 以上近いときだけ返す
  - `FRONT_OK: Record<string, number>`（`heart` は今の `HEART_OK` のまま）、`SKY_MARGIN: number` — 値は検査で決め、決めた根拠（受かる側の最低と落ちる側の最高）を HEART_OK と同じく注に書く

- [ ] **Step 1: 失敗する検査を足す**
  - 受かる側: 採った組の形ごとに、書き始め 8 か所 × 向き 2 × ゆがみ 6 通り（なし / 手ぶれ / 横に 1.3 倍 / 縦に 1.3 倍 / ±0.25 rad 傾き / 終わりが 15% 行き過ぎ）の 96 通り → 全部 `skyMatch(pts, ids).id === その形`
  - 取り違えない: ある形の 96 通りが、別の形の id を返すことは 1 度もない
  - 開かない側: hanabi_raku_test.mjs の `others` の 14 形のうち採った形でないもの、採らなかった候補の形、星の 90 通り、どの形も終わりを 50% 手前でやめた線、丸を 2 周（720°）、渦、ジグザグ、まっすぐな線 → 全部 `skyMatch === null`
  - 星の 90 通りは今までどおり `starScore ≥ STAR_OK`（落書き帳が開く）
  - `frontScore(pts, 'heart') === heartScore(pts)`（ハートの判定が変わっていない）
- [ ] **Step 2: 走らせて落ちるのを見る** — `node tests/hanabi_sky_test.mjs` → `skyMatch` が無いので落ちる
- [ ] **Step 3: 判定を書く** — 型との近さは heartScore と同じ（resample 64 点・fitBox・回転 −0.35〜0.35・輪のずらし × 向き 2）。型だけで取り違えが出る形には、heartScore のくぼみ・とがりのような形ごとの検査を足す（角の数・とがりの位置など、作る人が決める）
- [ ] **Step 4: 走らせて通るのを見る** — `node tests/hanabi_sky_test.mjs`・`node tests/hanabi_raku_test.mjs`・`node tests/hanabi_duck_test.mjs` → 全部 `ALL PASS`
- [ ] **Step 5: コミット** — `git add hanabi/raku.js tests/hanabi_sky_test.mjs` → `feat(hanabi): 正面の形の判定の表`

---

### Task 4: 題名の空の演出を組ごとに・見つけた記録・支度金・計測（main.js）

**Files:**
- Modify: `hanabi/main.js`（tdUp・tdHeart・hdFx・toTitle・window.HANABI）
- Create: `_dev/hanabi-sky-check.py`（`_dev/hanabi-duck-check.py` と同じ作り。ポート 8798、`?title=1&noentry=1`、1280×720 と 390×844）

**Interfaces:**
- Consumes: Task 2 の `SKY`・`skyById`・`projXY`・`fitPair`、Task 3 の `skyMatch`
- Produces（main.js の中。Task 5・6 が使う）:
  - `skyRec(): { found: Record<string, 1>, all?: 1 }` — `DB.meta.sky` を返す。無ければ作り、`DB.meta.duck > 0` で `found.heart` が無ければ `found.heart = 1` と `rakuRec().purse += 4` を 1 回だけ行う
  - `skyN(): number` — 見つけた組の数
  - `skyPlay(id: string, box: {x0,y0,x1,y1}, replay: boolean): void` — その組の演出を始める（今の tdHeart の中身を組ごとに）。`S.hd.pair` に組を持つ
  - `skyReplay(id: string): void` — 題名へ戻り、空の真ん中（横は中央、縦は屋根までの 40%、高さは短辺の 0.3 倍の箱）で `skyPlay(id, box, true)`
  - window.HANABI に `skyRec`・`skyPlay`・`skyReplay`・`SKY` を足す（画面の確かめ用）

- [ ] **Step 1: 失敗する画面の確かめを書く** — `_dev/hanabi-sky-check.py`。形は `frontTpl(id)` の点を描いた位置と大きさ（短辺の 30%）に置いてマウスで描く。PF.ev は呼ばれた順に `HANABI.__ev` へ写して数える
  - 採った組ごとに、2 つの画面で: 演出が開く（`S.hd.pair.id === id`）、題名の字が消える、空の外枠が屋根より上、星が消えたあと `skyRec().found[id] === 1`、支度金が +4、`sky_find` が 1 回（`n` は見つけた数）
  - 同じ形をもう一度描く → 演出は開く、支度金も `sky_find` も増えない
  - ハートの初めて: `title_heart` と `track('title/heart')` が 1 回、2 回目は 0 回。`meta.duck` は増える（実績「横から見た」はそのまま）
  - 前の版の保存（`{ meta: { duck: 3 } }` を localStorage `hanabi2` に入れて読み込む）→ `found.heart === 1`、支度金 +4。読み直して 2 回 → +4 は 1 回だけ
  - 星 → 落書き帳が開く。小さな形（短辺の 15%）→ 何も起きない。でたらめな線 12 本（途中でやめた丸・ぐるぐる・ジグザグ・波線など）→ どれも開かない
  - 演出の途中で「始める」を押す → `S.hd === null`、`hdOn` が外れ、題名に戻ると線が引ける
  - 見つけた・支度金の知らせは星が消えたあとに出る（それより前に知らせが無い）
- [ ] **Step 2: 走らせて落ちるのを見る** — `python _dev/hanabi-sky-check.py E:/wt/hitofude-pro hanabi/index.html E:/tmp/sky_check` → `skyRec` が無いので FAIL
- [ ] **Step 3: つなぐ** — tdUp は `skyMatch(pts, SKY.map((p) => p.id))` の答えが星の点より高いとき `k.sky = id`（今の `k.heart` の代わり。`S.tdGo`・`S.seq.length = 0`・`hdOn` は今と同じ）。hdFx は `S.hd.pair` の星・色・印で流す。見つけた記録と支度金は、今 `DB.meta.duck++` をしている所（絵が見えた時）で行い、知らせは星が消えた時（今 achCheck をしている所）に `toast(tr('支度金 +4', 'Coins +4'))` を 1 つ。`DB.meta.duck++` はハートの組の時だけ
- [ ] **Step 4: 走らせて通るのを見る** — `python _dev/hanabi-sky-check.py E:/wt/hitofude-pro hanabi/index.html E:/tmp/sky_check` → 全部 ok。`python _dev/hanabi-duck-check.py E:/wt/hitofude-pro hanabi/index.html E:/tmp/duck_check` → 今までどおり全部 ok。node の検査も全部通る
- [ ] **Step 5: コミット** — `git add hanabi/main.js _dev/hanabi-sky-check.py` → `feat(hanabi): 題名の空の演出を組ごとに・見つけた記録と支度金`

---

### Task 5: 空の図鑑・線の見た目・実績

**Files:**
- Modify: `hanabi/main.js`（openBook・pzSkin・線の見た目を GL へ渡す所）
- Modify: `hanabi/gl.js`（線の shader の `skin` に 2 を足す）
- Modify: `hanabi/ach.js`、`hanabi/style.css`（図鑑の枠）
- Modify: `_dev/hanabi-sky-check.py`（足す）

**Interfaces:**
- Consumes: Task 2 の `SKY`・`SKY_N`・`projXY`・`nextSkin`、Task 3 の `frontTpl`、Task 4 の `skyRec`・`skyN`・`skyReplay`
- Produces:
  - 図鑑の節: 落書き帳の項のあと。出る条件は `skyN() > 0 || (DB.meta.best || 0) >= 1`。見出し `空の図鑑 n / N` / `Sky Book n / N`。組ごとの枠（今の帳面の項と同じ 84×104 の canvas）
    - まだ: `frontTpl(id)` を細い線（1px・薄く）で描き、名前の所は「？」
    - 見つけた: `projXY(P, hpx, 90)` の点を組の色で描き、名前（ja / en）と「もう一度見る」/「Watch again」のボタン → `skyReplay(id)`
    - 節を出したとき `PF.ev('sky_book')`（帳面を開くたびに 1 回）
  - 全部そろった時（Task 4 の見つけた記録で `skyN() === SKY_N` になった瞬間）: `skyRec().all = 1`、`DB.meta.skin = 'sora'`
  - 線の見た目: `DB.meta.skin` は `''`・`'niji'`・`'sora'`。GL へは `{ '': 0, niji: 1, sora: 2 }[skin] ?? 0`。gl.js の線は `skin > 1.5` で星空の線（作る人が決める。虹と金と見分けがつくこと）。pzSkin は `nextSkin(DB.meta.skin, !!DB.meta.raku?.all, !!skyRec().all)` で回し、表示は 金 / 虹 / 星空（Gold / Rainbow / Starry）。どちらも開いていなければ隠す
  - ach.js: `A('skyall', '空の図鑑', 'Sky Book', '空の図鑑をそろえる', 'Complete the Sky Book', (c) => c.meta?.sky?.all > 0)`

- [ ] **Step 1: 失敗する画面の確かめを足す**
  - 何も見つけていない・夜を越えていない保存 → 帳面に「空の図鑑」が無い。`best: 1` の保存 → 出て、枠は全部「？」、`sky_book` が 1 回
  - 1 組見つけた保存 → `1 / N`、その枠に星の絵と「もう一度見る」。押す → 題名で演出が始まる（`S.hd.pair.id`）、支度金も `sky_find` も増えない。途中で「始める」を押す → 演出が止まる
  - 全部の組を描いて見つける → `skyRec().all === 1`、`DB.meta.skin === 'sora'`、実績 `skyall` が付く、pzSkin の表示が「星空」で、押すと 金 → 星空 → 金（落書き帳がまだなら虹は出ない）
  - 390×844 と 1280×720 で帳面を撮る（`E:/tmp/sky_check/book_390.png`・`book_1280.png`）。枠が横にはみ出さない（各枠の右端 ≤ 画面の幅）
  - 星空の線で 1 夜を少し遊んで撮る（`E:/tmp/sky_check/line_sora.png`）
- [ ] **Step 2: 走らせて落ちるのを見る** — `python _dev/hanabi-sky-check.py E:/wt/hitofude-pro hanabi/index.html E:/tmp/sky_check` → 図鑑が無いので FAIL
- [ ] **Step 3: 図鑑・線の見た目・実績を書く**
- [ ] **Step 4: 走らせて通るのを見る** — 同じコマンド → 全部 ok。撮った 3 枚を自分の目で見て、字が多すぎない・枠が崩れていない・星空の線が金と虹と見分けがつくことを確かめる。node の検査も全部通る
- [ ] **Step 5: コミット** — `git add hanabi/main.js hanabi/gl.js hanabi/ach.js hanabi/style.css _dev/hanabi-sky-check.py` → `feat(hanabi): 空の図鑑・星空の線・実績`

---

### Task 6: 祝いの場面に形の花火

**Files:**
- Modify: `hanabi/sky.js`（`celebratePlan` を足す）
- Modify: `hanabi/main.js`（`skyShell` を足し、bossWin と runOver(true) で使う。window.HANABI に `skyShell`）
- Modify: `tests/hanabi_sky_test.mjs`、`_dev/hanabi-sky-check.py`（足す）

**Interfaces:**
- Consumes: Task 2 の `SKY`・`projXY`、Task 4 の `skyRec`
- Produces:
  - sky.js: `celebratePlan(found: string[], shells: number, lowEnd: boolean): { at: number, id: string }[]` — 見つけた組を 1 つずつ、何発目に混ぜるか（`at` は 0〜shells−1、重ならず、前半と後半に散らす）。found が空なら空の列
  - main.js: `skyShell(pair: Pair, x: number, y: number, u: number): number` — 正面の形の花火（`projXY(P, hpx, 0)` の形に開く。回さない）。返すのは足した火花の数。火花は星 1 つに 1 個、lowEnd では 1 つおき。1 回 130 個まで
  - bossWin: 今の 40 発のうち `celebratePlan(found, 40, lowEnd)` の番の発を `skyShell` に置き換える（増やさない）。runOver(true): 0.8 秒から 0.7 秒おきに、見つけた組の `skyShell` を S.seq に積む（ふつうの夜の終わり・満開には足さない）

- [ ] **Step 1: 失敗する検査を足す**
  - `celebratePlan([], 40, false)` は空。`celebratePlan(['heart','circle','drop'], 40, false)` は 3 つ、`at` が違い、0〜39、少なくとも 1 つは 20 未満で 1 つは 20 以上
  - 画面の確かめ: lowEnd に見立てて（`HANABI.fx` の枠を 7,000 で作り直すか、`skyShell` の返りを見る）全部の組の `skyShell` → 1 回 130 個以下。bossWin の 40 発と同じ時間に重ねても、火花の数の最大が 7,000 以下
  - 見つけた組がある保存で `HANABI.runOver(true)` を呼び、3 秒待って撮る（`E:/tmp/sky_check/won_shapes.png`）。`skyShell` が見つけた組の数だけ呼ばれる。`runOver(false)` では 0 回
- [ ] **Step 2: 走らせて落ちるのを見る** — `node tests/hanabi_sky_test.mjs` → `celebratePlan` が無いので落ちる
- [ ] **Step 3: 書く**
- [ ] **Step 4: 走らせて通るのを見る** — `node tests/hanabi_sky_test.mjs`・`node tests/hanabi_raku_test.mjs`・`node tests/hanabi_duck_test.mjs`・`node tests/hanabi_test.mjs` → 全部 `ALL PASS`。`python _dev/hanabi-sky-check.py …` と `python _dev/hanabi-duck-check.py …` → 全部 ok。撮った絵で、形の花火が正面の形に見えることを自分の目で確かめる
- [ ] **Step 5: コミット** — `git add hanabi/sky.js hanabi/main.js tests/hanabi_sky_test.mjs _dev/hanabi-sky-check.py` → `feat(hanabi): 大一番と完走の祝いに、見つけた形の花火`
