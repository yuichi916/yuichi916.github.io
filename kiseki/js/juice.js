// くせになる所（章ごとに次元に合わせて ちがう）。sim の 1 刻みの終わりに、その刻みの出来事（this.ev）を見て決める
//   つなぎ（sim.chain）が 8 になると、その章のフィーバー（7 秒。光を取ると 0.7 秒のびる。取りそこねても止めない）:
//     一章「線」（1次元）  一直線！  旅人が線をレールのように すべる（時間 ×1.4）。同じ高さに並ぶ「光の列」が飛んでくる。
//                                 ハートを列の高さに近づけると カチッと吸いつき、まっすぐ一気に取れる（列をそろえると つなぎ +2）
//                                 つなぎがのびる所: ぴったり（ハートが光のまん中を通る）・くうちゅう
//     二章「紙」（2次元）  ドキドキ！ ノートが ぱらぱら めくれ、落書きの友だちが応援する。鼓動（bpm）が上がるほど紙が速く流れる（ふだんから）
//                                 つなぎがのびる所: 拍に ぴったり（合図のまん中で押す）・くうちゅう
//     三章「空」（3次元）  光速！   星のトンネル（奥行きのある星の線）。速さは波乗り（js/space.js）
//                                 つなぎがのびる所: ナイスキャッチ・くうちゅう
//   どの章も、フィーバー中は灯（二章は息）が減らない・取った光は 1.5 倍
//   ハートの下に、その章の形のつなぎの印（一章 定規の目盛り・二章 小さなハート・三章 速さの目盛り）
(function (root) {
  'use strict';
  var K = root.K, C = K.C, P = K.Sim.prototype, J = K.Juice = {}, FEVER_N = 8, FEVER_T = 7, CENTER = 9, ROW_N = 4, ROW_GAP = 52, SNAP = 18, ROWS_FEVER = 2, ROWS_PAGE = 4;
  // 坂の勢い（一章・二章・三章の地上）: 紙（時間）の速さが、旅人の今の速さについていく。坂を下って速くなれば紙も速く、上りで遅くなれば少し遅く。
  //   旅人の勢いは、ふだんどおり少しずつ ふつうの速さへ戻る（摩擦）ので、紙もいっしょに ふつうへ戻る。遅れ（lag）が ふつうより大きい・小さい分も少し直す
  //   遅い方は ×0.94 まで（遅くすると 同じ手の動きで線が急になり、崖を登れなくなる）。速い方は ×1.8 まで
  var MOM_MIN = 0.94, MOM_MAX = 1.8, MOM_KP = 0.7;
  K.JUICE = { FEVER_N: FEVER_N, FEVER_T: FEVER_T, MOM_MAX: MOM_MAX, MOM_MIN: MOM_MIN };
  function chOf(sim) { return sim.stage.ch || 1; }
  // 時間の流れ（紙の速さ）を変えてよい面か（決まった時刻で動く仕掛けの面は変えない）
  P.flowOK = function () { var st = this.stage; return !st.boss && !st.eraser && !st.zeno && !st.chasers && !st.birds && !st.flow && !st.sup && !st.noFlow && !(this.sp && this.sp.surf) && !this.v3; };
  // 坂の勢いを使ってよい面か（消しゴム・ゼノン・宇宙・回る面は、時間の決まりが ちがうので使わない）
  P.slopeOK = function () { var st = this.stage; return !st.boss && !st.eraser && !st.zeno && !st.noSlope && !this.sp && !this.v3; };
  // 時刻で動く仕掛け（落ちてくる言葉・黒い鳥・線の上のだれか）が近い間は、坂の勢いを使わない（ふつうの速さで、決まった時刻に間に合うように）
  P.slopeCalm = function () {
    var a = this.T.X - 80, b = this.penX() + 220, i, w;
    for (i = 0; i < this.words.length; i++) { w = this.words[i]; if (w.X1 > a && w.X0 < b) return true; }
    for (i = 0; i < this.birds.length; i++) { w = this.birds[i]; if (w.state !== 1 && w.X > a - 120 && w.X < b) return true; }
    for (i = 0; i < this.chasers.length; i++) if (this.chasers[i].on && !this.chasers[i].gone) return true;
    return false;
  };
  // 坂の勢い（1 刻みごと）。fb = フィーバーや鼓動で決まる ふだんの速さの倍率
  P.momStep = function (j, fb) {
    var T = this.T, m = j.mom, tgt = 1;
    if (this.slopeOK() && T.active && !T.arrived && !this.teachHold && !this.slopeCalm()) { var u = T.slip || T.down > 0 ? 0 : T.u, lag = this.penX() - T.X; tgt = K.clamp((u + MOM_KP * (this.L0 - lag)) / (C.SCROLL * fb), MOM_MIN, MOM_MAX); }
    if ((T.rail || T.pull != null) && K.Loops) tgt = K.Loops.SLOW; // 輪を回っている間は、紙を ゆっくり（見せ場）
    m += (tgt - m) * (1 - Math.exp(-C.DT / (tgt > m ? 0.18 : 0.35))); j.mom = m;
    // 勢いがついた・坂がきつい（字と音。何度も出さない）
    if (m > 1.35 && !j.rushOn && this.tReal - j.rushT > 2.5) { j.rushOn = true; j.rushT = this.tReal; this.emit('rush', T.X, T.y, { m: m }); } else if (m < 1.15) j.rushOn = false;
    if (m < 0.955 && T.onGround && !j.heaveOn && this.tReal - j.heaveT > 4) { j.heaveOn = true; j.heaveT = this.tReal; this.emit('heave', T.X, T.y); } else if (m > 0.985) j.heaveOn = false;
    return m;
  };
  // 1 刻みの時間の流れの倍率（sim.step が紙の進みにかける）。旅人の ふだんの速さは、フィーバーや鼓動の分（sim.flowBase）にだけ ついていく
  P.flowStep = function () {
    var j = this.jc || this.juiceInit(), fb = 1, ch = chOf(this);
    if (this.flowOK()) { if (ch === 2 && this.wave) fb = 1 + 0.28 * K.clamp((this.bpm - 105) / 55, 0, 1) + (j.on ? 0.15 : 0); else if (j.on) fb = 1.4; }
    // 旅人が遅れはじめたら、速さを ふつうへ戻す（ついてこられる間だけ速い）
    if (fb > 1 && this.T.active) { var lag = this.penX() - this.T.X, kk = K.clamp(1 - (lag - this.L0 * 1.05) / (this.L0 * 0.35), 0, 1); fb = 1 + (fb - 1) * kk; }
    j.fb += (fb - j.fb) * (1 - Math.exp(-C.DT / 0.5)); this.flowBase = j.fb;
    var m = this.momStep(j, j.fb), want = Math.min(j.fb * m, ch === 2 ? 1.75 : 1.9);
    j.flow = want; this.flowNow = want; return want;
  };
  P.juiceInit = function () { return (this.jc = { on: false, t: 0, n: 0, air: 0, center: 0, perf: 0, rowsDone: 0, rows: [], rowNext: 0, rowId: 0, flow: 1, fb: 1, mom: 1, rushT: -9, heaveT: -9, rowsF: 0, rowsAll: 0 }); };
  // X0〜X1 に、仕掛け（壁・輪・鳥・物・言葉・なぞる線・お題・猫・追ってくるもの・切れ目・風・二つの道・ゼノン・机の物・その面の光）がないか。
  // 光の列や流れ星は、ここが空いている時だけ出す（仕掛けの じゃまをしない）
  P.clearSpan = function (X0, X1, gs) {
    var i, a, st = this.stage, S = C.SCROLL; gs = gs == null ? 40 : gs;
    function ov(a0, a1) { return a0 < X1 && a1 > X0; }
    for (i = 0; i < this.haz.length; i++) { a = this.haz[i]; if (ov(a.X0 - 40, a.X1 + 40)) return false; }
    for (i = 0; i < this.pads.length; i++) if (ov(this.pads[i].X - 90, this.pads[i].X + 60)) return false;
    for (i = 0; i < this.birds.length; i++) if (ov(this.birds[i].X - 120, this.birds[i].X + 140)) return false;
    for (i = 0; i < this.obs.length; i++) { a = this.obs[i]; if (ov(a.X - a.w - 60 - (a.v ? 200 : 0), a.X + a.w + 60)) return false; }
    for (i = 0; i < this.bounce.length; i++) if (ov(this.bounce[i].X - 60, this.bounce[i].X + 60)) return false;
    for (i = 0; i < this.words.length; i++) { a = this.words[i]; if (ov(a.X0 - 60, a.X1 + 60)) return false; }
    for (i = 0; i < this.traces.length; i++) { a = this.traces[i]; if (ov(a.X0 - 60, a.X1 + 60)) return false; }
    for (i = 0; i < this.asks.length; i++) if (ov(this.asks[i].X - 160, this.asks[i].X + 220)) return false;
    for (i = 0; i < this.cats.length; i++) if (ov(this.cats[i].X - 60, this.cats[i].X + 60)) return false;
    for (i = 0; i < this.chasers.length; i++) { a = this.chasers[i]; if (a.on && !a.gone) return false; if (!a.on && ov(a.t * S - 200, a.until == null ? 1e12 : a.until * S + 60)) return false; }
    for (i = 0; i < this.gaps.length; i++) if (ov(this.gaps[i].X0 - 60, this.gaps[i].X1 + 60)) return false;
    for (i = 0; i < this.flat.length; i++) if (ov(this.flat[i].X0 - 30, this.flat[i].X1 + 30)) return false;
    for (i = 0; i < this.sup.length; i++) if (ov(this.sup[i].X0 - 30, this.sup[i].X1 + 30)) return false;
    for (i = 0; i < this.flow.length; i++) if (ov(this.flow[i][0] * S - 60, this.flow[i][1] * S + 60)) return false;
    for (i = 0; i < this.zeno.length; i++) if (ov(this.zeno[i].X0 - 60, this.zeno[i].X1 + 60)) return false;
    for (i = 0; i < this.debris.length; i++) if (ov(this.debris[i].X - 80, this.debris[i].X + 80)) return false;
    if (this.teach && ov(this.teach.X - 200, this.teach.X + 100)) return false;
    if (st.fx) for (i = 0; i < st.fx.length; i++) if (ov(st.fx[i][0] * S - 140, st.fx[i][0] * S + 420)) return false;
    for (i = 0; i < this.stars.length; i++) { a = this.stars[i]; if (!a.taken && !a.bonus && a.X > X0 - gs && a.X < X1 + gs) return false; }
    return this.goalX > X1 + 200;
  };
  // 光の列の 4 つの時刻を、その夜の曲の拍の格子にのせる（取ると、拍に合わせて 音が並ぶ）
  function rowXs(sim, X0) {
    var A = K.audio, t0 = X0 / C.SCROLL, xs = [], k, pl = A && A.planOf ? A.planOf(sim.stage) : null, seg = pl ? pl.at(t0) : null, M = seg && seg.map;
    if (M && M.unit && M.time && M.beat) { var u = M.unit, b0 = Math.ceil(M.beat(t0) / u - 1e-6) * u, spb = M.time(b0 + 1) - M.time(b0), sb = u * Math.max(1, Math.round(ROW_GAP / C.SCROLL / Math.max(0.05, spb) / u)); for (k = 0; k < ROW_N; k++) xs.push(M.time(b0 + k * sb) * C.SCROLL); }
    else for (k = 0; k < ROW_N; k++) xs.push(X0 + k * ROW_GAP);
    return xs;
  }
  // 一章のフィーバー: ハートが光の列の高さに近いと、カチッと吸いつく（sim.step が点を動かす前によぶ）
  P.snapStep = function () {
    var j = this.jc; if (!j || !j.on || chOf(this) !== 1 || !j.rows.length) return;
    var pen = this.penX(), i, r;
    for (i = 0; i < j.rows.length; i++) { r = j.rows[i]; if (r.X1 < pen - 4 || r.X0 - pen > 190) continue; if (Math.abs(this.target - r.h) < SNAP) { this.target = r.h; if (!r.snap) { r.snap = true; this.emit('snap', pen, r.h, { id: r.id }); } } break; }
  };
  P.juiceStep = function () {
    var j = this.jc || this.juiceInit(), ev = this.ev, T = this.T, i, e, add = [], ch = chOf(this);
    for (i = 0; i < ev.length; i++) {
      e = ev[i];
      // ぴったり（一章・三章）: ハートが 光の まん中（絵の まん中）を通った。前は旅人の胸の高さで はかっていたので、ハートを光に重ねても ならなかった
      if ((ch === 1 || ch === 3) && !this.v3 && e.type === 'mark' && e.a && e.a.reach) { var gv = this.g(e.a.X); if (gv != null && gv !== Infinity && Math.abs(gv - e.a.y) < CENTER) { this.chain++; j.center++; add.push(['center', e.X, e.y]); } }
      if (ch === 2 && e.type === 'beat' && e.a && e.a.perfect && e.a.n === 1) { this.chain++; j.perf++; add.push(['beatPerfect', e.X, e.y]); }
      if (e.type === 'star') {
        if (T.active && !T.onGround && !T.orb) { this.chain++; j.air++; add.push(['airCatch', e.X, e.y]); }
        if (j.on) { this.light = Math.min(1, this.light + (this.stage.gain || 0.36) * 0.5); if (!(e.a && e.a.bonus)) j.t = Math.min(FEVER_T + 2, j.t + 0.7); } // 列の光では、フィーバーはのびない（列→のびる→列…と、光だらけにならないように）
        // 光の列をそろえた
        if (e.a && e.a.row != null) { var r9 = null; for (var q = 0; q < j.rows.length; q++) if (j.rows[q].id === e.a.row) r9 = j.rows[q]; if (r9) { r9.got++; if (r9.got === ROW_N) { this.chain += 2; j.rowsDone++; add.push(['rowDone', e.X, e.y, { n: ROW_N, id: r9.id }]); } } }
      }
    }
    this.chainMax = Math.max(this.chainMax, this.chain);
    if (j.on) {
      j.t -= C.DT; if (!this.dark && !this.teachHold) this.light = Math.min(1, this.light + C.DT / this.drain);
      // 一章: 光の列を、つぎつぎ飛ばしてくる（同じ高さに 4 つ）
      // 一つのフィーバーで 2 列まで・一ページで 4 列まで。仕掛けや その面の光の近くには出さない（空くまで待つ）
      if (ch === 1 && !this.stage.boss && !this.stage.eraser && this.stageT() >= j.rowNext && !this.ending && j.rowsF < ROWS_FEVER && j.rowsAll < ROWS_PAGE) { // 消しゴムに追われる夜は、逃げるのが先（列は出さない）
        var xs = rowXs(this, this.penX() + 300), X0 = xs[0], X1 = xs[ROW_N - 1];
        if (this.clearSpan(X0 - 70, X1 + 70)) {
          var b = this.bounds(X0), h = Math.max(b[0] + 40, 200) + (Math.min(b[1] - 40, 440) - Math.max(b[0] + 40, 200)) * K.hash(j.rowId + 3, +this.stage.id || 1, 91), id = ++j.rowId, k;
          j.rows.push({ id: id, X0: X0, X1: X1, h: h, got: 0, snap: false });
          for (k = 0; k < ROW_N; k++) this.stars.push({ X: xs[k], y: h - C.GRAB, y0: h - C.GRAB, A: 0, P: 4, ph: 0, taken: false, marked: false, reach: false, row: id, bonus: true });
          j.rowsF++; j.rowsAll++; j.rowNext = this.stageT() + 2.8;
        } else j.rowNext = this.stageT() + 0.25;
      }
      if (j.t <= 0 || this.dark) { j.on = false; this.chain = Math.min(this.chain, FEVER_N - 3); add.push(['feverOff', T.X, T.y, { n: j.n }]); }
    } else if (this.chain >= FEVER_N && !this.dark && !this.ending) { j.on = true; j.t = FEVER_T; j.n++; j.rowsF = 0; j.rowNext = this.stageT() + 0.3; add.push(['feverOn', T.X, T.y, { n: j.n, ch: ch }]); }
    j.rows = j.rows.filter(function (r) { return r.X1 > T.X - 60; });
    for (i = 0; i < add.length; i++) this.emit(add[i][0], add[i][1], add[i][2], add[i][3]);
  };
  // ===================== 絵と音 =====================
  function txt(ctx, s, x, y, size, o) { if (K.sceneText) K.sceneText(ctx, s, x, y, size, o || {}); }
  function snd(fn) { var A = K.audio; if (A && A.ctx) try { fn(A); } catch (er) { } }
  function scr(sim, X, y, z) { if (sim.v3 && K.V3) { var p = K.V3.p(sim, X, y, z); return [p[0], p[1]]; } return [C.NOW_X + X - sim.penX(), y]; }
  var NAME = { 1: ['一直線！', 'STRAIGHT LINE!'], 2: ['ドキドキ！', 'HEARTBEAT!'], 3: ['光速！', 'LIGHT SPEED!'] };
  var SUB = { 1: ['光の列に ハートを 合わせると、カチッ', 'Line the heart up with the row: click!'], 2: ['拍に ぴったり押すほど、紙が速く流れる', 'Hit the beat: the paper speeds up'], 3: ['星のトンネルを ぬける', 'Through the tunnel of stars'] };
  var FX = { sim: null, list: [], gag: 0 };
  function fx(sim) { if (FX.sim !== sim) { FX.sim = sim; FX.list = []; FX.gag = 0; } return FX; }
  J.onEvent = function (e, sim, S) {
    var f = fx(sim), a = e.a || {}, t = sim.tReal, ch = chOf(sim), qt = !!(sim.stage && sim.stage.quiet);
    // ぴったり: 光の音が鳴る その拍に（光は拍の上に置いてある）、光の音の 一つ上の八度の鈴と五度を重ね、光から輪を二重に広げる
    if (e.type === 'center') { var mk = K.audio && K.audio.mk, sd = mk && K.audio.ctx ? K.clamp(mk.t - K.audio.ctx.currentTime, 0, 0.3) : 0; f.list.push({ k: 'pop', t: t + sd, X: e.X, y: e.y - 34, s: K.T('ぴったり！', 'Spot on!'), col: ch === 3 ? '#bfe2ff' : '#e08a10', size: 21, life: 0.85, pen: true }); f.list.push({ k: 'pring', t: t + sd, X: e.X, y: e.y, life: 0.55 }); if (S) S.punch = Math.max(S.punch || 0, 0.35);
      snd(function (A) { var m = A.mk ? A.mk.m : A.tone_(7, 76); A.p('bell', m + 12, sd, 0.14, 1.4); A.p('glock', m + 19, sd + 0.004, 0.06, 1.0); }); }
    if (e.type === 'beatPerfect') { f.list.push({ k: 'pop', t: t, X: e.X, y: sim.dotY - 40, s: K.T('ぴったり！', 'On the beat!'), col: '#d8402c', size: 19, life: 0.8, pen: true }); f.list.push({ k: 'pulse', t: t, life: 0.35 }); snd(function (A) { A.p('glock', A.tone_(7, 72), 0, 0.07, 0.8); }); }
    if (e.type === 'airCatch') { if (!qt && !(sim.loopOutT != null && sim.tReal - sim.loopOutT < 1.3)) f.list.push({ k: 'pop', t: t, X: sim.T.X, y: sim.T.y - 74, z: sim.T.z, s: K.T('くうちゅう！', 'Mid-air!'), col: '#ffb43a', size: 21, life: 1.0, rot: -0.06 }); if (S && S.burst) S.burst(e.X, e.y, 10, { col: '#ffd66e', kind: 'pstar', sp: 0.8, g: 20, life: 0.8, r: 0.9 }); if (S) S.punch = Math.max(S.punch || 0, 0.6); snd(function (A) { A.p('glock', A.tone_(9, 76), 0, 0.07, 1.1); A.p('glock', A.tone_(11, 76), 0.06, 0.05, 1.1); }); }
    if (e.type === 'snap') { f.list.push({ k: 'pop', t: t, X: e.X + 30, y: e.y - 26, s: K.T('カチッ', 'Click'), col: '#e0a21a', size: 19, life: 0.6, pen: true }); snd(function (A) { A.p('glock', A.tone_(12, 76), 0, 0.09, 0.5); if (A.sx) A.sx('pebble', { v: 0.25, rate: 2.2 }); }); }
    if (e.type === 'rowDone') { f.list.push({ k: 'pop', t: t, X: e.X, y: e.y - 44, s: K.T('一直線！ ×' + a.n, 'Straight! ×' + a.n), col: '#ffd66e', size: 24, life: 1.1, pen: false }); if (S) S.punch = 1; snd(function (A) { for (var n = 0; n < 6; n++) A.p('glock', A.tone_(n * 2, 76), n * 0.04, 0.07, 1.0); }); }
    if (e.type === 'feverOn') {
      f.list.push({ k: 'fever', t: t, life: 1.6, ch: ch }); if (S) { S.punch = 1; S.shake = Math.max(S.shake || 0, 0.15); }
      snd(function (A) {
        if (ch === 2) { [0, 0.28, 0.56, 0.84].forEach(function (d, i) { A.p('glock', A.tone_(0, 52), d, 0.1, 0.3); A.p('glock', A.tone_(4 + i * 2, 76), d + 0.06, 0.07, 0.9); }); }
        else if (ch === 3) { if (A.sx) A.sx('whooshLong', { d: 0.9, v: 0.3, rate: 1.4, a: 0.02, r: 0.3 }); [0, 4, 7, 11, 14].forEach(function (n, i) { A.p('glock', A.tone_(n + 7, 76), i * 0.07, 0.07, 1.6); }); }
        else { for (var n = 0; n < 8; n++) A.p('glock', A.tone_(n, 76), n * 0.035, 0.07, 1.2); }
      });
    }
    if (!qt && e.type === 'rush' && !(sim.run && sim.run.padX != null && sim.tReal < 1.8)) { var rs = ch === 2 ? ['ひゃーっ！', 'Wheee!'] : ch === 3 ? ['すいーっ！', 'Swoosh!'] : ['ビューン！', 'Zoom!']; f.list.push({ k: 'pop', t: t, X: sim.T.X - 20, y: sim.T.y - 78, z: sim.T.z, s: K.T(rs[0], rs[1]), col: ch === 2 ? '#d8402c' : '#ff9a3a', size: 20, life: 0.9, rot: -0.1 }); if (S) S.punch = Math.max(S.punch || 0, 0.5); snd(function (A) { if (A.sx) A.sx('whooshLong', { d: 0.6, v: 0.2, rate: 1.7, a: 0.02, r: 0.25 }); }); }
    if (!qt && e.type === 'heave') { var hv = ch === 2 ? ['ふぅ、ふぅ', 'Puff, puff'] : ['よいしょ、よいしょ', 'Heave-ho']; f.list.push({ k: 'pop', t: t, X: sim.T.X, y: sim.T.y - 72, z: sim.T.z, s: K.T(hv[0], hv[1]), col: 'rgba(90,96,130,0.95)', size: 15, life: 1.1, rot: 0.06 }); }
    if (!qt && e.type === 'feverOff') { f.list.push({ k: 'pop', t: t, X: sim.T.X, y: sim.T.y - 70, z: sim.T.z, s: ch === 1 ? K.T('おっとっと', 'Whoa, whoa') : ch === 2 ? K.T('はぁ、はぁ', 'Huff, huff') : K.T('……ふう', '…phew'), col: 'rgba(240,226,190,0.95)', size: 17, life: 1.1 }); }
    // 光を取った音: フィーバー中は一つ上の音を重ねる
    if (e.type === 'star' && sim.jc && sim.jc.on) snd(function (A) { A.p('glock', A.tone_(Math.min(sim.chain, 14) + 7, 76), 0.03, 0.045, 0.8); });
  };
  // ---- 章ごとの、フィーバーの見た目 ----
  function fever1(ctx, sim, clock, S, j) {
    // 光の列: 定規の目盛りのついた鉛筆の線（ハートを合わせる高さ）。吸いついたら金色
    var pen = sim.penX(), nx = C.NOW_X;
    j.rows.forEach(function (r) {
      var x0 = nx + r.X0 - pen - 30, x1 = nx + r.X1 - pen + 30; if (x1 < nx - 20) return;
      ctx.save(); ctx.strokeStyle = r.snap ? 'rgba(255,214,110,0.95)' : 'rgba(44,56,98,0.7)'; ctx.lineWidth = r.snap ? 3 : 1.6; ctx.setLineDash(r.snap ? [] : [6, 5]);
      ctx.beginPath(); ctx.moveTo(x0, r.h); ctx.lineTo(x1, r.h); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1.2;
      for (var x = x0; x <= x1; x += 13) { ctx.beginPath(); ctx.moveTo(x, r.h); ctx.lineTo(x, r.h + ((x - x0) % 52 < 13 ? 9 : 5)); ctx.stroke(); }
      ctx.restore();
      // 列の高さを、いまの線まで点線で（ここへハートを）
      if (!r.snap && x0 > nx) { ctx.save(); ctx.strokeStyle = 'rgba(240,184,60,0.8)'; ctx.lineWidth = 1.4; ctx.setLineDash([2, 5]); ctx.beginPath(); ctx.moveTo(nx, r.h); ctx.lineTo(x0, r.h); ctx.stroke(); ctx.restore(); }
    });
    // 旅人: 線をレールのように すべる（足もとに火花）
    var T = sim.T; if (T.active && T.onGround && S && S.parts && Math.random() < 0.7) S.parts.push({ X: T.X - 4, y: T.y - 1, vx: -60 - Math.random() * 80, vy: -40 - Math.random() * 60, life: 0.4, col: Math.random() < 0.5 ? '#ffd66e' : '#ff9a3a', kind: 'ink', r: 0.8 + Math.random(), g: 260, rot: 0, w: 0 });
    var f = fx(sim); if (T.active && T.onGround && clock - f.gag > 2.4) { f.gag = clock; f.list.push({ k: 'pop', t: sim.tReal, X: T.X - 30, y: T.y - 64, s: K.T('シャーッ！', 'Wheee!'), col: '#ff9a3a', size: 17, life: 0.9, rot: -0.08 }); }
  }
  function fever2(ctx, sim, clock, S, j) {
    // ノートが ぱらぱら めくれる（右下のページの角が、くり返し めくれる）
    var k = (clock * 3.2) % 1, w = 150, h = 110, x = C.W - 10, y = C.H - 12;
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = 0.85;
    for (var i = 0; i < 3; i++) { var u = (k + i / 3) % 1, sx = Math.cos(u * Math.PI); ctx.save(); ctx.scale(sx, 1); ctx.fillStyle = '#fbf8ee'; ctx.strokeStyle = 'rgba(44,56,98,0.6)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-w, 0); ctx.lineTo(-w, -h); ctx.lineTo(0, -h); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.strokeStyle = 'rgba(90,130,200,0.45)'; for (var l = 1; l < 6; l++) { ctx.beginPath(); ctx.moveTo(-w + 8, -h + l * 18); ctx.lineTo(-8, -h + l * 18); ctx.stroke(); } ctx.restore(); }
    ctx.restore(); txt(ctx, K.T('ぱらぱらぱら', 'flip flip flip'), C.W - 90, C.H - 132, 15, { col: '#2c3862', halo: 5, alpha: 0.8, rot: -0.08 });
    // 落書きの友だちが応援（棒人間・鉛筆）
    var bx = [70, 130, 190], by = C.H - 40; ctx.save(); ctx.strokeStyle = '#2c3862'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    bx.forEach(function (x0, i) { var jmp = Math.abs(Math.sin(clock * 7 + i * 1.3)) * 10, yy = by - jmp, ar = Math.sin(clock * 9 + i) * 0.6; ctx.beginPath(); ctx.arc(x0, yy - 34, 7, 0, 7); ctx.moveTo(x0, yy - 27); ctx.lineTo(x0, yy - 10); ctx.moveTo(x0, yy - 10); ctx.lineTo(x0 - 6, yy); ctx.moveTo(x0, yy - 10); ctx.lineTo(x0 + 6, yy); ctx.moveTo(x0, yy - 22); ctx.lineTo(x0 - 10, yy - 32 - 6 * ar); ctx.moveTo(x0, yy - 22); ctx.lineTo(x0 + 10, yy - 32 + 6 * ar); ctx.stroke(); });
    ctx.restore(); if (Math.floor(clock * 2) % 2 === 0) txt(ctx, K.T('フレー！ フレー！', 'Go! Go!'), 130, C.H - 92, 16, { col: '#d8402c', halo: 5, rot: -0.05 });
    // 旅人の汗（必死）
    var T = sim.T; if (T.active && S && S.parts && Math.random() < 0.08) S.parts.push({ X: T.X - 6, y: T.y - 46, vx: -30, vy: -60, life: 0.6, col: '#8cc3ec', kind: 'ink', r: 1.8, g: 300, rot: 0, w: 0 });
  }
  function fever3(ctx, sim, clock, S, j) {
    // 星のトンネル: 奥の一点から、星の線が手前へ広がる（青く）
    var cx = C.W * 0.6, cy = C.H * 0.42, i; ctx.save(); ctx.lineCap = 'round';
    for (i = 0; i < 46; i++) { var a = K.hash(i, 3, 61) * 6.2832, sp = 0.4 + K.hash(i, 4, 61), d = ((clock * 0.9 * sp + K.hash(i, 5, 61)) % 1), r0 = 30 + d * d * 700, r1 = r0 + 20 + d * 90; ctx.strokeStyle = 'rgba(190,225,255,' + (0.15 + 0.6 * d) + ')'; ctx.lineWidth = 0.6 + 2.2 * d; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.7); ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 0.7); ctx.stroke(); }
    ctx.restore();
    ctx.save(); ctx.fillStyle = 'rgba(120,170,255,0.08)'; ctx.fillRect(0, 0, C.W, C.H); ctx.restore();
    // 旅人: 風圧で顔がつぶれる「ぐぐぐ……」
    var T = sim.T, f = fx(sim); if (T.active && !(sim.stage && sim.stage.quiet) && clock - f.gag > 2.2) { f.gag = clock; f.list.push({ k: 'pop', t: sim.tReal, X: T.X, y: T.y - 80, z: T.z, s: K.T('ぐぐぐ……！', 'G-g-g…!'), col: '#bfe2ff', size: 17, life: 1.0, rot: 0.05 }); }
  }
  // ---- つなぎの印（ハートの下）: 章ごとの形 ----
  function gauge(ctx, sim, clock, on, n, ch) {
    var nx = C.NOW_X, y0 = sim.dotY + 27, i;
    if (ch === 2) { for (i = 0; i < FEVER_N; i++) { var fill = on || i < n, x = nx - 25 + i * 7.2; ctx.save(); ctx.translate(x, y0); ctx.scale(fill ? 0.42 : 0.32, fill ? 0.42 : 0.32); ctx.fillStyle = fill ? '#d8402c' : 'rgba(120,110,100,0.5)'; if (K.heart) { K.heart(ctx, 10, function () { return 0.5; }); ctx.fill(); } ctx.restore(); } return; }
    if (ch === 3) { ctx.save(); ctx.lineCap = 'round'; for (i = 0; i < FEVER_N; i++) { var a0 = Math.PI * (0.15 + i * 0.0875), fl = on || i < n; ctx.strokeStyle = fl ? (on ? '#bfe2ff' : '#7fb6f0') : 'rgba(120,130,160,0.45)'; ctx.lineWidth = fl ? 3.2 : 2; ctx.beginPath(); ctx.arc(nx, sim.dotY, 24, a0, a0 + 0.07); ctx.stroke(); } ctx.restore(); return; }
    // 一章: 定規の目盛り
    ctx.save(); ctx.strokeStyle = 'rgba(44,56,98,0.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(nx - 30, y0); ctx.lineTo(nx + 30, y0); ctx.stroke();
    for (i = 0; i < FEVER_N; i++) { var fx9 = on || i < n, xx = nx - 26 + i * 7.4; ctx.strokeStyle = fx9 ? '#e0a21a' : 'rgba(44,56,98,0.45)'; ctx.lineWidth = fx9 ? 2.4 : 1; ctx.beginPath(); ctx.moveTo(xx, y0); ctx.lineTo(xx, y0 - (fx9 ? 8 : 4)); ctx.stroke(); }
    ctx.restore();
  }
  // 近づく光に「拍の輪」: 光は拍の上に置いてあるので、輪が光の大きさまで縮んだ瞬間に いまの線が光に届き、光の音が鳴る。
  //   いまの線（赤い縦線）には、その光の高さに 小さな印（ハートを置く所）。ハートが まん中に合うと 印が金色になる（一章・三章）
  var AIM_T = 0.9;
  function aim(ctx, sim, clock) {
    var pen = sim.penX(), v = C.SCROLL * Math.max(0.25, sim.f || 1), nx = C.NOW_X, n = 0, i, s, ch = chOf(sim);
    for (i = 0; i < sim.stars.length && n < 2; i++) { s = sim.stars[i]; if (s.marked || s.taken || s.X <= pen) continue; var dt = (s.X - pen) / v; if (dt > AIM_T) continue; n++;
      var k = 1 - dt / AIM_T, x = nx + s.X - pen, R = 24 + 62 * (dt / AIM_T), on = Math.abs(sim.dotY - s.y) < CENTER, col = ch === 3 ? '190,226,255' : '224,140,20';
      ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(' + col + ',' + (0.18 + 0.6 * k) + ')'; ctx.lineWidth = 1.2 + 1.4 * k; ctx.setLineDash([3 + 6 * k, 5]); ctx.lineDashOffset = -clock * 30; ctx.beginPath(); ctx.arc(x, s.y, R, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      // いまの線の印
      ctx.strokeStyle = on ? 'rgba(255,200,60,' + (0.5 + 0.5 * k) + ')' : 'rgba(60,64,96,' + (0.25 + 0.45 * k) + ')'; ctx.lineWidth = on ? 3.4 : 2; ctx.beginPath(); ctx.moveTo(nx - 9 - 3 * k, s.y); ctx.lineTo(nx + 9 + 3 * k, s.y); ctx.stroke(); if (on && n === 1) { ctx.fillStyle = 'rgba(255,214,110,' + 0.35 * k + ')'; ctx.beginPath(); ctx.arc(nx, s.y, 16, 0, 7); ctx.fill(); }
      ctx.restore(); }
  }
  J.draw = function (ctx, sim, clock, S) {
    if (sim.ending && sim.ending.type === 'fail') return;
    var j = sim.jc, f = fx(sim), tn = sim.tReal, nx = C.NOW_X, dy = sim.dotY, on = j && j.on, ch = chOf(sim);
    if (on) {
      var pul = 0.5 + 0.5 * Math.sin(clock * 7), k = K.clamp(j.t / FEVER_T, 0, 1), col = ch === 3 ? '150,200,255' : ch === 2 ? '255,150,140' : '255,196,70';
      ctx.save(); var g = ctx.createRadialGradient(C.W / 2, C.H / 2, C.H * 0.42, C.W / 2, C.H / 2, C.W * 0.62); g.addColorStop(0, 'rgba(' + col + ',0)'); g.addColorStop(1, 'rgba(' + col + ',' + (0.16 + 0.08 * pul) + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, C.W, C.H); ctx.restore();
      if (ch === 3) fever3(ctx, sim, clock, S, j); else if (ch === 2) fever2(ctx, sim, clock, S, j); else fever1(ctx, sim, clock, S, j);
      ctx.save(); ctx.strokeStyle = 'rgba(' + col + ',0.95)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(nx, dy, 22 + 2 * pul, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.strokeStyle = 'rgba(' + col + ',' + (0.45 + 0.25 * pul) + ')'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalCompositeOperation = 'lighter'; ctx.beginPath(); var st = false;
      for (var x = nx - 240; x <= nx; x += 6) { var X = sim.penX() + x - nx, yy = sim.trailAt(X); if (yy == null) { st = false; continue; } var pp = sim.v3 ? scr(sim, X, yy, sim.trailZAt(X)) : [x, yy]; if (st) ctx.lineTo(pp[0], pp[1]); else { ctx.moveTo(pp[0], pp[1]); st = true; } } ctx.stroke(); ctx.restore();
    }
    // 時間の流れが速い時（一章・二章）: 紙の速さの札と、流れる線
    // 時間の流れが速い・遅い時（坂の勢い・フィーバー・鼓動）: 紙の速さの札と、流れる線。一章は足もとの火花、二章は漫画の速さの線
    var fl = sim.flowNow || 1, T9 = sim.T; if (!sim.sp && !sim.ending) {
      if (fl > 1.06) { txt(ctx, K.T('はやさ ×' + fl.toFixed(1), 'speed ×' + fl.toFixed(1)), nx - 24, sim.bounds(sim.penX())[0] - 22, 15 + 4 * K.clamp((fl - 1.2) / 0.5, 0, 1), { col: ch === 2 ? '#d8402c' : '#c9760c', halo: 6, align: 'right', alpha: 0.9 }); ctx.save(); ctx.strokeStyle = 'rgba(44,56,98,' + 0.3 * K.clamp((fl - 1) / 0.5, 0, 1) + ')'; ctx.lineWidth = 1.2; for (var i2 = 0; i2 < 10 + Math.round(8 * K.clamp(fl - 1.2, 0, 0.6)); i2++) { var y9 = 60 + K.hash(i2, 8, 41) * (C.H - 120), x9 = C.W - ((clock * 600 * fl + K.hash(i2, 9, 41) * 1500) % (C.W + 200)); ctx.beginPath(); ctx.moveTo(x9, y9); ctx.lineTo(x9 + 40 + 50 * (fl - 1), y9); ctx.stroke(); } ctx.restore();
        var pk = K.clamp((fl - 1.15) / 0.5, 0, 1);
        if (pk > 0 && T9.active && T9.onGround && !on) {
          if (ch === 1 && S && S.parts && Math.random() < pk * 0.8) S.parts.push({ X: T9.X - 4, y: T9.y - 1, vx: -60 - Math.random() * 90 * fl, vy: -40 - Math.random() * 70, life: 0.35, col: Math.random() < 0.5 ? '#ffd66e' : '#ff9a3a', kind: 'ink', r: 0.7 + Math.random(), g: 260, rot: 0, w: 0 });
          if (ch !== 1) { var sp9 = scr(sim, T9.X, T9.y); ctx.save(); ctx.strokeStyle = 'rgba(44,56,98,' + (0.35 + 0.4 * pk) + ')'; ctx.lineWidth = 1.5; ctx.lineCap = 'round'; for (var q9 = 0; q9 < 3; q9++) { var yy9 = sp9[1] - 14 - q9 * 13, xo = 16 + 6 * Math.sin(clock * 20 + q9 * 2); ctx.beginPath(); ctx.moveTo(sp9[0] - xo, yy9); ctx.lineTo(sp9[0] - xo - 18 - 22 * pk, yy9); ctx.stroke(); } ctx.restore(); }
        }
      } else if (fl < 0.94) txt(ctx, K.T('のぼり ×' + fl.toFixed(1), 'uphill ×' + fl.toFixed(1)), nx - 24, sim.bounds(sim.penX())[0] - 22, 14, { col: 'rgba(90,96,130,0.85)', halo: 6, align: 'right', alpha: 0.85 });
    }
    if (!sim.ending && ch !== 2 && !sim.v3) aim(ctx, sim, clock);
    if (!sim.ending && sim.T.active) {
      var n = Math.min(FEVER_N, sim.chain || 0);
      if (n > 0 || on) gauge(ctx, sim, clock, on, n, ch);
      if (!on && n >= FEVER_N - 2 && n < FEVER_N && !(sim.stage && sim.stage.quiet)) txt(ctx, K.T('あと ' + (FEVER_N - n) + ' こで ' + NAME[ch][0].replace('！', ''), (FEVER_N - n) + ' more: ' + NAME[ch][1]), nx, dy + 46, 13, { col: '#d98a10', halo: 5, alpha: 0.9 });
    }
    f.list = f.list.filter(function (q) { return tn - q.t < q.life; });
    f.list.forEach(function (q) {
      var u = (tn - q.t) / q.life, al = 1 - u * u; if (u < 0) return; // 先の時刻（拍まで待つ字・輪）は、その時まで描かない
      if (q.k === 'pop') { var p = q.pen ? [nx + q.X - sim.penX(), q.y] : scr(sim, q.X, q.y, q.z); txt(ctx, q.s, p[0], p[1] - 16 * u, q.size, { col: q.col, halo: 7, alpha: al, rot: q.rot || 0 }); }
      else if (q.k === 'pring') { if (u < 0) return; var pr = [nx + q.X - sim.penX(), q.y]; ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = ch === 3 ? 'rgba(190,226,255,' + (1 - u) + ')' : 'rgba(236,170,40,' + (1 - u) + ')'; ctx.lineWidth = 3 * (1 - u) + 0.8; ctx.beginPath(); ctx.arc(pr[0], pr[1], 22 + 46 * u, 0, 7); ctx.stroke(); ctx.lineWidth = 1.6 * (1 - u) + 0.5; ctx.beginPath(); ctx.arc(pr[0], pr[1], 14 + 26 * u * u, 0, 7); ctx.stroke(); ctx.restore(); }
      else if (q.k === 'pulse') { ctx.save(); ctx.strokeStyle = 'rgba(216,64,44,' + (1 - u) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(nx, dy, 16 + 30 * u, 0, 7); ctx.stroke(); ctx.restore(); }
      else if (q.k === 'fever') { var c9 = q.ch || 1, sc = 1 + 0.4 * Math.max(0, 1 - u * 4); var qb = sim.stage && sim.stage.quiet; if (qb) al = K.clamp((1 - u) / 0.22, 0, 1); /* 静かなページ: うすくなりかけの見苦しい時間を短く（最後の一瞬で消える） */ var cy9 = S && S.capLine ? 56 : 0; txt(ctx, K.T(NAME[c9][0], NAME[c9][1]), C.W / 2, (qb ? 108 : 132) + cy9, (qb ? 30 : 42) * sc, { col: qb ? '#ffd66e' : c9 === 3 ? '#bfe2ff' : c9 === 2 ? '#ff8a7a' : '#ffd66e', halo: 10, alpha: al }); if (!(sim.stage && sim.stage.quiet)) txt(ctx, K.T(SUB[c9][0], SUB[c9][1]), C.W / 2, 172 + cy9, 16, { col: '#fff3d2', halo: 7, alpha: al * 0.9 }); }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
