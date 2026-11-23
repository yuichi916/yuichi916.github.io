# ツナラベ！ M3 Playgama の仕上げ Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Playgama の要件（1.x〜4.x）と SDK の必須手順 1〜8 を満たす zip を、1 本のコマンドで作れるようにする。

**Architecture:** ゲームの中身はサイト版と同じファイルのまま。場の違い（Bridge か自分のサイトか）は platform.js が見て、Playgama のときだけ「外のリンクを隠す」「商標の名前を使わない文」に切り替える。書き出しの道具は、サイト用の html から Playgama 用の index.html（Bridge を先に初期化してからゲームを読む・外の字を読まない）を作り、文の辞書を焼き直して zip にする。

**Tech Stack:** ES モジュール＋canvas、node:test、Python 3（書き出し・E2E は Playwright channel="chrome"）、ElevenLabs Sound Effects API（効果音）。

**Spec:** `docs/superpowers/specs/2026-11-22-tsunarabe-playgama-story-design.md`（3 章の表・7 章・8 章の点検）。要件の原文は Playgama MCP の get_game_checklist（2026-11-23 に読んだもの）。

## Global Constraints

- サイト版は 2026-10-18 の指示どおり「ぷよぷよ風」「パネルでポン風」と商標の断りを残す。消すのは Playgama のとき（場が Bridge）と書き出した zip の中だけ。
- 広告の時計・回数を自分で足さない（SDK 必須手順 7）。今の adBreak の決まり（1 話を勝ち終えるまで呼ばない）は変えない。
- localStorage に触れるのは platform.js だけ（platform.test が見ている）。
- Esc キーはどこでも使わない（1.5.2）。
- 絵文字・記号の字をボタンのアイコンにしない（4.3.2）。キーの名前を表す本文の ← → ↑ ↓ は文字なので残す。
- 音はすべて mp3 のファイル（3.3.2）。WebAudio の発振器・雑音の合成は使わない。
- 作業場所 `E:\wt\tsunarabe-pg`（ブランチ feat/tsunarabe-pg）。push しない。
- ファイルは CRLF。Python で書き換えるときは \n→\r\n。`\` を含むスクリプトは Write で書く。
- 1 行の命令の途中に `//` の注釈を入れない（注釈は `/* */` か行末だけ）。
- テストは bash で `node --test _dev/tsunagu-naraberu/*.test.mjs`、通しは `python _dev/tsunagu-naraberu/e2e_m2a.py`（21 通り）。どちらも M3 の最後まで全部通ること。
- コミットの末尾: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`

## Review Focus

1. Bridge の初期化が失敗・4 秒以上かかる → ゲームはそのまま始まる（読み込み画面で止まらない）。
2. 場が外のリンクを許さない（isExternalLinksAllowed=false）→ どの画面にも押せる `a[href]` が見えない（ヘルプ・結果・題名）。
3. 場が音を止めている（isAudioEnabled=false）→ 新しいボタンの音も含めて何も鳴らない。再読み込みのあとも。
4. 正方形（1:1）の窓・横長のスマホ（844x390）で、物語の会話・試合・結果の文字が重ならず切れない。
5. キーボードだけ: 試合中 P で止まる・もう一度 P で戻る、メニューで Backspace が「もどる」、キーの割り当て待ちで Backspace が取り消し（割り当てにならない）。

各行のテストは、その行に関わる課題の中に入れてある（1→課題 7、2→課題 3、3→課題 4、4→課題 8、5→課題 1）。

---

### Task 1: Esc を使わない

**Files:**
- Modify: `assets/tsunagu-naraberu/app.js:754-770`（キー入力）
- Modify: `assets/tsunagu-naraberu/controls.js:108`（割り当て待ち）
- Modify: `assets/tsunagu-naraberu/text-ja.js`・`text-en.js`（Esc を書いた案内があれば P に）
- Create: `_dev/tsunagu-naraberu/pg_rules.test.mjs`
- Create: `_dev/tsunagu-naraberu/e2e_m3.py`

**Interfaces:**
- Produces: `pg_rules.test.mjs`（以後の課題が同じファイルに決まりのテストを足す）、`e2e_m3.py`（Playwright の通し。`python _dev/tsunagu-naraberu/e2e_m3.py [outdir] [filter]`、e2e_m2a.py と同じ書き方・同じ起動の待ち方）

- [ ] **Step 1: 失敗するテストを書く** — `pg_rules.test.mjs` に `test('Esc キーを使わない（要件 1.5.2）')`: assets/tsunagu-naraberu/*.js と tsunagu-naraberu.html の中身に `'Escape'` と `"Escape"` が 0 件。text-ja/en の値に `Esc` が 0 件。
- [ ] **Step 2: 走らせて失敗を見る** — `node --test _dev/tsunagu-naraberu/pg_rules.test.mjs` → FAIL（app.js に 4 か所、controls.js に 1 か所）
- [ ] **Step 3: 直す** — 一時停止は P（P を操作に割り当てていなければ。今の keyBound の決まりのまま）。対決の画面は Enter・Space。メニューの「もどる」は Backspace。割り当て待ちの取り消しは Backspace（Backspace は割り当てにしない）。
- [ ] **Step 4: 通しのテストを書く** — `e2e_m3.py` に `esc_free`: 試合中に P → 一時停止の画面、もう一度 P → 戻る。メニューで Backspace → 前の画面。設定→操作の設定で割り当てを押して Backspace → 割り当ては変わらない。Escape を押しても何も起きない（画面が変わらない）。
- [ ] **Step 5: 走らせる** — `python _dev/tsunagu-naraberu/e2e_m3.py "" esc_free` → PASS、`node --test _dev/tsunagu-naraberu/*.test.mjs` → 全部 PASS
- [ ] **Step 6: Commit** — `fix(tsunagu-naraberu): Esc キーを使わない（一時停止は P、もどるは Backspace）`

### Task 2: ボタンのアイコンを絵（SVG）に

**Files:**
- Create: `assets/tsunagu-naraberu/icons.js`
- Modify: `tsunagu-naraberu.html:381-383`（音・ヘルプ・一時停止）、`:559-564`（スマホのつなぐ派の 6 ボタン）、メニューの「設定」
- Modify: `assets/tsunagu-naraberu/app.js`（起動時にアイコンを入れる・音のボタンの切り替え）、`ui.js:10`（GLOBE を icons.js へ）
- Modify: `text-ja.js`・`text-en.js`（`bar.sound*` を aria-label 用に、`tut.tsunagu.0.textMobile` の「⤓」を「すぐ落とすボタン」に）
- Test: `_dev/tsunagu-naraberu/pg_rules.test.mjs`、`e2e_m3.py`

**Interfaces:**
- Produces: `export const ICONS = { pause, help, soundOn, soundOff, rotL, rotR, left, right, down, hardDrop, gear, globe }`（どれも `<svg viewBox="0 0 24 24" ... aria-hidden="true">` の文字列、色は currentColor）と `export function fillIcons(root)`（`[data-icon]` の中身をその SVG にする）

- [ ] **Step 1: 失敗するテストを書く** — `test('ボタンに記号の字を使わない（要件 4.3.2）')`: html の `<button ...>中身</button>` の中身（タグを除いた字）に `？ ⏸ ⟲ ⟳ ⤓ ← → ↓ ↑` が 0 件。`test('data-icon はすべて ICONS にある')`: html の data-icon の名前がすべて ICONS のキー、ICONS の値はすべて `<svg` で始まる。
- [ ] **Step 2: 失敗を見る** — `node --test _dev/tsunagu-naraberu/pg_rules.test.mjs` → FAIL（icons.js が無い）
- [ ] **Step 3: 作る** — icons.js（線の太さ 2.2・角は丸。手書きの SVG パス。既存の GLOBE と同じ描き方）。ボタンは中身を空にして `data-icon` と `aria-label`（辞書から）。音のボタンは soundOn/soundOff の絵を入れ替え、aria-label も変える。メニューの「設定」の頭に gear（要件 3.4.4: 言語の切り替えへの道に歯車）。
- [ ] **Step 4: 通しのテストを書く** — `icons`: 上の 3 ボタン・スマホのパッド 6 つに svg がある、音のボタンを押すと絵と aria-label が変わる、各ボタンの svg の幅が 14px 以上。
- [ ] **Step 5: 走らせる** — 単体・`e2e_m3.py "" icons` → PASS
- [ ] **Step 6: Commit** — `feat(tsunagu-naraberu): ボタンのアイコンを SVG に（記号の字をやめる）`

### Task 3: 外のリンクを場に合わせて隠す

**Files:**
- Modify: `tsunagu-naraberu.html`（`.back` と `.resnext` に `data-ext`、CSS `body.noext [data-ext]{display:none!important}`）
- Modify: `assets/tsunagu-naraberu/app.js`（起動時に `document.body.classList.toggle('noext', !pf.externalLinks)`）
- Modify: `_dev/tsunagu-naraberu/bridge_mock.js`（`?pglinks=1` のときだけ isExternalLinksAllowed=true。既定は false のまま）
- Test: `e2e_m3.py`

**Interfaces:**
- Consumes: `pf.externalLinks`（platform.js、既存）

- [ ] **Step 1: 失敗する通しのテストを書く** — `nolinks`: `?pgmock=1` で開き、題名・メニュー・ヘルプ・試合の結果（`__tn.demo()` で決着まで進める）・物語の会話の各画面で、見えている `a[href]`（幅と高さが 0 より大きい）が 0 件。`?pgmock=1&pglinks=1` と `?pgmock` なし（サイト）では題名の「TOP」と結果の NEXT が見える。
- [ ] **Step 2: 失敗を見る** — `python _dev/tsunagu-naraberu/e2e_m3.py "" nolinks` → FAIL（TOP が見える）
- [ ] **Step 3: 直す**（上の Files のとおり）
- [ ] **Step 4: 走らせる** — `e2e_m3.py "" nolinks` → PASS、単体 → PASS
- [ ] **Step 5: Commit** — `fix(tsunagu-naraberu): 場が外のリンクを許さないときはリンクを隠す（要件 1.2.6）`

### Task 4: 合成の音をやめ、録った効果音にする（ボタンの音も）

**Files:**
- Create: `_dev/tsunagu-naraberu/make_se_el.py`（ElevenLabs Sound Effects `POST https://api.elevenlabs.io/v1/sound-generation`、鍵は環境変数 `ELEVENLABS_API_KEY`）
- Create: `assets/tsunagu-naraberu/sound/se_glint.mp3`・`se_reveal.mp3`・`se_thaw.mp3`・`se_break.mp3`・`se_sparkle.mp3`・`se_clash.mp3`・`se_ui.mp3`
- Modify: `assets/tsunagu-naraberu/audio.js`（tone・crack・synthBus・noiseBuf を消す。読めない音の代わりの合成もやめ、鳴らさない）
- Modify: `assets/tsunagu-naraberu/app.js`（ボタンを押したら `audio.ui()`）
- Create: `_dev/tsunagu-naraberu/audio.test.mjs`

**Interfaces:**
- Produces: `play(name, bus, { vol, rate, gap, when })`（when 秒あとに鳴らす）、`audio.ui()`（ボタンの音。gap 0.05 秒、場が音を止めているときは鳴らない）

各音の場面（今の合成音を置きかえる）:

| ファイル | 場面（audio.js の事件） | 長さの目安 |
|---|---|---|
| se_glint | ならべる派がそろって光る（pop の naraberu） | 0.3 秒 |
| se_reveal | おじゃまが 1 マスずつパネルに戻る（reveal、k で高く） | 0.15 秒 |
| se_thaw | おじゃまの塊にひびが入る（thawStart） | 0.4 秒 |
| se_break | おじゃまを消す（garbageClear、数で大きく） | 0.5 秒 |
| se_sparkle | 6 つ以上消す・大きな塊がほどけきる（garbageClear n≥6、thaw の終わり w≥4） | 0.6 秒 |
| se_clash | 相殺の「キン」（attack の offset>0.05、0.3 秒あと） | 0.4 秒 |
| se_ui | メニューのボタン | 0.15 秒 |

- [ ] **Step 1: 失敗するテストを書く** — `audio.test.mjs`: ①`test('合成の音を使わない（要件 3.3.2）')` audio.js に `createOscillator`・`createBiquadFilter`・`Math.random` が 0 件 ②`test('鳴らす音のファイルがすべてある')` audio.js の SE の一覧と `play('...')` の名前すべてに `sound/<名前>.mp3` がある ③`test('相殺で se_clash を鳴らす')` 偽の AudioContext（createGain・createBufferSource・decodeAudioData を記録する）と偽の fetch で createAudio → ensure → onEvents([{type:'attack', p:0, offset:1, sent:0}], [0], null) で、鳴らした buffer の名前に se_clash がある ④`test('場が音を止めているとボタンの音も鳴らない')`
- [ ] **Step 2: 失敗を見る** — `node --test _dev/tsunagu-naraberu/audio.test.mjs` → FAIL（①②③④）
- [ ] **Step 3: 音を作る** — make_se_el.py: 音ごとに英語の説明文で 3 テイク（duration_seconds は表の長さ、prompt_influence 0.6）、前後の無音を切り、ピークを −3 dBFS、44.1kHz モノラル mp3 96kbps。テイクの選び方: 頭の立ち上がりが 30ms 以内・最後の 50ms が −40 dB 以下・長さが目安の 0.6〜1.6 倍のうち、ピークの位置がいちばん前のもの。選んだ番号と説明文を `_dev/tsunagu-naraberu/se_report.txt` に残す（聞いて選び直すのは依頼主の試遊のとき）。
- [ ] **Step 4: audio.js を直す** — 表のとおり play に置きかえ、SE の一覧に 7 つを足す。`ui()` を足す。app.js はボタンの click（委譲、`button` だけ）で `audio.ui()`。
- [ ] **Step 5: 走らせる** — 単体 → 全部 PASS、`e2e_m2a.py` → 21/21
- [ ] **Step 6: Commit** — `feat(tsunagu-naraberu): 合成の効果音を録った音に置きかえ、ボタンの音を足す（要件 3.3.1・3.3.2）`

### Task 5: Playgama のときは商標の名前を出さない

**Files:**
- Create: `assets/tsunagu-naraberu/text-pg.js`（`export default { ja: { 'title.lead', 'like.tsunagu', 'like.naraberu', 'tutpick.tsunagu', 'tutpick.naraberu', 'help.body' } }`、英語は今の文に商標が無いので空）
- Modify: `assets/tsunagu-naraberu/i18n.js`（`setVariant('pg' | null)`。t は「今の言語の上書き → 今の言語 → en」の順）
- Modify: `assets/tsunagu-naraberu/app.js`（`pf.kind === 'bridge'` なら setVariant('pg')）
- Modify: `tsunagu-naraberu.html`（data-i18n の要素の初めの中身から商標の名前を消す。辞書が入れるので見た目は同じ）
- Test: `_dev/tsunagu-naraberu/i18n.test.mjs`

**Interfaces:**
- Produces: `setVariant(v)`、`text-pg.js` の形（課題 7 の書き出しが焼き込みに使う）

- [ ] **Step 1: 失敗するテストを書く** — `test('Playgama の文に商標の名前が無い（要件 4.2.3）')`: setVariant('pg') のあと、ja・en の全キーの t() に `ぷよぷよ|パネルでポン|セガ|任天堂|Puyo|Panel de Pon|SEGA|Nintendo` が 0 件。`test('上書きのキーはすべて元の辞書にある')`。`test('setVariant(null) でサイトの文に戻る')`（title.lead に「ぷよぷよ風」がある）。
- [ ] **Step 2: 失敗を見る** — `node --test _dev/tsunagu-naraberu/i18n.test.mjs` → FAIL
- [ ] **Step 3: 作る** — 上書きの文: title.lead「<b class="ls-t">4つつなげて消す</b> vs <b class="ls-n">3つ並べて消す</b>。ルールのちがう2つの盤で、直接戦う。」、like.* は空、tutpick は「4つつなげて消す（5課題）」「3つ並べて消す（6課題）」、help.body は今の文から商標の断りの 1 行だけを除いたもの（作るときに今の値を読んで、その行だけを外す）。
- [ ] **Step 4: 走らせる** — 単体 → 全部 PASS
- [ ] **Step 5: Commit** — `feat(tsunagu-naraberu): Playgama では商標の名前を使わない文にする`

### Task 6: 英字のロゴ

**Files:**
- Modify: `_dev/tsunagu-naraberu/brand/logo.html`（`?word=latin` で「Tsuna」（オレンジ）「rabe」（水色）＋同じ「！」。副題は英語）
- Modify: `_dev/tsunagu-naraberu/brand/render.py`（logo のとき `logo_latin` も撮る）
- Create: `assets/tsunagu-naraberu/brand/logo_en.webp`（幅 1000、今の logo.webp と同じ高さの比）
- Modify: `tsunagu-naraberu.html`（題名の img に `data-i18n-attr="src:logo.img;alt:..."`）、`text-ja.js`・`text-en.js`（`logo.img`）
- Test: `i18n.test.mjs`、`e2e_m3.py`

- [ ] **Step 1: 失敗するテストを書く** — 単体 `test('ロゴの絵は言語ごとにあり、ファイルがある')`: t('logo.img') が ja/en で違い、どちらも assets の下に実在。通し `logo_en`: `?lang=en` の題名の img の src が logo_en.webp で、naturalWidth > 0。
- [ ] **Step 2: 失敗を見る** — 単体 → FAIL
- [ ] **Step 3: 作る** — 英字は M PLUS Rounded 1c 900 の同じ縁取り（濃い縁 44・白い縁 20・グラデーション・つや）、字ごとに少し傾ける。撮った png を webp（品質 90）に。
- [ ] **Step 4: 走らせる** — 単体・`e2e_m3.py "" logo_en` → PASS。撮った絵は自分の目で 1 回見る（Read で開く）。
- [ ] **Step 5: Commit** — `feat(tsunagu-naraberu): 英語の題名に英字のロゴ`

### Task 7: 書き出しの道具（Playgama 用の zip）

**Files:**
- Create: `_dev/tsunagu-naraberu/build_playgama.py`（`python _dev/tsunagu-naraberu/build_playgama.py [outdir]`、既定 `E:\tmp\tsunarabe_pg`。stage/ と tsunarabe-playgama.zip を作る）
- Create: `_dev/tsunagu-naraberu/pg_bake_text.mjs`（`node pg_bake_text.mjs <stage>`: text-ja.js に text-pg.js の ja を重ねた辞書を `export default {...};` で書き直す。en も同じ）
- Modify: `assets/tsunagu-naraberu/app.js:31`（`globalThis.__tnBridgeInit` があればそれを待つ。無ければ今のまま initialize を呼ぶ）
- Create: `_dev/tsunagu-naraberu/test_build_playgama.py`（`python -m unittest _dev/tsunagu-naraberu/test_build_playgama.py`）

**Interfaces:**
- Consumes: `text-pg.js`（課題 5）、icons・音・ロゴ（課題 2・4・6 のファイル）
- Produces: `E:\tmp\tsunarabe_pg\stage\`（QA ツールと課題 8・9 が使う）、`E:\tmp\tsunarabe_pg\tsunarabe-playgama.zip`

index.html の作り方（tsunagu-naraberu.html から）:
1. `<head>` の最初の script として `<script src="https://bridge.playgama.com/v2/stable/playgama-bridge.js"></script>`（SDK の Setup が勧める CDN。一筆花火2 と同じ）。
2. ゲームの `<script type="module" src="assets/tsunagu-naraberu/app.js">` を、読み込み係の inline script に置きかえる: `window.__tnBridgeInit = Promise.race([bridge.initialize(), 4 秒の待ち])` を作り、終わってから（失敗しても）module の script を足す。
3. 外を読む行を消す: Google Fonts の link と preconnect、canonical、og:*、twitter:*、JSON-LD、robots、meta description、noscript。`<title>` は `Tsunarabe!`、`<html lang="en">`。
4. 字は Google Fonts の `text=`（index.html と text-ja.js・text-en.js・text-pg.js に出る字＋ASCII）で M PLUS Rounded 1c 500/800/900 と JetBrains Mono 500/600 を書き出し時に落とし、`fonts/*.woff2` と inline の `@font-face` にする（一筆花火2 の build_hanabi_package.py の embed_fonts と同じやり方）。
5. `playgama-bridge-config.json`: `{"platforms": {}, "advertisement": {"interstitial": {"placements": [{"id":"again"},{"id":"setup"},{"id":"menu"},{"id":"stage_next"},{"id":"stage_retry"},{"id":"stage_skip"}]}}}`（minimumDelayBetweenInterstitial は書かない＝Bridge の既定）。
6. 入れるもの: index.html・config・fonts/・favicon.svg・assets/tsunagu-naraberu/ の全部（brand/ の logo*.webp を含む）。_dev/ は入れない。

- [ ] **Step 1: 失敗するテストを書く** — test_build_playgama.py（一時フォルダに書き出して確かめる）: ①head の最初の script が Bridge の CDN ②`fonts.googleapis`・`gstatic`・`ld+json`・`canonical`・`og:`・`<noscript` が index.html に 0 件 ③config が正しい JSON で placements が 6 つ ④zip の中のファイル名がすべて ASCII、根に index.html ⑤zip の中の文字のファイル（html・js・json）に商標の名前が 0 件 ⑥合計 300MB 未満 ⑦app.js の module script が index.html の静的な `<script type="module"` として残っていない（読み込み係が足す）⑧`_dev/` が zip に無い ⑨fonts/ に woff2 が 5 つ。
- [ ] **Step 2: 失敗を見る** — `python -m unittest _dev/tsunagu-naraberu/test_build_playgama.py` → FAIL（道具が無い）
- [ ] **Step 3: 作る**（上の 1〜6）。app.js は `const init = globalThis.__tnBridgeInit ?? (globalThis.bridge?.initialize ? globalThis.bridge.initialize() : null)` を withTimeout で待つ。
- [ ] **Step 4: 走らせる** — unittest → PASS、単体 → PASS、`e2e_m2a.py` → 21/21（サイトの動きは変わらない）
- [ ] **Step 5: 書き出したものを開く** — stage を `python _dev/tsunagu-naraberu/serve.py 8862`（stage を根にできるように引数を足す）で出し、Playwright で開いて: コンソールのエラー 0、外への通信が Bridge の CDN と Playgama の読み込むものだけ、題名が英字のロゴ、物語の 1 話が始まる。Bridge の CDN はこの場では mock として動く（SDK の説明どおり）。
- [ ] **Step 6: Commit** — `feat(tsunagu-naraberu): Playgama 用の書き出し（Bridge を先に初期化・字を同梱・商標の名前なし）`

### Task 8: 画面の大きさの点検（正方形を含む）と直し

**Files:**
- Create: `_dev/tsunagu-naraberu/layout_sweep.py`（`python _dev/tsunagu-naraberu/layout_sweep.py <outdir> [base]`、base の既定は手元の 8861、課題 7 の stage でも回せる）
- Modify: 見つかった所（tsunagu-naraberu.html の CSS、storyui.js、ui.js など）

**Interfaces:**
- Consumes: `__tn`（app.js の検証用の口。足りない画面への移り方があれば足す）

点検の決まり（1.6.x）: 大きさ 360x640・390x844・844x390・640x360・800x800・1024x1024・1280x720・1366x768・1920x1080 × 言語 ja/en × 画面（物語の会話・遊び方の課題・試合・一時停止・結果・メニュー・設定・主人公を選ぶ）。それぞれで ①ページのスクロールが出ない（scrollWidth ≤ innerWidth、scrollHeight ≤ innerHeight）②見えている字の箱が画面の外に出ない ③別の要素の字の箱どうしが重ならない（2px 以上）④字の大きさ 11px 以上 ⑤長押し（600ms）で文字が選ばれず、メニューも出ない（スマホの大きさだけ）。失敗は 1 行ずつ JSON とスクショに残す。

- [ ] **Step 1: 点検の道具を書き、今の版で走らせる** — 失敗の一覧が出る（出なければ、その旨と各画面のスクショを残して次へ）
- [ ] **Step 2: 失敗を 1 つずつ直す** — 直すたびに該当の大きさだけ回し直す。盤の上に説明の文字を足して直さない（依頼主は盤の上の文字を嫌う）。
- [ ] **Step 3: 全部を回し直す** — 失敗 0。正方形 800x800 と 844x390 の物語・試合・結果のスクショを自分の目で見る。
- [ ] **Step 4: 単体・`e2e_m2a.py`・`e2e_m3.py` を全部走らせる** → PASS
- [ ] **Step 5: Commit** — `fix(tsunagu-naraberu): どの大きさでも字が重ならず切れないように（要件 1.6）`

### Task 9: 要件の点検表と QA ツール

**Files:**
- Create: `_dev/tsunagu-naraberu/playgama_checklist.md`

- [ ] **Step 1: 点検表を作る** — 要件 1.1.1〜4.4.1 と SDK 必須手順 1〜8 の 1 行ずつに「確かめ方（テスト名・道具・目で見た画面）」「結果」「自分で確かめられないもの（実機の Safari・iOS など）」を書く。課題 1〜8 のテストで確かめた番号はそのテスト名を書く。
- [ ] **Step 2: Bridge のまね役で場の動きを確かめる** — `e2e_m3.py` に `pg_states`: まね役で ①isAudioEnabled=false で起動 → 音が鳴らない（`__tn.audio` の状態）、再読み込みのあとも ②一時停止の知らせ → 試合の時間が止まり音が止まる、戻ると続きから ③広告の開始 → 止まる、閉じる → 続き ④広告が失敗 → そのまま遊べる ⑤保存した物語の進みが再読み込みのあとも残る。`python _dev/tsunagu-naraberu/e2e_m3.py "" pg_states` → PASS。
- [ ] **Step 3: QA ツール** — 課題 7 の stage を手元で出し、Playgama MCP の get_local_game_qa_tool_link でリンクを取り、Playwright で開いて 1 話を最後まで遊ぶ（`__tn` の検証用の口は QA ツールの中では使えないので、本物の入力で）。コンソールのエラー・ツールが出す警告を点検表に書く。
- [ ] **Step 4: 単体・通しを全部走らせる** → PASS
- [ ] **Step 5: Commit** — `docs(tsunagu-naraberu): Playgama の要件の点検表`

---

## このあと（この計画の外）

- M2c（ユイの絵・終章と結末・強さ・声）。声は依頼主が台本を読み終えてから。ユイの絵は reForge を使ってよいかを依頼主に聞いている。
- 機械の通し遊び（一筆花火2 の longplay と同じ。Playgama の配信先を新しい文脈で開き、数に入れない）。
- 設計書 9 章の「4 人の点検」は、M2c まで入った版（上げる直前）でまとめて行う。M3 の終わりは executing-plans の最終レビュー 1 人。
- M4: Playgama にゲームを作り、表紙 3 枚・説明（日英）を入れる。配布の同意と Continue は依頼主。
