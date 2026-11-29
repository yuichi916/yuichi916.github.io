// 二章 13 ページ「余白」（一時間目・国語）の部品。K.CH2P['13']。正本の筋: docs/2026-11-28-saga-v5.md の 2章と 8.
//  決まり（2026-11-29〜）: ドクン＝ハートの所の線に、心電図の波を刻む。旅人は自動で歩き、波をふむと跳ぶ（跳ぶかどうかは、線を描いた時に決まる）
//  なつかしい教室とノートの仕掛け（予告 → 登場 → 落ち）:
//   国語辞典の山（はじめての波）／漢字の「山」と、歩いてくる「人」／パラパラ漫画の棒人間（まねっこ）
//   ／いねむり（ねむけの Z を点でよける）／先生のチョーク投げ（頭の高さ＝青い帯で波を置かない・足もと＝波で跳ぶ）／出席、わすれてた
//   ／ナギの手紙の紙ひこうきに、波で飛び乗って、やぶいたページをこえる／消しかすの玉が ころがってくる → ねりけし／チャイム・「ここテストに出すぞ」・起立、礼
//  動く物（「人」・チョーク・消しかすの玉）は、旅人の位置で動かす。出会う所 Xm がいつも同じなので、帯はそこを基準に作る（zones）
//  帯は全部この部品で作る（物には noCue）。旅人が弾むのは 波の X より 9px 手前。跳び方の真ん中あたりで物を越える範囲だけを帯にする
(function (root) {
  'use strict';
  var K = root.K; K.CH2P = K.CH2P || {};
  var C = K.C, S0 = C.SCROLL;
  var st = (K.STAGES || []).filter(function (s) { return s.id === '13'; })[0];
  if (!st) return;
  function L(ja, en) { return { ja: ja, en: en }; }
  function H(a, b, c) { return K.hash(a, b, c); }
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, f) { return a + (b - a) * f; }
  function sm(v) { v = cl(v, 0, 1); return v * v * (3 - 2 * v); }
  function TT(o) { return K.T ? K.T(o.ja, o.en) : o.ja; }
  function fin(v) { return v != null && v !== Infinity; }

  // ==================== 1) ページのデータ ====================
  var JS = 9;                                                                          // 旅人が弾むのは、波の X − 9 あたり（波の台は X+3・はば 24）
  var TEACH = 7.6, TEACH_Z = 69;                                                       // 練習の関: 線の先が 辞典の山の 69px 手前で 紙が止まる。そこへの一回の波で ちょうど越える
  var TEAR = [25.4, 27.8], TX0 = TEAR[0] * S0, TX1 = TEAR[1] * S0, HX = TX0 - 40;      // ナギがやぶいて手紙にしたページ（跳んでも届かない）・紙ひこうきが待つ所
  var PLANE_T = 23.9, PZ = [TX0 - 170, TX0 - 60], RIDE = 18;                           // 紙ひこうきが来る時刻（線の先）・飛び乗る帯・乗っている高さ（線の上）
  // チョーク: [旅人と出会う所 Xm, 頭の高さか, 色]。旅人が Xm − CH_D まで来たら投げる。投げたあとは 旅人の位置で飛ぶ（いつも Xm で出会う）
  var CHALK = [[18.2 * S0, 1, '#fbfbf2'], [19.8 * S0, 0, '#f6cf3c'], [21.6 * S0, 1, '#f3907f']], CH_D = 140, CH_K = 380 / 140, CH_ALT = 50;
  // 消しかすの玉: [出会う所 Xm, 大きさ]。Xm + KESU_S に落ちて、旅人が近づくぶんだけ ころがってくる
  var KESU = [[29.3 * S0, 22], [30.75 * S0, 27], [32.2 * S0, 33]], KESU_K = 0.64, KESU_S = 120;
  var HITO = { Xm: 11.6 * S0, k: 0.4, s: 110 };                                       // 歩いてくる「人」: Xm + 110 に書かれて、旅人が近づくぶんだけ歩いてくる
  var ROLL = 4.0; // 朝の出席（先生が、出席簿を持って出てくる）
  var BOOKS = [
    [[L('国語辞典', 'DICTIONARY'), '#b8483a', 22, '#fff4e4'], [L('漢字ドリル', 'KANJI DRILL'), '#f1c64a', 12, '#5a3a10'], [L('現代文', 'READER'), '#5c9a6a', 16, '#f4fff0']],
    [[L('国語便覧', 'HANDBOOK'), '#3f6fb5', 24, '#f2f6ff'], [L('古語辞典', 'OLD WORDS'), '#7a4a8a', 18, '#fbefff'], [L('ノート', 'NOTEBOOK'), '#efe9d8', 16, '#3a3448']],
    [[L('国語辞典', 'DICTIONARY'), '#b8483a', 22, '#fff4e4'], [L('資料集', 'SOURCEBOOK'), '#e07a3a', 18, '#fff6ea'], [L('国語便覧', 'HANDBOOK'), '#3f6fb5', 20, '#f2f6ff'], [L('問題集', 'WORKBOOK'), '#5c9a6a', 16, '#f4fff0']]
  ];
  st.must = [[TEAR[0], TEAR[1]]]; // 大事な所: 紙ひこうきに乗れずに やぶいたページへ落ちたら、今まで通りの失敗（ほかの切れ目・山は、はい上がる・よじのぼる＝息が減るだけ）
  st.goal = 37.6; st.teach = TEACH; st.teachZ = TEACH_Z; st.check = [16.0, 28.4]; st.gaps = [[13.1, 13.814], [33.8, 34.514]]; 
  st.hook = L('自分の鼓動が、線に 波を きざむ', 'Your own heartbeat carves waves into the line');
  st.fx = [[13.9, 'zzz13'], [16.4, 'chalk13'], [PLANE_T, 'plane13'], [27.6, 'kesu13'], [35.8, 'chime']];
  // 光（シャボン玉）は、帯と物のところで線が平らになる高さに置く（線の高さ ＝ 光の高さ ＋ 20）。物の真上には置かない（跳ぶと取れない）
  //  チョークが飛んでくる所（17〜22）は、低い所に同じ高さでならべる（坂で跳ねると、頭のチョークに当たる）
  st.startY = 150; st.slope = 0.6; st.relax = 0.8; // 坂で遅れすぎない（遅れると、線を急に下げることになり、帯の所が平らにならない）
  // 光（シャボン玉）は、帯のまん中（旅人が波をふむ前に取る。線もそこで平らになる）と、物を越えた先（着地で取る）に置く。物の真上には置かない（跳ぶと取れない）
  //  線の高さ ＝ 光の高さ ＋ 20。はじめは高い所（出席の「うえへ」で ほとんど登らない。登ると旅人が遅れて、練習の関のあとで線を急に下げることになる）。出席のあとは 少し下りて 辞典の山、そのあと ゆっくり 下りて、あとは だいたい同じ高さ
  st.stars = [[1.2, 130], [3.3, 125], [5.2, 120], [6.4, 160], [7.1, 195], [9.36, 265], [11.1, 290], [12.07, 290], [12.96, 290], [14.2, 300], [15.13, 290], [16.14, 290],
    [17.3, 290], [19.24, 290], [20.2, 290], [22.1, 290], [23.6, 290], [24.58, 290], [26.6, 255], [28.8, 290], [30.26, 290], [31.7, 290], [33.66, 290], [35.64, 290], [36.8, 290]];
  st.drain = 10; st.gain = 0.26; st.hurt = 0.1; st.obsHurt = 0.12; st.missHurt = 0.14; // 波をはずしても一発では終わらない。はずしつづけると 息が切れる
  // ねむけの Z（点がぶつかる物。絵は自分で描くので種類をつける）。二つは 一つめの切れ目の上（歩かない所なので、点を上下に よけても 道は困らない）、一つは チョークの前の 高い所
  st.haz = [[13.14, 13.4, 262, 262, 22, 'zzz'], [13.52, 13.78, 352, 352, 22, 'zzz'], [16.25, 16.6, 250, 250, 22, 'zzz']];
  st.obs = []; // 道の上の物は init で足す（種類ごとの中身つき）
  st.when = L('十年後　一時間目　国語', 'Ten years later, 1st period: Japanese');
  st.diary = L('授業中、ノートのすみに 昔の旅人を描いた。わたしの心臓が ドクンと鳴ると、線に 波が立った。旅人は その波を ふんで 跳んだ。先生のチョークも、くぐって よけた。',
    'In class I drew my old traveler in the margin. When my heart went thump, a wave rose in the line, and she jumped off it. She even ducked the teacher\'s chalk.');
  st.notes = [[6.0, 140, L('十年ぶりに 描いた', 'First time in ten years'), 20, -0.03], [13.3, 456, L('国語。ねむい……', 'Japanese class. So sleepy…'), 20, 0.04], [36.8, 140, L('ここ、テストに出る！！', 'THIS WILL BE ON THE TEST!!'), 21, -0.03]];
  // 字幕・ひとことは 8 秒に一つしか出ない（scene.js）。出席（4.0 秒）と返事のあとは、チョークの青い帯・紙ひこうき・高い山の三つだけ
  st.memos = [[24.6, L('てんの こどう、あったかい', 'Your heartbeat is warm, Ten.'), 3.4, 'joy']];
  st.asks = [{ t: ROLL, kind: 'up', q: L('しゅっせき です。てん さーん？ いたら、うえへ', 'Roll call. Ten? If you\'re here, go up.'), yes: L('はーい！ ここに いるよ！', 'Here! I\'m right here!'), none: L('……おやすみ？', '…Absent?') }];
  st.lines = [[16.0, 19.0, L('青い帯では ドクン しない。チョークを くぐる！', 'Blue band: no thump. She ducks the chalk!')],
    [34.4, 36.4, L('高い山は、すばやく 二回で 高い波。', 'A tall pile: thump twice, quickly, for a tall wave.')]];

  // ==================== 2) 遊び（Node でも動く） ====================
  // 物の前の端 front に対する帯（線の先の X の範囲）。弾んでから前の端までの距離が、跳び方の真ん中寄りに来るように（坂や速さのぶれに強く）
  function band(front, h, w, lv, block) {
    var Hh = lv === 2 ? K.Sim.WAVE_H2 : K.Sim.WAVE_H1, r = K.Sim.padRange(h, w, 0, Hh, block) || [30, 80], apex = (lv === 2 ? 102 : 80) - w / 2 + 10;
    var dmax = Math.min(r[1] - 12, apex), dmin = r[0] + 10; if (dmax - dmin < 34) dmax = Math.min(r[1] - 6, dmin + 34);
    return [front + JS - dmax, front + JS - dmin];
  }
  function books(sim, t, h, w, set) { var o = sim.addObs(t, h, w, 'books13', { block: true, data: { set: set } }); o.noCue = true; return o; }
  function init(sim) {
    var pp = sim.pp, o, b; pp.pl = { st: 0, t: 0, y: 0, hy: null, ride: false }; pp.thr = 0; pp.thrT = []; pp.bonk = null; pp.ner = null; pp.exitT = null; pp.flipT = null; pp.tmax = -1e9; pp.zl = [];
    sim.fholes.push([TX0, TX1]); // やぶいたページ（切れ目の知らせは出さない。紙ひこうきで こえる）
    sim.haz.forEach(function (h) { if (h.kind === 'zzz') h.base = h.y0; });
    function zone(o, lv, z, label, kind) { pp.zl.push({ kind: kind || 'obs', X: z[2] != null ? z[2] : o.X - o.w / 2, z0: z[0], z1: z[1], lv: lv, o: o, label: label || null }); }
    // 練習の関: 国語辞典の山。紙が止まった所（線の先）の一回の波で越える。帯は 止まる所の少し手前から
    o = books(sim, TEACH, 40, 36, 0); b = band(o.X - o.w / 2, o.h, o.w, 1, true); zone(o, 1, [TEACH * S0 - TEACH_Z - 8, b[1]]); pp.zl[0].teach = true;
    // 漢字の「山」（すわっている）と、歩いてくる「人」
    o = sim.addObs(9.8, 36, 34, 'kanji13', { data: { ch: '山', yomi: 'やま', yomiEn: 'yama' } }); o.noCue = true; zone(o, 1, band(o.X - o.w / 2, o.h, o.w, 1, false));
    o = sim.addObs(HITO.Xm / S0, 36, 28, 'kanji13', { fall: (HITO.Xm + HITO.s + 8) / S0, data: { ch: '人', yomi: 'ひと', yomiEn: 'hito', walk: HITO, x0: HITO.Xm + HITO.s } }); o.X = HITO.Xm + HITO.s; o.noCue = true;
    zone(o, 1, [HITO.Xm - 92, HITO.Xm - 45, HITO.Xm - 14]);
    // いねむりの あとの 本の山（一回の波）
    o = books(sim, 15.6, 44, 38, 1); zone(o, 1, band(o.X - o.w / 2, o.h, o.w, 1, true));
    // チョークは、投げる時まで どこにもない。頭の高さ＝青い帯（そこで波を置くと、跳ねて当たる）・足もと＝赤い帯
    CHALK.forEach(function (c, i) { var q = sim.addObs(c[0] / S0, c[1] ? 12 : 14, 34, 'chalk13', { fall: 1e9, alt: c[1] ? CH_ALT : 0, data: { i: i, head: !!c[1], col: c[2], Xm: c[0] } }); q.X = c[0] + CH_K * CH_D; q.noCue = true;
      if (c[1]) zone(q, 1, [c[0] - 210, c[0] + 20, c[0] - 17], null, 'under'); else zone(q, 1, [c[0] - 110, c[0] - 45, c[0] - 17], ['あしもと！', 'FEET!']); });
    // 紙ひこうき（ナギの手紙）に飛び乗る帯。影は、待っている紙ひこうきの形
    pp.zl.push({ kind: 'obs', X: HX - 55, z0: PZ[0], z1: PZ[1], lv: 1, o: { h: 22, w: 110, alt: 48, X: HX }, label: ['のって！', 'HOP ON!'], plane: true });
    // 消しかすの玉: 消しゴムが こぼして、旅人が近づくと ころがってくる
    KESU.forEach(function (k, i) { var Xs = k[0] + KESU_S, q = sim.addObs(k[0] / S0, k[1], k[1] + 4, 'kesu13', { fall: (Xs + 10) / S0, data: { i: i, walk: { Xm: k[0], k: KESU_K, s: KESU_S }, x0: Xs } }); q.X = Xs; q.noCue = true;
      zone(q, 1, [k[0] - 95, k[0] - 42, k[0] - (k[1] + 4) / 2]); });
    // 高い山（すばやく二回の 高い波）
    o = books(sim, 36.2, 72, 40, 2); zone(o, 2, band(o.X - o.w / 2, o.h, o.w, 2, true));
    sim.obs.sort(function (a, b2) { return a.X - b2.X; });
  }
  // 帯（ch2hint.js と自動操作が読む）。毎回 新しく作る（sim.js が done・miss を書きこむので）
  function zones(sim) {
    var pp = sim.pp, out = [], i, q, o; if (!pp.zl) return out;
    for (i = 0; i < pp.zl.length; i++) { q = pp.zl[i]; o = q.o; if (o && (o.hit || o.past)) continue; if (q.plane && pp.pl && pp.pl.st >= 3) continue;
      out.push({ kind: q.kind, X: q.X, z0: q.z0, z1: q.z1, lv: q.lv, o: o, label: q.label }); }
    return out;
  }
  function chalks(sim, f) { for (var i = 0; i < sim.obs.length; i++) { var o = sim.obs[i]; if (o.kind === 'chalk13') f(o); } }
  function step(sim) {
    var pp = sim.pp, T = sim.T, t = sim.stageT(), pen = sim.penX(), i, o, d;
    for (i = 0; i < sim.haz.length; i++) { var h = sim.haz[i]; if (h.kind === 'zzz') h.y0 = h.y1 = h.base + 12 * Math.sin(6.2832 * (t / 1.7 + i * 0.37)); }
    if (!T || !T.active) return;
    if (T.X > pp.tmax) pp.tmax = T.X; var Tm = pp.tmax;
    // 練習の関: 紙が止まる前に、もう帯の中に波を置けていたら、止めない
    if (sim.teach && !sim.teach.done && !sim.teachHold) { var tz = pp.zl[0]; for (i = sim.spikes.length - 1; i >= 0; i--) { var s9 = sim.spikes[i]; if (s9.X >= tz.z0 - 2 && s9.X <= tz.z1 + 2) { sim.teach.done = true; sim.emit('teachDone', T.X, T.y); break; } } }
    // 練習の関が終わったら、旅人の歩く速さを もとに もどす（止まっている間 0 になっている。0 から歩きだすと 遅れて、線を急に下げることになる）
    if (sim.teach && sim.teach.done && !pp.tRel) { pp.tRel = true; if (T.u < C.SCROLL) T.u = C.SCROLL; }
    // パラパラ漫画: はじめての 波で本の山をこえてから（教える所と かさならないように）
    if (pp.flipT == null && (!sim.teach || sim.teach.done) && T.X > TEACH * S0 + 110) { pp.flipT = t; sim.emit('flip13', pen, sim.dotY); }
    for (i = 0; i < sim.obs.length; i++) { o = sim.obs[i]; d = o.data; if (!d) continue;
      // 歩いてくる「人」・ころがる消しかすの玉: 旅人が近づくぶんだけ こちらへ（いつも Xm で出会う）。書かれた（落ちた）所より 先へは行かない
      if (d.walk) { if (!sim.obsOn(o)) continue; var w9 = d.walk, nx = Math.min(w9.Xm + w9.s, w9.Xm + w9.k * (w9.Xm - Tm));
        if (!d.on) { d.on = t; if (o.kind === 'kesu13') sim.emit('kesuDrop', o.X, sim.dotY, { i: d.i }); else sim.emit('hitoWrite', o.X, sim.dotY); }
        if (nx < o.X - 0.01) { if (!d.moving) { d.moving = t; if (o.kind === 'kesu13' && d.i === 0) sim.emit('kesuGo', o.X, sim.dotY); } o.X = Math.max(nx, o.X - w9.k * 900 * C.DT); }
        continue; }
      // チョーク: 旅人が Xm − CH_D まで来たら、順に投げる。投げたあとは、旅人の位置で飛ぶ（Xm で出会い、そのまま うしろへ）
      if (o.kind === 'chalk13') { if (o.fall > 1e8) { if (pp.thr === d.i && Tm >= d.Xm - CH_D) { o.fall = o.go = t; pp.thrT.push(t); pp.thr++; sim.emit('chalkThrow', pen, sim.dotY, { i: d.i, head: d.head }); } else continue; }
        o.X = d.Xm + CH_K * (d.Xm - Tm); }
    }
    // 頭の高さのチョーク: 旅人の足もとの道から測って、頭のすぐ上（坂でも、立っていれば当たらない。跳ぶと当たる）
    var gT = sim.g(T.X);
    chalks(sim, function (o) { if (!o.data.head || o.past || o.hit) return; var gx = sim.g(sim.obsX(o)); if (fin(gT) && fin(gx)) o.alt = gx - gT + CH_ALT; });
    // まねっこの棒人間に、一本目のチョークが当たる（旅人のうしろ）
    if (!pp.bonk) chalks(sim, function (o) { if (o.data.i === 0 && o.past && !pp.bonk) { pp.bonk = { X: T.X - 58, t: t }; sim.emit('bonk13', T.X - 58, T.y); } });
    // 消しかすの玉が、旅人のうしろで ねりけしになる
    if (!pp.ner) for (i = 0; i < sim.obs.length; i++) { var o2 = sim.obs[i]; if (o2.kind === 'kesu13' && o2.data.i === 2 && (o2.past || o2.hit)) { pp.ner = { t: t }; sim.emit('ner13', T.X - 60, T.y); break; } }
    plane(sim);
  }
  // 紙ひこうき: 0 まだ 1 飛んでくる 2 待っている 3 乗る（弾んで いちばん高い所で乗り、やぶれたページの上を運ぶ） 4 飛んでいった 5 乗りそこねた
  function plane(sim) {
    var p = sim.pp.pl, T = sim.T, t = sim.stageT(), i;
    if (p.st === 0) { if (t < PLANE_T) return; p.st = 1; p.t = 0; sim.emit('planeCome', HX, sim.dotY); }
    p.t += C.DT;
    var gl = sim.trailAt(HX), base = (gl != null ? gl : sim.dotY) - 62; p.hy = p.hy == null ? base : p.hy + (base - p.hy) * (1 - Math.exp(-C.DT * 3)); // 待つ高さ（線がまだなければ、点の高さ）
    if (p.st === 1 && p.t > 0.6) p.st = 2;
    if (p.st === 1 || p.st === 2) {
      // 帯の中の波で 弾んだら、乗る
      for (i = sim.spikes.length - 1; i >= 0; i--) { var sp = sim.spikes[i]; if (sp.used && sp.X >= PZ[0] - 2 && sp.X <= PZ[1] + 2 && !T.onGround) { p.st = 3; p.t = 0; p.ride = false; p.bx = T.X; p.by = T.y; sim.emit('planeBoard', T.X, T.y); break; } }
      if (p.st !== 3 && T.X > TX0 - 2) { p.st = 5; p.t = 0; sim.emit('planeMiss', T.X, T.y); }
    }
    if (p.st !== 3) return;
    T.inHole = true; // やぶれた所の手前で、自動の小跳びをしない
    if (!p.ride) { if (T.vy < -30 && !T.onGround) return; p.ride = true; p.y = T.y; p.rt = t; }
    var gN = sim.g(T.X + 3);
    if (T.X >= TX1 + 1 && fin(gN)) { p.st = 4; p.t = 0; T.inHole = false; T.vy = 0; if (T.y > gN) T.y = gN; T.y0air = T.y; sim.pp.exitT = t; sim.emit('planeOff', T.X, T.y); return; }
    var ty = sim.trailAt(T.X + 8); if (ty == null) ty = p.y + RIDE; ty = cl(ty - RIDE, C.TOP - 6, C.BOT); var g0 = sim.g(T.X); if (fin(g0)) ty = Math.min(ty, g0 - RIDE);
    p.y += (ty - p.y) * (1 - Math.exp(-C.DT * 5)); // すべるように
    // 紙ひこうきは、自分の速さで運ぶ（遅れをもとにもどす速さ）
    var uw = cl(C.SCROLL + sim.KL * (sim.penX() - T.X - sim.L0), 110, 175); T.u += (uw - T.u) * (1 - Math.exp(-C.DT * 3));
    T.y = p.y; T.y0air = p.y; T.vy = 0; T.onGround = false; T.jumped = true; T.dj = true; T.airT = 0; T.roll = null; T.down = 0; T.slip = null;
  }


  // ==================== 3) 絵（ブラウザだけ） ====================
  var FONT = function () { return (K.FONT && K.FONT.hand) || 'sans-serif'; };
  function txt(x, s, px, py, size, o) { if (K.sceneText) K.sceneText(x, s, px, py, size, o || {}); }
  // 二度がきのボールペン・鉛筆の線
  function pen(x, pts, col, w, seed, close) { var k, i; x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = col; var a0 = x.globalAlpha; for (k = 0; k < 2; k++) { x.globalAlpha = a0 * (k ? 0.55 : 1); x.lineWidth = w * (k ? 0.6 : 1); x.beginPath(); for (i = 0; i < pts.length; i++) { var px = pts[i][0] + (H(i, k + 2, seed) - 0.5) * w * 1.1, py = pts[i][1] + (H(i, k + 5, seed) - 0.5) * w * 1.1; if (i) x.lineTo(px, py); else x.moveTo(px, py); } if (close) x.closePath(); x.stroke(); } x.restore(); }
  function poly(x, pts) { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); x.closePath(); }
  function fillP(x, pts, col, a) { x.save(); if (a != null) x.globalAlpha *= a; x.fillStyle = col; poly(x, pts); x.fill(); x.restore(); }
  // 色鉛筆のぬり（形の中に、ななめの線）
  function hatch(x, pts, col, a, gap, ang, w, seed) {
    var i, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (i = 0; i < pts.length; i++) { x0 = Math.min(x0, pts[i][0]); y0 = Math.min(y0, pts[i][1]); x1 = Math.max(x1, pts[i][0]); y1 = Math.max(y1, pts[i][1]); }
    var ca = Math.cos(ang), sa = Math.sin(ang), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 2, d, k = 0;
    x.save(); poly(x, pts); x.clip(); x.strokeStyle = col; x.lineCap = 'round';
    for (d = -R; d <= R; d += gap * (0.8 + 0.4 * H(k, 1, seed))) { k++; var px = cx - sa * d, py = cy + ca * d; x.globalAlpha = a * (0.6 + 0.5 * H(k, 2, seed)); x.lineWidth = w * (0.8 + 0.4 * H(k, 3, seed)); x.beginPath(); x.moveTo(px - ca * R, py - sa * R); x.lineTo(px + ca * R, py + sa * R); x.stroke(); }
    x.restore();
  }
  function ring(cx, cy, rx, ry, n, a0, a1) { var p = [], i; a0 = a0 || 0; a1 = a1 == null ? 6.2832 : a1; for (i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; }
  function rect(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
  var SPR = {};
  function spr(key, w, h, ox, oy, draw) { var s = SPR[key]; if (s) return s; if (!K.wc || !K.wc.canvas) return null; var q = 2, c = K.wc.canvas(w * q, h * q), x = c.getContext('2d'); x.setTransform(q, 0, 0, q, ox * q, oy * q); draw(x); return (SPR[key] = { c: c, w: w, h: h, ox: ox, oy: oy }); }
  function put(ctx, s, x, y, k, an, a) { if (!s) return; ctx.save(); if (a != null) ctx.globalAlpha *= a; ctx.translate(x, y); if (an) ctx.rotate(an); if (k !== 1) ctx.scale(k, k); ctx.drawImage(s.c, -s.ox, -s.oy, s.w, s.h); ctx.restore(); }
  function fxT(name) { for (var i = 0; i < st.fx.length; i++) if (st.fx[i][1] === name) return st.fx[i][0]; return null; }
  // 画面だけの状態（巻き戻すと、作りなおす）
  var V = null, Vs = null;
  function vis(sim) { if (Vs !== sim) { Vs = sim; V = { hist: [], said: {}, pops: [], ans: null, hitT: {} }; } return V; }
  function pop(v, s, x, y, size, col, dur) { v.pops.push({ s: s, x: x, y: y, size: size, col: col, t0: Vs ? Vs.tReal : 0, dur: dur || 1.0, rot: (Math.random() - 0.5) * 0.2 }); if (v.pops.length > 10) v.pops.shift(); }

  // ---------- 道の上の物 ----------
  function drawBooks(ctx, o, sim, t, i) {
    var set = BOOKS[(o.data && o.data.set) || 0], tot = 0, k, y = 0; for (k = 0; k < set.length; k++) tot += set[k][2]; var sc = o.h / tot, en = K.lang === 'en';
    ctx.save(); ctx.fillStyle = 'rgba(40,30,40,0.18)'; ctx.beginPath(); ctx.ellipse(4, 1, o.w * 0.8, 4, 0, 0, 7); ctx.fill(); ctx.restore();
    for (k = 0; k < set.length; k++) {
      var b = set[k], bh = b[2] * sc, bw = o.w * (1.32 - 0.05 * k) + (H(i, k, 61) - 0.5) * 4, ox = (H(i, k, 62) - 0.5) * 7, top = y - bh;
      var P = rect(ox - bw / 2, top, bw, bh - 0.8); fillP(ctx, P, b[1]); hatch(ctx, P, 'rgba(0,0,0,1)', 0.08, 2.6, -0.9, 0.9, 70 + k + i);
      fillP(ctx, rect(ox + bw / 2 - 5, top + 1.6, 4, bh - 4), '#fbf6e8'); for (var j = 0; j < 3; j++) pen(ctx, [[ox + bw / 2 - 4.6, top + 3 + j * (bh - 6) / 2.5], [ox + bw / 2 - 1.2, top + 3 + j * (bh - 6) / 2.5]], 'rgba(90,80,70,0.4)', 0.6, 75 + j);
      pen(ctx, P, '#2e2a3c', 1.3, 300 + i * 5 + k, true);
      if (bh > 9) txt(ctx, TT(b[0]), ox - 2, top + bh / 2, cl(bh * 0.62, 8, en ? 9 : 11.5), { col: b[3], halo: 0 });
      y = top + 0.6;
    }
  }
  function drawKanji(ctx, o, sim, t, i) {
    if (!sim.obsOn(o)) return; var d0 = o.data || {}, app = d0.on != null ? cl((t - d0.on) / 0.35, 0, 1) : 1;
    var h = o.h * (0.2 + 0.8 * sm(app)), ch = d0.ch, walk = !!d0.moving && !o.past && !o.hit, sw = walk ? Math.sin(t * 11) * 5 : 0, b = Math.floor((sim.tReal || 0) * 8), seed = 500 + i * 7 + (b % 3), INKC = '#1c1b26';
    ctx.save(); ctx.fillStyle = 'rgba(30,26,40,0.16)'; ctx.beginPath(); ctx.ellipse(0, 1, o.w * 0.62, 3.6, 0, 0, 7); ctx.fill(); ctx.restore();
    if (ch === '山') {
      pen(ctx, [[0, -h], [0.6, -h * 0.5], [0, -3]], INKC, 5.6, seed); pen(ctx, [[-16, -h * 0.6], [-16.4, -3]], INKC, 6, seed + 1); pen(ctx, [[16, -h * 0.6], [16.6, -3]], INKC, 6, seed + 2); pen(ctx, [[-16, -3], [0, -2.4], [16.6, -3]], INKC, 5.6, seed + 3);
      ctx.fillStyle = '#fbfbf4'; ctx.beginPath(); ctx.arc(-5, -h * 0.42, 2.6, 0, 7); ctx.arc(5, -h * 0.42, 2.6, 0, 7); ctx.fill(); ctx.fillStyle = INKC; ctx.beginPath(); ctx.arc(-4.4, -h * 0.42, 1.2, 0, 7); ctx.arc(5.6, -h * 0.42, 1.2, 0, 7); ctx.fill();
    } else {
      // 歩く「人」: 二画が、そのまま足（てくてく）
      ctx.save(); if (walk) ctx.translate(0, -Math.abs(Math.sin(t * 11)) * 3);
      pen(ctx, [[1, -h], [-1, -h * 0.62], [-6 + sw * 0.4, -h * 0.3], [-13 + sw, -2]], INKC, 5.4, seed); pen(ctx, [[0, -h * 0.6], [5, -h * 0.34], [13 - sw, -2]], INKC, 5.4, seed + 1);
      ctx.fillStyle = INKC; ctx.beginPath(); ctx.arc(2, -h - 6, 4.2, 0, 7); ctx.fill(); ctx.restore();
      if (walk) txt(ctx, K.T('てくてく', 'step step'), 4, -h - 22, 12, { col: '#3a3448', halo: 4 });
    }
    txt(ctx, K.T(o.data.yomi, o.data.yomiEn || o.data.yomi), o.w * 0.5 + 10, -h * 0.66, 11, { col: '#d8402c', halo: 3, rot: 0.05 }); // 赤えんぴつの ふりがな
  }
  function drawKesu(ctx, o, sim, t, i) {
    if (!sim.obsOn(o)) return; var r = o.h / 2, rollA = -(((o.data && o.data.x0) || o.X) - sim.obsX(o)) / Math.max(6, r), k, drop = t - (o.fall || 0);
    ctx.save(); if (drop < 0.3) ctx.translate(0, -90 * (1 - sm(drop / 0.3)));
    ctx.fillStyle = 'rgba(40,30,40,0.16)'; ctx.beginPath(); ctx.ellipse(0, 1, r * 1.1, 3, 0, 0, 7); ctx.fill();
    ctx.translate(0, -r); ctx.rotate(rollA);
    ctx.fillStyle = '#e4d8dc'; ctx.beginPath(); ctx.arc(0, 0, r * 0.92, 0, 7); ctx.fill();
    for (k = 0; k < 11; k++) { var a = H(k, 1, 90 + i) * 6.28, d = r * 0.68 * H(k, 2, 90 + i), L9 = r * (0.35 + 0.3 * H(k, 3, 90 + i)), cx = Math.cos(a) * d, cy = Math.sin(a) * d, b2 = a + 1.4;
      ctx.lineCap = 'round'; ctx.strokeStyle = k % 3 ? '#cbbec4' : '#b9a8b4'; ctx.lineWidth = r * 0.34; ctx.beginPath(); ctx.moveTo(cx - Math.cos(b2) * L9 / 2, cy - Math.sin(b2) * L9 / 2); ctx.quadraticCurveTo(cx + 2, cy - 2, cx + Math.cos(b2) * L9 / 2, cy + Math.sin(b2) * L9 / 2); ctx.stroke(); }
    pen(ctx, ring(0, 0, r * 0.95, r * 0.95, 16), '#7d7088', 1.2, 95 + i);
    ctx.restore();
    // ころがった あとの、こぼれた かす
    for (k = 0; k < 4; k++) { var px = r * 0.8 + 6 + k * 7 + H(k, 5, i) * 5; ctx.fillStyle = 'rgba(160,140,150,' + (0.6 - k * 0.12) + ')'; ctx.beginPath(); ctx.ellipse(px, -1.5, 2.6, 1.4, H(k, 6, i) * 3, 0, 7); ctx.fill(); }
  }

  // ---------- チョーク（投げた瞬間から、紙の先でも描く） ----------
  var HAND = [800, 318]; // 先生の手（ふりかぶった時）
  function chalkStick(ctx, x, y, an, col, len) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(an); var L9 = len || 30;
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-L9 / 2, -4.2); ctx.lineTo(L9 / 2 - 2, -4.6); ctx.quadraticCurveTo(L9 / 2 + 2, 0, L9 / 2 - 2, 4.6); ctx.lineTo(-L9 / 2, 4.2); ctx.quadraticCurveTo(-L9 / 2 - 3, 0, -L9 / 2, -4.2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(-L9 / 2, 1.2, L9 - 2, 3);
    pen(ctx, [[-L9 / 2, -4.2], [L9 / 2 - 2, -4.6], [L9 / 2 + 1, 0], [L9 / 2 - 2, 4.6], [-L9 / 2, 4.2], [-L9 / 2 - 2, 0]], '#4a4656', 1.1, 610, true);
    ctx.restore();
  }
  function drawChalks(ctx, sim, SX, clock, v) {
    var t = sim.stageT(), T = sim.T, gT = T.active ? sim.g(T.X) : null;
    chalks(sim, function (o) {
      var d = o.data, on = sim.obsOn(o); if (!on) return; var X = sim.obsX(o), x = SX(X); if (x < -60 || x > C.W + 60) return;
      var u = t - o.go, gx = sim.g(X), yT = d.head ? (fin(gT) ? gT - CH_ALT - 6 : sim.dotY - 56) : (fin(gx) ? gx - 7 : sim.dotY - 7), k = sm(u / 0.32), y = lerp(HAND[1], yT, k);
      if (o.hit) { var ht = v.hitT[d.i] == null ? (v.hitT[d.i] = sim.tReal) : v.hitT[d.i], hu = sim.tReal - ht; if (hu > 0.9) return; chalkStick(ctx, SX(T.X) + 10 + hu * 120, y - hu * 160 + hu * hu * 420, hu * 16, d.col); return; }
      // 速さの線とチョークの粉
      ctx.save(); ctx.strokeStyle = 'rgba(120,120,140,0.5)'; ctx.lineWidth = 1.4; ctx.lineCap = 'round'; for (var q = 0; q < 4; q++) { var qy = y - 6 + q * 4; ctx.beginPath(); ctx.moveTo(x + 22 + q * 6, qy); ctx.lineTo(x + 60 + q * 12, qy); ctx.stroke(); } ctx.restore();
      ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.7)'; for (q = 0; q < 6; q++) { ctx.globalAlpha = 0.6 - q * 0.08; ctx.beginPath(); ctx.arc(x + 18 + q * 11 + H(q, 1, d.i) * 6, y + (H(q, 2, d.i) - 0.5) * 8, 3 + q * 0.9, 0, 7); ctx.fill(); } ctx.restore();
      chalkStick(ctx, x, y, d.head ? u * 17 : -(X - o.X) / 6, d.col);
      // 合図: 頭の高さ（そのまま）・足もと（ドクン）
      if (!o.past && x > SX(T.X) + 30) { var lab = d.head ? K.T('あたま！ くぐる', 'HEAD! duck') : K.T('あしもと！ とぶ', 'FEET! jump'), ly = d.head ? y - 26 : y - 30;
        txt(ctx, lab, x - 24, ly, 16, { col: d.head ? '#2f4f9a' : '#c8341f', halo: 6, rot: -0.04 });
        if (d.head) pen(ctx, [[x - 4, ly + 9], [x - 4, ly + 16], [x - 8, ly + 12], [x - 4, ly + 16], [x, ly + 12]], '#2f4f9a', 1.6, 620); }
    });
  }
  // ---------- ねむけの Z ----------
  function drawZ(ctx, sim, SX, clock) {
    var cam = sim.penX(), i; for (i = 0; i < sim.haz.length; i++) { var h = sim.haz[i]; if (h.kind !== 'zzz') continue; var x0 = SX(h.X0), x1 = SX(h.X1); if (x1 < -60 || x0 > C.W + 60) continue;
      var past = h.X1 < cam, al = past ? lerp(1, 0.15, cl((cam - h.X1) / 160, 0, 1)) : 1, cx = (x0 + x1) / 2, y = h.y0, wob = Math.sin(clock * 3 + i) * 0.12;
      ctx.save(); ctx.globalAlpha = al * 0.35; ctx.fillStyle = '#c9d6f2'; ctx.beginPath(); ctx.arc(cx, y, h.hw + 6, 0, 7); ctx.fill(); ctx.restore();
      ctx.save(); ctx.globalAlpha = al; txt(ctx, 'Z', cx, y + 2, 50, { col: '#3b4f8c', halo: 6, rot: -0.12 + wob, bold: true }); txt(ctx, 'z', cx + 30, y - 26, 26, { col: '#5a6aa8', halo: 4, rot: 0.1 - wob }); txt(ctx, 'z', cx + 46, y - 46, 16, { col: '#7a86b8', halo: 3, rot: 0.2 }); ctx.restore(); }
  }
  // ---------- やぶいたページ（下のページが見える） ----------
  function edge(X, k) { var p = [], j; for (j = 0; j <= 28; j++) { var y = 52 + j * 16.4, jag = (H(j, k, 131) - 0.5) * 16 + (j % 2 ? 4 : -4); p.push([X + jag, y]); } return p; }
  function drawTear(ctx, sim, SX, clock) {
    var x0 = SX(TX0), x1 = SX(TX1); if (x1 < -30 || x0 > C.W + 30) return; var E0 = edge(x0, 1), E1 = edge(x1, 2), P = E0.concat(E1.slice().reverse()), j;
    ctx.save(); fillP(ctx, P, '#ece5d3'); ctx.save(); poly(ctx, P); ctx.clip();
    ctx.strokeStyle = 'rgba(150,176,214,0.55)'; ctx.lineWidth = 1; for (j = 0; j < 17; j++) { var ly = 34 + j * 28 + 0.5; ctx.beginPath(); ctx.moveTo(x0 - 20, ly); ctx.lineTo(x1 + 20, ly); ctx.stroke(); }
    ctx.globalAlpha = 0.25; ctx.fillStyle = '#5a4a40'; ctx.fillRect(x0 - 12, 40, 22, 470); ctx.globalAlpha = 1; // 左のはしの影
    for (j = 0; j < 7; j++) { var wy = 90 + j * 56, wx = x0 + 30 + H(j, 3, 9) * 60; pen(ctx, [[wx, wy], [wx + 40 + H(j, 4, 9) * 80, wy + (H(j, 5, 9) - 0.5) * 4]], 'rgba(120,120,140,0.22)', 2.2, 140 + j); }
    ctx.restore();
    pen(ctx, E0, '#fbf8ef', 3.2, 150); pen(ctx, E1, '#fbf8ef', 3.2, 151); pen(ctx, E0, 'rgba(70,64,80,0.55)', 1.1, 152); pen(ctx, E1, 'rgba(70,64,80,0.55)', 1.1, 153);
    ctx.restore();
    var mx = (x0 + x1) / 2; if (mx > -80 && mx < C.W + 80) { txt(ctx, K.T('ここ、1まい もらった！ ―ナギ', 'Borrowed this page! —Nagi'), mx, 78, 17, { col: '#2f4f9a', halo: 6, rot: -0.03 }); pen(ctx, [[mx - 60, 92], [mx + 64, 90]], 'rgba(47,79,154,0.5)', 1.2, 155); }
  }

  // ---------- まねっこの棒人間 ----------
  function stickman(ctx, x, y, o) {
    var ph = o.ph || 0, col = o.col || '#3c3e4e', lw = o.lw || 2.4, sw = Math.sin(ph), cw = Math.cos(ph), sd = o.seed || 800;
    ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); if (o.s && o.s !== 1) ctx.scale(o.s, o.s);
    var hip = [0, -25], nk = [2, -43];
    if (o.bow) { nk = [14, -36]; }
    if (o.air) { pen(ctx, [hip, [9, -16], [5, -5]], col, lw, sd); pen(ctx, [hip, [-7, -17], [-13, -9]], col, lw, sd + 1); }
    else { pen(ctx, [hip, [sw * 7 + 2, -12], [sw * 12, 0]], col, lw, sd); pen(ctx, [hip, [-sw * 7 + 2, -12], [-sw * 12, 0]], col, lw, sd + 1); }
    pen(ctx, [hip, nk], col, lw, sd + 2);
    if (o.wave) { pen(ctx, [[nk[0], nk[1] + 3], [nk[0] + 10, nk[1] - 6], [nk[0] + 12 + Math.sin(ph * 2) * 4, nk[1] - 18]], col, lw, sd + 3); pen(ctx, [[nk[0], nk[1] + 3], [nk[0] - 8, nk[1] + 12], [nk[0] - 12, nk[1] + 20]], col, lw, sd + 4); }
    else if (o.bow) { pen(ctx, [[nk[0] - 2, nk[1] + 2], [nk[0] - 4, nk[1] + 14], [nk[0] - 6, nk[1] + 24]], col, lw, sd + 3); }
    else { pen(ctx, [[nk[0], nk[1] + 3], [nk[0] + cw * 9, nk[1] + 12], [nk[0] + cw * 15, nk[1] + 7]], col, lw, sd + 3); pen(ctx, [[nk[0], nk[1] + 3], [nk[0] - cw * 9, nk[1] + 12], [nk[0] - cw * 14, nk[1] + 18]], col, lw, sd + 4); }
    var hx = nk[0] + (o.bow ? 6 : 2), hy = nk[1] - 9;
    if (o.fill) { ctx.fillStyle = o.fill; ctx.beginPath(); ctx.arc(hx, hy, 9.5, 0, 7); ctx.fill(); }
    pen(ctx, ring(hx, hy, 9, 9.5, 14), col, lw, sd + 5, true);
    // 赤いはちまき（ライバルのしるし）
    pen(ctx, [[hx - 9, hy - 3], [hx + 9, hy - 4]], '#d8402c', 2.6, sd + 6); pen(ctx, [[hx - 9, hy - 3], [hx - 18, hy - 6 + Math.sin(ph * 2) * 3], [hx - 25, hy - 2 + Math.sin(ph * 2 + 1) * 4]], '#d8402c', 2, sd + 7);
    if (o.dizzy) { pen(ctx, [[hx - 5, hy - 3], [hx - 1, hy + 1]], col, 1.4, sd + 8); pen(ctx, [[hx - 1, hy - 3], [hx - 5, hy + 1]], col, 1.4, sd + 9); pen(ctx, [[hx + 2, hy - 3], [hx + 6, hy + 1]], col, 1.4, sd + 10); pen(ctx, [[hx + 6, hy - 3], [hx + 2, hy + 1]], col, 1.4, sd + 11); }
    else { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(hx + 2.5, hy - 0.5, 1.4, 0, 7); ctx.arc(hx + 6.5, hy - 0.5, 1.4, 0, 7); ctx.fill(); pen(ctx, [[hx + 2, hy + 4], [hx + 5, hy + 5.5], [hx + 8, hy + 3.6]], col, 1.2, sd + 12); }
    ctx.restore();
  }
  function histAt(v, tq) { var h = v.hist, i; for (i = h.length - 1; i >= 0; i--) if (h[i][0] <= tq) return h[i]; return h[0] || null; }
  function drawStick(ctx, sim, SX, clock, v) {
    var t = sim.stageT(), T = sim.T, pp = sim.pp, tf = pp.flipT, b = Math.floor(clock * 8); if (tf == null) return;
    if (T.active && !sim.ending) { var last = v.hist[v.hist.length - 1]; if (!last || sim.tReal - last[0] > 0.012) v.hist.push([sim.tReal, T.X, T.y, T.onGround ? 1 : 0]); while (v.hist.length > 240) v.hist.shift(); }
    if (t < tf + 0.9) return;
    var col = '#3c3e4e', hq;
    // 一本目のチョークが当たった: うしろに たおれて、目をまわして のびる
    if (pp.bonk && !pp.ner) {
      var bx = SX(pp.bonk.X), by = sim.g(pp.bonk.X); if (!fin(by)) by = sim.trailAt(pp.bonk.X); if (by == null || bx < -60) return; var bu = t - pp.bonk.t, fall = sm(bu / 0.35);
      stickman(ctx, bx - 10 * fall, by, { rot: -1.45 * fall, dizzy: true, air: bu < 0.35, seed: 800 + (b % 3) * 20, col: col });
      if (bu < 1.0) txt(ctx, K.T('コツン！', 'BONK!'), bx + 4, by - 78 - bu * 20, 22, { col: '#c8341f', halo: 6, rot: -0.1, alpha: 1 - cl((bu - 0.7) / 0.3, 0, 1) });
      if (bu > 0.3) { for (var k = 0; k < 3; k++) { var a = clock * 4 + k * 2.09; txt(ctx, '★', bx - 34 + Math.cos(a) * 14, by - 12 + Math.sin(a) * 5, 11, { col: '#e0a51e', halo: 3 }); } if (bu < 2.6) txt(ctx, K.T('きゅう〜', 'ugh…'), bx - 30, by - 34, 13, { col: '#3a3448', halo: 4 }); }
      return;
    }
    var put0 = !pp.ner && t < tf + 1.5, tq = sim.tReal - 0.42; hq = histAt(v, tq); if (!hq) return;
    var x = SX(hq[1]) - 2, y = hq[2], ph = hq[1] * 0.085;
    if (pp.ner) { // ねりけしで ふっかつ（灰色の、ぷにっとした棒人間）
      var nu = t - pp.ner.t; if (nu < 0.6) { var gx = SX(T.X) - 70, gy = sim.g(T.X - 70); if (!fin(gy)) gy = T.y; ctx.save(); ctx.fillStyle = '#a9a0b4'; ctx.beginPath(); ctx.ellipse(gx, gy - 9 * sm(nu / 0.6), 10 + 8 * sm(nu / 0.6), 9 * sm(nu / 0.6) + 2, 0, 0, 7); ctx.fill(); ctx.restore(); txt(ctx, K.T('こねこね', 'knead knead'), gx, gy - 34, 13, { col: '#5a4a6a', halo: 4 }); return; }
      col = '#7a6f8a'; stickman(ctx, x, y, { ph: ph, air: !hq[3], seed: 860 + (b % 3) * 20, col: col, lw: 4.2, wave: sim.ending && sim.ending.type === 'clear' ? false : nu < 1.8, bow: sim.ending && sim.ending.type === 'clear', fill: '#c9c0d2' });
      if (nu < 2.2) txt(ctx, K.T('ねりけしで ふっかつ！', 'Back as kneaded eraser!'), x, y - 82, 14, { col: '#5a4a6a', halo: 5, rot: -0.04 });
      return;
    }
    // パラパラ漫画から とびだして、旅人のうしろへ
    if (put0) { var ju = (t - tf - 0.9) / 0.6, jx = lerp((v.padX == null ? 24 : v.padX) + 86, x, sm(ju)), jy = lerp(470, y, sm(ju)) - Math.sin(Math.PI * cl(ju, 0, 1)) * 120; stickman(ctx, jx, jy, { air: true, seed: 800 + (b % 3) * 20, s: lerp(0.6, 1, sm(ju)) }); if (ju < 1) txt(ctx, K.T('とうっ！', 'HUP!'), jx + 10, jy - 72, 16, { col: '#c8341f', halo: 5 }); return; }
    stickman(ctx, x, y, { ph: ph, air: !hq[3], seed: 800 + (b % 3) * 20, col: col });
    if (t > tf + 1.5 && t < tf + 3.2) txt(ctx, K.T('まねっこ だよーん', 'copy, copy!'), x - 6, y - 80, 13, { col: '#3a3448', halo: 4, rot: 0.04 });
  }
  // ---------- 紙ひこうき（ナギの手紙） ----------
  function planeArt() {
    return spr('plane13', 230, 96, 120, 30, function (x) {
      var W = [[-112, -2], [104, -8], [-58, 14]], Kl = [[-112, -2], [104, -8], [-46, 30]];
      fillP(x, Kl, '#e9e5d6'); fillP(x, W, '#fbf8ee');
      x.save(); poly(x, W); x.clip(); x.strokeStyle = 'rgba(126,165,216,0.75)'; x.lineWidth = 1; for (var k = -3; k < 8; k++) { x.beginPath(); x.moveTo(-120, -10 + k * 7); x.lineTo(110, -16 + k * 7); x.stroke(); } x.strokeStyle = 'rgba(240,195,190,0.9)'; x.beginPath(); x.moveTo(-70, -20); x.lineTo(-80, 30); x.stroke(); x.restore();
      hatch(x, Kl, '#9a8f7a', 0.25, 2.4, 0.5, 0.8, 41);
      pen(x, [[-112, -2], [104, -8], [-58, 14], [-112, -2]], '#4a4c66', 1.8, 42); pen(x, [[-112, -2], [-46, 30], [104, -8]], '#4a4c66', 1.6, 43); pen(x, [[-112, -2], [40, -5]], '#4a4c66', 1.1, 44);
      // やぶいた はし（ぎざぎざ）
      var j, P = []; for (j = 0; j <= 8; j++) P.push([-112 + j * 6, -2 + j * 2 + (j % 2 ? 3 : -2)]); pen(x, P, '#6a6c80', 1, 45);
      txt(x, 'ミチへ', 10, 2, 13, { col: '#d8402c', halo: 0, rot: -0.05 }); pen(x, ring(54, 0, 6, 5, 10), '#ff7aa8', 1.4, 46);
    });
  }
  function drawPlane(ctx, sim, SX, clock, v) {
    var p = sim.pp.pl, T = sim.T; if (!p || p.st === 0) return; var tx = SX(T.X), gy = sim.g(T.X), s = planeArt(), u = p.t, x, y, an = 0, k = 0.72, hx = SX(HX), hy = p.hy == null ? sim.dotY - 62 : p.hy;
    if (!fin(gy)) gy = T.y;
    // 1 左下（ナギの席）から 大きな弧で飛んできて、やぶいたページの手前で待つ 2 ふわふわ待つ 3 弾んだ旅人の足の下へ すべりこみ、乗せて運ぶ 4 飛んでいく 5 乗りそこねて 飛んでいく
    if (p.st === 1) { var f = sm(u / 0.6); x = lerp(120, hx, f); y = lerp(C.H + 40, hy, f) - Math.sin(f * Math.PI) * 150; an = -0.5 * (1 - f); }
    else if (p.st === 2) { x = hx + Math.sin(clock * 2.2) * 6; y = hy + Math.sin(clock * 4) * 5; an = Math.sin(clock * 3) * 0.05 - 0.04; }
    else if (p.st === 3) { var ty = p.ride ? T.y + 3 : T.y + 6, c = p.ride ? 1 : sm(u / 0.3), s1 = sim.trailAt(T.X + 20), s0 = sim.trailAt(T.X - 20); an = p.ride && s1 != null && s0 != null ? cl(Math.atan2(s1 - s0, 40), -0.5, 0.5) * 0.8 : -0.08;
      x = lerp(hx, tx - 2, c); y = lerp(hy, ty, c); k = lerp(0.72, 1, c); }
    else if (p.st === 4) { if (u > 1.4) return; x = tx + 20 + u * 460; y = T.y - u * 300; an = -0.35; k = 1; }
    else { if (u > 1.6) return; x = hx + 40 + u * 420; y = hy - 6 - u * 160; an = -0.2; }
    if (p.st === 3 || p.st === 1) { ctx.save(); ctx.strokeStyle = 'rgba(110,130,180,0.45)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; for (var q = 0; q < 3; q++) { ctx.beginPath(); ctx.moveTo(x - 100 * k, y + 4 + q * 8); ctx.lineTo(x - (150 + q * 30) * k, y + 6 + q * 9); ctx.stroke(); } ctx.restore(); }
    put(ctx, s, x, y, k, an);
    // 待っている間: 旅人が来る所（やぶれた所の手前）に「のって！」。押すのは、ハートが赤い帯にいる時（帯は ch2hint.js が出す）
    if (p.st === 2 || (p.st === 1 && u > 0.35)) { var bl = 0.65 + 0.35 * Math.sin(clock * 10); txt(ctx, K.T('のって！', 'Hop on!'), x + 30, y - 46, 24, { col: '#2f4f9a', halo: 7, rot: -0.05 });
      txt(ctx, K.T('てまえに 波を！', 'a wave before me!'), x + 34, y - 74, 16, { col: '#c8341f', halo: 6, alpha: bl, rot: 0.04 }); }
  }
  // 飛んでいった紙ひこうきが ひらいて、手紙になる（落ち）
  function letterArt() {
    return spr('letter13' + K.lang, 300, 170, 150, 85, function (x) {
      var P = [[-140, -74], [138, -78], [142, 76], [-138, 78]]; fillP(x, [[-134, -66], [146, -70], [150, 84], [-132, 86]], 'rgba(60,50,40,0.18)'); fillP(x, P, '#fbf8ee');
      x.save(); poly(x, P); x.clip(); x.strokeStyle = 'rgba(126,165,216,0.7)'; x.lineWidth = 1; for (var k = 0; k < 7; k++) { x.beginPath(); x.moveTo(-150, -50 + k * 22); x.lineTo(150, -52 + k * 22); x.stroke(); }
      x.strokeStyle = 'rgba(150,150,160,0.35)'; [[-140, -20, 140, -10], [-30, -78, -10, 78], [60, -78, 80, 78]].forEach(function (q) { x.beginPath(); x.moveTo(q[0], q[1]); x.lineTo(q[2], q[3]); x.stroke(); }); x.restore(); // 折り目
      pen(x, [[-140, -74], [138, -78], [142, 76], [-138, 78]], '#4a4c66', 1.6, 47, true);
      var en = K.lang === 'en';
      txt(x, en ? 'To Michi,' : 'ミチへ', -96, -54, 18, { col: '#2f4f9a', halo: 0, align: 'left' });
      txt(x, en ? 'you were asleep, weren\'t you?' : 'さっき、ねてたでしょ？', -110, -10, en ? 17 : 21, { col: '#3a3448', halo: 0, align: 'left' });
      txt(x, en ? 'Nice duck on the chalk!' : 'チョーク、セーフ！', -100, 30, en ? 17 : 20, { col: '#d8402c', halo: 0, align: 'left' });
      txt(x, en ? '—Nagi' : '―ナギ', 96, 58, 17, { col: '#2f4f9a', halo: 0 });
      pen(x, ring(-118, 28, 9, 8, 12), '#ff7aa8', 1.6, 48);
    });
  }
  // ---------- 先生（チョーク投げ・出席） ----------
  function teacherArt(pose) {
    return spr('tch' + pose + K.lang, 250, 330, 125, 320, function (x) {
      var SKIN = '#f3d6b6', SH = '#fbfbf6', TIE = '#c84a3c', INK9 = '#2e2a3c';
      // 体（白いシャツ、まくった そで、ネクタイ）
      var B = [[-82, 0], [-74, -150], [-40, -186], [40, -186], [74, -150], [82, 0]]; fillP(x, B, SH); hatch(x, B, '#9aa6c8', 0.22, 3, -1.0, 0.9, 51);
      pen(x, B, INK9, 2, 52); fillP(x, [[-8, -184], [8, -184], [12, -120], [0, -100], [-12, -120]], TIE); for (var k = 0; k < 4; k++) pen(x, [[-10, -170 + k * 18], [10, -176 + k * 18]], 'rgba(255,240,200,0.8)', 2, 53 + k); pen(x, [[-8, -184], [8, -184], [12, -120], [0, -100], [-12, -120], [-8, -184]], INK9, 1.4, 57);
      pen(x, [[-40, -186], [-12, -168], [0, -186], [12, -168], [40, -186]], INK9, 1.6, 58);
      // チョークの粉（シャツに白い手のあと）
      x.fillStyle = 'rgba(255,255,255,0.9)'; [[30, -120], [44, -96], [-50, -70]].forEach(function (q, i) { x.beginPath(); x.ellipse(q[0], q[1], 9, 5, i, 0, 7); x.fill(); });
      // 腕
      var arm = pose === 'up' ? [[-60, -160], [-92, -210], [-96, -262]] : pose === 'th' ? [[-60, -160], [-110, -175], [-150, -178]] : [[-58, -150], [-50, -100], [-10, -96]];
      pen(x, arm, INK9, 16, 59); pen(x, arm, SH, 12, 60); var hd = arm[2]; fillP(x, ring(hd[0], hd[1], 11, 10, 14), SKIN); pen(x, ring(hd[0], hd[1], 11, 10, 14), INK9, 1.4, 61);
      if (pose === 'up') { fillP(x, rect(hd[0] - 4, hd[1] - 26, 8, 22), '#fbfbf2'); pen(x, rect(hd[0] - 4, hd[1] - 26, 8, 22), INK9, 1.1, 62, true); }
      var arm2 = pose === 'bk' ? [[58, -150], [48, -100], [10, -96]] : [[60, -160], [74, -100], [64, -50]]; pen(x, arm2, INK9, 16, 63); pen(x, arm2, SH, 12, 64);
      if (pose === 'bk') { var BK = [[-54, -126], [54, -130], [58, -70], [-50, -66]]; fillP(x, BK, '#3d5c9c'); pen(x, BK, INK9, 1.6, 65, true); txt(x, K.T('出席簿', 'ROLL BOOK'), 2, -98, 15, { col: '#f4f0e4', halo: 0 }); }
      // 首と頭（七三わけ・めがね・ふとい まゆ）
      fillP(x, rect(-14, -206, 28, 24), SKIN); var Hd = ring(0, -250, 44, 52, 26); fillP(x, Hd, SKIN); hatch(x, Hd, '#d89a7a', 0.2, 2.6, 0.6, 0.9, 66); pen(x, Hd, INK9, 2, 67, true);
      var HR = [[-46, -250], [-44, -290], [-14, -306], [28, -304], [48, -280], [46, -252], [30, -280], [-6, -286], [-30, -266]]; fillP(x, HR, '#2a2830'); pen(x, HR, INK9, 1.4, 68, true); pen(x, [[-6, -286], [-10, -300]], '#5a5a66', 1.2, 69);
      [-17, 17].forEach(function (cx, i) { pen(x, ring(cx, -250, 13, 11, 16), INK9, 2.2, 70 + i, true); x.fillStyle = 'rgba(200,230,255,0.45)'; x.beginPath(); x.ellipse(cx, -250, 12, 10, 0, 0, 7); x.fill(); x.fillStyle = INK9; x.beginPath(); x.arc(cx + (pose === 'bk' ? 0 : -3), -249, 3, 0, 7); x.fill(); });
      pen(x, [[-4, -250], [4, -250]], INK9, 1.8, 72); pen(x, [[-30, -268], [-8, -262]], INK9, 4.2, 73); pen(x, [[30, -268], [8, -262]], INK9, 4.2, 74);
      if (pose === 'bk') pen(x, [[-12, -222], [0, -218], [12, -222]], INK9, 2, 75);
      else { var M = ring(0, -220, 13, 10, 14); fillP(x, M, '#7a2a28'); pen(x, M, INK9, 1.6, 76, true); fillP(x, ring(0, -214, 7, 3.5, 10), '#e06a6a'); }
      // おこりマーク（こめかみ）
      if (pose !== 'bk') { var ax = 34, ay = -286; pen(x, [[ax - 8, ay - 2], [ax - 2, ay - 2], [ax - 2, ay - 8]], '#d8402c', 2.4, 77); pen(x, [[ax + 8, ay - 2], [ax + 2, ay - 2], [ax + 2, ay - 8]], '#d8402c', 2.4, 78); pen(x, [[ax - 8, ay + 4], [ax - 2, ay + 4], [ax - 2, ay + 10]], '#d8402c', 2.4, 79); pen(x, [[ax + 8, ay + 4], [ax + 2, ay + 4], [ax + 2, ay + 10]], '#d8402c', 2.4, 80); }
      fillP(x, ring(-44, -246, 6, 10, 10), SKIN); fillP(x, ring(44, -246, 6, 10, 10), SKIN); pen(x, ring(44, -246, 6, 10, 10, -1.4, 1.4), INK9, 1.4, 81);
    });
  }
  // ナギ: ミチのとなりの席の友だち（小一から）。紺のセーラー服・赤いスカーフ・おかっぱ・黄色のヘアピン。胸に名札
  function nagiArt() {
    return spr('nagi' + K.lang, 250, 310, 125, 300, function (x) {
      var SKIN = '#f6dcc0', NAVY = '#2d3f6e', HAIR = '#3a2a24', INK9 = '#2e2a3c', en = K.lang === 'en';
      var B = [[-90, 0], [-82, -108], [-50, -140], [50, -140], [82, -108], [90, 0]]; fillP(x, B, NAVY); hatch(x, B, '#1c2a52', 0.35, 3, -1.0, 0.9, 201); pen(x, B, INK9, 2, 202);
      // セーラーの えり（白い二本線）と 赤いスカーフ
      var CL = [[-50, -140], [0, -78], [50, -140]]; pen(x, CL, '#f4f2ea', 3, 203); pen(x, [[-40, -140], [0, -92], [40, -140]], '#f4f2ea', 2, 204);
      var SC = [[-14, -98], [14, -98], [20, -80], [6, -46], [0, -60], [-6, -46], [-20, -80]]; fillP(x, SC, '#d8402c'); pen(x, SC, INK9, 1.4, 205, true);
      // 名札（黄色い付箋）
      var NT = [[-52, -40], [50, -42], [52, -2], [-50, 0]]; fillP(x, NT, '#fff27a'); pen(x, NT, 'rgba(120,96,40,0.7)', 1.2, 206, true);
      txt(x, en ? 'NAGI' : 'ナギ', 0, -24, en ? 20 : 22, { col: '#2e2a3c', halo: 0 }); txt(x, en ? 'next-seat friend' : 'となりの席の 友だち', 0, -7, en ? 11 : 12, { col: '#5a4a30', halo: 0 });
      // 手をふる うで（紺のそで・はだの手）
      var AR = [[64, -118], [100, -160], [96, -214]]; pen(x, AR, INK9, 18, 207); pen(x, AR, NAVY, 14, 208); fillP(x, ring(96, -224, 12, 13, 14), SKIN); pen(x, ring(96, -224, 12, 13, 14), INK9, 1.4, 209, true);
      for (var f = 0; f < 3; f++) pen(x, [[88 + f * 7, -232], [86 + f * 8, -246]], INK9, 1.2, 210 + f);
      // 首・後ろ髪・顔・前髪
      fillP(x, rect(-13, -160, 26, 26), SKIN); pen(x, [[-13, -160], [-13, -138]], INK9, 1.2, 214); pen(x, [[13, -160], [13, -138]], INK9, 1.2, 215);
      var HB = ring(0, -206, 58, 60, 28).filter(function (q) { return q[1] < -150; }); HB.push([52, -150], [-52, -150]); fillP(x, HB, HAIR); pen(x, HB, INK9, 1.6, 216, true);
      var FC = ring(0, -204, 44, 50, 26); fillP(x, FC, SKIN); hatch(x, FC, '#e8b090', 0.16, 2.6, 0.6, 0.9, 217); pen(x, FC, INK9, 2, 218, true);
      var BG = [[-46, -212], [-44, -242], [-16, -260], [20, -258], [46, -240], [47, -212], [32, -220], [14, -216], [-6, -221], [-26, -216]]; fillP(x, BG, HAIR); pen(x, BG, INK9, 1.6, 219, true);
      pen(x, [[-10, -252], [-14, -226]], '#5a4440', 1, 220); pen(x, [[12, -250], [10, -222]], '#5a4440', 1, 221);
      // 黄色のヘアピン（目じるし）
      pen(x, [[22, -236], [40, -228]], INK9, 7, 222); pen(x, [[22, -236], [40, -228]], '#f2c443', 5, 223); pen(x, [[25, -240], [43, -232]], INK9, 5, 224); pen(x, [[25, -240], [43, -232]], '#ffe27a', 3, 225);
      // 目（大きな黒目と光）・まゆ・ほお・口（にっこり）
      [-17, 17].forEach(function (cx, i) { x.fillStyle = '#2a2031'; x.beginPath(); x.ellipse(cx, -198, 6.5, 8.5, 0, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(cx + 2, -201, 2.2, 0, 7); x.fill(); pen(x, [[cx - 9, -210], [cx, -214], [cx + 9, -210]], INK9, 1.6, 226 + i); pen(x, [[cx - 8, -218], [cx, -221], [cx + 8, -218]], '#4a3a34', 1.6, 228 + i); });
      x.fillStyle = 'rgba(240,120,130,0.32)'; x.beginPath(); x.ellipse(-29, -184, 8, 4.5, 0, 0, 7); x.ellipse(29, -184, 8, 4.5, 0, 0, 7); x.fill();
      var MO = [[-10, -176], [0, -168], [10, -176]]; var MF = [[-10, -176], [10, -176], [0, -166]]; fillP(x, MF, '#c0504a'); pen(x, MO, INK9, 1.6, 230); pen(x, [[-10, -176], [10, -176]], INK9, 1.4, 231);
      fillP(x, ring(-45, -200, 5, 9, 10), SKIN); fillP(x, ring(45, -200, 5, 9, 10), SKIN);
    });
  }
  // 0.4〜3.9 秒: 左下（となりの席）から顔を出して、旅人へ手をふる（右は題の札と先生が使う）。先生が来る前に、引っこむ
  function drawNagi(ctx, sim, clock) {
    var t = sim.stageT(), t0 = 0.4, t1 = Math.min(3.9, ROLL - 0.15); if (t < t0 || t > t1 + 0.4) return;
    var up = sm((t - t0) / 0.35) * (1 - sm((t - t1) / 0.35)), x = 128, y = C.H - 26 + (1 - up) * 260, k = 0.8, wave = Math.sin(clock * 7) * 0.04;
    put(ctx, nagiArt(), x, y, k, wave);
    var hy = y - 300 * k, s1 = t < 2.1 ? K.T('おはよ、ミチ。また らくがき？', 'Morning, Michi. Doodling again?') : t < t1 - 0.5 ? K.T('その子、ちっちゃい ミチ？', 'Is that a tiny you?') : K.T('やばっ、先生！', 'Uh-oh, teacher!');
    if (up > 0.6) txt(ctx, s1, 400, 436, 19, { col: '#2f3a5e', halo: 7, rot: -0.03, alpha: (up - 0.6) / 0.4 });
  }
  function tSay(ctx, s, x, y) { txt(ctx, s, x, y, 19, { col: '#3a3448', halo: 7, rot: -0.03 }); }
  function drawTeacher(ctx, sim, SX, clock, v) {
    var t = sim.stageT(), t0 = fxT('chalk13'), pp = sim.pp, tr = pp.thrT || [], n = tr.length, last = n ? tr[n - 1] : -9, done = n >= CHALK.length;
    var tOut = done ? last + 1.0 : 99; if (t < t0 - 0.1 || t > tOut + 0.6) return;
    // 投げる直前はふりかぶり（up）、投げた 0.28 秒は前へ（th）
    var pose = n && t - last < 0.28 ? 'th' : 'up', inK = sm((t - t0 + 0.1) / 0.35), outK = sm((t - tOut) / 0.5);
    var x = lerp(1130, 880, inK) + outK * 60, y = C.H + 10 + outK * 260 + (pose === 'th' ? 6 : 0), sk = 0.86, hy0 = y - 300 * sk;
    put(ctx, teacherArt(pose), x, y, sk, pose === 'th' ? -0.04 : 0.02 * Math.sin(clock * 3));
    // 手に持っている、次のチョーク（頭か、足もとか）
    if (pose === 'up' && !done && t > t0 + 0.25) { var nc = CHALK[n], hx = x + (-96) * sk, hy = y + (-262 - 14) * sk; chalkStick(ctx, hx, hy, -1.4, nc[2], 22); txt(ctx, nc[1] ? K.T('あたま！', 'HEAD!') : K.T('あしもと！', 'FEET!'), hx - 62, hy + 10, 19, { col: nc[1] ? '#2f4f9a' : '#c8341f', halo: 6, rot: -0.06 }); }
    if (t < t0 + 1.2) txt(ctx, K.T('ミチ！ ねるなー！', 'Michi! No sleeping!'), x - 40, hy0 - 26, 22, { col: '#3a3448', halo: 7, rot: -0.04, alpha: sm((t - t0) / 0.2) });
    else if (!done && !n) tSay(ctx, K.T('チョーク、いくぞー！', 'Chalk incoming!'), x - 40, hy0 - 26);
    else if (!done && n && t - last > 0.3) tSay(ctx, K.T('まだまだー！', 'Here comes another!'), x - 30, hy0 - 26);
    else if (done && t > last + 0.4) tSay(ctx, K.T('……よし。ねてないな', '…Good. You\'re awake.'), x - 50, hy0 - 26);
  }
  // 朝の出席: 出席簿を持った先生。点が上へ行って返事をすると、首をかしげて「出」の はんこ
  function drawRoll(ctx, sim, clock, v) {
    var t = sim.stageT(), a = sim.asks && sim.asks[0], res = a ? a.st : 0; if (v.rollA == null && a && a.st >= 2 && a.res === 'none') { v.rollA = t; v.rollOk = false; }
    var tA = v.rollA, tOut = tA != null ? tA + 2.6 : ROLL + 6.2; if (t < ROLL - 0.5 || t > tOut + 0.6) return;
    var inK = sm((t - ROLL + 0.5) / 0.4), outK = sm((t - tOut) / 0.5), x = lerp(1130, 880, inK) + outK * 60, y = C.H + 28 + outK * 260, sk = 0.86, hy0 = y - 300 * sk;
    put(ctx, teacherArt('bk'), x, y, sk, 0.02 * Math.sin(clock * 2.4));
    if (tA == null && t < ROLL + 0.9) tSay(ctx, K.T('出席を とります', 'Taking roll call.'), x - 40, hy0 - 26);
    else if (tA == null && res === 1) tSay(ctx, K.T('……てん さーん？', '…Ten?'), x - 30, hy0 - 26);
    if (tA != null) { tSay(ctx, v.rollOk ? K.T('……ん？ いま、だれか 返事した？', '…Hm? Did someone answer?') : K.T('……休み、と', '…Absent, then.'), x - 90, hy0 - 26);
      if (v.rollOk) { var sx = x - 10, sy = y - 92 * sk, k = cl((t - tA) / 0.15, 0, 1); ctx.save(); ctx.globalAlpha = k; ctx.translate(sx, sy); ctx.scale(1.6 - 0.6 * k, 1.6 - 0.6 * k); pen(ctx, ring(0, 0, 16, 14, 18), '#d8402c', 3, 90); txt(ctx, K.T('出', '✓'), 0, 0, 16, { col: '#d8402c', halo: 0 }); ctx.restore(); } }
  }
  // ---------- パラパラ漫画（ノートの左下に置いた メモ帳。角をはじくと、棒人間が 走る） ----------
  function SXg(sim, X) { return C.NOW_X + X - sim.penX(); }
  function drawFlip(ctx, sim, clock) {
    var t = sim.stageT(), tf = sim.pp.flipT, u = t - tf; if (tf == null || u < -0.5 || u > 1.7) return; var a = cl((u + 0.5) / 0.3, 0, 1) * cl((1.7 - u) / 0.4, 0, 1), k, fr = Math.floor(Math.max(0, u) * 14), ph = (Math.max(0, u) * 14) % 1;
    var v = vis(sim); if (v.padX == null) v.padX = sim.T.active && SXg(sim, sim.T.X) < 300 ? 330 : 24; var X0 = v.padX, Y0 = 392, W = 156, Hh = 112;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(X0, Y0); ctx.rotate(-0.05);
    fillP(ctx, rect(6, 8, W, Hh), 'rgba(60,50,40,0.22)'); for (k = 4; k >= 1; k--) { fillP(ctx, rect(k * 1.6, k * 1.8, W, Hh), k % 2 ? '#efe9d8' : '#f6f1e2'); pen(ctx, [[W + k * 1.6, k * 1.8], [W + k * 1.6, Hh + k * 1.8], [k * 1.6, Hh + k * 1.8]], 'rgba(70,64,80,0.45)', 1, 160 + k); }
    var page = rect(0, 0, W, Hh); fillP(ctx, page, '#fbf8ee'); pen(ctx, page, '#3a3448', 1.6, 165, true); fillP(ctx, rect(-3, -2, 9, Hh + 4), '#4a5a8a'); // とじてある所
    pen(ctx, [[14, 92], [W - 10, 92]], 'rgba(90,90,110,0.6)', 1.2, 166);
    // めくれていく一枚（とじ目を軸に、くるっと。うすい紙なので、下の絵が すける）
    if (u > 0 && u < 0.95) { var c = Math.cos(ph * Math.PI), w2 = W * c; ctx.save(); ctx.globalAlpha *= 0.55; var P = [[6, 0], [6 + w2, -10 * Math.sin(ph * Math.PI)], [6 + w2, Hh - 10 * Math.sin(ph * Math.PI)], [6, Hh]]; fillP(ctx, P, c > 0 ? '#fdfbf4' : '#ece6d4'); pen(ctx, P, 'rgba(58,52,72,0.7)', 1.2, 167, true); ctx.restore(); }
    stickman(ctx, 50 + (fr % 8) * 9, 92, { ph: fr * 1.4, s: 0.95, seed: 870 + (fr % 3), air: fr % 4 === 0 });
    for (k = 1; k <= 3; k++) pen(ctx, [[44 + (fr % 8) * 9 - k * 9, 70 + k * 4], [36 + (fr % 8) * 9 - k * 11, 70 + k * 4]], 'rgba(90,90,110,0.5)', 1.2, 168 + k); // はやさの線
    ctx.restore();
    if (u > 0 && u < 1.1) { txt(ctx, K.T('パラパラ', 'flip flip'), X0 + 150, Y0 - 16 - (fr % 2) * 3, 22, { col: '#2f4f9a', halo: 6, rot: -0.1 }); txt(ctx, K.T('ミチの パラパラ漫画が、うごいた！？', 'Michi\'s flipbook came alive!?'), X0 + 180, Y0 - 44, 16, { col: '#3a3448', halo: 6, align: 'left' }); }
  }
  // ---------- いねむり（まぶたが下りてくる） ----------
  function drawLids(ctx, sim, clock) {
    var t = sim.stageT(), tz = fxT('zzz13'), tc = fxT('chalk13'), k; if (t < tz || t > tc + 0.5) return;
    k = t < tc ? sm((t - tz) / 2.2) * (0.85 + 0.15 * Math.sin(clock * 1.6)) : 1 - sm((t - tc) / 0.12); if (k <= 0.01) return;
    var j, top = [], bot = []; for (j = 0; j <= 24; j++) { var x = j * 40 - 10, cv = Math.sin(j / 24 * Math.PI); top.push([x, 10 + (40 + 34 * cv) * k + Math.sin(j * 0.7 + clock) * 4 * k]); bot.push([x, C.H - 8 - (26 + 22 * cv) * k - Math.sin(j * 0.6 + clock * 1.3) * 3 * k]); }
    ctx.save(); ctx.fillStyle = 'rgba(46,40,70,' + (0.34 * k) + ')'; ctx.beginPath(); ctx.moveTo(-10, -10); top.forEach(function (q) { ctx.lineTo(q[0], q[1]); }); ctx.lineTo(C.W + 20, -10); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-10, C.H + 10); bot.forEach(function (q) { ctx.lineTo(q[0], q[1]); }); ctx.lineTo(C.W + 20, C.H + 10); ctx.closePath(); ctx.fill(); ctx.restore();
    ctx.save(); ctx.globalAlpha = 0.5 * k; pen(ctx, top, '#3a3448', 2, 170); for (j = 2; j < 24; j += 3) pen(ctx, [[top[j][0], top[j][1]], [top[j][0] - 4, top[j][1] + 9]], '#3a3448', 1.4, 171 + j); ctx.restore();
    if (t < tc && k > 0.4) txt(ctx, K.T('……ねむい', '…so sleepy'), C.NOW_X - 90, 70 + 60 * k, 18, { col: '#3a3448', halo: 6, alpha: (k - 0.4) * 1.6, rot: 0.04 });
    if (t > tc && t < tc + 0.5) txt(ctx, K.T('パチッ！', 'BLINK!'), C.NOW_X - 40, 160, 30, { col: '#c8341f', halo: 8, rot: 0.05, alpha: 1 - (t - tc) / 0.5 });
  }
  // ---------- 消しゴム（ねむい時の ミミズ字を 消す） ----------
  function eraserArt() {
    return spr('eraser13' + K.lang, 150, 80, 75, 40, function (x) {
      var B = [[-64, -26], [62, -28], [64, 26], [-62, 28]]; fillP(x, B, '#fbfbf6'); hatch(x, B, '#b8b8c8', 0.18, 3, -0.8, 0.8, 21); pen(x, B, '#3a3448', 1.6, 22, true);
      var Sl = [[-20, -30], [60, -32], [62, 30], [-18, 32]]; fillP(x, Sl, '#ff9ab8'); hatch(x, Sl, '#e05a8a', 0.3, 2.6, -1.1, 1, 23); pen(x, Sl, '#3a3448', 1.4, 24, true);
      for (var k = 0; k < 5; k++) { var cx = -2 + k * 13, cy = -12 + (k % 2) * 22; txt(x, '★', cx, cy, 11, { col: '#fff6a8', halo: 0 }); }
      txt(x, K.lang === 'en' ? 'ERASER' : 'けしごむ', 22, 2, 12, { col: '#ffffff', halo: 0 });
      pen(x, [[-64, -26], [-70, -8], [-66, 10], [-62, 28]], '#3a3448', 1.2, 25); // すりへった角
    });
  }
  function drawEraser(ctx, sim, clock) {
    var t = sim.stageT(), tk = fxT('kesu13'), u = t - tk, ED = ((KESU[KESU.length - 1][0] + KESU_S + 10) / S0) - tk + 0.3; if (u < -1.0 || u > ED + 0.5) return; // 三つめの玉を落とすまで、ごしごし
    // 予告: ねむい時に書いた ミミズ字
    var wa = u < 0 ? cl((u + 1) / 0.3, 0, 1) : 1 - cl(u / 1.3, 0, 1), wx = 740, wy = 158, j, P = [];
    if (wa > 0) { for (j = 0; j <= 40; j++) P.push([wx + j * 5, wy + Math.sin(j * 1.3) * 7 + Math.sin(j * 0.31) * 6]); ctx.save(); ctx.globalAlpha = wa; pen(ctx, P, '#5a5c67', 2, 180); txt(ctx, K.T('ねむ……い', 'slee……py'), wx + 60, wy - 26, 16, { col: '#5a5c67', halo: 4, rot: 0.12 }); ctx.restore(); }
    if (u < 0 || u > ED + 0.4) return;
    var inK = sm(u / 0.3), outK = sm((u - ED) / 0.4), ex = 800 + Math.sin(u * 15) * 46, ey = lerp(-80, 150, inK) - outK * 260;
    put(ctx, eraserArt(), ex, ey, 1, Math.sin(u * 15) * 0.08);
    // こぼれる消しかす（ペン先へ）
    if (u < ED) { ctx.save(); for (j = 0; j < 14; j++) { var f = (u * 1.4 + H(j, 1, 7)) % 1, sx = ex - 50 + H(j, 2, 7) * 100, sy = ey + 30, tx = C.NOW_X - 14 + H(j, 3, 7) * 28, ty = sim.dotY - 4, px = lerp(sx, tx, f), py = lerp(sy, ty, f * f) - Math.sin(f * Math.PI) * 30; ctx.strokeStyle = '#bfb2ba'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 4, py + 2); ctx.stroke(); } ctx.restore(); }
  }
  // ---------- 終わり: チャイム → テストに出すぞ → 起立、礼 ----------
  function drawEnd(ctx, sim, clock) {
    var t = sim.stageT(), tc = fxT('chime'), i;
    if (t > tc + 0.5 && t < tc + 2.2) { var a = cl((t - tc - 0.5) / 0.2, 0, 1) * cl((tc + 2.2 - t) / 0.3, 0, 1); ctx.save(); ctx.globalAlpha = a; txt(ctx, K.T('じゃ、ここ テストに 出すからなー', 'OK, this part WILL be on the test!'), 760, 176, 21, { col: '#3a3448', halo: 7, rot: -0.03 }); pen(ctx, [[900, 190], [950, 210]], '#3a3448', 2, 190); ctx.restore(); }
    if (t > tc + 2.0 && t < tc + 4.0) { var b = cl((t - tc - 2.0) / 0.15, 0, 1) * cl((tc + 4.0 - t) / 0.4, 0, 1); for (i = 0; i < 6; i++) txt(ctx, K.T('えーーっ！', 'Awww!'), 160 + i * 140 + H(i, 1, 5) * 40, 150 + H(i, 2, 5) * 90, 16 + H(i, 3, 5) * 14, { col: i % 2 ? '#2f4f9a' : '#3a3448', halo: 6, rot: (H(i, 4, 5) - 0.5) * 0.4, alpha: b }); }
    if (sim.ending && sim.ending.type === 'clear') { var e = sim.ending.t, c = sm(e / 0.25); txt(ctx, K.T('きりーつ！ れい！', 'All rise! Bow!'), 480, 196, 40 + 6 * (1 - c), { col: '#c8341f', halo: 9, rot: -0.03, alpha: c }); txt(ctx, K.T('（日直 ミチ）', '(class monitor: Michi)'), 480, 238, 17, { col: '#3a3448', halo: 6, alpha: c }); }
  }
  function drawPops(ctx, sim, v) { var i, n = sim.tReal; for (i = v.pops.length - 1; i >= 0; i--) { var q = v.pops[i], u = n - q.t0; if (u > q.dur || u < 0) { v.pops.splice(i, 1); continue; } var a = cl(u / 0.08, 0, 1) * cl((q.dur - u) / 0.3, 0, 1), sc = u < 0.12 ? 1.5 - 0.5 * (u / 0.12) : 1; ctx.save(); ctx.translate(q.x, q.y - u * 20); ctx.scale(sc, sc); txt(ctx, q.s, 0, 0, q.size, { col: q.col, halo: 7, rot: q.rot, alpha: a }); ctx.restore(); } }

  // 大きな絵は、ページのはじめに一コマに一枚ずつ作っておく（見せ場の時に つっかえないように）
  var PRE = [function () { teacherArt('bk'); }, function () { teacherArt('up'); }, function () { teacherArt('th'); }, function () { planeArt(); }, function () { eraserArt(); }, function () { letterArt(); }];
  // ---------- 音 ----------
  function au() { return K.audio && K.audio.ctx ? K.audio : null; }
  function chimeTune(A) { var N = [64, 60, 62, 55, 55, 62, 64, 60]; N.forEach(function (m, i) { A.p('bell', m, 0.05 + i * 0.6, 0.34, 2.4); A.p('glock', m + 12, 0.05 + i * 0.6, 0.06, 1.4); }); }

  K.CH2P['13'] = {
    init: init,
    step: step,
    zones: zones,
    kinds: { books13: drawBooks, kanji13: drawKanji, kesu13: drawKesu, chalk13: function () {} },
    back: function (ctx, sim, SX, clock) { var v = vis(sim); if (PRE.length) PRE.shift()(); drawStick(ctx, sim, SX, clock, v); drawPlane(ctx, sim, SX, clock, v); },
    line: function (ctx, sim, SX, clock) { var v = vis(sim); drawTear(ctx, sim, SX, clock); drawZ(ctx, sim, SX, clock); drawChalks(ctx, sim, SX, clock, v); },
    front: function (ctx, sim, SX, clock) { var v = vis(sim), p = sim.pp.pl;
      // 字幕は 8 秒に一つ（scene.js）。待たされて 3.5 秒より古くなった ひとことは、場面に合わないので 出さない（このページだけ）
      var Sc = K.Scene; if (Sc && Sc.memoQ && Sc.memoQ.length) Sc.memoQ = Sc.memoQ.filter(function (q) { return !(q.age >= 3.5); }); drawLids(ctx, sim, clock); drawFlip(ctx, sim, clock); drawEraser(ctx, sim, clock); drawNagi(ctx, sim, clock); drawRoll(ctx, sim, clock, v); drawTeacher(ctx, sim, SX, clock, v);
      if (p && p.st === 4 && p.t > 0.5 && p.t < 3.6) { var lu = p.t - 0.5, la = cl(lu / 0.25, 0, 1) * cl((3.6 - p.t) / 0.4, 0, 1); put(ctx, letterArt(), 540, 140, 0.5 + 0.32 * sm(lu / 0.3), Math.sin(lu * 2) * 0.03 - 0.03, la); }
      if (p && p.st === 3 && K.moves && K.moves.cue && !v.surf) { v.surf = 1; K.moves.cue('surf', 2.4); }
      drawEnd(ctx, sim, clock); drawPops(ctx, sim, v); },
    onEvent: function (e, sim, S) {
      var A = au(), v = vis(sim), ty = e.type, say = K.moves && K.moves.say;
      if (ty === 'flip13') { if (A) A.sx('riffle', { v: 0.55, d: 1.1, r: 0.2 }); }
      else if (ty === 'zzz13') { if (A) { A.p('harp', 67, 0, 0.12, 2); A.p('harp', 62, 0.25, 0.1, 2); A.p('harp', 55, 0.5, 0.1, 2.4); } }
      else if (ty === 'chalk13') { if (A) { A.sx('thudL', { v: 0.3, rate: 1.4 }); A.sx('card', { v: 0.3, rate: 0.8 }); } }
      else if (ty === 'chalkThrow') { if (A) { A.sx('whooshS', { v: 0.32, rate: 1.4 }); A.sx('swish', { at: 0.05, v: 0.2, rate: 1.6 }); } if (S) S.shake = Math.max(S.shake || 0, 0.12); }
      else if (ty === 'obsPass' && e.a && e.a.kind === 'chalk13') { if (A) A.sx('swish2', { v: 0.25, rate: 1.3 }); pop(v, K.T('セーフ！', 'SAFE!'), C.W * 0.4, 150 + (H(sim.n, 1, 3) - 0.5) * 30, 30, '#2f8a4a', 0.9); }
      else if (ty === 'obsPass' && e.a && e.a.kind === 'kanji13') { if (say && !v.said.kj) { v.said.kj = 1; say(sim, K.T('ほんとの やま！', 'A real mountain!')); } }
      else if (ty === 'obsHit' && e.a && e.a.kind === 'chalk13') { if (A) { A.hit('wood', 0, 0.5, 1.4); A.sx('thudS', { v: 0.3, rate: 1.5 }); } pop(v, K.T('コツン！', 'BONK!'), sim.T ? C.NOW_X - (sim.penX() - sim.T.X) : 360, (sim.T ? sim.T.y : 300) - 92, 34, '#c8341f', 1.1); if (S) { S.shake = Math.max(S.shake || 0, 0.25); S.punch = Math.max(S.punch || 0, 1.2); } }
      else if (ty === 'bonk13') { if (A) { A.hit('wood', 0, 0.45, 1.2); A.sx('thudS', { at: 0.2, v: 0.3, rate: 0.9 }); } }
      else if (ty === 'answer') { v.rollA = sim.stageT(); v.rollOk = true; if (A) A.sx('stamp', { at: 0.2, v: 0.5 }); }
      else if (ty === 'planeCome') { if (A) A.sx('whooshLong', { v: 0.35, d: 1.2, rate: 1.1 }); }
      else if (ty === 'kesuGo') { var gk = sim.g(e.X); pop(v, K.T('けしかすが ころがってくる！', 'Eraser crumbs rolling in!'), C.NOW_X - (sim.penX() - e.X), (fin(gk) ? gk : sim.dotY) - 70, 20, '#5a4a6a', 1.6); if (A) A.sx('roll', { v: 0.25, d: 0.8, r: 0.3 }); }
      else if (ty === 'planeBoard') { if (say) say(sim, K.T('とんでるー！', 'I\'m flying!')); if (A) { A.sx('swish', { v: 0.3, rate: 0.9 }); A.p('harp', 72, 0, 0.18, 1.6); A.p('harp', 79, 0.1, 0.16, 1.6); } pop(v, K.T('のった！', 'ON BOARD!'), C.NOW_X - (sim.penX() - e.X) + 30, e.y - 110, 30, '#2f4f9a', 1.1); if (S && S.burst) S.burst(e.X, e.y, 10, { col: '#bfe2ff', kind: 'pstar', sp: 0.8, g: -10, life: 0.9, r: 0.9 }); }
      else if (ty === 'planeOff') { if (A) A.sx('whoosh', { v: 0.3, rate: 1.2 }); if (say) say(sim, K.T('ありがと、ナギ！', 'Thanks, Nagi!')); }
      else if (ty === 'planeMiss') { if (A) A.sx('whooshS', { v: 0.3, rate: 0.8 }); if (say) say(sim, K.T('あっ…… まって〜！', 'Ah… wait for me!')); }
      else if (ty === 'hitoWrite') { if (A) { A.sx('swish', { v: 0.2, rate: 1.7 }); A.sx('card', { at: 0.12, v: 0.15, rate: 1.4 }); } pop(v, K.T('「人」が あるいてくる！', 'The kanji 人 starts walking!'), C.NOW_X - 60, Math.max(120, sim.dotY - 80), 18, '#3a3448', 1.4); }
      else if (ty === 'kesuDrop') { if (A) { A.sx('erase', { v: 0.4, d: 0.5 }); A.sx('pebble', { at: 0.2, v: 0.15, rate: 0.7 }); } }
      else if (ty === 'scramble' && e.a && e.a.kind === 'books13') { if (A) { A.sx('thudL', { v: 0.3, rate: 1.1 }); A.sx('card', { at: 0.1, v: 0.25 }); } pop(v, K.T('どさっ', 'THUD'), C.NOW_X - (sim.penX() - e.X), e.y - 90, 24, '#3a3448', 0.9); }
      else if (ty === 'kesu13') { if (A) A.sx('erase', { v: 0.6, d: 1.2, r: 0.3 }); }
      else if (ty === 'ner13') { if (A) { A.sx('squeak', { v: 0.3, rate: 1.2 }); A.p('mbox', 76, 0.3, 0.2, 1.2); A.p('mbox', 83, 0.42, 0.18, 1.2); } }
      else if (ty === 'chime') { if (A) chimeTune(A); }
      else if (ty === 'clear') { if (A) { A.sx('card', { v: 0.3, rate: 0.7 }); A.sx('card2', { at: 0.6, v: 0.3, rate: 0.7 }); } }
    }
  };
  if (K.show && K.show.HIT) { K.show.HIT.flip13 = ['パラパラッ！', 'FLIP FLIP!']; K.show.HIT.chalk13 = ['コラーッ！', 'HEY YOU!']; K.show.HIT.plane13 = ['ヒューン！', 'WHOOSH!']; K.show.HIT.kesu13 = ['ゴシゴシッ！', 'SCRUB SCRUB!']; }

  // ==================== 4) 景色の描き足し（ノートと教室。画面だけ） ====================
  if (!(K.THEMES && K.THEMES.note && K.wc) || K.THEMES.note.p13) return;
  var th = K.THEMES.note, wc = K.wc; th.p13 = true;
  var far0 = th.far, mid0 = th.mid, near0 = th.near;
  var GR = '#4a4c58', BL = '#24368c', RD = '#cf3a3a', HY = '#ffe55a', HP = '#ff93c2';
  function sub(P, step) { var out = [P[0]], i, k; for (i = 1; i < P.length; i++) { var a = P[i - 1], b = P[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return out; }
  // 手で引いた線（r は景色の乱数）
  function tp(c, pts, r, o) { o = o || {}; var n = o.n || 2, j = o.j == null ? 0.5 : o.j, S = sub(o.close ? pts.concat([pts[0]]) : pts, o.step || 10), k, i; c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; if (o.mul) c.globalCompositeOperation = 'multiply';
    for (k = 0; k < n; k++) { var dx = (r() - 0.5) * j * 1.6, dy = (r() - 0.5) * j * 1.6; c.strokeStyle = wc.rgba(o.c || GR, (o.a == null ? 0.55 : o.a) * (k ? 0.5 : 1)); c.lineWidth = (o.w || 1) * (k ? 0.75 : 1); c.beginPath(); for (i = 0; i < S.length; i++) { var x = S[i][0] + dx + (r() - 0.5) * j, y = S[i][1] + dy + (r() - 0.5) * j; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); } c.restore(); }
  function th9(c, P, r, o) { // 色鉛筆のぬり
    var i, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; P.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    var ang = o.ang == null ? -1 : o.ang, ca = Math.cos(ang), sa = Math.sin(ang), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 2, gap = o.gap || 3, d;
    c.save(); if (o.mul !== false) c.globalCompositeOperation = 'multiply'; c.beginPath(); c.moveTo(P[0][0], P[0][1]); for (i = 1; i < P.length; i++) c.lineTo(P[i][0], P[i][1]); c.closePath(); c.clip(); c.lineCap = 'round';
    for (d = -R; d <= R; d += gap * (0.8 + 0.4 * r())) { var px = cx - sa * d, py = cy + ca * d, s0 = -R * (0.9 + 0.2 * r()), s1 = R * (0.9 + 0.2 * r()); c.strokeStyle = wc.rgba(o.c || GR, (o.a == null ? 0.3 : o.a) * (0.6 + 0.5 * r())); c.lineWidth = (o.w || 1.2) * (0.8 + 0.4 * r()); c.beginPath(); c.moveTo(px + ca * s0, py + sa * s0); c.lineTo(px + ca * s1, py + sa * s1); c.stroke(); }
    c.restore(); }
  function fl(c, P, col, a) { c.save(); c.globalAlpha = a == null ? 1 : a; c.fillStyle = col; c.beginPath(); c.moveTo(P[0][0], P[0][1]); for (var i = 1; i < P.length; i++) c.lineTo(P[i][0], P[i][1]); c.closePath(); c.fill(); c.restore(); }
  function ttx(c, s, x, y, size, col, o) { o = o || {}; c.save(); c.font = (o.bold ? 'bold ' : '') + size + 'px ' + FONT(); c.textAlign = o.align || 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.translate(x, y); if (o.rot) c.rotate(o.rot); if (o.a != null) c.globalAlpha = o.a; c.fillText(s, 0, 0); if (o.smudge) { c.globalAlpha = (o.a == null ? 1 : o.a) * 0.3; c.fillText(s, 0.8, 0.6); } c.restore(); }
  function vtx(c, s, x, y, size, col, o) { for (var i = 0; i < s.length; i++) { var ch = s[i]; ttx(c, ch === 'ー' ? '｜' : ch, x, y + i * size * 1.04, size, col, o); } }
  function rr(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
  function rot(P, a, ox, oy) { var ca = Math.cos(a), sa = Math.sin(a); return P.map(function (q) { var x = q[0] - ox, y = q[1] - oy; return [ox + x * ca - y * sa, oy + x * sa + y * ca]; }); }
  function rng2(cx, cy, rx, ry, n) { return ring(cx, cy, rx, ry, n); }
  var CHK = 'rgba(252,252,246,0.92)';
  function farMore(x, W, Hh, r) {
    var i;
    // 窓の外: 秋の校庭（空・雲・いちょう・サッカーゴール・体育の子）
    for (i = 0; i < 3; i++) (function (i) { wc.put(x, W, 100 + i * 150, 90, 300 + i, function (c, q) {
      th9(c, rr(-56, 52, 112, 160), q, { c: '#8fc0ea', a: 0.34, gap: 3, w: 1.6, ang: -0.35 });
      [[-30 + i * 14, 80, 22, 9], [26 - i * 8, 132, 18, 7]].forEach(function (cd) { fl(c, rng2(cd[0], cd[1], cd[2], cd[3], 14), '#ffffff', 0.75); tp(c, rng2(cd[0], cd[1], cd[2], cd[3], 14, 3.3, 6.1), q, { a: 0.25, n: 1 }); });
      var hill = [[-58, 214], [-30, 202 - i * 3], [0, 208], [30, 198 + i * 4], [58, 210], [58, 232], [-58, 232]]; th9(c, hill, q, { c: '#7fae7a', a: 0.4, gap: 2.6, w: 1.4, ang: -0.9 });
      th9(c, rr(-58, 232, 116, 54), q, { c: '#d8b07a', a: 0.4, gap: 2.8, w: 1.5, ang: -0.2 }); tp(c, [[-58, 232], [58, 232]], q, { a: 0.35, n: 1 });
      if (i === 0) { tp(c, [[-46, 268], [-46, 252], [-16, 252], [-16, 268]], q, { c: '#ffffff', a: 0.95, w: 2, n: 1 }); tp(c, [[-46, 268], [-46, 252], [-16, 252], [-16, 268]], q, { a: 0.4, w: 0.8, n: 1 });
        [[8, 272, RD], [24, 266, BL], [36, 274, RD]].forEach(function (k9) { tp(c, [[k9[0], k9[1]], [k9[0], k9[1] - 8]], q, { a: 0.6, w: 1, n: 1 }); fl(c, rng2(k9[0], k9[1] - 10, 2.4, 2.4, 8), k9[2], 0.85); }); fl(c, rng2(18, 276, 2, 2, 8), '#ffffff', 1); }
      if (i === 1) { var T = rng2(16, 214, 30, 26, 18); th9(c, T, q, { c: '#f2c13a', a: 0.6, gap: 2.2, w: 1.5, ang: 0.9 }); th9(c, T, q, { c: '#e59a2a', a: 0.25, gap: 3, w: 1.2, ang: -0.6 }); tp(c, [[16, 238], [16, 270]], q, { c: '#6a4a2a', a: 0.6, w: 2.2, n: 1 });
        for (var k = 0; k < 9; k++) fl(c, rng2(-30 + q() * 90, 244 + q() * 36, 2.2, 1.4, 6), '#f2c13a', 0.8); th9(c, [[-58, 236], [-48, 222], [-14, 218], [-4, 236]], q, { c: '#6c9a8a', a: 0.45, gap: 2.4 }); }
      if (i === 2) { var M = rng2(-22, 216, 26, 22, 18); th9(c, M, q, { c: '#e2643a', a: 0.55, gap: 2.2, w: 1.5, ang: 0.8 }); tp(c, [[-22, 236], [-22, 270]], q, { c: '#6a4a2a', a: 0.6, w: 2.2, n: 1 });
        tp(c, [[30, 280], [30, 196]], q, { a: 0.6, w: 1.1, n: 1 }); fl(c, [[30, 196], [52, 202], [30, 208]], '#f6f2e8', 1); tp(c, [[30, 196], [52, 202], [30, 208]], q, { a: 0.5, n: 1 }); fl(c, rng2(40, 202, 3, 3, 8), RD, 0.8);
        tp(c, [[-6, 92], [-1, 96], [4, 92]], q, { a: 0.6, n: 1, w: 1 }); tp(c, [[14, 104], [18, 107], [22, 104]], q, { a: 0.5, n: 1, w: 0.9 }); }
      // カーテン（クリーム色）
      th9(c, [[-74, 40], [-54, 40], [-52, 120], [-58, 200], [-52, 290], [-76, 290], [-70, 200], [-76, 120]], q, { c: '#f2d890', a: 0.45, gap: 2.4, w: 1.4, ang: 1.3 });
    }); })(i);
    // 時間割（窓と黒板のあいだの、横のかべ）
    wc.put(x, W, 512, 50, 320, function (c, q) {
      var X0 = -38, Y0 = 98, w = 76, Hh = 162; fl(c, rr(X0, Y0, w, Hh), '#fbf8ee', 1); tp(c, rr(X0, Y0, w, Hh), q, { close: true, a: 0.55 });
      ttx(c, '時間割', 0, Y0 + 9, 10, '#3a3448'); var D = ['月', '火', '水', '木', '金'], SUB = [['国', '数', '英', '体', '理', '社'], ['数', '英', '国', '音', '理', '体'], ['英', '国', '数', '社', '美', '総'], ['理', '数', '国', '英', '体', '社'], ['国', '英', '数', '理', '社', 'HR']];
      var COL = { '国': '#f2a0a0', '数': '#9cc0ef', '英': '#b6e0a0', '体': '#f6e690', '理': '#f6c890', '社': '#d8c0a0', '音': '#e8b0e0', '美': '#a8e0d8', '総': '#d8d8d8', 'HR': '#e0d0f0' }, cw = 14.4, ch = 21.5, d, p;
      for (d = 0; d < 5; d++) { var cx = X0 + 2 + d * cw; ttx(c, D[d], cx + cw / 2, Y0 + 22, 9, d === 4 ? RD : '#3a3448');
        for (p = 0; p < 6; p++) { var cy = Y0 + 29 + p * ch, cell = rr(cx + 0.8, cy + 0.8, cw - 1.6, ch - 1.6); th9(c, cell, q, { c: COL[SUB[d][p]], a: 0.75, gap: 1.8, w: 1.6, ang: -0.8 }); ttx(c, SUB[d][p], cx + cw / 2, cy + ch / 2, SUB[d][p] === 'HR' ? 6.5 : 9, '#3a3448'); } }
      th9(c, rr(X0 + 2 + 4 * cw, Y0 + 15, cw, Hh - 17), q, { c: HY, a: 0.35, gap: 4, w: 4, ang: -1.2 }); tp(c, rng2(X0 + 2 + 4.5 * cw, Y0 + 29 + ch / 2, 9, 11, 14), q, { c: RD, a: 0.8, w: 1.2, n: 1 }); // きょうは金曜、一時間目は国語
      fl(c, rng2(0, Y0 - 1, 2.4, 2.4, 8), '#3d7ad8', 0.9);
    });
    // 黒板（緑にぬって、チョークの字）・学級目標・今週の目標・教卓の花
    wc.put(x, W, 775, 240, 321, function (c, q) {
      var L = -215, T = 92, w = 430, h = 168, B = rr(L + 5, T + 5, w - 10, h - 10);
      fl(c, B, '#5e8c72', 0.78); th9(c, B, q, { c: '#2f5a46', a: 0.35, gap: 2.6, w: 1.4, ang: -1.0, mul: false }); th9(c, B, q, { c: '#ffffff', a: 0.06, gap: 7, w: 6, ang: 0.1, mul: false }); // 消したあとの白いもや
      tp(c, rr(L, T, w, h), q, { close: true, a: 0.6, w: 1.4, c: '#6a4a2a' });
      // 右はし: 日付と日直（縦書き）
      vtx(c, '27日(金)', 201, 112, 11, CHK, { smudge: true }); vtx(c, '日直', 201, 196, 11, CHK, { smudge: true }); vtx(c, 'ミチ', 201, 224, 12, '#f6e27a', { smudge: true });
      tp(c, [[190, 100], [190, 252]], q, { c: '#ffffff', a: 0.4, n: 1 });
      // 山月記（縦書き、右から）
      vtx(c, '山月記', 172, 110, 22, CHK, { smudge: true }); vtx(c, '中島敦', 172, 184, 12, CHK, { smudge: true });
      vtx(c, '臆病な自尊心', 138, 106, 15, CHK, { smudge: true }); tp(c, [[148, 104], [148, 196]], q, { c: '#f6e27a', a: 0.9, w: 1.6, n: 1 });
      vtx(c, '尊大な羞恥心', 112, 106, 15, CHK, { smudge: true }); tp(c, [[122, 104], [122, 196]], q, { c: '#f7a0a8', a: 0.9, w: 1.6, n: 1 });
      vtx(c, '李徴', 82, 108, 15, CHK, { smudge: true }); tp(c, [[82, 142], [82, 168]], q, { c: '#ffffff', a: 0.85, w: 1.4, n: 1 }); tp(c, [[77, 162], [82, 170], [87, 162]], q, { c: '#ffffff', a: 0.85, w: 1.4, n: 1 });
      // 先生の かいた虎（へたうま）
      var tg = rng2(82, 200, 17, 15, 20); fl(c, tg, '#f6e27a', 0.35); tp(c, tg, q, { c: '#ffffff', a: 0.9, w: 1.4, n: 1 }); tp(c, [[69, 190], [70, 180], [76, 187]], q, { c: '#ffffff', a: 0.9, n: 1 }); tp(c, [[95, 190], [94, 180], [88, 187]], q, { c: '#ffffff', a: 0.9, n: 1 });
      [[76, 196], [88, 196]].forEach(function (e) { fl(c, rng2(e[0], e[1], 1.6, 1.6, 6), '#ffffff', 0.95); }); tp(c, [[78, 206], [82, 209], [86, 206]], q, { c: '#ffffff', a: 0.9, n: 1 }); [[66, 202, 58, 200], [66, 206, 58, 208], [98, 202, 106, 200], [98, 206, 106, 208]].forEach(function (s) { tp(c, [[s[0], s[1]], [s[2], s[3]]], q, { c: '#ffffff', a: 0.8, n: 1, w: 0.8 }); });
      [[72, 188, 76, 194], [82, 185, 82, 192], [92, 188, 88, 194]].forEach(function (s) { tp(c, [[s[0], s[1]], [s[2], s[3]]], q, { c: '#3a3448', a: 0.5, n: 1, w: 1.2 }); });
      vtx(c, 'なぜ虎に？', 44, 108, 14, '#f6e27a', { smudge: true });
      // 左: 前の時間の数学（消さないで！！）
      tp(c, [[L + 30, T + 128], [L + 150, T + 128]], q, { c: '#ffffff', a: 0.7, n: 1 }); tp(c, [[L + 90, T + 30], [L + 90, T + 146]], q, { c: '#ffffff', a: 0.7, n: 1 });
      var P = [], k; for (k = 0; k <= 20; k++) { var u = (k / 20 - 0.5) * 2; P.push([L + 90 + u * 48, T + 134 - (1 - u * u) * 84]); } tp(c, P, q, { c: '#ffffff', a: 0.8, n: 1, w: 1.2 });
      ttx(c, 'y = −x² + 3', L + 136, T + 30, 12, CHK, { smudge: true }); tp(c, rr(L + 22, T + 136, 106, 22), q, { close: true, c: '#f6e27a', a: 0.9, n: 1 }); ttx(c, '消さないで!!', L + 75, T + 147, 13, '#f6e27a', { smudge: true });
      // チョーク受けの上のチョークと黒板消し
      [[L + 60, '#fbfbf2'], [L + 74, '#f6cf3c'], [L + 86, '#f3907f'], [L + 330, '#fbfbf2']].forEach(function (k9, j) { fl(c, rot(rr(k9[0], T + h - 6, 12, 4), (j - 1.5) * 0.08, k9[0] + 6, T + h - 4), k9[1], 1); });
      fl(c, rr(L + 360, T + h - 9, 30, 8), '#c8b48a', 1); fl(c, rr(L + 360, T + h - 3, 30, 3), '#3c3f52', 1); tp(c, rr(L + 360, T + h - 9, 30, 11), q, { close: true, a: 0.5, n: 1 });
      // 学級目標（時計の左）と、今週の目標（右）
      var G1 = rot(rr(-186, 26, 150, 54), -0.015, -111, 53); fl(c, G1, '#fbf6e6', 1); th9(c, G1, q, { c: '#ffd0a0', a: 0.3, gap: 3.4, w: 2 }); tp(c, G1, q, { close: true, a: 0.5 });
      ttx(c, '学級目標', -111, 36, 9, '#3a3448'); ttx(c, '一致団結', -111, 60, 24, '#2a2a36', { bold: true }); fl(c, rng2(-182, 30, 2.6, 2.6, 8), RD, 0.9); fl(c, rng2(-40, 30, 2.6, 2.6, 8), '#3d7ad8', 0.9);
      var G2 = rot(rr(34, 30, 150, 48), 0.02, 109, 54); fl(c, G2, '#f0f6fb', 1); th9(c, G2, q, { c: '#a8d0f0', a: 0.3, gap: 3.4, w: 2 }); tp(c, G2, q, { close: true, a: 0.5 });
      ttx(c, '今週の目標', 109, 40, 9, '#3a3448'); ttx(c, 'チャイム着席', 109, 61, 19, RD, { bold: true }); fl(c, rng2(38, 34, 2.4, 2.4, 8), '#3aa860', 0.9); fl(c, rng2(180, 34, 2.4, 2.4, 8), HY, 0.95);
      // 教卓の上: 花びん（コスモス）・出席簿・チョークの箱
      var vs = [[32, 300], [30, 284], [34, 274], [46, 274], [50, 284], [48, 300]]; th9(c, vs, q, { c: '#8fc8e0', a: 0.55, gap: 2, w: 1.4 }); tp(c, vs, q, { close: true, a: 0.55, n: 1 });
      [[28, 236, HP], [44, 228, '#ffffff'], [56, 242, HP], [38, 248, HY]].forEach(function (f9, j) { tp(c, [[40, 276], [f9[0] + 2, f9[1] + 8]], q, { c: '#5a9a4a', a: 0.7, n: 1, w: 1 }); for (var pt = 0; pt < 7; pt++) { var an = pt / 7 * 6.28 + j; fl(c, rot(rng2(f9[0] + Math.cos(an) * 4.6, f9[1] + Math.sin(an) * 4.6, 3.4, 1.8, 8), an, f9[0] + Math.cos(an) * 4.6, f9[1] + Math.sin(an) * 4.6), f9[2], 0.9); } fl(c, rng2(f9[0], f9[1], 2, 2, 8), '#e0a51e', 1); tp(c, rng2(f9[0], f9[1], 7, 7, 12), q, { a: 0.25, n: 1, w: 0.7 }); });
      var bk = [[-50, 298], [-10, 298], [-14, 302], [-54, 302]]; fl(c, bk, '#3d5c9c', 0.85); fl(c, rr(-4, 292, 16, 8), '#fbfbf6', 1); tp(c, rr(-4, 292, 16, 8), q, { close: true, a: 0.5, n: 1 });
      // スピーカー（右上）
      var sp = rr(232, 30, 34, 26); fl(c, sp, '#e8e2d2', 1); tp(c, sp, q, { close: true, a: 0.55 }); for (k = 0; k < 9; k++) fl(c, rng2(239 + (k % 3) * 10, 37 + Math.floor(k / 3) * 7, 1.6, 1.6, 6), '#5a5c67', 0.7);
    });
    // 掲示板の紙に色（保健だより・図書室だより・修学旅行・美化週間）
    wc.put(x, W, 1205, 70, 322, function (c, q) {
      [[-46, 120, 32, 40, -0.06, '#ffc0d0', '保健'], [-6, 124, 28, 34, 0.05, '#fff0a0', '図書'], [24, 118, 26, 44, -0.03, '#b8dcff', '修学'], [-30, 168, 40, 32, 0.04, '#c0f0c0', '美化']].forEach(function (b, j) {
        var P = rot(rr(b[0], b[1], b[2], b[3]), b[4], b[0] + b[2] / 2, b[1]); th9(c, P, q, { c: b[5], a: 0.8, gap: 1.8, w: 1.8 }); ttx(c, b[6], b[0] + b[2] / 2, b[1] + 8, 8, '#3a3448', { rot: b[4] }); fl(c, rng2(b[0] + b[2] / 2, b[1] + 2, 2.2, 2.2, 8), [RD, '#3d7ad8', '#3aa860', HY][j], 0.95); });
    });
    // 前の戸（木の色）
    wc.put(x, W, 1095, 70, 323, function (c, q) { th9(c, rr(-42, 100, 84, 198), q, { c: '#c9965a', a: 0.22, gap: 3, w: 1.6, ang: -1.4 }); th9(c, rr(-26, 122, 52, 52), q, { c: '#bfe0f4', a: 0.4, gap: 2.4 }); });
    // 級友の制服（紺）・セーラーのえりの赤・ねている子のよだれ
    [[60, 0], [250, 1], [420, 2], [610, 3], [800, 0], [980, 1], [1160, 3]].forEach(function (d, j) { wc.put(x, W, d[0] + 6, 60, 330 + j, function (c, q) { c.translate(0, 372); uniform(c, q, 44, d[1]); }); });
    [[150, 2], [520, 0], [880, 1], [1240, 0]].forEach(function (d, j) { wc.put(x, W, d[0] + 4, 80, 340 + j, function (c, q) { c.translate(0, 466); uniform(c, q, 58, d[1]); }); });
  }
  function uniform(c, q, s, kind) {
    var B = [[-s * 0.5, 0], [-s * 0.52, -s * 0.5], [-s * 0.36, -s * 0.8], [0, -s * 0.88], [s * 0.36, -s * 0.8], [s * 0.52, -s * 0.5], [s * 0.5, 0]];
    th9(c, B, q, { c: '#3a4a7a', a: 0.32, gap: 2.4, w: 1.4, ang: 0.9 });
    if (kind === 1) { th9(c, [[-s * 0.12, -s * 0.78], [s * 0.12, -s * 0.78], [0, -s * 0.56]], q, { c: '#d84a4a', a: 0.7, gap: 1.6, w: 1.4 }); }
    var hy = kind === 2 ? -s * 0.86 : -s * 1.2;
    if (kind === 3) fl(c, rng2(s * 0.3, hy - s * 0.12, s * 0.06, s * 0.05, 8), HP, 0.9);
    if (kind === 2) { fl(c, [[s * 0.18, hy + s * 0.2], [s * 0.24, hy + s * 0.34], [s * 0.12, hy + s * 0.34]], '#9fd0ff', 0.9); tp(c, [[s * 0.1, hy + s * 0.34], [s * 0.36, hy + s * 0.36]], q, { c: '#6aa8e0', a: 0.6, n: 1 }); }
  }
  function midMore(x, W, Hh, r) {
    // 付箋（ふせん）とマスキングテープ
    [[210, 96, '#fff27a', 'テスト 12/3', -0.05], [520, 150, '#ffb8d0', 'ナギに 返す', 0.06], [1010, 92, '#bff0b0', '単語 50こ', -0.03]].forEach(function (f, j) {
      wc.put(x, W, f[0], 50, 400 + j, function (c, q) { var P = rot(rr(-30, f[1] - 26, 60, 52), f[4], 0, f[1]); fl(c, rot(rr(-27, f[1] - 22, 60, 52), f[4], 0, f[1]), 'rgba(80,60,30,0.14)', 1); fl(c, P, f[2], 0.95); th9(c, P, q, { c: '#000000', a: 0.04, gap: 3, mul: false }); tp(c, P, q, { close: true, a: 0.35, n: 1 });
        fl(c, rot([[18, f[1] + 26], [30, f[1] + 26], [30, f[1] + 14]], f[4], 0, f[1]), 'rgba(0,0,0,0.12)', 1); ttx(c, f[3], 0, f[1] + 2, 12, BL, { rot: f[4] });
        var tape = rot(rr(-20, f[1] - 34, 40, 13), f[4] - 0.12, 0, f[1] - 28); fl(c, tape, ['#a8e0d8', '#ffd0a0', '#d8c8f0'][j], 0.75); for (var k = 0; k < 6; k++) { var tq = rot([[-16 + k * 7, f[1] - 30]], f[4] - 0.12, 0, f[1] - 28)[0]; fl(c, rng2(tq[0], tq[1], 1.4, 1.4, 6), '#ffffff', 0.9); } });
    });
    // シール（ぷっくりの星・ハート・ねこ・「よくできました」）とプリクラ
    wc.put(x, W, 420, 30, 410, function (c, q) { var S9 = [], k; for (k = 0; k <= 10; k++) { var a = -1.5708 + k * 0.6283, R = k % 2 ? 7 : 16; S9.push([Math.cos(a) * R, 240 + Math.sin(a) * R]); } fl(c, S9, '#ffe14a', 1); fl(c, rng2(-4, 235, 4, 2.4, 8), '#ffffff', 0.8); tp(c, S9, q, { close: true, a: 0.5, n: 1 }); });
    wc.put(x, W, 790, 30, 411, function (c, q) { var P = [], k; for (k = 0; k <= 24; k++) { var tt = k / 24 * 6.2832; P.push([16 * Math.pow(Math.sin(tt), 3) * 0.8, 112 - (13 * Math.cos(tt) - 5 * Math.cos(2 * tt) - 2 * Math.cos(3 * tt) - Math.cos(4 * tt)) * 0.8]); } fl(c, P, '#ff8ab0', 1); fl(c, rng2(-5, 106, 3, 2, 8), '#ffffff', 0.8); tp(c, P, q, { close: true, a: 0.45, n: 1 }); });
    wc.put(x, W, 60, 34, 412, function (c, q) { fl(c, rng2(0, 210, 24, 24, 20), '#fbf6ee', 1); tp(c, rng2(0, 210, 24, 24, 20), q, { c: RD, a: 0.9, w: 2, n: 1 }); tp(c, rng2(0, 210, 20, 20, 20), q, { c: RD, a: 0.6, w: 1, n: 1 }); ttx(c, 'よくでき', 0, 204, 8.5, RD); ttx(c, 'ました', 0, 216, 8.5, RD); });
    wc.put(x, W, 1110, 30, 413, function (c, q) { var F = rng2(0, 236, 15, 13, 16); fl(c, F, '#ffffff', 1); tp(c, F, q, { close: true, a: 0.6, n: 1 }); [[-11, 225], [11, 225]].forEach(function (e) { fl(c, [[e[0] - 5, e[1] + 4], [e[0], e[1] - 6], [e[0] + 5, e[1] + 4]], '#ffffff', 1); tp(c, [[e[0] - 5, e[1] + 4], [e[0], e[1] - 6], [e[0] + 5, e[1] + 4]], q, { a: 0.6, n: 1 }); fl(c, rng2(e[0] * 0.5, 240, 3, 2, 8), HP, 0.7); });
      fl(c, rng2(-5, 234, 1.6, 1.6, 6), '#2a2a36', 1); fl(c, rng2(5, 234, 1.6, 1.6, 6), '#2a2a36', 1); tp(c, [[-3, 240], [0, 242], [3, 240]], q, { a: 0.7, n: 1 }); });
    wc.put(x, W, 1236, 40, 414, function (c, q) { var Fr = rot(rr(-24, 70, 48, 36), 0.06, 0, 88); fl(c, Fr, '#ff9ac8', 1); var Ph = rot(rr(-20, 74, 40, 26), 0.06, 0, 88); fl(c, Ph, '#fff6f0', 1); tp(c, Fr, q, { close: true, a: 0.45, n: 1 });
      [[-9, 85], [9, 86]].forEach(function (e) { tp(c, rng2(e[0], e[1], 6, 6.5, 12), q, { a: 0.6, n: 1, w: 0.9 }); tp(c, [[e[0] - 3, e[1] + 2], [e[0], e[1] + 3.5], [e[0] + 3, e[1] + 2]], q, { a: 0.6, n: 1, w: 0.8 }); }); ttx(c, 'ミチ＆ナギ', 0, 100, 7, '#d8407a', { rot: 0.06 }); });
    // 色えんぴつの にじ と、蛍光ペンの線
    wc.put(x, W, 700, 40, 415, function (c, q) { ['#e85a5a', '#f6a03a', '#f6e04a', '#6ac06a', '#5a9ae0'].forEach(function (col, k) { tp(c, ring(0, 270, 30 - k * 4, 26 - k * 4, 18, 3.3, 6.1), q, { c: col, a: 0.85, w: 2.6, n: 1, j: 0.3 }); }); });
    [[290, 244, HP, 80], [600, 272, HY, 100], [930, 216, '#9fe0ff', 70]].forEach(function (m, j) { wc.put(x, W, m[0], 60, 420 + j, function (c, q) { th9(c, rr(-m[3] / 2, m[1] - 9, m[3], 12), q, { c: m[2], a: 0.38, gap: 4, w: 5, ang: -0.5 }); }); });
  }
  function nearMore(x, W, Hh, r) {
    // 色えんぴつ（下のはしに ころがっている）
    [[480, 515, '#e04848', -0.05], [840, 519, '#3d7ad8', 0.04], [1190, 513, '#3aa860', -0.03], [150, 517, '#f2c13a', 0.03]].forEach(function (p9, j) {
      wc.put(x, W, p9[0], 80, 430 + j, function (c, q) { var P = rot(rr(-60, p9[1] - 4, 104, 8), p9[3], 0, p9[1]); fl(c, P, p9[2], 0.9); th9(c, P, q, { c: '#000000', a: 0.12, gap: 2.4, mul: false });
        var Tp = rot([[44, p9[1] - 4], [62, p9[1]], [44, p9[1] + 4]], p9[3], 0, p9[1]); fl(c, Tp, '#f0d4a8', 1); fl(c, rot([[56, p9[1] - 1.4], [62, p9[1]], [56, p9[1] + 1.4]], p9[3], 0, p9[1]), p9[2], 1); tp(c, P, q, { close: true, a: 0.5, n: 1 }); tp(c, Tp, q, { a: 0.5, n: 1 }); });
    });
    // ねりけし
    wc.put(x, W, 1000, 30, 440, function (c, q) { var P = wc.blobPts(0, 502, 14, 8, 10, q, 0.3); fl(c, P, '#9a92aa', 0.9); tp(c, P, q, { close: true, a: 0.5, n: 1 }); });
  }
  th.far = function (x, W, Hh, r) { far0(x, W, Hh, r); farMore(x, W, Hh, r); };
  th.mid = function (x, W, Hh, r) { mid0(x, W, Hh, r); midMore(x, W, Hh, r); };
  th.near = function (x, W, Hh, r) { near0(x, W, Hh, r); nearMore(x, W, Hh, r); };
})(typeof window !== 'undefined' ? window : globalThis);
