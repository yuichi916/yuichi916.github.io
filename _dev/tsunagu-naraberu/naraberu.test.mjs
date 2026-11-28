import test from 'node:test';
import assert from 'node:assert/strict';
import { CFG } from '../../assets/tsunagu-naraberu/config.js';
import {
  createNaraberu, fillFromRows, matchesOf, snapshot, simulateSwap, TOP, BOTTOM,
} from '../../assets/tsunagu-naraberu/naraberu.js';

// 消去の時間は「光る＋顔＋1枚ごと」。既存のテストは 3枚=54刻み（光る30＋1枚8）で書いてある
const cfg = { ...CFG, atkMulN: 1, naraberuRiseStartSec: 1000, naraberuRiseEndSec: 1000,
  naraberuClearFlash: 30, naraberuClearFace: 0, naraberuClearPop: 8 };
const NONE = { left: false, right: false, up: false, down: false, a: false, b: false, downHeld: false, bHeld: false };
const inp = o => ({ ...NONE, ...o });
const R = 1, G = 2, Y = 4;
const at = (b, x, y) => b.C[y * 6 + x];

function board(rows, extra = {}, takeGarbage = () => []) {
  const b = createNaraberu({ cfg: { ...cfg, ...extra }, seed: 1, takeGarbage });
  fillFromRows(b, rows);
  return b;
}
function run(b, frames, input = {}) {
  const ev = [];
  for (let i = 0; i < frames; i++) ev.push(...b.step(inp(input)));
  return ev;
}

test('横3で消える', () => {
  const b = board(['RRR...']);
  const ev = run(b, 1);
  assert.equal(ev.find(e => e.type === 'pop').n, 3);
  assert.equal(ev.filter(e => e.type === 'attack').length, 0);
  run(b, 60);
  assert.equal(at(b, 0, BOTTOM), 0);
});

test('縦3で消える', () => {
  const b = board(['G.....', 'G.....', 'G.....']);
  assert.equal(run(b, 1).find(e => e.type === 'pop').n, 3);
});

test('L字5は同時5個で D=4', () => {
  const b = board(['R.....', 'R.....', 'RRR...']);
  const atk = run(b, 1).filter(e => e.type === 'attack');
  assert.equal(atk.length, 1);
  assert.equal(atk[0].D, 4);
});

test('落下で2連鎖、2段目は D=6', () => {
  const b = board(['..G...', 'GGRRR.']);
  const atk = run(b, 150).filter(e => e.type === 'attack');
  assert.equal(atk.length, 1);
  assert.equal(atk[0].chain, 2);
  assert.equal(atk[0].D, 6);
});

test('空きマスと入れ替えると落ちる', () => {
  const b = board(['R.....', 'GB....']);
  b.cursor = { x: 0, y: BOTTOM - 1 };
  run(b, 1, { a: true });
  run(b, 5);
  assert.equal(at(b, 1, BOTTOM - 1), R);
  assert.equal(at(b, 0, BOTTOM - 1), 0);
});

test('消去中のセルとおじゃまは入れ替えできない', () => {
  const b = board(['RRR...']);
  run(b, 1);
  b.cursor = { x: 2, y: BOTTOM };
  run(b, 1, { a: true });
  assert.equal(at(b, 2, BOTTOM), R);
  assert.equal(at(b, 3, BOTTOM), 0);

  const g = board(['......']);
  g.addBlock(0, BOTTOM, 6, 1);
  g.cursor = { x: 0, y: BOTTOM };
  run(g, 1, { a: true });
  assert.equal(at(g, 0, BOTTOM), 9);
});

test('せり上がりで1行上がり、カーソルも上がる', () => {
  const b = board(['GB....'], { naraberuRiseStartSec: 0.5, naraberuRiseEndSec: 0.5 });
  b.cursor = { x: 0, y: 20 };
  run(b, 31);
  assert.equal(b.riseCount, 1);
  assert.equal(at(b, 0, BOTTOM - 1), G);
  assert.equal(b.cursor.y, 19);
});

test('消去中はせり上がりが止まる', () => {
  const b = board(['RRR...', 'GBGBGB'], { naraberuRiseStartSec: 0.2, naraberuRiseEndSec: 0.2 });
  run(b, 40);
  assert.equal(b.riseCount, 0);
});

test('解凍: 6×2ブロックの隣で消すと下の行がパネルに戻り、1行残る', () => {
  const b = board(['......', '......', 'BRRRBY'.replace(/R/g, 'R')]);
  // 下段を Y B ... にして消える色を R のみにする
  fillFromRows(b, ['BRRRGY']);
  b.addBlock(0, BOTTOM - 2, 6, 2);
  run(b, 200);
  assert.equal(b.blocks.size, 1);
  const blk = [...b.blocks.values()][0];
  assert.equal(blk.h, 1);
  let garbageCells = 0;
  for (let i = 0; i < b.C.length; i++) if (b.C[i] === 9) garbageCells++;
  assert.equal(garbageCells, 6);
});

// 3つ並びのない満杯の盤
function fullRows() {
  const rows = [];
  for (let y = TOP; y <= BOTTOM; y++) {
    rows.push([0, 1, 2, 3, 4, 5].map(x => 'RGBYP'[(x + 2 * y) % 5]).join(''));
  }
  return rows;
}

test('最上段に届いたまま猶予が切れると負け', () => {
  const b = board(fullRows(), { naraberuRiseStartSec: 1, naraberuRiseEndSec: 1, topGraceSec: 1 });
  run(b, 59);
  assert.equal(b.isDead(), false);
  run(b, 3);
  assert.equal(b.isDead(), true);
});

test('最上段でカーソルが盤外に出ない', () => {
  const b = board(['GB....']);
  b.cursor = { x: 4, y: TOP };
  run(b, 1, { up: true });
  run(b, 1, { right: true });
  assert.deepEqual(b.cursor, { x: 4, y: TOP });
});

test('初期盤にそろいがない（100シード）', () => {
  for (let s = 1; s <= 100; s++) {
    const b = createNaraberu({ cfg, seed: s, takeGarbage: () => [] });
    assert.equal(matchesOf(b).size, 0, `seed ${s}`);
  }
});

test('takeGarbage のブロックが隠し行に置かれて落ちてくる', () => {
  let once = true;
  const b = board(['GBGBGB'], {}, () => (once ? ((once = false), [{ w: 6, h: 1 }]) : []));
  run(b, 40);
  let n = 0;
  for (let x = 0; x < 6; x++) if (at(b, x, BOTTOM - 1) === 9) n++;
  assert.equal(n, 6);
});

test('simulateSwap: 1手で3つそろう入れ替えを見つける', () => {
  const b = board(['RR.R..']);
  const snap = snapshot(b);
  const r = simulateSwap(snap, 2, BOTTOM, cfg);
  assert.equal(r.cleared, 3);
  const r2 = simulateSwap(snap, 0, BOTTOM, cfg);
  assert.equal(r2.cleared, 0);
});

test('初期盤は1手で2連鎖以上・2手で3連鎖以上にならない（30シード）', () => {
  for (let s = 1; s <= 30; s++) {
    const b = createNaraberu({ cfg, seed: s, takeGarbage: () => [] });
    const snap = snapshot(b);
    for (let y = TOP; y <= BOTTOM; y++) for (let x = 0; x < 5; x++) {
      const r = simulateSwap(snap, x, y, cfg);
      if (!r) continue;
      assert.ok(r.chains <= 1, `seed ${s} 1手 (${x},${y}) ${r.chains}連鎖`);
      const g = r.grid.slice();
      for (let y2 = TOP; y2 <= BOTTOM; y2++) for (let x2 = 0; x2 < 5; x2++) {
        const r2 = simulateSwap(g, x2, y2, cfg);
        if (r2) assert.ok(r2.chains <= 2, `seed ${s} 2手 ${r2.chains}連鎖`);
      }
    }
  }
});

test('レビュー1: 前の連鎖の最後の消去中に始まった無関係な消去から続く連鎖は 2 と数える', () => {
  const b = board(['..G...', 'GGRRR.']);
  const ev = run(b, 100); // 左の2連鎖の2段目がまだ消去中
  assert.equal(ev.filter(e => e.type === 'attack').length, 1);
  const set = (x, y, c) => { const i = y * 6 + x; b.C[i] = c; b.S[i] = 0; b.F[i] = 0; b.T[i] = 0; };
  set(3, BOTTOM, 5); set(4, BOTTOM, 5);
  set(5, BOTTOM, 4); set(5, BOTTOM - 1, 4); set(5, BOTTOM - 2, 4); set(5, BOTTOM - 3, 5);
  const atk = run(b, 200).filter(e => e.type === 'attack');
  assert.equal(atk.length, 1);
  assert.equal(atk[0].chain, 2);
  assert.equal(atk[0].D, 6);
});

test('レビュー2: 最上段が埋まっている間はせり上がり量が増えない', () => {
  const b = board(fullRows(), { naraberuRiseStartSec: 1, naraberuRiseEndSec: 1, topGraceSec: 5 });
  b.rise = 0.5;
  run(b, 120);
  assert.equal(b.rise, 0.5);
});

test('レビュー4: 背の高いおじゃまの着弾と同じ刻みにせり上がっても、ブロックが欠けない', () => {
  let once = true;
  const b = board(['GBGBGB'], { naraberuRiseStartSec: 1000, naraberuRiseEndSec: 1000 }, () => (once ? ((once = false), [{ w: 6, h: 12 }]) : []));
  b.rise = 0.9999;
  run(b, 1, { bHeld: true });
  for (const blk of b.blocks.values()) assert.ok(blk.y >= 0, `block y=${blk.y}`);
  run(b, 60);
  let cells = 0;
  for (let i = 0; i < b.C.length; i++) if (b.C[i] === 9) cells++;
  const area = [...b.blocks.values()].reduce((s, k) => s + k.w * k.h, 0);
  assert.equal(cells, area);
});

test('おじゃまブロックの解凍が始まる刻みに thawStart の合図（位置と大きさ）が出る', () => {
  // R R R がそろって消え、その上に乗った幅4のブロックが解凍を始める
  const b = board(['......', 'RRR...']);
  b.addBlock(0, BOTTOM - 1, 4, 1);
  const ev = b.step(inp({}));
  const st = ev.filter(e => e.type === 'thawStart');
  assert.equal(st.length, 1);
  assert.deepEqual([st[0].x, st[0].y, st[0].w, st[0].h], [0, BOTTOM - 1, 4, 1]);
  const th = run(b, 200).find(e => e.type === 'thaw');
  assert.equal(th.left, 0, '1段のブロックは1回の解凍で消し切る');
});

// ---- おじゃまの着弾（監査で見つかった不具合） ----
test('大きなおじゃまが続けて来ても、前のブロックが画面の上にいる間は次を置かず、1マスも失わない', () => {
  const lists = [[{ w: 6, h: 12 }], [{ w: 6, h: 4 }, { w: 4, h: 1 }]];
  let calls = 0;
  const b = board([], {}, () => (calls < lists.length ? lists[calls++] : []));
  run(b, 600);
  const cells = [...b.blocks.values()].reduce((s, k) => s + k.w * k.h, 0);
  assert.equal(calls, 2);
  assert.equal(cells, 72 + 24 + 4);
});

test('幅の狭いおじゃまは、左右交互に落ちる', () => {
  let calls = 0;
  const b = board([], {}, () => (calls < 4 ? (calls++, [{ w: 4, h: 1 }]) : []));
  const xs = [];
  let known = new Set();
  for (let f = 0; f < 600; f++) {
    b.step(inp({}));
    for (const [id, k] of b.blocks) if (!known.has(id)) { known.add(id); xs.push(k.x); }
  }
  assert.deepEqual(xs, [0, 2, 0, 2]);
});

test('天井に届いていてせり上がれないときは、せり上げを押しても停止時間を消さない', () => {
  const rows = ['R.....', 'G.....', 'B.....', 'Y.....', 'P.....', 'R.....', 'G.....', 'B.....', 'Y.....', 'P.....', 'R.....', 'GBYPRG'];
  const b = board(rows);
  b.stop = 100;
  b.step(inp({ bHeld: true }));
  assert.ok(b.stop >= 99, `停止時間 ${b.stop}`);
});

// ---- アクティブ連鎖（浮遊） ----
test('浮遊: 下が消えたパネルは、すぐには落ちずに少し浮いてから落ちる', () => {
  const b = board(['G.....', 'RRR...'], { naraberuHoverFrames: 12 });
  run(b, 55); // 消去が終わった刻み
  const i = (BOTTOM - 1) * 6;
  assert.equal(b.C[i], G);
  assert.equal(b.S[i], 3);
  run(b, 10);
  assert.equal(b.C[i], G, '浮遊中はまだ落ちない');
  run(b, 6);
  assert.equal(b.C[BOTTOM * 6], G, '浮遊が終わると落ちる');
});

test('アクティブ連鎖: 浮いている連鎖中のパネルの下にパネルを差し込むと、連鎖が続く', () => {
  // 列2: G G R(下段)。下段は R R R G。R がそろって消えると、列2の G G が浮く
  const b = board(['..G...', '..G...', 'RRRG..'], { naraberuHoverFrames: 12 });
  run(b, 57);
  // 浮いている間に、右の G を列2の空いた下段へ差し込む
  b.cursor = { x: 2, y: BOTTOM };
  const ev = run(b, 1, { a: true }).concat(run(b, 5));
  const atk = ev.filter(e => e.type === 'attack');
  assert.equal(atk.length, 1, '差し込んだ G と浮いていた G G が縦にそろう');
  assert.equal(atk[0].chain, 2, '連鎖中のパネルを含むので2連鎖');
  assert.equal(atk[0].D, 6);
});

test('アクティブ連鎖: 差し込まなければ、そろわず連鎖は続かない', () => {
  const b = board(['..G...', '..G...', 'RRRG..'], { naraberuHoverFrames: 12 });
  const atk = run(b, 200).filter(e => e.type === 'attack');
  assert.equal(atk.length, 0);
});

test('浮遊中のパネルは入れ替えできない', () => {
  const b = board(['GB....', 'RRR...'], { naraberuHoverFrames: 12 });
  run(b, 56);
  const i = (BOTTOM - 1) * 6;
  assert.equal(b.S[i], 3);
  b.cursor = { x: 0, y: BOTTOM - 1 };
  run(b, 1, { a: true });
  assert.equal(b.C[i], G);
});

// ---- 天井の猶予と停止時間 ----
test('停止時間: 4つ以上の同時消しのあとは、しばらくせり上がらない', () => {
  const b = board(['R.....', 'R.....', 'RRR...', 'GBYGBY'], {
    naraberuRiseStartSec: 0.5, naraberuRiseEndSec: 0.5, naraberuStopCombo: 60, naraberuStopComboPer: 10,
  });
  run(b, 71); // 5枚の消去（30+5×8=70刻み）が終わる
  const rc = b.riseCount, rise = b.rise;
  run(b, 60);
  assert.equal(b.riseCount, rc, '停止時間中はせり上がらない');
  assert.equal(b.rise, rise);
  run(b, 60);
  assert.ok(b.riseCount > rc || b.rise > rise, '停止時間が明けるとせり上がる');
});

test('天井の猶予: 消去・浮遊・停止時間の間は減らない', () => {
  const rows = fullRows();
  rows[rows.length - 1] = 'RRRR' + rows[rows.length - 1].slice(4);
  const b = board(rows, { topGraceSec: 1, naraberuStopCombo: 60, naraberuStopComboPer: 10, naraberuHoverFrames: 12 });
  const ev = run(b, 170);
  assert.ok(ev.some(e => e.type === 'pop'), '下段の4つが消える');
  assert.equal(b.isDead(), false, '消去54＋浮遊12＋停止60 の間は猶予が減らない');
  run(b, 120);
  assert.equal(b.isDead(), true, '猶予（1秒）が尽きると負け');
});

test('停止時間中でも、せり上げボタンを押せば停止を打ち切ってせり上がる', () => {
  const b = board(['R.....', 'R.....', 'RRR...', 'GBYGBY'], {
    naraberuRiseStartSec: 1000, naraberuRiseEndSec: 1000, naraberuStopCombo: 600, naraberuManualRiseFrames: 6,
  });
  run(b, 71);
  assert.ok(b.stop > 0);
  const rc = b.riseCount;
  run(b, 12, { bHeld: true });
  assert.equal(b.stop, 0, '押したら停止は消える');
  assert.ok(b.riseCount > rc, 'せり上がる');
});


// ---- 消える演出（時間はゲームの中身。演出は render/fx が読む） ----
const slowFx = { naraberuClearFlash: 40, naraberuClearFace: 14, naraberuClearPop: 9 };

test('消去: 光る40＋顔14＋1枚9刻み。3枚なら81刻みで消え終わる', () => {
  const b = board(['RRR...'], slowFx);
  run(b, 81);
  assert.equal(at(b, 0, BOTTOM), R, '81刻み目まではまだ残っている');
  run(b, 1);
  assert.equal(at(b, 0, BOTTOM), 0, '82刻み目に消える');
});

test('消去: 数が多いほど長い（6枚は 40+14+54=108刻み）', () => {
  const b = board(['RRR...', 'GGGRRR'.replace(/R/g, 'B')], slowFx); // 下段 GGG が消える（3枚）
  const b6 = board(['GGGGGG'], slowFx);
  run(b6, 108);
  assert.equal(at(b6, 0, BOTTOM), G);
  run(b6, 1);
  assert.equal(at(b6, 0, BOTTOM), 0);
  assert.ok(b);
});

test('消去: 左上から1枚ずつ、9刻みおきにはじける（popcell）', () => {
  const b = board(['B.....', 'B.....', 'BBB...'], slowFx); // L字5
  const ev = [];
  for (let f = 1; f <= 110; f++) for (const e of b.step(inp({}))) if (e.type === 'popcell') ev.push({ f, ...e });
  assert.equal(ev.length, 5);
  assert.deepEqual(ev.map(e => e.k), [0, 1, 2, 3, 4]);
  for (let k = 1; k < 5; k++) assert.equal(ev[k].f - ev[k - 1].f, 9);
  // 上の行から、同じ行は左から
  const ys = ev.map(e => Math.floor(e.i / 6)), xs = ev.map(e => e.i % 6);
  for (let k = 1; k < 5; k++) assert.ok(ys[k] > ys[k - 1] || (ys[k] === ys[k - 1] && xs[k] > xs[k - 1]));
  assert.equal(ev[0].f, 1 + 40 + 14);
});

test('おじゃま: 端から1マスずつパネルに変わり、見せた色のとおりのパネルになる', () => {
  const b = board(['BRRRGY'], slowFx);
  b.addBlock(0, BOTTOM - 2, 6, 2);
  const reveals = [];
  let thawRow = null;
  for (let f = 0; f < 400 && thawRow === null; f++) {
    for (const e of b.step(inp({}))) {
      if (e.type === 'reveal') reveals.push(e);
      if (e.type === 'thaw') thawRow = e.y;
    }
  }
  assert.equal(reveals.length, 6);
  assert.deepEqual(reveals.map(e => e.k), [0, 1, 2, 3, 4, 5]);
  assert.notEqual(thawRow, null);
  for (const e of reveals) assert.equal(b.C[thawRow * 6 + e.x], e.c, `x=${e.x}`);
});

// ---- 入れ替えの先行入力 ----
test('先行入力: 落下中のセルへの入れ替えは、着地した刻みに成立する', () => {
  const b = board(['......', '......', 'Y.....', 'G.....', 'GB....']);
  // (1,21) に R を置き、下が空なので浮遊→落下して (1,22) に着地する
  b.C[(BOTTOM - 2) * 6 + 1] = R;
  b.cursor = { x: 0, y: BOTTOM - 1 };
  let swapped = false;
  for (let f = 0; f < 30 && !swapped; f++) {
    const i = (BOTTOM - 1) * 6 + 1;
    const falling = b.C[i] === R && b.S[i] === 2;
    const ev = b.step(inp({ a: falling }));
    if (ev.some(e => e.type === 'swap')) swapped = true;
  }
  assert.ok(swapped, '落下中に押した入れ替えが、着地後に成立する');
  assert.equal(at(b, 0, BOTTOM - 1), R);
});

test('先行入力: カーソルを動かしたら、覚えていた入れ替えは捨てる', () => {
  const b = board(['......', '......', 'Y.....', 'G.....', 'GB....']);
  b.C[(BOTTOM - 2) * 6 + 1] = R;
  b.cursor = { x: 0, y: BOTTOM - 1 };
  let pressed = false, swaps = 0;
  for (let f = 0; f < 30; f++) {
    const i = (BOTTOM - 1) * 6 + 1;
    const falling = !pressed && b.C[i] === R && b.S[i] === 2;
    const ev = b.step(inp({ a: falling, up: pressed && b.cursor.y === BOTTOM - 1 }));
    if (falling) pressed = true;
    swaps += ev.filter(e => e.type === 'swap').length;
  }
  assert.ok(pressed);
  assert.equal(swaps, 0, 'カーソルが離れた所の入れ替えは起こさない');
});

test('先行入力: 押したときと違うパネルが来たら、覚えていた入れ替えは捨てる', () => {
  // (1,22) を落ちていく R に押したが、R はさらに下へ落ちて、上から Y が来る
  const b = board(['......', '......', '......', 'G.....', 'G.....']);
  b.C[(BOTTOM - 4) * 6 + 1] = Y; b.C[(BOTTOM - 3) * 6 + 1] = R;
  b.cursor = { x: 0, y: BOTTOM - 1 };
  let pressed = false, swaps = 0;
  for (let f = 0; f < 30; f++) {
    const i = (BOTTOM - 1) * 6 + 1;
    const now = !pressed && b.C[i] === R && b.S[i] === 2;
    const ev = b.step(inp({ a: now }));
    if (now) pressed = true;
    swaps += ev.filter(e => e.type === 'swap').length;
  }
  assert.ok(pressed);
  assert.equal(swaps, 0, 'R は通り過ぎたので、そこに来た別のパネルとは入れ替えない');
  assert.equal(at(b, 0, BOTTOM - 1), G);
});

test('入れ替えの合図は、入れ替えた位置を持つ（演出がカーソルではなくその位置に描くため）', () => {
  const b = board(['GB....']);
  b.cursor = { x: 0, y: BOTTOM };
  const e = b.step(inp({ a: true })).find(e => e.type === 'swap');
  assert.deepEqual([e.x, e.y], [0, BOTTOM]);
});

test('先行入力: 6刻みを過ぎたら成立しない', () => {
  const b = board(['GB....']);
  b.addBlock(0, BOTTOM - 1, 2, 1); // 入れ替えできないおじゃま
  b.cursor = { x: 0, y: BOTTOM - 1 };
  b.step(inp({ a: true }));
  b.blocks.clear(); b.C[(BOTTOM - 1) * 6] = 4; b.Gd[(BOTTOM - 1) * 6] = 0; b.C[(BOTTOM - 1) * 6 + 1] = 0; b.Gd[(BOTTOM - 1) * 6 + 1] = 0;
  const ev = run(b, 10);
  assert.equal(ev.filter(e => e.type === 'swap').length, 0, 'おじゃま（落下・浮遊ではない）で断られた入れ替えは覚えない');
});

test('連鎖で浮いたパネルの受け止めどき: 0.2 秒から 1 段ごとに 1 刻み短く、最短 4 刻み', async () => {
  const { hoverFramesFor } = await import('../../assets/tsunagu-naraberu/naraberu.js');
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(c => hoverFramesFor(c, CFG)), [12, 11, 10, 9, 8, 7, 6, 5, 4, 4, 4]);
});

test('長い連鎖の段では、連鎖で浮いたパネルが早く落ちる（猶予が短い）', () => {
  const fallen = chain => {
    const b = board(['G.....', 'RRR...'], { naraberuHoverFrames: 12 });
    run(b, 54);
    b.chain = chain;            // 5 段目の連鎖の消去が終わったところ、とみなす
    run(b, 1 + 8);    /* 1 段目は 55 刻み目から 12 刻み浮いて 67 刻み目に落ちる。5 段目は 8 刻みなので 63 刻み目までに落ちる */
    return b.C[BOTTOM * 6] === G;
  };
  assert.equal(fallen(1), false, '1 段目は 12 刻み浮く');
  assert.equal(fallen(5), true, '5 段目は 8 刻みで落ちはじめる');
});

test('消えている最中も、せり上げボタンでせり上がる（消えているパネルも一緒に上がる）', () => {
  const b = board(['RRR...', 'GBGBGB']);
  run(b, 1);
  const clearingRow = y => [0, 1, 2].every(x => b.S[y * 6 + x] !== 0);
  assert.ok(clearingRow(BOTTOM - 1), '下から 2 段目が消えている');
  run(b, 12, { bHeld: true });
  assert.ok(b.riseCount >= 1, '消えている最中でもせり上がる');
  assert.ok(clearingRow(BOTTOM - 1 - b.riseCount), '消えているパネルも一緒に上がる');
});

// 2026-11-28 依頼主「右クリックでおしあげが、おしっぱなしなのにとちゅうでとまる」: おじゃまが 1 段解ける約 1.5〜1.8 秒の間、
// 押しっぱなしでも上がらなかった。消えている最中と同じく、解けている最中も手のせり上げは効く（解けている段も一緒に上がる）
test('解けている最中も、せり上げボタンでせり上がる（解けた色は上がった先の段に出る）', () => {
  const b = board(['......', 'RRR...']);
  b.addBlock(0, BOTTOM - 1, 4, 1);
  run(b, 1);
  const blk = [...b.blocks.values()][0];
  assert.ok(blk && blk.thaw > 0, 'おじゃまが解けはじめた');
  run(b, 30, { bHeld: true });
  assert.ok(blk.thaw > 0, 'まだ解けている最中');
  assert.ok(b.riseCount >= 1, `解けている最中でもせり上がる（${b.riseCount} 段）`);
  assert.equal(blk.y, BOTTOM - 1 - b.riseCount, 'おじゃまも一緒に上がる');
  const reveal = blk.reveal.slice(), rc = b.riseCount;
  let th = null;
  for (let f = 0; f < 200 && !th; f++) th = b.step(inp({})).find(e => e.type === 'thaw') || null;
  assert.ok(th, '解け終わる');
  assert.equal(b.riseCount, rc, '離したあと、解けている間は自動では上がらない');
  assert.equal(th.y, BOTTOM - 1 - rc, '解けた段は、上がった先の段');
  for (let x = 0; x < 4; x++) assert.equal(b.C[th.y * 6 + x], reveal[x], `解けた色 x=${x}`);
});

// 手動せり上げで自滅しない（2026-11-24、Sandbox の実データ: 0.8 秒押し続けると天井に着き、約 5 秒で負けていた）
const heightOf = b => { for (let y = 0; y <= BOTTOM; y++) for (let x = 0; x < 6; x++) if (b.C[y * 6 + x]) return BOTTOM - y + 1; return 0; };
const RISE4 = ['GBYGBY', 'YPGBYP', 'GBYGBY', 'YPGBYP'];
// せり上がった段が偶然そろって消えると高さが測れないので、上がってきた段はすぐ、そろわない並びに置きかえる
function raiseRun(b, frames, held) {
  for (let k = 0; k < frames; k++) {
    const rc = b.riseCount;
    b.step(inp({ bHeld: held(k) }));
    if (b.riseCount > rc) RISE4[b.riseCount % 2 ? 0 : 1].split('').forEach((ch, x) => { b.C[BOTTOM * 6 + x] = { G: 2, B: 3, Y: 4, P: 5 }[ch]; });
    const pv = RISE4[b.riseCount % 2 ? 1 : 0].split('').map(ch => ({ G: 2, B: 3, Y: 4, P: 5 }[ch]));
    pv.forEach((c, x) => { b.preview[x] = c; });
  }
}

test('手動せり上げは 1 段 0.2 秒（12 刻み）', () => {
  const b = board(RISE4, { naraberuRaiseGuardRows: 0 });
  raiseRun(b, 37, () => true);
  assert.equal(b.riseCount, 3);
  assert.equal(CFG.naraberuManualRiseFrames, 12);
});

// 2026-11-28 依頼主「右クリック押しっぱなしでせりあがらない」: 上の 2 段の手前で止めていたのを、遅くするだけにした（押している間は上がり続ける）
test('押しっぱなしのせり上げは、上の 2 段の手前から遅くなる（1 段 0.5 秒）が、止まらない', () => {
  const b = board(RISE4);
  let at10 = -1, at11 = -1, at12 = -1;
  for (let k = 0; k < 60 * 6 && at12 < 0; k++) {
    raiseRun(b, 1, () => true);
    const h = heightOf(b);
    if (h >= 10 && at10 < 0) at10 = k;
    if (h >= 11 && at11 < 0) at11 = k;
    if (h >= 12 && at12 < 0) at12 = k;
  }
  assert.ok(at12 > 0, '押し続けると天井まで上がる');
  assert.ok(at11 - at10 >= CFG.naraberuGuardRiseFrames - 1, `上の 2 段は遅い（${at11 - at10} 刻み）`);
  assert.ok(at12 - at11 >= CFG.naraberuGuardRiseFrames - 1, `最後の 1 段も遅い（${at12 - at11} 刻み）`);
  assert.equal(CFG.naraberuGuardRiseFrames, 30);
});

test('低い盤では、押しっぱなしで続けて上がる（押し直しはいらない）', () => {
  const b = board(['GBYGBY']);
  raiseRun(b, 12 * 5 + 1, () => true);
  assert.equal(b.riseCount, 5);
});
