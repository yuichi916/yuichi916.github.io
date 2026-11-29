// 二章の合図（見た目だけ。遊びの決まりは sim.js）
//  ドクン = ハートの所の線に、心電図の波を刻む。旅人は自動で歩き、波をふむと弾んで跳ぶ。跳ぶかどうかは、線を描いた時に決まる
//  - 帯: 先に来る物ごとに「ここに波があれば越えられる」範囲（sim.waveZones）を、いまの線の右に赤い帯で出す。波を置けたら青い「OK」、置かずに過ぎたら灰色の「なみ なし」
//  - 影: まだ線のない所の物は、点線の影（いまの線の高さに置いた時の形）で先に見せる
//  - くぐる物: 青い帯「ここでは ドクン しない」（波があると、跳ねて当たる）
//  - ハート: 帯が近づくと赤い輪が縮み、ハートが帯に入ったら「いま！」。高い物は二重の輪で、一回目のあと「もう一回！」。ピ・ピ・ピーン
//  - ページの部品の合図 K.CH2P[id].cue(sim): { lead 秒, label [ja, en], key } / { soft: true, lead }（拍）/ { stay: true }
(function (root) {
  'use strict';
  var K = root.K, C = K.C, Hn = K.Ch2hint = {};
  var RED = '#c8341f', BLUE = '#2f5fae', LEAD = 1.5;
  function txt(ctx, s, x, y, size, o) { K.sceneText(ctx, s, x, y, size, o); }
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function stamp(ctx, x, y, s, size, col) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.05); ctx.font = size + 'px ' + ((K.FONT && K.FONT.hand) || 'sans-serif'); var w = Math.max(size * 2.2, ctx.measureText(s).width + 22), h = size + 14;
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2 + 2); ctx.lineTo(w / 2 - 1, -h / 2); ctx.lineTo(w / 2 + 2, h / 2 - 1); ctx.lineTo(-w / 2 + 1, h / 2 + 1); ctx.closePath(); ctx.fill();
    ctx.restore(); txt(ctx, s, x, y + size * 0.36, size, { col: '#fffaf0', halo: 0, rot: -0.05 });
  }
  function ringAt(ctx, x, y, r, col, w, seed) { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash([7, 5]); ctx.lineDashOffset = seed || 0; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.globalAlpha *= 0.45; ctx.setLineDash([]); ctx.lineWidth = w * 0.6; ctx.beginPath(); ctx.arc(x + 1, y - 1, r + 1.5, 0.3, 5.9); ctx.stroke(); ctx.restore(); }
  var HS = { sim: null, key: null, n: 0 };
  // 曲の拍: 面の時刻 → 拍の番号（曲が無い時は null）
  function beatOf(sim, t) { var A = K.audio, pl; if (!A || !A.planOf) return null; try { pl = A.planOf(sim.stage); } catch (e) { return null; } if (!pl) return null; return pl.at(t).map.beat(t); }
  function tick(m, v) { var A = K.audio; if (A && A.ctx && A.p) try { A.p('glock', m, 0, v, 0.3); } catch (e) {} }
  function packCues(sim) { var ph = sim.ph, c; if (!ph || !ph.cue) return []; try { c = ph.cue(sim); } catch (e) { return []; } if (!c) return []; return Array.isArray(c) ? c.filter(Boolean) : [c]; }
  // 帯の中に、一回目の波（低い）だけがあるか
  function hasLv1(sim, z) { for (var j = sim.spikes.length - 1; j >= 0; j--) { var sp = sim.spikes[j]; if (sp.X >= z.z0 - 2 && sp.X <= z.z1 + 2 && sp.lv === 1) return true; } return false; }
  // いまの合図を一つ決める（描く時とテストで同じ）
  var DC = { sim: null, t: -1, v: null };
  function decide(sim) {
    if (DC.sim === sim && DC.t === sim.tReal && DC.v) return DC.v;
    var pen = sim.penX(), zs = sim.waveZones ? sim.waveZones(420) : [], i, z, next = null, under = null, pcs = packCues(sim), best = null, soft = null, stay = null;
    for (i = 0; i < zs.length; i++) { z = zs[i];
      if (z.kind === 'under') { if (pen >= z.z0 - 60 && pen <= z.z1) under = z; continue; }
      if (z.done || z.miss || z.z1 < pen) continue; if (!next || z.z0 < next.z0) next = z; }
    for (i = 0; i < pcs.length; i++) { var c = pcs[i]; if (c.soft) { soft = c; continue; } if (c.stay) { stay = c; continue; } if (c.lead != null && c.lead <= LEAD && (!best || c.lead < best.lead)) best = c; }
    var v = { zs: zs, next: next, under: under, soft: soft, stay: stay, pack: best, now: false, again: false, lead: null, lv: 1, label: null, key: null };
    if (next) { var sp = Math.max(40, C.SCROLL * (sim.f || 1)); v.tx = next.tx != null ? next.tx : (next.z0 + next.z1) / 2; v.tLead = (v.tx - pen) / sp; v.lead = pen >= next.z0 - 110 ? 0 : (next.z0 - 110 - pen) / sp; v.lv = next.lv || 1; v.key = next; v.label = next.label || null;
      if (pen >= next.z0 - 110 && pen <= next.z1 && !(under && pen >= under.z0) && !sim.beatPend) v.now = true; }
    v.pend = !!sim.beatPend;
    if (best && (v.lead == null || best.lead < v.lead)) { v.lead = best.lead; v.lv = best.dbl ? 2 : 1; v.key = best.key || 'pack'; v.label = best.label || null; v.now = best.lead <= 0.001; v.again = false; }
    if (sim.teachHold) { v.now = true; v.lead = 0; }
    DC.sim = sim; DC.t = sim.tReal; DC.v = v; return v;
  }
  // テスト用（tests/cue_check.mjs）
  Hn.cueNow = function (sim) { var v = decide(sim); return { now: !!v.now, dbl: v.lv === 2, again: !!v.again }; };
  Hn.decide = decide;
  var FX = { sim: null, list: [], missed: {}, seen: {} };
  function fxOf(sim) { if (FX.sim !== sim) { FX.sim = sim; FX.list = []; FX.missed = {}; FX.seen = {}; } return FX; }
  Hn.onEvent = function (e, sim, S) {
    if (!sim || !sim.wave) return; var f = fxOf(sim), a = e.a || {};
    if (e.type === 'beat' && a.perfect) { f.list.push({ t: sim.tReal, k: 'perfect' }); if (K.audio && K.audio.ctx && K.audio.hit) try { K.audio.hit('heart', 0, 0.5, 1.05); } catch (x) {} }
    if (e.type === 'beat') f.list.push({ t: sim.tReal, k: a.extra ? 'extra' : (a.ok || a.pend) ? 'ok' : 'free' });
    if (e.type === 'bounce' && a.si != null && sim.spikes[a.si] && sim.spikes[a.si].z) { f.list.push({ t: sim.tReal, k: 'jump', X: sim.T.X, y: sim.T.y }); if (K.audio && K.audio.ctx && K.audio.p) try { K.audio.p('glock', 88, 0, 0.12, 0.4); } catch (x) {} }
  };
  // 物の影（まだ線のない所）: いまの線の高さに置いた時の形
  function ghost(ctx, sim, SX, z, clock) {
    var o = z.o, x = SX(z.X), y = sim.dotY + 4; if (!o || x < C.NOW_X + 8 || x > C.W + 40) return;
    var h = o.pulse ? o.h0 : o.h, w = o.w, alt = o.alt || 0; ctx.save(); ctx.globalAlpha = 0.55; ctx.strokeStyle = z.kind === 'under' ? BLUE : '#3a3448'; ctx.lineWidth = 1.8; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.rect(x, y - alt - h, w, h); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
  }
  // 金色のハート（ふち）。full = ぬりつぶし（ハートに重なった時）
  var GOLD = '#c48410';
  function heartPath(ctx, x, y, r) { ctx.beginPath(); ctx.moveTo(x, y + r * 0.9); ctx.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.75, y - r * 1.25, x, y - r * 0.45); ctx.bezierCurveTo(x + r * 0.75, y - r * 1.25, x + r * 1.5, y - r * 0.1, x, y + r * 0.9); ctx.closePath(); }
  function goldHeart(ctx, x, y, r, full, a) {
    ctx.save(); ctx.globalAlpha = a; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = Math.max(4, r * 0.55); heartPath(ctx, x, y, r); ctx.stroke(); /* 白いふち（紙の上で浮かせる） */
    if (full) { ctx.fillStyle = 'rgba(255,214,110,0.55)'; ctx.beginPath(); ctx.arc(x, y, r * 2.1, 0, 7); ctx.fill(); ctx.fillStyle = '#f2c14e'; heartPath(ctx, x, y, r); ctx.fill(); }
    else { ctx.fillStyle = 'rgba(255,248,225,0.85)'; heartPath(ctx, x, y, r); ctx.fill(); }
    ctx.strokeStyle = GOLD; ctx.lineWidth = Math.max(2.4, r * 0.26); heartPath(ctx, x, y, r); ctx.stroke(); ctx.restore();
  }
  // 合図は一つだけ: 押す所（帯）のまん中・ハートの高さに、金色のハート。紙といっしょに流れてくる。ハートに重なったら押す（二回の所は二つ）
  Hn.draw = function (ctx, sim, SX, clock) {
    if (!sim || !sim.wave || sim.ending || sim.over) return;
    var v = decide(sim), en = K.lang === 'en', i, z, pen = sim.penX(), hx = SX(pen), hy = sim.dotY, first = sim.stage && sim.stage.id === '13';
    for (i = 0; i < v.zs.length; i++) { z = v.zs[i]; if (z.kind === 'under' || z.done || z.miss || z.z1 < pen) continue;
      var zc = z.tx != null ? z.tx : (z.z0 + z.z1) / 2, x = SX(zc); if (x < hx - 40 || x > C.W + 30) continue;
      var inZ = pen >= z.z0 && pen <= z.z1, near = cl(1 - (x - hx) / 300, 0.25, 1), two = z.lv === 2, half = two && hasLv1(sim, z);
      var xs = two ? (half ? [x] : [x - 15, x + 15]) : [x];
      var bn9 = beatOf(sim, sim.stageT()), bump = bn9 == null ? 0 : Math.max(0, 1 - (bn9 - Math.floor(bn9)) * 4); /* 曲の拍の頭で、ぴょこんと */
      xs.forEach(function (xx) { goldHeart(ctx, inZ ? Math.max(xx, hx) : xx, hy - 5 * bump, 14 * (1 + 0.16 * bump), inZ, near); });
      // 一ページ目の はじめの二つだけ、字で説明
      var ck = sim.pp.cueKeys || (sim.pp.cueKeys = {}), kz = Math.round(z.z0 / 10), nTold = Object.keys(ck).length;
      if (first && (nTold < 2 || ck[kz]) && x > hx + 24) txt(ctx, two ? (en ? 'thump ×2' : 'ドクン ×2') : (en ? 'thump' : 'ドクン'), x, hy - 28, en ? 13 : 14, { col: GOLD, halo: 5 });
      if (first && inZ && nTold < 2) ck[kz] = 1;
    }
    var f = fxOf(sim), tn = sim.tReal, k9;
    // 押しそこねた（線の先が押す所を、波なしで通りすぎた）: その場で「あっ」、線の上に灰色の割れたハート（旅人がそこへ来るまで）
    for (i = 0; i < v.zs.length; i++) { z = v.zs[i]; if (z.kind === 'under' || z.done) continue; var key9 = Math.round(z.z0 / 6); if (z.miss && !f.missed[key9] && f.seen[key9]) { f.missed[key9] = { X: (z.z0 + z.z1) / 2, t: tn }; f.list.push({ t: tn, k: 'miss' }); } if (!z.miss && pen > z.z0 - 300) f.seen[key9] = 1; }
    for (k9 in f.missed) { var mm = f.missed[k9], mx = SX(mm.X), my = sim.trailAt(mm.X); if (sim.T.X > mm.X + 20 || mx < -30) { delete f.missed[k9]; continue; } if (my == null || my === Infinity) my = hy; ctx.save(); ctx.globalAlpha = 0.75; ctx.strokeStyle = '#8a8a96'; ctx.lineWidth = 2.4; ctx.setLineDash([3, 3]); heartPath(ctx, mx, my - 26, 12); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.moveTo(mx - 2, my - 36); ctx.lineTo(mx + 3, my - 28); ctx.lineTo(mx - 2, my - 20); ctx.stroke(); ctx.restore(); }
    if (v.next && v.tLead != null && v.tLead > -0.05 && v.tLead < 1.2 && !v.pend && !sim.teachHold) { var fr = cl(v.tLead / 1.2, 0, 1); ctx.save(); ctx.globalAlpha = 0.35 + 0.6 * (1 - fr); ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(hx, hy, 20 + 54 * fr, 0, 7); ctx.stroke(); ctx.restore(); }
    // 押せる間: ハートが金色に光る（目はいつもハートにある）。予約した時は、光の輪がぬりつぶし
    if (v.now || v.pend) { var pu = 0.5 + 0.5 * Math.sin(clock * 10); ctx.save(); ctx.globalAlpha = v.pend ? 0.55 : 0.45 + 0.35 * pu; ctx.strokeStyle = GOLD; ctx.lineWidth = v.pend ? 5 : 4; ctx.beginPath(); ctx.arc(hx, hy, v.pend ? 20 : 22 + 4 * pu, 0, 7); ctx.stroke(); if (v.pend) { ctx.fillStyle = 'rgba(255,214,110,0.35)'; ctx.fill(); } ctx.restore(); }
    // 予約した押す所の金色のハートは、ぬりつぶし（もう押したと分かる）
    if (v.pend && sim.beatPend) { var bx = SX(sim.beatPend.tx != null ? sim.beatPend.tx : (sim.beatPend.z0 + sim.beatPend.z1) / 2); if (bx > hx) goldHeart(ctx, bx, hy, 14, true, 1); }
    // 押した・跳んだ・押しそこねたの字（ハートのそば。0.7 秒）
    f.list = f.list.filter(function (q) { return tn - q.t < 0.8; });
    f.list.forEach(function (q) { var u = (tn - q.t) / 0.8, al = 1 - u;
      if (q.k === 'ok') { ctx.save(); ctx.globalAlpha = al; ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(hx, hy, 16 + 40 * u, 0, 7); ctx.stroke(); ctx.restore(); txt(ctx, en ? 'OK!' : 'OK！', hx + 34, hy - 30 - 18 * u, 20, { col: GOLD, halo: 6, alpha: al, rot: -0.05 }); }
      else if (q.k === 'free') { ctx.save(); ctx.globalAlpha = al * 0.6; ctx.strokeStyle = '#c86a5a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hx, hy, 14 + 26 * u, 0, 7); ctx.stroke(); ctx.restore(); }
      else if (q.k === 'perfect') txt(ctx, en ? 'Perfect!' : 'ぴったり！', hx + 40, hy + 34 + 10 * u, 18, { col: '#d04a8a', halo: 6, alpha: al, rot: -0.04 });
      else if (q.k === 'miss') txt(ctx, en ? 'oops' : 'あっ', hx + 30, hy - 28 - 12 * u, 18, { col: '#7a7a86', halo: 6, alpha: al });
      else if (q.k === 'jump') { var jx = SX(q.X); txt(ctx, en ? 'boing!' : 'ぴょーん！', jx + 10, q.y - 70 - 24 * u, 22, { col: GOLD, halo: 7, alpha: al, rot: -0.06 }); ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = 'rgba(255,214,110,0.6)'; for (var s9 = 0; s9 < 6; s9++) { var a9 = s9 / 6 * 6.28 + u; ctx.beginPath(); ctx.arc(jx + Math.cos(a9) * (14 + 30 * u), q.y - 10 + Math.sin(a9) * (8 + 16 * u), 3, 0, 7); ctx.fill(); } ctx.restore(); }
    });
    // ページの部品の合図（フレー！ など）: 同じ金色のハートを、いまの線の先の その時刻の所に
    var pc = v.pack; if (pc && pc.lead != null) { var px = hx + pc.lead * C.SCROLL * (sim.f || 1); goldHeart(ctx, Math.max(px, hx), hy, 14, pc.lead <= 0.001, 0.9); if (pc.label) txt(ctx, K.T(pc.label[0], pc.label[1]), Math.max(px, hx), hy - 22, 13, { col: GOLD, halo: 5 }); }
    heartCue(ctx, sim, SX, clock, v);
  };
  // 音の合図（ピ・ピ・ピーン）だけ。絵はハートの印にまかせる
  function heartCue(ctx, sim, SX, clock, v) {
    if (HS.sim !== sim) { HS.sim = sim; HS.key = null; HS.n = 0; HS.lastB = null; }
    if (sim.teachHold || !v.next || v.tx == null) return;
    var t = sim.stageT(), bn = beatOf(sim, t), bt = beatOf(sim, v.tx / C.SCROLL); if (bn == null || bt == null) return;
    if (HS.key !== v.next.z0) { HS.key = v.next.z0; HS.n = 0; HS.lastB = Math.floor(bn); }
    var r = bt - bn, cur = Math.floor(bn + 1e-6);
    if (cur !== HS.lastB) { HS.lastB = cur; if (r > 0.15 && r < 2.3 && HS.n < 2) { HS.n++; tick(84, 0.08); } }
    if (r <= 0.02 && HS.n < 9) { HS.n = 9; tick(91, 0.15); }
  }
})(typeof window !== 'undefined' ? window : globalThis);
