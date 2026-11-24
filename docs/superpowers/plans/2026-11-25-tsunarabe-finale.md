# ツナラベ！ 終章（ユイと 2 戦・結末・ユイの解禁） Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** 3 話で終わっている物語を、終章（ユイと 2 戦）と結末まで遊べるようにし、両方の道すじを終えるとユイが使えるようにする（2026-11-24 依頼主「次は終章」）。

**Architecture:** 文とデータ（`FINALE`・`ENDINGS`）は M2b でできている。`story.js` の話の並びを「3 話＋終章 2 戦」にし、会話の画面は 3 人目を右側で入れ替え、2 戦目は試合の途中で一度だけ「本気」になる。ユイは絵 1 組を、つなぐ派・ならべる派の 2 人分のキャラとして使う。

**Tech Stack:** ES モジュール、node:test、Python Playwright（e2e）。

**Spec:** `docs/superpowers/specs/2026-11-22-tsunarabe-playgama-story-design.md`（5 章）、`docs/superpowers/specs/2026-11-23-tsunarabe-hero-controller-mouse-design.md`（2.2）、台本 `docs/tsunagu-naraberu-story-script.md`

## Global Constraints

- 筋・台本は変えない（直しが来たら番号で）。盤の上に説明の文字を足さない。連鎖中に盤を横切る帯（カットイン）を出さない。
- 「本気」は CPU 側のつまみだけ（人の側の決まりは変えない）。決まった種なら同じ結果。
- 手助け・手加減・うまい人の決まり（2026-11-24）は終章にもそのまま効く。
- 終章のある版は、ユイの絵ができるまで Playgama に出さない。
- 作業 `E:\wt\tsunarabe-pg`、push しない。CRLF。`\` を含む書き換えは Write でスクリプトにする。行の途中に `//` を入れない。
- テスト: `node --test _dev/tsunagu-naraberu/*.test.mjs`、`e2e_m2a.py`・`e2e_m3.py`・`e2e_m4.py`・`stage_playthrough.py`（出力先は引数で）。

## こちらで決めたこと（依頼主が読んで直せるように）

1. 保存: 3 話まで終えていた人（done）は、終章 1 から続けられる。本当の結末は 1 度だけ（`seenTrue`）。
2. 会話の 3 人目は、右側の立ち絵が入れ替わる（左は主人公）。本当の結末の左はひなた。
3. 「本気」: 開始 90 秒か、ユイの盤が危なくなったとき（20 秒より後）に一度だけ。両方の盤を 2 秒止め、ユイの吹き出しと、ユイの盤のまわりの光、曲をピンチの曲に替える。そのあと CPU の段と攻撃を上げる。
4. ユイの強さの目安: 終章 1 は ふつうの人 55〜65%、終章 2 は 45〜55%（設計どおり）。はじめての人は手助けつきで 1 回目 25% 以上・2 回負けたあと 75% 以上。
5. ユイは CPU 戦・ふたりで・れんしゅうのキャラに「つなぐ派のユイ」「ならべる派のユイ」の 2 枚で並ぶ（両方の道すじを終えたら）。
6. ユイの声はまだ無い（声なしで動く）。声を選んでもらってから入れる。

## Review Focus

1. 古い保存（3 話で done・strong なし・seenTrue なし）で、終章へ進める・結末が二重に出ない・もう一人の道すじが壊れない。
2. 「本気」の 2 秒の間に、一時停止・広告・タブを隠す・試合の終わり・メニューへ戻るが重なっても、止まったままにならない。
3. 「本気」が 2 回起きない・負けてやり直した試合ではまた一度起きる・CPU 戦のユイでは起きない。
4. ユイを選んだ設定の保存と、戦績の表（ユイの欄）、2 人でで同じユイどうしの名札。
5. 会話の画面で、3 人目に入れ替わるときの絵の読み遅れ（前の人の絵が残ったまま名前だけ変わらない）。

---

### Task 1: 話の並びと保存（story.js）
**Files:** Modify `assets/tsunagu-naraberu/story.js`、Test `_dev/tsunagu-naraberu/story.test.mjs`
**Produces:** `stagesOf(route)`（3 話＋終章 2 戦の配列）、`isFinale(id)`、`chapterNo(id)`（1〜3、終章は null）、`endingFor(p, route)` → `'true' | route | 'none'`、`markTrueSeen(p)`、`yuiUnlocked(p)`、`honkiDue(match, cfg)`、終章の話に `level`・`atk`・`help`・`tipsKey`・`honki`（2 戦目）・`honkiLevel`・`honkiAtk`。
- [ ] 失敗するテスト: 話の並びが h1 h2 h3 hf1 hf2／次の話・done は hf2 のあと／古い done の保存は hf1 から／とばしても結末へ／結末の出し分け（片方・両方 1 回目・両方 2 回目）／ユイの解禁／honkiDue（20 秒前は出ない・90 秒・ユイの盤が危ない・つなぐ派とならべる派）
- [ ] 実装 → 通す → commit

### Task 2: ユイのキャラ（characters.js・settings.js・ui.js・chara.js・records）
**Produces:** `CHAR.yuiT`・`CHAR.yuiN`・`CHAR.yui`（話し手の名前と絵）、`roster(unlocked)`、`spritePath('yuiT', e) === 'chara/yui/<e>.webp'`。
- [ ] 失敗するテスト: roster の人数（4 → 6）・派・絵の住所・名前と台詞 11 本が日英にある・en に日本語なし・設定の保存にユイが残る
- [ ] 実装 → 通す → commit

### Task 3: 会話の 3 人目と結末（storyui.js・app.js）
- [ ] 失敗するテスト: `rightSpeaker(lines, i, left)` が、その行までで最後に話した左以外の人（まだいなければ最初の左以外の人）を返す
- [ ] 実装（playScene・goNextStage・結末・選ぶ画面の案内と「終章から」の文）→ 通す → commit

### Task 4: 「本気」（match.js の setCpuAtk・app.js・render.js）
- [ ] 失敗するテスト: `setCpuAtk` のあと attackMul が変わる（開幕の弱めの扱いは同じ）／使わない試合は変わらない
- [ ] 実装（2 秒止める・吹き出し・光・曲・段と攻撃）→ e2e_m5 で: 90 秒で 1 度だけ・危なくなったら・一時停止と重なっても進む・やり直すともう一度 → commit

### Task 5: 強さ（harness.mjs）
- [ ] harness の story に終章と「本気」を入れ、はじめての人・初心者・ふつうの人・上手な人 × 負け 0/1/2 を測る → つまみ（level・atk・honkiLevel・honkiAtk・help）→ balance.md に記録 → commit

### Task 6: ユイの絵（GPU が空いてから）
- [ ] スタイルブックに ユイの行を足す → gen_base（候補 8）→ 選ぶ → gen_expr → export（透過 webp 7＋select）→ 依頼主に見せる → commit

### Task 7: 通し
- [ ] e2e_m2a・m3・m4・m5、stage_playthrough を終章・結末まで延ばす → 全部通す → 最終レビュー → 直し → main へマージ
