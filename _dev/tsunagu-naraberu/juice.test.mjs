import test from 'node:test';
import assert from 'node:assert/strict';
import { createJuice, KO_SEC } from '../../assets/tsunagu-naraberu/juice.js';
import { tierFx } from '../../assets/tsunagu-naraberu/tier.js';

// 試合の手ざわり（見た目と音のための状態だけ。中身には触らない）。設計 28b-2・4・5・8・11
const match = { players: [{ kind: 'tsunagu' }, { kind: 'naraberu' }] };
const mag = s => Math.hypot(s.x, s.y);
function peak(j, p, t0, t1) {
  let m = 0;
  for (let t = t0; t <= t1; t += 1 / 60) { j.update(t); m = Math.max(m, mag(j.shake(p, t))); }
  return m;
}

test('揺れは盤ごと: 連鎖した盤だけが揺れ、相手の盤は揺れない。1 秒で止まる', () => {
  const j = createJuice();
  j.update(0);
  j.onEvents([{ type: 'pop', p: 0, chain: 7, n: 4 }], match, 0);
  assert.ok(peak(j, 0, 0, 0.2) > 0.5, '連鎖した盤が揺れる');
  assert.equal(peak(j, 1, 0.2, 0.4), 0, '相手の盤は揺れない');
  j.update(1.5);
  assert.equal(mag(j.shake(0, 1.5)), 0, '1 秒あまりで止まる');
});

test('揺れは段階が上がるほど大きい（トラウマ²）', () => {
  const a = createJuice(), b = createJuice();
  a.update(0); b.update(0);
  a.onEvents([{ type: 'pop', p: 0, chain: 2, n: 4 }], match, 0);
  b.onEvents([{ type: 'pop', p: 0, chain: 13, n: 4 }], match, 0);
  assert.ok(peak(b, 0, 0, 0.1) > peak(a, 0, 0, 0.1) * 2);
});

test('落ち着いた表示（calm）では揺らさない', () => {
  const j = createJuice();
  j.setCalm(true);
  j.update(0);
  j.onEvents([{ type: 'pop', p: 0, chain: 13, n: 4 }], match, 0);
  assert.equal(peak(j, 0, 0, 0.3), 0);
});

test('盤の背景: 連鎖の間は段階の色が続き、連鎖が終わったら 0.6 秒で戻る', () => {
  const j = createJuice();
  j.update(0);
  j.onEvents([{ type: 'pop', p: 0, chain: 2, n: 4 }], match, 0);
  j.update(0.5);
  const s2 = j.bg(0, 0.5).sat;
  j.onEvents([{ type: 'pop', p: 0, chain: 8, n: 4 }], match, 0.6);
  j.update(1.2);
  const s8 = j.bg(0, 1.2).sat;
  assert.ok(s8 > s2, `段階が上がると濃い ${s2} → ${s8}`);
  assert.equal(s8, tierFx(4).bgSat);
  j.onEvents([{ type: 'chainEnd', p: 0, chain: 8, sent: 30, offset: 0 }], match, 1.3);
  j.update(2.0);
  assert.equal(j.bg(0, 2.0).sat, 0, '終わって 0.6 秒で戻る');
});

test('間（見た目だけの止め）: 1 発ごとに段階の長さ。1 連鎖は止めない', () => {
  const j = createJuice();
  j.update(0);
  j.onEvents([{ type: 'pop', p: 0, chain: 1, n: 4 }], match, 0);
  assert.equal(j.stop(0, 0.001), 0);
  j.onEvents([{ type: 'pop', p: 0, chain: 13, n: 4 }], match, 1);
  assert.ok(j.stop(0, 1.05) > 0, '止めている');
  assert.equal(j.stop(0, 1.101), 0, '100ms で終わる');
});

test('決め技: 連鎖の終わりで 溜め→爆発→余韻。爆発の合図（声）は 1 回だけ出る', () => {
  const j = createJuice();
  j.update(0);
  j.onEvents([{ type: 'chainEnd', p: 1, chain: 6, sent: 40, offset: 0 }], match, 0);
  const cues = [];
  const phases = new Set();
  for (let t = 0; t < 1.5; t += 1 / 60) {
    cues.push(...j.update(t));
    const f = j.fin(1, t);
    if (f) phases.add(f.phase);
  }
  assert.deepEqual([...phases], ['charge', 'burst', 'after']);
  const fin = cues.filter(c => c.type === 'finisher');
  assert.equal(fin.length, 1);
  assert.equal(fin[0].p, 1);
  assert.equal(fin[0].key, 'f4', 'ならべる派の 6 連鎖は段階 5 → f4');
  assert.equal(j.fin(1, 1.5), null, '余韻のあとは消える');
});

test('決め技: 1 連鎖の終わりでは出さない', () => {
  const j = createJuice();
  j.update(0);
  j.onEvents([{ type: 'chainEnd', p: 0, chain: 1, sent: 2, offset: 0 }], match, 0);
  const cues = [];
  for (let t = 0; t < 1; t += 1 / 60) cues.push(...j.update(t));
  assert.equal(cues.length, 0);
  assert.equal(j.fin(0, 0.2), null);
});

test('決着: 遅く見せる → 崩れる → 終わり（KO_SEC）。とばせる', () => {
  const j = createJuice();
  j.startKo({ winner: 0 }, 10);
  assert.equal(j.ko(10.3).phase, 'slow');
  assert.equal(j.ko(10.3).loser, 1);
  assert.equal(j.ko(11.0).phase, 'collapse');
  assert.equal(j.ko(10 + KO_SEC + 0.01).phase, 'done');
  j.startKo({ winner: 1 }, 20);
  j.skipKo();
  assert.equal(j.ko(20.1).phase, 'done');
});
