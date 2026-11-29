// 景色（前半）。どの面も同じ水彩の描き方で、色と題材だけが変わる
(function (root) {
  'use strict';
  var K = root.K, wc = K.wc, T = wc.T, TH = K.THEMES;
  // 塔の上の石の凸凹（城の塔のしるし）。T.tower と同じ幅 w・高さ h
  function merlons(c, w, h, col) { var k, t = w * 0.46, mw = t * 0.5, step = (t * 2 + 2 - mw) / 2; c.fillStyle = col; c.fillRect(-t - 1, -h - 2, t * 2 + 2, 3); for (k = 0; k < 3; k++) c.fillRect(-t - 1 + k * step, -h - 6, mw, 5); c.fillStyle = 'rgba(90,70,60,0.35)'; c.fillRect(-t - 1, -h + 1, t * 2 + 2, 1); }

  // ---------- 2 斜面（1604年ごろ パドヴァ、ガリレオ）: 午後のなだらかな丘 ----------
  TH.slope = {
    pal: { paper: '#f6efdd', top: '#86b4cc', mid: '#f1e3c4', bot: '#f2cf9f', cloud: '#fff9ee', sun: '#ffe9b8', g1: '#a3a854', g2: '#b98a52', g3: '#7c5846', fog: '#f4e3c6', grid: '#d98a84', pencil: '#56566a', ink: '#243463' },
    sun: [520, 120, 34], cloud: 0.75, fog: [0.34, 0.2, 0.1, 0.4], ground: 0, light: '#ffcf5a', weather: 'seed', dark: 0,
    anim: function (sim) { var f = K.smooth((sim.stageT() - 22) / 16); return { sun: [520 - 190 * f, 120 + 170 * f] }; }, mood: function (sim) { return [[1.12, 0.8, 0.56], sim.stage.boss ? 0 : 0.6 * K.smooth((sim.stageT() - 23) / 14)]; },
    far: function (x, W, H, r) {
      wc.hill(x, wc.ridge(W, 10, 330, [[1, 22], [3, 16], [7, 6], [13, 3]], 4), H, { c: '#8fa9bd', c2: '#a8b9c4', a: 0.8, n: 12, edge: 0.16, gt: 250, base: 0.35, r: r });
      var i; for (i = 0; i < 16; i++) (function (i) { var px = 520 + i * 17 + r() * 10; wc.put(x, W, px, 30, i + 50, function (c, q) { c.translate(0, 352); T.house(c, q, 12 + q() * 10, 12 + q() * 16, '#e8d2ae', '#b9694a'); }); })(i);
      // 町の塔（上に石の凸凹）と、赤い屋根の大きな館
      wc.put(x, W, 640, 60, 9, function (c, q) { c.translate(0, 352); T.tower(c, q, 15, 78, '#e6cfa8'); merlons(c, 15, 78, '#d9bf96'); });
      wc.put(x, W, 700, 60, 10, function (c, q) { c.translate(0, 350); wc.wash(c, [[-30, 0], [-30, -28], [30, -28], [30, 0]], { c: '#e3c79d', a: 0.9, n: 8, v: 0.05, r: q, edge: 0.3, base: 0.6 }); wc.wash(c, [[0, 0], [0, -28], [30, -28], [30, 0]], { c: '#b99a74', a: 0.3, n: 5, v: 0.05, r: q }); wc.wash(c, [[-35, -28], [-24, -42], [24, -42], [35, -28]], { c: '#b9694a', c2: '#a35a40', a: 0.92, n: 8, v: 0.05, r: q, edge: 0.35, base: 0.6 }); c.fillStyle = 'rgba(90,70,60,0.55)'; for (var i = 0; i < 5; i++) { c.fillRect(-23 + i * 10.5, -22, 4, 6); c.fillRect(-23 + i * 10.5, -11, 4, 8); } });
      wc.put(x, W, 760, 60, 12, function (c, q) { c.translate(0, 352); T.tower(c, q, 11, 58, '#dcc199'); merlons(c, 11, 58, '#cdb088'); });
      wc.hill(x, wc.ridge(W, 10, 368, [[2, 13], [5, 7], [11, 3]], 8), H, { c: '#b9c08a', c2: '#cfc690', a: 0.85, n: 12, edge: 0.14, gt: 330, base: 0.5, r: r });
    },
    mid: function (x, W, H, r) {
      var R = wc.ridge(W, 10, 392, [[1, 26], [2, 18], [5, 8], [12, 2]], 21); wc.hill(x, R, H, { c: '#a9b368', c2: '#c9bd72', cb: '#d8c48c', a: 0.92, n: 14, edge: 0.24, gt: 330, base: 0.75, r: r, drop: 14 });
      var i; for (i = 0; i < 9; i++) { x.strokeStyle = 'rgba(96,104,52,0.2)'; x.lineWidth = 1.2; x.beginPath(); for (var k = 0; k <= W; k += 14) { var y = wc.yAt(R, k) + 12 + i * 13 + Math.sin(k * 0.012 + i) * 4; if (k) x.lineTo(k, y); else x.moveTo(k, y); } x.stroke(); }
      var xs = [70, 96, 120, 350, 372, 640, 900, 924, 950, 976, 1180]; xs.forEach(function (px, i) { wc.put(x, W, px, 40, i + 3, function (c, q) { c.translate(0, wc.yAt(R, px) + 6); T.cypress(c, q, 66 + q() * 34); }); });
      wc.put(x, W, 250, 90, 77, function (c, q) { c.translate(0, wc.yAt(R, 250) + 8); T.house(c, q, 62, 34, '#eedcb6', '#b8623f'); c.translate(48, 2); T.house(c, q, 34, 26, '#e4cfa6', '#a9563a'); c.translate(-92, 2); T.cypress(c, q, 92); });
      wc.put(x, W, 1060, 90, 78, function (c, q) { c.translate(0, wc.yAt(R, 1060) + 8); T.house(c, q, 46, 28, '#ecd8b0', '#b8623f'); c.translate(-40, 0); T.round(c, q, 64, '#7f8d46'); });
      [480, 560, 780].forEach(function (px, i) { wc.put(x, W, px, 60, i + 90, function (c, q) { c.translate(0, wc.yAt(R, px) + 6); T.round(c, q, 56 + q() * 22, '#8b9a4e'); }); });
    },
    near: function (x, W, H, r) {
      var R = wc.ridge(W, 10, 468, [[1, 14], [3, 16], [6, 6]], 33); wc.hill(x, R, H, { c: '#8f9a4a', c2: '#b4a758', cb: '#b79a60', a: 0.92, n: 12, edge: 0.28, gt: 430, base: 0.8, r: r, drop: 10 });
      [150, 430, 520, 820, 1120].forEach(function (px, i) { wc.put(x, W, px, 110, i + 140, function (c, q) { c.translate(0, wc.yAt(R, px) + 8); i % 2 ? T.round(c, q, 104 + q() * 30, '#7c8a52', '#5c4a3a') : T.cypress(c, q, 150 + q() * 30); }); });
      for (var i = 0; i < 70; i++) { var px = r() * W; wc.put(x, W, px, 20, i + 300, function (c, q) { c.translate(0, wc.yAt(R, px) + 6 + q() * 26); T.wheat(c, q, 18 + q() * 10, '#d9b554'); }); }
    },
    flora: [
      { p: 5, h: [12, 24], draw: function (c, r, h) { T.grass(c, r, h, '#8d9c44', 6); } },
      { p: 4, h: [20, 34], w: 0.9, draw: function (c, r, h) { T.wheat(c, r, h, '#e0b84f'); } },
      { p: 2, h: [18, 30], w: 1, draw: function (c, r, h) { T.flower(c, r, h, '#7d8f43', '#d9483b', '#3a2a2a'); } },
      { p: 1, h: [8, 14], w: 2.2, draw: function (c, r, h) { T.stone(c, r, h, '#b9ab92'); } }
    ],
    props: [
      { p: 3, h: [86, 130], w: 0.5, draw: function (c, r, h) { T.cypress(c, r, h); } },
      { p: 2, h: [78, 110], w: 1.1, draw: function (c, r, h) { T.round(c, r, h, '#8c9c4c'); } },
      { p: 1, h: [44, 54], w: 2.2, draw: function (c, r, h) { T.house(c, r, h * 1.2, h * 0.66, '#efdcb4', '#b8623f'); } }
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);
