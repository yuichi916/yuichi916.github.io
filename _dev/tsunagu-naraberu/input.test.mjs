import test from 'node:test';
import assert from 'node:assert/strict';
import { CFG } from '../../assets/tsunagu-naraberu/config.js';
import { createNaraberu, fillFromRows, BOTTOM } from '../../assets/tsunagu-naraberu/naraberu.js';

// DOM のない Node で input.js を動かすためのイベント差し替え
const listeners = {};
globalThis.addEventListener = (t, f) => { (listeners[t] ||= []).push(f); };
const fire = (t, code, repeat = false) => (listeners[t] || []).forEach(f => f({ code, repeat }));
const { createInput, touchDragStep, createTsunaguMouse, boundaryHit, createRaiseHold, startNaraberuPointer, mouseButtonsChange, borderPressResult, nearestBorder } = await import('../../assets/tsunagu-naraberu/input.js');

test('レビュー7: reset() で、止まっている間に押したキーとタッチが捨てられる', () => {
  const inp = createInput();
  fire('keydown', 'KeyW');
  fire('keyup', 'KeyW');
  inp.press(0, 'b');
  inp.reset();
  const o = inp.poll(0, ['left', 'right']);
  assert.equal(o.up, false);
  assert.equal(o.bHeld, false);
});

const NONE = { left: false, right: false, up: false, down: false, a: false, b: false, downHeld: false, bHeld: false };
const slow = { ...CFG, naraberuRiseStartSec: 1000, naraberuRiseEndSec: 1000 };

function dragRun(b, drag, steps) {
  for (let k = 0; k < steps; k++) {
    const tap = touchDragStep(b, drag);
    b.step({ ...NONE, a: !!tap });
  }
}

test('レビュー3: 1刻みの間に2列なぞっても、つかんだパネルが2列動く', () => {
  const b = createNaraberu({ cfg: slow, seed: 1, takeGarbage: () => [] });
  fillFromRows(b, ['RGB...', 'GBYGBY']);
  const y = BOTTOM - 1;
  const drag = { col: 0, y, rc: b.riseCount, c: 1, target: 0, pending: null };
  drag.target = 2; // 一気に2列先へ
  dragRun(b, drag, 4);
  assert.equal(b.C[y * 6 + 2], 1);
  assert.equal(drag.col, 2);
});

test('レビュー3: 入れ替えが断られたら、そこで追いかけるのをやめる', () => {
  const b = createNaraberu({ cfg: slow, seed: 1, takeGarbage: () => [] });
  fillFromRows(b, ['RG....', 'GBYGBY']);
  const y = BOTTOM - 1;
  b.addBlock(2, y, 1, 1); // 2列目はおじゃま
  const drag = { col: 0, y, rc: b.riseCount, c: 1, target: 3, pending: null };
  dragRun(b, drag, 6);
  assert.equal(b.C[y * 6 + 1], 1); // 1列目までは動いた
  assert.equal(b.C[y * 6 + 3], 0); // 3列目には行っていない
  assert.equal(drag.target, drag.col);
});

// ---- 第2部: キー割り当て・DAS/ARR・ゲームパッド ----
const { padButtons } = await import('../../assets/tsunagu-naraberu/input.js');
const { DEFAULTS } = await import('../../assets/tsunagu-naraberu/settings.js');

const pad = ({ buttons = [], axes = [0, 0], index = 0 } = {}) => ({
  index, connected: true, mapping: 'standard', axes,
  buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: buttons.includes(i), value: buttons.includes(i) ? 1 : 0 })),
});

test('padButtons: 十字キー・スティック・A/B/X/Start', () => {
  assert.deepEqual([...padButtons(pad({ buttons: [14, 0] }))].sort(), ['a', 'left']);
  assert.deepEqual([...padButtons(pad({ buttons: [1] }))], ['b']);
  assert.deepEqual([...padButtons(pad({ buttons: [2] }))], ['b']);
  assert.deepEqual([...padButtons(pad({ buttons: [9] }))], ['pause']);
  assert.deepEqual([...padButtons(pad({ axes: [0.8, -0.9] }))].sort(), ['right', 'up']);
  assert.equal(padButtons(pad({ axes: [0.3, 0.2] })).size, 0, 'しきい値未満のスティックは無視');
});

test('ゲームパッド: 押した瞬間だけ edge、押しっぱなしで連続移動', () => {
  const inp = createInput();
  inp.setKeys(DEFAULTS.keys); inp.setTiming(10, 2);
  let pads = [pad({ buttons: [15] })];
  inp.pollPads(() => pads);
  let o = inp.poll(0, ['left', 'right']); inp.endFrame();
  assert.equal(o.right, true);
  const fired = [];
  for (let f = 1; f <= 14; f++) { inp.pollPads(() => pads); fired.push(inp.poll(0, ['left', 'right']).right); inp.endFrame(); }
  // 押してから10刻み目に連続移動が始まり、2刻みおき
  assert.deepEqual(fired.map((v, i) => (v ? i + 1 : 0)).filter(Boolean), [10, 12, 14]);
});

test('DAS/ARR を変えると連続移動の間隔が変わる', () => {
  const inp = createInput();
  inp.setKeys(DEFAULTS.keys); inp.setTiming(4, 3);
  const pads = [pad({ buttons: [14] })];
  const fired = [];
  for (let f = 0; f <= 10; f++) { inp.pollPads(() => pads); if (inp.poll(0, ['left', 'right']).left) fired.push(f); inp.endFrame(); }
  assert.deepEqual(fired, [0, 4, 7, 10]);
});

test('ゲームパッドが抜けても例外を出さない。2人対戦は接続順に 1P・2P', () => {
  const inp = createInput();
  inp.setKeys(DEFAULTS.keys); inp.setMode(true);
  inp.pollPads(() => [pad({ buttons: [0], index: 0 }), pad({ buttons: [1], index: 1 })]);
  const a = inp.poll(0, []), b = inp.poll(1, []);
  inp.endFrame();
  assert.equal(a.a, true); assert.equal(b.b, true);
  assert.doesNotThrow(() => { inp.pollPads(() => [null, undefined]); inp.poll(0, []); inp.poll(1, []); inp.endFrame(); });
  assert.doesNotThrow(() => { inp.pollPads(() => { throw new Error('no gamepad api'); }); inp.endFrame(); });
});

test('Start ボタンで一時停止の合図を返す（押した瞬間だけ）', () => {
  const inp = createInput();
  inp.setKeys(DEFAULTS.keys);
  assert.equal(inp.pollPads(() => [pad({ buttons: [9] })]).pause, true);
  inp.endFrame();
  assert.equal(inp.pollPads(() => [pad({ buttons: [9] })]).pause, false);
});

test('キーの割り当てを変えると、新しいキーで動き古いキーでは動かない', () => {
  const inp = createInput();
  const keys = structuredClone(DEFAULTS.keys);
  keys.p1.left = ['KeyJ'];
  inp.setKeys(keys); inp.setMode(true);
  fire('keydown', 'KeyJ'); fire('keyup', 'KeyJ');
  assert.equal(inp.poll(0, []).left, true); inp.endFrame();
  fire('keydown', 'KeyA'); fire('keyup', 'KeyA');
  assert.equal(inp.poll(0, []).left, false); inp.endFrame();
});

// ---- つなぐ派のジェスチャー ----
const { createTsunaguGesture } = await import('../../assets/tsunagu-naraberu/input.js');
const frames = (g, n) => Array.from({ length: n }, () => g.next());

test('ジェスチャー: 横に2.4マスすべると、2刻みに分けて右へ2列', () => {
  const g = createTsunaguGesture({ cell: 40, width: 240 });
  g.down(100, 200, 0); g.move(150, 202, 0.1); g.move(196, 203, 0.2);
  const out = frames(g, 4);
  assert.deepEqual(out.map(o => o.right), [true, true, false, false]);
  g.up(196, 203, 0.25);
  assert.ok(frames(g, 3).every(o => !o.a && !o.b), 'すべったあとに離してもタップにしない');
});

test('ジェスチャー: 半マス未満の動きで離すとタップ。右半分は右回転、左半分は左回転', () => {
  const g = createTsunaguGesture({ cell: 40, width: 240 });
  g.down(200, 300, 0); g.move(210, 305, 0.05); g.up(210, 305, 0.1);
  assert.equal(g.next().b, true);
  g.down(30, 300, 1); g.up(32, 301, 1.1);
  assert.equal(g.next().a, true);
});

test('ジェスチャー: 下へすばやくはじくと、すぐ落とす', () => {
  const g = createTsunaguGesture({ cell: 40, width: 240 });
  g.down(120, 100, 0); g.move(121, 150, 0.04); g.up(122, 190, 0.08);
  const o = g.next();
  assert.equal(o.up, true);
  assert.equal(o.a || o.b, false);
});

test('ジェスチャー: ゆっくり下へ1マス以上なら、離すまで速く落とす', () => {
  const g = createTsunaguGesture({ cell: 40, width: 240 });
  g.down(120, 100, 0); g.move(120, 130, 0.3); g.move(121, 160, 0.6);
  assert.equal(g.next().downHeld, true);
  g.up(121, 160, 0.7);
  const o = g.next();
  assert.equal(o.downHeld, false);
  assert.equal(o.up, false, 'ゆっくりならすぐ落とさない');
});

// ---- マウスでつなぐ派（createTsunaguMouse）----
const boardWithPiece = (piece) => ({ piece: { x: 2, y: 1, rot: 0, a: 1, b: 2, ...piece } });
const pick = (o) => ({ left: o.left, up: o.up });

test('mouse: aim の列まで 1 刻み 1 列で寄せ、着いてから落とす', () => {
  const m = createTsunaguMouse(), b = boardWithPiece({ x: 2 });
  m.aim(0); m.drop();
  assert.deepEqual(pick(m.next(b)), { left: true, up: false }); b.piece.x = 1;
  assert.deepEqual(pick(m.next(b)), { left: true, up: false }); b.piece.x = 0;
  assert.deepEqual(pick(m.next(b)), { left: false, up: true });
  assert.equal(m.next(b).up, false, '落とすのは 1 回だけ');
});

test('mouse: 壁で動けなければその列で落とす', () => {
  const m = createTsunaguMouse(), b = boardWithPiece({ x: 2, rot: 1 });
  m.aim(9); m.drop();
  assert.equal(m.next(b).right, true); b.piece.x = 3;
  assert.equal(m.next(b).right, true); b.piece.x = 4;
  assert.equal(m.next(b).right, true); // 右に子がいるので 4 より右へは動けない
  const o = m.next(b);
  assert.equal(o.right, false); assert.equal(o.up, true);
});

test('mouse: 回すのは寄せるより先に出す', () => {
  const m = createTsunaguMouse(), b = boardWithPiece({ x: 2 });
  m.aim(4); m.rotate('b'); m.rotate('a');
  let o = m.next(b); assert.equal(o.b, true); assert.equal(o.right, false);
  o = m.next(b); assert.equal(o.a, true);
  o = m.next(b); assert.equal(o.right, true);
});

test('mouse: key input clears aim', () => {
  const m = createTsunaguMouse(), b = boardWithPiece({ x: 2 });
  m.aim(5); m.drop(); m.cancel();
  const o = m.next(b);
  assert.equal(o.right, false); assert.equal(o.up, false);
});

test('mouse: 組が無いあいだの落とすは次の組に持ち越さない', () => {
  const m = createTsunaguMouse();
  m.aim(2); m.drop();
  assert.equal(m.next({ piece: null }).up, false);
  assert.equal(m.next(boardWithPiece({ x: 2 })).up, false);
});

// ---- コントローラー: 割り当ての表・生のボタン・動いたか・振動 ----
test('pad: 割り当ての表どおり（LB=a、RB=b、RT を押すと b、表を変えると変わる）', () => {
  assert.deepEqual([...padButtons(pad({ buttons: [4] }))], ['a']);
  assert.deepEqual([...padButtons(pad({ buttons: [5] }))], ['b']);
  const rt = pad(); rt.buttons[7] = { pressed: false, value: 0.6 };
  assert.deepEqual([...padButtons(rt)], ['b']);
  const rtLight = pad(); rtLight.buttons[7] = { pressed: false, value: 0.2 };
  assert.equal(padButtons(rtLight).size, 0, 'RT は少し触れただけでは押さない');
  const map = { a: [2], b: [0], up: [3] };
  assert.deepEqual([...padButtons(pad({ buttons: [2] }), map)], ['a']);
  assert.deepEqual([...padButtons(pad({ buttons: [3] }), map)], ['up']);
  assert.deepEqual([...padButtons(pad({ buttons: [12] }), map)], ['up'], '十字キー上は表に関係なくいつでもすぐ落とす');
  assert.deepEqual([...padButtons(pad({ buttons: [14] }), map)], ['left'], '十字キーの左右・スティックは固定');
});
test('pad: setPadMap で 1P の入力が変わる', () => {
  const inp = createInput();
  inp.setPadMap({ a: [2], b: [0], up: [12] });
  const pads = [pad({ buttons: [2] })];
  inp.pollPads(() => pads);
  assert.equal(inp.poll(0, []).a, true);
  inp.endFrame();
});
test('pad: padRawPressed は押した刻みだけ、padActive は何か動いた刻みだけ', () => {
  const inp = createInput();
  let pads = [pad({ buttons: [3] })];
  inp.pollPads(() => pads);
  assert.equal(inp.padRawPressed(3), true); assert.equal(inp.padActive, true);
  inp.pollPads(() => pads);
  assert.equal(inp.padRawPressed(3), false); assert.equal(inp.padActive, false);
  pads = [pad({ axes: [0.9, 0] })];
  inp.pollPads(() => pads);
  assert.equal(inp.padActive, true);
});
test('pad: 振動（対応していれば dual-rumble、無ければ何もしない）', () => {
  const inp = createInput();
  const calls = [];
  const p0 = pad(); p0.vibrationActuator = { playEffect: (type, o) => { calls.push([type, o.duration]); return Promise.resolve(); } };
  inp.pollPads(() => [p0]);
  inp.rumble(0, 120, 0.8);
  assert.deepEqual(calls, [['dual-rumble', 120]]);
  inp.pollPads(() => [pad()]);
  assert.doesNotThrow(() => inp.rumble(0, 120, 0.8));
});

// ---- ならべる派のマウス: 境目のクリック・右ボタンでせり上げ ----
test('boundaryHit: 列の境目の近くだけ（左右のはしは境目ではない）', () => {
  assert.equal(boundaryHit(40, 40), 0);
  assert.equal(boundaryHit(40 * 2.5, 40), null);
  assert.equal(boundaryHit(40 * 2.9, 40), 2);
  assert.equal(boundaryHit(40 * 5 + 5, 40), 4);
  assert.equal(boundaryHit(3, 40), null);
  assert.equal(boundaryHit(40 * 6, 40), null);
  assert.equal(boundaryHit(40 * 1.3, 40), null);
});
test('境目で押してドラッグしたら入れ替えは 1 回（境目なら入れ替えだけ、ほかはつかむだけ）', () => {
  const a = startNaraberuPointer(80, 50, 40);
  assert.deepEqual(a, { swapAt: { x: 1, row: 1 } });
  const b = startNaraberuPointer(100, 50, 40);
  assert.deepEqual(b, { drag: { x: 2, row: 1 } });
  assert.equal(startNaraberuPointer(-30, 50, 40), null);
  assert.equal(startNaraberuPointer(250, 50, 40), null);
});
test('naraberu mouse: 外で離しても止まる', () => {
  const h = createRaiseHold();
  assert.equal(h.held, false);
  h.down('mouse'); h.down('button'); h.up('button');
  assert.equal(h.held, true);
  h.up('mouse'); assert.equal(h.held, false);
  h.down('mouse'); h.clear(); assert.equal(h.held, false);
});

// ---- 最後の点検の直し: 2 つのボタン・境目のクリックは離したときに決める・十字キー上は固定・メニューの動き ----
test('mouseButtonsChange: 2 つ目のボタンの押す・離す（pointermove で来る）も分かる', () => {
  assert.deepEqual(mouseButtonsChange(0, 2), { leftDown: false, leftUp: false, rightDown: true, rightUp: false });
  assert.deepEqual(mouseButtonsChange(2, 3), { leftDown: true, leftUp: false, rightDown: false, rightUp: false });
  assert.deepEqual(mouseButtonsChange(3, 1), { leftDown: false, leftUp: false, rightDown: false, rightUp: true });
  assert.deepEqual(mouseButtonsChange(1, 0), { leftDown: false, leftUp: true, rightDown: false, rightUp: false });
});
test('borderPressResult: 境目で押して少しだけ動いて離したら入れ替え、0.3 マス以上動かしたらつかんで動かす', () => {
  assert.equal(borderPressResult(80, 84, 40), 'swap');
  assert.equal(borderPressResult(80, 80, 40), 'swap');
  assert.equal(borderPressResult(80, 96, 40), 'drag');
  assert.equal(borderPressResult(80, 40, 40), 'drag');
});
test('pad: 十字キー上はいつでも up（割り当ての表から外しても）', () => {
  assert.deepEqual([...padButtons(pad({ buttons: [12] }), { a: [0], b: [1], up: [] })], ['up']);
  assert.deepEqual([...padButtons(pad({ buttons: [3] }), { a: [0], b: [1], up: [3] })], ['up']);
});
test('pad: メニューの動きは割り当てに左右されない（決定 A/Start・もどる B・十字キーとスティック）', () => {
  const inp = createInput();
  inp.setPadMap({ a: [5], b: [0], up: [3] });
  inp.pollPads(() => [pad({ buttons: [0] })]);
  assert.equal(inp.padMenu('ok'), true); assert.equal(inp.padMenu('back'), false);
  inp.pollPads(() => [pad({ buttons: [1] })]);
  assert.equal(inp.padMenu('back'), true);
  inp.pollPads(() => [pad({ buttons: [12] })]);
  assert.equal(inp.padMenu('up'), true);
  inp.pollPads(() => [pad({ axes: [0, 0.9] })]);
  assert.equal(inp.padMenu('down'), true);
  inp.pollPads(() => [pad({ axes: [0, 0.9] })]);
  assert.equal(inp.padMenu('down'), false, 'スティックは倒した刻みだけ');
});

// 手動せり上げの押し（人の入力の層）: 短く押しても 1 段ぶん、押しているものが重なっても押し直しが分かる
const { createRaiseTap } = await import('../../assets/tsunagu-naraberu/input.js');
const feed = (r, list) => list.map(([presses, held]) => r.next(presses, held));
test('せり上げ: 一瞬の押しでも 12 刻みは押したことにする（ちょうど 1 段）。そのあとは離れる', () => {
  const r = createRaiseTap(12);
  const out = feed(r, [[1, true], ...Array(3).fill([0, true]), ...Array(20).fill([0, false])]);
  assert.equal(out.filter(Boolean).length, 12); assert.deepEqual(out.slice(0, 12), Array(12).fill(true)); assert.equal(out[12], false);
});
test('せり上げ: すばやい 2 回押しは、間に 1 刻みの離れをはさんで 2 段', () => {
  const r = createRaiseTap(12);
  const out = feed(r, [[1, true], [0, false], [0, false], [1, true], ...Array(40).fill([0, false])]);
  assert.equal(out.filter(Boolean).length, 24);
  const i = out.indexOf(false);
  assert.equal(i, 12); assert.equal(out[13], true, '離れは 1 刻みだけ');
});
test('せり上げ: 押し続けている間はずっと（途中で離れない）', () => {
  const r = createRaiseTap(12);
  const out = feed(r, [[1, true], ...Array(60).fill([0, true])]);
  assert.ok(out.every(Boolean));
});
test('せり上げ: 片方を押したまま、もう片方を押しても「押し直し」になる', () => {
  const r = createRaiseTap(12);
  const out = feed(r, [[1, true], ...Array(30).fill([0, true]), [1, true], ...Array(20).fill([0, true])]);
  assert.equal(out.filter(v => !v).length, 1, '1 刻みだけ離れる');
});
test('せり上げ: clear で残りを捨てる・連打をためすぎない', () => {
  const r = createRaiseTap(12);
  feed(r, Array(10).fill([1, true]));
  r.clear();
  assert.deepEqual(feed(r, Array(5).fill([0, false])), Array(5).fill(false));
  const out = feed(r, [...Array(10).fill([1, true]), ...Array(100).fill([0, false])]);
  assert.ok(out.filter(Boolean).length <= 12 * 3, 'ためるのは 2 回まで');
});
test('マウスのせり上げ（右ボタン・盤の下のボタン）: 押した回数を渡す', () => {
  const h = createRaiseHold();
  h.down('mouse'); h.down('button');
  assert.equal(h.takePresses(), 2); assert.equal(h.takePresses(), 0); assert.equal(h.held, true);
  h.up('mouse'); h.down('mouse'); assert.equal(h.takePresses(), 1);
  h.down('mouse'); assert.equal(h.takePresses(), 0, '押したままの同じ押しは数えない');
  h.down('button'); h.clear(); assert.equal(h.takePresses(), 0); assert.equal(h.held, false);
});

// 2026-11-28 依頼主「右クリック押しっぱなしでせりあがらない」: よーい・本気の 2 秒・お手本の入れ替わりで盤を止める間に入力を捨てると、
// 押しっぱなしまで消えて、押したまま試合が動いても上がらなかった。止める間は「新しく押した回数」だけ捨て、押している事実は残す
test('せり上げ: 盤を止める間の drop() は、押した回数だけ捨てて、押しっぱなしは残す', () => {
  const h = createRaiseHold();
  h.down('mouse');
  h.drop();
  assert.equal(h.held, true, '押したまま');
  assert.equal(h.takePresses(), 0, '止まっている間の押しは、動きだしてから効かない');
  h.up('mouse');
  assert.equal(h.held, false);
});

// 2026-11-28 依頼主「操作がつっかかる」: ならべる派のマウスで、境目から外れたクリック（パネルの真ん中寄り）は何も起きなかった。
// 動かさずに離したクリックは、いちばん近い境目の 2 枚を入れ替える（左右のはしの列は内側の境目）
test('nearestBorder: クリックした所にいちばん近い境目（0〜4）', () => {
  const s = 40;
  assert.equal(nearestBorder(0.1 * s, s), 0, '左はしの列の左寄りでも 0 と 1 の境目');
  assert.equal(nearestBorder(0.7 * s, s), 0);
  assert.equal(nearestBorder(1.4 * s, s), 0, '1 列目の左寄り → 0 と 1');
  assert.equal(nearestBorder(1.6 * s, s), 1, '1 列目の右寄り → 1 と 2');
  assert.equal(nearestBorder(5.9 * s, s), 4, '右はしの列 → 4 と 5');
});
