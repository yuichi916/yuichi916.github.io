// ときどき飛んでくる、ごほうび（いつ来るか分からない＝飽きさせない）。一章・三章は流れ星、二章は紙ひこうき
//   画面の右上から「いま」の線のどこか（ハートの通り道の高さ）へ 1.25 秒で飛んでくる。着く所には金の的が出る
//   ハート（点）で受け止めると: 灯（二章は息）+0.12・つなぎ +2・字と音。のがすと、そのまま左へ流れて消える
//   はじめは 9〜13 秒、そのあと 16〜22 秒ごと。一ページに 2 つまで（面の番号から決まる。点を動かしていない時は出さない＝何もしない人には来ない）
//   フィーバー中・仕掛けやその面の光の近く（sim.clearSpan）では出さない（空くまで待つ）。着く時刻は、その夜の曲の拍の格子の上（受け止めた音が拍に乗る）
//   出さない面: 一夜（はじめての人）・消しゴムの夜（boss）・stage.noBonus
(function (root) {
  'use strict';
  var K = root.K, C = K.C, P = K.Sim.prototype, B = K.Bonus = {}, DUR = 1.25, CATCH = 30, MAXN = 2;
  // 着く時刻（面の時刻）を、曲の拍の格子にのせる
  function arriveT(sim, t0) {
    var A = K.audio, pl = A && A.planOf ? A.planOf(sim.stage) : null, want = t0 + DUR * (sim.flowNow || 1), g = pl ? pl.snap(want) : null;
    if (g && isFinite(g.t)) { if (g.t < t0 + 0.75) g = pl.snap(want + 0.4); if (g && isFinite(g.t) && g.t > t0 + 0.6) return g.t; }
    return want;
  }
  // 進み 0〜1（面の時刻で。時間が速い時は、星も速く来る）
  function uOf(sim, c) { return (sim.stageT() - c.ts) / Math.max(0.3, c.tA - c.ts); }
  B.uOf = uOf;
  P.bonusStep = function () {
    var st = this.stage; if (st.boss || st.eraser || st.noBonus || st.id === '1' || this.ending || this.over || this.teachHold) return;
    var sd = (+st.id || 3) * 7 + 1, b = this.bon || (this.bon = { n: 0, shown: 0, next: 9 + 4 * K.hash(sd, 1, 77), cur: null, got: 0, mv: 0, lastY: this.dotY }), t = this.tReal;
    if (Math.abs(this.dotY - b.lastY) > 0.6) b.mv = 2.5; else b.mv = Math.max(0, b.mv - C.DT); b.lastY = this.dotY;
    if (!b.cur && t >= b.next && b.shown < MAXN) {
      var pen = this.penX(), busy = (this.jc && this.jc.on) || (this.clearSpan && !this.clearSpan(pen + 60, pen + 280, 0));
      if (busy) b.next = t + 1.2;
      else {
        if (b.mv > 0) { var ts = this.stageT(), bd = this.bounds(pen), hy = bd[0] + 22 + (bd[1] - bd[0] - 44) * K.hash(sd, b.n, 78); b.cur = { t0: t, ts: ts, tA: arriveT(this, ts), y: hy, y0: Math.max(46, hy - 150 - 90 * K.hash(sd, b.n, 79)), n: b.n }; b.shown++; }
        b.n++; b.next = t + 16 + 6 * K.hash(sd, b.n, 80);
      }
    }
    var c = b.cur; if (!c) return;
    var u = uOf(this, c);
    if (!c.done && u >= 1) {
      c.done = true; c.ok = Math.abs(this.dotY - c.y) < CATCH;
      if (c.ok) { b.got++; this.light = Math.min(1, this.light + 0.12); this.chain += 2; this.chainMax = Math.max(this.chainMax, this.chain); }
      this.emit('bonus', this.penX(), c.y, { ok: c.ok, n: c.n, got: b.got });
    }
    if (u > 1.9) b.cur = null;
  };
  function kind(sim) { return sim.stage.ch === 2 ? 'plane' : 'star'; }
  function txt(ctx, s, x, y, size, o) { if (K.sceneText) K.sceneText(ctx, s, x, y, size, o || {}); }
  function pos(c, u) { var e = u < 1 ? 1 - Math.pow(1 - u, 1.6) : 1, x0 = C.W + 40, x1 = C.NOW_X; if (u <= 1) return [x0 + (x1 - x0) * e, c.y0 + (c.y - c.y0) * e]; var k = (u - 1) * 0.9; return [x1 - (x0 - x1) * k * 0.8, c.y + (c.y - c.y0) * k * 0.8]; }
  // 流れ星（金の頭と、うしろに細い光の尾）
  function star(ctx, x, y, dx, dy, al, clock) {
    var L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, i;
    ctx.save(); ctx.globalAlpha = al; ctx.lineCap = 'round';
    for (i = 0; i < 4; i++) { ctx.strokeStyle = i ? 'rgba(255,236,170,' + (0.5 - i * 0.1) + ')' : 'rgba(255,250,220,0.95)'; ctx.lineWidth = 4.5 - i; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - ux * (40 + i * 26), y - uy * (40 + i * 26) + (i - 1.5) * 1.5); ctx.stroke(); }
    ctx.translate(x, y); ctx.rotate(clock * 4); ctx.fillStyle = '#ffe08a'; ctx.strokeStyle = '#b97d12'; ctx.lineWidth = 1.2; ctx.beginPath();
    for (i = 0; i <= 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 4 : 10; if (i) ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.fill(); ctx.stroke(); ctx.restore();
  }
  // 紙ひこうき（ノートの紙・青い罫線・鉛筆のふち）
  function plane(ctx, x, y, dx, dy, al, clock) {
    ctx.save(); ctx.globalAlpha = al; ctx.translate(x, y); ctx.rotate(Math.atan2(dy, dx) + Math.PI + Math.sin(clock * 9) * 0.06); ctx.lineJoin = 'round';
    ctx.fillStyle = '#fbf8ee'; ctx.strokeStyle = '#2c3862'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-14, -9); ctx.lineTo(-8, 0); ctx.lineTo(-14, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e6e0cf'; ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-8, 0); ctx.lineTo(-11, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(90,130,200,0.6)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(10, -3); ctx.lineTo(-9, -6.5); ctx.moveTo(4, -1.6); ctx.lineTo(-10, -3.2); ctx.stroke();
    ctx.restore();
    // 風の線
    ctx.save(); ctx.globalAlpha = al * 0.6; ctx.strokeStyle = '#2c3862'; ctx.lineWidth = 1; ctx.lineCap = 'round'; var L = Math.hypot(dx, dy) || 1; for (var i = 0; i < 2; i++) { var ox = -dx / L * (26 + i * 12), oy = -dy / L * (26 + i * 12) + (i ? 6 : -6); ctx.beginPath(); ctx.moveTo(x + ox, y + oy); ctx.lineTo(x + ox - dx / L * 14, y + oy - dy / L * 14); ctx.stroke(); } ctx.restore();
  }
  B.draw = function (ctx, sim, clock) {
    var b = sim.bon, c = b && b.cur; if (!c || sim.ending) return;
    var u = uOf(sim, c), p = pos(c, Math.min(u, 1.9)), q = pos(c, Math.min(u, 1.9) - 0.04), dx = p[0] - q[0], dy = p[1] - q[1], k = kind(sim);
    if (u < 1) {
      // 着く所の的（いまの線の上）と、そこまでの点線
      var tk = K.clamp(u * 1.4, 0, 1), r = 22 - 9 * u, ink = k === 'plane' ? '44,56,98' : '240,184,60';
      ctx.save(); ctx.strokeStyle = 'rgba(' + ink + ',' + (0.35 + 0.55 * tk) + ')'; ctx.lineWidth = 2.2; ctx.setLineDash([4, 4]); ctx.lineDashOffset = -clock * 20; ctx.beginPath(); ctx.arc(C.NOW_X, c.y, r, 0, 7); ctx.stroke();
      ctx.lineWidth = 1.2; ctx.setLineDash([2, 7]); ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(C.NOW_X, c.y); ctx.stroke(); ctx.restore();
      if (b.n <= 1 || u < 0.35) txt(ctx, k === 'plane' ? K.T('ハートで うけとめて！', 'Catch it with the heart!') : K.T('ながれぼし！ ハートで うけとめて', 'Shooting star! Catch it'), C.NOW_X + 36, c.y - 30, 15, { col: k === 'plane' ? '#2c3862' : '#c9760c', halo: 6, align: 'left', alpha: 0.9 });
    }
    if (c.done && c.ok) return;
    var al = u <= 1 ? 1 : Math.max(0, 1 - (u - 1) / 0.8);
    if (k === 'plane') plane(ctx, p[0], p[1], dx, dy, al, clock); else star(ctx, p[0], p[1], dx, dy, al, clock);
  };
  B.onEvent = function (e, sim, S) {
    if (e.type !== 'bonus') return; var a = e.a || {}, pl = kind(sim) === 'plane';
    if (a.ok) {
      if (S && S.burst) S.burst(e.X, e.y, 14, { col: pl ? '#8fb0e6' : '#f4c23c', kind: 'pstar', sp: 0.9, g: 20, life: 1.0, r: 1 });
      if (S) { S.chainT = 0.9; S.toast = { s: pl ? K.T('ひこうき、キャッチ！', 'Caught the plane!') : K.T('ながれぼし、キャッチ！', 'Caught a shooting star!'), t: 0 }; }
      var A = K.audio; if (A && A.ctx) try { [0, 4, 7, 11].forEach(function (n, i) { A.p('glock', A.tone_(n + 7, 76), i * 0.06, 0.08, 1.2); }); } catch (er) { }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
