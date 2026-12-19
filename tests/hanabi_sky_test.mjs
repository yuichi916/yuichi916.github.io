// 題名の空の図鑑「横から見ると」: 組のデータ・投影・収め方・線の見た目の順番（sky.js・duck.js）
import { SKY, SKY_N, SKY_REF, skyById, nextSkin, celebratePlan } from '../hanabi/sky.js';
import { DUCK_P, DUCK_HPX, DUCK_REF, duckXY, fitDuck, projXY, fitPair, duckSag, HD } from '../hanabi/duck.js';
import { frontTpl, frontScore, skyMatch, FRONT_OK, SKY_MARGIN, heartScore, starScore, STAR_OK } from '../hanabi/raku.js';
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

// ================================================================ 正面の形の判定（raku.js の frontTpl・frontScore・skyMatch）
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const IDS = SKY.map((p) => p.id), C = (x, y) => [200 + 300 * x, 200 + 300 * y];
// 手書きの形: 正面の形（高さ 1・y 下）を、書き始め s（0〜1）から向き dir に、ゆがみ o で描く
function hand(id, s, dir, o = {}) {
  const L = norm(frontUnit(id), true), M = L.length, end = Math.round(120 * (o.part || 1) * (1 + (o.over || 0))), c = Math.cos(o.rot || 0), sn = Math.sin(o.rot || 0), p = [];
  for (let i = 0; i <= end; i++) { const q = L[((Math.round(s * M) + dir * Math.round((i * M) / 120)) % M + M) % M], x = q[0] * (o.sx || 1), y = q[1] * (o.sy || 1);
    p.push([200 + 300 * (x * c - y * sn) + (rnd() - 0.5) * (o.noise || 0), 200 + 300 * (x * sn + y * c) + (rnd() - 0.5) * (o.noise || 0)]); }
  return p;
}
const WARPS = (k) => [{}, { noise: 14 }, { sx: 1.3, noise: 8 }, { sy: 1.3, noise: 8 }, { rot: k % 2 ? -0.25 : 0.25, noise: 8 }, { over: 0.08, noise: 10 }];   // 行き過ぎは今のハートの検査と同じ 8%（15% は今のハートの判定でも開かない。ハートの判定は変えない）
{ // 受かる側と取り違え: 採った形ごとに 8 × 2 × 6 = 96 通り
  for (const id of IDS) {
    let n = 0, hit = 0, wrong = 0, mn = 1, worst = '';
    for (let s = 0; s < 8; s++) for (const dir of [1, -1]) WARPS(s).forEach((o, w) => { const m = skyMatch(hand(id, s / 8, dir, o), IDS); n++; if (m && m.id === id) { hit++; mn = Math.min(mn, m.score); } else { if (m) wrong++; if (!worst) worst = `書き始め ${s}/8 向き ${dir} ゆがみ ${w} → ${m ? m.id : 'なし'}`; } });
    ok(hit === n, `${id}: 手書き ${n} 通りを全部その形と見分ける`, `${hit}/${n} 最低 ${mn.toFixed(3)}（境目 ${FRONT_OK[id]}）${worst ? ' ' + worst : ''}`);
    ok(wrong === 0, `${id}: 別の形と取り違えない`, wrong);
  }
}
{ // 手で描いた丸のゆっくりした波: 3〜4 山・半径の 3〜4%（正弦の振れ幅）。書き始め・向き・縦横 0.9〜1.1・傾き ±0.15・行き過ぎ −3〜5%・手ぶれ ±3px（半径 150）
  // 上の 96 通りは細かい手ぶれだけで、ゆっくりした波が無かった（12/06 見直し: 境目 0.03 ではこういう丸の半分が開かなかった）。乱数は自前の種で回す（下の落書きの並びを変えない）
  const bumpy = (sd, k, amp) => { let s = sd; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const ph = r() * TAU, a0 = r() * TAU, d = r() < 0.5 ? 1 : -1, asp = 0.9 + r() * 0.2, rt = (r() - 0.5) * 0.3, ov = -0.03 + r() * 0.08, p = [];
    for (let i = 0; i <= 160; i++) { const u = i / 160, t = a0 + d * u * TAU * (1 + ov), rr = 1 + amp * Math.sin(k * u * TAU + ph), x = Math.cos(t) * rr * asp, y = Math.sin(t) * rr;
      p.push([400 + 150 * (x * Math.cos(rt) - y * Math.sin(rt)) + (r() - 0.5) * 6, 400 + 150 * (x * Math.sin(rt) + y * Math.cos(rt)) + (r() - 0.5) * 6]); }
    return p; };
  let n = 0, hit = 0; const miss = [];
  for (const k of [3, 4]) for (const amp of [0.03, 0.035, 0.04]) for (let sd = 1; sd <= 6; sd++) { const m = skyMatch(bumpy(sd, k, amp), IDS); n++; if (m?.id === 'circle') hit++; else if (miss.length < 4) miss.push(`${k} 山 ${amp} 種 ${sd} → ${m ? m.id : 'なし'}`); }
  ok(hit === n, `circle: ゆっくりした波（3〜4 山・半径の 3〜4%）のある手描きの丸 ${n} 通りを全部丸と見分ける`, `${hit}/${n}${miss.length ? ' ' + miss.join(', ') : ''}`);
}
{ // 書き終わりが書き始めを通り過ぎた丸（行き過ぎ 10〜20%）。丸を閉じるとき少し回り過ぎる人は多い（12/06 依頼主「はい」= 丸だけ線の終わりを切る）
  // 書き始め・向き・縦横 0.9〜1.1・傾き ±0.15・手ぶれ ±3px（半径 150）。乱数は自前の種
  const over = (sd, ov) => { let s = sd * 7919; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const a0 = r() * TAU, d = r() < 0.5 ? 1 : -1, asp = 0.9 + r() * 0.2, rt = (r() - 0.5) * 0.3, p = [];
    for (let i = 0; i <= 170; i++) { const t = a0 + d * (i / 170) * TAU * (1 + ov), x = Math.cos(t) * asp, y = Math.sin(t);
      p.push([400 + 150 * (x * Math.cos(rt) - y * Math.sin(rt)) + (r() - 0.5) * 6, 400 + 150 * (x * Math.sin(rt) + y * Math.cos(rt)) + (r() - 0.5) * 6]); }
    return p; };
  let n = 0, hit = 0; const miss = [];
  for (const ov of [0.1, 0.12, 0.15, 0.2]) for (let sd = 1; sd <= 8; sd++) { const m = skyMatch(over(sd, ov), IDS); n++; if (m?.id === 'circle') hit++; else if (miss.length < 4) miss.push(`行き過ぎ ${ov} 種 ${sd} → ${m ? m.id : 'なし'}`); }
  ok(hit === n, `circle: 書き終わりが 10〜20% 行き過ぎた丸 ${n} 通りを全部丸と見分ける`, `${hit}/${n}${miss.length ? ' ' + miss.join(', ') : ''}`);
  // 切っても渦は丸にならない: 1.25〜1.5 周で半径が半分まで縮む（または広がる）渦
  const Cs = (x, y) => [400 + 150 * x, 400 + 150 * y], wh = [];
  for (const turns of [1.25, 1.35, 1.5]) for (const out of [false, true]) {
    const p = Array.from({ length: 200 }, (_, i) => { const u = i / 199, rr = out ? 0.5 + 0.5 * u : 1 - 0.5 * u, t = u * turns * TAU; return Cs(rr * Math.cos(t), rr * Math.sin(t)); });
    const m = skyMatch(p, IDS); if (m) wh.push(`${turns} 周${out ? '（外へ）' : ''}→${m.id} ${m.score.toFixed(3)}`); }
  ok(!wh.length, 'circle: 半径が半分まで変わる 1.25〜1.5 周の渦は、線の終わりを切っても開かない', wh.join(', '));
}
{ // 角の丸い三角（手で描くと角が丸くなる）: 角を半径 r（辺の 0〜8%）の弧で丸める × 傾き ±0.2 × 書き始め 6 × 向き 2 × 手ぶれ ±4px。12/19 年越しの組
  // 乱数は自前の種で回す（下の落書きの並びを変えない）。辺の 10% より丸いと何も開かない（しずくにも化けない）ことも見る
  if (IDS.includes('tri')) {
    let sd = 4242; const r2 = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
    const roundTri = (r, rot) => { const V = [90, 210, 330].map((a) => [Math.cos((a * Math.PI) / 180 + rot), -Math.sin((a * Math.PI) / 180 + rot)]), side = Math.hypot(V[1][0] - V[0][0], V[1][1] - V[0][1]), R = r * side, d = R * Math.sqrt(3), p = [];
      for (let i = 0; i < 3; i++) { const P = V[i], A = V[(i + 2) % 3], B = V[(i + 1) % 3], ua = [(A[0] - P[0]) / side, (A[1] - P[1]) / side], ub = [(B[0] - P[0]) / side, (B[1] - P[1]) / side];
        const t1 = [P[0] + ua[0] * d, P[1] + ua[1] * d], t2 = [P[0] + ub[0] * d, P[1] + ub[1] * d], bis = [ua[0] + ub[0], ua[1] + ub[1]], bl = Math.hypot(...bis), Cc = [P[0] + (bis[0] / bl) * 2 * R, P[1] + (bis[1] / bl) * 2 * R];
        const a1 = Math.atan2(t1[1] - Cc[1], t1[0] - Cc[0]); let da = Math.atan2(t2[1] - Cc[1], t2[0] - Cc[0]) - a1; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
        if (R > 0) for (let k = 0; k <= 8; k++) { const a = a1 + (da * k) / 8; p.push([Cc[0] + R * Math.cos(a), Cc[1] + R * Math.sin(a)]); } else p.push(P);
        const N = V[(i + 1) % 3], e = [N[0] + ((P[0] - N[0]) / side) * d, N[1] + ((P[1] - N[1]) / side) * d];
        for (let k = 1; k < 10; k++) p.push([t2[0] + ((e[0] - t2[0]) * k) / 10, t2[1] + ((e[1] - t2[1]) * k) / 10]); }
      return p; };
    const draw = (r, rot, st, dir) => { let V = roundTri(r, rot); if (dir < 0) V = V.reverse(); const off = Math.floor((st / 6) * V.length), W = [...V.slice(off), ...V.slice(0, off), V[off]];
      return W.map(([x, y]) => [300 + 150 * x + (r2() - 0.5) * 8, 300 + 150 * y + (r2() - 0.5) * 8]); };
    let n = 0, hit = 0; const miss = [];
    for (const r of [0, 0.03, 0.06, 0.08]) for (const rot of [-0.2, 0, 0.2]) for (let st = 0; st < 6; st++) for (const dir of [1, -1]) {
      const m = skyMatch(draw(r, rot, st, dir), IDS); n++; if (m?.id === 'tri') hit++; else if (miss.length < 4) miss.push(`丸み ${r} 傾き ${rot} 書き始め ${st} 向き ${dir} → ${m ? m.id : 'なし'}`); }
    ok(hit === n, `tri: 角の丸い三角（丸みは辺の 0〜8%）${n} 通りを全部三角と見分ける`, `${hit}/${n}${miss.length ? ' ' + miss.join(', ') : ''}`);
    const odd = []; for (const r of [0.12, 0.15]) { const m = skyMatch(draw(r, 0, 0, 1), IDS); if (m && m.id !== 'tri') odd.push(`丸み ${r} → ${m.id}`); }
    ok(!odd.length, 'tri: もっと丸い三角は、三角以外の組に化けない', odd.join(', '));
  }
}
{ // ハートの判定は今までと同じ
  let same = true; for (let s = 0; s < 8; s++) for (const dir of [1, -1]) for (const o of WARPS(s)) { const p = hand('heart', s / 8, dir, o); if (frontScore(p, 'heart') !== heartScore(p)) same = false; }
  ok(same, "frontScore(pts, 'heart') は heartScore(pts) と同じ");
  ok(IDS.every((id) => { const t = frontTpl(id), xs = t.map((q) => q[0]), ys = t.map((q) => q[1]); return t.length >= 32 && Math.abs(Math.max(...ys) - Math.min(...ys) - 1) < 0.02 && Math.abs((Math.max(...xs) + Math.min(...xs)) / 2) < 0.02 && Math.abs((Math.max(...ys) + Math.min(...ys)) / 2) < 0.02; }), 'frontTpl: 中心 0・高さ 1 の閉じた線');
  ok(IDS.every((id) => FRONT_OK[id] > 0 && FRONT_OK[id] < 1) && SKY_MARGIN > 0 && FRONT_OK.heart === 0.84, 'FRONT_OK（ハートは HEART_OK のまま）と SKY_MARGIN');
}
{ // 開かない側
  const path = (f, m = 120) => Array.from({ length: m + 1 }, (_, i) => f(i / m)), Cp = (x, y) => [200 + 150 * x, 200 + 150 * y];
  const poly = (v, cl = 1) => { const p = []; const k = v.length - (cl ? 0 : 1); for (let i = 0; i < k; i++) { const a = v[i], b = v[(i + 1) % v.length]; for (let u = 0; u < 1; u += 0.05) p.push(Cp(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)); } if (cl) p.push(Cp(...v[0])); return p; };
  const rg = (n0, r = 1) => Array.from({ length: n0 }, (_, i) => [Math.cos(-1.57 + (i * 6.2832) / n0) * r, Math.sin(-1.57 + (i * 6.2832) / n0) * r]);
  const raku14 = { 丸: path((u) => Cp(Math.cos(u * 6.283), Math.sin(u * 6.283))), 二重丸: path((u) => Cp(Math.cos(u * 12.566), Math.sin(u * 12.566))), 渦: path((u) => Cp(u * Math.cos(u * 18), u * Math.sin(u * 18))), 八の字: path((u) => Cp(Math.sin(u * 6.283), Math.sin(u * 12.566) / 2)), 三角: poly(rg(3)), 四角: poly(rg(4)), 五角: poly(rg(5)), 六角: poly(rg(6)), 家の輪郭: poly([[0, 1], [0, 0], [0.5, -0.6], [1, 0], [1, 1]]), ハート: path((u) => { const t = u * 6.283; return Cp((16 * Math.sin(t) ** 3) / 17, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17); }), 三つ輪: path((u) => Cp(Math.cos(u * 6.283) * (0.6 + 0.4 * Math.cos(u * 18.85)), Math.sin(u * 6.283) * (0.6 + 0.4 * Math.cos(u * 18.85)))), とげとげ星の輪郭: poly(rg(5).flatMap((p, i) => [p, [Math.cos(-1.57 + 0.628 + i * 1.2566) * 0.4, Math.sin(-1.57 + 0.628 + i * 1.2566) * 0.4]])), ぎざぎざ: poly([[-1, 0], [-0.6, -1], [-0.2, 1], [0.2, -1], [0.6, 1], [1, 0]], 0), 七芒星: poly([0, 3, 6, 2, 5, 1, 4].map((i) => rg(7)[i])) };
  const ADOPT = { heart: 'ハート', circle: '丸', tri: '三角' };   // 採った形と同じもの（14 形のうち）は除く
  const no = Object.fromEntries(Object.entries(raku14).filter(([k]) => !Object.entries(ADOPT).some(([id, name]) => name === k && IDS.includes(id))));
  for (const id of ['heart', 'circle', 'drop', 'square', 'tri', 'moon'].filter((x) => !IDS.includes(x))) no[`採らなかった候補: ${id}`] = hand(id, 0, 1);
  for (const id of IDS) { no[`${id} を半分でやめた`] = hand(id, 0, 1, { part: 0.5 }); no[`${id} を半分でやめた（逆向き）`] = hand(id, 0.5, -1, { part: 0.5 }); }
  no['丸を 2 周'] = path((u) => Cp(Math.cos(u * 12.566), Math.sin(u * 12.566)), 240); no['渦（外から）'] = path((u) => Cp((1 - u) * Math.cos(u * 18), (1 - u) * Math.sin(u * 18)));
  no['ジグザグ'] = poly([[-1, 0.5], [-0.5, -0.5], [0, 0.5], [0.5, -0.5], [1, 0.5]], 0); no['まっすぐな線'] = path((u) => Cp(-1 + 2 * u, 0.1 * u));
  const opened = Object.entries(no).map(([k, p]) => [k, skyMatch(p, IDS)]).filter(([, m]) => m);
  ok(!opened.length, `開かない形 ${Object.keys(no).length} 個で、どの組も開かない`, opened.map(([k, m]) => `${k}→${m.id} ${m.score.toFixed(3)}`).join(', '));
  // 星の 90 通り（hanabi_raku_test.mjs と同じ作り）: どの組も開かず、落書き帳は今までどおり開く
  const star = (s, dir, o = {}) => { const v = Array.from({ length: 5 }, (_, i) => [Math.cos(-Math.PI / 2 + i * 1.2566 + (o.rot || 0)) * (o.sx || 1), Math.sin(-Math.PI / 2 + i * 1.2566 + (o.rot || 0)) * (o.sy || 1)]), p = []; for (let i = 0; i < 5; i++) { const a = v[(s + i * dir) % 5], b = v[(s + (i + 1) * dir) % 5]; for (let u = 0; u < 1; u += 0.06) p.push([200 + 150 * (a[0] + (b[0] - a[0]) * u) + (rnd() - 0.5) * (o.noise || 0), 200 + 150 * (a[1] + (b[1] - a[1]) * u) + (rnd() - 0.5) * (o.noise || 0)]); } p.push([200 + 150 * v[s][0] + (o.gap || 0), 200 + 150 * v[s][1] + (o.gap || 0)]);
    return o.smooth ? p.map((_, i) => { const a = p.slice(Math.max(0, i - 2), i + 3); return [a.reduce((x, q) => x + q[0], 0) / a.length, a.reduce((x, q) => x + q[1], 0) / a.length]; }) : p; };
  let n = 0, clean = 0, starOk = 0;
  for (let s = 0; s < 5; s++) for (const d of [2, 3]) for (const o of [{}, { noise: 14 }, { noise: 22, smooth: 1 }, { rot: 0.25, noise: 12 }, { rot: -0.3, noise: 12, smooth: 1 }, { sx: 1.3, noise: 12 }, { sy: 1.35, noise: 12, smooth: 1 }, { gap: 45, noise: 14 }, { gap: -40, noise: 10, smooth: 1 }]) { const p = star(s, d, o); n++; if (!skyMatch(p, IDS)) clean++; if (starScore(p) >= STAR_OK) starOk++; }
  ok(clean === n && starOk === n, `星 ${n} 通りはどの組も開かず、落書き帳は今までどおり開く`, `${clean}/${n}・${starOk}/${n}`);
  // でたらめな落書き
  let fp = 0; const fps = [];
  for (let t = 0; t < 3000; t++) { let x = 200, y = 200, a = rnd() * 6.28; const p = [[x, y]], k = 40 + Math.floor(rnd() * 160), w = 0.2 + rnd() * 1.1; for (let i = 0; i < k; i++) { a += (rnd() - 0.5) * w * 2; x += Math.cos(a) * 9; y += Math.sin(a) * 9; p.push([x, y]); } const m = skyMatch(p, IDS); if (m) { fp++; if (fps.length < 4) fps.push(`${m.id} ${m.score.toFixed(3)}`); } }
  ok(fp === 0, 'でたらめな落書き 3000 本で、どの組も開かない', fps.join(', '));
}

// ---------------------------------------------------------------- 祝いの花火に混ぜる形（大一番の 40 発のうち何発目か）
{
  ok(Array.isArray(celebratePlan([], 40, false)) && celebratePlan([], 40, false).length === 0, '見つけた組が無ければ空の列');
  const ids = ['heart', 'circle', 'drop'];
  for (const low of [false, true]) {
    const p = celebratePlan(ids, 40, low), at = p.map((e) => e.at);
    ok(p.length === 3 && new Set(at).size === 3 && at.every((a) => Number.isInteger(a) && a >= 0 && a <= 39), `3 組 → 3 発・番は重ならず 0〜39（lowEnd ${low}）`, JSON.stringify(p));
    ok(JSON.stringify(p.map((e) => e.id).sort()) === JSON.stringify([...ids].sort()), `見つけた組が 1 つずつ（lowEnd ${low}）`);
    if (!low) ok(at.some((a) => a < 20) && at.some((a) => a >= 20), '前半と後半に散らす', at.join(','));
  }
  const one = celebratePlan(['circle'], 40, false);
  ok(one.length === 1 && one[0].id === 'circle' && one[0].at >= 0 && one[0].at <= 39, '1 組なら 1 発', JSON.stringify(one));
}

console.log(bad ? `hanabi_sky_test: FAIL ${bad}` : 'hanabi_sky_test: ALL PASS'); process.exit(bad ? 1 : 0);
