// Playgama の要件のうち、ソースを読めば確かめられる決まり（番号は get_game_checklist の番号）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ASSETS = path.join(ROOT, 'assets', 'tsunagu-naraberu');
const read = p => readFileSync(p, 'utf8');
const jsFiles = () => readdirSync(ASSETS).filter(f => f.endsWith('.js')).map(f => path.join(ASSETS, f));
const HTML = path.join(ROOT, 'tsunagu-naraberu.html');

test('ボタンに記号の字を使わない（要件 4.3.2）', () => {
  const html = read(HTML);
  const bad = [];
  for (const m of html.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)) {
    const text = m[1].replace(/<[^>]*>/g, '');
    if (/[？?⏸⟲⟳⤓←→↓↑]/.test(text)) bad.push(m[0].slice(0, 80));
  }
  assert.deepEqual(bad, [], `記号の字のボタン:\n${bad.join('\n')}`);
});

test('data-icon はすべて ICONS にあり、どれも SVG', async () => {
  const { ICONS } = await import('../../assets/tsunagu-naraberu/icons.js');
  const names = [...read(HTML).matchAll(/data-icon="([^"]+)"/g)].map(m => m[1]);
  assert.ok(names.length >= 9, `data-icon が少ない: ${names.length}`);
  for (const n of names) assert.ok(n in ICONS, `ICONS に無い: ${n}`);
  for (const [k, v] of Object.entries(ICONS)) assert.ok(v.startsWith('<svg'), `${k} が SVG でない`);
});

test('Esc キーを使わない（要件 1.5.2）', async () => {
  const hits = [];
  for (const f of [...jsFiles(), HTML]) {
    const src = read(f);
    if (/['"]Escape['"]/.test(src)) hits.push(path.basename(f));
  }
  assert.deepEqual(hits, [], `Escape を使っているファイル: ${hits.join(', ')}`);
  const JA = (await import('../../assets/tsunagu-naraberu/text-ja.js')).default;
  const EN = (await import('../../assets/tsunagu-naraberu/text-en.js')).default;
  const esc = [...Object.entries(JA), ...Object.entries(EN)].filter(([, v]) => /\bEsc\b/.test(v)).map(([k]) => k);
  assert.deepEqual(esc, [], `Esc を案内している文: ${esc.join(', ')}`);
});

test('キーの割り当てに使えるキーは決めた一覧だけ（Esc・P・Backspace・Tab・F キーは割り当てない）', async () => {
  const { bindableKey } = await import('../../assets/tsunagu-naraberu/controls.js');
  for (const c of ['Escape', 'KeyP', 'Backspace', 'Tab', 'F5', 'F11', 'MetaLeft', 'Enter', 'CapsLock', 'ContextMenu']) assert.equal(bindableKey(c), false, c);
  for (const c of ['KeyA', 'KeyZ', 'ArrowLeft', 'ArrowDown', 'Semicolon', 'Quote', 'Space', 'Digit1', 'Numpad4', 'ShiftLeft', 'Comma', 'Slash']) assert.equal(bindableKey(c), true, c);
});
