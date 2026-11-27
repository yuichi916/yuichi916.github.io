// 盤の配置の切り替え（遊び方で盤が 1 枚から 2 枚に変わるところ）を、動きでつなぐ計算
import test from 'node:test';
import assert from 'node:assert/strict';

const { tweenLayout, easeInOut } = await import('../../assets/tsunagu-naraberu/render.js');

const one = { mobile: false, n: 1, boards: [{ X: 560, Y: 110, s: 40 }, { X: 960, Y: 110, s: 40 }], hud: { x: 888, y: 110 } };
const two = { mobile: false, n: 2, boards: [{ X: 300, Y: 130, s: 36 }, { X: 667, Y: 130, s: 36 }], hud: { x: 640, y: 130 } };

test('切り替えの始め（k=0）: 自分の盤は 1 枚のときの場所、相手の盤はまだ入っていない', () => {
  const L = tweenLayout(one, two, 0);
  assert.deepEqual(L.boards[0], one.boards[0]);
  assert.equal(L.enter, 0);
});
test('切り替えの終わり（k=1）: 2 枚の配置そのもの、相手の盤も入りきる', () => {
  const L = tweenLayout(one, two, 1);
  assert.deepEqual(L.boards, two.boards);
  assert.deepEqual(L.hud, two.hud);
  assert.equal(L.enter, 1);
  assert.equal(L.n, 2);
});
test('切り替えの途中: 自分の盤は 1 枚の場所と 2 枚の場所の間、相手の盤は最後の場所で入ってくる途中', () => {
  const L = tweenLayout(one, two, 0.5);
  assert.ok(L.boards[0].X < one.boards[0].X && L.boards[0].X > two.boards[0].X, `X ${L.boards[0].X}`);
  assert.ok(L.boards[0].s < one.boards[0].s && L.boards[0].s > two.boards[0].s, `s ${L.boards[0].s}`);
  assert.deepEqual(L.boards[1], two.boards[1]);
  assert.equal(L.enter, 0.5);
});
test('盤の枚数が変わらないときは、相手の盤はいつも入りきっている', () => {
  assert.equal(tweenLayout(two, { ...two, boards: two.boards.map(b => ({ ...b, X: b.X + 10 })) }, 0.3).enter, 1);
});
test('動きは ゆっくり始まり ゆっくり止まる（0→0、0.5→0.5、1→1、始めと終わりは傾きが小さい）', () => {
  assert.equal(easeInOut(0), 0);
  assert.equal(easeInOut(1), 1);
  assert.ok(Math.abs(easeInOut(0.5) - 0.5) < 1e-9);
  assert.ok(easeInOut(0.1) < 0.1 && easeInOut(0.9) > 0.9);
});

// 2026-11-28 28b-9: 危ない枠と窒息点は心拍（どくん・どくん）で光る
test('heartbeat: 1 拍に山が 2 つ（強い・弱い）、0〜1 の間', async () => {
  const { heartbeat } = await import('../../assets/tsunagu-naraberu/render.js');
  const v = [];
  for (let i = 0; i < 100; i++) v.push(heartbeat(i / 100, 1));
  assert.ok(v.every(x => x >= 0 && x <= 1));
  const peaks = v.filter((x, i) => i > 0 && i < 99 && x > v[i - 1] && x >= v[i + 1] && x > 0.3);
  assert.equal(peaks.length, 2, `山の数 ${peaks.length}`);
  assert.ok(Math.max(...v.slice(0, 15)) > Math.max(...v.slice(15, 40)), '1 つ目のほうが強い');
});
