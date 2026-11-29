// 景色の組み立て。面ごとの景色は themes_a.js / themes_b.js
(function (root) {
  'use strict';
  var K = root.K, wc = K.wc, TW = 1280, TH = 540;
  K.THEMES = {};
  K.themeScale = 1.5;
  var built = {}, jobs = [], running = false;
  // 草木のひな形 1 つ → 絵
  function sprite(def, v, id) {
    var r = wc.rng(v * 97 + def.seed * 13 + 5), h = def.h[0] + (def.h[1] - def.h[0]) * (def.n > 1 ? v / (def.n - 1) : 0.5), w = h * (def.w || 1.4), S = 2, pad = 6;
    var c = wc.canvas((w + pad * 2) * S, (h * 1.15 + pad * 2) * S), x = c.getContext('2d'); x.scale(S, S); var oy = def.hang ? pad : def.center ? h * 0.575 + pad : h * 1.15 + pad; x.translate(w / 2 + pad, oy); def.draw(x, r, h);
    return { c: c, w: w + pad * 2, h: h * 1.15 + pad * 2, ax: w / 2 + pad, ay: oy, H: h };
  }
  function hazSprites(th) { // 危ないもの（墨のとげ）の絵
    var out = [], v, S = 2, R = 46; for (v = 0; v < 5; v++) {
      var c = wc.canvas(R * 2 * S * 1.3, R * 2 * S * 1.3), x = c.getContext('2d'); x.scale(S, S); x.translate(R * 1.3, R * 1.3); (th.haz || K.hazInk)(x, wc.rng(v * 31 + 11), R * 0.94, th); out.push(c);
    } return out;
  }
  // 既定の危ないもの: 墨のとげ玉
  K.hazInk = function (x, r, R, th) {
    var c = th.hazCol || '#25242e', i, n = 15;
    for (i = 0; i < n; i++) { var a = i / n * 6.283 + r() * 0.3, L = R * (0.78 + r() * 0.32), b = a + (r() - 0.5) * 0.5; wc.brush(x, [[Math.cos(a) * R * 0.3, Math.sin(a) * R * 0.3], [Math.cos((a + b) / 2) * R * 0.66, Math.sin((a + b) / 2) * R * 0.66], [Math.cos(b) * L, Math.sin(b) * L]], { w0: R * 0.2, w1: R * 0.015, c: c, a: 0.9, r: r, rough: 0.15 }); }
    wc.blob(x, 0, 0, R * 0.62, R * 0.62, { c: c, c2: wc.shade(c, 0.18), a: 0.93, n: 10, r: r, v: 0.3, base: 0.6 }); wc.blob(x, -R * 0.16, -R * 0.2, R * 0.26, R * 0.2, { c: wc.shade(c, 0.42), a: 0.4, n: 5, r: r, v: 0.3 });
    for (i = 0; i < 9; i++) { var a2 = r() * 6.28, d = R * (0.85 + r() * 0.3); x.fillStyle = wc.rgba(c, 0.8); x.beginPath(); x.arc(Math.cos(a2) * d, Math.sin(a2) * d, R * (0.012 + r() * 0.03), 0, 7); x.fill(); }
  };
  // 地面の中に眠っているもの（どれも軌跡の仲間）
  function spiralPts(R, turns, n) { var p = [], i; for (i = 0; i <= n; i++) { var a = i / n * turns * 6.2832, d = R * Math.pow(i / n, 1.25); p.push([Math.cos(a) * d, Math.sin(a) * d]); } return p; }
  K.BURIED = [
    { p: 1.2, h: [26, 40], w: 1.1, center: true, n: 3, draw: function (c, r, h) { var R = h * 0.46; wc.blob(c, 0, 0, R, R * 0.94, { c: '#e6d8bd', a: 0.7, n: 6, r: r, base: 0.3 }); wc.brush(c, spiralPts(R * 0.95, 2.6, 60), { w0: 1.2, w1: R * 0.16, c: '#6a5548', a: 0.75, r: r }); for (var k = 0; k < 18; k++) { var a = k * 0.35; wc.ink(c, [[Math.cos(a) * R * 0.66, Math.sin(a) * R * 0.66], [Math.cos(a + 0.12) * R * 0.95, Math.sin(a + 0.12) * R * 0.95]], 1, '#6a5548', 0.6, r); } } }, // アンモナイト
    { p: 2, h: [16, 24], w: 1.8, center: true, draw: function (c, r, h) { for (var k = 0; k < 4; k++) { c.fillStyle = 'rgba(70,52,46,0.55)'; c.beginPath(); c.ellipse(-h * 0.6 + k * h * 0.4, (k % 2 ? 1 : -1) * h * 0.16, h * 0.16, h * 0.09, 0.1, 0, 7); c.fill(); for (var j = 0; j < 3; j++) { c.beginPath(); c.arc(-h * 0.42 + k * h * 0.4, (k % 2 ? 1 : -1) * h * 0.16 - h * 0.08 + j * h * 0.08, h * 0.032, 0, 7); c.fill(); } } } }, // 足跡の化石
    { p: 2, h: [22, 34], w: 1.6, center: true, draw: function (c, r, h) { wc.ink(c, [[-h * 0.7, 0], [h * 0.6, -h * 0.05]], 2.2, '#efe6d2', 0.85, r); for (var k = 0; k < 8; k++) { var x = -h * 0.45 + k * h * 0.12; wc.ink(c, [[x, 0], [x + h * 0.08, -h * 0.24]], 1.3, '#efe6d2', 0.8, r); wc.ink(c, [[x, 0], [x + h * 0.08, h * 0.24]], 1.3, '#efe6d2', 0.8, r); } wc.blob(c, h * 0.62, -h * 0.04, h * 0.17, h * 0.13, { c: '#efe6d2', a: 0.9, n: 5, r: r, base: 0.6 }); wc.ink(c, [[-h * 0.7, 0], [-h * 0.88, -h * 0.18]], 1.6, '#efe6d2', 0.8, r); wc.ink(c, [[-h * 0.7, 0], [-h * 0.88, h * 0.18]], 1.6, '#efe6d2', 0.8, r); } }, // 魚の骨
    { p: 3, h: [18, 34], w: 1.6, center: true, draw: function (c, r, h) { for (var k = 0; k < 4; k++) { T_stone(c, r, h * (0.2 + r() * 0.24), (r() - 0.5) * h * 1.1, (r() - 0.5) * h * 0.6); } } }
  ];
  function T_stone(c, r, h, x, y) { c.save(); c.translate(x, y); wc.T.stone(c, r, h, '#cbb79c'); c.restore(); }
  function mkJobs(id) {
    var th = K.THEMES[id], b = { layers: [], flora: [], props: [], buried: [], haz: null, ready: false }, list = []; built[id] = b; th.id = id;
    ['far', 'mid', 'near'].forEach(function (nm, li) {
      list.push(function () { var S = K.themeScale, c = wc.canvas(TW * S, TH * S), x = c.getContext('2d'); x.scale(S, S); if (th[nm]) th[nm](x, TW, TH, wc.rng(li * 17 + 3)); b.layers[li] = c; });
    });
    (th.flora || []).forEach(function (d, i) { d.seed = i + 1; d.n = d.n || 4; list.push(function () { var v, s = []; for (v = 0; v < d.n; v++) s.push(sprite(d, v, id)); b.flora[i] = { d: d, s: s }; }); });
    (th.props || []).forEach(function (d, i) { d.seed = i + 41; d.n = d.n || 2; list.push(function () { var v, s = []; for (v = 0; v < d.n; v++) s.push(sprite(d, v, id)); b.props[i] = { d: d, s: s }; }); });
    if (th.ground !== 3) (th.buried || K.BURIED).forEach(function (d, i) { if (d.seed == null) d.seed = i + 71; d.n = d.n || 2; list.push(function () { var v, s = []; for (v = 0; v < d.n; v++) s.push(sprite(d, v, id)); b.buried[i] = { d: d, s: s }; }); });
    list.push(function () { b.haz = hazSprites(th); });
    list.push(function () { if (K.gl && K.gl.alive) K.gl.upload(id, b.layers); b.ready = true; });
    return list;
  }
  function pump() {
    if (!jobs.length) { running = false; return; }
    var t0 = performance.now(); do { var j = jobs.shift(); j(); } while (jobs.length && performance.now() - t0 < 10);
    setTimeout(pump, 0);
  }
  K.prepTheme = function (id) { if (built[id]) { if (built[id].ready && K.gl && K.gl.alive && !K.gl.has(id)) K.gl.upload(id, built[id].layers); return; } var l = mkJobs(id); jobs = jobs.concat(l); if (!running) { running = true; setTimeout(pump, 0); } };
  // すぐ要るとき: その場で仕上げる
  K.needTheme = function (id) { K.prepTheme(id); var b = built[id]; while (!b.ready && jobs.length) jobs.shift()(); if (K.gl && K.gl.alive && !K.gl.has(id)) K.gl.upload(id, b.layers); return b; };
  K.themeArt = function (id) { return built[id]; };
  K.themeReady = function (id) { return !!(built[id] && built[id].ready); };
  // 使っていない景色を捨てる（GPU と絵の両方）
  K.trimThemes = function (keep) { if (K.gl && K.gl.alive) K.gl.drop(keep.concat(['blank'])); Object.keys(built).forEach(function (k) { if (keep.indexOf(k) < 0 && built[k].ready) delete built[k]; }); };
})(typeof window !== 'undefined' ? window : globalThis);
