// 景色（2章のつづき）: どのページも、ちがう紙の上の世界
// test  = 2-2 赤ペン（返ってきた答案用紙。刷った枠と字、鉛筆の答え、赤ペンの ○ と点数。紙のむこうに教室がすける）
// graph = 2-3 フラットランド（方眼紙。座標と円と放物線と分度器、多角形の人たちの町）
// 道の上の × は ch2fx.js が描く（太く、こい赤）。紙の上の赤ペンは、それとまちがえないよう、うすく細く、× はつかわない
(function (root) {
  'use strict';
  var K = root.K, wc = K.wc, TH = K.THEMES;

  // ---------- 色 ----------
  var GR = '#4a4c58';   // 鉛筆（黒鉛の灰色）
  var RD = '#cf3a3a';   // 赤ペン（こい。点数）
  var RP = '#e2675f';   // 赤ペン（うすい。丸つけ）
  var PK = '#f09aa6';   // ピンク（はんこ）
  var PR = '#7f818c';   // 印刷の字
  var PL = '#cfd0d7';   // 印刷の線（紙との明るさの差を小さく。差が大きいと、塗っていない所に鉛筆の線として二重に出る）
  var PLb = '#b7b9c3';  // 印刷の太い線
  var PLm = '#dedfe4';  // 印刷の線（まん中の帯。道が通るので、もっとうすく）
  var TP = '#f9f7f2';   // 答案用紙
  var GP = '#f5f8f3';   // 方眼紙
  var GQ0 = '#e3efe9', GQ1 = '#d3e7df', GQ2 = '#c1ddd3'; // 方眼の線（1 目・5 目・10 目）
  var YE = '#f2cf3e', LB = '#7fc0ea', PN = '#f39abb'; // 色鉛筆（黄・水色・ピンク）
  var WOOD = '#e6c595';
  var SERIF = '"Yu Mincho","YuMincho","Hiragino Mincho ProN","Hiragino Mincho Pro","MS PMincho","MS Mincho","Noto Serif JP","Noto Serif CJK JP",serif';
  var MATH = '"Times New Roman",Times,' + SERIF;

  // ---------- 道具（themes_d.js と同じ描き方） ----------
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
  function rp(c, pts, r, o) { pen(c, pts, Object.assign({ r: r, c: RP, a: 0.62, w: 1.5, j: 0.25, n: 1, os: 1, step: 5 }, o || {})); } // 赤ペン
  function rc(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
  function ring(cx, cy, rx, ry, n, a0, a1) { var p = [], i; a0 = a0 || 0; a1 = a1 == null ? 6.2832 : a1; for (i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; }
  function rot(p, a, ox, oy) { var ca = Math.cos(a), sa = Math.sin(a); return p.map(function (q) { var x = q[0] - ox, y = q[1] - oy; return [ox + x * ca - y * sa, oy + x * sa + y * ca]; }); }
  function ngon(cx, cy, R, n, a0) { var p = [], i; for (i = 0; i < n; i++) { var a = (a0 == null ? -1.5708 : a0) + i * 6.2832 / n; p.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); } return p; }
  function lerp2(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  // 斜線の陰（形の中だけ）。hole があれば、その中はぬらない
  function hatch(c, poly, o, hole) {
    var r = o.r, i, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; poly.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    var ang = o.ang == null ? -1 : o.ang, ca = Math.cos(ang), sa = Math.sin(ang), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 2, gap = o.gap || 3.5, d;
    c.save(); if (o.mul) c.globalCompositeOperation = 'multiply'; c.beginPath(); c.moveTo(poly[0][0], poly[0][1]); for (i = 1; i < poly.length; i++) c.lineTo(poly[i][0], poly[i][1]); c.closePath();
    if (hole) { c.moveTo(hole[0][0], hole[0][1]); for (i = 1; i < hole.length; i++) c.lineTo(hole[i][0], hole[i][1]); c.closePath(); c.clip('evenodd'); } else c.clip();
    c.lineCap = o.cap || 'round';
    for (d = -R; d <= R; d += gap * (0.8 + 0.4 * r())) {
      var px = cx - sa * d, py = cy + ca * d, s0 = -R * (0.9 + 0.2 * r()), s1 = R * (0.9 + 0.2 * r());
      c.strokeStyle = wc.rgba(o.c || GR, (o.a == null ? 0.2 : o.a) * (0.6 + 0.5 * r())); c.lineWidth = (o.w || 0.8) * (0.8 + 0.4 * r());
      c.beginPath(); c.moveTo(px + ca * s0, py + sa * s0); c.lineTo(px + ca * s1 + (r() - 0.5) * 1.2, py + sa * s1 + (r() - 0.5) * 1.2); c.stroke();
    }
    c.restore();
  }
  // 色鉛筆でぬる（太めの線を重ねる）
  function cp(c, poly, r, col, o, hole) { hatch(c, poly, Object.assign({ r: r, c: col, a: 0.34, w: 2.2, gap: 2.6, ang: -0.7, mul: true }, o || {}), hole); }
  function hide(c, poly, col) { c.fillStyle = col || TP; c.beginPath(); c.moveTo(poly[0][0], poly[0][1]); for (var i = 1; i < poly.length; i++) c.lineTo(poly[i][0], poly[i][1]); c.closePath(); c.fill(); }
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
  // 角を丸める（手書きの字の曲がり）
  function smooth(P, n) { var k, i; for (k = 0; k < (n || 1); k++) { var Q = [P[0]]; for (i = 0; i < P.length - 1; i++) { var a = P[i], b = P[i + 1]; Q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } Q.push(P[P.length - 1]); P = Q; } return P; }

  // ---------- 手書きの数字と式（1 字ずつ、ゆれる） ----------
  // [はば, 線の列]。高さ 1、下が 1（小文字は 0.4 から）
  var GL = {
    '0': [0.62, [[[0.31, 0], [0.08, 0.2], [0.04, 0.55], [0.14, 0.88], [0.32, 1], [0.52, 0.86], [0.58, 0.5], [0.5, 0.14], [0.31, 0], [0.2, 0.07]]]],
    '1': [0.42, [[[0.08, 0.18], [0.28, 0.02], [0.28, 1]]]],
    '2': [0.62, [[[0.06, 0.24], [0.18, 0.05], [0.36, 0], [0.54, 0.12], [0.54, 0.34], [0.32, 0.62], [0.04, 1], [0.6, 0.98]]]],
    '3': [0.6, [[[0.06, 0.1], [0.3, 0], [0.52, 0.1], [0.5, 0.34], [0.24, 0.47], [0.52, 0.58], [0.56, 0.84], [0.32, 1], [0.04, 0.9]]]],
    '4': [0.62, [[[0.44, 1], [0.44, 0], [0.02, 0.68], [0.6, 0.68]]]],
    '5': [0.6, [[[0.54, 0], [0.14, 0], [0.1, 0.44], [0.36, 0.38], [0.56, 0.54], [0.56, 0.84], [0.32, 1], [0.04, 0.92]]]],
    '6': [0.6, [[[0.5, 0.03], [0.24, 0.16], [0.08, 0.5], [0.1, 0.86], [0.3, 1], [0.52, 0.88], [0.52, 0.62], [0.32, 0.5], [0.1, 0.62]]]],
    '7': [0.6, [[[0.02, 0.04], [0.58, 0], [0.28, 1]]]],
    '8': [0.6, [[[0.3, 0.47], [0.08, 0.3], [0.12, 0.06], [0.3, 0], [0.48, 0.08], [0.5, 0.3], [0.3, 0.47], [0.06, 0.68], [0.1, 0.94], [0.3, 1], [0.52, 0.92], [0.56, 0.7], [0.3, 0.47]]]],
    '9': [0.6, [[[0.52, 0.36], [0.3, 0.48], [0.08, 0.36], [0.1, 0.1], [0.3, 0], [0.5, 0.1], [0.52, 0.36], [0.44, 1]]]],
    'x': [0.56, [[[0.04, 0.4], [0.5, 1]], [[0.5, 0.4], [0.04, 1]]]],
    'y': [0.56, [[[0.04, 0.4], [0.28, 0.78]], [[0.52, 0.4], [0.12, 1.25]]]],
    'a': [0.56, [[[0.48, 0.5], [0.3, 0.4], [0.08, 0.56], [0.1, 0.9], [0.28, 1], [0.48, 0.84]], [[0.48, 0.42], [0.5, 1]]]],
    'b': [0.56, [[[0.08, 0], [0.08, 1]], [[0.08, 0.6], [0.3, 0.42], [0.5, 0.56], [0.5, 0.88], [0.3, 1], [0.08, 0.92]]]],
    '=': [0.6, [[[0.06, 0.52], [0.54, 0.52]], [[0.06, 0.78], [0.54, 0.78]]]],
    '-': [0.5, [[[0.08, 0.66], [0.42, 0.66]]]],
    '+': [0.6, [[[0.06, 0.66], [0.54, 0.66]], [[0.3, 0.4], [0.3, 0.92]]]],
    '(': [0.36, [[[0.32, 0], [0.1, 0.3], [0.08, 0.7], [0.32, 1.06]]]],
    ')': [0.36, [[[0.06, 0], [0.28, 0.3], [0.28, 0.7], [0.06, 1.06]]]],
    '/': [0.46, [[[0.42, 0], [0.04, 1]]]],
    '.': [0.22, [[[0.08, 0.95], [0.11, 1]]]],
    '?': [0.5, [[[0.06, 0.2], [0.2, 0.02], [0.4, 0.04], [0.46, 0.24], [0.26, 0.5], [0.25, 0.72]], [[0.24, 0.95], [0.26, 1]]]],
    '!': [0.3, [[[0.15, 0], [0.14, 0.7]], [[0.14, 0.95], [0.15, 1]]]],
    'ミ': [0.95, [[[0.2, 0.1], [0.72, 0.24]], [[0.24, 0.44], [0.68, 0.56]], [[0.12, 0.76], [0.84, 0.94]]]],
    'チ': [0.95, [[[0.74, 0.06], [0.26, 0.2]], [[0.08, 0.46], [0.9, 0.42]], [[0.5, 0.17], [0.52, 0.66], [0.42, 0.88], [0.2, 0.98]]]],
    ' ': [0.35, []]
  };
  function glyphW(str, s) { var w = 0, i; for (i = 0; i < str.length; i++) w += ((GL[str[i]] || GL[' '])[0] + 0.08) * s; return w; }
  // str を (x, y) から書く。y は字の下。o: c 色, a 濃さ, w 太さ, n なぞる回数, sl かたむき。書き終わった x を返す
  function handText(c, str, x, y, s, r, o) {
    o = o || {}; var X = x, i, sl = o.sl == null ? 0.14 : o.sl;
    for (i = 0; i < str.length; i++) {
      var g = GL[str[i]] || GL[' '], k = s * (0.92 + 0.14 * r()), oy = (r() - 0.5) * s * 0.08, ox = (r() - 0.5) * s * 0.05;
      g[1].forEach(function (st) {
        var P = st.map(function (p) { return [X + ox + (p[0] + (1 - p[1]) * sl) * k, y + oy - k + p[1] * k]; });
        if (P.length > 2) P = smooth(P, 1);
        pen(c, P, { r: r, c: o.c || GR, a: o.a == null ? 0.6 : o.a, w: o.w || 1, j: o.j == null ? 0.18 : o.j, step: Math.max(2, s * 0.18), os: 0.3, n: o.n || 1 });
      });
      X += (g[0] + 0.08) * s;
    }
    return X;
  }
  // 刷った字（明朝）
  function prt(c, str, x, y, size, o) { o = o || {}; c.save(); c.font = (o.b ? 'bold ' : '') + size + 'px ' + SERIF; c.fillStyle = wc.rgba(o.c || PR, o.a == null ? 0.62 : o.a); if (o.al) c.textAlign = o.al; c.fillText(str, x, y); c.restore(); }
  // 式の字（斜体。1 字ずつ少しかたむけて、鉛筆で書いたように）
  function mtext(c, str, x, y, size, r, o) {
    o = o || {}; var X = x, i; c.save(); c.font = 'italic ' + size + 'px ' + MATH; c.fillStyle = wc.rgba(o.c || GR, o.a == null ? 0.6 : o.a);
    for (i = 0; i < str.length; i++) { var ch = str[i], w = c.measureText(ch).width; c.save(); c.translate(X, y + (r() - 0.5) * size * 0.08); c.rotate((r() - 0.5) * 0.12); c.fillText(ch, 0, 0); c.restore(); X += w * (0.96 + r() * 0.1); }
    c.restore(); return X;
  }
  // 道の帯（y 240〜420）は、うすく
  function bandK(y) { return 1 - 0.5 * K.smooth((y - 226) / 32) * (1 - K.smooth((y - 404) / 32)); }

  // ---------- 赤ペンの印 ----------
  function maru(c, cx, cy, rx, ry, r, o) { // ○（ひと筆。はじめと終わりが少し重なる）
    o = o || {}; var a0 = -2.3 + (r() - 0.5) * 0.6, n = 28, P = [], i, tw = 6.2832 * (1.06 + r() * 0.1);
    for (i = 0; i <= n; i++) { var t = i / n, a = a0 + tw * t, k = 1 + (t - 0.5) * 0.09 + (r() - 0.5) * 0.025; P.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
    rp(c, P, r, { a: o.a == null ? 0.6 : o.a, w: o.w || 1.5, c: o.c || RP, step: 4, os: 0 });
  }
  function check(c, x, y, s, r, o) { o = o || {}; rp(c, smooth([[x - s * 0.42, y - s * 0.05], [x - s * 0.12, y + s * 0.34], [x + s * 0.5, y - s * 0.5]], 1), r, { a: o.a == null ? 0.6 : o.a, w: o.w || 1.5 }); } // レ（まちがい）
  function tri(c, x, y, s, r, o) { o = o || {}; rp(c, [[x, y - s * 0.5], [x + s * 0.5, y + s * 0.38], [x - s * 0.52, y + s * 0.4], [x - s * 0.02, y - s * 0.46]], r, { a: o.a == null ? 0.6 : o.a, w: o.w || 1.4, step: 4 }); } // △（おしい）
  function hanamaru(c, cx, cy, R, r, o) { // 花丸: まん中のうずまきと、まわりの花びら
    o = o || {}; var P = [], Q = [], i, np = 8 + Math.floor(r() * 3);
    for (i = 0; i <= 64; i++) { var t = i / 64, a = -1.1 + t * 6.2832 * 2.2, d = R * (0.12 + 0.5 * t); P.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.9]); }
    rp(c, P, r, { c: o.c || RP, a: o.a == null ? 0.62 : o.a, w: o.w || 1.6, step: 3, os: 0 });
    for (i = 0; i <= np * 10; i++) { var u = i / (np * 10), b = u * 6.2832 * 1.03 - 1.7, bump = Math.pow(Math.abs(Math.sin(u * np * Math.PI)), 0.7), d2 = R * (0.72 + 0.3 * bump); Q.push([cx + Math.cos(b) * d2, cy + Math.sin(b) * d2 * 0.9]); }
    rp(c, Q, r, { c: o.c || RP, a: o.a == null ? 0.62 : o.a, w: o.w || 1.6, step: 3, os: 0 });
    if (o.stem) { rp(c, smooth([[cx + R * 0.2, cy + R * 0.95], [cx + R * 0.1, cy + R * 1.5], [cx - R * 0.1, cy + R * 2.1]], 1), r, { a: (o.a || 0.6) * 0.9, w: o.w || 1.6 }); rp(c, smooth([[cx + R * 0.08, cy + R * 1.55], [cx + R * 0.55, cy + R * 1.35], [cx + R * 0.7, cy + R * 1.0]], 1), r, { a: (o.a || 0.6) * 0.9, w: o.w || 1.6 }); }
  }
  // 消しゴムで消したあと（灰色のこすれと、うすく残った字）
  function smudge(c, x0, y0, w, h, r) {
    wc.brush(c, [[x0, y0], [x0 + w * 0.5, y0 + (r() - 0.5) * h * 0.3], [x0 + w, y0 + (r() - 0.5) * h * 0.3]], { w0: h * (0.8 + r() * 0.4), w1: h * (0.6 + r() * 0.4), c: '#a4a4b0', a: 0.07 + r() * 0.04, r: r, rough: 0.35 });
    var i; for (i = 0; i < 3; i++) { var yy = y0 + (r() - 0.5) * h * 0.6; pen(c, [[x0 + r() * w * 0.2, yy], [x0 + w * (0.7 + r() * 0.3), yy + (r() - 0.5) * 3]], { r: r, c: '#ffffff', a: 0.55, w: 1.6, j: 0.6, step: 20, os: 0 }); }
  }
  function crumbs(c, q, x0, y0, n, sp, col) { // 消しかす
    var i; for (i = 0; i < n; i++) { var x = x0 + (q() - 0.5) * sp, y = y0 + (q() - 0.5) * sp * 0.3, a = q() * 6.28, L = 4 + q() * 6, p = [[x, y], [x + Math.cos(a) * L * 0.5 + (q() - 0.5) * 2, y + Math.sin(a) * L * 0.5 + (q() - 0.5) * 2], [x + Math.cos(a) * L, y + Math.sin(a) * L]];
      wc.brush(c, p, { w0: 2.6, w1: 1.6, c: col || '#c3b8bb', a: 0.75, r: q, rough: 0.3 }); pen(c, p, { r: q, c: GR, a: 0.35, w: 0.6, j: 0.3, step: 4, os: 0 }); }
  }

  // ---------- 2-2 答案用紙（遠い層） ----------
  // 紙のむこうに、うすくすける教室（ぼやけた太い線と、細い線を重ねる）
  function gl2(c, P, q, o) { o = o || {}; var col = '#76809a'; pen(c, P, { r: q, c: col, a: (o.a || 0.15) * 0.45, w: 3.2, j: 1.2, step: 20, os: 0, close: o.close }); pen(c, P, { r: q, c: col, a: o.a || 0.15, w: 1.1, j: 0.6, step: 14, os: 1, n: 1, close: o.close }); }
  function ghostClass(x, W) {
    wc.put(x, W, 312, 60, 11, function (c, q) { // かべの時計
      gl2(c, ring(0, 70, 30, 30, 26), q, { a: 0.2 }); gl2(c, ring(0, 70, 25, 25, 24), q, { a: 0.1 }); var i;
      for (i = 0; i < 12; i++) { var a = i / 12 * 6.2832; gl2(c, [[Math.cos(a) * 20, 70 + Math.sin(a) * 20], [Math.cos(a) * 24, 70 + Math.sin(a) * 24]], q, { a: 0.18 }); }
      gl2(c, [[0, 70], [10, 64]], q, { a: 0.24 }); gl2(c, [[0, 70], [-3, 87]], q, { a: 0.24 });
    });
    wc.put(x, W, 700, 330, 12, function (c, q) { // 黒板とチョーク入れ
      var L = -300, T = 128, w = 600, h = 150; hatch(c, rc(L, T, w, h), { r: q, c: '#76809a', a: 0.05, gap: 3.4, ang: -1.0 });
      gl2(c, rc(L, T, w, h), q, { a: 0.16, close: true }); gl2(c, [[L - 8, T + h + 6], [L + w + 8, T + h + 6]], q, { a: 0.14 });
      kana(c, L + 40, T + 50, 220, q, { s: 13, a: 0.09, w: 1.6, c: '#76809a' }); kana(c, L + 40, T + 92, 170, q, { s: 13, a: 0.09, w: 1.6, c: '#76809a' }); kana(c, L + 330, T + 60, 200, q, { s: 13, a: 0.08, w: 1.6, c: '#76809a' });
    });
    wc.put(x, W, 700, 110, 13, function (c, q) { // 教卓と、その上の答案の山
      gl2(c, [[-86, 338], [86, 338], [96, 350], [-96, 350]], q, { a: 0.16, close: true }); gl2(c, [[-88, 350], [-88, 424], [88, 424], [88, 350]], q, { a: 0.14 }); hatch(c, rc(-88, 350, 176, 74), { r: q, c: '#76809a', a: 0.04, gap: 3.2 });
      var k; for (k = 0; k < 5; k++) gl2(c, [[-54 + k, 334 - k * 3.2], [24 + k, 334 - k * 3.2]], q, { a: 0.13 });
      gl2(c, rc(46, 314, 16, 22), q, { a: 0.15, close: true }); gl2(c, ring(64, 324, 5, 6, 8, -1.5, 1.5), q, { a: 0.13 });
    });
    wc.put(x, W, 1150, 60, 14, function (c, q) { gl2(c, rc(-42, 112, 84, 230), q, { a: 0.15, close: true }); gl2(c, rc(-26, 134, 52, 56), q, { a: 0.1, close: true }); gl2(c, [[28, 230], [28, 248]], q, { a: 0.2 }); }); // 前の戸
  }
  // しわ（折れ目の線と、片側のうすい影・反対側の明るい所）
  function crease(c, P, r, a) {
    pen(c, P.map(function (p) { return [p[0] + 2.4, p[1] + 1.6]; }), { r: r, c: '#a9a7b4', a: a * 0.5, w: 4.5, j: 0.6, step: 18, os: 0 });
    pen(c, P.map(function (p) { return [p[0] - 2, p[1] - 1.4]; }), { r: r, c: '#ffffff', a: Math.min(1, a * 2.4), w: 2.6, j: 0.5, step: 18, os: 0 });
    pen(c, P, { r: r, c: '#8e8c9a', a: a, w: 0.7, j: 0.35, step: 12, os: 0 });
  }
  function creases(x, W) {
    // くしゃっとなった所（上のはし）: 上のふちの 1 点から、ななめ下へ広がる折れ目
    wc.put(x, W, 1010, 170, 21, function (c, q) {
      var P0 = [52, -8], ends = [], i;
      for (i = 0; i < 7; i++) { var a = 1.75 + i * 0.2 + (q() - 0.5) * 0.12, L = 70 + q() * 120; ends.push([P0[0] + Math.cos(a) * L, P0[1] + Math.sin(a) * L]); }
      ends.forEach(function (e, k) { if (k) hatch(c, [P0, e, ends[k - 1]], { r: q, c: k % 2 ? '#9d9aa8' : '#ffffff', a: k % 2 ? 0.09 : 0.5, gap: 2.4, w: k % 2 ? 0.8 : 1.4, ang: 0.4 + k * 0.3 }); });
      ends.forEach(function (e) { var m = lerp2(P0, e, 0.5); crease(c, [P0, [m[0] + (q() - 0.5) * 12, m[1] + (q() - 0.5) * 12], e], q, 0.2 + q() * 0.08); });
      for (i = 1; i < ends.length; i++) { var u = lerp2(P0, ends[i - 1], 0.55 + q() * 0.3), v = lerp2(P0, ends[i], 0.4 + q() * 0.4); crease(c, [u, v], q, 0.16); }
    });
    wc.put(x, W, 430, 140, 22, function (c, q) { crease(c, [[-90, -6], [-40, 150], [10, 290], [60, 420], [96, 546]], q, 0.1); });
    wc.put(x, W, 930, 60, 23, function (c, q) { crease(c, [[20, -6], [8, 180], [-4, 360], [-14, 546]], q, 0.08); });
  }
  // 大問ごとの答え（数学）
  var ANS = [
    ['-7', '12', '3/4', '-2a+6', '18', '5x-3', '0.6', '-24'],
    ['x=3', 'x=-2', 'x=5', 'x=1/2', 'x=-4', 'x=7', 'x=2', 'x=-1'],
    ['(x+3)(x-2)', '(x-4)(x+1)', '(a+b)(a-b)', '(x+5)(x+5)', '2(x-3)', '(x-6)(x+2)', '(x+1)(x-1)', '3(a+2b)'],
    ['y=2x+1', '9', '-3', '1/3', 'y=-x+4', '16', '4', '2/5'],
    ['x=60', 'x=35', '8', '45', 'x=12', '120', '6', '30']
  ];
  var ASK = ['次の計算をしなさい。（各2点）', '次の方程式を解きなさい。（各3点）', '次の式を因数分解しなさい。（各3点）', '次の問いに答えなさい。（各2点）', '下の図で、x の値を求めなさい。（各3点）'];
  var TOP = 96, HD = 124, ROW = 40, NR = 8, SUB = 444, BOT = 470;
  function table(x, W, r) {
    var i, g;
    // 横の線（刷った線なので、まっすぐ）
    x.fillStyle = PLb; x.fillRect(-4, TOP, W + 8, 1.4); x.fillRect(-4, BOT, W + 8, 1.4); x.fillStyle = PL; x.fillRect(-4, HD, W + 8, 1); x.fillRect(-4, SUB, W + 8, 1.1);
    for (i = 1; i < NR; i++) { var y = HD + i * ROW; x.fillStyle = bandK(y) < 0.8 ? PLm : PL; x.fillRect(-4, y, W + 8, 0.9); }
    // たての線: 大問の区切り（太い）と、番号の列
    for (g = 0; g < 5; g++) {
      var sx = 128 + g * 256; x.fillStyle = PLb; x.fillRect(sx - 0.7, TOP, 1.4, BOT - TOP);
      for (i = 0; i < NR; i++) { var y0 = HD + i * ROW; x.fillStyle = bandK(y0 + 20) < 0.8 ? PLm : PL; x.fillRect(sx + 40, y0, 0.9, ROW); }
    }
    for (g = 0; g < 5; g++) (function (g) { wc.put(x, W, 256 + g * 256, 132, 30 + g, function (c, q) { group(c, q, g); }); })(g);
  }
  function group(c, q, g) {
    var L = -128, k;
    // 大問の番号（四角の中）と、問いの文
    c.strokeStyle = wc.rgba(PLb, 1); c.lineWidth = 1; c.strokeRect(L + 7.5, TOP + 4.5, 22, 20); prt(c, String(g + 1), L + 18.5, TOP + 20, 14, { b: true, al: 'center', a: 0.7 }); prt(c, ASK[g], L + 36, TOP + 18, 10, { a: 0.58 });
    for (k = 0; k < NR; k++) {
      var y0 = HD + k * ROW, yb = y0 + ROW, bk = bandK(y0 + 20), s = 14 + q() * 2.5, txt = ANS[g][k], xa = L + 52 + q() * 14, base = yb - 11;
      prt(c, '(' + (k + 1) + ')', L + 9, y0 + 25, 11, { a: 0.55 * (0.6 + 0.4 * bk) });
      // 消して、書き直した答え
      if (q() < 0.3) { smudge(c, xa - 4, base - s * 0.5, glyphW(txt, s) + 24, s * 1.2, q); handText(c, ANS[(g + 2) % 5][(k + 3) % NR], xa + 6, base + 1, s, q, { a: 0.12 * bk }); }
      var xe = handText(c, txt, xa, base, s, q, { a: 0.6 * bk, w: 1.05 }), m = q(), cy = base - s * 0.5;
      if (g === 1 && k === 0) hanamaru(c, (xa + xe) / 2, cy, Math.max(20, (xe - xa) / 2 + 12), q, { a: 0.62 * bk });
      else if (m < 0.6) maru(c, (xa + xe) / 2, cy, (xe - xa) / 2 + 8 + q() * 4, s * 0.72, q, { a: 0.62 * bk });
      else if (m < 0.88) { check(c, (xa + xe) / 2, cy, Math.min(26, s * 1.4), q, { a: 0.62 * bk }); handText(c, ANS[(g + 1) % 5][(k + 5) % NR], xe + 14, base - 4, 10, q, { c: RP, a: 0.5 * bk, w: 0.9 }); }
      else tri(c, xe + 14, cy, 13, q, { a: 0.6 * bk });
    }
    // 小計（赤ペンの数字）
    prt(c, '小計', L + 8, SUB + 18, 10, { a: 0.58 }); handText(c, String([10, 18, 15, 12, 7][g]), L + 196, BOT - 5, 17, q, { c: RD, a: 0.72, w: 1.6 }); prt(c, '点', L + 234, SUB + 19, 10, { a: 0.58 });
  }
  // 上の欄。遠い層はゆっくり動くので、ページの前半で塗った所に見える左の方へ、題・点数・名前の順にならべる
  function header(x, W, r) {
    prt(x, '2年　数学　確認テスト（第3回）', 34, 40, 17, { b: true, a: 0.6 }); prt(x, '時間 30分　答えは、すべて解答欄に書きなさい。', 36, 62, 10, { a: 0.5 });
    // 組・番・名前の欄（鉛筆で書いてある）
    var NX = 760; x.strokeStyle = PLb; x.lineWidth = 1; prt(x, '2年', NX, 56, 13, { a: 0.6 }); x.strokeRect(NX + 26.5, 36.5, 34, 26); prt(x, '組', NX + 66, 56, 13, { a: 0.6 }); x.strokeRect(NX + 84.5, 36.5, 44, 26); prt(x, '番', NX + 132, 56, 13, { a: 0.6 });
    prt(x, '名前', NX + 166, 56, 13, { a: 0.6 }); x.strokeRect(NX + 200.5, 30.5, 250, 34);
    wc.put(x, W, NX + 280, 200, 41, function (c, q) { handText(c, '3', -244, 58, 16, q, { a: 0.62, w: 1.1 }); handText(c, '28', -190, 58, 16, q, { a: 0.62, w: 1.1 }); handText(c, 'ミチ', -40, 60, 22, q, { a: 0.66, w: 1.3, n: 2 }); });
    // 点数の横に、小さなしょんぼり顔の落書き
    wc.put(x, W, 706, 30, 42, function (c, q) { pc(c, ring(0, 46, 10, 9.5, 14), q, { a: 0.5 }); pc(c, [[-6, 42], [-2, 43.5]], q, { a: 0.6, n: 1, os: 0 }); pc(c, [[6, 42], [2, 43.5]], q, { a: 0.6, n: 1, os: 0 }); pc(c, ring(0, 54, 4, 2.6, 8, 3.5, 5.9), q, { a: 0.6, n: 1 }); pen(c, [[7, 48], [8, 52], [6.5, 53.5], [5.5, 51.5], [7, 48]], { r: q, c: '#7fa6d8', a: 0.7, w: 0.9, j: 0.1, step: 2, os: 0 }); });
    // 得点の欄と、赤ペンの大きな点数
    var SX = 430; x.strokeStyle = PLb; x.lineWidth = 1.2; x.strokeRect(SX + 0.5, 10.5, 252, 80); x.lineWidth = 0.7; x.strokeRect(SX + 4.5, 14.5, 244, 72); prt(x, '得点', SX + 10, 30, 11, { a: 0.6 }); prt(x, '/100', SX + 214, 82, 11, { a: 0.55 });
    wc.put(x, W, SX + 120, 130, 43, function (c, q) {
      var xe = handText(c, '62', -62, 78, 54, q, { c: RD, a: 0.8, w: 3, n: 2, sl: 0.16 });
      rp(c, [[-70, 84], [xe + 4, 82]], q, { c: RD, a: 0.62, w: 1.8 }); rp(c, [[-64, 88], [xe - 4, 86.5]], q, { c: RD, a: 0.55, w: 1.5 });
      kana(c, 26, 40, 56, q, { c: RD, s: 9, a: 0.55, w: 1.1 }); handText(c, '!', 84, 41, 10, q, { c: RD, a: 0.6, w: 1.2 });
    });
    // 下のすみの、先生の一言と、刷った「裏へつづく」
    wc.put(x, W, 860, 120, 44, function (c, q) { kana(c, -60, 489, 96, q, { c: RD, s: 10, a: 0.5, w: 1.2 }); handText(c, '!', 40, 490, 11, q, { c: RD, a: 0.55, w: 1.2 }); rp(c, [[-62, 493], [50, 492]], q, { a: 0.4, w: 1.2 }); });
    prt(x, '－ 1 －', 640, 488, 10, { al: 'center', a: 0.5 }); prt(x, '（裏へつづく）', 1180, 488, 10, { a: 0.5 });
  }
  function testFar(x, W, H, r) {
    x.fillStyle = TP; x.fillRect(-4, -4, W + 8, H + 8);
    ghostClass(x, W);
    creases(x, W);
    table(x, W, r);
    header(x, W, r);
  }

  // ---------- 2-2 答案の山と、赤ペンと、修正テープ（まん中の層） ----------
  // 紙 1 枚。P: 4 つの角 [左上, 右上, 右下, 左下]。o: dog 角を折る長さ, rows 行, score 点数, marks ○ の数, ang 字のかたむき
  function sheet(c, q, P, o) {
    o = o || {}; var TL = P[0], TR = P[1], BR = P[2], BL = P[3], i, poly = P, A, B, F;
    if (o.dog) { A = lerp2(TR, TL, o.dog / Math.hypot(TL[0] - TR[0], TL[1] - TR[1])); B = lerp2(TR, BR, o.dog / Math.hypot(BR[0] - TR[0], BR[1] - TR[1])); F = [A[0] + B[0] - TR[0], A[1] + B[1] - TR[1]]; poly = [TL, A, B, BR, BL]; }
    hatch(c, poly.map(function (p) { return [p[0] + 3, p[1] + 3]; }), { r: q, a: 0.13, gap: 2.4, ang: -0.6 }); // 下に落ちる影
    hide(c, poly, '#fbfaf6');
    if (o.rows) { c.save(); c.strokeStyle = wc.rgba(PLb, 0.8); c.lineWidth = 0.7; for (i = 1; i <= o.rows; i++) { var t = i / (o.rows + 1), a = lerp2(TL, BL, t), b = lerp2(TR, BR, t); c.beginPath(); c.moveTo(a[0] + 2, a[1]); c.lineTo(b[0] - 2, b[1]); c.stroke(); } var m0 = lerp2(TL, TR, 0.2), m1 = lerp2(BL, BR, 0.2); c.beginPath(); c.moveTo(m0[0], m0[1] + 2); c.lineTo(m1[0], m1[1] - 2); c.stroke(); c.restore(); }
    for (i = 0; i < (o.marks || 0); i++) { var tt = (i + 1) / ((o.rows || 3) + 1), e0 = lerp2(TL, BL, tt), e1 = lerp2(TR, BR, tt), mp = lerp2(e0, e1, 0.32 + q() * 0.3); kana(c, mp[0] - 12, mp[1] - 1, 24, q, { s: 4, a: 0.4 }); if (q() < 0.7) maru(c, mp[0], mp[1] - 3, 14, 5, q, { a: 0.6, w: 1.1 }); else check(c, mp[0], mp[1] - 3, 9, q, { a: 0.6, w: 1.1 }); }
    if (o.score) { var sp = lerp2(lerp2(TL, BL, 0.3), lerp2(TR, BR, 0.3), 0.74); c.save(); c.translate(sp[0], sp[1]); c.rotate(o.ang || 0); var xe = handText(c, o.score, -14, 8, o.ss || 16, q, { c: RD, a: 0.8, w: 1.7 }); rp(c, [[-16, 11], [xe + 2, 10]], q, { c: RD, a: 0.6, w: 1.2 }); c.restore(); }
    pc(c, poly, q, { close: true, a: 0.55, step: 10 });
    if (o.dog) { hatch(c, [A, F, B].map(function (p) { return [p[0] - 2, p[1] + 2]; }), { r: q, a: 0.16, gap: 2, ang: 0.5 }); hide(c, [A, F, B], '#ebe6dc'); hatch(c, [A, F, B], { r: q, a: 0.1, gap: 2.2, ang: 1.1 }); pc(c, [A, F, B], q, { a: 0.6, step: 6 }); }
  }
  function sheetQuad(cx, by, w, h, ang, k) { // 机にねている紙（向こうのはしが少しせまい）
    var P = [[cx - w * 0.5 * k, by - h], [cx + w * 0.5 * k, by - h], [cx + w * 0.5, by], [cx - w * 0.5, by]]; return rot(P, ang, cx, by - h / 2);
  }
  function stackOf(c, q) { // 返ってきた答案の山。下が 0
    var i, n = 6;
    for (i = 0; i < n; i++) { var top = i === n - 1, P = sheetQuad((q() - 0.5) * 14, -i * 2.2, 196, 62, (q() - 0.5) * 0.14, 0.86); sheet(c, q, P, top ? { dog: 20, rows: 3, marks: 3, score: '88', ang: -0.04 } : i === n - 3 ? { rows: 3, score: '54', ss: 13 } : { rows: 0 }); }
    // 山の手前に、ずれて落ちた 1 枚の角
    var P2 = sheetQuad(118, 6, 90, 34, 0.32, 0.9); sheet(c, q, P2, { rows: 2 });
  }
  function redPen(c, q, L) { // 赤ペン（キャップをはずして、ねかせてある）。左のはしの中心が 0
    var h = 9, i;
    hatch(c, [[4, h * 0.7], [L - 8, h * 0.7], [L - 18, h * 1.7], [8, h * 1.7]], { r: q, a: 0.14, gap: 2.4, ang: -0.3 });
    var body = rc(0, -h / 2, L * 0.68, h); cp(c, body, q, RD, { a: 0.3, gap: 2.2, ang: 1.0, w: 1.8 }); pc(c, body, q, { close: true, a: 0.6 });
    var lab = rc(L * 0.16, -h / 2 + 0.5, L * 0.18, h - 1); hide(c, lab, '#fbf6ee'); pc(c, lab, q, { close: true, a: 0.4, n: 1 }); kana(c, L * 0.17, h * 0.25, L * 0.15, q, { s: 4, c: RD, a: 0.6 });
    var grip = rc(L * 0.68, -h / 2 + 0.8, L * 0.2, h - 1.6); hatch(c, grip, { r: q, c: '#8e2a2a', a: 0.55, gap: 1.4, ang: 1.1 }); pc(c, grip, q, { close: true, a: 0.6 }); for (i = 1; i < 7; i++) pc(c, [[L * 0.68 + i * L * 0.028, -h / 2 + 1], [L * 0.68 + i * L * 0.028, h / 2 - 1]], q, { a: 0.35, n: 1, os: 0, w: 0.6 });
    pc(c, [[L * 0.88, -h / 2 + 1], [L * 0.98, -1], [L * 0.98, 1], [L * 0.88, h / 2 - 1]], q, { a: 0.65 }); rp(c, [[L * 0.98, 0], [L + 2, 0.3]], q, { c: RD, a: 0.9, w: 1.8 });
    pen(c, [[5, -h / 2 + 2], [L * 0.62, -h / 2 + 2]], { r: q, c: '#ffffff', a: 0.7, w: 1.3, j: 0.2, step: 30, os: 0 });
    hatch(c, rc(-7, -h / 2 + 1, 7, h - 2), { r: q, c: '#8e2a2a', a: 0.5, gap: 1.4 }); pc(c, rc(-7, -h / 2 + 1, 7, h - 2), q, { close: true, a: 0.5, n: 1 });
    // ペン先のそばの、赤いにじみ
    c.fillStyle = wc.rgba(RD, 0.35); c.beginPath(); c.ellipse(L + 6, 5, 3.2, 1.6, 0.2, 0, 7); c.fill();
  }
  function penCap(c, q) { // キャップ（クリップつき）。左のはしの中心が 0
    var B = rc(0, -6, 40, 12); cp(c, B, q, RD, { a: 0.36, gap: 2, w: 1.8, ang: 1 }); pc(c, B, q, { close: true, a: 0.6 }); pc(c, [[40, -6], [44, -3], [44, 3], [40, 6]], q, { a: 0.6 });
    pc(c, [[6, -6], [6, -9], [34, -9], [36, -6]], q, { a: 0.6 }); pen(c, [[4, -3], [34, -3]], { r: q, c: '#ffffff', a: 0.6, w: 1.1, j: 0.2, step: 20, os: 0 });
  }
  function corrTape(c, q) { // 修正テープ。テープの出口が 0、下が 0
    kana(c, -176, -1, 160, q, { s: 9, a: 0.55 }); // まちがえた字（テープでかくれる）
    var T = [[-182, -10], [-2, -9], [-2, -1], [-182, -2]];
    hatch(c, T.map(function (p) { return [p[0] + 2, p[1] + 2]; }), { r: q, a: 0.16, gap: 2, ang: -0.4 }); hide(c, T, '#ffffff'); pc(c, T, q, { close: true, a: 0.22, n: 1, step: 30 });
    handText(c, 'x=4', -150, -2.5, 8, q, { a: 0.6, w: 0.9 }); // テープの上に、書き直した答え
    var Bd = [[-2, -4], [-8, -20], [2, -38], [40, -46], [82, -42], [100, -28], [98, -10], [70, -2], [20, -1]];
    hide(c, Bd, '#fbfaf6'); cp(c, Bd, q, LB, { a: 0.26, gap: 2.6, w: 2 }); pc(c, Bd, q, { close: true, a: 0.62, step: 8 });
    hide(c, ring(52, -24, 15, 14, 18), '#ffffff'); pc(c, ring(52, -24, 15, 14, 18), q, { a: 0.55, n: 1 }); pc(c, ring(52, -24, 10, 9.5, 14), q, { a: 0.35, n: 1 }); pc(c, ring(52, -24, 4, 4, 8), q, { a: 0.55, n: 1 });
    var i; for (i = 0; i < 3; i++) { var a = i * 2.094 + 0.4; pc(c, [[52 + Math.cos(a) * 4, -24 + Math.sin(a) * 4], [52 + Math.cos(a) * 9.5, -24 + Math.sin(a) * 9]], q, { a: 0.4, n: 1, os: 0 }); }
    pc(c, [[-2, -4], [-12, -6], [-12, -2], [-2, -1]], q, { a: 0.6 }); kana(c, 72, -10, 22, q, { s: 4, a: 0.5 });
  }
  function stamp(c, q, R) { // 先生の はんこ（かすれた、ピンクの丸）
    function broken(P, a, w) { var i, k = 0; while (k < P.length - 1) { var n = 2 + Math.floor(q() * 5), seg = P.slice(k, Math.min(P.length, k + n + 1)); if (q() > 0.18 && seg.length > 1) pen(c, seg, { r: q, c: PK, a: a, w: w, j: 0.3, step: 4, os: 0 }); k += n; } }
    broken(ring(0, 0, R, R, 40), 0.7, 2.2); broken(ring(0, 0, R * 0.8, R * 0.8, 32), 0.6, 1.2);
    broken(ring(-R * 0.26, -R * 0.12, R * 0.1, R * 0.08, 8, 3.3, 6.1), 0.75, 1.4); broken(ring(R * 0.26, -R * 0.12, R * 0.1, R * 0.08, 8, 3.3, 6.1), 0.75, 1.4); broken(ring(0, R * 0.12, R * 0.34, R * 0.26, 12, 0.3, 2.84), 0.75, 1.5);
    var i; for (i = 0; i < 5; i++) { var a = -1.57 + i * 1.2566; broken(ring(Math.cos(a) * R * 0.5, -R * 0.55 + Math.sin(a) * R * 0.1 - 2, R * 0.1, R * 0.1, 8), 0.5, 1); }
  }
  function flyingSheet(c, q) { // 空をまう答案（点数は 34）
    var P = rot([[-46, -32], [46, -36], [50, 30], [-44, 34]], 0.34, 0, 0); sheet(c, q, P, { dog: 14, rows: 4, marks: 2, score: '34', ss: 13, ang: 0.34 });
    var i; for (i = 0; i < 3; i++) pc(c, smooth([[-70 - i * 6, -10 + i * 14], [-96 - i * 8, -14 + i * 16], [-122 - i * 6, -8 + i * 18]], 1), q, { a: 0.34, n: 1 });
  }
  function testMid(x, W, H, r) {
    wc.put(x, W, 210, 140, 2, function (c, q) { c.translate(0, 474); stackOf(c, q); });
    wc.put(x, W, 610, 110, 3, function (c, q) { c.translate(-80, 464); c.rotate(-0.14); redPen(c, q, 150); });
    wc.put(x, W, 720, 40, 4, function (c, q) { c.translate(0, 476); c.rotate(0.28); penCap(c, q); });
    wc.put(x, W, 960, 200, 5, function (c, q) { c.translate(0, 476); corrTape(c, q); });
    wc.put(x, W, 470, 70, 6, function (c, q) { hanamaru(c, 0, 110, 44, q, { a: 0.42, w: 2 }); });
    wc.put(x, W, 790, 40, 7, function (c, q) { c.translate(0, 78); stamp(c, q, 24); kana(c, -26, 38, 52, q, { s: 6, c: PK, a: 0.6, w: 1 }); });
    wc.put(x, W, 1120, 150, 8, function (c, q) { c.translate(0, 130); flyingSheet(c, q); });
    wc.put(x, W, 60, 30, 9, function (c, q) { c.translate(0, 476); var P = [[-12, 0], [-12, -12], [10, -12], [12, -9], [12, -3], [-8, -3], [-8, -9], [8, -9]]; pen(c, P, { r: q, c: '#5c6070', a: 0.75, w: 1.2, j: 0.15, step: 4, os: 0 }); }); // ゼムクリップ
  }

  // ---------- 2-2 机のはし（近い層） ----------
  function woodPencil(c, q, L) { // 木の鉛筆（緑、六角）。けずった先が右
    var h = 10, i;
    hatch(c, [[8, h * 0.6], [L - 10, h * 0.6], [L - 20, h * 1.6], [12, h * 1.6]], { r: q, a: 0.15, gap: 2.6, ang: -0.3 });
    var B = rc(0, -h / 2, L * 0.82, h); cp(c, B, q, '#5f9474', { a: 0.4, gap: 2, w: 1.8, ang: 1.0, mul: false }); pc(c, B, q, { close: true, a: 0.62 }); pc(c, [[2, -h / 6], [L * 0.81, -h / 6]], q, { a: 0.3, n: 1, step: 40 }); pc(c, [[2, h / 6], [L * 0.81, h / 6]], q, { a: 0.3, n: 1, step: 40 });
    kana(c, L * 0.2, h * 0.2, L * 0.18, q, { s: 4, c: '#c9a64a', a: 0.8 }); // 金色の文字
    var cone = [[L * 0.82, -h / 2], [L * 0.97, -1.5], [L * 0.97, 1.5], [L * 0.82, h / 2]]; cp(c, cone, q, WOOD, { a: 0.5, gap: 1.8, w: 1.6, mul: false }); pc(c, cone, q, { a: 0.6 });
    pc(c, [[L * 0.82, -h / 2], [L * 0.84, -h / 4], [L * 0.82, 0], [L * 0.84, h / 4], [L * 0.82, h / 2]], q, { a: 0.5, n: 1, step: 2 });
    var tip = [[L * 0.93, -2.2], [L, 0], [L * 0.93, 2.2]]; hatch(c, tip, { r: q, a: 0.8, gap: 0.9, w: 1 }); pc(c, tip, q, { a: 0.8, n: 1 });
    pc(c, ring(0, 0, 2, h / 2, 10, 1.6, 4.7), q, { a: 0.55, n: 1 }); c.fillStyle = wc.rgba(GR, 0.7); c.beginPath(); c.arc(-1, 0, 1.6, 0, 7); c.fill();
    for (i = 0; i < 3; i++) pen(c, [[L + 8 + i * 9, 5 + (q() - 0.5) * 4], [L + 13 + i * 9, 5.5 + (q() - 0.5) * 4]], { r: q, c: GR, a: 0.7, w: 1.1, j: 0.1, step: 4, os: 0 }); // 折れた芯
  }
  function eraser2(c, q) { // 角がすり減った消しゴム（紙のケースつき）。下が 0
    var b = [[-30, 0], [-31, -14], [-27, -20], [24, -21], [27, -18], [27, 0]]; hide(c, b, '#ffffff'); pc(c, b, q, { close: true, a: 0.55, step: 8 });
    var s = rc(-8, -23, 28, 24); hide(c, s, '#ffffff'); hatch(c, rc(-8, -23, 28, 8), { r: q, c: '#6f9fe0', a: 0.55, gap: 1.6, w: 1.4 }); hatch(c, rc(-8, -7, 28, 8), { r: q, c: '#3a3c48', a: 0.5, gap: 1.6, w: 1.4 }); pc(c, s, q, { close: true, a: 0.65 });
    hatch(c, [[-30, 2], [27, 2], [36, 6], [-22, 6]], { r: q, a: 0.15, gap: 2.4 }); pen(c, [[-27, -16], [-27, -4]], { r: q, c: '#9a9aa6', a: 0.5, w: 2.2, j: 0.3, step: 4, os: 0 });
  }
  function testNear(x, W, H, r) {
    // 答案用紙の下のはしと、その下の机（木目）
    var i; hide(x, [[-4, 494], [W + 4, 494], [W + 4, 548], [-4, 548]], '#efe2c8'); hatch(x, [[-4, 494], [W + 4, 494], [W + 4, 548], [-4, 548]], { r: r, c: '#d6b078', a: 0.12, gap: 3.2, w: 1.6, ang: -0.12 });
    for (i = 0; i < 7; i++) { var P = [], X, y0 = 500 + i * 6.5 + r() * 3, ph = r() * 6.28; for (X = -4; X <= W + 4; X += 40) P.push([X, y0 + Math.sin(X / W * 6.2832 * (2 + i % 3) + ph) * 2.2]); pen(x, P, { r: r, c: '#a07850', a: 0.2 + r() * 0.12, w: 0.8, j: 0.3, step: 40, os: 0 }); }
    wc.put(x, W, 860, 30, 2, function (c, q) { pen(c, ring(0, 512, 9, 3, 14), { r: q, c: '#a07850', a: 0.3, w: 0.8, j: 0.2, step: 3, os: 0 }); pen(c, ring(0, 512, 15, 5, 16), { r: q, c: '#a07850', a: 0.22, w: 0.8, j: 0.2, step: 3, os: 0 }); }); // 木のふし
    hatch(x, [[-4, 494], [W + 4, 494], [W + 4, 500], [-4, 500]], { r: r, a: 0.14, gap: 2.2, ang: -0.4 }); x.fillStyle = wc.rgba(PLb, 0.9); x.fillRect(-4, 493.4, W + 8, 1.2);
    hatch(x, [[-4, 532], [W + 4, 532], [W + 4, 548], [-4, 548]], { r: r, c: '#b48a5a', a: 0.22, gap: 2.2, ang: 0.3 }); pc(x, [[-4, 532], [W + 4, 532]], r, { a: 0.4, step: 60 });
    wc.put(x, W, 300, 120, 3, function (c, q) { c.translate(-105, 510); c.rotate(-0.035); woodPencil(c, q, 210); });
    wc.put(x, W, 760, 40, 4, function (c, q) { c.translate(0, 514); c.rotate(0.06); eraser2(c, q); });
    wc.put(x, W, 812, 60, 5, function (c, q) { crumbs(c, q, 0, 510, 16, 80); });
    wc.put(x, W, 690, 40, 6, function (c, q) { crumbs(c, q, 0, 506, 6, 40); });
    wc.put(x, W, 1080, 60, 7, function (c, q) { crumbs(c, q, 0, 508, 9, 70); });
    wc.put(x, W, 120, 40, 8, function (c, q) { crumbs(c, q, 0, 512, 5, 40); });
  }

  // ---------- 2-2 道の上の物 ----------
  function haz2(x, r, R, th) { // 鉛筆でぬりつぶした、まちがいの答え
    var P = wc.blobPts(0, 0, R * 0.6, R * 0.52, 11, r, 0.4), i;
    hatch(x, P, { r: r, c: th.hazCol, a: 0.6, gap: 1.6, w: 1.3, ang: -0.9 }); hatch(x, P, { r: r, c: th.hazCol, a: 0.5, gap: 1.8, w: 1.2, ang: 0.7 }); hatch(x, P, { r: r, c: th.hazCol, a: 0.4, gap: 2.2, w: 1, ang: 0 });
    for (i = 0; i < 2; i++) { var Q = [], k, a = r() * 6.28; for (k = 0; k < 22; k++) { a += 0.9 + r() * 1.2; var d = R * (0.3 + r() * 0.42); Q.push([Math.cos(a) * d, Math.sin(a) * d * 0.9]); } pen(x, smooth(Q, 2), { r: r, c: th.hazCol, a: 0.85, w: R * 0.045, j: 0.3, step: 6, os: 0 }); }
    for (i = 0; i < 9; i++) { var b = i / 9 * 6.28 + r() * 0.4, r0 = R * 0.6, r1 = R * (0.86 + r() * 0.12); pen(x, [[Math.cos(b) * r0, Math.sin(b) * r0], [Math.cos(b + 0.08) * r1, Math.sin(b + 0.08) * r1]], { r: r, c: th.hazCol, a: 0.85, w: R * 0.05, j: 0.2, step: 6, os: 0 }); }
  }

  TH.test = {
    pal: { paper: '#f9f7f2', top: '#f8f5ef', mid: '#f9f6f1', bot: '#f3efe8', cloud: '#ffffff', sun: '#ffeee6', g1: '#d2cccb', g2: '#e0dad7', g3: '#ebe6e1', fog: '#f8f5f0', grid: '#a9a4b6', pencil: '#5a5c67', ink: '#23358a' },
    sun: [0, 0, 0], cloud: 0, fog: [0.1, 0.2, 0.12, 0.18], ground: 0, light: '#ffd25a', weather: 'dust', dark: 0, hazCol: '#2e2c3a', printCol: 'rgba(50,48,70,1)', dense: 0.6,
    // テストが返ってくる間は少し青白く、終わりの ○ のころ、紙が少しあたたかくなる
    mood: function (sim) { var t = sim.stageT(); if (sim.stage.boss) return [[1, 1, 1], 0]; return t < 26 ? [[0.95, 0.98, 1.06], 0.22 * K.smooth((t - 4) / 10) * (1 - K.smooth((t - 22) / 4))] : [[1.08, 0.97, 0.93], 0.3 * K.smooth((t - 26) / 6)]; },
    far: testFar, mid: testMid, near: testNear,
    flora: [
      { p: 3, h: [8, 12], w: 1.3, draw: function (c, r, h) { maru(c, 0, -h * 0.5, h * 0.42, h * 0.36, r, { a: 0.72, w: 1.2 }); } }, // 小さな ○
      { p: 2, h: [9, 13], w: 1.2, draw: function (c, r, h) { check(c, 0, -h * 0.5, h * 0.9, r, { a: 0.7, w: 1.2 }); } }, // レ
      { p: 3, h: [8, 12], w: 1.6, draw: function (c, r, h) { crumbs(c, r, 0, -2, 3, h * 1.2); } }, // 消しかす
      { p: 2, h: [9, 13], w: 1.2, draw: function (c, r, h) { handText(c, String(Math.floor(r() * 10)), -h * 0.25, 0, h * 0.9, r, { a: 0.62, w: 1 }); } }, // 鉛筆の数字
      { p: 1, h: [9, 12], w: 1.2, draw: function (c, r, h) { tri(c, 0, -h * 0.5, h * 0.9, r, { a: 0.7, w: 1.2 }); } }, // △
      { p: 2, h: [8, 12], w: 2, draw: function (c, r, h) { var x0 = -h * 0.9; x0 = handText(c, String(1 + Math.floor(r() * 9)), x0, 0, h * 0.7, r, { a: 0.5, w: 0.8 }); x0 = handText(c, r() > 0.5 ? '+' : '-', x0, 0, h * 0.7, r, { a: 0.5, w: 0.8 }); handText(c, String(1 + Math.floor(r() * 9)), x0, 0, h * 0.7, r, { a: 0.5, w: 0.8 }); } }, // 計算のあと
      { p: 1, h: [12, 16], w: 1.1, draw: function (c, r, h) { hanamaru(c, 0, -h * 0.55, h * 0.42, r, { a: 0.7, w: 1.1 }); } } // 小さな花丸
    ],
    props: [
      { p: 2, h: [62, 80], w: 0.9, draw: function (c, r, h) { // 花丸の花（くきと葉は鉛筆）
        var R = h * 0.22, cy = -h + R * 1.05; pc(c, smooth([[0, 0], [h * 0.04, -h * 0.4], [-h * 0.02, cy + R * 0.9]], 1), r, { a: 0.6, w: 1.1 });
        [-1, 1].forEach(function (s) { var y = -h * (0.25 + (s > 0 ? 0.14 : 0)), lf = [[0, y], [s * h * 0.12, y - h * 0.08], [s * h * 0.22, y - h * 0.04], [s * h * 0.12, y + h * 0.02]]; hatch(c, lf, { r: r, c: '#8ea24a', a: 0.5, gap: 1.6, w: 1.2 }); pc(c, lf, r, { close: true, a: 0.55, n: 1, step: 4 }); });
        hanamaru(c, 0, cy, R, r, { a: 0.85, w: 1.6, c: RD }); } },
      { p: 2, h: [80, 100], w: 0.42, draw: function (c, r, h) { // 立っている鉛筆
        var w = h * 0.1, B = rc(-w / 2, -h * 0.84, w, h * 0.84); cp(c, B, r, '#5f9474', { a: 0.42, gap: 1.8, w: 1.6, mul: false }); pc(c, B, r, { close: true, a: 0.62, step: 8 }); pc(c, [[0, -h * 0.84], [0, 0]], r, { a: 0.3, n: 1, step: 20 });
        var cone = [[-w / 2, -h * 0.84], [0, -h], [w / 2, -h * 0.84]]; cp(c, cone, r, WOOD, { a: 0.5, gap: 1.6, w: 1.4, mul: false }); pc(c, cone, r, { a: 0.6, step: 4 }); hatch(c, [[-w * 0.16, -h * 0.95], [0, -h], [w * 0.16, -h * 0.95]], { r: r, a: 0.9, gap: 0.8 });
        crumbs(c, r, 0, -1, 4, h * 0.5); } },
      { p: 1, h: [60, 76], w: 0.9, draw: function (c, r, h) { // 「100」の旗（いつか とりたい点数）
        pc(c, [[0, 0], [0, -h]], r, { a: 0.7, w: 1.4 }); var F = [[0, -h], [h * 0.5, -h * 0.86], [0, -h * 0.7]]; hide(c, F, '#fffaf4'); hatch(c, F, { r: r, c: PK, a: 0.5, gap: 1.8, w: 1.4 }); pc(c, F, r, { close: true, a: 0.6, n: 1, step: 4 });
        handText(c, '100', h * 0.03, -h * 0.8, h * 0.1, r, { c: RD, a: 0.85, w: 1, sl: 0.05 }); hatch(c, [[-1, 0], [1, 0], [h * 1.1, h * 0.06], [h * 1.06, h * 0.1]], { r: r, a: 0.2, gap: 1.6 }); } },
      { p: 1, h: [40, 50], w: 1.6, draw: function (c, r, h) { // 先生の はんこ と、押したあと
        var w = h * 0.24; pc(c, rc(-w, -h * 0.5, w * 2, h * 0.5), r, { close: true, a: 0.6 }); cp(c, rc(-w, -h * 0.5, w * 2, h * 0.5), r, '#c9a070', { a: 0.4, mul: false });
        pc(c, ring(0, -h * 0.5, w * 0.5, w * 0.18, 10, 3.14, 6.28), r, { a: 0.55, n: 1 }); pc(c, [[-w * 0.5, -h * 0.5], [-w * 0.34, -h * 0.9], [w * 0.34, -h * 0.9], [w * 0.5, -h * 0.5]], r, { a: 0.6 }); pc(c, ring(0, -h * 0.92, w * 0.4, w * 0.2, 12), r, { a: 0.6 });
        hatch(c, rc(-w, -2, w * 2, 2), { r: r, c: '#c04a6a', a: 0.7, gap: 1 }); c.save(); c.translate(w * 2.7, -h * 0.25); stamp(c, r, h * 0.2); c.restore(); } }
    ],
    buried: [
      { p: 2, h: [12, 16], w: 1.6, center: true, draw: function (c, r, h) { pen(c, [[-h * 0.6, h * 0.2], [-h * 0.6, -h * 0.1], [h * 0.6, -h * 0.1], [h * 0.6, h * 0.2]], { r: r, c: '#5c6070', a: 0.85, w: 1.4, j: 0.1, step: 4, os: 0 }); } }, // ホッチキスのしん
      { p: 2, h: [14, 18], w: 1.4, center: true, draw: function (c, r, h) { var i; for (i = 0; i < 3; i++) pen(c, [[-h * 0.5 + i * h * 0.3, (r() - 0.5) * h * 0.4], [-h * 0.3 + i * h * 0.3, (r() - 0.5) * h * 0.4]], { r: r, c: GR, a: 0.85, w: 1.3, j: 0.1, step: 4, os: 0 }); } }, // 折れた芯
      { p: 2, h: [14, 20], w: 1.3, center: true, draw: function (c, r, h) { var P = wc.blobPts(0, 0, h * 0.42, h * 0.36, 9, r, 0.5); hide(c, P, '#f4f1ea'); pc(c, P, r, { close: true, a: 0.6, step: 3, n: 1 }); var i; for (i = 0; i < 4; i++) pc(c, [[(r() - 0.5) * h * 0.6, (r() - 0.5) * h * 0.5], [(r() - 0.5) * h * 0.6, (r() - 0.5) * h * 0.5]], r, { a: 0.4, n: 1, os: 0 }); } }, // まるめた紙
      { p: 1, h: [12, 16], w: 1.3, center: true, draw: function (c, r, h) { maru(c, 0, 0, h * 0.4, h * 0.34, r, { a: 0.6, w: 1.1 }); } } // 消えかけの ○
    ],
    haz: haz2
  };

  // ---------- 2-3 方眼紙（遠い層） ----------
  // 方眼: 1 目 6.4（1280 をちょうど 200 に分ける）、5 目と 10 目は少し太い
  function graphPaper(x, W, H) {
    var i; x.fillStyle = GP; x.fillRect(-4, -4, W + 8, H + 8);
    for (i = 0; i * 6.4 <= W + 0.1; i++) { var k = i % 10 === 0 ? 2 : i % 5 === 0 ? 1 : 0; x.fillStyle = [GQ0, GQ1, GQ2][k]; x.fillRect(i * 6.4 - [0.3, 0.4, 0.55][k], -4, [0.6, 0.8, 1.1][k], H + 8); }
    for (i = 0; i * 6.4 <= H + 6; i++) { var k2 = i % 10 === 0 ? 2 : i % 5 === 0 ? 1 : 0; x.fillStyle = [GQ0, GQ1, GQ2][k2]; x.fillRect(-4, i * 6.4 - [0.3, 0.4, 0.55][k2], W + 8, [0.6, 0.8, 1.1][k2]); }
  }
  function arrow(c, a, b, r, o) { var d = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d; pc(c, [a, b], r, Object.assign({ a: 0.6, w: 1.1, j: 0.2, step: 40 }, o || {})); pc(c, [[b[0] - ux * 10 - uy * 4.5, b[1] - uy * 10 + ux * 4.5], b, [b[0] - ux * 10 + uy * 4.5, b[1] - uy * 10 - ux * 4.5]], r, Object.assign({ a: 0.6, w: 1.1, j: 0.2, n: 1, os: 0 }, o || {})); }
  function dot(c, x, y, rr, a) { c.fillStyle = wc.rgba(GR, a || 0.75); c.beginPath(); c.arc(x, y, rr || 2.3, 0, 7); c.fill(); }
  function plane(c, q) { // (A) 座標と、放物線 y = ½x² と、直線 y = x + 4（原点 (224, 320)、1 目盛り 32）
    var O = [224, 320], U = 32, i, u, P = [], Ln = [];
    function S(u, v) { return [O[0] + u * U, O[1] - v * U]; }
    // 2 つの線にはさまれた所を、黄色の色鉛筆で
    var reg = []; for (u = -2; u <= 4.001; u += 0.25) reg.push(S(u, u + 4)); for (u = 4; u >= -2.001; u -= 0.25) reg.push(S(u, u * u / 2)); cp(c, reg, q, YE, { a: 0.22, gap: 3.2, w: 2.4 });
    arrow(c, [28, O[1]], [528, O[1]], q, { a: 0.46 }); arrow(c, [O[0], 504], [O[0], 26], q);
    mtext(c, 'x', 530, O[1] + 16, 15, q); mtext(c, 'y', O[0] + 8, 32, 15, q); mtext(c, 'O', O[0] - 14, O[1] + 15, 13, q);
    for (i = -6; i <= 9; i++) { if (!i) continue; var tx = O[0] + i * U; pc(c, [[tx, O[1] - 3.5], [tx, O[1] + 3.5]], q, { a: 0.5, n: 1, os: 0, j: 0.2 }); if (i % 2 === 0) mtext(c, String(i), tx - (i < 0 ? 7 : 3), O[1] + 15, 10, q, { a: 0.5 }); }
    for (i = -5; i <= 8; i++) { if (!i) continue; var ty = O[1] - i * U; pc(c, [[O[0] - 3.5, ty], [O[0] + 3.5, ty]], q, { a: 0.5, n: 1, os: 0, j: 0.2 }); if (i % 2 === 0) mtext(c, String(i), O[0] - (i < 0 ? 19 : 14), ty + 4, 10, q, { a: 0.5 }); }
    for (u = -3.75; u <= 4.3; u += 0.125) P.push(S(u, u * u / 2)); pc(c, P, q, { a: 0.56, w: 1.15, step: 8 });
    pen(c, P.slice(4, 40), { r: q, c: LB, a: 0.5, w: 2.4, j: 0.9, step: 8, os: 0, mul: true }); // 水色でなぞった
    for (u = -6.5; u <= 4.6; u += 0.5) Ln.push(S(u, u + 4)); pc(c, Ln, q, { a: 0.5, j: 0.25, step: 30 });
    // 交わる点 A(-2, 2) と B(4, 8)。軸への点線
    c.save(); c.setLineDash([3, 4]); [[-2, 2], [4, 8]].forEach(function (p) { var s = S(p[0], p[1]); pc(c, [s, [s[0], O[1]]], q, { a: 0.35, n: 1, os: 0, j: 0.2, step: 40 }); pc(c, [s, [O[0], s[1]]], q, { a: 0.35, n: 1, os: 0, j: 0.2, step: 40 }); }); c.restore();
    var A = S(-2, 2), B = S(4, 8); dot(c, A[0], A[1]); dot(c, B[0], B[1]); mtext(c, 'A', A[0] - 18, A[1] - 4, 13, q); mtext(c, 'B', B[0] + 7, B[1] + 4, 13, q);
    mtext(c, 'y = ½x²', S(-3.6, 6.6)[0] - 6, S(-3.6, 6.6)[1], 15, q); mtext(c, 'y = x + 4', S(-6.2, -1.1)[0], S(-6.2, -1.1)[1] - 4, 13, q, { a: 0.5 });
    // 立方体をかいて消した落書き（紙の国には「上」がない）と、四角
    pc(c, rc(56, 64, 24, 24), q, { close: true, a: 0.45, n: 1 }); pc(c, rc(66, 56, 24, 24), q, { close: true, a: 0.35, n: 1 }); [[56, 64], [80, 64], [80, 88], [56, 88]].forEach(function (p) { pc(c, [p, [p[0] + 10, p[1] - 8]], q, { a: 0.35, n: 1, os: 0 }); });
    pc(c, [[50, 58], [98, 94]], q, { a: 0.5, n: 1 }); pc(c, [[106, 74], [126, 74]], q, { a: 0.5, n: 1 }); pc(c, [[121, 70], [126, 74], [121, 78]], q, { a: 0.5, n: 1, os: 0 }); pc(c, rc(134, 64, 22, 22), q, { close: true, a: 0.55 }); cp(c, rc(134, 64, 22, 22), q, YE, { a: 0.4 });
    mtext(c, '?', 92, 58, 12, q, { a: 0.5 });
  }
  function compassCircle(c, q) { // (B) コンパスでかいた円（中心 (700, 240)、半径 150）と、内側の正六角形
    var cx = 700, cy = 240, R = 150, P = [], i, a0 = 0.35;
    var hx = ngon(cx, cy, R, 6, -1.5708); cp(c, hx, q, PN, { a: 0.2, gap: 3.4, w: 2.4, ang: 0.6 });
    for (i = 0; i <= 150; i++) { var a = a0 + i / 150 * (6.2832 + 0.2), k = 1 + 0.0035 * Math.sin(a * 3 + 1); P.push([cx + Math.cos(a) * R * k, cy + Math.sin(a) * R * k]); }
    pen(c, P, { r: q, c: GR, a: 0.58, w: 1.15, j: 0.25, step: 6, os: 0 }); pen(c, P.slice(8, 120), { r: q, c: GR, a: 0.22, w: 0.8, j: 0.4, step: 10, os: 0 });
    pc(c, hx, q, { close: true, a: 0.45, j: 0.2, step: 30 });
    // 六角形の角ごとに、コンパスで切った小さな弧
    for (i = 0; i < 6; i++) { var v = hx[i], pv = hx[(i + 5) % 6], ang = Math.atan2(v[1] - pv[1], v[0] - pv[0]); pc(c, ring(pv[0], pv[1], R, R, 6, ang - 0.09, ang + 0.09), q, { a: 0.4, n: 1, os: 0, j: 0.2 }); }
    // 針のあなと、半径
    c.fillStyle = wc.rgba(GR, 0.7); c.beginPath(); c.arc(cx, cy, 1.6, 0, 7); c.fill(); pc(c, ring(cx, cy, 3.6, 3.6, 10), q, { a: 0.45, n: 1, os: 0 });
    var e = [cx + Math.cos(-0.55) * R, cy + Math.sin(-0.55) * R]; pc(c, [[cx, cy], e], q, { a: 0.5, j: 0.2, step: 40 }); dot(c, e[0], e[1], 1.8); mtext(c, 'r', (cx + e[0]) / 2 + 2, (cy + e[1]) / 2 - 6, 15, q); mtext(c, 'O', cx - 15, cy + 15, 13, q);
  }
  function sine(c, q) { // (C) y = sin x（軸は y = 100、2π が 320）
    var y0 = 100, x0 = 880, A = 38, P = [], Q = [], t;
    arrow(c, [862, y0], [1258, y0], q, { a: 0.5 }); pc(c, [[x0, 152], [x0, 48]], q, { a: 0.45, n: 1 });
    for (t = -0.3; t <= 7.4; t += 0.1) { P.push([x0 + t / 6.2832 * 320, y0 - A * Math.sin(t)]); Q.push([x0 + t / 6.2832 * 320, y0 - A * Math.cos(t)]); }
    pc(c, P, q, { a: 0.56, w: 1.1, step: 8 }); pen(c, P.slice(3, 34), { r: q, c: PN, a: 0.45, w: 2.4, j: 0.8, step: 8, os: 0, mul: true });
    c.save(); c.setLineDash([2, 4]); pc(c, Q, q, { a: 0.3, n: 1, step: 8 }); c.restore();
    ['π/2', 'π', '3π/2', '2π'].forEach(function (s, i) { var tx = x0 + (i + 1) * 80; pc(c, [[tx, y0 - 3], [tx, y0 + 3]], q, { a: 0.5, n: 1, os: 0 }); mtext(c, s, tx - 6, y0 + 16, 10, q, { a: 0.5 }); });
    mtext(c, 'y = sin x', 1000, 166, 14, q); mtext(c, '1', x0 - 12, y0 - A + 4, 10, q, { a: 0.5 }); pc(c, [[x0 - 3, y0 - A], [x0 + 3, y0 - A]], q, { a: 0.5, n: 1, os: 0 });
  }
  function protractor(c, q, cx, cy, R) { // (D) 分度器のスケッチ（下が 0 度の線）
    var i, out = ring(cx, cy, R, R, 40, 3.1416, 6.2832), inn = ring(cx, cy, R * 0.72, R * 0.72, 32, 3.1416, 6.2832);
    cp(c, out.concat(inn.slice().reverse()), q, LB, { a: 0.2, gap: 3, w: 2 });
    pc(c, out, q, { a: 0.5, step: 10 }); pc(c, inn, q, { a: 0.36, n: 1, step: 10 }); pc(c, [[cx - R - 8, cy], [cx + R + 8, cy]], q, { a: 0.5, j: 0.2, step: 40 });
    for (i = 0; i <= 36; i++) { var a = 3.1416 + i / 36 * 3.1416, L = i % 9 === 0 ? 13 : i % 2 === 0 ? 8 : 5; pc(c, [[cx + Math.cos(a) * R, cy + Math.sin(a) * R], [cx + Math.cos(a) * (R - L), cy + Math.sin(a) * (R - L)]], q, { a: 0.42, n: 1, os: 0, j: 0.15, w: 0.7 }); }
    for (i = 0; i <= 6; i++) { var b = 3.1416 + i / 6 * 3.1416; mtext(c, String(180 - i * 30), cx + Math.cos(b) * R * 0.84 - 7, cy + Math.sin(b) * R * 0.84 + 4, 8, q, { a: 0.45 }); }
    pc(c, ring(cx, cy, 7, 7, 10, 3.1416, 6.2832), q, { a: 0.5, n: 1 }); pc(c, [[cx, cy], [cx, cy - 9]], q, { a: 0.5, n: 1, os: 0 });
    // はかった角 60°
    var e = [cx + Math.cos(-1.0472) * (R + 18), cy + Math.sin(-1.0472) * (R + 18)]; pen(c, [[cx, cy], e], { r: q, c: GR, a: 0.55, w: 1.1, j: 0.2, step: 30, os: 1 }); pen(c, ring(cx, cy, 26, 26, 10, -1.0472, 0), { r: q, c: '#3c8fc8', a: 0.6, w: 1.3, j: 0.2, step: 4, os: 0 }); mtext(c, '60°', cx + 30, cy - 14, 12, q, { c: '#3c7fb8' });
  }
  function setSquare(c, q, P, cut, ticks) { // 三角定規（中がくりぬいてある）
    cp(c, P, q, LB, { a: 0.24, gap: 2.8, w: 2.2, ang: 0.9 }, cut); pc(c, P, q, { close: true, a: 0.52, j: 0.25, step: 30 }); pc(c, cut, q, { close: true, a: 0.38, n: 1, j: 0.25, step: 30 });
    if (ticks) { var i, a = P[ticks[0]], b = P[ticks[1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L; for (i = 1; i * 3.2 < L - 6; i++) { var t = i * 3.2, h = i % 10 === 0 ? 7 : i % 5 === 0 ? 5 : 3; pen(c, [[a[0] + ux * t, a[1] + uy * t], [a[0] + ux * t + uy * h, a[1] + uy * t - ux * h]], { r: q, c: GR, a: 0.36, w: 0.6, j: 0.1, step: 10, os: 0 }); } }
  }
  function graphFar(x, W, H, r) {
    graphPaper(x, W, H);
    wc.put(x, W, 270, 260, 11, function (c, q) { c.translate(-270, 0); plane(c, q); });
    wc.put(x, W, 700, 170, 12, function (c, q) { c.translate(-700, 0); compassCircle(c, q); });
    wc.put(x, W, 1060, 210, 13, function (c, q) { c.translate(-1060, 0); sine(c, q); });
    wc.put(x, W, 1040, 140, 14, function (c, q) { c.translate(-1040, 0); protractor(c, q, 1040, 470, 118); });
    wc.put(x, W, 1000, 110, 15, function (c, q) { c.translate(-1000, 0); setSquare(c, q, [[902, 300], [1092, 300], [902, 190]], [[918, 286], [1036, 286], [918, 218]], [0, 1]); pc(c, rc(902, 290, 10, 10), q, { close: true, a: 0.4, n: 1 }); pen(c, ring(1092, 300, 26, 26, 8, 3.1416, 3.1416 + 0.524), { r: q, c: GR, a: 0.5, w: 0.9, j: 0.2, step: 4, os: 0 }); mtext(c, '30°', 1040, 294, 10, q, { a: 0.55 }); });
    wc.put(x, W, 610, 70, 16, function (c, q) { c.translate(-610, 0); setSquare(c, q, [[560, 470], [662, 470], [560, 368]], [[574, 456], [626, 456], [574, 404]], [0, 2]); });
    wc.put(x, W, 790, 110, 17, function (c, q) { c.translate(-790, 0); mtext(c, 'x² + y² = r²', 688, 436, 15, q); mtext(c, 'S = πr²', 712, 462, 15, q); mtext(c, 'π ≒ 3.14', 740, 488, 13, q, { a: 0.55 }); hl2(c, [[704, 452], [770, 452], [770, 466], [704, 466]], q); });
  }
  function hl2(c, poly, q) { hatch(c, poly, { r: q, c: '#ffe55a', a: 0.32, w: 6, gap: 5, ang: -0.55, mul: true, cap: 'butt' }); } // 蛍光ペン

  // ---------- 2-3 多角形の人たちの町（まん中の層） ----------
  var FOLK = [YE, LB, PN];
  // 多角形の人。足もとが 0。kind: tri 三角 / sq 四角 / pent 五角 / hex 六角 / circ 円。hat: cap ベレー / top シルクハット / bow リボン / glass めがね / halo 輪
  function folk(c, q, kind, s, col, hat, o) {
    o = o || {}; var P, cx = 0, cy = -s * 0.5, top, ex, i;
    if (kind === 'tri') { P = [[-s * 0.46, 0], [s * 0.46, 0], [s * 0.04, -s * 1.06]]; cy = -s * 0.38; top = [s * 0.04, -s * 1.06]; }
    else if (kind === 'sq') { P = rot(rc(-s * 0.42, -s * 0.84, s * 0.84, s * 0.84), o.tilt || 0, 0, 0); cy = -s * 0.42; top = [0, -s * 0.84]; }
    else if (kind === 'pent') { var Rp = s * 0.52; P = ngon(0, -Rp * 0.81, Rp, 5); cy = -Rp * 0.81; top = P[0]; }
    else if (kind === 'hex') { var Rh = s * 0.48; P = ngon(0, -Rh * 0.87, Rh, 6, 0); cy = -Rh * 0.87; top = [0, -Rh * 1.74]; }
    else { P = ring(0, -s * 0.45, s * 0.45, s * 0.45, 20).slice(0, 20); cy = -s * 0.45; top = [0, -s * 0.9]; }
    hatch(c, [[-s * 0.4, 0], [s * 0.4, 0], [s * 1.25, 3.2], [s * 0.15, 4]], { r: q, a: 0.14, gap: 2, ang: -1.2 }); // 足もとの影
    hide(c, P, '#fbfcf8'); cp(c, P, q, col, { a: 0.46, gap: 2, w: 2 }); pc(c, P, q, { close: true, a: 0.66, w: 1.1, step: 6 });
    // 目（2 つの点）と、ほっぺ
    ex = (o.dir || 1) * s * 0.08; c.fillStyle = wc.rgba(GR, 0.85); [-1, 1].forEach(function (k) { c.beginPath(); c.ellipse(cx + ex + k * s * 0.11, cy - s * 0.04, s * 0.032, s * 0.045, 0, 0, 7); c.fill(); });
    if (o.smile !== false) pc(c, ring(cx + ex, cy + s * 0.06, s * 0.07, s * 0.04, 6, 0.4, 2.7), q, { a: 0.6, n: 1, os: 0, j: 0.1, step: 2 });
    // 帽子など
    if (hat === 'cap') { var tp = top; pc(c, [[tp[0] - s * 0.14, tp[1] + s * 0.1], [tp[0] - s * 0.02, tp[1] - s * 0.06], [tp[0] + s * 0.2, tp[1] - s * 0.02], [tp[0] + s * 0.16, tp[1] + s * 0.1]], q, { close: true, a: 0.65, n: 1, step: 3 }); hatch(c, [[tp[0] - s * 0.14, tp[1] + s * 0.1], [tp[0] - s * 0.02, tp[1] - s * 0.06], [tp[0] + s * 0.2, tp[1] - s * 0.02], [tp[0] + s * 0.16, tp[1] + s * 0.1]], { r: q, c: PN, a: 0.7, gap: 1.2, w: 1.2 }); }
    else if (hat === 'top') { var H0 = top[1]; pc(c, [[-s * 0.26, H0], [s * 0.26, H0]], q, { a: 0.75, w: 1.2, n: 1 }); var T = rc(-s * 0.16, H0 - s * 0.34, s * 0.32, s * 0.34); hatch(c, T, { r: q, a: 0.7, gap: 1.1, w: 1.1 }); pc(c, T, q, { close: true, a: 0.7, n: 1 }); hatch(c, rc(-s * 0.16, H0 - s * 0.1, s * 0.32, s * 0.06), { r: q, c: PN, a: 0.8, gap: 1, w: 1 }); }
    else if (hat === 'bow') { var b0 = top; [-1, 1].forEach(function (k) { var Bw = [[b0[0], b0[1]], [b0[0] + k * s * 0.18, b0[1] - s * 0.1], [b0[0] + k * s * 0.18, b0[1] + s * 0.08]]; hatch(c, Bw, { r: q, c: '#e0567e', a: 0.7, gap: 1, w: 1 }); pc(c, Bw, q, { close: true, a: 0.6, n: 1, step: 2 }); }); }
    else if (hat === 'glass') { [-1, 1].forEach(function (k) { pc(c, ring(cx + ex + k * s * 0.11, cy - s * 0.04, s * 0.08, s * 0.08, 10), q, { a: 0.6, n: 1, os: 0, step: 2 }); }); pc(c, [[cx + ex - s * 0.03, cy - s * 0.04], [cx + ex + s * 0.03, cy - s * 0.04]], q, { a: 0.6, n: 1, os: 0 }); }
    else if (hat === 'halo') { pen(c, ring(0, top[1] - s * 0.1, s * 0.22, s * 0.06, 14), { r: q, c: '#d9a520', a: 0.8, w: 1.2, j: 0.15, step: 2, os: 0 }); }
    else if (hat === 'board') { var mb = [[-s * 0.24, top[1] - s * 0.02], [0, top[1] - s * 0.12], [s * 0.24, top[1] - s * 0.02], [0, top[1] + s * 0.08]]; hatch(c, mb, { r: q, a: 0.75, gap: 1, w: 1 }); pc(c, mb, q, { close: true, a: 0.7, n: 1, step: 2 }); pc(c, [[s * 0.2, top[1] - s * 0.02], [s * 0.24, top[1] + s * 0.16]], q, { a: 0.6, n: 1, os: 0 }); }
    if (o.walk) for (i = 0; i < 3; i++) pc(c, [[-(o.dir || 1) * s * (0.6 + i * 0.12), -s * (0.2 + i * 0.16)], [-(o.dir || 1) * s * (0.85 + i * 0.12), -s * (0.2 + i * 0.16)]], q, { a: 0.4, n: 1, os: 0 }); // 動いている線
  }
  function pentHouse(c, q, R, col, o) { // 五角形の家（フラットランドの家は五角形）。下が 0
    o = o || {}; var P = ngon(0, -R * 0.81, R, 5), i;
    hatch(c, [[R * 0.6, 0], [R * 2.1, 3], [R * 1.9, 6], [R * 0.5, 2]], { r: q, a: 0.14, gap: 2, ang: -1.2 });
    hide(c, P, '#fbfcf8'); cp(c, P, q, col, { a: 0.36, gap: 2.4, w: 2.2 }); pc(c, P, q, { close: true, a: 0.66, w: 1.2, step: 8 }); pc(c, ngon(0, -R * 0.81, R * 0.9, 5), q, { close: true, a: 0.25, n: 1, step: 10 });
    var D = rc(-R * 0.14, -R * 0.42, R * 0.28, R * 0.42); hide(c, D, '#fbfcf8'); hatch(c, D, { r: q, c: '#b07a48', a: 0.4, gap: 1.6, w: 1.2 }); pc(c, D, q, { close: true, a: 0.65, n: 1 }); dot(c, R * 0.08, -R * 0.2, 1.2, 0.8);
    var Wd = rc(-R * 0.56, -R * 0.82, R * 0.3, R * 0.26); hide(c, Wd, '#ffffff'); cp(c, Wd, q, LB, { a: 0.45, gap: 1.6, w: 1.4 }); pc(c, Wd, q, { close: true, a: 0.6, n: 1 }); pc(c, [[-R * 0.41, -R * 0.82], [-R * 0.41, -R * 0.56]], q, { a: 0.5, n: 1, os: 0 });
    if (o.win2) { var W2 = rc(R * 0.26, -R * 0.82, R * 0.3, R * 0.26); hide(c, W2, '#ffffff'); cp(c, W2, q, YE, { a: 0.5, gap: 1.6, w: 1.4 }); pc(c, W2, q, { close: true, a: 0.6, n: 1 }); }
    if (o.plate) { pc(c, rc(-R * 0.2, -R * 1.18, R * 0.4, R * 0.14), q, { close: true, a: 0.5, n: 1 }); kana(c, -R * 0.17, -R * 1.06, R * 0.34, q, { s: 3.5, a: 0.55 }); }
    for (i = 0; i < 3; i++) pc(c, [[R * (0.8 + i * 0.12), 0], [R * (0.82 + i * 0.12), -R * (0.12 + (i % 2) * 0.08)]], q, { a: 0.45, n: 1, os: 0 }); // 草のつもりの短い線
  }
  function school(c, q, s) { // 四角い学校。下が 0
    var B = rc(-s / 2, -s, s, s), i, j;
    hatch(c, [[s / 2, 0], [s * 1.5, 3], [s * 1.4, 6], [s / 2 - 4, 2]], { r: q, a: 0.14, gap: 2, ang: -1.2 });
    hide(c, B, '#fbfcf8'); cp(c, B, q, '#f2e6c8', { a: 0.5, gap: 2.6, w: 2.2 }); pc(c, B, q, { close: true, a: 0.7, w: 1.2, step: 10 });
    pc(c, [[-s / 2 - 6, -s], [s / 2 + 6, -s]], q, { a: 0.6, n: 1 });
    for (j = 0; j < 2; j++) for (i = 0; i < 3; i++) { var w = rc(-s * 0.42 + i * s * 0.3, -s * 0.74 + j * s * 0.26, s * 0.18, s * 0.16); hide(c, w, '#ffffff'); cp(c, w, q, LB, { a: 0.45, gap: 1.6, w: 1.4 }); pc(c, w, q, { close: true, a: 0.55, n: 1 }); }
    var D = rc(-s * 0.13, -s * 0.24, s * 0.26, s * 0.24); hide(c, D, '#fbfcf8'); hatch(c, D, { r: q, c: '#b07a48', a: 0.4, gap: 1.6, w: 1.2 }); pc(c, D, q, { close: true, a: 0.65, n: 1 }); pc(c, [[0, -s * 0.24], [0, 0]], q, { a: 0.5, n: 1, os: 0 });
    // 時計（円と目もり）
    hide(c, ring(0, -s * 0.88, s * 0.08, s * 0.08, 14), '#ffffff'); pc(c, ring(0, -s * 0.88, s * 0.08, s * 0.08, 14), q, { a: 0.65, n: 1 }); pc(c, [[0, -s * 0.88], [s * 0.04, -s * 0.9]], q, { a: 0.7, n: 1, os: 0 }); pc(c, [[0, -s * 0.88], [0, -s * 0.94]], q, { a: 0.7, n: 1, os: 0 });
    // 旗
    pc(c, [[s * 0.36, -s], [s * 0.36, -s * 1.42]], q, { a: 0.7, w: 1.1 }); var F = [[s * 0.36, -s * 1.42], [s * 0.6, -s * 1.34], [s * 0.36, -s * 1.26]]; cp(c, F, q, PN, { a: 0.6, gap: 1.4, w: 1.4 }); pc(c, F, q, { close: true, a: 0.6, n: 1, step: 3 });
    pc(c, rc(-s * 0.3, -s * 1.12, s * 0.6, s * 0.1), q, { close: true, a: 0.5, n: 1 }); prt(c, '学校', 0, -s * 1.04, Math.max(6, s * 0.08), { al: 'center', a: 0.6, c: GR });
  }
  function sunTicks(c, q, R) { // 目もりのついた円の太陽
    cp(c, ring(0, 0, R, R, 20), q, YE, { a: 0.5, gap: 2.2, w: 2.4 }); pc(c, ring(0, 0, R, R, 28), q, { a: 0.62, w: 1.1, step: 6 });
    var i; for (i = 0; i < 36; i++) { var a = i / 36 * 6.2832, L = i % 9 === 0 ? 12 : i % 3 === 0 ? 8 : 4.5; pen(c, [[Math.cos(a) * (R + 3), Math.sin(a) * (R + 3)], [Math.cos(a) * (R + 3 + L), Math.sin(a) * (R + 3 + L)]], { r: q, c: i % 9 === 0 ? '#d29a10' : GR, a: 0.55, w: i % 9 === 0 ? 1.2 : 0.8, j: 0.15, step: 6, os: 0 }); }
    dot(c, 0, 0, 1.5, 0.7); mtext(c, '360°', R + 14, -R - 4, 9, q, { a: 0.5 });
  }
  function angleBird(c, q, s) { pc(c, [[-s, s * 0.35], [0, -s * 0.1], [s * 0.9, s * 0.4]], q, { a: 0.6, w: 1, n: 1, os: 0.5 }); pc(c, ring(0, -s * 0.1, s * 0.34, s * 0.34, 6, 0.4, 2.7), q, { a: 0.4, n: 1, os: 0 }); } // 角（∠）の鳥
  function graphMid(x, W, H, r) {
    // 町の地面は数直線（目もりだけ。つなぎ目は 1280 で一周する）
    var i; pc(x, [[-4, 474], [W + 4, 474]], r, { a: 0.5, step: 60 }); for (i = 0; i < 40; i++) pc(x, [[i * 32 + 16, 470], [i * 32 + 16, 478]], r, { a: 0.4, n: 1, os: 0 });
    wc.put(x, W, 140, 70, 2, function (c, q) { c.translate(0, 474); pentHouse(c, q, 52, YE, { plate: true, win2: true }); });
    wc.put(x, W, 540, 80, 3, function (c, q) { c.translate(0, 474); school(c, q, 100); });
    wc.put(x, W, 880, 50, 4, function (c, q) { c.translate(0, 474); pentHouse(c, q, 38, PN); });
    wc.put(x, W, 1190, 60, 5, function (c, q) { c.translate(0, 474); pentHouse(c, q, 46, LB, { win2: true }); });
    // 住人たち
    [[250, 'tri', 34, 0, 'cap', 1, true], [330, 'sq', 32, 1, 'top', -1, false], [410, 'tri', 22, 2, null, 1, false], [660, 'pent', 34, 2, 'bow', 1, true], [730, 'circ', 32, 0, 'halo', -1, false], [980, 'hex', 34, 1, 'glass', 1, false], [1040, 'tri', 24, 0, 'cap', -1, false], [1090, 'sq', 26, 2, 'board', 1, false]].forEach(function (f, k) {
      wc.put(x, W, f[0], 40, 10 + k, function (c, q) { c.translate(0, 474); folk(c, q, f[1], f[2], FOLK[f[3]], f[4], { dir: f[5], walk: f[6], tilt: (q() - 0.5) * 0.12 }); });
    });
    // 三角の子が投げた小さな円（点線の放物線）
    wc.put(x, W, 290, 60, 20, function (c, q) { var k; for (k = 0; k <= 12; k++) { var u = k / 12, px = -30 + u * 62, py = 444 - 46 * (1 - (2 * u - 1) * (2 * u - 1)); dot(c, px, py, 1, 0.5); } hide(c, ring(8, 400, 4.5, 4.5, 10), '#ffffff'); cp(c, ring(8, 400, 4.5, 4.5, 10), q, PN, { a: 0.7, gap: 1.2, w: 1.2 }); pc(c, ring(8, 400, 4.5, 4.5, 10), q, { a: 0.6, n: 1 }); });
    wc.put(x, W, 420, 70, 6, function (c, q) { c.translate(0, 74); sunTicks(c, q, 28); });
    [[640, 56, 9], [668, 80, 7], [1180, 128, 8], [1206, 112, 6]].forEach(function (b, k) { wc.put(x, W, b[0], 20, 30 + k, function (c, q) { c.translate(0, b[1]); angleBird(c, q, b[2]); }); });
    // 空にうかぶ、小さな点と線（点の国と線の国の人）
    wc.put(x, W, 860, 60, 40, function (c, q) { dot(c, -20, 150, 2, 0.8); mtext(c, '・', -16, 144, 9, q, { a: 0.4 }); pc(c, [[10, 168], [52, 168]], q, { a: 0.6, w: 1.2, n: 1 }); dot(c, 48, 168, 1.1, 0.9); });
  }

  // ---------- 2-3 ものさし と コンパス と けずりくず（近い層） ----------
  function ruler2(c, q, L, cm0) { // 透明なものさし（上のはしに目もり）。左上が 0
    var B = rc(0, 0, L, 48); hide(c, B, 'rgba(240,248,252,0.6)'); cp(c, B, q, LB, { a: 0.16, gap: 3, w: 2, ang: 0.9 }); pc(c, B, q, { close: true, a: 0.55, step: 40 });
    pen(c, [[4, 4], [L - 4, 4]], { r: q, c: '#ffffff', a: 0.8, w: 1.6, j: 0.2, step: 60, os: 0 });
    var i; for (i = 0; i * 3.2 <= L - 10; i++) { var x = 8 + i * 3.2, h = i % 10 === 0 ? 12 : i % 5 === 0 ? 8 : 4.5; pen(c, [[x, 0.5], [x, h]], { r: q, c: GR, a: 0.5, w: 0.6, j: 0.08, step: 20, os: 0 }); if (i % 10 === 0) prt(c, String(cm0 + i / 10), x, 22, 8, { al: 'center', a: 0.6, c: GR }); }
    prt(c, 'cm', L - 14, 40, 7, { a: 0.5, c: GR });
  }
  function compassTool(c, q) { // コンパス（横にねている）。つまみが 0
    var a1 = 0.1, a2 = 0.22, L = 150, i;
    pc(c, rc(-16, -5, 16, 10), q, { close: true, a: 0.6 }); hatch(c, rc(-16, -5, 16, 10), { r: q, a: 0.35, gap: 1.2 }); for (i = 1; i < 5; i++) pc(c, [[-16 + i * 3.2, -5], [-16 + i * 3.2, 5]], q, { a: 0.35, n: 1, os: 0 });
    hide(c, ring(6, 0, 7, 7, 12), '#f0f2f4'); pc(c, ring(6, 0, 7, 7, 12), q, { a: 0.65, n: 1 }); dot(c, 6, 0, 1.4, 0.8);
    [a1, a2].forEach(function (a, k) { var ex = 6 + Math.cos(a) * L, ey = Math.sin(a) * L, nx = -Math.sin(a), ny = Math.cos(a), w = 3.2; var Lg = [[6 + nx * w, ny * w], [ex + nx * 1.2, ey + ny * 1.2], [ex - nx * 1.2, ey - ny * 1.2], [6 - nx * w, -ny * w]]; hide(c, Lg, '#eef0f3'); hatch(c, Lg, { r: q, c: '#8a90a0', a: 0.3, gap: 1.6, w: 1, ang: a + 1.2 }); pc(c, Lg, q, { close: true, a: 0.62, step: 10 }); pen(c, [[6 + nx * 1.2 + Math.cos(a) * 10, ny * 1.2 + Math.sin(a) * 10], [ex - Math.cos(a) * 14, ey - Math.sin(a) * 14]], { r: q, c: '#ffffff', a: 0.7, w: 0.9, j: 0.1, step: 20, os: 0 });
      if (k === 0) pen(c, [[ex, ey], [ex + Math.cos(a) * 10, ey + Math.sin(a) * 10]], { r: q, c: '#3a3c48', a: 0.85, w: 0.8, j: 0.05, step: 4, os: 0 }); // 針
      else { var hx = ex - Math.cos(a) * 18, hy = ey - Math.sin(a) * 18; pc(c, rot(rc(hx - 2, hy - 4.5, 12, 9), a, hx, hy), q, { close: true, a: 0.6, n: 1 }); pen(c, [[ex, ey], [ex + Math.cos(a) * 9, ey + Math.sin(a) * 9]], { r: q, c: GR, a: 0.9, w: 1.8, j: 0.05, step: 4, os: 0 }); } });
  }
  function shaving(c, q, s, col) { // 鉛筆のけずりくず（ふちに色のついた、くるりとした木）
    var out = [], inn = [], i, n = 30;
    for (i = 0; i <= n; i++) { var t = i / n, a = 0.4 + t * 4.2, R = s * (1 - t * 0.62), sc = 1 + 0.08 * Math.sin(t * 40); out.push([Math.cos(a) * R * sc, Math.sin(a) * R * 0.62 * sc]); inn.push([Math.cos(a) * R * 0.55, Math.sin(a) * R * 0.34]); }
    var poly = out.concat(inn.slice().reverse()); hide(c, poly, '#f6e9d2'); cp(c, poly, q, WOOD, { a: 0.5, gap: 1.6, w: 1.4, mul: false }); pen(c, out, { r: q, c: col, a: 0.85, w: 1.8, j: 0.15, step: 3, os: 0 }); pc(c, inn, q, { a: 0.45, n: 1, step: 4 });
    for (i = 0; i < 6; i++) dot(c, (q() - 0.3) * s * 2.2, s * 0.5 + q() * s * 0.4, 0.5 + q() * 0.8, 0.35);
  }
  function stubPencil(c, q, L) { // みじかくなった鉛筆（黄色）。右が先
    var h = 9, B = rc(0, -h / 2, L * 0.7, h); cp(c, B, q, YE, { a: 0.55, gap: 1.8, w: 1.8, mul: false }); pc(c, B, q, { close: true, a: 0.6 }); pc(c, [[2, 0], [L * 0.69, 0]], q, { a: 0.3, n: 1 });
    var cone = [[L * 0.7, -h / 2], [L * 0.94, -1.4], [L * 0.94, 1.4], [L * 0.7, h / 2]]; cp(c, cone, q, WOOD, { a: 0.5, gap: 1.6, w: 1.4, mul: false }); pc(c, cone, q, { a: 0.6 }); hatch(c, [[L * 0.9, -1.8], [L, 0], [L * 0.9, 1.8]], { r: q, a: 0.9, gap: 0.8 });
    pc(c, ring(0, 0, 2, h / 2, 10, 1.6, 4.7), q, { a: 0.55, n: 1 }); hatch(c, [[6, h * 0.6], [L - 6, h * 0.6], [L - 14, h * 1.5], [10, h * 1.5]], { r: q, a: 0.14, gap: 2.4, ang: -0.3 });
  }
  function graphNear(x, W, H, r) {
    wc.put(x, W, 330, 320, 2, function (c, q) { c.translate(-304, 500); ruler2(c, q, 608, 0); });
    wc.put(x, W, 960, 310, 3, function (c, q) { c.translate(-292, 504); c.rotate(-0.012); ruler2(c, q, 584, 0); });
    wc.put(x, W, 1050, 170, 4, function (c, q) { c.translate(-70, 488); c.rotate(-0.06); compassTool(c, q); });
    wc.put(x, W, 170, 50, 5, function (c, q) { c.translate(-36, 494); c.rotate(0.05); stubPencil(c, q, 72); });
    [[290, 12, PN], [320, 9, YE], [600, 11, '#7fb07a'], [1180, 10, PN], [1210, 8, YE]].forEach(function (s, k) { wc.put(x, W, s[0], 24, 10 + k, function (c, q) { c.translate(0, 497); c.rotate((q() - 0.5) * 0.8); shaving(c, q, s[1], s[2]); }); });
    wc.put(x, W, 440, 60, 20, function (c, q) { var i; for (i = 0; i < 24; i++) dot(c, (q() - 0.5) * 100, 496 + (q() - 0.5) * 8, 0.4 + q() * 0.9, 0.3); }); // 黒鉛の粉
  }

  // ---------- 2-3 道の上の物 ----------
  function hazStar(x, r, R, th) { // とがった星形の七角形（フラットランドでは、とがった角ほど あぶない）
    var P = [], i, n = 7; for (i = 0; i <= n; i++) { var a = -1.5708 + i * 3 * 6.2832 / n; P.push([Math.cos(a) * R * 0.92, Math.sin(a) * R * 0.92]); }
    var core = ngon(0, 0, R * 0.42, 7); hatch(x, core, { r: r, c: th.hazCol, a: 0.7, gap: 1.4, w: 1.3, ang: -0.8 }); hatch(x, core, { r: r, c: th.hazCol, a: 0.5, gap: 1.8, w: 1.1, ang: 0.8 });
    for (i = 0; i < 2; i++) pen(x, P, { r: r, c: th.hazCol, a: i ? 0.45 : 0.9, w: R * (i ? 0.03 : 0.05), j: 0.5, step: 8, os: 0 });
    for (i = 0; i < 7; i++) { var b = -1.5708 + i * 6.2832 / 7; pen(x, [[Math.cos(b) * R * 0.92, Math.sin(b) * R * 0.92], [Math.cos(b) * R * 1.06, Math.sin(b) * R * 1.06]], { r: r, c: th.hazCol, a: 0.85, w: R * 0.04, j: 0.2, step: 6, os: 0 }); }
    x.fillStyle = '#ffffff'; x.beginPath(); x.arc(0, 0, R * 0.08, 0, 7); x.fill(); x.fillStyle = wc.rgba(th.hazCol, 0.9); x.beginPath(); x.arc(0, 0, R * 0.04, 0, 7); x.fill();
  }

  TH.graph = {
    pal: { paper: '#f5f8f3', top: '#f2f6f1', mid: '#f4f7f2', bot: '#eef3ee', cloud: '#ffffff', sun: '#fff6cc', g1: '#b9cec8', g2: '#cbdcd5', g3: '#dde8e2', fog: '#f2f6f2', grid: '#5ea898', pencil: '#555b66', ink: '#23358a' },
    sun: [0, 0, 0], cloud: 0, fog: [0.1, 0.2, 0.12, 0.18], ground: 0, light: '#ffd25a', weather: 'dust', dark: 0, hazCol: '#2c3440', printCol: 'rgba(40,58,64,1)', dense: 0.6,
    // 数学の時間がすすむほど、紙が少し青みどりに
    mood: function (sim) { return [[0.95, 1.03, 1.02], sim.stage.boss ? 0 : 0.22 * K.smooth((sim.stageT() - 8) / 22)]; },
    far: graphFar, mid: graphMid, near: graphNear,
    flora: [
      { p: 3, h: [8, 12], w: 1.2, draw: function (c, r, h) { var P = [[-h * 0.42, 0], [h * 0.42, 0], [(r() - 0.5) * h * 0.3, -h * 0.85]]; cp(c, P, r, FOLK[Math.floor(r() * 3)], { a: 0.55, gap: 1.4, w: 1.2 }); pc(c, P, r, { close: true, a: 0.65, n: 1, step: 3 }); } }, // 小さな三角
      { p: 2, h: [7, 10], w: 1.3, draw: function (c, r, h) { var P = rot(rc(-h * 0.4, -h * 0.8, h * 0.8, h * 0.8), (r() - 0.5) * 0.5, 0, -h * 0.4); cp(c, P, r, FOLK[Math.floor(r() * 3)], { a: 0.5, gap: 1.4, w: 1.2 }); pc(c, P, r, { close: true, a: 0.6, n: 1, step: 3 }); } }, // 小さな四角
      { p: 2, h: [9, 12], w: 1.4, draw: function (c, r, h) { dot(c, 0, -h * 0.5, 1.6, 0.85); c.save(); c.setLineDash([1.5, 2]); pc(c, [[0, -h * 0.5], [0, 0]], r, { a: 0.5, n: 1, os: 0, step: 3 }); pc(c, [[0, -h * 0.5], [-h * 0.6, -h * 0.5]], r, { a: 0.5, n: 1, os: 0, step: 3 }); c.restore(); } }, // 打った点と、軸への点線
      { p: 2, h: [8, 11], w: 1.6, draw: function (c, r, h) { pc(c, ring(-h * 0.3, 0, h * 0.8, h * 0.8, 6, -1.3, -0.7), r, { a: 0.5, n: 1, os: 0 }); pc(c, ring(h * 0.3, 0, h * 0.8, h * 0.8, 6, -2.45, -1.85), r, { a: 0.5, n: 1, os: 0 }); } }, // コンパスの弧
      { p: 1, h: [8, 10], w: 1.2, draw: function (c, r, h) { pc(c, [[-h * 0.5, -h * 0.9], [-h * 0.5, 0], [h * 0.5, 0]], r, { a: 0.6, n: 1, os: 0.5 }); pc(c, [[-h * 0.5, -h * 0.35], [-h * 0.15, -h * 0.35], [-h * 0.15, 0]], r, { a: 0.5, n: 1, os: 0 }); } }, // 直角の印
      { p: 1, h: [7, 9], w: 1.1, draw: function (c, r, h) { var P = ring(0, -h * 0.45, h * 0.42, h * 0.42, 12); cp(c, P, r, YE, { a: 0.7, gap: 1.3, w: 1.3 }); pc(c, P, r, { a: 0.6, n: 1, step: 3 }); } } // 黄色の小さな円
    ],
    // 道の上の小物に、目のある多角形の人は置かない（このページの「道の上の物」〔ch2fx.js〕が、目のある円・四角・三角なので、まちがえる）
    props: [
      { p: 3, h: [60, 80], w: 0.8, draw: function (c, r, h) { // 図形の木（線分の幹に、コンパスでかいた円の葉）
        pc(c, [[0, 0], [0, -h * 0.55]], r, { a: 0.7, w: 1.3 }); pc(c, [[0, -h * 0.4], [h * 0.16, -h * 0.5]], r, { a: 0.6, n: 1 });
        var P = ring(0, -h * 0.74, h * 0.24, h * 0.24, 20); cp(c, P, r, '#9ccf7a', { a: 0.5, gap: 2, w: 2 }); pc(c, P, r, { close: true, a: 0.65, step: 5 }); dot(c, 0, -h * 0.74, 1.2, 0.6); pc(c, [[0, -h * 0.74], [h * 0.24, -h * 0.74]], r, { a: 0.4, n: 1, os: 0 }); } },
      { p: 2, h: [64, 84], w: 0.7, draw: function (c, r, h) { // 三角を 3 つ重ねた木
        pc(c, [[0, 0], [0, -h * 0.3]], r, { a: 0.7, w: 1.3 }); var k;
        for (k = 0; k < 3; k++) { var y0 = -h * (0.24 + k * 0.22), w = h * (0.34 - k * 0.07), P = [[-w, y0], [w, y0], [0, y0 - h * 0.34]]; cp(c, P, r, k === 1 ? '#b6d98a' : '#9ccf7a', { a: 0.5, gap: 2, w: 2 }); pc(c, P, r, { close: true, a: 0.62, step: 5 }); } } },
      { p: 2, h: [48, 60], w: 1.0, draw: function (c, r, h) { // 座標の道しるべ
        var pts = ['(3, 2)', '(0, 5)', '(-1, 4)', '(6, 1)'], B = rc(-h * 0.44, -h, h * 0.88, h * 0.3);
        pc(c, [[0, 0], [0, -h * 0.7]], r, { a: 0.7, w: 1.3 }); hide(c, B, '#fbfcf8'); cp(c, B, r, LB, { a: 0.3, gap: 2, w: 1.6 }); pc(c, B, r, { close: true, a: 0.62, step: 6 });
        mtext(c, pts[Math.floor(r() * pts.length)], -h * 0.36, -h * 0.78, h * 0.17, r, { a: 0.75 }); pc(c, [[h * 0.44, -h * 0.85], [h * 0.58, -h * 0.85]], r, { a: 0.5, n: 1, os: 0 }); pc(c, [[h * 0.53, -h * 0.89], [h * 0.58, -h * 0.85], [h * 0.53, -h * 0.81]], r, { a: 0.5, n: 1, os: 0 }); } },
      { p: 1, h: [56, 70], w: 0.9, draw: function (c, r, h) { // 足をひらいて立っているコンパス（えんぴつの足が、小さな弧をかいた）
        var top = [0, -h * 0.86];
        [[-h * 0.3, -1], [h * 0.3, 1]].forEach(function (L) { var e = [L[0], 0], nx = (e[1] - top[1]), ny = -(e[0] - top[0]), d = Math.hypot(nx, ny), w = 2.6, Lg = [[top[0] + nx / d * w, top[1] + ny / d * w], [e[0] + nx / d * 1, e[1] - 4 + ny / d * 1], [e[0] - nx / d * 1, e[1] - 4 - ny / d * 1], [top[0] - nx / d * w, top[1] - ny / d * w]]; hide(c, Lg, '#eef0f3'); hatch(c, Lg, { r: r, c: '#8a90a0', a: 0.3, gap: 1.5, w: 1 }); pc(c, Lg, r, { close: true, a: 0.62, step: 8 }); pen(c, [[e[0], e[1] - 4], [e[0] + L[1] * 0.6, e[1]]], { r: r, c: L[1] < 0 ? '#3a3c48' : GR, a: 0.9, w: L[1] < 0 ? 0.8 : 1.6, j: 0.05, step: 4, os: 0 }); });
        hide(c, ring(0, top[1], 5, 5, 10), '#eef0f3'); pc(c, ring(0, top[1], 5, 5, 10), r, { a: 0.65, n: 1 }); pc(c, rc(-2.5, top[1] - h * 0.14, 5, h * 0.1), r, { close: true, a: 0.6, n: 1 }); hatch(c, rc(-2.5, top[1] - h * 0.14, 5, h * 0.1), { r: r, a: 0.4, gap: 1 });
        pc(c, ring(-h * 0.3, 0, h * 0.6, h * 0.6, 6, -0.5, -0.12), r, { a: 0.5, n: 1, os: 0 }); } }
    ],
    buried: [
      { p: 2, h: [14, 20], w: 1.3, center: true, draw: function (c, r, h) { mtext(c, 'π', -h * 0.3, h * 0.3, h * 0.9, r, { a: 0.7 }); } },
      { p: 2, h: [14, 18], w: 1.6, center: true, draw: function (c, r, h) { var i, x0 = -h * 0.7, y0 = h * 0.3, s = h * 0.9, P = []; pc(c, rc(x0, y0 - s * 0.62, s, s * 0.62), r, { close: true, a: 0.5, n: 1 }); for (i = 0; i <= 30; i++) { var a = 3.1416 - i / 30 * 4.7, d = s * 0.6 * Math.pow(0.6, i / 30 * 3); P.push([x0 + s * 0.62 + Math.cos(a) * d, y0 + Math.sin(a) * d * 0.9 - s * 0.1]); } pc(c, P, r, { a: 0.6, n: 1, step: 3 }); } }, // 黄金のうずまき
      { p: 2, h: [12, 16], w: 1.4, center: true, draw: function (c, r, h) { pc(c, [[-h * 0.6, h * 0.3], [h * 0.6, h * 0.3]], r, { a: 0.6, n: 1 }); pc(c, [[-h * 0.6, h * 0.3], [h * 0.4, -h * 0.4]], r, { a: 0.6, n: 1 }); pc(c, ring(-h * 0.6, h * 0.3, h * 0.4, h * 0.4, 6, -0.6, 0), r, { a: 0.6, n: 1, os: 0 }); } } // 角
    ],
    haz: hazStar
  };
})(typeof window !== 'undefined' ? window : globalThis);
