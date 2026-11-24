// 物語の手助け（match の helps）: 盤があふれても助かる・開幕の弱めなし・時間で強くなる・消すたびに少し攻撃。指定しなければ今までと同じ
import test from 'node:test';
import assert from 'node:assert/strict';
import { CFG } from '../../assets/tsunagu-naraberu/config.js';
import { createMatch } from '../../assets/tsunagu-naraberu/match.js';
import { createRng } from '../../assets/tsunagu-naraberu/rng.js';
import { GARBAGE } from '../../assets/tsunagu-naraberu/tsunagu.js';
import { TOP, BOTTOM, COLS, GARB, fillFromRows } from '../../assets/tsunagu-naraberu/naraberu.js';

const NONE = { left: false, right: false, up: false, down: false, a: false, b: false, downHeld: false, bHeld: false };
const keys = Object.keys(NONE);
const randInput = rng => { const o = { ...NONE }; for (const k of keys) o[k] = rng.next() < 0.08; return o; };
const make = (kinds, helps, seeds = [3, 4]) => createMatch({ cfg: CFG, kinds, seeds, handicap: [0, 0], ...(helps === undefined ? {} : { helps }) });
function runRandom(m, frames, seed = 9) {
  const r = createRng(seed), ev = [];
  for (let f = 0; f < frames && !m.result; f++) ev.push(...m.step([randInput(r), randInput(r)]));
  return ev;
}

test('手助けを渡さない・null を渡す試合は、1 刻みも変わらない', () => {
  for (const kinds of [['tsunagu', 'naraberu'], ['naraberu', 'tsunagu'], ['tsunagu', 'tsunagu'], ['naraberu', 'naraberu']]) {
    const a = make(kinds, undefined), b = make(kinds, [null, null]);
    const ea = runRandom(a, 5000), eb = runRandom(b, 5000);
    assert.equal(JSON.stringify(ea), JSON.stringify(eb));
    assert.deepEqual(a.result, b.result);
  }
});

// つなぐ派の盤を出口までふさぐ
function choke(m, p = 0) {
  const b = m.players[p].board;
  for (let y = 1; y < 13; y++) for (let x = 0; x < 6; x++) b.grid[y][x] = 1 + ((x + y * 2) % 4);
  b.piece = null; b.phase = 'spawn';
}

test('つなぐ派: 盤があふれたら 1 回だけ、上半分がはじけて助かる（予告も消える）。2 回目は負け', () => {
  const m = make(['tsunagu', 'tsunagu'], [{ rescue: 1 }, null]);
  m.step([NONE, NONE]);
  choke(m);
  m.players[0].pending.D = 5;
  const low = m.players[0].board.grid.slice(7).map(r => r.slice());
  const ev = m.step([NONE, NONE]);
  const r = ev.find(e => e.type === 'rescue');
  assert.ok(r && r.p === 0, '助けの合図');
  assert.equal(r.cells.length, 36, '見えている上の 6 段');
  assert.ok(!ev.some(e => e.type === 'dead' && e.p === 0), '負けの合図は出さない');
  assert.equal(m.result, null);
  const b = m.players[0].board;
  assert.ok(b.grid.slice(0, 7).every(row => row.every(c => c === 0)), '上の段は空');
  assert.deepEqual(b.grid.slice(7), low, '下の段はそのまま');
  assert.equal(m.players[0].pending.D, 0);
  m.step([NONE, NONE]);
  assert.ok(b.piece, '次の組が出る');
  choke(m);
  m.step([NONE, NONE]);
  assert.deepEqual(m.result && m.result.winner, 1, '2 回目は負け');
});

test('手助けは自分の側だけ（相手があふれたら相手の負け）', () => {
  const m = make(['tsunagu', 'tsunagu'], [{ rescue: 1 }, null]);
  m.step([NONE, NONE]);
  choke(m, 1);
  m.step([NONE, NONE]);
  assert.equal(m.result && m.result.winner, 0);
});

test('ならべる派: 天井の猶予が切れたら、上の 6 段がはじけて助かる（おじゃまの帯は残る段だけ残る・少しの間せり上がらない）', () => {
  const m = make(['naraberu', 'naraberu'], [{ rescue: 1 }, null]);
  const b = m.players[0].board;
  // 12 段: 上の 3 段はおじゃまの帯（高さ 8 のうち 5 段は残る側にまたがる形を作る）
  fillFromRows(b, ['GBYGBY', 'YPGBYP', 'GBYGBY', 'YPGBYP']);          // 下 4 段
  b.addBlock(0, TOP + 0, 6, 8);                                         // 上の 8 段（6 段は助けの範囲・2 段は残る）
  b.grace = 1;
  let ev = [];
  for (let k = 0; k < 5 && !ev.some(e => e.type === 'rescue'); k++) ev = m.step([NONE, NONE]);
  const r = ev.find(e => e.type === 'rescue');
  assert.ok(r && r.p === 0);
  assert.equal(m.result, null); assert.equal(b.isDead(), false);
  for (let i = 0; i < (TOP + 6) * COLS; i++) assert.equal(b.C[i], 0, `上の段 ${i}`);
  const left = [...b.blocks.values()];
  assert.equal(left.length, 1); assert.equal(left[0].y, TOP + 6); assert.equal(left[0].h, 2);
  for (let y = TOP + 6; y < TOP + 8; y++) for (let x = 0; x < COLS; x++) assert.equal(b.C[y * COLS + x], GARB);
  assert.equal(b.grace, b.graceMax); assert.ok(b.stop >= 120, `停止 ${b.stop}`);
  const rc = b.riseCount, rise = b.rise;
  for (let k = 0; k < 100; k++) m.step([NONE, NONE]);
  assert.equal(b.riseCount, rc); assert.ok(Math.abs(b.rise - rise) < 1e-9, '助かった直後はせり上がらない');
});

test('開幕の弱めなし（opening: false）は自分だけ。相手は今までどおり弱い', () => {
  const m = make(['tsunagu', 'tsunagu'], [{ opening: false }, null]);
  assert.equal(m.attackMul(0), 1);
  assert.ok(Math.abs(m.attackMul(1) - CFG.openingMul) < 1e-9);
  m.frame = (CFG.feverStartSec + 1) * 60;
  assert.ok(m.attackMul(0) > 1 && m.attackMul(0) === m.attackMul(1), '終盤の加速は両方に');
});

test('攻撃の倍率の表示（shownMul）: 自分に開幕の弱めが無い試合では、弱めの数を見せない', () => {
  const a = make(['tsunagu', 'tsunagu'], [{ opening: false }, null]), b = make(['tsunagu', 'tsunagu'], undefined);
  assert.equal(a.shownMul(), 1); assert.ok(Math.abs(b.shownMul() - CFG.openingMul) < 1e-9);
  a.frame = b.frame = (CFG.feverStartSec + 1) * 60;
  assert.equal(a.shownMul(), b.shownMul()); assert.ok(a.shownMul() > 1);
});

test('時間で強くなる（boost）: その秒を過ぎたら、その倍率', () => {
  const m = make(['tsunagu', 'tsunagu'], [{ opening: false, boost: [[40, 1.5], [70, 2]] }, null]);
  m.frame = 39 * 60; assert.equal(m.attackMul(0), 1);
  m.frame = 41 * 60; assert.equal(m.attackMul(0), 1.5);
  m.frame = 71 * 60; assert.equal(m.attackMul(0), 2);
});

test('消すたびの攻撃（clear）: ならべる派の 3 つ消しでも相手に届く・つなぐ派は 1 つの攻撃にまとまる', () => {
  const m = make(['naraberu', 'naraberu'], [{ opening: false, clear: 7 }, null]);
  const b = m.players[0].board;
  fillFromRows(b, ['RRR...']);
  const ev = [];
  for (let k = 0; k < 3; k++) ev.push(...m.step([NONE, NONE]));
  const atk = ev.filter(e => e.type === 'attack' && e.p === 0);
  assert.equal(atk.length, 1); assert.ok(Math.abs(atk[0].sent - 7) < 1e-9); assert.equal(atk[0].chain, 1);
  assert.ok(Math.abs(m.players[1].pending.D - 7) < 1e-9);

  const t = make(['tsunagu', 'tsunagu'], [{ opening: false, clear: 2 }, null]);
  const plain = make(['tsunagu', 'tsunagu'], [{ opening: false }, null]);
  const got = [t, plain].map(mm => {
    mm.step([NONE, NONE]);
    const bd = mm.players[0].board;
    bd.grid = Array.from({ length: 13 }, () => Array(6).fill(0));
    for (let x = 0; x < 3; x++) bd.grid[12][x] = 1;
    bd.piece = { x: 3, y: 1, rot: 0, a: 1, b: 2 }; bd.phase = 'fall';
    const es = [];
    for (let i = 0; i < 3; i++) es.push(...mm.step([{ ...NONE, up: i === 0 }, NONE]));
    return es.filter(e => e.type === 'attack' && e.p === 0);
  });
  assert.equal(got[0].length, 1); assert.equal(got[1].length, 1);
  assert.ok(Math.abs(got[0][0].D - got[1][0].D - 2) < 1e-9);
});

test('おじゃまが詰まった盤でも、助けのあとに組が置ける', () => {
  const m = make(['tsunagu', 'naraberu'], [{ rescue: 2 }, null]);
  m.step([NONE, NONE]);
  const b = m.players[0].board;
  for (let y = 0; y < 13; y++) for (let x = 0; x < 6; x++) b.grid[y][x] = GARBAGE;
  b.piece = null; b.phase = 'spawn';
  m.step([NONE, NONE]);
  for (let k = 0; k < 5; k++) m.step([NONE, NONE]);
  assert.ok(b.piece); assert.equal(m.result, null);
  assert.equal(m.rescues[0], 1);
  assert.ok(BOTTOM > TOP);
});

// 助けの演出（fx）: 消えたマスの破片が出る・出しすぎない・消えたマスに動きを残さない
test('助けの演出: 破片が出て（600 まで）、消えた段に動きが残らない', async () => {
  const { createFx } = await import('../../assets/tsunagu-naraberu/fx.js');
  for (const kind of ['tsunagu', 'naraberu']) {
    const m = make([kind, 'tsunagu'], [{ rescue: 1 }, null]);
    m.step([NONE, NONE]);
    const b = m.players[0].board, fx = createFx();
    if (kind === 'tsunagu') choke(m);
    else { fillFromRows(b, Array.from({ length: 12 }, (_, k) => (k % 2 ? 'GBYGBY' : 'YPGBYP'))); b.grace = 1; }
    let pre, ev;
    for (let k = 0; k < 4; k++) { pre = fx.snapshot(m); ev = m.step([NONE, NONE]); fx.afterStep(m, ev, pre); if (ev.some(e => e.type === 'rescue')) break; }
    assert.ok(ev.some(e => e.type === 'rescue'), kind);
    assert.ok(fx.parts.length > 60 && fx.parts.length < 600, `${kind} 破片 ${fx.parts.length}`);
    for (const q of fx.parts) assert.ok([q.x, q.y].every(Number.isFinite));
    if (kind === 'tsunagu') for (let y = 0; y < 7; y++) for (let x = 0; x < 6; x++) assert.equal(fx.tsunaguCell(0, x, y), undefined);
    else for (let i = 0; i < (TOP + 6) * COLS; i++) assert.equal(fx.naraberuCell(0, i), undefined);
  }
});
