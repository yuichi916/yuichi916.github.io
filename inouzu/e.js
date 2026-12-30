// AIの伊能図：絵だけ。段ごとの紙をさきに描いておき、毎こまは置き直すだけ。
import { KIND, SOUTH, OGA, LAST, at, depthOf } from "./ma.js";

export const IRO = { s: "#fdeec8", h: "#cf7a30", t: "#93c4d6", x: "#665ca6", bg: "#081019", riku: "#243248", shu: "#e8633f", kami: "#f1e6cb" };
const cv2 = (w, h) => { const c = document.createElement("canvas"); c.width = Math.ceil(w); c.height = Math.ceil(h); return [c, c.getContext("2d")]; };

// 町の形（南の島と小笠原は、はめこみの場所へ動かす）
const cache = new WeakMap();
export function katachi(o, kind) {
  let m = cache.get(o);
  if (m) return m;
  m = new Path2D();
  if (kind === "k") m.addPath(new Path2D(o.t.k));
  else {
    if (o.t.n) m.addPath(new Path2D(o.t.n), o.t.code === OGA.code ? new DOMMatrix([1, 0, 0, 1, OGA.dx, OGA.dy]) : undefined);
    if (o.t.s) m.addPath(new Path2D(o.t.s), new DOMMatrix([SOUTH.s, 0, 0, SOUTH.s, SOUTH.x, SOUTH.y]));
  }
  cache.set(o, m);
  return m;
}

// 下地の紙：0＝いつもの地図（陸と、岸の外の水線）、1＝もぐる時の段
export function shitaji(P, kind, S) {
  const { RW, RH } = KIND[kind], riku = new Path2D();
  for (const o of P) riku.addPath(katachi(o, kind));
  const kami = (lw, iro) => {   // 岸の外がわだけの線
    const [c, x] = cv2(RW * S, RH * S); x.scale(S, S); x.lineJoin = "round"; x.lineWidth = lw; x.strokeStyle = iro; x.stroke(riku); x.globalCompositeOperation = "destination-out"; return [c, x];
  };
  const px = 1 / S, [kishi, k0] = kami(Math.max(2.4, 2.2 * px), "rgb(168,172,178)"); k0.fill(riku);
  return [0, 1].map((q) => {
    const [c, y] = cv2(RW * S, RH * S); y.scale(S, S); y.lineJoin = "round";
    if (q === 0) for (const [r, a] of [[22, 0.2], [13, 0.3], [5.5, 0.42]]) {   // 古い地図の水線：岸をなぞる3本
      const u = kind === "k" ? r * 0.9 : r * 0.62, w = Math.max(0.9, 1.1 * px), [l, x] = kami(u * 2 + w, "rgb(98,112,134)"); x.lineWidth = u * 2 - w; x.stroke(riku); x.fill(riku); y.globalAlpha = a; y.drawImage(l, 0, 0, RW, RH); l.width = 0;
    }
    y.globalAlpha = 1; y.fillStyle = y.strokeStyle = q === 0 ? IRO.riku : "rgb(34,46,66)"; y.fill(riku); y.lineWidth = Math.max(0.5, 0.5 * px); y.stroke(riku);
    if (q === 0) { y.lineWidth = Math.max(0.4, 0.4 * px); y.strokeStyle = "rgba(150,172,200,.2)"; y.stroke(riku); }
    if (kind === "n") { y.lineWidth = Math.max(1, 0.8 * px); y.strokeStyle = q === 0 ? "rgba(150,170,195,.4)" : "rgba(150,170,195,.14)"; for (const b of [SOUTH, OGA]) y.strokeRect(b.x, b.y, b.w, b.h); }
    y.globalAlpha = q === 0 ? 0.8 : 0.5; y.drawImage(kishi, 0, 0, RW, RH);
    return c;
  });
}

// 都道府県の境：灯りの上に置く、細い墨の線
export function kyokai(P, kind, S) {
  if (kind === "k") return null;
  const { RW, RH } = KIND[kind], [c, y] = cv2(RW * S, RH * S), [l, x] = cv2(RW * S, RH * S), ken = {};
  for (const o of P) (ken[o.t.code.slice(0, 2)] ||= new Path2D()).addPath(katachi(o, kind));
  for (const p of Object.values(ken)) {
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, l.width, l.height); x.scale(S, S); x.lineJoin = "round"; x.lineWidth = Math.max(1.5, 1.5 / S); x.strokeStyle = "rgb(16,22,34)"; x.stroke(p); x.globalCompositeOperation = "destination-out"; x.fill(p);
    y.drawImage(l, 0, 0);
  }
  const riku = new Path2D(); for (const p of Object.values(ken)) riku.addPath(p);                // 海ぎわには引かない（小さな島が暗くならないように）
  y.scale(S, S); y.globalCompositeOperation = "destination-in"; y.fill(riku);
  return c;
}

// 灯りの紙：段ごとに、そこで終わった町だけ
export function akari(P, kind, S) {
  const { RW, RH } = KIND[kind], out = [null];
  for (let k = 1; k <= LAST; k++) {
    const [c, x] = cv2(RW * S, RH * S);
    x.scale(S, S); x.lineJoin = "round"; x.lineWidth = Math.max(0.8, 0.55 / S);
    for (const lv of k === LAST ? ["x", "t"] : ["h", "s"]) {
      const p = new Path2D(); let any = false;
      for (const o of P) if (o.r && o.r[0] === lv && o.d === k) { p.addPath(katachi(o, kind)); any = true; }
      if (!any) continue;
      x.save();
      if (lv === "s") { x.shadowColor = "rgba(255,176,84,.6)"; x.shadowBlur = 5 * S; }
      x.fillStyle = x.strokeStyle = IRO[lv];
      x.fill(p); if (k !== LAST) x.stroke(p);
      x.restore();
      if (S > 0.5 || kind === "k") { x.save(); x.lineWidth = 0.55 / S; x.strokeStyle = "rgba(60,34,14,.34)"; x.stroke(p); x.restore(); } // となりの町との境
    }
    out.push(c);
  }
  return out;
}

// 小さな日本（見わたす画面の1枚）。暗い物は1つを使い回す
export function chiisai(P, w, rs) {
  const k = w / KIND.n.RW, [c, x] = cv2(w, KIND.n.RH * k);
  x.scale(k, k);
  x.lineJoin = "round"; x.lineWidth = 0.7 / k;
  const iro = {};
  for (const o of P) { const r = rs && rs(o.t.code), q = r ? r[0] : "_"; (iro[q] ||= new Path2D()).addPath(katachi(o, "n")); }
  for (const q of ["_", "x", "t", "h", "s"]) if (iro[q]) {   // 同じ色はまとめて塗る（小さくしても、つぶが立たないように）
    x.save(); x.fillStyle = x.strokeStyle = q === "_" ? "rgb(52,66,88)" : IRO[q];
    if (q === "s" || q === "h") { x.shadowColor = q === "s" ? "rgba(255,176,84,.9)" : "rgba(214,130,60,.8)"; x.shadowBlur = w * 0.05; }
    x.fill(iro[q]); if (q !== "_") x.stroke(iro[q]); x.restore();
  }
  return c;
}

const FUTO = [["s", "255,205,130", 0.17, 0.75], ["h", "214,140,72", 0.15, 0.7], ["z", "130,150,176", 0.1, 0.6]];

// 1こま。st: {W,H,dpr,v,kind,P,base,sakai,lights,sunk,e,q,dan,dn,pn,lit,alpha,aruku,pin,hover}
export function egaku(c, st) {
  const { W, H, dpr, v, kind, P, base, sakai, lights, sunk, e, q, dan, dn, pn, lit, alpha } = st, K = KIND[kind];
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.globalAlpha = 1; c.fillStyle = IRO.bg; c.fillRect(0, 0, W, H);
  if (alpha <= 0) return;
  const sheet = (im, k, a) => {
    if (a <= 0.004 || !im) return;
    const [x, y] = at(v, 0, 0, k); if (y > H || y + K.RH * v.z * v.tilt < 0) return;
    c.globalAlpha = Math.min(1, a) * alpha; c.drawImage(im, x, y, K.RW * v.z, K.RH * v.z * v.tilt); c.globalAlpha = 1;
  };
  const go = (k) => Math.max(0, Math.min(1, (sunk - k + 1) * 3));                       // k 歩めの灯りが、ついたか
  const by = (k) => (1 + (Math.max(0.07, 1 - Math.abs(k - q) * 0.93) - 1) * e)            // もぐっている時は、いまの段だけ明るく
    * (1 + ((k === dan ? 1 : 0.13) - 1) * dn * (1 - e)) * (1 - 0.74 * pn * (1 - e));       // 歩数をえらんだ時・町を止めた時は、ほかを暗く
  const jimen = e > 0 ? Math.max(0, 1 - e * 1.5) : 1;
  if (e > 0.02) for (let k = LAST; k >= 1; k--) {
    const w = e * lit * Math.max(0, 1 - Math.abs(k - q) * 1.6);                             // まだ着いていない町から、次の段へ下りる糸。陸のうしろを通す
    if (k < LAST && w > 0.01) for (const [lv, rgb, a, wd] of FUTO) {
      c.beginPath();
      for (let i = 0; i < P.length; i += kind === "n" ? 2 : 1) {
        const o = P[i]; if (!o.r || o.d <= k || (o.r[0] === "s" || o.r[0] === "h" ? o.r[0] : "z") !== lv) continue;
        const [x, y] = at(v, o.x, o.y, k); c.moveTo(x, y); c.lineTo(x, y + v.gap);
      }
      c.globalAlpha = alpha * w * (kind === "k" ? 0.7 : 0.32); c.strokeStyle = `rgba(${rgb},${kind === "k" ? 0.5 : a})`; c.lineWidth = wd; c.stroke();
    }
    sheet(base[1], k, Math.min(1, e * 1.4) * (0.14 + 0.86 * by(k)));
  }
  sheet(base[0], 0, jimen);
  for (let k = LAST; k >= 1; k--) { sheet(lights[k], k, lit * go(k) * by(k)); if (e > 0.02) sheet(sakai, k, e * 0.5 * by(k)); }
  sheet(sakai, 0, jimen * 0.85);
  c.globalAlpha = 1;
  if (st.aruku > 0) aruku(c, st);
  for (const [o, strong] of [[st.hover, false], [st.pin, true]]) if (o) shirushi(c, v, o, kind, e > 0.5 ? o.d : 0, strong);
}

// 調べ歩いているAI：まだ終わっていない町に、赤い点。1歩ごとに小さく動く
function aruku(c, { v, P, sunk, alpha, aruku: a, W }) {
  const i = Math.floor(sunk), f = sunk - i, r = Math.max(0.9, Math.min(2.4, v.z * 3.6)), u = Math.sin(Math.PI * Math.min(1, f)) * r * 2.2;
  c.beginPath();
  for (let n = 0; n < P.length; n++) {
    const o = P[n]; if (!o.r || o.d <= sunk) continue;
    const [x, y] = at(v, o.x, o.y, 0), h = n * 2.4 + i * 1.7, X = x + Math.cos(h) * u, Y = y + Math.sin(h) * u;
    c.moveTo(X + r, Y); c.arc(X, Y, r, 0, 7);
  }
  c.globalAlpha = alpha * a * 0.95; c.fillStyle = IRO.shu; c.fill(); c.globalAlpha = 1;
}

// 1つの町の形の、赤いふち
function shirushi(c, v, o, kind, k, strong) {
  const [x, y] = at(v, 0, 0, k), p = katachi(o, kind);
  c.save(); c.transform(v.z, 0, 0, v.z * v.tilt, x, y); c.lineJoin = "round";
  if (strong && o.r) { c.fillStyle = IRO[o.r[0]]; c.fill(p); }
  c.strokeStyle = IRO.shu; c.lineWidth = (strong ? 2.4 : 1.6) / v.z; c.stroke(p); c.restore();
}

// 赤い測り線：町から、はじめの玉へ、玉をつないで先へ。t＝どこまで引いたか(0〜1)
export function sen(c, dpr, pts, t) {
  if (pts.length < 2 || t <= 0) return;
  const L = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])); let nokori = L.reduce((a, b) => a + b, 0) * t;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.beginPath(); c.moveTo(...pts[0]);
  for (let i = 0; i < L.length && nokori > 0; i++) { const u = Math.min(1, nokori / L[i]); c.lineTo(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u); nokori -= L[i]; }
  c.lineJoin = "round"; c.strokeStyle = IRO.shu; c.lineWidth = 2.2; c.stroke();
  c.beginPath(); c.arc(pts[0][0], pts[0][1], 3.2, 0, 7); c.fillStyle = IRO.shu; c.fill();
}

export function awaseru(P, rs) { for (const o of P) { o.r = rs(o.t.code) || null; o.d = o.r ? depthOf(o.r) : 0; } }
