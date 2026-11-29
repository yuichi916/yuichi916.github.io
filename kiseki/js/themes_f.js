// 景色（2章のつづき）: 四時間目の音楽室・昼休みのお弁当・五時間目の下書き。描き方は themes_d.js と同じ（鉛筆・ペン・色鉛筆）
// score = 五線紙の世界（遠くに音楽室）／ bento = 父の弁当の地形（昼休みの屋上）／ tracing = 重なったトレーシングペーパー（夕方の光）
// まん中の帯（線が通る所）は うすく、上と下と 遠くの層を こく描く
(function (root) {
  'use strict';
  var K = root.K, wc = K.wc, TH = K.THEMES;

  // ---------- 色 ----------
  var GR = '#4a4c58';   // 鉛筆
  var BL = '#24368c';   // 青のボールペン
  var RD = '#cf3a3a';   // 赤ペン
  var HY = '#ffe55a';   // 黄色の蛍光ペン
  var INK = '#2b2622';  // 楽譜の墨
  var GO = '#c9a24a';   // 金

  // ---------- 道具（themes_d.js と同じもの） ----------
  function sub(P, step) {
    var out = [P[0]], i, k; for (i = 1; i < P.length; i++) { var a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / step)); for (k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    return out;
  }
  // 手で引いた線。o: c 色, a 濃さ, w 太さ, j ゆれ, n なぞる回数, os はみ出し, step 分ける長さ, close 閉じる, mul かけ合わせ
  function pen(c, pts, o) {
    var r = o.r, n = o.n || 1, j = o.j == null ? 0.5 : o.j, os = o.os == null ? 1.5 : o.os, P = o.close ? pts.concat([pts[0]]) : pts, S = sub(P, o.step || 14), k, i;
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; if (o.mul) c.globalCompositeOperation = 'multiply';
    for (k = 0; k < n; k++) {
      var dx = (r() - 0.5) * j * 1.6, dy = (r() - 0.5) * j * 1.6, L0 = S.length - 1;
      c.strokeStyle = wc.rgba(o.c || GR, (o.a == null ? 0.55 : o.a) * (k ? 0.45 + 0.35 * r() : 1)); c.lineWidth = (o.w || 1) * (k ? 0.75 : 1) * (0.9 + 0.2 * r());
      c.beginPath();
      for (i = 0; i <= L0; i++) {
        var x = S[i][0] + dx + (r() - 0.5) * j, y = S[i][1] + dy + (r() - 0.5) * j;
        if (!o.close && os && L0 > 0 && (i === 0 || i === L0)) { var a = S[i === 0 ? 1 : L0 - 1], d = Math.hypot(S[i][0] - a[0], S[i][1] - a[1]) || 1, e = os * r(); x += (S[i][0] - a[0]) / d * e; y += (S[i][1] - a[1]) / d * e; }
        if (i) c.lineTo(x, y); else c.moveTo(x, y);
      }
      c.stroke();
    }
    c.restore();
  }
  function pc(c, pts, r, o) { pen(c, pts, Object.assign({ r: r, c: GR, a: 0.5, w: 0.9, j: 0.5, n: 2, os: 2 }, o || {})); } // 鉛筆
  function bp(c, pts, r, o) { pen(c, pts, Object.assign({ r: r, c: BL, a: 0.88, w: 1.15, j: 0.22, n: 1, os: 0.5, step: 6 }, o || {})); } // ボールペン
  function ik(c, pts, r, o) { pen(c, pts, Object.assign({ r: r, c: INK, a: 0.82, w: 1.1, j: 0.25, n: 1, os: 0.6, step: 5 }, o || {})); } // 墨のペン
  function rc(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
  function ring(cx, cy, rx, ry, n, a0, a1) { var p = [], i; a0 = a0 || 0; a1 = a1 == null ? 6.2832 : a1; for (i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; }
  function rot(p, a, ox, oy) { var ca = Math.cos(a), sa = Math.sin(a); return p.map(function (q) { var x = q[0] - ox, y = q[1] - oy; return [ox + x * ca - y * sa, oy + x * sa + y * ca]; }); }
  function mv(p, dx, dy) { return p.map(function (q) { return [q[0] + dx, q[1] + dy]; }); }
  // 点の列を、なめらかな曲線にする（カットマル・ロム）
  function crPt(p0, p1, p2, p3, t) { var t2 = t * t, t3 = t2 * t; return [0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3), 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]; }
  function cr(P, n) { var out = [], i, k; for (i = 0; i < P.length - 1; i++) for (k = 0; k < n; k++) out.push(crPt(P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)], k / n)); out.push(P[P.length - 1]); return out; }
  function crC(P, n) { var out = [], L = P.length, i, k; for (i = 0; i < L; i++) for (k = 0; k < n; k++) out.push(crPt(P[(i - 1 + L) % L], P[i], P[(i + 1) % L], P[(i + 2) % L], k / n)); return out; } // 閉じた曲線
  function blobS(x, y, rx, ry, n, q, j) { return crC(wc.blobPts(x, y, rx, ry, n, q, j), 3); } // ふちの なめらかな かたまり
  // 横いっぱいの帯（辺を細かく分けておく。水彩のゆがみが大きくならないように）
  // 横の位置の列（左右に少しはみ出させて、はしまで きちんと とどく）
  function xsW(W, step) { var a = [], X; for (X = -24; X < W + 24; X += step) a.push(X); a.push(W + 24); return a; }
  function bandP(y0, y1, W) { return xsW(W, 32).map(function (X) { return [X, y0]; }).concat(xsW(W, 32).reverse().map(function (X) { return [X, y1]; })); }
  function pth(c, P) { c.beginPath(); c.moveTo(P[0][0], P[0][1]); for (var i = 1; i < P.length; i++) c.lineTo(P[i][0], P[i][1]); c.closePath(); }
  function fill(c, P, col, a) { c.fillStyle = wc.rgba(col, a == null ? 1 : a); pth(c, P); c.fill(); }
  // うすい水彩のぬり（ふちが少しゆれる）
  function wash(c, P, col, a, q, o) { wc.wash(c, P, Object.assign({ c: col, a: a, n: 5, v: 0.05, r: q, d: 2 }, o || {})); }
  // 斜線の陰（形の中だけ）。o: ang 向き, gap すき間, c 色, a 濃さ, w 太さ, mul かけ合わせ, cap 線のはし
  function hatch(c, poly, o) {
    var r = o.r, i, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; poly.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    var ang = o.ang == null ? -1 : o.ang, ca = Math.cos(ang), sa = Math.sin(ang), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 2, gap = o.gap || 3.5, d;
    c.save(); if (o.mul) c.globalCompositeOperation = 'multiply'; pth(c, poly); c.clip(); c.lineCap = o.cap || 'round';
    for (d = -R; d <= R; d += gap * (0.8 + 0.4 * r())) {
      var px = cx - sa * d, py = cy + ca * d, s0 = -R * (0.9 + 0.2 * r()), s1 = R * (0.9 + 0.2 * r());
      c.strokeStyle = wc.rgba(o.c || GR, (o.a == null ? 0.2 : o.a) * (0.6 + 0.5 * r())); c.lineWidth = (o.w || 0.8) * (0.8 + 0.4 * r());
      c.beginPath(); c.moveTo(px + ca * s0, py + sa * s0); c.lineTo(px + ca * s1 + (r() - 0.5) * 1.2, py + sa * s1 + (r() - 0.5) * 1.2); c.stroke();
    }
    c.restore();
  }
  function hl(c, poly, r, col, o) { hatch(c, poly, Object.assign({ r: r, c: col || HY, a: 0.3, w: 6.5, gap: 5.2, ang: -0.55, mul: true, cap: 'butt' }, o || {})); } // 蛍光ペン
  function cp(c, poly, r, col, o) { hatch(c, poly, Object.assign({ r: r, c: col, a: 0.32, w: 1.2, gap: 2.4, ang: -0.9, mul: true }, o || {})); } // 色鉛筆
  // 手書きの字のつもりの、小さな線のならび（読めない）
  function kana(c, x, y, len, r, o) {
    o = o || {}; var s = o.s || 7, X = x, k; c.save(); c.strokeStyle = wc.rgba(o.c || GR, o.a || 0.5); c.lineWidth = o.w || 0.8; c.lineCap = 'round'; c.lineJoin = 'round';
    while (X < x + len) {
      if (r() < 0.12) { X += s * 0.9; continue; }
      var n = 2 + Math.floor(r() * 3); c.beginPath();
      for (k = 0; k < n; k++) { var ax = X + r() * s * 0.6, ay = y - s + r() * s * 0.7, t = r(); c.moveTo(ax, ay); if (t < 0.4) c.lineTo(ax + s * (0.3 + r() * 0.5), ay + (r() - 0.5) * 2); else if (t < 0.75) c.lineTo(ax + (r() - 0.5) * 2, ay + s * (0.3 + r() * 0.5)); else c.quadraticCurveTo(ax + s * 0.6, ay + s * 0.1, ax + s * 0.2, ay + s * 0.65); }
      c.stroke(); X += s * (1.05 + r() * 0.2);
    }
    c.restore();
  }
  function star5(cx, cy, R, a0) { var p = [], i; for (i = 0; i <= 5; i++) { var a = (a0 || -1.5708) + i * 2 * 6.2832 / 5; p.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); } return p; }
  // 空や海の帯。上のふちが波うつ（左右のはしでつながる）
  function band(W, y0, y1, amp, s) { var p = xsW(W, 20).map(function (X) { return [X, y0 + amp * (0.6 * Math.sin(X / W * 6.2832 * 3 + s) + 0.4 * Math.sin(X / W * 6.2832 * 7 + s * 2.3))]; }); p.push([W + 24, y1], [-24, y1]); return p; }
  // ぐしゃぐしゃの線の玉（危ないもの）
  function scribble(x, r, R, col, red) {
    var i, k; x.lineCap = 'round'; x.lineJoin = 'round';
    for (i = 0; i < 3; i++) {
      x.strokeStyle = wc.rgba(col, 0.6 + i * 0.12); x.lineWidth = R * (0.026 + i * 0.012); x.beginPath();
      var a = r() * 6.28, p0 = null, pp = null;
      for (k = 0; k < 24; k++) { a += 1.1 + r() * 1.5; var d = R * (0.2 + r() * (0.55 - i * 0.06)), p = [Math.cos(a) * d, Math.sin(a) * d * 0.92]; if (!p0) { x.moveTo(p[0], p[1]); p0 = p; } else x.quadraticCurveTo(pp[0], pp[1], (pp[0] + p[0]) / 2, (pp[1] + p[1]) / 2); pp = p; }
      x.stroke();
    }
    for (i = 0; i < 9; i++) { var b = i / 9 * 6.28 + r() * 0.4, r0 = R * 0.55, r1 = R * (0.86 + r() * 0.12); x.strokeStyle = wc.rgba(col, 0.85); x.lineWidth = R * 0.05; x.beginPath(); x.moveTo(Math.cos(b) * r0, Math.sin(b) * r0); x.lineTo(Math.cos(b + 0.08) * (r0 + r1) / 2, Math.sin(b + 0.08) * (r0 + r1) / 2); x.lineTo(Math.cos(b) * r1, Math.sin(b) * r1); x.stroke(); }
    if (red) { x.strokeStyle = wc.rgba(RD, 0.8); x.lineWidth = R * 0.045; for (i = 0; i < 3; i++) { var c0 = -0.9 + i * 0.35; x.beginPath(); x.moveTo(Math.cos(c0) * R * 0.98, Math.sin(c0) * R * 0.98 - R * 0.1); x.lineTo(Math.cos(c0) * R * 1.18, Math.sin(c0) * R * 1.18 - R * 0.1); x.stroke(); } }
  }
  function crumbs(c, q, x0, y0, n, sp, col) { // 消しかす
    var i; for (i = 0; i < n; i++) { var x = x0 + (q() - 0.5) * sp, y = y0 + (q() - 0.5) * sp * 0.3, a = q() * 6.28, L = 4 + q() * 6, p = [[x, y], [x + Math.cos(a) * L * 0.5 + (q() - 0.5) * 2, y + Math.sin(a) * L * 0.5 + (q() - 0.5) * 2], [x + Math.cos(a) * L, y + Math.sin(a) * L]];
      wc.brush(c, p, { w0: 2.6, w1: 1.6, c: col || '#c2c4c8', a: 0.75, r: q, rough: 0.3 }); pen(c, p, { r: q, c: GR, a: 0.32, w: 0.6, j: 0.3, step: 4, os: 0 }); }
  }

  // ======================================================================
  // 4 音楽室: 五線紙の世界。遠くに、ピアノと黒板の音楽室
  // ======================================================================
  var PR = '#cdbea4';   // 刷ってある五線（紙との差を小さく。塗っていない所に二重に出ないように）
  var WOOD = '#9a6a44', WOOD2 = '#c49a6c', PIANO = '#3a302c';

  // ---------- 楽譜の記号（sp = 五線の 1 間の高さ） ----------
  function nhead(c, x, y, sp, q, col, a, hollow) { // 音符の玉
    var P = rot(ring(x, y, sp * 0.64, sp * 0.45, 14), -0.42, x, y);
    if (!hollow) fill(c, P, col, a * 0.9);
    pen(c, P, { r: q, c: col, a: a, w: Math.max(0.7, sp * (hollow ? 0.17 : 0.08)), j: 0.08, step: 2.5, close: true, n: 1 });
  }
  // 音符 1 つ。o: c 色, a 濃さ, up 棒が上, len 棒の長さ, flag 旗の数, hollow 白玉, whole 全音符。棒の先を返す
  function note(c, x, y, sp, q, o) {
    o = o || {}; var col = o.c || INK, a = o.a == null ? 0.85 : o.a, up = o.up !== false, d = up ? -1 : 1, L = (o.len || 3.3) * sp, sx = x + (up ? 1 : -1) * sp * 0.58, k;
    nhead(c, x, y, sp, q, col, a, o.hollow || o.whole);
    if (o.whole) return null;
    pen(c, [[sx, y + d * sp * 0.1], [sx, y + d * L]], { r: q, c: col, a: a, w: Math.max(0.7, sp * 0.1), j: 0.08, step: 6, os: 0, n: 1 });
    for (k = 0; k < (o.flag || 0); k++) { var fy = y + d * L - d * k * sp * 0.8; pen(c, cr([[sx, fy], [sx + sp * 0.4, fy - d * sp * 0.6], [sx + sp * 0.95, fy - d * sp * 1.35], [sx + sp * 0.7, fy - d * sp * 2.2]], 3), { r: q, c: col, a: a, w: Math.max(0.8, sp * 0.15), j: 0.08, step: 2.5, os: 0, n: 1 }); }
    return [sx, y + d * L];
  }
  function beamed(c, x, y1, y2, gap, sp, q, o) { // はりでつないだ 2 つの音符
    o = o || {}; var col = o.c || INK, a = o.a == null ? 0.85 : o.a, top1 = y1 - 3.3 * sp, top2 = top1 + (y2 - y1) * 0.35, k;
    var s1 = note(c, x, y1, sp, q, { c: col, a: a, len: (y1 - top1) / sp }), s2 = note(c, x + gap, y2, sp, q, { c: col, a: a, len: (y2 - top2) / sp });
    for (k = 0; k < (o.n || 1); k++) { var dy = k * sp * 0.72, P = [[s1[0] - 0.5, s1[1] + dy], [s2[0] + 0.5, s2[1] + dy], [s2[0] + 0.5, s2[1] + dy + sp * 0.42], [s1[0] - 0.5, s1[1] + dy + sp * 0.42]]; fill(c, P, col, a * 0.88); pen(c, P, { r: q, c: col, a: a * 0.6, w: 0.7, j: 0.1, step: 4, close: true }); }
  }
  var CLEF = [[0.1, 3.0], [0.4, 2.7], [0.3, 2.3], [-0.1, 2.2], [-0.55, 2.55], [-0.7, 3.15], [-0.4, 3.8], [0.3, 4.0], [0.9, 3.6], [1.05, 2.9], [0.7, 2.15], [0.05, 1.55], [-0.4, 0.9], [-0.5, 0.0], [-0.25, -0.9], [0.1, -1.6], [0.35, -1.3], [0.3, -0.55], [0.0, 0.2], [-0.12, 1.4], [0.0, 3.0], [0.12, 4.4], [0.14, 5.2], [-0.1, 5.65], [-0.5, 5.6], [-0.62, 5.25], [-0.38, 5.05]];
  function clef(c, x, y, sp, q, col, a) { // ト音記号。y = 五線のいちばん上の線
    var P = cr(CLEF.map(function (p) { return [x + p[0] * sp, y + p[1] * sp]; }), 3);
    pen(c, P, { r: q, c: col, a: a, w: Math.max(0.8, sp * 0.17), j: 0.06, step: 2, os: 0, n: 1 });
    pen(c, P.slice(21, 34), { r: q, c: col, a: a, w: Math.max(1, sp * 0.3), j: 0.06, step: 2, os: 0, n: 1 }); // 太いところ（うずの外がわ）
    fill(c, ring(x - 0.42 * sp, y + 5.28 * sp, sp * 0.27, sp * 0.27, 8), col, a);
  }
  function qrest(c, x, y, sp, q, col, a) { // 四分休符。y = まん中
    var P = cr([[-0.2, -1.5], [0.4, -0.75], [-0.05, -0.15], [0.45, 0.55], [0.0, 0.75], [-0.25, 1.05], [0.05, 1.5]].map(function (p) { return [x + p[0] * sp, y + p[1] * sp]; }), 4);
    pen(c, P, { r: q, c: col, a: a, w: Math.max(0.8, sp * 0.2), j: 0.06, step: 2, os: 0, n: 1 });
    pen(c, P.slice(5, 14), { r: q, c: col, a: a, w: Math.max(1, sp * 0.36), j: 0.06, step: 2, os: 0, n: 1 });
  }
  function erest(c, x, y, sp, q, col, a) { // 八分休符
    var o = { r: q, c: col, a: a, w: Math.max(0.8, sp * 0.13), j: 0.06, step: 2, os: 0 };
    fill(c, ring(x - 0.3 * sp, y - 0.55 * sp, sp * 0.25, sp * 0.25, 8), col, a);
    pen(c, cr([[x - 0.35 * sp, y - 0.35 * sp], [x + 0.05 * sp, y - 0.25 * sp], [x + 0.5 * sp, y - 0.7 * sp]], 4), o);
    pen(c, [[x + 0.5 * sp, y - 0.7 * sp], [x - 0.05 * sp, y + 1.2 * sp]], o);
  }
  function sharp(c, x, y, sp, q, col, a) { // ♯
    var o = { r: q, c: col, a: a, w: Math.max(0.7, sp * 0.1), j: 0.08, step: 3, os: 0 }, o2 = Object.assign({}, o, { w: Math.max(1, sp * 0.26) });
    pen(c, [[x - sp * 0.22, y - sp * 1.25], [x - sp * 0.22, y + sp * 1.4]], o); pen(c, [[x + sp * 0.22, y - sp * 1.4], [x + sp * 0.22, y + sp * 1.25]], o);
    pen(c, [[x - sp * 0.5, y - sp * 0.28], [x + sp * 0.5, y - sp * 0.55]], o2); pen(c, [[x - sp * 0.5, y + sp * 0.55], [x + sp * 0.5, y + sp * 0.28]], o2);
  }
  function flat(c, x, y, sp, q, col, a) { // ♭
    var o = { r: q, c: col, a: a, w: Math.max(0.7, sp * 0.11), j: 0.08, step: 3, os: 0 };
    pen(c, [[x - sp * 0.3, y - sp * 2.1], [x - sp * 0.3, y + sp * 0.55]], o);
    pen(c, cr([[x - sp * 0.3, y - sp * 0.1], [x + sp * 0.1, y - sp * 0.45], [x + sp * 0.42, y - sp * 0.2], [x + sp * 0.2, y + sp * 0.25], [x - sp * 0.3, y + sp * 0.55]], 4), Object.assign({}, o, { w: Math.max(0.9, sp * 0.18) }));
  }
  function fermata(c, x, y, sp, q, col, a) { pen(c, ring(x, y, sp * 1.1, sp * 0.95, 16, 3.1416, 6.2832), { r: q, c: col, a: a, w: Math.max(0.9, sp * 0.16), j: 0.08, step: 3, os: 0 }); fill(c, ring(x, y - sp * 0.2, sp * 0.18, sp * 0.18, 8), col, a); }
  function four(c, x, y, s, q, col, a) { var o = { r: q, c: col, a: a, w: s * 0.26, j: 0.05, step: 2, os: 0 }; pen(c, [[x + s * 0.2, y - s * 0.95], [x - s * 0.5, y + s * 0.3], [x + s * 0.5, y + s * 0.3]], o); pen(c, [[x + s * 0.2, y - s * 0.7], [x + s * 0.2, y + s * 0.95]], o); }
  function staff(c, x0, x1, y, sp, q, col, a, w) { var k; for (k = 0; k < 5; k++) pen(c, [[x0, y + k * sp], [x1, y + k * sp]], { r: q, c: col, a: a, w: w || 0.8, j: 0.12, step: 80, os: 0, n: 1 }); }

  // ---------- 音楽室のもの（遠い層） ----------
  function musicWindow(c, q) { // 窓と、えんじ色のカーテン。まん中が 0
    var L = -66, R = 66, T = 46, B = 284, i;
    cp(c, rc(L + 5, T + 5, R - L - 10, B - T - 10), q, '#8fc0e8', { a: 0.26, gap: 3.2, ang: -1.05 });
    // 外の木（緑の色鉛筆）と、となりの校舎
    pc(c, rc(L + 10, 168, 60, 70), q, { a: 0.22, n: 1 }); for (i = 0; i < 4; i++) pc(c, rc(L + 16 + i * 13, 180, 8, 10), q, { a: 0.18, n: 1, os: 0 });
    for (i = 0; i < 4; i++) { var tx = L + 30 + i * 30 + q() * 8, ty = 236 + q() * 16, P = blobS(tx, ty, 20 + q() * 8, 16 + q() * 6, 9, q, 0.3); cp(c, P, q, '#79a85a', { a: 0.34, gap: 2.4, ang: 0.9 }); pc(c, P, q, { close: true, a: 0.28, n: 1, step: 6 }); }
    pc(c, rc(L, T, R - L, B - T), q, { close: true, a: 0.5 }); pc(c, rc(L + 5, T + 5, R - L - 10, B - T - 10), q, { close: true, a: 0.26, n: 1 });
    pc(c, [[0, T + 5], [0, B - 5]], q, { a: 0.42 }); pc(c, [[L + 5, 150], [R - 5, 150]], q, { a: 0.32 });
    pc(c, [[L - 12, B + 2], [R + 12, B + 2]], q, { a: 0.5 }); pc(c, [[L - 10, B + 6], [R + 10, B + 6]], q, { a: 0.26, n: 1 });
    // カーテン（左右に たばねてある）
    [-1, 1].forEach(function (s) {
      var P = [[R - 12, T - 10], [R + 30, T - 10], [R + 20, 120], [R + 15, 190], [R + 32, B + 8], [R - 8, B + 8], [R + 2, 190], [R - 4, 120]].map(function (p) { return [p[0] * s, p[1]]; });
      wash(c, P, '#a8474a', 0.42, q); cp(c, P, q, '#7e2e33', { a: 0.26, gap: 2.6, ang: 1.45 }); pc(c, P, q, { close: true, a: 0.5 });
      var k; for (k = 0; k < 3; k++) { var fx = R + 4 + k * 8; pc(c, [[fx * s, T - 8], [(fx + 2) * s, 120], [(R + 6 + k * 3) * s, 190], [(fx - 4 + k * 5) * s, B + 6]], q, { a: 0.3, n: 1, j: 0.6 }); }
      pen(c, [[(R - 2) * s, 186], [(R + 18) * s, 194]], { r: q, c: GO, a: 0.8, w: 2.4, j: 0.2, os: 0 });
    });
    pc(c, [[L - 40, T - 13], [R + 40, T - 13]], q, { a: 0.55, w: 1.4 });
    // 床に落ちる窓の光
    cp(c, [[L, 470], [R + 30, 470], [R + 150, 540], [L + 90, 540]], q, '#ffd98a', { a: 0.16, gap: 3.6, w: 2.4, ang: 0.95 });
  }
  function scoreShelf(c, q) { // 楽譜と本の棚。下が 0
    var w = 112, h = 104, P = rc(-w / 2, -h, w, h), k, cols = ['#9a4a44', '#33507e', '#c9a24a', '#5f7d4c', '#7a5c86', '#d9cdb4', '#b8643c', '#2f2f3a'];
    wash(c, P, WOOD2, 0.3, q);
    for (k = 0; k < 2; k++) {
      var by = -h + 6 + k * 50, bx = -w / 2 + 5;
      while (bx < w / 2 - 12) { var bw = 5 + q() * 7, bh = 32 + q() * 10, col = cols[Math.floor(q() * cols.length)], B = rc(bx, by + 44 - bh, bw, bh); wash(c, B, col, 0.5, q, { n: 3 }); pc(c, B, q, { close: true, a: 0.36, n: 1, j: 0.3 }); if (q() < 0.3) pen(c, [[bx + 1.5, by + 44 - bh + 6], [bx + bw - 1.5, by + 44 - bh + 6]], { r: q, c: GO, a: 0.8, w: 1, j: 0.1, os: 0 }); bx += bw + 0.6; }
      var lb = rot(rc(bx + 2, by + 8, 7, 36), 0.32, bx + 2, by + 44); wash(c, lb, '#33507e', 0.45, q, { n: 3 }); pc(c, lb, q, { close: true, a: 0.36, n: 1 });
      pc(c, [[-w / 2, by + 45], [w / 2, by + 45]], q, { a: 0.5 });
    }
    pc(c, P, q, { close: true, a: 0.5 }); cp(c, rc(-w / 2, -h, w, 6), q, WOOD, { a: 0.3, gap: 1.8 });
  }
  function musicBoard(c, q) { // 黒板に、チョークの五線と ドレミ。まん中が 0
    var L = -190, T = 74, w = 380, h = 150, CH = '#fdfcf6', i, k;
    wash(c, rc(L - 7, T - 7, w + 14, h + 14), '#a8794e', 0.36, q);
    wash(c, rc(L, T, w, h), '#4a7a5c', 0.3, q, { n: 6 }); cp(c, rc(L + 2, T + 2, w - 4, h - 4), q, '#3b5646', { a: 0.09, gap: 3.2, ang: -0.25 });
    pc(c, rc(L - 7, T - 7, w + 14, h + 14), q, { close: true, a: 0.5 }); pc(c, rc(L, T, w, h), q, { close: true, a: 0.4, n: 1 });
    // 消したあとの、チョークの粉
    for (i = 0; i < 4; i++) wc.brush(c, [[L + 30 + i * 86, T + 128], [L + 70 + i * 86, T + 118], [L + 112 + i * 86, T + 132]], { w0: 16, w1: 11, c: CH, a: 0.12, r: q, rough: 0.4 });
    var Y = T + 26, sp = 10; staff(c, L + 12, L + w - 12, Y, sp, q, CH, 0.72, 1.3);
    clef(c, L + 28, Y, sp, q, CH, 0.85);
    for (k = 0; k < 8; k++) { var nx = L + 70 + k * 30, ny = Y + 5 * sp - k * sp * 0.5; if (k === 0) pen(c, [[nx - 9, ny], [nx + 9, ny]], { r: q, c: CH, a: 0.75, w: 1.3, j: 0.2, os: 0 }); note(c, nx, ny, sp, q, { c: CH, a: 0.8, up: k < 6 }); kana(c, nx - 5, Y + 4 * sp + 34, 12, q, { c: CH, a: 0.62, s: 7, w: 1 }); }
    // 右の すみ: 「♩＝60」と、小さな音符の落書き
    note(c, L + 318, Y + 18, 8, q, { c: CH, a: 0.75 }); pen(c, [[L + 330, Y + 10], [L + 342, Y + 10]], { r: q, c: CH, a: 0.7, w: 1.2, j: 0.2, os: 0 }); pen(c, [[L + 330, Y + 15], [L + 342, Y + 15]], { r: q, c: CH, a: 0.7, w: 1.2, j: 0.2, os: 0 }); kana(c, L + 346, Y + 18, 16, q, { c: CH, a: 0.7, s: 8, w: 1.1 });
    beamed(c, L + 300, T + 116, T + 108, 22, 7, q, { c: CH, a: 0.7 });
    // チョーク受けと、チョークと黒板けし
    pc(c, [[L - 8, T + h + 8], [L + w + 8, T + h + 8], [L + w + 6, T + h + 14], [L - 6, T + h + 14]], q, { close: true, a: 0.42, n: 1 });
    fill(c, rc(L + 60, T + h + 4, 14, 4), '#fdfcf6', 0.95); pc(c, rc(L + 60, T + h + 4, 14, 4), q, { close: true, a: 0.4, n: 1 }); fill(c, rc(L + 76, T + h + 4, 9, 4), '#f6c9c9', 0.95);
    var E = rc(L + 270, T + h - 1, 34, 9); wash(c, E, '#6a7aa0', 0.6, q, { n: 3 }); pc(c, E, q, { close: true, a: 0.5, n: 1 }); hatch(c, rc(L + 270, T + h + 5, 34, 3), { r: q, a: 0.3, gap: 1.2 });
  }
  function speaker(c, q) { var P = rc(-22, 64, 44, 38); wash(c, P, '#d8cfbf', 0.5, q, { n: 3 }); pc(c, P, q, { close: true, a: 0.5 }); var C = ring(0, 83, 13, 13, 16); hatch(c, C, { r: q, a: 0.26, gap: 2.2, ang: 0.8 }); hatch(c, C, { r: q, a: 0.26, gap: 2.2, ang: -0.8 }); pc(c, C, q, { a: 0.45, n: 1 }); pc(c, [[0, 102], [0, 116], [18, 116]], q, { a: 0.3, n: 1 }); }
  function grandPiano(c, q) { // グランドピアノ（横から。ふたが あいている）。足もとが 0
    var i;
    hatch(c, [[-176, -5], [176, -5], [198, 5], [-156, 5]], { r: q, a: 0.15, gap: 2.4, ang: -0.3 });
    // 足（キャスターつき）と、ペダルの台
    [[-128, -124], [128, 122]].forEach(function (L) { var P = [[L[0] - 6, -126], [L[0] + 6, -126], [L[1] + 4, -12], [L[1] - 4, -12]]; wash(c, P, PIANO, 0.4, q, { n: 3 }); pc(c, P, q, { close: true, a: 0.5, n: 1 }); pc(c, ring(L[1], -7, 5, 5, 10), q, { a: 0.5, n: 1 }); fill(c, rc(L[1] - 5, -16, 10, 3), GO, 0.7); });
    var Ly = [[-66, -126], [-40, -126], [-44, -32], [-62, -32]]; hatch(c, Ly, { r: q, c: PIANO, a: 0.3, gap: 2 }); pc(c, Ly, q, { close: true, a: 0.45, n: 1 });
    pc(c, [[-72, -28], [-34, -28]], q, { a: 0.45, n: 1 }); for (i = 0; i < 3; i++) { c.fillStyle = wc.rgba(GO, 0.9); c.beginPath(); c.ellipse(-63 + i * 10, -23, 3.8, 1.9, 0, 0, 7); c.fill(); }
    // 本体と、鍵盤の出っぱり
    var B = [[-150, -168], [146, -168], [158, -162], [160, -146], [156, -130], [146, -126], [-150, -126]];
    wash(c, B, PIANO, 0.34, q); hatch(c, B, { r: q, c: PIANO, a: 0.24, gap: 2.2, ang: -0.8 });
    var KB = [[-180, -152], [-150, -152], [-150, -130], [-180, -130]]; wash(c, KB, PIANO, 0.34, q, { n: 3 }); pc(c, KB, q, { close: true, a: 0.5, n: 1 });
    fill(c, rc(-178, -158, 28, 6), '#fbf7ec', 0.9); pc(c, rc(-178, -158, 28, 6), q, { close: true, a: 0.4, n: 1 }); for (i = 0; i < 5; i++) pc(c, [[-175 + i * 5.5, -158], [-175 + i * 5.5, -152]], q, { a: 0.4, n: 1, os: 0, w: 0.6 });
    pc(c, B, q, { close: true, a: 0.62, w: 1.1 });
    kana(c, -54, -140, 46, q, { c: GO, a: 0.85, s: 6, w: 1 }); // 金の文字（読めない）
    // ふた（ななめに あいている）と、つっかい棒
    var Ld = [[-118, -170], [150, -170], [112, -262], [-72, -226]];
    wash(c, Ld, PIANO, 0.2, q); hatch(c, Ld, { r: q, c: PIANO, a: 0.2, gap: 2.8, ang: 0.5 }); pc(c, Ld, q, { close: true, a: 0.58 });
    pen(c, [[-60, -230], [96, -256]], { r: q, c: '#ffffff', a: 0.6, w: 1.4, j: 0.3, step: 10, os: 0 }); // つやの ぬり残し
    pc(c, [[70, -170], [84, -246]], q, { a: 0.58, w: 1.3 });
    // 譜面台と、のせた楽譜
    var D = [[-146, -170], [-124, -214], [-82, -214], [-104, -170]]; hatch(c, D, { r: q, c: PIANO, a: 0.26, gap: 2 }); pc(c, D, q, { close: true, a: 0.5, n: 1 });
    var Sh = [[-140, -175], [-121, -210], [-90, -210], [-109, -175]]; fill(c, Sh, '#fbf6e6', 0.92); pc(c, Sh, q, { close: true, a: 0.4, n: 1 });
    for (i = 0; i < 4; i++) pc(c, [[-136 + i * 4.6, -182 - i * 7.4], [-106 + i * 4.6, -182 - i * 7.4]], q, { a: 0.3, n: 1, os: 0, w: 0.6 });
  }
  function recorder(c, q, L) { // つるした たて笛。上（ひも）が 0
    pc(c, [[0, 0], [0, 20]], q, { a: 0.45, n: 1 });
    var w = L * 0.07, y0 = 20, P = [[-w * 0.95, y0], [w * 0.95, y0], [w, y0 + L * 0.2], [w * 0.8, y0 + L * 0.86], [w * 1.5, y0 + L], [-w * 1.5, y0 + L], [-w * 0.8, y0 + L * 0.86], [-w, y0 + L * 0.2]], i;
    wash(c, P, '#efe3c6', 0.85, q, { n: 4 }); cp(c, [[w * 0.2, y0], [w, y0], [w, y0 + L * 0.2], [w * 0.8, y0 + L * 0.86], [w * 1.5, y0 + L], [w * 0.4, y0 + L]], q, '#b8a27a', { a: 0.3, gap: 1.8 });
    pc(c, P, q, { close: true, a: 0.55 });
    [0.2, 0.86].forEach(function (f) { pen(c, [[-w * 1.05, y0 + L * f], [w * 1.05, y0 + L * f]], { r: q, c: '#8a6a4a', a: 0.7, w: 1.4, j: 0.1, os: 0 }); });
    fill(c, rc(-w * 0.45, y0 + L * 0.1, w * 0.9, L * 0.04), '#5a4a3e', 0.6);
    for (i = 0; i < 7; i++) { c.fillStyle = 'rgba(70,58,50,0.7)'; c.beginPath(); c.arc(0, y0 + L * (0.32 + i * 0.075), w * 0.32, 0, 7); c.fill(); }
  }
  function triangle(c, q, s) { // トライアングルと、ばち。上（ひも）が 0
    pc(c, [[0, 0], [0, s * 0.3]], q, { a: 0.45, n: 1 });
    var P = [[-s * 0.05, s * 0.3], [-s * 0.5, s * 1.12], [s * 0.5, s * 1.12], [s * 0.09, s * 0.38]];
    pen(c, P, { r: q, c: '#80838e', a: 0.9, w: 2.2, j: 0.12, step: 4, os: 0 }); pen(c, mv(P, -0.8, -0.8), { r: q, c: '#ffffff', a: 0.7, w: 0.7, j: 0.1, step: 4, os: 0 });
    pc(c, [[s * 0.62, 0], [s * 0.62, s * 0.18]], q, { a: 0.4, n: 1 }); pen(c, [[s * 0.62, s * 0.18], [s * 0.66, s * 0.95]], { r: q, c: '#80838e', a: 0.9, w: 1.6, j: 0.1, os: 0 });
  }
  function castanet(c, q) { // カスタネット（赤と青）。上（ひも）が 0
    pc(c, [[0, 0], [0, 14]], q, { a: 0.45, n: 1 });
    var A = ring(0, 30, 15, 15, 16), B = ring(0, 33, 15, 14, 16, 0, 3.1416);
    wash(c, A, '#c9443e', 0.65, q, { n: 4 }); cp(c, A, q, '#9a2e2a', { a: 0.25, gap: 2 }); pen(c, A, { r: q, c: '#7a2622', a: 0.6, w: 1, j: 0.2, step: 4 });
    wash(c, B.concat([[-15, 33]]), '#3d5d9e', 0.65, q, { n: 3 }); pen(c, B, { r: q, c: '#26386a', a: 0.6, w: 1, j: 0.2, step: 4 });
    pc(c, [[-6, 16], [6, 16], [0, 22]], q, { a: 0.5, n: 1, close: true });
  }
  function wallHooks(c, q) { // 壁の横木に、たて笛・トライアングル・カスタネット。まん中が 0
    pc(c, [[-62, 108], [62, 108]], q, { a: 0.45, w: 1.3 }); pc(c, [[-62, 113], [62, 113]], q, { a: 0.25, n: 1 }); cp(c, rc(-62, 108, 124, 5), q, WOOD, { a: 0.3, gap: 1.6 });
    c.save(); c.translate(-38, 112); recorder(c, q, 118); c.restore();
    c.save(); c.translate(6, 112); triangle(c, q, 58); c.restore();
    c.save(); c.translate(44, 112); castanet(c, q); c.restore();
    // 音符の長さの表（はり紙）
    var Pp = rot(rc(-50, 18, 100, 70), 0.025, 0, 50); fill(c, Pp, '#fbf8ee', 0.9); pc(c, Pp, q, { close: true, a: 0.45, n: 1 });
    note(c, -32, 46, 5, q, { c: GR, a: 0.7, whole: true }); note(c, -14, 46, 5, q, { c: GR, a: 0.7, hollow: true }); note(c, 4, 46, 5, q, { c: GR, a: 0.7 }); note(c, 22, 46, 5, q, { c: GR, a: 0.7, flag: 1 }); note(c, 38, 46, 5, q, { c: GR, a: 0.7, flag: 2 });
    kana(c, -40, 74, 80, q, { s: 6, a: 0.45 }); c.fillStyle = 'rgba(207,58,58,0.6)'; c.beginPath(); c.arc(0, 21, 2, 0, 7); c.fill();
  }
  function cabinet(c, q) { // 低い戸だな。下が 0
    var w = 124, h = 100, P = rc(-w / 2, -h, w, h); wash(c, P, WOOD2, 0.34, q); cp(c, P, q, WOOD, { a: 0.14, gap: 3, ang: -1.4 });
    pc(c, P, q, { close: true, a: 0.5 }); pc(c, [[-w / 2 - 4, -h - 2], [w / 2 + 4, -h - 2], [w / 2 + 4, -h + 3], [-w / 2 - 4, -h + 3]], q, { close: true, a: 0.45, n: 1 });
    pc(c, [[0, -h + 4], [0, -4]], q, { a: 0.45, n: 1 }); [-6, 6].forEach(function (k) { fill(c, ring(k, -h * 0.5, 2.2, 2.2, 8), GO, 0.85); });
  }
  function metronome(c, q, s) { // ふりこの メトロノーム。下が 0
    var B = [[-s * 0.5, 0], [-s * 0.22, -s * 1.5], [s * 0.22, -s * 1.5], [s * 0.5, 0]], i;
    wash(c, B, WOOD, 0.55, q, { n: 4 }); cp(c, [[s * 0.06, 0], [s * 0.08, -s * 1.5], [s * 0.22, -s * 1.5], [s * 0.5, 0]], q, '#6a4228', { a: 0.34, gap: 1.8, ang: -1.1 }); pc(c, B, q, { close: true, a: 0.62 });
    var F = [[-s * 0.24, -s * 0.14], [-s * 0.1, -s * 1.3], [s * 0.1, -s * 1.3], [s * 0.24, -s * 0.14]]; fill(c, F, '#efe2c4', 0.9); pc(c, F, q, { close: true, a: 0.5, n: 1 });
    for (i = 0; i < 8; i++) { var yy = -s * (0.32 + i * 0.12), hw = s * (0.07 - i * 0.004); pc(c, [[-hw, yy], [hw, yy]], q, { a: 0.4, n: 1, os: 0, w: 0.6 }); }
    var a = 0.34, px = 0, py = -s * 0.2, ex = px + Math.sin(a) * s * 1.5, ey = py - Math.cos(a) * s * 1.5;
    pen(c, [[px, py], [ex, ey]], { r: q, c: '#7d808a', a: 0.95, w: 1.5, j: 0.1, os: 0 });
    var wx = px + Math.sin(a) * s * 0.95, wy = py - Math.cos(a) * s * 0.95, Wt = rot([[wx - s * 0.11, wy - s * 0.07], [wx + s * 0.11, wy - s * 0.07], [wx + s * 0.08, wy + s * 0.07], [wx - s * 0.08, wy + s * 0.07]], a, wx, wy);
    fill(c, Wt, GO, 0.92); pen(c, Wt, { r: q, c: '#8a6a2a', a: 0.7, w: 0.8, j: 0.1, step: 3, close: true });
    pc(c, rc(-s * 0.58, -s * 0.06, s * 1.16, s * 0.08), q, { close: true, a: 0.5, n: 1 });
  }

  // ---------- まん中の層 ----------
  function stand(c, q, h) { // 譜面台。足もとが 0
    var col = '#3a3634', k, l;
    ik(c, [[0, -h * 0.34], [-h * 0.24, 0]], q, { c: col, w: 1.3 }); ik(c, [[0, -h * 0.34], [h * 0.24, 0]], q, { c: col, w: 1.3 }); ik(c, [[0, -h * 0.34], [h * 0.05, -3]], q, { c: col, w: 1.1, a: 0.55 });
    ik(c, [[0, -h * 0.34], [0, -h * 0.72]], q, { c: col, w: 1.7 }); fill(c, ring(h * 0.02, -h * 0.5, 2.4, 2.4, 8), col, 0.8);
    var D = [[-h * 0.31, -h * 0.71], [h * 0.31, -h * 0.71], [h * 0.27, -h], [-h * 0.27, -h]];
    hatch(c, D, { r: q, c: col, a: 0.36, gap: 1.7, ang: 0.2 }); ik(c, D, q, { c: col, close: true, w: 1.2 }); ik(c, [[-h * 0.33, -h * 0.71], [h * 0.33, -h * 0.71]], q, { c: col, w: 2.2 });
    var S = [[-h * 0.25, -h * 0.74], [h * 0.23, -h * 0.75], [h * 0.21, -h * 1.03], [-h * 0.22, -h * 1.04]]; fill(c, S, '#fbf6e6', 0.95); pc(c, S, q, { close: true, a: 0.5, n: 1 });
    for (k = 0; k < 2; k++) for (l = 0; l < 5; l++) { var yy = -h * (0.99 - k * 0.13) + l * 1.7; pc(c, [[-h * 0.2, yy], [h * 0.19, yy]], q, { a: 0.3, n: 1, os: 0, w: 0.5, j: 0.2 }); }
    note(c, -h * 0.1, -h * 0.93, 1.7, q, { c: GR, a: 0.6 }); note(c, h * 0.02, -h * 0.95, 1.7, q, { c: GR, a: 0.6 }); note(c, h * 0.12, -h * 0.8, 1.7, q, { c: GR, a: 0.6 });
  }
  function xylophone(c, q) { // 木琴（台つき）。足もとが 0
    var n = 13, i, cy = -48;
    pc(c, [[-92, -36], [-80, 0]], q, { a: 0.55, w: 1.2 }); pc(c, [[-74, -36], [-86, 0]], q, { a: 0.45 }); pc(c, [[92, -36], [80, 0]], q, { a: 0.55, w: 1.2 }); pc(c, [[74, -36], [86, 0]], q, { a: 0.45 });
    var Rl = [[-100, cy - 18], [100, cy - 9], [100, cy - 5], [-100, cy - 13]], Rl2 = [[-100, cy + 13], [100, cy + 5], [100, cy + 9], [-100, cy + 18]];
    [Rl, Rl2].forEach(function (P) { wash(c, P, '#5e3a24', 0.5, q, { n: 3 }); pc(c, P, q, { close: true, a: 0.5, n: 1 }); });
    for (i = 0; i < n; i++) {
      var bx = -96 + i * 15, L = 50 - i * 2.2, P = rc(bx, cy - L / 2, 12, L);      wash(c, P, '#b06a40', 0.62, q, { n: 3, v: 0.03 }); cp(c, rc(bx + 7, cy - L / 2, 5, L), q, '#7e4428', { a: 0.3, gap: 1.5, ang: 1.2 }); pen(c, P, { r: q, c: '#6a3a22', a: 0.6, w: 0.9, j: 0.2, step: 6, close: true });
      [-0.3, 0.3].forEach(function (f) { fill(c, ring(bx + 6, cy + L * f, 1.4, 1.4, 6), '#3a2a20', 0.7); });
    }
    // ばち（赤い毛糸の玉）
    [[-30, -4, 0.5], [14, 4, 0.38]].forEach(function (m) { var x0 = m[0], ex = x0 + 64, ey = cy - 34 - m[1] * 3 - m[2] * 10; pc(c, [[x0, cy - 24 + m[1]], [ex, ey]], q, { a: 0.6, w: 1.3 }); var Bb = wc.blobPts(x0, cy - 26 + m[1], 6, 5.5, 8, q, 0.2); wash(c, Bb, '#d24a4a', 0.75, q, { n: 3 }); pen(c, Bb, { r: q, c: '#8a2a2a', a: 0.6, w: 0.9, j: 0.2, step: 3, close: true }); });
  }

  TH.score = {
    pal: { paper: '#f6efdb', top: '#f3ead4', mid: '#f5edd9', bot: '#f1e6cf', cloud: '#ffffff', sun: '#fff0c8', g1: '#c9b393', g2: '#dbcab0', g3: '#e8dcc8', fog: '#f4ebd6', grid: '#d6c6a8', pencil: '#5e5650', ink: '#23358a' },
    sun: [0, 0, 0], cloud: 0, fog: [0.08, 0.2, 0.1, 0.16], ground: 0, light: '#ffcf6a', weather: 'dust', dark: 0, hazCol: INK, printCol: 'rgba(58,46,40,1)', dense: 0.5,
    // 歌がすすむと、部屋の光が少し金色になる
    mood: function (sim) { return [[1.06, 0.97, 0.86], sim.stage.boss ? 0 : 0.18 + 0.22 * K.smooth((sim.stageT() - 18) / 16)]; },
    far: function (x, W, H, r) {
      var i, SYS = [30, 122, 214, 306, 398, 490];
      x.fillStyle = '#f6efdb'; x.fillRect(-4, -4, W + 8, H + 8);
      // 古い五線紙の、うすい黄ばみ
      for (i = 0; i < 9; i++) (function (i) { wc.put(x, W, 70 + i * 140, 90, 500 + i, function (c, q) { wc.blob(c, 0, 40 + q() * 460, 40 + q() * 50, 24 + q() * 30, { c: '#ead9b4', a: 0.16, n: 4, r: q, v: 0.4 }); }); })(i);
      // 刷ってある五線（6 段）。段のはじめに ト音記号、ところどころに小節線
      SYS.forEach(function (y, si) {
        staff(x, -4, W + 4, y, 7, r, PR, 0.95, 0.8);
        [352, 672, 992, 1270].forEach(function (bx) { pen(x, [[bx, y], [bx, y + 28]], { r: r, c: PR, a: 0.95, w: 0.9, j: 0.05, step: 40, os: 0 }); });
        wc.put(x, W, 26, 20, 520 + si, function (c, q) { clef(c, 0, y, 7, q, PR, 1); if (si === 0) { four(c, 17, y + 7, 7, q, PR, 1); four(c, 17, y + 21, 7, q, PR, 1); } });
      });
      // 一段目: 鉛筆で書いた「きらきら星」（ド ド ソ ソ ラ ラ ソ ｜ ファ ファ ミ ミ レ レ ド）と、歌詞
      var E4 = SYS[0] + 28, MEL = [[0, 1], [0, 1], [4, 1], [4, 1], [5, 1], [5, 1], [4, 2], [3, 1], [3, 1], [2, 1], [2, 1], [1, 1], [1, 1], [0, 2]], nx = 96;
      MEL.forEach(function (m, k) { var ny = E4 - (m[0] - 2) * 3.5; if (m[0] === 0) pen(x, [[nx - 7, E4 + 7], [nx + 7, E4 + 7]], { r: r, c: GR, a: 0.55, w: 0.8, j: 0.2, os: 0 }); note(x, nx, ny, 7, r, { c: GR, a: 0.6, hollow: m[1] === 2, len: 3.2 }); nx += m[1] * 30 + (k === 6 ? 26 : 0); });
      kana(x, 90, E4 + 22, 230, r, { s: 6, a: 0.36 }); kana(x, 360, E4 + 22, 220, r, { s: 6, a: 0.36 });
      pen(x, ring(250, E4 - 13, 14, 12, 16), { r: r, c: RD, a: 0.55, w: 1.1, j: 0.4, step: 4 }); // 先生の赤丸
      // 二段目の右: 書きかけて、消しゴムで消した音符（あとが うすく残る）
      [[1010, 3], [1040, 4], [1070, 2], [1100, 1]].forEach(function (n) { note(x, n[0], SYS[1] + 28 - (n[1] - 2) * 3.5, 7, r, { c: GR, a: 0.22, len: 3 }); });
      wc.brush(x, [[996, SYS[1] + 18], [1050, SYS[1] + 12], [1112, SYS[1] + 20]], { w0: 26, w1: 20, c: '#f6efdb', a: 0.4, r: r, rough: 0.4 });
      // 窓・楽譜の棚・黒板・スピーカー・ピアノ・壁の楽器と戸だな
      wc.put(x, W, 130, 120, 10, function (c, q) { musicWindow(c, q); });
      wc.put(x, W, 300, 70, 11, function (c, q) { c.translate(0, 470); scoreShelf(c, q); });
      wc.put(x, W, 578, 210, 12, function (c, q) { musicBoard(c, q); });
      wc.put(x, W, 812, 40, 13, function (c, q) { speaker(c, q); });
      wc.put(x, W, 968, 210, 14, function (c, q) { c.translate(0, 470); grandPiano(c, q); });
      wc.put(x, W, 1196, 90, 15, function (c, q) { wallHooks(c, q); c.translate(0, 470); cabinet(c, q); c.translate(30, -102); metronome(c, q, 36); });
      // ゆか（板の目）
      pc(x, [[-4, 470], [W + 4, 470]], r, { a: 0.42, step: 60 }); cp(x, rc(-4, 471, W + 8, 80), r, '#c9a77c', { a: 0.12, gap: 4, ang: -0.12 });
      for (i = 0; i < 20; i++) { var fx = i * 64 + 10; pc(x, [[fx, 471], [fx - 30 - (fx - 640) * 0.08, 540]], r, { a: 0.16, n: 1, step: 30 }); }
    },
    mid: function (x, W, H, r) {
      // 譜面台
      [[150, 0.03], [528, -0.02], [905, 0.025]].forEach(function (d, i) { wc.put(x, W, d[0], 70, 20 + i, function (c, q) { c.translate(0, 497); c.rotate(d[1]); stand(c, q, 112); }); });
      // 木琴と、とびだす小さな音符
      wc.put(x, W, 716, 110, 24, function (c, q) { c.translate(0, 498); xylophone(c, q); note(c, 50, -96, 5, q, { c: INK, a: 0.45, flag: 1 }); note(c, 74, -112, 4.5, q, { c: INK, a: 0.35 }); });
      // 上のはしに浮かぶ、大きな音符と休符（墨。ところどころ金の蛍光ペン）。黒板と重ならないよう、上のほうに小さめに
      wc.put(x, W, 84, 60, 30, function (c, q) { hl(c, ring(-22, 66, 11, 8, 10), q, '#f5d36a', { a: 0.42, w: 5, gap: 4 }); beamed(c, -22, 66, 56, 40, 12, q, { c: INK, a: 0.7 }); });
      wc.put(x, W, 330, 40, 31, function (c, q) { qrest(c, 0, 48, 13, q, INK, 0.66); });
      wc.put(x, W, 560, 50, 32, function (c, q) { fermata(c, 0, 42, 15, q, INK, 0.64); });
      wc.put(x, W, 800, 70, 34, function (c, q) { note(c, -22, 70, 12, q, { c: INK, a: 0.68, hollow: true }); note(c, 24, 70, 12, q, { c: INK, a: 0.68, hollow: true }); pen(c, ring(1, 77, 21, 7, 14, 0.3, 2.84), { r: q, c: INK, a: 0.62, w: 1.8, j: 0.1, step: 3, os: 0 }); hl(c, ring(24, 70, 12, 9, 10), q, '#f5d36a', { a: 0.45, w: 5, gap: 4 }); });
      wc.put(x, W, 1010, 40, 35, function (c, q) { erest(c, 0, 50, 15, q, INK, 0.66); });
      wc.put(x, W, 1170, 80, 36, function (c, q) { note(c, -34, 52, 11, q, { c: INK, a: 0.66, whole: true }); var o = { r: q, c: INK, a: 0.55, w: 1.3, j: 0.15, step: 6, os: 0 }; pen(c, [[-6, 52], [46, 42]], o); pen(c, [[-6, 52], [46, 62]], o); pen(c, ring(-34, 52, 17, 13, 16), { r: q, c: RD, a: 0.5, w: 1.2, j: 0.5, step: 4 }); });
    },
    near: function (x, W, H, r) {
      var i, KW = W / 49;
      // 鍵盤のふた（木）と、赤いフェルト
      // 鍵盤のふた（木）と、赤いフェルト（地面の色がうすくなる下のはしに見えるよう、低めに）
      var Lid = bandP(499, 510, W), KT = 513; wash(x, Lid, '#7a4a2e', 0.6, r, { n: 4, v: 0.02 }); cp(x, Lid, r, '#4e2c1a', { a: 0.3, gap: 2.2, ang: -0.15 });
      pc(x, [[-4, 499], [W + 4, 499]], r, { a: 0.55, step: 60 }); kana(x, 610, 508, 64, r, { c: GO, a: 0.9, s: 5, w: 1 });
      fill(x, rc(-4, 510, W + 8, 3), '#a8343a', 0.78);
      // 白い鍵（7 の倍数で、左右がつながる）
      fill(x, rc(-4, KT, W + 8, 40), '#fbf7ec', 0.94); hatch(x, rc(-4, KT, W + 8, 4), { r: r, a: 0.2, gap: 1.6, ang: -0.4 });
      for (i = 0; i <= 49; i++) pc(x, [[i * KW, KT], [i * KW + (r() - 0.5), 542]], r, { a: 0.5, n: 1, j: 0.35, step: 10, os: 0 });
      // 黒い鍵（ド#・レ#・ファ#・ソ#・ラ#）
      for (i = 0; i < 49; i++) { var m = i % 7; if (m === 0 || m === 1 || m === 3 || m === 4 || m === 5) {
        var bx = (i + 1) * KW - KW * 0.3, P = [[bx, KT - 1], [bx + KW * 0.6, KT - 1], [bx + KW * 0.6 - 0.5, KT + 21], [bx + 0.5, KT + 21]];
        hatch(x, [[bx - 1, KT + 21], [bx + KW * 0.6 + 1, KT + 21], [bx + KW * 0.6 + 3, KT + 25], [bx + 1, KT + 25]], { r: r, a: 0.18, gap: 1.4 });
        fill(x, P, INK, 0.62); hatch(x, P, { r: r, c: INK, a: 0.45, gap: 1.5, ang: 1.25 }); pen(x, P, { r: r, c: INK, a: 0.8, w: 0.9, j: 0.2, step: 6, close: true });
        pen(x, [[bx + 2.4, KT + 2], [bx + 2.4, KT + 17]], { r: r, c: '#ffffff', a: 0.45, w: 1, j: 0.2, step: 6, os: 0 });
      } }
      // 鍵盤の上に すべり落ちた楽譜（ふちが ぎざぎざ）
      wc.put(x, W, 230, 170, 5, function (c, q) {
        c.translate(0, 506); c.rotate(-0.05); var P = [], k; for (k = 0; k <= 30; k++) P.push([-150 + k * 10, -2 + (q() - 0.5) * 1.6]); P.push([150, 60], [-150, 60]);
        hatch(c, mv(P, 4, 4), { r: q, a: 0.12, gap: 2 }); fill(c, P, '#fbf6e8', 0.96); pc(c, P, q, { close: true, a: 0.42, n: 1, step: 10 });
        staff(c, -136, 136, 12, 5, q, PR, 1, 0.7); clef(c, -128, 12, 5, q, PR, 1); [[-96, 2], [-74, 4], [-52, 3], [-30, 5], [0, 4], [22, 2], [44, 1], [80, 0]].forEach(function (n) { note(c, n[0], 32 - n[1] * 2.5, 5, q, { c: INK, a: 0.6, len: 3 }); });
        pen(c, [[110, 12], [110, 32]], { r: q, c: PR, a: 1, w: 0.8, j: 0.05, os: 0 }); kana(c, -8, 50, 18, q, { s: 5, a: 0.4 });
        var Dg = [[150, -2], [150, 18], [130, -2]]; fill(c, Dg, '#efe6d0', 0.95); pc(c, Dg, q, { close: true, a: 0.4, n: 1 });
      });
      // 指揮棒（白い棒と、コルクの にぎり）
      wc.put(x, W, 840, 130, 6, function (c, q) { c.translate(-110, 522); c.rotate(-0.07); hatch(c, [[0, 6], [220, 6], [210, 10], [6, 11]], { r: q, a: 0.16, gap: 2 }); var S = [[22, -2.4], [220, -0.6], [220, 0.6], [22, 2.4]]; fill(c, S, '#fdfbf4', 0.95); pc(c, S, q, { close: true, a: 0.55, n: 1, step: 20 }); var Hd = wc.blobPts(10, 0, 14, 5.5, 10, q, 0.1); wash(c, Hd, '#c99a64', 0.8, q, { n: 3 }); cp(c, Hd, q, '#8a5a34', { a: 0.3, gap: 1.6 }); pc(c, Hd, q, { close: true, a: 0.5, n: 1, step: 4 }); });
      // 鉛筆のメモ「ここ フォルテ」のつもり
      wc.put(x, W, 1110, 40, 7, function (c, q) { pen(c, ring(0, 524, 18, 9, 14), { r: q, c: RD, a: 0.5, w: 1.1, j: 0.4, step: 4 }); });
    },
    flora: [
      { p: 4, h: [12, 18], w: 1.1, noFlip: true, draw: function (c, r, h) { var sp = h * 0.26; note(c, -sp * 0.3, -sp * 0.55, sp, r, { c: INK, a: 0.8, len: (h - sp * 0.6) / sp, flag: r() > 0.4 ? 1 : 0 }); } }, // 八分音符の芽
      { p: 3, h: [10, 15], w: 1.3, draw: function (c, r, h) { var k, n = 3 + Math.floor(r() * 3); for (k = 0; k < n; k++) { var x = (k - n / 2) * h * 0.2 + (r() - 0.5) * 2; ik(c, [[x, 0], [x + h * 0.12, -h * (0.4 + r() * 0.5)]], r, { a: 0.6, w: 0.9, step: 40, os: 0.4 }); if (r() < 0.5) fill(c, ring(x + h * 0.2, -h * (0.7 + r() * 0.2), 1, 1, 6), INK, 0.7); } } }, // スタッカートの草
      { p: 2, h: [12, 16], w: 1, noFlip: true, draw: function (c, r, h) { sharp(c, 0, -h * 0.5, h * 0.32, r, INK, 0.78); } },
      { p: 2, h: [13, 18], w: 1, noFlip: true, draw: function (c, r, h) { var sp = h * 0.26; hl(c, ring(-sp * 0.3, -sp * 0.6, sp * 0.9, sp * 0.7, 8), r, '#f5d36a', { a: 0.5, w: 3, gap: 2.4 }); note(c, -sp * 0.3, -sp * 0.55, sp, r, { c: INK, a: 0.8, hollow: true, len: (h - sp * 0.6) / sp }); } },
      { p: 1, h: [14, 20], w: 0.9, noFlip: true, draw: function (c, r, h) { qrest(c, 0, -h * 0.5, h * 0.31, r, INK, 0.78); } },
      { p: 1, h: [10, 14], w: 1.8, draw: function (c, r, h) { pen(c, ring(0, -h * 0.25, h * 0.7, h * 0.5, 12, 3.4, 6.0), { r: r, c: INK, a: 0.6, w: 1, j: 0.1, step: 3, os: 0 }); fill(c, ring(-h * 0.5, -h * 0.1, 1.3, 1.3, 6), INK, 0.8); fill(c, ring(h * 0.5, -h * 0.1, 1.3, 1.3, 6), INK, 0.8); } } // スラーと点
    ],
    props: [
      { p: 2, h: [92, 118], w: 0.62, noFlip: true, draw: function (c, r, h) { var sp = h / 7.6; hl(c, ring(sp * 0.15, -h + 4.6 * sp, sp * 1.1, sp * 1.0, 12), r, '#f5d36a', { a: 0.42, w: 5, gap: 4 }); clef(c, 0, -h + 1.65 * sp, sp, r, INK, 0.86); } }, // ト音記号の木
      { p: 2, h: [56, 70], w: 0.9, draw: function (c, r, h) { metronome(c, r, h / 1.62); } },
      { p: 1, h: [84, 104], w: 0.8, draw: function (c, r, h) { stand(c, r, h); } },
      { p: 1, h: [64, 80], w: 0.42, noFlip: true, draw: function (c, r, h) { c.save(); c.translate(0, -h); recorder(c, r, h * 0.94 - 20); c.restore(); } } // たて笛（ひもで つるした）
    ],
    // 地面（セピアのインク）の中に眠っているもの
    buried: [
      { p: 2, h: [16, 22], w: 1.1, center: true, noFlip: true, draw: function (c, r, h) { flat(c, 0, h * 0.2, h * 0.2, r, '#6a5446', 0.85); } },
      { p: 2, h: [14, 20], w: 1.3, center: true, draw: function (c, r, h) { var sp = h * 0.22; note(c, -sp, sp * 1.4, sp, r, { c: '#6a5446', a: 0.85, flag: 1, len: 3 }); } },
      { p: 1, h: [22, 30], w: 0.7, center: true, draw: function (c, r, h) { var o = { r: r, c: '#7d808a', a: 0.85, w: 1.4, j: 0.1, step: 3, os: 0 }; pen(c, [[-h * 0.12, -h * 0.45], [-h * 0.12, h * 0.02], [0, h * 0.12], [h * 0.12, h * 0.02], [h * 0.12, -h * 0.45]], o); pen(c, [[0, h * 0.12], [0, h * 0.48]], o); } } // 音さ
    ],
    haz: function (x, r, R, th) { var i; scribble(x, r, R, th.hazCol, false); for (i = 0; i < 7; i++) { var a = r() * 6.28, d = R * (0.92 + r() * 0.25); x.fillStyle = wc.rgba(th.hazCol, 0.75); x.beginPath(); x.arc(Math.cos(a) * d, Math.sin(a) * d, R * (0.03 + r() * 0.04), 0, 7); x.fill(); } }
  };

  // ======================================================================
  // 5 お弁当: 父の弁当が、地形になる。うしろは 昼休みの屋上と青い空
  // ======================================================================
  var SKY = '#86bde8', RICE = '#fffdf7', OMU = '#f3cf5a', OMU2 = '#e3a838', TOM = '#e0473b', LET = '#a9d46a', TAKO = '#e45a4c', CED = '#dcb98c', NAP = '#d9485a', SES = '#3a302a';

  function sesame(c, q, x, y, a, col, s) { var P = rot([[x, y - 2.4 * s], [x + 1.2 * s, y - 0.4 * s], [x + 0.8 * s, y + 1.6 * s], [x, y + 2.2 * s], [x - 0.8 * s, y + 1.6 * s], [x - 1.2 * s, y - 0.4 * s]], a, x, y); fill(c, P, col, 0.88); pen(c, P, { r: q, c: SES, a: 0.45, w: 0.6, j: 0.1, step: 2, close: true }); }
  function grain(c, q, x, y, s, a) { var P = rot(ring(x, y, s, s * 0.52, 10), a, x, y); fill(c, P, RICE, 0.95); pen(c, P, { r: q, c: '#b9b2a2', a: 0.55, w: 0.6, j: 0.12, step: 2, close: true }); }
  function cloudPts(cx, cy, w, h, q) { var p = [], i, N = 44, ph = q() * 6; for (i = 0; i < N; i++) { var a = i / N * 6.2832, s = Math.sin(a), k = s < 0 ? 1 + 0.15 * Math.abs(Math.sin(a * 4 + ph)) : 1; p.push([cx + Math.cos(a) * w * k, cy + (s < 0 ? s * h * k : s * h * 0.32)]); } return p; }
  function cloud(c, q, w, h) { // 雲（ぬり残しの白に、下だけ水色のかげ）
    var P = cloudPts(0, 0, w, h, q); fill(c, P, '#f9f6ee', 0.97);
    c.save(); pth(c, P); c.clip(); cp(c, rc(-w * 1.2, -h * 0.1, w * 2.4, h), q, SKY, { a: 0.22, gap: 3, ang: -0.3, w: 1.6 }); c.restore();
    pc(c, P, q, { close: true, a: 0.3, n: 1, step: 6 }); pc(c, ring(-w * 0.3, -h * 0.2, w * 0.3, h * 0.4, 10, 3.6, 5.6), q, { a: 0.18, n: 1 });
  }
  function umeSun(c, q, R) { // 梅干しの お日さま（光は ごま）
    var i; for (i = 0; i < 16; i++) { var a = i / 16 * 6.2832 + q() * 0.1, d = R * (1.5 + (i % 2) * 0.32); sesame(c, q, Math.cos(a) * d, Math.sin(a) * d, a + 1.5708, i % 3 === 0 ? '#efe2c0' : SES, 1.35); }
    var P = wc.blobPts(0, 0, R, R * 0.94, 18, q, 0.12); wash(c, P, '#d9505f', 0.66, q, { n: 6, v: 0.08 }); cp(c, P, q, '#a8303f', { a: 0.3, gap: 2, ang: 0.9 }); cp(c, P, q, '#c23a4a', { a: 0.2, gap: 2.6, ang: -0.6 });
    for (i = 0; i < 9; i++) { var b = q() * 6.28, e = R * (0.2 + q() * 0.55); pen(c, ring(Math.cos(b) * e, Math.sin(b) * e, R * (0.14 + q() * 0.12), R * 0.08, 6, b, b + 2.2), { r: q, c: '#8e2836', a: 0.55, w: 0.9, j: 0.2, step: 3, os: 0 }); }
    fill(c, rot(ring(-R * 0.36, -R * 0.38, R * 0.2, R * 0.1, 8), -0.7, -R * 0.36, -R * 0.38), '#fdf3ec', 0.78);
    pen(c, P, { r: q, c: '#8e2836', a: 0.6, w: 1.1, j: 0.3, step: 4, close: true });
  }
  function rice(c, q, w) { // ご飯の田んぼ（白い ごはん粒と、ふりかけ）。下が 500
    function top(X) { var u = (X + w) / (2 * w); return 500 - (80 * Math.pow(Math.max(0, Math.sin(u * 3.1416)), 0.55) + 9 * Math.sin(u * 9 + 1) * Math.sin(u * 3.1416)); }
    var P = [], i; for (i = 0; i <= 40; i++) { var X = -w + 2 * w * i / 40; P.push([X, top(X)]); } P.push([w, 506], [-w, 506]);
    fill(c, P, RICE, 0.96); hatch(c, P, { r: q, c: '#c9c2b0', a: 0.1, gap: 3.6, ang: 0.4 });
    pc(c, P.slice(0, 41), q, { a: 0.32, n: 1, step: 8 });
    for (i = 0; i < 190; i++) { var gx = -w + q() * 2 * w, ty = top(gx); if (ty > 494) continue; grain(c, q, gx, ty + 3 + q() * (500 - ty), 3 + q() * 1.2, q() * 3); }
    for (i = 0; i < 38; i++) { var sx = -w * 0.8 + q() * 1.6 * w, st = top(sx); sesame(c, q, sx, st + 4 + q() * (498 - st), q() * 6, q() < 0.75 ? SES : '#efe2c0', 0.75); }
    for (i = 0; i < 16; i++) { var nx = -w * 0.7 + q() * 1.4 * w, nt = top(nx), ny = nt + 4 + q() * (496 - nt), N = wc.blobPts(nx, ny, 2.6, 1.8, 5, q, 0.5); fill(c, N, '#4f6e34', 0.7); }
  }
  function baran(c, q, h) { // バラン（緑の しきり）。下が 0
    var P = [[-15, 0], [-15, -h * 0.62], [-11, -h], [-7, -h * 0.64], [-3, -h * 0.96], [1, -h * 0.6], [5, -h * 0.92], [9, -h * 0.58], [13, -h * 0.86], [15, -h * 0.6], [15, 0]], i;
    wash(c, P, '#3faa55', 0.6, q, { n: 4, v: 0.02 }); cp(c, P, q, '#24803c', { a: 0.26, gap: 2, ang: 1.3 }); pen(c, P, { r: q, c: '#1f6a34', a: 0.7, w: 1, j: 0.2, step: 4, close: true });
    for (i = 0; i < 4; i++) pen(c, [[-11 + i * 7.5, -2], [-10 + i * 7.5, -h * 0.55]], { r: q, c: '#1f6a34', a: 0.35, w: 0.7, j: 0.2, os: 0 });
  }
  function omelet(c, q, w, h) { // 卵焼きの切り口（巻いた層の うずまき）。下が 0
    var P = [[-w / 2, 0], [-w / 2 - 1, -h * 0.75], [-w / 2 + 4, -h + 2], [-w / 2 + 11, -h], [w / 2 - 10, -h - 1], [w / 2 - 3, -h + 3], [w / 2 + 1, -h * 0.7], [w / 2, 0]];
    hatch(c, [[w / 2, 0], [w / 2 + 14, 0], [w / 2 + 8, -h * 0.5], [w / 2, -h * 0.6]], { r: q, a: 0.12, gap: 2 });
    wash(c, P, OMU, 0.75, q, { n: 5, v: 0.03 }); cp(c, P, q, OMU2, { a: 0.22, gap: 2.4, ang: -1.1 });
    cp(c, [[-w / 2 + 2, -h + 1], [w / 2 - 2, -h], [w / 2 - 2, -h + 7], [-w / 2 + 2, -h + 8]], q, '#c4862e', { a: 0.32, gap: 1.8, ang: 0.3 }); // こげめ
    var S = [], k, N = 110, cy = -h * 0.5, A = w * 0.5 - 4, B = h * 0.5 - 4;
    for (k = 0; k <= N; k++) { var t = k / N, a = t * 6.2832 * 3.3, f = 1 - t * 0.9, ca = Math.cos(a), sa = Math.sin(a); S.push([A * f * (ca < 0 ? -1 : 1) * Math.pow(Math.abs(ca), 0.45), cy + B * f * (sa < 0 ? -1 : 1) * Math.pow(Math.abs(sa), 0.45)]); }
    pen(c, S, { r: q, c: '#d08a2a', a: 0.5, w: 0.9, j: 0.3, step: 3, os: 0 });
    pen(c, P, { r: q, c: '#b7782a', a: 0.68, w: 1.1, j: 0.3, step: 5, close: true });
  }
  function pick(c, q, h) { // 旗の ようじ。下が 0
    pen(c, [[0, 0], [2, -h]], { r: q, c: '#c9a46e', a: 0.9, w: 1.6, j: 0.1, os: 0 });
    var F = [[2, -h], [26, -h + 7], [2, -h + 15]]; wash(c, F, NAP, 0.6, q, { n: 3, v: 0.02 }); cp(c, F, q, '#a8303f', { a: 0.3, gap: 1.8 }); pen(c, F, { r: q, c: '#8e2836', a: 0.7, w: 0.9, j: 0.15, step: 3, close: true });
    pen(c, star5(10, -h + 7.4, 3.2, -1.4), { r: q, c: '#ffffff', a: 0.85, w: 0.9, j: 0.1, step: 2, os: 0 });
  }
  function broccoli(c, q, h) { // ブロッコリーの木。下が 0
    var st = [[-h * 0.08, 0], [-h * 0.05, -h * 0.5], [-h * 0.17, -h * 0.66], [h * 0.17, -h * 0.66], [h * 0.05, -h * 0.5], [h * 0.08, 0]], i;
    wash(c, st, '#c3d98a', 0.78, q, { n: 4 }); cp(c, st, q, '#9dbb5c', { a: 0.3, gap: 2, ang: 1.2 }); pen(c, st, { r: q, c: '#6f8f3a', a: 0.6, w: 0.9, j: 0.3, step: 5, close: true });
    var cy = -h * 0.75, R = h * 0.34, O = [];
    for (i = 0; i < 16; i++) { var a = q() * 6.28, d = Math.sqrt(q()) * R * 0.75, br = R * (0.26 + q() * 0.14); wash(c, wc.blobPts(Math.cos(a) * d, cy + Math.sin(a) * d * 0.7, br, br * 0.9, 9, q, 0.25), '#5f8c34', 0.44, q, { n: 3, v: 0.1 }); }
    for (i = 0; i < 30; i++) { var b = i / 30 * 6.2832, k = 1 + 0.1 * Math.abs(Math.sin(b * 5)); O.push([Math.cos(b) * R * k, cy + Math.sin(b) * R * 0.8 * k]); }
    cp(c, O, q, '#3f6a22', { a: 0.22, gap: 2.2, ang: 0.7 }); pen(c, O, { r: q, c: '#3f6a22', a: 0.58, w: 1, j: 0.4, step: 4, close: true });
    wc.dots(c, 0, cy, R * 0.8, R * 0.6, 28, 0.8, 1.6, ['#3f6a22', '#9cc46a'], 0.6, q);
  }
  function tomato(c, q, R) { // ミニトマトの岩。下が 0
    var cy = -R * 0.95, P = wc.blobPts(0, cy, R, R * 0.92, 16, q, 0.06), i;
    hatch(c, [[-R * 0.8, 1], [R * 1.6, 1], [R * 1.2, 5], [-R * 0.6, 4]], { r: q, a: 0.15, gap: 2 });
    wash(c, P, TOM, 0.78, q, { n: 5, v: 0.05 }); cp(c, P, q, '#b02e26', { a: 0.24, gap: 2.2, ang: -0.8 });
    c.save(); pth(c, P); c.clip(); cp(c, ring(R * 0.5, cy + R * 0.5, R * 0.9, R * 0.8, 12), q, '#8e2620', { a: 0.26, gap: 1.8, ang: 0.9 }); c.restore();
    fill(c, rot(ring(-R * 0.38, cy - R * 0.34, R * 0.22, R * 0.12, 8), -0.6, -R * 0.38, cy - R * 0.34), '#fff6ee', 0.85);
    pen(c, P, { r: q, c: '#9a2a22', a: 0.62, w: 1, j: 0.25, step: 4, close: true });
    var top = cy - R * 0.84; for (i = 0; i < 5; i++) { var a = i / 5 * 6.2832 + 0.3; pen(c, [[0, top], [Math.cos(a) * R * 0.42, top + Math.sin(a) * R * 0.15 + R * 0.06]], { r: q, c: '#4f7f2e', a: 0.85, w: Math.max(1.2, R * 0.08), j: 0.2, step: 3, os: 0 }); }
    pen(c, [[0, top], [1.5, top - R * 0.28]], { r: q, c: '#4f7f2e', a: 0.85, w: Math.max(1.2, R * 0.08), j: 0.1, os: 0 });
  }
  function takoHouse(c, q, h) { // タコさんウインナーの家（戸と窓と、ようじの えんとつ）。下が 0
    var w = h * 0.62, top = -h, legY = -h * 0.3, i;
    hatch(c, [[-w * 0.5, 0], [w * 0.9, 0], [w * 1.3, 5], [-w * 0.3, 5]], { r: q, a: 0.14, gap: 2 });
    for (i = 0; i < 6; i++) { var lx = -w / 2 + w * (i + 0.5) / 6, s = lx < 0 ? -1 : 1, Lg = [[lx, legY + 2], [lx + s * w * 0.06, -h * 0.13], [lx + s * w * 0.2, -1], [lx + s * w * 0.32, -h * 0.07]]; wc.brush(c, Lg, { w0: w * 0.17, w1: w * 0.07, c: TAKO, a: 0.8, r: q, rough: 0.12 }); pen(c, Lg, { r: q, c: '#a8302a', a: 0.4, w: 0.7, j: 0.2, step: 3, os: 0 }); }
    var B = [[-w / 2, legY]].concat(ring(0, top + w * 0.5, w / 2, w * 0.5, 14, 3.1416, 6.2832), [[w / 2, legY]]);
    wash(c, B, TAKO, 0.74, q, { n: 4, v: 0.03 }); cp(c, B, q, '#b8382e', { a: 0.24, gap: 2.2, ang: -1 }); cp(c, [[w * 0.15, legY], [w * 0.15, top + w * 0.3], [w / 2, top + w * 0.5], [w / 2, legY]], q, '#9a2a24', { a: 0.2, gap: 2, ang: 1.1 });
    pen(c, [[-w / 2 + 1, legY + 1], [w / 2 - 1, legY + 1]], { r: q, c: '#f6e0c8', a: 0.85, w: 2.2, j: 0.2, os: 0 }); // 切り口
    var D = [[-w * 0.15, legY - 1], [-w * 0.15, legY - h * 0.2]].concat(ring(0, legY - h * 0.2, w * 0.15, w * 0.15, 8, 3.1416, 6.2832), [[w * 0.15, legY - 1]]); fill(c, D, '#fbeedd', 0.92); pen(c, D, { r: q, c: '#8a4a2a', a: 0.6, w: 0.8, j: 0.15, step: 3, close: true }); fill(c, ring(w * 0.08, legY - h * 0.1, 1.2, 1.2, 6), '#8a4a2a', 0.8);
    var Wn = ring(-w * 0.02, top + w * 0.42, w * 0.13, w * 0.13, 12); fill(c, Wn, '#fff3c4', 0.95); pen(c, Wn, { r: q, c: '#8a4a2a', a: 0.6, w: 0.8, j: 0.15, step: 3 }); pen(c, [[-w * 0.15, top + w * 0.42], [w * 0.11, top + w * 0.42]], { r: q, c: '#8a4a2a', a: 0.5, w: 0.7, j: 0.1, os: 0 });
    pen(c, [[w * 0.2, top + w * 0.2], [w * 0.28, top - h * 0.16]], { r: q, c: '#c9a46e', a: 0.9, w: 1.5, j: 0.1, os: 0 });
    pen(c, B, { r: q, c: '#a8302a', a: 0.62, w: 1.1, j: 0.25, step: 4 });
  }
  function onigiri(c, q, h) { // おにぎり（のりつき）。下が 0
    var w = h * 0.55, P = cr([[-w, -2], [-w * 0.8, -h * 0.5], [-w * 0.15, -h * 0.98], [w * 0.15, -h * 0.98], [w * 0.8, -h * 0.5], [w, -2], [0, 0], [-w, -2]], 3);
    fill(c, P, RICE, 0.96); pen(c, P, { r: q, c: '#9a9488', a: 0.5, w: 0.9, j: 0.25, step: 4 });
    var i; for (i = 0; i < 14; i++) grain(c, q, (q() - 0.5) * w * 1.2, -h * (0.35 + q() * 0.4), 2.4, q() * 3);
    var N = [[-w * 0.42, 0], [-w * 0.4, -h * 0.34], [w * 0.4, -h * 0.34], [w * 0.42, 0]]; wash(c, N, '#2f3a2c', 0.82, q, { n: 3, v: 0.02 }); cp(c, N, q, '#1a2418', { a: 0.3, gap: 1.6 }); pen(c, N, { r: q, c: '#1a2418', a: 0.6, w: 0.8, j: 0.2, step: 4, close: true });
  }
  function soyFish(c, q) { // 魚の しょうゆさし。下が 0
    var B = [[-22, -6], [-12, -12], [6, -12], [16, -7], [25, -14], [25, 1], [16, -4], [6, 0], [-12, 0]];
    hatch(c, mv(B, 3, 4), { r: q, a: 0.12, gap: 2 }); fill(c, B, '#f4f1ea', 0.6); cp(c, [[-14, -7], [6, -8], [13, -5], [6, -1], [-12, -1]], q, '#7a4a2a', { a: 0.5, gap: 1.3 });
    pen(c, B, { r: q, c: '#7a8a9a', a: 0.65, w: 0.9, j: 0.15, step: 3, close: true }); fill(c, ring(-14, -7, 1.4, 1.4, 6), SES, 0.8);
    var Cp = rc(-31, -9, 9, 6); fill(c, Cp, NAP, 0.85); pen(c, Cp, { r: q, c: '#8e2836', a: 0.6, w: 0.8, j: 0.1, step: 3, close: true });
  }
  function gingham(c, P, q, y0, y1) { // 赤いギンガムチェック（色鉛筆のたてと よこの しま）。しまの幅は 1280 を割り切る
    var sw = 1280 / 92, i, x0 = 1e9, x1 = -1e9; P.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); }); c.save(); pth(c, P); c.clip();
    for (i = Math.floor(x0 / sw); i * sw < x1; i++) cp(c, rc(i * sw, y0 - 2, sw * 0.5, y1 - y0 + 4), q, NAP, { a: 0.3, gap: 1.8, ang: 1.1 });
    for (i = 0; y0 + i * sw < y1; i++) cp(c, rc(x0 - 2, y0 + i * sw, x1 - x0 + 4, sw * 0.5), q, NAP, { a: 0.3, gap: 1.8, ang: -0.4 });
    c.restore();
  }

  TH.bento = {
    pal: { paper: '#f9f6ee', top: '#cfe4f4', mid: '#e8f1f6', bot: '#f6f1e4', cloud: '#ffffff', sun: '#ffe3c8', g1: '#efcd6c', g2: '#f3dc98', g3: '#f6e9c6', fog: '#f7f1e2', grid: '#a9c7e6', pencil: '#5a5c66', ink: '#23358a' },
    sun: [0, 0, 0], cloud: 0, fog: [0.06, 0.15, 0.08, 0.12], ground: 0, light: '#ffc45a', weather: 'seed', dark: 0, hazCol: '#3d2a20', printCol: 'rgba(96,70,40,1)', dense: 0.6,
    // 昼の光。最後の段（ご飯の線）に近づくと、少し あたたかい
    mood: function (sim) { return [[1.05, 1.0, 0.9], sim.stage.boss ? 0 : 0.12 + 0.2 * K.smooth((sim.stageT() - 28) / 8)]; },
    far: function (x, W, H, r) {
      var i, RIM = 344;
      x.fillStyle = '#f9f6ee'; x.fillRect(-4, -4, W + 8, H + 8);
      // 青い空（色鉛筆。上ほど こい）
      hatch(x, band(W, -4, 170, 10, 1), { r: r, c: '#6aa9e0', a: 0.3, gap: 3.2, w: 2.2, ang: -0.35, mul: true });
      hatch(x, band(W, 60, 200, 12, 4), { r: r, c: '#78b2e4', a: 0.16, gap: 4, w: 2, ang: 0.9, mul: true });
      hatch(x, band(W, 100, 262, 12, 2), { r: r, c: '#9fcaee', a: 0.18, gap: 4.2, w: 2, ang: -0.32, mul: true });
      // 雲と、梅干しの お日さま
      [[120, 66, 62, 26], [520, 118, 86, 30], [880, 56, 54, 22], [1130, 136, 74, 26]].forEach(function (d, k) { wc.put(x, W, d[0], d[2] + 10, 40 + k, function (c, q) { c.translate(0, d[1]); cloud(c, q, d[2], d[3]); }); });
      wc.put(x, W, 300, 70, 50, function (c, q) { c.translate(0, 76); umeSun(c, q, 30); });
      // フェンスのむこうの山と町
      var Rg = wc.ridge(W, 20, 250, [[2, 10], [5, 6], [9, 3]], 17), Mt = [[-24, wc.yAt(Rg, W - 24)]].concat(Rg.map(function (p) { return [p[0], p[1]]; }), [[W + 24, wc.yAt(Rg, 24)], [W + 24, 300], [-24, 300]]);
      wash(x, Mt, '#a9c2b4', 0.4, r, { n: 4, v: 0.02 }); pc(x, Rg, r, { a: 0.22, n: 1, step: 40 });
      for (i = 0; i < 28; i++) (function (i) { wc.put(x, W, i * 46 + 10, 30, 700 + i, function (c, q) {
        var w = 14 + q() * 20, h = 10 + q() * 18, B = 296, roof = ['#c86a5a', '#6a86b0', '#8a8a8a', '#5d7f6a', '#d08a4a'][Math.floor(q() * 5)], wall = ['#ece4d4', '#dcd6cc', '#f1e8d6'][Math.floor(q() * 3)];
        if (q() < 0.25) { h = 30 + q() * 22; wash(c, rc(-w / 2, B - h, w, h), wall, 0.75, q, { n: 3, v: 0.02 }); var k; for (k = 0; k < Math.floor(h / 7); k++) pc(c, [[-w / 2 + 3, B - h + 4 + k * 7], [w / 2 - 3, B - h + 4 + k * 7]], q, { a: 0.18, n: 1, os: 0 }); pc(c, rc(-w / 2, B - h, w, h), q, { close: true, a: 0.3, n: 1 }); }
        else { wash(c, rc(-w / 2, B - h, w, h), wall, 0.75, q, { n: 3, v: 0.02 }); wash(c, [[-w / 2 - 2, B - h], [0, B - h - h * 0.5], [w / 2 + 2, B - h]], roof, 0.6, q, { n: 3, v: 0.02 }); pc(c, [[-w / 2, B], [-w / 2, B - h], [0, B - h - h * 0.5], [w / 2, B - h], [w / 2, B]], q, { a: 0.28, n: 1 }); }
        if (q() < 0.5) { var T = wc.blobPts(w * 0.6, B - 8, 9, 8, 8, q, 0.3); cp(c, T, q, '#7da55a', { a: 0.34, gap: 2 }); }
      }); })(i);
      // 屋上のフェンス（金網）
      var FT = 176, FB = 298;
      hatch(x, rc(-4, FT, W + 8, FB - FT), { r: r, c: '#5f7a70', a: 0.14, gap: 8, ang: 0.85 }); hatch(x, rc(-4, FT, W + 8, FB - FT), { r: r, c: '#5f7a70', a: 0.14, gap: 8, ang: -0.85 });
      pc(x, [[-4, FT], [W + 4, FT]], r, { a: 0.55, w: 1.7, step: 60, c: '#4f6a60' }); pc(x, [[-4, FT + 5], [W + 4, FT + 5]], r, { a: 0.3, n: 1, step: 60, c: '#4f6a60' }); pc(x, [[-4, FB], [W + 4, FB]], r, { a: 0.45, step: 60, c: '#4f6a60' });
      for (i = 0; i < 10; i++) { var px = i * 128 + 20; pc(x, [[px, FT - 5], [px, FB + 4]], r, { a: 0.6, w: 1.7, c: '#4f6a60' }); pen(x, [[px + 2.4, FT], [px + 2.4, FB]], { r: r, c: '#ffffff', a: 0.5, w: 0.8, j: 0.2, os: 0 }); }
      // 屋上のゆか
      cp(x, rc(-4, 298, W + 8, 60), r, '#bdb6aa', { a: 0.14, gap: 3.6, ang: -0.15 }); pc(x, [[-4, 302], [W + 4, 302]], r, { a: 0.3, n: 1, step: 60 });
      // 塔屋（階段の出口）と、給水塔
      wc.put(x, W, 112, 90, 60, function (c, q) {
        var P = rc(-70, 146, 140, 156); wash(c, P, '#e6e1d6', 0.75, q, { n: 4, v: 0.02 }); cp(c, rc(32, 146, 38, 156), q, '#a9a196', { a: 0.22, gap: 2.4 }); pc(c, P, q, { close: true, a: 0.5 });
        pc(c, rc(-76, 138, 152, 9), q, { close: true, a: 0.5 }); cp(c, rc(-76, 138, 152, 9), q, '#8a8478', { a: 0.2, gap: 1.8 });
        var D = rc(-26, 220, 46, 82); wash(c, D, '#7fa08e', 0.55, q, { n: 3, v: 0.02 }); pc(c, D, q, { close: true, a: 0.5 }); fill(c, ring(12, 262, 2.4, 2.4, 6), '#5a5c66', 0.8);
        var Wd = rc(-56, 172, 22, 18); cp(c, Wd, q, SKY, { a: 0.32, gap: 2 }); pc(c, Wd, q, { close: true, a: 0.45, n: 1 });
        kana(c, -10, 210, 28, q, { s: 5, a: 0.35 });
      });
      wc.put(x, W, 1104, 80, 61, function (c, q) {
        var T0 = 98, i2; var Tk = [[-50, T0 + 8]].concat(ring(0, T0 + 8, 50, 12, 12, 3.1416, 6.2832), [[50, T0 + 72], [-50, T0 + 72]]);
        wash(c, Tk, '#eef2f4', 0.85, q, { n: 4, v: 0.02 }); cp(c, rc(18, T0 + 4, 32, 68), q, '#9fb0bf', { a: 0.28, gap: 2.2 }); pc(c, Tk, q, { close: true, a: 0.55 }); pc(c, ring(0, T0 + 8, 50, 12, 16, 0, 3.1416), q, { a: 0.3, n: 1 });
        for (i2 = 0; i2 < 3; i2++) pc(c, [[-50, T0 + 26 + i2 * 18], [50, T0 + 26 + i2 * 18]], q, { a: 0.22, n: 1 });
        [-42, -14, 14, 42].forEach(function (lx) { pc(c, [[lx, T0 + 72], [lx * 1.15, 300]], q, { a: 0.5, w: 1.2 }); });
        [[T0 + 72, 196], [196, 300]].forEach(function (s) { pc(c, [[-42, s[0]], [42 * 1.15, s[1]]], q, { a: 0.3, n: 1 }); pc(c, [[42, s[0]], [-42 * 1.15, s[1]]], q, { a: 0.3, n: 1 }); });
        for (i2 = 0; i2 < 9; i2++) pc(c, [[56, T0 + 70 + i2 * 25], [66, T0 + 70 + i2 * 25]], q, { a: 0.35, n: 1, os: 0 }); pc(c, [[56, T0 + 60], [56, 300]], q, { a: 0.4, n: 1 }); pc(c, [[66, T0 + 60], [66, 300]], q, { a: 0.4, n: 1 });
      });
      // フェンスのそばで食べている子（うしろ姿）
      [[690, 0], [726, 1]].forEach(function (d, k) { wc.put(x, W, d[0], 30, 80 + k, function (c, q) { var by = 330; pc(c, ring(0, by - 30, 6, 6.5, 12), q, { a: 0.5, n: 1 }); hatch(c, ring(0, by - 32, 6.5, 5, 10, 3.2, 6.2), { r: q, a: 0.4, gap: 1.4 }); var Bd = [[-9, by], [-8, by - 18], [-4, by - 23], [4, by - 23], [8, by - 18], [9, by]]; wash(c, Bd, d[1] ? '#3a4a78' : '#f2ede2', d[1] ? 0.55 : 0.8, q, { n: 3 }); pc(c, Bd, q, { a: 0.45, n: 1 }); if (d[1]) { pc(c, [[-4, by - 23], [-3, by - 17], [3, by - 17], [4, by - 23]], q, { a: 0.4, n: 1 }); fill(c, [[-4, by - 23], [-3, by - 17], [3, by - 17], [4, by - 23]], '#f6f2ea', 0.8); } else { cp(c, rc(-9, by - 7, 18, 7), q, '#3a4a78', { a: 0.4, gap: 1.4 }); } pen(c, ring(0, by - 32, 6.5, 4, 10, 3.3, 6.1), { r: q, c: '#3a302a', a: 0.6, w: 2, j: 0.2, step: 2, os: 0 }); cp(c, rc(6, by - 10, 10, 6), q, d[1] ? '#d9485a' : '#3d5d9e', { a: 0.55, gap: 1.4 }); }); });
      // お弁当箱の、むこうがわの ふち（まげわっぱ）と、内がわの木目
      wash(x, bandP(RIM, H + 4, W), '#ead3ac', 0.55, r, { n: 3, v: 0.03 });
      for (i = 0; i < 56; i++) { var gx = i * (W / 56) + r() * 10; pen(x, [[gx, RIM + 10], [gx + 2, RIM + 80], [gx - 1, 450], [gx + 1, 540]], { r: r, c: '#b98a5a', a: 0.16, w: 0.8, j: 0.6, step: 20, os: 0 }); }
      fill(x, rc(-4, RIM - 6, W + 8, 13), '#d7ad78', 0.72); pc(x, [[-4, RIM - 6], [W + 4, RIM - 6]], r, { a: 0.5, step: 60 }); pc(x, [[-4, RIM + 7], [W + 4, RIM + 7]], r, { a: 0.35, n: 1, step: 60 }); hatch(x, rc(-4, RIM + 7, W + 8, 14), { r: r, c: '#a87e52', a: 0.14, gap: 2.2, ang: -0.3 });
      [300, 940].forEach(function (sx) { var k; for (k = 0; k < 9; k++) pen(x, [[sx - 6, RIM - 4 + k * 3], [sx + 6, RIM - 2 + k * 3]], { r: r, c: '#6a4630', a: 0.6, w: 1.4, j: 0.15, os: 0 }); });
      // おはし（橋のように ふちに かけてある）と はし置き
      wc.put(x, W, 832, 290, 62, function (c, q) {
        c.translate(0, RIM - 6);
        // はし置き（水色の豆の形）。おはしの先は ふちに、もとは はし置きに のっている
        var Hk = blobS(238, -6, 22, 10, 9, q, 0.15); hatch(c, mv(Hk, 3, 6), { r: q, a: 0.14, gap: 2 }); wash(c, Hk, '#9fc4e0', 0.8, q, { n: 3 }); cp(c, Hk, q, '#5a8ab4', { a: 0.25, gap: 1.8 }); pen(c, Hk, { r: q, c: '#4a6a8a', a: 0.65, w: 1, j: 0.2, step: 3, close: true });
        c.rotate(-0.042);
        hatch(c, [[-262, 4], [250, -4], [250, 6], [-262, 9]], { r: q, c: '#6a3a2a', a: 0.12, gap: 2, ang: 0.3 }); // おはしの かげ
        [0, 1].forEach(function (k) { var y = -10 - k * 9, Ti = [[-264, y + 0.6], [-70, y - 2.4], [-70, y + 3.2], [-264, y + 2.6]], Hd = [[-70, y - 2.4], [262, y - 4.6], [262, y + 4.4], [-70, y + 3.2]];
          wash(c, Ti, '#e2c497', 0.9, q, { n: 3, v: 0.01 }); wash(c, Hd, '#b84a44', 0.92, q, { n: 3, v: 0.01 }); cp(c, Hd, q, '#7a2a26', { a: 0.3, gap: 1.6, ang: 0.2 });
          pen(c, Ti.concat(Hd.slice(1, 3)), { r: q, c: '#5a2a1e', a: 0.7, w: 0.9, j: 0.15, step: 20, close: true }); pen(c, [[-60, y - 1.4], [250, y - 3.4]], { r: q, c: '#ffffff', a: 0.5, w: 0.8, j: 0.2, step: 30, os: 0 });
          var k2; for (k2 = 0; k2 < 3; k2++) pen(c, [[200 + k2 * 6, y - 4], [200 + k2 * 6, y + 4]], { r: q, c: GO, a: 0.8, w: 1, j: 0.1, os: 0 }); }); // 金の線
      });
    },
    mid: function (x, W, H, r) {
      // ご飯の田んぼ
      wc.put(x, W, 200, 262, 10, function (c, q) { rice(c, q, 232); });
      // バラン
      wc.put(x, W, 452, 30, 11, function (c, q) { c.translate(0, 502); baran(c, q, 66); });
      wc.put(x, W, 1004, 30, 12, function (c, q) { c.translate(0, 502); baran(c, q, 58); });
      // 卵焼きの段々（たまごやきの かいだん）
      [[504, 58], [578, 84], [652, 110], [726, 136]].forEach(function (d, i) { wc.put(x, W, d[0], 44, 20 + i, function (c, q) { c.translate(0, 503); omelet(c, q, 72, d[1]); }); });
      wc.put(x, W, 744, 30, 25, function (c, q) { c.translate(0, 368); pick(c, q, 58); });
      // ブロッコリーの木と、ミニトマトの岩
      [[802, 76], [850, 60], [1238, 70]].forEach(function (d, i) { wc.put(x, W, d[0], 40, 30 + i, function (c, q) { c.translate(0, 500); broccoli(c, q, d[1]); }); });
      [[906, 22], [954, 17], [1200, 19]].forEach(function (d, i) { wc.put(x, W, d[0], 30, 34 + i, function (c, q) { c.translate(0, 500); tomato(c, q, d[1]); }); });
      // タコさんウインナーの家
      [[1062, 52, 0.04], [1112, 44, -0.05], [1160, 48, 0.03]].forEach(function (d, i) { wc.put(x, W, d[0], 30, 40 + i, function (c, q) { c.translate(0, 500); c.rotate(d[2]); takoHouse(c, q, d[1]); }); });
      // レタスの海（いちばん手前で、ふちが波うつ）
      var P = xsW(W, 4).map(function (X) { return [X, 490 + 3.5 * Math.sin(X / W * 6.2832 * 46) + 3 * Math.sin(X / W * 6.2832 * 17 + 1) + 2.5 * Math.sin(X / W * 6.2832 * 5 + 2)]; }), i;
      var A = P.concat(xsW(W, 32).reverse().map(function (X) { return [X, 524]; })); wash(x, A, LET, 0.62, r, { n: 4, v: 0.02 }); cp(x, A, r, '#7fb04a', { a: 0.22, gap: 3, ang: -0.5 });
      pen(x, P, { r: r, c: '#5f9a3a', a: 0.66, w: 1.1, j: 0.5, step: 5, os: 0 }); pen(x, mv(P, 0, 5), { r: r, c: '#5f9a3a', a: 0.28, w: 0.8, j: 0.6, step: 6, os: 0 });
      for (i = 0; i < 40; i++) { var vx = i * 32 + r() * 10; pen(x, [[vx, 524], [vx + 6, 510], [vx + 14, 498]], { r: r, c: '#6aa040', a: 0.36, w: 0.8, j: 0.4, step: 4 }); }
    },
    near: function (x, W, H, r) {
      // ふきん（赤いギンガムチェック）
      var NT = 520, Nap = rc(-4, NT, W + 8, 30); fill(x, Nap, '#fbf6f0', 0.95); gingham(x, Nap, r, NT, 550); pc(x, [[-4, NT], [W + 4, NT]], r, { a: 0.3, n: 1, step: 60 });
      // お弁当箱の手前の ふち（まげわっぱ。木目と、桜の皮の とじめ）
      var Rm = bandP(497, 522, W), i, k; wash(x, Rm, CED, 0.8, r, { n: 4, v: 0.02 });
      for (i = 0; i < 5; i++) { var gy = 501 + i * 4.2, G = []; for (k = 0; k <= 64; k++) G.push([-4 + k * (W + 8) / 64, gy + 1.2 * Math.sin(k / 64 * 6.2832 * (3 + i) + i)]); pen(x, G, { r: r, c: '#a87a4a', a: 0.28, w: 0.8, j: 0.4, step: 30, os: 0 }); }
      pc(x, [[-4, 497], [W + 4, 497]], r, { a: 0.55, step: 60 }); pen(x, [[-4, 499], [W + 4, 499]], { r: r, c: '#ffffff', a: 0.45, w: 1, j: 0.2, step: 60, os: 0 }); pc(x, [[-4, 522], [W + 4, 522]], r, { a: 0.4, n: 1, step: 60 });
      [380, 1020].forEach(function (sx) { var S = rc(sx - 10, 497, 20, 25); wash(x, S, '#7a4a30', 0.7, r, { n: 3, v: 0.01 }); for (k = 0; k < 7; k++) pen(x, [[sx - 9, 499 + k * 3.4], [sx + 9, 501 + k * 3.4]], { r: r, c: '#4a2a1a', a: 0.6, w: 0.9, j: 0.15, os: 0 }); });
      // ふきんの結び目（上に つきでる）
      wc.put(x, W, 1150, 70, 3, function (c, q) {
        [-1, 1].forEach(function (s) { var P = crC([[s * 2, 512], [s * 6, 500], [s * 22, 488], [s * 38, 474], [s * 50, 478], [s * 46, 492], [s * 24, 506], [s * 12, 518]], 3); hatch(c, mv(P, 4, 3), { r: q, a: 0.1, gap: 2 }); fill(c, P, '#fbf6f0', 0.97); gingham(c, P, q, 455, 530); pc(c, P, q, { close: true, a: 0.5, n: 1, step: 6 }); pc(c, [[s * 14, 504], [s * 34, 474]], q, { a: 0.26, n: 1 }); });
        var Kn = blobS(0, 512, 13, 10, 8, q, 0.2); fill(c, Kn, '#fbf6f0', 0.97); gingham(c, Kn, q, 498, 526); pc(c, Kn, q, { close: true, a: 0.55, n: 1, step: 4 }); pc(c, [[-6, 506], [5, 518]], q, { a: 0.3, n: 1 });
      });
      // しょうゆさし と、こぼれた ごま
      wc.put(x, W, 620, 40, 4, function (c, q) { c.translate(0, 497); c.rotate(-0.06); soyFish(c, q); });
      wc.put(x, W, 240, 60, 5, function (c, q) { for (var k = 0; k < 7; k++) sesame(c, q, (q() - 0.5) * 90, 494 + q() * 3, q() * 6, q() < 0.7 ? SES : '#efe2c0', 0.8); });
    },
    flora: [
      { p: 4, h: [8, 12], w: 1.6, draw: function (c, r, h) { var k; for (k = 0; k < 3; k++) sesame(c, r, (r() - 0.5) * h, -h * (0.15 + r() * 0.3), r() * 6, r() > 0.3 ? SES : '#efe2c0', h * 0.11); } }, // ごま
      { p: 3, h: [8, 12], w: 1.5, draw: function (c, r, h) { var k; for (k = 0; k < 3; k++) grain(c, r, (r() - 0.5) * h, -h * (0.2 + r() * 0.3), h * 0.26, r() * 3); } }, // ごはん粒
      { p: 2, h: [8, 11], w: 1.2, draw: function (c, r, h) { var P = wc.blobPts(0, -h * 0.4, h * 0.38, h * 0.36, 9, r, 0.08); wash(c, P, '#8cc04a', 0.85, r, { n: 3 }); pen(c, P, { r: r, c: '#4f7f2e', a: 0.6, w: 0.8, j: 0.15, step: 3, close: true }); fill(c, ring(-h * 0.12, -h * 0.54, h * 0.08, h * 0.06, 6), '#f4fbe8', 0.8); } }, // グリーンピース
      { p: 2, h: [12, 18], w: 1, draw: function (c, r, h) { pen(c, [[0, 0], [h * 0.05, -h * 0.6]], { r: r, c: '#4f7f2e', a: 0.8, w: 1, j: 0.15, os: 0 }); var k; for (k = 0; k < 5; k++) { var a = k / 5 * 6.28, P = wc.blobPts(Math.cos(a) * h * 0.18, -h * 0.72 + Math.sin(a) * h * 0.14, h * 0.15, h * 0.13, 7, r, 0.4); cp(c, P, r, '#3f8a2e', { a: 0.5, gap: 1.4 }); pen(c, P, { r: r, c: '#2f6a22', a: 0.5, w: 0.7, j: 0.2, step: 2, close: true }); } } }, // パセリ
      { p: 1, h: [8, 11], w: 1.2, draw: function (c, r, h) { var P = [[-h * 0.3, 0], [-h * 0.36, -h * 0.5], [0, -h * 0.72], [h * 0.36, -h * 0.5], [h * 0.3, 0]]; wash(c, P, '#f6d04a', 0.9, r, { n: 3 }); pen(c, P, { r: r, c: '#b8862a', a: 0.6, w: 0.8, j: 0.15, step: 3, close: true }); } }, // コーン
      { p: 1, h: [12, 16], w: 1.2, draw: function (c, r, h) { baran(c, r, h); } }
    ],
    props: [
      { p: 3, h: [54, 78], w: 1, draw: function (c, r, h) { broccoli(c, r, h); } },
      { p: 2, h: [30, 40], w: 1.25, draw: function (c, r, h) { tomato(c, r, h * 0.5); } },
      { p: 1, h: [56, 70], w: 0.75, draw: function (c, r, h) { pick(c, r, h); } },
      { p: 1, h: [36, 46], w: 1.2, draw: function (c, r, h) { onigiri(c, r, h); } }
    ],
    // 地面（卵焼きの層）の中に眠っているもの
    buried: [
      { p: 2, h: [10, 14], w: 1.6, center: true, draw: function (c, r, h) { sesame(c, r, -h * 0.25, 0, 0.6, SES, h * 0.13); sesame(c, r, h * 0.3, h * 0.1, -0.8, '#efe2c0', h * 0.13); } },
      { p: 1, h: [12, 16], w: 1.3, center: true, draw: function (c, r, h) { var P = wc.blobPts(0, 0, h * 0.36, h * 0.34, 9, r, 0.08); wash(c, P, '#8cc04a', 0.85, r, { n: 3 }); pen(c, P, { r: r, c: '#4f7f2e', a: 0.6, w: 0.8, j: 0.15, step: 3, close: true }); } },
      { p: 1, h: [16, 22], w: 2, center: true, draw: function (c, r, h) { c.save(); c.scale(h / 26, h / 26); c.translate(0, 6); soyFish(c, r); c.restore(); } },
      { p: 2, h: [10, 14], w: 1.4, center: true, draw: function (c, r, h) { grain(c, r, -h * 0.2, 0, h * 0.3, 0.4); grain(c, r, h * 0.25, h * 0.1, h * 0.28, 2.2); } }
    ],
    // こげた かたまり（あつい湯気つき）
    haz: function (x, r, R, th) { scribble(x, r, R, th.hazCol, false); var i; for (i = 0; i < 3; i++) { var sx = (i - 1) * R * 0.34; x.strokeStyle = wc.rgba('#9a9a9a', 0.6); x.lineWidth = R * 0.05; x.beginPath(); x.moveTo(sx, -R * 0.75); x.bezierCurveTo(sx + R * 0.2, -R * 0.95, sx - R * 0.2, -R * 1.05, sx + R * 0.05, -R * 1.25); x.stroke(); } }
  };

  // ======================================================================
  // 6 下書き: 重なったトレーシングペーパー。下の紙の鉛筆の線が すけて見える。五時間目の、夕方の光
  // ======================================================================
  var TP = '#e9edf1', TG = '#5d6270', WARM = '#f2cf73';

  // ぼやけた教室（いちばん下の紙。あとで ぼかして重ねる）
  function blurClass(b, W, H) {
    var i, k; b.lineCap = 'round';
    for (i = 0; i < 3; i++) { var wx = 50 + i * 130; b.fillStyle = 'rgba(246,212,140,0.5)'; b.fillRect(wx, 54, 104, 236); b.fillStyle = 'rgba(160,190,214,0.35)'; b.fillRect(wx + 4, 58, 96, 70); b.strokeStyle = 'rgba(100,106,122,0.42)'; b.lineWidth = 4; b.strokeRect(wx, 54, 104, 236); b.beginPath(); b.moveTo(wx + 52, 54); b.lineTo(wx + 52, 290); b.moveTo(wx, 140); b.lineTo(wx + 104, 140); b.stroke(); }
    b.fillStyle = 'rgba(226,220,200,0.6)'; b.fillRect(26, 40, 20, 260); b.fillRect(434, 40, 20, 260);
    b.fillStyle = 'rgba(80,100,90,0.48)'; b.fillRect(580, 96, 400, 158); b.strokeStyle = 'rgba(250,250,245,0.6)'; b.lineWidth = 3; b.beginPath(); b.moveTo(610, 140); b.lineTo(800, 140); b.moveTo(610, 180); b.lineTo(900, 180); b.moveTo(610, 220); b.lineTo(740, 220); b.stroke(); b.strokeStyle = 'rgba(150,120,90,0.4)'; b.lineWidth = 5; b.strokeRect(580, 96, 400, 158);
    b.strokeStyle = 'rgba(90,96,110,0.4)'; b.lineWidth = 3; b.beginPath(); b.arc(780, 60, 16, 0, 7); b.stroke();
    b.fillStyle = 'rgba(150,140,124,0.35)'; b.fillRect(1100, 110, 92, 190); b.fillStyle = 'rgba(190,200,215,0.5)'; b.fillRect(1116, 130, 60, 54);
    b.fillStyle = 'rgba(170,176,188,0.4)'; b.fillRect(0, 300, W, 6);
    // 机の列（遠いほど 小さく）
    for (k = 0; k < 3; k++) for (i = 0; i < 7 - k; i++) { var dw = 96 + k * 26, dx = 60 + i * (W / (7 - k)) + k * 40, dy = 340 + k * 62; b.fillStyle = 'rgba(150,132,112,0.5)'; b.fillRect(dx, dy, dw, 12); b.fillStyle = 'rgba(104,112,130,0.42)'; b.fillRect(dx + 6, dy + 12, 6, 44 + k * 8); b.fillRect(dx + dw - 12, dy + 12, 6, 44 + k * 8); b.beginPath(); b.arc(dx + dw * 0.5, dy - 22 - k * 4, 12 + k * 3, 0, 7); b.fill(); b.fillRect(dx + dw * 0.5 - 16 - k * 3, dy - 12 - k * 3, 32 + k * 6, 14); }
    // 床の、夕方の光
    b.fillStyle = 'rgba(246,206,120,0.45)'; for (i = 0; i < 3; i++) { var lx = 70 + i * 130; b.beginPath(); b.moveTo(lx, 310); b.lineTo(lx + 100, 310); b.lineTo(lx + 330, 540); b.lineTo(lx + 210, 540); b.closePath(); b.fill(); }
  }
  // トレーシングペーパー 1 枚（白く すける）。edge: ふちの線の濃さ
  function sheet(x, W, cx, w, top, a, ang, seed, dog) {
    wc.put(x, W, cx, w / 2 + 24, seed, function (c, q) {
      var P = rot(rc(-w / 2, top, w, 620), ang, 0, 270); fill(c, P, '#fbfcfd', a);
      hatch(c, [[P[1][0], P[1][1] + 2], [P[1][0] + 6, P[1][1] + 6], [P[2][0] + 6, P[2][1]], [P[2][0], P[2][1]]], { r: q, c: '#7a8090', a: 0.16, gap: 1.5, ang: 1.25 }); // 右のふちの かげ
      hatch(c, [[P[0][0] + 4, P[0][1]], [P[1][0], P[1][1]], [P[1][0] + 2, P[1][1] + 4], [P[0][0] + 6, P[0][1] + 4]], { r: q, c: '#7a8090', a: 0.12, gap: 1.5, ang: 0.3 });
      pc(c, [P[3], P[0], P[1], P[2]], q, { a: 0.28, n: 1, j: 0.3, step: 40, os: 0 });
      if (dog) { var D = [[P[1][0] - 22, P[1][1]], [P[1][0], P[1][1] + 22], [P[1][0] - 18, P[1][1] + 18]]; fill(c, D, '#e4e7ec', 0.9); pc(c, D, q, { close: true, a: 0.3, n: 1 }); }
    });
  }
  // 人のあたり（下書きの線）。P: [かたむき, 腕1, ひじ1, 腕2, ひじ2, 脚1, ひざ1, 脚2, ひざ2]（下向きが 0 の角度）
  function figure(c, q, s, P, a, mi) {
    var hip = [0, -s * 0.48], sh = [Math.sin(P[0]) * s * 0.33, hip[1] - Math.cos(P[0]) * s * 0.33], hd = [sh[0] + Math.sin(P[0]) * s * 0.14, sh[1] - Math.cos(P[0]) * s * 0.14], o = { a: a, n: 1, step: 4, j: 0.5, os: 1 };
    function limb(a0, a1, L1, L2, f) { var k = [f[0] + Math.sin(a0) * L1, f[1] + Math.cos(a0) * L1], e = [k[0] + Math.sin(a0 + a1) * L2, k[1] + Math.cos(a0 + a1) * L2]; pc(c, [f, k, e], q, o); pc(c, ring(k[0], k[1], s * 0.022, s * 0.022, 6), q, { a: a * 0.7, n: 1, step: 2 }); }
    pc(c, ring(hd[0], hd[1], s * 0.075, s * 0.09, 12), q, o);
    var mx = (sh[0] + hip[0]) / 2, my = (sh[1] + hip[1]) / 2; pc(c, rot(ring(mx, my, s * 0.085, s * 0.2, 14), P[0], mx, my), q, o);
    pc(c, [[hd[0], hd[1] - s * 0.1], [hip[0], hip[1]], [hip[0] + (hip[0] - hd[0]) * 0.1, 2]], q, { a: a * 0.45, n: 1, step: 20, j: 0.3 }); // 中心線
    limb(P[1], P[2], s * 0.18, s * 0.17, sh); limb(P[3], P[4], s * 0.18, s * 0.17, sh); limb(P[5], P[6], s * 0.25, s * 0.24, hip); limb(P[7], P[8], s * 0.25, s * 0.24, hip);
    if (mi) { // 下書きの旅人: おかっぱの髪・マフラー・スカート
      hatch(c, ring(hd[0], hd[1] - s * 0.01, s * 0.085, s * 0.08, 12, 3.0, 6.45), { r: q, c: TG, a: a * 0.9, gap: 1.3, ang: 1.2 });
      pc(c, [[hd[0] - s * 0.08, hd[1] + s * 0.02], [hd[0] - s * 0.085, hd[1] - s * 0.05], [hd[0], hd[1] - s * 0.095], [hd[0] + s * 0.085, hd[1] - s * 0.05], [hd[0] + s * 0.08, hd[1] + s * 0.02]], q, { a: a, n: 1, step: 3 });
      var nk = [(hd[0] + sh[0]) / 2, (hd[1] + sh[1]) / 2 + s * 0.02], bk = -Math.cos(P[0]) * s * 0.2; pc(c, [[nk[0] + s * 0.05, nk[1]], [nk[0] - s * 0.04, nk[1]], [nk[0] - s * 0.04 + bk * 0.5, nk[1] + s * 0.04], [nk[0] - s * 0.04 + bk, nk[1] + s * 0.02]], q, { a: a, n: 1, step: 3 });
      var Sk = rot([[-s * 0.06, -s * 0.04], [s * 0.06, -s * 0.04], [s * 0.11, s * 0.08], [-s * 0.11, s * 0.08]].map(function (p) { return [hip[0] + p[0], hip[1] + p[1]]; }), P[0] * 0.5, hip[0], hip[1]); pc(c, Sk, q, { a: a, n: 1, step: 3, close: true }); hatch(c, Sk, { r: q, c: TG, a: a * 0.5, gap: 1.8, ang: 0.9 });
    }
  }
  var POSES = [[0.12, 0.5, -0.4, -0.45, -0.3, -0.35, 0.1, 0.4, -0.5], [0.05, 2.7, 0.2, -2.6, -0.2, 0.5, -1.2, -0.4, 1.0], [0.75, 2.2, -0.4, 1.6, 0.6, -0.2, 0.6, 0.6, -0.3], [-0.15, -2.4, -0.3, 0.3, 0.2, 0.15, 0, -0.15, 0], [0.3, 1.2, -1.0, -0.6, 0.4, -1.3, 1.2, -0.5, 1.4]];
  // 消しゴムで こすった あと（紙の色で消して、黒鉛を のばす）
  // 一章の思い出の大きな下絵（丘とイトスギ・波・綱・月）。形は いつも同じ（g で決める）、線のゆれだけ q
  function pano(c, q, W, a, n) {
    var g = wc.rng(77), P = [], X, i, o = { a: a, n: n, step: 10 };
    for (X = -4; X <= W + 4; X += 32) P.push([X, 428 - 26 * Math.sin(X / W * 6.2832 * 2 + 0.5) - 10 * Math.sin(X / W * 6.2832 * 5 + 1.3)]);
    pc(c, P, q, o);
    [90, 122, 150, 610, 640, 1180].forEach(function (tx, k) { var by = 428 - 26 * Math.sin(tx / W * 6.2832 * 2 + 0.5) - 10 * Math.sin(tx / W * 6.2832 * 5 + 1.3) + 4, th = 46 + g() * 26; pc(c, [[tx - 7, by], [tx - 9, by - th * 0.4], [tx, by - th], [tx + 9, by - th * 0.4], [tx + 7, by]], q, o); });
    // 波（まん中から右）
    pc(c, cr([[700, 470], [760, 462], [810, 430], [836, 396], [866, 384], [884, 396], [874, 412], [860, 408]], 5), q, o);
    pc(c, cr([[880, 470], [930, 466], [980, 450], [1020, 452]], 5), q, { a: a * 0.8, n: 1, step: 10 });
    // 綱と、二本の柱
    pc(c, [[1000, 330], [1000, 250]], q, o); pc(c, [[1250, 330], [1250, 256]], q, o);
    var Rp = []; for (i = 0; i <= 20; i++) { var t = i / 20; Rp.push([1000 + 250 * t, 252 + Math.sin(t * 3.1416) * 26 + t * 4]); } pc(c, Rp, q, o);
    // 月と、星
    pc(c, ring(500, 92, 40, 40, 28), q, o); pc(c, ring(514, 86, 34, 38, 22, 1.8, 4.6), q, { a: a * 0.8, n: 1, step: 8 });
    for (i = 0; i < 8; i++) { var sx = 260 + g() * 860, sy = 30 + g() * 110; pc(c, [[sx - 4, sy], [sx + 4, sy]], q, { a: a, n: 1, os: 0 }); pc(c, [[sx, sy - 4], [sx, sy + 4]], q, { a: a, n: 1, os: 0 }); }
  }
  // 消しゴムで こすった あと: 紙の色の 短いこすりを何回も重ねて、線をうすくし、黒鉛を少し のばす
  function erase(c, q, cx, cy, w, h, ang, col) {
    var i; for (i = 0; i < 18; i++) { var x0 = cx + (q() - 0.5) * w, y0 = cy + (q() - 0.5) * h, a = ang + (q() - 0.5) * 0.6, L = w * (0.2 + q() * 0.25), ca = Math.cos(a) * L / 2, sa = Math.sin(a) * L / 2;
      wc.brush(c, [[x0 - ca, y0 - sa], [x0 + (q() - 0.5) * 3, y0 + (q() - 0.5) * 3], [x0 + ca, y0 + sa]], { w0: h * 0.42, w1: h * 0.3, c: col || TP, a: 0.42, r: q, rough: 0.4, taper: true }); }
    wc.brush(c, [[cx - w * 0.42, cy + h * 0.12], [cx, cy - h * 0.06], [cx + w * 0.4, cy + h * 0.14]], { w0: h * 0.6, w1: h * 0.34, c: '#9aa2b0', a: 0.11, r: q, rough: 0.5, taper: true });
    wc.brush(c, [[cx - w * 0.3, cy - h * 0.2], [cx + w * 0.1, cy - h * 0.3], [cx + w * 0.36, cy - h * 0.18]], { w0: h * 0.3, w1: h * 0.2, c: '#9aa2b0', a: 0.07, r: q, rough: 0.5, taper: true });
  }
  // ---------- 一章の場所の、鉛筆の習作（小さな紙に） ----------
  function tape(c, q, x, y, a) { var P = rot([[x - 16, y - 5], [x + 16, y - 5], [x + 17, y - 1], [x + 15, y + 2], [x + 16, y + 5], [x - 16, y + 5], [x - 15, y + 1], [x - 17, y - 2]], a, x, y); fill(c, P, '#efe2bd', 0.6); pen(c, P, { r: q, c: '#b9a47a', a: 0.35, w: 0.6, j: 0.2, step: 4, close: true }); }
  function piece(c, q, w, h, a) { // まん中が 0。下のふちは、やぶった あと
    var P = [[-w / 2, -h / 2], [w / 2, -h / 2 + 1], [w / 2 - 1, h / 2]], k; for (k = 1; k < 14; k++) P.push([w / 2 - 1 - (w - 2) * k / 14, h / 2 + (q() - 0.5) * 4 + (k % 2 ? 1.2 : -1.2)]); P.push([-w / 2 + 1, h / 2 - 1]);
    hatch(c, [[w / 2, -h / 2 + 4], [w / 2 + 4, -h / 2 + 6], [w / 2 + 3, h / 2 + 4], [-w / 2 + 5, h / 2 + 3], [-w / 2 + 3, h / 2], [w / 2 - 1, h / 2]], { r: q, c: '#8a909c', a: 0.14, gap: 1.5, ang: 1.0 });
    fill(c, P, '#fdfdfe', a || 0.55); pc(c, P, q, { close: true, a: 0.3, n: 1, j: 0.3, step: 20 });
    tape(c, q, -w / 2 + 8, -h / 2 + 1, -0.6); tape(c, q, w / 2 - 8, -h / 2 + 2, 0.55);
  }
  function hillStudy(c, q, w, h) { // 丘とイトスギ（二夜の習作）
    var i, A = 0.46;
    pc(c, cr([[-w / 2 + 8, 10], [-w * 0.2, -14], [w * 0.1, -4], [w / 2 - 8, -22]], 6), q, { a: A, n: 2 }); pc(c, cr([[-w / 2 + 8, 30], [-w * 0.1, 14], [w * 0.25, 22], [w / 2 - 8, 12]], 6), q, { a: A * 0.8, n: 1 });
    hatch(c, [[-w / 2 + 8, 30], [-w * 0.1, 14], [w * 0.25, 22], [w / 2 - 8, 12], [w / 2 - 8, h / 2 - 8], [-w / 2 + 8, h / 2 - 8]], { r: q, c: TG, a: 0.16, gap: 2.6, ang: -0.8 });
    for (i = 0; i < 4; i++) { var tx = -w * 0.3 + i * 22, ty = -12 + i * 2, th = 34 - i * 4, T = [[tx - 4, ty], [tx - 5, ty - th * 0.4], [tx, ty - th], [tx + 5, ty - th * 0.4], [tx + 4, ty]]; pc(c, T, q, { a: A, n: 1, step: 3, close: true }); hatch(c, T, { r: q, c: TG, a: 0.3, gap: 1.6, ang: 1.2 }); }
    var Tw = rc(w * 0.22, -46, 12, 40); pc(c, Tw, q, { a: A, n: 1, close: true }); for (i = 0; i < 3; i++) pc(c, rc(w * 0.22 + i * 4.5, -50, 3, 4), q, { a: A, n: 1, close: true, os: 0 });
    pc(c, [[w * 0.32, -10], [w * 0.32, -22], [w * 0.38, -28], [w * 0.44, -22], [w * 0.44, -10]], q, { a: A * 0.8, n: 1 });
    pc(c, [[-w / 2 + 14, -h / 2 + 30], [w / 2 - 14, -h / 2 + 30]], q, { a: 0.14, n: 1, step: 60 }); // 補助線
  }
  function waveStudy(c, q, w, h) { // 大きな波（四夜の習作）
    var A = 0.48, i;
    var C = cr([[-w / 2 + 10, 34], [-w * 0.25, 26], [-w * 0.05, 0], [w * 0.05, -30], [w * 0.18, -44], [w * 0.3, -38], [w * 0.28, -22], [w * 0.2, -20]], 6);
    pc(c, C, q, { a: A, n: 2 }); pc(c, cr([[-w / 2 + 14, 40], [-w * 0.2, 36], [w * 0.02, 14], [w * 0.14, -16], [w * 0.22, -26]], 6), q, { a: A * 0.6, n: 1 });
    for (i = 0; i < 6; i++) { var fx = w * 0.06 + i * 9, fy = -38 + Math.abs(i - 2.5) * 4; pc(c, cr([[fx, fy], [fx + 4, fy - 6], [fx + 8, fy - 3]], 3), q, { a: A, n: 1, os: 0 }); }
    hatch(c, [[-w * 0.05, 4], [w * 0.05, -30], [w * 0.18, -40], [w * 0.14, -6], [w * 0.05, 26], [-w * 0.2, 38]], { r: q, c: TG, a: 0.22, gap: 1.8, ang: 0.6 });
    for (i = 0; i < 4; i++) pc(c, cr([[-w / 2 + 12, 46 + i * 7], [-w * 0.1, 42 + i * 7], [w * 0.2, 48 + i * 7], [w / 2 - 12, 44 + i * 7]], 4), q, { a: A * 0.5, n: 1 });
    pc(c, ring(w * 0.36, -34, 9, 9, 12), q, { a: A * 0.7, n: 1 });
  }
  function ropeStudy(c, q, w, h) { // 綱（七夜の習作）
    var A = 0.48, i, L = -w / 2 + 16, R = w / 2 - 16, P = [];
    pc(c, [[L, 40], [L, -36]], q, { a: A, w: 1.4 }); pc(c, [[R, 40], [R, -30]], q, { a: A, w: 1.4 });
    for (i = 0; i <= 30; i++) { var t = i / 30, X = L + (R - L) * t; P.push([X, -32 + 3 * Math.sin(t * 3.1416) * 7 + t * 4]); }
    pc(c, P, q, { a: A, n: 2, step: 6 }); pc(c, mv(P, 0, 3), q, { a: A * 0.6, n: 1, step: 6 });
    for (i = 1; i < 30; i += 1) pc(c, [[P[i][0] - 2, P[i][1] - 1], [P[i][0] + 2, P[i][1] + 4]], q, { a: A * 0.6, n: 1, os: 0, step: 3 });
    [8, 22].forEach(function (k) { pc(c, ring(P[k][0], P[k][1] + 1.5, 3.4, 3, 8), q, { a: A, n: 1 }); });
    c.save(); c.translate(P[14][0], P[14][1] + 1); figure(c, q, 34, POSES[3], A * 0.9); c.restore();
    pc(c, [[L, 40], [R, 40]], q, { a: 0.14, n: 1, step: 60 });
  }
  function moonStudy(c, q, w, h) { // 月と、星（九夜の習作）
    var A = 0.46, R = Math.min(w, h) * 0.3, i;
    pc(c, ring(0, 0, R, R, 30), q, { a: A, n: 2 });
    hatch(c, ring(R * 0.25, 0, R * 0.86, R * 0.98, 20, -1.6, 1.6).concat([[R * 0.2, R], [R * 0.2, -R]]), { r: q, c: TG, a: 0.22, gap: 1.8, ang: 0.9 });
    [[-0.35, -0.3, 0.2], [0.2, 0.35, 0.14], [-0.1, 0.45, 0.1], [0.4, -0.3, 0.12]].forEach(function (k) { pc(c, ring(k[0] * R, k[1] * R, k[2] * R, k[2] * R * 0.85, 10), q, { a: A * 0.8, n: 1 }); });
    for (i = 0; i < 7; i++) { var sx = (q() - 0.5) * w * 0.9, sy = (q() - 0.5) * h * 0.85; if (Math.hypot(sx, sy) < R * 1.3) continue; pc(c, [[sx - 3, sy], [sx + 3, sy]], q, { a: A, n: 1, os: 0 }); pc(c, [[sx, sy - 3], [sx, sy + 3]], q, { a: A, n: 1, os: 0 }); }
    pc(c, [[-w / 2 + 10, 0], [w / 2 - 10, 0]], q, { a: 0.12, n: 1, step: 60 }); pc(c, [[0, -h / 2 + 10], [0, h / 2 - 10]], q, { a: 0.12, n: 1, step: 60 }); // 補助の十字
  }
  function starStudy(c, q, w, h) { // 星座（八夜の習作）
    var S = [[-0.38, 0.2], [-0.16, -0.12], [0.04, 0.05], [0.2, -0.24], [0.36, -0.06], [0.12, 0.3]].map(function (p) { return [p[0] * w, p[1] * h]; }), i;
    pc(c, S.slice(0, 5), q, { a: 0.3, n: 1, step: 6 }); pc(c, [S[2], S[5]], q, { a: 0.3, n: 1 });
    for (i = 0; i < S.length; i++) { pc(c, star5(S[i][0], S[i][1], 4 + (i % 3), -1.5), q, { a: 0.5, n: 1, step: 2, os: 0 }); }
    pc(c, ring(0, 0, w * 0.44, h * 0.38, 26, 0.2, 5.6), q, { a: 0.14, n: 1 });
  }
  function woodPencil(c, q, L) { // 木の鉛筆（六角、深緑）。左はしの中心が 0
    var h = 11, i, BD = '#41664f';
    hatch(c, [[6, h * 0.6], [L - 10, h * 0.6], [L - 20, h * 1.7], [10, h * 1.7]], { r: q, a: 0.15, gap: 2.6, ang: -0.3 });
    var Bd = rc(0, -h / 2, L * 0.8, h); wash(c, Bd, BD, 0.8, q, { n: 4, v: 0.01 }); cp(c, rc(0, h * 0.1, L * 0.8, h * 0.4), q, '#24402e', { a: 0.34, gap: 1.6, ang: 1.1 });
    pen(c, [[2, -h * 0.18], [L * 0.8, -h * 0.18]], { r: q, c: '#8fb09a', a: 0.6, w: 0.8, j: 0.1, step: 40, os: 0 }); pen(c, [[2, h * 0.14], [L * 0.8, h * 0.14]], { r: q, c: '#24402e', a: 0.5, w: 0.8, j: 0.1, step: 40, os: 0 });
    pen(c, Bd, { r: q, c: '#1f3626', a: 0.7, w: 0.9, j: 0.15, step: 20, close: true }); kana(c, L * 0.2, h * 0.12, 50, q, { c: GO, a: 0.85, s: 5, w: 0.9 });
    var Cn = [[L * 0.8, -h / 2], [L * 0.96, -1.4], [L * 0.96, 1.4], [L * 0.8, h / 2]], Sc = []; for (i = 0; i <= 6; i++) Sc.push([L * 0.8 + (i % 2 ? 3 : 0), -h / 2 + h * i / 6]);
    wash(c, Cn, '#e6c79e', 0.9, q, { n: 3, v: 0.01 }); cp(c, Cn, q, '#b08a5a', { a: 0.3, gap: 1.6 }); pen(c, Sc, { r: q, c: BD, a: 0.85, w: 1.1, j: 0.1, step: 2, os: 0 });
    var Tp = [[L * 0.955, -1.6], [L, 0], [L * 0.955, 1.6]]; fill(c, Tp, '#3f424c', 0.95); pen(c, Cn, { r: q, c: '#7a5a3a', a: 0.6, w: 0.8, j: 0.1, step: 6 });
    fill(c, ring(0, 0, 1.8, h / 2, 8), '#d9c09a', 0.9); fill(c, ring(0.6, 0, 0.9, 1.2, 6), '#3f424c', 0.9);
  }
  function shavings(c, q) { // 鉛筆の けずりくず（ふちが緑）。下が 0
    [[-14, -6, 11, 0.2], [6, -8, 13, 1.4], [20, -3, 8, 2.6]].forEach(function (s) { var cx = s[0], cy = s[1], R = s[2], P = [], k; for (k = 0; k <= 22; k++) { var a = s[3] + k / 22 * 5.6, rr = R * (0.35 + 0.65 * k / 22); P.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.62]); }
      var O = P.concat([[cx, cy]]); wash(c, O, '#e6c79e', 0.7, q, { n: 3 }); pen(c, P, { r: q, c: '#41664f', a: 0.85, w: 1.6, j: 0.2, step: 2, os: 0 }); pen(c, P, { r: q, c: '#8a6a4a', a: 0.4, w: 0.6, j: 0.3, step: 2, os: 0 }); });
    var i; for (i = 0; i < 6; i++) fill(c, ring(-24 + i * 9 + q() * 4, -1 + q() * 2, 1.2, 0.8, 6), '#4a4e58', 0.6);
  }
  function whiteEraser(c, q) { // 角の丸くなった、白い消しゴム。下が 0
    var P = rot([[-24, 0], [-25, -16], [-20, -20], [22, -20], [25, -17], [24, 0]], -0.08, 0, -10);
    hatch(c, [[-24, 2], [26, 2], [36, 6], [-18, 6]], { r: q, a: 0.15, gap: 2.2 }); fill(c, P, '#fbfbf8', 0.95); hatch(c, P, { r: q, c: '#b4bac4', a: 0.14, gap: 2.4, ang: 0.4 });
    hatch(c, [[-26, 0], [-25, -16], [-20, -20], [-14, -20], [-16, 0]], { r: q, c: '#6a7080', a: 0.3, gap: 1.4, ang: 1.2 }); pen(c, P, { r: q, c: '#6a7080', a: 0.6, w: 0.9, j: 0.2, step: 5, close: true });
    crumbs(c, q, -44, -2, 7, 30);
  }
  function kneaded(c, q) { // ねり消し。下が 0
    var P = wc.blobPts(0, -7, 15, 8, 12, q, 0.35); wash(c, P, '#9aa0a8', 0.75, q, { n: 4 }); cp(c, P, q, '#6a7080', { a: 0.3, gap: 1.6 });
    var i; for (i = 0; i < 3; i++) pen(c, ring((i - 1) * 6, -7, 5, 3, 8, 3.4, 6.0), { r: q, c: '#5a606c', a: 0.45, w: 0.7, j: 0.2, step: 2, os: 0 }); pen(c, P, { r: q, c: '#5a606c', a: 0.6, w: 0.8, j: 0.2, step: 3, close: true });
  }
  function mannequin(c, q, h) { // デッサン人形（木）。足もとが 0
    var WD = '#d9bf98', o = { r: q, c: '#8a6a4a', a: 0.6, w: 0.8, j: 0.2, step: 3, close: true };
    var base = ring(0, -2, h * 0.24, h * 0.05, 14); wash(c, base, WD, 0.8, q, { n: 3 }); pen(c, base, o); pc(c, [[0, -4], [0, -h * 0.4], [-h * 0.05, -h * 0.52]], q, { a: 0.5, n: 1 });
    function seg(x0, y0, x1, y1, wd) { var a = Math.atan2(y1 - y0, x1 - x0), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, L = Math.hypot(x1 - x0, y1 - y0), P = rot(ring(mx, my, L / 2, wd, 12), a, mx, my); wash(c, P, WD, 0.8, q, { n: 3 }); cp(c, P, q, '#a8875e', { a: 0.25, gap: 1.6 }); pen(c, P, o); }
    function jt(x, y, r) { var P = ring(x, y, r, r, 10); fill(c, P, '#c9ab80', 0.9); pen(c, P, o); }
    var hp = [-h * 0.04, -h * 0.5], ch = [h * 0.02, -h * 0.76], hd = [h * 0.05, -h * 0.92];
    seg(hp[0] - h * 0.06, hp[1], -h * 0.12, -h * 0.27, h * 0.035); seg(-h * 0.12, -h * 0.27, -h * 0.1, -h * 0.04, h * 0.03); jt(-h * 0.12, -h * 0.27, h * 0.025);
    seg(hp[0] + h * 0.06, hp[1], h * 0.1, -h * 0.28, h * 0.035); seg(h * 0.1, -h * 0.28, h * 0.16, -h * 0.06, h * 0.03); jt(h * 0.1, -h * 0.28, h * 0.025);
    var pel = ring(hp[0], hp[1], h * 0.08, h * 0.05, 12); wash(c, pel, WD, 0.85, q, { n: 3 }); pen(c, pel, o);
    seg(hp[0], hp[1] - h * 0.03, ch[0], ch[1] + h * 0.04, h * 0.07); jt(ch[0], ch[1], h * 0.03);
    seg(ch[0] - h * 0.06, ch[1] + h * 0.02, -h * 0.16, -h * 0.58, h * 0.026); seg(-h * 0.16, -h * 0.58, -h * 0.2, -h * 0.42, h * 0.024);
    seg(ch[0] + h * 0.06, ch[1] + h * 0.02, h * 0.2, -h * 0.64, h * 0.026); seg(h * 0.2, -h * 0.64, h * 0.3, -h * 0.74, h * 0.024);
    var Hd = ring(hd[0], hd[1], h * 0.065, h * 0.08, 14); wash(c, Hd, WD, 0.85, q, { n: 3 }); pen(c, Hd, o); pc(c, [[hd[0], hd[1] + h * 0.08], [ch[0], ch[1]]], q, { a: 0.5, n: 1 });
  }

  TH.tracing = {
    pal: { paper: '#e9edf1', top: '#e3e8ee', mid: '#e8ecf0', bot: '#ecedee', cloud: '#ffffff', sun: '#fff0c8', g1: '#b3bccc', g2: '#c8cfda', g3: '#d9dee6', fog: '#e8ecf0', grid: '#c2cbd8', pencil: '#5d6270', ink: '#23358a' },
    sun: [0, 0, 0], cloud: 0, fog: [0.07, 0.16, 0.08, 0.14], ground: 2, light: '#ffd88a', weather: 'dust', dark: 0, hazCol: '#5a5e6a', printCol: 'rgba(70,74,90,1)', dense: 0.45,
    // 五時間目。だんだん 夕方の光が 強くなる
    mood: function (sim) { return [[1.12, 0.95, 0.8], sim.stage.boss ? 0 : 0.14 + 0.36 * K.smooth((sim.stageT() - 6) / 30)]; },
    far: function (x, W, H, r) {
      var i, S = x.canvas.width / W;
      x.fillStyle = TP; x.fillRect(-4, -4, W + 8, H + 8);
      // 1) いちばん下の紙: ぼやけた教室（左右のはしでつながるように 3 回おく）
      var cv = wc.canvas(x.canvas.width, x.canvas.height), b = cv.getContext('2d'); b.scale(S, S); blurClass(b, W, H);
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.filter = 'blur(' + (2.4 * S).toFixed(1) + 'px)'; x.globalAlpha = 1; [-W * S, 0, W * S].forEach(function (o) { x.drawImage(cv, o, 0); }); x.restore();
      // 2) 一枚目のトレーシングペーパー
      sheet(x, W, 220, 600, 18, 0.34, -0.012, 1, false); sheet(x, W, 860, 640, 12, 0.3, 0.006, 2, false);
      // 3) その上の下絵: 消失点からの補助線と、人のあたり
      var VP = [640, 262]; [[-4, -4], [-4, 544], [W + 4, -4], [W + 4, 544], [-4, 400], [W + 4, 420], [300, 544], [980, 544]].forEach(function (p) { pc(x, [VP, p], r, { a: 0.1, n: 1, step: 80, j: 0.3 }); });
      pc(x, [[-4, VP[1]], [W + 4, VP[1]]], r, { a: 0.12, n: 1, step: 80 }); pc(x, ring(VP[0], VP[1], 6, 6, 10), r, { a: 0.3, n: 1 }); pc(x, [[VP[0] - 10, VP[1]], [VP[0] + 10, VP[1]]], r, { a: 0.3, n: 1 });
      [[90, 160, 84, 0], [330, 476, 86, 1], [560, 156, 72, 4], [1010, 476, 82, 2], [1200, 160, 78, 3]].forEach(function (f, k) { wc.put(x, W, f[0], 60, 90 + k, function (c, q) { c.translate(0, f[1]); figure(c, q, f[2], POSES[f[3]], 0.4, true); pc(c, ring(0, -f[2] * 0.5, f[2] * 0.36, f[2] * 0.56, 20), q, { a: 0.08, n: 1 }); }); });
      // 4) 二枚目。その下に、一章の思い出の大きな下絵（紙ごしに、ぼやけて見える）
      var cv2 = wc.canvas(x.canvas.width, x.canvas.height), b2 = cv2.getContext('2d'); b2.scale(S, S); pano(b2, wc.rng(31), W, 0.62, 2);
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.filter = 'blur(' + (1.3 * S).toFixed(1) + 'px)'; x.globalAlpha = 0.8; [-W * S, 0, W * S].forEach(function (o) { x.drawImage(cv2, o, 0); }); x.restore();
      sheet(x, W, 520, 660, 36, 0.3, 0.009, 3, true); sheet(x, W, 1150, 520, 4, 0.26, -0.008, 4, false);
      // 5) 消したあと・こすったあと（消しても、あとが残る）
      [[180, 86, 60], [760, 120, 70], [420, 440, 80], [1080, 420, 64]].forEach(function (e, k) { wc.put(x, W, e[0], 90, 120 + k, function (c, q) {
        var P = cr([[-e[2], e[1] + 10], [-e[2] * 0.4, e[1] - 14], [e[2] * 0.2, e[1] + 6], [e[2], e[1] - 10]], 5); pc(c, P, q, { a: 0.5, n: 2 }); pc(c, mv(P, 4, 10), q, { a: 0.36, n: 1 });
        c.save(); c.translate(e[2] * 0.3, e[1] - 14); figure(c, q, 56, POSES[(k + 2) % 5], 0.46, true); c.restore();
        erase(c, q, 0, e[1] - 10, e[2] * 1.7, 34, -0.15);
      }); });
      // 6) 三枚目（いちばん上。すこし白い）。この紙の上でだけ、下の絵を くっきり なぞってある（なぞりかけ）
      sheet(x, W, 40, 380, 26, 0.24, 0.01, 5, false);
      wc.put(x, W, 40, 200, 160, function (c, q) { c.save(); pth(c, rot(rc(-190, 26, 380, 620), 0.01, 0, 270)); c.clip(); c.translate(-40, 0); pano(c, q, W, 0.6, 2); c.translate(-W, 0); pano(c, q, W, 0.6, 2); c.restore(); });
      // 7) 夕方の光: 窓の形の光が、床と机に ななめに落ちる。右のかべにも、まるい光
      for (i = 0; i < 3; i++) (function (i) { wc.put(x, W, 50 + i * 130, 330, 140 + i, function (c, q) {
        var P = [[8, 318], [100, 318], [310, 540], [190, 540]]; wash(c, P, '#ffe3a0', 0.24, q, { n: 3, v: 0.08 }); cp(c, P, q, WARM, { a: 0.12, gap: 3.6, w: 2.2, ang: 1.05 });
      }); })(i);
      wc.put(x, W, 1010, 90, 150, function (c, q) { var P = blobS(0, 96, 74, 40, 10, q, 0.25); wash(c, P, '#ffe3a0', 0.24, q, { n: 3 }); cp(c, P, q, WARM, { a: 0.1, gap: 3.6, w: 2, ang: 1.05 }); });
    },
    mid: function (x, W, H, r) {
      // 一章の場所を、小さな紙に鉛筆で（上と下にだけ。まん中は あける）
      [[400, 104, 236, 124, -0.035, waveStudy], [1012, 98, 176, 136, 0.05, moonStudy], [150, 436, 250, 118, 0.03, hillStudy], [762, 444, 244, 104, -0.03, ropeStudy], [1214, 440, 150, 100, 0.06, starStudy]].forEach(function (d, i) {
        wc.put(x, W, d[0], d[2] / 2 + 60, 10 + i, function (c, q) {
          c.translate(0, d[1]);
          // うしろに、前に描きかけた 同じ場所（ずれて重なり、半分 消してある）
          c.save(); c.globalAlpha = 0.42; c.translate(i % 2 ? 44 : -46, i < 2 ? 16 : -14); c.rotate(-d[4] * 1.6); d[5](c, q, d[2] * 0.92, d[3] * 0.92); c.restore();
          erase(c, q, i % 2 ? d[2] * 0.42 : -d[2] * 0.42, i < 2 ? 22 : -18, d[2] * 0.5, 30, 0.2);
          c.rotate(d[4]); piece(c, q, d[2], d[3], 0.55); d[5](c, q, d[2], d[3]);
        });
      });
      // 紙のない所の、うすい補助線と ぐるぐるの円
      wc.put(x, W, 640, 60, 20, function (c, q) { pc(c, ring(0, 100, 34, 34, 28), q, { a: 0.2, n: 2 }); pc(c, [[-44, 100], [44, 100]], q, { a: 0.16, n: 1 }); pc(c, [[0, 56], [0, 144]], q, { a: 0.16, n: 1 }); });
      wc.put(x, W, 1210, 60, 21, function (c, q) { var k; for (k = 0; k < 3; k++) pc(c, ring(0, 170, 20 + k * 4, 14 + k * 3, 20, 0.4 * k, 5.8 + 0.2 * k), q, { a: 0.12, n: 1 }); });
      // 紙のすみの、えんぴつの濃さの ためし描き（うすい → こい）
      wc.put(x, W, 720, 80, 24, function (c, q) { var k; for (k = 0; k < 5; k++) { var B = rc(-62 + k * 26, 22, 22, 16); pc(c, B, q, { close: true, a: 0.3, n: 1, step: 6 }); hatch(c, B, { r: q, c: TG, a: 0.08 + k * 0.1, gap: 3 - k * 0.45, ang: 0.9 }); if (k > 2) hatch(c, B, { r: q, c: TG, a: k * 0.06, gap: 2.4, ang: -0.9 }); } kana(c, -62, 50, 40, q, { s: 5, a: 0.3 }); });
      wc.put(x, W, 300, 110, 22, function (c, q) { c.translate(0, 470); var k; pc(c, [[-100, 0], [100, -6]], q, { a: 0.24, n: 1, step: 40 }); for (k = 0; k <= 20; k++) pc(c, [[-100 + k * 10, -k * 0.3], [-100 + k * 10, -k * 0.3 - (k % 5 ? 3 : 6)]], q, { a: 0.2, n: 1, os: 0 }); });
      wc.put(x, W, 560, 60, 23, function (c, q) { pc(c, cr([[-40, 470], [-14, 452], [10, 466], [40, 450]], 4), q, { a: 0.3, n: 2 }); erase(c, q, 0, 462, 80, 24, -0.1); crumbs(c, q, 0, 480, 6, 60); });
    },
    near: function (x, W, H, r) {
      // 紙の束の はし（何枚も重なっている）
      var k; for (k = 0; k < 6; k++) { var y0 = 500 + k * 6, P = xsW(W, 20).map(function (X) { return [X, y0 + 1.5 * Math.sin(X / W * 6.2832 * (2 + k) + k * 1.7)]; }), A = P.concat([[W + 24, 546], [-24, 546]]);
        fill(x, A, k % 2 ? '#f6f7f9' : '#e9ecef', 0.94); hatch(x, P.concat(P.slice().reverse().map(function (p) { return [p[0], p[1] + 3]; })), { r: r, c: '#7a8090', a: 0.1, gap: 1.6, ang: 0.15 }); pc(x, P, r, { a: 0.3 + k * 0.035, n: 1, step: 40, j: 0.3 }); }
      // 鉛筆・けずりくず・消しゴム・ねり消し・テープ
      wc.put(x, W, 320, 160, 2, function (c, q) { c.translate(-126, 511); c.rotate(-0.06); woodPencil(c, q, 252); });
      wc.put(x, W, 610, 40, 3, function (c, q) { c.translate(0, 514); shavings(c, q); });
      wc.put(x, W, 780, 50, 4, function (c, q) { c.translate(0, 516); whiteEraser(c, q); });
      wc.put(x, W, 1086, 30, 5, function (c, q) { c.translate(0, 518); kneaded(c, q); });
      wc.put(x, W, 940, 30, 6, function (c, q) { tape(c, q, 0, 504, 1.4); });
      wc.put(x, W, 150, 50, 7, function (c, q) { crumbs(c, q, 0, 512, 6, 50); });
      wc.put(x, W, 1200, 50, 8, function (c, q) { crumbs(c, q, 0, 510, 5, 40); });
    },
    flora: [
      { p: 4, h: [8, 12], w: 1.6, draw: function (c, r, h) { crumbs(c, r, 0, -h * 0.25, 3, h * 1.4); } }, // 消しかす
      { p: 3, h: [10, 15], w: 1.2, draw: function (c, r, h) { var k, n = 4 + Math.floor(r() * 3); for (k = 0; k < n; k++) { var x = (k - n / 2) * h * 0.16; pc(c, [[x, 0], [x + h * 0.2, -h * (0.4 + r() * 0.5)]], r, { a: 0.4, n: 1, step: 40, os: 0.5, j: 0.3 }); } } }, // 鉛筆の かげの線
      { p: 2, h: [10, 14], w: 1.1, draw: function (c, r, h) { pc(c, ring(0, -h * 0.5, h * 0.3, h * 0.3, 12), r, { a: 0.4, n: 1, step: 3 }); pc(c, [[-h * 0.45, -h * 0.5], [h * 0.45, -h * 0.5]], r, { a: 0.35, n: 1, os: 0 }); pc(c, [[0, -h * 0.95], [0, -h * 0.05]], r, { a: 0.35, n: 1, os: 0 }); } }, // 補助の円
      { p: 1, h: [12, 16], w: 1.2, draw: function (c, r, h) { pc(c, star5(0, -h * 0.5, h * 0.45, -1.4), r, { a: 0.42, n: 1, step: 3 }); wc.brush(c, [[-h * 0.5, -h * 0.4], [0, -h * 0.6], [h * 0.5, -h * 0.45]], { w0: h * 0.3, w1: h * 0.2, c: TP, a: 0.6, r: r, rough: 0.3 }); } }, // 消しかけの星
      { p: 1, h: [12, 18], w: 1.4, draw: function (c, r, h) { c.save(); c.scale(h / 22, h / 22); shavings(c, r); c.restore(); } }
    ],
    props: [
      { p: 2, h: [70, 92], w: 0.62, draw: function (c, r, h) { mannequin(c, r, h); } }, // デッサン人形
      { p: 2, h: [80, 104], w: 0.42, draw: function (c, r, h) { var T = [[-h * 0.07, 0], [-h * 0.13, -h * 0.4], [-h * 0.06, -h * 0.82], [0, -h], [h * 0.06, -h * 0.8], [h * 0.13, -h * 0.4], [h * 0.07, 0]]; hatch(c, T, { r: r, c: TG, a: 0.3, gap: 1.8, ang: 1.25 }); pc(c, T, r, { close: true, a: 0.5, step: 6 }); pc(c, [[0, 0], [0, -h * 0.9]], r, { a: 0.14, n: 1 }); } }, // イトスギの習作
      { p: 1, h: [60, 76], w: 0.7, draw: function (c, r, h) { var o = { r: r, c: '#7d808a', a: 0.85, w: 1.4, j: 0.1, step: 4, os: 0 }; pen(c, [[0, -h * 0.86], [-h * 0.2, 0]], o); pen(c, [[0, -h * 0.86], [h * 0.2, -h * 0.08]], o); fill(c, ring(0, -h * 0.88, 3.4, 3.4, 8), '#7d808a', 0.9); pen(c, [[0, -h * 0.92], [0, -h]], o); fill(c, rc(h * 0.17, -h * 0.2, 5, 12), '#41664f', 0.85); pc(c, ring(-h * 0.2, 0, h * 0.4, h * 0.06, 20, 3.2, 6.2), r, { a: 0.2, n: 1 }); } }, // コンパス
      { p: 1, h: [56, 72], w: 1.2, draw: function (c, r, h) { var w = h * 0.5, A = 0.5; pc(c, rc(-w / 2, -h * 0.6, w, h * 0.6), r, { close: true, a: A }); pc(c, [[-w / 2 - 4, -h * 0.6], [0, -h], [w / 2 + 4, -h * 0.6]], r, { a: A }); pc(c, [[w / 2, -h * 0.6], [w / 2 + h * 0.3, -h * 0.68], [w / 2 + h * 0.3, -h * 0.06], [w / 2, 0]], r, { a: A * 0.8 }); hatch(c, [[w / 2, -h * 0.6], [w / 2 + h * 0.3, -h * 0.68], [w / 2 + h * 0.3, -h * 0.06], [w / 2, 0]], { r: r, c: TG, a: 0.22, gap: 2 }); pc(c, rc(-w * 0.15, -h * 0.3, w * 0.3, h * 0.3), r, { close: true, a: A * 0.8, n: 1 }); pc(c, [[0, -h], [w / 2 + h * 0.3 + 30, -h * 0.85]], r, { a: 0.12, n: 1 }); } } // 家の習作（補助線つき）
    ],
    buried: [
      { p: 3, h: [12, 18], w: 1.6, center: true, draw: function (c, r, h) { crumbs(c, r, 0, 0, 4, h * 1.4); } },
      { p: 1, h: [12, 16], w: 1.6, center: true, draw: function (c, r, h) { pen(c, [[-h * 0.6, h * 0.2], [-h * 0.6, -h * 0.1], [h * 0.6, -h * 0.1], [h * 0.6, h * 0.2]], { r: r, c: '#5c6070', a: 0.85, w: 1.4, j: 0.1, step: 4, os: 0 }); } }, // ホッチキスのしん
      { p: 2, h: [14, 20], w: 1.6, center: true, draw: function (c, r, h) { pen(c, [[-h * 0.6, h * 0.1], [h * 0.6, -h * 0.1]], { r: r, c: '#3f424c', a: 0.8, w: 1.6, j: 0.1, step: 4, os: 0 }); pen(c, [[h * 0.1, h * 0.3], [h * 0.4, h * 0.25]], { r: r, c: '#3f424c', a: 0.7, w: 1.3, j: 0.1, os: 0 }); } }, // 折れた しん
      { p: 2, h: [14, 20], w: 1.3, center: true, draw: function (c, r, h) { pc(c, star5(0, 0, h * 0.45, -1.4), r, { a: 0.6, step: 4, j: 0.3 }); } }
    ],
    haz: function (x, r, R, th) { scribble(x, r, R, th.hazCol, false); wc.brush(x, [[-R * 0.8, R * 0.3], [0, -R * 0.1], [R * 0.8, R * 0.2]], { w0: R * 0.5, w1: R * 0.3, c: '#9aa0aa', a: 0.25, r: r, rough: 0.4 }); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
