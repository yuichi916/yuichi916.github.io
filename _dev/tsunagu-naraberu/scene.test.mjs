// 会話の場面の進み（scene.js）: 合図の順・立ち絵の席替え・影・背中・世界の回転・とばし
import test from 'node:test';
import assert from 'node:assert/strict';
import { createScenePlayer } from '../../assets/tsunagu-naraberu/scene.js';
import { SCRIPT } from '../../assets/tsunagu-naraberu/story-script.js';

const c = (cue, ...a) => ({ cue, a });
const l = (who, expr = 'normal', key = `k.${who}`, o = {}) => ({ who, expr, key, ...o });

test('せりふの前の合図を順に集めて、せりふと一緒に返す。最後は null', () => {
  const p = createScenePlayer([c('bg', 'akane_roof', 'cut'), c('fx', 'color', '2'), l('hinata', 'attack', 'a'), c('shake'), l('momo', 'happy', 'b'), c('steps', '12', '11')], { hero: 'hinata' });
  let r = p.next();
  assert.deepEqual(r.effects, [{ type: 'bg', id: 'akane_roof', cut: true }, { type: 'fx', kind: 'color', n: 2 }]);
  assert.equal(r.line.key, 'a'); assert.equal(p.state.bg, 'akane_roof'); assert.deepEqual(p.state.fx, { kind: 'color', n: 2 });
  r = p.next(); assert.deepEqual(r.effects, [{ type: 'shake' }]); assert.equal(r.line.key, 'b');
  r = p.next(); assert.deepEqual(r.effects, [{ type: 'steps', from: 12, to: 11 }]); assert.equal(r.line, null);
  assert.equal(p.next(), null); assert.equal(p.done, true);
});

test('立ち絵: 主人公は左。ほかの人は右。3 人目が話すと右が入れ替わる。語りではだれも話していない', () => {
  const p = createScenePlayer([l('hinata'), l('momo', 'happy'), l('akari', 'attack'), l('hinata', 'lose'), { who: '-', expr: 'normal', key: 'n' }], { hero: 'hinata' });
  p.next(); assert.equal(p.state.slots.left.who, 'hinata'); assert.equal(p.state.speaker, 'left'); assert.equal(p.state.slots.right, null);
  p.next(); assert.deepEqual([p.state.slots.right.who, p.state.slots.right.expr, p.state.speaker], ['momo', 'happy', 'right']);
  p.next(); assert.deepEqual([p.state.slots.right.who, p.state.speaker], ['akari', 'right']);
  p.next(); assert.deepEqual([p.state.slots.left.expr, p.state.slots.right.who, p.state.speaker], ['lose', 'akari', 'left']);
  p.next(); assert.equal(p.state.speaker, null); assert.equal(p.state.line.who, '-');
});

test('席を決めて出す・去る・さかさの席・影', () => {
  const p = createScenePlayer([c('in', 'akari', 'left'), c('in', 'shizuku', 'right'), l('akari'), l('shizuku', 'lose'), c('in', 'rin*', 'top'), l('rin', 'ouch', 'x', { shade: true }), c('in', 'rin', 'top'), l('rin', 'lose'), c('out', 'rin'), l('akari')], { hero: 'hinata' });
  p.next(); assert.equal(p.state.slots.left.who, 'akari'); assert.equal(p.state.slots.right.who, 'shizuku');
  p.next(); assert.equal(p.state.speaker, 'right');
  p.next(); assert.deepEqual([p.state.slots.top.who, p.state.slots.top.shade, p.state.slots.top.expr, p.state.speaker], ['rin', true, 'ouch', 'top']);
  p.next(); assert.equal(p.state.slots.top.shade, false); assert.equal(p.state.speaker, 'top');
  p.next(); assert.equal(p.state.slots.top, null); assert.equal(p.state.speaker, 'left');
});

test('背を向ける・振りむく・回想・世界の回転・暗転。場面の終わりに回転と回想は元へ', () => {
  const p = createScenePlayer([c('in', 'akari', 'right'), c('back', 'akari'), l('akari'), c('sepia', 'on'), c('flip', 'on'), c('dark', 'on'), l('hinata'), c('turn', 'akari'), l('akari', 'lose')], { hero: 'hinata' });
  p.next(); assert.equal(p.state.slots.right.back, true);
  p.next(); assert.equal(p.state.sepia, true); assert.equal(p.state.flip, true); assert.equal(p.state.dark, true);
  p.next(); assert.equal(p.state.slots.right.back, false); assert.equal(p.state.slots.right.expr, 'lose');
  assert.equal(p.next(), null);
  assert.deepEqual([p.state.sepia, p.state.flip, p.state.dark], [false, false, false]);
});

test('とばす: 背景・降るもの・段は最後の状態まで進み、せりふは出さない', () => {
  const p = createScenePlayer([l('hinata'), c('bg', 'akane_tower', 'cut'), c('steps', '12', '11'), l('momo'), c('fx', 'none')], { hero: 'hinata' });
  p.next(); p.skip();
  assert.equal(p.done, true); assert.equal(p.state.bg, 'akane_tower'); assert.deepEqual(p.state.fx, { kind: 'none', n: 0 }); assert.equal(p.state.line, null); assert.equal(p.next(), null);
});

test('前の場面の背景を引きつぐ。台本の全場面が、止まらずに最後まで進む', () => {
  const p = createScenePlayer([l('hinata')], { hero: 'hinata', bg: 'awai_clock' }); p.next(); assert.equal(p.state.bg, 'awai_clock');
  for (const [id, s] of Object.entries(SCRIPT)) for (const [part, list] of Object.entries(s)) {
    if (!Array.isArray(list)) continue;
    const q = createScenePlayer(list, { hero: id[0] === 'r' ? 'rin' : 'hinata' });
    let n = 0, r;
    while ((r = q.next())) {
      n++;
      assert.ok(n < 60, `${id}.${part}`);
      if (r.line && r.line.who !== '-') {
        const slot = q.state.slots[q.state.speaker];
        assert.ok(slot && slot.who === r.line.who, `${id}.${part} ${r.line.key} の話し手が席にいる`);
      }
    }
    for (const ef of [q.state]) assert.equal(ef.flip, false, `${id}.${part} の回転が残らない`);
  }
});

// 2026-11-28 C1・C7: 会話の背景で仕掛けを 1 回起こす（!omen）・一枚絵（!cg id / !cg off）
test('!omen は仕掛けの出来事、!cg は一枚絵（off で消える）。とばしても一枚絵は残らない', () => {
  const p = createScenePlayer([c('omen', 'low'), l('hinata', 'surprise', 'a'), c('cg', 'cg_bridge'), l('rin', 'happy', 'b'), c('cg', 'off'), l('hinata', 'normal', 'c')], { hero: 'hinata' });
  let r = p.next();
  assert.deepEqual(r.effects, [{ type: 'omen', key: 'low' }]);
  r = p.next();
  assert.deepEqual(r.effects, [{ type: 'cg', id: 'cg_bridge' }]); assert.equal(p.state.cg, 'cg_bridge');
  r = p.next();
  assert.deepEqual(r.effects, [{ type: 'cg', id: null }]); assert.equal(p.state.cg, null);
  const q = createScenePlayer([c('cg', 'cg_end'), l('hinata', 'happy', 'a')], { hero: 'hinata' });
  q.skip();
  assert.equal(q.state.cg, null);
});
