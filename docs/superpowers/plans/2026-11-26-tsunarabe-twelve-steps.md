# ツナラベ！「あと十二段」実装計画

> 実行: superpowers:executing-plans（この会話で 1 つずつ。TDD）。進みは `E:\wt\tsunarabe-pg\.superpowers\sdd\2026-11-26-tsunarabe-twelve-steps\progress.md` に書く。

**Goal:** 物語「あと十二段」（25 試合）と世界・画面・操作・修行・長く遊ぶ仕組みを、今の盤の上に作る。
**Architecture:** 盤（tsunagu/naraberu/match）は小さな口だけ足す。物語は台本 script/story.txt → story-script.js/story-ja.js/story-en.js。会話の画面は scene.js（進みと演出の状態、DOM なし）＋ storyui.js（描く）。仕掛けは match の rules と coop.js。
**Spec:** docs/superpowers/specs/2026-11-26-tsunarabe-twelve-steps-design.md

## Global Constraints
- 盤の上に説明文・横切るカットインを出さない。会話で派の名（つなぐ派・ならべる派）を使わない。
- rules・helps が無い試合は、今と 1 刻みも変わらない（match.test・fx.test・human harness）。ただし床の猶予（操作 1）は人も CPU も同じ決まりで、CPU どうし・人の代わりの勝率を測り直す。
- 背景・新しい絵・曲は、その話に入るときに読む。題名画面までの読み込みを今より増やさない。
- 1 行の文は ja 40 字・en 95 字。辞書は ja/en 両方。外の名前・絵文字・Esc・localStorage 直書きは禁止（既存の pg_rules.test）。
- CRLF。`//` 注釈を行の途中に入れない。

## Review Focus
1. 会話の途中でメニューへ・再読み込み・広告が入ったとき、二重に進まない・キー待ちが残らない。
2. 古い保存（v1・v2・壊れた値）から始めた人が、止まらずに新しい物語へ入れる。
3. 盾・床上げ・共闘の試合で、人も CPU も詰まない（必ず終わる・勝てる手がある）。
4. 回る世界（flip）・さかさの立ち絵・暗転のあと、次の場面に状態が残らない。
5. スマホ縦（360x640）・横（667x375）・正方形で、会話の箱・札・塔・ボタンが重ならない。

## 1. 物語（先に世界を立てる）
- [ ] T1 登場人物: characters.js に koma（T/N）・akari（T）・shizuku（N）・nanashi（T/N）・flashback 2 人。せりふ 11 種 × 4 人を text-ja/en に。`roster(unlocked)` は `unlocked: Set`（yui / koma / elders）に。tests: characters.test
- [ ] T2 story.js 作り直し: `STAGES[route]` 12 話（id, opp, heroKind, oppKind, level, atk, help, rules, tutorial, bg, steps）。文は SCRIPT から。`STORY_KEY='tn-story-v3'`、v1/v2 → v3（どちらか done だった人は `legacyYui:true`）。`chapterOf(id)`・`stepsAt(progress, route)`・`endingFor`・`bonusOpen`。tests: story.test を書き直し
- [ ] T3 scene.js: `createStage(entries, {hero, opp})` → 次のせりふまで合図を進め、画面の状態 {bg, fx, slots:{left,right,top}, flip, sepia, dark, line, effects[]} を返す純粋な進み。`skip()` は最後の状態まで。tests: scene.test（合図の順・立ち絵の席替え・影・背中・世界の回転・とばし）
- [ ] T4 storyui.js: 背景 2 枚の溶け・粒 canvas・立ち絵 3 席・札・はかり塔・小道具・文字送り・ログ・自動・とばす。`playScene(root, entries, opts)`（今と同じ返り値）。tests: storyui.test ＋ 実画面
- [ ] T5 試合の仕掛け rules: shield / stone / drip / gift / slow / flip。match.js・tsunagu.js・naraberu.js・render.js。tests: rules.test（無いときの一致・盾・石・間）
- [ ] T6 共闘 coop.js: `createCoop({cfg, kinds, seeds, boss, helps})` → match と同じ形＋ `boss {hp, max, next, glow}`。tests: coop.test（かさね 2 倍・自分の盤だけ負け・仲間は倒れない・必ず終わる）
- [ ] T7 app.js: 新しい話の流れ（章の札 → 会話 → 遊び方 → 会話 → 試合 → 会話 → 段）・背景つきの試合・途中で雲が割れる・共闘・結末・おまけ。計測。
- [ ] T8 強さ合わせ: human harness に新しい話を足して測る。spec 8 の目標へ。
- [ ] T9 通し e2e（e2e_s1.py）: 2 道すじ・結末・おまけ・負け・とばし・再読み込み・v2 からの移り。画面のはみ出し。

## 2. 遊び方と操作
- [ ] T10 お手本 → やってみる: tutorial の各課題に watch（盤を自動で動かす）→ do。つなぐ・ならべるに 2 連鎖の手ほどき（消える順の数字と矢印を盤の外の札で）。tests: tutorial.test・e2e
- [ ] T11 床の猶予・先行入力（tsunagu.js）。tests: tsunagu.test。釣り合いの測り直し
- [ ] T12 一時停止から設定、キーボードの操作の絵、指の設定（はらう強さ・左利き・大きさ）、マウスの設定
- [ ] T13 間の見える化（猶予・浮きの残りの光）

## 3. 画面
- [ ] T14 題名（向かい合う二つの町）・主人公を選ぶ（世界が回る）
- [ ] T15 地図（十二段）: 話を選ぶ・続きから・稽古場・手合わせ・のぼり・毎日・帳・設定
- [ ] T16 設定: 全画面・5 見出し・試し盤
- [ ] T17 落としもの帳（人物・落としもの・読み返し・実績・戦績）

## 4. 修行
- [ ] T18 dojo.js: 題の型・お手本の再生・判定・星。30 題。全題を機械で再生して達成（dojo.test）
- [ ] T19 時計塔の画面・時間の速さ（0.5 → 1.0）・物語 h6/r6 の手ほどき

## 5. 長く遊ぶ
- [ ] T20 十二段のぼり ・ T21 毎日の約束 ・ T22 解禁（盤の飾り・顔・曲の部屋・キャラ）

## 仕上げ
- [ ] T23 全検査・人の目の代わりの見直し（fresh reviewer 1 人）・main へ・書き出し・Sandbox への反映をたずねる
