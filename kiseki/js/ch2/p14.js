// 二章 14 ページ「赤ペン」の部品（2026-11-29 心電図の波の決まりに作り直し）。返ってきた答案を見て、あの 30 分のテストを、もう一度 生きる
//   ドクン = ハートの所の線に 心電図の波を きざむ。旅人は 自動で歩き、波を ふむと 跳ぶ。跳ぶかどうかは、線を描いた時に決まる
//   道の上の物・穴は、どれも ハート（線の先）より先に 出る。帯（「ドクン」「ドクン×2」）は この部品が 自分で計算する（zones）
//   0.0  うらがえしの問題用紙 → 1.0「はじめ！」。壁の時計（のこり ○分）が、だんだん せかしてくる
//   1.7  赤ペンの × が 空から ささる（3.4）。手前で ドクン → 波を ふんで 跳ぶ
//   3.0〜8.5   数式が 紙からはがれて、点を ねらって とぶ（点で よける）。8.5 は「てんかい！」で 三つに 分かれる
//   8.4  × が ささる（10.0）。8.9〜11.2 問2 木＋木＝？（林の箱だけ 点が通れる）→ 正解なら 林が 先の道に落ち、12.1 もう一本の木で 森（ドクン×2）
//        まちがえると、答案が やぶれる（その場所に 穴。ドクン×2 で 跳びこす）。問3 日＋月＝？（明で、あかるい！ 息が もどる。まちがえると 16.9 が やぶれる）
//   17〜20.6   先生の見回り。かげが 点の上で 止まる間、点を 動かさない（動くと「こら！」）。その間に × が ささる（19.6）→ 動かさずに ドクン
//   21.6〜24.5 マークシート。点で ④③②①②③④ の もようを ぬる（わからない時の、あれ）。26.0 数式 √2
//   26.1〜28.4 「＝」が 頭の高さを とんでくる（28.3 で 旅人と すれちがう。青い帯の中では ドクン しない）
//   27.7〜29.0 ミチの消しゴムが、ハートの先の紙を 消す（29.3〜30.2 が 穴。手前で ドクン×2）。31.4・32.8 ア・イ・ウ・エの門（どちらも エ）
//        門を まちがえると 33.9 が やぶれる。問6 が 正解なら 赤ペンの ○（はずむ台）が ×××（36.8）を 跳ばせてくれる（ドクン しない）。まちがえると ドクン×2
//   36.0〜39.3 赤ペンの採点の嵐（宙の × を よけ、○ を 点で通る。さいしょの ○ は 道の高さ）→ 39.6「やめ！」→ 赤い点数のはんこ（この面で 取れた点）
//   道の上の物は、点が しずかに動いている時刻に置く（はげしく よけた所の 急な坂には 置かない）
//   大事な所（波がないと 今まで通りの失敗）は 森の壁と 消しゴムの穴の 二つだけ（o.must・sim.must）。ほかの ×・やぶれ・××× は ぶつかる／はい上がるで 先へ（息と ぶじ が減る。続けて 3 回で ミス）
(function (root) {
  'use strict';
  var K = root.K; K.CH2P = K.CH2P || {}; var C = K.C;
  var st = (K.STAGES || []).filter(function (s) { return s.id === '14'; })[0];
  if (!st) return;
  var SC = C.SCROLL, TOP = C.TOP, BOT = C.BOT, DR = C.DOT_R;
  function L(ja, en) { return { ja: ja, en: en }; }
  function H(a, b, c) { return K.hash(a, b, c); }
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sm(f) { f = cl(f, 0, 1); return f * f * (3 - 2 * f); }

  // ==================== 1) 仕掛けの表 ====================
  var GOAL = 41.2, YAME = 39.6;
  var HOMING = 150; // 数式が 点の高さへ 寄る速さ（px/秒）
  // 数式: s 点がそこを通る時刻、tx 字、w 半はば、a 出る、l ねらいが 決まる
  var FORM = [
    { s: 4.7, tx: 'x²+2x+1', w: 58, a: 3.0, l: 4.1 },
    { s: 6.6, tx: '3x−7=8', w: 54, a: 5.0, l: 6.0 },
    { s: 26.0, tx: '√2=1.41…', w: 58, a: 24.6, l: 25.4 },
    { s: 37.65, tx: 'πr²', w: 40, a: 36.1, l: 37.0 }
  ];
  // てんかい: (x+1)² が、sp に x² / +2x / +1 に分かれる。parts: [字, たての ずれ, 横のずれ(秒), 半はば]
  var TEN = { s: 8.5, a: 6.8, sp: 7.4, tx: '(x+1)²', w: 58, parts: [['x²', -112, -0.14, 34], ['+2x', 0, 0, 42], ['+1', 112, 0.14, 34]] };
  // 漢字の問い: 三つの箱（上・まん中・下）。ok の箱だけ 点が通れる。sh 問いが出る時刻、tear まちがえた時に やぶれる所（穴の左はしの時刻）
  var KQ = [
    { s: 11.2, sh: 8.9, q: L('問2　木 ＋ 木 ＝ ？', 'Q2  tree + tree = ?'), ch: ['本', '森', '林'], ok: 2, tear: 13.15, hn: L('ヒント：木が ふたつ ならぶと「はやし」', 'Hint: two trees side by side make a grove'), pos: L('はやし！ いちばん したの はこ！', 'Grove! The bottom box!') },
    { s: 15.0, sh: 12.8, q: L('問3　日 ＋ 月 ＝ ？', 'Q3  sun + moon = ?'), ch: ['朋', '明', '昌'], ok: 1, mei: true, tear: 16.85, hn: L('ヒント：日と 月で「あかるい」', 'Hint: sun and moon together mean "bright"'), pos: L('あかるい！ まんなかの はこ！', 'Bright! The middle box!') }
  ];
  // ア・イ・ウ・エ の門: 四つとも しまっていて、正しい所だけ あく。問6 の答えで、×××（TRIO）の前に ○ が出るか決まる
  var GATE = [
    { s: 31.4, sh: 29.6, q: L('問5　3x − 7 = 8　x = ?', 'Q5  3x − 7 = 8,  x = ?'), ch: ['3', '15', '−5', '5'], ok: 3, tear: 33.89, hn: L('ヒント：3x = 15 だから x = 5', 'Hint: 3x = 15, so x = 5'), pos: L('エ！ いちばん した！', 'D! The bottom one!') },
    { s: 32.8, sh: 31.45, q: L('問6　(−2)² = ?', 'Q6  (−2)² = ?'), ch: ['−4', '−2', '2', '4'], ok: 3, tear: 33.89, hn: L('ヒント：マイナス × マイナス は プラス', 'Hint: minus times minus is plus'), pos: L('また エ……？ いちばん した！', 'D again…? The bottom one!') }
  ];
  var KHINT = 2.0; function gateOpenT(g) { return Math.max(g.sh + 0.35, g.s - 1.9); }
  var KEXT = 34, GEXT = 30; // まちがいの箱は、となりの 正しい箱へ これだけ はみだす（正しい箱の 口が せまくなる）
  var MARK = { t0: 21.6, dt: 0.48, pat: [3, 2, 1, 0, 1, 2, 3], ys: [168, 244, 320, 396] };
  var WATCH = { t0: 17.2, in1: 18.2, out0: 19.6, t1: 20.6, g0: 18.35, g1: 19.5 };
  // ミチの消しゴム: t0 おりてくる、r0 こすりはじめ、h0 紙が消える（穴は X〜X+w。ハートより 1.2 秒ほど先）、up 上がる
  var HOLE = { t0: 27.7, r0: 27.9, h0: 28.06, h1: 28.25, up: 28.55, end: 29.05, X: 29.3, w: 124 };
  var TEAR_W = 124; // やぶれた所・消された所の はば（これより せまいと、旅人が 自分の小跳びで こえてしまう）
  // 林 → 森: land 林が 先の道に落ちる、up もう一本の木で 森、X 置き場所
  var KAN = { land: 11.75, up: 12.1, X: 13.6 };
  // 頭の高さの「＝」: M 旅人と すれちがう所（いつも ここで すれちがうように、旅人の位置で 動かす）、show 青い帯を出す時刻
  var EQ = { M: 28.3, k: 1.2, show: 26.1, alt: 72 };
  // ×××（問6 の あと、34.26〜34.54）。正解なら、前の端の padD 手前に ○（はずむ台、h 165）
  // ××× は 一つの物（ぶつかっても しくじり 一回）。○ の台は はばを ひろく（やぶれを 跳んだ 旅人が 上から おりても、台に のるように）
  var TRIO = { X: 36.84, w: 73, padD: 62, padW: 86, padH: 165 };
  function trioF() { return TRIO.X * SC - TRIO.w / 2; }
  // 帯（線の先から 物の前の端までの きょり）: 平らな道で、本当に 越えられた はば（sim で はかった）から、両はしを 少し せまく
  var XR = [24, 80], MR = [36, 96], TR = [20, 92];
  var MORI_G = { h: 76, w: 56, alt: 0 }, TRIO_G = { h: 42, w: 73, alt: 0 };
  // 採点の嵐: [書く時刻, 点の通る時刻, 高さ, 'x'（よける）| 'o'（通る）]
  var STORM = [[36.0, 36.9, 170, 'x'], [36.3, 37.25, 440, 'o'], [37.1, 38.05, 290, 'x'], [37.45, 38.4, 150, 'o'], [38.0, 38.9, 430, 'x'], [38.3, 39.3, 250, 'o']];
  var CLOCK = [[0, 30], [11, 20], [23.6, 10], [32.2, 5], [38.0, 1], [YAME, 0]], ANN = [11, 23.6, 32.2, 38.0];
  var RADS = ['木', '日', '口', '亻', '氵', '火', '月', '艹', '木', '土', '木', '目'];
  var MAXP = FORM.length * 4 + 8 + KQ.length * 12 + 10 + MARK.pat.length * 2 + GATE.length * 10 + STORM.length * 2;
  // 帯（漢字は 3、門は 4）
  function bands(n) { var out = [], i, hh = (BOT - TOP) / n; for (i = 0; i < n; i++) out.push([TOP + i * hh, TOP + (i + 1) * hh]); return out; }
  var B3 = bands(3), B4 = bands(4);
  function mid(b) { return (b[0] + b[1]) / 2; }

  // ==================== 2) ページのデータ ====================
  st.goal = GOAL; st.lag = 2.2; st.drain = 9; st.gain = 0.3; st.slope = 1.4; st.relax = 0.35; st.hurt = 0.15; st.obsHurt = 0.12;
  st.sleep = [3.2, 2.6, 2.2, 2]; // テスト中は、息が切れたら 早めに シャボン玉へ（一章は 6 秒）
  delete st.hazArt; // 危ないものの絵は、この部品が描く（haz の kind = 'p14'）
  // しおり: 旅人がここを通った時、ハートの先（2.2 秒先）に、まだ波を置いていない帯が 残らない所
  st.check = [8.0, 20.6, 26.2];
  st.hook = L('数式が おそい、木が 森になる', 'Formulas attack, trees turn into a forest');
  st.diary = L('テストが 返ってきて、あの 30分を もう一回 生きた。数式は おそってくるし、木は 森になるし、先生の かげは 長かった。心臓の 波で、森も 消しあとも こえた。さいごに、赤い 点数。', 'When the test came back, I lived those 30 minutes again. Formulas attacked, trees turned into a forest, the teacher\'s shadow was long. My heartbeat\'s waves carried me over the forest and the erased road. At the end: a red score.');
  st.fx = [[1.0, 'hajime'], [7.4, 'tenkai'], [17.3, 'mimawari'], [27.9, 'keshi'], [35.8, 'saiten'], [YAME, 'yame']]; // 森は 正解の時だけ（p14mori）
  // うしろの黒板消し: 森の前と、採点の嵐の間に 近づく
  st.eraser = { t0: 8, warn: [13.0, 34.8], peaks: [14.4, 37.0], rel: [[8, -960], [10, -760], [12, -720], [13.4, -640], [14.4, -560], [15.6, -610], [17, -730], [33.2, -740], [35.4, -640], [36.2, -522], [38.0, -522], [39.0, -640], [40.0, -740], [44.2, -760]] };
  st.haz = [];
  // シャボン玉: 旅人が跳んでいる所（× 2.7〜3.9・10.0・森 12.8〜14.3・19.0〜19.9・消しあと 28.9〜30.6・やぶれ 33.5〜35.0・××× 35.9〜37.4）には置かない。マークシートの ④①④ と、嵐の ○ の中にも
  st.stars = [[1.2, 330], [4.2, 330], [5.2, 240], [6.1, 430], [9.0, 404], [10.8, 404], [12.3, 404], [14.8, 292], [15.7, 258], [17.4, 258], [20.4, 258], [21.6, 376], [23.04, 148], [24.48, 376], [26.7, 410], [27.4, 410], [28.5, 410], [31.0, 418], [32.3, 418], [35.2, 418], [37.25, 420], [38.4, 130], [39.3, 230], [40.3, 420]];
  // 道の上の物（時刻の順）。× は 空から ささる（fall = ハートが 1.7 秒手前の時）。p14kan = 林 → 森、p14eq = 頭の高さを とぶ「＝」。××× の fall は 問6 の答えで決まる
  st.obs = [
    [3.4, 42, 34, 'x', { fall: 1.7 }], [10.0, 42, 34, 'x', { fall: 8.4 }],
    [KAN.X, 34, 56, 'p14kan', { fall: KAN.land }],
    [19.6, 42, 34, 'x', { fall: 17.9 }],
    [EQ.M, 14, 40, 'p14eq', { alt: EQ.alt }],
    [TRIO.X, 42, TRIO.w, 'p14xxx', { fall: 99 }]
  ];
  st.bounce = [];
  st.gaps = [];
  // 字幕・メモ・ノートは、画面に 一度に一つで、出はじめの間を 8 秒あける決まり（scene.js の CAP_GAP）。だから 大事なものだけを、間をあけて置く
  //   3.6 字幕 → 11.6 字幕 → 21.0 メモ → 31.2 ノート（33.0 の所）→ 39.3 メモ。ほかの合図は、帯・ハートの「いま！」・旅人のひとことで出す
  st.notes = [[33.0, 250, L('○は、ひとつでも うれしい', 'Even one ○ makes me happy'), 19, -0.02]];
  st.memos = [
    [21.0, L('わからない ときは、もようで ぬる！', 'When you do not know, fill in a pattern!'), 3.2, 'joy'],
    [39.3, L('やめー！ えんぴつ おいてー！', 'Stop! Pencils down!'), 3.0, 'joy']
  ];
  // 先生の見回り: 点を止める（ask の stop。待ち wait 1.6 秒のあと、0.95 秒 止まると 答え）
  st.asks = [{ t: 17.0, kind: 'stop', wait: 1.6, len: 3.9, q: L('せんせいが みてる……！ うごかないで', 'The teacher is looking…! Don\'t move.'), yes: L('……セーフ！', '…Safe!'), none: L('みつかっちゃった……', 'We got spotted…') }];
  st.lines = [
    [3.6, 5.6, L('線の 波を ふんで、旅人が 跳ぶ。数式は 点で よけて。', 'The traveler jumps off the wave in the line. Dodge formulas with the dot.')],
    [11.6, 13.4, L('高い 物は、すばやく 二回 ドクンで、高い 波。', 'Tall things need two quick thumps: a tall wave.')]
  ];
  st.guide = [[KQ[0].s, mid(B3[KQ[0].ok]) + 4], [KQ[1].s, mid(B3[KQ[1].ok]) + 4], [GATE[0].s, mid(B4[GATE[0].ok]) + 4], [GATE[1].s, mid(B4[GATE[1].ok]) + 4]]
    .concat([].concat.apply([], MARK.pat.map(function (b, k) { return [[MARK.t0 + k * MARK.dt - 0.06, MARK.ys[b] + 4], [MARK.t0 + k * MARK.dt + 0.05, MARK.ys[b] + 4]]; })))
    .concat(STORM.filter(function (s) { return s[3] === 'o'; }).map(function (s) { return [s[1], s[2] + 4]; }))
    // 波を きざむ所と、そこから 物までは 平らに（下の道・まん中の道・上の道）
    .concat([[2.0, 354], [2.6, 354], [3.1, 354], [3.6, 354], [9.3, 428], [9.9, 428], [12.6, 428], [13.3, 428], [13.8, 428], [16.3, 282], [16.9, 282], [26.7, 438], [27.2, 438], [27.6, 438], [28.2, 438], [28.6, 438], [28.9, 438], [29.2, 438], [29.6, 438], [30.0, 438], [30.4, 445], [30.9, 445], [33.4, 445], [33.85, 445], [34.3, 445], [34.8, 445], [35.3, 445], [35.9, 445], [36.3, 445], [36.7, 445]]);
  st.guide.sort(function (a, b) { return a[0] - b[0]; });

  // ==================== 3) 遊びの決まり（Node でも動く） ====================
  function addHaz(sim) { sim.haz.push({ X0: -1e6, X1: -1e6 + 1, y0: -9999, y1: -9999, hw: 10, arrow: false, kind: 'p14', dmg: 0 }); return sim.haz.length - 1; }
  function setH(h, X, w, y, hw) { h.X0 = X - w; h.X1 = X + w; h.y0 = y; h.y1 = y; h.hw = hw; }
  function offH(h) { h.y0 = -9999; h.y1 = -9999; }
  function hitIdx(sim) { var X = sim.penX(), i, h; for (i = 0; i < sim.haz.length; i++) { h = sim.haz[i]; if (h.kind !== 'p14' || X < h.X0 || X > h.X1) continue; if (Math.abs(sim.dotY - h.y0) <= h.hw + DR + 8) return i; } return -1; }
  function minAt(t) { var i; if (t <= 0) return CLOCK[0][1]; for (i = 1; i < CLOCK.length; i++) if (t <= CLOCK[i][0]) return K.lerp(CLOCK[i - 1][1], CLOCK[i][1], (t - CLOCK[i - 1][0]) / (CLOCK[i][0] - CLOCK[i - 1][0])); return 0; }
  function watchX(t) { if (t < WATCH.in1) return K.lerp(1180, 652, sm((t - WATCH.t0) / (WATCH.in1 - WATCH.t0))); if (t < WATCH.out0) return 652 + Math.sin((t - WATCH.in1) * 2.2) * 8; var f = cl((t - WATCH.out0) / (WATCH.t1 - WATCH.out0), 0, 1); return K.lerp(652, -340, f * f); }
  // 物の真下の道の高さ（線がまだない所は、いまの点の高さ。帯の影と同じ）
  function baseY(sim, X) { var g = sim.g(X); if (g == null || g === Infinity) g = sim.trailAt(X); return g == null ? sim.dotY + 4 : g; }

  // まちがいの箱・門に ぶつかると、答案が やぶれる。穴は ハートの先（その問いの tear の所）に開く。帯は sim が 穴から出す（ドクン×2）
  function tear(sim, tT) { if (tT == null) return; var X0 = tT * SC; sim.holes.push([X0, X0 + TEAR_W]); sim.pp.tears.push(sim.holes.length - 1); sim.pp.tearT.push(sim.stageT()); sim.emit('p14tear', X0 + TEAR_W / 2, sim.dotY); }
  function killKan(sim) { var pp = sim.pp; if (pp.kan < 0 || pp.kanSt === 2) return; var o = sim.obs[pp.kan]; pp.kanSt = 2; o.until = -1; o.noCue = true; }
  function init(sim) {
    var pp = sim.pp, i, o;
    pp.score = 0; pp.hits0 = sim.hits || 0; pp.fin = -1; pp.tears = []; pp.tearT = [];
    pp.F = FORM.map(function () { return { i: addHaz(sim), on: 0, lk: 0, y: 0, X: 0, hit: 0, done: 0 }; });
    pp.E = { i: addHaz(sim), p: [addHaz(sim), addHaz(sim), addHaz(sim)], on: 0, sp: 0, y: 0, X: 0, yc: 0, hit: 0, done: 0 };
    pp.Q = KQ.map(function (q) { return { i: q.ch.map(function () { return addHaz(sim); }), done: 0, ok: 0, hit: 0 }; });
    pp.G = GATE.map(function (g) { return { i: g.ch.map(function () { return addHaz(sim); }), open: 0, done: 0, ok: 0, hit: 0 }; });
    pp.M = { d: MARK.pat.map(function () { return 0; }), b: MARK.pat.map(function () { return 0; }), n: 0 };
    pp.W = { mv: 0, caught: 0, done: 0 };
    pp.Hh = { st: 0, idx: -1 };
    pp.S = STORM.map(function (s) { return { i: s[3] === 'x' ? addHaz(sim) : -1, on: 0, done: 0, got: 0, hit: 0 }; });
    // 道の上の物は 番号で持つ（しおりから戻した時も、同じ物を指すように）
    pp.kan = -1; pp.kanSt = 0; pp.kanFly = -1; pp.mori = 0; pp.eq = -1; pp.xs = []; pp.trio = []; pp.six = 0; pp.pad = -1; pp.sixT = -9;
    // 大事な所（波がないと、今まで通りの失敗）: 森の壁と、ミチの消しゴムで 消された所。ほかは ぶつかる・よじのぼる・はい上がるで 先へ（息と ぶじ が減る）
    if (sim.must) sim.must.push([HOLE.X * SC - 4, HOLE.X * SC + HOLE.w + 4]);
    for (i = 0; i < sim.obs.length; i++) { o = sim.obs[i]; o.noCue = true;
      if (o.kind === 'p14kan') { pp.kan = i; o.must = true; } else if (o.kind === 'p14eq') { pp.eq = i; o.zoneX = EQ.M * SC; } else if (o.kind === 'p14xxx') pp.trio.push(i); else if (o.kind === 'x') pp.xs.push(i); }
  }

  // 帯（sim.waveZones が 足す）: ×・森・×××（問6 を まちがえた時）は ドクンの帯、○ が出た時は「ドクン しない」帯
  function zones(sim) {
    var pp = sim.pp; if (!pp.F) return null; var t = sim.stageT(), out = [], i, o, f;
    for (i = 0; i < pp.xs.length; i++) { o = sim.obs[pp.xs[i]]; if (o.hit || o.past || t < o.fall) continue; f = o.X - o.w / 2; out.push({ kind: 'obs', X: f, z0: f - XR[1], z1: f - XR[0], lv: 1, o: o }); }
    if (pp.kanSt === 1 && t >= KAN.land) { o = sim.obs[pp.kan]; if (!o.hit && !o.past) { f = o.X - o.w / 2; out.push({ kind: 'obs', X: f, z0: f - MR[1], z1: f - MR[0], lv: 2, o: MORI_G, label: ['もり！ ドクン×2', 'FOREST! THUMP×2'] }); } }
    if (pp.six && pp.trio.length && !sim.obs[pp.trio[pp.trio.length - 1]].past) { var f3 = trioF();
      if (pp.six === 2) out.push({ kind: 'obs', X: f3, z0: f3 - TR[1], z1: f3 - TR[0], lv: 2, o: TRIO_G, label: ['×××！ ドクン×2', '×××! THUMP×2'] });
      else { var px = f3 - TRIO.padD; out.push({ kind: 'under', X: px - TRIO.padW / 2, z0: px - TRIO.padW / 2 - 170, z1: f3 + 10 }); } }
    return out;
  }

  function step(sim, dt) {
    var pp = sim.pp; if (!pp.F) return;
    var t = sim.stageT(), X = sim.penX(), y = sim.dotY, i, k, h, o, d, T = sim.T;
    // ※ この step は 旅人が動く前に よばれる（sim.storyStep）。前の一歩で起きたことは、数の変わり方で 見る
    var hi = sim.hits > pp.hits0 ? hitIdx(sim) : -1;
    // --- 数式（点の高さへ寄ってきて、0.65 秒前に ねらいが 決まる）
    for (i = 0; i < FORM.length; i++) {
      d = FORM[i]; o = pp.F[i]; h = sim.haz[o.i];
      if (t < d.a) { offH(h); continue; }
      if (!o.on) { o.on = 1; o.y = cl(y, 84, 472); sim.emit('p14form', d.s * SC, o.y, { k: i }); }
      if (t < d.l) { o.y = cl(o.y + cl(y - o.y, -HOMING * dt, HOMING * dt), 84, 472); o.X = d.s * SC + 60 * (d.l - t); }
      else { if (!o.lk) { o.lk = 1; sim.emit('p14lock', d.s * SC, o.y, { k: i }); } o.X = d.s * SC; }
      setH(h, o.X, d.w, o.y, 16);
      if (hi === o.i) o.hit = 1;
      if (!o.done && X > h.X1 + 4) { o.done = 1; if (!o.hit) { pp.score += 4; sim.emit('p14dodge', o.X, o.y, { k: i }); } }
    }
    // --- てんかい
    var E = pp.E, he = sim.haz[E.i];
    if (t >= TEN.a && !E.sp) {
      if (!E.on) { E.on = 1; E.y = cl(y, 84, 472); sim.emit('p14form', TEN.s * SC, E.y, { k: 9 }); }
      E.y = cl(E.y + cl(y - E.y, -HOMING * dt, HOMING * dt), 84, 472); E.X = TEN.s * SC + 60 * Math.max(0, TEN.sp - t);
      setH(he, E.X, TEN.w, E.y, 16);
      if (t >= TEN.sp) { E.sp = 1; E.yc = cl(E.y, 172, 384); offH(he); sim.emit('p14split', E.X, E.yc); }
    } else if (!E.on) offH(he);
    for (k = 0; k < 3; k++) { var P = TEN.parts[k], hp = sim.haz[E.p[k]]; if (E.sp) setH(hp, (TEN.s + P[2]) * SC, P[3], E.yc + P[1] * sm((t - TEN.sp) / 0.3), 16); else offH(hp); }
    if (hi >= 0 && (hi === E.i || E.p.indexOf(hi) >= 0)) E.hit = 1;
    if (E.sp && !E.done && X > (TEN.s + 0.14) * SC + 30) { E.done = 1; if (!E.hit) { pp.score += 8; sim.emit('p14dodge', X, y, { k: 9 }); } }
    // --- 漢字の問い（まちがいの箱は、はじめから 危ない）。まちがえると、先が やぶれる。問2 の正解は、先の道に 林が落ちる
    for (k = 0; k < KQ.length; k++) {
      var q = KQ[k], Q = pp.Q[k];
      for (i = 0; i < 3; i++) { h = sim.haz[Q.i[i]]; if (i === q.ok || t < q.sh) offH(h); else setH(h, q.s * SC, 26, mid(B3[i]), (B3[i][1] - B3[i][0]) / 2 + 2 - DR + KEXT); }
      if (hi >= 0 && Q.i.indexOf(hi) >= 0 && !Q.hit) { Q.hit = 1; tear(sim, q.tear); if (k === 0) killKan(sim); }
      if (!Q.done && X > q.s * SC + 28) {
        Q.done = 1; var b = B3[q.ok]; Q.ok = !Q.hit && y > b[0] - 8 && y < b[1] + 8 ? 1 : 0;
        if (Q.ok) { pp.score += 12; sim.light = Math.min(1, sim.light + (q.mei ? 0.45 : 0.12)); if (k === 0 && pp.kanSt === 0) { pp.kanSt = 1; pp.kanFly = t; } }
        else if (!Q.hit) { Q.hit = 1; tear(sim, q.tear); if (k === 0) killKan(sim); }
        sim.emit('p14kanji', X, y, { k: k, ok: Q.ok }); if (Q.ok && q.mei) sim.emit('p14mei', X, y);
      }
    }
    // --- 林 → 森（正解の時だけ。森は 高い壁: ドクン×2 の波でないと 越えられない）
    if (pp.kan >= 0) { o = sim.obs[pp.kan]; if (pp.kanSt === 1 && t >= KAN.up) { if (!o.block) { o.block = true; o.h = 76; } if (!pp.mori) { pp.mori = 1; sim.emit('p14mori', o.X, y); } } else if (pp.kanSt !== 2) { o.h = 34; o.block = false; } }
    // --- 門（ア・イ・ウ・エ）。問5 は まちがえると やぶれる。問6 の答えで ××× の前に ○
    for (k = 0; k < GATE.length; k++) {
      var g = GATE[k], G = pp.G[k];
      if (!G.open && t >= gateOpenT(g)) { G.open = 1; sim.emit('p14open', g.s * SC, mid(B4[g.ok]), { k: k }); }
      for (i = 0; i < 4; i++) { h = sim.haz[G.i[i]]; if (t < g.sh || (G.open && i === g.ok)) offH(h); else setH(h, g.s * SC, 24, mid(B4[i]), (B4[i][1] - B4[i][0]) / 2 + 2 - DR + GEXT); }
      if (hi >= 0 && G.i.indexOf(hi) >= 0 && !G.hit) { G.hit = 1; if (!pp.gTear) { pp.gTear = 1; tear(sim, g.tear); } }
      if (!G.done && X > g.s * SC + 26) { G.done = 1; G.ok = G.hit ? 0 : 1; if (G.ok) pp.score += 10; sim.emit('p14gate', X, y, { k: k, ok: G.ok });
        if (k === GATE.length - 1 && !pp.six) { pp.six = G.ok ? 1 : 2; pp.sixT = t; for (i = 0; i < pp.trio.length; i++) sim.obs[pp.trio[i]].fall = t + 0.3 + 0.12 * i;
          if (G.ok) { var pX = trioF() - TRIO.padD; sim.bounce.push({ X: pX, w: TRIO.padW, used: 0, h: TRIO.padH, p14: 1 }); pp.pad = sim.bounce.length - 1; sim.emit('p14pad', pX, y); } else sim.emit('p14trio', TRIO.X * SC, y); } }
    }
    // 波（と ○）で はねた すぐあとに、急な上り坂の 線に ぶつかって 着地あつかいに なったら、もう一度 はねさせる（線の小さな ゆれで 波が 消えないように）
    if (T && T.active && T.onGround) { var bh = 0, bu = -9; for (i = sim.spikes.length - 1; i >= 0 && i >= sim.spikes.length - 6; i--) { var sp9 = sim.spikes[i]; if (sp9.used && sp9.used > bu) { bu = sp9.used; bh = sp9.lv === 2 ? K.Sim.WAVE_H2 : K.Sim.WAVE_H1; } }
      if (pp.pad >= 0 && sim.bounce[pp.pad] && sim.bounce[pp.pad].used > bu) { bu = sim.bounce[pp.pad].used; bh = TRIO.padH; }
      if (bh && t - bu > 0 && t - bu < 0.05 && pp.reB !== bu) { var top9 = T.y, q9, g9; for (q9 = 0; q9 <= 24; q9 += 3) { g9 = sim.g(T.X + q9); if (g9 != null && g9 !== Infinity) top9 = Math.min(top9, g9); } pp.reB = bu; if (T.y - top9 <= 26) { T.y = top9 - 2; T.vy = -Math.sqrt(2 * C.G * sim.gravAt(T.X) * bh); T.onGround = false; T.jumped = true; T.y0air = T.y; T.u = Math.max(T.u, SC * 0.95); } } }
    // ○ の台: 旅人が 乗る前に、歩く速さを 波と同じに（はずむ距離が いつも同じになるように）
    if (pp.pad >= 0 && T.active && sim.bounce[pp.pad] && Math.abs(T.X - sim.bounce[pp.pad].X) < TRIO.padW / 2 + 20 && T.onGround) T.u = Math.max(T.u, SC * 0.95);
    // --- 頭の高さの「＝」: 旅人と いつも M で すれちがう（旅人が近づくほど、こちらへ とんでくる）
    //     当たるのは 波（と ○）で はねた時だけ。がけから 落ちている時は「ひょいっ」と 上へ よける（線の 段で 当たらないように）
    if (pp.eq >= 0) { o = sim.obs[pp.eq]; var Mx = EQ.M * SC; if (T.active) o.X = Math.min(Mx + 760, Mx + EQ.k * (Mx - T.X)); o.v = 0; o.zoneX = Mx; o.noCue = t < EQ.show;
      var lb = -9, gE = sim.g(o.X), airE; for (i = sim.spikes.length - 1; i >= 0 && i >= sim.spikes.length - 4; i--) if (sim.spikes[i].used) lb = Math.max(lb, sim.spikes[i].used); if (pp.pad >= 0 && sim.bounce[pp.pad]) lb = Math.max(lb, sim.bounce[pp.pad].used || -9);
      airE = gE != null && gE !== Infinity && T.active && !T.onGround ? gE - T.y : 0; o.alt = t - lb > 1.3 && airE > 16 ? Math.max(EQ.alt, airE + 52) : EQ.alt; }
    // --- マークシート（点が通った所の ○ が ぬられる）
    for (k = 0; k < MARK.pat.length; k++) {
      if (pp.M.d[k]) continue; var Xm = (MARK.t0 + k * MARK.dt) * SC; if (X < Xm) break;
      var got = 0, j; for (j = 0; j < 4; j++) if (Math.abs(y - MARK.ys[j]) < 23) got = j + 1;
      pp.M.b[k] = got; pp.M.d[k] = got === MARK.pat[k] + 1 ? 1 : got ? 2 : 3;
      if (pp.M.d[k] === 1) { pp.score += 2; pp.M.n++; sim.light = Math.min(1, sim.light + 0.025); }
      sim.emit('p14mark', Xm, y, { k: k, ok: pp.M.d[k] === 1, b: got });
    }
    // --- 先生の見回り（目が 点の上にある間に 動くと、見つかる）
    var W = pp.W;
    if (t >= WATCH.g0 && t <= WATCH.g1 && !W.caught) { if (Math.abs(sim.vy) > 70) W.mv += dt; else W.mv = Math.max(0, W.mv - dt * 0.5); if (W.mv > 0.12) { W.caught = 1; sim.hits++; sim.light = Math.max(0.02, sim.light - 0.12); sim.emit('p14caught', X, y); } }
    if (!W.done && t > WATCH.g1) { W.done = 1; if (!W.caught) { pp.score += 10; sim.emit('p14safe', X, y); } }
    // --- ミチの消しゴム（ハートの先の紙を 消す。穴は はじめから 全部の はば: 帯が とちゅうで 変わらないように）
    var Hh = pp.Hh;
    if (Hh.st === 0 && t >= HOLE.t0) { Hh.st = 1; sim.emit('p14eraser', HOLE.X * SC + HOLE.w / 2, 0); }
    if (Hh.st === 1 && t >= HOLE.h0) { Hh.st = 2; sim.holes.push([HOLE.X * SC, HOLE.X * SC + HOLE.w]); Hh.idx = sim.holes.length - 1; sim.emit('p14rub', HOLE.X * SC + HOLE.w / 2, 0); }
    // --- 採点の嵐
    for (k = 0; k < STORM.length; k++) {
      var s9 = STORM[k], S9 = pp.S[k];
      if (!S9.on && t >= s9[0]) { S9.on = 1; sim.emit('p14write', s9[1] * SC, s9[2], { k: k, x: s9[3] === 'x' }); }
      if (s9[3] === 'x') { h = sim.haz[S9.i]; if (!S9.on) offH(h); else setH(h, s9[1] * SC, 22, s9[2], 22); if (hi === S9.i) S9.hit = 1; if (!S9.done && X > s9[1] * SC + 24) { S9.done = 1; if (!S9.hit) pp.score += 2; } }
      else if (S9.on && !S9.done && X >= s9[1] * SC) { S9.done = 1; if (Math.abs(y - s9[2]) < 28) { S9.got = 1; pp.score += 2; sim.light = Math.min(1, sim.light + 0.06); sim.emit('p14maru', X, s9[2], { k: k }); } }
    }
    if (pp.fin < 0 && t >= YAME) pp.fin = Math.round(100 * pp.score / MAXP);
    pp.hits0 = sim.hits;
  }

  // ==================== 4) 絵（画面だけ） ====================
  var SERIF = '"Yu Mincho","YuMincho","Hiragino Mincho ProN","Hiragino Mincho Pro","MS PMincho","MS Mincho","Noto Serif JP","Noto Serif CJK JP",serif';
  var MATH = '"Times New Roman",Times,' + SERIF;
  var RED = '#d8402c', RED2 = '#c8341f', INK = '#262838', BLUE = '#2f4f9a', GRAY = '#4a4c58', ORANGE = '#e0784e';
  function TX(o) { return K.T ? K.T(o.ja, o.en) : o.ja; }
  // 二度がきの線（少しぶれる。ぶれは seed で決まっていて、毎コマ同じ）
  function pen(x, pts, col, w, seed, close) { var k, i; x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = col; for (k = 0; k < 2; k++) { x.globalAlpha *= k ? 0.55 : 1; x.lineWidth = w * (k ? 0.6 : 1); x.beginPath(); for (i = 0; i < pts.length; i++) { var px = pts[i][0] + (H(i, k + 2, seed) - 0.5) * w * 1.2, py = pts[i][1] + (H(i, k + 5, seed) - 0.5) * w * 1.2; if (i) x.lineTo(px, py); else x.moveTo(px, py); } if (close) x.closePath(); x.stroke(); } x.restore(); }
  function txt(x, s, px, py, size, o) { if (K.sceneText) K.sceneText(x, s, px, py, size, o); }
  // 刷った字（明朝・数式は Times の斜体）
  function prt(x, s, px, py, size, o) { o = o || {}; x.save(); x.font = (o.it ? 'italic ' : '') + (o.b ? 'bold ' : '') + size + 'px ' + (o.math ? MATH : SERIF); x.textAlign = o.al || 'center'; x.textBaseline = 'middle'; if (o.a != null) x.globalAlpha *= o.a; if (o.halo) { x.lineJoin = 'round'; x.lineWidth = o.halo; x.strokeStyle = o.hc || 'rgba(252,249,240,0.9)'; x.strokeText(s, px, py); } x.fillStyle = o.c || INK; x.fillText(s, px, py); x.restore(); }
  function ringP(cx, cy, rx, ry, n, a0, a1, seed, j) { var p = [], i; a0 = a0 || 0; a1 = a1 == null ? 6.2832 : a1; for (i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n, k = 1 + (seed != null ? (H(i, 3, seed) - 0.5) * (j || 0.06) : 0); p.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); } return p; }
  // 斜線（形の中だけ）
  function hatch(x, poly, col, gap, ang, lw, seed) {
    var i, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (i = 0; i < poly.length; i++) { x0 = Math.min(x0, poly[i][0]); y0 = Math.min(y0, poly[i][1]); x1 = Math.max(x1, poly[i][0]); y1 = Math.max(y1, poly[i][1]); }
    var ca = Math.cos(ang), sa = Math.sin(ang), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 2, d, n = 0;
    x.save(); x.beginPath(); x.moveTo(poly[0][0], poly[0][1]); for (i = 1; i < poly.length; i++) x.lineTo(poly[i][0], poly[i][1]); x.closePath(); x.clip(); x.strokeStyle = col; x.lineWidth = lw; x.lineCap = 'round'; x.beginPath();
    for (d = -R; d <= R; d += gap) { n++; var px = cx - sa * d, py = cy + ca * d, j = (H(n, 1, seed) - 0.5) * 2; x.moveTo(px - ca * R + j, py - sa * R); x.lineTo(px + ca * R, py + sa * R + j); }
    x.stroke(); x.restore();
  }
  // 赤ペンの × と ○（k = 書けた割合）
  function bigX(x, cx, cy, r, w, seed, k, col) { var j = function (q) { return (H(seed, q, 23) - 0.5) * r * 0.2; }, k1 = cl(k * 2, 0, 1), k2 = cl(k * 2 - 1, 0, 1); col = col || RED;
    if (k1 > 0) pen(x, [[cx - r + j(1), cy - r + j(2)], [cx - r + (2 * r) * k1 * 0.5 + j(3), cy - r + 2 * r * k1 * 0.5 + j(4)], [cx - r + 2 * r * k1 + j(5), cy - r + 2 * r * k1 + j(6)]], col, w, seed);
    if (k2 > 0) pen(x, [[cx + r + j(7), cy - r + j(8)], [cx + r - 2 * r * k2 * 0.5 + j(9), cy - r + 2 * r * k2 * 0.5 + j(10)], [cx + r - 2 * r * k2 + j(11), cy - r + 2 * r * k2 + j(12)]], col, w, seed + 1); }
  function maru(x, cx, cy, rx, ry, w, seed, k, col) { var n = Math.max(2, Math.round(30 * k)), a0 = -2.3 + (H(seed, 1, 9) - 0.5) * 0.5, P = [], i; for (i = 0; i <= n; i++) { var u = i / 30, a = a0 + 6.2832 * 1.08 * u, q = 1 + (u - 0.5) * 0.08; P.push([cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q]); } pen(x, P, col || RED, w, seed); }
  function hanamaru(x, cx, cy, R, w, seed, col) { var P = [], Q = [], i, np = 9; for (i = 0; i <= 48; i++) { var u = i / 48, a = -1.1 + u * 6.2832 * 2.2, d = R * (0.12 + 0.5 * u); P.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.9]); } pen(x, P, col || RED, w, seed);
    for (i = 0; i <= np * 8; i++) { var v = i / (np * 8), b = v * 6.2832 * 1.03 - 1.7, bump = Math.pow(Math.abs(Math.sin(v * np * Math.PI)), 0.7), d2 = R * (0.72 + 0.3 * bump); Q.push([cx + Math.cos(b) * d2, cy + Math.sin(b) * d2 * 0.9]); } pen(x, Q, col || RED, w, seed + 3); }
  function petals(x, cx, cy, R, w, seed) { var Q = [], i, np = 11; for (i = 0; i <= np * 8; i++) { var v = i / (np * 8), b = v * 6.2832 * 1.02 - 1.7, bump = Math.pow(Math.abs(Math.sin(v * np * Math.PI)), 0.7), d2 = R * (0.84 + 0.18 * bump); Q.push([cx + Math.cos(b) * d2, cy + Math.sin(b) * d2 * 0.94]); } pen(x, Q, RED, w, seed); }
  // やぶいた紙きれ（数式のカード）
  function scrapPts(hw, hh, seed) { var P = [], i, n = 7; for (i = 0; i <= n; i++) P.push([-hw + 2 * hw * i / n, -hh + (H(i, 1, seed) - 0.5) * 3.4]); for (i = 0; i <= n; i++) P.push([hw + (H(i, 2, seed) - 0.5) * 3, -hh + 2 * hh * i / n]); for (i = n; i >= 0; i--) P.push([-hw + 2 * hw * i / n, hh + (H(i, 3, seed) - 0.5) * 4.2]); return P; }
  function poly(x, P) { x.beginPath(); x.moveTo(P[0][0], P[0][1]); for (var i = 1; i < P.length; i++) x.lineTo(P[i][0], P[i][1]); x.closePath(); }

  // 画面だけの状態（はじけた字・時計の音）
  var vis = { sim: null, pops: [], tick: 0, tickN: -1, lastC: 0, heard: 0 };
  function visFor(sim) { if (vis.sim !== sim) { vis.sim = sim; vis.pops = []; vis.heard = 0; vis.tickN = -1; } return vis; }
  function pop(sim, s, x, y, dur, col, size, rot) { visFor(sim).pops.push({ s: s, x: x, y: y, t0: sim.tReal, dur: dur, col: col || RED, size: size || 22, rot: rot || 0 }); if (vis.pops.length > 8) vis.pops.shift(); }
  function snd(f) { var A = K.audio; if (A && A.ctx) { try { f(A); } catch (e) { /* 音が鳴らなくても遊べる */ } } }

  // ---- 数式のカード（怒った眉と目。ねらっている間は、点へ赤い点線）
  function card(ctx, x, y, s, hw, seed, lk, age, dot, clock, big) {
    ctx.save(); ctx.translate(x, y); var ent = cl(age / 0.3, 0, 1), wob = Math.sin(clock * 9 + seed) * (lk ? 0.02 : 0.06); ctx.rotate((H(seed, 1, 5) - 0.5) * 0.12 + wob); ctx.scale(0.4 + 0.6 * ent, 0.4 + 0.6 * ent);
    var P = scrapPts(hw, 21, seed); ctx.save(); ctx.globalAlpha *= 0.22; ctx.translate(3, 4); ctx.fillStyle = '#2a2436'; poly(ctx, P); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#fcf9f0'; poly(ctx, P); ctx.fill(); hatch(ctx, P, 'rgba(120,150,210,0.18)', 7, 0.0, 0.8, seed); pen(ctx, P, lk ? RED : '#4a4c58', lk ? 2.2 : 1.4, seed, true);
    // 顔（左のはし）: ボールペンの眉と目
    pen(ctx, [[-hw + 5, -12], [-hw + 12, -8]], BLUE, 2.4, seed + 3); pen(ctx, [[-hw + 22, -12], [-hw + 15, -8]], BLUE, 2.4, seed + 4);
    ctx.fillStyle = BLUE; ctx.beginPath(); ctx.arc(-hw + 9, -2, 2.1, 0, 7); ctx.arc(-hw + 18, -2, 2.1, 0, 7); ctx.fill(); pen(ctx, [[-hw + 8, 8], [-hw + 13, 5], [-hw + 19, 8]], BLUE, 1.5, seed + 5);
    prt(ctx, s, 13, 1, big || 23, { it: true, math: true, c: '#1f2136' });
    ctx.restore();
    if (!lk && dot) { ctx.save(); ctx.strokeStyle = 'rgba(216,64,44,0.5)'; ctx.lineWidth = 1.6; ctx.setLineDash([5, 7]); ctx.lineDashOffset = -clock * 40; ctx.beginPath(); ctx.moveTo(x - hw - 6, y); ctx.lineTo(dot[0] + 12, dot[1]); ctx.stroke(); ctx.restore(); }
    if (!lk) { ctx.save(); ctx.strokeStyle = 'rgba(90,90,120,0.45)'; ctx.lineWidth = 1.3; ctx.lineCap = 'round'; for (var k = 0; k < 3; k++) { var yy = y - 10 + k * 10, L0 = 18 + 14 * H(k, Math.floor(clock * 12), seed); ctx.beginPath(); ctx.moveTo(x + hw + 8, yy); ctx.lineTo(x + hw + 8 + L0, yy); ctx.stroke(); } ctx.restore(); }
    else if (age < 99) txt(ctx, '!', x + hw - 4, y - 32, 26, { col: RED, halo: 5, rot: 0.1 });
  }
  function drawForms(ctx, sim, SX, clock) {
    var pp = sim.pp, t = sim.stageT(), i, cam = sim.penX(), dot = [C.NOW_X, sim.dotY];
    for (i = 0; i < FORM.length; i++) {
      var d = FORM[i], o = pp.F[i]; if (!o.on) continue; var x = SX(o.X), y = o.y, gone = o.done ? (cam - o.X - d.w) / SC : 0;
      if (gone > 0.7) continue; if (x > C.W + 90) continue;
      if (gone > 0) { var u = gone / 0.7; ctx.save(); ctx.globalAlpha = 1 - u; card(ctx, x - 120 * u, y - 240 * u * u, d.tx, d.w, 60 + i, 1, 99, null, clock); ctx.restore(); continue; }
      card(ctx, x, y, d.tx, d.w, 60 + i, o.lk, t - d.a, dot, clock);
    }
    var E = pp.E; if (E.on) {
      if (!E.sp) card(ctx, SX(E.X), E.y, TEN.tx, TEN.w, 70, t > TEN.sp - 0.65, t - TEN.a, t > TEN.sp - 0.65 ? null : dot, clock);
      else { var k, us = t - TEN.sp; for (k = 0; k < 3; k++) { var P = TEN.parts[k], hp = sim.haz[E.p[k]], X9 = (TEN.s + P[2]) * SC, gone2 = (cam - X9 - P[3]) / SC; if (gone2 > 0.7) continue; var xx = SX(X9), yy = hp.y0;
          if (gone2 > 0) { var u2 = gone2 / 0.7; ctx.save(); ctx.globalAlpha = 1 - u2; card(ctx, xx - 100 * u2, yy - 220 * u2 * u2, P[0], P[3], 71 + k, 1, 99, null, clock, 22); ctx.restore(); }
          else card(ctx, xx, yy, P[0], P[3], 71 + k, 1, 99, null, clock, 22); }
        if (us < 0.5) { var cx = SX(TEN.s * SC); ctx.save(); ctx.globalAlpha = 1 - us / 0.5; ctx.strokeStyle = RED; ctx.lineWidth = 2; for (k = 0; k < 10; k++) { var an = k / 10 * 6.2832, r0 = 30 + us * 80, r1 = 50 + us * 160; ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * r0, E.yc + Math.sin(an) * r0); ctx.lineTo(cx + Math.cos(an) * r1, E.yc + Math.sin(an) * r1); ctx.stroke(); } ctx.restore(); } }
    }
  }
  // ---- 漢字の箱と、門（ア・イ・ウ・エ）
  var KANA4J = ['ア', 'イ', 'ウ', 'エ'], KANA4E = ['A', 'B', 'C', 'D'];
  function drawKQ(ctx, sim, SX, clock) {
    var pp = sim.pp, t = sim.stageT(), k, i, KANA4 = K.lang === 'en' ? KANA4E : KANA4J;
    for (k = 0; k < KQ.length; k++) {
      var q = KQ[k], Q = pp.Q[k], x = SX(q.s * SC); if (x < -70 || x > C.W + 70 || t < q.sh - 0.6) continue;
      var hint = t >= q.s - KHINT || Q.done, past = Q.done ? cl((sim.penX() - q.s * SC - 40) / 160, 0, 1) : 0; if (past >= 1) continue;
      ctx.save(); ctx.globalAlpha = 1 - past;
      for (i = 0; i < 3; i++) {
        var b = B3[i], cy = (b[0] + b[1]) / 2, ok = i === q.ok, sh = !ok && Q.hit && Q.done ? 0 : 0;
        var R = [[x - 27, b[0] + 5], [x + 27, b[0] + 5], [x + 27, b[1] - 5], [x - 27, b[1] - 5]];
        if (hint && !ok) { ctx.fillStyle = 'rgba(214,210,222,0.55)'; poly(ctx, R); ctx.fill(); hatch(ctx, R, 'rgba(70,72,96,0.35)', 6, -0.9, 1, 90 + i); }
        else { ctx.fillStyle = 'rgba(253,250,240,0.42)'; poly(ctx, R); ctx.fill(); }
        pen(ctx, R, 'rgba(70,76,108,0.85)', 1.4, 80 + i + k * 5, true);
        prt(ctx, KANA4[i], x - 18, b[0] + 17, 12, { c: '#5a5e78' });
        prt(ctx, q.ch[i], x + 1 + sh, cy + 2, 46, { c: hint && !ok ? 'rgba(38,40,56,0.55)' : INK, halo: 4 });
        if (hint) { var kk = cl((t - (q.s - KHINT)) / 0.25, 0, 1); if (ok) { lips(ctx, x, b, KEXT, i > 0, i < 2, 27, 125 + k); maru(ctx, x, cy, 30, 30, 2.8, 120 + k, kk); } else bigX(ctx, x, cy, 26, 4, 130 + i + k * 4, kk); }
      }
      ctx.restore();
    }
    for (k = 0; k < GATE.length; k++) {
      var g = GATE[k], G = pp.G[k], gx = SX(g.s * SC); if (gx < -70 || gx > C.W + 70 || t < g.sh - 0.6) continue;
      var tO = gateOpenT(g), oa = G.open ? cl((t - tO) / 0.3, 0, 1) : 0, gp = G.done ? cl((sim.penX() - g.s * SC - 40) / 160, 0, 1) : 0; if (gp >= 1) continue; ctx.save(); ctx.globalAlpha = 1 - gp;
      for (i = 0; i < 4; i++) {
        var b4 = B4[i], cy4 = (b4[0] + b4[1]) / 2, ok4 = i === g.ok, R4 = [[gx - 25, b4[0] + 4], [gx + 25, b4[0] + 4], [gx + 25, b4[1] - 4], [gx - 25, b4[1] - 4]];
        pen(ctx, R4, 'rgba(70,76,108,0.9)', 1.5, 140 + i + k * 6, true);
        // しまった とびら（うすい青の紙）。正しい所は、上へ めくれる
        var lift = ok4 ? oa : 0, hh = (b4[1] - b4[0] - 8) * (1 - lift);
        if (hh > 2) { var D = [[gx - 24, b4[0] + 5], [gx + 24, b4[0] + 5], [gx + 24, b4[0] + 5 + hh], [gx - 24, b4[0] + 5 + hh]]; ctx.fillStyle = 'rgba(204,218,236,0.92)'; poly(ctx, D); ctx.fill(); hatch(ctx, D, 'rgba(60,80,140,0.3)', 5, -0.8, 1, 150 + i); pen(ctx, D, 'rgba(50,62,110,0.7)', 1.2, 160 + i, true); }
        ctx.save(); if (lift > 0) { ctx.globalAlpha *= 1 - lift * 0.6; } prt(ctx, KANA4[i], gx - 14, cy4 - 22 * (1 - lift) - 26 * lift, 15, { b: true, c: '#2a3160' }); prt(ctx, g.ch[i], gx + 4, cy4 + 8 - 30 * lift, 24, { math: true, c: '#1f2136', halo: 3 }); ctx.restore();
        if (G.open) { var ka = cl((t - tO) / 0.22, 0, 1); if (ok4) { lips(ctx, gx, b4, GEXT, i > 0, i < 3, 25, 175 + k); maru(ctx, gx, cy4, 28, 26, 2.8, 170 + k, ka); } else bigX(ctx, gx, cy4, 18, 3.6, 180 + i + k * 4, ka); }
      }
      ctx.restore();
    }
  }
  function lips(ctx, x, b, e, top, bot, hw, seed) { var R; if (top) { R = [[x - hw, b[0] + 4], [x + hw, b[0] + 4], [x + hw, b[0] + e], [x - hw, b[0] + e]]; ctx.fillStyle = 'rgba(204,218,236,0.92)'; poly(ctx, R); ctx.fill(); hatch(ctx, R, 'rgba(60,80,140,0.4)', 4, -0.8, 1, seed); pen(ctx, [[x - hw, b[0] + e], [x + hw, b[0] + e]], RED, 1.6, seed); } if (bot) { R = [[x - hw, b[1] - e], [x + hw, b[1] - e], [x + hw, b[1] - 4], [x - hw, b[1] - 4]]; ctx.fillStyle = 'rgba(204,218,236,0.92)'; poly(ctx, R); ctx.fill(); hatch(ctx, R, 'rgba(60,80,140,0.4)', 4, -0.8, 1, seed + 1); pen(ctx, [[x - hw, b[1] - e], [x + hw, b[1] - e]], RED, 1.6, seed + 1); } }
  // ---- マークシート（オレンジの刷り。点が通った ○ が、鉛筆で ぬられる）
  function drawMark(ctx, sim, SX, clock) {
    var pp = sim.pp, n = MARK.pat.length, x0 = SX((MARK.t0 - 0.4) * SC), x1 = SX((MARK.t0 + (n - 1) * MARK.dt + 0.4) * SC), k, j; if (x1 < -20 || x0 > C.W + 20) return;
    var y0 = MARK.ys[0] - 64, y1 = MARK.ys[3] + 30; ctx.save();
    ctx.fillStyle = 'rgba(255,240,228,0.5)'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.strokeStyle = 'rgba(224,120,78,0.85)'; ctx.lineWidth = 1.4; ctx.strokeRect(x0 + 0.5, y0 + 0.5, x1 - x0, y1 - y0); ctx.beginPath(); ctx.moveTo(x0, y0 + 22); ctx.lineTo(x1, y0 + 22); ctx.stroke();
    prt(ctx, TX(L('マークらん（はみださないこと）', 'Mark sheet (stay inside)')), (x0 + x1) / 2, y0 + 11, 12, { c: ORANGE });
    for (j = 0; j < 4; j++) prt(ctx, String(j + 1), x0 + 12, MARK.ys[j], 12, { c: ORANGE, math: true });
    for (k = 0; k < n; k++) {
      var x = SX((MARK.t0 + k * MARK.dt) * SC); if (x < -20 || x > C.W + 20) continue; var dk = pp.M.d[k], bk = pp.M.b[k];
      prt(ctx, String(k + 1), x, y0 + 36, 10, { c: ORANGE, math: true });
      for (j = 0; j < 4; j++) {
        var y = MARK.ys[j], want = MARK.pat[k] === j, fill = dk && bk === j + 1;
        ctx.strokeStyle = 'rgba(224,120,78,0.95)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(x, y, 9, 15, 0, 0, 7); ctx.stroke();
        if (fill) { var E = ringP(x, y, 8, 14, 14); ctx.fillStyle = 'rgba(40,40,52,0.82)'; poly(ctx, E); ctx.fill(); hatch(ctx, E, 'rgba(20,20,30,0.6)', 2.2, -1.1, 1.2, 200 + k * 4 + j); }
        else prt(ctx, String(j + 1), x, y + 1, 11, { c: ORANGE, math: true });
        if (want && !dk) { ctx.globalAlpha = 0.55 + 0.35 * Math.sin(clock * 8 + k); pen(ctx, ringP(x, y, 14, 21, 18, -2, 4.6, 210 + k), RED, 1.8, 210 + k); ctx.globalAlpha = 1; }
        if (fill && dk === 2) bigX(ctx, x + 16, y - 14, 7, 2, 220 + k, 1);
      }
      if (k < n - 1 && !dk) { ctx.save(); ctx.globalAlpha = 0.3; ctx.setLineDash([3, 5]); ctx.strokeStyle = RED; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, MARK.ys[MARK.pat[k]]); ctx.lineTo(SX((MARK.t0 + (k + 1) * MARK.dt) * SC), MARK.ys[MARK.pat[k + 1]]); ctx.stroke(); ctx.restore(); }
    }
    ctx.restore();
  }
  // ---- 採点の嵐: 宙に書かれた × と ○
  function drawStormMarks(ctx, sim, SX, clock) {
    var pp = sim.pp, t = sim.stageT(), k; for (k = 0; k < STORM.length; k++) {
      var s9 = STORM[k], S9 = pp.S[k]; if (!S9.on) continue; var x = SX(s9[1] * SC), y = s9[2]; if (x < -60 || x > C.W + 60) continue; var kk = cl((t - s9[0]) / 0.28, 0, 1);
      if (s9[3] === 'x') { var past = x < C.NOW_X - 30 ? cl((C.NOW_X - 30 - x) / 200, 0, 0.7) : 0; ctx.save(); ctx.globalAlpha = 1 - past; bigX(ctx, x, y, 22, 7, 300 + k, kk, RED); ctx.globalAlpha *= 0.4; bigX(ctx, x + 1, y + 1, 22, 2.4, 310 + k, kk, '#7a1a10'); ctx.restore(); }
      else { ctx.save(); if (S9.got) { var u = cl((sim.penX() - s9[1] * SC) / 160, 0, 1); ctx.globalAlpha = 1 - u * 0.8; hanamaru(ctx, x, y, 26 + 10 * u, 2.6, 320 + k); } else { ctx.globalAlpha = S9.done ? 0.35 : 1; maru(ctx, x, y, 24, 24, 4.6, 320 + k, kk); } ctx.restore(); }
    }
  }
  // ---- ミチの消しゴム（白い消しゴムと、緑の紙のケース。星の落書き）と、消しかす
  function drawEraser(ctx, sim, SX, clock) {
    var pp = sim.pp, Hh = pp.Hh, t = sim.stageT(); if (!Hh.st || t > HOLE.end + 8) return; var hwP = HOLE.w / 2, X = HOLE.X * SC + hwP, x = SX(X), gy = sim.trailAt(X - hwP - 4); if (gy == null || gy === Infinity) gy = sim.dotY + 4; if (x < -160 || x > C.W + 160) return;
    var i;
    // 消された紙（ハートの先。線は ここで 切れる）: 白く こすれて、消しゴムの すじ
    if (t >= HOLE.h0) { var ek = sm((t - HOLE.h0) / (HOLE.h1 - HOLE.h0)), xa = SX(X - hwP), xb = SX(X + hwP); ctx.save(); ctx.globalAlpha = 0.85 * ek; ctx.fillStyle = 'rgba(253,252,247,0.92)'; ctx.beginPath(); ctx.moveTo(xa + 4, gy - 58); for (i = 0; i <= 8; i++) ctx.lineTo(xa + (xb - xa) * i / 8, gy - 62 + (H(i, 1, 430) - 0.5) * 10); ctx.lineTo(xb - 2, gy + 40); for (i = 8; i >= 0; i--) ctx.lineTo(xa + (xb - xa) * i / 8, gy + 44 + (H(i, 2, 430) - 0.5) * 10); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(160,156,172,0.55)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; for (i = 0; i < 7; i++) { var sy = gy - 46 + i * 13; ctx.beginPath(); ctx.moveTo(xa + 8 + H(i, 3, 431) * 10, sy); ctx.quadraticCurveTo((xa + xb) / 2, sy - 6 + H(i, 4, 431) * 12, xb - 8 - H(i, 5, 431) * 10, sy + 3); ctx.stroke(); } ctx.restore(); }
    if (t < HOLE.end + 0.4 && (!sim.T.active || sim.T.X < X - hwP)) { var wa = cl((t - HOLE.t0) / 0.25, 0, 1) * (0.7 + 0.3 * Math.sin(clock * 9)); ctx.save(); ctx.globalAlpha = wa; ctx.fillStyle = 'rgba(90,96,120,0.08)'; ctx.fillRect(SX(X - hwP), C.TOP, SX(X + hwP) - SX(X - hwP), C.BOT - C.TOP);
      ctx.strokeStyle = 'rgba(90,96,120,0.6)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); [X - hwP, X + hwP].forEach(function (xx) { ctx.beginPath(); ctx.moveTo(SX(xx), C.TOP); ctx.lineTo(SX(xx), C.BOT); ctx.stroke(); }); ctx.setLineDash([]); ctx.restore();
      var xt = Math.min(x, C.W - 92); txt(ctx, K.T('ここが きえる！', 'This part gets erased!'), xt, C.BOT - 40, 18, { col: '#4a4c60', halo: 6, alpha: wa, rot: -0.03 }); txt(ctx, K.T('手前で ドクン×2', 'Thump twice before it'), xt, C.BOT - 18, 15, { col: '#4a4c60', halo: 5, alpha: wa }); }
    // 消しかす（道の切れ目のまわりに、のこる）
    if (t >= HOLE.h0) { ctx.save(); ctx.lineCap = 'round'; for (i = 0; i < 18; i++) { var cx = x + (H(i, 1, 400) - 0.5) * 170, cy = gy + 4 + H(i, 2, 400) * 26 - (t < HOLE.up ? 10 * Math.sin(clock * 20 + i) * H(i, 4, 400) : 0), a9 = H(i, 3, 400) * 6.28, L9 = 5 + H(i, 5, 400) * 6; if (t < HOLE.h0 + H(i, 6, 400) * 0.5) continue; ctx.strokeStyle = 'rgba(196,186,190,0.95)'; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(cx + Math.cos(a9) * L9, cy + Math.sin(a9) * L9 - 3, cx + Math.cos(a9 + 0.8) * L9, cy + Math.sin(a9 + 0.8) * L9); ctx.stroke(); ctx.strokeStyle = 'rgba(80,80,96,0.45)'; ctx.lineWidth = 0.8; ctx.stroke(); } ctx.restore(); }
    if (t > HOLE.end) return;
    var down = t < HOLE.r0 ? sm((t - HOLE.t0) / (HOLE.r0 - HOLE.t0)) : t > HOLE.up ? 1 - sm((t - HOLE.up) / (HOLE.end - HOLE.up)) : 1, rub = t >= HOLE.r0 && t <= HOLE.up ? Math.sin(t * 46) : 0;
    var ex = x + rub * 34, ey = K.lerp(-120, gy - 30, down);
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(-0.18 + rub * 0.06);
    ctx.save(); ctx.globalAlpha = 0.2 * down; ctx.fillStyle = '#2a2436'; ctx.fillRect(-56, 30, 120, 8); ctx.restore();
    var B = [[-58, -28], [58, -28], [60, 28], [-60, 28]]; ctx.fillStyle = '#fbfbf8'; poly(ctx, B); ctx.fill(); hatch(ctx, [[-58, 14], [60, 14], [60, 28], [-60, 28]], 'rgba(150,150,170,0.5)', 3, -0.3, 1, 410); pen(ctx, B, '#3a3c4a', 2, 411, true);
    var S = [[-20, -31], [44, -31], [46, 31], [-22, 31]]; ctx.fillStyle = '#7fbf8a'; poly(ctx, S); ctx.fill(); hatch(ctx, S, 'rgba(40,100,60,0.45)', 3.4, 1.0, 1.4, 412); pen(ctx, S, '#2e5a3a', 1.8, 413, true);
    pen(ctx, ringP(12, 0, 10, 10, 10, -1.57, 4.71).map(function (p, k9) { var r9 = k9 % 2 ? 0.45 : 1; return [12 + (p[0] - 12) * r9, (p[1]) * r9]; }), '#f6d24a', 2.2, 414, true);
    txt(ctx, 'ミチ', -40, 2, 15, { col: '#3a3c4a', rot: -0.05 });
    ctx.restore();
    if (t >= HOLE.r0 && t <= HOLE.up) { ctx.save(); ctx.strokeStyle = 'rgba(90,90,110,0.4)'; ctx.lineWidth = 1.4; ctx.lineCap = 'round'; for (i = 0; i < 3; i++) { var yy = gy - 76 - i * 9, sd = i % 2 ? 1 : -1; ctx.beginPath(); ctx.moveTo(x + sd * 70, yy); ctx.quadraticCurveTo(x + sd * 86, yy - 6, x + sd * 96, yy - 2); ctx.stroke(); } ctx.restore(); }
  }
  // ---- 漢字の雨（はじめに ふってくる部首。刷った字が、紙の上に ぱらぱら）
  function drawRads(ctx, sim, SX, clock) {
    var t = sim.stageT(), i; if (t < 8.4 || t > 11.6) return; ctx.save();
    for (i = 0; i < RADS.length; i++) { var t0 = 8.5 + i * 0.16, u = t - t0; if (u < 0) continue; var X = (t0 + (H(i, 1, 500) - 0.4) * 3.2) * SC, x = SX(X), yl = 150 + H(i, 2, 500) * 300, f = Math.min(1, u / 0.7), y = -40 + (yl + 40) * f * f, al = 1 - cl((u - 1.4) / 0.8, 0, 1); if (al <= 0 || x < -40 || x > C.W + 40) continue;
      ctx.save(); ctx.globalAlpha = 0.5 * al; ctx.translate(x, y); ctx.rotate((1 - f) * (H(i, 3, 500) - 0.5) * 4 + (H(i, 4, 500) - 0.5) * 0.4); prt(ctx, RADS[i], 0, 0, 30 + H(i, 5, 500) * 22, { c: '#3a4270' }); ctx.restore();
      if (f >= 1 && u < 0.9) { ctx.save(); ctx.globalAlpha = 0.5 * (1 - (u - 0.7) / 0.2); ctx.strokeStyle = '#3a4270'; ctx.lineWidth = 1.2; for (var k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x - 14 + k * 14, y + 20); ctx.lineTo(x - 20 + k * 20, y + 30); ctx.stroke(); } ctx.restore(); } }
    ctx.restore();
  }
  // ---- 先生のかげ（横から。おだんご頭・めがね・名簿）。目が 点の上にある間は、めがねが光り、点まで 視線
  var shCv = null;
  function mkShadow() {
    if (typeof document === 'undefined') return null; var c = document.createElement('canvas'); c.width = 360; c.height = 640; var x = c.getContext('2d'), i; x.translate(180, 0); x.fillStyle = '#1c2044';
    // おだんご頭・横顔（左を向く）・肩・名簿をかかえた腕。下は、だんだん うすく
    x.beginPath(); x.arc(38, 36, 25, 0, 7); x.fill();
    x.beginPath(); x.moveTo(-4, 28); x.quadraticCurveTo(-46, 30, -50, 72); x.quadraticCurveTo(-52, 82, -63, 93); x.lineTo(-52, 99); x.quadraticCurveTo(-57, 106, -50, 111); x.quadraticCurveTo(-50, 127, -31, 133); x.lineTo(-27, 150);
    x.quadraticCurveTo(-74, 156, -96, 192); x.quadraticCurveTo(-112, 250, -110, 340); x.lineTo(-118, 640); x.lineTo(122, 640); x.lineTo(112, 310); x.quadraticCurveTo(108, 200, 72, 172); x.quadraticCurveTo(38, 160, 27, 150); x.quadraticCurveTo(48, 112, 46, 74); x.quadraticCurveTo(40, 26, -4, 28); x.closePath(); x.fill();
    x.save(); x.translate(-132, 258); x.rotate(-0.22); x.fillRect(-36, -52, 66, 92); x.fillRect(-12, -60, 18, 10); x.restore();
    x.beginPath(); x.moveTo(-92, 206); x.quadraticCurveTo(-140, 262, -116, 306); x.lineTo(-86, 298); x.quadraticCurveTo(-102, 256, -72, 220); x.closePath(); x.fill();
    // 鉛筆の斜線（白くぬいて、手描きの かげに）
    x.globalCompositeOperation = 'destination-out'; x.lineCap = 'round';
    for (i = -60; i < 60; i++) { x.strokeStyle = 'rgba(0,0,0,' + (0.18 + 0.2 * H(i, 1, 610)) + ')'; x.lineWidth = 1 + H(i, 2, 610) * 1.4; x.beginPath(); x.moveTo(i * 7 - 200, -10); x.lineTo(i * 7 + 160, 660); x.stroke(); }
    var g = x.createLinearGradient(0, 360, 0, 640); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.95)'); x.fillStyle = g; x.fillRect(-180, 360, 360, 280);
    x.globalCompositeOperation = 'source-over';
    // ふち（鉛筆で、さっと）
    x.strokeStyle = 'rgba(28,30,64,0.9)'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(-4, 28); x.quadraticCurveTo(-46, 30, -50, 72); x.quadraticCurveTo(-52, 82, -63, 93); x.lineTo(-52, 99); x.quadraticCurveTo(-57, 106, -50, 111); x.quadraticCurveTo(-50, 127, -31, 133); x.stroke();
    x.beginPath(); x.arc(38, 36, 25, -2.6, 1.9); x.stroke();
    return c;
  }
  function drawWatch(ctx, sim, clock) {
    var t = sim.stageT(); if (t < WATCH.t0 || t > WATCH.t1) return; var cx = watchX(t), walk = t < WATCH.in1 || t > WATCH.out0, top = 34 + (walk ? Math.abs(Math.sin(t * 6)) * 6 : Math.sin(t * 1.7) * 2), i;
    if (!shCv) shCv = mkShadow(); if (!shCv) return;
    ctx.save(); ctx.globalAlpha = 0.34; ctx.drawImage(shCv, cx - 180, top); ctx.restore();
    var gz = t >= WATCH.g0 - 0.1 && t <= WATCH.g1 + 0.1, gx = cx - 40, gyy = top + 76;
    // めがね（横から見た つる と レンズ）
    ctx.save(); ctx.strokeStyle = 'rgba(24,26,56,0.75)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(gx, gyy, 9, 7, 0, 0, 7); ctx.moveTo(gx + 9, gyy - 1); ctx.lineTo(gx + 44, gyy - 4); ctx.stroke(); ctx.restore();
    if (gz) {
      var tw = 0.6 + 0.4 * Math.sin(clock * 14); ctx.save(); ctx.fillStyle = 'rgba(255,255,250,' + (0.95 * tw) + ')'; ctx.beginPath(); for (i = 0; i < 8; i++) { var an = i / 8 * 6.2832 + 0.4, rr = i % 2 ? 3 : 12; ctx.lineTo(gx + Math.cos(an) * rr, gyy + Math.sin(an) * rr); } ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(216,64,44,0.55)'; ctx.lineWidth = 1.8; ctx.setLineDash([4, 6]); ctx.lineDashOffset = -clock * 30; ctx.beginPath(); ctx.moveTo(gx - 8, gyy + 6); ctx.lineTo(C.NOW_X - 10, sim.dotY - 6); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
      txt(ctx, TX(L('じーっ', 'stare…')), gx - 74, gyy - 34, 24, { col: '#22264e', halo: 6, rot: -0.1 });
    }
    if (walk) txt(ctx, TX(L('コツ…', 'tap…')), cx + 84, 466 + Math.sin(t * 6) * 4, 18, { col: 'rgba(42,46,88,0.85)', halo: 4 });
  }
  // ---- 赤ペン（採点の嵐）: ペン先が、次の しるしへ とんでいく
  function nibAt(sim, t) { var i, prev = [1100, -60], s9, x9; for (i = 0; i < STORM.length; i++) { s9 = STORM[i]; x9 = C.NOW_X + (s9[1] - t) * SC; if (t < s9[0]) { var t0 = i ? STORM[i - 1][0] + 0.28 : STORM[0][0] - 0.3; return [K.lerp(prev[0], x9, sm((t - t0) / Math.max(0.05, s9[0] - t0))), K.lerp(prev[1], s9[2], sm((t - t0) / Math.max(0.05, s9[0] - t0))), 0]; } if (t < s9[0] + 0.28) return [x9 + Math.sin(t * 50) * 4, s9[2] + Math.cos(t * 50) * 4, 1]; prev = [x9, s9[2]]; } var u = t - STORM[STORM.length - 1][0] - 0.28; return [K.lerp(prev[0], 1150, sm(u / 0.6)), K.lerp(prev[1], -80, sm(u / 0.6)), 0]; }
  function drawRedPen(ctx, sim, clock) {
    var t = sim.stageT(); if (t < STORM[0][0] - 0.4 || t > STORM[STORM.length - 1][0] + 1.5) return; var n = nibAt(sim, t), x = n[0], y = n[1];
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.75);
    ctx.save(); ctx.globalAlpha = 0.18; ctx.fillStyle = '#2a2436'; ctx.fillRect(20, 14, 300, 26); ctx.restore();
    var B = [[18, -13], [300, -15], [300, 15], [18, 13]]; ctx.fillStyle = '#e25a44'; poly(ctx, B); ctx.fill(); hatch(ctx, B, 'rgba(150,30,20,0.4)', 3.2, 1.1, 1.4, 700); pen(ctx, B, '#7a1a10', 2.2, 701, true);
    var Lb = [[90, -13], [170, -14], [170, 14], [90, 13]]; ctx.fillStyle = '#fbf6ec'; poly(ctx, Lb); ctx.fill(); pen(ctx, Lb, '#7a1a10', 1.2, 702, true); txt(ctx, TX(L('あか', 'RED')), 130, 0, 15, { col: RED2 });
    pen(ctx, [[18, -13], [4, -4], [0, 0], [4, 4], [18, 13]], '#3a3c4a', 2, 703); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, 7); ctx.fill();
    pen(ctx, [[200, -16], [280, -16], [280, -24], [210, -24]], '#7a1a10', 2, 704);
    pen(ctx, [[40, -8], [260, -9]], 'rgba(255,255,255,0.75)', 2, 705);
    ctx.restore();
    if (n[2]) { ctx.save(); ctx.strokeStyle = 'rgba(216,64,44,0.6)'; ctx.lineWidth = 2; for (var k = 0; k < 4; k++) { var an = -2.4 + k * 0.5; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * 30, y + Math.sin(an) * 30); ctx.lineTo(x + Math.cos(an) * 46, y + Math.sin(an) * 46); ctx.stroke(); } ctx.restore(); }
  }
  // ---- 壁の時計（のこり ○分）。秒針は、だんだん せかす
  function drawClock(ctx, sim, clock) {
    var t = sim.stageT(); if (t < 0.9) return; var v = visFor(sim), dtc = cl(clock - v.lastC, 0, 0.1); v.lastC = clock;
    var m = minAt(t), iv = K.lerp(0.95, 0.22, Math.pow(cl(t / YAME, 0, 1), 1.4)); if (t < YAME && !sim.ending) v.tick += dtc / iv; var tn = Math.floor(v.tick);
    if (tn !== v.tickN) { if (v.tickN >= 0 && t < YAME) snd(function (A) { A.hit(tn % 2 ? 'tock' : 'tick', 0, t > 31 ? 0.16 : 0.08, 1); }); v.tickN = tn; }
    var cx = 318, cy = 44, r = 27, ann = -1, i; for (i = 0; i < ANN.length; i++) if (t >= ANN[i] && t < ANN[i] + 1.8) ann = i; var pulse = ann >= 0 ? 1 + 0.12 * Math.abs(Math.sin((t - ANN[ann]) * 9)) : 1, al = cl((t - 0.9) / 0.3, 0, 1);
    ctx.save(); ctx.globalAlpha = al; ctx.translate(cx, cy); ctx.scale(pulse, pulse);
    ctx.fillStyle = ann >= 0 ? '#fff0e8' : '#fdfbf3'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); pen(ctx, ringP(0, 0, r, r, 24, 0, 6.2832, 900), '#3a3448', 2.4, 901); pen(ctx, ringP(0, 0, r - 4, r - 4, 22, 0, 6.2832, 902), 'rgba(58,52,72,0.5)', 1, 903);
    for (i = 0; i < 12; i++) { var a = i / 12 * 6.2832, r0 = i % 3 ? r - 8 : r - 11; pen(ctx, [[Math.cos(a) * r0, Math.sin(a) * r0], [Math.cos(a) * (r - 5), Math.sin(a) * (r - 5)]], '#3a3448', i % 3 ? 1 : 1.8, 910 + i); }
    var mm = 20 + (30 - m), ma = mm / 60 * 6.2832 - 1.5708, ha = (10 + mm / 60) / 12 * 6.2832 - 1.5708, sa = (tn % 60) / 60 * 6.2832 - 1.5708;
    pen(ctx, [[0, 0], [Math.cos(ha) * 13, Math.sin(ha) * 13]], '#262838', 3, 930); pen(ctx, [[0, 0], [Math.cos(ma) * 20, Math.sin(ma) * 20]], '#262838', 2.2, 931);
    ctx.strokeStyle = RED; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-Math.cos(sa) * 5, -Math.sin(sa) * 5); ctx.lineTo(Math.cos(sa) * 22, Math.sin(sa) * 22); ctx.stroke(); ctx.fillStyle = '#262838'; ctx.beginPath(); ctx.arc(0, 0, 2.6, 0, 7); ctx.fill();
    ctx.restore();
    var mi = Math.max(0, Math.ceil(m - 1e-6)), lab = t >= YAME ? TX(L('しゅうりょう', 'time\'s up')) : TX(L('のこり ' + mi + '分', mi + ' min left')), hot = mi <= 5 || t >= YAME;
    ctx.save(); ctx.globalAlpha = al; var ls = ann >= 0 ? 24 : 19; txt(ctx, lab, cx + 36, cy + 1, ls, { col: hot || ann >= 0 ? RED2 : '#262838', halo: 6, align: 'left', rot: -0.02 });
    if (ann >= 0) { var as = TX(L('（先生）「のこり ' + [20, 10, 5, 1][ann] + '分です」', 'Teacher: "' + [20, 10, 5, 1][ann] + ' minutes left."')); txt(ctx, as, cx + 36, cy + 30, 15, { col: '#3a3448', halo: 5, align: 'left', alpha: cl((ANN[ann] + 1.8 - t) / 0.4, 0, 1) }); }
    ctx.restore();
  }
  // ---- 問いの紙（上のはし）と、のこり時間の赤い線
  // 正しい箱へ、点から青い点線（答えが見えてから、点が通りすぎるまで。ドクンの金色の合図とまぎれない色）
  function guide(ctx, sim, SX, clock, X, y) {
    var px = SX(sim.penX()), py = sim.dotY, x = SX(X) - 30; if (x < px + 10) return; var a = 0.55 + 0.35 * Math.sin(clock * 8);
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#2f6fd0'; ctx.lineWidth = 2.6; ctx.setLineDash([3, 7]); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px + 14, py); ctx.quadraticCurveTo((px + x) / 2, (py + y) / 2 - 10, x, y); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(x - 11, y - 7); ctx.lineTo(x, y); ctx.lineTo(x - 11, y + 7); ctx.stroke(); ctx.restore();
    txt(ctx, K.T('ここを とおす', 'go through here'), x - 34, y - 26, 16, { col: '#2f6fd0', halo: 6, rot: -0.03, alpha: a });
  }
  function drawGuides(ctx, sim, SX, clock) {
    var pp = sim.pp, t = sim.stageT(), k;
    for (k = 0; k < KQ.length; k++) { var q = KQ[k]; if (!pp.Q[k].done && t >= q.s - KHINT && t < q.s + 0.4) guide(ctx, sim, SX, clock, q.s * SC, (B3[q.ok][0] + B3[q.ok][1]) / 2); }
    for (k = 0; k < GATE.length; k++) { var g = GATE[k]; if (!pp.G[k].done && pp.G[k].open && t < g.s + 0.4) guide(ctx, sim, SX, clock, g.s * SC, (B4[g.ok][0] + B4[g.ok][1]) / 2); }
  }
  // 旅人の「どの箱か」のひとこと（問いが出て 0.9 秒後に一回）
  var SAY9 = { sim: null, d: {} };
  function sayPos(sim) {
    if (SAY9.sim !== sim) { SAY9.sim = sim; SAY9.d = {}; } var t = sim.stageT(), k, L9 = KQ.concat(GATE);
    for (k = 0; k < L9.length; k++) { var q = L9[k]; if (!SAY9.d[k] && t >= q.sh + 0.9 && t < q.s) { SAY9.d[k] = 1; if (K.moves && K.moves.say && q.pos) K.moves.say(sim, TX(q.pos)); } }
  }
  function drawQ(ctx, sim, clock) {
    var t = sim.stageT(), pp = sim.pp, q = null, done = null, i; for (i = 0; i < KQ.length; i++) if (t >= KQ[i].sh && t < KQ[i].s + 0.9) { q = KQ[i]; done = pp.Q[i]; }
    for (i = 0; i < GATE.length; i++) if (t >= GATE[i].sh && t < GATE[i].s + 0.9) { q = GATE[i]; done = pp.G[i]; }
    if (!q) return; var a = cl(Math.min((t - q.sh) / 0.25, (q.s + 0.9 - t) / 0.3), 0, 1), cx = 574, cy = 34, w = 228;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(cx, cy); ctx.rotate(-0.015);
    var P = [[-w / 2, -24], [w / 2, -25], [w / 2 + 2, 24], [-w / 2 - 1, 25]]; ctx.save(); ctx.globalAlpha *= 0.2; ctx.translate(3, 4); ctx.fillStyle = '#2a2436'; poly(ctx, P); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#fcfaf3'; poly(ctx, P); ctx.fill(); pen(ctx, P, '#4a4c58', 1.4, 950, true); ctx.fillStyle = 'rgba(216,64,44,0.85)'; ctx.fillRect(-w / 2, -24, 6, 49);
    prt(ctx, TX(q.q), 4, -2, K.lang === 'en' ? 16 : 18, { c: '#1f2136' });
    if (q.hn && t >= q.sh + 0.45) { var ha = cl((t - q.sh - 0.45) / 0.3, 0, 1); ctx.save(); ctx.globalAlpha *= ha; ctx.translate(-6, 50); ctx.rotate(0.02); var HW = 344, HP = [[-HW / 2, -16], [HW / 2, -17], [HW / 2 + 1, 15], [-HW / 2, 16]]; ctx.fillStyle = 'rgba(255,240,150,0.95)'; poly(ctx, HP); ctx.fill(); pen(ctx, HP, 'rgba(120,96,40,0.6)', 1.1, 955, true); txt(ctx, TX(q.hn), 0, 6, K.lang === 'en' ? 13 : 15, { col: '#c8341f', halo: 0 }); ctx.restore(); }
    var left = cl((q.s - t) / (q.s - q.sh), 0, 1); if (!done.done) { ctx.strokeStyle = left < 0.3 ? RED : 'rgba(216,64,44,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-w / 2 + 12, 17); ctx.lineTo(-w / 2 + 12 + (w - 24) * left, 17); ctx.stroke(); }
    else { var kk = cl((t - q.s) / 0.25, 0, 1); if (done.ok) maru(ctx, w / 2 - 22, 0, 18, 18, 3, 960, kk); else bigX(ctx, w / 2 - 22, 0, 13, 3.4, 961, kk); }
    ctx.restore();
  }
  // ---- 「やめ！」のあとの、赤い点数のはんこ
  function drawStamp(ctx, sim, clock) {
    var t = sim.stageT(), pp = sim.pp, u = t - (YAME + 0.55); if (u < 0 || pp.fin < 0) return; var s = pp.fin, k = cl(u / 0.14, 0, 1), sc = K.lerp(2.3, 1, sm(k)), cx = 812, cy = 214;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.14); ctx.scale(sc, sc); ctx.globalAlpha = k;
    ctx.fillStyle = 'rgba(255,248,240,0.75)'; ctx.beginPath(); ctx.arc(0, 0, 80, 0, 7); ctx.fill();
    pen(ctx, ringP(0, 0, 80, 78, 36, 0, 6.2832, 970), RED, 5, 971); pen(ctx, ringP(0, 0, 70, 68, 34, 0, 6.2832, 972), RED, 2, 973);
    txt(ctx, String(s), -8, -10, 62, { col: RED2, halo: 0 }); txt(ctx, TX(L('点', 'pts')), 46, 4, K.lang === 'en' ? 18 : 24, { col: RED2, halo: 0 });
    pen(ctx, [[-50, 22], [34, 20]], RED, 2.6, 974); pen(ctx, [[-46, 29], [30, 27]], RED, 2, 975);
    if (s >= 80) petals(ctx, 0, 0, 100, 3, 976);
    txt(ctx, s >= 90 ? TX(L('たいへん よく できました', 'Excellent!')) : s >= 70 ? TX(L('よく がんばりました', 'Well done')) : TX(L('もう すこし！', 'Almost!')), 0, s >= 80 ? 122 : 100, 17, { col: RED2, halo: 6, rot: 0.04 });
    ctx.restore();
    if (u < 0.3) { ctx.save(); ctx.globalAlpha = 1 - u / 0.3; ctx.strokeStyle = RED; ctx.lineWidth = 3; for (var i = 0; i < 12; i++) { var an = i / 12 * 6.2832; ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * 96, cy + Math.sin(an) * 96); ctx.lineTo(cx + Math.cos(an) * (110 + 80 * u), cy + Math.sin(an) * (110 + 80 * u)); ctx.stroke(); } ctx.restore(); }
  }
  function drawPops(ctx, sim) {
    var v = visFor(sim), i; for (i = v.pops.length - 1; i >= 0; i--) { var p = v.pops[i], u = (sim.tReal - p.t0) / p.dur; if (u > 1 || u < 0) { v.pops.splice(i, 1); continue; } var a = u < 0.12 ? u / 0.12 : 1 - cl((u - 0.7) / 0.3, 0, 1), sc = u < 0.1 ? 1.5 - 0.5 * (u / 0.1) : 1;
      ctx.save(); ctx.translate(cl(p.x, 90, C.W - 90), cl(p.y, 76, C.H - 30) - 26 * u); ctx.scale(sc, sc); txt(ctx, p.s, 0, 0, p.size, { col: p.col, halo: 6, rot: p.rot, alpha: a }); ctx.restore(); }
  }

  // ---- 道の上の物: 林 → 森（みどりの刷り字）、頭の高さの「＝」
  var glyphC = {};
  function glyphCv(ch, size, sx) {
    var key = ch + '_' + size + '_' + sx; if (glyphC[key]) return glyphC[key]; if (typeof document === 'undefined') return null;
    var w = Math.ceil(size * sx * 1.15 + 18), h = Math.ceil(size * 1.12 + 18), c = document.createElement('canvas'), i; c.width = w * 2; c.height = h * 2; var x = c.getContext('2d'); x.scale(2, 2); x.translate(w / 2, h - 9); x.scale(sx, 1);
    x.font = 'bold ' + size + 'px ' + SERIF; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
    x.fillStyle = '#9ccf84'; x.fillText(ch, 0, 0);
    x.save(); x.globalCompositeOperation = 'source-atop'; x.lineCap = 'round';
    for (i = -60; i < 60; i++) { x.strokeStyle = 'rgba(46,112,50,' + (0.45 + 0.3 * H(i, 1, size)) + ')'; x.lineWidth = 1.3 + H(i, 2, size) * 1.1; x.beginPath(); x.moveTo(i * 3.4, -size * 1.1); x.lineTo(i * 3.4 - size * 0.7, 12); x.stroke(); }
    for (i = -30; i < 30; i++) { x.strokeStyle = 'rgba(200,236,150,0.5)'; x.lineWidth = 1; x.beginPath(); x.moveTo(i * 6 - size, -size * 0.9); x.lineTo(i * 6 + size * 0.3, 8); x.stroke(); }
    x.restore();
    x.save(); x.globalCompositeOperation = 'destination-over'; x.strokeStyle = 'rgba(252,249,240,0.96)'; x.lineWidth = 7; x.strokeText(ch, 0, 0); x.restore();
    x.strokeStyle = 'rgba(28,72,34,0.9)'; x.lineWidth = 1.2; x.strokeText(ch, 0.6, 0.4); x.globalAlpha = 0.45; x.strokeText(ch, -0.8, -0.6);
    glyphC[key] = { c: c, w: w, h: h }; return glyphC[key];
  }
  function kanGlyph(ctx, ch, size, sx, seed) {
    var g = glyphCv(ch, size, sx); if (!g) return; ctx.drawImage(g.c, -g.w / 2, -(g.h - 9), g.w, g.h);
  }
  var kinds = {
    p14xxx: function (ctx, o, sim, t, i) { if (t < o.fall) return; drawXs(ctx, o); if (t - o.fall < 0.3) { ctx.save(); ctx.globalAlpha = 1 - (t - o.fall) / 0.3; ctx.strokeStyle = '#7a3a30'; ctx.lineWidth = 1.4; for (var k = 0; k < 7; k++) { var an = -Math.PI + k * 0.52; ctx.beginPath(); ctx.moveTo(Math.cos(an) * 30, Math.sin(an) * 5); ctx.lineTo(Math.cos(an) * 50, Math.sin(an) * 12 - 4); ctx.stroke(); } ctx.restore(); } },
    p14kan: function (ctx, o, sim, t, i) {
      var pp = sim.pp, k; if (pp.kanSt !== 1 || pp.kanFly < 0 || t < pp.kanFly) return;
      // 正解の箱（林）から、ハートの先の道へ とんでくる
      if (t < KAN.land) { var u = cl((t - pp.kanFly) / Math.max(0.05, KAN.land - pp.kanFly), 0, 1), bx = KQ[0].s * SC - o.X, by = mid(B3[KQ[0].ok]) + 25 - baseY(sim, o.X), e = sm(u);
        ctx.save(); ctx.globalAlpha = 0.3 * u; ctx.fillStyle = '#2a3a2a'; ctx.beginPath(); ctx.ellipse(0, 0, 30 * u, 5 * u, 0, 0, 7); ctx.fill(); ctx.restore();
        ctx.save(); ctx.strokeStyle = 'rgba(46,112,50,0.45)'; ctx.lineWidth = 1.6; ctx.setLineDash([3, 6]); ctx.beginPath(); for (k = 0; k <= 10; k++) { var v = k / 10 * u, ev = sm(v), xx = bx * (1 - ev), yy = by * (1 - ev) - Math.sin(v * Math.PI) * 130 - 25; if (k) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); } ctx.stroke(); ctx.restore();
        ctx.save(); ctx.translate(bx * (1 - e), by * (1 - e) - Math.sin(u * Math.PI) * 130); ctx.rotate((1 - u) * -0.6); kanGlyph(ctx, '林', 50, 1, 1); ctx.restore(); return; }
      var mori = t >= KAN.up, since = t - KAN.land;
      if (!mori) { var sq = since < 0.2 ? 1 + 0.25 * (1 - since / 0.2) : 1; ctx.save(); ctx.scale(sq, 2 - sq); kanGlyph(ctx, '林', 50, 1, 1); ctx.restore();
        var lead2 = KAN.up - t; if (lead2 < 0.7) { ctx.save(); ctx.globalAlpha = 0.3 * (1 - lead2 / 0.7); ctx.fillStyle = '#2a3a2a'; ctx.beginPath(); ctx.ellipse(0, -36, 22, 4, 0, 0, 7); ctx.fill(); ctx.restore(); if (lead2 < 0.4) { ctx.save(); ctx.translate(0, -40 - 460 * (lead2 / 0.4) * (lead2 / 0.4)); kanGlyph(ctx, '木', 44, 1, 2); ctx.restore(); } } }
      else { var su = t - KAN.up, sq2 = su < 0.25 ? 1 + 0.3 * (1 - su / 0.25) : 1; ctx.save(); ctx.scale(sq2, 2 - sq2); kanGlyph(ctx, '森', 86, 0.74, 3); ctx.restore();
        // 葉っぱ（色鉛筆の点）
        ctx.save(); for (k = 0; k < 7; k++) { ctx.fillStyle = k % 2 ? 'rgba(120,180,90,0.8)' : 'rgba(90,150,70,0.8)'; ctx.beginPath(); ctx.ellipse(-24 + H(k, 1, 33) * 48, -70 - H(k, 2, 33) * 12, 4, 2.6, H(k, 3, 33) * 3, 0, 7); ctx.fill(); } ctx.restore();
        if (su < 0.5) { ctx.save(); ctx.globalAlpha = 1 - su / 0.5; ctx.strokeStyle = '#3a5a30'; ctx.lineWidth = 1.6; for (k = 0; k < 6; k++) { var an = -Math.PI + k * 0.63; ctx.beginPath(); ctx.moveTo(Math.cos(an) * 40, -2 + Math.sin(an) * 10); ctx.lineTo(Math.cos(an) * (58 + su * 60), -4 + Math.sin(an) * (16 + su * 30)); ctx.stroke(); } ctx.restore(); } }
    },
    p14eq: function (ctx, o, sim, t, i) {
      var cy = -(o.alt + o.h / 2), k, Mx = EQ.M * SC, mv = o.X < Mx + 755 && o.X > Mx - 600; ctx.save(); ctx.translate(0, cy + Math.sin(t * 9) * 1.5);
      if (mv) { ctx.strokeStyle = 'rgba(60,70,120,0.45)'; ctx.lineWidth = 1.4; ctx.lineCap = 'round'; for (k = 0; k < 3; k++) { var L0 = 16 + 16 * H(k, Math.floor(t * 12), 41); ctx.beginPath(); ctx.moveTo(26, -8 + k * 8); ctx.lineTo(26 + L0, -8 + k * 8); ctx.stroke(); } }
      var A = [[-24, -9], [22, -10], [23, -3], [-24, -2]], B = [[-24, 3], [23, 2], [22, 9], [-24, 10]]; ctx.fillStyle = '#2c3566'; poly(ctx, A); ctx.fill(); poly(ctx, B); ctx.fill(); pen(ctx, A, '#151a3a', 1.4, 42, true); pen(ctx, B, '#151a3a', 1.4, 43, true);
      ctx.fillStyle = '#fbf8ee'; ctx.beginPath(); ctx.arc(-14, -6, 2.4, 0, 7); ctx.arc(-6, -6, 2.4, 0, 7); ctx.fill(); pen(ctx, [[-18, -14], [-11, -11]], '#151a3a', 1.8, 44); pen(ctx, [[-2, -14], [-9, -11]], '#151a3a', 1.8, 45);
      ctx.restore();
      if (mv && sim.T.X < sim.obsX(o)) { var dx = sim.obsX(o) - sim.T.X; if (dx < 300) txt(ctx, TX(L('くぐるよ！', 'duck under!')), 0, cy - 26, 15, { col: BLUE, halo: 5, alpha: cl((300 - dx) / 60, 0, 1) }); }
    }
  };

  // ---- ハートより先（線がまだない所）の 道の上の物: いまの点の高さに 置いて見せる（帯の 点線の影と同じ所）。線が来たら ch2fx が 道の上に描く
  function drawX(ctx, w, h) { var s9 = w * 0.62; ctx.save(); ctx.strokeStyle = '#d8402c'; ctx.lineCap = 'round'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-s9, -h); ctx.quadraticCurveTo(2, -h / 2, s9, 0); ctx.moveTo(s9, -h); ctx.quadraticCurveTo(-2, -h / 2, -s9, 0); ctx.stroke(); ctx.globalAlpha *= 0.45; ctx.lineWidth = 2.6; ctx.stroke(); ctx.restore(); }
  function drawXs(ctx, o) { if (o.kind !== 'p14xxx') { drawX(ctx, o.w, o.h); return; } for (var q = -1; q <= 1; q++) { ctx.save(); ctx.translate(q * 19.6, 0); ctx.rotate(q * 0.06); drawX(ctx, 34, o.h - Math.abs(q) * 3); ctx.restore(); } }
  function drawAhead(ctx, sim, SX, clock) {
    var pp = sim.pp, t = sim.stageT(), i, o, x, y0 = sim.dotY + 4, list = pp.xs.concat(pp.trio), k;
    for (i = 0; i < list.length; i++) { o = sim.obs[list[i]]; x = SX(o.X); if (x < C.NOW_X - 40 || x > C.W + 60 || sim.trailAt(o.X) != null || o.hit) continue; var lead = o.fall - t; if (lead > 0.9) continue;
      ctx.save(); ctx.translate(x, y0);
      if (lead > 0) { var shd = 1 - lead / 0.9; ctx.save(); ctx.globalAlpha = 0.28 * shd; ctx.fillStyle = '#3a2a30'; ctx.beginPath(); ctx.ellipse(0, 0, o.w * 0.6 * shd, 5 * shd, 0, 0, 7); ctx.fill(); ctx.restore(); if (lead < 0.35) { ctx.translate(0, -520 * (lead / 0.35) * (lead / 0.35)); drawXs(ctx, o); } }
      else { drawXs(ctx, o); if (-lead < 0.3) { var ia = 1 + lead / 0.3; ctx.save(); ctx.globalAlpha = ia; ctx.strokeStyle = '#7a3a30'; ctx.lineWidth = 1.4; for (k = 0; k < 5; k++) { var an = -Math.PI + k * 0.78; ctx.beginPath(); ctx.moveTo(Math.cos(an) * 8, Math.sin(an) * 4); ctx.lineTo(Math.cos(an) * 22, Math.sin(an) * 10 - 4); ctx.stroke(); } ctx.restore(); txt(ctx, TX(L('ザクッ', 'THUNK')), 24, -o.h - 14, 15, { col: RED2, halo: 5, alpha: ia }); } }
      ctx.restore(); }
    if (pp.kan >= 0 && pp.kanSt === 1) { o = sim.obs[pp.kan]; x = SX(o.X); if (x > -80 && x < C.W + 80 && sim.trailAt(o.X) == null) { ctx.save(); ctx.translate(x, baseY(sim, o.X)); kinds.p14kan(ctx, o, sim, t, pp.kan); ctx.restore(); } }
    if (pp.eq >= 0) { o = sim.obs[pp.eq]; x = SX(o.X); if (x > C.NOW_X - 40 && x < C.W + 60 && sim.trailAt(o.X) == null) { ctx.save(); ctx.translate(x, y0); kinds.p14eq(ctx, o, sim, t, pp.eq); ctx.restore(); } }
    // 問6 が 正解の時の ○（はずむ台）: 赤ペンで、ぐるっと 書かれる（線が来たら ch2fx の ○ と 重なる）
    if (pp.pad >= 0 && sim.bounce[pp.pad]) { var bo = sim.bounce[pp.pad], bx = SX(bo.X), kk = cl((t - pp.sixT - 0.15) / 0.35, 0, 1); if (bx > -60 && bx < C.W + 60 && kk > 0) { var by = sim.trailAt(bo.X), ahead = by == null; if (ahead) by = y0;
        if (ahead) maru(ctx, bx, by - 2, bo.w / 2, 9, 3, 990, kk); if (t - pp.sixT < 2.4 && sim.T.X < bo.X) txt(ctx, TX(L('○で はねる', '○ bounces')), bx, by - 30, 15, { col: RED2, halo: 5, alpha: kk }); } }
  }
  // ---- やぶれた答案（まちがえた所）: 紙が たてに さけて、下の 机の木目が 見える
  function drawTears(ctx, sim, SX, clock) {
    var pp = sim.pp, t = sim.stageT(), i, k; for (i = 0; i < pp.tears.length; i++) { var ho = sim.holes[pp.tears[i]]; if (!ho) continue; var xa = SX(ho[0]), xb = SX(ho[1]); if (xb < -40 || xa > C.W + 40) continue;
      var op = sm(cl((t - (pp.tearT[i] || 0)) / 0.3, 0, 1)), gy = sim.trailAt(ho[0] - 6); if (gy == null || gy === Infinity) gy = sim.dotY + 4;
      var cx = (xa + xb) / 2, hw = (xb - xa) / 2 + 6, yB = C.BOT + 8, yT = Math.max(C.TOP + 10, gy - 150), yTop = yB - (yB - yT) * op, n = 18, L9 = [], R9 = [], seed = 470 + i * 7;
      for (k = 0; k <= n; k++) { var f = k / n, yy = yTop + (yB - yTop) * f, w9 = hw * (0.3 + 0.7 * Math.pow(f, 0.7)) * op, bend = Math.sin(f * 2.6 + seed) * 7; L9.push([cx - w9 + bend + (H(k, 1, seed) - 0.5) * 15, yy + (H(k, 6, seed) - 0.5) * 6]); R9.push([cx + w9 + bend + (H(k, 2, seed) - 0.5) * 15, yy + (H(k, 7, seed) - 0.5) * 6]); }
      L9[0][1] -= 4; R9[0][1] += 6;
      var P = L9.concat(R9.slice().reverse());
      ctx.save(); ctx.fillStyle = '#7a5a3c'; poly(ctx, P); ctx.fill(); ctx.clip();
      ctx.strokeStyle = 'rgba(176,132,88,0.6)'; ctx.lineWidth = 1.3; for (k = 0; k < 7; k++) { var gx = cx - hw + (k + 0.5) * hw * 2 / 7; ctx.beginPath(); ctx.moveTo(gx, yTop); ctx.quadraticCurveTo(gx + (H(k, 3, seed) - 0.5) * 16, (yTop + yB) / 2, gx + (H(k, 4, seed) - 0.5) * 10, yB); ctx.stroke(); }
      ctx.fillStyle = 'rgba(30,18,8,0.4)'; ctx.beginPath(); ctx.moveTo(L9[0][0], L9[0][1]); for (k = 1; k <= n; k++) ctx.lineTo(L9[k][0] + 14, L9[k][1]); for (k = n; k >= 0; k--) ctx.lineTo(L9[k][0], L9[k][1]); ctx.fill(); ctx.restore();
      // さけた ふち: 白い けば と、鉛筆の 二度がき
      ctx.save(); ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(252,249,240,0.97)'; ctx.lineWidth = 4; [L9, R9].forEach(function (E) { ctx.beginPath(); E.forEach(function (q, m) { if (m) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.stroke(); }); ctx.lineWidth = 1.2; ctx.lineCap = 'round'; for (k = 1; k < n; k++) { var a9 = L9[k], b9 = R9[k], d9 = 3 + H(k, 5, seed) * 4; ctx.beginPath(); ctx.moveTo(a9[0], a9[1]); ctx.lineTo(a9[0] + d9, a9[1] + 2); ctx.moveTo(b9[0], b9[1]); ctx.lineTo(b9[0] - d9, b9[1] + 2); ctx.stroke(); } ctx.restore();
      pen(ctx, L9, 'rgba(60,56,70,0.85)', 1.5, seed + 1); pen(ctx, R9, 'rgba(60,56,70,0.85)', 1.5, seed + 2);
      // めくれた 紙の かど（二つ）
      if (op > 0.6) { ctx.save(); ctx.globalAlpha = (op - 0.6) / 0.4; [[L9[Math.round(n * 0.7)], -1], [R9[Math.round(n * 0.45)], 1]].forEach(function (q) { var p0 = q[0], s9 = q[1], F = [[p0[0], p0[1] - 10], [p0[0] - s9 * 16, p0[1] + 2], [p0[0], p0[1] + 12]]; ctx.fillStyle = '#efe9da'; poly(ctx, F); ctx.fill(); pen(ctx, F, 'rgba(90,86,100,0.7)', 1.1, seed + 5, true); }); ctx.restore(); }
    }
  }
  function line(ctx, sim, SX, clock) { if (!sim.pp.F) return; drawMark(ctx, sim, SX, clock); drawKQ(ctx, sim, SX, clock); drawStormMarks(ctx, sim, SX, clock); drawForms(ctx, sim, SX, clock); drawAhead(ctx, sim, SX, clock); }
  function back(ctx, sim, SX, clock) { if (!sim.pp.F) return; drawRads(ctx, sim, SX, clock); drawTears(ctx, sim, SX, clock); drawEraser(ctx, sim, SX, clock); }
  function front(ctx, sim, SX, clock) { if (!sim.pp.F) return; sayPos(sim); drawGuides(ctx, sim, SX, clock); drawWatch(ctx, sim, clock); drawRedPen(ctx, sim, clock); drawClock(ctx, sim, clock); drawQ(ctx, sim, clock); drawStamp(ctx, sim, clock); drawPops(ctx, sim); }

  function onEvent(e, sim, S) {
    var ty = e.type, x = C.NOW_X + (e.X || 0) - sim.penX(), M = K.moves, t = sim.stageT();
    switch (ty) {
      case 'hajime': snd(function (A) { A.sx('flip', { v: 0.45 }); A.hit('tri', 0.08, 0.3, 1.1); }); break;
      case 'tenkai': snd(function (A) { A.sx('card', { v: 0.35 }); A.sx('swish', { at: 0.05, v: 0.25, rate: 1.3 }); }); break;
      case 'p14mori': snd(function (A) { A.sx('thudL', { v: 0.5, rate: 0.85 }); }); if (S) S.shake = 0.5; if (M && M.say) M.say(sim, TX(L('もう いっぽん！ もりに なった！', 'One more tree! Now it is a forest!'))); break;
      case 'p14pad': pop(sim, TX(L('せいかいの ○！ はずむよ', 'A correct ○! It bounces')), Math.min(x, 760), 150, 1.6, RED2, 22, -0.05); snd(function (A) { A.sx('stroke', { v: 0.3, d: 0.3 }); A.hit('glock', 0.1, 0.3, 1.5); }); if (M && M.say) M.say(sim, TX(L('まるだ！ ドクン しなくて いいよ！', 'A ○! No need to thump!'))); break;
      case 'p14trio': pop(sim, TX(L('×××！', '×××!')), x, 150, 1.4, RED2, 30, 0.06); snd(function (A) { A.sx('stamp', { v: 0.4 }); A.sx('stamp', { at: 0.12, v: 0.4 }); A.sx('stamp', { at: 0.24, v: 0.4 }); }); if (M && M.say) M.say(sim, TX(L('ばつが みっつ！ ドクン ２かい！', 'Three ×s! Thump twice!'))); break;
      case 'mimawari': snd(function (A) { for (var k = 0; k < 6; k++) A.sx('thudS', { at: k * 0.5, v: 0.12, rate: 0.62 }); }); break;
      case 'keshi': break;
      case 'saiten': snd(function (A) { A.sx('stroke', { v: 0.3 }); }); break;
      case 'yame': snd(function (A) { A.hit('tri', 0, 0.35, 0.9); A.sx('stamp', { at: 0.55, v: 0.7 }); }); if (M && M.cue) M.cue('banzai', 1.2); break;
      case 'p14form': snd(function (A) { A.sx('peel', { v: 0.28, rate: 1.2 }); }); if (e.a && e.a.k === 0 && M && M.say) M.say(sim, TX(L('すうしきが、にらんでる！', 'The formulas are glaring at me!'))); break;
      case 'p14lock': snd(function (A) { A.sx('click', { v: 0.35 }); }); break;
      case 'p14split': snd(function (A) { A.sx('tear', { v: 0.3, rate: 1.3 }); }); break;
      case 'p14open': snd(function (A) { A.sx('card', { v: 0.3, rate: 1.2 }); }); break;
      case 'p14dodge': if (e.a && e.a.k !== 9 && e.a.k % 2 === 0) pop(sim, TX(L('おぼえてろ〜', 'You will pay for this~')), C.NOW_X + (e.X - sim.penX()) - 30, e.y - 40, 1.2, '#2f4f9a', 17, -0.1); else if (e.a && e.a.k === 9) pop(sim, TX(L('ぜんぶ よけた！', 'Dodged them all!')), C.NOW_X - 60, e.y - 50, 1.2, RED2, 22, -0.06); break;
      case 'p14tear': pop(sim, TX(L('ビリッ！', 'RIP!')), Math.min(x, 800), 150, 1.3, RED2, 34, 0.1); if (M && M.say) M.say(sim, TX(L('やぶれた！ てまえで ドクン ２かい！', 'It tore! Thump twice before it!'))); snd(function (A) { A.sx('tear', { v: 0.5 }); }); if (S) S.shake = 0.4; break;
      case 'p14kanji': if (e.a.ok) { pop(sim, TX(L('せいかい！', 'Correct!')), C.NOW_X - 10, e.y - 46, 1.1, RED2, 24, -0.08); snd(function (A) { A.hit('glock', 0, 0.3, 1.2); A.sx('stamp', { v: 0.3 }); }); if (S) S.burst(e.X, e.y, 10, { col: '#d8402c', kind: 'pstar', sp: 0.9, g: 30, life: 1 }); } else pop(sim, TX(L('ちがう！', 'Wrong!')), C.NOW_X - 10, e.y - 46, 1.1, '#3a3448', 22, 0.06); break;
      case 'p14mei': if (S) { S.burst(e.X, e.y, 24, { col: '#ffe27a', kind: 'pstar', sp: 1.4, g: -10, life: 1.4 }); } break;
      case 'p14gate': if (e.a.ok) snd(function (A) { A.hit('glock', 0, 0.28, 1.35); }); break;
      case 'p14mark': if (e.a.ok) snd(function (A) { A.sx('stroke', { v: 0.22, d: 0.16 }); A.hit('glock', 0.02, 0.12, 1.6 + 0.06 * e.a.k); }); break;
      case 'p14maru': snd(function (A) { A.hit('glock', 0, 0.26, 1.5); }); if (S) S.burst(e.X, e.y, 8, { col: '#d8402c', kind: 'leaf', sp: 0.7, g: 20 }); break;
      case 'p14write': snd(function (A) { A.sx('stroke', { v: 0.22, d: 0.3, rate: 1.2 }); }); break;
      case 'p14caught': pop(sim, TX(L('こら！ よそ見しない！', 'Hey! Eyes on your own paper!')), 610, 210, 1.7, RED2, 30, -0.06); if (S) S.shake = 0.6; snd(function (A) { A.sx('ruler', { v: 0.4 }); }); if (M && M.say) M.say(sim, TX(L('ひっ！', 'Eek!'))); break;
      case 'p14safe': if (M && M.say) M.say(sim, TX(L('ふう……', 'Phew…'))); break;
      case 'p14eraser': snd(function (A) { A.sx('whooshS', { v: 0.2, rate: 0.8 }); }); break;
      case 'p14rub': snd(function (A) { A.sx('erase', { v: 0.5 }); A.sx('erase', { at: 0.3, v: 0.45, rate: 1.1 }); }); if (S) S.shake = 0.3; if (M && M.say) M.say(sim, TX(L('けしごむが、さきを けしてる！', 'The eraser is erasing ahead!'))); break;
      case 'beat': if (t >= WATCH.g0 - 0.3 && t <= WATCH.g1 + 0.2 && vis.heard < 2) { vis.heard++; pop(sim, TX(L('（ドクン……きこえた？）', '(thump… did she hear?)')), C.NOW_X - 250, 250, 1.6, '#3a3448', 18, -0.04); } break;
      case 'clear': break;
      default: break;
    }
    void x;
  }

  K.CH2P['14'] = { init: init, step: step, zones: zones, kinds: kinds, back: back, line: line, front: front, onEvent: onEvent };

  // 見せ場の擬音（予告 → 登場の型は showtime.js）
  if (K.show && K.show.HIT) { var HIT = K.show.HIT; HIT.hajime = ['はじめ！', 'BEGIN!']; HIT.tenkai = ['てんかい！', 'EXPAND!']; HIT.p14mori = ['もりっ！', 'FOREST!']; HIT.mimawari = ['コツ…　コツ…', 'TAP… TAP…']; HIT.keshi = ['ゴシゴシッ！', 'SCRUB SCRUB!']; HIT.saiten = ['シャッ シャッ！', 'SWISH SWISH!']; HIT.yame = ['やめ！', 'PENCILS DOWN!']; HIT.p14mei = ['あかるい！', 'BRIGHT!']; }

  // ==================== 5) 景色の描き足し（答案用紙に、色と なつかしさ） ====================
  if (K.THEMES && K.THEMES.test && K.wc && K.THEMES.test !== K.THEMES.note) {
    var TH = K.THEMES.test, wc = K.wc, far0 = TH.far, mid0 = TH.mid, near0 = TH.near;
    // 手描きの道具（rng q でぶれる）
    var qp = function (c, pts, q, o) { var n = o.n || 2, k, i; c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; if (o.mul) c.globalCompositeOperation = 'multiply'; for (k = 0; k < n; k++) { c.strokeStyle = wc.rgba(o.c || '#4a4c58', (o.a == null ? 0.6 : o.a) * (k ? 0.5 : 1)); c.lineWidth = (o.w || 1) * (k ? 0.7 : 1); c.beginPath(); for (i = 0; i < pts.length; i++) { var px = pts[i][0] + (q() - 0.5) * (o.j == null ? 0.9 : o.j), py = pts[i][1] + (q() - 0.5) * (o.j == null ? 0.9 : o.j); if (i) c.lineTo(px, py); else c.moveTo(px, py); } if (o.close) c.closePath(); c.stroke(); } c.restore(); };
    var qh = function (c, P, q, o) { var i, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; P.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }); var ang = o.ang == null ? -0.9 : o.ang, ca = Math.cos(ang), sa = Math.sin(ang), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 2, d;
      c.save(); if (o.mul) c.globalCompositeOperation = 'multiply'; c.beginPath(); c.moveTo(P[0][0], P[0][1]); for (i = 1; i < P.length; i++) c.lineTo(P[i][0], P[i][1]); c.closePath(); c.clip(); c.lineCap = 'round';
      for (d = -R; d <= R; d += (o.gap || 2.6) * (0.8 + 0.4 * q())) { var px = cx - sa * d, py = cy + ca * d; c.strokeStyle = wc.rgba(o.c, (o.a == null ? 0.35 : o.a) * (0.65 + 0.5 * q())); c.lineWidth = (o.w || 1.6) * (0.8 + 0.4 * q()); c.beginPath(); c.moveTo(px - ca * R, py - sa * R); c.lineTo(px + ca * R + (q() - 0.5) * 1.4, py + sa * R + (q() - 0.5) * 1.4); c.stroke(); } c.restore(); };
    var qf = function (c, P, col) { c.fillStyle = col; c.beginPath(); c.moveTo(P[0][0], P[0][1]); for (var i = 1; i < P.length; i++) c.lineTo(P[i][0], P[i][1]); c.closePath(); c.fill(); };
    var rc = function (x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; };
    var rg = function (cx, cy, rx, ry, n, a0, a1) { return ringP(cx, cy, rx, ry, n, a0, a1); };
    var rot = function (P, a, ox, oy) { var ca = Math.cos(a), sa = Math.sin(a); return P.map(function (p) { var x = p[0] - ox, y = p[1] - oy; return [ox + x * ca - y * sa, oy + x * sa + y * ca]; }); };
    // 蛍光ペン（まっすぐ、はしが四角い。かさなると こくなる）
    var marker = function (c, x0, y0, x1, y1, col, q) { c.save(); c.globalCompositeOperation = 'multiply'; c.lineCap = 'butt'; for (var k = 0; k < 2; k++) { c.strokeStyle = wc.rgba(col, k ? 0.18 : 0.34); c.lineWidth = k ? 6 : 12; c.beginPath(); c.moveTo(x0 + (q() - 0.5) * 3, y0 + (q() - 0.5) * 1.6 + k * 2); c.lineTo((x0 + x1) / 2, (y0 + y1) / 2 + (q() - 0.5) * 1.4); c.lineTo(x1 + (q() - 0.5) * 3, y1 + (q() - 0.5) * 1.6 + k * 2); c.stroke(); } c.restore(); };
    var heart = function (c, cx, cy, s, q, col, fill) { var P = [], i; for (i = 0; i <= 24; i++) { var a = i / 24 * 6.2832, hx = 16 * Math.pow(Math.sin(a), 3), hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)); P.push([cx + hx * s / 16, cy + hy * s / 16]); } if (fill) qh(c, P, q, { c: fill, a: 0.5, gap: 1.8, w: 1.4 }); qp(c, P, q, { c: col, a: 0.75, w: 1.2, n: 2 }); };
    var star5 = function (cx, cy, R) { var P = [], i; for (i = 0; i <= 10; i++) { var a = -1.5708 + i * 0.6283, r = i % 2 ? R * 0.45 : R; P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return P; };
    var farMore = function (x, W) {
      // 1) 蛍光ペン: 問いの文に、黄・ピンク・みどり
      [['#f3dc2c', 0], ['#f58bb8', 2], ['#8fdc6c', 4]].forEach(function (m, k) { wc.put(x, W, 164 + 256 * m[1] + 80, 100, 600 + k, function (c, q) { marker(c, -84, 111, 74, 110, m[0], q); }); });
      wc.put(x, W, 1032, 60, 610, function (c, q) { marker(c, -40, 252, 30, 251, '#7fd0f0', q); marker(c, -40, 292, 18, 292, '#f3dc2c', q); });
      // 2) 先生の コーヒーカップの輪じみ
      wc.put(x, W, 640, 60, 611, function (c, q) { var k; for (k = 0; k < 2; k++) qp(c, rg(0, 190, 36 - k * 3, 33 - k * 3, 40, 0.3 + k, 5.6 + k), q, { c: '#a0703c', a: k ? 0.16 : 0.24, w: k ? 1.2 : 3, n: 1, j: 0.6 }); qh(c, [[30, 200], [44, 214], [40, 226], [28, 212]], q, { c: '#b08050', a: 0.18, gap: 1.6, w: 1.2 }); });
      // 3) 「たいへん よく できました」の さくらの はんこ（むらさき）
      wc.put(x, W, 1180, 60, 612, function (c, q) { var P = [], i; for (i = 0; i <= 100; i++) { var a = i / 100 * 6.2832 - 1.5708, r = 30 * (0.78 + 0.22 * Math.abs(Math.cos(a * 2.5))) - (Math.abs(Math.sin(a * 2.5)) < 0.12 ? 4 : 0); P.push([Math.cos(a) * r, 186 + Math.sin(a) * r]); } qp(c, P, q, { c: '#8a54b4', a: 0.6, w: 2, n: 2, j: 1.2 }); qp(c, rg(0, 186, 17, 17, 24), q, { c: '#8a54b4', a: 0.45, w: 1.2, n: 1 }); for (i = 0; i < 3; i++) qp(c, [[-11 + q() * 3, 180 + i * 6], [11 - q() * 3, 180 + i * 6 + (q() - 0.5) * 2]], q, { c: '#8a54b4', a: 0.5, w: 1.6, n: 1 }); });
      // 4) ボールペンの落書き（ねこ・星・ハート・ロケット）
      wc.put(x, W, 80, 40, 613, function (c, q) { var B = '#3552a8'; qp(c, rg(0, 476, 13, 11, 18), q, { c: B, a: 0.7, w: 1.2 }); qp(c, [[-11, 470], [-9, 458], [-3, 466]], q, { c: B, a: 0.7, w: 1.2 }); qp(c, [[11, 470], [9, 458], [3, 466]], q, { c: B, a: 0.7, w: 1.2 }); c.fillStyle = wc.rgba(B, 0.75); c.beginPath(); c.arc(-4, 474, 1.4, 0, 7); c.arc(4, 474, 1.4, 0, 7); c.fill(); qp(c, [[-2, 480], [0, 482], [2, 480]], q, { c: B, a: 0.7, w: 1 }); [[-14, 478, -24, 476], [-14, 481, -24, 483], [14, 478, 24, 476], [14, 481, 24, 483]].forEach(function (w) { qp(c, [[w[0], w[1]], [w[2], w[3]]], q, { c: B, a: 0.6, w: 0.9, n: 1 }); }); });
      wc.put(x, W, 400, 30, 614, function (c, q) { var P = star5(0, 82, 11); qh(c, P, q, { c: '#f2c84a', a: 0.55, gap: 1.8, w: 1.4 }); qp(c, P, q, { c: '#3552a8', a: 0.7, w: 1.1 }); });
      wc.put(x, W, 1110, 30, 615, function (c, q) { heart(c, 0, 84, 9, q, '#d8405c', '#f58bb8'); });
      wc.put(x, W, 236, 40, 616, function (c, q) { var B = '#3552a8'; qp(c, [[-8, 200], [0, 176], [8, 200], [-8, 200]], q, { c: B, a: 0.7, w: 1.2 }); qp(c, rg(0, 190, 3, 3, 8), q, { c: B, a: 0.6, w: 1 }); qp(c, [[-8, 200], [-13, 207], [-6, 203]], q, { c: B, a: 0.6, w: 1 }); qp(c, [[8, 200], [13, 207], [6, 203]], q, { c: B, a: 0.6, w: 1 }); qh(c, [[-5, 203], [5, 203], [0, 214]], q, { c: '#f07a3a', a: 0.6, gap: 1.4, w: 1.2 }); });
      // 5) ピンクの付箋（ここ、テストに でる）
      wc.put(x, W, 905, 50, 617, function (c, q) { var P = rot(rc(-34, 168, 68, 56), 0.07, 0, 196); c.save(); c.globalAlpha = 0.16; qf(c, P.map(function (p) { return [p[0] + 3, p[1] + 3]; }), '#3a3040'); c.restore(); qf(c, P, '#f9c2d2'); qh(c, P, q, { c: '#e690ae', a: 0.3, gap: 3, w: 1.6, ang: 0.3 }); var G = rot(rc(-34, 168, 68, 10), 0.07, 0, 196); qh(c, G, q, { c: '#d97a9c', a: 0.4, gap: 1.6, w: 1.2 }); qp(c, P, q, { c: '#b0607a', a: 0.6, w: 1, close: true, n: 1 }); var i; for (i = 0; i < 3; i++) qp(c, [[-24, 192 + i * 10], [-6 + q() * 8, 191 + i * 10], [16 + q() * 8, 193 + i * 10]], q, { c: '#3552a8', a: 0.6, w: 1.2, n: 1, j: 1.6 }); heart(c, 22, 214, 4, q, '#d8405c', null); });
      // 6) 図形の問い（三角形を 色鉛筆の水色で）
      wc.put(x, W, 560, 50, 618, function (c, q) { var P = [[-30, 214], [26, 214], [-6, 168]]; qh(c, P, q, { c: '#7fc0ea', a: 0.4, gap: 2.2, w: 1.8, mul: true }); qp(c, P, q, { c: '#4a4c58', a: 0.6, w: 1, close: true }); c.save(); c.font = 'italic 11px ' + MATH; c.fillStyle = 'rgba(80,80,96,0.7)'; c.fillText('A', -10, 164); c.fillText('B', -40, 222); c.fillText('C', 28, 222); c.restore(); });
    };
    var midMore = function (x, W) {
      // 1) 赤青鉛筆（半分 赤、半分 青。両はしが けずってある）
      wc.put(x, W, 396, 110, 620, function (c, q) { c.translate(0, 484); c.rotate(-0.07); var L0 = 190, h = 9, Rr = rc(-L0 / 2, -h / 2, L0 / 2, h), Bb = rc(0, -h / 2, L0 / 2, h); c.save(); c.globalAlpha = 0.15; qf(c, [[-90, 8], [90, 8], [86, 14], [-86, 14]], '#2a2436'); c.restore(); qf(c, Rr, '#e2584a'); qh(c, Rr, q, { c: '#a8281c', a: 0.4, gap: 2, w: 1.4, ang: 1 }); qf(c, Bb, '#4a72c8'); qh(c, Bb, q, { c: '#22408a', a: 0.4, gap: 2, w: 1.4, ang: 1 }); qp(c, rc(-L0 / 2, -h / 2, L0, h), q, { a: 0.6, close: true }); qp(c, [[-L0 / 2 + 2, -1.5], [L0 / 2 - 2, -1.5]], q, { c: '#ffffff', a: 0.6, w: 1.2, n: 1 });
        [[-1, '#e2584a'], [1, '#4a72c8']].forEach(function (e) { var s = e[0], x0 = s * L0 / 2, cone = [[x0, -h / 2], [x0 + s * 18, -1.4], [x0 + s * 18, 1.4], [x0, h / 2]]; qf(c, cone, '#ecc996'); qp(c, cone, q, { a: 0.6 }); qf(c, [[x0 + s * 13, -2.2], [x0 + s * 20, 0], [x0 + s * 13, 2.2]], e[1]); }); });
      // 2) 消しゴム（ケースをずらすと、赤ペンのハートと「N」…好きな人のイニシャル）
      wc.put(x, W, 872, 50, 621, function (c, q) { c.translate(0, 484); c.rotate(0.1); var B = rc(-30, -18, 60, 18); qf(c, B, '#ffffff'); qp(c, B, q, { a: 0.55, close: true }); heart(c, -16, -9, 5, q, '#d8402c', '#f58bb8'); c.save(); c.font = 'bold 9px ' + MATH; c.fillStyle = 'rgba(216,64,44,0.85)'; c.fillText('N', -8, -5); c.restore(); var S = rc(0, -20, 34, 22); qf(c, S, '#4a7ac8'); qh(c, S, q, { c: '#22408a', a: 0.45, gap: 2, w: 1.4, ang: 0.8 }); qp(c, S, q, { a: 0.6, close: true }); qp(c, [[4, -12], [30, -12]], q, { c: '#ffffff', a: 0.7, w: 1.4, n: 1 }); });
      // 3) 筆箱（ミントの布に みずたま。ファスナーと、キーホルダー）
      wc.put(x, W, 1196, 100, 622, function (c, q) { c.translate(0, 488); var B = [[-80, -30], [76, -34], [84, 0], [-84, 2]]; c.save(); c.globalAlpha = 0.16; qf(c, [[-80, 2], [86, 0], [90, 8], [-86, 10]], '#2a2436'); c.restore(); qf(c, B, '#a8e0cc'); qh(c, B, q, { c: '#58a890', a: 0.3, gap: 2.4, w: 1.6, ang: -0.6 }); var i; for (i = 0; i < 16; i++) { c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.arc(-70 + (i % 8) * 20 + (i > 7 ? 10 : 0), -22 + (i > 7 ? 14 : 0) + (q() - 0.5) * 2, 3.2, 0, 7); c.fill(); }
        qp(c, B, q, { a: 0.6, close: true }); qp(c, [[-78, -28], [74, -32]], q, { c: '#5a5e70', a: 0.7, w: 2.2, n: 1 }); for (i = 0; i < 30; i++) qp(c, [[-76 + i * 5, -31 + i * -0.03], [-76 + i * 5, -27]], q, { c: '#8a8ea0', a: 0.5, w: 0.8, n: 1, j: 0.3 }); qp(c, [[70, -32], [74, -20], [70, -12]], q, { c: '#5a5e70', a: 0.7, w: 1.4 }); qp(c, rg(72, -6, 6, 6, 12), q, { c: '#d8a030', a: 0.8, w: 1.4 }); heart(c, 72, 6, 6, q, '#d8405c', '#f8a0b0'); });
      // 4) 回ってきた手紙（うす紫の紙を、たたんだ形）
      wc.put(x, W, 548, 50, 623, function (c, q) { var P = rot([[-26, 152], [26, 150], [28, 178], [-24, 180]], -0.2, 0, 165); c.save(); c.globalAlpha = 0.15; qf(c, P.map(function (p) { return [p[0] + 3, p[1] + 3]; }), '#2a2436'); c.restore(); qf(c, P, '#e2d4f4'); qh(c, P, q, { c: '#a890d0', a: 0.3, gap: 2.6, w: 1.4 }); qp(c, P, q, { c: '#6a5a8a', a: 0.6, close: true }); var F = rot([[-26, 152], [0, 168], [26, 150]], -0.2, 0, 165); qp(c, F, q, { c: '#6a5a8a', a: 0.55 }); var i; for (i = 0; i < 2; i++) qp(c, rot([[-14, 172 + i * 4], [10, 171 + i * 4]], -0.2, 0, 165), q, { c: '#3552a8', a: 0.5, w: 1, n: 1 }); });
      // 5) 練り消し（灰色の かたまり）
      wc.put(x, W, 300, 30, 624, function (c, q) { var P = rg(0, 486, 13, 7, 14).map(function (p) { return [p[0] + (q() - 0.5) * 3, p[1] + (q() - 0.5) * 2]; }); qf(c, P, '#a6a8b4'); qh(c, P, q, { c: '#6a6c7a', a: 0.4, gap: 1.8, w: 1.2 }); qp(c, P, q, { a: 0.55, close: true }); });
    };
    var nearMore = function (x, W) {
      // 1) 机の ほりこみ: 相合傘（鉛筆と、つめで ほった線）
      wc.put(x, W, 566, 60, 630, function (c, q) { var C9 = '#7a5a3a'; qp(c, [[-22, 512], [0, 500], [22, 512]], q, { c: C9, a: 0.5, w: 1.2 }); qp(c, [[0, 500], [0, 534]], q, { c: C9, a: 0.5, w: 1.2 }); qp(c, [[-4, 497], [0, 493], [4, 497]], q, { c: C9, a: 0.45, w: 1 }); heart(c, 0, 490, 3, q, '#c0405a', null); var i; for (i = 0; i < 2; i++) { qp(c, [[-16, 516 + i * 7], [-10, 514 + i * 7], [-5, 517 + i * 7]], q, { c: C9, a: 0.45, w: 1, n: 1, j: 1.4 }); qp(c, [[5, 516 + i * 7], [10, 514 + i * 7], [16, 517 + i * 7]], q, { c: C9, a: 0.45, w: 1, n: 1, j: 1.4 }); } });
      // 2) にこにこの シール（机のはし）
      wc.put(x, W, 1012, 30, 631, function (c, q) { var P = rg(0, 520, 11, 11, 20); qf(c, P, '#f8d84a'); qh(c, P, q, { c: '#e0a020', a: 0.35, gap: 2, w: 1.2 }); qp(c, P, q, { c: '#8a6a20', a: 0.6, close: true }); c.fillStyle = '#3a2a10'; c.beginPath(); c.arc(-4, 517, 1.4, 0, 7); c.arc(4, 517, 1.4, 0, 7); c.fill(); qp(c, rg(0, 521, 5, 4, 8, 0.4, 2.7), q, { c: '#3a2a10', a: 0.7, w: 1, n: 1 }); });
      // 3) マスキングテープ（ピンクと白の しま）
      wc.put(x, W, 168, 40, 632, function (c, q) { var P = rot(rc(-30, 494, 60, 14), -0.05, 0, 501); qf(c, P, 'rgba(250,236,240,0.85)'); var i; for (i = 0; i < 6; i++) qf(c, rot(rc(-30 + i * 10, 494, 5, 14), -0.05, 0, 501), 'rgba(240,140,170,0.55)'); qp(c, P, q, { c: '#b06080', a: 0.35, close: true, n: 1 }); });
    };
    TH.far = function (x, W, Hh, r) { far0(x, W, Hh, r); farMore(x, W); };
    TH.mid = function (x, W, Hh, r) { mid0(x, W, Hh, r); midMore(x, W); };
    TH.near = function (x, W, Hh, r) { near0(x, W, Hh, r); nearMore(x, W); };
  }
})(typeof window !== 'undefined' ? window : globalThis);
