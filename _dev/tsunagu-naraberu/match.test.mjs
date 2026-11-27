import test from 'node:test';
import assert from 'node:assert/strict';
import { CFG } from '../../assets/tsunagu-naraberu/config.js';
import { createMatch } from '../../assets/tsunagu-naraberu/match.js';
import { createRng } from '../../assets/tsunagu-naraberu/rng.js';
import { createTsunaguAI } from '../../assets/tsunagu-naraberu/ai-tsunagu.js';
import { createNaraberuAI } from '../../assets/tsunagu-naraberu/ai-naraberu.js';
import { GARBAGE } from '../../assets/tsunagu-naraberu/tsunagu.js';
import { GARB } from '../../assets/tsunagu-naraberu/naraberu.js';
import { STORY } from '../../assets/tsunagu-naraberu/story.js';

const NONE = { left: false, right: false, up: false, down: false, a: false, b: false, downHeld: false, bHeld: false };
const keys = Object.keys(NONE);
const randInput = rng => {
  const o = { ...NONE };
  for (const k of keys) o[k] = rng.next() < 0.08;
  return o;
};

function playRandom(seed, kinds, frames) {
  const m = createMatch({ cfg: CFG, kinds, seeds: [seed, seed + 1], handicap: [0, 0] });
  const r = createRng(seed * 7);
  for (let f = 0; f < frames && !m.result; f++) m.step([randInput(r), randInput(r)]);
  return m;
}

test('同じシード＋同じ入力列なら同じ結果', () => {
  for (const kinds of [['tsunagu', 'naraberu'], ['naraberu', 'tsunagu'], ['tsunagu', 'tsunagu']]) {
    const a = playRandom(5, kinds, 6000), b = playRandom(5, kinds, 6000);
    assert.deepEqual(a.result, b.result);
    assert.equal(a.frame, b.frame);
    assert.equal(a.players[0].sent, b.players[0].sent);
  }
});

test('攻撃の合図は、自分の予告を打ち消した量（offset）と相手に送った量（sent）を持つ', () => {
  const m = createMatch({ cfg: CFG, kinds: ['tsunagu', 'naraberu'], seeds: [1, 2], handicap: [0, 0] });
  m.frame = 120 * 60; // 開幕の弱めが終わったあと
  m.players[0].pending.D = 3;
  const b = m.players[0].board;
  b.grid = Array.from({ length: 13 }, () => Array(6).fill(0));
  for (let x = 0; x < 3; x++) b.grid[12][x] = 1;
  b.piece = { x: 3, y: 1, rot: 0, a: 1, b: 2 };
  b.phase = 'fall';
  const ev = [];
  for (let i = 0; i < 3; i++) ev.push(...m.step([{ ...NONE, up: i === 0 }, NONE]));
  const atk = ev.find(e => e.type === 'attack' && e.p === 0);
  assert.ok(atk);
  assert.ok(Math.abs(atk.offset - Math.min(atk.D, 3)) < 1e-9);
  assert.ok(Math.abs(atk.offset + atk.sent - atk.D) < 1e-9);
});

test('攻撃は相殺してから相手の予告に入る', () => {
  const m = createMatch({ cfg: CFG, kinds: ['tsunagu', 'naraberu'], seeds: [1, 2], handicap: [0, 0] });
  m.players[0].pending.D = 2;
  m.applyAttack(0, 5);
  assert.equal(m.players[0].pending.D, 0);
  assert.equal(m.players[1].pending.D, 3);
});

test('ハンデ+1で攻撃1.2倍、-2で0.6倍', () => {
  const m = createMatch({ cfg: CFG, kinds: ['tsunagu', 'naraberu'], seeds: [1, 2], handicap: [1, -2] });
  m.frame = 70 * 60; // ウォームアップと終盤加速の間
  assert.ok(Math.abs(m.attackMul(0) - 1.2) < 1e-9);
  assert.ok(Math.abs(m.attackMul(1) - 0.6) < 1e-9);
});

test('CPUの攻撃補正はハンデと掛け合わせる（省略時は1）', () => {
  const m = createMatch({ cfg: CFG, kinds: ['tsunagu', 'naraberu'], seeds: [1, 2], handicap: [1, 0], cpuAtk: [1, 1.5] });
  m.frame = 120 * 60;
  assert.ok(Math.abs(m.attackMul(0) - m.feverMul() * 1.2) < 1e-9);
  assert.ok(Math.abs(m.attackMul(1) - m.feverMul() * 1.5) < 1e-9);
});

test('CPUの攻撃補正は開幕0から openingSec かけて満額に', () => {
  const cfg = { ...CFG, openingSec: 60, openingMul: 0.1 };
  const m = createMatch({ cfg, kinds: ['tsunagu', 'naraberu'], seeds: [1, 2], handicap: [0, 0], cpuAtk: [1, 1.5] });
  m.frame = 0;
  assert.ok(Math.abs(m.attackMul(1) - m.feverMul()) < 1e-9);
  m.frame = 30 * 60;
  assert.ok(Math.abs(m.attackMul(1) - m.feverMul() * 1.25) < 1e-9);
  m.frame = 60 * 60;
  assert.ok(Math.abs(m.attackMul(1) - 1.5) < 1e-9);
});

test('feverMul: 開幕0秒0.4→15秒0.7→30秒1.0（ウォームアップ）', () => {
  const m = createMatch({ cfg: { ...CFG, openingSec: 30, openingMul: 0.4 }, kinds: ['tsunagu', 'naraberu'], seeds: [1, 2], handicap: [0, 0] });
  const at = s => { m.frame = s * 60; return m.feverMul(); };
  assert.ok(Math.abs(at(0) - 0.4) < 1e-9);
  assert.ok(Math.abs(at(15) - 0.7) < 1e-9);
  assert.equal(at(30), 1);
  assert.equal(at(60), 1);
});

test('feverMul: 89秒1.0、90秒1.1、105秒1.2、上限2.0', () => {
  const m = createMatch({ cfg: CFG, kinds: ['tsunagu', 'naraberu'], seeds: [1, 2], handicap: [0, 0] });
  const at = s => { m.frame = s * 60; return m.feverMul(); };
  assert.equal(at(89), 1);
  assert.ok(Math.abs(at(90) - 1.1) < 1e-9);
  assert.ok(Math.abs(at(105) - 1.2) < 1e-9);
  assert.equal(at(5000), 2);
});

test('両者同時に負けたら引き分け', () => {
  const m = createMatch({ cfg: CFG, kinds: ['tsunagu', 'tsunagu'], seeds: [1, 2], handicap: [0, 0] });
  for (const p of m.players) for (let y = 1; y <= 12; y++) p.board.grid[y][2] = (y % 2) + 1;
  m.step([NONE, NONE]);
  assert.deepEqual(m.result, { winner: -1, frames: 1 });
});

test('片方だけ負けたら相手の勝ち', () => {
  const m = createMatch({ cfg: CFG, kinds: ['tsunagu', 'naraberu'], seeds: [1, 2], handicap: [0, 0] });
  for (let y = 1; y <= 12; y++) m.players[0].board.grid[y][2] = (y % 2) + 1;
  m.step([NONE, NONE]);
  assert.equal(m.result.winner, 1);
});

test('maxFrames で引き分け打ち切り', () => {
  const m = createMatch({ cfg: { ...CFG, maxFrames: 50 }, kinds: ['tsunagu', 'naraberu'], seeds: [1, 2], handicap: [0, 0] });
  for (let i = 0; i < 60 && !m.result; i++) m.step([NONE, NONE]);
  assert.deepEqual(m.result, { winner: -1, frames: 50 });
});

test('着弾: つなぐ派へは個数、ならべる派へはブロックで落ちる', () => {
  const m = createMatch({ cfg: { ...CFG, convT: 1, convN: 1 }, kinds: ['tsunagu', 'naraberu'], seeds: [1, 2], handicap: [0, 0] });
  m.players[1].pending.D = 12; m.players[1].pending.age = 0;
  m.players[0].pending.D = 7;
  const ev = [];
  // つなぐ派は予告が出てから3秒（180刻み）は降らない: 20刻みに置いた組では降らず、200刻みに置いた組のあとで降る
  for (let i = 0; i < 260; i++) {
    const e = m.step([{ ...NONE, up: i === 20 || i === 200 }, NONE]);
    if (i < 180) assert.ok(!e.some(x => x.p === 0 && x.type === 'garbage'), `${i}刻みで降った`);
    ev.push(...e);
  }
  assert.ok(ev.some(e => e.p === 0 && e.type === 'garbage' && e.n === 7));
  assert.ok(ev.some(e => e.p === 1 && e.type === 'garbage' && e.w === 6 && e.h === 2));
});

// ---- 試合の初期盤（setups）: 無いときは今と同じ ----
function playCpu(seed, setups) {
  const kinds = ['tsunagu', 'naraberu'];
  const m = setups === undefined
    ? createMatch({ cfg: CFG, kinds, seeds: [seed, seed + 1] })
    : createMatch({ cfg: CFG, kinds, seeds: [seed, seed + 1], setups });
  const ais = [createTsunaguAI('ふつう', CFG, { seed: seed * 3 }), createNaraberuAI('ふつう', CFG, { seed: seed * 3 + 1 })];
  while (!m.result) m.step(ais.map((ai, p) => ai.next(m.players[p].board, m.players[p].pending.D)));
  return { result: m.result, sent: m.players.map(p => p.sent) };
}
test('match: setups が無いときの結果は今と同じ', () => {
  for (const seed of [3, 11]) assert.deepEqual(playCpu(seed, [null, null]), playCpu(seed));
});
test('match: s2 の setup で人の盤におじゃま 6', () => {
  const m = createMatch({ cfg: CFG, kinds: ['tsunagu', 'naraberu'], seeds: [1, 2], setups: [STORY.hinata[1].setup, null] });
  assert.equal(m.players[0].board.grid.flat().filter(v => v === GARBAGE).length, 6);
  assert.equal(m.players[1].board.C.filter(v => v === GARB).length, 0);
});

// 2026-11-28 28b: 連鎖の終わりの合図（決め技の演出の手がかり。中身には使わない）
test('chainEnd: 連鎖が終わるたびに 1 回、その連鎖の最大の段と送った量・打ち消した量を持って出る', () => {
  for (const kinds of [['tsunagu', 'naraberu'], ['naraberu', 'tsunagu']]) {
    const m = createMatch({ cfg: CFG, kinds, seeds: [11, 12], handicap: [0, 0] });
    const ai = kinds.map(k => (k === 'tsunagu' ? createTsunaguAI('ふつう', CFG, { seed: 3 }) : createNaraberuAI('ふつう', CFG)));
    const run = [null, null];
    let ends = 0, big = 0;
    for (let f = 0; f < 60 * 120 && !m.result; f++) {
      const ev = m.step(m.players.map((pl, p) => ai[p].next(pl.board, pl.pending.D)));
      for (const e of ev) {
        if (e.type === 'pop') { run[e.p] ||= { max: 0, sent: 0, offset: 0 }; run[e.p].max = Math.max(run[e.p].max, e.chain); }
        if (e.type === 'attack' && run[e.p]) { run[e.p].sent += e.sent ?? 0; run[e.p].offset += e.offset ?? 0; }
        if (e.type === 'chainEnd') {
          assert.ok(run[e.p], `${kinds} p${e.p}: 消していないのに終わりの合図`);
          assert.equal(e.chain, run[e.p].max, `${kinds} p${e.p}: 最大の段`);
          assert.ok(Math.abs(e.sent - run[e.p].sent) < 1e-6, `${kinds} p${e.p}: 送った量 ${e.sent} / ${run[e.p].sent}`);
          assert.ok(Math.abs(e.offset - run[e.p].offset) < 1e-6, `${kinds} p${e.p}: 打ち消した量`);
          run[e.p] = null; ends++; if (e.chain >= 2) big++;
        }
      }
    }
    assert.ok(ends >= 5, `${kinds}: 終わりの合図が少ない ${ends}`);
    assert.ok(big >= 1, `${kinds}: 2 連鎖以上の終わりが無い`);
  }
});
