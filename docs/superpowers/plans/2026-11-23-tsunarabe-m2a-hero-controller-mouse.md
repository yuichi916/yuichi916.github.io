# ツナラベ！ M2a「主人公を選ぶ・コントローラー・マウス」 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 開くと主人公（ひなた＝つなぐ派／りん＝ならべる派）を選び、その道すじの 1〜3 話を試合まで遊べる（終章は「つづきは次の更新で」）。コントローラーだけ・マウスだけでも最初から最後まで遊べ、そのことが入口で分かる。M1 の点検で残した軽い指摘も直す。

**Architecture:** M1 の部品に積み増す。story.js を「道すじ（route）」の形にし（保存 `tn-story-v2`、M1 の `tn-story-v1` を読み替え）、主人公を選ぶ画面を app.js の流れの入口にする。入力は input.js に「コントローラーの割り当て（ボタン番号の表）・生のボタン・振動」と「ならべる派のマウス（境目のクリック・右ボタンでせり上げ）」を足し、app.js の lastDevice に 'pad' を足す。遊び方の 1 行は辞書に `.pad` を足し、ボタンは絵の札（`{A}` などの印を HTML の札に置きかえる）で出す。

**Tech Stack:** 素の JavaScript（ES モジュール、canvas）、node:test、Python Playwright（channel="chrome"）、Gamepad API、Pointer Events。

**Spec:** `docs/superpowers/specs/2026-11-23-tsunarabe-hero-controller-mouse-design.md`（追加分。2〜5 章と 6 章の M2a）と、元の設計 `docs/superpowers/specs/2026-11-22-tsunarabe-playgama-story-design.md`。

## Global Constraints

- 作業場所 `E:\wt\tsunarabe-pg`（ブランチ feat/tsunarabe-pg）。push しない。
- テスト: `bash -c "cd /e/wt/tsunarabe-pg && node --test _dev/tsunagu-naraberu/*.test.mjs"`（今 236 件すべて通る）。実画面: `python _dev/tsunagu-naraberu/serve.py 8861` を起こしてから `python _dev/tsunagu-naraberu/e2e_m1.py <出力>`（今 12 通り ALL PASS）。
- 既存の対戦の中身を変えない（fx.test・match.test の「つまみが無いときは同じ結果」を保つ）。
- localStorage に触れるのは platform.js だけ。英語の画面に日本語の文字を出さない（言語名の「日本語」の札を除く）。
- 盤の上に説明の文字を足さない。操作の絵の札・1 行は盤の外。
- 広告は Bridge に任せ、閉じるまで次の場面を始めない（M1 の形）。各道すじの 1 話を勝ち終えるまで（物語の外では試合を 1 回終えるまで）広告を呼ばない。
- JS の文字列（\ を含むもの）は Write/Edit で書く。Python の heredoc で JS の文字列を書かない（M1 で \ が消えて壊れた）。
- 用語（en）: Linkers / Liners / blobs / panels / junk / counter / chain / raise。キャラは Hinata・Momo・Rin・Suzu。
- 1 タスク 1 コミット以上。コミットの最後に `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。

## Review Focus

1. **M1 で遊んだ人の保存**: `tn-story-v1`（s1・s2 の進み）がある人が開くと、ひなたの道すじの同じ話から続く（消えない・りんの道すじに混ざらない）→ Task 1 のテスト `story v2: v1 の保存を読み替える`。
2. **知らないコントローラー・2 台・抜き差し**: id に PlayStation の印が無いものは Xbox の絵、試合中に抜いても止まらず、2 台なら 1P・2P → Task 3 のテスト `padKind` と `pad: 割り当ての表どおり`、Task 7 の通しで 2 台目を挿す。
3. **右ボタンのせり上げが離れない**: 盤の外で右ボタンを離す・窓が隠れると、せり上げが押しっぱなしになる → Task 4 で window の pointerup・blur で必ず離す。テスト `naraberu mouse: 外で離しても止まる`（DOM なしの部品で）。
4. **境目のクリックとつかむ操作の取り違え**: 境目の近くでつかんで動かすと、入れ替えが 2 回起きる → Task 4 のテスト `boundaryHit` と `境目で押してドラッグしたら入れ替えは 1 回`。
5. **コントローラーの絵の文が長くて重なる**: 英語＋札の 1 行がスマホ幅・正方形で盤や下のボタンに重なる → Task 7 の通しの重なりの検査に `#tutLine`・`#ctlHint` を入れる。

---

### Task 1: 物語を道すじ（ひなた／りん）の形にする（story.js v2）

**Files:**
- Modify: `assets/tsunagu-naraberu/story.js`、`assets/tsunagu-naraberu/text-ja.js`・`text-en.js`（h3・r1〜r3 の仮の会話とコツ、終章の手前の「つづきは次の更新で」）、`_dev/tsunagu-naraberu/human/harness.mjs`（`--stages h1,r1` の形）
- Test: `_dev/tsunagu-naraberu/story.test.mjs`（v2 に書き直す）、`_dev/tsunagu-naraberu/match.test.mjs`（s2→h2 の名前だけ）

**Interfaces:**
- Produces:
  - `export const ROUTES = ['hinata', 'rin']`、`export const STORY = { hinata: Stage[], rin: Stage[] }`（各 3 話。id は `h1`〜`h3`、`r1`〜`r3`）。Stage は M1 の形に `route` を足したもの。
    - h1 = M1 の s1（もも、はじめて、tutorial 'tsunagu'）、h2 = M1 の s2（すず、かんたん、すずのいたずら）、h3 = りん（ならべる派、やさしい）
    - r1 = すず（ならべる派、はじめて、tutorial 'naraberu'）、r2 = もも（つなぐ派、かんたん）、r3 = ひなた（つなぐ派、やさしい）
    - 会話のキーは `story.<id>.intro.N` など（h1・h2 は M1 の s1・s2 のキーを h1・h2 に改名）。h3・r1〜r3 の会話は仮の文（元の設計 5.2 の筋。1 場面 2〜3 行）
  - `export const STORY_KEY = 'tn-story-v2'`
  - `Progress = { v: 2, last: 'hinata'|'rin'|null, routes: { hinata: RouteProg, rin: RouteProg } }`、`RouteProg = { current: string, cleared: string[], losses: Record<string, number>, skipped: string[], done: boolean }`（done = 3 話を終えた）
  - `loadStory(store): Progress`（v2 が壊れていれば新しい進み。v2 が無く `tn-story-v1` があれば、s1→h1・s2→h2 に読み替えて hinata に入れる）、`saveStory(store, p)`
  - `startStage(p, route, id)`、`recordStage(p, route, id, 'win'|'lose'|'draw')`（**draw は負けに数えない**）、`skipStage(p, route, id)`、`assistFor(p, route, id): 0|1`、`canSkip(p, route, id)`、`nextStageId(route, id): string|null`（3 話の次は null）、`stageById(id): Stage|null`、`routeOf(id): route|null`、`isFresh(store)`（v2・v1・設定のどれも無い）、`firstStageCleared(p): boolean`（どちらかの道すじの 1 話を勝ち終えている＝広告の解禁）
- harness の `story` は `--stages` に h1・r1 などを受け、人の側の派は stage.heroKind。

- [ ] **Step 1: Write the failing tests**（story.test.mjs を v2 に）

```js
test('story v2: 新しい進みは両方の道すじが 1 話から', () => { const p = loadStory(mem()); assert.equal(p.routes.hinata.current, 'h1'); assert.equal(p.routes.rin.current, 'r1'); assert.equal(p.last, null); });
test('story v2: v1 の保存を読み替える', () => {
  const s = mem(); s.setItem('tn-story-v1', JSON.stringify({ v: 1, current: 's2', cleared: ['s1'], losses: { s2: 1 }, skipped: [] }));
  const p = loadStory(s); assert.equal(p.routes.hinata.current, 'h2'); assert.deepEqual(p.routes.hinata.cleared, ['h1']); assert.equal(p.routes.hinata.losses.h2, 1); assert.equal(p.routes.rin.current, 'r1'); assert.equal(p.last, 'hinata');
});
test('story v2: 3 話に勝つと done・次は null', () => { let p = loadStory(mem()); for (const id of ['r1', 'r2', 'r3']) p = recordStage(p, 'rin', id, 'win'); assert.equal(p.routes.rin.done, true); assert.equal(nextStageId('rin', 'r3'), null); assert.equal(p.routes.hinata.current, 'h1'); });
test('story v2: 引き分けは負けに数えない', () => { const p = recordStage(loadStory(mem()), 'hinata', 'h2', 'draw'); assert.equal(p.routes.hinata.losses.h2 ?? 0, 0); });
test('story v2: 広告の解禁はどちらかの 1 話を勝ち終えてから', () => { let p = loadStory(mem()); assert.equal(firstStageCleared(p), false); p = recordStage(p, 'rin', 'r1', 'win'); assert.equal(firstStageCleared(p), true); });
```
（M1 の進みのテスト（2 回負けで手加減・3 回でとばせる・reload mid-stage・壊れた保存・Line のキーと話し手・MENU_LEVELS）は route 引数つきに書き直して残す。r1 は tutorial 'naraberu'、r2・r3 の相手の派が CHAR と合うこと。）

- [ ] **Step 2: Run** — `bash -c "cd /e/wt/tsunarabe-pg && node --test _dev/tsunagu-naraberu/story.test.mjs _dev/tsunagu-naraberu/match.test.mjs"` → FAIL
- [ ] **Step 3: Implement** story.js v2・辞書（h1・h2 は M1 の文をキーだけ改名、h3・r1〜r3 は仮の文と `tip.story.<id>`、`story.m2end`）・harness。app.js は Task 5 で道すじに合わせるので、この段では `STORY[0]` などの参照を `STORY.hinata[0]` に直して M1 の流れ（ひなたの道すじ）が動く状態を保つ。
- [ ] **Step 4: Run** — 2 ファイルと全テスト PASS。実画面の通し（`e2e_m1.py <出力> pc_ja_site`）が PASS（ひなたの道すじのまま）
- [ ] **Step 5: Measure** — `node harness.mjs story --games 400 --stages h1,h2,h3,r1,r2,r3`。目標（追加分 2.2）: 1 話 初心者 90% 以上、2 話 初心者 70% 以上、3 話 ふつうの人 65〜75%。外れたら段（はじめて・かんたん・やさしい）だけで合わせ、合わなければ記録して M2c に回す。結果を `docs/tsunagu-naraberu-balance.md` に 1 節
- [ ] **Step 6: Commit** — `feat(tsunagu-naraberu): 物語を主人公ごとの道すじに（保存 v2）`

### Task 2: りんの 1 話の遊び方（ならべる派の課題・見せるだけの相手）

**Files:**
- Modify: `assets/tsunagu-naraberu/showcase.js`（相手がならべる派の盤も）、`assets/tsunagu-naraberu/tutorial.js`（`STORY_TUTORIAL.naraberu`）、`assets/tsunagu-naraberu/hand.js`（ならべる派の手本: つかんで動かす・押し続ける）、`text-ja.js`・`text-en.js`（`stut.<id>.mouse|key|touch|pad`）
- Test: `_dev/tsunagu-naraberu/showcase.test.mjs`、`_dev/tsunagu-naraberu/tutorial.test.mjs`

**Interfaces:**
- Consumes: Task 1 の r1（tutorial 'naraberu'、相手 suzu）
- Produces:
  - `createShowcase({ cfg, kind, seed, setup, oppKind })`: oppKind 'naraberu' のとき、相手の盤は createNaraberu を **せり上がらない cfg（naraberuRiseStartSec 1e6）・予告の待ち 0.6 秒** で毎刻み入力なしで進め、自分の攻撃をその予告に入れる。相手の盤の上 4 段は空けたまま（送る量に上限）。相手は死なない・結果は出ない。
  - `STORY_TUTORIAL.naraberu`: `[{ id: 'swap' }, { id: 'line3' }, { id: 'bigchain', showcase: true }, { id: 'raise' }]`。demo の動きは `{ act: 'swap', x, y }`（(x,y) と (x+1,y) を入れ替える）と `{ act: 'raise', frames }`。line は `stut.<id>`。
  - `hand.js` の `play(demo, device, where)` が swap（マウス・指: (x,y) の札をつかんで右へ動かす、キー・パッド: 矢印の札と F／{A} の札）と raise（マウス: 右ボタンの絵、キー: G、パッド: {RT}、指: 下のボタン）を見せる。where は `(col, row)` のまま（row はならべる派の盤の段）。
  - メニューの「あそびかた」（TUTORIALS、つなぐ派 5・ならべる派 6）にも、課題ごとに `textMouse`・`textPad` の文を足す（辞書 `tut.<派>.<番号>.textMouse|textPad`。パッドの文は `{A}` などの印）。app は lastDevice で text／textMobile／textMouse／textPad を選ぶ（Task 5）。テスト: 全課題に textMouse と textPad があり、en に日本語が無い。

- [ ] **Step 1: Write the failing tests**
```js
for (const st of STORY_TUTORIAL.naraberu) test(`物語の課題 naraberu ${st.id}: 始めは未達、demo のとおりで達成`, () => { /* demo の swap を「カーソルを (x,y) に置いて a を押す」、raise を「bHeld を frames 刻み」に直して流す */ });
test('naraberu bigchain: 1 回の入れ替えで 3 連鎖以上、相手の盤におじゃま 12 マス以上、相手は死なない', () => { /* createShowcase({ kind: 'naraberu', oppKind: 'naraberu', setup }) */ });
test('showcase naraberu: 相手の盤はせり上がらない', () => { /* 600 刻み入力なしで相手の riseCount が変わらない */ });
```
- [ ] **Step 2: Run** — `bash -c "cd /e/wt/tsunarabe-pg && node --test _dev/tsunagu-naraberu/showcase.test.mjs _dev/tsunagu-naraberu/tutorial.test.mjs"` → FAIL
- [ ] **Step 3: Implement**。bigchain の盤は、決まった 1 回の入れ替えで 3 連鎖以上が続く形を組む（テストが確かめる。組むのに手間取るなら、小さな探索の道具で盤を探してよい）。
- [ ] **Step 4: Run** — 2 ファイルと全テスト PASS
- [ ] **Step 5: Commit** — `feat(tsunagu-naraberu): りんの 1 話の遊び方（ならべる派の課題と見せるだけの相手）`

### Task 3: コントローラー（割り当て・生のボタン・振動・絵の札）

**Files:**
- Modify: `assets/tsunagu-naraberu/input.js`、`assets/tsunagu-naraberu/settings.js`（`pad` の割り当て）、`assets/tsunagu-naraberu/controls.js`（「コントローラー」の段）、`text-ja.js`・`text-en.js`
- Create: `assets/tsunagu-naraberu/padglyph.js`（ボタンの絵の札）
- Test: `_dev/tsunagu-naraberu/input.test.mjs`、`_dev/tsunagu-naraberu/settings.test.mjs`、`_dev/tsunagu-naraberu/padglyph.test.mjs`

**Interfaces:**
- Produces:
  - settings: `DEFAULTS.pad = { a: [0, 3, 4], b: [1, 2, 5, 7], up: [12] }`（数はボタン番号。0=A/×, 1=B/○, 2=X/□, 3=Y/△, 4=LB, 5=RB, 7=RT, 12=十字上）。十字キー・スティック・Start(9) の割り当ては固定。読み込みで範囲外・数でない値は捨てる。
  - input.js: `padButtons(gp, padMap = DEFAULTS.pad): Set<string>`（a・b・up は padMap、left/right/down・pause は固定）、`createInput()` に `setPadMap(map)`、`padRawPressed(i: number): boolean`（この刻みに押されたボタン番号。どのコントローラーでも）、`get padActive(): boolean`（この刻みに何かのボタンかスティックが動いた）、`rumble(p: 0|1, ms: number, strength: number)`（vibrationActuator があれば dual-rumble、無ければ何もしない）。RT は value > 0.35 で押した扱い。
  - padglyph.js: `padKind(id: string): 'ps'|'xbox'`（id に `054c`・`PlayStation`・`DualShock`・`DualSense` を含めば 'ps'）、`glyphHtml(text: string, kind): string`（`{A}{B}{X}{Y}{LB}{RB}{RT}{DPAD}{START}` を `<span class="pg pg-a">A</span>` などに置きかえ、それ以外は HTML の印を消す。ps なら A→×、B→○、X→□、Y→△、LB→L1、RB→R1、RT→R2、START→OPTIONS）
  - controls.js: パソコンでは表に「コントローラー」の段（回す左・入れ替え(a)／回す右・せり上げ(b)／すぐ落とす(up)）。押すと「ボタンを押して…」になり、次に押されたボタン番号を割り当てる（同じ番号は他の操作から外す）。B(1) と Start(9) は「もどる・一時停止」と重なるので割り当て待ちでは受けない。
- [ ] **Step 1: Write the failing tests**
```js
test('padKind', () => { assert.equal(padKind('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'), 'ps'); assert.equal(padKind('Xbox 360 Controller (XInput STANDARD GAMEPAD)'), 'xbox'); assert.equal(padKind('Unknown'), 'xbox'); });
test('glyphHtml: 札にする・ps は ×○□△・ほかの印は消す', () => { assert.match(glyphHtml('{A} で落とす', 'xbox'), /class="pg pg-a">A</); assert.match(glyphHtml('{A}', 'ps'), />×</); assert.doesNotMatch(glyphHtml('<b>x</b>{B}', 'xbox'), /<b>/); });
test('pad: 割り当ての表どおり（LB=a、RT を押すと b、表を変えると変わる）', () => { /* buttons[4].pressed → a、buttons[7].value 0.6 → b、padMap {a:[2]} で X → a */ });
test('pad: padRawPressed は押した刻みだけ', () => { /* pollPads を 2 回、ボタン 3 を押しっぱなしにして 1 回目だけ true */ });
test('settings: pad の割り当ての壊れた値は既定へ', () => { /* pad: { a: ['x', -1, 99] } → 既定 */ });
```
- [ ] **Step 2: Run** — `bash -c "cd /e/wt/tsunarabe-pg && node --test _dev/tsunagu-naraberu/input.test.mjs _dev/tsunagu-naraberu/settings.test.mjs _dev/tsunagu-naraberu/padglyph.test.mjs"` → FAIL
- [ ] **Step 3: Implement**（辞書に `ctrl.pad`・`ctrl.pad.wait`・`pad.connected` など）
- [ ] **Step 4: Run** — 3 ファイルと全テスト PASS
- [ ] **Step 5: Commit** — `feat(tsunagu-naraberu): コントローラーの割り当て・振動・ボタンの絵`

### Task 4: マウス（ならべる派の境目クリック・右ボタンでせり上げ・つなぐ派の狙いの帯）

**Files:**
- Modify: `assets/tsunagu-naraberu/input.js`（`boundaryHit`・`createRaiseHold`）、`assets/tsunagu-naraberu/render.js`（つなぐ派の狙いの帯 `opts.aimCol`）
- Test: `_dev/tsunagu-naraberu/input.test.mjs`

**Interfaces:**
- Produces:
  - `boundaryHit(px: number, cell: number, tol = 0.22): number|null`（盤の左端からの px が、列 c と c+1 の境目（c=0..4）から tol マス以内なら c、それ以外は null）
  - `createRaiseHold(): { down(src: 'mouse'|'button'), up(src), clear(), get held(): boolean }`（右ボタン・盤の横のボタンのどちらかが押されている間 held。clear は window の pointerup の取りこぼし・blur・試合の終わりで呼ぶ）
  - render: `draw(..., { aimCol })` で、つなぐ派の人の盤の aimCol 列に薄い縦の帯（文字なし）
- [ ] **Step 1: Write the failing tests**
```js
test('boundaryHit', () => { assert.equal(boundaryHit(40, 40), 0); assert.equal(boundaryHit(40 * 2.9, 40), null); assert.equal(boundaryHit(40 * 5 + 5, 40), 4); assert.equal(boundaryHit(3, 40), null); assert.equal(boundaryHit(40 * 6, 40), null); });
test('naraberu mouse: 外で離しても止まる', () => { const h = createRaiseHold(); h.down('mouse'); h.down('button'); h.up('button'); assert.equal(h.held, true); h.clear(); assert.equal(h.held, false); });
test('境目で押してドラッグしたら入れ替えは 1 回', () => { /* touchDragStep と boundaryHit の組み合わせ: 境目で押したら drag を作らない（app の約束を関数で: startNaraberuPointer(px, cell) が {swapAt} か {drag} のどちらか一方だけを返す） */ });
```
  （3 本目のために `startNaraberuPointer(px: number, py: number, cell: number): { swapAt: {x,y} } | { drag: {x,y} }` を input.js に置く。y は盤の段への換算をする app の cellAt と同じ考えで、引数で段を受けてもよい。）
- [ ] **Step 2: Run** — `bash -c "cd /e/wt/tsunarabe-pg && node --test _dev/tsunagu-naraberu/input.test.mjs"` → FAIL
- [ ] **Step 3: Implement**
- [ ] **Step 4: Run** — 全テスト PASS（fx.test も）
- [ ] **Step 5: Commit** — `feat(tsunagu-naraberu): ならべる派をマウスで（境目のクリック・右ボタンでせり上げ）・狙いの帯`

### Task 5: 主人公を選ぶ画面・道すじの流れ・入力のつなぎ（app.js・HTML）

**Files:**
- Modify: `tsunagu-naraberu.html`（`#heroPick` の画面: 2 人の札＝立ち絵・名前・派・1 行の遊び方・「第 N 話から／クリア」、下に 4 つの入力の絵と「どれでも遊べます」。盤の横の `#raiseBtn`（パソコンのならべる派だけ）。盤の外の下の `#ctlHint`（使っている入力の操作の絵と短い文）。会話の「とばす」に {Y} の札）、`assets/tsunagu-naraberu/app.js`、`assets/tsunagu-naraberu/storyui.js`（`playScene` の `bind({ next, skip })`）、`assets/tsunagu-naraberu/ui.js`（主人公の札）、`text-ja.js`・`text-en.js`
- Test: `_dev/tsunagu-naraberu/storyui.test.mjs`（bind が next・skip を渡す）

**Interfaces:**
- Consumes: Task 1〜4 の全部
- Produces（app.js）:
  - 初めての人は読み込みのあと `#heroPick`。メニューの「ストーリー」も `#heroPick`。題名の「つづきから」は `progress.last` の道すじの current。札を押す・A・Enter で `startStory(route)`。`pf.ev('hero_pick', { hero })`。
  - `startStory(route, id?)`（id が無ければその道すじの current）。3 話を勝って「つぎへ」→ outroWin → `story.m2end` を出して `#heroPick` へ（もう一人を勧める）。
  - lastDevice に 'pad'（input.padActive で）。コントローラーのときは `#tutLine` を `glyphHtml(t(key + '.pad'), padKind)` で innerHTML、手本の手も札。`#ctlHint` は lastDevice が mouse・pad のときだけ、盤の外の下に出す（key・touch は出さない）。
  - 会話: padMenu で screen 'story' なら {A}→next、{Y}→skip（`padRawPressed(0)`・`(3)`）。
  - ならべる派の人の盤（パソコン）: 境目で押す→その 2 枚を入れ替え、それ以外→今のドラッグ。右ボタン→`raiseHold.down('mouse')`、`#raiseBtn` の pointerdown→`down('button')`、window の pointerup・blur・試合の終わり→up/clear。simulate で `raiseHold.held` を inputs[0].bHeld に OR。canvas の cursor を派で切り替え（つなぐ派 pointer、ならべる派 grab／つかんでいる間 grabbing）。
  - 振動: buzz を、lastDevice が pad なら `input.rumble(0, ms, s)` にも出す（設定の振動に従う）。`gamepadconnected` で `ui.toast(t('pad.connected'))`。
  - 広告: 解禁は `firstStageCleared(progress) || cpuMatchesDone > 0`。
- [ ] **Step 1: Write the failing test**（storyui.test.mjs: playScene は DOM が要るので、bind の約束は `createScene` を使う小さな `sceneControls(scene, finish)` を storyui.js に切り出してテストする）
- [ ] **Step 2: Run** — FAIL
- [ ] **Step 3: Implement**（HTML・CSS・app.js。会話の札・主人公の札・`#ctlHint` の文は辞書。英語の 1 行は短く）
- [ ] **Step 4: Run** — 全テスト PASS。手で: 新しい窓で開く→主人公を選ぶ→りんの 1 話の課題をマウスだけで→試合が始まる（qstory のような小さな確認でよい）
- [ ] **Step 5: Commit** — `feat(tsunagu-naraberu): 主人公を選ぶ画面と道すじの流れ・コントローラーとマウスのつなぎ`

### Task 6: M1 の点検で残した軽い指摘

**Files:**
- Modify: `assets/tsunagu-naraberu/app.js`、`assets/tsunagu-naraberu/platform.js`、`assets/tsunagu-naraberu/controls.js`、`assets/tsunagu-naraberu/storyui.js`
- Test: `_dev/tsunagu-naraberu/platform.test.mjs`

**Interfaces / 直すこと（追加分 5 章）:**
  - VS の名前が 2 回 → 物語の VS の札は `[t('setup.you'), 'CPU']`
  - 課題ごとに曲と登場がやり直し → 物語の課題の 2 段目以降・同じ課題のやり直しでは `audio.bgm`・`charas.start` をやり直さない（beginPlay に `{ keepScene: true }`）
  - 会話を Enter で進めてもキーボードと見なさない → playScene の onKey で `onDevice('key')` を呼ぶ（app が lastDevice を更新）
  - スライダーを動かすたびに保存 → 設定・操作の設定のスライダーは `change` で保存（`input` では見た目と反映だけ）
  - 起動時に Bridge が返事をしないと止まる → `bridge.initialize` と `storage.get` に 4 秒の時間切れ（過ぎたら既定値で始める）。テスト `platform: get が返らなくても 4 秒で始まる`（偽の時計で）
  - タッチ画面のパソコンで「なぞって」 → 'touch' の文は `mobile && settings.touch === 'gesture'` のときだけ。ほかのタッチは 'mouse' の文
  - サイトで書き込みだけ失敗すると古い値 → site の store は、書き込みに失敗したキーはその回のあいだメモリを先に読む。テスト `platform: site で setItem だけ失敗しても、書いた値を読む`
  - 広告が出なかったときも広告の記録 → `pf.interstitial` は `{ shown: boolean }` で終わり、`ev('ad')` は shown のときだけ。テスト `platform: 出なかった広告は shown:false`
- [ ] **Step 1: Write the failing tests**（platform の 3 本）
- [ ] **Step 2: Run** — FAIL
- [ ] **Step 3: Implement**
- [ ] **Step 4: Run** — 全テスト PASS
- [ ] **Step 5: Commit** — `fix(tsunagu-naraberu): M1 の点検で残した軽い指摘`

### Task 7: 通しの確認（主人公選び・マウスだけ・コントローラーだけ）と試遊の入口

**Files:**
- Modify: `_dev/tsunagu-naraberu/e2e_m1.py` → `_dev/tsunagu-naraberu/e2e_m2a.py`（M1 の検査を引き継ぐ）、`_dev/tsunagu-naraberu/start.cmd`（説明の行）
- Create: `_dev/tsunagu-naraberu/fakepad.js`（検証用のまねのコントローラー: `navigator.getGamepads` を差し替え、`window.__fakePad.press(i)`・`release(i)`・`axis(i, v)`・`id`）

**Interfaces:**
- Produces: `python _dev/tsunagu-naraberu/e2e_m2a.py <out_dir> [絞り込み]`。M1 の 9 項目に加えて:
  1. 新しい窓で `#heroPick` が出て、札を押して 10 秒以内に最初の課題を動かせる（ひなた・りんの両方）
  2. **マウスだけ**（キーを一度も押さない）: パソコンの大きさで、ひなたとりんの 1 話の課題を全部達成し、試合中にマウスでせり上げ（右ボタン・`#raiseBtn`）が効く
  3. **コントローラーだけ**（fakepad。マウス・キーを使わない）: 主人公を選ぶ（十字キー＋A）→ 会話（A・Y）→ ひなたの課題 1・2（十字キーと上）→ 試合（autopilot）→ 結果の「つぎへ」（A）。`#tutLine` に札（`.pg`）が出る。fakepad の id を DualSense にすると札が ×○□△
  4. M1 の保存（`tn-story-v1` の s2）を入れて開くと、題名の「つづきから」でひなたの 2 話
  5. りんの道すじで 3 話を勝つと「つづきは次の更新で」→ `#heroPick` に戻り、りんの札に「クリア」
  6. 重なりの検査に `#heroPick` の札・`#ctlHint`・`#raiseBtn`・`#tutLine` を入れる
- [ ] **Step 1: Write the E2E**（fakepad は `add_init_script` で読み込む）
- [ ] **Step 2: Run** — 背景で `python _dev/tsunagu-naraberu/e2e_m2a.py <scratchpad>/m2ae2e`（30 秒を超える）→ 直して回し直す
- [ ] **Step 3: Verify** — `ALL PASS`、全テスト PASS
- [ ] **Step 4: 撮影を自分の目で見る**（主人公を選ぶ画面・りんの大連鎖・コントローラーの札・`#ctlHint`・`#raiseBtn`、日英）
- [ ] **Step 5: Commit** — `test(tsunagu-naraberu): M2a の通しの確認（主人公選び・マウスだけ・コントローラーだけ）`
- [ ] **Step 6: 依頼主に渡す** — start.cmd で試遊。見てほしい点: 主人公を選ぶ画面、マウスだけで分かるか、コントローラーの触り心地（割り当て・振動・札）、りんの 1 話の大連鎖
