// 起動と OP の絵（js/op.js が使う）。
// 重い絵（水彩の背景・机・町・空）は、一度だけ少しずつ描いておく（K.OPA.work: 1 コマに数 ms ずつ）。毎コマは、線・点・人・光だけを描く。
(function (root) {
  'use strict';
  var K = root.K, wc = K.wc;
  var A = K.OPA = { L: {} }, L = A.L, Q = [], queued = false, tail = [];
  var RED = '#d8402c', RED2 = '#a3241b', INK = '#22305c', GR = '#4a4a5a', PAPER = '#f3ead6';
  function H(a, b, c) { return K.hash(a, b, c); }
  function R(s) { return wc.rng(s); }
  function lerp(a, b, f) { return a + (b - a) * f; }
  A.RED = RED; A.INK = INK; A.PAPER = PAPER;

  // ---------- 描きためる仕組み ----------
  function mk(name, w, h, s, ox, oy) { var c = wc.canvas(w * s, h * s), x = c.getContext('2d'); x.setTransform(s, 0, 0, s, 0, 0); if (ox || oy) x.translate(-(ox || 0), -(oy || 0)); return (L[name] = { c: c, x: x, w: w, h: h, s: s, ox: ox || 0, oy: oy || 0, ok: false }); }
  // name の絵を作る。fns を一つずつ描く（一つが重くならないように分ける）
  function job(name, w, h, s, fns, ox, oy) { Q.push(function () { mk(name, w, h, s, ox, oy); }); fns.forEach(function (f) { Q.push(function () { var l = L[name]; l.x.save(); f(l.x, w, h); l.x.restore(); }); }); Q.push(function () { var l = L[name]; try { l.x.getImageData(0, 0, 1, 1); } catch (e) { } l.ok = true; }); }
  // 絵を描きおえたあとにする仕事（OP の絵を一度ずつ小さく描いて、はじめて使う時の引っかかりを先にすませる）
  A.after = function (fns) { if (queued) Q = Q.concat(fns); else tail = tail.concat(fns); };
  A.work = function (ms) { if (!queued) { queued = true; plan(); Q = Q.concat(tail); } var t0 = performance.now(); while (Q.length && performance.now() - t0 < ms) { var f = Q.shift(); try { f(); } catch (e) { if (root.console) console.error(e); } } return Q.length; };
  A.free = function () { Object.keys(L).forEach(function (k) { try { L[k].c.width = 1; L[k].c.height = 1; } catch (e) { } delete L[k]; }); Q = []; queued = false; };
  A.left = function () { return queued ? Q.length : 999; };
  A.ok = function (n) { return !!(L[n] && L[n].ok); };
  // 絵を、その絵の座標の (x0,y0)-(x0+w,y0+h) に置く
  A.put = function (x, n) { var l = L[n]; if (!l || !l.ok) return false; x.drawImage(l.c, l.ox, l.oy, l.w, l.h); return true; };
  // 絵の一部（その絵の座標で sx..sx+sw, sy..sy+sh）を、同じ座標に置く
  A.part = function (x, n, sx, sy, sw, sh) { var l = L[n]; if (!l || !l.ok) return; var x0 = Math.max(l.ox, sx), x1 = Math.min(l.ox + l.w, sx + sw), y0 = Math.max(l.oy, sy), y1 = Math.min(l.oy + l.h, sy + sh); if (x1 - x0 < 0.5 || y1 - y0 < 0.5) return; x.drawImage(l.c, (x0 - l.ox) * l.s, (y0 - l.oy) * l.s, (x1 - x0) * l.s, (y1 - y0) * l.s, x0, y0, x1 - x0, y1 - y0); };

  // ---------- 道具 ----------
  function P(x, p, close) { x.beginPath(); x.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) x.lineTo(p[i][0], p[i][1]); if (close) x.closePath(); }
  function smoothP(x, p) { var n = p.length, i; x.beginPath(); x.moveTo(p[0][0], p[0][1]); for (i = 1; i < n - 1; i++) x.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); x.lineTo(p[n - 1][0], p[n - 1][1]); }
  function curve(fn, x0, x1, st) { var p = [], X; for (X = x0; X < x1; X += st) p.push([X, fn(X)]); p.push([x1, fn(x1)]); return p; }
  function seg(a, b, n, bow, seed) { var p = [], i, dx = b[0] - a[0], dy = b[1] - a[1], L2 = Math.hypot(dx, dy) || 1; for (i = 0; i <= n; i++) { var f = i / n, k = Math.sin(f * Math.PI) * bow + (H(i, seed || 1, 5) - 0.5) * 0.6; p.push([a[0] + dx * f - dy / L2 * k, a[1] + dy * f + dx / L2 * k]); } return p; }
  A.P = P; A.smoothP = smoothP; A.curve = curve; A.seg = seg;
  // クレヨン: 細い線をずらして何本も重ねる（ろうの重なり）
  function crayon(x, pts, w, col, a, seed, hi) {
    var i, k, n = pts.length; x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
    for (k = 0; k < 6; k++) {
      var off = (H(k, seed, 1) - 0.5) * w * 0.55, al = a * (k ? 0.3 + H(k, seed, 2) * 0.3 : 0.62), lw = w * (k ? 0.3 + H(k, seed, 3) * 0.4 : 0.78);
      x.strokeStyle = wc.rgba(k === 5 && hi ? hi : col, al); x.lineWidth = lw; x.beginPath();
      for (i = 0; i < n; i++) { var p = pts[i], q = pts[Math.min(n - 1, i + 1)], pp = pts[Math.max(0, i - 1)], dx = q[0] - pp[0], dy = q[1] - pp[1], L2 = Math.hypot(dx, dy) || 1, j = off + (H(i, k + 9, seed) - 0.5) * w * 0.22; var X = p[0] - dy / L2 * j, Y = p[1] + dx / L2 * j; if (i) x.lineTo(X, Y); else x.moveTo(X, Y); }
      x.stroke();
    }
    x.restore();
  }
  A.crayon = crayon;
  // 紙の目（クレヨンだけの絵に使う。ろうが紙の凹みに入らない所が白く抜ける）
  var toothC = null;
  function tooth(x, rx, ry, rw, rh, a) { if (!toothC) { var c = wc.canvas(96, 96), t = c.getContext('2d'), r = R(77), i; for (i = 0; i < 1100; i++) { t.fillStyle = 'rgba(0,0,0,' + (0.3 + r() * 0.7) + ')'; var s = 0.35 + r() * 0.9; t.fillRect(r() * 96, r() * 96, s * (1 + r() * 1.6), s); } toothC = c; } x.save(); x.globalCompositeOperation = 'destination-out'; x.globalAlpha = a == null ? 0.5 : a; x.fillStyle = x.createPattern(toothC, 'repeat'); x.fillRect(rx, ry, rw, rh); x.restore(); }
  A.tooth = tooth;
  // 鉛筆: 細く、二度なぞる
  function pencil(x, pts, w, a, seed, col) { var r = R(seed), i, k, n = pts.length; x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; for (k = 0; k < 2; k++) { x.strokeStyle = wc.rgba(col || GR, a * (k ? 0.45 : 0.8)); x.lineWidth = w * (k ? 0.6 : 1); x.beginPath(); for (i = 0; i < n; i++) { var X = pts[i][0] + (r() - 0.5) * w * 0.9, Y = pts[i][1] + (r() - 0.5) * w * 0.9; if (i) x.lineTo(X, Y); else x.moveTo(X, Y); } x.stroke(); } x.restore(); }
  A.pencil = pencil;
  function hatch(x, poly, ang, gap, w, a, seed, col) { var r = R(seed), b = bbox(poly), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, D = Math.hypot(b[2] - b[0], b[3] - b[1]) / 2 + 4, ca = Math.cos(ang), sa = Math.sin(ang), d; x.save(); P(x, poly, true); x.clip(); x.strokeStyle = wc.rgba(col || GR, a); x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); for (d = -D; d < D; d += gap * (0.8 + r() * 0.4)) { var px = cx - sa * d, py = cy + ca * d; x.moveTo(px - ca * D + (r() - 0.5) * 3, py - sa * D); x.lineTo(px + ca * D, py + sa * D + (r() - 0.5) * 3); } x.stroke(); x.restore(); }
  function bbox(p) { var b = [1e9, 1e9, -1e9, -1e9]; p.forEach(function (q) { b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[0]); b[3] = Math.max(b[3], q[1]); }); return b; }
  A.hatch = hatch;
  function wash(x, pts, c, a, r, o) { wc.wash(x, pts, Object.assign({ c: c, a: a, n: 9, v: 0.16, r: r, d: 2 }, o || {})); }
  function stars(x, w, h, n, r, o) { o = o || {}; var i; for (i = 0; i < n; i++) { var sx = r() * w, sy = Math.pow(r(), o.pow || 1.25) * h, s = r() < 0.06 ? 1.6 + r() * 0.8 : 0.45 + r() * 0.75; x.fillStyle = 'rgba(255,' + (238 + r() * 17 | 0) + ',' + (205 + r() * 50 | 0) + ',' + ((0.35 + r() * 0.6) * (o.a || 1)) + ')'; x.beginPath(); x.arc(sx + (o.x || 0), sy + (o.y || 0), s, 0, 7); x.fill(); if (s > 1.7) { x.strokeStyle = 'rgba(255,246,220,0.5)'; x.lineWidth = 0.6; x.beginPath(); x.moveTo(sx + (o.x || 0) - s * 2.6, sy + (o.y || 0)); x.lineTo(sx + (o.x || 0) + s * 2.6, sy + (o.y || 0)); x.moveTo(sx + (o.x || 0), sy + (o.y || 0) - s * 2.6); x.lineTo(sx + (o.x || 0), sy + (o.y || 0) + s * 2.6); x.stroke(); } } }
  A.stars = stars;
  // 夜空の水彩（上から下へ、色の帯を重ねる）
  function skyWash(x, x0, y0, w, h, cols, seed, o) {
    o = o || {}; var r = R(seed), i, n = cols.length, g = x.createLinearGradient(0, y0, 0, y0 + h); cols.forEach(function (c, k) { g.addColorStop(k / (n - 1), c); }); x.fillStyle = g; x.fillRect(x0, y0, w, h);
    for (i = 0; i < (o.blots || 46); i++) { var bx = x0 + r() * w, by = y0 + r() * h, k = Math.min(n - 1, Math.floor((by - y0) / h * n)); wc.blob(x, bx, by, w * (0.04 + r() * 0.1), h * (0.02 + r() * 0.06), { c: wc.shade(cols[k], (r() - 0.5) * 0.5), a: 0.13, n: 4, r: r, v: 0.5, d: 2 }); }
    wc.dots(x, x0 + w / 2, y0 + h / 2, w / 2, h / 2, o.gran || 500, 0.4, 1.3, [wc.shade(cols[0], -0.3), wc.shade(cols[n - 1], 0.2)], 0.12, r);
  }
  A.skyWash = skyWash;

  // ---------- 紙の世界（7 歳のミチの絵。960×540） ----------
  // 線: 「月の光に」の旋律の高さ（ド ド ド レ ミ レ ド ミ レ レ ド）。点の高さ＝音の高さ
  var MEL = [0, 0, 0, 2, 4, 2, 0, 4, 2, 2, 0], DUR = [1, 1, 1, 1, 2, 2, 1, 1, 1, 1, 4], MX = 196, BEAT = 40, BY = 356, SY = 13, BW = 17, BND = [];
  (function () { var x = MX, i; for (i = 0; i < DUR.length; i++) { x += DUR[i] * BEAT; BND.push(x); } })();
  A.X0 = 150; A.XS = 884;
  A.lineY = function (X) { var y = BY - MEL[0] * SY, i; for (i = 0; i < MEL.length - 1; i++) y -= (MEL[i + 1] - MEL[i]) * SY * K.smooth((X - BND[i] + BW) / (2 * BW)); return y + Math.sin(X * 0.029) * 1.8 + Math.sin(X * 0.083 + 1.3) * 0.9; };
  var lineY = A.lineY;
  function hillY(X) { return 302 + 9 * Math.sin(X * 0.0085 + 0.5) + 5 * Math.sin(X * 0.023 + 2) + 2 * Math.sin(X * 0.07); }
  function groundTop(X) { return X < A.X0 ? lineY(A.X0) : X > A.XS ? lineY(A.XS) : lineY(X); }
  var TREE = [262, 362], HOUSE = [648, 0];
  function paperBase(x, w, h) {
    var r = R(31), i; x.fillStyle = PAPER; x.fillRect(0, 0, w, h);
    for (i = 0; i < 46; i++) wc.blob(x, r() * w, r() * h, 40 + r() * 140, 30 + r() * 90, { c: i % 3 ? '#e7d8ba' : '#fbf5e6', a: 0.16, n: 4, r: r, v: 0.45, d: 2 });
    x.lineWidth = 0.5; for (i = 0; i < 700; i++) { x.strokeStyle = 'rgba(140,118,90,' + (0.04 + r() * 0.08) + ')'; var fx = r() * w, fy = r() * h, an = r() * 6.28, Ln = 3 + r() * 10; x.beginPath(); x.moveTo(fx, fy); x.quadraticCurveTo(fx + Math.cos(an + 0.6) * Ln * 0.5, fy + Math.sin(an + 0.6) * Ln * 0.5, fx + Math.cos(an) * Ln, fy + Math.sin(an) * Ln); x.stroke(); }
    for (i = 0; i < 3200; i++) { x.fillStyle = r() < 0.55 ? 'rgba(120,98,76,0.09)' : 'rgba(255,255,255,0.32)'; x.fillRect(r() * w, r() * h, 0.5 + r() * 0.8, 0.5 + r() * 0.8); }
    // 縁が少し焼けている
    var g = x.createLinearGradient(0, 0, 26, 0); g.addColorStop(0, 'rgba(176,146,104,0.28)'); g.addColorStop(1, 'rgba(176,146,104,0)'); x.fillStyle = g; x.fillRect(0, 0, 26, h); g = x.createLinearGradient(w, 0, w - 26, 0); g.addColorStop(0, 'rgba(176,146,104,0.28)'); g.addColorStop(1, 'rgba(176,146,104,0)'); x.fillStyle = g; x.fillRect(w - 26, 0, 26, h); g = x.createLinearGradient(0, 0, 0, 22); g.addColorStop(0, 'rgba(176,146,104,0.24)'); g.addColorStop(1, 'rgba(176,146,104,0)'); x.fillStyle = g; x.fillRect(0, 0, w, 22); g = x.createLinearGradient(0, h, 0, h - 22); g.addColorStop(0, 'rgba(176,146,104,0.24)'); g.addColorStop(1, 'rgba(176,146,104,0)'); x.fillStyle = g; x.fillRect(0, h - 22, w, 22);
  }
  // 鉛筆の下絵（未来）。塗った所の下にも残る
  function sketch(x, w, h) {
    var r = R(41), i, X;
    pencil(x, curve(hillY, 18, 942, 12), 1.1, 0.5, 3);
    pencil(x, curve(function (X) { return hillY(X) + 2; }, 40, 900, 16), 0.8, 0.25, 4);
    pencil(x, curve(groundTop, 16, 944, 10).map(function (p) { return [p[0], p[1] + 3]; }), 0.9, 0.35, 5);
    // 木
    var tx = TREE[0], ty = TREE[1]; pencil(x, seg([tx - 4, ty], [tx - 2, ty - 70], 8, 1.2, 2), 1.2, 0.6, 6); pencil(x, seg([tx + 5, ty], [tx + 3, ty - 66], 8, -1, 3), 1.1, 0.6, 7);
    var cr = []; for (i = 0; i <= 26; i++) { var an = i / 26 * 6.6, rr = 38 + 7 * Math.sin(an * 5) + (H(i, 4, 1) - 0.5) * 6; cr.push([tx + Math.cos(an) * rr * 1.2, ty - 98 + Math.sin(an) * rr]); } pencil(x, cr, 1.1, 0.55, 8);
    // 遠くの家
    var hx = HOUSE[0], hy = hillY(hx) + 3; pencil(x, [[hx - 17, hy], [hx - 17, hy - 20], [hx + 17, hy - 20], [hx + 17, hy]], 1, 0.6, 9); pencil(x, [[hx - 22, hy - 19], [hx, hy - 36], [hx + 22, hy - 19]], 1, 0.6, 10); pencil(x, [[hx - 5, hy - 13], [hx + 5, hy - 13], [hx + 5, hy - 5], [hx - 5, hy - 5], [hx - 5, hy - 13]], 0.8, 0.5, 11);
    // 草と陰
    for (X = 24; X < 936; X += 7 + r() * 9) { var y = groundTop(X) + 2; pencil(x, [[X, y], [X + (r() - 0.5) * 4, y - 5 - r() * 7]], 0.8, 0.45, 20 + X); }
    for (i = 0; i < 6; i++) { var bx = 60 + i * 150 + r() * 60, by = groundTop(bx) + 40 + r() * 80; hatch(x, wc.blobPts(bx, by, 40 + r() * 30, 14 + r() * 10, 8, r), 0.6, 4.5, 0.6, 0.22, 30 + i); }
    // 雲と星
    pencil(x, [[90, 150], [150, 140], [240, 146], [330, 136], [420, 146]], 1, 0.35, 12); pencil(x, [[560, 98], [640, 90], [740, 96], [820, 88]], 1, 0.3, 13);
    for (i = 0; i < 26; i++) { var sx = 30 + r() * 900, sy = 20 + Math.pow(r(), 1.3) * 230, s = 2 + r() * 3; pencil(x, [[sx - s, sy], [sx + s, sy]], 0.7, 0.5, 50 + i); pencil(x, [[sx, sy - s], [sx, sy + s]], 0.7, 0.5, 80 + i); }
    // 描きかけの補助線
    pencil(x, [[700, 470], [940, 452]], 0.6, 0.2, 14); pencil(x, [[620, 500], [930, 488]], 0.6, 0.18, 15);
  }
  // 水彩（過去）
  function paintSky(x, w, h) {
    var r = R(51), edge = []; var i;
    for (i = 0; i <= 40; i++) edge.push([14 + i * 23.3 + (H(i, 1, 51) - 0.5) * 4, 14 + (H(i, 2, 51) - 0.5) * 8]);
    var poly = edge.concat([[948, 200], [946, hillY(946) + 16], [14, hillY(14) + 16], [12, 200]]);
    x.save(); P(x, poly, true); x.clip();
    skyWash(x, 0, 0, w, 340, ['#1d2550', '#2b3670', '#46508c', '#7a6f9e', '#c0907f'], 52, { blots: 60, gran: 900 });
    // 雲
    wash(x, [[70, 156], [160, 136], [270, 142], [360, 128], [440, 146], [380, 160], [220, 166]], '#5a5f95', 0.5, r, { n: 10, v: 0.25 }); wash(x, [[540, 102], [650, 86], [760, 94], [840, 84], [800, 104], [640, 112]], '#55598f', 0.42, r, { n: 10, v: 0.25 });
    stars(x, 940, 250, 120, r, { x: 10, y: 12 });
    x.restore();
    // にじんだ縁
    x.strokeStyle = 'rgba(24,30,70,0.18)'; x.lineWidth = 1.4; P(x, edge); x.stroke();
  }
  function paintLand(x, w, h) {
    var r = R(61), i, X;
    // 遠い丘
    var hp = curve(hillY, 12, 948, 8); wash(x, hp.concat([[948, 390], [12, 390]]), '#2e3d5a', 0.88, r, { c2: '#3b4c66', n: 10, v: 0.08, base: 0.4 });
    // 家（灯がついている）
    var hx = HOUSE[0], hy = hillY(hx) + 3; wash(x, [[hx - 17, hy], [hx - 17, hy - 20], [hx + 17, hy - 20], [hx + 17, hy]], '#9b7b58', 0.9, r, { n: 6, v: 0.04, base: 0.6 }); wash(x, [[hx - 22, hy - 19], [hx, hy - 36], [hx + 22, hy - 19]], '#5a3436', 0.92, r, { n: 6, v: 0.05, base: 0.6 });
    wc.blob(x, hx, hy - 9, 20, 14, { c: '#f2c46a', a: 0.3, n: 5, r: r }); x.fillStyle = '#f6cf72'; x.fillRect(hx - 5, hy - 13, 10, 8);
    // 木
    var tx = TREE[0], ty = TREE[1]; wc.brush(x, [[tx, ty + 4], [tx + 1, ty - 40], [tx - 1, ty - 76]], { w0: 11, w1: 6, c: '#4a3428', a: 0.95, r: r });
    for (i = 0; i < 7; i++) wc.blob(x, tx + (r() - 0.5) * 70, ty - 100 + (r() - 0.5) * 46, 30 + r() * 14, 24 + r() * 10, { c: wc.shade('#2f4a3c', (r() - 0.5) * 0.4), a: 0.75, n: 7, r: r, edge: 0.14, base: 0.25 });
    wc.dots(x, tx, ty - 100, 50, 34, 40, 1, 2.6, ['#4d6b52', '#1f3328'], 0.5, r);
    // 地面（線の下）
    var top = curve(groundTop, 12, 948, 6), bot = [[948, 528], [12, 528]];
    wash(x, top.map(function (p) { return [p[0], p[1] + 2]; }).concat(bot), '#3d5340', 0.92, r, { c2: '#55663f', n: 12, v: 0.06, base: 0.5 });
    for (i = 0; i < 9; i++) { X = 30 + i * 104 + r() * 50; wc.blob(x, X, groundTop(X) + 60 + r() * 90, 60 + r() * 40, 22 + r() * 16, { c: i % 2 ? '#8a7a4a' : '#2c3d34', a: 0.32, n: 6, r: r, v: 0.3 }); }
    // 線のすぐ下の濃いにじみ
    wc.brush(x, top.map(function (p) { return [p[0], p[1] + 6]; }), { w0: 9, w1: 9, c: '#283a30', a: 0.42, r: r, rough: 0.4 });
    // 草
    for (X = 20; X < 940; X += 4 + r() * 6) { var y = groundTop(X) + 3, hh = 5 + r() * 10, a2 = (r() - 0.5) * 0.7; wc.brush(x, [[X, y], [X + Math.sin(a2) * hh * 0.5, y - hh * 0.6], [X + Math.sin(a2) * hh, y - hh]], { w0: 2.2, w1: 0.5, c: wc.shade('#4f6d45', (r() - 0.5) * 0.5), a: 0.85, r: r, rough: 0.1 }); }
    // 小さな花（黄・白・水色）
    for (i = 0; i < 26; i++) { X = 40 + r() * 880; var fy = groundTop(X) + 8 + r() * 40, fc = ['#f0d27a', '#f4efe2', '#9ec4e6'][i % 3]; x.fillStyle = wc.rgba(fc, 0.85); x.beginPath(); x.arc(X, fy, 1.4 + r() * 1.2, 0, 7); x.fill(); }
    // 縁のにじみ（塗り残しの白）
    x.save(); x.globalCompositeOperation = 'destination-out'; for (i = 0; i < 40; i++) { var ex = i < 20 ? (i % 2 ? 8 : 952) : 16 + r() * 930, ey = i < 20 ? 30 + r() * 480 : (i % 2 ? 6 : 534); wc.blob(x, ex, ey, 10 + r() * 12, 8 + r() * 10, { c: '#000', a: 0.9, n: 3, r: r }); } x.restore();
  }
  function redLine(x, w, h) {
    var pts = curve(lineY, A.X0, A.XS, 3); crayon(x, pts, 4.6, RED, 0.95, 11, '#f07a5c'); crayon(x, pts.map(function (p) { return [p[0], p[1] + 0.8]; }), 2.2, RED2, 0.5, 12);
    tooth(x, 0, 0, w, h, 0.42);
  }
  // 闇（はじめの夜）
  function darkness(x, w, h) { var r = R(71), i; x.fillStyle = '#0c0e21'; x.fillRect(0, 0, w, h); for (i = 0; i < 40; i++) wc.blob(x, r() * w, r() * h, 60 + r() * 160, 40 + r() * 100, { c: i % 2 ? '#191c3c' : '#06070f', a: 0.22, n: 4, r: r, v: 0.5, d: 2 }); wc.dots(x, w / 2, h / 2, w / 2, h / 2, 700, 0.4, 1.2, ['#24284e', '#04050c'], 0.18, r); }

  // ---------- 夜の机（真上から。紙は机の (0,0)-(960,540)） ----------
  var DX0 = -480, DY0 = -300, DW = 2080, DH = 1260;
  A.DESK = [DX0, DY0, DW, DH];
  function deskWood(x) {
    var r = R(81), i, j; x.fillStyle = '#5a3b2a'; x.fillRect(DX0, DY0, DW, DH);
    var seams = [-170, 170, 660, 980];
    for (i = 0; i < seams.length - 1; i++) { var y0 = seams[i], y1 = seams[i + 1]; wash(x, [[DX0, y0], [DX0 + DW, y0], [DX0 + DW, y1], [DX0, y1]], wc.shade('#6b4630', (r() - 0.5) * 0.25), 0.55, r, { n: 5, v: 0.02 }); }
    for (i = 0; i < 26; i++) wc.blob(x, DX0 + r() * DW, DY0 + r() * DH, 120 + r() * 200, 20 + r() * 30, { c: r() < 0.5 ? '#7a5238' : '#3f281c', a: 0.2, n: 4, r: r, v: 0.3 });
  }
  function deskGrain(x) {
    var r = R(82), i, j; x.lineCap = 'round';
    for (i = 0; i < 120; i++) { var y = DY0 + r() * DH, ph = r() * 6, amp = 2 + r() * 6, fr = 0.002 + r() * 0.004, col = r() < 0.6 ? 'rgba(40,24,16,' : 'rgba(150,104,70,'; x.strokeStyle = col + (0.12 + r() * 0.2) + ')'; x.lineWidth = 0.7 + r() * 1.6; x.beginPath(); for (j = 0; j <= 40; j++) { var X = DX0 + j / 40 * DW, Y = y + Math.sin(X * fr + ph) * amp + Math.sin(X * fr * 3.1 + ph) * amp * 0.3; if (j) x.lineTo(X, Y); else x.moveTo(X, Y); } x.stroke(); }
    // 節
    for (i = 0; i < 3; i++) { var kx = DX0 + 200 + r() * (DW - 400), ky = DY0 + 100 + r() * (DH - 200); for (j = 0; j < 5; j++) { x.strokeStyle = 'rgba(40,24,16,0.25)'; x.lineWidth = 1.2; x.beginPath(); x.ellipse(kx, ky, 14 + j * 9, 5 + j * 3, 0.02, 0, 7); x.stroke(); } }
    [-170, 170, 660, 980].forEach(function (y) { x.strokeStyle = 'rgba(22,12,8,0.55)'; x.lineWidth = 3; x.beginPath(); x.moveTo(DX0, y); x.lineTo(DX0 + DW, y + 3); x.stroke(); x.strokeStyle = 'rgba(160,112,76,0.25)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(DX0, y + 3); x.lineTo(DX0 + DW, y + 6); x.stroke(); });
  }
  function sheet(x, cx, cy, a, col, sh) { x.save(); x.translate(cx, cy); x.rotate(a); if (sh) { for (var k = 0; k < 5; k++) { x.fillStyle = 'rgba(10,6,4,' + (0.06) + ')'; x.fillRect(-480 + 6 - k * 2, -270 + 10 - k * 2, 960 + k * 4 + 6, 540 + k * 4 + 6); } } x.fillStyle = col; x.fillRect(-480, -270, 960, 540); x.strokeStyle = 'rgba(120,96,70,0.4)'; x.lineWidth = 1.2; x.strokeRect(-480, -270, 960, 540); x.restore(); }
  function deskThings(x) {
    var r = R(83), i;
    // 下に重なった紙
    sheet(x, 480 + 46, 270 + 40, 0.07, '#e9dfc8', true); sheet(x, 480 - 34, 270 + 58, -0.05, '#efe5cf', true);
    var w2 = R(84); x.save(); x.translate(480 + 46, 270 + 40); x.rotate(0.07); crayon(x, curve(function (X) { return 120 + Math.sin(X * 0.02) * 18; }, 300, 470, 5).map(function (p) { return [p[0], p[1] + 140]; }), 3, '#3a67ad', 0.5, 5); x.restore();
    // 紙の影
    for (i = 0; i < 6; i++) { x.fillStyle = 'rgba(8,4,2,0.07)'; x.fillRect(4 - i * 2.4 + 8, 6 - i * 2.4 + 12, 960 + i * 4.8, 540 + i * 4.8); }
    // マグカップの輪じみ
    x.save(); x.lineCap = 'round'; for (i = 0; i < 3; i++) { x.strokeStyle = 'rgba(70,38,20,' + (0.3 - i * 0.07) + ')'; x.lineWidth = 3 - i * 0.7; x.beginPath(); x.arc(1270 + i * 2, 70 - i, 74 - i * 3, 0.3 + i, 5.9 + i * 0.3); x.stroke(); } x.restore();
    // 鉛筆
    x.save(); x.translate(-200, 420); x.rotate(-0.42); x.fillStyle = '#e4b43c'; x.fillRect(-180, -9, 300, 18); x.fillStyle = '#c89128'; x.fillRect(-180, 3, 300, 6); x.fillStyle = '#f0d8a8'; P(x, [[120, -9], [160, 0], [120, 9]], true); x.fill(); x.fillStyle = '#3a3a44'; P(x, [[150, -2.5], [162, 0], [150, 2.5]], true); x.fill(); x.fillStyle = '#c9a0a6'; x.fillRect(-206, -9, 26, 18); x.fillStyle = '#a8a8b0'; x.fillRect(-184, -9, 6, 18); x.strokeStyle = 'rgba(40,24,10,0.6)'; x.lineWidth = 1.3; x.strokeRect(-206, -9, 326, 18); x.restore();
    // 削りかす
    for (i = 0; i < 14; i++) { x.save(); x.translate(-120 + r() * 90, 330 + r() * 40); x.rotate(r() * 6); x.fillStyle = r() < 0.5 ? 'rgba(228,180,60,0.8)' : 'rgba(240,220,180,0.8)'; x.beginPath(); x.ellipse(0, 0, 6 + r() * 5, 2 + r() * 2, 0, 0, 7); x.fill(); x.restore(); }
    // クレヨン（青・黄・緑・茶）。赤はない
    [['#3a67ad', 1050, 520, 0.28, 200], ['#e8b23a', 1090, 590, 0.12, 170], ['#4f8a4c', 1030, 660, -0.2, 120], ['#7a4a2e', 1160, 470, 0.55, 150]].forEach(function (q, k) { crayonStick(x, q[1], q[2], q[3], q[4], q[0], 90 + k); });
    // 灯りの台（左上。腕は上へ、見ている人の方へのびる）
    x.save(); x.translate(-330, -170); wash(x, wc.blobPts(0, 0, 120, 108, 18, R(85), 0.04), '#2c3a34', 0.95, R(86), { n: 6, v: 0.03, base: 0.8, edge: 0.4 }); x.strokeStyle = 'rgba(200,210,190,0.35)'; x.lineWidth = 5; x.beginPath(); x.arc(-10, -10, 92, 3.6, 5.2); x.stroke(); x.fillStyle = '#1b2420'; x.beginPath(); x.arc(20, 10, 24, 0, 7); x.fill(); wc.brush(x, [[20, 10], [80, -60], [150, -150], [210, -260]], { w0: 30, w1: 46, c: '#26302c', a: 0.95, r: R(87) }); x.restore();
    // 猫のしっぽ（右の端から）
    var tail = [[1660, 118], [1540, 148], [1420, 194], [1320, 260], [1252, 338], [1246, 410], [1290, 452], [1342, 446]], tr = R(88);
    wc.brush(x, tail, { w0: 72, w1: 30, c: '#9a8c80', a: 0.97, r: tr, rough: 0.1 });
    var tp = [], k2; for (i = 0; i < tail.length - 1; i++) for (k2 = 0; k2 < 6; k2++) { var f6 = k2 / 6; tp.push([lerp(tail[i][0], tail[i + 1][0], f6), lerp(tail[i][1], tail[i + 1][1], f6), (i + f6) / (tail.length - 1)]); }
    for (i = 3; i < tp.length - 2; i += 5) { var a0 = tp[i - 1], a1 = tp[i + 1], dx = a1[0] - a0[0], dy = a1[1] - a0[1], Ln = Math.hypot(dx, dy) || 1, ww = lerp(34, 14, tp[i][2]); wc.brush(x, [[tp[i][0] - dy / Ln * ww, tp[i][1] + dx / Ln * ww], [tp[i][0] + dx / Ln * 3, tp[i][1] + dy / Ln * 3], [tp[i][0] + dy / Ln * ww, tp[i][1] - dx / Ln * ww]], { w0: 13, w1: 8, c: '#4a4038', a: 0.62, r: tr }); }
    for (i = 0; i < tp.length - 1; i++) { var b0 = tp[i], b1 = tp[i + 1], ex = b1[0] - b0[0], ey = b1[1] - b0[1], El = Math.hypot(ex, ey) || 1, wv = lerp(36, 15, b0[2]); for (k2 = -1; k2 <= 1; k2 += 2) for (var m2 = 0; m2 < 3; m2++) { var fx = b0[0] - ey / El * wv * k2 + ex * m2 / 3, fy = b0[1] + ex / El * wv * k2 + ey * m2 / 3, fl2 = 4 + r() * 6; x.strokeStyle = r() < 0.6 ? 'rgba(196,184,170,0.55)' : 'rgba(70,60,54,0.45)'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(fx, fy); x.lineTo(fx - ey / El * fl2 * k2 + (r() - 0.5) * 3, fy + ex / El * fl2 * k2); x.stroke(); } }
    wc.blob(x, 1336, 444, 18, 12, { c: '#d6cabe', a: 0.7, n: 4, r: tr });
    // 消しかす
    crumbs(x, 1000, 380, 16, 40, 91);
  }
  function crayonStick(x, cx, cy, a, len, col, seed) { var r = R(seed); x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = 'rgba(8,4,2,0.3)'; x.fillRect(-len / 2 + 6, -11 + 10, len, 24); wash(x, [[-len / 2, -11], [len / 2 - 22, -11], [len / 2, -3], [len / 2, 3], [len / 2 - 22, 11], [-len / 2, 11]], col, 0.95, r, { n: 5, v: 0.02, base: 0.8, edge: 0.4 }); x.fillStyle = 'rgba(255,255,255,0.22)'; x.fillRect(-len / 2, -8, len - 26, 4); x.fillStyle = 'rgba(240,232,210,0.9)'; x.fillRect(-len / 2 + 22, -11, len * 0.5, 22); x.strokeStyle = wc.rgba(col, 0.9); x.lineWidth = 1.6; x.strokeRect(-len / 2 + 22, -11, len * 0.5, 22); for (var k = 0; k < 3; k++) { x.beginPath(); x.moveTo(-len / 2 + 30 + k * 18, -11); x.lineTo(-len / 2 + 34 + k * 18, 11); x.stroke(); } x.restore(); }
  function crumbs(x, cx, cy, n, sp, seed) { var r = R(seed), i; for (i = 0; i < n; i++) { var an = r() * 6.28, d = Math.pow(r(), 0.7) * sp; x.save(); x.translate(cx + Math.cos(an) * d, cy + Math.sin(an) * d * 0.7); x.rotate(r() * 6); var cr = 2 + r() * 3.4; x.fillStyle = r() < 0.5 ? 'rgba(214,190,192,0.9)' : 'rgba(186,168,172,0.9)'; x.beginPath(); x.ellipse(0, 0, cr, cr * (0.55 + r() * 0.35), 0, 0, 7); x.fill(); x.fillStyle = 'rgba(90,70,74,0.25)'; x.beginPath(); x.ellipse(0.6, cr * 0.3, cr * 0.8, cr * 0.3, 0, 0, 7); x.fill(); x.restore(); } }
  // 紙の上に乗るもの（緑のクレヨンの先、消しかす）
  function deskOver(x) { crumbs(x, 912, 506, 6, 16, 93); crayonStick(x, 1012, 560, -0.32, 170, '#2f6aa8', 94); }
  // 灯りの当たり方（かけ算で重ねる。小さく描いて広げる）
  function deskLight(x) { x.fillStyle = '#262842'; x.fillRect(DX0, DY0, DW, DH); var g = x.createRadialGradient(360, 210, 40, 380, 230, 1050); g.addColorStop(0, '#fff7ea'); g.addColorStop(0.28, '#fbecd2'); g.addColorStop(0.55, '#c8aa8c'); g.addColorStop(0.8, '#5c5470'); g.addColorStop(1, '#262842'); x.fillStyle = g; x.fillRect(DX0, DY0, DW, DH); var r = R(95), i; for (i = 0; i < 20; i++) wc.blob(x, DX0 + r() * DW, DY0 + r() * DH, 100 + r() * 200, 80 + r() * 150, { c: i % 2 ? '#e8cfae' : '#3a3654', a: 0.12, n: 3, r: r, v: 0.5 }); }

  // ---------- 部屋の窓（正面。窓の口は 300..660 × 64..392） ----------
  var WIN = A.WIN = [300, 64, 660, 392];
  function room(x, w, h) {
    var r = R(101), i;
    skyWash(x, 0, 0, w, h, ['#1f2138', '#272a45', '#2f2f4a', '#3b3248'], 102, { blots: 40, gran: 500 });
    // 下から灯りの暖かさ
    K.PAINT.soft(x, 90, 560, 420, 300, '#c88a58', 0.42); K.PAINT.soft(x, 160, 520, 240, 140, '#f0b878', 0.22);
    // カーテン
    curtain(x, 196, 300, 22, 452, '#3a4468', 103); curtain(x, 744, 838, 6, 452, '#3a4468', 104);
    // 窓の口をあける
    x.save(); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.fillRect(WIN[0], WIN[1], WIN[2] - WIN[0], WIN[3] - WIN[1]); x.restore();
    // 左のガラス（閉じている）: うすい青と、灯りの映りこみ
    x.fillStyle = 'rgba(70,90,140,0.16)'; x.fillRect(WIN[0], WIN[1], 174, WIN[3] - WIN[1]); x.fillStyle = 'rgba(255,200,140,0.10)'; x.fillRect(WIN[0], WIN[3] - 60, 174, 60);
    x.strokeStyle = 'rgba(230,236,255,0.16)'; x.lineWidth = 6; x.beginPath(); x.moveTo(330, 120); x.lineTo(380, 74); x.moveTo(340, 160); x.lineTo(420, 86); x.stroke();
    // 枠
    var fc = '#c8ad86', fs = '#8a6a4a';
    function bar(x0, y0, x1, y1) { wash(x, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], fc, 0.96, r, { n: 4, v: 0.01, base: 0.9 }); x.strokeStyle = 'rgba(60,40,26,0.8)'; x.lineWidth = 1.6; x.strokeRect(x0, y0, x1 - x0, y1 - y0); }
    bar(280, 44, 680, 64); bar(280, 392, 680, 412); bar(280, 44, 300, 412); bar(660, 44, 680, 412); bar(474, 64, 486, 392);
    x.fillStyle = wc.rgba(fs, 0.5); x.fillRect(300, 64, 174, 5); x.fillRect(300, 64, 5, 328);
    // 窓台
    wash(x, [[262, 410], [698, 410], [712, 428], [248, 428]], '#b89870', 0.95, r, { n: 4, v: 0.01, base: 0.9 }); x.fillStyle = 'rgba(40,26,16,0.5)'; x.fillRect(250, 428, 460, 6);
    // サボテンの鉢
    wash(x, [[318, 410], [352, 410], [348, 384], [322, 384]], '#a8583e', 0.95, r, { n: 4, v: 0.02, base: 0.9 }); wash(x, wc.blobPts(335, 366, 9, 20, 10, r, 0.1), '#3e6a4a', 0.95, r, { n: 4, v: 0.04, base: 0.9 }); wash(x, wc.blobPts(348, 372, 5, 9, 8, r, 0.1), '#3e6a4a', 0.95, r, { n: 4, v: 0.04 });
    // 開いた右の窓（こちらへ開いている）
    var sh = [[660, 64], [748, 34], [748, 424], [660, 392]]; x.fillStyle = 'rgba(70,90,140,0.22)'; P(x, sh, true); x.fill();
    x.strokeStyle = 'rgba(230,236,255,0.18)'; x.lineWidth = 5; x.beginPath(); x.moveTo(680, 140); x.lineTo(730, 80); x.stroke();
    x.save(); x.lineJoin = 'round'; x.strokeStyle = fc; x.lineWidth = 14; P(x, sh, true); x.stroke(); x.strokeStyle = 'rgba(60,40,26,0.8)'; x.lineWidth = 1.5; P(x, sh, true); x.stroke(); x.restore();
    // 机の端（いちばん下）
    wash(x, [[-10, 470], [970, 462], [970, 550], [-10, 550]], '#6b4630', 0.97, r, { n: 5, v: 0.01, base: 0.9 }); x.fillStyle = 'rgba(255,220,170,0.12)'; x.fillRect(0, 462, 960, 6);
    for (i = 0; i < 12; i++) { x.strokeStyle = 'rgba(40,24,16,0.25)'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, 480 + i * 6 + r() * 3); x.lineTo(960, 478 + i * 6 + r() * 3); x.stroke(); }
    // 紙の束とクレヨンの箱
    [[600, 488, -0.06], [640, 492, 0.08], [700, 486, -0.02]].forEach(function (q, k) { x.save(); x.translate(q[0], q[1]); x.rotate(q[2]); x.fillStyle = 'rgba(10,6,4,0.25)'; x.fillRect(-70 + 4, -14 + 5, 140, 28); x.fillStyle = k % 2 ? '#e9dfc8' : '#f3ead6'; x.fillRect(-70, -14, 140, 28); x.strokeStyle = 'rgba(120,96,70,0.45)'; x.lineWidth = 1; x.strokeRect(-70, -14, 140, 28); if (k === 1) { x.strokeStyle = 'rgba(216,64,44,0.7)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(-50, 4); x.quadraticCurveTo(-10, -6, 40, 2); x.stroke(); } x.restore(); });
    wash(x, [[240, 486], [372, 486], [366, 452], [246, 452]], '#d8a23c', 0.95, r, { n: 4, v: 0.02, base: 0.9 }); x.fillStyle = 'rgba(90,40,20,0.5)'; x.fillRect(256, 460, 100, 6); ['#3a67ad', '#4f8a4c', '#e8b23a', '#7a4a2e', '#f4efe2'].forEach(function (c, k) { x.fillStyle = c; x.fillRect(258 + k * 20, 440, 14, 14); });
    // 灯りの暖かい光（左下）
    K.PAINT.soft(x, 60, 530, 220, 90, '#ffd9a0', 0.2);
  }
  function curtain(x, x0, x1, y0, y1, c, seed) { var r = R(seed), i, n = 6; wash(x, [[x0, y0], [x1, y0], [x1 + 8, y1], [x0 - 10, y1]], c, 0.9, r, { n: 6, v: 0.04, base: 0.7 }); for (i = 0; i < n; i++) { var fx = x0 + (i + 0.5) / n * (x1 - x0); wc.brush(x, [[fx, y0], [fx + 3, (y0 + y1) / 2], [fx + (i - n / 2) * 2.4, y1]], { w0: 7, w1: 11, c: wc.shade(c, -0.4), a: 0.4, r: r }); wc.brush(x, [[fx + 9, y0], [fx + 12, (y0 + y1) / 2], [fx + 9 + (i - n / 2) * 2.4, y1]], { w0: 3, w1: 5, c: wc.shade(c, 0.3), a: 0.25, r: r }); } }

  // ---------- 窓の外の町（1600×900）は town2 ----------
  function roof(x, bx, by, bw, rh, c, r) { wash(x, [[bx, by], [bx + bw * 0.18, by - rh], [bx + bw * 0.82, by - rh], [bx + bw, by]], c, 0.97, r, { n: 4, v: 0.02, base: 0.9 }); }

  // ---------- 海の夜空（ロケットと老人。1300×900） ----------
  var SKY = A.SKY = { w: 1300, h: 900, hor: 600 };
  function sky(x, w, h) {
    var r = R(121), i;
    skyWash(x, 0, 0, w, SKY.hor + 4, ['#0b0f27', '#141a3d', '#1f2753', '#353a6a', '#6a5776', '#a0705e'], 122, { blots: 80, gran: 1400 });
    stars(x, w, SKY.hor - 40, 520, r, { pow: 1.45 });
    // うすい雲
    for (i = 0; i < 9; i++) { var cy = 200 + r() * 330, cx = r() * w, cw = 160 + r() * 260; wash(x, [[cx - cw, cy], [cx - cw * 0.4, cy - 8 - r() * 8], [cx + cw * 0.5, cy - 6], [cx + cw, cy + 2], [cx, cy + 9]], i % 2 ? '#3a3f70' : '#4a4676', 0.3, r, { n: 6, v: 0.3 }); }
    // 海
    skyWash(x, 0, SKY.hor, w, h - SKY.hor, ['#2a2a50', '#171a34', '#0c0e1f'], 123, { blots: 30, gran: 500 });
    for (i = 0; i < 140; i++) { var yy = SKY.hor + 6 + Math.pow(r(), 1.6) * (h - SKY.hor), xx = r() * w, ll = 10 + r() * 50 * (1 + (yy - SKY.hor) / 200); x.strokeStyle = 'rgba(150,150,200,' + (0.08 + r() * 0.12) + ')'; x.lineWidth = 0.8 + r(); x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx + ll, yy + (r() - 0.5)); x.stroke(); }
    // 遠い岸と小さな明かり、発射台
    var cp = curve(function (X) { return SKY.hor - 6 - 10 * Math.max(0, Math.sin(X * 0.006)) - 4 * Math.sin(X * 0.03); }, 0, 760, 8); wash(x, cp.concat([[760, SKY.hor + 3], [0, SKY.hor + 3]]), '#11132a', 0.97, r, { n: 5, v: 0.03, base: 0.9 });
    for (i = 0; i < 26; i++) { x.fillStyle = 'rgba(250,210,140,' + (0.4 + r() * 0.5) + ')'; x.fillRect(20 + r() * 700, SKY.hor - 4 - r() * 6, 1.6, 1.6); }
    wc.ink(x, [[366, SKY.hor - 2], [368, SKY.hor - 40]], 3, '#0b0c1c', 0.95, r); wc.ink(x, [[374, SKY.hor - 2], [376, SKY.hor - 34]], 2, '#0b0c1c', 0.9, r);
  }
  // 丘（老人が立つ）。画面の座標で -170..1130 × 380..640
  function hill(x, w, h) {
    var r = R(131), i, X;
    var top = curve(function (X) { return 470 - 26 * Math.exp(-Math.pow((X - 620) / 420, 2)) + 6 * Math.sin(X * 0.011) + 3 * Math.sin(X * 0.05); }, -170, 1130, 8);
    wash(x, top.concat([[1130, 640], [-170, 640]]), '#0e1418', 0.98, r, { c2: '#141c1c', n: 8, v: 0.03, base: 0.9 });
    // ふちの光（空の明るさ）
    wc.brush(x, top.map(function (p) { return [p[0], p[1] + 1.5]; }), { w0: 2.4, w1: 2.4, c: '#5a6a8a', a: 0.5, r: r, rough: 0.5 });
    for (X = -160; X < 1120; X += 3 + r() * 5) { var y = A.hillTop(X) + 2, hh = 6 + r() * 16, a2 = (r() - 0.35) * 0.9; wc.brush(x, [[X, y], [X + Math.sin(a2) * hh * 0.5, y - hh * 0.6], [X + Math.sin(a2) * hh, y - hh]], { w0: 2.6, w1: 0.4, c: r() < 0.3 ? '#2a3640' : '#0f1618', a: 0.95, r: r, rough: 0.1 }); }
    for (i = 0; i < 18; i++) { X = -100 + r() * 1200; var fy = A.hillTop(X) - 4 - r() * 10; x.fillStyle = 'rgba(190,200,230,0.55)'; x.beginPath(); x.arc(X, fy, 1.3 + r(), 0, 7); x.fill(); }
  }
  A.hillTop = function (X) { return 470 - 26 * Math.exp(-Math.pow((X - 620) / 420, 2)) + 6 * Math.sin(X * 0.011) + 3 * Math.sin(X * 0.05); };

  // ---------- 老人（ミチ、七十歳）の背中。足もとが (0,0)、高さ約 200 ----------
  var COAT = '#33456f', COAT2 = '#24324f', HAIR = '#c4c1cc', HAIR2 = '#8f8b9c';
  function elderBody(x) {
    var r = R(141);
    x.translate(130, 230);
    // 脚と靴
    wc.ink(x, [[-14, -40], [-15, -6]], 10, '#26232e', 0.97, r); wc.ink(x, [[13, -40], [14, -6]], 10, '#26232e', 0.97, r);
    wash(x, wc.blobPts(-16, -3, 13, 6, 10, r, 0.1), '#3a2c26', 0.97, r, { n: 4, v: 0.03, base: 0.9 }); wash(x, wc.blobPts(16, -3, 13, 6, 10, r, 0.1), '#3a2c26', 0.97, r, { n: 4, v: 0.03, base: 0.9 });
    // 長い外套（背中。肩が少し丸い）
    var coat = [[-30, -150], [-38, -140], [-44, -110], [-48, -70], [-54, -36], [-40, -30], [0, -27], [40, -30], [54, -36], [48, -70], [44, -110], [38, -140], [30, -150], [0, -156]];
    wash(x, coat, COAT, 0.97, r, { c2: COAT2, n: 10, v: 0.03, base: 0.9, edge: 0.5, ec: '#141c30' });
    // しわと縫い目
    wc.brush(x, [[0, -150], [1, -100], [-1, -30]], { w0: 2, w1: 2, c: '#1a2440', a: 0.55, r: r }); wc.brush(x, [[-22, -120], [-30, -70], [-36, -34]], { w0: 3, w1: 5, c: '#1a2440', a: 0.35, r: r }); wc.brush(x, [[24, -116], [32, -70], [38, -34]], { w0: 3, w1: 5, c: '#1a2440', a: 0.35, r: r });
    wc.blob(x, -26, -120, 16, 30, { c: '#506592', a: 0.3, n: 4, r: r });
    hatch(x, coat, 1.1, 5, 0.7, 0.16, 142, '#0c1020');
    x.save(); P(x, coat, true); x.clip(); wc.blob(x, -46, -58, 22, 42, { c: '#d89a5a', a: 0.4, n: 5, r: r }); wc.blob(x, -40, -36, 30, 12, { c: '#e8aa66', a: 0.3, n: 4, r: r }); x.restore();
    x.strokeStyle = 'rgba(150,172,226,0.5)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(31, -150); x.quadraticCurveTo(47, -100, 54, -38); x.stroke();
    // 左の腕（灯りを持って、下へ）
    wash(x, [[-38, -142], [-50, -120], [-54, -84], [-50, -70], [-40, -72], [-38, -110]], COAT2, 0.97, r, { n: 5, v: 0.03, base: 0.9, edge: 0.4, ec: '#141c30' });
    x.fillStyle = '#e8c9ae'; x.beginPath(); x.ellipse(-49, -66, 6, 7, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(60,40,30,0.5)'; x.lineWidth = 1; x.stroke();
    // 頭（灰色のおかっぱ。うしろから）
    x.save(); x.translate(0, -176);
    var hp = [[-26, 8], [-27, -10], [-21, -26], [-7, -33], [8, -33], [22, -26], [27, -10], [26, 8], [19, 17], [0, 20], [-19, 17]];
    wash(x, hp, '#9d9aaa', 0.97, r, { c2: '#b3b0be', n: 8, v: 0.03, base: 0.9, edge: 0.45, ec: '#5e5a6c' });
    x.save(); P(x, hp, true); x.clip();
    wc.blob(x, 3, -25, 22, 10, { c: '#dcdae4', a: 0.5, n: 5, r: r, v: 0.3 }); wc.blob(x, 0, 15, 28, 8, { c: '#55516a', a: 0.55, n: 5, r: r, v: 0.3 });
    for (var i = 0; i < 9; i++) { var hx = -20 + i * 5; x.strokeStyle = wc.rgba(i % 2 ? '#6e6a7e' : '#e6e4ec', 0.3); x.lineWidth = 1; x.beginPath(); x.moveTo(hx * 0.45, -30); x.quadraticCurveTo(hx * 1.05, -8, hx, 16 - Math.abs(hx) * 0.2); x.stroke(); }
    x.restore();
    x.strokeStyle = 'rgba(205,214,244,0.55)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(19, -28); x.quadraticCurveTo(28, -13, 26, 6); x.stroke();
    x.restore();
  }
  // 襟巻きを首に巻いた所（襟巻きの尾は op.js が物理で動かす）
  A.elderCollar = function (x, cx, cy, s) { x.save(); x.translate(cx, cy); x.scale(s, s); x.fillStyle = RED; x.strokeStyle = RED2; x.lineWidth = 1.6; x.beginPath(); x.moveTo(-30, -158); x.quadraticCurveTo(0, -170, 30, -158); x.quadraticCurveTo(34, -146, 28, -138); x.quadraticCurveTo(0, -146, -28, -138); x.quadraticCurveTo(-34, -146, -30, -158); x.closePath(); x.fill(); x.stroke(); x.strokeStyle = 'rgba(242,116,90,0.7)'; x.lineWidth = 2; x.beginPath(); x.moveTo(-22, -156); x.quadraticCurveTo(0, -164, 22, -156); x.stroke(); x.strokeStyle = 'rgba(120,20,14,0.5)'; x.lineWidth = 1; for (var i = 0; i < 6; i++) { x.beginPath(); x.moveTo(-24 + i * 9, -150); x.lineTo(-22 + i * 9, -141); x.stroke(); } x.restore(); };
  A.ELDER = { ax: 130, ay: 230 };
  // 右の腕（ゆっくり上がって、小さく手をふる）。k: 0〜1
  var SKIN = '#e8c9ae';
  A.elderArm = function (x, cx, cy, s, k, t, b) {
    // 肩（外套の肩の丸み）→ ひじ → 手。角度は真下を 0、外（右）へ回すほど大きい。上げきると二の腕は横より少し上、前腕はほぼ真上で、手を小さくふる
    x.save(); x.translate(cx, cy); x.scale(s, s); var sh = [32, -146], wv = k > 0.85 ? Math.sin(t * 7) * 0.2 * (k - 0.85) / 0.15 : 0, a1 = lerp(0.14, 1.95, k), L1 = 34, L2 = 31, j = function (i) { return (K.hash(i, b, 19) - 0.5) * 1.2; };
    var el = [sh[0] + Math.sin(a1) * L1, sh[1] + Math.cos(a1) * L1], fa = lerp(0.06, 2.95, k) + wv, hd = [el[0] + Math.sin(fa) * L2, el[1] + Math.cos(fa) * L2];
    x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#141c30'; x.lineWidth = 17; x.beginPath(); x.moveTo(sh[0], sh[1]); x.lineTo(el[0] + j(1), el[1] + j(2)); x.lineTo(hd[0] + j(3), hd[1] + j(4)); x.stroke(); x.strokeStyle = COAT2; x.lineWidth = 14; x.stroke();
    x.fillStyle = SKIN; x.beginPath(); x.ellipse(hd[0] + j(5), hd[1] + j(6) + (k > 0.5 ? -3 : 3), 6, 7, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(60,40,30,0.5)'; x.lineWidth = 1; x.stroke();
    x.restore();
  };
  // 手さげの灯り
  A.lantern = function (x, cx, cy, s, t, b) { x.save(); x.translate(cx, cy); x.scale(s, s); var j = (K.hash(1, b, 23) - 0.5) * 0.8; x.strokeStyle = '#1a1a22'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(-7, -2); x.quadraticCurveTo(0, -16, 7, -2); x.stroke(); x.fillStyle = '#26262e'; x.fillRect(-9, -2, 18, 4); x.fillRect(-10, 24, 20, 4); x.fillStyle = 'rgba(255,214,140,0.92)'; x.fillRect(-7, 2, 14, 22); var f = 0.5 + 0.5 * Math.sin(t * 9 + Math.sin(t * 3.3) * 2); x.fillStyle = '#fff0c4'; x.beginPath(); x.ellipse(j, 15, 2.6, 5 + f * 1.6, 0, 0, 7); x.fill(); x.strokeStyle = '#1a1a22'; x.lineWidth = 1.4; x.strokeRect(-7, 2, 14, 22); x.beginPath(); x.moveTo(0, 2); x.lineTo(0, 24); x.stroke(); x.restore(); };

  // ---------- 机の上の紙の束と、新しい白い紙（OP の 8・9。机の座標） ----------
  // 束のいちばん上（老人の絵）は top。その下に何十枚もの絵がずれて重なり、どの絵の赤い線も紙の右の端まで描いてある。
  // 束からはみ出た線は机の上で一本にまとまり、右の白い紙（blank）の上で点になる。dl＝白い紙の中の点の位置（最後にその紙が画面いっぱいになった時、点が次の夜（二夜）の「いま」の点 (700,350) に来る）
  var TB = A.TABLE = { x0: -720, y0: -460, w: 2860, h: 1500, top: { c: [480, 270], r: -0.03, w: 1000, h: 580 }, blank: { c: [1520, 300], r: 0.022, w: 560, h: 315 }, sheets: [], exits: [], M: [1175, 332] };
  (function () {
    var i, j, N = 24, b = TB.blank; b.zf = 960 / b.w * 1.03; b.dl = [220 / b.zf, 80 / b.zf];
    function pose(s, u, v) { var co = Math.cos(s.r), si = Math.sin(s.r); return [s.c[0] + u * co - v * si, s.c[1] + u * si + v * co]; }
    for (i = 1; i <= N; i++) { var out = i % 3 === 0 ? 14 + 12 * H(i, 9, 81) : 0; TB.sheets.push({ c: [480 + 0.6 * i + (H(i, 1, 81) - 0.5) * 24 + out, 270 + 1.3 * i + (H(i, 2, 81) - 0.5) * 22], r: -0.03 + (H(i, 3, 81) - 0.5) * 0.05, w: 1000, h: 580, ey: -150 + 330 * ((i * 7) % N) / (N - 1) + (H(i, 4, 81) - 0.5) * 10, age: i / N, tone: H(i, 5, 81), band: Math.floor(H(i, 6, 81) * 4), k: i }); }
    TB.pose = pose; TB.D = pose(b, b.dl[0], b.dl[1]);
    // 束のどの絵の線も紙の右の端まで描いてあり、紙と紙の間から出て、机の上で M に集まる（線の出だしは上の紙の下。束より先に描く）
    var M = TB.M;
    TB.sheets.forEach(function (s, n) { if (n % 2 && n !== 23) return; var a = pose(s, s.w / 2 - 70, s.ey), e = pose(s, s.w / 2 + 2, s.ey), k = TB.exits.length, c1 = [e[0] + 40 + 14 * H(k, 1, 83), e[1] + (H(k, 2, 83) - 0.5) * 24], c2 = [M[0] - 56, M[1] + (e[1] - M[1]) * 0.22], q = [a, [lerp(a[0], e[0], 0.5), lerp(a[1], e[1], 0.5) + 2], e], i2; for (i2 = 1; i2 <= 16; i2++) { var t = i2 / 16, u = 1 - t; q.push([u * u * u * e[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * M[0], u * u * u * e[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * M[1]]); } TB.exits.push({ path: q, n: n }); });
    // まとまった一本の線: M から白い紙の左の端をこえて、点まで（紙の上では、遊びの線のようにゆるい坂）
    var D = TB.D, pts = [], X, L = pose(b, -b.w / 2 - 24, b.dl[1] + 20);
    for (X = M[0]; X < L[0]; X += 7) { var f = (X - M[0]) / (L[0] - M[0]); pts.push([X, lerp(M[1], L[1], f) + 7 * Math.sin(f * 3.1416)]); }
    for (j = 0; j <= 56; j++) { var u = -b.w / 2 - 24 + (b.dl[0] + b.w / 2 + 24) * j / 56, e = j / 56, v = b.dl[1] + 20 * (1 - K.smooth(e)) - 26 * Math.sin(e * 3.1416 * 1.5) * (1 - e) * 0.8 + 7 * Math.sin(e * 9) * (1 - e); pts.push(pose(b, u, v)); }
    pts[pts.length - 1] = D.slice(); TB.main = pts;
  })();
  function tableWood(x) {
    var r = R(811), i, X0 = TB.x0, Y0 = TB.y0, W = TB.w, Hh = TB.h, ys = [Y0], y; x.fillStyle = '#5a3b2a'; x.fillRect(X0, Y0, W, Hh);
    for (y = Y0 + 150 + r() * 60; y < Y0 + Hh - 120; y += 300 + r() * 110) ys.push(y); ys.push(Y0 + Hh); TB.seams = ys.slice(1, -1);
    for (i = 0; i < ys.length - 1; i++) wash(x, [[X0, ys[i]], [X0 + W, ys[i]], [X0 + W, ys[i + 1]], [X0, ys[i + 1]]], wc.shade('#6b4630', (r() - 0.5) * 0.25), 0.55, r, { n: 5, v: 0.02 });
    for (i = 0; i < 44; i++) wc.blob(x, X0 + r() * W, Y0 + r() * Hh, 130 + r() * 230, 20 + r() * 34, { c: r() < 0.5 ? '#7a5238' : '#3f281c', a: 0.2, n: 4, r: r, v: 0.3 });
  }
  function tableGrain(x) {
    var r = R(812), i, j, X0 = TB.x0, Y0 = TB.y0, W = TB.w, Hh = TB.h; x.lineCap = 'round';
    for (i = 0; i < 190; i++) { var y = Y0 + r() * Hh, ph = r() * 6, amp = 2 + r() * 6, fr = 0.002 + r() * 0.004, col = r() < 0.6 ? 'rgba(40,24,16,' : 'rgba(150,104,70,'; x.strokeStyle = col + (0.12 + r() * 0.2) + ')'; x.lineWidth = 0.8 + r() * 1.8; x.beginPath(); for (j = 0; j <= 50; j++) { var X = X0 + j / 50 * W, Y = y + Math.sin(X * fr + ph) * amp + Math.sin(X * fr * 3.1 + ph) * amp * 0.3; if (j) x.lineTo(X, Y); else x.moveTo(X, Y); } x.stroke(); }
    for (i = 0; i < 4; i++) { var kx = X0 + 300 + r() * (W - 600), ky = Y0 + 200 + r() * (Hh - 400); for (j = 0; j < 5; j++) { x.strokeStyle = 'rgba(40,24,16,0.25)'; x.lineWidth = 1.3; x.beginPath(); x.ellipse(kx, ky, 14 + j * 9, 5 + j * 3, 0.02, 0, 7); x.stroke(); } }
    (TB.seams || []).forEach(function (y) { x.strokeStyle = 'rgba(22,12,8,0.55)'; x.lineWidth = 3.4; x.beginPath(); x.moveTo(X0, y); x.lineTo(X0 + W, y + 4); x.stroke(); x.strokeStyle = 'rgba(160,112,76,0.25)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(X0, y + 3.4); x.lineTo(X0 + W, y + 7); x.stroke(); });
  }
  function tableThings(x) {
    var r = R(813), i;
    // 束の下の影（紙の重なりの厚み）
    wash(x, [[-34, -22], [1060, -30], [1078, 652], [-24, 646]], '#1a0e06', 0.32, r, { n: 8, v: 0.1 }); wash(x, [[-14, -6], [1046, -12], [1058, 630], [-6, 626]], '#1a0e06', 0.3, r, { n: 5, v: 0.05 });
    // ランプの台（上。腕は画面の外へ）と、灯りの輪じみ
    x.save(); x.translate(1110, -330); wash(x, wc.blobPts(0, 0, 130, 116, 18, R(814), 0.04), '#2c3a34', 0.95, R(815), { n: 6, v: 0.03, base: 0.8, edge: 0.4 }); x.strokeStyle = 'rgba(200,210,190,0.3)'; x.lineWidth = 5; x.beginPath(); x.arc(-10, 12, 98, 0.4, 2.2); x.stroke(); wc.brush(x, [[10, 0], [-40, -60], [-120, -150]], { w0: 30, w1: 40, c: '#26302c', a: 0.95, r: R(816) }); x.restore();
    x.save(); x.lineCap = 'round'; for (i = 0; i < 3; i++) { x.strokeStyle = 'rgba(70,38,20,' + (0.3 - i * 0.07) + ')'; x.lineWidth = 3 - i * 0.7; x.beginPath(); x.arc(1950 + i * 2, 760 - i, 78 - i * 3, 0.3 + i, 5.9 + i * 0.3); x.stroke(); } x.restore();
    // クレヨン（青・黄・緑・茶）と鉛筆と削りかす。赤はない
    [['#3a67ad', 120, 790, 0.18, 200], ['#e8b23a', 300, 830, -0.1, 170], ['#4f8a4c', 1330, 640, 0.42, 130], ['#7a4a2e', 1240, 700, -0.3, 150]].forEach(function (q, k) { crayonStick(x, q[1], q[2], q[3], q[4], q[0], 820 + k); });
    x.save(); x.translate(-330, 520); x.rotate(-0.42); x.fillStyle = '#e4b43c'; x.fillRect(-180, -9, 300, 18); x.fillStyle = '#c89128'; x.fillRect(-180, 3, 300, 6); x.fillStyle = '#f0d8a8'; P(x, [[120, -9], [160, 0], [120, 9]], true); x.fill(); x.fillStyle = '#3a3a44'; P(x, [[150, -2.5], [162, 0], [150, 2.5]], true); x.fill(); x.strokeStyle = 'rgba(40,24,10,0.6)'; x.lineWidth = 1.3; x.strokeRect(-180, -9, 300, 18); x.restore();
    for (i = 0; i < 14; i++) { x.save(); x.translate(-230 + r() * 90, 430 + r() * 40); x.rotate(r() * 6); x.fillStyle = r() < 0.5 ? 'rgba(228,180,60,0.8)' : 'rgba(240,220,180,0.8)'; x.beginPath(); x.ellipse(0, 0, 6 + r() * 5, 2 + r() * 2, 0, 0, 7); x.fill(); x.restore(); }
    crumbs(x, 1420, 720, 14, 40, 817);
  }
  // 灯り（かけ算で重ねる）: ランプは上。束と白い紙の両方にとどく
  function tableLight(x) {
    var X0 = TB.x0, Y0 = TB.y0, W = TB.w, Hh = TB.h, g = x.createRadialGradient(1020, 60, 40, 1020, 120, 1500), r = R(818), i; x.fillStyle = '#262842'; x.fillRect(X0, Y0, W, Hh);
    g.addColorStop(0, '#fff7ea'); g.addColorStop(0.3, '#fbecd2'); g.addColorStop(0.58, '#c8aa8c'); g.addColorStop(0.82, '#5c5470'); g.addColorStop(1, '#262842'); x.fillStyle = g; x.fillRect(X0, Y0, W, Hh);
    K.PAINT.soft(x, 1520, 300, 480, 300, '#fff6e8', 0.55);
    for (i = 0; i < 22; i++) wc.blob(x, X0 + r() * W, Y0 + r() * Hh, 120 + r() * 220, 90 + r() * 160, { c: i % 2 ? '#e8cfae' : '#3a3654', a: 0.12, n: 3, r: r, v: 0.5 });
  }
  // 束の一枚（古い絵ほど黄ばむ）。見えるのは、はみ出た端だけ
  function pileSheet(x, s) {
    var r = R(900 + s.k), w = s.w, h = s.h, k, col = wc.mix('#f2e9d4', '#d6c29a', s.age * 0.55 + s.tone * 0.25);
    x.save(); x.translate(s.c[0], s.c[1]); x.rotate(s.r);
    x.fillStyle = 'rgba(24,12,4,0.10)'; x.fillRect(-w / 2 + 2.4, -h / 2 + 4, w, h); x.fillStyle = 'rgba(24,12,4,0.18)'; x.fillRect(-w / 2 + 0.7, -h / 2 + 1.5, w, h);
    x.fillStyle = wc.rgba(col, 1); x.fillRect(-w / 2, -h / 2, w, h); x.save(); x.beginPath(); x.rect(-w / 2, -h / 2, w, h); x.clip();
    for (k = 0; k < 2; k++) wc.blob(x, (r() - 0.5) * w * 0.9, (r() - 0.5) * h * 0.9, 120 + r() * 160, 60 + r() * 90, { c: r() < 0.5 ? '#e0cfac' : '#fbf5e6', a: 0.14, n: 3, r: r, v: 0.4, d: 2 });
    for (k = 0; k < 70; k++) { x.fillStyle = r() < 0.6 ? 'rgba(120,98,76,0.12)' : 'rgba(255,255,255,0.3)'; x.fillRect((r() - 0.5) * w, (r() - 0.5) * h, 0.8 + r(), 0.8 + r()); }
    // 絵の具が紙の端までのびた所（夜の空・草・夕焼け）
    if (s.band === 1) wash(x, [[-w / 2 + 4, -h / 2 + 3], [w / 2 - 3, -h / 2 + 4], [w / 2 - 6, -h / 2 + 46 + r() * 20], [-w / 2 + 5, -h / 2 + 40 + r() * 24]], '#2b3670', 0.6, r, { n: 5, v: 0.12 });
    if (s.band === 2) wash(x, [[-w / 2 + 5, h / 2 - 50 - r() * 20], [w / 2 - 4, h / 2 - 44 - r() * 20], [w / 2 - 4, h / 2 - 4], [-w / 2 + 4, h / 2 - 3]], '#5d7a3e', 0.6, r, { n: 5, v: 0.12 });
    if (s.band === 3) wash(x, [[-w / 2 + 4, -h / 2 + 3], [w / 2 - 3, -h / 2 + 4], [w / 2 - 4, -h / 2 + 38], [-w / 2 + 5, -h / 2 + 30]], '#c0907f', 0.55, r, { n: 5, v: 0.12 });
    if (s.band === 1 || s.band === 3) stars(x, w - 20, 40, 10, r, { x: -w / 2 + 10, y: -h / 2 + 4 });
    pencil(x, [[w / 2 - 90, h / 2 - 26], [w / 2 - 24, h / 2 - 31]], 0.9, 0.35, 910 + s.k); pencil(x, [[-w / 2 + 20, h / 2 - 18 - r() * 10], [-w / 2 + 70, h / 2 - 22]], 0.9, 0.3, 940 + s.k);
    // 赤い線の終わり（どの絵も、紙の右の端まで）
    crayon(x, [[w / 2 - 150, s.ey + 8 * Math.sin(s.k)], [w / 2 - 100, s.ey - 5], [w / 2 - 50, s.ey + 4], [w / 2 + 4, s.ey]], 6.2, RED, 0.92, 30 + s.k, '#f07a5c'); x.restore();
    x.strokeStyle = 'rgba(92,68,44,0.45)'; x.lineWidth = 1.1; x.strokeRect(-w / 2, -h / 2, w, h);
    x.strokeStyle = 'rgba(255,250,236,0.45)'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(-w / 2 + 1, -h / 2 + 1.2); x.lineTo(w / 2 - 1, -h / 2 + 1.2); x.stroke();
    // 角が少しそっている
    if (H(s.k, 7, 81) < 0.4) { var g = x.createLinearGradient(w / 2 - 50, h / 2 - 50, w / 2, h / 2); g.addColorStop(0, 'rgba(255,250,236,0)'); g.addColorStop(1, 'rgba(255,250,236,0.4)'); x.fillStyle = g; P(x, [[w / 2 - 70, h / 2], [w / 2, h / 2 - 46], [w / 2, h / 2]], true); x.fill(); }
    x.restore();
  }
  function pileRange(a, b) { return function (x) { for (var i = a; i >= b; i--) pileSheet(x, TB.sheets[i - 1]); }; }
  // 新しい白い紙（遊びの紙と同じ色と方眼）。点から右は、夜の景色の鉛筆の下絵
  function blankSheet(x) {
    var r = R(951), b = TB.blank, w = b.w, h = b.h, i, X, pc = (K.THEMES && K.THEMES.blank && K.THEMES.blank.pal && K.THEMES.blank.pal.paper) || '#f6efdd';
    x.fillStyle = 'rgba(20,10,4,0.14)'; x.fillRect(-w / 2 + 8, -h / 2 + 11, w, h); x.fillStyle = 'rgba(20,10,4,0.2)'; x.fillRect(-w / 2 + 2.5, -h / 2 + 4, w, h);
    x.fillStyle = pc; x.fillRect(-w / 2, -h / 2, w, h);
    x.save(); x.beginPath(); x.rect(-w / 2, -h / 2, w, h); x.clip();
    for (i = 0; i < 10; i++) wc.blob(x, (r() - 0.5) * w, (r() - 0.5) * h, 60 + r() * 120, 40 + r() * 70, { c: i % 3 ? '#ece2c8' : '#fdf8ec', a: 0.14, n: 4, r: r, v: 0.45, d: 2 });
    for (i = 0; i < 900; i++) { x.fillStyle = r() < 0.55 ? 'rgba(120,98,76,0.1)' : 'rgba(255,255,255,0.3)'; x.fillRect((r() - 0.5) * w, (r() - 0.5) * h, 0.5 + r() * 0.7, 0.5 + r() * 0.7); }
    var gs = 28 / b.zf; x.lineWidth = 0.7; for (X = -w / 2 + gs * 0.5, i = 0; X < w / 2; X += gs, i++) { x.strokeStyle = 'rgba(127,162,204,' + (i % 5 === 2 ? 0.3 : 0.17) + ')'; x.beginPath(); x.moveTo(X, -h / 2); x.lineTo(X, h / 2); x.stroke(); }
    for (X = -h / 2 + gs * 0.4, i = 0; X < h / 2; X += gs, i++) { x.strokeStyle = 'rgba(127,162,204,' + (i % 5 === 2 ? 0.3 : 0.17) + ')'; x.beginPath(); x.moveTo(-w / 2, X); x.lineTo(w / 2, X); x.stroke(); }
    x.restore();
    x.strokeStyle = 'rgba(120,96,70,0.45)'; x.lineWidth = 1; x.strokeRect(-w / 2, -h / 2, w, h); x.strokeStyle = 'rgba(255,252,240,0.6)'; x.beginPath(); x.moveTo(-w / 2 + 1, -h / 2 + 1); x.lineTo(w / 2 - 1, -h / 2 + 1); x.stroke();
  }
  // 白い紙の鉛筆の下絵。点から右が未来＝次の夜（二夜「斜面」: のぼり坂・糸杉・丸い木・斜めの塔）、左は一夜の景色（塗られていく過去の下にも残る）
  function blankSketch(x) {
    var b = TB.blank, d = b.dl, gy = d[1] + 4, w = b.w, hw = w / 2, r = R(952), i, X;
    function gr(X) { return X < d[0] + 34 ? gy + 3 * Math.sin(X * 0.05) : gy - 0.5 * (X - d[0] - 34) + 2 * Math.sin(X * 0.09); }
    pencil(x, curve(gr, -hw + 6, hw - 6, 7), 1.1, 0.5, 953);
    pencil(x, curve(function (X) { return gr(X) - 30 - 10 * Math.sin(X * 0.02 + 1); }, d[0] + 40, hw - 4, 10), 0.8, 0.35, 954);
    pencil(x, [[-hw + 10, gy - 30], [-hw + 90, gy - 42], [-60, gy - 34], [20, gy - 44], [d[0] + 10, gy - 30]], 0.9, 0.35, 956);
    // 一夜（左）のアカシア
    var tx = -150, s0 = 0.8; pencil(x, seg([tx, gy], [tx - 3 * s0, gy - 52 * s0], 6, 1.2, 970), 1.2, 0.6, 971); pencil(x, [[tx - 52 * s0, gy - 54 * s0], [tx - 26 * s0, gy - 66 * s0], [tx + 8 * s0, gy - 70 * s0], [tx + 46 * s0, gy - 64 * s0], [tx + 54 * s0, gy - 56 * s0], [tx + 18 * s0, gy - 52 * s0], [tx - 26 * s0, gy - 50 * s0], [tx - 52 * s0, gy - 54 * s0]], 1.1, 0.55, 976);
    // 二夜（右）: 糸杉・丸い木・斜めの塔・小さな家
    var cx0 = d[0] + 52, cg = gr(cx0); pencil(x, [[cx0 - 6, cg], [cx0 - 9, cg - 22], [cx0 - 5, cg - 46], [cx0, cg - 60], [cx0 + 5, cg - 46], [cx0 + 9, cg - 22], [cx0 + 6, cg], [cx0 - 6, cg]], 1.1, 0.6, 980); pencil(x, [[cx0, cg], [cx0 + 0.5, cg - 40]], 0.7, 0.35, 981);
    var rx0 = d[0] + 88, rg = gr(rx0); pencil(x, seg([rx0, rg], [rx0 + 1, rg - 20], 4, 0.5, 982), 1.1, 0.6, 983); var cr = []; for (i = 0; i <= 18; i++) { var an = i / 18 * 6.6, rr = 15 + 2.5 * Math.sin(an * 4) + (H(i, 5, 984) - 0.5) * 3; cr.push([rx0 + Math.cos(an) * rr * 1.15, rg - 34 + Math.sin(an) * rr]); } pencil(x, cr, 1, 0.55, 985);
    var t0 = d[0] + 128, tg = gr(t0), tl = 0.09; x.save(); x.translate(t0, tg); x.rotate(tl); pencil(x, [[-8, 0], [-8, -64], [8, -64], [8, 0]], 1.1, 0.6, 986); pencil(x, [[-10, -64], [0, -72], [10, -64]], 1, 0.55, 987); for (i = 1; i < 5; i++) pencil(x, [[-8, -i * 13], [8, -i * 13]], 0.7, 0.4, 988 + i); pencil(x, [[-2, -56], [2, -56], [2, -50], [-2, -50]], 0.7, 0.4, 993); x.restore();
    var hx = d[0] + 166, hg = gr(hx); pencil(x, [[hx - 10, hg], [hx - 10, hg - 12], [hx + 10, hg - 14], [hx + 10, hg]], 0.9, 0.5, 994); pencil(x, [[hx - 13, hg - 11], [hx, hg - 22], [hx + 13, hg - 13]], 0.9, 0.5, 995);
    for (X = -hw + 14; X < hw - 10; X += 8 + r() * 12) { var y = gr(X); pencil(x, [[X, y + 3], [X + (r() - 0.5) * 3, y - 2 - r() * 6]], 0.8, 0.4, 990 + X); }
    for (i = 0; i < 6; i++) { var sx = d[0] + 20 + r() * (hw - d[0] - 30), sy = -b.h / 2 + 22 + r() * 50, ss = 2 + r() * 3; pencil(x, [[sx - ss, sy], [sx + ss, sy]], 0.7, 0.45, 1100 + i); pencil(x, [[sx, sy - ss], [sx, sy + ss]], 0.7, 0.45, 1110 + i); }
    pencil(x, [[d[0] + 1, -b.h / 2 + 14], [d[0], b.h / 2 - 12]], 0.8, 0.22, 999);
  }
  // 白い紙の過去（水彩）。線の先が通ったところまでだけ見せる（op.js）
  function blankPast(x) {
    var b = TB.blank, d = b.dl, gy = d[1] + 4, w = b.w, hw = w / 2, hh = b.h / 2, r = R(1201), i;
    x.save(); x.beginPath(); x.rect(-hw + 3, -hh + 3, w - 6, b.h - 6); x.clip();
    skyWash(x, -hw, -hh, w, hh + gy + 4, ['#a99ac6', '#cfaec4', '#efc6ac', '#f6d8b4'], 1202, { blots: 26, gran: 360 });
    K.PAINT.soft(x, -30, gy - 30, 70, 50, '#fff0cc', 0.5);
    wash(x, [[-hw, gy - 28], [-150, gy - 40], [-40, gy - 32], [60, gy - 44], [hw, gy - 30], [hw, gy + 2], [-hw, gy + 2]], '#c49c9e', 0.55, r, { n: 7, v: 0.12 });
    wash(x, [[-hw, gy - 2], [hw, gy - 4], [hw, hh], [-hw, hh]], '#c6a982', 0.85, r, { c2: '#a98a62', n: 9, v: 0.06, base: 0.4 });
    for (i = 0; i < 12; i++) wc.blob(x, -hw + r() * w, gy + 20 + r() * (hh - gy), 30 + r() * 50, 6 + r() * 9, { c: r() < 0.5 ? '#a8865e' : '#d6bc94', a: 0.22, n: 4, r: r, v: 0.3 });
    x.save(); x.translate(-150, gy + 1); wc.T.acacia(x, r, 74, '#7a7a45'); x.restore();
    for (i = 0; i < 40; i++) { var gxp = -hw + r() * w; wc.brush(x, [[gxp, gy + 4], [gxp + (r() - 0.5) * 3, gy - 4 - r() * 7]], { w0: 2, w1: 0.4, c: r() < 0.5 ? '#8a8a4a' : '#6a6a3a', a: 0.8, r: r, rough: 0.1 }); }
    x.restore();
  }

  // ---------- 描く順番（使う順） ----------
  function plan() {
    job('dark', 960, 540, 0.5, [darkness]);
    job('pbase', 960, 540, 1.5, [paperBase]);
    job('pline', 960, 540, 2, [redLine]);
    job('psketch', 960, 540, 1.75, [sketch]);
    job('paint', 960, 540, 1.5, [paintSky, paintLand]);
    job('dwood', DW, DH, 0.7, [deskWood, deskGrain, deskThings], DX0, DY0);
    job('dover', 300, 200, 1.2, [deskOver], 860, 450);
    job('dlight', DW, DH, 0.2, [deskLight], DX0, DY0);
    job('room', 960, 540, 1.25, [room]);
    job('town', 1600, 900, 1, [function (x, w, h) { var r = R(111); skyWash(x, 0, 0, w, 640, ['#10142e', '#1a2046', '#283062', '#3c3f72', '#6a5a7e'], 112, { blots: 70, gran: 1200 }); stars(x, w, 560, 340, r, { pow: 1.6 }); }, town2]);
    job('sky', SKY.w, SKY.h, 1, [sky]);
    job('hill', 1300, 260, 1.25, [hill], -170, 380);
    job('elder', 260, 250, 2.2, [elderBody]);
    job('sdesk', TB.w, TB.h, 0.5, [tableWood, tableGrain, tableThings], TB.x0, TB.y0);
    job('pile', 1260, 820, 0.85, [pileRange(24, 21), pileRange(20, 17), pileRange(16, 13), pileRange(12, 9), pileRange(8, 5), pileRange(4, 1)], -110, -110);
    job('blank', 620, 376, 1.9, [blankSheet, blankSketch], -310, -188);
    job('bpast', 560, 315, 1.3, [blankPast], -280, -157.5);
    job('slight', TB.w, TB.h, 0.2, [tableLight], TB.x0, TB.y0);
  }
    function town2(x, w, h) {
    var r = R(113), i, j;
    var hp = curve(function (X) { return 600 + 16 * Math.sin(X * 0.004 + 1) + 8 * Math.sin(X * 0.013); }, 0, w, 10); wash(x, hp.concat([[w, 900], [0, 900]]), '#1d2240', 0.95, r, { n: 6, v: 0.04, base: 0.8 });
    for (i = 0; i < 46; i++) { var bx = i * 36 + r() * 20, bw = 30 + r() * 30, by = 632 + r() * 18; roof(x, bx, by, bw, 14 + r() * 14, '#222744', r); x.fillStyle = '#222744'; x.fillRect(bx, by, bw, 40); if (r() < 0.6) { x.fillStyle = 'rgba(246,200,112,' + (0.5 + r() * 0.4) + ')'; x.fillRect(bx + r() * bw * 0.6, by + 6 + r() * 6, 3, 3); } }
    var poles = [180, 520, 860, 1200, 1540]; poles.forEach(function (px) { wc.ink(x, [[px, 900], [px + 2, 560]], 7, '#101222', 0.95, r); wc.ink(x, [[px - 26, 586], [px + 28, 584]], 4, '#101222', 0.95, r); });
    x.strokeStyle = 'rgba(16,18,34,0.85)'; x.lineWidth = 1.6; for (i = 0; i < poles.length - 1; i++) for (j = 0; j < 3; j++) { var a0 = poles[i] - 20 + j * 22, a1 = poles[i + 1] - 20 + j * 22; x.beginPath(); x.moveTo(a0, 584); x.quadraticCurveTo((a0 + a1) / 2, 622 + j * 4, a1, 584); x.stroke(); }
    for (i = 0; i < 16; i++) { var hx = i * 104 + r() * 30 - 20, hw = 80 + r() * 50, hy = 700 + r() * 40; wash(x, [[hx, hy], [hx + hw, hy], [hx + hw, 900], [hx, 900]], '#181b30', 0.97, r, { n: 4, v: 0.01, base: 0.9 }); roof(x, hx - 8, hy, hw + 16, 26 + r() * 16, '#121426', r); for (j = 0; j < 3; j++) if (r() < 0.55) { var wx = hx + 12 + r() * (hw - 36), wy = hy + 16 + r() * 40; wc.blob(x, wx + 8, wy + 7, 15, 11, { c: '#f6be62', a: 0.26, n: 4, r: r }); x.fillStyle = 'rgba(248,206,120,0.92)'; x.fillRect(wx, wy, 16, 13); x.fillStyle = 'rgba(120,70,30,0.6)'; x.fillRect(wx + 7, wy, 2, 13); } }
    for (i = 0; i < 9; i++) { var tx = r() * w, ty = 700 + r() * 30; for (j = 0; j < 4; j++) wc.blob(x, tx + (r() - 0.5) * 40, ty - r() * 40, 24 + r() * 14, 20 + r() * 10, { c: '#141a28', a: 0.9, n: 5, r: r, base: 0.5 }); }
    [300, 980, 1380].forEach(function (lx) { wc.ink(x, [[lx, 900], [lx, 742]], 4, '#0c0e1c', 0.95, r); K.PAINT.soft(x, lx, 744, 26, 20, '#ffd890', 0.35); x.fillStyle = '#ffe2a6'; x.beginPath(); x.arc(lx, 744, 4, 0, 7); x.fill(); });
  }

  // ---------- 動く絵（毎コマ） ----------
  // 赤い点（クレヨンでぐるぐる塗った丸）。b = 1秒12コマの番号。k = 描けた量 0〜1
  A.dot = function (x, cx, cy, rr, b, k) {
    k = k == null ? 1 : k; if (k <= 0) return; var i, n = 16, j = function (i2, s) { return (K.hash(i2, b, s) - 0.5); };
    x.save(); x.translate(cx, cy); x.lineCap = 'round'; x.lineJoin = 'round';
    K.heart(x, rr * 1.08, function (q) { return j(q, 31) + 0.5; }); if (k >= 1) { x.fillStyle = RED; x.fill(); } x.save(); x.clip();
    // ぐるぐる（描かれていく）
    var turns = 3.2, m = Math.floor(60 * k); x.strokeStyle = k < 1 ? RED : '#b62a1c'; x.globalAlpha = k < 1 ? 1 : 0.55; x.lineWidth = rr * (k < 1 ? 0.62 : 0.34); x.beginPath(); for (i = 0; i <= m; i++) { var f = i / 60, a2 = f * turns * 6.2832, q2 = rr * (0.15 + 0.8 * f) * (1 + j(i, 33) * 0.08); if (i) x.lineTo(Math.cos(a2) * q2, Math.sin(a2) * q2); else x.moveTo(Math.cos(a2) * q2, Math.sin(a2) * q2); } x.stroke();
    if (k >= 1) { x.globalAlpha = 0.5; x.strokeStyle = '#f2805e'; x.lineWidth = rr * 0.22; x.beginPath(); x.arc(-rr * 0.25 + j(1, 35) * 0.6, -rr * 0.3 + j(2, 35) * 0.6, rr * 0.42, 3.3, 4.9); x.stroke();
      // 紙の目（ろうが乗らずに白く残る所）
      x.globalAlpha = 1; x.fillStyle = 'rgba(255,228,206,0.32)'; for (i = 0; i < 14; i++) { var sa = K.hash(i, 3, 37) * 6.2832, sr = Math.sqrt(K.hash(i, 4, 37)) * rr * 0.86; x.fillRect(Math.cos(sa) * sr, Math.sin(sa) * sr, rr * (0.07 + 0.08 * K.hash(i, 5, 37)), rr * 0.05); } }
    x.restore(); if (k >= 1) { x.strokeStyle = 'rgba(120,20,14,0.55)'; x.lineWidth = Math.max(0.8, rr * 0.1); K.heart(x, rr * 1.08, function (q) { return j(q, 31) + 0.5; }); x.stroke(); }
    x.restore();
  };
  // 赤くて丸いシール（並んだ二つの点の、もう一つ）
  A.sticker = function (x, cx, cy, rr, lift, b) { x.save(); x.translate(cx, cy); if (lift > 0) { x.fillStyle = 'rgba(0,0,0,' + (0.35 * lift) + ')'; x.beginPath(); x.ellipse(4 * lift + 2, 6 * lift + 2, rr * 1.02, rr * 0.98, 0, 0, 7); x.fill(); } x.scale(1 + lift * 0.5, 1 + lift * 0.5); x.fillStyle = '#d63a2a'; x.beginPath(); x.arc(0, 0, rr, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,240,226,0.65)'; x.lineWidth = rr * 0.16; x.beginPath(); x.arc(0, 0, rr * 0.92, 0, 7); x.stroke(); x.strokeStyle = 'rgba(255,255,255,0.55)'; x.lineWidth = rr * 0.16; x.lineCap = 'round'; x.beginPath(); x.arc(-rr * 0.05, -rr * 0.05, rr * 0.6, 3.6, 4.5); x.stroke(); x.strokeStyle = 'rgba(120,20,14,0.5)'; x.lineWidth = 1; x.beginPath(); x.arc(0, 0, rr, 0.3, 1.4); x.stroke(); x.restore(); };
  // 紙飛行機（右へ向く。a=向き、s=大きさ）
  A.plane = function (x, cx, cy, a, s, roll, b) {
    x.save(); x.translate(cx, cy); x.rotate(a); x.scale(s, s); var j = function (i) { return (K.hash(i, b, 41) - 0.5) * 0.8; }, rl = roll || 0;
    var wing1 = [[30, 0], [-26, -16 - 6 * rl], [-18, -2], [-24, 2]], wing2 = [[30, 0], [-24, 2], [-20, 6 + 8 * rl], [-28, 16 + 4 * rl]];
    x.lineJoin = 'round'; x.fillStyle = '#ece4d2'; P(x, wing2.map(function (p, i) { return [p[0] + j(i), p[1] + j(i + 4)]; }), true); x.fill(); x.fillStyle = '#faf5e8'; P(x, wing1.map(function (p, i) { return [p[0] + j(i + 8), p[1] + j(i + 12)]; }), true); x.fill();
    x.strokeStyle = 'rgba(60,60,80,0.8)'; x.lineWidth = 1.2 / s; P(x, wing1, true); x.stroke(); P(x, wing2, true); x.stroke();
    x.strokeStyle = 'rgba(216,64,44,0.85)'; x.lineWidth = 1.8 / Math.max(0.6, s); x.beginPath(); x.moveTo(-20, -8); x.quadraticCurveTo(-4, -12, 12, -5); x.stroke();
    x.restore();
  };
  // 起動の走る人（ミチの母。赤い襟巻き）。足もと (0,0)、高さ約 46。ph = 走りの位相、o.fall = 0〜1（転んで丸くなる）
  A.runner = function (x, cx, cy, ph, o) {
    o = o || {}; var b = o.b || 0, j = function (i) { return (K.hash(i, b, 51) - 0.5) * 0.9; }, fall = o.fall || 0, s = o.s || 1, sw = Math.sin(ph), cw = Math.cos(ph);
    x.save(); x.translate(cx, cy); x.scale(s, s); x.rotate(o.rot || 0); x.lineCap = 'round'; x.lineJoin = 'round';
    var bob = -Math.abs(cw) * 2.2 * (1 - fall), hip = [0, -18 + bob], lean = 0.36 * (1 - fall), sh = [hip[0] + Math.sin(lean) * 15, hip[1] - Math.cos(lean) * 15], hd = [sh[0] + Math.sin(lean) * 8, sh[1] - 8];
    function leg(k, col) { var f = ph + (k ? Math.PI : 0), st = 9, fx = Math.sin(f) * st, fy = -Math.max(0, Math.cos(f)) * 6; if (fall) { fx = lerp(fx, k ? 3 : -2, fall); fy = lerp(fy, -10, fall); } var kn = [hip[0] + fx * 0.55 + 2.6 + j(k), (hip[1] + fy) * 0.5 + j(k + 2)]; x.strokeStyle = col; x.lineWidth = 3.6; x.beginPath(); x.moveTo(hip[0], hip[1]); x.lineTo(kn[0], kn[1]); x.lineTo(fx, fy - 1); x.stroke(); x.fillStyle = '#3a2a26'; x.beginPath(); x.ellipse(fx + 1.6, fy - 1, 3.4, 2, 0, 0, 7); x.fill(); }
    function arm(k, col) { var f = ph + (k ? 0 : Math.PI), an = Math.sin(f) * 1.0 * (1 - fall) + (fall ? (k ? -2.4 : -2.0) * fall : 0), el = [sh[0] + Math.sin(an) * 7, sh[1] + Math.cos(an) * 7], hn = [el[0] + Math.sin(an - 0.9) * 7 + 2, el[1] + Math.cos(an - 0.9) * 6]; x.strokeStyle = col; x.lineWidth = 3.4; x.beginPath(); x.moveTo(sh[0], sh[1]); x.lineTo(el[0] + j(k + 6), el[1]); x.lineTo(hn[0], hn[1]); x.stroke(); x.fillStyle = '#f2d2b6'; x.beginPath(); x.arc(hn[0], hn[1], 1.8, 0, 7); x.fill(); }
    leg(1, '#3a3446'); arm(1, '#5a3a50');
    // 体（えんじの上着）
    x.fillStyle = '#7a3a4c'; x.strokeStyle = '#2a1a24'; x.lineWidth = 1.1; var hm = hip[1] + 7, fl = -3 - Math.abs(sw) * 2.4 * (1 - fall); P(x, [[sh[0] - 4.5 + j(10), sh[1] - 1], [sh[0] + 4.5, sh[1] - 1 + j(11)], [hip[0] + 6.5, hm - 1], [hip[0] + 2, hm + 0.6], [hip[0] - 7.5 + fl + j(12), hm]], true); x.fill(); x.stroke(); x.strokeStyle = 'rgba(42,26,36,0.5)'; x.beginPath(); x.moveTo(sh[0] + 0.5, sh[1]); x.lineTo(hip[0] - 0.5, hm); x.stroke();
    leg(0, '#4a4458'); arm(0, '#7a3a4c');
    // 頭（うしろでまとめた髪）
    x.fillStyle = '#f2d2b6'; x.beginPath(); x.arc(hd[0], hd[1], 5.6, 0, 7); x.fill(); x.strokeStyle = '#2a1a24'; x.lineWidth = 1; x.stroke();
    x.fillStyle = '#2e2230'; x.beginPath(); x.arc(hd[0] - 1, hd[1] - 1.6, 5.8, 3.0, 6.4); x.fill(); x.beginPath(); x.arc(hd[0] - 6.2, hd[1] - 1, 2.8, 0, 7); x.fill();
    x.fillStyle = '#2a1a24'; x.beginPath(); x.arc(hd[0] + 2.6, hd[1] + 0.2, 0.75, 0, 7); x.fill();
    // 首の襟巻き
    x.fillStyle = RED; x.beginPath(); x.ellipse(sh[0], sh[1] - 0.6, 4.6, 2.4, -0.2, 0, 7); x.fill();
    x.restore();
    var lx = (sh[0] - 1) * s, ly = sh[1] * s, cr = Math.cos(o.rot || 0), sr = Math.sin(o.rot || 0); return [cx + lx * cr - ly * sr, cy + lx * sr + ly * cr];
  };
})(typeof window !== 'undefined' ? window : globalThis);
