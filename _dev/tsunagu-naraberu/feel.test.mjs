// 操作の手ざわり: つなぐ派の床の猶予・速く落とすときの猶予・動かすと延びる（回数まで）・すぐ落とす・出る前に押した左右。ならべる派のなぞりの先行入力
import test from 'node:test';
import assert from 'node:assert/strict';
import { CFG } from '../../assets/tsunagu-naraberu/config.js';
import { createTsunagu, emptyGrid } from '../../assets/tsunagu-naraberu/tsunagu.js';
import { createNaraberu, fillFromRows, TOP, BOTTOM } from '../../assets/tsunagu-naraberu/naraberu.js';
import { touchDragStep } from '../../assets/tsunagu-naraberu/input.js';

const NONE = { left: false, right: false, up: false, down: false, a: false, b: false, downHeld: false, bHeld: false };
const inp = o => ({ ...NONE, ...o });
function board() {
  const b = createTsunagu({ cfg: CFG, seed: 1, takeGarbage: () => 0 });
  b.step(inp({}));
  b.grid = emptyGrid();
  b.piece = { ...b.piece, x: 2, y: 11, rot: 0 };   // 子は上（10 段）。親は床の 1 つ上（12 段の上は床）
  return b;
}
const locked = ev => ev.some(e => e.type === 'lock');
function until(b, f, max = 200) { for (let i = 1; i <= max; i++) { if (locked(b.step(inp(f(i))))) return i; } return -1; }

test('床に着いても、すぐには固まらない（猶予 tsunaguLockFrames 刻み）', () => {
  assert.equal(CFG.tsunaguLockFrames, 30);
  const b = board(); b.piece.y = 12;
  assert.equal(until(b, () => ({})), CFG.tsunaguLockFrames);
});

test('速く落としている間も、床に着いた瞬間には固まらない（tsunaguLockSoft 刻み）', () => {
  assert.ok(CFG.tsunaguLockSoft >= 8);
  const b = board();
  const at = until(b, () => ({ downHeld: true }));
  assert.ok(at > CFG.tsunaguLockSoft && at <= CFG.tsunaguSoftFrames + CFG.tsunaguLockSoft + 1, String(at));
});

test('床で動かすと猶予が延びる（8 回まで）。すぐ落とすはその場で固まる', () => {
  const b = board(); b.piece.y = 12;
  const at = until(b, i => (i % 20 === 0 ? { [i % 40 ? 'left' : 'right']: true } : {}), 400);
  assert.ok(at > CFG.tsunaguLockFrames * 4 && at <= 20 * CFG.tsunaguLockResets + CFG.tsunaguLockFrames + 2, String(at));
  const q = board(); q.piece.y = 3;
  assert.ok(locked(q.step(inp({ up: true }))));
});

test('組が出る前（8 刻み以内）に押した左右は、出た組に効く。古い押しは効かない', () => {
  const b = createTsunagu({ cfg: CFG, seed: 1, takeGarbage: () => 0 });
  b.step(inp({}));
  b.step(inp({ up: true }));                      // 置いた（次の組はすぐに出る）
  assert.equal(b.piece ? b.piece.x : 2, 2);
  const c = createTsunagu({ cfg: CFG, seed: 1, takeGarbage: () => 0 });
  c.grid = emptyGrid(); c.grid[12] = [1, 1, 1, 0, 2, 3];
  c.step(inp({})); c.piece = { ...c.piece, x: 3, a: 1, b: 2 };
  c.step(inp({ up: true }));                      // 赤がつながって消える（消えている間も次の組は出る）
  const d = createTsunagu({ cfg: CFG, seed: 2, takeGarbage: () => 0 });
  d.phase = 'garbage'; d.timer = 4; d.piece = null;
  d.step(inp({ left: true }));
  for (let i = 0; i < 6 && !d.piece; i++) d.step(inp({}));
  assert.equal(d.piece.x, 1, '出る直前の左が効く');
  const e = createTsunagu({ cfg: CFG, seed: 2, takeGarbage: () => 0 });
  e.phase = 'garbage'; e.timer = 14; e.piece = null;
  e.step(inp({ left: true }));
  for (let i = 0; i < 20 && !e.piece; i++) e.step(inp({}));
  assert.equal(e.piece.x, 2, '古い押しは効かない');
});

test('ならべる派のなぞり: 浮いているパネルで断られても、すぐにはあきらめない（入れ替えの先行入力のあいだ待つ）', () => {
  const b = createNaraberu({ cfg: { ...CFG, naraberuRiseStartSec: 1e6, naraberuRiseEndSec: 1e6 }, seed: 1, takeGarbage: () => [] });
  fillFromRows(b, ['.G....', 'RYB...']);
  const y = BOTTOM - 1, i = y * 6;
  b.S[i + 1] = 3; b.T[i + 1] = 4;   // 緑は浮いている
  const drag = { col: 1, y, rc: b.riseCount, c: b.C[i + 1], target: 3, pending: null, active: true };
  let pressed = touchDragStep(b, drag);
  assert.equal(pressed, true);
  b.step(inp({ a: true }));
  pressed = touchDragStep(b, drag);
  assert.equal(drag.target, 3, 'まだ追いかけている');
  for (let k = 0; k < 12; k++) { b.step(inp({ a: touchDragStep(b, drag) })); }
  assert.notEqual(b.C[i + 1], 2, '緑は動いた');
});
