// 水彩の筆。面の景色と草木を、はじめに一度だけ描いておく
// 多角形のふちをゆがめた薄い色を何枚も重ねて、にじみと濃淡を作る
(function (root) {
  'use strict';
  var K = root.K, wc = K.wc = {};
  wc.rng = function (seed) { var s = (seed * 2654435761) >>> 0 || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
  wc.canvas = function (w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  function gauss(r) { var u = 1 - r(), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2831853 * v); }
  wc.gauss = gauss;
  wc.hex = function (c) { if (typeof c !== 'string') return c; var n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  wc.rgba = function (c, a) { c = wc.hex(c); return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a + ')'; };
  wc.mix = function (a, b, f) { a = wc.hex(a); b = wc.hex(b); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };
  wc.shade = function (c, f) { return f < 0 ? wc.mix(c, [20, 22, 40], -f) : wc.mix(c, [255, 250, 238], f); };

  function deform(p, r, v, n) {
    for (var k = 0; k < n; k++) {
      var q = [], i, L = p.length;
      for (i = 0; i < L; i++) {
        var a = p[i], b = p[(i + 1) % L], len = Math.hypot(b[0] - a[0], b[1] - a[1]), vv = (a[2] == null ? 1 : a[2]) * v;
        var t = 0.5 + gauss(r) * 0.12, s = len * vv * 0.42;
        q.push(a); if (len > 1.6) q.push([a[0] + (b[0] - a[0]) * t + gauss(r) * s, a[1] + (b[1] - a[1]) * t + gauss(r) * s, a[2]]);
      }
      p = q; v *= 0.82;
    }
    return p;
  }
  wc.deform = deform;
  function tr(ctx, p) { ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]); ctx.closePath(); }
  // 洗い: pts 多角形, c 色, a 全体の濃さ(0..1), n 枚数, v ゆがみ, edge ふちの濃さ, base 下塗りの濃さ
  wc.wash = function (ctx, pts, o) {
    var r = o.r || wc.rng(o.seed || 7), n = o.n || 16, a = o.a == null ? 0.8 : o.a, v = o.v == null ? 0.22 : o.v, d = o.d || 3, i;
    var base = deform(pts, r, v * 0.7, 1), la = 1 - Math.pow(1 - Math.min(0.985, a), 1 / n);
    if (o.base) { ctx.fillStyle = wc.rgba(o.bc || o.c, o.base); tr(ctx, base); ctx.fill(); }
    for (i = 0; i < n; i++) {
      var f = i / n, cc = o.c2 ? wc.mix(o.c, o.c2, r()) : o.c;
      ctx.fillStyle = wc.rgba(cc, la); tr(ctx, deform(base, r, v * (0.5 + 0.7 * f), d)); ctx.fill();
    }
    if (o.edge) { ctx.lineJoin = 'round'; ctx.strokeStyle = wc.rgba(o.ec || wc.shade(o.c, -0.45), o.edge); for (i = 0; i < 2; i++) { ctx.lineWidth = (o.ew || 1) * (0.7 + r() * 0.8); tr(ctx, deform(base, r, v * 0.25, 2)); ctx.stroke(); } }
  };
  // 筆の一筆（太さが変わる、ふちがざらつく）
  wc.brush = function (ctx, pts, o) {
    var r = o.r || wc.rng(o.seed || 3), n = pts.length, up = [], dn = [], i, rough = o.rough == null ? 0.18 : o.rough;
    for (i = 0; i < n; i++) {
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, f = i / Math.max(1, n - 1);
      var w = (o.w0 + (o.w1 - o.w0) * f) * (o.taper ? Math.sin(Math.min(1, f * 1.15 + 0.06) * Math.PI) * 0.9 + 0.1 : 1) * 0.5;
      up.push([pts[i][0] - dy / L * w * (1 + gauss(r) * rough), pts[i][1] + dx / L * w * (1 + gauss(r) * rough)]);
      dn.push([pts[i][0] + dy / L * w * (1 + gauss(r) * rough), pts[i][1] - dx / L * w * (1 + gauss(r) * rough)]);
    }
    ctx.fillStyle = wc.rgba(o.c, o.a == null ? 1 : o.a); tr(ctx, up.concat(dn.reverse())); ctx.fill();
  };
  wc.ink = function (ctx, pts, w, c, a, r) { wc.brush(ctx, pts, { w0: w, w1: w * 0.6, c: c, a: a == null ? 0.85 : a, r: r, rough: 0.3 }); };
  wc.blobPts = function (x, y, rx, ry, n, r, j) { var p = [], i; n = n || 10; for (i = 0; i < n; i++) { var a = i / n * 6.2832, k = 1 + (r() - 0.5) * (j == null ? 0.3 : j); p.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); } return p; };
  wc.blob = function (ctx, x, y, rx, ry, o) { var r = o.r || wc.rng(o.seed || 5); wc.wash(ctx, wc.blobPts(x, y, rx, ry, o.pts || 9, r, o.j), Object.assign({ r: r, n: 10, v: 0.3, d: 2 }, o)); };
  wc.dots = function (ctx, x, y, rx, ry, n, s0, s1, c, a, r) { for (var i = 0; i < n; i++) { var an = r() * 6.2832, k = Math.sqrt(r()), s = s0 + r() * (s1 - s0); ctx.fillStyle = wc.rgba(Array.isArray(c[0]) || typeof c[0] === 'string' && c.length < 7 ? c[Math.floor(r() * c.length)] : c, a * (0.5 + 0.5 * r())); ctx.beginPath(); ctx.ellipse(x + Math.cos(an) * rx * k, y + Math.sin(an) * ry * k, s, s * (0.6 + 0.5 * r()), r() * 3, 0, 7); ctx.fill(); } };
  // 尾根: 横に継ぎ目なくつながる高さの列（W で一周）
  wc.ridge = function (W, step, base, oct, seed) { // oct: [[周期の数, 振幅], ...]
    var r = wc.rng(seed), ph = oct.map(function () { return r() * 6.2832; }), p = [], x;
    for (x = 0; x <= W; x += step) { var y = base; for (var i = 0; i < oct.length; i++) y -= oct[i][1] * Math.sin(x / W * 6.2832 * oct[i][0] + ph[i]); p.push([x, y]); }
    return p;
  };
  wc.jag = function (W, n, base, amp, seed, sharp) { // とがった山並み（継ぎ目なし）
    var r = wc.rng(seed), p = [], i, hs = []; for (i = 0; i < n; i++) hs.push(r());
    for (i = 0; i <= n; i++) { var x = W * i / n, h = hs[i % n]; p.push([x, base - amp * Math.pow(h, sharp || 1)]); if (i < n) { var h2 = (hs[i] + hs[(i + 1) % n]) / 2 + (r() - 0.5) * 0.35; p.push([x + W / n * (0.35 + 0.3 * r()), base - amp * Math.pow(K.clamp(h2, 0, 1), sharp || 1)]); } }
    return p;
  };
  // 尾根から下を塗る
  wc.hill = function (ctx, ridge, bottom, o) {
    var W = ridge[ridge.length - 1][0], pts = ridge.map(function (q) { return [q[0], q[1], 1]; }), r = o.r || wc.rng(o.seed || 9), i;
    // 継ぎ目: 左右に少しはみ出させる
    var ext = [[-60, pts[pts.length - 1][1], 0.2]].concat(pts.map(function (q) { return [q[0], q[1], o.rv == null ? 0.6 : o.rv]; }), [[W + 60, pts[0][1], 0.2], [W + 60, bottom, 0.02], [-60, bottom, 0.02]]);
    var n = o.n || 14, la = 1 - Math.pow(1 - Math.min(0.985, o.a == null ? 0.85 : o.a), 1 / n), g;
    if (o.base) { ctx.fillStyle = wc.rgba(o.bc || o.c, o.base); tr(ctx, ext); ctx.fill(); }
    for (i = 0; i < n; i++) {
      var f = i / n, off = o.drop ? (r() * o.drop) : 0, e = deform(ext.map(function (q, k) { return k > 0 && k < ext.length - 3 ? [q[0], q[1] + off * (0.3 + r()), q[2]] : q; }), r, (o.v || 0.16) * (0.4 + f), 1);
      g = ctx.createLinearGradient(0, o.gt || 200, 0, bottom); var c0 = o.c2 ? wc.mix(o.c, o.c2, r()) : o.c; g.addColorStop(0, wc.rgba(c0, la)); g.addColorStop(o.fade || 0.75, wc.rgba(o.cb || c0, la * (o.fa == null ? 0.5 : o.fa))); g.addColorStop(1, wc.rgba(o.cb || c0, la * (o.fb == null ? 0.2 : o.fb)));
      ctx.fillStyle = g; tr(ctx, e); ctx.fill();
    }
    if (o.edge) { ctx.strokeStyle = wc.rgba(o.ec || wc.shade(o.c, -0.4), o.edge); ctx.lineJoin = 'round'; ctx.lineWidth = o.ew || 1.1; ctx.beginPath(); ridge.forEach(function (q, k) { var y = q[1] + gauss(r) * 0.4; if (k) ctx.lineTo(q[0], y); else ctx.moveTo(q[0], y); }); ctx.stroke(); }
  };
  wc.yAt = function (ridge, x) { var W = ridge[ridge.length - 1][0]; x = ((x % W) + W) % W; for (var i = 1; i < ridge.length; i++) if (x <= ridge[i][0]) { var a = ridge[i - 1], b = ridge[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / Math.max(0.001, b[0] - a[0]); } return ridge[0][1]; };
  // 絵を継ぎ目をまたいで置く
  wc.put = function (ctx, W, x, hw, seed, draw) { var d = [0]; if (x - hw < 0) d.push(W); if (x + hw > W) d.push(-W); d.forEach(function (o) { ctx.save(); ctx.translate(x + o, 0); draw(ctx, wc.rng(seed)); ctx.restore(); }); };
  wc.fadeBottom = function (ctx, W, y0, y1, a) { var g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + (a == null ? 1 : a) + ')'); ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = g; ctx.fillRect(-80, y0, W + 160, 900); ctx.restore(); };

  // ======== 木・家など（足もとが 0,0）========
  var T = wc.T = {};
  T.cypress = function (ctx, r, h, c) { c = c || '#47603f'; var w = h * 0.13; wc.wash(ctx, [[-w * 0.5, 0], [-w, -h * 0.35], [-w * 0.7, -h * 0.75], [0, -h], [w * 0.7, -h * 0.72], [w, -h * 0.35], [w * 0.5, 0]], { c: c, c2: wc.shade(c, -0.25), a: 0.92, n: 12, v: 0.2, r: r, edge: 0.3, base: 0.5 }); wc.wash(ctx, [[0, -h * 0.05], [w * 0.2, -h * 0.5], [w * 0.1, -h * 0.9], [w * 0.8, -h * 0.5], [w * 0.7, -h * 0.1]], { c: wc.shade(c, -0.4), a: 0.35, n: 6, v: 0.3, r: r }); };
  T.round = function (ctx, r, h, c, trunk) { // 広葉樹
    var R = h * 0.36; wc.ink(ctx, [[0, 0], [r() * 4 - 2, -h * 0.3], [r() * 6 - 3, -h * 0.62]], h * 0.09, trunk || '#6b5140', 0.9, r); wc.ink(ctx, [[0, -h * 0.35], [-h * 0.14, -h * 0.6]], h * 0.05, trunk || '#6b5140', 0.85, r); wc.ink(ctx, [[0, -h * 0.4], [h * 0.15, -h * 0.62]], h * 0.05, trunk || '#6b5140', 0.85, r);
    for (var i = 0; i < 6; i++) { var a = r() * 6.28, k = 0.2 + r() * 0.5; wc.blob(ctx, Math.cos(a) * R * k, -h * 0.68 + Math.sin(a) * R * k * 0.75, R * (0.5 + r() * 0.25), R * (0.42 + r() * 0.2), { c: wc.shade(c, (r() - 0.55) * 0.35), a: 0.75, n: 8, r: r, v: 0.36, edge: 0.14 }); }
    wc.dots(ctx, -R * 0.1, -h * 0.72, R * 0.95, R * 0.75, 46, h * 0.012, h * 0.034, [wc.shade(c, 0.3), wc.shade(c, -0.25), c], 0.5, r);
  };
  T.pine = function (ctx, r, h, c) { // 松（曲がった幹と、平たい葉の段）
    c = c || '#2f5a4a'; var dx = (r() - 0.5) * h * 0.4, tk = [[0, 0], [dx * 0.4, -h * 0.3], [dx * 0.2, -h * 0.55], [dx, -h * 0.9]]; wc.ink(ctx, tk, h * 0.07, '#5a4438', 0.95, r);
    for (var i = 0; i < 5; i++) { var f = 0.38 + i * 0.14, cx = dx * f + (i % 2 ? 1 : -1) * h * 0.16 * (1 - f * 0.6), w = h * (0.3 - f * 0.12); wc.wash(ctx, [[cx - w, -h * f], [cx - w * 0.5, -h * f - h * 0.08], [cx + w * 0.4, -h * f - h * 0.085], [cx + w, -h * f], [cx, -h * f + h * 0.02]], { c: c, c2: wc.shade(c, -0.3), a: 0.92, n: 9, v: 0.26, r: r, edge: 0.25, base: 0.35 }); }
  };
  T.conifer = function (ctx, r, h, c) { c = c || '#2c4a44'; wc.ink(ctx, [[0, 0], [0, -h * 0.9]], h * 0.05, '#3c3230', 0.9, r); for (var i = 0; i < 6; i++) { var f = i / 6, w = h * 0.24 * (1 - f * 0.85), y = -h * (0.14 + f * 0.8); wc.wash(ctx, [[-w, y + h * 0.1], [-w * 0.35, y - h * 0.02], [0, y - h * 0.13], [w * 0.35, y - h * 0.02], [w, y + h * 0.1], [w * 0.3, y + h * 0.065], [0, y + h * 0.1], [-w * 0.3, y + h * 0.065]], { c: c, c2: wc.shade(c, -0.35), a: 0.88, n: 8, v: 0.2, r: r, base: 0.4 }); } };
  T.bare = function (ctx, r, h, c, depth) { // 枯れ木
    c = c || '#3a3238'; (function br(x, y, a, L, w, d) { var x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L; wc.ink(ctx, [[x, y], [(x + x2) / 2 + gauss(r) * L * 0.07, (y + y2) / 2 + gauss(r) * L * 0.07], [x2, y2]], w, c, 0.92, r); if (d > 0) { var n = 2 + (r() > 0.6 ? 1 : 0); for (var i = 0; i < n; i++) br(x2, y2, a + (r() - 0.5) * 1.5, L * (0.55 + r() * 0.2), w * 0.62, d - 1); } })(0, 0, -Math.PI / 2 + (r() - 0.5) * 0.2, h * 0.36, h * 0.07, depth || 4);
  };
  T.acacia = function (ctx, r, h, c) { c = c || '#7a7a45'; wc.ink(ctx, [[0, 0], [h * 0.04, -h * 0.4], [-h * 0.02, -h * 0.72]], h * 0.06, '#5b4a3c', 0.92, r); wc.ink(ctx, [[h * 0.04, -h * 0.4], [h * 0.28, -h * 0.75]], h * 0.04, '#5b4a3c', 0.9, r); wc.ink(ctx, [[0, -h * 0.45], [-h * 0.3, -h * 0.75]], h * 0.04, '#5b4a3c', 0.9, r); for (var i = 0; i < 4; i++) { var cx = (r() - 0.5) * h * 0.7, w = h * (0.35 + r() * 0.2); wc.wash(ctx, [[cx - w, -h * 0.76], [cx - w * 0.5, -h * 0.87], [cx + w * 0.4, -h * 0.9], [cx + w, -h * 0.77], [cx, -h * 0.73]], { c: c, c2: wc.shade(c, -0.3), a: 0.8, n: 9, v: 0.22, r: r, edge: 0.18 }); } };
  T.house = function (ctx, r, w, h, wall, roof) { wc.wash(ctx, [[-w / 2, 0], [-w / 2, -h], [w / 2, -h], [w / 2, 0]], { c: wall, a: 0.9, n: 8, v: 0.04, r: r, edge: 0.35, base: 0.7 }); wc.wash(ctx, [[0, 0], [0, -h], [w / 2, -h], [w / 2, 0]], { c: wc.shade(wall, -0.35), a: 0.35, n: 5, v: 0.05, r: r }); wc.wash(ctx, [[-w * 0.6, -h], [-w * 0.32, -h * 1.42], [w * 0.32, -h * 1.42], [w * 0.6, -h]], { c: roof, c2: wc.shade(roof, -0.25), a: 0.92, n: 8, v: 0.05, r: r, edge: 0.4, base: 0.6 }); ctx.fillStyle = 'rgba(50,44,60,0.6)'; for (var i = 0; i < 2; i++) ctx.fillRect(-w * 0.28 + i * w * 0.34, -h * 0.66, w * 0.14, h * 0.26); };
  T.tower = function (ctx, r, w, h, c, tilt) { ctx.save(); ctx.rotate(tilt || 0); wc.wash(ctx, [[-w / 2, 0], [-w * 0.46, -h], [w * 0.46, -h], [w / 2, 0]], { c: c, a: 0.92, n: 9, v: 0.03, r: r, edge: 0.35, base: 0.75 }); wc.wash(ctx, [[w * 0.05, 0], [w * 0.05, -h], [w * 0.46, -h], [w / 2, 0]], { c: wc.shade(c, -0.4), a: 0.35, n: 6, v: 0.05, r: r }); ctx.strokeStyle = wc.rgba(wc.shade(c, -0.5), 0.5); ctx.lineWidth = 1; var n = 7, i, j; for (i = 1; i < n; i++) { var y = -h * i / n; ctx.beginPath(); ctx.moveTo(-w * 0.48, y); ctx.lineTo(w * 0.48, y); ctx.stroke(); for (j = 0; j < 4; j++) { ctx.fillStyle = wc.rgba(wc.shade(c, -0.6), 0.35); ctx.beginPath(); ctx.ellipse(-w * 0.34 + j * w * 0.22, y + h / n * 0.55, w * 0.055, h / n * 0.28, 0, 0, 7); ctx.fill(); } } ctx.restore(); };
  T.column = function (ctx, r, w, h, c, broken) { var top = broken ? h * (0.4 + r() * 0.35) : h, i; wc.wash(ctx, broken ? [[-w / 2, 0], [-w * 0.44, -top * 0.92], [-w * 0.1, -top], [w * 0.2, -top * 0.9], [w * 0.44, -top * 0.96], [w / 2, 0]] : [[-w / 2, 0], [-w * 0.43, -top], [w * 0.43, -top], [w / 2, 0]], { c: c, a: 0.92, n: 8, v: 0.04, r: r, edge: 0.4, base: 0.75 }); ctx.strokeStyle = wc.rgba(wc.shade(c, -0.5), 0.4); ctx.lineWidth = 0.9; for (i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-w * 0.34 + i * w * 0.22, 0); ctx.lineTo(-w * 0.3 + i * w * 0.2, -top * 0.9); ctx.stroke(); } if (!broken) { wc.wash(ctx, [[-w * 0.7, -h], [-w * 0.62, -h - w * 0.35], [w * 0.62, -h - w * 0.35], [w * 0.7, -h]], { c: c, a: 0.95, n: 6, v: 0.04, r: r, edge: 0.4, base: 0.8 }); } };
  // --- 足もとの草花 ---
  T.grass = function (ctx, r, h, c, n) { n = n || 5; for (var i = 0; i < n; i++) { var a = (r() - 0.5) * 0.9, L = h * (0.55 + r() * 0.5), x = (r() - 0.5) * h * 0.5; wc.brush(ctx, [[x, 0], [x + Math.sin(a) * L * 0.4, -L * 0.55], [x + Math.sin(a) * L * 1.0, -L]], { w0: h * 0.11, w1: h * 0.02, c: wc.shade(c, (r() - 0.5) * 0.5), a: 0.92, r: r, rough: 0.1 }); } };
  T.flower = function (ctx, r, h, stem, pet, mid) { var a = (r() - 0.5) * 0.4, x2 = Math.sin(a) * h, i; wc.brush(ctx, [[0, 0], [x2 * 0.3, -h * 0.5], [x2, -h]], { w0: h * 0.07, w1: h * 0.04, c: stem, a: 0.9, r: r }); wc.brush(ctx, [[x2 * 0.2, -h * 0.35], [x2 * 0.2 + h * 0.2, -h * 0.52]], { w0: h * 0.12, w1: h * 0.02, c: stem, a: 0.85, r: r }); for (i = 0; i < 6; i++) { var b = i / 6 * 6.28 + r(); ctx.fillStyle = wc.rgba(wc.shade(pet, (r() - 0.4) * 0.3), 0.88); ctx.beginPath(); ctx.ellipse(x2 + Math.cos(b) * h * 0.13, -h + Math.sin(b) * h * 0.1, h * 0.13, h * 0.085, b, 0, 7); ctx.fill(); } ctx.fillStyle = wc.rgba(mid || '#e8b23a', 0.95); ctx.beginPath(); ctx.arc(x2, -h, h * 0.075, 0, 7); ctx.fill(); };
  T.wheat = function (ctx, r, h, c) { for (var j = 0; j < 3; j++) { var a = (r() - 0.3) * 0.5, x = (j - 1) * h * 0.14, x2 = x + Math.sin(a) * h, i; wc.brush(ctx, [[x, 0], [x + (x2 - x) * 0.3, -h * 0.5], [x2, -h]], { w0: h * 0.045, w1: h * 0.03, c: wc.shade(c, -0.2), a: 0.9, r: r }); for (i = 0; i < 6; i++) { ctx.fillStyle = wc.rgba(wc.shade(c, (r() - 0.3) * 0.4), 0.95); ctx.beginPath(); ctx.ellipse(x2 - Math.sin(a) * i * h * 0.05 + (i % 2 ? 1 : -1) * h * 0.035, -h + i * h * 0.055, h * 0.03, h * 0.055, (i % 2 ? 0.5 : -0.5), 0, 7); ctx.fill(); } } };
  T.reed = function (ctx, r, h, c) { for (var j = 0; j < 4; j++) { var a = (r() - 0.5) * 0.5, x = (j - 1.5) * h * 0.1, L = h * (0.7 + r() * 0.35), x2 = x + Math.sin(a) * L; wc.brush(ctx, [[x, 0], [x + (x2 - x) * 0.4, -L * 0.6], [x2, -L]], { w0: h * 0.05, w1: h * 0.015, c: c, a: 0.9, r: r }); if (r() > 0.5) wc.brush(ctx, [[x2, -L], [x2 + 3, -L - h * 0.16]], { w0: h * 0.07, w1: h * 0.02, c: wc.shade(c, 0.45), a: 0.75, r: r, rough: 0.4 }); } };
  T.stone = function (ctx, r, h, c) { var w = h * (1.2 + r() * 0.8); wc.wash(ctx, [[-w * 0.5, 2], [-w * 0.42, -h * 0.55], [-w * 0.1, -h], [w * 0.3, -h * 0.8], [w * 0.5, -h * 0.2], [w * 0.45, 2]], { c: c, c2: wc.shade(c, -0.25), a: 0.94, n: 8, v: 0.14, r: r, edge: 0.4, base: 0.7 }); wc.wash(ctx, [[0, 1], [w * 0.1, -h * 0.6], [w * 0.4, -h * 0.5], [w * 0.45, 1]], { c: wc.shade(c, -0.5), a: 0.35, n: 4, v: 0.2, r: r }); };
  T.mushroom = function (ctx, r, h, cap) { wc.wash(ctx, [[-h * 0.1, 0], [-h * 0.08, -h * 0.6], [h * 0.08, -h * 0.6], [h * 0.12, 0]], { c: '#e9dcc4', a: 0.95, n: 6, v: 0.08, r: r, edge: 0.4, base: 0.8 }); wc.wash(ctx, [[-h * 0.4, -h * 0.52], [-h * 0.3, -h * 0.85], [0, -h], [h * 0.3, -h * 0.85], [h * 0.4, -h * 0.52], [0, -h * 0.6]], { c: cap, a: 0.95, n: 8, v: 0.08, r: r, edge: 0.4, base: 0.8 }); wc.dots(ctx, 0, -h * 0.78, h * 0.26, h * 0.12, 5, h * 0.03, h * 0.055, '#fff6e4', 0.9, r); };
  T.lamp = function (ctx, r, h) { wc.ink(ctx, [[0, 0], [0, -h * 0.8]], h * 0.055, '#2e2c36', 0.95, r); wc.ink(ctx, [[-h * 0.09, 0], [h * 0.09, 0]], h * 0.05, '#2e2c36', 0.95, r); wc.wash(ctx, [[-h * 0.07, -h * 0.8], [-h * 0.1, -h * 0.94], [h * 0.1, -h * 0.94], [h * 0.07, -h * 0.8]], { c: '#f2c869', a: 0.95, n: 6, v: 0.05, r: r, edge: 0.7, ec: '#2e2c36', base: 0.8 }); wc.ink(ctx, [[-h * 0.12, -h * 0.94], [0, -h], [h * 0.12, -h * 0.94]], h * 0.04, '#2e2c36', 0.95, r); };
  T.bush = function (ctx, r, h, c) { for (var i = 0; i < 4; i++) wc.blob(ctx, (r() - 0.5) * h * 0.9, -h * (0.3 + r() * 0.3), h * (0.36 + r() * 0.2), h * (0.3 + r() * 0.15), { c: wc.shade(c, (r() - 0.55) * 0.35), a: 0.85, n: 7, r: r, edge: 0.16, base: 0.3 }); wc.dots(ctx, 0, -h * 0.45, h * 0.6, h * 0.4, 22, h * 0.03, h * 0.07, [wc.shade(c, 0.3), wc.shade(c, -0.3)], 0.5, r); };
})(typeof window !== 'undefined' ? window : globalThis);
