# ツナラベ！ M2b 会話の全文 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 両方の道すじの 6 話と、終章 2 通り（ひなた版・りん版）、結末 3 つの会話を日英で書き、依頼主が読んで直せる台本を出す。

**Architecture:** 文は辞書（`assets/tsunagu-naraberu/text-ja.js`・`text-en.js` の `story.*`）。話し手・表情・場面の並びは `assets/tsunagu-naraberu/story.js`（今の `STORY` に加えて `FINALE`・`ENDINGS`）。台本は story.js と辞書から作る（`_dev/tsunagu-naraberu/story_sheet.mjs` → `docs/tsunagu-naraberu-story-script.md`）。終章と結末は文とデータだけで、遊べるようにするのは M2c（ユイの絵と声・3 人目の立ち絵・結末の出し分け）。

**Tech Stack:** ES modules、node:test、Python Playwright（今の e2e_m2a.py）

**Spec:** docs/superpowers/specs/2026-11-22-tsunarabe-playgama-story-design.md（5.1〜5.5）、docs/superpowers/specs/2026-11-23-tsunarabe-hero-controller-mouse-design.md（2・6 章）

## Global Constraints

- 1 場面 2〜4 行（設計 5.1）。結末も場面に分けて 1 場面 4 行まで。
- 筋は設計 5.2 のまま（依頼主が承認済み）。並べ方は追加設計 2.2（道すじ 3 話 → 終章 2 戦 → 結末）。
- どちらの道すじを先に遊んでも話が通じる（追加設計 2.1）。
- 調子: 前半はボケとツッコミで短くコミカル、終章で物語の根っこ（ユイのひとりぼっち）へ（設計 5.2）。
- 話し手は ひなた・りん・もも・すず・ユイ。表情は `EXPRESSIONS`（normal・happy・attack・ouch・pinch・win・lose）。
- en に日本語を入れない。ja は 1 行 40 字まで、en は 1 行 90 字まで（会話の欄で 2 行に収まる長さ）。
- 相殺は 3 話（h3）の試合前の会話で教える。盤の上の一言は依頼主の指摘（2026-11-23「相殺の説明が邪魔」）で消した。
- 声は M2c。この段では文だけ（声は作り直すと高くつくので、依頼主が直してから作る。設計 5.5）。

## Review Focus

- 片方の道すじだけ遊んだ人が、知らない出来事を前提にした台詞で置いていかれないか（例: りんの道で、ももの証言を聞いていないひなたが「両方の色」を知っている）。
- 結末 3 つの出し分けの条件（片方だけ終えた／2 本目を終えた）が、データで判別できるか。
- 1 行が会話の欄からはみ出さないか（ja 40 字・en 90 字の検査）。
- 今の 6 話の行数・話し手を変えても、物語の流れ（E2E の会話送り）が壊れないか。
- 英語が直訳調でなく、派の呼び名（Linkers・Liners）と「つぶ・パネル」（blobs・panels）がそろっているか。

---

### Task 1: 終章と結末のデータ（文の置き場所）

**Files:**
- Modify: `assets/tsunagu-naraberu/story.js`
- Test: `_dev/tsunagu-naraberu/story.test.mjs`

**Interfaces:**
- Produces: `FINALE = { hinata: [f1, f2], rin: [f1, f2] }`。各要素 `{ id: 'hf1'|'hf2'|'rf1'|'rf2', route, hero, cast: [話し手...], heroKind, oppKind: ユイの派, intro: Line[], preMatch: Line[], outroWin: Line[], honki?: Line[] }`（honki は 2 戦目だけ。ユイの「本気」のカットインの 1〜2 行）。
- Produces: `ENDINGS = { hinata: Scene, rin: Scene, true: Scene[] }`。Scene = Line[]。`hinata`・`rin` は片方だけ終えたとき、`true` は 2 本目を終えたときの 2 場面。
- Produces: `SPEAKERS = ['hinata', 'rin', 'momo', 'suzu', 'yui']`。

- [ ] **Step 1: 失敗するテストを書く**（story.test.mjs）
  - `終章: 道すじごとに 2 戦、ユイの派は ひなた版 naraberu→tsunagu・りん版 tsunagu→naraberu` — `FINALE.hinata.map(f => f.oppKind)` が `['naraberu', 'tsunagu']`、`FINALE.rin.map(f => f.oppKind)` が `['tsunagu', 'naraberu']`、2 戦目だけ `honki` が 1〜2 行。
  - `終章と結末: 全部の Line の key が ja/en にあり、話し手と表情が正しく、1 場面 2〜4 行` — 全場面について `SPEAKERS.includes(l.who)`、`EXPRESSIONS.includes(l.expr)`、`l.key in JA && l.key in EN`、行数 2〜4（honki は 1〜2）。
  - `結末: 片方だけの結末は道すじごと、本当の結末は 2 場面` — `ENDINGS.hinata.length` と `ENDINGS.rin.length` が 2〜4、`ENDINGS.true.length === 2`。
- [ ] **Step 2: 走らせて失敗を見る** — `node --test _dev/tsunagu-naraberu/story.test.mjs` → `FINALE` が undefined で失敗。
- [ ] **Step 3: story.js に `FINALE`・`ENDINGS`・`SPEAKERS` を足す**（場面の行は今の `lines(id, part, specs)` で作る。キーは `story.<id>.<part>.<n>`、結末は `story.end.<hinata|rin|true0|true1>.<n>`）。文は Task 2 で書くので、この段では辞書に仮の 1 語を入れて通す。
- [ ] **Step 4: 走らせて通るのを見る**
- [ ] **Step 5: コミット**

### Task 2: 会話の全文（日英）

**Files:**
- Modify: `assets/tsunagu-naraberu/text-ja.js`、`assets/tsunagu-naraberu/text-en.js`、`assets/tsunagu-naraberu/story.js`（6 話の行数・話し手・表情・試合前の場面の追加）
- Test: `_dev/tsunagu-naraberu/story.test.mjs`

- [ ] **Step 1: 失敗するテストを書く**
  - `会話: ja は 1 行 40 字まで・en は 90 字まで、en に日本語なし` — `story.` で始まる全キー。
  - `会話: 6 話すべてに試合前の場面がある（2〜4 行）` — `STORY` の全話で `preMatch.length` が 2〜4。
  - `会話: 相殺は h3 の試合前で教える` — `JA` の `story.h3.pre.*` のどれかに「相殺」か「打ち消」が入る。
- [ ] **Step 2: 失敗を見る**（h3・r2・r3 に試合前の場面がない、仮の文）
- [ ] **Step 3: 全文を書く** — 6 話（intro・pre・win）、終章 4 戦（intro・pre・win、2 戦目の honki）、結末 4 場面。仮の文はすべて置きかえる。
- [ ] **Step 4: 通るのを見る**、全体の単体テスト
- [ ] **Step 5: コミット**

### Task 3: 依頼主が読む台本

**Files:**
- Create: `_dev/tsunagu-naraberu/story_sheet.mjs`、`docs/tsunagu-naraberu-story-script.md`（生成物）
- Test: `_dev/tsunagu-naraberu/story_sheet.test.mjs`

**Interfaces:**
- Produces: `buildSheet({ STORY, FINALE, ENDINGS, JA, EN, names }) → string`（Markdown）。`node _dev/tsunagu-naraberu/story_sheet.mjs` で docs に書き出す。

- [ ] **Step 1: 失敗するテストを書く** — `buildSheet` の出力に、全キーの ja の文がちょうど 1 回ずつ現れる・見出しが「ひなたの道すじ」「りんの道すじ」「終章（ひなた版）」「終章（りん版）」「結末」の順。
- [ ] **Step 2: 失敗を見る**
- [ ] **Step 3: 作る**（場面ごとに表: 話し手｜表情｜日本語｜English。冒頭に「どこで出るか」の 1 行）
- [ ] **Step 4: 通るのを見る**、台本を書き出す
- [ ] **Step 5: コミット**

### Task 4: 物語の流れの確認

- [ ] 全体の単体テスト、E2E 全部（会話送りの回数が変わっても通る）。
- [ ] 台本を読者役のエージェントに渡し、置いていかれる台詞・単調な場面・説明くさい台詞を挙げてもらう（直すかは判断して記録）。
