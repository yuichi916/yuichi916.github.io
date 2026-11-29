// 机の上の本物の物が、紙の世界に入ってくる（夜ごとの見せ場。でかすぎるのが笑い）
// 時刻は stages.js の fx（[時刻, 出来事の名前]）から読む。同じ時刻に sim.js が出来事を出す（音は audio.js が、それを聞いて鳴らす）
// 遊びに効くもの: 五夜の定規・七夜のしっぽ（haz の6番めに kind）、十一夜のジュース（stage.juice。点の下の床になる）。絵は当たりの形どおり
// 描く場所: 'back'（景色のすぐ上）、'mid'（危ないものの上。光・猫・旅人の下）、'front'（旅人の上）。scene.js の S.draw から呼ぶ
(function (root) {
  'use strict';
  var K = root.K, C = K.C, wc = K.wc, NX = C.NOW_X, TAU = Math.PI * 2;
  var IN = K.Intrude = {};
  var F_HAND = (K.FONT && K.FONT.hand) || 'sans-serif';
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, f) { return a + (b - a) * f; }
  function sm(t, a, b) { return K.smooth((t - a) / (b - a)); }
  function H(a, b, c) { return K.hash(a, b, c); }
  function mod(a, n) { return ((a % n) + n) % n; }
  function fxT(st, name) { var f = (st && st.fx) || [], i; for (i = 0; i < f.length; i++) if (f[i][1] === name) return f[i][0]; return null; }
  IN.fxT = fxT;
  function SX(sim, X) { return NX + X - sim.penX(); }
  function hazOf(sim, kind) { for (var i = 0; i < sim.haz.length; i++) if (sim.haz[i].kind === kind) return sim.haz[i]; return null; }
  function rot(p, c, a) { var s = Math.sin(a), co = Math.cos(a), dx = p[0] - c[0], dy = p[1] - c[1]; return [c[0] + dx * co - dy * s, c[1] + dx * s + dy * co]; }

  // ==== 手で描く道具（scene.js のシールと同じ描き方。いまの濃さに掛ける） ====
  function crayon(x, pts, w, col, a, seed, closed) {
    var A0 = x.globalAlpha, n = pts.length, m = closed ? n : n - 1, i, k; x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = col;
    for (k = 0; k < 3; k++) { x.lineWidth = w * (k ? 0.5 : 0.85); for (i = 0; i < m; i++) { var p0 = pts[i], p1 = pts[(i + 1) % n], o0 = (H(i, k + 7, seed) - 0.5) * w * 0.7, o1 = (H((i + 1) % n, k + 7, seed) - 0.5) * w * 0.7; x.globalAlpha = A0 * a * (0.5 + 0.5 * H(i, k, seed)); x.beginPath(); x.moveTo(p0[0] + o0, p0[1] - o0 * 0.6); x.lineTo(p1[0] + o1, p1[1] - o1 * 0.6); x.stroke(); } }
    x.restore();
  }
  function inkPath(x, pts, w, col, a, seed) {
    var A0 = x.globalAlpha, k, i; x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = col;
    for (k = 0; k < 2; k++) { x.lineWidth = w * (k ? 0.55 : 0.9); x.globalAlpha = A0 * a * (k ? 0.6 : 0.9); x.beginPath(); for (i = 0; i < pts.length; i++) { var o = (H(i, k + 7, seed) - 0.5) * w * 0.6; if (i) x.lineTo(pts[i][0] + o, pts[i][1] - o * 0.6); else x.moveTo(pts[i][0] + o, pts[i][1] - o * 0.6); } x.stroke(); }
    x.restore();
  }
  function wash(x, pts, col, a, seed) {
    var A0 = x.globalAlpha, k, i; x.save(); x.fillStyle = col; x.strokeStyle = col;
    for (k = 0; k < 3; k++) { x.globalAlpha = A0 * a * 0.45; x.beginPath(); for (i = 0; i < pts.length; i++) { var dx = (H(i, k, seed) - 0.5) * 1.1, dy = (H(i, k + 3, seed) - 0.5) * 1.1; if (i) x.lineTo(pts[i][0] + dx, pts[i][1] + dy); else x.moveTo(pts[i][0] + dx, pts[i][1] + dy); } x.closePath(); x.fill(); }
    x.globalAlpha = A0 * a * 0.55; x.lineWidth = 0.7; x.stroke(); x.restore();
  }
  function ellP(cx, cy, rx, ry, n, a0, a1) { var p = [], i, A0 = a0 || 0, A1 = a1 == null ? TAU : a1, c = A1 - A0 > 6.28; for (i = 0; i < n; i++) { var a = A0 + (A1 - A0) * i / (c ? n : n - 1); p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; }
  function ellR(cx, cy, rx, ry, n, an) { return ellP(cx, cy, rx, ry, n).map(function (q) { return rot(q, [cx, cy], an); }); }
  function line(x, pts, w, col, a) { x.save(); x.globalAlpha *= a == null ? 1 : a; x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); x.stroke(); x.restore(); }
  function dot(x, cx, cy, r, col, a) { x.save(); x.globalAlpha *= a == null ? 1 : a; x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); x.restore(); }
  function oval(x, cx, cy, rx, ry, an, col, a) { x.save(); x.globalAlpha *= a == null ? 1 : a; x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, Math.max(0.1, rx), Math.max(0.1, ry), an || 0, 0, TAU); x.fill(); x.restore(); }

  // 絵は一度だけ作っておく（q 倍で描いて、縮めて貼る）
  var SPR = {};
  function sprite(key, w, h, ox, oy, q, draw) { var s = SPR[key]; if (s) return s; var c = wc.canvas(w * q, h * q), x = c.getContext('2d'); x.setTransform(q, 0, 0, q, ox * q, oy * q); draw(x, q, ox, oy); return (SPR[key] = { c: c, w: w, h: h, ox: ox, oy: oy, q: q }); }
  function put(ctx, s, x, y, k, an, sx, sy) { ctx.save(); ctx.translate(x, y); if (an) ctx.rotate(an); ctx.scale(k * (sx == null ? 1 : sx), k * (sy == null ? 1 : sy)); ctx.drawImage(s.c, -s.ox, -s.oy, s.w, s.h); ctx.restore(); }
  // 線より上（空）だけに描く。いまの弦より右（未来）は、そのまま
  function clipAbove(ctx, sim, pad) {
    var cam = sim.penX(), x, v; ctx.beginPath(); ctx.moveTo(-90, -90); ctx.lineTo(C.W + 90, -90); ctx.lineTo(C.W + 90, C.H + 90); ctx.lineTo(NX, C.H + 90);
    for (x = NX; x >= -90; x -= 8) { v = sim.trailAt(cam + x - NX); ctx.lineTo(x, v == null || v === Infinity ? C.H + 90 : v + (pad || 0)); }
    ctx.lineTo(-90, C.H + 90); ctx.closePath(); ctx.clip();
  }
  // 危ないものの印（未来の側だけ。scene.js の朱いえんぴつの囲みと同じ）
  function warn(ctx, x0, x1, y0, y1, seed) {
    var la = cl((x0 - NX + 10) / 60, 0, 1), lp, k, n = 34; if (la <= 0) return; ctx.save(); ctx.strokeStyle = '#d8402c'; ctx.lineJoin = 'round'; ctx.lineWidth = 2;
    for (lp = 0; lp < 2; lp++) { ctx.globalAlpha = (lp ? 0.45 : 0.8) * la; ctx.beginPath(); for (k = 0; k <= n; k++) { var a = k / n * TAU + lp * 0.4 - 0.9, ex = Math.cos(a), ey = Math.sin(a), fx = (Math.sign(ex) * Math.pow(Math.abs(ex), 0.35) + 1) / 2, fy = (Math.sign(ey) * Math.pow(Math.abs(ey), 0.35) + 1) / 2, bx = lerp(x0 - 13, x1 + 13, fx), by = lerp(y0 - 13, y1 + 13, fy) + (H(seed + lp, k, 4) - 0.5) * 3.4; if (k) ctx.lineTo(bx, by); else ctx.moveTo(bx, by); } ctx.stroke(); }
    ctx.restore();
  }

  // ======================================================================
  // 二夜: 坂の上で玉を押すガリレオは、えりまき（ひだ襟）をつけた猫。玉を坂へ押しだす
  // ======================================================================
  var CO = '#e8954a', CD = '#b0561e', CL = '#7a3a14', CW = '#fbf1e0', EYE = '#8ab83e';
  function ruff(x, rx, ry, seed) {
    var n = 14, i; x.save();
    for (i = 0; i < n; i++) { var a = i / n * TAU; oval(x, Math.cos(a) * rx, Math.sin(a) * ry, rx * 0.3, ry * 0.7, a, '#fdfcf6'); }
    oval(x, 0, 0, rx, ry, 0, '#fdfcf6'); x.restore();
    crayon(x, ellP(0, 0, rx * 1.2, ry * 1.42, 24), 0.9, '#7c7c8c', 0.85, seed, true);
    for (i = 0; i < n; i++) { var b = (i + 0.5) / n * TAU; crayon(x, [[Math.cos(b) * rx * 0.5, Math.sin(b) * ry * 0.45], [Math.cos(b) * rx * 1.15, Math.sin(b) * ry * 1.3]], 0.7, '#9a9aaa', 0.75, seed + i); }
  }
  function catHead3(x, o) {
    var i; wash(x, [[-7.5, -4], [-6.4, -14.5], [-1, -8.4]], CO, 1, 2); wash(x, [[1, -8.6], [7.4, -15], [9.4, -4]], CO, 1, 3); wash(x, [[2.6, -8], [6.8, -12.4], [7.8, -5.4]], '#f4b0a0', 0.9, 4);
    var hp = ellP(0, 0, 10.6, 9, 20); wash(x, hp, CO, 1, 6); wash(x, ellP(5.4, 3.2, 5.2, 3.6, 12), CW, 1, 7);
    [[-3, -7.6, -2.4, -4.4], [0, -8.4, 0.2, -5], [3, -8, 2.6, -4.8]].forEach(function (q, k) { crayon(x, [[q[0], q[1]], [q[2], q[3]]], 1.1, CD, 0.9, 10 + k); });
    crayon(x, hp, 1.2, CL, 0.85, 8, true); crayon(x, [[-7.5, -4], [-6.4, -14.5], [-1, -8.4]], 1, CL, 0.8, 9, false); crayon(x, [[1, -8.6], [7.4, -15], [9.4, -4]], 1, CL, 0.8, 15, false);
    if (o.smug) { crayon(x, [[-3.4, -1.2], [-1.6, -2.6], [0.2, -1.2]], 1.2, '#2a1a10', 1, 20); crayon(x, [[3.4, -1.6], [5.4, -3.2], [7.2, -1.6]], 1.2, '#2a1a10', 1, 21); }
    else { var bl = o.blink ? 0.2 : 1; oval(x, -1.6, -1.4, 1.8, 2.2 * bl, 0, EYE); oval(x, 5.2, -1.8, 2.2, 2.6 * bl, 0, EYE); if (bl > 0.5) { oval(x, -1.3, -1.3, 0.7, 1.8, 0, '#1a1208'); oval(x, 5.6, -1.7, 0.8, 2.1, 0, '#1a1208'); dot(x, 6, -2.6, 0.5, '#fff'); } }
    wash(x, [[8.4, 1.2], [10.4, 1.2], [9.6, 2.6]], '#e0708a', 1, 22); crayon(x, [[9.4, 2.6], [8.4, 4.4]], 0.8, CL, 0.8, 23); crayon(x, [[8.4, 4.4], [6.6, 4.6]], 0.7, CL, 0.7, 24);
    for (i = 0; i < 3; i++) crayon(x, [[8, 3.6 + i * 0.9], [16 + i * 0.4, 1.8 + i * 2.2]], 0.55, '#5a3a24', 0.75, 30 + i);
  }
  // 猫のガリレオ（足もとが 0,0。右向き）。o: lean 前へ倒れる, run 足をける, ph, paw 押す手の先, pose, smug, blink, tail
  function catGal(x, o) {
    var ln = o.lean || 0, hip = [-2, -19], R = function (p) { return rot(p, hip, ln); }, ph = o.ph || 0, run = o.run || 0, sh = R([3, -33]), nk = R([2.5, -38]), hd = R([5, -47]), bc = R([-0.5, -27]);
    var f1 = [-7, 0], f2 = [3, 0]; if (run) { f1 = [-15 + Math.sin(ph) * 6, -Math.max(0, Math.cos(ph)) * 4.5]; f2 = [-7 - Math.sin(ph) * 6, -Math.max(0, -Math.cos(ph)) * 4.5]; }
    function leg(f, col, sd) { var kx = (hip[0] + f[0]) / 2 + 3.5, ky = (hip[1] + f[1]) / 2 - 1; line(x, [hip, [kx, ky], f], 5.6, col); crayon(x, [hip, [kx, ky], f], 1, CL, 0.6, sd); oval(x, f[0] + 2.2, f[1] - 1.2, 3.6, 2.1, 0, CW); crayon(x, ellP(f[0] + 2.2, f[1] - 1.2, 3.6, 2.1, 9), 0.7, CL, 0.6, sd + 3, true); }
    var pw = o.paw || [sh[0] + 12, sh[1] + 6], pw2 = o.paw2 || [pw[0] - 1, pw[1] + 3];
    function arm(p, col, sd) { var ex = (sh[0] + p[0]) / 2, ey = (sh[1] + p[1]) / 2 + 2; line(x, [sh, [ex, ey], p], 4.6, col); crayon(x, [sh, [ex, ey], p], 0.9, CL, 0.55, sd); oval(x, p[0], p[1], 3, 2.6, 0, CW); }
    // うしろの足と腕（すこし暗い）
    leg(f1, '#cf7a3a', 40); arm(pw2, '#cf7a3a', 44);
    // しっぽ（くるんと上へ）
    var sw = Math.sin(o.tail || 0) * 3, tb = R([-7, -15]), c0 = [tb[0] - 13, tb[1] - 2], c1 = [tb[0] - 20 + sw * 0.3, tb[1] - 20], c2 = [tb[0] - 13 + sw, tb[1] - 34], tq = [], tj; for (tj = 0; tj <= 12; tj++) { var tu = tj / 12, u1 = 1 - tu; tq.push([u1 * u1 * u1 * tb[0] + 3 * u1 * u1 * tu * c0[0] + 3 * u1 * tu * tu * c1[0] + tu * tu * tu * c2[0], u1 * u1 * u1 * tb[1] + 3 * u1 * u1 * tu * c0[1] + 3 * u1 * tu * tu * c1[1] + tu * tu * tu * c2[1]]); } tq.push([c2[0] + 3.5, c2[1] - 1.5]); line(x, tq, 5.6, CO); [3, 7, 11].forEach(function (q) { line(x, [tq[q], tq[q + 1]], 5, CD, 0.75); }); crayon(x, tq, 1, CL, 0.6, 50);
    // 体
    var bp = ellR(bc[0], bc[1], 9.4, 13, 18, ln); wash(x, bp, CO, 1, 60); wash(x, ellR(bc[0] + Math.cos(ln) * 3.4, bc[1] + Math.sin(ln) * 3.4 + 1, 5, 9, 14, ln), CW, 1, 61);
    [[-6, -2], [-5.6, 4], [-4.6, 9]].forEach(function (q, k) { var a = R([-1.5 + q[0], -27 + q[1]]); crayon(x, [a, [a[0] + 4 * Math.cos(ln), a[1] + 4 * Math.sin(ln)]], 1.3, CD, 0.9, 62 + k); });
    crayon(x, bp, 1.2, CL, 0.8, 66, true);
    leg(f2, CO, 70);
    // ひだ襟（白いえりまき）
    x.save(); x.translate(nk[0], nk[1]); x.rotate(ln * 0.9); ruff(x, 11.5, 4.6, 80); x.restore();
    x.save(); x.translate(hd[0], hd[1]); x.rotate(ln * 0.35 + (o.tilt || 0)); catHead3(x, o); x.restore();
    arm(pw, CO, 90);
  }
  function ball2(ctx, x, y, an) { ctx.save(); ctx.fillStyle = 'rgba(30,24,40,0.22)'; ctx.beginPath(); ctx.ellipse(x, y + 12, 12, 2.6, 0, 0, TAU); ctx.fill(); ctx.translate(x, y); ctx.rotate(an); ctx.fillStyle = '#c98f4e'; ctx.strokeStyle = '#4a2c1c'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(0, 0, 11, 0, TAU); ctx.fill(); ctx.stroke(); ctx.strokeStyle = 'rgba(90,54,28,0.7)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.ellipse(0, 0, 11, 4, 0, 0, TAU); ctx.moveTo(0, -11); ctx.lineTo(0, 11); ctx.stroke(); ctx.fillStyle = 'rgba(255,236,200,0.6)'; ctx.beginPath(); ctx.arc(-4, -4, 2.4, 0, TAU); ctx.fill(); ctx.restore(); }
  function night2(ctx, sim, st, clock, layer, S) {
    if (layer !== 'mid') return; var tG = fxT(st, 'galileo'), tB = st.ball, t = sim.stageT(); if (tG == null || tB == null || t < tG) return;
    var k = 1.6, Xb = tB * C.SCROLL - sim.L0 * 0.5, Xc0 = Xb - 40, Xc = Xc0, r = t - tB, TS = 4.0, b = S && S.ball, run2 = false;
    // 玉を押しだしたあと: ころがる玉を追いかけて走る（旅人より先にいる）。しばらくして止まり、胸をはる
    if (r > 0.85) { var stopX = (tB + TS) * C.SCROLL - sim.L0 * 0.5 - 50, ch = b && b.X ? Math.max(Xc0, b.X - 50) : stopX, c1 = sm(r, 0.85, 1.5), c2 = sm(r, TS, TS + 0.45); Xc = lerp(lerp(Xc0, ch, c1), stopX, c2); run2 = r < TS + 0.35; }
    var xc = SX(sim, Xc); if (xc < -70 || xc > C.W + 40) return;
    var yc = sim.trailAt(Xc), yb = sim.trailAt(Xb); if (yc == null || yc === Infinity) return;
    var ya = sim.trailAt(Xc - 9), yz = sim.trailAt(Xc + 9), sl = ya != null && yz != null && ya !== Infinity && yz !== Infinity ? Math.atan2(yz - ya, 18) * 0.45 : 0;
    var d = t - tG, dy = 0, sq = 1, o = { lean: 0, run: 0, ph: t * 24, blink: (clock % 3.3) < 0.13, tail: clock * 3 };
    if (d < 0.26) dy = -Math.pow(1 - d / 0.26, 2) * 150; else if (d < 0.44) sq = 1 - 0.2 * Math.sin((d - 0.26) / 0.18 * Math.PI);
    var wig = t < tB && d > 0.3 ? Math.sin(t * 31) * 0.9 : 0, bx = SX(sim, Xb) + wig, byy = (yb == null || yb === Infinity ? yc : yb) - 11;
    if (t < tB) { if (d > 0.3) { o.lean = 0.62; o.run = 1; } }
    else if (r < 0.34) { o.lean = lerp(0.62, 1.2, r / 0.34); o.run = 1; o.ph = t * 40; }
    else if (r < 0.85) o.lean = lerp(1.2, 0.1, K.smooth((r - 0.34) / 0.51));
    else if (run2) { o.lean = 0.38; o.run = 1; o.ph = t * 30; o.tail = t * 9; dy = -Math.abs(Math.sin(t * 15)) * 3; }
    else { o.lean = -0.1; o.smug = true; }
    // 手の先（猫の中の座標）。押す時は玉の左。胸をはる時は、ころがっていった玉を指さして講義する
    function loc(px, py) { return rot([(px - xc) / k, (py - yc - dy) / (k * sq)], [0, 0], -sl); }
    if (t < tB && d > 0.28) { o.paw = loc(bx - 10, byy - 2); o.paw2 = loc(bx - 10.5, byy + 3); }
    else if (o.smug) { var tap = Math.max(0, Math.sin((r - TS) * 4.2)) * 3; o.paw = [16, -44 - tap]; o.paw2 = [4, -25]; o.tilt = -0.12; }
    ctx.save(); ctx.translate(xc, yc + dy); ctx.rotate(sl); ctx.scale(k, k * sq); catGal(ctx, o);
    if (o.smug && (r - TS) % 2.6 < 1.3) { ctx.globalAlpha = 0.85; crayon(ctx, [[22, -50], [26, -54]], 1.1, CL, 0.9, 3); crayon(ctx, [[23, -45], [28, -46]], 1.1, CL, 0.9, 4); }
    if ((t < tB && d > 0.45) || run2) { var sw = (t * 3) % 1; ctx.globalAlpha = 0.8 * (1 - sw); oval(ctx, -6 - sw * 5, -52 - sw * 6, 1.4, 2.2, -0.5, '#7fb6e6'); }
    ctx.restore();
    if (t < tB) ball2(ctx, bx, byy, wig * 0.05);
  }
  IN.catGal = catGal;

  // ======================================================================
  // 四夜: 北斎の大波に、ミチがクレヨンで目と口を描いた。顔つきの大波が、くしゃみをする
  // ======================================================================
  var WAVE = [[-30, 30], [-20, -60], [0, -140], [30, -210], [75, -270], [130, -318], [195, -348], [260, -356], [318, -340], [362, -306], [388, -262], [392, -226], [376, -212], [356, -222], [340, -240], [318, -254], [292, -258], [266, -246], [248, -224], [236, -190], [232, -150], [238, -104], [254, -60], [282, -20], [320, 10], [360, 30]];
  function waveArt() {
    return sprite('wave', 480, 440, 50, 400, 1.6, function (x) {
      var r = wc.rng(31), i, k;
      wc.wash(x, WAVE, { c: '#1f4f8a', c2: '#2b5f9e', a: 0.97, n: 10, v: 0.035, r: r, edge: 0.6, ec: '#0f2a52', base: 0.9 });
      wc.wash(x, [[392, -226], [356, -222], [318, -254], [266, -246], [236, -190], [238, -104], [282, -20], [360, 30], [296, 30], [214, -40], [198, -120], [208, -196], [242, -246], [300, -282], [352, -266]], { c: '#3f7fb8', c2: '#5b96c8', a: 0.78, n: 8, v: 0.05, r: r });
      // 波のすじ（外の形にそって、内へ何本も）
      for (k = 1; k <= 7; k++) { var p = []; for (i = 1; i <= 10; i++) { var q = WAVE[i], dx = 205 - q[0], dy = -140 - q[1], L = Math.hypot(dx, dy); p.push([q[0] + dx / L * k * 15, q[1] + dy / L * k * 15]); } x.strokeStyle = 'rgba(178,208,236,' + (0.62 - k * 0.05) + ')'; x.lineWidth = 1.5; x.lineCap = 'round'; x.beginPath(); p.forEach(function (q, j) { if (j) x.lineTo(q[0] + Math.sin(j * 1.7 + k) * 2, q[1]); else x.moveTo(q[0], q[1]); }); x.stroke(); }
      // 泡の帯（波頭）
      wc.brush(x, [[120, -322], [170, -344], [230, -356], [290, -350], [338, -326], [372, -292], [388, -258]], { w0: 13, w1: 20, c: '#fbf6e8', a: 0.96, r: r, rough: 0.28 });
      wc.brush(x, [[60, -280], [110, -318], [150, -334]], { w0: 4, w1: 9, c: '#fbf6e8', a: 0.85, r: r, rough: 0.3 });
      // 爪のような泡（くだける所）
      var lip = [[300, -350], [342, -330], [372, -298], [388, -262], [390, -232], [374, -214], [352, -224], [330, -244]];
      for (i = 0; i < 15; i++) { var u = i / 14 * (lip.length - 1), j0 = Math.floor(Math.min(u, lip.length - 2)), f = u - j0, bx = lerp(lip[j0][0], lip[j0 + 1][0], f), by = lerp(lip[j0][1], lip[j0 + 1][1], f), ddx = 326 - bx, ddy = -262 - by, LL = Math.hypot(ddx, ddy) || 1, nx = ddx / LL, ny = ddy / LL, px2 = -ny, py2 = nx, len = 13 + r() * 8;
        var claw = [[bx - px2 * 3, by - py2 * 3], [bx + nx * len * 0.6 + px2 * 2, by + ny * len * 0.6 + py2 * 2], [bx + nx * len + px2 * 7, by + ny * len + py2 * 7]]; wc.brush(x, claw, { w0: 7, w1: 1.2, c: '#fbf6e8', a: 0.97, r: r, rough: 0.15 }); crayon(x, claw, 0.8, '#12305c', 0.55, 40 + i); }
      wc.dots(x, 352, -330, 46, 26, 26, 1.2, 3.6, '#fbf6e8', 0.95, r); wc.dots(x, 250, -372, 70, 14, 18, 1, 2.6, '#fbf6e8', 0.9, r);
      for (i = 0; i < 6; i++) { var sx = 40 + i * 30 + r() * 10; x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(sx, -120 - i * 26); x.quadraticCurveTo(sx + 14, -150 - i * 26, sx + 30, -160 - i * 24); x.stroke(); }
    });
  }
  // 顔（大波の絵の中の座標）。E 目、M 口。k 吸いこむ、tau くしゃみからの秒
  function waveFace(x, t, tF, tI, tS, clock) { x.save(); x.translate(156, -205); x.scale(1.45, 1.45); x.translate(-156, 205); waveFace0(x, t, tF, tI, tS, clock); x.restore(); }
  function waveFace0(x, t, tF, tI, tS, clock) {
    var ink = '#15111a', E = [[126, -226], [186, -238]], M = [158, -176], f1 = cl((t - tF) / 0.2, 0, 1), f2 = cl((t - tF - 0.2) / 0.2, 0, 1), fm = cl((t - tF - 0.4) / 0.32, 0, 1); if (f1 <= 0) return;
    var k = t < tS ? sm(t, tI, tS - 0.04) : 0, tau = t - tS, snz = tau >= 0 && tau < 0.75, aft = tau >= 0.75, b12 = Math.floor(clock * 12), J = function (i) { return (H(i, b12, 91) - 0.5) * 0.9; };
    [[E[0], f1, 0], [E[1], f2, 1]].forEach(function (q) {
      if (q[1] <= 0) return; var ex = q[0][0] + J(q[2]), ey = q[0][1] + J(q[2] + 4), s = q[2] ? -1 : 1, look = Math.sin(clock * 0.9) * 2.4 * (1 - k);
      x.save(); x.globalAlpha *= Math.min(1, q[1] * 1.6);
      if (snz || k > 0.6) { crayon(x, [[ex - 9 * s, ey - 9], [ex + 7 * s, ey], [ex - 9 * s, ey + 9]], 4.2, ink, 1, 30 + q[2]); }
      else { var bl = ((clock + q[2] * 0.05) % 3.1) < 0.12 ? 0.15 : 1, ry = 12.5 * (1 - 0.5 * k) * bl * (aft ? 1.15 : 1), rx = 8.6 * (aft ? 1.12 : 1); oval(x, ex + look, ey, rx * Math.min(1, q[1] * 1.3), ry * Math.min(1, q[1] * 1.3), 0, ink, 0.95); crayon(x, ellP(ex + look, ey, rx, ry, 14), 2.2, ink, 0.8, 40 + q[2], true); if (bl > 0.5) { dot(x, ex + look + 2.6, ey - 4.4, 2.6, '#fdfbf4'); dot(x, ex + look - 2.6, ey + 3.6, 1.1, '#fdfbf4'); } }
      // まゆ（吸いこむと上がる・くしゃみの後は、びっくり）
      var by = ey - 19 - k * 7 - (aft ? 6 : 0); crayon(x, [[ex - 9, by + 3 * s * (k > 0.2 ? -1 : 1)], [ex, by - 2], [ex + 9, by + 3 * s * (k > 0.2 ? 1 : -1) * 0.4]], 3, ink, 0.9, 50 + q[2]);
      x.restore();
    });
    if (fm <= 0) return;
    if (snz) { var o = 1 - 0.25 * Math.max(0, (tau - 0.4) / 0.35); oval(x, M[0] + 6, M[1] - 2, 19 * o, 14 * o, -0.2, '#3a1420', 0.95); oval(x, M[0] + 8, M[1] + 4, 9 * o, 5 * o, -0.2, '#d8506a', 0.9); crayon(x, ellR(M[0] + 6, M[1] - 2, 19 * o, 14 * o, 16, -0.2), 3, ink, 0.9, 60, true); }
    else if (k > 0.08) { var rr = 3 + 7 * k; oval(x, M[0] + 2, M[1], rr * 0.9, rr, 0, '#3a1420', 0.9); crayon(x, ellP(M[0] + 2, M[1], rr * 0.9, rr, 12), 2.6, ink, 0.9, 61, true); }
    else if (aft) { var p = []; for (var i = 0; i <= 8; i++) p.push([M[0] - 14 + i * 3.6, M[1] + Math.sin(i * 1.6 + clock * 6) * 2.4]); crayon(x, p, 3, ink, 0.9, 62); x.save(); x.strokeStyle = '#ff8fa6'; x.lineWidth = 2.2; x.globalAlpha *= 0.85; [E[0][0] - 12, E[1][0] + 12].forEach(function (cx0, j) { for (var q = 0; q < 3; q++) { x.beginPath(); x.moveTo(cx0 - 4 + q * 4, M[1] - 22 + j * -8); x.lineTo(cx0 - 8 + q * 4, M[1] - 13 + j * -8); x.stroke(); } }); x.restore(); }
    else { var n = Math.max(1, Math.round(fm * 10)), mp = []; for (var i2 = 0; i2 <= n; i2++) { var u = i2 / 10; mp.push([M[0] - 16 + u * 32, M[1] - 2 + Math.sin(u * Math.PI) * 9]); } crayon(x, mp, 3.2, ink, 0.95, 63); }
  }
  function waveTf(t, tW, tI, tS, tE) {
    var rise = (1 - sm(t, tW, tW + 1.1)) * 440 + sm(t, tE, tE + 1.2) * 470, s = 0.9, wx = 24 - (t - tW) * 9, wy = 404 + rise, al = 0, sc = 1, k = sm(t, tI, tS - 0.04), tau = t - tS;
    if (t < tS) { al = -0.06 * k; sc = 1 + 0.05 * k; } else { al = 0.1 * Math.exp(-tau * 2.4) * Math.cos(tau * 7.5) - 0.07 * Math.exp(-tau * 9); sc = 1 + 0.05 * Math.exp(-tau * 6); }
    return { wx: wx, wy: wy, s: s, al: al, sc: sc };
  }
  function applyTf(c, w) { c.translate(w.wx, w.wy); c.scale(w.s, w.s); c.translate(150, 0); c.rotate(w.al); c.scale(w.sc, w.sc); c.translate(-150, 0); }
  function tfPt(w, p) { var q = rot([(p[0] - 150) * w.sc, p[1] * w.sc], [0, 0], w.al); return [w.wx + (q[0] + 150) * w.s, w.wy + q[1] * w.s]; }
  function night4(ctx, sim, st, clock, layer) {
    var tW = fxT(st, 'waveRise'), tI = fxT(st, 'sneezeIn'), tS = fxT(st, 'sneeze'), t = sim.stageT(); if (tW == null || tS == null) return; var tE = tS + 2.4, tF = tW + 1.15;
    if (layer === 'back') {
      var art = waveArt(); if (t < tW || t > tE + 1.3) return; var w = waveTf(t, tW, tI, tS, tE);
      ctx.save(); clipAbove(ctx, sim, 4); applyTf(ctx, w); ctx.drawImage(art.c, -art.ox, -art.oy, art.w, art.h); waveFace(ctx, t, tF, tI, tS, clock); ctx.restore();
    } else if (layer === 'front') {
      var tau = t - tS; if (tau < 0 || tau > 2.8) return; var w0 = waveTf(tS + 0.03, tW, tI, tS, tE), O = tfPt(w0, [164, -163]), i;
      ctx.save();
      // しぶきの霧
      for (i = 0; i < 11; i++) { var q = tau - i * 0.03; if (q < 0 || q > 1.5) continue; ctx.globalAlpha = 0.5 * (1 - q / 1.5); ctx.fillStyle = '#fbf8f0'; ctx.beginPath(); ctx.ellipse(O[0] + 26 + q * (90 + i * 30), O[1] - 4 - q * (6 + i * 7) + (i % 3) * 10, 16 + q * 70, 10 + q * 40, -0.35, 0, TAU); ctx.fill(); }
      // しぶき（とんで、降る）
      for (i = 0; i < 140; i++) {
        var q2 = tau - H(i, 5, 4) * 0.16; if (q2 < 0) continue; var a = -0.6 + (H(i, 1, 4) - 0.5) * 1.25, v = 240 + H(i, 2, 4) * 560, sz = 1.4 + H(i, 3, 4) * 3 + (i % 13 === 0 ? 3.6 : 0), vx = Math.cos(a) * v, vy = Math.sin(a) * v, g = 560, px = O[0] + vx * q2 * Math.exp(-q2 * 0.5), py = O[1] + vy * q2 + 0.5 * g * q2 * q2; if (py > C.H + 10 || px > C.W + 10) continue;
        var cvy = vy + g * q2, an = Math.atan2(cvy, vx * Math.exp(-q2 * 0.5)), sp = Math.min(2.4, Math.hypot(vx, cvy) / 260); ctx.globalAlpha = 0.95 * (1 - sm(q2, 1.9, 2.6)); ctx.fillStyle = '#fdfbf6'; ctx.strokeStyle = 'rgba(40,92,152,0.6)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(px, py, sz * (0.8 + sp * 0.5), sz * 0.8, an, 0, TAU); ctx.fill(); if (sz > 2.8) ctx.stroke();
      }
      ctx.restore();
    }
  }

  // ======================================================================
  // 五夜: 空から、目もり（cm）のついた巨大な木の定規が降りてきて、まっすぐな崖になる（当たりは haz 'ruler'）
  // ======================================================================
  var WOOD = '#e3c690', WOOD2 = '#d4ae72', WOODE = '#8a6332';
  function rulerArt() {
    var name = K.T('みち', 'MICHI');
    return sprite('ruler' + name, 120, 540, 60, 6, 1.8, function (x) {
      var W = 56, L = 530, r = wc.rng(41), i, CM = 34;
      var body = [[-W, 7], [-W + 6, 0], [W - 6, 0], [W, 7], [W, L], [-W, L]];
      x.fillStyle = WOOD; x.beginPath(); body.forEach(function (q, j) { if (j) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.closePath(); x.fill();
      wc.wash(x, [[-W, 6], [W, 6], [W, L], [-W, L]], { c: WOOD2, a: 0.32, n: 6, v: 0.01, r: r });
      // 木目
      for (i = 0; i < 17; i++) { var gx = -W + 5 + i * 6.4 + r() * 3; x.strokeStyle = 'rgba(146,100,50,' + (0.14 + r() * 0.22) + ')'; x.lineWidth = 0.6 + r() * 1.3; x.beginPath(); for (var y = 3; y <= L; y += 14) { var xx = gx + Math.sin(y * 0.011 + i * 1.3) * 3 + Math.sin(y * 0.037 + i) * 1.1; if (y > 3) x.lineTo(xx, y); else x.moveTo(xx, y); } x.stroke(); }
      x.fillStyle = 'rgba(150,100,48,0.32)'; x.beginPath(); x.ellipse(26, 330, 8, 20, 0.08, 0, TAU); x.fill(); x.strokeStyle = 'rgba(130,86,40,0.45)'; x.lineWidth = 0.9; for (i = 0; i < 3; i++) { x.beginPath(); x.ellipse(26, 330, 10 + i * 4, 24 + i * 7, 0.08, 0, TAU); x.stroke(); }
      // つり下げの穴
      x.save(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(30, 30, 7, 0, TAU); x.fill(); x.restore(); x.strokeStyle = 'rgba(110,74,36,0.85)'; x.lineWidth = 1.2; x.beginPath(); x.arc(30, 30, 7.3, 0, TAU); x.stroke();
      // 目もり（左のふち）と数字
      x.fillStyle = '#1d1a1a'; for (i = 0; i <= 160; i++) { var ty = 18 + i * CM / 10, len = i % 10 === 0 ? 24 : i % 5 === 0 ? 16 : 10, lw = i % 10 === 0 ? 1.6 : 1; if (ty > L - 4) break; x.fillRect(-W, ty - lw / 2, len, lw); }
      x.font = 'bold 16px Arial, Helvetica, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (i = 0; i <= 15; i++) { var ny = 18 + i * CM; if (ny > L - 10) break; x.save(); x.translate(-W + 35, ny); x.rotate(Math.PI / 2); x.fillText(String(i), 0, 0); x.restore(); }
      x.save(); x.translate(10, 40); x.rotate(Math.PI / 2); x.font = '13px Arial, sans-serif'; x.fillStyle = '#3a2a1a'; x.fillText('cm', 0, 0); x.restore();
      // 名前（油性ペン、ミチの字）
      x.save(); x.translate(24, 170); x.rotate(-Math.PI / 2); x.font = (name.length > 3 ? 30 : 42) + 'px ' + F_HAND; x.fillStyle = '#16161e'; x.textAlign = 'center'; x.fillText(name, 0, 0); x.globalAlpha = 0.5; x.fillText(name, 0.9, 0.5); x.restore();
      // まっすぐなふち（定規だから、ここだけは、まっすぐ）
      x.strokeStyle = WOODE; x.lineWidth = 1.8; x.beginPath(); x.moveTo(-W, 7); x.lineTo(-W, L); x.moveTo(W, 7); x.lineTo(W, L); x.stroke(); x.strokeStyle = 'rgba(255,246,222,0.75)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(W - 3, 8); x.lineTo(W - 3, L); x.stroke();
      x.strokeStyle = WOODE; x.lineWidth = 1.6; x.beginPath(); x.moveTo(-W, 7); x.lineTo(-W + 6, 0); x.lineTo(W - 6, 0); x.lineTo(W, 7); x.stroke();
      // 使ったきず・えんぴつのあと
      x.fillStyle = 'rgba(120,80,40,0.55)'; x.beginPath(); x.moveTo(W, 236); x.lineTo(W - 4, 241); x.lineTo(W, 247); x.fill(); x.strokeStyle = 'rgba(60,60,70,0.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-6, 280); x.lineTo(14, 274); x.lineTo(4, 292); x.stroke();
    });
  }
  function night5(ctx, sim, st, clock, layer) {
    if (layer !== 'mid') return; var h = hazOf(sim, 'ruler'), tF = fxT(st, 'rulerFall'), tL = fxT(st, 'ruler'), t = sim.stageT(), art = rulerArt(); if (!h || tF == null || t < tF) return;
    var x0 = SX(sim, h.X0), x1 = SX(sim, h.X1), cx = (x0 + x1) / 2, top = h.y0 - h.hw, gy = 600; if (x1 < -60 || x0 > C.W + 80) return;
    var f = cl((t - tF) / (tL - tF), 0, 1), d = t - tL, yT = lerp(-760, top, f * f), an = (1 - f) * 0.2;
    if (d > 0) an = 0.05 * Math.exp(-d * 2.1) * Math.sin(d * 34);
    // 影（高いほど、うすく、はなれる）
    var W2 = (x1 - x0) / 2, ps = 1 + (1 - f) * 0.6; ctx.save(); ctx.globalAlpha = 0.07 + 0.16 * f; ctx.fillStyle = '#3a2a1a'; var off = 12 + (1 - f) * 80; ctx.translate(cx + off, gy); ctx.rotate(an * 0.6); ctx.fillRect(-W2 + 1, yT - gy + off * 0.5, W2 * 2, 700); ctx.restore();
    ctx.save(); ctx.translate(cx, gy); ctx.rotate(an); ctx.scale(ps, ps); ctx.translate(-cx, -gy); ctx.globalAlpha = Math.min(1, 0.25 + f * 1.4); ctx.drawImage(art.c, cx - art.ox * W2 / 56, yT - art.oy, art.w * W2 / 56, art.h); ctx.restore();
    if (f >= 1) warn(ctx, x0, x1, top, C.H + 20, 17);
  }

  // ======================================================================
  // 七夜: 綱の上でオムレツを焼く男（ブロンディン）と、山のように大きな猫のしっぽ（当たりは haz 'tail'）
  // ======================================================================
  function chY(sim, X) { var ch = sim.chasers && sim.chasers[0]; if (!ch || !ch.hist || !ch.hist.length) return null; var h = ch.hist, lo = 0, hi = h.length - 1; if (X < h[0][0] || X > h[hi][0]) return null; while (hi - lo > 1) { var m = (lo + hi) >> 1; if (h[m][0] < X) lo = m; else hi = m; } return h[lo][1]; }
  function blondin(x, t, clock, flips) {
    var i, fl = 0, fa = 0; flips.forEach(function (f) { var q = (t - f) / 0.6; if (q > 0 && q < 1) { fl = Math.sin(q * Math.PI) * 38; fa = q * TAU; } });
    // 足（綱の手前にぶらさげる）
    line(x, [[-3, -1], [1, 8], [-1, 16]], 4.2, '#2c2c40'); line(x, [[2, -1], [7, 8], [6, 16]], 4.2, '#3a3a52'); oval(x, 0.5, 17, 3.4, 1.8, 0, '#1c1a1e'); oval(x, 7.5, 17, 3.4, 1.8, 0, '#1c1a1e');
    // こんろ（綱の上）
    var sx = 21; wash(x, [[sx - 7, 0], [sx - 7, -11], [sx + 7, -11], [sx + 7, 0]], '#2e2c32', 1, 3); line(x, [[sx - 6, 0], [sx - 8, 3]], 1.4, '#2e2c32'); line(x, [[sx + 6, 0], [sx + 8, 3]], 1.4, '#2e2c32'); line(x, [[sx + 4, -11], [sx + 4, -20]], 2.2, '#2e2c32');
    var fk = Math.floor(clock * 10) % 3; for (i = 0; i < 3; i++) { var fx = sx - 4 + i * 4; wash(x, [[fx - 2, -11], [fx, -15 - (i === fk ? 3 : 1.5)], [fx + 2, -11]], i === 1 ? '#ffd25a' : '#f0743a', 1, 10 + i); }
    // フライパンと、オムレツ（ときどき、ひっくり返す）
    var px = 22, py = -16; oval(x, px, py + 1.4, 11, 2.6, 0, '#222026'); line(x, [[px - 10, py + 1], [10, -12]], 2.2, '#4a3a30');
    x.save(); x.translate(px, py - 2 - fl); x.rotate(fa); wash(x, [[-9, 0], [-7, -4], [0, -5.6], [7, -4], [9, 0], [0, 2]], '#f8d24a', 1, 20); oval(x, -2, -2.4, 3.4, 1.4, -0.2, '#fff0a0', 0.8); crayon(x, [[-9, 0], [-7, -4], [0, -5.6], [7, -4], [9, 0]], 1, '#b8861a', 0.9, 21); x.restore();
    // 湯気
    for (i = 0; i < 3; i++) { var q = mod(clock * 0.55 + i / 3, 1), wx = px - 3 + i * 3 + Math.sin(q * 6 + i) * 3; x.save(); x.globalAlpha *= 0.5 * (1 - q); x.strokeStyle = '#fbf8f0'; x.lineWidth = 1.6; x.lineCap = 'round'; x.beginPath(); x.moveTo(wx, py - 6 - q * 8); x.quadraticCurveTo(wx + 4, py - 12 - q * 14, wx - 1, py - 18 - q * 20); x.stroke(); x.restore(); }
    // 体（赤と白のしまのシャツ）
    var tor = [[-7, -1], [-8, -17], [-3, -23], [4, -22.5], [7.6, -16], [6, -1]]; wash(x, tor, '#c8402e', 1, 30); for (i = 0; i < 3; i++) line(x, [[-7.4, -5 - i * 5], [6.6, -4 - i * 5]], 1.6, '#fbf3e4', 0.9); crayon(x, tor, 1, '#5a1c14', 0.8, 31, true);
    // 腕（フライパンを持つ）
    line(x, [[4, -18], [9, -13], [11, -12.5]], 3.2, '#c8402e'); oval(x, 11, -12.5, 1.8, 1.6, 0, '#f0c8a0');
    // 頭・口ひげ・帽子
    wash(x, ellP(0.5, -28.5, 5.4, 5.8, 14), '#f0c8a0', 1, 40); crayon(x, ellP(0.5, -28.5, 5.4, 5.8, 14), 0.9, '#7a4a30', 0.8, 41, true); dot(x, 3, -29.4, 0.8, '#1a1418');
    crayon(x, [[1.4, -26], [4, -25], [6.4, -26.6]], 1.6, '#2a1a12', 1, 42); crayon(x, [[1.4, -26], [-0.4, -24.8]], 1.4, '#2a1a12', 1, 43);
    wash(x, [[-5.4, -31], [-4.8, -35.4], [5.4, -35.4], [6.4, -31]], '#3a3a48', 1, 44); wash(x, [[-7, -31], [8, -31], [8, -29.8], [-7, -29.8]], '#3a3a48', 1, 45);
  }
  function tailArt() {
    // 当たり（上 幅 126、先 幅 98、先の下の端が 0）より、左右 14 ずつ大きく描く（ゆれても当たりの外にはみ出さない）
    return sprite('tail', 500, 820, 110, 760, 1.3, function (x) {
      var r = wc.rng(23), i, n = 60, L = [], R = [];
      function cx(f) { var y = -740 + f * 710, b = Math.max(0, (-300 - y) / 440); return Math.sin(f * 2.6) * 4 - f * f * 2 + b * b * 300; }
      function wd(y) { return y < -150 ? 77 : y > -86 ? 63 : lerp(77, 63, K.smooth((y + 150) / 64)); }
      for (i = 0; i <= n; i++) { var f = i / n, y = -740 + f * 710, w = wd(y), j = (i % 2 ? 1 : -1) * (1.5 + r() * 2.5); L.push([cx(f) - w - j, y]); R.push([cx(f) + w + j, y]); }
      var tip = []; for (i = 1; i < 18; i++) { var a = i / 18 * Math.PI, jj = (i % 2 ? 2.5 : -1) * r(); tip.push([cx(1) + Math.cos(a) * (63 + jj), -30 + Math.sin(a) * (30 + jj)]); }
      var poly = R.concat(tip, L.slice().reverse());
      wc.wash(x, poly, { c: CO, c2: '#f0a862', a: 0.97, n: 9, v: 0.025, r: r, edge: 0.5, ec: CL, base: 0.92 });
      // 光の当たる側（ふわふわ）
      wc.wash(x, [[318, -740], [364, -740], [130, -300], [60, -160], [48, -70], [30, -40], [18, -120], [70, -300]], { c: '#f8c690', a: 0.42, n: 6, v: 0.05, r: r });
      wc.wash(x, [[226, -740], [248, -740], [10, -300], [-48, -160], [-46, -60], [-60, -40], [-74, -150], [-40, -300]], { c: '#c96a2c', a: 0.3, n: 5, v: 0.05, r: r });
      // 茶トラの輪（しま）: 胴の丸みにそって、少し下へ曲がる
      [-668, -584, -500, -416, -334, -254, -176, -104].forEach(function (y0, k) { var th = 22 + r() * 10, wv = wd(y0) + 6, f0 = (y0 + 740) / 710, c0 = cx(f0), sk = (cx(f0 + 0.02) - cx(f0 - 0.02)) / 28.4, bw = [], j; for (j = 0; j <= 10; j++) { var u = j / 10, xx = lerp(-wv, wv, u); bw.push([c0 + xx, y0 + Math.sin(u * Math.PI) * 10 - xx * sk + (r() - 0.5) * 7]); } for (j = 10; j >= 0; j--) { var u2 = j / 10, xx2 = lerp(-wv, wv, u2); bw.push([c0 + xx2, y0 + th + Math.sin(u2 * Math.PI) * 10 - xx2 * sk + (r() - 0.5) * 7]); } wc.wash(x, bw, { c: CD, c2: '#9a4614', a: 0.74, n: 7, v: 0.09, r: r }); });
      // 先っぽは、こい茶
      wc.wash(x, [[-68, -50], [68, -50], [62, -24], [40, -6], [0, 1], [-40, -6], [-62, -24]], { c: '#a24e1a', a: 0.68, n: 6, v: 0.06, r: r });
      // 毛の筋（ふちから外へ）
      for (i = 0; i < 130; i++) { var side = i % 2 ? 1 : -1, yy = -730 + r() * 690, xb = cx((yy + 740) / 710) + side * (wd(yy) - 2 + r() * 3), len = 6 + r() * 11; wc.brush(x, [[xb - side * 7, yy], [xb + side * len * 0.5, yy + 3], [xb + side * len, yy + 8 + r() * 5]], { w0: 3.4, w1: 0.6, c: r() > 0.45 ? CO : CD, a: 0.9, r: r, rough: 0.1 }); }
      for (i = 0; i < 34; i++) { var a2 = 0.12 + r() * 2.9, bx = Math.cos(a2) * 61, by = -30 + Math.sin(a2) * 28; wc.brush(x, [[bx * 0.88, by * 0.9 - 3], [bx * 1.07, by + 4], [bx * 1.14, by + 10]], { w0: 3.2, w1: 0.5, c: '#a24e1a', a: 0.85, r: r, rough: 0.1 }); }
      for (i = 0; i < 90; i++) { var hy = -730 + r() * 690, hx = cx((hy + 740) / 710) - 62 + r() * 124; x.strokeStyle = 'rgba(122,58,20,' + (0.16 + r() * 0.24) + ')'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(hx, hy); x.quadraticCurveTo(hx + (r() - 0.5) * 5, hy + 5, hx + (r() - 0.5) * 3, hy + 9 + r() * 6); x.stroke(); }
    });
  }
  function night7(ctx, sim, st, clock, layer) {
    if (layer !== 'mid') return; var t = sim.stageT(), i;
    // ブロンディン（だれかの綱の上で、オムレツ）
    var tO = fxT(st, 'omelet'); if (tO != null && t >= tO) { var Xo = (tO - 0.15) * C.SCROLL, xo = SX(sim, Xo), yo = chY(sim, Xo); if (yo != null && xo > -60 && xo < C.W + 40) { var flips = (st.fx || []).filter(function (f) { return f[1] === 'flip'; }).map(function (f) { return f[0]; }); ctx.save(); ctx.globalAlpha = sm(t, tO, tO + 0.25); ctx.translate(xo, yo - 1); ctx.scale(1.7, 1.7); blondin(ctx, t, clock, flips); ctx.restore(); } }
    // 猫のしっぽ
    var h = hazOf(sim, 'tail'), h2 = hazOf(sim, 'tailTip') || h, tF = fxT(st, 'tailFall'), tL = fxT(st, 'tail'), tU = fxT(st, 'tailUp'), art = tailArt(); if (!h || tF == null || t < tF || t > tU + 1.2) return;
    var x0 = SX(sim, h.X0), x1 = SX(sim, h.X1), cx = (x0 + x1) / 2, yb = h2.y0 + h2.hw + 8; if (x1 < -120 || x0 > C.W + 120) return;
    var f = cl((t - tF) / (tL - tF), 0, 1), d = t - tL, up = sm(t, tU, tU + 0.9), dy = -(1 - f * f) * 780 - up * up * 820, sq = 1, sw = 0;
    if (d > 0) { sq = 1 - 0.07 * Math.exp(-d * 6) * Math.cos(d * 18); sw = (Math.sin(clock * 1.9) * 0.0105 + Math.sin(clock * 3.3 + 1) * 0.004) * (1 - up); }
    // 綱に落ちる影
    ctx.save(); ctx.globalAlpha = (0.08 + 0.2 * f) * (1 - up); ctx.fillStyle = '#4a3020'; ctx.beginPath(); ctx.ellipse(cx + 14 + (1 - f) * 30, yb + 10, 80 + (1 - f) * 50, 11 + (1 - f) * 6, 0, 0, TAU); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(cx, -320); ctx.rotate(sw); ctx.translate(-cx, 320); ctx.translate(cx, yb + dy); ctx.scale((x1 - x0) / 126, sq); ctx.drawImage(art.c, -art.ox, -art.oy, art.w, art.h); ctx.restore();
    if (f >= 1 && up < 0.05) warn(ctx, x0, x1, Math.max(C.TOP - 10, h.y0 - h.hw), h2.y0 + h2.hw, 23);
    void i;
  }

  // ======================================================================
  // 八夜: 流れ星がざあっと降る……と思ったら、消しゴムのかす（灰色のよれた粒）
  // ======================================================================
  var NM = 18, NS = 24, CRUMB = null, LAND = { sim: null, t: [] };
  function crumbShapes() { if (CRUMB) return CRUMB; CRUMB = []; for (var i = 0; i < NM; i++) { var n = 3 + Math.floor(H(i, 1, 21) * 3), s = 1.5 + H(i, 2, 21) * 1.5 + (i % 5 === 0 ? 1.1 : 0), p = [], a = H(i, 3, 21) * TAU, x = 0, y = 0, k; for (k = 0; k < n; k++) { p.push([x, y]); a += (H(i, 10 + k, 21) - 0.5) * 2.4; x += Math.cos(a) * 3 * s; y += Math.sin(a) * 3 * s; } var mx = 0, my = 0; p.forEach(function (q) { mx += q[0]; my += q[1]; }); mx /= p.length; my /= p.length; CRUMB.push({ p: p.map(function (q) { return [q[0] - mx, q[1] - my]; }), w: 2.5 * s, pink: i % 3 === 1 }); } return CRUMB; }
  function drawCrumb(ctx, x, y, i, an, a) { var c = crumbShapes()[i], k; ctx.save(); ctx.translate(x, y); ctx.rotate(an); ctx.globalAlpha *= a; line(ctx, c.p, c.w + 1.6, '#4a4750', 0.85); line(ctx, c.p, c.w, c.pink ? '#a39098' : '#8e8a94'); for (k = 0; k < c.p.length - 1; k++) line(ctx, [c.p[k], [lerp(c.p[k][0], c.p[k + 1][0], 0.5), lerp(c.p[k][1], c.p[k + 1][1], 0.5)]], c.w * (0.55 + 0.4 * H(i, k, 31)), c.pink ? '#b8a6ad' : '#a19ea7', 0.9); line(ctx, c.p.map(function (q) { return [q[0] - 0.6, q[1] - c.w * 0.25]; }), Math.max(0.8, c.w * 0.28), c.pink ? '#d6c7cb' : '#c8c4cc', 0.75); for (k = 0; k < 3; k++) dot(ctx, c.p[k % c.p.length][0] + (H(i, k, 33) - 0.5) * c.w, c.p[k % c.p.length][1] + (H(i, k, 34) - 0.5) * c.w * 0.6, 0.7, '#3a3840', 0.8); ctx.restore(); }
  // けしかすになる流れ星（「じゃなくて」で止まる）。xr, yr は止まった所
  function meteorI(st, i) { var tC = fxT(st, 'crumbs'), tr = tC + H(i, 1, 8) * 0.12, dur = 0.2 + H(i, 4, 8) * 0.42, vx = -430 - H(i, 5, 8) * 90, vy = 330 + H(i, 6, 8) * 70, xr = 70 + i / (NM - 1) * 540 + (H(i, 2, 8) - 0.5) * 30, yr = 44 + vy * dur + H(i, 3, 8) * 50; return { tr: tr, ts: tr - dur, xr: xr, yr: yr, vx: vx, vy: vy, Xr: tr * C.SCROLL + xr - NX, vxw: (H(i, 7, 8) - 0.5) * 70, an: H(i, 9, 8) * TAU }; }
  // ただの流れ星（その前に、ざあっと降る）
  function showerI(st, i) { var tM = fxT(st, 'meteor'), tC = fxT(st, 'crumbs'); return { ts: tM + i / NS * (tC - tM - 0.55) + H(i, 1, 6) * 0.1, dur: 0.45 + H(i, 2, 6) * 0.25, x0: 300 + H(i, 3, 6) * 620, y0: 26 + H(i, 4, 6) * 120, vx: -440 - H(i, 5, 6) * 130, vy: 320 + H(i, 6, 6) * 90 }; }
  function streak(ctx, S, hx, hy, vx, vy, len, k) { var L = Math.hypot(vx, vy), ux = vx / L, uy = vy / L, j; if (k <= 0) return; ctx.save(); ctx.lineCap = 'round'; for (j = 0; j < 7; j++) { var a0 = j / 7, a1 = (j + 1) / 7; ctx.globalAlpha = 0.8 * (1 - a0) * k; ctx.strokeStyle = j < 2 ? '#fffbe8' : '#e4eaff'; ctx.lineWidth = 3 * (1 - a0 * 0.8); ctx.beginPath(); ctx.moveTo(hx - ux * len * a0, hy - uy * len * a0); ctx.lineTo(hx - ux * len * a1, hy - uy * len * a1); ctx.stroke(); } ctx.globalAlpha = k; dot(ctx, hx, hy, 2.8, '#fffdf2'); ctx.restore(); if (hx < NX && hx > -20) S.glow(hx, hy, 24, '#fff2c8', 0.8 * k); }
  function crumbPos(sim, m, i, t) {
    var tau = t - m.tr, g = 900, vy0 = -60 - H(i, 11, 8) * 40;
    if (LAND.sim !== sim) LAND = { sim: sim, t: [] };
    var tl = LAND.t[i]; if (tl == null) { var q, hit = 99; for (q = 0; q < 3.2; q += 0.01) { var X = m.Xr + m.vxw * q, y = m.yr + vy0 * q + 0.5 * g * q * q, gy = sim.trailAt(X); if (gy == null || gy === Infinity) continue; if (y >= gy - 3) { hit = q; break; } } LAND.t[i] = tl = hit; }
    if (tl < 90 && tau >= tl) { var XL = m.Xr + m.vxw * tl, gl = sim.trailAt(XL); return { X: XL, y: gl == null ? 999 : gl - 3, land: true, an: m.an + tl * 9 }; }
    return { X: m.Xr + m.vxw * tau, y: m.yr + vy0 * tau + 0.5 * g * tau * tau, land: false, an: m.an + tau * 9 };
  }
  function night8(ctx, sim, st, clock, layer, S) {
    var tM = fxT(st, 'meteor'), tC = fxT(st, 'crumbs'), t = sim.stageT(), i; if (tM == null || tC == null || t < tM) return;
    if (layer === 'back') {
      for (i = 0; i < NS; i++) { var w = showerI(st, i), u = t - w.ts; if (u < 0 || u > w.dur) continue; streak(ctx, S, w.x0 + w.vx * u, w.y0 + w.vy * u, w.vx, w.vy, 140 * Math.min(1, u / 0.16), Math.min(1, u / 0.06) * (1 - sm(u, w.dur - 0.14, w.dur))); }
      for (i = 0; i < NM; i++) { var m = meteorI(st, i); if (t < m.ts || t > m.tr + 0.2) continue; var q = Math.min(t, m.tr), k = t > m.tr ? 1 - (t - m.tr) / 0.2 : 1; streak(ctx, S, m.xr + m.vx * (q - m.tr), m.yr + m.vy * (q - m.tr), m.vx, m.vy, 140 * k * Math.min(1, (t - m.ts) / 0.16), k * Math.min(1, (t - m.ts) / 0.06)); }
    } else if (layer === 'mid') {
      if (t < tC - 0.02) return;
      for (i = 0; i < NM; i++) { var m2 = meteorI(st, i); if (t < m2.tr) continue; var p = crumbPos(sim, m2, i, t); if (!p) continue; var x = SX(sim, p.X); if (x < -30 || x > C.W + 30 || p.y > C.H + 20) continue; var a = cl((t - m2.tr) / 0.16, 0, 1), sq = p.land ? 1 : 1; drawCrumb(ctx, x, p.y, i, p.an, a * sq); }
    }
  }

  // ======================================================================
  // 九夜: 月に「100」と桜（100円玉をこすり出した鉛筆の跡）。そのあと、硬貨のように縁で転がっていく
  // ======================================================================
  var MX = 668, MY = 56, MR = 46, RD = 52;
  function hatch(x, R, ang, sp, r, col, a0, a1, w0, w1) { var ca = Math.cos(ang), sa = Math.sin(ang), k, L = R * 1.6; x.save(); x.strokeStyle = col; x.lineCap = 'round'; for (k = -R * 1.5; k <= R * 1.5; k += sp) { x.globalAlpha = a0 + r() * (a1 - a0); x.lineWidth = w0 + r() * (w1 - w0); var px = -sa * k, py = ca * k; x.beginPath(); x.moveTo(px - ca * L + (r() - 0.5) * 2, py - sa * L + (r() - 0.5) * 2); x.lineTo(px + ca * L, py + sa * L); x.stroke(); } x.restore(); }
  function sakura(x, cx, cy, rb, an) { var k; x.beginPath(); for (k = 0; k < 5; k++) { var a = an - Math.PI / 2 + k * TAU / 5, d = [Math.cos(a), Math.sin(a)], p = [-d[1], d[0]]; function P(u, v) { return [cx + d[0] * rb * u + p[0] * rb * v, cy + d[1] * rb * u + p[1] * rb * v]; } var c0 = P(0.08, 0), A = P(0.95, 0.34), N1 = P(1.02, 0.12), N0 = P(0.84, 0), N2 = P(1.02, -0.12), B = P(0.95, -0.34), q1 = P(0.42, 0.6), q2 = P(0.42, -0.6); x.moveTo(c0[0], c0[1]); x.quadraticCurveTo(q1[0], q1[1], A[0], A[1]); x.lineTo(N1[0], N1[1]); x.lineTo(N0[0], N0[1]); x.lineTo(N2[0], N2[1]); x.lineTo(B[0], B[1]); x.quadraticCurveTo(q2[0], q2[1], c0[0], c0[1]); } x.fill(); }
  function coinArt() {
    return sprite('coin', 128, 128, 64, 64, 2.6, function (x, q, ox, oy) {
      var R = RD, r = wc.rng(77), i;
      x.save(); x.beginPath(); x.arc(0, 0, R, 0, TAU); x.clip(); x.fillStyle = '#e9e7e2'; x.fillRect(-R, -R, 2 * R, 2 * R); hatch(x, R, 0.55, 1.5, r, '#5c5c68', 0.12, 0.3, 0.5, 1.2); hatch(x, R, 0.62, 2.6, r, '#4a4a56', 0.05, 0.16, 0.8, 1.6); x.restore();
      // 盛り上がった所（ふち・数字・桜）に、鉛筆が濃くのる
      var m = wc.canvas(x.canvas.width, x.canvas.height), mx = m.getContext('2d'); mx.setTransform(q, 0, 0, q, ox * q, oy * q); mx.fillStyle = '#000';
      mx.beginPath(); mx.arc(0, 0, R, 0, TAU); mx.arc(0, 0, R - 5.2, 0, TAU, true); mx.fill();
      mx.save(); mx.globalCompositeOperation = 'destination-out'; for (i = 0; i < 120; i++) { var a = i / 120 * TAU; mx.save(); mx.rotate(a); mx.fillRect(R - 1.6, -0.55, 2, 1.1); mx.restore(); } mx.restore();
      mx.font = 'bold 37px "Times New Roman", Georgia, serif'; mx.textAlign = 'center'; mx.textBaseline = 'middle'; mx.fillText('100', 0, 15);
      sakura(mx, -18, -16, 9.6, 0.2); sakura(mx, 0, -28.5, 9.2, -0.1); sakura(mx, 18, -16, 9.6, 0.35);
      mx.save(); mx.globalCompositeOperation = 'destination-out'; [[-18, -16], [0, -28.5], [18, -16]].forEach(function (c) { mx.beginPath(); mx.arc(c[0], c[1], 2.5, 0, TAU); mx.fill(); }); mx.restore();
      [[-18, -16], [0, -28.5], [18, -16]].forEach(function (c) { for (var k = 0; k < 6; k++) { var a2 = k / 6 * TAU; mx.fillRect(c[0] + Math.cos(a2) * 1.6 - 0.4, c[1] + Math.sin(a2) * 1.6 - 0.4, 0.9, 0.9); } });
      var hc = wc.canvas(x.canvas.width, x.canvas.height), hx = hc.getContext('2d'); hx.setTransform(q, 0, 0, q, ox * q, oy * q); hatch(hx, R, 0.55, 1.05, r, '#2c2b34', 0.6, 0.95, 0.9, 1.7); hatch(hx, R, -0.9, 2.2, r, '#3a3944', 0.25, 0.5, 0.6, 1.1); mx.setTransform(1, 0, 0, 1, 0, 0); mx.globalCompositeOperation = 'source-in'; mx.drawImage(hc, 0, 0);
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(m, 0, 0); x.restore();
      x.strokeStyle = 'rgba(40,40,48,0.55)'; x.lineWidth = 0.9; x.beginPath(); x.arc(0, 0, R + 0.3, 0, TAU); x.stroke();
    });
  }
  function moonPlain() { return sprite('moonP', 128, 128, 64, 64, 2, function (x) { var r = wc.rng(5); wc.wash(x, ellP(0, 0, RD, RD, 30), { c: '#f2e6b2', c2: '#f7edc6', a: 0.96, n: 8, v: 0.03, r: r, base: 0.9 }); wc.blob(x, -16, -12, 11, 9, { c: '#e2d39a', a: 0.6, r: r }); wc.blob(x, 18, 14, 8, 7, { c: '#e2d39a', a: 0.55, r: r }); wc.blob(x, 4, 26, 6, 5, { c: '#e2d39a', a: 0.5, r: r }); crayon(x, ellP(0, 0, RD, RD, 32), 1.4, '#8a7a50', 0.8, 9, true); }); }
  function rimArt() { return sprite('rim', 128, 128, 64, 64, 2, function (x) { x.fillStyle = '#66666f'; x.beginPath(); x.arc(0, 0, RD, 0, TAU); x.fill(); x.strokeStyle = 'rgba(210,210,220,0.55)'; x.lineWidth = 0.8; for (var i = 0; i < 90; i++) { var a = i / 90 * TAU; x.beginPath(); x.moveTo(Math.cos(a) * (RD - 5), Math.sin(a) * (RD - 5)); x.lineTo(Math.cos(a) * RD, Math.sin(a) * RD); x.stroke(); } }); }
  function night9(ctx, sim, st, clock, layer) {
    if (layer !== 'back') return; var tR = fxT(st, 'rub'), tRo = fxT(st, 'coinRoll'), t = sim.stageT(); if (tR == null || tRo == null) return; var pl = moonPlain(), cn = coinArt(), rim = rimArt();
    var x = MX, y = MY, sx = 1, an = 0, a = sm(t, 0.3, 1.4), gy = 312, k, rev = cl((t - tR) / 0.85, 0, 1);
    if (t > tRo + 2.6) return;
    if (t >= tRo) {
      var d = t - tRo;
      if (d < 0.45) { var ph = d / 0.45 * TAU * 1.5; sx = Math.cos(ph); y = MY + d * 20; }
      else if (d < 0.85) { var f = (d - 0.45) / 0.4; sx = lerp(1, 0.86, f); y = lerp(MY + 9, gy - MR, f * f); x = MX - f * 16; an = -f * 0.4; }
      else { var e = d - 0.85, dist = 180 * e + 170 * e * e; x = MX - 16 - dist; y = gy - MR - Math.abs(Math.sin(e * 7)) * 8 * Math.exp(-e * 2); an = -0.4 - dist / MR; sx = 0.84 + 0.1 * Math.sin(e * 11); }
    }
    if (x < -90) return;
    ctx.save(); clipAbove(ctx, sim, 2); ctx.globalAlpha = a;
    if (t >= tRo) { var th = Math.max(0, 1 - Math.abs(sx)); ctx.save(); ctx.translate(x + 7 * (0.3 + th) * (sx < 0 ? -1 : 1), y); ctx.rotate(an); ctx.scale(Math.max(0.12, Math.abs(sx)) * MR / RD, MR / RD); ctx.drawImage(rim.c, -rim.ox, -rim.oy, rim.w, rim.h); ctx.restore(); }
    ctx.save(); ctx.translate(x, y); ctx.rotate(an); ctx.scale(Math.max(0.04, Math.abs(sx)) * MR / RD, MR / RD);
    if (rev < 1) ctx.drawImage(pl.c, -pl.ox, -pl.oy, pl.w, pl.h);
    if (rev > 0) { ctx.save(); if (rev < 1) { ctx.beginPath(); ctx.moveTo(-70, -70); var ex = -RD - 6 + rev * (2 * RD + 16); for (k = 0; k <= 12; k++) ctx.lineTo(ex + Math.sin(k * 2.3) * 5 - (k - 6) * 3, -70 + k * 140 / 12); ctx.lineTo(-70, 70); ctx.closePath(); ctx.clip(); } ctx.drawImage(cn.c, -cn.ox, -cn.oy, cn.w, cn.h); ctx.restore(); }
    ctx.restore();
    // こすっている間: 鉛筆のこな
    if (rev > 0 && rev < 1) { var ex2 = MX - MR - 6 + rev * (2 * MR + 16); for (k = 0; k < 5; k++) { var py = MY - 40 + ((clock * 7 + k * 0.37) % 1) * 80; dot(ctx, ex2 + (H(k, Math.floor(clock * 20), 3) - 0.5) * 8, py, 1, '#55555f', 0.6); } }
    ctx.restore();
  }

  // ======================================================================
  // 十夜: 巨大なマグカップが上から降りてきて、紙に茶色い輪じみを置いて去る。原子のまわりの黒い輪の正体
  // ======================================================================
  var VX = 480, VY = 250, MUG_C = '#f2efe8', MUG_N = '#2b3f73', COF = '#3a2214';
  function stainRing(ctx, cx, cy, R, col, a, seed, wet) {
    var n = 72, i, ps; ctx.save(); ctx.globalAlpha *= a; ctx.lineCap = 'round';
    ctx.fillStyle = col; ctx.globalAlpha *= 0.08; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill(); ctx.globalAlpha /= 0.08;
    for (ps = 0; ps < 3; ps++) { ctx.strokeStyle = ps === 2 && wet ? 'rgba(255,240,220,0.5)' : col; ctx.lineWidth = [6.4, 2.6, 1.1][ps]; ctx.globalAlpha = a * [0.42, 0.9, wet ? 0.8 : 0.45][ps]; ctx.beginPath(); for (i = 0; i <= n; i++) { var an = i / n * TAU, rr = R + (H(i, seed, ps) - 0.5) * 1.4 + Math.sin(an * 3 + seed) * 1.3 - (ps === 2 ? 1.6 : 0); if (H(Math.floor(i / 5), seed, 9) < 0.12 && ps === 0) { ctx.moveTo(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr); continue; } if (i) ctx.lineTo(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr); else ctx.moveTo(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr); } ctx.stroke(); }
    var da = H(seed, 3, 3) * TAU; ctx.globalAlpha = a * 0.6; ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(cx + Math.cos(da) * (R + 3), cy + Math.sin(da) * (R + 3), 3.4, 2.4, da, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function electron(ctx, S, cx, cy, R, t, i, a) { var an = t * (1.5 + i * 0.3) + i * 2.1, ex = cx + Math.cos(an) * R, ey = cy + Math.sin(an) * R; dot(ctx, cx, cy, 3.6, '#ffcf7a', a); dot(ctx, cx + 2.4, cy - 1.6, 2.2, '#ff9a6a', a); dot(ctx, ex, ey, 2.6, '#fff4d6', a); if (ex < NX && ex > 0) S.glow(ex, ey, 16, '#ffe9b0', 0.6 * a); if (cx < NX && cx > 0) S.glow(cx, cy, 20, '#ffcf7a', 0.4 * a); }
  // 上から見たマグ（紙に置いた時の形）。ふちは高いので大きく、見る中心から外へずれて見える
  var MB = [336, 198];
  function mugArt() {
    return sprite('mug', 270, 210, 165, 112, 1.6, function (x) {
      var vx = VX - MB[0], vy = VY - MB[1], rb = 62, z, p;
      function at(z) { var m = 1 + z * 0.2; return [vx + (0 - vx) * m, vy + (0 - vy) * m, m]; }
      p = at(0); x.strokeStyle = 'rgba(60,50,46,0.85)'; x.lineWidth = 2.2; x.beginPath(); x.arc(p[0], p[1], rb * p[2] + 0.8, 0, TAU); x.stroke();
      for (z = 0; z <= 1.0001; z += 0.04) { p = at(z); var band = (z > 0.5 && z < 0.62) || (z > 0.7 && z < 0.78), sh = cl(0.84 + z * 0.16, 0, 1); x.fillStyle = band ? MUG_N : 'rgb(' + Math.round(242 * sh) + ',' + Math.round(239 * sh) + ',' + Math.round(232 * sh) + ')'; x.beginPath(); x.arc(p[0], p[1], (rb + z * 4) * p[2], 0, TAU); x.fill(); }
      // 取っ手（左）
      p = at(0.6); var R1 = (rb + 2.4) * p[2], hx = p[0] - R1 - 12 * p[2] + 6 * p[2], hy = p[1]; x.lineCap = 'round'; x.strokeStyle = 'rgba(60,50,46,0.9)'; x.lineWidth = 14 * p[2]; x.beginPath(); x.arc(hx, hy, 20 * p[2], Math.PI * 0.55, Math.PI * 1.45); x.stroke(); x.strokeStyle = MUG_C; x.lineWidth = 10.5 * p[2]; x.beginPath(); x.arc(hx, hy, 20 * p[2], Math.PI * 0.55, Math.PI * 1.45); x.stroke(); x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 2.4 * p[2]; x.beginPath(); x.arc(hx, hy, 22 * p[2], Math.PI * 0.8, Math.PI * 1.2); x.stroke();
      // ふち・内側・コーヒー
      p = at(1); var Rr = (rb + 4) * p[2]; x.fillStyle = '#faf8f3'; x.beginPath(); x.arc(p[0], p[1], Rr, 0, TAU); x.fill(); crayon(x, ellP(p[0], p[1], Rr, Rr, 34), 1.6, '#4a403a', 0.8, 5, true);
      var pi = at(0.93); x.fillStyle = '#e4e0d8'; x.beginPath(); x.arc(pi[0], pi[1], (rb - 3) * pi[2], 0, TAU); x.fill();
      var pc = at(0.82), Rc = (rb - 5) * pc[2]; x.fillStyle = COF; x.beginPath(); x.arc(pc[0], pc[1], Rc, 0, TAU); x.fill(); x.fillStyle = 'rgba(106,62,34,0.7)'; x.beginPath(); x.arc(pc[0], pc[1], Rc, 0, TAU); x.arc(pc[0], pc[1], Rc - 4, 0, TAU, true); x.fill();
      x.strokeStyle = 'rgba(255,246,232,0.75)'; x.lineWidth = 3 * pc[2]; x.beginPath(); x.arc(pc[0], pc[1], Rc * 0.72, -2.5, -1.7); x.stroke(); dot(x, pc[0] + Rc * 0.55, pc[1] + Rc * 0.25, 2 * pc[2], 'rgba(255,240,220,0.5)');
    });
  }
  function mugTop(ctx, bx, by, Hh, al, clock, rip) {
    var art = mugArt(), m = 1 + Hh * 0.2, px = VX + (bx - VX) * m, py = VY + (by - VY) * m, rb = 62, i; ctx.save(); ctx.globalAlpha *= al;
    // 影（紙の上。高いほど、うすく大きい）
    ctx.save(); ctx.globalAlpha *= 0.26 / (1 + Hh * 1.4); ctx.fillStyle = '#20140c'; ctx.beginPath(); ctx.ellipse(bx + 8 + Hh * 26, by + 10 + Hh * 30, (rb + 4) * (1 + Hh * 0.2), (rb + 2) * (1 + Hh * 0.2), 0, 0, TAU); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(px, py); ctx.scale(m, m); ctx.drawImage(art.c, -art.ox, -art.oy, art.w, art.h);
    var pcx = (VX - MB[0]) * -0.164, pcy = (VY - MB[1]) * -0.164, Rc = 57 * 1.164;
    if (rip > 0) { ctx.strokeStyle = 'rgba(200,150,110,' + (0.55 * rip) + ')'; ctx.lineWidth = 1.4; for (i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(pcx, pcy, Rc * (0.25 + i * 0.25 + (1 - rip) * 0.2), 0, TAU); ctx.stroke(); } }
    // 湯気（こっちへ、のぼってくる）
    for (i = 0; i < 3; i++) { var q = mod(clock * 0.4 + i / 3, 1), wx = pcx - 18 + i * 18 + Math.sin(q * 5 + i) * 8, wy = pcy - 4 - q * 30; ctx.save(); ctx.globalAlpha *= 0.32 * Math.sin(q * Math.PI); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4 + q * 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(wx, wy + 10); ctx.quadraticCurveTo(wx + 9, wy, wx, wy - 12); ctx.stroke(); ctx.restore(); }
    ctx.restore(); ctx.restore();
  }
  var OLD = [[600, 150, 42, 3], [150, 226, 54, 7], [1110, 170, 62, 11], [1520, 140, 40, 13]];
  function night10(ctx, sim, st, clock, layer, S) {
    var tD = fxT(st, 'mugDown'), tL = fxT(st, 'mug'), tU = fxT(st, 'mugUp'), t = sim.stageT(), i; if (tD == null) return; var drift = t * 22, nx = MB[0] - (t - tL) * 22, ny = MB[1];
    if (layer === 'back') {
      // 前からある黒い輪（古い輪じみ）と、そのまわりを回る光
      for (i = 0; i < OLD.length; i++) { var o = OLD[i], ox = o[0] - drift; if (ox < -80 || ox > C.W + 80) continue; stainRing(ctx, ox, o[1], o[2], '#24160e', 0.85, o[3], false); electron(ctx, S, ox, o[1], o[2], clock, i, 1); }
      if (t >= tL) { var dry = sm(t, tL + 1.2, tL + 4.5); stainRing(ctx, nx, ny, 62, dry > 0.5 ? '#3a2414' : '#5a3418', 0.95, 5, dry < 0.7); if (t > tU + 0.4) electron(ctx, S, nx, ny, 62, clock, 7, sm(t, tU + 0.4, tU + 0.9)); }
    } else if (layer === 'front') {
      if (t < tD || t > tU + 1.0) return; var Hh, al = 1, rip = 0;
      if (t < tL) { var f = (t - tD) / (tL - tD); Hh = 2.3 * Math.pow(1 - f, 2); al = sm(t, tD, tD + 0.35); } else if (t < tU) { Hh = 0; rip = Math.max(0, 1 - (t - tL) / 1.1); } else { var g = (t - tU) / 0.85; Hh = 2.6 * g * g; al = 1 - sm(t, tU + 0.45, tU + 0.95); }
      mugTop(ctx, nx, ny, Hh, al, clock, rip);
    }
  }

  // ======================================================================
  // 十一夜: オレンジジュースの洪水。下から水かさが上がり、道の言葉が浮かぶ。やがて引く（点の下の床は sim.js）
  // ======================================================================
  // たおれたコップ（横向き。口が右）。gx, gy は口のまん中
  function glassSide(ctx, gx, gy, an, lv, al) {
    var Lg = 250, R = 70, x0 = gx - Lg; ctx.save(); ctx.globalAlpha *= al; ctx.translate(gx, gy); ctx.rotate(an); ctx.translate(-gx, -gy);
    // 影
    ctx.save(); ctx.globalAlpha *= 0.18; ctx.fillStyle = '#3a2a1a'; ctx.beginPath(); ctx.ellipse(gx - Lg / 2 + 14, gy + R + 10, Lg * 0.55, 12, 0, 0, TAU); ctx.fill(); ctx.restore();
    // 中のジュース（下にたまる）
    ctx.save(); ctx.beginPath(); ctx.moveTo(x0, gy - R); ctx.lineTo(gx, gy - R); ctx.ellipse(gx, gy, 16, R, 0, -Math.PI / 2, Math.PI / 2); ctx.lineTo(x0, gy + R); ctx.ellipse(x0, gy, 14, R, 0, Math.PI / 2, Math.PI * 1.5); ctx.closePath(); ctx.clip();
    ctx.fillStyle = 'rgba(214,226,236,0.22)'; ctx.fillRect(x0 - 20, gy - R - 5, Lg + 40, R * 2 + 10);
    if (lv > 0) { var ly = gy + R - lv * R * 1.6; ctx.fillStyle = 'rgba(246,160,48,0.82)'; ctx.beginPath(); ctx.moveTo(x0 - 20, ly); for (var k = 0; k <= 12; k++) ctx.lineTo(x0 - 20 + k * (Lg + 40) / 12, ly + Math.sin(k * 1.3 + gx * 0.05) * 2); ctx.lineTo(gx + 30, gy + R + 10); ctx.lineTo(x0 - 20, gy + R + 10); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(255,214,120,0.6)'; ctx.fillRect(x0 - 20, ly - 1, Lg + 40, 5); }
    ctx.restore();
    // ガラス（ふちの線と、光）
    ctx.strokeStyle = 'rgba(120,136,152,0.8)'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(x0, gy - R); ctx.lineTo(gx, gy - R); ctx.moveTo(x0, gy + R); ctx.lineTo(gx, gy + R); ctx.stroke();
    ctx.lineWidth = 2.6; ctx.beginPath(); ctx.ellipse(gx, gy, 16, R, 0, 0, TAU); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(gx, gy, 12, R - 4, 0, -1.9, -0.6); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,136,152,0.9)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(x0 + 8, gy, 12, R - 2, 0, Math.PI / 2, Math.PI * 1.5); ctx.stroke(); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x0, gy, 14, R, 0, Math.PI / 2, Math.PI * 1.5); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineCap = 'round'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x0 + 30, gy - R + 14); ctx.lineTo(gx - 40, gy - R + 14); ctx.stroke(); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0 + 40, gy - R + 26); ctx.lineTo(x0 + 120, gy - R + 26); ctx.stroke();
    crayon(ctx, [[x0, gy - R], [gx, gy - R]], 1.1, '#5a6878', 0.6, 3); crayon(ctx, [[x0, gy + R], [gx, gy + R]], 1.1, '#5a6878', 0.6, 4);
    ctx.restore();
  }
  function night11(ctx, sim, st, clock, layer) {
    var j = st.juice, t = sim.stageT(), cam = sim.penX(), x, i; if (!j || !K.juiceY) return; var L = K.juiceY(j, t);
    if (layer === 'back') {
      // 引いたあと: 紙にのこった、ジュースのしみ（いちばん上まで来た所）
      var ka = sm(t, j.t2 + 0.2, j.t2 + 1.4); if (ka <= 0) return; var Xa = j.t1 * C.SCROLL - NX - 40, Xb = j.t2 * C.SCROLL + 300; ctx.save(); ctx.globalAlpha = 0.3 * ka; ctx.strokeStyle = '#e48a26'; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.beginPath(); var on = false;
      for (x = -10; x <= C.W + 10; x += 10) { var X = cam + x - NX; if (X < Xa || X > Xb) { on = false; continue; } var y = j.y + 4 + Math.sin(X * 0.031) * 3 + Math.sin(X * 0.09) * 1.4; if (on) ctx.lineTo(x, y); else { ctx.moveTo(x, y); on = true; } } ctx.stroke();
      ctx.globalAlpha = 0.1 * ka; ctx.fillStyle = '#f2a040'; for (x = -10; x <= C.W + 10; x += 60) { var X2 = cam + x - NX; if (X2 < Xa || X2 > Xb) continue; ctx.beginPath(); ctx.ellipse(x + mod(X2, 60) * 0, j.y + 16 + H(Math.floor(X2 / 60), 2, 7) * 30, 14, 6, 0, 0, TAU); ctx.fill(); } ctx.restore();
      return;
    }
    if (layer !== 'mid') return;
    if (L <= C.H + 30) {
    var tilt = -0.24 * (1 - sm(t, j.t0, j.t1 + 0.5)), pts = [];
    for (x = -20; x <= C.W + 20; x += 10) { var Xw = cam + x - NX; pts.push([x, L + Math.sin(Xw * 0.031 + clock * 2.1) * 3.2 + Math.sin(Xw * 0.074 - clock * 3.3) * 1.8 + tilt * (NX - x) * 0.22]); }
    ctx.save();
    function body(off, col, a) { ctx.globalAlpha = a; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-20, C.H + 30); pts.forEach(function (p) { ctx.lineTo(p[0], p[1] + off); }); ctx.lineTo(C.W + 20, C.H + 30); ctx.closePath(); ctx.fill(); }
    body(0, '#f6a234', 0.62); body(16, '#ee8c1c', 0.32); body(64, '#e47e12', 0.28); body(150, '#d8720e', 0.2);
    // 水面の明るい帯と、ふち
    ctx.globalAlpha = 0.55; ctx.fillStyle = '#ffc45a'; ctx.beginPath(); pts.forEach(function (p, k) { if (k) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); for (i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i][0], pts[i][1] + 9 + Math.sin(i * 0.9 + clock) * 2); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1; inkPath(ctx, pts, 1.8, '#c4600c', 0.9, 7);
    // ひかり
    ctx.strokeStyle = 'rgba(255,252,236,0.75)'; ctx.lineWidth = 2; ctx.lineCap = 'round'; for (i = 0; i < 9; i++) { var sx = mod(i * 131 - cam * 1 + 40, C.W + 80) - 40, k2 = Math.floor((sx + 20) / 10); if (!pts[k2]) continue; ctx.globalAlpha = 0.5 + 0.3 * Math.sin(clock * 3 + i); ctx.beginPath(); ctx.moveTo(sx, pts[k2][1] + 4); ctx.lineTo(sx + 14 + (i % 3) * 5, pts[k2][1] + 3); ctx.stroke(); }
    // 果肉のつぶと、あわ
    for (i = 0; i < 46; i++) { var px = mod(i * 97 + H(i, 1, 5) * 60 - cam, C.W + 60) - 30, py = L + 14 + H(i, 2, 5) * 170 + Math.sin(clock * 1.3 + i) * 4; if (py > C.H + 6) continue; ctx.globalAlpha = 0.75; ctx.fillStyle = i % 4 ? '#fbd06a' : '#ffe39a'; ctx.beginPath(); ctx.ellipse(px, py, 3.2 + H(i, 3, 5) * 2.4, 1.2, H(i, 4, 5) * 3, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,250,235,0.7)'; ctx.lineWidth = 1; for (i = 0; i < 16; i++) { var bx = mod(i * 173 - cam * 1.02, C.W + 40) - 20, byy = L + 12 + mod(H(i, 6, 5) * 220 - clock * (22 + H(i, 7, 5) * 30), 200); if (byy > C.H) continue; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.arc(bx + Math.sin(clock * 2 + i) * 3, byy, 1.6 + H(i, 8, 5) * 2.4, 0, TAU); ctx.stroke(); }
    ctx.restore(); }
    // コップ: 左から、たおれて入ってくる。流れ出て、引く時に持ち上げられて、いなくなる
    var g0 = j.t0 - 0.45, gT = sm(t, g0, j.t0 + 0.05), gUp = sm(t, j.t2 - 0.2, j.t2 + 0.7); if (gT > 0 && gUp < 1) {
      var gx = 196 - (t - j.t0) * 10 - (1 - gT) * 260, gy = 236 - gUp * gUp * 90, an = (1 - gT) * -0.9, lv = 0.7 * (1 - sm(t, j.t0, j.t1 + 0.4)) + 0.08, pour = sm(t, j.t0, j.t0 + 0.2) * (1 - sm(t, j.t1 + 0.2, j.t1 + 0.9));
      if (pour > 0) { var sy = gy + 52, sp = [], k3; for (k3 = 0; k3 <= 10; k3++) { var u3 = k3 / 10, yy = lerp(sy, Math.min(L, C.H + 10), u3); sp.push([gx + 10 + u3 * u3 * 70 + Math.sin(clock * 9 + k3) * 2.5, yy]); } ctx.save(); ctx.globalAlpha = 0.86 * pour; line(ctx, sp, 30 * pour, '#f39a2c'); line(ctx, sp.map(function (q) { return [q[0] - 4, q[1]]; }), 8 * pour, '#ffd27a', 0.8); for (k3 = 0; k3 < 9; k3++) { var q3 = (clock * 1.7 + k3 / 9) % 1, ex = sp[10][0] + (H(k3, 2, 9) - 0.3) * 70 * q3, ey = Math.min(L, C.H) - Math.sin(q3 * Math.PI) * 34; dot(ctx, ex, ey, 2.4 + H(k3, 3, 9) * 2.4, '#f6a234', 0.9 * (1 - q3)); } ctx.restore(); }
      glassSide(ctx, gx, gy, an, lv, 1 - gUp);
    }
  }

  var BY = { '2': night2, '4': night4, '5': night5, '7': night7, '8': night8, '9': night9, '10': night10, '11': night11 };
  IN.draw = function (ctx, sim, stage, clock, layer, S) {
    var st = sim.stage, f = BY[st.id]; if (!f || !st.fx) return;
    ctx.save(); try { f(ctx, sim, st, clock, layer, S || K.Scene); } catch (err) { if (!IN.err) { IN.err = err; if (root.console) console.warn('intrude', err); } } ctx.restore();
  };
  // 出来事に、画面のゆれと、こなを足す（音は audio.js）
  IN.onEvent = function (e, sim, S) {
    var h, st = sim.stage;
    switch (e.type) {
      case 'ruler': h = hazOf(sim, 'ruler'); S.shake = Math.max(S.shake, 0.5); if (h) { S.burst((h.X0 + h.X1) / 2, 494, 18, { col: '#ece2c8', kind: 'puff', sp: 1.2, g: -30, r: 2.8, life: 1.1 }); S.burst((h.X0 + h.X1) / 2, 494, 9, { col: '#c9a06a', kind: 'leaf', sp: 1.3, g: 260 }); } break;
      case 'tail': h = hazOf(sim, 'tailTip') || hazOf(sim, 'tail'); S.shake = Math.max(S.shake, 0.4); if (h) S.burst((h.X0 + h.X1) / 2, h.y0 + h.hw, 22, { col: '#f0a862', kind: 'feather', sp: 1.1, g: 30, life: 1.5, r: 1.2 }); break;
      case 'tailUp': h = hazOf(sim, 'tailTip') || hazOf(sim, 'tail'); if (h) S.burst((h.X0 + h.X1) / 2, h.y0 + h.hw, 10, { col: '#e8954a', kind: 'feather', sp: 0.7, g: 20, life: 1.4 }); break;
      case 'sneeze': S.shake = Math.max(S.shake, 0.45); break;
      case 'mug': S.shake = Math.max(S.shake, 0.25); break;
      case 'juice': S.shake = Math.max(S.shake, 0.2); break;
      case 'coinRoll': S.shake = Math.max(S.shake, 0.08); break;
      case 'galileo': if (st.ball != null) S.burst(st.ball * C.SCROLL - sim.L0 * 0.5 - 26, (sim.trailAt(st.ball * C.SCROLL - sim.L0 * 0.5 - 26) || 300) - 4, 10, { col: '#fff3d6', kind: 'puff', sp: 0.6, g: 20, r: 2.2 }); break;
      case 'ballGo': if (st.ball != null) S.burst(st.ball * C.SCROLL - sim.L0 * 0.5, (sim.trailAt(st.ball * C.SCROLL - sim.L0 * 0.5) || 300) - 6, 8, { col: '#fff3d6', kind: 'puff', sp: 0.5, g: 20, r: 2 }); break;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
