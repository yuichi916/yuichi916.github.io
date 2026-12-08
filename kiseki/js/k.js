// 定数と小さな道具
(function (root) {
  'use strict';
  var K = root.K = root.K || {};
  // 体験版（二章まで）。完成版を出す時は false に（題名の「体験版」と、二章の終わりの「体験版は ここまで」が消える）
  K.TRIAL = root.KISEKI_FULL ? false : true;
  var C = K.C = {
    W: 960, H: 540, NOW_X: 700, TOP: 60, BOT: 496,
    SCROLL: 140, DT: 1 / 120,
    VMAX: 900, DOT_R: 8, ZV: 300,
    G: 560, GSLOPE: 200, RELAX: 0.25, KL: 0.3, UMIN: 76, UMAX: 520, STEP: 18, JUMPH: 98,
    TRAV_X0: 290, STAR_R: 33, START_Y: 350, EDGE: 24, BODY: 20, GRAB: 10, HOP: 34, EASE: 25, LAGV: 0.03, STICK: 1.2, DARK: 6, TRACE: 21
  };
  C.DX = C.SCROLL * C.DT;
  C.LAG0 = C.NOW_X - C.TRAV_X0;
  K.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  K.lerp = function (a, b, f) { return a + (b - a) * f; };
  K.smooth = function (f) { f = K.clamp(f, 0, 1); return f * f * (3 - 2 * f); };
  // 0〜1 の決まった乱数（線の揺れに使う）
  // ハートの形（てん）。中心が (0,0)、r は丸だった時の半径（幅は 2.1r ほど）。jit(i) は 0〜1 の手描きのゆらぎ（なければ、なめらか）
  // 形は x = 16 sin^3 t、y = -(13 cos t - 5 cos 2t - 2 cos 3t - cos 4t)。上のくぼみと下のとがりが、見た目の真ん中に来るよう少しずらす
  K.heart = function (ctx, r, jit, n) {
    n = n || 30; var s = r / 15, i, t, x, y, q; ctx.beginPath();
    for (i = 0; i < n; i++) { t = i / n * 6.2832; x = 16 * Math.pow(Math.sin(t), 3); y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) - 2.5; q = jit ? 1 + (jit(i) - 0.5) * 0.1 : 1; if (i) ctx.lineTo(x * s * q, y * s * q); else ctx.moveTo(x * s * q, y * s * q); }
    ctx.closePath();
  };
  K.hash = function (a, b, c) {
    var h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1274126177)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
})(typeof window !== 'undefined' ? window : globalThis);
