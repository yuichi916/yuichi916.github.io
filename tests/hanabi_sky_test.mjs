// 題名の空の図鑑「横から見ると」: 組のデータ・投影・収め方・線の見た目の順番（sky.js・duck.js）
import { SKY, SKY_N, SKY_REF, skyById, nextSkin } from '../hanabi/sky.js';
import { DUCK_P, DUCK_HPX, DUCK_REF, duckXY, fitDuck, projXY, fitPair, duckSag, HD } from '../hanabi/duck.js';
let bad = 0; const ok = (c, m, i = '') => { if (!c) bad++; console.log((c ? 'OK  ' : 'NG  ') + m + (i !== '' ? '  ' + i : '')); };

// ---------------------------------------------------------------- 正面の形の型（_dev/sky/shapes.py の front_unit と同じ式。y 上）
const TAU = 2 * Math.PI, tl = (n) => Array.from({ length: n }, (_, i) => (i / n) * TAU);
const poly = (cs, n = 400) => { const P = [...cs, cs[0]], L = []; let s = 0; for (let i = 1; i < P.length; i++) { s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); L.push(s); }
  return Array.from({ length: n }, (_, k) => { const d = (k / n) * s; let i = L.findIndex((v) => v >= d); const a = i ? L[i - 1] : 0, u = (d - a) / (L[i] - a); return [P[i][0] + (P[i + 1][0] - P[i][0]) * u, P[i][1] + (P[i + 1][1] - P[i][1]) * u]; }); };
const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / (n - 1)) * Math.PI) / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
function frontUnit(id) {
  if (id === 'heart') return tl(1600).map((t) => [16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)]);
  if (id === 'circle') return tl(1600).map((t) => [Math.cos(t), Math.sin(t)]);
  if (id === 'drop') return tl(1600).map((t) => [Math.sin(t) * Math.sin(t / 2), Math.cos(t)]);
  if (id === 'square') return poly([[-1, -1], [1, -1], [1, 1], [-1, 1]]);
  if (id === 'tri') return poly([90, 210, 330].map((a) => [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]));
  if (id === 'moon') { const a0 = (50 * Math.PI) / 180, ex = Math.cos(a0), ey = Math.sin(a0), cx = ex - Math.sqrt(0.85 ** 2 - ey ** 2), b = (Math.atan2(ey, ex - cx) * 180) / Math.PI;
    return [...arc(0, 0, 1, 50, 310, 800), ...arc(cx, 0, 0.85, 360 - b, b, 800).slice(1, -1)]; }
  throw new Error(id);
}
// 外枠の中心を原点に、高さを 1 に（y は下向きにそろえる）
const norm = (P, flipY) => { const xs = P.map((q) => q[0]), ys = P.map((q) => (flipY ? -q[1] : q[1])), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), h = y1 - y0;
  return P.map((_, i) => [(xs[i] - (x0 + x1) / 2) / h, (ys[i] - (y0 + y1) / 2) / h]); };
const nnMean = (A, B) => A.reduce((s, a) => s + Math.min(...B.map((b) => Math.hypot(a[0] - b[0], a[1] - b[1]))), 0) / A.length;

// ---------------------------------------------------------------- 組の表
ok(SKY.length >= 3 && SKY.length <= 4 && SKY_N === SKY.length, `組は 3〜4（今は ${SKY.length}）`);
ok(SKY[0].id === 'heart' && SKY[0].P === DUCK_P && SKY[0].hpx === DUCK_HPX, '先頭はハート→アヒル（duck.js の星そのもの）');
ok(new Set(SKY.map((p) => p.id)).size === SKY.length, '組の id がすべて違う', SKY.map((p) => p.id).join(' '));
ok(SKY.every((p) => skyById(p.id) === p) && skyById('nai') === undefined, 'skyById');
ok(SKY.every((p) => p.ja && p.en && p.colors?.length === 2 && p.colors.every((c) => c.length === 3) && p.markColor?.length === 3), '組ごとに名前（日英）・2 色・印の色');
for (const p of SKY) {
  ok(p.P.length >= 150 && p.P.length <= 260, `${p.id}: 星は 150〜260 個`, p.P.length);
  const side = projXY(p.P, p.hpx, 90), mk = p.mark.map((i) => side[i]);
  let spread = 0; for (const a of mk) for (const b of mk) spread = Math.max(spread, Math.hypot(a[0] - b[0], a[1] - b[1]));
  ok(spread <= 0.1, `${p.id}: 光る印は 1 か所（印の星どうしが高さの 0.1 以内）`, `${mk.length} 個・広がり ${spread.toFixed(3)}`);
  const R = p.id === 'heart' ? DUCK_REF : SKY_REF[p.id]; let worst = 0;
  for (const r of R) { const q = projXY(p.P, p.hpx, r.az)[r.i]; worst = Math.max(worst, Math.hypot(q[0] * p.hpx - r.x, q[1] * p.hpx - r.y)); }
  ok(R && R.length >= 12 && worst < 0.5, `${p.id}: 写し方が _dev の cams.py と一致`, `${R?.length} 点・ずれの最大 ${worst.toFixed(3)}px`);
  const a0 = norm(projXY(p.P, p.hpx, 0), false), tp = norm(frontUnit(p.id), true).filter((_, i) => i % 4 === 0);
  const d = (nnMean(a0, tp) + nnMean(tp, a0)) / 2;
  ok(d < 0.035, `${p.id}: 正面（0°）はその形に見える`, `平均のずれ ${d.toFixed(4)}（高さが 1）`);
}

// ---------------------------------------------------------------- duck.js の広げ方（今のアヒルの答えが変わらない）
{
  let same = true; for (let az = 0; az <= 90; az += 5) { const a = duckXY(az), b = projXY(DUCK_P, DUCK_HPX, az); if (a.some((q, i) => q[0] !== b[i][0] || q[1] !== b[i][1])) same = false; }
  ok(same, 'duckXY(az) は projXY(DUCK_P, DUCK_HPX, az) と同じ');
  const box = { x0: 400, y0: 150, x1: 650, y1: 400 }, a = fitDuck(box, 1280, 720), b = fitPair(SKY[0], box, 1280, 720);
  ok(a.ox === b.ox && a.oy === b.oy && a.u === b.u, 'fitDuck は fitPair(ハートの組) と同じ');
}

// ---------------------------------------------------------------- 画面に収める（どの組も、回る途中も垂れる分も 4% の余白の内側）
{
  const fails = [], sagT = HD.open + HD.hold + HD.orb + HD.duck;
  for (const p of SKY) for (const [W, H] of [[390, 844], [1280, 720], [907, 510]]) {
    const m = Math.min(W, H);
    const boxes = { 中央: { x0: W / 2 - m * 0.25, y0: H / 2 - m * 0.25, x1: W / 2 + m * 0.25, y1: H / 2 + m * 0.25 }, 左上の隅: { x0: 2, y0: 2, x1: 2 + m * 0.3, y1: 2 + m * 0.3 },
      右下の隅: { x0: W - 2 - m * 0.3, y0: H - 2 - m * 0.3, x1: W - 2, y1: H - 2 }, 画面より大きい: { x0: -50, y0: -50, x1: W + 50, y1: H + 50 } };
    for (const [name, b] of Object.entries(boxes)) {
      const f = fitPair(p, b, W, H), sag = duckSag(sagT) * f.u;
      for (let az = 0; az <= 90; az++) { const P = projXY(p.P, p.hpx, az).map(([x, y]) => [f.ox + x * f.u, f.oy + y * f.u]); const xs = P.map((q) => q[0]), ys = P.map((q) => q[1]);
        if (Math.min(...xs) < 0.04 * W - 0.5 || Math.max(...xs) > 0.96 * W + 0.5 || Math.min(...ys) < 0.04 * H - 0.5 || Math.max(...ys) + sag > 0.96 * H + 0.5) { fails.push(`${p.id} ${W}x${H} ${name} ${az}°`); break; } }
    }
  }
  ok(!fails.length, 'どの組も、縦長・横長・端・大きすぎで、回る途中も垂れる分も画面に収まる', fails.join(', '));
}

// ---------------------------------------------------------------- 線の見た目の順番（金 → 虹 → 星空 → 金。開いているものだけ）
{
  const cases = [[['', false, false], ''], [['', true, false], 'niji'], [['niji', true, true], 'sora'], [['sora', true, true], ''], [['', false, true], 'sora'], [['niji', false, true], 'sora'], [['niji', true, false], ''], [['sora', true, false], '']];
  const got = cases.map(([a]) => nextSkin(...a));
  ok(cases.every(([, want], i) => got[i] === want), 'nextSkin の順番', got.map((g) => g || '金').join(' '));
}

console.log(bad ? `hanabi_sky_test: FAIL ${bad}` : 'hanabi_sky_test: ALL PASS'); process.exit(bad ? 1 : 0);
