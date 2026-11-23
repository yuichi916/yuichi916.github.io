import test from 'node:test';
import assert from 'node:assert/strict';
import JA from '../../assets/tsunagu-naraberu/text-ja.js';
import EN from '../../assets/tsunagu-naraberu/text-en.js';
import { LANGS, setLang, getLang, t, pickLang, hasKey, applyDom } from '../../assets/tsunagu-naraberu/i18n.js';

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
