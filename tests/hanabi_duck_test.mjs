// 題名の空のおまけ「横から見たハート」: ハートの判定（heartScore）
import { heartScore, HEART_OK, starScore } from '../hanabi/raku.js';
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

console.log(bad ? `hanabi_duck_test: FAIL ${bad}` : 'hanabi_duck_test: ALL PASS'); process.exit(bad ? 1 : 0);
