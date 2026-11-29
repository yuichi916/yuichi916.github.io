// 二章 17 ページ「お弁当」の部品。昼休みの屋上、父の弁当が地形になる
//  いただきます → 卵焼きの階段（しょうゆさしの狙い撃ち）→ 卵焼きの すきま → 転がる からあげ 三つ → おにぎり山と のりの橋（ふりかけの雨）
//  → タコさん行進 → 空から箸 → はずむトマト 三つ → エビフライとケチャップの川 → 弁当のふた → プリンの トランポリン → 最後の段（ご飯の心電図と「ガンバレ」）→ ごちそうさま
//  ドクン（二章の決まり）: 押すと、ハートの所の線に 心電図の波が きざまれる。旅人は 自動で歩き、波を ふむと 跳ぶ。跳ぶかどうかは、線を描いた時に決まる
//  動く物（からあげ・タコさん・トマト）は、旅人の歩みに合わせて 近づく（旅人が 1 進むと r 進む）。だから、波を どこに きざめば こえられるかは、いつも同じ（帯で見せる）
//  帯の中に きざんだ波（画面の「OK」）は、ふむ直前に いまの線の高さで 弾みを 直す（1.35 倍まで）。大事な所は ケチャップの川だけ（stage.must）
(function (root) {
  'use strict';
  var K = root.K; K.CH2P = K.CH2P || {}; var C = K.C;
  var st = (K.STAGES || []).filter(function (s) { return s.id === '17'; })[0];
  if (!st) return;
  function L(ja, en) { return { ja: ja, en: en }; }
  function XT(t) { return t * C.SCROLL; }
  function H(a, b, c) { return K.hash(a, b, c); }

  // ================= ページのデータ（時刻は紙の秒。旅人は約 2 秒おくれて通る） =================
  var GAP1 = [6.9, 7.7];            // 卵焼きの すきま（高い波で こえる）
  var BR = [16.6, 18.4];            // のりの橋（下は 深い すきま。のりが かかるので、跳ばなくてよい）
  var EBI = [30.1, 30.9];           // エビフライ（川の手前に 横に ねる。この上に 波を きざむと、しっぽが はねて 大ジャンプ）
  var RIV = [30.9, 32.6];           // ケチャップの川（エビで 跳ばないと 落ちる）
  var PUD = 36.5, PUD_W = 30;       // プリン（上に のると、ぷるんと はねる。ふたを こえたあとの ごほうび）
  var SOY = [3.7, 4.9, 6.1];        // しょうゆさしが 撃つ時刻（卵焼きの階段の上で、点を よける）
  var FURI = [[16.95, 236, 0], [17.4, 300, 1], [17.85, 226, 2], [18.3, 290, 0]]; // ふりかけの かたまり（のりの橋の上）: 点を通る時刻・その時の高さ・色
  var ECG0 = 37.9;                  // 最後の段（ご飯の心電図）の はじまり
  // 波で こえる物: [種類, 高さ, はば, 帯のまん中（紙の秒）, 波の高さ 1|2, 近づく割合 r, はずむ高さ, 行列の間かく]
  //  帯どうしは、低い波のあと 1.8 秒・高い波のあと 2.2 秒 あける（跳んで降りた所より 先に、次の波が来るように）
  var MOV = [['karaage', 30, 34, 9.4, 1, 0.25], ['karaage', 32, 36, 11.2, 1, 0.25], ['karaage', 48, 50, 13.0, 2, 0.25],
    ['tako17', 32, 30, 20.6, 2, 0.4, 0, [0, 58, 116]],
    ['tomato', 24, 26, 25.0, 1, 0.25, 20], ['tomato', 24, 26, 26.8, 1, 0.25, 20], ['tomato', 26, 28, 28.6, 1, 0.25, 20]];
  // 止まっている物: [種類, 高さ, はば, 帯のまん中, 波の高さ, 落ちてくる時刻（紙の秒）]
  var STA = [['hashi17', 64, 26, 22.8, 2, 21.4], ['futa', 84, 30, 34.4, 2, 33.7]];
  st.goal = 42.8; st.drain = 8; st.gain = 0.22; st.hurt = 0.12; st.obsHurt = 0.2; st.missHurt = 0.18; st.lag = 2.0; // 波を 置きそこね つづけると、息が きれる
  // 大事な所: ケチャップの川だけは、エビで こえないと 落ちる（ほかの所は、波を 置きそこねても よじのぼって 先へ。息と ぶじ が減る）
  st.must = [[RIV[0] - 0.1, RIV[1] + 0.05]];
  st.check = [8.8, 15.3, 24.4, 35.6];
  st.gaps = [GAP1, BR, RIV];
  st.fx = [[0.5, 'itadaki'], [2.9, 'soy'], [8.0, 'karaage'], [16.4, 'furikake'], [19.0, 'takoMarch'], [23.4, 'tomato'], [33.7, 'futa'], [38.6, 'danme'], [42.0, 'gochiso']];
  st.stars = [[1.2, 430],
    // 卵焼きの階段（高さを段々に上げる。しょうゆさしを よけながら）
    [2.0, 440], [2.7, 440], [3.3, 384], [3.9, 384], [4.5, 270], [5.1, 270], [5.7, 214], [6.3, 214],
    // すきまの向こう → からあげの道（平ら）
    [8.2, 250], [8.8, 380], [9.1, 420], [10.9, 420], [12.6, 420], [14.6, 420],
    // おにぎり山（のぼって、のりの橋）
    [15.6, 400], [16.1, 290], [16.5, 226], [17.15, 206], [17.65, 206], [18.15, 206], [18.8, 216], [19.4, 330], [19.8, 420],
    // タコさんと 箸（平ら）
    [20.2, 420], [22.2, 420], [24.3, 420],
    // トマト
    [26.3, 420], [28.0, 420], [29.6, 430],
    // エビフライで 川をこえる（線は 平らに。川の上は 描いても 道にならない）
    [30.45, 420], [33.5, 430],
    // 弁当の ふたと プリン
    [33.6, 430], [35.4, 430], [36.0, 430], [36.5, 404], [37.4, 430],
    // 最後の段: ご飯の心電図（P・Q・R・S・T）
    [38.1, 410], [38.6, 384], [39.0, 410], [39.35, 430], [39.65, 250], [40.0, 440], [40.45, 410], [40.9, 384], [41.3, 410],
    [41.9, 420], [42.5, 270]];
  // 何もしない線（紙の下 460 前後）の すぐ上に 玉が ならぶと、何もしなくても 息が もどってしまう。低い玉は 45px 上げて、線を 少し 上げないと とれないように
  st.stars.forEach(function (q) { if (q[1] >= 400) q[1] -= 45; });
  st.haz = [];
  st.obs = [];
  st.bounce = [];
  // ミチのノートの 走り書き・字幕・ひとことは、scene.js で 一度に一つ・始まりの間 8 秒。読ませたい順に 間を あける（ノートは 1.6 秒前に 出る）
  st.notes = [[13.6, 456, L('からあげ、多すぎ', 'Way too much karaage'), 19, 0.03]];
  // 字は 一度に一つ・始まりの間は 8 秒（scene.js）。読ませたいものだけを、間を あけて
  st.memos = [[28.4, L('エビの うえに なみを きざんで！ とぶよ！', 'Carve a wave on the shrimp! Here I go!'), 3.2], [39.2, L('……ママの せんと、おなじ かたち', '…The same shape as Mama\'s line.'), 4.4]];
  st.lines = [[3.6, 6.4, L('しょうゆさしに ねらわれたら、点を よける。', 'When the soy fish aims at you, move the dot.')],
    [20.1, 22.4, L('たこさんの 行列は、高い波で ひとっとび。', 'Clear the whole octopus parade with one tall wave.')]];
  st.diary = L('父の弁当の 最後の段に、ご飯とのりで描いた線と「ガンバレ」。ママの線と、同じ形だった。', 'On the last tier of Dad\'s lunch: a line drawn in rice and seaweed, and "GO FOR IT". The same shape as Mama\'s line.');
  if (K.show && K.show.HIT) { var HT = K.show.HIT; HT.karaage = ['ゴロゴロゴロッ！', 'RUMBLE ROLL!']; HT.soy = ['ジロッ！', 'GLARE!']; HT.furikake = ['シャカシャカッ！', 'SHAKE SHAKE!']; HT.tomato = ['ぽよよーん！', 'BOING BOING!']; HT.futa = ['ガシャーン！', 'SLAM!']; }

  // ================= 遊びの決まり（Node でも動く。乱数は使わない） =================
  var EBI_H = 240, EBI_U = 190, PUD_H = 100, SOY_HW = 13, FURI_V = 78, U0 = C.SCROLL * 0.95, MARGIN = 7, BOUNCE_OFF = 9, WAVE_H1 = 100, WAVE_H2 = 165; // 波の弾みの高さは sim.js の K.Sim.WAVE_H1・WAVE_H2 と同じ
  // 平らな道で、台から dx 先に前の端がある物（高さ h・はば w）を、高さ Hh の弾み・前への速さ u で越えられる dx の範囲（sim.js の padRange と同じ当たり方。u を変えられる）
  var PRC = {};
  function padRangeU(h, w, Hh, u) {
    var key = [h, w, Hh, Math.round(u)].join('|'); if (PRC[key] !== undefined) return PRC[key];
    var G = C.G, vy0 = Math.sqrt(2 * G * Hh), lo = null, hi = null, dx, k, dt = 1 / 60;
    for (dx = 4; dx <= 400; dx += 2) { var x = 0, y = 0, vy = -vy0, a = dx - 7, b = dx + w + 7, okk = false;
      for (k = 1; k < 300; k++) { x += u * dt; vy += G * dt; y += vy * dt; if (x > a && x < b && -y < h + 3 && -y + 44 > 0) break; if (x >= b) { okk = true; break; } if (vy > 0 && y >= 0) break; }
      if (okk) { if (lo == null) lo = dx; hi = dx; } else if (lo != null) break; }
    return (PRC[key] = lo == null ? null : [lo, hi]);
  }
  // 帯と 動く物の 決まりを、はじめに一度だけ作る（同じ数で毎回同じ）
  //  動く物の位置: 旅人が P（帯のまん中で波をふむ所）にいる時に、前の端が P + dc。旅人が 1 進むと、r だけ 旅人のほうへ
  var ZL = [], OB = [], EZ = -1;
  (function build() {
    var i, j;
    for (i = 0; i < MOV.length; i++) { var m = MOV[i], offs = m[7] || [0], span = offs[offs.length - 1] + m[2], hEff = m[1] + (m[6] || 0), Hh = m[4] === 2 ? WAVE_H2 : WAVE_H1, rr = m[5];
      var R = padRangeU(hEff, span, Hh, U0 * (1 + rr)); if (!R) continue; var dc = (R[0] + R[1]) / 2, half = Math.max(10, (R[1] - R[0] - 2 * MARGIN) / (2 * (1 + rr))), zc = XT(m[3]), P = zc - BOUNCE_OFF;
      ZL.push({ X: P + dc, z0: zc - half, z1: zc + half, lv: m[4], o: { h: hEff, w: span, alt: 0 }, kind: m[0], n: i });
      for (j = 0; j < offs.length; j++) OB.push({ kind: m[0], h: m[1], w: m[2], mv: { P: P, B: P + dc + offs[j] + m[2] / 2, r: rr, D0: 760, D1: 520 }, A: m[6] || 0, k: j, n: i }); }
    for (i = 0; i < STA.length; i++) { var s = STA[i], H2 = s[4] === 2 ? WAVE_H2 : WAVE_H1, R2 = padRangeU(s[1], s[2], H2, U0); if (!R2) continue; var dc2 = (R2[0] + R2[1]) / 2, hf = Math.max(10, (R2[1] - R2[0] - 2 * MARGIN) / 2), zc2 = XT(s[3]), P2 = zc2 - BOUNCE_OFF;
      ZL.push({ X: P2 + dc2, z0: zc2 - hf, z1: zc2 + hf, lv: s[4], kind: s[0], n: 100 + i, sta: true });
      OB.push({ kind: s[0], h: s[1], w: s[2], X: P2 + dc2 + s[2] / 2, fall: s[5], n: 100 + i }); }
    // エビフライ: 波を この上に きざむと、しっぽが はねる（高さ EBI_H。前への速さは、向こう岸に とどく いちばん遅い速さを ふむ時に決める）
    var ez0 = XT(EBI[0]) + 10, ez1 = XT(RIV[0]) - 8;
    ZL.push({ X: XT(RIV[0]), z0: ez0, z1: ez1, lv: 1, kind: 'ebi', n: 200, land: XT(RIV[1]) + 34, label: ['エビの上で ドクン', 'THUMP on the shrimp'] });
    // 卵焼きの すきま: 高い波で、向こう岸まで
    ZL.push({ X: XT(GAP1[0]), z0: XT(GAP1[0]) - 70, z1: XT(GAP1[0]) - 6, lv: 2, kind: 'gap', n: 300, land: XT(GAP1[1]) + 6 });
    ZL.sort(function (a, b) { return a.z0 - b.z0; });
    for (i = 0; i < ZL.length; i++) if (ZL[i].kind === 'ebi') EZ = i;
  })();
  // ---- 帯の中の波は「その物のための波」: 旅人が ふむ直前に、いまの線の高さで こえられる弾みに 直す ----
  //  帯は 平らな道で計算しているので、線が上り下りしていると 足りないことがある。帯の中に きざんだ波（画面では「OK」）は、
  //  本当に こえられるように、弾みの高さを ふつうの 1.35 倍まで 上げてよい（帯の外の波は、ふつうの弾みのまま）
  var ASSIST = 1.35, U_MAX = 170;
  function zoneAt(X) { for (var i = 0; i < ZL.length; i++) if (X >= ZL[i].z0 - 2 && X <= ZL[i].z1 + 2) return i; return -1; }
  function obsAt(o, x) { var m = o.data && o.data.mv; return m ? m.B - m.r * K.clamp(x - m.P, -m.D0, m.D1) : o.X; }
  // (x, y) から 高さ Hh・速さ u で跳んだら、帯 z の物を こえて（切れ目なら 向こう岸に）降りられるか。当たり方は sim.js の obsStep と同じ
  function jumpOK(sim, z, x, y, u, Hh, vy0) {
    var G = C.G, vy = vy0 != null ? vy0 : -Math.sqrt(2 * G * Hh), dt = C.DT, k, j, os = [], passed, y0g = sim.g(x); if (y0g == null || y0g === Infinity) y0g = y;
    for (j = 0; j < sim.obs.length; j++) { var oo = sim.obs[j]; if (oo.data && oo.data.n === z.n && !oo.hit && !oo.past) os.push(oo); }
    for (k = 0; k < 420; k++) {
      x += u * dt; var yn = y + vy * dt + 0.5 * G * dt * dt; vy += G * dt; if (yn < C.TOP - 24) { yn = C.TOP - 24; vy = Math.max(0, vy); } y = yn; passed = true;
      for (j = 0; j < os.length; j++) { var o = os[j], ox = obsAt(o, x); if (x <= ox + o.w / 2 + 8) passed = false; if (Math.abs(x - ox) > o.w / 2 + 6) continue;
        var gy = sim.g(ox); if (gy == null || gy === Infinity) continue; var hh = o.h + ((o.data && o.data.A) || 0);
        if (o.block) { var gx = sim.g(x), top = gy - hh; if (gx != null && gx !== Infinity) top = Math.max(top, gx - hh - 16); if (y > top + 3) return false; }
        else if (y > gy - hh + 3 && y - 44 < gy) return false; }
      var g = sim.g(x); if (g == null) g = sim.isHole(x) ? Infinity : Math.max(sim.dotY + 4, y0g); // まだ線のない所は、いまの点の高さ（跳ぶ所より高ければ、跳ぶ所の高さ）に 線が続くとみる
      if (k > 1 && g !== Infinity && y >= g) return passed && (!z.land || x >= z.land); // sim.js と同じく、上りでも 線に 足が とどけば 着地（急な上りの坂は 壁）
      if (y > C.H + 50) return false;
    }
    return false;
  }
  // 台 b（波 sp）の弾みを決める: 高さ b.h と、跳ぶ時の速さ b.u17
  function prepPad(sim, b, sp) {
    var z = ZL[sp.z17 - 1], T = sim.T, x = Math.min(T.X, b.X - 12), y = sim.g(x), hn, Hh;
    if (y == null || y === Infinity) y = T.y; b.prep17 = 1;
    if (z.kind === 'ebi') { b.h = EBI_H; b.u17 = EBI_U; for (var uu = 150; uu <= 400; uu += 6) if (jumpOK(sim, z, x, y, uu, EBI_H)) { b.u17 = uu; break; } return; } // とどく いちばん遅い速さ（旅人が 点を 追いこさないように）
    var u = K.clamp(Math.max(T.u, U0), U0, U_MAX); hn = sp.lv === 2 ? WAVE_H2 : WAVE_H1; b.h = hn; b.u17 = u;
    for (Hh = hn; Hh <= hn * ASSIST + 0.1; Hh += 5) if (jumpOK(sim, z, x, y, u, Hh)) { b.h = Hh; return; }
  }
  function word(sim, X0, X1) { sim.words.push({ ch: '', X0: X0, X1: X1, y: 0, trigX: Infinity, state: 0, ft: 0, rot: 0, pass: 0, p17: 1 }); return sim.words.length - 1; }
  function hazAdd(sim, X0, X1, kind) { sim.haz.push({ X0: X0, X1: X1, y0: -999, y1: -999, hw: kind === 'soy' ? SOY_HW : 12, arrow: false, kind: kind, dmg: 0 }); return sim.haz.length - 1; }
  function tomAlt(o, t) { var d = o.data; if (!d || !d.A) return 0; return d.A * Math.abs(Math.sin(Math.PI * (t - d.ph) / d.P)); }
  function trailMin(sim, X0, X1) { var m = Infinity, X, v; for (X = X0; X <= X1; X += 6) { v = sim.trailAt(X); if (v != null && v < m) m = v; } return m === Infinity ? null : m; }
  // 切れ目の帯は、この部品が自分で出す（卵焼きの すきま）。のりの橋は 跳ばなくてよい。ケチャップの川は エビで こえる
  function gapCued(q) { return Math.abs(q.X0 - XT(BR[0])) > 1 && Math.abs(q.X0 - XT(RIV[0])) > 1 && Math.abs(q.X0 - XT(GAP1[0])) > 1; }
  function onEbi(X) { return X >= XT(EBI[0]) - 4 && X <= XT(RIV[0]) + 2; }
  var P17 = K.CH2P['17'] = {
    init: function (sim) {
      var pp = sim.pp, i, k = 0;
      pp.soy = SOY.map(function (tF) { return { tF: tF, y: 300, hi: hazAdd(sim, -1e9, -1e9, 'soy'), st: 0 }; }); pp.fishY = 300;
      pp.furi = FURI.map(function (q) { var X = XT(q[0]); return { X: X, tp: q[0], yp: q[1], c: q[2], hi: hazAdd(sim, X - 13, X + 13, 'furi'), land: 0, landT: 0, landY: 0 }; });
      pp.br = [word(sim, XT(BR[0]) - 2, XT((BR[0] + BR[1]) / 2)), word(sim, XT((BR[0] + BR[1]) / 2), XT(BR[1]) + 2)]; pp.brSt = 0; pp.brY = 0; pp.brT = -9;
      pp.pud = word(sim, XT(PUD) - PUD_W, XT(PUD) + PUD_W); pp.pudSt = 0; pp.pudT = -9; pp.pudN = 0;
      pp.jumped1 = 1; // 「とべた！ てんの こどうで！」（ch2fx）は 余白のページで言ったので、ここでは 言わない（字の順番を あけておく）
      pp.ebiW = word(sim, XT(EBI[0]), XT(RIV[0]) + 2); pp.ebiSt = 0; pp.ebiUsed = false; pp.ebiT = -9; pp.ebiPi = -1; pp.sp0 = 0;
      // 波で こえる物を 道に置く（動く物は、旅人の歩みで 位置が決まる）
      for (i = 0; i < OB.length; i++) { var b = OB[i], o;
        if (b.mv) { o = sim.addObs(b.mv.B / C.SCROLL, b.h, b.w, b.kind, { data: { mv: b.mv, n: b.n, k: b.k, A: b.A, P: 0.62, ph: 0.21 * k, X0: b.mv.B + b.mv.r * b.mv.D0 } }); o.X = o.data.X0; if (b.kind === 'tomato') k++; }
        else o = sim.addObs(b.X / C.SCROLL, b.h, b.w, b.kind, { fall: b.fall, block: b.kind === 'futa', data: { n: b.n } });
        o.noCue = true; }
      // 切れ目の帯: のりの橋と ケチャップの川は 出さない（この部品の帯で 知らせる）
      var wz0 = sim.waveZones; sim.waveZones = function (ahead) { var g = this.gaps; this.gaps = g.filter(gapCued); try { return wz0.call(this, ahead); } finally { this.gaps = g; } };
    },
    zones: function (sim) {
      var out = [], i, z; for (i = 0; i < ZL.length; i++) { z = ZL[i]; out.push({ kind: 'obs', X: z.X, z0: z.z0, z1: z.z1, lv: z.lv, label: z.label || null, o: z.o || findN(sim, z.n), key17: z.n }); }
      return out;
    },
    step: function (sim, dt) {
      var pp = sim.pp, tS = sim.stageT(), pen = sim.penX(), T = sim.T, i, h;
      // 動く物: 旅人の歩みに合わせて 近づく。トマトは はずむ
      var tx = T.active ? T.X : -1e9;
      for (i = 0; i < sim.obs.length; i++) { var o = sim.obs[i], d = o.data; if (!d) continue;
        if (d.mv) { var m = d.mv, q = K.clamp(tx - m.P, -m.D0, m.D1); o.X = m.B - m.r * q; d.moving = q > -m.D0 && q < m.D1; }
        if (o.kind === 'tomato') o.alt = tomAlt(o, tS);
        // タコさんの 行列: 一つに ぶつかったら、のこりは よけて ころん（一回の しくじりで、三つぶん 数えない）
        if (o.kind === 'tako17' && o.hit && !d.scat) { d.scat = 1; for (var tk = 0; tk < sim.obs.length; tk++) { var ot = sim.obs[tk]; if (ot !== o && ot.kind === 'tako17' && !ot.hit && !ot.past) { ot.hit = true; ot.data.scat = 1; } } }
        // 空から箸: 旅人が こえたら、上へ帰る
        if (o.kind === 'hashi17' && o.past && o.until == null) o.until = tS + 0.12; }
      // しょうゆさし: 0.9 秒前から点の高さを ねらって ついてくる。0.35 秒前に止まり、撃つ（0.45 秒）
      for (i = 0; i < pp.soy.length; i++) { var s = pp.soy[i], u = tS - s.tF; h = sim.haz[s.hi];
        if (u < -0.9 || u > 0.45) { if (s.st === 2 && u > 0.45) { s.st = 3; sim.emit('soyEnd', pen, s.y, { i: i }); } h.X0 = h.X1 = -1e9; continue; }
        if (u < -0.35) { pp.fishY += K.clamp(sim.dotY - pp.fishY, -300 * dt, 300 * dt); s.y = pp.fishY; if (s.st === 0) { s.st = 1; sim.emit('soyAim', pen, s.y, { i: i }); } }
        else if (u < 0) { if (s.st === 1) { s.st = 4; sim.emit('soyLock', pen, s.y, { i: i }); } }
        else if (s.st !== 2 && s.st !== 3) { s.st = 2; sim.emit('soyFire', pen, s.y, { i: i }); }
        h.y0 = h.y1 = s.y; if (u < -0.35) { h.X0 = h.X1 = -1e9; } else if (u < 0) { h.X0 = pen + 46; h.X1 = pen + 640; } else { h.X0 = pen - 820; h.X1 = pen + 640; } }
      // ふりかけの かたまり: 上から ゆっくり落ちて、点の通る所を ふさぐ。線に とどいたら、ぱらっと散る
      for (i = 0; i < pp.furi.length; i++) { var f = pp.furi[i]; h = sim.haz[f.hi]; if (f.land) { h.y0 = h.y1 = -999; continue; }
        var y = f.yp + FURI_V * (tS - f.tp); if (y < 30) { h.y0 = h.y1 = -999; continue; } h.y0 = h.y1 = y;
        var gy = pen > f.X + 14 ? sim.trailAt(f.X) : null; if ((gy != null && y >= gy - 6) || y > C.BOT + 30) { f.land = 1; f.landT = tS; f.landY = gy == null ? C.BOT : gy; h.y0 = h.y1 = -999; sim.emit('furiLand', f.X, f.landY, { i: i, c: f.c }); } }
      // のりの橋: 点が すきまに入ったら、左の岸の高さに かける。旅人が わたりおわったら、箸が のりを 持っていく
      var bw0 = sim.words[pp.br[0]], bw1 = sim.words[pp.br[1]];
      if (pp.brSt === 0 && pen > XT(BR[0]) + 6) { var by = sim.trailAt(XT(BR[0]) - 4); if (by == null) by = sim.dotY; pp.brY = by; bw0.y = by + 3; bw1.y = by + 3; bw0.state = bw1.state = 2; pp.brSt = 1; sim.emit('noriLay', XT(BR[0]), by, {}); }
      if (pp.brSt === 1 && T.active && T.X > XT(BR[1]) + 70) { bw0.state = bw1.state = 0; pp.brSt = 2; pp.brT = tS; sim.emit('noriTake', XT((BR[0] + BR[1]) / 2), pp.brY, {}); }
      // プリン: 点が通ったら、線の上に のせる。上に のると、ぷるんと 高くはねる
      var pw = sim.words[pp.pud], G = C.G * sim.gravAt(T.X);
      if (pp.pudSt === 0 && pen > XT(PUD) + PUD_W + 8) { var py = trailMin(sim, XT(PUD) - PUD_W, XT(PUD) + PUD_W); if (py == null) py = sim.dotY; pw.y = py - 26; pw.state = 2; pp.pudSt = 1; pp.pudY = py; }
      if (pp.pudSt === 1 && T.active && T.onGround && Math.abs(T.X - XT(PUD)) <= PUD_W + 1 && Math.abs(T.y - pw.y) < 2) { T.vy = -Math.sqrt(2 * G * PUD_H); T.onGround = false; T.jumped = true; T.dj = false; T.y0air = T.y; T.roll = null; T.u = Math.max(T.u, C.SCROLL * 1.05); pp.pudT = tS; pp.pudN++; sim.emit('purinBoing', T.X, T.y, { n: pp.pudN }); }
      // エビフライ: 点が川に入ったら、岸の いちばん高い所の上に 横にねかせる（上は 平ら）
      var ew = sim.words[pp.ebiW]; if (pp.ebiSt === 0 && pen > XT(RIV[0]) + 6) { var ey = trailMin(sim, XT(EBI[0]), XT(RIV[0]) - 2); if (ey == null) ey = sim.dotY; ew.y = ey - 17; ew.state = 2; pp.ebiSt = 1; pp.ebiY = ey; }
      if (pp.ebiSt === 1 && T.active && T.X > XT(RIV[1]) + 60) { ew.state = 0; pp.ebiSt = 2; }
      // 新しい波: どの帯の波かを決める。エビフライの上の波は、しっぽの ばね（高く・遠くへ）。いちばん手前の波を使う
      for (; pp.sp0 < sim.spikes.length; pp.sp0++) { var sp = sim.spikes[pp.sp0], zi = zoneAt(sp.X); sp.z17 = zi + 1; if (onEbi(sp.X) && (pp.ebiPi < 0 || sp.X < sim.bounce[pp.ebiPi].X)) pp.ebiPi = sp.pi; }
      if (pp.ebiPi >= 0 && !pp.ebiUsed) sim.bounce[pp.ebiPi].h = EBI_H;
      // 帯の中の波: 旅人が ふむ直前に 弾みを決め、ふんだら 速さを そろえる
      //  波をふんだら: すぐ前の線が 足より高い（くぼみの底）と、跳んだ とたんに 着地してしまうので、足を 線の上へ 少し上げる。降りたら、速さを ならす（下り坂の勢いで 次の波を とびこさないように）
      if (T.active && !T.arrived) for (i = Math.max(0, sim.spikes.length - 12); i < sim.spikes.length; i++) { var sq = sim.spikes[i], b = sim.bounce[sq.pi]; if (!b) continue;
        var isE = sq.pi === pp.ebiPi; if (isE) sq.z17 = EZ + 1;
        if (sq.z17 > 0 && !b.prep17 && !(b.used > 0) && b.X - T.X < 16 && b.X - T.X > -12) prepPad(sim, b, sq);
        // 下り坂で 宙に浮いたまま 波の上を通る時も、足が 波の山（心電図の とがった所）に とどけば、ふんだことにする
        if (!(b.used > 0) && !T.onGround && T.vy > 0 && !T.slip && Math.abs(T.X - b.X) <= b.w / 2) { var gb = sim.g(b.X), pk = sq.lv === 2 ? 60 : 44;
          if (gb != null && gb !== Infinity && T.y >= gb - pk && T.y <= gb + 4) { if (sq.z17 > 0 && !b.prep17) prepPad(sim, b, sq);
            T.vy = -Math.sqrt(2 * G * (b.h || WAVE_H1)); T.u = Math.max(T.u, U0); sq.used = b.used = tS; sim.cleanJ = true; T.onGround = false; T.jumped = true; T.dj = false; T.y0air = T.y; T.roll = null; sim.emit('bounce', T.X, T.y, { si: i }); } }
        if (b.used > 0 && !b.done17) { b.done17 = 1; if (b.u17) T.u = b.u17; pp.bAir = 1;
          for (var qa = 2, ga = Infinity; qa <= 26; qa += 3) { var gq = sim.g(T.X + qa); if (gq != null && gq !== Infinity) ga = Math.min(ga, gq); } if (T.y > ga - 1.5) T.y = ga - 1.5;
          if (isE && !pp.ebiUsed) { pp.ebiUsed = true; pp.ebiT = tS; T.sprint = 2.6; pp.ebiAir = true; sim.emit('ebiJump', T.X, T.y, {}); } } }
      // エビの大ジャンプの 空中: 向こう岸の線が 描けてきたら、とどくかを 見なおして、足りなければ 少しだけ 前へ押す（遅くは しない）
      if (pp.ebiAir && !T.onGround && T.X < XT(RIV[1]) && pen > XT(RIV[1]) + 30 && sim.n % 6 === 0 && !jumpOK(sim, ZL[EZ], T.X, T.y, T.u, 0, T.vy)) { for (var ua = T.u + 6; ua <= 420; ua += 6) if (jumpOK(sim, ZL[EZ], T.X, T.y, ua, 0, T.vy)) { T.u = ua; break; } T.sprint = Math.max(T.sprint || 0, 1.2); }
      if (pp.ebiAir && !T.onGround) { var lg = pen - T.X; if (lg < 90) T.u = Math.min(T.u, 150); if (lg < 50) T.u = Math.min(T.u, 125); } // 点（いま）を 追いこさない
      if (pp.ebiAir && T.onGround && tS - pp.ebiT > 0.3) { pp.ebiAir = false; pp.bAir = 0; T.u = Math.min(T.u, 140); T.sprint = 0; } // 着地したら ひと休み（点を 追いこさないように）
      if (pp.bAir && !pp.ebiAir && T.onGround) { pp.bAir = 0; T.u = Math.min(T.u, 165); }
      // 紙の いちばん下に 描いた線へ 降りる時: sim.js の「穴から はい上がる」（rescue）が、穴でないのに 動いてしまうので、足を 線の すぐ上へ（着地は sim.js が ふつうに する）
      if (T.active && !T.onGround && T.vy > 0 && !T.slip) { var xn = T.X + T.u * C.DT, gn2 = sim.g(xn); if (gn2 != null && gn2 !== Infinity && gn2 > C.BOT - 8 && T.y + T.vy * C.DT * 1.5 > C.BOT - 4.5 && T.y < gn2 && !sim.isHole(T.X)) T.y = gn2 - 0.3; }
    },
    kinds: {}
  };
  function findKind(sim, k) { for (var i = 0; i < sim.obs.length; i++) if (sim.obs[i].kind === k) return sim.obs[i]; return null; }
  function findN(sim, n) { for (var i = 0; i < sim.obs.length; i++) { var o = sim.obs[i]; if (o.data && o.data.n === n) return o; } return null; }
  P17._zl = ZL;

  // ================= 絵（画面だけ。Node では呼ばれない） =================
  // 色鉛筆・水彩・ボールペンの手描き。食べ物は、あたたかい色と、白く ぬり残した つやで
  var wc = K.wc, SPR = {}, PAT = {}, V = { sim: null };
  var INK = '#2b2622', RED = '#c8341f';
  function vs(sim) { if (V.sim !== sim) V = { sim: sim, snatch: null, beats: [], pops: [], furiFx: [], noriFx: null, ebiFx: -9, pudFx: -9, lidFx: -9, soyFx: [], tipT: -9, hits: [] }; return V; }
  function T2(ja, en) { return K.T ? K.T(ja, en) : ja; }
  function txt(x, s, px, py, size, o) { if (K.sceneText) K.sceneText(x, s, px, py, size, o); }
  function fxT(name) { for (var i = 0; i < st.fx.length; i++) if (st.fx[i][1] === name) return st.fx[i][0]; return null; }
  function sm(a, b, v) { return K.smooth((v - a) / (b - a)); }
  function rgba(c, a) { return wc.rgba(c, a); }
  // 毎コマの線: 二度がき（ch2fx と同じ）
  function pen(x, pts, col, w, seed, close) { var k, i; x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = col; for (k = 0; k < 2; k++) { x.globalAlpha *= k ? 0.55 : 1; x.lineWidth = w * (k ? 0.6 : 1); x.beginPath(); for (i = 0; i < pts.length; i++) { var px = pts[i][0] + (H(i, k + 2, seed) - 0.5) * w * 1.2, py = pts[i][1] + (H(i, k + 5, seed) - 0.5) * w * 1.2; if (i) x.lineTo(px, py); else x.moveTo(px, py); } if (close) x.closePath(); x.stroke(); } x.restore(); }
  // ---------- 絵の素（はじめに一度だけ描いて、とっておく） ----------
  function sub(P, step) { var out = [P[0]], i, k; for (i = 1; i < P.length; i++) { var a = P[i - 1], b = P[i], Ln = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(Ln / step)); for (k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return out; }
  function pl(c, pts, r, o) { // 手で引いた線（鉛筆・ペン）
    var n = o.n || 1, j = o.j == null ? 0.5 : o.j, os = o.os == null ? 1.2 : o.os, P = o.close ? pts.concat([pts[0]]) : pts, S = sub(P, o.step || 6), k, i;
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    for (k = 0; k < n; k++) { var dx = (r() - 0.5) * j * 1.4, dy = (r() - 0.5) * j * 1.4, L0 = S.length - 1; c.strokeStyle = rgba(o.c || INK, (o.a == null ? 0.6 : o.a) * (k ? 0.5 : 1)); c.lineWidth = (o.w || 1) * (k ? 0.7 : 1) * (0.9 + 0.2 * r()); c.beginPath();
      for (i = 0; i <= L0; i++) { var x = S[i][0] + dx + (r() - 0.5) * j, y = S[i][1] + dy + (r() - 0.5) * j; if (!o.close && os && L0 > 0 && (i === 0 || i === L0)) { var a = S[i === 0 ? 1 : L0 - 1], d = Math.hypot(S[i][0] - a[0], S[i][1] - a[1]) || 1, e = os * r(); x += (S[i][0] - a[0]) / d * e; y += (S[i][1] - a[1]) / d * e; } if (i) c.lineTo(x, y); else c.moveTo(x, y); }
      c.stroke(); }
    c.restore();
  }
  function pth(c, P) { c.beginPath(); c.moveTo(P[0][0], P[0][1]); for (var i = 1; i < P.length; i++) c.lineTo(P[i][0], P[i][1]); c.closePath(); }
  function fillP(c, P, col, a) { c.fillStyle = rgba(col, a == null ? 1 : a); pth(c, P); c.fill(); }
  function wash(c, P, col, a, r, o) { wc.wash(c, P, Object.assign({ c: col, a: a, n: 5, v: 0.05, r: r, d: 2 }, o || {})); }
  function hatch(c, poly, o) { // 色鉛筆の斜線（形の中だけ）
    var r = o.r, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; poly.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    var ang = o.ang == null ? -1 : o.ang, ca = Math.cos(ang), sa = Math.sin(ang), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 2, gap = o.gap || 3, d;
    c.save(); if (o.mul) c.globalCompositeOperation = 'multiply'; pth(c, poly); c.clip(); c.lineCap = 'round';
    for (d = -R; d <= R; d += gap * (0.8 + 0.4 * r())) { var px = cx - sa * d, py = cy + ca * d, s0 = -R * (0.9 + 0.2 * r()), s1 = R * (0.9 + 0.2 * r()); c.strokeStyle = rgba(o.c || '#4a4c58', (o.a == null ? 0.2 : o.a) * (0.6 + 0.5 * r())); c.lineWidth = (o.w || 0.8) * (0.8 + 0.4 * r()); c.beginPath(); c.moveTo(px + ca * s0, py + sa * s0); c.lineTo(px + ca * s1 + (r() - 0.5) * 1.2, py + sa * s1 + (r() - 0.5) * 1.2); c.stroke(); }
    c.restore();
  }
  function ring(cx, cy, rx, ry, n, a0, a1) { var p = [], i; a0 = a0 || 0; a1 = a1 == null ? 6.2832 : a1; for (i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; }
  function rotP(p, a, ox, oy) { var ca = Math.cos(a), sa = Math.sin(a); return p.map(function (q) { var x = q[0] - ox, y = q[1] - oy; return [ox + x * ca - y * sa, oy + x * sa + y * ca]; }); }
  function blob(x, y, rx, ry, n, r, j) { return wc.blobPts(x, y, rx, ry, n, r, j); }
  function spr(key, w, h, ax, ay, draw) {
    if (SPR[key]) return SPR[key]; if (!wc || typeof document === 'undefined') return null;
    var S = 2, c = wc.canvas(w * S, h * S), x = c.getContext('2d'), seed = 7, i; for (i = 0; i < key.length; i++) seed = (seed * 31 + key.charCodeAt(i)) % 100003;
    x.scale(S, S); x.translate(ax, ay); draw(x, wc.rng(seed)); return (SPR[key] = { c: c, w: w, h: h, ax: ax, ay: ay });
  }
  function blit(ctx, s, x, y, sx, sy, rot) { if (!s) return; ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(sx == null ? 1 : sx, sy == null ? (sx == null ? 1 : sx) : sy); ctx.drawImage(s.c, -s.ax, -s.ay, s.w, s.h); ctx.restore(); }
  function sesame(c, r, x, y, a, col, s) { var P = rotP([[x, y - 2.4 * s], [x + 1.2 * s, y - 0.4 * s], [x + 0.8 * s, y + 1.6 * s], [x, y + 2.2 * s], [x - 0.8 * s, y + 1.6 * s], [x - 1.2 * s, y - 0.4 * s]], a, x, y); fillP(c, P, col, 0.9); pl(c, P, r, { c: '#3a302a', a: 0.4, w: 0.5, j: 0.1, step: 2, close: true, os: 0 }); }
  function grain(c, r, x, y, s, a) { var P = rotP(ring(x, y, s, s * 0.52, 10), a, x, y); fillP(c, P, '#fffdf7', 0.96); pl(c, P, r, { c: '#b3ab9a', a: 0.55, w: 0.55, j: 0.1, step: 2, close: true, os: 0 }); }

  // からあげ（ごつごつの衣、こげ色、油のつや）。まん中が 0
  function sKara(v) { return spr('kara' + v, 64, 64, 32, 32, function (c, r) {
    var P = blob(0, 0, 23, 20, 16, r, 0.36), i;
    wash(c, P, '#c97b2c', 0.96, r, { n: 7, v: 0.08, c2: '#a75a1b', base: 0.6 });
    c.save(); pth(c, P); c.clip(); hatch(c, ring(11, 11, 26, 22, 14), { r: r, c: '#6a300e', a: 0.36, gap: 1.9, ang: 0.8, w: 1.3, mul: true });
    for (i = 0; i < 18; i++) { var a = r() * 6.28, d = Math.sqrt(r()) * 17, B = blob(Math.cos(a) * d, Math.sin(a) * d * 0.85, 2.4 + r() * 3.6, 2 + r() * 2.8, 7, r, 0.5); fillP(c, B, r() < 0.5 ? '#e8a84c' : '#f3c86a', 0.78); pl(c, B.slice(0, 5), r, { c: '#7a3e14', a: 0.4, w: 0.6, j: 0.2, step: 3, os: 0 }); }
    for (i = 0; i < 34; i++) { var a2 = r() * 6.28, d2 = Math.sqrt(r()) * 19; fillP(c, ring(Math.cos(a2) * d2, Math.sin(a2) * d2 * 0.88, 0.6 + r() * 0.9, 0.5 + r() * 0.7, 5), '#5a280a', 0.6); }
    for (i = 0; i < 3; i++) pl(c, ring(-8 + i * 3.4, -8 + i * 2, 6.5 - i * 1.4, 3.6 - i * 0.8, 7, 3.5, 5.0), r, { c: '#fffaf0', a: 0.85 - i * 0.2, w: 1.8 - i * 0.4, j: 0.1, step: 2, os: 0 });
    c.restore(); pl(c, P, r, { c: '#5a2a0c', a: 0.82, w: 1.3, j: 0.4, step: 4, close: true, n: 2 });
  }); }
  // ミニトマト（赤いつや、へた）。まん中が 0
  function sTom() { return spr('tom', 44, 48, 22, 26, function (c, r) {
    var R = 14, P = blob(0, 0, R, R * 0.94, 18, r, 0.05), i;
    wash(c, P, '#e8493a', 0.96, r, { n: 6, v: 0.04, c2: '#d0362c', base: 0.6 });
    c.save(); pth(c, P); c.clip(); hatch(c, ring(7, 8, 16, 14, 12), { r: r, c: '#8e2420', a: 0.34, gap: 1.7, ang: 0.9, w: 1.1, mul: true }); c.restore();
    fillP(c, rotP(ring(-5, -5.5, 4.8, 2.6, 10), -0.6, -5, -5.5), '#fff8f0', 0.92); fillP(c, ring(0.5, -9, 1.4, 1, 6), '#fff8f0', 0.75);
    pl(c, P, r, { c: '#962520', a: 0.75, w: 1.1, j: 0.25, step: 4, close: true });
    var top = -R * 0.9; for (i = 0; i < 5; i++) { var a = i / 5 * 6.2832 + 0.3; wc.brush(c, [[0, top], [Math.cos(a) * 4, top + Math.sin(a) * 1.6 + 0.6], [Math.cos(a) * 7.5, top + Math.sin(a) * 2.6 + 1.6]], { w0: 2.8, w1: 0.6, c: '#4f8a2e', a: 0.95, r: r, rough: 0.1 }); }
    pl(c, [[0, top], [1.4, top - 5.5]], r, { c: '#3f6a22', a: 0.9, w: 1.5, j: 0.1, os: 0 });
  }); }
  // エビフライ（パン粉の衣・赤いしっぽ・タルタル）。右のはしの下（川のふち）が 0。体の長さ 100
  function sEbi() { return spr('ebi', 150, 76, 126, 60, function (c, r) {
    var top = [], bot = [], i, n = 20;
    for (i = 0; i <= n; i++) { var f = i / n, x = -112 + f * 106, lift = 12 * K.smooth((f - 0.6) / 0.4), th = 7 + 6 * Math.sin(Math.PI * Math.min(1, 0.25 + 0.75 * (1 - f))); top.push([x, -11 - lift - th]); bot.push([x, -11 - lift + th * 0.85 + (f < 0.6 ? 0 : 2)]); }
    var B = top.concat(bot.reverse());
    c.save(); c.globalAlpha = 0.16; fillP(c, [[-110, 0], [-8, 0], [-4, 3], [-108, 4]], '#3a2a20'); c.restore();
    wash(c, B, '#e0a446', 0.96, r, { n: 7, v: 0.04, c2: '#cd8c30', base: 0.6 });
    c.save(); pth(c, B); c.clip(); hatch(c, B.map(function (p) { return [p[0], p[1] + 6]; }), { r: r, c: '#9a5a1a', a: 0.3, gap: 2, ang: 0.6, w: 1.1, mul: true });
    for (i = 0; i < 70; i++) { var px = -112 + r() * 106, py = -30 + r() * 26, Q = blob(px, py, 1.4 + r() * 2.2, 1 + r() * 1.6, 5, r, 0.6); fillP(c, Q, r() < 0.55 ? '#f6d384' : '#b8782a', 0.8); }
    for (i = 0; i < 4; i++) pl(c, [[-100 + i * 8, -26 + i], [-74 + i * 9, -28 + i]], r, { c: '#fff6dc', a: 0.7 - i * 0.12, w: 1.4, j: 0.2, step: 4, os: 0 }); c.restore();
    pl(c, B, r, { c: '#7a4a18', a: 0.75, w: 1.2, j: 0.4, step: 4, close: true, n: 2 });
    // しっぽ（赤い扇）: 右上へ はねあがる
    var Tl = [[-10, -24], [2, -40], [10, -52], [18, -46], [24, -36], [20, -30], [12, -24], [2, -18]]; wash(c, Tl, '#e2553a', 0.95, r, { n: 5, v: 0.04, c2: '#c83a2a' });
    for (i = 0; i < 4; i++) pl(c, [[-6, -22], [8 + i * 4, -50 + i * 6]], r, { c: '#8a2416', a: 0.6, w: 0.8, j: 0.2, step: 4, os: 0 });
    pl(c, Tl, r, { c: '#7a2216', a: 0.75, w: 1.1, j: 0.3, step: 3, close: true });
    // タルタルソース（白に、きゅうりと たまご）
    var Tt = blob(-62, -30, 16, 5.5, 12, r, 0.3); wash(c, Tt, '#fbf7ea', 0.95, r, { n: 4, v: 0.08 }); for (i = 0; i < 9; i++) fillP(c, ring(-74 + r() * 26, -31 + r() * 4, 1.2, 0.9, 5), r() < 0.5 ? '#7ab04a' : '#f2cf5a', 0.9); pl(c, Tt, r, { c: '#a89c80', a: 0.5, w: 0.7, j: 0.2, step: 3, close: true });
  }); }
  // プリン（お皿・カスタード・カラメル・さくらんぼ）。下のまん中が 0。上の面は −28
  function sPud() { return spr('pud', 100, 74, 50, 66, function (c, r) {
    var Pl = ring(0, -3, 46, 7.5, 24), i; hatch(c, ring(5, 1, 46, 6, 16), { r: r, a: 0.16, gap: 2 }); wash(c, Pl, '#e9f1f5', 0.96, r, { n: 3, v: 0.02 }); pl(c, ring(0, -4, 36, 5, 20, 3.3, 6.1), r, { c: '#9fb4c2', a: 0.45, w: 0.8, step: 5, os: 0 }); pl(c, Pl, r, { c: '#6f8496', a: 0.55, w: 0.9, close: true, step: 6 });
    var Bd = [[-30, -5], [-27, -14], [-23, -24], [-21, -28], [21, -28], [23, -24], [27, -14], [30, -5], [0, -3]];
    wash(c, Bd, '#f7d66e', 0.97, r, { n: 6, v: 0.03, c2: '#f0c450', base: 0.65 }); hatch(c, [[6, -4], [14, -28], [21, -28], [30, -5]], { r: r, c: '#c98a2a', a: 0.3, gap: 1.8, ang: 1.2, mul: true });
    for (i = 0; i < 3; i++) pl(c, [[-24 + i * 3, -9 - i * 5], [-21 + i * 2, -20 - i * 2]], r, { c: '#fffbea', a: 0.8 - i * 0.2, w: 1.5, j: 0.1, os: 0 });
    var Cr = [[-22, -29], [22, -29], [23.5, -24], [20, -22], [17, -16], [14, -22], [7, -21], [3, -14], [-1, -21], [-8, -22], [-12, -18], [-15, -23], [-22.5, -24]];
    wash(c, Cr, '#8a4216', 0.96, r, { n: 5, v: 0.02, c2: '#a85a22', base: 0.6 }); pl(c, [[-16, -27], [-4, -27.5]], r, { c: '#f6c890', a: 0.75, w: 1.4, j: 0.1, os: 0 });
    pl(c, Bd.slice(0, 8), r, { c: '#a8742a', a: 0.7, w: 1.1, j: 0.3, step: 4 }); pl(c, Cr, r, { c: '#4a200a', a: 0.6, w: 0.9, j: 0.2, step: 3, close: true });
    // さくらんぼ（右よりに）
    var Ch = blob(10, -34, 5.2, 5, 10, r, 0.05); wash(c, Ch, '#d42a3a', 0.96, r, { n: 4 }); fillP(c, ring(8.4, -35.8, 1.6, 1, 6), '#fff0f0', 0.9); pl(c, Ch, r, { c: '#7a1420', a: 0.7, w: 0.8, close: true, step: 3 }); pl(c, [[10, -39], [14, -48], [19, -52]], r, { c: '#5a7a2a', a: 0.85, w: 1.1, j: 0.1, os: 0 });
  }); }
  // しょうゆさし（魚の形。中に しょうゆ。口は左で、赤いふた）。まん中が 0
  function sFish() { return spr('fish', 140, 76, 70, 38, function (c, r) {
    var B = [[-44, 0], [-40, -10], [-26, -18], [-6, -21], [14, -18], [30, -9], [40, -17], [52, -24], [48, 0], [52, 24], [40, 17], [30, 9], [14, 18], [-6, 21], [-26, 18], [-40, 10]], i;
    hatch(c, B.map(function (p) { return [p[0] + 4, p[1] + 6]; }), { r: r, a: 0.12, gap: 2 });
    fillP(c, B, '#f6f4ee', 0.62);
    c.save(); pth(c, B); c.clip(); var So = [[-46, -4], [-20, -7], [10, -5], [34, -3], [60, -6], [60, 30], [-46, 30]]; wash(c, So, '#5a2812', 0.9, r, { n: 5, v: 0.02, c2: '#3e1a0a', base: 0.6 }); pl(c, [[-40, -4], [-10, -6.5], [20, -4.5], [40, -3]], r, { c: '#c8905a', a: 0.6, w: 1, j: 0.2, os: 0 });
    pl(c, [[-30, -14], [-4, -17], [18, -14]], r, { c: '#ffffff', a: 0.85, w: 2, j: 0.2, os: 0 }); c.restore();
    pl(c, B, r, { c: '#6a7c8e', a: 0.78, w: 1.2, j: 0.3, step: 4, close: true, n: 2 });
    pl(c, [[-26, -14], [-22, 0], [-26, 14]], r, { c: '#6a7c8e', a: 0.55, w: 0.9, j: 0.2, os: 0 }); for (i = 0; i < 3; i++) pl(c, [[36, -8 + i * 8], [48, -16 + i * 16]], r, { c: '#6a7c8e', a: 0.4, w: 0.7, j: 0.2, os: 0 });
    pl(c, [[2, 18], [8, 28], [16, 20]], r, { c: '#6a7c8e', a: 0.5, w: 0.8, j: 0.2, os: 0 });
    fillP(c, ring(-33, -6, 5, 5, 12), '#ffffff', 0.96); fillP(c, ring(-34, -5.5, 2.6, 2.8, 10), '#1c1a1e', 0.95); fillP(c, ring(-35, -6.8, 0.9, 0.9, 6), '#ffffff', 1); pl(c, ring(-33, -6, 5, 5, 12), r, { c: '#4a5a6a', a: 0.7, w: 0.8, step: 2, os: 0 });
    pl(c, [[-39, -13], [-29, -12.5]], r, { c: '#2a2a32', a: 0.8, w: 1.6, j: 0.1, os: 0 }); // まゆ（ねらう顔）
    var Cp = [[-58, -6], [-44, -7], [-44, 7], [-58, 6]]; wash(c, Cp, '#d8394a', 0.96, r, { n: 4, v: 0.01 }); for (i = 0; i < 4; i++) pl(c, [[-55 + i * 3.4, -6], [-55 + i * 3.4, 6]], r, { c: '#8a1a24', a: 0.5, w: 0.7, j: 0.1, os: 0 }); pl(c, Cp, r, { c: '#7a1420', a: 0.7, w: 0.9, close: true, step: 3 });
    fillP(c, [[-58, -2.4], [-63, -1.4], [-63, 1.4], [-58, 2.4]], '#c02a3a', 0.95);
  }); }
  // 弁当のふた（まげわっぱ。たてに立つ）。下のまん中が 0。高さ 120
  function sLid() { return spr('lid', 54, 140, 27, 132, function (c, r) {
    var W = 30, Hh = 120, P = [[-W / 2, 0], [-W / 2 - 1, -Hh + 6], [-W / 2 + 3, -Hh], [W / 2 - 3, -Hh], [W / 2 + 1, -Hh + 6], [W / 2, 0]], i, k;
    hatch(c, [[W / 2, 0], [W / 2 + 10, 0], [W / 2 + 6, -Hh * 0.6], [W / 2, -Hh * 0.7]], { r: r, a: 0.16, gap: 2 });
    wash(c, P, '#e0b888', 0.97, r, { n: 6, v: 0.02, c2: '#d3a473', base: 0.7 });
    for (i = 0; i < 7; i++) { var gx = -W / 2 + 3 + i * 4.2, G = []; for (k = 0; k <= 12; k++) G.push([gx + 1.4 * Math.sin(k * 0.9 + i), -2 - k * (Hh - 6) / 12]); pl(c, G, r, { c: '#a87648', a: 0.32, w: 0.7, j: 0.3, step: 8, os: 0 }); }
    hatch(c, [[W / 2 - 7, -Hh + 2], [W / 2, -Hh + 4], [W / 2, 0], [W / 2 - 7, 0]], { r: r, c: '#8a5a30', a: 0.34, gap: 1.6, ang: 1.3 });
    [-26, -64, -100].forEach(function (y) { var S = [[-W / 2, y - 5], [W / 2, y - 5], [W / 2, y + 5], [-W / 2, y + 5]]; wash(c, S, '#7a4a2e', 0.75, r, { n: 3, v: 0.01 }); for (k = 0; k < 6; k++) pl(c, [[-W / 2 + 2 + k * 5, y - 4], [-W / 2 + 5 + k * 5, y + 4]], r, { c: '#3e2214', a: 0.7, w: 1, j: 0.1, os: 0 }); });
    pl(c, [[-W / 2 + 3, -Hh + 4], [-W / 2 + 2, -6]], r, { c: '#fff3dc', a: 0.6, w: 1.2, j: 0.2, step: 10, os: 0 });
    pl(c, P, r, { c: '#5e3a1e', a: 0.8, w: 1.2, j: 0.3, step: 6, close: true, n: 2 });
  }); }
  // ふりかけの びん（さかさまに ふる。口に穴）。まん中が 0
  function sBottle() { return spr('bottle', 96, 150, 48, 75, function (c, r) {
    var B = [[-26, -58], [26, -58], [30, -50], [30, 30], [24, 38], [-24, 38], [-30, 30], [-30, -50]], i;
    fillP(c, B, '#f8f4e8', 0.6);
    c.save(); pth(c, B); c.clip(); for (i = 0; i < 160; i++) { var x = -28 + r() * 56, y = -2 + r() * 40; fillP(c, ring(x, y, 1.2 + r() * 1.4, 0.9 + r(), 5), ['#f2c94a', '#e8a838', '#3f6a2a', '#fbf4dc', '#f39a7c'][Math.floor(r() * 5)], 0.85); } c.restore();
    var Lb = [[-30, -44], [30, -44], [30, -8], [-30, -8]]; wash(c, Lb, '#f4d24e', 0.95, r, { n: 4, v: 0.01 }); hatch(c, [[-30, -16], [30, -16], [30, -8], [-30, -8]], { r: r, c: '#d8394a', a: 0.6, gap: 1.4, ang: 0.2, w: 1.2 });
    for (i = 0; i < 5; i++) fillP(c, ring(-20 + i * 10, -36, 2.4, 2, 6), i % 2 ? '#3f6a2a' : '#e8a838', 0.9);
    pl(c, [[-30, -44], [30, -44]], r, { c: '#8a6a1a', a: 0.6, w: 0.9, os: 0 }); pl(c, [[-30, -8], [30, -8]], r, { c: '#8a6a1a', a: 0.6, w: 0.9, os: 0 });
    pl(c, [[-22, -54], [-22, 30]], r, { c: '#ffffff', a: 0.75, w: 2.4, j: 0.2, step: 10, os: 0 }); pl(c, B, r, { c: '#7a8a9a', a: 0.75, w: 1.2, j: 0.3, step: 5, close: true });
    var Cp = [[-24, 38], [24, 38], [22, 56], [-22, 56]]; wash(c, Cp, '#d8394a', 0.96, r, { n: 4, v: 0.01 }); for (i = 0; i < 7; i++) fillP(c, ring(-15 + i * 5, 52, 1.4, 1.2, 6), '#5a1418', 0.9); pl(c, Cp, r, { c: '#7a1420', a: 0.7, w: 1, close: true, step: 4 });
  }); }
  // ふりかけの かたまり（たまご・のり・ごま／さけ／のりごま）
  function sClump(v) { return spr('clump' + v, 42, 42, 21, 21, function (c, r) {
    var cols = [['#f4ca48', '#e9a836', '#3f6a2a', '#fbf4dc'], ['#f49a7a', '#e2785a', '#3f6a2a', '#fbf4dc'], ['#26301f', '#3e4a2e', '#f6e9c6', '#d8c08c']][v], i;
    for (i = 0; i < 52; i++) { var a = r() * 6.28, d = Math.sqrt(r()) * 13, x = Math.cos(a) * d, y = Math.sin(a) * d * 0.9, k = r();
      if (k < 0.5) { var P = blob(x, y, 1.7 + r() * 1.5, 1.4 + r() * 1.2, 6, r, 0.5); fillP(c, P, cols[r() < 0.6 ? 0 : 1], 0.95); pl(c, P, r, { c: '#6a4a1a', a: 0.35, w: 0.5, close: true, step: 2, j: 0.1, os: 0 }); }
      else if (k < 0.8) fillP(c, rotP([[x - 2.6, y - 1.4], [x + 2.4, y - 1.8], [x + 2.8, y + 1.2], [x - 1.8, y + 1.8]], r() * 3, x, y), cols[2], 0.92);
      else sesame(c, r, x, y, r() * 6, cols[3], 0.65); }
  }); }
  // 最後の段（まげわっぱの中に、ご飯。のりの心電図と、梅干し）。左上が 0。中の ご飯の左上は (16,16)
  var TIER = { w: 400, h: 200 }, ECGQ = [0, 0, 0, -6, -2, 0, 0, 8, -48, 30, 0, 0, -10, -12, -4, 0, 0, 0];
  function tierPts() { var out = [], i, k, x0 = 34, y0 = 96; for (i = 0; i < 3; i++) for (k = 0; k < ECGQ.length; k++) out.push([x0 + i * 112 + k * 6.2, y0 + ECGQ[k]]); out.push([x0 + 3 * 112, y0]); return out; }
  function sTier() { return spr('tier', TIER.w + 20, TIER.h + 20, 10, 10, function (c, r) {
    var W = TIER.w, Hh = TIER.h, i, R = 26;
    function rr(x, y, w, h, q) { var p = []; p = p.concat(ring(x + w - q, y + q, q, q, 6, -1.5708, 0), ring(x + w - q, y + h - q, q, q, 6, 0, 1.5708), ring(x + q, y + h - q, q, q, 6, 1.5708, 3.1416), ring(x + q, y + q, q, q, 6, 3.1416, 4.7124)); return p; }
    var O = rr(0, 0, W, Hh, R), I = rr(14, 14, W - 28, Hh - 28, R - 10);
    hatch(c, rr(6, 8, W, Hh, R), { r: r, a: 0.2, gap: 2.4 });
    wash(c, O, '#d9ad76', 0.97, r, { n: 6, v: 0.02, c2: '#cb9a62', base: 0.7 });
    for (i = 0; i < 9; i++) pl(c, ring(W / 2, Hh / 2, W / 2 - 3 - i * 1.4, Hh / 2 - 3 - i * 1.4, 40), r, { c: '#a87444', a: 0.16, w: 0.7, j: 0.6, step: 20, os: 0 });
    wash(c, I, '#fffdf5', 0.98, r, { n: 4, v: 0.01 }); hatch(c, I, { r: r, c: '#cfc4ae', a: 0.12, gap: 3, ang: 0.4 });
    c.save(); pth(c, I); c.clip(); hatch(c, rr(14, 14, W - 28, 16, 8), { r: r, c: '#b8ab94', a: 0.25, gap: 1.8, ang: -0.2 }); for (i = 0; i < 340; i++) grain(c, r, 16 + r() * (W - 32), 16 + r() * (Hh - 32), 3 + r() * 1.3, r() * 3); c.restore();
    pl(c, O, r, { c: '#6a4426', a: 0.75, w: 1.3, step: 10, close: true, n: 2 }); pl(c, I, r, { c: '#8a6440', a: 0.55, w: 1, step: 10, close: true });
    // 桜の皮の とじめ
    var Sx = W - 46; wash(c, [[Sx, 0], [Sx + 18, 0], [Sx + 18, 14], [Sx, 14]], '#6a3e26', 0.85, r, { n: 3 }); for (i = 0; i < 5; i++) pl(c, [[Sx + 2 + i * 3.6, 2], [Sx + 4 + i * 3.6, 12]], r, { c: '#2e180c', a: 0.7, w: 0.9, os: 0 });
    // のりの線（父が切って のせた）: 太い のりの帯に、ちりめんの しわ
    var E = tierPts(); wc.brush(c, E, { w0: 7.5, w1: 6.5, c: '#1d2719', a: 0.95, r: r, rough: 0.12 }); pl(c, E, r, { c: '#3e4d32', a: 0.5, w: 0.8, j: 0.8, step: 3, os: 0 }); for (i = 0; i < 40; i++) { var q = E[Math.floor(r() * E.length)]; pl(c, [[q[0] - 2, q[1] - 2], [q[0] + 2, q[1] + 1]], r, { c: '#55663f', a: 0.5, w: 0.6, os: 0 }); }
    // 梅干し（右下）と、ごま
    var U = blob(W - 62, Hh - 50, 15, 14, 16, r, 0.12); wash(c, U, '#d84a5a', 0.95, r, { n: 6, v: 0.06, c2: '#b8303f' }); for (i = 0; i < 6; i++) { var b = r() * 6.28; pl(c, ring(W - 62 + Math.cos(b) * 6, Hh - 50 + Math.sin(b) * 6, 4 + r() * 3, 1.6, 6, b, b + 2.2), r, { c: '#8e2836', a: 0.55, w: 0.8, os: 0 }); } fillP(c, ring(W - 67, Hh - 55, 3.4, 1.8, 8), '#fdf0ea', 0.85); pl(c, U, r, { c: '#8e2836', a: 0.65, w: 1, step: 3, close: true });
    for (i = 0; i < 18; i++) sesame(c, r, 40 + r() * (W - 120), 130 + r() * 44, r() * 6, r() < 0.7 ? '#3a302a' : '#efe2c0', 0.8);
  }); }
  // 梅干し（お日さま・ちいさな梅）
  function sUme(R) { return spr('ume' + R, R * 4, R * 4, R * 2, R * 2, function (c, r) {
    var P = blob(0, 0, R, R * 0.94, 18, r, 0.12), i; wash(c, P, '#d9505f', 0.8, r, { n: 6, v: 0.08, c2: '#c23a4a' }); hatch(c, P, { r: r, c: '#a8303f', a: 0.3, gap: 2, ang: 0.9, mul: true });
    for (i = 0; i < 9; i++) { var b = r() * 6.28, e = R * (0.2 + r() * 0.55); pl(c, ring(Math.cos(b) * e, Math.sin(b) * e, R * (0.14 + r() * 0.12), R * 0.08, 6, b, b + 2.2), r, { c: '#8e2836', a: 0.55, w: 0.9, j: 0.2, step: 3, os: 0 }); }
    fillP(c, rotP(ring(-R * 0.36, -R * 0.38, R * 0.22, R * 0.11, 8), -0.7, -R * 0.36, -R * 0.38), '#fdf3ec', 0.8); pl(c, P, r, { c: '#8e2836', a: 0.6, w: 1.1, j: 0.3, step: 4, close: true });
  }); }
  // 道の下地の模様（卵焼き・ご飯）。くり返しの小さな紙
  function pattern(ctx, key, draw) { if (PAT[key] !== undefined) return PAT[key]; var s = spr(key, 128, 128, 0, 0, draw); PAT[key] = s ? ctx.createPattern(s.c, 'repeat') : null; return PAT[key]; }
  function patOmu(ctx) { return pattern(ctx, 'patOmu', function (c, r) {
    var i, k; c.fillStyle = '#f6d468'; c.fillRect(0, 0, 128, 128); hatch(c, [[0, 0], [128, 0], [128, 128], [0, 128]], { r: r, c: '#eab84a', a: 0.32, gap: 3, ang: -0.2, w: 1.4 });
    for (i = 0; i < 9; i++) { var y = 6 + i * 14 + r() * 4, P = []; for (k = 0; k <= 16; k++) P.push([k * 8, y + 2.4 * Math.sin(k * 0.8 + i) + (r() - 0.5)]); pl(c, P, r, { c: '#d79a34', a: 0.42, w: 0.9, j: 0.3, step: 8, os: 0 }); }
    for (i = 0; i < 26; i++) fillP(c, ring(r() * 128, r() * 128, 1.5 + r() * 2.6, 1 + r() * 1.4, 7), '#fbe8a4', 0.6);
  }); }
  function patRice(ctx) { return pattern(ctx, 'patRice', function (c, r) {
    var i; c.fillStyle = '#fffdf6'; c.fillRect(0, 0, 128, 128); hatch(c, [[0, 0], [128, 0], [128, 128], [0, 128]], { r: r, c: '#d6ccb8', a: 0.14, gap: 3.4, ang: 0.4 });
    for (i = 0; i < 120; i++) { var x = r() * 128, y = r() * 128; grain(c, r, x, y, 3 + r() * 1.2, r() * 3); }
  }); }
  function patAt(p, ctx, sim, SX) { if (!p) return; var ox = SX(0) % 128; if (p.setTransform && typeof DOMMatrix !== 'undefined') p.setTransform(new DOMMatrix([0.5, 0, 0, 0.5, ox, 0])); }
  // 線の下を、道の時刻 t0〜t1 のあいだ ぬる。cb(seg) で ふちの飾り
  function skin(ctx, sim, SX, t0, t1, fillSt, cb) {
    var cam = sim.penX(), xa = Math.max(-8, SX(XT(t0))), xb = Math.min(C.NOW_X, SX(XT(t1))), seg = [], segs = [], x; if (xb <= xa) return;
    for (x = xa; x <= xb + 0.01; x += 4) { var X = cam + x - C.NOW_X, v = sim.trailAt(X); if (v == null || sim.isHole(X)) { if (seg.length > 1) segs.push(seg); seg = []; continue; } seg.push([x, v + 4.5, X]); }
    if (seg.length > 1) segs.push(seg);
    segs.forEach(function (P) { ctx.save(); ctx.beginPath(); ctx.moveTo(P[0][0], 512); for (var i = 0; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]); ctx.lineTo(P[P.length - 1][0], 512); ctx.closePath(); ctx.fillStyle = fillSt; ctx.fill(); ctx.restore(); if (cb) cb(P); });
  }
  // 箸（赤いぬりと、木の先）。先が (x,y)。open で ひらく
  function chop(ctx, x, y, open, ang, len) { var k, L = len || 460, Lt = L * 0.26; ctx.save(); ctx.translate(x, y); ctx.rotate(ang || 0.32); for (k = 0; k < 2; k++) { var dx = (k ? 1 : -1) * (3 + open * 9); ctx.save(); ctx.rotate((k ? 1 : -1) * open * 0.05); ctx.fillStyle = '#e8cc9e'; ctx.beginPath(); ctx.moveTo(dx - 1.6, 0); ctx.lineTo(dx + 1.6, 0); ctx.lineTo(dx + 3.2, -Lt); ctx.lineTo(dx - 3.2, -Lt); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#b8443e'; ctx.beginPath(); ctx.moveTo(dx - 3.2, -Lt); ctx.lineTo(dx + 3.2, -Lt); ctx.lineTo(dx + 5, -L); ctx.lineTo(dx - 5, -L); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#c9a44a'; ctx.fillRect(dx - 4.4, -L * 0.86, 8.8, 3); ctx.fillRect(dx - 4.6, -L * 0.82, 9.2, 1.6); ctx.restore(); pen(ctx, [[dx - 1.6, 0], [dx - 5, -L]], '#5a2a1e', 1.1, 900 + k); pen(ctx, [[dx + 1.6, 0], [dx + 5, -L]], '#5a2a1e', 1.1, 910 + k); pen(ctx, [[dx - 1, -Lt - 10], [dx - 2, -L + 20]], 'rgba(255,255,255,0.5)', 1, 920 + k); } ctx.restore(); }
  function tako(ctx, s) { ctx.save(); ctx.scale(s, s); ctx.fillStyle = '#e0573c'; ctx.strokeStyle = '#9a2a18'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0, -10, 12, 11, 0, 0, 7); ctx.fill(); ctx.stroke(); for (var k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-9 + k * 6, -2); ctx.quadraticCurveTo(-10 + k * 6, 6, -13 + k * 7, 9); ctx.lineTo(-7 + k * 6, 4); ctx.closePath(); ctx.fill(); ctx.stroke(); } ctx.fillStyle = '#2a1c18'; ctx.beginPath(); ctx.arc(-4, -11, 1.6, 0, 7); ctx.arc(4, -11, 1.6, 0, 7); ctx.fill(); ctx.restore(); }
  function steam(ctx, x, y, h, t, a, seed) { var k, i; ctx.save(); ctx.globalAlpha = a; for (k = 0; k < 3; k++) { var P = []; for (i = 0; i <= 10; i++) { var f = i / 10; P.push([x + (k - 1) * 18 + Math.sin(f * 7 + t * 3 + k * 2) * 7 * f, y - f * h - (t * 20 % 10)]); } pen(ctx, P, 'rgba(255,255,255,0.85)', 3.2, seed + k); pen(ctx, P, 'rgba(160,170,190,0.35)', 1, seed + 10 + k); } ctx.restore(); }

  // ---------- 道の上の物 ----------
  // 動く物: 動いているか、転がった角度（左へ 転がると 左まわり）
  function moving(o) { return !!(o.data && o.data.moving); }
  function rollA(o, r) { var m = o.data && o.data.mv; return m ? (o.X - m.B) / r : 0; }
  // タコさんウインナー（ch2fx の tako と同じ形。行進中は ぴょこぴょこ はねる）。原点は 足の下
  function takoArt(ctx, o, t, i) {
    var h = o.h, w = o.w, k, hop = moving(o) && !o.past ? Math.abs(Math.sin(t * 9 + i)) * 7 : 0, wig = Math.sin(t * 12 + i) * 0.12; ctx.save(); ctx.translate(0, -hop); ctx.fillStyle = '#e0573c'; ctx.strokeStyle = '#9a2a18'; ctx.lineWidth = 1.2;
    for (k = 0; k < 4; k++) { var lx = -w * 0.36 + k * w * 0.24, sd = k < 2 ? -1 : 1; ctx.beginPath(); ctx.moveTo(lx - 3, -h * 0.42); ctx.quadraticCurveTo(lx + sd * 2, -h * 0.12, lx + sd * (7 + 3 * wig * 10), -1); ctx.quadraticCurveTo(lx + sd * (11 + wig * 10), -6, lx + sd * 7, -9); ctx.quadraticCurveTo(lx + sd * 3, -h * 0.2, lx + 3, -h * 0.42); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(0, -h * 0.62, w * 0.5, h * 0.4, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,200,170,0.55)'; ctx.beginPath(); ctx.ellipse(-w * 0.16, -h * 0.82, w * 0.16, h * 0.09, -0.3, 0, 7); ctx.fill();
    pen(ctx, [[-w * 0.46, -h * 0.4], [0, -h * 0.36], [w * 0.46, -h * 0.4]], '#9a2a18', 1.1, 321 + i);
    ctx.fillStyle = '#2a1c18'; ctx.beginPath(); ctx.arc(-w * 0.16, -h * 0.62, 2.1, 0, 7); ctx.arc(w * 0.16, -h * 0.62, 2.1, 0, 7); ctx.fill(); pen(ctx, [[-w * 0.08, -h * 0.5], [0, -h * 0.47], [w * 0.08, -h * 0.5]], '#5a1a10', 1.2, 320 + i);
    // 行進の 足あと（ちょこちょこ）
    if (moving(o) && !o.past) { ctx.globalAlpha *= 0.5; pen(ctx, [[w * 0.55 + 4, hop - 3], [w * 0.55 + 12, hop - 4]], '#9a2a18', 1.1, 330 + i); pen(ctx, [[w * 0.55 + 9, hop - 8], [w * 0.55 + 16, hop - 9]], '#9a2a18', 1, 331 + i); }
    ctx.restore();
  }
  P17.kinds.tako17 = function (ctx, o, sim, t, i) { takoArt(ctx, o, t, i); };
  P17.kinds.karaage = function (ctx, o, sim, t, i) {
    var v = vs(sim), r = o.h / 2 + 3, ang = rollA(o, r), sn = v.snatch && v.snatch.i === i ? v.snatch : null, s = sKara(i % 3), lift = 0;
    if (sn) { var u = sim.tReal - sn.t; if (u > 1.3) return; lift = u < 0.35 ? 0 : 520 * Math.pow((u - 0.35) / 0.95, 2); ctx.translate(sn.X - sim.obsX(o), 0); ang = sn.ang; }
    ctx.save(); ctx.globalAlpha *= 0.22; ctx.fillStyle = '#3a2410'; ctx.beginPath(); ctx.ellipse(0, -1, r * 0.95, 4, 0, 0, 7); ctx.fill(); ctx.restore();
    blit(ctx, s, 0, -r - lift, r / 22, r / 22 * 0.94, ang);
    if (!sn && moving(o) && !o.past) { ctx.save(); ctx.globalAlpha *= 0.45; for (var k = 0; k < 3; k++) pen(ctx, [[r + 6 + k * 7, -r * 0.4 - k * 6], [r + 18 + k * 9, -r * 0.4 - k * 6]], '#8a5a2a', 1.4, 600 + i * 3 + k); ctx.restore(); }
    if (!o.past && H(Math.floor(sim.tReal * 3), i, 61) > 0.7) steam(ctx, 0, -r * 2 - 2, 18, sim.tReal, 0.35, 640 + i);
  };
  P17.kinds.tomato = function (ctx, o, sim, t, i) {
    var al = o.alt || 0, sq = al < 4 ? 1 - al / 4 : 0, s = sTom(), R = o.h / 2 + 2;
    ctx.save(); ctx.globalAlpha *= 0.25 * (1 - Math.min(1, al / 60)); ctx.fillStyle = '#5a1810'; ctx.beginPath(); ctx.ellipse(0, -1, R * (1 - al / 80), 3.4, 0, 0, 7); ctx.fill(); ctx.restore();
    blit(ctx, s, 0, -al - R * (1 - 0.15 * sq), (R / 14) * (1 + 0.18 * sq), (R / 14) * (1 - 0.18 * sq), rollA(o, R) * 0.5);
    if (sq > 0.6 && moving(o) && !o.past) { ctx.save(); ctx.globalAlpha *= 0.5; pen(ctx, [[-R - 4, -2], [-R - 9, -6]], '#c8341f', 1.2, 700 + i); pen(ctx, [[R + 4, -2], [R + 9, -6]], '#c8341f', 1.2, 710 + i); ctx.restore(); }
  };
  // 空から箸（赤いぬりの 父の箸）: 落ちる 1 秒前から 影、落ちてきて 道に ささる。旅人が こえたら、上へ帰る（タコさんを一つ はさんで）
  P17.kinds.hashi17 = function (ctx, o, sim, t, i) {
    var lead = o.fall - t, up = o.until != null ? t - o.until : -1, yo = 0, k;
    if (lead > 1.0 && up < 0) return;
    if (lead > 0 && up < 0) { k = 1 - lead / 1.0; ctx.save(); ctx.globalAlpha *= 0.3 * k; ctx.fillStyle = '#3a2a20'; ctx.beginPath(); ctx.ellipse(0, 0, 8 + 22 * k, 4 + 2 * k, 0, 0, 7); ctx.fill(); ctx.restore(); yo = -620 * Math.pow(lead / 1.0, 2); }
    else if (up >= 0) { if (up > 0.6) return; yo = -620 * Math.min(1, up / 0.6); }
    else if (t - o.fall < 0.25) { var u = (t - o.fall) / 0.25; ctx.save(); ctx.globalAlpha *= 1 - u; for (k = 0; k < 5; k++) { var an = -Math.PI + k * 0.78; pen(ctx, [[Math.cos(an) * 10, Math.sin(an) * 4], [Math.cos(an) * (26 + u * 16), Math.sin(an) * 10 - 4]], '#7a5a3a', 1.4, 760 + k); } ctx.restore(); }
    chop(ctx, 0, yo, 0.05, 0, 560);
    if (up < 0 && lead <= 0 && lead > -0.8) txt(ctx, T2('ズドン！', 'THUNK!'), 30, -o.h - 20, 20, { col: RED, halo: 6, alpha: 1 + lead / 0.8, rot: -0.08 });
  };
  P17.kinds.futa = function (ctx, o, sim, t, i) {
    var s = sLid(), lead = o.fall - t, h = o.h, sc = h / 120, v = vs(sim);
    if (lead > 0.9) return;
    if (lead > 0) { var k = 1 - lead / 0.9; ctx.save(); ctx.globalAlpha *= 0.3 * k; ctx.fillStyle = '#3a2a20'; ctx.beginPath(); ctx.ellipse(0, 0, 8 + 18 * k, 4 + 2 * k, 0, 0, 7); ctx.fill(); ctx.restore(); if (lead < 0.32) { var fy = -560 * Math.pow(lead / 0.32, 2); blit(ctx, s, 0, fy, 1, sc); } return; }
    if (o.past && v.tipT < 0) v.tipT = sim.tReal; var tip = o.past ? K.clamp((sim.tReal - v.tipT) / 0.55, 0, 1) : 0;
    if (t - o.fall < 0.25) { var u = (t - o.fall) / 0.25; ctx.save(); ctx.globalAlpha *= 1 - u; for (var q = 0; q < 6; q++) { var an = -Math.PI + q * 0.62; pen(ctx, [[Math.cos(an) * 16, Math.sin(an) * 6], [Math.cos(an) * (34 + u * 20), Math.sin(an) * 14 - 4]], '#7a5a3a', 1.6, 720 + q); } ctx.restore(); }
    ctx.save(); ctx.translate(15, 0); ctx.rotate(tip * 1.45); ctx.translate(-15, 0); blit(ctx, s, 0, 0, 1, sc); ctx.restore();
    if (tip > 0.95 && sim.tReal - v.tipT < 3.2) { var a = K.clamp((sim.tReal - v.tipT - 0.5) / 0.3, 0, 1) * K.clamp((3.2 - (sim.tReal - v.tipT)) / 0.5, 0, 1), fl = Math.sin((sim.tReal - v.tipT) * 3) * 0.08; ctx.save(); ctx.globalAlpha *= a; ctx.translate(48, -46 - (sim.tReal - v.tipT) * 6); ctx.rotate(-0.08 + fl); ctx.fillStyle = '#fbf8ee'; ctx.fillRect(-46, -16, 92, 32); pen(ctx, [[-46, -16], [46, -16], [46, 16], [-46, 16]], '#8a8070', 1, 730, true); txt(ctx, T2('のこさず 食べろよ', 'Eat it all.'), 0, -4, 12, { col: '#2f4f9a', halo: 0 }); txt(ctx, T2('―父', '—Dad'), 26, 9, 10, { col: '#2f4f9a', halo: 0 }); ctx.restore(); }
  };

  // ---------- 道の層（物より奥）: 卵焼き・おにぎりの山・のりの橋・ケチャップの川・エビフライ・プリン・最後の段のご飯 ----------
  P17.line = function (ctx, sim, SX, clock) {
    var pp = sim.pp, v = vs(sim), tS = sim.stageT(), cam = sim.penX(), i, k, T = sim.T;
    // 卵焼きの階段: 線の下を、巻いた卵焼きに。段の切り口に うずまき
    var po = patOmu(ctx); patAt(po, ctx, sim, SX);
    if (po) skin(ctx, sim, SX, 1.9, GAP1[0], po, function (P) {
      var top = P.map(function (q) { return [q[0], q[1] + 1.5]; }); pen(ctx, top, 'rgba(196,128,40,0.7)', 3.2, 800); pen(ctx, top.map(function (q) { return [q[0], q[1] + 4]; }), 'rgba(176,110,30,0.28)', 2, 801);
      for (i = 1; i < P.length; i++) { if (P[i - 1][1] - P[i][1] < 9) continue; var j = i; while (j + 1 < P.length && P[j][1] - P[j + 1][1] > 6) j++; var yt = P[j][1], yb = P[i - 1][1], x = P[i][0]; if (yb - yt < 30) continue;
        var rr = Math.min(19, (yb - yt) * 0.42), cx = x + rr + 3, cy = yt + rr + 6, S = []; for (k = 0; k <= 50; k++) { var f = k / 50, a = f * 6.2832 * 2.6; S.push([cx + Math.cos(a) * rr * (1 - f * 0.85), cy + Math.sin(a) * rr * (1 - f * 0.85) * 0.92]); }
        ctx.save(); ctx.globalAlpha = 0.85; ctx.fillStyle = 'rgba(232,170,60,0.35)'; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 7); ctx.fill(); pen(ctx, S, '#c9862c', 1.4, 810 + Math.round(P[i][2] / 30)); pen(ctx, [[x + 1, yt + 4], [x + 1, 508]], 'rgba(160,96,26,0.55)', 1.6, 820 + Math.round(P[i][2] / 30)); ctx.restore(); i = j; }
    });
    // 卵焼きの すきま・おにぎりの谷: 下の深い所に かげ
    [GAP1, BR].forEach(function (g, gi) { var x0 = SX(XT(g[0])), x1 = Math.min(C.NOW_X, SX(XT(g[1]))); if (x1 < x0 || x1 < -10 || x0 > C.W) return; var yl = sim.trailAt(XT(g[0]) - 3); if (yl == null) return; var yr = sim.trailAt(XT(g[1]) + 3); ctx.save(); ctx.globalAlpha = 0.6; pen(ctx, [[x0 + 1, yl + 6], [x0 + 2, 508]], 'rgba(120,96,60,0.7)', 1.6, 830 + gi * 10); if (yr != null && x1 < C.NOW_X) pen(ctx, [[x1 - 1, yr + 6], [x1 - 2, 508]], 'rgba(120,96,60,0.7)', 1.6, 831 + gi * 10);
      for (k = 0; k < 6; k++) { var fp = (sim.tReal * 0.55 + H(k, 1, 832 + gi)) % 1, fx2 = x0 + 8 + H(k, 2, 832 + gi) * Math.max(4, x1 - x0 - 16); ctx.globalAlpha = 0.7 * (1 - fp); ctx.fillStyle = gi ? '#fffdf6' : '#f2c95a'; ctx.beginPath(); ctx.ellipse(fx2, yl + 14 + fp * (500 - yl), 2.4, 1.3, fp * 6, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(120,110,90,0.6)'; ctx.lineWidth = 0.6; ctx.stroke(); } ctx.restore(); });
    // おにぎりの山: ご飯の白に、下は のりの帯。ごまを ぱらり
    var pr = patRice(ctx); patAt(pr, ctx, sim, SX);
    if (pr) { var oni = function (P) { var nb = P.map(function (q, n) { return [q[0], Math.max(q[1] + 46, 478) + 2 * Math.sin(q[2] * 0.05), q[2]]; }); ctx.save(); ctx.fillStyle = '#223020'; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.moveTo(nb[0][0], 512); nb.forEach(function (q) { ctx.lineTo(q[0], q[1]); }); ctx.lineTo(nb[nb.length - 1][0], 512); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 0.5; for (var q = 0; q < nb.length; q += 3) pen(ctx, [[nb[q][0], nb[q][1] + 6], [nb[q][0] + 5, nb[q][1] + 16]], '#4a5a3a', 0.8, 840 + Math.round(nb[q][2] / 12)); ctx.restore(); pen(ctx, P.map(function (q) { return [q[0], q[1] + 2]; }), 'rgba(150,140,120,0.45)', 1.6, 845); for (q = 0; q < P.length; q += 7) { var X0 = P[q][2], hh = H(Math.round(X0 / 28), 3, 77); if (hh > 0.55) continue; ctx.fillStyle = hh < 0.4 ? '#3a302a' : '#efe2c0'; ctx.beginPath(); ctx.ellipse(P[q][0], P[q][1] + 10 + hh * 30, 2.2, 1.1, hh * 6, 0, 7); ctx.fill(); } };
      skin(ctx, sim, SX, 12.9, BR[0], pr, oni); skin(ctx, sim, SX, BR[1], 20.3, pr, oni);
      // 最後の段: ご飯の田んぼ
      skin(ctx, sim, SX, ECG0 - 0.3, st.goal + 2, pr, function (P) { pen(ctx, P.map(function (q) { return [q[0], q[1] + 2]; }), 'rgba(150,140,120,0.45)', 1.6, 850); });
    }
    // 最後の段: 線は、ご飯の上の のり（新しい朱い先だけは そのまま）
    var ex0 = Math.max(-8, SX(XT(ECG0 - 0.2))), ex1 = C.NOW_X - 34; if (ex1 > ex0 + 8) { var NP = [], xq; for (xq = ex0; xq <= ex1; xq += 3) { var Xq = cam + xq - C.NOW_X, vq = sim.trailAt(Xq); if (vq == null || sim.isHole(Xq)) continue; NP.push([xq, vq + 1.2]); }
      if (NP.length > 3) { wc.brush(ctx, NP, { w0: 7.6, w1: 7, c: '#1e2a1a', a: 0.96, r: wc.rng(77), rough: 0.1 }); ctx.save(); ctx.globalAlpha = 0.55; pen(ctx, NP.filter(function (q, n) { return n % 2 === 0; }).map(function (q) { return [q[0], q[1] - 1.6]; }), '#56683e', 0.9, 855); ctx.restore(); } }
    // まだ描いていない白い紙の上を、からあげと トマトが 転がってくる（点の高さで）
    for (i = 0; i < sim.obs.length; i++) { var oc = sim.obs[i]; if ((oc.kind !== 'karaage' && oc.kind !== 'tomato' && oc.kind !== 'tako17') || oc.hit || !moving(oc)) continue; var Xc = oc.X; if (Xc < cam - 2) continue; var xc = SX(Xc); if (xc > C.W + 40) continue; var rc = oc.h / 2 + 3, yc = sim.dotY + 4;
      ctx.save(); ctx.globalAlpha = 0.85 * K.clamp((C.W + 40 - xc) / 60, 0, 1); for (k = 0; k < 3; k++) pen(ctx, [[xc + rc + 6 + k * 8, yc - rc - 6 + k * 7], [xc + rc + 22 + k * 10, yc - rc - 6 + k * 7]], '#8a5a2a', 1.4, 1040 + i * 3 + k);
      if (oc.kind === 'karaage') blit(ctx, sKara(i % 3), xc, yc - rc, rc / 22, rc / 22 * 0.94, rollA(oc, rc)); else if (oc.kind === 'tomato') blit(ctx, sTom(), xc, yc - (oc.alt || 0) - rc, rc / 14, rc / 14, rollA(oc, rc) * 0.5); else { ctx.translate(xc, yc); takoArt(ctx, oc, sim.stageT(), i); } ctx.restore(); }
    // 空から箸・弁当のふたは、点より先（まだ線のない紙）に 落ちてくる。そこでは 点の高さに 置いて 見せる（線が描けたら ch2fx が 道の上に描く）
    for (i = 0; i < sim.obs.length; i++) { var od = sim.obs[i]; if ((od.kind !== 'futa' && od.kind !== 'hashi17') || od.hit || od.past) continue; var xd = SX(od.X); if (od.X < cam - 2 || xd > C.W + 60) continue; if (sim.trailAt(od.X) != null) continue;
      ctx.save(); ctx.translate(xd, sim.dotY + 4); P17.kinds[od.kind](ctx, od, sim, tS, i); ctx.restore(); }
    // のりの橋（パリパリの のりが一枚。旅人が のると、少し しなる）
    if (pp.brSt === 1 || (pp.brSt === 2 && sim.tReal - (v.noriFx || 0) < 1.6)) { var bx0 = SX(XT(BR[0]) - 2), bx1 = Math.min(C.NOW_X + 1, SX(XT(BR[1]) + 2)), by = pp.brY + 4, lift = 0, sg = 0;
      if (pp.brSt === 2) { var ut = sim.tReal - v.noriFx; lift = ut < 0.4 ? 0 : 600 * Math.pow((ut - 0.4) / 1.2, 2); }
      if (T.active && T.X > XT(BR[0]) && T.X < XT(BR[1]) && T.onGround) sg = 6;
      if (bx1 > bx0 + 4) { var top9 = [], bot9 = []; for (k = 0; k <= 24; k++) { var f = k / 24, x = bx0 + (bx1 - bx0) * f, tx = T.active ? SX(T.X) : -999, dip = sg * Math.exp(-Math.pow((x - tx) / 50, 2)) + 4 * Math.sin(f * Math.PI); top9.push([x, by - 2 + dip - lift + (H(k, 1, 860) - 0.5) * 1.6]); bot9.push([x, by + 12 + dip * 1.2 - lift + (H(k, 2, 860) - 0.5) * 2.4]); }
        ctx.save(); ctx.fillStyle = '#1c2618'; ctx.beginPath(); ctx.moveTo(top9[0][0], top9[0][1]); top9.forEach(function (q) { ctx.lineTo(q[0], q[1]); }); for (k = bot9.length - 1; k >= 0; k--) ctx.lineTo(bot9[k][0], bot9[k][1]); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 0.55; for (k = 0; k < 24; k++) pen(ctx, [[top9[k][0] + 2, top9[k][1] + 2], [top9[k][0] + 6, top9[k][1] + 6]], '#5a6e44', 0.8, 870 + k); ctx.globalAlpha = 0.9; for (k = 2; k < 24; k += 5) { ctx.fillStyle = '#fffdf6'; ctx.beginPath(); ctx.ellipse(top9[k][0], top9[k][1] + 1, 2.6, 1.3, 0.4, 0, 7); ctx.fill(); } ctx.restore();
        if (pp.brSt === 2) chop(ctx, (bx0 + bx1) / 2, by - lift - 2, sim.tReal - v.noriFx < 0.35 ? 1 - (sim.tReal - v.noriFx) / 0.35 : 0, 0.28); }
    }
    // ケチャップの川: 赤くて つやつや。ぽこっと あわ
    var rx0 = SX(XT(RIV[0])), rx1 = Math.min(C.NOW_X, SX(XT(RIV[1]))); if (rx1 > rx0 && rx1 > -10 && rx0 < C.W) { var yl2 = sim.trailAt(XT(RIV[0]) - 3) || 440, yr2 = sim.trailAt(XT(RIV[1]) + 3), ys = K.clamp(Math.max(yl2, yr2 == null ? yl2 : yr2) + 34, 420, 500), W9 = [], x9;
      for (x9 = rx0; x9 <= rx1 + 0.1; x9 += 6) W9.push([x9, ys + 3 * Math.sin((x9 - SX(0)) * 0.05 + sim.tReal * 3) + 2 * Math.sin((x9 - SX(0)) * 0.13 - sim.tReal * 2)]);
      ctx.save(); ctx.fillStyle = 'rgba(70,40,30,0.25)'; ctx.fillRect(rx0, yl2 + 6, rx1 - rx0, ys - yl2); ctx.fillStyle = '#c8281c'; ctx.beginPath(); ctx.moveTo(rx0, 545); W9.forEach(function (q) { ctx.lineTo(q[0], q[1]); }); ctx.lineTo(rx1, 545); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(140,16,12,0.55)'; ctx.fillRect(rx0, ys + 26, rx1 - rx0, 545); ctx.globalAlpha = 0.8; pen(ctx, W9, '#8a1610', 1.6, 880); pen(ctx, W9.map(function (q) { return [q[0], q[1] + 7]; }).filter(function (q, n) { return n % 3 !== 2; }), 'rgba(255,236,226,0.8)', 1.6, 881);
      for (k = 0; k < 7; k++) { var bp = (sim.tReal * 0.7 + H(k, 1, 890)) % 1, bxp = rx0 + (rx1 - rx0) * H(k, 2, 890 + Math.floor(sim.tReal * 0.7 + H(k, 1, 890))), br = 2 + 5 * bp; if (bxp > rx1 - 4) continue; ctx.globalAlpha = 0.8 * (1 - bp); ctx.strokeStyle = '#ffd8d0'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(bxp, ys + 12 - bp * 8, br, 3.3, 6.1); ctx.stroke(); ctx.fillStyle = 'rgba(255,240,236,0.7)'; ctx.beginPath(); ctx.arc(bxp - br * 0.3, ys + 12 - bp * 8 - br * 0.4, 1.1, 0, 7); ctx.fill(); }
      ctx.restore();
      if (rx1 - rx0 > 120 && tS < RIV[1] + 3) txt(ctx, T2('ケチャップの川', 'Ketchup River'), (rx0 + rx1) / 2, ys - 22, 16, { col: '#b02418', halo: 5, alpha: 0.9, rot: -0.03 });
    }
    // エビフライ（岸のふちに 横に ねる。しっぽが 川の上へ はねる）。点が来る前は、まだ描いていない紙の上に 点の高さで 先に見せる
    var penE = sim.penX(), ezE = ZL[EZ], preE = pp.ebiSt === 0 && penE > XT(EBI[0]) - 430;
    if (preE || (pp.ebiSt >= 1 && (pp.ebiSt === 1 || sim.tReal - v.ebiFx < 2))) { var ex = SX(XT(RIV[0])) + 2, ey = pp.ebiY, es = (XT(RIV[0]) - XT(EBI[0])) / 106, spring = sim.tReal - v.ebiFx < 0.35 ? Math.sin((sim.tReal - v.ebiFx) / 0.35 * Math.PI) : 0;
      if (preE) { var em = penE > XT(EBI[0]) + 6 ? trailMin(sim, XT(EBI[0]), penE - 2) : null; ey = Math.min(em == null ? 1e9 : em, sim.dotY + 4); }
      var near = !pp.ebiUsed && pp.ebiPi < 0 && penE < ezE.z0 - 4 ? K.clamp(1 - (ezE.z0 - penE) / 300, 0, 1) * K.clamp((ezE.z0 - 4 - penE) / 30, 0, 1) : 0; // 帯に入ったら、ハートの合図に まかせる
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(-spring * 0.25); ctx.translate(-ex, -ey); blit(ctx, sEbi(), ex, ey + 1, es, es * (1 - 0.1 * spring)); ctx.restore();
      if (pp.ebiPi >= 0 && !pp.ebiUsed) { var bE = sim.bounce[pp.ebiPi], xE = SX(bE.X); ctx.save(); ctx.globalAlpha = 0.6 + 0.3 * Math.sin(clock * 10); ctx.strokeStyle = 'rgba(216,64,44,0.9)'; ctx.lineWidth = 2; for (var qk = 0; qk < 3; qk++) pen(ctx, [[xE - 8 + qk * 8, ey - 40 - qk * 2], [xE - 6 + qk * 8, ey - 52 - qk * 3]], RED, 1.6, 897 + qk); ctx.restore(); }
      if (near > 0) { var pu = 1 + 0.12 * Math.sin(clock * 12), cxE = (SX(ezE.z0) + SX(ezE.z1)) / 2; ctx.save(); ctx.globalAlpha = near; ctx.strokeStyle = 'rgba(216,64,44,0.8)'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.ellipse(cxE, ey - 22, 34 * pu, 18 * pu, 0, 0, 7); ctx.stroke(); ctx.restore(); txt(ctx, T2('エビの上で ドクン！', 'THUMP on the shrimp!'), cxE, ey - 112 - 4 * Math.sin(clock * 6), 19, { col: RED, halo: 6, alpha: near, rot: -0.05 }); pen(ctx, [[cxE + 6, ey - 98], [cxE, ey - 48]], 'rgba(200,52,31,' + (0.8 * near) + ')', 2, 895); pen(ctx, [[cxE - 7, ey - 58], [cxE, ey - 46], [cxE + 7, ey - 58]], 'rgba(200,52,31,' + (0.8 * near) + ')', 2, 896); }
    }
    // プリン（線の上に のる。はねると ぷるるん）
    if (pp.pudSt === 1) { var pxp = SX(XT(PUD)), pyp = pp.pudY, ub = sim.tReal - v.pudFx, wob = ub < 1.2 ? Math.sin(ub * 22) * 0.22 * Math.exp(-ub * 3.2) : 0.025 * Math.sin(clock * 5), sq = ub < 0.12 ? 0.25 * (1 - ub / 0.12) : 0;
      if (pxp > -60 && pxp < C.W + 60) { ctx.save(); ctx.translate(pxp, pyp + 1); ctx.transform(1, 0, wob * 0.5, 1, 0, 0); blit(ctx, sPud(), 0, 0, 1.4 * (1 + wob * 0.4 + sq), (1 - wob * 0.3 - sq)); ctx.restore(); }
      if (ub < 0.9) txt(ctx, T2('ぷるるん！', 'WOBBLE!'), pxp, pyp - 70 - ub * 30, 22, { col: '#c06a1a', halo: 6, alpha: 1 - ub / 0.9, rot: -0.06 }); }
    // ふりかけの かたまり（点が よける物）と、散ったあと
    for (i = 0; i < pp.furi.length; i++) { var fr = pp.furi[i], fxs = SX(fr.X); if (fxs < -40 || fxs > C.W + 40) continue;
      if (fr.land) { for (k = 0; k < 16; k++) { var dx = (H(i, k, 901) - 0.5) * 70, gy9 = sim.trailAt(fr.X + dx); if (gy9 == null) continue; ctx.fillStyle = [['#f4ca48', '#3f6a2a', '#fbf4dc'], ['#f49a7a', '#3f6a2a', '#fbf4dc'], ['#26301f', '#f6e9c6', '#3e4a2e']][fr.c][k % 3]; ctx.beginPath(); ctx.ellipse(fxs + dx, gy9 - 1 + H(i, k, 902) * 3, 1.8, 1.2, H(i, k, 903) * 3, 0, 7); ctx.fill(); } continue; }
      var hz = sim.haz[fr.hi]; if (!hz || hz.y0 < 0) continue; ctx.save(); ctx.globalAlpha = 0.4; for (k = 0; k < 3; k++) pen(ctx, [[fxs - 8 + k * 8, hz.y0 - 26 - k * 4], [fxs - 8 + k * 8, hz.y0 - 44 - k * 6]], '#8a7a5a', 1.2, 910 + i * 3 + k); ctx.restore(); blit(ctx, sClump(fr.c), fxs, hz.y0, 1.05, 1.05, sim.tReal * 1.4 + i); }
  };
  // ---------- 旅人より奥（物の上）: タコさんの旗・持っていかれる物 ----------
  P17.back = function (ctx, sim, SX, clock) {
    var t = sim.stageT(), i, k;
    // タコさん行進: 先頭は ようじの旗、みんなの上に 音符
    var first = true; for (i = 0; i < sim.obs.length; i++) { var o = sim.obs[i]; if (o.kind !== 'tako17' || o.hit || !moving(o)) continue; var X = o.X, x = SX(X), gy = sim.g(X); if (gy == null || gy === Infinity) gy = sim.trailAt(X); if (gy == null || x < -30 || x > C.W + 30) continue; var hop = Math.abs(Math.sin(t * 9 + i)) * 7;
      if (first) { first = false; pen(ctx, [[x + 10, gy - 14 - hop], [x + 12, gy - 60 - hop]], '#c9a46e', 1.8, 940); ctx.fillStyle = '#d8394a'; ctx.beginPath(); ctx.moveTo(x + 12, gy - 60 - hop); ctx.lineTo(x + 34, gy - 54 - hop + 2 * Math.sin(clock * 10)); ctx.lineTo(x + 12, gy - 47 - hop); ctx.closePath(); ctx.fill(); pen(ctx, [[x + 12, gy - 60 - hop], [x + 34, gy - 54 - hop], [x + 12, gy - 47 - hop]], '#7a1420', 1, 941); }
      if (H(Math.floor(clock * 2.5), i, 950) > 0.5) txt(ctx, '♪', x - 4 + 6 * Math.sin(clock * 3 + i), gy - 54 - ((clock * 30 + i * 9) % 20), 16, { col: '#c8341f', halo: 4, alpha: 0.85 }); }
    // 空から箸: 上へ帰る時は、タコさんを一つ はさんで 持っていく
    for (i = 0; i < sim.obs.length; i++) { var hs = sim.obs[i]; if (hs.kind !== 'hashi17' || hs.until == null) continue; var up = t - hs.until; if (up < 0 || up > 0.6) continue; var hx = SX(hs.X), hg = sim.g(hs.X); if (hg == null || hg === Infinity) hg = sim.trailAt(hs.X); if (hg == null) continue; var yo = -hs.h - 620 * Math.min(1, up / 0.6); ctx.save(); ctx.translate(hx - 1, hg + yo + hs.h + 4); tako(ctx, 0.9); ctx.restore(); }
    // からあげ: 大きいのは、うしろで 箸に つままれて 消える（ミチが 食べた）
    var v = vs(sim); if (v.snatch) { var su = sim.tReal - v.snatch.t; if (su < 1.4) { var sx = SX(v.snatch.X), sy = v.snatch.y - v.snatch.r - 2, dn = su < 0.35 ? -420 * Math.pow(1 - su / 0.35, 2) : -520 * Math.pow(Math.max(0, su - 0.35) / 0.95, 2), op = su < 0.3 ? 1 : su < 0.42 ? 1 - (su - 0.3) / 0.12 : 0; chop(ctx, sx, sy + dn - v.snatch.r * 0.3, op, 0.34); if (su > 0.32 && su < 1.1) txt(ctx, T2('パクッ', 'CHOMP'), sx + 40, sy - 50 - su * 20, 24, { col: RED, halo: 6, alpha: 1 - Math.max(0, su - 0.8) / 0.3, rot: -0.1 }); } }
    void k;
  };
  // ---------- いちばん手前（大きな見せ場の絵と字） ----------
  P17.front = function (ctx, sim, SX, clock) {
    var pp = sim.pp, v = vs(sim), t = sim.stageT(), tr = sim.tReal, i, k, u, a, T = sim.T, en = K.lang === 'en';
    // 絵の素は、はじめの数秒で 一つずつ 描いておく（あとで 一度に 描いて 重くならないように）
    if (tr > 0.2 && tr < 8 && !V.warmed) { var W9 = [function () { sKara(0); }, function () { sKara(1); }, function () { sKara(2); }, sTom, sEbi, sPud, sFish, sLid, sBottle, function () { sClump(0); }, function () { sClump(1); }, function () { sClump(2); }, sTier, function () { patOmu(ctx); }, function () { patRice(ctx); }]; V.wi = V.wi || 0; if (V.wi < W9.length) W9[V.wi++](); else V.warmed = true; }
    // ---- いただきます: 弁当のふたが ぱかっと あいて、湯気。手を合わせる ----
    if (tr < 3.6) {
      if (tr < 1.3) { var lf = K.smooth((tr - 0.3) / 0.9), ly = -40 - 560 * lf * lf; ctx.save(); ctx.translate(480, 150 + ly); ctx.rotate(-0.25 * lf); ctx.fillStyle = '#ddb383'; ctx.beginPath(); ctx.ellipse(0, 0, 560, 150, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(160,110,60,0.25)'; for (k = 0; k < 9; k++) { ctx.beginPath(); ctx.ellipse(0, 0, 540 - k * 22, 140 - k * 8, 0, 0.1, 3.0); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(150,100,56,0.3)'; ctx.stroke(); } pen(ctx, ring(0, 0, 560, 150, 40), '#6a4426', 2.2, 960); txt(ctx, T2('父の弁当', 'Dad\'s bento'), 0, 60, 22, { col: '#6a4426', halo: 0 }); ctx.restore(); if (tr > 0.35 && tr < 1.1) txt(ctx, T2('パカッ！', 'POP!'), 520, 230, 42, { col: RED, halo: 8, alpha: 1 - (tr - 0.35) / 0.75, rot: -0.08 }); }
      if (tr > 0.5 && tr < 3.4) for (k = 0; k < 3; k++) steam(ctx, 240 + k * 230, 480, 120 + k * 20, tr, 0.55 * K.clamp((tr - 0.5) / 0.5, 0, 1) * K.clamp((3.4 - tr) / 0.6, 0, 1), 970 + k * 5);
      if (tr > 0.6 && tr < 3.5) { u = tr - 0.6; var cy0 = 196 - 240 * (1 - K.smooth(u / 0.4)) - 300 * K.smooth((u - 2.3) / 0.6) + 16 * Math.sin(Math.PI * K.clamp((u - 0.5) / 0.6, 0, 1)), tap = u > 1.2 && u < 1.9 ? Math.abs(Math.sin((u - 1.2) * 9)) : 0; chop(ctx, 236, cy0, 0.02 + 0.3 * (1 - tap) * (u > 1.2 ? 1 : 0), 1.57 + 0.03 * Math.sin(u * 3), 320);
        if (tap > 0.9) txt(ctx, T2('カチッ', 'CLICK'), 210, cy0 - 26, 20, { col: '#6a4426', halo: 5, rot: 0.1 });
        a = K.clamp((u - 0.4) / 0.25, 0, 1) * K.clamp((2.9 - u) / 0.4, 0, 1); if (a > 0) { var sc0 = u < 0.6 ? 1.5 - 0.5 * K.smooth((u - 0.4) / 0.2) : 1; ctx.save(); ctx.translate(390, 250); ctx.scale(sc0, sc0); txt(ctx, T2('いただきます！', 'Let\'s eat!'), 0, 0, en ? 40 : 46, { col: RED, halo: 9, alpha: a, rot: -0.05 }); ctx.restore(); } }
    }
    // ---- しょうゆさし: 右から入ってきて、点の高さを ねらう。止まって、ピューッ ----
    var s0 = fxT('soy'), sl = SOY[SOY.length - 1];
    if (s0 != null && t > s0 - 0.3 && t < sl + 1.6) { var inK = K.smooth((t - s0 + 0.3) / 0.7), outK = K.smooth((t - sl - 0.6) / 1.0), fx9 = 900 + 140 * (1 - inK) + 200 * outK, cur = null; for (i = 0; i < pp.soy.length; i++) { u = t - pp.soy[i].tF; if (u > -0.95 && u < 0.6) { cur = pp.soy[i]; break; } }
      var fy9 = cur ? cur.y : pp.fishY, empty = t > sl + 0.45, puff = cur && t - cur.tF > -0.35 && t - cur.tF < 0 ? 1 + 0.08 * Math.sin(clock * 40) : 1;
      if (cur) { u = t - cur.tF;
        if (u < 0) { var lock = u > -0.35; ctx.save(); ctx.globalAlpha = lock ? 0.95 : 0.55; ctx.strokeStyle = lock ? RED : 'rgba(90,40,20,0.7)'; ctx.lineWidth = lock ? 2.4 : 1.6; ctx.setLineDash(lock ? [10, 6] : [4, 8]); ctx.lineDashOffset = -clock * 60; ctx.beginPath(); ctx.moveTo(fx9 - 66, fy9); ctx.lineTo(0, fy9); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
          if (lock) { txt(ctx, T2('キラッ', 'GLINT'), fx9 - 30, fy9 - 34, 16, { col: RED, halo: 5, rot: -0.1 }); ctx.save(); ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(C.NOW_X, fy9, 20 + 4 * Math.sin(clock * 20), 0, 7); ctx.moveTo(C.NOW_X - 28, fy9); ctx.lineTo(C.NOW_X - 12, fy9); ctx.moveTo(C.NOW_X + 12, fy9); ctx.lineTo(C.NOW_X + 28, fy9); ctx.stroke(); ctx.restore(); } }
        else if (u < 0.45) { var jP = [], jQ = [], jn = 34; for (k = 0; k <= jn; k++) { var jf = k / jn, jx = fx9 - 66 - jf * (fx9 - 66 - (C.NOW_X - 150)), jw = (2.6 + 4.2 * Math.min(1, jf * 3)) * (1 + 0.18 * Math.sin(k * 1.9 + clock * 50)); jP.push([jx, fy9 - jw + 1.6 * Math.sin(k * 1.3 + clock * 40)]); jQ.push([jx, fy9 + jw + 1.6 * Math.sin(k * 1.7 - clock * 36)]); }
          ctx.save(); ctx.fillStyle = 'rgba(92,40,16,0.82)'; ctx.beginPath(); ctx.moveTo(jP[0][0], jP[0][1]); jP.forEach(function (q) { ctx.lineTo(q[0], q[1]); }); for (k = jQ.length - 1; k >= 0; k--) ctx.lineTo(jQ[k][0], jQ[k][1]); ctx.closePath(); ctx.fill();
          pen(ctx, jP.map(function (q, n) { return [q[0], q[1] + 3 + n * 0.05]; }).filter(function (q, n) { return n % 4 !== 3; }), 'rgba(236,190,130,0.75)', 1.4, 990); pen(ctx, jQ, 'rgba(40,16,6,0.6)', 1, 989);
          for (k = 0; k < 14; k++) { var sp9 = (clock * 9 + k / 14) % 1, sx9 = C.NOW_X - 150 - sp9 * 300, sr = 6.5 * (1 - sp9) + 1; ctx.globalAlpha = 0.85 * (1 - sp9 * 0.7); ctx.fillStyle = '#5c2810'; ctx.beginPath(); ctx.ellipse(sx9, fy9 + (H(k, 7, 993) - 0.5) * 10 * sp9, sr * 1.6, sr, 0, 0, 7); ctx.fill(); }
          for (k = 0; k < 16; k++) { var dp = (clock * 2.2 + H(k, 1, 991)) % 1, dx2 = fx9 - 80 - H(k, 2, 991) * (fx9 - 40), dy2 = fy9 + 8 + dp * 90; ctx.globalAlpha = 0.85 * (1 - dp); ctx.fillStyle = '#4e220e'; ctx.beginPath(); ctx.ellipse(dx2, dy2, 1.8 + H(k, 4, 992) * 1.6, 2.6 + H(k, 4, 992) * 2.2, 0, 0, 7); ctx.fill(); }
          ctx.globalAlpha = 1 - u / 0.45; txt(ctx, T2('ピューッ！', 'SQUIRT!'), fx9 - 120, fy9 - 30, 26, { col: RED, halo: 7, rot: -0.08 }); ctx.restore(); } }
      ctx.save(); ctx.translate(fx9, fy9); var sY = empty ? 1 - 0.35 * K.smooth((t - sl - 0.45) / 0.6) : 1; blit(ctx, sFish(), 0, 0, 1.05 * puff, 1.05 * sY * puff, empty ? 0.25 * K.smooth((t - sl - 0.45) / 0.6) : 0); ctx.restore();
      if (empty && t < sl + 1.5) txt(ctx, T2('ぷしゅ〜……からっぽ', 'pfff… empty'), fx9 - 30, fy9 - 52, 17, { col: '#5a2812', halo: 5, alpha: K.clamp((sl + 1.5 - t) / 0.4, 0, 1), rot: -0.04 });
    }
    // ---- ふりかけ: 上で びんを ふる。ぱらぱら ----
    var f0 = fxT('furikake'), fl = FURI[FURI.length - 1][0]; if (f0 != null && t > f0 - 0.4 && t < fl + 1.4) { var bk = K.smooth((t - f0 + 0.4) / 0.6), bo = K.smooth((t - fl - 0.2) / 1.0), bxx = 820 - 520 * K.clamp((t - f0) / (fl - f0), 0, 1) + 300 * bo, byy = -60 + 130 * bk - 140 * bo, sh = Math.sin(clock * 26) * 0.28;
      ctx.save(); ctx.globalAlpha = 0.85; for (k = 0; k < 26; k++) { var ph = (clock * 1.4 + H(k, 1, 1000)) % 1, px = bxx + (H(k, 2, 1000) - 0.5) * 50 + ph * 20 * Math.sin(k), py = byy + 60 + ph * 260; ctx.fillStyle = ['#f4ca48', '#3f6a2a', '#fbf4dc', '#f49a7a', '#26301f'][k % 5]; ctx.beginPath(); ctx.ellipse(px, py, 1.8, 1.2, k, 0, 7); ctx.fill(); } ctx.restore();
      ctx.save(); ctx.translate(bxx, byy); ctx.rotate(sh); blit(ctx, sBottle(), 0, 0, 0.82, 0.82); txt(ctx, T2('ふりかけ', 'FURIKAKE'), 0, -31 * 0.82, en ? 10 : 13, { col: '#7a1420', halo: 0 }); ctx.restore(); }
    // ---- エビフライ: しっぽで はねた瞬間 ----
    u = tr - v.ebiFx; if (u >= 0 && u < 1.2) { ctx.save(); ctx.translate(C.W * 0.5, 150); var sc1 = u < 0.14 ? 1.8 - 0.8 * K.smooth(u / 0.14) : 1; ctx.scale(sc1, sc1); txt(ctx, T2('ビヨーーン！', 'BOING-G-G!'), 0, 0, en ? 44 : 50, { col: RED, halo: 9, alpha: 1 - K.clamp((u - 0.8) / 0.4, 0, 1), rot: -0.07 }); ctx.restore(); }
    // ---- 最後の段: 父の弁当の いちばん下。ご飯に のりの心電図と「ガンバレ」 ----
    var d0 = fxT('danme'), g0 = fxT('gochiso'); if (d0 != null && t > d0) { u = t - d0; var dk = K.smooth(u / 0.9), close = g0 != null ? K.smooth((t - g0 - 0.6) / 0.8) : 0, out = g0 != null ? K.smooth((t - g0 - 2.7) / 0.7) : 0, ox9 = 196, oy9 = -220 + 282 * dk + 8 * Math.sin(Math.min(1, u / 0.9) * Math.PI) - 320 * out;
      if (out < 1) { ctx.save(); ctx.translate(ox9, oy9); ctx.scale(0.72, 0.72); blit(ctx, sTier(), 0, 0);
        if (close < 1) { var E = tierPts(), lb = v.beats.length ? tr - v.beats[v.beats.length - 1] : 9; if (lb < 0.5) { ctx.save(); ctx.globalAlpha = 0.85 * (1 - lb / 0.5); pen(ctx, E, '#ff5a3c', 4.2, 1010); ctx.restore(); txt(ctx, T2('ドクン', 'thump'), 330, 60, 18, { col: RED, halo: 5, alpha: 1 - lb / 0.5 }); }
          txt(ctx, T2('ガンバレ', 'GO FOR IT'), 170, 158, en ? 30 : 40, { col: '#1d2719', halo: 4, haloCol: 'rgba(255,253,245,0.9)', rot: -0.04 }); txt(ctx, T2('ガンバレ', 'GO FOR IT'), 171, 159, en ? 30 : 40, { col: 'rgba(80,100,60,0.35)', halo: 0, rot: -0.04 }); }
        // ふたが しまる（ごちそうさま）。ふたには、鉛筆で「ミチ」。上に 箸を のせる
        if (close > 0) { var cw = 412 * close; ctx.save(); ctx.beginPath(); ctx.rect(-6, -6, cw, 214); ctx.clip(); ctx.beginPath(); ctx.moveTo(26, -4); ctx.arcTo(404, -4, 404, 206, 28); ctx.arcTo(404, 206, -4, 206, 28); ctx.arcTo(-4, 206, -4, -4, 28); ctx.arcTo(-4, -4, 404, -4, 28); ctx.closePath(); ctx.clip(); ctx.fillStyle = '#dcb181'; ctx.fillRect(-6, -6, 412, 214); for (k = 0; k < 9; k++) pen(ctx, [[-6, 20 + k * 20], [140, 16 + k * 20 + 4 * Math.sin(k)], [406, 22 + k * 20]], 'rgba(150,100,56,0.32)', 1, 1020 + k); ctx.fillStyle = '#6e4430'; ctx.fillRect(354, -6, 20, 214); for (k = 0; k < 8; k++) pen(ctx, [[356, 6 + k * 25], [372, 14 + k * 25]], '#2e180c', 1.2, 1032 + k); txt(ctx, T2('ミチ', 'MICHI'), 180, 104, 30, { col: 'rgba(70,72,90,0.75)', halo: 0, rot: -0.05 }); ctx.restore(); ctx.save(); ctx.beginPath(); ctx.rect(-8, -8, cw + 2, 218); ctx.clip(); ctx.strokeStyle = '#6a4426'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(26, -4); ctx.arcTo(404, -4, 404, 206, 28); ctx.arcTo(404, 206, -4, 206, 28); ctx.arcTo(-4, 206, -4, -4, 28); ctx.arcTo(-4, -4, 404, -4, 28); ctx.closePath(); ctx.stroke(); ctx.restore(); if (close < 1) pen(ctx, [[cw - 6, -6], [cw - 6, 208]], '#6a4426', 2.4, 1030); }
        if (close >= 1 && g0 != null) { var cu = t - g0 - 1.4, cd = cu < 0.4 ? -260 * Math.pow(1 - cu / 0.4, 2) : 0; chop(ctx, 30, 100 + cd, 0.02, 1.53, 340); }
        ctx.restore(); }
      if (u > 1 && u < 3.4) txt(ctx, T2('父の弁当の、最後の段', 'The last tier of Dad\'s bento'), ox9 + 150, oy9 + 168, 15, { col: '#5b5b6e', halo: 5, alpha: K.clamp((u - 1) / 0.4, 0, 1) * K.clamp((3.4 - u) / 0.5, 0, 1) });
    }
    // ---- ごちそうさま ----
    if (g0 != null && t > g0 && t < g0 + 3.4) { u = t - g0; a = K.clamp((u - 0.35) / 0.25, 0, 1) * K.clamp((3.3 - u) / 0.4, 0, 1); if (a > 0) { ctx.save(); ctx.translate(600, 250); var sc2 = u < 0.6 ? 1.5 - 0.5 * K.smooth((u - 0.35) / 0.25) : 1; ctx.scale(sc2, sc2); txt(ctx, T2('ごちそうさまでした！', 'Thanks for the meal!'), 0, 0, en ? 32 : 38, { col: RED, halo: 9, alpha: a, rot: -0.04 }); ctx.restore(); } if (u > 1.3 && u < 2.2) txt(ctx, T2('パタン', 'CLAP'), 520, 120, 22, { col: '#6a4426', halo: 6, alpha: 1 - (u - 1.3) / 0.9, rot: 0.06 }); }
    void i; void T;
  };
  // ---------- 出来事 → 絵と音 ----------
  function snd(name, o) { var A = K.audio; if (A && A.ctx && A.sx && K.state && K.state.screen === 'play') A.sx(name, o || {}); }
  function ins(name, at, vv, rate) { var A = K.audio; if (A && A.ctx && A.hit && K.state && K.state.screen === 'play') A.hit(name, at || 0, vv, rate); }
  P17.onEvent = function (e, sim, S) {
    var v = vs(sim), say = function (ja, en) { if (K.moves && K.moves.say) K.moves.say(sim, T2(ja, en)); }, i;
    switch (e.type) {
      case 'itadaki': snd('pop', { v: 0.3, rate: 0.8 }); snd('cloth', { v: 0.2, at: 0.6 }); break;
      case 'beat': v.beats.push(sim.tReal); if (v.beats.length > 8) v.beats.shift(); break;
      case 'soyAim': snd('squeak', { v: 0.18, rate: 1.3 }); break;
      case 'soyLock': snd('click', { v: 0.3, rate: 1.4 }); break;
      case 'soyFire': snd('splashS', { v: 0.35, rate: 1.3 }); snd('pour', { v: 0.25, d: 0.45, rate: 1.4 }); if (S) { S.shake = Math.max(S.shake || 0, 0.16); S.burst(sim.penX() + 180, e.y, 10, { col: '#5a2812', kind: 'ink', sp: 1.1, r: 1.1 }); } break;
      case 'soyEnd': if (e.a && e.a.i === SOY.length - 1) snd('slurp', { v: 0.25, rate: 1.4 }); break;
      case 'furikake': snd('sand', { v: 0.3, d: 1.2, r: 0.3 }); break;
      case 'furiLand': snd('sand', { v: 0.16, d: 0.3, rate: 1.4 }); if (S) S.burst(e.X, e.y - 4, 12, { col: ['#f4ca48', '#f49a7a', '#3f4a30'][e.a.c], kind: 'crumb', sp: 0.7, g: 160, r: 0.9 }); break;
      case 'noriLay': snd('card', { v: 0.2, rate: 1.3 }); break;
      case 'noriTake': v.noriFx = sim.tReal; snd('swish', { v: 0.2, rate: 0.9 }); snd('tear', { v: 0.18, at: 0.35, rate: 1.4 }); say('のり、もってかれた！', 'The seaweed got taken!'); break;
      case 'purinBoing': v.pudFx = sim.tReal; snd('pop', { v: 0.32, rate: 0.7 }); ins('glock', 0, 0.22, 1.2); if (S) S.burst(e.X, e.y, 8, { col: '#f6d36a', kind: 'pstar', sp: 0.6, g: 40 }); say('ぽよーん！', 'Boing!'); break;
      case 'ebiJump': v.ebiFx = sim.tReal; snd('swish', { v: 0.3, rate: 0.7 }); snd('pop', { v: 0.3, rate: 0.6 }); ins('glock', 0, 0.25, 0.8); ins('glock', 0.08, 0.2, 1.2); if (S) { S.shake = Math.max(S.shake || 0, 0.25); S.punch = Math.max(S.punch || 0, 2); S.burst(e.X, e.y, 18, { col: '#e8b25a', kind: 'crumb', sp: 1.2, r: 1.1 }); } say('とんだー！', 'I\'m flying!'); break;
      case 'futa': snd('thudL', { v: 0.5, rate: 0.8 }); snd('clink', { v: 0.2, rate: 0.6 }); if (S) { var lid = findKind(sim, 'futa'); if (lid) S.burst(lid.X, sim.g(lid.X) || 440, 16, { col: '#b8966a', kind: 'puff', sp: 0.9, g: 20, r: 2.2 }); } break;
      case 'karaage': snd('roll', { v: 0.3, d: 1.6, r: 0.4 }); break;
      case 'tomato': snd('pop', { v: 0.2, rate: 1.3 }); snd('pop', { v: 0.18, rate: 1.5, at: 0.25 }); break;
      case 'danme': snd('cloth', { v: 0.18 }); ins('mbox', 0, 0.12, 1); break;
      case 'gochiso': snd('card', { v: 0.18, at: 1.2, rate: 0.8 }); break;
      case 'obsPass': if (e.a && e.a.kind === 'karaage') { for (i = 0; i < sim.obs.length; i++) { var o = sim.obs[i]; if (o.kind === 'karaage' && o.h >= 44 && o.past && !v.snatch) { var X = sim.obsX(o); v.snatch = { i: i, t: sim.tReal, X: X, y: sim.g(X) || sim.trailAt(X) || 440, r: o.h / 2 + 3, ang: -(o.X - X) / (o.h / 2 + 3) }; snd('swish', { v: 0.2, at: 0.1 }); snd('gulp', { v: 0.2, at: 0.5 }); } } } break;
      case 'obsHit': if (e.a && e.a.kind === 'tomato') { snd('splashS', { v: 0.2, rate: 1.6 }); if (S) S.burst(e.X + 10, e.y - 20, 10, { col: '#e8493a', kind: 'ink', sp: 0.8, r: 1 }); } if (e.a && e.a.kind === 'karaage') snd('thudS', { v: 0.3, rate: 0.8 }); break;
    }
  };

  // 切れ目の知らせ（gapwarn.js）: のりの橋と ケチャップの川は、このページで 自分で知らせるので、そこだけ はずして見せる
  if (K.gapWarn && !K.gapWarn.p17) { var GW = K.gapWarn; GW.p17 = true; ['update', 'draw', 'ahead'].forEach(function (nm) { var f0 = GW[nm]; if (!f0) return; GW[nm] = function () { var sim = arguments[nm === 'ahead' ? 0 : 1]; if (!sim || !sim.stage || sim.stage.id !== '17' || !sim.gaps) return f0.apply(this, arguments); var g0 = sim.gaps, r9; sim.gaps = g0.filter(function (q) { return Math.abs(q.X0 - XT(BR[0])) > 1 && Math.abs(q.X0 - XT(RIV[0])) > 1; }); try { r9 = f0.apply(this, arguments); } finally { sim.gaps = g0; } return r9; }; }); }

  // ================= 景色の描き足し（父の弁当の屋上を、もっと にぎやかに。画面だけ） =================
  if (K.THEMES && K.THEMES.bento && wc) {
    var TH = K.THEMES.bento, far0 = TH.far, mid0 = TH.mid, near0 = TH.near;
    TH.far = function (x, W, Hh, r) {
      far0(x, W, Hh, r); var i;
      // フェンスの上から のぞく、おにぎりの山（のりを巻いた）
      [[600, 120, 70], [1010, 104, 92]].forEach(function (d, k) { wc.put(x, W, d[0], d[2] + 10, 300 + k, function (c, q) { var w = d[2], top = d[1], P = [[-w, 178], [-w * 0.9, 170], [-w * 0.5, top + (178 - top) * 0.45], [-w * 0.14, top + 5], [0, top], [w * 0.14, top + 5], [w * 0.5, top + (178 - top) * 0.45], [w * 0.9, 170], [w, 178]];
        wash(c, P, '#fbf8ef', 0.95, q, { n: 5, v: 0.03 }); hatch(c, [[w * 0.1, top + 8], [w * 0.72, top + (178 - top) * 0.42], [w, 178], [w * 0.2, 178]], { r: q, c: '#b8c4d2', a: 0.22, gap: 2.6, ang: 1.1 }); for (i = 0; i < 40; i++) { var gx = (q() - 0.5) * w * 1.4, gy = top + 14 + q() * (170 - top - 14); if (Math.abs(gx) < w * (gy - top) / (178 - top)) grain(c, q, gx, gy, 2.4, q() * 3); }
        var N = [[-w * 0.3, 178], [-w * 0.3, top + (178 - top) * 0.62], [w * 0.3, top + (178 - top) * 0.62], [w * 0.3, 178]]; wash(c, N, '#26301f', 0.9, q, { n: 4, v: 0.02 }); for (i = 0; i < 8; i++) pl(c, [[-w * 0.36 + i * w * 0.1, top + (178 - top) * 0.64], [-w * 0.34 + i * w * 0.1, 176]], q, { c: '#4a5a3a', a: 0.4, w: 0.8, os: 0 });
        pl(c, P, q, { c: '#8a8a96', a: 0.5, w: 1.1, step: 8 }); }); });
      // フェンスの上の すずめ（弁当を じっと 見ている）と、飛行機雲
      [[392, 0], [420, 1], [446, 0]].forEach(function (d, k) { wc.put(x, W, d[0], 14, 320 + k, function (c, q) { var y = 170, B = blob(0, y - 6, 8, 6, 10, q, 0.15); wash(c, B, '#a8784a', 0.9, q, { n: 3 }); hatch(c, [[-8, y - 6], [8, y - 6], [8, y], [-8, y]], { r: q, c: '#f2e6d2', a: 0.5, gap: 1.4 }); var Hd = blob(d[1] ? -6 : 6, y - 13, 4.6, 4.2, 8, q, 0.1); wash(c, Hd, '#8a5a34', 0.95, q, { n: 3 }); fillP(c, ring(d[1] ? -7.5 : 7.5, y - 14, 1, 1, 5), '#1a1418', 1); fillP(c, [[d[1] ? -10.5 : 10.5, y - 13], [d[1] ? -13.5 : 13.5, y - 12], [d[1] ? -10.5 : 10.5, y - 11]], '#3a2a20', 0.9); pl(c, B, q, { c: '#4a3020', a: 0.5, w: 0.7, close: true, step: 3 }); pl(c, [[d[1] ? 6 : -6, y - 3], [d[1] ? 13 : -13, y - 1]], q, { c: '#4a3020', a: 0.7, w: 1.2, os: 0 }); pl(c, [[-2, y], [-3, y + 5]], q, { c: '#6a4a2a', a: 0.7, w: 0.8, os: 0 }); pl(c, [[2, y], [3, y + 5]], q, { c: '#6a4a2a', a: 0.7, w: 0.8, os: 0 }); }); });
      wc.put(x, W, 1060, 200, 330, function (c, q) { pl(c, [[-190, 40], [-40, 22], [120, 8]], q, { c: '#ffffff', a: 0.9, w: 3.4, step: 20, j: 0.6 }); pl(c, [[-190, 44], [-40, 26], [120, 12]], q, { c: '#a8c8e8', a: 0.35, w: 1.2, step: 20 }); var Pn = [[120, 8], [138, 4], [146, 6], [138, 9]]; fillP(c, Pn, '#e8eef4', 0.95); pl(c, Pn, q, { c: '#5a6a7a', a: 0.6, w: 0.8, close: true, os: 0 }); });
    };
    TH.mid = function (x, W, Hh, r) {
      mid0(x, W, Hh, r); var i;
      // からあげの丘（三つ）・エビフライ・ケチャップスパゲッティの アルミカップ・たくあん
      wc.put(x, W, 352, 60, 340, function (c, q) { [[-30, 486, 18], [8, 484, 22], [34, 490, 15], [0, 466, 17]].forEach(function (d) { var P = blob(d[0], d[1], d[2], d[2] * 0.86, 14, q, 0.34); wash(c, P, '#c97b2c', 0.95, q, { n: 5, v: 0.08, c2: '#a75a1b' }); hatch(c, P, { r: q, c: '#6a300e', a: 0.26, gap: 2, ang: 0.8, mul: true }); for (i = 0; i < 9; i++) fillP(c, blob(d[0] + (q() - 0.5) * d[2] * 1.3, d[1] + (q() - 0.5) * d[2], 2 + q() * 2.6, 1.8 + q() * 2, 6, q, 0.5), '#eeb85a', 0.75); pl(c, ring(d[0] - d[2] * 0.35, d[1] - d[2] * 0.35, d[2] * 0.3, d[2] * 0.16, 6, 3.5, 5), q, { c: '#fff6dc', a: 0.8, w: 1.4, os: 0 }); pl(c, P, q, { c: '#5a2a0c', a: 0.7, w: 1.1, close: true, step: 4 }); }); });
      wc.put(x, W, 1184, 54, 341, function (c, q) { var Cu = [[-40, 502], [-46, 470], [-36, 466], [-24, 472], [-12, 464], [0, 470], [12, 463], [24, 471], [36, 465], [46, 470], [40, 502]]; wash(c, Cu, '#d8dde4', 0.9, q, { n: 4, v: 0.03 }); hatch(c, Cu, { r: q, c: '#8a96a6', a: 0.3, gap: 2.4, ang: 1.4 }); pl(c, Cu, q, { c: '#5a6a7a', a: 0.6, w: 1, close: true, step: 5 });
        for (i = 0; i < 26; i++) { var a0 = q() * 6.28, cx = (q() - 0.5) * 60, cy = 462 + q() * 10; pl(c, ring(cx, cy, 6 + q() * 8, 3 + q() * 3, 10, a0, a0 + 3.5), q, { c: '#e07a3a', a: 0.85, w: 2, j: 0.2, step: 3, os: 0 }); }
        var K9 = blob(0, 456, 30, 9, 12, q, 0.3); wash(c, K9, '#d8402c', 0.85, q, { n: 4 }); fillP(c, ring(-8, 452, 6, 2, 8), '#ffe8e0', 0.7); fillP(c, ring(14, 454, 3, 2, 6), '#4f8a2e', 0.9); });
      wc.put(x, W, 440, 40, 342, function (c, q) { [[-12, 0.3], [4, -0.1], [18, 0.4]].forEach(function (d) { var P = rotP(ring(d[0], 496, 9, 6, 14), d[1], d[0], 496); wash(c, P, '#f4dc5a', 0.95, q, { n: 3 }); pl(c, ring(d[0], 496, 5, 3, 10), q, { c: '#c8a42a', a: 0.5, w: 0.7, os: 0 }); pl(c, P, q, { c: '#a8862a', a: 0.6, w: 0.8, close: true, step: 3 }); }); });
    };
    TH.near = function (x, W, Hh, r) {
      near0(x, W, Hh, r);
      // 紙パックの牛乳（ストローつき）と、ミチの名前の はし箱
      wc.put(x, W, 70, 50, 350, function (c, q) { var B = [[-28, 545], [-28, 452], [0, 440], [28, 452], [28, 545]]; wash(c, B, '#f8f6f0', 0.97, q, { n: 4, v: 0.02 }); hatch(c, [[6, 452], [28, 452], [28, 545], [6, 545]], { r: q, c: '#9aa6b6', a: 0.22, gap: 2.2, ang: 1.2 }); var Lb = [[-28, 476], [28, 476], [28, 512], [-28, 512]]; wash(c, Lb, '#5a8ac8', 0.85, q, { n: 3 }); fillP(c, ring(-8, 494, 9, 7, 12), '#ffffff', 0.9); fillP(c, ring(-10, 492, 2, 1.6, 6), '#3a3a42', 0.9); pl(c, B, q, { c: '#5a6a7a', a: 0.6, w: 1.1, close: true, step: 6 }); pl(c, [[0, 440], [0, 545]], q, { c: '#5a6a7a', a: 0.3, w: 0.8, os: 0 });
        pl(c, [[12, 448], [22, 404], [34, 396]], q, { c: '#e8607a', a: 0.9, w: 3, j: 0.1, os: 0 }); pl(c, [[12, 448], [22, 404], [34, 396]], q, { c: '#ffffff', a: 0.5, w: 1, j: 0.1, os: 0 }); });
      wc.put(x, W, 520, 120, 351, function (c, q) { c.translate(0, 524); c.rotate(0.02); var Bx = [[-110, -8], [110, -8], [112, 6], [-108, 8]]; wash(c, Bx, '#7aa8d8', 0.9, q, { n: 4, v: 0.02 }); hatch(c, Bx, { r: q, c: '#3a6aa8', a: 0.2, gap: 2.4, ang: 0.3 }); pl(c, Bx, q, { c: '#2a4a7a', a: 0.6, w: 1, close: true, step: 10 }); for (var i = 0; i < 5; i++) fillP(c, ring(-80 + i * 40, -1, 4, 3, 8), '#ffffff', 0.7); });
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
