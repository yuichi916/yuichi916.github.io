# ツナラベ！ アクティブ連鎖・連鎖中のせり上げ Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** つなぐ派は連鎖の最中も次の組を操作でき、ならべる派は消えている最中もせり上げられる。長い連鎖ほど、つなげられる猶予が短くなる。

**Architecture:** つなぐ派の盤（tsunagu.js）は「盤の段階（phase）」と「操作中の組（piece）」を分け、連鎖の段の間も組を動かす。猶予の長さは config の数と純粋な関数で決める。CPU は連鎖の最中は落ち着いたあとの盤を読む。

**Tech Stack:** ES モジュール、node:test、Python Playwright（e2e）。

**Spec:** `docs/superpowers/specs/2026-11-24-tsunarabe-active-chain-design.md`

## Global Constraints

- 決まった種なら同じ結果（再生できる）。fx は見た目だけ（fx.test は通ったまま）。
- 猶予: つなぐ派 48 刻み − 6 ×（段 − 1）、最短 12。ならべる派の連鎖の浮き 12 − 1 ×（段 − 1）、最短 4。
- 作業 `E:\wt\tsunarabe-pg`、push しない。CRLF。`\` を含む書き換えは Write でスクリプトにする。1 行の途中に `//` を入れない。
- テスト: `node --test _dev/tsunagu-naraberu/*.test.mjs`、`python _dev/tsunagu-naraberu/e2e_m2a.py`、`python _dev/tsunagu-naraberu/e2e_m3.py`。

## Review Focus

1. 連鎖の最中に組を置いたとき、連鎖の段の数え方が飛んだり 1 に戻ったりしない。
2. 連鎖の最中・猶予の間におじゃまが降って、組と重なったり消えたりしない。
3. 連鎖の最中に出口が一時ふさがっても負けにならず、落ち着いたあとにふさがっていれば負ける。
4. CPU（つなぐ派）が連鎖の最中に固まったり、毎回へんな所へ落としたりしない（棒立ち <5% を保つ）。
5. ならべる派の連鎖中のせり上げで、消えているパネルと浮いているパネルの位置が食い違わない。

---

### Task 1: 猶予の長さ（config と関数）
- Files: `assets/tsunagu-naraberu/config.js`（tsunaguLingerFrames 48・tsunaguLingerStep 6・tsunaguLingerMin 12・naraberuHoverStep 1・naraberuHoverMin 4）、`tsunagu.js`（export `lingerFrames(chain, cfg)`）、`naraberu.js`（export `hoverFramesFor(chain, cfg)`）、テスト `tsunagu.test.mjs`・`naraberu.test.mjs`
- [ ] 失敗するテスト: lingerFrames(1..9) = 48,42,36,30,24,18,12,12,12。hoverFramesFor(1..10) = 12..4,4
- [ ] 実装 → 通す → コミット

### Task 2: ならべる派 — 連鎖の浮きを段で短く・消えている最中の手動せり上げ
- Files: `naraberu.js`（startHover の hoverChain → hoverFramesFor(B.chain)、手動せり上げの条件から clearing を外す）、`naraberu.test.mjs`
- [ ] 失敗するテスト: ①消えている最中に bHeld で riseCount が増え、消えているマスの印（S・T）が一緒に 1 段上がる ②自動のせり上がりは消えている間は増えない ③長い連鎖の段では浮きの刻みが短い
- [ ] 実装 → 単体全部 → コミット

### Task 3: つなぐ派 — 連鎖中も組を操作（アクティブ連鎖）
- Files: `tsunagu.js`、`tsunagu.test.mjs`
- Interfaces: B.phase は盤の段階（'spawn'|'fall'|'pop'|'garbage'|'dead'。'fall' = 盤は落ち着いて組を操作中）。B.piece は phase に関係なく操作中の組。B.lingerUntil（刻み）。
- [ ] 失敗するテスト: ①置いて消えると、その刻みで次の組が出ている（phase 'pop' かつ piece あり）②連鎖の最中に置いた組でそろうと chain が続きの数 ③最後の段のあと猶予のうちに置いてそろうと続き、過ぎたら 1 ④連鎖の最中・猶予の間はおじゃまが降らず、置いて消えなかったときに降る ⑤連鎖の最中に出口がふさがっても負けない、落ち着いてふさがっていれば負け ⑥落ちたつぶが組に重なると組が上へずれる ⑦同じ種・同じ入力なら同じ結果
- [ ] 実装 → 単体全部（match・fx・ai の今のテストが壊れたら、決まりの変更によるものか調べて期待値を直す） → コミット

### Task 4: CPU・描画・遊び方の課題を新しい決まりに
- Files: `ai-tsunagu.js`（piece があれば動く。phase 'pop' のときは落ち着いたあとの盤で置き場所を決める）、`render.js`（連鎖中も組とゴーストを描く）、`app.js`（遊び方のやり直しの条件）、`text-ja.js`・`text-en.js`（ヘルプに両派の新しい決まり）、`ai.test.mjs`
- [ ] 失敗するテスト: CPU（つなぐ派）が連鎖の最中に組を置く手を出す（NONE でない）。CPU どうしの対戦が決着まで進み、棒立ち <5% のまま
- [ ] 実装 → 単体・e2e_m2a・e2e_m3 → 実画面で連鎖中に組が見えるかを撮って見る → コミット

### Task 5: 釣り合いを測り直す
- [ ] `node _dev/tsunagu-naraberu/balance.mjs --games 2000`（段ごとの五分）と `--human`、`human/harness.mjs story --games 400`
- [ ] 目安（段の並び・五分 45〜55%・話ごとの目安）から外れたら AI_T/AI_N や話の atk で合わせる。docs/tsunagu-naraberu-balance.md に記録 → コミット

### Task 6: 全体の確かめと書き出し
- [ ] 単体・e2e_m2a・e2e_m3・layout_sweep・stage_playthrough（書き出した版）すべて通る
- [ ] zip を作り直す（版の印 2026-11-24a）。Playgama への上げ直しと Sandbox の更新は依頼主の「はい」で
