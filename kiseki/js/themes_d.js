// 景色（2章）: 17 歳の女の子のノートのはし。えのぐではなく、鉛筆とボールペンと蛍光ペンで描く
// note = 授業中のノートのページ（教室の下絵）／ track = 夕方の校庭のトラック（持久走の日）
(function (root) {
  'use strict';
  var K = root.K, wc = K.wc, TH = K.THEMES;

  // ---------- 色 ----------
  var GR = '#4a4c58';   // 鉛筆（黒鉛の灰色）
  var BL = '#24368c';   // 青のボールペン
  var RD = '#cf3a3a';   // 赤ペン
  var HY = '#ffe55a';   // 黄色の蛍光ペン
  var HP = '#ff93c2';   // ピンクの蛍光ペン
  var HO = '#ffa95a';   // だいだいの色鉛筆
  // 罫線と余白線は、紙との明るさの差を小さくする（差が大きいと、塗っていない所に鉛筆の線として二重に出る）
  var RULE = '#c7d6ed', MARGIN = '#f0c3be';

  // ---------- 道具 ----------
  // 折れ線を step ごとに細かく分ける（あとで少しずつゆらすため）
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
        // 線のはしは、少し外へはみ出す（手で引いた線らしさ）
        if (!o.close && os && L0 > 0 && (i === 0 || i === L0)) { var a = S[i === 0 ? 1 : L0 - 1], d = Math.hypot(S[i][0] - a[0], S[i][1] - a[1]) || 1, e = os * r(); x += (S[i][0] - a[0]) / d * e; y += (S[i][1] - a[1]) / d * e; }
        if (i) c.lineTo(x, y); else c.moveTo(x, y);
      }
      c.stroke();
    }
    c.restore();
  }
  function pc(c, pts, r, o) { pen(c, pts, Object.assign({ r: r, c: GR, a: 0.5, w: 0.9, j: 0.5, n: 2, os: 2 }, o || {})); } // 鉛筆
  function bp(c, pts, r, o) { pen(c, pts, Object.assign({ r: r, c: BL, a: 0.88, w: 1.15, j: 0.22, n: 1, os: 0.5, step: 6 }, o || {})); } // ボールペン
  function rc(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; } // 四角の 4 つの角
  function ring(cx, cy, rx, ry, n, a0, a1) { var p = [], i; a0 = a0 || 0; a1 = a1 == null ? 6.2832 : a1; for (i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; }
  function rot(p, a, ox, oy) { var ca = Math.cos(a), sa = Math.sin(a); return p.map(function (q) { var x = q[0] - ox, y = q[1] - oy; return [ox + x * ca - y * sa, oy + x * sa + y * ca]; }); }
  // 斜線の陰（形の中だけ）。o: ang 向き, gap すき間, c 色, a 濃さ, w 太さ, mul かけ合わせ, cap 線のはし
  function hatch(c, poly, o) {
    var r = o.r, i, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; poly.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    var ang = o.ang == null ? -1 : o.ang, ca = Math.cos(ang), sa = Math.sin(ang), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 2, gap = o.gap || 3.5, d;
    c.save(); if (o.mul) c.globalCompositeOperation = 'multiply'; c.beginPath(); c.moveTo(poly[0][0], poly[0][1]); for (i = 1; i < poly.length; i++) c.lineTo(poly[i][0], poly[i][1]); c.closePath(); c.clip(); c.lineCap = o.cap || 'round';
    for (d = -R; d <= R; d += gap * (0.8 + 0.4 * r())) {
      var px = cx - sa * d, py = cy + ca * d, s0 = -R * (0.9 + 0.2 * r()), s1 = R * (0.9 + 0.2 * r());
      c.strokeStyle = wc.rgba(o.c || GR, (o.a == null ? 0.2 : o.a) * (0.6 + 0.5 * r())); c.lineWidth = (o.w || 0.8) * (0.8 + 0.4 * r());
      c.beginPath(); c.moveTo(px + ca * s0, py + sa * s0); c.lineTo(px + ca * s1 + (r() - 0.5) * 1.2, py + sa * s1 + (r() - 0.5) * 1.2); c.stroke();
    }
    c.restore();
  }
  // 蛍光ペンでぬる（太い線を少し重ねる。重なった所がこくなる）
  function hl(c, poly, r, col, o) { hatch(c, poly, Object.assign({ r: r, c: col || HY, a: 0.3, w: 6.5, gap: 5.2, ang: -0.55, mul: true, cap: 'butt' }, o || {})); }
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
  // 星（一筆がき）
  function star5(cx, cy, R, a0) { var p = [], i; for (i = 0; i <= 5; i++) { var a = (a0 || -1.5708) + i * 2 * 6.2832 / 5; p.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); } return p; }
  // ハート
  function heart(cx, cy, s) { var p = [], i; for (i = 0; i <= 28; i++) { var t = i / 28 * 6.2832, x = 16 * Math.pow(Math.sin(t), 3), y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); p.push([cx + x * s / 17, cy - y * s / 17]); } return p; }

  // ---------- ノートの紙（遠い層の下地。すきまのない紙） ----------
  // 罫線は、方眼の横線と同じ高さ（20 + 28 の倍数）に引く。塗った所と塗っていない所で、線がつながって見える
  function paper(x, W, H, r, col, margin) {
    var i; x.fillStyle = col; x.fillRect(-4, -4, W + 8, H + 8);
    x.strokeStyle = RULE; x.lineWidth = 1; for (i = 0; 20 + i * 28 < H; i++) { var y = 20 + i * 28 + 0.5; x.beginPath(); x.moveTo(-4, y); x.lineTo(W + 4, y); x.stroke(); }
    if (margin != null) { x.strokeStyle = MARGIN; x.lineWidth = 1; [margin, margin + 3.5].forEach(function (m) { x.beginPath(); x.moveTo(m, -4); x.lineTo(m, H + 4); x.stroke(); }); }
    // 刷ってある「No.」と「Date」（罫線と同じうすい青）
    x.save(); x.fillStyle = RULE; x.font = '9px sans-serif'; x.fillText('No.', 1010, 14); x.fillText('Date', 1110, 14); x.fillRect(1032, 14, 46, 0.8); x.fillRect(1136, 14, 22, 0.8); x.fillRect(1166, 14, 18, 0.8); x.fillRect(1192, 14, 18, 0.8); x.restore();
  }

  // ---------- 教室のもの（遠い層、うすい鉛筆の下絵） ----------
  function classWindow(c, q) { // 窓 1 枚。中心が 0、上が 44、下が 292
    var L = -62, R = 62, T = 46, B = 290;
    hl(c, rc(L + 4, T + 4, R - L - 8, B - T - 8), q, HY, { a: 0.13, gap: 7, w: 7, ang: -1.1 });
    pc(c, rc(L, T, R - L, B - T), q, { close: true, a: 0.42 }); pc(c, rc(L + 5, T + 5, R - L - 10, B - T - 10), q, { close: true, a: 0.25, n: 1 });
    pc(c, [[0, T + 5], [0, B - 5]], q, { a: 0.4 }); pc(c, [[L + 5, 116], [R - 5, 116]], q, { a: 0.32 });
    pc(c, [[L - 10, B + 2], [R + 10, B + 2]], q, { a: 0.45 }); pc(c, [[L - 8, B + 6], [R + 8, B + 6]], q, { a: 0.25, n: 1 });
    // 外の木と雲
    var i, k; for (i = 0; i < 3; i++) { var tx = L + 18 + i * 40 + q() * 8; c.save(); c.globalAlpha = 0.5; pc(c, ring(tx, 250 - q() * 10, 14 + q() * 6, 12 + q() * 4, 10, 3.3, 6.1), q, { a: 0.3, n: 1, j: 0.8 }); c.restore(); }
    pc(c, [[L + 16, 160], [L + 24, 152], [L + 36, 154], [L + 44, 146], [L + 58, 150], [L + 62, 160]], q, { a: 0.2, n: 1 });
    // カーテン（左のはしにたばねてある）
    for (k = 0; k < 4; k++) { var cx = L - 4 + k * 3.5; pc(c, [[cx, T - 6], [cx - 2, 120], [cx + 3, 196], [cx - 4, 230], [cx + 1, B]], q, { a: 0.3, n: 1, j: 0.7 }); }
    pc(c, [[L - 8, 196], [L + 9, 200]], q, { a: 0.45 });
  }
  function clock(c, q, cx, cy, R) { pc(c, ring(cx, cy, R, R, 24), q, { a: 0.5 }); pc(c, ring(cx, cy, R - 3, R - 3, 24), q, { a: 0.22, n: 1 }); var i; for (i = 0; i < 12; i++) { var a = i / 12 * 6.2832; pc(c, [[cx + Math.cos(a) * (R - 6), cy + Math.sin(a) * (R - 6)], [cx + Math.cos(a) * (R - 3.5), cy + Math.sin(a) * (R - 3.5)]], q, { a: 0.5, n: 1, os: 0 }); } pc(c, [[cx, cy], [cx + 7, cy + 3]], q, { a: 0.6, w: 1.4, n: 1 }); pc(c, [[cx, cy], [cx - 3, cy + 12]], q, { a: 0.6, n: 1 }); }
  // 紙の色でぬりつぶす（うしろの線をかくす。遠い層はすきまのない紙なので、これで重なりが出る）
  function hide(c, poly, col) { c.fillStyle = col || '#f8f5ec'; c.beginPath(); c.moveTo(poly[0][0], poly[0][1]); for (var i = 1; i < poly.length; i++) c.lineTo(poly[i][0], poly[i][1]); c.closePath(); c.fill(); }
  function desk(c, q, w, a) { // 机。上の板の手前のはしが 0、横の中心が 0
    var d = w * 0.18, h = w * 0.16;
    hide(c, [[-w / 2 + w * 0.06, -d], [w / 2 - w * 0.06, -d], [w / 2, 0], [w / 2, h], [-w / 2, h], [-w / 2, 0]]);
    pc(c, [[-w / 2 + w * 0.06, -d], [w / 2 - w * 0.06, -d], [w / 2, 0], [-w / 2, 0]], q, { close: true, a: a });
    pc(c, [[-w / 2, 0], [-w / 2, h], [w / 2, h], [w / 2, 0]], q, { a: a * 0.8 }); hatch(c, rc(-w / 2, 0, w, h), { r: q, a: 0.12 * a / 0.4, gap: 3, ang: -0.9 });
    pc(c, [[-w / 2 + 3, h], [-w / 2 + 3, h + w * 0.4]], q, { a: a * 0.7, n: 1 }); pc(c, [[w / 2 - 3, h], [w / 2 - 3, h + w * 0.4]], q, { a: a * 0.7, n: 1 });
  }
  function classmate(c, q, s, kind, a) { // 前の席の子の背中。座面が 0
    var hy = kind === 2 ? -s * 0.86 : -s * 1.2, hr = s * 0.26;
    hide(c, [[-s * 0.5, s * 0.28], [-s * 0.52, -s * 0.5], [-s * 0.36, -s * 0.8], [0, -s * 0.88], [s * 0.36, -s * 0.8], [s * 0.52, -s * 0.5], [s * 0.5, s * 0.28]]); hide(c, ring(0, hy, hr * 1.05, hr * 1.12, 14));
    pc(c, [[-s * 0.5, 0], [-s * 0.52, -s * 0.5], [-s * 0.36, -s * 0.8], [0, -s * 0.88], [s * 0.36, -s * 0.8], [s * 0.52, -s * 0.5], [s * 0.5, 0]], q, { a: a });
    if (kind === 1) pc(c, [[-s * 0.34, -s * 0.8], [-s * 0.3, -s * 0.5], [s * 0.3, -s * 0.5], [s * 0.34, -s * 0.8]], q, { a: a * 0.7, n: 1 }); // セーラーのえり
    pc(c, ring(0, hy, hr, hr * 1.08, 16), q, { a: a });
    hatch(c, ring(0, hy - hr * 0.1, hr * 1.02, hr * 0.95, 14, 3.3, 6.2), { r: q, a: 0.2 * a / 0.4, gap: 2.2, ang: 1.2 });
    if (kind === 3) pc(c, [[hr * 0.6, hy - hr * 0.4], [hr * 1.3, hy + hr * 0.2], [hr * 1.1, hy + hr * 1.4]], q, { a: a }); // ポニーテール
    if (kind === 2) [0, 1, 2].forEach(function (k) { var z = 3 + k * 1.2, zx = s * 0.4 + k * 7, zy = hy - hr - k * 7; pc(c, [[zx, zy - z], [zx + z, zy - z], [zx, zy], [zx + z, zy]], q, { a: 0.4, n: 1, step: 3, os: 0 }); }); // ねている子の「z」
    // いすの背
    pc(c, rc(-s * 0.46, -s * 0.08, s * 0.92, s * 0.36), q, { close: true, a: a * 0.9 }); pc(c, [[-s * 0.4, s * 0.28], [-s * 0.4, s * 0.62]], q, { a: a * 0.7, n: 1 }); pc(c, [[s * 0.4, s * 0.28], [s * 0.4, s * 0.62]], q, { a: a * 0.7, n: 1 });
  }

  // ---------- 文房具の落書き（まん中の層） ----------
  function books(c, q) { // 教科書のつみ重ね。下が 0
    var B = [[150, 22, 0.02, HY], [136, 18, -0.035, HP], [122, 26, 0.04, null]], y = 0;
    B.forEach(function (b, i) {
      var ox = (i - 1) * 6, p = rot(rc(-b[0] / 2 + ox, y - b[1], b[0], b[1]), b[2], ox, y - b[1] / 2);
      bp(c, p, q, { close: true, a: 0.72 }); var sp = rot(rc(b[0] / 2 - 22 + ox, y - b[1], 12, b[1]), b[2], ox, y - b[1] / 2);
      if (b[3]) hl(c, sp, q, b[3], { a: 0.36, ang: -1.2 }); else hatch(c, sp, { r: q, a: 0.25, gap: 2.4 });
      var k; for (k = 1; k < 4; k++) { var e = rot([[-b[0] / 2 + ox + 2, y - b[1] * k / 4], [-b[0] / 2 + ox + 18, y - b[1] * k / 4]], b[2], ox, y - b[1] / 2); pc(c, e, q, { a: 0.3, n: 1, os: 0 }); }
      y -= b[1] - 1;
    });
    bp(c, star5(-10, y + 10, 6, -1.4), q, { a: 0.6, w: 0.9 }); kana(c, 6, y + 16, 34, q, { s: 6, c: BL, a: 0.45 });
  }
  function pouch(c, q) { // ペンケース（ファスナーのふくろ）。下が 0
    var P = [[-60, -6], [-62, -30], [-54, -46], [0, -50], [54, -46], [62, -30], [60, -6], [40, 0], [-40, 0]];
    pc(c, [[-34, -46], [-58, -92]], q, { a: 0.5, w: 1.2 }); pc(c, [[-28, -46], [-52, -94]], q, { a: 0.5, w: 1.2 }); bp(c, [[-58, -92], [-56, -100], [-52, -94]], q, { a: 0.8 });
    bp(c, [[-6, -48], [8, -96], [16, -94], [4, -46]], q, { a: 0.75 }); hl(c, [[8, -96], [16, -94], [12, -80], [4, -82]], q, HP, { a: 0.4 });
    bp(c, P, q, { close: true, a: 0.78, step: 8, j: 0.4 }); hatch(c, [[-58, -16], [58, -16], [40, 0], [-40, 0]], { r: q, a: 0.2, gap: 2.6, ang: -0.8 });
    pc(c, [[-52, -40], [52, -40]], q, { a: 0.55, n: 1 }); var i; for (i = 0; i < 24; i++) pc(c, [[-50 + i * 4.3, -42.5], [-50 + i * 4.3, -37.5]], q, { a: 0.4, n: 1, os: 0, w: 0.7 });
    bp(c, [[38, -40], [44, -24], [50, -26], [44, -41]], q, { a: 0.8, close: true }); pc(c, [[48, -26], [52, -12]], q, { a: 0.5, n: 1 }); bp(c, star5(54, -8, 5), q, { a: 0.8, w: 0.9 }); hl(c, ring(54, -8, 5, 5, 8), q, HY, { a: 0.4 });
  }
  function ruler(c, q, L) { // ものさし。左はしの下が 0
    var p = rot(rc(0, -20, L, 20), -0.045, 0, 0), i; bp(c, p, q, { close: true, a: 0.62, step: 30 });
    hatch(c, p, { r: q, c: '#9fc4e6', a: 0.16, gap: 3, ang: 0.9 });
    for (i = 1; i * 6 < L - 4; i++) { var x = i * 6, h = i % 5 ? 4 : 8; pc(c, rot([[x, -20], [x, -20 + h]], -0.045, 0, 0), q, { a: 0.45, n: 1, os: 0, w: 0.7 }); }
  }
  function juice(c, q) { // 紙パックのジュース（ストローつき）。下が 0
    var F = rc(-27, -82, 54, 82), S = [[27, -82], [43, -92], [43, -10], [27, 0]], T = [[-27, -82], [-11, -92], [43, -92], [27, -82]];
    bp(c, F, q, { close: true, a: 0.78 }); bp(c, S, q, { a: 0.7 }); bp(c, [[-27, -82], [-11, -92], [43, -92]], q, { a: 0.7 });
    hatch(c, S, { r: q, a: 0.26, gap: 2.4, ang: -1.2 }); hatch(c, T, { r: q, a: 0.1, gap: 3, ang: 0.3 });
    bp(c, ring(0, -42, 15, 15, 18), q, { a: 0.75 }); hl(c, ring(0, -42, 14, 14, 14), q, HO, { a: 0.42 }); bp(c, [[0, -57], [4, -66], [12, -64], [4, -58]], q, { a: 0.7 });
    pc(c, [[-6, -46], [-3, -49]], q, { a: 0.4, n: 1 }); kana(c, -20, -12, 36, q, { s: 5, c: BL, a: 0.5 });
    bp(c, [[18, -88], [22, -118], [36, -132]], q, { a: 0.75 }); bp(c, [[22, -88], [26, -116], [39, -129]], q, { a: 0.75 });
  }
  function plane(c, q) { // 紙ひこうきと、とんできた道（点線）。はなの先が 0
    var b = [[0, 0], [-62, -14], [-42, 2], [-60, 16]]; bp(c, b, q, { close: true, a: 0.8 }); bp(c, [[0, 0], [-42, 2]], q, { a: 0.7 }); hatch(c, [[0, 0], [-42, 2], [-60, 16]], { r: q, a: 0.22, gap: 2.4 });
    var i, P = []; for (i = 0; i <= 60; i++) { var t = i / 60, a = t * 6.2832 * 1.0; P.push([-70 - t * 260 + Math.sin(a) * 34, 6 + Math.sin(t * 3.1) * 40 - Math.cos(a) * 30 + 30]); }
    c.save(); c.setLineDash([5, 6]); pc(c, P, q, { a: 0.4, n: 1, step: 40 }); c.restore();
  }
  function cube(c, q, s) { // ノートによくある立方体の落書き
    var f = rc(-s / 2, -s / 2, s, s), d = s * 0.42; bp(c, f, q, { close: true, a: 0.75 }); bp(c, f.map(function (p) { return [p[0] + d, p[1] - d * 0.8]; }), q, { close: true, a: 0.6 });
    f.forEach(function (p) { bp(c, [p, [p[0] + d, p[1] - d * 0.8]], q, { a: 0.6 }); }); hatch(c, [[s / 2, -s / 2], [s / 2 + d, -s / 2 - d * 0.8], [s / 2 + d, s / 2 - d * 0.8], [s / 2, s / 2]], { r: q, c: BL, a: 0.3, gap: 2.2 });
  }

  // ---------- 下のはし（近い層） ----------
  function mechPencil(c, q, L) { // シャープペンシル（横にねている）。左のはしの中心が 0
    var h = 10, i;
    hatch(c, [[6, h * 0.6], [L - 10, h * 0.6], [L - 20, h * 1.6], [10, h * 1.6]], { r: q, a: 0.16, gap: 2.6, ang: -0.3 });
    bp(c, rc(0, -h / 2, L * 0.72, h), q, { close: true, a: 0.75 }); hatch(c, rc(0, -h / 2, L * 0.72, h), { r: q, c: '#8fb6e2', a: 0.3, gap: 2.4, ang: 1.0 });
    bp(c, rc(L * 0.72, -h / 2 + 1, L * 0.16, h - 2), q, { close: true, a: 0.72 }); for (i = 1; i < 9; i++) pc(c, [[L * 0.72 + i * L * 0.018, -h / 2 + 1], [L * 0.72 + i * L * 0.018, h / 2 - 1]], q, { a: 0.4, n: 1, os: 0, w: 0.7 });
    bp(c, [[L * 0.88, -h / 2 + 1], [L * 0.97, -1.2], [L * 0.97, 1.2], [L * 0.88, h / 2 - 1]], q, { a: 0.78 }); pc(c, [[L * 0.97, 0], [L, 0]], q, { a: 0.8, n: 1, w: 1.2 });
    bp(c, rc(-12, -h / 2 + 1.5, 12, h - 3), q, { close: true, a: 0.7 }); bp(c, [[6, -h / 2], [6, -h / 2 - 3], [L * 0.34, -h / 2 - 3], [L * 0.36, -h / 2]], q, { a: 0.75 });
  }
  function crumbs(c, q, x0, y0, n, sp) { // 消しかす（よれた小さな粒）
    var i; for (i = 0; i < n; i++) { var x = x0 + (q() - 0.5) * sp, y = y0 + (q() - 0.5) * sp * 0.3, a = q() * 6.28, L = 4 + q() * 6, p = [[x, y], [x + Math.cos(a) * L * 0.5 + (q() - 0.5) * 2, y + Math.sin(a) * L * 0.5 + (q() - 0.5) * 2], [x + Math.cos(a) * L, y + Math.sin(a) * L]];
      wc.brush(c, p, { w0: 2.6, w1: 1.6, c: '#bdb1b6', a: 0.75, r: q, rough: 0.3 }); pen(c, p, { r: q, c: GR, a: 0.35, w: 0.6, j: 0.3, step: 4, os: 0 }); }
  }
  function eraser(c, q) { // 消しゴム（紙のケースつき）。下が 0
    var b = [[-26, 0], [-27, -18], [-22, -21], [24, -21], [26, -18], [26, 0]]; bp(c, b, q, { close: true, a: 0.6, step: 8 });
    bp(c, rc(-10, -22, 26, 23), q, { close: true, a: 0.75 }); hl(c, rc(-10, -22, 26, 23), q, '#9fc4f0', { a: 0.35, ang: -0.6 }); pc(c, [[-10, -13], [16, -13]], q, { a: 0.4, n: 1 });
    hatch(c, [[-26, 2], [26, 2], [34, 6], [-20, 6]], { r: q, a: 0.15, gap: 2.4 });
  }

  // ---------- 足もとの落書き（草木のかわり） ----------
  function ticks(c, r, h) { var i, n = 3 + Math.floor(r() * 3); for (i = 0; i < n; i++) { var x = (i - n / 2) * h * 0.18 + (r() - 0.5) * 2, L = h * (0.45 + r() * 0.5); pc(c, [[x, 0], [x + h * 0.18, -L]], r, { a: 0.5, n: 1, step: 40, os: 0.5, j: 0.3 }); } }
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

  // ---------- 2-1 ノート（授業中のノートのはし）----------
  TH.note = {
    pal: { paper: '#f8f5ec', top: '#f6f2e6', mid: '#f8f4ea', bot: '#f3ede0', cloud: '#ffffff', sun: '#fff2cc', g1: '#c9ccd5', g2: '#dadadc', g3: '#e6e3dc', fog: '#f6f2e7', grid: '#7ea5d8', pencil: '#5a5c67', ink: '#23358a' },
    sun: [0, 0, 0], cloud: 0, fog: [0.1, 0.22, 0.12, 0.2], ground: 0, light: '#ffd25a', weather: 'dust', dark: 0, hazCol: '#1d2560', printCol: 'rgba(44,52,96,1)', dense: 0.55,
    // 授業の終わりに近づくと、窓の光が少しあたたかくなる
    mood: function (sim) { return [[1.07, 0.98, 0.86], sim.stage.boss ? 0 : 0.35 * K.smooth((sim.stageT() - 20) / 18)]; },
    far: function (x, W, H, r) {
      paper(x, W, H, r, '#f8f5ec', 96);
      // 窓（左のかべ）
      var i; for (i = 0; i < 3; i++) (function (i) { wc.put(x, W, 100 + i * 150, 90, 100 + i, function (c, q) { classWindow(c, q); }); })(i);
      pc(x, [[-4, 298], [W + 4, 298]], r, { a: 0.3, step: 60 }); pc(x, [[-4, 303], [W + 4, 303]], r, { a: 0.18, n: 1, step: 60 });
      // 黒板と時計と教卓
      wc.put(x, W, 775, 240, 7, function (c, q) {
        var L = -215, T = 92, w = 430, h = 168; hatch(c, rc(L + 6, T + 6, w - 12, h - 12), { r: q, a: 0.12, gap: 3.4, ang: -1.0 });
        pc(c, rc(L, T, w, h), q, { close: true, a: 0.5, w: 1.1 }); pc(c, rc(L + 6, T + 6, w - 12, h - 12), q, { close: true, a: 0.32, n: 1 });
        pc(c, [[L - 6, T + h + 2], [L + w + 6, T + h + 2], [L + w + 4, T + h + 8], [L - 4, T + h + 8]], q, { close: true, a: 0.36, n: 1 });
        pc(c, [[L + 40, T + h - 2], [L + 54, T + h - 2]], q, { a: 0.5, w: 2, n: 1 }); pc(c, [[L + 300, T + h - 2], [L + 310, T + h - 2]], q, { a: 0.5, w: 2, n: 1 });
        // 黒板の放物線と式
        pc(c, [[L + 40, T + 120], [L + 160, T + 120]], q, { a: 0.42, n: 1 }); pc(c, [[L + 100, T + 30], [L + 100, T + 150]], q, { a: 0.42, n: 1 });
        var P = [], k; for (k = 0; k <= 20; k++) { var u = (k / 20 - 0.5) * 2; P.push([L + 100 + u * 50, T + 128 - (1 - u * u) * 80]); } pc(c, P, q, { a: 0.5, n: 1, step: 30 });
        kana(c, L + 190, T + 44, 200, q, { s: 10, a: 0.42 }); kana(c, L + 190, T + 76, 170, q, { s: 10, a: 0.42 }); kana(c, L + 190, T + 108, 130, q, { s: 10, a: 0.42 });
        clock(c, q, 0, 54, 18);
        pc(c, [[-56, 300], [56, 300], [62, 312], [-62, 312]], q, { close: true, a: 0.42 }); pc(c, [[-58, 312], [-58, 352], [58, 352], [58, 312]], q, { a: 0.38 }); hatch(c, rc(-58, 312, 116, 40), { r: q, a: 0.1, gap: 3.2 });
      });
      // 前の戸と掲示板
      wc.put(x, W, 1095, 70, 8, function (c, q) { pc(c, rc(-42, 100, 84, 198), q, { close: true, a: 0.42 }); pc(c, rc(-26, 122, 52, 52), q, { close: true, a: 0.3, n: 1 }); hl(c, rc(-24, 124, 48, 48), q, HY, { a: 0.1 }); pc(c, [[28, 210], [28, 226]], q, { a: 0.5, w: 1.4, n: 1 }); });
      wc.put(x, W, 1205, 70, 9, function (c, q) {
        pc(c, rc(-56, 112, 112, 100), q, { close: true, a: 0.42 }); hatch(c, rc(-56, 112, 112, 100), { r: q, a: 0.06, gap: 4, ang: 0.6 });
        [[-46, 120, 32, 40, -0.06], [-6, 124, 28, 34, 0.05], [24, 118, 26, 44, -0.03], [-30, 168, 40, 32, 0.04]].forEach(function (b) { var p = rot(rc(b[0], b[1], b[2], b[3]), b[4], b[0] + b[2] / 2, b[1]); pc(c, p, q, { close: true, a: 0.35, n: 1 }); kana(c, b[0] + 4, b[1] + 14, b[2] - 8, q, { s: 5, a: 0.3 }); c.fillStyle = 'rgba(207,58,58,0.55)'; c.beginPath(); c.arc(b[0] + b[2] / 2, b[1] + 2, 1.8, 0, 7); c.fill(); });
      });
      // 前の席の列（机と、級友の背中）
      [[60, 0], [250, 1], [420, 2], [610, 3], [800, 0], [980, 1], [1160, 3]].forEach(function (d, i) { wc.put(x, W, d[0], 70, 30 + i, function (c, q) { c.translate(0, 336); desk(c, q, 92, 0.34); }); wc.put(x, W, d[0] + 6, 60, 40 + i, function (c, q) { c.translate(0, 372); classmate(c, q, 44, d[1], 0.34); }); });
      [[150, 2], [520, 0], [880, 1], [1240, 0]].forEach(function (d, i) { wc.put(x, W, d[0], 90, 50 + i, function (c, q) { c.translate(0, 418); desk(c, q, 122, 0.36); }); wc.put(x, W, d[0] + 4, 80, 60 + i, function (c, q) { c.translate(0, 466); classmate(c, q, 58, d[1], 0.36); }); });
      // ゆかと机に落ちる午後の光（いちばん上から、うすい蛍光ペンで）
      for (i = 0; i < 3; i++) (function (i) { wc.put(x, W, 220 + i * 150, 160, 110 + i, function (c, q) { hl(c, [[-80, 300], [40, 300], [150, 470], [30, 470]], q, HY, { a: 0.11, w: 8, gap: 7, ang: 1.0 }); }); })(i);
    },
    mid: function (x, W, H, r) {
      wc.put(x, W, 150, 100, 2, function (c, q) { c.translate(0, 474); books(c, q); });
      wc.put(x, W, 470, 90, 3, function (c, q) { c.translate(0, 470); pouch(c, q); });
      wc.put(x, W, 640, 280, 4, function (c, q) { c.translate(0, 488); ruler(c, q, 270); });
      wc.put(x, W, 1010, 60, 5, function (c, q) { c.translate(0, 476); juice(c, q); });
      wc.put(x, W, 1180, 340, 6, function (c, q) { c.translate(0, 178); plane(c, q); });
      wc.put(x, W, 640, 50, 7, function (c, q) { c.translate(0, 210); cube(c, q, 34); });
      // ぐるぐると、矢印と「！」
      wc.put(x, W, 330, 40, 8, function (c, q) { var P = [], k; for (k = 0; k <= 60; k++) { var a = k * 0.42, d = 1 + k * 0.32; P.push([Math.cos(a) * d, 160 + Math.sin(a) * d]); } bp(c, P, q, { a: 0.55, w: 1 }); });
      wc.put(x, W, 880, 40, 9, function (c, q) { bp(c, [[-20, 120], [-6, 96], [16, 90]], q, { a: 0.6 }); bp(c, [[8, 84], [16, 90], [8, 97]], q, { a: 0.6 }); pen(c, [[30, 74], [30, 98]], { r: q, c: RD, a: 0.7, w: 2.2, j: 0.2, os: 0 }); c.fillStyle = wc.rgba(RD, 0.7); c.beginPath(); c.arc(30, 105, 1.8, 0, 7); c.fill(); });
    },
    near: function (x, W, H, r) {
      // ノートの下のはしと、リングのとじ目
      var i; pc(x, [[-4, 522], [W + 4, 522]], r, { a: 0.5, step: 60 }); hatch(x, [[-4, 523], [W + 4, 523], [W + 4, 544], [-4, 544]], { r: r, a: 0.1, gap: 3, ang: -0.5 });
      for (i = 0; i < 53; i++) { // 穴と、紙のはしをくるりと回る針金
        var cx = 8 + i * 24.15; x.fillStyle = 'rgba(88,90,104,0.5)'; x.beginPath(); x.ellipse(cx, 511, 2.6, 1.7, 0, 0, 7); x.fill();
        pen(x, [[cx + 1.5, 511], [cx - 3, 514.5], [cx - 5, 521], [cx - 4, 528], [cx + 1, 533]], { r: r, c: '#6a6c78', a: 0.7, w: 1.8, j: 0.15, step: 3, os: 0 });
        pen(x, [[cx - 2.6, 516], [cx - 3.8, 523]], { r: r, c: '#ffffff', a: 0.55, w: 0.7, j: 0.1, step: 4, os: 0 });
      }
      wc.put(x, W, 300, 130, 2, function (c, q) { c.translate(-110, 500); c.rotate(-0.06); mechPencil(c, q, 220); });
      wc.put(x, W, 1010, 130, 3, function (c, q) { c.translate(-100, 498); c.rotate(0.05); mechPencil(c, q, 200); });
      wc.put(x, W, 660, 40, 4, function (c, q) { c.translate(0, 508); eraser(c, q); });
      wc.put(x, W, 700, 60, 5, function (c, q) { crumbs(c, q, 0, 506, 14, 70); });
      wc.put(x, W, 560, 50, 6, function (c, q) { crumbs(c, q, 0, 510, 6, 40); });
      wc.put(x, W, 860, 60, 7, function (c, q) { crumbs(c, q, 0, 504, 8, 60); });
      wc.put(x, W, 120, 50, 8, function (c, q) { crumbs(c, q, 0, 508, 5, 40); });
    },
    flora: [
      { p: 4, h: [10, 16], w: 1.2, draw: function (c, r, h) { ticks(c, r, h); } },
      { p: 3, h: [12, 18], w: 1.2, draw: function (c, r, h) { bp(c, star5(0, -h * 0.5, h * 0.45, -1.57 + (r() - 0.5) * 0.4), r, { w: 1, step: 3 }); if (r() > 0.5) hl(c, ring(0, -h * 0.5, h * 0.3, h * 0.3, 8), r, HY, { a: 0.4, w: 4, gap: 3 }); } },
      { p: 2, h: [12, 18], w: 1.2, draw: function (c, r, h) { var s = r() > 0.5 ? 1 : -1; bp(c, [[-h * 0.4 * s, -h * 0.1], [-h * 0.1 * s, -h * 0.55], [h * 0.35 * s, -h * 0.8]], r, { w: 1, step: 3 }); bp(c, [[h * 0.12 * s, -h * 0.86], [h * 0.35 * s, -h * 0.8], [h * 0.26 * s, -h * 0.58]], r, { w: 1, step: 3 }); } },
      { p: 2, h: [10, 15], w: 1.6, draw: function (c, r, h) { var P = wc.blobPts(0, -h * 0.45, h * 0.6, h * 0.4, 9, r, 0.35); hatch(c, P, { r: r, a: 0.45, gap: 1.8, ang: -0.9 }); hatch(c, P, { r: r, a: 0.3, gap: 2.4, ang: 0.8 }); pc(c, P, r, { close: true, a: 0.55, step: 4, j: 0.3 }); } },
      { p: 1, h: [16, 22], w: 1.1, draw: function (c, r, h) { var hr = h * 0.13; bp(c, ring(0, -h + hr, hr, hr, 10), r, { w: 1, step: 3 }); bp(c, [[0, -h + hr * 2], [0, -h * 0.38]], r, { w: 1, step: 4 }); bp(c, [[-h * 0.2, 0], [0, -h * 0.38], [h * 0.2, 0]], r, { w: 1, step: 4 }); bp(c, [[-h * 0.28, -h * 0.9], [0, -h * 0.62], [h * 0.26, -h * 0.78]], r, { w: 1, step: 4 }); } },
      { p: 2, h: [12, 18], w: 0.8, draw: function (c, r, h) { var col = r() > 0.4 ? RD : BL; wc.brush(c, [[0, -h], [0.5, -h * 0.65], [0, -h * 0.34]], { w0: h * 0.17, w1: h * 0.05, c: col, a: 0.85, r: r, rough: 0.1 }); c.fillStyle = wc.rgba(col, 0.85); c.beginPath(); c.arc(0, -h * 0.13, h * 0.07, 0, 7); c.fill(); } },
      { p: 1, h: [10, 14], w: 1.2, draw: function (c, r, h) { var P = heart(0, -h * 0.5, h * 0.5); hl(c, P, r, HP, { a: 0.45, w: 4, gap: 3 }); bp(c, P, r, { close: true, w: 1, step: 3 }); } }
    ],
    props: [
      { p: 1, h: [74, 96], w: 1.05, draw: function (c, r, h) { // サングラスの太陽（足つき）
        var R = h * 0.29, cy = -h * 0.6, i; hl(c, ring(0, cy, R, R, 18), r, HY, { a: 0.42, w: 8, gap: 6 });
        for (i = 0; i < 12; i++) { var a = i / 12 * 6.2832 + 0.13, r0 = R * 1.18, r1 = R * (i % 2 ? 1.5 : 1.62); if (i % 2) bp(c, [[Math.cos(a) * r0, cy + Math.sin(a) * r0], [Math.cos(a) * r1, cy + Math.sin(a) * r1]], r, { step: 5 }); else { var P = [], k; for (k = 0; k <= 6; k++) { var d = r0 + (r1 - r0) * k / 6, w = (k % 2 ? 2.2 : -2.2); P.push([Math.cos(a) * d - Math.sin(a) * w, cy + Math.sin(a) * d + Math.cos(a) * w]); } bp(c, P, r, { step: 5 }); } }
        bp(c, ring(0, cy, R, R, 26), r, { w: 1.4, step: 5 });
        [-1, 1].forEach(function (s) { var g = [[s * R * 0.08, cy - R * 0.22], [s * R * 0.7, cy - R * 0.26], [s * R * 0.66, cy + R * 0.08], [s * R * 0.42, cy + R * 0.16], [s * R * 0.14, cy + R * 0.06]]; hatch(c, g, { r: r, c: '#1b2462', a: 0.95, gap: 1.2, w: 1.3 }); bp(c, g, r, { close: true, w: 1.2, step: 4 }); c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(s * R * 0.5, cy - R * 0.16); c.lineTo(s * R * 0.36, cy - R * 0.02); c.stroke(); });
        bp(c, [[-R * 0.1, cy - R * 0.2], [R * 0.1, cy - R * 0.2]], r, { step: 4 }); bp(c, ring(R * 0.06, cy + R * 0.3, R * 0.34, R * 0.22, 10, 0.3, 2.6), r, { step: 4 });
        bp(c, [[-R * 0.32, cy + R * 0.95], [-R * 0.36, -2], [-R * 0.56, 0]], r, { step: 5 }); bp(c, [[R * 0.32, cy + R * 0.95], [R * 0.36, -2], [R * 0.6, 0]], r, { step: 5 }); } },
      { p: 2, h: [62, 80], w: 0.95, draw: function (c, r, h) { // すわっているねこ（顔が主役）
        var hy = -h * 0.66, hr = h * 0.25, i;
        bp(c, [[-hr * 0.7, hy + hr * 0.8], [-h * 0.36, -h * 0.2], [-h * 0.3, 0], [h * 0.3, 0], [h * 0.36, -h * 0.2], [hr * 0.7, hy + hr * 0.8]], r, { step: 6 });
        bp(c, [[h * 0.3, -h * 0.04], [h * 0.46, -h * 0.1], [h * 0.48, -h * 0.34], [h * 0.38, -h * 0.42]], r, { step: 5 }); bp(c, [[-h * 0.06, 0], [-h * 0.08, -h * 0.14]], r, { step: 4 }); bp(c, [[h * 0.06, 0], [h * 0.08, -h * 0.14]], r, { step: 4 });
        var F = ring(0, hy, hr * 1.15, hr, 22); hl(c, [[-hr * 0.95, hy - hr * 0.5], [-hr * 0.8, hy - hr * 1.45], [-hr * 0.3, hy - hr * 0.95]], r, HP, { a: 0.4, w: 4, gap: 3 }); hl(c, [[hr * 0.95, hy - hr * 0.5], [hr * 0.8, hy - hr * 1.45], [hr * 0.3, hy - hr * 0.95]], r, HP, { a: 0.4, w: 4, gap: 3 });
        bp(c, F, r, { w: 1.3, step: 5 }); bp(c, [[-hr * 0.95, hy - hr * 0.5], [-hr * 0.8, hy - hr * 1.45], [-hr * 0.3, hy - hr * 0.95]], r, { step: 4 }); bp(c, [[hr * 0.95, hy - hr * 0.5], [hr * 0.8, hy - hr * 1.45], [hr * 0.3, hy - hr * 0.95]], r, { step: 4 });
        [-1, 1].forEach(function (s) { bp(c, ring(s * hr * 0.42, hy - hr * 0.05, hr * 0.17, hr * 0.13, 8, 3.4, 6.0), r, { step: 3, w: 1.3 }); hl(c, ring(s * hr * 0.62, hy + hr * 0.36, hr * 0.2, hr * 0.12, 8), r, HP, { a: 0.5, w: 3, gap: 2 }); for (i = 0; i < 3; i++) bp(c, [[s * hr * 0.7, hy + hr * (0.16 + i * 0.12)], [s * hr * 1.45, hy + hr * (0.06 + i * 0.2)]], r, { step: 6, w: 0.9 }); });
        bp(c, [[-hr * 0.08, hy + hr * 0.14], [hr * 0.08, hy + hr * 0.14], [0, hy + hr * 0.24]], r, { close: true, step: 3 }); bp(c, ring(-hr * 0.1, hy + hr * 0.3, hr * 0.1, hr * 0.1, 6, 0, 3.1), r, { step: 3 }); bp(c, ring(hr * 0.1, hy + hr * 0.3, hr * 0.1, hr * 0.1, 6, 0, 3.1), r, { step: 3 }); } },
      { p: 1, h: [86, 112], w: 0.8, draw: function (c, r, h) { // ロケット（ほのおの上に立つ）
        var w = h * 0.13, b = -h * 0.24, t = -h, i;
        for (i = 0; i < 5; i++) pc(c, ring((i - 2) * h * 0.09, -h * 0.03, h * 0.07, h * 0.05, 10, 3.3, 6.2), r, { a: 0.5, n: 1, step: 4 });
        var fl = [[-w * 0.6, b], [-w * 0.3, -h * 0.12], [-w * 0.5, -h * 0.13], [0, -h * 0.03], [w * 0.5, -h * 0.13], [w * 0.3, -h * 0.12], [w * 0.6, b]]; hl(c, fl, r, HY, { a: 0.55, w: 4, gap: 3 }); pen(c, fl, { r: r, c: RD, a: 0.85, w: 1.2, j: 0.2, step: 4, os: 0 });
        var B = [[-w, b], [-w, -h * 0.66], [-w * 0.6, -h * 0.86], [0, t], [w * 0.6, -h * 0.86], [w, -h * 0.66], [w, b]]; bp(c, B, r, { close: true, w: 1.3, step: 5 });
        hatch(c, [[w * 0.3, b], [w * 0.3, -h * 0.7], [w * 0.6, -h * 0.86], [w, -h * 0.66], [w, b]], { r: r, c: BL, a: 0.35, gap: 2 });
        hl(c, [[-w * 0.6, -h * 0.86], [0, t], [w * 0.6, -h * 0.86]], r, HP, { a: 0.45, w: 4, gap: 3 });
        bp(c, ring(0, -h * 0.6, w * 0.46, w * 0.46, 14), r, { w: 1.2, step: 3 }); bp(c, ring(0, -h * 0.6, w * 0.3, w * 0.3, 12), r, { step: 3 });
        bp(c, [[-w, -h * 0.4], [-w * 1.9, -h * 0.18], [-w * 1.8, b - h * 0.02], [-w, b]], r, { step: 4 }); bp(c, [[w, -h * 0.4], [w * 1.9, -h * 0.18], [w * 1.8, b - h * 0.02], [w, b]], r, { step: 4 });
        pc(c, [[-w * 0.7, -h * 0.34], [w * 0.7, -h * 0.34]], r, { a: 0.5, n: 1, step: 4 }); } }
    ],
    // 地面（鉛筆でぬった所）の中に眠っているもの
    buried: [
      { p: 2, h: [16, 22], w: 1.8, center: true, draw: function (c, r, h) { var w = h * 1.4, P = [[w * 0.45, h * 0.12], [-w * 0.42, h * 0.12], [-w * 0.5, 0], [-w * 0.42, -h * 0.16], [w * 0.5, -h * 0.16], [w * 0.56, -h * 0.02], [w * 0.5, h * 0.08], [-w * 0.3, h * 0.08], [-w * 0.34, -h * 0.02], [-w * 0.28, -h * 0.08], [w * 0.3, -h * 0.08]]; pen(c, P, { r: r, c: '#5c6070', a: 0.8, w: 1.2, j: 0.15, step: 4, os: 0 }); } }, // ゼムクリップ
      { p: 1, h: [12, 16], w: 1.6, center: true, draw: function (c, r, h) { pen(c, [[-h * 0.6, h * 0.2], [-h * 0.6, -h * 0.1], [h * 0.6, -h * 0.1], [h * 0.6, h * 0.2]], { r: r, c: '#5c6070', a: 0.85, w: 1.4, j: 0.1, step: 4, os: 0 }); } }, // ホッチキスのしん
      { p: 2, h: [14, 20], w: 1.3, center: true, draw: function (c, r, h) { pc(c, star5(0, 0, h * 0.45, -1.4), r, { a: 0.7, step: 4, j: 0.3 }); } } // 消しかけの星
    ],
    haz: function (x, r, R, th) { scribble(x, r, R, th.hazCol, true); }
  };

  // ---------- 2-2 トラック（夕方の校庭。持久走の日）----------
  function runner(c, q, s, ph, sh) { // 走る子（体操服）。足もとが 0
    var lean = 0.22, hx = s * lean * 0.9, hy = -s * 0.9, kx = Math.sin(ph) * s * 0.22;
    // 長いかげ（右へのびる）
    if (sh) hatch(c, [[-s * 0.1, 0], [s * 0.1, 0], [s * 2.6, s * 0.16], [s * 2.3, s * 0.24]], { r: q, a: 0.22, gap: 2, ang: -1.2 });
    pc(c, [[0, -s * 0.48], [kx * 0.6 + s * 0.12, -s * 0.24], [kx + s * 0.06, 0]], q, { a: 0.6, w: 1.1, step: 5 });
    pc(c, [[0, -s * 0.48], [-kx * 0.6 - s * 0.02, -s * 0.24], [-kx - s * 0.16, -s * 0.06]], q, { a: 0.6, w: 1.1, step: 5 });
    var sh2 = [[-s * 0.1, -s * 0.52], [s * 0.12, -s * 0.52], [s * 0.1, -s * 0.4], [-s * 0.12, -s * 0.4]]; hatch(c, sh2, { r: q, c: '#28306a', a: 0.6, gap: 1.4 }); // 紺の短パン
    pc(c, [[-s * 0.1, -s * 0.52], [hx - s * 0.12, -s * 0.8], [hx + s * 0.12, -s * 0.8], [s * 0.12, -s * 0.52]], q, { a: 0.6, close: true, step: 5 });
    pc(c, [[hx - s * 0.04, -s * 0.76], [hx - s * 0.2, -s * 0.6], [hx - s * 0.08, -s * 0.52]], q, { a: 0.55, step: 5 }); pc(c, [[hx + s * 0.06, -s * 0.76], [hx + s * 0.26, -s * 0.66], [hx + s * 0.34, -s * 0.78]], q, { a: 0.55, step: 5 });
    pc(c, ring(hx + s * 0.04, hy, s * 0.1, s * 0.11, 10), q, { a: 0.65, step: 4 }); hatch(c, ring(hx + s * 0.02, hy - s * 0.02, s * 0.11, s * 0.09, 8, 3.2, 6.2), { r: q, a: 0.5, gap: 1.4 });
  }
  function teacher(c, q, s) { // ストップウォッチの先生（ジャージ）。足もとが 0
    hatch(c, [[-s * 0.12, 0], [s * 0.12, 0], [s * 2.2, s * 0.14], [s * 1.9, s * 0.22]], { r: q, a: 0.22, gap: 2, ang: -1.2 });
    var J = [[-s * 0.16, -s * 0.84], [s * 0.16, -s * 0.84], [s * 0.18, -s * 0.46], [s * 0.12, 0], [s * 0.02, 0], [0, -s * 0.4], [-s * 0.02, 0], [-s * 0.12, 0], [-s * 0.18, -s * 0.46]];
    hatch(c, J, { r: q, c: '#2f3a78', a: 0.35, gap: 2 }); pc(c, J, q, { close: true, a: 0.6, step: 5 });
    pc(c, [[s * 0.15, -s * 0.8], [s * 0.3, -s * 0.9], [s * 0.26, -s * 1.04]], q, { a: 0.6, step: 4 }); bp(c, ring(s * 0.26, -s * 1.08, s * 0.05, s * 0.05, 8), q, { a: 0.85, step: 2 }); bp(c, [[s * 0.26, -s * 1.13], [s * 0.26, -s * 1.16]], q, { a: 0.85, step: 2 });
    pc(c, [[-s * 0.15, -s * 0.8], [-s * 0.24, -s * 0.6], [-s * 0.16, -s * 0.48]], q, { a: 0.6, step: 4 }); pc(c, [[-s * 0.16, -s * 0.84], [-s * 0.18, -s * 0.48]], q, { a: 0.4, n: 1, step: 4 });
    pc(c, [[-s * 0.06, -s * 0.84], [0, -s * 0.72], [s * 0.06, -s * 0.84]], q, { a: 0.5, n: 1, step: 3 }); pen(c, ring(0, -s * 0.7, s * 0.025, s * 0.025, 6), { r: q, c: RD, a: 0.7, w: 1, j: 0.1, step: 2, os: 0 });
    pc(c, ring(0, -s * 0.94, s * 0.1, s * 0.11, 12), q, { a: 0.65, step: 4 }); pc(c, [[-s * 0.12, -s * 1.0], [s * 0.1, -s * 1.03], [s * 0.2, -s * 0.99]], q, { a: 0.6, step: 4 }); hatch(c, [[-s * 0.12, -s * 1.0], [-s * 0.08, -s * 1.08], [s * 0.08, -s * 1.08], [s * 0.1, -s * 1.03]], { r: q, a: 0.5, gap: 1.4 });
  }
  // 空の色の帯。上のふちが波うつ（左右のはしでつながる）
  function band(W, y0, y1, amp, s) { var p = [], X; for (X = -4; X <= W + 4; X += 20) p.push([X, y0 + amp * (0.6 * Math.sin(X / W * 6.2832 * 3 + s) + 0.4 * Math.sin(X / W * 6.2832 * 7 + s * 2.3))]); p.push([W + 4, y1], [-4, y1]); return p; }
  function laneY(k, x, W) { var f = [0, 0.12, 0.26, 0.42, 0.6, 0.8, 1][k], top = 352 + Math.sin(x / W * 6.2832 + 0.7) * 5, bot = 470 + Math.sin(x / W * 6.2832 * 2 + 1.9) * 6; return top + (bot - top) * f; }
  TH.track = {
    pal: { paper: '#f8f3e8', top: '#f0d8b8', mid: '#f6e3c6', bot: '#f6ebd8', cloud: '#fbe8d0', sun: '#ffcf8a', g1: '#d5b28e', g2: '#e0c6a6', g3: '#ebdcc6', fog: '#f6e8d4', grid: '#7ea5d8', pencil: '#5d5960', ink: '#2a3478' },
    sun: [0, 0, 0], cloud: 0, fog: [0.08, 0.18, 0.1, 0.24], ground: 0, light: '#ffb65a', weather: 'dust', dark: 0, hazCol: '#2a2630', printCol: 'rgba(60,46,40,1)', dense: 0.7,
    // 走るほど、夕日の色が強くなり、息がつまる感じ
    mood: function (sim) { return [[1.15, 0.86, 0.68], sim.stage.boss ? 0 : 0.15 + 0.4 * K.smooth((sim.stageT() - 6) / 26)]; },
    far: function (x, W, H, r) {
      paper(x, W, H, r, '#f8f3e8', null);
      // 夕方の空: 色鉛筆の重ねぬり（地平線に近いほどこい）
      hatch(x, band(W, 40, 160, 16, 1), { r: r, c: HY, a: 0.1, gap: 6, w: 2.4, ang: -0.3, mul: true });
      hatch(x, band(W, 128, 240, 14, 2), { r: r, c: HO, a: 0.14, gap: 4.5, w: 2, ang: -0.3, mul: true });
      hatch(x, band(W, 204, 312, 10, 3), { r: r, c: HO, a: 0.22, gap: 3.2, w: 2, ang: -0.28, mul: true });
      // 低い夕日
      wc.put(x, W, 250, 60, 3, function (c, q) { hl(c, ring(0, 240, 30, 30, 16), q, HY, { a: 0.5, w: 7, gap: 5 }); hatch(c, ring(0, 240, 30, 30, 16), { r: q, c: HO, a: 0.4, gap: 2.6, w: 1.4, ang: 0.4, mul: true }); pen(c, ring(0, 240, 31, 31, 22), { r: q, c: '#e2803a', a: 0.6, w: 1.2, n: 2, j: 0.5, step: 8 }); });
      // 校舎（4 階、まん中に時計）と体育館
      wc.put(x, W, 715, 320, 4, function (c, q) {
        var L = -300, R = 290, T = 150, B = 300, i, k; hatch(c, [[L, T], [R, T], [R, B], [L, B]], { r: q, a: 0.09, gap: 3.6, ang: -1.1 });
        pc(c, [[L, B], [L, T], [R, T], [R, B]], q, { a: 0.5, w: 1.1 }); pc(c, [[L - 4, T - 2], [R + 4, T - 2]], q, { a: 0.4, n: 1 });
        for (i = 0; i < 60; i++) pc(c, [[L + i * 10, T - 2], [L + i * 10, T - 12]], q, { a: 0.25, n: 1, os: 0, w: 0.6 }); pc(c, [[L, T - 12], [R, T - 12]], q, { a: 0.25, n: 1 });
        for (k = 0; k < 4; k++) for (i = 0; i < 19; i++) { var wx = L + 12 + i * 30.5, wy = T + 12 + k * 34; if (wx > -36 && wx < 26) continue; pc(c, rc(wx, wy, 20, 18), q, { close: true, a: 0.36, n: 1, j: 0.3 }); if (k < 3 && i < 7 && q() < 0.5) hl(c, rc(wx + 1, wy + 1, 18, 16), q, HO, { a: 0.4, w: 4, gap: 3 }); }
        pc(c, [[-40, B], [-40, T - 36], [36, T - 36], [36, B]], q, { a: 0.5, w: 1.1 }); hatch(c, rc(10, T - 36, 26, B - T + 36), { r: q, a: 0.16, gap: 2.6 });
        clock(c, q, -2, T - 14, 12);
        pc(c, rc(-24, B - 44, 44, 44), q, { close: true, a: 0.4, n: 1 });
      });
      wc.put(x, W, 1150, 120, 5, function (c, q) {
        var L = -96, R = 96, T = 210, B = 300; pc(c, [[L, B], [L, T], [R, T], [R, B]], q, { a: 0.48 }); var P = [], i; for (i = 0; i <= 16; i++) { var u = i / 16; P.push([L - 4 + (R - L + 8) * u, T - Math.sin(u * 3.1416) * 34]); } pc(c, P, q, { a: 0.5, step: 20 });
        hatch(c, [[L, T], [R, T], [R, B], [L, B]], { r: q, a: 0.08, gap: 3.6, ang: -1.1 }); for (i = 0; i < 8; i++) pc(c, rc(L + 10 + i * 23, T + 12, 14, 10), q, { close: true, a: 0.3, n: 1 });
      });
      // かれ木
      [[372, 96], [1032, 80], [40, 70]].forEach(function (a, i) { wc.put(x, W, a[0], 70, 20 + i, function (c, q) { c.translate(0, 304); (function br(x0, y0, an, L, d) { var x1 = x0 + Math.cos(an) * L, y1 = y0 + Math.sin(an) * L; pc(c, [[x0, y0], [x1, y1]], q, { a: 0.42, n: 1, w: 0.6 + d * 0.3, step: 30 }); if (d > 0) { br(x1, y1, an - 0.4 - q() * 0.3, L * 0.68, d - 1); br(x1, y1, an + 0.4 + q() * 0.3, L * 0.68, d - 1); } })(0, 0, -1.5708, a[1] * 0.34, 4); }); });
      // フェンス（金網）
      hatch(x, rc(-4, 262, W + 8, 48), { r: r, a: 0.1, gap: 7, ang: 0.8 }); hatch(x, rc(-4, 262, W + 8, 48), { r: r, a: 0.1, gap: 7, ang: -0.8 });
      pc(x, [[-4, 262], [W + 4, 262]], r, { a: 0.4, step: 60 }); pc(x, [[-4, 310], [W + 4, 310]], r, { a: 0.45, step: 60 });
      var i; for (i = 0; i < 20; i++) { var px = i * 64 + 8; pc(x, [[px, 258], [px, 312]], r, { a: 0.42, w: 1.2 }); hatch(x, [[px - 1, 312], [px + 2, 312], [px + 120, 330], [px + 112, 332]], { r: r, a: 0.14, gap: 2.2, ang: -1.3 }); }
      // サッカーのゴールと、その長いかげ
      wc.put(x, W, 150, 150, 6, function (c, q) {
        hatch(c, [[-60, 322], [60, 322], [230, 352], [110, 352]], { r: q, a: 0.14, gap: 2.4, ang: -1.2 });
        hatch(c, [[-60, 276], [60, 276], [70, 268], [-50, 268]], { r: q, a: 0.12, gap: 4, ang: 0.8 }); hatch(c, rc(-60, 276, 120, 46), { r: q, a: 0.12, gap: 5, ang: 0.8 }); hatch(c, rc(-60, 276, 120, 46), { r: q, a: 0.12, gap: 5, ang: -0.8 });
        pc(c, [[-60, 322], [-60, 276], [60, 276], [60, 322]], q, { a: 0.6, w: 1.4 }); pc(c, [[-60, 276], [-50, 268], [70, 268], [60, 276]], q, { a: 0.4, n: 1 }); pc(c, [[70, 268], [74, 318]], q, { a: 0.3, n: 1 });
      });
      // 地面（地平線から手前へ）
      pc(x, [[-4, 314], [W + 4, 314]], r, { a: 0.3, n: 1, step: 60 }); hatch(x, rc(-4, 314, W + 8, 232), { r: r, c: '#c99a6a', a: 0.08, gap: 4.4, ang: -0.18, mul: true });
    },
    mid: function (x, W, H, r) {
      // トラックの土（色鉛筆）と、レーンの線（1 本ずつ。2 本にすると、塗っていない所で線が多すぎる）
      var P = [], k, X; for (X = -4; X <= W + 4; X += 32) P.push([X, laneY(0, X, W)]); for (X = W + 4; X >= -4; X -= 32) P.push([X, laneY(6, X, W)]);
      hatch(x, P, { r: r, c: '#c27a48', a: 0.13, gap: 3.4, w: 1.3, ang: -0.22 });
      for (k = 0; k <= 6; k++) { var L = []; for (X = -4; X <= W + 4; X += 32) L.push([X, laneY(k, X, W)]); pc(x, L, r, { a: k === 0 || k === 6 ? 0.42 : 0.24, n: 1, step: 40, w: k === 0 || k === 6 ? 1 : 0.8 }); }
      // 走る子たちと、ストップウォッチの先生
      [[120, 1, 0.3], [300, 3, 2.1], [520, 2, 4.0], [610, 4, 1.0], [880, 5, 3.0], [1060, 3, 5.2], [1210, 1, 2.6]].forEach(function (a, i) { var y = (laneY(a[1], a[0], W) + laneY(a[1] + 1, a[0], W)) / 2 + 2, s = 22 + (y - 352) * 0.17; wc.put(x, W, a[0], 90, 10 + i, function (c, q) { c.translate(0, y); runner(c, q, s, a[2], true); }); });
      wc.put(x, W, 760, 90, 30, function (c, q) { c.translate(0, laneY(6, 760, W) + 4); teacher(c, q, 52); });
      // 周回の数の板（あと何周）
      wc.put(x, W, 820, 30, 31, function (c, q) { c.translate(0, laneY(6, 820, W) + 6); pc(c, [[-12, 0], [-10, -26]], q, { a: 0.5 }); pc(c, [[12, 0], [10, -26]], q, { a: 0.5 }); bp(c, rc(-16, -52, 32, 28), q, { close: true, a: 0.8 }); pen(c, [[-6, -45], [4, -46], [-2, -38], [5, -36], [-6, -30]], { r: q, c: RD, a: 0.85, w: 1.8, j: 0.2, step: 3, os: 0 }); });
    },
    near: function (x, W, H, r) {
      // トラックの内側のふち石
      var P1 = [], P2 = [], X, i; for (X = -4; X <= W + 4; X += 40) { P1.push([X, 486 + Math.sin(X / W * 6.2832 * 3) * 3]); P2.push([X, 493 + Math.sin(X / W * 6.2832 * 3) * 3]); }
      pc(x, P1, r, { a: 0.5, step: 40 }); pc(x, P2, r, { a: 0.42, n: 1, step: 40 }); for (i = 0; i < 49; i++) { var bx = i * 26.1 + 4, by = 486 + Math.sin(bx / W * 6.2832 * 3) * 3; pc(x, [[bx, by], [bx, by + 7]], r, { a: 0.35, n: 1, os: 0 }); }
      // 草（鉛筆と黄緑の色鉛筆）
      for (i = 0; i < 150; i++) (function (px) { wc.put(x, W, px, 12, 200 + i, function (c, q) { var y = 500 + q() * 40, k, n = 3 + Math.floor(q() * 3); for (k = 0; k < n; k++) { var gx = (k - n / 2) * 2.4, L = 5 + q() * 9, a = (q() - 0.5) * 0.9; pen(c, [[gx, y], [gx + Math.sin(a) * L, y - L]], { r: q, c: k % 2 ? '#8e9b3e' : GR, a: k % 2 ? 0.55 : 0.4, w: 0.9, j: 0.2, step: 20, os: 0 }); } }); })(r() * W);
      // 水とう と タオル
      wc.put(x, W, 420, 30, 3, function (c, q) { c.translate(0, 514); bp(c, [[-9, 0], [-9, -34], [-6, -40], [6, -40], [9, -34], [9, 0]], q, { close: true, a: 0.75 }); bp(c, rc(-6, -48, 12, 8), q, { close: true, a: 0.75 }); hl(c, rc(-9, -26, 18, 12), q, '#9fc4f0', { a: 0.4 }); hatch(c, [[9, 0], [40, 6], [36, 10], [-6, 4]], { r: q, a: 0.18, gap: 2 }); });
      wc.put(x, W, 940, 50, 4, function (c, q) { c.translate(0, 520); var T = [[-30, 0], [-26, -10], [24, -12], [30, -2], [26, 4], [-28, 4]]; hl(c, T, q, HP, { a: 0.3 }); bp(c, T, q, { close: true, a: 0.7 }); pc(c, [[-24, -4], [26, -6]], q, { a: 0.35, n: 1 }); });
    },
    flora: [
      { p: 5, h: [10, 18], w: 1.2, draw: function (c, r, h) { var k, n = 4 + Math.floor(r() * 3); for (k = 0; k < n; k++) { var x = (k - n / 2) * h * 0.14, L = h * (0.5 + r() * 0.5), a = (r() - 0.5) * 0.8; pen(c, [[x, 0], [x + Math.sin(a) * L * 0.5, -L * 0.5], [x + Math.sin(a) * L, -L]], { r: r, c: k % 2 ? '#8e9b3e' : GR, a: k % 2 ? 0.6 : 0.5, w: 1, j: 0.2, step: 8, os: 0 }); } } },
      { p: 2, h: [6, 10], w: 2.2, draw: function (c, r, h) { var P = wc.blobPts(0, -h * 0.4, h * 0.8, h * 0.4, 8, r, 0.3); hatch(c, P, { r: r, a: 0.3, gap: 1.6, ang: -0.9 }); pc(c, P, r, { close: true, a: 0.55, step: 3, j: 0.2, n: 1 }); } },
      { p: 1, h: [8, 12], w: 1.4, draw: function (c, r, h) { var P = [[-h * 0.5, -h * 0.1], [-h * 0.1, -h * 0.6], [h * 0.5, -h * 0.5], [h * 0.1, 0]]; hatch(c, P, { r: r, c: HO, a: 0.6, gap: 1.6, w: 1.2 }); pen(c, P, { r: r, c: '#b8642e', a: 0.7, w: 0.9, j: 0.15, step: 3, close: true }); pen(c, [[-h * 0.5, -h * 0.1], [h * 0.5, -h * 0.5]], { r: r, c: '#b8642e', a: 0.5, w: 0.7, j: 0.1, step: 4, os: 0 }); } },
      { p: 1, h: [12, 16], w: 0.8, draw: function (c, r, h) { wc.brush(c, [[0, -h], [0.4, -h * 0.65], [0, -h * 0.34]], { w0: h * 0.16, w1: h * 0.05, c: RD, a: 0.8, r: r, rough: 0.1 }); c.fillStyle = wc.rgba(RD, 0.8); c.beginPath(); c.arc(0, -h * 0.13, h * 0.07, 0, 7); c.fill(); } }
    ],
    props: [
      { p: 2, h: [36, 46], w: 0.9, draw: function (c, r, h) { // 三角コーン
        var w = h * 0.4, C = [[-w * 0.3, -h * 0.94], [w * 0.3, -h * 0.94], [w * 0.85, -h * 0.12], [-w * 0.85, -h * 0.12]]; hl(c, C, r, HO, { a: 0.55, w: 5, gap: 4 }); hl(c, [[-w * 0.6, -h * 0.5], [w * 0.6, -h * 0.5], [w * 0.68, -h * 0.38], [-w * 0.68, -h * 0.38]], r, '#ffffff', { a: 0.9, mul: false });
        bp(c, C, r, { close: true, w: 1.2, step: 5 }); bp(c, [[-w * 0.6, -h * 0.5], [w * 0.6, -h * 0.5]], r, { step: 5 }); bp(c, [[-w * 0.68, -h * 0.38], [w * 0.68, -h * 0.38]], r, { step: 5 }); bp(c, rc(-w * 1.05, -h * 0.12, w * 2.1, h * 0.12), r, { close: true, step: 5 });
        hatch(c, [[w * 1.05, 0], [w * 3.2, h * 0.08], [w * 3, h * 0.14], [w * 0.9, h * 0.04]], { r: r, a: 0.25, gap: 2 }); } },
      { p: 1, h: [40, 50], w: 1.5, draw: function (c, r, h) { // ハードル
        var w = h * 0.62; pc(c, [[-w, 0], [-w, -h * 0.8]], r, { a: 0.7, w: 1.4 }); pc(c, [[w, 0], [w, -h * 0.8]], r, { a: 0.7, w: 1.4 }); pc(c, [[-w - 8, 0], [-w + 8, 0]], r, { a: 0.7 }); pc(c, [[w - 8, 0], [w + 8, 0]], r, { a: 0.7 });
        var B = rc(-w - 2, -h * 0.94, w * 2 + 4, h * 0.16); bp(c, B, r, { close: true, step: 6 }); var i; for (i = 0; i < 4; i++) hatch(c, rc(-w + i * w * 0.5, -h * 0.94, w * 0.25, h * 0.16), { r: r, c: RD, a: 0.7, gap: 1.6 });
        hatch(c, [[-w, 0], [w, 0], [w + h * 1.6, h * 0.1], [-w + h * 1.6, h * 0.1]], { r: r, a: 0.18, gap: 2 }); } },
      { p: 1, h: [60, 76], w: 0.9, draw: function (c, r, h) { // すみの旗
        pc(c, [[0, 0], [0, -h]], r, { a: 0.7, w: 1.6 }); var F = [[0, -h], [h * 0.42, -h * 0.86], [0, -h * 0.72]]; hatch(c, F, { r: r, c: RD, a: 0.6, gap: 1.6, w: 1.2 }); pen(c, F, { r: r, c: RD, a: 0.85, w: 1.1, j: 0.2, step: 4, close: true });
        hatch(c, [[-1, 0], [1, 0], [h * 1.3, h * 0.08], [h * 1.26, h * 0.12]], { r: r, a: 0.22, gap: 1.6 }); } }
    ],
    buried: [
      { p: 3, h: [10, 16], w: 1.8, center: true, draw: function (c, r, h) { var k; for (k = 0; k < 3; k++) { var P = wc.blobPts((r() - 0.5) * h * 1.2, (r() - 0.5) * h * 0.5, h * (0.2 + r() * 0.2), h * (0.14 + r() * 0.12), 7, r, 0.3); hatch(c, P, { r: r, a: 0.4, gap: 1.6 }); pc(c, P, r, { close: true, a: 0.6, step: 3, j: 0.2, n: 1 }); } } }, // 小石
      { p: 1, h: [14, 20], w: 1.6, center: true, draw: function (c, r, h) { c.fillStyle = 'rgba(70,58,52,0.6)'; var k; for (k = 0; k < 6; k++) { c.beginPath(); c.arc(-h * 0.5 + (k % 3) * h * 0.22 + (k < 3 ? 0 : h * 0.6), (k < 3 ? -1 : 1) * h * 0.12, h * 0.05, 0, 7); c.fill(); } } } // スパイクのあと
    ],
    haz: function (x, r, R, th) { scribble(x, r, R, th.hazCol, false); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
