// 試合の仕掛け（match の rules）: 無いときは今までと同じ・低い空・始めから積む・盾
import test from 'node:test';
import assert from 'node:assert/strict';
import { CFG } from '../../assets/tsunagu-naraberu/config.js';
import { createMatch } from '../../assets/tsunagu-naraberu/match.js';
import { createTsunagu, findGroups, emptyGrid } from '../../assets/tsunagu-naraberu/tsunagu.js';
import { createNaraberu, TOP, BOTTOM, fillFromRows } from '../../assets/tsunagu-naraberu/naraberu.js';
import { createTsunaguAI } from '../../assets/tsunagu-naraberu/ai-tsunagu.js';
import { createNaraberuAI } from '../../assets/tsunagu-naraberu/ai-naraberu.js';

const NONE = { left: false, right: false, up: false, down: false, a: false, b: false, downHeld: false, bHeld: false };
const mk = (kinds, o = {}) => createMatch({ cfg: CFG, kinds, seeds: [5, 9], ...o });
function play(kinds, o, frames = 1500) {
  const m = mk(kinds, o), ais = kinds.map((k, p) => (k === 'tsunagu' ? createTsunaguAI('ふつう', m.cfg, { seed: 3 + p }) : createNaraberuAI('ふつう', m.cfg, { seed: 3 + p })));
  for (let i = 0; i < frames && !m.result; i++) m.step(m.players.map((pl, p) => ais[p].next(pl.board, pl.pending.D)));
  return m;
}
const dump = m => JSON.stringify([m.frame, m.result, m.players.map(p => [p.sent, p.pending.D, p.kind === 'tsunagu' ? p.board.grid : [...p.board.C]])]);

test('rules が無い・空のときは、今までと 1 刻みも変わらない', () => {
  for (const kinds of [['tsunagu', 'naraberu'], ['naraberu', 'tsunagu']]) assert.equal(dump(play(kinds, {})), dump(play(kinds, { rules: {} })));
});

test('低い空（つなぐ）: 出口の下の段がふさがると負け。ふつうの空では負けない', () => {
  for (const [low, dead] of [[0, false], [2, true]]) {
    const b = createTsunagu({ cfg: { ...CFG, lowRows: low }, seed: 1, takeGarbage: () => 0 });
    b.grid = emptyGrid(); for (let y = 3; y <= 12; y++) b.grid[y][2] = (y % 2) + 1;
    b.step(NONE); assert.equal(b.isDead(), dead, `low ${low}`);
  }
});

test('低い空（ならべる）: 下がった天井に届くと、猶予のあと負け。ふつうの空では負けない', () => {
  for (const [low, dead] of [[0, false], [2, true]]) {
    const b = createNaraberu({ cfg: { ...CFG, lowRows: low, naraberuRiseStartSec: 1e6, naraberuRiseEndSec: 1e6 }, seed: 1, takeGarbage: () => [] });
    const rows = []; for (let k = 0; k < 10; k++) rows.push(k % 2 ? 'R.....' : 'G.....');
    fillFromRows(b, rows);
    for (let i = 0; i < CFG.topGraceSec * 60 + 10; i++) b.step(NONE);
    assert.equal(b.isDead(), dead, `low ${low}`);
    assert.equal(b.C[TOP * 6], 0, '本当の天井には届いていない');
  }
});

test('低い空でも、CPU どうしの試合は終わる（詰まない・すぐには終わらない）', () => {
  for (const kinds of [['tsunagu', 'naraberu'], ['naraberu', 'tsunagu'], ['tsunagu', 'tsunagu'], ['naraberu', 'naraberu']]) {
    const m = play(kinds, { rules: { low: 2 }, seeds: [11, 12] }, 36000);
    assert.ok(m.result, kinds.join()); assert.ok(m.frame > 60 * 15, `${kinds.join()} ${m.frame}`);
  }
});

test('始めから積む: つなぐは下 4 段に色、消える並びは無く、出口は空いている。ならべるは 2 段高い', () => {
  const m = mk(['tsunagu', 'naraberu'], { rules: { fill: 4 } });
  const g = m.players[0].board.grid;
  for (let y = 9; y <= 12; y++) for (let x = 0; x < 6; x++) assert.ok(g[y][x] >= 1 && g[y][x] <= CFG.colorsT, `${x},${y}`);
  for (let y = 0; y < 9; y++) assert.ok(g[y].every(v => v === 0));
  assert.equal(findGroups(g).length, 0);
  const n0 = mk(['tsunagu', 'naraberu']).players[1].board, n = m.players[1].board, cnt = b => [...b.C].filter(v => v > 0).length;
  assert.ok(cnt(n) - cnt(n0) >= 6, `${cnt(n)} と ${cnt(n0)}`);
  assert.equal(dump(mk(['tsunagu', 'naraberu'], { rules: { fill: 4 } })), dump(mk(['tsunagu', 'naraberu'], { rules: { fill: 4 } })), '同じ種なら同じ盤');
});

// 盾: 相手（1）が持つ。人（0）の攻撃を手で作って確かめる
function shieldMatch() {
  const m = mk(['naraberu', 'naraberu'], { rules: { shield: { chain: 2, open: 8 } } });
  m.frame = 120 * 60;   // 開幕の弱めのあと
  return m;
}
const attack = (m, chain, D = 10) => { const b = m.players[0].board, step = b.step; b.step = () => [{ type: 'pop', chain, n: 3, cells: [] }, { type: 'attack', D, chain }]; const ev = m.step([NONE, NONE]); b.step = step; return ev.filter(e => e.p === 0 || e.type === 'shieldBreak'); };

test('盾: 2 連鎖より小さい攻撃は届かない（自分の予告は打ち消せる）。2 連鎖で割れて、8 秒のあいだは小さい攻撃も届く', () => {
  const m = shieldMatch(), opp = m.players[1], me = m.players[0];
  assert.equal(m.shield.open, false); assert.equal(m.shield.chain, 2); assert.equal(m.shield.p, 1);
  let ev = attack(m, 1); assert.equal(opp.pending.D, 0); assert.ok(ev.some(e => e.type === 'attack' && e.blocked && e.sent === 0));
  me.pending.D = 4; ev = attack(m, 1); assert.equal(me.pending.D, 0); assert.equal(opp.pending.D, 0); assert.ok(ev.some(e => e.type === 'attack' && e.offset === 4));
  ev = attack(m, 2); assert.ok(ev.some(e => e.type === 'shieldBreak' && e.p === 1)); assert.ok(opp.pending.D > 0); assert.equal(m.shield.open, true);
  const d = opp.pending.D; attack(m, 1); assert.ok(opp.pending.D > d, '開いている間は小さい攻撃も届く');
  m.frame += 8 * 60; const d2 = opp.pending.D; attack(m, 1); assert.equal(opp.pending.D, d2, '閉じたらまた届かない'); assert.equal(m.shield.open, false);
});

test('盾: 相手から人への攻撃には関係ない。手助けの「消すたびに届く」も盾にはね返る', () => {
  const m = mk(['naraberu', 'naraberu'], { rules: { shield: { chain: 2, open: 8 } }, helps: [{ clear: 5 }, null] });
  m.frame = 120 * 60;
  const b = m.players[1].board, st = b.step; b.step = () => [{ type: 'attack', D: 9, chain: 1 }]; m.step([NONE, NONE]); b.step = st;
  assert.ok(m.players[0].pending.D > 0);
  m.players[0].pending.D = 0;
  const c = m.players[0].board, s2 = c.step; c.step = () => [{ type: 'pop', chain: 1, n: 3, cells: [] }]; m.step([NONE, NONE]); c.step = s2;
  assert.equal(m.players[1].pending.D, 0);
  assert.equal(mk(['naraberu', 'naraberu']).shield, null, '盾のない試合');
});
