// 題名の空のおまけ「横から見たハート」: ハートの判定（heartScore）
import { heartScore, HEART_OK, starScore } from '../hanabi/raku.js';
import { DUCK_P, DUCK_EYE, DUCK_HPX, DUCK_REF, DUCK_ORB_REF, orbitAz, duckXY, fitDuck, HD } from '../hanabi/duck.js';
import * as DK from '../hanabi/duck.js';
import { createFx, PALETTES } from '../hanabi/fx.js';
let bad = 0; const ok = (c, m, i = '') => { if (!c) bad++; console.log((c ? 'OK  ' : 'NG  ') + m + (i !== '' ? '  ' + i : '')); };
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const smoothen = (p) => p.map((_, i) => { const a = p.slice(Math.max(0, i - 2), i + 3); return [a.reduce((x, q) => x + q[0], 0) / a.length, a.reduce((x, q) => x + q[1], 0) / a.length]; });

// ---------------------------------------------------------------- ハートの手書き（型は sim.js の SHAPES.heart と同じ式。t=0 が上のくぼみ、t=π が下のとがり）
const HX = (t) => (16 * Math.sin(t) ** 3) / 17, HY = (t) => -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17;
function heart(s, dir, o = {}) {
  const p = [], c = Math.cos(o.rot || 0), sn = Math.sin(o.rot || 0);
  const end = Math.round(120 * (1 + (o.over || 0)));   // over: 書き終わりが書き始めを行きすぎる
  for (let i = 0; i <= end; i++) {
    const t = 2 * Math.PI * (s + dir * i / 120); let x = HX(t) * (o.sx || 1); const y = HY(t) * (o.sy || 1); if (o.asym && x < 0) x *= o.asym;   // asym: 左のふくらみだけ大きさが違う
    p.push([200 + 150 * (x * c - y * sn) + (rnd() - 0.5) * (o.noise || 0), 200 + 150 * (x * sn + y * c) + (rnd() - 0.5) * (o.noise || 0)]);
  }
  if (o.gap) { const l = p[p.length - 1]; p[p.length - 1] = [l[0] + o.gap, l[1] + o.gap * 0.6]; }
  return o.smooth ? smoothen(p) : p;
}
const WARP = [{}, { noise: 14 }, { noise: 22, smooth: 1 }, { rot: 0.25, noise: 12 }, { rot: -0.25, noise: 12, smooth: 1 }, { sx: 1.3, noise: 12 }, { sy: 1.3, noise: 12, smooth: 1 }, { gap: 40, noise: 14 }, { gap: -35, noise: 10, smooth: 1 }, { asym: 1.25, noise: 12 }, { asym: 0.8, noise: 16, smooth: 1 }, { over: 0.08, noise: 12 }, { over: 0.06, asym: 1.15, rot: 0.15, noise: 18, smooth: 1 }];
{
  let n = 0, hit = 0, mn = 1, worst = '';
  for (let s = 0; s < 8; s++) for (const dir of [1, -1]) for (const o of WARP) { const v = heartScore(heart(s / 8, dir, o)); n++; if (v >= HEART_OK) hit++; if (v < mn) { mn = v; worst = `書き始め ${s}/8 向き ${dir} ${JSON.stringify(o)}`; } }
  ok(hit === n, `手書きのハート ${n} 通りを全部見分ける`, `${hit}/${n} いちばん低い点 ${mn.toFixed(3)}（合格 ${HEART_OK}）${hit < n ? ' ' + worst : ''}`);
}

// ---------------------------------------------------------------- ハートでない形（hanabi_raku_test.mjs と同じ 14 形からハートを除き、似た形を 3 つ足す）
const path = (f, m = 120) => Array.from({ length: m + 1 }, (_, i) => f(i / m)); const C = (x, y) => [200 + 150 * x, 200 + 150 * y];
const poly = (v, cl = 1) => { const p = []; const k = v.length - (cl ? 0 : 1); for (let i = 0; i < k; i++) { const a = v[i], b = v[(i + 1) % v.length]; for (let u = 0; u < 1; u += 0.05) p.push(C(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)); } if (cl) p.push(C(...v[0])); return p; };
const rg = (n0, r = 1) => Array.from({ length: n0 }, (_, i) => [Math.cos(-1.57 + (i * 6.2832) / n0) * r, Math.sin(-1.57 + (i * 6.2832) / n0) * r]);
const others = {
  丸: path((u) => C(Math.cos(u * 6.283), Math.sin(u * 6.283))), 二重丸: path((u) => C(Math.cos(u * 12.566), Math.sin(u * 12.566))), 渦: path((u) => C(u * Math.cos(u * 18), u * Math.sin(u * 18))), 八の字: path((u) => C(Math.sin(u * 6.283), Math.sin(u * 12.566) / 2)),
  三角: poly(rg(3)), 四角: poly(rg(4)), 五角: poly(rg(5)), 六角: poly(rg(6)), 家の輪郭: poly([[0, 1], [0, 0], [0.5, -0.6], [1, 0], [1, 1]]),
  三つ輪: path((u) => C(Math.cos(u * 6.283) * (0.6 + 0.4 * Math.cos(u * 18.85)), Math.sin(u * 6.283) * (0.6 + 0.4 * Math.cos(u * 18.85)))),
  とげとげ星の輪郭: poly(rg(5).flatMap((p, i) => [p, [Math.cos(-1.57 + 0.628 + i * 1.2566) * 0.4, Math.sin(-1.57 + 0.628 + i * 1.2566) * 0.4]])), ぎざぎざ: poly([[-1, 0], [-0.6, -1], [-0.2, 1], [0.2, -1], [0.6, 1], [1, 0]], 0), 七芒星: poly([0, 3, 6, 2, 5, 1, 4].map((i) => rg(7)[i])),
  下向きの三角: poly([[-1, -0.7], [1, -0.7], [0, 1]]), 下向きの三角_書き始めが下: poly([[0, 1], [-1, -0.7], [1, -0.7]]),
  楕円: path((u) => C(1.4 * Math.cos(u * 6.283), Math.sin(u * 6.283))),
  しずく形: path((u) => { const t = u * 6.283; return C(0.8 * Math.sin(t) * Math.sin(t / 2), Math.cos(t)); }),
};
for (const [k, p] of Object.entries(others)) { const v = heartScore(p); ok(v < HEART_OK - 0.04, `ハートではない形: ${k}`, v.toFixed(3)); }

// ---------------------------------------------------------------- 星の 90 通り（hanabi_raku_test.mjs と同じ作り）は、ハートと取られない
const star = (s, dir, o = {}) => { const v = Array.from({ length: 5 }, (_, i) => [Math.cos(-Math.PI / 2 + i * 1.2566 + (o.rot || 0)) * (o.sx || 1), Math.sin(-Math.PI / 2 + i * 1.2566 + (o.rot || 0)) * (o.sy || 1)]), p = []; for (let i = 0; i < 5; i++) { const a = v[(s + i * dir) % 5], b = v[(s + (i + 1) * dir) % 5]; for (let u = 0; u < 1; u += 0.06) p.push([200 + 150 * (a[0] + (b[0] - a[0]) * u) + (rnd() - 0.5) * (o.noise || 0), 200 + 150 * (a[1] + (b[1] - a[1]) * u) + (rnd() - 0.5) * (o.noise || 0)]); } p.push([200 + 150 * v[s][0] + (o.gap || 0), 200 + 150 * v[s][1] + (o.gap || 0)]); return o.smooth ? smoothen(p) : p; };
{
  let n = 0, clean = 0, top = 0;
  for (let s = 0; s < 5; s++) for (const d of [2, 3]) for (const o of [{}, { noise: 14 }, { noise: 22, smooth: 1 }, { rot: 0.25, noise: 12 }, { rot: -0.3, noise: 12, smooth: 1 }, { sx: 1.3, noise: 12 }, { sy: 1.35, noise: 12, smooth: 1 }, { gap: 45, noise: 14 }, { gap: -40, noise: 10, smooth: 1 }]) {
    const p = star(s, d, o), h = heartScore(p); n++; top = Math.max(top, h); if (h < HEART_OK && starScore(p) > h) clean++;
  }
  ok(clean === n, `星 ${n} 通りはハートと取られず、星の点の方が高い`, `${clean}/${n} ハートの点の最高 ${top.toFixed(3)}`);
}

// ---------------------------------------------------------------- でたらめな落書き
{
  let fp = 0, top = 0; const M = 3000;
  for (let t = 0; t < M; t++) { let x = 200, y = 200, a = rnd() * 6.28; const p = [[x, y]], k = 40 + Math.floor(rnd() * 160), w = 0.2 + rnd() * 1.1; for (let i = 0; i < k; i++) { a += (rnd() - 0.5) * w * 2; x += Math.cos(a) * 9; y += Math.sin(a) * 9; p.push([x, y]); } const v = heartScore(p); top = Math.max(top, v); if (v >= HEART_OK) fp++; }
  ok(fp === 0, `でたらめな落書き ${M} 本で開かない`, `最高 ${top.toFixed(3)}`);
}

// ================================================================ 星の並びと回し方（duck.js）
ok(DUCK_P.length === 212 && DUCK_P.every((q) => q.length === 3 && q.every(Number.isFinite)), '星は 212 個の 3D 座標', DUCK_P.length);
ok(DUCK_EYE.length >= 1 && DUCK_EYE.every((i) => Number.isInteger(i) && i >= 0 && i < 212), '目の星がある', DUCK_EYE.length);
{ // 動画（cams.py の proj_np）と同じ投影か
  let worst = 0; for (const r of DUCK_REF) { const q = duckXY(r.az)[r.i]; worst = Math.max(worst, Math.abs(q[0] * DUCK_HPX - r.x), Math.abs(q[1] * DUCK_HPX - r.y)); }
  ok(DUCK_REF.length >= 12 && worst < 0.5, `投影が動画と一致（${DUCK_REF.length} 点）`, `ずれの最大 ${worst.toFixed(3)}px`);
}
{ // 向き: 正面はハート、真横はハートでない（左右・上下・正面と横の取り違えをここで落とす）
  const box = (P) => { const xs = P.map((q) => q[0]), ys = P.map((q) => q[1]); return { cx: (Math.min(...xs) + Math.max(...xs)) / 2, cy: (Math.min(...ys) + Math.max(...ys)) / 2, h: Math.max(...ys) - Math.min(...ys) }; };
  const norm = (P) => { const b = box(P); return P.map((q) => [(q[0] - b.cx) / b.h, (q[1] - b.cy) / b.h]); };
  const curve = norm(Array.from({ length: 400 }, (_, i) => { const t = (i / 400) * 2 * Math.PI; return [HX(t), HY(t)]; }));
  const near = (A, B) => A.reduce((a, p) => a + Math.min(...B.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))), 0) / A.length;
  const cham = (P) => { const S = norm(P); return (near(S, curve) + near(curve, S)) / 2; };
  const c0 = cham(duckXY(0)), c90 = cham(duckXY(90));
  ok(c0 < 0.03, '正面（0°）はハート', c0.toFixed(4)); ok(c90 > 0.08, '真横（90°）はハートでない', c90.toFixed(4));
  const b0 = box(duckXY(0)); ok(Math.abs(b0.h - 1) < 1e-6, '単位は正面のハートの高さ', b0.h.toFixed(6));
}
{ // 回し方: 動画 v4b と同じキー・単調
  const keys = [[0, 0], [0.20, 6], [0.367, 25], [0.50, 70], [0.80, 90], [1.5, 90], [-0.3, 0]];
  ok(keys.every(([t, a]) => Math.abs(orbitAz(t) - a) < 1e-6), '回し方のキー', keys.map(([t]) => orbitAz(t).toFixed(2)).join(' '));
  let mono = true; for (let t = 0; t < 0.8; t += 0.01) if (orbitAz(t + 0.01) < orbitAz(t) - 1e-9) mono = false;
  ok(mono, '回し方は 0〜0.8 秒で戻らない');
  let worst = 0; for (const [t, a] of DUCK_ORB_REF) worst = Math.max(worst, Math.abs(orbitAz(t) - a));
  ok(DUCK_ORB_REF.length >= 10 && worst < 0.01, `回し方が動画の tl.py と一致（${DUCK_ORB_REF.length} 点）`, `ずれの最大 ${worst.toFixed(4)}°`);
}
{ // 画面に収める: 正面のハートも、真横のアヒルも、4% の余白の内側
  let fails = []; let center = null;
  for (const [W, H] of [[390, 844], [1280, 720], [907, 510]]) {
    const m = Math.min(W, H);
    const boxes = { 中央: { x0: W / 2 - m * 0.25, y0: H / 2 - m * 0.25, x1: W / 2 + m * 0.25, y1: H / 2 + m * 0.25 }, 左上の隅: { x0: 2, y0: 2, x1: 2 + m * 0.3, y1: 2 + m * 0.3 }, 右下の隅: { x0: W - 2 - m * 0.3, y0: H - 2 - m * 0.3, x1: W - 2, y1: H - 2 }, 画面より大きい: { x0: -100, y0: -100, x1: W + 100, y1: H + 100 } };
    for (const [name, b] of Object.entries(boxes)) {
      const f = fitDuck(b, W, H);
      // 回る途中（45〜60°）は 0°・90° より左右に広がる。垂れ始めるまでに下がる分（duckSag）も下の余白に入れる
      const sag = typeof DK.duckSag === 'function' ? DK.duckSag(HD.open + HD.hold + HD.orb + HD.duck) * f.u : 0;
      for (let az = 0; az <= 90; az++) { const P = duckXY(az).map(([x, y]) => [f.ox + x * f.u, f.oy + y * f.u]); const xs = P.map((q) => q[0]), ys = P.map((q) => q[1]);
        if (Math.min(...xs) < 0.04 * W - 0.5 || Math.max(...xs) > 0.96 * W + 0.5 || Math.min(...ys) < 0.04 * H - 0.5 || Math.max(...ys) + sag > 0.96 * H + 0.5) { fails.push(`${W}x${H} ${name} ${az}°`); break; } }
      if (name === '中央' && W === 1280) { const P = duckXY(0).map(([x, y]) => [f.ox + x * f.u, f.oy + y * f.u]), ys = P.map((q) => q[1]), xs = P.map((q) => q[0]); center = { u: f.u, h: b.y1 - b.y0, dx: (Math.min(...xs) + Math.max(...xs)) / 2 - (b.x0 + b.x1) / 2, dy: (Math.min(...ys) + Math.max(...ys)) / 2 - (b.y0 + b.y1) / 2 }; }
    }
  }
  ok(typeof DK.duckSag === 'function' && Math.abs(DK.duckSag(2) - 0.02) < 1e-9, '垂れる量 duckSag(t) は 2t²/400（ハートの高さが単位）');
  ok(!fails.length, '縦長・横長・端・大きすぎでも、回る途中も垂れる分も画面に収まる', fails.join(', '));
  ok(center && Math.abs(center.u - center.h) < 1 && Math.hypot(center.dx, center.dy) < 1, '中央の中くらいのハートは、描いた大きさと位置のまま', center && `u ${center.u.toFixed(1)} 描いた高さ ${center.h} 中心のずれ ${Math.hypot(center.dx, center.dy).toFixed(2)}`);
}
ok(Math.abs(HD.open + HD.hold + HD.orb + HD.duck + HD.drop - 3.95) < 1e-9 && HD.orb === 0.80, '場面の長さ（合計 3.95 秒・回るのは 0.8 秒）');

{ // 星の明るさは、画面の更新の速さ（fps）で変わらない（全体の確認で、30fps で 0.3 倍・20fps 以下で見えないと分かった）
  // main.js の hdFx と同じ: 星 1 つにつき毎コマ 1 粒を置き、fx.update → 描く。寿命は duck.js の hdLife（止まっている場面）
  const C1 = PALETTES.meoto[0].map((v) => v * 2.6), C2 = PALETTES.meoto[1].map((v) => v * 0.9);
  const life = (dt) => (typeof DK.hdLife === 'function' ? DK.hdLife(dt, 0) : 0.05);
  const glow = (dt) => { const fx = createFx(4000), P = new Float32Array(4000 * 9), Q = new Float32Array(4000 * 9); let a = 0, n = 0;
    for (let f = 0; f < 240; f++) { fx.add(100, 100, 0, 0, life(dt), 2.6, 0, 0, C1, C2, 1.2); fx.update(dt); fx.fill(P, 4000, Q, 4000); if (f >= 120) { for (let i = 0; i < fx.count; i++) a += P[i * 9 + 7]; n++; } }
    return a / n; };
  const g60 = glow(1 / 60), rows = [144, 120, 90, 30, 24, 20].map((fps) => [fps, glow(Math.min(0.05, 1 / fps)) / g60]);
  ok(typeof DK.hdLife === 'function' && rows.every(([, r]) => r > 0.75 && r < 1.33), '星の明るさは 20〜144fps で 60fps の 0.75〜1.33 倍', rows.map(([f, r]) => `${f}fps ${r.toFixed(2)}`).join(' '));
}
console.log(bad ? `hanabi_duck_test: FAIL ${bad}` : 'hanabi_duck_test: ALL PASS'); process.exit(bad ? 1 : 0);
