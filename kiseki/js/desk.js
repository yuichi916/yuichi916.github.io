// 1章の終わり: 夜の机（真上から）。紙の世界は、7歳のミチの絵だった。
// 机の絵は一度だけ少しずつ描いておき（jobs）、毎コマは寝息・猫・赤い線・答え合わせの光だけを描く
(function (root) {
  'use strict';
  var K = root.K, wc = K.wc;
  var DW = 1520, DH = 855, HC = 905, INK = '#22305c', RED = '#d23a24';
  var Dk = K.Desk = { W: DW, H: DH, HC: HC };
  function R(s) { return wc.rng(s); }
  function H(a, b, c) { return K.hash(a, b, c); }
  function P(x, p, close) { x.beginPath(); x.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) x.lineTo(p[i][0], p[i][1]); if (close) x.closePath(); }
  function rot(p, c, a) { var co = Math.cos(a), si = Math.sin(a); return p.map(function (q) { return [c[0] + q[0] * co - q[1] * si, c[1] + q[0] * si + q[1] * co]; }); }
  function rectPts(cx, cy, w, h, a) { return rot([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], [cx, cy], a); }
  function ell(cx, cy, rx, ry, n, a) { var p = [], i; n = n || 24; for (i = 0; i < n; i++) { var t = i / n * 6.2832; p.push([rx * Math.cos(t), ry * Math.sin(t)]); } return rot(p, [cx, cy], a || 0); }
  function bez(a, b, c, d, n) { var p = [], i; for (i = 0; i <= n; i++) { var t = i / n, u = 1 - t; p.push([u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]); } return p; }
  // クレヨン: すこしずつずれた線を重ねる。ろうが乗らない所が少し残る
  function cray(x, pts, w, col, a, seed, closed) {
    if (pts.length < 2) return; x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = col; var n = pts.length, m = closed ? n : n - 1, k, i;
    for (k = 0; k < 3; k++) { x.lineWidth = w * [0.95, 0.6, 0.45][k]; x.globalAlpha = a * [0.75, 0.6, 0.5][k]; if (k === 2) x.setLineDash([w * 2.6, w * 0.9, w * 4, w * 0.7]); x.beginPath(); for (i = 0; i <= m; i++) { var p = pts[i % n], o = (H(i, k + 7, seed) - 0.5) * w * 0.7, o2 = (H(i, k + 17, seed) - 0.5) * w * 0.7; if (i) x.lineTo(p[0] + o, p[1] + o2); else x.moveTo(p[0] + o, p[1] + o2); } x.stroke(); }
    x.restore();
  }
  // クレヨンの塗り（行ったり来たりの斜線）
  function scrib(x, poly, col, a, w, ang, gap, seed) {
    var xs = poly.map(function (p) { return p[0]; }), ys = poly.map(function (p) { return p[1]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, L = Math.hypot(x1 - x0, y1 - y0) / 2 + 4, i, n = Math.ceil(L * 2 / gap), co = Math.cos(ang), si = Math.sin(ang);
    x.save(); P(x, poly, true); x.clip(); x.strokeStyle = col; x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = w; x.globalAlpha = a; x.beginPath();
    for (i = 0; i <= n; i++) { var d = -L + i * gap + (H(i, 1, seed) - 0.5) * gap * 0.5, s = i % 2 ? 1 : -1, ax = cx + co * L * s - si * d, ay = cy + si * L * s + co * d; if (i) x.lineTo(ax + (H(i, 2, seed) - 0.5) * gap, ay + (H(i, 3, seed) - 0.5) * gap); else x.moveTo(ax, ay); }
    x.stroke(); x.restore();
  }
  function pencil(x, pts, w, a, seed, col) { cray(x, pts, w, col || '#4a4a58', a, seed); }
  // なめらかな閉じた形（点の間を二次曲線でつなぐ）
  function smooth(x, p) { var n = p.length, i; x.beginPath(); x.moveTo((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2); for (i = 1; i <= n; i++) { var a = p[i % n], b = p[(i + 1) % n]; x.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } x.closePath(); }
  function blobP(cx, cy, rx, ry, seed, n, j, a) { var p = [], i; n = n || 12; for (i = 0; i < n; i++) { var t = i / n * 6.2832, k = 1 + (H(i, seed, 7) - 0.5) * (j == null ? 0.35 : j); p.push([rx * k * Math.cos(t), ry * k * Math.sin(t)]); } return rot(p, [cx, cy], a || 0); }
  // 水彩で、なめらかな形を塗る（何枚か少しずらして重ね、ふちを少し濃く）
  function paint(x, p, col, a, seed, o) { o = o || {}; var i, n = o.n || 4; x.save(); for (i = 0; i < n; i++) { var q = p.map(function (v, k) { return [v[0] + (H(k, i, seed) - 0.5) * (o.j || 2.4), v[1] + (H(k, i + 9, seed) - 0.5) * (o.j || 2.4)]; }); x.fillStyle = wc.rgba(col, a / n * (i ? 1 : 1.6)); smooth(x, q); x.fill(); } if (o.edge) { x.strokeStyle = wc.rgba(o.ec || wc.shade(col, -0.4), o.edge); x.lineWidth = o.ew || 1.2; smooth(x, p); x.stroke(); } x.restore(); }
  // 太い筒（そで・腕）。点の間を二次曲線で
  function tubePath(x, p) { x.beginPath(); x.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length - 1; i++) x.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); x.lineTo(p[p.length - 1][0], p[p.length - 1][1]); }
  function tube(x, p, w, col, o) { o = o || {}; x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; if (o.line) { tubePath(x, p); x.strokeStyle = o.line; x.lineWidth = w + (o.lw || 3); x.stroke(); } tubePath(x, p); x.strokeStyle = col; x.lineWidth = w; x.stroke(); if (o.hi) { x.save(); x.translate(o.hi[0], o.hi[1]); tubePath(x, p); x.strokeStyle = o.hc; x.globalAlpha = o.ha || 0.35; x.lineWidth = w * 0.45; x.stroke(); x.restore(); } if (o.sh) { x.save(); x.translate(o.sh[0], o.sh[1]); tubePath(x, p); x.strokeStyle = o.sc; x.globalAlpha = o.sa || 0.35; x.lineWidth = w * 0.5; x.stroke(); x.restore(); } x.restore(); }
  function along(p, f) { var L = 0, i, d = []; for (i = 1; i < p.length; i++) { var s = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); d.push(s); L += s; } var g = f * L; for (i = 0; i < d.length; i++) { if (g <= d[i]) { var u = g / d[i]; return [p[i][0] + (p[i + 1][0] - p[i][0]) * u, p[i][1] + (p[i + 1][1] - p[i][1]) * u]; } g -= d[i]; } return p[p.length - 1]; }
  // L: その場所の明かり [r,g,b]（0..1）。絵の具の色に掛けて、焼いた絵と明るさをそろえる（canvas の色の文字で返す）
  function mulC(c, L) { var q = wc.hex(c); return 'rgb(' + (q[0] * L[0] | 0) + ',' + (q[1] * L[1] | 0) + ',' + (q[2] * L[2] | 0) + ')'; }
  Dk.mulC = mulC;
  function mulA(c, L) { var q = wc.hex(c); return [q[0] * L[0], q[1] * L[1], q[2] * L[2]]; }
  function cross(x, px, py, s, a) { x.fillStyle = 'rgba(223,231,244,' + (a || 0.78) + ')'; x.save(); x.translate(px, py); x.rotate((H(px | 0, py | 0, 3) - 0.5) * 0.4); x.fillRect(-s, -s * 0.22, s * 2, s * 0.44); x.fillRect(-s * 0.22, -s, s * 0.44, s * 2); x.restore(); }
  function wash(x, pts, c, a, r, o) { wc.wash(x, pts, Object.assign({ c: c, a: a, n: 7, v: 0.12, r: r, d: 2 }, o || {})); }
  function soft(x, cx, cy, rx, ry, col, a) { K.PAINT.soft(x, cx, cy, rx, ry, col, a); }
  // ---------- 水彩の道具（遊びの中の景色と同じ筆。机でも、ほかの場所の台でも、このまま使う） ----------
  // wf: 面を水彩で塗る（少しずつずらした薄い色を何枚も重ね、ふちに色がたまる。wc.wash）
  // pl: 鉛筆のりんかく（二度なぞり、塗りから少しはずれ、ところどころ切れる）／gran: 顔料の粒／lift: 筆で色をぬいた明るい所
  // chaikin: 少ない点から、なめらかな形の点の列を作る／dens: 直線の辺に点を足す（鉛筆とにじみが辺にそってゆれるように）
  function lerp(a, b, f) { return a + (b - a) * f; }
  function bbox(p) { var b = [1e9, 1e9, -1e9, -1e9]; p.forEach(function (q) { if (q[0] < b[0]) b[0] = q[0]; if (q[1] < b[1]) b[1] = q[1]; if (q[0] > b[2]) b[2] = q[0]; if (q[1] > b[3]) b[3] = q[1]; }); return b; }
  function wf(x, pts, col, o) { o = o || {}; wc.wash(x, pts, { c: col, c2: o.c2 || wc.shade(col, -0.16), a: o.a == null ? 0.94 : o.a, n: o.n || 7, v: o.v == null ? 0.05 : o.v, d: o.d || 2, base: o.base == null ? 0.7 : o.base, edge: o.edge == null ? 0.4 : o.edge, ec: o.ec, ew: o.ew || 1.3, r: o.r || R(o.seed || 5) }); }
  function pl(x, pts, closed, a, seed, col, w) { var r = R(seed), n = pts.length, m = closed ? n + 1 : n, k, i; w = w || 1.2; x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; for (k = 0; k < 2; k++) { x.strokeStyle = wc.rgba(col || '#3a3446', a * (k ? 0.45 : 0.8)); x.lineWidth = w * (k ? 0.6 : 1); x.beginPath(); var on = false; for (i = 0; i < m; i++) { var p = pts[i % n]; if (H(i, k + 3, seed) < 0.05) { on = false; continue; } var X = p[0] + (r() - 0.5) * w * 1.5, Y = p[1] + (r() - 0.5) * w * 1.5; if (on) x.lineTo(X, Y); else { x.moveTo(X, Y); on = true; } } x.stroke(); } x.restore(); }
  function gran(x, pts, col, n, seed, a) { var b = bbox(pts); x.save(); P(x, pts, true); x.clip(); wc.dots(x, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2, (b[2] - b[0]) / 2 + 2, (b[3] - b[1]) / 2 + 2, n, 0.4, 1.4, [wc.shade(col, -0.4), wc.shade(col, 0.3)], a || 0.25, R(seed)); x.restore(); }
  function lift(x, pts, a, seed, col) { wc.wash(x, pts, { c: col || '#fff7ea', a: a, n: 4, v: 0.14, r: R(seed), d: 2 }); }
  function chaikin(p, it, closed) { for (var k = 0; k < (it || 2); k++) { var q = [], n = p.length, i, m = closed ? n : n - 1; if (!closed) q.push(p[0]); for (i = 0; i < m; i++) { var a = p[i], b = p[(i + 1) % n]; q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } if (!closed) q.push(p[n - 1]); p = q; } return p; }
  function dens(p, st) { var q = [], n = p.length, i, k; for (i = 0; i < n; i++) { var a = p[i], b = p[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(L / (st || 20))); for (k = 0; k < m; k++) q.push([a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m]); } return q; }
  function rectP(x0, y0, x1, y1, st) { return dens([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], st || 20); }
  // 鉛筆の斜線（陰の所に、同じ向きで何本も）
  function hatch(x, poly, ang, gap, w, a, seed, col) { var r = R(seed), b = bbox(poly), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, D = Math.hypot(b[2] - b[0], b[3] - b[1]) / 2 + 4, ca = Math.cos(ang), sa = Math.sin(ang), d; x.save(); P(x, poly, true); x.clip(); x.strokeStyle = wc.rgba(col || '#3a3446', a); x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); for (d = -D; d < D; d += gap * (0.8 + r() * 0.4)) { var px = cx - sa * d, py = cy + ca * d, l0 = -D * (0.5 + r() * 0.5), l1 = D * (0.5 + r() * 0.5); x.moveTo(px + ca * l0 + (r() - 0.5) * 3, py + sa * l0); x.lineTo(px + ca * l1, py + sa * l1 + (r() - 0.5) * 3); } x.stroke(); x.restore(); }
  // にじみの花（水がもどって、ふちに色がたまった所）
  function bloom(x, cx, cy, rx, ry, col, a, seed) { var r = R(seed); wc.wash(x, wc.blobPts(cx, cy, rx, ry, 14, r, 0.4), { c: col, a: a, n: 3, v: 0.32, r: r, d: 3, edge: Math.min(0.8, a * 1.3), ec: wc.shade(col, -0.3), ew: 1.1 }); }
  // 影（机に落ちる、にじんだ影）
  function shadowW(x, pts, a, seed, dx, dy) { wf(x, pts.map(function (q) { return [q[0] + (dx || 6), q[1] + (dy || 8)]; }), '#120804', { a: a || 0.38, base: 0, edge: 0, n: 4, v: 0.08, seed: seed }); }
  // 木の天板（水彩の板目）。rc=[x0,y0,w,h]、seams=板のつぎめの y、knots=[[x,y,向き],…]
  // part: 1=下塗り 2=板目 3=節・つぎめ・粒（重い仕事を分けて描く時）。なしで全部
  function wood(x, rc, seams, seed, knots, part) {
    var r = R((seed || 3) + (part || 0) * 101), X0 = rc[0], Y0 = rc[1], Wd = rc[2], Hd = rc[3], ys = [Y0].concat(seams || [], [Y0 + Hd]), i, k, all = !part;
    if (all || part === 1) { x.fillStyle = '#6e462d'; x.fillRect(X0, Y0, Wd, Hd);
    for (i = 0; i < ys.length - 1; i++) wf(x, [[X0 - 12, ys[i]], [X0 + Wd + 12, ys[i] + (r() - 0.5) * 6], [X0 + Wd + 12, ys[i + 1]], [X0 - 12, ys[i + 1]]], wc.shade('#7b5034', (r() - 0.5) * 0.3), { a: 0.6, n: 5, v: 0.02, base: 0, edge: 0, r: r });
    for (i = 0; i < 34; i++) wc.blob(x, X0 + r() * Wd, Y0 + r() * Hd, 90 + r() * 200, 14 + r() * 26, { c: r() < 0.5 ? '#946240' : '#4a2c1a', a: 0.16, n: 4, r: r, v: 0.3 }); }
    if (!all && part !== 2 && part !== 3) return;
    // 板目: 細い筆で流す（ところどころ太く、かすれる）
    if (all || part === 2) for (i = 0; i < 120; i++) { var y0 = Y0 + r() * Hd, ph = r() * 6, amp = 1 + r() * 5, fr = 0.002 + r() * 0.004, xa = X0 - 100 + r() * Wd, len = 200 + r() * 800, pts = []; for (k = 0; k <= 12; k++) { var X = xa + len * k / 12; pts.push([X, y0 + Math.sin(X * fr + ph) * amp * 3 + Math.sin(X * 0.021 + ph) * amp * 0.5]); } wc.brush(x, pts, { w0: 0.8 + r() * 2.4, w1: 0.5 + r() * 1.2, c: r() < 0.72 ? '#3e2414' : '#b07a52', a: 0.12 + r() * 0.18, r: r, taper: true, rough: 0.35 }); }
    if (!all && part !== 3) return;
    // 節（水がたまって濃くなった輪）
    (knots || []).forEach(function (q, j) { for (k = 6; k >= 0; k--) pl(x, ell(q[0], q[1], 6 + k * 10, 2.4 + k * 2.8, 26, q[2]), true, 0.22 - k * 0.022, 60 + j * 9 + k, '#3a2010', 1.1); wf(x, ell(q[0], q[1], 6, 2.6, 10, q[2]), '#3e2212', { a: 0.6, edge: 0.3, n: 3, r: r }); });
    (seams || []).forEach(function (y) { wc.brush(x, [[X0, y], [X0 + Wd / 2, y + 2], [X0 + Wd, y + 3]], { w0: 3.4, w1: 2.6, c: '#24140c', a: 0.62, r: r, rough: 0.4 }); wc.brush(x, [[X0, y + 3.5], [X0 + Wd / 2, y + 5], [X0 + Wd, y + 6.5]], { w0: 1.6, w1: 1.2, c: '#c89870', a: 0.25, r: r, rough: 0.5 }); });
    gran(x, [[X0, Y0], [X0 + Wd, Y0], [X0 + Wd, Y0 + Hd], [X0, Y0 + Hd]], '#6e462d', 1600, (seed || 3) + 9, 0.2);
  }
  // 紙の目（かけ算で全体に重ねる。小さな模様をくり返す）
  var grainT = null;
  function grainTile() { if (grainT) return grainT; var T = 160, c = wc.canvas(T, T), x = c.getContext('2d'), r = R(990), i; x.fillStyle = '#ffffff'; x.fillRect(0, 0, T, T); for (i = 0; i < 16; i++) wc.blob(x, r() * T, r() * T, 14 + r() * 30, 10 + r() * 20, { c: '#ddd2c0', a: 0.4, n: 3, r: r, v: 0.4 }); x.lineCap = 'round'; for (i = 0; i < 90; i++) { var fx = r() * T, fy = r() * T, an = r() * 6.28, L = 3 + r() * 8; x.strokeStyle = 'rgba(150,130,110,' + (0.08 + r() * 0.12) + ')'; x.lineWidth = 0.5; x.beginPath(); x.moveTo(fx, fy); x.quadraticCurveTo(fx + Math.cos(an + 0.6) * L * 0.5, fy + Math.sin(an + 0.6) * L * 0.5, fx + Math.cos(an) * L, fy + Math.sin(an) * L); x.stroke(); } for (i = 0; i < 1100; i++) { x.fillStyle = r() < 0.6 ? 'rgba(110,90,74,0.2)' : 'rgba(255,255,255,0.6)'; x.fillRect(r() * T, r() * T, 0.6 + r() * 0.8, 0.6 + r() * 0.8); } return (grainT = c); }
  function paperGrain(x, rc, a) { x.save(); x.globalCompositeOperation = 'multiply'; x.globalAlpha = a == null ? 0.6 : a; x.fillStyle = x.createPattern(grainTile(), 'repeat'); x.fillRect(rc[0], rc[1], rc[2], rc[3]); x.restore(); }
  // 半纏の白い十字（筆で二本）
  function crossW(x, px, py, s, a, seed) { var r = R(seed), an = (r() - 0.5) * 0.5, co = Math.cos(an), si = Math.sin(an); wc.brush(x, [[px - co * s, py - si * s], [px + co * s, py + si * s]], { w0: s * 0.42, w1: s * 0.3, c: '#e2e9f4', a: a, r: r, rough: 0.2 }); wc.brush(x, [[px + si * s * 1.05, py - co * s * 1.05], [px - si * s, py + co * s]], { w0: s * 0.42, w1: s * 0.3, c: '#e2e9f4', a: a, r: r, rough: 0.2 }); }
  // そで（中心の線と太さから、にじんだ布の形を作る）
  function sleevePoly(cl, ws) { var c = chaikin(cl, 2, false), n = c.length, L = [], Rr = [], i; for (i = 0; i < n; i++) { var a = c[Math.max(0, i - 1)], b = c[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, f = i / (n - 1) * (ws.length - 1), k = Math.min(ws.length - 2, Math.floor(f)), w = (ws[k] + (ws[k + 1] - ws[k]) * (f - k)) / 2; L.push([c[i][0] - dy / l * w, c[i][1] + dx / l * w]); Rr.push([c[i][0] + dy / l * w, c[i][1] - dx / l * w]); } return { poly: L.concat(Rr.slice().reverse()), c: c, L: L, R: Rr }; }
  Dk.kit = { wf: wf, pl: pl, gran: gran, lift: lift, hatch: hatch, bloom: bloom, chaikin: chaikin, dens: dens, rectP: rectP, shadow: shadowW, wood: wood, paperGrain: paperGrain, crossW: crossW, sleevePoly: sleevePoly };

  // ---------- 置き場所（机の上の単位。1cm ≒ 10） ----------
  var SHEETS = [[268, 408, -0.020], [564, 405, 0.012], [861, 409, -0.008], [1158, 404, 0.016]], SW = 300, SHH = 212;
  var NX0 = 124, NW = 98.6, COIN = [950, 296];
  var HEAD = [1205, 560], HROT = -0.55, EYES = [[-36, 6, 26], [-70, 7, 12]]; // 目: 手前（右目）と、鼻のむこうの左目（うつぶせで、顔は横向き）
  var POS = Dk.POS = {
    scarf: [962, 818], juice: [1150, 300], mug: [1018, 268], coin: [950, 306], crumbs: [862, 468], cat: [772, 262], ruler: [568, 420], stickers: [505, 228], book: [240, 152],
    lamp: [1290, 150], head: HEAD
  };
  function sheetPts(s, g) { return rectPts(s[0], s[1], SW + (g || 0) * 2, SHH + (g || 0) * 2, s[2]); }
  function paperClip(x) { x.beginPath(); SHEETS.forEach(function (s) { var p = sheetPts(s); x.moveTo(p[0][0], p[0][1]); for (var i = 1; i < 4; i++) x.lineTo(p[i][0], p[i][1]); x.closePath(); }); x.clip(); }
  function onPaper(px, py) { for (var i = 0; i < 4; i++) { var s = SHEETS[i], co = Math.cos(-s[2]), si = Math.sin(-s[2]), dx = px - s[0], dy = py - s[1], u = dx * co - dy * si, v = dx * si + dy * co; if (Math.abs(u) <= SW / 2 && Math.abs(v) <= SHH / 2) return true; } return false; }
  function head(u, v) { var co = Math.cos(HROT), si = Math.sin(HROT); return [HEAD[0] + u * co - v * si, HEAD[1] + u * si + v * co]; }
  Dk.head = head; Dk.HROT = HROT; Dk.EYES = EYES;
  Dk.eye = function (i) { var e = EYES[i]; return head(e[0], e[1]); };

  // ---------- 赤い線（あなたの十二夜の跡）。紙の端から、机の外へ ----------
  var LINE = [], OFF = [];
  function buildLine(trails) {
    LINE = []; var i, k, prev = null, n = 40, NC = 9;
    for (i = 0; i < 12; i++) {
      // 一夜の跡を、紙の幅に入るように大きくならす（九つの点の平均を、なめらかにつなぐ）
      var tr = trails[i], ys = [], cp = [], c;
      for (c = 0; c < NC; c++) { var v = 0, m = 0;
        if (tr && tr.length > 4) { var j0 = Math.floor(c / NC * tr.length), j1 = Math.floor((c + 1) / NC * tr.length), j; for (j = j0; j < j1; j++) if (tr[j] >= 0) { v += tr[j]; m++; } v = m ? v / m : (cp.length ? cp[cp.length - 1] : 300); }
        else v = 300 + Math.sin(i * 1.7 + c * 0.9) * 70;
        cp.push(K.clamp(v, 80, 480)); }
      for (k = 0; k <= n; k++) { var fu = k / n * (NC - 1), q = Math.min(NC - 2, Math.floor(fu)), fr = fu - q, p0 = cp[Math.max(0, q - 1)], p1 = cp[q], p2 = cp[q + 1], p3 = cp[Math.min(NC - 1, q + 2)]; ys.push(K.clamp(0.5 * (2 * p1 + (-p0 + p2) * fr + (2 * p0 - 5 * p1 + 4 * p2 - p3) * fr * fr + (-p0 + 3 * p1 - 3 * p2 + p3) * fr * fr * fr), 70, 490)); }
      if (prev != null) { var d = prev - ys[0]; for (k = 0; k <= n; k++) ys[k] += d * (1 - K.smooth(k / (n * 0.4))); }
      if (i === 11) for (k = 0; k <= n; k++) { var e = K.smooth((k / n - 0.62) / 0.38); ys[k] = K.lerp(ys[k], 300, e); }
      for (k = i ? 1 : 0; k <= n; k++) LINE.push([NX0 + NW * (i + k / n), 344 + (ys[k] - 70) / 420 * 128]);
      prev = ys[n];
    }
    var a0 = LINE[0]; OFF = bez([a0[0], a0[1]], [a0[0] - 60, a0[1] + 30], [70, 600], [150, 690], 18).concat(bez([150, 690], [180, 720], [198, 750], [206, 772], 6).slice(1)).concat([[208, 795], [211, 880]]);
    Dk.DOT = LINE[LINE.length - 1];
  }
  function lineY(px) { if (px <= LINE[0][0]) return LINE[0][1]; var i = Math.min(LINE.length - 2, Math.max(0, Math.floor((px - NX0) / (NW / 40)))); while (i > 0 && LINE[i][0] > px) i--; while (i < LINE.length - 2 && LINE[i + 1][0] < px) i++; var a = LINE[i], b = LINE[i + 1], f = (px - a[0]) / Math.max(0.01, b[0] - a[0]); return a[1] + (b[1] - a[1]) * K.clamp(f, 0, 1); }
  Dk.lineY = lineY;

  // ---------- シール ----------
  var KINDS = ['foot', 'ball', 'bird', 'whale', 'turtle', 'note', 'omelet', 'star', 'golf', 'donut', 'pencil'];
  Dk.KINDS = KINDS;
  function kindOf(i) { try { if (K.Scene && K.Scene.stkKind) return K.Scene.stkKind(i + 1); } catch (e) { /* */ } return KINDS[i]; }
  Dk.kindOf = kindOf;
  // K.save.stk の形が決まっていなくても読めるように（枚数・夜の番号・種類の名前・ true/false の列）
  Dk.stk = function () {
    var s = K.save && K.save.stk, got = [], cats = [], i;
    for (i = 0; i < 11; i++) got.push(false); for (i = 0; i < 9; i++) cats.push(false);
    function idxG(q, j) { if (q === true) return j; if (typeof q === 'number') return q - 1; if (typeof q === 'string') { if (/^\d+$/.test(q)) return +q - 1; return KINDS.indexOf(q); } if (q && typeof q === 'object') return idxG(q.night != null ? q.night : q.k, j); return -1; }
    function idxC(q, j) { if (q === true) return j; if (typeof q === 'number') return q - 2; if (typeof q === 'string') { var m = /(\d+)/.exec(q); return m ? +m[1] - 2 : -1; } if (q && typeof q === 'object') return idxC(q.night, j); return -1; }
    function mark(arr, v, f) { if (v == null || v === false) return; if (typeof v === 'number') { for (i = 0; i < Math.min(v, arr.length); i++) arr[i] = true; return; } if (Array.isArray(v)) { v.forEach(function (q, j) { var n = f(q, j); if (n >= 0 && n < arr.length) arr[n] = true; }); return; } if (typeof v === 'object') Object.keys(v).forEach(function (q) { if (v[q]) { var n = f(q, 0); if (n >= 0 && n < arr.length) arr[n] = true; } }); }
    if (s) { mark(got, s.got, idxG); mark(cats, s.cats, idxC); }
    var n = 0; got.forEach(function (b) { if (b) n++; }); cats.forEach(function (b) { if (b) n++; });
    return { got: got, cats: cats, n: n };
  };
  // ひとつのシール（中心 0,0・半径 1 ぐらい）。白いふちつきで型ぬき
  function stkPath(x, k) {
    x.beginPath();
    if (k === 'foot') { x.ellipse(0, 0.25, 0.48, 0.72, 0, 0, 7); [[-0.42, -0.7, 0.17], [-0.12, -0.86, 0.15], [0.16, -0.84, 0.13], [0.38, -0.7, 0.11], [0.52, -0.5, 0.1]].forEach(function (q) { x.moveTo(q[0] + q[2], q[1]); x.arc(q[0], q[1], q[2], 0, 7); }); }
    else if (k === 'bird') { x.ellipse(-0.05, 0.1, 0.72, 0.55, -0.2, 0, 7); x.moveTo(0.5, -0.38); x.arc(0.42, -0.3, 0.34, 0, 7); }
    else if (k === 'whale') { x.moveTo(-0.95, 0.15); x.quadraticCurveTo(-0.9, -0.62, 0.1, -0.58); x.quadraticCurveTo(0.8, -0.5, 0.82, 0.1); x.lineTo(1.05, -0.3); x.lineTo(1.08, 0.42); x.lineTo(0.8, 0.3); x.quadraticCurveTo(0.2, 0.62, -0.95, 0.15); }
    else if (k === 'turtle') { x.ellipse(0, 0, 0.72, 0.56, 0, 0, 7); x.moveTo(1.05, -0.05); x.arc(0.86, -0.05, 0.22, 0, 7); }
    else if (k === 'note') { x.ellipse(-0.3, 0.55, 0.38, 0.28, -0.4, 0, 7); x.rect(-0.02, -0.9, 0.18, 1.45); x.moveTo(0.1, -0.92); x.quadraticCurveTo(0.7, -0.62, 0.58, -0.05); x.quadraticCurveTo(0.5, -0.45, 0.12, -0.5); }
    else if (k === 'omelet') { x.moveTo(-0.95, 0.3); x.quadraticCurveTo(-0.9, -0.62, 0, -0.62); x.quadraticCurveTo(0.95, -0.6, 0.95, 0.3); x.quadraticCurveTo(0, 0.5, -0.95, 0.3); }
    else if (k === 'star') { for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 0.42 : 0.98; if (i) x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else x.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath(); }
    else if (k === 'pencil') { x.moveTo(-0.95, -0.2); x.lineTo(0.55, -0.2); x.lineTo(0.98, 0); x.lineTo(0.55, 0.2); x.lineTo(-0.95, 0.2); x.closePath(); }
    else if (k === 'cat') { x.moveTo(-0.72, -0.25); x.lineTo(-0.66, -0.92); x.lineTo(-0.24, -0.55); x.quadraticCurveTo(0, -0.62, 0.24, -0.55); x.lineTo(0.66, -0.92); x.lineTo(0.72, -0.25); x.quadraticCurveTo(0.86, 0.62, 0, 0.66); x.quadraticCurveTo(-0.86, 0.62, -0.72, -0.25); }
    else { x.arc(0, 0, 0.82, 0, 7); }
  }
  function stkArt(x, k) {
    var C2 = { foot: '#b77a4c', ball: '#e0a51e', bird: '#5aa0d8', whale: '#3f74b8', turtle: '#6f9a4a', note: '#2a2f52', omelet: '#f2c84a', star: '#f2c443', golf: '#f6f4ee', donut: '#f0a0b4', pencil: '#e7b54a', cat: '#e39a4c' }[k] || '#d8402c';
    x.save(); stkPath(x, k); x.clip(); x.fillStyle = C2; x.fillRect(-1.2, -1.2, 2.4, 2.4);
    if (k === 'ball') { x.fillStyle = '#d8402c'; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 1, -0.5, 0.6); x.fill(); x.fillStyle = '#2f77c9'; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 1, 1.6, 2.7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 1, 3.7, 4.8); x.fill(); }
    if (k === 'donut') { x.fillStyle = '#d9a46a'; x.beginPath(); x.arc(0, 0, 0.82, 0, 7); x.fill(); x.fillStyle = '#f39ab6'; x.beginPath(); for (var i = 0; i <= 12; i++) { var a = i / 12 * 6.283, rr = 0.68 + 0.08 * Math.sin(i * 2.3); x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, 0.3, 0, 7); x.fill(); ['#2f77c9', '#f2c443', '#6f9a4a'].forEach(function (c, j) { x.fillStyle = c; x.fillRect(-0.5 + j * 0.36, -0.45 + (j % 2) * 0.8, 0.16, 0.06); }); }
    if (k === 'omelet') { x.fillStyle = '#d8402c'; x.beginPath(); x.moveTo(-0.5, -0.1); x.quadraticCurveTo(0, -0.4, 0.5, -0.15); x.lineTo(0.5, -0.02); x.quadraticCurveTo(0, -0.26, -0.5, 0.04); x.fill(); }
    if (k === 'golf') { x.fillStyle = 'rgba(150,150,160,0.5)'; for (var j = 0; j < 9; j++) { x.beginPath(); x.arc(-0.45 + (j % 3) * 0.45, -0.45 + Math.floor(j / 3) * 0.45, 0.08, 0, 7); x.fill(); } }
    if (k === 'pencil') { x.fillStyle = '#f3dcb6'; x.fillRect(0.55, -0.3, 0.5, 0.6); x.fillStyle = '#3a3a48'; x.fillRect(0.86, -0.08, 0.2, 0.16); x.fillStyle = '#d98284'; x.fillRect(-1, -0.3, 0.22, 0.6); }
    if (k === 'turtle') { x.strokeStyle = '#3f6a2a'; x.lineWidth = 0.08; x.beginPath(); x.moveTo(-0.3, -0.5); x.lineTo(-0.3, 0.5); x.moveTo(0.3, -0.5); x.lineTo(0.3, 0.5); x.moveTo(-0.7, 0); x.lineTo(0.7, 0); x.stroke(); }
    if (k === 'whale') { x.fillStyle = '#d7e8f4'; x.beginPath(); x.ellipse(-0.1, 0.3, 0.7, 0.18, 0.05, 0, 7); x.fill(); x.fillStyle = '#122040'; x.beginPath(); x.arc(-0.55, -0.08, 0.07, 0, 7); x.fill(); }
    if (k === 'bird') { x.fillStyle = '#e0a51e'; x.beginPath(); x.moveTo(0.72, -0.34); x.lineTo(0.95, -0.24); x.lineTo(0.72, -0.18); x.fill(); x.fillStyle = '#122040'; x.beginPath(); x.arc(0.48, -0.36, 0.07, 0, 7); x.fill(); }
    if (k === 'cat') { x.fillStyle = '#b8642a'; x.fillRect(-0.12, -0.6, 0.08, 0.3); x.fillRect(0.06, -0.6, 0.08, 0.3); x.fillStyle = '#1a1420'; x.beginPath(); x.ellipse(-0.3, 0, 0.07, 0.11, 0, 0, 7); x.ellipse(0.3, 0, 0.07, 0.11, 0, 0, 7); x.fill(); x.fillStyle = '#e07a8a'; x.beginPath(); x.moveTo(-0.08, 0.18); x.lineTo(0.08, 0.18); x.lineTo(0, 0.28); x.fill(); }
    if (k === 'star' || k === 'foot' || k === 'note') { x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.ellipse(-0.25, -0.3, 0.3, 0.12, -0.5, 0, 7); x.fill(); }
    x.restore();
  }
  // o: {peel: はがした跡, rot}
  // シールの絵は、遊びの中と同じもの（K.Scene.putStk）。はがした跡は、その形の台紙のつや
  var peelCache = {};
  function peelArt(k) { if (peelCache[k]) return peelCache[k]; var a = K.Scene.stkArt(k), c = wc.canvas(a.width, a.height), y = c.getContext('2d'); y.drawImage(a, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#9aa2ac'; y.fillRect(0, 0, c.width, c.height); var d = wc.canvas(a.width, a.height), z = d.getContext('2d'); z.drawImage(c, 0, 0); z.globalCompositeOperation = 'source-over'; var e = wc.canvas(a.width, a.height), w = e.getContext('2d'); w.drawImage(a, 0, 0); w.globalCompositeOperation = 'source-in'; w.fillStyle = '#e8edf0'; w.fillRect(0, 0, e.width, e.height); z.drawImage(e, a.width * 0.03, a.height * 0.03, a.width * 0.94, a.height * 0.94); z.fillStyle = 'rgba(255,255,255,0.5)'; z.globalCompositeOperation = 'source-atop'; z.beginPath(); z.ellipse(a.width * 0.38, a.height * 0.34, a.width * 0.2, a.height * 0.06, -0.6, 0, 7); z.fill(); return (peelCache[k] = d); }
  // o: {peel: はがした跡, rot}
  Dk.sticker = function (x, k, cx, cy, s, o) {
    o = o || {}; var Sc = K.Scene;
    if (Sc && Sc.putStk && Sc.stkArt) { if (!o.peel) { Sc.putStk(x, k, cx, cy, s * 2.1, o.rot || 0); return; } var pa = peelArt(k), D = s * 2.1 * 1.3; x.save(); x.translate(cx, cy); x.rotate(o.rot || 0); x.drawImage(pa, -D / 2, -D / 2, D, D); x.restore(); return; }
    x.save(); x.translate(cx, cy); x.rotate(o.rot || 0); x.scale(s, s); x.lineJoin = 'round';
    if (o.peel) { stkPath(x, k); x.lineWidth = 0.36; x.strokeStyle = '#eef0f2'; x.stroke(); x.fillStyle = '#e7ecef'; x.fill(); x.lineWidth = 0.05; x.strokeStyle = 'rgba(110,118,130,0.75)'; stkPath(x, k); x.stroke(); x.restore(); return; }
    x.save(); x.translate(0.07, 0.1); stkPath(x, k); x.lineWidth = 0.34; x.strokeStyle = 'rgba(40,30,30,0.28)'; x.stroke(); x.restore();
    stkPath(x, k); x.lineWidth = 0.3; x.strokeStyle = '#fbfaf6'; x.stroke(); stkArt(x, k); stkPath(x, k); x.lineWidth = 0.05; x.strokeStyle = 'rgba(40,40,60,0.55)'; x.stroke(); x.restore();
  };

  // ---------- 点の顔（三夜にクレヨンで描かれた顔） ----------
  // mood: 0 ふつう 1 おどろき 2 てれる（ほっぺ）。b: 1秒12コマの番号
  Dk.face = function (x, cx, cy, r, mood, b) {
    var j = function (k) { return (H(k, b, 77) - 0.5) * r * 0.08; }; x.save(); x.translate(cx, cy); x.lineCap = 'round'; x.strokeStyle = '#17131f'; x.fillStyle = '#17131f';
    x.beginPath(); x.ellipse(-r * 0.34 + j(1), -r * 0.16 + j(2), r * 0.13, r * (mood === 1 ? 0.2 : 0.16), 0, 0, 7); x.ellipse(r * 0.32 + j(3), -r * 0.2 + j(4), r * 0.12, r * (mood === 1 ? 0.19 : 0.15), 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,240,230,0.9)'; x.beginPath(); x.arc(-r * 0.3 + j(1), -r * 0.23 + j(2), r * 0.045, 0, 7); x.arc(r * 0.36 + j(3), -r * 0.27 + j(4), r * 0.042, 0, 7); x.fill(); x.fillStyle = '#17131f';
    x.lineWidth = r * 0.12; x.beginPath(); if (mood === 1) x.ellipse(j(5), r * 0.36, r * 0.13, r * 0.16, 0, 0, 7); else { x.moveTo(-r * 0.36 + j(5), r * 0.22); x.quadraticCurveTo(j(6), r * (mood === 2 ? 0.62 : 0.52), r * 0.38 + j(7), r * 0.2); } x.stroke();
    if (mood === 2) { x.strokeStyle = 'rgba(255,170,190,0.95)'; x.lineWidth = r * 0.07; [-1, 1].forEach(function (s) { for (var i = 0; i < 3; i++) { x.beginPath(); x.moveTo(s * r * 0.5 + i * r * 0.1 - r * 0.1, r * 0.06 + j(8 + i)); x.lineTo(s * r * 0.5 + i * r * 0.1, r * 0.24 + j(9 + i)); x.stroke(); } }); }
    x.restore();
  };

  // ---------- 机と部屋 ----------
  // 机の天板（板目の水彩）と、手前のふち、床。DW×HC の絵の外は描かない（カメラはこの中だけを動く）
  function pRoom(x, part) {
    var r = R(3), i, kn = [[372, 712, 0.1], [1004, 92, -0.05], [694, 600, 0.05]];
    if (part === 2 || part === 3) { wood(x, [-20, -40, DW + 40, 806], [180, 480], 3, kn, part); if (part === 2) return; }
    else {
    wf(x, [[-40, 760], [DW + 40, 760], [DW + 40, HC + 40], [-40, HC + 40]], '#3e3034', { c2: '#2a2024', a: 0.97, n: 6, v: 0.03, base: 0.9, edge: 0, r: r });
    for (i = 0; i < 7; i++) wc.brush(x, [[-40, 812 + i * 15 + r() * 6], [DW / 2, 811 + i * 15 + r() * 6], [DW + 40, 810 + i * 15 + r() * 6]], { w0: 2, w1: 2, c: '#54424a', a: 0.16, r: r, rough: 0.5 });
    wood(x, [-20, -40, DW + 40, 806], [180, 480], 3, kn, part || 0); if (part === 1) return; }
    // 手前のふち（木口）と、床に落ちる机の影
    wf(x, dens([[-20, 758], [DW + 20, 756], [DW + 20, 796], [-20, 798]], 60), '#4a2c1a', { c2: '#341c0e', a: 0.96, n: 5, v: 0.015, edge: 0.55, ec: '#160a04', r: r });
    wc.brush(x, [[-20, 760], [DW / 2, 758], [DW + 20, 759]], { w0: 2.6, w1: 2.4, c: '#d0a078', a: 0.32, r: r, rough: 0.4 });
    wf(x, [[-40, 798], [DW + 40, 796], [DW + 40, 850], [-40, 854]], '#0a0608', { a: 0.5, n: 5, v: 0.08, base: 0, edge: 0, r: r });
    // 子どもが机につけた、鉛筆のいたずら書き
    pencil(x, [[600, 720], [612, 708], [626, 722], [640, 706]], 1.2, 0.35, 5); pencil(x, [[90, 120], [130, 116]], 1, 0.3, 6); x.save(); x.globalAlpha = 0.3; K.sceneText(x, 'ミチ', 660, 746, 14, { col: '#3a3440', rot: -0.08 }); x.restore();
  }
  // 古い輪じみ（机の上）
  function ringStain(x, cx, cy, rr, a, seed, col) { var r = R(seed), i, q = wc.hex(col || '#3a2414'), cs = function (k) { return 'rgba(' + q[0] + ',' + q[1] + ',' + q[2] + ',' + k + ')'; }; x.save(); x.lineCap = 'round'; for (i = 0; i < 3; i++) { x.strokeStyle = cs(a * (i ? 0.45 : 0.9)); x.lineWidth = i ? 1.2 : 2.6; x.beginPath(); for (var k = 0; k <= 40; k++) { var t = k / 40 * 6.283 + i, qq = rr * (1 + (r() - 0.5) * 0.04) + i * 1.6; if (k) x.lineTo(cx + Math.cos(t) * qq, cy + Math.sin(t) * qq); else x.moveTo(cx + Math.cos(t) * qq, cy + Math.sin(t) * qq); } x.stroke(); } x.fillStyle = cs(a * 0.14); x.beginPath(); x.arc(cx, cy, rr, 0, 7); x.fill(); x.restore(); }
  // 桜の花（五まい）
  function sakura(x, cx, cy, s, col, lw) { var i; x.save(); x.translate(cx, cy); x.strokeStyle = col; x.lineWidth = lw; for (i = 0; i < 5; i++) { x.save(); x.rotate(i * 1.2566); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(-s * 0.55, -s * 0.6, -s * 0.22, -s); x.lineTo(0, -s * 0.82); x.lineTo(s * 0.22, -s); x.quadraticCurveTo(s * 0.55, -s * 0.6, 0, 0); x.stroke(); x.restore(); } x.fillStyle = col; x.beginPath(); x.arc(0, 0, s * 0.16, 0, 7); x.fill(); x.restore(); }

  // ---------- 100円玉（紙の下から、少しのぞく）。水彩の灰色と、鉛筆のふち ----------
  function coin(x, cx, cy, rr) {
    var r = R(171), i; shadowW(x, ell(cx, cy, rr + 1, rr + 0.8, 20), 0.42, 172, 2, 2.6);
    wf(x, ell(cx, cy, rr, rr, 28), '#b8bcc0', { c2: '#8c9298', a: 0.97, n: 6, v: 0.012, base: 0.85, edge: 0.6, ec: '#4a4e56', r: r });
    lift(x, ell(cx - rr * 0.3, cy - rr * 0.36, rr * 0.5, rr * 0.28, 12, -0.6), 0.6, 173, '#f6f8f8');
    x.save(); x.lineCap = 'round'; x.lineWidth = 0.5; for (i = 0; i < 64; i++) { var a = i / 64 * 6.2832; x.strokeStyle = i % 2 ? 'rgba(60,62,70,0.55)' : 'rgba(255,255,255,0.5)'; x.beginPath(); x.moveTo(cx + Math.cos(a) * (rr - 0.3), cy + Math.sin(a) * (rr - 0.3)); x.lineTo(cx + Math.cos(a) * (rr - 1.5), cy + Math.sin(a) * (rr - 1.5)); x.stroke(); } x.restore();
    pl(x, ell(cx, cy, rr - 2.4, rr - 2.4, 26), true, 0.55, 174, '#4a4e58', 0.7);
    x.save(); x.globalAlpha = 0.8; K.sceneText(x, '100', cx, cy + rr * 0.32, rr * 0.72, { col: '#4e525c' }); x.restore();
    [[-5.2, -4.2], [0, -6.4], [5.2, -4.2]].forEach(function (q) { sakura(x, cx + q[0], cy + q[1], 2.3, 'rgba(70,72,80,0.7)', 0.45); });
  }
  // こすり出し（紙の上の月）
  function rubbing(x, cx, cy, rr, r) {
    var i; x.save(); x.beginPath(); x.arc(cx, cy, rr + 1.5, 0, 7); x.clip(); x.lineCap = 'round';
    for (i = 0; i < 60; i++) { var y = cy - rr - 2 + i * (rr * 2 + 4) / 60; x.strokeStyle = 'rgba(70,70,84,' + (0.18 + r() * 0.12) + ')'; x.lineWidth = 0.9 + r() * 0.6; x.beginPath(); x.moveTo(cx - rr - 4, y + 6); x.lineTo(cx + rr + 4, y - 6); x.stroke(); }
    x.lineWidth = 0.6; for (i = 0; i < 96; i++) { var a = i / 96 * 6.2832; if (i % 2) continue; x.strokeStyle = 'rgba(50,50,62,0.6)'; x.beginPath(); x.moveTo(cx + Math.cos(a) * (rr + 0.4), cy + Math.sin(a) * (rr + 0.4)); x.lineTo(cx + Math.cos(a) * (rr - 1.2), cy + Math.sin(a) * (rr - 1.2)); x.stroke(); }
    x.strokeStyle = 'rgba(46,46,60,0.65)'; x.lineWidth = 1.3; x.beginPath(); x.arc(cx, cy, rr - 2.2, 0, 7); x.stroke();
    x.save(); x.globalAlpha = 0.75; K.sceneText(x, '100', cx, cy + rr * 0.3, rr * 0.7, { col: '#282836' }); x.restore();
    [[-5.2, -4.2], [0, -6.4], [5.2, -4.2]].forEach(function (q) { sakura(x, cx + q[0], cy + q[1], 2.3, 'rgba(40,40,54,0.62)', 0.55); });
    x.restore();
  }

  // ---------- 紙（十二夜の絵の紙。にじんだ影と、鉛筆のふち） ----------
  function pSheets(x) {
    var r = R(21), i;
    SHEETS.forEach(function (s, n) {
      var p = sheetPts(s); shadowW(x, dens(sheetPts(s, 3), 40), 0.34, 22 + n, 5, 8);
      x.fillStyle = '#f2e9d3'; P(x, p, true); x.fill(); x.save(); P(x, p, true); x.clip();
      for (i = 0; i < 10; i++) wc.blob(x, s[0] + (r() - 0.5) * SW, s[1] + (r() - 0.5) * SHH, 30 + r() * 60, 18 + r() * 40, { c: '#d6c7a8', a: 0.1, r: r, n: 5 });
      x.fillStyle = 'rgba(120,96,64,0.08)'; for (i = 0; i < 500; i++) x.fillRect(s[0] - SW / 2 - 10 + r() * (SW + 20), s[1] - SHH / 2 - 10 + r() * (SHH + 20), 0.8 + r(), 0.8);
      // 心電図の記録紙: うすい赤の目もり（小さい目 5、大きい目 25。遊びの紙の方眼と同じ比）と、はしの印刷（気づく人だけ気づく）
      x.save(); x.translate(s[0], s[1]); x.rotate(s[2]); x.lineWidth = 0.6; x.strokeStyle = 'rgba(214,110,100,0.22)'; var gx;
      for (gx = -SW / 2; gx <= SW / 2; gx += 5) { x.globalAlpha = Math.round((gx + SW / 2) / 5) % 5 === 0 ? 1.6 : 1; x.beginPath(); x.moveTo(gx, -SHH / 2); x.lineTo(gx, SHH / 2); x.stroke(); }
      for (gx = -SHH / 2; gx <= SHH / 2; gx += 5) { x.globalAlpha = Math.round((gx + SHH / 2) / 5) % 5 === 0 ? 1.6 : 1; x.beginPath(); x.moveTo(-SW / 2, gx); x.lineTo(SW / 2, gx); x.stroke(); } x.globalAlpha = 1;
      x.fillStyle = 'rgba(150,70,64,0.55)'; x.font = '7px sans-serif'; x.textBaseline = 'top'; x.fillText('II   25mm/s   10mm/mV', -SW / 2 + 6, -SHH / 2 + 4); x.restore();
      x.strokeStyle = 'rgba(160,130,90,0.18)'; x.lineWidth = 7; P(x, p, true); x.stroke(); x.restore();
      pl(x, dens(p, 30), true, 0.5, 30 + n, '#6e5838', 0.9);
    });
  }
  // マスキングテープ（紙のつぎめ）
  function pTape(x) {
    var r = R(31); [[414, 302, 0.1], [413, 510, -0.08], [711, 300, -0.06], [712, 512, 0.12], [1009, 298, 0.05], [1010, 510, -0.1], [120, 306, -0.5]].forEach(function (q, i) {
      var w = 30, h = 50, p = [], k; for (k = 0; k <= 6; k++) p.push([-w / 2 + w * k / 6, -h / 2 + (r() - 0.5) * 4]); for (k = 6; k >= 0; k--) p.push([-w / 2 + w * k / 6, h / 2 + (r() - 0.5) * 4]); p = rot(p, [q[0], q[1]], q[2]); wf(x, p, '#e8d6a0', { a: 0.62, n: 3, v: 0.03, base: 0.3, edge: 0.3, ec: '#a8946a', r: r }); x.fillStyle = 'rgba(255,250,230,0.22)'; x.fillRect(q[0] - 10, q[1] - 20, 3, 40);
    });
  }

  // ---------- 十二夜の絵（7歳の絵。赤い線を地面にして描いてある） ----------
  var THEMES = ['ash', 'slope', 'forest', 'wave', 'greek', 'soot', 'rope', 'star', 'moon', 'atom', 'road', 'road'];
  function pal(i) { var t = K.THEMES && K.THEMES[THEMES[i]]; return t && t.pal ? t.pal : { top: '#9cc4d4', mid: '#efe6cb', g1: '#a3a854', g2: '#b98a52' }; }
  function lit(c, f) { var m = wc.mix(c, '#f6efdd', f); return 'rgb(' + (m[0] | 0) + ',' + (m[1] | 0) + ',' + (m[2] | 0) + ')'; }
  function tree(x, bx, by, h, seed) { cray(x, [[bx, by], [bx + 1.5, by - h * 0.58]], 4.2, '#6b4228', 0.95, seed); var pts = blobP(bx, by - h * 0.78, h * 0.34, h * 0.3, seed, 9, 0.3); scrib(x, pts, '#4f8a3a', 0.85, 3, 0.6, 3, seed + 1); cray(x, pts.concat([pts[0]]), 2.4, '#2f5a28', 0.85, seed + 2); }
  function figure(x, fx, fy, s, seed, o) {
    o = o || {}; var hy = fy - 30 * s;
    cray(x, [[fx - 3 * s, fy - 11 * s], [fx - 4 * s, fy]], 2.6 * s, '#3b3448', 0.95, seed); cray(x, [[fx + 3 * s, fy - 11 * s], [fx + 4.5 * s, fy]], 2.6 * s, '#3b3448', 0.95, seed + 1);
    var body = [[fx - 4 * s, hy + 7 * s], [fx + 4 * s, hy + 7 * s], [fx + 9 * s, fy - 10 * s], [fx - 9 * s, fy - 10 * s]]; scrib(x, body, '#31508f', 0.95, 2.4, 0.8, 2, seed + 2); cray(x, body.concat([body[0]]), 1.8, '#1f2340', 0.9, seed + 3);
    x.fillStyle = 'rgba(240,244,250,0.95)'; [[0, 0.55], [-3.4, 0.78], [3.4, 0.74]].forEach(function (q) { var cx = fx + q[0] * s, cy = hy + (7 + 16 * q[1]) * s; x.fillRect(cx - 1.4, cy - 0.45, 2.8, 0.9); x.fillRect(cx - 0.45, cy - 1.4, 0.9, 2.8); });
    var hd = ell(fx, hy, 7 * s, 7.2 * s, 12); scrib(x, hd, '#f3cfae', 0.95, 2.2, 0.3, 1.8, seed + 4); cray(x, hd.concat([hd[0]]), 1.4, '#7a4a3a', 0.7, seed + 5);
    scrib(x, [[fx - 7.8 * s, hy + 2 * s], [fx - 7.6 * s, hy - 7.8 * s], [fx + 7.8 * s, hy - 7.8 * s], [fx + 8 * s, hy + 2 * s], [fx + 5 * s, hy - 2 * s], [fx - 5 * s, hy - 2.4 * s]], '#221a2a', 0.98, 2.4, 0.2, 1.6, seed + 6);
    x.fillStyle = '#1a1420'; x.beginPath(); x.arc(fx + 1.4 * s, hy + 1 * s, 1 * s, 0, 7); x.arc(fx + 4.4 * s, hy + 1 * s, 1 * s, 0, 7); x.fill(); cray(x, [[fx + 0.8 * s, hy + 3.6 * s], [fx + 2.8 * s, hy + 4.8 * s], [fx + 4.8 * s, hy + 3.6 * s]], 1.1 * s, '#b0302a', 0.95, seed + 7);
    cray(x, [[fx - 6 * s, hy + 7.4 * s], [fx + 6 * s, hy + 7.6 * s]], 3.4 * s, '#d23a24', 0.98, seed + 8); cray(x, [[fx - 4 * s, hy + 8 * s], [fx - 10 * s, hy + 17 * s]], 2.8 * s, '#d23a24', 0.95, seed + 9);
    if (o.wave) cray(x, [[fx + 8 * s, fy - 18 * s], [fx + 13 * s, fy - 27 * s]], 2.2 * s, '#3b3448', 0.95, seed + 10);
  }
  // 夜ごとの色（空と地面）。紙いっぱいには塗らず、子どもの塗り方で
  var NCOL = [['#f2b98a', '#b98a52'], ['#9cc4e4', '#a3a854'], ['#bfe0c8', '#6f8a4a'], ['#a8d4e8', null], ['#f0e0a8', '#c8a070'], ['#d6cfc0', '#8f8a90'], ['#a8cce0', '#7f9a6a'], [null, '#6a7aa0'], ['#c4c6d4', '#b4b4bc'], ['#c0b0e0', '#9a8cc0'], ['#ecd2a8', '#c0a080'], [null, null]];
  // 夜ごとの色（空と地面）。太い筆で、よこに行ったり来たり。紙のはしまでは塗らない
  function nightBg(x, i, r) {
    var x0 = NX0 + NW * i, k, pts = [], a = 4 + r() * 4, b = NW - 4 - r() * 4, top = 314 + r() * 6, c = NCOL[i];
    for (k = 0; k <= 8; k++) { var px = x0 + a + (b - a) * k / 8; pts.push([px, lineY(px) - 1]); }
    if (c[0]) { var sky = [[x0 + a, top + r() * 8], [x0 + (a + b) / 2, top - 3], [x0 + b, top + r() * 8]].concat(pts.slice().reverse()); scrib(x, sky, c[0], 0.42, 7, 0.06, 5.2, 300 + i); scrib(x, sky, c[0], 0.22, 5, -0.1, 7, 320 + i); }
    if (c[1]) { var gnd = pts.concat([[x0 + b, 498 + r() * 10], [x0 + a, 500 + r() * 8]]); scrib(x, gnd, c[1], 0.4, 7, -0.05, 5.2, 340 + i); scrib(x, gnd, c[1], 0.2, 5, 0.12, 7, 360 + i); }
  }
  var NIGHT = [
    function (x, x0) { var i; for (i = 0; i < 6; i++) { [0, 1].forEach(function (t2) { var fx = x0 + 10 + i * 14 + t2 * 6, fy = lineY(fx) - 6 - t2 * 9 - (i % 2) * 4; x.save(); x.translate(fx, fy); x.rotate(-0.15); scrib(x, ell(0, 0, 3.2, 5.2, 10), '#6a3c22', 0.9, 1.8, 0.4, 1.5, 40 + i * 2 + t2); x.restore(); }); }
      var vx = x0 + 70, vb = Math.min(lineY(x0 + 46), lineY(x0 + 96)) - 2, vol = [[x0 + 44, vb], [vx - 6, 336], [vx + 6, 334], [x0 + 97, vb]]; scrib(x, vol, '#8a7a76', 0.8, 2.6, 0.7, 2.6, 41); cray(x, vol, 2.8, '#5e5050', 0.9, 42); [[vx, 322, 8], [vx - 8, 312, 6], [vx + 7, 306, 5]].forEach(function (q, j) { cray(x, ell(q[0], q[1], q[2], q[2] * 0.8, 10).concat([[q[0] + q[2], q[1]]]), 2, '#8a8a92', 0.7, 43 + j); });
      var sn = ell(x0 + 22, 336, 12, 12, 12); scrib(x, sn, '#f2c443', 0.95, 2.6, 0.5, 2.4, 46); for (i = 0; i < 8; i++) { var a = i / 8 * 6.28 + 0.2; cray(x, [[x0 + 22 + Math.cos(a) * 15, 336 + Math.sin(a) * 15], [x0 + 22 + Math.cos(a) * 22, 336 + Math.sin(a) * 22]], 2.4, '#e0a51e', 0.9, 47 + i); } },
    function (x, x0) { var ax = x0 + 10, ay = 330, bx = x0 + 94, by = lineY(bx) - 3; cray(x, [[ax, ay], [bx, by]], 4.6, '#8a5a3a', 0.95, 51); cray(x, [[ax, ay + 5], [bx, by + 5]], 2, '#6b4228', 0.7, 58); var u = 0.58, bxx = ax + (bx - ax) * u, byy = ay + (by - ay) * u - 9; var bl = ell(bxx, byy, 8.5, 8.5, 12); scrib(x, bl, '#e0a51e', 0.95, 2.6, 0.5, 2.2, 52); cray(x, bl.concat([bl[0]]), 1.8, '#a86a14', 0.85, 53);
      var cf = [x0 + 24, 316]; scrib(x, ell(cf[0], cf[1], 11, 10, 12), '#e39a4c', 0.95, 2.6, 0.3, 2.2, 54); cray(x, [[cf[0] - 10, cf[1] - 4], [cf[0] - 9, cf[1] - 15], [cf[0] - 3, cf[1] - 9]], 2, '#a85a24', 0.9, 55); cray(x, [[cf[0] + 3, cf[1] - 9], [cf[0] + 9, cf[1] - 15], [cf[0] + 10, cf[1] - 4]], 2, '#a85a24', 0.9, 56); var rf = [], k; for (k = 0; k <= 16; k++) { var a = k / 16 * 6.28; rf.push([cf[0] + Math.cos(a) * (13 + (k % 2) * 4), cf[1] + 11 + Math.sin(a) * (5 + (k % 2) * 2.5)]); } cray(x, rf, 2, '#f4efe2', 0.98, 57); x.fillStyle = '#1a1420'; x.fillRect(cf[0] - 5, cf[1] - 1.5, 2.4, 2.4); x.fillRect(cf[0] + 3.4, cf[1] - 1.5, 2.4, 2.4); },
    function (x, x0) { [[x0 + 16, 44], [x0 + 50, 58], [x0 + 84, 46]].forEach(function (q, k) { tree(x, q[0], lineY(q[0]) - 2, q[1], 60 + k * 5); }); var i; for (i = 0; i < 9; i++) { var px = x0 + 6 + i * 10.5; x.fillStyle = '#c89a5a'; x.beginPath(); x.arc(px, lineY(px) - 5, 2.2, 0, 7); x.fill(); } cray(x, [[x0 + 28, 318], [x0 + 35, 324], [x0 + 42, 317]], 2.4, '#2f77c9', 0.95, 70); },
    function (x, x0) { var cx = x0 + 50, cy = 382, k, sp = []; for (k = 0; k <= 30; k++) { var a = 2.6 + k / 30 * 4.4, rr = 46 - k * 1.1; sp.push([cx + Math.cos(a) * rr * 1.15, cy + Math.sin(a) * rr]); } var body = sp.concat([[x0 + 97, lineY(x0 + 97) + 2], [x0 + 3, lineY(x0 + 3) + 2]]); scrib(x, body, '#3f86b8', 0.75, 3, 0.9, 2.8, 80); cray(x, sp, 4, '#1f4f8a', 0.95, 81); for (k = 0; k < 7; k++) cray(x, [[cx - 40 + k * 8, cy - 40 + (k % 2) * 4], [cx - 44 + k * 8, cy - 48]], 2.2, '#ffffff', 0.95, 82 + k);
      x.fillStyle = '#1a1420'; x.beginPath(); x.arc(cx - 12, cy - 8, 3, 0, 7); x.arc(cx + 8, cy - 11, 3, 0, 7); x.fill(); cray(x, [[cx - 10, cy + 4], [cx - 2, cy + 11], [cx + 7, cy + 2]], 2.2, '#b0302a', 0.95, 89); for (k = 0; k < 10; k++) { x.fillStyle = 'rgba(63,134,184,0.9)'; x.beginPath(); x.arc(cx + 18 + H(k, 1, 9) * 30, cy - 26 - H(k, 2, 9) * 28, 1.8 + H(k, 3, 9) * 1.8, 0, 7); x.fill(); }
      cray(x, [[x0 + 74, 342], [x0 + 85, 322], [x0 + 96, 342]], 2.4, '#6a7a9a', 0.85, 90); cray(x, [[x0 + 80, 332], [x0 + 85, 322], [x0 + 90, 332]], 2.2, '#ffffff', 0.98, 91); },
    function (x, x0) { var y = 330; cray(x, [[x0 + 8, y + 4], [x0 + 70, y - 4]], 2.6, '#5a3a2a', 0.95, 100); var tip = [[x0 + 68, y - 11], [x0 + 82, y - 6], [x0 + 70, y + 3]]; scrib(x, tip, '#5a3a2a', 0.95, 2, 0, 1.4, 101); cray(x, [[x0 + 12, y], [x0 + 4, y - 7]], 2.2, '#b0302a', 0.95, 102); cray(x, [[x0 + 12, y + 8], [x0 + 4, y + 11]], 2.2, '#b0302a', 0.95, 103);
      var tx = x0 + 22, ty = lineY(tx) - 2, sh = []; for (var k = 0; k <= 10; k++) { var a = Math.PI + k / 10 * Math.PI; sh.push([tx + Math.cos(a) * 14, ty + Math.sin(a) * 10]); } scrib(x, sh, '#6f9a4a', 0.95, 2.4, 0.3, 2, 104); cray(x, sh.concat([sh[0]]), 2, '#3f6a2a', 0.95, 105); x.fillStyle = '#9ab86a'; x.beginPath(); x.arc(tx + 17, ty - 4, 3.6, 0, 7); x.fill();
      cray(x, [[x0 + 32, lineY(x0 + 32)], [x0 + 32, 512]], 4, '#2a2f52', 0.95, 106); },
    function (x, x0) { var k, w = []; for (k = 0; k <= 46; k++) { var px = x0 + 4 + k * 2; w.push([px, 330 + Math.sin(k * 1.7) * (3 + (k % 5)) + Math.sin(k * 0.4) * 4]); } pencil(x, w, 1.6, 0.85, 110, '#33303a');
      [[x0 + 20, 372], [x0 + 50, 360], [x0 + 80, 376]].forEach(function (q, j) { x.fillStyle = '#22202a'; x.beginPath(); x.ellipse(q[0], q[1], 4.6, 3.4, -0.4, 0, 7); x.fill(); cray(x, [[q[0] + 4, q[1]], [q[0] + 4, q[1] - 18], [q[0] + 11, q[1] - 13]], 2, '#22202a', 0.98, 111 + j); });
      var sx = x0 + 56, sy = lineY(sx) - 4; cray(x, [[sx - 22, sy], [sx - 6, sy - 3], [sx + 10, sy], [sx + 18, sy + 4]], 4.6, '#d23a24', 0.98, 115); for (k = 0; k < 5; k++) cray(x, [[sx + 16 + k * 1.8, sy + 4], [sx + 17 + k * 2, sy + 11]], 1.3, '#d23a24', 0.95, 116 + k); },
    function (x, x0) { var ya = 336, k, rope = []; cray(x, [[x0 + 8, ya + 50], [x0 + 8, ya - 6]], 3.6, '#6b4228', 0.95, 120); cray(x, [[x0 + 92, ya + 50], [x0 + 92, ya - 6]], 3.6, '#6b4228', 0.95, 121); for (k = 0; k <= 20; k++) { var u = k / 20; rope.push([x0 + 8 + u * 84, ya - 4 + 18 * 4 * u * (1 - u)]); } cray(x, rope, 2.2, '#4a3a2a', 0.95, 122);
      var mx = x0 + 44, my = ya + 14; cray(x, [[mx, my], [mx, my - 16]], 2.2, '#2a2430', 0.98, 123); x.fillStyle = '#2a2430'; x.beginPath(); x.arc(mx, my - 20, 4.4, 0, 7); x.fill(); cray(x, [[mx, my - 12], [mx + 12, my - 17]], 1.8, '#2a2430', 0.98, 124); cray(x, [[mx + 12, my - 17], [mx + 20, my - 17]], 2.6, '#2a2430', 0.98, 125); scrib(x, ell(mx + 25, my - 19, 6, 3, 8), '#f2c84a', 0.98, 2, 0, 1.4, 126); cray(x, [[mx - 1, my], [mx - 5, my + 7]], 1.8, '#2a2430', 0.95, 127); cray(x, [[mx + 1, my], [mx + 5, my + 7]], 1.8, '#2a2430', 0.95, 128);
      for (k = 0; k < 9; k++) cray(x, [[x0 + 14 + k * 9, 462], [x0 + 12 + k * 9, 510]], 2.2, '#5aa0d8', 0.8, 129 + k); },
    function (x, x0) { var k, pts = [], top = [[x0 + 2, 312], [x0 + NW - 2, 310]]; for (k = 0; k <= 10; k++) { var px = x0 + NW - 2 - (NW - 4) * k / 10; pts.push([px, lineY(px) - 5]); } scrib(x, top.concat(pts), '#1b2a63', 0.88, 3.2, 0.5, 2.6, 140); scrib(x, top.concat(pts), '#2c3c80', 0.55, 2.4, -0.6, 3.4, 141);
      var cx = x0 + 54, cy = 334; for (k = 1; k < 5; k++) { var arc = []; for (var j = 0; j <= 16; j++) { var a = -0.3 + j / 16 * 2.6; arc.push([cx + Math.cos(a) * k * 8.5, cy + Math.sin(a) * k * 6.5]); } cray(x, arc, 2, '#f2d36a', 0.85, 142 + k); } x.fillStyle = '#fff6c8'; x.beginPath(); x.arc(cx, cy, 2.6, 0, 7); x.fill();
      cray(x, [[x0 + 10, 318], [x0 + 30, 334]], 2, '#fff6c8', 0.85, 148); cray(x, [[x0 + 72, 316], [x0 + 92, 330]], 2, '#fff6c8', 0.85, 149); },
    function (x, x0) { pencil(x, [[x0 + 14, lineY(x0 + 14)], [x0 + 14, lineY(x0 + 14) - 34]], 1.8, 0.9, 150); var fy = lineY(x0 + 14) - 34; scrib(x, [[x0 + 14, fy], [x0 + 30, fy + 5], [x0 + 14, fy + 10]], '#d23a24', 0.95, 2, 0, 1.4, 151); var i; for (i = 0; i < 5; i++) { var px = x0 + 40 + i * 10; x.save(); x.translate(px, lineY(px) - 6); scrib(x, ell(0, 0, 3.4, 2.4, 8), '#55545e', 0.85, 1.6, 0, 1.2, 152 + i); x.restore(); }
      var gx = x0 + 88, gy = lineY(gx) - 6; x.fillStyle = '#ffffff'; x.beginPath(); x.arc(gx, gy, 4.6, 0, 7); x.fill(); cray(x, ell(gx, gy, 4.6, 4.6, 10).concat([[gx + 4.6, gy]]), 1.2, '#6a6a76', 0.85, 158); },
    function (x, x0) { var cx = x0 + 48, cy = 372, k; for (k = 0; k < 3; k++) cray(x, ell(cx, cy, 30, 11, 26, k * 1.05).concat([[cx + 30 * Math.cos(k * 1.05), cy + 30 * Math.sin(k * 1.05)]]), 2, '#2a2340', 0.9, 160 + k); scrib(x, ell(cx, cy, 6, 6, 10), '#e0503a', 0.98, 2.2, 0.4, 1.6, 164); [[30, 0.2], [-30, 1.4], [22, 2.4]].forEach(function (q, j) { var a = q[1], px = cx + Math.cos(a) * 30 * Math.cos(j * 1.05) - Math.sin(a) * 11 * Math.sin(j * 1.05), py = cy + Math.cos(a) * 30 * Math.sin(j * 1.05) + Math.sin(a) * 11 * Math.cos(j * 1.05); x.fillStyle = '#2f77c9'; x.beginPath(); x.arc(px, py, 3, 0, 7); x.fill(); }); },
    function (x, x0) { var hx = x0 + 62, hy = lineY(hx); cray(x, [[x0 + 8, 512], [hx - 4, hy + 6]], 2.8, '#6a6a76', 0.9, 170); cray(x, [[x0 + 98, 512], [hx + 6, hy + 6]], 2.8, '#6a6a76', 0.9, 171); for (var k = 0; k < 4; k++) cray(x, [[hx + 1 + k * 1.2, 502 - k * 24], [hx + 2 + k * 1.1, 490 - k * 24]], 2, '#e8e0c8', 0.95, 172 + k);
      var px = x0 + 20; cray(x, [[px, lineY(px)], [px, lineY(px) - 62]], 3.4, '#8a5a3a', 0.95, 176); for (k = 0; k < 6; k++) cray(x, [[px - 5, lineY(px) - 10 - k * 9], [px + 5, lineY(px) - 10 - k * 9]], 1.4, '#3a3440', 0.85, 177 + k); },
    function (x, x0) { var k; for (k = 0; k < 7; k++) paint(x, blobP(x0 + 12 + k * 12, 360 + H(k, 2, 5) * 100, 9 + H(k, 3, 5) * 8, 16 + H(k, 4, 5) * 14, 500 + k, 9, 0.3, 0.4), '#f8f2e6', 0.55, 510 + k, { n: 2 }); for (k = 0; k < 12; k++) cray(x, [[x0 + 6 + H(k, 6, 5) * 70, 330 + H(k, 7, 5) * 150], [x0 + 20 + H(k, 6, 5) * 70, 322 + H(k, 7, 5) * 150]], 3.4, '#e8a3a0', 0.45, 190 + k);
      var fx = x0 + 64; figure(x, fx, lineY(fx) - 1, 1.35, 200, { wave: true }); }
  ];
  function pNights(x, stk) {
    var r = R(41); x.save(); paperClip(x);
    for (var i = 0; i < 12; i++) nightBg(x, i, r);
    for (i = 0; i < 12; i++) NIGHT[i](x, NX0 + NW * i, r);
    // 十二の文字（紙の左上の角に、一夜ずつ）
    var M = K.MSG && K.MSG.ja && K.MSG.ja.length === 12 ? K.MSG : { ja: 'みえなくてもそばにいるよ'.split(''), en: [], mirror: [3] }, en = K.lang === 'en';
    for (i = 0; i < 12; i++) { var lx = NX0 + NW * i + 12, s = en ? (M.en[i] || '') : M.ja[i], mir = K.msgMirror ? K.msgMirror(i) : (M.mirror || []).indexOf(i) >= 0 && !en; x.save(); x.translate(lx, 318); x.rotate((H(i, 3, 2) - 0.5) * 0.2); if (mir) x.scale(-1, 1); if (mir && s === 'く' && K.drawKu) { x.fillStyle = '#2a3268'; K.drawKu(x, 15); } else K.sceneText(x, s, 0, 0, en ? 9 : 15, { col: '#2a3268', align: en ? 'left' : 'center' }); x.restore(); }
    // 夜ごとのシール（線の上、点に貼った所）と、隠れた猫のシール
    for (i = 0; i < 11; i++) if (stk.got[i]) { var sx = NX0 + NW * i + 78 + (H(i, 1, 3) - 0.5) * 10; Dk.sticker(x, kindOf(i), sx, lineY(sx) - 2, 7.2, { rot: (H(i, 2, 3) - 0.5) * 0.8 }); }
    for (i = 0; i < 9; i++) if (stk.cats[i]) { var cx = NX0 + NW * (i + 1) + 30 + H(i, 4, 3) * 40, cy = lineY(cx) + (lineY(cx) > 410 ? -44 : 40); Dk.sticker(x, 'cat', cx, cy, 6.2, { rot: (H(i, 5, 3) - 0.5) * 0.6 }); }
    // 九夜の月（こすり出し）。十夜の輪じみ。十一夜のジュース。八夜の消しかす
    rubbing(x, COIN[0], COIN[1] + 38, 12.5, r);
    ringStain(x, 1062, 372, 35, 0.8, 7, '#3a2414'); ringStain(x, 1071, 362, 34, 0.55, 8, '#5a3418');
    var soak = [[1112, 300], [1170, 296], [1210, 306], [1214, 348], [1196, 380], [1170, 402], [1140, 398], [1118, 372], [1106, 336]]; paint(x, soak, '#f6a234', 0.44, 600, { n: 5, j: 4, edge: 0.55, ec: '#c8700e', ew: 1.6 }); paint(x, [[1134, 300], [1190, 302], [1196, 338], [1168, 356], [1138, 334]], '#f8b84a', 0.3, 601, { n: 3 }); pulp(x, 1162, 346, 44, 40, 16, 602);
    x.restore();
  }
  function crumbs(x, cx, cy, n, sp, seed) { var r = R(seed), i, k; x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; for (i = 0; i < n; i++) { var a = r() * 6.28, d = Math.pow(r(), 0.7) * sp, px = cx + Math.cos(a) * d * 1.3, py = cy + Math.sin(a) * d * 0.8, l = 3 + r() * 6, w = 1.6 + r() * 1.6, an = r() * 6.28, bend = (r() - 0.5) * 1.6, pts = []; for (k = 0; k <= 4; k++) { var u = k / 4 - 0.5, aa = an + bend * u; pts.push([px + Math.cos(aa) * l * u + Math.sin(k * 1.7 + i) * 0.5, py + Math.sin(aa) * l * u]); } tubePath(x, pts.map(function (q) { return [q[0] + 0.8, q[1] + 1.1]; })); x.strokeStyle = 'rgba(20,14,18,0.28)'; x.lineWidth = w + 1; x.stroke(); tubePath(x, pts); x.strokeStyle = '#4a4750'; x.lineWidth = w + 1.1; x.stroke(); x.strokeStyle = r() < 0.5 ? '#8e8a94' : '#a39098'; x.lineWidth = w; x.stroke(); x.strokeStyle = 'rgba(255,255,255,0.25)'; x.lineWidth = w * 0.3; x.stroke(); } x.restore(); }
  // ジュースの果肉のつぶ
  function pulp(x, cx, cy, rx, ry, n, seed) { var r = R(seed), i; for (i = 0; i < n; i++) { var a = r() * 6.28, d = Math.sqrt(r()); x.fillStyle = 'rgba(251,208,106,' + (0.7 + r() * 0.3) + ')'; x.beginPath(); x.ellipse(cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, 1.2 + r() * 1.8, 0.8 + r() * 1, r() * 3, 0, 7); x.fill(); } }

  // ---------- 机の上の物（どれも水彩の面と、鉛筆のふち。場所の座標を渡せば、ほかの台の上にも置ける） ----------
  function pBook(x) {
    var r = R(51), c = POS.book, a = -0.06, W = 340, Hh = 228, k;
    x.save(); x.translate(c[0], c[1]); x.rotate(a);
    shadowW(x, rectP(-W / 2 - 6, -Hh / 2 - 6, W / 2 + 6, Hh / 2 + 6, 40), 0.42, 52, 7, 9);
    wf(x, rectP(-W / 2 - 7, -Hh / 2 - 7, W / 2 + 7, Hh / 2 + 7, 30), '#2f4a3a', { c2: '#22382c', a: 0.98, n: 6, v: 0.012, base: 0.9, edge: 0.55, ec: '#0e160f', r: r }); gran(x, rectP(-W / 2 - 7, -Hh / 2 - 7, W / 2 + 7, Hh / 2 + 7, 60), '#2f4a3a', 260, 53, 0.25);
    [-1, 1].forEach(function (s) { var px = s < 0 ? -W / 2 : 1; wf(x, rectP(px, -Hh / 2, px + W / 2 - 1, Hh / 2, 24), '#efe7d2', { c2: '#e4d9bd', a: 0.98, n: 5, v: 0.008, base: 0.92, edge: 0.3, ec: '#8a7a5a', r: r }); for (k = 1; k < 5; k++) pl(x, [[px + (s < 0 ? -k : W / 2 - 1 + k) * 0.9, -Hh / 2 + 1], [px + (s < 0 ? -k : W / 2 - 1 + k) * 0.9, Hh / 2 - 1]], false, 0.25, 54 + k + (s > 0 ? 9 : 0), '#7a6a4a', 0.6); });
    wf(x, [[-30, -Hh / 2], [0, -Hh / 2], [0, Hh / 2], [-30, Hh / 2]], '#6a5636', { a: 0.3, n: 4, v: 0.1, base: 0, edge: 0, r: r }); wf(x, [[0, -Hh / 2], [26, -Hh / 2], [26, Hh / 2], [0, Hh / 2]], '#6a5636', { a: 0.24, n: 4, v: 0.1, base: 0, edge: 0, r: r });
    // 図（投げた石・はずむ玉・歩く頭・転がる輪・星の輪・足あと）は鉛筆。文の行は、鉛筆のゆれる線
    var TR = K.TRACES || {}, sd = 60; function plot(id, px, py, w, h, dots) { var f = TR[id] && TR[id].f, k2, pts = []; if (!f) return; for (k2 = 0; k2 <= 50; k2++) { var u = k2 / 50; pts.push([px + u * w, py - f(u) * h]); } pl(x, pts, false, 0.85, sd++, '#2b2b38', 1.3); if (dots) for (k2 = 0; k2 <= 10; k2++) { var uu = k2 / 10; wf(x, ell(px + uu * w, py - f(uu) * h, 1.7, 1.7, 8), '#2b2b38', { a: 0.85, n: 2, edge: 0, base: 0.6, v: 0.1, r: r }); } pl(x, [[px - 4, py], [px + w + 4, py]], false, 0.35, sd++, '#2b2b38', 0.7); }
    function rule(x0, y0, w2) { var pts = [], k2; for (k2 = 0; k2 <= 10; k2++) pts.push([x0 + w2 * k2 / 10, y0 + Math.sin(k2 * 1.7 + x0) * 0.8]); pl(x, pts, false, 0.32, sd++, '#4a4a58', 1.6); }
    rule(-W / 2 + 16, -Hh / 2 + 17, 70);
    plot('cannon', -W / 2 + 18, -Hh / 2 + 82, 120, 46, true); plot('bounce', -W / 2 + 18, -Hh / 2 + 150, 128, 40, false); plot('walk', -W / 2 + 18, -Hh / 2 + 196, 128, 8, false);
    plot('wheel', 16, -Hh / 2 + 70, 130, 34, false); for (k = 1; k < 5; k++) { var ap = []; for (var j = 0; j <= 16; j++) { var t2 = -0.4 + j / 16 * 2.7; ap.push([80 + Math.cos(t2) * k * 9, 18 + Math.sin(t2) * k * 9]); } pl(x, ap, false, 0.75, sd++, '#2b2b38', 1); } for (k = 0; k < 6; k++) wf(x, ell(24 + k * 22, 86 + (k % 2) * 8, 3.6, 6, 10, 0.1), '#2b2b38', { a: 0.8, n: 3, edge: 0.3, base: 0.5, v: 0.08, r: r });
    for (k = 0; k < 7; k++) { rule(-W / 2 + 18, -Hh / 2 + 93 + k * 6, 100 - (k % 3) * 18); rule(20, -Hh / 2 + 111 + k * 6, 120 - (k % 4) * 16); } for (k = 0; k < 4; k++) rule(20, 51 + k * 6, 60 + (k % 2) * 30);
    // しおりのひも
    wf(x, [[-3, Hh / 2 - 4], [3, Hh / 2 - 4], [3, Hh / 2 + 40], [0, Hh / 2 + 34], [-3, Hh / 2 + 40]], '#b83228', { a: 0.95, n: 4, v: 0.02, base: 0.8, edge: 0.4, r: r });
    pl(x, rectP(-W / 2 - 7, -Hh / 2 - 7, W / 2 + 7, Hh / 2 + 7, 40), true, 0.45, 59, '#141c16', 1.1);
    x.restore();
  }
  // シールの台紙（もらったシールは、はがした跡）
  function pSheet(x, stk) {
    var W = 152, Hh = 206, r = R(61), i, k; x.save(); x.translate(505, 150); x.rotate(0.1);
    shadowW(x, rectP(-W / 2, -Hh / 2, W / 2, Hh / 2, 30), 0.38, 62, 5, 7);
    wf(x, rectP(-W / 2, -Hh / 2, W / 2, Hh / 2, 20), '#f7f5ef', { c2: '#ece8dc', a: 0.98, n: 5, v: 0.008, base: 0.92, edge: 0.3, ec: '#9a9a9a', r: r });
    wf(x, rectP(-W / 2, -Hh / 2, W / 2, -Hh / 2 + 22, 16), '#8cc2dc', { c2: '#74aecc', a: 0.95, n: 5, v: 0.01, base: 0.8, edge: 0.35, r: r });
    for (k = 0; k < 7; k++) wf(x, ell(-W / 2 + 12 + k * 22, -Hh / 2 + 11, 4, 4, 10), '#f2c443', { a: 0.95, n: 3, v: 0.05, base: 0.7, edge: 0.35, r: r });
    lift(x, [[-W / 2 + 10, Hh / 2 - 30], [W / 2 - 40, -Hh / 2 + 40], [W / 2 - 22, -Hh / 2 + 52], [-W / 2 + 26, Hh / 2 - 16]], 0.28, 63);
    for (i = 0; i < 20; i++) { var col = i % 4, row = Math.floor(i / 4), sx = -W / 2 + 22 + col * 36, sy = -Hh / 2 + 46 + row * 36, isCat = i >= 11, k2 = isCat ? 'cat' : kindOf(i), have = isCat ? stk.cats[i - 11] : stk.got[i]; Dk.sticker(x, k2, sx, sy, isCat ? 10.5 : 11, { peel: have, rot: (H(i, 1, 9) - 0.5) * 0.3 }); }
    pl(x, rectP(-W / 2, -Hh / 2, W / 2, Hh / 2, 30), true, 0.4, 64, '#6a6a72', 0.8); x.restore();
  }
  // マグカップ（真上から）。ふち・取っ手・コーヒー
  function pMug(x) {
    var cx = 1004, cy = 208, rx = 40, ry = 36, h = 15, r = R(141), i;
    ringStain(x, 1062, 236, 33, 0.3, 11, '#3a2414'); ringStain(x, 944, 254, 33, 0.22, 12, '#3a2414');
    shadowW(x, ell(cx, cy + h, rx + 5, ry * 0.95, 26), 0.42, 142, 7, 7);
    var hp = bez([cx - rx + 5, cy + 3], [cx - rx - 30, cy - 4], [cx - rx - 30, cy + h + 12], [cx - rx + 5, cy + h + 4], 12); wc.brush(x, hp, { w0: 15, w1: 15, c: '#8c8880', a: 0.97, r: r, rough: 0.05 }); wc.brush(x, hp, { w0: 10, w1: 10, c: '#eeebe4', a: 0.97, r: r, rough: 0.06 }); wc.brush(x, hp.map(function (q) { return [q[0] - 1, q[1] - 1.5]; }), { w0: 2.4, w1: 2.4, c: '#ffffff', a: 0.55, r: r, rough: 0.2 });
    wf(x, ell(cx, cy + h * 0.55, rx + 0.5, ry + h * 0.45, 32), '#dcd8d0', { c2: '#bdb8ae', a: 0.98, n: 6, v: 0.01, base: 0.92, edge: 0.5, ec: '#6a665e', r: r });
    [[5.5, 4.2], [11.2, 1.8]].forEach(function (bd) { var pts = []; for (i = 0; i <= 18; i++) { var t = 0.12 * Math.PI + i / 18 * 0.76 * Math.PI; pts.push([cx + Math.cos(t) * (rx + 0.3), cy + bd[0] + Math.sin(t) * (ry + 0.3)]); } wc.brush(x, pts, { w0: bd[1], w1: bd[1], c: '#2b3f73', a: 0.88, r: r, rough: 0.15 }); });
    wf(x, ell(cx, cy, rx, ry, 32), '#f4f2ec', { c2: '#e6e2da', a: 0.98, n: 5, v: 0.008, base: 0.92, edge: 0.45, ec: '#7a766e', r: r });
    wf(x, ell(cx, cy + 0.5, rx - 4.5, ry - 4, 28), '#d0cbc2', { a: 0.9, n: 4, v: 0.01, edge: 0.2, base: 0.6, r: r });
    wf(x, ell(cx, cy + 3, rx - 7, ry - 7, 28), '#4a2c18', { c2: '#36200f', a: 0.98, n: 6, v: 0.015, base: 0.88, edge: 0.6, ec: '#1e1008', r: r });
    lift(x, ell(cx + 8, cy - 4, 12, 3.4, 10, -0.5), 0.4, 143, '#fff0dc'); wc.brush(x, (function () { var p = []; for (i = 0; i <= 10; i++) { var t = 4.6 + i / 10 * 1.4; p.push([cx + Math.cos(t) * (rx - 1.6), cy + Math.sin(t) * (ry - 1.4)]); } return p; })(), { w0: 1.8, w1: 1.2, c: '#ffffff', a: 0.7, r: r, rough: 0.2 });
    pl(x, ell(cx, cy, rx, ry, 32), true, 0.5, 144, '#4a463e', 1);
  }
  // 卓上のランプ（右上。かさの中の電球は、消えかけ）
  function pLamp(x) {
    var r = R(161), bx = 1440, by = 64, sx = 1290, sy = 150;
    shadowW(x, ell(bx, by, 64, 58, 26), 0.45, 162, 8, 10);
    wf(x, ell(bx, by, 60, 60, 32), '#4b6659', { c2: '#3a5044', a: 0.98, n: 7, v: 0.018, base: 0.88, edge: 0.55, ec: '#16221c', r: r }); gran(x, ell(bx, by, 60, 60, 24), '#4b6659', 200, 163, 0.28);
    lift(x, ell(bx - 20, by - 20, 26, 13, 14, -0.75), 0.42, 164, '#b4cabc'); pl(x, ell(bx, by, 60, 60, 32), true, 0.5, 165, '#141e18', 1.2);
    wc.brush(x, [[bx + 30, by - 40], [bx + 60, by - 60], [bx + 90, by - 70]], { w0: 3.2, w1: 3, c: '#1e2824', a: 0.95, r: r });
    [[[bx - 4, by + 2], [1352, 112]], [[1352, 112], [1306, 140]]].forEach(function (s2) { wc.brush(x, s2, { w0: 11, w1: 10, c: '#2a3a34', a: 0.97, r: r, rough: 0.06 }); wc.brush(x, s2.map(function (q) { return [q[0] - 1.5, q[1] - 2]; }), { w0: 3.4, w1: 3, c: '#7a978a', a: 0.6, r: r, rough: 0.2 }); });
    wf(x, ell(1352, 112, 8, 8, 12), '#1e2824', { a: 0.97, n: 3, v: 0.05, edge: 0.4, r: r });
    shadowW(x, ell(sx, sy, 68, 58, 28, -0.4), 0.36, 166, 10, 14);
    wf(x, ell(sx, sy, 66, 58, 32, -0.4), '#5a7a6a', { c2: '#3e5649', a: 0.98, n: 7, v: 0.018, base: 0.88, edge: 0.55, ec: '#18241e', r: r }); gran(x, ell(sx, sy, 66, 58, 24, -0.4), '#5a7a6a', 220, 167, 0.26);
    lift(x, ell(sx + 18, sy - 18, 30, 14, 14, -0.9), 0.38, 168, '#c0d4c6');
    wf(x, ell(sx - 14, sy + 12, 40, 32, 26, -0.4), '#1d2621', { a: 0.97, n: 5, v: 0.03, base: 0.85, edge: 0.4, r: r });
    wf(x, ell(sx - 16, sy + 14, 26, 22, 22, -0.4), '#ffd896', { a: 0.55, n: 4, v: 0.08, base: 0, edge: 0, r: r });
    wf(x, ell(sx - 16, sy + 14, 15, 13, 20, -0.4), '#fff4d0', { a: 0.98, n: 4, v: 0.03, base: 0.92, edge: 0.25, ec: '#e0b870', r: r });
    pl(x, ell(sx, sy, 66, 58, 32, -0.4), true, 0.5, 169, '#141e18', 1.2);
  }
  // 竹のものさし（目もりは手で引いたように、少しずつゆれる）
  function pRuler(x) {
    var c = POS.ruler, L = 182, W = 32, k, r = R(181); x.save(); x.translate(c[0], c[1]); x.rotate(-Math.PI / 2 + 0.04);
    shadowW(x, rectP(-L / 2, -W / 2, L / 2, W / 2, 30), 0.38, 182, 5, 6);
    wf(x, rectP(-L / 2, -W / 2, L / 2, W / 2, 16), '#e3c690', { c2: '#d2ae72', a: 0.98, n: 6, v: 0.006, base: 0.92, edge: 0.55, ec: '#8a6332', r: r });
    x.save(); P(x, rectP(-L / 2, -W / 2, L / 2, W / 2, 30), true); x.clip(); for (k = 0; k < 9; k++) { var yy = -W / 2 + 3 + k * 3.4; wc.brush(x, [[-L / 2, yy], [30, yy + 2.4 * Math.exp(-Math.abs(yy - 2) / 6) * (yy > 2 ? 1 : -1)], [L / 2, yy]], { w0: 0.8, w1: 0.6, c: '#a8763c', a: 0.25 + (k % 3) * 0.06, r: r, rough: 0.4 }); } wf(x, ell(30, 2, 4.2, 2.2, 10, 0.05), '#8a6332', { a: 0.55, n: 3, edge: 0.3, r: r }); x.restore();
    lift(x, [[-L / 2 + 2, -W / 2 + 1], [L / 2 - 2, -W / 2 + 1], [L / 2 - 2, -W / 2 + 3], [-L / 2 + 2, -W / 2 + 3]], 0.45, 183, '#fff4d8');
    var z0 = -L / 2 + 8; x.save(); x.lineCap = 'round'; for (k = 0; k <= 150; k++) { var len = k % 10 === 0 ? 8 : k % 5 === 0 ? 5.6 : 3.4, jj = (H(k, 1, 185) - 0.5) * 0.35; x.strokeStyle = 'rgba(28,22,18,' + (0.7 + H(k, 2, 185) * 0.25) + ')'; x.lineWidth = k % 10 === 0 ? 0.8 : 0.5; x.beginPath(); x.moveTo(z0 + k + jj, -W / 2 + 0.8); x.lineTo(z0 + k - jj, -W / 2 + 0.8 + len + jj); x.stroke(); } x.restore();
    for (k = 0; k <= 15; k++) K.sceneText(x, String(k), z0 + k * 10, -W / 2 + 13.5, 7, { col: '#1c1612' }); K.sceneText(x, 'cm', z0 + 154, -W / 2 + 13.5, 6, { col: '#1c1612' });
    wf(x, ell(L / 2 - 8, 0, 3.6, 3.6, 10), '#3a2814', { a: 0.95, n: 3, v: 0.05, edge: 0.4, r: r });
    x.save(); x.translate(-20, W / 2 - 8); x.rotate(-0.04); K.sceneText(x, K.T('みち', 'MICHI'), 0, 0, K.lang === 'en' ? 9 : 11, { col: '#1a1a2e', alpha: 0.85 }); x.restore();
    pl(x, rectP(-L / 2, -W / 2, L / 2, W / 2, 24), true, 0.45, 186, '#5a3e1c', 0.9);
    x.restore();
  }
  // ジュースのコップ（倒れて、こぼれている）
  function pGlass(x) {
    var cx = 1098, cy = 262, a = 0.06, L = 78, D = 54, pud = [[1136, 262], [1160, 254], [1186, 262], [1200, 280], [1196, 300], [1176, 306], [1150, 302], [1132, 286]], r = R(191);
    paint(x, pud, '#f6a234', 0.82, 700, { n: 4, j: 2, edge: 0.6, ec: '#b8640c', ew: 1.4 }); pulp(x, 1166, 282, 26, 14, 12, 701); lift(x, ell(1168, 272, 13, 2.6, 10, 0.2), 0.5, 192, '#fffae0');
    x.save(); x.translate(cx, cy); x.rotate(a);
    shadowW(x, rectP(-L / 2, -D / 2, L / 2, D / 2, 20), 0.24, 193, 4, 10);
    wf(x, rectP(-L / 2, -D / 2, L / 2, D / 2, 12), '#dfe9ec', { a: 0.28, n: 4, v: 0.01, base: 0, edge: 0.55, ec: '#8aa0aa', r: r });
    wf(x, rectP(-L / 2 + 7, -D * 0.2, L / 2 - 2, D * 0.22, 10), '#f6a234', { c2: '#e48a1e', a: 0.86, n: 5, v: 0.02, base: 0.6, edge: 0.45, ec: '#b8640c', r: r }); pulp(x, 2, 1, L * 0.42, D * 0.16, 10, 702);
    wc.brush(x, [[-L / 2 + 8, -D / 2 + 6], [0, -D / 2 + 5.4], [L / 2 - 8, -D / 2 + 6]], { w0: 3.6, w1: 3, c: '#ffffff', a: 0.6, r: r, rough: 0.2 }); wc.brush(x, [[-L / 2 + 8, D / 2 - 8], [L / 2 - 8, D / 2 - 8]], { w0: 1.8, w1: 1.4, c: '#ffffff', a: 0.3, r: r });
    pl(x, ell(-L / 2, 0, 7, D / 2, 20), true, 0.6, 194, '#f4fafc', 2); pl(x, ell(L / 2, 0, 7.5, D / 2, 20), true, 0.7, 195, '#ffffff', 1.8); pl(x, ell(L / 2, 0, 5.5, D / 2 - 2, 18), true, 0.4, 196, '#7a8a92', 0.8);
    pl(x, [[-L / 2, -D / 2], [L / 2, -D / 2]], false, 0.45, 197, '#7a8a92', 0.9); pl(x, [[-L / 2, D / 2], [L / 2, D / 2]], false, 0.45, 198, '#7a8a92', 0.9);
    x.restore();
  }
  // クレヨン（紙の帯を巻いた、ろうの棒）
  function crayonStick(x, cx, cy, a, len, col, seed, worn) {
    var r = R(seed), tip = worn ? 4 : 7; x.save(); x.translate(cx, cy); x.rotate(a);
    shadowW(x, [[-len / 2, -4], [len / 2 + tip, -2], [len / 2 + tip, 2], [-len / 2, 4]], 0.3, seed + 3, 2, 3);
    wf(x, [[-len / 2, -4], [len / 2, -4], [len / 2 + tip, -1], [len / 2 + tip, 1], [len / 2, 4], [-len / 2, 4]], col, { a: 0.98, n: 4, v: 0.01, base: 0.9, edge: 0.5, r: r });
    wf(x, [[-len / 2 + 4, -4.4], [-len / 2 + 4 + len * 0.62, -4.4], [-len / 2 + 4 + len * 0.62, 4.4], [-len / 2 + 4, 4.4]], '#f4eedc', { a: 0.95, n: 3, v: 0.01, base: 0.9, edge: 0.35, ec: '#9a8a6a', r: r });
    wc.brush(x, [[-len / 2 + 6, 0], [-len / 2 + 6 + len * 0.3, 0]], { w0: 2.4, w1: 2.2, c: col, a: 0.9, r: r });
    lift(x, [[-len / 2, -3.4], [len / 2, -3.4], [len / 2, -2.2], [-len / 2, -2.2]], 0.3, seed + 1);
    x.restore();
  }
  function pCrayons(x) {
    var r = R(201); x.save(); x.translate(430, 652); x.rotate(-0.12);
    shadowW(x, rectP(-70, -32, 70, 32, 20), 0.4, 202, 4, 6);
    wf(x, rectP(-70, -32, 70, 32, 16), '#e6c94a', { c2: '#d8b63a', a: 0.98, n: 5, v: 0.01, base: 0.9, edge: 0.5, r: r }); wf(x, rectP(-70, -32, 70, -20, 14), '#2f77c9', { a: 0.95, n: 4, v: 0.01, base: 0.85, edge: 0.4, r: r }); wf(x, rectP(-64, -18, 64, 26, 16), '#f7f1dc', { a: 0.97, n: 4, v: 0.01, base: 0.9, edge: 0.35, r: r });
    ['#d8402c', '#e07a2c', '#e0c21e', '#6f9a4a', '#2f77c9', '#22305c', '#7a5fc0', '#8a5a3a', '#f0a0b4', '#2a2a2a'].forEach(function (c, i) { if (i === 0 || i === 4) return; crayonStick(x, -56 + i * 12.6, 4, Math.PI / 2, 38, c, 90 + i); });
    pl(x, rectP(-70, -32, 70, 32, 20), true, 0.45, 203, '#5a4a1a', 0.9); x.restore();
    crayonStick(x, 336, 596, 0.5, 46, '#6f9a4a', 91); crayonStick(x, 560, 612, -0.24, 40, '#e0c21e', 92, true); crayonStick(x, 650, 690, 1.1, 30, '#8a5a3a', 93, true); crayonStick(x, 296, 708, -0.9, 34, '#f0a0b4', 94, true);
    // 緑の鉛筆
    x.save(); x.translate(904, 604); x.rotate(-0.42); shadowW(x, rectP(-86, -4.5, 76, 4.5, 20), 0.3, 204, 2, 4);
    wf(x, rectP(-72, -4.5, 58, 4.5, 14), '#3d6b4a', { a: 0.98, n: 4, v: 0.006, base: 0.9, edge: 0.5, r: r }); wf(x, [[58, -4.5], [76, 0], [58, 4.5]], '#f0dcb6', { a: 0.97, n: 3, v: 0.02, base: 0.9, edge: 0.4, r: r }); wf(x, [[71, -1.4], [77, 0], [71, 1.4]], '#3a3a48', { a: 0.97, n: 2, v: 0.02, base: 0.9, edge: 0, r: r });
    wf(x, rectP(-80, -4.5, -71, 4.5, 6), '#c9b46a', { a: 0.97, n: 3, v: 0.01, edge: 0.3, r: r }); wf(x, rectP(-86, -4.2, -79, 4.2, 6), '#e8a0a0', { a: 0.97, n: 3, v: 0.02, edge: 0.3, r: r }); lift(x, rectP(-72, -3.5, 58, -2, 30), 0.3, 205); x.restore();
    // 消しゴム（ママの、と書いた紙のさや）
    x.save(); x.translate(818, 590); x.rotate(0.32); shadowW(x, rectP(-28, -11, 26, 11, 14), 0.32, 206, 3, 4);
    wf(x, [[-28, -11], [24, -12], [27, -4], [22, 11], [-28, 11]], '#3a67ad', { a: 0.98, n: 4, v: 0.02, base: 0.9, edge: 0.45, r: r }); wf(x, rectP(-28, -4, 22, 4, 10), '#f4efe2', { a: 0.97, n: 3, v: 0.01, base: 0.9, edge: 0.25, r: r }); wc.brush(x, [[-28, -3.2], [22, -3.2]], { w0: 1.4, w1: 1.4, c: '#c8402f', a: 0.9, r: r }); wc.brush(x, [[-28, 3.2], [22, 3.2]], { w0: 1.4, w1: 1.4, c: '#c8402f', a: 0.9, r: r });
    x.save(); x.globalAlpha = 0.85; K.sceneText(x, K.T('ママ', 'MOM'), -4, 0.4, 6.4, { col: '#2a3560' }); x.restore(); x.restore();
    crumbs(x, 820, 556, 9, 26, 95); crumbs(x, 880, 640, 6, 20, 96);
  }
  // いすの背（机の手前）と、かけてある赤い襟巻き
  function pChair(x) {
    var r = R(211), cb = bez([888, 818], [1000, 806], [1300, 800], [1542, 812], 16);
    wf(x, [[876, 822], [1560, 820], [1560, 856], [876, 858]], '#000000', { a: 0.4, base: 0, edge: 0, n: 3, v: 0.1, r: r });
    wc.brush(x, cb, { w0: 29, w1: 28, c: '#3a2212', a: 0.98, r: r, rough: 0.04 }); wc.brush(x, cb, { w0: 21, w1: 20, c: '#7a4c30', a: 0.96, r: r, rough: 0.05 }); wc.brush(x, cb.map(function (q) { return [q[0], q[1] - 6]; }), { w0: 3.4, w1: 3, c: '#e0b088', a: 0.3, r: r, rough: 0.4 });
    // 平たい毛糸の帯（はしは四角く、ふさがつく）
    function ribbon(p, w, seed) { var L = [], Rr = [], i, n = 16; for (i = 0; i <= n; i++) { var c = along(p, i / n), c2 = along(p, Math.min(1, i / n + 0.01)), c1 = along(p, Math.max(0, i / n - 0.01)), an = Math.atan2(c2[1] - c1[1], c2[0] - c1[0]) + 1.57, ww = w * (0.5 + 0.04 * Math.sin(i * 1.3 + seed)); L.push([c[0] + Math.cos(an) * ww, c[1] + Math.sin(an) * ww]); Rr.push([c[0] - Math.cos(an) * ww, c[1] - Math.sin(an) * ww]); } var poly = L.concat(Rr.slice().reverse());
      wf(x, poly, '#c62f1c', { c2: '#a8241a', a: 0.98, n: 7, v: 0.02, base: 0.9, edge: 0.55, ec: '#5e1008', r: R(seed + 220) });
      x.save(); P(x, poly, true); x.clip(); wc.blob(x, p[0][0] - w * 0.3, p[0][1], w * 0.7, 26, { c: '#ef7050', a: 0.35, n: 4, r: r }); wc.blob(x, p[p.length - 1][0] + w * 0.3, p[p.length - 1][1], w * 0.6, 34, { c: '#6a120a', a: 0.35, n: 4, r: r });
      for (var k = 1; k < 6; k++) { var q2 = []; for (i = 0; i <= n; i++) q2.push([L[i][0] + (Rr[i][0] - L[i][0]) * k / 6, L[i][1] + (Rr[i][1] - L[i][1]) * k / 6]); wc.brush(x, q2, { w0: 1.1, w1: 1, c: '#6e140c', a: 0.4, r: r, rough: 0.4 }); } for (i = 1; i < n; i += 2) wc.brush(x, [L[i], Rr[i]], { w0: 0.8, w1: 0.8, c: '#ffae8c', a: 0.25, r: r, rough: 0.3 }); x.restore();
      pl(x, poly, true, 0.45, seed + 230, '#4a0c06', 1); return [L[n], Rr[n]]; }
    function fringe(e, an) { var i, n = 9; for (i = 0; i < n; i++) { var u = (i + 0.5) / n, px = e[0][0] + (e[1][0] - e[0][0]) * u, py = e[0][1] + (e[1][1] - e[0][1]) * u, l = 11 + (i % 3) * 3; wc.brush(x, [[px, py], [px + Math.cos(an) * l * 0.5 + 1, py + Math.sin(an) * l * 0.5], [px + Math.cos(an) * l, py + Math.sin(an) * l]], { w0: 2.4, w1: 1.2, c: '#b02a1a', a: 0.95, r: r, rough: 0.15 }); } }
    fringe(ribbon([[976, 804], [972, 830], [964, 856], [958, 874]], 42, 1), 1.7); fringe(ribbon([[930, 804], [914, 826], [896, 850], [884, 868]], 44, 2), 2.1);
    ribbon([[898, 810], [934, 798], [1000, 798], [1062, 808]], 42, 3);
  }

  // ---------- 猫のガリレオ（眠っている）。しっぽは紙の上へ ----------
  var CAT_BB = [590, 30, 380, 460], TAIL = [[850, 236], [864, 286], [840, 344], [782, 410], [764, 440], [746, 466]];
  var CAT_BODY = [[700, 176], [716, 140], [756, 124], [806, 122], [856, 130], [892, 152], [904, 186], [890, 220], [850, 240], [796, 244], [746, 236], [708, 212]]; // 2026-11-28 細長い香箱すわり（前: 丸く幅 282・高さ 240）
  function paintCat(x, r) {
    var cx = 800, cy = 182, i, k, body = chaikin(CAT_BODY, 2, true), INKC = '#5a2c10';
    shadowW(x, body, 0.42, 302, 10, 14);
    wf(x, body, '#e8954a', { c2: '#d6803a', a: 0.98, n: 11, v: 0.045, base: 0.82, edge: 0.55, ec: '#8a4a1e', ew: 1.6, r: r });
    x.save(); P(x, body, true); x.clip();
    wc.blob(x, cx + 60, cy - 60, 150, 90, { c: '#f8c888', a: 0.45, n: 5, r: r, v: 0.3 }); wc.blob(x, cx - 80, cy + 70, 140, 80, { c: '#97501f', a: 0.4, n: 5, r: r, v: 0.3 }); wc.blob(x, 730, 230, 48, 20, { c: '#fbf1e0', a: 0.75, n: 5, r: r, v: 0.25 });
    // 背骨にそった濃い帯と、しま（背から腹へ）
    var sp = []; for (k = 0; k <= 24; k++) { var a = 3.3 + k / 24 * 4.3; sp.push([cx + Math.cos(a) * 84 * 1.1, cy + Math.sin(a) * 84 * 0.6]); } wc.brush(x, sp, { w0: 26, w1: 18, c: '#b0561e', a: 0.38, r: r });
    for (k = 0; k < 15; k++) { var a0 = 3.25 + k * 0.29 + (H(k, 1, 5) - 0.5) * 0.08, pts = []; for (i = 0; i <= 6; i++) { var rr = 46 + i * 15, aa = a0 + i * 0.045 * (k % 2 ? 1 : -1); pts.push([cx + Math.cos(aa) * rr * 1.1, cy + Math.sin(aa) * rr * 0.62]); } if (H(k, 3, 5) < 0.25) pts = pts.slice(0, 4); wc.brush(x, pts, { w0: 11 - (k % 3) * 2.5, w1: 1.5, c: '#a8501a', a: 0.72, r: r, taper: true, rough: 0.3 }); }
    x.lineCap = 'round'; for (i = 0; i < 260; i++) { var px = cx + (r() - 0.5) * 300, py = cy + (r() - 0.5) * 240, an = Math.atan2(py - cy, px - cx) + 1.4; x.strokeStyle = r() < 0.6 ? 'rgba(255,222,170,0.3)' : 'rgba(120,56,18,0.26)'; x.lineWidth = 0.9; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(an) * 6, py + Math.sin(an) * 6); x.stroke(); }
    hatch(x, [[600, 170], [780, 300], [600, 310]], 0.9, 3.4, 0.7, 0.24, 330, '#7a3a14'); bloom(x, 820, 120, 60, 30, '#f6b870', 0.35, 331); bloom(x, 720, 210, 50, 26, '#c06a28', 0.3, 332); gran(x, body, '#e8954a', 700, 303, 0.26);
    x.restore(); pl(x, body, true, 0.5, 304, INKC, 1.4);
    // しっぽ（付け根）
    var tl = chaikin(TAIL.slice(0, 4), 2, false); wc.brush(x, tl.map(function (q) { return [q[0] + 4, q[1] + 6]; }), { w0: 20, w1: 18, c: '#0a0604', a: 0.28, r: r, rough: 0.05 }); wc.brush(x, tl, { w0: 21, w1: 19, c: '#e8954a', a: 0.98, r: r, rough: 0.05 }); wc.brush(x, tl.map(function (q) { return [q[0] - 2, q[1] - 2]; }), { w0: 8, w1: 6, c: '#f6c07e', a: 0.45, r: r, rough: 0.1 });
    for (k = 0; k < 3; k++) { var q = TAIL[k], q2 = TAIL[k + 1], mx = (q[0] + q2[0]) / 2, my = (q[1] + q2[1]) / 2, an2 = Math.atan2(q2[1] - q[1], q2[0] - q[0]) + 1.57; wc.brush(x, [[mx - Math.cos(an2) * 10, my - Math.sin(an2) * 10], [mx + Math.cos(an2) * 10, my + Math.sin(an2) * 10]], { w0: 6, w1: 4.5, c: '#93461a', a: 0.78, r: r }); }
    // 頭（体にうずめて）
    var hx = 690, hy = 216; shadowW(x, ell(hx, hy, 48, 40, 20, -0.3), 0.32, 305, 5, 9);
    [[-30, -30, -0.5], [6, -40, 0.15]].forEach(function (q, j) { var ex = hx + q[0], ey = hy + q[1], ear = chaikin(rot([[-15, 10], [-4, -20], [14, 8]], [ex, ey], q[2]), 2, true); wf(x, ear, '#d6853e', { a: 0.98, n: 5, v: 0.02, base: 0.88, edge: 0.5, ec: '#7a3a14', r: r }); wf(x, chaikin(rot([[-8, 6], [-3, -10], [7, 5]], [ex, ey], q[2]), 2, true), '#e9a7a3', { a: 0.9, n: 3, v: 0.03, edge: 0.2, r: r }); pl(x, ear, true, 0.5, 306 + j, INKC, 1.2); });
    var hd = ell(hx, hy, 47, 39, 24, -0.3); wf(x, hd, '#e8954a', { c2: '#da8840', a: 0.98, n: 7, v: 0.02, base: 0.88, edge: 0.45, ec: '#8a4a1e', r: r });
    x.save(); P(x, hd, true); x.clip(); wc.blob(x, hx + 18, hy - 18, 42, 26, { c: '#f8c888', a: 0.5, n: 4, r: r }); for (k = 0; k < 3; k++) wc.brush(x, [[hx - 12 + k * 10, hy - 38], [hx - 14 + k * 10, hy - 20]], { w0: 5, w1: 1.5, c: '#b0561e', a: 0.72, r: r, taper: true }); wf(x, ell(hx + 4, hy + 20, 32, 19, 18), '#fbf1e0', { a: 0.95, n: 5, v: 0.06, base: 0.7, edge: 0, r: r }); x.restore(); pl(x, hd, true, 0.5, 308, INKC, 1.3);
    x.save(); x.lineCap = 'round'; [[-17, -2], [12, -9]].forEach(function (q, j) { var ap = []; for (i = 0; i <= 10; i++) { var t = 0.4 + i / 10 * 2.2; ap.push([hx + q[0] + Math.cos(t) * 7.5, hy + q[1] + Math.sin(t) * 7.5]); } pl(x, ap, false, 0.95, 309 + j, '#2a160a', 1.8); }); x.restore();
    wf(x, [[hx - 4, hy + 8], [hx + 5, hy + 6], [hx + 2, hy + 12.5]], '#d97a86', { a: 0.95, n: 3, v: 0.04, base: 0.85, edge: 0.3, r: r });
    pl(x, [[hx + 1, hy + 12.5], [hx - 3, hy + 16], [hx - 8, hy + 15]], false, 0.6, 311, '#5a2a1e', 0.9); pl(x, [[hx + 1, hy + 12.5], [hx + 5, hy + 16], [hx + 10, hy + 14]], false, 0.6, 312, '#5a2a1e', 0.9);
    [[-1, 0], [-1, 5], [1, -4], [1, 2]].forEach(function (q, j) { var wp = []; for (i = 0; i <= 6; i++) { var u = i / 6; wp.push([hx + q[0] * (14 + 32 * u), hy + 12 + q[1] - (4 - q[1] * 1.6) * Math.sin(u * 1.5) * 0.8]); } pl(x, wp, false, 0.75, 313 + j, '#faf5eb', 0.8); });
    [[668, 250, 0.3], [708, 256, 0.1]].forEach(function (q, j) { var pw = ell(q[0], q[1], 17, 10.5, 16, q[2]); wf(x, pw, '#fbf1e0', { a: 0.97, n: 4, v: 0.03, base: 0.9, edge: 0.35, ec: '#a87a5a', r: r }); pl(x, pw, true, 0.45, 318 + j, INKC, 1); for (k = -1; k <= 1; k++) pl(x, [[q[0] + 11, q[1] + k * 4], [q[0] + 16, q[1] + k * 4.4]], false, 0.5, 320 + j * 3 + k, '#7a5040', 0.8); });
    plushMarks(x, r);
  }
  // ぬいぐるみの印（第5案: 病院に猫は入れない）。体のふちの縫い目と、名札「がりれお」
  function plushMarks(x, r) {
    var body = chaikin(CAT_BODY, 2, true), cx = 800, cy = 182, i; x.save(); x.strokeStyle = 'rgba(122,58,20,0.75)'; x.lineWidth = 1.6; x.setLineDash([5, 5]); x.beginPath();
    body.forEach(function (q, j) { var px = cx + (q[0] - cx) * 0.9, py = cy + (q[1] - cy) * 0.88; if (j) x.lineTo(px, py); else x.moveTo(px, py); }); x.closePath(); x.stroke();
    x.beginPath(); for (i = 0; i <= 8; i++) { var a = -2.6 + i * 0.34; x.lineTo(690 + Math.cos(a) * 40, 216 + Math.sin(a) * 33); } x.stroke(); x.setLineDash([]);
    // 名札（白い布に、7さいの字）
    var tag = [[772, 204], [820, 210], [818, 232], [770, 226]]; wf(x, tag, '#fbf6ea', { a: 0.98, n: 3, v: 0.02, base: 0.92, edge: 0.4, ec: '#a08a6a', r: r }); pl(x, tag, true, 0.5, 4401, '#7a6a52', 1);
    x.translate(795, 218); x.rotate(0.1); x.fillStyle = '#c23a28'; x.font = '13px ' + ((K.FONT && K.FONT.hand) || 'sans-serif'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('がりれお', 0, 0); x.restore();
  }
  // しっぽの先（ゆらす）
  Dk.tailTip = function (x, sw, b, L) {
    L = L || [1, 1, 1]; var a = TAIL[3], c = [TAIL[4][0] + sw * 6, TAIL[4][1]], d = [TAIL[5][0] + sw * 16, TAIL[5][1] - Math.abs(sw) * 4], m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], pts = [a, m, c, d], r = R(400);
    x.save(); x.translate(4, 6); wc.brush(x, pts, { w0: 19, w1: 10, c: '#0a0604', a: 0.28, r: r, rough: 0.02 }); x.restore();
    wc.brush(x, pts, { w0: 20, w1: 11, c: mulA('#e8954a', L), a: 1, r: r, rough: 0.03 }); wf(x, ell(d[0], d[1], 5.5, 5.5, 12), mulA('#a24e1a', L), { a: 0.98, n: 3, v: 0.03, base: 0.9, edge: 0.3, r: r }); wc.brush(x, [c, d], { w0: 13, w1: 10, c: mulA('#a24e1a', L), a: 0.95, r: r, rough: 0.03 }); wc.brush(x, pts.slice(0, 2), { w0: 7, w1: 6, c: mulA('#f6c07e', L), a: 0.35, r: r, rough: 0.05 });
    var an = Math.atan2(c[1] - a[1], c[0] - a[0]) + 1.57; wc.brush(x, [[m[0] - Math.cos(an) * 9, m[1] - Math.sin(an) * 9], [m[0] + Math.cos(an) * 9, m[1] + Math.sin(an) * 9]], { w0: 5, w1: 4, c: mulA('#93461a', L), a: 0.85, r: r });
    pl(x, pts, false, 0.35, 401, '#5a2c10', 1);
  };

  // ---------- 7歳のミチ（クレヨンを持ったまま、机で眠っている） ----------
  // 遊びの中のミチ（js/actor.js）と同じ人: 黒いおかっぱ・ぎざぎざの前髪・藍の半纏に白い十字・ほおの赤み。色も actor.js と同じ
  // 姿勢（Dk.POSE）を替えれば、ほかの台の上でも同じ描き方で眠らせられる（Dk.michiAsleep(ctx, pose, rng)）
  var GIRL_BB = [880, 430, 660, 480];
  var MC = Dk.MC = { coat: '#31508f', coat2: '#20366b', coat3: '#6f8fc6', ink: '#1f2340', skin: '#f7dcc0', skin2: '#e2ae8d', cheek: '#ee8a78', hair: '#2a2031', hair2: '#574560' };
  var POSE = Dk.POSE = {
    // 2026-11-28 作り直し: 肩がいちばん広く（頭はばの 1.4 倍）、腰へ細くなる。前は下ほど広いお椀の形で、うでが胴から離れていた
    back: [[1196, 930], [1190, 880], [1178, 820], [1160, 754], [1150, 712], [1166, 680], [1214, 662], [1280, 656], [1346, 662], [1394, 680], [1414, 712], [1406, 754], [1390, 820], [1378, 880], [1372, 930]], collar: [[1226, 676], [1280, 660], [1336, 670]], neck: [[1284, 684], [1272, 650], [1258, 616]],
    // 左うで: 肩から左前へ下りて、ひじで曲がり、前腕は頭の下を右へ。手は、あごの右から出て机にのる（そで口は頭の下）
    armL: { c: [[1176, 706], [1124, 680], [1074, 650], [1074, 650], [1110, 630], [1166, 623], [1230, 620], [1262, 622]], w: [60, 62, 64, 64, 58, 54, 52, 50], hand: [1318, 628], hr: 0.06 },
    // 右うで: 肩から右前へ、ひじで曲がって、前腕は頭の右上へ。にぎった手がクレヨンを持つ（手首はそで口にかくれる）
    armR: { c: [[1390, 706], [1440, 670], [1474, 628], [1474, 628], [1442, 580], [1404, 538]], w: [58, 60, 62, 62, 55, 50], fist: [1390, 528], fr: -2.5, crayon: [1356, 506, -2.5] },
    head: HEAD, hrot: HROT, shade: [1188, 620]
  };
  Dk.michiAsleep = function (x, Pz, r) {
    var i, k;
    // そで（布の形・しわ・十字・鉛筆の陰）。end: そで口
    function sleeve(A, sd) {
      var S = sleevePoly(A.c, A.w), c = S.c, n = c.length, end = c[n - 1], pre = c[n - 4], dir = Math.atan2(end[1] - pre[1], end[0] - pre[0]);
      shadowW(x, S.poly, 0.32, sd, 6, 10);
      wf(x, S.poly, MC.coat, { c2: '#284684', a: 0.97, n: 10, v: 0.04, base: 0.8, edge: 0.55, ec: '#141c3c', ew: 1.6, r: r });
      x.save(); P(x, S.poly, true); x.clip();
      var lit = S.L.map(function (q, j) { var o = c[j]; return [lerp(q[0], o[0], 0.6), lerp(q[1], o[1], 0.6)]; }).concat(S.L.slice().reverse()), dark = S.R.concat(c.map(function (q, j) { var o = S.R[j]; return [lerp(q[0], o[0], 0.35), lerp(q[1], o[1], 0.35)]; }).reverse());
      lift(x, lit, 0.3, sd + 1, MC.coat3); wf(x, dark, MC.coat2, { a: 0.5, n: 5, v: 0.08, base: 0, edge: 0.3, ec: '#101834', r: r }); hatch(x, dark, 0.9, 3.4, 0.7, 0.3, sd + 4, '#0c1430');
      for (k = 0; k < 4; k++) bloom(x, along(c, 0.15 + k * 0.22)[0] + (H(k, 5, sd) - 0.5) * 20, along(c, 0.15 + k * 0.22)[1] + (H(k, 6, sd) - 0.5) * 16, 16 + H(k, 7, sd) * 12, 10 + H(k, 8, sd) * 8, k % 2 ? MC.coat2 : '#3d5ea0', 0.3, sd + 20 + k);
      for (k = 0; k < 3; k++) { var f = 0.28 + k * 0.18, p0 = along(c, f), p1 = along(c, f + 0.02), an = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) + 1.57 + (H(k, 2, sd) - 0.5) * 0.5, l = A.w[Math.floor(f * (A.w.length - 1))] * 0.34; wc.brush(x, [[p0[0] - Math.cos(an) * l, p0[1] - Math.sin(an) * l], [p0[0] + Math.cos(an) * l * 0.2, p0[1] + Math.sin(an) * l * 0.2 + 2], [p0[0] + Math.cos(an) * l * 0.9, p0[1] + Math.sin(an) * l * 0.9]], { w0: 3.4, w1: 1, c: '#14204a', a: 0.55, r: r, taper: true, rough: 0.25 }); }
      for (k = 0; k < 6; k++) { var q = along(c, 0.1 + k * 0.15); crossW(x, q[0] + (H(k, 3, sd) - 0.5) * 18, q[1] + (H(k, 4, sd) - 0.5) * 16, 5.2, 0.8, sd + 10 + k); }
      gran(x, S.poly, MC.coat, 520, sd + 2, 0.3); x.restore();
      pl(x, S.poly, true, 0.55, sd + 3, MC.ink, 1.5);
      return { end: end, dir: dir, w: A.w[A.w.length - 1] };
    }
    function cuffOpen(e) { x.save(); x.translate(e.end[0], e.end[1]); x.rotate(e.dir); wf(x, ell(-2, 0, 6, e.w * 0.33, 18), '#22305e', { a: 0.9, n: 4, v: 0.04, base: 0.92, edge: 0.3, r: r }); wf(x, ell(4, 0, 12, e.w * 0.27, 14), MC.skin2, { a: 0.98, n: 4, v: 0.03, base: 0.95, edge: 0.4, ec: '#8a4a3a', r: r }); x.restore(); }
    function cuffRim(e, sd) { var arc = []; for (i = 0; i <= 12; i++) { var t = -1.57 + i / 12 * 3.14; arc.push([Math.cos(t) * 8 - 1, Math.sin(t) * e.w * 0.46]); } x.save(); x.translate(e.end[0], e.end[1]); x.rotate(e.dir); wc.brush(x, arc, { w0: 5.4, w1: 5, c: MC.coat2, a: 0.97, r: r, rough: 0.14 }); wc.brush(x, arc.map(function (q) { return [q[0] - 2.4, q[1] * 0.96]; }), { w0: 1.6, w1: 1.6, c: MC.coat3, a: 0.55, r: r }); pl(x, arc, false, 0.55, sd, MC.ink, 1.2); x.restore(); }
    // 肌（不透明な水彩。陰は鉛筆の細い線と、にじんだ赤み）
    function skinFill(pts, sd, shadeK) { wf(x, pts, MC.skin, { c2: '#f0cdaa', a: 0.995, n: 7, v: 0.03, base: 0.96, edge: 0.5, ec: '#b0705a', ew: 1.3, r: r }); x.save(); P(x, pts, true); x.clip(); var b = bbox(pts), sp = [[b[0] - 2, b[1] + (b[3] - b[1]) * 0.55], [b[2] + 2, b[1] + (b[3] - b[1]) * 0.7], [b[2] + 2, b[3] + 2], [b[0] - 2, b[3] + 2]]; wf(x, sp, MC.skin2, { a: 0.4 * (shadeK || 1), n: 4, v: 0.12, base: 0, edge: 0.35, ec: '#c08060', r: r }); hatch(x, sp, -0.8, 2.6, 0.6, 0.22, sd + 1, '#8a4a3a'); x.restore(); pl(x, pts, true, 0.5, sd, '#7a3e30', 1.1); }
    // 背中（半纏）と襟
    var back = chaikin(Pz.back, 2, true);
    shadowW(x, back, 0.36, 330, -8, 12);
    wf(x, back, MC.coat, { c2: '#284684', a: 0.98, n: 11, v: 0.035, base: 0.82, edge: 0.55, ec: '#141c3c', ew: 1.6, r: r });
    x.save(); P(x, back, true); x.clip();
    bloom(x, 1420, 734, 120, 50, MC.coat3, 0.3, 335); wc.blob(x, 1120, 860, 170, 120, { c: '#101c42', a: 0.5, n: 5, r: r, v: 0.3 }); bloom(x, 1300, 880, 180, 60, '#14234e', 0.35, 336); bloom(x, 1200, 790, 90, 40, '#3d5ea0', 0.3, 337);
    hatch(x, [[1050, 780], [1240, 760], [1220, 930], [1050, 930]], 0.95, 3.4, 0.7, 0.32, 338, '#0c1430');
    for (i = 0; i < 46; i++) { var px = 1090 + (i % 8) * 56 + (Math.floor(i / 8) % 2) * 28 + (H(i, 1, 70) - 0.5) * 26, py = 722 + Math.floor(i / 8) * 34 + (H(i, 2, 70) - 0.5) * 20; if (H(i, 3, 70) < 0.12) continue; crossW(x, px, py, 4.6 + H(i, 4, 70) * 1.8, 0.62 + H(i, 5, 70) * 0.25, 700 + i); }
    wc.brush(x, [[1288, 700], [1296, 800], [1290, 920]], { w0: 2.6, w1: 2, c: '#0c1434', a: 0.5, r: r, rough: 0.35 }); gran(x, back, MC.coat, 900, 331, 0.3);
    x.restore(); pl(x, dens(back, 30), true, 0.55, 332, MC.ink, 1.6);
    // 首（うなじ）: えりから頭へ。頭と背中をつなぐ
    if (Pz.neck) { var nk = sleevePoly(Pz.neck, [58, 52, 46]).poly; skinFill(nk, 390, 1.6); }
    var cl = chaikin(Pz.collar, 2, false); wc.brush(x, cl, { w0: 17, w1: 16, c: MC.coat2, a: 0.98, r: r, rough: 0.1 }); wc.brush(x, cl.map(function (q) { return [q[0], q[1] - 5]; }), { w0: 2.4, w1: 2.2, c: '#e9d9b6', a: 0.75, r: r, rough: 0.25 }); pl(x, cl.map(function (q) { return [q[0], q[1] + 8]; }), false, 0.45, 333, MC.ink, 1.2);
    // 左うで（頭の下）: そで → そで口の奥 → 手 → そで口のふち（手首にかぶる）
    var eL = sleeve(Pz.armL, 340); cuffOpen(eL);
    var hL = Pz.armL.hand; x.save(); x.translate(hL[0], hL[1]); x.rotate(Pz.armL.hr);
    var lh = chaikin([[-30, -13], [-8, -16], [10, -15], [22, -13], [31, -10], [34, -5], [33, 1], [34, 6], [31, 11], [20, 13], [8, 14], [-2, 15], [-10, 20], [-20, 20], [-30, 13]], 1, true); skinFill(lh, 345);
    // 指のすきま（三本）と、つめ、親指の線
    [-6.5, -0.5, 5.5].forEach(function (yy, k2) { pl(x, [[12, yy], [22, yy + 0.4], [32, yy + 0.8]], false, 0.6, 346 + k2, '#8a4a3a', 1); });
    pl(x, [[-4, 13], [-12, 18], [-22, 17]], false, 0.55, 349, '#8a4a3a', 1); x.restore();
    cuffRim(eL, 349);
    // 頭の影が、そでに落ちる
    wf(x, ell(Pz.shade[0], Pz.shade[1], 96, 32, 20), '#0c1230', { a: 0.45, base: 0, edge: 0, n: 5, v: 0.12, r: r });
    // 頭（うつぶせ。左のほおを左のそでにのせ、顔は左を向く）: 上から見えるのは、後ろ頭・つむじと、右がわの横顔
    x.save(); x.translate(Pz.head[0], Pz.head[1]); x.rotate(Pz.hrot);
    var hb = chaikin([[-80, 30], [-92, -20], [-74, -70], [-26, -98], [30, -98], [78, -68], [100, -14], [96, 36], [74, 72], [36, 90], [-8, 88], [-52, 74]], 2, true);
    wf(x, hb, MC.hair, { c2: '#3a2c48', a: 0.97, n: 11, v: 0.04, base: 0.85, edge: 0.6, ec: '#08050c', ew: 1.8, r: r });
    x.save(); P(x, hb, true); x.clip();
    // 髪のつや（後ろ頭の丸み）と、つむじ（右上）からの毛の流れ
    var sh = []; for (k = 0; k <= 14; k++) { var t = -2.2 + k / 14 * 2.6; sh.push([Math.cos(t) * 74 + 18, Math.sin(t) * 66 - 4]); }
    for (k = 0; k < 5; k++) { var s0 = Math.floor(k * 2.8), seg2 = sh.slice(s0, Math.min(sh.length, s0 + 3 + (k % 2))).map(function (q, j) { return [q[0] * (1 + 0.04 * Math.sin(k * 2.1 + j)), q[1] * (1 + 0.05 * Math.cos(k * 1.7 + j)) + (k % 2) * 3]; }); if (seg2.length > 1) wc.brush(x, seg2, { w0: 6 + H(k, 1, 349) * 8, w1: 10 + H(k, 2, 349) * 10, c: '#6a5a80', a: 0.3 + H(k, 3, 349) * 0.14, r: r, taper: true, rough: 0.45 }); }
    wc.brush(x, sh.slice(3, 11).map(function (q) { return [q[0] * 1.06, q[1] * 1.06]; }), { w0: 2, w1: 4, c: '#a49cc0', a: 0.24, r: r, taper: true, rough: 0.5 });
    bloom(x, 60, 50, 44, 40, '#140c1c', 0.45, 350); bloom(x, 40, -60, 34, 22, '#4a3a5e', 0.35, 351); bloom(x, 10, 20, 30, 26, '#3a2c48', 0.3, 362);
    var wh = [38, -46]; for (k = 0; k < 22; k++) { var a = -3.1 + k * 0.29, rr2 = 70 + H(k, 1, 363) * 22, bend = (H(k, 2, 363) - 0.5) * 0.5, p1 = [wh[0] + Math.cos(a + bend) * rr2 * 0.5, wh[1] + Math.sin(a + bend) * rr2 * 0.5], p2 = [wh[0] + Math.cos(a) * rr2, wh[1] + Math.sin(a) * rr2 * 1.1]; wc.brush(x, [wh, p1, p2], { w0: 0.4, w1: 1.6 + H(k, 3, 363) * 1.4, c: k % 3 === 1 ? '#7a6c96' : '#0e0914', a: k % 3 === 1 ? 0.32 : 0.4, r: r, rough: 0.35 }); }
    hatch(x, hb, 1.05, 3.2, 0.7, 0.18, 364, '#8a82a2'); gran(x, hb, MC.hair, 520, 352, 0.32); x.restore(); pl(x, hb, true, 0.32, 353, '#08050c', 1.4);
    // 顔（右がわの横顔。左のはしが、ひたい・鼻・くちびる・あごの線）
    var face = chaikin([[-84, -30], [-88, -12], [-84, 0], [-96, 14], [-86, 22], [-90, 30], [-84, 38], [-88, 44], [-78, 58], [-56, 74], [-20, 82], [8, 68], [20, 40], [20, 10], [12, -24], [-30, -36]], 2, true);
    wf(x, face, MC.skin, { c2: '#f2d0b0', a: 0.995, n: 9, v: 0.025, base: 0.96, edge: 0.42, ec: '#c88a6a', ew: 1.4, r: r });
    x.save(); P(x, face, true); x.clip();
    // かげ: あごの下と、そでに押されたほお
    wf(x, [[-90, 48], [-60, 62], [-20, 66], [10, 50], [24, 52], [20, 90], [-40, 96], [-96, 70]], MC.skin2, { a: 0.42, n: 6, v: 0.12, base: 0, edge: 0.15, ec: '#c08a6a', r: r }); hatch(x, [[-90, 52], [-20, 70], [20, 56], [20, 92], [-96, 92]], -0.7, 2.8, 0.6, 0.18, 365, '#9a5a44');
    wf(x, [[4, -30], [22, -30], [24, 60], [8, 66]], MC.skin2, { a: 0.3, n: 4, v: 0.1, base: 0, edge: 0, r: r });
    for (k = 0; k < 3; k++) { wc.blob(x, -32 + (k - 1) * 3, 30 + k * 2, 20 - k * 4, 13 - k * 2.4, { c: MC.cheek, a: 0.22, n: 5, r: r, v: 0.35 }); wc.blob(x, -82, 30 + k, 6 - k, 5 - k, { c: MC.cheek, a: 0.16, n: 4, r: r, v: 0.35 }); }
    lift(x, ell(-34, 8, 30, 22, 14), 0.32, 354, '#fff6ea'); gran(x, face, MC.skin, 220, 355, 0.14); x.restore();
    // 横顔の線（ひたい → 鼻 → くちびる → あご）は少し濃く
    pl(x, chaikin([[-84, -30], [-88, -12], [-84, 0], [-96, 14], [-86, 22], [-90, 30], [-84, 38], [-88, 44], [-78, 58], [-56, 74], [-20, 82], [8, 68], [20, 40], [20, 10], [12, -24], [-30, -36]].slice(0, 10), 1, false), false, 0.55, 356, '#a0583e', 1.3);
    pl(x, [[-86, 20], [-80, 22]], false, 0.8, 357, '#8a5444', 1.2);
    // 口（横から: 少し開いた寝息の口）
    wf(x, ell(-82, 41, 3.6, 2.4, 12, 0.3), '#a8423e', { a: 0.92, n: 3, v: 0.05, base: 0.85, edge: 0.35, r: r }); pl(x, [[-88, 39], [-80, 38], [-74, 40]], false, 0.6, 358, '#8a3a36', 1);
    // ほおのクレヨンのあと
    wc.brush(x, [[-18, 46], [-8, 49], [2, 47]], { w0: 4.4, w1: 2, c: '#2f77c9', a: 0.55, r: r, rough: 0.4 });
    // 前髪（ぎざぎざの切りそろえ。ひたいの上を横切る）と、耳をかくす横の髪
    var bang = chaikin([[-90, -18], [-96, -56], [-60, -92], [-6, -102], [34, -88], [30, -52], [18, -26]], 1, false).concat([[12, -18], [4, -30], [-6, -16], [-18, -30], [-30, -16], [-42, -30], [-54, -16], [-66, -28], [-76, -14], [-86, -24]]);
    wf(x, bang, MC.hair, { c2: '#3a2c48', a: 0.98, n: 10, v: 0.03, base: 0.88, edge: 0.55, ec: '#08050c', ew: 1.6, r: r });
    x.save(); P(x, bang, true); x.clip(); wc.brush(x, [[-70, -74], [-20, -94], [24, -78]], { w0: 10, w1: 6, c: '#6a5a80', a: 0.4, r: r, rough: 0.35 }); for (k = 0; k < 13; k++) { var bx = -88 + k * 9; wc.brush(x, [[bx * 0.4 + 6, -96], [bx * 0.85 + (H(k, 2, 368) - 0.5) * 6, -56], [bx, -18]], { w0: 0.5, w1: 1.6, c: k % 3 === 1 ? '#7a6c96' : '#0e0914', a: 0.38, r: r, rough: 0.35 }); } hatch(x, bang, 1.2, 3.2, 0.6, 0.16, 369, '#8a82a2'); x.restore();
    pl(x, bang, false, 0.4, 361, '#08050c', 1.3);
    wc.brush(x, [[16, -34], [28, 14], [22, 62], [12, 78]], { w0: 24, w1: 8, c: MC.hair, a: 0.97, r: r, taper: true, rough: 0.12 }); wc.brush(x, [[14, -20], [22, 20], [16, 60]], { w0: 2.2, w1: 1.4, c: '#7a6c96', a: 0.35, r: r, rough: 0.3 });
    x.restore();
    // 右うで（クレヨンを持つ手）: そで → そで口の奥 → クレヨン → にぎった手 → そで口のふち
    var eR = sleeve(Pz.armR, 370); cuffOpen(eR);
    var cr = Pz.armR.crayon; crayonStick(x, cr[0], cr[1], cr[2], 40, '#2f77c9', 140, true);
    var fz = Pz.armR.fist; x.save(); x.translate(fz[0], fz[1]); x.rotate(Pz.armR.fr); var fist = chaikin([[-16, -12], [0, -15], [12, -12], [19, -4], [19, 7], [12, 13], [-4, 14], [-16, 9], [-20, -2]], 2, true); skinFill(fist, 375);
    [-6, 0.5, 7].forEach(function (yy, j) { pl(x, [[8, yy], [15, yy + 1], [18, yy + 2.5]], false, 0.65, 376 + j, '#8a4a3a', 1.1); });
    var th = chaikin([[-6, -16], [6, -19], [14, -16], [10, -11], [-4, -11]], 2, true); skinFill(th, 379, 0.6); lift(x, ell(6, -6, 9, 5, 10), 0.4, 380, '#fff4e6'); x.restore();
    cuffRim(eR, 381);
  };
  function paintGirl(x, r) { Dk.michiAsleep(x, POSE, r); }
  // 顔の形（頭の向きのまま、机の座標で）。まぶたが目になる時、線を顔の中にとどめる
  var FACE_L = chaikin([[-84, -30], [-88, -12], [-84, 0], [-96, 14], [-86, 22], [-90, 30], [-84, 38], [-88, 44], [-78, 58], [-56, 74], [-20, 82], [8, 68], [20, 40], [20, 10], [12, -24], [-30, -36]], 2, true);
  Dk.facePts = function () { return chaikin([[-84, -30], [-88, -12], [-84, 0], [-96, 14], [-86, 22], [-90, 30], [-84, 38], [-88, 44], [-78, 58], [-56, 74], [-20, 82], [8, 68], [20, 40], [20, 10], [12, -24], [-30, -36]], 2, true).map(function (q) { return head(q[0], q[1]); }); };
  // 目（o: 0=閉じている … 1=あいている）。閉じた目は、遊びの中のまぶたと同じクレヨンの線
  Dk.lash = function (x, cx, cy, w, sag, lw, n, len, b, dirDown) {
    x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; var i, pts = [];
    for (i = 0; i <= 12; i++) { var u = i / 12 - 0.5, px = cx + u * w, py = cy + sag * (1 - 4 * u * u) + (H(i, b, 31) - 0.5) * lw * 0.35; pts.push([px, py]); }
    x.strokeStyle = 'rgba(150,86,104,0.5)'; x.lineWidth = lw * 0.7; x.beginPath(); pts.forEach(function (p, k) { if (k) x.lineTo(p[0], p[1] - lw * 1.2); else x.moveTo(p[0], p[1] - lw * 1.2); }); x.stroke();
    x.strokeStyle = '#15122a'; x.lineWidth = lw; x.beginPath(); pts.forEach(function (p, k) { if (k) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.stroke();
    for (i = 0; i < n; i++) { var u2 = (i + 0.5) / n - 0.5, px2 = cx + u2 * w * 0.92, py2 = cy + sag * (1 - 4 * u2 * u2), a = (dirDown === false ? -1 : 1) * (Math.PI / 2 - u2 * 1.3) + (H(i, b, 33) - 0.5) * 0.3, l = len * (0.75 + 0.5 * H(i, 7, 34)) * (1 - Math.abs(u2) * 0.6); x.lineWidth = lw * 0.55; x.beginPath(); x.moveTo(px2, py2); x.quadraticCurveTo(px2 + Math.cos(a) * l * 0.5, py2 + Math.sin(a) * l * 0.5, px2 + Math.cos(a) * l + u2 * l * 0.5, py2 + Math.sin(a) * l); x.stroke(); }
    x.restore();
  };
  // look: [dx, dy] 目の中で見る向き（-1..1）。ひらいた目も、水彩の白目と瞳に鉛筆のまぶた
  Dk.eyes = function (x, open, look, b) {
    var hd = HEAD; x.save(); x.translate(hd[0], hd[1]); x.rotate(HROT);
    // 目は顔の中だけ（奥の目が、横顔の線の外へ出ないように）
    P(x, FACE_L, true); x.clip();
    EYES.forEach(function (e, i) {
      var ex = e[0], ey = e[1], w = e[2], k, up = [], lo = [];
      if (open < 0.05) { Dk.lash(x, ex, ey, w, 3.2, 2.3, 4, 5, b + i * 3, true); return; }
      var hgt = w * 0.44 * open; for (k = 0; k <= 10; k++) { var u = k / 10; up.push([ex - w / 2 + w * u, ey - hgt * 3 * u * (1 - u)]); lo.push([ex + w / 2 - w * u, ey + w * 0.4 * u * (1 - u)]); }
      var eye = up.concat(lo); wf(x, eye, '#fbf6f0', { a: 0.97, n: 3, v: 0.02, base: 0.9, edge: 0.25, ec: '#c8a8a0', seed: 420 + i });
      x.save(); P(x, eye, true); x.clip(); var ix = ex + look[0] * w * 0.2, iy = ey - hgt * 0.35 + look[1] * w * 0.12;
      wf(x, ell(ix, iy, w * 0.3, w * 0.3, 14), '#3a2430', { c2: '#2a1820', a: 0.97, n: 4, v: 0.03, base: 0.85, edge: 0.45, ec: '#140a10', seed: 424 + i }); wf(x, ell(ix, iy, w * 0.16, w * 0.16, 12), '#150d16', { a: 0.97, n: 3, v: 0.03, base: 0.9, edge: 0, seed: 428 + i });
      x.fillStyle = 'rgba(255,255,255,0.92)'; x.beginPath(); x.ellipse(ix + w * 0.08, iy - w * 0.1, w * 0.075, w * 0.06, -0.4, 0, 7); x.fill(); x.fillStyle = 'rgba(255,120,90,0.55)'; x.beginPath(); x.arc(ix - w * 0.1, iy + w * 0.08, w * 0.045, 0, 7); x.fill(); x.restore();
      pl(x, up, false, 0.95, 432 + i, '#15122a', 2.3); for (k = 0; k < 3; k++) { var uu = 0.25 + k * 0.25, p = [ex - w / 2 + uu * w, ey - hgt * 3 * uu * (1 - uu)]; pl(x, [p, [p[0] + (uu - 0.5) * 4, p[1] - 4]], false, 0.9, 436 + i * 3 + k, '#15122a', 1.2); }
    });
    x.restore();
  };

  // ---------- 明かり（ランプは消えかけ） ----------
  function lightMap() {
    var c = wc.canvas(DW / 4, Math.round(HC / 4)), x = c.getContext('2d'), r = R(121), i; x.scale(0.25, 0.25); x.fillStyle = '#34365a'; x.fillRect(0, 0, DW, HC);
    var g = x.createRadialGradient(1150, 420, 20, 1110, 440, 820); g.addColorStop(0, '#fff6e6'); g.addColorStop(0.3, '#fbe4bc'); g.addColorStop(0.58, '#c4a89a'); g.addColorStop(0.84, '#5a5476'); g.addColorStop(1, '#34365a'); x.fillStyle = g; x.save(); x.translate(1110, 440); x.scale(1.4, 0.95); x.translate(-1110, -440); x.fillRect(0, 0, DW, DH); x.restore();
    for (i = 0; i < 26; i++) soft(x, 200 + r() * 1200, r() * DH, 80 + r() * 160, 50 + r() * 100, r() < 0.5 ? '#26284a' : '#d6b08a', 0.1);
    soft(x, 1280, 170, 120, 90, '#fff4dc', 0.8); soft(x, 950, 830, 150, 70, '#c9a68c', 0.45); return c;
  }
  function multiplyLight(x, lm, bb) { x.save(); x.globalCompositeOperation = 'multiply'; if (bb) { x.beginPath(); x.rect(bb[0], bb[1], bb[2], bb[3]); x.clip(); } x.drawImage(lm, 0, 0, DW, Math.round(HC / 4) * 4); x.restore(); }

  // ---------- 組み立て ----------
  // o: {trails, scale}
  Dk.make = function (o) {
    var S = o.scale || 2, d = { done: false, n: 0 }, x, lm, stk = Dk.stk(); d.stk = stk; buildLine(o.trails || []);
    d.cv = wc.canvas(DW * S, HC * S); x = d.cv.getContext('2d'); x.setTransform(S, 0, 0, S, 0, 0);
    var GS = Math.min(3, S * 1.5), CS = S * 1.2;
    d.girl = { cv: wc.canvas(GIRL_BB[2] * GS, GIRL_BB[3] * GS), bb: GIRL_BB, s: GS }; d.cat = { cv: wc.canvas(CAT_BB[2] * CS, CAT_BB[3] * CS), bb: CAT_BB, s: CS };
    function spr(q, f) { var c = q.cv.getContext('2d'); c.setTransform(q.s, 0, 0, q.s, -q.bb[0] * q.s, -q.bb[1] * q.s); f(c); }
    function lightSpr(q) { var c = q.cv.getContext('2d'), keep = wc.canvas(q.cv.width, q.cv.height); keep.getContext('2d').drawImage(q.cv, 0, 0); c.setTransform(q.s, 0, 0, q.s, -q.bb[0] * q.s, -q.bb[1] * q.s); multiplyLight(c, lm); paperGrain(c, q.bb, 0.45); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-in'; c.drawImage(keep, 0, 0); c.globalCompositeOperation = 'source-over'; }
    d.jobs = [
      function () { lm = lightMap(); try { d.lmData = lm.getContext('2d').getImageData(0, 0, lm.width, lm.height).data; } catch (e) { d.lmData = null; } },
      function () { pRoom(x, 1); },
      function () { pRoom(x, 2); },
      function () { pRoom(x, 3); },
      function () { coin(x, COIN[0], COIN[1], 12.5); pSheets(x); },
      function () { pNights(x, stk); },
      function () { pTape(x); crumbs(x, 864, 364, 22, 32, 130); crumbs(x, 1282, 470, 10, 24, 131); },
      function () { pBook(x); pSheet(x, stk); },
      function () { pMug(x); pLamp(x); pRuler(x); },
      function () { pGlass(x); pCrayons(x); pChair(x); },
      function () { multiplyLight(x, lm); paperGrain(x, [0, 0, DW, HC], 0.5); },
      function () { spr(d.cat, function (c) { paintCat(c, R(301)); }); lightSpr(d.cat); },
      function () { spr(d.girl, function (c) { paintGirl(c, R(311)); }); lightSpr(d.girl); }
    ];
    d.step = function (ms) { var t0 = performance.now(); while (!d.done && (performance.now() - t0 < ms || d.n === 0)) { d.jobs[d.n++](); if (d.n >= d.jobs.length) d.done = true; if (ms < 1000) break; } return d.done; };
    d.finish = function () { while (!d.done) d.step(99999); };
    d.lightAt = function (px, py) { var a = d.lmData; if (!a) return [0.7, 0.62, 0.6]; var w = Math.round(DW / 4), i = (K.clamp(Math.round(py / 4), 0, Math.round(HC / 4) - 1) * w + K.clamp(Math.round(px / 4), 0, w - 1)) * 4; return [a[i] / 255, a[i + 1] / 255, a[i + 2] / 255]; };
    return d;
  };
  // 赤い線と点（だれも描いていない線。紙の外から来て、紙の上で止まる）
  Dk.drawLine = function (x, k) {
    k = k == null ? 1 : k; var pts = OFF.slice().reverse().concat(LINE), i;
    // クレヨンの線（遊びの中の赤い線と同じ描き方）
    if (K.OPA && K.OPA.crayon) { K.OPA.crayon(x, pts, 3.2, RED, 0.95 * k, 17, '#f07a5c'); return; }
    x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.globalAlpha = k;
    x.strokeStyle = 'rgba(120,20,12,0.35)'; x.lineWidth = 3.6; x.beginPath(); for (i = 0; i < pts.length; i++) { var p = pts[i]; if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); } x.stroke();
    x.strokeStyle = RED; x.lineWidth = 2.1; x.globalAlpha = 0.95 * k; x.stroke(); x.restore();
  };
  Dk.linePts = function () { return OFF.slice().reverse().concat(LINE); };
  Dk.LINE = function () { return LINE; };
})(typeof window !== 'undefined' ? window : globalThis);
