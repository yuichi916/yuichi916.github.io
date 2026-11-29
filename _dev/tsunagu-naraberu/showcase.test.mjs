import test from 'node:test';
import assert from 'node:assert/strict';
import { CFG } from '../../assets/tsunagu-naraberu/config.js';
import { createShowcase } from '../../assets/tsunagu-naraberu/showcase.js';
import { STORY_TUTORIAL, storyTutorialCfg, applyLock } from '../../assets/tsunagu-naraberu/tutorial.js';
import { GARBAGE } from '../../assets/tsunagu-naraberu/tsunagu.js';

globalThis.addEventListener ??= () => {};
const { createTsunaguMouse } = await import('../../assets/tsunagu-naraberu/input.js');

const NONE = { left: false, right: false, up: false, down: false, a: false, b: false, downHeld: false, bHeld: false };
const countGarbage = (b) => b.grid.flat().filter((v) => v === GARBAGE).length;

// 手本（aim・drop・rotate）をマウスの入力に直して、frames 刻み流す。出来事を全部返す
function runDemo(m, demo, frames) {
  const mouse = createTsunaguMouse();
  for (const d of demo) {
    if (d.act === 'aim') mouse.aim(d.col);
    else if (d.act === 'drop') mouse.drop();
    else if (d.act === 'rotate') mouse.rotate('b');
  }
  const ev = [];
  for (let f = 0; f < frames; f++) ev.push(...m.step([{ ...NONE, ...mouse.next(m.players[0].board) }]));
  return ev;
}
const bigchain = STORY_TUTORIAL.tsunagu.find((s) => s.id === 'bigchain');
const make = () => createShowcase({ cfg: storyTutorialCfg(CFG, bigchain), kind: 'tsunagu', seed: 1, setup: bigchain.setup });

test('showcase: 2 人の形で、相手の盤は動かない', () => {
  const m = make();
  assert.equal(m.players.length, 2); assert.equal(m.showcase, true);
  const before = JSON.stringify(m.players[1].board.grid);
  for (let f = 0; f < 300; f++) m.step([NONE]);
  assert.equal(JSON.stringify(m.players[1].board.grid), before);
  assert.equal(m.players[1].board.piece, null);
  assert.equal(m.result, null);
});

test('bigchain: demo の 1 手で 5 連鎖以上、相手の盤におじゃま 18 以上、試合は終わらない', () => {
  const m = make();
  const ev = runDemo(m, bigchain.demo, 600);
  assert.ok(ev.some((e) => e.type === 'pop' && e.chain >= 5), `最大 ${Math.max(0, ...ev.filter((e) => e.type === 'pop').map((e) => e.chain))} 連鎖`);
  assert.ok(countGarbage(m.players[1].board) >= 18, `おじゃま ${countGarbage(m.players[1].board)}`);
  assert.equal(m.result, null);
  assert.ok(ev.some((e) => e.type === 'garbage' && e.p === 1));
});

test('bigchain: 攻撃から 0.6 秒は相手に降らない（予告として見える）', () => {
  const m = make();
  const mouse = createTsunaguMouse();
  for (const d of bigchain.demo) if (d.act === 'aim') mouse.aim(d.col); else if (d.act === 'drop') mouse.drop();
  let firstAttack = -1, firstLand = -1;
  for (let f = 0; f < 600 && firstLand < 0; f++) {
    for (const e of m.step([{ ...NONE, ...mouse.next(m.players[0].board) }])) {
      if (e.type === 'attack' && firstAttack < 0) firstAttack = f;
      if (e.type === 'garbage' && e.p === 1) firstLand = f;
    }
  }
  assert.ok(firstAttack >= 0 && firstLand >= 0);
  assert.ok(firstLand - firstAttack >= 36, `${firstLand - firstAttack} 刻み`);
});

test('bigchain: 相手の盤は上の 4 段を空けたまま（死なない）', () => {
  const m = make();
  runDemo(m, bigchain.demo, 900);
  const g = m.players[1].board.grid;
  for (let y = 0; y <= 4; y++) assert.ok(g[y].every((v) => v === 0), `y=${y}`);
  assert.equal(m.players[1].board.isDead(), false);
});

test('showcase: 自分の盤が詰まったら作り直す（練習と同じ）', () => {
  const m = make();
  for (let f = 0; f < 4000; f++) m.step([{ ...NONE, up: f % 2 === 0 }]);
  assert.ok(m.resets >= 1);
  assert.equal(m.result, null);
});

// ---- 相手がならべる派の盤（りんの 1 話: すずの盤）----
const { createNaraberu, GARB, TOP } = await import('../../assets/tsunagu-naraberu/naraberu.js');
const nbig = STORY_TUTORIAL.naraberu.find((s) => s.id === 'bigchain');
const makeN = () => createShowcase({ cfg: storyTutorialCfg(CFG, nbig), kind: 'naraberu', oppKind: 'naraberu', seed: 1, setup: nbig.setup });
function runNDemo(m, demo, frames) {
  const ev = [];
  for (const d of demo) {
    if (d.act === 'swap') { m.players[0].board.cursor = { x: d.x, y: TOP + d.row - 1 }; ev.push(...m.step([{ ...NONE, a: true }])); }
    else if (d.act === 'raise') for (let f = 0; f < d.frames; f++) ev.push(...m.step([{ ...NONE, bHeld: true }]));
  }
  for (let f = 0; f < frames; f++) ev.push(...m.step([NONE]));
  return ev;
}
test('showcase naraberu: 相手の盤はせり上がらない・死なない', () => {
  const m = makeN();
  const rc = m.players[1].board.riseCount;
  for (let f = 0; f < 600; f++) m.step([NONE]);
  assert.equal(m.players[1].board.riseCount, rc);
  assert.equal(m.players[1].board.isDead(), false);
  assert.equal(m.result, null);
});
test('naraberu bigchain: 1 回の入れ替えで 3 連鎖以上、相手の盤におじゃま 12 マス以上、相手は死なない', () => {
  const m = makeN();
  const ev = runNDemo(m, nbig.demo, 900);
  assert.ok(ev.some((e) => e.type === 'pop' && e.chain >= 3), `最大 ${Math.max(0, ...ev.filter((e) => e.type === 'pop').map((e) => e.chain))} 連鎖`);
  const junk = m.players[1].board.C.filter((v) => v === GARB).length;
  assert.ok(junk >= 12, `おじゃま ${junk} マス`);
  assert.equal(m.players[1].board.isDead(), false);
  assert.equal(m.result, null);
});

// 2026-11-29 Sandbox のブーストで、ひなたの 1 話の bigchain を 13 回失敗して帰った人・11 回失敗した人がいた（いちばん左へ動かさずに落としていた）。
// 見せ場は狙いの腕を試す場面ではないので、組の列と向きを決めておき、どこを押しても 1 手で大連鎖にする
test('bigchain（つなぐ派）: 組は左はし・向きは決まっていて、どの列を押しても 1 手で 5 連鎖', () => {
  assert.deepEqual(bigchain.lock, { x: 0, rot: 0 });
  for (const col of [0, 2, 5]) {
    const m = make();
    assert.equal(m.players[0].board.piece.x, 0, '組ははじめから左はし');
    const mouse = createTsunaguMouse();
    mouse.aim(col); mouse.rotate('b'); mouse.drop();
    const ev = [];
    for (let f = 0; f < 600; f++) {
      const o = { ...NONE, ...mouse.next(m.players[0].board) };
      applyLock(m.players[0].board, o, bigchain.lock);
      ev.push(...m.step([o]));
    }
    assert.ok(ev.some((e) => e.type === 'pop' && e.chain >= 5), `列 ${col}: 最大 ${Math.max(0, ...ev.filter((e) => e.type === 'pop').map((e) => e.chain))} 連鎖`);
  }
});

test('applyLock: 列と向きを決め、横と回転の入力を消す。落とす入力は残す。決まりがない・組がないときは何もしない', () => {
  const board = { piece: { x: 3, y: 1, rot: 2 } };
  const o = { ...NONE, left: true, right: true, a: true, b: true, up: true };
  applyLock(board, o, { x: 0, rot: 0 });
  assert.deepEqual([board.piece.x, board.piece.rot], [0, 0]);
  assert.deepEqual([o.left, o.right, o.a, o.b, o.up], [false, false, false, false, true]);
  const o2 = { ...NONE, left: true };
  applyLock({ piece: null }, o2, { x: 0, rot: 0 });
  assert.equal(o2.left, true);
  applyLock(board, o2, null);
  assert.equal(o2.left, true);
});
