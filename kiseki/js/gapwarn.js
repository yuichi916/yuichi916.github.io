// 道の切れ目を、わかりやすく知らせる（見た目と音だけ。遊びの決まり sim.js には触らない）
//  1) 切れた瞬間（黒い鳥が道を食べた・点が切れ目に入って線がとぎれた）: 赤ペンの大きな「きれた！」、紙の破れる音、画面が少しゆれる
//  2) 切れ目が旅人の前にある間: 両はしに赤い点線、上に「きれめ」と下向きの矢印、旅人が跳ぶ道すじ（点線の放物線）
//  3) 跳んでも届かない時（向こう側が高すぎる・遠すぎる）: 道すじが穴へ落ち、向こう側に「ここを ひくく」と赤い矢印（点を下げる所）
//  4) 旅人が近づくと「あっ！」（moves.js が G.ahead を見る）
// scene.js が S.reset で G.reset、S.update で G.update、旅人を描く前に G.draw を呼ぶ
(function (root) {
  'use strict';
  var K = root.K, C = K.C, G = K.gapWarn = {};
  var st;
  G.reset = function () { st = { pops: [], seen: {}, nHole: 0 }; };
  G.reset();
  function list(sim) {
    var out = [], i;
    for (i = 0; i < sim.gaps.length; i++) if (sim.gaps[i].X1 - sim.gaps[i].X0 >= 4) out.push({ X0: sim.gaps[i].X0, X1: sim.gaps[i].X1, id: 'g' + i, hole: false });
    for (i = 0; i < sim.holes.length; i++) out.push({ X0: sim.holes[i][0], X1: sim.holes[i][1], id: 'h' + i, hole: true });
    return out;
  }
  function edgeY(sim, X, dir) { for (var k = 0; k < 8; k++) { var v = sim.g(X + dir * (2 + k * 3)); if (v != null && v !== Infinity) return v; } return null; }
  // 跳びこせるか（sim.js の跳び方と同じ式）: 手前のはしから跳んだ放物線が、向こうのはしで向こうの地面より上にあるか
  G.reach = function (sim, q) {
    var T = sim.T, y0 = edgeY(sim, q.X0, -1), y1 = edgeY(sim, q.X1, 1); if (y0 == null) return null;
    var g = C.G * sim.gravAt(q.X0), hv = -Math.sqrt(2 * g * (sim.stage.hop || C.HOP)), u = Math.max(T.u, sim.stage.hop ? 138 : 104), w = q.X1 - q.X0, t = w / u;
    var yArc = y0 + hv * t + 0.5 * g * t * t, pts = [], k;
    for (k = 0; k <= 14; k++) { var tt = t * k / 14; pts.push([q.X0 + u * tt, y0 + hv * tt + 0.5 * g * tt * tt]); }
    if (y1 == null) return { ok: null, y0: y0, y1: null, yArc: yArc, pts: pts };
    var ok = yArc <= y1 + 6;
    if (!ok) { for (k = 15; k <= 30; k++) { var t2 = t * k / 14, yy = y0 + hv * t2 + 0.5 * g * t2 * t2; pts.push([q.X0 + u * t2, yy]); if (yy > C.H + 20) break; } }
    return { ok: ok, y0: y0, y1: y1, yArc: yArc, pts: pts };
  };
  // 旅人の前のいちばん近い切れ目（moves.js から）
  G.ahead = function (sim) {
    var T = sim.T, best = null; if (!T || !T.active) return null;
    list(sim).forEach(function (q) { if (q.X1 > T.X && (!best || q.X0 < best.X0)) best = q; });
    if (!best) return null; var r = G.reach(sim, best); return { d: best.X0 - T.X, id: best.id, danger: r && r.ok === false, q: best };
  };
  function pop(sim, q, hole) {
    var y = edgeY(sim, q.X0, -1); if (y == null) y = sim.dotY;
    st.pops.push({ X: (q.X0 + q.X1) / 2, y: y - 30, t: 0, hole: hole, rot: (Math.random() - 0.5) * 0.3 });
    var S = K.Scene; if (S) S.shake = Math.max(S.shake || 0, 0.16);
    if (K.audio && K.audio.sx && K.audio.ctx) { K.audio.sx('tear', { v: 0.32, rate: 0.95 + Math.random() * 0.2 }); K.audio.sx('pebble', { at: 0.05, v: 0.08, rate: 0.7 }); }
  }
  G.update = function (dt, sim) {
    st.pops = st.pops.filter(function (p) { p.t += dt; return p.t < 1.25; });
    if (!sim || sim.ending) return;
    list(sim).forEach(function (q) {
      if (st.seen[q.id]) return;
      // 鳥が食べた穴はその場で。もとからの切れ目は、点が切れ目に入って線がとぎれた時
      if (q.hole || sim.penX() >= q.X0 + 2) { st.seen[q.id] = 1; pop(sim, q, q.hole); }
    });
  };
  function txt(ctx, s, x, y, size, o) { K.sceneText(ctx, s, x, y, size, o); }
  G.draw = function (ctx, sim, SX, clock) {
    if (!sim || !sim.T || !sim.T.active) return;
    var T = sim.T, en = K.lang === 'en', pen = sim.penX();
    var c2w = sim.stage && sim.stage.ch === 2;
    if (!c2w) list(sim).forEach(function (q) {
      if (q.X1 < T.X - 6 || q.X0 > pen + 4) return; // もう越えた・まだ描いていない
      var x0 = SX(q.X0), x1 = SX(q.X1); if (x1 < -40 || x0 > C.W + 40) return;
      var r = G.reach(sim, q); if (!r) return;
      var c2 = sim.stage && sim.stage.ch === 2, near = T.X > q.X0 - 420 ? 1 : 0.55, puls = 0.75 + 0.25 * Math.sin(clock * 9), dang = r.ok === false && !c2, col = r.ok === false ? '#c8341f' : '#d0603a';
      ctx.save(); ctx.globalAlpha = near;
      // はしの赤い点線
      ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.setLineDash([5, 5]); ctx.lineCap = 'round';
      [[x0, r.y0], [x1, r.y1]].forEach(function (p) { if (p[1] == null) return; ctx.beginPath(); ctx.moveTo(p[0], p[1] - 6); ctx.lineTo(p[0], Math.min(C.H, p[1] + 52)); ctx.stroke(); });
      // 跳ぶ道すじ（点線の放物線）。届かない時は穴へ落ちる線
      ctx.lineWidth = 1.8; ctx.setLineDash([2, 6]); ctx.globalAlpha = c2 ? 0 : near * (dang ? 0.95 : 0.5); ctx.beginPath(); r.pts.forEach(function (p, k) { var px = SX(p[0]), py = p[1] - C.BODY; if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py); }); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = near;
      // 「きれめ」と下向きの矢印
      var cx = (x0 + x1) / 2, ty = Math.min(r.y0, r.y1 == null ? r.y0 : r.y1) - 46;
      txt(ctx, en ? 'GAP' : 'きれめ', cx, ty, en ? 15 : 17, { col: col, halo: 4, rot: -0.04 });
      ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(cx, ty + 10); ctx.lineTo(cx, ty + 26); ctx.moveTo(cx - 6, ty + 20); ctx.lineTo(cx, ty + 27); ctx.lineTo(cx + 6, ty + 20); ctx.stroke();
      // 届かない: 向こう側に「ここを ひくく」と、下を指す大きな矢印
      if (dang && r.y1 != null) {
        var ax = x1 + 26, ay = r.y1 - 70 - 6 * Math.sin(clock * 9);
        ctx.globalAlpha = near * puls; ctx.strokeStyle = '#c8341f'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax, ay + 40); ctx.moveTo(ax - 10, ay + 28); ctx.lineTo(ax, ay + 42); ctx.lineTo(ax + 10, ay + 28); ctx.stroke();
        txt(ctx, en ? 'LOWER HERE' : 'ここを ひくく', ax + 4, ay - 14, en ? 15 : 18, { col: '#c8341f', halo: 5, rot: -0.05 });
      }
      ctx.restore();
    });
    // 先回り 1: これから点が通る所に、もとからの切れ目がある（点がそこを通る間は、線がかけない）。「いま」の右の白い紙に、赤い点線の帯
    if (!c2w) sim.gaps.forEach(function (q) {
      if (q.X0 <= pen || q.X0 > pen + 300 || q.X1 - q.X0 < 4) return; var x0 = SX(q.X0), x1 = SX(q.X1), a = K.clamp((pen + 300 - q.X0) / 80, 0, 1) * (0.7 + 0.3 * Math.sin(clock * 6));
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(200,52,31,0.08)'; ctx.fillRect(x0, C.TOP, x1 - x0, C.BOT - C.TOP);
      ctx.strokeStyle = '#c8341f'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); [x0, x1].forEach(function (xx) { ctx.beginPath(); ctx.moveTo(xx, C.TOP); ctx.lineTo(xx, C.BOT); ctx.stroke(); }); ctx.setLineDash([]);
      txt(ctx, en ? 'the line breaks here' : 'ここで せんが とぎれる', (x0 + x1) / 2, C.BOT - 16, en ? 14 : 16, { col: '#c8341f', halo: 5, alpha: a });
      ctx.restore();
    });
    // 先回り 2: 黒い鳥。点を通すと逃げる。通さないと、少しあとで道を食べる
    (sim.birds || []).forEach(function (bd) {
      var bx = SX(bd.X);
      if (bd.state === 0 && bd.X > pen && bd.X < pen + 280) { var a = K.clamp((pen + 280 - bd.X) / 70, 0, 1), rr = bd.w + 16 + 3 * Math.sin(clock * 8);
        ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#c8341f'; ctx.lineWidth = 2.2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(bx, bd.y, rr, 0, 6.2832); ctx.stroke();
        ctx.globalAlpha = a * 0.6; ctx.setLineDash([2, 6]); ctx.beginPath(); ctx.moveTo(C.NOW_X, sim.dotY); ctx.lineTo(bx - rr, bd.y); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = a;
        txt(ctx, en ? 'touch it: it flies off' : 'てんを あてると にげる', bx, bd.y - rr - 14, en ? 14 : 16, { col: '#c8341f', halo: 5, alpha: a }); ctx.restore(); }
      if (bd.state === 2) { var gy = sim.trailAt(bd.X + 4), hw = 60 - 9 * (sim.aD || 0), k2 = K.clamp(bd.t / 0.75, 0, 1); if (gy == null) return; var ax0 = SX(bd.X - hw), ax1 = SX(bd.X + hw);
        ctx.save(); ctx.strokeStyle = '#c8341f'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.globalAlpha = 0.6 + 0.4 * Math.sin(clock * 14); ctx.beginPath(); ctx.moveTo(ax0, gy); ctx.lineTo(ax1, gy); ctx.stroke(); ctx.setLineDash([]);
        ctx.globalAlpha = 1; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(bx, gy - 30, 10, -1.5708, -1.5708 + 6.2832 * (1 - k2)); ctx.stroke();
        txt(ctx, en ? 'it will eat the road!' : 'みちが たべられる！', bx, gy - 52, en ? 15 : 18, { col: '#c8341f', halo: 5 }); ctx.restore(); }
    });
    // 切れた瞬間の「きれた！」
    st.pops.forEach(function (p) {
      var x = SX(p.X); if (x < -80 || x > C.W + 80) return; var k = p.t < 0.14 ? K.smooth(p.t / 0.14) : 1, a = p.t > 0.9 ? 1 - (p.t - 0.9) / 0.35 : 1, sc = 1.6 - 0.6 * k;
      ctx.save(); ctx.translate(x, p.y - 14 * K.smooth(p.t / 1.2)); ctx.scale(sc, sc);
      txt(ctx, en ? 'SNAP!' : 'きれた！', 0, 0, en ? 24 : 28, { col: '#c8341f', halo: 6, rot: p.rot, alpha: Math.max(0, a) });
      ctx.restore();
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
