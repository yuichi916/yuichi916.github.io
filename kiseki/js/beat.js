// 光を、その夜の曲の拍の上へ置きなおす（audio.js のあとに読む）。
// 曲の拍の格子（半拍。遅い曲は四分の一拍）は K.audio.planOf(面) が決める。光はいちばん近い格子の点へ動く（最大で格子の半分）。
// なぞる線の上の光は、線の上に残るように高さも計算しなおす。六夜の「音のある光」（旋律そのもの）は動かさない。
// 元の時刻・高さは _t0・_y0 に残すので、何度呼んでも同じ結果になる。面を書きかえたら K.beatSnap(面) を呼びなおす。
(function (root) {
  'use strict';
  var K = root.K;
  function keep(o, k, v) { try { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); } catch (e) { o[k] = v; } }
  // なぞる線の上に置かれた光なら、その線と位置 u を返す
  function traceOf(st, t, y) {
    var i, j, tr, u; for (i = 0; i < (st.traces || []).length; i++) { tr = st.traces[i]; if (!K.TRACES || !K.TRACES[tr.id]) continue; for (j = 0; j < (tr.st || []).length; j++) { u = tr.st[j]; if (Math.abs(tr.t + tr.L * u - t) < 0.002 && Math.abs(Math.round(tr.b - tr.a * K.TRACES[tr.id].f(u)) - 20 - y) <= 1) return tr; } }
    return null;
  }
  K.beatSnap = function (st) {
    var A = K.audio, stars = st && st.stars, plan, used = {}, moved = 0, i, s, g, tr, u, key;
    if (!A || !A.planOf || !stars || !stars.length) return 0;
    for (i = 0; i < stars.length; i++) { s = stars[i]; if (s._t0 == null) { keep(s, '_t0', s[0]); keep(s, '_y0', s[1]); } else { s[0] = s._t0; s[1] = s._y0; } }
    if (st.noSnap) return 0; /* ページが玉の位置を自分で決めている（物の前後の平らな所など）時は、拍へ動かさない */
    var ps = st; if (st.snapTheme) { ps = {}; for (var k9 in st) ps[k9] = st[k9]; ps.theme = st.snapTheme; } /* 玉の位置を、ほかの曲（例 一夜のカノン）の拍で決めたページ */
    plan = A.planOf(ps, true); if (!plan) return 0;
    for (i = 0; i < stars.length; i++) {
      s = stars[i]; if (s[2] && s[2].note != null) continue;
      g = plan.snap(s._t0); key = Math.round(g.t * 1000);
      // 二つの光が同じ点に重なるなら、あとの光は元の所のまま
      if (used[key] || !isFinite(g.t)) continue;
      tr = traceOf(st, s._t0, s._y0);
      if (tr) { u = (g.t - tr.t) / tr.L; if (u < 0.02 || u > 0.98) continue; s[1] = Math.round(K.traceY(tr, u)) - 20; }
      s[0] = +g.t.toFixed(3); used[key] = 1; if (Math.abs(s[0] - s._t0) > 1e-4) moved++;
    }
    stars.sort(function (a, b) { return a[0] - b[0]; });
    return moved;
  };
  (K.STAGES || []).forEach(function (st) { K.beatSnap(st); });
})(typeof window !== 'undefined' ? window : globalThis);
