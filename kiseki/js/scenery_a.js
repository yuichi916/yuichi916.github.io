// 景色の動くもの・よみがえる軌跡（一夜〜五夜）
// 絵の具の筆はこのファイルの shape / ell / limb / line。PEN が真の間は、同じ形を鉛筆の下絵で描く（弦の右側）
(function (root) {
  'use strict';
  var K = root.K, C = K.C, wc = K.wc, T = wc.T, NX = C.NOW_X, P2 = Math.PI * 2, lerp = K.lerp, clamp = K.clamp, hash = K.hash;
  var SC = K.SCENERY = K.SCENERY || {}, RV = K.REVIVE = K.REVIVE || {}, RD = K.REVIVE_DUR = K.REVIVE_DUR || {};
  var INK = 'rgba(60,44,48,0.8)', PCOL = '#5b5b6e', PEN = false, PAPER = 'rgba(246,239,221,0.62)';
  function sm(t, a, b) { return K.smooth((t - a) / (b - a)); }
  function win(t, a, b, c, d) { return sm(t, a, b) * (1 - sm(t, c, d)); }
  function mod(a, n) { return ((a % n) + n) % n; }
  function sin(a) { return Math.sin(a); }

  // ======== 筆 ========
  // 絵の具のむら（くり返しの模様）
  var pat = null;
  function tex() {
    if (pat) return pat; var n = 192, c = wc.canvas(n, n), x = c.getContext('2d'), r = wc.rng(77), i, k;
    var off = [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n], [n, n], [-n, -n], [n, -n], [-n, n]];
    for (i = 0; i < 46; i++) {
      var px = r() * n, py = r() * n, R = 10 + r() * 34, dk = r() < 0.5, col = dk ? '40,28,52,' : '255,248,232,', lay = [], j; for (j = 0; j < 4; j++) lay.push(wc.deform(wc.blobPts(px, py, R, R * (0.5 + r() * 0.5), 9, r, 0.6), r, 0.42, 3));
      for (k = 0; k < 9; k++) { x.save(); x.translate(off[k][0], off[k][1]); for (j = 0; j < 4; j++) { poly(x, lay[j]); x.fillStyle = 'rgba(' + col + (dk ? 0.034 : 0.042) + ')'; x.fill(); } poly(x, lay[0]); x.strokeStyle = 'rgba(' + col + '0.07)'; x.lineWidth = 1.2; x.stroke(); x.restore(); }
    }
    for (i = 0; i < 700; i++) { x.fillStyle = r() < 0.5 ? 'rgba(40,28,52,0.1)' : 'rgba(255,248,232,0.12)'; x.fillRect(r() * n, r() * n, 1.2, 1.2); }
    return (pat = x.createPattern(c, 'repeat'));
  }
  function path(x, p, closed) {
    var n = p.length, i, m = closed ? n : n - 1; x.beginPath(); x.moveTo(p[0][0], p[0][1]);
    for (i = 0; i < m; i++) {
      var a = closed ? p[(i - 1 + n) % n] : p[Math.max(0, i - 1)], b = p[i], c = p[(i + 1) % n], d = closed ? p[(i + 2) % n] : p[Math.min(n - 1, i + 2)];
      x.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
    }
    if (closed) x.closePath();
  }
  function poly(x, p, open) { x.beginPath(); x.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) x.lineTo(p[i][0], p[i][1]); if (!open) x.closePath(); }
  // 塗る: 地の色、むら、ふちの濃い線。dbl の中では、先に全部の輪郭、次に全部の面（部品の継ぎ目に線が出ない）
  var PASS = 0, PLAIN = false;
  function paint(x, col, ink, lw) {
    if (PEN) { x.fillStyle = PAPER; x.fill(); if (ink !== 0) { x.strokeStyle = PCOL; x.lineWidth = 1.2; x.stroke(); } return; }
    if (PASS === 1) { if (ink !== 0) { x.strokeStyle = ink || INK; x.lineWidth = (lw || 1.2) * 2.1; x.stroke(); } return; }
    x.fillStyle = col; x.fill(); if (!PLAIN) { x.fillStyle = tex(); x.fill(); }
    if (ink !== 0) { if (PASS === 2) { x.globalAlpha *= 0.24; x.strokeStyle = ink || INK; x.lineWidth = 0.9; x.stroke(); x.globalAlpha /= 0.24; } else { x.strokeStyle = ink || INK; x.lineWidth = lw || 1.3; x.stroke(); } }
  }
  function dbl(x, f) { if (PEN) { f(); return; } PASS = 1; f(); PASS = 2; f(); PASS = 0; }
  function shape(x, p, col, ink, lw) { path(x, p, true); paint(x, col, ink, lw); }
  function flat(x, p, col, ink, lw) { poly(x, p); paint(x, col, ink, lw); }
  function ell(x, cx, cy, rx, ry, rot, col, ink, lw) { x.beginPath(); x.ellipse(cx, cy, rx, ry, rot || 0, 0, 7); paint(x, col, ink, lw); }
  function line(x, p, w, col) { if (PASS === 1) return; path(x, p, false); x.strokeStyle = PEN ? PCOL : col || INK; x.lineWidth = PEN ? Math.min(1.1, w) : w; x.stroke(); }
  function dot(x, cx, cy, r, col) { if (PASS === 1) return; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = PEN ? PCOL : col; x.fill(); }
  // 太さの変わる手足
  function limb(x, p, w, col, ink, lw) {
    var n = p.length, L = [], Rr = [], i;
    for (i = 0; i < n; i++) { var a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = w[i] * 0.5; L.push([p[i][0] - dy / l * h, p[i][1] + dx / l * h]); Rr.push([p[i][0] + dy / l * h, p[i][1] - dx / l * h]); if (i === n - 1) L.push([p[i][0] + dx / l * h * 0.8, p[i][1] + dy / l * h * 0.8]); }
    shape(x, L.concat(Rr.reverse()), col, ink, lw);
  }
  // 二つの骨の関節。dir: +1 で右（前）へ曲がる
  function ik(ax, ay, bx, by, l1, l2, dir) { var dx = bx - ax, dy = by - ay, d = clamp(Math.hypot(dx, dy), 0.01, l1 + l2 - 0.02), a = Math.atan2(dy, dx), q = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)); return [ax + Math.cos(a - dir * q) * l1, ay + Math.sin(a - dir * q) * l1]; }
  // 足の運び（その場）: ph 0..1, duty 接地の割合, S 歩幅, L 上げる高さ
  function foot(ph, duty, S, L) { var q = mod(ph, 1); if (q < duty) return [S * (0.5 - q / duty), 0]; var s = (q - duty) / (1 - duty); return [S * (s * s * (3 - 2 * s) - 0.5), -L * sin(Math.PI * s)]; }

  // ======== こまの絵（一度だけ描いて使い回す） ========
  function Spr(n, w, h, ax, ay, draw, sc) { return { n: n, w: w, h: h, ax: ax, ay: ay, draw: draw, sc: sc || 2, c: [], p: [] }; }
  function img(s, i) {
    i = mod(Math.floor(i), s.n); var L = PEN ? s.p : s.c; if (L[i]) return L[i];
    var c = wc.canvas(s.w * s.sc, s.h * s.sc), x = c.getContext('2d'); x.scale(s.sc, s.sc); x.translate(s.ax, s.ay); x.lineJoin = 'round'; x.lineCap = 'round'; dbl(x, function () { s.draw(x, i / s.n, i, wc.rng(i * 31 + 7)); }); return (L[i] = c);
  }
  function put(x, s, i, px, py, k, flip, rot, kx) {
    var m = img(s, i); if (k == null) k = 1; if (!rot) { if (!flip) x.drawImage(m, px - s.ax * k, py - s.ay * k, s.w * k, s.h * k); else { x.save(); x.translate(px, py); x.scale(-k, k); x.drawImage(m, -s.ax, -s.ay, s.w, s.h); x.restore(); } return; }
    x.save(); x.translate(px, py); x.rotate(rot); x.scale(flip ? -k : k, k); x.drawImage(m, -s.ax, -s.ay, s.w, s.h); x.restore();
  }
  // 面ごとの下ごしらえ（1 コマに 1 つずつ）
  var Q = {};
  function pump(id) { var q = Q[id]; if (q && q.length) q.shift()(); }
  function mkPrep(id) { return function (ms) { var q = Q[id], t0 = performance.now(); while (q && q.length && performance.now() - t0 < ms) q.shift()(); return !!(q && q.length); }; }
  function warm(s) { return s.c.length || s._w ? [] : (s._w = 1, range(s.n).map(function (i) { return function () { img(s, i); }; })); }
  function range(n) { var a = [], i; for (i = 0; i < n; i++) a.push(i); return a; }

  // ======== 画面の道具 ========
  var TR = [], N0 = 73;
  function scan(sim) { var cam = sim.penX(), i, v; for (i = 0; i < N0; i++) { v = sim.trailAt(cam - NX - 20 + i * 10); TR[i] = v == null ? 600 : v; } }
  function yl(x) { var f = clamp((x + 20) / 10, 0, N0 - 1.001), i = Math.floor(f); return TR[i] + (TR[i + 1] - TR[i]) * (f - i); }
  // 線より上だけに描く
  function above(c) { c.beginPath(); c.moveTo(-60, -60); c.lineTo(NX + 12, -60); for (var i = N0 - 1; i >= 0; i--) c.lineTo(i * 10 - 20, TR[i] + 1); c.lineTo(-60, TR[0] + 1); c.closePath(); c.clip(); }
  function both(ctx, S, f) { S.both(ctx, function (c) { above(c); c.lineJoin = 'round'; c.lineCap = 'round'; f(c, false); }, function (c) { PEN = true; f(c, true); PEN = false; }); }
  function past(ctx, S, f) { ctx.save(); S.clipPast(ctx); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; f(ctx); ctx.restore(); }
  function tintAll(ctx, col, a) { if (a <= 0.004) return; ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(-60, -60, NX + 60, C.H + 120); ctx.restore(); }
  function seen(x, pen, m) { return pen ? x > NX - m && x < C.W + m : x < NX + m && x > -m; }
  // 線のすぐ奥の丘の高さ。線の高さを見て、いつも少しだけ顔を出す
  var BS = { sim: null, y: 300, t: 0 };
  function base(sim, clock, lo, hi, up) { var a = TR.slice(8, 67).sort(function (p, q) { return p - q; }), y = clamp(a[24] - up, lo, hi), dt = clock - BS.t; if (BS.sim !== sim || dt < 0 || dt > 0.6) { BS.sim = sim; BS.y = y; } else BS.y += (y - BS.y) * (1 - Math.exp(-dt * 0.75)); BS.t = clock; return BS.y; }
  // 丘の帯
  function Strip(o) { o.H = o.H || 250; o.top = o.top || 76; return o; }
  function stripJobs(st) {
    return [function () { if (st.c) return; var s = 1.25, c = wc.canvas(1280 * s, st.H * s), x = c.getContext('2d'); x.scale(s, s); st.x = x; st.R = wc.ridge(1280, 10, st.top, st.oct, st.seed); wc.hill(x, st.R, st.H, Object.assign({ r: wc.rng(st.seed) }, st.hill)); st.c = c; }]
      .concat((st.props || []).map(function (p, i) { return function () { wc.put(st.x, 1280, p[0], p[1], i + st.seed, function (c, q) { c.translate(0, wc.yAt(st.R, p[0]) + (p[3] == null ? 4 : p[3])); p[2](c, q); }); }; }))
      .concat([function () { var x = st.x, g; x.globalCompositeOperation = 'destination-out'; g = x.createLinearGradient(0, st.H - 110, 0, st.H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = g; x.fillRect(-80, st.H - 110, 1500, 120); x.globalCompositeOperation = 'source-over'; }]);
  }
  function ridge(st, sx, cam) { if (!st.R) return 0; var u = mod(sx + cam * st.par, 1280) / 10, i = Math.min(127, Math.floor(u)), f = u - i; return st.R[i][1] + (st.R[i + 1][1] - st.R[i][1]) * f - st.top; }
  function drawStrip(c, st, cam, y, pen) {
    if (!st.c) return; var i, off = mod(cam * st.par, 1280);
    if (pen) { c.beginPath(); for (i = NX - 10; i <= C.W + 10; i += 14) { var yy = y + ridge(st, i, cam); if (i < NX) c.moveTo(i, yy); else c.lineTo(i, yy); } c.stroke(); return; }
    c.drawImage(st.c, -off, y - st.top, 1280, st.H); if (1280 - off < NX + 20) c.drawImage(st.c, 1280 - off, y - st.top, 1280, st.H);
  }
  // 手前を横切るもの: gap おきに並ぶ（世界の座標 × par）
  function rows(cam, gap, par, seed, hw, f) { var s = cam * par, k0 = Math.floor((s - NX - hw) / gap) - 1, k1 = Math.ceil((s + hw) / gap) + 1, k; for (k = k0; k <= k1; k++) { var px = NX - s + k * gap + (hash(k, seed, 5) - 0.5) * gap * 0.5; if (px > -hw && px < NX + hw) f(px, k); } }

  // ======== 生きもの（足もとが 0,0、右向き） ========
  // 四つ足。o: h 肩の高さ, L 胴の長さ, leg 脚の比, ph, run, col, dk, neck:[角, 長さ], head:[角, 長さ], still, gz 草を食む 0..1, ex 飾り
  function quad(x, o) {
    var h = o.h, L = o.L * h, ph = o.ph || 0, run = o.run || 0, leg = o.leg || 0.56, dk = o.dk || '#5a4740', col = o.col, wd = o.wd || 1, ink = o.ink, lw = o.lw || 1.2;
    var bob = o.still ? 0 : run ? sin(ph * P2 + 0.5) * h * 0.07 : sin(ph * P2 * 2) * h * 0.012, pit = run * sin(ph * P2 + 2.2) * 0.1;
    var hx = -L * 0.38, sx = L * 0.34, jy = -h * (leg + 0.06) + bob, S = h * (run ? 0.95 : 0.36), lift = h * (run ? 0.26 : 0.1), du = run ? 0.32 : 0.62, l = h * (leg + 0.06) * (run ? 0.58 : 0.515);
    function lg(off, fx, fy, c, hind) { var f = o.still ? [hind ? -h * 0.03 : h * 0.02, 0] : foot(ph + off, du, S, lift), bx = fx + f[0], by = f[1], k = ik(fx, fy, bx, by, l, l, hind ? -1 : 1), w = h * 0.1 * wd; limb(x, [[fx, fy - h * 0.06], k, [bx, by]], [w * 2.1, w * 1.05, w * 0.72], c, ink, lw); dot(x, bx + h * 0.02, by - h * 0.02, w * 0.42, '#2e2426'); }
    var G = run ? [0, 0.12, 0.52, 0.64] : [0, 0.5, 0.25, 0.75];
    lg(G[1], hx + L * 0.05, jy + pit * -hx, dk, true); lg(G[3], sx + L * 0.05, jy - pit * sx, dk, false);
    x.save(); x.translate(0, bob); x.rotate(pit);
    if (o.tail) o.tail(x, -L * 0.5, -h * 0.84, h, ph);
    var b = o.belly || 0.5; shape(x, [[-L * 0.53, -h * 0.78], [-L * 0.43, -h * 0.97], [-L * 0.1, -h * 0.93], [L * 0.16, -h * 0.97], [L * 0.36, -h * 1.0], [L * 0.5, -h * 0.84], [L * 0.46, -h * 0.64], [L * 0.28, -h * b], [-L * 0.05, -h * (b - 0.03)], [-L * 0.3, -h * (b + 0.05)], [-L * 0.48, -h * 0.6]], col, ink, lw);
    if (o.mark) o.mark(x, L, h);
    x.restore();
    lg(G[0], hx, jy + pit * -hx, col, true); lg(G[2], sx, jy - pit * sx, col, false);
    x.save(); x.translate(0, bob); x.rotate(pit);
    var gz = o.gz || 0, na = lerp(o.neck[0], 0.75, gz) + (run ? sin(ph * P2) * 0.1 : sin(ph * P2 * 2) * 0.03), nx0 = L * 0.36, ny0 = -h * 0.84, nx = nx0 + Math.cos(na) * o.neck[1] * h, ny = ny0 + sin(na) * o.neck[1] * h, ha = lerp(o.head[0], 1.2, gz * 0.8), hl = o.head[1] * h, nw = (o.nw || 1) * h;
    limb(x, [[nx0 - L * 0.08, ny0 + h * 0.02], [(nx0 + nx) / 2 + sin(na) * h * 0.03, (ny0 + ny) / 2], [nx, ny]], [nw * 0.34, nw * 0.24, nw * 0.17], col, ink, lw);
    if (o.mane) o.mane(x, nx0, ny0, nx, ny, h);
    var ex = nx + Math.cos(ha) * hl, ey = ny + sin(ha) * hl; limb(x, [[nx - Math.cos(ha) * h * 0.05, ny - sin(ha) * h * 0.05], [lerp(nx, ex, 0.45), lerp(ny, ey, 0.45)], [ex, ey]], [nw * 0.18, nw * 0.17, nw * 0.09], col, ink, lw);
    if (o.ex) o.ex(x, nx, ny, ha, h, ex, ey); dot(x, lerp(nx, ex, 0.36) + sin(ha) * h * 0.02, lerp(ny, ey, 0.36) - h * 0.03, Math.max(0.8, h * 0.026), '#241c20');
    x.restore();
  }
  function ears(x, nx, ny, a, len, w, col) { limb(x, [[nx - 1, ny - w], [nx - len * 0.35, ny - len * 0.6], [nx - len * 0.5, ny - len]], [w * 1.1, w, w * 0.2], col, undefined, 1); limb(x, [[nx + w * 0.8, ny - w], [nx + len * 0.0, ny - len * 0.6], [nx + len * 0.02, ny - len * 1.02]], [w * 1.1, w, w * 0.2], col, undefined, 1); }
  function horse(x, ph, run, col, dk, h) {
    quad(x, { h: h, L: 1.12, leg: 0.58, ph: ph, run: run, col: col, dk: dk, neck: [-0.82, 0.46], head: [0.62, 0.36], lw: 1.1,
      tail: function (c, tx, ty, H, p) { limb(c, [[tx + 2, ty], [tx - H * 0.22, ty + H * (0.02 + 0.06 * sin(p * P2))], [tx - H * 0.46, ty + H * (0.22 - run * 0.16 + 0.06 * sin(p * P2 + 1))]], [H * 0.06, H * 0.13, H * 0.02], '#3b2c2c', 0); },
      mane: function (c, x0, y0, x1, y1, H) { limb(c, [[x0 - H * 0.12, y0 - H * 0.14], [(x0 + x1) / 2 - H * 0.12, (y0 + y1) / 2 - H * 0.07], [x1 - H * 0.02, y1 - H * 0.1]], [H * 0.05, H * 0.13, H * 0.05], '#3b2c2c', 0); },
      ex: function (c, nx, ny, a, H) { ears(c, nx, ny, 0, H * 0.14, H * 0.05, col); } });
  }
  function donkey(x, ph, run, h) {
    quad(x, { h: h, L: 1.1, leg: 0.55, ph: ph, run: run, wd: 1.15, col: '#9a8d86', dk: '#776a66', neck: [-0.72, 0.4], head: [0.6, 0.4], nw: 1.05,
      tail: function (c, tx, ty, H, p) { line(c, [[tx, ty + H * 0.06], [tx - H * 0.12, ty + H * 0.22], [tx - H * 0.14 + H * 0.04 * sin(p * P2), ty + H * 0.42]], H * 0.045, '#776a66'); dot(c, tx - H * 0.14 + H * 0.04 * sin(p * P2), ty + H * 0.46, H * 0.05, '#4a3c3c'); },
      mane: function (c, x0, y0, x1, y1, H) { limb(c, [[x0 - H * 0.1, y0 - H * 0.12], [(x0 + x1) / 2 - H * 0.1, (y0 + y1) / 2 - H * 0.06], [x1 - H * 0.02, y1 - H * 0.08]], [H * 0.04, H * 0.09, H * 0.04], '#4a3c3c', 0); },
      ex: function (c, nx, ny, a, H, ex, ey) { ell(c, ex - H * 0.03, ey, H * 0.075, H * 0.06, a, '#efe6d6', 0); limb(c, [[nx - H * 0.03, ny - H * 0.05], [nx - H * 0.14, ny - H * 0.2], [nx - H * 0.18, ny - H * 0.36]], [H * 0.07, H * 0.1, H * 0.02], '#9a8d86'); limb(c, [[nx + H * 0.03, ny - H * 0.06], [nx - H * 0.0, ny - H * 0.22], [nx + H * 0.0, ny - H * 0.38]], [H * 0.07, H * 0.1, H * 0.02], '#8a7d77'); line(c, [[ex - H * 0.12, ey - H * 0.12], [ex - H * 0.14, ey + H * 0.06]], H * 0.025, '#8a3c2c'); } });
  }
  function deer(x, o) {
    quad(x, { h: o.h, L: 0.98, leg: 0.6, ph: o.ph || 0, run: o.run || 0, still: o.still, gz: o.gz, wd: 0.82, col: o.col || '#a9724a', dk: '#7d5238', neck: [-1.05, 0.46], head: [0.42, 0.3], nw: 0.86,
      tail: function (c, tx, ty, H) { ell(c, tx - H * 0.0, ty + H * 0.05, H * 0.07, H * 0.11, 0.3, '#f4e7d0', 0); },
      mark: o.fawn ? function (c, L, H) { for (var i = 0; i < 8; i++) dot(c, -L * 0.36 + (i % 4) * L * 0.2, -H * (0.84 - (i > 3 ? 0.12 : 0)), H * 0.025, 'rgba(255,244,222,0.9)'); } : null,
      ex: function (c, nx, ny, a, H, ex, ey) {
        ears(c, nx - H * 0.02, ny, 0, H * 0.16, H * 0.07, '#a9724a'); dot(c, ex, ey, H * 0.03, '#2a2022'); ell(c, lerp(nx, ex, 0.8), lerp(ny, ey, 0.8) + H * 0.03, H * 0.06, H * 0.035, a, 'rgba(250,238,216,0.85)', 0);
        if (o.horn) { [[0, 0], [H * 0.06, 0]].forEach(function (d, k) { var bx = nx - H * 0.01 + d[0], by = ny - H * 0.07, w = H * 0.032, hc = k ? '#8a6a4a' : '#6a4e38'; line(c, [[bx, by], [bx - H * 0.12, by - H * 0.2], [bx - H * 0.04, by - H * 0.46]], w, hc); line(c, [[bx - H * 0.03, by - H * 0.06], [bx + H * 0.1, by - H * 0.16]], w * 0.8, hc); line(c, [[bx - H * 0.11, by - H * 0.2], [bx + H * 0.04, by - H * 0.28]], w * 0.8, hc); line(c, [[bx - H * 0.1, by - H * 0.28], [bx - H * 0.2, by - H * 0.4]], w * 0.8, hc); }); }
      } });
  }
  function dog(x, ph, run, h, carry) {
    quad(x, { h: h, L: 1.2, leg: 0.52, ph: ph, run: run, still: !run && ph === 0, wd: 1.1, col: '#f0e2c8', dk: '#c9b596', neck: [-0.62, 0.3], head: [0.18, 0.4], nw: 1.1,
      tail: function (c, tx, ty, H, p) { limb(c, [[tx + H * 0.04, ty + H * 0.06], [tx - H * 0.16, ty - H * 0.16], [tx - H * 0.14 + H * 0.1 * sin(p * P2 * 2), ty - H * 0.42]], [H * 0.1, H * 0.08, H * 0.04], '#f0e2c8'); },
      mark: function (c, L, H) { shape(c, [[-L * 0.1, -H * 0.94], [L * 0.16, -H * 0.97], [L * 0.2, -H * 0.76], [L * 0.02, -H * 0.66], [-L * 0.14, -H * 0.76]], '#b0713f', 0); },
      ex: function (c, nx, ny, a, H, ex, ey) { ell(c, nx + H * 0.02, ny - H * 0.02, H * 0.12, H * 0.1, 0, '#b0713f', 0); shape(c, [[nx - H * 0.08, ny - H * 0.1], [nx - H * 0.2, ny + H * 0.02 - run * H * 0.1], [nx - H * 0.16, ny + H * 0.16 - run * H * 0.14], [nx - H * 0.02, ny + H * 0.04]], '#8f5730', undefined, 1); dot(c, ex + H * 0.03, ey - H * 0.02, H * 0.05, '#2a1f1c'); if (carry) carry(c, ex, ey, H); } });
  }
  function elephant(x, o) {
    var h = o.h, ph = o.ph || 0, c = o.c || '#948791', d = o.d || '#776b76', b = sin(ph * P2 * 2) * h * 0.012, sw = sin(ph * P2 + (o.k || 0)) * h * 0.05;
    function lg(off, fx, col) { var f = foot(ph + off, 0.66, h * 0.26, h * 0.06), k = ik(fx, -h * 0.5, fx + f[0], f[1] - h * 0.02, h * 0.26, h * 0.26, off === 0 || off === 0.5 ? -1 : 1); limb(x, [[fx, -h * 0.56 + b], [lerp(fx, k[0], 0.5), k[1]], [fx + f[0], f[1]]], [h * 0.27, h * 0.19, h * 0.18], col, undefined, 1.1); }
    lg(0.5, -h * 0.34, d); lg(0.75, h * 0.3, d);
    line(x, [[-h * 0.63, -h * 0.82 + b], [-h * 0.74, -h * 0.6], [-h * 0.7 + sw * 0.4, -h * 0.4]], h * 0.04, d);
    shape(x, [[-h * 0.66, -h * 0.6], [-h * 0.64, -h * 0.86], [-h * 0.46, -h * 1.03], [-h * 0.1, -h * 1.0], [h * 0.16, -h * 1.05], [h * 0.4, -h], [h * 0.5, -h * 0.8], [h * 0.46, -h * 0.56], [h * 0.26, -h * 0.42], [-h * 0.1, -h * 0.37], [-h * 0.42, -h * 0.42], [-h * 0.6, -h * 0.48]].map(function (p) { return [p[0], p[1] + b]; }), c, undefined, 1.1);
    lg(0, -h * 0.42, c); lg(0.25, h * 0.2, c);
    x.save(); x.translate(0, b);
    limb(x, [[h * 0.74, -h * 0.84], [h * 0.9, -h * 0.64], [h * 0.92 + sw, -h * 0.4], [h * 0.9 + sw * 1.8, -h * 0.18], [h * 0.99 + sw * 2.2, -h * 0.07]], [h * 0.24, h * 0.18, h * 0.13, h * 0.09, h * 0.06], c, undefined, 1.1);
    shape(x, [[h * 0.36, -h * 0.98], [h * 0.5, -h * 1.12], [h * 0.68, -h * 1.12], [h * 0.82, -h], [h * 0.86, -h * 0.82], [h * 0.78, -h * 0.64], [h * 0.64, -h * 0.58], [h * 0.5, -h * 0.6], [h * 0.4, -h * 0.74]], c, undefined, 1.1);
    if (!o.calf) limb(x, [[h * 0.72, -h * 0.64], [h * 0.86, -h * 0.55], [h * 1.06, -h * 0.6]], [h * 0.06, h * 0.05, h * 0.012], '#f3e8d0', undefined, 1);
    var e = 1 + 0.06 * sin(ph * P2 * 2 + 1); shape(x, [[h * 0.4, -h], [h * 0.56 * e, -h * 0.96], [h * 0.58 * e, -h * 0.72], [h * 0.46, -h * 0.46], [h * 0.3, -h * 0.56], [h * 0.24, -h * 0.82]], d, undefined, 1.1);
    dot(x, h * 0.7, -h * 0.88, Math.max(0.8, h * 0.024), '#221a20'); x.restore();
  }
  function giraffe(x, o) {
    quad(x, { h: o.h, L: 0.86, leg: 0.64, ph: o.ph, wd: 0.82, belly: 0.56, col: '#d8ab6c', dk: '#b0834e', neck: [-1.22 + 0.06 * sin(o.ph * P2), 1.0], head: [0.4, 0.24], nw: 0.74, lw: 1,
      tail: function (c, tx, ty, H) { line(c, [[tx, ty + H * 0.06], [tx - H * 0.06, ty + H * 0.3]], H * 0.03, '#8a6038'); dot(c, tx - H * 0.06, ty + H * 0.34, H * 0.04, '#4a3424'); },
      mark: function (c, L, H) { for (var i = 0; i < 13; i++) ell(c, -L * 0.42 + hash(i, 3, 9) * L * 0.84, -H * (0.6 + hash(i, 4, 9) * 0.34), H * 0.05, H * 0.04, hash(i, 5, 9) * 3, 'rgba(128,78,40,0.8)', 0); },
      mane: function (c, x0, y0, x1, y1, H) { for (var i = 0; i < 9; i++) { var f = 0.1 + i * 0.1; ell(c, lerp(x0, x1, f) + (hash(i, 6, 9) - 0.5) * H * 0.07, lerp(y0, y1, f), H * 0.036, H * 0.04, 0, 'rgba(128,78,40,0.8)', 0); } },
      ex: function (c, nx, ny, a, H) { line(c, [[nx, ny - H * 0.06], [nx - H * 0.01, ny - H * 0.16]], H * 0.03, '#8a6038'); line(c, [[nx + H * 0.05, ny - H * 0.06], [nx + H * 0.06, ny - H * 0.16]], H * 0.03, '#8a6038'); dot(c, nx - H * 0.01, ny - H * 0.17, H * 0.025, '#4a3424'); dot(c, nx + H * 0.06, ny - H * 0.17, H * 0.025, '#4a3424'); limb(c, [[nx - H * 0.03, ny - H * 0.02], [nx - H * 0.14, ny - H * 0.05]], [H * 0.06, H * 0.02], '#d8ab6c', undefined, 0.9); } });
  }
  function sheep(x, ph, gz) {
    [0.5, 0.75].forEach(function (o, i) { var f = foot(ph + o, 0.62, 5, 2); line(x, [[-5 + i * 10, -7], [-5 + i * 10 + f[0], f[1]]], 1.8, '#4a3e3c'); });
    shape(x, [[-11, -10], [-9, -16], [-4, -18], [1, -17.4], [6, -18], [10, -14], [10.5, -9], [6, -6], [0, -6.6], [-6, -5.6], [-10, -7]], '#f3ead6', 'rgba(110,92,80,0.8)', 1);
    line(x, [[-6, -14], [-3, -12.6], [0, -14], [3, -12.6], [6, -14]], 0.8, 'rgba(150,132,112,0.7)');
    [0, 0.25].forEach(function (o, i) { var f = foot(ph + o, 0.62, 5, 2); line(x, [[-6 + i * 10, -7], [-6 + i * 10 + f[0], f[1]]], 1.8, '#5c4e4a'); });
    var hy = lerp(-15, -6, gz || 0); limb(x, [[9, -13], [13, hy], [17, hy + 2.4]], [5, 5.4, 3], '#574a48', 'rgba(50,40,40,0.7)', 0.9);
  }
  // 鳥。s 大きさ, f 羽ばたき -1..1
  function bird(x, o) {
    var s = o.s, f = o.f, nk = o.neck || 0, lg = o.leg || 0, sp = o.span || 1, ink = o.ink, lw = o.lw || 1;
    function wing(col, k, dx) { var ty = -f * s * 1.0 * sp * k - s * 0.06, tx = -s * 0.24 * sp + dx; shape(x, [[s * 0.2 + dx, -s * 0.05], [s * 0.12 + dx, ty * 0.5 - s * 0.05], [tx + s * 0.1, ty], [tx - s * 0.2 * sp, ty * 0.96 + s * 0.03], [-s * 0.16 + dx, ty * 0.5 + s * 0.03], [-s * 0.26 + dx, s * 0.02]], col, ink, lw); }
    wing(o.w2 || o.w, 0.9, s * 0.12);
    if (lg) line(x, [[-s * 0.2, s * 0.05], [-s * (0.3 + lg), s * 0.08]], s * 0.05, o.lc || '#d9705a');
    shape(x, [[-s * 0.3, -s * 0.03], [-s * 0.66, -s * 0.1], [-s * 0.6, 0], [-s * 0.68, s * 0.08], [-s * 0.28, s * 0.09]], o.t || o.c, ink, lw);
    limb(x, [[s * 0.34, -s * 0.07], [0, 0], [-s * 0.4, s * 0.02]], [s * 0.18, s * 0.28, s * 0.1], o.c, ink, lw);
    var hx = s * (0.4 + nk), hy = -s * (0.1 + nk * 0.3); if (nk) limb(x, [[s * 0.28, -s * 0.06], [s * (0.34 + nk * 0.5), -s * (0.02 + nk * 0.06)], [hx, hy]], [s * 0.13, s * 0.07, s * 0.06], o.c, ink, lw);
    ell(x, hx, hy, s * (nk ? 0.08 : 0.13), s * (nk ? 0.07 : 0.115), 0, o.hc || o.c, ink, lw); flat(x, [[hx + s * (nk ? 0.06 : 0.11), hy - s * 0.04], [hx + s * (o.bl || 0.26), hy + s * 0.03], [hx + s * (nk ? 0.06 : 0.1), hy + s * 0.05]], o.bk || '#d99a3a', 0); dot(x, hx + s * 0.04, hy - s * 0.03, Math.max(0.6, s * 0.022), '#2a2226');
    wing(o.w, 1, 0);
  }
  // 人。h 背丈, ph 歩みの位相, run, cloth 服の色, robe 裾の長さ 0..1, skin, hair, hat, arm:[手前の手, 奥の手]（肩からの差、h の比）
  function man(x, o) {
    var h = o.h, ph = o.ph || 0, run = o.run || 0, sk = o.skin || '#e8c09a', cl = o.cloth, hr = o.hr || 0.085, robe = o.robe == null ? 0.35 : o.robe, lean = (run ? 0.1 : 0.02) * h + (o.lean || 0) * h, lw = o.lw || 1.1;
    var bob = o.still ? 0 : -Math.abs(Math.cos(ph * P2)) * h * (run ? 0.05 : 0.015), hipY = -h * 0.47 + bob, shX = lean, shY = -h * 0.78 + bob, S = h * (run ? 0.62 : 0.34), l = h * 0.245;
    function leg(off, c) { var f = o.still ? [off ? -h * 0.05 : h * 0.06, 0] : foot(ph + off, run ? 0.36 : 0.58, S, h * (run ? 0.2 : 0.06)), k = ik(0, hipY, f[0], f[1], l, l, 1); limb(x, [[0, hipY], k, [f[0], f[1]]], [h * 0.11, h * 0.08, h * 0.055], c, undefined, lw); limb(x, [[f[0] - h * 0.02, f[1] - h * 0.015], [f[0] + h * 0.075, f[1] - h * 0.01]], [h * 0.045, h * 0.03], o.shoe || '#5c4032', 0); }
    function arm(a, c, c2) { var k = ik(shX, shY + h * 0.04, shX + a[0] * h, shY + a[1] * h, h * 0.17, h * 0.17, -1); limb(x, [[shX, shY + h * 0.04], k, [shX + a[0] * h, shY + a[1] * h]], [h * 0.085, h * 0.065, h * 0.05], c, undefined, lw); dot(x, shX + a[0] * h, shY + a[1] * h, h * 0.03, sk); }
    var sw = sin(ph * P2) * (run ? 0.2 : 0.1), A1 = o.arm ? o.arm[0] : [0.04 - sw, 0.28], A2 = o.arm ? o.arm[1] : [0.06 + sw, 0.28];
    arm(A2, o.sleeve2 || wc_shade(cl, -0.25)); leg(0.5, o.leg2 || '#6d5646'); leg(0, o.legc || '#8a6f5a');
    var rb = hipY + (0 - hipY) * robe, rw = h * (0.12 + robe * 0.07), sk2 = o.still ? 0 : sin(ph * P2) * h * 0.02; flat(x, [[shX - h * 0.1, shY + h * 0.01], [shX + h * 0.08, shY + h * 0.01], [h * 0.11, hipY - h * 0.04], [rw + sk2, rb], [-rw + sk2, rb], [-h * 0.11, hipY - h * 0.04]], cl, undefined, lw);
    if (o.belt) line(x, [[-h * 0.1, hipY - h * 0.05], [h * 0.1, hipY - h * 0.05]], h * 0.03, o.belt);
    var hx = shX + h * 0.02, hy = shY - hr * h * 1.12; ell(x, hx, hy, hr * h, hr * h * 1.06, 0, sk, undefined, lw);
    if (o.hair !== 0) shape(x, [[hx + hr * h * 0.7, hy - hr * h * 0.75], [hx - hr * h * 0.2, hy - hr * h * 1.2], [hx - hr * h * 1.1, hy - hr * h * 0.4], [hx - hr * h * 1.0, hy + hr * h * (o.long || 0.5)], [hx - hr * h * 0.4, hy + hr * h * 0.2], [hx - hr * h * 0.1, hy - hr * h * 0.5]], o.hair || '#4a342c', 0);
    if (o.beard) shape(x, [[hx + hr * h * 0.2, hy + hr * h * 0.2], [hx + hr * h * 1.0, hy + hr * h * 0.2], [hx + hr * h * 0.8, hy + hr * h * 1.5], [hx + hr * h * 0.2, hy + hr * h * 1.2]], o.beard, 0);
    dot(x, hx + hr * h * 0.55, hy - hr * h * 0.02, Math.max(0.7, hr * h * 0.12), '#2a2022');
    if (o.hat) o.hat(x, hx, hy, hr * h); arm(A1, o.sleeve || cl);
  }
  function wc_shade(c, f) { return wc.rgba(wc.shade(c, f), 1); }
  function brim(col) { return function (x, hx, hy, r) { ell(x, hx, hy - r * 0.55, r * 1.8, r * 0.42, -0.05, col, undefined, 1); shape(x, [[hx - r * 0.9, hy - r * 0.6], [hx - r * 0.6, hy - r * 1.5], [hx + r * 0.6, hy - r * 1.5], [hx + r * 0.9, hy - r * 0.6]], col, undefined, 1); }; }

  // ======== よみがえる軌跡: 道具 ========
  // どれも 6.6 秒（線が画面の左へ出きるまで）
  ['walk', 'hare', 'wheel', 'bounce', 'cannon', 'leaf', 'owl', 'whale', 'fish', 'tortoise', 'icarus'].forEach(function (id) { RD[id] = 6.6; });
  function life(R, i) { return sm(R.t, 0, i || 0.7) * (1 - sm(R.t, R.dur - 1.2, R.dur)); }
  // うしろから押す場面（旅人についてくる）では、世界の流れのぶんを引く
  function rel(R) { return R.dur === 5 && R.x1 - R.x0 < 300 ? C.SCROLL : 0; }
  function at(R, u) { var f = clamp(u, 0, 1) * 90, i = Math.min(89, Math.floor(f)), g = f - i, a = R.pts[i], b = R.pts[i + 1]; return [a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g]; }
  function slopeAt(R, u) { var a = at(R, u - 0.01), b = at(R, u + 0.01); return Math.atan2(b[1] - a[1], b[0] - a[0]); }
  function ground(R, X) { var v = R.trail(X); return v == null ? R.b : v; }
  function soft(R, X, w) { return (ground(R, X - w) + ground(R, X) + ground(R, X + w)) / 3; }
  // 線からほどけて浮く、細い筆の線
  function peel(ctx, R, lift, col, sx) {
    var k = sm(R.t, 0, 1.2), a = win(R.t, 0, 0.3, 1, 2.4) * 0.85, i, p = R.pts; if (a < 0.02) return; ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath();
    for (i = 0; i <= 90; i += 2) { var x = p[i][0] + (sx || 0), y = p[i][1] - lift * k - sin(i * 0.22 + R.t * 5) * 5 * k * (1 - k * 0.6); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); ctx.restore();
  }
  function motes(ctx, S, R, n, col) {
    if (R.grade < 2) return; var i, a0 = life(R, 1); ctx.save(); for (i = 0; i < n; i++) { var p = at(R, hash(i, 3, 5)), q = mod(R.t * (0.25 + 0.2 * hash(i, 4, 5)) + hash(i, 5, 5), 1), x = p[0] + sin(R.t * 1.4 + i) * 14, y = p[1] - 14 - q * 110, a = sin(Math.PI * q) * a0; if (x > NX - 46 || x < 60 || a < 0.03) continue; ctx.globalAlpha = a; ctx.fillStyle = '#fff6dc'; ctx.beginPath(); ctx.arc(x, y, 1.4 + 1.4 * hash(i, 6, 5), 0, 7); ctx.fill(); S.glow(x, y, 16, col, 0.5 * a); } ctx.restore();
  }
  // 下から塗り上がる
  function grow(ctx, x0, x1, yb, h, f, seed) { if (f >= 1) return; var i, n = 9, y = yb + 14 - (h + 40) * f; ctx.beginPath(); ctx.moveTo(x0, yb + 40); for (i = 0; i <= n; i++) ctx.lineTo(x0 + (x1 - x0) * i / n, y + (hash(i, seed, 9) - 0.5) * 34 * (1 - f * 0.4)); ctx.lineTo(x1, yb + 40); ctx.closePath(); ctx.clip(); }
  // しみ（うすい紙色のにじみ）。生きものの奥に敷いて、形を読みやすくする
  var stainC = {};
  function stain(col) { if (stainC[col]) return stainC[col]; var c = wc.canvas(300, 220), x = c.getContext('2d'), r = wc.rng(21); wc.blob(x, 150, 110, 112, 74, { c: col, a: 0.62, n: 12, r: r, v: 0.42, pts: 11, edge: 0.16, ec: wc.shade(col, -0.3) }); return (stainC[col] = c); }
  function putStain(ctx, col, x, y, w, h, a) { ctx.save(); ctx.globalAlpha *= a; ctx.drawImage(stain(col), x - w * 0.67, y - h * 0.74, w * 1.34, h * 1.48); ctx.restore(); }
  // 線の下が、絵の中の空になる（二夜の三つ）
  var skyC = null;
  function skyPic() {
    if (skyC) return skyC; var c = wc.canvas(640, 240), x = c.getContext('2d'), r = wc.rng(5), i, g = x.createLinearGradient(0, 0, 0, 240); g.addColorStop(0, '#a9cfd8'); g.addColorStop(0.5, '#e6ecdc'); g.addColorStop(0.8, '#f8e6bd'); g.addColorStop(1, '#f1cf98'); x.fillStyle = g; x.fillRect(0, 0, 640, 240);
    for (i = 0; i < 26; i++) wc.blob(x, r() * 640, r() * 190, 24 + r() * 70, 10 + r() * 26, { c: i % 2 ? '#fffaf0' : ['#8fbccb', '#f2cfa0', '#b7d3d0'][i % 3], a: 0.34, n: 5, r: r, v: 0.5, edge: 0.07 });
    wc.hill(x, wc.ridge(640, 10, 196, [[1, 12], [3, 7], [7, 2]], 3), 250, { c: '#a9bb9a', c2: '#c3c98e', a: 0.8, n: 7, edge: 0.3, gt: 180, base: 0.5, r: r }); for (i = 0; i < 7; i++) { x.save(); x.translate(150 + i * 15 + r() * 8, 200); T.house(x, r, 12 + r() * 6, 9 + r() * 9, '#f0dcb4', '#c07a50'); x.restore(); }
    wc.hill(x, wc.ridge(640, 10, 212, [[2, 7], [5, 3]], 8), 250, { c: '#b5b866', c2: '#cdbd70', a: 0.9, n: 7, edge: 0.3, gt: 200, base: 0.6, r: r }); [40, 62, 290, 318, 470, 580, 604].forEach(function (px, k) { x.save(); x.translate(px, 218 + (k % 3) * 2); if (k % 3 === 2) T.round(x, r, 24, '#8b9a4e'); else T.cypress(x, r, 24 + r() * 22, '#6f8a5c'); x.restore(); });
    return (skyC = c);
  }
  function inset(ctx, R, f, yb, a) {
    var p = R.pts, n = Math.max(2, Math.round(90 * f)), i, e = p[n][0], et = p[n][1] + 5, dn = yb + 8; if (f <= 0.01) return; ctx.save(); ctx.globalAlpha *= a; ctx.beginPath(); ctx.moveTo(p[0][0], yb + 5); for (i = 0; i <= n; i += 2) ctx.lineTo(p[i][0], p[i][1] + 5); ctx.lineTo(e, et);
    if (f < 1) for (i = 1; i < 8; i++) ctx.lineTo(e + (hash(i, 4, 2) - 0.35) * 46, lerp(et, dn, i / 8)); ctx.lineTo(e, dn); for (i = n; i >= 0; i -= 3) ctx.lineTo(p[i][0], yb + 5 + hash(i, 3, 8) * 9); ctx.closePath();
    ctx.save(); ctx.clip(); ctx.drawImage(skyPic(), R.x0 - 10, yb - 216, R.x1 - R.x0 + 20, 232); ctx.restore(); ctx.strokeStyle = 'rgba(120,88,50,0.55)'; ctx.lineWidth = 1.6; ctx.stroke(); ctx.globalAlpha *= 0.35; ctx.lineWidth = 5; ctx.strokeStyle = '#b98a52'; ctx.stroke(); ctx.restore();
  }

  // ======== 一夜 ========
  // 歩みの足（世界の座標で地面に着いたまま）
  function stepX(X, st, off, du) { var ph = X / (2 * st) + off, k = Math.floor(ph), q = ph - k, Xp = (k - off) * 2 * st + st * du; if (q < du) return [Xp, 0]; var s = (q - du) / (1 - du); return [Xp + 2 * st * s * s * (3 - 2 * s), sin(Math.PI * s)]; }
  function hominin(x, o) {
    var H = o.H, hx = o.x, hy = o.y, fur = o.fur, dk = o.dk, l = H * 0.245, nx = hx + H * 0.06, ny = hy - H * 0.31, sx = nx - H * 0.01, sy = ny + H * 0.06;
    function leg(f, c) { var a = [f[0] - H * 0.02, f[1] - H * 0.03], d = Math.hypot(a[0] - hx, a[1] - hy), m = l * 2 - 0.1; if (d > m) a = [hx + (a[0] - hx) * m / d, hy + (a[1] - hy) * m / d]; var k = ik(hx, hy, a[0], a[1], l, l, 1); limb(x, [[hx, hy - H * 0.04], k, a], [H * 0.17, H * 0.11, H * 0.07], c); limb(x, [[a[0] - H * 0.035, a[1] + H * 0.01], [a[0] + H * 0.03, a[1] + H * 0.01], [a[0] + H * 0.11, a[1] + H * 0.018]], [H * 0.055, H * 0.055, H * 0.03], c); }
    function arm(h, c) { var k = ik(sx, sy, h[0], h[1], H * 0.2, H * 0.2, -1); limb(x, [[sx, sy - H * 0.01], k, h], [H * 0.11, H * 0.08, H * 0.055], c); ell(x, h[0], h[1], H * 0.033, H * 0.028, 0, '#a07a5c', undefined, 1); }
    arm(o.a2, dk); leg(o.f2, dk);
    shape(x, [[nx - H * 0.07, ny], [nx - H * 0.12, ny + H * 0.1], [hx - H * 0.115, hy - H * 0.1], [hx - H * 0.11, hy + H * 0.03], [hx, hy + H * 0.08], [hx + H * 0.1, hy], [hx + H * 0.125, hy - H * 0.12], [nx + H * 0.085, ny + H * 0.15], [nx + H * 0.07, ny + H * 0.02]], fur);
    shape(x, [[hx + H * 0.03, hy - H * 0.02], [hx + H * 0.11, hy - H * 0.06], [hx + H * 0.11, hy - H * 0.14], [nx + H * 0.06, ny + H * 0.16], [nx + H * 0.02, ny + H * 0.2]], 'rgba(176,138,104,0.6)', 0);
    if (o.breast) ell(x, nx + H * 0.075, ny + H * 0.14, H * 0.03, H * 0.045, 0.2, 'rgba(150,112,84,0.8)', 0);
    leg(o.f1, fur);
    var cx = nx + H * 0.05, cy = ny - H * 0.075;
    limb(x, [[nx - H * 0.01, ny + H * 0.06], [cx - H * 0.02, cy + H * 0.03]], [H * 0.12, H * 0.1], fur);
    ell(x, cx, cy, H * 0.085, H * 0.08, -0.2, fur); ell(x, cx + H * 0.065, cy + H * 0.028, H * 0.055, H * 0.042, 0.1, '#b48b68'); ell(x, cx + H * 0.045, cy - H * 0.006, H * 0.045, H * 0.04, 0, '#b48b68', 0);
    line(x, [[cx + H * 0.03, cy - H * 0.038], [cx + H * 0.1, cy - H * 0.034]], H * 0.026, dk); dot(x, cx + H * 0.068, cy - H * 0.008, H * 0.013, '#1f1718'); line(x, [[cx + H * 0.075, cy + H * 0.045], [cx + H * 0.112, cy + H * 0.04]], 1, '#5a3c30'); ell(x, cx - H * 0.02, cy + H * 0.01, H * 0.018, H * 0.026, 0, '#a07a5c', undefined, 1);
    arm(o.a1, fur);
  }
  RV.walk = function (ctx, R, clock, S) {
    var t = R.t, a = life(R, 0.9), v = 150 - rel(R), X = R.X0 + 110 + v * t, i, p, n, H = 122, st = H * 0.47, X2 = X + 62, H2 = 84, st2 = H2 * 0.47;
    peel(ctx, R, H, '#c9862f', 0);
    function hip(X, H, st) { return soft(R, X, 22) - H * 0.452 - Math.cos(X / st * P2 / 1 * 0.5 * 2) * H * 0.012; }
    past(ctx, S, function (c) {
      c.globalAlpha = a;
      // 灰に残る足跡
      c.fillStyle = 'rgba(58,40,38,0.6)'; [[X, st, 8], [X2, st2, 6]].forEach(function (q, w) { for (n = 0; n < 12; n++) { var k = Math.floor(q[0] / q[1]) - n, px = (k + 0.31) * q[1] + (n % 2) * 0; if (px > q[0] - q[1] * 0.2 || px < R.X0 - 60) continue; var sx = R.SX(px), gy = ground(R, px), sl = Math.atan2(ground(R, px + 5) - ground(R, px - 5), 10); c.save(); c.globalAlpha = a * (1 - n / 12); c.translate(sx, gy + 2 + w * 3); c.rotate(sl); c.beginPath(); c.ellipse(0, 0, q[2], q[2] * 0.36, 0, 0, 7); c.fill(); c.beginPath(); c.arc(q[2] * 1.1, -0.4, q[2] * 0.26, 0, 7); c.fill(); c.restore(); } });
      // 頭がえがく波
      [[X, H, st, '#d58f2c', 2.6], [X2, H2, st2, '#b9772f', 2]].forEach(function (q, w) { c.globalAlpha = a * 0.8; c.strokeStyle = q[3]; c.lineWidth = q[4]; c.lineCap = 'round'; c.beginPath(); var on = false; for (p = 0; p <= 40; p++) { var XX = q[0] - 20 - p * 7; if (XX < R.X0 - 40) break; var yy = hip(XX, q[1], q[2]) - q[1] * 0.46, xx = R.SX(XX) + q[1] * 0.1; if (on) c.lineTo(xx, yy); else { c.moveTo(xx, yy); on = true; } } c.stroke(); });
      c.globalAlpha = a; var f = sm(t, -0.25, 0.95); c.save(); grow(c, R.SX(X) - 90, R.SX(X2) + 90, soft(R, X + 30, 40), H, f, 4);
      putStain(c, '#fbe6c4', R.SX(X) + 30, hip(X, H, st) - 16, 190, 150, 0.6 * f);
      [[X2, H2, st2, '#86604a', '#63483a', 1], [X, H, st, '#6b4836', '#4c352b', 0]].forEach(function (q) {
        var x = R.SX(q[0]), hy = hip(q[0], q[1], q[2]), h = q[1], A = stepX(q[0], q[2], 0, 0.6), B = stepX(q[0], q[2], 0.5, 0.6), sw = sin(q[0] / q[2] * Math.PI);
        function fp(F) { return [R.SX(F[0]), ground(R, F[0]) - F[1] * h * 0.08]; }
        var J = [R.SX((X + X2) / 2) - 1, (hip(X, H, st) + hip(X2, H2, st2)) / 2 - 24];
        dbl(c, function () { hominin(c, { H: h, x: x, y: hy, f1: fp(A), f2: fp(B), a1: q[5] ? [x + h * 0.06 - sw * h * 0.16, hy + h * 0.02] : [x + h * 0.04 - sw * h * 0.15, hy + h * 0.03], a2: q[5] ? J : J, fur: q[3], dk: q[4], breast: !q[5] }); });
      });
      c.restore();
      // 足もとの灰
      for (i = 0; i < 9; i++) { var q = mod(t * 1.1 + i / 9, 1), ax = R.SX(X - 30 - i * 13 - q * 10), ay = soft(R, X - 30 - i * 13, 8) - 3 - q * 12; c.globalAlpha = a * 0.4 * (1 - q); c.fillStyle = '#efe3d4'; c.beginPath(); c.arc(ax, ay, 3 + q * 6, 0, 7); c.fill(); }
    });
    motes(ctx, S, R, 16, '#ffc46a');
  };

  function hareRun(x, e) {
    var k = (e + 1) / 2, L = 1 + 0.14 * e, c = '#b28a5e', d = '#8f6a46', arch = (1 - k) * 7;
    function hind(col, o) { var hx = -20 * L + o, hy = 2, fx = lerp(6, -60, k) + o, fy = lerp(22, 15, k), m = ik(hx, hy, fx, fy, 24, 24, -1); limb(x, [[hx, hy - 4], m, [fx, fy]], [20, 10, 6], col); limb(x, [[fx - 2, fy], [fx + lerp(14, -10, k), fy + lerp(2, 6, k)]], [6, 3.4], col); }
    function fore(col, o) { var hx = 19 * L + o, hy = 4, fx = lerp(2, 56, k) + o, fy = lerp(24, 10, k), m = ik(hx, hy, fx, fy, 19, 19, -1); limb(x, [[hx, hy - 2], m, [fx, fy]], [11, 7, 5], col); }
    hind(d, 7); fore(d, 7);
    ell(x, -36 * L, -12 - arch * 0.4, 7, 6, -0.4, '#fbf3e2');
    shape(x, [[-35 * L, -2], [-30 * L, -16 - arch], [-8 * L, -19 - arch], [14 * L, -14 - arch * 0.5], [26 * L, -9], [26 * L, 3], [10, 10], [-14 * L, 10], [-30 * L, 8]], c); shape(x, [[-18 * L, 6], [8, 5], [22 * L, 1], [14, 9], [-12, 10]], '#eedfc4', 0);
    hind(c, 0); fore(c, 0);
    var hx = 38 * L, hy = -18 - e * 3; limb(x, [[20 * L, -8], [hx - 4, hy + 3]], [20, 14], c);
    limb(x, [[hx - 6, hy - 6], [hx - 18, hy - 22], [hx - 34 - 4 * e, hy - 33 + 8 * e]], [5, 10, 3], d); limb(x, [[hx - 3, hy - 7], [hx - 11, hy - 26], [hx - 25 - 5 * e, hy - 40 + 8 * e]], [5, 10, 3], c); line(x, [[hx - 5, hy - 11], [hx - 12, hy - 25], [hx - 22 - 4 * e, hy - 36 + 7 * e]], 2.4, 'rgba(232,180,150,0.9)');
    ell(x, hx, hy, 12.5, 9.5, 0.16, c); ell(x, hx + 8, hy + 3.4, 5.4, 4.4, 0.2, '#e9d6b6', 0); dot(x, hx + 3, hy - 2.4, 2.2, '#241a18'); dot(x, hx + 3.7, hy - 3.1, 0.7, '#fff6e4'); dot(x, hx + 13, hy + 1.6, 1.4, '#5a3a34');
  }
  function hareSit(x, w) {
    var c = '#b28a5e', d = '#8f6a46'; ell(x, -20, -10, 7, 6.4, 0, '#fbf3e2'); shape(x, [[-19, -2], [-23, -18], [-13, -36], [0, -45], [10, -38], [13, -20], [10, -2]], c); shape(x, [[4, -38], [10, -32], [11, -14], [5, -10]], '#eedfc4', 0); ell(x, -7, -12, 14, 12.5, 0.2, c); limb(x, [[-10, -1], [10, -1]], [6, 5], d); limb(x, [[6, -28], [10, -14], [9, -2]], [8, 6, 5], c);
    limb(x, [[0, -56], [-4, -76], [-9 + w * 4, -96]], [6, 11, 3], d); limb(x, [[5, -57], [4, -78], [4 + w * 4, -98]], [6, 11, 3], c); line(x, [[4.6, -62], [4, -78], [4 + w * 4, -92]], 2.6, 'rgba(232,180,150,0.9)'); ell(x, 5, -51, 12, 10, 0.1, c); ell(x, 13, -48, 5, 4.4, 0.2, '#e9d6b6', 0); dot(x, 8, -53, 2.2, '#241a18'); dot(x, 8.7, -53.8, 0.7, '#fff6e4'); dot(x, 17.4, -49.4, 1.4, '#5a3a34'); line(x, [[14, -47], [22, -45]], 0.7, 'rgba(90,64,52,0.7)'); line(x, [[14, -46], [21, -42]], 0.7, 'rgba(90,64,52,0.7)');
  }
  var eleS = Spr(14, 190, 140, 92, 130, function (x, f) { elephant(x, { h: 104, ph: f }); }), calfS = Spr(14, 120, 90, 56, 82, function (x, f) { elephant(x, { h: 62, ph: f, calf: true, c: '#a2959c' }); });
  RV.hare = function (ctx, R, clock, S) {
    var t = R.t, a = life(R, 0.5), r0 = rel(R), hopL = (R.X1 - R.X0) / 3, i;
    peel(ctx, R, 30, '#b9772f', 0);
    past(ctx, S, function (c) {
      // 奥: ゾウの親子
      if (!r0) { c.save(); scan(R.sim); above(c); c.globalAlpha = life(R, 1.3) * 0.74; var ex = R.x0 + 330 + 118 * t, yb = 14; for (i = 0; i < 9; i++) yb += yl(ex - 130 + i * 30) / 9; put(c, eleS, t * 9, ex, yb, 1.12); put(c, calfS, t * 12 + 3, ex - 112, yb + 4, 1.0); if (R.grade > 1) put(c, eleS, t * 9 + 6, ex + 168, yb - 6, 0.92); c.restore(); }
      // 手前: 跳ねるウサギ
      for (i = R.grade > 1 ? 1 : 0; i >= 0; i--) {
        var tt = t - 0.25 - i * 0.55, sc = i ? 0.7 : 1; if (tt < 0) continue; var v = 262 - r0, go = Math.min(tt, 2.75), X = R.X0 - 20 + v * go, sit = tt > 2.75 && tt < 4.1 && !r0, q;
        if (tt >= 4.1 || r0 && tt > 2.75) X += (330 - r0) * (tt - (r0 ? 2.75 : 4.1)); var hp = (X - R.X0) / hopL, k = Math.floor(hp), f = hp - k, g0 = ground(R, R.X0 + k * hopL), g1 = ground(R, R.X0 + (k + 1) * hopL), gy = lerp(g0, g1, f), top = 4 * f * (1 - f), x = R.SX(X), y = Math.min(gy - top * 74, ground(R, X) - 14 - top * 30, ground(R, X + 26) - 12, ground(R, X - 24) - 10) - 15 * sc;
        if (x > NX + 60 || x < -80) continue;
        if (sit) { c.save(); c.globalAlpha = a; c.translate(x, ground(R, X) + 1); c.scale(-sc, sc); dbl(c, function () { hareSit(c, sin(clock * 5)); }); c.restore(); continue; }
        // 跳んだあとの、うすい残像
        for (q = 3; q >= 1; q--) { var Xq = X - q * 34, hq = (Xq - R.X0) / hopL, kq = Math.floor(hq), fq = hq - kq, tq = 4 * fq * (1 - fq), yq = Math.min(lerp(ground(R, R.X0 + kq * hopL), ground(R, R.X0 + (kq + 1) * hopL), fq) - tq * 74, ground(R, Xq) - 14 - tq * 30) - 15 * sc; c.save(); c.globalAlpha = a * (0.26 - q * 0.06); c.fillStyle = '#8f6a46'; c.translate(R.SX(Xq), yq); c.rotate((fq - 0.5) * 0.9); c.beginPath(); c.ellipse(0, -2, 40 * sc, 13 * sc, 0, 0, 7); c.fill(); c.restore(); }
        c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate((f - 0.5) * 0.95); c.scale(sc, sc); dbl(c, function () { hareRun(c, Math.cos(f * P2 * 0.94 - 0.35)); }); c.restore();
        if (f < 0.22 || f > 0.9) for (q = 0; q < 4; q++) { var z = mod(f + 0.1, 1) * 4; c.globalAlpha = a * 0.4; c.fillStyle = '#efe3d4'; c.beginPath(); c.arc(x - 26 - q * 7, gy - 3 - q * 1.5, 2.4 + q * 1.1 + z, 0, 7); c.fill(); }
      }
    });
    motes(ctx, S, R, 12, '#ffc46a');
  };

  // ======== 二夜 ========
  var wheelS = Spr(1, 108, 108, 54, 54, function (x) {
    var i, a; x.lineWidth = 1; ell(x, 0, 0, 45, 45, 0, '#5a4234'); ell(x, 0, 0, 41.5, 41.5, 0, '#b07f4c', 0); ell(x, 0, 0, 33.5, 33.5, 0, '#e9d5a8', 'rgba(90,60,36,0.7)', 1);
    if (!PEN && PASS !== 1) { x.save(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(0, 0, 32.6, 0, 7); x.fill(); x.restore(); }
    for (i = 0; i < 10; i++) { a = i / 10 * P2; limb(x, [[Math.cos(a) * 6, sin(a) * 6], [Math.cos(a) * 34, sin(a) * 34]], [6, 4.4], i % 2 ? '#a06f40' : '#b88654'); }
    ell(x, 0, 0, 10, 10, 0, '#8a5c36'); ell(x, 0, 0, 4, 4, 0, '#3c2c24'); for (i = 0; i < 12; i++) { a = i / 12 * P2 + 0.2; dot(x, Math.cos(a) * 43.2, sin(a) * 43.2, 1.1, '#d8c8b0'); }
  });
  function daisy(x, r) { for (var i = 0; i < 8; i++) { var a = i / 8 * P2; ell(x, Math.cos(a) * r * 0.62, sin(a) * r * 0.62, r * 0.42, r * 0.26, a, '#fffaf0', 'rgba(120,90,80,0.7)', 0.8); } ell(x, 0, 0, r * 0.34, r * 0.34, 0, '#d98a3a', 0); }
  var cartS = Spr(1, 250, 130, 110, 104, function (x) {
    var i; limb(x, [[40, -12], [96, -10], [132, -20]], [6, 5, 4], '#8a5c36'); shape(x, [[-66, -40], [-58, -52], [-40, -55], [-18, -60], [6, -55], [28, -56], [46, -48], [52, -40]], '#e0bd62'); for (i = 0; i < 24; i++) { var hx = -60 + i * 4.8; line(x, [[hx, -40], [hx + (hash(i, 2, 2) - 0.5) * 9, -52 - hash(i, 3, 2) * 8]], 1, i % 2 ? 'rgba(150,104,40,0.7)' : 'rgba(250,226,150,0.9)'); }
    flat(x, [[-70, -12], [-66, -42], [52, -42], [58, -12]], '#a9774a'); for (i = 0; i < 3; i++) line(x, [[-69 + i, -34 + i * 8], [54 + i, -34 + i * 8]], 1, 'rgba(70,44,28,0.6)'); for (i = 0; i < 5; i++) flat(x, [[-62 + i * 27, -10], [-60 + i * 27, -46], [-54 + i * 27, -46], [-54 + i * 27, -10]], '#8a5c36'); limb(x, [[-72, -10], [60, -10]], [7, 7], '#7a5030');
  });
  function kid(x, o) { man(x, Object.assign({ hr: 0.125, robe: 0.42, belt: '#4a3428', legc: '#d8c3a2', leg2: '#b8a284', hair: '#4a342c' }, o)); }
  RV.wheel = function (ctx, R, clock, S) {
    var t = R.t, a = life(R, 0.6), r0 = rel(R), v = 236 - r0, W2 = R.X1 - R.X0, rx = W2 / (4 * Math.PI), ry = R.a / 2, X = R.X0 + 6 + v * Math.max(0, t - 0.25), yb = R.b, i;
    function bl(Z) { if (Z > R.X0 && Z < R.X1) return yb; return lerp(yb, ground(R, Z), K.smooth(Math.min(1, (Z < R.X0 ? R.X0 - Z : Z - R.X1) / 40))); }
    var th = (X - R.X0) / rx, Xc = X + (ry - rx) * sin(th) * 0, u = (th - sin(th)) / (4 * Math.PI), x = R.SX(Xc), y = (bl(X - 20) + bl(X + 20)) / 2;
    past(ctx, S, function (c) {
      inset(c, R, sm(t, 0, 0.9), yb, a * 0.96); c.globalAlpha = a;
      // 道
      c.strokeStyle = 'rgba(134,92,50,0.75)'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(R.x0 - 4, yb + 3); c.lineTo(lerp(R.x0, R.x1, sm(t, 0, 0.9)), yb + 3); c.stroke();
      // 輪の一点がえがいた線
      var n = Math.round(90 * clamp(u, 0, 1)); c.strokeStyle = '#fff8e6'; c.lineWidth = 5; c.globalAlpha = a * 0.95; c.beginPath(); for (i = 0; i <= n; i++) { if (i) c.lineTo(R.pts[i][0], R.pts[i][1]); else c.moveTo(R.pts[i][0], R.pts[i][1]); } c.stroke(); c.strokeStyle = '#d9782f'; c.lineWidth = 2; c.stroke();
      // 道ばたに、花びら
      for (i = 0; i < (R.grade > 1 ? 26 : 12); i++) { var pu = (i + 0.5) / (R.grade > 1 ? 26 : 12); if (pu > u) break; var pp = at(R, pu), age = (u - pu) * 4; c.globalAlpha = a * 0.9; c.fillStyle = i % 2 ? '#fffaf0' : '#f2c9c0'; c.beginPath(); c.ellipse(pp[0] + sin(age * 3 + i) * 6, pp[1] + 6 + age * 10, 3.2, 1.8, age * 2 + i, 0, 7); c.fill(); }
      if (x > NX + 160) return; c.globalAlpha = a;
      var sl = Math.atan2(bl(X + 60) - bl(X - 20), 80) * 0.7, bo = sin(X * 0.11) * 1.2, wy = y - 45;
      c.save(); c.translate(x, wy + bo); c.rotate(sl); put(c, cartS, 0, 0, 0, 1); c.save(); c.translate(26, -40); c.rotate(sin(clock * 3) * 0.05); dbl(c, function () { sitKid(c, clock); }); c.restore(); c.restore();
      c.save(); c.translate(x + 112, bl(X + 112) + 2); c.rotate(Math.atan2(bl(X + 140) - bl(X + 90), 50) * 0.8); c.scale(1.02, 1.02); put(c, donkS, (X / 78) * 10, 0, 0, 1); c.restore();
      c.save(); c.translate(x, wy); c.rotate(th); c.drawImage(img(wheelS, 0), -54, -54, 108, 108); c.restore();
      var mx = x - ry * sin(th) * 0.98, my = wy + ry * Math.cos(th) * 0.98; c.save(); c.translate(mx, my); c.rotate(th); dbl(c, function () { daisy(c, 12); }); c.restore();
      for (i = 0; i < 6; i++) { var q = mod(t * 1.6 + i / 6, 1); c.globalAlpha = a * 0.4 * (1 - q); c.fillStyle = '#ecd9b4'; c.beginPath(); c.arc(x - 34 - q * 30 - i * 3, y - 3 - q * 12, 3 + q * 6, 0, 7); c.fill(); }
    });
    if (x < 680) S.glow(x - ry * sin(th), y - 45 + ry * Math.cos(th), 46, '#ffdca0', 0.5 * a); motes(ctx, S, R, 14, '#ffd9a0');
  };
  function sitKid(x, clock) { limb(x, [[4, -2], [18, 2], [22, 14]], [9, 8, 6], '#6d5646'); flat(x, [[-9, 2], [-7, -22], [7, -22], [10, 2]], '#b0533c'); ell(x, 1, -31, 10, 10.4, 0, '#e8c09a'); shape(x, [[9, -38], [-1, -43], [-10, -35], [-9, -26], [-4, -32]], '#5a3c2c', 0); dot(x, 6, -31, 1.4, '#2a2022'); limb(x, [[2, -20], [15, -24], [20, -38 + sin(clock * 6) * 4]], [7, 6, 5], '#b0533c'); dot(x, 20, -39 + sin(clock * 6) * 4, 3, '#e8c09a'); }
  var donkS = Spr(12, 150, 130, 70, 120, function (x, f) { donkey(x, f, 0, 72); }), dogS = Spr(12, 92, 70, 44, 60, function (x, f) { dog(x, f, 1, 36); }), dogB = Spr(8, 96, 74, 44, 62, function (x, f) { dog(x, f, 1, 36, function (c, ex, ey, H) { ball(c, ex + 5, ey + 4, 9, 0.4); }); });
  function ball(x, px, py, r, rot) { x.save(); x.translate(px, py); x.rotate(rot); ell(x, 0, 0, r, r, 0, '#2f8580'); shape(x, [[-r * 0.3, -r * 0.94], [r * 0.3, -r * 0.94], [r * 0.22, 0], [r * 0.3, r * 0.94], [-r * 0.3, r * 0.94], [-r * 0.22, 0]], '#fbf0d4', 0); line(x, [[-r * 0.94, -r * 0.2], [0, -r * 0.05], [r * 0.94, -r * 0.2]], 1.2, 'rgba(120,70,40,0.7)'); x.restore(); }
  RV.bounce = function (ctx, R, clock, S) {
    var t = R.t, a = life(R, 0.5), r0 = rel(R), v = 300 - r0, W2 = R.X1 - R.X0, X = R.X0 + v * Math.max(0, t - 0.2), u = (X - R.X0) / W2, i, yb = R.b, end = u > 1;
    past(ctx, S, function (c) {
      inset(c, R, sm(t, 0, 0.7), yb, a * 0.96); c.globalAlpha = a; c.strokeStyle = 'rgba(134,92,50,0.6)'; c.lineWidth = 3; c.beginPath(); c.moveTo(R.x0, yb + 3); c.lineTo(R.x1, yb + 3); c.stroke();
      // 通った所に、玉の残像
      for (i = 1; i < 24; i++) { var q = i / 24; if (q > u) break; var p = at(R, q); if (p[0] > NX + 10) break; c.globalAlpha = a * (0.2 + 0.35 * clamp(1 - (u - q) * 2.4, 0, 1)); ball(c, p[0], p[1] - 10, 12, q * 22); }
      // 着いた所に花が咲く
      var bx = 0, hs = [1, 0.6, 0.36, 0.2].map(Math.sqrt), sumS = hs[0] + hs[1] + hs[2] + hs[3]; for (i = 0; i < 4; i++) { bx += hs[i] / sumS; var g = sm(u, bx - 0.01, bx + 0.16); if (g <= 0) continue; var fx = lerp(R.x0, R.x1, bx); c.globalAlpha = a; for (var k = -1; k <= 1; k++) { c.save(); c.translate(fx + k * 11, yb); c.rotate(k * 0.35); c.strokeStyle = '#7f9446'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 2); c.lineTo(0, -18 * g); c.stroke(); c.translate(0, -18 * g - 1); c.scale(g, g); dbl(c, function () { daisy(c, 6.4 + (R.grade > 1 ? 1.4 : 0)); }); c.restore(); } var rg = (u - bx) * W2 / v; if (rg < 0.45) { c.globalAlpha = a * (1 - rg / 0.45); c.strokeStyle = '#fff6de'; c.lineWidth = 2; c.beginPath(); c.ellipse(fx, yb - 2, 12 + rg * 70, 4 + rg * 14, 0, Math.PI, 0); c.stroke(); } }
      c.globalAlpha = a; var dX = X - 92 - 20 * sin(t * 2), grab = t > 2.75 + (r0 ? 9 : 0), dx, dy;
      if (grab) dX = R.X0 + v * 2.55 - 92 + (230 - r0) * (t - 2.75) + 60; dx = R.SX(dX); dy = dX < R.X0 || dX > R.X1 ? ground(R, dX) : Math.min(yb, ground(R, dX) + 0); if (dX > R.X0 && dX < R.X1) dy = ground(R, dX);
      c.save(); c.translate(dx, dy + 1); c.rotate(Math.atan2(ground(R, dX + 14) - ground(R, dX - 14), 28) * 0.85); put(c, grab ? dogB : dogS, t * 24, 0, 0, 1.36); c.restore();
      if (!grab) { var px, py; if (!end) { var pt = at(R, u); px = pt[0]; py = pt[1] - 10; } else { px = R.SX(X); py = ground(R, X) - 11 - Math.abs(sin((X - R.X1) * 0.06)) * 10 * clamp(1 - (X - R.X1) / 200, 0, 1); } if (px < NX + 20) { c.save(); var qh = end ? 0 : Math.abs(sin(u * 20)); dbl(c, function () { ball(c, px, py - 3, 16, X / 16); }); c.restore(); } }
    });
    motes(ctx, S, R, 14, '#ffd9a0');
  };
  // 投げるものは、みな同じ弧
  var objS = Spr(6, 44, 44, 22, 22, function (x, f, i) {
    if (i === 0) { shape(x, [[-12, 2], [-9, -8], [0, -11], [9, -8], [12, 1], [8, 9], [-4, 10]], '#9b9088'); line(x, [[-5, -4], [1, -2], [6, -5]], 1.2, 'rgba(60,52,56,0.6)'); }
    else if (i === 1) { shape(x, [[0, -8], [8, -10], [12, -1], [7, 10], [0, 8], [-7, 10], [-12, -1], [-8, -10]], '#c2452f'); line(x, [[0, -8], [2, -14]], 2, '#4a3428'); shape(x, [[2, -13], [9, -17], [10, -12]], '#7f9446', 0); }
    else if (i === 2) { ell(x, 0, 4, 18, 6, 0, '#b88a4a'); shape(x, [[-9, 4], [-8, -9], [0, -12], [8, -9], [9, 4]], '#c99c58'); line(x, [[-9, 1], [0, 3], [9, 1]], 2.4, '#5a3c2c'); }
    else if (i === 3) { shape(x, [[-13, -10], [-4, -10], [-3, -1], [10, 2], [14, 8], [-13, 9]], '#7a4a30'); line(x, [[-13, 8], [14, 8]], 2.6, '#3a2820'); }
    else if (i === 4) { ell(x, 0, 0, 13, 12, 0, '#8fae5a'); shape(x, [[-12, 2], [-9, -9], [0, -4], [-2, 8]], '#a9c46e', undefined, 1); shape(x, [[12, 2], [9, -9], [0, -4], [2, 8]], '#b5cc7e', undefined, 1); }
    else { flat(x, [[-14, -7], [0, -4], [14, -8], [14, 6], [0, 9], [-14, 6]], '#f3e7cc'); line(x, [[0, -4], [0, 9]], 1.4, '#6a4a3a'); line(x, [[-11, -2], [-3, 0]], 0.9, 'rgba(60,52,56,0.6)'); line(x, [[-11, 1], [-3, 3]], 0.9, 'rgba(60,52,56,0.6)'); line(x, [[3, 0], [11, -2]], 0.9, 'rgba(60,52,56,0.6)'); }
  });
  RV.cannon = function (ctx, R, clock, S) {
    var t = R.t, a = life(R, 0.5), yb = R.b, i, j, n, fl = 1.5, hh = R.a * 0.8, U0 = 0.15, U1 = 0.86;
    function arc(s) { return [lerp(R.x0, R.x1, lerp(U0, U1, s)), yb - 54 - (hh - 54) * 4 * s * (1 - s)]; }
    past(ctx, S, function (c) {
      inset(c, R, sm(t, 0, 0.7), yb, a * 0.97); c.globalAlpha = a;
      // 同じ時間ごとの高さ
      var tu = clamp((t - 0.35) / fl, 0, 1); for (i = 1; i < 8; i++) { var u = i / 8; if (u > tu) break; var p = arc(u); if (p[0] > NX) break; c.globalAlpha = a * 0.6 * sm(tu, u, u + 0.1); c.strokeStyle = '#8a5a3a'; c.lineWidth = 1.3; c.setLineDash([2, 4]); c.beginPath(); c.moveTo(p[0], p[1] + 12); c.lineTo(p[0], yb); c.stroke(); c.setLineDash([]); c.globalAlpha = a * 0.5; put(c, objS, 0, p[0], p[1], 0.62, false, u * 7 + 0.01); }
      c.globalAlpha = a * 0.8; c.strokeStyle = '#8a5a3a'; c.lineWidth = 1.6; c.setLineDash([7, 6]); c.beginPath(); for (i = 0; i <= 30 * tu; i++) { p = arc(i / 30); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); } c.stroke(); c.setLineDash([]); c.globalAlpha = a;
      // 投げる子（左）、受ける子（右）
      var th = mod(t - 0.08, 0.62), w = Math.min(1, th / 0.22), p0 = arc(0), p1 = arc(1), last = -9; c.save(); c.translate(p0[0] - 18, yb + 3); dbl(c, function () { kid(c, { h: 78, still: 1, cloth: '#3f6a94', lean: (w - 0.5) * 0.14, arm: [[lerp(-0.22, 0.26, w), lerp(-0.2, -0.14, w)], [0.12, 0.2]] }); }); c.restore();
      for (n = 0; n < 6; n++) { var t1 = 0.35 + n * 0.62 + fl; if (t > t1) last = t - t1; } var jp = last >= 0 && last < 0.4 ? sin(last / 0.4 * Math.PI) : 0; c.save(); c.translate(p1[0] + 22, yb + 3 - jp * 9); c.scale(-1, 1); dbl(c, function () { kid(c, { h: 74, still: 1, cloth: '#b0533c', robe: 0.6, long: 1.2, hair: '#8a5a34', arm: [[0.22, 0.02 - jp * 0.18], [0.26, 0.04 - jp * 0.18]] }); flat(c, [[6, -56 - jp * 12], [36, -56 - jp * 12], [31, -36 - jp * 12], [11, -36 - jp * 12]], '#c99c58'); line(c, [[8, -50 - jp * 12], [35, -50 - jp * 12]], 1, 'rgba(90,60,36,0.7)'); line(c, [[9, -43 - jp * 12], [33, -43 - jp * 12]], 1, 'rgba(90,60,36,0.7)'); }); c.restore();
      // 飛ぶもの（石、りんご、帽子、くつ、菜っ葉、本）
      for (n = 0; n < 6; n++) { var q = (t - 0.35 - n * 0.62) / fl; if (q < 0 || q > 1) continue; for (j = R.grade > 1 ? 4 : 2; j >= 0; j--) { var qq = q - j * 0.04; if (qq < 0) continue; var pp = arc(qq); if (pp[0] > NX + 20) continue; c.globalAlpha = a * (j ? 0.24 - j * 0.04 : 1); put(c, objS, n, pp[0], pp[1], j ? 0.95 : 1.2, false, qq * 8 + n + 0.01); } }
    });
    motes(ctx, S, R, 14, '#ffd9a0');
  };

  // ======== 三夜 ========
  var LC = ['#8fa648', '#e0a53a', '#d9713a', '#c23f34'];
  var leafS = Spr(4, 40, 34, 18, 17, function (x, f, i) { shape(x, [[-16, 1], [-9, -6], [-7, -13], [0, -8], [7, -14], [9, -6], [16, -2], [10, 3], [12, 11], [4, 8], [-2, 13], [-7, 6]], LC[i], 'rgba(96,44,28,0.85)', 1); line(x, [[-17, 1], [-4, 0], [13, -2]], 1.1, 'rgba(96,44,28,0.75)'); line(x, [[-2, 0], [5, -9]], 0.8, 'rgba(96,44,28,0.6)'); line(x, [[0, 0], [8, 8]], 0.8, 'rgba(96,44,28,0.6)'); });
  // 木の葉のかたまり（青葉、黄葉、紅葉）
  var folS = Spr(6, 124, 104, 62, 52, function (x, f, i, r) { if (PASS === 1) return; var col = ['#5f8a4c', '#e2a83e', '#cf4f36'][i % 3], k; if (PEN) { ell(x, 0, 0, 50, 40, 0, col); return; } r = wc.rng(31 + Math.floor(i / 3) * 7); for (k = 0; k < 4; k++) wc.blob(x, (r() - 0.5) * 44, (r() - 0.5) * 34, 26 + r() * 12, 21 + r() * 10, { c: wc.shade(col, (r() - 0.55) * 0.32), a: 0.82, n: 6, r: r, v: 0.4, edge: 0.2, base: 0.25 }); wc.dots(x, -2, -6, 46, 36, 34, 1.6, 4, [wc.shade(col, 0.34), wc.shade(col, -0.28), col], 0.6, r); }, 1.5);
  RV.leaf = function (ctx, R, clock, S) {
    var t = R.t, a = life(R, 0.4), X = R.X1 - 44, g = sm(t, 0, 1.25), x = R.SX(X), y0 = ground(R, X), i, N = R.grade > 1 ? 64 : 42;
    peel(ctx, R, 26, '#e0a53a', 0);
    past(ctx, S, function (c) {
      c.globalAlpha = a; c.save(); c.translate(x, y0 + 4); var sw = sin(clock * 1.1) * 0.012; c.rotate(sw);
      dbl(c, function () { [[[[0, 0], [5, -44], [-3, -92], [4, -138]], [26, 17, 13, 6]], [[[1, -58], [-26, -90], [-46, -120]], [11, 8, 4]], [[[0, -70], [26, -104], [52, -126]], [10, 7, 3]], [[[0, -96], [-14, -126], [-20, -160]], [8, 5, 2]], [[[2, -110], [18, -140], [22, -168]], [7, 4, 2]]].forEach(function (b, k) { var gg = clamp(g * 1.5 - k * 0.13, 0, 1); if (gg <= 0.02) return; var m = b[0].map(function (q, n) { return [lerp(b[0][0][0], q[0], gg), lerp(b[0][0][1], q[1], gg)]; }); limb(c, m, b[1], '#6a4a38'); }); limb(c, [[-4, 2], [-16, 6], [-28, 5]], [10, 6, 2], '#6a4a38'); limb(c, [[4, 2], [16, 7], [27, 5]], [10, 6, 2], '#6a4a38'); });
      var B = [[-56, -122, 0.8], [-30, -158, 0.9], [8, -176, 1], [44, -154, 0.92], [60, -120, 0.8], [-10, -128, 0.95], [26, -124, 0.9], [-40, -96, 0.6], [42, -96, 0.56]];
      B.forEach(function (b, k) { var bg = clamp(g * 1.9 - 0.65 - k * 0.04, 0, 1); if (bg <= 0) return; bg = bg < 1 ? bg * (1.5 - 0.5 * bg) : 1; var ph = clamp((t - 0.9 - 0.16 * ((k * 4) % 9)) / 1.7, 0, 1) * 2, lo = Math.floor(ph), f = ph - lo, v = (k % 2) * 3, bx = b[0] + sin(clock * 1.5 + k) * 2, by = b[1] + sin(clock * 1.9 + k * 2) * 1.4; put(c, folS, v + Math.min(2, lo), bx, by, b[2] * bg); if (f > 0.02 && lo < 2) { c.save(); c.globalAlpha *= f; put(c, folS, v + lo + 1, bx, by, b[2] * bg); c.restore(); } });
      c.restore();
      // 散る葉
      for (i = 0; i < N; i++) {
        var tb = 1.0 + hash(i, 2, 13) * 3.9, q = t - tb; if (q < 0) continue; var sx = X - 70 + hash(i, 3, 13) * 140, sy = y0 - 190 + hash(i, 4, 13) * 90, vy = 52 + hash(i, 5, 13) * 34, w = 1.6 + hash(i, 6, 13) * 1.2, A = 16 + hash(i, 7, 13) * 22, lx = sx - 34 * q + sin(q * w * 2 + i) * A, gy = ground(R, lx) - 3, ly = sy + vy * q + Math.cos(q * w * 4 + i * 2) * 7, rest = ly >= gy; if (rest) ly = gy; var px = R.SX(lx); if (px > NX - 10 || px < -10) continue; c.save(); c.globalAlpha = a * Math.min(1, q * 4); c.translate(px, ly); c.rotate(rest ? (hash(i, 8, 13) - 0.5) * 0.8 : sin(q * w * 2 + i) * 0.9); c.scale(0.52 + 0.3 * hash(i, 9, 13), rest ? 0.34 : 0.3 + 0.36 * Math.abs(Math.cos(q * w * 2.4 + i))); c.drawImage(img(leafS, 1 + i % 3), -18, -17, 40, 34); c.restore();
      }
      // 先頭の一枚。なぞった線のとおりにゆれて落ちる
      var u = (t - 0.2) / 3.1; if (u > 0 && u < 1.02) { var n, p; c.globalAlpha = a * 0.75; c.strokeStyle = '#f6d58a'; c.lineWidth = 2; c.setLineDash([5, 5]); c.beginPath(); for (n = 0; n <= 22; n++) { var uu = u - 0.26 + n * 0.26 / 22; if (uu < 0) continue; p = at(R, uu); c.lineTo(p[0], p[1] - 24); } c.stroke(); c.setLineDash([]); p = at(R, u); c.save(); c.globalAlpha = a; c.translate(p[0], p[1] - 24); c.rotate(slopeAt(R, u) * 1.3 + 0.2); c.scale(1.35, 1.35 * (0.62 + 0.34 * Math.abs(Math.cos(u * 11)))); c.drawImage(img(leafS, 3), -18, -17, 40, 34); c.restore(); if (p[0] < 680) S.glow(p[0], p[1] - 24, 34, '#ffb46a', 0.4 * a); }
    });
    if (x > 60 && x < 690) S.glow(x, y0 - 130, 120, '#ffb05a', 0.2 * a * sm(t, 1.2, 2.6)); motes(ctx, S, R, 12, '#ffb46a');
  };
  function owlWing(x, ang, sx, col, bar, sy) {
    x.save(); x.rotate(ang); x.scale(sx, sy); shape(x, [[-4, 4], [12, -14], [17, -42], [11, -70], [0, -86], [-9, -80], [-10, -70], [-20, -74], [-22, -62], [-32, -64], [-32, -51], [-43, -50], [-40, -38], [-50, -33], [-42, -22], [-47, -12], [-32, -3]], col, undefined, 1.4);
    if (!PEN && PASS !== 1) { [0.36, 0.58, 0.8].forEach(function (k) { line(x, [[13 * k - 2, -74 * k], [-12 * k - 6, -66 * k + 2], [-36 * k - 10, -42 * k + 4]], 4.2, bar); }); line(x, [[10, -16], [14, -42], [8, -68]], 5, 'rgba(255,240,210,0.35)'); } x.restore();
  }
  function owl(x, w, o) {
    var b = '#9a7654', d = '#77573e', cream = '#f3e5c6', bar = 'rgba(84,56,40,0.5)', wy = w > 0 ? Math.max(0.16, w) : Math.min(-0.16, w * 0.86), tl = -0.34 + (1 - Math.abs(w)) * -0.5;
    x.save(); x.translate(10, -12); owlWing(x, (tl + 0.4) * (w > 0 ? 1 : -1), 0.94, d, bar, wy * 0.94); x.restore();
    shape(x, [[-34, -4], [-60, -4], [-74, 4], [-66, 10], [-72, 18], [-58, 18], [-34, 12]], d); line(x, [[-40, 4], [-62, 9]], 2.4, bar);
    if (o.dive > 0.05) [[14, 14], [2, 16]].forEach(function (q, k) { var e = [q[0] + 22 * o.dive, q[1] + 20 * o.dive]; limb(x, [q, e], [9, 6], cream); for (var i = -1; i <= 1; i++) limb(x, [e, [e[0] + 9 + i * 3, e[1] + 5 - i * 6]], [4, 1.4], '#4a3a34', 0); void k; });
    shape(x, [[30, -14], [26, 8], [10, 18], [-14, 18], [-40, 11], [-42, -2], [-20, -13], [6, -19]], b); shape(x, [[26, -6], [24, 8], [8, 16], [-14, 16], [-24, 8], [0, -2]], cream, 0); if (!PEN && PASS !== 1) for (var i = 0; i < 12; i++) { var px = -16 + (i % 4) * 10 + (i > 7 ? 4 : 0), py = 3 + Math.floor(i / 4) * 5; line(x, [[px, py], [px + 1, py + 3.4]], 1.6, 'rgba(110,74,50,0.7)'); }
    // 顔（こちらを向く）
    ell(x, 33, -14, 21, 20, 0, b); ell(x, 26, -13, 11, 13, 0.2, cream, 'rgba(90,64,46,0.5)', 1); ell(x, 41, -13, 11, 13, -0.2, cream, 'rgba(90,64,46,0.5)', 1); dot(x, 27.5, -15, 6.4, '#3c2c28'); dot(x, 40, -15, 6.4, '#3c2c28'); dot(x, 27.5, -15, 4.6, o.blink ? cream : '#efb548'); dot(x, 40, -15, 4.6, o.blink ? cream : '#efb548'); if (!o.blink) { dot(x, 28.1, -14.8, 3, '#1c1516'); dot(x, 40.6, -14.8, 3, '#1c1516'); dot(x, 27, -16.4, 1, '#fff8e8'); dot(x, 39.6, -16.4, 1, '#fff8e8'); }
    shape(x, [[31, -12], [36.4, -12], [35, -4], [33.6, -1.6], [32.2, -4]], '#d9a24a', undefined, 1);
    x.save(); x.translate(2, -10); owlWing(x, tl * (w > 0 ? 1 : -1), 1, '#a9835e', bar, wy); x.restore();
  }
  RV.owl = function (ctx, R, clock, S) {
    var t = R.t, a = life(R, 0.6), r0 = rel(R), tt = Math.max(0, t - 0.3), W2 = R.X1 - R.X0, v = 330 - r0, i;
    function pos(q) { var X = R.X0 - 30 + v * Math.min(q, W2 / v + 0.12) + (176 - r0) * Math.max(0, q - W2 / v - 0.12), u = (X - R.X0) / W2, x = R.SX(X), y; if (u < 0) y = R.b - 50 + u * 60; else if (u <= 1) y = at(R, u)[1] - 50; else y = R.b - 50 - (X - R.X1) * 0.46; return [x, y, u]; }
    peel(ctx, R, 40, '#cfe0d0', 0);
    past(ctx, S, function (c) {
      var p = pos(tt), q = pos(tt + 0.06), q0 = pos(Math.max(0, tt - 0.06)), ang = Math.atan2(q[1] - q0[1], (q[0] - q0[0]) + C.SCROLL * 0.12 + 0.01) * 0.75, u = p[2], far = sm(t, 4.1, 5.8), sc = lerp(1.12, 0.5, far), w = u < 0.62 ? lerp(0.95, 0.35, sm(u, 0.1, 0.62)) + 0.06 * sin(clock * 6) : sin((t - 1.6) * 7.4) * 0.95 * (1 - far * 0.3);
      if (p[0] > NX + 90) return; c.globalAlpha = a * (1 - far * 0.5);
      putStain(c, '#dfe8c8', p[0], p[1] - 10, 190 * sc, 150 * sc, 0.42 * sm(t, 0, 0.8));
      c.save(); c.translate(p[0], p[1] + sin(clock * 2) * 2); c.rotate(clamp(ang, -0.7, 0.8)); c.scale(sc, sc); dbl(c, function () { owl(c, w, { dive: win(u, 0.28, 0.46, 0.58, 0.78), blink: (clock % 2.6) < 0.12 }); }); c.restore();
      // 音のかわりに、羽が一枚ずつ
      for (i = 0; i < (R.grade > 1 ? 9 : 5); i++) { var tb = 0.9 + i * 0.42, f = t - tb; if (f < 0 || f > 3.4) continue; var pb = pos(Math.max(0, tb - 0.3)), fx = pb[0] - C.SCROLL * f * 0.94 - 10 + sin(f * 2.4 + i) * 22, fy = pb[1] + 14 + f * 26 + Math.cos(f * 4.8 + i) * 5; if (fx < 20) continue; c.save(); c.globalAlpha = a * 0.9 * (1 - sm(f, 2.4, 3.4)); c.translate(fx, fy); c.rotate(sin(f * 2.4 + i) * 0.9); limb(c, [[-12, 0], [0, -2], [12, 0]], [2, 7, 1.4], i % 2 ? '#e6d3ac' : '#b08c66', 'rgba(70,50,40,0.6)', 0.9); line(c, [[-14, 0.5], [12, 0]], 0.8, 'rgba(70,50,40,0.6)'); c.restore(); }
    });
    var p1 = pos(tt); if (p1[0] < 680) S.glow(p1[0], p1[1] - 10, 120, '#dcecc8', 0.16 * a); motes(ctx, S, R, 10, '#d8f0c0');
  };

  // ======== 四夜 ========
  var WHITE = '#fbf6e8', SEA = 'rgba(22,56,104,0.85)';
  // 泡（北斎ふうの爪）
  var foamS = Spr(4, 190, 150, 95, 128, function (x, f, i, r) {
    r = wc.rng(i * 17 + 3); var k, n = 11; PLAIN = true; shape(x, [[-70, 4], [-58, -16], [-36, -26], [-12, -34], [14, -34], [38, -26], [60, -14], [72, 4], [30, 12], [-34, 12]], WHITE, SEA, 1.3);
    for (k = 0; k < n; k++) { var u = k / (n - 1) * 2 - 1, bx = u * 56, by = -14 - (1 - u * u) * 18, d = u < 0 ? -1 : 1, L = 18 + r() * 34 + (1 - Math.abs(u)) * 26, a = -Math.PI / 2 + u * 0.95 + (r() - 0.5) * 0.3, ex = bx + Math.cos(a) * L, ey = by + sin(a) * L; limb(x, [[bx, by + 6], [lerp(bx, ex, 0.55) - d * 3, lerp(by, ey, 0.6)], [ex, ey], [ex + d * (6 + r() * 8), ey + 5 + r() * 6]], [16, 12, 7, 2], WHITE, SEA, 1.2); }
    for (k = 0; k < 16; k++) { var an = -Math.PI * (0.1 + 0.8 * r()), D = 60 + r() * 60; ell(x, Math.cos(an) * D * 0.8, -20 + sin(an) * D * 0.85, 1.4 + r() * 2.8, 1.2 + r() * 2.4, 0, WHITE, SEA, 0.7); }
    PLAIN = false; for (k = 0; k < 5; k++) line(x, [[-46 + k * 20, -8], [-40 + k * 20, -18 + (k % 2) * 4], [-32 + k * 20, -10]], 1.3, 'rgba(60,110,160,0.55)');
  });
  function drops(c, px, py, t, n, seed, sp, a) { if (t < 0 || t > 2.2) return; c.fillStyle = WHITE; c.strokeStyle = 'rgba(40,84,134,0.5)'; c.lineWidth = 0.7; for (var i = 0; i < n; i++) { var an = -Math.PI * (0.08 + 0.84 * hash(i, seed, 3)), v = sp * (0.35 + 0.75 * hash(i, seed, 4)), x = px + Math.cos(an) * v * t * 0.8, y = py + sin(an) * v * t + 190 * t * t, r = 1.2 + 3 * hash(i, seed, 5); if (y > py + 26) continue; c.globalAlpha = a * clamp(1.6 - t * 0.8, 0, 1); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); if (r > 2.6) c.stroke(); } }
  var WP = [[0, 0.018], [0.03, 0.066], [0.1, 0.112], [0.2, 0.142], [0.32, 0.156], [0.45, 0.146], [0.58, 0.118], [0.7, 0.084], [0.82, 0.052], [0.92, 0.032], [1, 0.022]];
  function whale(x, P, L, t) {
    var n = WP.length, up = [], dn = [], bl = [], i, N = []; for (i = 0; i < n; i++) { var p = P(WP[i][0]), q = P(WP[i][0] + 0.02), q0 = P(WP[i][0] - 0.02), dx = q0[0] - q[0], dy = q0[1] - q[1], l = Math.hypot(dx, dy) || 1, nx = dy / l, ny = -dx / l, w = WP[i][1] * L, wb = w * (i < 6 ? 1.1 : 0.92); N.push([p, nx, ny, w, dx / l, dy / l]); up.push([p[0] + nx * w, p[1] + ny * w]); dn.push([p[0] - nx * wb, p[1] - ny * wb]); if (i < 8) bl.push([p[0] - nx * w * (0.22 + i * 0.06), p[1] - ny * w * (0.22 + i * 0.06)]); }
    function Pn(i, k) { return [N[i][0][0] + N[i][1] * N[i][3] * k, N[i][0][1] + N[i][2] * N[i][3] * k]; }
    var body = '#2c4f82', dark = '#1d3a68', e = N[n - 1], bx = -e[4], by = -e[5], ax = e[1], ay = e[2], T0 = e[0], s = L * 0.01, fl = sin(t * 3.4) * 0.25;
    function F(u, v) { return [T0[0] + bx * u * s + ax * v * s, T0[1] + by * u * s + ay * v * s]; }
    // 奥のひれ、尾
    var pf = Pn(3, -0.6); limb(x, [pf, [pf[0] + N[3][4] * -L * 0.1 - N[3][1] * L * 0.1, pf[1] + N[3][5] * -L * 0.1 - N[3][2] * L * 0.1], [pf[0] - N[3][4] * L * 0.2 - N[3][1] * L * (0.2 + fl * 0.1), pf[1] - N[3][5] * L * 0.2 - N[3][2] * L * (0.2 + fl * 0.1)]], [L * 0.07, L * 0.06, L * 0.02], dark);
    shape(x, [F(-4, 2), F(6, 9), F(13, 19 + fl * 8), F(19, 24 + fl * 10), F(19, 12), F(16, 3), F(19, -8), F(20, -20 - fl * 8), F(13, -15), F(6, -7), F(-4, -2)], dark);
    shape(x, up.concat(dn.slice().reverse()), body);
    shape(x, bl.concat(dn.slice(0, 8).reverse()), '#f2ead6', 0);
    if (!PEN && PASS !== 1) { for (var k = 1; k < 6; k++) { var lp = []; for (i = 1; i < 7; i++) { var f = k / 6, a0 = bl[i], b0 = dn[i]; lp.push([lerp(a0[0], b0[0], f), lerp(a0[1], b0[1], f)]); } line(x, lp, 1.2, 'rgba(70,96,130,0.55)'); } line(x, [Pn(0, -0.4), Pn(1, -0.12), Pn(2, -0.16), Pn(3, -0.3)], 2, 'rgba(14,28,58,0.9)'); line(x, [Pn(2, 0.66), Pn(4, 0.72), Pn(6, 0.68)], 4, 'rgba(150,186,220,0.38)'); for (i = 0; i < 7; i++) { var kk = Pn(i % 3, 0.2 + 0.26 * (i % 3)); dot(x, kk[0] + (hash(i, 2, 6) - 0.5) * 8, kk[1] + (hash(i, 3, 6) - 0.5) * 8, 1.9, 'rgba(226,232,232,0.7)'); } var ey = Pn(3, -0.06); dot(x, ey[0], ey[1], L * 0.0145, '#0e1830'); dot(x, ey[0] + 0.8, ey[1] - 1, L * 0.005, '#fff8e8'); }
    var dfp = Pn(7, 0.9); shape(x, [Pn(6, 0.92), [dfp[0] + N[7][1] * L * 0.035, dfp[1] + N[7][2] * L * 0.035], Pn(8, 0.8)], dark);
    var pn = Pn(3, -0.78); limb(x, [pn, [pn[0] - N[3][4] * L * 0.04 - N[3][1] * L * 0.13, pn[1] - N[3][5] * L * 0.04 - N[3][2] * L * 0.13], [pn[0] - N[3][4] * L * (0.1 + fl * 0.12) - N[3][1] * L * 0.27, pn[1] - N[3][5] * L * (0.1 + fl * 0.12) - N[3][2] * L * 0.27]], [L * 0.085, L * 0.072, L * 0.02], body); if (!PEN && PASS !== 1) line(x, [[pn[0] - N[3][1] * L * 0.03, pn[1] - N[3][2] * L * 0.03], [pn[0] - N[3][4] * L * 0.05 - N[3][1] * L * 0.13, pn[1] - N[3][5] * L * 0.05 - N[3][2] * L * 0.13], [pn[0] - N[3][4] * L * (0.09 + fl * 0.11) - N[3][1] * L * 0.24, pn[1] - N[3][5] * L * (0.09 + fl * 0.11) - N[3][2] * L * 0.24]], 3.4, 'rgba(240,236,224,0.8)');
  }
  RV.whale = function (ctx, R, clock, S) {
    var t = R.t, a = life(R, 0.3), r0 = rel(R), W2 = r0 ? R.x1 - R.x0 : 380, L = r0 ? 170 : 250, b0 = R.b + R.a, H = r0 ? 170 : R.a * 2 + 120, yb = b0 + 74, uh = -0.06 + Math.max(0, t - 0.35) * 0.45, x0 = r0 ? R.x0 : R.x0 + 140 + C.SCROLL * 0.9 * t, i;
    function P(u) { return [x0 + W2 * u, yb - H * 0.5 * (1 - Math.cos(P2 * clamp(u, 0, 1)))]; }
    function cross(dir) { var u; if (dir > 0) { for (u = 0.05; u < 0.5; u += 0.02) { var p = P(u); if (p[1] < Y(p[0])) return p; } } else for (u = 0.95; u > 0.5; u -= 0.02) { p = P(u); if (p[1] < Y(p[0])) return p; } return P(0.5); }
    function Y(px) { return clamp(yl(px), 60, 560); }
    scan(R.sim); var A = cross(1), B = cross(-1), tA = 0.35 + ((A[0] - x0) / W2 + 0.06) / 0.45, tB = 0.35 + ((B[0] - x0) / W2 + 0.06) / 0.45, f = L / W2;
    past(ctx, S, function (c) {
      // 息の泡、水の下の影
      for (i = 0; i < 8; i++) { var q = t - i * 0.09; if (q < 0 || q > 1.1) continue; c.globalAlpha = a * 0.7 * (1 - q / 1.1); c.strokeStyle = WHITE; c.lineWidth = 1.4; c.beginPath(); c.arc(A[0] - 50 + i * 13, Y(A[0] - 50 + i * 13) + 34 - q * 34, 2 + (i % 3), 0, 7); c.stroke(); }
      c.globalAlpha = a; c.save(); above(c); if (uh > 0) dbl(c, function () { whale(c, function (s) { return P(uh - s * f); }, L, t); });
      if (uh > 0.1 && uh - f < 0.9) for (i = 0; i < 22; i++) { var d = mod(t * 1.3 + hash(i, 2, 9), 1), s = 0.1 + hash(i, 3, 9) * 0.8, pp = P(uh - s * f - d * 0.05); c.globalAlpha = a * 0.85 * (1 - d); c.fillStyle = WHITE; c.beginPath(); c.arc(pp[0] - 4 - d * 14, pp[1] + L * 0.1 + d * d * 90, 1.4 + 1.6 * hash(i, 4, 9), 0, 7); c.fill(); }
      c.restore();
      // 出る所、落ちる所のしぶき
      [[A, tA - 0.12, 1, 2.0], [B, tB - 0.05, 1.5, 2.4]].forEach(function (z, n) { var q = t - z[1]; if (q < 0 || q > z[3]) return; var g = sm(q, 0, 0.32) * (1 - 0.35 * sm(q, 0.5, z[3])), al = a * (1 - sm(q, z[3] * 0.5, z[3])), py = Y(z[0][0]) + 8; c.globalAlpha = al; put(c, foamS, n * 2, z[0][0] - 16 * z[2], py, 0.5 * z[2] * g); put(c, foamS, n * 2 + 1, z[0][0] + 20 * z[2], py + 2, 0.46 * z[2] * g, true); drops(c, z[0][0], py - 14, q, (R.grade > 1 ? 46 : 30) * z[2], n + 3, 250 * z[2], al); });
      // 尾が水をうつ
      var q2 = t - tB - 1.35; if (q2 > 0 && q2 < 1.5 && !r0) { var fx = B[0] + 66, fy = Y(fx) + 6, up = sin(clamp(q2 / 1.1, 0, 1) * Math.PI); c.save(); above(c); c.globalAlpha = a; c.translate(fx, fy + 62 - up * 62); c.rotate(-0.2 + q2 * 0.36); dbl(c, function () { limb(c, [[0, 60], [0, 20], [2, -8]], [34, 22, 13], '#2c4f82'); shape(c, [[2, -4], [-14, -14], [-36, -18], [-58, -34], [-46, -38], [-22, -36], [2, -22], [24, -36], [50, -38], [60, -32], [38, -17], [16, -13]], '#1d3a68'); }); c.restore(); }
    });
    motes(ctx, S, R, 14, '#cfe8ff');
  };
  var fishS = Spr(8, 104, 92, 56, 52, function (x, f) {
    var w = sin(f * P2) * 5, fin = 'rgba(176,212,230,0.86)', fin2 = 'rgba(120,170,204,0.86)', e = 'rgba(24,60,108,0.8)';
    shape(x, [[12, -4], [2, -22], [-14, -38 - w], [-30, -42 - w], [-28, -34 - w * 0.8], [-14, -18], [-4, -3]], fin2, e, 1.1); line(x, [[8, -6], [-8, -24], [-26, -38 - w]], 0.9, e); shape(x, [[-12, 4], [-20, 14], [-34, 18], [-30, 12], [-20, 4]], fin2, e, 1);
    shape(x, [[-36, -1], [-50, -14], [-46, -2], [-53, 16], [-40, 6]], '#4a7fae', e, 1.1);
    limb(x, [[38, 0], [22, -0.5], [-8, 0], [-38, 1]], [9, 17, 15, 5], '#3f74a8', e, 1.2); shape(x, [[36, 3], [18, 8], [-10, 8], [-34, 3], [-10, 2], [20, 1]], '#eef0e6', 0); if (PASS !== 1) line(x, [[24, 1], [-30, 1.6]], 1, 'rgba(255,255,255,0.8)');
    shape(x, [[15, -2], [8, -20], [-6, -36 + w * 0.6], [-24, -44 + w], [-40, -42 + w], [-36, -36 + w], [-20, -20], [-4, 0]], fin, e, 1.2); line(x, [[11, -4], [-4, -26], [-34, -41 + w]], 0.9, e); line(x, [[8, -3], [-8, -18], [-30, -36 + w]], 0.9, e); line(x, [[12, -6], [0, -28], [-20, -42 + w]], 0.9, e);
    dot(x, 31, -2, 3.2, '#f6f0dc'); dot(x, 31.6, -2, 1.9, '#14233f'); line(x, [[40, 1.6], [34, 3]], 1, e); line(x, [[24, -6], [22, 0], [24, 6]], 1, e);
  });
  RV.fish = function (ctx, R, clock, S) {
    var t = R.t, a = life(R, 0.3), r0 = rel(R), n = R.grade > 1 ? 11 : 8, i, j, W2 = R.X1 - R.X0, hopL = W2 / 2, v = 268 - r0; scan(R.sim);
    peel(ctx, R, 26, '#cfe4ee', 0);
    past(ctx, S, function (c) {
      for (i = n - 1; i >= 0; i--) {
        var tt = t - 0.25 - i * 0.24 - hash(i, 2, 7) * 0.16; if (tt < 0) continue; var lane = hash(i, 3, 7), sc = 0.72 + 0.5 * lane, X = R.X0 - 20 + v * tt, f = (X - R.X0) / hopL, h = Math.floor(f), q = f - h, hi = (R.a * 0.55 + 54 + lane * 44), gx = R.SX(X); if (h < 0 || h > 2) continue; if (gx > NX + 70) continue;
        var g0 = ground(R, R.X0 + h * hopL), g1 = ground(R, R.X0 + (h + 1) * hopL), y = lerp(g0, g1, q) + 22 - 4 * q * (1 - q) * hi - (h < 2 ? 4 * q * (1 - q) * R.a * 0.5 : 0), ang = Math.atan2(-4 * (1 - 2 * q) * (hi + R.a * 0.5), hopL) * 0.85;
        c.save(); above(c); c.globalAlpha = a * 0.5; c.fillStyle = WHITE; for (j = 1; j < 6; j++) { var b = q - j * 0.06; if (b < 0) break; c.beginPath(); c.arc(gx - j * 0.06 * hopL, lerp(g0, g1, b) + 22 - 4 * b * (1 - b) * (hi + R.a * 0.5) + 5 + j * 2.6, 2.4 - j * 0.28, 0, 7); c.fill(); }
        c.globalAlpha = a; put(c, fishS, clock * 16 + i * 3, gx, y, sc, false, ang + 0.001); c.restore();
        if (q < 0.18) { c.globalAlpha = a * (1 - q / 0.18); put(c, foamS, i, gx - q * hopL, g0 + 6, 0.32 * sc + q); drops(c, gx - q * hopL, g0 - 4, q * hopL / v, 9, i + 20, 170, a); }
        if (q > 0.9) { c.globalAlpha = a * (q - 0.9) * 10; put(c, foamS, i + 1, gx + 8, g1 + 6, 0.36 * sc); }
      }
    });
    motes(ctx, S, R, 10, '#cfe8ff');
  };

  // ======== 五夜 ========
  // 黒絵の壺のアキレス
  var BLK = '#2e1f1b', OCH = '#e9b877', WIN = '#93382f';
  function achilles(x, ph) {
    var ink = 'rgba(233,196,138,0.9)', l = 29, hip = [0, -56 - Math.abs(Math.cos(ph * P2)) * 4], sh = [11, hip[1] - 36];
    function leg(off, c) { var f = foot(ph + off, 0.36, 72, 26), k = ik(hip[0], hip[1], f[0], f[1], l, l, 1); limb(x, [hip, k, [f[0], f[1] - 2]], [17, 12, 6.4], c, ink, 1); limb(x, [[f[0] - 4, f[1] - 2], [f[0] + 11, f[1] - 1]], [6, 3.6], c, ink, 1); line(x, [[k[0] + 2, k[1] + 4], [lerp(k[0], f[0], 0.8) + 1.4, lerp(k[1], f[1], 0.8)]], 1.2, OCH); }
    // 槍と奥の腕
    limb(x, [[-50, sh[1] + 20], [20, sh[1] + 4], [92, sh[1] - 12]], [2.6, 3, 2.6], '#6a4630', ink, 0.8); flat(x, [[90, sh[1] - 14], [112, sh[1] - 17], [91, sh[1] - 8]], '#cfd0c8', ink, 0.9);
    var hk = ik(sh[0], sh[1] + 4, 32, sh[1] + 2, 18, 18, -1); limb(x, [[sh[0], sh[1] + 4], hk, [32, sh[1] + 2]], [10, 8, 6], BLK, ink, 1);
    leg(0.5, '#3c2a24'); shape(x, [[hip[0] - 10, hip[1] + 4], [hip[0] - 11, hip[1] - 14], [sh[0] - 13, sh[1] + 4], [sh[0] - 2, sh[1] - 4], [sh[0] + 9, sh[1] + 4], [hip[0] + 13, hip[1] - 12], [hip[0] + 11, hip[1] + 4]], BLK, ink, 1);
    leg(0, BLK); flat(x, [[hip[0] - 12, hip[1] - 8], [hip[0] + 13, hip[1] - 8], [hip[0] + 20, hip[1] + 16], [hip[0] + 6, hip[1] + 13], [hip[0] - 4, hip[1] + 17], [hip[0] - 18, hip[1] + 13]], WIN, ink, 1); for (var i = 0; i < 5; i++) line(x, [[hip[0] - 9 + i * 5.4, hip[1] - 6], [hip[0] - 13 + i * 7.4, hip[1] + 13]], 1, OCH); line(x, [[hip[0] - 12, hip[1] - 8], [hip[0] + 13, hip[1] - 8]], 2, OCH);
    // 兜と飾り毛
    var hx = sh[0] + 6, hy = sh[1] - 16; shape(x, [[hx + 15, hy - 18], [hx + 2, hy - 29], [hx - 15, hy - 26], [hx - 25, hy - 8], [hx - 27, hy + 14], [hx - 20, hy + 12], [hx - 16, hy - 4], [hx - 8, hy - 15], [hx + 4, hy - 17]], WIN, ink, 1); for (i = 0; i < 6; i++) { var an = -0.5 - i * 0.42; line(x, [[hx - 3 + Math.cos(an) * 14, hy + sin(an) * 14 + 2], [hx - 3 + Math.cos(an) * 24, hy + sin(an) * 25 + 2]], 1, OCH); }
    limb(x, [[hx - 6, hy + 12], [hx - 2, hy + 4]], [11, 12], BLK, ink, 1); shape(x, [[hx - 12, hy - 4], [hx - 8, hy - 13], [hx + 2, hy - 16], [hx + 11, hy - 11], [hx + 13, hy - 2], [hx + 11, hy + 12], [hx + 4, hy + 11], [hx + 1, hy + 3], [hx - 4, hy + 10], [hx - 12, hy + 8]], BLK, ink, 1); limb(x, [[hx + 2, hy - 1.6], [hx + 11, hy - 2.4]], [4.4, 3], OCH, 0); line(x, [[hx - 10, hy - 6], [hx - 2, hy - 8], [hx + 10, hy - 7]], 1.2, OCH);
    // 円い盾
    var dx = 4, dy = sh[1] + 20; ell(x, dx, dy, 26, 27, 0, BLK, ink, 1.4); if (PASS !== 1) { x.strokeStyle = PEN ? PCOL : OCH; x.lineWidth = 1.6; x.beginPath(); x.ellipse(dx, dy, 22, 23, 0, 0, 7); x.stroke(); var sp = []; for (i = 0; i <= 26; i++) { var q = i / 26 * 12.6, rr = 1 + q * 1.22; sp.push([dx + Math.cos(q) * rr, dy + sin(q) * rr]); } line(x, sp, 2, '#f3dcae'); }
  }
  function tortoise(x, ph) {
    var sk = '#8a8a4e', d = '#6a6a3c';
    [[0.5, 22], [0.25, -20]].forEach(function (q) { var f = foot(ph + q[0], 0.62, 13, 5); limb(x, [[q[1], -13], [q[1] + f[0] * 0.6 + 2, -6], [q[1] + f[0], f[1] - 1]], [13, 10, 9], d); });
    limb(x, [[-32, -10], [-40, -6], [-46, -3]], [8, 5, 2], sk);
    limb(x, [[26, -14], [38, -21 + sin(ph * P2) * 1.4], [45, -28 + sin(ph * P2) * 1.6]], [13, 11, 11], sk); ell(x, 49, -30 + sin(ph * P2) * 1.6, 10, 8, -0.1, sk); dot(x, 52, -32 + sin(ph * P2) * 1.6, 1.9, '#241c18'); line(x, [[58, -27.6 + sin(ph * P2) * 1.6], [53, -25.6 + sin(ph * P2) * 1.6], [48, -26 + sin(ph * P2) * 1.6]], 1.1, '#4a4430');
    shape(x, [[-35, -10], [-33, -26], [-20, -40], [0, -46], [19, -40], [32, -25], [34, -10], [20, -5], [-20, -5]], '#a8763f'); line(x, [[-34, -13], [0, -9], [34, -13]], 3.4, '#7a5430');
    if (!PEN && PASS !== 1) { [[-20, -24, 9], [0, -29, 10.5], [20, -24, 9], [-10, -38, 6.4], [10, -38, 6.4]].forEach(function (q) { var p = [], i; for (i = 0; i < 6; i++) { var a = i / 6 * P2 + 0.52; p.push([q[0] + Math.cos(a) * q[2], q[1] + sin(a) * q[2] * 0.8]); } poly(x, p); x.fillStyle = 'rgba(226,176,96,0.75)'; x.fill(); x.strokeStyle = 'rgba(84,50,28,0.8)'; x.lineWidth = 1.2; x.stroke(); }); }
    [[0, 18], [0.75, -24]].forEach(function (q) { var f = foot(ph + q[0], 0.62, 13, 5); limb(x, [[q[1], -13], [q[1] + f[0] * 0.6 + 2, -6], [q[1] + f[0], f[1] - 1]], [14, 11, 10], sk); });
  }
  var achS = Spr(14, 200, 160, 72, 146, function (x, f) { achilles(x, f); }), torS = Spr(12, 124, 70, 56, 58, function (x, f) { tortoise(x, f); });
  RV.tortoise = function (ctx, R, clock, S) {
    var t = R.t, a = life(R, 0.6), r0 = rel(R), i, D0 = Math.min(250, (R.X1 - R.X0) * 0.55), tau = 0.95, XT = R.X0 + (R.X1 - R.X0) * 0.6 + (128 - r0) * t, D = D0 * Math.pow(2, -Math.max(0, t - 0.5) / tau), XA = XT - D - 44 - 10;
    peel(ctx, R, 60, '#8a4a30', 0);
    past(ctx, S, function (c) {
      function sl(X) { return clamp(Math.atan2(ground(R, X + 16) - ground(R, X - 16), 32), -0.8, 0.8); }
      // 半分、また半分。通りすぎた所に、残像と印
      for (i = 0; i < 6; i++) { var tk = 0.5 + i * tau; if (t < tk) break; var Xk = R.X0 + (R.X1 - R.X0) * 0.6 + (128 - r0) * tk - D0 * Math.pow(2, -i) - 54, gx = R.SX(Xk), gy = ground(R, Xk); if (gx < -80) continue; var ga = a * (1 - sm(t, tk + 2.2, tk + 3.4)); c.globalAlpha = ga * 0.2; put(c, achS, i * 3 + 1, gx, gy, 0.98); c.globalAlpha = ga * 0.85; c.strokeStyle = '#8a3a2c'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(gx + 20, gy + 5); c.lineTo(gx + 20, gy + 20); c.stroke(); if (i) { var px = R.SX(R.X0 + (R.X1 - R.X0) * 0.6 + (128 - r0) * (tk - tau) - D0 * Math.pow(2, 1 - i) - 54) + 20; c.lineWidth = 1.4; c.beginPath(); c.moveTo(px + 3, gy + 15); c.quadraticCurveTo((px + gx + 20) / 2, gy + 21, gx + 17, gy + 15); c.stroke(); } }
      c.globalAlpha = a; var x1 = R.SX(XT), x0 = R.SX(XA); c.save(); grow(c, -60, NX + 20, Math.max(ground(R, XA), ground(R, XT)) + 4, 330, sm(t, -0.1, 0.9), 6);
      putStain(c, '#f3d2a2', x0 + 6, ground(R, XA) - 56, 170, 140, 0.62);
      if (x1 < NX + 40) { c.save(); c.translate(x1, ground(R, XT) + 2); c.rotate(sl(XT) * 0.9); put(c, torS, XT * 0.085, 0, 0, 1.06); c.restore(); }
      c.save(); c.translate(x0, ground(R, XA) + 1); c.rotate(sl(XA) * 0.3); put(c, achS, XA * 0.098, 0, 0, 0.98); c.restore(); c.restore();
      for (i = 0; i < 6; i++) { var q = mod(t * 2 + i / 6, 1); c.globalAlpha = a * 0.5 * (1 - q) * clamp(D / 40, 0.2, 1); c.fillStyle = '#f0e0c0'; c.beginPath(); c.arc(x0 - 22 - q * 34, ground(R, XA - 26) - 4 - q * 10, 2.6 + q * 6, 0, 7); c.fill(); }
    });
    motes(ctx, S, R, 12, '#ffdca0');
  };
  function feather(x, x0, y0, ang, len, w, col) { x.save(); x.translate(x0, y0); x.rotate(ang); limb(x, [[0, 0], [len * 0.5, 1], [len, 0]], [w * 0.7, w, w * 0.2], col, 'rgba(120,88,60,0.75)', 0.9); x.restore(); }
  // 羽は鳥の羽を蝋で留めた色（真っ白にしない。天使の羽に見えないように）
  var WAX = ['#f0dcb2', '#e2c38c', '#d3ab74'];
  function waxWing(x, w, keep, o) {
    var tip = [-18 - 12 * (1 - Math.abs(w)), -78 * w], mid = [10, -40 * w], i, N = 13, rot = w > 0 ? 0 : 0;
    for (i = 0; i < N; i++) { if (hash(i, o.seed, 4) > keep) continue; var f = i / (N - 1), bx = (1 - f) * (1 - f) * 4 + 2 * f * (1 - f) * mid[0] + f * f * tip[0], by = 2 * f * (1 - f) * mid[1] + f * f * tip[1], an = Math.PI - (w * 0.2) + (f - 0.4) * 0.95 * w; feather(x, bx, by, an + rot, lerp(34, 50, sin(f * 2.6)), 12, o.dark ? '#c9ad80' : WAX[i % 3]); }
    for (i = 0; i < 8; i++) { if (hash(i, o.seed + 1, 4) > keep) continue; f = i / 8; bx = (1 - f) * (1 - f) * 4 + 2 * f * (1 - f) * mid[0] + f * f * tip[0]; by = 2 * f * (1 - f) * mid[1] + f * f * tip[1]; feather(x, bx + 2, by, Math.PI - w * 0.2 + (f - 0.4) * 0.8 * w, 22, 9, o.dark ? '#d9bf94' : '#ead2a6'); }
    if (keep > 0.1) limb(x, [[4, 0], [mid[0] * 0.86, mid[1] * 0.98], [tip[0] + 2, tip[1] * 0.98]], [8, 6.4, 3], '#e8b24e', 'rgba(130,84,30,0.7)', 1);
  }
  function icarus(x, w, keep, k) {
    var sk = '#dca878', sd = '#bf8a5e', i; x.save(); x.translate(4, -4); waxWing(x, w * 0.92, keep, { seed: 3, dark: true }); x.restore();
    limb(x, [[-16, 6], [-34, 10 + k * 8], [-52, 10 + k * 16]], [12, 9, 5], sd); limb(x, [[-16, 8], [-36, 15 - k * 3], [-56, 18 - k * 8]], [13, 9.4, 5.4], sk);
    limb(x, [[18, -4], [30, 4], [40, 12 + k * 4]], [8, 6.4, 5], sd);
    shape(x, [[20, -10], [22, 2], [6, 10], [-12, 13], [-28, 18], [-32, 8], [-18, -2], [0, -8]], '#f3ead6'); line(x, [[-8, -4], [-12, 12]], 2.6, '#b0533c'); line(x, [[-18, 2], [-26, 15]], 1, 'rgba(120,100,80,0.6)'); line(x, [[-13, 2], [-20, 15]], 1, 'rgba(120,100,80,0.6)');
    limb(x, [[18, -6], [27, -9]], [8, 8], sk); ell(x, 32, -13, 9.4, 9.8, 0, sk); shape(x, [[40, -19], [32, -25], [22, -20], [20, -10], [26, -12], [30, -17]], '#5a3a28', 0); line(x, [[26, -22], [34, -22], [40, -18]], 1.8, '#8fa648'); dot(x, 37, -14, 1.4, '#2a2022'); line(x, [[38, -8.6], [41, -9.4]], 1, '#8a4a38');
    limb(x, [[16, -3], [27, 8], [34, 17 - k * 4]], [9, 7, 5], sk); waxWing(x, w, keep, { seed: 7 }); void i;
  }
  RV.icarus = function (ctx, R, clock, S) {
    var t = R.t, a = life(R, 0.5), r0 = rel(R), k = r0 ? 0 : 0.5, sx = C.SCROLL * k * t, i, TP = 2.35, u = t < 0.25 ? 0 : t < TP ? lerp(0, 0.66, Math.pow((t - 0.25) / (TP - 0.25), 0.9)) : 0.66 + 0.34 * Math.pow(Math.min(1, (t - TP) / 1.5), 1.25), keep = 1 - sm(t, TP - 0.8, TP + 0.5), gone = sm(t, TP + 0.35, TP + 1.15), lift = 46;
    function pos(q) { var p = at(R, q); return [p[0] + sx, p[1] - lift]; }
    peel(ctx, R, lift, '#e8b24e', sx); var p = pos(u), pa = pos(Math.max(0, u - 0.02)), pb = pos(Math.min(1, u + 0.02)), ang = Math.atan2(pb[1] - pa[1], pb[0] - pa[0]), top = pos(0.66);
    past(ctx, S, function (c) {
      c.globalAlpha = a * 0.5 * sm(t, 0.2, 1); c.strokeStyle = '#f2d08a'; c.lineWidth = 2; c.setLineDash([3, 7]); c.beginPath(); for (i = 0; i <= 40; i++) { var q = u * i / 40, z = pos(q); if (i) c.lineTo(z[0], z[1]); else c.moveTo(z[0], z[1]); } c.stroke(); c.setLineDash([]);
      if (gone < 0.99) { c.save(); c.globalAlpha = a * (1 - gone); putStain(c, '#fff3d4', p[0], p[1] - 6, 190, 170, 0.55 * keep); c.translate(p[0], p[1]); c.rotate(clamp(ang, -0.85, 0.9) * (t > TP ? 0.9 : 1)); c.scale(1.12, 1.12); dbl(c, function () { icarus(c, keep > 0.35 ? lerp(0.25, 1, 0.5 + 0.5 * sin(t * 8.6)) * 1.0 : 0.82, keep, sin(t * 5)); }); c.restore(); }
      // ほどけた羽。落ちた先でも、羽だけが舞う
      var n = R.grade > 1 ? 44 : 30; for (i = 0; i < n; i++) { var tb = TP - 0.8 + i / n * 2.1, f = t - tb; if (f < 0) continue; var ub = tb < TP ? 0.66 * Math.pow((tb - 0.25) / (TP - 0.25), 0.9) : 0.66 + 0.34 * Math.pow(Math.min(1, (tb - TP) / 1.5), 1.25), pp = at(R, ub), bx = pp[0] + sx - 20 + (hash(i, 2, 8) - 0.5) * 60, by = pp[1] - lift - 14 + (hash(i, 3, 8) - 0.5) * 50, w = 1.5 + hash(i, 4, 8), fx = bx + sin(f * w * 1.8 + i) * 26 - f * 8, fy = by + f * (20 + 16 * hash(i, 5, 8)) + Math.cos(f * w * 3.6 + i) * 7, gy = ground(R, R.sim.penX() + fx - NX) - 4; if (fy > gy) fy = gy; if (fx > NX - 20 || fx < 10) continue; c.save(); c.globalAlpha = a * Math.min(1, f * 5); c.translate(fx, fy); c.rotate(sin(f * w * 1.8 + i) * 1.1 + hash(i, 6, 8) * 0.6); limb(c, [[-12, 0], [0, -1], [12, 0]], [2, 7.6, 1.6], WAX[i % 3], 'rgba(120,88,60,0.75)', 0.9); line(c, [[-14, 0], [11, 0]], 0.8, 'rgba(120,88,60,0.6)'); c.restore(); }
    });
    if (top[0] < 690 && top[0] > 40) S.glow(top[0] + 10, top[1] - 34, 150, '#ffdf8a', 0.5 * a * win(t, 0.8, TP, TP + 0.6, TP + 1.8)); motes(ctx, S, R, 14, '#ffe3a0');
  };

  // ======== 景色の動くもの: 共通の部品 ========
  var horseS = Spr(12, 130, 100, 64, 92, function (x, f) { horse(x, f, 1, '#a07a5e', '#76584a', 52); });
  var girS = Spr(12, 120, 200, 52, 190, function (x, f) { giraffe(x, { h: 88, ph: f }); });
  var flamS = Spr(8, 110, 90, 54, 46, function (x, f) { bird(x, { s: 44, f: Math.cos(f * P2), c: '#f2aba0', w: '#ee9590', w2: '#d97a7e', neck: 0.52, leg: 0.52, bl: 0.14, bk: '#4a3a3a', lc: '#e28a7a' }); });
  var doveS = Spr(8, 70, 64, 34, 34, function (x, f) { bird(x, { s: 26, f: Math.cos(f * P2), c: '#f6f1e6', w: '#ece6da', w2: '#cfcac4', bk: '#c9875a' }); });
  var swiftS = Spr(6, 60, 44, 30, 22, function (x, f) { var w = Math.cos(f * P2); shape(x, [[12, 0], [4, -3], [-12 + w * 2, -14 - w * 4], [-24, -16 - w * 6], [-8, -2], [-16, 3], [-6, 4], [-24, 14 + w * 6], [-12 + w * 2, 12 + w * 4], [4, 3]], '#3b3a46', 0); });
  var gullS = Spr(8, 90, 70, 44, 36, function (x, f) { bird(x, { s: 34, f: Math.cos(f * P2) * 0.9, span: 1.3, c: '#f4f1e8', w: '#e8e4da', w2: '#b9bcc4', bk: '#e0a64a' }); });
  var chidS = Spr(6, 60, 50, 28, 26, function (x, f) { bird(x, { s: 22, f: Math.cos(f * P2), span: 1.15, c: '#f4efe2', w: '#ece8de', w2: '#9fb2c4', hc: '#e9e2d0', bk: '#3a3a40' }); });
  var craneS = Spr(8, 130, 80, 64, 40, function (x, f) { bird(x, { s: 46, f: Math.cos(f * P2) * 0.8, span: 1.25, c: '#f2efe6', w: '#ece8de', w2: '#3c3a40', neck: 0.6, leg: 0.6, bl: 0.2, hc: '#d4473a', bk: '#6a6a50', lc: '#3c3a40' }); });
  var eagleS = Spr(6, 120, 80, 60, 40, function (x, f) { bird(x, { s: 44, f: Math.cos(f * P2) * 0.4 + 0.25, span: 1.45, c: '#7a5a40', w: '#6a4c36', w2: '#4f3a2c', hc: '#efe4cc', bk: '#e0b04a' }); });
  // 景色の群れ: n 羽, (x,y) 先頭, 間隔, 羽ばたき
  function flock(c, s, n, x, y, gap, t, k, flip, v) { for (var i = 0; i < n; i++) { var side = i % 2 ? 1 : -1, j = Math.ceil(i / 2), px = x + (flip ? -1 : 1) * -j * gap, py = y + side * j * gap * (v || 0.5) + sin(t * 1.3 + i) * 3; if (px < -40 || px > C.W + 40) continue; put(c, s, t * 9 + i * 1.7, px, py, k, flip); } }
  function wobble(t, i) { return sin(t * 0.9 + i * 1.7) * 0.5 + sin(t * 2.3 + i) * 0.3; }

  // ======== 一夜 灰（ラエトリ） ========
  var STR = {};
  STR.ash = Strip({ par: 0.3, seed: 11, oct: [[1, 10], [3, 6], [7, 3]], hill: { c: '#c7a9a2', c2: '#d9bba6', a: 0.8, n: 9, edge: 0.24, gt: 70, base: 0.42, fa: 0.6, fb: 0.25 },
    props: [[90, 50, function (c, q) { T.acacia(c, q, 44, '#8f8a58'); }], [330, 40, function (c, q) { T.acacia(c, q, 34, '#8f8a58'); }], [610, 50, function (c, q) { T.acacia(c, q, 50, '#868250'); }], [700, 30, function (c, q) { wc.wash(c, [[-12, 2], [-8, -14], [-2, -26], [4, -16], [10, 2]], { c: '#b08a6e', a: 0.9, n: 6, v: 0.1, r: q, edge: 0.3 }); }], [940, 50, function (c, q) { T.acacia(c, q, 40, '#8f8a58'); }], [1160, 40, function (c, q) { T.acacia(c, q, 30, '#8f8a58'); }]].concat(range(26).map(function (i) { return [i * 49 + 13, 20, function (c, q) { T.grass(c, q, 9 + q() * 7, '#a99260', 5); }, 3]; })) });
  var puffS = Spr(6, 150, 130, 75, 65, function (x, f, i, r) {
    if (PASS === 1) return; if (PEN) { for (var k = 0; k < 4; k++) { x.beginPath(); x.arc(-30 + k * 20, -10 + (k % 2) * 12, 22 + k * 3, Math.PI * 0.9, Math.PI * 2.1); x.strokeStyle = PCOL; x.lineWidth = 1.2; x.stroke(); } return; }
    r = wc.rng(i * 13 + 5); for (k = 0; k < 6; k++) wc.blob(x, (r() - 0.5) * 70, (r() - 0.5) * 50, 26 + r() * 16, 22 + r() * 12, { c: k < 3 ? '#8e7d8e' : '#a6919a', c2: '#bba6a6', a: 0.62, n: 6, r: r, v: 0.36, edge: 0.18, ec: '#5e4e60' }); wc.blob(x, -6, 22, 46, 18, { c: '#e0906a', a: 0.4, n: 5, r: r, v: 0.4 });
  }, 1.4);
  var grassF = Spr(3, 240, 96, 120, 92, function (x, f, i, r) { if (PASS === 1) return; r = wc.rng(i * 7 + 2); for (var k = 0; k < 9; k++) { x.save(); x.translate(-100 + k * 25 + r() * 10, 0); T.grass(x, r, 56 + r() * 40, i === 1 ? '#6f6a46' : '#8a7a4c', 6); x.restore(); } }, 1.5);
  var branchF = Spr(2, 340, 110, 170, 0, function (x, f, i, r) { if (PASS === 1) return; r = wc.rng(i * 5 + 9); wc.ink(x, [[-170, 6], [-60, 20], [60, 14], [170, 30]], 9, '#4a3a34', 0.95, r); for (var k = 0; k < 5; k++) wc.wash(x, [[-150 + k * 70, 22], [-120 + k * 70, 40 + r() * 14], [-60 + k * 70, 46 + r() * 16], [-30 + k * 70, 26]], { c: '#6f7042', c2: '#55573a', a: 0.92, n: 7, v: 0.22, r: r, edge: 0.3 }); }, 1.5);
  function volcanoX(cam) { var v = 830 - cam * 0.08; while (v < -300) v += 1280; return v; }
  function plume(c, t, vx, S) {
    var E = 21.2, i, k = sm(t, E, E + 1.2); if (vx > C.W + 200) return;
    // いつもの細い煙
    for (i = 0; i < 4; i++) { var q = mod(t * 0.16 + i / 4, 1); c.globalAlpha = 0.34 * sin(q * Math.PI) * (1 - k * 0.5); put(c, puffS, i, vx - 4 - q * 26, 160 - q * 70, 0.24 + q * 0.32); }
    if (t < E) { c.globalAlpha = 1; return; }
    // 噴煙（古いものほど上で広がる）
    for (i = 0; i < 40; i++) { var tb = E + 0.5 + i * 0.22, tau = t - tb; if (tau < 0) break; var h = 1 - Math.exp(-tau * 0.62), sp = (hash(i, 3, 3) - 0.5) * 2, um = sm(h, 0.55, 0.98), x = vx + sp * 14 * h + sp * 150 * um * (1 - Math.exp(-tau * 0.25)) - tau * 9, y = 164 - 136 * h - um * 6 + hash(i, 4, 3) * 14 * um; c.globalAlpha = Math.min(1, tau * 2.5) * (0.92 - 0.25 * um); put(c, puffS, i, x, y, (0.2 + 0.62 * h) * (1 + 0.5 * um), i % 2 === 1); }
    c.globalAlpha = 1;
  }
  SC.ash = {
    prep: mkPrep('ash'),
    back: function (ctx, sim, clock, SX, S) {
      if (!Q.ash) Q.ash = stripJobs(STR.ash).concat(warm(horseS), warm(eleS), warm(calfS), warm(girS), warm(flamS), warm(puffS));
      pump('ash'); scan(sim); var t = sim.stageT(), cam = sim.penX(), st = STR.ash, y = base(sim, clock, 206, 344, 30), vx = volcanoX(cam), E = 21.2, i;
      both(ctx, S, function (c, pen) {
        plume(c, t, vx, S);
        // フラミンゴの群れ
        [[2, 0.62, 118, 9], [16.5, 0.5, 92, 7]].forEach(function (f, n) { var x = 760 - 58 * (t - f[0]); if (t > f[0] && x > -260) flock(c, flamS, f[3], x, f[2] + wobble(t, n) * 8, 26, t + n, f[1], true, 0.36); });
        drawStrip(c, st, cam, y, pen);
        function on(x) { return y + ridge(st, x, cam); }
        // ゾウの家族、キリン
        [[0, 1], [1, 0.62], [2, 1], [3, 0.92]].forEach(function (e, n) { var x = 520 - 17 * t + n * 62 - (n === 1 ? 30 : 0); if (!seen(x, pen, 70)) return; put(c, e[1] < 0.7 ? calfS : eleS, t * 7 + n * 3.3, x, on(x) + 2, e[1] < 0.7 ? 0.6 : 0.46 * e[1]); });
        [[7, 0, 1], [7.6, 46, 0.86], [8.4, 80, 0.56]].forEach(function (g, n) { var x = 760 - 24 * (t - g[0]) + g[1]; if (t < g[0] || !seen(x, pen, 60)) return; put(c, girS, t * 5 + n * 4, x, on(x) + 2, 0.5 * g[2], true); });
        // 逃げるヒッパリオンの群れ（噴火のあと）と、はじめの小さな群れ
        for (i = 0; i < 13; i++) { var tb = E + 1.2 + hash(i, 1, 7) * 2.4, x = 770 + hash(i, 2, 7) * 60 - 172 * (t - tb); if (t < tb || !seen(x, pen, 50)) continue; var sc = 0.52 + 0.2 * hash(i, 3, 7); put(c, horseS, t * 15 + i * 2.7, x, on(x) + 3 + hash(i, 4, 7) * 8, sc, true); if (!pen) { c.globalAlpha = 0.35; c.fillStyle = '#e8d6c4'; c.beginPath(); c.ellipse(x + 26, on(x) - 4, 18, 7, 0, 0, 7); c.fill(); c.globalAlpha = 1; } }
        for (i = 0; i < 5; i++) { var x2 = 780 + i * 36 - 150 * (t - 4.6); if (t < 4.6 || !seen(x2, pen, 50)) continue; put(c, horseS, t * 14 + i * 3, x2, on(x2) + 3, 0.5, true); }
      });
      // 夜明けの日と、火口の赤い光
      if (vx < 690) { var k = sm(t, E, E + 1.4); S.glow(vx, 170, 90, '#ff7a3a', 0.55 * k + 0.08 * sin(clock * 3) * k); S.glow(vx, 120, 160, '#ff9a5a', 0.22 * k); }
      S.glow(500, 262, 150, '#ffd9a0', 0.18 + 0.04 * sin(clock * 0.7));
    },
    front: function (ctx, sim, clock, SX, S) {
      var cam = sim.penX(), t = sim.stageT(); past(ctx, S, function (c) {
        rows(cam, 380, 1.45, 3, 130, function (x, k) { c.save(); c.translate(x, C.H + 14); c.rotate(sin(clock * 1.3 + k) * 0.03); c.globalAlpha = 0.92; c.drawImage(img(grassF, k), -120, -92, 240, 96); c.restore(); });
        rows(cam, 1100, 1.3, 5, 180, function (x, k) { c.globalAlpha = 0.95; put(c, branchF, k, x, -14 + sin(clock + k) * 2, 0.9, k % 2 === 1); });
        // ハチクイが速く横切る
        var q = mod(t, 7.3) / 0.9, n = Math.floor(t / 7.3); if (q < 1) { var bx = 700 - q * 760, by = 140 + hash(n, 2, 3) * 70 + sin(q * Math.PI) * 50; c.globalAlpha = 1; c.save(); c.translate(bx, by); c.scale(-1, 1); c.drawImage(img(swiftS, clock * 14), -30, -22, 60, 44); c.restore(); }
      });
    },
    mood: function (sim) { var t = sim.stageT(); if (t < 21) return [[1.08, 0.92, 1.02], 0.2 * (1 - sm(t, 0, 8))]; return [[1.16, 0.74, 0.62], 0.48 * sm(t, 21.2, 27)]; }
  };

  // ======== 二夜 丘（パドヴァ 1604） ========
  STR.slope = Strip({ par: 0.3, seed: 23, oct: [[1, 12], [2, 9], [5, 4]], hill: { c: '#b4b97a', c2: '#cbc07c', a: 0.84, n: 9, edge: 0.24, gt: 70, base: 0.5, fa: 0.6, fb: 0.25 },
    props: [[120, 30, function (c, q) { T.cypress(c, q, 46, '#5e7a52'); }], [146, 30, function (c, q) { T.cypress(c, q, 36, '#5e7a52'); }], [300, 60, function (c, q) { T.house(c, q, 30, 18, '#efdcb4', '#b8683f'); c.translate(26, 0); T.round(c, q, 30, '#8d9a54'); }], [520, 30, function (c, q) { T.round(c, q, 34, '#8b9a4e'); }], [760, 30, function (c, q) { T.cypress(c, q, 40, '#5e7a52'); }], [980, 60, function (c, q) { wc.blob(c, 0, -8, 12, 9, { c: '#e0c06a', a: 0.9, n: 6, r: q, edge: 0.3 }); wc.blob(c, 26, -7, 10, 8, { c: '#e0c06a', a: 0.9, n: 6, r: q, edge: 0.3 }); }], [1150, 40, function (c, q) { T.cypress(c, q, 50, '#5e7a52'); }]].concat(range(14).map(function (i) { return [600 + i * 20, 14, function (c, q) { wc.ink(c, [[-6, 0], [6, -1]], 2, '#6f7a3c', 0.8, q); T.grass(c, q, 8, '#7f8a40', 3); }, 4]; })).concat(range(20).map(function (i) { return [i * 64 + 30, 20, function (c, q) { T.wheat(c, q, 10 + q() * 5, '#d9b554'); }, 3]; })) });
  var sheepS = Spr(8, 50, 34, 22, 28, function (x, f, i) { sheep(x, f, i >= 6 ? 1 : 0); });
  var shepS = Spr(10, 70, 90, 30, 86, function (x, f) { man(x, { h: 60, ph: f, cloth: '#7a5a44', robe: 0.6, hat: brim('#c9a35e'), arm: [[0.26, -0.16], [0.12, 0.2]] }); line(x, [[22, -58], [26, 2]], 2, '#5a4030'); line(x, [[22, -58], [17, -66], [22, -72]], 2, '#5a4030'); });
  var dogSs = Spr(10, 60, 44, 28, 38, function (x, f) { dog(x, f, 1, 24); });
  var kidS = Spr(10, 60, 80, 26, 76, function (x, f) { man(x, { h: 52, ph: f, run: 1, hr: 0.125, cloth: '#b0533c', robe: 0.4, hair: '#4a342c', arm: [[0.3, -0.36], [0.06, 0.22]] }); });
  var farmS = Spr(12, 110, 90, 46, 84, function (x, f) { var a = sin(f * P2); man(x, { h: 58, still: 1, cloth: '#8a6a4a', robe: 0.3, lean: 0.18, hat: brim('#d8b46a'), arm: [[0.32 + a * 0.2, 0.1 - a * 0.1], [0.28 + a * 0.22, 0.04 - a * 0.1]] }); var hx = 24 + a * 12, hy = -34 - a * 6; line(x, [[hx - 26, hy - 6], [hx + 10, hy + 12]], 2, '#6a4a30'); limb(x, [[hx + 10, hy + 12], [hx - 4, hy + 24], [hx - 26, hy + 22]], [3, 2.6, 0.6], '#c8ccd0', 'rgba(60,60,70,0.7)', 0.8); });
  var donkCartS = Spr(10, 220, 110, 130, 100, function (x, f) { x.save(); x.scale(-0.62, 0.62); put(x, cartS, 0, -34, -44, 1); x.restore(); x.save(); x.translate(-48, 0); x.scale(-0.62, 0.62); donkey(x, f, 0, 72); x.restore(); x.save(); x.translate(26, -28); x.rotate(-f * P2); x.scale(0.62, 0.62); ell(x, 0, 0, 45, 45, 0, '#5a4234'); ell(x, 0, 0, 34, 34, 0, '#d9c49a', 0); for (var i = 0; i < 8; i++) line(x, [[0, 0], [Math.cos(i * 0.785) * 36, sin(i * 0.785) * 36]], 5, '#a06f40'); ell(x, 0, 0, 9, 9, 0, '#8a5c36'); x.restore(); });
  var bellS = Spr(1, 70, 200, 35, 196, function (x) { var i; flat(x, [[-17, 0], [-15, -138], [15, -138], [17, 0]], '#d8a77a'); for (i = 1; i < 9; i++) line(x, [[-16, -i * 15], [16, -i * 15]], 0.8, 'rgba(120,70,40,0.5)'); ell(x, 0, -112, 10.5, 10.5, 0, '#f6eedc'); for (i = 0; i < 12; i++) dot(x, Math.cos(i * 0.5236) * 8, -112 + sin(i * 0.5236) * 8, 0.9, '#4a3a30'); line(x, [[0, -112], [0, -119]], 1.5, '#4a3a30'); line(x, [[0, -112], [5, -110]], 1.5, '#4a3a30'); flat(x, [[-19, -138], [19, -138], [19, -170], [-19, -170]], '#e2b98c'); flat(x, [[-11, -142], [11, -142], [11, -164], [-11, -164]], '#3a2c30', 0); flat(x, [[-23, -170], [-12, -182], [12, -182], [23, -170]], '#b0603e'); line(x, [[9, -182], [9, -195]], 1.4, '#4a3a30'); flat(x, [[9, -195], [20, -191], [9, -187]], '#c9483a', 0); flat(x, [[-6, -60], [6, -60], [6, -44], [-6, -44]], '#4a3a3a', 0); });
  var galS = Spr(1, 80, 100, 30, 96, function (x) { man(x, { h: 64, still: 1, robe: 1, cloth: '#2f2a3a', beard: '#9a8a7a', hair: '#8a7a6a', arm: [[0.3, -0.36], [0.06, 0.26]] }); });
  var stuS = Spr(1, 70, 90, 30, 86, function (x) { man(x, { h: 56, still: 1, robe: 0.6, cloth: '#5a3a4a', arm: [[0.1, 0.1], [0.06, 0.26]] }); });
  function kite(c, kx, ky, hx, hy, t, pen) {
    c.strokeStyle = pen ? PCOL : 'rgba(80,60,50,0.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(hx, hy); c.quadraticCurveTo((hx + kx) / 2 + 20, Math.max(hy, ky) - 10, kx, ky + 14); c.stroke();
    var i, p = [[kx, ky + 16]]; for (i = 1; i < 9; i++) p.push([kx - i * 7, ky + 16 + i * 6 + sin(t * 4 - i * 0.8) * 5]); line(c, p, 1.2, 'rgba(80,60,50,0.8)'); for (i = 2; i < 9; i += 2) { flat(c, [[p[i][0] - 4, p[i][1] - 3], [p[i][0] + 4, p[i][1] + 3], [p[i][0] + 4, p[i][1] - 3], [p[i][0] - 4, p[i][1] + 3]], i % 4 ? '#f2e6c8' : '#3f6a94', 0); }
    c.save(); c.translate(kx, ky); c.rotate(-0.25 + sin(t * 2.1) * 0.12); flat(c, [[0, -18], [12, 0], [0, 16], [-12, 0]], '#c9643e'); flat(c, [[0, -18], [12, 0], [0, 0]], '#f2e6c8', 0); flat(c, [[0, 16], [-12, 0], [0, 0]], '#f2e6c8', 0); line(c, [[0, -18], [0, 16]], 1, 'rgba(70,46,30,0.8)'); line(c, [[-12, 0], [12, 0]], 1, 'rgba(70,46,30,0.8)'); c.restore();
  }
  var shadowC = null;
  function cloudShadow() { if (shadowC) return shadowC; var c = wc.canvas(320, 120), x = c.getContext('2d'), r = wc.rng(8); wc.blob(x, 160, 60, 140, 42, { c: '#3a4a3c', a: 0.5, n: 8, r: r, v: 0.4, pts: 11 }); return (shadowC = c); }
  SC.slope = {
    prep: mkPrep('slope'),
    back: function (ctx, sim, clock, SX, S) {
      if (!Q.slope) Q.slope = stripJobs(STR.slope).concat(warm(sheepS), warm(shepS), warm(dogSs), warm(swiftS), warm(doveS), warm(kidS), warm(farmS), warm(donkCartS), [function () { cloudShadow(); }]);
      pump('slope'); scan(sim); var t = sim.stageT(), cam = sim.penX(), st = STR.slope, y = base(sim, clock, 200, 350, 30), i, B0 = 25.6;
      both(ctx, S, function (c, pen) {
        // 1604年の新しい星（夕方の空に、ひとつだけ明るい点がふえる）
        var nv = sm(t, 31, 34.5); if (nv > 0 && !pen) { c.globalAlpha = nv; dot(c, 548, 112, 2.6, '#fffaf0'); c.globalAlpha = nv * 0.6; dot(c, 590, 128, 1.4, '#fff0d0'); dot(c, 612, 120, 1.2, '#ffe6c0'); c.globalAlpha = 1; }
        drawStrip(c, st, cam, y, pen);
        function on(x) { return y + ridge(st, x, cam); }
        // 羊飼いと羊、犬
        for (i = 0; i < 9; i++) { var x = 600 - 16 * t + i * 21 + hash(i, 2, 5) * 10; if (!seen(x, pen, 30)) continue; var gz = mod(t * 0.3 + hash(i, 3, 5), 1) < 0.45; put(c, sheepS, gz ? 6 + (clock * 1.5 + i) % 2 : t * 4 + i, x, on(x) + 3 + hash(i, 4, 5) * 6, 0.85, true); }
        var sx = 600 - 16 * t + 200; if (seen(sx, pen, 40)) put(c, shepS, t * 5, sx, on(sx) + 3, 0.62, true); var dx = 600 - 16 * t - 26 + sin(t * 0.8) * 40; if (seen(dx, pen, 40)) put(c, dogSs, t * 14, dx, on(dx) + 4, 0.7, Math.cos(t * 0.8) < 0);
        // 麦を刈る人、ロバの荷車
        var fx = 680 - 42 * (t - 3); if (seen(fx, pen, 40)) put(c, farmS, clock * 7, fx, on(fx) + 3, 0.64);
        var cx = 820 - 70 * (t - 6); if (t > 6 && seen(cx, pen, 80)) put(c, donkCartS, t * 8, cx, on(cx) + 3, 0.62);
        // 町の時計塔。鐘が鳴ると、鳩が飛びたつ
        var bx = 430 - 42 * (t - 27); if (seen(bx, pen, 50)) { var by = on(bx) + 6, k = 0.74, ring = win(t, B0, B0 + 0.4, B0 + 6, B0 + 7.5); put(c, bellS, 0, bx, by, k); var sw = sin((t - B0) * 4.2) * 0.6 * ring; c.save(); c.translate(bx, by - 160 * k); c.rotate(sw); flat(c, [[-6, 0], [6, 0], [8, 12], [-8, 12]], '#c99a3a', undefined, 1); c.restore();
          if (!pen && ring > 0) { for (i = 0; i < 3; i++) { var q = mod((t - B0) / 1.5 + i / 3, 1); c.globalAlpha = ring * (1 - q) * 0.55; c.strokeStyle = '#8a6a4a'; c.lineWidth = 1.6; c.beginPath(); c.arc(bx, by - 150 * k, 18 + q * 90, -2.4, -0.7); c.stroke(); c.beginPath(); c.arc(bx, by - 150 * k, 18 + q * 90, -2.4 - Math.PI * 0.86, -0.7 - Math.PI * 1.14, true); c.stroke(); } c.globalAlpha = 1; } }
        for (i = 0; i < 16; i++) { var tau = t - B0 - 0.6 - hash(i, 2, 4) * 0.8; if (tau < 0 || tau > 9) continue; var ox = 430 - 42 * (B0 + 0.6 - 27), px = ox + tau * (34 + 30 * hash(i, 3, 4)) + sin(tau * 1.3 + i) * 50, py = y - 120 - tau * (24 + 20 * hash(i, 4, 4)) + Math.cos(tau * 1.7 + i) * 26; if (!seen(px, pen, 30)) continue; put(c, doveS, clock * 10 + i * 2, px, py, 0.62, Math.cos(tau * 1.3 + i) < -0.3); }
        // 凧あげ
        var kx0 = 380 - 42 * (t - 20) + 34 * Math.max(0, Math.min(t, 23) - 19); if (t > 17 && seen(kx0, pen, 80)) { var kk = sm(t, 19, 25.5), ky = on(kx0) - 30 - 190 * kk + sin(t * 1.6) * 8, kxx = kx0 + 40 + 120 * kk + sin(t * 1.1) * 10; put(c, kidS, t < 23 ? t * 12 : 0, kx0, on(kx0) + 3, 0.7); kite(c, kxx, ky, kx0 + 14, on(kx0) - 30, t, pen); }
        // ガリレオと弟子が、新しい星を指さす
        var gx = 430 - 42 * (t - 34); if (t > 30 && seen(gx, pen, 40)) { if (!pen && K.Intrude && K.Intrude.catGal) { c.save(); c.translate(gx, on(gx) + 4); c.scale(1.05, 1.05); K.Intrude.catGal(c, { lean: -0.08, smug: true, paw: [12, -50 - Math.max(0, sin(clock * 3)) * 2], paw2: [4, -25], tilt: -0.28, tail: clock * 2.4 }); c.restore(); } else put(c, galS, 0, gx, on(gx) + 4, 0.72); put(c, stuS, 0, gx - 22, on(gx - 22) + 4, 0.7); }
        // アマツバメ
        for (i = 0; i < 6; i++) { var a = t * (0.5 + 0.1 * i) + i * 1.1, sx2 = 260 + 200 * sin(a) + i * 40, sy2 = 130 + 50 * sin(a * 1.7 + i); if (!seen(sx2, pen, 20)) continue; put(c, swiftS, clock * 14 + i, sx2, sy2, 0.5, Math.cos(a) < 0); }
        // 雲の影が丘を流れる
        if (!pen) { c.save(); c.globalCompositeOperation = 'source-atop'; for (i = 0; i < 3; i++) { var cx2 = mod(900 - (cam * 0.45 + i * 520), 1500) - 300; c.globalAlpha = 0.3; c.drawImage(cloudShadow(), cx2 - 200, y - 50 + i * 26, 400, 130); } c.restore(); }
      });
      var nv2 = sm(t, 31, 34.5); if (nv2 > 0) S.glow(548, 112, 40, '#fff4d8', 0.55 * nv2 + 0.06 * sin(clock * 3));
    },
    front: function (ctx, sim, clock, SX, S) {
      var cam = sim.penX(), t = sim.stageT(); past(ctx, S, function (c) {
        rows(cam, 420, 1.45, 8, 130, function (x, k) { c.save(); c.translate(x, C.H + 12); c.rotate(sin(clock * 1.5 + k) * 0.04); c.drawImage(img(wheatF, k), -120, -92, 240, 96); c.restore(); });
        rows(cam, 1300, 1.3, 2, 180, function (x, k) { put(c, vineF, k, x, -10 + sin(clock * 0.9 + k) * 2, 0.9, k % 2 === 1); });
        var q = mod(t + 3, 8.1) / 0.85, n = Math.floor((t + 3) / 8.1); if (q < 1) { c.save(); c.translate(660 - q * 720, 180 + hash(n, 2, 3) * 80 - sin(q * Math.PI) * 60); c.scale(-1.2, 1.2); c.drawImage(img(swiftS, clock * 16), -30, -22, 60, 44); c.restore(); }
      });
    }
  };
  var wheatF = Spr(3, 240, 96, 120, 92, function (x, f, i, r) { if (PASS === 1) return; r = wc.rng(i * 7 + 4); for (var k = 0; k < 8; k++) { x.save(); x.translate(-100 + k * 28 + r() * 10, 0); if (k % 3 === 1 && i !== 2) T.flower(x, r, 50 + r() * 20, '#6f7f3e', '#d24a38', '#3a2a2a'); else T.wheat(x, r, 60 + r() * 30, '#cfa84a'); x.restore(); } }, 1.5);
  var vineF = Spr(2, 340, 110, 170, 0, function (x, f, i, r) { if (PASS === 1) return; r = wc.rng(i * 5 + 3); wc.ink(x, [[-170, 4], [-40, 16], [80, 8], [170, 22]], 5, '#5a4232', 0.95, r); for (var k = 0; k < 7; k++) { var px = -150 + k * 48; wc.blob(x, px, 26 + r() * 14, 18, 14, { c: '#7f9446', a: 0.9, n: 6, r: r, v: 0.3, edge: 0.3 }); if (k % 2) wc.dots(x, px + 6, 46, 7, 10, 12, 2.4, 3.4, ['#5a3a66', '#6a4a7a'], 0.95, r); } }, 1.5);
})(typeof window !== 'undefined' ? window : globalThis);
