// 紙の上の仕掛け。この世界は、机で夜に描かれている絵だ、と感じさせる（どれも絵だけ。遊び＝sim には何もしない）
//  1. ミチの鉛筆: 「いま」の少し先で、鉛筆の先と手の影だけが、未来の下絵を描く（夜のところどころ）。
//     ときどき描きまちがえて、ぐちゃぐちゃに塗りつぶす。八夜は犬を描くと、じゃがいもに見えて、下に「いぬ」と書き足す
//  2. 紙の縁: 夜ごとに一瞬、紙がずれて、紙の端と机の木目が見える。夜が進むほど長く大きく、十二夜でいちばん
//  3. 水彩のはみ出し: 過去の側で、地面の色がところどころ線からはみ出す（子どもが塗った感じ）
//  4. ぱらぱら漫画: クリアした夜の跡を 1秒12コマでめくって、絵日記のページで止める（ui.js の clearCard から呼ぶ）
// scene.js から: update（S.update の終わり）/ back（線より奥）/ front（「いま」の点より上）
// 音がほしい所では K.audio.paper(名前, 中身) を呼ぶ（無ければ何も鳴らない）
(function (root) {
  'use strict';
  var K = root.K, C = K.C, wc = K.wc;
  var PF = K.paperFx = {};
  var TAU = Math.PI * 2;
  function sfx(name, o) { try { if (K.audio && K.audio.paper) K.audio.paper(name, o || {}); } catch (e) { /* 音は無くてよい */ } }
  function ss(a, b, x) { var t = K.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function now() { return root.performance ? root.performance.now() : Date.now(); }
  function palOf(id) { var th = K.THEMES[id] || K.THEMES.road; return th.pal; }

  // ================= 子どもの線（形の部品） =================
  function qc(a, b, c, n, out) { out = out || []; for (var i = 0; i <= n; i++) { var t = i / n, u = 1 - t; out.push([u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]); } return out; }
  function oval(cx, cy, rx, ry, rot, a0, a1, n) { var p = [], i, cr = Math.cos(rot || 0), sr = Math.sin(rot || 0); for (i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n, x = Math.cos(a) * rx, y = Math.sin(a) * ry; p.push([cx + x * cr - y * sr, cy + x * sr + y * cr]); } return p; }
  function resample(p, step) { var out = [p[0].slice()], i, j; for (i = 1; i < p.length; i++) { var a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-6) continue; var k = Math.max(1, Math.ceil(L / step)); for (j = 1; j <= k; j++) out.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]); } return out; }
  // 手のゆれ: ゆっくりした波を、線に沿って足す（点ごとのがたつきにはしない）
  function wobble(p, r, amp) {
    var f1 = 0.06 + r() * 0.05, f2 = 0.17 + r() * 0.09, q1 = r() * TAU, q2 = r() * TAU, q3 = r() * TAU, s = 0, out = [], i;
    for (i = 0; i < p.length; i++) { if (i) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); out.push([p[i][0] + amp * (0.7 * Math.sin(s * f1 + q1) + 0.3 * Math.sin(s * f2 + q3)), p[i][1] + amp * (0.7 * Math.sin(s * f1 * 1.17 + q2) + 0.3 * Math.sin(s * f2 * 0.87 + q1))]); }
    return out;
  }
  function bumpy(cx, cy, rx, ry, nb, n, a0, span, flatBot) {
    var p = [], i; for (i = 0; i <= n; i++) { var a = a0 + i / n * span, up = !flatBot || Math.sin(a) < 0, k = up ? 0.8 + 0.32 * Math.pow(Math.abs(Math.sin((a - a0) * nb / (flatBot ? 1 : 2))), 0.5) : 1; p.push([cx + Math.cos(a) * rx * k, cy + (flatBot && !up ? Math.sin(a) * ry * 0.4 : Math.sin(a) * ry * k * (flatBot ? 1.25 : 1))]); }
    return p;
  }

  // 地面に立つもの（紙の下のほうに描く）
  var GROUND = { foot: 1, flower: 1, grass: 1, tree: 1, house: 1, mushroom: 1, wave: 1, fish: 1, ball: 1 };
  // 形。s: 線（描く順）, f: 過去で塗る色, label: 書き足す字
  var LIB = {
    cloud: function (r) { var p = bumpy(0, 0, 23 + r() * 6, 12 + r() * 3, 4 + (r() < 0.5 ? 1 : 0), 72, Math.PI, TAU + 0.3, true); return { s: [p], f: [{ p: p, c: '#ffffff', a: 0.78 }] }; },
    bird: function () {
      function one(ox, oy, s) { var p = qc([ox - 11 * s, oy + 2 * s], [ox - 6 * s, oy - 7 * s], [ox, oy + s], 8); return qc([ox, oy + s], [ox + 5 * s, oy - 8 * s], [ox + 11 * s, oy], 8, p); }
      return { s: [one(-6, 4, 1), one(12, -8, 0.68)], f: [] };
    },
    star: function (r) {
      var p = [], poly = [], i, R = 12 + r() * 3, a0 = -Math.PI / 2 + (r() - 0.5) * 0.2;
      for (i = 0; i <= 5; i++) { var a = a0 + i * 4 * Math.PI / 5; p.push([Math.cos(a) * R, Math.sin(a) * R]); }
      p.push([p[0][0] * 0.8 + p[1][0] * 0.2, p[0][1] * 0.8 + p[1][1] * 0.2]);
      for (i = 0; i < 10; i++) { var b = a0 + i * Math.PI / 5, rr = i % 2 ? R * 0.42 : R; poly.push([Math.cos(b) * rr, Math.sin(b) * rr]); }
      return { s: [p], f: [{ p: poly, c: '#f4c542', a: 0.88 }], wob: 0.7 };
    },
    flower: function (r) {
      var cy = -8, s = [], f = [], i, a0 = r() * TAU, ctr = oval(0, cy, 3.6, 3.4, 0, 0, TAU + 0.4, 14); s.push(ctr);
      for (i = 0; i < 5; i++) { var a = a0 + i * TAU / 5, pe = oval(Math.cos(a) * 8.4, cy + Math.sin(a) * 8.4, 5, 3.4, a, Math.PI, Math.PI + TAU, 16); s.push(pe); f.push({ p: pe, c: '#ec86a4', a: 0.82 }); }
      var stem = qc([0.5, -3], [-2.5, 8], [1, 19], 10), leaf = oval(5.5, 11, 5, 2.4, -0.5, 0, TAU, 14); s.push(stem); s.push(leaf);
      f.unshift({ p: oval(0, cy, 4, 4, 0, 0, TAU, 12), c: '#f3c64b', a: 0.9 }); f.push({ p: leaf, c: '#78ad55', a: 0.82 }); f.push({ p: stem, c: '#78ad55', a: 0.7, line: 3 });
      return { s: s, f: f };
    },
    grass: function (r) { var s = [], i, x; for (i = 0; i < 4; i++) { x = -12 + i * 8 + (r() - 0.5) * 3; s.push(qc([x, 9], [x + (r() - 0.5) * 3, 0], [x + (r() - 0.5) * 9, -6 - r() * 7], 7)); } return { s: s, f: [{ p: oval(0, 5, 17, 6, 0, 0, TAU, 18), c: '#82b25a', a: 0.62 }] }; },
    sun: function (r) { var s = [oval(0, 0, 10, 10, 0, -1.2, -1.2 + TAU + 0.35, 26)], i; for (i = 0; i < 8; i++) { var a = i * TAU / 8 + 0.2 + (r() - 0.5) * 0.2, r1 = 21 + r() * 3; s.push([[Math.cos(a) * 14.5, Math.sin(a) * 14.5], [Math.cos(a) * r1, Math.sin(a) * r1]]); } return { s: s, f: [{ p: oval(0, 0, 11, 11, 0, 0, TAU, 20), c: '#f6b13e', a: 0.88 }] }; },
    wave: function () {
      var p = qc([-26, 10], [-20, -10], [-2, -12], 12), i, cr = p.length;
      for (i = 1; i <= 22; i++) { var u = i / 22, a = -2.23 + u * 4.5, rr = 11.4 * (1 - u * 0.72); p.push([5 + Math.cos(a) * rr, -3 + Math.sin(a) * rr]); }
      var base = qc([-27, 11], [0, 14], [27, 9], 12), fill = p.slice(0, cr).concat([[10, 1], [16, 6], [27, 9], [0, 12]]);
      return { s: [p, qc([10, 5], [18, 9], [27, 8], 6), base], f: [{ p: fill, c: '#5b9bd0', a: 0.8 }] };
    },
    note: function () {
      var head = oval(-3, 9, 4.3, 3.1, -0.4, 0, TAU * 2.2, 30), stem = [[1.2, 8], [1.2, -13]], flag = qc([1.2, -13], [9, -9], [7, -1], 8);
      return { s: [head, stem, flag], f: [{ p: oval(-3, 9, 4.5, 3.3, -0.4, 0, TAU, 12), c: '#3e4363', a: 0.7 }] };
    },
    tree: function () { var crown = bumpy(0, -9, 13, 13, 6, 64, -Math.PI / 2, TAU + 0.3, false); return { s: [crown, [[-3, 19], [-2.5, 3]], [[3, 19], [2.5, 3]]], f: [{ p: crown, c: '#6fa957', a: 0.82 }, { p: [[0, 19], [0, 3]], c: '#9a6b43', a: 0.8, line: 5 }] }; },
    house: function () {
      var roof = [[-17, 1], [0, -15], [17, 1], [-17, 1]], wall = [[-13, 1], [-13, 20], [13, 20], [13, 1]], door = [[-4, 20], [-4, 10], [4, 10], [4, 20]], win = [[6, 5], [11, 5], [11, 10], [6, 10], [6, 5]];
      return { s: [roof, wall, door, win], f: [{ p: wall.concat([[13, 1]]), c: '#f1d48a', a: 0.8 }, { p: roof, c: '#5d85c2', a: 0.82 }, { p: door, c: '#9a6b43', a: 0.8 }] };
    },
    fish: function () { var body = oval(0, 0, 13, 7.5, 0, 0.6, TAU - 0.6, 26), e0 = body[0], e1 = body[body.length - 1]; return { s: [body, [e1, [21, 5], [21, -6], e0], oval(-6, -1.5, 1.4, 1.4, 0, 0, TAU, 8)], f: [{ p: body.concat([[21, -6], [21, 5]]), c: '#ef9a4c', a: 0.85 }] }; },
    moon: function () { var p = oval(0, 0, 13, 13, 0, -1.75, 1.75, 22).concat(oval(-6, 0, 10, 11.2, 0, 1.3, -1.3, 18)); return { s: [p], f: [{ p: p, c: '#f4d35e', a: 0.9 }] }; },
    ring: function () { var o = oval(0, 0, 12, 11, 0, -0.5, -0.5 + TAU + 0.3, 28), i = oval(0.5, -0.3, 4.6, 4.2, 0, 0, TAU + 0.3, 14); return { s: [o, i], f: [{ p: o, c: '#f0a6bd', a: 0.86, hole: i }] }; },
    orbit: function () { return { s: [oval(0, 0, 17, 6.5, 0.55, 0, TAU + 0.2, 30), oval(0, 0, 17, 6.5, -0.55, 0, TAU + 0.2, 30), oval(0, 0, 2.8, 2.8, 0, 0, TAU, 8)], f: [{ p: oval(0, 0, 3.6, 3.6, 0, 0, TAU, 10), c: '#e8a23c', a: 0.9 }] }; },
    butterfly: function () {
      var w = [oval(-7.5, -4.5, 7, 5.5, -0.4, 0, TAU, 18), oval(-6, 5, 5, 4, 0.4, 0, TAU, 14), oval(7.5, -4.5, 7, 5.5, 0.4, Math.PI, Math.PI + TAU, 18), oval(6, 5, 5, 4, -0.4, Math.PI, Math.PI + TAU, 14)];
      return { s: [qc([0, -9], [1, 0], [0, 9], 6)].concat(w, [qc([0, -9], [-2, -13], [-5, -15], 4), qc([0, -9], [2, -13], [5, -15], 4)]), f: w.map(function (p) { return { p: p, c: '#f2cf52', a: 0.85 }; }) };
    },
    foot: function () {
      function one(ox, oy, rot) { var a = [oval(ox, oy + 3, 4.6, 9, rot, -Math.PI / 2, -Math.PI / 2 + TAU + 0.2, 22)], i; for (i = 0; i < 4; i++) a.push(oval(ox - 4.2 + i * 2.8, oy - 8.5 + Math.abs(i - 1.5), 1.5, 1.5, 0, 0, TAU, 7)); return a; }
      var L = one(-7, 4, -0.15), R = one(8, -5, 0.1);
      return { s: L.concat(R), f: [{ p: L[0], c: '#a58d70', a: 0.75 }, { p: R[0], c: '#a58d70', a: 0.75 }] };
    },
    ball: function () { return { s: [oval(0, 0, 11, 11, 0, -2, -2 + TAU + 0.3, 26), qc([-10, -2], [0, 5], [10, -3], 8)], f: [{ p: oval(0, 0, 11.5, 11.5, 0, 0, TAU, 20), c: '#5b8fd2', a: 0.85 }] }; },
    mushroom: function () {
      var cap = qc([-14, 1], [0, -22], [14, 1], 16); qc([14, 1], [0, 4], [-14, 1], 10, cap); var stem = [[-4, 2.5], [-4.5, 13], [4.5, 13], [4, 2.5]];
      return { s: [cap, stem, oval(-5, -6, 1.8, 1.6, 0, 0, TAU, 8), oval(5, -4, 1.8, 1.6, 0, 0, TAU, 8)], f: [{ p: cap, c: '#d9824a', a: 0.85 }, { p: stem, c: '#efe0bc', a: 0.8 }] };
    },
    // 犬のつもり（どう見ても、じゃがいも）
    dog: function (r) {
      var o = LIB.dog0(r); o.s = o.s.map(function (p) { return p.map(function (q) { return [q[0] * 0.86, q[1] * 0.86]; }); }); o.f[0].p = o.s[0]; return o;
    },
    dog0: function (r) {
      var body = [], i, n = 56, q1 = r() * TAU, q2 = r() * TAU;
      for (i = 0; i <= n; i++) { var a = Math.PI * 1.05 + i / n * (TAU + 0.25), k = 1 + 0.09 * Math.sin(3 * a + q1) + 0.05 * Math.sin(5 * a + q2); body.push([Math.cos(a) * 24 * k, Math.sin(a) * 13.5 * k]); }
      var legs = [[-14, 11], [-6, 12.5], [6, 12.5], [14, 11]].map(function (b) { return [b, [b[0] + (r() - 0.5) * 2, b[1] + 6.5]]; });
      return { s: [body, [[-17, -10], [-14, -19], [-11, -11.5]], [[-10, -12], [-6, -19.5], [-3.5, -12.5]]].concat(legs, [qc([23.5, -4], [29, -6], [30, -13], 5), oval(-15, -3, 1.5, 1.6, 0, 0, TAU + 0.3, 8), oval(4, -2, 2.4, 1.9, 0, 0, TAU + 0.2, 9)]), f: [{ p: body, c: '#c79c60', a: 0.86 }], label: true };
    }
  };
  // 線と線のあいだ（鉛筆を浮かせて動く分）
  var GAP = 7;
  function measure(m) {
    var j, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, total = 0;
    m.cum = m.s.map(function (p) { var c = [0], L = 0; for (j = 1; j < p.length; j++) { L += Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]); c.push(L); } return c; });
    m.s.forEach(function (p) { p.forEach(function (q) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; }); });
    m.cum.forEach(function (c, i) { total += c[c.length - 1] + (i ? GAP : 0); }); m.total = total; m.bb = [x0, y0, x1, y1]; return m;
  }
  function build(kind, seed) {
    var r = wc.rng(seed), raw = LIB[kind](r), wob = raw.wob == null ? 1.0 : raw.wob;
    return measure({ kind: kind, s: raw.s.map(function (p) { return wobble(resample(p, 2.2), r, wob); }), f: raw.f || [], label: raw.label ? K.T('いぬ', 'dog') : null, ground: !!GROUND[kind] });
  }
  // 描きまちがえ: 行ったり来たり、ぐるぐる。形の上を塗りつぶす
  function buildScribble(bb, seed) {
    var r = wc.rng(seed), p = [], j, M = 26, w = bb[2] - bb[0] + 10, h = bb[3] - bb[1] + 8, cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, side = -1, prev = [cx - w * 0.42, cy - h * 0.4];
    p.push(prev);
    for (j = 0; j <= M; j++) { var u = j / M, yy = cy + Math.sin(u * Math.PI * 3.2 + r()) * h * 0.4 + (r() - 0.5) * h * 0.24, xx = cx + side * w * (0.33 + r() * 0.17); qc(prev, [(prev[0] + xx) / 2 + (r() - 0.5) * 8, (prev[1] + yy) / 2 + side * (4 + r() * 7)], [xx, yy], 6, p); prev = [xx, yy]; side = -side; }
    return measure({ kind: 'scribble', s: [wobble(p, r, 0.6)], f: [], scr: true });
  }

  // 線を upto の長さまで引く（パスを作るだけ）。鉛筆の先（形の中の座標）と、浮いているかを返す
  var tipOut = [0, 0, 0];
  function pathTo(ctx, m, ox, oy, upto) {
    var i, j, rem = upto, tip = tipOut; tip[2] = 0; if (ctx) ctx.beginPath();
    for (i = 0; i < m.s.length; i++) {
      var p = m.s[i], c = m.cum[i], L = c[c.length - 1];
      if (i) { if (rem < GAP) { var a = m.s[i - 1][m.s[i - 1].length - 1], f9 = rem / GAP; tip[0] = a[0] + (p[0][0] - a[0]) * f9; tip[1] = a[1] + (p[0][1] - a[1]) * f9; tip[2] = Math.sin(f9 * Math.PI) * 0.55; return tip; } rem -= GAP; }
      if (ctx) ctx.moveTo(ox + p[0][0], oy + p[0][1]);
      if (rem >= L) { if (ctx) for (j = 1; j < p.length; j++) ctx.lineTo(ox + p[j][0], oy + p[j][1]); tip[0] = p[p.length - 1][0]; tip[1] = p[p.length - 1][1]; rem -= L; if (rem <= 0) return tip; continue; }
      for (j = 1; j < p.length && c[j] <= rem; j++) if (ctx) ctx.lineTo(ox + p[j][0], oy + p[j][1]);
      if (j < p.length) { var f = (rem - c[j - 1]) / Math.max(1e-6, c[j] - c[j - 1]); tip[0] = p[j - 1][0] + (p[j][0] - p[j - 1][0]) * f; tip[1] = p[j - 1][1] + (p[j][1] - p[j - 1][1]) * f; if (ctx) ctx.lineTo(ox + tip[0], oy + tip[1]); } else { tip[0] = p[p.length - 1][0]; tip[1] = p[p.length - 1][1]; }
      return tip;
    }
    return tip;
  }

  // ================= 夜ごとの予定 =================
  // [いちばん早い時刻, 描くもの]。'x:' は描いたあと塗りつぶす。書き込み（ミチの字）が出ている間は始めない
  var PLAN = {
    1: [[16.3, ['foot']], [22.3, ['cloud', 'bird']]],
    2: [[13.4, ['flower', 'ball']], [27.6, ['cloud', 'bird']]],
    3: [[7.2, ['x:bird', 'butterfly']], [17.6, ['mushroom', 'tree', 'mushroom']]],
    4: [[12.6, ['wave', 'fish']], [30.2, ['bird', 'cloud']]],
    5: [[6.6, ['cloud', 'bird']], [20.2, ['sun', 'bird']]],
    6: [[26.5, ['x:note']]],
    7: [[22.0, ['cloud', 'bird']], [31.8, ['sun', 'cloud']]],
    8: [[11.0, ['star', 'moon']], [22.4, ['dog']]],
    9: [[20.6, ['star', 'star']], [26.2, ['moon', 'star']]],
    10: [[7.4, ['orbit', 'x:ring']], [29.0, ['ring', 'star']]],
    11: [[9.0, ['flower', 'house']], [18.0, ['grass', 'flower', 'tree']]],
    12: []
  };
  // 紙の縁がちらっと見える時刻（静かなところ）
  var EDGE = { 1: 15.4, 2: 16.6, 3: 10.6, 4: 22.8, 5: 14.4, 6: 30.8, 7: 25.0, 8: 13.2, 9: 25.4, 10: 26.2, 11: 21.4, 12: 23.6 };
  PF.PLAN = PLAN; PF.EDGE = EDGE;

  var st = { sim: null, t: 0, docs: [], sess: null, plan: [], edge: null, edgePlan: null, lastUp: 0, seed: 1, pen: { X: 0, y: 160, lift: 1, vis: 0, ang: -0.5 } };
  PF.state = st;
  function nightOf(sim) { return +(sim && sim.stage && sim.stage.id) || 0; }
  function playing(sim) { var S0 = K.state; return !S0 || (S0.screen === 'play' && S0.sim === sim && !S0.paused && !S0.overlay && !S0.rew); }
  function reset(sim) {
    var n = nightOf(sim), t = sim.stageT(); st.sim = sim; st.t = t; st.docs = []; st.sess = null; st.pen.vis = 0; st.seed = n * 97 + 13;
    st.plan = (PLAN[n] || []).map(function (q) { return { t: q[0], items: q[1], done: q[0] < t - 0.3 }; });
    st.edgePlan = EDGE[n] != null ? { t: EDGE[n], done: EDGE[n] < t - 0.3 } : null;
    if (st.edge) { applyEdge(st.edge, 0); st.edge = null; }
    if (n && playing(sim)) setTimeout(function () { desk(n); }, 400);
  }
  function busy(sim) { var S = K.Scene; if (S.memo || (S.memoQ && S.memoQ.length)) return true; for (var i = 0; i < sim.asks.length; i++) if (sim.asks[i].st === 1) return true; return false; }
  function upcoming(sim, t0, t1) {
    var s = sim.stage, i; for (i = 0; i < (s.memos || []).length; i++) { var m = s.memos[i][0]; if (m > t0 - 0.2 && m < t1) return true; }
    for (i = 0; i < (s.asks || []).length; i++) { var a = s.asks[i].t; if (a > t0 - 0.2 && a < t1) return true; } return false;
  }
  function calm(sim) { return !sim.ending && !sim.over && !sim.dark && sim.T.active && (K.Scene.lid || 0) < 0.05 && K.Scene.titleT > 4.2 && !K.Scene.hold; }

  // 描く場所: 光・危ないもの・書き込み（紙の字）・なぞる線と重ならない高さ
  function pickY(sim, X, m) {
    var band = m.ground ? [470, 462, 478] : [150, 170, 192, 212], best = band[0], bs = -1e9, i, j, s = sim.stage;
    for (i = 0; i < band.length; i++) {
      var y = band[i], sc = -i * 0.5 - Math.max(0, (m.label ? 150 : 100) - Math.abs(sim.dotY - y)) * (m.label ? 2 : 1.2), x0 = X + m.bb[0] - 30, x1 = X + m.bb[2] + 30, xs = x1 + 170;
      for (j = 0; j < sim.stars.length; j++) { var q = sim.stars[j]; if (q.X > x0 && q.X < x1) sc -= Math.max(0, 70 - Math.abs(q.y - y)) * 2; }
      for (j = 0; j < sim.haz.length; j++) { var h = sim.haz[j]; if (h.X1 > x0 && h.X0 < x1) sc -= Math.max(0, h.hw + 50 - Math.abs((h.y0 + h.y1) / 2 - y)) * 3; }
      // 紙の字・なぞる線の名前は、鉛筆の軸（右上へのびる）にもかからないように
      (s.notes || []).forEach(function (q) { var nx = q[0] * C.SCROLL; if (nx < xs && nx + 220 > x0) sc -= Math.max(0, (nx < x1 ? 44 : 30) - Math.abs(q[1] - y + (nx < x1 ? 0 : 40))) * 3; });
      (s.traces || []).forEach(function (q) { var tx = q.t * C.SCROLL; if (tx < xs && tx + q.L * C.SCROLL > x0 && y > q.b - q.a - 70 && y < q.b + 40) sc -= tx < x1 ? 60 : 30; });
      if (sc > bs) { bs = sc; best = y; }
    }
    return best;
  }
  function newDoc(m, X, y, col) { return { m: m, X: X, y: y, prog: 0, done: false, wash: null, labelK: 0, col: col, seed: st.seed++ }; }
  // 次に描くものを用意する（場所を決めて、紙に置く）
  // lead: 鉛筆がそこへ着くまでの時間（そのあいだも紙は流れる）。描き終わりに、絵の左はしが lim より右に残るように置く
  function prep(sim, lead) {
    var s = st.sess, name = s.items[s.i], scr = name.indexOf('x:') === 0, kind = scr ? name.slice(2) : name, m = build(kind, st.seed * 7 + s.i * 31 + 5), cam = sim.penX();
    var lab = m.label ? 0.6 : 0, gapT = scr ? 0.74 : 0, w = m.bb[2] - m.bb[0], right = m.label ? 1006 : scr ? 990 : 972, lim = m.label ? 712 : 752;
    var dmax = Math.max(0.35, (right - m.bb[2] - lim + m.bb[0]) / C.SCROLL - lead - lab - gapT), dur = Math.min(dmax, Math.max(scr ? 0.35 : 0.62, m.total / 225));
    var sx = Math.min(right - m.bb[2], lim - m.bb[0] + C.SCROLL * (lead + dur + lab + gapT)), X = cam - C.NOW_X + sx, th = K.THEMES[K.Scene.themeAt(sim.stage, X)] || K.THEMES.road;
    var d = newDoc(m, X, pickY(sim, X, m) + (m.ground ? -m.bb[3] + 6 : 0), th.pal.pencil || '#56566a'); d.speed = m.total / dur; d.scr = scr; d.pal = th.pal; st.docs.push(d); s.cur = d; s.w = w;
    return d;
  }
  function startSess(sim, p) { st.sess = { items: p.items, i: 0, mode: 'in', k: 0, cur: null }; prep(sim, 0.34); st.pen.vis = 1; var d = st.sess.cur; st.pen.from = [d.X + 230 + (d.m.ground ? 40 : 60), d.y + (d.m.ground ? 90 : -120)]; st.pen.X = st.pen.from[0]; st.pen.y = st.pen.from[1]; st.pen.lift = 1; sfx('pencilIn', { night: nightOf(sim) }); }
  function endSess() { var s = st.sess; if (!s || s.mode === 'out') return; s.mode = 'out'; s.k = 0; st.pen.from = [st.pen.X, st.pen.y]; sfx('pencilOut', {}); }
  function finishDoc(d) { if (d.done) return; d.done = true; d.prog = d.m.total; if (!d.m.scr && !d.scr) d.wash = mkWash(d); else d.spr = null; }
  function tipXY(d, out) { var t = pathTo(null, d.m, 0, 0, d.prog); out[0] = d.X + t[0]; out[1] = d.y + t[1]; out[2] = t[2]; return out; }
  var tmp = [0, 0, 0];
  function stepSess(dt, sim) {
    var s = st.sess, p = st.pen, d = s.cur, e;
    s.k += dt;
    if (s.mode !== 'out') {
      // 書き込みが出た・点が近い・灯が消えた: 鉛筆を引っこめる
      var cam = sim.penX(), tx = C.NOW_X + p.X - cam;
      if (!calm(sim) || busy(sim) || (s.mode === 'draw' && tx < 760 && Math.abs(sim.dotY - p.y) < 34)) { if (d && !d.done && d.prog > d.m.total * 0.45) finishDoc(d); endSess(); }
    }
    if (s.mode === 'in') { var f = K.smooth(s.k / 0.34); tipXY(d, tmp); p.X = K.lerp(p.from[0], tmp[0], f); p.y = K.lerp(p.from[1], tmp[1], f); p.lift = 1 - f * 0.9; if (s.k >= 0.34) { s.mode = 'draw'; s.k = 0; sfx(d.m.scr ? 'pencilScribble' : 'pencilDraw', { dur: d.m.total / d.speed }); } }
    else if (s.mode === 'draw') {
      d.prog = Math.min(d.m.total, d.prog + d.speed * dt); tipXY(d, tmp); p.X = tmp[0]; p.y = tmp[1]; p.lift += (tmp[2] - p.lift) * Math.min(1, dt * 40);
      if (d.prog >= d.m.total) {
        finishDoc(d);
        if (d.scr && !d.m.scr) { s.mode = 'think'; s.k = 0; }
        else if (d.m.label) { s.mode = 'think'; s.k = 0; }
        else next(sim);
      }
    } else if (s.mode === 'think') {
      // 描いた絵を、ちょっと見る（鉛筆が浮く）
      tipXY(d, tmp); p.X = tmp[0] + Math.sin(s.k * 9) * 1.5; p.y = tmp[1] - 3; p.lift += (0.45 - p.lift) * Math.min(1, dt * 14);
      var wait = d.m.label ? 0.16 : 0.22;
      if (s.k >= wait) {
        if (d.m.label) { s.mode = 'write'; s.k = 0; sfx('pencilWrite', { text: d.m.label, dur: 0.44 }); }
        else { var sc = buildScribble(d.m.bb, d.seed * 3 + 1); e = newDoc(sc, d.X, d.y, wc.rgba(wc.shade(d.col, -0.12), 1)); e.speed = sc.total / 0.5; st.docs.push(e); s.cur = e; s.mode = 'draw'; s.k = 0; sfx('pencilScribble', { dur: 0.5 }); }
      }
    } else if (s.mode === 'write') {
      d.labelK = Math.min(1, d.labelK + dt / 0.44); var lw = labelW(d), lx = d.X + d.m.bb[0] + 4 + lw * d.labelK, ly = d.y + d.m.bb[3] + 13 + Math.sin(d.labelK * 30) * 3.5; p.X = lx; p.y = ly; p.lift += ((Math.sin(d.labelK * 15) > 0.85 ? 0.35 : 0) - p.lift) * Math.min(1, dt * 30);
      if (d.labelK >= 1) next(sim);
    } else if (s.mode === 'hop') {
      var g = K.smooth(s.k / 0.26); tipXY(d, tmp); p.X = K.lerp(p.from[0], tmp[0], g); p.y = K.lerp(p.from[1], tmp[1], g) - Math.sin(g * Math.PI) * 8; p.lift = 0.15 + 0.85 * Math.sin(g * Math.PI) * 0.8 + (1 - g) * 0.2;
      if (s.k >= 0.26) { s.mode = 'draw'; s.k = 0; sfx(d.m.scr ? 'pencilScribble' : 'pencilDraw', { dur: d.m.total / d.speed }); }
    } else if (s.mode === 'out') {
      var o = K.smooth(s.k / 0.4); p.X = p.from[0] + o * 280; p.y = p.from[1] + (p.y > 300 ? 1 : -1) * o * 60; p.lift = Math.min(1, p.lift + dt * 6);
      if (s.k >= 0.4) { st.sess = null; p.vis = 0; }
    }
    if (p.vis) p.ang = K.lerp(-0.5, 0.42, ss(300, 450, p.y));
  }
  function next(sim) {
    var s = st.sess; s.i++; if (s.i >= s.items.length) { endSess(); return; }
    st.pen.from = [st.pen.X, st.pen.y]; prep(sim, 0.26); s.mode = 'hop'; s.k = 0;
  }
  var labCtx = null;
  function labelW(d) { if (d.lw9) return d.lw9; if (!labCtx) labCtx = wc.canvas(4, 4).getContext('2d'); labCtx.font = '19px ' + K.FONT.hand; d.lw9 = labCtx.measureText(d.m.label).width; return d.lw9; }

  // ================= 毎こま =================
  PF.update = function (dt, sim) {
    if (!sim || !sim.stage || !sim.T) return;
    if (st.sim !== sim) reset(sim);
    var t = sim.stageT(), d = t - st.t; st.t = t; st.lastUp = now();
    if (d < -0.02) { st.sess = null; st.pen.vis = 0; if (st.edge) st.edge.kill = true; return; }
    if (d > 0.6) { st.plan.forEach(function (q) { if (q.t < t - 0.3) q.done = true; }); }
    d = Math.min(d, 0.1);
    var on = playing(sim);
    if (on && !st.sess) for (var i = 0; i < st.plan.length; i++) {
      var q = st.plan[i]; if (q.done) continue; if (t > q.t + 5) { q.done = true; continue; }
      if (t >= q.t && calm(sim) && !busy(sim) && !(st.edge && !st.edge.kill) && t < sim.stage.goal - 4 && !upcoming(sim, t, t + q.items.length * 1.1 + 0.6)) { q.done = true; startSess(sim, q); break; }
    }
    if (st.sess) stepSess(d, sim);
    // 紙の縁
    var ep = st.edgePlan; if (on && ep && !ep.done && !st.edge) { if (t > ep.t + 6) ep.done = true; else if (t >= ep.t && !st.sess && !sim.ending && !sim.dark && sim.T.active) { ep.done = true; startEdge(sim); } }
    if (st.edge && PF.freezeEdge != null) { applyEdge(st.edge, PF.freezeEdge); st.edge.kill = false; }
    else if (st.edge && !st.edge.kill) { st.edge.t += d; if (st.edge.t >= st.edge.dur) st.edge.kill = true; else applyEdge(st.edge, envelope(st.edge)); }
    // 紙の左へ流れきったものを捨てる
    var cam = sim.penX(); if (st.docs.length) st.docs = st.docs.filter(function (q) { return q.X - cam + C.NOW_X > -140 || q === (st.sess && st.sess.cur); });
  };

  // 線より奥: はみ出し・ミチの下絵・手の影
  PF.back = function (ctx, sim, clock, o) {
    if (!sim || !sim.stage || !sim.trailAt) return; if (st.sim !== sim) reset(sim);
    var cam = sim.penX();
    ctx.save(); drawSpills(ctx, sim, cam); drawDocs(ctx, sim, cam); ctx.restore();
    var p = st.pen; if (p.vis && !(o && (o.noHud || o.rew))) { ctx.save(); drawShadow(ctx, C.NOW_X + p.X - cam, p.y, p.ang, p.lift); ctx.restore(); }
  };
  // 「いま」の点より上: 鉛筆
  PF.front = function (ctx, sim, clock, o) {
    var p = st.pen; if (!p.vis || st.sim !== sim || (o && (o.noHud || o.rew)) || (K.Scene.lid || 0) > 0.05) return;
    var x = C.NOW_X + p.X - sim.penX(); if (x > C.W + 40) return;
    ctx.save(); drawPencil(ctx, x, p.y, p.ang + Math.sin(clock * 2.3) * 0.02, p.lift); ctx.restore();
  };

  // ================= 下絵（線と、過去での塗り） =================
  function lampMask(x, y, sim) { var S = K.Scene, T = sim.T; if (!T.active) return 0.08; var R = S.lampR; if (R == null || R > 1300) return 1; var lp = S.lant; if (!lp) return 1; var dd = Math.hypot(x - lp[0], y - lp[1]); return 0.08 + 0.92 * (1 - ss(R * 0.72, R * 1.02, dd)); }
  function drawDocs(ctx, sim, cam) {
    var i, d; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (i = 0; i < st.docs.length; i++) {
      d = st.docs[i]; var sx = C.NOW_X + d.X - cam; if (sx + d.m.bb[2] < -40 || sx + d.m.bb[0] > C.W + 40) continue;
      var past = ss(C.NOW_X - 30, C.NOW_X - 130, sx + (d.m.bb[0] + d.m.bb[2]) * 0.5);
      if (past > 0.01 && d.wash) { var ws = d.wash; ctx.globalAlpha = past * lampMask(sx, d.y, sim) * 0.92; ctx.drawImage(ws.c, sx - ws.ax, d.y - ws.ay, ws.w, ws.h); }
      if (d.m.scr && d.done) { if (!d.spr) d.spr = mkScrSpr(d); ctx.globalAlpha = 0.92 - past * 0.25; ctx.drawImage(d.spr.c, sx - d.spr.ax, d.y - d.spr.ay, d.spr.w, d.spr.h); continue; }
      var a = d.m.scr ? 0.78 : 0.84 * (1 - past * (d.m.label ? 0.2 : 0.5)); ctx.globalAlpha = a; ctx.strokeStyle = d.col; ctx.lineWidth = d.m.scr ? 1.9 : 1.65;
      pathTo(ctx, d.m, sx, d.y, d.prog); ctx.stroke();
      ctx.globalAlpha = a * 0.4; ctx.lineWidth = d.m.scr ? 0.9 : 0.7; pathTo(ctx, d.m, sx + 0.7, d.y + 0.5, d.prog); ctx.stroke();
      if (d.m.label && d.labelK > 0) drawLabel(ctx, d, sx, past);
    }
    ctx.globalAlpha = 1;
  }
  function drawLabel(ctx, d, sx, past) {
    var w = labelW(d), x0 = sx + d.m.bb[0] + 4, y0 = d.y + d.m.bb[3] + 13; ctx.save(); ctx.beginPath(); ctx.rect(x0 - 4, y0 - 20, 8 + w * d.labelK, 40); ctx.clip();
    ctx.globalAlpha = 0.92 * (1 - past * 0.08); ctx.fillStyle = past > 0.5 ? wc.rgba(wc.shade(d.col, -0.3), 1) : d.col; ctx.font = '19px ' + K.FONT.hand; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.translate(x0, y0); ctx.rotate(-0.05); ctx.fillText(d.m.label, 0, 0); ctx.restore();
  }
  // 過去の側の色（線から少しずれて、はみ出して塗る）
  function mkWash(d) {
    var m = d.m, bb = m.bb, M = 14, k2 = 2, W = Math.ceil(bb[2] - bb[0] + M * 2), H = Math.ceil(bb[3] - bb[1] + M * 2), c, x, r = wc.rng(d.seed + 9); if (!m.f.length) return null;
    if (m.label) H += 26;
    c = wc.canvas(W * k2, H * k2); x = c.getContext('2d'); x.scale(k2, k2); x.translate(M - bb[0] + 1.3, M - bb[1] + 0.9);
    if (m.label && d.pal) { var lw0 = labelW(d), lx0 = bb[0] + 4, ly0 = bb[3] + 13; wc.wash(x, oval(lx0 + lw0 / 2, ly0, lw0 / 2 + 6, 10.5, -0.05, 0, TAU, 16), { c: d.pal.paper, a: 0.72, n: 5, v: 0.26, d: 2, r: r }); }
    m.f.forEach(function (f) {
      if (f.line) { x.strokeStyle = wc.rgba(f.c, f.a * 0.8); x.lineWidth = f.line; x.lineCap = 'round'; x.beginPath(); f.p.forEach(function (q, i) { if (i) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.stroke(); return; }
      var k = 1.06 + r() * 0.05, pts = f.p.map(function (q) { return [q[0] * k, q[1] * k]; });
      wc.wash(x, pts, { c: f.c, a: f.a, n: 7, v: 0.16, d: 2, edge: 0.4, ew: 0.8, r: r });
      if (f.hole) { x.save(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); f.hole.forEach(function (q, i) { if (i) x.lineTo(q[0] * 0.92, q[1] * 0.92); else x.moveTo(q[0] * 0.92, q[1] * 0.92); }); x.closePath(); x.fill(); x.restore(); }
    });
    return { c: c, w: W, h: H, ax: M - bb[0], ay: M - bb[1] };
  }
  function mkScrSpr(d) {
    var m = d.m, bb = m.bb, M = 6, k2 = 2, W = Math.ceil(bb[2] - bb[0] + M * 2), H = Math.ceil(bb[3] - bb[1] + M * 2), c = wc.canvas(W * k2, H * k2), x = c.getContext('2d');
    x.scale(k2, k2); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = d.col; x.globalAlpha = 0.78; x.lineWidth = 1.9; pathTo(x, m, M - bb[0], M - bb[1], m.total); x.stroke(); x.globalAlpha = 0.3; x.lineWidth = 0.9; pathTo(x, m, M - bb[0] + 0.7, M - bb[1] + 0.5, m.total); x.stroke();
    return { c: c, w: W, h: H, ax: M - bb[0], ay: M - bb[1] };
  }

  // ================= 水彩のはみ出し =================
  var spillC = {};
  // はみ出し: 線の上へ、地面の色が筆の向きに少しはみ出す（ふちに絵の具がたまる）。ときどき、しずくが一つ
  function spillSpr(id, typ, v) {
    var key = id + '|' + typ + '|' + v; if (spillC[key]) return spillC[key];
    var P0 = palOf(id), r = wc.rng(v * 31 + typ * 7 + id.length * 3 + 5), col = wc.mix(P0.g1, P0.g2, 0.12), rim = wc.shade(col, -0.3), i, n, pts = [];
    var L = typ === 0 ? 60 + r() * 60 : 13 + r() * 6, h = typ === 0 ? 11 + r() * 9 : 9 + r() * 5, W = Math.ceil(L + 30), H = Math.ceil(h * 2.4 + 34), k2 = 1.5, c = wc.canvas(W * k2, H * k2), x = c.getContext('2d'), cx = W / 2, cy = H - 14;
    x.scale(k2, k2);
    if (typ === 0) {
      var lean = 3 + r() * 5, tg = r() * 0.6 + 0.2, q1 = r() * 6, q2 = r() * 6; n = 26;
      pts.push([cx - L / 2, cy + 4]);
      for (i = 0; i <= n; i++) { var u = i / n, env = Math.pow(Math.sin(u * Math.PI), 0.7), nz = 0.45 + 0.35 * Math.sin(u * 9 + q1) + 0.2 * Math.sin(u * 23 + q2), tongue = Math.exp(-Math.pow((u - tg) / 0.11, 2)) * 0.75; pts.push([cx - L / 2 + L * u + tongue * lean, cy - h * env * (nz + tongue)]); }
      pts.push([cx + L / 2, cy + 4]);
      wc.wash(x, pts, { c: col, a: 0.82, n: 7, v: 0.14, d: 2, r: r });
      // ふちにたまった絵の具（同じ色の濃いところ）。上のふちだけ
      x.strokeStyle = wc.rgba(rim, 0.42); x.lineWidth = 1.1; x.lineJoin = 'round'; x.beginPath(); for (i = 1; i < pts.length - 1; i++) { if (i === 1) x.moveTo(pts[i][0], pts[i][1]); else x.lineTo(pts[i][0], pts[i][1]); } x.stroke();
      // 筆あと
      x.strokeStyle = wc.rgba(wc.shade(col, -0.12), 0.22); x.lineCap = 'round';
      for (i = 0; i < 4; i++) { x.lineWidth = 1.2 + r() * 2.2; var yy = cy - h * (0.15 + r() * 0.4), x0 = cx - L * (0.45 - r() * 0.2); x.beginPath(); x.moveTo(x0, yy + 2); x.quadraticCurveTo(x0 + L * 0.3, yy - 1.5, x0 + L * (0.5 + r() * 0.35), yy + 1); x.stroke(); }
    } else {
      // しずく: まるい点。ふちが濃く、まんなかが薄い
      var dy = 8 + r() * 7, rr = h * 0.55; n = 14; for (i = 0; i < n; i++) { var a = i / n * TAU; pts.push([cx + Math.cos(a) * rr * (1 + 0.1 * Math.sin(a * 3 + v)), cy - dy + Math.sin(a) * rr * 0.9]); }
      wc.wash(x, pts, { c: col, a: 0.6, n: 5, v: 0.12, d: 2, r: r });
      x.strokeStyle = wc.rgba(rim, 0.38); x.lineWidth = 0.9; x.beginPath(); pts.forEach(function (q, j) { if (j) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.closePath(); x.stroke();
    }
    return (spillC[key] = { c: c, w: W, h: H, ax: cx, ay: cy });
  }
  PF.spillSpr = function (id, typ, v) { return spillSpr(id, typ, v); };
  function drawSpills(ctx, sim, cam) {
    var tile = 180, X0 = cam - C.NOW_X - 70, X1 = cam - 40, k, stg = sim.stage; PF.nSpill = 0; if (PF.dbg) PF.dbg = [];
    for (k = Math.max(1, Math.floor(X0 / tile)); k <= Math.floor(X1 / tile); k++) {
      if (K.hash(k, 11, 77) > 0.7) continue;
      var X = k * tile + 20 + K.hash(k, 12, 77) * 130, sx = C.NOW_X + X - cam; if (sx > C.NOW_X - 50 || sx < -60) continue;
      var y = sim.trailAt(X); if (y == null || y !== y || y === Infinity || y < 70 || (sim.isHole && sim.isHole(X))) continue;
      var yl = sim.trailAt(X - 14), yr = sim.trailAt(X + 14); if (yl == null || yr == null || yl === Infinity || yr === Infinity || Math.abs(yl - yr) > 24) continue;
      var a = ss(C.NOW_X - 50, C.NOW_X - 160, sx) * lampMask(sx, y, sim); if (a < 0.02) continue;
      var id = K.Scene.themeAt ? K.Scene.themeAt(stg, X) : stg.theme, th = K.THEMES[id]; if (!th || th.ground === 3) continue;
      var sp = spillSpr(id, K.hash(k, 13, 77) < 0.84 ? 0 : 1, k % 6);
      ctx.globalAlpha = a; ctx.save(); ctx.translate(sx, y); ctx.rotate(Math.atan2(yr - yl, 28)); ctx.drawImage(sp.c, -sp.ax, -sp.ay, sp.w, sp.h); ctx.restore(); PF.nSpill++; if (PF.dbg) PF.dbg.push([Math.round(sx), Math.round(y), +a.toFixed(2)]);
    }
    ctx.globalAlpha = 1;
  }

  // ================= 鉛筆と手の影 =================
  var penC = null, shC = null;
  // 六角の鉛筆（深い緑の塗り、削った木、芯の黒）。先が左、軸が右へ
  function penSpr() {
    if (penC) return penC; var L = 340, hw = 7.2, k2 = 2, pad = 6, W = L + 8, H = hw * 2 + pad * 2, c = wc.canvas(W * k2, H * k2), x = c.getContext('2d'), i;
    x.scale(k2, k2); x.translate(3, H / 2); var gx = 9, cone = 31, f1 = hw * 0.34;
    var g = x.createLinearGradient(0, -hw, 0, hw); g.addColorStop(0, '#f4e0bb'); g.addColorStop(0.45, '#e1c291'); g.addColorStop(1, '#b48a5c');
    x.fillStyle = g; x.beginPath(); x.moveTo(gx - 0.5, -2); x.lineTo(cone + 4, -hw); x.lineTo(cone + 4, hw); x.lineTo(gx - 0.5, 2); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(140,96,52,0.32)'; x.lineWidth = 0.4; for (i = 0; i < 5; i++) { var yy = -hw * 0.86 + i * hw * 0.43; x.beginPath(); x.moveTo(gx + 3, yy * 0.22); x.quadraticCurveTo(cone * 0.62, yy * 0.6, cone + 2, yy); x.stroke(); }
    // 塗りのふち: 六角の角で深く、面のまんなかで先へ出る
    [[-hw, -f1, '#6d9c7c'], [-f1, f1, '#3e6d52'], [f1, hw, '#284a37']].forEach(function (b) {
      var yc = (b[0] + b[1]) / 2, hb = (b[1] - b[0]) / 2, j; x.fillStyle = b[2]; x.beginPath(); x.moveTo(L, b[0]); x.lineTo(cone + 3.4, b[0]);
      for (j = 0; j <= 10; j++) { var y2 = b[0] + (b[1] - b[0]) * j / 10, u = (y2 - yc) / hb; x.lineTo(cone + 3.4 - 4.4 * (1 - u * u), y2); }
      x.lineTo(L, b[1]); x.closePath(); x.fill();
    });
    x.strokeStyle = 'rgba(255,255,255,0.17)'; x.lineWidth = 0.5; [-f1, f1].forEach(function (yy) { x.beginPath(); x.moveTo(cone + 3.4, yy); x.lineTo(L, yy); x.stroke(); });
    x.strokeStyle = 'rgba(255,255,255,0.24)'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(cone + 7, -hw + 1.3); x.lineTo(L, -hw + 1.3); x.stroke();
    x.strokeStyle = 'rgba(8,18,12,0.5)'; x.lineWidth = 0.7; x.beginPath(); x.moveTo(cone + 3, hw - 0.35); x.lineTo(L, hw - 0.35); x.stroke();
    // 金の刻印（2B）
    x.save(); x.fillStyle = 'rgba(214,180,90,0.92)'; x.font = 'bold 6px Georgia,serif'; x.textBaseline = 'middle'; x.fillText('2B', 132, 0.4); x.fillRect(146, -0.35, 26, 0.7); x.fillRect(176, -0.35, 5, 0.7); x.fillRect(184, -0.35, 9, 0.7); x.restore();
    // 芯
    var g2 = x.createLinearGradient(0, -2, 0, 2); g2.addColorStop(0, '#5c5c68'); g2.addColorStop(0.5, '#2b2b33'); g2.addColorStop(1, '#18181e');
    x.fillStyle = g2; x.beginPath(); x.moveTo(0.4, -0.55); x.lineTo(gx, -2); x.lineTo(gx + 1.4, -1.8); x.lineTo(gx + 1.4, 1.8); x.lineTo(gx, 2); x.lineTo(0.4, 0.55); x.quadraticCurveTo(-0.35, 0, 0.4, -0.55); x.fill();
    x.strokeStyle = 'rgba(230,230,242,0.5)'; x.lineWidth = 0.35; x.beginPath(); x.moveTo(1, -0.5); x.lineTo(gx, -1.3); x.stroke();
    return (penC = { c: c, w: W, h: H, tx: 3, ty: H / 2 });
  }
  // 鉛筆と手の影（手は見えない。影だけ）。先を原点に、軸の向きに描いておく
  function shadowSpr() {
    if (shC) return shC; var W = 460, H = 230, tx = 30, ty = 70, c = wc.canvas(W, H), x = c.getContext('2d'), canBlur = typeof x.filter === 'string';
    function pencil(a) { x.fillStyle = 'rgba(36,24,12,' + a + ')'; x.beginPath(); x.moveTo(0, -0.5); x.lineTo(30, -2.6); x.lineTo(400, -6); x.lineTo(400, 7); x.lineTo(30, 3.6); x.lineTo(0, 0.5); x.closePath(); x.fill(); }
    function hand(a) {
      x.fillStyle = 'rgba(36,24,12,' + a + ')';
      [[92, 4, 34, 8, -0.04], [104, 15, 30, 8, 0.14], [116, 25, 26, 7.5, 0.26], [96, -8, 24, 7, -0.34]].forEach(function (q) { x.beginPath(); x.ellipse(q[0], q[1], q[2], q[3], q[4], 0, TAU); x.fill(); });
      x.beginPath(); x.ellipse(205, 40, 100, 58, 0.18, 0, TAU); x.fill(); x.beginPath(); x.ellipse(140, 22, 40, 20, 0.2, 0, TAU); x.fill();
    }
    x.translate(tx, ty);
    if (canBlur) { x.filter = 'blur(1.3px)'; pencil(0.42); x.filter = 'blur(10px)'; hand(0.2); x.filter = 'none'; }
    else { var i; for (i = 0; i < 4; i++) { x.save(); x.translate(i * 0.4, i * 0.4); pencil(0.09); x.restore(); } for (i = 0; i < 6; i++) { x.save(); x.translate(150, 20); x.scale(1 + i * 0.05, 1 + i * 0.08); x.translate(-150, -20); hand(0.04); x.restore(); } }
    return (shC = { c: c, w: W, h: H, tx: tx, ty: ty });
  }
  function drawShadow(ctx, x, y, ang, lift) {
    var sh = shadowSpr(); ctx.translate(x + lift * 9, y + lift * 13); ctx.rotate(ang + 0.13); ctx.globalAlpha = 1 - lift * 0.4; ctx.drawImage(sh.c, -sh.tx, -sh.ty, sh.w, sh.h); ctx.globalAlpha = 1;
  }
  function drawPencil(ctx, x, y, ang, lift) {
    var sp = penSpr(), sc = 1 + lift * 0.05; ctx.translate(x - lift * 2, y - lift * 5); ctx.rotate(ang); ctx.scale(sc, sc); ctx.drawImage(sp.c, -sp.tx, -sp.ty, sp.w, sp.h);
  }
  PF.drawPencil = function (ctx, x, y, ang, lift) { ctx.save(); drawShadow(ctx, x, y, ang, lift || 0); ctx.restore(); ctx.save(); drawPencil(ctx, x, y, ang, lift || 0); ctx.restore(); };

  // ================= 紙の縁（机が見える） =================
  var deskCv = null, deskN = -1, watch = false;
  function knot(x, cx, cy, s) { for (var i = 0; i < 7; i++) { x.strokeStyle = 'rgba(38,18,6,' + (0.16 + 0.05 * (i % 2)) + ')'; x.lineWidth = 0.8 + (i % 3) * 0.5; x.beginPath(); x.ellipse(cx, cy, s * (4 + i * 5.5), s * (1.6 + i * 2.1), 0.04, 0, TAU); x.stroke(); } x.fillStyle = 'rgba(40,20,8,0.45)'; x.beginPath(); x.ellipse(cx, cy, s * 3.2, s * 1.3, 0.04, 0, TAU); x.fill(); }
  function paintDesk(x, n) {
    var r = wc.rng(77), i, j, W = 960, H = 540; x.setTransform(1.5, 0, 0, 1.5, 0, 0);
    var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#74492a'); g.addColorStop(1, '#5b371f'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (i = 0; i < 110; i++) {
      var y0 = r() * 580 - 20, amp = 2 + r() * 7, f = 0.003 + r() * 0.006, ph = r() * 6.28, dark = r() < 0.62; x.strokeStyle = dark ? 'rgba(40,20,8,' + (0.1 + r() * 0.24) + ')' : 'rgba(196,138,86,' + (0.07 + r() * 0.12) + ')'; x.lineWidth = 0.5 + r() * 2.3; x.beginPath();
      for (j = 0; j <= 50; j++) { var xx = j * 20 - 10, yy = y0 + Math.sin(xx * f + ph) * amp + Math.sin(xx * f * 3.1 + ph * 2) * amp * 0.3 + 26 * Math.exp(-Math.pow((xx - 150) / 90, 2)) * Math.exp(-Math.pow((y0 - 506) / 40, 2)) * Math.sign(y0 - 506 || 1); if (j) x.lineTo(xx, yy); else x.moveTo(xx, yy); }
      x.stroke();
    }
    knot(x, 150, 506, 1.1); knot(x, 872, 28, 0.8);
    x.strokeStyle = 'rgba(22,10,3,0.6)'; x.lineWidth = 1.6; [24, 520].forEach(function (yy) { x.beginPath(); x.moveTo(0, yy); x.lineTo(W, yy + 1.5); x.stroke(); }); x.strokeStyle = 'rgba(210,160,110,0.12)'; x.lineWidth = 1; [26, 522].forEach(function (yy) { x.beginPath(); x.moveTo(0, yy); x.lineTo(W, yy + 1.5); x.stroke(); });
    // 消しかす（六夜から）と、定規の端（九夜から）
    if (n >= 6) for (i = 0; i < 4 + (n - 6) * 2; i++) { var cx = 14 + r() * 120, cy = r() < 0.5 ? 8 + r() * 12 : 524 + r() * 12; if (r() < 0.4) { cx = 20 + r() * 900; cy = 528 + r() * 9; } x.save(); x.translate(cx, cy); x.rotate(r() * 6.28); x.fillStyle = 'rgba(236,222,214,0.85)'; x.beginPath(); x.ellipse(0, 0, 3 + r() * 4, 1.2 + r() * 0.8, 0, 0, TAU); x.fill(); x.strokeStyle = 'rgba(120,100,96,0.5)'; x.lineWidth = 0.5; x.stroke(); x.restore(); }
    if (n >= 9) { x.save(); x.translate(-20, 2); x.rotate(-0.035); x.fillStyle = '#e8d9b0'; x.fillRect(0, 0, 260, 15); x.fillStyle = 'rgba(60,40,20,0.3)'; x.fillRect(0, 15, 260, 2); x.strokeStyle = 'rgba(40,40,60,0.75)'; x.lineWidth = 0.7; for (i = 0; i < 52; i++) { x.beginPath(); x.moveTo(20 + i * 5, 15); x.lineTo(20 + i * 5, i % 10 === 0 ? 7 : i % 5 === 0 ? 9.5 : 11.5); x.stroke(); } x.restore(); }
    // 卓上の灯り（左上から、あたたかく）。遠いところは暗い
    var lg = x.createRadialGradient(260, 150, 40, 260, 150, 920); lg.addColorStop(0, 'rgba(255,204,130,0.26)'); lg.addColorStop(0.45, 'rgba(255,180,100,0.05)'); lg.addColorStop(1, 'rgba(10,4,0,0.42)'); x.fillStyle = lg; x.fillRect(0, 0, W, H);
  }
  function desk(n) {
    var wr = document.getElementById('wrap'); if (!wr) return null;
    if (!deskCv) { deskCv = document.createElement('canvas'); deskCv.id = 'pfDesk'; deskCv.width = 1440; deskCv.height = 810; deskCv.style.cssText = 'position:absolute;left:0;top:0;width:960px;height:540px;display:none;pointer-events:none'; wr.insertBefore(deskCv, wr.firstChild); }
    if (deskN !== n) { deskN = n; paintDesk(deskCv.getContext('2d'), n); }
    return deskCv;
  }
  function papers() { var a = [], ids = ['cv', 'cv2', 'cv3'], i; for (i = 0; i < ids.length; i++) { var e = document.getElementById(ids[i]); if (e) a.push(e); } return a; }
  function startEdge(sim) {
    var n = nightOf(sim), k = K.clamp((n - 1) / 11, 0, 1), sg = n % 2 ? 1 : -1;
    st.edge = { t: 0, n: n, dur: 0.32 + 2.9 * Math.pow(k, 1.25), s: 1 - (0.011 + 0.129 * Math.pow(k, 1.4)), rot: sg * (0.1 + 0.55 * k), dx: -(2 + 12 * k) * sg, dy: 1 + 7 * k, ox: C.NOW_X, oy: K.clamp(sim.dotY, 140, 400), f: 0, kill: false };
    desk(n); sfx('paperEdge', { night: n, dur: st.edge.dur, size: 1 - st.edge.s });
    if (!watch) { watch = true; requestAnimationFrame(watchEdge); }
  }
  function envelope(e) { var u = e.t / e.dur, a = Math.max(0.24, 0.08 / e.dur), b = Math.max(0.36, 0.11 / e.dur); return u < a ? K.smooth(u / a) : u > 1 - b ? K.smooth((1 - u) / b) : 1; }
  function applyEdge(e, f) {
    e.f = f; var els = papers(), s = 1 - (1 - e.s) * f, tr = f < 0.0015 ? '' : 'translate(' + (e.dx * f).toFixed(2) + 'px,' + (e.dy * f).toFixed(2) + 'px) rotate(' + (e.rot * f).toFixed(3) + 'deg) scale(' + s.toFixed(5) + ')', i;
    for (i = 0; i < els.length; i++) { var el = els[i]; el.style.transformOrigin = e.ox + 'px ' + e.oy + 'px'; el.style.transform = tr; if (el.id === 'cv') el.style.boxShadow = tr ? '0 0 0 1px rgba(80,60,34,' + (0.3 * f).toFixed(3) + '),3px 5px 7px rgba(20,10,2,' + (0.5 * f).toFixed(3) + '),12px 18px 30px rgba(20,10,2,' + (0.35 * f).toFixed(3) + ')' : ''; }
    if (deskCv) deskCv.style.display = tr ? 'block' : 'none';
  }
  // 止めた・画面が変わった・巻き戻した時は、すぐに紙を戻す
  function watchEdge() {
    var e = st.edge; if (!e) { watch = false; return; }
    var S0 = K.state, gone = (!PF.noWatch && now() - st.lastUp > 160) || (S0 && (S0.screen !== 'play' || S0.paused || S0.overlay || S0.rew));
    if (gone && PF.freezeEdge == null) e.kill = true;
    if (e.kill) { e.f *= 0.78; applyEdge(e, e.f); if (e.f < 0.002) { applyEdge(e, 0); st.edge = null; watch = false; return; } }
    requestAnimationFrame(watchEdge);
  }
  PF.edgeNow = function (sim, n) { if (!sim) return; if (n) { st.edgePlan = { t: 0, done: true }; } startEdge(sim); };

  // ================= ぱらぱら漫画 =================
  // sheet: 絵日記の紙, under: その上の絵（660×214）。o: {stage, theme, trail, lights, first}
  var hatchC = [];
  function hatch(i, col) {
    var key = i + col; if (hatchC[key]) return hatchC[key]; var c = wc.canvas(40, 40), x = c.getContext('2d'), r = wc.rng(i * 13 + 3), j; x.strokeStyle = wc.rgba(col, 0.5); x.lineCap = 'round';
    for (j = 0; j < 9; j++) { var o = j * 5 + r() * 2 - 4; x.lineWidth = 0.7 + r() * 0.6; x.beginPath(); x.moveTo(o, 42); x.lineTo(o + 26 + r() * 6, -2); x.stroke(); x.beginPath(); x.moveTo(o - 40, 42); x.lineTo(o - 14 + r() * 6, -2); x.stroke(); }
    return (hatchC[key] = c);
  }
  PF.flipbook = function (sheet, under, o) {
    if (!sheet || !under || !o || !o.trail || o.trail.length < 2 || !document.createElement) return null;
    var W = 660, H = 214, k2 = 2, cv = document.createElement('canvas'); cv.width = W * k2; cv.height = H * k2;
    cv.style.cssText = 'position:absolute;width:' + W + 'px;height:' + H + 'px;left:' + under.offsetLeft + 'px;top:' + under.offsetTop + 'px;pointer-events:none;z-index:3';
    sheet.appendChild(cv);
    var x = cv.getContext('2d'), stg = o.stage, th = K.THEMES[o.theme] || K.THEMES.road, P0 = th.pal, ink = P0.ink || '#243463', pc = P0.pencil || '#56566a', gr = P0.grid || '#7fa2cc';
    var prog = 1.9, hold = o.first ? 0.34 : 0.16, fade = 0.34, N = Math.round(prog * 12), t0 = now(), last = -1, tr = o.trail, n = tr.length, lagF = K.clamp((stg.lag || 2) / (stg.goal || 40), 0.025, 0.14);
    var gl = !!(K.gl && K.gl.ok), ctl = { done: false, skipped: false, dur: prog + hold, onEnd: null };
    // 絵日記の絵と同じ置き方（WebGL の絵は 960×540 を切り抜く。2D の絵は紙の中に直接）
    var FX = gl ? function (f) { return 20 + 920 * f; } : function (f) { return W * 0.07 + W * 0.86 * f; }, FY = gl ? function (v) { return 150 + (v - 60) / 436 * 250; } : function (v) { return H * 0.16 + (v - 60) / 436 * H * 0.62; };
    function at(f) { var q = K.clamp(f, 0, 1) * (n - 1), i = Math.min(n - 2, Math.floor(q)), a = tr[i], b = tr[i + 1]; if (a < 0 && b < 0) return null; if (a < 0) a = b; if (b < 0) b = a; return a + (b - a) * (q - i); }
    function page(k, u, end, tsec) {
      var p = (k + 1) / N, jx = (K.hash(k, 1, 7) - 0.5) * 1.4, jy = (K.hash(k, 2, 7) - 0.5) * 1.1, rot = (K.hash(k, 3, 7) - 0.5) * 0.005, PW = W - 4, PH = H - 4, i;
      x.setTransform(k2, 0, 0, k2, 0, 0); x.clearRect(0, 0, W, H);
      // 残りの紙の束（右と下のふち）
      var left = Math.max(1, Math.round(4 * (1 - k / N))); for (i = left; i >= 1; i--) { x.fillStyle = i % 2 ? '#ece3cb' : '#e4d9bd'; x.fillRect(i * 0.9, i * 0.9, PW, PH); }
      x.save(); x.translate(W / 2 + jx, H / 2 + jy); x.rotate(rot); x.translate(-W / 2, -H / 2);
      x.fillStyle = k % 2 ? '#f8f1df' : '#f6eedb'; x.fillRect(0, 0, PW, PH); x.save(); x.beginPath(); x.rect(0, 0, PW, PH); x.clip();
      x.strokeStyle = wc.rgba(gr, 0.2); x.lineWidth = 0.6; for (i = 1; i < 34; i++) { x.beginPath(); x.moveTo(i * 19.25 + 0.5, 0); x.lineTo(i * 19.25 + 0.5, PH); x.stroke(); if (i < 12) { x.beginPath(); x.moveTo(0, i * 19.25 - 6); x.lineTo(PW, i * 19.25 - 6); x.stroke(); } }
      if (gl) { x.scale(0.6875, 0.6875); x.translate(0, -141.8); }
      // 線（ページごとに、手描きで少しずつちがう）と、その下の鉛筆の斜線
      var seg = [], segs = [], f, step = 1 / 110, v;
      for (f = 0; f <= p + 1e-6; f += step) { v = at(f); var hole = tr[Math.round(K.clamp(f, 0, 1) * (n - 1))] < 0; if (v == null || hole) { if (seg.length > 1) segs.push(seg); seg = []; continue; } var ii = Math.round(f * 110); seg.push([FX(f) + (K.hash(ii, k, 3) - 0.5) * 1.1, FY(v) + (K.hash(ii, k, 4) - 0.5) * 1.3]); }
      if (seg.length > 1) segs.push(seg);
      var hp = x.createPattern(hatch(k % 3, pc), 'repeat'), dep = gl ? 46 : 30;
      segs.forEach(function (s) { x.save(); x.beginPath(); x.moveTo(s[0][0], s[0][1]); s.forEach(function (q) { x.lineTo(q[0], q[1]); }); for (var j = s.length - 1; j >= 0; j--) x.lineTo(s[j][0], s[j][1] + dep); x.closePath(); x.clip(); x.globalAlpha = 0.7; x.fillStyle = hp; x.fillRect(s[0][0] - 2, 0, s[s.length - 1][0] - s[0][0] + 4, 600); x.restore(); });
      // ほかの世界線（このページで 落ちた回の線）: うすい鉛筆の点線で いっしょに のびて、落ちた所で 灰色のミチが ころん
      (o.worlds || []).forEach(function (w, wi) {
        var wt = w.tr, wn = wt.length, fe = Math.min(p, w.f), sg = [], sgs = [], f2; if (wn < 2) return;
        for (f2 = 0; f2 <= fe + 1e-6; f2 += step) { var q2 = f2 * 149, i2 = Math.min(wn - 2, Math.floor(q2)), a2 = wt[i2], b2 = wt[i2 + 1]; if (a2 == null || a2 < 0 || b2 == null || b2 < 0) { if (sg.length > 1) sgs.push(sg); sg = []; continue; } var v2 = a2 + (b2 - a2) * Math.min(1, q2 - i2); sg.push([FX(f2) + (K.hash(wi, Math.round(f2 * 110), 5) - 0.5) * 1.6, FY(v2) + (K.hash(wi, Math.round(f2 * 110), 6) - 0.5) * 1.2]); }
        if (sg.length > 1) sgs.push(sg);
        x.save(); x.globalAlpha = 0.45; x.strokeStyle = pc; x.lineWidth = gl ? 2.4 : 1.6; x.lineCap = 'round'; x.setLineDash(gl ? [7, 6] : [5, 4]); sgs.forEach(function (s) { x.beginPath(); s.forEach(function (q, j) { if (j) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.stroke(); }); x.setLineDash([]); x.restore();
        if (p >= w.f && sgs.length && K.actor) { var ls = sgs[sgs.length - 1], lq = ls[ls.length - 1], dk = Math.min(1, (p - w.f) * 5); x.save(); x.globalAlpha = 0.55; try { x.filter = 'grayscale(1) contrast(0.85) brightness(1.12)'; } catch (e9) { } K.actor.michi(x, lq[0], lq[1] + 4 + 12 * dk, { t: tsec, still: true, fear: true, scale: (gl ? 1.2 : 0.8) * 0.72, rot: 0.55 * dk * (wi % 2 ? 1 : -1), rotFree: true, scarf: +stg.id >= 6, boil: k + wi }); x.restore(); }
      });
      if (end && o.worlds && o.worlds.length) { x.save(); x.globalAlpha = 0.75; x.fillStyle = pc; x.font = (gl ? 22 : 15) + 'px ' + K.FONT.hand; x.textAlign = 'left'; x.fillText(K.T('ほかの 世界線 ×' + o.worlds.length, 'other worldlines ×' + o.worlds.length), gl ? 34 : 14, gl ? 420 : PH - 12); x.restore(); }
      x.lineJoin = 'round'; x.lineCap = 'round'; x.strokeStyle = ink; x.lineWidth = gl ? 5.4 : 3.6; segs.forEach(function (s) { x.beginPath(); s.forEach(function (q, j) { if (j) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.stroke(); });
      // 通した光
      var c2f = stg && stg.ch === 2 && K.Ch2fx && K.Ch2fx.bubble;
      (o.lights || []).forEach(function (q, qi) { if (q[0] > p) return; var sz = gl ? 22 : 15, bz = sz * 1.5; if (c2f) { K.Ch2fx.bubble(x, FX(q[0]), FY(q[1]), sz * 0.45); return; } if (K.Scene.bloom) { x.save(); x.globalAlpha = 0.5; x.drawImage(K.Scene.bloom('#ffce5a', qi), FX(q[0]) - bz / 2, FY(q[1]) - bz / 2, bz, bz); x.restore(); } x.drawImage(K.Scene.star('on'), FX(q[0]) - sz / 2, FY(q[1]) - sz / 2, sz, sz); });
      // ぴったりの金のしるし（遊んでいた時と同じ形: 線の上の金のクレヨンと、小さな四つの光）
      (o.golds || []).forEach(function (g, gi) { if (g > p) return; var gv = at(g); if (gv == null) return; var gx = FX(g), gy = FY(gv), r = gl ? 7 : 4.6, sy = gy - (gl ? 22 : 14); x.save(); x.lineCap = 'round'; x.strokeStyle = 'rgba(232,176,48,0.9)'; x.lineWidth = gl ? 6 : 4; x.beginPath(); x.moveTo(gx - (gl ? 14 : 9), FY(at(Math.max(0, g - 0.006)) || gv)); x.lineTo(gx + (gl ? 14 : 9), FY(at(Math.min(1, g + 0.006)) || gv)); x.stroke(); x.fillStyle = '#f2bf3c'; x.strokeStyle = 'rgba(140,90,10,0.8)'; x.lineWidth = 1; x.beginPath(); x.moveTo(gx, sy - r); x.quadraticCurveTo(gx + 1, sy - 1, gx + r, sy); x.quadraticCurveTo(gx + 1, sy + 1, gx, sy + r); x.quadraticCurveTo(gx - 1, sy + 1, gx - r, sy); x.quadraticCurveTo(gx - 1, sy - 1, gx, sy - r); x.fill(); x.stroke(); x.restore(); });
      // 旅人（線の先から少しおくれて歩く）
      var ft = end ? 0.926 : Math.max(0.01, p - lagF), my = at(ft), sc = gl ? 1.2 : 0.8;
      if (my != null && K.actor) { var w9 = end && tsec > 0.12; if (c2f) { x.save(); K.Ch2fx.pencil(x); } K.actor.michi(x, FX(ft), FY(my), { t: tsec, phase: w9 ? 0 : k * 1.35, u: w9 ? 100 : 140, still: w9, wave: w9, smile: w9, scale: sc, scarf: +stg.id >= 6, dir: w9 ? -1 : 1 }); if (c2f) x.restore(); }
      // 線の先の点
      if (!end) { var hv = at(p); if (hv != null) { x.fillStyle = '#dc3d28'; x.beginPath(); x.arc(FX(p), FY(hv), gl ? 8.5 : 5.6, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,214,190,0.8)'; x.beginPath(); x.arc(FX(p) - 2.4, FY(hv) - 2.6, gl ? 2.2 : 1.5, 0, TAU); x.fill(); } }
      x.restore();
      // ページの番号（ミチの字）
      x.save(); x.globalAlpha = 0.5; x.fillStyle = pc; x.font = '13px ' + K.FONT.hand; x.textAlign = 'right'; x.fillText(String(k + 1), PW - 10, PH - 9); x.restore();
      // めくれる角（右下）
      if (!end) {
        var cs = 14 + 30 * Math.sin(Math.min(1, u) * Math.PI), A = [PW - cs, PH], B = [PW, PH - cs * 0.74], Cc = [PW, PH], dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx * dx + dy * dy, t9 = ((Cc[0] - A[0]) * dx + (Cc[1] - A[1]) * dy) / L2, Fp = [A[0] + dx * t9, A[1] + dy * t9], R = [2 * Fp[0] - Cc[0], 2 * Fp[1] - Cc[1]];
        x.fillStyle = '#e9dfc5'; x.beginPath(); x.moveTo(A[0], A[1]); x.lineTo(Cc[0], Cc[1]); x.lineTo(B[0], B[1]); x.closePath(); x.fill();
        x.fillStyle = 'rgba(70,50,20,0.16)'; x.beginPath(); x.moveTo(A[0] - 2, A[1]); x.lineTo(R[0] - 3, R[1] + 2); x.lineTo(B[0], B[1] - 2); x.closePath(); x.fill();
        var gg = x.createLinearGradient(Fp[0], Fp[1], R[0], R[1]); gg.addColorStop(0, '#fffaf0'); gg.addColorStop(1, '#e2d6ba'); x.fillStyle = gg; x.beginPath(); x.moveTo(A[0], A[1]); x.lineTo(R[0], R[1]); x.lineTo(B[0], B[1]); x.closePath(); x.fill(); x.strokeStyle = 'rgba(120,100,70,0.35)'; x.lineWidth = 0.6; x.stroke();
      }
      x.restore();
    }
    ctl.skip = function () { if (ctl.done) return; ctl.skipped = true; t0 = now() - (prog + hold) * 1000; };
    function finish() { if (ctl.done) return; ctl.done = true; if (ctl.onEnd) ctl.onEnd(); }
    sfx('flipStart', { dur: prog, pages: N, first: !!o.first });
    function tick() {
      if (!cv.isConnected) { finish(); return; }
      var t = PF.flipT != null ? PF.flipT : (now() - t0) / 1000;
      if (t < prog) { var q = Math.max(0, t) / prog * N, k = Math.min(N - 1, Math.floor(q)); if (k !== last) { last = k; sfx('flipPage', { i: k, n: N }); } page(k, q - k, false, t); }
      else if (t < prog + hold) { if (last !== N) { last = N; sfx('flipStop', {}); } page(N - 1, 1, true, t - prog); }
      else { finish(); var a = 1 - (t - prog - hold) / (ctl.skipped ? 0.2 : fade); if (a <= 0) { cv.remove(); return; } cv.style.opacity = a.toFixed(3); page(N - 1, 1, true, t - prog); }
      requestAnimationFrame(tick);
    }
    tick();
    return ctl;
  };
})(typeof window !== 'undefined' ? window : globalThis);
