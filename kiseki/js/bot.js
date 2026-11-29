// 自動操作（検査と、題名画面の見本用）
(function (root) {
  'use strict';
  var K = root.K, C = K.C;
  // opts: hold 何刻みごとに考え直すか, steps 先読みの数, noise 狙いのぶれ, seed
  K.makeBot = function (opts) {
    opts = Object.assign({ hand: 0.07, ask: true }, opts || {});
    var cache = null, ctr = 0, hold = opts.hold || 12, steps = opts.steps || 14, seed = opts.seed || 1, look = opts.look || 1.8, hy = null, fy = null, fyT = 0;
    // hand: 人の手のなめらかさ（秒）。考え直した高さへ、手はすぐには飛ばない
    function out(sim, zen, y) { var v = y; if (opts.hand) { if (hy == null) hy = sim.dotY; hy += K.clamp((y - hy) * (1 - Math.exp(-C.DT / opts.hand)), -(opts.handV || 1500) * C.DT, (opts.handV || 1500) * C.DT); v = hy; }
      // 二章のフラットランド: 止めている所だけが道になるので、高さを段にして、変える時はすばやく動かす（短い点線は、旅人が跳びこす）
      if (sim.flat && sim.flat.length && sim.inFlat(sim.penX() + 24)) { if (fy == null) { fy = v; fyT = sim.tReal; } else if (Math.abs(v - fy) > 34 && sim.tReal - fyT > 0.42) { fy += K.clamp(v - fy, -90, 90); fyT = sim.tReal; } v = fy; } else fy = null;
      var r9 = { y: zen ? v + (Math.floor(sim.tReal * 5) % 2 ? 22 : -22) : v }; if (sim.beatOn && !opts.noBeat) r9.beat = wantBeat(sim); return r9; }
    // 二章のドクン: いま跳んだら越えられるかを、跳び方の物理（sim.js の BEAT_H・BEAT_H2 と同じ）で先読みして押す。高い物は二拍
    var lastB = -9, plan2 = false;
    function clears(sim, o, dbl) {
      var T = sim.T, G = C.G * sim.gravAt(T.X), x = T.X, y = T.y, vy = -Math.sqrt(2 * G * 66), u = Math.max(C.SCROLL * 0.95, T.u), ox0 = sim.obsX(o), gq = sim.g(ox0), used = false, k, dt = 1 / 60, t0 = sim.stageT();
      if (gq == null || gq === Infinity) return false; var top = gq - o.h, gT0 = sim.g(T.X); if (o.block && gT0 != null && gT0 !== Infinity) top = Math.max(top, gT0 - o.h - 16);
      for (k = 1; k < 240; k++) { x += u * dt; vy += G * dt; y += vy * dt; if (dbl && !used && vy > -60) { vy = Math.min(vy * 0.3, 0) - Math.sqrt(2 * G * 70); used = true; }
        var ox = o.v && t0 + k * dt > o.go ? o.X - o.v * (t0 + k * dt - o.go) : ox0, a = ox - o.w / 2 - 7, b = ox + o.w / 2 + 7;
        var alt9 = o.alt || 0; if (x > a && x < b && y > top - alt9 - 3 && y - 44 < gq - alt9) return false; if (x >= b) return true;
        var gy = sim.g(x); if (gy != null && gy !== Infinity && vy > 0 && y >= gy) return false; }
      return false;
    }
    // 紙の切れ目: いま跳んだら、向こう岸に降りられるか
    function clearsHole(sim, h0, h1, dbl) {
      var T = sim.T, G = C.G * sim.gravAt(T.X), x = T.X, y = T.y, vy = -Math.sqrt(2 * G * 66), u = Math.max(C.SCROLL * 0.95, T.u), used = false, k, dt = 1 / 60;
      for (k = 1; k < 260; k++) { x += u * dt; vy += G * dt; y += vy * dt; if (dbl && !used && vy > -60) { vy = Math.min(vy * 0.3, 0) - Math.sqrt(2 * G * 70); used = true; }
        var gy = sim.g(x); if (vy > 0 && gy != null && gy !== Infinity && y >= gy) return x >= h1; if (y > C.H + 40) return false; }
      return false;
    }
    function holeAhead(sim) { var T = sim.T, X; for (X = T.X + 4; X < T.X + 170; X += 4) { if (sim.isHole(X)) { var X1 = X; while (X1 < X + 400 && sim.isHole(X1)) X1 += 4; return [X, X1]; } } return null; }
    // 二章（波）: 線の先（ハート）が帯のまん中に来たら押す。高い波は 0.1 秒あとにもう一回。くぐる物の帯の中では押さない
    var pend2 = -1;
    function wantWave(sim) {
      if (sim.ph && sim.ph.bot2) { var hb = sim.ph.bot2(sim); if (hb === true || hb === false) return hb; }
      if (sim.teachHold) return true;
      var t = sim.tReal, pen = sim.penX(), zs, i, z, j;
      if (pend2 > 0 && t >= pend2) { pend2 = -1; lastB = t; return true; }
      if (t - lastB < 0.12) return false;
      zs = sim.waveZones(320);
      for (i = 0; i < zs.length; i++) { z = zs[i]; if (z.kind === 'under' || z.done || z.miss) continue; var zc = (z.z0 + z.z1) / 2;
        var zt9 = z.tx != null ? z.tx : zc; if (pen < Math.max(z.z0, zt9 - 4) || pen > z.z1) continue;
        var bad = false; for (j = 0; j < zs.length; j++) if (zs[j].kind === 'under' && pen >= zs[j].z0 && pen <= zs[j].z1) bad = true; if (bad) continue;
        lastB = t; if (z.lv === 2) pend2 = t + 0.1; return true; }
      return false;
    }
    function wantBeat(sim) {
      if (sim.wave) return wantWave(sim);
      if (sim.ph && sim.ph.bot) { var hb9 = sim.ph.bot(sim); if (hb9 === true || hb9 === false) return hb9; }
      var T = sim.T; if (sim.teachHold) return true; if (!T.active || T.arrived || T.slip) return false; var t = sim.stageT(), i;
      // 空中: 二拍めの予定なら、上りが終わるころに押す
      if (!sim.nearGround()) { if (plan2 && T.jumped && !T.dj && T.vy > -60 && t - lastB > 0.16) { plan2 = false; lastB = t; return true; } return false; }
      plan2 = false; if (t - lastB < 0.22) return false;
      for (i = 0; i < sim.obs.length; i++) { var ob = sim.obs[i]; if (!ob.block || ob.past || !sim.obsOn(ob)) continue; var dB = sim.obsX(ob) - T.X; if (dB > 0 && dB < ob.w / 2 + 16 && T.u < 40) { lastB = t; plan2 = ob.h >= 46; return true; } }
      // 急な段（がけ・壁）の前: 跳び上がる。高い段は二拍
      if (T.climbing || T.blocked || (T.slipN && T.slipAgo < 1.2)) { var wh = 0, q; for (q = 4; q < 60; q += 4) { var gq2 = sim.g(T.X + q); if (gq2 != null && gq2 !== Infinity) wh = Math.max(wh, T.y - gq2); } if (wh > 24) { lastB = t; plan2 = wh > 60; return true; } }
      // 紙の切れ目（自分で跳ぶ小さな跳びでは届かない長さ）: 越えられる時に跳ぶ。長い切れ目は二拍
      if (sim.gaps.length) { var hz = holeAhead(sim); if (hz && hz[1] - hz[0] > 76) { if (clearsHole(sim, hz[0], hz[1], false)) { lastB = t; return true; } if (clearsHole(sim, hz[0], hz[1], true)) { lastB = t; plan2 = true; return true; } } }
      for (i = 0; i < sim.obs.length; i++) { var o = sim.obs[i]; if (o.hit || o.past) continue; if (!sim.obsOn(o) && o.fall - t > 0.9) continue; var d = sim.obsX(o) - T.X; if (d < -10) continue; if (d > Math.max(60, T.u) * 1.3 + 60) break;
        if (o.alt > 40) { var gw9 = sim.g(sim.obsX(o)); if (gw9 != null && gw9 !== Infinity && T.y - 44 >= gw9 - o.alt - 2) continue; }
        if (clears(sim, o, false)) { lastB = t; return true; }
        if (o.h >= 46 && clears(sim, o, true)) { lastB = t; plan2 = true; return true; }
        return false; }
      return false;
    }
    function predict(sim, s) { if (!s.A) return s.y; var t = sim.tReal + (s.X - sim.penX()) / C.SCROLL; return s.y0 + s.A * Math.sin(6.2831853 * (t / s.P + s.ph)); }
    var lastDot = null;
    var F = function (sim) {
      var zen = sim.inZeno(sim.penX());
      ctr++;
      if (lastDot != null && Math.abs(sim.dotY - lastDot) > 40) { hy = sim.dotY; cache = sim.dotY; ctr = 0; }
      lastDot = sim.dotY;
      if (ctr % hold !== 1 && hold > 1 && cache != null) return out(sim, zen, cache);
      var X0 = sim.penX(), dotY = sim.dotY, best = dotY, bc = 1e18, i, s, tg = [], t0 = sim.stageT();
      for (i = 0; i < sim.stars.length; i++) { s = sim.stars[i]; if (!s.marked && s.X > X0 && s.X < X0 + C.SCROLL * look) tg.push({ X: s.X, y: predict(sim, s) + C.BODY, w: 3.2 }); }
      if (opts.cat && sim.cats) for (i = 0; i < sim.cats.length; i++) { s = sim.cats[i]; if (!s.marked && s.X > X0 && s.X < X0 + C.SCROLL * look) tg.push({ X: s.X, y: s.y, w: opts.cat }); }
      if (!opts.noBirds) for (i = 0; i < sim.birds.length; i++) { s = sim.birds[i]; if (s.state === 0 && s.X > X0 && s.X < X0 + C.SCROLL * look) tg.push({ X: s.X, y: s.y, w: 3.2 }); }
      if (!opts.noTrace) for (i = 0; i < sim.traces.length; i++) { s = sim.traces[i]; if (X0 > s.X1 || s.X0 > X0 + C.SCROLL * look) continue; for (var tq = 0; tq <= 40; tq++) { var tX = s.X0 + (s.X1 - s.X0) * tq / 40; if (tX > X0 + 16 && tX < X0 + C.SCROLL * 1.3) tg.push({ X: tX, y: K.traceY(s, tq / 40), w: 4, tr: 1 }); } }
      (sim.stage.guide || []).forEach(function (q) { var X = q[0] * C.SCROLL; if (X > X0 && X < X0 + C.SCROLL * look) tg.push({ X: X, y: q[1] - 4, w: 5 }); });
      tg.sort(function (a, b) { return a.X - b.X; }); var tgt = tg[0] || null;
      // 旅人が近すぎたら上へ（上り坂で遅く）、遠すぎたら下へ（下り坂で速く）。人と同じく、見えている距離と速さで決める
      var Tv = sim.T, lw = 0, lagF;
      if (!opts.noLag && Tv.active && !Tv.arrived && !(sim.flat && sim.flat.length && sim.inFlat(sim.penX()))) {
        var lag0 = sim.penX() - Tv.X; lagF = lag0 - (Tv.u - C.SCROLL * sim.f) * (opts.lagLook || K.clamp(lag0 / C.SCROLL, 0.9, 2.2));
        if (lagF < 0.62 * sim.L0) lw = -K.clamp((0.62 * sim.L0 - lagF) / (0.3 * sim.L0), 0, 1) * (lagF < 0.3 * sim.L0 ? 1.6 : 1);
        else if (lagF > 1.28 * sim.L0) lw = K.clamp((lagF - 1.28 * sim.L0) / (0.3 * sim.L0), 0, 1);
        if (sim.eraser && sim.eraser.on) { var eg = Tv.X - sim.eraser.X, ew = sim.stage.eraser.warn || [], lwT = sim.eraser.wn ? ew[sim.eraser.wn - 1] : -99; if (eg < 120) lw = Math.max(lw, K.clamp((120 - eg) / 80, 0, 1)); if (t0 - lwT < (opts.warnLook || 3.4) && lagF > 0.5 * sim.L0) lw = Math.max(lw, 0.7); }
      }
      // 綱の上の人は、越えない（遅れを直すために、ぶつかりには行かない）
      for (i = 0; i < sim.chasers.length; i++) if (sim.chasers[i].on && !sim.chasers[i].gone) lw = 0;
      var lagW = opts.lagW == null ? 4 : opts.lagW, askY = null, askW = 0, gl = [];
      // 道の切れ目: 向こう側は、こちらの端より低くして受け止める（説明の一文のとおり）
      for (i = 0; i < sim.gaps.length; i++) { var gq = sim.gaps[i]; if (gq.X1 + 120 < X0 || gq.X0 > X0 + C.SCROLL * look) continue; var ye = gq.X0 < X0 ? sim.trailAt(gq.X0 - 6) : null; gl.push({ X0: gq.X0, X1: gq.X1, y: ye == null ? dotY : ye }); }
      // お題に答える（opts.ask）。上・下の帯へ行ってとどまる、とまる、手をふる
      if (opts.ask) for (i = 0; i < sim.asks.length; i++) { var aq = sim.asks[i], dq = aq.d; if (aq.st !== 1 || aq.t < (dq.wait || 0.9) - 0.3) continue; var bq = sim.bounds(X0), bwq = (bq[1] - bq[0]) * 0.27; askW = 6;
        if (dq.kind === 'up' || (dq.kind === 'yn' && (aq.band ? aq.band < 0 : aq.y0 < (bq[0] + bq[1]) / 2))) askY = bq[0] + bwq * 0.45; else if (dq.kind === 'down' || dq.kind === 'yn') askY = bq[1] - bwq * 0.45; else if (dq.kind === 'stop') { askY = dotY; askW = 30; }
        else if (dq.kind === 'wave') { if (dq.amp) { var gu = aq.dir > 0 || (aq.dir === 0 && aq.ext - bq[0] > bq[1] - aq.ext); askY = gu ? aq.ext - dq.amp - 30 : aq.ext + dq.amp + 30; } else askY = aq.lastBand < 0 ? bq[1] - bwq * 0.45 : bq[0] + bwq * 0.45; } }
      // いま描いているがけの高さ（点のすぐうしろの、急な上りの続き）
      var CL = K.Sim.CLIMB || 99, run0 = 0, qx, qa, qb; for (qx = X0; qx > X0 - 200; qx -= 6) { qa = sim.trailAt(qx - 6); qb = sim.trailAt(qx); if (qa == null || qb == null || (qa - qb) / 6 <= CL) break; run0 += qa - qb; }
      for (var y = C.TOP; y <= C.BOT; y += 8) {
        var c = 0, yy = dotY, X = X0, chY = [], ci, yt = y, run = run0;
        for (ci = 0; ci < sim.chasers.length; ci++) chY.push(sim.chasers[ci].on ? sim.chasers[ci].y : null);
        for (var k = 1; k <= steps; k++) {
          var dt = 0.05, f = sim.zoneF(X); X += C.SCROLL * dt * f; yy += sim.flowAt(X) * dt;
          var b = sim.bounds(X), yb = yy; yy += K.clamp(K.clamp(yt, b[0], b[1]) - yy, -C.VMAX * dt, C.VMAX * dt); yy = K.clamp(yy, b[0], b[1]);
          // 消しゴムが近い時は、急な上りを作らない（登るのが遅く、追いつかれる）
          if (!opts.noCliff) { var erNear = sim.eraser && sim.eraser.on && Tv.X - sim.eraser.X < 120, lim = erNear ? 90 : 290; if (yb - yy > (erNear ? 1.2 : CL) * C.SCROLL * dt * f) { run += yb - yy; if (run > lim) c += (run - lim) * (lw < 0 && !erNear ? 8 : 40) / k; } else run = 0; }
          for (ci = 0; ci < chY.length; ci++) { var cs = sim.chasers[ci]; if (chY[ci] == null) continue; var wt = K.clamp(yy, cs.base - cs.span, cs.base + cs.span); chY[ci] += K.clamp(wt - chY[ci], -cs.v * dt, cs.v * dt); var gap = Math.abs(yy - chY[ci]); if (gap < 24) c += (24 - gap) * 400 / k; }
          var jumped = false;
          for (i = 0; i < sim.pads.length; i++) {
            var p = sim.pads[i]; if (p.done) continue;
            if (X >= p.X && X - C.SCROLL * dt < p.X) { if (opts.noPads) { } else if (sim.stage.ringAlways || p.down || opts.allPads) c += Math.abs(yy - p.yA) * 8; else if (Math.abs(yy - p.yA) < p.r + 10) c += 5000 / k; if (!opts.noPads && Math.abs(yy - p.yA) < p.r) { yy = p.yB; yt = p.yB; jumped = true; } }
          }
          if (!jumped) for (i = 0; i < sim.haz.length; i++) { var h = sim.haz[i], mg = h.dmg ? 2 : 8; if (X >= h.X0 - mg && X <= h.X1 + mg && Math.abs(yy - sim.hazY(h, X)) < h.hw + C.DOT_R + (zen ? 24 : 9)) c += (h.dmg ? 9000 : 4000) / k; }
          for (i = 0; i < tg.length && i < 2; i++) if (X >= tg[i].X && X - C.SCROLL * dt < tg[i].X) c += Math.abs(yy - tg[i].y) * tg[i].w;
          for (i = 0; i < gl.length; i++) if (X >= gl[i].X1 - 10 && X <= gl[i].X1 + 110) c += Math.max(0, gl[i].y + 34 - yy) * 5;
        }
        if (tgt && tgt.X > X) c += Math.abs(yy - tgt.y) * 0.5;
        c += Math.abs(y - dotY) * 0.02 + Math.abs(y - 320) * 0.01;
        if (lw < 0) c += -lw * lagW * Math.max(0, y - (dotY - 70)); else if (lw > 0) c += lw * lagW * Math.max(0, (dotY + 70) - y);
        if (askY != null) c += Math.abs(y - askY) * askW;
        if (c < bc) { bc = c; best = y; }
      }
      if (opts.noise && askW < 30) best += (K.hash(ctr, seed, 9) - 0.5) * 2 * opts.noise;
      // 月など: 切れ目の前は、のぼって跳ばせる
      cache = best; void t0;
      return out(sim, zen, best);
    };
    // ハートの合図（ch2hint.js）が、いま押すかの判断だけを借りる
    F.wantBeat = wantBeat; return F;
  };
})(typeof window !== 'undefined' ? window : globalThis);
