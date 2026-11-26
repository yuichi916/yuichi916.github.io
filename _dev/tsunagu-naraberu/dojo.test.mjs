// 稽古場: 全題が、お手本の手どおりに動かすと解け、何もしなければ解けない。星・開く順・記録の読み書き・文
import test from 'node:test';
import assert from 'node:assert/strict';
import JA from '../../assets/tsunagu-naraberu/text-ja.js';
import EN from '../../assets/tsunagu-naraberu/text-en.js';
import { CFG } from '../../assets/tsunagu-naraberu/config.js';
import { storyTutorialCfg } from '../../assets/tsunagu-naraberu/tutorial.js';
import { createPractice } from '../../assets/tsunagu-naraberu/practice.js';
import { createDemoPlay } from '../../assets/tsunagu-naraberu/demoplay.js';
import { DOJO, TIER, starsFor, isOpen, loadMore, saveMore, recordDojo, MORE_KEY } from '../../assets/tsunagu-naraberu/dojo.js';

const NONE = { left: false, right: false, up: false, down: false, a: false, b: false, downHeld: false, bHeld: false };
const make = (kind, st) => createPractice({ cfg: storyTutorialCfg(CFG, st), kind, seed: 3, setup: st.setup, pending: st.pending || 0 });
function run(kind, st, demo, frames) {
  const m = make(kind, st), d = demo ? createDemoPlay(st.demo) : null, ev = [];
  for (let f = 0; f < frames; f++) ev.push(...m.step([{ ...NONE, ...(d ? d.next(m.players[0].board) : {}) }]));
  return st.goal(m.players[0].board, ev);
}

for (const kind of ['tsunagu', 'naraberu']) DOJO[kind].forEach((st, i) => {
  test(`稽古 ${kind} ${i + 1} ${st.id}: お手本どおりなら解け、何もしなければ解けない`, () => {
    assert.equal(run(kind, st, true, 900), true, 'お手本で解ける');
    assert.equal(run(kind, st, false, 500), false, '何もしなければ解けない');
  });
});

test('稽古: 題の数・段・id の重なりなし・文がそろう', () => {
  assert.equal(DOJO.tsunagu.length, TIER.tsunagu.length); assert.equal(DOJO.naraberu.length, TIER.naraberu.length);
  const ids = [...DOJO.tsunagu, ...DOJO.naraberu].map(d => d.id); assert.equal(new Set(ids).size, ids.length);
  for (const d of [...DOJO.tsunagu, ...DOJO.naraberu]) {
    assert.ok(d.title in JA && d.title in EN, d.title);
    for (const dev of ['mouse', 'key', 'touch', 'pad']) assert.ok(`${d.line}.${dev}` in JA && `${d.line}.${dev}` in EN, `${d.id} ${d.line}.${dev}`);
  }
  for (const k of ['dojo.title', 'dojo.slow', 'dojo.normal', 'dojo.lead', 'dojo.locked', 'menu.dojo', 'menu.dojo.sub']) assert.ok(k in JA && k in EN, k);
});

test('星: ゆっくり 1・本番 2・本番を 1 回目で 3。前の題に星があれば次が開く', () => {
  assert.equal(starsFor({ speed: 'slow', misses: 0, auto: false }), 1);
  assert.equal(starsFor({ speed: 'normal', misses: 1, auto: false }), 2); assert.equal(starsFor({ speed: 'normal', misses: 0, auto: true }), 2);
  assert.equal(starsFor({ speed: 'normal', misses: 0, auto: false }), 3);
  assert.equal(isOpen({}, 'tsunagu', 0), true); assert.equal(isOpen({}, 'tsunagu', 1), false); assert.equal(isOpen({ [DOJO.tsunagu[0].id]: 1 }, 'tsunagu', 1), true);
});

test('記録: 星は大きいほうを残し、保存して読み直せる。知らない題・壊れた値は捨てる', () => {
  const m = new Map(), s = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  let r = loadMore(s); assert.deepEqual(r.dojo, {});
  r = recordDojo(r, 't-c2a', 2); r = recordDojo(r, 't-c2a', 1); assert.equal(r.dojo['t-c2a'], 2);
  saveMore(s, r); assert.deepEqual(loadMore(s).dojo, { 't-c2a': 2 });
  m.set(MORE_KEY, JSON.stringify({ v: 1, dojo: { zz: 3, 't-c2b': 9, 'n-c2a': 1 } })); assert.deepEqual(loadMore(s).dojo, { 'n-c2a': 1 });
  m.set(MORE_KEY, '{oops'); assert.deepEqual(loadMore(s).dojo, {});
});
