// AIの伊能図：計算だけ（絵も画面もさわらない）。段＝AIが歩いた数（検索も1歩）。
const rad = (d) => (d * Math.PI) / 180;
const KXN = Math.cos(rad(36)), KXK = Math.cos(rad(33.4));

// 南の島は、全国の紙のいちばん南の海へ、半分の大きさではめこむ
export const SOUTH = { x: 330, y: 1316, w: 350, h: 298, s: 0.5 };
// 小笠原は、データでは東の海にある箱を、南の島のとなりへ寄せる（ななめから見た時に紙が広がりすぎないように）
export const OGA = { code: "13421", x: 690, y: 1316, w: 113, h: 130, dx: 690 - 1270.2, dy: 1316 - 1370, pt: [786, 1389] };
export const southXY = (x, y) => [SOUTH.x + x * SOUTH.s, SOUTH.y + y * SOUTH.s];

// 紙の大きさ・中心。hull は陸の外まわり
export const KIND = {
  n: { RW: 1440, RH: 1620, cx: 735, cy: 760, hull: [[1104, 18], [1025, 24], [82, 1105], [4, 1371], [131, 1570], [330, 1614], [680, 1614], [929, 1325], [1440, 227], [1440, 216], [1378, 136]] },
  k: { RW: 1645, RH: 1270, cx: 800, cy: 640, hull: [[1014, 47], [940, 48], [707, 99], [637, 136], [317, 465], [159, 748], [42, 1130], [44, 1196], [94, 1228], [489, 1209], [1463, 686], [1574, 391], [1567, 377], [1339, 102], [1297, 89]] },
};
// 高知の紙が、全国の紙のどこにあるか
const K_IN_N = { x: (132.43 - 128.3) * KXN * 100, y: (45.7 - 33.93) * 100, sx: KXN / (KXK * 10), sy: 0.1 };

const N_SOUTH = (45.7 - 30) * 100;
export const LAST = 7; // 1〜6＝歩いた数、7＝最後まで着かなかった
export const maru = (d) => d.replace(/@([\d.]+),([\d.]+),([\d.]+)@/g, (_, x, y, r) => `M${+x - +r} ${+y}a${+r} ${+r} 0 1 0 ${2 * r} 0a${+r} ${+r} 0 1 0 ${-2 * r} 0`);
export const depthOf = (r) => (r[0] === "s" || r[0] === "h" ? Math.min(r[1], 6) : LAST);
// 1段動く。at（段ごとの町の数）をわたすと、町が0の段はとばす
export function step(q, by, at = null) {
  const q0 = Math.max(0, Math.min(LAST, Math.round(q)));
  for (let k = q0 + by; k >= 1 && k <= LAST; k += by) if (!at || at[k]) return k;
  return by > 0 ? q0 : 0;
}

export function points(towns, kind) {
  const out = [];
  for (const t of towns) {
    if (kind === "k") { if (t.k) out.push({ t, x: t.kpt[0], y: t.kpt[1] }); continue; }
    if (t.n && (t.code === OGA.code || t.pt[1] <= N_SOUTH)) { // 十島村は端だけが全国の枠に入るので、南の箱のほうを使う
      const [x, y] = t.code === OGA.code ? OGA.pt : t.pt; // 小笠原のデータの点は硫黄島なので、描いてある父島に直す
      out.push({ t, x, y });
      continue;
    }
    const [x, y] = southXY(t.pt[0] + (128.3 - 122.8) * KXN * 100, t.pt[1] - (45.7 - 29.95) * 100);
    out.push({ t, x, y });
  }
  return out;
}

export function counts(rs) {
  const lv = { s: 0, h: 0, t: 0, x: 0 }, at = Array(LAST + 1).fill(0);
  for (const r of rs) { lv[r[0]]++; at[depthOf(r)]++; }
  return { lv, at };
}

// k 歩めまでに終わった町の数（灯りがつくのに合わせて、凡例の数をふやす）
export function made(rs) {
  const cum = Array.from({ length: LAST + 1 }, () => ({ s: 0, h: 0, t: 0, x: 0 }));
  for (const r of rs) for (let k = depthOf(r); k <= LAST; k++) cum[k][r[0]]++;
  return cum;
}

function ext(K) {
  const X = K.hull.map((q) => q[0] - K.cx), Y = K.hull.map((q) => q[1] - K.cy);
  return { x0: Math.min(...X), x1: Math.max(...X), y0: Math.min(...Y), y1: Math.max(...Y) };
}

// 地図を置く四角。見出しと凡例は、日本の左上（日本海の側）の空いた所に重ねる
export function basho(W, H, kind = "n") {
  const low = H < 480 && W >= 560, narrow = W < 760 && !low, big = W >= 1900 && H >= 900, tall = !narrow && H > W * 0.98;
  if (narrow) return { x0: 12, x1: W - 12, y0: kind === "k" ? Math.min(236, H * 0.326) : Math.min(150, H * 0.2), y1: H - 184, narrow, low };
  if (low) return { x0: 238, x1: W - 84, y0: 12, y1: H - (W < 760 ? 92 : kind === "k" ? 88 : 54), narrow, low };
  return { x0: big ? 60 : kind === "k" && !tall && W < 1250 ? 206 : 36, x1: W - (big ? 150 : 104), y0: tall && kind === "k" ? 330 : big ? 40 : 26, y1: H - (big ? (kind === "k" ? 150 : 104) : tall ? 176 : kind === "k" ? 128 : W < 1250 ? 130 : 84), narrow, low };
}
const YOKO = (m, K) => (m.narrow ? 0.5 : m.low ? (K === KIND.k ? 0.3 : 0.5) : K === KIND.k ? 0.62 : 0.72);                                    // よこのあまりを、左右にどう分けるか
function flat(W, H, K) {
  const m = basho(W, H, K === KIND.k ? "k" : "n"), b = ext(K), w = b.x1 - b.x0, h = b.y1 - b.y0, z = Math.min((m.x1 - m.x0) / w, (m.y1 - m.y0) / h);
  return { z, tilt: 1, gap: 0, ox: m.x0 + (m.x1 - m.x0 - w * z) * YOKO(m, K) - b.x0 * z, oy: m.y0 + (m.y1 - m.y0 - h * z) / 2 - b.y0 * z };
}
// もぐる：まっすぐ手前にたおして、いまの1段だけを大きく。回さないので、日本の形のまま
function dive(W, H, K, q) {
  const m = basho(W, H, K === KIND.k ? "k" : "n"), b = ext(K), w = b.x1 - b.x0, h = b.y1 - b.y0, tilt = H > W * 1.2 ? 0.8 : 0.66, V = m.y1 - m.y0;
  const z = Math.min((m.x1 - m.x0) / w, (V * 0.74) / (h * tilt)), gap = Math.max(h * z * tilt * 0.96, V * 0.6);
  return { z, tilt, gap, ox: m.x0 + (m.x1 - m.x0 - w * z) * YOKO(m, K) - b.x0 * z, oy: (m.y0 + m.y1) / 2 - ((b.y0 + b.y1) / 2) * z * tilt - q * gap };
}
function small(K, kind, tile) {
  const u = tile.w / KIND.n.RW;
  if (kind === "n") return { z: u, tilt: 1, gap: 0, ox: tile.x + K.cx * u, oy: tile.y + K.cy * u };
  const s = (K_IN_N.sx + K_IN_N.sy) / 2;
  return { z: u * s, tilt: 1, gap: 0, ox: tile.x + (K_IN_N.x + K.cx * K_IN_N.sx) * u, oy: tile.y + (K_IN_N.y + K.cy * K_IN_N.sy) * u };
}
const KEYS = ["z", "tilt", "gap", "ox", "oy"];
const mix = (a, b, t) => { const o = {}; for (const k of KEYS) o[k] = a[k] + (b[k] - a[k]) * t; return o; };

// f：小さな一枚(0)→画面いっぱい(1)　e：いつもの地図(0)→もぐる(1)　q：いまいる段　yori：大きくした分 {m,x,y}（平らな時だけ）
export function view({ W, H, kind, f = 1, e = 0, q = 1, tile = null, yori = null }) {
  const K = KIND[kind];
  let v = flat(W, H, K);
  if (yori && yori.m > 1) v = { ...v, z: v.z * yori.m, ox: v.ox * yori.m + yori.x, oy: v.oy * yori.m + yori.y };
  if (f < 1 && tile) v = mix(small(K, kind, tile), v, f);
  if (e > 0) v = mix(v, dive(W, H, K, q), e);
  v.kx = K.cx; v.ky = K.cy;
  return v;
}
export const at = (v, x, y, k) => [v.ox + (x - v.kx) * v.z, v.oy + (y - v.ky) * v.z * v.tilt + k * v.gap];

// (x, y) を動かさずに by 倍する。1倍より引かない。地図のはしが、置き場所のまん中をこえない
export function yoseru(yori, by, x, y, dx, dy, W, H, kind) {
  const m = Math.max(1, Math.min(9, yori.m * by)), r = m / yori.m, o = { m, x: x - (x - yori.x) * r + dx, y: y - (y - yori.y) * r + dy };
  if (m < 1.005) return { m: 1, x: 0, y: 0 };
  const K = KIND[kind], b = basho(W, H, kind), v = view({ W, H, kind, yori: o }), X = K.hull.map((q) => at(v, q[0], q[1], 0)), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  const x0 = Math.min(...X.map((q) => q[0])), x1 = Math.max(...X.map((q) => q[0])), y0 = Math.min(...X.map((q) => q[1])), y1 = Math.max(...X.map((q) => q[1]));
  if (x0 > cx) o.x -= x0 - cx; if (x1 < cx) o.x += cx - x1; if (y0 > cy) o.y -= y0 - cy; if (y1 < cy) o.y += cy - y1;
  return o;
}

// いちばん近い町。平らな時は町の点、もぐっている時は、いまの段で終わった町
export function near(v, list, x, y, m, k = 0) {
  let best = null;
  for (const o of list) {
    if (k && o.d !== k) continue;
    const [a, b] = at(v, o.x, o.y, k), d = Math.hypot(a - x, b - y);
    if (d < m) { m = d; best = o; }
  }
  return best;
}

export function readHash(h, ids, codes) {
  const m = /^#([a-z]+)(?:\/(\d{5}))?$/.exec(h || "");
  if (!m || !ids.includes(m[1])) return null;
  return { id: m[1], code: m[2] && codes.has(m[2]) ? m[2] : null };
}
export const writeHash = (id, code) => `#${id}${code ? `/${code}` : ""}`;

// 測り線の置き場：町 (x, y) から横へ、n この玉（まん中どうし step）と札（幅 lw）。名前（幅 nw）は玉の上。
// sake の四角（見出し・題・足あとなど）と画面のはしに重ならない、いちばん近い所をえらぶ。{ tama:[[x,y]…], na:[x,y], fuda:[x,y], muki }
export function michi({ x, y, n, lw, nw, W, H, sake, step = 42 }) {
  const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3], R = 15, P = 8;
  let kari = null;
  for (const dy of [0, -62, 62, -112, 112, -168, 168, -230, 230, -300, 300]) for (const yoko of [true, false]) for (const muki of [1, -1]) for (const hashi of dy ? [false, true] : [false]) {
    const by = y + dy, nagasa = (n - 1) * step + R * 2 + (yoko ? 12 + lw : 0), haba = Math.max(nagasa, nw, yoko ? 0 : lw);
    let bx = x + muki * 36;                                                 // はじめの玉。町の横に入らない時は、画面のはしへ寄せる
    if (dy || !yoko) bx = muki > 0 ? Math.max(P + R, Math.min(bx, W - P - haba + R)) : Math.min(W - P - R, Math.max(bx, P + haba - R));
    if (hashi) bx = muki > 0 ? P + R : P + haba - R;
    const x0 = muki > 0 ? bx - R : bx + R - haba, box = [[x0, by - 48, x0 + haba, by + (yoko ? 21 : 62)]];
    if (!dy && Array.from({ length: n }, (_, i) => bx + muki * i * step).some((q) => Math.abs(q - x) < R + 8)) continue;   // 玉が町にかぶさる
    const o = {
      muki, yoko, tama: Array.from({ length: n }, (_, i) => [bx + muki * i * step, by]),
      na: [muki > 0 ? bx - R : bx + R - nw, by - 48],
      fuda: yoko ? [muki > 0 ? bx + (n - 1) * step + R + 12 : bx - (n - 1) * step - R - 12 - lw, by - 21] : [muki > 0 ? bx - R : bx + R - lw, by + 20],
    };
    const deru = x0 < P || x0 + haba > W - P || by - 48 < P || by + (yoko ? 21 : 62) > H - P;
    if (!deru && !box.some((q) => sake.some((r) => hit(q, r)))) return { ...o, ok: true };
    if (!deru && !kari) kari = { ...o, ok: false };
  }
  return kari || { muki: 1, yoko: true, tama: Array.from({ length: n }, (_, i) => [P + R + i * step, H / 2]), na: [P, H / 2 - 48], fuda: [P, H / 2 + 20], ok: false };
}

// 窓口の文の中の電話番号（はじめの1つ）
export function denwa(s) {
  const t = (s || "").replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/[－‐–ー]/g, "-");
  const m = /(?<!\d)(0\d{1,4})[-(](\d{1,4})[-)](\d{3,4})(?!\d)/.exec(t);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : "";
}

// 測り線の玉：k＝何ページめ、c＝s 検索・p ページ・f PDF・A 答え
export function beads(r, trail) {
  return [...r[2]].slice(0, 6).map((c, i) => {
    const s = trail[i] || "", q = s.startsWith("検索: ") ? s.slice(4) : "";
    return { k: i + 1, c, url: /^https?:\/\//.test(s) ? s : "", q };
  });
}
