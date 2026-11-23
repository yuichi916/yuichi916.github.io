import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import JA from '../../assets/tsunagu-naraberu/text-ja.js';
import EN from '../../assets/tsunagu-naraberu/text-en.js';
import { jsLeaks, htmlLeaks, usedKeys, htmlKeys, SCAN_FILES } from './i18n_scan.mjs';

const root = new URL('../../', import.meta.url);
const readHtml = () => readFileSync(new URL('tsunagu-naraberu.html', root), 'utf8');
const readJs = (f) => readFileSync(new URL(`assets/tsunagu-naraberu/${f}`, root), 'utf8');

test('scan: jsLeaks はコメントを無視し文字列を拾う', () => {
  assert.deepEqual(jsLeaks("// 説明\nconst a = 'ok'; /* 注 */ const b = 'だめ';"), ['だめ']);
  assert.deepEqual(jsLeaks('const u = "https://x.jp/"; // あ'), []);
});

test('scan: jsLeaks は正規表現の中の引用符で迷わず、テンプレートも見る', () => {
  assert.deepEqual(jsLeaks("const e = s => s.replace(/[&<>\"]/g, 'x'); const c = 'ね';"), ['ね']);
  assert.deepEqual(jsLeaks('const v = `a${b ? `い` : "x"}c`;'), ['い']);
  assert.deepEqual(jsLeaks('const w = `${n}回`;'), ['回']);
});

test('scan: htmlLeaks は data-i18n の外の日本語と属性を拾う', () => {
  const h = '<html><head><title>題</title></head><body><p data-i18n="a">あ</p><p>い</p><img alt="う"><img alt="え" data-i18n-attr="alt:b"><div data-i18n-html="c"><b>お</b></div><noscript>か</noscript><script>const x = "き";</script></body></html>';
  assert.deepEqual(htmlLeaks(h), ['い', 'alt="う"']);
});

test('scan: usedKeys と htmlKeys', () => {
  assert.deepEqual(usedKeys("t('a.b'); t(\"c\", { n }); toast('x'); x.t('d'); tr('e'); str('f')"), ['a.b', 'c', 'd', 'e']);
  assert.deepEqual(htmlKeys('<p data-i18n="k1"></p><i data-i18n-attr="alt:k2;title:k3"></i><b data-i18n-html="k4"></b>'), ['k1', 'k2', 'k3', 'k4']);
});

test('scan: HTML の日本語は data-i18n の中だけ', () => assert.deepEqual(htmlLeaks(readHtml()), []));

for (const f of SCAN_FILES) test(`scan: ${f} に日本語の文字列がない`, () => assert.deepEqual(jsLeaks(readJs(f)), []));

test('scan: 使っているキーは ja/en 両方にある', () => {
  const keys = [...SCAN_FILES.flatMap((f) => usedKeys(readJs(f))), ...htmlKeys(readHtml())];
  assert.deepEqual(keys.filter((k) => !(k in JA && k in EN)), []);
});
