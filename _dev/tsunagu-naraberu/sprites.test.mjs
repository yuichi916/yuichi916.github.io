// 絵の使い回し（sprites.js）と、画面の細かさ（quality.js）
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSprites } from '../../assets/tsunagu-naraberu/sprites.js';
import { createQuality } from '../../assets/tsunagu-naraberu/quality.js';

function fake() {
  const made = [], drawn = [];
  const make = (w, h) => { const c = { w, h, t: null, getContext: () => ({ setTransform: (...a) => { c.t = a; } }) }; made.push(c); return c; };
  const ctx = { drawImage: (...a) => drawn.push(a) };
  return { made, drawn, make, ctx };
}

test('同じ鍵・同じ大きさの絵は 1 度だけ描く', () => {
  const f = fake(), sp = createSprites({ make: f.make });
  let n = 0;
  for (let k = 0; k < 5; k++) sp.put(f.ctx, 'b1', k * 10, 3, 40, 40, 2, () => n++);
  assert.equal(n, 1);
  assert.equal(f.made.length, 1);
  assert.deepEqual([f.made[0].w, f.made[0].h], [80, 80]);
  assert.equal(f.drawn.length, 5);
  assert.deepEqual(f.drawn[4].slice(1), [40, 3, 40, 40]);   // 置く場所と大きさは論理の画素
});

test('描く側は論理の大きさで描ける（倍率は絵の側で掛ける）', () => {
  const f = fake(), sp = createSprites({ make: f.make });
  sp.put(f.ctx, 'b1', 0, 0, 33, 33, 1.5, () => {});   // 49.5 → 50 画素に切り上げ
  assert.equal(f.made[0].w, 50);
  assert.ok(Math.abs(f.made[0].t[0] - 50 / 33) < 1e-9);
});

test('大きさ・倍率・鍵が違えば別の絵', () => {
  const f = fake(), sp = createSprites({ make: f.make });
  sp.put(f.ctx, 'b1', 0, 0, 40, 40, 2, () => {});
  sp.put(f.ctx, 'b1', 0, 0, 20, 20, 2, () => {});
  sp.put(f.ctx, 'b1', 0, 0, 40, 40, 1.5, () => {});
  sp.put(f.ctx, 'b2', 0, 0, 40, 40, 2, () => {});
  assert.equal(f.made.length, 4);
});

test('盤が動いて大きさが変わり続けても、ためこまない', () => {
  const f = fake(), sp = createSprites({ make: f.make, limit: 50 });
  for (let k = 0; k < 500; k++) sp.put(f.ctx, 'b1', 0, 0, 10 + k, 10 + k, 1, () => {});
  assert.ok(sp.size <= 50, String(sp.size));
});

test('大きさ 0 の絵は描かない', () => {
  const f = fake(), sp = createSprites({ make: f.make });
  sp.put(f.ctx, 'b1', 0, 0, 0, 0, 2, () => {});
  assert.equal(f.made.length, 0);
  assert.equal(f.drawn.length, 0);
});

test('盤の大きさが毎コマ変わる間（direct）は、置き場を使わずその場に描く', () => {
  const f = fake(), sp = createSprites({ make: f.make });
  const log = [];
  const ctx = { drawImage: () => log.push('image'), save: () => log.push('save'), restore: () => log.push('restore'), translate: (x, y) => log.push(`t${x},${y}`) };
  sp.direct = true;
  sp.put(ctx, 'b1', 7, 9, 40.3, 40.3, 2, c => { assert.equal(c, ctx); log.push('paint'); });
  assert.deepEqual(log, ['save', 't7,9', 'paint', 'restore']);
  assert.equal(f.made.length, 0);
  sp.direct = false;
  sp.put(ctx, 'b1', 7, 9, 40, 40, 2, () => {});
  assert.equal(f.made.length, 1);
});

test('捨てた絵は大きさを 0 にして、記憶をすぐ返す', () => {
  const f = fake(), sp = createSprites({ make: f.make, limit: 2 });
  for (let k = 0; k < 3; k++) sp.put(f.ctx, `b${k}`, 0, 0, 40, 40, 2, () => {});
  assert.deepEqual(f.made.map(c => c.width), [0, 0, undefined]);
  sp.clear();
  assert.equal(f.made[2].width, 0);
  assert.equal(f.made[2].height, 0);
});

// ---- 画面の細かさ ----
// 遊び始めの 1.5 秒は見ない。2 秒の平均が 2 回続けて重いときだけ 1 段下げる
const run = (q, ms, sec, on = true) => { for (let t = 0; t < sec * 1000; t += ms) q.frame(ms, on); };

test('細かさは 2 倍が上限。画素の少ない画面はそのまま', () => {
  const q = createQuality();
  assert.equal(q.scale(3.5), 2);
  assert.equal(q.scale(1), 1);
  assert.equal(q.scale(1.25), 1.25);
});

test('60fps で動いていれば、細かさは変えない', () => {
  const q = createQuality();
  run(q, 16.7, 30);
  assert.equal(q.scale(3), 2);
});

test('重いと 1 段ずつ下げ、軽くなったらそこで止める', () => {
  const q = createQuality();
  run(q, 28, 6);
  assert.equal(q.scale(3), 1.5);
  run(q, 17, 20);
  assert.equal(q.scale(3), 1.5);
});

test('いちばん下まで下げても変わらないなら（30fps で固定の機種など）、元の細かさに戻して、もう触らない', () => {
  const q = createQuality();
  run(q, 33.3, 30);
  assert.equal(q.scale(3), 2);
  run(q, 33.3, 30);
  assert.equal(q.scale(3), 2);
});

test('下げて軽くなった分は、いちばん下でも戻さない', () => {
  const q = createQuality();
  run(q, 50, 6); run(q, 40, 4.6); run(q, 30, 12);
  assert.equal(q.scale(3), 1.2);
});

test('試合の外のコマ・隠れていたあとの長いコマは数えない', () => {
  const q = createQuality();
  run(q, 40, 20, false);
  assert.equal(q.scale(3), 2);
  for (let k = 0; k < 10; k++) { q.frame(3000, true); run(q, 16.7, 1); }
  assert.equal(q.scale(3), 2);
});

test('下げても意味のない段は飛ばす（画素の少ない画面で、見た目の変わらない段を試さない）', () => {
  const q = createQuality();
  q.scale(1.5);
  run(q, 28, 6);
  assert.equal(q.scale(1.5), 1.2);
});

test('遊び始めの重さ（絵の用意・入れ替わりの動き）や、一度だけの重さでは下げない', () => {
  const q = createQuality();
  for (let k = 0; k < 8; k++) { run(q, 40, 1.4); run(q, 16.7, 3); q.frame(16, false); assert.equal(q.scale(3), 2, `始まり ${k}`); }   // 毎回の始まりだけ重い
  run(q, 16.7, 4);
  for (let k = 0; k < 6; k++) { run(q, 40, 1.8); run(q, 16.7, 4.2); assert.equal(q.scale(3), 2, `途中 ${k}`); }   // ところどころ 2 秒ほどだけ重い
});
