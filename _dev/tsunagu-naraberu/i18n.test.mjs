import test from 'node:test';
import assert from 'node:assert/strict';
import JA from '../../assets/tsunagu-naraberu/text-ja.js';
import EN from '../../assets/tsunagu-naraberu/text-en.js';
import { LANGS, setLang, getLang, t, pickLang, hasKey, applyDom, setVariant } from '../../assets/tsunagu-naraberu/i18n.js';

test('i18n: ja と en のキーが同じ', () => assert.deepEqual(Object.keys(JA).sort(), Object.keys(EN).sort()));

test('i18n: en に日本語の文字がない', () => {
  const bad = Object.entries(EN).filter(([, v]) => /[぀-ヿ一-鿿]/.test(v));
  assert.deepEqual(bad, []);
});

test('i18n: 差しこみと予備', () => {
  setLang('en'); assert.equal(t('test.hello', { name: 'Rin' }), 'Hello, Rin');
  setLang('ja'); assert.equal(t('test.hello', { name: 'りん' }), 'こんにちは、りん');
  assert.equal(t('no.such.key'), 'no.such.key');
});

test('i18n: LANGS は en が先・getLang は今の言語・hasKey', () => {
  assert.deepEqual(LANGS, ['en', 'ja']);
  setLang('en'); assert.equal(getLang(), 'en');
  setLang('xx'); assert.equal(getLang(), 'en');
  assert.equal(hasKey('test.hello'), true);
  assert.equal(hasKey('no.such.key'), false);
});

test('applyDom: 文字・HTML・属性を辞書から入れる', () => {
  const el = (dataset) => ({ dataset, textContent: '', innerHTML: '', attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } });
  const a = el({ i18n: 'test.hello' }), h = el({ i18nHtml: 'test.hello' }), at = el({ i18nAttr: 'alt:test.hello; title:test.hello' });
  const root = { querySelectorAll: (s) => ({ '[data-i18n]': [a], '[data-i18n-html]': [h], '[data-i18n-attr]': [at] })[s] };
  setLang('en'); applyDom(root);
  assert.equal(a.textContent, 'Hello, {name}');
  assert.equal(h.innerHTML, 'Hello, {name}');
  assert.deepEqual(at.attrs, { alt: 'Hello, {name}', title: 'Hello, {name}' });
});

// 2026-11-28 Playgama の点検（一筆花火 2 と同じ）: 遊ぶ人がゲームの中で選んだ言葉は保存して次も使う（保存の決まり「言葉を選べるなら、その選択も保存する」）。
// 選んでいない人は場の言葉（3.4.2）。ブラウザの言葉と ?lang は見ない
test('pickLang: Bridge があれば、遊ぶ人が選んだ言葉（保存）→ 場の言葉。ブラウザと ?lang は見ない', () => {
  assert.equal(pickLang({ bridge: 'ja', nav: 'en-US' }), 'ja');
  assert.equal(pickLang({ bridge: 'ru', query: 'ja', nav: 'ja' }), 'en');
  assert.equal(pickLang({ bridge: 'en', saved: 'ja', nav: 'en-US' }), 'ja');
  assert.equal(pickLang({ bridge: 'ja', saved: 'en' }), 'en');
});

test('pickLang: サイトは ?lang → 保存 → ブラウザ → en', () => {
  assert.equal(pickLang({ query: 'en', saved: 'ja', nav: 'ja-JP' }), 'en');
  assert.equal(pickLang({ saved: 'ja', nav: 'en-US' }), 'ja');
  assert.equal(pickLang({ nav: 'ja-JP' }), 'ja');
  assert.equal(pickLang({}), 'en');
});

test('ロゴの絵は言語ごとにあり、ファイルがある（英語は英字のロゴ）', async () => {
  const { existsSync } = await import('node:fs');
  const { fileURLToPath } = await import('node:url');
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const was = getLang();
  setLang('ja'); const ja = t('logo.img');
  setLang('en'); const en = t('logo.img');
  setLang(was);
  assert.notEqual(ja, en);
  assert.ok(en.endsWith('logo_en.webp'), en);
  for (const p of [ja, en]) assert.ok(existsSync(root + p), `無い: ${p}`);
});

const TM = /ぷよぷよ|パネルでポン|セガ|任天堂|Puyo|Panel de Pon|SEGA|Nintendo/i;

test('Playgama の文に商標の名前が無い（要件 4.2.3）', () => {
  const was = getLang();
  setVariant('pg');
  const bad = [];
  for (const l of ['ja', 'en']) {
    setLang(l);
    for (const k of Object.keys(JA)) if (TM.test(t(k))) bad.push(`${l}:${k}`);
  }
  setVariant(null); setLang(was);
  assert.deepEqual(bad, []);
});

test('Playgama の上書きのキーはすべて元の辞書にある', async () => {
  const PG = (await import('../../assets/tsunagu-naraberu/text-pg.js')).default;
  for (const l of Object.keys(PG)) for (const k of Object.keys(PG[l])) assert.ok(k in JA && k in EN, `${l}:${k}`);
});

test('setVariant(null) でサイトの文に戻る（サイトは「ぷよぷよ風」と商標の断りを残す）', () => {
  const was = getLang();
  setLang('ja'); setVariant('pg'); setVariant(null);
  const lead = t('title.lead'), tm = t('help.tm');
  setLang(was);
  assert.match(lead, /ぷよぷよ風/);
  assert.match(tm, /商標/);
});
