// 道中の点数の見えかた（終わりの赤ペンの点数と同じ式で「ここまで」を見積もる。合計の数は終わりの画面だけ）
//  - 名前の札の下に、五つの項目（せん・あかり・ぶじ・げいじゅつ・まきもどし）と小さなハート。ハート1つ＝4点、5つで20点
//  - ハートが増えた・減った時は、そのハートがはねて、札の横に ↑（金）↓（赤）
//  - その場の行動には、赤ペンで「＋あかり」「−ぶじ」（光を拾った・取りこぼした・ぶつかった・図鑑の線からはみ出た・なぞりきった・線がのびやか／平ら）
// scene.js が S.reset で L.reset、S.update で L.update、出来事を L.onEvent、名前の札で L.drawPanel、いちばん上で L.drawPops を呼ぶ
// まきもどしの回数は main.js が L.rw に入れる
(function (root) {
  'use strict';
  var K = root.K, C = K.C, L = K.live = {};
  var CATS = [['sen', 'せん', 'Line'], ['akari', 'あかり', 'Light'], ['buji', 'ぶじ', 'Safe'], ['art', 'げいじゅつ', 'Art'], ['maki', 'まきもどし', 'Rewind']];
  // 二章は「あかり」を「いき」と書く（灯ではなく、息）
  L.catName = function (k, sim) { var c = CATS.filter(function (q) { return q[0] === k; })[0]; if (!c) return k; if (k === 'akari' && sim && sim.stage && sim.stage.ch === 2) return K.T('いき', 'Breath'); return K.T(c[1], c[2]); };
  var REDP = '#c8341f', GOLDP = '#b07810', st;
  L.rw = 0;
  L.reset = function () { st = { h: {}, bump: {}, arrow: {}, pops: [], cd: {}, missed: {}, off: {}, artT: 0, est: null, t: 0, rw0: null }; };
  L.reset();
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  // ここまでの見積もり（値は 0〜1。まだ決められない項目は null）
  L.est = function (sim) {
    var stg = sim.stage, T = sim.T, o = {}, i, tr = sim.traces || [], n = 0, s = 0;
    for (i = 0; i < tr.length; i++) { var t = tr[i]; if (!t.st) continue; n++; if (t.st === 2) s += t.grade >= 2 ? 1 : 0.75; else { var r = t.st === 1 ? (t.n ? t.ok / t.n : 0) : (t.r || 0); s += t.st === 1 ? (r >= 0.84 ? 1 : r >= 0.55 ? 0.75 : 0.8 * Math.min(0.55, r)) : 0.8 * Math.min(0.55, r); } }
    o.sen = n ? s / n : (tr.length ? null : 1);
    var passed = 0; for (i = 0; i < sim.stars.length; i++) if (sim.stars[i].taken || (T.active && T.X > sim.stars[i].X + C.STAR_R)) passed++;
    o.akari = sim.stars.length ? (passed ? cl(sim.got / (0.85 * passed)) : null) : 1;
    o.buji = cl(1 - 0.34 * (sim.hits || 0));
    if (sim.stageT() > 5 && K.lineShape) { var sh = K.lineShape(sim), rf = (K.ARTREF && K.ARTREF[stg.id]) || [3.5, 100]; o.art = 0.5 * cl(sh.sd / (0.9 * rf[1])) + 0.5 * cl(sh.J / (0.75 * rf[0])); } else o.art = null;
    var rw = L.rw || 0; o.maki = rw <= 0 ? 1 : rw === 1 ? 0.7 : rw === 2 ? 0.45 : Math.max(0.15, 0.45 - 0.1 * (rw - 2));
    return o;
  };
  function hearts(v) { return v == null ? null : Math.round(cl(v) * 5); }
  function pop(key, up, X, y, txt) {
    if ((st.cd[key] || 0) > 0) return; st.cd[key] = 0.8; var sm = K.state && K.state.sim; if (sm && sm.stage && sm.stage.quiet) return;
    var c = CATS.filter(function (q) { return q[0] === key; })[0], en = K.lang === 'en';
    st.pops.push({ X: X, y: y, s: (up ? '＋' : '−') + (txt || L.catName(c[0], K.state && K.state.sim)), up: up, t: 0, rot: (Math.random() - 0.5) * 0.25 });
  }
  L.onEvent = function (e, sim) {
    if (!sim || !e) return;
    if (e.type === 'star') pop('akari', true, e.X, e.y - 26);
    else if (e.type === 'hit') pop('buji', false, sim.penX(), sim.dotY - 30);
    else if (e.type === 'trace') pop('sen', true, e.X, (e.y || sim.dotY) - 34);
    else if (e.type === 'traceMiss') pop('sen', false, e.X, (e.y || sim.dotY) - 34);
  };
  L.update = function (dt, sim) {
    st.pops = st.pops.filter(function (p) { p.t += dt; return p.t < 1.3; });
    Object.keys(st.cd).forEach(function (k) { st.cd[k] -= dt; }); Object.keys(st.bump).forEach(function (k) { st.bump[k] = Math.max(0, st.bump[k] - dt * 2.2); }); Object.keys(st.arrow).forEach(function (k) { if (st.arrow[k]) { st.arrow[k].t += dt; if (st.arrow[k].t > 1.4) st.arrow[k] = null; } });
    if (!sim || !sim.T) return; var T = sim.T, i;
    // 取りこぼした光（旅人が通り過ぎた、拾っていない光）
    for (i = 0; i < sim.stars.length; i++) { var s = sim.stars[i]; if (!s.taken && !st.missed[i] && T.active && T.X > s.X + C.STAR_R) { st.missed[i] = 1; pop('akari', false, s.X, s.y - 26); } }
    // 図鑑の線から、点がはみ出した（なぞっている間）
    (sim.traces || []).forEach(function (t, k) { if (t.st !== 1) { st.off[k] = 0; return; } if (t.on === false) { st.off[k] = (st.off[k] || 0) + dt; if (st.off[k] > 0.3 && st.off[k] - dt <= 0.3) pop('sen', false, sim.penX(), sim.dotY - 30, K.T('はみだし', 'off the line')); } else st.off[k] = 0; });
    // 見積もりは 0.2 秒ごと
    st.t += dt; if (st.t < 0.2 && st.est) return; st.t = 0;
    var e = L.est(sim); st.est = e;
    CATS.forEach(function (c) {
      var k = c[0], h = hearts(e[k]), h0 = st.h[k];
      if (h0 != null && h != null && h !== h0) { st.bump[k] = 1; st.arrow[k] = { up: h > h0, t: 0 }; if (k === 'art') pop('art', h > h0, sim.penX(), sim.dotY - 34, K.T(h > h0 ? 'のびのび' : 'たいら', h > h0 ? 'lively' : 'flat')); }
      st.h[k] = h;
    });
  };
  // 小さなクレヨンのハート
  function heart(ctx, x, y, r, on, bump, b) {
    ctx.save(); ctx.translate(x, y); var sc = 1 + 0.6 * bump; ctx.scale(sc, sc); ctx.rotate((K.hash(Math.round(x), 3, 9) - 0.5) * 0.3);
    K.heart(ctx, r, function (q) { return K.hash(q, b, Math.round(x)); }, 20);
    if (on) { ctx.fillStyle = '#d8402c'; ctx.fill(); ctx.strokeStyle = 'rgba(120,20,14,0.7)'; ctx.lineWidth = 0.9; ctx.stroke(); }
    else { ctx.strokeStyle = 'rgba(70,74,104,0.5)'; ctx.lineWidth = 1.1; ctx.stroke(); }
    ctx.restore();
  }
  // 名前の札の下の、五つの項目（x, y は左上。札の中に描く）
  L.drawPanel = function (ctx, x, y, w, alpha, clock) {
    if (!st.est) return; var en = K.lang === 'en', b = Math.floor((clock || 0) * 6), i, j, lw = en ? 52 : 78;
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.strokeStyle = 'rgba(70,74,104,0.28)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x + w - 10, y - 3); ctx.stroke();
    for (i = 0; i < CATS.length; i++) {
      var c = CATS[i], k = c[0], h = st.h[k], yy = y + 9 + i * 17, ar = st.arrow[k];
      K.sceneText(ctx, L.catName(k, st.sim || (K.state && K.state.sim)), x + lw, yy + 5, en ? 13 : 14, { align: 'right', col: h == null ? 'rgba(70,74,104,0.5)' : '#2f3a5e', alpha: alpha });
      for (j = 0; j < 5; j++) heart(ctx, x + lw + 13 + j * 13, yy, 4.6, h != null && j < h, h != null && j === (ar && ar.up ? h - 1 : h) ? (st.bump[k] || 0) : 0, b);
      if (ar) { var a = ar.t < 0.15 ? ar.t / 0.15 : ar.t > 1.0 ? 1 - (ar.t - 1.0) / 0.4 : 1, ax = x + lw + 13 + 5 * 13 + 4, dy = ar.up ? -3 * Math.sin(ar.t * 8) : 3 * Math.sin(ar.t * 8);
        ctx.save(); ctx.globalAlpha = alpha * Math.max(0, a); ctx.strokeStyle = ar.up ? GOLDP : REDP; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.beginPath();
        if (ar.up) { ctx.moveTo(ax, yy + 5 + dy); ctx.lineTo(ax, yy - 5 + dy); ctx.moveTo(ax - 4, yy - 1 + dy); ctx.lineTo(ax, yy - 6 + dy); ctx.lineTo(ax + 4, yy - 1 + dy); }
        else { ctx.moveTo(ax, yy - 5 + dy); ctx.lineTo(ax, yy + 5 + dy); ctx.moveTo(ax - 4, yy + 1 + dy); ctx.lineTo(ax, yy + 6 + dy); ctx.lineTo(ax + 4, yy + 1 + dy); }
        ctx.stroke(); ctx.restore(); }
    }
    ctx.restore();
  };
  L.panelH = 102;
  // その場の「＋あかり」「−ぶじ」
  L.drawPops = function (ctx, SX) {
    st.pops.forEach(function (p) {
      var x = SX(p.X); if (x < -60 || x > C.W + 60) return; var a = p.t < 0.1 ? p.t / 0.1 : p.t > 0.9 ? 1 - (p.t - 0.9) / 0.4 : 1, sc = p.t < 0.12 ? 1.4 - 0.4 * K.smooth(p.t / 0.12) : 1;
      ctx.save(); ctx.translate(x, p.y - 22 * K.smooth(p.t / 1.3)); ctx.scale(sc, sc);
      K.sceneText(ctx, p.s, 0, 0, K.lang === 'en' ? 15 : 17, { col: p.up ? GOLDP : REDP, halo: 5, rot: p.rot, alpha: Math.max(0, a) });
      ctx.restore();
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
