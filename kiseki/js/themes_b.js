// 景色（1 足跡・3 パンくず・4 飛ぶ矢・5 星の輪）
(function (root) {
  'use strict';
  var K = root.K, wc = K.wc, T = wc.T, TH = K.THEMES;

  function beast(c, q, h, kind) { // 遠くの動物の影
    var col = '#6d5a5c'; c.fillStyle = wc.rgba(col, 0.75); c.strokeStyle = c.fillStyle; c.lineCap = 'round'; c.lineJoin = 'round';
    if (kind === 'g') {
      c.lineWidth = h * 0.06; [[-0.16, 0], [-0.08, 0], [0.12, 0], [0.2, 0]].forEach(function (L) { c.beginPath(); c.moveTo(L[0] * h, 0); c.lineTo(L[0] * h * 0.9, -h * 0.42); c.stroke(); });
      c.beginPath(); c.moveTo(-h * 0.2, -h * 0.4); c.lineTo(h * 0.2, -h * 0.5); c.lineTo(h * 0.22, -h * 0.34); c.lineTo(-h * 0.18, -h * 0.3); c.fill();
      c.lineWidth = h * 0.085; c.beginPath(); c.moveTo(h * 0.18, -h * 0.46); c.lineTo(h * 0.34, -h * 0.92); c.stroke(); c.beginPath(); c.moveTo(h * 0.3, -h * 0.98); c.lineTo(h * 0.48, -h * 0.88); c.lineTo(h * 0.33, -h * 0.84); c.fill();
    } else {
      c.beginPath(); c.ellipse(0, -h * 0.55, h * 0.52, h * 0.36, 0, 0, 7); c.fill(); c.beginPath(); c.arc(h * 0.5, -h * 0.66, h * 0.24, 0, 7); c.fill();
      c.lineWidth = h * 0.16; [-0.32, -0.12, 0.14, 0.32].forEach(function (L) { c.beginPath(); c.moveTo(L * h, -h * 0.4); c.lineTo(L * h, -h * 0.06); c.stroke(); });
      c.lineWidth = h * 0.1; c.beginPath(); c.moveTo(h * 0.66, -h * 0.6); c.quadraticCurveTo(h * 0.84, -h * 0.4, h * 0.74, -h * 0.1); c.stroke();
    }
  }

  // ---------- 1 足跡（366万年前 ラエトリ）: 火山灰の平原の夜明け ----------
  TH.ash = {
    pal: { paper: '#f6efdd', top: '#b79cb6', mid: '#f0c3a4', bot: '#f9e2b6', cloud: '#f7d5cf', sun: '#fff2c8', g1: '#b3a59b', g2: '#927c72', g3: '#6c5650', fog: '#f4d8bd', grid: '#d98a84', pencil: '#56566a', ink: '#33304f' },
    sun: [500, 262, 46], sunK: 1.2, cloud: 0.9, fog: [0.38, 0.24, 0.12, 0.45], ground: 0, light: '#ffd27a', weather: 'ash', hazCol: '#3f3236', printCol: 'rgba(52,40,44,1)',
    far: function (x, W, H, r) {
      wc.put(x, W, 830, 330, 5, function (c, q) {
        var i; for (i = 0; i < 9; i++) wc.blob(c, 10 + i * 14 + (q() - 0.5) * 30, 130 - i * 9 + (q() - 0.5) * 20, 34 + i * 7, 20 + i * 3, { c: '#a48d9c', c2: '#c9b0b2', a: 0.35, n: 6, r: q, v: 0.4 });
        wc.wash(c, [[-250, 372], [-150, 300], [-72, 222], [-34, 172], [-10, 166], [12, 174], [32, 168], [60, 212], [150, 300], [270, 372]], { c: '#8c7d9c', c2: '#a08ba0', a: 0.9, n: 14, v: 0.1, r: q, edge: 0.3, base: 0.5 });
        wc.wash(c, [[10, 176], [34, 170], [62, 214], [150, 300], [260, 372], [60, 372], [30, 260]], { c: '#6d5f80', a: 0.4, n: 8, v: 0.14, r: q });
        for (i = 0; i < 12; i++) { var a = -60 + q() * 120; wc.ink(c, [[a * 0.4, 190 + q() * 20], [a, 260 + q() * 30], [a * 1.8, 350]], 1.2, '#5c4f70', 0.25, q); }
      });
      wc.hill(x, wc.ridge(W, 10, 352, [[1, 14], [3, 9], [8, 4]], 14), H, { c: '#b59aa6', c2: '#c9aeaa', a: 0.85, n: 12, edge: 0.14, gt: 320, base: 0.45, r: r });
    },
    mid: function (x, W, H, r) {
      var R = wc.ridge(W, 10, 402, [[1, 8], [3, 5], [9, 2]], 19); wc.hill(x, R, H, { c: '#c4a48c', c2: '#d8b893', cb: '#e4c9a4', a: 0.92, n: 13, edge: 0.2, gt: 380, base: 0.75, r: r, drop: 8 });
      [[120, 54], [320, 40], [610, 66], [940, 48], [1150, 58]].forEach(function (q0, i) { wc.put(x, W, q0[0], 70, i + 2, function (c, q) { c.translate(0, wc.yAt(R, q0[0]) + 4); T.acacia(c, q, q0[1], '#8a8452'); }); });
      [[410, 46, 'g'], [446, 36, 'g'], [770, 26, 'e'], [806, 20, 'e'], [834, 14, 'e']].forEach(function (b, i) { wc.put(x, W, b[0], 50, i + 60, function (c, q) { c.translate(0, wc.yAt(R, b[0]) + 5); beast(c, q, b[1], b[2]); }); });
    },
    near: function (x, W, H, r) {
      var R = wc.ridge(W, 10, 478, [[1, 10], [4, 8], [9, 3]], 41), i; wc.hill(x, R, H, { c: '#a88f80', c2: '#c0a48c', a: 0.92, n: 12, edge: 0.24, gt: 450, base: 0.8, r: r, drop: 8 });
      [[240, 150], [980, 128]].forEach(function (q0, i) { wc.put(x, W, q0[0], 130, i + 12, function (c, q) { c.translate(0, wc.yAt(R, q0[0]) + 6); T.acacia(c, q, q0[1], '#7d7a44'); }); });
      for (i = 0; i < 60; i++) (function (px) { wc.put(x, W, px, 20, i + 300, function (c, q) { c.translate(0, wc.yAt(R, px) + 6 + q() * 24); T.grass(c, q, 16 + q() * 14, '#b39a58', 5); }); })(r() * W);
    },
    flora: [{ p: 6, h: [12, 26], draw: function (c, r, h) { T.grass(c, r, h, '#b09a55', 6); } }, { p: 2, h: [7, 13], w: 2.2, draw: function (c, r, h) { T.stone(c, r, h, '#9b8a84'); } }, { p: 1, h: [16, 24], w: 1, draw: function (c, r, h) { T.flower(c, r, h, '#8f9152', '#e8c9d8', '#c9822f'); } }],
    props: [{ p: 1, h: [92, 138], w: 1.7, draw: function (c, r, h) { T.acacia(c, r, h, '#86834a'); } }]
  };

  // ---------- 3 パンくず（グリムの森）----------
  TH.forest = {
    pal: { paper: '#f3eedd', top: '#1f4550', mid: '#5f947c', bot: '#d9dda0', cloud: '#86b09a', sun: '#f6f2c4', g1: '#5f8343', g2: '#5c4834', g3: '#3a2c24', fog: '#a6c79c', grid: '#d98a84', pencil: '#4e5a5c', ink: '#1e2f3a' },
    sun: [470, 150, 0], sunK: 0.8, cloud: 0.35, fog: [0.5, 0.26, 0.06, 0.5], ground: 0, light: '#ffe27a', weather: 'ember', dark: 0.45, hazCol: '#2a1f2c', hudCol: '#fdf6e3', hudHalo: 'rgba(20,50,56,0.8)', vig: 0.42,
    mood: function (sim) { return [[0.62, 0.78, 1.02], sim.stage.boss ? 0 : 0.5 * K.smooth((sim.stageT() - 24) / 12)]; },
    behind: function (ctx, sim, clock) { var t = sim.stageT() - sim.stage.goal + 3.2; if (sim.stage.boss || t < 0 || t > 7) return; for (var i = 0; i < 16; i++) { var h = K.hash(i, 3, 4), x = 120 + h * 420 + t * (60 + 60 * K.hash(i, 5, 2)), y = 460 - t * (120 + 70 * K.hash(i, 7, 2)) + Math.sin(t * 3 + i) * 10; ctx.save(); ctx.translate(x, y); ctx.scale(-0.8, 0.8); K.drawBird(ctx, Math.sin(clock * 22 + i * 2), 0); ctx.restore(); } },
    far: function (x, W, H, r) { var i; for (i = 0; i < 46; i++) (function (px, i) { wc.put(x, W, px, 60, i + 20, function (c, q) { c.translate(0, 420 + q() * 30); c.globalAlpha = 0.7; T.conifer(c, q, 190 + q() * 120, '#6a9a86'); }); })(i * 28 + r() * 16, i); },
    mid: function (x, W, H, r) {
      var R = wc.ridge(W, 10, 436, [[1, 12], [3, 8], [7, 3]], 29), i; wc.hill(x, R, H, { c: '#5f8a58', c2: '#7ba062', a: 0.92, n: 10, gt: 410, base: 0.7, r: r, edge: 0.15 });
      for (i = 0; i < 17; i++) (function (px, i) { wc.put(x, W, px, 90, i + 80, function (c, q) { c.translate(0, wc.yAt(R, px) + 10); if (i % 3) T.conifer(c, q, 210 + q() * 110, '#33604f'); else { wc.brush(c, [[0, 10], [4, -180], [-6, -460]], { w0: 46, w1: 34, c: '#4a4a3c', a: 0.95, r: q, rough: 0.1 }); for (var k = 0; k < 9; k++) wc.ink(c, [[(q() - 0.5) * 30, -q() * 400], [(q() - 0.5) * 30, -q() * 400 - 40]], 1.4, '#2d3028', 0.35, q); } }); })(i * 76 + r() * 30, i);
      wc.put(x, W, 700, 110, 33, function (c, q) {
        c.translate(0, wc.yAt(R, 700) + 12); T.house(c, q, 78, 46, '#d9a56a', '#8a4a30'); c.fillStyle = '#ffdf7a'; c.fillRect(-22, -30, 13, 14); c.fillRect(6, -30, 13, 14);
        wc.dots(c, 0, -54, 44, 8, 22, 2, 4, ['#e86a7a', '#f3e6d2', '#8fc7b0', '#f2c24a'], 0.95, q); wc.ink(c, [[24, -66], [24, -84]], 9, '#6a4632', 0.95, q); for (var k = 0; k < 4; k++) wc.blob(c, 26 + k * 9, -94 - k * 17, 9 + k * 4, 7 + k * 3, { c: '#e6ead2', a: 0.4, n: 5, r: q });
      });
    },
    near: function (x, W, H, r) {
      var R = wc.ridge(W, 10, 486, [[1, 10], [4, 7]], 51), i; wc.hill(x, R, H, { c: '#3c5a3a', c2: '#4e6e42', a: 0.94, n: 10, gt: 460, base: 0.85, r: r, edge: 0.2 });
      [[60, 1], [420, 0], [860, 1], [1140, 0]].forEach(function (a, i) {
        wc.put(x, W, a[0], 220, i + 7, function (c, q) {
          c.translate(0, wc.yAt(R, a[0]) + 12);
          if (a[1]) { wc.brush(c, [[-10, 10], [8, -150], [-8, -320], [12, -520]], { w0: 92, w1: 50, c: '#2b2f2c', a: 0.96, r: q, rough: 0.08 }); wc.brush(c, [[-30, 12], [-70, 16]], { w0: 30, w1: 4, c: '#2b2f2c', a: 0.96, r: q }); wc.brush(c, [[0, -200], [70, -260], [130, -250]], { w0: 24, w1: 4, c: '#2b2f2c', a: 0.95, r: q }); wc.brush(c, [[-6, -120], [10, -300]], { w0: 10, w1: 3, c: '#4f5a44', a: 0.5, r: q }); }
          else T.bare(c, q, 250, '#2b2a2e', 4);
        });
      });
      for (i = 0; i < 40; i++) (function (px) { wc.put(x, W, px, 20, i + 300, function (c, q) { c.translate(0, wc.yAt(R, px) + 4 + q() * 20); T.grass(c, q, 18 + q() * 18, '#4f7a3f', 6); }); })(r() * W);
    },
    flora: [{ p: 5, h: [14, 28], draw: function (c, r, h) { T.grass(c, r, h, '#6f9a4a', 7); } }, { p: 3, h: [14, 26], w: 1, lit: '#ffb46a', draw: function (c, r, h) { T.mushroom(c, r, h, r() > 0.5 ? '#c8402f' : '#d98a3a'); } }, { p: 2, h: [16, 26], w: 1.8, draw: function (c, r, h) { T.bush(c, r, h, '#4c7a48'); } }, { p: 1, h: [8, 14], w: 2.2, draw: function (c, r, h) { T.stone(c, r, h, '#8a9088'); } }],
    props: [{ p: 3, h: [120, 190], w: 0.6, draw: function (c, r, h) { T.conifer(c, r, h, '#2f5a4a'); } }, { p: 1, h: [110, 150], w: 1.4, draw: function (c, r, h) { T.bare(c, r, h, '#3a3236', 4); } }],
    haz: function (x, r, R) {
      var i, k; for (i = 0; i < 5; i++) {
        var p = [], a0 = r() * 6.28; for (k = 0; k < 9; k++) { var a = a0 + k * 0.62, rr = R * (0.28 + 0.5 * r()); p.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
        wc.brush(x, p, { w0: R * 0.12, w1: R * 0.05, c: i % 2 ? '#3c2a33' : '#2b2028', a: 0.95, r: r, rough: 0.2 });
        p.forEach(function (q) { for (k = 0; k < 2; k++) { var b = r() * 6.28; wc.brush(x, [q, [q[0] + Math.cos(b) * R * 0.26, q[1] + Math.sin(b) * R * 0.26]], { w0: R * 0.07, w1: 0.4, c: '#2b2028', a: 0.95, r: r }); } });
      }
      for (i = 0; i < 4; i++) { var b2 = r() * 6.28; wc.dots(x, Math.cos(b2) * R * 0.5, Math.sin(b2) * R * 0.5, 3, 3, 3, R * 0.05, R * 0.08, '#a3283a', 0.95, r); }
    }
  };

  // ---------- 4 飛ぶ矢（エレア、ゼノン）----------
  // オリーブの木（ねじれた幹と、銀色がかった葉）。足もとが 0,0、高さ h
  function olive(c, q, h, col) {
    col = col || '#93a072'; var tr = '#6f5f4e', i;
    wc.ink(c, [[0, 0], [-h * 0.07, -h * 0.16], [h * 0.05, -h * 0.32], [-h * 0.02, -h * 0.5]], h * 0.1, tr, 0.92, q);
    wc.ink(c, [[h * 0.03, -h * 0.04], [h * 0.12, -h * 0.2], [h * 0.06, -h * 0.4]], h * 0.05, tr, 0.85, q);
    wc.ink(c, [[-h * 0.02, -h * 0.44], [-h * 0.26, -h * 0.6]], h * 0.04, tr, 0.85, q); wc.ink(c, [[0, -h * 0.46], [h * 0.24, -h * 0.62]], h * 0.04, tr, 0.85, q);
    for (i = 0; i < 8; i++) { var a = q() * 6.28, k = 0.25 + q() * 0.65; wc.blob(c, Math.cos(a) * h * 0.32 * k, -h * 0.66 + Math.sin(a) * h * 0.14 * k, h * (0.19 + q() * 0.08), h * (0.11 + q() * 0.05), { c: wc.shade(col, (q() - 0.5) * 0.35), a: 0.78, n: 8, r: q, v: 0.36, edge: 0.14 }); }
    wc.dots(c, 0, -h * 0.68, h * 0.38, h * 0.16, 34, h * 0.008, h * 0.02, ['#d4dbbd', '#5d6a44', '#3f3a4a'], 0.7, q);
  }
  // 壺（アンフォラ）。足もとが 0,0、高さ h。band が false なら黒い帯なし
  function amphora(c, q, h, col, band) {
    col = col || '#b8673f'; var w = h * 0.28;
    wc.wash(c, [[-w * 0.24, 0], [-w * 0.2, -h * 0.07], [-w * 0.78, -h * 0.34], [-w, -h * 0.58], [-w * 0.76, -h * 0.74], [-w * 0.3, -h * 0.8], [-w * 0.3, -h * 0.95], [-w * 0.44, -h], [w * 0.44, -h], [w * 0.3, -h * 0.95], [w * 0.3, -h * 0.8], [w * 0.76, -h * 0.74], [w, -h * 0.58], [w * 0.78, -h * 0.34], [w * 0.2, -h * 0.07], [w * 0.24, 0]], { c: col, c2: wc.shade(col, -0.25), a: 0.95, n: 8, v: 0.05, r: q, edge: 0.4, base: 0.75 });
    c.strokeStyle = wc.rgba(wc.shade(col, -0.35), 0.95); c.lineWidth = Math.max(1, h * 0.045); c.lineCap = 'round';
    [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(s * w * 0.3, -h * 0.9); c.quadraticCurveTo(s * w * 0.98, -h * 0.93, s * w * 0.72, -h * 0.74); c.stroke(); });
    if (band !== false) { c.fillStyle = 'rgba(46,31,27,0.8)'; c.beginPath(); c.moveTo(-w * 0.97, -h * 0.52); c.lineTo(w * 0.97, -h * 0.52); c.lineTo(w * 0.9, -h * 0.42); c.lineTo(-w * 0.9, -h * 0.42); c.closePath(); c.fill(); }
    c.strokeStyle = 'rgba(255,240,214,0.45)'; c.lineWidth = Math.max(0.8, h * 0.03); c.beginPath(); c.moveTo(-w * 0.62, -h * 0.66); c.quadraticCurveTo(-w * 0.8, -h * 0.5, -w * 0.56, -h * 0.3); c.stroke();
  }
  // 石垣（積んだ石の低い壁）。足もとが 0,0、幅 w、高さ h
  function stoneWall(c, q, w, h, col) {
    col = col || '#e2d2ac'; var rows = Math.max(2, Math.round(h / 11)), rh = h / rows, i, j;
    wc.wash(c, [[-w / 2, 2], [-w / 2 + 2, -h], [w / 2 - 2, -h * 0.96], [w / 2, 2]], { c: col, c2: wc.shade(col, -0.15), a: 0.95, n: 8, v: 0.04, r: q, edge: 0.4, base: 0.8 });
    c.strokeStyle = wc.rgba(wc.shade(col, -0.5), 0.55); c.lineWidth = 0.9;
    for (i = 0; i < rows; i++) {
      var y = -i * rh; if (i) { c.beginPath(); c.moveTo(-w / 2 + 1, y); c.lineTo(w / 2 - 1, y + (q() - 0.5) * 1.5); c.stroke(); }
      var x = -w / 2 + (i % 2 ? rh * 0.6 : 0) + rh * (0.8 + q() * 0.8); while (x < w / 2 - 3) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + (q() - 0.5) * 2, y - rh); c.stroke(); x += rh * (1.3 + q() * 1.1); }
    }
    for (j = 0; j < Math.floor(w / 14); j++) wc.blob(c, -w / 2 + 7 + j * 14 + (q() - 0.5) * 3, -h - 1, 7 + q() * 2, 4 + q() * 1.5, { c: wc.shade(col, (q() - 0.5) * 0.2), a: 0.9, n: 6, r: q, v: 0.3, edge: 0.3 });
  }
  TH.greek = {
    pal: { paper: '#f6efdd', top: '#3f86b8', mid: '#b4d8dc', bot: '#f5e6c6', cloud: '#ffffff', sun: '#fff4d4', g1: '#cdb579', g2: '#bd7f55', g3: '#834c38', fog: '#f1e6cf', grid: '#d98a84', pencil: '#56566a', ink: '#2c2f52' },
    sun: [420, 110, 30], cloud: 0.8, fog: [0.28, 0.16, 0.06, 0.3], ground: 0, light: '#ffd25a', weather: 'seed', hazCol: '#5a2c22',
    far: function (x, W, H, r) {
      wc.hill(x, wc.ridge(W, 10, 318, [[2, 16], [3, 12], [7, 5]], 61), H, { c: '#7fa5bd', c2: '#9db9c4', a: 0.85, n: 12, edge: 0.18, gt: 280, base: 0.45, r: r });
      var i; wc.wash(x, [[-60, 356], [W + 60, 354], [W + 60, 430], [-60, 430]], { c: '#3f86a8', c2: '#5aa2b8', a: 0.9, n: 10, v: 0.03, r: r, base: 0.6 });
      for (i = 0; i < 60; i++) { var px = r() * W, py = 362 + r() * 60; x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 1; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 8 + r() * 22, py); x.stroke(); }
      [[300, 12], [760, 16]].forEach(function (a, i) { wc.put(x, W, a[0], 40, i, function (c, q) { c.translate(0, 374); wc.wash(c, [[-16, 0], [-12, 6], [12, 6], [17, 0]], { c: '#7a4a32', a: 0.9, n: 6, v: 0.1, r: q }); wc.wash(c, [[0, -2], [1, -30], [17, -6]], { c: '#f5ecd8', a: 0.95, n: 6, v: 0.06, r: q, edge: 0.3, base: 0.6 }); }); });
    },
    mid: function (x, W, H, r) {
      var R = wc.ridge(W, 10, 416, [[1, 30], [2, 22], [5, 6]], 23); wc.hill(x, R, H, { c: '#cdb981', c2: '#dcc793', cb: '#e6d3a4', a: 0.93, n: 12, edge: 0.22, gt: 370, base: 0.8, r: r, drop: 10 });
      // 石垣の段のオリーブ畑と、並べた壺
      wc.put(x, W, 560, 160, 8, function (c, q) {
        c.translate(0, wc.yAt(R, 560) + 10);
        [[-78, 70], [-4, 86], [70, 74]].forEach(function (a) { c.save(); c.translate(a[0], -24); olive(c, q, a[1], '#93a072'); c.restore(); });
        stoneWall(c, q, 214, 26, '#e4d4ae');
        [[-44, 34, '#b8673f', true], [-20, 27, '#c9844f', false], [54, 36, '#b05e3a', true]].forEach(function (a) { c.save(); c.translate(a[0], 2); amphora(c, q, a[1], a[2], a[3]); c.restore(); });
      });
      [[150, 60], [250, 46], [860, 54], [1010, 70], [1180, 50]].forEach(function (a, i) { wc.put(x, W, a[0], 60, i + 30, function (c, q) { c.translate(0, wc.yAt(R, a[0]) + 6); if (i % 2) T.cypress(c, q, a[1] * 1.3, '#4f6f52'); else T.round(c, q, a[1], '#98a27a', '#7a6a58'); }); });
    },
    near: function (x, W, H, r) {
      var R = wc.ridge(W, 10, 482, [[1, 12], [3, 10]], 71), i; wc.hill(x, R, H, { c: '#c49a64', c2: '#d4ae74', a: 0.93, n: 10, edge: 0.24, gt: 450, base: 0.85, r: r, drop: 8 });
      [[110, 150, 0], [330, 96, 1], [700, 160, 2], [1010, 110, 1]].forEach(function (a, i) { wc.put(x, W, a[0], 120, i + 5, function (c, q) { c.translate(0, wc.yAt(R, a[0]) + 8); if (a[2] === 1) { amphora(c, q, a[1] * 0.6, '#b8673f'); c.translate(a[1] * 0.3, 2); amphora(c, q, a[1] * 0.42, '#c98552', false); } else if (a[2] === 2) { c.save(); c.translate(18, -20); olive(c, q, a[1] * 0.9, '#8f9c6e'); c.restore(); c.translate(0, 4); stoneWall(c, q, 120, 30, '#e2d2ac'); } else T.round(c, q, a[1], '#8f9c74', '#6f5f4e'); }); });
      for (i = 0; i < 46; i++) (function (px) { wc.put(x, W, px, 20, i + 300, function (c, q) { c.translate(0, wc.yAt(R, px) + 6 + q() * 24); T.grass(c, q, 14 + q() * 12, '#a8a25c', 5); }); })(r() * W);
    },
    flora: [{ p: 5, h: [12, 22], draw: function (c, r, h) { T.grass(c, r, h, '#a9a45a', 5); } }, { p: 3, h: [20, 30], w: 0.9, draw: function (c, r, h) { T.flower(c, r, h, '#8a9458', '#8f7cc4', '#f2d26a'); } }, { p: 2, h: [8, 14], w: 2.2, draw: function (c, r, h) { T.stone(c, r, h, '#e2d3b2'); } }],
    props: [{ p: 2, h: [34, 48], w: 0.75, draw: function (c, r, h) { amphora(c, r, h, ['#b8673f', '#c98552', '#a95a3a'][Math.floor(r() * 3)], r() > 0.4); } }, { p: 2, h: [80, 112], w: 1.25, draw: function (c, r, h) { olive(c, r, h, '#93a077'); } }]
  };

  // ---------- 5 星の輪（北の空）----------
  TH.star = {
    pal: { paper: '#f1ecdd', top: '#0e1838', mid: '#21386b', bot: '#5d78ad', cloud: '#34508a', sun: '#ffffff', g1: '#35566b', g2: '#26395a', g3: '#18203c', fog: '#4a68a0', grid: '#d98a84', pencil: '#4e5a78', ink: '#111b3c' },
    fx: 1, star: 0.1, cloud: 0.25, sun: [0, 0, 0], fog: [0.34, 0.2, 0.08, 0.3], ground: 0, light: '#bfe2ff', dark: 0.8, lineCol: '#0d1536', lineHi: 'rgba(170,200,255,0.5)', hazCol: '#0b1026', hazBob: 4, hudCol: '#f4f1e2', hudHalo: 'rgba(14,24,56,0.8)', vig: 0.4, glowK: 0.6, weather: 'dust',
    anim: function (sim) { return { star: K.clamp(sim.stageT() / sim.stage.goal, 0, 1) * 0.95 }; },
    far: function (x, W, H, r) {
      var R = wc.jag(W, 11, 372, 130, 5, 1.4), i; wc.hill(x, R, H, { c: '#3a5588', c2: '#4a6898', a: 0.92, n: 12, edge: 0.2, gt: 250, base: 0.6, r: r, rv: 0.4 });
      for (i = 0; i < R.length; i += 2) if (R[i][1] < 310) wc.wash(x, [[R[i][0] - 18, R[i][1] + 22], [R[i][0], R[i][1] - 1], [R[i][0] + 18, R[i][1] + 24], [R[i][0] + 4, R[i][1] + 15], [R[i][0] - 6, R[i][1] + 22]], { c: '#dbe6f5', a: 0.75, n: 6, v: 0.2, r: r });
    },
    mid: function (x, W, H, r) {
      var R = wc.ridge(W, 10, 412, [[1, 26], [3, 14], [8, 4]], 31), i; wc.hill(x, R, H, { c: '#274468', c2: '#33557a', a: 0.94, n: 12, edge: 0.16, gt: 370, base: 0.8, r: r });
      for (i = 0; i < 42; i++) (function (px, i) { wc.put(x, W, px, 30, i + 40, function (c, q) { c.translate(0, wc.yAt(R, px) + 8); T.conifer(c, q, 34 + q() * 36, '#1d3a52'); }); })(i * 31 + r() * 18, i);
      wc.put(x, W, 590, 100, 4, function (c, q) {
        c.translate(0, wc.yAt(R, 590) + 8); wc.wash(c, [[-36, 0], [-34, -44], [34, -44], [36, 0]], { c: '#c9d4e4', a: 0.94, n: 8, v: 0.03, r: q, edge: 0.4, base: 0.8 }); wc.wash(c, [[-36, -44], [-30, -68], [0, -82], [30, -68], [36, -44]], { c: '#8fa6c8', a: 0.94, n: 8, v: 0.03, r: q, edge: 0.4, base: 0.8 });
        c.save(); c.translate(6, -72); c.rotate(-0.75); wc.wash(c, [[0, -6], [44, -8], [44, 8], [0, 6]], { c: '#2a3350', a: 0.95, n: 6, v: 0.03, r: q, edge: 0.4, base: 0.8 }); c.restore(); c.fillStyle = '#ffd98a'; c.fillRect(-8, -24, 14, 24);
      });
    },
    near: function (x, W, H, r) { var R = wc.ridge(W, 10, 482, [[1, 12], [4, 8]], 13); wc.hill(x, R, H, { c: '#1a2d48', c2: '#213a56', a: 0.95, n: 10, gt: 460, base: 0.88, r: r, edge: 0.16 }); [[90, 170], [380, 130], [470, 180], [860, 160], [1170, 140]].forEach(function (a, i) { wc.put(x, W, a[0], 90, i + 3, function (c, q) { c.translate(0, wc.yAt(R, a[0]) + 8); T.conifer(c, q, a[1], '#142a40'); }); }); },
    flora: [{ p: 5, h: [12, 24], draw: function (c, r, h) { T.grass(c, r, h, '#4a7288', 6); } }, { p: 3, h: [18, 28], w: 1, lit: '#8fd0ff', draw: function (c, r, h) { T.flower(c, r, h, '#3f6a80', '#cfe6ff', '#fff0b4'); } }, { p: 1, h: [8, 13], w: 2.2, draw: function (c, r, h) { T.stone(c, r, h, '#54688a'); } }],
    props: [{ p: 3, h: [100, 160], w: 0.6, draw: function (c, r, h) { T.conifer(c, r, h, '#193450'); } }],
    haz: function (x, r, R) {
      var i; for (i = 0; i < 7; i++) { var a = r() * 6.28, d = R * r() * 0.45; wc.blob(x, Math.cos(a) * d * 1.2, Math.sin(a) * d * 0.8, R * (0.4 + r() * 0.2), R * (0.34 + r() * 0.16), { c: '#0c1330', c2: '#1b2650', a: 0.82, n: 8, r: r, v: 0.34, base: 0.35 }); }
      for (i = 0; i < 3; i++) { x.strokeStyle = 'rgba(140,170,230,0.4)'; x.lineWidth = 1.5; x.beginPath(); x.arc((r() - 0.5) * R * 0.6, (r() - 0.5) * R * 0.5, R * (0.25 + r() * 0.2), 3.4, 5.6); x.stroke(); }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
