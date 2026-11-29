// 景色の動くもの・よみがえる軌跡（六夜〜十二夜）
// back / front は奥と手前の動くもの。REVIVE は、なぞり終えた軌跡が生きて動きだす絵
// 絵はすべて水彩の部品を一度だけ描いておき（def）、弦の左は絵の具、右は同じ部品の鉛筆の線で置く（put）
(function (root) {
  'use strict';
  var K = root.K, C = K.C, wc = K.wc, T = wc.T, NX = C.NOW_X, TAU = Math.PI * 2, hash = K.hash, cl = K.clamp, sm = K.smooth, lerp = K.lerp;
  var SC = K.SCENERY = K.SCENERY || {}, RV = K.REVIVE = K.REVIVE || {}, DUR = K.REVIVE_DUR = K.REVIVE_DUR || {};
  var INK = '#2b2640', PEN = '#5b5b6e', CRM = '#f6ecd6', SIN = Math.sin, COS = Math.cos;
  function st(t, a, b) { return sm((t - a) / (b - a)); }
  function mod(a, n) { return ((a % n) + n) % n; }
  // なめらかな曲線の点
  function spl(p, n, closed) {
    var o = [], N = p.length, i, k, m = closed ? N : N - 1; n = n || 5;
    for (i = 0; i < m; i++) {
      var a = p[closed ? (i - 1 + N) % N : Math.max(0, i - 1)], b = p[i], c = p[(i + 1) % N], d = p[closed ? (i + 2) % N : Math.min(N - 1, i + 2)];
      for (k = 0; k < n; k++) { var t = k / n, t2 = t * t, t3 = t2 * t; o.push([0.5 * (2 * b[0] + (c[0] - a[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * t2 + (3 * b[0] - a[0] - 3 * c[0] + d[0]) * t3), 0.5 * (2 * b[1] + (c[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * t2 + (3 * b[1] - a[1] - 3 * c[1] + d[1]) * t3)]); }
    }
    if (!closed) o.push(p[N - 1]); return o;
  }
  function at(p, f) { var n = p.length - 1, x = cl(f, 0, 1) * n, i = Math.min(n - 1, Math.floor(x)), k = x - i; return [lerp(p[i][0], p[i + 1][0], k), lerp(p[i][1], p[i + 1][1], k)]; }
  // ---- 部品を描く筆 ----
  var RG = wc.rng(3);
  function W(c, p, col, o) { o = o || {}; wc.wash(c, o.hard ? p : spl(p, o.sn || 4, true), { r: RG, c: col, c2: o.c2 || wc.shade(col, -0.22), a: o.a == null ? 0.9 : o.a, n: o.n || 6, v: o.v == null ? 0.05 : o.v, d: 1, base: o.base == null ? 0.75 : o.base, edge: o.edge == null ? 0.6 : o.edge, ec: o.ec || INK, ew: o.ew || 1.1 }); }
  function H(c, p, col, o) { W(c, p, col, Object.assign({ hard: true, v: 0.025 }, o || {})); }
  function E(c, x, y, rx, ry, col, o) { var p = [], i; for (i = 0; i < 12; i++) p.push([x + COS(i / 12 * TAU) * rx, y + SIN(i / 12 * TAU) * ry]); W(c, p, col, o); }
  function L(c, p, w, col, a) { wc.ink(c, spl(p, 5), w, col || INK, a == null ? 0.85 : a, RG); }
  function Ln(c, p, w, col, a) { c.strokeStyle = wc.rgba(col || INK, a == null ? 0.9 : a); c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); for (var i = 0; i < p.length; i++) { if (i) c.lineTo(p[i][0], p[i][1]); else c.moveTo(p[i][0], p[i][1]); } c.stroke(); }
  function D(c, x, y, rx, ry, col, a, rot) { c.fillStyle = wc.rgba(col, a == null ? 1 : a); c.beginPath(); c.ellipse(x, y, rx, ry == null ? rx : ry, rot || 0, 0, 7); c.fill(); }
  function B(c, x, y, rx, ry, col, a) { wc.blob(c, x, y, rx, ry, { c: col, a: a, n: 6, r: RG, v: 0.34 }); }
  function path(c, p, close) { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); if (close) c.closePath(); }
  // 小さな人。足もとが (x,y)、背の高さ h
  function fig(c, x, y, h, o) {
    var u = h / 20, i; c.save(); c.translate(x, y); c.scale(o.fl ? -1 : 1, 1); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = wc.rgba(INK, 0.75);
    function pl(p, f) { path(c, p.map(function (q) { return [q[0] * u, q[1] * u]; }), true); c.fillStyle = f; c.fill(); c.strokeStyle = wc.rgba(INK, 0.75); c.lineWidth = Math.max(0.6, u * 0.55); c.stroke(); }
    var w = o.w || 0; if (o.skirt) pl([[-1.8, -10], [1.8, -10], [4.4 + w * 0.4, 0], [-4.4 + w * 0.4, 0]], o.skirt); else { Ln(c, [[-0.8 * u, -9 * u], [(-1.6 - w) * u, -0.6 * u]], 2.3 * u, o.l || '#4a4454', 1); Ln(c, [[0.8 * u, -9 * u], [(1.6 + w) * u, -0.6 * u]], 2.3 * u, o.l || '#4a4454', 1); }
    var ar = o.arm || [[-2.4, 6], [2.4, 6]]; for (i = 0; i < 2; i++) Ln(c, [[(i ? 1.7 : -1.7) * u, -14.4 * u], [(i ? 1.7 : -1.7) * u + ar[i][0] * u, (-14.4 + ar[i][1]) * u]], 1.9 * u, wc.shade(o.c, i ? -0.1 : -0.3), 1);
    pl([[-2.3, -15.6], [2.3, -15.6], [2.8, -8.4], [-2.8, -8.4]], o.c);
    D(c, 0, -17.9 * u, 2.5 * u, 2.5 * u, '#eccaa6'); c.beginPath(); c.arc(0, -17.9 * u, 2.5 * u, 0, 7); c.stroke();
    var hc = o.hc || '#3a3340'; if (o.hat === 'top') pl([[-3.4, -19.2], [-2, -19.6], [-2, -23.4], [2, -23.4], [2, -19.6], [3.4, -19.2]], hc); else if (o.hat === 'bonnet') pl([[-2.9, -17], [-2.6, -20.6], [0.4, -21.4], [3.6, -19.6], [1.4, -18.6]], hc); else if (o.hat === 'straw') pl([[-4.2, -18.8], [-1.6, -20], [0, -21.6], [1.6, -20], [4.2, -18.8]], hc); else if (o.hat === 'cap') pl([[-2.6, -18.4], [-2.4, -20.6], [1.6, -20.8], [3.8, -18.6]], hc); else pl([[-2.6, -17.6], [-2.4, -20.2], [0, -20.8], [2.4, -20.2], [2.6, -18.4], [0, -19.2]], hc);
    c.restore();
  }
  // ---- 部品の台帳 ----
  var DEF = {}, ART = {}, Q = [], seen = {}, RVART = {}, MODE = 0;
  function def(id, w, h, ax, ay, draw, sc) { DEF[id] = { w: w, h: h, ax: ax, ay: ay, draw: draw, sc: sc || 2 }; }
  function art(id) {
    if (ART[id]) return ART[id]; var d = DEF[id], c = wc.canvas(d.w * d.sc, d.h * d.sc), x = c.getContext('2d'), k = 7, i; for (i = 0; i < id.length; i++) k = (k * 31 + id.charCodeAt(i)) % 99991;
    x.scale(d.sc, d.sc); x.translate(d.ax, d.ay); x.lineJoin = x.lineCap = 'round'; RG = wc.rng(k); d.draw(x, RG); return (ART[id] = { c: c, w: d.w, h: d.h, ax: d.ax, ay: d.ay, sc: d.sc });
  }
  // 絵の具の絵から、線だけを取り出す（鉛筆の下絵・煤の引っかき）
  function edges(a, col) {
    var w = a.c.width, h = a.c.height, t = wc.canvas(w, h), x = t.getContext('2d', { willReadFrequently: true }), rgb = wc.hex(col), i, n = w * h; x.drawImage(a.c, 0, 0);
    var im = x.getImageData(0, 0, w, h), d = im.data, v = new Float32Array(n), s = a.sc >= 2 ? 2 : 1; for (i = 0; i < n; i++) { var al = d[i * 4 + 3] / 255; v[i] = al * (1.1 - (d[i * 4] * 0.35 + d[i * 4 + 1] * 0.5 + d[i * 4 + 2] * 0.15) / 255 * 0.75); }
    for (i = 0; i < n; i++) { var px = i % w, g = 0; if (px >= s && px < w - s && i >= s * w && i < n - s * w) { var gx = v[i + s] - v[i - s], gy = v[i + s * w] - v[i - s * w]; g = Math.sqrt(gx * gx + gy * gy); } g = cl((g - 0.09) / 0.3, 0, 1); d[i * 4] = rgb[0]; d[i * 4 + 1] = rgb[1]; d[i * 4 + 2] = rgb[2]; d[i * 4 + 3] = 255 * g * (0.55 + 0.45 * ((i * 7919 >> 5) % 17) / 16); }
    x.putImageData(im, 0, 0); var o = wc.canvas(w, h); o.getContext('2d').drawImage(t, 0, 0); return o;
  }
  function sootArt(a) { var o = wc.canvas(a.c.width, a.c.height), x = o.getContext('2d'); x.drawImage(a.c, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = 'rgba(44,38,38,0.94)'; x.fillRect(0, 0, o.width, o.height); x.globalCompositeOperation = 'source-over'; x.drawImage(edges(a, CRM), 0, 0); return o; }
  function pic(id) { var a = art(id); return MODE === 1 ? a.p || (a.p = edges(a, PEN)) : MODE === 2 ? a.s || (a.s = sootArt(a)) : a.c; }
  function put(ctx, id, x, y, o) {
    var a = art(id), s = o && o.s != null ? o.s : 1, R = Math.max(a.w, a.h) * Math.abs(s); if (MODE === 1 ? x + R < NX : (x - R > NX + 4 || x + R < -10)) return;
    if (o) { if (o.a != null && o.a <= 0.004) return; ctx.save(); if (o.a != null) ctx.globalAlpha *= o.a; ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); if (o.sk) ctx.transform(1, 0, o.sk, 1, 0, 0); ctx.scale(s * (o.fl ? -1 : 1) * (o.sx == null ? 1 : o.sx), s * (o.sy == null ? 1 : o.sy)); ctx.drawImage(pic(id), -a.ax, -a.ay, a.w, a.h); ctx.restore(); }
    else ctx.drawImage(pic(id), x - a.ax, y - a.ay, a.w, a.h);
  }
  // 横に継ぎ目なくつながる帯（幅 a.w）
  function strip(ctx, id, off, y, al) { var a = art(id), x = -mod(off, a.w), i; for (i = 0; i < 3; i++, x += a.w) { if (x > C.W || x + a.w < 0 || MODE !== 1 && x > NX || MODE === 1 && x + a.w < NX) continue; if (al != null) { if (al < 0.01) continue; ctx.save(); ctx.globalAlpha *= al; } ctx.drawImage(pic(id), x, y - a.ay, a.w, a.h); if (al != null) ctx.restore(); } }
  // 下ごしらえ: 1 コマに少しずつ描いておく
  function prep(key, ids, sim, pens) {
    if (!seen[key]) { seen[key] = 1; ids.forEach(function (id) { Q.push(function () { art(id); }); }); (pens || []).forEach(function (id) { Q.push(function () { var m = MODE; MODE = 1; pic(id); MODE = m; }); }); (sim && sim.stage.traces || []).forEach(function (t) { (RVART[t.id] || []).forEach(function (id) { Q.push(function () { art(id); }); }); }); }
    var t0 = performance.now(); while (Q.length && performance.now() - t0 < 2.5) Q.shift()();
  }
  K.sceneryB = { DEF: DEF, art: art };
  // 地面より上だけ
  function clipAir(ctx, sim) { var cam = sim.penX(), x, v, last = null; ctx.beginPath(); ctx.moveTo(-60, -60); for (x = -60; x <= NX + 10; x += 10) { v = sim.trailAt(cam + x - NX); if (v == null || sim.isHole(cam + x - NX)) v = last; else last = v; ctx.lineTo(x, v == null ? C.H + 60 : v + 1); } ctx.lineTo(NX + 10, -60); ctx.closePath(); ctx.clip(); }
  // 左は絵の具、右は鉛筆。fn(ctx, pen)
  function world(ctx, S, sim, air, fn) {
    ctx.save(); S.clipPast(ctx); if (air) clipAir(ctx, sim); MODE = 0; ctx.lineCap = ctx.lineJoin = 'round'; fn(ctx, false); ctx.restore();
    ctx.save(); S.clipFuture(ctx); ctx.globalAlpha = 0.62; ctx.strokeStyle = PEN; ctx.lineWidth = 1.2; ctx.lineCap = ctx.lineJoin = 'round'; MODE = 1; fn(ctx, true); MODE = 0; ctx.restore();
  }
  // 線のつくる形を、塗りか鉛筆で仕上げる
  function fin(c, pen, f, s, lw) { if (pen) { c.strokeStyle = PEN; c.lineWidth = 1.1; c.stroke(); return; } if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = lw || 1.2; c.stroke(); } }
  // 羽ばたく鳥（横向き、右へ飛ぶ）。f は -1〜1 の羽の上げ下げ
  function fly(c, pen, x, y, s, f, o) {
    if (pen ? x + 30 * s < NX : x - 30 * s > NX || x < -40) return; o = o || {}; c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(s * (o.fl ? -1 : 1), s);
    c.beginPath(); c.moveTo(-2, 0); c.quadraticCurveTo(-7, -9 * f - 3, -15, -13 * f + 1); c.quadraticCurveTo(-8, -5 * f + 1, 3, 2); c.closePath(); fin(c, pen, o.c2 || '#8b8f9c', o.e || 'rgba(40,40,60,0.6)', 0.8);
    c.beginPath(); c.moveTo(12, -1); c.quadraticCurveTo(6, -4, -2, -2.4); if (o.fork) { c.lineTo(-15, -4.4); c.lineTo(-9, -0.2); c.lineTo(-15, 1.6); } else c.lineTo(-11, 0); c.quadraticCurveTo(0, 4.4, 8, 2); c.closePath(); fin(c, pen, o.c || '#f4f1e8', o.e || 'rgba(40,40,60,0.7)', 0.9);
    if (o.neck) { c.beginPath(); c.moveTo(8, -0.6); c.quadraticCurveTo(14, -2, 22, -2.6); c.lineTo(22, -0.8); c.quadraticCurveTo(14, 1, 8, 2); fin(c, pen, o.nc || o.c, o.e, 0.7); }
    c.beginPath(); c.moveTo(5, -1); c.quadraticCurveTo(0, -10 * f - 3, -7, -17 * f); c.quadraticCurveTo(-4, -6 * f + 2, -2, 1); c.closePath(); fin(c, pen, o.cw || o.c || '#f4f1e8', o.e || 'rgba(40,40,60,0.7)', 0.9);
    if (!pen && o.cap) { c.fillStyle = o.cap; c.beginPath(); c.ellipse(10.4, -1.6, 2.8, 1.5, -0.15, 0, 7); c.fill(); } if (!pen && o.bill) { c.fillStyle = o.bill; c.beginPath(); var bx = o.neck ? 22 : 12; c.moveTo(bx, -2.2); c.lineTo(bx + 5.5, -0.6); c.lineTo(bx, 0.2); c.fill(); }
    c.restore();
  }
  // よみがえる絵の、出かたと、画面での置き場所（k は世界の流れにどれだけ乗るか）
  function env(R, a, b) { return sm(R.t / (a || 1.1)) * (1 - sm((R.t - R.dur + (b || 1.2)) / (b || 1.2))); }
  function anc(R, k, dx) { return NX - Math.max(0, NX - R.x1) * k + dx; }
  // 大きな絵を置いたあと、その上に道の線を引き直す
  function reline(ctx, R, xa, xb, al) { var th = K.THEMES[K.Scene.themeId], x, on = false, cam = R.sim.penX(); ctx.save(); ctx.globalAlpha = al == null ? 1 : al; ctx.strokeStyle = th.lineCol || th.pal.ink; ctx.lineWidth = (th.lineW || 6.2) * 0.8; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); for (x = Math.max(60, xa); x <= Math.min(NX - 4, xb); x += 4) { var v = R.trail(cam + x - NX); if (v == null || R.sim.isHole(cam + x - NX)) { on = false; continue; } if (on) ctx.lineTo(x, v); else { ctx.moveTo(x, v); on = true; } } ctx.stroke(); ctx.restore(); }
  function friend(R) { return R.dur === 5; }
  // 水彩のにじみの下地（淡い紙、夜、水たまりなど）
  function pool(id, w, h, col, o) {
    o = o || {}; def(id, w, h, w / 2, h / 2, function (c, r) {
      var i, n = o.n || 16, k = o.k == null ? 0.3 : o.k; for (i = 0; i < n; i++) { var a = i / n * TAU; wc.blob(c, COS(a) * w * k, SIN(a) * h * k, w * 0.15, h * 0.15, { c: i % 3 ? col : o.c2 || col, a: o.a || 0.7, n: 7, r: r, v: 0.42, d: 2 }); }
      wc.blob(c, 0, 0, w * 0.36, h * 0.36, { c: col, a: 0.92, n: 8, r: r, v: 0.26, d: 2, base: 0.7 }); if (o.draw) { c.save(); c.globalCompositeOperation = 'source-atop'; o.draw(c, r); c.restore(); } if (o.over) o.over(c, r);
    }, o.sc || 1.5);
  }

  // ======== みんなで使う部品 ========
  def('puff', 170, 120, 85, 60, function (c, r) { var i; for (i = 0; i < 7; i++) wc.blob(c, (r() - 0.5) * 70, (r() - 0.5) * 40, 26 + r() * 22, 18 + r() * 16, { c: '#ffffff', a: 0.4, n: 6, r: r, v: 0.36 }); });
  def('smoke', 60, 60, 30, 30, function (c, r) { var i; for (i = 0; i < 5; i++) wc.blob(c, (r() - 0.5) * 20, (r() - 0.5) * 18, 11 + r() * 8, 9 + r() * 7, { c: ['#e9e4dc', '#cfc9c6', '#b7b1b4'][i % 3], a: 0.5, n: 6, r: r, v: 0.34, edge: 0.12 }); });
  // 機関車（右向き。レールの高さが 0）
  def('loco', 120, 58, 66, 50, function (c) {
    H(c, [[-58, -8], [-57, -26], [-36, -26], [-34, -8]], '#5a5566'); D(c, -47, -27, 9, 3, '#2d2a33');
    H(c, [[-12, -25], [30, -25], [34, -21], [34, -12], [30, -9], [-12, -9]], '#56627a', { c2: '#3b4458' }); Ln(c, [[-10, -22], [28, -22]], 2, '#aab6c8', 0.6);
    H(c, [[25, -26], [36, -25], [39, -17], [36, -8], [25, -8]], '#33384a'); H(c, [[28, -26], [26, -38], [23, -43], [38, -43], [35, -38], [33, -26]], '#37323e');
    E(c, 9, -27, 5, 5.5, '#c79a4e'); E(c, -3, -26, 3.4, 4, '#8a6a3a'); [-1, 8, 17].forEach(function (x) { Ln(c, [[x, -25], [x, -9]], 1.2, '#252a3a', 0.6); });
    H(c, [[-31, -9], [-31, -36], [-12, -36], [-12, -9]], '#8c463a'); H(c, [[-35, -36], [-33, -41], [-9, -41], [-8, -36]], '#3f3a46'); c.fillStyle = '#ffe2a0'; c.fillRect(-27, -32, 10, 9); c.strokeStyle = wc.rgba(INK, 0.7); c.lineWidth = 1; c.strokeRect(-27, -32, 10, 9);
    H(c, [[-33, -10], [40, -10], [40, -7], [-33, -7]], '#7a4c34'); [[-21, 7], [-4, 7], [13, 7], [29, 4.6], [-51, 5], [-40, 5]].forEach(function (w) { E(c, w[0], -w[1] + 0.5, w[1], w[1], '#a65a44', { base: 0.9 }); D(c, w[0], -w[1] + 0.5, w[1] * 0.45, w[1] * 0.45, '#4a2d2a', 0.8); });
    Ln(c, [[-21, -7], [13, -7]], 2, '#d8d4cc'); H(c, [[39, -8], [49, 0], [37, 0]], '#7a4c34'); D(c, 39, -24, 2.8, 2.8, '#ffe9b0'); Ln(c, [[-66, -1], [50, -1]], 1, INK, 0.25);
  });
  def('coach', 66, 42, 33, 36, function (c) { H(c, [[-29, -6], [-29, -27], [29, -27], [29, -6]], '#9a5544'); H(c, [[-31, -27], [-27, -32], [27, -32], [31, -27]], '#55505e'); Ln(c, [[-28, -12], [28, -12]], 1.4, '#e8cf9a', 0.8); for (var i = 0; i < 5; i++) { c.fillStyle = '#ffe2a0'; c.fillRect(-25 + i * 10.4, -23.5, 7.4, 8); c.strokeStyle = wc.rgba(INK, 0.6); c.lineWidth = 0.9; c.strokeRect(-25 + i * 10.4, -23.5, 7.4, 8); } [-20, -10, 10, 20].forEach(function (x) { E(c, x, -4, 4, 4, '#4a3f46', { base: 0.9 }); }); });

  // ======== 七夜 一本の綱（1859年 ナイアガラ）========
  def('bridge', 460, 130, 230, 92, function (c) {
    [-1, 1].forEach(function (k) { W(c, [[k * 230, -8], [k * 196, -5], [k * 188, 6], [k * 178, 22], [k * 186, 38], [k * 230, 40]], '#8f9a86', { hard: true, v: 0.14, edge: 0.3 }); });
    [-112, 112].forEach(function (x) { H(c, [[x - 11, 34], [x - 8, -64], [x + 8, -64], [x + 11, 34]], '#b3a58f'); H(c, [[x - 13, -64], [x - 10, -72], [x + 10, -72], [x + 13, -64]], '#a08f78'); c.fillStyle = 'rgba(70,74,84,0.5)'; c.beginPath(); c.moveTo(x - 4, -14); c.lineTo(x - 4, -28); c.quadraticCurveTo(x, -35, x + 4, -28); c.lineTo(x + 4, -14); c.fill(); });
    var k, x; for (k = 0; k < 2; k++) { var m = [], l = [], r = []; for (x = -112; x <= 112; x += 8) m.push([x, -66 + k * 4 + 54 * (1 - Math.pow(x / 112, 2))]); for (x = 0; x <= 10; x++) { l.push([-112 - x * 11.4, -66 + k * 4 + 60 * Math.pow(x / 10, 0.8)]); r.push([112 + x * 11.4, -66 + k * 4 + 60 * Math.pow(x / 10, 0.8)]); } Ln(c, m, 1.6, '#5d5a66', 0.85); Ln(c, l, 1.6, '#5d5a66', 0.85); Ln(c, r, 1.6, '#5d5a66', 0.85); }
    for (x = -104; x <= 104; x += 8) Ln(c, [[x, -64 + 54 * (1 - Math.pow(x / 112, 2))], [x, 0]], 0.7, '#5d5a66', 0.6);
    H(c, [[-228, -3], [228, -3], [228, 2], [-228, 2]], '#8a7760'); H(c, [[-228, 13], [228, 13], [228, 17], [-228, 17]], '#8a7760'); for (x = -224; x < 224; x += 14) { Ln(c, [[x, 2], [x + 14, 13]], 0.8, '#6a5c4c', 0.7); Ln(c, [[x + 14, 2], [x, 13]], 0.8, '#6a5c4c', 0.7); }
  }, 1.5);
  def('steamer', 124, 92, 60, 70, function (c, r) {
    W(c, [[-50, -12], [-46, 2], [-10, 5], [38, 4], [54, -16], [20, -10]], '#f2e8d4', { v: 0.03 }); H(c, [[-47, -1], [42, 0], [38, 5], [-44, 5]], '#b5533f', { edge: 0.3 });
    H(c, [[-36, -11], [-36, -26], [26, -26], [26, -12]], '#f8f0de'); H(c, [[-40, -26], [-39, -29], [30, -29], [30, -26]], '#7d9a8e'); H(c, [[-18, -29], [-18, -39], [14, -39], [14, -29]], '#f2e6cc'); H(c, [[-21, -39], [-20, -42], [17, -42], [17, -39]], '#7d9a8e');
    for (var i = 0; i < 6; i++) { c.fillStyle = '#6a7c86'; c.fillRect(-32 + i * 10, -22, 5, 6); } H(c, [[-5, -42], [-6, -62], [5, -62], [4, -42]], '#3f3b48'); Ln(c, [[-5.5, -56], [4.6, -56]], 3, '#d9a24c');
    W(c, [[-20, -2], [-18, -14], [-6, -20], [6, -14], [8, -2]], '#d8b47a', { v: 0.03 }); for (i = 0; i < 5; i++) Ln(c, [[-6, -2], [-6 + COS(-0.3 - i * 0.65) * 13, -2 + SIN(-0.3 - i * 0.65) * 13]], 1, '#7a5a34', 0.7);
    Ln(c, [[46, -16], [48, -40]], 1.2, '#4a3a34'); W(c, [[48, -40], [58, -38], [66, -34], [48, -30]], '#3f78b0', { v: 0.03 }); [[-28, -32], [20, -32], [26, -14]].forEach(function (p, k) { fig(c, p[0], p[1] + 3, 13, { c: ['#8a4a5a', '#4a6a8a', '#6a7a4a'][k], hat: k ? 'top' : 'bonnet', hc: '#4a4048' }); });
  });
  def('barrel', 48, 58, 24, 29, function (c) { W(c, [[-13, -21], [13, -21], [17.5, 0], [13, 21], [-13, 21], [-17.5, 0]], '#b9844c', { v: 0.02, c2: '#9a6836' }); [-8, 0, 8].forEach(function (x) { Ln(c, [[x * 0.85, -20], [x * 1.15, 0], [x * 0.85, 20]], 1, '#6a4423', 0.6); }); [-13, 0, 13].forEach(function (y) { var w = 17.5 - Math.abs(y) * 0.24; Ln(c, [[-w, y - 1.4], [0, y], [w, y - 1.4]], 3, '#4b4650', 0.9); }); D(c, 0, -20.5, 12.6, 3.4, '#8a5c30'); });
  def('splash', 130, 90, 65, 78, function (c, r) { for (var i = 0; i < 22; i++) { var a = -Math.PI * (0.12 + 0.76 * i / 21), k = 34 + r() * 36; wc.brush(c, [[COS(a) * 8, SIN(a) * 4], [COS(a) * k * 0.6, SIN(a) * k * 0.8], [COS(a) * k + (r() - 0.5) * 6, SIN(a) * k * 0.82]], { w0: 8, w1: 1, c: i % 3 ? '#ffffff' : '#cfe6ea', a: 0.9, r: r }); wc.dots(c, COS(a) * k * 1.05, SIN(a) * k * 0.9, 6, 6, 3, 0.8, 2, '#ffffff', 0.95, r); } });
  var CROWD = [{ c: '#7a5560', hat: 'bonnet', hc: '#e8d9b0', skirt: '#9a7a86' }, { c: '#4c5f82', hat: 'top', hc: '#383442', l: '#5a5560' }, { c: '#8a8455', hat: 'straw', hc: '#e2cb8e', l: '#6a5d4c' }, { c: '#a3615a', hat: 'bonnet', hc: '#fff2d8', skirt: '#7c5f72' }, { c: '#5c6f5a', hat: 'cap', hc: '#4a4650', l: '#4a4454' }, { c: '#6b5a7c', hat: 'top', hc: '#3a3440', l: '#4f4a58' }];
  CROWD.forEach(function (o, i) {
    [0, 1].forEach(function (f) { def('cr' + i + f, 40, 46, 20, 42, function (c) { fig(c, 0, 0, 26, Object.assign({ arm: i % 3 === 1 ? [[-2.2, 6], [3.4, f ? -7 : -4.6]] : [[f ? -4 : -3, f ? -6.5 : -4], [f ? 2.4 : 3.8, f ? -7.4 : -5]] }, o)); if (i % 2 === 0) { var x = f ? 5 : 7, y = f ? -29 : -26; Ln(c, [[x, y], [x + 1.6, y - 8]], 1, '#5a4636'); W(c, [[x + 1.6, y - 8], [x + 9, y - 6], [x + 1.8, y - 3]], ['#c25a44', '#4a78a8', '#e8c878'][i / 2 % 3], { v: 0.02, edge: 0.4 }); } else if (i === 3) { W(c, [[-12, -30], [-8, -37], [0, -39], [8, -36], [10, -30]], '#e7b7a8', { v: 0.03 }); Ln(c, [[-1, -38], [-4, -20]], 1, '#5a4636'); } }); });
  });
  def('rainbow', 620, 320, 310, 306, function (c, r) {
    var cs = ['#d8705e', '#e3a35a', '#ecd67a', '#8fbf86', '#6fb0c4', '#6f86c2', '#9a7ab8'], i, k; c.lineCap = 'butt'; for (i = 0; i < 7; i++) for (k = 0; k < 4; k++) { c.strokeStyle = wc.rgba(cs[i], 0.2); c.lineWidth = 8 + r() * 5; c.beginPath(); c.arc((r() - 0.5) * 2, (r() - 0.5) * 2, 288 - i * 9.4, Math.PI, TAU); c.stroke(); }
    c.globalCompositeOperation = 'destination-out'; var g = c.createLinearGradient(0, -90, 0, 6); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = g; c.fillRect(-310, -90, 620, 110); for (i = 0; i < 34; i++) { var a = Math.PI + r() * Math.PI; c.globalAlpha = 0.25; D(c, COS(a) * (225 + r() * 64), SIN(a) * (225 + r() * 64), 14 + r() * 16, 6 + r() * 5, '#000000', 0.5, a + 1.57); }
  }, 1.5);
  def('bunt', 340, 60, 4, 8, function (c) { var p = [], x; for (x = 0; x <= 330; x += 10) p.push([x, 4 + 22 * SIN(x / 330 * Math.PI)]); Ln(c, p, 2, '#7a5f48'); for (x = 1; x < 12; x++) { var q = at(p, x / 12); W(c, [[q[0] - 9, q[1]], [q[0] + 9, q[1]], [q[0] + 1, q[1] + 20]], ['#b98b6a', '#6f8fa6', '#e6d6b0', '#8f9a72'][x % 4], { hard: true, v: 0.03, edge: 0.5 }); } });
  var CLIFF = [[-118, 330], [-80, 280], [10, 268], [78, 292], [112, 350]];
  function cliffY(dx) { for (var i = 1; i < CLIFF.length; i++) if (dx <= CLIFF[i][0]) return lerp(CLIFF[i - 1][1], CLIFF[i][1], (dx - CLIFF[i - 1][0]) / (CLIFF[i][0] - CLIFF[i - 1][0])); return 350; }
  SC.rope = {
    back: function (ctx, sim, clock, SX, S) {
      prep('rope', ['bridge', 'loco', 'coach', 'steamer', 'barrel', 'splash', 'rainbow', 'puff', 'bunt', 'smoke'].concat(CROWD.map(function (o, i) { return 'cr' + i + '0'; }), CROWD.map(function (o, i) { return 'cr' + i + '1'; })), sim, ['bridge', 'loco', 'coach', 'steamer', 'barrel']);
      var cam = sim.penX(), t = sim.stageT(), i, cl0 = [60, 700, 1120].map(function (a) { return mod(a - cam * 0.22 + 260, 1280) - 260; });
      function free(x) { for (var k = 0; k < 3; k++) if (x > cl0[k] - 126 && x < cl0[k] + 122) return false; return true; }
      // 滝の水
      ctx.save(); S.clipPast(ctx); for (var g = 0; g < 2; g++) { ctx.strokeStyle = g ? 'rgba(255,255,255,0.55)' : 'rgba(110,160,180,0.3)'; ctx.lineWidth = g ? 2.2 : 3; ctx.lineCap = 'round'; ctx.beginPath(); for (i = 0; i < 26; i++) { var h = hash(i, g, 5), x = mod(h * 1280 - cam * 0.08, 1280) - 200, sp = 120 + 130 * hash(i, g, 8), y = 246 + mod(clock * sp + hash(i, g, 9) * 260, 200), ln = 26 + 34 * hash(i, g, 3); if (x > NX || x < 60 || !free(x)) continue; ctx.moveTo(x, y); ctx.lineTo(x + 1.5, y + ln); } ctx.stroke(); } ctx.restore();
      world(ctx, S, sim, false, function (c, pen) {
        // つり橋と汽車
        var bx = 980 - t * 21, by = 222; c.save(); c.globalAlpha *= pen ? 1 : 0.8; put(c, 'bridge', bx, by);
        [[5, 1], [26, -1]].forEach(function (q) { var f = (t - q[0]) * 30; if (f < -20 || f > 520) return; var dir = q[1], hx = bx + dir * (f - 250); c.save(); c.beginPath(); c.rect(bx - 229, by - 60, 458, 64); c.clip(); for (var k = 0; k < 5; k++) put(c, k ? 'coach' : 'loco', hx - dir * (k ? 24 + (k - 0.5) * 24.5 : 0), by - 2, { s: 0.4, fl: dir < 0 }); c.restore(); for (k = 0; k < 7; k++) { var a = mod(clock * 0.5 + k / 7, 1), sx = hx + dir * 12 - dir * a * 74; if (Math.abs(sx - bx) < 220) put(c, 'smoke', sx, by - 18 - a * 26, { s: 0.12 + a * 0.5, a: 0.8 * (1 - a) }); } });
        c.restore();
        // しぶきの虹
        var ra = 0.58 * st(t, 11, 16) * (1 - st(t, 34, 39)) * (0.9 + 0.1 * SIN(clock * 0.7)); if (!pen && ra > 0.01) put(c, 'rainbow', 372 - (t - 16) * 2.2, 452, { a: ra });
        // 樽が落ちる
        if (t > 23 && t < 40) {
          var bx2 = 652 - (t - 28.4) * 11, q = t - 28.4, yb, rot = 0, sc = 0.85; if (q < 0) { bx2 += -q * 34; yb = 238 + SIN(clock * 3) * 3; rot = SIN(clock * 2.2) * 0.3 + 1.2; } else if (q < 1.5) { yb = 238 + 96 * q * q; rot = 1.2 + q * 5.2; } else { yb = 462 + SIN(clock * 2.6) * 4 - 9 * Math.exp(-(q - 1.5) * 2) * SIN((q - 1.5) * 9); rot = SIN(clock * 1.9) * 0.14; sc = 1; if (q < 2.1) yb += 46 * (1 - st(q, 1.6, 2.1)); }
          if (q > 2.7 && q < 8) { var pk = st(q, 2.7, 3.1) * (1 - st(q, 7.2, 7.8)); c.save(); c.beginPath(); c.rect(bx2 - 40, yb - 80, 80, 80 - 20); c.clip(); put(c, 'cr' + 1 + (Math.floor(clock * 5) % 2), bx2, yb + 18 - 12 * pk - 4, { s: 1 }); c.restore(); }
          if (q < 1.5 || q > 1.6) put(c, 'barrel', bx2, yb, { s: sc, rot: rot }); if (!pen && q > 1.45 && q < 2.8) put(c, 'splash', bx2, 466, { s: 0.6 + 0.6 * st(q, 1.45, 1.8), a: 1 - st(q, 1.9, 2.8), sy: 1.2 - 0.4 * st(q, 1.9, 2.8) }); if (!pen && q > 1.6) put(c, 'puff', bx2, 480, { s: 0.5, sx: 1.4, a: 0.8 });
        }
        // 両岸の見物人
        var ch = st(t, 30, 31) * (1 - st(t, 34, 35)) + st(t, sim.stage.goal - 4, sim.stage.goal - 2.6), jump = 0; cl0.forEach(function (cx, k) { for (i = 0; i < 9; i++) { var dx = -84 + i * 20 + hash(i, k, 3) * 8, w = Math.floor(hash(i, k, 7) * 6), ph = hash(i, k, 9) * 6, fr = SIN(clock * (4 + hash(i, k, 2) * 3) + ph) > 0.1 ? 1 : 0; jump = Math.max(0, SIN(clock * 7 + ph)) * 5 * ch; put(c, 'cr' + w + fr, cx + dx, cliffY(dx) + 6 - jump, { s: 0.92, fl: hash(i, k, 4) > 0.5 }); if (!pen && ch > 0.5 && t > 34 && w % 2) { var hy = mod(clock * 0.8 + ph, 1.6); if (hy < 1.2) { c.fillStyle = '#3a3440'; c.save(); c.translate(cx + dx + hy * 5, cliffY(dx) - 26 - 90 * hy * (1.2 - hy)); c.rotate(hy * 6); c.fillRect(-3, -4, 6, 5); c.fillRect(-5, 1, 10, 1.6); c.restore(); } } } });
        // 外輪船
        var sx0 = 1010 - (t - 8) * 33, sy0 = 464 + SIN(clock * 1.3) * 3; if (sx0 > -90 && sx0 < 1040) { for (i = 0; i < 6; i++) { var a = mod(clock * 0.4 + i / 6, 1); put(c, 'smoke', sx0 - 2 - a * 60, sy0 - 64 - a * 46, { s: 0.25 + a * 0.9, a: 0.75 * (1 - a) }); } put(c, 'steamer', sx0, sy0, { rot: SIN(clock * 1.1) * 0.04 }); if (!pen) for (i = 0; i < 3; i++) put(c, 'puff', sx0 - 44 + i * 44, sy0 + 16 + SIN(clock + i) * 2, { s: 0.42, sx: 1.3, a: 0.75 }); }
        // かもめ
        for (i = 0; i < 8; i++) { var gx2 = mod(i * 151 + clock * (20 + i * 2.5) - cam * 0.12, 1120) - 60, gy = 108 + (i % 4) * 27 + SIN(clock * 0.9 + i * 1.7) * 12; fly(c, pen, gx2, gy, 0.5 + 0.16 * (i % 3), SIN(clock * 5 + i * 2) * (0.35 + 0.65 * Math.max(0, SIN(clock * 0.6 + i))), { c: '#f7f4ea', c2: '#b9c2c8', cw: '#dfe4e4' }); }
        // 霧
        if (!pen) for (i = 0; i < 5; i++) { var m = mod(clock * 0.11 + i / 5, 1); put(c, 'puff', mod(i * 210 - cam * 0.2, 900) - 60, 500 - m * 90, { s: 0.9 + m * 0.8, a: 0.4 * SIN(m * 3.14) }); }
      });
      // 玉のような光のつぶ
      if (ra0(t) > 0) for (i = 0; i < 4; i++) { var gx3 = mod(i * 190 + clock * 9, 600) + 60; S.glow(gx3, 430 + SIN(clock + i) * 12, 40, '#fff6d8', 0.08); }
    },
    front: function (ctx, sim, clock, SX, S) {
      var cam = sim.penX(), i; world(ctx, S, sim, false, function (c, pen) {
        for (i = 0; i < 2; i++) { var x = 1500 - mod(cam * 1.3 + i * 1100, 2200); put(c, 'bunt', x, 8 + SIN(clock * 1.4 + i) * 3, { sk: SIN(clock * 1.7 + i) * 0.08, a: 0.85 }); }
        // 目の前を横切るかもめ
        var gx = 1300 - mod(cam * 1.45 + 500, 2100); fly(c, pen, gx, 44 + SIN(clock * 1.1) * 8, 1.7, SIN(clock * 6), { fl: true, c: '#fbf8ee', c2: '#b9c2c8', cw: '#d9dfe0', bill: '#d9a24c' });
        if (!pen) for (i = 0; i < 4; i++) put(c, 'puff', mod(i * 260 - cam * 1.2, 1120) - 100, 538 + SIN(clock * 0.8 + i) * 4, { s: 1, sx: 1.5, a: 0.55 });
      });
    },
    mood: function (sim) { var t = sim.stageT(); return [[0.98, 0.78, 0.56], 0.42 * st(t, 26, 36)]; }
  };
  function ra0(t) { return st(t, 11, 16) * (1 - st(t, 34, 39)); }

  // ---- 綱のたるみ: 洗濯物と、つばめ ----
  RVART.catenary = ['wsh0', 'wsh1', 'wsh2', 'wsh3', 'wsh4', 'wsh5', 'swal'];
  var WCOL = ['#f4efe2', '#c98a6a', '#7fa3bd', '#e7d9a8', '#f2dfe0', '#8aa58c'];
  [[[-18, 0], [18, 0], [26, 14], [17, 18], [15, 12], [15, 42], [-15, 42], [-15, 12], [-17, 18], [-26, 14]], [[-12, 0], [12, 0], [13, 20], [14, 46], [3, 46], [0, 20], [-3, 46], [-14, 46], [-13, 20]], [[-28, 0], [28, 0], [29, 24], [27, 46], [0, 49], [-27, 46], [-29, 24]], [[-11, 0], [11, 0], [10, 14], [20, 48], [0, 52], [-20, 48], [-10, 14]], [[-16, 0], [16, 0], [17, 14], [15, 32], [-15, 32], [-17, 14]], [[-9, 0], [0, 0], [-1, 22], [8, 30], [2, 35], [-10, 30], [-9, 12]]].forEach(function (p, i) {
    def('wsh' + i, 72, 66, 36, 8, function (c, r) { W(c, p, WCOL[i], { hard: true, v: 0.05, n: 8, c2: wc.shade(WCOL[i], -0.16) }); for (var k = 0; k < 4; k++) L(c, [[-10 + k * 7, 6 + r() * 5], [-11 + k * 7 + r() * 3, 18 + r() * 8], [-9 + k * 7, 30]], 1.2, wc.shade(WCOL[i], -0.45), 0.35); if (i === 2) for (k = 0; k < 3; k++) Ln(c, [[-26, 14 + k * 11], [26, 14 + k * 11]], 3, '#e9eef0', 0.75); if (i === 3) wc.dots(c, 0, 34, 14, 12, 14, 1.2, 1.8, '#b5653f', 0.8, r); if (i === 0) { Ln(c, [[0, 2], [0, 40]], 1, INK, 0.4); } [-0.7, 0.7].forEach(function (s) { c.fillStyle = '#b98a52'; c.fillRect(s * Math.min(22, Math.abs(p[1][0])) - 1.5, -5, 3, 9); c.strokeStyle = wc.rgba(INK, 0.6); c.lineWidth = 0.8; c.strokeRect(s * Math.min(22, Math.abs(p[1][0])) - 1.5, -5, 3, 9); }); });
  });
  def('swal', 34, 32, 15, 22, function (c) { W(c, [[-9, 9], [-5, -2], [0, -8], [6, -9], [9, -5], [6, 1], [2, 4], [-4, 3]], '#2f3f66', { v: 0.02 }); Ln(c, [[-5, 3], [-13, 10]], 2, '#2f3f66'); Ln(c, [[-4, 4], [-9, 12]], 2, '#2f3f66'); W(c, [[0, 1], [6, -2], [5, 3], [1, 5]], '#f6efe0', { v: 0.02, edge: 0.3 }); D(c, 7, -3.6, 2.2, 2.2, '#b5543c'); D(c, 6.4, -6.6, 0.9, 0.9, '#ffffff'); Ln(c, [[9, -6], [12, -5]], 1.2, INK); Ln(c, [[2, 4], [2, 8]], 0.9, INK); });
  var SWF = { c: '#2f3f66', c2: '#3a4a74', cw: '#33446e', e: 'rgba(20,24,48,0.8)', fork: true };
  DUR.catenary = 6.8;
  RV.catenary = function (ctx, R, clock, S) {
    var e = env(R, 0.5), p = R.pts, n = 9, i, tx = R.SX(R.sim.T.X); if (e < 0.01) return; ctx.globalAlpha = e;
    for (i = 0; i < n; i++) {
      var u = 0.95 - i * 0.108, q = at(p, u), k = R.t - 0.1 - i * 0.12; if (k <= 0 || q[0] > NX - 24) continue; var g = k < 0.5 ? 1 - Math.pow(2, -8 * k / 0.5) * COS(k * 14) : 1;
      var near = Math.exp(-Math.pow((q[0] - tx) / 50, 2)); put(ctx, 'wsh' + [0, 3, 2, 5, 1, 4, 0, 2, 3][i], q[0], q[1] + 3, { sy: g, sk: -0.16 - 0.2 * SIN(clock * 2.1 + i * 0.9) - near * 0.2, rot: SIN(clock * 1.6 + i) * 0.05 });
    }
    var m = R.grade > 1 ? 9 : 6; for (i = 0; i < m; i++) {
      var u2 = 0.9 - i * 0.095, b = at(p, u2), t0 = 0.5 + i * 0.13, f = cl((R.t - t0) / 0.9, 0, 1), off = cl((R.t - 4.6 - hash(i, 3, 3) * 1.6) / 1.6, 0, 1), sc = Math.max(off, cl((70 - Math.abs(b[0] - tx)) / 30, 0, 1) * 0); if (f <= 0) continue;
      if (b[0] > NX - 20) continue; if (sc > 0) { var qx = b[0] + sc * 190 + i * 10, qy = b[1] - 10 - sc * sc * 170; if (qx < NX - 20) fly(ctx, false, qx, qy, 0.95, SIN(clock * 17 + i * 2), SWF); }
      else if (f < 1) { var ee = 1 - Math.pow(1 - f, 2); fly(ctx, false, lerp(b[0] - 150 - i * 14, b[0], ee), lerp(90 + i * 10, b[1] - 8, ee) - SIN(f * 3.14) * 30, 0.95, SIN(clock * 17 + i * 2), SWF); }
      else put(ctx, 'swal', b[0], b[1] - 7 - (SIN(clock * 3 + i * 2) > 0.93 ? 3 : 0), { fl: hash(i, 2, 4) > 0.6 });
    }
  };
  // ---- 振り子: 天井の高い広間の床（大きな四角い窓と、鉄の梁）----
  RVART.swing = ['panth', 'bob', 'pfloor', 'cr10', 'cr30'];
  def('panth', 380, 400, 190, 30, function (c, r) {
    var i, k; W(c, [[-176, 350], [-176, -14], [0, -22], [176, -14], [176, 350], [0, 366]], '#efe3c8', { a: 0.8, edge: 0, v: 0.12, c2: '#d9c7a4', base: 0.6, n: 9 });
    [-128, -44, 44, 128].forEach(function (x) { H(c, [[x - 24, 300], [x - 24, 48], [x + 24, 48], [x + 24, 300]], '#d3e2e6', { a: 0.75, edge: 0.4, ec: '#7a6550', c2: '#bcd2d8' }); for (k = 1; k < 5; k++) Ln(c, [[x - 23, 48 + k * 50], [x + 23, 48 + k * 50]], 1.2, '#7a6550', 0.5); W(c, [[x - 20, 290], [x - 12, 62], [x - 3, 62], [x - 11, 290]], '#ffffff', { a: 0.28, base: 0.1, edge: 0, hard: true }); });
    H(c, [[-178, -29], [178, -29], [178, -16], [-178, -16]], '#a8916e', { edge: 0.4, ec: '#7a6550' }); H(c, [[-178, 16], [178, 16], [178, 24], [-178, 24]], '#b9a27e', { edge: 0.4, ec: '#7a6550' });
    for (i = 0; i < 11; i++) { var x0 = -176 + i * 32; Ln(c, [[x0, -16], [x0 + 16, 16], [x0 + 32, -16]], 1.6, '#8a7358', 0.7); }
    H(c, [[-8, -17], [8, -17], [4, -6], [-4, -6]], '#6a5a48', { edge: 0.5, ec: '#4a3a30' });
    W(c, [[-176, 334], [-90, 320], [0, 316], [90, 320], [176, 334], [160, 362], [0, 368], [-160, 362]], '#d7c5a2', { a: 0.75, edge: 0.15, v: 0.06 });
  }, 1.5);
  def('pfloor', 270, 80, 135, 40, function (c, r) { c.strokeStyle = wc.rgba('#8a6f4c', 0.9); c.lineWidth = 5; c.beginPath(); c.ellipse(0, 0, 122, 28, 0, 0, 7); c.stroke(); c.strokeStyle = wc.rgba('#f7ecd0', 0.8); c.lineWidth = 2; c.beginPath(); c.ellipse(0, -1, 122, 28, 0, 0, 7); c.stroke(); W(c, spl([[-112, 0], [-60, -22], [0, -25], [60, -22], [112, 0], [60, 22], [0, 25], [-60, 22]], 3, true), '#efe0b8', { a: 0.85, edge: 0.3, v: 0.02 }); for (var i = 0; i < 36; i++) { var a = i / 36 * TAU; Ln(c, [[COS(a) * 118, SIN(a) * 27], [COS(a) * 126, SIN(a) * 29]], 1, INK, 0.6); } });
  def('bob', 50, 60, 25, 24, function (c) { E(c, 0, 0, 18, 18, '#d8a648', { v: 0.015, c2: '#b67d2c' }); D(c, -6, -7, 5, 3.6, '#fff2c8', 0.85, -0.6); Ln(c, [[-17, 2], [0, 6], [17, 2]], 1.2, '#7a5220', 0.6); H(c, [[-3, 16], [3, 16], [0, 30]], '#8a6a3c', { v: 0 }); });
  DUR.swing = 6.8;
  RV.swing = function (ctx, R, clock, S) {
    var e = env(R, 1.2, 1.4), cx = anc(R, 0.13, -330), top = 36, LN = 300, i, w = TAU / 2.3, g = R.grade > 1; if (e < 0.01) return; ctx.globalAlpha = e * 0.9; put(ctx, 'panth', cx, 62, { s: 0.86 + 0.04 * e, sy: 1.1 }); ctx.globalAlpha = e; put(ctx, 'pfloor', cx, 396); reline(ctx, R, cx - 190, cx + 190, e);
    function pos(t) { var th = SIN(w * t) * 0.35 * Math.min(1, t / 0.8), ph = 0.2 + t * 0.24; return [SIN(th) * COS(ph), COS(th), SIN(th) * SIN(ph)]; }
    // 床に残る跡
    ctx.save(); ctx.strokeStyle = 'rgba(120,70,34,0.75)'; ctx.lineWidth = 1.4; ctx.beginPath(); for (var s = 0; s < R.t; s += 0.06) { var q = pos(s); if (s) ctx.lineTo(cx + q[0] * 300, 396 + q[2] * 72); else ctx.moveTo(cx, 396); } ctx.stroke(); ctx.restore();
    put(ctx, 'cr30', cx - 138, 404, { s: 1.35 }); put(ctx, 'cr10', cx + 140, 406, { s: 1.4, fl: true });
    // 倒れていく杭
    for (i = 0; i < 14; i++) { var a = 0.2 + i * 0.12, fell = R.t > i * 0.6 + 0.9, px = cx + COS(a) * 106 * (i % 2 ? 1 : -1), py = 396 + SIN(a) * 24 * (i % 2 ? 1 : -1); ctx.strokeStyle = '#6a4a30'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + (fell ? 8 : 0), py - (fell ? 1 : 9)); ctx.stroke(); }
    var b = pos(R.t), bx = cx + b[0] * LN, by = top + b[1] * LN + b[2] * 40; ctx.fillStyle = 'rgba(60,40,20,0.25)'; ctx.beginPath(); ctx.ellipse(cx + b[0] * LN, 398 + b[2] * 72, 17, 4, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(70,60,60,0.85)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(bx, by - 16); ctx.stroke(); put(ctx, 'bob', bx, by, { rot: -Math.atan2(bx - cx, LN) }); if (bx < 690) { S.glow(bx - 5, by - 7, 26, '#fff0c0', 0.5 * e); if (g) S.glow(cx, 70, 120, '#fff0c8', 0.16 * e); }
  };

  // ======== 八夜 星の輪 ========
  // 星座の熊。足が北極と反対を向く向きで、星の位置に合わせて描く
  function bearArt(c, r, cub) {
    var o = { a: 0.42, base: 0.16, edge: 0.75, ec: '#eef4ff', ew: 1.4, v: 0.06, c2: '#8fa9dc' }, i;
    if (!cub) W(c, [[-22, 2], [-46, -2], [-72, -3], [-106, 16], [-104, 28], [-74, 12], [-46, 12], [-24, 18]], '#bcd0f2', o);
    W(c, [[-24, 4], [-14, -20], [14, -33], [44, -36], [62, -34], [72, -42], [80, -50], [88, -46], [90, -36], [104, -28], [120, -16], [118, -8], [100, -4], [84, 6], [78, 22], [80, 46], [86, 66], [66, 70], [60, 44], [50, 34], [34, 36], [18, 34], [16, 50], [20, 70], [-2, 72], [-8, 48], [-22, 28]], '#bcd0f2', o);
    for (i = 0; i < 30; i++) { var x = -14 + r() * 92, y = -26 + r() * 52; Ln(c, [[x, y], [x - 6, y + 4 + r() * 4]], 1, '#f2f7ff', 0.32); } D(c, 98, -24, 1.8, 1.8, '#ffffff', 0.95); D(c, 118, -13, 2.4, 2, '#eef4ff', 0.9); Ln(c, [[108, -10], [114, -9]], 1, '#eef4ff', 0.8);
  }
  def('bear', 250, 150, 116, 64, function (c, r) { bearArt(c, r, false); });
  def('cub', 170, 140, 50, 60, function (c, r) { bearArt(c, r, true); });
  var UMA = [[38, -27], [47, 2], [5, 23], [-12, 4], [-44, 5], [-71, 4], [-104, 23]], UML = [[6, 5], [5, 4], [4, 3], [3, 2], [2, 1], [1, 0], [0, 3]];
  var CAS = [[173 * COS(0.04), 173 * SIN(0.04)], [188 * COS(0.175), 188 * SIN(0.175)], [164 * COS(0.25), 164 * SIN(0.25)], [167 * COS(0.375), 167 * SIN(0.375)], [147 * COS(0.5), 147 * SIN(0.5)]], CAL = [[0, 1], [1, 2], [2, 3], [3, 4]];
  var UMI = [[0, 0], [-2, -19], [-14, -43], [-38, -57], [-65, -60], [-65, -78], [-34, -72]], UIL = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]];
  def('obsB', 170, 118, 85, 110, function (c) {
    [-1, 1].forEach(function (k) { H(c, [[k * 44, 0], [k * 44, -30], [k * 72, -26], [k * 72, 0]], '#7a8cb2'); H(c, [[k * 40, -30], [k * 44, -35], [k * 76, -30], [k * 75, -25]], '#57688f'); c.fillStyle = '#ffdf9a'; c.fillRect(k * 58 - 5, -19, 10, 11); c.strokeStyle = wc.rgba(INK, 0.7); c.strokeRect(k * 58 - 5, -19, 10, 11); });
    H(c, [[-46, 0], [-43, -56], [43, -56], [46, 0]], '#a3b2d0'); H(c, [[0, 0], [2, -56], [43, -56], [46, 0]], '#6d7fa8', { a: 0.35, base: 0.1, edge: 0 }); H(c, [[-50, -55], [-48, -63], [48, -63], [50, -55]], '#7486ae'); for (var i = 0; i < 9; i++) Ln(c, [[-44 + i * 11, -63], [-44 + i * 11, -70]], 1.2, '#4a5a84', 0.8); Ln(c, [[-47, -70], [47, -70]], 1.4, '#4a5a84', 0.8);
    c.fillStyle = '#ffe2a0'; c.beginPath(); c.moveTo(-9, 0); c.lineTo(-9, -22); c.quadraticCurveTo(0, -32, 9, -22); c.lineTo(9, 0); c.fill(); c.strokeStyle = wc.rgba(INK, 0.8); c.lineWidth = 1.2; c.stroke(); [-28, 28].forEach(function (x) { D(c, x, -38, 4.5, 6, '#ffe2a0'); c.beginPath(); c.ellipse(x, -38, 4.5, 6, 0, 0, 7); c.stroke(); });
  });
  def('obsD', 110, 62, 55, 56, function (c) { W(c, [[-44, 2], [-43, -16], [-33, -34], [-16, -46], [0, -49], [16, -46], [33, -34], [43, -16], [44, 2]], '#b9c6dd', { hard: true, c2: '#8ea0c4', v: 0.02 }); [-26, -10, 10, 26].forEach(function (x) { L(c, [[x * 1.25, 0], [x * 1.1, -20], [x * 0.5, -42], [0, -48]], 1.1, '#4a5a84', 0.5); }); W(c, [[14, 0], [20, -44], [34, -33], [43, -16], [44, 2]], '#5c6f9c', { a: 0.4, base: 0.1, edge: 0 });
    // 閉じた観測窓の細い戸（天文台のしるし）
    c.save(); path(c, [[-44, 2], [-43, -16], [-33, -34], [-16, -46], [0, -49], [16, -46], [33, -34], [43, -16], [44, 2]], true); c.clip(); c.rotate(0.5); H(c, [[-8, -3], [-6, -52], [6, -52], [8, -3]], '#7486ae', { v: 0.02 }); Ln(c, [[0, -4], [0, -50]], 1, '#4a5a84', 0.6); c.restore(); });
  def('scope', 82, 34, 18, 17, function (c) { H(c, [[-14, -6], [44, -9], [44, 9], [-14, 6]], '#3c4a74'); H(c, [[42, -11], [52, -11], [52, 11], [42, 11]], '#8c6a3a'); Ln(c, [[10, -7.4], [10, 7.4]], 3, '#c79a4e'); Ln(c, [[-14, 0], [-17, 0]], 5, '#2a3350'); });
  def('pineb', 300, 110, 8, 10, function (c, r) {
    L(c, [[0, -6], [60, 10], [130, 14], [210, 24], [272, 22]], 9, '#2b2a3e', 0.95); [[60, 10, 100, 44], [130, 14, 178, 52], [190, 22, 226, 60]].forEach(function (b) { L(c, [[b[0], b[1]], [b[2], b[3]]], 5, '#2b2a3e', 0.95); });
    for (var i = 0; i < 64; i++) { var f = r(), k = Math.floor(r() * 4), x = k ? lerp([60, 130, 190][k - 1], [100, 178, 226][k - 1], f) : f * 280, y = k ? lerp([10, 14, 22][k - 1], [44, 52, 60][k - 1], f) : 2 + f * 20; for (var j = 0; j < 4; j++) { var a = 0.5 + r() * 2.2; wc.brush(c, [[x, y], [x + COS(a) * 9, y + SIN(a) * 9], [x + COS(a) * 20, y + SIN(a) * 19]], { w0: 2.2, w1: 0.6, c: ['#1d3f52', '#2a5060', '#163246'][j % 3], a: 0.9, r: r }); } }
    W(c, [[86, 6], [84, -2], [104, -6], [124, -2], [122, 6], [128, 24], [122, 44], [104, 50], [86, 44], [80, 24]], '#8a7a6e', { v: 0.04 }); W(c, [[92, 22], [104, 16], [116, 22], [114, 42], [104, 46], [94, 42]], '#d8c9ae', { edge: 0.2, v: 0.05 }); for (i = 0; i < 10; i++) Ln(c, [[96 + (i % 4) * 5, 24 + Math.floor(i / 4) * 7], [98 + (i % 4) * 5, 27 + Math.floor(i / 4) * 7]], 1.4, '#7a6656', 0.8);
    [[96, 10], [112, 10]].forEach(function (p) { E(c, p[0], p[1], 7.5, 7.5, '#f0dfb8', { v: 0.02 }); }); W(c, [[104, 12], [107, 17], [104, 21], [101, 17]], '#d19a4a', { hard: true, v: 0.02 }); Ln(c, [[98, 49], [98, 55]], 2, '#6a4a30'); Ln(c, [[110, 49], [110, 55]], 2, '#6a4a30');
  });
  def('dawn', 960, 330, 0, 0, function (c, r) { var g = c.createLinearGradient(0, 0, 0, 330); g.addColorStop(0, 'rgba(240,180,170,0)'); g.addColorStop(0.45, 'rgba(236,170,160,0.35)'); g.addColorStop(0.8, 'rgba(250,206,160,0.7)'); g.addColorStop(1, 'rgba(255,226,176,0.85)'); c.fillStyle = g; c.fillRect(0, 0, 960, 330); for (var i = 0; i < 16; i++) wc.blob(c, r() * 960, 170 + r() * 120, 90 + r() * 80, 8 + r() * 10, { c: i % 2 ? '#fbd9b8' : '#d99aa8', a: 0.4, n: 5, r: r, v: 0.3 }); }, 1);
  function starDot(ctx, S, pen, x, y, r, a) { if (pen) { ctx.beginPath(); ctx.arc(x, y, r + 0.6, 0, 7); ctx.stroke(); return; } ctx.fillStyle = 'rgba(246,250,255,' + a + ')'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); if (x < 690) S.glow(x, y, r * 6, '#cfe0ff', 0.55 * a); }
  function cons(ctx, S, pen, sim, ox, oy, rot, pts, links, k, map, base) {
    var c = COS(rot), s = SIN(rot), i, P = pts.map(function (p) { var q = map ? map(p) : p; return [ox + q[0] * c - q[1] * s, oy + q[0] * s + q[1] * c]; }), n = links.length;
    ctx.save(); ctx.globalAlpha *= pen ? 1 : 0.8; ctx.strokeStyle = pen ? PEN : '#eaf1ff'; ctx.lineWidth = 1.4; ctx.setLineDash([7, 3]); ctx.beginPath(); for (i = 0; i < n; i++) { var f = cl(k * n - i, 0, 1); if (f <= 0) break; var a = P[links[i][0]], b = P[links[i][1]]; ctx.moveTo(a[0], a[1]); ctx.lineTo(lerp(a[0], b[0], f), lerp(a[1], b[1], f)); } ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    for (i = 0; i < P.length; i++) { var v = P[i][0] > 40 && P[i][0] < NX - 40 ? sim.trailAt(sim.penX() + P[i][0] - NX) : null; if (v != null && v < P[i][1] + 4) continue; starDot(ctx, S, pen, P[i][0], P[i][1], base + (hash(i, 3, 9) > 0.5 ? 0.8 : 0), 0.95); }
  }
  // 流れ星。p は 0〜1
  function meteor(ctx, S, pen, x, y, ang, len, p, w) {
    var dx = COS(ang), dy = SIN(ang), h = p * len * 1.8, x1 = x + dx * h, y1 = y + dy * h, i, a = SIN(p * 3.1416); if (pen) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - dx * len * 0.6, y1 - dy * len * 0.6); ctx.stroke(); return; }
    for (i = 0; i < 4; i++) { ctx.strokeStyle = 'rgba(236,243,255,' + (a * (0.85 - i * 0.2)) + ')'; ctx.lineWidth = w * (1 - i * 0.22); ctx.beginPath(); ctx.moveTo(x1 - dx * len * i * 0.22, y1 - dy * len * i * 0.22); ctx.lineTo(x1 - dx * len * (i + 1) * 0.22, y1 - dy * len * (i + 1) * 0.22); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,' + a + ')'; ctx.beginPath(); ctx.arc(x1, y1, w * 0.8, 0, 7); ctx.fill(); if (x1 < 690) S.glow(x1, y1, 22 * w * 0.6, '#e6efff', 0.8 * a);
  }
  SC.star = {
    back: function (ctx, sim, clock, SX, S) {
      var boss = sim.stage.boss, t = sim.stageT(), tt = boss ? t - 17 + 14 : t, cam = sim.penX(), i, rot = 231 / 57.3 - 0.0503 * tt, PX = 430, PY = 150, cr = COS(rot), sr = SIN(rot);
      prep('star', ['bear', 'cub', 'obsB', 'obsD', 'scope', 'pineb', 'dawn'], sim, ['bear', 'obsB', 'obsD', 'scope']);
      function P(x, y) { return [PX + x * cr - y * sr, PY + x * sr + y * cr]; }
      if (!boss) { var da = st(t, 33, 40); if (da > 0.01) { ctx.save(); S.clipPast(ctx); clipAir(ctx, sim); ctx.globalAlpha = da; ctx.drawImage(art('dawn').c, 0, -20, 760, 340); ctx.restore(); } }
      world(ctx, S, sim, true, function (c, pen) {
        // 星座が、ゆっくり結ばれる
        var fade = boss ? 0.6 : 1 - 0.75 * st(t, 34, 40), k1 = boss ? 1 : st(t, 9, 14.5), k2 = boss ? 0 : st(t, 18.5, 23), k3 = boss ? 1 : st(t, 3, 7.5); c.globalAlpha *= fade;
        var b = P(-148, 0); put(c, 'bear', b[0], b[1], { rot: rot + Math.PI / 2, s: 0.82, a: 0.95 * (boss ? 0.8 : st(t, 12.5, 16.5)) }); var cb = P(-22, -52); put(c, 'cub', cb[0], cb[1], { rot: rot + Math.PI, s: 0.56, a: 0.9 * (boss ? 0.8 : st(t, 6, 9)) });
        cons(c, S, pen, sim, PX, PY, rot, UMA, UML, k1, function (p) { return [(-p[1] - 180) * 0.82, p[0] * 0.82]; }, 2.1); cons(c, S, pen, sim, PX, PY, rot, CAS, CAL, k2, null, 2); cons(c, S, pen, sim, PX, PY, rot, UMI, UIL, k3, null, 1.5); starDot(c, S, pen, PX, PY, 2.6, 1);
        // 流れ星。ときどき一つ、そして雨のように
        for (i = 0; i < 6; i++) { var T0 = 2.5 + i * 6.7 + hash(i, 4, 2) * 3, p = (t - T0) / 0.9; if (p > 0 && p < 1 && !(boss && i % 2)) meteor(c, S, pen, 120 + hash(i, 1, 1) * 560, 40 + hash(i, 2, 1) * 70, 0.5 + hash(i, 3, 1) * 0.5 + (i % 2 ? 1.6 : 0), 110, p, 1.8); }
        if (!boss) for (i = 0; i < 60; i++) { var t0 = 20.8 + i * 0.1 + hash(i, 6, 2) * 0.4, p2 = (t - t0) / (0.9 + hash(i, 7, 3) * 0.6); if (p2 <= 0 || p2 >= 1) continue; var a = 0.15 + hash(i, 8, 1) * 2.84, d = 30 + hash(i, 9, 2) * 190; meteor(c, S, pen, 440 + COS(a) * d * 1.5, 10 + SIN(a) * d * 0.6, a, 110 + hash(i, 3, 5) * 130, p2, 2 + hash(i, 2, 6) * 2); }
      });
      // 天文台。線の上に建ち、屋根が開く
      if (!boss) {
        var Xo = 19.2 * C.SCROLL, ox = SX(Xo), vv = sim.trailAt(Xo), oy = (vv == null ? 300 : vv) + 5, op = st(t, 20.3, 22.6), gr = ox > NX - 30 ? 1 : 0.92 + 0.08 * st(NX - 30 - ox, 0, 60);
        if (ox > -140 && ox < C.W + 130) world(ctx, S, sim, false, function (c, pen) {
          var ta = -0.62 - 0.35 * st(t, 22, 24.5); c.save(); c.translate(ox, oy - 62); if (op > 0.02) { put2(c, 'scope', 4 + COS(ta) * 14 * op, -16 + SIN(ta) * 14 * op, { rot: ta, s: 0.8 + 0.2 * op }, ox); } c.restore();
          put(c, 'obsD', ox, oy - 64, { s: gr }); if (!pen && op > 0.02) { c.save(); c.translate(ox, oy - 64); c.rotate(0.5); c.fillStyle = 'rgba(28,34,66,0.9)'; c.beginPath(); c.moveTo(-9 * op, -4); c.lineTo(-7 * op, -47); c.lineTo(7 * op, -47); c.lineTo(9 * op, -4); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,220,150,0.75)'; c.beginPath(); c.moveTo(-6 * op, -4); c.lineTo(-3 * op, -34); c.lineTo(3 * op, -34); c.lineTo(6 * op, -4); c.closePath(); c.fill(); c.restore(); c.save(); c.translate(ox, oy - 62); put2(c, 'scope', 4 + COS(ta) * (10 + 22 * op), -16 + SIN(ta) * (10 + 22 * op), { rot: ta, s: 0.82 }, ox); c.restore(); if (ox < 690 && ox > 20) S.glow(ox + 10, oy - 90, 60, '#ffd79a', 0.35 * op); }
          put(c, 'obsB', ox, oy, { s: gr }); if (!pen && ox < 690 && ox > 20) { S.glow(ox, oy - 14, 46, '#ffcf7e', 0.4); S.glow(ox - 58, oy - 14, 26, '#ffcf7e', 0.3); }
        });
      }
      // ほたる
      for (i = 0; i < 9; i++) { var fx = mod(i * 97 + SIN(clock * 0.4 + i * 2) * 40 - cam * 0.5, 820) - 60, fv = fx > 0 && fx < 640 ? sim.trailAt(cam + fx - NX) : null; if (fv == null) continue; var fy = fv - 26 - 34 * hash(i, 3, 3) + SIN(clock * 1.1 + i * 1.9) * 16, fa = Math.max(0, SIN(clock * 1.5 + i * 2.1)); if (boss) fa *= 0.4; S.glow(fx, fy, 13, '#c9f0a8', 0.75 * fa); }
    },
    front: function (ctx, sim, clock, SX, S) { var cam = sim.penX(), x = 1260 - mod(cam * 1.3 + 300, 2300); world(ctx, S, sim, false, function (c, pen) { put(c, 'pineb', x, -2, { rot: SIN(clock * 1.2) * 0.015, a: 0.95 }); if (!pen) { var bl = mod(clock, 3.4) < 0.14 ? 0.15 : 1, lx = SIN(clock * 0.5) * 1.6; [96, 112].forEach(function (ex) { c.fillStyle = '#1c1a2a'; c.beginPath(); c.ellipse(x + ex + lx, 8, 3.6, 4 * bl, 0, 0, 7); c.fill(); }); } }); },
    mood: function (sim) { if (sim.stage.boss) return null; var t = sim.stageT(); return [[1.16, 0.9, 0.86], 0.5 * st(t, 33, 40)]; }
  };
  // ずらした座標の中で置く（弦との位置は本当の x で見る）
  function put2(ctx, id, x, y, o, real) { var a = art(id), s = o.s || 1; if (MODE === 1 ? real + 90 < NX : real - 90 > NX) return; ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); ctx.scale(s, s); ctx.drawImage(pic(id), -a.ax, -a.ay, a.w, a.h); ctx.restore(); }

  // ---- 惑星の後もどり ----
  RVART.retro = ['mars', 'earthS'];
  def('mars', 48, 48, 24, 24, function (c, r) { E(c, 0, 0, 18, 18, '#d8744a', { v: 0.02, c2: '#a9472f', ec: '#5a241c' }); W(c, [[-12, 2], [-4, -3], [8, -1], [12, 5], [2, 7], [-8, 7]], '#8a3b2a', { a: 0.6, base: 0.2, edge: 0, v: 0.12 }); D(c, -2, -14.5, 6, 2.6, '#fbeee0', 0.95); W(c, [[-9, -9], [0, -11], [7, -8], [2, -5]], '#b85a3c', { a: 0.5, base: 0.1, edge: 0 }); D(c, -7, -7, 4, 3, '#ffd2ae', 0.5); });
  def('earthS', 40, 40, 20, 20, function (c, r) { E(c, 0, 0, 14, 14, '#5f95c9', { v: 0.02, c2: '#3f6ea8' }); W(c, [[-8, -6], [0, -9], [4, -3], [-2, 3], [-7, 0]], '#7fa66a', { a: 0.9, edge: 0, v: 0.15 }); W(c, [[3, 4], [9, 2], [8, 8], [3, 9]], '#7fa66a', { a: 0.9, edge: 0, v: 0.15 }); Ln(c, [[-10, 4], [-2, 6], [6, 4]], 2, '#ffffff', 0.7); });
  DUR.retro = 6.8;
  RV.retro = function (ctx, R, clock, S) {
    var fr = friend(R), e = env(R, 0.8), cx = fr ? R.x0 + 130 : anc(R, 0.1, -300), cy = fr ? R.pts[45][1] - 96 : 150, sc = fr ? 0.62 : 1, i, q = cl((R.t - 0.2) / (fr ? 3.4 : 5.2), 0, 1); if (e < 0.01) return;
    function pos(f) { var a = f * TAU * 1 - 0.35; var b = -280 + 560 * f, w = Math.exp(-Math.pow((f - 0.5) / 0.2, 2)); return [cx + sc * (b - 150 * w * SIN((f - 0.5) * 11)), cy + sc * (26 - 62 * w * COS((f - 0.5) * 9) + 20 * SIN(f * 5))]; }
    ctx.globalAlpha = e * 0.75; ctx.strokeStyle = '#f2d0b4'; ctx.lineWidth = 1.4; ctx.setLineDash([2, 6]); ctx.lineCap = 'round'; ctx.beginPath(); for (i = 0; i <= 70; i++) { var p0 = pos(i / 70); if (i) ctx.lineTo(p0[0], p0[1]); else ctx.moveTo(p0[0], p0[1]); } ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#ffb48a'; ctx.globalAlpha = e * 0.8; ctx.lineWidth = 2.6; ctx.beginPath(); for (i = 0; i <= 60; i++) { var p1 = pos(q * i / 60); if (i) ctx.lineTo(p1[0], p1[1]); else ctx.moveTo(p1[0], p1[1]); } ctx.stroke(); ctx.globalAlpha = e;
    // 通った夜ごとの姿が残る
    for (i = 0; i < 19; i++) { var f = i / 18; if (f > q) break; var p2 = pos(f), ag = 1 - (q - f) * 0.5; put(ctx, 'mars', p2[0], p2[1], { s: (0.42 + 0.14 * SIN(f * 3.14)) * sc, a: 0.62 * ag }); }
    var h = pos(q); put(ctx, 'mars', h[0], h[1], { s: 1.05 * sc, rot: clock * 0.3 }); if (h[0] < 690) S.glow(h[0], h[1], 52 * sc, '#ff9a6a', 0.4 * e);
    // 内側を追いこしていく青い星
    var ef = cl(q * 1.5 - 0.25, 0, 1), ex = cx - 260 * sc + 520 * sc * ef, ey = cy + 118 * sc - 30 * sc * SIN(ef * 3.14); if (!fr) { ctx.globalAlpha = e * SIN(ef * 3.14); put(ctx, 'earthS', ex, ey, { s: 0.8, rot: clock * 0.6 }); ctx.globalAlpha = e * 0.35 * SIN(ef * 3.14); ctx.strokeStyle = '#cfe2ff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(h[0], h[1]); ctx.stroke(); ctx.globalAlpha = e; }
    if (R.grade > 1) for (i = 0; i < 12; i++) { var s = mod(i * 0.61 + clock * 0.16, 1), sp = pos(q * s); if (sp[0] < 690) S.glow(sp[0] + SIN(i * 7) * 14, sp[1] + COS(i * 5) * 14, 7, '#ffd8b8', 0.8 * e * SIN(s * 3.14)); }
  };
  // ---- ハレー彗星 ----
  RVART.halley = ['tailA', 'tailB', 'coma'];
  def('tailA', 520, 260, 510, 110, function (c, r) {
    var i; for (i = 0; i < 150; i++) { var u = (r() + r() - 1), l = 200 + r() * 290, w = 1 - Math.abs(u) * 0.8, y1 = u * 95; wc.brush(c, [[-2, u * 7], [-l * 0.2, u * 30 + 2], [-l * 0.5, y1 * 0.62 + 16], [-l * 0.78, y1 * 0.95 + 42], [-l, y1 * 1.25 + 78]], { w0: 2 + w * 5, w1: 0.2, c: ['#fff4da', '#ffe7c0', '#ffffff', '#f6dcc0'][i % 4], a: 0.035 + 0.05 * w * r(), r: r, rough: 0.2 }); }
    for (i = 0; i < 130; i++) { var d = r() * 470, o = (r() - 0.5) * d * 0.32; D(c, -d, o + d * d * 0.00034, 0.4 + r() * 0.9, null, '#fff8e8', 0.85 * (1 - d / 520)); }
    for (i = 0; i < 9; i++) { var u2 = (i - 4) / 4; L(c, [[-6, u2 * 5], [-120, u2 * 26 + 6], [-260, u2 * 58 + 26], [-390, u2 * 88 + 58]], 1.5, '#ffffff', 0.16); }
  });
  def('tailB', 520, 110, 512, 55, function (c, r) { var i; for (i = 0; i < 80; i++) { var u = (r() - 0.5), l = 280 + r() * 220; wc.brush(c, [[-2, u * 5], [-l * 0.3, u * 18 + SIN(i) * 2], [-l * 0.6, u * 32 + SIN(i * 2) * 5], [-l * 0.82, u * 42 + SIN(i * 3) * 7], [-l, u * 50]], { w0: 2.4, w1: 0.2, c: ['#a9d2ff', '#d7ecff', '#8fbcf5'][i % 3], a: 0.13, r: r, rough: 0.2 }); } });
  def('coma', 84, 84, 42, 42, function (c, r) { var i; for (i = 0; i < 9; i++) wc.blob(c, 0, 0, 36 - i * 3.4, 34 - i * 3.2, { c: i > 5 ? '#ffffff' : '#dcecff', a: 0.2 + i * 0.03, n: 5, r: r, v: 0.2 }); D(c, 0, 0, 7, 7, '#ffffff', 1); });
  DUR.halley = 6.8;
  RV.halley = function (ctx, R, clock, S) {
    var fr = friend(R), e = env(R, 1, 1.4), q = fr ? R.t / 4.2 : (R.t - 0.1) / (R.dur - 0.4), P = [[200, 118, 0.3], [262, 110, 0.48], [344, 112, 0.7], [440, 128, 0.94], [532, 150, 1.1], [596, 158, 1.16], [622, 138, 1.1], [606, 104, 0.92], [556, 72, 0.7], [486, 46, 0.5], [414, 24, 0.34]], n = P.length - 1, f = cl(q, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i, a = P[i], b = P[i + 1], p0 = P[Math.max(0, i - 1)], p3 = P[Math.min(n, i + 2)]; if (e < 0.01) return;
    function cr(j) { var t2 = k * k, t3 = t2 * k; return 0.5 * (2 * a[j] + (b[j] - p0[j]) * k + (2 * p0[j] - 5 * a[j] + 4 * b[j] - p3[j]) * t2 + (3 * a[j] - p0[j] - 3 * b[j] + p3[j]) * t3); }
    var x = cr(0), y = cr(1), s = cr(2); if (fr) { x = R.x0 - 20 + 320 * q; y = R.pts[45][1] - 80 - 40 * SIN(q * 3.14); s = 0.62; }
    var sun = fr ? [x + 200, y + 60] : [880, 262], ang = Math.atan2(y - sun[1], x - sun[0]) + Math.PI; if (x > NX - 22) return; ctx.save(); ctx.beginPath(); ctx.rect(-60, -60, NX + 40, C.H + 120); ctx.clip();
    ctx.globalAlpha = e; var sw = 0.02 * SIN(clock * 1.3); put(ctx, 'tailB', x, y, { rot: ang + 0.12 + sw, s: s * (0.98 + 0.03 * SIN(clock * 5)), a: 0.95 }); put(ctx, 'tailA', x, y, { rot: ang - 0.05 - sw, s: s * 0.94, a: 1 }); put(ctx, 'coma', x, y, { s: 0.24 + s * 0.3, rot: clock * 0.4 }); ctx.restore();
    S.glow(x, y, 110 * s, '#cfe0ff', 0.4 * e); S.glow(x, y, 26 * s, '#ffffff', 0.6 * e); var dx = -COS(ang), dy = -SIN(ang);
    for (i = 1; i < 5; i++) { var gx = x + dx * i * 64 * s, gy = y + dy * i * 64 * s; if (gx < 690) S.glow(gx, gy, (54 + i * 12) * s, '#cfe0ff', 0.14 * e * (1 - i * 0.17)); }
    // 尾からこぼれる光のつぶ
    n = R.grade > 1 ? 34 : 16; for (i = 0; i < n; i++) { var m = mod(hash(i, 5, 5) + clock * (0.16 + 0.12 * hash(i, 6, 5)), 1), d = m * 360 * s, o = (hash(i, 7, 5) - 0.5) * (14 + m * 90) * s, qx = x + dx * d - dy * o, qy = y + dy * d + dx * o + m * 10; if (qx > 690 || qx < 30) continue; ctx.globalAlpha = e * (1 - m) * 0.9; ctx.fillStyle = i % 3 ? '#fff8e6' : '#cfe4ff'; ctx.beginPath(); ctx.arc(qx, qy, 1.5 - m, 0, 7); ctx.fill(); if (i % 3 === 0) S.glow(qx, qy, 8, '#e8f1ff', 0.6 * e * (1 - m)); }
    // 地面も、ほのかに明るむ
    if (!fr) for (i = 0; i < 4; i++) { var lx = x - 160 + i * 90, v = lx > 40 && lx < 660 ? R.trail(R.sim.penX() + lx - NX) : null; if (v != null) S.glow(lx, v - 4, 70, '#bcd4ff', 0.2 * e * s); }
  };

  // ======== 九夜 月の足跡（1969年 静かの海）========
  var MR = wc.ridge(1280, 10, 46, [[2, 12], [3, 9], [7, 3]], 57);
  def('mridge', 1280, 240, 0, 0, function (c, r) {
    wc.hill(c, MR, 240, { c: '#5f6274', c2: '#73768a', cb: '#4a4c5e', a: 0.97, n: 9, edge: 0.4, gt: 20, base: 0.95, r: r, fa: 0.95, fb: 0.9, ec: '#20222e' });
    for (var i = 0; i < 15; i++) (function (px, i) { wc.put(c, 1280, px, 60, i + 3, function (x, q) { var w = 12 + q() * 30, y = wc.yAt(MR, px) + 16 + q() * 60; wc.wash(x, wc.blobPts(0, y, w, w * 0.22, 12, q, 0.1), { c: '#3d3f50', a: 0.85, n: 5, v: 0.08, r: q, base: 0.5 }); x.strokeStyle = 'rgba(226,228,240,0.45)'; x.lineWidth = 1.3; x.beginPath(); x.ellipse(0, y, w, w * 0.22, 0, 0.2, 2.8); x.stroke(); }); })(i * 85 + r() * 40, i);
    for (i = 0; i < 26; i++) { var px = r() * 1280; c.save(); c.translate(px, wc.yAt(MR, px) + 4 + r() * 40); T.stone(c, r, 3 + r() * 7, '#80839a'); c.restore(); }
    c.strokeStyle = 'rgba(235,238,250,0.5)'; c.lineWidth = 1.4; c.beginPath(); MR.forEach(function (q, k) { if (k) c.lineTo(q[0], q[1] + 1.5); else c.moveTo(q[0], q[1] + 1.5); }); c.stroke();
    wc.fadeBottom(c, 1280, 86, 200, 1);
  }, 1.5);
  def('milky', 960, 360, 0, 0, function (c, r) { var i; for (i = 0; i < 42; i++) { var f = r(), x = f * 960, y = 300 - f * 230 + (r() - 0.5) * 70; wc.blob(c, x, y, 50 + r() * 60, 16 + r() * 22, { c: ['#6f7fb8', '#8a86b8', '#5a6ea8'][i % 3], a: 0.1, n: 5, r: r, v: 0.4 }); } for (i = 0; i < 420; i++) { f = r(); x = f * 960; y = 300 - f * 230 + wc.gauss(r) * 34; D(c, x, y, 0.4 + r() * 0.8, 0.4 + r() * 0.8, '#eaf0ff', 0.25 + r() * 0.55); } }, 1);
  def('lander', 110, 90, 55, 84, function (c) {
    [[-18, -26, -44, -2], [18, -26, 44, -2]].forEach(function (l) { Ln(c, [[l[0], l[1]], [l[2], l[3]]], 3, '#b98f3c'); Ln(c, [[l[0] * 0.7, -14], [l[2] * 0.86, -8]], 1.6, '#b98f3c'); Ln(c, [[l[2] - 8, -1], [l[2] + 8, -1]], 3, '#8a6a30'); }); Ln(c, [[-10, -14], [-16, 0]], 2, '#a5803a'); Ln(c, [[10, -14], [16, 0]], 2, '#a5803a');
    H(c, [[-30, -14], [-33, -24], [-24, -36], [24, -36], [33, -24], [30, -14]], '#d9ad4e', { c2: '#b5852f', v: 0.05 }); for (var i = 0; i < 9; i++) Ln(c, [[-28 + i * 7, -34 + (i % 3) * 3], [-30 + i * 7.4, -17]], 0.9, i % 2 ? '#fff0b8' : '#7a5a20', 0.5);
    Ln(c, [[-12, -36], [-20, -4]], 1, '#e6e6ea', 0.9); Ln(c, [[-7, -36], [-15, -4]], 1, '#e6e6ea', 0.9); for (i = 0; i < 6; i++) Ln(c, [[-13 - i * 1.3, -32 + i * 5], [-8 - i * 1.3, -32 + i * 5]], 0.9, '#e6e6ea', 0.9);
  });
  def('ascent', 80, 72, 40, 58, function (c) {
    H(c, [[-20, 0], [-25, -14], [-17, -30], [17, -30], [25, -14], [20, 0]], '#d2d3da', { c2: '#9a9caa', v: 0.03 }); H(c, [[-9, -30], [-7, -38], [7, -38], [9, -30]], '#b4b6c2'); H(c, [[4, -2], [8, -26], [17, -30], [25, -14], [20, 0]], '#6f7284', { a: 0.4, base: 0.1, edge: 0 });
    [[[-15, -24], [-6, -22], [-13, -13]], [[15, -24], [6, -22], [13, -13]]].forEach(function (p) { H(c, p, '#20263c', { v: 0 }); Ln(c, [p[0], p[1]], 1, '#9fb4d8', 0.7); }); D(c, 0, -10, 4.6, 5, '#4a4d60'); Ln(c, [[8, -38], [13, -48]], 1.5, '#e6e6ea'); W(c, [[8, -52], [17, -54], [20, -46], [14, -44]], '#e9e9ee', { v: 0.02 }); Ln(c, [[-10, -36], [-15, -50]], 1, '#e6e6ea'); H(c, [[-5, 0], [5, 0], [7, 6], [-7, 6]], '#6a5f5a');
  });
  function suit(c, x, y, s, o) {
    c.save(); c.translate(x, y); c.scale(s, s); var w = '#eef0f4', w2 = '#c3c7d4';
    H(c, [[-13, -34], [-13, -54], [-5, -56], [-4, -32]], '#cfd3de');
    if (o.sit) { W(c, [[-6, -22], [4, -24], [14, -22], [17, -8], [12, -8], [9, -16], [-5, -14]], w, { c2: w2, v: 0.03 }); } else { W(c, [[-7, -26], [0, -26], [-1, -12], [-3, -2], [-10, -2], [-9, -14]], w, { c2: w2, v: 0.03 }); W(c, [[0, -26], [7, -26], [9, -13], [10, -2], [3, -2], [2, -14]], w, { c2: w2, v: 0.03 }); H(c, [[-12, -3], [-2, -3], [-1, 1], [-13, 1]], '#7d8296'); H(c, [[2, -3], [12, -3], [13, 1], [1, 1]], '#7d8296'); }
    W(c, [[-9, -24], [-9, -46], [-3, -51], [5, -50], [9, -44], [8, -24]], w, { c2: w2, v: 0.03 }); c.fillStyle = '#8a93ac'; c.fillRect(0, -42, 6, 6); D(c, 1.5, -33, 1, 1, '#c85a44'); D(c, 4.5, -33, 1, 1, '#4a78b0');
    if (!o.noArm) { Ln(c, [[-5, -44], [-8, -34], [-2, -28]], 6.5, INK, 0.7); Ln(c, [[-5, -44], [-8, -34], [-2, -28]], 5, w, 1); D(c, -1.6, -27.6, 3, 3, '#9aa0b4'); }
    E(c, 2, -58, 11, 10.5, '#f6f7fa', { v: 0.015 }); W(c, [[0, -65], [9, -65], [12.5, -58], [9, -51], [0, -52]], '#c98a3c', { v: 0.02, c2: '#7a4a26' }); D(c, 5, -61.5, 2.6, 1.6, '#fff0c4', 0.9, -0.4); Ln(c, [[-6, -52], [0, -48], [8, -49]], 1.4, '#9aa0b4'); c.restore();
  }
  def('astro', 50, 84, 24, 76, function (c) { suit(c, 0, 0, 1, {}); });
  def('rover', 96, 70, 46, 60, function (c) {
    H(c, [[-36, -12], [-34, -17], [32, -17], [36, -12]], '#b9b4a6'); Ln(c, [[-24, -17], [-28, -30]], 2.4, '#8a8c9c'); H(c, [[-18, -17], [-20, -26], [-8, -26], [-8, -17]], '#c98a4c'); H(c, [[2, -17], [0, -26], [12, -26], [12, -17]], '#c98a4c');
    suit(c, -12, -6, 0.62, { sit: 1 }); suit(c, 8, -6, 0.62, { sit: 1 }); Ln(c, [[30, -17], [31, -42]], 1.6, '#d6d8e0'); W(c, [[23, -52], [31, -44], [41, -50], [36, -55], [27, -56]], '#e8e4d4', { v: 0.02 }); Ln(c, [[31, -45], [32, -52]], 1, INK); H(c, [[-34, -28], [-34, -36], [-24, -36], [-24, -28]], '#d9ad4e');
  });
  def('rwheel', 26, 26, 13, 13, function (c) { E(c, 0, 0, 9.5, 9.5, '#8a8c98', { v: 0.02 }); E(c, 0, 0, 4, 4, '#d9ad4e', { v: 0.02 }); for (var i = 0; i < 7; i++) Ln(c, [[COS(i * 0.9) * 4, SIN(i * 0.9) * 4], [COS(i * 0.9) * 9, SIN(i * 0.9) * 9]], 1, INK, 0.6); });
  def('csm', 62, 34, 30, 17, function (c) { H(c, [[-16, -8], [10, -8], [10, 8], [-16, 8]], '#d4d6de', { v: 0.02, c2: '#a5a8b8' }); H(c, [[10, -8], [24, -2], [24, 2], [10, 8]], '#b4b7c4', { v: 0.02 }); H(c, [[-16, -4], [-26, -7], [-26, 7], [-16, 4]], '#6a5f6a', { v: 0.02 }); Ln(c, [[-6, -8], [-6, 8]], 1, INK, 0.5); Ln(c, [[-14, 5], [8, 5]], 2, '#8a8fa4', 0.7); D(c, 14, -2, 1.8, 1.8, '#26304a'); Ln(c, [[-14, 8], [-20, 14]], 1.4, '#d4d6de'); D(c, -21, 15, 3, 2, '#e9e9ee'); });
  def('moonS', 96, 96, 48, 48, function (c, r) { E(c, 0, 0, 34, 34, '#d9d8d2', { v: 0.015, c2: '#b3b2b0' }); [[-12, -10, 9, 7], [8, 6, 11, 9], [12, -14, 6, 5], [-8, 14, 6, 5], [-20, 4, 4, 4]].forEach(function (k) { wc.blob(c, k[0], k[1], k[2], k[3], { c: '#8f8e94', a: 0.6, n: 5, r: r, v: 0.2 }); }); W(c, [[6, -33], [26, -22], [34, 0], [26, 22], [6, 33], [16, 14], [18, -10]], '#4a4c60', { a: 0.4, base: 0.1, edge: 0 }); });
  function ridgeY(x, off) { return 296 + wc.yAt(MR, x + off); }
  SC.moon = {
    back: function (ctx, sim, clock, SX, S) {
      var boss = sim.stage.boss, t = sim.stageT(), tt = boss ? (t - 9) * 0.6 + 8 : t, off = sim.penX() * 0.16, i;
      prep('moon', ['mridge', 'milky', 'lander', 'ascent', 'rover', 'rwheel', 'astro', 'csm'], sim, ['lander', 'ascent', 'rover', 'mridge']);
      ctx.save(); S.clipPast(ctx); clipAir(ctx, sim); ctx.globalAlpha = 0.6; ctx.drawImage(art('milky').c, -30 - tt * 1.2, -10, 800, 300); ctx.restore();
      world(ctx, S, sim, true, function (c, pen) {
        // 司令船の光、流れ星
        for (i = 0; i < 2; i++) { var q = (t - 7 - i * 17) / 9; if (q > 0 && q < 1 && !boss) { var lx = 40 + q * 640, ly = 118 - SIN(q * 3.14) * 54; if (pen) { c.beginPath(); c.arc(lx, ly, 2, 0, 7); c.stroke(); } else { c.fillStyle = '#f4f7ff'; c.beginPath(); c.arc(lx, ly, 1.7, 0, 7); c.fill(); if (lx < 690) S.glow(lx, ly, 13, '#e6efff', 0.5 + 0.4 * SIN(clock * 7)); } } }
        for (i = 0; i < 5; i++) { var m = (t - 3 - i * 8.1) / 0.8; if (m > 0 && m < 1) meteor(c, S, pen, 200 + hash(i, 2, 7) * 380, 50 + hash(i, 3, 7) * 60, 0.5 + hash(i, 4, 7) * 0.6, 90, m, 1.5); }
        strip(c, 'mridge', off, 296);
        // 着陸船
        var Lx = 1130 - t * 22.4, Ly = ridgeY(Lx, off) + 8, up = boss ? -1 : t - 28.2; if (!boss) {
          put(c, 'lander', Lx, Ly, { s: 0.92 });
          if (up < 0) put(c, 'ascent', Lx, Ly - 33, { s: 0.92 });
          else { var d = up < 1 ? 0 : up - 1, f = cl(d / 5, 0, 1), ax = lerp(Lx, 262, f * f * (1.6 - 0.6 * f)), ay = Ly - 33 - d * d * 16 * (1 - f * 0.45) - d * 6, sc = 0.92 * (1 - 0.8 * f); if (f < 1) put(c, 'ascent', ax, Math.max(ay, 96), { s: sc, rot: -0.5 * f + (up < 1 ? SIN(clock * 40) * 0.012 : 0) }); if (!pen && f < 1 && ax < 690) { S.glow(ax, Math.max(ay, 96) + 6 * sc, 34 * sc, '#ffe6b0', 0.8); if (up < 2.4) S.glow(Lx, Ly - 20, 80, '#ffd98a', 0.5 * (1 - st(up, 1.4, 2.4))); }
            // 金の箔がとび散り、砂が地をはう
            if (!pen && up > 0.9 && up < 4.4) { for (i = 0; i < 26; i++) { var a = i / 26 * TAU + hash(i, 2, 2), v = 40 + hash(i, 3, 2) * 120, k = up - 0.9; c.globalAlpha = 1 - k / 3.5; c.fillStyle = i % 3 ? '#e2b653' : '#fff3cf'; c.save(); c.translate(Lx + COS(a) * v * k, Ly - 28 - Math.abs(SIN(a)) * v * 0.6 * k + 9 * k * k); c.rotate(k * 5 + i); c.fillRect(-1.6, -1, 3.2, 2); c.restore(); } c.globalAlpha = 1; for (i = 0; i < 8; i++) { var dx = (i - 3.5) * 26 * Math.min(1.6, (up - 0.9)); put(c, 'puff', Lx + dx, Ly - 4, { s: 0.2 + 0.1 * (up - 0.9), sx: 1.8, a: 0.5 * (1 - (up - 0.9) / 3.5) }); } } }
          // 月面車
          var Rx = t < 21 ? -70 + (t - 2) * 37 : Lx - 92, go = t < 21; if (t >= 21) Rx = Math.max(Rx, lerp(633, Lx - 92, st(t, 21, 22))); var ry = ridgeY(Rx, off), sl = (ridgeY(Rx + 10, off) - ridgeY(Rx - 10, off)) / 20, bob = go ? Math.abs(SIN(clock * 5)) * 2 + Math.abs(SIN(clock * 3.1)) * 1.6 : 0;
          if (t > 1.5) { put(c, 'rover', Rx, ry + 6 - bob, { s: 0.8, rot: sl * 0.8 + (go ? SIN(clock * 5) * 0.03 : 0) }); [-22, 22].forEach(function (w) { put(c, 'rwheel', Rx + w, ry + 1 + w * sl, { s: 0.8, rot: Rx / 8 }); }); if (go && !pen) for (i = 0; i < 6; i++) { var a2 = mod(clock * 1.1 + i / 6, 1); c.globalAlpha = 0.7 * (1 - a2); c.fillStyle = '#b9bac8'; c.beginPath(); c.arc(Rx - 30 - a2 * 34, ry + 2 - SIN(a2 * 3.14) * 15, 1.4 + a2 * 2, 0, 7); c.fill(); c.globalAlpha = 1; } }
          // 跳ねて歩く人（着陸船のそば）
          if (t > 14 && t < 27.4) { var h = mod(clock * 0.55, 1), wx = Lx + 64 + SIN(clock * 0.35) * 34, wy = ridgeY(wx, off) + 6 - SIN(Math.min(1, h * 1.4) * 3.14) * 13; put(c, 'astro', wx, wy, { s: 0.42, rot: SIN(h * 6.28) * 0.08, fl: COS(clock * 0.35) < 0, a: 1 - st(t, 26.6, 27.4) }); }
        }
        // 遠くから近づく、小さな赤い光
        if (!boss && t > 33.5) { var f2 = cl((t - 33.5) / 8, 0, 1), tx = 640 - f2 * 190, ty = 66 + f2 * 34, ta = st(t, 33.5, 35.5); if (!pen) { c.globalAlpha = ta * 0.5; c.strokeStyle = '#ffb49a'; c.lineWidth = 1; c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx + 34, ty - 6); c.stroke(); c.globalAlpha = ta; c.fillStyle = '#ff9a7a'; c.beginPath(); c.arc(tx, ty, 1.7, 0, 7); c.fill(); c.globalAlpha = 1; S.glow(tx, ty, 14, '#ff8a68', ta * (0.6 + 0.3 * SIN(clock * 3))); } }
      });
      // 反射鏡が、ときどき地球へ光を返す
      if (!boss) { var gx = mod(820 - off, 1280), gl = Math.max(0, SIN(clock * 0.9) - 0.86) * 7; if (gx < 680 && gx > 40 && gl > 0) { var gv = sim.trailAt(sim.penX() + gx - NX), gy = ridgeY(gx, off) - 4; if (gv == null || gv > gy) S.glow(gx, gy, 24, '#dff0ff', gl * 0.7); } }
    },
    front: function (ctx, sim, clock, SX, S) { var cam = sim.penX(), i; world(ctx, S, sim, false, function (c, pen) { for (i = 0; i < 4; i++) { var x = 1200 - mod(cam * 1.5 + i * 430 + hash(i, 2, 2) * 200, 1720); put(c, 'frock' + (i % 2), x, 548); } }); },
    mood: function (sim) { if (sim.stage.boss) return null; return [[0.72, 0.78, 0.98], 0.3 * st(sim.stageT(), 24, 32)]; }
  };
  [0, 1].forEach(function (k) { def('frock' + k, 150, 80, 75, 70, function (c, r) { W(c, [[-60, 20], [-54, -14], [-30, -34 - k * 10], [4, -30], [34, -42 + k * 14], [56, -12], [64, 20]], '#4c4d5a', { v: 0.1, c2: '#34353f' }); W(c, [[-40, -8], [-28, -28 - k * 8], [0, -26], [-14, -12]], '#8d8e9c', { a: 0.5, base: 0.1, edge: 0, v: 0.2 }); }); });

  // ---- 月のゴルフボール ----
  RVART.golf = ['gbody', 'garm', 'gpatch', 'ghole'];
  def('gbody', 60, 84, 26, 76, function (c) { suit(c, 0, 0, 1, { noArm: 1 }); });
  // 片手の棒。付け根が肩
  def('garm', 80, 110, 20, 14, function (c) { Ln(c, [[0, 0], [5, 12], [10, 24]], 7.5, INK, 0.75); Ln(c, [[0, 0], [5, 12], [10, 24]], 5.8, '#eef0f4', 1); D(c, 10.5, 25, 3.8, 3.8, '#9aa0b4'); Ln(c, [[10, 24], [33, 72]], 2.2, '#e0e2ea'); Ln(c, [[10, 24], [33, 72]], 0.8, INK, 0.5); H(c, [[31, 69], [43, 74], [42, 80], [29, 77]], '#9a9caa', { v: 0.02 }); });
  def('gpatch', 260, 70, 130, 26, function (c, r) { W(c, [[-118, 8], [-90, -6], [-40, -12], [10, -8], [60, -14], [100, -4], [120, 8], [80, 24], [10, 30], [-70, 24]], '#8c8d98', { v: 0.2, c2: '#74768a', edge: 0, base: 0.35, n: 10 }); [[-60, 8, 20], [50, 10, 26], [-5, 14, 12]].forEach(function (k) { wc.wash(c, wc.blobPts(k[0], k[1], k[2], k[2] * 0.25, 12, r, 0.1), { c: '#6d6c74', a: 0.8, n: 5, v: 0.08, r: r, base: 0.5 }); }); });
  def('ghole', 70, 60, 20, 48, function (c, r) { E(c, 0, 0, 15, 4.5, '#4a4a56', { v: 0.04 }); Ln(c, [[0, 0], [1, -40]], 1.8, '#e6e6ea'); W(c, [[1, -40], [16, -37], [26, -32], [14, -29], [1, -28]], '#c9c2d8', { v: 0.03 }); });
  DUR.golf = 6.8;
  RV.golf = function (ctx, R, clock, S) {
    var fr = friend(R), e = env(R, 0.7), T0 = R.t, sc = fr ? 0.72 : 1.12, ax = fr ? R.x0 + 110 : anc(R, 0.1, -372), gy = fr ? (R.pts[45][1] + 22) : 330, i; if (e < 0.01) return;
    if (fr) T0 = R.t * 1.15 + 1.0; ctx.globalAlpha = e; if (!fr) { put(ctx, 'gpatch', ax + 20, gy + 2, { s: 1 }); }
    // 一振りめは、から振り。二振りめで当たる
    var hit = 2.35, a; if (T0 < 0.9) a = 0.15; else if (T0 < 1.15) a = lerp(0.15, 1.9, st(T0, 0.9, 1.15)); else if (T0 < 1.4) a = lerp(1.9, -1.3, (T0 - 1.15) / 0.25); else if (T0 < 1.9) a = lerp(-1.3, 0.15, st(T0, 1.5, 1.9)); else if (T0 < 2.2) a = lerp(0.15, 2.3, st(T0, 1.9, 2.2)); else if (T0 < 2.5) a = lerp(2.3, -2, (T0 - 2.2) / 0.3); else a = lerp(-2, -1.4, st(T0, 3, 4));
    var spin = T0 > 1.3 && T0 < 1.8 ? SIN((T0 - 1.3) / 0.5 * 3.14) * -0.2 : 0, joy = T0 > 5 || T0 > 3.2 && T0 < 4 ? Math.abs(SIN(T0 * 4)) * 13 : 0, by = gy - joy;
    put(ctx, 'gbody', ax, by, { s: sc, rot: spin + (T0 > 2.4 && T0 < 3 ? -0.14 : 0) }); put(ctx, 'garm', ax + 5 * sc, by - 44 * sc, { s: sc, rot: a });
    for (i = 0; i < 9; i++) { var k = T0 - (i < 4 ? 1.28 : hit); if (k > 0 && k < 1.6) { ctx.globalAlpha = e * (1 - k / 1.6) * 0.8; ctx.fillStyle = '#d0cfcc'; ctx.beginPath(); ctx.arc(ax + 40 * sc + k * (10 + i * 7), gy - SIN(k / 1.6 * 3.14) * (10 + (i % 4) * 8), 2 + (i % 3), 0, 7); ctx.fill(); } } ctx.globalAlpha = e;
    // 球。弓なりの線を残して、ゆっくり飛ぶ
    var bx0 = ax + 41 * sc, dist = fr ? 150 : 236, ht = fr ? 120 : 214, f = cl((T0 - hit) / 2.9, 0, 1); function bp(q) { return [bx0 + dist * q, gy - 2 - ht * 4 * q * (1 - q) - 4 * q]; }
    if (!fr) put(ctx, 'ghole', bx0 + dist, gy - 2, { rot: SIN(clock * 2) * 0.02 });
    if (f > 0) { ctx.strokeStyle = '#f4f1e6'; ctx.lineWidth = 1.8; ctx.setLineDash([1, 7]); ctx.lineCap = 'round'; ctx.beginPath(); for (i = 0; i <= 30; i++) { var q = bp(f * i / 30); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); } ctx.stroke(); ctx.setLineDash([]); }
    var b = bp(f); if (f >= 1) b[1] += 2; var br = (f < 1 ? 4.6 : 3.4 * (1 - st(T0, hit + 2.9, hit + 3.1))); if (br > 0.2) { ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#4a4a5a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(b[0], b[1] - 2, br, 0, 7); ctx.fill(); ctx.stroke(); if (b[0] < 690) S.glow(b[0], b[1], 20, '#ffffff', 0.5 * e); }
    if (f >= 1) { var jj = T0 - hit - 2.9; if (jj < 0.8) for (i = 0; i < 7; i++) { ctx.globalAlpha = e * (1 - jj / 0.8); ctx.fillStyle = '#d8d7d2'; ctx.beginPath(); ctx.arc(b[0] + (i - 3) * 9 * jj * 2, gy - 4 - SIN(jj * 3.9) * (8 + i % 3 * 5), 2, 0, 7); ctx.fill(); } }
    if (R.grade > 1 && f > 0 && f < 1) for (i = 1; i < 6; i++) { var tr = bp(Math.max(0, f - i * 0.03)); if (tr[0] < 690) S.glow(tr[0], tr[1], 9, '#fff2c8', 0.5 * e * (1 - i / 6)); }
  };
  // ---- 帰り道 ----
  RVART.apollo = ['csm', 'moonS', 'earthB'];
  def('earthB', 130, 130, 65, 65, function (c, r) { E(c, 0, 0, 46, 46, '#4f86c2', { v: 0.012, c2: '#2f5f9c' }); [[[-30, -16], [-12, -34], [8, -26], [2, -8], [-16, 2]], [[8, 6], [26, 0], [32, 14], [18, 28], [8, 20]]].forEach(function (p) { W(c, p, '#7fa06a', { edge: 0.2, v: 0.16 }); }); [[-20, 14, 22, 5], [10, -14, 24, 5], [0, 32, 20, 4], [-10, -36, 14, 4]].forEach(function (k) { wc.blob(c, k[0], k[1], k[2], k[3], { c: '#ffffff', a: 0.75, n: 6, r: r, v: 0.3 }); }); W(c, [[10, -45], [36, -28], [46, 0], [36, 28], [10, 45], [24, 18], [26, -14]], '#12203e', { a: 0.5, base: 0.1, edge: 0 }); });
  DUR.apollo = 6.8;
  RV.apollo = function (ctx, R, clock, S) {
    var e = env(R, 0.8), real = S.themeId === 'moon' && !R.sim.stage.boss, ex = real ? 250 : anc(R, 0.05, -330), ey = real ? 340 - 190 * st(R.sim.stageT(), 6, 30) : 150, mx = ex + 316, my = Math.min(ey, 190) - 18, i, q = cl((R.t - 0.3) / (R.dur - 1.6), 0, 1); if (e < 0.01) return;
    if (!real) { ctx.globalAlpha = e; put(ctx, 'earthB', ex, ey, { s: 0.9 }); S.glow(ex, ey, 90, '#8fb8ff', 0.3 * e); }
    // 8の字: 地球のまわり → 月のうら → 地球へ
    function pos(f) { var A = f * TAU, cx = (ex + mx) / 2, w = (mx - ex) / 2; var lx = -COS(A), x = cx + lx * (w + (lx > 0 ? 50 : 78)), y = (ey + my) / 2 + lx * (my - ey) / 2 + SIN(2 * A) * (lx > 0 ? -58 : -74) * 0.98; return [x, y]; }
    ctx.globalAlpha = e * 0.5; ctx.strokeStyle = '#e8eef8'; ctx.lineWidth = 1.4; ctx.setLineDash([2, 7]); ctx.lineCap = 'round'; ctx.beginPath(); for (i = 0; i <= 90; i++) { var p = pos(i / 90); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); } ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = e; var h = pos(q), h2 = pos(Math.min(1, q + 0.006)), behind = q > 0.43 && q < 0.57;
    ctx.strokeStyle = '#fff3d0'; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.beginPath(); for (i = 0; i <= 80; i++) { var p1 = pos(q * i / 80); if (i) ctx.lineTo(p1[0], p1[1]); else ctx.moveTo(p1[0], p1[1]); } ctx.stroke();
    put(ctx, 'moonS', mx, my, { s: 0.78, rot: -0.2 }); if (mx < 690) S.glow(mx, my, 62, '#e8ecff', 0.35 * e);
    if (h[0] < NX - 16) { put(ctx, 'csm', h[0], h[1], { s: 0.86, rot: Math.atan2(h2[1] - h[1], h2[0] - h[0]), a: behind ? 0.75 : 1 }); S.glow(h[0], h[1], 34, '#fff0c8', 0.5 * e); }
    if (R.grade > 1) for (i = 0; i < 14; i++) { var s = mod(i / 14 + clock * 0.08, 1) * q, sp = pos(s); if (sp[0] < 690) S.glow(sp[0], sp[1], 8, '#ffe9b8', 0.7 * e); }
  };

  // ======== 十夜 跳ぶ点（1913年 コペンハーゲン）========
  var CITY = [];
  (function () { var r = wc.rng(77), x = 0, i = 0; while (x < 1258) { var w = 34 + r() * 20, h = 64 + r() * 46, k = i % 9 === 4 ? 1 : i % 13 === 8 ? 2 : i % 11 === 10 ? 3 : 0; if (k === 2) w = 44; CITY.push({ x: x, w: w, h: k === 3 ? 128 : h, k: k, s: r(), sh: r() }); x += w + (r() < 0.2 ? 9 : 0); i++; } })();
  var CBASE = 190;
  function cityWin(cb) { CITY.forEach(function (b, bi) { var n = Math.max(2, Math.floor(b.w / 13)), m = Math.max(2, Math.floor((b.h - 16) / 19)), i, j, top = 10; if (b.k === 3) { n = 1; m = 4; top = 34; } for (i = 0; i < n; i++) for (j = 0; j < m; j++) if (hash(bi, i, j) > 0.36) cb(b.x + (b.w - n * 11) / 2 + i * 11 + 2, CBASE - b.h + top + j * 18, 6.4, 9, hash(bi, i, j + 40)); }); }
  def('city', 1280, 260, 0, 0, function (c, r) {
    var cols = ['#6a5298', '#5c4a90', '#75528c', '#544c96', '#6b4c86'];
    CITY.forEach(function (b, i) {
      var col = cols[i % 5], y = CBASE - b.h, m = b.x + b.w / 2; H(c, [[b.x, CBASE + 30], [b.x, y], [b.x + b.w, y], [b.x + b.w, CBASE + 30]], col, { edge: 0.45, n: 5 });
      // 1: 緑青の大きな屋根（上は平ら）と屋根窓、2: 町工場のれんがの煙突、3: 時計のある高い建物（低い緑青の屋根）
      if (b.k === 1) { H(c, [[b.x - 3, y], [b.x + 3, y - 16], [b.x + b.w - 3, y - 16], [b.x + b.w + 3, y]], '#4d8a86', { edge: 0.5, n: 5 }); [0.3, 0.7].forEach(function (f) { var dx = b.x + b.w * f; H(c, [[dx - 4, y - 3], [dx - 4, y - 11], [dx + 4, y - 11], [dx + 4, y - 3]], '#3f706c', { n: 4 }); c.fillStyle = '#ffdc96'; c.fillRect(dx - 2, y - 9, 4, 5); }); H(c, [[b.x + b.w * 0.78, y - 14], [b.x + b.w * 0.78, y - 26], [b.x + b.w * 0.88, y - 26], [b.x + b.w * 0.88, y - 14]], '#5a3a60', { n: 4 }); }
      else if (b.k === 2) { H(c, [[b.x - 3, y], [b.x - 1, y - 6], [b.x + b.w + 1, y - 6], [b.x + b.w + 3, y]], '#8a6a96', { n: 5 }); var ct = Math.max(16, y - 62); H(c, [[m - 8, y - 5], [m - 5, ct], [m + 5, ct], [m + 8, y - 5]], '#7a4a5e', { n: 5 }); H(c, [[m - 7, ct], [m - 7, ct - 6], [m + 7, ct - 6], [m + 7, ct]], '#4a3458', { n: 4 }); [0.35, 0.7].forEach(function (f) { var d = lerp(y - 5, ct, f); Ln(c, [[m - 6.6, d], [m + 6.6, d]], 2, '#4a3458', 0.6); }); for (var k = 0; k < 3; k++) B(c, m + 7 + k * 9, ct - 10 - k * 6, 5 + k * 3, 4 + k * 1.6, '#b7a6d4', 0.26 - k * 0.05); }
      else if (b.k === 3) { H(c, [[b.x - 3, y], [b.x - 3, y - 9], [b.x + b.w + 3, y - 9], [b.x + b.w + 3, y]], '#8a6a96', { n: 5 }); H(c, [[b.x - 1, y - 9], [b.x + 4, y - 17], [b.x + b.w - 4, y - 17], [b.x + b.w + 1, y - 9]], '#4d8a86', { n: 4 }); E(c, m, y + 10, 9, 9, '#f2e6c8', { n: 4 }); Ln(c, [[m, y + 10], [m, y + 4]], 1.4, '#3a2e50'); Ln(c, [[m, y + 10], [m + 5, y + 12]], 1.4, '#3a2e50'); }
      else if (b.sh > 0.45) { H(c, [[b.x - 2, y], [b.x - 1, y - 7], [b.x + b.w * 0.24, y - 9], [b.x + b.w * 0.26, y - 18], [b.x + b.w * 0.4, y - 20], [m, y - 29], [b.x + b.w * 0.6, y - 20], [b.x + b.w * 0.74, y - 18], [b.x + b.w * 0.76, y - 9], [b.x + b.w + 1, y - 7], [b.x + b.w + 2, y]], wc.shade(col, -0.2), { edge: 0.5, n: 5 }); }
      else { H(c, [[b.x - 2, y], [m, y - 26], [b.x + b.w + 2, y]], '#8a4a66', { edge: 0.5, n: 5 }); H(c, [[b.x + b.w * 0.7, y - 10], [b.x + b.w * 0.7, y - 28], [b.x + b.w * 0.82, y - 28], [b.x + b.w * 0.82, y - 6]], '#5a3a60', { n: 4 }); }
    });
    cityWin(function (x, y, w, h) { c.fillStyle = 'rgba(30,20,62,0.6)'; c.fillRect(x, y, w, h); }); wc.fadeBottom(c, 1280, CBASE - 6, CBASE + 34, 1);
    c.save(); c.globalCompositeOperation = 'source-atop'; var g = c.createLinearGradient(0, 60, 0, CBASE + 20); g.addColorStop(0, 'rgba(130,100,170,0.08)'); g.addColorStop(1, 'rgba(150,110,180,0.5)'); c.fillStyle = g; c.fillRect(0, 0, 1280, 260); c.restore();
  }, 1.5);
  var WINC = ['#ffdc96', '#ff9a86', '#8fe8f2', '#8fa2ff', '#d3a0ff'];
  WINC.forEach(function (col, k) { def('win' + k, 1280, 260, 0, 0, function (c) { cityWin(function (x, y, w, h, v) { c.fillStyle = wc.rgba(wc.shade(col, v * 0.3), 0.75 + v * 0.25); c.fillRect(x, y, w, h); c.fillStyle = 'rgba(60,30,70,0.4)'; c.fillRect(x + w / 2 - 0.5, y, 1, h); }); }, 1.5); });
  def('tram', 120, 76, 60, 62, function (c) {
    H(c, [[-48, -8], [-50, -22], [50, -22], [48, -8]], '#c9a24a', { n: 5 }); H(c, [[-48, -22], [-48, -40], [48, -40], [48, -22]], '#f0e3c0', { n: 5 }); H(c, [[-52, -40], [-48, -47], [48, -47], [52, -40]], '#5a5f52', { n: 5 }); H(c, [[-30, -47], [-27, -51], [27, -51], [30, -47]], '#6f7464', { n: 4 });
    for (var i = 0; i < 7; i++) { c.fillStyle = '#ffe9ae'; c.fillRect(-43 + i * 12.6, -37, 9.4, 13); c.strokeStyle = wc.rgba(INK, 0.7); c.lineWidth = 1; c.strokeRect(-43 + i * 12.6, -37, 9.4, 13); } [-30, -5, 8, 32].forEach(function (x, k) { D(c, x, -28, 3, 3.4, ['#4a3a50', '#5a4a3a', '#3a4a5a', '#5a3a4a'][k], 0.9); c.fillStyle = wc.rgba(['#4a3a50', '#5a4a3a', '#3a4a5a', '#5a3a4a'][k], 0.9); c.fillRect(x - 3.4, -26, 6.8, 3); });
    Ln(c, [[-48, -15], [48, -15]], 1.6, '#8a4a34', 0.8); [-26, 26].forEach(function (x) { E(c, x, -5, 6, 6, '#4a4250', { n: 4 }); }); Ln(c, [[-10, -50], [14, -62]], 1.8, '#3a3444'); D(c, 49, -14, 3, 3, '#fff3c8');
  });
  def('fwheel', 170, 170, 85, 85, function (c) { var i; for (i = 0; i < 12; i++) Ln(c, [[0, 0], [COS(i / 12 * TAU) * 66, SIN(i / 12 * TAU) * 66]], 1, '#cbb6e2', 0.75); [66, 58, 26].forEach(function (R, k) { c.strokeStyle = wc.rgba('#d9c8ee', k ? 0.6 : 0.9); c.lineWidth = k ? 1.1 : 2.2; c.beginPath(); c.arc(0, 0, R, 0, 7); c.stroke(); }); D(c, 0, 0, 5, 5, '#e8c878'); });
  def('gond', 22, 26, 11, 5, function (c) { Ln(c, [[-6, 6], [0, 0], [6, 6]], 1, '#d9c8ee'); W(c, [[-8, 6], [8, 6], [6, 16], [-6, 16]], '#b05a78', { hard: true, v: 0.04, n: 5 }); Ln(c, [[-9, 5], [9, 5]], 2, '#e8c878'); });
  def('bike', 92, 92, 46, 84, function (c) { [-24, 22].forEach(function (x) { c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(x, -14, 13, 0, 7); c.stroke(); for (var k = 0; k < 6; k++) Ln(c, [[x, -14], [x + COS(k) * 12, -14 + SIN(k) * 12]], 0.6, INK, 0.5); }); Ln(c, [[-24, -14], [-10, -34], [16, -36], [22, -14]], 2.2, '#7a3b52'); Ln(c, [[-10, -34], [0, -14], [16, -36]], 2.2, '#7a3b52'); Ln(c, [[-24, -14], [0, -14]], 2.2, '#7a3b52'); Ln(c, [[16, -36], [14, -46], [21, -48]], 2, INK); W(c, [[-14, -38], [-12, -62], [0, -66], [6, -56], [2, -38]], '#3a3558', { v: 0.03 }); Ln(c, [[0, -60], [9, -50], [18, -47]], 4, '#3a3558'); Ln(c, [[-4, -38], [6, -26], [1, -14]], 5, '#2c2844'); D(c, 2, -72, 6.4, 6.8, '#e8c6a4'); H(c, [[-6, -74], [-5, -81], [8, -81], [10, -74]], '#2c2844'); W(c, [[-4, -62], [-16, -60], [-26, -54], [-14, -56]], '#a5566a', { v: 0.05 }); D(c, 24, -40, 3, 3, '#fff0bd'); });
  var WC = { id: null, cur: 0, prev: 0, t: 9, k: 0 };
  function fire(c, S, pen, x, y, R, q, col, i) { // 花火
    var n = 22, j, up = 0.22, e, a; if (q < up) { e = q / up; var yy = lerp(400, y, 1 - Math.pow(1 - e, 2)); if (pen) { c.beginPath(); c.moveTo(x, yy + 26); c.lineTo(x, yy); c.stroke(); return; } c.strokeStyle = wc.rgba(col, 0.6); c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + SIN(yy * 0.1) * 2, yy + 34); c.lineTo(x, yy); c.stroke(); if (x < 690) S.glow(x, yy, 12, col, 0.7); return; }
    e = (q - up) / (1 - up); a = 1 - Math.pow(e, 2.2); var g = 1 - Math.pow(1 - e, 3); for (var ring = 0; ring < 3; ring++) { var m = n - ring * 6, rr = R * g * (1 - ring * 0.3); c.beginPath(); for (j = 0; j < m; j++) { var an = j / m * TAU + ring * 0.4 + i, w = 0.9 + 0.2 * hash(i, j, ring), dx = COS(an) * rr * w, dy = SIN(an) * rr * w * 0.94 + e * e * 26; c.moveTo(x + dx * 0.72, y + dy * 0.72 + e * 3); c.lineTo(x + dx, y + dy); } if (pen) c.stroke(); else { c.strokeStyle = wc.rgba(ring === 1 ? wc.shade(col, 0.5) : col, a * 0.85); c.lineWidth = 1.5 + (1 - e) * 1.4; c.stroke(); if (ring === 0) { c.fillStyle = wc.rgba(wc.shade(col, 0.55), a); c.beginPath(); for (j = 0; j < m; j++) { var b = j / m * TAU + i, v = 0.9 + 0.2 * hash(i, j, 0); c.moveTo(x + COS(b) * rr * v + 2, y + SIN(b) * rr * v * 0.94 + e * e * 26); c.arc(x + COS(b) * rr * v, y + SIN(b) * rr * v * 0.94 + e * e * 26, 1.9, 0, 7); } c.fill(); } } }
    if (!pen && x < 690) { S.glow(x, y, R * (0.6 + 0.7 * g), col, 0.4 * a * (1 - e * 0.4)); if (e < 0.2) S.glow(x, y, 46, '#ffffff', 0.5 * (1 - e * 5)); }
  }
  SC.atom = {
    back: function (ctx, sim, clock, SX, S) {
      var t = sim.stageT(), off = sim.penX() * 0.12, i, HY = 300, base = HY + CBASE - 100;
      prep('atom', ['city', 'win0', 'tram', 'fwheel', 'gond', 'win1', 'win2', 'win3', 'win4', 'bike'], sim, ['city', 'tram', 'fwheel', 'gond']);
      // 跳ぶたびに、窓の灯の色が変わる
      if (WC.id !== sim) { WC.id = sim; WC.cur = WC.prev = 0; WC.t = 9; WC.k = 0; } if (S.tintK > WC.k + 0.2) { WC.prev = WC.cur; WC.cur = S.tint[0] > 1 && S.tint[2] < 0.8 ? 1 : S.tint[0] < 0.7 ? 2 : 3 + (WC.n = (WC.n || 0) + 1) % 2; WC.t0 = clock; } WC.k = S.tintK; var wk = WC.t0 == null ? 1 : st(clock - WC.t0, 0, 1.1); if (clock < (WC.t0 || 0)) WC.t0 = null;
      world(ctx, S, sim, true, function (c, pen) {
        // 花火（遊園地の夜）
        for (i = 0; i < 17; i++) { var T0 = i < 3 ? 6 + i * 6 : 23.2 + (i - 3) * 0.74 + hash(i, 1, 4) * 0.4, q = (t - T0) / 2.5; if (q <= 0 || q >= 1) continue; fire(c, S, pen, 130 + hash(i, 2, 4) * 520 + (i < 3 ? 60 : 0), 92 + hash(i, 3, 4) * 74, 46 + hash(i, 4, 4) * 44, q, ['#ff8a7a', '#7fe0ea', '#8a9cff', '#c98aff', '#ffd7a0'][i % 5], i); }
        // 観覧車
        var fx = mod(1010 - off - 60, 1280) - 60, fy = base - 88; if (fx > -90 && fx < 1060) { c.save(); c.strokeStyle = pen ? PEN : '#b7a2d2'; c.lineWidth = pen ? 1.2 : 2.6; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx - 26, base + 6); c.moveTo(fx, fy); c.lineTo(fx + 26, base + 6); c.stroke(); c.restore(); put(c, 'fwheel', fx, fy, { rot: clock * 0.22 }); for (i = 0; i < 12; i++) { var a = clock * 0.22 + i / 12 * TAU, gx = fx + COS(a) * 66, gy = fy + SIN(a) * 66; put(c, 'gond', gx, gy, { rot: SIN(clock * 2 + i) * 0.1 }); if (!pen && gx < 680 && gx > 20) S.glow(gx, gy, 9, WINC[(i + WC.cur) % 5], 0.45); } }
        strip(c, 'city', off, HY - 100); if (!pen) { c.save(); strip(c, 'win' + WC.prev, off, HY - 100, 1 - wk); strip(c, 'win' + WC.cur, off, HY - 100, wk); c.restore(); } else strip(c, 'win0', off, HY - 100, 0.0);
        // 夜の路面電車
        for (i = 0; i < 2; i++) { var tx = 1050 - mod(t * 62 - 260 - i * 900, 1800), ty = base + 2; if (tx > -80 && tx < 1060) { if (!pen) { c.strokeStyle = 'rgba(40,24,70,0.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(tx - 160, ty - 60); c.lineTo(tx + 160, ty - 60); c.stroke(); } put(c, 'tram', tx, ty, { fl: true, rot: SIN(clock * 9) * 0.006 }); if (!pen && tx < 670 && tx > 20) { S.glow(tx, ty - 28, 70, '#ffdf9a', 0.3); S.glow(tx - 52, ty - 14, 26, '#fff3cf', 0.6); if (SIN(clock * 5.3 + i) > 0.94) S.glow(tx - 12, ty - 60, 22, '#cfd8ff', 0.95); } } }
        // 街の人。傘をさして歩く
        if (!pen) for (i = 0; i < 7; i++) { var px = mod(i * 170 + clock * (i % 2 ? 11 : -13) - off * 1.25, 1000) - 40; if (px > NX) continue; var w = Math.abs(SIN(clock * 5 + i)) * 1.4; c.fillStyle = 'rgba(38,24,72,0.85)'; c.beginPath(); c.ellipse(px, base - 2 - w, 3.4, 8, 0, 0, 7); c.fill(); c.beginPath(); c.arc(px, base - 13 - w, 3, 0, 7); c.fill(); if (t > 15 && i % 3 !== 1) { c.beginPath(); c.arc(px, base - 19 - w, 9, Math.PI, 0); c.fill(); } }
        // 軌道の輪をまわる、小さな光。ときどき跳ぶ
        for (i = 0; i < 3; i++) { var ax = 480 - mod(sim.penX() * 0.16, 900) + i * 900 - 450, ay = 290 + SIN(i * 2.1) * 46; if (ax < -240 || ax > 900) continue; var cyc = clock * 0.42 + i * 0.4, n = Math.floor(cyc), f = cyc - n, m0 = 1 + Math.floor(hash(n, i, 5) * 4), m1 = 1 + Math.floor(hash(n + 1, i, 5) * 4), jump = st(f, 0.9, 1), R0 = m0 * m0 * 11 + 26, R1 = m1 * m1 * 11 + 26, Rr = lerp(R0, R1, jump), an = clock * (2.2 / m0) + i, ex = ax + COS(an) * Rr, ey = ay + SIN(an) * Rr / 1.04; if (ey > 30) starDot(c, S, pen, ex, ey, 2.4, 0.95); if (!pen && m0 !== m1 && f > 0.86) { var k = (f - 0.86) / 0.14; c.globalAlpha = SIN(k * 3.14); c.strokeStyle = WINC[1 + (m0 + m1) % 4]; c.lineWidth = 1.8; c.beginPath(); for (var j = 0; j <= 24; j++) { var d = j * 5 + k * 60, wx = ex + COS(an) * d - SIN(an) * SIN(j * 0.9) * 5, wy = ey + SIN(an) * d + COS(an) * SIN(j * 0.9) * 5; if (j) c.lineTo(wx, wy); else c.moveTo(wx, wy); } c.stroke(); c.globalAlpha = 1; if (ex < 690) S.glow(ex, ey, 40, WINC[1 + (m0 + m1) % 4], 0.6 * SIN(k * 3.14)); } }
      });
      // 雪
      var sn = st(t, 15, 20); if (sn > 0) { ctx.save(); S.clipPast(ctx); ctx.fillStyle = 'rgba(248,246,255,0.85)'; ctx.beginPath(); for (i = 0; i < 70 * sn; i++) { var z = 0.5 + hash(i, 4, 6), sx = mod(hash(i, 1, 6) * 860 + SIN(clock * 0.8 + i) * 16 - sim.penX() * (0.1 + 0.18 * z), 860) - 70, sy = mod(hash(i, 2, 6) * 560 + clock * (24 + 26 * z), 560) - 10, sr = 1 + z * 1.2; ctx.moveTo(sx + sr, sy); ctx.arc(sx, sy, sr, 0, 7); } ctx.fill(); ctx.restore(); }
    },
    front: function (ctx, sim, clock, SX, S) {
      var cam = sim.penX(), t = sim.stageT(), i; world(ctx, S, sim, false, function (c, pen) {
        // 自転車と、街灯が手前を過ぎる
        var bx = 1300 - mod(cam * 1.05 - 500 + clock * 10, 2600); put(c, 'bike', bx, 556, { fl: true, s: 0.9, rot: SIN(clock * 6) * 0.02 }); if (!pen && bx > 10 && bx < 680) S.glow(bx - 22, 520, 34, '#fff0bd', 0.6);
        if (!pen && t > 16) for (i = 0; i < 12; i++) { var x = mod(i * 97 - cam * 1.3 + SIN(clock + i) * 14, 1040) - 60, up = i % 2, y = up ? mod(i * 31 + clock * 46, 80) - 10 : 480 + mod(i * 23 + clock * 46, 70); if (x < NX - 20) { c.globalAlpha = 0.75 * (up ? 1 - Math.max(0, y - 40) / 40 : 1); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, 3.2 + (i % 3), 0, 7); c.fill(); c.globalAlpha = 1; } }
      });
    },
    mood: function (sim) { var t = sim.stageT(); return [[0.86, 0.86, 1.06], 0.22 * st(t, 15, 22)]; }
  };

  // ---- ふるえる粒 ----
  RVART.brown = ['bpool', 'bgr0', 'bgr1', 'bgr2'];
  pool('bpool', 300, 230, '#9fd3de', { c2: '#b9e2e4', k: 0.28, a: 0.55, draw: function (c, r) { for (var i = 0; i < 12; i++) { c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2; c.beginPath(); c.ellipse((r() - 0.5) * 160, (r() - 0.5) * 120, 14 + r() * 24, 5 + r() * 6, 0, 3.4, 5.8); c.stroke(); } }, over: function (c) { c.strokeStyle = 'rgba(40,84,110,0.45)'; c.lineWidth = 1.6; c.beginPath(); spl([[-104, -10], [-84, -62], [-20, -84], [52, -76], [100, -30], [98, 28], [58, 72], [-14, 82], [-80, 60]], 6, true).forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.stroke(); } });
  [0, 1, 2].forEach(function (k) { def('bgr' + k, 44, 44, 22, 22, function (c, r) { var cols = ['#d9a441', '#c9763f', '#a9b24e']; E(c, 0, 0, 13, 11, cols[k], { v: 0.1 }); for (var i = 0; i < 14; i++) { var a = i / 14 * TAU; Ln(c, [[COS(a) * 12, SIN(a) * 10], [COS(a) * 16, SIN(a) * 14]], 1.4, wc.shade(cols[k], -0.4), 0.8); } D(c, -4, -4, 3.4, 2.4, '#fff4d0', 0.8); }); });
  function walk(i, n) { var x = 0, y = 0, k; for (k = Math.max(0, n - 60); k < n; k++) { x += hash(i, k, 11) - 0.5; y += hash(i, k, 12) - 0.5; } return [x, y]; }
  DUR.brown = 6.6;
  RV.brown = function (ctx, R, clock, S) {
    var e = env(R, 0.9), g = R.grade > 1 ? 13 : 8, cx = anc(R, 0.14, -232), cy = 172, i, j, fr = R.t * 11, n = Math.floor(fr), f = fr - n; if (e < 0.01) return; ctx.globalAlpha = e * 0.9; put(ctx, 'bpool', cx, cy, { s: (0.84 + 0.1 * e) }); reline(ctx, R, cx - 150, cx + 150, e);
    // 見えない分子が、粒をつつく
    ctx.fillStyle = 'rgba(30,70,104,0.55)'; ctx.beginPath(); for (i = 0; i < 70; i++) { var mx = cx + (hash(i, 1, 21) - 0.5) * 176 + SIN(R.t * (7 + i % 5) + i * 3) * 9, my = cy + (hash(i, 2, 21) - 0.5) * 124 + COS(R.t * (6 + i % 7) + i * 5) * 9; ctx.moveTo(mx + 1.3, my); ctx.arc(mx, my, 1.3, 0, 7); } ctx.fill(); ctx.globalAlpha = e;
    for (i = 0; i < g; i++) {
      var ox = cx + (hash(i, 3, 22) - 0.5) * 148, oy = cy + (hash(i, 4, 22) - 0.5) * 100, s0 = 11, px, py, p0 = walk(i, n + 60), tx = ox, ty = oy, acc = [], x = p0[0], y = p0[1]; for (j = n; j > n - 20 && j > 0; j--) { acc.push([ox + x * s0, oy + y * s0]); x -= hash(i, j + 59, 11) - 0.5; y -= hash(i, j + 59, 12) - 0.5; }
      var nx = hash(i, n + 60, 11) - 0.5, ny = hash(i, n + 60, 12) - 0.5, ff = sm(Math.min(1, f * 1.6)); px = cl(ox + (p0[0] + nx * ff) * s0, cx - 100, cx + 100); py = cl(oy + (p0[1] + ny * ff) * s0, cy - 72, cy + 72);
      ctx.strokeStyle = 'rgba(120,60,40,0.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(px, py); acc.forEach(function (q) { ctx.lineTo(cl(q[0], cx - 100, cx + 100), cl(q[1], cy - 72, cy + 72)); }); ctx.stroke(); put(ctx, 'bgr' + i % 3, px, py, { s: 0.62 + 0.34 * hash(i, 5, 23), rot: R.t * (hash(i, 6, 2) - 0.5) * 6 });
      if (f < 0.25 && px < 690) { ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(px - nx * 30, py - ny * 30, 3 + f * 18, 0, 7); ctx.stroke(); }
    }
  };
  // ---- 逆に曲がる線（霧箱）----
  RVART.positron = ['cham'];
  def('cham', 300, 260, 150, 130, function (c, r) {
    E(c, 0, 0, 126, 108, '#1b2433', { v: 0.02, c2: '#2c3a4c', n: 9 }); for (var i = 0; i < 26; i++) wc.blob(c, (r() - 0.5) * 190, (r() - 0.5) * 150, 20 + r() * 26, 8 + r() * 10, { c: '#6c86a0', a: 0.1, n: 4, r: r, v: 0.4 }); c.save(); c.globalCompositeOperation = 'destination-over'; E(c, 0, 4, 138, 119, '#8a7a5a', { v: 0.015 }); c.restore(); c.strokeStyle = wc.rgba('#d8c48c', 0.85); c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, 131, 113, 0, 0, 7); c.stroke(); for (i = 0; i < 10; i++) { var a = i / 10 * TAU + 0.2; D(c, COS(a) * 132, SIN(a) * 114, 3.4, 3.4, '#5a4c34'); } H(c, [[-112, -4], [112, -4], [112, 4], [-112, 4]], '#7c8794', { a: 0.75, base: 0.4, edge: 0.4 }); Ln(c, [[-100, -56], [-80, -76], [-40, -94]], 4, '#dfeaf4', 0.25);
  }, 1.5);
  DUR.positron = 6.6;
  RV.positron = function (ctx, R, clock, S) {
    var e = env(R, 0.8), cx = anc(R, 0.1, -262), cy = 196, i, k, nE = R.grade > 1 ? 4 : 3; if (e < 0.01) return; ctx.globalAlpha = e; put(ctx, 'cham', cx, cy, { s: 0.86 + 0.06 * e }); reline(ctx, R, cx - 130, cx + 130, e);
    // ぱちっと光った点から、左右に分かれて巻く二本の霧
    for (k = 0; k < nE; k++) {
      var T0 = 0.9 + k * 1.35, q = (R.t - T0) / 1.1, age = R.t - T0; if (q <= 0) continue; var vx = cx + [0, -34, 42, 6][k], vy = cy + [66, 52, 58, 44][k], big = k ? 0.72 : 1, al = 1 - st(age, 2.6, 4.4);
      for (var sd = -1; sd < 2; sd += 2) { ctx.fillStyle = sd < 0 ? 'rgba(196,224,255,0.95)' : 'rgba(255,206,196,0.95)'; ctx.beginPath(); var x = vx, y = vy, an = -Math.PI / 2 + sd * 0.16, m = Math.floor(120 * cl(q, 0, 1)); for (i = 0; i < m; i++) { var f = i / 120; an += sd * (0.012 + 0.1 * f * f * f + 0.03 * f); x += COS(an) * 1.9 * big; y += SIN(an) * 1.9 * big; var sp = Math.min(3.4, age * 0.6 * (1 + f)); if (Math.pow((x - cx) / 118, 2) + Math.pow((y - cy) / 100, 2) > 1) break; for (var d = 0; d < 2; d++) { var jx = x + (hash(i, d, k * 2 + sd) - 0.5) * (2.4 + sp * 2), jy = y + (hash(i, d + 3, k * 2 + sd) - 0.5) * (2.4 + sp * 2) + age * 0.8, rr = (0.8 + hash(i, d, 9) * 0.9) * big; ctx.moveTo(jx + rr, jy); ctx.arc(jx, jy, rr, 0, 7); } } ctx.globalAlpha = e * al; ctx.fill(); if (q < 1 && x < 690) S.glow(x, y, 16, sd < 0 ? '#bfe0ff' : '#ffc0b0', 0.8 * e); }
      if (q < 0.4 && vx < 690) { S.glow(vx, vy, 40 * (1 - q), '#ffffff', 0.9 * e * (1 - q / 0.4)); }
      if (R.grade > 1 && vx < 690) S.glow(vx, vy - 60, 70, '#a9c6ff', 0.14 * e * al);
    } ctx.globalAlpha = e;
  };
  // ---- 13億年前のふるえ ----
  RVART.chirp = ['bhole'];
  def('bhole', 100, 100, 50, 50, function (c, r) { var i; for (i = 0; i < 4; i++) { c.strokeStyle = wc.rgba(['#ffd9a8', '#ffb884', '#f7e7d0', '#d8a0c0'][i], 0.5); c.lineWidth = 5 - i; c.beginPath(); c.ellipse(0, 0, 25 + i * 4, 23 + i * 3.4, 0.2 * i, r() * 3, r() * 3 + 5.4); c.stroke(); } E(c, 0, 0, 22, 22, '#0b0a14', { v: 0.02, c2: '#15122a', ec: '#000000' }); c.strokeStyle = 'rgba(255,236,206,0.95)'; c.lineWidth = 1.8; c.beginPath(); c.arc(0, 0, 23, 0, 7); c.stroke(); });
  DUR.chirp = 6.8;
  RV.chirp = function (ctx, R, clock, S) {
    var e = env(R, 1, 1.2), cx = anc(R, 0.1, -262), cy = 178, t = R.t, M = 3.4, i, j, post = t - M, g = R.grade > 1; if (e < 0.01) return; ctx.save(); ctx.beginPath(); ctx.rect(-60, -60, NX + 40, 700); ctx.clip();
    // ほんの少しずつ速く、近く
    var f = cl(t / M, 0, 1), d = 92 * Math.pow(1 - f * 0.985, 0.42), ph = 2.2 * t + 10 * Math.pow(f, 4) * (1.2), amp = post < 0 ? 2 + 9 * f * f : 14 * Math.exp(-post * 1.1);
    function wave(r) { var ret = r / 190, tt = t - ret, ff = cl(tt / M, 0, 1), p = 2 * (2.2 * tt + 12 * Math.pow(ff, 4)); var A = tt < M ? 2 + 10 * ff * ff : 16 * Math.exp(-(tt - M) * 2.2); return tt < 0 ? 0 : A * Math.exp(-r / 260); }
    // 時空の布
    ctx.strokeStyle = 'rgba(226,216,255,0.5)'; ctx.lineWidth = 1.1; ctx.beginPath(); for (j = 0; j < 22; j++) { var hz = j < 10, on = false; for (i = 0; i <= 22; i++) { var gx = hz ? -210 + i * 19.1 : -198 + (j - 10) * 36, gy = hz ? -112 + j * 26 : -112 + i * 10.6, r = Math.sqrt(gx * gx + gy * gy * 1.4), a = Math.atan2(gy, gx), w = wave(r) * SIN(r * 0.13 - t * (6 + 7 * f) + 2 * a), pull = -26 * Math.exp(-r / 46) * (post < 0 ? 1 : 1); var qx = cx + gx + COS(a) * (w + pull), qy = cy + gy * 0.92 + SIN(a) * (w + pull); if (gx * gx / 48000 + gy * gy / 15000 > 1) { on = false; continue; } if (on) ctx.lineTo(qx, qy); else { ctx.moveTo(qx, qy); on = true; } } } ctx.globalAlpha = e; ctx.stroke();
    // 広がる輪
    for (i = 0; i < 9; i++) { var T0 = post < 0 && i < 6 ? null : M + (i - 6) * 0.16, rr, al; if (i < 6) { rr = mod(t * (70 + 60 * f) + i * 46, 276); al = 0.35 * (1 - rr / 276) * (post < 0 ? 1 : Math.exp(-post)); } else { if (post < (i - 6) * 0.16) continue; rr = (post - (i - 6) * 0.16) * 190; al = 0.85 * Math.exp(-(post - (i - 6) * 0.16) * 0.9); } ctx.globalAlpha = e * al; ctx.strokeStyle = i < 6 ? '#cfc2ff' : '#fff0d8'; ctx.lineWidth = i < 6 ? 2 : 4 - (i - 6); ctx.beginPath(); for (j = 0; j <= 40; j++) { var an = j / 40 * TAU, rx = rr * (1 + 0.04 * SIN(an * 2 + t * 5)); if (j) ctx.lineTo(cx + COS(an) * rx, cy + SIN(an) * rx * 0.8); else ctx.moveTo(cx + COS(an) * rx, cy + SIN(an) * rx * 0.8); } ctx.stroke(); } ctx.globalAlpha = e;
    if (post < 0) { for (i = 0; i < 2; i++) { var a2 = ph + i * Math.PI, x = cx + COS(a2) * d, y = cy + SIN(a2) * d * 0.5; for (j = 1; j < 9; j++) { var at2 = a2 - j * 0.12; ctx.globalAlpha = e * 0.3 * (1 - j / 9); ctx.fillStyle = '#ffd6a8'; ctx.beginPath(); ctx.arc(cx + COS(at2) * d, cy + SIN(at2) * d * 0.5, 9 - j * 0.8, 0, 7); ctx.fill(); } ctx.globalAlpha = e; put(ctx, 'bhole', x, y, { s: i ? 0.84 : 1, rot: -t * 2 }); if (x < 690) S.glow(x, y, 46, '#ffc890', 0.35 * e); } }
    else { put(ctx, 'bhole', cx, cy, { s: 1.5 + 0.12 * SIN(post * 18) * Math.exp(-post * 2.4), rot: -t }); S.glow(cx, cy, 120 + 200 * Math.exp(-post * 2), '#ffe6c8', 0.75 * Math.exp(-post * 1.5) * e); S.glow(cx, cy, 80, '#ffc890', 0.3 * e); }
    if (g) for (i = 0; i < 16; i++) { var m = mod(i / 16 + t * 0.2, 1), gx2 = cx + COS(i * 2.4) * (40 + m * 190), gy2 = cy + SIN(i * 2.4) * (30 + m * 120); if (gx2 < 690 && gx2 > 30) S.glow(gx2, gy2, 7, '#e8dcff', 0.7 * e * SIN(m * 3.14)); }
    ctx.restore();
  };

  // ======== 十一夜 道程（1914年 日本）: 春から秋、夕暮れへ ========
  var RB = wc.ridge(1280, 10, 34, [[1, 6], [3, 4], [7, 2]], 81);
  function bankArt(c, r, aut) {
    var g = aut ? '#c9ae5e' : '#9bb36a', g2 = aut ? '#b58a4a' : '#7d9a56', i;
    wc.hill(c, RB, 150, { c: g, c2: g2, cb: wc.shade(g, 0.2), a: 0.95, n: 8, edge: 0.35, gt: 20, base: 0.9, r: r, ec: '#4a5a34' });
    for (i = 0; i < 3; i++) { c.strokeStyle = wc.rgba(aut ? '#8a6a30' : '#5d7a3e', 0.45); c.lineWidth = 1.2; c.beginPath(); for (var x = 0; x <= 1280; x += 16) { var y = wc.yAt(RB, x) + 16 + i * 14 + SIN(x * 0.01 + i) * 2; if (x) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
    for (i = 0; i < 190; i++) { var px = r() * 1280, py = wc.yAt(RB, px) + 12 + r() * 46; Ln(c, [[px, py], [px + (r() - 0.5) * 2, py - 3 - r() * 4]], 1, aut ? '#9a7a34' : '#6a8a46', 0.6); }
    [[150, 0], [470, 1], [820, 0], [1100, 2]].forEach(function (h, k) { wc.put(c, 1280, h[0], 60, k + 9, function (x, q) { x.translate(0, wc.yAt(RB, h[0]) + 4); H(x, [[-26, 0], [-26, -18], [24, -18], [24, 0]], '#d9c8a8', { edge: 0.4 }); W(x, [[-34, -16], [-14, -38], [12, -38], [32, -16]], aut ? '#8a6a42' : '#9a8256', { v: 0.04 }); Ln(x, [[-12, -36], [10, -36]], 2, '#5a4a36'); x.fillStyle = 'rgba(60,44,40,0.65)'; x.fillRect(-18, -12, 9, 12); x.fillRect(6, -12, 12, 8); if (h[1] === 1) { x.save(); x.translate(44, 0); T.round(x, q, 40, aut ? '#c96a3a' : '#7f9a5a', '#5d463e'); if (aut) wc.dots(x, 0, -28, 14, 9, 9, 1.4, 2.2, '#e07a2a', 0.95, q); x.restore(); } }); });
    // 電信柱（横木は柱のいちばん上。T の形）と、たるんだ電線
    for (i = 0; i < 16; i++) { var tx = 40 + i * 80; Ln(c, [[tx, wc.yAt(RB, tx) + 2], [tx, wc.yAt(RB, tx) - 26]], 1.6, '#6a5448', 0.8); Ln(c, [[tx - 5, wc.yAt(RB, tx) - 26], [tx + 5, wc.yAt(RB, tx) - 26]], 1.4, '#6a5448', 0.8); D(c, tx - 4, wc.yAt(RB, tx) - 27.5, 1.2, 1.2, '#efe6d6', 0.9); D(c, tx + 4, wc.yAt(RB, tx) - 27.5, 1.2, 1.2, '#efe6d6', 0.9); } c.strokeStyle = 'rgba(70,60,60,0.45)'; c.lineWidth = 0.8; c.beginPath(); for (i = 0; i < 16; i++) { var x0 = 40 + i * 80, x1 = x0 + 80; c.moveTo(x0 + 4, wc.yAt(RB, x0) - 27); c.quadraticCurveTo(x0 + 40, (wc.yAt(RB, x0) + wc.yAt(RB, x1)) / 2 - 20, x1 - 4, wc.yAt(RB, x1) - 27); } c.stroke();
    wc.fadeBottom(c, 1280, 70, 150, 1);
  }
  def('bankS', 1280, 150, 0, 0, function (c, r) { bankArt(c, r, false); }, 1.5);
  def('bankA', 1280, 150, 0, 0, function (c, r) { bankArt(c, r, true); }, 1.5);
  def('cumulo', 460, 330, 230, 320, function (c, r) { var i; for (i = 0; i < 26; i++) { var f = i / 26, y = -20 - f * 260 + (r() - 0.5) * 30, w = 150 - f * 70 + r() * 40; wc.blob(c, (r() - 0.5) * 160 * (1 - f * 0.5), y, w * 0.6, 40 + r() * 30, { c: i % 3 ? '#ffffff' : '#e9eef4', a: 0.55, n: 6, r: r, v: 0.3, edge: 0.05 }); } for (i = 0; i < 9; i++) wc.blob(c, -60 + i * 18, -14, 70, 22, { c: '#c9d2de', a: 0.35, n: 5, r: r, v: 0.3 }); });
  def('kite', 70, 84, 35, 40, function (c) { W(c, [[-24, -30], [24, -30], [27, -2], [24, 28], [-24, 28], [-27, -2]], '#f2ead8', { hard: true, v: 0.03 }); W(c, [[-14, -14], [-4, -20], [10, -10], [16, 2], [6, 4], [-2, -6], [-10, 6], [-18, 2]], '#2f4f86', { v: 0.03, edge: 0.3 }); D(c, 10, -18, 5, 5, '#c8402f', 0.9); Ln(c, [[-24, -30], [24, 28]], 0.8, '#7a6a5a', 0.6); Ln(c, [[24, -30], [-24, 28]], 0.8, '#7a6a5a', 0.6); });
  def('dfly', 34, 24, 17, 12, function (c) { [-1, 1].forEach(function (k) { W(c, [[-1, 0], [-8, k * 9], [-15, k * 10], [-12, k * 4]], '#e8eef2', { a: 0.5, base: 0.3, edge: 0.5, ec: '#7a6a6a', ew: 0.6, v: 0.02, hard: true }); W(c, [[1, 0], [7, k * 9], [13, k * 9], [10, k * 3]], '#e8eef2', { a: 0.5, base: 0.3, edge: 0.5, ec: '#7a6a6a', ew: 0.6, v: 0.02, hard: true }); }); Ln(c, [[-2, 0], [-16, 0.6]], 2.4, '#c8402f'); D(c, 2, 0, 2.6, 2.4, '#a33a2a'); });
  def('gink', 20, 20, 10, 16, function (c) { W(c, [[0, 0], [-8, -7], [-6, -13], [0, -11], [6, -13], [8, -7]], '#f0c02a', { v: 0.04, edge: 0.4, ec: '#9a7a1a', hard: true }); Ln(c, [[0, 0], [0, 4]], 1, '#9a7a1a'); });
  // もみじの葉（七つに裂けた、ぎざぎざの葉と、葉の筋と柄）。星の形に見えないように
  def('momi', 24, 24, 12, 11, function (c) {
    var p = [], j, L = [5, 7.4, 8.6, 9.4, 8.6, 7.4, 5], A = [];
    for (j = 0; j < 7; j++) { var a = (-90 + (j - 3) * 40) * Math.PI / 180, l = L[j]; A.push(a); p.push([COS(a - 0.35) * 2.6, SIN(a - 0.35) * 2.6]); [[-0.2, 0.62], [-0.13, 0.74], [-0.09, 0.7], [-0.04, 0.86], [0, 1], [0.04, 0.86], [0.09, 0.7], [0.13, 0.74], [0.2, 0.62]].forEach(function (s) { p.push([COS(a + s[0]) * l * s[1], SIN(a + s[0]) * l * s[1]]); }); }
    p.push([0, 1.8]); W(c, p, '#d0502c', { hard: true, v: 0.03, edge: 0.4, c2: '#b8402a' });
    A.forEach(function (a, k) { Ln(c, [[0, 1], [COS(a) * L[k] * 0.78, SIN(a) * L[k] * 0.78]], 0.55, '#8a2e1c', 0.55); }); Ln(c, [[0, 1.5], [0.6, 7.5]], 1.1, '#8a2e1c', 0.9);
  });
  def('susuki', 220, 120, 0, 110, function (c, r) { for (var i = 0; i < 16; i++) { var x = 10 + r() * 200, h = 60 + r() * 50, a = 0.25 + r() * 0.4; L(c, [[x, 4], [x + h * a * 0.4, -h * 0.6], [x + h * a, -h]], 2, '#8a8a52', 0.9); wc.brush(c, [[x + h * a, -h], [x + h * a + 10, -h - 6], [x + h * a + 20, -h + 4]], { w0: 7, w1: 2, c: '#efe2c4', a: 0.85, r: r, rough: 0.4 }); } });
  def('nanoha', 220, 90, 0, 84, function (c, r) { for (var i = 0; i < 18; i++) { var x = 6 + r() * 210, h = 34 + r() * 40; L(c, [[x, 4], [x + 2, -h]], 2, '#6f8a46', 0.9); wc.dots(c, x + 2, -h - 4, 7, 6, 10, 1.6, 2.6, ['#f3d43a', '#f0c22a'], 0.95, r); } });
  function season(t) { return { sum: st(t, 8.5, 11) * (1 - st(t, 18, 21)), aut: st(t, 18, 23), dusk: st(t, 31, 38) }; }
  SC.road = {
    back: function (ctx, sim, clock, SX, S) {
      var boss = sim.stage.boss, t = boss ? 2 : sim.stageT(), s = season(t), off = sim.penX() * 0.2, i, cam = sim.penX();
      prep('road', ['bankS', 'bankA', 'cumulo', 'kite', 'dfly', 'gink', 'momi', 'loco', 'coach', 'smoke', 'susuki', 'nanoha'], sim, ['loco', 'coach', 'kite', 'cumulo']);
      world(ctx, S, sim, true, function (c, pen) {
        // 夏の入道雲
        if (!boss && s.sum > 0.01) put(c, 'cumulo', 250 - (t - 9) * 4, 330, { s: 0.6 + 0.5 * st(t, 8.5, 14), a: 0.9 * s.sum });
        // 春の凧。糸の先に子ども
        if (!boss && t < 11) { var kx = 470 - t * 18, ky = 110 + SIN(clock * 0.9) * 14, ka = 1 - st(t, 9, 11); c.save(); c.globalAlpha *= ka; c.strokeStyle = pen ? PEN : 'rgba(80,70,60,0.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(kx, ky + 24); c.quadraticCurveTo(kx - 70, ky + 120, kx - 120, 330); c.stroke(); for (var tl = 0; tl < 2; tl++) { c.beginPath(); c.moveTo(kx - 10 + tl * 20, ky + 26); c.quadraticCurveTo(kx - 18 + tl * 20 + SIN(clock * 3 + tl) * 12, ky + 60, kx - 4 + tl * 18 + SIN(clock * 2.4 + tl) * 16, ky + 94); c.strokeStyle = pen ? PEN : 'rgba(200,64,47,0.7)'; c.lineWidth = 2; c.stroke(); } put(c, 'kite', kx, ky, { rot: SIN(clock * 1.3) * 0.12, s: 0.8 }); c.restore(); }
        // 田の土手と汽車
        strip(c, 'bankS', off, 300, 1 - s.aut); strip(c, 'bankA', off, 300, s.aut);
        if (!boss) { var trx = 1020 - (t - 23) * 52, tr = Math.round(trx); if (trx > -360 && trx < 1080) { var ty = 300 + wc.yAt(RB, mod(trx + off, 1280)) + 2; for (i = 0; i < 6; i++) { var a = mod(clock * 0.45 + i / 6, 1); put(c, 'smoke', trx + 28 + a * 70, ty - 22 - a * 52, { s: 0.3 + a * 1.1, a: 0.85 * (1 - a) }); } for (i = 0; i < 5; i++) { var cx2 = trx + (i ? 28 + i * 31 : 0); put(c, i ? 'coach' : 'loco', cx2, 300 + wc.yAt(RB, mod(cx2 + off, 1280)) + 3, { s: 0.5, fl: true }); if (!pen && i && s.dusk > 0.1 && cx2 < 680) S.glow(cx2, 300 + wc.yAt(RB, mod(cx2 + off, 1280)) - 8, 22, '#ffd98a', 0.6 * s.dusk); } } }
        // 夕暮れの家の灯
        if (!pen && s.dusk > 0.05) [[150], [470], [820], [1100]].forEach(function (h) { var hx = mod(h[0] - off, 1280); if (hx < 680 && hx > 20) S.glow(hx - 13, 300 + wc.yAt(RB, h[0]) - 6, 18, '#ffcf7e', 0.7 * s.dusk); });
        // 空をゆく鳥: 春はつばめ、夏はしらさぎ、秋はがんの列、夕べはからす
        if (boss) { for (i = 0; i < 3; i++) fly(c, pen, mod(i * 260 + clock * 12, 900) - 60, 120 + i * 30, 0.5, SIN(clock * 3 + i) * 0.5, { c: '#9aa0aa', c2: '#7a8090' }); return; }
        if (t < 10) for (i = 0; i < 5; i++) { var sx = mod(i * 190 + clock * 70, 1000) - 80, sy = 90 + i * 22 + SIN(clock * 2 + i) * 20; fly(c, pen, sx, sy, 0.7, SIN(clock * 12 + i), Object.assign({ a: 1 - st(t, 8, 10) }, SWF)); }
        if (t > 9 && t < 20) for (i = 0; i < 3; i++) { var ex = 120 + (t - 9) * 46 + i * 34, ey = 130 + i * 14 + SIN(clock * 0.8 + i) * 6; fly(c, pen, ex, ey, 1.05, SIN(clock * 2.4 + i * 0.7) * 0.9, { neck: 1, c: '#ffffff', c2: '#e3e6ea', cw: '#f6f7f8', bill: '#e2b23a' }); }
        if (t > 19 && t < 32) for (i = 0; i < 11; i++) { var row = i % 2 ? 1 : -1, k = Math.ceil(i / 2), gx = 40 + (t - 19) * 52 - k * 24, gy = 92 + k * 9 * row + SIN(clock * 0.7) * 6; fly(c, pen, gx, gy, 0.72, SIN(clock * 3.2 - k * 0.5) * 0.8, { neck: 1, c: '#8a7a6a', c2: '#6a5a4c', cw: '#9a8a78', nc: '#4a3a34', bill: '#3a3434' }); }
        if (t > 31) for (i = 0; i < 6; i++) { var cxw = 660 - (t - 31) * 40 - i * 46 + SIN(i * 3) * 20, cyw = 120 + i * 11 + SIN(clock + i) * 6; fly(c, pen, cxw, cyw, 0.66, SIN(clock * 6 + i * 2), { fl: true, c: '#2c2830', c2: '#3a3440', cw: '#2c2830', bill: '#2c2830' }); }
        // 赤とんぼ
        if (t > 18 && t < 34) for (i = 0; i < 7; i++) { var dx = mod(i * 133 + clock * (14 + i * 3) + SIN(clock * 0.9 + i) * 30 - cam * 0.3, 760) - 40, dv = dx > 20 && dx < 660 ? sim.trailAt(cam + dx - NX) : null, dy = (dv == null ? 300 : dv) - 40 - 30 * hash(i, 2, 8) + SIN(clock * 1.7 + i) * 10; put(c, 'dfly', dx, dy, { sy: 0.7 + 0.3 * SIN(clock * 40 + i), rot: SIN(clock * 0.8 + i) * 0.2, a: st(t, 18, 20) * (1 - st(t, 32, 34)) }); }
        // 一番星
        if (s.dusk > 0.2) starDot(c, S, pen, 560, 70, 2, s.dusk);
      });
      // 秋の葉が舞う
      if (!boss && s.aut > 0.01) { ctx.save(); S.clipPast(ctx); for (i = 0; i < 22; i++) { var lx = mod(i * 77 + SIN(clock * 0.7 + i) * 30 - cam * (0.4 + hash(i, 2, 2) * 0.4) - clock * 20, 820) - 60, ly = mod(hash(i, 3, 2) * 540 + clock * (30 + 20 * hash(i, 4, 2)), 600) - 30; MODE = 0; put(ctx, i % 3 ? 'gink' : 'momi', lx, ly, { rot: clock * (1 + hash(i, 5, 2)) + i, sx: COS(clock * 2 + i), a: s.aut }); } ctx.restore(); }
    },
    front: function (ctx, sim, clock, SX, S) {
      var cam = sim.penX(), t = sim.stageT(), s = season(t), i; world(ctx, S, sim, false, function (c, pen) {
        for (i = 0; i < 3; i++) { var x = 1200 - mod(cam * 1.4 + i * 700, 2100); put(c, 'nanoha', x, 560, { a: 1 - s.aut, rot: SIN(clock * 1.3 + i) * 0.02 }); put(c, 'susuki', x + 300, 560, { a: s.aut, sk: SIN(clock * 1.1 + i) * 0.12 }); }
        if (s.aut > 0.01 && !pen) for (i = 0; i < 5; i++) { var lx = mod(i * 211 - cam * 1.6 - clock * 30, 1100) - 80, ly = 20 + mod(i * 37 + clock * 40, 50); put(c, 'gink', lx, ly, { s: 1.8, rot: clock * 2 + i, sx: COS(clock * 3 + i), a: s.aut }); }
      });
    },
    mood: function (sim) { if (sim.stage.boss) return [[0.8, 0.8, 0.9], 0.18]; var s = season(sim.stageT()); if (s.dusk > 0) return [[lerp(1.05, 0.78, s.dusk), lerp(0.74, 0.62, s.dusk), lerp(0.52, 0.84, s.dusk)], 0.45 + 0.1 * s.dusk]; if (s.aut > 0) return [[1.05, 0.74, 0.52], 0.45 * s.aut]; return [[0.86, 0.96, 0.84], 0.16 * s.sum]; }
  };

  // ---- 歩いて測った海岸 ----
  RVART.coast = ['ino0', 'ino1', 'ino2', 'ino3', 'ino4', 'ino5', 'ino6', 'ino7', 'pine', 'sail', 'wavb'];
  var INO = [{ c: '#4a5f86', hat: 'straw', hc: '#d9bf86', l: '#3a3444' }, { c: '#7a5a4a', hat: 'straw', hc: '#d9bf86', l: '#4a4048' }, { c: '#5a6a5a', hat: 'straw', hc: '#c9ae76', l: '#3a3444' }, { c: '#6a4a5a', hat: 'straw', hc: '#d9bf86', l: '#4a4048' }];
  INO.forEach(function (o, i) { [0, 1].forEach(function (f) { def('ino' + (i * 2 + f), 64, 60, 30, 54, function (c) { var w = f ? 1.6 : -1.2; if (i === 1) { Ln(c, [[6, -18], [22, -10]], 1.6, '#5a4636'); E(c, 24, -6, 6.5, 6.5, '#b98a52', { n: 4 }); Ln(c, [[24, -12], [24, 0]], 1, INK, 0.6); Ln(c, [[18, -6], [30, -6]], 1, INK, 0.6); } fig(c, 0, 0, 34, Object.assign({ w: w, arm: i === 0 ? [[-2, 6], [3.4, -6]] : i === 1 ? [[3.6, 3], [4, 3.6]] : i === 2 ? [[4.6, 2], [3, 5]] : [[-2.6, 5], [2.4, 5.4]] }, o)); if (i === 0) { Ln(c, [[5.4, -26], [6, -50]], 1.4, '#5a4636'); W(c, [[6, -50], [16, -50], [16, -30], [6, -32]], '#f4eee2', { hard: true, v: 0.02, edge: 0.4 }); } if (i === 3) { Ln(c, [[2, -14], [4, 0]], 1, '#5a4636'); H(c, [[0, -16], [10, -16], [10, -12], [0, -12]], '#8a6a42'); } }); }); });
  def('pine', 60, 70, 30, 66, function (c, r) { T.pine(c, r, 60, '#3f6a52'); });
  def('sail', 40, 44, 20, 38, function (c) { W(c, [[-14, 0], [14, 0], [10, 6], [-10, 6]], '#7a5a40', { hard: true, v: 0.02 }); Ln(c, [[0, 0], [0, -32]], 1.2, '#5a4636'); W(c, [[1, -30], [14, -26], [14, -6], [1, -4]], '#f4ecd8', { v: 0.03 }); });
  def('wavb', 120, 40, 60, 20, function (c) { for (var i = 0; i < 5; i++) for (var j = 0; j < 2; j++) { var x = -50 + i * 25 + j * 12, y = -6 + j * 12; for (var k = 0; k < 3; k++) { c.strokeStyle = wc.rgba(k ? '#ffffff' : '#3a6a9a', 0.75); c.lineWidth = k ? 1 : 1.6; c.beginPath(); c.arc(x, y, 11 - k * 3.4, Math.PI, TAU); c.stroke(); } } });
  DUR.coast = 6.6;
  RV.coast = function (ctx, R, clock, S) {
    var e = env(R, 0.5), p = R.pts, i, q = cl(0.2 + R.t * 0.2, 0, 0.97), n = p.length, k; if (e < 0.01) return; ctx.globalAlpha = e;
    // 線の上側に、海の帯と波
    ctx.save(); ctx.beginPath(); for (i = 0; i < n; i++) { var pp = p[i]; if (i) ctx.lineTo(pp[0], pp[1] - 2); else ctx.moveTo(pp[0], pp[1] - 2); } for (i = n - 1; i >= 0; i--) ctx.lineTo(p[i][0], p[i][1] - 58 - 8 * SIN(i * 0.3)); ctx.closePath(); ctx.fillStyle = 'rgba(120,170,206,0.55)'; ctx.fill(); ctx.clip(); for (i = 0; i < 9; i++) { var wq = at(p, i / 9 + 0.04); if (wq[0] < NX - 20) put(ctx, 'wavb', wq[0], wq[1] - 28 + SIN(clock * 1.4 + i) * 2, { s: 0.6, a: 0.8 }); } ctx.restore();
    // 朱の測線を、歩いたところまで
    ctx.strokeStyle = '#c8402f'; ctx.lineWidth = 2.2; ctx.setLineDash([6, 3]); ctx.beginPath(); for (i = 0; i <= Math.floor(q * (n - 1)); i++) { if (i) ctx.lineTo(p[i][0], p[i][1] - 4); else ctx.moveTo(p[i][0], p[i][1] - 4); } ctx.stroke(); ctx.setLineDash([]);
    for (i = 0; i < 6; i++) { var u = 0.08 + i * 0.15; if (u > q - 0.04) break; var pq = at(p, u), gr = cl((q - u) * 6, 0, 1); put(ctx, 'pine', pq[0], pq[1] + 2, { s: 0.7 * (0.3 + 0.7 * gr) * (i % 2 ? 0.8 : 1), fl: i % 2 }); }
    for (i = 0; i < 2; i++) { var sq = at(p, 0.2 + i * 0.4), bx = sq[0] - 40 + R.t * 6; if (bx < NX - 30) put(ctx, 'sail', bx, sq[1] - 30 + SIN(clock * 1.6 + i) * 2, { s: 0.8 }); }
    // 一行の人たち
    for (k = 0; k < 4; k++) { var u2 = q - 0.035 * (3 - k) - 0.01, pk = at(p, u2), pk2 = at(p, u2 + 0.01); if (pk[0] > NX - 20 || u2 < 0) continue; put(ctx, 'ino' + (k * 2 + (Math.floor(clock * 4 + k) % 2)), pk[0], pk[1] + 2, { s: 0.92, rot: Math.atan2(pk2[1] - pk[1], pk2[0] - pk[0]) * 0.5 }); }
    if (R.grade > 1) for (i = 0; i < 8; i++) { var gq = at(p, mod(i / 8 + clock * 0.03, 1) * q); if (gq[0] < 690) S.glow(gq[0], gq[1] - 6, 10, '#ffb09a', 0.6 * e); }
  };
  // ---- キョクアジサシ ----
  RVART.tern = ['icesea', 'floe0', 'floe1', 'aurora'];
  pool('icesea', 520, 140, '#a9d4de', { c2: '#cfe8ea', k: 0.34, a: 0.5, draw: function (c, r) { for (var i = 0; i < 18; i++) { c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1.4; c.beginPath(); var x = (r() - 0.5) * 420, y = (r() - 0.5) * 80; c.moveTo(x, y); c.lineTo(x + 20 + r() * 40, y); c.stroke(); } } });
  [0, 1].forEach(function (k) { def('floe' + k, 120, 80, 60, 60, function (c, r) { W(c, k ? [[-40, 0], [-30, -20], [-10, -26], [4, -50], [18, -30], [40, -14], [48, 0]] : [[-50, 0], [-40, -12], [-8, -16], [20, -12], [44, -4], [50, 0]], '#f4fbff', { hard: true, v: 0.06, edge: 0.5, ec: '#6a9ab8' }); W(c, k ? [[4, -50], [18, -30], [40, -14], [48, 0], [14, 0]] : [[20, -12], [44, -4], [50, 0], [10, 0]], '#bcdcea', { a: 0.6, base: 0.2, edge: 0, hard: true }); W(c, [[-48, 0], [48, 0], [36, 12], [-36, 12]], '#8fc4d8', { a: 0.4, base: 0.2, edge: 0, hard: true }); }); });
  def('aurora', 520, 200, 260, 190, function (c, r) { for (var i = 0; i < 46; i++) { var x = -240 + i * 10.5 + (r() - 0.5) * 6, h = 90 + 70 * SIN(i * 0.22) + r() * 30; wc.brush(c, [[x, -10], [x + 4, -h * 0.5], [x + 8, -h]], { w0: 9, w1: 3, c: i % 4 ? '#9ff0c8' : '#c8a8f0', a: 0.12, r: r, rough: 0.3 }); } });
  DUR.tern = 6.8;
  RV.tern = function (ctx, R, clock, S) {
    var fr = friend(R), e = env(R, 0.8), cx = fr ? R.x0 + 130 : anc(R, 0.12, -280), cy = fr ? R.pts[45][1] - 70 : 168, i, n = fr ? 7 : R.grade > 1 ? 14 : 10, q = R.t / R.dur; if (e < 0.01) return;
    if (!fr) { ctx.globalAlpha = e * 0.9; put(ctx, 'aurora', cx, cy - 60, { sx: 1 + 0.03 * SIN(clock * 0.7), sk: 0.08 * SIN(clock * 0.5), a: 0.8 }); put(ctx, 'icesea', cx, cy + 6, { s: 0.8 }); reline(ctx, R, cx - 230, cx + 230, e); put(ctx, 'floe0', cx - 100 + R.t * 3, cy + 18, { s: 0.8 }); put(ctx, 'floe1', cx + 90 + R.t * 3, cy + 16, { s: 0.65 }); put(ctx, 'floe0', cx + 10 + R.t * 3, cy + 28, { s: 0.45, fl: true }); }
    ctx.globalAlpha = e; for (i = 0; i < n; i++) { var k = Math.ceil(i / 2), sd = i % 2 ? 1 : -1, fx = cx - 200 + q * 400 + SIN(q * 6 + i) * 6 - k * 20, fy = cy - 70 + k * 9 * sd + 30 * COS(q * TAU + 0.6) + SIN(clock * 1.2 + i) * 4; if (fr) { fx = cx - 140 + R.t / 4.2 * 300 - k * 18; fy = cy + k * 8 * sd; } fly(ctx, false, fx, fy, 0.82 - k * 0.02, SIN(clock * 9 + i * 1.3), { fork: 1, c: '#fbfbfa', c2: '#c9d0d8', cw: '#eef1f4', cap: '#1e1e28', bill: '#d8402c' }); }
    if (R.grade > 1) for (i = 0; i < 10; i++) { var sx = cx - 230 + mod(i * 53 + R.t * 30, 460), sy = cy - 120 + SIN(i * 3) * 50; if (sx < 690) S.glow(sx, sy, 8, '#e8fff4', 0.5 * e * Math.max(0, SIN(clock * 2 + i))); }
  };
  // ---- 背のびの線 ----
  RVART.grow = ['kid0', 'kid1', 'kid2', 'kid3', 'kid4', 'mom', 'hasira'];
  // 小さいころの子（足・腕・髪のある人の形。石の像に見えないように）。last は今の子
  function kid(c, h, col, last) {
    var u = h / 60, al = last ? 0.92 : 0.55, ec = wc.shade(col, -0.4), lg = last ? '#2a2031' : col; c.save(); c.scale(u, u);
    Ln(c, [[-4, -14], [-5, -1]], 4.4, lg, last ? 0.9 : 0.5); Ln(c, [[4, -14], [5, -1]], 4.4, lg, last ? 0.9 : 0.5);
    W(c, [[-10, -10], [-8, -22], [-10, -34], [-6, -40], [6, -40], [10, -34], [8, -22], [10, -10]], col, { a: al, base: 0.3, edge: 0.4, ec: ec, v: 0.04 });
    Ln(c, [[-8, -36], [-13, -27], [-12, -19]], 3.6, col, al * 0.9); Ln(c, [[8, -36], [13, -28], [15, -21]], 3.6, col, al * 0.9);
    E(c, 0, -49, 9.5, 10, last ? '#f7dcc0' : col, { a: last ? 0.95 : 0.55, base: 0.3, edge: 0.4, ec: ec });
    if (last) { W(c, [[-10, -50], [-9, -60], [0, -62], [9, -59], [10, -46], [6, -54], [-2, -55], [-6, -50]], '#2a2031', { v: 0.02 }); W(c, [[-8, -42], [8, -42], [9, -37], [-9, -37]], '#d8402c', { v: 0.02 }); Ln(c, [[-6, -39], [-16, -34], [-20, -27]], 4, '#d8402c'); }
    else W(c, [[-10, -49], [-9, -59], [0, -62], [9, -59], [10, -47], [5, -54], [-2, -55], [-6, -50]], wc.shade(col, -0.35), { a: 0.6, base: 0.3, edge: 0.3, ec: ec, v: 0.02 });
    c.restore();
  }
  [[22, 0], [34, 1], [46, 2], [58, 3], [72, 4]].forEach(function (k) { def('kid' + k[1], 50, 96, 25, 92, function (c) { if (k[1] === 0) { W(c, [[-16, 0], [-14, -10], [4, -14], [14, -8], [16, 0]], '#8a96b8', { a: 0.55, base: 0.3, edge: 0.4, v: 0.04 }); Ln(c, [[-10, -4], [-2, -9], [6, -8]], 1, '#5a6488', 0.5); E(c, 14, -16, 7, 7, '#8a96b8', { a: 0.55, base: 0.3, edge: 0.4 }); W(c, [[9, -19], [12, -24], [18, -23], [20, -17], [16, -20]], '#5a6488', { a: 0.6, base: 0.3, edge: 0.3, v: 0.02 }); } else kid(c, k[0], k[1] === 4 ? '#31508f' : '#8a96b8', k[1] === 4); }); });
  // お母さんの影（たもとのある着物、まとめた髪、子のほうへのばす手。赤い襟巻きのはしが風になびく）
  def('mom', 60, 150, 30, 146, function (c) {
    var col = '#8a88c2', o = { a: 0.5, base: 0.25, edge: 0.35, v: 0.04 }, hc = '#4a4670';
    Ln(c, [[-4, -10], [-6, -1]], 3.2, col, 0.5); Ln(c, [[4, -10], [7, -1]], 3.2, col, 0.5);
    W(c, [[-11, -98], [-20, -80], [-23, -60], [-15, -58], [-11, -74]], wc.shade(col, -0.12), o);
    W(c, [[-16, -6], [-11, -50], [-12, -86], [-9, -102], [9, -102], [12, -86], [11, -50], [17, -6], [0, -4]], col, o);
    Ln(c, [[-6, -100], [3, -78], [5, -50], [8, -8]], 1, wc.shade(col, -0.4), 0.45);
    W(c, [[8, -97], [20, -84], [28, -76], [25, -70], [17, -72], [12, -60], [8, -72]], col, o); E(c, 29, -74, 2.6, 2.6, col, o);
    E(c, 1, -114, 10, 11, col, o); W(c, [[-10, -112], [-11, -124], [-2, -130], [9, -127], [11, -117], [5, -122], [-4, -121], [-7, -110]], hc, { a: 0.62, base: 0.3, edge: 0.3, v: 0.03 }); E(c, -12, -121, 5, 5, hc, { a: 0.62, base: 0.3, edge: 0.3 });
    W(c, [[-9, -104], [10, -104], [11, -99], [-10, -98]], '#d8402c', { a: 0.85, v: 0.02 }); Ln(c, [[-8, -101], [-16, -97], [-23, -100], [-28, -95]], 3.6, '#d8402c', 0.85);
  });
  def('hasira', 40, 170, 20, 166, function (c, r) { H(c, [[-11, 0], [-10, -160], [10, -160], [11, 0]], '#b9895a', { c2: '#9a6a40' }); for (var i = 0; i < 9; i++) L(c, [[-6 + r() * 4, -10 - i * 17], [-5 + r() * 4, -20 - i * 17]], 1, '#7a5030', 0.5); });
  DUR.grow = 6.8;
  RV.grow = function (ctx, R, clock, S) {
    var fr = friend(R), e = env(R, 0.6), p = R.pts, i, us = [0.08, 0.24, 0.44, 0.66, 0.88], hs = [22, 34, 46, 58, 72], end = at(p, 0.99); if (e < 0.01) return; ctx.globalAlpha = e;
    if (!fr && end[0] < NX + 10) { put(ctx, 'hasira', end[0] - 6, end[1] + 2, { s: 0.9 }); for (i = 0; i < 5; i++) { var hk = cl((R.t - 0.4 - i * 0.45) / 0.3, 0, 1); if (hk <= 0) continue; ctx.strokeStyle = i === 4 ? '#c8402f' : '#4a3a5a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(end[0] - 15, end[1] - hs[i] * 0.86 * 0.9 - 8); ctx.lineTo(end[0] - 15 + 18 * hk, end[1] - hs[i] * 0.86 * 0.9 - 8); ctx.stroke(); } }
    // お母さんの影は、だんだん薄れていく
    var m = at(p, 0.15), ma = cl((R.t - 0.2) / 0.5, 0, 1) * (1 - st(R.t, 2.4, 3.6)); if (m[0] < NX - 20) put(ctx, 'mom', m[0] + 4, m[1] + 2, { a: ma, s: 0.9 });
    for (i = 0; i < 5; i++) { var k = cl((R.t - 0.25 - i * 0.45) / 0.35, 0, 1); if (k <= 0) continue; var q = at(p, us[i]); if (q[0] > NX - 16) continue; put(ctx, 'kid' + i, q[0], q[1] + 2, { s: (0.4 + 0.6 * sm(k)) * (fr ? 0.8 : 1), a: k }); }
    if (R.grade > 1) for (i = 0; i < 6; i++) { var gq = at(p, i / 5); if (gq[0] < 690) S.glow(gq[0], gq[1] - 30, 22, '#ffe2b0', 0.3 * e * (0.6 + 0.4 * SIN(clock * 2 + i))); }
  };

  // ======== 六夜 声の線（1860年 パリ、煤の紙）: 声が聞かれた時、煤が晴れて色がつく ========
  var FARH = []; (function () { var r = wc.rng(3), i; for (i = 0; i < 30; i++) { var px = i * 43 + r() * 12, w = 34 + r() * 20, h = 60 + r() * 60; FARH.push([px, w, h]); } })();
  def('sootSky', 960, 540, 0, 0, function (c, r) {
    var g = c.createLinearGradient(0, 0, 0, 440), i; g.addColorStop(0, '#1d2a52'); g.addColorStop(0.45, '#3c4677'); g.addColorStop(0.75, '#8a6f8c'); g.addColorStop(0.93, '#e0a986'); g.addColorStop(1, '#f2c98e'); c.fillStyle = g; c.fillRect(0, 0, 960, 440);
    for (i = 0; i < 18; i++) wc.blob(c, r() * 960, 40 + r() * 300, 70 + r() * 90, 12 + r() * 16, { c: i % 3 ? '#5a5f8c' : '#b58aa0', a: 0.35, n: 6, r: r, v: 0.3 }); for (i = 0; i < 90; i++) D(c, r() * 960, r() * 260, 0.5 + r() * 0.9, null, '#fff6e0', 0.4 + r() * 0.5);
    for (i = 0; i < 6; i++) D(c, 430, 130, 34 + i * 16, null, '#ffe9c0', 0.07); E(c, 430, 130, 34, 34, '#fff2cf', { v: 0.012, edge: 0.3, ec: '#c9a878', c2: '#f4e2b4' }); [[-10, -8, 8], [9, 6, 6], [-4, 14, 4]].forEach(function (k) { D(c, 430 + k[0], 130 + k[1], k[2], null, '#e3cf9e', 0.6); });
    g = c.createLinearGradient(0, 430, 0, 540); g.addColorStop(0, '#5a5f86'); g.addColorStop(1, '#2a3156'); c.fillStyle = g; c.fillRect(0, 430, 960, 110); for (i = 0; i < 70; i++) { var x = r() * 960, y = 436 + r() * 100; Ln(c, [[x, y], [x + 10 + r() * 30, y]], 1.4, r() > 0.6 ? '#f2c98e' : '#8fa0c8', 0.5); }
  }, 1);
  def('sootFar', 1280, 300, 0, 160, function (c, r) {
    var cols = ['#d9c7a2', '#e6d2ae', '#cdb48e', '#e2c9a8', '#d6bf9a'], roof = ['#5a6a8c', '#4f5f80', '#66708c']; FARH.forEach(function (h, i) { var px = h[0], w = h[1], hh = h[2], y = 270; H(c, [[px, y], [px, y - hh], [px + w, y - hh], [px + w, y]], cols[i % 5], { edge: 0.45, n: 5 }); H(c, [[px, y - hh], [px + 5, y - hh - 18], [px + w - 5, y - hh - 18], [px + w, y - hh]], roof[i % 3], { edge: 0.5, n: 5 }); H(c, [[px + w * 0.7 - 3, y - hh - 30], [px + w * 0.7 + 3, y - hh - 30], [px + w * 0.7 + 3, y - hh - 16], [px + w * 0.7 - 3, y - hh - 16]], '#8a5a4a', { n: 4 }); for (var k = 0; k < 4; k++) { c.fillStyle = hash(i, k, 3) > 0.45 ? '#ffd98a' : '#3a3a58'; c.fillRect(px + 6 + (k % 2) * (w * 0.45), y - hh + 12 + Math.floor(k / 2) * 24, w * 0.22, 13); } });
    // 大きな建物（石の壁、マンサードの屋根、屋根窓、煙突、下は店）。煤の絵は themes_c.js の sootBlock と同じ形
    wc.put(c, 1280, 640, 120, 3, function (x) {
      var k, j; x.translate(0, -160);
      [-42, 42].forEach(function (a) { H(x, [[a - 7, 240], [a - 7, 202], [a + 7, 202], [a + 7, 240]], '#9a6250', { edge: 0.5 }); H(x, [[a - 9, 203], [a - 9, 198], [a + 9, 198], [a + 9, 203]], '#6a4038', { edge: 0.5 }); [-3, 3].forEach(function (b) { H(x, [[a + b - 2, 198], [a + b - 2, 191], [a + b + 2, 191], [a + b + 2, 198]], '#b5765a', { n: 4 }); }); });
      H(x, [[-80, 272], [-64, 236], [64, 236], [80, 272]], '#56668a', { edge: 0.5 }); H(x, [[-76, 440], [-76, 272], [76, 272], [76, 440]], '#dcc8a2', { edge: 0.5 }); H(x, [[20, 440], [20, 272], [76, 272], [76, 440]], '#b9a27e', { a: 0.35, base: 0.1, edge: 0 });
      [-58, -20, 20, 58].forEach(function (a) { H(x, [[a - 7, 264], [a - 7, 248], [a + 7, 248], [a + 7, 264]], '#cdb68e', { edge: 0.4 }); E(x, a, 248, 7, 5, '#cdb68e', { edge: 0.4 }); x.fillStyle = hash(a + 99, 1, 3) > 0.4 ? '#ffd98a' : '#3a3a58'; x.fillRect(a - 4, 249, 8, 12); });
      for (k = 0; k < 4; k++) for (j = 0; j < 6; j++) { x.fillStyle = hash(j, k, 7) > 0.5 ? '#ffd98a' : '#3a3a58'; x.fillRect(-67 + j * 23.6, 282 + k * 28, 11, 17); }
      Ln(x, [[-74, 301], [74, 301]], 1.6, '#3a3240', 0.85); Ln(x, [[-74, 357], [74, 357]], 1.6, '#3a3240', 0.85);
      [-50, 0, 50].forEach(function (a, i) { H(x, [[a - 18, 440], [a - 18, 404], [a + 18, 404], [a + 18, 440]], '#6a3a34', { edge: 0.4 }); x.fillStyle = '#ffe2a0'; x.fillRect(a - 13, 410, 26, 18); H(x, [[a - 21, 404], [a - 21, 398], [a + 21, 398], [a + 21, 404]], ['#c8503a', '#5a8a6a', '#c8503a'][i], { n: 4 }); });
    });
  }, 1);
  def('sootMid', 1280, 190, 0, 360, function (c) { for (var i = 0; i < 6; i++) { var x = 110 + i * 210; Ln(c, [[x, 160], [x, 24]], 3.2, '#2f4a3e'); H(c, [[x - 9, 24], [x - 12, 0], [x, -12], [x + 12, 0], [x + 9, 24]], '#3d5a4c', { edge: 0.6 }); D(c, x, 10, 6, 9, '#ffe2a0'); } }, 1);
  def('sootNear', 1280, 200, 0, 110, function (c) { [260, 900].forEach(function (px) { c.save(); c.translate(px, 0); W(c, [[-70, -36], [-40, -48], [0, -50], [46, -30], [46, 12], [0, 34], [-40, 28], [-70, 18]], '#9a6a3e', { v: 0.02, c2: '#7a4a2a' }); for (var k = 0; k < 5; k++) Ln(c, [[-60 + k * 24, -44 + Math.abs(k - 2) * 2], [-60 + k * 24, 26 - Math.abs(k - 2) * 2]], 2, '#c9a24a', 0.8); E(c, -70, -9, 9, 27, '#5a3a24'); Ln(c, [[-40, 30], [-46, 90]], 3, '#5a3a24'); Ln(c, [[30, 24], [36, 90]], 3, '#5a3a24'); Ln(c, [[84, 24], [84, 90]], 3, '#5a3a24'); E(c, 84, -6, 30, 30, '#e8dcc4', { edge: 0.5 }); E(c, 84, -6, 22, 22, '#f4ead4', { edge: 0.3 }); c.restore(); }); }, 1);
  def('balloon', 84, 130, 42, 118, function (c, r) { W(c, [[-30, -86], [-36, -104], [-26, -122], [0, -128], [26, -122], [36, -104], [30, -86], [14, -62], [6, -54], [-6, -54], [-14, -62]], '#e6d3a8', { v: 0.02, c2: '#c9a878' }); [-18, 0, 18].forEach(function (x) { W(c, [[x - 5, -126], [x + 5, -126], [x * 0.6 + 4, -58], [x * 0.6 - 4, -58]], '#b5473a', { v: 0.02, a: 0.85 }); }); Ln(c, [[-30, -88], [30, -88]], 1.4, '#7a4a2a', 0.8); Ln(c, [[-6, -54], [-9, -22]], 0.8, INK); Ln(c, [[6, -54], [9, -22]], 0.8, INK); H(c, [[-11, -22], [11, -22], [9, -8], [-9, -8]], '#8a5a34'); D(c, -4, -24, 3, 3, '#e8c6a4'); D(c, 4, -25, 3, 3, '#e8c6a4'); H(c, [[-2, -27], [-2, -32], [3, -32], [3, -27]], '#2a2430'); });
  [0, 1].forEach(function (f) { def('fiacre' + f, 130, 70, 66, 64, function (c) { var a = f ? 1 : -1;
    [[-48, -22], [-16, -22]].forEach(function (w) { E(c, w[0], w[1] + 12, 11, 11, '#c9a24a', { n: 4 }); for (var k = 0; k < 6; k++) Ln(c, [[w[0], w[1] + 12], [w[0] + COS(k + f) * 10, w[1] + 12 + SIN(k + f) * 10]], 1, '#5a3a24'); });
    H(c, [[-60, -14], [-62, -44], [-48, -50], [-12, -50], [-6, -14]], '#2f2a3a'); H(c, [[-56, -40], [-50, -46], [-36, -46], [-36, -30], [-56, -30]], '#f0d9a0'); Ln(c, [[-6, -14], [30, -20]], 2, '#4a3a2a');
    fig(c, -12, -46, 22, { c: '#3a3a50', hat: 'top', hc: '#1e1a24', arm: [[3, 3], [4, 2.4]] });
    W(c, [[18, -40], [44, -42], [50, -38], [56, -52], [62, -56], [68, -50], [62, -44], [58, -30], [48, -24], [22, -24], [14, -30]], '#7a5038', { v: 0.03 }); Ln(c, [[52, -50], [60, -58]], 3, '#3a2a20'); Ln(c, [[16, -36], [8, -26]], 2.4, '#3a2a20');
    [[22, 1], [28, -1], [44, 1], [50, -1]].forEach(function (l, k) { var s = l[1] * a * 6; Ln(c, [[l[0], -26], [l[0] + s * 0.5, -14], [l[0] + s, 0]], 3, '#6a4430'); });
  }); });
  def('rail', 420, 80, 0, 70, function (c) { Ln(c, [[0, -60], [420, -60]], 5, '#2a2626'); Ln(c, [[0, 0], [420, 0]], 6, '#2a2626'); for (var i = 0; i < 14; i++) { var x = 15 + i * 30; Ln(c, [[x, -60], [x, 0]], 2.4, '#2a2626'); c.strokeStyle = '#2a2626'; c.lineWidth = 2; c.beginPath(); c.arc(x + 15, -40, 8, Math.PI * 0.6, Math.PI * 2.4); c.stroke(); c.beginPath(); c.arc(x + 15, -18, 7, Math.PI * 1.6, Math.PI * 3.4); c.stroke(); } [[80, 'b'], [300, 'g']].forEach(function (k) { W(c, [[k[0] - 30, -62], [k[0] + 30, -62], [k[0] + 24, -80], [k[0] - 24, -80]], '#8a5a3c', { hard: true, v: 0.03 }); for (var j = 0; j < 5; j++) { D(c, k[0] - 22 + j * 11, -86, 7, 6, k[1] === 'b' ? '#c8503a' : '#6a9a5a'); D(c, k[0] - 20 + j * 11, -92, 5, 5, k[1] === 'b' ? '#e2805a' : '#8ab86a'); } }); }, 2);
  function sootScene(c, pen, sim, t, clock, S, col) {
    var cam = sim.penX(), i, f8 = cam * 0.08, h = sim.stage.heard || 99;
    // 煙突のけむり
    c.save(); c.lineCap = 'round'; c.strokeStyle = pen ? PEN : col ? 'rgba(236,230,236,0.45)' : 'rgba(246,236,214,0.38)'; c.lineWidth = pen ? 1 : 2; c.beginPath(); for (i = 0; i < 30; i += 3) { var hx = mod(FARH[i][0] + FARH[i][1] * 0.7 - f8, 1280), hy = 430 - FARH[i][2] - 30; if (hx > C.W + 20 || (pen ? hx < NX - 40 : hx > NX + 30)) continue; c.moveTo(hx, hy); for (var k = 1; k < 9; k++) c.lineTo(hx + k * 3 + SIN(clock * 1.4 - k * 0.7 + i) * k * 1.4, hy - k * 7); } c.stroke(); c.restore();
    // 気球
    var bx = 1000 - t * 30, by = 120 + SIN(clock * 0.4) * 10; put(c, 'balloon', bx, by + 60, { rot: SIN(clock * 0.6) * 0.04 });
    // 辻馬車
    var fx = 1060 - (t - 4) * 40; if (fx > -140 && fx < 1080) put(c, 'fiacre' + (Math.floor(clock * 4) % 2), fx, 452 + Math.abs(SIN(clock * 8)) * 1.2, { s: 0.78, fl: false });
    // 声が聞かれた時、大きな建物の屋根から鳩が飛びたつ
    var cx = mod(640 - f8, 1280), q = t - h - 0.2; if (q > 0 && q < 7) for (i = 0; i < 16; i++) { var a = -1.2 - hash(i, 2, 3) * 1.4, v = 60 + hash(i, 3, 3) * 80, dx = cx + (i % 2 ? 42 : -42) + COS(a) * v * q, dy = 214 + SIN(a) * v * q * 0.8 + q * q * 2; fly(c, pen, dx, dy, 0.55 + 0.2 * hash(i, 4, 3), SIN(clock * 12 + i * 2), { fl: COS(a) < 0, c: '#f6f2ea', c2: '#c9c6cc', cw: '#ebe7ea' }); }
    // フォノトグラフ: 輪がまわり、声の波がラッパに入っていく
    for (i = 0; i < 2; i++) { var px = mod([260, 900][i] - cam * 0.48 + 200, 1280) - 200; if (px < -160 || px > C.W + 100 || (pen ? px + 120 < NX : px - 100 > NX)) continue; var wy = 444, rot = clock * 2.2; c.save(); c.strokeStyle = pen ? PEN : col ? '#7a5a2a' : 'rgba(246,236,214,0.85)'; c.lineWidth = pen ? 1 : 1.6; c.beginPath(); for (var s2 = 0; s2 < 6; s2++) { c.moveTo(px + 84, wy); c.lineTo(px + 84 + COS(rot + s2 * 1.047) * 21, wy + SIN(rot + s2 * 1.047) * 21); } c.stroke(); var loud = t > 4.6 && t < 22 ? 1 : 0.35; c.lineWidth = pen ? 1 : 1.4; for (s2 = 0; s2 < 4; s2++) { var m = mod(clock * 0.9 + s2 / 4, 1), rr = 10 + (1 - m) * 70; c.globalAlpha = (pen ? 0.6 : 0.8) * SIN(m * 3.14) * loud; c.beginPath(); c.arc(px - 70 + 4, wy - 9, rr, Math.PI * 0.62, Math.PI * 1.38); c.stroke(); } c.restore(); }
  }
  function bloomPath(ctx, k, clock) { var R = k * 980, i, n = 44; ctx.beginPath(); for (i = 0; i <= n; i++) { var a = i / n * TAU, rr = R * (1 + 0.1 * SIN(a * 5 + 1.3) + 0.06 * SIN(a * 11 + clock * 0.6)) + 30 * (hash(i % n, 2, 5) - 0.5); if (i) ctx.lineTo(620 + COS(a) * rr, 300 + SIN(a) * rr * 0.8); else ctx.moveTo(620 + COS(a) * rr, 300 + SIN(a) * rr * 0.8); } ctx.closePath(); }
  SC.soot = {
    back: function (ctx, sim, clock, SX, S) {
      var t = sim.stageT(), h = sim.stage.heard || 99, k = st(t, h, h + 6), cam = sim.penX(), i;
      prep('soot', ['balloon', 'fiacre0', 'fiacre1', 'sootSky', 'sootFar', 'sootMid', 'sootNear', 'rail'], sim, ['balloon', 'fiacre0', 'fiacre1', 'rail']);
      if (k < 1) { ctx.save(); S.clipPast(ctx); MODE = 2; ctx.lineCap = ctx.lineJoin = 'round'; sootScene(ctx, false, sim, t, clock, S, false); MODE = 0; ctx.restore(); }
      if (k > 0) {
        ctx.save(); S.clipPast(ctx); if (k < 1) { bloomPath(ctx, k, clock); ctx.clip(); }
        ctx.globalAlpha = 0.96; ctx.drawImage(art('sootSky').c, 0, 0, 960, 540); ctx.globalAlpha = 1; strip(ctx, 'sootFar', cam * 0.08, 430); strip(ctx, 'sootMid', cam * 0.22, 384); strip(ctx, 'sootNear', cam * 0.48, 450);
        for (i = 0; i < 9; i++) { var x = mod(i * 140 + 60 - cam * 0.6, 1100) - 60, w = 26 + 20 * hash(i, 2, 9); ctx.strokeStyle = 'rgba(255,224,170,' + (0.35 + 0.25 * SIN(clock * 2 + i)) + ')'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x, 470 + (i % 4) * 14); ctx.lineTo(x + w, 470 + (i % 4) * 14); ctx.stroke(); }
        MODE = 0; sootScene(ctx, false, sim, t, clock, S, true); ctx.restore();
        if (k < 1) { ctx.save(); S.clipPast(ctx); ctx.strokeStyle = 'rgba(250,236,210,0.6)'; ctx.lineWidth = 2.5; bloomPath(ctx, k, clock); ctx.stroke(); ctx.fillStyle = 'rgba(40,34,34,0.8)'; for (i = 0; i < 60; i++) { var a = i / 60 * TAU + hash(i, 1, 1), rr = k * 980 * (1 + 0.1 * SIN(a * 5 + 1.3)) + hash(i, 2, 1) * 60, px = 620 + COS(a) * rr, py = 300 + SIN(a) * rr * 0.8 - hash(i, 3, 1) * 20; ctx.fillRect(px, py, 2 + hash(i, 4, 1) * 3, 2 + hash(i, 4, 1) * 3); } ctx.restore(); }
        if (k > 0.3) { for (i = 0; i < 6; i++) { var lx = mod(110 + i * 210 - cam * 0.22, 1280); if (lx < 680 && lx > 10) S.glow(lx, 370, 34, '#ffd98a', 0.55 * k); } S.glow(430, 130, 110, '#ffe6b8', 0.3 * k); }
      }
      ctx.save(); S.clipFuture(ctx); ctx.globalAlpha = 0.62; ctx.strokeStyle = PEN; MODE = 1; sootScene(ctx, true, sim, t, clock, S, false); MODE = 0; ctx.restore();
      // 聞こえた瞬間、声の輪が空へ
      var q = t - h; if (q > 0 && q < 4.5) { ctx.save(); S.clipPast(ctx); for (i = 0; i < 5; i++) { var m = q - i * 0.35; if (m <= 0) continue; ctx.globalAlpha = 0.7 * Math.exp(-m * 0.8); ctx.strokeStyle = '#fff4dc'; ctx.lineWidth = 3 - i * 0.4; ctx.beginPath(); ctx.arc(NX - 60, 440, m * 260, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); } ctx.restore(); }
    },
    front: function (ctx, sim, clock, SX, S) { var cam = sim.penX(), t = sim.stageT(), h = sim.stage.heard || 99, x = 1100 - mod(cam * 1.35 + 200, 2400); ctx.save(); S.clipPast(ctx); MODE = t > h + 3 ? 0 : 2; put(ctx, 'rail', x, 548); MODE = 0; ctx.restore(); ctx.save(); S.clipFuture(ctx); ctx.globalAlpha = 0.6; MODE = 1; put(ctx, 'rail', x, 548); MODE = 0; ctx.restore(); }
  };

  // ---- 心臓の線 ----
  RVART.heart = ['heart', 'hpaper'];
  pool('hpaper', 250, 230, '#f6eedc', { c2: '#efe2c8', k: 0.3, a: 0.75, draw: function (c) { c.strokeStyle = 'rgba(214,120,110,0.28)'; c.lineWidth = 0.8; for (var i = -130; i < 130; i += 12) { c.beginPath(); c.moveTo(i, -120); c.lineTo(i, 120); c.stroke(); c.beginPath(); c.moveTo(-130, i); c.lineTo(130, i); c.stroke(); } } });
  def('heart', 160, 180, 78, 96, function (c, r) {
    Ln(c, [[6, -40], [4, -70], [22, -84], [40, -74], [42, -56]], 13, '#b84a44'); Ln(c, [[6, -40], [4, -70], [22, -84], [40, -74], [42, -56]], 9, '#d8705a'); [[12, -76, 8, -96], [20, -82, 22, -100], [30, -82, 36, -98]].forEach(function (b) { Ln(c, [[b[0], b[1]], [b[2], b[3]]], 5, '#c95a4c'); });
    Ln(c, [[-12, -36], [-22, -58], [-38, -70]], 11, '#5a72a8'); Ln(c, [[-12, -36], [-22, -58], [-38, -70]], 7, '#7a92c4');
    W(c, [[-6, -46], [-28, -48], [-46, -34], [-52, -6], [-44, 24], [-24, 50], [2, 78], [10, 80], [24, 58], [44, 30], [52, 4], [48, -26], [30, -46], [12, -44]], '#c8433a', { c2: '#9a2a34', v: 0.04, n: 9 });
    W(c, [[14, -42], [30, -46], [48, -26], [52, 4], [44, 30], [24, 58], [12, 76], [20, 30], [24, -10]], '#8a2234', { a: 0.5, base: 0.15, edge: 0 }); W(c, [[-30, -36], [-40, -14], [-30, -20], [-18, -34]], '#f29a86', { a: 0.6, base: 0.2, edge: 0 });
    L(c, [[2, -40], [-4, -10], [6, 20], [4, 50], [10, 76]], 2.2, '#5a1a2a', 0.6); L(c, [[-4, -10], [-24, 10], [-30, 30]], 1.4, '#5a72a8', 0.7); L(c, [[6, 20], [26, 30], [36, 20]], 1.4, '#5a1a2a', 0.6);
  });
  DUR.heart = 6.8;
  RV.heart = function (ctx, R, clock, S) {
    var e = env(R, 1), cx = anc(R, 0.14, -150), cy = 196, t = R.t, bt = mod(t - 0.5, 0.9), beat = Math.exp(-Math.pow(bt / 0.06, 2)) + 0.6 * Math.exp(-Math.pow((bt - 0.24) / 0.06, 2)), sc = 0.98 + 0.1 * beat * st(t, 0.4, 1), i; if (e < 0.01) return;
    ctx.globalAlpha = e * 0.92; put(ctx, 'hpaper', cx, cy, { s: 0.86 + 0.1 * st(t, 0, 1) }); ctx.globalAlpha = e;
    // 鼓動のたびに、にじみの輪
    for (i = 0; i < 4; i++) { var m = mod(t - 0.5 - i * 0.9, 3.6) / 3.6; if (t - 0.5 - i * 0.9 < 0) continue; ctx.globalAlpha = e * 0.5 * (1 - m); ctx.strokeStyle = '#d8584a'; ctx.lineWidth = 3 * (1 - m) + 0.5; ctx.beginPath(); ctx.ellipse(cx, cy, 70 + m * 90, 60 + m * 80, 0, 0, 7); ctx.stroke(); } ctx.globalAlpha = e;
    // 心電図の線が、紙を走る
    var w = 200, x0 = cx - w / 2, run = mod(t * 0.9, 1); ctx.strokeStyle = '#a3241b'; ctx.lineWidth = 2; ctx.beginPath(); for (i = 0; i <= 80; i++) { var u = i / 80, ph = mod(u * 2 + 0.1, 1), v = Math.exp(-Math.pow((ph - 0.4) / 0.04, 2)) - 0.35 * Math.exp(-Math.pow((ph - 0.5) / 0.035, 2)) + 0.25 * Math.exp(-Math.pow((ph - 0.72) / 0.07, 2)); var y = cy + 78 - v * 40; if (u > run) ctx.globalAlpha = e * 0.3; if (i) ctx.lineTo(x0 + u * w, y); else ctx.moveTo(x0 + u * w, y); } ctx.stroke(); ctx.globalAlpha = e;
    put(ctx, 'heart', cx, cy - 8, { s: sc * (0.6 + 0.4 * st(t, 0, 1.1)) * 0.9, a: st(t, 0, 0.8) }); if (cx < 690) S.glow(cx, cy - 6, 80, '#ff7a6a', (0.2 + 0.4 * beat) * e);
    if (R.grade > 1) for (i = 0; i < 10; i++) { var pm = mod(t * 0.5 + i / 10, 1), pa = i / 10 * TAU; if (cx < 690) S.glow(cx + COS(pa) * (60 + pm * 80), cy + SIN(pa) * (50 + pm * 60), 8, '#ffb8a8', 0.7 * e * (1 - pm)); }
  };
  // ---- 鐘の音 ----
  RVART.bell = ['bell', 'clap', 'yoke'];
  def('bell', 110, 120, 55, 16, function (c) { W(c, [[-8, -12], [8, -12], [10, -4], [22, 6], [28, 30], [34, 62], [46, 82], [48, 90], [-48, 90], [-46, 82], [-34, 62], [-28, 30], [-22, 6], [-10, -4]], '#c79a4a', { c2: '#8a6a2a', v: 0.02, n: 8 }); W(c, [[14, 4], [22, 6], [28, 30], [34, 62], [46, 82], [48, 90], [24, 90], [22, 40]], '#6a7a52', { a: 0.45, base: 0.15, edge: 0 }); [[-24, 24, 24], [-34, 66, 34], [-44, 84, 44]].forEach(function (b) { Ln(c, [[b[0], b[1]], [b[2], b[1]]], 2, '#7a5a20', 0.8); }); D(c, -14, 30, 4, 18, '#fff0c4', 0.5); });
  def('clap', 20, 50, 10, 4, function (c) { Ln(c, [[0, 0], [0, 34]], 3, '#5a4a3a'); E(c, 0, 38, 6, 7, '#5a4a3a'); });
  // 鐘をつるす木の台（ハの字の脚と、短い横木）
  def('yoke', 200, 150, 100, 20, function (c) { [-1, 1].forEach(function (s) { H(c, [[s * 94, 130], [s * 80, 130], [s * 8, -12], [s * 20, -12]], '#6a4430'); H(c, [[s * 98, 130], [s * 76, 130], [s * 76, 124], [s * 98, 124]], '#5a3a28'); }); H(c, [[-26, -19], [26, -19], [24, -7], [-24, -7]], '#7a5038'); D(c, 0, -6, 3, 3, '#3a2a20'); });
  DUR.bell = 6.6;
  RV.bell = function (ctx, R, clock, S) {
    var e = env(R, 0.7), cx = anc(R, 0.12, -150), cy = 96, t = R.t, sw = SIN(t * 3.4) * 0.42 * Math.exp(-t * 0.25) * st(t, 0, 0.5), i; if (e < 0.01) return; ctx.globalAlpha = e;
    // 鳴ったあとの音が、小さな波の輪になって消えていく
    for (i = 0; i < 7; i++) { var T0 = 0.25 + i * 0.92, m = t - T0; if (m <= 0) continue; var rr = m * 120, al = Math.exp(-m * 0.7) * Math.exp(-i * 0.25); ctx.globalAlpha = e * al; ctx.strokeStyle = '#fff2d4'; ctx.lineWidth = 3.4 * Math.exp(-i * 0.3); ctx.beginPath(); for (var j = 0; j <= 50; j++) { var a = j / 50 * TAU, w = rr * (1 + 0.05 * SIN(a * 7 + m * 9) * Math.exp(-m)); if (j) ctx.lineTo(cx + COS(a) * w, cy + 60 + SIN(a) * w * 0.62); else ctx.moveTo(cx + COS(a) * w, cy + 60 + SIN(a) * w * 0.62); } ctx.stroke(); } ctx.globalAlpha = e;
    put(ctx, 'yoke', cx, cy, { s: 0.8 }); put(ctx, 'clap', cx, cy + 2, { rot: sw * 0.6 + SIN(t * 3.4 - 0.6) * 0.12 * Math.exp(-t * 0.3), s: 0.85 }); put(ctx, 'bell', cx, cy, { rot: sw, s: 0.82 });
    if (cx < 690 && t < 6) S.glow(cx, cy + 50, 60, '#ffe2a8', 0.4 * e * Math.max(0, COS(t * 3.4)));
    var nb = R.grade > 1 ? 10 : 6; for (i = 0; i < nb; i++) { var q = t - 0.4 - i * 0.12; if (q <= 0) continue; fly(ctx, false, cx + (i % 2 ? 1 : -1) * (20 + q * (50 + i * 9)), cy + 40 - q * (40 + i * 6) - q * q * 6, 0.55, SIN(clock * 13 + i), { fl: i % 2 === 0, c: '#f6f2ea', c2: '#c9c6cc', cw: '#ebe7ea' }); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
