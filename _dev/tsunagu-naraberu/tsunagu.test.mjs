import test from 'node:test';
import assert from 'node:assert/strict';
import { CFG } from '../../assets/tsunagu-naraberu/config.js';
import {
  createTsunagu, findGroups, resolveAll, applyGravity, landingOf,
} from '../../assets/tsunagu-naraberu/tsunagu.js';

const cfg = { ...CFG, atkMulT: 1 };
const L = { '.': 0, R: 1, G: 2, B: 3, Y: 4, P: 5, O: 6 };
const NONE = { left: false, right: false, up: false, down: false, a: false, b: false, downHeld: false, bHeld: false };
const inp = o => ({ ...NONE, ...o });

// 下詰めで行を並べる（最後の文字列が y=12）
function gridOf(rows) {
  const g = Array.from({ length: 13 }, () => Array(6).fill(0));
  const off = 13 - rows.length;
  rows.forEach((r, i) => [...r].forEach((ch, x) => { g[off + i][x] = L[ch]; }));
  return g;
}
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test('findGroups: 4連結は群、3連結は群でない', () => {
  assert.equal(findGroups(gridOf(['RRRR..'])).length, 1);
  assert.equal(findGroups(gridOf(['RRR...'])).length, 0);
  assert.equal(findGroups(gridOf(['R.....', 'R.....', 'RR....']))[0].cells.length, 4);
});

test('resolveAll: 手組み2連鎖', () => {
  const g = gridOf([
    'G.....',
    'RG....',
    'RG....',
    'RRG...',
  ]);
  const r = resolveAll(g, cfg);
  assert.equal(r.chains, 2);
  near(r.D, 40 / 70 + 320 / 70);
  assert.equal(r.cleared, 8);
});

test('resolveAll: 隣接するおじゃまも消える（消去数には入らない）', () => {
  const g = gridOf(['O.....', 'RRRRO.']);
  const r = resolveAll(g, cfg);
  assert.equal(r.chains, 1);
  assert.equal(r.cleared, 4);
  assert.ok(g.every(row => row.every(v => v === 0)));
});

test('applyGravity: 浮いたつぶが落ちる', () => {
  const g = gridOf(['R.....', '......', '......']);
  applyGravity(g);
  assert.equal(g[12][0], 1);
  assert.equal(g[10][0], 0);
});

function freshBoard(seed = 1, takeGarbage = () => 0) {
  const b = createTsunagu({ cfg, seed, takeGarbage });
  b.step(inp({})); // 最初の組を出す
  return b;
}

test('自動落下: 30刻みで1マス', () => {
  const b = freshBoard();
  const y0 = b.piece.y;
  for (let i = 0; i < 30; i++) b.step(inp({}));
  assert.equal(b.piece.y, y0 + 1);
});

test('壁際で右回転すると親が押し出される', () => {
  const b = freshBoard();
  b.piece.x = 5; b.piece.y = 5; b.piece.rot = 0;
  b.step(inp({ b: true }));
  assert.equal(b.piece.rot, 1);
  assert.equal(b.piece.x, 4);
});

test('幅1の井戸では上下反転', () => {
  const b = freshBoard();
  for (let y = 3; y <= 12; y++) { b.grid[y][1] = (y % 2) + 1; b.grid[y][3] = (y % 2) + 3; }
  b.piece.x = 2; b.piece.y = 5; b.piece.rot = 0;
  b.step(inp({ b: true }));
  assert.equal(b.piece.rot, 2);
  assert.equal(b.piece.x, 2);
});

test('隠し行で移動・回転しても例外が出ない', () => {
  const b = freshBoard();
  b.piece.x = 2; b.piece.y = 1; b.piece.rot = 0;
  for (const o of [{ left: true }, { a: true }, { a: true }, { right: true }, { b: true }, { b: true }, { a: true }]) {
    b.step(inp(o));
    assert.ok(b.piece.y >= 0);
  }
});

test('すぐ落とす→消える→攻撃イベント', () => {
  const b = freshBoard();
  b.grid = gridOf(['RRR...']);
  b.piece = { x: 3, y: 1, rot: 0, a: 1, b: 2 };
  const ev = [];
  for (let i = 0; i < 80; i++) ev.push(...b.step(inp({ up: i === 0 })));
  const atk = ev.filter(e => e.type === 'attack');
  assert.equal(atk.length, 1);
  near(atk[0].D, 40 / 70);
  assert.equal(atk[0].chain, 1);
});

test('消える群の隣のおじゃまは、消える演出のあいだ印が付き、pop の合図にも入る', () => {
  const b = freshBoard();
  b.grid = gridOf(['O.....', 'RRR...', 'OOOO..']);
  b.piece = { x: 3, y: 1, rot: 0, a: 1, b: 2 };
  const ev = b.step(inp({ up: true }));
  const pop = ev.find(e => e.type === 'pop');
  assert.ok(pop);
  const key = c => c.join(',');
  // 置いた R は (3,11) に落ちて R が4つ並ぶ。隣のおじゃま: (0,10) と 下の段 (0..3,12) の5つ
  assert.deepEqual(b.poppingGarbage.map(key).sort(), pop.garbage.map(key).sort());
  assert.equal(pop.garbage.length, 5);
  assert.equal(pop.bonus, 1, '1連鎖・4個・1色のボーナスは1');
  for (const [x, y] of pop.garbage) assert.equal(b.grid[y][x], 6);
  for (let i = 0; i < 40 && b.phase === 'pop'; i++) b.step(inp({}));
  assert.equal(b.poppingGarbage, null, '消えたら印は外れる');
  for (const [x, y] of pop.garbage) assert.notEqual(b.grid[y][x], 6);
});

test('おじゃまが消える刻みに garbageClear の合図（セルつき）が出る', () => {
  const b = freshBoard();
  b.grid = gridOf(['O.....', 'RRR...', 'OOOO..']);
  b.piece = { x: 3, y: 1, rot: 0, a: 1, b: 2 };
  const ev = [];
  for (let i = 0; i < 40; i++) ev.push(...b.step(inp({ up: i === 0 })));
  const gc = ev.filter(e => e.type === 'garbageClear');
  assert.equal(gc.length, 1);
  assert.equal(gc[0].cells.length, 5);
});

test('連鎖のあと takeGarbage の個数が落ちる', () => {
  let asked = 0;
  const b = freshBoard(3, () => (asked++ === 0 ? 8 : 0));
  b.grid = gridOf([]);
  b.piece = { x: 0, y: 1, rot: 0, a: 1, b: 2 };
  b.step(inp({ up: true }));
  for (let i = 0; i < 5; i++) b.step(inp({}));
  const g = b.grid.flat().filter(v => v === 6).length;
  assert.equal(g, 8);
});

test('出現位置(2,1)がふさがると負け', () => {
  const b = createTsunagu({ cfg, seed: 1, takeGarbage: () => 0 });
  for (let y = 1; y <= 12; y++) b.grid[y][2] = (y % 2) + 1;
  b.step(inp({}));
  assert.equal(b.isDead(), true);
});

test('床で回し続けても、組はいつまでも着地を引き延ばせない（床で持ち上がるのは1組8回まで）', () => {
  const b = freshBoard();
  while (b.piece.y < 12) b.step(inp({ downHeld: true })); // 床まで落とす
  let locked = false;
  for (let i = 0; i < 1200 && !locked; i++) {
    // 次に1段落ちる直前の4刻みに右回転を押す（床で持ち上がって着地が延びる）
    const ev = b.step(inp({ b: b.fallTimer >= 25 && b.fallTimer <= 28 }));
    locked = ev.some(e => e.type === 'lock');
  }
  assert.ok(locked, '20秒回し続けても着地しない');
});

test('アクティブ連鎖: 連鎖の最中は次の組がもう出ているので、押した回転はその組にかかる', () => {
  const b = freshBoard();
  b.grid = gridOf(['G.....', 'RG....', 'RG....', 'RRG...']);
  b.piece = { x: 5, y: 1, rot: 0, a: 3, b: 4 };
  b.step(inp({ up: true }));        // 置く → 2連鎖が始まり、次の組が出る
  assert.equal(b.phase, 'pop');
  b.step(inp({ b: true }));         // 連鎖の最中に右回転
  assert.equal(b.piece.rot, 1);
});

test('先行入力（IRS）: おじゃまの着地中（組が出ていない間）に押した回転は、次の組が出た瞬間にかかる', () => {
  let given = false;
  const b = freshBoard(1, () => (given ? 0 : ((given = true), 6)));
  b.grid = gridOf(['......']);
  b.piece = { x: 0, y: 1, rot: 0, a: 1, b: 2 };
  b.step(inp({ up: true }));        // 置いて何も消えない → おじゃまが降る
  assert.equal(b.phase, 'garbage');
  assert.equal(b.piece, null);
  b.step(inp({ b: true }));
  for (let i = 0; i < 60 && !b.piece; i++) b.step(inp({}));
  assert.ok(b.piece);
  assert.equal(b.piece.rot, 1);
});

test('おじゃまの合図の個数は、実際に置けた数（列が埋まっていたら少ない）', () => {
  let asked = 0;
  const b = freshBoard(3, () => (asked++ === 0 ? 30 : 0));
  // 列0〜4 は上まで埋まり、列5だけ空いている
  b.grid = gridOf(Array.from({ length: 12 }, (_, y) => (y % 2 ? 'BYRGB.' : 'RGBYR.')));
  b.piece = { x: 5, y: 1, rot: 0, a: 1, b: 2 };
  const ev = [];
  for (let i = 0; i < 10; i++) ev.push(...b.step(inp({ up: i === 0 })));
  const g = ev.find(e => e.type === 'garbage');
  const placed = b.grid.flat().filter(v => v === 6).length;
  assert.ok(g, 'おじゃまの合図がない');
  assert.equal(g.n, placed);
});

test('同じシードなら同じ組の列', () => {
  const seq = seed => {
    const b = createTsunagu({ cfg, seed, takeGarbage: () => 0 });
    const out = [];
    for (let i = 0; i < 400 && !b.isDead(); i++) {
      b.step(inp({ up: true }));
      if (b.piece) out.push(`${b.piece.a}${b.piece.b}`);
    }
    return out.join(',');
  };
  assert.equal(seq(7), seq(7));
  assert.notEqual(seq(7), seq(8));
});

test('先行入力（IRS）: 消去中に押した右回転は、次の組が出た瞬間にかかる', () => {
  const b = freshBoard();
  b.grid = gridOf(['RRR...']);
  b.piece = { x: 3, y: 1, rot: 0, a: 1, b: 2 };
  b.step(inp({ up: true }));       // 置く → R4つで消去が始まる
  assert.equal(b.phase, 'pop');
  b.step(inp({ b: true }));        // 消去中に右回転
  let spawned = false;
  for (let i = 0; i < 120 && !spawned; i++) { b.step(inp({})); spawned = b.phase === 'fall'; }
  assert.ok(spawned);
  assert.equal(b.piece.rot, 1);
});

test('先行入力（IRS）: 押さなければ回らない', () => {
  const b = freshBoard();
  b.grid = gridOf(['RRR...']);
  b.piece = { x: 3, y: 1, rot: 0, a: 1, b: 2 };
  b.step(inp({ up: true }));
  for (let i = 0; i < 120 && b.phase !== 'fall'; i++) b.step(inp({}));
  assert.equal(b.piece.rot, 0);
});

// ---- 落ちる場所（landingOf）: すぐ落としたとき、組が割れたあとの 2 つのつぶの場所 ----
const diffCells = (g0, g1) => {
  const out = [];
  for (let y = 0; y < 13; y++) for (let x = 0; x < 6; x++) if (g0[y][x] !== g1[y][x]) out.push({ x, y, c: g1[y][x] });
  return out;
};
const sortCells = cs => cs.slice().sort((p, q) => p.y - q.y || p.x - q.x);
for (const [name, rows, piece] of [
  ['縦のまま', ['G.....', 'B.....'], { x: 0, y: 1, rot: 0, a: 1, b: 4 }],
  ['横向きで段差に割れる', ['..G...', '..B...', '.BY...'], { x: 1, y: 1, rot: 1, a: 1, b: 5 }],
  ['下向き', ['......'], { x: 4, y: 1, rot: 2, a: 3, b: 4 }],
]) {
  test(`landingOf: すぐ落としたときと同じ場所（${name}）`, () => {
    const b = freshBoard();
    b.grid = gridOf(rows);
    b.piece = { ...piece };
    const before = b.grid.map(r => r.slice());
    const land = landingOf(b.grid, b.piece);
    assert.deepEqual(b.grid, before, '盤は変えない');
    b.step(inp({ up: true }));
    assert.deepEqual(sortCells(land.cells), sortCells(diffCells(before, b.grid)));
  });
}
test('landingOf: 置けない組は null', () => {
  const g = gridOf(['......']);
  for (let y = 0; y < 13; y++) g[y][2] = 2;
  assert.equal(landingOf(g, { x: 2, y: 1, rot: 0, a: 1, b: 1 }), null);
});

test('アクティブ連鎖の猶予: 0.8 秒から 1 段ごとに 0.1 秒短く、最短 0.2 秒（刻み）', async () => {
  const { lingerFrames } = await import('../../assets/tsunagu-naraberu/tsunagu.js');
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8, 9].map(c => lingerFrames(c, CFG)), [48, 42, 36, 30, 24, 18, 12, 12, 12]);
});

// ---- アクティブ連鎖（2026-11-24）: 連鎖の最中も組を操作でき、置いた組でそろえば連鎖の続き ----
function chainBoard(rows, next, takeGarbage = () => 0) {
  const b = freshBoard(1, takeGarbage);
  b.grid = gridOf(rows);
  b.next = next.map(([a, c]) => ({ a, b: c }));
  b.piece = { x: 3, y: 1, rot: 0, a: 1, b: 2 };   // 親 R が下、子 G が上
  return b;
}
const runT = (b, n, o = {}) => { const ev = []; for (let i = 0; i < n; i++) ev.push(...b.step(inp(o))); return ev; };
const untilCalm = b => { const ev = []; for (let i = 0; i < 60 && b.phase === 'pop'; i++) ev.push(...b.step(inp({}))); return ev; };
// 組を x 列へ動かして、すぐ落とす（回さない）
function dropAt(b, x) {
  const ev = [];
  for (let i = 0; i < 6 && b.piece && b.piece.x !== x; i++) ev.push(...b.step(inp(b.piece.x < x ? { right: true } : { left: true })));
  ev.push(...b.step(inp({ up: true })));
  return ev;
}
const pops = ev => ev.filter(e => e.type === 'pop').map(e => e.chain);
// 下の段 R R R . G G、組 R/G を 4 列目に落とすと R が 4 つ消える。次の組は G/G
const ROWS_AC = ['RRR.GG'];
const NEXT_AC = [[2, 2], [3, 4], [3, 4]];

test('アクティブ連鎖: 置いて消えると、その刻みで次の組が出て動かせる', () => {
  const b = chainBoard(ROWS_AC, NEXT_AC);
  const ev = b.step(inp({ up: true }));
  assert.deepEqual(pops(ev), [1]);
  assert.equal(b.phase, 'pop');
  assert.ok(b.piece, '連鎖の最中にもう次の組が出ている');
  assert.deepEqual([b.piece.a, b.piece.b], [2, 2]);
  const x0 = b.piece.x;
  b.step(inp({ right: true }));
  assert.equal(b.piece.x, x0 + 1, '連鎖の最中も動かせる');
});

test('アクティブ連鎖: 連鎖の最中に置いた組でそろえば、連鎖の続き（2 連鎖）', () => {
  const b = chainBoard(ROWS_AC, NEXT_AC);
  const ev = [...b.step(inp({ up: true }))];
  ev.push(...dropAt(b, 4));      // まだ消えている最中に G/G を 5 列目へ
  ev.push(...runT(b, 90));
  assert.deepEqual(pops(ev).slice(0, 2), [1, 2]);
});

// 2026-11-28 依頼主「つなぐは連打で適当にアクティブ連鎖ができてしまうので、落とす量などに多少の制限をかけたい」:
// 置いた瞬間に次の組が出ていたので、0.5 秒の間に何組でも落とせた（連鎖の間だけ連打すると 1 つの連鎖に 15 組、5 連鎖以上が 2.7%→8.5%）
test('アクティブ連鎖: 連鎖の最中に置けるのは、消える 1 段につき 1 組まで（連打で何組も入らない）', () => {
  const b = chainBoard(ROWS_AC, NEXT_AC);
  b.step(inp({ up: true }));        // R が 4 つそろって消えはじめる。次の組 G/G が出る
  assert.equal(b.phase, 'pop');
  let locks = 0, emptyAfterDrop = true, next = null;
  for (let i = 0; i < 60 && b.phase === 'pop'; i++) {   // 1 段目が消え終わるまで（次の段が始まったら、そこでやめる）
    const ev = b.step(inp({ up: true }));
    next = ev.find(e => e.type === 'pop') || null;
    if (next) break;
    locks += ev.filter(e => e.type === 'lock').length;
    if (locks >= 1 && b.phase === 'pop' && b.piece) emptyAfterDrop = false;
  }
  assert.equal(locks, 1, '消えている 0.5 秒に置けたのは 1 組');
  assert.ok(emptyAfterDrop, '置いたら、その段が消え終わるまで次の組は出ない');
  assert.ok(b.piece, '消え終わったら次の組が出る');
  if (next) assert.equal(next.chain, 2, '置いた 1 組でそろえば、連鎖は続く');
});

test('アクティブ連鎖: 最後の段のあと、猶予のうちに置いてそろえば続き', () => {
  const b = chainBoard(ROWS_AC, NEXT_AC);
  const ev = [...b.step(inp({ up: true })), ...untilCalm(b)];
  assert.notEqual(b.phase, 'pop');
  ev.push(...dropAt(b, 4));      // 落ち着いてすぐ（猶予 48 刻みのうち）
  ev.push(...runT(b, 60));
  assert.deepEqual(pops(ev).slice(0, 2), [1, 2]);
});

test('アクティブ連鎖: 猶予を過ぎてからそろえると 1 連鎖から', () => {
  const b = chainBoard(ROWS_AC, NEXT_AC);
  const ev = [...b.step(inp({ up: true })), ...untilCalm(b)];
  ev.push(...runT(b, 60));       // 猶予（1 連鎖のあとは 48 刻み）を過ぎる
  assert.equal(b.chain, 0, '猶予が過ぎたら連鎖は終わり');
  ev.push(...dropAt(b, 4));
  ev.push(...runT(b, 60));
  assert.deepEqual(pops(ev).slice(0, 2), [1, 1]);
});

test('アクティブ連鎖: おじゃまは連鎖の最中は降らず、連鎖が終わったとき（組が空中でも）降る', () => {
  let given = false;
  const b = chainBoard(ROWS_AC, NEXT_AC, () => (given ? 0 : ((given = true), 6)));
  const first = b.step(inp({ up: true }));
  const during = [];
  for (let i = 0; i < 60 && b.phase === 'pop'; i++) {
    const ev = b.step(inp({}));
    if (b.phase === 'pop') during.push(...ev); else { during.length = 0; during.push(...ev); break; }
  }
  assert.equal(first.filter(e => e.type === 'garbage').length, 0, '連鎖の最中は降らない');
  assert.equal(during.filter(e => e.type === 'garbage').length, 1, '連鎖が終わった刻みに降る');
  assert.ok(b.piece, '組は空中のまま');
});

test('組を置いて何も消えなかったときは、おじゃまが降る（今と同じ）', () => {
  let given = false;
  const b = chainBoard(['......'], NEXT_AC, () => (given ? 0 : ((given = true), 6)));
  const ev = b.step(inp({ up: true }));
  assert.equal(ev.filter(e => e.type === 'garbage').length, 1);
  assert.equal(b.phase, 'garbage');
});

test('アクティブ連鎖: 連鎖の最中は出口がふさがっていても負けにせず、消えたら次の組を出す', () => {
  // 3 列目: 上 4 マスが R（そろっている）、その下は色ちがいで埋まっている
  const rows = [];
  const fill = [2, 3, 4, 5, 2, 3, 4, 5];
  for (let y = 1; y <= 12; y++) rows.push('..' + (y <= 4 ? 'R' : '.') + '...');
  const b = chainBoard(['......'], NEXT_AC);
  b.grid = gridOf(rows);
  for (let y = 5; y <= 12; y++) b.grid[y][2] = fill[y - 5];
  b.piece = { x: 0, y: 1, rot: 0, a: 3, b: 4 };
  b.step(inp({ up: true }));
  assert.equal(b.phase, 'pop');
  assert.equal(b.isDead(), false, '出口のつぶは消えている最中なので負けにしない');
  runT(b, 40);
  assert.equal(b.isDead(), false);
  assert.ok(b.piece, '消えたあと次の組が出る');
});

test('アクティブ連鎖: 同じ種・同じ入力なら同じ結果', () => {
  const play = () => {
    const b = createTsunagu({ cfg, seed: 7, takeGarbage: () => 0 });
    let s = 12345;
    const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
    for (let i = 0; i < 3000 && !b.isDead(); i++) {
      const r = rnd();
      b.step(inp(r < 0.08 ? { left: true } : r < 0.16 ? { right: true } : r < 0.2 ? { b: true } : r < 0.26 ? { up: true } : {}));
    }
    return JSON.stringify([b.grid, b.frame, b.chain]);
  };
  assert.equal(play(), play());
});

// 連鎖が終わっておじゃまが降り、空中の組と重なったとき（2026-11-24 レビュー）
const fitsOn = (g, p) => [[p.x, p.y], [p.x + [0, 1, 0, -1][p.rot], p.y + [-1, 0, 1, 0][p.rot]]]
  .every(([x, y]) => x >= 0 && x < 6 && y < 13 && (y < 0 || g[y][x] === 0));
const garbageCells = g => g.flat().filter(v => v === 6).length;

function overlapBoard(n) {
  // 1 列目は 3〜11 段が色ちがいで埋まり、下の段 R R R . G G。組 R/G を 4 列目に落とすと R が消えて 1 列目が 1 段落ちる
  let given = false;
  const b = chainBoard(ROWS_AC, NEXT_AC, () => (given ? 0 : ((given = true), n)));
  for (let y = 3; y <= 11; y++) b.grid[y][0] = y % 2 ? 3 : 4;
  b.step(inp({ up: true }));
  b.piece = { ...b.piece, x: 0, y: 2, rot: 0 };   // 次の組を 1 列目のすぐ上に浮かせておく
  return b;
}

test('アクティブ連鎖: 降ったおじゃまが空中の組と重なったら、組を上へずらす', () => {
  const b = overlapBoard(6);
  const ev = untilCalm(b);
  const g = ev.find(e => e.type === 'garbage');
  assert.ok(g, 'おじゃまが降る');
  assert.ok(b.piece && fitsOn(b.grid, b.piece), `組は盤の空いた所にいる ${JSON.stringify(b.piece)}`);
  assert.equal(garbageCells(b.grid), g.n);
});

test('アクティブ連鎖: ずらしても組が入らないときは、組を出し直す（おじゃまを上書きしない・つぶを消さない）', () => {
  const b = overlapBoard(30);
  const ev = untilCalm(b);
  const g = ev.find(e => e.type === 'garbage');
  assert.ok(g);
  assert.ok(!b.piece || fitsOn(b.grid, b.piece), `組が盤のつぶと重なっている ${JSON.stringify(b.piece)}`);
  const after = runT(b, 40);
  assert.equal(garbageCells(b.grid), g.n, 'おじゃまの数は降った数のまま');
  assert.equal(after.filter(e => e.type === 'garbage').length, 0);
});
