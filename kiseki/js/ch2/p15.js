// 二章 15 ページ「フラットランド」（三時間目　数学）の部品
//  決まりの芯（sim.js の stage.flat）: 点を動かした所は点線になって歩けない。止めている所だけが道になる
//  ドクン: ハートの所の線に心電図の波を刻む。旅人は自動で歩き、波をふむと弾んで跳ぶ（跳ぶかどうかは、線を描いた時に決まる）
//  このページの仕掛け（時刻は紙の秒＝点がそこを描く時刻。旅人は 2.4 秒うしろ）。波を刻む所（帯）は ch2hint.js が赤で出す
//    0〜     数直線: 道の下に目もり（原点 O と π の旗）。黒板に先生のチョークで証明が少しずつ書かれていく
//    2.0     お題「ちょっとだけ とまってて」（点を止める）
//    7.0     三角の兵隊（その場で足ぶみ）。8.4 の一人は ドクン、10.0・10.4 の二人ならびは 高い波（すばやく二回）で まとめて
//   11.2     球が紙を通りぬける（ch2fx.js の sphere）
//   12.4     コンパスのわな 1: 針が点のすぐ前にささり、鉛筆の足が円をかく。上だけが最後まであいている → 上へにげる
//   16.3     四角い商人（そろばんの壁。高い波）
//   17.0     コンパスのわな 2: こんどは下があいている
//   19.0〜24.6 y = sin x: ゆっくりなぞると、なめらかな道（なぞれたら ◎ と息）。19.8 の山の上に 円の神官が うかぶ（その下では ドクンしない）
//   27.2     角砂糖: 旅人が近づくと、ころがってくる（帯は、ころがってくる分だけ手前に出る）
//   29.0     線分さん: 道に寝ている。旅人が近づくと 起きあがる（高い波）。通りすぎると、また寝る
//   30.0〜   巨大な分度器の門: 縦に立った分度器。「中心」の穴だけが通れる
//   35.6     π さん（終わらないので、よじのぼれない＝must。ドクン）
//   37.4     「証明終わり ∎」: 黒板の ∎ が道に落ちてくる。高い波で こえて、ゴール（must）
//   ほかの物は、波をしくじっても 転ぶ・よじのぼる・はい上がる（息と ぶじ が減る）。must の二つだけは、こえないと先へ進めない
(function (root) {
  'use strict';
  var K = root.K; K.CH2P = K.CH2P || {};
  var C = K.C, SC = C.SCROLL, PI = Math.PI, TAU = PI * 2;
  var st = (K.STAGES || []).filter(function (s) { return s.id === '15'; })[0]; if (!st) return;
  function L(ja, en) { return { ja: ja, en: en }; }
  function H(a, b, c) { return K.hash(a | 0, b | 0, c | 0); }
  function TT(o) { return K.T ? K.T(o.ja, o.en) : o.ja; }
  var MATH = '"Times New Roman",Times,"Yu Mincho","MS Mincho",serif';

  // ---------- 仕掛けの数 ----------
  var SINE = { t0: 19.0, t1: 24.6, y: 330, A: 60, P: 3.2 };
  function sineY(t) { return SINE.y - SINE.A * Math.sin(TAU * (t - SINE.t0) / SINE.P); }
  // dir 1: 右 → 下 → 左 → 上 の順にかく（上が最後まであく）。dir -1: 右 → 上 → 左 → 下（下が最後まであく）
  var TRAPS = [{ t0: 12.4, dx: 60, y: 330, R: 92, dur: 1.35, dir: 1, fx: 'cmp15a' }, { t0: 17.0, dx: 60, y: 280, R: 92, dur: 1.35, dir: -1, fx: 'cmp15b' }];
  var NSEG = 24;
  var GATE = { t: 31.8, y: 240, F: 34, t0: 30.0 };
  var SOL = { a: 8.4, b: 10.0, c: 10.4 };                       // 三角の兵隊（一人と、二人ならび）
  var PRI = { t: 19.8, h: 44, w: 40, alt: 112 };                // 円の神官（sin の山の上に うかぶ）
  var PIS = { t: 35.6, h: 40, w: 30 };                          // π さん（分度器の門のあとの、平らな道）
  var ROLL = { t: 27.2, h: 46, w: 34, v: 60, go: 150 };         // 角砂糖: 旅人が go まで近づくと v でころがる
  var SEG = { t: 29.0, L: 62, w: 14, up: 130 };                 // 線分さん: 旅人が up まで近づくと起きる
  var QED = { t: 37.4, fall: 37.7 };
  function segTh(o, t) { var d = o.data || {}; if (d.up == null) return 0; var th = K.smooth((t - d.up) / 0.28) * PI / 2; if (d.pastT != null) th += K.smooth((t - d.pastT - 0.2) / 0.4) * PI / 2; return th; }

  // ---------- 帯の計算（このページの物は、帯を全部ここで作る） ----------
  // 旅人の跳び方は sim.js と同じ（1/120 秒ごと。波の台は はば 24、弾むと前へ SC*0.95 以上。空中では、遅れを戻す力で少しずつ速さが変わる）。
  // 歩いてくる速さ 100〜200、空中で向かう速さ 95〜150 のどれでも越えられる、波の位置 s（物の中心から手前へ s）の範囲 [lo, hi] を返す
  function clearsSim(Ls, s, Hh, u0, uT) {
    var G = C.G, dt = C.DT, x = -700, y = 0, vy = 0, u = u0, onG = true, used = false, bX = -s + 3, ox = [], go = [], past = [], i, k;
    for (i = 0; i < Ls.length; i++) { ox.push(Ls[i].c); go.push(false); past.push(false); }
    for (k = 0; k < 2400; k++) {
      if (!onG) u += (uT - u) * 0.45 * dt;
      x += u * dt; if (!onG) { y += vy * dt + 0.5 * G * dt * dt; vy += G * dt; if (y >= 0) { y = 0; vy = 0; onG = true; } }
      var left = 0;
      for (i = 0; i < Ls.length; i++) { var o = Ls[i]; if (!go[i] && o.v && ox[i] - x < o.dgo) go[i] = true; if (go[i]) ox[i] -= o.v * dt; if (past[i]) continue; var dx = x - ox[i]; if (dx > o.w / 2 + 8) { past[i] = true; continue; } left++; if (Math.abs(dx) > o.w / 2 + 6) continue; if (y > -o.h + 3 && y - 44 < 0) return false; }
      if (!left) return true;
      if (!used && onG && Math.abs(x - bX) <= 12) { used = true; vy = -Math.sqrt(2 * G * Hh); u = Math.max(u, SC * 0.95); onG = false; }
    }
    return false;
  }
  function zoneOf(Ls, Hh) {
    var us = [100, 125, 150, 175, 200], uts = [95, 150], lo = null, hi = null, s, j, m, ok;
    for (s = 0; s <= 400; s += 2) { ok = true; for (j = 0; j < us.length && ok; j++) for (m = 0; m < uts.length && ok; m++) ok = clearsSim(Ls, s, Hh, us[j], uts[m]); if (ok) { if (lo == null) lo = s; hi = s; } else if (lo != null) break; }
    return lo == null ? null : [lo + 2, hi - 4];
  }
  // 帯をつくる物: [名前, 時刻, 高さ, はば, 波（1 一回・2 すばやく二回）, 影（1 その物・'pair' 二人ならび・0 なし）, ほかの物 {c, h, w, v, dgo}]
  var PAIR = { w: (SOL.c - SOL.b) * SC + 26, h: 34, alt: 0 };
  var ZDEF = [['a', SOL.a, 34, 26, 1, 1], ['p', SOL.b, 34, 26, 2, 'pair', { c: (SOL.c - SOL.b) * SC, h: 34, w: 26 }], ['m', 16.3, 52, 38, 2, 1], ['r', ROLL.t, ROLL.h, ROLL.w, 1, 1], ['s', SEG.t, SEG.L, SEG.w, 2, 0], ['pi', PIS.t, PIS.h, PIS.w, 1, 1], ['q', QED.t, 64, 50, 2, 1]];
  var ZZ = null;
  function mkZones() {
    var H1 = (K.Sim && K.Sim.WAVE_H1) || 100, H2 = (K.Sim && K.Sim.WAVE_H2) || 165; ZZ = {};
    ZDEF.forEach(function (d) { var Ls = [{ c: 0, h: d[2], w: d[3] }]; if (d[0] === 'r') { Ls[0].v = ROLL.v; Ls[0].dgo = ROLL.go; } if (d[6]) Ls.push(d[6]); ZZ[d[0]] = zoneOf(Ls, d[4] === 2 ? H2 : H1); });
  }

  // ---------- ページのデータ ----------
  // relax 0.8: 点線の段で旅人が速くなりすぎて、点に追いつかないように（遅れを戻す力を強く）。しくじった時の息の減りは少し大きめ（obsHurt・missHurt）
  st.goal = 40.0; st.lag = 2.4; st.drain = 9; st.gain = 0.2; st.slope = 1.0; st.relax = 0.8; st.check = [19.4]; st.obsHurt = 0.16; st.missHurt = 0.22; st.hurt = 0.08;
  st.flat = [[2.0, 38.8]];
  st.fx = [[7.0, 'march15'], [11.2, 'sphere'], [TRAPS[0].t0, 'cmp15a'], [TRAPS[1].t0, 'cmp15b'], [SINE.t0, 'sine15'], [GATE.t0, 'gate15'], [35.8, 'qed15']];
  st.stars = [[3, 380], [5, 380], [6.9, 380], [9.0, 380], [11.2, 380], [11.9, 310], [13.5, 200], [14.6, 200], [16.9, 200], [18.0, 370],
    [19.0, 310], [19.8, 250], [21.4, 370], [23.0, 250], [24.6, 370], [25.9, 370], [27.8, 370], [29.7, 370], [30.8, 220], [31.5, 220], [32.8, 390], [34.5, 390], [36.1, 390], [38.4, 390], [39.3, 390]];
  st.haz = [];
  st.obs = [[SOL.a, 34, 26, 'tri15'], [SOL.b, 34, 26, 'tri15'], [SOL.c, 34, 26, 'tri15'], [16.3, 52, 38, 'merch15', { block: true }],
    [PRI.t, PRI.h, PRI.w, 'priest15', { alt: PRI.alt, pulse: [2.4, 0] }], [PIS.t, PIS.h, PIS.w, 'pi15', { block: true }],
    [ROLL.t, ROLL.h, ROLL.w, 'roll15'], [SEG.t, 0, SEG.w, 'seg15'], [QED.t, 64, 50, 'qed15', { block: true, fall: QED.fall }]];
  st.bounce = [];
  (function () { var g = [[12.9, 224], [13.3, 224], [13.8, 224], [14.2, 224], [17.6, 394], [18.0, 394], [24.9, 394], [25.3, 394], [32.9, 414], [33.3, 414]], t; for (t = SINE.t0 + 0.2; t <= SINE.t1 - 0.19; t += 0.4) g.push([+t.toFixed(2), Math.round(sineY(t)) + 4]); g.push([GATE.t - 0.4, GATE.y + 4], [GATE.t, GATE.y + 4], [GATE.t + 0.4, GATE.y + 4]); st.guide = g; })();
  // 返事は 右上の箱ではなく、旅人の上に出す（右上の箱が、兵隊の帯の字にかぶらないように）
  var REPLY = { yes: L('しずかな みち、すき', 'I like a quiet road.'), none: L('……ゆれてる？', '…Is it shaking?') };
  st.asks = [{ t: 2.0, kind: 'stop', q: L('てん、ちょっとだけ とまってて', 'Ten, hold still for a moment.'), yes: null, none: null }];
  st.notes = [[3.4, 128, L('1884年の本。紙の国の人には「上」が見えない', 'An 1884 book: paper people cannot see "up"'), 17, -0.02], [14.6, 456, L('コンパスの針、ささると痛い', 'Compass needles hurt'), 19, 0.03], [25.8, 128, L('角が多いほど えらい国。まるは神官', 'More corners, more rank. Circles are priests'), 17, -0.02], [32.6, 456, L('先生の分度器、大きすぎ', 'Sir, that protractor is too big'), 19, 0.03]];
  // 字幕と書き込みは 8 秒に一つしか出ないので、大事な説明だけを字幕にする（旅人のひとことは、絵の中に出す）
  st.memos = [];
  st.lines = [[0.8, 5.2, L('うごかすと、点線。止めると、道。', 'Moving leaves dots. Holding still makes a road.')], [20.2, 23.6, L('y = sin x を ゆっくり なぞると、なめらかな道。', 'Trace y = sin x slowly: a smooth road.')],
    [29.4, 31.8, L('分度器の「中心」の穴だけ、通れる。', 'Only the protractor\'s center hole lets you through.')]];
  st.diary = L('止まっている間だけ、道になった。三角の兵隊も、四角い商人も、線に刻んだ波をふんで跳びこえた。宙に浮かぶ神官の下では、じっとがまん。最後に先生が「証明終わり」と書いた。', 'It was a road only while I held still. The traveler stepped on the waves I drew and hopped the triangle soldiers and the square merchant. Under the floating priest, I held back. At the end the teacher wrote "Q.E.D."');

  // 黒板（先生のチョーク）: [書きはじめる時刻, 字]
  var BOARD = [[1.0, L('三時間目　数学 ― 平面の国', '3rd period: Math — the Plane')], [5.0, L('【証明】 三角形の 内角の和は 180°', '[Proof] A triangle\'s angles add to 180°')],
    [9.4, L('点A を通り、BC に平行な 直線 ℓ をひく', 'Draw line ℓ through A, parallel to BC')], [11.8, L('コンパスで 円をかく（よそ見しない）', 'Draw a circle with the compass (eyes front)')],
    [19.0, L('よこみち： y = sin x（数学Ⅱ）', 'Side note: y = sin x (Math II)'), 1], [22.4, L('ここ、テストに 出るぞー', 'This WILL be on the test'), 2],
    [25.6, L('平行線の錯角は等しい　∠b = ∠b′、∠c = ∠c′', 'Alternate angles: ∠b = ∠b′, ∠c = ∠c′')], [29.4, L('分度器の 中心を、頂点に あわせる', 'Put the protractor\'s center on the vertex')],
    [32.2, L('∠b′ + ∠a + ∠c′ = 180°（一直線）', '∠b′ + ∠a + ∠c′ = 180° (a straight line)')], [35.0, L('よって 内角の和は 180°　証明終わり', 'So the sum is 180°.  Q.E.D.'), 3]];

  // ---------- 道具（絵） ----------
  function pen(x, pts, col, w, seed, close) { var k, i; x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = col; for (k = 0; k < 2; k++) { x.globalAlpha *= k ? 0.55 : 1; x.lineWidth = w * (k ? 0.6 : 1); x.beginPath(); for (i = 0; i < pts.length; i++) { var px = pts[i][0] + (H(i, k + 2, seed) - 0.5) * w * 1.2, py = pts[i][1] + (H(i, k + 5, seed) - 0.5) * w * 1.2; if (i) x.lineTo(px, py); else x.moveTo(px, py); } if (close) x.closePath(); x.stroke(); } x.restore(); }
  function path(x, pts) { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); x.closePath(); }
  // 色鉛筆の斜線ぬり（形の中だけ）
  function hatch(x, pts, col, a, gap, ang, seed) {
    var i, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (i = 0; i < pts.length; i++) { x0 = Math.min(x0, pts[i][0]); x1 = Math.max(x1, pts[i][0]); y0 = Math.min(y0, pts[i][1]); y1 = Math.max(y1, pts[i][1]); }
    x.save(); path(x, pts); x.clip(); x.strokeStyle = col; x.globalAlpha *= a; x.lineWidth = 1.6; x.lineCap = 'round'; var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 3, ca = Math.cos(ang), sa = Math.sin(ang), d, n = 0;
    x.beginPath(); for (d = -R; d <= R; d += gap) { var j = (H(n++, 7, seed) - 0.5) * gap * 0.5; x.moveTo(cx + ca * -R - sa * (d + j), cy + sa * -R + ca * (d + j)); x.lineTo(cx + ca * R - sa * (d + j), cy + sa * R + ca * (d + j)); } x.stroke(); x.restore();
  }
  function fillP(x, pts, col, a) { x.save(); x.globalAlpha *= a; x.fillStyle = col; path(x, pts); x.fill(); x.restore(); }
  function txt(x, s, px, py, size, o) { if (K.sceneText) K.sceneText(x, s, px, py, size, o); }
  function ring(cx, cy, rx, ry, n, a0, a1) { var p = [], i; a0 = a0 || 0; a1 = a1 == null ? TAU : a1; for (i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; }
  function eyes(x, ex, ey, s, look) { x.fillStyle = '#2a2031'; x.beginPath(); x.ellipse(ex - s + (look || 0), ey, 1.7, 2.2, 0, 0, 7); x.ellipse(ex + s + (look || 0), ey, 1.7, 2.2, 0, 0, 7); x.fill(); }
  var INK = '#2f3a5e', GRA = '#3a3d5a';
  function aud() { return K.audio && K.audio.ctx ? K.audio : null; }

  // 見せ場の擬音（予告 → 登場 の型は showtime.js）
  if (K.show && K.show.HIT) { K.show.HIT.march15 = ['ザッ ザッ！', 'STOMP STOMP!']; K.show.HIT.cmp15a = ['グサッ！', 'STAB!']; K.show.HIT.cmp15b = ['グサッ！', 'STAB!']; K.show.HIT.gate15 = ['ドーン！', 'THOOM!']; K.show.HIT.qed15 = ['証明終わり！', 'Q.E.D.!']; }
  function idxOf(sim, kind, t) { for (var i = 0; i < sim.obs.length; i++) { var o = sim.obs[i]; if (o.kind === kind && (t == null || Math.abs(o.X - t * SC) < 2)) return i; } return -1; }

  // ---------- 部品 ----------
  K.CH2P['15'] = {
    init: function (sim) {
      var pp = sim.pp, o; pp.trap = []; pp.gate = []; pp.sn = 0; pp.sok = 0; pp.sres = -1; pp.sresT = -9; pp.say = null; pp.ang = null;
      TRAPS.forEach(function (tr, ti) { var list = [], k; for (k = 0; k < NSEG; k++) { list.push(sim.haz.length); sim.haz.push({ X0: 0, X1: 1, y0: -999, y1: -999, hw: 5, arrow: false, kind: 'cmp15', dmg: 0, ti: ti, k: k }); } pp.trap.push(list); });
      var gx = GATE.t * SC, y; for (y = GATE.y - GATE.F - 23; y > C.TOP - 40; y -= 28) { pp.gate.push(sim.haz.length); sim.haz.push({ X0: gx - 6, X1: gx + 6, y0: -999, y1: -999, hw: 15, arrow: false, kind: 'gate15', dmg: 0, yy: y }); }
      for (y = GATE.y + GATE.F + 23; y < C.BOT + 40; y += 28) { pp.gate.push(sim.haz.length); sim.haz.push({ X0: gx - 6, X1: gx + 6, y0: -999, y1: -999, hw: 15, arrow: false, kind: 'gate15', dmg: 0, yy: y }); }
      // 物は番号で覚える（しおりから戻ると、sim.obs は写しになるので）。帯はこのページで作る（zones）
      pp.zl = []; ZDEF.forEach(function (d) { var kind = { a: 'tri15', p: 'tri15', m: 'merch15', r: 'roll15', s: 'seg15', pi: 'pi15', q: 'qed15' }[d[0]], i1 = idxOf(sim, kind, d[1]), i2 = d[6] ? idxOf(sim, kind, d[1] + d[6].c / SC) : -1; if (i1 < 0) return; sim.obs[i1].noCue = true; if (i2 >= 0) sim.obs[i2].noCue = true; pp.zl.push([i1, i2, d[0], d[4], d[5]]); });
      pp.rollI = idxOf(sim, 'roll15'); pp.segI = idxOf(sim, 'seg15');
      // 決めてほしい所（must）: 「証明終わり ∎」と、終わらない π さん。ここだけは 波で こえないと 先へ進めない（ほかは、しくじっても よじのぼる・はい上がる）
      var qi = idxOf(sim, 'qed15'), pi = idxOf(sim, 'pi15'); if (qi >= 0) sim.obs[qi].must = true; if (pi >= 0) sim.obs[pi].must = true;
      if (pp.rollI >= 0) { o = sim.obs[pp.rollI]; o.v = ROLL.v; o.go = 1e9; o.data = { ph: 0 }; }
      if (pp.segI >= 0) { o = sim.obs[pp.segI]; o.data = { up: null, pastT: null }; }
    },
    step: function (sim) {
      var pp = sim.pp, t = sim.stageT(), i, k, T = sim.T;
      // コンパスのわな: 鉛筆の足が通った所から、円が「危ないもの」になる
      for (i = 0; i < TRAPS.length; i++) { var tr = TRAPS[i], p = (t - tr.t0) / tr.dur; if (p < 0) continue; var n = Math.min(NSEG, Math.floor(p * NSEG + 0.5)), cx = tr.t0 * SC + tr.dx;
        for (k = 0; k < n; k++) { var h = sim.haz[pp.trap[i][k]]; if (h.y0 > -900) continue; var a0 = tr.dir * k * TAU / NSEG, a1 = tr.dir * (k + 1) * TAU / NSEG, xa = cx + Math.cos(a0) * tr.R, ya = tr.y + Math.sin(a0) * tr.R, xb = cx + Math.cos(a1) * tr.R, yb = tr.y + Math.sin(a1) * tr.R;
          if (xa <= xb) { h.X0 = xa; h.X1 = xb; h.y0 = ya; h.y1 = yb; } else { h.X0 = xb; h.X1 = xa; h.y0 = yb; h.y1 = ya; } if (h.X1 - h.X0 < 1.6) { h.X0 -= 0.8; h.X1 += 0.8; } } }
      // 分度器の門: 落ちてきて、ささったら かたい
      if (t >= GATE.t0 + 0.35) for (i = 0; i < pp.gate.length; i++) { var gh = sim.haz[pp.gate[i]]; if (gh.y0 < -900) { gh.y0 = gh.y1 = gh.yy; } }
      // 角砂糖: 旅人が ROLL.go まで近づくと、ころがりだす（時間ではなく旅人の位置で決めるので、弾んだ時の位置関係は毎回同じ）
      if (pp.rollI >= 0) { var ro = sim.obs[pp.rollI]; if (ro.go > 1e8 && T.active && !ro.past && !ro.hit && ro.X - T.X < ROLL.go) { ro.go = t; sim.emit('roll15go', ro.X, T.y); } ro.data.ph = t > ro.go ? ro.v * (t - ro.go) / ro.w * (PI / 2) : 0; }
      // 線分さん: 旅人が SEG.up まで近づくと 起きあがる。通りすぎたら、また寝る
      if (pp.segI >= 0) { var so = sim.obs[pp.segI], sd = so.data; if (sd.up == null && T.active && !so.past && !so.hit && so.X - T.X < SEG.up) { sd.up = t; sim.emit('seg15up', so.X, T.y); } if (so.past && sd.pastT == null) sd.pastT = t; var hs = SEG.L * Math.sin(segTh(so, t)); so.h = so.past || hs < 3 ? 0 : hs; }
      // ∎ が道に落ちた
      if (!pp.qedL && t >= QED.fall) { pp.qedL = 1; sim.emit('qed15land', QED.t * SC, T.y); }
      // y = sin x を、なぞれたか（点が曲線の近くにいた割合）
      if (t >= SINE.t0 + 0.2 && t < SINE.t1) { pp.sn++; if (Math.abs(sim.dotY - sineY(t)) < 24) pp.sok++; }
      else if (t >= SINE.t1 && pp.sres < 0 && pp.sn) { var r = pp.sok / pp.sn; pp.sres = r >= 0.6 ? 2 : r >= 0.35 ? 1 : 0; pp.sresT = t; if (pp.sres === 2) sim.light = Math.min(1, sim.light + 0.15); sim.emit('sine15done', sim.penX(), sim.dotY, { r: r, res: pp.sres }); }
      // 分度器の門を通った線の角度（目もりで読む）
      if (pp.ang == null && sim.T.active && sim.T.X > GATE.t * SC + 30) { var ya2 = sim.trailAt(GATE.t * SC - 50), yb2 = sim.trailAt(GATE.t * SC + 50); if (ya2 != null && yb2 != null) pp.ang = Math.round(Math.atan2(ya2 - yb2, 100) * 180 / PI); }
    },
    // 帯（ch2hint.js と自動操作が読む）: 二人ならびは高い波でまとめて、角砂糖はころがってくる分だけ手前、線分さんは起きた時の高さで
    zones: function (sim) {
      var pp = sim.pp, out = [], i; if (!ZZ) mkZones();
      for (i = 0; i < pp.zl.length; i++) { var e = pp.zl[i], o = sim.obs[e[0]], o2 = e[1] >= 0 ? sim.obs[e[1]] : null, r = ZZ[e[2]]; if (!r || o.hit || o.past || (o2 && (o2.hit || o2.past))) continue;
        out.push({ kind: 'obs', X: o.X - o.w / 2, z0: o.X - r[1], z1: o.X - r[0], lv: e[3], o: e[4] === 'pair' ? PAIR : e[4] ? o : undefined }); }
      return out;
    },
    kinds: {
      // 三角の兵隊（二等辺三角形。とがっている。その場で足ぶみ。通りすぎたら、ふりむく）
      tri15: function (x, o, sim, t, i) {
        var h = o.h, w = o.w, ph = o.hit ? 0 : t * 9 + i * 1.7, bob = Math.abs(Math.sin(ph)) * 2.5; if (o.past) x.scale(-1, 1); x.translate(0, -bob);
        var P = [[-w / 2, 0], [w / 2, 0], [-1, -h - 4]];
        // 足（足ぶみ）
        pen(x, [[-5, 0], [-5 - Math.sin(ph) * 3, 6 + bob - Math.max(0, Math.sin(ph)) * 4]], '#5a2a28', 1.6, 610 + i); pen(x, [[5, 0], [5 + Math.sin(ph) * 3, 6 + bob - Math.max(0, -Math.sin(ph)) * 4]], '#5a2a28', 1.6, 611 + i);
        fillP(x, P, '#f6c9bf', 0.95); hatch(x, P, '#d8503c', 0.55, 3.2, -0.9, 620 + i); pen(x, P, '#7a2620', 1.7, 630 + i, true);
        // ぼうし（小さな四角）と、旗
        pen(x, [[-6, -h + 2], [3, -h - 2]], '#2f3a5e', 2.6, 640 + i); pen(x, [[w / 2 - 2, -2], [w / 2 + 2, -h - 12]], '#5a4a30', 1.4, 650 + i);
        var F = [[w / 2 + 2, -h - 12], [w / 2 + 16, -h - 8 + Math.sin(t * 7 + i) * 1.5], [w / 2 + 2, -h - 4]]; fillP(x, F, '#f2cf3e', 0.95); pen(x, F, '#8a6a10', 1, 660 + i, true);
        eyes(x, -3, -h * 0.42, 3.6, -1.5); pen(x, ring(-3, -h * 0.25, 2.4, 2.8, 8), '#5a1a10', 1.1, 670 + i);
      },
      // 円の神官（宙に うかぶ。ふくらんだり しぼんだり。まるい人は いちばん えらい。下で弾むと、頭を ぶつける）
      priest15: function (x, o, sim, t, i) {
        // 当たりの大きさ（o.h）は脈打つが、絵は小さくなりすぎないように（半径 12〜22）
        var alt = o.alt || 0, rr = (o.h0 || PRI.h) / 2 * (0.55 + 0.45 * K.clamp(o.h / (o.h0 || PRI.h), 0, 1)), fl = Math.sin(t * 2.2 + i) * 3;
        x.save(); x.globalAlpha *= 0.22; x.fillStyle = '#5a4a20'; x.beginPath(); x.ellipse(0, -1, rr * 0.9 + 6, 3.5, 0, 0, 7); x.fill(); x.restore();
        x.save(); x.globalAlpha *= 0.45; x.setLineDash([3, 5]); pen(x, [[0, -4], [0, -alt + fl + 2]], '#b8962a', 1, 700 + i); x.setLineDash([]); x.restore();
        x.translate(0, -alt + fl);
        var P = ring(0, -rr, rr, rr, 24); fillP(x, P, '#fff1c4', 0.95); hatch(x, P, '#f2b93e', 0.5, 3.4, 0.7, 700 + i); pen(x, P, '#7a5a1a', 1.8, 710 + i, true);
        pen(x, ring(0, -rr * 2 - 5, Math.max(5, rr * 0.6), 2.6, 16), '#d9a520', 1.8, 720 + i, true);
        if (rr > 9) { pen(x, ring(-rr * 0.3, -rr * 1.1, 2.4, 1.4, 6, PI, TAU), '#2a2031', 1.2, 730 + i); pen(x, ring(rr * 0.3, -rr * 1.1, 2.4, 1.4, 6, PI, TAU), '#2a2031', 1.2, 731 + i); pen(x, ring(0, -rr * 0.78, rr * 0.22, rr * 0.12, 6, 0.3, PI - 0.3), '#5a3a1a', 1.2, 732 + i);
          x.fillStyle = 'rgba(240,120,120,0.45)'; x.beginPath(); x.arc(-rr * 0.55, -rr * 0.86, 2.6, 0, 7); x.arc(rr * 0.55, -rr * 0.86, 2.6, 0, 7); x.fill(); }
      },
      // π さん（円周率。ずっと 数字を つぶやいている）
      pi15: function (x, o, sim, t, i) {
        var h = o.h, w = o.w, sw = o.hit ? 0 : Math.sin(t * 3 + i) * 1.5;
        pen(x, [[-w * 0.22, -h + 7], [-w * 0.23, -h * 0.5], [-w * 0.28, -3], [-w * 0.42, 0]], '#7a2a4a', 4, 870 + i);
        pen(x, [[w * 0.2, -h + 7], [w * 0.21, -h * 0.45], [w * 0.25, -6], [w * 0.4, -3], [w * 0.5, -9]], '#7a2a4a', 4, 871 + i);
        var B = [[-w / 2 - 3, -h + 9 + sw], [-w * 0.2, -h + 2], [w * 0.2, -h + 1], [w / 2 + 3, -h + 5 - sw]];
        x.save(); x.globalAlpha *= 0.85; pen(x, B, '#f39abb', 10, 872 + i); x.restore(); pen(x, B, '#7a2a4a', 2, 873 + i);
        x.fillStyle = '#2a2031'; x.beginPath(); x.arc(-5, -h + 5, 1.6, 0, 7); x.arc(5, -h + 4.5, 1.6, 0, 7); x.fill();
        pen(x, ring(0, -h + 14, 3, 1.8, 6, 0.3, PI - 0.3), '#5a1a30', 1.1, 874 + i);
      },
      // 四角い商人（そろばんと ねじりはちまき。跳ばないと 通れない）
      merch15: function (x, o, sim, t, i) {
        var w = o.w, h = o.h, P = [[-w / 2, 0], [w / 2, 0], [w / 2, -h], [-w / 2, -h]]; fillP(x, P, '#cfe6f6', 0.95); hatch(x, P, '#4a90c8', 0.45, 3.4, -0.8, 740 + i); pen(x, P, '#25406a', 2, 750 + i, true);
        // ねじりはちまき
        pen(x, [[-w / 2, -h + 9], [w / 2, -h + 7]], '#e0567e', 3.2, 760 + i); pen(x, [[w / 2, -h + 8], [w / 2 + 9, -h + 2], [w / 2 + 7, -h + 13]], '#e0567e', 2, 761 + i);
        eyes(x, -4, -h * 0.62, 4.2, -1.2); pen(x, ring(-4, -h * 0.47, 5, 2.4, 8, 0.2, PI - 0.2), '#25406a', 1.3, 762 + i);
        // そろばん
        var by = -h * 0.24; pen(x, [[-w / 2 - 6, by - 8], [w / 2 + 2, by - 8], [w / 2 + 2, by + 6], [-w / 2 - 6, by + 6]], '#6a4630', 1.8, 763 + i, true); pen(x, [[-w / 2 - 6, by - 3], [w / 2 + 2, by - 3]], '#6a4630', 1, 764 + i);
        x.fillStyle = '#8a5a3a'; for (var k = 0; k < 6; k++) { var bx = -w / 2 - 2 + k * 7; x.beginPath(); x.ellipse(bx, by - 5.5, 2.6, 1.8, 0, 0, 7); x.ellipse(bx + (k % 2 ? 2 : 0), by + 2, 2.6, 1.8, 0, 0, 7); x.fill(); }
        // 看板「角砂糖」
        pen(x, [[w / 2 + 6, 0], [w / 2 + 6, -h - 16]], '#5a4a30', 1.4, 765 + i); var S = [[w / 2 - 2, -h - 30], [w / 2 + 30, -h - 30], [w / 2 + 30, -h - 14], [w / 2 - 2, -h - 14]]; fillP(x, S, '#fbf8ee', 1); pen(x, S, '#5a4a30', 1.2, 766 + i, true);
        txt(x, K.T('角砂糖', 'SUGAR'), w / 2 + 14, -h - 22, 11, { col: '#5a3a1a', halo: 0 });
      },
      // 線分さん（道に寝ている。旅人が近づくと 起きる。立つと高い）
      seg15: function (x, o, sim, t, i) {
        var th = segTh(o, t), Lh = SEG.L, c = Math.cos(th), s = Math.sin(th), a = [-(Lh / 2) * c, 0], b = [(Lh / 2) * c, -Lh * s];
        if (c < 0) { a = [(Lh / 2) * -c, 0]; b = [-(Lh / 2) * -c, -Lh * s]; }
        pen(x, [a, b], '#3a3448', 6, 780 + i); pen(x, [a, b], '#f39abb', 2.6, 781 + i);
        var hx = b[0], hy = b[1]; pen(x, [[hx - 5, hy - 2], [hx - 9, hy - 7], [hx - 2, hy - 5]], '#e0567e', 1.6, 782 + i, true); pen(x, [[hx + 5, hy - 2], [hx + 9, hy - 7], [hx + 2, hy - 5]], '#e0567e', 1.6, 783 + i, true);
        if (s > 0.7) { eyes(x, hx, hy + 8, 3, -1); txt(x, K.T('おきた！', 'up!'), hx + 12, hy - 18, 13, { col: '#c8341f', halo: 4 }); }
        else { pen(x, [[hx - 5, hy + 6], [hx - 2, hy + 7]], '#2a2031', 1.2, 784 + i); pen(x, [[hx + 2, hy + 7], [hx + 5, hy + 6]], '#2a2031', 1.2, 785 + i); txt(x, 'z z', hx + 4, hy - 14 - 3 * Math.sin(t * 3), 12, { col: '#5a6a9a', halo: 3 }); }
      },
      // 角砂糖（商人の売り物。旅人が近づくと、ころがってくる）
      roll15: function (x, o, sim, t, i) {
        var s = o.w, ph = o.data ? o.data.ph : 0, q = ((ph % (PI / 2)) + PI / 2) % (PI / 2), hh = s / 2 * (Math.abs(Math.cos(q)) + Math.abs(Math.sin(q)));
        if (o.go > 1e8 && !o.past && !o.hit) { x.save(); x.globalAlpha *= 0.55 + 0.35 * Math.sin(t * 8); pen(x, [[-s / 2 - 8, -s / 2], [-s / 2 - 30, -s / 2], [-s / 2 - 23, -s / 2 - 6], [-s / 2 - 30, -s / 2], [-s / 2 - 23, -s / 2 + 6]], '#5a6a80', 1.8, 815 + i); x.restore(); }
        x.save(); x.translate(0, -hh); x.rotate(-ph);
        var P = [[-s / 2, -s / 2], [s / 2, -s / 2], [s / 2, s / 2], [-s / 2, s / 2]]; fillP(x, P, '#ffffff', 1); hatch(x, P, '#b8c8d8', 0.6, 4, 0.8, 800 + i); pen(x, P, '#5a6a80', 1.8, 810 + i, true);
        x.fillStyle = 'rgba(160,180,200,0.7)'; for (var k = 0; k < 7; k++) { x.beginPath(); x.arc((H(k, 1, 820) - 0.5) * s * 0.8, (H(k, 2, 820) - 0.5) * s * 0.8, 1.2, 0, 7); x.fill(); }
        x.restore(); eyes(x, -4, -hh - 2, 3.4, -1.5); pen(x, ring(-4, -hh + 5, 3, 2, 6, 0.3, PI - 0.3), '#3a3448', 1.1, 821 + i);
        txt(x, K.T('ころころ', 'roll'), 0, -hh * 2 - 12, 11, { col: '#5a6a80', halo: 3 });
      },
      // 証明終わり の ∎（黒板から落ちてくる。高い波で）
      qed15: function (x, o, sim, t, i) {
        var on = sim.obsOn(o), w = o.w, h = o.h, lead = o.fall - t, dy = 0;
        if (!on) { if (lead > 1.0) return; var sh = 1 - lead / 1.0; x.save(); x.globalAlpha *= 0.3 * sh; x.fillStyle = '#23232d'; x.beginPath(); x.ellipse(0, 0, w * 0.7 * sh, 6 * sh, 0, 0, 7); x.fill(); x.restore(); if (lead > 0.4) return; dy = -560 * (lead / 0.4) * (lead / 0.4); }
        x.translate(0, dy); var P = [[-w / 2, 0], [w / 2, 0], [w / 2, -h], [-w / 2, -h]]; fillP(x, P, '#23232d', 1); hatch(x, P, '#5a5a70', 0.5, 3, -0.9, 840 + i); pen(x, P, '#101018', 2.2, 850 + i, true);
        pen(x, [[-w / 2 + 5, -h + 5], [w / 2 - 5, -h + 5], [w / 2 - 5, -5]], 'rgba(255,255,255,0.35)', 1.2, 851 + i);
        txt(x, 'Q.E.D.', 0, -h / 2, 12, { col: '#f4f1e6', halo: 0, font: MATH });
        if (on && t - o.fall < 0.35) { x.save(); x.globalAlpha *= 1 - (t - o.fall) / 0.35; x.strokeStyle = '#3a3448'; x.lineWidth = 1.6; for (var k = 0; k < 6; k++) { var an = -PI + k * 0.63; x.beginPath(); x.moveTo(Math.cos(an) * (w * 0.5), Math.sin(an) * 4); x.lineTo(Math.cos(an) * (w * 0.5 + 18), Math.sin(an) * 10 - 4); x.stroke(); } x.restore(); }
      }
    },
    line: function (ctx, sim, SX, clock) {
      var t = sim.stageT(), cam = sim.penX(), pp = sim.pp, i, k, x, y;
      // 数直線: 道の下に 1 秒ごとの目もり。原点 O と π
      ctx.save();
      var k0 = Math.max(0, Math.floor((cam - C.NOW_X - 20) / SC)), k1 = Math.floor(cam / SC);
      for (k = k0; k <= k1; k++) { var X = k * SC; y = sim.trailAt(X); if (y == null) continue; x = SX(X); pen(ctx, [[x, y - 5], [x, y + 6]], 'rgba(58,61,90,0.7)', 1.3, 900 + k); var nv = k - 2; txt(ctx, nv === 0 ? 'O' : String(nv), x, y + 17, nv === 0 ? 13 : 11, { col: nv === 0 ? '#c8341f' : 'rgba(58,61,90,0.75)', halo: 3, font: MATH }); }
      var XP = (2 + PI) * SC; y = sim.trailAt(XP); if (y != null && SX(XP) > -20 && SX(XP) < C.W) { x = SX(XP); pen(ctx, [[x, y], [x, y - 30]], '#7a3a30', 1.3, 905); var Fp = [[x, y - 30], [x + 18, y - 25], [x, y - 20]]; fillP(ctx, Fp, '#e0567e', 0.9); pen(ctx, Fp, '#7a1a30', 1, 906, true); txt(ctx, 'π', x + 9, y - 37, 14, { col: '#c8341f', halo: 3, font: MATH }); }
      ctx.restore();
      // 長い点線のすきま（旅人がまだ来ていない所）には、青えんぴつで「ぴょん」（旅人は、自分で小さく跳ぶ）
      var T = sim.T; if (T.active) for (i = 0; i < sim.fholes.length; i++) { var fh = sim.fholes[i]; if (fh[1] - fh[0] < 46 || fh[1] < T.X || fh === sim.fRun) continue; var hx0 = SX(fh[0]), hx1 = SX(fh[1]); if (hx1 < -20 || hx0 > C.W) continue; var hy = Math.min(sim.trailAt(fh[0]) || 300, sim.trailAt(fh[1]) || 300) - 22, mx = (hx0 + hx1) / 2;
        ctx.save(); ctx.globalAlpha = 0.75; pen(ctx, ring(mx, hy + 12, (hx1 - hx0) / 2 + 4, 12, 12, PI * 1.08, PI * 1.92), '#4a7ab0', 1.4, 910 + i); txt(ctx, K.T('ぴょん', 'hop'), mx, hy - 6, 11, { col: '#4a7ab0', halo: 4 }); ctx.restore(); }
      // 決めてほしい物（must）: 前は上に「よじのぼれない！」と出していた（いまは出さない）
      for (i = 0; i < sim.obs.length; i++) { var mo = sim.obs[i]; if (!mo.must || mo.past || mo.hit) continue; var mx2 = SX(sim.obsX(mo)), my2 = sim.trailAt(sim.obsX(mo)); if (my2 == null && mx2 > C.NOW_X + 8) my2 = sim.dotY + 4; if (my2 == null || mx2 < -40 || mx2 > C.W + 60) continue;
        /* 「よじのぼれない！」は外した（11/29 夜: 一発の失敗をやめ、よじのぼれるようにした） */ }
      // 線分さん: 起きると この高さ（点線の影）。まだ線のない所では、いまの点の高さに
      if (pp.segI >= 0) { var so = sim.obs[pp.segI]; if (so.data && so.data.up == null && !so.past && !so.hit) { var sx2 = SX(so.X), sy2 = sim.trailAt(so.X); if (sy2 == null && sx2 > C.NOW_X + 8) sy2 = sim.dotY + 4; if (sy2 != null && sx2 > -20 && sx2 < C.W + 20) {
        ctx.save(); ctx.globalAlpha = 0.6; ctx.setLineDash([4, 4]); ctx.strokeStyle = '#3a3448'; ctx.lineWidth = 1.8; ctx.strokeRect(sx2 - SEG.w / 2, sy2 - SEG.L, SEG.w, SEG.L); ctx.setLineDash([]); ctx.restore();
        txt(ctx, K.T('おきると この高さ', 'stands this tall'), sx2, sy2 - SEG.L - 12, 11, { col: '#5a6a9a', halo: 4 }); } } }
      // コンパスでかいた円（かいた所だけ。ふとい鉛筆）
      for (i = 0; i < TRAPS.length; i++) { var tr = TRAPS[i], p = K.clamp((t - tr.t0) / tr.dur, 0, 1); if (p <= 0) continue; var cx = SX(tr.t0 * SC + tr.dx); if (cx < -tr.R - 40 || cx > C.W + tr.R + 40) continue;
        var pts = [], n = Math.max(2, Math.ceil(p * 48)); for (k = 0; k <= n; k++) { var a = tr.dir * (k / 48) * TAU * (p * 48 / n); pts.push([cx + Math.cos(a) * tr.R, tr.y + Math.sin(a) * tr.R]); }
        ctx.save(); pen(ctx, pts, '#2c2f4a', 3.4, 920 + i); ctx.globalAlpha = 0.25; pen(ctx, pts, '#7fc0ea', 7, 921 + i); ctx.restore();
        // 針のあな
        ctx.fillStyle = '#2c2f4a'; ctx.beginPath(); ctx.arc(cx, tr.y, 2.4, 0, 7); ctx.fill(); pen(ctx, ring(cx, tr.y, 6, 6, 10), 'rgba(44,47,74,0.6)', 1, 925 + i, true);
        // あいている所へ、にげろの矢印（かき終わるまで）
        if (p < 1 && p > 0.05) { var oy = tr.dir > 0 ? tr.y - tr.R - 30 : tr.y + tr.R + 30, bl = 0.6 + 0.4 * Math.sin(clock * 12); ctx.save(); ctx.globalAlpha = bl; pen(ctx, tr.dir > 0 ? [[cx - 12, oy + 12], [cx, oy], [cx + 12, oy + 12]] : [[cx - 12, oy - 12], [cx, oy], [cx + 12, oy - 12]], '#c8341f', 3, 926 + i); txt(ctx, K.T('にげて！', 'OUT!'), cx + 42, oy, 15, { col: '#c8341f', halo: 5 }); ctx.restore(); }
      }
      // y = sin x（先生の黄色いチョークの曲線と、軸と、目もり）
      if (t > SINE.t0 - 1.6 && t < SINE.t1 + 4) {
        var ta = Math.max(SINE.t0, (cam - C.NOW_X) / SC), tb = Math.min(SINE.t1, (cam + 300) / SC), drawn = SINE.t0 + K.clamp((t - SINE.t0 + 1.6) / 1.4, 0, 1) * (SINE.t1 - SINE.t0);
        tb = Math.min(tb, drawn);
        if (tb > ta) { var sp = []; for (var u = ta; u <= tb + 1e-6; u += 0.05) sp.push([SX(u * SC), sineY(u)]); ctx.save(); ctx.globalAlpha = 0.9; ctx.setLineDash([10, 6]); pen(ctx, sp, '#e0a81a', 3, 940); ctx.setLineDash([]); ctx.globalAlpha = 0.35; pen(ctx, sp, '#f2cf3e', 9, 941); ctx.restore();
          var ax0 = SX(ta * SC), ax1 = SX(tb * SC); ctx.save(); ctx.globalAlpha = 0.45; pen(ctx, [[ax0, SINE.y], [ax1, SINE.y]], '#5a6a7a', 1.2, 942); ctx.restore();
          var labs = ['π/2', 'π', '3π/2', '2π', '5π/2', '3π', '7π/2', '4π']; for (k = 1; k <= 8; k++) { var tk = SINE.t0 + k * SINE.P / 4; if (tk < ta || tk > tb) continue; x = SX(tk * SC); pen(ctx, [[x, SINE.y - 4], [x, SINE.y + 4]], '#5a6a7a', 1.2, 943 + k); txt(ctx, labs[k - 1], x, SINE.y + 16, 11, { col: 'rgba(90,106,122,0.9)', halo: 3, font: MATH }); }
          if (SINE.t0 * SC > cam - C.NOW_X - 40) { x = SX(SINE.t0 * SC); txt(ctx, 'y = sin x', x + 20, SINE.y - SINE.A - 34, 22, { col: '#c8901a', halo: 6, font: MATH, rot: -0.04 }); } }
      }
      // 巨大な分度器の門（縦に立った分度器。まっすぐな辺がかべで、中心だけ あいている）
      var gx = SX(GATE.t * SC); if (t > GATE.t0 - 1.2 && gx > -260 && gx < C.W + 40) drawGate(ctx, sim, gx, t, clock);
    },
    back: function (ctx, sim, SX, clock) {
      var t = sim.stageT(), T = sim.T, i; if (!T.active) return;
      // 住人の ひとこと（旅人が近くに来たら）
      for (i = 0; i < sim.obs.length; i++) { var o = sim.obs[i], X = sim.obsX(o), x = SX(X), d = X - T.X; if (x < -40 || x > C.W + 40 || !sim.obsOn(o)) continue; var gy = sim.g(X); if (gy == null || gy === Infinity) gy = sim.trailAt(X); if (gy == null) continue; var s = null, col = '#3a3448', top = gy - Math.max(o.h, 30) - (o.alt || 0) - 40;
        if (o.kind === 'tri15' && !o.past && d < 260 && d > 30 && i === firstTri(sim)) s = K.T('イチ、ニ、サン、カク！', 'One, two, TRI-angle!');
        else if (o.kind === 'priest15' && d < 300 && d > -60) { s = K.T('まるく おさめましょう', 'Let\'s keep things well-rounded.'); top = gy - (o.alt || 0) - PRI.h - 24; }
        else if (o.kind === 'pi15' && d < 280 && d > -40 && !o.past) { s = K.T('3.14159265…… ぼくは おわらない', '3.14159265… I never end.'); top = gy - o.h - 70; }
        else if (o.kind === 'merch15' && d < 240 && d > -30 && !o.past) { s = K.T('まいど！ 角砂糖 いかが？', 'Sugar cubes! Get your cubes!'); top -= 18; }
        else if (o.kind === 'seg15' && d < 260 && d > -40) { var sth = segTh(o, t); s = sth > 0.5 && sth < 2.6 ? K.T('正面から見ると、点です', 'Seen head-on, I\'m just a dot.') : o.data && o.data.up == null ? K.T('……すやすや', '…zzz') : null; top = gy - SEG.L - 36; }
        else if (o.kind === 'roll15' && d < 280 && d > 0 && o.go < 1e8) { s = K.T('まてー！ 売り物ー！', 'Hey! Come back, merchandise!'); col = '#25406a'; }
        if (s) txt(ctx, s, x + 6, top, 12, { col: col, halo: 5, rot: -0.03 }); }
      // 通りすぎた後の ひとこと
      var sy = sim.pp.say, sd = sy ? sy.d || 1.6 : 0; if (sy && sim.tReal - sy.t < sd) { var sx = SX(sy.X); if (sx > -60) txt(ctx, K.T(sy.s.ja, sy.s.en), sx - 20, sy.y - 96, 13, { col: '#5a3a3a', halo: 5, alpha: K.clamp((sd - (sim.tReal - sy.t)) / 0.4, 0, 1) }); }
    },
    front: function (ctx, sim, SX, clock) {
      var t = sim.stageT(), i;
      // コンパス（大きな道具。針は点のすぐ前に ささり、鉛筆の足が まわる）
      for (i = 0; i < TRAPS.length; i++) { var tr = TRAPS[i], u = t - tr.t0; if (u < -0.6 || u > tr.dur + 0.8) continue; drawCompass(ctx, sim, SX, tr, u, i); }
      // y = sin x を なぞれたか（先生の赤チョーク）
      var pp = sim.pp; if (pp.sres > 0 && t - pp.sresT < 2.6) { var ka = K.clamp((t - pp.sresT) / 0.2, 0, 1) * K.clamp((2.6 - (t - pp.sresT)) / 0.5, 0, 1); ctx.save(); ctx.globalAlpha = ka; var cx = 560, cy = 150;
        if (pp.sres === 2) { pen(ctx, ring(cx, cy, 46, 38, 30, -1.2, TAU - 1.0), '#d8402c', 4, 960); pen(ctx, ring(cx, cy, 34, 27, 26, -0.9, TAU - 0.6), '#d8402c', 3, 961); txt(ctx, K.T('よくできました', 'Well done!'), cx, cy + 62, 22, { col: '#d8402c', halo: 7, rot: -0.04 }); txt(ctx, K.T('息 ＋', 'breath +'), cx + 86, cy - 30, 16, { col: '#2f6a9a', halo: 5 }); }
        else { pen(ctx, [[cx - 34, cy + 26], [cx, cy - 30], [cx + 34, cy + 26], [cx - 34, cy + 26]], '#d8402c', 3.4, 962); txt(ctx, K.T('おしい', 'Close!'), cx, cy + 54, 20, { col: '#d8402c', halo: 6 }); }
        ctx.restore(); }
      // 分度器が読んだ、線の角度
      if (pp.ang != null && sim.T.X < GATE.t * SC + 520) { var gx = SX(GATE.t * SC); if (gx > -80) { var aa = K.clamp((sim.T.X - GATE.t * SC - 30) / 60, 0, 1), av = Math.abs(pp.ang); txt(ctx, '∠ = ' + av + '°' + (av < 3 ? K.T('（まっすぐ）', ' (straight)') : ''), gx + 170, GATE.y - 40, 22, { col: '#2f6a9a', halo: 6, alpha: aa, font: MATH }); } }
      drawBoard(ctx, sim, clock);
    },
    onEvent: function (e, sim, S) {
      var A = aud(), pp = sim.pp;
      if (e.type === 'obsPass' && e.a) { var w = { tri15: L('とがってて、すみません', 'Sorry for being pointy.'), merch15: L('まいどあり〜', 'Thank you, come again!'), seg15: L('……おやすみ', '…Good night.'), qed15: L('証明、おわり！', 'Proof complete!'), priest15: L('まるく、おさまりました', 'All rounded off.'), pi15: L('……まだ つづきます', '…and it goes on.'), roll15: L('ころころ〜', 'Roll, roll…') }[e.a.kind]; if (w) pp.say = { s: w, X: sim.T.X + 30, y: sim.T.y, t: sim.tReal }; }
      if (e.type === 'reply' && e.a) pp.say = { s: e.a.ok ? REPLY.yes : REPLY.none, X: sim.T.X + 30, y: sim.T.y - 26, t: sim.tReal, d: 2.0 };
      if (e.type === 'obsHit' && e.a && e.a.kind === 'tri15') pp.say = { s: L('あっ、ささりました？', 'Oops, did I poke you?'), X: sim.T.X + 30, y: sim.T.y, t: sim.tReal };
      if (e.type === 'obsHit' && e.a && e.a.kind === 'priest15') pp.say = { s: L('あたまが たかい！', 'Mind your head!'), X: sim.T.X + 30, y: sim.T.y, t: sim.tReal };
      if (K.moves && K.moves.say) { var sy = { march15: L('さんかくの へいたいさん！', 'Triangle soldiers!'), sine15: L('なみなみの みち！', 'A wavy road!'), gate15: L('まんなかの あなを とおって！', 'Through the hole in the middle!'), cmp15a: L('わっ、まるで かこまれる！', 'A circle is closing in!'), qed15: L('しかくが おちてくる！', 'A square is falling!'), seg15up: L('わっ、たった！', 'Whoa, he stood up!'), roll15go: L('ころがってきた！', 'It\'s rolling at me!') }[e.type]; if (sy) K.moves.say(sim, K.T(sy.ja, sy.en)); }
      if (S && e.type === 'qed15land') S.shake = Math.max(S.shake || 0, 0.4);
      if (S && e.type === 'seg15up' && S.burst) S.burst(e.X, sim.trailAt(e.X) || 300, 6, { col: '#f39abb', kind: 'pstar', sp: 90, life: 0.5, r: 2.4 });
      if (!A) return;
      if (e.type === 'march15') { for (var k = 0; k < 6; k++) A.sx('thudS', { v: 0.18, rate: 1.2, at: k * 0.33 }); }
      if (e.type === 'cmp15a' || e.type === 'cmp15b') { A.sx('thudL', { v: 0.32, rate: 1.3 }); A.sx('pencilD', { v: 0.32, rate: 1.1, at: 0.1 }); A.hit('woodL', 0, 0.3); }
      if (e.type === 'sine15') A.sx('squeak', { v: 0.18 });
      if (e.type === 'sine15done' && e.a && e.a.res === 2) { A.p('glock', 76, 0, 0.32, 1); A.p('glock', 79, 0.12, 0.32, 1); A.p('glock', 84, 0.24, 0.36, 1.4); }
      if (e.type === 'gate15') { A.sx('whooshL', { v: 0.3 }); A.sx('thudL', { v: 0.5, at: 0.34, rate: 0.8 }); A.hit('timp', 0.34, 0.4); }
      if (e.type === 'qed15') { A.sx('squeak', { v: 0.2 }); A.hit('gong', 0.2, 0.25); }
      if (e.type === 'qed15land') { A.sx('thudL', { v: 0.5, rate: 0.9 }); A.hit('timp', 0, 0.3); }
      if (e.type === 'seg15up') { A.sx('swish', { v: 0.3, rate: 1.3 }); A.p('xylo', 79, 0.05, 0.22, 0.5); }
      if (e.type === 'roll15go') A.sx('roll', { d: 1.2, v: 0.22, a: 0.05, r: 0.4 });
      if (e.type === 'obsPass' && e.a && e.a.kind === 'merch15') A.p('xylo', 72, 0, 0.2, 0.6);
    }
  };
  function firstTri(sim) { for (var i = 0; i < sim.obs.length; i++) { var o = sim.obs[i]; if (o.kind === 'tri15' && !o.past && !o.hit) return i; } return -1; }

  // ---------- 大きな絵 ----------
  function drawCompass(ctx, sim, SX, tr, u, i) {
    var cx = SX(tr.t0 * SC + tr.dx), cy = tr.y, p = K.clamp(u / tr.dur, 0, 1), drop = u < 0 ? K.smooth(1 + u / 0.6) : 1, lift = u > tr.dur ? K.smooth((u - tr.dur) / 0.8) : 0;
    var hy = cy - 250 - (1 - drop) * 260 - lift * 300, hx = cx, a = tr.dir * p * TAU, px = cx + Math.cos(a) * tr.R, py = cy + Math.sin(a) * tr.R, ny = cy - (1 - drop) * 260 - lift * 300;
    if (u < 0) { px = cx + tr.R; py = cy - (1 - drop) * 260; }
    ctx.save(); ctx.globalAlpha = 1 - lift;
    // 影（針の先）
    if (u < 0) { ctx.save(); ctx.globalAlpha = 0.25 * drop; ctx.fillStyle = '#2a2a36'; ctx.beginPath(); ctx.ellipse(cx, cy + 2, 10 * drop + 2, 3, 0, 0, 7); ctx.fill(); ctx.restore(); }
    // 足（金属の灰色。針の足と、鉛筆の足）
    var legA = [[hx - 5, hy + 10], [cx - 1.5, ny - 8], [cx + 1.5, ny - 8], [hx + 5, hy + 10]], legB = [[hx - 5, hy + 10], [px - 3, py - 26], [px + 3, py - 26], [hx + 5, hy + 10]];
    fillP(ctx, legA, '#c9ced8', 0.95); hatch(ctx, legA, '#6a7080', 0.5, 2.6, 1.3, 980 + i); pen(ctx, legA, '#3a3c48', 1.6, 981 + i, true); pen(ctx, [[cx - 1.5, ny - 8], [cx, ny + 2], [cx + 1.5, ny - 8]], '#2a2a36', 1.4, 982 + i);
    fillP(ctx, legB, '#c9ced8', 0.95); hatch(ctx, legB, '#6a7080', 0.5, 2.6, 1.3, 983 + i); pen(ctx, legB, '#3a3c48', 1.6, 984 + i, true);
    // 鉛筆（黄色い軸と、けずった先）
    var dx = px - hx, dy = py - hy, dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl, nx = -uy, ny2 = ux, b0 = [px - ux * 26, py - uy * 26], b1 = [px - ux * 8, py - uy * 8];
    var Pc = [[b0[0] + nx * 4, b0[1] + ny2 * 4], [b1[0] + nx * 4, b1[1] + ny2 * 4], [px, py], [b1[0] - nx * 4, b1[1] - ny2 * 4], [b0[0] - nx * 4, b0[1] - ny2 * 4]];
    fillP(ctx, Pc, '#f2cf3e', 1); pen(ctx, Pc, '#8a6a10', 1.3, 985 + i, true); pen(ctx, [[b1[0] + nx * 4, b1[1] + ny2 * 4], [px, py], [b1[0] - nx * 4, b1[1] - ny2 * 4]], '#e6c595', 2, 986 + i);
    // つまみ
    pen(ctx, [[hx - 4, hy + 8], [hx - 4, hy - 18], [hx + 4, hy - 18], [hx + 4, hy + 8]], '#3a3c48', 1.8, 987 + i, true); fillP(ctx, ring(hx, hy + 8, 8, 8, 14), '#8a90a0', 1); pen(ctx, ring(hx, hy + 8, 8, 8, 14), '#2a2a36', 1.4, 988 + i, true);
    ctx.restore();
  }
  function drawGate(ctx, sim, gx, t, clock) {
    var k = K.clamp((t - (GATE.t0 - 0.2)) / 0.55, 0, 1), dy = -620 * (1 - k) * (1 - k), cy = GATE.y + dy, R = 250, i, F = GATE.F;
    if (t < GATE.t0 - 0.2) { // 予告: 上から影
      ctx.save(); ctx.globalAlpha = 0.18; ctx.fillStyle = '#2f4f9a'; ctx.fillRect(gx - 6, C.TOP, 12, C.BOT - C.TOP); ctx.restore(); return; }
    ctx.save();
    // 半円の本体（すける水色のプラスチック）
    var body = [[gx, cy - R]]; for (i = 0; i <= 40; i++) { var a = -PI / 2 + PI * i / 40; body.push([gx + Math.cos(a) * R, cy + Math.sin(a) * R]); } body.push([gx, cy + R]);
    fillP(ctx, body, '#8cc8ee', 0.16); hatch(ctx, body, '#7fc0ea', 0.18, 6, 0.6, 990);
    pen(ctx, body.slice(1, -1), '#2f6a9a', 2.4, 991); var inn = []; for (i = 0; i <= 32; i++) { var a2 = -PI / 2 + PI * i / 32; inn.push([gx + Math.cos(a2) * R * 0.62, cy + Math.sin(a2) * R * 0.62]); } ctx.globalAlpha = 0.6; pen(ctx, inn, '#2f6a9a', 1.4, 992); ctx.globalAlpha = 1;
    // 目もり（下が 0°、右が 90°、上が 180°）
    ctx.save(); ctx.strokeStyle = 'rgba(47,106,154,0.7)'; ctx.lineWidth = 1.1; ctx.beginPath();
    for (i = 0; i <= 36; i++) { var b = PI / 2 - PI * i / 36, Lt = i % 9 === 0 ? 18 : i % 3 === 0 ? 11 : 6; ctx.moveTo(gx + Math.cos(b) * R, cy + Math.sin(b) * R); ctx.lineTo(gx + Math.cos(b) * (R - Lt), cy + Math.sin(b) * (R - Lt)); } ctx.stroke(); ctx.restore();
    for (i = 0; i <= 6; i++) { var c2 = PI / 2 - PI * i / 6; txt(ctx, String(i * 30), gx + Math.cos(c2) * R * 0.8, cy + Math.sin(c2) * R * 0.8, 13, { col: '#2f6a9a', halo: 3, font: MATH }); }
    // まっすぐな辺（かべ）。中心の穴だけ あいている
    var top = Math.max(cy - R, -20), bot = Math.min(cy + R, C.H + 20), hT = cy - F, hB = cy + F;
    ctx.fillStyle = 'rgba(47,106,154,0.35)'; ctx.fillRect(gx - 7, top, 14, hT - top); ctx.fillRect(gx - 7, hB, 14, bot - hB);
    pen(ctx, [[gx - 7, top], [gx - 7, hT]], '#1f4a7a', 2.6, 993); pen(ctx, [[gx + 7, top], [gx + 7, hT]], '#1f4a7a', 2.6, 994); pen(ctx, [[gx - 7, hB], [gx - 7, bot]], '#1f4a7a', 2.6, 995); pen(ctx, [[gx + 7, hB], [gx + 7, bot]], '#1f4a7a', 2.6, 996);
    pen(ctx, [[gx - 7, hT], [gx + 7, hT]], '#1f4a7a', 2, 997); pen(ctx, [[gx - 7, hB], [gx + 7, hB]], '#1f4a7a', 2, 998);
    ctx.save(); ctx.strokeStyle = 'rgba(31,74,122,0.6)'; ctx.lineWidth = 1; ctx.beginPath(); for (var yy = top + 4; yy < bot; yy += 8) { if (yy > hT - 2 && yy < hB + 2) continue; ctx.moveTo(gx - 7, yy); ctx.lineTo(gx - 7 + ((Math.round(yy / 8) % 5) ? 4 : 8), yy); } ctx.stroke(); ctx.restore();
    // 中心の印と「中心」
    var bl = 0.55 + 0.45 * Math.sin(clock * 8); pen(ctx, [[gx - 12, cy], [gx + 12, cy]], '#d8402c', 2, 999); pen(ctx, [[gx, cy - 12], [gx, cy + 12]], '#d8402c', 2, 1000);
    ctx.save(); ctx.globalAlpha = bl; txt(ctx, K.T('中心', 'CENTER'), gx - 40, cy - F - 16, 16, { col: '#d8402c', halo: 5 }); pen(ctx, [[gx - 40, cy - F - 4], [gx - 14, cy - 6]], '#d8402c', 1.8, 1001); ctx.restore();
    if (k < 1 && k > 0.6) { ctx.save(); ctx.globalAlpha = (1 - k) * 2.5; ctx.strokeStyle = '#3a3448'; ctx.lineWidth = 2; for (i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(gx - 20 - i * 10, C.BOT); ctx.lineTo(gx - 34 - i * 14, C.BOT - 14 - i * 3); ctx.stroke(); } ctx.restore(); }
    ctx.restore();
  }
  // 黒板（上のまん中）: 先生のチョーク。前の行はうすく、いまの行は書いている途中
  var F_HAND = (K.FONT && K.FONT.hand) || 'sans-serif';
  function drawBoard(ctx, sim, clock) {
    var t = sim.stageT(); if (sim.tReal < 3.4 || sim.ending) return; var i, cur = -1; for (i = 0; i < BOARD.length; i++) if (t >= BOARD[i][0]) cur = i; if (cur < 0) return;
    var x0 = 262, y0 = 4, w = 400, h = 58, en = K.lang === 'en', fa = K.clamp((sim.tReal - 3.4) / 0.6, 0, 1);
    ctx.save(); ctx.globalAlpha = fa;
    ctx.fillStyle = '#8a6440'; ctx.fillRect(x0 - 6, y0 - 4, w + 12, h + 12); ctx.fillStyle = '#2f4a3c'; ctx.fillRect(x0, y0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; for (i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(x0 + H(i, 1, 77) * w, y0 + H(i, 2, 77) * h, 30 + H(i, 3, 77) * 40, 8 + H(i, 4, 77) * 8, (H(i, 5, 77) - 0.5) * 0.4, 0, 7); ctx.fill(); }
    pen(ctx, [[x0 - 6, y0 - 4], [x0 + w + 6, y0 - 4], [x0 + w + 6, y0 + h + 8], [x0 - 6, y0 + h + 8]], '#4a3420', 1.6, 1100, true);
    // チョークの受け皿と、チョーク（白・黄・赤）と黒板消し
    ctx.fillStyle = '#6a4a2c'; ctx.fillRect(x0 + 10, y0 + h + 4, w - 20, 4); ctx.fillStyle = '#f4f1e6'; ctx.fillRect(x0 + 40, y0 + h + 1, 16, 4); ctx.fillStyle = '#f2cf3e'; ctx.fillRect(x0 + 62, y0 + h + 1, 12, 4); ctx.fillStyle = '#e0567e'; ctx.fillRect(x0 + 80, y0 + h + 1, 10, 4); ctx.fillStyle = '#c8b48a'; ctx.fillRect(x0 + w - 70, y0 + h, 36, 6); ctx.fillStyle = '#3c3f52'; ctx.fillRect(x0 + w - 70, y0 + h + 4, 36, 3);
    var fz = en ? 13 : 15;
    if (cur > 0) { var pv = BOARD[cur - 1]; txt(ctx, TT(pv[1]), x0 + 14, y0 + 15, en ? 11 : 12, { col: 'rgba(244,241,230,0.5)', halo: 0, align: 'left' }); }
    var cl = BOARD[cur], s = TT(cl[1]), nC = Math.min(s.length, Math.floor((t - cl[0]) * (en ? 26 : 13))), col = cl[2] === 3 ? '#f2cf3e' : cl[2] === 2 ? '#f6a0b0' : cl[2] === 1 ? '#bfe2ff' : '#f4f1e6';
    var shown = s.slice(0, nC); txt(ctx, shown, x0 + 14, y0 + 40, fz, { col: col, halo: 0, align: 'left' });
    ctx.font = fz + 'px ' + F_HAND; var tw = ctx.measureText(shown).width, ex = x0 + 14 + tw;
    if (cl[2] === 3 && nC >= s.length) { var qx = Math.min(x0 + w - 24, ex + 14); if (t < QED.fall - 0.45) { ctx.fillStyle = '#f4f1e6'; ctx.fillRect(qx, y0 + 32, 14, 14); } }
    if (cl[2] === 2) { pen(ctx, [[x0 + 14, y0 + 50], [x0 + 14 + tw, y0 + 49]], 'rgba(246,160,176,0.8)', 1.8, 1101); }
    // 先生の手（書いている間だけ）
    if (nC < s.length) { var hx = Math.min(x0 + w - 10, ex + 4), hy = y0 + 44 + Math.sin(clock * 30) * 1.2; ctx.fillStyle = '#f0d2b4'; ctx.beginPath(); ctx.ellipse(hx + 12, hy + 12, 10, 7, -0.5, 0, 7); ctx.fill(); pen(ctx, ring(hx + 12, hy + 12, 10, 7, 12), '#8a5a3a', 1.1, 1102, true); ctx.fillStyle = '#f4f1e6'; ctx.save(); ctx.translate(hx + 2, hy + 3); ctx.rotate(-0.8); ctx.fillRect(-2, -8, 4, 12); ctx.restore(); }
    ctx.restore();
  }

  // ---------- 景色の描き足し（graph はこのページだけの景色） ----------
  // 景色用の道具（r は景色の乱数）
  function rpen(c, pts, r, col, a, w, close) { var k, i; c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; for (k = 0; k < 2; k++) { c.strokeStyle = K.wc.rgba(col, a * (k ? 0.5 : 1)); c.lineWidth = w * (k ? 0.7 : 1); c.beginPath(); for (i = 0; i < pts.length; i++) { var x = pts[i][0] + (r() - 0.5) * w * 1.2, y = pts[i][1] + (r() - 0.5) * w * 1.2; if (i) c.lineTo(x, y); else c.moveTo(x, y); } if (close) c.closePath(); c.stroke(); } c.restore(); }
  function rhatch(c, pts, r, col, a, gap, ang) { var i, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (i = 0; i < pts.length; i++) { x0 = Math.min(x0, pts[i][0]); x1 = Math.max(x1, pts[i][0]); y0 = Math.min(y0, pts[i][1]); y1 = Math.max(y1, pts[i][1]); }
    c.save(); path(c, pts); c.clip(); c.globalCompositeOperation = 'multiply'; c.strokeStyle = K.wc.rgba(col, a); c.lineWidth = 2; c.lineCap = 'round'; var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 3, ca = Math.cos(ang), sa = Math.sin(ang), d; c.beginPath(); for (d = -R; d <= R; d += gap) { var j = (r() - 0.5) * gap * 0.6; c.moveTo(cx - ca * R - sa * (d + j), cy - sa * R + ca * (d + j)); c.lineTo(cx + ca * R - sa * (d + j), cy + sa * R + ca * (d + j)); } c.stroke(); c.restore(); }
  function rtext(c, s, x, y, size, col, a, font) { c.save(); c.globalAlpha = a; c.fillStyle = col; c.font = size + 'px ' + (font || F_HAND); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); c.restore(); }
  var PCOL = ['#f2cf3e', '#7fc0ea', '#f39abb', '#9ccf7a', '#f2a65a', '#b89be0', '#ef7f6f'];
  // タングラム（七つの色板で、正方形）
  function tangram(c, r, s) { var a = s / 4, P = [[[0, 0], [4, 0], [2, 2]], [[0, 0], [2, 2], [0, 4]], [[4, 0], [4, 2], [3, 1]], [[3, 1], [4, 2], [3, 3], [2, 2]], [[2, 2], [3, 3], [1, 3]], [[0, 4], [1, 3], [3, 3], [2, 4]], [[2, 4], [4, 2], [4, 4]]];
    P.forEach(function (q, i) { var pts = q.map(function (p) { return [p[0] * a - s / 2, p[1] * a - s / 2]; }); c.save(); c.globalAlpha = 0.85; c.fillStyle = K.wc.rgba(PCOL[i], 0.42); path(c, pts); c.fill(); c.restore(); rhatch(c, pts, r, PCOL[i], 0.55, 3.2, 0.5 + i); rpen(c, pts, r, '#4a4c58', 0.6, 1, true); }); }
  // 「平面の国の しくみ」のはり紙（角が多いほど えらい）
  function rankPoster(c, r) { var B = [[-120, -70], [120, -74], [124, 76], [-118, 72]]; c.save(); c.fillStyle = 'rgba(253,251,242,0.92)'; path(c, B); c.fill(); c.restore(); rpen(c, B, r, '#4a4c58', 0.5, 1, true);
    c.fillStyle = K.wc.rgba('#e9e2c8', 0.9); c.fillRect(-20, -82, 40, 14); rtext(c, '平面の国の しくみ', 0, -52, 15, '#3a3d5a', 0.85);
    var sh = [[3, PCOL[6]], [4, PCOL[1]], [5, PCOL[3]], [6, PCOL[5]], [0, PCOL[0]]]; sh.forEach(function (q, i) { var x = -92 + i * 46, y = 8, R = 15, pts = []; if (q[0]) { for (var k = 0; k < q[0]; k++) { var an = -PI / 2 + k * TAU / q[0]; pts.push([x + Math.cos(an) * R, y + Math.sin(an) * R]); } } else pts = ring(x, y, R, R, 18).slice(0, 18);
      rhatch(c, pts, r, q[1], 0.6, 2.6, 0.7); rpen(c, pts, r, '#3a3d5a', 0.65, 1.1, true); c.fillStyle = '#2a2031'; c.beginPath(); c.arc(x - 4, y - 2, 1.3, 0, 7); c.arc(x + 4, y - 2, 1.3, 0, 7); c.fill(); if (i < 4) rtext(c, '<', x + 23, y, 13, '#c8341f', 0.8); });
    rtext(c, '角が 多いほど えらい', 0, 46, 13, '#c8341f', 0.8); rtext(c, '（まるは 神官さま）', 0, 62, 11, '#3a3d5a', 0.6); }
  // 本『フラットランド』（1884）
  function bookCover(c, r) { var B = [[-44, -60], [44, -60], [44, 60], [-44, 60]]; c.save(); c.fillStyle = K.wc.rgba('#e8d6a8', 0.9); path(c, B); c.fill(); c.restore(); rhatch(c, B, r, '#c8a060', 0.35, 4, -0.7); rpen(c, B, r, '#5a4a30', 0.6, 1.2, true);
    rtext(c, 'FLATLAND', 0, -38, 13, '#5a3a1a', 0.85, MATH); rtext(c, 'A Romance of', 0, -22, 8, '#5a3a1a', 0.7, MATH); rtext(c, 'Many Dimensions', 0, -12, 8, '#5a3a1a', 0.7, MATH);
    var sq = [[-14, 6], [14, 6], [14, 34], [-14, 34]]; rhatch(c, sq, r, PCOL[1], 0.6, 2.4, 0.8); rpen(c, sq, r, '#3a3d5a', 0.7, 1, true); rtext(c, '1884', 0, 48, 10, '#5a3a1a', 0.7, MATH); }
  // 付せん（式のメモ）
  function sticky(c, r, col, s, rot) { c.save(); c.rotate(rot); var B = [[-34, -22], [34, -22], [34, 22], [-34, 22]]; c.fillStyle = K.wc.rgba(col, 0.75); path(c, B); c.fill(); rhatch(c, B, r, col, 0.4, 3, 0.2); rpen(c, B, r, '#6a5a3a', 0.35, 0.8, true); rtext(c, s, 0, 0, 12, '#3a3448', 0.85, MATH); c.restore(); }
  if (K.THEMES && K.THEMES.graph && K.wc) {
    var th = K.THEMES.graph, wc = K.wc, far0 = th.far, mid0 = th.mid, near0 = th.near;
    th.far = function (x, W, H0, r) {
      far0(x, W, H0, r);
      wc.put(x, W, 470, 130, 61, function (c, q) { c.translate(0, 160); rankPoster(c, q); });
      wc.put(x, W, 860, 70, 62, function (c, q) { c.translate(0, 420); c.rotate(0.12); tangram(c, q, 92); });
      wc.put(x, W, 1210, 60, 63, function (c, q) { c.translate(0, 300); c.rotate(-0.08); bookCover(c, q); });
      wc.put(x, W, 150, 50, 64, function (c, q) { c.translate(0, 440); sticky(c, q, '#f2cf3e', 'a² + b² = c²', -0.06); });
      wc.put(x, W, 1000, 50, 65, function (c, q) { c.translate(0, 220); sticky(c, q, '#f39abb', 'sin²θ+cos²θ=1', 0.05); });
      wc.put(x, W, 640, 50, 66, function (c, q) { c.translate(0, 80); sticky(c, q, '#9ccf7a', '∠ = 180°', 0.04); });
    };
    // 町の上に、多角形の旗のかざり（運動会の万国旗のように）
    th.mid = function (x, W, H0, r) {
      mid0(x, W, H0, r);
      wc.put(x, W, 640, 660, 71, function (c, q) { var k, n = 30, pts = []; for (k = 0; k <= n; k++) { var X = -640 + k * (1280 / n); pts.push([X, 380 + 22 * Math.sin(k / n * PI * 4) * 0.5 + 10 * Math.cos(k / n * PI * 2)]); } rpen(c, pts, q, '#6a5a4a', 0.5, 0.9);
        for (k = 0; k < n; k++) { var a = pts[k], b = pts[k + 1], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, sides = 3 + (k % 4), R = 9, P = []; for (var j = 0; j < sides; j++) { var an = PI / 2 + j * TAU / sides; P.push([mx + Math.cos(an) * R, my + 10 + Math.sin(an) * R]); } rhatch(c, P, q, PCOL[k % PCOL.length], 0.7, 2.2, 0.6); rpen(c, P, q, '#4a4c58', 0.55, 0.8, true); } });
    };
    // 手前: 色鉛筆の束と、ピンクの消しゴム
    th.near = function (x, W, H0, r) {
      near0(x, W, H0, r);
      wc.put(x, W, 760, 140, 81, function (c, q) { var k; for (k = 0; k < 5; k++) { c.save(); c.translate(-110 + k * 12, 508 + k * 2.4); c.rotate(-0.04 + k * 0.012); var L0 = 200 - k * 14, B = [[0, -4], [L0, -4], [L0, 4], [0, 4]]; c.fillStyle = wc.rgba(PCOL[(k + 2) % PCOL.length], 0.85); path(c, B); c.fill(); rpen(c, B, q, '#4a4c58', 0.5, 0.8, true); var Cn = [[L0, -4], [L0 + 16, -1], [L0 + 16, 1], [L0, 4]]; c.fillStyle = wc.rgba('#e6c595', 0.95); path(c, Cn); c.fill(); c.fillStyle = PCOL[(k + 2) % PCOL.length]; c.beginPath(); c.moveTo(L0 + 12, -1.6); c.lineTo(L0 + 19, 0); c.lineTo(L0 + 12, 1.6); c.fill(); c.restore(); } });
      wc.put(x, W, 1110, 40, 82, function (c, q) { var B = [[-28, 498], [26, 496], [28, 516], [-26, 518]]; c.fillStyle = wc.rgba('#f6a0b0', 0.9); path(c, B); c.fill(); rhatch(c, B, q, '#e0567e', 0.4, 3, 0.4); rpen(c, B, q, '#7a3a4a', 0.5, 1, true); var S = [[-10, 497], [12, 496.4], [13, 517], [-9, 517.6]]; c.fillStyle = wc.rgba('#7fc0ea', 0.85); path(c, S); c.fill(); rtext(c, 'MONO', 1, 507, 7, '#ffffff', 0.9, MATH); });
    };
    // うしろの空を、住人たちが ゆっくり行進する（毎コマ。数は少なく）
    th.behind = function (c, sim, clock, SX) {
      if (!sim || !sim.stage || sim.stage.id !== '15') return; var cam = sim.penX(), i, base = 132;
      c.save(); c.globalAlpha = 0.5; pen(c, [[-10, base], [C.W + 10, base]], 'rgba(90,96,120,0.5)', 1, 1200);
      for (i = 0; i < 9; i++) { var sx = ((i * 150 - cam * 0.3 - clock * 14) % 1350 + 1350) % 1350 - 160, kind = i % 5, s = 18 + (i % 3) * 3, bob = Math.abs(Math.sin(clock * 5 + i)) * 2, P;
        if (kind === 0) P = [[sx - s * 0.4, base], [sx + s * 0.4, base], [sx, base - s * 1.1 - bob]];
        else if (kind === 1) P = [[sx - s / 2, base], [sx + s / 2, base], [sx + s / 2, base - s - bob], [sx - s / 2, base - s - bob]];
        else if (kind === 2) { P = []; for (var k = 0; k < 6; k++) { var an = k * TAU / 6; P.push([sx + Math.cos(an) * s * 0.55, base - s * 0.55 - bob + Math.sin(an) * s * 0.55]); } }
        else if (kind === 3) P = ring(sx, base - s * 0.5 - bob, s * 0.5, s * 0.5, 14).slice(0, 14);
        else { pen(c, [[sx, base], [sx + 2, base - s * 1.3 - bob]], '#3a3448', 2.2, 1210 + i); continue; }
        fillP(c, P, PCOL[i % PCOL.length], 0.5); pen(c, P, '#3a3d5a', 1.1, 1220 + i, true); c.fillStyle = '#2a2031'; c.beginPath(); c.arc(sx - 4, base - s * 0.5 - bob, 1.2, 0, 7); c.arc(sx + 1, base - s * 0.5 - bob, 1.2, 0, 7); c.fill(); }
      c.restore();
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
