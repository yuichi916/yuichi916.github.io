// オープニング（約 30 秒）の場面の決まり
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import JA from '../../assets/tsunagu-naraberu/text-ja.js';
import EN from '../../assets/tsunagu-naraberu/text-en.js';
import { OPENING } from '../../assets/tsunagu-naraberu/opening.js';

const ROOT = new URL('../../assets/tsunagu-naraberu/', import.meta.url);

test('オープニング: 全部で 26〜34 秒。色の雨 → 色の潮 → 逆さの町 → 撃ち合う影 → あと十二段の順', () => {
  const sum = OPENING.reduce((a, s) => a + s.ms, 0);
  assert.ok(sum >= 26000 && sum <= 34000, `total ${sum}`);
  assert.deepEqual(OPENING.map(s => s.id), ['rain', 'tide', 'sky', 'duel', 'steps']);
});

test('オープニング: 一言は日英の辞書にあり、1 行に収まる長さ。背景の絵がある', () => {
  for (const s of OPENING) {
    assert.ok(JA[s.line] && EN[s.line], s.line);
    assert.ok(JA[s.line].length <= 20, `${s.line}: ${JA[s.line]}`);
    for (const b of s.bg) assert.ok(existsSync(new URL(`bg/${b}.webp`, ROOT)), b);
  }
});
