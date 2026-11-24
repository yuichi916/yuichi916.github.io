# ツナラベ！ Playgama の要件の点検表

要件は Playgama MCP の get_game_checklist（2026-11-23 に読んだ版）、SDK の必須手順は get_bridge_sdk_docs の `api`。
書き出しは `python _dev/tsunagu-naraberu/build_playgama.py`（既定 `E:\tmp\tsunarabe_pg\tsunarabe-playgama.zip`）。

結果の印: ✅ 確かめた ／ ⚠️ 自分では確かめられない（理由を書く）／ ⏳ まだ（M2c・M4 で）／ — 当てはまらない

道具の略:
- **unit** = `node --test _dev/tsunagu-naraberu/*.test.mjs`
- **build** = `python -m unittest _dev/tsunagu-naraberu/test_build_playgama.py`
- **m2a** = `python _dev/tsunagu-naraberu/e2e_m2a.py`（21 通り。PC・スマホ・正方形 × 日英 × サイト／Bridge のまね役）
- **m3** = `python _dev/tsunagu-naraberu/e2e_m3.py`
- **m4** = `python _dev/tsunagu-naraberu/e2e_m4.py`（初めての人を帰さない直し: 遊び方のお手本の自動・助け・手加減・起動・計測）
- **sweep** = `python _dev/tsunagu-naraberu/layout_sweep.py`（9 つの大きさ × 日英 × 9 画面）

## SDK の必須手順

| 番号 | 決まり | 確かめ方 | 結果 |
|---|---|---|---|
| SDK 1 | playgama-bridge-config.json を index.html の隣に | build `test_config`・`test_zip_layout` | ✅ |
| SDK 2 | Bridge の script を head の最初に置き、初期化を待ってからゲームを読む | build `test_bridge_is_first_script_in_head`・`test_game_module_is_loaded_after_bridge_init`、書き出した stage を開いて確かめ（外への通信は Bridge の CDN だけ）。初期化の成功・失敗・その場の例外・返事なし・Bridge なしでも止まらない（`pg_loader.test.mjs`）。読み込むまでの画面も英語・リンクなし・アイコンあり（build `test_*_before_boot`） | ✅ |
| SDK 3 | 言語は platform.language から | unit `pickLang: Bridge があればそれだけで決める`、m2a の pgmock（pglang） | ✅ |
| SDK 4 | 保存は Bridge の storage だけ・起動時に 1 回で読む・変わったときだけ書く | unit platform.test（localStorage に触れるのは platform.js だけ・get 1 回）、m2a 8 番（get 1 回） | ✅ |
| SDK 5 | 音と一時停止の状態（起動時の isAudioEnabled と知らせ） | m3 `pg_states`（音を止めた場で始める・再読み込み・一時停止の知らせ・広告の間）、QA ツールの広告（開いている間ゲームは止まる） | ✅ |
| SDK 6 | game_ready は遊べる最初の画面で 1 回 | m2a 8 番（game_ready 1 回） | ✅ |
| SDK 7 | 区切りで showInterstitial、自分で時計・回数を足さない | コードを読む（adBreak は話の区切り・結果のボタンだけ。間隔は Bridge の既定）、m2a 8 番（1 話を勝つ前 0 回・「つぎへ」で 1 回） | ✅ |
| SDK 8 | 使えない機能は隠す（外のリンクなど） | m3 `nolinks`（Bridge の場ではサイトへのリンクを隠す）。報酬つき広告・課金・ランキング・ログインは使っていない | ✅ |

## 1 技術

| 番号 | 決まり | 確かめ方 | 結果 |
|---|---|---|---|
| 1.1.1 | 今の版の Bridge | CDN の stable（v2）を読む | ✅ |
| 1.1.2 | 必須手順をすべて | 上の表 | （上の表） |
| 1.2.1〜1.2.3 | 外のサービスへの登録・ログインを求めない | ログインの機能が無い | ✅ |
| 1.2.4 | 外の解析（GA4 など）を入れない | build（index.html に外の script は Bridge だけ）。解析は bridge.analytics | ✅ |
| 1.2.5 | 外のものを読まない | build `test_no_outside_resources_or_seo`・字は同梱（`test_fonts_are_bundled`）、stage を開いたときの通信先は 127.0.0.1 と bridge.playgama.com だけ | ✅ |
| 1.2.6 | 外のリンクは許されたときだけ | m3 `nolinks` | ✅ |
| 1.2.7 | URL で動きを制限しない | そういう仕組みが無い | ✅ |
| 1.3.1 | 300MB 以下 | build `test_zip_layout`（約 7MB） | ✅ |
| 1.3.2 | 根に index.html・ファイル名はラテン文字 | build `test_zip_layout` | ✅ |
| 1.3.3 | 起動時のメモリ 2GB 未満 | 上げたときの自動の点検で見る | ⏳ M4 |
| 1.4.1 | スマホで全画面 | 画面いっぱいの canvas・overlay（スクロールなし）。全画面の扱いは場の枠 | ⚠️ 実機で確かめる |
| 1.4.2 | 文字の入力欄 | 入力欄が無い | — |
| 1.4.3 | 向き | 縦横どちらでも遊べる（sweep） | ✅ |
| 1.4.4 | 指だけで操作できる | m2a の phone（指のなぞり・ボタン） | ✅ |
| 1.4.5 | 長押しで字が選ばれず、メニューも出ない | sweep の ⑤（user-select・touch-callout・contextmenu）。初回の点検で contextmenu を止めていなかった → app.js で止めた | ✅ |
| 1.4.6 | 起動時に WebGL・エンジンの警告を出さない | canvas 2D だけ | ✅ |
| 1.5.1 | キーボードとマウスだけで遊べる | m2a `mouse_only_rin`・PC の組み合わせ | ✅ |
| 1.5.2 | Esc を使わない | unit `Esc キーを使わない（要件 1.5.2）`、m3 `esc_free` | ✅ |
| 1.5.3 | スマホと PC の両方の操作 | m2a | ✅ |
| 1.6.1〜1.6.4・1.6.7・1.6.8 | どの大きさでも埋まる・はみ出さない・スクロールなし・重ならない・読める・正方形 | sweep（9 つの大きさ × 日英 × 9 画面 = 162 画面）。初回 199 件 → 背の低い画面と小さい縦の画面の詰めた配置で 0 件。大事な要素（はじめる・主人公の札・会話の文・結果の題・もう一回／つぎへ）は全部スクロールなしで見える。横向きの小さい画面のメニュー・設定・結果の下の段は画面の中の巡回で届く（1.6.3 で許される。sweep の scrolls.json） | ✅ |
| 1.6.5 | 出てくる窓には閉じるボタン | ヘルプは触れると閉じる（「タップで閉じる」）・一時停止は「つづける」・設定は「もどる」 | ✅ |
| 1.6.6 | 片手で、スクロールなしで遊べる | sweep（スクロールなし）・m2a の phone | ✅ |
| 1.7.1 | 技術的な表示・エラー・固まりがない | m2a・m3 でコンソールのエラー 0 | ✅（長く遊ぶ通しは M4 の前に） |
| 1.7.2 | 最後まで遊べる | 両方の道すじの 3 話まで（m2a）。終章と結末は M2c | ⏳ M2c |
| 1.7.3 | 主なブラウザ（Chrome・Firefox・Opera・Safari・Edge／Windows・macOS・Android・iOS） | 手元は Chrome だけ | ⚠️ Safari・iOS・Firefox は実機かQAツールで |
| 1.8.x | 動画 | 動画を使っていない | — |

## 2 広告と支払い

| 番号 | 決まり | 確かめ方 | 結果 |
|---|---|---|---|
| 2.1.1 | 広告は Bridge だけ | ほかの広告が無い | ✅ |
| 2.1.2 | インタースティシャルを出す | m2a 8 番 | ✅ |
| 2.1.3 | 区切りで出し、遊びの最中に出さない | adBreak は結果・話の区切りのボタンを押したときだけ | ✅ |
| 2.1.4 | 押そうとした所の下に出さない | ボタンを押したあとに出る（押した操作はもう終わっている） | ✅ |
| 2.1.5 | 広告の向き | 場が決める | — |
| 2.1.6 | 広告の間は音と遊びが止まり、続きから | m3 `pg_states` ③（広告の間は音の文脈が止まり、閉じると次の試合）、QA ツール | ✅ |
| 2.1.7 | 広告が失敗しても続けられる | m3 `pg_states` ④ | ✅ |
| 2.2.x | 報酬つき広告 | 使っていない（ボタンも無い） | — |
| 2.3.x | バナー | 使っていない | — |
| 2.4.x・2.5.x | 支払い・お金 | 無い | — |

## 3 遊びやすさ

| 番号 | 決まり | 確かめ方 | 結果 |
|---|---|---|---|
| 3.1.1 | 進み・遊びの仕組み・物語 | 物語モード（2 つの道すじ）・CPU 戦・れんしゅう | ✅ |
| 3.1.2 | だんだん難しく・筋や設定がはっきり | 物語の話ごとに相手が強くなる（M2c で人の代わりで合わせる） | ⏳ M2c |
| 3.1.3 | 文字の壁でなく、遊び方を体で覚える | 1 話は手本の手つきの課題（m2a 2 番） | ✅ |
| 3.2.1 | 保存は Bridge の storage だけ | unit platform.test | ✅ |
| 3.2.2 | 物語の進みを保存 | m2a 4 番（再読み込み → つづきから） | ✅ |
| 3.2.3 | 再読み込み・回転・広告のあとも残る | m2a 4 番・7 番（大きさを変えても）、広告のあとの保存は m2a の pgmock | ✅ |
| 3.3.1 | BGM と効果音（操作と画面のボタン） | 曲 3 つ・効果音 16 種（うち 7 つは Kenney の CC0 素材）・メニューのボタンの音 | ✅ |
| 3.3.2 | 合成の音は不可 | unit `合成の音を使わない（要件 3.3.2）`（audio.js に発振器・雑音なし）・`鳴らす音のファイルがすべてある` | ✅ |
| 3.3.3 | 音を消すボタン | 上の段の音のボタン（m3 `icons`） | ✅ |
| 3.3.4 | isAudioEnabled と知らせ・再読み込みのあとも止まったまま | m3 `pg_states` ① | ✅ |
| 3.3.5 | 隠したら音が止まり、戻ったら続き | platform.js がタブを隠したことを一時停止に数える（unit platform.test） | ✅ |
| 3.4.1 | 英語が既定 | i18n の予備は en・書き出しの `<html lang="en">`（build `test_title_and_lang`） | ✅ |
| 3.4.2 | 言語は Bridge だけから | unit `pickLang` | ✅ |
| 3.4.3 | すべての文を訳す | unit i18n（ja と en のキーが同じ・en に日本語なし）、m2a 5 番（en の画面に日本語 0） | ✅ |
| 3.4.4 | 言語の切り替えは今の言語を知らなくても見つかる | 設定に地球儀と「English／日本語」、メニューの設定に歯車（m3 `icons`） | ✅ |
| 3.5.1 | 題名が申請と同じ | 英語は英字のロゴ「Tsunarabe!」・`<title>Tsunarabe!`（m3 `logo_en`） | ✅（申請の題名を Tsunarabe! にする） |

## 4 中身

| 番号 | 決まり | 確かめ方 | 結果 |
|---|---|---|---|
| 4.1.x | 禁じられた中身 | 暴力・政治・宗教・性的な表現・賭けごとは無い。物語は子どもどうしのパズル対決 | ✅ |
| 4.2.1 | 自分で作ったもの（または配る許しがあるもの） | 絵（Stable Diffusion）・声（ElevenLabs）・曲と効果音の多く（Suno）は依頼主のアカウントで作った。効果音の 7 つは Kenney の Interface Sounds / Impact Sounds（CC0。だれでも商用に使える。素材の License.txt で確かめた。ヘルプにも表記） | ✅ |
| 4.2.2 | 同じ開発者の別のゲームと重ならない | 一筆花火2 とは別の遊び | ✅ |
| 4.2.3 | ほかのゲームの名前・ロゴを使わない | unit `Playgama の文に商標の名前が無い`、build `test_no_trademark_names_anywhere`、m3 `pg_text` | ✅ |
| 4.2.4・4.2.5 | 公式を装わない・関係ないブランドで釣らない | 当てはまらない | ✅ |
| 4.3.1 | 生成 AI だけで作った低品質のものでない | 絵は AI で作ったうえで表情の描き分け・選び直しをしている。遊びの仕組み・調整・物語は手で作った | ⚠️ 審査の人が決める |
| 4.3.2 | 絵文字をアイコンにしない・決まりきった作りに見えない | unit `ボタンに記号の字を使わない`・`data-icon はすべて ICONS にあり` | ✅ |
| 4.4.1 | 利用者のデータ | 集めていない（保存は遊びの進みだけ） | — |

## Playgama の QA ツール（2026-11-23）

書き出した stage を手元（`python _dev/tsunagu-naraberu/serve.py 8862 E:\tmp\tsunarabe_pg\stage`）で出し、
Playgama MCP の get_local_game_qa_tool_link で取ったリンクを開いた（住所は localhost。Chrome の Local Network Access の守りで
127.0.0.1 は枠に読めなかったので、検証用の Chrome だけ `--disable-features=LocalNetworkAccessChecks,...` で開いた）。

- ログ: PlaygamaBridge v2.4.4 initialized → 保存の読み込み（キー 8 つ）→ 言語 → game_ready。Total loading time 4.1 秒（ほかの試験と同時のときは 8.2 秒）、Initial download size 3 MB「Everything looks good!」
- Requirements List の SDK Mandatory 4 つ（SDK initializes properly・game_ready・Interstitial ad loads・progress saved via bridge.storage）と、言語の取得に印が付いた（CPU 戦を 1 試合終えて「もう一回」→ 広告が開き、ゲームは止まっている）
- User Experience の欄は人が見て付ける欄。上の表の確かめで代える
- 枠の中のコンソールのエラー 0（Mixed Content の警告は、https の枠の中に手元の http を読んだための手元だけのもの）
