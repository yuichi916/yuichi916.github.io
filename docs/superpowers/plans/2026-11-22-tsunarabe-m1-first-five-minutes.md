# ツナラベ！ M1「最初の5分」 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 初めての人が開くとすぐ物語の 1 話（ひなた×もも: 遊びながら覚える遊び方 → 試合）に入り、勝つと 2 話（すず戦）へ進む。日本語と英語、マウスだけでも遊べる。保存・広告・言語は Playgama の層を通る（サイトでは localStorage、Bridge のまね役で Bridge）。依頼主が手元で遊んで手ざわりを確かめられる。

**Architecture:** 今のツナラベ！（ES モジュール、DOM なしの盤・CPU を Node テストと共有）に積み増す。新しい部品は i18n.js（辞書）・platform.js（Bridge／サイトの切り替えと保存）・story.js（物語のデータと進み）・storyui.js（会話の画面）・showcase.js（見せるだけの相手の盤）・hand.js（手本の手）。app.js は画面の流れに物語を足すだけで、試合の中身（match/tsunagu/naraberu/AI）は、つまみを足す以外は変えない。

**Tech Stack:** 素の JavaScript（ES モジュール、canvas）、node:test、Python Playwright（channel="chrome"）、Playgama Bridge SDK v2（M1 はまね役で確認）。

**Spec:** `docs/superpowers/specs/2026-11-22-tsunarabe-playgama-story-design.md`（この計画は 11 章の M1 だけ。M2〜M4 は M1 の試遊のあとに別の計画にする）

## Global Constraints

- 作業場所 `E:\wt\tsunarabe-pg`（ブランチ feat/tsunarabe-pg）。push はしない（依頼主の許可で）。
- テストは `bash -c "cd /e/wt/tsunarabe-pg && node --test _dev/tsunagu-naraberu/*.test.mjs"`（今は 146 件すべて通る。約 3 分）。PowerShell ではワイルドカードが展開されないので bash で回す。
- 既存の対戦の中身を変えない。新しいつまみは「無いときは今と同じ結果」をテストで保証する（同じ種で勝敗・frames・sent が一致）。
- localStorage に直接触れるのは platform.js だけ（要件 3.2.1。Task 3 のテストで保証）。
- 英語の画面に日本語の文字（ひらがな・カタカナ・漢字）を出さない。キャラ名は英語では Hinata・Momo・Rin・Suzu。
- 用語（en）: つなぐ派 = Linkers、ならべる派 = Liners、つぶ = blobs、パネル = panels、おじゃま = junk、相殺 = counter、連鎖 = chain、せり上げ = raise。題名「Tsunarabe!」、副題「Link vs. Line puzzle battle」。
- 盤の上に説明の文字を足さない。わかりやすさは手本の手・影・輪で出す。説明は盤の外の 1 行まで。
- 会話は 1 場面 2〜4 行、いつでも「とばす」。調子は短いボケとツッコミ（ひなた=元気・負けず嫌い、もも=おっとり・天然、すず=いたずら好き）。
- 広告は Bridge に任せる（自前の時計・回数・猶予を入れない）。1 話を勝ち終えるまでは showInterstitial を呼ばない。
- 独自イベントには全部 `build`（config.js の BUILD = '2026-11-22-m1'）と `t`（読み込みからの秒）をつける。
- JS の文字列（改行・\ を含むもの）は Edit/Write ツールで書く（Bash の heredoc で書くと \n が本物の改行になる）。1 行に詰めたコードの途中に `//` コメントを足さない。

## Review Focus

1. **キーボードとマウスを混ぜる**: マウスで列を狙っている途中にキーを押すと、組が左右にぶれる。最後に触った入力が勝ち、キーを押したらマウスの狙いは消える → Task 5 のテスト `mouse: key input clears aim`。
2. **物語の途中で再読み込み**: 遊び方の課題 2 や試合の途中で再読み込みすると、その話の頭から再開する（消えない・飛ばない） → Task 6 のテスト `story: reload mid-stage resumes same stage`。
3. **Bridge の保存が壊れた値・失敗を返す**: storage.get が物・null・reject を返しても既定値で起動する → Task 3 のテスト `platform: get rejects → empty store, still bridge`。
4. **遊び方の途中で窓の大きさが変わる**: 手本の手が盤の外に残る。手の位置は毎コマ renderer.layout から出し直す → Task 9 の通しで「途中で 1280x720→800x800 に変えても、手の箱が盤の箱の中」。
5. **「つぎへ」の連打**: 結果の「つぎへ」を 2 回押すと 2 話分進む・会話が二重になる。押したら次の場面が始まるまでボタンを効かなくする → Task 9 の通しで 2 回押して 2 話が 1 回だけ始まる。

---

### Task 1: 辞書 i18n.js と言語の決め方

**Files:**
- Create: `assets/tsunagu-naraberu/i18n.js`, `assets/tsunagu-naraberu/text-ja.js`, `assets/tsunagu-naraberu/text-en.js`
- Test: `_dev/tsunagu-naraberu/i18n.test.mjs`

**Interfaces:**
- Produces:
  - `text-ja.js` / `text-en.js`: `export default { [key: string]: string }`（平らなキー。例 `'menu.cpu'`）。`{name}` の形で差しこみ。
  - `i18n.js`: `export const LANGS = ['en', 'ja']`、`export function setLang(l: 'ja'|'en'): void`、`export function getLang(): 'ja'|'en'`、`export function t(key: string, vars?: Record<string, string|number>): string`（今の言語 → en → key の順に探す）、`export function pickLang({ bridge?: string|null, query?: string|null, saved?: string|null, nav?: string|null }): 'ja'|'en'`、`export function applyDom(root?: ParentNode): void`（`[data-i18n]` の textContent、`[data-i18n-attr="attr:key;attr2:key2"]` の属性を入れる）、`export function hasKey(key: string): boolean`。

- [ ] **Step 1: Write the failing tests**

```js
test('i18n: ja と en のキーが同じ', () => assert.deepEqual(Object.keys(JA).sort(), Object.keys(EN).sort()));
test('i18n: en に日本語の文字がない', () => {
  const bad = Object.entries(EN).filter(([, v]) => /[\u3040-\u30ff\u4e00-\u9fff]/.test(v));
  assert.deepEqual(bad, []);
});
test('i18n: 差しこみと予備', () => {
  setLang('en'); assert.equal(t('test.hello', { name: 'Rin' }), 'Hello, Rin');
  setLang('ja'); assert.equal(t('test.hello', { name: 'りん' }), 'こんにちは、りん');
  assert.equal(t('no.such.key'), 'no.such.key');
});
test('pickLang: Bridge があればそれだけで決める', () => {
  assert.equal(pickLang({ bridge: 'ja', nav: 'en-US' }), 'ja');
  assert.equal(pickLang({ bridge: 'ru', query: 'ja', saved: 'ja', nav: 'ja' }), 'en');
});
test('pickLang: サイトは ?lang → 保存 → ブラウザ → en', () => {
  assert.equal(pickLang({ query: 'en', saved: 'ja', nav: 'ja-JP' }), 'en');
  assert.equal(pickLang({ saved: 'ja', nav: 'en-US' }), 'ja');
  assert.equal(pickLang({ nav: 'ja-JP' }), 'ja');
  assert.equal(pickLang({}), 'en');
});
```
（`test.hello` は辞書に置く試験用のキー。）

- [ ] **Step 2: Run to verify it fails** — `bash -c "cd /e/wt/tsunarabe-pg && node --test _dev/tsunagu-naraberu/i18n.test.mjs"` → FAIL（i18n.js が無い）
- [ ] **Step 3: Implement** i18n.js・text-ja.js・text-en.js（この段では test.hello だけ）。pickLang は `bridge` が文字列なら `bridge.startsWith('ja') ? 'ja' : 'en'` だけで決める（要件 3.4.2: Bridge があるときはブラウザを見ない）。
- [ ] **Step 4: Run to verify it passes** — 同じコマンドで PASS
- [ ] **Step 5: Commit** — `feat(tsunagu-naraberu): 辞書と言語の決め方（i18n）`

### Task 2: 画面の文言を全部辞書へ（HTML・ui・controls）

**Files:**
- Modify: `tsunagu-naraberu.html`（文字のある要素に `data-i18n` / `data-i18n-attr`、`<html lang>` は起動時に入れる）、`assets/tsunagu-naraberu/ui.js`、`assets/tsunagu-naraberu/controls.js`
- Modify: `text-ja.js`・`text-en.js`（キーを足す）
- Create: `_dev/tsunagu-naraberu/i18n_scan.mjs`（調べる関数）
- Test: `_dev/tsunagu-naraberu/i18n_scan.test.mjs`

**Interfaces:**
- Consumes: Task 1 の `t`・`applyDom`・`hasKey`
- Produces: `i18n_scan.mjs`: `export function jsLeaks(src: string): string[]`（コメントを除いたうえで、日本語を含む文字列・テンプレートの一覧）、`export function htmlLeaks(html: string): string[]`（`<head>` と JSON-LD の外で、日本語の文字を含むのに、自分か先祖に data-i18n が無い文字の一覧）、`export function usedKeys(src: string): string[]`（`t('…')` / `t("…")` の固定キー）、`export function htmlKeys(html: string): string[]`（data-i18n と data-i18n-attr のキー）。`SCAN_FILES` は配列で、この Task では `['ui.js', 'controls.js']`。Task 4 で残りを足す。
- ui.js の LIKE（「ぷよぷよ風」「パネルでポン風」）は `t('like.tsunagu')` / `t('like.naraberu')`。en は空文字で、空なら `<i>` を出さない。

- [ ] **Step 1: Write the failing tests**

```js
test('scan: jsLeaks はコメントを無視し文字列を拾う', () => {
  assert.deepEqual(jsLeaks("// 説明\nconst a = 'ok'; /* 注 */ const b = 'だめ';"), ['だめ']);
  assert.deepEqual(jsLeaks('const u = "https://x.jp/"; // あ'), []);
});
test('scan: HTML の日本語は data-i18n の中だけ', () => assert.deepEqual(htmlLeaks(readHtml()), []));
for (const f of SCAN_FILES) test(`scan: ${f} に日本語の文字列がない`, () => assert.deepEqual(jsLeaks(readJs(f)), []));
test('scan: 使っているキーは ja/en 両方にある', () => {
  const keys = [...SCAN_FILES.flatMap(f => usedKeys(readJs(f))), ...htmlKeys(readHtml())];
  assert.deepEqual(keys.filter(k => !(k in JA && k in EN)), []);
});
```

- [ ] **Step 2: Run to verify it fails** — `bash -c "cd /e/wt/tsunarabe-pg && node --test _dev/tsunagu-naraberu/i18n_scan.test.mjs"` → FAIL（HTML と ui.js に日本語が残っている）
- [ ] **Step 3: Implement** — HTML の文字に data-i18n を付け、ui.js・controls.js の文字を t() にする。英文は Global Constraints の用語で、短く自然に（例: 'menu.cpu' = 'vs. CPU'、'menu.tutorial' = 'How to play'）。描き直しの関数（renderOptions など）は言語を変えたら呼び直せる形のまま。
- [ ] **Step 4: Run to verify it passes** — i18n_scan.test と、全テスト（146＋新規）が PASS
- [ ] **Step 5: Commit** — `feat(tsunagu-naraberu): 画面の文言を辞書へ（HTML・ui・操作の設定）`

### Task 3: platform.js（Bridge／サイトの切り替え・保存）と Bridge のまね役

**Files:**
- Create: `assets/tsunagu-naraberu/platform.js`、`_dev/tsunagu-naraberu/bridge_mock.js`
- Modify: `assets/tsunagu-naraberu/app.js:21-33`（top-level await で platform を作り、`store` を pf.store に。`firstVisit` は pf.store から）、`app.js:526-537`（hintOffset を store 経由に）、`assets/tsunagu-naraberu/audio.js`（`createAudio({ store })` で 'tn-muted' を読み書き、`setPlatformMute(on: boolean)`・`suspend()`/`resumeCtx()`）、`config.js`（`export const BUILD = '2026-11-22-m1'`）
- Test: `_dev/tsunagu-naraberu/platform.test.mjs`

**Interfaces:**
- Produces:
  - `export const STORE_KEYS = ['tn-settings-v2', 'tn-settings', 'tn-records-v1', 'tn-muted', 'tn-hint-offset', 'tn-story-v1', 'tn-lang']`
  - `export async function createPlatform({ bridge = globalThis.bridge ?? null, local = safeLocal(), now = () => performance.now() } = {}): Promise<Platform>`
  - `Platform = { kind: 'bridge'|'site', language: string|null, store: { getItem(k): string|null, setItem(k, v: string): void, removeItem(k): void }, ready(): void, audioEnabled(): boolean, onAudio(cb: (on: boolean) => void): void, onPause(cb: (paused: boolean) => void): void, interstitial(placement: string): void, ev(name: string, data?: object): void, externalLinks: boolean }`
  - bridge のとき: 作る時に `await bridge.initialize()` は済んでいる前提（app.js の先で済ませる。M3 で HTML の先頭に Bridge を入れる）。`bridge.storage.get(STORE_KEYS)` を **1 回だけ** 呼び、物で返った値は JSON.stringify して文字で持つ。setItem は手元の写しを変え、同じ刻みの書き込みを `queueMicrotask` でまとめて `bridge.storage.set(keys, values)` を 1 回。`ready()` は `bridge.platform.sendMessage('game_ready')` を 1 回だけ。`interstitial(p)` は `bridge.advertisement.showInterstitial(p)`。`ev` は `bridge.analytics.send(name, {...data, build: BUILD, t})`（無い・失敗は黙って無視）。onAudio/onPause は Bridge の AUDIO_STATE_CHANGED / PAUSE_STATE_CHANGED。
  - site のとき: store は localStorage（try で包む）。ready・interstitial は何もしない。ev は何もしない。onPause は visibilitychange（hidden=true）。externalLinks は true。
  - bridge のときも visibilitychange で onPause(true/false) を呼ぶ（要件 3.3.5）。
  - `bridge_mock.js`: `?pgmock=1` で app.js が `await import('../../_dev/tsunagu-naraberu/bridge_mock.js')` して `globalThis.bridge` に入れる。language は `?pglang=`（既定 'en'）。storage は localStorage の 'pgmock:' 付きのキーに保存（再読み込みで残る）。`window.__pgLog` に `{type: 'get'|'set'|'game_ready'|'interstitial'|'ev', ...}` を積む。interstitial は state を opened → 0.8 秒後 closed にし、PAUSE/AUDIO の知らせも出す。

- [ ] **Step 1: Write the failing tests**（偽の bridge を物で作る）

```js
test('platform: get は 1 回、物は文字に直す', async () => {
  const b = fakeBridge({ 'tn-settings-v2': { mode: 'cpu' } });
  const pf = await createPlatform({ bridge: b });
  assert.equal(b.calls.get, 1); assert.deepEqual(b.lastGetKeys, STORE_KEYS);
  assert.equal(pf.kind, 'bridge'); assert.equal(pf.store.getItem('tn-settings-v2'), '{"mode":"cpu"}');
});
test('platform: 同じ刻みの書き込みは set 1 回', async () => {
  const b = fakeBridge({}); const pf = await createPlatform({ bridge: b });
  pf.store.setItem('tn-muted', '1'); pf.store.setItem('tn-lang', 'en'); await Promise.resolve();
  assert.equal(b.calls.set, 1); assert.deepEqual(b.lastSet, [['tn-muted', 'tn-lang'], ['1', 'en']]);
});
test('platform: get rejects → empty store, still bridge', async () => {
  const pf = await createPlatform({ bridge: fakeBridge(null, { getRejects: true }) });
  assert.equal(pf.kind, 'bridge'); assert.equal(pf.store.getItem('tn-settings-v2'), null);
});
test('platform: game_ready は 1 回だけ', async () => {
  const b = fakeBridge({}); const pf = await createPlatform({ bridge: b }); pf.ready(); pf.ready();
  assert.equal(b.messages.filter(m => m === 'game_ready').length, 1);
});
test('platform: site は localStorage の写し', async () => {
  const local = memStorage(); const pf = await createPlatform({ bridge: null, local });
  pf.store.setItem('tn-lang', 'ja'); assert.equal(local.getItem('tn-lang'), 'ja'); assert.equal(pf.kind, 'site');
});
test('localStorage に直接触れるのは platform.js だけ', () => {
  const hits = gameFiles().filter(f => f !== 'platform.js' && /localStorage/.test(stripComments(read(f))));
  assert.deepEqual(hits, []);
});
```

- [ ] **Step 2: Run to verify it fails** — `bash -c "cd /e/wt/tsunarabe-pg && node --test _dev/tsunagu-naraberu/platform.test.mjs"` → FAIL
- [ ] **Step 3: Implement** platform.js・bridge_mock.js・app.js の差し替え・audio.js の store 化。audio はさらに、window に capture で pointerup・touchend・click・keydown を付け、最初の 1 回で `audio.ensure()`、以降は止まっていれば resume（一筆花火2: pointerdown は操作に数えられない）。pf.onAudio(false) → `audio.setPlatformMute(true)`、pf.onPause(true) → 試合中なら pause() と `audio.suspend()`。
- [ ] **Step 4: Run to verify it passes** — platform.test と全テスト PASS。手で `?pgmock=1` を開き、`__pgLog` に get が 1 件あること
- [ ] **Step 5: Commit** — `feat(tsunagu-naraberu): Bridge とサイトを切り替える層（保存・言語・音・一時停止・広告・記録）`

### Task 4: 残りの文言（app・render・chara・characters・tutorial）と言語の切り替え

**Files:**
- Modify: `app.js`（KIND_NAME・TIPS・LEVEL_DESC・結果の文・トースト・よーい/スタート）、`render.js`（攻撃×・準備中・NEXT/SCORE は英語のまま可）、`chara.js`（名札）、`characters.js`（name・trait・lines は `text-*.js` の `chara.<id>.name` / `chara.<id>.line.<key>` に移し、`CHAR[id].name` は getter で t() を返す）、`tutorial.js`（title・text・textMobile をキーに）、`ui.js`（設定に言語の列: 地球儀の SVG アイコン＋「English」「日本語」のチップ。押すと setLang・`tn-lang` に保存・applyDom と開いている画面の描き直し）
- Modify: `i18n_scan.mjs` の SCAN_FILES に `app.js, render.js, chara.js, characters.js, tutorial.js, audio.js, input.js, settings.js, records.js, practice.js` を足す
- Test: `i18n_scan.test.mjs`（足したファイルが自動で対象になる）、`characters.test.mjs`（名前が言語で変わる）

**Interfaces:**
- Consumes: Task 1〜3
- Produces: 起動の順（app.js）: platform を作る → `setLang(pickLang({ bridge: pf.kind === 'bridge' ? pf.language : null, query: ?lang, saved: store 'tn-lang', nav: navigator.language }))` → `document.documentElement.lang = getLang()` → `applyDom()`。CPU の段の名前（かんたん…おに）は内部の名前のまま、表示だけ `t('level.<内部名>')`。

- [ ] **Step 1: Write the failing test**（characters.test.mjs に足す）

```js
test('キャラ名は言語で変わる', () => { setLang('en'); assert.equal(CHAR.hinata.name, 'Hinata'); setLang('ja'); assert.equal(CHAR.hinata.name, 'ひなた'); });
```
- [ ] **Step 2: Run** — `bash -c "cd /e/wt/tsunarabe-pg && node --test _dev/tsunagu-naraberu/i18n_scan.test.mjs _dev/tsunagu-naraberu/characters.test.mjs"` → FAIL（足したファイルに日本語が残る）
- [ ] **Step 3: Implement** — 文字を辞書へ。tutorial.js の goal・setup はそのまま、文だけキー。
- [ ] **Step 4: Run** — 2 ファイルと全テスト PASS
- [ ] **Step 5: Commit** — `feat(tsunagu-naraberu): 残りの文言を辞書へ・設定に言語の切り替え`

### Task 5: マウスでつなぐ派を遊ぶ・落ちる場所の影

**Files:**
- Modify: `assets/tsunagu-naraberu/input.js`（`createTsunaguMouse` を足す）、`assets/tsunagu-naraberu/tsunagu.js`（`landingOf` を export）、`assets/tsunagu-naraberu/render.js`（人が動かす つなぐ派の盤に影）、`assets/tsunagu-naraberu/app.js`（パソコンで canvas の pointermove/pointerdown/wheel/contextmenu をつなぐ、`lastDevice`）
- Test: `_dev/tsunagu-naraberu/input.test.mjs`、`_dev/tsunagu-naraberu/tsunagu.test.mjs`

**Interfaces:**
- Produces:
  - `tsunagu.js`: `export function landingOf(grid: number[][], piece: {x, y, rot, a, b}): { cells: Array<{x: number, y: number, c: number}> } | null`（すぐ落としたときに 2 つのつぶが止まる場所。盤は変えない）
  - `input.js`: `export function createTsunaguMouse(): { aim(col: number|null): void, rotate(dir: 'a'|'b'): void, drop(): void, cancel(): void, next(board): {left, right, up, a, b} }` — next は 1 刻みに 1 列ずつ軸を aim の列へ寄せる（動けなければその列で止める）。回すのは先に出す。drop は軸が aim の列に着いた刻みで `up`。
  - app.js（パソコンだけ）: 自分の盤の上で pointermove（pointerType 'mouse'）→ `mouse.aim(列)`。左ボタン → 落ちてくる組のマスの上なら `rotate('b')`、それ以外は `drop()`。右ボタン → `rotate('b')`（canvas の contextmenu は止める）。ホイール上 → 'a'、下 → 'b'。キーを押したら `mouse.cancel()`。`lastDevice: 'mouse'|'key'|'touch'`（pointerdown の pointerType と keydown で変わる。既定はスマホなら 'touch'、他は 'mouse'）。

- [ ] **Step 1: Write the failing tests**

```js
test('landingOf: すぐ落としたときと同じ場所', () => { /* 適当な盤と組で landingOf の cells と、up を押して lock した後の grid の差分が一致 */ });
test('mouse: aim の列まで 1 刻み 1 列で寄せ、着いてから落とす', () => {
  const m = createTsunaguMouse(), b = boardWithPiece({ x: 2 });
  m.aim(0); m.drop();
  assert.deepEqual(pick(m.next(b)), { left: true, up: false }); b.piece.x = 1;
  assert.deepEqual(pick(m.next(b)), { left: true, up: false }); b.piece.x = 0;
  assert.deepEqual(pick(m.next(b)), { left: false, up: true });
});
test('mouse: 壁で動けなければその列で落とす', () => { /* aim(9) → 右端で up */ });
test('mouse: key input clears aim', () => { const m = createTsunaguMouse(), b = boardWithPiece({ x: 2 }); m.aim(5); m.cancel(); assert.equal(m.next(b).right, false); });
```
- [ ] **Step 2: Run** — `bash -c "cd /e/wt/tsunarabe-pg && node --test _dev/tsunagu-naraberu/input.test.mjs _dev/tsunagu-naraberu/tsunagu.test.mjs"` → FAIL
- [ ] **Step 3: Implement**。simulate の中で、人の盤がつなぐ派のときだけ `mouse.next(board)` の真の値を inputs[0] に OR で足す（gesture と同じやり方）。影は landingOf の 2 マスを、色つきの細い輪郭で描く（文字なし）。
- [ ] **Step 4: Run** — 2 ファイルと全テスト PASS。fx.test（演出の有無で中身が同じ）も通ること
- [ ] **Step 5: Commit** — `feat(tsunagu-naraberu): マウスでつなぐ派を遊べる・落ちる場所の影`

### Task 6: 物語のデータと進み（story.js）・はじめての CPU・試合の初期盤

**Files:**
- Create: `assets/tsunagu-naraberu/story.js`
- Modify: `config.js`（段 'はじめて' を LEVELS と AI_T の noise・minChain・atk・speed、AI_N の speed・noise・minChain・raiseBelow・atk に。`export const MENU_LEVELS = ['かんたん', 'やさしい', 'ふつう', 'つよい', 'おに']`。app.js の LEVEL_NAMES は MENU_LEVELS に）、`match.js`（`setups = [null, null]`: 盤を作った直後に `setups[p](board)` を呼ぶ）、`text-ja.js`・`text-en.js`（物語の文）
- Modify: `_dev/tsunagu-naraberu/human/harness.mjs`（`story` の型: `node harness.mjs story --games 400 --stages s1,s2` で STORY の話ごとに 人の代わり×その話の CPU を戦わせる。kinds は [hero の派, 相手の派]、相手の段 stage.level、人の盤に stage.setup を当てる）
- Test: `_dev/tsunagu-naraberu/story.test.mjs`、`_dev/tsunagu-naraberu/match.test.mjs`

**Interfaces:**
- Produces:
  - `Line = { who: CharId, expr: 'normal'|'happy'|'attack'|'ouch'|'pinch'|'win'|'lose', key: string }`（文は t(key)）
  - `Stage = { id: 's1'|'s2', hero: CharId, opp: CharId, heroKind: 'tsunagu'|'naraberu', oppKind: same, level: string, intro: Line[], tutorial?: 'tsunagu'|'naraberu', preMatch?: Line[], outroWin: Line[], tipsKey: string, setup?: (board) => void }`
  - `export const STORY: Stage[]`（M1 は s1・s2 だけ。s1: hinata vs momo、両方つなぐ派、level 'はじめて'、tutorial 'tsunagu'、intro 2 行。s2: hinata vs suzu（ならべる派）、level 'かんたん'、setup で人の盤の下 2 段におじゃまを 6 つ）
  - `export const STORY_KEY = 'tn-story-v1'`
  - `Progress = { v: 1, current: string, cleared: string[], losses: Record<string, number>, skipped: string[] }`
  - `export function loadStory(store): Progress`（壊れた値・無い → `{ v: 1, current: 's1', cleared: [], losses: {}, skipped: [] }`）、`export function saveStory(store, p): void`、`export function startStage(p, id): Progress`（current を id に）、`export function recordStage(p, id, result: 'win'|'lose'|'draw'): Progress`（win → cleared に足し current を次へ。lose/draw → losses[id]++）、`export function skipStage(p, id): Progress`、`export function assistFor(p, id): 0|1`（losses ≥ 2 で 1）、`export function canSkip(p, id): boolean`（losses ≥ 3）、`export function nextStageId(id): string|null`、`export function isFresh(store): boolean`（'tn-story-v1' も 'tn-settings-v2' も無い）
  - `createMatch({ ..., setups })`: setups が無いときは今と同じ。

- [ ] **Step 1: Write the failing tests**

```js
test('story: 新しい進みは s1 から', () => assert.equal(loadStory(mem()).current, 's1'));
test('story: s1 に勝つと s2', () => { const p = recordStage(loadStory(mem()), 's1', 'win'); assert.equal(p.current, 's2'); assert.deepEqual(p.cleared, ['s1']); });
test('story: 2 回負けで手加減、3 回でとばせる', () => {
  let p = loadStory(mem()); p = recordStage(p, 's1', 'lose'); assert.equal(assistFor(p, 's1'), 0);
  p = recordStage(p, 's1', 'lose'); assert.equal(assistFor(p, 's1'), 1); assert.equal(canSkip(p, 's1'), false);
  p = recordStage(p, 's1', 'lose'); assert.equal(canSkip(p, 's1'), true);
});
test('story: reload mid-stage resumes same stage', () => {
  const s = mem(); saveStory(s, startStage(loadStory(s), 's2')); assert.equal(loadStory(s).current, 's2');
});
test('story: 壊れた保存は新しい進み', () => { const s = mem(); s.setItem(STORY_KEY, '{oops'); assert.equal(loadStory(s).current, 's1'); });
test('story: 全部の Line の key が ja/en にある', () => { /* STORY の intro・preMatch・outroWin の key */ });
test('match: setups が無いときの結果は今と同じ', () => { /* 同じ種・CPU 同士で setups なし/[null,null] の result と sent が一致 */ });
test('match: s2 の setup で人の盤におじゃま 6', () => { /* createMatch({ setups: [STORY[1].setup, null] }) の players[0] の grid のおじゃまが 6 */ });
test('MENU_LEVELS に はじめて は入らない', () => assert.ok(!MENU_LEVELS.includes('はじめて') && LEVELS['はじめて']));
```
- [ ] **Step 2: Run** — `bash -c "cd /e/wt/tsunarabe-pg && node --test _dev/tsunagu-naraberu/story.test.mjs _dev/tsunagu-naraberu/match.test.mjs"` → FAIL
- [ ] **Step 3: Implement** story.js・config.js・match.js・harness の story の型。s1・s2 の会話は Global Constraints の調子で書く（s1 intro: ひなた「広場が四角いパネルで埋まってる！ ならべる派のしわざだ！」→ もも「その前に〜、4 つつなげる練習しよ〜？」の 2 行。日英とも）。
- [ ] **Step 4: Run** — 2 ファイルと全テスト PASS
- [ ] **Step 5: Measure** — `bash -c "cd /e/wt/tsunarabe-pg/_dev/tsunagu-naraberu/human && node harness.mjs story --games 400 --stages s1,s2"`。目標: 初心者が s1 で 90% 以上・s2 で 70% 以上、ふつうの人が s1・s2 で 85% 以上。届かなければ 'はじめて' の act/think/noise/atk と s2 のおじゃまの数を直して測り直す。結果を `docs/tsunagu-naraberu-balance.md` に 1 節足す
- [ ] **Step 6: Commit** — `feat(tsunagu-naraberu): 物語のデータと進み・はじめての CPU・試合の初期盤`

### Task 7: 見せるだけの相手の盤（showcase）と遊びながら覚える課題

**Files:**
- Create: `assets/tsunagu-naraberu/showcase.js`
- Modify: `assets/tsunagu-naraberu/tutorial.js`（`STORY_TUTORIAL.tsunagu` を足す。今の TUTORIALS は変えない）
- Test: `_dev/tsunagu-naraberu/showcase.test.mjs`、`_dev/tsunagu-naraberu/tutorial.test.mjs`

**Interfaces:**
- Produces:
  - `export function createShowcase({ cfg, kind, seed, setup, oppKind = kind }): Match`（createPractice と同じ形で `players.length === 2`、`showcase: true`）。players[0] だけ盤を進める。players[0] の攻撃は players[1] の予告に入り、0.6 秒後に players[1] の盤の下からおじゃまを置いて `{ type: 'garbage', p: 1, n }` を出す（players[1] の盤は動かない・死なない・result は出ない）。players[0] が詰まったら createPractice と同じく盤を作り直す。
  - `StoryStep = { id: 'place'|'connect'|'bigchain', line: string /* キーの頭。'.mouse'|'.key'|'.touch' を足して使う */, setup(board), goal(board, events): boolean, demo: Array<{ act: 'aim', col: number } | { act: 'drop' } | { act: 'rotate' }>, showcase?: true }`
  - `export const STORY_TUTORIAL = { tsunagu: StoryStep[] }`（place: 一番左の列に置く／connect: 赤を右に 1 つ動かして 4 つつなげる／bigchain: 用意した盤で、組を決まった列に落とすだけで 5 連鎖以上、showcase: true）

- [ ] **Step 1: Write the failing tests**

```js
for (const [i, st] of STORY_TUTORIAL.tsunagu.entries()) test(`物語の課題 ${i + 1} ${st.id}: 始めは未達、demo のとおりに動かすと達成`, () => { /* demo を mouse の入力に直して流す */ });
test('bigchain: demo の 1 手で 5 連鎖以上、相手の盤におじゃま 18 以上、試合は終わらない', () => {
  const m = createShowcase({ cfg: CFG, kind: 'tsunagu', seed: 1, setup: STORY_TUTORIAL.tsunagu[2].setup });
  const ev = runDemo(m, STORY_TUTORIAL.tsunagu[2].demo, 600);
  assert.ok(ev.some(e => e.type === 'pop' && e.chain >= 5));
  assert.ok(countGarbage(m.players[1].board) >= 18);
  assert.equal(m.result, null);
});
```
- [ ] **Step 2: Run** — `bash -c "cd /e/wt/tsunarabe-pg && node --test _dev/tsunagu-naraberu/showcase.test.mjs _dev/tsunagu-naraberu/tutorial.test.mjs"` → FAIL
- [ ] **Step 3: Implement** showcase.js と STORY_TUTORIAL。bigchain の盤は、決まった列に組を落とすと 5 段の階段が順に崩れる形で組む（テストが形を確かめる）。課題の盤は勝手にせり上がらず、つなぐ派は自然落下を遅く（tutorialCfg と同じ考え）。
- [ ] **Step 4: Run** — 2 ファイルと全テスト PASS
- [ ] **Step 5: Commit** — `feat(tsunagu-naraberu): 見せるだけの相手の盤と、遊びながら覚える課題`

### Task 8: 会話の画面・手本の手・物語の流れ（app.js）

**Files:**
- Create: `assets/tsunagu-naraberu/storyui.js`、`assets/tsunagu-naraberu/hand.js`
- Modify: `tsunagu-naraberu.html`（`<section class="overlay" id="story">`: 左右の立ち絵・名札・吹き出し・「とばす」ボタン。`<div id="hand" hidden>`: マウスの矢印・指・キーの SVG。盤の外の 1 行 `#tutLine`。結果の画面に物語用のボタン `#btnStoryNext`・`#btnStoryRetry`・`#btnStorySkip`。メニューの先頭に `data-menu="story"`）、`app.js`、`ui.js`（結果の画面の物語の形）
- Test: `_dev/tsunagu-naraberu/storyui.test.mjs`（DOM なしの部分だけ）

**Interfaces:**
- Consumes: Task 3（pf）、Task 5（mouse・lastDevice）、Task 6（STORY・進み）、Task 7（createShowcase・STORY_TUTORIAL）
- Produces:
  - `storyui.js`: `export function createScene(lines: Line[]): { current(): Line|null, advance(): boolean /* まだ続くなら true */, skip(): void, done: boolean }`、`export function playScene(root: HTMLElement, lines: Line[], { voice?: (line) => void }): Promise<'done'|'skipped'>`（クリック・タップ・Enter・Space で次、「とばす」で終わり。話し手の立ち絵を明るく、他を暗く）
  - `hand.js`: `export function createHand(el: HTMLElement): { play(demo, device: 'mouse'|'key'|'touch', where: (col: number) => {x: number, y: number}): void, stop(): void }`（demo を 2.4 秒で 1 回見せ、3 秒ごとにくり返す。その課題で人が触ったら止め、6 秒触らなければまた出す。位置は毎コマ `where` から出し直す）
  - app.js の新しい関数: `startStory(id?: string)`（id が無ければ進みの current）、`runStage(stage)`（intro → 課題 → preMatch → 試合）、`finishStage(result)`、`storyNext()`。初回（`isFresh(store)`）は読み込みのあと題名画面を出さず `startStory('s1')`。題名とメニューの「ストーリー」に「つづきから（第 N 話）」。s1 の試合は VS の画面を出さず、よーいだけ。試合の labels は [hero の名前, opp の名前]。
  - 結果: 勝ち → `#btnStoryNext`（押したら、s1 を勝ち終えていれば `pf.interstitial('stage_next')`、それから outroWin → 次の話）。負け → コツ 1 行（`t(stage.tipsKey)`）＋`#btnStoryRetry`（s1 を勝ち終えるまでは広告を呼ばない）＋ canSkip なら `#btnStorySkip`。手加減は createMatch の handicap [assistFor, 0] で、かかったら小さく `t('story.assist')`。M1 では s2 のあと `t('story.m1end')` を出してメニューへ。
  - 記録 `pf.ev`: `boot`・`first_input{dev}`・`tut{stage, step, s: 'show'|'done'}`・`stage_start{id, try, assist}`・`stage_end{id, res, sec, try}`・`talk_skip{id}`・`ad{place}`・`play_min{m: 1|2|5|10|15}`。
  - 最初に遊べる画面（s1 の会話 1 行目、または題名画面）が出たら `pf.ready()`。

- [ ] **Step 1: Write the failing test**

```js
test('scene: 行を順に出し、最後で done', () => { const s = createScene(L3); assert.equal(s.current().key, L3[0].key); s.advance(); s.advance(); assert.equal(s.advance(), false); assert.equal(s.done, true); });
test('scene: skip で即 done', () => { const s = createScene(L3); s.skip(); assert.equal(s.done, true); assert.equal(s.current(), null); });
```
- [ ] **Step 2: Run** — `bash -c "cd /e/wt/tsunarabe-pg && node --test _dev/tsunagu-naraberu/storyui.test.mjs"` → FAIL
- [ ] **Step 3: Implement** storyui.js・hand.js・HTML・app.js の流れ。課題の段は createShowcase（bigchain）か createPractice（他）で動かし、`#tutLine` に `t(step.line + '.' + lastDevice)`。できたら 0.8 秒の「できた」の光と音（文字は出さない）で次へ。`starting` と同じ考えで、物語のボタンは押したら次の場面が始まるまで効かない。
- [ ] **Step 4: Run** — storyui.test と全テスト PASS
- [ ] **Step 5: Commit** — `feat(tsunagu-naraberu): 物語の 1 話・2 話の流れ（会話・手本の手・結果）`

### Task 9: 通しの確認（実画面）と依頼主の試遊の入口

**Files:**
- Create: `_dev/tsunagu-naraberu/serve.py`（ThreadingHTTPServer、`Cache-Control: no-store`、既定ポート 8861、作業場所の根を配る。python -m http.server は ES モジュールの同時読み込みを断るので使わない）、`_dev/tsunagu-naraberu/start.cmd`（serve.py を起こし `http://127.0.0.1:8861/tsunagu-naraberu.html` を開く）、`_dev/tsunagu-naraberu/e2e_m1.py`
- Modify: `app.js` の `window.__tn` に `autopilot(on: boolean)`（試合の自分の側を CPU 'ふつう' で動かす。検証用）と `story`（進みの写し）を足す

**Interfaces:**
- Consumes: Task 1〜8 のすべて
- Produces: `python _dev/tsunagu-naraberu/e2e_m1.py <out_dir>` が、各組み合わせの結果を `<out_dir>/report.json` と撮影に出し、最後に `ALL PASS` か失敗の一覧を出す

- [ ] **Step 1: Write the E2E script** — 新しい Chrome の窓（保存なし）で、窓の大きさ 1280x720・390x844（タッチ）・800x800 × `?lang=ja`・`?lang=en` × サイト・`?pgmock=1&pglang=en` を回す。確かめること:
  1. 開いてから最初の組が人の手で動かせる（screen 'play' かつ課題 1）までが 10 秒以内（会話 2 行は自動でクリックして進める）
  2. 課題 1・2 は **本物のマウス操作**（page.mouse の move・click）で達成できる。課題 3 で `players[1]` のおじゃまが 18 以上
  3. 試合は `__tn.autopilot(true)` で勝ち、結果の「つぎへ」を 2 回続けて押しても 2 話の会話が 1 回だけ始まる
  4. 2 話の試合が始まり、自分の盤におじゃまが 6 ある。ここで再読み込み → 題名に「つづきから」、押すと 2 話から
  5. en では `document.body.innerText` に日本語の文字が 0 件
  6. 見えている文字の箱どうしが重ならず、画面の外に出ない（会話・結果・メニュー・課題の 1 行）
  7. 課題の途中で 1280x720→800x800 に変えても、#hand の箱が盤の箱の中
  8. pgmock: `__pgLog` で get が 1 回・game_ready が 1 回（最初の会話が出たあと）・interstitial は s1 を勝つ前に 0 回・s1 の「つぎへ」で 1 回
  9. コンソールの error と pageerror が 0 件（favicon の 404 は除く）
- [ ] **Step 2: Run** — `bash -c "cd /e/wt/tsunarabe-pg && python _dev/tsunagu-naraberu/serve.py & sleep 1; python _dev/tsunagu-naraberu/e2e_m1.py /c/Users/yuich/AppData/Local/Temp/claude/261d9ed31d63a56c/f56f00b0-015b-438e-aeb3-0ba3b67c8ae0/scratchpad/m1e2e"`（30 秒を超えるので run_in_background）→ 直すところが出たら直して回し直す
- [ ] **Step 3: Verify** — 最後に `ALL PASS`、全テスト PASS
- [ ] **Step 4: 撮影を自分の目で見る** — report.json の撮影（各大きさの会話・課題 3 の大連鎖・結果）を開いて、重なり・切れ・英語の不自然さがないこと
- [ ] **Step 5: Commit** — `test(tsunagu-naraberu): M1 の通しの確認と試遊の入口（start.cmd）`
- [ ] **Step 6: 依頼主に渡す** — start.cmd の場所（`E:\wt\tsunarabe-pg\_dev\tsunagu-naraberu\start.cmd`）、日本語・英語・Playgama のまね役の住所、見てほしい点（最初の 10 秒・マウスの操作・大連鎖の「わっ」・会話の調子）を伝え、感想を待つ。M2 の計画は感想のあとで書く
