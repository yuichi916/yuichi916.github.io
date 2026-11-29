// 一枚の絵: クリアした面の、自分の線を一枚の絵にする。面えらびの小さな絵も作る
(function (root) {
  'use strict';
  var K = root.K, C = K.C, wc = K.wc;
  var Al = K.album = {}, thumbs = {}, masks = {};

  // 筆でぬった紙のふち
  function mask(w, h, seed) {
    var k = w + 'x' + h + seed; if (masks[k]) return masks[k]; var c = wc.canvas(w, h), x = c.getContext('2d'), r = wc.rng(seed + 5), m = h * 0.05, p = [], i, n = 26;
    for (i = 0; i <= n; i++) p.push([m + (w - 2 * m) * i / n, m + (r() - 0.5) * m * 1.5]); for (i = 1; i < 12; i++) p.push([w - m + (r() - 0.5) * m * 1.5, m + (h - 2 * m) * i / 12]); for (i = n; i >= 0; i--) p.push([m + (w - 2 * m) * i / n, h - m + (r() - 0.5) * m * 1.5]); for (i = 11; i > 0; i--) p.push([m + (r() - 0.5) * m * 1.5, m + (h - 2 * m) * i / 12]);
    wc.wash(x, p, { c: '#000000', a: 0.995, n: 14, v: 0.34, d: 3, r: r }); return (masks[k] = c);
  }
  // 跡を間引く
  // 絵日記の跡: 細かい上下（筆のふるえ）をならしてから描く。地震計のようにとがらせない（切れ目 -1 はそのまま）
  Al.sample = function (sim, n) { var raw = [], out = [], i, j, X, k = 3; n = n || 150; for (i = 0; i < n; i++) { X = sim.goalX * i / (n - 1); raw.push(sim.isHole(X) ? -1 : (sim.trailAt(X) || C.START_Y)); }
    for (i = 0; i < n; i++) { if (raw[i] < 0) { out.push(-1); continue; } var sw = 0, sv = 0; for (j = -k; j <= k; j++) { var v = raw[i + j]; if (v == null || v < 0) continue; var wq = 1 - Math.abs(j) / (k + 1); sw += wq; sv += v * wq; } out.push(Math.round(sv / sw)); } return out; };

  // ctx に w×h で描く。prog 0..1 = 線が引かれていく進み
  var grain = null; function grainC() { if (grain) return grain; grain = wc.canvas(256, 256); var g = grain.getContext('2d'), d = g.createImageData(256, 256), i; for (i = 0; i < 65536; i++) { var v = 205 + 50 * K.hash(i, 7, 7); d.data[i * 4] = v; d.data[i * 4 + 1] = v; d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; } g.putImageData(d, 0, 0); return grain; }
  Al.paint = function (ctx, w, h, o) {
    var th = K.THEMES[o.theme], P = th.pal, art = o.art, i, n, g, buf = wc.canvas(w, h), x = buf.getContext('2d');
    g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, P.top); g.addColorStop(0.46, P.mid); g.addColorStop(0.95, P.bot); x.fillStyle = g; x.fillRect(0, 0, w, h);
    var r = wc.rng(7); for (i = 0; i < 16; i++) wc.blob(x, r() * w, r() * h * 0.5, w * (0.06 + r() * 0.1), h * (0.04 + r() * 0.06), { c: P.cloud, a: 0.16, n: 4, r: r, v: 0.4 });
    if (th.sun && th.sun[2] > 0) { var sx = th.sun[0] / 960 * w, sy = th.sun[1] / 540 * h, sr = th.sun[2] / 540 * h; g = x.createRadialGradient(sx, sy, 0, sx, sy, sr * 4); g.addColorStop(0, wc.rgba(P.sun, 0.8)); g.addColorStop(1, wc.rgba(P.sun, 0)); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = P.sun; x.beginPath(); x.arc(sx, sy, sr, 0, 7); x.fill(); }
    if (th.fx === 1) { x.strokeStyle = 'rgba(225,235,255,0.6)'; x.lineWidth = Math.max(0.7, h / 330); for (i = 0; i < 60; i++) { var a0 = K.hash(i, 1, 1) * 6.28; x.globalAlpha = 0.25 + 0.6 * K.hash(i, 4, 1); x.beginPath(); x.arc(w * 0.44, h * 0.26, h * (0.03 + i * 0.016), a0, a0 + 0.5 + K.hash(i, 2, 1) * 2.2); x.stroke(); } x.globalAlpha = 1; }
    if (th.fx === 4) { x.fillStyle = '#fff'; for (i = 0; i < 90; i++) { x.globalAlpha = 0.3 + 0.6 * K.hash(i, 3, 2); x.fillRect(K.hash(i, 1, 2) * w, K.hash(i, 2, 2) * h * 0.7, 1.4, 1.4); } x.globalAlpha = 1; g = x.createRadialGradient(w * 0.24, h * 0.24, h * 0.01, w * 0.26, h * 0.27, h * 0.1); g.addColorStop(0, '#cfe4f6'); g.addColorStop(0.5, '#3f78b8'); g.addColorStop(1, '#14294e'); x.fillStyle = g; x.beginPath(); x.arc(w * 0.26, h * 0.27, h * 0.1, 0, 7); x.fill(); }
    if (art) art.forEach(function (l, k) { x.globalAlpha = [0.72, 0.86, 0.96][k]; var lw = h * 1280 / 540, off = k * lw * 0.21; for (var q = -off; q < w; q += lw) x.drawImage(l, q, 0, lw, h); }); x.globalAlpha = 1;
    // 自分の線
    var tr = o.trail; if (tr && tr.length) {
      n = tr.length; var mx = w * 0.07, X = function (i) { return mx + (w - 2 * mx) * i / (n - 1); }, Y = function (v) { return h * 0.16 + (v - 60) / 436 * h * 0.62; }, last = Math.max(2, Math.round((o.prog == null ? 1 : o.prog) * n)), seg = [], segs = [];
      for (i = 0; i < last; i++) { if (tr[i] < 0) { if (seg.length > 1) segs.push(seg); seg = []; } else seg.push([X(i), Y(tr[i])]); } if (seg.length > 1) segs.push(seg);
      segs.forEach(function (s) {
        if (th.ground !== 3) for (var kk = 0; kk < 7; kk++) { x.fillStyle = wc.rgba(wc.mix(P.g1, P.g2, kk / 6), 0.34); x.beginPath(); x.moveTo(s[0][0], s[0][1]); s.forEach(function (p) { x.lineTo(p[0], p[1]); }); for (i = s.length - 1; i >= 0; i--) x.lineTo(s[i][0], s[i][1] + h * (0.045 + 0.026 * kk + 0.02 * K.hash(Math.floor(i / 3), kk, 5))); x.closePath(); x.fill(); }
        x.lineJoin = 'round'; x.lineCap = 'round'; x.strokeStyle = th.dark > 0.5 && th.fx ? '#fdf3dc' : (th.lineCol || P.ink); x.lineWidth = h / 72; x.beginPath(); s.forEach(function (p, k) { if (k) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.stroke(); x.strokeStyle = th.lineHi || 'rgba(255,255,255,0.3)'; x.lineWidth = h / 360; x.stroke();
      });
      if (o.prog != null && o.prog < 1) { var lp = seg[seg.length - 1]; if (lp) { x.fillStyle = '#d8402c'; x.beginPath(); x.arc(lp[0], lp[1], h / 44, 0, 7); x.fill(); } }
      (o.lights || []).forEach(function (q) { var px = mx + (w - 2 * mx) * q[0]; if (px > X(last - 1)) return; var py = Y(q[1]); g = x.createRadialGradient(px, py, 0, px, py, h / 20); g.addColorStop(0, 'rgba(255,226,130,0.95)'); g.addColorStop(1, 'rgba(255,210,90,0)'); x.fillStyle = g; x.fillRect(px - h / 20, py - h / 20, h / 10, h / 10); x.fillStyle = '#fff3c4'; x.beginPath(); x.arc(px, py, h / 110, 0, 7); x.fill(); });
    }
    x.globalCompositeOperation = 'multiply'; x.globalAlpha = 0.55; x.fillStyle = x.createPattern(grainC(), 'repeat'); x.fillRect(0, 0, w, h); x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; x.drawImage(mask(w, h, (o.theme || '').length), 0, 0);
    ctx.drawImage(buf, 0, 0);
  };

  // 遊びの画面と同じ水彩で、一枚の絵を描く。prog に合わせて、色が線を追いかけて広がる
  Al.paintGL = function (ctx, w, h, o) {
    var S = K.Scene, G = K.gl, art = K.themeArt(o.theme), th = K.THEMES[o.theme]; if (!G.ok || !art || !art.ready || !G.has(o.theme)) return false;
    var tr = o.trail, n = tr.length, nowX = -20 + 1010 * o.prog, x0 = 20, x1 = 940, fx = S.begin2d(), i, last = 350, hs = [];
    for (i = 0; i < n; i++) { if (tr[i] >= 0) last = tr[i]; hs.push(150 + (last - 60) / 436 * 250); }
    function at(x) { var f = K.clamp((x - x0) / (x1 - x0), 0, 1) * (n - 1), k = Math.min(n - 2, Math.floor(f)); return hs[k] + (hs[k + 1] - hs[k]) * (f - k); }
    function hole(x) { var k = Math.round(K.clamp((x - x0) / (x1 - x0), 0, 1) * (n - 1)); return tr[k] < 0; }
    var tip = Math.min(960, nowX - 6), p, seg = [], segs = []; for (p = -4; p <= tip; p += 4) { if (hole(p)) { if (seg.length > 1) segs.push(seg); seg = []; } else seg.push([p, at(p)]); } if (seg.length > 1) segs.push(seg);
    if (art.props.length) for (i = 0; i < 5; i++) { p = 120 + i * 180 + K.hash(i, 3, 12) * 70; if (p < tip - 60 && !hole(p)) { var q = art.props[i % art.props.length], sp = q.s[i % q.s.length], gr = K.smooth((tip - 60 - p) / 90); fx.save(); fx.translate(p, at(p) + 2); fx.scale(gr, gr); fx.drawImage(sp.c, -sp.ax, -sp.ay, sp.w, sp.h); fx.restore(); } }
    fx.lineJoin = 'round'; fx.lineCap = 'round'; segs.forEach(function (s) { fx.strokeStyle = th.lineCol || th.pal.ink; fx.lineWidth = th.lineW || 6; fx.beginPath(); s.forEach(function (a, k) { if (k) fx.lineTo(a[0], a[1]); else fx.moveTo(a[0], a[1]); }); fx.stroke(); fx.strokeStyle = th.lineHi || 'rgba(255,255,255,0.3)'; fx.lineWidth = 1; fx.stroke(); });
    if (art.flora.length) for (i = 0; i < 44; i++) { p = 14 + i * 22 + K.hash(i, 5, 12) * 14; if (p > tip - 20 || hole(p) || K.hash(i, 6, 12) > (th.dense == null ? 0.82 : th.dense)) continue; var fl = art.flora[Math.floor(K.hash(i, 7, 12) * art.flora.length)], s2 = fl.s[i % fl.s.length], g2 = 0.9 * K.smooth((tip - 20 - p) / 50); fx.save(); fx.translate(p, at(p) + 2); fx.scale(g2, g2); fx.drawImage(s2.c, -s2.ax, -s2.ay, s2.w, s2.h); fx.restore(); }
    var c2a = o.stage && o.stage.ch === 2 && K.Ch2fx && K.Ch2fx.bubble;
    (o.lights || []).forEach(function (a) { p = x0 + (x1 - x0) * a[0]; if (p > tip) return; var y = 150 + (a[1] - 60) / 436 * 250; if (c2a) { K.Ch2fx.bubble(fx, p, y, 11); return; } fx.drawImage(S.star('on'), p - 12, y - 12, 24, 24); S.glow(p, y, 30, th.light || '#ffce5a', 0.6); });
    if (o.prog >= 1) { var ex = 872, ey = at(ex); if (c2a) { fx.save(); K.Ch2fx.pencil(fx); } K.actor.michi(fx, ex, ey, { t: o.t, phase: 0, u: 100, still: true, wave: true, smile: true, scale: 1.2, scarf: o.stage ? +o.stage.id >= 6 : !!K.save.scarf, dir: -1 }); if (c2a) fx.restore(); }
    if (o.prog < 1) { fx.fillStyle = '#dc3d28'; fx.beginPath(); fx.arc(tip, at(tip), 9, 0, 7); fx.fill(); S.glow(tip, at(tip), 46, '#ff5a38', 0.6); }
    var ok = G.draw({ fg: S.fg, glow: S.gw, cam: 620, A: th, time: o.t, boil: Math.floor(o.t * 8), view: [480, 270, 1], nowX: nowX, reveal: 1, sat: 1.04, animA: th.fx === 1 ? { star: 0.9 } : th.fx === 4 ? { star: -150 } : null, ground: function (x) { if (x > nowX) return null; return hole(x) ? -at(x) : at(x); } }); if (!ok) return false;
    var cw = G.cv.width, ch = G.cv.height, sh = cw * h / w; ctx.drawImage(G.cv, 0, Math.max(0, (ch - sh) * 0.62), cw, Math.min(ch, sh), 0, 0, w, h); return true;
  };
  // 画帖に残す（小さな絵）
  // 絵は保存しない（遊んでいる間だけ持つ）。読み直したあとは、画帖が保存した線の数字（best.tr・best.li）から描き直す
  var pics = {};
  Al.keep = function (id, cv) { try { var c = wc.canvas(376, 184); c.getContext('2d').drawImage(cv, 0, 0, 376, 184); pics[id] = c.toDataURL('image/jpeg', 0.82); } catch (e) { /* 写せなければ、線から描き直す */ } };
  Al.load = function (id) { return pics[id] || null; };
  // 面えらびの小さな絵（少しずつ作る）
  var queue = [], busy = false;
  function pump() { if (!queue.length) { busy = false; return; } queue.shift()(); setTimeout(pump, 12); }
  Al.thumb = function (id, cb) {
    if (thumbs[id]) { cb(thumbs[id]); return; } var th = K.THEMES[id], full = K.themeArt(id); if (full && full.ready) { thumbs[id] = full.layers.map(function (l) { var c = wc.canvas(512, 216); c.getContext('2d').drawImage(l, 0, 0, 512, 216); return c; }); cb(thumbs[id]); return; }
    var ls = []; ['far', 'mid', 'near'].forEach(function (nm, li) { queue.push(function () { if (thumbs[id]) return; var c = wc.canvas(512, 216), x = c.getContext('2d'); x.scale(0.4, 0.4); if (th[nm]) th[nm](x, 1280, 540, wc.rng(li * 17 + 3)); ls[li] = c; if (li === 2) { thumbs[id] = ls; } }); });
    queue.push(function () { if (thumbs[id]) cb(thumbs[id]); }); if (!busy) { busy = true; setTimeout(pump, 0); }
  };
  // 鉛筆の下絵（まだ着いていない面）
  Al.blank = function (ctx, w, h) { ctx.fillStyle = 'rgba(246,239,221,1)'; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = 'rgba(120,160,205,0.28)'; ctx.lineWidth = 1; for (var i = 1; i < 14; i++) { ctx.beginPath(); ctx.moveTo(i * w / 14, 0); ctx.lineTo(i * w / 14, h); ctx.stroke(); if (i < 8) { ctx.beginPath(); ctx.moveTo(0, i * h / 8); ctx.lineTo(w, i * h / 8); ctx.stroke(); } } };
})(typeof window !== 'undefined' ? window : globalThis);
