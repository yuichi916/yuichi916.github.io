// 二章「紙」の絵（scene.js から呼ぶ）。十二夜の絵には何もしない（ch: 2 の面だけ）
//  K.Ch2fx.pencil(ctx)   旅人を、鉛筆の落書きに見せる（色をぬいて、少し濃く）
//  K.Ch2fx.behind(...)   旅人のうしろ: 急な崖で押してくれる「下書きのミチ」たち（鉛筆のうすい線）
//  K.Ch2fx.line(...)     道の上: フラットランドの点線（点を動かした所は、鉛筆の点々。歩けない）・赤ペンの ×
(function (root) {
  'use strict';
  var K = root.K, C = K.C, A = K.actor, F = K.Ch2fx = {};
  var F_HAND = (K.FONT && K.FONT.hand) || 'sans-serif';
  function H(a, b, c) { return K.hash(a, b, c); }
  F.on = function (sim) { return !!(sim && sim.stage && sim.stage.ch === 2); };
  F.pencil = function (ctx) { ctx.filter = 'grayscale(1) contrast(1.25) brightness(1.04)'; };
  // 下書きのミチたち: 押している間は、旅人のすぐうしろに 3〜5 人。押し終わっても、少しの間うすく残る
  var pushVis = 0, pushX = 0;
  F.behind = function (ctx, sim, SX, clock, pose) {
    if (F.on(sim) && sim.ph && sim.ph.back) sim.ph.back(ctx, sim, SX, clock);
    if (!F.on(sim) || sim.drafts < 0 || !A || !A.michi) return; var T = sim.T; if (!T.active) return;
    if (T.pushT > 0) { pushVis = Math.min(1, pushVis + 0.12); pushX = T.X; } else pushVis = Math.max(0, pushVis - 0.02);
    if (pushVis <= 0.01) return;
    var n = Math.max(3, Math.min(5, 2 + Math.round(Math.log(1 + Math.max(1, sim.drafts)) * 1.2))), i, x0 = SX(T.X), y0 = T.y;
    for (i = 0; i < n; i++) {
      var dx = -24 - i * 19, gy = sim.g(T.X + dx); if (gy == null || gy === Infinity) gy = y0 + 4 + i * 6;
      var o = Object.assign({}, pose || {}, { still: false, effort: true, lean: 0.55, climb: 0.6, rot: (pose && pose.rot) || 0, wow: false, smile: false, scarf: false, hold: false, hand: null, boil: Math.floor(clock * 8) + i * 3 });
      ctx.save(); ctx.globalAlpha = pushVis * (0.42 - i * 0.05); ctx.filter = 'grayscale(1) contrast(0.8) brightness(1.18)';
      A.michi(ctx, x0 + dx + (H(i, 1, 7) - 0.5) * 4, gy + 0.5, o); ctx.restore();
    }
    // 押す手の線（鉛筆で、ささっと）
    ctx.save(); ctx.strokeStyle = 'rgba(70,72,90,' + (0.5 * pushVis) + ')'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
    for (i = 0; i < 3; i++) { var py = y0 - 24 - i * 7; ctx.beginPath(); ctx.moveTo(x0 - 22, py + 2); ctx.lineTo(x0 - 9, py); ctx.stroke(); }
    ctx.restore();
  };
  // 道の上の、二章だけの印
  F.line = function (ctx, sim, SX, clock) {
    if (!F.on(sim)) return; if (sim.ph && sim.ph.line) sim.ph.line(ctx, sim, SX, clock); var i, k, cam = sim.penX();
    if (sim.spikes && sim.spikes.length) F.spikes(ctx, sim, SX, clock);
    // フラットランド: 点を動かした所（穴）に、鉛筆の点々
    if (sim.fholes && sim.fholes.length) {
      ctx.save(); ctx.fillStyle = 'rgba(70,72,92,0.72)';
      for (i = 0; i < sim.fholes.length; i++) { var fh = sim.fholes[i], x0 = SX(fh[0]), x1 = SX(fh[1]); if (x1 < -20 || x0 > C.W + 20) continue;
        for (var X = fh[0] + 3; X < fh[1]; X += 7) { var y = sim.trailAt(X); if (y == null) continue; var r = 1.5 + H(Math.round(X), 3, 11) * 0.8; ctx.beginPath(); ctx.arc(SX(X), y + (H(Math.round(X), 5, 11) - 0.5) * 1.6, r, 0, 7); ctx.fill(); } }
      ctx.restore();
    }
    if (sim.stage.id === '16') drawStaff(ctx, sim);
    if (sim.stage.draftsShow) drawDrafts(ctx, sim, clock);
    if (sim.obs && (sim.obs.length || sim.bounce.length)) drawObs(ctx, sim, SX, clock);
    drawBeats(ctx, sim, SX);
    // 赤ペンの ×（テスト返し）: 危ないものの上に、大きな ×
    if (sim.stage.hazArt === 'batsu') {
      ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#d8402c';
      for (i = 0; i < sim.haz.length; i++) { var h = sim.haz[i]; if (h.arrow) continue; var xa = SX(h.X0), xb = SX(h.X1); if (xb < -40 || xa > C.W + 40) continue; var cx = (xa + xb) / 2, cy = (h.y0 + h.y1) / 2, w = Math.max(h.hw, (xb - xa) / 2) * 1.05, j = function (q) { return (H(i, q, 23) - 0.5) * 5; };
        for (k = 0; k < 2; k++) { ctx.globalAlpha = k ? 0.45 : 0.92; ctx.lineWidth = k ? 2 : 5; ctx.beginPath(); ctx.moveTo(cx - w + j(1), cy - w + j(2)); ctx.quadraticCurveTo(cx + j(3), cy + j(4), cx + w + j(5), cy + w + j(6)); ctx.moveTo(cx + w + j(7), cy - w + j(8)); ctx.quadraticCurveTo(cx + j(9), cy + j(10), cx - w + j(11), cy + w + j(12)); ctx.stroke(); } }
      ctx.restore();
    }
  };
  // ==== 道の上の物（旅人がぶつかる。跳べばこえられる） ====
  function scribble(x, cx, cy, r, seed, col) { var k, i; x.save(); x.strokeStyle = col; x.lineCap = 'round'; for (k = 0; k < 2; k++) { x.globalAlpha = k ? 0.5 : 0.95; x.lineWidth = k ? 1 : 1.8; x.beginPath(); for (i = 0; i <= 26; i++) { var a = i * 1.9 + H(i, 1, seed) * 1.2, rr = r * (0.35 + 0.65 * H(i, 2 + k, seed)); var px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr * 0.9; if (i) x.quadraticCurveTo(cx + Math.cos(a - 0.9) * rr * 1.2, cy + Math.sin(a - 0.9) * rr, px, py); else x.moveTo(px, py); } x.stroke(); } x.restore(); }
  function drawObs(ctx, sim, SX, clock) {
    var t = sim.stageT(), i, k;
    for (i = 0; i < sim.obs.length; i++) {
      var o = sim.obs[i], X = sim.obsX(o), x = SX(X); if (x < -80 || x > C.W + 80) continue; var gy = sim.g(X); if (gy == null || gy === Infinity) gy = sim.trailAt(X); if (gy == null) continue;
      var h = o.h, w = o.w, on = sim.obsOn(o), knock = o.hit ? Math.min(1, (t - (o.hitT || (o.hitT = t))) / 0.3) : 0;
      ctx.save(); ctx.translate(x, gy);
      if (o.hit) { ctx.globalAlpha = 1 - 0.55 * knock; ctx.rotate(-0.9 * knock); }
      if (o.kind === 'x') {
        // 空からささる: ささる 0.9 秒前から、道に影。0.35 秒前から落ちてくる
        if (!on) { var lead = o.fall - t; if (lead > 0.9) { ctx.restore(); continue; } var sh = 1 - lead / 0.9; ctx.globalAlpha = 0.25 * sh; ctx.fillStyle = '#3a2a30'; ctx.beginPath(); ctx.ellipse(0, 0, w * 0.6 * sh, 5 * sh, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; if (lead < 0.35) { var fy = -h / 2 - 520 * (lead / 0.35) * (lead / 0.35); ctx.translate(0, fy + h / 2); } else { ctx.restore(); continue; } }
        var s9 = w * 0.62; ctx.strokeStyle = '#d8402c'; ctx.lineCap = 'round'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-s9, -h); ctx.quadraticCurveTo(2, -h / 2, s9, 0); ctx.moveTo(s9, -h); ctx.quadraticCurveTo(-2, -h / 2, -s9, 0); ctx.stroke(); ctx.globalAlpha *= 0.45; ctx.lineWidth = 2.6; ctx.stroke();
        if (on && t - o.fall < 0.3) { ctx.globalAlpha = 1 - (t - o.fall) / 0.3; ctx.strokeStyle = '#7a3a30'; ctx.lineWidth = 1.4; for (k = 0; k < 5; k++) { var an = -Math.PI + k * 0.78; ctx.beginPath(); ctx.moveTo(Math.cos(an) * 8, Math.sin(an) * 4); ctx.lineTo(Math.cos(an) * 22, Math.sin(an) * 10 - 4); ctx.stroke(); } }
      } else if (o.kind === 'pile') {
        var cols = ['#e7d3a8', '#b9cfe0', '#e6b9b0'], bh = h / 3; for (k = 0; k < 3; k++) { var bw = w * (1.15 - k * 0.12), ox = (H(i, k, 51) - 0.5) * 6; ctx.fillStyle = cols[k]; ctx.fillRect(ox - bw / 2, -bh * (k + 1), bw, bh - 1); pen(ctx, [[ox - bw / 2, -bh * (k + 1)], [ox + bw / 2, -bh * (k + 1)], [ox + bw / 2, -bh * k - 1], [ox - bw / 2, -bh * k - 1]], '#3a3448', 1.4, 300 + i * 3 + k, true); pen(ctx, [[ox - bw / 2 + 4, -bh * k - bh / 2], [ox + bw / 2 - 4, -bh * k - bh / 2]], 'rgba(58,52,72,0.4)', 1, 310 + i * 3 + k); }
      } else if (o.kind === 'tako') {
        // タコさんウインナー: 上は丸い頭、下半分は切れ目が外へくるんと反った足（横から 4 本見える）
        var hop = o.v && t > o.go ? Math.abs(Math.sin(t * 9 + i)) * 7 : 0, wig = Math.sin(t * 12 + i) * 0.12; ctx.translate(0, -hop); ctx.fillStyle = '#e0573c'; ctx.strokeStyle = '#9a2a18'; ctx.lineWidth = 1.2;
        for (k = 0; k < 4; k++) { var lx = -w * 0.36 + k * w * 0.24, sd = k < 2 ? -1 : 1; ctx.beginPath(); ctx.moveTo(lx - 3, -h * 0.42); ctx.quadraticCurveTo(lx + sd * 2, -h * 0.12, lx + sd * (7 + 3 * wig * 10), -1); ctx.quadraticCurveTo(lx + sd * (11 + wig * 10), -6, lx + sd * 7, -9); ctx.quadraticCurveTo(lx + sd * 3, -h * 0.2, lx + 3, -h * 0.42); ctx.closePath(); ctx.fill(); ctx.stroke(); }
        ctx.beginPath(); ctx.ellipse(0, -h * 0.62, w * 0.5, h * 0.4, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,200,170,0.55)'; ctx.beginPath(); ctx.ellipse(-w * 0.16, -h * 0.82, w * 0.16, h * 0.09, -0.3, 0, 7); ctx.fill();
        pen(ctx, [[-w * 0.46, -h * 0.4], [0, -h * 0.36], [w * 0.46, -h * 0.4]], '#9a2a18', 1.1, 321 + i);
        ctx.fillStyle = '#2a1c18'; ctx.beginPath(); ctx.arc(-w * 0.16, -h * 0.62, 2.1, 0, 7); ctx.arc(w * 0.16, -h * 0.62, 2.1, 0, 7); ctx.fill(); pen(ctx, [[-w * 0.08, -h * 0.5], [0, -h * 0.47], [w * 0.08, -h * 0.5]], '#5a1a10', 1.2, 320 + i);
      } else if (o.kind === 'circle') {
        // フラットランドの丸い住人: 球が紙を通りぬける形。ふくらんだり、しぼんだり
        var rr = Math.max(4, h / 2); ctx.fillStyle = '#f6d8a8'; ctx.beginPath(); ctx.arc(0, -rr, rr, 0, 7); ctx.fill(); var cp2 = []; for (k = 0; k <= 22; k++) { var a4 = k / 22 * 6.2832; cp2.push([Math.cos(a4) * rr, -rr + Math.sin(a4) * rr]); } pen(ctx, cp2, '#3a3d5a', 1.8, 390 + i);
        if (rr > 10) { ctx.fillStyle = '#2a2031'; ctx.beginPath(); ctx.arc(-rr * 0.3, -rr * 1.1, 1.8, 0, 7); ctx.arc(rr * 0.3, -rr * 1.1, 1.8, 0, 7); ctx.fill(); pen(ctx, [[-rr * 0.25, -rr * 0.75], [0, -rr * 0.65], [rr * 0.25, -rr * 0.75]], '#3a3d5a', 1.2, 395 + i); }
      } else if (o.kind === 'square' || o.kind === 'triangle') {
        // 紙の国の家（四角）と、とがった三角の兵隊
        ctx.fillStyle = o.kind === 'square' ? '#cfe0f0' : '#f0c8c8'; ctx.beginPath(); if (o.kind === 'square') ctx.rect(-w / 2, -h, w, h); else { ctx.moveTo(-w / 2, 0); ctx.lineTo(0, -h); ctx.lineTo(w / 2, 0); ctx.closePath(); } ctx.fill();
        pen(ctx, o.kind === 'square' ? [[-w / 2, 0], [-w / 2, -h], [w / 2, -h], [w / 2, 0]] : [[-w / 2, 0], [0, -h], [w / 2, 0]], '#2f3a5e', 2, 396 + i, true);
        ctx.fillStyle = '#2a2031'; ctx.beginPath(); ctx.arc(-5, -h * 0.55, 2, 0, 7); ctx.arc(5, -h * 0.55, 2, 0, 7); ctx.fill();
      } else if (o.kind === 'quarter') {
        // 大きな四分音符（壁）
        ctx.fillStyle = '#1f2340'; ctx.beginPath(); ctx.ellipse(-4, -10, 14, 10, -0.4, 0, 7); ctx.fill(); ctx.fillRect(7, -h, 4, h - 10); pen(ctx, [[11, -h], [22, -h + 14], [16, -h + 30]], '#1f2340', 3, 397 + i);
      } else if (o.kind === 'hashi') {
        // 空からおりてくる巨大な箸（影が先に出る）。はさんだら、上へ帰る
        var down = sim.obsOn(o), lead2 = o.fall - t, up = o.until != null ? t - o.until : -1, yo;
        if (!down && lead2 > 1.0 && up < 0) { ctx.restore(); continue; }
        if (!down && up < 0) { var sh2 = 1 - lead2 / 1.0; ctx.globalAlpha = 0.28 * sh2; ctx.fillStyle = '#3a2a20'; ctx.beginPath(); ctx.ellipse(0, 0, 26 * sh2 + 6, 6, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; yo = -h - 560 * Math.pow(Math.max(0, lead2) / 1.0, 2); }
        else if (up >= 0) { yo = -h - 600 * Math.min(1, up / 0.6); if (up > 0.6) { ctx.restore(); continue; } } else yo = -h;
        ctx.fillStyle = '#b98a52'; ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 1.4; for (k = 0; k < 2; k++) { var hx2 = -7 + k * 12; ctx.beginPath(); ctx.moveTo(hx2 - 4, yo - 420); ctx.lineTo(hx2 + 4, yo - 420); ctx.lineTo(hx2 + 2, yo + h); ctx.lineTo(hx2 - 2, yo + h); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      } else if (sim.ph && sim.ph.kinds && sim.ph.kinds[o.kind]) { sim.ph.kinds[o.kind](ctx, o, sim, t, i);
      } else if (o.kind === 'rest') {
        // 四分休符（太いボールペンで、ぎざぎざ）
        pen(ctx, [[-4, -h], [6, -h * 0.72], [-5, -h * 0.5], [6, -h * 0.28], [-2, -h * 0.12], [3, 0]], '#1f2340', 4.2, 330 + i);
      } else if (o.kind === 'hurdle') {
        ctx.fillStyle = '#fbf8ee'; ctx.fillRect(-16, -h, 32, 8); ctx.fillStyle = '#d8402c'; ctx.fillRect(-16, -h, 8, 8); ctx.fillRect(0, -h, 8, 8);
        pen(ctx, [[-16, -h], [16, -h], [16, -h + 8], [-16, -h + 8]], '#2a2a36', 1.4, 340 + i, true); pen(ctx, [[-13, -h + 8], [-13, 0], [-22, 0]], '#2a2a36', 2, 341 + i); pen(ctx, [[13, -h + 8], [13, 0], [4, 0]], '#2a2a36', 2, 342 + i);
      } else {
        scribble(ctx, 0, -h / 2, Math.max(h, w) / 2, 360 + i, '#2f4f9a'); pen(ctx, [[-6, -h - 6], [-2, -h - 14]], '#d8402c', 1.4, 370 + i); pen(ctx, [[4, -h - 4], [9, -h - 11]], '#d8402c', 1.4, 371 + i);
      }
      ctx.restore();
    }
    // はずむ ○（赤ペンで描いた丸。上に降りると、ぽよん）
    for (i = 0; i < sim.bounce.length; i++) { var bo = sim.bounce[i], bx = SX(bo.X); if (bx < -60 || bx > C.W + 60) continue; var by = sim.trailAt(bo.X); if (by == null) continue; var sq = t - bo.used < 0.3 ? 1 - (t - bo.used) / 0.3 : 0;
      ctx.save(); ctx.translate(bx, by - 2); ctx.scale(1 + 0.25 * sq, 1 - 0.4 * sq); var cp = []; for (k = 0; k <= 24; k++) { var a3 = k / 24 * 6.2832; cp.push([Math.cos(a3) * bo.w / 2, Math.sin(a3) * 9]); } pen(ctx, cp, '#d8402c', 3, 380 + i); ctx.restore();
      if (sq > 0) txt(ctx, K.T('ぽよん', 'BOING'), bx, by - 40 - 20 * (1 - sq), 18, { col: '#d8402c', halo: 5 }); }
  }
  // ==== ドクン: 打った瞬間、点が大きく脈打ち、旅人の足もとに波 ====
  var beats = [];
  function drawBeats(ctx, sim, SX) {
    var now = sim.tReal, i; for (i = beats.length - 1; i >= 0; i--) { var b = beats[i], u = now - b.t; if (u > 0.6 || u < 0) { beats.splice(i, 1); continue; }
      var x = SX(b.X), y = b.y, a = 1 - u / 0.6; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#d8402c'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      for (var k = 0; k < (b.n === 2 ? 3 : 2); k++) { ctx.beginPath(); ctx.ellipse(x, y + 2, 10 + u * 90 + k * 12, 3 + u * 10, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); }
      txt(ctx, b.n === 2 ? K.T('ドクン！', 'THUMP!') : K.T('ドクン', 'thump'), x + 26, y - 70 - u * 30, b.n === 2 ? 20 : 16, { col: '#c8341f', halo: 5, alpha: a });
      ctx.restore(); }
    // 点の脈（打った瞬間だけ大きく）
    if (beats.length) { var lb = beats[beats.length - 1], uu = now - lb.t; if (uu >= 0 && uu < 0.25) { var px = SX(sim.penX()), py = sim.dotY; ctx.save(); ctx.globalAlpha = 0.6 * (1 - uu / 0.25); ctx.strokeStyle = '#ff5a3c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px, py, 12 + uu * 120, 0, 7); ctx.stroke(); ctx.restore(); } }
  }
  // ==== 音楽室: ドレミの高さの線（光の高さ）。左に音の名前 ====
  function drawStaff(ctx, sim) {
    var names = [[0, 'ド', 'C'], [2, 'レ', 'D'], [4, 'ミ', 'E'], [5, 'ファ', 'F'], [7, 'ソ', 'G'], [9, 'ラ', 'A']], i; ctx.save();
    for (i = 0; i < names.length; i++) { var y = 446 - names[i][0] * 27 + 20; ctx.strokeStyle = 'rgba(47,79,154,0.22)'; ctx.lineWidth = 1.2; ctx.setLineDash([2, 6]); ctx.beginPath(); ctx.moveTo(40, y); ctx.lineTo(C.W, y); ctx.stroke(); ctx.setLineDash([]); txt(ctx, K.T(names[i][1], names[i][2]), 22, y, 13, { col: 'rgba(47,79,154,0.75)', halo: 4 }); }
    ctx.restore();
  }
  // ==== 下書きの種明かし: ページの下が透けて、鉛筆のミチたちが見える。数は正の字で ====
  function fallList() { var fp = (K.save && K.save.fp) || {}, out = []; (K.STAGES || []).slice(0, K.CH1N || 12).forEach(function (st, si) { (fp[st.id] || []).forEach(function (q) { out.push({ si: si, x: q[0], why: q[1] }); }); }); return out; }
  function drawDrafts(ctx, sim, clock) {
    var st = sim.stage, sh = st.draftsShow; if (!sh) return; var t = sim.stageT(); if (t < sh[0] || t > sh[1] + 1.2) return;
    var a = K.clamp((t - sh[0]) / 1.2, 0, 1) * (1 - K.clamp((t - sh[1]) / 1.2, 0, 1)), n = Math.max(0, sim.drafts), fl = fallList(), m = Math.min(14, Math.max(n, 0)), i;
    ctx.save(); ctx.globalAlpha = 0.5 * a; ctx.fillStyle = '#f4efe2'; ctx.fillRect(0, 70, C.W, 230); ctx.restore();
    ctx.save(); ctx.globalAlpha = 0.6 * a; pen(ctx, [[0, 70], [C.W, 66]], 'rgba(90,90,110,0.6)', 1.2, 400); pen(ctx, [[0, 300], [C.W, 304]], 'rgba(90,90,110,0.6)', 1.2, 401); ctx.restore();
    // 鉛筆のミチたち（ころんだ形）。下に、どの夜で落ちたか
    var shown = n > 0 ? m : 5;
    for (i = 0; i < shown; i++) { var appear = sh[0] + 0.8 + i * 0.18; if (t < appear) break; var k2 = K.clamp((t - appear) / 0.4, 0, 1), gx = 90 + (i % 7) * 120 + (H(i, 1, 61) - 0.5) * 30, gy = 170 + Math.floor(i / 7) * 92 + (H(i, 2, 61) - 0.5) * 16, rot = (H(i, 3, 61) < 0.5 ? -1 : 1) * (1.15 + H(i, 4, 61) * 0.45);
      ctx.save(); ctx.globalAlpha = a * k2 * (n > 0 ? 0.3 : 0.22); ctx.filter = 'grayscale(1) contrast(0.6) brightness(1.35)'; ctx.translate(gx, gy); ctx.rotate(rot); if (A && A.michi) A.michi(ctx, 0, 0, { still: true, sad: n > 0, fear: false, boil: Math.floor(clock * 6) + i, hold: false }); ctx.restore();
      var lab = n > 0 && fl[i] ? K.T(KAN1[fl[i].si] + '夜', 'Night ' + (fl[i].si + 1)) : (n > 0 ? '' : K.T('けした らくがき', 'erased doodle'));
      if (lab) txt(ctx, lab, gx, gy + 22, 12, { col: 'rgba(70,72,92,' + (0.8 * a * k2) + ')', halo: 0 }); }
    // 正の字
    if (t > sh[0] + 2.2) { var tk = Math.floor((t - sh[0] - 2.2) * 9), tx = 700, ty = 100, ns = Math.min(n, tk), j;
      ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#3a3448'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      for (j = 0; j < Math.min(ns, 40); j++) { var g = Math.floor(j / 5), sI = j % 5, gx2 = tx + (g % 4) * 44, gy2 = ty + Math.floor(g / 4) * 44, S = [[[-14, -14], [14, -14]], [[0, -14], [0, 16]], [[0, 0], [12, 0]], [[-10, 2], [-10, 16]], [[-16, 16], [16, 16]]][sI]; ctx.beginPath(); ctx.moveTo(gx2 + S[0][0], gy2 + S[0][1]); ctx.lineTo(gx2 + S[1][0], gy2 + S[1][1]); ctx.stroke(); }
      ctx.restore();
      txt(ctx, n > 0 ? K.T('まきもどした かず　' + n, 'times you rewound: ' + n) : K.T('まきもどした かず　0', 'times you rewound: 0'), tx + 80, ty + 40 + Math.floor(Math.max(0, Math.min(ns, 40) - 1) / 20) * 44 + 34, 15, { col: '#3a3448', halo: 6, alpha: a }); }
  }
  var KAN1 = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
  // ==== 見せ場（stage.fx の時刻から。音と「予告 → 登場」の型は showtime.js） ====
  function fxT(st, name) { var f = (st && st.fx) || [], i; for (i = 0; i < f.length; i++) if (f[i][1] === name) return f[i][0]; return null; }
  // 鉛筆・ボールペンの線（二度がきで、少しぶれる）
  function pen(x, pts, col, w, seed, close) { var k, i; x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = col; for (k = 0; k < 2; k++) { x.globalAlpha *= k ? 0.55 : 1; x.lineWidth = w * (k ? 0.6 : 1); x.beginPath(); for (i = 0; i < pts.length; i++) { var px = pts[i][0] + (H(i, k + 2, seed) - 0.5) * w * 1.2, py = pts[i][1] + (H(i, k + 5, seed) - 0.5) * w * 1.2; if (i) x.lineTo(px, py); else x.moveTo(px, py); } if (close) x.closePath(); x.stroke(); } x.restore(); }
  function txt(x, s, px, py, size, o) { if (K.sceneText) K.sceneText(x, s, px, py, size, o); }
  // 心電図の波: 小さく下がって、するどく上がり、下へ抜けて、もどる。高い波（二回）は背が高い。旅人がふむと光る
  F.spikes = function (ctx, sim, SX, clock) {
    var i, tS = sim.stageT();
    for (i = 0; i < sim.spikes.length; i++) { var sp = sim.spikes[i], x = SX(sp.X); if (x < -30 || x > C.W + 30) continue; var gy = sim.trailAt(sp.X); if (gy == null || gy === Infinity) gy = sp.y;
      var H = sp.lv === 2 ? 46 : 30, age = sim.tReal - sp.tr, grow = Math.min(1, age / 0.12), hot = sp.used ? Math.max(0, 1 - (tS - sp.used) / 0.5) : 0, hh = H * grow * (1 + 0.25 * hot);
      var P = [[x - 14, gy], [x - 7, gy + 3], [x - 3, gy - 2], [x, gy - hh], [x + 4, gy + 10], [x + 8, gy - 1], [x + 14, gy]];
      if (hot > 0) { ctx.save(); ctx.globalAlpha = hot * 0.6; ctx.fillStyle = '#ffb0a0'; ctx.beginPath(); ctx.arc(x, gy - hh * 0.5, 18 + 10 * hot, 0, 7); ctx.fill(); ctx.restore(); }
      ctx.save(); ctx.strokeStyle = 'rgba(255,250,240,0.9)'; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath(); P.forEach(function (q, k) { if (k) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.stroke(); ctx.restore();
      pen(ctx, P, '#d8402c', sp.lv === 2 ? 3.4 : 2.8, 700 + i);
      if (sp.lv === 2) { ctx.save(); ctx.fillStyle = '#d8402c'; ctx.beginPath(); ctx.arc(x, gy - hh - 5, 3, 0, 7); ctx.fill(); ctx.restore(); }
      // 押す所に合わせて置いた波: 上に赤いハート（ここで旅人が跳ぶ）。旅人が跳んだら消える
      if (sp.z && !sp.used) { var hb = Math.sin(sim.tReal * 6 + i) * 2; ctx.save(); ctx.fillStyle = '#e0503c'; ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 3; var hxh = x, hyh = gy - hh - 16 + hb, r9 = 8; ctx.beginPath(); ctx.moveTo(hxh, hyh + r9 * 0.9); ctx.bezierCurveTo(hxh - r9 * 1.5, hyh - r9 * 0.1, hxh - r9 * 0.75, hyh - r9 * 1.25, hxh, hyh - r9 * 0.45); ctx.bezierCurveTo(hxh + r9 * 0.75, hyh - r9 * 1.25, hxh + r9 * 1.5, hyh - r9 * 0.1, hxh, hyh + r9 * 0.9); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore(); }
    }
  };
  // 心拍の数（右下）: 打つと上がり、休むと下がる。170 をこえると赤く「はあはあ」
  F.bpm = function (ctx, sim) {
    if (!sim.wave) return; var en = K.lang === 'en';
    if (false) { var mk = ''; for (var q = 0; q < sim.missMax; q++) mk += q < sim.missRun ? '●' : '○'; txt(ctx, (en ? 'misses ' : 'しくじり ') + mk, 870, 470, 17, { col: '#c8341f', halo: 6, alpha: 0.75 + 0.25 * Math.sin(sim.tReal * 6) }); }
    if (sim.stage.id === '19') return; var b = Math.round(sim.bpm), hi = b > 170;
    txt(ctx, (en ? 'Heart ' : '心拍 ') + b, 884, 516, 18, { col: hi ? '#c8341f' : '#3a3448', halo: 6 });
    if (hi) txt(ctx, en ? 'huff huff' : 'はあ はあ', 884, 494, 14, { col: '#c8341f', halo: 5, alpha: 0.6 + 0.3 * Math.sin(sim.tReal * 9) });
  };
  F.front = function (ctx, sim, SX, clock) {
    if (!F.on(sim)) return; if (sim.ph && sim.ph.front) sim.ph.front(ctx, sim, SX, clock);
    if (K.Ch2hint) K.Ch2hint.draw(ctx, sim, SX, clock); if (F.bpm) F.bpm(ctx, sim);
    if (sim.teachHold) {
      var x9 = SX(sim.penX()), y9 = sim.dotY, pul = 1 + 0.08 * Math.sin(clock * 9), en = K.lang === 'en', ty = y9 > 300 ? 96 : 360;
      ctx.save(); ctx.globalAlpha = 0.18; ctx.fillStyle = '#f6efdd'; ctx.fillRect(0, 0, C.W, C.H); ctx.restore();
      ctx.save(); ctx.translate(96, ty + 46); ctx.scale(pul, pul);
      // マウス・指・キーの絵（手描き）
      pen(ctx, [[-22, -30], [22, -30], [24, 20], [0, 34], [-24, 20]], '#2f3a5e', 2.4, 501, true); pen(ctx, [[0, -30], [0, -6]], '#2f3a5e', 2, 502); ctx.fillStyle = 'rgba(216,64,44,' + (0.5 + 0.4 * Math.sin(clock * 9)) + ')'; ctx.fillRect(-21, -29, 20, 22);
      txt(ctx, en ? 'CLICK' : 'クリック', 0, 56, en ? 16 : 17, { col: '#2f3a5e', halo: 5 });
      ctx.restore();
      txt(ctx, en ? 'Click, tap or Space: THUMP!' : 'クリック・タップ・スペースで ドクン！', 420, ty, en ? 24 : 27, { col: '#c8341f', halo: 9, rot: -0.03 });
      txt(ctx, en ? 'Your heartbeat carves a wave into the line.' : 'あなたの 鼓動が、線に 心電図の 波を きざむ。', 420, ty + 36, en ? 17 : 19, { col: '#2f3a5e', halo: 7 });
      txt(ctx, en ? 'She walks on her own. Step on the wave: she jumps.' : '旅人は ひとりで 歩く。波を ふむと 跳ぶ。', 420, ty + 66, en ? 16 : 18, { col: '#2f3a5e', halo: 7 });
      txt(ctx, en ? 'When a gold heart comes: thump. A little early is fine.' : '金色の ハートが 来たら ドクン。少し 早くても だいじょうぶ。', 420, ty + 96, en ? 16 : 18, { col: '#b8800c', halo: 7 });
      // 点が、ドクンと 脈打つ
      var px9 = SX(sim.penX()), ph9 = (clock * 1.6) % 1; ctx.save(); ctx.strokeStyle = 'rgba(216,64,44,' + (1 - ph9) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px9, sim.dotY, 10 + ph9 * 40, 0, 7); ctx.stroke(); ctx.restore();
    } var st = sim.stage, tS = sim.stageT(), t0, u, i, k;
    // 持久走: となりを走るナギ（鉛筆の線、少しうしろ）・周回の札・上がっていく心拍
    if (st.id === '19' && A && A.michi && sim.T.active) {
      var T8 = sim.T, nx = T8.X - 46 - 10 * Math.sin(tS * 0.7), ny = sim.g(nx); if (ny != null && ny !== Infinity) { ctx.save(); ctx.globalAlpha = 0.55; ctx.filter = 'grayscale(1) contrast(0.9) brightness(1.1)'; A.michi(ctx, SX(nx), ny + 0.5, { still: false, u: 160, phase: tS * 9, run: true, boil: Math.floor(clock * 8) + 5, hold: false }); ctx.restore(); var nxs = SX(nx); ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#2e2a3c'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(nxs + 1, ny - 47); ctx.lineTo(nxs + 10, ny - 44); ctx.stroke(); ctx.strokeStyle = '#f2c443'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); txt(ctx, K.T('ナギ', 'Nagi'), nxs, ny - 66, 15, { col: '#2f4f9a', halo: 5, rot: -0.04 }); if (tS > 19 && tS < 23) txt(ctx, K.T('ミチ、だいじょうぶ？', 'Michi, are you okay?'), SX(nx) - 10, ny - 74, 15, { col: '#3a3448', halo: 6 }); }
      var lap = tS < 14 ? 1 : tS < 27 ? 2 : 3, lt = tS - [0, 0, 14, 27][lap]; if (lt < 2.4) { var la = Math.min(1, lt / 0.3) * Math.min(1, (2.4 - lt) / 0.5); txt(ctx, lap < 3 ? K.T(lap + 'しゅうめ', 'Lap ' + lap) : K.T('3しゅうめ　さいご', 'Lap 3: last'), 560, 150, 34, { col: '#c8341f', halo: 9, alpha: la, rot: -0.04 }); }
      var bpm = Math.round(118 + 70 * K.clamp(tS / 36, 0, 1) + Math.max(0, (sim.bpm || 92) - (sim.bpmRest || 92)) + (sim.trembleK || 0) * 60 + 4 * Math.sin(tS * 3)); txt(ctx, K.T('心拍 ' + bpm, 'Heart ' + bpm), 880, 516, 18, { col: bpm > 180 ? '#c8341f' : '#3a3448', halo: 6 });
    }
    // 一時間目: 回ってきた手紙の紙飛行機（巨大）。右上から左へ、ゆっくり大きな弧で
    if ((t0 = fxT(st, 'plane')) != null && (u = tS - t0) > -0.2 && u < 2.6) {
      var f = K.clamp((u + 0.2) / 2.8, 0, 1), px = 1180 - 1560 * f, py = 150 + 70 * Math.sin(f * Math.PI) - 30 * f, rot = -0.12 + 0.18 * f;
      ctx.save(); ctx.translate(px, py); ctx.rotate(rot); ctx.scale(1.6, 1.6);
      ctx.globalAlpha = 0.16; ctx.fillStyle = '#3a3f58'; ctx.beginPath(); ctx.moveTo(-120, 70); ctx.lineTo(120, 52); ctx.lineTo(-60, 92); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#fbf8ee'; ctx.beginPath(); ctx.moveTo(-130, 0); ctx.lineTo(130, -18); ctx.lineTo(-40, 34); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#eceadf'; ctx.beginPath(); ctx.moveTo(-130, 0); ctx.lineTo(130, -18); ctx.lineTo(-70, -30); ctx.closePath(); ctx.fill();
      for (k = 0; k < 6; k++) { ctx.strokeStyle = 'rgba(120,150,210,0.45)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-110 + k * 34, 6 - k * 2.6); ctx.lineTo(-60 + k * 30, 22 - k * 3); ctx.stroke(); }
      pen(ctx, [[-130, 0], [130, -18], [-40, 34], [-130, 0], [-70, -30], [130, -18]], '#4a4c66', 2.2, 81);
      pen(ctx, [[-130, 0], [40, -9]], '#4a4c66', 1.4, 82);
      txt(ctx, K.T('ミチへ', 'to Michi'), -50, 8, 13, { col: '#2f4f9a', rot: -0.07, halo: 0 });
      ctx.restore();
      for (k = 0; k < 5; k++) pen(ctx, [[px + 150 + k * 18, py - 20 + k * 9], [px + 210 + k * 26, py - 16 + k * 10]], 'rgba(80,84,110,0.5)', 1.4, 90 + k);
    }
    // 一時間目の終わり: チャイムの音の波（紙の上を、波が走る）
    if ((t0 = fxT(st, 'chime')) != null && (u = tS - t0) > 0 && u < 2.4) {
      var al = u < 0.3 ? u / 0.3 : 1 - K.clamp((u - 1.6) / 0.8, 0, 1), pts = []; for (i = 0; i <= 80; i++) { var xx = i * 12, ph = xx * 0.035 - u * 9; pts.push([xx, 96 + Math.sin(ph) * 18 * Math.exp(-((xx - 480) * (xx - 480)) / 90000) * (1 + Math.sin(ph * 0.5))]); }
      ctx.save(); ctx.globalAlpha = al; pen(ctx, pts, '#2f4f9a', 2.6, 101); ctx.restore();
    }
    // 二時間目: テストの ×（赤ペン）が、空から ざくざく ふってきて、紙にささる
    if ((t0 = fxT(st, 'batsuRain')) != null && (u = tS - t0) > -0.4 && u < 3.2) {
      for (i = 0; i < 6; i++) { var d = i * 0.16 - 0.3, uu = u - d; if (uu < 0) continue; var land = Math.min(1, uu / 0.45), bx = 180 + i * 128 + (H(i, 1, 33) - 0.5) * 50, by = -80 + (150 + H(i, 2, 33) * 120) * (land * land), rr = (1 - land) * (H(i, 3, 33) - 0.5) * 3 + (H(i, 4, 33) - 0.5) * 0.3, sz = 46 + H(i, 5, 33) * 20, fade = 1 - K.clamp((u - 2.4) / 0.8, 0, 1);
        ctx.save(); ctx.globalAlpha = fade; ctx.translate(bx, by); ctx.rotate(rr); ctx.strokeStyle = '#d8402c'; ctx.lineCap = 'round'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-sz, -sz); ctx.quadraticCurveTo(4, 2, sz, sz); ctx.moveTo(sz, -sz); ctx.quadraticCurveTo(-3, 4, -sz, sz); ctx.stroke(); ctx.globalAlpha = fade * 0.45; ctx.lineWidth = 3; ctx.stroke();
        if (land >= 1) { ctx.globalAlpha = fade * 0.5; ctx.strokeStyle = '#7a3a30'; ctx.lineWidth = 1.4; for (k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-10 + k * 10, sz + 6); ctx.lineTo(-16 + k * 14, sz + 16); ctx.stroke(); } } ctx.restore(); }
    }
    // 二時間目の後半: 巨大な黒板消しが、上のほうを ごしごし。チョークの粉の嵐
    if ((t0 = fxT(st, 'eraserGiant')) != null && (u = tS - t0) > -0.3 && u < 3) {
      var ef = K.clamp((u + 0.3) / 2.6, 0, 1), ex = 1150 - 1500 * ef, ey = 70 + Math.sin(ef * 18) * 14;
      ctx.save(); ctx.fillStyle = 'rgba(250,250,246,0.55)'; for (i = 0; i < 46; i++) { var cxp = ex + 120 + H(i, 1, 44) * 420 * ef, cyp = 40 + H(i, 2, 44) * 140 + Math.sin(u * 3 + i) * 10, cr = 10 + H(i, 3, 44) * 26; if (cxp > ex + 40) { ctx.globalAlpha = 0.35 * (1 - K.clamp((u - 2.2) / 0.8, 0, 1)); ctx.beginPath(); ctx.arc(cxp, cyp, cr, 0, 7); ctx.fill(); } }
      ctx.globalAlpha = 1; ctx.translate(ex, ey); ctx.rotate(-0.06); ctx.fillStyle = '#c8b48a'; ctx.fillRect(-150, -22, 300, 44); ctx.fillStyle = '#3c3f52'; ctx.fillRect(-150, 22, 300, 30); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(-150, 40, 300, 12);
      pen(ctx, [[-150, -22], [150, -22], [150, 52], [-150, 52]], '#3a3448', 2.2, 120, true); pen(ctx, [[-150, 22], [150, 22]], '#3a3448', 1.6, 121);
      txt(ctx, K.T('こくばんけし', 'BLACKBOARD ERASER'), 0, 0, 18, { col: '#5a4a30', halo: 0 }); ctx.restore();
    }
    // 三時間目: フラットランドの「球」。紙の国の人には、点が出て、大きくなって、小さくなって、消える
    if ((t0 = fxT(st, 'sphere')) != null && (u = tS - t0) > 0 && u < 2.8) {
      var R = Math.max(2, 92 * Math.sin(Math.PI * K.clamp(u / 2.6, 0, 1))), cx0 = 660, cy0 = 210;
      ctx.save(); ctx.fillStyle = 'rgba(232,236,248,0.85)'; ctx.beginPath(); ctx.arc(cx0, cy0, R, 0, 7); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(cx0, cy0, R, 0, 7); ctx.clip(); ctx.strokeStyle = 'rgba(70,72,100,0.35)'; ctx.lineWidth = 1; for (k = -12; k <= 12; k++) { ctx.beginPath(); ctx.moveTo(cx0 - 100 + k * 9, cy0 - 100); ctx.lineTo(cx0 + k * 9, cy0 + 100); ctx.stroke(); } ctx.restore();
      var cp = []; for (k = 0; k <= 26; k++) { var a2 = k / 26 * 6.2832; cp.push([cx0 + Math.cos(a2) * R, cy0 + Math.sin(a2) * R]); } pen(ctx, cp, '#3a3d5a', 2.2, 130);
      if (u > 0.4 && u < 2.3) txt(ctx, K.T('……まる？', '…a circle?'), cx0, cy0 - Math.max(20, R) - 22, 18, { col: '#3a3d5a', halo: 6 });
      ctx.restore();
    }
    // （昼休みのタコさんは、道を歩いてくる物＝obs の tako で描く）
    // 昼休みの終わり: 弁当の最後の段。ご飯に、のりで描いた心電図の線と「ガンバレ」（父の字）
    if ((t0 = fxT(st, 'bento')) != null && (u = tS - t0) > 0) {
      var ba = K.clamp(u / 1.2, 0, 1) * (1 - K.clamp((u - 7) / 1.5, 0, 1)); if (ba > 0) {
        ctx.save(); ctx.globalAlpha = ba; var bx0 = 560, by0 = 86, bw = 340, bh = 150;
        ctx.fillStyle = '#2f2a2c'; ctx.fillRect(bx0 - 10, by0 - 10, bw + 20, bh + 20); ctx.fillStyle = '#fbfaf4'; ctx.fillRect(bx0, by0, bw, bh);
        ctx.fillStyle = 'rgba(214,210,196,0.6)'; for (i = 0; i < 160; i++) { ctx.beginPath(); ctx.ellipse(bx0 + H(i, 1, 55) * bw, by0 + H(i, 2, 55) * bh, 4, 2.2, H(i, 3, 55) * 3, 0, 7); ctx.fill(); }
        var ecg = [[bx0 + 20, by0 + 60]], q = [0, 0, 0, -6, 0, 0, 10, -44, 26, 0, 0, -10, 0, 0, 0]; for (i = 0; i < 3; i++) for (k = 0; k < q.length; k++) ecg.push([bx0 + 20 + i * 100 + k * 6.6, by0 + 60 + q[k]]);
        pen(ctx, ecg, '#14161c', 5, 140);
        txt(ctx, K.T('ガンバレ', 'GO FOR IT'), bx0 + bw / 2, by0 + 116, 34, { col: '#14161c', halo: 0, rot: -0.03 });
        ctx.restore(); }
    }
  };
  // 二章の消しゴム: 巨大な黒板消しが、道を消しながら追ってくる。チョークの粉の帯
  F.eraser = function (ctx, sim, SX, clock) {
    var e = sim.eraser, x = SX(e.X), i, cy = C.H / 2 + Math.sin(clock * 6) * 120, w = 92, h = 300;
    ctx.save(); var g = ctx.createLinearGradient(x - 120, 0, x + 20, 0); g.addColorStop(0, 'rgba(250,250,246,0)'); g.addColorStop(1, 'rgba(250,250,246,0.75)'); ctx.fillStyle = g; ctx.fillRect(x - 120, 0, 140, C.H);
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; for (i = 0; i < 26; i++) { var px = x - 20 - H(i, 1, 77) * 120, py = (H(i, 2, 77) * C.H + clock * 40 * (H(i, 3, 77) + 0.3)) % C.H, r = 6 + H(i, 4, 77) * 16; ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1; ctx.translate(x + 10, cy); ctx.rotate(Math.sin(clock * 6) * 0.05);
    ctx.fillStyle = '#3c3f52'; ctx.fillRect(-w / 2, -h / 2, 34, h); ctx.fillStyle = '#c8b48a'; ctx.fillRect(-w / 2 + 34, -h / 2, w - 34, h); ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(-w / 2, -h / 2, 10, h);
    pen(ctx, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], '#2a2a36', 2.4, 610, true); pen(ctx, [[-w / 2 + 34, -h / 2], [-w / 2 + 34, h / 2]], '#2a2a36', 1.6, 611);
    ctx.save(); ctx.rotate(-Math.PI / 2); txt(ctx, K.T('こくばんけし', 'BLACKBOARD ERASER'), 0, 22, 18, { col: '#5a4a30', halo: 0 }); ctx.restore();
    ctx.restore();
  };
  // 景色がまだ届いていない時の代わり（themes_e.js・themes_f.js が描く前でも、こわれないように）
  ['test', 'graph', 'score', 'bento', 'tracing'].forEach(function (id) { if (K.THEMES && !K.THEMES[id]) K.THEMES[id] = K.THEMES.note; });
  // 二章の「光」は、シャボン玉（息でふくらむ）。ふれると、ぱちん。灯の金色はつかわない
  // シャボン玉を一つ（遊びの画面・右上の数え・結果の札の絵で使う）。白いふち → 濃い色の膜 → 青えんぴつの輪 → 光
  F.bubble = function (ctx, x, y, r, k, gray) {
    ctx.save(); if (gray) ctx.globalAlpha *= 0.45;
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = Math.max(2, r * 0.34); ctx.beginPath(); ctx.arc(x, y, r + r * 0.13, 0, 7); ctx.stroke();
    var g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r);
    if (gray) { g.addColorStop(0, 'rgba(250,250,250,0.9)'); g.addColorStop(1, 'rgba(150,150,160,0.7)'); }
    else { g.addColorStop(0, 'rgba(255,255,255,0.98)'); g.addColorStop(0.4, 'rgba(140,212,255,0.8)'); g.addColorStop(0.75, 'rgba(110,150,255,0.82)'); g.addColorStop(1, 'rgba(255,130,205,0.92)'); }
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    if (r > 8 && !gray) { var ph = (k || 0) * 0.6; ctx.lineWidth = Math.max(1.2, r * 0.15); ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255,214,70,0.95)'; ctx.beginPath(); ctx.arc(x, y, r * 0.8, 0.2 + ph, 1.3 + ph); ctx.stroke();
      ctx.strokeStyle = 'rgba(90,200,130,0.9)'; ctx.beginPath(); ctx.arc(x, y, r * 0.8, 1.5 + ph, 2.4 + ph); ctx.stroke(); }
    ctx.strokeStyle = gray ? '#6a6a76' : '#1f4fa8'; ctx.lineWidth = Math.max(1.2, r * 0.13); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.2, r * 0.17); ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y, r * 0.64, 3.55, 4.45); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x + r * 0.42, y - r * 0.05, Math.max(1, r * 0.1), 0, 7); ctx.fill();
    ctx.restore();
  };
  F.stars = function (ctx, sim, SX, clock) {
    var i, s9, t = sim.tReal, T = sim.T, pen = sim.penX(), nxt = -1, guide = null;
    for (i = 0; i < sim.stars.length; i++) { s9 = sim.stars[i]; if (!s9.taken && T && s9.X > T.X - 10) { nxt = i; break; } }
    for (i = 0; i < sim.stars.length; i++) { s9 = sim.stars[i]; if (s9.taken) continue; var x = SX(s9.X); if (x < -50 || x > C.W + 50) continue;
      var y = s9.y + Math.sin(t * 2.2 + i) * 4, r = 22 + Math.sin(t * 3 + i * 1.7) * 1.4;
      // 取りそこねた（ハートが通った時、線が玉の下にとどいていなかった）: 灰色の × で知らせる
      if (s9.marked && !s9.reach && !s9.air) { F.bubble(ctx, x, y, r * 0.9, t + i, true); ctx.save(); ctx.strokeStyle = 'rgba(110,110,120,0.8)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 8, y - 8); ctx.lineTo(x + 8, y + 8); ctx.moveTo(x + 8, y - 8); ctx.lineTo(x - 8, y + 8); ctx.stroke(); ctx.restore(); continue; }
      var ahead = s9.X > pen - 4 && s9.X < pen + 330, isN = i === nxt; if (ahead && !guide && s9.X > pen + 6) guide = s9;
      if (ahead || isN) { var ph = (t * 0.9 + i * 0.37) % 1; ctx.save(); ctx.strokeStyle = 'rgba(31,79,168,' + (0.65 * (1 - ph)).toFixed(3) + ')'; ctx.lineWidth = 3; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.arc(x, y, r + 7 + ph * 24, 0, 7); ctx.stroke(); ctx.restore(); }
      F.bubble(ctx, x, y, isN ? r * 1.08 : r, t + i);
    }
    // 次の玉への道しるべ: ハートから、玉の下（線を通すと旅人が玉にとどく高さ）へ、うすい青の点線
    if (guide && guide.X - pen < 240 && !sim.teachHold) { var gx = SX(guide.X), gy = guide.y + C.GRAB, hx = SX(pen), hy = sim.dotY;
      if (Math.abs(hy - gy) > 16) { var al = 0.45 + 0.25 * Math.sin(t * 6); ctx.save(); ctx.globalAlpha = al; ctx.strokeStyle = '#2f6fd0'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.setLineDash([2, 7]);
        ctx.beginPath(); ctx.moveTo(hx + 12, hy); ctx.quadraticCurveTo((hx + gx) / 2, hy, gx - 10, gy); ctx.stroke(); ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(gx, gy, 7, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(gx - 18, gy); ctx.lineTo(gx + 18, gy); ctx.stroke(); ctx.restore(); } }
  };
  F.starFx = function (e, sim, S) {
    if (!S || !S.burst) return; S.burst(e.X, e.y, 8, { col: '#bfe2ff', kind: 'pstar', sp: 0.8, g: -10, life: 0.9, r: 0.9 }); S.burst(e.X, e.y, 5, { col: '#ffffff', kind: 'pstar', sp: 0.5, g: -20, life: 0.7, r: 0.6 });
    if (K.moves && K.moves.say && Math.random() < 0.25) K.moves.say(sim, K.T(['ふう', 'すー', 'ぱちん'][Math.floor(Math.random() * 3)], ['phew', 'breathe', 'pop'][Math.floor(Math.random() * 3)]));
  };
  // 下書きが押した瞬間の、ひとこと（その面で一度だけ。人数は、本当に巻き戻した回数）
  F.onEvent = function (e, sim, S) {
    if (F.on(sim) && K.Ch2hint && K.Ch2hint.onEvent) K.Ch2hint.onEvent(e, sim, S);
    if (F.on(sim) && sim.ph && sim.ph.onEvent) sim.ph.onEvent(e, sim, S);
    // 波がなかった所: よじのぼる・はい上がる（ぶじ と 息が減る）
    if (F.on(sim) && (e.type === 'scramble' || e.type === 'rescue')) { if (K.moves && K.moves.say) K.moves.say(sim, e.type === 'scramble' ? K.T('よじよじ……', 'clamber...') : K.T('よいしょっ！', 'Hup!')); if (S && S.burst) S.burst(e.X, e.y, 10, { col: '#8a8f9c', kind: 'puff', sp: 0.6, g: 20 }); if (S) S.shake = Math.max(S.shake || 0, 0.15); }
    if (F.on(sim) && e.type === 'teachDone' && S && S.say) S.say({ ja: 'あ、なみ！ あそこで とぶね', en: 'A wave! I\'ll jump there.' }, 3, 'joy', '', true);
    if (F.on(sim) && e.type === 'bounce' && e.a && e.a.si != null && !sim.pp.jumped1 && S && S.say) { sim.pp.jumped1 = 1; S.say({ ja: 'とべた！ てんの こどうで！', en: 'I jumped! On your heartbeat!' }, 3, 'joy', '', true); }
    if (F.on(sim) && e.type === 'obsBump' && K.moves && K.moves.say) K.moves.say(sim, K.T('とおれない！ ドクン！', 'Can\'t pass! Thump!'));
    // 音楽室: 曲の拍に ぴったり合わせて ドクンと打つと、息が ととのう（♪）
    if (F.on(sim) && e.type === 'beat' && sim.stage.rhythm && K.audio && K.audio.beatPhase) { var bp = K.audio.beatPhase(); if (bp >= 0 && (bp < 0.12 || bp > 0.88)) { sim.light = Math.min(1, sim.light + 0.06); if (K.moves && K.moves.say) K.moves.say(sim, K.T('♪ ぴったり', '♪ on the beat')); } }
    if (F.on(sim) && e.type === 'beat') { beats.push({ t: sim.tReal, X: e.X, y: e.y, n: e.a && e.a.n }); if (beats.length > 6) beats.shift(); }
    if (F.on(sim) && e.type === 'obsHit' && K.moves && K.moves.say) K.moves.say(sim, K.T(['いたっ！', 'わっ！', 'あいたた'][sim.hits % 3], ['Ouch!', 'Whoa!', 'Ow ow…'][sim.hits % 3]));
    if (!F.on(sim) || e.type !== 'draftPush' || e.a.k !== 1 || !S || !S.say) return;
    var n = e.a.n || 0;
    if (n > 0) S.say({ ja: 'したの ページの わたし、' + n + 'にん', en: n + (n === 1 ? ' pencil me' : ' pencil mes') + ' from the page below' }, 3.4, 'joy', '', true);
    else S.say({ ja: 'あなたは、いちども わたしを おとさなかったね', en: 'You never once let me fall.' }, 4.2, 'joy', '', true);
  };
})(typeof window !== 'undefined' ? window : globalThis);
