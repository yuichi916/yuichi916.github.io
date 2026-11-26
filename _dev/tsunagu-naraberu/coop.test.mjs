// 共闘（coop.js）: 灰の攻撃・打ち消し・灰の体力・鐘（2 倍）・倒れない仲間・助け・必ず終わる
import test from 'node:test';
import assert from 'node:assert/strict';
import { CFG } from '../../assets/tsunagu-naraberu/config.js';
import { createCoop, COOP } from '../../assets/tsunagu-naraberu/coop.js';
import { createTsunaguAI } from '../../assets/tsunagu-naraberu/ai-tsunagu.js';
import { createNaraberuAI } from '../../assets/tsunagu-naraberu/ai-naraberu.js';

const NONE = { left: false, right: false, up: false, down: false, a: false, b: false, downHeld: false, bHeld: false };
const mk = (o = {}) => createCoop({ cfg: CFG, kinds: ['tsunagu', 'naraberu'], seeds: [3, 4], boss: { hp: 100 }, ...o });
const fire = (m, p, D, chain = 2) => { const b = m.players[p].board, st = b.step; b.step = () => [{ type: 'attack', D, chain }]; const ev = m.step([NONE, NONE]); b.step = st; return ev; };

test('試合と同じ形: 盤が 2 枚・相手の体力つき・倍率は 1 のまま', () => {
  const m = mk();
  assert.equal(m.players.length, 2); assert.equal(m.boss.hp, 100); assert.equal(m.boss.max, 100); assert.equal(m.result, null); assert.equal(m.shownMul(), 1); assert.equal(m.coop, true);
  assert.equal(m.shield, null); assert.deepEqual(m.rescues, [0, 0]);
});

test('攻撃はまず自分の予告を打ち消し、余りが灰に届く。仲間の予告は減らない', () => {
  const m = mk(); m.players[0].pending.D = 4; m.players[1].pending.D = 4;
  const ev = fire(m, 0, 10), a = ev.find(e => e.type === 'attack');
  assert.ok(Math.abs(a.offset - 4) < 1e-9); assert.ok(Math.abs(a.sent - 6) < 1e-9); assert.ok(Math.abs(m.boss.hp - 94) < 1e-9); assert.ok(Math.abs(m.players[1].pending.D - 4) < 1e-9);
  assert.ok(ev.some(e => e.type === 'bossHit' && e.p === 0 && Math.abs(e.D - 6) < 1e-9));
});

test('鐘: 決まった間かくで鳴り、鳴っている間は 2 倍。鳴り始め・鳴り終わりの合図が出る', () => {
  const m = mk(); let on = 0, off = 0, at = -1; m.players.forEach(p => { p.board.step = () => []; });
  for (let i = 0; i < 60 * 40; i++) { for (const e of m.step([NONE, NONE])) if (e.type === 'bell') { if (e.on) { on++; if (at < 0) at = m.frame; } else off++; } if (m.result) break; }
  assert.ok(on >= 2 && off >= 1, `${on} ${off}`); assert.equal(at, COOP.bellEvery * 60);
  const k = mk({ boss: { hp: 100, power: 0 } }); k.frame = COOP.bellEvery * 60 + 30; assert.equal(k.boss.bell, true);
  fire(k, 1, 10); assert.ok(Math.abs(k.boss.hp - 80) < 1e-9); assert.ok(k.boss.bellLeft > 0);
});

test('灰は両方の盤へ送り続け、だんだん多くなる', () => {
  const m = mk(), got = [];
  m.players.forEach(p => { p.board.step = () => []; });
  for (let i = 0; i < 60 * 60; i++) for (const e of m.step([NONE, NONE])) if (e.type === 'bossAttack') got.push(e);
  assert.ok(got.length >= 8); assert.ok(got.some(e => e.p === 0) && got.some(e => e.p === 1));
  const mine = got.filter(e => e.p === 0); assert.ok(mine[mine.length - 1].D > mine[0].D);
});

test('仲間の盤があふれても、はじけて続く。自分の盤があふれたら負け（助けがあれば続く）。体力 0 で勝ち', () => {
  const m = mk(); m.players[1].board.isDead = () => true; let resc = 0; const r = m.players[1].board.rescue; m.players[1].board.rescue = () => { resc++; m.players[1].board.isDead = () => false; return r ? [] : []; };
  m.step([NONE, NONE]); assert.equal(resc, 1); assert.equal(m.result, null);
  const k = mk({ helps: [{ rescue: 1 }, null] }); let dead = true; k.players[0].board.isDead = () => dead; k.players[0].board.rescue = () => { dead = false; return []; };
  const ev = k.step([NONE, NONE]); assert.ok(ev.some(e => e.type === 'rescue' && e.p === 0)); assert.equal(k.result, null); assert.equal(k.rescues[0], 0); assert.equal(k.rescued[0], 1);
  dead = true; k.step([NONE, NONE]); assert.equal(k.result.winner, 1);
  const w = mk({ boss: { hp: 5 } }); fire(w, 0, 10); assert.equal(w.result.winner, 0); assert.equal(w.boss.hp, 0); assert.deepEqual(w.step([NONE, NONE]), []);
});

test('同じ種なら同じ結果。どの組み合わせでも、CPU どうしなら必ず終わる', () => {
  const run = (kinds, seeds) => {
    const m = createCoop({ cfg: CFG, kinds, seeds, boss: { hp: 220 } });
    const ais = kinds.map((k, p) => (k === 'tsunagu' ? createTsunaguAI('ふつう', CFG, { seed: 5 + p }) : createNaraberuAI('ふつう', CFG, { seed: 5 + p })));
    while (!m.result) m.step(m.players.map((pl, p) => ais[p].next(pl.board, pl.pending.D)));
    return [m.result.winner, m.frame, m.boss.hp];
  };
  for (const kinds of [['tsunagu', 'naraberu'], ['naraberu', 'tsunagu']]) {
    const a = run(kinds, [7, 8]); assert.deepEqual(a, run(kinds, [7, 8])); assert.ok(a[1] < CFG.maxFrames, kinds.join());
  }
});
