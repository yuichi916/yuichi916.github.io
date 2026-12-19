// スタートとゴール（どの章も。絵と音だけ。決まりは sim.js の preStep / goStep / goalRun / coast）
//   スタート「よーい、ドン」: 時間が止まっている 2 秒の間、ハートの高さで 旅人の立つ台が上下する（台が高いほど、すべりおりて速くなる）。
//     ドンの瞬間に ハートを すばやく下へ ふりおろすと ロケットスタート（旅人が勢いよく飛びだす・つなぎ +1）。
//     章ごとの合図: 一章 えんぴつで「3・2・1」・定規の台 ／ 二章 ドクン・ドクン（心音）・ノートを積んだ台 ／ 三章 秒読み・発射台
//   ゴール: 旅人がゴールの線を越えた速さで決まる（宙で越えた＝とびこみ、×1.5 以上＝かけぬけ、×1.2 以上＝かけこみ）。
//     位: 金 ×1.8 か 宙で ×1.45 ／ 銀 ×1.4 か 宙で ×1.1 ／ 銅。テープが切れて飛び、章ごとの判（一章 赤ペンの花まる・二章 ハートの判・三章 星のメダル）に 金・銀・銅。自分のベストを、ゴールの旗の下に出す
(function (root) {
  'use strict';
  var K = root.K, C = K.C, G = K.SG = {};
  var CHN = { 1: 'pencil', 2: 'heart', 3: 'rocket' };
  function chOf(sim) { return sim.stage.ch || 1; }
  function txt(ctx, s, x, y, size, o) { if (K.sceneText) K.sceneText(ctx, s, x, y, size, o || {}); }
  function snd(fn) { var A = K.audio; if (A && A.ctx) try { fn(A); } catch (er) { } }
  var FX = { sim: null, list: [], tape: null };
  function fx(sim) { if (FX.sim !== sim) { FX.sim = sim; FX.list = []; FX.tape = null; } return FX; }
  // 位の名前と色
  var RANK = { 3: ['金', 'GOLD', '#e8b21c', '#a8740a'], 2: ['銀', 'SILVER', '#c9ced8', '#7d8594'], 1: ['銅', 'BRONZE', '#d58a52', '#8f5428'] };
  var KIND = { dive: ['とびこみゴール！', 'Diving finish!'], dash: ['かけぬけゴール！', 'Dash finish!'], run: ['かけこみゴール！', 'Running finish!'], walk: ['ゴール！', 'Goal!'] };
  // 秒読みと「ドン」の字の場所: 旅人の左。台が高い時は台の下（地面の側）、低い時は上（旅人・台・夜の題と重ならない）
  function spot(sim) { var tx = C.NOW_X + (sim.run.padX != null ? sim.run.padX : sim.T.X) - sim.penX(), py = sim.run.padH != null ? sim.run.padH : sim.dotY; return [K.clamp(tx - 200, 150, 460), py < 290 ? Math.min(py + 150, 430) : Math.max(105, py - 175)]; }
  G.best = function (sim) { var b = K.save && K.save.best && K.save.best[sim.stage.id]; return b && b.go ? b.go : null; };

  // ---------- 台（スタートの所。旅人が立っていた所の下） ----------
  function pedestal(ctx, sim, clock) {
    var r = sim.run, X = r.padX, y = r.padH; if (X == null) { if (!sim.pre || !sim.T.active) return; X = sim.T.X; y = sim.dotY; }
    var x = C.NOW_X + X - sim.penX(), ch = chOf(sim), bot = C.BOT + 30; if (x < -80 || x > C.W + 80) return;
    ctx.save(); ctx.lineJoin = 'round';
    if (ch === 2) { // ノートを積んだ台
      for (var yy = y + 2, i = 0; yy < bot; yy += 15, i++) { var w = 66 + 6 * Math.sin(i * 1.7), o = 3 * Math.sin(i * 2.3); ctx.fillStyle = i % 3 === 0 ? '#e9e2cf' : i % 3 === 1 ? '#f6f1e2' : '#dfe6f1'; ctx.strokeStyle = 'rgba(44,56,98,0.7)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.rect(x - w / 2 + o, yy, w, 13); ctx.fill(); ctx.stroke(); ctx.strokeStyle = 'rgba(216,64,44,0.5)'; ctx.beginPath(); ctx.moveTo(x - w / 2 + o + 8, yy + 1); ctx.lineTo(x - w / 2 + o + 8, yy + 12); ctx.stroke(); }
    } else if (ch === 3) { // 発射台（やぐら）
      ctx.strokeStyle = 'rgba(60,70,110,0.85)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 26, bot); ctx.lineTo(x - 18, y + 2); ctx.moveTo(x + 26, bot); ctx.lineTo(x + 18, y + 2); for (var q = y + 14; q < bot; q += 22) { var k1 = (q - y) / (bot - y), k2 = Math.min(1, (q + 22 - y) / (bot - y)); ctx.moveTo(x - 18 - 8 * k1, q); ctx.lineTo(x + 18 + 8 * k2, q + 22); ctx.moveTo(x + 18 + 8 * k1, q); ctx.lineTo(x - 18 - 8 * k2, q + 22); } ctx.stroke(); ctx.fillStyle = '#c84a3a'; ctx.fillRect(x - 30, y, 60, 5);
    } else { // 定規の台（木の定規を立てて、その上に線）
      ctx.fillStyle = '#ead7ae'; ctx.strokeStyle = 'rgba(110,80,40,0.8)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.rect(x - 20, y + 1, 40, bot - y); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(80,56,24,0.75)'; ctx.lineWidth = 1; for (var t = 0, yq = y + 8; yq < bot; yq += 9, t++) { ctx.beginPath(); ctx.moveTo(x - 20, yq); ctx.lineTo(x - 20 + (t % 5 === 0 ? 14 : 7), yq); ctx.stroke(); }
      txt(ctx, Math.round((C.BOT - y) / 10) + '', x + 8, y + 22, 12, { col: '#6e5028', alpha: 0.9 });
    }
    ctx.restore();
  }
  // ---------- ゴールの線と旗・テープ ----------
  function goalPost(ctx, sim, clock) {
    var gx = C.NOW_X + sim.goalX - sim.penX(), ch = chOf(sim); if (gx < -60 || gx > C.W + 60) return;
    var b = sim.bounds(sim.goalX), top = Math.max(b[0] - 10, 92), gy = sim.penX() >= sim.goalX ? sim.trailAt(sim.goalX) : null, f = FX;
    ctx.save();
    // 線（一章 赤えんぴつの点線・二章 ノートの赤い二重の線・三章 光の点線）
    ctx.lineCap = 'round';
    if (ch === 2) { ctx.strokeStyle = 'rgba(216,64,44,0.55)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(gx - 2.5, top); ctx.lineTo(gx - 2.5, C.H); ctx.moveTo(gx + 2.5, top); ctx.lineTo(gx + 2.5, C.H); ctx.stroke(); }
    else { ctx.strokeStyle = ch === 3 ? 'rgba(150,200,255,0.8)' : 'rgba(210,60,40,0.7)'; ctx.lineWidth = 2.2; ctx.setLineDash(ch === 3 ? [2, 7] : [9, 6]); ctx.beginPath(); ctx.moveTo(gx, top); ctx.lineTo(gx, C.H); ctx.stroke(); ctx.setLineDash([]); }
    // 旗（市松もよう）と「ゴール」。ゴールしたら、判と字の場所をあけるため すっと消す
    var gone = sim.run && sim.run.goal ? (sim.over ? 1 : K.clamp((sim.ending ? sim.ending.t : 0) / 0.3, 0, 1)) : 0;
    ctx.globalAlpha = 1 - gone;
    if (gone < 1) {
    ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(gx, top); ctx.lineTo(gx, top - 34); ctx.stroke();
    var wv = Math.sin(clock * 5) * 2; for (var i = 0; i < 4; i++) for (var j = 0; j < 3; j++) { ctx.fillStyle = (i + j) % 2 ? '#fbf8ee' : '#2a2620'; ctx.beginPath(); ctx.rect(gx + 1 + i * 6, top - 34 + j * 5 + wv * (i / 4), 6, 5); ctx.fill(); }
    txt(ctx, K.T('ゴール', 'GOAL'), gx, top - 46, 15, { col: ch === 3 ? '#bfe2ff' : '#d23c28', halo: 6, alpha: 1 - gone });
    var pd = sim.goalX - sim.penX(); if (pd > 0 && pd < 3.2 * C.SCROLL && !sim.ending) txt(ctx, K.T('はやいほど 金', 'Faster = gold'), gx - 8, top + 16, 13, { col: '#c9760c', halo: 5, align: 'right', alpha: K.clamp((3.2 * C.SCROLL - pd) / 80, 0, 0.95) });
    var bs = G.best(sim); if (bs && bs.rank) { var R = RANK[bs.rank]; txt(ctx, K.T('ベスト ' + R[0] + ' ×' + (+bs.v).toFixed(2), 'best ' + R[1] + ' ×' + (+bs.v).toFixed(2)), gx + 8, top + 16, 12, { col: R[3], halo: 5, align: 'left', alpha: 0.9 * (1 - gone) }); }
    }
    ctx.globalAlpha = 1;
    // テープ（旅人の胸の高さ。線が引かれたら出る。切れたら飛ぶ）
    if (gy != null && gy !== Infinity && !f.tape) {
      var ty = gy - 30, col = ch === 2 ? '#e86a8a' : ch === 3 ? '#9fd0ff' : '#e04a32';
      ctx.strokeStyle = col; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(gx, gy - 4); ctx.quadraticCurveTo(gx + 3 * Math.sin(clock * 4), ty + 12, gx, ty - 14); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(gx, ty - 14, 2.6, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
  G.back = function (ctx, sim, clock, S) { if (sim.sp || sim.v3) return; fx(sim); pedestal(ctx, sim, clock); goalPost(ctx, sim, clock); };

  // ---------- 秒読みと、出来事の字 ----------
  G.front = function (ctx, sim, clock, S) {
    var f = fx(sim), ch = chOf(sim), tn = sim.tReal, q = sim.pre;
    if (q) {
      var n = q.n, u = q.t / C.DT, k = (q.t % 0.5) / 0.5, sp0 = spot(sim), x = sp0[0], y = sp0[1], pop = 1 + 0.5 * Math.max(0, 1 - k * 4);
      var lab = n === 0 ? K.T('よーい', 'Ready') : (4 - n) + '';
      if (ch === 2 && n > 0) { ctx.save(); ctx.translate(x, y - 8); ctx.scale(1.5 * pop, 1.5 * pop); ctx.fillStyle = 'rgba(216,64,44,0.9)'; if (K.heart) { K.heart(ctx, 22, function () { return 0.5; }); ctx.fill(); } ctx.restore(); txt(ctx, lab, x, y + 4, 40 * Math.min(pop, 1.2), { col: '#fff6ea', halo: 4, haloCol: 'rgba(120,20,10,0.6)' }); }
      else txt(ctx, lab, x, y, (n === 0 ? 40 : 64) * pop, { col: ch === 3 ? '#bfe2ff' : '#2c3862', halo: 10 });
      // ハートの横に、台の上げ下げと「ドンで ↓」
      var nx = C.NOW_X, dy = sim.dotY, starts = (K.save && K.save.stats && K.save.stats.starts) || 0;
      ctx.save(); ctx.strokeStyle = 'rgba(224,162,26,0.9)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; var ay = dy + 16 + 6 * k; ctx.beginPath(); ctx.moveTo(nx + 26, dy - 14); ctx.lineTo(nx + 26, ay + 18); ctx.moveTo(nx + 18, ay + 10); ctx.lineTo(nx + 26, ay + 19); ctx.lineTo(nx + 34, ay + 10); ctx.stroke(); ctx.restore();
      var gy0 = dy < C.BOT - 90 ? dy + 34 : dy - 92; // 線の下（地面の側）。旅人は線の上に立っているので、上に出すと頭に重なった
      if (starts < 4) { txt(ctx, K.T('「ドン！」の しゅんかん、ハートを 下へ さっと', 'At GO!, flick the heart down'), nx - 30, gy0, 15, { col: '#ffd66e', halo: 6, haloCol: 'rgba(30,36,70,0.75)', align: 'right' }); txt(ctx, K.T('→ ロケットスタート', '→ rocket start'), nx - 30, gy0 + 20, 14, { col: '#fff3d2', halo: 6, haloCol: 'rgba(30,36,70,0.75)', align: 'right' }); }
      else txt(ctx, K.T('ドンで ↓', 'GO = ↓'), nx - 30, gy0 + 20, 15, { col: '#ffd66e', halo: 6, haloCol: 'rgba(30,36,70,0.75)', align: 'right', alpha: 0.9 });
      void u;
    }
    f.list = f.list.filter(function (o) { return tn - o.t < o.life; });
    f.list.forEach(function (o) {
      var u = (tn - o.t) / o.life, al = 1 - u * u, sc = 1 + 0.35 * Math.max(0, 1 - u * 5);
      if (o.k === 'big') txt(ctx, o.s, o.x, o.y - 10 * u, o.size * sc, { col: o.col, halo: 10, alpha: al, rot: o.rot || 0 });
      else if (o.k === 'sub') txt(ctx, o.s, o.x, o.y, o.size, { col: o.col, halo: 7, alpha: al });
      else if (o.k === 'medal') medal(ctx, o, u, al, clock);
      else if (o.k === 'half') { var p = C.NOW_X + o.X - sim.penX() + o.vx * u * o.life, py = o.y + o.vy * u * o.life + 260 * u * u * o.life * o.life; ctx.save(); ctx.translate(p, py); ctx.rotate(o.rot * u * 6); ctx.strokeStyle = o.col; ctx.globalAlpha = al; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(4, -o.L / 2, 0, -o.L); ctx.stroke(); ctx.restore(); }
    });
  };
  // 章ごとの判（一章 赤ペンの花まる・二章 ハートの判・三章 星のメダル）
  function medal(ctx, o, u, al, clock) {
    var R = RANK[o.rank], x = o.x, y = o.y, s = Math.min(1, u * 6) * (1 + 0.3 * Math.max(0, 1 - u * 6)), i;
    ctx.save(); ctx.globalAlpha = al; ctx.translate(x, y); ctx.rotate(-0.12); ctx.scale(s, s);
    if (o.ch === 2) { ctx.fillStyle = R[2]; ctx.strokeStyle = R[3]; ctx.lineWidth = 3; if (K.heart) { ctx.save(); ctx.scale(2.2, 2.2); K.heart(ctx, 22, function () { return 0.5; }); ctx.restore(); ctx.fill(); ctx.stroke(); } }
    else if (o.ch === 3) { ctx.fillStyle = R[2]; ctx.strokeStyle = R[3]; ctx.lineWidth = 3; ctx.beginPath(); for (i = 0; i <= 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 22 : 46; if (i) ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else { ctx.strokeStyle = '#d8402c'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.beginPath(); for (i = 0; i <= 64; i++) { var aa = i / 64 * Math.PI * 2 * 1.08, rr = 40 + 6 * Math.sin(aa * 5) + i * 0.08; if (i) ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); else ctx.moveTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } ctx.stroke(); ctx.fillStyle = R[2]; ctx.beginPath(); ctx.arc(0, 0, 26, 0, 7); ctx.fill(); ctx.strokeStyle = R[3]; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.restore();
    txt(ctx, K.T(R[0], R[1].charAt(0)), x, y + 8, o.ch === 3 ? 22 : 26, { col: '#3a2a10', halo: 0, alpha: al });
  }

  G.onEvent = function (e, sim, S) {
    var f = fx(sim), a = e.a || {}, t = sim.tReal, ch = chOf(sim), sp0 = spot(sim), cx = sp0[0], cy = sp0[1];
    if (e.type === 'preBeat') snd(function (A) { if (ch === 2) A.hit('heart', 0, 0.45); else if (ch === 3) A.p('bell', 69, 0, 0.16, 0.6); else { A.p('marimba', 69, 0, 0.2, 0.4); if (A.sx) A.sx('pebble', { v: 0.2, rate: 1.6 }); } });
    if (e.type === 'go') {
      f.list.push({ k: 'big', t: t, x: cx, y: cy, s: ch === 3 ? K.T('発射！', 'Launch!') : K.T('ドン！', 'GO!'), col: ch === 2 ? '#d8402c' : ch === 3 ? '#bfe2ff' : '#d23c28', size: 66, life: 0.8 });
      if (K.save && K.save.stats) { K.save.stats.starts = (K.save.stats.starts || 0) + 1; }
      snd(function (A) { if (ch === 2) { A.hit('heart', 0, 0.6); A.hit('heart', 0.16, 0.4); } [0, 4, 7, 12].forEach(function (n) { A.p(ch === 3 ? 'bell' : 'glock', 81 + n, 0.01, 0.09, 1.2); }); });
    }
    if (e.type === 'rocket') {
      f.list.push({ k: 'big', t: t, x: cx, y: cy + 54, s: K.T('ロケットスタート！', 'Rocket start!'), col: '#ff8a2a', size: 34, life: 1.4, rot: -0.05 });
      if (S) { S.punch = 1; S.shake = Math.max(S.shake || 0, 0.2); if (S.burst) { S.burst(e.X - 10, e.y - 4, 18, { col: '#ffb43a', kind: 'puff', sp: 1.4, g: -10, life: 0.8, r: 2.2 }); S.burst(e.X, e.y - 10, 12, { col: '#ffd66e', kind: 'pstar', sp: 1.2, g: 30, life: 0.9, r: 1 }); } }
      snd(function (A) { if (A.sx) A.sx('whooshLong', { d: 0.8, v: 0.3, rate: 1.3, a: 0.01, r: 0.3 }); for (var n = 0; n < 6; n++) A.p('glock', 76 + [0, 2, 4, 7, 9, 12][n], n * 0.05, 0.08, 1.0); });
    }
    if (e.type === 'start') f.list.push({ k: 'sub', t: t, x: cx, y: cy + 50, s: K.T('スタート！', 'Start!'), col: '#2c3862', size: 20, life: 0.9 });
    if (e.type === 'goal') {
      var bs = G.best(sim), better = !bs || a.rank > (bs.rank || 0) || (a.rank === bs.rank && a.v > (+bs.v || 0) + 0.004), kd = KIND[a.kind] || KIND.walk, col = ch === 2 ? '#e86a8a' : ch === 3 ? '#9fd0ff' : '#e04a32';
      f.tape = true; f.list.push({ k: 'half', t: t, X: sim.goalX, y: e.y - 44, vx: -60 - 40 * a.v, vy: -120, rot: -0.6, L: 22, col: col, life: 1.2 }); f.list.push({ k: 'half', t: t, X: sim.goalX, y: e.y - 16, vx: 120 + 120 * a.v, vy: -200, rot: 0.8, L: 20, col: col, life: 1.2 });
      f.list.push({ k: 'big', t: t, x: C.W / 2, y: 132, s: K.T(kd[0], kd[1]), col: RANK[a.rank][3], size: a.rank === 3 ? 42 : a.rank === 2 ? 36 : 30, life: 2.4, rot: -0.04 });
      f.list.push({ k: 'sub', t: t, x: C.W / 2, y: 170, s: K.T('はやさ ×' + a.v.toFixed(2) + (a.air ? '（宙で）' : ''), 'speed ×' + a.v.toFixed(2) + (a.air ? ' (in the air)' : '')), col: '#2c3862', size: 18, life: 2.4 });
      f.list.push({ k: 'medal', t: t, x: C.W / 2, y: 70, rank: a.rank, ch: ch, life: 2.4 }); // 判は字の上のまん中（左に置くと、長い字の時に左上の夜の札の下に隠れた）
      if (better) f.list.push({ k: 'sub', t: t + 0.25, x: C.W / 2, y: 196, s: K.T('ベスト更新！', 'New best!'), col: '#d8402c', size: 20, life: 2.2 });
      if (sim.run.rocket) f.list.push({ k: 'sub', t: t, x: C.W / 2, y: 219, s: K.T('ロケットスタート ✓', 'Rocket start ✓'), col: '#c9760c', size: 15, life: 2.4 });
      if (S) { S.punch = 1; S.shake = Math.max(S.shake || 0, a.rank >= 2 ? 0.3 : 0.12); if (S.burst) { var n = 10 + a.rank * 10; S.burst(sim.goalX, e.y - 30, n, { col: ch === 2 ? '#f6f1e2' : ch === 3 ? '#bfe2ff' : '#f2c443', kind: ch === 2 ? 'leaf' : 'pstar', sp: 1.2 + 0.4 * a.rank, g: 60, life: 1.8, r: 1.1 }); if (ch === 2) S.burst(sim.goalX, e.y - 30, 8, { col: '#e86a8a', kind: 'heart', sp: 1, g: 40, life: 1.6, r: 1.2 }); } }
      snd(function (A) { var base = a.rank === 3 ? 79 : a.rank === 2 ? 76 : 72; [0, 4, 7, 12, 16].slice(0, 2 + a.rank).forEach(function (n, i) { A.p(ch === 2 ? 'celesta' : ch === 3 ? 'bell' : 'glock', base + n, i * 0.07, 0.1, 1.4); }); if (a.rank >= 2 && A.sx) A.sx('whooshLong', { d: 0.5, v: 0.22, rate: 1.8, a: 0.01, r: 0.2 }); });
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
