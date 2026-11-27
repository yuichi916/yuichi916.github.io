import test from 'node:test';
import assert from 'node:assert/strict';
import { chainTier, tierFx, chainSemis, finisherKey, SCALE } from '../../assets/tsunagu-naraberu/tier.js';

// 2026-11-28 依頼主「10 連鎖などの演出もチープ」: 声は 6 連鎖・音程は 7〜9 連鎖・文字は 8 連鎖で頭打ちだった。
// 段階表を 1 つにして、どの演出も 13 連鎖まで伸び続けるようにする（docs/superpowers/specs/2026-11-28-tsunarabe-commercial-feel-design.md 28b-1）

test('つなぐ派の段階: 1／2〜3／4〜6／7〜9／10〜12／13〜', () => {
  const t = n => chainTier('tsunagu', n);
  assert.deepEqual([1, 2, 3, 4, 6, 7, 9, 10, 12, 13, 19].map(t), [1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6]);
});

test('ならべる派の段階: 1／2／3／4〜5／6〜7／8〜', () => {
  const t = n => chainTier('naraberu', n);
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8, 12].map(t), [1, 2, 3, 4, 4, 5, 5, 6, 6]);
});

test('段階が上がるほど、間・揺れ・粒子・文字の大きさが増え続ける（どこでも頭打ちにならない）', () => {
  for (let k = 1; k < 6; k++) {
    const a = tierFx(k), b = tierFx(k + 1);
    for (const key of ['stopMs', 'trauma', 'particles', 'textScale', 'bgSat']) assert.ok(b[key] > a[key] || (k === 1 && key === 'textScale' && b[key] > 0), `${key} T${k}→T${k + 1}`);
  }
  assert.equal(tierFx(1).stopMs, 0);
  assert.equal(tierFx(6).stopMs, 100);
});

test('連鎖の音は音階（ペンタトニック）で 1 段ずつ上がり、13 連鎖で 2 オクターブ上に届く', () => {
  assert.equal(chainSemis(1), 0);
  assert.equal(chainSemis(2), 2);
  assert.equal(chainSemis(11), 24);
  for (let n = 1; n < 16; n++) assert.ok(chainSemis(n + 1) > chainSemis(n), `${n}→${n + 1}`);
  assert.ok(SCALE.every(s => [0, 2, 4, 7, 9].includes(s % 12)), 'ペンタトニックの音だけ');
});

test('決め技の声は 4 段（つなぐ派 2〜3／4〜6／7〜9／10〜）。1 連鎖では出さない', () => {
  const f = n => finisherKey('tsunagu', n);
  assert.deepEqual([1, 2, 3, 4, 6, 7, 9, 10, 15].map(f), [null, 'f1', 'f1', 'f2', 'f2', 'f3', 'f3', 'f4', 'f4']);
  assert.equal(finisherKey('naraberu', 1), null);
  assert.equal(finisherKey('naraberu', 2), 'f1');
  assert.equal(finisherKey('naraberu', 8), 'f4');
});
