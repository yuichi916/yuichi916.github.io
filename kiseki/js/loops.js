// 一章・二章の「輪」: うまく引くと のれる レール（三章の「月に のって ぐるっと 一周して とびだす」の、一章・二章版）
//   stage.loops = [[門の時刻(秒), 門の高さ, 半径]]  一章は ママの赤ペンの はなまる、二章は ノートの らくがきの ハート
//   1) 門（輪の下の 金の点線の小さな輪）を、ハート（点）で 通す＝線が 門を通る → 輪に 色がつく「のれる！」（±8px なら ぴったり＝金のしるし）
//   2) 旅人が 門に着くと、輪のレールを 一周（回るほど 速く）。輪の内がわの 三つの光は、のった時だけ 取れる
//   3) 一周すると、びゅーんと 前へ（速さ 340 で 1.3 秒）。紙（時間）は 回っている間 ゆっくり、出たあとは 旅人が 追いつくまで 速い（js/juice.js の momStep）
//   門を はずすと、輪は うすい下書きのまま（旅人は ふつうに 下を通る）
//   sim.loops[i].st: 0 まだ / 1 のれる / -1 はずした / 2 のっている / 3 のりおわった。旅人が のっている間は T.rail = { i, s 道のり, v 速さ, cx, cy 入口, q }
(function (root) {
  'use strict';
  var K = root.K, C = K.C, P = K.Sim.prototype, L = K.Loops = {};
  var PULL_U = 360, TOL = 18, PERF = 8, V0 = 300, VACC = 0.55, VMAX = 560, OUT_U = 340, SPRINT = 1.3, LIGHTS = [0.3, 0.5, 0.7];
  L.SLOW = 0.72; L.TOL = TOL;
  var SHAPES = {};
  // 道すじ: 入口（足もと）を (0,0) に、右へ進んで 上へ のぼり、上を さかさに通って、左から 降りて 入口へ戻る
  function shape(kind, R) {
    var key = kind + R; if (SHAPES[key]) return SHAPES[key];
    var pts = [], i, N = 120;
    if (kind === 'heart') {
      // ハートの式（x = 16 sin³t、y = −(13 cos t − 5 cos 2t − 2 cos 3t − cos 4t)）。下の とがった所が入口。高さを 2R に
      var s = 2 * R / 29;
      for (i = 0; i <= N; i++) { var t = Math.PI - i / N * 2 * Math.PI, st = Math.sin(t), hx = 16 * st * st * st, hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); pts.push([hx * s, (hy - 17) * s]); }
    } else {
      for (i = 0; i <= N; i++) { var th = Math.PI / 2 - i / N * 2 * Math.PI; pts.push([R * Math.cos(th), -R + R * Math.sin(th)]); }
    }
    var len = [0]; for (i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return (SHAPES[key] = { pts: pts, len: len, L: len[len.length - 1], R: R, kind: kind });
  }
  L.shape = shape;
  // 道のり s の所の [x, y, 進む向き]
  function at(sh, s) {
    var len = sh.len, n = len.length, lo = 0, hi = n - 1; s = K.clamp(s, 0, sh.L);
    while (hi - lo > 1) { var m = (lo + hi) >> 1; if (len[m] <= s) lo = m; else hi = m; }
    var a = sh.pts[lo], b = sh.pts[hi], w = (s - len[lo]) / Math.max(1e-6, len[hi] - len[lo]);
    return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, Math.atan2(b[1] - a[1], b[0] - a[0])];
  }
  L.at = at;
  function kindOf(sim) { return (sim.stage.ch || 1) === 2 ? 'heart' : 'hana'; }
  P.loopInit = function () {
    if (this.loops) return this.loops;
    var q = this.stage.loops || [], S = C.SCROLL, k = kindOf(this);
    return (this.loops = q.map(function (a, i) { return { i: i, X: a[0] * S, y: a[1], R: a[2] || 66, kind: k, st: 0, y0: a[1], got: [0, 0, 0], d: null }; }));
  };
  // 門: 線（ハート）が 門の時刻を こえた時、門の高さを 通ったか
  P.loopGate = function () {
    var ls = this.loops || this.loopInit(); if (!ls.length || this.sp || this.v3) return; var pen = this.penX(), i, l;
    for (i = 0; i < ls.length; i++) {
      l = ls[i]; if (l.st !== 0 || pen < l.X) continue;
      var y = this.trailAt(l.X); if (y == null || y === Infinity) y = this.dotY; var d = Math.abs(y - l.y); l.d = d;
      if (d <= TOL && !this.isHole(l.X)) { l.st = 1; l.y0 = y; this.chain++; this.chainMax = Math.max(this.chainMax, this.chain); this.emit('loopLive', l.X, y, { i: i, perfect: d <= PERF, kind: l.kind }); }
      else { l.st = -1; this.emit('loopMiss', l.X, l.y, { i: i, d: d, kind: l.kind }); }
    }
  };
  // 輪に のる（門の所から 一周の はじめ）
  P.loopBoard = function (i) {
    var T = this.T, l = this.loops[i];
    l.st = 2; T.rail = { i: i, s: 0, v: Math.max(V0, T.u * 1.2), cx: l.X, cy: l.y0, q: 0 };
    T.onGround = false; T.vy = 0; T.airT = 0; T.inHole = false; this.railN = (this.railN || 0) + 1;
    this.emit('loopIn', l.X, l.y0, { i: i, kind: l.kind, n: this.railN }); return T.rail;
  };
  // 旅人: 門に着いたら 輪に のる。のっている間は 輪のレールを走る（true を返すと、ふだんの歩きは しない）
  P.loopRide = function (dt) {
    var T = this.T, ls = this.loops; if (!ls || !ls.length || this.sp) return false;
    var o = T.rail, i;
    if (!o) {
      T.pull = null; if (T.sprint > 0 && this.loopOutT != null && this.tReal - this.loopOutT < SPRINT + 0.1 && this.penX() - T.X < 0.4 * (this.L0 || 300)) T.sprint = 0;
      // 輪を出た いきおいで「いま」（ペン）に 追いつきそうなら、3 秒の間 なめらかに ブレーキ（下り坂でも 紙の外へ 落ちない）
      if (this.loopOutT != null && this.tReal - this.loopOutT < 3 && T.onGround && this.penX() - T.X < 0.3 * (this.L0 || 300)) { var vP = C.SCROLL * (this.f || 1) * 0.9; if (T.u > vP) T.u = Math.max(vP, T.u - 520 * dt); }
      if (!T.active || T.slip || T.roll || T.down > 0 || T.arrived) return false;
      for (i = 0; i < ls.length; i++) {
        var l = ls[i]; if (l.st !== 1) continue;
        if (T.X + T.u * dt < l.X - 0.5 || T.X > l.X + 30) continue;
        if (!T.onGround && Math.abs(T.y - l.y0) > 60) continue;
        o = this.loopBoard(i); break;
      }
      if (!o) {
        // 門を通した輪へ、金のレールで すいよせる（線に すいついて すべる。坂で 跳ねない）。とちゅうに 穴があれば ふだんの歩きに もどす
        for (i = 0; i < ls.length; i++) { var lp = ls[i]; if (lp.st === 1 && lp.X > T.X) { T.pull = i; break; } }
        if (T.pull == null || !T.onGround) return false;
        // ペンとの間が L0 の 6 割まで つまったら、ゆっくり すべる（「いま」に 近づきすぎない）
        var lq = ls[T.pull], lagG = this.penX() - T.X, vG = lagG > 0.62 * (this.L0 || 300) ? PULL_U : C.SCROLL * 0.85, X2 = Math.min(lq.X, T.X + vG * dt), y2 = this.g(X2);
        if (y2 == null || y2 === Infinity || this.isHole(X2)) return false;
        var ph1 = T.phase; T.X = X2; T.y = y2; T.u = vG; T.vy = 0; T.sprint = Math.max(T.sprint || 0, 0.12);
        T.phase += vG * dt / 8.4; if (Math.floor(T.phase / Math.PI) !== Math.floor(ph1 / Math.PI)) this.emit('step', T.X, T.y, T.y);
        if (X2 < lq.X - 0.5) return true;
        T.pull = null; o = this.loopBoard(lq.i);
      }
    }
    var l2 = ls[o.i], sh = shape(l2.kind, l2.R), ph0 = T.phase;
    o.v = Math.min(VMAX, o.v * (1 + VACC * dt) + 60 * dt); o.s += o.v * dt;
    var p = at(sh, o.s); T.X = o.cx + p[0]; T.y = o.cy + p[1]; T.spin = p[2]; T.u = C.SCROLL; // 紙の速さは 旅人の速さで決まる（js/juice.js）。回っている間は L.SLOW で ゆっくり
    T.phase += o.v * dt / 8.4; if (Math.floor(T.phase / Math.PI) !== Math.floor(ph0 / Math.PI)) this.emit('step', T.X, T.y, T.y);
    var fr = o.s / sh.L, k;
    for (k = 0; k < LIGHTS.length; k++) if (!l2.got[k] && fr >= LIGHTS[k]) { l2.got[k] = 1; this.light = Math.min(1, this.light + (this.stage.gain || 0.36) * 0.4); this.emit('loopLight', T.X, T.y, { i: o.i, k: k, kind: l2.kind }); }
    var qn = Math.floor(fr * 4); if (qn > o.q && qn < 4) { o.q = qn; this.emit('loopQ', T.X, T.y, { n: qn, kind: l2.kind }); }
    if (o.s >= sh.L) {
      T.rail = null; T.spin = null; l2.st = 3; T.X = o.cx + 0.5; var gy = this.g(T.X); T.y = gy != null && gy !== Infinity ? gy : o.cy;
      T.onGround = true; T.vy = 0; T.hopN = 0; T.y0air = T.y; var lagO = this.penX() - T.X, L0 = this.L0 || 300; T.u = Math.max(T.u, OUT_U); T.sprint = SPRINT * K.clamp((lagO - 0.4 * L0) / (0.5 * L0), 0.3, 1);
      this.chain += 2; this.chainMax = Math.max(this.chainMax, this.chain); var j = this.jc; if (j) { j.rushT = this.tReal; j.rushOn = true; } // 「ビューン！」（坂の勢いの字）と重ねない
      this.loopOutT = this.tReal; this.loopOutN = (this.loopOutN || 0) + 1; this.emit('loopOut', T.X, T.y, { i: o.i, kind: l2.kind });
    }
    return true;
  };
  // 輪の内がわの光の位置（体のまん中の高さ＝レールから BODY 内がわ）
  function lightPos(l, k) { var sh = shape(l.kind, l.R), p = at(sh, LIGHTS[k] * sh.L); return [l.X + p[0] + Math.sin(p[2]) * C.BODY, l.y0 + p[1] - Math.cos(p[2]) * C.BODY]; }
  L.lightPos = lightPos;

  // ================= 見た目と音 =================
  var RED = '#d8402c', FX = { sim: null, list: [] };
  function fxOf(sim) { if (FX.sim !== sim) { FX.sim = sim; FX.list = []; } return FX; }
  function txt(ctx, s, x, y, size, o) { if (K.sceneText) K.sceneText(ctx, s, x, y, size, o || {}); }
  function snd(fn) { var A = K.audio; if (A && A.ctx) try { fn(A); } catch (e) { } }
  function textW(ctx, s, size) { ctx.save(); ctx.font = size + 'px ' + ((K.FONT && K.FONT.hand) || 'sans-serif'); var w = ctx.measureText(s).width; ctx.restore(); return w; }
  // 字の まんなかの x: 画面の内に収め、左上の札（S.hudRect = [左, 上, 右, 下]）の横に かからないように
  function fitX(S, x, w, y) { var lo = w / 2 + 14, hi = C.W - w / 2 - 14; if (S && S.hudRect && y < S.hudRect[3] + 16) lo = Math.max(lo, S.hudRect[2] + 12 + w / 2); return K.clamp(x, lo, Math.max(lo, hi)); }
  function pop(sim, s, X, y, o) { fxOf(sim).list.push(Object.assign({ t: sim.tReal, s: s, X: X, y: y, life: 0.95, size: 24, col: '#c8341f' }, o || {})); }
  function J(i, k, a) { return (K.hash(i, k, 77) - 0.5) * (a || 1.2); }
  // 道すじの from〜to（割合）を、手で引いたように（コマごとに 少し ふるえる）
  function railPath(ctx, l, sx, from, to, jit, seed) {
    var sh = shape(l.kind, l.R), n = sh.pts.length - 1, i0 = Math.max(0, Math.floor(from * n)), i1 = Math.min(n, Math.ceil(to * n)), i, p;
    ctx.beginPath(); for (i = i0; i <= i1; i++) { p = sh.pts[i]; var x = sx + p[0] + J(i, seed, jit), y = l.y0 + p[1] + J(i, seed + 7, jit); if (i === i0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
  }
  // 一章: ママの赤ペンの はなまる（内がわの うず巻き・外がわの 花びら）。二章: ノートの らくがきの ハート（中に うすい水彩）
  function drawShape(ctx, l, sx, col, al, w, boil, fill) {
    var sh = shape(l.kind, l.R), cy = l.y0 - l.R, i;
    ctx.save(); ctx.globalAlpha *= al; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (fill) { ctx.fillStyle = fill; railPath(ctx, l, sx, 0, 1, 1.2, boil); ctx.closePath(); ctx.fill(); }
    ctx.strokeStyle = col; ctx.lineWidth = w; railPath(ctx, l, sx, 0, 1, 1.4, boil); ctx.stroke();
    ctx.lineWidth = Math.max(1, w * 0.45); ctx.globalAlpha *= 0.55; railPath(ctx, l, sx, 0.02, 0.97, 2.2, boil + 3); ctx.stroke(); ctx.globalAlpha /= 0.55;
    if (l.kind === 'hana') {
      ctx.lineWidth = Math.max(1, w * 0.8); ctx.beginPath();
      for (i = 0; i <= 44; i++) { var t = i / 44 * 4.2 * Math.PI, rr = l.R * (0.1 + 0.48 * i / 44); var x = sx + Math.cos(t) * rr + J(i, boil + 11, 1.2), y = cy + Math.sin(t) * rr + J(i, boil + 12, 1.2); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke();
      // 花びらは 線より下へは 描かない（ペンを上げる）
      ctx.lineWidth = Math.max(1, w * 0.7); ctx.beginPath(); var up = true;
      for (i = 0; i <= 84; i++) { var t2 = i / 84 * 6.2832 + 0.3, r2 = l.R * (1.06 + 0.16 * Math.abs(Math.sin(t2 * 3.5))); var x2 = sx + Math.cos(t2) * r2 + J(i, boil + 13, 1.2), y2 = cy + Math.sin(t2) * r2 + J(i, boil + 14, 1.2); if (y2 > l.y0 - 6) { up = true; continue; } if (up) { ctx.moveTo(x2, y2); up = false; } else ctx.lineTo(x2, y2); } ctx.stroke();
    } else {
      // ハートの中の小さな らくがき（ノートの すみの 落書きのように）
      ctx.lineWidth = Math.max(1, w * 0.6); ctx.beginPath(); var hx = sx - l.R * 0.28, hy = l.y0 - l.R * 1.25;
      for (i = 0; i <= 12; i++) { var a = i / 12 * 6.2832; ctx.lineTo(hx + Math.cos(a) * 3 + J(i, boil + 21, 0.8), hy + Math.sin(a) * 3 + J(i, boil + 22, 0.8)); } ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx + l.R * 0.18, l.y0 - l.R * 1.32); ctx.lineTo(sx + l.R * 0.34, l.y0 - l.R * 1.18); ctx.moveTo(sx + l.R * 0.34, l.y0 - l.R * 1.32); ctx.lineTo(sx + l.R * 0.18, l.y0 - l.R * 1.18); ctx.stroke();
    }
    ctx.restore();
  }
  function star(ctx, x, y, sz, al, qi) {
    var Sc = K.Scene; if (!Sc || !Sc.star) return; ctx.save(); ctx.globalAlpha *= al;
    if (Sc.bloom) { var bz = sz * 1.6; ctx.globalAlpha *= 0.55; ctx.drawImage(Sc.bloom('#ffce5a', qi), x - bz / 2, y - bz / 2, bz, bz); ctx.globalAlpha /= 0.55; }
    ctx.drawImage(Sc.star('on', qi), x - sz / 2, y - sz / 2, sz, sz); ctx.restore();
  }
  // 線の上の輪（旅人より うしろ）。scene.js の描く順で、線と 金のしるしの あと
  L.draw = function (ctx, sim, clock, S) {
    var ls = sim.loops; if (!ls || !ls.length || sim.sp || sim.v3) return;
    var pen = sim.penX(), boil = Math.floor(clock * 8), T = sim.T, ch2 = (sim.stage.ch || 1) === 2, i, k;
    for (i = 0; i < ls.length; i++) {
      var l = ls[i], sx = C.NOW_X + l.X - pen; if (sx < -l.R * 1.6 || sx > C.W + l.R * 1.6) continue;
      var live = l.st >= 1, riding = T.rail && T.rail.i === i, pul = 0.5 + 0.5 * Math.sin(clock * 5 + i);
      if (live) {
        // のれる輪: 金の光のにじみ → 赤ペン（二章は 赤えんぴつの ハートに うすい桃色）
        ctx.save(); var gy = l.y0 - l.R, gw = ctx.createRadialGradient(sx, gy, l.R * 0.2, sx, gy, l.R * 1.45); gw.addColorStop(0, 'rgba(255,214,110,0)'); gw.addColorStop(0.7, 'rgba(255,214,110,' + (l.st === 3 ? 0.1 : 0.16 + 0.1 * pul) + ')'); gw.addColorStop(1, 'rgba(255,214,110,0)'); ctx.fillStyle = gw; ctx.fillRect(sx - l.R * 1.5, gy - l.R * 1.5, l.R * 3, l.R * 3); ctx.restore();
        drawShape(ctx, l, sx, RED, l.st === 3 ? 0.8 : 1, 3, boil, ch2 ? 'rgba(244,150,150,0.16)' : null);
        // 走った所は 金色に（のっている間と、のったあと少し）
        var fr = riding ? T.rail.s / shape(l.kind, l.R).L : l.st === 3 ? 1 : 0;
        if (fr > 0.01) { var fa = riding ? 1 : K.clamp(1 - (sim.tReal - (sim.loopOutT || 0)) / 1.6, 0.25, 1); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,200,80,' + 0.55 * fa + ')'; ctx.lineWidth = 9; ctx.lineCap = 'round'; railPath(ctx, l, sx, 0, fr, 0.6, boil); ctx.stroke(); ctx.restore(); ctx.save(); ctx.strokeStyle = 'rgba(232,166,30,' + 0.95 * fa + ')'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; railPath(ctx, l, sx, 0, fr, 0.8, boil + 5); ctx.stroke(); ctx.restore(); }
      } else {
        // まだ・はずした: うすい えんぴつの下書き
        drawShape(ctx, l, sx, 'rgba(70,72,96,0.9)', l.st === -1 ? 0.22 : 0.42, 1.5, boil, null);
      }
      // 内がわの光（のった時だけ 取れる）
      for (k = 0; k < 3; k++) { if (l.got[k]) continue; var lp = lightPos(l, k); star(ctx, C.NOW_X + lp[0] - pen, lp[1], 25 + (live ? 3 * pul : 0), l.st === -1 ? 0.3 : 1, i * 3 + k); }
      // 門: 輪の下の 金の点線の輪（まだ通っていない時）
      if (l.st === 0) {
        var dtA = (l.X - pen) / (C.SCROLL * Math.max(0.25, sim.f || 1)), kA = K.clamp(1 - dtA / 1.0, 0, 1);
        ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(232,166,30,' + (0.55 + 0.4 * pul) + ')'; ctx.lineWidth = 2.4; ctx.setLineDash([4, 4]); ctx.lineDashOffset = -clock * 26; ctx.beginPath(); ctx.arc(sx, l.y, TOL, 0, 7); ctx.stroke();
        if (kA > 0) { ctx.strokeStyle = 'rgba(232,166,30,' + (0.2 + 0.6 * kA) + ')'; ctx.lineWidth = 1.2 + 1.4 * kA; ctx.setLineDash([3 + 6 * kA, 5]); ctx.beginPath(); ctx.arc(sx, l.y, TOL + 56 * (1 - kA), 0, 7); ctx.stroke(); }
        ctx.setLineDash([]); ctx.restore();
      }
    }
    // すいよせられる間: 旅人から 輪の門まで、線の上に 金の点線（レール）が流れる
    if (T.pull != null && ls[T.pull] && !T.rail) {
      var lq = ls[T.pull], X0 = T.X, X1 = lq.X; ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (var ps = 0; ps < 2; ps++) {
        if (ps === 0) { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,200,80,' + (0.35 + 0.15 * Math.sin(clock * 9)) + ')'; ctx.lineWidth = 10; ctx.setLineDash([]); }
        else { ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = 'rgba(214,140,10,0.95)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -clock * 160; }
        ctx.beginPath(); var on9 = false; for (var X9 = X0; X9 <= X1; X9 += 6) { var y9 = sim.trailAt(X9); if (y9 == null || y9 === Infinity || sim.isHole(X9)) { on9 = false; continue; } var x9 = C.NOW_X + X9 - pen; if (on9) ctx.lineTo(x9, y9 - 2); else { ctx.moveTo(x9, y9 - 2); on9 = true; } } ctx.stroke();
      }
      ctx.restore();
      if (S && S.parts && T.onGround && Math.random() < 0.7) S.parts.push({ X: T.X - 4, y: T.y - 1, vx: -90 - Math.random() * 120, vy: -30 - Math.random() * 60, life: 0.3, col: Math.random() < 0.5 ? '#ffd66e' : '#ff9a3a', kind: 'ink', r: 0.8 + Math.random(), g: 260, rot: 0, w: 0 });
    }
    // 輪を出たあと: 線が 金のレールのように光る（旅人の前）
    if (sim.loopOutT != null && T.active && !sim.ending) {
      var u = (sim.tReal - sim.loopOutT) / 1.3; if (u >= 0 && u < 1) {
        ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); var st0 = false;
        for (var X = T.X; X <= Math.min(pen, T.X + 380); X += 6) { var yy = sim.trailAt(X); if (yy == null || yy === Infinity || sim.isHole(X)) { st0 = false; continue; } var xx = C.NOW_X + X - pen; if (st0) ctx.lineTo(xx, yy - 2); else { ctx.moveTo(xx, yy - 2); st0 = true; } }
        ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,200,80,' + 0.75 * (1 - u) + ')'; ctx.lineWidth = 14; ctx.stroke();
        ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = 'rgba(214,140,10,' + 0.95 * (1 - u) + ')'; ctx.lineWidth = 3.2; ctx.setLineDash([14, 7]); ctx.lineDashOffset = -clock * 220; ctx.stroke(); ctx.restore();
        if (S && S.parts && T.onGround && Math.random() < 0.8 * (1 - u)) S.parts.push({ X: T.X - 4, y: T.y - 1, vx: -80 - Math.random() * 120, vy: -40 - Math.random() * 70, life: 0.35, col: Math.random() < 0.5 ? '#ffd66e' : '#ff9a3a', kind: 'ink', r: 0.8 + Math.random(), g: 260, rot: 0, w: 0 });
      }
    }
    // のっている間: 足もとの火花
    if (T.rail && S && S.parts && Math.random() < 0.9) S.parts.push({ X: T.X, y: T.y, vx: -Math.cos(T.spin || 0) * (60 + Math.random() * 80), vy: -Math.sin(T.spin || 0) * (60 + Math.random() * 80) - 20, life: 0.32, col: Math.random() < 0.5 ? '#ffd66e' : '#ff9a3a', kind: 'ink', r: 0.8 + Math.random(), g: 200, rot: 0, w: 0 });
  };
  var TEACH = { hana: ['金の わっかに、ハートを 通そう', 'Pass your heart through the gold ring', 'ママの はなまるに のって、びゅーん！', 'Ride Mom\'s flower. Whoosh!'], heart: ['金の わっかに、ハートを 通そう', 'Pass your heart through the gold ring', 'らくがきの ハートに のって、びゅーん！', 'Ride the doodle heart. Whoosh!'] };
  // 旅人より前: 字・いまの線の印・はじめての説明
  L.front = function (ctx, sim, clock, S) {
    var ls = sim.loops; if (!ls || !ls.length || sim.sp || sim.v3) return;
    var pen = sim.penX(), nx = C.NOW_X, f = fxOf(sim), tn = sim.tReal, i;
    if (!sim.ending) for (i = 0; i < ls.length; i++) {
      var l = ls[i]; if (l.st !== 0) continue; var dtA = (l.X - pen) / (C.SCROLL * Math.max(0.25, sim.f || 1));
      // いまの線の印: 門の高さに（ハートが合うと金色）
      if (dtA < 1.0 && dtA > 0) { var kA = 1 - dtA, on = Math.abs(sim.dotY - l.y) <= TOL; ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = on ? 'rgba(255,200,60,' + (0.5 + 0.5 * kA) + ')' : 'rgba(60,64,96,' + (0.3 + 0.45 * kA) + ')'; ctx.lineWidth = on ? 3.4 : 2; ctx.beginPath(); ctx.moveTo(nx - 10 - 4 * kA, l.y); ctx.lineTo(nx + 10 + 4 * kA, l.y); ctx.stroke(); ctx.restore(); }
      // はじめての輪の説明（そのページの 最初の輪だけ。stage.loopTeach）
      if (sim.stage.loopTeach && i === 0 && dtA < 3.2 && dtA > 0) { var tt = TEACH[l.kind], ts = K.T(tt[0], tt[1]), ts2 = K.T(tt[2], tt[3]), tw = Math.max(textW(ctx, ts, 21), textW(ctx, ts2, 17)), xr = nx - 26, ty = l.y < 200 ? l.y + 48 : sim.wave ? l.y - 108 : l.y - 56, ta = K.clamp((3.2 - dtA) / 0.3, 0, 1);
        if (S && S.hudRect && ty - 22 < S.hudRect[3] && xr - tw < S.hudRect[2] + 12) ty = S.hudRect[3] + 30;
        txt(ctx, ts, xr, ty, 21, { col: '#6e2a06', halo: 9, alpha: ta, align: 'right' }); txt(ctx, ts2, xr, ty + 25, 17, { col: '#b8321c', halo: 8, alpha: ta, align: 'right' }); }
    }
  };
  // 輪の字（のれる！・ハートに のった！・びゅーん！）: 一番上の層に描く（scene.js の drawHud から）
  L.pops = function (ctx, sim, S) {
    var ls = sim.loops; if (!ls || !ls.length || sim.sp || sim.v3) return;
    var pen = sim.penX(), nx = C.NOW_X, f = fxOf(sim), tn = sim.tReal;
    f.list = f.list.filter(function (q) { return tn - q.t < q.life; });
    f.list.forEach(function (q) { var u = (tn - q.t) / q.life, qy = q.y - (q.drift || 16) * u, qw = textW(ctx, q.s, q.size); txt(ctx, q.s, fitX(S, q.sx != null ? q.sx + qw / 2 : nx + q.X - pen, qw, qy), qy, q.size, { col: q.col, halo: 8, alpha: 1 - u * u, rot: q.rot || 0 }); });
  };
  L.onEvent = function (e, sim, S) {
    var a = e.a || {}, ls = sim.loops; if (!ls || e.type.indexOf('loop') !== 0) return; var l = ls[a.i], ch2 = a.kind === 'heart';
    if (e.type === 'loopLive') {
      pop(sim, a.perfect ? K.T('ぴったり！ のれる！', 'Spot on! Ride it!') : K.T('のれる！', 'Ride it!'), l.X, l.y0 - 2 * l.R - 12, { size: a.perfect ? 26 : 24, sx: C.NOW_X + 20 });
      if (S && S.burst) S.burst(l.X, l.y0, 14, { col: '#ffd66e', kind: 'pstar', sp: 1, g: 10, life: 0.8, r: 1 }); if (S) S.punch = Math.max(S.punch || 0, 0.5);
      snd(function (A) { [4, 7, 11].concat(a.perfect ? [14] : []).forEach(function (n, k) { A.p('glock', A.tone_(n, 76), k * 0.06, 0.08, 1.0); }); });
    }
    if (e.type === 'loopMiss' && a.d < 64) { pop(sim, K.T('おしい', 'So close'), l.X, l.y - 28, { col: 'rgba(90,96,130,0.95)', size: 16, life: 0.9 }); }
    if (e.type === 'loopIn') {
      var first = a.n === 1, s = first ? (ch2 ? K.T('ハートに のった！', 'On the heart!') : K.T('ママの はなまる！', 'Mom\'s flower!')) : K.T('ぐるっ！', 'Round!');
      pop(sim, s, l.X, l.y0 - 2 * l.R - 16, { size: 26, life: 1.1, sx: C.NOW_X + 24 }); if (S) S.punch = Math.max(S.punch || 0, 0.6);
      snd(function (A) { A.sx('swish', { v: 0.3, rate: 0.8 }); A.p('glock', A.tone_(7, 76), 0.02, 0.07, 0.8); });
    }
    if (e.type === 'loopQ') snd(function (A) { A.p('glock', A.tone_(7 + a.n * 2, 76), 0, 0.07, 0.8); });
    if (e.type === 'loopLight') { if (S && S.burst) S.burst(e.X, e.y - 10, 6, { col: '#ffd66e', kind: 'pstar', sp: 0.7, g: 10, life: 0.6, r: 0.8 }); snd(function (A) { A.p('glock', A.tone_(9 + a.k * 2, 76), 0, 0.08, 1.0); A.p('bell', A.tone_(16 + a.k * 2, 76), 0.01, 0.05, 1.0); }); }
    if (e.type === 'loopOut') {
      pop(sim, K.T('びゅーん！', 'Whoosh!'), e.X + 70, e.y + 54, { size: 32, rot: -0.12, drift: -20, life: 1.2 });
      if (S) { S.punch = 1; S.shake = Math.max(S.shake || 0, 0.12); }
      snd(function (A) { A.sx('whooshLong', { d: 0.7, v: 0.32, rate: 1.2, a: 0.05, r: 0.2 }); A.p('glock', A.tone_(14, 76), 0, 0.08, 1.1); A.p('glock', A.tone_(18, 76), 0.08, 0.07, 1.1); });
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
