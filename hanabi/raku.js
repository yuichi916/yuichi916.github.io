// 一筆花火 2 — 隠しモード「コンの落書き帳」
// 題名の空に星をひと筆で描くと開く。難しい一筆書き 10 枚。ここは形と判定だけ（画面は main.js）
// 2026-11-25 依頼主「タイトル画面でも線を引けるようにしたい。特定の線を引いたら隠しモードで難しい一筆書きに挑戦してボーナス。やり方はクリア後にヒント」

const ring = (n, r = 1, a0 = -Math.PI / 2) => Array.from({ length: n }, (_, i) => [r * Math.cos(a0 + (i * 2 * Math.PI) / n), r * Math.sin(a0 + (i * 2 * Math.PI) / n)]);
const cyc = (n, step = 1, o = 0) => Array.from({ length: n }, (_, i) => [o + i, o + ((i + step) % n)]);
// 三角の格子（一辺 m）
function uroko(m) {
  const n = [], id = {}, e = [];
  for (let r = 0; r <= m; r++) for (let c = 0; c <= r; c++) { id[r + ',' + c] = n.length; n.push([c - r / 2, r * 0.866]); }
  for (let r = 1; r <= m; r++) for (let c = 0; c <= r; c++) {
    if (c < r) e.push([id[r + ',' + c], id[r + ',' + (c + 1)]]);
    if (c < r) e.push([id[(r - 1) + ',' + c], id[r + ',' + c]]);
    if (c > 0) e.push([id[(r - 1) + ',' + (c - 1)], id[r + ',' + c]]);
  }
  return { n, e };
}
const all = (n) => { const e = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) e.push([i, j]); return e; };

// 10 枚。n=点・e=線（点の番号の組）・d=一方通行（線の番号: 1 は 1 つ目の点→2 つ目、-1 は逆）・m=二度なぞる二重線・s=書き切れる順（お手本）
// でたらめに進んで書き切れる割合は 73% → 1% と、だんだん難しくなる（置き方は探して決めた。tests/hanabi_raku_test.mjs が検査）
export const RAKU = [
  { id: 'chochin', ja: '提灯', en: 'Lantern', n: [[1, 0], [0, 0.9], [2, 0.9], [0, 2.1], [2, 2.1], [1, 3]], e: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [3, 5], [4, 5], [1, 4], [2, 3]], d: {}, m: [], s: [4, 5, 3, 4, 2, 0, 1, 2, 3, 1, 4] },
  { id: 'kingyo', ja: '金魚', en: 'Goldfish', n: [[0, 1.5], [1.4, 0.4], [1.4, 2.6], [2.9, 1.5], [4.2, 0.4], [4.2, 2.6], [3.75, 1.5], [2.05, 1.5]], e: [[0, 1], [1, 3], [3, 2], [2, 0], [3, 4], [4, 6], [6, 5], [5, 3], [1, 2], [1, 7], [2, 7], [7, 3]], d: { 0: 1, 3: 1 }, m: [], s: [3, 2, 7, 3, 4, 6, 5, 3, 1, 2, 0, 1, 7] },
  { id: 'kitsune', ja: '狐の面', en: 'Fox Mask', n: [[0, 0], [1, 0.95], [2.2, 0.95], [3.2, 0], [3.3, 2.1], [1.6, 3.6], [-0.1, 2.1], [1.6, 2.35]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [1, 6], [2, 4], [6, 7], [4, 7], [1, 7], [2, 7]], d: { 1: 1, 10: 1 }, m: [6], s: [0, 6, 0, 1, 2, 4, 5, 6, 7, 2, 3, 4, 7, 1, 6] },
  { id: 'yae', ja: '八つの花火', en: 'Eight Fireworks', n: ring(8), e: [...cyc(8), ...cyc(8, 3)], d: { 3: 1, 4: 1, 6: -1, 8: 1, 9: 1 }, m: [], s: [6, 5, 0, 3, 4, 7, 6, 1, 0, 7, 2, 1, 4, 5, 2, 3, 6] },
  { id: 'uroko', ja: '鱗', en: 'Scales', ...uroko(3), d: { 0: -1, 1: -1, 3: 1, 4: 1, 14: -1 }, m: [10], s: [3, 4, 5, 2, 1, 0, 2, 4, 8, 5, 9, 8, 7, 4, 1, 3, 6, 3, 7, 6] },
  { id: 'kagome', ja: '籠目', en: 'Basket Star', n: [...ring(6), ...ring(6, 0.5774, -Math.PI / 3)], e: [...Array.from({ length: 6 }, (_, i) => [[i, 6 + i], [i, 6 + ((i + 5) % 6)], [6 + i, 6 + ((i + 1) % 6)]]).flat()], d: { 2: -1, 5: 1, 6: -1, 7: 1, 9: -1, 14: -1 }, m: [11], s: [9, 4, 10, 9, 3, 8, 2, 7, 6, 1, 7, 8, 9, 10, 5, 11, 0, 6, 11, 10] },
  { id: 'sakura', ja: '桜', en: 'Cherry Blossom', n: [...ring(5, 0.5), ...ring(5, 1, -Math.PI / 2 + Math.PI / 5)], e: [...Array.from({ length: 5 }, (_, i) => [[i, 5 + i], [i, 5 + ((i + 4) % 5)]]).flat(), ...cyc(5), ...cyc(5, 2)], d: { 0: 1, 4: 1, 5: 1, 11: 1, 13: 1, 16: -1, 17: -1 }, m: [3], s: [1, 2, 7, 3, 1, 0, 4, 2, 6, 1, 4, 9, 0, 3, 4, 8, 3, 2, 0, 5, 1, 5] },
  { id: 'kumo', ja: '蜘蛛の巣', en: 'Spider Web', n: [[0, 0], ...ring(6, 0.5), ...ring(6, 1)], e: [...Array.from({ length: 6 }, (_, i) => [[0, 1 + i], [1 + i, 7 + i], [1 + i, 1 + ((i + 1) % 6)]]).flat(), [7, 8], [9, 10], [11, 12]], d: { 2: 1, 4: -1, 5: 1, 10: 1, 12: 1, 16: -1, 17: 1, 20: 1 }, m: [15], s: [6, 0, 1, 7, 8, 2, 0, 5, 6, 1, 2, 3, 4, 10, 9, 3, 0, 4, 5, 11, 12, 6, 0] },
  { id: 'shichiyo', ja: '七曜', en: 'Seven Lights', n: ring(7), e: all(7), d: { 0: -1, 1: 1, 10: -1, 13: 1, 14: -1, 15: 1, 18: 1, 19: -1 }, m: [4, 9], s: [1, 4, 5, 1, 5, 6, 2, 1, 3, 6, 4, 2, 3, 4, 0, 5, 0, 2, 5, 3, 0, 6, 1, 0] },
  { id: 'ouroko', ja: '大鱗', en: 'Great Scales', ...uroko(4), d: { 0: 1, 3: -1, 4: -1, 8: -1, 9: 1, 10: 1, 19: -1, 20: 1, 22: 1, 23: 1, 26: 1 }, m: [1, 7], s: [4, 7, 11, 12, 13, 14, 9, 8, 12, 7, 8, 5, 2, 4, 1, 4, 5, 9, 13, 8, 4, 3, 6, 11, 10, 6, 7, 3, 1, 2, 0, 1, 0] },
];
export const RAKU_N = RAKU.length;
// 支度金: ★ の数ごとの小判。ためておき、ふつうの祭りの初めに 1 回 12 枚まで受け取る（残りはその次の祭りへ）
export const RAKU_COIN = [0, 2, 4, 6], PURSE_MAX = 12;
export const rakuStars = (fails, demo) => (demo ? 1 : fails === 0 ? 3 : fails <= 2 ? 2 : 1);

export const passes = (fig) => fig.e.map((_, i) => (fig.m.includes(i) ? 2 : 1));
export const total = (fig) => fig.e.length + fig.m.length;
export const degrees = (fig) => { const c = passes(fig), d = fig.n.map(() => 0); fig.e.forEach(([a, b], i) => { d[a] += c[i]; d[b] += c[i]; }); return d; };
// いまの点から j へ進む線。-1: 線が無い / -2: もうなぞった / -3: 矢印が逆
export function edgeTo(fig, left, v, j) {
  let has = -1;
  for (let i = 0; i < fig.e.length; i++) {
    const [a, b] = fig.e[i], fwd = a === v && b === j; if (!fwd && !(b === v && a === j)) continue;
    if (!left[i]) { has = has === -3 ? -3 : -2; continue; }
    const d = fig.d[i] || 0; if ((d === 1 && !fwd) || (d === -1 && fwd)) { has = -3; continue; }
    return i;
  }
  return has;
}
// 順（点の列）どおりに全部なぞれるか
export function checkPath(fig, p) {
  const left = passes(fig);
  for (let k = 1; k < p.length; k++) { const i = edgeTo(fig, left, p[k - 1], p[k]); if (i < 0) return false; left[i]--; }
  return left.every((x) => x === 0);
}
// 火の速さ: 図形の長さに合わせて、書き切るまでの持ち時間（秒）を決める
export const rakuTime = (fig) => 7 + total(fig) * 0.85;

// ---------------------------------------------------------------- 星をひと筆で描いたか
const N = 64;
function resample(p) {
  let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  if (!(L > 0)) return null; const step = L / (N - 1), out = [p[0].slice()]; let acc = 0, prev = p[0];
  for (let i = 1; i < p.length; i++) {
    let cur = p[i], d = Math.hypot(cur[0] - prev[0], cur[1] - prev[1]);
    while (acc + d >= step && d > 0) { const u = (step - acc) / d, q = [prev[0] + (cur[0] - prev[0]) * u, prev[1] + (cur[1] - prev[1]) * u]; out.push(q); prev = q; d = Math.hypot(cur[0] - prev[0], cur[1] - prev[1]); acc = 0; if (out.length > N + 2) break; }
    acc += d; prev = cur;
  }
  while (out.length < N) out.push(p[p.length - 1].slice());
  return out.slice(0, N);
}
function fitBox(p) { // 中心と大きさをそろえる（縦横の伸びは 1.8 倍まで許す）
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = x1 - x0, h = y1 - y0;
  if (!(w > 0 && h > 0) || w / h > 1.8 || h / w > 1.8) return null;
  const cx = p.reduce((a, q) => a + q[0], 0) / p.length, cy = p.reduce((a, q) => a + q[1], 0) / p.length;
  return p.map((q) => [(q[0] - cx) / w, (q[1] - cy) / h]);
}
const rot = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return p.map(([x, y]) => [x * c - y * s, x * s + y * c]); };
const STAR = (() => { const t = [], v = ring(5); for (let s = 0; s < 5; s++) for (const dir of [2, 3]) { const o = []; for (let i = 0; i <= 5; i++) o.push(v[(s + i * dir) % 5]); t.push(resample(o)); } return t; })();
export function starScore(pts) {
  if (!pts || pts.length < 12) return 0;
  const p = resample(pts); if (!p) return 0;
  const size = Math.max(Math.max(...p.map((q) => q[0])) - Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1])) - Math.min(...p.map((q) => q[1])));
  if (Math.hypot(p[0][0] - p[N - 1][0], p[0][1] - p[N - 1][1]) > size * 0.42) return 0; // 書き出しへ戻っていない
  // 回った角度の合計（五芒星は 2 周分）
  let turn = 0; for (let i = 3; i < N - 3; i += 3) { const a = Math.atan2(p[i][1] - p[i - 3][1], p[i][0] - p[i - 3][0]), b = Math.atan2(p[i + 3 < N ? i + 3 : N - 1][1] - p[i][1], p[i + 3 < N ? i + 3 : N - 1][0] - p[i][0]); let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; turn += d; }
  turn = Math.abs(turn) * 180 / Math.PI; if (turn < 380 || turn > 900) return 0;
  const b = fitBox(p); if (!b) return 0;
  let best = 9; for (const t of STAR) for (let a = -0.5; a <= 0.5; a += 0.1) { const q = fitBox(rot(t, a)); if (!q) continue; let s = 0; for (let i = 0; i < N; i++) s += Math.hypot(b[i][0] - q[i][0], b[i][1] - q[i][1]); best = Math.min(best, s / N); }
  return Math.max(0, 1 - best / 0.7071);
}
export const STAR_OK = 0.78, STAR_NEAR = 0.64;

// ---------------------------------------------------------------- ハートをひと筆で描いたか（題名の空のおまけ「横から見たハート」）
// 型は sim.js の SHAPES.heart と同じ式（t=0 が上のくぼみ）。閉じた線なので、書き始めのずれは輪をずらして合わせる
const HEART = resample(Array.from({ length: 121 }, (_, i) => { const t = (i / 120) * 2 * Math.PI; return [(16 * Math.sin(t) ** 3) / 17, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17]; })).slice(0, N - 1);
export function heartScore(pts) {
  if (!pts || pts.length < 12) return 0;
  const p = resample(pts); if (!p) return 0;
  const size = Math.max(Math.max(...p.map((q) => q[0])) - Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1])) - Math.min(...p.map((q) => q[1])));
  if (Math.hypot(p[0][0] - p[N - 1][0], p[0][1] - p[N - 1][1]) > size * 0.42) return 0; // 書き出しへ戻っていない
  // 何周したか: 絵の重心から見て、線が回った角度を輪として一周ぶん足す。ハートは一周、星は二周
  // （線の向きの曲がりで数えると、くぼみの尖りから書き始めたとき折り返しの向きが揺れて 0°や 720°になる）
  const ring0 = p.slice(0, N - 1), M = ring0.length, gx = ring0.reduce((a, q) => a + q[0], 0) / M, gy = ring0.reduce((a, q) => a + q[1], 0) / M;
  let turn = 0; for (let i = 0; i < M; i++) { const a = ring0[i], c = ring0[(i + 1) % M]; let d = Math.atan2(c[1] - gy, c[0] - gx) - Math.atan2(a[1] - gy, a[0] - gx); while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; turn += d; }
  turn = Math.abs(turn) * 180 / Math.PI; if (turn < 300 || turn > 420) return 0;
  const b = fitBox(ring0); if (!b) return 0;
  let best = 9, at = 0, bdir = 1;
  for (let a = -0.35; a <= 0.351; a += 0.07) {
    const q = fitBox(rot(HEART, a)); if (!q) continue;
    for (const dir of [1, -1]) for (let sh = 0; sh < M; sh++) {
      let s = 0; for (let i = 0; i < M && s < best * M; i++) { const j = (sh + dir * i + M * 2) % M; s += Math.hypot(b[j][0] - q[i][0], b[j][1] - q[i][1]); }
      if (s / M < best) { best = s / M; at = sh; bdir = dir; }
    }
  }
  // 上のくぼみ: 型の t=0 に当たる所が横の真ん中にあり、両側のふくらみの頂より下がっていること（四角・六角・▽・しずく形・丸と分ける）
  const yAt = (k) => b[((at + k) % M + M) % M][1], hi = (k0, k1) => { let m = 9; for (let k = k0; k <= k1; k++) m = Math.min(m, yAt(k)); return m; };
  let notch = -9; for (let k = -2; k <= 2; k++) notch = Math.max(notch, yAt(k));
  if (Math.abs(b[at][0]) > 0.2 || notch - hi(3, 18) < 0.08 || notch - hi(-18, -3) < 0.08) return 0;
  // 下のとがり: 型の t=π に当たる所が、横の真ん中で、いちばん下にあること
  const ti = at + bdir * Math.round(M / 2), low = Math.max(...b.map((q) => q[1])); let tip = -9, tx = 0; for (let k = -3; k <= 3; k++) { const q = b[((ti + k) % M + M) % M]; if (q[1] > tip) { tip = q[1]; tx = q[0]; } }
  if (low - tip > 0.06 || Math.abs(tx) > 0.25) return 0;
  return Math.max(0, 1 - best / 0.7071);
}
export const HEART_OK = 0.84; // 検査: 崩したハート 208 通りの最低 0.865・でたらめな閉じた落書きの最高 0.820 の間

// ---------------------------------------------------------------- 正面の形の判定の表（題名の空の図鑑「横から見ると」。組は sky.js）
// 型は _dev/sky/shapes.py の front_unit と同じ式を、画面の向き（y 下）・中心 0・高さ 1 にしたもの。図鑑の影にも使う
const TAU = 2 * Math.PI, deg = (a) => [Math.cos((a * Math.PI) / 180), -Math.sin((a * Math.PI) / 180)];
const FRONT_F = {
  heart: () => Array.from({ length: 241 }, (_, i) => { const t = (i / 240) * TAU; return [16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; }),
  circle: () => Array.from({ length: 241 }, (_, i) => { const t = (i / 240) * TAU; return [Math.cos(t), Math.sin(t)]; }),
  drop: () => Array.from({ length: 241 }, (_, i) => { const t = (i / 240) * TAU; return [Math.sin(t) * Math.sin(t / 2), -Math.cos(t)]; }),   // 上がとがる。t=0 がとがり
  square: () => [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]],
  tri: () => [deg(90), deg(210), deg(330), deg(90)],
  moon: () => { const a0 = (50 * Math.PI) / 180, ex = Math.cos(a0), ey = Math.sin(a0), cx = ex - Math.sqrt(0.85 ** 2 - ey ** 2), b = Math.atan2(ey, ex - cx);
    const o = []; for (let i = 0; i <= 60; i++) { const a = a0 + ((TAU - 2 * a0) * i) / 60; o.push([Math.cos(a), -Math.sin(a)]); }
    for (let i = 1; i < 60; i++) { const a = TAU - b + ((2 * b - TAU) * i) / 60; o.push([cx + 0.85 * Math.cos(a), -0.85 * Math.sin(a)]); } o.push(o[0]); return o; },
};
const TPL = {};
export function frontTpl(id) {
  if (TPL[id]) return TPL[id]; const f = FRONT_F[id]; if (!f) return null;
  const r = resample(f()).slice(0, N - 1), xs = r.map((q) => q[0]), ys = r.map((q) => q[1]), h = Math.max(...ys) - Math.min(...ys), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  return (TPL[id] = r.map(([x, y]) => [(x - cx) / h, (y - cy) / h]));
}
// 閉じた一周の線か（heartScore と同じ物差し）。一周なら書き始めの点を除いた輪を返す
function oneRing(pts) {
  if (!pts || pts.length < 12) return null;
  const p = resample(pts); if (!p) return null;
  const size = Math.max(Math.max(...p.map((q) => q[0])) - Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1])) - Math.min(...p.map((q) => q[1])));
  if (Math.hypot(p[0][0] - p[N - 1][0], p[0][1] - p[N - 1][1]) > size * 0.42) return null;
  const ring0 = p.slice(0, N - 1), M = ring0.length, gx = ring0.reduce((a, q) => a + q[0], 0) / M, gy = ring0.reduce((a, q) => a + q[1], 0) / M;
  let turn = 0; for (let i = 0; i < M; i++) { const a = ring0[i], c = ring0[(i + 1) % M]; let d = Math.atan2(c[1] - gy, c[0] - gx) - Math.atan2(a[1] - gy, a[0] - gx); while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; turn += d; }
  turn = (Math.abs(turn) * 180) / Math.PI; return turn < 300 || turn > 420 ? null : ring0;
}
// 書き終わりの行き過ぎを切る: 線の長さの 8 割より後で、書き始めにいちばん近い点まで。丸を閉じるとき 10〜20% 回り過ぎる人に（切らないと 12% で 6% しか開かない）。
// 丸だけに使う: しずくにも使うと、でたらめな落書き 4 万本でしずくが 3 本開いた（丸だけなら丸 0・しずく 0）
function trimTail(pts) {
  if (!pts || pts.length < 12) return pts;
  let L = 0; const c = [0]; for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); c.push(L); }
  let k = pts.length - 1, best = Infinity;
  for (let i = 0; i < pts.length; i++) if (c[i] >= 0.8 * L) { const d = Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]); if (d < best) { best = d; k = i; } }
  // 切るのは書き始めのそばへ戻ってきた線だけ（形の大きさの 15% 以内）。渦は書き始めのそばへ戻らないので切らない（1.5 周の渦を切ると丸に 0.909 で開いた）
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  return best <= size * 0.15 ? pts.slice(0, k + 1) : pts;
}
// 型との近さ: 回転 −0.35〜0.35・輪のずらし × 向き 2 のいちばん近いもの（heartScore と同じ）。at は型の 0 番に当たる輪の番号
function nearTpl(b, T) {
  const M = b.length; let best = 9, at = 0, dir = 1;
  for (let a = -0.35; a <= 0.351; a += 0.07) {
    const q = fitBox(rot(T, a)); if (!q) continue;
    for (const dr of [1, -1]) for (let sh = 0; sh < M; sh++) {
      let s = 0; for (let i = 0; i < M && s < best * M; i++) { const j = (sh + dr * i + M * 2) % M; s += Math.hypot(b[j][0] - q[i][0], b[j][1] - q[i][1]); }
      if (s / M < best) { best = s / M; at = sh; dir = dr; }
    }
  }
  return { best, at, dir };
}
export function frontScore(pts, id) {
  if (id === 'heart') return heartScore(pts);
  const T = frontTpl(id), ring0 = T && oneRing(id === 'circle' ? trimTail(pts) : pts); if (!ring0) return 0;
  const b = fitBox(ring0); if (!b) return 0;
  const { best } = nearTpl(b, T);
  // 型だけでは丸としずくが近い（丸を描くとしずくに 0.93）。上と下の幅で分ける（幅は外枠の幅が 1、上・下から高さの何割の所か）
  const top = widthAt(b, 0.15), bot = widthAt(b, 0.95);
  if (id === 'circle' && (Math.abs(top - widthAt(b, 0.85)) > 0.18 || top < 0.55)) return 0;   // 丸: 上下が同じ形・上がとがらない（型の幅 0.71）
  if (id === 'drop' && (top > 0.52 || bot > 0.8)) return 0;                                  // しずく: 上がとがる（0.36）・下は丸い（下から 5% で 0.55。三角・四角は 0.9 以上）
  // 型との平均のずれだけでは、六角が丸に（0.949）、五角がしずくに（0.934）、でたらめな落書きがどちらかに 0.9 以上で近い。
  // 線の細かい手ぶれに左右されないよう、形全体で平均する物差しで分ける（角の数を線の曲がりで数えると、手ぶれで丸にも角が出る）
  const w = ripple(b);
  if (id === 'circle' && Math.hypot(...w.slice(2)) > CIRCLE_RIPPLE) return 0;   // 丸: 角や平らな辺の波（3〜8 倍）が無い
  if (id === 'drop') { const T = DROP_W || (DROP_W = ripple(fitBox(frontTpl('drop'))));
    if (Math.hypot(...w.map((x, i) => x - T[i])) > DROP_RIPPLE || solidity(b) < DROP_SOLID) return 0; }   // しずく: 波の並びが型と同じ・へこみが無い
  // 三角: 輪ゴムをかけた形（凸包）を単純にすると角が 3 つ・へこみが無い。四角は 4、五角・家の輪郭は 5、しずく・丸・ハートは丸みで角が増える。
  // 傾きには左右されない（上の幅の物差しは 14° 傾けると下の辺が斜めになって使えなかった）。上がとがった向きは型との近さ（±20°）で見る
  if (id === 'tri' && (corners(b, TRI_EPS) !== 3 || solidity(b) < TRI_SOLID)) return 0;
  return Math.max(0, 1 - best / 0.7071);
}
// 外枠の中心から見た距離 r(θ) の揺れ（平均を 1 として 1 を引いたもの）の、1〜8 倍の波の大きさ。形を回しても変わらない
function ripple(b) {
  const xs = b.map((q) => q[0]), ys = b.map((q) => q[1]), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  const r = b.map((q) => Math.hypot(q[0] - cx, q[1] - cy)), th = b.map((q) => Math.atan2(q[1] - cy, q[0] - cx)), m = r.reduce((a, x) => a + x, 0) / r.length, out = [];
  for (let n = 1; n <= 8; n++) { let re = 0, im = 0; for (let i = 0; i < r.length; i++) { const v = r[i] / m - 1; re += v * Math.cos(n * th[i]); im -= v * Math.sin(n * th[i]); } out.push((2 * Math.hypot(re, im)) / r.length); }
  return out;
}
// 輪の面積 ÷ 凸包（輪ゴムをかけた形）の面積。へこみが無ければ 1
function solidity(b) {
  const ar = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length]; s += a[0] * c[1] - c[0] * a[1]; } return Math.abs(s) / 2; };
  const q = [...b].sort((a, c) => a[0] - c[0] || a[1] - c[1]), cr = (o, a, c) => (a[0] - o[0]) * (c[1] - o[1]) - (a[1] - o[1]) * (c[0] - o[0]), lo = [], up = [];
  for (const x of q) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], x) <= 0) lo.pop(); lo.push(x); }
  for (const x of q.reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], x) <= 0) up.pop(); up.push(x); }
  const h = ar(lo.slice(0, -1).concat(up.slice(0, -1))); return h > 0 ? ar(b) / h : 0;
}
let DROP_W = null;
// 値は検査（tests/hanabi_sky_test.mjs の手書き 96 通り・波のある丸 36 通り・開かない形・でたらめな落書き 4 万本）で決めた。受かる側と落ちる側の間に置く
// 丸: 手で描く丸には 3〜4 山のゆっくりした波がある（正弦の振れ幅が半径の 3% で最高 0.038・4% で 0.050。5% は 0.05〜0.061 にまたがり半分ほど開く）。
//     細かい手ぶれだけの 96 通りは最高 0.015 ／ 六角 0.062・今まで丸が開いた落書きの最低 0.058。七角 0.045・八角 0.033 は丸として開く（手で描けばほぼ丸）
const CIRCLE_RIPPLE = 0.05;
const DROP_RIPPLE = 0.095;    // しずくの手書き 96 通りの最高 0.083 ／ 五角 0.138・四角 0.226・しずくに 0.86 以上で近い落書き 72 本の最低 0.104（0.086 の 1 本は下の凸で落ちる）
// 三角（12/19 年越しの組）。角の数え方の許し（外枠が 1 の座標）とへこみの境目。tests/hanabi_sky_test.mjs が通るのは許し 0.18〜0.20（0.16 で角の丸い三角が 1 本開かず、0.22 で落書きが 1 本開く）→ 真ん中。
// 別の種で測った値: 落書き 4 万本で三角に開いたのは 2 本（ハートは今までどおり 23 本）・角の丸い三角（丸み 0〜8%・傾き ±0.25・手ぶれ 12px まで）1440 通りの 99.6% が開く
const TRI_EPS = 0.19, TRI_SOLID = 0.9;
// 凸包を Douglas-Peucker で単純にしたときの角の数（閉じた輪。eps は外枠が 1 の座標での許し）
function corners(b, eps) {
  const q = [...b].sort((a, c) => a[0] - c[0] || a[1] - c[1]), cr = (o, a, c) => (a[0] - o[0]) * (c[1] - o[1]) - (a[1] - o[1]) * (c[0] - o[0]), lo = [], up = [];
  for (const x of q) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], x) <= 0) lo.pop(); lo.push(x); }
  for (const x of [...q].reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], x) <= 0) up.pop(); up.push(x); }
  const h = lo.slice(0, -1).concat(up.slice(0, -1)), n = h.length; if (n < 3) return n;
  const dist = (p, a, c) => { const dx = c[0] - a[0], dy = c[1] - a[1], L = Math.hypot(dx, dy) || 1e-9; return Math.abs(dx * (a[1] - p[1]) - dy * (a[0] - p[0])) / L; };
  const keep = new Set(), dp = (i, j) => { let m = -1, k = -1; for (let t = i + 1; t < j; t++) { const d = dist(h[t % n], h[i % n], h[j % n]); if (d > m) { m = d; k = t; } } if (m > eps) { keep.add(k % n); dp(i, k); dp(k, j); } };
  let i0 = 0, j0 = 0, far = -1; for (let a = 0; a < n; a++) for (let c = a + 1; c < n; c++) { const d = Math.hypot(h[a][0] - h[c][0], h[a][1] - h[c][1]); if (d > far) { far = d; i0 = a; j0 = c; } }
  keep.add(i0); keep.add(j0); dp(i0, j0); dp(j0, i0 + n);
  return keep.size;
}
const DROP_SOLID = 0.945;     // しずくの手書き 96 通りの最低 0.950 ／ 上の 0.086 の落書き 0.941
// 輪 b（fitBox の座標）を、上から高さの f の所で横に切った幅
function widthAt(b, f) {
  const ys = b.map((q) => q[1]), y = Math.min(...ys) + f * (Math.max(...ys) - Math.min(...ys)); let x0 = Infinity, x1 = -Infinity;
  for (let i = 0; i < b.length; i++) { const a = b[i], c = b[(i + 1) % b.length]; if ((a[1] - y) * (c[1] - y) > 0 || a[1] === c[1]) continue; const x = a[0] + ((c[0] - a[0]) * (y - a[1])) / (c[1] - a[1]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  return x1 > x0 ? x1 - x0 : 0;
}
// 開く境目: 丸は手書き 96 通りの最低 0.917・しずくは 0.880（終わりが 8% 行き過ぎた線）より下。丸・しずくに開く落書きは、上の波と凸の検査で 4 万本中 0 本（ハートは今の判定のまま: 23 本）
export const FRONT_OK = { heart: HEART_OK, circle: 0.9, drop: 0.87, tri: 0.85 };
export const SKY_MARGIN = 0.03;   // 2 番目の形との差。丸としずくは上の検査で同時には 0 より大きくならないので、ハートとの取り違えに効く
export function skyMatch(pts, ids) {
  const sc = ids.map((id) => ({ id, score: frontScore(pts, id) })).sort((a, b) => b.score - a.score);
  const [a, b] = sc; if (!a || !(a.score >= (FRONT_OK[a.id] ?? 1))) return null;
  return !b || a.score - b.score >= SKY_MARGIN ? a : null;
}
