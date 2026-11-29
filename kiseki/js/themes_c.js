// 景色（6 大波・7 跳ぶ点・8 月の足跡・9 一本の綱・10 声の線・11 道程）
(function (root) {
  'use strict';
  var K = root.K, C = K.C, wc = K.wc, T = wc.T, TH = K.THEMES;

  // 波頭（泡の爪）
  function curl(c, q, R, col, foam) {
    wc.wash(c, [[-R * 1.5, R * 0.9], [-R * 0.9, -R * 0.1], [-R * 0.2, -R * 0.85], [R * 0.6, -R * 0.9], [R * 1.05, -R * 0.35], [R * 0.75, -R * 0.1], [R * 0.4, -R * 0.4], [R * 0.02, -R * 0.2], [-R * 0.1, R * 0.4], [R * 0.2, R * 0.9]], { c: col, c2: wc.shade(col, -0.2), a: 0.94, n: 9, v: 0.12, r: q, edge: 0.4, base: 0.8, ec: '#12305c' });
    var i; for (i = 0; i < 3; i++) { c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = R * 0.05; c.beginPath(); c.arc(-R * 0.1, R * 0.5, R * (0.75 + i * 0.22), 3.5, 5.1 - i * 0.1); c.stroke(); }
    for (i = 0; i < 16; i++) { var a = -2.2 + i * 0.16, x = R * 0.25 + Math.cos(a) * R * 0.85, y = -R * 0.25 + Math.sin(a) * R * 0.62; wc.brush(c, [[x, y], [x + R * 0.12, y + R * 0.1], [x + R * 0.08, y + R * 0.26]], { w0: R * 0.13, w1: R * 0.03, c: foam || '#fbf6e8', a: 0.96, r: q, rough: 0.2 }); }
    wc.dots(c, R * 0.9, -R * 0.5, R * 0.7, R * 0.5, 22, R * 0.015, R * 0.05, foam || '#fbf6e8', 0.95, q);
  }
  TH.wave = {
    buried: [{ p: 1, h: [14, 22], w: 2, center: true, n: 3, draw: function (c, r, h) { c.fillStyle = 'rgba(16,44,86,0.75)'; c.beginPath(); c.ellipse(0, 0, h * 0.62, h * 0.24, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(h * 0.5, 0); c.lineTo(h * 0.92, -h * 0.26); c.lineTo(h * 0.84, 0); c.lineTo(h * 0.92, h * 0.26); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.arc(-h * 0.38, -h * 0.04, h * 0.05, 0, 7); c.fill(); } }],
    pal: { paper: '#f4ecd8', top: '#d9cfae', mid: '#efe6cb', bot: '#dfe3d4', cloud: '#f8f1de', sun: '#f6e7bf', g1: '#3a7fb0', g2: '#22588f', g3: '#143a68', fog: '#e7e2cf', grid: '#d98a84', pencil: '#50566a', ink: '#15305c' },
    sun: [0, 0, 0], cloud: 0.8, fog: [0.16, 0.14, 0.06, 0.22], ground: 1, light: '#ffd25a', weather: 'spray', ride: 'boat', prints: false, hazCol: '#173a66', lineCol: '#14356a', dense: 0.5, lineHi: 'rgba(255,255,255,0.75)',
    far: function (x, W, H, r) {
      wc.put(x, W, 520, 330, 3, function (c, q) {
        wc.wash(c, [[-280, 392], [-170, 340], [-86, 268], [-26, 206], [-8, 198], [10, 200], [26, 206], [92, 270], [176, 338], [300, 392]], { c: '#3d5f8c', c2: '#5479a2', a: 0.92, n: 14, v: 0.06, r: q, edge: 0.35, base: 0.6 });
        wc.wash(c, [[-62, 246], [-26, 206], [-8, 198], [10, 200], [26, 206], [66, 247], [44, 242], [30, 256], [14, 240], [0, 260], [-14, 242], [-30, 258], [-44, 240]], { c: '#fbf7ec', a: 0.97, n: 8, v: 0.1, r: q, base: 0.9 });
      });
      wc.wash(x, [[-60, 386], [W + 60, 386], [W + 60, 470], [-60, 470]], { c: '#8fb4c4', c2: '#a9c6cc', a: 0.8, n: 8, v: 0.03, r: r, base: 0.4 });
    },
    mid: function (x, W, H, r) {
      var R = wc.ridge(W, 8, 430, [[3, 22], [5, 10], [11, 4]], 44), i; wc.hill(x, R, H, { c: '#4f86b2', c2: '#6a9dc0', cb: '#3f78a8', a: 0.95, n: 12, edge: 0.3, gt: 400, base: 0.85, r: r, ec: '#1d4a80' });
      for (i = 0; i < 7; i++) { x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 1.6; x.beginPath(); for (var k = 0; k <= W; k += 10) { var y = wc.yAt(R, k) + 8 + i * 12 + Math.sin(k * 0.03 + i) * 3; if (k) x.lineTo(k, y); else x.moveTo(k, y); } x.stroke(); }
      [[170, 46], [640, 56], [1040, 42]].forEach(function (a, i) { wc.put(x, W, a[0], 110, i + 9, function (c, q) { c.translate(0, wc.yAt(R, a[0]) + 4); curl(c, q, a[1], '#3f78ae'); }); });
    },
    near: function (x, W, H, r) {
      var R = wc.ridge(W, 8, 492, [[2, 20], [5, 10]], 15); wc.hill(x, R, H, { c: '#235a94', c2: '#2f6ca6', a: 0.96, n: 10, edge: 0.3, gt: 470, base: 0.9, r: r, ec: '#12305c' });
      [[300, 90], [880, 104]].forEach(function (a, i) { wc.put(x, W, a[0], 190, i + 5, function (c, q) { c.translate(0, wc.yAt(R, a[0]) + 6); curl(c, q, a[1], '#235a94'); }); });
    },
    flora: [{ p: 4, h: [12, 22], w: 2.2, noFlip: true, draw: function (c, r, h) { curl(c, r, h * 0.42, '#3a78b0'); } }, { p: 4, h: [5, 10], w: 3, draw: function (c, r, h) { wc.dots(c, 0, -h * 0.4, h * 1.2, h * 0.5, 9, h * 0.1, h * 0.28, '#fbf6e8', 0.95, r); } }],
    haz: function (x, r, R) { var i; for (i = 0; i < 3; i++) { var p = [], k, a0 = r() * 6.28; for (k = 0; k < 26; k++) { var a = a0 + k * 0.32, d = R * (0.06 + k / 26 * 0.82); p.push([Math.cos(a) * d, Math.sin(a) * d]); } wc.brush(x, p, { w0: R * 0.08, w1: R * 0.22, c: i ? '#2f6ca6' : '#123562', a: 0.92, r: r, rough: 0.2 }); } for (i = 0; i < 16; i++) { var b = r() * 6.28; wc.dots(x, Math.cos(b) * R * 0.9, Math.sin(b) * R * 0.9, R * 0.1, R * 0.1, 3, R * 0.03, R * 0.07, '#fbf6e8', 0.95, r); } },
    hazSpin: 1.2,
    wall: function (ctx, e, side, clock) { // 上と下の波
      var NX = C.NOW_X; ctx.save(); ctx.strokeStyle = 'rgba(80,86,106,0.6)'; ctx.lineWidth = 1.6; ctx.beginPath(); var f0 = true; e.forEach(function (q) { if (q[0] < NX - 8) return; var y = q[1] + Math.sin(q[2] * 0.045) * 3; if (f0) { ctx.moveTo(q[0], y); f0 = false; } else ctx.lineTo(q[0], y); }); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.moveTo(-30, -30); for (var yc = -30; yc <= C.H + 30; yc += 14) ctx.lineTo(NX - 22 + (K.hash(Math.round((yc + 40) / 14), Math.floor(clock * 3), 77) - 0.5) * 10 + (K.hash(Math.round((yc + 40) / 42), 3, 78) - 0.5) * 40, yc); ctx.lineTo(-30, C.H + 30); ctx.closePath(); ctx.clip(); ctx.beginPath(); ctx.moveTo(e[0][0], side < 0 ? -30 : C.H + 30); e.forEach(function (q) { ctx.lineTo(q[0], q[1] + Math.sin(q[2] * 0.045 + clock * 2) * 3); }); ctx.lineTo(e[e.length - 1][0], side < 0 ? -30 : C.H + 30); ctx.closePath(); var g = ctx.createLinearGradient(0, side < 0 ? 0 : C.H, 0, side < 0 ? 220 : 300); g.addColorStop(0, '#143a68'); g.addColorStop(1, '#3a7fb0'); ctx.fillStyle = g; ctx.globalAlpha = 0.95; ctx.fill(); ctx.globalAlpha = 1;
      var i, k; for (k = 1; k < 4; k++) { ctx.strokeStyle = 'rgba(255,255,255,' + (0.42 - k * 0.09) + ')'; ctx.lineWidth = 2; ctx.beginPath(); e.forEach(function (q, i) { var y = q[1] + side * k * 13 + Math.sin(q[2] * 0.045 + clock * 2 + k) * 3; if (i) ctx.lineTo(q[0], y); else ctx.moveTo(q[0], y); }); ctx.stroke(); }
      ctx.strokeStyle = '#12305c'; ctx.lineWidth = 2.6; ctx.beginPath(); e.forEach(function (q, i) { var y = q[1] + Math.sin(q[2] * 0.045 + clock * 2) * 3; if (i) ctx.lineTo(q[0], y); else ctx.moveTo(q[0], y); }); ctx.stroke();
      ctx.fillStyle = '#fbf6e8'; for (i = 0; i < e.length; i += 2) { var X = Math.round(e[i][2] / 16), h = K.hash(X, 3, 7), edge = side < 0 ? e[i][1] > 70 : e[i][1] < 500; if (!edge) continue; var y = e[i][1] + Math.sin(e[i][2] * 0.045 + clock * 2) * 3; var h2 = K.hash(X, 5, 3), bg = h2 > 0.86 ? 2.4 : h2 > 0.6 ? 1.3 : 0.7; if (h2 < 0.14) continue; ctx.globalAlpha = 0.95; ctx.beginPath(); ctx.ellipse(e[i][0], y, (4 + h * 5) * bg, (2.8 + h * 2.6) * bg, 0, 0, 7); ctx.fill(); if (bg > 1) for (var c3 = 0; c3 < (bg > 2 ? 4 : 2); c3++) { var cx0 = e[i][0] - 12 + c3 * 11, L3 = (7 + K.hash(X, c3, 9) * 8) * bg * 0.75; ctx.beginPath(); ctx.moveTo(cx0 - 7, y); ctx.quadraticCurveTo(cx0 - 2 + L3 * 0.2, y - side * L3 * 0.9, cx0 + L3 * 0.75, y - side * L3); ctx.quadraticCurveTo(cx0 + L3 * 0.5, y - side * L3 * 0.5, cx0 + 7, y); ctx.fill(); ctx.beginPath(); ctx.arc(cx0 + L3 * 0.8, y - side * L3 * 1.25, 1.4 + K.hash(X, c3, 4) * 1.6, 0, 7); ctx.fill(); } }
      ctx.restore();
    }
  };

  // ---------- 7 跳ぶ点（コペンハーゲン、ボーア）----------
  function townhouse(c, q, w, h, col, lit) { wc.wash(c, [[-w / 2, 0], [-w / 2, -h], [w / 2, -h], [w / 2, 0]], { c: col, a: 0.95, n: 7, v: 0.03, r: q, edge: 0.4, base: 0.85 }); wc.wash(c, [[-w * 0.54, -h], [-w * 0.2, -h * 1.22], [0, -h * 1.34], [w * 0.2, -h * 1.22], [w * 0.54, -h]], { c: wc.shade(col, -0.3), a: 0.95, n: 6, v: 0.04, r: q, edge: 0.4, base: 0.85 }); var i, j; for (i = 0; i < 3; i++) for (j = 0; j < 2; j++) { c.fillStyle = lit && q() > 0.35 ? '#ffd98a' : 'rgba(24,18,50,0.65)'; c.fillRect(-w * 0.3 + j * w * 0.36, -h * 0.9 + i * h * 0.29, w * 0.2, h * 0.17); } }
  TH.atom = {
    pal: { paper: '#f3eddd', top: '#1d1640', mid: '#3d2c70', bot: '#9a6496', cloud: '#5b4590', sun: '#ffdca0', g1: '#6f549e', g2: '#463274', g3: '#281d4c', fog: '#6a4f94', grid: '#d98a84', pencil: '#56506e', ink: '#191239' },
    fx: 7, cloud: 0.4, sun: [0, 0, 0], fog: [0.3, 0.18, 0.08, 0.34], ground: 0, light: '#ffe08a', dark: 0.7, spectral: true, weather: 'dust', hazCol: '#1a1234', hazGlow: '#8a5cff', lineCol: '#150f33', lineHi: 'rgba(220,190,255,0.5)', hudCol: '#f8f1e2', hudHalo: 'rgba(28,20,60,0.8)', vig: 0.4, glowK: 0.62,
    far: function (x, W, H, r) { var i; for (i = 0; i < 40; i++) { var px = r() * W, py = 40 + r() * 280; x.fillStyle = 'rgba(255,240,220,' + (0.2 + r() * 0.5) + ')'; x.beginPath(); x.arc(px, py, 0.6 + r() * 1.2, 0, 7); x.fill(); } [['#e0533a', 130], ['#5fb0d8', 300], ['#6a7be0', 420], ['#8a5ae0', 500]].forEach(function (b, i) { var bx = 180 + b[1]; var g = x.createLinearGradient(bx - 9, 0, bx + 9, 0); g.addColorStop(0, wc.rgba(b[0], 0)); g.addColorStop(0.5, wc.rgba(b[0], 0.4)); g.addColorStop(1, wc.rgba(b[0], 0)); x.save(); x.beginPath(); x.rect(bx - 12, 30, 24, 320); x.clip(); x.fillStyle = g; x.fillRect(bx - 9, 30, 18, 320); x.globalCompositeOperation = 'destination-out'; var gv = x.createLinearGradient(0, 30, 0, 350); gv.addColorStop(0, 'rgba(0,0,0,1)'); gv.addColorStop(0.3, 'rgba(0,0,0,0)'); gv.addColorStop(0.7, 'rgba(0,0,0,0)'); gv.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = gv; x.fillRect(bx - 12, 30, 24, 320); x.restore(); }); },
    mid: function (x, W, H, r) {
      var R = wc.ridge(W, 10, 432, [[1, 6], [3, 3]], 12), i, cols = ['#7a4a6e', '#5a4a86', '#8a5a6a', '#4a5490', '#6e4a80']; wc.hill(x, R, H, { c: '#332560', c2: '#402f70', a: 0.95, n: 8, gt: 410, base: 0.85, r: r });
      for (i = 0; i < 26; i++) (function (px, i) { wc.put(x, W, px, 40, i + 20, function (c, q) { c.translate(0, wc.yAt(R, px) + 8); townhouse(c, q, 38 + q() * 12, 64 + q() * 44, cols[i % 5], true); }); })(i * 49 + r() * 8, i);
      // 町工場のれんがの煙突と、けむり
      [[220, 170], [760, 196], [1080, 150]].forEach(function (a, i) { wc.put(x, W, a[0], 50, i + 3, function (c, q) { c.translate(0, wc.yAt(R, a[0]) + 8); var h = a[1], k; wc.wash(c, [[-22, 0], [-22, -h * 0.34], [22, -h * 0.34], [22, 0]], { c: '#5d4378', a: 0.95, n: 6, v: 0.03, r: q, edge: 0.4, base: 0.85 }); wc.wash(c, [[-24, -h * 0.34], [-20, -h * 0.4], [20, -h * 0.4], [24, -h * 0.34]], { c: '#4f8f86', a: 0.95, n: 6, v: 0.04, r: q, edge: 0.4, base: 0.85 }); wc.wash(c, [[-9, -h * 0.38], [-6, -h * 0.94], [6, -h * 0.94], [9, -h * 0.38]], { c: '#7a4a5e', a: 0.95, n: 6, v: 0.03, r: q, edge: 0.4, base: 0.85 }); wc.wash(c, [[-8, -h * 0.94], [-8, -h * 0.99], [8, -h * 0.99], [8, -h * 0.94]], { c: '#4a3458', a: 0.95, n: 5, v: 0.03, r: q, edge: 0.4, base: 0.85 }); c.fillStyle = 'rgba(30,20,50,0.35)'; [0.6, 0.8].forEach(function (f) { c.fillRect(-7.5, -h * f, 15, 2.4); }); for (k = 0; k < 4; k++) wc.blob(c, 6 + k * 11, -h - 6 - k * 9, 7 + k * 4, 5 + k * 2.5, { c: '#b7a6d4', a: 0.22 - k * 0.03, n: 5, r: q, v: 0.3 }); }); });
    },
    near: function (x, W, H, r) { var R = wc.ridge(W, 10, 494, [[1, 6], [4, 3]], 8), i; wc.hill(x, R, H, { c: '#221848', c2: '#2c2056', a: 0.96, n: 8, gt: 470, base: 0.9, r: r, edge: 0.2 }); for (i = 0; i < 7; i++) (function (px, i) { wc.put(x, W, px, 40, i + 60, function (c, q) { c.translate(0, wc.yAt(R, px) + 6); T.lamp(c, q, 96); }); })(80 + i * 180, i); },
    flora: [{ p: 4, h: [10, 18], draw: function (c, r, h) { T.grass(c, r, h, '#7d66ad', 6); } }, { p: 2, h: [16, 24], w: 1, lit: '#c9a0ff', draw: function (c, r, h) { T.flower(c, r, h, '#5d4a92', '#e0c8ff', '#fff0b4'); } }, { p: 1, h: [34, 46], w: 0.7, lit: '#ffd08a', draw: function (c, r, h) { T.lamp(c, r, h); } }],
    props: [{ p: 2, h: [100, 140], w: 0.8, draw: function (c, r, h) { townhouse(c, r, h * 0.46, h * 0.72, ['#7a4a6e', '#5a4a86', '#8a5a6a'][Math.floor(r() * 3)], true); } }, { p: 1, h: [80, 100], w: 0.5, lit: '#ffd08a', draw: function (c, r, h) { T.lamp(c, r, h); } }]
  };

  // ---------- 8 月の足跡（静かの海）----------
  function crater(c, q, w, h, col) { wc.wash(c, wc.blobPts(0, 0, w, h, 12, q, 0.12), { c: wc.shade(col, -0.4), a: 0.9, n: 7, v: 0.1, r: q, base: 0.6 }); wc.wash(c, wc.blobPts(w * 0.1, h * 0.22, w * 0.8, h * 0.62, 10, q, 0.12), { c: wc.shade(col, 0.1), a: 0.7, n: 6, v: 0.1, r: q }); c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, 0, w, h, 0, 0.2, 2.6); c.stroke(); }
  TH.moon = {
    buried: [],
    pal: { paper: '#f3eddd', top: '#05060e', mid: '#0b0e1b', bot: '#1c2034', cloud: '#10131f', sun: '#ffffff', g1: '#cfccc6', g2: '#8d8c90', g3: '#54545e', fog: '#2a2d42', grid: '#d98a84', pencil: '#50505e', ink: '#0c0e1a' },
    fx: 4, star: 190, cloud: 0, sun: [0, 0, 0], fog: [0.2, 0.1, 0.04, 0.12], ground: 2, light: '#ffe08a', dark: 0.6, weather: 'dust', hazCol: '#2c2830', hazSpin: 0.5, hazGlow: '#ff9a4a', lineCol: '#1a1c28', lineHi: 'rgba(255,255,255,0.7)', printCol: 'rgba(30,30,40,1)', hudCol: '#f8f3e6', hudHalo: 'rgba(8,10,20,0.85)', vig: 0.35, glowK: 0.55, dense: 0.6,
    anim: function (sim) { return { star: -190 * K.smooth((sim.stageT() - 6) / 24) }; },
    far: function (x, W, H, r) { wc.hill(x, wc.ridge(W, 8, 400, [[2, 22], [3, 16], [7, 6]], 22), H, { c: '#6f6f78', c2: '#85848a', a: 0.96, n: 12, edge: 0.25, gt: 350, base: 0.9, r: r }); },
    mid: function (x, W, H, r) {
      var R = wc.ridge(W, 8, 440, [[1, 14], [3, 8], [9, 3]], 33), i; wc.hill(x, R, H, { c: '#9a9998', c2: '#b0aeaa', a: 0.97, n: 12, edge: 0.25, gt: 420, base: 0.92, r: r });
      [[120, 34], [420, 22], [520, 44], [880, 30], [1180, 40]].forEach(function (a, i) { wc.put(x, W, a[0], 60, i + 4, function (c, q) { c.translate(0, wc.yAt(R, a[0]) + 26); crater(c, q, a[1], a[1] * 0.26, '#9a9998'); }); });
      wc.put(x, W, 700, 80, 9, function (c, q) { c.translate(0, wc.yAt(R, 700) + 10); c.strokeStyle = '#c9a24a'; c.lineWidth = 3; c.lineCap = 'round'; [[-12, -30, -40, 2], [12, -30, 40, 2], [-4, -28, -14, 4], [4, -28, 16, 4]].forEach(function (l) { c.beginPath(); c.moveTo(l[0], l[1]); c.lineTo(l[2], l[3]); c.stroke(); }); wc.wash(c, [[-28, -22], [-30, -44], [30, -44], [28, -22]], { c: '#d9ac4c', a: 0.96, n: 7, v: 0.04, r: q, edge: 0.5, base: 0.85 }); wc.wash(c, [[-20, -44], [-24, -60], [-12, -78], [12, -78], [24, -60], [20, -44]], { c: '#c8c8cc', a: 0.96, n: 7, v: 0.04, r: q, edge: 0.5, base: 0.85 }); c.fillStyle = '#2a2c3a'; c.beginPath(); c.moveTo(-10, -56); c.lineTo(-2, -66); c.lineTo(0, -56); c.fill(); c.strokeStyle = '#c8c8cc'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(8, -78); c.lineTo(14, -94); c.stroke(); c.beginPath(); c.arc(17, -97, 6, 0.6, 3.6); c.stroke(); });
    },
    near: function (x, W, H, r) { var R = wc.ridge(W, 8, 498, [[2, 8], [5, 5]], 14), i; wc.hill(x, R, H, { c: '#75757c', c2: '#8d8c90', a: 0.97, n: 10, gt: 480, base: 0.94, r: r, edge: 0.3 }); for (i = 0; i < 12; i++) (function (px, i) { wc.put(x, W, px, 60, i + 30, function (c, q) { c.translate(0, wc.yAt(R, px) + 6); T.stone(c, q, 14 + q() * 34, '#8a8a90'); }); })(r() * W, i); },
    flora: [{ p: 5, h: [5, 12], w: 2.4, draw: function (c, r, h) { T.stone(c, r, h, '#b5b3b0'); } }, { p: 1, h: [12, 20], w: 2.2, draw: function (c, r, h) { T.stone(c, r, h, '#93928f'); } }],
    props: [{ p: 1, h: [30, 52], w: 2.4, draw: function (c, r, h) { T.stone(c, r, h, '#9c9b9a'); } }],
    haz: function (x, r, R) { wc.blob(x, 0, 0, R * 0.78, R * 0.7, { c: '#4a4048', c2: '#6a5a58', a: 0.95, n: 10, r: r, v: 0.22, base: 0.8, edge: 0.5, ec: '#1c161c', j: 0.4 }); var i; for (i = 0; i < 5; i++) { var a = r() * 6.28, d = R * 0.45 * r(); crater(Object.assign(x), r, 0.01, 0.01, '#4a4048'); x.fillStyle = 'rgba(24,18,24,0.55)'; x.beginPath(); x.ellipse(Math.cos(a) * d, Math.sin(a) * d, R * (0.08 + r() * 0.1), R * (0.06 + r() * 0.08), r() * 3, 0, 7); x.fill(); } wc.blob(x, -R * 0.2, -R * 0.24, R * 0.3, R * 0.2, { c: '#b0a09a', a: 0.4, n: 5, r: r }); }
  };

  // ---------- 9 一本の綱（ナイアガラ）----------
  TH.rope = {
    pal: { paper: '#f6efdd', top: '#9cc4d4', mid: '#dfece6', bot: '#f3ecd6', cloud: '#ffffff', sun: '#fff3d2', g1: '#b58a5a', g2: '#b58a5a', g3: '#b58a5a', fog: '#e6f0ec', grid: '#d98a84', pencil: '#56606e', ink: '#263a56' },
    sun: [200, 120, 26], cloud: 0.8, fog: [0.22, 0.14, 0.05, 0.62], ground: 3, light: '#ffd25a', weather: 'spray', prints: false, lineCol: '#8a6238', lineHi: 'rgba(255,236,200,0.9)', lineW: 7.5, dense: 0.34, hazCol: '#3a5a6e',
    far: function (x, W, H, r) {
      var i; wc.wash(x, [[-60, 190], [W + 60, 182], [W + 60, 250], [-60, 250]], { c: '#6f9a86', c2: '#86a890', a: 0.9, n: 10, v: 0.08, r: r, base: 0.6, edge: 0.2 });
      for (i = 0; i < 60; i++) (function (px) { wc.put(x, W, px, 20, i + 30, function (c, q) { c.translate(0, 196 + q() * 8); T.conifer(c, q, 16 + q() * 18, '#5a8a78'); }); })(i * 22 + r() * 8);
      wc.wash(x, [[-60, 238], [W + 60, 232], [W + 60, 470], [-60, 470]], { c: '#8fbcc6', c2: '#b9d8da', a: 0.92, n: 10, v: 0.05, r: r, base: 0.7 });
      for (i = 0; i < 260; i++) { var px = r() * W, y0 = 236 + r() * 60, L = 60 + r() * 150; x.strokeStyle = r() > 0.4 ? 'rgba(255,255,255,0.5)' : 'rgba(80,140,160,0.28)'; x.lineWidth = 1 + r() * 3.4; x.lineCap = 'round'; x.beginPath(); x.moveTo(px, y0); x.quadraticCurveTo(px + 3, y0 + L * 0.5, px + (r() - 0.5) * 8, y0 + L); x.stroke(); }
    },
    mid: function (x, W, H, r) {
      [[60, 1], [700, -1], [1120, 1]].forEach(function (a, i) { wc.put(x, W, a[0], 230, i + 4, function (c, q) { wc.wash(c, [[-130, H + 20], [-118, 330], [-80, 280], [10, 268], [78, 292], [112, 350], [140, H + 20]], { c: '#7a7468', c2: '#958b7a', a: 0.95, n: 12, v: 0.12, r: q, edge: 0.3, base: 0.85 }); for (var k = 0; k < 14; k++) wc.ink(c, [[-100 + q() * 200, 310 + q() * 30], [-100 + q() * 200, 420 + q() * 80]], 2.4, '#544e48', 0.3, q); for (k = 0; k < 9; k++) { c.save(); c.translate(-80 + k * 20, 290 + Math.abs(k - 4) * 4); T.conifer(c, q, 34 + q() * 34, '#4a7058'); c.restore(); } }); });
      for (var i = 0; i < 16; i++) (function (px, py, i) { wc.put(x, W, px, 190, i + 70, function (c, q) { wc.blob(c, 0, py, 80 + q() * 60, 34 + q() * 20, { c: '#ffffff', a: 0.5, n: 6, r: q, v: 0.4 }); }); })(r() * W, 440 + r() * 60, i);
    },
    near: function (x, W, H, r) { for (var i = 0; i < 18; i++) (function (px, py, i) { wc.put(x, W, px, 240, i + 170, function (c, q) { wc.blob(c, 0, py, 110 + q() * 60, 40 + q() * 26, { c: '#f6fbf8', a: 0.75, n: 7, r: q, v: 0.4 }); }); })(r() * W, 520 + r() * 30, i); },
    flora: [{ p: 1, h: [26, 34], w: 1, noFlip: true, hang: true, draw: function (c, r, h) { var col = ['#d8402c', '#f4ecd8', '#2f5f9a', '#e0a51e'][Math.floor(r() * 4)]; c.translate(0, h * 0.06); wc.wash(c, [[-h * 0.3, 0], [h * 0.3, 0], [0, h * 0.86]], { c: col, a: 0.95, n: 6, v: 0.05, r: r, edge: 0.5, base: 0.8 }); } }],
    props: [],
    haz: function (x, r, R) { var i; for (i = 0; i < 4; i++) { var p = [], k, a0 = r() * 6.28; for (k = 0; k < 22; k++) { var a = a0 + k * 0.36, d = R * (0.12 + k / 22 * 0.78); p.push([Math.cos(a) * d, Math.sin(a) * d * 0.8]); } wc.brush(x, p, { w0: R * 0.04, w1: R * 0.17, c: i % 2 ? '#eef7f6' : '#4a7286', a: 0.85, r: r, rough: 0.2 }); } },
    hazSpin: 1.6
  };

  // ---------- 10 声の線（フォノトグラフ）: 煤の紙を引っかいた白い絵 ----------
  function scr(x, pts, w, a) { x.strokeStyle = 'rgba(250,240,220,' + a + ')'; x.lineWidth = w; x.lineJoin = 'round'; x.lineCap = 'round'; x.beginPath(); pts.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.stroke(); }
  // 1860年のパリの大きな建物。煤の紙を引っかいた白い線で描く（色つきは scenery_b.js の sootFar）
  function sootBlock(c) {
    var k, j; c.fillStyle = 'rgba(62,54,54,0.97)'; c.fillRect(-76, 272, 152, 168); c.beginPath(); c.moveTo(-80, 272); c.lineTo(-64, 236); c.lineTo(64, 236); c.lineTo(80, 272); c.closePath(); c.fill();
    [-42, 42].forEach(function (a) { c.fillRect(a - 7, 202, 14, 36); c.fillRect(a - 9, 198, 18, 5); });
    scr(c, [[-76, 440], [-76, 272], [-80, 272], [-64, 236], [64, 236], [80, 272], [76, 272], [76, 440]], 1.4, 0.6);
    [-42, 42].forEach(function (a) { scr(c, [[a - 7, 237], [a - 7, 203], [a + 7, 203], [a + 7, 237]], 1.2, 0.5); scr(c, [[a - 9, 198], [a + 9, 198]], 1.6, 0.45); scr(c, [[a - 3, 197], [a - 3, 190]], 2.2, 0.35); scr(c, [[a + 3, 197], [a + 3, 192]], 2.2, 0.35); });
    c.strokeStyle = 'rgba(250,240,220,0.5)'; c.lineWidth = 1.1;
    [-58, -20, 20, 58].forEach(function (a) { c.strokeRect(a - 6, 248, 12, 15); c.beginPath(); c.arc(a, 248, 7, Math.PI, 0); c.stroke(); });
    for (k = 0; k < 4; k++) for (j = 0; j < 6; j++) c.strokeRect(-67 + j * 23.6, 282 + k * 28, 11, 17);
    scr(c, [[-74, 301], [74, 301]], 1.2, 0.45); scr(c, [[-74, 357], [74, 357]], 1.2, 0.45);
    [-50, 0, 50].forEach(function (a) { c.strokeRect(a - 18, 404, 36, 36); scr(c, [[a - 21, 401], [a + 21, 401]], 2.2, 0.5); });
  }
  TH.soot = {
    pal: { paper: '#f3eddd', top: '#1b191b', mid: '#262122', bot: '#383030', cloud: '#2c2727', sun: '#fff0d0', g1: '#2a2424', g2: '#221e1e', g3: '#1a1717', fog: '#38302f', grid: '#d98a84', pencil: '#4a4648', ink: '#1b191b' },
    fx: 5, cloud: 0.2, sun: [430, 130, 34], sunK: 0.5, fog: [0.1, 0.05, 0, 0.1], ground: 3, light: '#ffe6b0', dark: 0.5, weather: 'soot', prints: false, lineCol: '#f9f0dc', lineHi: 'rgba(120,100,90,0.5)', lineW: 5, hudCol: '#f8f1e2', hudHalo: 'rgba(28,24,26,0.85)',
    mood: function (sim) { return [[1.9, 1.5, 1.05], sim.stage.song ? 0.6 * K.smooth((sim.stageT() - 31) / 5) : 0]; }, vig: 0.35, glowK: 0.5, dense: 0,
    far: function (x, W, H, r) { var i, k; for (i = 0; i < 30; i++) { var px = i * 43 + r() * 12, w = 34 + r() * 20, h = 60 + r() * 60, y = 430; x.fillStyle = 'rgba(58,50,50,0.95)'; x.fillRect(px, y - h, w, h); scr(x, [[px, y], [px, y - h], [px + 5, y - h - 18], [px + w - 5, y - h - 18], [px + w, y - h], [px + w, y]], 1, 0.4); for (k = 0; k < 4; k++) { x.strokeStyle = 'rgba(250,240,220,0.35)'; x.strokeRect(px + 6 + (k % 2) * (w * 0.45), y - h + 12 + Math.floor(k / 2) * 24, w * 0.22, 13); } scr(x, [[px + w * 0.7, y - h - 18], [px + w * 0.7, y - h - 30]], 3, 0.3); }
      // 大きな建物（石の壁、マンサードの屋根、屋根窓、煙突、下は店）
      wc.put(x, W, 640, 120, 3, function (c) { sootBlock(c); }); },
    mid: function (x, W, H, r) { var i; for (i = 0; i < 6; i++) (function (px, i) { wc.put(x, W, px, 60, i, function (c) { scr(c, [[0, 520], [0, 384]], 3, 0.6); scr(c, [[-9, 384], [-12, 360], [0, 348], [12, 360], [9, 384], [-9, 384]], 1.6, 0.75); c.fillStyle = 'rgba(255,220,150,0.75)'; c.beginPath(); c.ellipse(0, 370, 6, 9, 0, 0, 7); c.fill(); }); })(110 + i * 210, i); for (i = 0; i < 60; i++) { var px = r() * W, py = 440 + r() * 90; scr(x, [[px, py], [px + 10 + r() * 30, py]], 1, 0.2); } },
    near: function (x, W, H, r) { // フォノトグラフ（樽形のラッパ）
      [[260], [900]].forEach(function (a, i) { wc.put(x, W, a[0], 130, i, function (c) { c.save(); c.translate(0, 450); c.fillStyle = 'rgba(48,42,42,0.98)'; c.beginPath(); c.moveTo(-70, -36); c.quadraticCurveTo(-10, -60, 46, -30); c.lineTo(46, 12); c.quadraticCurveTo(-10, 40, -70, 18); c.closePath(); c.fill(); scr(c, [[-70, -36], [-40, -47], [0, -50], [46, -30], [46, 12], [0, 34], [-40, 28], [-70, 18], [-70, -36]], 1.8, 0.75); c.strokeStyle = 'rgba(250,240,220,0.7)'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(-70, -9, 9, 27, 0, 0, 7); c.stroke(); c.beginPath(); c.arc(84, -6, 30, 0, 7); c.stroke(); c.beginPath(); c.arc(84, -6, 22, 0, 7); c.stroke(); scr(c, [[46, -10], [58, -6]], 2, 0.8); scr(c, [[-40, 30], [-46, 90]], 2.4, 0.6); scr(c, [[30, 24], [36, 90]], 2.4, 0.6); scr(c, [[84, 24], [84, 90]], 2.4, 0.6); c.restore(); }); });
    },
    flora: [], props: []
  };

  // ---------- 11 道程（春）----------
  T.sakura = function (c, r, h) { wc.ink(c, [[0, 0], [h * 0.04, -h * 0.28], [-h * 0.02, -h * 0.55]], h * 0.1, '#5d463e', 0.95, r); wc.ink(c, [[h * 0.02, -h * 0.3], [h * 0.24, -h * 0.58]], h * 0.06, '#5d463e', 0.92, r); wc.ink(c, [[0, -h * 0.36], [-h * 0.26, -h * 0.62]], h * 0.055, '#5d463e', 0.92, r); var i; for (i = 0; i < 9; i++) { var a = r() * 6.28, k = 0.2 + r() * 0.75, R = h * 0.4; wc.blob(c, Math.cos(a) * R * k, -h * 0.72 + Math.sin(a) * R * k * 0.55, R * (0.4 + r() * 0.2), R * (0.3 + r() * 0.16), { c: ['#f3c2cb', '#f7d7da', '#eeb0bd'][i % 3], a: 0.62, n: 8, r: r, v: 0.4, edge: 0.06 }); } wc.dots(c, 0, -h * 0.72, h * 0.42, h * 0.26, 80, h * 0.008, h * 0.022, ['#fff0f0', '#e893a6', '#f7d0d6'], 0.8, r); };
  TH.road = {
    pal: { paper: '#f8f2e4', top: '#dbe6ea', mid: '#f8f0e2', bot: '#f8e4dc', cloud: '#ffffff', sun: '#ffd8c4', g1: '#e2d2a8', g2: '#d6b592', g3: '#b38d78', fog: '#fbefe6', grid: '#e2a29c', pencil: '#5a5a6e', ink: '#27325e' },
    sun: [380, 150, 52], cloud: 0.7, fog: [0.4, 0.28, 0.14, 0.5], ground: 0, light: '#ffd25a', weather: 'petal', hazCol: '#2c2f48',
    far: function (x, W, H, r) { wc.hill(x, wc.ridge(W, 10, 340, [[1, 34], [2, 22], [5, 8]], 66), H, { c: '#a9bccb', c2: '#bfcdd6', a: 0.8, n: 12, edge: 0.12, gt: 270, base: 0.35, r: r }); wc.hill(x, wc.ridge(W, 10, 384, [[2, 16], [5, 7]], 67), H, { c: '#b9c9b6', c2: '#ccd6bf', a: 0.85, n: 10, edge: 0.12, gt: 360, base: 0.5, r: r }); },
    mid: function (x, W, H, r) { var R = wc.ridge(W, 10, 420, [[1, 18], [3, 9]], 68), i; wc.hill(x, R, H, { c: '#c6cf9e', c2: '#d8dbae', cb: '#e6deb8', a: 0.92, n: 12, edge: 0.18, gt: 390, base: 0.75, r: r, drop: 8 }); [[130, 96], [330, 76], [520, 108], [830, 90], [960, 110], [1180, 84]].forEach(function (a, i) { wc.put(x, W, a[0], 90, i + 2, function (c, q) { c.translate(0, wc.yAt(R, a[0]) + 6); T.sakura(c, q, a[1]); }); }); },
    near: function (x, W, H, r) { var R = wc.ridge(W, 10, 484, [[1, 10], [4, 6]], 69), i; wc.hill(x, R, H, { c: '#c9c48a', c2: '#d8cf98', a: 0.92, n: 10, edge: 0.2, gt: 460, base: 0.82, r: r, drop: 6 }); [[230, 170], [720, 190], [1080, 160]].forEach(function (a, i) { wc.put(x, W, a[0], 150, i + 12, function (c, q) { c.translate(0, wc.yAt(R, a[0]) + 8); T.sakura(c, q, a[1]); }); }); for (i = 0; i < 46; i++) (function (px) { wc.put(x, W, px, 20, i + 300, function (c, q) { c.translate(0, wc.yAt(R, px) + 6 + q() * 22); T.grass(c, q, 12 + q() * 12, '#a9b46a', 5); }); })(r() * W); },
    flora: [{ p: 5, h: [10, 20], draw: function (c, r, h) { T.grass(c, r, h, '#a3b060', 6); } }, { p: 3, h: [16, 26], w: 1, draw: function (c, r, h) { T.flower(c, r, h, '#93a65c', '#f6d24a', '#d98a2a'); } }, { p: 1, h: [14, 22], w: 1, draw: function (c, r, h) { T.flower(c, r, h, '#93a65c', '#e9a3b4', '#f7e0a0'); } }],
    props: [{ p: 1, h: [96, 136], w: 1.3, draw: function (c, r, h) { T.sakura(c, r, h); } }]
  };
})(typeof window !== 'undefined' ? window : globalThis);
