# ツナラベ！ 28a/28b/28c の計画と進み

設計: docs/superpowers/specs/2026-11-28-tsunarabe-commercial-feel-design.md（調べ 2 本も同じ場所）

## 28a 操作・顔・声
- [x] A1 押しっぱなしのせり上げ（cced8ca8・e2e raise_hold c459c515）
- [x] A2 ならべる派のマウスの空振り（94941994・e2e click_swap）
- [x] A3 会話の表情 6 つ × 10 人（a49f2017。試合の一覧 EXPRESSIONS は 7 のまま＝試合で読む絵を増やさない。台本の絵がそろっているかは characters.test）（art/common.py EXPR・gen_expr の NEG_EXPR。生成 scratchpad/run_expr.sh → out/<id>/<expr>_<k>.png）→ 選ぶ（picks.json、画像の点検は別の係）→ export.py → compose_bg.nanashi() → characters.js EXPRESSIONS と characters.test の 7→13
- [x] A4 台本の表情の付け直し（2fcbb7ef。lose 9・pinch 4・ouch 0・attack 15、笑顔 41.6%）（別の係が story.txt を直す → script_build.mjs → script.test）。数を確かめる（lose 各ルート 2〜3・笑顔 4 割）
- [x] A5 掛け声 44 本＋決め技など 24 本（03cf308f。読みが合うテイクの無い 7 台詞は依頼主に聞く: compare.html）（gen_voice_v2.py gen → pick → norm_voice.py）。古い声は E:\tmp\tsunarabe_voice\old。聞き比べの頁を作って依頼主へ
- [ ] A6 BUILD 2026-11-28a・単体・e2e_s1・e2e_m3・layout_sweep・書き出し → main へマージ（push なし）→ Sandbox は依頼主の「はい」

## 28b 試合の演出
- [x] B1 tier.js（段階表・音階・決め技の段）tier.test 5
- [x] B2 match の chainEnd（最大の段・送った量・打ち消した量）match.test
- [x] B3 juice.js（7ec4854e）（盤ごとの揺れ＝トラウマ・段階の背景・間・決め技の段取り・決着の段取り）＋ juice.test
- [x] B4 render（7ec4854e。玉の通り道・粒子の上限はまだ）: 盤ごとの揺れ・盤の背景の段階・数字の質（縁・色・はずみ・傾き・割れる）・「どうじ」をやめる・決め技の光・粒子の上限
- [x] B5 audio（音階・左右・BGM を下げる・和音は済み。f1〜f4/off/hurt の台詞・声の配線は済み、声のファイルは gen_voice_v2 pick --only の待ち）: 音階・和音・左右・BGM を下げる・決め技の声 f1〜f4／相殺 off／被弾 hurt（24 本を新しく作る）
- [x] B6 顔の枠: 決め技で寄る・派の色・集中線（枠の外に出さない）
- [x] B7 決着の段取り（1.6 秒、押せばとばす）→ 結果の画面
- [x] B8 攻撃の玉（9e5fc648。予告の段階アイコンは今のまま）（上の通り道・残像・段階で数）・相殺は 1 つずつ砕く・予告の段階アイコン
- [x] B9 ピンチ（cabc6d00）（0.5 秒で入る・3 秒で戻る・× の脈・心拍の枠）
- [x] B10 VS と開始（a95878d6）（3 秒・ランプ 3 つ）
- [ ] B11 確かめ（fx.test の不変・e2e・layout_sweep・撮って見る）→ BUILD 28b

## 28c 教え方・仕掛け・物語
- [~] C1 試合の前の札と盤の実演は済み（61532864・rules_intro.js）。会話の背景の出来事はまだ。9 話のコツの食い違いは直した（18927c7a）
- [ ] C2 仕掛けの並べ直し（h6/r6 を分ける・4 段）
- [ ] C3 先にやらせる遊び方（必ず成功する盤・止まったら影の手・自動のお手本を外す・負けたら「助けて進む」）
- [ ] C4 1 話は 3 つだけ・「向こうの町に降る」を最初の 1 分で
- [ ] C5 各話の問い・行を削る・揺れと光は 1 話 1 回
- [ ] C6 会話の動き・目パチ・口パク
- [ ] C7 一枚絵 3〜4 枚／ルート（reForge）

## 判断（違っていたら直す）
- 押しっぱなしは上 2 段の手前で 1 段 0.5 秒（止めない）
- 決め技は連鎖の終わり（chainEnd）で出す（アクティブ連鎖で最後の段は先に分からないため）
- 声の選び方: かなの聞き取り 2 つが同じ読み違い（0.93 未満）なら落とす（もも「よろしくね」→「やらしくね」が通っていた）。repick は記録から選び直す
- 確かめ用の口: __tn.fxEvents(ev)（演出だけに出来事を流す）・__tn.ko(winner)（決着の段取り）。撮る道具 scratchpad/shot_fx.py <話>
- reForge は他の作業と GPU を分け合うと CUDA の失敗で落ちた → --medvram で起動し直した
