// 二章 18 ページ「下書き」（五時間目　美術。午後の眠気）の部品
//  二章の芯: ドクン＝ハートの所の線に、心電図の波を刻む。旅人は自動で歩き、波をふむと弾んで跳ぶ（跳ぶかどうかは、線を描いた時に決まる）
//  決まりの芯（sim.js の stage.drafts と、js/ch2fx.js の drawDrafts）: ページの下に、一章で落ちた場所ごとの「鉛筆のミチ」。
//  巻き戻した数を正の字で数える。急ながけには 波が のらない（刻んでも、ずるっと すべり落ちる）。がけは、下書きの わたしたちが うしろから押してくれる
//  仕掛け（時刻は紙の秒＝点がそこを描く時刻。旅人は 2.0 秒うしろ）。帯（ドクンする所）は、どれも 線の上の位置で決まる
//    0.5〜10   上の紙が下からめくれて、下のページが見える。下書きのミチたちに、一章の落ちた場所の小さな絵。正の字を一画ずつ（音つき）。
//              数え終わると、起きあがって手をふる「おかえり」「いっしょに いくよ」→ 紙がもどる
//    ずっと    帯の上に、下書きのミチが 鉛筆で「波の下書き」を描いておく（ここに ドクン）。急ながけでは、鉛筆の手が何本も出てきて「せーの！」
//    10.8      筆洗バケツ（帯 10.2 ごろ ドクン）
//    13 ごろ   高いシャボン玉へ 大きながけ → 旅人が登る所で、下書きのミチたちが押す（一回め）
//    18.8 / 29.6  五時間目の眠気: ページが二重にぶれて、まぶたが閉じてくる。ハートの合図で ドクン →「はっ！」と目がさめる。
//              閉じきると「ビクッ！」→ 先生のチョークが点へ飛んでくる（よける）
//    21.6〜23.4 一章の大波が紙の下を通る: 旅人が乗ると、このトレーシングペーパーだけ 道ごと もちあがる（旅人の位置で決まる。いつも同じ）
//    24.1〜24.9 破れ目へ、下書きのミチたちが トレーシングペーパーを押してきて ピタッ。でも あと少し たりない → 26.0 ごろ ドクン×2
//    24〜29    一章の綱が、うしろの空にかかる／ 32〜37 一章の月が流れていく（裏に 100）
//    29.0      イーゼルと りんごのデッサン（破れ目の着地のあと。帯 28.4 ごろ ドクン）
//    33.4      美術室の石膏像（近づくと 目が ギロッ。帯 32.6 ごろ ドクン×2）／ 37.0 絵の具のチューブ（帯 36.3 ごろ ドクン）
//    38.5 ごろ 最後の高いシャボン玉へ がけ → みんなで押して、てっぺんがゴール
//    35.5〜    一章の消しゴム（ママの消しゴム）が、うしろから そっと来て、道と 波のあとを こする。消しても、あとが残る。もう追いかけない
(function (root) {
  'use strict';
  var K = root.K; K.CH2P = K.CH2P || {};
  var C = K.C, SC = C.SCROLL, PI = Math.PI, TAU = PI * 2;
  var st = (K.STAGES || []).filter(function (s) { return s.id === '18'; })[0]; if (!st) return;
  function L(ja, en) { return { ja: ja, en: en }; }
  function H(a, b, c) { return K.hash(a | 0, b | 0, c | 0); }
  var F_HAND = (K.FONT && K.FONT.hand) || 'sans-serif';

  // ---------- 仕掛けの数 ----------
  var DROWSY = [{ t0: 18.8, len: 2.8 }, { t0: 29.6, len: 2.8 }];
  var LID_CUE = 0.3;                                         // まぶたが ここまで閉じたら「いま！」（閉じきるまで 2 秒ほど ある）
  var BOB = { X0: 21.6, X1: 23.4, A: 40 };                   // 大波が もちあげる紙（紙の秒）。旅人の位置で 高さが決まる
  // 破れ目。すべってきた紙は 手前の道に COVER かかって止まり、右に KEEP px 残る（高い波＝ドクン×2 で越える）
  var TEAR = { G0: 26.0, G1: 27.3, KEEP: 112, COVER: 30 };
  var WH2 = 165, R2 = 2 * SC * 0.95 * Math.sqrt(2 * C.G * WH2) / C.G;   // 高い波で跳ぶ長さ（sim.js の WAVE_H2 と同じ）
  var SH = { X: TEAR.G0 * SC - TEAR.COVER, W: (TEAR.G1 - TEAR.G0) * SC + TEAR.COVER - TEAR.KEEP };
  SH.PIN = TEAR.G1 * SC + 26 - R2 - 1.15 * SC;                // 線の先が ここに来たら、紙が止まる（帯の 1.15 秒前）
  SH.A = SH.PIN - 0.8 * SC;                                  // 紙が 画面の右から すべりこみ始める
  var ERASE = { t: 35.5 };                                   // 消しゴムが来る（旅人の位置の秒）
  var CHALK_V = 560;                                         // チョークの速さ（画面の上で）
  // すべってくる紙の左はし（紙の X）。線の先の位置だけで決まる
  function sheetX(pen) { if (pen >= SH.PIN) return SH.X; var f = K.clamp((pen - SH.A) / (SH.PIN - SH.A), 0, 1), e = 1 - Math.pow(1 - f, 3); return K.lerp(SH.A + 340, SH.X, e) - 6 * Math.sin(f * PI) * (1 - f); }

  // ---------- ページのデータ ----------
  st.goal = 40; st.lag = 2.0; st.drain = 7; st.gain = 0.3; st.slope = 1.0; st.relax = 1.0; st.check = [28.8]; st.obsHurt = 0.1; st.hurt = 0.1;
  st.drafts = true; st.draftsShow = [0.6, 9];
  st.gaps = [[TEAR.G0, TEAR.G1]];
  // 大事な所（ここだけは 今まで通りの失敗）: 紙のたりない破れ目と、石膏像。ほかは 波を置きそこねても 転ぶ・よじのぼる・はい上がる（息と ぶじ が減る）
  st.must = [[TEAR.G0 - 0.15, TEAR.G1 + 0.15]];
  // シャボン玉の高さで、線の形が決まる: 物の前後は同じ高さ（平らな道で 波を刻む）。がけ（下書きが押す所）は 物から はなす
  st.stars = [[3.4, 420], [6.2, 420], [8.6, 420], [9.6, 420], [11.8, 420], [13.6, 180], [14.8, 180], [16.0, 220], [18.4, 340], [19.6, 380],
    [22.0, 400], [23.0, 400], [24.4, 400], [25.4, 400], [26.2, 400], [27.7, 440], [29.0, 435], [30.0, 430], [32.2, 430], [32.9, 430], [33.9, 430], [34.6, 430], [36.6, 430], [37.6, 430], [39.0, 190], [39.8, 190]];
  st.haz = [];
  st.obs = [[10.8, 32, 36, 'fude18'], [29.0, 44, 30, 'easel18'], [33.4, 62, 34, 'bust18', { block: true }], [37.0, 28, 40, 'tube18']];
  st.fx = [[0.5, 'lift18'], [24.4, 'rope18'], [33.4, 'moon18']];
  st.notes = [[2.4, 128, L('消しても、下の紙に あとが残る', 'Erased, but the page below keeps the mark'), 18, -0.03], [17.0, 456, L('五時間目、美術。ねむい', '5th period, art. So sleepy'), 19, 0.03], [27.6, 456, L('落ちた数だけ、下書きがある', 'One draft for every fall'), 19, 0.03], [36.0, 128, L('ママの消しゴム、まだ使ってる', 'I still use Mama\'s eraser'), 18, -0.02]];
  // 字幕と書き込みは 8 秒に一つしか出ないので、少なく（眠気とすべる紙の説明は、絵の中に出す）
  st.memos = [[31.2, L('みんな、おこって ないの？', 'Aren\'t you all angry?'), 3], [38.0, L('……けしゴム、もう おいかけて こない', '…The eraser isn\'t chasing me anymore.'), 3.4]];
  st.lines = [[3.4, 8.8, L('一章で 巻き戻した 数だけ、下のページに わたしがいる。', 'One of me under the page for every rewind in chapter one.')], [12.4, 16.2, L('がけには 波が のらない。そこは、下書きの わたしたちが 押してくれる。', 'A wave won\'t stay on a cliff. There, the pencil me\'s push.')]];
  st.diary = L('ページの下に、鉛筆の わたしが いた。一章で 巻き戻した 数だけ。だれも 怒っていなかった。波の のらない がけでは、うしろから 押してくれた。五時間目は ねむくて、ページが ふたつに 見えた。', 'Under the page were pencil versions of me, one for every rewind in chapter one. None of them were angry. On the cliffs where no wave would stay, they pushed me from behind. Fifth period was so sleepy the page split in two.');

  // ---------- 道具（絵） ----------
  function pen(x, pts, col, w, seed, close) { var k, i; x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = col; for (k = 0; k < 2; k++) { x.globalAlpha *= k ? 0.55 : 1; x.lineWidth = w * (k ? 0.6 : 1); x.beginPath(); for (i = 0; i < pts.length; i++) { var px = pts[i][0] + (H(i, k + 2, seed) - 0.5) * w * 1.2, py = pts[i][1] + (H(i, k + 5, seed) - 0.5) * w * 1.2; if (i) x.lineTo(px, py); else x.moveTo(px, py); } if (close) x.closePath(); x.stroke(); } x.restore(); }
  function path(x, pts) { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); x.closePath(); }
  function fillP(x, pts, col, a) { x.save(); x.globalAlpha *= a; x.fillStyle = col; path(x, pts); x.fill(); x.restore(); }
  function hatch(x, pts, col, a, gap, ang, seed) {
    var i, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (i = 0; i < pts.length; i++) { x0 = Math.min(x0, pts[i][0]); x1 = Math.max(x1, pts[i][0]); y0 = Math.min(y0, pts[i][1]); y1 = Math.max(y1, pts[i][1]); }
    x.save(); path(x, pts); x.clip(); x.strokeStyle = col; x.globalAlpha *= a; x.lineWidth = 1.5; x.lineCap = 'round'; var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 3, ca = Math.cos(ang), sa = Math.sin(ang), d, n = 0;
    x.beginPath(); for (d = -R; d <= R; d += gap) { var j = (H(n++, 7, seed) - 0.5) * gap * 0.5; x.moveTo(cx - ca * R - sa * (d + j), cy - sa * R + ca * (d + j)); x.lineTo(cx + ca * R - sa * (d + j), cy + sa * R + ca * (d + j)); } x.stroke(); x.restore();
  }
  function txt(x, s, px, py, size, o) { if (K.sceneText) K.sceneText(x, s, px, py, size, o); }
  function ring(cx, cy, rx, ry, n, a0, a1) { var p = [], i; a0 = a0 || 0; a1 = a1 == null ? TAU : a1; for (i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; }
  function aud() { return K.audio && K.audio.ctx ? K.audio : null; }
  var PENC = 'rgba(70,72,92,', GR = '#4a4c58';

  // 一章の夜ごとの、小さな場所の絵（下書きのミチの そば）。si = 夜の番号 0〜11
  function nightIcon(x, si, cx, cy, s, seed) {
    var c = 'rgba(70,72,92,0.75)', k;
    if (si === 0) { for (k = 0; k < 3; k++) { x.save(); x.fillStyle = c; x.beginPath(); x.ellipse(cx - s + k * s, cy + (k % 2 ? -3 : 3), s * 0.22, s * 0.36, 0.3, 0, 7); x.fill(); x.restore(); } }  // 足跡
    else if (si === 1) { pen(x, [[cx - s, cy + s * 0.6], [cx + s, cy - s * 0.4]], c, 1.4, seed); pen(x, ring(cx - s * 0.2, cy - s * 0.1, s * 0.28, s * 0.28, 10), c, 1.2, seed + 1, true); }  // 斜面と球
    else if (si === 2) { for (k = 0; k < 4; k++) pen(x, ring(cx - s + k * s * 0.66, cy + (k % 2) * 3, 2, 1.6, 6), '#b08040', 1.4, seed + k, true); }  // パンくず
    else if (si === 3) { pen(x, [[cx - s, cy + s * 0.4], [cx - s * 0.4, cy - s * 0.2], [cx, cy - s * 0.5], [cx + s * 0.4, cy - s * 0.3], [cx + s * 0.3, cy + s * 0.05], [cx + s, cy + s * 0.4]], '#3f6fae', 1.5, seed); }  // 大波
    else if (si === 4) { pen(x, [[cx - s, cy], [cx + s, cy]], c, 1.4, seed); pen(x, [[cx + s * 0.6, cy - s * 0.3], [cx + s, cy], [cx + s * 0.6, cy + s * 0.3]], c, 1.4, seed + 1); }  // 飛ぶ矢
    else if (si === 5) { var P = []; for (k = 0; k <= 12; k++) P.push([cx - s + k * s / 6, cy + Math.sin(k * 1.4) * s * 0.4 * (1 - k / 14)]); pen(x, P, c, 1.2, seed); }  // 声の線
    else if (si === 6) { pen(x, ring(cx, cy - s * 0.9, s * 1.3, s * 0.7, 10, 0.4, PI - 0.4), '#8a6a40', 1.4, seed); }  // 綱
    else if (si === 7) { pen(x, ring(cx, cy, s * 0.8, s * 0.8, 10, 0.2, 2.4), c, 1, seed); pen(x, ring(cx, cy, s * 0.5, s * 0.5, 8, 0.6, 2.8), c, 1, seed + 1); }  // 星の輪
    else if (si === 8) { pen(x, ring(cx, cy, s * 0.7, s * 0.7, 14), '#b8a040', 1.4, seed, true); }  // 月
    else if (si === 9) { pen(x, ring(cx, cy, s * 0.9, s * 0.4, 12), c, 1, seed, true); pen(x, ring(cx, cy, s * 0.4, s * 0.9, 12), c, 1, seed + 1, true); }  // 原子
    else if (si === 10) { pen(x, [[cx - s, cy + s * 0.5], [cx - s * 0.2, cy], [cx + s, cy - s * 0.4]], c, 1.6, seed); }  // 道
    else { var B = [[cx - s * 0.7, cy - s * 0.4], [cx + s * 0.7, cy - s * 0.4], [cx + s * 0.7, cy + s * 0.4], [cx - s * 0.7, cy + s * 0.4]]; fillP(x, B, '#f2a7a4', 0.8); pen(x, B, '#8a3b43', 1.1, seed, true); }  // 消しゴム
  }
  // 下書きのミチたちの位置（js/ch2fx.js の drawDrafts と同じ式）
  function draftPos(i) { var H2 = function (a, b, c) { return K.hash(a, b, c); }; return { x: 90 + (i % 7) * 120 + (H2(i, 1, 61) - 0.5) * 30, y: 170 + Math.floor(i / 7) * 92 + (H2(i, 2, 61) - 0.5) * 16, rot: (H2(i, 3, 61) < 0.5 ? -1 : 1) * (1.15 + H2(i, 4, 61) * 0.45) }; }
  function fallList() { var fp = (K.save && K.save.fp) || {}, out = []; (K.STAGES || []).slice(0, K.CH1N || 12).forEach(function (s, si) { (fp[s.id] || []).forEach(function (q) { out.push({ si: si, x: q[0], why: q[1] }); }); }); return out; }

  // 見た目だけの状態（ブラウザでだけ。sim ごとに作り直す）
  var V = { sim: null, push: [], wake: -9, bikku: -9, tallyN: 0, sm: [], smN: 0, pin: -9, gir: -9 };
  function vOf(sim) { if (V.sim !== sim) { V.sim = sim; V.push = []; V.wake = -9; V.bikku = -9; V.sm = []; V.smN = 0; V.pin = -9; V.gir = -9; } return V; }
  function climbK() { return ((K.Sim && K.Sim.CLIMB) || 2.4) * 1.35; }   // ほとんど たての がけ（ふつうの上り坂の帯では 波は のる）
  var DRAWN = { fude18: 1, easel18: 1, bust18: 1, tube18: 1 };
  // 大波が もちあげる高さ（旅人の位置だけで決まる。線の先が紙を描きおえてから）
  function bobLift(sim) { var T = sim.T, a = BOB.X0 * SC, b = BOB.X1 * SC; if (!T.active || sim.penX() < b + 4 || T.X <= a || T.X >= b) return 0; return -BOB.A * Math.sin(PI * (T.X - a) / (b - a)); }

  // ---------- 部品 ----------
  K.CH2P['18'] = {
    init: function (sim) {
      var pp = sim.pp; pp.dz = -1; pp.lid = 0; pp.beatN = 0; pp.chalk = null; pp.chalkQ = null; pp.chalkN = 0; pp.tally = 0; pp.bobPrev = 0; pp.spN = 0; pp.pinned = false; pp.wv = 0; pp.smN = 0;
      pp.chI = sim.haz.length; sim.haz.push({ X0: 0, X1: 1, y0: -999, y1: -999, hw: 11, arrow: false, kind: 'chalk18', dmg: 0 });
      // 破れ目: 紙が止まるまでは、まだ穴にしない（旅人は 2 秒うしろなので、だれも落ちない）。止まったら、たりない所だけが 本当の穴
      pp.gI = -1; for (var i = 0; i < sim.gaps.length; i++) if (Math.abs(sim.gaps[i].X0 - TEAR.G0 * SC) < 2) pp.gI = i;
      if (pp.gI >= 0) { sim.gaps[pp.gI].X0 = sim.gaps[pp.gI].X1 = TEAR.G0 * SC; }
      // 美術室の物の帯は、このページで計算する（zones）。旅人は 波の 9px 手前で もう弾むので、帯の前のはしを少し うしろへ
      for (i = 0; i < sim.obs.length; i++) if (DRAWN[sim.obs[i].kind]) { sim.obs[i].noCue = true; sim.obs[i].p18 = true; if (sim.obs[i].kind === 'bust18') sim.obs[i].must = true; }
    },
    // 帯: 物の前のはしから、弾んで越えられる波の位置（平らな道）。はしの近くは 旅人の速さのぶれで落ちやすいので、まん中より
    zones: function (sim) {
      var out = [], i, Sm = K.Sim; if (!Sm || !Sm.padRange) return out;
      for (i = 0; i < sim.obs.length; i++) { var o = sim.obs[i]; if (!o.p18 || o.hit || o.past) continue;
        var front = sim.obsX(o) - o.w / 2, lv = o.h >= 50 ? 2 : 1, r = Sm.padRange(o.h, o.w, 0, lv === 2 ? Sm.WAVE_H2 : Sm.WAVE_H1, o.block); if (!r) continue;
        out.push({ kind: 'obs', X: front, z0: front - Math.min(r[1] - 22, lv === 2 ? 92 : 78), z1: front - r[0] - 2, lv: lv, o: o }); }
      return out;
    },
    step: function (sim, dt) {
      var pp = sim.pp, t = sim.stageT(), T = sim.T, i, pen = sim.penX();
      // 急ながけの上に刻んだ波は、のらない（ずるっと すべり落ちる）。がけは、下書きのミチたちが押してくれる所
      if (sim.spikes.length > pp.spN) {
        var sp = sim.spikes[sim.spikes.length - 1], ya = sim.trailAt(sp.X - 14);
        if (ya != null && (ya - sp.y) / 14 > climbK() && sp.pi === sim.bounce.length - 1) { sim.spikes.pop(); sim.bounce.pop(); pp.smN++; sim.emit('smudge18', sp.X, sp.y, { n: pp.smN }); }
        pp.spN = sim.spikes.length;
      }
      // このページでは、高いがけに さしかかると、下書きのミチたちが すぐに押してくれる（sim.js の draftPush を、足がつかれる前に呼ぶ）
      if (sim.drafts >= 0 && T.active && T.onGround && T.climbing && !(T.pushT > 0) && !T.slip && !T.roll && T.stam != null) {
        var top9 = T.y, X9; for (X9 = T.X + 6; X9 < T.X + 70; X9 += 6) { var g9 = sim.g(X9); if (g9 == null || g9 === Infinity) break; top9 = Math.min(top9, g9); }
        if (T.y - top9 > 80) T.stam = Math.min(T.stam, sim.stamMax(T.X) * 0.39);
      }
      // 正の字の数（一画ずつ。ch2fx.js の drawDrafts と同じ速さ）
      var sh = st.draftsShow, tk = Math.max(0, Math.min(Math.max(0, sim.drafts), 40, Math.floor((t - sh[0] - 2.2) * 9))); if (t > sh[0] + 2.2 && tk > pp.tally) { pp.tally = tk; sim.emit('tally18', pen, 0, { n: tk }); }
      // 五時間目の眠気: まぶたが閉じてくる。ドクン（ハートの合図）で さめる。閉じきると ビクッ → チョーク
      var dz = -1; for (i = 0; i < DROWSY.length; i++) if (t >= DROWSY[i].t0 && t < DROWSY[i].t0 + DROWSY[i].len + 0.4) dz = i;
      if (dz !== pp.dz) { if (dz >= 0) { pp.lid = 0; pp.beatN = sim.beatN; sim.emit('doze18', pen, sim.dotY, { i: dz }); } pp.dz = dz; pp.done = false; }
      if (dz >= 0 && !pp.done) {
        // さめても、うとうとしていたのは 先生に見えていた → 少しあとに チョークが一本（点で よける）。閉じきったら、すぐ一本と もう一本
        if (sim.beatN > pp.beatN) { pp.done = true; pp.lid = 0; pp.chalkQ = [t + 0.55]; sim.emit('wake18', pen, sim.dotY, { i: dz }); }
        else { pp.lid = Math.min(1, pp.lid + dt / DROWSY[dz].len); if (pp.lid >= 1) { pp.done = true; pp.lid = 0; pp.chalkQ = [t, t + 0.8]; sim.emit('bikku18', pen, sim.dotY, { i: dz }); } }
      } else if (pp.lid > 0) pp.lid = Math.max(0, pp.lid - dt * 3);
      // 先生のチョーク（画面の右から、点へ）
      var ch = sim.haz[pp.chI];
      if (pp.chalkQ && pp.chalkQ.length && t >= pp.chalkQ[0] && !pp.chalk) { pp.chalkQ.shift(); pp.chalkN = (pp.chalkN || 0) + 1; pp.chalk = { t0: t, X: pen + 420, y: sim.dotY, n: pp.chalkN }; sim.emit('chalk18', pen + 420, sim.dotY, { n: pp.chalkN }); }
      if (pp.chalk) { var cx = pp.chalk.X + (SC - CHALK_V) * (t - pp.chalk.t0); ch.X0 = cx - 12; ch.X1 = cx + 12; ch.y0 = ch.y1 = pp.chalk.y; if (cx < pen - 60) { pp.chalk = null; ch.y0 = ch.y1 = -999; } }
      // 大波が紙の下を通る: 旅人が乗っている間だけ、この紙の上の道（と、しゃぼん玉・旅人）が もちあがる
      var by = bobLift(sim), dy = by - pp.bobPrev; if (dy !== 0) { shiftRange(sim, BOB.X0 * SC, BOB.X1 * SC, dy); pp.bobPrev = by; }
      if (!pp.wv && T.active && T.X > BOB.X0 * SC - 30) { pp.wv = 1; sim.emit('wave18', T.X, T.y); }
      // 破れ目へ すべってくる紙: 線の先が SH.PIN に来たら ピタッと止まる。たりない右の所だけが穴になる
      if (pp.gI >= 0 && !pp.pinned && pen >= SH.PIN) { pp.pinned = true; var g = sim.gaps[pp.gI]; g.X0 = SH.X + SH.W; g.X1 = TEAR.G1 * SC; sim.emit('pin18', SH.X, sim.dotY); }
    },
    // ハートの合図: 眠気（目を さます ドクン。旅人の前に物はないので、弾んでも困らない）
    cue: function (sim) {
      var pp = sim.pp, t = sim.stageT(), i, d, lab = ['目を さまして！', 'Wake up!'];
      for (i = 0; i < DROWSY.length; i++) { d = DROWSY[i];
        if (pp.dz === i && !pp.done) return { lead: Math.max(0, (LID_CUE - pp.lid) * d.len), label: lab, key: 'doze' + i };
        if (t < d.t0 && d.t0 - t < 1.2) return { lead: d.t0 - t + LID_CUE * d.len, label: lab, key: 'doze' + i }; }
      return null;
    },
    // 自動操作: 眠気は、まぶたが合図の所まで閉じたら さます（ほかは、帯に まかせる）
    bot2: function (sim) { var pp = sim.pp; if (pp.dz >= 0 && !pp.done && pp.lid >= LID_CUE + 0.03) return true; return undefined; },
    kinds: { fude18: drawFude, easel18: drawEasel, bust18: drawBust, tube18: drawTube },
    line: function (ctx, sim, SX, clock) {
      var t = sim.stageT(), pp = sim.pp, pen0 = sim.penX(), i;
      // 大波が もちあげる紙（トレーシングペーパー）。はしに、紙のふちの線
      var bx0 = SX(BOB.X0 * SC), bx1 = SX(BOB.X1 * SC); if (bx1 > -40 && bx0 < C.W + 40 && pen0 > BOB.X0 * SC) { var by = pp.bobPrev || 0, my = sim.trailAt(Math.min(pen0 - 2, (BOB.X0 + BOB.X1) / 2 * SC)), top = (my == null ? 330 : my) - 26, P = [[bx0 - 6, top], [bx1 + 6, top + 4], [bx1 + 8, 520], [bx0 - 4, 520]];
        fillP(ctx, P, '#fbfcfd', 0.32); hatch(ctx, [[bx1 - 4, top + 4], [bx1 + 8, top + 6], [bx1 + 8, 520], [bx1 - 4, 520]], '#7a8090', 0.18, 2, 1.2, 1300); pen(ctx, [[bx0 - 6, 520], [bx0 - 6, top], [bx1 + 6, top + 4], [bx1 + 8, 520]], 'rgba(90,96,112,0.55)', 1.3, 1301);
        // 紙の下の、一章の大波（旅人の足もとで、波頭が もちあげる）
        var T = sim.T, onB = T.active && T.X > BOB.X0 * SC && T.X < BOB.X1 * SC, wx = onB ? SX(T.X) + 20 : bx0 + (bx1 - bx0) * (0.5 + 0.4 * Math.sin(clock * 0.9)), k9 = Math.min(1, -by / BOB.A); ctx.save(); ctx.globalAlpha = 0.55 + 0.3 * k9; drawGreatWave(ctx, wx, 512, 0.9 + 0.35 * k9, clock); ctx.restore();
        if (k9 > 0.2) txt(ctx, K.T('ざっぱーん', 'SPLOOSH'), wx - 30, top - 30, 18, { col: '#2f5a96', halo: 6, alpha: k9, rot: -0.08 }); }
      drawTear(ctx, sim, SX, clock);
      drawWaveDrafts(ctx, sim, SX, clock);
      // がけに刻んで すべり落ちた波（赤い線が、ずるっと）
      var v = vOf(sim); for (i = v.sm.length - 1; i >= 0; i--) { var q = v.sm[i], u = sim.tReal - q.t; if (u > 0.9) { v.sm.splice(i, 1); continue; } var x = SX(q.X), y = q.y + 40 * u * u + 10 * u, a = 1 - u / 0.9;
        ctx.save(); ctx.globalAlpha = a; pen(ctx, [[x - 10, y - 4], [x - 3, y - 18 + 8 * u], [x + 2, y + 6], [x + 9, y - 2]], '#d8402c', 2.4, 1390); pen(ctx, [[x, y + 8], [x - 2, y + 22 + 30 * u]], 'rgba(216,64,44,0.5)', 1.6, 1391); ctx.restore();
        if (u < 0.7) txt(ctx, K.T('ずるっ', 'slip'), x + 22, y - 26, 16, { col: '#c8341f', halo: 5, alpha: a, rot: 0.1 }); }
    },
    back: function (ctx, sim, SX, clock) {
      var T = sim.T; if (!T.active) return;
      // 一章の消しゴム（ママの消しゴム）: うしろから そっと来て、道と 波のあとを こする。あとが残る
      var tx = T.X / SC; if (tx > ERASE.t && tx < ERASE.t + 6.5) drawEraserCameo(ctx, sim, SX, clock, tx - ERASE.t);
    },
    front: function (ctx, sim, SX, clock) {
      var v = vOf(sim), t = sim.stageT(), pp = sim.pp, i, en = K.lang === 'en', pen0 = sim.penX();
      drawReveal(ctx, sim, clock);
      // 押してもらう時: 下のページから 鉛筆の手が何本も
      for (i = v.push.length - 1; i >= 0; i--) { var q = v.push[i], u = sim.tReal - q.t; if (u > 1.6) { v.push.splice(i, 1); continue; } drawPushHands(ctx, sim, SX, q, u, clock); }
      // チョーク（飛んでくる）
      if (pp.chalk) { var X = pp.chalk.X + (SC - CHALK_V) * (t - pp.chalk.t0), x = SX(X), y = pp.chalk.y; if (x < C.W + 40) { ctx.save(); ctx.translate(x, y); ctx.rotate(clock * 14); ctx.fillStyle = '#fbf8ee'; ctx.fillRect(-13, -4, 26, 8); pen(ctx, [[-13, -4], [13, -4], [13, 4], [-13, 4]], '#8a8a96', 1.2, 1320, true); ctx.restore(); pen(ctx, [[x + 18, y - 5], [x + 50, y - 7]], 'rgba(120,120,140,0.6)', 1.4, 1321); pen(ctx, [[x + 18, y + 5], [x + 46, y + 7]], 'rgba(120,120,140,0.6)', 1.4, 1322); }
        else { var bl = 0.55 + 0.45 * Math.sin(clock * 16); ctx.save(); ctx.globalAlpha = bl; txt(ctx, '！', C.W - 22, y, 30, { col: '#c8341f', halo: 6 }); ctx.restore(); } }
      // 眠気: ページが二重にぶれる（いまの絵を、ずらして重ねる）＋ まぶた
      var lid = pp.lid; if (lid > 0.02 && !sim.ending) drawDoze(ctx, sim, lid, clock);
      var uw = sim.tReal - v.wake; if (uw < 0.8) txt(ctx, en ? 'Huh!' : 'はっ！', SX(sim.T.X) + 30, sim.T.y - 110 - uw * 20, en ? 30 : 36, { col: '#c8341f', halo: 8, alpha: 1 - uw / 0.8, rot: -0.06 });
      var ub = sim.tReal - v.bikku; if (ub < 1.4) { var ba = 1 - K.clamp((ub - 0.9) / 0.5, 0, 1); txt(ctx, en ? 'JOLT!' : 'ビクッ！', SX(sim.T.X) + 20, sim.T.y - 120, en ? 34 : 42, { col: '#c8341f', halo: 9, alpha: ba, rot: -0.1 }); txt(ctx, en ? '"Michi! Wake up!"' : '「こら、ミチ！」', 560, 150, en ? 26 : 30, { col: '#2f3a5e', halo: 8, alpha: ba, rot: 0.03 }); }
      // 紙が ピタッと止まった（でも、たりない）
      var up = sim.tReal - v.pin; if (up >= 0 && up < 2.2) { var pa = K.clamp(up / 0.15, 0, 1) * K.clamp((2.2 - up) / 0.4, 0, 1), px = SX(SH.X + SH.W / 2), py = Math.max(110, (sim.trailAt(Math.min(pen0 - 2, SH.X + 10)) || sim.dotY) - 150);
        txt(ctx, en ? 'STOP!' : 'ピタッ！', px, py - 10 * (1 - K.clamp(up / 0.2, 0, 1)), en ? 26 : 30, { col: '#2f3a5e', halo: 8, alpha: pa, rot: -0.06 });
        if (up > 0.45) txt(ctx, en ? '…a little short!' : '……あと すこし たりない！', px + 60, py + 30, en ? 16 : 18, { col: '#c8341f', halo: 7, alpha: pa * K.clamp((up - 0.45) / 0.2, 0, 1), rot: -0.03 }); }
      // 石膏像の 目が ギロッ
      var ug = sim.tReal - v.gir; if (ug >= 0 && ug < 1.1) { var o9 = null; for (i = 0; i < sim.obs.length; i++) if (sim.obs[i].kind === 'bust18') o9 = sim.obs[i]; var gx = o9 ? SX(sim.obsX(o9)) : 0, gy = o9 ? sim.g(sim.obsX(o9)) : null; if (gy != null && gy !== Infinity) txt(ctx, en ? 'GLARE' : 'ギロッ', gx + 34, gy - 84 - ug * 10, en ? 18 : 22, { col: '#2f3a5e', halo: 7, alpha: 1 - K.clamp((ug - 0.7) / 0.4, 0, 1), rot: 0.08 }); }
      // がけに波が のらない、最初の一回だけの ひとこと（ハートのそば）
      if (v.smN === 1 && v.sm.length) { var us = sim.tReal - v.sm[0].t; if (us < 0.9) txt(ctx, en ? 'Waves slide off cliffs' : 'がけには 波が のらない', SX(pen0) + 70, sim.dotY + 46, en ? 14 : 16, { col: '#c8341f', halo: 6, alpha: 1 - us / 0.9, rot: -0.03 }); }
    },
    onEvent: function (e, sim, S) {
      var v = vOf(sim), A = aud();
      if (e.type === 'draftPush') { v.push.push({ t: sim.tReal, n: e.a ? e.a.n : 0, k: e.a ? e.a.k : 1 }); if (A) { A.sx('pslide', { v: 0.3 }); A.hit('heart', 0, 0.5); A.hit('heart', 0.3, 0.35); } if (S) S.shake = Math.max(S.shake || 0, 0.12); }
      if (e.type === 'tally18' && A) A.sx('stroke', { v: 0.16, rate: 1 + (e.a.n % 5) * 0.04 });
      if (e.type === 'lift18' && A) A.sx('pturn', { v: 0.4, rate: 0.9 });
      if (e.type === 'doze18' && A) { A.p('celesta', 67, 0, 0.12, 2); A.p('celesta', 64, 0.6, 0.1, 2); }
      if (e.type === 'wake18') { v.wake = sim.tReal; if (A) A.sx('swish', { v: 0.2, rate: 1.3 }); if (S) S.shake = Math.max(S.shake || 0, 0.15); }
      if (e.type === 'bikku18') { v.bikku = sim.tReal; if (A) { A.sx('thudL', { v: 0.5 }); A.sx('whooshS', { v: 0.3, at: 0.15 }); } if (S) { S.shake = Math.max(S.shake || 0, 0.5); S.punch = Math.max(S.punch || 0, 2); } }
      if (e.type === 'hit' && sim.pp.chalk && A) A.sx('thudS', { v: 0.4, rate: 1.4 });
      if (e.type === 'wave18' && A) A.sx('wave', { v: 0.25 });
      if (e.type === 'smudge18') { v.sm.push({ t: sim.tReal, X: e.X, y: e.y }); v.smN = e.a ? e.a.n : v.smN + 1; if (A) A.sx('pslide', { v: 0.18, rate: 1.5 }); }
      if (e.type === 'pin18') { v.pin = sim.tReal; if (A) { A.sx('pslide', { v: 0.3, rate: 0.8 }); A.sx('thudS', { v: 0.35, at: 0.05 }); } if (S) S.shake = Math.max(S.shake || 0, 0.12); }
      if (e.type === 'obsPass' && e.a && e.a.kind === 'fude18' && S && S.burst) S.burst(e.X, e.y - 30, 6, { col: '#8fb0e0', kind: 'ink', sp: 0.6, g: 300, life: 0.6, r: 0.7 });
      if (K.moves && K.moves.say) { if (e.type === 'wave18') K.moves.say(sim, K.T('おおなみ！ もちあがる！', 'The big wave! It lifts me!')); if (e.type === 'rope18') K.moves.say(sim, K.T('あ、つなわたりの つな', 'Oh, the tightrope')); if (e.type === 'moon18') K.moves.say(sim, K.T('おつきさま……', 'The moon…')); if (e.type === 'smudge18' && e.a && e.a.n === 1) K.moves.say(sim, K.T('がけは、なみが すべっちゃう', 'Waves slide right off a cliff')); }
    }
  };
  // 石膏像の目は、旅人が近づくと こちらを見る（絵だけ。時刻ではなく、旅人との近さで）
  function bustLook(sim, o) { var T = sim.T; if (!T.active) return 0; var d = sim.obsX(o) - T.X; return d < 220 && d > -30 ? 1 : 0; }
  // 道（と、そこにある しゃぼん玉・旅人）を、紙の X の範囲だけ dy ずらす
  function shiftRange(sim, Xa, Xb, dy) {
    var i0 = Math.max(0, Math.ceil(Xa / C.DX) - sim.hs), i1 = Math.min(sim.hist.length - 1, Math.floor(Xb / C.DX) - sim.hs), i;
    for (i = i0; i <= i1; i++) sim.hist[i] += dy;
    for (i = 0; i < sim.stars.length; i++) { var s = sim.stars[i]; if (s.X >= Xa && s.X <= Xb) { s.y += dy; s.y0 += dy; } }
    var T = sim.T; if (T.active && T.onGround && T.X >= Xa && T.X <= Xb) T.y += dy;
  }

  // ---------- 大きな絵 ----------
  // 下のページの種明かし（ch2fx.js の drawDrafts の上に重ねる）: めくれる紙、夜の絵、起きあがって手をふる
  function drawReveal(ctx, sim, clock) {
    var sh = st.draftsShow, t = sim.stageT(); if (t < sh[0] - 0.4 || t > sh[1] + 1.4) return;
    var n = Math.max(0, sim.drafts), m = n > 0 ? Math.min(14, n) : 5, fl = fallList(), i, en = K.lang === 'en';
    // めくれる紙: 下から上へ、紙のふちが上がっていく（もどる時は逆）
    var up = K.smooth((t - sh[0] + 0.3) / 1.3), down = K.smooth((t - sh[1]) / 1.2), k = up * (1 - down), edge = 304 - 236 * k;
    if (k > 0.01 && k < 0.99) { ctx.save(); ctx.fillStyle = 'rgba(246,248,250,0.94)'; ctx.fillRect(0, 66, C.W, Math.max(0, edge - 66)); // まだ めくれていない所
      var cv = []; for (i = 0; i <= 24; i++) { var xx = i * C.W / 24; cv.push([xx, edge + 3 * Math.sin(i * 0.9 + clock)]); }
      ctx.globalAlpha = 0.9; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(0, edge); cv.forEach(function (p) { ctx.lineTo(p[0], p[1]); }); ctx.lineTo(C.W, edge - 26); ctx.lineTo(0, edge - 22); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.35; ctx.fillStyle = '#5a6070'; ctx.fillRect(0, edge, C.W, 6); ctx.globalAlpha = 1; pen(ctx, cv, 'rgba(80,86,104,0.7)', 1.6, 1330); pen(ctx, cv.map(function (p) { return [p[0], p[1] - 22]; }), 'rgba(80,86,104,0.4)', 1.1, 1331); ctx.restore(); }
    var a = K.clamp((t - sh[0]) / 1.2, 0, 1) * (1 - K.clamp((t - sh[1]) / 1.2, 0, 1)); if (a <= 0.02) return;
    // 一人ずつ: そばに、落ちた夜の場所の絵。数え終わると、起きあがって手をふる
    var wakeT = sh[0] + 2.2 + Math.min(n, 40) / 9 + 0.5;
    for (i = 0; i < m; i++) { var appear = sh[0] + 0.8 + i * 0.18; if (t < appear) break; var p = draftPos(i), ka = a * K.clamp((t - appear) / 0.4, 0, 1);
      if (n > 0 && fl[i]) { ctx.save(); ctx.globalAlpha = ka * 0.9; nightIcon(ctx, fl[i].si, p.x - 30, p.y + 22, 8, 1340 + i); ctx.restore(); }
      var w = K.clamp((t - wakeT - i * 0.12) / 0.5, 0, 1); if (w > 0) { var bx = p.x + Math.sin(p.rot) * 30, by2 = p.y - Math.cos(p.rot) * 30;
        // 寝ていた形を、紙の色で そっと消して、起きあがった形を描く
        ctx.save(); ctx.globalAlpha = ka * w * 0.9; ctx.fillStyle = '#f5f1e6'; ctx.translate(bx, by2); ctx.rotate(p.rot); ctx.beginPath(); ctx.ellipse(0, 0, 18, 38, 0, 0, 7); ctx.fill(); ctx.restore();
        if (K.actor && K.actor.michi) { ctx.save(); ctx.globalAlpha = ka * w * 0.5; ctx.filter = 'grayscale(1) contrast(0.7) brightness(1.2)'; K.actor.michi(ctx, p.x, p.y + 10, { still: true, wave: true, smile: true, t: clock + i, boil: Math.floor(clock * 6) + i, scale: 0.9, dir: i % 2 ? -1 : 1, hold: false }); ctx.restore(); }
        if (i % 3 === 1 && K.heart) { ctx.save(); ctx.globalAlpha = ka * w * 0.6; ctx.fillStyle = '#d8402c'; ctx.translate(p.x + 16, p.y - 52 - 4 * Math.sin(clock * 3 + i)); K.heart(ctx, 5); ctx.fill(); ctx.restore(); } } }
    // 下書きのミチたちの声
    var s1 = n > 0 ? L('おかえり、ミチ', 'Welcome back, Michi') : L('けした らくがきも、ここに いるよ', 'Erased doodles live here too'), s2 = L('いっしょに いくよ', 'We\'re coming with you');
    var u1 = t - wakeT; if (u1 > 0 && u1 < 2.4) { var p0 = draftPos(0); bubble(ctx, K.T(s1.ja, s1.en), p0.x + 60, p0.y + 56, a * K.clamp(u1 / 0.3, 0, 1) * K.clamp((2.4 - u1) / 0.4, 0, 1)); }
    var u2 = t - wakeT - 2.2; if (u2 > 0 && u2 < 2.6) { var p1 = draftPos(Math.min(m - 1, 4)); bubble(ctx, K.T(s2.ja, s2.en), p1.x + 20, p1.y + 56, a * K.clamp(u2 / 0.3, 0, 1) * K.clamp((2.6 - u2) / 0.4, 0, 1)); }
  }
  function bubble(ctx, s, x, y, a) { if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.font = '17px ' + F_HAND; var w = ctx.measureText(s).width + 26, h = 30, x0 = Math.min(C.W - w - 10, Math.max(10, x - w / 2)); var B = [[x0, y - h / 2], [x0 + w, y - h / 2 - 2], [x0 + w + 2, y + h / 2], [x0 + 22, y + h / 2 + 1], [x0 + 12, y + h / 2 + 12], [x0 + 12, y + h / 2], [x0 - 1, y + h / 2 - 1]];
    fillP(ctx, B, '#fbfaf4', 0.95); pen(ctx, B, 'rgba(70,72,92,0.8)', 1.4, 1420, true); txt(ctx, s, x0 + w / 2, y + 1, 17, { col: '#3a3448', halo: 0 }); ctx.restore(); }
  // 崖で押す時: 道の下（下のページ）から、鉛筆の手が出てきて、旅人の背中を押す。「せーの！」
  function drawPushHands(ctx, sim, SX, q, u, clock) {
    var T = sim.T, x0 = SX(T.X), y0 = T.y, n = Math.max(3, Math.min(9, q.n || 3)), i, a = K.clamp(u / 0.15, 0, 1) * K.clamp((1.6 - u) / 0.4, 0, 1), en = K.lang === 'en';
    ctx.save(); ctx.globalAlpha = a;
    for (i = 0; i < n; i++) { var hx = x0 - 14 - i * 11 - (i % 2) * 4, gy = sim.g(hx - x0 + T.X); if (gy == null || gy === Infinity) gy = y0 + 10 + i * 4; var rise = K.smooth(K.clamp((u - i * 0.04) / 0.3, 0, 1)), tipY = gy - (16 + 22 * rise) - (i % 3) * 6, tipX = hx + 10 + 6 * rise;
      pen(ctx, [[hx - 2, gy + 26], [hx + 2, gy + 4], [tipX - 4, tipY + 6]], 'rgba(70,72,92,0.75)', 1.8, 1440 + i); pen(ctx, ring(tipX, tipY, 4.5, 5.5, 8), 'rgba(70,72,92,0.8)', 1.3, 1460 + i, true);
      pen(ctx, [[tipX + 3, tipY - 4], [tipX + 7, tipY - 7]], 'rgba(70,72,92,0.6)', 1, 1480 + i); }
    // 紙の やぶれ目（下から手が出てきた所）
    var gy0 = sim.g(T.X - 40); if (gy0 != null && gy0 !== Infinity) pen(ctx, [[x0 - 120, gy0 + 6], [x0 - 90, gy0 + 3], [x0 - 60, gy0 + 7], [x0 - 20, gy0 + 4]], 'rgba(90,96,112,0.5)', 1.2, 1499);
    var w = q.k % 2 ? (en ? 'Heave!' : 'せーの！') : (en ? 'Ho-ho!' : 'よいしょ！'); txt(ctx, w, x0 + 10, y0 - 96 - u * 10, en ? 24 : 30, { col: '#3a3448', halo: 7, rot: -0.06 });
    if (q.n > 0) txt(ctx, (en ? 'pencil me ×' : '下書きのわたし ×') + q.n, x0 + 70, y0 - 64, 16, { col: '#c8341f', halo: 6 });
    var vo = [null, null, L('つぎは、おちないでね', 'Don\'t fall next time'), L('だいじょうぶ、いるよ', 'It\'s okay, we\'re here'), L('いっしょに いこう', 'Let\'s go together')][Math.min(4, q.k)]; if (vo && u > 0.3) bubble(ctx, K.T(vo.ja, vo.en), x0 - 70, y0 - 130, K.clamp((u - 0.3) / 0.2, 0, 1) * K.clamp((1.6 - u) / 0.3, 0, 1));
    ctx.restore();
  }
  // 眠気: いまの絵を ずらして重ねる（ページが二重になる）。まぶたが上下から閉じてくる
  function drawDoze(ctx, sim, lid, clock) {
    var cv = ctx.canvas, px = cv.width / C.W, k = lid, dx = (8 + 22 * k) * Math.sin(clock * 1.7), dy = (3 + 8 * k) * Math.sin(clock * 1.1 + 1), en = K.lang === 'en';
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.18 + 0.3 * k; ctx.drawImage(cv, dx * px, dy * px); ctx.globalAlpha = 0.12 + 0.18 * k; ctx.drawImage(cv, -dx * 0.7 * px, -dy * px * 0.6); ctx.restore();
    // ノートの罫線が、ぐにゃっと うねる
    ctx.save(); ctx.globalAlpha = 0.25 * k; ctx.strokeStyle = '#7f9fc8'; ctx.lineWidth = 1.2; for (var r = 0; r < 6; r++) { var yy = 120 + r * 64; ctx.beginPath(); for (var x = 0; x <= C.W; x += 24) { var y = yy + Math.sin(x * 0.02 + clock * 2 + r) * 10 * k; if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); } ctx.restore();
    // まぶた（上と下から。まつげの線）
    var c = Math.pow(k, 1.4), hT = c * 262, hB = c * 248, i, P = [];
    ctx.save(); ctx.fillStyle = 'rgba(46,36,42,' + (0.25 + 0.6 * c) + ')';
    ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo(C.W + 10, -10); ctx.lineTo(C.W + 10, hT * 0.7); for (i = 24; i >= 0; i--) { var xx = i * C.W / 24, f = Math.sin(i / 24 * PI); ctx.lineTo(xx, hT * (0.7 + 0.3 * f)); P.push([xx, hT * (0.7 + 0.3 * f)]); } ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-10, C.H + 10); ctx.lineTo(C.W + 10, C.H + 10); for (i = 24; i >= 0; i--) { var xb = i * C.W / 24, fb = Math.sin(i / 24 * PI); ctx.lineTo(xb, C.H - hB * (0.7 + 0.3 * fb)); } ctx.closePath(); ctx.fill(); ctx.restore();
    if (c > 0.08) { ctx.save(); ctx.globalAlpha = Math.min(1, c * 2); for (i = 2; i < P.length - 2; i += 2) pen(ctx, [[P[i][0], P[i][1]], [P[i][0] + 3, P[i][1] + 10 + 4 * Math.sin(i)]], '#2a2228', 1.6, 1500 + i); ctx.restore(); }
    // うと… うと…
    var T = sim.T, zx = T.active ? C.NOW_X - 300 : 400; txt(ctx, en ? 'nod… nod…' : 'うと… うと…', 430, Math.max(80, hT + 30), en ? 24 : 28, { col: '#5a4a6a', halo: 7, alpha: Math.min(1, k * 2.2), rot: Math.sin(clock * 2) * 0.05 });
    if (k > 0.3) txt(ctx, en ? 'Thump to wake up!' : 'ドクンで、目を さまして！', 430, Math.min(C.H - 60, C.H - hB - 26), en ? 20 : 22, { col: '#c8341f', halo: 7, alpha: Math.min(1, (k - 0.3) * 3) });
    for (i = 0; i < 3; i++) { var zp = (clock * 0.6 + i / 3) % 1; txt(ctx, 'Z', zx + 40 + i * 16 + zp * 30, T.y - 70 - zp * 60, 14 + i * 4, { col: '#5a6a9a', halo: 4, alpha: Math.min(1, k * 2) * (1 - zp) }); }
  }
  // 一章の大波（神奈川沖の夜）: 波頭が くるっと巻いて、しぶきの爪
  function drawGreatWave(ctx, x, y, s, clock) {
    var P = [], k; for (k = 0; k <= 30; k++) { var u = k / 30; P.push([x - 150 * s + u * 220 * s, y - 70 * s * Math.pow(Math.sin(u * PI * 0.92), 1.6) - 3 * Math.sin(u * 18 + clock * 2)]); }
    var top = P[Math.floor(P.length * 0.8)], cx = top[0] + 6 * s, cy = top[1] + 16 * s, curl = ring(cx, cy, 22 * s, 18 * s, 16, -PI * 0.9, PI * 0.6);
    var body = P.concat([[x + 80 * s, y + 6], [x - 150 * s, y + 6]]); fillP(ctx, body, '#cfe2f2', 0.6); hatch(ctx, body, '#3f6fae', 0.3, 5, 0.9, 1700);
    pen(ctx, P, '#2f5a96', 2.4, 1701); pen(ctx, curl, '#2f5a96', 2, 1702);
    for (k = 0; k < 6; k++) { var a = -PI * 0.7 + k * 0.32, fx = cx + Math.cos(a) * 24 * s, fy = cy + Math.sin(a) * 20 * s; pen(ctx, [[fx, fy], [fx + Math.cos(a + 0.6) * 9 * s, fy + Math.sin(a + 0.6) * 9 * s]], '#2f5a96', 1.4, 1703 + k); ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(fx, fy - 2, 2.4 * s, 0, 7); ctx.fill(); ctx.restore(); }
    for (k = 0; k < 3; k++) pen(ctx, ring(x - 90 * s + k * 40 * s, y - 14 * s - k * 6 * s, 14 * s, 8 * s, 8, PI, TAU), '#3f6fae', 1.2, 1710 + k);
  }
  // 一章の消しゴム（ピンクのゴムに、青い紙のさや。さやには「ミチ」、ゴムには「ママ」）
  function drawEraserCameo(ctx, sim, SX, clock, u) {
    var T = sim.T, k = K.smooth(u / 1.2) * (1 - K.smooth((u - 5.2) / 1.2)), lag = 100 - 20 * Math.min(1, u / 2.5) + 90 * K.smooth((u - 4.6) / 1.6), X = T.X - lag, x = SX(X), gy = sim.trailAt(X); if (gy == null || k <= 0.01) return;
    var rub = Math.sin(clock * 11) * 3, i, en = K.lang === 'en';
    // こすった あと: 道の線の上に、紙の色を重ねる（でも、うすい線が残る）
    ctx.save(); ctx.globalAlpha = 0.75 * k; ctx.strokeStyle = 'rgba(236,240,244,0.95)'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); var f = true; for (var XX = X - 260; XX <= X; XX += 6) { var yy = sim.trailAt(XX); if (yy == null) { f = true; continue; } if (f) { ctx.moveTo(SX(XX), yy); f = false; } else ctx.lineTo(SX(XX), yy); } ctx.stroke();
    ctx.globalAlpha = 0.6 * k; ctx.setLineDash([3, 5]); ctx.strokeStyle = 'rgba(90,96,120,0.8)'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    // けしかす
    ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = 'rgba(200,150,150,0.8)'; for (i = 0; i < 8; i++) { var cxp = x - 10 - H(i, Math.floor(clock * 6), 3) * 50, cyp = gy + 4 + H(i, 2, Math.floor(clock * 6)) * 8; ctx.beginPath(); ctx.ellipse(cxp, cyp, 2.6, 1.6, H(i, 4, 5) * 3, 0, 7); ctx.fill(); } ctx.restore();
    // 消しゴム本体（小さく。こする）
    var bow = Math.sin(PI * K.clamp((u - 3.6) / 0.9, 0, 1)) * 0.35; ctx.save(); ctx.globalAlpha = k; ctx.translate(x + rub, gy - 30); ctx.rotate(-0.12 + rub * 0.01 + bow); var w = 92, h = 54;
    var R = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]; fillP(ctx, R, '#f2a7a4', 1); hatch(ctx, R, '#d98284', 0.5, 3, 0.6, 1520); pen(ctx, R, '#8a3b43', 1.8, 1521, true);
    var Sl = [[-w / 2 - 2, -h / 2 - 2], [w * 0.12, -h / 2 - 2], [w * 0.12, h / 2 + 2], [-w / 2 - 2, h / 2 + 2]]; fillP(ctx, Sl, '#3a67ad', 1); fillP(ctx, [[-w / 2 - 2, -8], [w * 0.12, -8], [w * 0.12, 8], [-w / 2 - 2, 8]], '#f4efe2', 1); pen(ctx, Sl, '#172b55', 1.4, 1522, true);
    ctx.fillStyle = '#c8402f'; ctx.fillRect(-w / 2 - 2, -8, w * 0.62 + 2, 2.2); ctx.fillRect(-w / 2 - 2, 6, w * 0.62 + 2, 2.2);
    txt(ctx, en ? 'MICHI' : 'ミチ', -w * 0.18, 0, en ? 12 : 15, { col: '#2a3560', halo: 0 }); txt(ctx, en ? 'MOM' : 'ママ', w * 0.32, 1, en ? 13 : 16, { col: '#2f8a4a', halo: 0 });
    ctx.restore();
    // ひとこと
    if (u > 1.4 && u < 4.6) { var ta = K.clamp((u - 1.4) / 0.4, 0, 1) * K.clamp((4.6 - u) / 0.5, 0, 1); txt(ctx, en ? 'Erased, but the mark stays.' : 'けしても、あとが のこる', x + 30, gy - 92, en ? 15 : 17, { col: '#3a3448', halo: 6, alpha: ta * k, rot: -0.03 }); txt(ctx, en ? '…no more chasing.' : '……もう、おいかけないよ', x + 44, gy - 68, en ? 13 : 14, { col: '#8a3b43', halo: 5, alpha: ta * k }); }
    // こすった あとから、小さな下書きのミチが 起きて、手をふる
    if (u > 2.2 && K.actor && K.actor.michi) for (i = 0; i < 2; i++) { var dxp = x - 60 - i * 50, gy2 = sim.trailAt(X - 60 - i * 50); if (gy2 == null) continue; var w2 = K.clamp((u - 2.2 - i * 0.4) / 0.6, 0, 1); ctx.save(); ctx.globalAlpha = 0.4 * w2 * k; ctx.filter = 'grayscale(1) contrast(0.7) brightness(1.25)'; K.actor.michi(ctx, dxp, gy2 + 0.5, { still: true, wave: true, smile: true, t: clock, boil: Math.floor(clock * 6) + i, scale: 0.8, hold: false }); ctx.restore(); }
  }

  // ---------- 美術室の物（道の上。原点はその物の真下の道、上が −y） ----------
  // 筆洗バケツ: 青いプラスチック、三つの部屋に にごった色水。筆が二本
  function drawFude(ctx, o, sim, t, i) {
    var w = o.w, h = o.h, sl = Math.sin(sim.tReal * 3 + i) * 1.4, k;
    var B = [[-w / 2, -h + 4], [w / 2, -h + 4], [w / 2 - 4, 0], [-w / 2 + 4, 0]];
    pen(ctx, [[-w / 2 + 8, -h + 6], [-w / 2 - 2, -h - 14]], '#b8864a', 3, 1800 + i); pen(ctx, [[-w / 2 - 2, -h - 14], [-w / 2 - 5, -h - 21]], '#3a2a20', 2.4, 1801 + i);
    pen(ctx, [[w / 2 - 9, -h + 6], [w / 2 + 3, -h - 10]], '#d8a86a', 2.4, 1802 + i); pen(ctx, [[w / 2 + 3, -h - 10], [w / 2 + 6, -h - 16]], '#c8341f', 2.2, 1803 + i);
    fillP(ctx, B, '#5f9fe0', 0.92); hatch(ctx, B, '#2f5f9a', 0.35, 3, 0.6, 1804 + i);
    var WC = ['#9a7fb0', '#8fb07a', '#c8a070'];
    for (k = 0; k < 3; k++) { var x0 = -w / 2 + 3 + k * (w - 6) / 3, x1 = x0 + (w - 6) / 3 - 2; ctx.save(); ctx.globalAlpha *= 0.9; ctx.fillStyle = WC[k]; ctx.beginPath(); ctx.ellipse((x0 + x1) / 2, -h + 6 + sl * (k - 1) * 0.6, (x1 - x0) / 2, 2.6, 0, 0, 7); ctx.fill(); ctx.restore(); }
    pen(ctx, [[-w / 6, -h + 4], [-w / 6 + 1, -2]], '#1f3f72', 1.1, 1805 + i); pen(ctx, [[w / 6, -h + 4], [w / 6 - 1, -2]], '#1f3f72', 1.1, 1806 + i);
    pen(ctx, B, '#1f3f72', 1.6, 1807 + i, true); pen(ctx, [[-w / 2 - 2, -h + 4], [w / 2 + 2, -h + 4]], '#1f3f72', 2.2, 1808 + i);
    // 取っ手
    pen(ctx, ring(0, -h + 4, w * 0.36, 9, 10, PI, TAU), '#2f5f9a', 1.6, 1809 + i);
  }
  // イーゼル（木の三脚）に、描きかけの りんごのデッサン
  function drawEasel(ctx, o, sim, t, i) {
    var w = o.w, h = o.h, ly = -h * 0.36;
    pen(ctx, [[-w / 2 - 2, 0], [-3, -h - 4]], '#a8783e', 2.6, 1890 + i); pen(ctx, [[w / 2 + 2, 0], [3, -h - 4]], '#a8783e', 2.6, 1891 + i); pen(ctx, [[2, 0], [0, -h * 0.7]], '#8a6230', 1.8, 1892 + i);
    var Cv = [[-w / 2 + 1, ly], [w / 2 - 1, ly - 1], [w / 2 - 2, -h + 2], [-w / 2 + 2, -h + 3]]; fillP(ctx, Cv, '#fbf7ec', 1); pen(ctx, Cv, '#6a5a40', 1.3, 1893 + i, true);
    pen(ctx, [[-w / 2 - 3, ly + 1], [w / 2 + 3, ly]], '#8a6230', 2.4, 1894 + i);
    var ax = 0, ay = (ly - h + 2) / 2 + 2, Ap = ring(ax, ay, 7, 6.4, 14); hatch(ctx, ring(ax + 2, ay + 1, 5, 5, 10), '#5a5866', 0.35, 2, 0.9, 1895 + i); pen(ctx, Ap, '#4a4c58', 1.1, 1896 + i, true); pen(ctx, [[ax, ay - 6], [ax + 1, ay - 9]], '#4a4c58', 1, 1897 + i);
    pen(ctx, [[ax - 9, ay + 7], [ax + 9, ay + 7]], 'rgba(74,76,88,0.5)', 0.9, 1898 + i);
  }
  // 美術室の石膏像（ブルータスのような胸像）。台の上。旅人が近づくと、白い目に 黒目が出て こちらを見る
  function drawBust(ctx, o, sim, t, i) {
    var w = o.w, h = o.h, look = bustLook(sim, o), v = vOf(sim);
    if (look && !v.girOn) { v.girOn = true; v.gir = sim.tReal; var A = aud(); if (A) A.sx('swish', { v: 0.16, rate: 0.7 }); } else if (!look) v.girOn = false;
    var P0 = [[-w / 2 - 3, -14], [w / 2 + 3, -14], [w / 2 + 3, 0], [-w / 2 - 3, 0]]; fillP(ctx, P0, '#c8a47a', 0.95); hatch(ctx, P0, '#8a6a40', 0.35, 3, 0.2, 1820 + i); pen(ctx, P0, '#5a4a30', 1.4, 1821 + i, true);
    var Ch = [[-w / 2, -14], [w / 2, -14], [w / 2 - 1, -24], [w * 0.2, -34], [-w * 0.2, -34], [-w / 2 + 1, -24]]; fillP(ctx, Ch, '#f4f1ea', 1); hatch(ctx, [[2, -14], [w / 2, -14], [w / 2 - 1, -24], [w * 0.2, -34], [2, -34]], '#8a8898', 0.3, 3, 1.0, 1822 + i); pen(ctx, Ch, '#5a5866', 1.4, 1823 + i, true);
    var Nk = [[-6, -34], [6, -34], [5, -40], [-5, -40]]; fillP(ctx, Nk, '#f4f1ea', 1); pen(ctx, [[-6, -34], [-5, -40]], '#5a5866', 1.1, 1824 + i); pen(ctx, [[6, -34], [5, -40]], '#5a5866', 1.1, 1825 + i);
    var hy = -h + 12, Hd = ring(0, hy, 11, 13, 16); fillP(ctx, Hd, '#f6f3ec', 1); hatch(ctx, ring(4, hy, 7, 12, 10, -PI / 2, PI / 2), '#8a8898', 0.3, 2.6, 1.0, 1826 + i); pen(ctx, Hd, '#5a5866', 1.4, 1827 + i, true);
    // 巻き毛
    for (var k = 0; k < 6; k++) { var a = PI + k * PI / 5; pen(ctx, ring(Math.cos(a) * 9, hy + Math.sin(a) * 11 - 1, 3.2, 3, 7), '#6a6876', 1, 1830 + k + i * 7, true); }
    // 顔: 鼻すじ・口。目は白いまま（近づくと 黒目）
    pen(ctx, [[1, hy - 2], [3, hy + 4], [0, hy + 5]], '#6a6876', 1, 1840 + i); pen(ctx, [[-3, hy + 8], [3, hy + 8]], '#6a6876', 1, 1841 + i);
    pen(ctx, ring(-4.5, hy - 1, 2.8, 1.6, 8), '#6a6876', 0.9, 1842 + i, true); pen(ctx, ring(4.5, hy - 1, 2.8, 1.6, 8), '#6a6876', 0.9, 1843 + i, true);
    if (look) { var T = sim.T, dir = T.X < sim.obsX(o) ? -1.4 : 1.4; ctx.save(); ctx.fillStyle = '#1a1820'; ctx.beginPath(); ctx.arc(-4.5 + dir, hy - 0.6, 1.4, 0, 7); ctx.arc(4.5 + dir, hy - 0.6, 1.4, 0, 7); ctx.fill(); ctx.restore(); pen(ctx, [[-8, hy - 5], [-2, hy - 3.6]], '#3a3848', 1.2, 1844 + i); pen(ctx, [[8, hy - 5], [2, hy - 3.6]], '#3a3848', 1.2, 1845 + i); }
  }
  // 絵の具のチューブ（赤）。おしりを ぎゅっと しぼって、赤い絵の具が もりっと出ている
  function drawTube(ctx, o, sim, t, i) {
    var w = o.w, h = o.h, wob = Math.sin(sim.tReal * 4 + i) * 0.6;
    var Tb = [[-w / 2 + 12, -14], [w / 2 - 6, -10], [w / 2, -4], [w / 2 - 6, 0], [-w / 2 + 12, -2]]; fillP(ctx, Tb, '#e6e8ec', 1); hatch(ctx, Tb, '#9aa0ac', 0.35, 3, 0.3, 1850 + i);
    var Lb = [[-w / 2 + 16, -13], [w / 2 - 12, -10.5], [w / 2 - 12, -1], [-w / 2 + 16, -2]]; fillP(ctx, Lb, '#d8402c', 0.92); pen(ctx, Tb, '#4a4c58', 1.4, 1851 + i, true);
    txt(ctx, K.T('あか', 'RED'), 1, -6, 9, { col: '#fff8ee', halo: 0 });
    pen(ctx, [[w / 2 - 4, -11], [w / 2 + 2, -8], [w / 2 - 2, -4], [w / 2 + 3, -1]], '#4a4c58', 1.2, 1852 + i);
    // キャップの口から、もりっと
    var Bl = []; for (var k = 0; k <= 14; k++) { var a = PI + k / 14 * PI, rr = 9 + 3 * Math.sin(k * 1.7 + i); Bl.push([-w / 2 + 8 + Math.cos(a) * rr, -2 + Math.sin(a) * (h - 2) * (0.75 + 0.25 * Math.abs(Math.cos(a * 1.5))) + wob]); }
    fillP(ctx, Bl, '#e0402c', 1); pen(ctx, Bl, '#8a2418', 1.4, 1853 + i, true); pen(ctx, [[-w / 2 + 5, -h + 8], [-w / 2 + 9, -h + 4]], 'rgba(255,220,210,0.9)', 2, 1854 + i);
  }
  // 破れ目（紙のやぶれ）と、すべってきて止まる トレーシングペーパー
  function drawTear(ctx, sim, SX, clock) {
    var pp = sim.pp, pen9 = sim.penX(), g0 = TEAR.G0 * SC, g1 = TEAR.G1 * SC, x0 = SX(g0), x1 = SX(g1), i; if (x1 < -80 || x0 > C.W + 80) return;
    var ly = sim.trailAt(Math.min(pen9 - 2, g0 - 8)); if (ly == null || pen9 < g0 - 8) ly = sim.dotY;
    // やぶれ目: 上から下まで、ぎざぎざの紙のふち（向こうの机が少し見える）
    ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = '#d9d2c2'; ctx.beginPath(); var L9 = [], R9 = [];
    for (i = 0; i <= 18; i++) { var yy = C.TOP + (C.BOT + 40 - C.TOP) * i / 18; L9.push([x0 + (H(i, 1, 1360) - 0.5) * 10 + 3 * Math.sin(i * 1.3), yy]); R9.push([x1 + (H(i, 2, 1360) - 0.5) * 10 - 3 * Math.sin(i * 1.1), yy]); }
    ctx.moveTo(L9[0][0], L9[0][1]); L9.forEach(function (p) { ctx.lineTo(p[0], p[1]); }); for (i = R9.length - 1; i >= 0; i--) ctx.lineTo(R9[i][0], R9[i][1]); ctx.closePath(); ctx.fill(); ctx.restore();
    hatch(ctx, L9.concat(R9.slice().reverse()), '#8a7a60', 0.16, 6, 0.8, 1361);
    pen(ctx, L9, 'rgba(90,86,80,0.7)', 1.4, 1362); pen(ctx, R9, 'rgba(90,86,80,0.7)', 1.4, 1363);
    if (pen9 < SH.A) return;
    // すべってくる紙（線の先の位置だけで 場所が決まる）
    var shx = sheetX(pen9), sx0 = SX(shx), sx1 = sx0 + SH.W, sy = ly - 30, S2 = [[sx0, sy], [sx1, sy - 3], [sx1 + 2, ly + 46], [sx0 - 2, ly + 48]];
    fillP(ctx, S2, '#fbfcfd', 0.62); hatch(ctx, S2, '#c2cbd8', 0.3, 4, 0.9, 1310); pen(ctx, S2, 'rgba(80,86,104,0.7)', 1.4, 1311, true);
    if (!pp.pinned) { for (i = 0; i < 3; i++) pen(ctx, [[sx1 + 10 + i * 14, sy + 10 + i * 12], [sx1 + 34 + i * 16, sy + 10 + i * 12]], 'rgba(80,86,104,0.5)', 1.3, 1312 + i); txt(ctx, K.T('すーっ', 'whoosh'), sx1 + 40, sy - 12, 16, { col: '#3a3448', halo: 5, rot: -0.05 }); }
    else { // セロハンテープで とめた
      fillP(ctx, [[sx0 + 6, sy - 7], [sx0 + 30, sy - 9], [sx0 + 31, sy + 4], [sx0 + 7, sy + 6]], '#f6efc8', 0.7); fillP(ctx, [[sx1 - 26, ly + 38], [sx1 - 2, ly + 36], [sx1 - 1, ly + 49], [sx1 - 25, ly + 51]], '#f6efc8', 0.7);
      // 紙のはしに、手書きの 寸足らず「←たりない→」
      var gx0 = sx1, gx1 = x1, ay = ly - 48; if (gx1 - gx0 > 20) { pen(ctx, [[gx0 + 4, ay], [gx1 - 4, ay]], 'rgba(200,52,31,0.7)', 1.4, 1316); pen(ctx, [[gx0 + 10, ay - 5], [gx0 + 4, ay], [gx0 + 10, ay + 5]], 'rgba(200,52,31,0.7)', 1.4, 1317); pen(ctx, [[gx1 - 10, ay - 5], [gx1 - 4, ay], [gx1 - 10, ay + 5]], 'rgba(200,52,31,0.7)', 1.4, 1318); txt(ctx, K.T('たりない', 'short'), (gx0 + gx1) / 2, ay - 12, 13, { col: '#c8341f', halo: 5 }); } }
  }
  // 波の下書き: まだ線のない帯の上に、下書きのミチが 鉛筆で うすく「ここに波」を描いておく（帯のまん中・いまの線の高さ）
  function drawWaveDrafts(ctx, sim, SX, clock) {
    if (!sim.waveZones || sim.ending) return; var pen9 = sim.penX(), zs = sim.waveZones(300), i;
    for (i = 0; i < zs.length; i++) { var z = zs[i]; if (z.kind === 'under' || z.done || z.miss) continue; var zc = (z.z0 + z.z1) / 2; if (zc < pen9 + 30) continue; var x = SX(zc); if (x > C.W + 20) continue;
      var y = sim.dotY, hh = z.lv === 2 ? 40 : 26, a = 0.38 + 0.12 * Math.sin(clock * 3 + i), P = [[x - 14, y], [x - 7, y + 3], [x - 3, y - 2], [x, y - hh], [x + 4, y + 9], [x + 8, y - 1], [x + 14, y]];
      ctx.save(); ctx.globalAlpha = a; ctx.setLineDash([3, 3]); pen(ctx, P, 'rgba(70,72,92,0.9)', 1.6, 1870 + i); ctx.setLineDash([]); if (z.lv === 2) { ctx.fillStyle = 'rgba(70,72,92,0.8)'; ctx.beginPath(); ctx.arc(x, y - hh - 5, 2.2, 0, 7); ctx.fill(); }
      // 鉛筆の先（下書きのミチが いま描いている）
      pen(ctx, [[x + 18, y - hh - 4], [x + 6, y - hh + 10]], 'rgba(70,72,92,0.8)', 2.2, 1880 + i); ctx.restore(); }
  }

  // ---------- 景色の描き足し（tracing はこのページだけの景色） ----------
  function rpen(c, pts, r, col, a, w, close) { var k, i; c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; for (k = 0; k < 2; k++) { c.strokeStyle = K.wc.rgba(col, a * (k ? 0.5 : 1)); c.lineWidth = w * (k ? 0.7 : 1); c.beginPath(); for (i = 0; i < pts.length; i++) { var x = pts[i][0] + (r() - 0.5) * w * 1.2, y = pts[i][1] + (r() - 0.5) * w * 1.2; if (i) c.lineTo(x, y); else c.moveTo(x, y); } if (close) c.closePath(); c.stroke(); } c.restore(); }
  function rhatch(c, pts, r, col, a, gap, ang) { var i, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (i = 0; i < pts.length; i++) { x0 = Math.min(x0, pts[i][0]); x1 = Math.max(x1, pts[i][0]); y0 = Math.min(y0, pts[i][1]); y1 = Math.max(y1, pts[i][1]); }
    c.save(); path(c, pts); c.clip(); c.globalCompositeOperation = 'multiply'; c.strokeStyle = K.wc.rgba(col, a); c.lineWidth = 2; c.lineCap = 'round'; var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 3, ca = Math.cos(ang), sa = Math.sin(ang), d; c.beginPath(); for (d = -R; d <= R; d += gap) { var j = (r() - 0.5) * gap * 0.6; c.moveTo(cx - ca * R - sa * (d + j), cy - sa * R + ca * (d + j)); c.lineTo(cx + ca * R - sa * (d + j), cy + sa * R + ca * (d + j)); } c.stroke(); c.restore(); }
  function rtext(c, s, x, y, size, col, a, al) { c.save(); c.globalAlpha = a; c.fillStyle = col; c.font = size + 'px ' + F_HAND; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); c.restore(); }
  var SUBJ = [['国語', '#ef7f6f'], ['数学', '#7fc0ea'], ['英語', '#9ccf7a'], ['理科', '#f2cf3e'], ['社会', '#f2a65a'], ['音楽', '#b89be0'], ['美術', '#f39abb'], ['体育', '#8fd0c0']];
  // 時間割（金曜日。五時間目は美術）
  function timetable(c, r) { var B = [[-96, -84], [96, -86], [98, 84], [-94, 86]], i, j; c.save(); c.fillStyle = 'rgba(253,252,246,0.9)'; path(c, B); c.fill(); c.restore(); rpen(c, B, r, '#5d6270', 0.5, 1, true); c.fillStyle = K.wc.rgba('#f6efc8', 0.8); c.fillRect(-18, -94, 36, 14);
    rtext(c, '時間割', 0, -70, 14, '#3a3d5a', 0.85); var days = ['月', '火', '水', '木', '金'], T = [[0, 1, 2, 4, 5, 7], [1, 0, 3, 2, 7, 4], [2, 4, 1, 0, 6, 3], [3, 1, 0, 2, 4, 5], [1, 0, 2, 3, 6, 7]];
    for (i = 0; i < 5; i++) { rtext(c, days[i], -60 + i * 32, -50, 11, '#3a3d5a', 0.8); for (j = 0; j < 6; j++) { var x = -74 + i * 32, y = -40 + j * 20, s = SUBJ[T[i][j]], cell = [[x, y], [x + 28, y], [x + 28, y + 17], [x, y + 17]]; rhatch(c, cell, r, s[1], 0.55, 2.6, 0.7); rpen(c, cell, r, '#5d6270', 0.3, 0.7, true); rtext(c, s[0], x + 14, y + 9, 9, '#3a3448', 0.85); } }
    for (j = 0; j < 6; j++) rtext(c, String(j + 1), -86, -31 + j * 20, 9, '#5d6270', 0.7); rpen(c, ring(-74 + 4 * 32 + 14, -40 + 4 * 20 + 9, 20, 12, 18), r, '#d8402c', 0.8, 1.4, true); }
  // 壁の時計（13時50分ごろ）
  function wallClock(c, r) { var R = 30, i; c.save(); c.fillStyle = 'rgba(253,252,246,0.92)'; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill(); c.restore(); rpen(c, ring(0, 0, R, R, 26), r, '#5d6270', 0.7, 1.4, true); rpen(c, ring(0, 0, R + 4, R + 4, 26), r, '#b8862a', 0.5, 2, true);
    for (i = 0; i < 12; i++) { var a = i / 12 * TAU; rpen(c, [[Math.cos(a) * (R - 3), Math.sin(a) * (R - 3)], [Math.cos(a) * (R - 7), Math.sin(a) * (R - 7)]], r, '#3a3d5a', 0.6, 1); }
    var hA = (1 + 50 / 60) / 12 * TAU - PI / 2, mA = 50 / 60 * TAU - PI / 2; rpen(c, [[0, 0], [Math.cos(hA) * 15, Math.sin(hA) * 15]], r, '#2a2a36', 0.85, 2.2); rpen(c, [[0, 0], [Math.cos(mA) * 23, Math.sin(mA) * 23]], r, '#2a2a36', 0.85, 1.4); }
  // 12色の色鉛筆の缶（ふたが あいている）
  var PC12 = ['#ef4f4f', '#f2a65a', '#f2cf3e', '#b8d84a', '#4fae5a', '#4fc0c0', '#4f8fe0', '#2f4f9a', '#9a6ad0', '#e05a9a', '#8a5a3a', '#3a3a44'];
  function pencilTin(c, r) { var B = [[-150, -18], [150, -18], [150, 20], [-150, 20]], i; c.save(); c.fillStyle = K.wc.rgba('#d8dde4', 0.95); path(c, B); c.fill(); c.restore(); rhatch(c, B, r, '#8a94a4', 0.25, 3, 0.2); rpen(c, B, r, '#4a5060', 0.6, 1.2, true);
    for (i = 0; i < 12; i++) { var x = -140 + i * 24, P = [[x, -12], [x + 18, -12], [x + 18, 6], [x, 6]]; c.save(); c.fillStyle = K.wc.rgba(PC12[i], 0.9); path(c, P); c.fill(); c.restore(); rpen(c, P, r, '#3a3a44', 0.4, 0.7, true); var Cn = [[x, -12], [x + 9, -24], [x + 18, -12]]; c.save(); c.fillStyle = K.wc.rgba('#e6c595', 0.95); path(c, Cn); c.fill(); c.fillStyle = PC12[i]; c.beginPath(); c.moveTo(x + 6, -20); c.lineTo(x + 9, -24); c.lineTo(x + 12, -20); c.fill(); c.restore(); }
    rtext(c, 'COLOR 12', 0, 14, 9, '#4a5060', 0.8); }
  if (K.THEMES && K.THEMES.tracing && K.wc) {
    var th = K.THEMES.tracing, far0 = th.far, mid0 = th.mid, near0 = th.near, wc = K.wc;
    th.far = function (x, W, H0, r) {
      far0(x, W, H0, r);
      // 窓からの 夕方の光（だいだい色の水彩）
      wc.put(x, W, 1120, 200, 91, function (c, q) { var P = [[-200, 40], [200, 30], [190, 300], [-210, 320]]; c.save(); c.globalCompositeOperation = 'multiply'; var g = c.createLinearGradient(0, 30, 0, 320); g.addColorStop(0, 'rgba(250,196,120,0.38)'); g.addColorStop(1, 'rgba(250,220,170,0)'); c.fillStyle = g; path(c, P); c.fill(); c.restore(); });
      wc.put(x, W, 760, 110, 92, function (c, q) { c.translate(0, 110); timetable(c, q); });
      wc.put(x, W, 300, 40, 93, function (c, q) { c.translate(0, 64); wallClock(c, q); });
      // 付せん（色）
      [[150, 300, '#f2cf3e', -0.08], [980, 380, '#f39abb', 0.06], [560, 60, '#9ccf7a', 0.03]].forEach(function (d, i) { wc.put(x, W, d[0], 40, 94 + i, function (c, q) { c.translate(0, d[1]); c.rotate(d[3]); var B = [[-26, -16], [26, -16], [26, 16], [-26, 16]]; c.save(); c.fillStyle = wc.rgba(d[2], 0.7); path(c, B); c.fill(); c.restore(); rhatch(c, B, q, d[2], 0.4, 3, 0.2); rpen(c, B, q, '#6a5a3a', 0.35, 0.8, true); }); });
    };
    th.mid = function (x, W, H0, r) {
      mid0(x, W, H0, r);
      // 青いボールペンの らくがき（ねこ）と、蛍光ペンのあと
      wc.put(x, W, 560, 50, 101, function (c, q) { c.translate(0, 230); var P = ring(0, 0, 20, 16, 16); rpen(c, P, q, '#2f4f9a', 0.7, 1.2, true); rpen(c, [[-16, -8], [-12, -24], [-4, -14]], q, '#2f4f9a', 0.7, 1.2); rpen(c, [[16, -8], [12, -24], [4, -14]], q, '#2f4f9a', 0.7, 1.2); c.fillStyle = '#2f4f9a'; c.beginPath(); c.arc(-6, -2, 1.6, 0, 7); c.arc(6, -2, 1.6, 0, 7); c.fill(); rpen(c, [[20, 6], [36, 0], [40, -10]], q, '#2f4f9a', 0.6, 1.1); });
      wc.put(x, W, 900, 90, 102, function (c, q) { c.translate(0, 80); var B = [[-80, -8], [80, -10], [80, 8], [-80, 10]]; c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(255,170,200,0.4)'; path(c, B); c.fill(); c.restore(); });
    };
    th.near = function (x, W, H0, r) {
      near0(x, W, H0, r);
      wc.put(x, W, 470, 160, 111, function (c, q) { c.translate(0, 512); c.rotate(0.02); pencilTin(c, q); });
    };
    // うしろの空: 一章の綱と、月が、紙の上を流れていく（毎コマ。うすく）
    th.behind = function (c, sim, clock, SX) {
      if (!sim || !sim.stage || sim.stage.id !== '18') return; var t = sim.stageT(), k, i;
      // 綱（ナイアガラの夜）: 24〜30 秒
      var ka = K.clamp((t - 24) / 1, 0, 1) * (1 - K.clamp((t - 29) / 1.2, 0, 1)); if (ka > 0) { var x0 = 980 - (t - 24) * 70, sw = Math.sin(clock * 1.3) * 10, P = []; for (k = 0; k <= 20; k++) { var u = k / 20; P.push([x0 - 520 + u * 900, 96 + 60 * u + 30 * Math.sin(u * PI) + sw * Math.sin(u * PI)]); }
        c.save(); c.globalAlpha = 0.5 * ka; pen(c, P, '#8a6a40', 2.2, 1600); var m = P[12]; pen(c, [[m[0], m[1]], [m[0], m[1] - 22]], '#5a5a66', 1.6, 1601); pen(c, ring(m[0], m[1] - 27, 4, 4.6, 8), '#5a5a66', 1.3, 1602, true); pen(c, [[m[0] - 26, m[1] - 16 + sw * 0.2], [m[0] + 26, m[1] - 16 - sw * 0.2]], '#5a5a66', 1.3, 1603); c.restore(); }
      // 月（静かの海の夜。裏に 100）: 32〜38 秒
      var km = K.clamp((t - 32.4) / 1, 0, 1) * (1 - K.clamp((t - 37.6) / 1.2, 0, 1)); if (km > 0) { var mx = 1060 - (t - 32.4) * 110, my = 150 + Math.sin(t * 0.8) * 10, R = 70, flip = Math.cos((t - 32.4) * 1.1);
        c.save(); c.globalAlpha = 0.7 * km; c.translate(mx, my); c.scale(0.3 + 0.7 * Math.abs(flip), 1); var Mp = ring(0, 0, R, R, 30); fillP(c, Mp, flip > 0 ? '#f8eec0' : '#ead8a0', 0.85); hatch(c, Mp, '#e8c860', 0.35, 4, 0.8, 1609); pen(c, Mp, '#8a7a40', 2, 1610, true);
        if (flip > 0) { for (i = 0; i < 6; i++) pen(c, ring((H(i, 1, 9) - 0.5) * R * 1.1, (H(i, 2, 9) - 0.5) * R * 1.1, 7 + H(i, 3, 9) * 9, 6 + H(i, 3, 9) * 7, 10), '#a89a60', 1.2, 1611 + i, true); pen(c, [[-12, 18], [-8, 12], [-3, 18]], '#6a6040', 1.4, 1620); }
        else { txt(c, '100', 0, 6, 40, { col: '#8a7a40', halo: 0 }); pen(c, ring(0, 0, R * 0.8, R * 0.8, 24), '#a89a60', 1, 1621, true); } c.restore(); }
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
