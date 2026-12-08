// 遊びの決まり（DOMを使わない。Node でも動く）
(function (root) {
  'use strict';
  var K = root.K, C = K.C;

  function Sim(stage, opt) {
    opt = opt || {};
    this.stage = stage;
    this.ev = [];
    this.over = null;            // {type:'clear'|'fail', reason}
    this.ending = null;          // 終わりの演出 {type, reason, t, dur}
    this.n = 0; this.tReal = 0; this.pk = 0;
    this.dotY = stage.startY || C.START_Y; this.target = this.dotY; this.prevY = this.dotY;
    this.hs = -Math.ceil((C.NOW_X + 80) / C.DX);
    this.hist = [];
    for (var k = this.hs; k <= 0; k++) this.hist.push(this.dotY);
    this.got = 0; this.hits = 0; this.invuln = 0; this.assist = opt.assist || 0; this.aE = Math.min(2, opt.aE || 0); this.aD = Math.min(4, opt.aD || 0);
    this.L0 = (stage.lag || C.LAG0 / C.SCROLL) * C.SCROLL; this.KL = C.KL * C.LAG0 / this.L0; this.slopeK(); this.darkN = 0;
    this.light = 1; this.beatT = 0; this.hitStop = 0; this.drain = (stage.drain || 18) * (1 + 0.12 * this.aD); this.dark = false; this.darkT = 0; this.low = false; this.chain = 0; this.chainMax = 0; this.zv = 0; this.vy = 0; this.zt = 0; this.f = 1; this.grazeT = 0; this.gale = 0;
    this.scarf = opt.scarf ? 'worn' : (stage.scarf ? 'lying' : 'none');
    this.scarfX = stage.scarf ? stage.scarf * C.SCROLL : null;
    this.first = opt.recordFirst ? [] : null;
    this.stars = (stage.stars || []).map(function (s) { var o = s[2] || {}; return { X: s[0] * C.SCROLL, y: s[1], y0: s[1], A: o.A || 0, P: o.P || 4, ph: o.ph || 0, note: o.note, taken: false, marked: false, reach: false }; });
    this.haz = (stage.haz || []).map(function (h) { return { X0: h[0] * C.SCROLL, X1: h[1] * C.SCROLL, y0: h[2], y1: h[3], hw: h[4], arrow: false, kind: h[5] || null, dmg: h[6] || 0 }; });
    var self = this;
    (stage.arrows || []).forEach(function (a) { self.haz.push({ X0: (a[0] - 0.11) * C.SCROLL, X1: (a[0] + 0.11) * C.SCROLL, y0: a[1], y1: a[1], hw: a[2] || 11, arrow: true, done: false }); });
    this.pads = (stage.pads || []).map(function (p) { return { X: p[0] * C.SCROLL, yA: p[1], yB: p[2], r: p[3] || 24, down: p[2] > p[1], done: false, used: false }; });
    this.zones = (stage.zones || []).map(function (z) { return { X0: z[0] * C.SCROLL, X1: z[1] * C.SCROLL, f: z[2] }; });
    this.zeno = (stage.zeno || []).map(function (z) { return { X0: z[0] * C.SCROLL, X1: z[1] * C.SCROLL }; });
    this.flow = stage.flow || []; this.gaps = ((opt.lang === 'en' && stage.gapsEn) || stage.gaps || []).map(function (z) { return { X0: z[0] * C.SCROLL, X1: z[1] * C.SCROLL }; });
    this.birds = (stage.birds || []).map(function (b) { return { X: b[0] * C.SCROLL, y: b[1], state: 0, t: 0, w: b[2] || 30 }; }); // 0 待つ 1 逃げた 2 食べる 3 食べ終わり
    this.holes = [];
    // 二章: フラットランド（点を動かしている所は点線になり、歩けない）・下書きのミチたち（急な崖で押してくれる）・点のふるえ
    this.flat = (stage.flat || []).map(function (z) { return { X0: z[0] * C.SCROLL, X1: z[1] * C.SCROLL }; }); this.fholes = []; this.fRun = null;
    this.drafts = stage.drafts ? Math.max(0, opt.drafts == null ? 0 : opt.drafts) : -1; this.draftPushN = 0;
    this.tremble = stage.tremble ? [stage.tremble[0] * C.SCROLL, stage.tremble[1] * C.SCROLL] : null;
    // ドクン（二章）: 押すと、ハートの所の線に心電図の波（spikes）が刻まれ、そこが弾む台になる。旅人は自動で歩き、波をふむと跳ぶ
    //   すばやく二回（0.32 秒以内・60px 以内）で高い波。打つたびに心拍（bpm）が上がり、170 をこえると息が減る
    // teach: その時刻の壁の手前の帯にハート（線の先）が来ると、紙が止まって、ドクンを待つ（一回うてば先へ）
    this.teach = stage.teach != null ? { X: stage.teach * C.SCROLL, on: false, done: false } : null; this.teachHold = false;
    this.beatOn = stage.ch === 2 && stage.beat !== false; this.beatQ = 0; this.beatCD = 0; this.beatN = 0; this.beatT = -9;
    this.wave = this.beatOn; this.spikes = []; this.bpm = 92; this.bpmRest = stage.bpmRest || 92;
    // 三章: 宇宙ごみ debris: [[時刻, 高さ, 半径, 種類]]（旅人がぶつかると、はね返されて灯が減る）。宇宙の体の動きは js/space.js（stage.space）
    this.debris = (stage.debris || []).map(function (d, i) { return { X: d[0] * C.SCROLL, y: d[1], r: d[2] || 18, kind: d[3] || 'rock', hit: false, spin: K.hash(i, 3, 5) }; });
    // 大事な所（ここだけは、波がないと今まで通りの失敗）。ほかは、よじのぼる・はい上がるで先へ（ぶじ と 息が減る）
    this.must = (stage.must || []).map(function (m) { return [m[0] * C.SCROLL, m[1] * C.SCROLL]; }); this.rescues = 0;
    // 続けてのしくじり（波なしでぶつかる・よじのぼる・はい上がる）。missMax 回続くとミス。うまく越える（物を通りすぎる・波で跳んで無事に着く）と 0 に戻る
    this.missRun = 0; this.missMax = stage.missMax || 3; this.cleanJ = false;
    // 道の上の物（旅人がぶつかる。跳べばこえられる）: [時刻, 高さ, はば, 種類, {v: 歩く速さ, go: 歩きだす時刻, fall: ささる時刻}]
    this.obs = (stage.obs || []).map(function (o) { var q = o[4] || {}; return { alt: q.alt || 0, dmg: q.dmg || 0, block: !!q.block, pulse: q.pulse || null, X: o[0] * C.SCROLL, h: o[1], h0: o[1], w: o[2] || 30, kind: o[3] || 'scrib', v: q.v || 0, go: q.go != null ? q.go : o[0] - 3, fall: q.fall != null ? q.fall : null, until: q.until != null ? q.until : null, hit: false, past: false }; });
    // はずむ ○（上に降りると、高くはねる）: [時刻, はば]
    this.bounce = (stage.bounce || []).map(function (b) { return { X: b[0] * C.SCROLL, w: b[1] || 46, used: 0 }; });
    this.words = (stage.words ? (opt.lang === 'en' && stage.wordsEn ? stage.wordsEn : stage.words) : []).map(function (w, i) {
      return { ch: w.ch, X0: w.X * C.SCROLL, X1: w.X * C.SCROLL + (w.w || 44), y: w.y, trigX: (w.X - 0.9) * C.SCROLL, state: 0, ft: 0, rot: (K.hash(i, 7, 3) - 0.5) * 0.9, pass: 0 };
    });
    this.sup = (stage.sup || []).map(function (z) { return { X0: z[0] * C.SCROLL, X1: z[1] * C.SCROLL, c: z[2] || 278 }; }); this.h2 = {};
    this.traces = (stage.traces || []).map(function (t) { return { id: t.id, b: t.b, a: t.a, X0: t.t * C.SCROLL, X1: (t.t + t.L) * C.SCROLL, st: 0, ok: 0, n: 0, err: 99, t: 0, grade: 0 }; }); this.traced = 0;
    this.asks = (stage.asks || []).map(function (a) { return { d: a, X: a.t * C.SCROLL, st: 0, t: 0, y0: 0, hi: 0, lo: 0, still: 0, turns: 0, dir: 0, ext: 0, Xr: 0, res: null, hold: 0, band: 0, lastBand: 0, prog: 0, marks: 0 }; }); this.memoI = 0; this.yes = 0;
    // 隠れた猫（点で通ると、猫のシール）・お題のシール・三夜の顔
    this.cats = (stage.cat ? [stage.cat] : []).map(function (c) { return { X: c[0] * C.SCROLL, y: c[1], got: false, marked: false }; }); this.catGot = 0; this.catT = 0; this.catOn = false;
    this.stkGot = false; this.stkT = 0; this.stkOn = false; this.faceS = 0; this.fxI = 0;
    this.rec = []; this.push = 0;
    this.boundsKeys = stage.bounds || null;
    this.chasers = (stage.chasers || []).map(function (c) { return { t: c.t, y0: c.y, v: c.v, until: c.until == null ? null : c.until, r: 11, on: false, gone: false, y: c.y, side: 1, hist: [], stay: !!c.stay, base: c.y, span: c.span || 22 }; });
    this.eraser = stage.eraser ? { X: -1e9, on: false, t0: stage.eraser.t0, rel: stage.eraser.rel, warn: (stage.eraser.warn || []).slice(), kick: 0, wn: 0, stall: 0, si: 0, sn: 0, press: 0, rush: false } : null; this.stick = stage.stick != null ? stage.stick : C.STICK;
    // 十二夜: もらったシールを道に貼る。消しゴムは、シールを消せない（opt.stk: 種類の列か、枚数）
    this.roadStk = [];
    if (this.eraser && opt.stk) {
      var ks = Array.isArray(opt.stk) ? opt.stk.slice() : [], q, N;
      if (!Array.isArray(opt.stk)) for (q = 0; q < opt.stk; q++) ks.push(q < 11 ? q + 1 : 'c' + (q - 9));
      N = Math.min(20, ks.length);
      // シールは、消しゴムが近づく山（peaks）の手前に、順番に一枚ずつ配る。山がなければ、むらなく並べる
      var pk = stage.eraser.peaks, tl = [];
      for (q = 0; q < N; q++) { if (pk && pk.length) { var w = q % pk.length, nk = Math.floor((N - 1 - w) / pk.length) + 1, j = Math.floor(q / pk.length); tl.push(pk[w] - 2.9 + 2.9 * (j + 0.5) / nk); } else tl.push(7 + 38 * (q + 0.5) / N); }
      tl.sort(function (a, b) { return a - b; });
      for (q = 0; q < N; q++) { var te = tl[q]; this.roadStk.push({ X: Math.round(te * C.SCROLL + relAt(this.eraser.rel, te)), k: ks[q], hit: false }); }
    }
    this.goalX = stage.goal * C.SCROLL;
    this.pp = {}; this.ph = (K.CH2P && K.CH2P[stage.id]) || null; if (this.ph && this.ph.init) this.ph.init(this);
    this.T = { active: false, X: 0, y: this.dotY, u: C.SCROLL, vy: 0, onGround: true, airT: 0, phase: 0, blocked: false, wallT: 99, arrived: false, hopN: 0 };
    if (!stage.enter) this.spawnTraveler(this.L0);
    this.lagMax = this.L0; this.lagMin = this.L0; this.edgeT = 0; this.snap = null; this.cps = (stage.check || []).map(function (t) { return { X: t * C.SCROLL, done: false }; });
    this.calm = stage.space ? [[-1e9, 0.9 * C.SCROLL]] : [];
    this.sp = null; if (stage.space && this.spaceInit) this.spaceInit();
    this.cliffT = stage.space && stage.space.surf ? 70 : 0; // 波乗りは時間がゆっくりになるので、急な線も崖（階段）にしない
    this.v3 = null; if (stage.turn && this.turnInit) this.turnInit();
    // スタート「よーい、ドン」（opt.start の時だけ。はじめての一夜・旅人があとから来る面・教える面・宇宙・回る面は なし）。ゴールの記録は this.run
    this.pre = opt.start && Sim.startable(stage) ? { t: 0, n: 0, best: 0 } : null; this.go = null;
    this.run = { rocket: false, goal: null };
  }
  // スタート台（よーい、ドン）を使う面か
  Sim.startable = function (st) { return !st.enter && st.teach == null && st.id !== '1' && !st.space && !st.turn && !st.noStart && !st.aed; };
  // 「よーい」の拍（秒）と「ドン」の時刻。ドンの 0.14 秒前〜0.22 秒後に、ハートを すばやく下へ（ROCKET_V px/秒 より速く）ふりおろすと、ロケットスタート
  var PRE_BEAT = 0.5, PRE_GO = 2.0, ROCKET_V = 320;
  Sim.PRE_BEAT = PRE_BEAT; Sim.PRE_GO = PRE_GO;
  var P = Sim.prototype;
  // 坂の効きと、遅れを戻す力。しくじるたびに（aD）、坂はやさしく・戻す力は強くなる
  P.slopeK = function () { var st = this.stage, a = this.aD || 0; this.GS = C.GSLOPE * (st.slope || 1) * (1 - 0.12 * a) * (0.42 + 0.58 * Math.min(1, this.L0 / C.LAG0)); this.RX = (st.relax || C.RELAX) * (1 + 0.3 * a) * Math.sqrt(Math.max(1, C.LAG0 / this.L0)); };
  // 消しゴムの「いま」からの距離（表のとおり。手かげんと押し返しは入れない）
  function relAt(k, t) { var i; if (t <= k[0][0]) return k[0][1]; for (i = 1; i < k.length; i++) if (t <= k[i][0]) return K.lerp(k[i - 1][1], k[i][1], (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0])); return k[k.length - 1][1]; }
  // 坂とがけと転び方（坂の急さは 横 1 に対する高さ。1.0 = 45 度、2.4 = 67 度）
  var BEAT_H = 66, BEAT_H2 = 70, BOUNCE_H = 150, FLAT_V = 150, WALK = 1.0, CLIMB = 2.4, VCL = 170, STAM = 300, VROLL = 470, VCRASH = 610, SLIP_TRY = 3;
  Sim.WALK = WALK; Sim.CLIMB = CLIMB; Sim.STAM = STAM;
  var HIT_STOP = 0.08, STALL = 0.75, STK_DELAY = 0.75, CAT_DELAY = 0.6, CAT_R = 26, FACE_DUR = 1.7, ASK_HOLD = 0.6;
  Sim.STALL = STALL; Sim.ASK_HOLD = ASK_HOLD; Sim.FACE_DUR = FACE_DUR; Sim.CAT_R = CAT_R; Sim.STK_DELAY = STK_DELAY; Sim.CAT_DELAY = CAT_DELAY;

  P.emit = function (type, X, y, a) { this.ev.push({ type: type, X: X, y: y, a: a }); if (isPerfect(type, a)) this.goldAt(X); };
  // ぴったりの金のしるし: ぴったりの瞬間、その場所の線に 金の しるしが残る（消えない。まきもどすと、その先の しるしは 消える＝別の世界線）
  //   ぴったり = 光の まんなか（center）・拍のドクン（二章の beatPerfect／beat の perfect）・三章の向きかえ（turnJudge の perfect）・ママのドクン（momBeat の perfect）
  function isPerfect(type, a) { return type === 'center' || type === 'beatPerfect' || (a && ((type === 'beat' && a.perfect && !a.pend) || (type === 'turnJudge' && a.r === 'perfect') || (type === 'momBeat' && a.ok && a.perfect) || (type === 'loopLive' && a.perfect))); }
  P.goldAt = function (X) { var g = this.golds || (this.golds = []); if (g.length && X - g[g.length - 1] < 24) return; g.push(X); };
  P.penX = function () { return this.pk * C.DX; };
  P.stageT = function () { return this.penX() / C.SCROLL; };
  P.spawnTraveler = function (lag) {
    var T = this.T; T.active = true; T.X = this.penX() - lag; T.y = this.g(T.X);
    T.u = C.SCROLL; T.vy = 0; T.onGround = true; T.airT = 0;
  };
  function inAny(list, X) { for (var i = 0; i < list.length; i++) if (X >= list[i].X0 && X < list[i].X1) return list[i]; return null; }
  P.zoneF = function (X) { var z = inAny(this.zones, X); return z ? z.f : 1; };
  P.inZeno = function (X) { return !!inAny(this.zeno, X); };
  P.inGap = function (X) { return !!inAny(this.gaps, X); };
  P.gravAt = function (X) { var g = this.stage.grav; if (!g) return 1; if (typeof g === 'number') return g; var t = X / C.SCROLL; for (var i = 0; i < g.length; i++) if (t >= g[i][0] && t < g[i][1]) return g[i][2]; return 1; };
  P.flowAt = function (X) { var t = X / C.SCROLL, f = this.flow, i; for (i = 0; i < f.length; i++) if (t >= f[i][0] && t < f[i][1]) { var k = Math.min(1, (t - f[i][0]) / 0.5, (f[i][1] - t) / 0.5); return f[i][2] * k; } return 0; };
  // 十一夜: ジュースの水かさ（時刻 → 画面の高さ。ない時は 9999）。点は、ジュースの上に浮く
  K.juiceY = function (j, t) { if (t <= j.t0 || t >= j.t3) return 9999; if (t < j.t1) return K.lerp(C.H + 60, j.y, K.smooth((t - j.t0) / (j.t1 - j.t0))); if (t <= j.t2) return j.y; return K.lerp(j.y, C.H + 60, K.smooth((t - j.t2) / (j.t3 - j.t2))); };
  P.bounds = function (X) { var r = this.boundsK(X), j = this.stage.juice; if (j) { var jy = K.juiceY(j, X / C.SCROLL); if (jy < r[1]) return [r[0], Math.max(r[0] + 40, jy)]; } return r; };
  P.boundsK = function (X) {
    var b = this.boundsKeys; if (!b) return [C.TOP, C.BOT];
    var t = X / C.SCROLL;
    if (t <= b[0][0]) return [b[0][1], b[0][2]];
    for (var i = 1; i < b.length; i++) {
      if (t <= b[i][0]) { var f = K.smooth((t - b[i - 1][0]) / (b[i][0] - b[i - 1][0])); return [K.lerp(b[i - 1][1], b[i][1], f), K.lerp(b[i - 1][2], b[i][2], f)]; }
    }
    return [b[b.length - 1][1], b[b.length - 1][2]];
  };
  P.hazY = function (h, X) { return h.y0 + (h.y1 - h.y0) * K.clamp((X - h.X0) / (h.X1 - h.X0), 0, 1); };
  function valAt(arr, hs, X, ct) {
    var k = X / C.DX - hs, L = arr.length;
    if (k <= 0) return arr[0];
    var i = Math.floor(k);
    if (i >= L - 1) return (k - (L - 1) < 1e-6) ? arr[L - 1] : null;
    var a = arr[i], b = arr[i + 1], f = k - i;
    if (Math.abs(a - b) > (ct || 5)) return f < 0.5 ? a : b;
    return a + (b - a) * f;
  }
  P.trailAt = function (X) { return valAt(this.hist, this.hs, X, this.cliffT); };
  P.trailZAt = function (X) { return this.histZ ? valAt(this.histZ, this.hs, X) : null; };
  // 宇宙の面: この間の線では、旅人は宙へ飛ばない（巻き戻し・一時停止のあとに点がマウスへ向かう所、回る間のらせん）
  P.inCalm = function (X) { var c = this.calm, i; if (!c) return false; for (i = 0; i < c.length; i++) if (X >= c[i][0] && X < c[i][1]) return true; return false; };
  // 二つの道: もう一つの点の高さ（重ならない所では null）
  P.supK = function (X) { var z = inAny(this.sup, X); return z ? K.smooth(Math.min(1, (X - z.X0) / 84, (z.X1 - X) / 84)) : 0; };
  P.y2 = function () { var X = this.penX(), z = inAny(this.sup, X); if (!z) return null; return K.clamp(K.lerp(this.dotY, 2 * z.c - this.dotY, this.supK(X)), C.TOP + 4, C.BOT - 4); };
  P.trail2At = function (X) { var v = this.h2[Math.round(X / C.DX)]; return v == null ? null : v; };
  P.isHole = function (X) { if (this.inGap(X)) return true; var i; for (i = 0; i < this.holes.length; i++) if (X >= this.holes[i][0] && X < this.holes[i][1]) return true; for (i = 0; i < this.fholes.length; i++) if (X >= this.fholes[i][0] && X < this.fholes[i][1]) return true; return false; };
  P.inFlat = function (X) { for (var i = 0; i < this.flat.length; i++) if (X >= this.flat[i].X0 && X < this.flat[i].X1) return true; return false; };
  // 足もとの高さ。null = まだ描いていない、Infinity = 道がない
  P.g = function (X) {
    var v = this.trailAt(X); if (v != null && (this.gaps.length || this.holes.length || this.fholes.length) && this.isHole(X)) v = Infinity;
    for (var i = 0; i < this.words.length; i++) { var w = this.words[i]; if (w.state === 2 && X >= w.X0 && X <= w.X1 && (v == null || w.y < v)) v = w.y; }
    return v;
  };
  // 少し先までの上りの急さ（上りが正）。道がない・まだ描いていない所は 0
  P.upS = function (X, d) { d = d || 8; var a = this.g(X), b = this.g(X + d); if (a == null || b == null || a === Infinity || b === Infinity) return 0; return (a - b) / d; };
  // ボートに乗る夜（大波）は、転ばない・ずり落ちない（ボートは波に乗る）
  P.boatAt = function (X) { var st = this.stage, th = st.theme, t = X / C.SCROLL, i; if (st.themes) for (i = 0; i < st.themes.length; i++) if (t >= st.themes[i][0]) th = st.themes[i][1]; return th === 'wave'; };
  // 足の力で保てる最低の速さ。がけでは、上へ登る速さが VCL をこえない（重さが軽い夜は速い。しくじるたびに少し速い）
  // 消しゴムがすぐうしろに迫っている時は、必死で速く登る（1.6 倍まで）
  P.capU = function (sUp, X) { if (sUp <= 0.6) return Infinity; var er = this.eraser, hurry = er && er.on ? 1 + 0.6 * K.clamp((220 - (this.T.X - er.X)) / 120, 0, 1) : 1; return VCL * hurry * (1 + 0.15 * (this.aD || 0)) / this.gravAt(X) / sUp; };
  P.floorU = function (sUp, X) { return Math.min(C.UMIN, this.capU(sUp, X)); };
  P.stamMax = function (X) { return STAM * (1 + 0.25 * (this.aD || 0)) / this.gravAt(X); };
  P.slopeBack = function (X) {
    var a = this.g(X), b = this.g(X - 5);
    if (a == null || b == null || a === Infinity || b === Infinity) return 0;
    return K.clamp((a - b) / 5, -1.6, 1.6);
  };
  P.eraserRel = function (t) {
    var k = this.eraser.rel, i, v = k[k.length - 1][1];
    if (t <= k[0][0]) v = k[0][1]; else for (i = 1; i < k.length; i++) if (t <= k[i][0]) { v = K.lerp(k[i - 1][1], k[i][1], (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0])); break; }
    // 坂を登るのが本当の速さに近くなったぶん、消しゴムはいつも 14px うしろ（2026-11-28）
    return v - 14 - this.aE * 20 - this.eraser.kick;
  };
  P.edgeX = function () { return Math.max(this.penX() - C.NOW_X + C.EDGE, this.eraser && this.eraser.on ? this.eraser.X : -1e9); };

  function writeZ(S, pk0, pk1, z0, z1) {
    for (var k = Math.floor(pk0 + 1e-9) + 1; k <= Math.floor(pk1 + 1e-9); k++) {
      var f = pk1 > pk0 ? (k - pk0) / (pk1 - pk0) : 1, z = z0 + (z1 - z0) * f, i = k - S.hs;
      while (S.histZ.length < i) S.histZ.push(S.histZ[S.histZ.length - 1]);
      if (S.histZ.length === i) S.histZ.push(z); else S.histZ[i] = z;
    }
  }
  function writeSamples(S, pk0, pk1, y0, y1) {
    for (var k = Math.floor(pk0 + 1e-9) + 1; k <= Math.floor(pk1 + 1e-9); k++) {
      var f = pk1 > pk0 ? (k - pk0) / (pk1 - pk0) : 1;
      var y = y0 + (y1 - y0) * f, i = k - S.hs;
      while (S.hist.length < i) S.hist.push(S.hist[S.hist.length - 1]);
      if (S.hist.length === i) S.hist.push(y); else S.hist[i] = y;
    }
  }

  // しおり: ここから再開できるように、今を丸ごと写しておく
  function copy(v) { if (Array.isArray(v)) { if (v.length && typeof v[0] === 'object') return v.map(copy); return v.slice(); } if (v && typeof v === 'object') { var o = {}, k; for (k in v) if (Object.prototype.hasOwnProperty.call(v, k)) o[k] = copy(v[k]); return o; } return v; }
  P.snapshot = function () { var o = {}, k; for (k in this) if (Object.prototype.hasOwnProperty.call(this, k) && k !== 'stage' && k !== 'snap' && k !== 'ev') o[k] = copy(this[k]); return o; };
  Sim.restore = function (stage, snap, opt) { opt = opt || {}; var s = Object.create(P), c = copy(snap), k; for (k in c) s[k] = c[k]; s.stage = stage; s.ev = []; s.snap = snap; s.fRun = null; s.beatQ = 0; s.beatCD = 0; s.teachHold = false; if (s.teach) { s.teach.on = false; } if (s.T) s.T.pushT = 0; s.over = null; s.ending = null; s.aE = Math.min(2, opt.aE || 0); s.aD = Math.min(4, opt.aD || 0); s.drain = (stage.drain || 18) * (1 + 0.12 * s.aD); s.slopeK(); s.light = Math.max(0.8, s.light); if (s.T) { s.T.stam = null; s.T.slip = null; s.T.roll = null; s.T.down = 0; s.T.sprint = 0; s.T.slipN = 0; s.T.slipAgo = 99; } s.dark = false; s.darkT = 0; s.darkN = 0; s.low = false; s.edgeT = 0; s.invuln = 0.9; s.resumed = true; if (s.sp) { s.calm = (s.calm || []).concat([[s.penX() - 4, s.penX() + 0.9 * C.SCROLL]]); } return s; };
  // しおりを立てる前に、先の道が通れるかを見る
  P.pathOk = function () { var X, a = this.T.y, b, gapW = 0, run = 0; for (X = this.T.X; X < this.penX() - 4; X += 6) { b = this.g(X); if (b == null) break; if (b === Infinity) { gapW += 6; if (gapW > 60) return false; run = 0; continue; } if (gapW === 0 && b < a - 90) return false; if (gapW === 0 && (a - b) / 6 > CLIMB) { run += a - b; if (run > this.stamMax(X) * 0.9) return false; } else run = 0; gapW = 0; a = b; } for (X = this.penX() - 10; X < this.penX() + 130; X += 10) for (var i = 0; i < this.haz.length; i++) { var h = this.haz[i]; if (X > h.X0 && X < h.X1 && Math.abs(this.dotY - this.hazY(h, X)) < h.hw + 40) return false; } if (this.inGap(this.penX()) || this.inGap(this.penX() + 90) || this.inZeno(this.penX())) return false; return true; };

  // 1 刻み進める。inp: {y:目標の高さ, dir:-1|0|1}
  P.step = function (inp) {
    if (this.over) return;
    this.ev.length = 0;
    if (this.hitStop > 0) { this.hitStop -= C.DT; return; }
    if (this.pre) return this.preStep(inp);
    this.n++; this.tReal += C.DT;
    if (this.go) this.goStep();
    if (this.ending) return this.stepEnding();
    var i, s, f = this.zoneF(this.penX()), pk0 = this.pk;
    if (this.v3) this.turnPre();
    if (this.teach && !this.teach.done && (this.wave ? this.penX() > this.teach.X - (stage0(this).teachZ || 84) : (this.T.active && this.T.X > this.teach.X - 62))) { this.teachHold = true; if (!this.teach.on) { this.teach.on = true; this.emit('teach', this.T.X, this.T.y); } }
    if (this.sp && this.sp.surf) { var sf9 = this.surfF(); this.sp.fNow = sf9; f *= sf9; this.sp.vmax = Math.max(this.sp.vmax, sf9); }
    else if (this.flowStep) f *= this.flowStep(); // 一章・二章（と三章の地上）: フィーバーや鼓動で、時間が速く流れる（js/juice.js）
    if (this.teachHold) { f = 0; this.T.u = 0; }
    if (this.inZeno(this.penX())) f = K.clamp(0.035 + this.zv * 1.5, 0.035, 1.0);
    this.f = f; var pk1 = pk0 + f, X1 = pk1 * C.DX;
    if (inp && inp.beat) this.beat();
    if (this.wave) this.pendStep();
    if (inp) {
      if (inp.dir) { this.target = this.dotY + inp.dir * 40; this.lastDir = inp.dir; }
      else if (this.lastDir) { this.target = this.dotY + this.vy * 0.05; this.lastDir = 0; }
      else if (inp.y != null) this.target = inp.y;
    }
    if (this.sp && this.sp3Pre) this.sp3Pre(); // 三章の続き（js/space3.js）: 重力波・あらわれる輪・ママの線
    var b = this.bounds(X1), top = b[0], bot = b[1], fl = this.flow.length ? this.flowAt(X1) : 0; this.gale = fl;
    if (this.tremble && X1 > this.tremble[0]) { var tk = K.clamp((X1 - this.tremble[0]) / Math.max(1, this.tremble[1] - this.tremble[0]), 0, 1), ph = this.n * 0.9; this.dotY += (Math.sin(ph) * 0.6 + Math.sin(ph * 2.7 + 1) * 0.4) * (2 + 7 * tk); this.trembleK = tk; }
    if (fl) { this.target += fl * C.DT; this.dotY += fl * C.DT; }
    this.target = K.clamp(this.target, Math.max(top, this.dotY - 170), Math.min(bot, this.dotY + 170));
    if (this.snapStep) this.snapStep();
    var y00 = this.dotY;
    // 筆の重さ: 動きだしと止まりぎわを、すこし丸める
    var wantV = K.clamp((this.target - this.dotY) * C.EASE, -C.VMAX, C.VMAX); this.vy += (wantV - this.vy) * (1 - Math.exp(-C.DT / C.LAGV));
    this.dotY += this.vy * C.DT;
    if (this.dotY < top || this.dotY > bot) { this.dotY = K.clamp(this.dotY, top, bot); this.vy = 0; }
    if (this.stage.wallHurt && X1 > 0 && (this.dotY <= top + 1 || this.dotY >= bot - 1) && (top > C.TOP + 6 || bot < C.BOT - 6)) { this.light = Math.max(0.02, this.light - C.DT * 0.2); this.grazeT -= C.DT; if (this.grazeT <= 0) { this.grazeT = 0.16; this.emit('graze', X1, this.dotY); } }
    if (this.inZeno(X1)) this.zt += C.DT;
    this.zv += (Math.min(1, Math.abs(this.dotY - y00) / (C.ZV * C.DT)) - this.zv) * 0.11;

    if (this.invuln > 0) this.invuln -= C.DT;

    // 線の上に立つ「だれか」（一本の線なので、すれ違えない）
    var ported = false, tS = X1 / C.SCROLL;
    for (i = 0; i < this.chasers.length; i++) {
      var ch = this.chasers[i];
      if (!ch.on && tS >= ch.t) { ch.on = true; ch.y = ch.y0; ch.side = this.dotY - ch.y >= 0 ? 1 : -1; this.emit('chaser', X1, ch.y); }
      if (!ch.on) continue;
      if (ch.until != null && tS > ch.until) { if (!ch.gone) { ch.gone = true; this.emit('chaserGone', X1, ch.y); } continue; }
      var gap = C.DOT_R + ch.r, hold = 34, d = this.dotY - ch.y, ad = Math.abs(d);
      if (ch.stay) { var want = K.clamp(this.dotY, ch.base - ch.span, ch.base + ch.span); ch.y += K.clamp(want - ch.y, -ch.v * C.DT, ch.v * C.DT); }
      else if (ad > hold) ch.y += (d > 0 ? 1 : -1) * Math.min(ad - hold, ch.v * C.DT);
      d = this.dotY - ch.y; var crossed = (d >= 0 ? 1 : -1) !== ch.side;
      if (Math.abs(d) < gap || crossed) {
        this.dotY = K.clamp(ch.y + ch.side * (gap + 2), top, bot); if (Math.abs(this.dotY - ch.y) < gap) ch.y = this.dotY - ch.side * gap;
        this.target = this.dotY; this.vy = 0; if (this.invuln <= 0) { this.dotY = K.clamp(ch.y + ch.side * (gap + 24), top, bot); this.target = this.dotY; this.invuln = 0.8; this.hits++; this.light = Math.max(0.02, this.light - (this.stage.chaseHurt != null ? this.stage.chaseHurt : 0.15)); this.emit('hit', X1, this.dotY, { by: 'chaser' }); this.hitStop = HIT_STOP; }
      }
      ch.hist.push([X1, ch.y]); if (ch.hist.length > 900) ch.hist.shift();
    }
    // 輪
    for (i = 0; i < this.pads.length; i++) {
      var p = this.pads[i];
      if (p.done || X1 < p.X) continue;
      p.done = true;
      if (Math.abs(this.dotY - p.yA) < p.r + 8 * this.aD) {
        p.used = true; ported = true; this.vy = 0; var y0p = this.dotY; this.dotY = K.clamp(p.yB, top, bot); this.target = this.dotY;
        this.emit('ring', X1, p.yB, { y0: y0p, down: p.down });
      }
    }
    // 危ないもの
    if (this.invuln <= 0) {
      for (i = 0; i < this.haz.length; i++) {
        var h = this.haz[i];
        if (X1 < h.X0 || X1 > h.X1) continue;
        var hy = this.hazY(h, X1), dd = this.dotY - hy;
        if (Math.abs(dd) < h.hw + C.DOT_R) {
          var dir = dd >= 0 ? 1 : -1, ny = hy + dir * (h.hw + C.DOT_R + 6);
          if (ny < top || ny > bot) { dir = -dir; ny = hy + dir * (h.hw + C.DOT_R + 6); }
          this.dotY = K.clamp(ny, top, bot); this.target = this.dotY; this.vy = 0; this.invuln = 0.9; this.hits++; this.light = Math.max(0.02, this.light - (h.dmg || (this.inZeno(X1) ? 0.13 : (this.stage.hurt || 0.08)))); ported = true; this.hitStop = HIT_STOP; if (h.dmg >= 0.4) { this.holes.push([X1 - 30, X1 + 175]); this.emit('wallBreak', X1, this.dotY); }
          this.emit('hit', X1, this.dotY); break;
        }
      }
    }
    for (i = 0; i < this.chasers.length; i++) { var c2 = this.chasers[i]; if (c2.on) c2.side = this.dotY - c2.y >= 0 ? 1 : -1; }
    if (this.sup.length && this.invuln <= 0 && inAny(this.sup, X1)) { var yb = this.supY(X1); for (i = 0; i < this.haz.length; i++) { var hb = this.haz[i]; if (X1 < hb.X0 || X1 > hb.X1) continue; if (Math.abs(yb - this.hazY(hb, X1)) < hb.hw + C.DOT_R) { this.invuln = 0.9; this.hits++; this.light = Math.max(0.02, this.light - (this.stage.hurt || 0.08)); this.emit('hit', X1, yb, { by: 'twin' }); this.hitStop = HIT_STOP; break; } } }

    if (this.v3) { var w0 = this.v3w(this.prevY, this.v3.phi0), w1 = this.v3w(this.dotY, this.v3.phi); writeSamples(this, pk0, pk1, w0[0], w1[0]); writeZ(this, pk0, pk1, w0[1], w1[1]); }
    else { writeSamples(this, pk0, pk1, ported ? this.dotY : this.prevY, this.dotY); if (this.gw) this.gwWrite(pk0, pk1); }
    if (this.flat.length) { var fast = Math.abs(this.dotY - this.prevY) / C.DT > FLAT_V && this.inFlat(X1), Xa = pk0 * C.DX; if (fast) { if (this.fRun && this.fRun[1] >= Xa - 0.5) this.fRun[1] = X1; else { this.fRun = [Xa, X1]; this.fholes.push(this.fRun); } } else if (this.fRun) { if (this.fRun[1] - this.fRun[0] < 6) this.fholes.pop(); this.fRun = null; } }
    this.prevY = this.dotY; this.pk = pk1; if (this.sup.length) { var zz = inAny(this.sup, X1); if (zz) { var ys = this.supY(X1), k2; for (k2 = Math.floor(pk0) + 1; k2 <= Math.floor(pk1 + 1e-9); k2++) this.h2[k2] = ys; } }
    if (this.n % 12 === 0) this.rec.push([Math.round(this.T.X), Math.round(this.T.y), this.T.active ? 1 : 0, Math.round(pk1 * 100) / 100]);
    this.traceStep(); this.askStep(); this.storyStep();
    if (this.first && this.tReal <= 10) { if (this.n % 12 === 0) this.first.push(Math.round(this.dotY)); }

    // 黒い鳥: さわると逃げる。さわらないと、少しあとに道を食べる
    for (i = 0; i < this.birds.length; i++) {
      var bd = this.birds[i];
      if (bd.state === 0 && X1 >= bd.X) { if (Math.abs(this.dotY - bd.y) < bd.w + C.DOT_R + 10 * this.aD) { bd.state = 1; bd.t = 0; this.emit('birdOff', bd.X, bd.y); } else { bd.state = 2; bd.t = 0; this.emit('birdDive', bd.X, bd.y); } }
      else if (bd.state === 1 || bd.state === 3) bd.t += C.DT;
      else if (bd.state === 2) { bd.t += C.DT; if (bd.t >= 0.75) { bd.state = 3; bd.t = 0; var gy = this.trailAt(bd.X + 4), hw = 60 - 9 * this.aD; this.holes.push([bd.X - hw, bd.X + hw]); bd.gy = gy; this.emit('peck', bd.X, gy); } }
    }
    // 落ちてくる言葉
    for (i = 0; i < this.words.length; i++) {
      var w = this.words[i];
      if (w.state === 0 && this.penX() >= w.trigX) { w.state = 1; w.ft = 0; this.emit('wordFall', w.X0, w.y, i); }
      if (w.state === 1) { w.ft += C.DT; if (w.ft >= 0.55) { w.state = 2; this.emit('wordLand', (w.X0 + w.X1) / 2, w.y, i); } }
    }
    // 消しゴム（「いま」からの距離で動く）
    if (this.eraser) {
      var e = this.eraser;
      if (!e.on && tS >= e.t0) { e.on = true; this.emit('eraser', this.penX(), 0); }
      e.kick *= Math.exp(-C.DT * 0.42);
      if (e.on) {
        // 上り坂が続くと、消しゴムは速くなる（1.4秒前より 70px より高く上ったぶん。いちばん 56px 近づく）
        var yb0 = this.trailAt(this.penX() - 196), clb = yb0 == null ? 0 : yb0 - this.dotY, pw = K.clamp((clb - 70) * 0.5, 0, 56);
        e.press += (pw - e.press) * (1 - Math.exp(-C.DT / (pw > e.press ? 0.45 : 0.9)));
        if (!e.rush && e.press > 24) { e.rush = true; this.emit('eraserRush', this.penX(), 0, { k: e.press / 56 }); } else if (e.rush && e.press < 10) e.rush = false;
        var eRaw = this.penX() + this.eraserRel(tS) + e.press;
        // シールの上では、空回りして少し止まる。止まった分は、あとでゆっくり取りもどす
        if (e.stall > 0) { e.stall -= C.DT; if (e.stall <= 0) { e.stall = 0; e.kick += Math.max(0, eRaw - e.X); } }
        else { var rs = this.roadStk[e.si]; if (rs && eRaw >= rs.X && e.X < rs.X + 1) { e.X = rs.X; e.stall = STALL; rs.hit = true; e.si++; e.sn++; this.emit('stickerStall', rs.X, 0, { n: e.sn, dur: STALL, k: rs.k }); } else e.X = eRaw; }
      }
      if (e.warn.length && tS >= e.warn[0]) { e.warn.shift(); e.wn++; this.emit('eraserWarn', this.penX(), 0, e.wn); }
    }
    // 旅人の登場
    if (!this.T.active && this.stage.enter && this.tReal >= this.stage.enter) { this.spawnTraveler(Math.max(620, this.L0)); this.emit('enter', this.T.X, this.T.y); }

    // 光。未来の光は動く。「いま」を過ぎると止まる
    for (i = 0; i < this.stars.length; i++) {
      s = this.stars[i];
      if (s.A && !s.marked) s.y = s.y0 + s.A * Math.sin(6.2831853 * (this.tReal / s.P + s.ph));
      if (!s.marked && this.penX() >= s.X) { s.marked = true; var gv = this.g(s.X), g2 = this.sup.length ? this.trail2At(s.X) : null; s.air = gv === Infinity; s.reach = gv != null && gv !== Infinity && Math.abs(gv - C.GRAB - s.y) < C.STAR_R - 3; if (!s.reach && g2 != null && Math.abs(g2 - C.GRAB - s.y) < C.STAR_R - 3) s.reach = true; if (this.v3) s.reach = this.reach3(s, gv); if (this.sp && !s.reach) s.air = true; if (!s.air) { if (s.reach) { this.chain++; this.chainMax = Math.max(this.chainMax, this.chain); if (this.dark && !this.wave) this.relight(0.17, s.X, s.y, 'spark'); /* 二章は、旅人が玉を取った時だけ息が戻る（点が通るだけでは戻らない） */ } else { if (this.chain > 2) this.emit('chainLost', s.X, s.y, this.chain); this.chain = 0; } this.emit(s.reach ? 'mark' : 'miss', s.X, s.y, s); } }
    }
    if (this.loopGate) this.loopGate(); // 一章・二章の輪の門（js/loops.js）
    if (!this.travelerStep()) return;
    if (this.debris.length) this.debrisStep();
    if (this.v3) this.turnPost();
    if (this.bonusStep) this.bonusStep();
    if (this.sp && this.sp3Post) this.sp3Post();
    var T = this.T;
    if (T.active && !T.arrived) {
      for (i = 0; i < this.stars.length; i++) {
        s = this.stars[i]; if (s.taken) continue;
        var bc9 = this.bodyC(), gc9 = this.grabC(), dx = bc9[0] - s.X, dyB9 = bc9[1] - s.y, dyG9 = gc9[1] - s.y, dy = dyB9 * dyG9 <= 0 ? 0 : (Math.abs(dyB9) < Math.abs(dyG9) ? dyB9 : dyG9), dz9 = this.v3 ? this.T.z - s.z : 0, hitS = dx * dx + dy * dy + dz9 * dz9 < C.STAR_R * C.STAR_R; if (!hitS && this.sup.length && Math.abs(dx) < C.STAR_R) { var gg2 = this.trail2At(T.X); if (gg2 != null) { dy = gg2 - C.GRAB - s.y; hitS = dx * dx + dy * dy < C.STAR_R * C.STAR_R; } }
        if (hitS) { s.taken = true; this.got++; var gn1 = this.stage.gain || 0.36; s.close = this.penX() - T.X < 0.6 * this.L0; if (s.close) gn1 *= 1.5; if (this.dark) this.relight(Math.max(0.3, gn1), s.X, s.y, 'relight'); else this.light = Math.min(1, this.light + gn1); this.emit('star', s.X, s.y, s); if (this.pushSail) this.pushSail(s); }
      }
      if (!this.dark && !this.teachHold) this.light -= C.DT / this.drain * (this.inZeno(this.penX()) ? Math.max(0.15, this.f) : 1);
      if (this.juiceStep) this.juiceStep();
      if (!this.low && this.light < 0.36) { this.low = true; this.emit('low', T.X, T.y); } else if (this.low && this.light > 0.56) this.low = false;
      // 灯が弱い間は、心臓の鼓動のような知らせ（弱いほど速い）
      if (!this.dark && this.light < 0.36) { this.beatT -= C.DT; if (this.beatT <= 0) { var lk = K.clamp(1 - this.light / 0.36, 0, 1); this.beatT = 1.2 - 0.62 * lk; this.emit('lowBeat', T.X, T.y, { k: lk }); } } else this.beatT = 0;
      if (!this.dark && this.light <= 0) { this.light = 0; this.dark = true; this.darkT = 0; this.darkN++; this.darkMax = (this.stage.sleep || [6, 4.4, 3.2, 2.6])[Math.min(3, this.darkN - 1)]; this.emit('dark', T.X, T.y); }
      if (this.dark) { this.light = 0; this.darkT += C.DT * (this.inZeno(this.penX()) ? Math.max(0.15, this.f) : 1); if (this.darkT >= this.darkMax) { this.endWith('fail', 'dark'); return; } }
      if (this.scarf === 'lying' && T.X >= this.scarfX) { this.scarf = 'worn'; this.emit('scarf', T.X, T.y); }
      for (i = 0; i < this.cps.length; i++) if (!this.cps[i].done && T.X >= this.cps[i].X && T.onGround && !T.rail && !T.slip && !T.roll && !(T.down > 0) && this.pathOk()) { this.cps[i].done = true; this.emit('check', T.X, T.y); this.snap = this.snapshot(); }
      var lag = this.penX() - T.X; this.lagMax = Math.max(this.lagMax, lag); this.lagMin = Math.min(this.lagMin, lag);
      if (T.X < this.edgeX()) {
        var byEraser = this.eraser && this.eraser.on && this.eraser.X > this.penX() - C.NOW_X + C.EDGE;
        this.edgeT += C.DT;
        if (this.edgeT > (byEraser ? 1.6 : 1.1)) { this.endWith('fail', T.slipAgo < 3 ? 'steep' : T.wallT < 2.5 ? 'wall' : (byEraser ? 'erased' : 'oblivion')); return; }
        T.u = Math.max(T.u, C.SCROLL * (byEraser ? 1.06 : 1.12)); // 端にふれている間は、こわくて走る
      } else this.edgeT = Math.max(0, this.edgeT - C.DT * 1.2);
      if (T.X >= this.goalX) { T.arrived = true; this.goalRun(); this.endWith('clear', 'clear'); }
    }
  };

  // 旅人の体のまん中（月のまわりを走っている間は、体が月の外を向く: T.spin）
  // 光を拾う所: 胸（足もと＋BODY）から腰（足もと＋GRAB）まで。線が光のまん中を通れば、旅人も光を拾う。
  //   前は胸だけで、ハートを光の上のほうに重ねると取れなかった。宙で取る光は、前と同じ（胸で届く）
  P.grabC = function () { var T = this.T; if (T.spin != null) return [T.X + Math.sin(T.spin) * C.GRAB, T.y - Math.cos(T.spin) * C.GRAB]; return [T.X, T.y - C.GRAB]; };
  P.bodyC = function () { var T = this.T; if (T.spin != null) return [T.X + Math.sin(T.spin) * C.BODY, T.y - Math.cos(T.spin) * C.BODY]; return [T.X, T.y - C.BODY]; };
  // 宇宙ごみ: 旅人の体にふれると、はね返されて灯が減る（一つにつき一回）
  P.debrisStep = function () {
    var T = this.T, i, d; if (!T.active || T.arrived) return;
    var bc = this.bodyC();
    for (i = 0; i < this.debris.length; i++) {
      d = this.debris[i]; if (d.hit || Math.abs(bc[0] - d.X) > d.r + 30) continue;
      var dy = bc[1] - d.y, dx = bc[0] - d.X, dz = this.v3 ? T.z - d.z : 0;
      if (dx * dx + dy * dy + dz * dz < (d.r + 16) * (d.r + 16)) {
        d.hit = true; this.hits++; this.light = Math.max(0.02, this.light - (this.stage.debrisHurt || 0.14));
        if (T.orb) { T.orb.sw = Math.max(T.orb.sw, Math.PI * 3.2); } else { T.u = Math.max(C.UMIN, T.u * 0.55); if (!T.onGround) T.vy = Math.max(T.vy, 60); else { T.vy = -120; T.onGround = false; T.airT = 0; T.y0air = T.y; T.surf = -1; } }
        this.emit('hit', T.X, T.y, { by: 'debris', kind: d.kind }); this.hitStop = HIT_STOP;
      }
    }
  };
  P.travelerStep = function () {
    var T = this.T; if (!T.active) return true;
    if (T.arrived) return true;
    if (this.teachHold && (T.onGround || !this.sp)) { T.u = 0; T.vy = 0; return true; }
    if (this.sp) return this.spaceStep();
    var f = this.zoneF(T.X), dt = C.DT * f, s, G = C.G * this.gravAt(T.X);
    T.wallT += dt; if (T.onGround) T.y0air = T.y; T.slipAgo = (T.slipAgo == null ? 99 : T.slipAgo) + dt;
    if (T.onGround) T.jumped = false;
    if (this.beatOn) this.beatStep(dt, G);
    if (T.slip) return this.slipStep(dt);
    if (this.loopRide && this.loopRide(dt)) return true; // 輪のレールを走る（js/loops.js）
    // 腹ばいで、ずざーっとすべって止まる（少しだけ前へ）
    if (T.down > 0) { T.down -= dt; T.vy = 0; var ud = Math.max(C.UMIN, T.u * 0.8), gd = this.g(T.X + ud * dt); if (gd != null && gd !== Infinity && T.X + ud * dt < this.penX() - 4) { T.X += ud * dt; T.y = gd; } else T.down = 0; if (T.down <= 0) { T.down = 0; this.emit('getup', T.X, T.y); } return true; }
    if (T.sprint > 0) T.sprint -= dt;
    var boat = this.boatAt(T.X), sUp = T.onGround && !boat ? this.upS(T.X) : 0, cliff = sUp > CLIMB, fl = this.floorU(sUp, T.X), cap = this.capU(sUp, T.X), y0 = T.y;
    if (T.stam == null) T.stam = this.stamMax(T.X);
    if (T.onGround && sUp < WALK) T.stam = Math.min(this.stamMax(T.X), T.stam + 600 * dt);
    T.climbing = cliff;
    // がけを登りきったら、ずり落ちた回数を数えなおす
    if (T.slipN && T.X > (T.slipX || 0) + 40 && !cliff) T.slipN = 0;
    if (T.onGround) {
      var sl9 = this.slopeBack(T.X), ph0 = T.phase; T.phase += T.u * Math.sqrt(1 + Math.min(9, sl9 * sl9)) * dt / 8.4;
      if (Math.floor(T.phase / Math.PI) !== Math.floor(ph0 / Math.PI)) this.emit('step', T.X, T.y, this.g(T.X));
    }
    if (this.push > 0) { this.push -= dt; T.u = Math.max(T.u, C.SCROLL * 1.28); }
    var lag = this.penX() - T.X, uWant = C.SCROLL * (this.flowBase != null ? this.flowBase : (this.flowNow || 1)) + this.KL * (lag - this.L0);
    // 転がる: 前転（受け身）も、ごろごろ倒れるのも、勢いは落とさない（倒れた時は、終わりに腹ばいで少しすべる）
    if (T.roll) { T.roll.t += dt; if (T.roll.t >= T.roll.dur) { var cr = T.roll.crash; T.roll = null; if (cr) { T.down = 0.3; this.emit('sprawl', T.X, T.y); } else this.emit('unroll', T.X, T.y); } }
    // がけでは足が地面をけれないので、勢いは増えない（減るだけ）。助走の勢いは、しばらく保つ
    var uW = Math.min(uWant, cap), tg = T.u < uW ? uW : T.u > uWant ? uWant : T.u; if (!(T.sprint > 0 && T.u > uWant)) T.u += (tg - T.u) * this.RX * (T.onGround ? 1 : 0.5) * (this.inZeno(T.X) ? 1.5 : 1) * dt;
    T.u = K.clamp(T.u, fl, C.UMAX); if (T.inHole && !T.onGround) T.u = Math.max(T.u, this.stage.hop ? 138 : 104);
    var Xn = T.X + T.u * dt;
    if (Xn > this.penX() - 2) { this.endWith('fail', 'void'); return false; }
    var gn = this.g(Xn);
    if (gn == null) { this.endWith('fail', 'void'); return false; }
    if (this.drafts >= 0 && cliff && T.onGround && !T.roll && !(T.pushT > 0) && T.stam < this.stamMax(T.X) * 0.4) { T.stam = this.stamMax(T.X); T.pushT = 1.1; this.draftPushN++; this.emit('draftPush', T.X, T.y, { n: this.drafts, k: this.draftPushN }); }
    if (T.pushT > 0) { T.pushT -= dt; cap *= 2.6; fl = Math.max(fl, Math.min(C.UMIN, cap)); T.u = Math.max(T.u, Math.min(cap, C.UMIN * 1.2)); }
    if (cliff && T.onGround && T.u <= cap + 0.5 && T.stam <= 0 && !T.roll) { T.slip = { ph: 'slide', t: 0, ub: 0 }; T.slipN = (T.slipN || 0) + 1; T.slipX = Math.max(T.slipX || 0, T.X); T.u = 0; T.slipAgo = 0; this.emit('slip', T.X, T.y, { n: T.slipN }); return true; }
    if (gn === Infinity && !T.inHole) { // 道の切れ目を跳びこす（空中でも、切れ目の端で一度だけ）
      var hH = this.stage.hop || C.HOP; if (this.fholes.length) { for (var fi = 0; fi < this.fholes.length; fi++) { var fh = this.fholes[fi]; if (Xn >= fh[0] && Xn < fh[1]) { var fy2 = this.trailAt(fh[1] + 3); if (fy2 != null) hH = K.clamp(T.y - fy2 + 28, hH, 165); break; } } }
      var hv = -Math.sqrt(2 * G * hH); T.vy = T.onGround ? hv + Math.min(0, T.vy) * 0.6 : Math.min(T.vy, hv * 0.9); T.onGround = false; T.hopN = 0; T.inHole = true; T.u = Math.max(T.u, this.stage.hop ? 138 : 100); this.emit('hop', T.X, T.y);
    } else if (gn !== Infinity && T.onGround) T.inHole = false;
    if (gn !== Infinity && gn < T.y - C.STEP) { // 壁
      T.blocked = true; T.wallT = 0;
      if (T.onGround || (T.hopN < 2 && T.vy >= -20 && T.y - gn < (T.inHole ? 46 : 120))) { T.vy = -Math.sqrt(2 * G * (T.onGround ? C.JUMPH : Math.min(150, T.y - gn + 22))); if (!T.onGround) T.hopN++; T.onGround = false; T.u = Math.max(C.UMIN, T.u * 0.7); this.emit('jump', T.X, T.y); }
      T.y += T.vy * dt + 0.5 * G * dt * dt; T.vy += G * dt; if (T.y < C.TOP - 24) { T.y = C.TOP - 24; T.vy = Math.max(0, T.vy); }
      var g0 = this.g(T.X); if (g0 != null && g0 !== Infinity && T.y >= g0) { T.y = g0; T.vy = 0; T.onGround = true; T.hopN = 0; }
      if (this.wave && T.vy > 0 && T.y > C.BOT - 4 && this.rescue()) return true;
      if (T.y > C.H + 50) { this.endWith('fail', 'fall'); return false; }
      return true;
    }
    T.blocked = false;
    var yn = T.y + T.vy * dt + 0.5 * G * dt * dt;
    // 紙の上の端より上へは、跳んでいかない
    if (yn < C.TOP - 24) { yn = C.TOP - 24; T.vy = Math.max(0, T.vy); }
    if (gn !== Infinity && yn >= gn) {
      // 着地: 跳んだ所より低く降りたぶんだけ、坂を下ったのと同じように速くなる（壁を跳び上がった時や、同じ高さへの跳びこしでは、速くならない）
      var wasAir = !T.onGround, drop = gn - (T.y0air == null ? gn : T.y0air), vImp = T.vy + G * dt; if (wasAir && drop > 12) T.u = Math.min(C.UMAX, T.u + 110, Math.sqrt(T.u * T.u + 2 * this.GS * drop * 0.6)); else if (!wasAir) this.slopeE(gn - T.y, fl);
      if (wasAir && !boat && !T.roll && (vImp > VROLL || (vImp > VROLL * 0.8 && this.slopeBack(Xn) > 0.6))) { var crash = vImp > VCRASH; T.roll = { t: 0, dur: crash ? 0.7 : 0.45, crash: crash, v: vImp }; T.u = Math.max(C.UMIN, T.u); this.emit(crash ? 'crash' : 'roll', Xn, gn, { v: vImp }); }
      T.X = Xn; T.y = gn; T.onGround = true; T.hopN = 0; T.vy = T.u * this.slopeBack(Xn);
      if (wasAir && T.airT > 0.25) this.emit('land', Xn, gn, T.airT);
      T.airT = 0;
    } else if (this.stick && T.onGround && gn !== Infinity && gn - T.y <= T.u * dt * this.stick + 0.5) { this.slopeE(gn - T.y, fl); T.X = Xn; T.y = gn; T.vy = T.u * this.slopeBack(Xn); T.airT = 0;
      if (!boat && !T.roll && T.u > 390 && this.slopeBack(Xn) > 0.85) { T.roll = { t: 0, dur: 0.6, crash: false, v: 0 }; this.emit('trip', Xn, gn); }
    } else { T.X = Xn; T.y = yn; T.vy += G * dt; T.onGround = false; T.airT += dt; if (this.wave && T.vy > 0 && T.y > C.BOT - 4 && this.rescue()) return true; if (T.y > C.H + 50) { this.endWith('fail', 'fall'); return false; } }
    if (cliff && T.onGround && T.u <= cap + 0.5 && y0 > T.y) T.stam -= y0 - T.y;
    if (this.obs.length || this.bounce.length) this.obsStep(dt, G);
    return true;
  };
  // ドクン: 地面にいれば跳ぶ。空中でもう一度押すと、もう一段高く（一回だけ）。押してから 0.14 秒は受け付ける
  P.nearGround = function () { var T = this.T, gT = this.g(T.X); return T.onGround || (!T.jumped && gT != null && gT !== Infinity && gT - T.y < 18 && T.vy > -40); };
  function stage0(sim) { return sim.stage || {}; }
  // 波の高さ（弾む高さ px）と、刻む物の形
  var WAVE_H1 = 100, WAVE_H2 = 165;
  Sim.WAVE_H1 = WAVE_H1; Sim.WAVE_H2 = WAVE_H2;
  // 押す所（帯）を一つ見つける: 線の先が中にいる帯、なければ BUF px 先までに始まる帯
  var BUF = 110;
  P.zoneFor = function (X) { var zs = this.waveZones(420), i, q, ahead = null; for (i = 0; i < zs.length; i++) { q = zs[i]; if (q.kind === 'under' || q.done || q.miss) continue; if (X >= q.z0 - 2 && X <= q.z1) return q; if (!ahead && q.z0 > X && q.z0 - X <= BUF + 30) ahead = q; } return ahead; }; /* 合図（ch2hint の decide）と同じ帯の一覧。押した時は 30px のゆとり */
  // 波を一つ置く（lv 2 は高い波）。zoned = 押す所に合わせて置いた波（線の上に赤いハートが付く）
  P.placeWave = function (X, lv, zoned) {
    var y = this.dotY, sp = { X: X, lv: lv, tr: this.tReal, t: this.stageT(), y: y, used: 0, pi: this.bounce.length, z: !!zoned };
    this.bounce.push({ X: X + 3, w: 24, used: 0, h: lv === 2 ? WAVE_H2 : WAVE_H1, si: this.spikes.length }); this.spikes.push(sp);
    this.emit('wave', X, y, { si: this.spikes.length - 1, lv: lv, zoned: !!zoned }); return sp;
  };
  P.beat = function () {
    if (this.v3) return this.turnPress();
    if (this.wave) {
      if (!this.beatOn || this.over || this.ending || this.tReal - (this.beatTR == null ? -9 : this.beatTR) < 0.09) return false;
      if (this.teachHold) { this.teachHold = false; this.teach.done = true; this.T.u = C.SCROLL; this.emit('teachDone', this.T.X, this.T.y); }
      var X = this.penX(), tr = this.tReal, last = this.spikes[this.spikes.length - 1], y = this.dotY;
      // 押す所に合わせた波を置いた直後・予約がある間は、押しても増やさない（二回押しは要らない）
      if (this.beatPend || (last && last.z && tr - last.tr < 0.4)) { this.emit('beat', X, y, { n: 0, extra: true }); return true; }
      this.beatN++; this.beatT = this.stageT(); this.beatTR = tr; this.bpm = Math.min(210, this.bpm + 13); this.light = Math.max(0.02, this.light - 0.018);
      var z = this.zoneFor(X);
      var tx9 = z ? (z.tx != null ? z.tx : (z.z0 + z.z1) / 2) : 0, pf9 = !!z && Math.abs(X - tx9) <= 14;
      if (z && X < tx9 - 2) { this.beatPend = { z0: z.z0, z1: z.z1, tx: tx9, lv: z.lv || 1, tr: tr }; this.emit('beat', X, y, { n: 1, pend: true, lv: z.lv || 1, perfect: pf9 }); return true; }
      if (z) { this.placeWave(X, z.lv || 1, true); this.emit('beat', X, y, { n: 1, ok: true, lv: z.lv || 1, perfect: pf9 }); return true; }
      // 押す所が近くにない: ふつうの波（すばやく二回で高い波）
      if (last && !last.z && last.lv === 1 && tr - last.tr < 0.32 && X - last.X < 60) { last.lv = 2; if (this.bounce[last.pi]) this.bounce[last.pi].h = WAVE_H2; last.tr2 = tr; this.emit('beat', X, y, { n: 2, si: this.spikes.length - 1 }); return true; }
      this.placeWave(X, 1, false); this.emit('beat', X, y, { n: 1, free: true }); return true;
    }
    return this.beat1();
  };
  // 予約した波を、線の先が押す所のまん中に来たら置く
  P.pendStep = function () {
    var q = this.beatPend; if (!q) return; var X = this.penX(), at = q.tx != null ? q.tx : (q.z0 + q.z1) / 2; /* 押す拍で置く（拍が無い時は帯のまん中） */
    if (X >= at || X > q.z1 - 2) { this.beatPend = null; this.placeWave(X, q.lv, true); }
  };
  P.beat1 = function () { if (!this.beatOn || this.over || this.ending) return false; this.beatQ = 0.14; if (this.teachHold) { this.teachHold = false; this.teach.done = true; this.T.u = C.SCROLL; this.emit('teachDone', this.T.X, this.T.y); } return true; };
  P.beatStep = function (dt, G) {
    var T = this.T; if (this.beatCD > 0) this.beatCD -= dt;
    // 心拍: 休むと下がる。170 をこえると、息が減る
    if (this.wave) { if (this.cleanJ && T.onGround && !T.jumped) { this.missRun = 0; this.cleanJ = false; } this.bpm += (this.bpmRest - this.bpm) * (1 - Math.exp(-dt / 2.6)); if (this.bpm > 170 && !this.teachHold) this.light = Math.max(0.02, this.light - dt * 0.05 * (this.bpm - 170) / 30); return; }
    if (!(this.beatQ > 0)) return; this.beatQ -= dt;
    if (this.beatCD > 0 || !T.active || T.arrived || T.slip || T.down > 0) return;
    var gT = this.g(T.X), near = gT != null && gT !== Infinity && gT - T.y < 18 && T.vy > -40, can1 = T.onGround || (!T.jumped && (T.airT < 0.18 || near));
    if (can1) { T.u = Math.max(T.u, C.SCROLL * 0.95); T.vy = -Math.sqrt(2 * G * BEAT_H); T.onGround = false; T.jumped = true; T.dj = false; T.y0air = T.y; T.roll = null; T.inHole = false; this.beatQ = 0; this.beatCD = 0.2; this.beatN++; this.beatT = this.stageT(); this.emit('beat', T.X, T.y, { n: 1 }); }
    else if (T.jumped && !T.dj) { T.vy = Math.min(T.vy * 0.3, 0) - Math.sqrt(2 * G * BEAT_H2); T.dj = true; this.beatQ = 0; this.beatCD = 0.2; this.beatN++; this.beatT = this.stageT(); this.emit('beat', T.X, T.y, { n: 2 }); }
  };
  // 道の上の物の今の位置（歩く物は、歩きだしてから旅人のほうへ）
  P.obsX = function (o) { var t = this.stageT(); return o.v && t > o.go ? o.X - o.v * (t - o.go) : o.X; };
  // 部品から道の上の物を足す: sim.addObs(時刻, 高さ, はば, 種類, {v, go, fall, until, block, pulse, alt, dmg})
  P.addObs = function (t, h, w, kind, q) { q = q || {}; var o = { alt: q.alt || 0, dmg: q.dmg || 0, block: !!q.block, pulse: q.pulse || null, X: t * C.SCROLL, h: h, h0: h, w: w || 30, kind: kind || 'scrib', v: q.v || 0, go: q.go != null ? q.go : t - 3, fall: q.fall != null ? q.fall : null, until: q.until != null ? q.until : null, hit: false, past: false, data: q.data || null }; this.obs.push(o); return o; };
  P.obsOn = function (o) { var t = this.stageT(); return (o.fall == null || t >= o.fall) && (o.until == null || t < o.until); };
  var ZC = {};
  // 平らな道で、台から dx 先に前の端がある物（高さ h・はば w・浮き alt）を、高さ H の弾みで越えられる dx の範囲
  function padRange(h, w, alt, H, block) {
    var key = [h, w, alt, H, block ? 1 : 0].join('|'); if (ZC[key]) return ZC[key];
    var G = C.G, u = C.SCROLL * 0.95, vy0 = Math.sqrt(2 * G * H), lo = null, hi = null, dx, k, dt = 1 / 60;
    for (dx = 4; dx <= 300; dx += 2) { var x = 0, y = 0, vy = -vy0, a = dx - 7, b = dx + w + 7, okk = false;
      for (k = 1; k < 300; k++) { x += u * dt; vy += G * dt; y += vy * dt; if (x > a && x < b && -y < h + alt + 3 && -y + 44 > alt) { if (!(alt >= 42 && -y + 44 <= alt)) break; } if (x >= b) { okk = true; break; } if (vy > 0 && y >= 0) break; }
      if (okk) { if (lo == null) lo = dx; hi = dx; } else if (lo != null) break; }
    return (ZC[key] = lo == null ? null : [lo, hi]);
  }
  Sim.padRange = padRange;
  // 帯の一覧: { X 物の前の端, z0, z1（線の先がこの間で ドクン）, lv 1|2, kind 'obs'|'gap'|'under', o, q, done（もう波がある）, miss（波なしで過ぎた）}
  // 押す所の中の「押す拍」: 線の先の X ⇔ 面の時刻（X / SCROLL）⇔ 曲の拍（K.audio.planOf の地図）
  function beatTarget(st, z) {
    var w = z.z1 - z.z0, m = Math.min(12, w * 0.2), a = z.z0 + m, b = z.z1 - m, cx = (z.z0 + z.z1) / 2, A = K.audio, pl, map, ba, bb, k, best = null, X;
    if (b <= a || !A || !A.planOf) return { X: cx, beat: 0 };
    try { pl = A.planOf(st); } catch (e) { pl = null; } if (!pl) return { X: cx, beat: 0 };
    map = pl.at(a / C.SCROLL).map; ba = map.beat(a / C.SCROLL); bb = map.beat(b / C.SCROLL);
    for (k = Math.ceil(ba - 1e-6); k <= Math.floor(bb + 1e-6); k++) { X = map.time(k) * C.SCROLL; if (best == null || Math.abs(X - cx) < Math.abs(best - cx)) best = X; }
    if (best != null) return { X: best, beat: 1 };
    // 内側に拍が無い時は、端の近く（4px あけるだけ）まで広げて、拍 → 半拍の順に
    var a2 = z.z0 + Math.min(4, w * 0.08), b2 = z.z1 - Math.min(4, w * 0.08), ba2 = map.beat(a2 / C.SCROLL), bb2 = map.beat(b2 / C.SCROLL);
    for (k = Math.ceil(ba2 - 1e-6); k <= Math.floor(bb2 + 1e-6); k++) { X = map.time(k) * C.SCROLL; if (best == null || Math.abs(X - cx) < Math.abs(best - cx)) best = X; }
    if (best != null) return { X: best, beat: 1 };
    for (k = Math.ceil(ba2 * 2 - 1e-6); k <= Math.floor(bb2 * 2 + 1e-6); k++) { X = map.time(k / 2) * C.SCROLL; if (best == null || Math.abs(X - cx) < Math.abs(best - cx)) best = X; }
    if (best != null) return { X: best, beat: 0.5 };
    // ゆっくりの曲（トロイメライ）は、四分の一拍まで
    for (k = Math.ceil(ba2 * 4 - 1e-6); k <= Math.floor(bb2 * 4 + 1e-6); k++) { X = map.time(k / 4) * C.SCROLL; if (best == null || Math.abs(X - cx) < Math.abs(best - cx)) best = X; }
    return best != null ? { X: best, beat: 0.25 } : { X: cx, beat: 0 };
  }
  P.waveZones = function (ahead) {
    var pen = this.penX(), out = [], i, o, lim = pen + (ahead || 420), self = this;
    function hasSpike(z0, z1, lv) { for (var j = self.spikes.length - 1; j >= 0; j--) { var sp = self.spikes[j]; if (sp.X >= z0 - 2 && sp.X <= z1 + 2 && sp.lv >= lv) return true; } return false; }
    for (i = 0; i < this.obs.length; i++) { o = this.obs[i]; if (o.hit || o.past || o.noCue) continue;
      var hh = o.pulse ? o.h0 : o.h, front = (o.zoneX != null ? o.zoneX : this.obsX(o)) - o.w / 2, alt = o.alt || 0;
      if (front < pen - 300 || front > lim) continue;
      if (alt >= 42) { out.push({ kind: 'under', X: front, z0: front - 150, z1: front + o.w, o: o }); continue; }
      var r1 = padRange(hh, o.w, alt, WAVE_H1, o.block), lv = 1, r = r1; if (!r1 || r1[1] - r1[0] < 34 || hh >= 50) { var r2 = padRange(hh, o.w, alt, WAVE_H2, o.block); if (r2) { r = r2; lv = 2; } }
      if (!r) continue; var z0 = front - r[1] + 9, z1 = front - r[0] + 9;
      out.push({ kind: 'obs', X: front, z0: z0, z1: z1, lv: lv, o: o, done: hasSpike(z0, z1, lv) }); }
    var gl = []; for (i = 0; i < this.gaps.length; i++) gl.push([this.gaps[i].X0, this.gaps[i].X1]); for (i = 0; i < this.holes.length; i++) gl.push([this.holes[i][0], this.holes[i][1]]);
    for (i = 0; i < gl.length; i++) { var g0 = gl[i][0], g1 = gl[i][1], gw = g1 - g0; if (gw < 46 || g0 < pen - 300 || g0 > lim) continue;
      var G = C.G, u = C.SCROLL * 0.95, R1 = 2 * u * Math.sqrt(2 * G * WAVE_H1) / G, R2 = 2 * u * Math.sqrt(2 * G * WAVE_H2) / G, lvg = gw + 30 < R1 - 20 ? 1 : 2, Rg = lvg === 1 ? R1 : R2;
      var zz0 = g1 + 16 - Rg + 19, zz1 = g0 - 4; if (zz1 - zz0 < 16) zz0 = zz1 - 16;
      out.push({ kind: 'gap', X: g0, X1: g1, z0: zz0, z1: zz1, lv: lvg, q: gl[i], done: hasSpike(zz0, zz1, lvg) }); }
    if (this.ph && this.ph.zones) { var pz = this.ph.zones(this); if (pz) for (i = 0; i < pz.length; i++) { var zq = pz[i]; if (zq.z1 < pen - 300 || zq.z0 > lim) continue; if (zq.done == null) zq.done = hasSpike(zq.z0, zq.z1, zq.lv || 1); out.push(zq); } }
    for (i = 0; i < out.length; i++) { var zt = out[i]; zt.miss = zt.kind !== 'under' && !zt.done && pen > zt.z1 + 2; if (zt.kind !== 'under') { var bt = beatTarget(this.stage, zt); zt.tx = bt.X; zt.onBeat = bt.beat; } }
    out.sort(function (a, b) { return a.z0 - b.z0; }); return out;
  };
  // しくじりを一つ数える（二章）。続けて missMax 回でミス
  P.missOne = function (X, y, must) { if (!this.wave || this.over) return; this.missRun++; this.cleanJ = false; var ex = (this.missRun >= 3 ? 0.16 : this.missRun === 2 ? 0.08 : 0) + (must ? 0.18 : 0); if (ex) this.light = Math.max(0.02, this.light - ex); this.emit('missRun', X, y, { n: this.missRun, max: this.missMax }); };
  P.mustAt = function (X) { for (var i = 0; i < this.must.length; i++) if (X >= this.must[i][0] && X <= this.must[i][1]) return true; return false; };
  // 穴に落ちた旅人を、向こう岸（線がもう描いてある所）へ はい上がらせる。大事な所・向こう岸がまだない時は、しない（今まで通り落ちる）
  P.rescue = function () {
    var T = this.T, X1 = null, k, must9 = this.mustAt(T.X); if (!this.isHole(T.X) && !this.isHole(T.X - 8)) return false; // 穴の上にいる時だけ（紙のいちばん下の線に降りただけなら、はい上がらない）
    for (k = 0; k < 120; k++) { var xx = T.X + k * 6; if (xx > this.penX() - 8) break; if (!this.isHole(xx)) { var gg = this.g(xx); if (gg != null && gg !== Infinity) { X1 = xx + 6; break; } } }
    if (X1 == null) return false; var g1 = this.g(X1); if (g1 == null || g1 === Infinity) return false;
    T.X = X1; T.y = g1; T.vy = 0; T.onGround = true; T.inHole = false; T.hopN = 0; T.u = C.UMIN; T.jumped = false; T.dj = false; T.airT = 0;
    this.hits++; this.obsHits = (this.obsHits || 0) + 1; this.rescues++; this.light = Math.max(0.02, this.light - (this.stage.missHurt || 0.12) - 0.03);
    this.emit('rescue', T.X, T.y); this.missOne(T.X, T.y, must9); return true;
  };
  P.obsStep = function (dt, G) {
    var T = this.T, i, tNow = this.stageT();
    for (i = 0; i < this.obs.length; i++) { var o = this.obs[i]; if (o.pulse) o.h = o.h0 * (0.15 + 0.85 * Math.abs(Math.sin(Math.PI * (tNow / o.pulse[0] + (o.pulse[1] || 0))))); if (o.hit || o.past || !this.obsOn(o)) continue; var ox = this.obsX(o), dx = T.X - ox;
      if (dx > o.w / 2 + 8) { o.past = true; if (this.wave) this.missRun = 0; this.emit('obsPass', ox, T.y, { kind: o.kind }); continue; }
      if (Math.abs(dx) > o.w / 2 + 6) continue; var gy = this.g(ox); if (gy == null || gy === Infinity) continue;
      var gTr = this.g(T.X), topB = gy - o.h; if (o.block && gTr != null && gTr !== Infinity) topB = Math.max(topB, gTr - o.h - 16);
      if (o.block && T.y > topB + 3) { if (dx > -o.w / 2 - 6) { T.X = ox - o.w / 2 - 7; if (T.onGround || T.vy > 0) T.u = Math.min(T.u, T.onGround ? 8 : T.u); T.blocked = true; T.wallT = 0; if (!o.bump) { o.bump = true; this.emit('obsBump', T.X, T.y, { kind: o.kind }); }
        if (this.wave) { var must8 = !!(o.must || this.mustAt(ox)); o.stuck = (o.stuck || 0) + dt; if (o.stuck > 0.45) { o.hit = true; this.hits++; this.obsHits = (this.obsHits || 0) + 1; this.rescues++; this.light = Math.max(0.02, this.light - (this.stage.missHurt || 0.12)); T.vy = -Math.sqrt(2 * G * (o.h + 30)); T.u = Math.max(T.u, C.SCROLL * 0.7); T.onGround = false; T.jumped = true; T.dj = true; T.blocked = false; this.emit('scramble', T.X, T.y, { kind: o.kind }); this.missOne(T.X, T.y, must8); } } } continue; }
      if (T.y > gy - (o.alt || 0) - o.h + 3 && T.y - 44 < gy - (o.alt || 0)) { o.hit = true; this.hits++; this.obsHits = (this.obsHits || 0) + 1; if (o.dmg) this.light = Math.max(0.02, this.light - o.dmg); this.light = Math.max(0.02, this.light - (this.stage.obsHurt || 0.1)); this.missOne(T.X, T.y); T.u = Math.max(C.UMIN * 0.55, T.u * 0.45); if (T.onGround) { T.vy = -Math.sqrt(2 * G * 18); T.onGround = false; T.jumped = true; T.dj = true; } T.roll = { t: 0, dur: 0.5, crash: false, v: 0 }; this.emit('obsHit', T.X, T.y, { kind: o.kind }); }
    }
    for (i = 0; i < this.bounce.length; i++) { var b = this.bounce[i]; if (Math.abs(T.X - b.X) > b.w / 2) continue; if (!T.onGround) { var gB9 = b.si != null ? this.g(T.X) : null; if (!(gB9 != null && gB9 !== Infinity && T.vy > -40 && gB9 - T.y < 30)) continue; } /* 波は、少し浮いていても（地面から 30px 以内）弾む */ if (this.stageT() - b.used < 0.4) continue; b.used = this.stageT(); T.vy = -Math.sqrt(2 * G * (b.h || BOUNCE_H)); if (b.si != null) { T.u = Math.max(T.u, C.SCROLL * 0.95); if (this.spikes[b.si]) this.spikes[b.si].used = this.stageT(); this.cleanJ = true; } T.onGround = false; T.jumped = true; T.dj = false; T.y0air = T.y; T.roll = null; this.emit('bounce', T.X, T.y, b.si != null ? { si: b.si } : null); }
  };

  // 坂: 下った高さのぶん速く、上った高さのぶん遅く（高さと速さが、いつも同じ割合で入れかわる）
  // 坂: 下った高さのぶん速く、上った高さのぶん遅く。急な上り（横1に高さ1より急）ほど、本当の重さに近い強さで勢いが減る
  //（急な崖に速くつっこんでも、勢いで上がれるのは本当の放り上げと同じくらいの高さまで。あとは足と手の力で、ゆっくり）
  P.slopeE = function (dy, fl) { var T = this.T, gs = this.GS; if (dy < 0) { var sl = -dy / Math.max(0.05, T.u * C.DT * this.zoneF(T.X)), kk = K.clamp((sl - CLIMB) / 1.6, 0, 1); gs = K.lerp(gs, Math.max(gs, 0.85 * C.G * this.gravAt(T.X)), kk); } var q = T.u * T.u + 2 * gs * dy; fl = fl == null ? C.UMIN : fl; T.u = q > fl * fl ? Math.sqrt(q) : fl; };
  // ずり落ちる → がけの下で止まる → 少し下がって、助走をつけてもう一度（SLIP_TRY 回目で、へたりこむ）
  P.slipStep = function (dt) {
    var T = this.T, q = T.slip, sb; q.t += dt; T.vy = 0; T.onGround = true; T.slipAgo = 0; T.u = 0; T.climbing = false;
    function to(self, X) { var g = self.g(X); if (g == null || g === Infinity) return false; T.X = X; T.y = g; return true; }
    if (q.ph === 'slide') {
      sb = this.upS(T.X - 8); T.phase += 26 * dt;
      if (sb > WALK * 0.7) q.ub = Math.min(200, q.ub + 560 * Math.min(1, sb / 3) * dt); else q.ub -= 520 * dt;
      if ((q.ub <= 0 && q.t > 0.12) || !to(this, T.X - Math.max(0, q.ub) * dt) || q.t > 2.5) { q.ub = 0; q.ph = 'rest'; q.t = 0; this.emit('slipStop', T.X, T.y, { n: T.slipN }); }
    } else if (q.ph === 'rest') {
      if (q.t > 0.35) { q.t = 0; if (T.slipN >= SLIP_TRY) { q.ph = 'stuck'; this.emit('giveup', T.X, T.y); } else { q.ph = 'back'; this.emit('retry', T.X, T.y, { n: T.slipN }); } }
    } else if (q.ph === 'back') {
      T.phase -= 46 * dt / 8.4; if (this.upS(T.X - 6) < WALK) to(this, T.X - 46 * dt);
      if (q.t > 0.32) { T.slip = null; T.sprint = 0.9; T.stam = this.stamMax(T.X); T.u = Math.min(C.UMAX, 200 + 80 * T.slipN + Math.max(0, this.penX() - T.X - this.L0) * 0.25); this.emit('sprint', T.X, T.y, { n: T.slipN }); }
    }
    return true;
  };
  // なぞった軌跡が、うしろから押す
  P.friend = function (id) { this.push = 1.7; if (this.eraser) this.eraser.kick = Math.max(this.eraser.kick, Math.min(110, this.eraser.kick + 80)); this.emit('friend', this.T.X, this.T.y, { id: id }); };
  P.relight = function (v, X, y, how) { this.dark = false; this.darkT = 0; this.light = Math.max(this.light, v); this.low = this.light < 0.36; this.emit(how, X, y); };
  P.supY = function (X) { var z = inAny(this.sup, X); if (!z) return this.dotY; return K.clamp(K.lerp(this.dotY, 2 * z.c - this.dotY, this.supK(X)), C.TOP + 4, C.BOT - 4); };
  // これから旅人が拾うことが決まっている光（灯の予約）
  P.pending = function () { var i, s, n = 0, X = this.T.active ? this.T.X : -1e9; for (i = 0; i < this.stars.length; i++) { s = this.stars[i]; if (s.reach && !s.taken && s.X > X - 10) n++; } return n * (this.stage.gain || 0.36); };
  // なぞる
  P.traceStep = function () {
    var X = this.penX(), i, t; for (i = 0; i < this.traces.length; i++) {
      t = this.traces[i]; if (t.st === 2 || t.st === 3) { t.t += C.DT; continue; } if (X < t.X0) continue;
      if (t.st === 0) { t.st = 1; this.emit('traceStart', t.X0, t.b, t); }
      if (X <= t.X1) { var y = K.traceY(t, (X - t.X0) / (t.X1 - t.X0)), e = Math.abs(this.dotY - y); t.err += (e - t.err) * 0.14; t.n++; if (e < C.TRACE) t.ok++; t.on = e < C.TRACE; }
      else { var r = t.n ? t.ok / t.n : 0; t.r = r; t.on = false; t.t = 0; if (r >= 0.55) { t.st = 2; t.grade = r >= 0.84 ? 2 : 1; this.traced++; this.chain += 2; this.chainMax = Math.max(this.chainMax, this.chain); if (this.dark) this.relight(0.34, t.X1, this.dotY, 'spark'); else this.light = Math.min(1, this.light + 0.22); this.emit('trace', t.X1, this.dotY, t); } else { t.st = 3; this.emit('traceMiss', t.X1, this.dotY, t); } }
    }
  };
  // ミチの書き込みと、返事
  P.askStep = function () {
    var tS = this.stageT(), m = this.stage.memos || [], i, a, d; if (this.memoI < m.length && tS >= m[this.memoI][0]) { this.emit('memo', this.penX(), 0, { text: m[this.memoI][1], dur: m[this.memoI][2], mood: m[this.memoI][3] }); this.memoI++; }
    for (i = 0; i < this.asks.length; i++) {
      a = this.asks[i]; d = a.d; if (a.st === 0) { if (tS >= d.t) { a.st = 1; a.t = 0; a.y0 = this.dotY; a.hi = a.lo = a.ext = this.dotY; a.dir = 0; a.turns = 0; a.still = 0; this.emit('ask', this.penX(), this.dotY, { text: d.q, kind: d.kind }); } continue; }
      if (a.st === 1) {
        a.t += C.DT; var y = this.dotY, res = null; if (a.t < (d.wait || 0.9)) { a.y0 = a.hi = a.lo = a.ext = y; continue; }
        a.hi = Math.min(a.hi, y); a.lo = Math.max(a.lo, y); a.still = Math.abs(this.vy) < 22 ? a.still + C.DT : 0;
        // 返事は、上か下の帯に ASK_HOLD 秒とどまる仕草。ふつうに動いているだけでは、答えにならない
        var bb = this.bounds(this.penX()), bw = (bb[1] - bb[0]) * 0.27, band = y <= bb[0] + bw ? -1 : y >= bb[1] - bw ? 1 : 0, pg = 0, mk;
        if (d.kind === 'up' || d.kind === 'down' || d.kind === 'yn') {
          var want = d.kind === 'up' ? -1 : d.kind === 'down' ? 1 : 0;
          if (band !== 0 && (want === 0 || band === want)) { if (band !== a.band) a.hold = 0; a.band = band; a.hold += C.DT; } else a.hold = Math.max(0, a.hold - C.DT * 1.5);
          pg = a.hold / ASK_HOLD; if (a.hold >= ASK_HOLD) res = d.kind === 'yn' ? (a.band < 0 ? 'up' : 'down') : 'yes';
        } else if (d.kind === 'stop') { pg = a.still / 0.95; if (a.still > 0.95) res = 'yes'; }
        else if (d.kind === 'wave') {
          if (d.amp) { if (a.dir >= 0 && y < a.ext - d.amp) { a.dir = -1; a.turns++; a.ext = y; } else if (a.dir <= 0 && y > a.ext + d.amp) { a.dir = 1; a.turns++; a.ext = y; } else if (a.dir < 0) a.ext = Math.min(a.ext, y); else if (a.dir > 0) a.ext = Math.max(a.ext, y); pg = a.turns / 4; if (a.turns >= 4) res = 'yes'; }
          else { if (band !== 0 && band !== a.lastBand) { a.lastBand = band; a.turns++; } pg = a.turns / 3; if (a.turns >= 3) res = 'yes'; }
        }
        a.prog = K.clamp(pg, 0, 1); mk = Math.floor(a.prog * 3 + 1e-6); if (mk > a.marks && mk < 3) { a.marks = mk; this.emit('askMark', this.penX(), y, { n: mk, kind: d.kind }); } else if (mk < a.marks) a.marks = mk;
        if (!res && a.t > (d.len || 3.6)) res = 'none'; if (res) { a.st = 2; a.res = res; a.Xr = this.penX(); if (res !== 'none') { this.yes++; this.emit('answer', this.penX(), this.dotY, { res: res }); } }
      } else if (a.st === 2 && this.T.active && this.T.X >= a.Xr) {
        a.st = 3; this.emit('reply', this.T.X, this.T.y, { res: a.res, text: a.res === 'none' ? d.none : (d[a.res] || d.yes), ok: a.res !== 'none' });
        // 答えてくれたら、その夜のシール（ミチが線の先っぽに貼る）
        if (a.res !== 'none' && this.stage.stk && !this.stkGot) { this.stkGot = true; this.stkT = STK_DELAY; this.emit('sticker', this.T.X, this.T.y, { night: +this.stage.id, k: this.stage.stk, delay: STK_DELAY, say: this.stage.stkSay || null }); }
      }
    }
  };
  // 隠れた猫・シールが貼られる時・三夜の顔（遊びの決まりは変えない。出来事を出すだけ）
  P.storyStep = function () {
    var X = this.penX(), tS = this.stageT(), i, c, night = +this.stage.id;
    for (i = 0; i < this.cats.length; i++) { c = this.cats[i]; if (!c.marked && X >= c.X) { c.marked = true; if (Math.abs(this.dotY - c.y) < CAT_R) { c.got = true; this.catGot++; this.catT = CAT_DELAY; this.emit('cat', c.X, c.y, { night: night, delay: CAT_DELAY }); } } }
    if (this.catT > 0) { this.catT -= C.DT; if (this.catT <= 0) { this.catT = 0; this.catOn = true; this.emit('catOn', X, this.dotY, { night: night }); } }
    if (this.stkT > 0) { this.stkT -= C.DT; if (this.stkT <= 0) { this.stkT = 0; this.stkOn = true; this.emit('stickerOn', X, this.dotY, { night: night, k: this.stage.stk }); } }
    // 夜ごとの見せ場（机の上の物が入ってくる）。時刻は stage.fx、絵は intrude.js、音は audio.js がこの出来事を聞く
    if (this.ph && this.ph.step) this.ph.step(this, C.DT);
    var fx = this.stage.fx; if (fx) while (this.fxI < fx.length && tS >= fx[this.fxI][0]) { this.emit(fx[this.fxI][1], X, this.dotY, { t: fx[this.fxI][0], night: night }); this.fxI++; }
    var fc = this.stage.face; if (fc != null && this.faceS < 2) { if (this.faceS === 0 && tS >= fc) { this.faceS = 1; this.emit('faceDraw', X, this.dotY, { dur: FACE_DUR }); } else if (this.faceS === 1 && tS >= fc + FACE_DUR) { this.faceS = 2; this.emit('faceDone', X, this.dotY); } }
  };
  P.endWith = function (type, reason) {
    this.ending = { type: type, reason: reason, t: 0, dur: type === 'clear' ? 1.5 : 0.6 };
    this.emit(type === 'clear' ? 'clear' : 'fail', this.T.X, this.T.y, reason);
  };
  P.stepEnding = function () {
    this.ending.t += C.DT; if (this.ending.type === 'clear') this.coast();
    if (this.ending.t >= this.ending.dur) this.over = { type: this.ending.type, reason: this.ending.reason };
  };
  // ---- スタート台: 「よーい」の間は時間が進まない。ハートの高さで、旅人の立つ台（足もとから「いま」までの平らな線）が上下する ----
  P.preStep = function (inp) {
    var q = this.pre, b = this.bounds(0), lo = b[0] + 26, hi = b[1] - 8, n;
    q.t += C.DT;
    if (inp) { if (inp.dir) this.target = this.dotY + inp.dir * 40; else if (inp.y != null) this.target = inp.y; }
    this.target = K.clamp(this.target, lo, hi);
    var wantV = K.clamp((this.target - this.dotY) * C.EASE, -C.VMAX, C.VMAX); this.vy += (wantV - this.vy) * (1 - Math.exp(-C.DT / C.LAGV));
    this.dotY = K.clamp(this.dotY + this.vy * C.DT, lo, hi); if (this.dotY <= lo || this.dotY >= hi) this.vy = 0;
    for (n = 0; n < this.hist.length; n++) this.hist[n] = this.dotY;
    this.prevY = this.dotY; if (this.T.active) { this.T.y = this.dotY; this.T.vy = 0; this.T.onGround = true; this.T.y0air = this.dotY; }
    n = Math.floor(q.t / PRE_BEAT + 1e-9); if (n > q.n && n <= 3) { q.n = n; this.emit('preBeat', 0, this.dotY, { n: n }); }
    if (q.t >= PRE_GO - 0.14) q.best = Math.max(q.best, this.vy);
    if (q.t >= PRE_GO - 1e-9) { this.pre = null; this.go = { t: 0, best: q.best, h: this.dotY }; this.run.padX = this.T.X; this.run.padH = this.dotY; this.emit('go', 0, this.dotY, { h: this.dotY }); }
  };
  // ドンのあと 0.22 秒まで、ふりおろしを見る
  P.goStep = function () {
    var g = this.go; g.t += C.DT; g.best = Math.max(g.best, this.vy); if (g.t < 0.22 && g.best < ROCKET_V) return;
    this.go = null; var T = this.T;
    if (g.best >= ROCKET_V && T.active) { this.run.rocket = true; T.u = Math.max(T.u, C.SCROLL * 1.55); T.sprint = 0.9; this.chain++; this.chainMax = Math.max(this.chainMax, this.chain); this.emit('rocket', T.X, T.y, { v: g.best }); }
    else this.emit('start', T.X, T.y);
  };
  // ゴール: 旅人がゴールの線を越えた時の速さ（ふつうの速さの何倍か）と、宙にいたか。決め方の位（3 金: ×1.8 か 宙で×1.45・2 銀: ×1.4 か 宙で×1.1・1 銅）
  P.goalRun = function () {
    var T = this.T, v = T.u / C.SCROLL, air = !T.onGround && !T.orb, rank = v >= 1.8 || (air && v >= 1.45) ? 3 : v >= 1.4 || (air && v >= 1.1) ? 2 : 1, kind = air ? 'dive' : v >= 1.6 ? 'dash' : v >= 1.25 ? 'run' : 'walk';
    this.run.goal = { v: Math.round(v * 100) / 100, air: air, rank: rank, kind: kind };
    this.emit('goal', T.X, T.y, this.run.goal); if (rank >= 2) this.hitStop = Math.max(this.hitStop, rank === 3 ? 0.16 : 0.08);
  };
  // クリアのあと: 旅人は勢いのまま少し走りぬけて止まる（宙にいたら着地まで）。「いま」の線はこえない
  P.coast = function () {
    var T = this.T, dt = C.DT; if (!T.active || this.sp || this.v3) return;
    T.u *= Math.exp(-dt * 1.7); if (T.u < 8) return; var Xn = Math.min(T.X + T.u * dt, this.penX() - 14), gn = this.g(Xn);
    if (!T.onGround) { T.vy += C.G * dt; var yn = T.y + T.vy * dt; T.X = Xn; if (gn != null && gn !== Infinity && yn >= gn) { T.y = gn; T.vy = 0; T.onGround = true; } else T.y = Math.min(yn, C.H + 40); }
    else if (gn != null && gn !== Infinity && Math.abs(gn - T.y) < 40) { T.X = Xn; T.y = gn; } else if (gn === Infinity) { T.onGround = false; T.vy = 0; T.X = Xn; }
    T.phase += T.u * dt / 8.4;
  };
  K.Sim = Sim;
})(typeof window !== 'undefined' ? window : globalThis);
