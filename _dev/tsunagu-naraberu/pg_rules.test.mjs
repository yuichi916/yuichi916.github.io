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
