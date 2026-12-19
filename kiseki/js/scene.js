// 遊びの画面（手前の絵）。線・草木・光・危ないもの・旅人・弦・HUD。背景の水彩は gl.js
(function (root) {
  'use strict';
  var K = root.K, C = K.C, A = K.actor, wc = K.wc;
  var F_UI = "'KisekiKlee','Klee One','Yu Kyokasho',sans-serif", F_HAND = "'KisekiHand','Zen Kurenaido','Klee One',sans-serif";
  K.FONT = { ui: F_UI, hand: F_HAND };
  var RED = '#d8402c', GOLD = '#e0a51e', INK = '#22305c';
  var S = K.Scene = { parts: [], weather: [], prints: [], waves: [], ringFx: [], flags: [], notes: [], shake: 0, hitFlash: 0, tSinceStart: 0, punch: 0, singT: 0, satNow: 1, view: [C.W / 2, C.H / 2, 1], titleT: 9, reveal: 1, revC: [C.NOW_X, 300], px: 1, lampL: 1, lampR: 1500, lid: 0, blinkT: null, blinkIn: 1, wake: 0, lampPop: 0, lsw: 0, lswV: 0, darkK: 0 };
  var fg, fx, gw, gx, GS = 0.5;

  S.setSize = function (px) { S.px = px; if (!fg) { fg = wc.canvas(C.W * px, C.H * px); gw = wc.canvas(C.W * GS, C.H * GS); gx = gw.getContext('2d'); } fg.width = Math.round(C.W * px); fg.height = Math.round(C.H * px); fx = fg.getContext('2d'); S.fg = fg; S.fx = fx; S.gw = gw; S.gx = gx; };
  S.reset = function (keep) { if (K.moves) K.moves.reset(); if (K.gapWarn) K.gapWarn.reset(); if (K.live) K.live.reset(); if (K.show) K.show.reset(); S.stains = []; S.lrings = []; S.parts.length = 0; S.prints.length = 0; S.waves.length = 0; S.ringFx = []; S.flags = []; S.notes = []; S.shake = 0; S.hitFlash = 0; S.tSinceStart = 0; S.punch = 0; S.tint = [1, 1, 1]; S.tintK = 0; S.scarf = new A.Scarf(9, 6.4); S.lant = null; S.titleT = 0; S.satNow = 1; S.view = [C.W / 2, C.H / 2, 1]; S.weather = []; S.wTheme = null; S.ghost = 0; S.slowK = 1; S.memo = null; S.memoQ = []; S.dotCry = 0; S.dotShy = 0; S.stkFrom = null; S.catFrom = null; S.stallFx = 0; S.marks = []; S.joy = 0; S.tilt = 0; S.darkK = 0; S.ball = null; S.friend = null; S.chainT = 0; S.bloomK = 0; S.fact = null; S.lampL = 1; S.lampR = 1500; S.lid = 0; S.blinkT = null; S.blinkIn = 1; S.wake = 0; S.lampPop = 0; S.lsw = 0; S.lswV = 0; S.capT = -99; S.capLine = null; S.capNote = null; S.lineSt = {}; S.noteSt = {}; S.beatK = 0; S.stkPop = 0; S.easyT = 0; if (!lampArt) lampArt = mkLamp(); if (!lidTile) lidTile = mkLidTile(); if (!keep) { S.reveal = 0; } };
  S.burst = function (X, y, n, o) {
    o = o || {}; for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, v = (30 + Math.random() * 130) * (o.sp || 1); S.parts.push({ X: X, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), life: (0.4 + Math.random() * 0.7) * (o.life || 1), L: (o.life || 1), col: o.col || INK, kind: o.kind || 'dot', r: (0.8 + Math.random() * 1.8) * (o.r || 1), g: o.g == null ? 130 : o.g, rot: Math.random() * 6, w: (Math.random() - 0.5) * 8 }); }
  };
  S.onEvent = function (e, sim) {
    if (K.Ch2fx) K.Ch2fx.onEvent(e, sim, S); if (K.Ch3fx) K.Ch3fx.onEvent(e, sim, S); if (K.Bonus) K.Bonus.onEvent(e, sim, S); if (K.Juice) K.Juice.onEvent(e, sim, S); if (K.Loops) K.Loops.onEvent(e, sim, S); if (K.SG) K.SG.onEvent(e, sim, S);
    if (K.live) K.live.onEvent(e, sim); if (K.show) K.show.onEvent(e, sim);
    switch (e.type) {
      case 'star': if (K.Ch2fx && K.Ch2fx.on(sim)) { K.Ch2fx.starFx(e, sim, S); break; } S.burst(e.X, e.y, 9, { col: '#f4c23c', kind: 'pstar', sp: 0.95, g: 70, life: 1.5, r: 1.1 }); S.burst(e.X, e.y, 6, { col: '#fff2b8', kind: 'pstar', sp: 0.6, g: 50, life: 1.1, r: 0.75 }); S.waves.push({ X: e.X, t: 0 }); S.punch = Math.max(S.punch, 0.5); S.stains = S.stains || []; S.stains.push({ X: e.X, y: e.y, t: 0, v: S.stains.length % 3 }); if (S.stains.length > 30) S.stains.shift(); S.lrings = S.lrings || []; S.lrings.push({ X: e.X, y: e.y, t: -(e.sd || 0), v: S.lrings.length % 5 }); S.toLamp = S.toLamp || []; for (var i = 0; i < 3; i++) S.toLamp.push({ X: e.X, y: e.y, t: -i * 0.06, sw: [-1, 0.35, 1][i], h: [] }); break;
      case 'memo': S.say(e.a.text, e.a.dur, e.a.mood); break;
      case 'ask': S.say(e.a.text, 5.2, '', 'ask'); break;
      case 'answer': S.marks.push({ X: e.X, t: 0, done: 0 }); S.burst(e.X, e.y, 8, { col: RED, kind: 'leaf', sp: 0.6, g: 20 }); S.punch = 0.4; break;
      case 'reply': S.marks.forEach(function (q) { if (q.X <= e.X + 2 && !q.done) q.done = 0.01; }); if (e.a.text) S.say(e.a.text, 3.8, '', 'reply'); if (e.a.ok) { S.joy = 1.5; S.burst(e.X, e.y - 60, 12, { col: '#f08aa0', kind: 'heart', sp: 0.7, up: 60, g: 30, life: 1.6 }); } else S.tilt = 1.2; break;
      case 'trace': S.fact = { tr: e.a, t: 0, noText: true }; S.burst(e.X - 20, e.y, e.a.grade > 1 ? 34 : 18, { col: '#f2c443', kind: 'leaf', sp: 1.3, g: 50, life: 1.6 }); S.waves.push({ X: e.X, t: 0 }); S.punch = 0.8; break;
      case 'traceMiss': S.burst(e.X, e.y, 5, { col: '#8a8f9c', kind: 'puff', sp: 0.4, g: 10 }); break;
      // 灯が弱くなった: 字は一度だけ（点のそばのランタンが脈打って知らせる）。声はいつもどおり
      case 'low': var ch2L = sim.stage && sim.stage.ch === 2, lowS = ch2L ? K.T('はあ、はあ……いきが くるしい。シャボン玉を！', 'Huff... out of breath. Pop a bubble!') : K.T('ふぁ……ねむくなってきた。光をひろって', 'Yawn... getting sleepy. Grab a light.'); if (!S.lowTold && !(S.toast && S.toast.pop) && capFree()) { S.lowTold = true; S.toast = { s: lowS, t: 0 }; capStart(); }
        if (K.voice && (!K.state || K.state.screen === 'play')) K.voice.say(lowS); break;
      case 'lowBeat': S.beatK = 1; break;
      case 'wallBreak': S.burst(e.X, e.y, 24, { col: '#5a4a44', kind: 'ink', sp: 1.4, r: 1.6 }); S.shake = Math.max(S.shake, 0.35); break;
      case 'dark': S.shake = 0.3; S.toast = null; S.blinkT = null;
        if (K.voice && (!K.state || K.state.screen === 'play')) K.voice.say(sim.stage && sim.stage.ch === 2 ? K.T('はあ……はあ……', 'huff... huff...') : K.T('……すう', '...zzz')); break;
      // 起きた: まぶたが、ぱちっと開く
      case 'spark': case 'relight': S.punch = 0.9; S.burst(e.X, e.y, 26, { col: sim.stage && sim.stage.ch === 2 ? '#bfe2ff' : '#ffd25a', kind: 'leaf', sp: 1.4, g: 30, life: 1.5 }); S.waves.push({ X: e.X, t: 0 }); S.toast = { s: sim.stage && sim.stage.ch === 2 ? K.T('ふう、まだ いける！', 'Phew, I can keep going!') : K.T('はっ！ ねてないよ！', 'Huh! I wasn\'t asleep!'), t: 0, pop: true };
        if (K.voice && (!K.state || K.state.screen === 'play')) K.voice.say(S.toast.s); S.wake = 0.5; S.lampPop = 1; S.blinkT = null; S.blinkIn = 3.4; break;
      case 'friend': S.friend = { id: e.a.id, t: 0 }; S.burst(e.X - 60, e.y - 30, 26, { col: '#f2c443', kind: 'leaf', sp: 1.4, g: 30, life: 1.6 }); S.punch = 0.7; break;
      case 'mark': S.chainT = 0.9; if (e.a) { e.a.mT = S.tSinceStart; e.a.sT = S.tSinceStart + (e.sd || 0); } S.burst(e.X, e.y, 4, { col: '#f4c23c', kind: 'pstar', sp: 0.45, g: 30, life: 0.8, r: 0.7 }); break;
      case 'miss': if (e.a) e.a.mT = S.tSinceStart; S.burst(e.X, e.y, 5, { col: '#8c8a96', kind: 'dot', sp: 0.35, g: 120, life: 0.7, r: 0.8 }); break;
      // シール: ミチの手から、線の先っぽ（点）へ飛んで、ぺたっと貼られる。猫は、見つけた所から
      case 'sticker': S.stkFrom = { X: e.X, y: e.y - 44 }; S.burst(e.X, e.y - 44, 8, { col: '#f6d36a', kind: 'leaf', sp: 0.5, g: 20 }); if (e.a.say) S.say(e.a.say, 3, 'joy', '', true); break;
      case 'cat': S.catFrom = { X: e.X, y: e.y }; S.burst(e.X, e.y, 12, { col: '#e8a24a', kind: 'leaf', sp: 0.8, g: 10, life: 1.2 }); S.punch = Math.max(S.punch, 0.5); break;
      case 'stickerOn': case 'catOn': S.stkPop = 1; S.dotShy = 1.7; S.punch = Math.max(S.punch, 0.45); S.burst(sim.penX(), e.y, 9, { col: '#f08aa0', kind: 'heart', sp: 0.5, up: 40, g: 20, life: 1.1 }); break;
      case 'stickerStall': S.stallFx = e.a.dur || 0.75; S.shake = Math.max(S.shake, 0.18); if (sim.stage.stallSay && e.a.n <= sim.stage.stallSay.length) S.say(sim.stage.stallSay[e.a.n - 1], 3.2, 'joy', '', true); break;
      case 'faceDone': S.dotShy = 1.2; S.burst(sim.penX(), e.y, 10, { col: '#2b2a3a', kind: 'ink', sp: 0.5, r: 0.8 }); break;
      case 'hit': S.shake = 0.3; S.hitFlash = 0.3; S.dotCry = 1.6; S.dotShy = 0; S.burst(sim.penX(), e.y, 22, { col: (K.THEMES[S.themeId] || {}).hazCol || '#25242e', kind: 'ink', sp: 1.2, r: 1.5 }); break;
      case 'ring': S.ringFx.push({ X: e.X, y0: e.a.y0, y1: e.y, t: 0.7 }); S.burst(e.X, e.a.y0, 14, { col: '#8c6cd0', kind: 'leaf' }); S.burst(e.X, e.y, 14, { col: '#8c6cd0', kind: 'leaf' }); S.punch = 0.6; if (S.spectral) { var dd = Math.abs(e.a.y0 - e.y); S.tint = dd > 260 ? [1.15, 0.62, 0.62] : dd > 200 ? [0.55, 1.0, 1.1] : [0.8, 0.66, 1.25]; S.tintK = 0.75; } break;
      case 'land': S.burst(e.X, e.y, 9, { col: '#fff3d6', sp: 0.5, g: 30, kind: 'puff', r: 2.4 }); S.squash = 1; break;
      case 'crash': S.burst(e.X, e.y, 16, { col: '#fff3d6', sp: 0.9, g: 40, kind: 'puff', r: 2.8 }); S.burst(e.X, e.y, 8, { col: '#8a7a68', kind: 'crumb', sp: 0.8, r: 1.2 }); S.shake = Math.max(S.shake, 0.32); break;
      case 'roll': case 'trip': S.burst(e.X, e.y, 7, { col: '#fff3d6', sp: 0.5, g: 30, kind: 'puff', r: 2 }); break;
      case 'sprawl': S.burst(e.X + 20, e.y, 12, { col: '#fff3d6', sp: 0.7, g: 30, kind: 'puff', r: 2.4 }); S.shake = Math.max(S.shake, 0.18); break;
      case 'slip': S.burst(e.X, e.y, 6, { col: '#8a7a68', kind: 'crumb', sp: 0.6, r: 1 }); break;
      case 'hop': case 'jump': S.burst(e.X, e.y, 6, { col: '#fff3d6', sp: 0.4, g: 20, kind: 'puff', r: 2 }); break;
      case 'scarf': S.burst(e.X, e.y - 30, 14, { col: RED, kind: 'leaf', g: 40 }); S.punch = 0.6; break;
      case 'wordLand': S.burst(e.X, e.y, 12, { col: INK, kind: 'ink', sp: 0.6 }); S.shake = Math.max(S.shake, 0.12); break;
      case 'birdOff': S.burst(e.X, e.y, 10, { col: '#2b2a36', kind: 'feather', g: 30, life: 1.6 }); S.punch = 0.3; break;
      case 'peck': S.burst(e.X, e.y, 14, { col: '#c8a063', kind: 'ink', sp: 0.7 }); S.shake = Math.max(S.shake, 0.1); break;
      case 'check': S.flags.push({ X: e.X, t: 0 }); S.burst(e.X, e.y - 20, 10, { col: RED, kind: 'leaf', g: 30 }); break;
      case 'step': if (S.prints.length > 260) S.prints.splice(0, 60); S.prints.push({ X: e.X, y: e.y, k: S.prints.length % 2, b: 0 }); if (sim.stage.twin && sim.stageT() > sim.stage.twin) S.prints.push({ X: e.X - 16, y: e.y, k: S.prints.length % 2, b: 1 }); if (sim.g(e.X) != null && Math.abs(sim.T.u) > 190) S.burst(e.X - 4, e.y, 2, { col: '#fff3d6', sp: 0.3, g: 10, kind: 'puff', r: 1.6 }); break;
      case 'chaser': S.shake = 0.15; break;
      case 'eraser': S.shake = 0.7; break;
      case 'eraserWarn': S.shake = 0.9; if (S.memo && S.memo.kind !== 'ask' && S.memo.kind !== 'reply') S.memo.t = Math.max(S.memo.t, S.memo.dur - 0.3); S.capLine = null; S.toast = { s: K.t('comes'), t: 0, big: true }; capStart(); break;
      case 'graze': S.burst(e.X, e.y, 5, { col: '#fbf6e8', kind: 'ink', sp: 0.8, r: 1.3 }); S.shake = Math.max(S.shake, 0.08); break;
      case 'fail': S.shake = 0.25; break;
      case 'clear': S.waves.push({ X: e.X, t: 0 }); S.burst(e.X, e.y - 30, 40, { col: '#f2c443', kind: 'leaf', sp: 1.6, g: 40, life: 2 }); break;
      // 机の上の物が入ってくる見せ場（intrude.js）
      default: if (K.Intrude && K.Intrude.onEvent) K.Intrude.onEvent(e, sim, S);
    }
  };
  var GEAR = { slope: 'feather', forest: 'hood', wave: 'straw', greek: 'laurel', soot: 'beret', rope: 'pole', star: 'nightcap', moon: 'helmet', atom: 'glasses', road: 'cap' };
  function pose(sim, clock, dt) {
    var T = sim.T, sl = T.onGround ? (sim.sp && T.sl != null ? T.sl : sim.slopeBack(T.X)) : 0, o = { t: clock, phase: T.phase, u: T.u, air: !T.onGround, vy: T.vy, slope: sl, scale: 1.28, scarf: sim.scarf === 'worn', blink: (clock % 3.1) < 0.12, sing: S.singT > 0 ? Math.min(1, S.singT / 0.16) : 0, squash: S.squash > 0 ? S.squash : 0, dir: 1 };
    o.slide = T.onGround && sl > 0.75 && T.u > 190 ? Math.min(1, (S.slideT || 0)) : 0; o.rot = T.onGround ? Math.atan(sl) * (o.slide ? 0.8 : 0.1) : K.clamp(T.vy / 1100, -0.22, 0.3);
    // 足もとの様子でのしぐさ（js/moves.js）。下の決まり（こわがる・手をふる など）が、あとから上書きする
    if (K.moves && !sim.sp) K.moves.apply(o, sim); // 宇宙の面（体が軽い）は、地上の しぐさ（よいしょ 等）を使わない。字は ch3fx.js
    if (K.show && K.show.shocked()) o.wow = true;
    if (sim.eraser && sim.eraser.on && T.X - sim.eraser.X < 150) o.fear = true; if (sim.edgeT > 0.05) o.fear = true; if (sim.light < 0.22) o.headTilt = 0.2;
    if (T.blocked && T.onGround) o.still = true; if (sim.penX() - T.X < 0.3 * sim.L0 && !sim.ending) o.fear = true;
    // 三夜: うしろ（左、過去のほう）へ手をふる
    var wb = sim.stage.waveBack, tw = sim.stageT(); if (wb && tw >= wb[0] && tw <= wb[1] && !sim.ending) { o.waveB = true; o.look = K.smooth(Math.min(tw - wb[0], wb[1] - tw) / 0.3); o.smile = true; o.fear = false; }
    o.gear = sim.stage.boss ? null : GEAR[sim.stage.theme]; if (S.joy > 0 && !sim.ending) { o.smile = true; o.wave = true; o.lift = Math.abs(Math.sin(S.joy * 7)) * 9; } if (S.tilt > 0) o.headTilt = 0.28; if (sim.dark) { o.fear = true; o.headTilt = 0.1; } if (sim.stage.boss && sim.stageT() > 6) o.sad = true; if (S.poseX) Object.assign(o, S.poseX);
    // 三章（宇宙）: 月のまわりを走る間は、足を月に向ける。宙を ふわっと飛んでいる間は、目を丸く
    if (sim.sp) { if (T.spin != null) { o.rot = T.spin; o.rotFree = true; o.air = false; o.wow = true; } else if (!T.onGround && T.floated) o.wow = true; }
    // 一章・二章の輪（js/loops.js）: レールを走る間は、足をレールに、頭を輪の内がわへ
    if (T.rail && T.spin != null) { o.rot = T.spin; o.rotFree = true; o.air = false; o.wow = true; o.slide = 0; o.still = false; o.climb = 0; }
    return o;
  }
  S.update = function (dt, sim, clock) {
    S.tSinceStart += dt; S.titleT += dt; if (S.shake > 0) S.shake = Math.max(0, S.shake - dt); if (S.hitFlash > 0) S.hitFlash -= dt; S.punch *= Math.exp(-dt * 7); S.singT -= dt; if (S.squash > 0) S.squash = Math.max(0, S.squash - dt * 4.5); S.tintK *= Math.exp(-dt * 0.55); if (S.reveal < 1) S.reveal = Math.min(1, S.reveal + dt / 1.15); if (S.toast) { S.toast.t += dt; if (S.toast.t > 2.2) S.toast = null; }
    var i, p; for (i = 0; i < S.parts.length; i++) { p = S.parts[i]; p.X += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.vx *= Math.exp(-dt * 0.9); p.rot += p.w * dt; p.life -= dt; if (p.kind === 'leaf' || p.kind === 'feather' || p.kind === 'pstar') { p.vx += Math.sin(p.rot * 1.3) * 30 * dt; p.vy *= Math.exp(-dt * 1.4); } }
    S.parts = S.parts.filter(function (q) { return q.life > 0; }); if (S.parts.length > 420) S.parts.splice(0, S.parts.length - 420);
    S.ringFx = S.ringFx.filter(function (r) { r.t -= dt; return r.t > 0; }); S.waves = S.waves.filter(function (w) { w.t += dt; return w.t < 2; }); S.flags.forEach(function (f) { f.t += dt; });
    if (S.toLamp) S.toLamp = S.toLamp.filter(function (q) { q.t += dt; return q.t < 0.6; }); if (S.lrings) S.lrings = S.lrings.filter(function (q) { q.t += dt; return q.t < 0.6; }); if (S.stains) S.stains.forEach(function (q) { q.t += dt; });
    if (sim) {
      if (K.moves) K.moves.update(dt, sim); if (K.gapWarn) K.gapWarn.update(dt, sim); if (K.live) K.live.update(dt, sim); if (K.show) K.show.update(dt, sim);
      var T = sim.T, sl = T.onGround ? sim.slopeBack(T.X) : 0; S.slideT = K.clamp((S.slideT || 0) + (sl > 0.75 && T.u > 190 ? dt * 5 : -dt * 5), 0, 1);
      var want = K.smooth(sim.light / 0.5) * 0.6 + 0.4; if (sim.dark) want = 0.55; if (sim.ending && sim.ending.type === 'clear') want = 1.08; if (sim.f < 0.4 && sim.inZeno && sim.inZeno(sim.penX())) want *= 0.35 + 1.6 * sim.f; S.satNow += (want - S.satNow) * (1 - Math.exp(-dt * 4));
      if (T.active && !sim.ending) { var sx = C.NOW_X + T.X - sim.penX(), sy9 = T.y, o = pose(sim, clock || 0); if (sim.v3 && K.V3) { var tk9 = K.V3.travK(sim); sx = tk9.x; sy9 = tk9.y; } var nk = A.neck(sx, sy9, o); S.scarf && S.scarf.step(nk[0], nk[1], dt, T.u * 0.9, Math.sin((clock || 0) * 1.3) * 30); }
      // 手に下げた灯りのゆれ（振り子）。走るとうしろへ、歩くたびに小さくゆれる
      if (T.active) { var swT = K.clamp((T.u - 150) * 0.0016, -0.3, 0.42) + (T.onGround ? 0 : K.clamp(T.vy * 0.0005, -0.25, 0.25)); S.lswV += ((swT - S.lsw) * 70 - S.lswV * 4.2) * Math.min(dt, 0.05) + (T.onGround && !T.blocked ? Math.cos(T.phase * 2) * 1.5 * dt * K.clamp(T.u / 220, 0, 1.4) : 0); S.lsw = K.clamp(S.lsw + S.lswV * Math.min(dt, 0.05), -0.8, 0.8); }
      stepLamp(dt, sim);
    }
    S.tickMemo(dt); if (S.beatK > 0) S.beatK = Math.max(0, S.beatK - dt * 4.5); if (S.stkPop > 0) S.stkPop = Math.max(0, S.stkPop - dt * 1.4); if (S.dotCry > 0) S.dotCry -= dt; if (S.dotShy > 0) S.dotShy -= dt; if (S.stallFx > 0) S.stallFx -= dt; if (S.joy > 0) S.joy -= dt; if (S.tilt > 0) S.tilt -= dt; if (S.chainT > 0) S.chainT -= dt; if (S.friend) S.friend.t += dt; if (S.fact) { S.fact.t += dt; if (S.fact.t > 4.6) S.fact = null; } (S.marks || []).forEach(function (q) { q.t += dt; if (q.done) q.done += dt * 2; });
    if (sim) { stepBall(dt, sim); S.bloomK += (Math.min(1, sim.chain / 9) - S.bloomK) * (1 - Math.exp(-dt * 1.5)); if (sim.chain > 5 && sim.T.active && Math.random() < dt * 1.6) S.parts.push({ X: sim.T.X - 6, y: sim.T.y - 66, vx: -10 + Math.random() * 20, vy: -34 - Math.random() * 20, life: 1.4, L: 1.4, col: '#e0851e', kind: 'note', r: 1.6, g: -6, rot: Math.random() - 0.5, w: (Math.random() - 0.5) * 2 }); }
    stepWeather(dt, sim);
    if (K.paperFx) K.paperFx.update(dt, sim, clock);
  };

  // ==== 天気（風に乗るもの） ====
  function stepWeather(dt, sim) {
    var th = K.THEMES[S.themeId], kind = th && th.weather; if (!kind) { S.weather.length = 0; return; }
    if (S.wTheme !== kind) { S.weather = []; S.wTheme = kind; } var N = kind === 'spray' ? 34 : kind === 'ash' ? 46 : kind === 'seed' ? 16 : 30, flow = sim ? C.SCROLL * (sim.f == null ? 1 : sim.f) : 60, i, p;
    while (S.weather.length < N) S.weather.push({ x: Math.random() * C.W, y: Math.random() * C.H, z: 0.4 + Math.random() * 0.8, a: Math.random() * 6.28, s: 0.6 + Math.random() * 0.9 });
    for (i = 0; i < S.weather.length; i++) { p = S.weather[i]; p.a += dt * (0.8 + p.s); var vy = { ash: 22, seed: 5, petal: 34, snow: 40, spray: 14, ember: -18, dust: 3, soot: 12 }[kind] || 10; p.x -= flow * dt * (0.35 + 0.5 * p.z) * 0.8 + Math.sin(p.a) * 9 * dt; p.y += (vy + Math.cos(p.a * 0.7) * 10) * p.z * dt * (kind === 'seed' ? 0.5 : 1); if (p.x < -10) { p.x = C.W + 10; p.y = Math.random() * C.H; } if (p.y > C.H + 10) p.y = -8; if (p.y < -12) p.y = C.H + 8; }
  }
  function drawWeather(ctx, th) {
    var kind = th.weather; if (!kind) return; var i, p; ctx.save();
    for (i = 0; i < S.weather.length; i++) {
      p = S.weather[i]; var m = K.clamp((C.NOW_X + 10 - p.x) / 90, 0, 1); if (m <= 0) continue; ctx.globalAlpha = m * 0.8;
      if (kind === 'petal') { ctx.fillStyle = i % 3 ? '#f3b7c0' : '#f9d7da'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 4.2 * p.z, 2.2 * p.z, p.a, 0, 7); ctx.fill(); }
      else if (kind === 'ash') { ctx.fillStyle = 'rgba(110,100,108,0.55)'; ctx.beginPath(); ctx.arc(p.x, p.y, 1.5 * p.z, 0, 7); ctx.fill(); }
      else if (kind === 'snow' || kind === 'spray') { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(p.x, p.y, 2 * p.z, 0, 7); ctx.fill(); }
      else if (kind === 'seed') { ctx.strokeStyle = 'rgba(255,252,240,0.9)'; ctx.lineWidth = 0.8; ctx.beginPath(); for (var k = 0; k < 5; k++) { var b = p.a * 0.3 + k * 1.256; ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(b) * 3.4 * p.z, p.y + Math.sin(b) * 3.4 * p.z); } ctx.stroke(); }
      else if (kind === 'ember') { ctx.fillStyle = '#ffcf7a'; ctx.beginPath(); ctx.arc(p.x, p.y, 1.4 * p.z, 0, 7); ctx.fill(); glow(p.x, p.y, 12 * p.z, '#ffb44a', 0.35 * m); }
      else if (kind === 'dust') { ctx.fillStyle = 'rgba(230,232,240,0.5)'; ctx.beginPath(); ctx.arc(p.x, p.y, 1 * p.z, 0, 7); ctx.fill(); }
      else if (kind === 'soot') { ctx.fillStyle = 'rgba(255,244,220,0.35)'; ctx.fillRect(p.x, p.y, 1.2 * p.z, 1.2 * p.z); }
    }
    ctx.restore();
  }

  // ==== 光の下地 ====
  var glowCache = {};
  function glowSpr(col) { if (glowCache[col]) return glowCache[col]; var c = wc.canvas(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, wc.rgba(col, 1)); g.addColorStop(0.35, wc.rgba(col, 0.42)); g.addColorStop(1, wc.rgba(col, 0)); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (glowCache[col] = c); }
  function glow(x, y, r, col, a) { if (a <= 0.003) return; gx.globalAlpha = Math.min(1, a); gx.drawImage(glowSpr(col), x - r, y - r, r * 2, r * 2); }
  S.glow = glow;

  // ==== 灯（ミチが、まだ起きていること） ====
  // 灯の残り・紙を照らす輪・まぶた・まばたき（S.update から）
  function stepLamp(dt, sim) {
    var L = sim.light, e = sim.ending, dk = sim.dark && !e, ed = !!(e && e.reason === 'dark');
    S.lampL += (L - S.lampL) * (1 - Math.exp(-dt * 5)); if (S.lampPop > 0) S.lampPop = Math.max(0, S.lampPop - dt * 2.2);
    var Rt = e && e.type === 'clear' ? 1500 : dk || ed ? 44 : 70 + 880 * Math.pow(Math.max(0, S.lampL), 1.6);
    S.lampR += (Rt - S.lampR) * (1 - Math.exp(-dt * (Rt > S.lampR ? 5 : 2.4)));
    S.darkK += ((dk ? 1 : ed ? 1.25 : 0) - S.darkK) * (1 - Math.exp(-dt * 5.4));
    var ct = 0; if (sim.stage && sim.stage.ch === 2) { S.lid = 0; ct = -1; } if (ct < 0) ct = 0; else if (dk) ct = 0.885 + 0.07 * K.clamp(sim.darkT / (sim.darkMax || 6), 0, 1) + 0.02 * Math.sin(S.tSinceStart * 1.9); else if (ed) ct = 1; else if (!e && L < 0.36) ct = 0.44 * Math.pow((0.36 - L) / 0.36, 0.95);
    if (S.wake > 0) S.wake -= dt;
    S.lid += (ct - S.lid) * (1 - Math.exp(-dt * (ct > S.lid ? (dk || ed ? 3.4 : 1.4) : S.wake > 0 ? 24 : 2.5)));
    if (!e && !dk && L < 0.36) { S.blinkIn -= dt; if (S.blinkIn <= 0 && S.blinkT == null) { S.blinkT = 0; S.blinkIn = 2.4 + 3.2 * L / 0.36 + K.hash(Math.floor(S.tSinceStart * 10), 3, 9) * 1.4; } } else S.blinkIn = Math.max(S.blinkIn, 0.9);
    if (S.blinkT != null) { S.blinkT += dt; if (S.blinkT > 0.8) S.blinkT = null; }
  }
  // まばたき: ゆっくり閉じて、少し止まって、開く
  function blinkAmt() { var t = S.blinkT; if (t == null) return 0; if (t < 0.24) return K.smooth(t / 0.24); if (t < 0.36) return 1; return 1 - K.smooth((t - 0.36) / 0.44); }

  // 手で描く道具（絵を作るときだけ使う）。クレヨン: 少しずつずれた線を3回。水彩: ずらして重ね、ふちを濃く
  function crayon(x, pts, w, col, a, seed, closed) {
    x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = col; var n = pts.length, m = closed ? n : n - 1, i, k;
    for (k = 0; k < 3; k++) { x.lineWidth = w * (k ? 0.5 : 0.85); for (i = 0; i < m; i++) { var p0 = pts[i], p1 = pts[(i + 1) % n], o0 = (K.hash(i, k + 7, seed) - 0.5) * w * 0.7, o1 = (K.hash((i + 1) % n, k + 7, seed) - 0.5) * w * 0.7; x.globalAlpha = a * (0.5 + 0.5 * K.hash(i, k, seed)); x.beginPath(); x.moveTo(p0[0] + o0, p0[1] - o0 * 0.6); x.lineTo(p1[0] + o1, p1[1] - o1 * 0.6); x.stroke(); } }
    x.restore();
  }
  function wash(x, pts, col, a, seed) {
    x.save(); x.fillStyle = col; x.strokeStyle = col; var k, i;
    for (k = 0; k < 3; k++) { x.globalAlpha = a * 0.45; x.beginPath(); for (i = 0; i < pts.length; i++) { var dx = (K.hash(i, k, seed) - 0.5) * 1.1, dy = (K.hash(i, k + 3, seed) - 0.5) * 1.1; if (i) x.lineTo(pts[i][0] + dx, pts[i][1] + dy); else x.moveTo(pts[i][0] + dx, pts[i][1] + dy); } x.closePath(); x.fill(); }
    x.globalAlpha = a * 0.55; x.lineWidth = 0.7; x.stroke(); x.restore();
  }
  // 手で描いた輪（正円にしない）: 半径に、決まった小さなゆらぎ
  function wob(ctx, x, y, rx, ry, seed, n) { n = n || 22; ctx.beginPath(); for (var i = 0; i <= n; i++) { var a = i / n * 6.2832, q = 1 + (K.hash(i % n, seed, 91) - 0.5) * 0.12 + Math.sin(a * 2 + seed) * 0.03; if (i) ctx.lineTo(x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q); else ctx.moveTo(x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q); } }
  S.wob = wob;
  function qcurve(a, b, c, n) { var r = [], i; for (i = 0; i <= n; i++) { var t = i / n, u = 1 - t; r.push([u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]); } return r; }

  // 小さなランタン（クレヨンの線と水彩の塗り）。つるの上（手で持つ所）が 0,0
  var LQ = 4, LW = 34, LH = 44, LOX = 17, LOY = 3, lampArt = null;
  // 炎は、なめらかな形にしない。手で描いた3コマ（左へなびく・まっすぐ・右へ割れる）
  var FLAME = [
    [[0, 0.08], [0.55, -0.02], [0.8, -0.2], [0.72, -0.42], [0.45, -0.62], [0.12, -0.82], [-0.25, -1.0], [-0.18, -0.78], [-0.42, -0.6], [-0.7, -0.4], [-0.78, -0.18], [-0.5, -0.02]],
    [[0, 0.08], [0.58, -0.03], [0.78, -0.24], [0.62, -0.5], [0.34, -0.72], [0.1, -0.9], [0.02, -1.0], [-0.12, -0.86], [-0.36, -0.66], [-0.66, -0.46], [-0.8, -0.22], [-0.52, -0.02]],
    [[0, 0.08], [0.52, -0.02], [0.82, -0.2], [0.76, -0.44], [0.6, -0.64], [0.34, -0.8], [0.42, -0.98], [0.12, -0.84], [-0.08, -0.7], [-0.46, -0.52], [-0.74, -0.3], [-0.6, -0.06]]];
  var SMOKE = [[[0, 0], [2, -5], [-1.5, -10], [1.5, -15], [-0.5, -20]], [[0, 0], [-1.5, -5], [1.8, -10], [-1, -15.5], [1.2, -20.5]], [[0, 0], [1.2, -4.5], [2, -9.5], [-1.2, -14], [0.4, -19]]];
  function mkFlame(k, low) {
    var c = wc.canvas(14 * LQ, 20 * LQ), x = c.getContext('2d'), P = FLAME[k], W0 = 4.3, H0 = 13.5; x.scale(LQ, LQ); x.translate(7, 18.5);
    function sc(f, dy) { return P.map(function (p) { return [p[0] * W0 * f, p[1] * H0 * f + dy]; }); }
    wash(x, sc(1, 0), low ? '#e2582c' : '#f08a26', 0.95, 20 + k); wash(x, sc(0.64, -0.6), low ? '#f39a3c' : '#ffc84a', 0.95, 23 + k); wash(x, sc(0.34, -0.8), low ? '#ffd29a' : '#fff4d2', 0.9, 26 + k);
    if (low) { x.fillStyle = 'rgba(90,130,220,0.75)'; x.beginPath(); x.ellipse(0, -0.6, 2.2, 1.4, 0, 0, 7); x.fill(); }
    crayon(x, sc(1.05, 0.2), 0.8, low ? '#b33a1e' : '#c8461e', 0.8, 30 + k, true); return c;
  }
  function mkLamp() {
    function cv() { var c = wc.canvas(LW * LQ, LH * LQ), x = c.getContext('2d'); x.scale(LQ, LQ); x.translate(LOX, LOY); return [c, x]; }
    var A9 = { frames: [] }, q, x, v, BR = '#3b2730', BRASS = '#c98c3e', BRASS2 = '#94582a';
    var glass = [[-5.8, 11.4], [5.8, 11.4], [6.2, 17], [5.8, 22.4], [-5.8, 22.4], [-6.2, 17]], cap = [[-7, 11.2], [-4.6, 7.4], [-1.4, 6.2], [1.4, 6.2], [4.6, 7.4], [7, 11.2]], base = [[-7.4, 22.6], [7.4, 22.6], [5.8, 26], [-5.8, 26]];
    // 枠は3まい描く（線が少しずつちがう）。1秒12コマで入れかえて、手描きのふるえにする
    for (v = 0; v < 3; v++) {
      var sd = v * 40, J9 = function (P, k) { return P.map(function (p, i) { return [p[0] + (K.hash(i, k, 62 + sd) - 0.5) * 0.7, p[1] + (K.hash(i, k + 1, 62 + sd) - 0.5) * 0.7]; }); };
      q = cv(); x = q[1];
      crayon(x, J9(qcurve([-5.6, 9.2], [0, -9.2], [5.6, 9.2], 10), 1), 1.2, BR, 0.9, 11 + sd);
      var cp = J9(cap, 2), bs = J9(base, 3); wash(x, cp, BRASS, 0.95, 3 + sd); crayon(x, cp, 1.3, BR, 0.95, 12 + sd, true); x.fillStyle = BRASS2; x.beginPath(); x.arc(0, 5.6, 1.3, 0, 7); x.fill();
      crayon(x, J9([[-6.1, 11.2], [-6.5, 17], [-6.1, 22.6]], 4), 1.5, BR, 0.9, 13 + sd); crayon(x, J9([[6.1, 11.2], [6.5, 17], [6.1, 22.6]], 5), 1.5, BR, 0.9, 14 + sd);
      wash(x, bs, BRASS2, 0.95, 4 + sd); crayon(x, bs, 1.3, BR, 0.95, 16 + sd, true); x.fillStyle = '#5a3a2a'; x.fillRect(-1.8, 20.8, 3.6, 1.8);
      crayon(x, J9([[-4.2, 12.8], [-4.4, 16], [-4.1, 19]], 6), 1.1, '#ffffff', 0.55, 17 + sd); A9.frames.push(q[0]);
    }
    q = cv(); wash(q[1], glass, '#ffd36a', 0.85, 5); wash(q[1], [[-3.6, 13.5], [3.6, 13.5], [3.4, 21], [-3.4, 21]], '#fff0b8', 0.45, 6); A9.glass = q[0];
    q = cv(); wash(q[1], glass, '#7d86a8', 0.5, 7); A9.glassOff = q[0];
    A9.fl = [0, 1, 2].map(function (k) { return mkFlame(k, false); }); A9.flLow = [0, 1, 2].map(function (k) { return mkFlame(k, true); });
    return A9;
  }
  // 手に下げた灯り。hx,hy は手。灯が減るほど、炎が小さく赤くなる
  function drawLamp(ctx, sim, clock, hx, hy, al) {
    if (!lampArt) lampArt = mkLamp();
    var Lv = S.lampL, dk = sim.dark || !!(sim.ending && sim.ending.reason === 'dark'), b12 = Math.floor(clock * 12), sw = S.lsw, sc = 1.04, cs = Math.cos(sw), sn = Math.sin(sw), jx = (K.hash(b12, 3, 71) - 0.5) * 1.1, jy = (K.hash(b12, 5, 71) - 0.5) * 1.1;
    ctx.save(); ctx.globalAlpha = al; ctx.translate(hx + jx, hy + jy); ctx.rotate(sw); ctx.scale(sc, sc);
    if (dk || Lv < 0.015) ctx.drawImage(lampArt.glassOff, -LOX, -LOY, LW, LH);
    else {
      ctx.globalAlpha = al * (0.3 + 0.7 * K.clamp(Lv * 1.7, 0, 1)); ctx.drawImage(lampArt.glass, -LOX, -LOY, LW, LH); ctx.globalAlpha = al;
      var fi = [0, 1, 2, 1, 0, 2, 1, 2][Math.floor(clock * 10) % 8], set = Lv < 0.2 ? lampArt.flLow : lampArt.fl, k = 0.72 * (0.38 + 0.62 * K.clamp(Lv / 0.75, 0, 1)) * (1 + 0.5 * S.lampPop);
      ctx.drawImage(set[fi], -7 * k, 20.8 - 18.5 * k, 14 * k, 20 * k);
    }
    ctx.drawImage(lampArt.frames[Math.floor(K.hash(b12, 9, 63) * 2.999)], -LOX, -LOY, LW, LH);
    if (dk) { var sm = SMOKE[Math.floor(clock * 8) % 3], rise = (clock * 6) % 4; ctx.strokeStyle = 'rgba(112,106,128,0.7)'; ctx.lineWidth = 1.3; ctx.lineCap = 'round'; ctx.beginPath(); sm.forEach(function (p, i) { if (i) ctx.lineTo(3 + p[0], 5 + p[1] - rise); else ctx.moveTo(3, 5 - rise); }); ctx.stroke(); }
    ctx.restore();
    var gx0 = hx + jx - sn * 17 * sc, gy0 = hy + jy + cs * 17 * sc; S.lant = [gx0, gy0];
    if (!dk && Lv > 0.015) glow(gx0, gy0, 14 + 30 * Lv, '#ffb84a', (0.22 + 0.3 * Lv) * al);
  }

  // ---- まぶた（ミチが眠くなると、上と下から閉じてくる。クレヨンの斜線で塗る） ----
  var lidCv, lidX, lidPat, lidTile, lidPx = 0;
  function mkLidTile() {
    var T = 256, c = wc.canvas(T * 2, T * 2), x = c.getContext('2d'), i, k, ox, oy; x.scale(2, 2);
    x.fillStyle = 'rgba(30,25,58,0.9)'; x.fillRect(0, 0, T, T);
    for (i = 0; i < 18; i++) { var bx = K.hash(i, 1, 41) * T, by = K.hash(i, 2, 41) * T, br = 18 + K.hash(i, 3, 41) * 46; x.fillStyle = i % 3 ? 'rgba(54,42,96,0.24)' : 'rgba(90,42,72,0.22)'; for (ox = -1; ox <= 1; ox++) for (oy = -1; oy <= 1; oy++) { x.beginPath(); x.ellipse(bx + ox * T, by + oy * T, br, br * 0.7, 0.6, 0, 7); x.fill(); } }
    // 斜線（右上へ）。すき間のある、太さのそろわないクレヨンの線
    var N = 52, sp = T / N, COL = ['#4d4b92', '#3c3676', '#6b3d6c', '#57548f']; x.lineCap = 'round';
    for (k = 0; k < 2 * N; k++) { var j = k % N, t = -K.hash(j, 4, 43) * 24; while (t < T) { var len = 14 + K.hash(j, Math.floor(t), 44) * 30, gap = 2 + K.hash(j, Math.floor(t), 45) * 6, x0 = k * sp - t, w = 1.3 + K.hash(j, Math.floor(t), 46) * 1.4; x.strokeStyle = COL[Math.floor(K.hash(j, Math.floor(t), 47) * 4)]; x.globalAlpha = 0.3 + 0.38 * K.hash(j, Math.floor(t), 48); x.lineWidth = w; x.beginPath(); x.moveTo(x0, t); x.lineTo(x0 - len * 0.98, t + len); x.stroke(); t += len + gap; } }
    // 紙の目（クレヨンが乗らなかった所）
    x.globalAlpha = 1; x.fillStyle = 'rgba(238,226,206,0.09)'; for (i = 0; i < 1400; i++) x.fillRect(K.hash(i, 8, 49) * T, K.hash(i, 9, 49) * T, 0.8 + K.hash(i, 7, 49), 0.8);
    return c;
  }
  // まぶたのふち（c: 0=開いている 1=閉じた）
  function lidEdge(c, top, x) { var u = (x - 480) / 480, u2 = u * u; return top ? K.lerp(-64, 318, c) + (1 - c) * (54 + 300 * c) * u2 : K.lerp(604, 318, c) - (1 - c) * (54 + 230 * c) * u2; }
  function toScr(x, y) { var v = S.view, z = v[2], q = S.viewO || [0, 0, 0]; return [z * (x - v[0] + q[2]) + v[0] + q[0], z * (y - v[1]) + v[1] + q[1]]; }
  // 旅人・点・次の光のまわりは、すき間を残す（遊べなくしない）
  function lidHoles(sim) {
    var dk = sim.dark && !sim.ending, f = dk ? 1 - K.clamp(sim.darkT / (sim.darkMax || 6), 0, 1) : 1, hk = 1 - 0.5 * blinkAmt(), T = sim.T, SX = SXf(sim), out = [], i, s, n = 0, p;
    if (sim.ending && sim.ending.reason === 'dark') hk *= 1 - K.smooth(sim.ending.t / (sim.ending.dur * 0.6));
    if (hk <= 0.02) return out;
    if (T.active) { p = toScr(SX(T.X) + 4, T.y - 36); out.push([p[0], p[1], (dk ? K.lerp(52, 70, f) : 98) * hk, dk ? 0.95 : 0.92]); }
    p = toScr(C.NOW_X, sim.dotY); out.push([p[0], p[1], (dk ? K.lerp(46, 62, f) : 76) * hk, dk ? 0.78 : 0.9]);
    for (i = 0; i < sim.stars.length && n < 2; i++) { s = sim.stars[i]; if (s.taken || s.marked) continue; var sx = SX(s.X); if (sx < C.NOW_X - 40) continue; if (sx > C.W + 30) break; p = toScr(sx, s.y); out.push([p[0], p[1], (dk ? K.lerp(48, 64, f) : 64) * hk, dk ? 0.8 : 0.9]); n++; }
    return out;
  }
  function blobPath(x, cx, cy, r, k, b8, asp) { var i, N = 16, P = [], ay = asp || 0.92; for (i = 0; i < N; i++) { var a = i / N * 6.2832, q = r * (0.86 + 0.24 * K.hash(i, k, 53) + 0.035 * K.hash(i, b8, 54)); P.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q * ay]); } x.beginPath(); x.moveTo((P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2); for (i = 1; i <= N; i++) { var a1 = P[i % N], a2 = P[(i + 1) % N]; x.quadraticCurveTo(a1[0], a1[1], (a1[0] + a2[0]) / 2, (a1[1] + a2[1]) / 2); } x.closePath(); }
  function drawLids(ctx, sim, clock) {
    var bA = blinkAmt(), c = S.lid + (0.95 - S.lid) * bA, dk = sim.dark && !sim.ending; if (c < 0.006) return;
    var px = S.px, W = C.W, H = C.H, i, j, b8 = Math.floor(clock * 8);
    if (!lidCv || lidPx !== px) { lidCv = wc.canvas(Math.round(W * px), Math.round(H * px)); lidX = lidCv.getContext('2d'); lidPx = px; lidPat = null; }
    var X = lidX; if (!lidPat) { lidPat = X.createPattern(lidTile || (lidTile = mkLidTile()), 'repeat'); if (lidPat.setTransform && root.DOMMatrix) lidPat.setTransform(new DOMMatrix([0.5, 0, 0, 0.5, 0, 0])); }
    X.setTransform(px, 0, 0, px, 0, 0); X.globalCompositeOperation = 'source-over'; X.globalAlpha = 1; X.clearRect(0, 0, W, H);
    var E = [[], []]; for (i = 0; i <= 40; i++) { var ex = -24 + i * 25.2; E[0].push([ex, lidEdge(c, true, ex) + (K.hash(i, b8, 31) - 0.5) * 1.6]); E[1].push([ex, lidEdge(c, false, ex) + (K.hash(i, b8, 37) - 0.5) * 1.6]); }
    function edge(k, dy) { E[k].forEach(function (p, m) { if (m) X.lineTo(p[0], p[1] + dy); else X.moveTo(p[0], p[1] + dy); }); }
    X.fillStyle = lidPat; X.beginPath(); X.moveTo(-30, -30); E[0].forEach(function (p) { X.lineTo(p[0], p[1]); }); X.lineTo(990, -30); X.closePath(); X.fill();
    X.beginPath(); X.moveTo(-30, H + 30); E[1].forEach(function (p) { X.lineTo(p[0], p[1]); }); X.lineTo(990, H + 30); X.closePath(); X.fill();
    // まぶたの影: ふちの内がわに、うすい斜線をもう一度
    X.globalAlpha = 0.3 * K.clamp(c * 4, 0, 1); [0, 1].forEach(function (k) { var s = k ? -1 : 1; X.beginPath(); X.moveTo(-30, k ? H + 30 : -30); E[k].forEach(function (p, m) { X.lineTo(p[0], p[1] + s * (14 + 6 * K.hash(m, 3, 52))); }); X.lineTo(990, k ? H + 30 : -30); X.closePath(); X.fill(); }); X.globalAlpha = 1;
    // ふち（濃いクレヨン）と、内がわの肌いろ、まつげ（長さも間もそろえない）
    X.lineCap = 'round'; X.lineJoin = 'round';
    [0, 1].forEach(function (k) {
      var s = k ? 1 : -1, Ek = E[k]; X.strokeStyle = 'rgba(150,86,104,0.5)'; X.lineWidth = 2.4; X.beginPath(); edge(k, s * 4.5); X.stroke();
      X.strokeStyle = '#15122a'; X.lineWidth = 3.6; X.beginPath(); edge(k, 0); X.stroke(); X.lineWidth = 1.4; X.globalAlpha = 0.6; X.beginPath(); edge(k, s * -1.2); X.stroke(); X.globalAlpha = 1;
      var lx9 = -16 + K.hash(1, k, 58) * 10, m = 0; while (lx9 < W + 16) { m++; var f9 = (lx9 + 24) / 25.2, i0 = Math.max(0, Math.min(Ek.length - 2, Math.floor(f9))), fr = f9 - i0, py = K.lerp(Ek[i0][1], Ek[i0 + 1][1], fr), u = (lx9 - 480) / 480, step9 = (k ? 26 : 15) + K.hash(m, k, 59) * (k ? 26 : 20);
        if ((k ? py < H + 4 : py > -4) && K.hash(m, k, 50) > 0.1) { var len = ((k ? 5 : 9) + K.hash(m, k, 51) * (k ? 4 : 8)) * (0.75 + 0.4 * (1 - u * u)), a = (k ? -Math.PI / 2 + u * 0.8 : Math.PI / 2 - u * 0.8) + (K.hash(m, k, 60) - 0.5) * 0.35, ca = Math.cos(a), sa = Math.sin(a), bend = (u < 0 ? -1 : 1) * (1.5 + K.hash(m, k, 61) * 2.5);
          X.lineWidth = k ? 2 : 2.6; X.beginPath(); X.moveTo(lx9, py); X.quadraticCurveTo(lx9 + ca * len * 0.35, py + sa * len * 0.35, lx9 + ca * len * 0.55 + bend * 0.3, py + sa * len * 0.55 - s * 0.8); X.stroke();
          X.lineWidth = k ? 1.1 : 1.3; X.beginPath(); X.moveTo(lx9, py); X.quadraticCurveTo(lx9 + ca * len * 0.6, py + sa * len * 0.6, lx9 + ca * len + bend, py + sa * len - s * 2.6); X.stroke(); }
        lx9 += step9; }
    });
    // すき間（旅人・点・次の光）
    var holes = lidHoles(sim); X.globalCompositeOperation = 'destination-out';
    holes.forEach(function (h, k) { blobPath(X, h[0], h[1], h[2], k, b8, h[3]); X.fill(); });
    X.globalCompositeOperation = 'source-atop'; X.strokeStyle = '#15122a'; X.lineWidth = 3.4; holes.forEach(function (h, k) { blobPath(X, h[0], h[1], h[2] * 1.03, k, b8, h[3]); X.stroke(); }); X.strokeStyle = 'rgba(150,86,104,0.45)'; X.lineWidth = 2; holes.forEach(function (h, k) { blobPath(X, h[0], h[1], h[2] * 1.1, k, b8, h[3]); X.stroke(); });
    X.globalCompositeOperation = 'source-over';
    ctx.save(); ctx.setTransform(S.px, 0, 0, S.px, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(lidCv, 0, 0, W, H); if (bA > 0) { ctx.fillStyle = 'rgba(16,14,34,' + (0.3 * bA) + ')'; ctx.fillRect(0, 0, W, H); } ctx.restore();
    // 光のにじみ（足す層）も、まぶたの下は消す
    gx.save(); gx.setTransform(1, 0, 0, 1, 0, 0); gx.globalCompositeOperation = 'destination-out'; gx.globalAlpha = 1; gx.drawImage(lidCv, 0, 0, gw.width, gw.height); gx.restore();
    // 消えている間: 次の光へ、点線とクレヨンの丸
    if (dk) { var SX = SXf(sim), s9, b12 = Math.floor(clock * 12); for (i = 0; i < sim.stars.length; i++) { s9 = sim.stars[i]; if (s9.marked || s9.taken) continue; var x2 = SX(s9.X); if (x2 < C.NOW_X + 6 || x2 > C.W + 60) continue; x2 = Math.min(x2, C.W - 30); ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#ffd25a'; ctx.globalAlpha = 0.85;
      var x0 = C.NOW_X + 16, y0 = sim.dotY, x1 = x2 - 30, y1 = s9.y, dd = Math.hypot(x1 - x0, y1 - y0), nn = Math.max(1, Math.floor(dd / 14)); ctx.lineWidth = 2.6; ctx.beginPath(); for (j = 0; j < nn; j++) { var f0 = j / nn, f1 = f0 + 0.42 / nn, jx = (K.hash(j, b12, 55) - 0.5) * 1.4; ctx.moveTo(K.lerp(x0, x1, f0) + jx, K.lerp(y0, y1, f0) + jx); ctx.lineTo(K.lerp(x0, x1, f1), K.lerp(y0, y1, f1)); } ctx.stroke();
      ctx.lineWidth = 2.8; ctx.beginPath(); for (j = 0; j <= 30; j++) { var an = -2.2 + j / 30 * 7.6, rr = 27 + 3 * Math.sin(j * 0.9) + (K.hash(j, b12, 56) - 0.5) * 2.2 + j * 0.12; if (j) ctx.lineTo(x2 + Math.cos(an) * rr, s9.y + Math.sin(an) * rr * 0.92); else ctx.moveTo(x2 + Math.cos(an) * rr, s9.y + Math.sin(an) * rr * 0.92); } ctx.stroke(); ctx.restore(); glow(x2, s9.y, 60, '#ffd25a', 0.5); break; } }
  }

  function text(ctx, s, x, y, size, o) {
    o = o || {}; ctx.save(); ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
    ctx.font = (o.bold ? 'bold ' : '') + size + 'px ' + (o.font || F_HAND); ctx.textAlign = o.align || 'center'; ctx.textBaseline = o.base || 'middle'; ctx.fillStyle = o.col || INK;
    ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); if (o.halo) { ctx.lineJoin = 'round'; ctx.lineWidth = o.halo; ctx.strokeStyle = o.haloCol || (lightOnCh3(o.col) ? 'rgba(30,38,72,0.82)' : 'rgba(248,241,224,0.92)'); ctx.strokeText(s, 0, 0); } ctx.fillText(s, 0, 0); ctx.restore();
  }
  // 三章: 明るい色の字（金・クリーム・うすい青）に クリームのふちだと、紙の上でも夜空の上でも ぼやけて読めない → こい藍のふちにする（一章・二章は そのまま）
  function lightOnCh3(col) {
    var sm = K.state && K.state.sim; if (!sm || !sm.stage || sm.stage.ch !== 3 || !col) return false; var r, g, b, m;
    if (col[0] === '#' && col.length === 7) { r = parseInt(col.substr(1, 2), 16); g = parseInt(col.substr(3, 2), 16); b = parseInt(col.substr(5, 2), 16); }
    else if ((m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/.exec(col))) { r = +m[1]; g = +m[2]; b = +m[3]; } else return false;
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
  }
  K.sceneText = text;
  function vtext(ctx, s, x, y, size, o) { for (var i = 0; i < s.length; i++) { var ch = s[i]; if (ch === 'ー') { text(ctx, '｜', x, y + i * size * 1.06, size * 0.8, o); } else text(ctx, ch, x, y + i * size * 1.06, size, o); } }
  K.sceneVText = vtext;

  function SXf(sim) { var cam = sim.penX(); return function (X) { return C.NOW_X + X - cam; }; }
  function themeAt(stage, X) { if (!stage || !stage.themes) return stage && stage.theme || S.themeId; var t = X / C.SCROLL, id = stage.themes[0][1]; for (var i = 0; i < stage.themes.length; i++) if (t >= stage.themes[i][0]) id = stage.themes[i][1]; return id; }
  S.themeAt = themeAt;

  // ==== 景色の動くもの・よみがえる軌跡（scenery_*.js が足す） ====
  K.SCENERY = K.SCENERY || {}; K.REVIVE = K.REVIVE || {}; K.REVIVE_DUR = K.REVIVE_DUR || {};
  // 塗り終わった側だけに描く（いまの弦の左。ふちは水彩のように波うつ）
  function edgePath(ctx, x0, seed) { for (var i = 0; i <= 18; i++) ctx.lineTo(x0 + (K.hash(i, seed, 7) - 0.5) * 34 + Math.sin(i * 0.9 + seed) * 8, i * 32 - 18); }
  S.clipPast = function (ctx, x) { var e = (x == null ? C.NOW_X - 34 : x); ctx.beginPath(); ctx.moveTo(-60, -40); edgePath(ctx, e, 3); ctx.lineTo(-60, C.H + 40); ctx.closePath(); ctx.clip(); };
  S.clipFuture = function (ctx, x) { var e = (x == null ? C.NOW_X + 6 : x); ctx.beginPath(); ctx.moveTo(C.W + 60, -40); ctx.lineTo(e, -40); ctx.lineTo(e, C.H + 40); ctx.lineTo(C.W + 60, C.H + 40); ctx.closePath(); ctx.clip(); };
  // 同じものを、左は絵の具、右は鉛筆で描く。paint(ctx)、sketch(ctx)
  S.both = function (ctx, paint, sketch) { ctx.save(); S.clipPast(ctx); paint(ctx); ctx.restore(); if (sketch) { ctx.save(); S.clipFuture(ctx); ctx.globalAlpha *= 0.55; ctx.strokeStyle = '#5b5b6e'; ctx.lineWidth = 1.3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; sketch(ctx); ctx.restore(); } };
  function drawScenery(ctx, sim, stage, clock, which) { var id = themeAt(stage, sim.penX() - 120), q = K.SCENERY[id]; if (!q || !q[which] || stage.boss && which === 'front' && !q.boss) return; ctx.save(); q[which](ctx, sim, clock, SXf(sim), S); ctx.restore(); }

  // ==== なぞる線 ====
  function tracePts(sim, t, n) { var SX = SXf(sim), p = [], i; for (i = 0; i <= n; i++) { var u = i / n; p.push([SX(t.X0 + (t.X1 - t.X0) * u), K.traceY(t, u)]); } return p; }
  function drawTraces(ctx, sim, clock) {
    var i, j, t, p, cam = sim.penX(); for (i = 0; i < sim.traces.length; i++) {
      t = sim.traces[i]; var x0 = SXf(sim)(t.X0), x1 = SXf(sim)(t.X1); if (x0 > C.W + 30 || x1 < -260) continue; p = tracePts(sim, t, 90);
      // 未来: 青い鉛筆の太い点線
      if (t.st < 2) {
        ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(255,252,240,0.85)'; ctx.lineWidth = 15; ctx.beginPath(); var on = false; for (j = 0; j <= 90; j++) { if (p[j][0] < C.NOW_X - 2) continue; if (on) ctx.lineTo(p[j][0], p[j][1]); else { ctx.moveTo(p[j][0], p[j][1]); on = true; } } ctx.stroke();
        ctx.strokeStyle = '#2f77c9'; ctx.globalAlpha = 0.85; ctx.lineWidth = 4.2; ctx.setLineDash([11, 8]); ctx.lineDashOffset = clock * 26; ctx.stroke(); ctx.setLineDash([]);
        if (x0 > C.NOW_X) { ctx.globalAlpha = 1; ctx.fillStyle = '#2f77c9'; ctx.beginPath(); ctx.arc(p[0][0], p[0][1], 8 + Math.sin(clock * 6) * 1.5, 0, 7); ctx.fill(); ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.arc(p[0][0], p[0][1], 3.4, 0, 7); ctx.fill(); }
        var e = p[90]; if (e[0] > C.NOW_X) { ctx.globalAlpha = 0.9; ctx.strokeStyle = '#2f77c9'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(e[0], e[1], 10, 0, 7); ctx.stroke(); }
        ctx.restore();
        if (x0 > C.NOW_X - 10 && x0 < C.W - 30) text(ctx, K.T(K.TRACES[t.id].name.ja, K.TRACES[t.id].name.en), x0 + 4, Math.max(96, Math.min.apply(null, p.slice(0, 60).map(function (q) { return q[1]; })) - 26), 19, { col: '#2560a8', align: 'left', halo: 5, rot: -0.03 });
      }
      // なぞっている間: 通った所が金に光る
      if (t.st === 1 || t.st === 2 && t.t < 2.4) {
        var al = t.st === 1 ? 1 : 1 - K.smooth(t.t / 2.4); ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#f2b52c'; ctx.globalAlpha = 0.85 * al; ctx.lineWidth = t.st === 2 ? 7 : 5; ctx.beginPath(); on = false; for (j = 0; j <= 120; j++) { var X = t.X0 + (t.X1 - t.X0) * j / 120; if (X > cam) break; var y = sim.trailAt(X), yt = K.traceY(t, j / 120); if (y == null || Math.abs(y - yt) > C.TRACE) { on = false; continue; } if (on) ctx.lineTo(SXf(sim)(X), y); else { ctx.moveTo(SXf(sim)(X), y); on = true; } } ctx.stroke(); ctx.restore();
        if (t.st === 1) { var k = K.clamp((cam - t.X0) / (t.X1 - t.X0), 0, 1), r = t.n ? t.ok / t.n : 0; ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,250,235,0.8)'; ctx.lineWidth = 6; wob(ctx, C.NOW_X, sim.dotY, 23, 22, i * 3 + 1); ctx.stroke(); ctx.strokeStyle = t.on ? '#e0a51e' : '#8a8f9c'; ctx.lineWidth = 4; ctx.beginPath(); var ea = 6.2832 * k * Math.max(0.12, r), nq = Math.max(2, Math.ceil(ea / 0.25)); for (var qq = 0; qq <= nq; qq++) { var aq = -1.57 + ea * qq / nq, rq = 23 * (1 + (K.hash(qq, i, 92) - 0.5) * 0.07); if (qq) ctx.lineTo(C.NOW_X + Math.cos(aq) * rq, sim.dotY + Math.sin(aq) * rq); else ctx.moveTo(C.NOW_X + Math.cos(aq) * rq, sim.dotY + Math.sin(aq) * rq); } ctx.stroke(); ctx.restore(); if (t.on) glow(C.NOW_X, sim.dotY, 60, '#ffd25a', 0.55); }
      }
      // よみがえる
      if (t.st === 2) { var dur = K.REVIVE_DUR[t.id] || 8, f = K.REVIVE[t.id]; if (f && t.t < dur && x1 > -700) { ctx.save(); f(ctx, { t: t.t, dur: dur, grade: t.grade, pts: p, x0: x0, x1: x1, b: t.b, a: t.a, sim: sim, trail: function (X) { return sim.trailAt(X); }, SX: SXf(sim), X0: t.X0, X1: t.X1 }, clock, S); ctx.restore(); } else if (!f && t.t < 4) { ctx.save(); ctx.globalAlpha = 1 - t.t / 4; ctx.strokeStyle = '#f2b52c'; ctx.lineWidth = 4; ctx.beginPath(); p.forEach(function (q, n) { if (n) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.stroke(); ctx.restore(); } }
    }
  }
  // ==== 二つの道（もう一つの点と線） ====
  function drawSup(ctx, sim, th, clock) {
    if (!sim.sup.length) return; var SX = SXf(sim), inkc = th.lineCol || th.pal.ink; sim.sup.forEach(function (z) {
      var xa = SX(z.X0), xb = SX(z.X1); if (xb < -20 || xa > C.W + 20) return; var X, on = false, y; ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = inkc; ctx.lineWidth = 5; ctx.beginPath(); for (X = z.X0; X <= Math.min(z.X1, sim.penX()); X += 3) { y = sim.trail2At(X); if (y == null) continue; if (on) ctx.lineTo(SX(X), y); else { ctx.moveTo(SX(X), y); on = true; } } ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
      if (xa > C.NOW_X) { ctx.save(); ctx.strokeStyle = '#7a5fc0'; ctx.lineWidth = 2.4; ctx.setLineDash([3, 6]); ctx.beginPath(); ctx.moveTo(xa, 80); ctx.lineTo(xa, 480); ctx.stroke(); ctx.restore(); }
      if (xb > C.NOW_X && xb < C.W) { ctx.save(); ctx.strokeStyle = '#7a5fc0'; ctx.globalAlpha = 0.6; ctx.lineWidth = 2.4; ctx.setLineDash([3, 6]); ctx.beginPath(); ctx.moveTo(xb, 80); ctx.lineTo(xb, 480); ctx.stroke(); ctx.restore(); }
    });
    var y2 = sim.y2(); if (y2 == null || sim.ending) return; ctx.save(); var r = C.DOT_R + 2, g = ctx.createRadialGradient(C.NOW_X, y2, 1, C.NOW_X, y2, r); g.addColorStop(0, '#f2a08a'); g.addColorStop(1, '#8a5fc8'); ctx.globalAlpha = 0.92; ctx.fillStyle = g; ctx.save(); ctx.translate(C.NOW_X, y2); K.heart(ctx, r * 1.05); ctx.fill(); ctx.restore(); ctx.strokeStyle = 'rgba(122,95,192,0.5)'; ctx.setLineDash([2, 5]); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(C.NOW_X, sim.dotY); ctx.lineTo(C.NOW_X, y2); ctx.stroke(); ctx.restore(); glow(C.NOW_X, y2, 44, '#a78bff', 0.5);
  }

  // ==== ミチの書き込み（右上の余白） ====
  // 日本語は、ミチの分かち書き（空白・読点のあと）で折る。それでも長い時だけ字で折る
  function wrapText(ctx, s, w) {
    var out = [], line = '', i, en = K.lang === 'en', parts = en ? s.split(' ') : s.split(/(?<=[ 、。！？])/), sp = en ? ' ' : '';
    if (!en && parts.some(function (p) { return ctx.measureText(p).width > w; })) parts = s.split('');
    for (i = 0; i < parts.length; i++) { var t = line ? line + sp + parts[i] : parts[i]; if (ctx.measureText(t.replace(/ +$/, '')).width > w && line) { out.push(line.replace(/ +$/, '')); line = parts[i]; } else line = t; }
    if (line) out.push(line.replace(/ +$/, '')); return out;
  }
  // 書き込みは一度に一行。お題と返事はすぐ出す。ほかは、いま出ている行が読める間（少し）待ってから出す
  S.memoQ = [];
  // 遊びの最中の字は、一度に一つ。始まりと始まりの間は CAP_GAP 秒あける（お題と返事は会話なので、すぐ出す）
  var CAP_GAP = 8;
  function capBusy() { return !!(S.memo && S.memo.t < S.memo.dur) || !!S.capLine || S.capNote != null || !!(S.toast && S.toast.t < 2.2); }
  function capGap() { return K.state && K.state.stage && K.state.stage.ch === 3 ? 1.2 : CAP_GAP; }
  function capFree() { return !capBusy() && (S.titleT >= 3.9 || S.noTitle) && S.tSinceStart >= 3.6 && S.tSinceStart - (S.capT == null ? -99 : S.capT) >= capGap(); }
  function capStart() { S.capT = S.tSinceStart; }
  S.capFree = capFree;
  // 上の帯の字の中心: 画面の内側に収め、消しゴムのかかる所（左）を避ける
  // 話の字（画面の上の一行）: 左上の札の右から「いま」の線の左までに収める（線と札に かかっていた）。
  // はみ出す時は 句読点・かぎ・空白の所で 二行に。それでも はみ出す時は 字を少し小さく
  function capSplit(s) { var n = s.length, best = -1, bd = 1e9, i; for (i = 2; i < n - 2; i++) { var c = s.charAt(i - 1), c2 = s.charAt(i), b = '。？！?!」'.indexOf(c) >= 0 || c2 === '「' ? 0.25 : '、,.'.indexOf(c) >= 0 ? 0.08 : c === ' ' ? 0 : -1; if (b < 0) continue; var d = Math.abs(i - n / 2) / n - b; if (d < bd) { bd = d; best = i; } } if (best < 0) best = Math.ceil(n / 2); return [s.slice(0, best).replace(/\s+$/, ''), s.slice(best).replace(/^\s+/, '')]; } // 文の終わり・かぎの前を いちばんに、次に 読点
  function capDraw(ctx, sim, s, fs, o) {
    var L = S.hudRect && S.hudRect[3] > 70 ? S.hudRect[2] + 14 : 18, R = C.NOW_X - 24, ex = sim && sim.eraser && sim.eraser.on ? SXf(sim)(sim.eraser.X) + 90 : -999, w, x;
    ctx.font = fs + 'px ' + F_HAND; w = ctx.measureText(s).width;
    if (w <= R - L) { x = K.clamp(Math.max(384, ex + w / 2), L + w / 2, R - w / 2); text(ctx, s, x, 100, fs, o); return; }
    var pr = capSplit(s), f = fs, wm;
    for (;;) { ctx.font = f + 'px ' + F_HAND; wm = Math.max(ctx.measureText(pr[0]).width, ctx.measureText(pr[1]).width); if (wm <= R - L || f <= 18) break; f -= 1; }
    x = K.clamp(Math.max(384, ex + wm / 2), L + wm / 2, Math.max(L + wm / 2, R - wm / 2)); var y1 = 100 - (f + 6) / 2;
    text(ctx, pr[0], x, y1, f, o); text(ctx, pr[1], x, y1 + f + 6, f, o);
  }
  function capX(ctx, sim, w, want) { var lo = w / 2 + 18, hi = C.W - w / 2 - 18; if (S.hudRect) { var lo9 = S.hudRect[2] + 12 + w / 2; if (lo9 <= hi) lo = Math.max(lo, lo9); } var ex = sim && sim.eraser && sim.eraser.on ? SXf(sim)(sim.eraser.X) + 90 : -999; return K.clamp(Math.max(want, ex + w / 2), lo, Math.max(lo, hi)); }
  function memoHold(m) { return m.kind === 'ask' ? m.dur - 0.5 : Math.min(m.dur - 0.5, 1.9); }
  // voice: 出来事を通らずに出す字（一回だけの反応・十二夜のシールの言葉など）は、出した時にミチの声でも言う
  function voiceOf(m) { if (m && m.voice && !m.voiced) { m.voiced = true; if (K.voice && (!K.state || K.state.screen === 'play')) K.voice.say(m.s); } }
  S.say = function (text0, dur, mood, kind, voice) {
    var m = { s: K.T(text0.ja, text0.en), t: 0, dur: dur || 4, mood: mood || '', kind: kind || '', age: 0, voice: !!voice }, cur = S.memo, now = kind === 'ask' || kind === 'reply';
    if (now) { if (cur && cur.kind !== 'ask' && cur.kind !== 'reply' && cur.t < cur.dur * 0.55) { cur.t = 0; S.memoQ.unshift(cur); } S.memo = m; S.capLine = null; capStart(); voiceOf(m); }
    else if (capFree()) { S.memo = m; capStart(); voiceOf(m); }
    else S.memoQ.push(m);
  };
  S.tickMemo = function (dt) {
    if (S.memo) { S.memo.t += dt; if (S.memo.t > S.memo.dur) S.memo = null; }
    // 二章は、順番待ちのひとことを 3.5 秒で捨てる（出来事とずれた一言が、あとで出ないように）
    if (S.memoQ.length) { var c2q = K.state && K.state.stage && K.state.stage.ch === 2; S.memoQ = S.memoQ.filter(function (q) { q.age += dt; return q.age < (c2q && q.kind !== 'ask' && q.kind !== 'reply' ? 3.5 : 9); }); if (S.memoQ.length && capFree()) { S.memo = S.memoQ.shift(); S.memo.t = 0; capStart(); voiceOf(S.memo); } }
  };
  function drawMemo(ctx, clock) {
    var m = S.memo; if (!m || (S.toast && S.toast.pop && S.toast.t < 2.2)) return; var a = K.clamp(Math.min(m.t / 0.18, (m.dur - m.t) / 0.45), 0, 1); if (a <= 0) return; var ask = m.kind === 'ask', x = 716, y = 38, w = 236; ctx.save(); ctx.globalAlpha = a; var fs = K.lang === 'en' ? 18 : 20, lines; do { ctx.font = fs + 'px ' + F_HAND; lines = wrapText(ctx, m.s, w - 26); if (lines.length < 2 || lines[lines.length - 1].length > 3) break; fs -= 0.75; } while (fs > 18); ctx.font = fs + 'px ' + F_HAND; var h = 18 + lines.length * (fs + 5);
    ctx.translate(x + w / 2, y + h / 2); ctx.rotate(-0.014); ctx.translate(-w / 2, -h / 2); ctx.fillStyle = 'rgba(80,60,30,0.2)'; ctx.fillRect(3, 4, w, h); ctx.fillStyle = m.mood === 'sad' ? 'rgba(236,238,243,0.97)' : 'rgba(255,250,232,0.97)'; ctx.beginPath(); ctx.moveTo(0, 2); var i; for (i = 1; i <= 14; i++) ctx.lineTo(w * i / 14, (K.hash(i, 3, 12) - 0.5) * 3); ctx.lineTo(w + 1, h - 2); for (i = 14; i >= 0; i--) ctx.lineTo(w * i / 14, h + (K.hash(i, 5, 12) - 0.5) * 4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(120,160,205,0.35)'; ctx.lineWidth = 1; for (i = 0; i < lines.length; i++) { ctx.beginPath(); ctx.moveTo(10, 12 + (i + 1) * (fs + 5) - 2); ctx.lineTo(w - 10, 12 + (i + 1) * (fs + 5) - 2); ctx.stroke(); }
    if (m.mood === 'sad') for (i = 0; i < 4; i++) { ctx.fillStyle = 'rgba(110,140,190,0.2)'; ctx.beginPath(); ctx.arc(40 + K.hash(i, 2, 3) * 170, 8 + K.hash(i, 4, 3) * (h - 14), 5 + K.hash(i, 6, 3) * 9, 0, 7); ctx.fill(); }
    var n = Math.floor(m.t * (m.mood === 'sad' ? 13 : 22)), k = 0, px = 14, py = 12; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.fillStyle = ask ? '#2560a8' : m.mood === 'sad' ? '#3f4d78' : '#3b4060'; for (i = 0; i < lines.length; i++) { var s = lines[i], shown = s.slice(0, Math.max(0, n - k)); k += s.length; if (!shown) break; ctx.fillText(shown, 14, 8 + (i + 1) * (fs + 5) - 5); px = 14 + ctx.measureText(shown).width; py = 8 + (i + 1) * (fs + 5) - 8; }
    if (n < k) { ctx.save(); ctx.translate(px + 3, py); ctx.rotate(-0.9 + Math.sin(clock * 24) * 0.08); ctx.fillStyle = '#e7b54a'; ctx.fillRect(4, -2.6, 30, 5.2); ctx.fillStyle = '#f3dcb6'; ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(5, -2.6); ctx.lineTo(5, 2.6); ctx.fill(); ctx.fillStyle = '#3a3a48'; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(-0.6, -1); ctx.lineTo(-0.6, 1); ctx.fill(); ctx.fillStyle = '#d98284'; ctx.fillRect(32, -2.6, 5, 5.2); ctx.restore(); }
    if (ask) { ctx.strokeStyle = '#2f77c9'; ctx.globalAlpha = a * (0.55 + 0.35 * Math.sin(clock * 7)); ctx.lineWidth = 2.2; ctx.strokeRect(-2, -2, w + 4, h + 4); }
    ctx.restore();
  }
  // 返事のしかた（点のとなり）
  function drawAskHint(ctx, sim, clock) {
    var i, a, on = null; for (i = 0; i < sim.asks.length; i++) if (sim.asks[i].st === 1) on = sim.asks[i]; if (!on || sim.ending) return; var k = on.d.kind, x = C.NOW_X - 36, y = sim.dotY, b = Math.sin(clock * 6) * 5, al = K.clamp(on.t / 0.4, 0, 1); ctx.save(); ctx.globalAlpha = al * 0.95; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    function arrow(dy, d) { [['rgba(255,252,240,0.95)', 10], ['#2f77c9', 4.4]].forEach(function (q) { ctx.strokeStyle = q[0]; ctx.lineWidth = q[1]; ctx.beginPath(); ctx.moveTo(x, y + dy - d * 13 + b * d); ctx.lineTo(x, y + dy + d * 13 + b * d); ctx.moveTo(x - 9, y + dy + d * 4 + b * d); ctx.lineTo(x, y + dy + d * 14 + b * d); ctx.lineTo(x + 9, y + dy + d * 4 + b * d); ctx.stroke(); }); }
    if (k === 'up' || k === 'yn') arrow(-34, -1); if (k === 'down' || k === 'yn') arrow(34, 1); if (k === 'wave') { arrow(-30, -1); arrow(30, 1); }
    // 帯: ここに少しとどまると、返事になる（鉛筆の斜線で塗った、線の右の細い帯）
    var bb = sim.bounds(sim.penX()), bw9 = (bb[1] - bb[0]) * 0.27, bands = [];
    if (k === 'up' || k === 'yn' || (k === 'wave' && !on.d.amp && on.lastBand >= 0)) bands.push([bb[0], bb[0] + bw9]); if (k === 'down' || k === 'yn' || (k === 'wave' && !on.d.amp && on.lastBand <= 0)) bands.push([bb[1] - bw9, bb[1]]);
    bands.forEach(function (q, qi) { ctx.save(); ctx.globalAlpha = al * 0.6; ctx.strokeStyle = '#2f77c9'; ctx.lineWidth = 1.4; for (var hh = q[0] + 4; hh < q[1]; hh += 9) { ctx.beginPath(); ctx.moveTo(C.NOW_X - 30, hh + 5); ctx.lineTo(C.NOW_X - 6, hh - 3 + (K.hash(qi, Math.floor(hh), 9) - 0.5) * 2); ctx.stroke(); } ctx.globalAlpha = al * 0.85; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(C.NOW_X - 32, q[0] + 2); ctx.lineTo(C.NOW_X - 33, q[1] - 2); ctx.stroke(); ctx.restore(); });
    // たまっていく印（正の字のように、一本ずつ増える）
    var nm = Math.floor(on.prog * 3 + 1e-6), part = on.prog * 3 - nm, tx = C.NOW_X - 64, ty = y - 58; if (ty < 60) ty = y + 44;
    ctx.save(); ctx.lineCap = 'round'; for (var tq = 0; tq < 3; tq++) { var dr = tq < nm ? 1 : tq === nm ? part : 0, xa = tx + tq * 10; ctx.strokeStyle = 'rgba(255,252,240,0.9)'; ctx.lineWidth = 6; ctx.globalAlpha = al * 0.7; ctx.beginPath(); ctx.moveTo(xa, ty - 10); ctx.lineTo(xa + 3, ty + 10); ctx.stroke(); ctx.globalAlpha = al * (dr > 0 ? 1 : 0.25); ctx.strokeStyle = dr > 0 ? '#2560a8' : '#9aa6bd'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(xa, ty - 10); ctx.lineTo(xa + 3 * Math.max(0.15, dr), ty - 10 + 20 * Math.max(0.15, dr)); ctx.stroke(); } ctx.restore();
    ctx.restore();
  }
  // 返事の合図（紙の上のしるし。旅人がそこまで来ると、とどく）
  function drawMarks(ctx, sim, clock) {
    if (sim.v3) return; var SX = SXf(sim); S.marks.forEach(function (q) { var x = SX(q.X), y = sim.trailAt(q.X); if (x < -20 || y == null || q.done > 1) return; var d = q.done || 0; ctx.save(); ctx.globalAlpha = 1 - d; ctx.strokeStyle = RED; ctx.lineWidth = 2.4; for (var k = 0; k < 2; k++) { var f = (clock * 1.1 + k * 0.5) % 1; ctx.globalAlpha = (1 - d) * (1 - f) * 0.8; ctx.beginPath(); ctx.arc(x, y - 4, 6 + f * 18 + d * 30, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1 - d; ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(x, y - 4, 5.4, 0, 7); ctx.fill(); ctx.restore(); glow(x, y - 4, 26, '#ff6a48', 0.5 * (1 - d)); });
  }
  // 前の回の旅人（消えた紙の上を、まだ歩いている）
  function drawGhostRun(ctx, sim, clock) {
    var g = S.ghostRun; if (!g || sim.v3) return; var SX = SXf(sim), i, on = false, x, X; ctx.save(); ctx.strokeStyle = 'rgba(80,84,120,0.42)'; ctx.lineWidth = 2; ctx.setLineDash([5, 8]); ctx.beginPath(); for (x = 0; x <= C.W; x += 8) { X = sim.penX() + x - C.NOW_X; if (X < 0 || X > g.X1) { on = false; continue; } var v = g.tr[Math.round(X / 8)]; if (v == null) { on = false; continue; } if (on) ctx.lineTo(x, v); else { ctx.moveTo(x, v); on = true; } } ctx.stroke(); ctx.restore();
    var k = Math.floor(sim.n / 12) - 1, r = g.rec[Math.min(k, g.rec.length - 1)], over = k - g.rec.length; if (r && r[2] && over < 26) { var gx = SX(r[0]); if (gx > -40 && gx < C.NOW_X + 20) { var al = 0.34 * (over > 0 ? 1 - over / 26 : 1); A.shade(ctx, gx, r[1], { phase: sim.T.phase + 1, scale: 1.1, alpha: al, col: '#4a5078' }); ctx.save(); ctx.globalAlpha = al; ctx.strokeStyle = '#b06a62'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(gx, r[1] - 40); ctx.quadraticCurveTo(gx - 14, r[1] - 42 + Math.sin(clock * 5) * 3, gx - 26, r[1] - 36 + Math.sin(clock * 5 + 1) * 5); ctx.stroke(); ctx.restore(); } }
  }
  // 転がる玉（二夜）
  function stepBall(dt, sim) { if (!sim.stage.ball || sim.stageT() < sim.stage.ball) { S.ball = null; return; } var b = S.ball, X, sl; if (!b) b = S.ball = { X: sim.penX() - sim.L0 * 0.5, u: C.SCROLL, rot: 0, y: 0, vy: 0 }; X = b.X; var a = sim.trailAt(X + 4), c = sim.trailAt(X - 4); sl = a != null && c != null ? K.clamp((a - c) / 8, -1.6, 1.6) : 0; b.u += 520 * sl / Math.sqrt(1 + sl * sl) * dt; b.u += (C.SCROLL + 1.1 * (sim.penX() - sim.L0 * 0.5 - X) - b.u) * 1.0 * dt; b.u = K.clamp(b.u, 40, 460); b.X = Math.min(b.X + b.u * dt, sim.penX() - 34); b.rot += b.u * dt / 11; var y = sim.trailAt(b.X); if (y == null) return; b.vy += 620 * dt; b.y += b.vy * dt; if (b.y > y - 11 || !b.y) { b.y = y - 11; b.vy = b.u * sl; } }
  function drawBall(ctx, sim) { var b = S.ball; if (!b || !b.y) return; var x = SXf(sim)(b.X); ctx.save(); ctx.fillStyle = 'rgba(30,24,40,0.22)'; ctx.beginPath(); ctx.ellipse(x, (sim.trailAt(b.X) || b.y + 11) + 1, 12, 2.6, 0, 0, 7); ctx.fill(); ctx.translate(x, b.y); ctx.rotate(b.rot); ctx.fillStyle = '#c98f4e'; ctx.strokeStyle = '#4a2c1c'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.fill(); ctx.stroke(); ctx.strokeStyle = 'rgba(90,54,28,0.7)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.ellipse(0, 0, 11, 4, 0, 0, 7); ctx.moveTo(0, -11); ctx.lineTo(0, 11); ctx.stroke(); ctx.fillStyle = 'rgba(255,236,200,0.6)'; ctx.beginPath(); ctx.arc(-4, -4, 2.4, 0, 7); ctx.fill(); ctx.restore(); }
  // 十二夜: なぞった軌跡が、うしろから押す
  function drawFriend(ctx, sim, clock) { var f = S.friend; if (!f) return; var r = K.REVIVE[f.id], SX = SXf(sim), pts = [], i; if (f.t > 4.2) { S.friend = null; return; } var T = sim.T, x0 = SX(T.X) - 250, x1 = SX(T.X) + 40; for (i = 0; i <= 90; i++) { var x = K.lerp(x0, x1, i / 90), y = sim.trailAt(sim.penX() + x - C.NOW_X); pts.push([x, (y == null ? T.y : y) - 24]); } ctx.save(); if (r) r(ctx, { t: f.t, dur: 5, grade: 2, pts: pts, x0: x0, x1: x1, b: T.y, a: 60, sim: sim, trail: function (X) { return sim.trailAt(X); }, SX: SX, X0: T.X - 250, X1: T.X + 40 }, clock, S); ctx.restore(); }
  // 旅人との遅れ（秒）
  function drawLag(ctx, sim, clock) {
    var T = sim.T; if (!T.active || sim.ending || S.titleT < 3.4) return; var x0 = SXf(sim)(T.X), x1 = C.NOW_X, y = 500, d = (sim.penX() - T.X), sec = d / C.SCROLL; if (x1 - x0 < 34) return; var near = K.clamp((0.42 * sim.L0 - d) / (0.3 * sim.L0), 0, 1), far = K.clamp((90 - (x0 - 24)) / 70, 0, 1), col = near > 0.2 || far > 0.3 ? RED : '#4a5378'; ctx.save(); ctx.globalAlpha = 0.8; ctx.strokeStyle = 'rgba(250,244,229,0.85)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1 - 2, y); ctx.moveTo(x0, y - 6); ctx.lineTo(x0, y + 6); ctx.moveTo(x1 - 2, y - 6); ctx.lineTo(x1 - 2, y + 6); ctx.stroke(); ctx.restore(); void sec;
  }

  // ==== 草木 ====
  function elastic(f) { if (f <= 0) return 0; if (f >= 1) return 1; return 1 - Math.pow(2, -9 * f) * Math.cos(f * 11); }
  function drawPlants(ctx, sim, stage, clock, kind) {
    var cam = sim.penX(), SX = SXf(sim), bur = kind === 'buried', sp = kind === 'props' ? 250 : bur ? 150 : 21, i, i0 = Math.floor((cam - C.NOW_X - 120) / sp), i1 = Math.floor(cam / sp), T = sim.T;
    for (i = i0; i <= i1; i++) {
      var h1 = K.hash(i, 5, 17), h2 = K.hash(i, 6, 18), h3 = K.hash(i, 7, 19), X = i * sp + h1 * sp * 0.8, x = SX(X); if (X < -C.NOW_X + 10) continue; var age = (cam - X) / C.SCROLL - (kind === 'props' ? 0.9 : 0.35) - h2 * 0.5; if (age <= 0 || x < -130) continue;
      var art = K.themeArt(themeAt(stage, X)), list = art && art[kind]; if (!list || !list.length) continue;
      if (kind === 'flora') { var dn = K.THEMES[themeAt(stage, X)].dense; if (h3 > (dn == null ? 0.82 : dn) + 0.16 * S.bloomK) continue; }
      var y = sim.trailAt(X); if (y == null || sim.isHole(X) || sim.isHole(X + 22) || sim.isHole(X - 22)) continue; var sl = (sim.trailAt(X + 6) - sim.trailAt(X - 6)) / 12; if (kind === 'props' ? Math.abs(sl) > 0.8 : Math.abs(sl) > 3) continue;
      var tot = 0, k, q; for (k = 0; k < list.length; k++) tot += list[k] ? list[k].d.p : 0; var pick = K.hash(i, 8, 20) * tot; for (k = 0; k < list.length; k++) { pick -= list[k].d.p; if (pick <= 0) break; } q = list[Math.min(k, list.length - 1)]; if (!q) continue;
      var spr = q.s[Math.floor(K.hash(i, 9, 21) * q.s.length)], gr = elastic(Math.min(1, age / (kind === 'props' ? 1.2 : 0.8))), passed = T.active ? T.X - X : -1, sway = Math.sin(clock * 1.7 + X * 0.03) * 0.04 + (passed > -8 && passed < 60 ? Math.sin(clock * 16) * 0.2 * (1 - Math.max(0, passed) / 60) : 0), wv = 0;
      S.waves.forEach(function (w) { var d = (Math.abs(X - w.X) - w.t * 340) / 46; wv += Math.exp(-d * d) * (1 - w.t / 2); });
      if (kind !== 'props' && passed > 0) gr *= 1.12; if (kind === 'flora') gr *= 1 + 0.28 * S.bloomK; gr *= 1 + wv * 0.4; var light = passed > 0 && q.d.lit ? 1 : 0;
      if (bur) { var bd = 34 + K.hash(i, 11, 3) * 62; ctx.save(); ctx.globalAlpha = 0.5 * Math.min(1, age / 1.2); ctx.translate(x, y + bd); ctx.rotate((h3 - 0.5) * 1.2); ctx.drawImage(spr.c, -spr.ax, -spr.ay, spr.w, spr.h); ctx.restore(); continue; }
      ctx.save(); ctx.translate(x, y + 2); ctx.rotate(q.d.hang ? sway : Math.atan(sl) * (kind === 'props' ? 0.12 : 0.45) + sway * (kind === 'props' ? 0.25 : 1)); ctx.scale((h3 * 10 % 1 > 0.5 && !q.d.noFlip ? -1 : 1) * gr, gr); ctx.drawImage(spr.c, -spr.ax, -spr.ay, spr.w, spr.h); ctx.restore();
      if (light) glow(x, y - spr.H * 0.86 * gr, 46, q.d.lit, 0.55);
    }
  }

  // ==== 線（筆あと） ====
  // ぴったりの金のしるし（sim.golds）: 線の上に、金のクレヨンで 短く なぞった跡と、小さな四つの光。描いた線と いっしょに 左へ流れていく
  function drawGolds(ctx, sim, clock) {
    var g = sim.golds; if (!g || !g.length) return; var SX = SXf(sim), i, k;
    for (i = 0; i < g.length; i++) {
      var X = g[i], x = SX(X); if (x < -30 || x > C.NOW_X + 10) continue; var y = sim.trailAt(X); if (y == null || y === Infinity || sim.isHole(X)) continue;
      var nw = K.clamp((C.NOW_X - x) / 60, 0, 1);
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(232,176,48,0.9)'; ctx.lineWidth = 5; ctx.beginPath(); for (k = -14; k <= 14; k += 4) { var yy = sim.trailAt(X + k); if (yy == null || yy === Infinity) continue; var px = SX(X + k), py = yy - 1 + (K.hash(i, k + 20, 31) - 0.5) * 1.2; if (k === -14) ctx.moveTo(px, py); else ctx.lineTo(px, py); } ctx.stroke();
      ctx.strokeStyle = 'rgba(255,236,170,0.85)'; ctx.lineWidth = 1.6; ctx.stroke();
      var sy = y - 16 - 3 * nw, r = 5 + 2 * Math.sin(clock * 3 + i); ctx.fillStyle = '#f2bf3c'; ctx.strokeStyle = 'rgba(140,90,10,0.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, sy - r); ctx.quadraticCurveTo(x + 1.2, sy - 1.2, x + r, sy); ctx.quadraticCurveTo(x + 1.2, sy + 1.2, x, sy + r); ctx.quadraticCurveTo(x - 1.2, sy + 1.2, x - r, sy); ctx.quadraticCurveTo(x - 1.2, sy - 1.2, x, sy - r); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }
  function drawLine(ctx, sim, th, stage) {
    var cam = sim.penX(), x, pts = [], segs = [], i, inkc = th.lineCol || th.pal.ink;
    for (x = -10; x <= C.NOW_X + 1; x += 2.5) { var X = cam + Math.min(x, C.NOW_X) - C.NOW_X, v = sim.trailAt(X); if (v == null || sim.isHole(X)) { if (pts.length > 1) segs.push(pts); pts = []; continue; } pts.push([Math.min(x, C.NOW_X), v, X]); } if (pts.length > 1) segs.push(pts);
    segs.forEach(function (p) {
      var up = [], dn = [], n = p.length; for (i = 0; i < n; i++) {
        var a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, st = Math.min(1, Math.abs(dy) / (Math.abs(dx) + 0.1) / 2), w = (th.lineW || 6.2) * (1 - st * 0.42) * (0.84 + 0.3 * K.hash(Math.floor(p[i][2] / 6), 3, 9));
        if (i < 3 || n - i < 3) w *= 0.6; up.push([p[i][0] - dy / L * -w * 0.3, p[i][1] - dx / L * w * 0.3]); dn.push([p[i][0] - dy / L * w * 0.7, p[i][1] + dx / L * w * 0.7]);
      }
      ctx.beginPath(); ctx.moveTo(up[0][0], up[0][1]); for (i = 1; i < n; i++) ctx.lineTo(up[i][0], up[i][1]); for (i = n - 1; i >= 0; i--) ctx.lineTo(dn[i][0], dn[i][1]); ctx.closePath(); ctx.fillStyle = inkc; ctx.fill();
      // かすれ（白い筋）と、上の光
      ctx.strokeStyle = th.lineHi || 'rgba(255,255,255,0.28)'; ctx.lineWidth = 0.9; ctx.beginPath(); for (i = 0; i < n; i++) { if (K.hash(Math.floor(p[i][2] / 9), 5, 2) > 0.45) { ctx.moveTo(p[i][0], p[i][1] + 0.3); ctx.lineTo(p[i][0] + 2.6, (p[Math.min(n - 1, i + 1)][1]) + 0.3); } } ctx.stroke();
    });
    // いま引いたばかりの線は、まだ朱い
    var last = segs[segs.length - 1]; if (last && last[last.length - 1][0] > C.NOW_X - 4) { var g = ctx.createLinearGradient(C.NOW_X - 130, 0, C.NOW_X, 0); g.addColorStop(0, 'rgba(216,64,44,0)'); g.addColorStop(1, 'rgba(216,64,44,0.95)'); ctx.strokeStyle = g; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); var f = true; last.forEach(function (q) { if (q[0] < C.NOW_X - 135) return; if (f) { ctx.moveTo(q[0], q[1] + 1); f = false; } else ctx.lineTo(q[0], q[1] + 1); }); ctx.stroke(); }
  }
  function drawPrints(ctx, sim, th) { if (th.prints === false) return; var SX = SXf(sim), i, q; ctx.save(); for (i = 0; i < S.prints.length; i++) { q = S.prints[i]; var x = SX(q.X); if (x < -20) continue; ctx.globalAlpha = q.b ? 0.75 : 0.5; ctx.fillStyle = q.b ? '#7c3f36' : (th.printCol || 'rgba(40,34,50,1)'); var y = sim.trailAt(q.X); if (y == null) continue; ctx.beginPath(); ctx.ellipse(x, y + 7 + q.k * 4 + (q.b ? 9 : 0), 4.4, 1.9, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(x + 5, y + 6.6 + q.k * 4 + (q.b ? 9 : 0), 1, 0, 7); ctx.fill(); } ctx.restore(); }

  // ==== 言葉の道 ====
  function drawWords(ctx, sim) {
    var SX = SXf(sim), i, w, T = sim.T; for (i = 0; i < sim.words.length; i++) {
      w = sim.words[i]; if (w.state === 0) continue; var x = SX((w.X0 + w.X1) / 2), fs = w.ch.charCodeAt(0) < 256 ? 46 : 50; if (x < -60 || x > C.W + 60) continue;
      var on = T.active && T.X > w.X0 - 6 && T.X < w.X1 + 6; w.pass += ((on ? 1 : 0) - w.pass) * 0.2; if (w.state === 1) { var f = K.smooth(w.ft / 0.55), yy = K.lerp(w.y - 300, w.y, f * f); text(ctx, w.ch, x, yy + 2, fs, { base: 'top', col: INK, rot: (1 - f) * w.rot * 2, halo: 6 }); }
      else { var sq = w.pass * 3; text(ctx, w.ch, x, w.y - 4 + sq, fs, { base: 'top', col: w.pass > 0.3 ? RED : INK, halo: 6 }); ctx.fillStyle = INK; ctx.globalAlpha = 0.85; ctx.fillRect(SX(w.X0), w.y - 1 + sq, w.X1 - w.X0, 2.6); ctx.globalAlpha = 1; }
    }
  }
  // ==== 世界の幅 ====
  function drawBounds(ctx, sim, th, clock) {
    if (!sim.boundsKeys) return; var cam = sim.penX(), x, b, top = [], bot = [], i;
    for (x = -20; x <= C.W + 20; x += 8) { var X = cam + x - C.NOW_X; b = sim.bounds(X); top.push([x, b[0] - 16, X]); bot.push([x, b[1] + 16, X]); }
    (th.wall || wallDefault)(ctx, top, -1, clock, sim); (th.wall || wallDefault)(ctx, bot, 1, clock, sim);
  }
  function wallDefault(ctx, e, side, clock) {
    ctx.save(); ctx.beginPath(); ctx.moveTo(e[0][0], side < 0 ? -30 : C.H + 30); e.forEach(function (q) { ctx.lineTo(q[0], q[1]); }); ctx.lineTo(e[e.length - 1][0], side < 0 ? -30 : C.H + 30); ctx.closePath(); ctx.fillStyle = 'rgba(52,50,62,0.82)'; ctx.fill(); ctx.strokeStyle = '#1e1d28'; ctx.lineWidth = 3; ctx.beginPath(); e.forEach(function (q, i) { if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.stroke(); ctx.restore();
  }
  // ==== 危ないもの ====
  function drawHaz(ctx, sim, stage, clock) {
    var cam = sim.penX(), SX = SXf(sim), i, j, h;
    for (i = 0; i < sim.haz.length; i++) {
      h = sim.haz[i]; if (h.kind) continue; var x0 = SX(h.X0), x1 = SX(h.X1); if (h.arrow) { drawArrow(ctx, sim, h, (x0 + x1) / 2, clock, i); continue; } if (x1 < -60 || x0 > C.W + 60) continue;
      var th = K.THEMES[themeAt(stage, h.X0)], art = K.themeArt(themeAt(stage, h.X0)); if (!art || !art.haz) continue; var past = h.X1 < cam, n = Math.max(1, Math.round((x1 - x0) / Math.max(26, h.hw * 1.05))), al = past ? K.lerp(1, 0.16, K.clamp((cam - h.X1) / 160, 0, 1)) : 1;
      ctx.save(); ctx.globalAlpha = al;
      for (j = 0; j < n; j++) { var f = (j + 0.5) / n, x = x0 + (x1 - x0) * f, y = h.y0 + (h.y1 - h.y0) * f, seed = i * 7 + j, rr = Math.max(h.hw * 1.16, 17) * (0.94 + 0.12 * K.hash(seed, 3, 5)); if (th.hazBob) y += Math.sin(clock * 2 + seed) * th.hazBob; ctx.save(); ctx.translate(x, y); ctx.rotate(th.hazUp ? (K.hash(seed, 5, 1) - 0.5) * 0.5 : K.hash(seed, 2, 8) * 6.28 + (past ? 0 : Math.sin(clock * 1.3 + seed) * 0.09 + (th.hazSpin || 0) * clock)); var s = rr * 1.3 * (1 + (past ? 0 : Math.sin(clock * 3 + seed * 2) * 0.03)); ctx.drawImage(art.haz[seed % art.haz.length], -s, -s, s * 2, s * 2); ctx.restore(); if (th.hazGlow && !past) glow(x, y, rr * 1.8, th.hazGlow, 0.4); }
      ctx.restore();
      var gi = i, gy0 = Math.min(h.y0, h.y1), gy1 = Math.max(h.y0, h.y1), ph = sim.haz[i - 1], same = ph && !ph.arrow && Math.abs(ph.X0 - h.X0) < 1 && Math.abs(ph.y0 - h.y0) < 90; while (sim.haz[gi + 1] && !sim.haz[gi + 1].arrow && Math.abs(sim.haz[gi + 1].X0 - h.X0) < 1 && Math.abs(sim.haz[gi + 1].y0 - sim.haz[gi].y0) < 90) { gi++; gy1 = Math.max(gy1, sim.haz[gi].y0); }
      var la = K.clamp((x0 - C.NOW_X + 10) / 60, 0, 1);
      // 赤えんぴつで、ぐるっと囲む（一筆で一周と少し。太さと形にゆらぎ）
      if (!same && la > 0) { var stack = gi > i, mx = (x0 + x1) / 2, my = stack ? (gy0 + gy1) / 2 : (h.y0 + h.y1) / 2, hx = (x1 - x0) / 2 + 22, hy = h.hw + 16 + (stack ? (gy1 - gy0) / 2 : 0), kq, n2 = 40; ctx.save(); ctx.strokeStyle = RED; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        for (var lp = 0; lp < 2; lp++) { ctx.globalAlpha = (lp ? 0.4 : 0.82) * la; ctx.lineWidth = lp ? 1.2 : 2.3; ctx.beginPath(); for (kq = 0; kq <= n2; kq++) { var u9 = kq / n2, aa = -2.2 + u9 * 6.2832 * 1.18 + lp * 0.5, rq = 1 + (K.hash(i * 9 + lp, kq, 4) - 0.5) * 0.09 + 0.05 * Math.sin(aa * 3 + i) + u9 * 0.07, bx = mx + Math.cos(aa) * hx * rq, by = my + Math.sin(aa) * hy * rq + (stack ? 0 : (h.y1 - h.y0) * 0.5 * Math.cos(aa)); if (kq) ctx.lineTo(bx, by); else ctx.moveTo(bx, by); } ctx.stroke(); } ctx.restore(); }
    }
  }
  function drawArrow(ctx, sim, h, x, clock, i) {
    var past = x < C.NOW_X, ax = past ? x : C.NOW_X + (x - C.NOW_X) * 2.3; if (!past && x < C.NOW_X + 260 && ax > C.W - 40) { var wp = 0.6 + 0.4 * Math.sin(clock * 10); ctx.save(); ctx.globalAlpha = wp; ctx.fillStyle = RED; ctx.beginPath(); ctx.moveTo(C.W - 34, h.y0); ctx.lineTo(C.W - 10, h.y0 - 13); ctx.lineTo(C.W - 10, h.y0 + 13); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fff6e2'; ctx.fillRect(C.W - 18, h.y0 - 5, 3, 6); ctx.fillRect(C.W - 18, h.y0 + 3, 3, 2.4); ctx.restore(); }
    if (ax > C.W + 80 || ax < -80) return; ctx.save(); ctx.translate(ax, h.y0); ctx.scale(1.15, 1.25); ctx.globalAlpha = past ? K.lerp(1, 0.35, K.clamp((C.NOW_X - x) / 260, 0, 1)) : 1; var c = past ? '#6b4638' : '#6e1c12'; if (!past) { ctx.strokeStyle = 'rgba(160,60,30,0.28)'; ctx.lineWidth = 1.4; for (var k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(44, k * 4); ctx.lineTo(44 + 44 * Math.min(1, sim.f + 0.15) + k * 6, k * 4); ctx.stroke(); } }
    ctx.strokeStyle = 'rgba(255,248,230,0.85)'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(36, 0); ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(36, 0); ctx.stroke(); ctx.fillStyle = past ? '#8c7a66' : '#8d2a1c'; ctx.beginPath(); ctx.moveTo(-36, 0); ctx.lineTo(-16, -8.5); ctx.lineTo(-20, 0); ctx.lineTo(-16, 8.5); ctx.closePath(); ctx.fill(); ctx.strokeStyle = past ? '#a6987f' : '#c9742f'; ctx.lineWidth = 2; for (k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(28 + k * 5, 0); ctx.lineTo(34 + k * 5, -6); ctx.moveTo(28 + k * 5, 0); ctx.lineTo(34 + k * 5, 6); ctx.stroke(); } ctx.restore();
  }
  function drawBirds(ctx, sim, clock) {
    var SX = SXf(sim), i, b; for (i = 0; i < sim.birds.length; i++) {
      b = sim.birds[i]; var x = SX(b.X), y = b.y, fl = 0, sc = 1, al = 1; if (x < -80 || x > C.W + 60) continue;
      if (b.state === 0) { fl = Math.sin(clock * 5 + i * 2) * 0.35; y += Math.sin(clock * 3 + i) * 3; var near = x < C.NOW_X + 150; if (near) { ctx.save(); ctx.globalAlpha = 0.7 + 0.3 * Math.sin(clock * 8); ctx.strokeStyle = '#2f77c9'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(x, y, b.w + Math.sin(clock * 8) * 2, 0, 7); ctx.stroke(); ctx.restore(); } }
      else if (b.state === 1) { var k = b.t; if (k > 1.6) continue; x += 70 * k; y -= 190 * k + 60 * k * k; fl = Math.sin(k * 34); al = 1 - K.clamp((k - 1.1) / 0.5, 0, 1); }
      else if (b.state === 2) { var f = b.t / 0.75, gy = sim.trailAt(b.X + 4) || y; y = K.lerp(y, gy - 8, K.smooth(f)) - Math.sin(f * 3.14) * 50; fl = Math.sin(b.t * 26); }
      else { var k2 = b.t; y = (b.gy || y) - 10; if (k2 > 0.9) { var q = k2 - 0.9; if (q > 1.4) continue; x -= 20 * q; y -= 240 * q; fl = Math.sin(q * 34); al = 1 - K.clamp((q - 0.9) / 0.5, 0, 1); } else fl = -0.8; }
      ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.globalAlpha = al; bird(ctx, fl, b.state === 3 && b.t < 0.9 ? Math.sin(b.t * 18) * 0.5 : 0); ctx.restore();
    }
  }
  function bird(ctx, f, peck) { ctx.rotate(peck); ctx.fillStyle = '#23222d'; ctx.beginPath(); ctx.ellipse(0, 0, 13, 7.4, 0.1, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(-11, -5.5, 5.6, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(11, -1); ctx.lineTo(26, 3); ctx.lineTo(24, 8); ctx.lineTo(10, 5); ctx.fill(); ctx.fillStyle = '#d79a3a'; ctx.beginPath(); ctx.moveTo(-15.5, -6.5); ctx.lineTo(-24, -3.4); ctx.lineTo(-15.5, -2.8); ctx.fill(); ctx.fillStyle = '#fff6df'; ctx.beginPath(); ctx.arc(-12.4, -6.6, 1.5, 0, 7); ctx.fill(); ctx.fillStyle = '#34323f'; ctx.beginPath(); ctx.moveTo(-5, -2); ctx.quadraticCurveTo(2, -8 - 22 * f, 18, -6 - 26 * f); ctx.quadraticCurveTo(14, 0 - 8 * f, 7, 3); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(120,120,150,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -3 - 9 * f); ctx.lineTo(14, -4 - 20 * f); ctx.stroke(); }
  K.drawBird = bird;

  // ==== 線の上のだれか ====
  function drawChasers(ctx, sim, clock) {
    var SX = SXf(sim), i, ch, j; for (i = 0; i < sim.chasers.length; i++) {
      ch = sim.chasers[i]; if (!ch.on) continue; ctx.save(); ctx.strokeStyle = 'rgba(38,38,52,0.6)'; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.beginPath(); var f = true; for (j = Math.max(0, ch.hist.length - 760); j < ch.hist.length; j += 4) { var p = ch.hist[j], x = SX(p[0]); if (x < -10) continue; if (f) { ctx.moveTo(x, p[1]); f = false; } else ctx.lineTo(x, p[1]); } ctx.setLineDash([9, 5]); ctx.stroke(); ctx.restore(); if (ch.gone) continue;
      ctx.save(); ctx.translate(C.NOW_X, ch.y); ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.setLineDash([6, 4, 2, 5]); wob(ctx, 0, 0, 18 + Math.sin(clock * 5), 17.5, i * 7 + Math.floor(clock * 6) % 3); ctx.stroke(); ctx.setLineDash([]); var g = ctx.createRadialGradient(-3, -3, 1, 0, 0, 13); g.addColorStop(0, '#565469'); g.addColorStop(1, '#1b1a25'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 12 + Math.sin(clock * 3) * 0.5, 0, 7); ctx.fill(); ctx.fillStyle = '#f6efdd'; var ly = K.clamp((sim.dotY - ch.y) / 60, -1, 1) * 2.4, bl = (clock % 2.7) < 0.1 ? 0.2 : 1; ctx.beginPath(); ctx.ellipse(-4, ly, 2.1, 2.5 * bl, 0, 0, 7); ctx.ellipse(4, ly, 2.1, 2.5 * bl, 0, 0, 7); ctx.fill(); ctx.restore(); glow(C.NOW_X, ch.y, 34, '#6d6aa8', 0.22);
    }
  }
  // ==== 輪 ====
  function drawRings(ctx, sim, clock) {
    var SX = SXf(sim), i, p; for (i = 0; i < sim.pads.length; i++) {
      p = sim.pads[i]; var x = SX(p.X); if (x < -60 || x > C.W + 60) continue; var col = p.down || sim.stage.ringAlways ? '#2f77c9' : '#d8402c', al = p.done ? (p.used ? 0.45 : 0.18) : 1, d = p.yB > p.yA ? 1 : -1, k, a;
      var sdR = i * 5 + Math.floor(clock * 6) % 3; ctx.save(); ctx.globalAlpha = al; ctx.strokeStyle = 'rgba(255,250,235,0.9)'; ctx.lineWidth = 8; wob(ctx, x, p.yA, p.r * 0.55, p.r, sdR); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 4.4; wob(ctx, x, p.yA, p.r * 0.55, p.r, sdR); ctx.stroke(); ctx.lineWidth = 1.6; wob(ctx, x, p.yA, p.r * 0.38, p.r * 0.78, sdR + 1); ctx.stroke();
      for (k = 0; k < 3; k++) { a = clock * 3 + k * 2.09; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + Math.cos(a) * p.r * 0.55, p.yA + Math.sin(a) * p.r, 2.6, 0, 7); ctx.fill(); }
      ctx.setLineDash([7, 6, 3, 7]); ctx.lineDashOffset = -clock * 40 * d; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(x, p.yA + d * p.r); ctx.quadraticCurveTo(x + 22 + (K.hash(i, 3, 7) - 0.5) * 8, (p.yA + p.yB) / 2, x + (K.hash(i, 4, 7) - 0.5) * 4, p.yB - d * 14); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 3.2; wob(ctx, x, p.yB, p.r * 0.34, p.r * 0.6, sdR + 2, 16); ctx.stroke(); if (!p.down && !p.done) { ctx.globalAlpha = al * 0.5; ctx.setLineDash([2, 5]); ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x - 1, p.yA); ctx.lineTo(x - 1, p.yB); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = al; ctx.lineWidth = 3.2; } ctx.beginPath(); ctx.moveTo(x - 6, p.yB - d * 20); ctx.lineTo(x, p.yB - d * 10); ctx.lineTo(x + 6, p.yB - d * 20); ctx.stroke(); ctx.restore();
      if (!p.done) { glow(x, p.yA, p.r * 2, col, 0.4); glow(x, p.yB, p.r * 1.3, col, 0.28); }
    }
    S.ringFx.forEach(function (r) { var x = SX(r.X), f = r.t / 0.7; ctx.save(); ctx.globalAlpha = f; ctx.strokeStyle = '#c9b4ff'; ctx.lineWidth = 2 + 8 * f; ctx.beginPath(); ctx.moveTo(x, r.y0); ctx.quadraticCurveTo(x + 26 * Math.sin(f * 9), (r.y0 + r.y1) / 2, x, r.y1); ctx.stroke(); ctx.restore(); glow(x, r.y1, 90, '#b79aff', f * 0.8); glow(x, (r.y0 + r.y1) / 2, 60, '#b79aff', f * 0.5); });
  }
  // ==== 光 ====
  var starSpr = {};
  // 光: クレヨンで描いた星。角の長さと向きが少しずつちがう三つの形（v）
  function mkStar(k, v) { v = (v || 0) % 3; var key = k + v; if (starSpr[key]) return starSpr[key]; var c = wc.canvas(96, 96), x = c.getContext('2d'); x.scale(2, 2); x.translate(24, 24); x.rotate((v - 1) * 0.09); var i, p = [], sd = 40 + v * 7; for (i = 0; i < 8; i++) { var a = -Math.PI / 2 + i * Math.PI / 4 + (K.hash(i, sd, 3) - 0.5) * 0.16, r = i % 2 ? 5.4 + K.hash(i, sd, 4) * 1.6 : 15 + K.hash(i, sd, 5) * 3.4; p.push([Math.cos(a) * r, Math.sin(a) * r]); } function pt(k2, sc) { x.beginPath(); x.moveTo(p[0][0] * sc, p[0][1] * sc); for (i = 1; i <= 8; i++) { var q = p[i % 8], f = 0.3 + K.hash(i, sd + k2, 6) * 0.12; x.quadraticCurveTo((p[i - 1][0] + q[0]) * f * sc, (p[i - 1][1] + q[1]) * f * sc, q[0] * sc, q[1] * sc); } x.closePath(); }
    if (k === 'pen') { x.lineJoin = 'round'; x.lineCap = 'round'; x.strokeStyle = 'rgba(78,78,96,0.9)'; x.lineWidth = 1.3; pt(2, 1.0); x.stroke(); x.save(); x.globalAlpha = 0.5; x.lineWidth = 0.8; x.translate(0.8, 0.6); pt(3, 0.97); x.stroke(); x.restore();
      x.save(); pt(0, 0.95); x.clip(); x.globalAlpha = 0.32; x.lineWidth = 0.7; for (var hq = -5; hq <= 5; hq++) { x.beginPath(); x.moveTo(-22 + hq * 4.4, 22); x.lineTo(22 + hq * 4.4, -22); x.stroke(); } x.restore(); return (starSpr[key] = c); }
    var c0 = k === 'on' ? '#f6c23e' : k === 'fut' ? '#f8bf2c' : '#cbc2b0', c1 = k === 'on' ? '#fff0b2' : k === 'fut' ? '#ffe28a' : '#e6dfd0', ln = k === 'off' ? 'rgba(90,84,90,0.9)' : 'rgba(126,70,8,0.92)';
    pt(0, 1); x.fillStyle = c0; x.fill(); x.save(); x.translate(-1.6, -1.8); pt(1, 0.52); x.fillStyle = c1; x.globalAlpha = 0.85; x.fill(); x.restore();
    x.lineJoin = 'round'; x.lineCap = 'round'; x.strokeStyle = ln; x.lineWidth = 1.6; pt(2, 1.02); x.stroke(); x.globalAlpha = 0.45; x.lineWidth = 0.9; x.save(); x.translate(0.7, 0.5); pt(3, 0.98); x.stroke(); x.restore(); return (starSpr[key] = c); }
  // 紙にしみた水彩（金の光のしみ）: ふちが濃く乾いた、いびつな丸。三つの形（v）
  var bloomSpr = {};
  function mkBloom(col, v) { v = (v || 0) % 3; var key = col + v; if (bloomSpr[key]) return bloomSpr[key]; var N = 128, c = wc.canvas(N, N), x = c.getContext('2d'), i, P = [], M = 26, sd = 70 + v * 13;
    for (i = 0; i < M; i++) { var a = i / M * 6.2832, r = 46 + (K.hash(i, sd, 1) - 0.5) * 11 + Math.sin(a * 3 + v * 2) * 3.5; P.push([Math.cos(a) * r, Math.sin(a) * r]); }
    function path(sc) { x.beginPath(); for (var j = 0; j <= M; j++) { var p = P[j % M], q = P[(j + 1) % M], mx = 64 + (p[0] + q[0]) / 2 * sc, my = 64 + (p[1] + q[1]) / 2 * sc; if (!j) x.moveTo(mx, my); else x.quadraticCurveTo(64 + p[0] * sc, 64 + p[1] * sc, mx, my); } x.closePath(); }
    var g = x.createRadialGradient(60, 59, 3, 64, 64, 50); g.addColorStop(0, wc.rgba(col, 0.62)); g.addColorStop(0.55, wc.rgba(col, 0.3)); g.addColorStop(0.9, wc.rgba(col, 0.5)); g.addColorStop(1, wc.rgba(col, 0.72));
    path(1); x.fillStyle = g; x.fill(); x.save(); x.globalAlpha = 0.45; x.translate(-5 + v * 3, 4 - v * 2); path(0.62); x.fillStyle = wc.rgba(col, 0.4); x.fill(); x.restore();
    x.strokeStyle = wc.rgba(col, 0.55); x.lineWidth = 1.4; path(0.995); x.stroke();
    for (i = 0; i < 46; i++) { var a2 = K.hash(i, sd, 2) * 6.2832, r2 = Math.sqrt(K.hash(i, sd, 3)) * 42; x.fillStyle = wc.rgba(col, 0.25 + K.hash(i, sd, 4) * 0.35); x.fillRect(64 + Math.cos(a2) * r2, 64 + Math.sin(a2) * r2, 1.3, 1.3); }
    return (bloomSpr[key] = c); }
  // 光の線: 星の角のあいだから、短いクレヨンの線が四本（k: 0〜1 で長さ。線は 8 コマ/秒でふるえる）
  function rays(ctx, x, y, r0, k, sd, b8) { if (k <= 0.02) return; ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#e39a12';
    for (var j = 0; j < 4; j++) { var a = Math.PI / 4 + j * Math.PI / 2 + (K.hash(j, sd, b8 % 3 + 40) - 0.5) * 0.14, L = (4 + 13 * k) * (0.8 + 0.4 * K.hash(j, sd, 41)), r1 = r0 + 1.5; ctx.globalAlpha = Math.min(0.9, 0.3 + 0.6 * k); ctx.lineWidth = 1.4 + 0.9 * k; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); ctx.lineTo(x + Math.cos(a) * (r1 + L), y + Math.sin(a) * (r1 + L)); ctx.stroke(); }
    ctx.restore(); }
  // クレヨンの丸（f: 0〜1 で描きかけ。終わりは少し行きすぎて重なる）
  function circ(ctx, x, y, r, seed, f) { if (f <= 0) return; var n = Math.max(2, Math.ceil(30 * f)), a0 = -2.3 + (K.hash(seed, 1, 77) - 0.5) * 0.4, sw = 6.2832 * 1.12 * f, j; ctx.beginPath();
    for (j = 0; j <= n; j++) { var u = j / n, a = a0 + sw * u, rr = r * (0.95 + 0.09 * u * f + (K.hash(j, seed, 78) - 0.5) * 0.05); if (j) ctx.lineTo(x + Math.cos(a) * rr * 1.05, y + Math.sin(a) * rr * 0.94); else ctx.moveTo(x + Math.cos(a) * rr * 1.05, y + Math.sin(a) * rr * 0.94); } ctx.stroke(); }
  // 光は「紙に描かれた光」: クレヨンの星（線がふるえる）＋紙にしみた金の水彩＋拍で伸びる光の線。
  //   光は、旋律の一音ずつに合わせて脈打つ（K.audio.melPulse。旋律のない夜は拍で）。線がとらえた光には、クレヨンでくるっと丸（取る約束）。
  //   とらえた光は、その光の音が鳴る瞬間に、音の輪をひとつ広げる（音と絵を同じ時刻に）。道で待っている光も、旋律に合わせてまたたく
  //   取りこぼした光は、色がぬけて、えんぴつの下書きにもどり、すこし垂れる
  function drawStars(ctx, sim, th, clock) {
    if (K.Ch2fx && K.Ch2fx.on(sim) && K.Ch2fx.stars) { K.Ch2fx.stars(ctx, sim, SXf(sim), clock); return; }
    var SX = SXf(sim), i, s, bp0 = K.audio && K.audio.beatPulse ? K.audio.beatPulse() : 0, mp = K.audio && K.audio.melPulse ? K.audio.melPulse() : -1, bp = mp >= 0 ? Math.max(mp, 0.3 * bp0) : bp0, mq = mp >= 0 ? mp : 0, b8 = Math.floor(clock * 8), now = S.tSinceStart, lc = th.light || '#ffce5a', dk = (th.dark || 0) >= 0.4, pc = dk ? lc : '#efa92c', pk = dk ? 0.3 : 1;
    for (i = 0; i < sim.stars.length; i++) {
      s = sim.stars[i]; if (s.taken || S.clean) continue; var x = SX(s.X); if (x < -40 || x > C.W + 40) continue;
      var fut = !s.marked, miss = s.marked && !s.reach && !s.air, note = s.note != null, mf = s.mT == null || now < s.mT ? 1 : K.clamp((now - s.mT) / 0.3, 0, 1);
      var tw = 1 + Math.sin(clock * 4 + i) * 0.04 + (fut ? 0.12 * bp : 0), y = s.y + (fut ? 0 : Math.sin(clock * 2 + i) * 1.6), R = (note ? 17 : 24) * tw * (s.reach ? 1.12 : 1); if (sim.v3 && K.V3) { var pj9 = K.V3.p(sim, s.X, y, s.z); x = pj9[0]; y = pj9[1]; R *= pj9[2]; if (!s.reach && K.V3.focus(pj9[3]) < 0.5) { K.V3.ghost(ctx, x, y, R, clock, i); continue; } }
      if (miss) { var dr = K.smooth(mf); y += 9 * dr; ctx.save(); ctx.globalAlpha = 0.14 * dr; ctx.drawImage(mkBloom('#8a8a9a', i), x - R * 1.3, y - R * 1.3, R * 2.6, R * 2.6); ctx.restore();
        ctx.save(); ctx.translate(x, y); ctx.rotate(0.28 * dr * (i % 2 ? 1 : -1)); if (dr < 1) { ctx.globalAlpha = 1 - dr; ctx.drawImage(mkStar('on', i + b8), -R, -R, R * 2, R * 2); } ctx.globalAlpha = 0.78 * dr; ctx.drawImage(mkStar('pen', i + b8), -R, -R, R * 2, R * 2); ctx.restore(); continue; }
      var ba = fut ? 0.3 + 0.14 * bp : 0.32 + 0.3 * mf, bs = R * (fut ? 1.5 : 1.5 + 0.3 * mf) * (1 + 0.03 * Math.sin(clock * 2.3 + i));
      ctx.save(); ctx.globalAlpha = ba * pk; ctx.drawImage(mkBloom(pc, i), x - bs, y - bs, bs * 2, bs * 2); ctx.restore(); if (dk) glow(x, y, bs * 1.15, lc, ba * 0.7);
      if (s.A && fut) { ctx.save(); ctx.strokeStyle = 'rgba(224,165,30,0.4)'; ctx.setLineDash([3, 6]); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(x, s.y0 - s.A); ctx.lineTo(x, s.y0 + s.A); ctx.stroke(); ctx.restore(); }
      rays(ctx, x, y, R * 0.42, fut ? 0.3 + 0.7 * bp + 0.15 * Math.sin(clock * 3 + i * 1.7) : 0.22 + 0.5 * (1 - mf) + 0.45 * mq, i, b8);
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(clock * 1.3 + i) * 0.06); ctx.drawImage(mkStar(fut ? 'fut' : 'on', i + b8), -R, -R, R * 2, R * 2); ctx.restore();
      glow(x, y, note ? 30 : 46, lc, (fut ? 0.35 : 0.6) + 0.1 * Math.sin(clock * 3 + i) + (fut ? 0.2 * bp : 0.3 * (1 - mf) + 0.25 * mq));
      // 音の輪: その光の音が鳴った瞬間から 0.5 秒、金の輪が広がって消える
      if (s.reach && s.sT != null && now >= s.sT && now < s.sT + 0.5) { var sf = (now - s.sT) / 0.5, se = 1 - Math.pow(1 - sf, 2.4); ctx.save(); ctx.globalAlpha = 0.9 * (1 - sf); ctx.strokeStyle = '#f0b02a'; ctx.lineWidth = 2.6 * (1 - sf) + 0.6; wob(ctx, x, y, R * (1 + 1.5 * se), R * (0.95 + 1.4 * se), 5 + i, 40); ctx.stroke(); ctx.restore(); glow(x, y, R * (2 + 1.6 * se), '#ffe2a0', 0.6 * (1 - sf)); }
      if (s.reach) { ctx.save(); ctx.strokeStyle = '#d9901a'; ctx.lineWidth = 2.1; ctx.lineCap = 'round'; ctx.globalAlpha = 0.85; circ(ctx, x, y, R * 0.98 + 3, i * 7 + b8 % 3, mf); ctx.restore(); }
    }
  }
  // 旅人が取った光の跡: 紙に金の水彩がしみて、うすく残る（道の上に、光の点々が続いていく）。取った瞬間の光の輪も
  function drawStains(ctx, sim, th) { if (sim.v3) return; var SX = SXf(sim), lc = th.light || '#ffce5a', dk = (th.dark || 0) >= 0.4, pc = dk ? lc : '#efa92c';
    (S.stains || []).forEach(function (q) { var x = SX(q.X); if (x < -90 || x > C.W + 90) return; var g = K.smooth(Math.min(1, q.t / 0.35)), a = q.t < 0.35 ? 0.72 * g : Math.max(0.16, 0.72 - (q.t - 0.35) * 0.24), r = 24 + 24 * g; ctx.save(); ctx.globalAlpha = a * (dk ? 0.25 : 0.8); ctx.drawImage(mkBloom(pc, q.v), x - r, q.y - r, r * 2, r * 2); ctx.restore(); if (dk) glow(x, q.y, r * 1.2, lc, a * 0.55); });
    (S.lrings || []).forEach(function (q) { if (q.t < 0) return; var x = SX(q.X), f = q.t / 0.6, e = 1 - Math.pow(1 - f, 3); ctx.save(); ctx.globalAlpha = 1 - f; ctx.strokeStyle = '#f0b02a'; ctx.lineWidth = 3.4 * (1 - f) + 0.8; wob(ctx, x, q.y, 12 + 58 * e, 12 + 54 * e, 11 + q.v, 44); ctx.stroke(); ctx.restore(); glow(x, q.y, 50 + 70 * e, '#ffd987', 0.75 * (1 - f)); });
  }
  function drawGoal(ctx, sim, clock, th) {
    var x = SXf(sim)(sim.goalX); if (x < -90 || x > C.W + 90) return; var y = sim.trailAt(sim.goalX); if (y == null) y = C.BOT; var top = Math.max(96, y - 150), fut = x > C.NOW_X;
    // ゴールの印: 道にさした旗（えんぴつの竿と、赤い布）
    ctx.save(); var c = fut ? 'rgba(86,86,106,0.75)' : '#4a2c22', wv = Math.sin(clock * 4) * 4; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = fut ? 2 : 4.5; ctx.beginPath(); ctx.moveTo(x - 1, y + 4); ctx.lineTo(x + 1.5, top + 6); ctx.stroke();
    ctx.fillStyle = fut ? 'rgba(216,64,44,0.25)' : RED; ctx.beginPath(); ctx.moveTo(x + 2, top + 8); ctx.quadraticCurveTo(x + 26, top + 2 + wv, x + 52, top + 12 + wv); ctx.lineTo(x + 40, top + 26 + wv * 0.6); ctx.lineTo(x + 52, top + 40 + wv); ctx.quadraticCurveTo(x + 26, top + 32 + wv, x + 2, top + 40); ctx.closePath(); ctx.fill(); ctx.lineWidth = fut ? 1.4 : 1.8; ctx.strokeStyle = fut ? 'rgba(86,86,106,0.7)' : '#8f2418'; ctx.stroke();
    if (!fut) { ctx.fillStyle = '#fff3df'; ctx.beginPath(); ctx.arc(x + 22, top + 23 + wv * 0.5, 4.2, 0, 7); ctx.fill(); } ctx.restore();
    for (var k = 0; k < 4; k++) glow(x, K.lerp(top + 40, y, k / 3), 46, '#ffd987', 0.5 + 0.1 * Math.sin(clock * 3 + k));
  }
  function drawScarfOnGround(ctx, sim) { if (sim.scarf !== 'lying') return; var x = SXf(sim)(sim.scarfX); if (x < -20 || x > C.NOW_X + 260) return; var y = sim.trailAt(sim.scarfX); if (y == null) y = (sim.stage.startY || 400) - 1; ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#a3241b'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x - 18, y - 4); ctx.bezierCurveTo(x - 6, y - 16, x + 4, y + 2, x + 20, y - 9); ctx.stroke(); ctx.strokeStyle = RED; ctx.lineWidth = 6; ctx.stroke(); ctx.restore(); glow(x, y - 8, 46, '#ff8a6a', 0.5); }
  function drawFlags(ctx, sim, clock) { var SX = SXf(sim); S.flags.forEach(function (f) { var x = SX(f.X), y = sim.trailAt(f.X); if (sim.v3 && K.V3 && y != null) { var pf9 = K.V3.p(sim, f.X, y, sim.trailZAt(f.X)); x = pf9[0]; y = pf9[1]; } if (x < -40 || y == null) return; var g = elastic(Math.min(1, f.t / 0.7)); ctx.save(); ctx.translate(x, y); ctx.scale(g, g); ctx.strokeStyle = '#4a3a34'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -58); ctx.stroke(); ctx.fillStyle = RED; ctx.beginPath(); ctx.moveTo(0, -58); var w = Math.sin(clock * 5) * 3; ctx.quadraticCurveTo(14, -62 + w, 28, -54 + w); ctx.lineTo(22, -47 + w); ctx.lineTo(28, -39 + w); ctx.quadraticCurveTo(14, -46 + w, 0, -40); ctx.closePath(); ctx.fill(); ctx.restore(); }); }

  // ==== 旅人 ====
  function drawTraveler(ctx, sim, clock, th) {
    var T = sim.T; if (!T.active) return; th = K.THEMES[themeAt(sim.stage, T.X)] || th; var SX = SXf(sim), x = SX(T.X), y = T.y, o = pose(sim, clock), al = 1, e = sim.ending, v3k = sim.v3 && K.V3 ? K.V3.travK(sim) : null; if (v3k) { x = v3k.x; y = v3k.y; }
    if (e && e.type === 'fail' && e.reason === 'void') { var ev = e.t * 2 / e.dur; o.look = K.smooth(ev / 0.3); o.air = false; o.still = true; o.rot = 0; o.fear = false; if (ev > 1.15) { var k = (ev - 1.15) * 1.6; x += 30 * k; y += 60 * k + 420 * k * k; o.rot = k * 1.2; o.air = true; o.still = false; o.vy = 200; } }
    else if (e && e.type === 'fail') { o.look = 0; o.fear = true; o.still = e.reason !== 'fall'; al = 1 - K.smooth(e.t / e.dur) * (e.reason === 'dark' ? 0.4 : 0.9); if (e.reason === 'dark') { o.headTilt = 0.4; o.fear = false; } }
    else if (e && e.type === 'clear') { o.still = true; o.rot = 0; if (!sim.stage.boss) { o.wave = e.t > 0.25; o.smile = true; } else { o.sad = true; o.look = K.smooth(e.t / 0.8); } }
    var lampOn = !S.clean && !(sim.stage && sim.stage.ch === 2); o.hold = lampOn; o.boil = Math.floor(clock * 12); o.hand = null;
    // 物理のふるまい（転がる・腹ばい・がけに体をつける）の体の位置
    if (!e) { x += o.offX || 0; y += o.offY || 0; }
    // 夜の面のまわりの明るさ: WebGL では灯の輪が紙を照らすので、2D のときだけ
    if (th.dark > 0.4 && !th.noAura && !K.gl.ok) { ctx.save(); var ag = ctx.createRadialGradient(x, y - 46, 8, x, y - 46, 62); ag.addColorStop(0, 'rgba(255,236,196,0.62)'); ag.addColorStop(0.5, 'rgba(255,226,170,0.34)'); ag.addColorStop(1, 'rgba(255,220,160,0)'); ctx.globalAlpha = al; ctx.fillStyle = ag; ctx.fillRect(x - 64, y - 110, 128, 128); ctx.restore(); }
    ctx.save(); ctx.globalAlpha = al; if (v3k) { ctx.translate(x, y); ctx.scale(v3k.k, v3k.k * v3k.sq); ctx.translate(-x, -y); ctx.globalAlpha = al * v3k.sideA; } if (sim.gw && sim.gw.h) { var gk9 = sim.gw.h * 2.2; ctx.translate(x, y); ctx.scale(1 - gk9, 1 + gk9); ctx.translate(-x, -y); } /* 重力波: 旅人も 縦にのびて 横にちぢむ（js/space3.js。本物より大きく見せる） */ if (K.Ch2fx && K.Ch2fx.on(sim)) K.Ch2fx.pencil(ctx);
    if (th.ride === 'boat') drawBoat(ctx, x, y, o, clock);
    if (o.scarf && S.scarf && !(e && e.reason === 'void' && e.t > 1.15)) { if (e) { var nk = A.neck(x, y, o); S.scarf.step(nk[0], nk[1], 1 / 60, 40, 0); } S.scarf.draw(ctx, 8); }
    ctx.shadowColor = 'rgba(255,251,240,0.95)'; ctx.shadowBlur = 4 * (S.px || 1); A.michi(ctx, x, y - (o.lift || 0) + (th.ride === 'boat' ? -5 : 0.5), th.ride === 'boat' ? Object.assign(o, { still: T.onGround, rot: o.rot * 1.3, slide: 0, mv: null, climb: 0, brake: 0, effort: false, sweat: 0, wow: false }) : o); ctx.shadowBlur = 0; ctx.restore();
    if (v3k && o.hand) o.hand = [x + (o.hand[0] - x) * v3k.k, y + (o.hand[1] - y) * v3k.k * v3k.sq];
    if (v3k && v3k.topA > 0) K.V3.michiTop(ctx, sim, clock, al * v3k.topA, S);
    if (K.moves && !e && !sim.sp) K.moves.draw(ctx, sim, SX, th);
    if (th.dark) glow(x, y - 30, 90, '#ffd9a0', (0.22 * th.dark + 0.1) * (0.35 + 0.65 * S.lampL));
    // 灯（ミチが起きていること）: 旅人が手に下げたランタン。数字や目盛りは出さない
    if (lampOn && o.hand && !(v3k && v3k.sideA < 0.5)) drawLamp(ctx, sim, clock, o.hand[0], o.hand[1], al); else if (!(v3k && v3k.topA > 0)) S.lant = null;
    if (S.lant) {
      var lx = S.lant[0], ly = S.lant[1];
      (S.toLamp || []).forEach(function (q, qi) { if (q.t < 0) return; var f = K.smooth(Math.min(1, q.t / 0.55)), x0 = SX(q.X), d = Math.hypot(x0 - lx, q.y - ly), a0 = Math.atan2(q.y - ly, x0 - lx) + qi * 2.1, rr = Math.max(46, d) * (1 - f) * (1 + 0.3 * Math.sin(f * Math.PI)), an = a0 + (q.sw >= 0 ? 1 : -1) * f * Math.PI * (1.5 + 0.6 * Math.abs(q.sw)), px = lx + Math.cos(an) * rr * 1.15, py = ly + Math.sin(an) * rr * 0.85 - Math.sin(f * Math.PI) * 14, hh = q.h || (q.h = []), j; hh.push([px, py]); if (hh.length > 12) hh.shift();
        ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#f4b62e'; for (j = 1; j < hh.length; j++) { var u = j / (hh.length - 1); ctx.globalAlpha = 0.25 + 0.7 * u; ctx.lineWidth = 0.8 + 4.2 * u; ctx.beginPath(); ctx.moveTo(hh[j - 1][0], hh[j - 1][1]); ctx.lineTo(hh[j][0], hh[j][1]); ctx.stroke(); }
        ctx.strokeStyle = '#fff6cf'; ctx.globalAlpha = 0.9; ctx.lineWidth = 1.3; ctx.beginPath(); hh.forEach(function (p, k9) { if (k9) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.stroke(); ctx.globalAlpha = 1; ctx.translate(px, py); ctx.rotate(q.t * 9); var hs = 9 * (1 - 0.4 * f); ctx.drawImage(mkStar('on', qi), -hs, -hs, hs * 2, hs * 2); ctx.restore(); glow(px, py, 22, '#ffd25a', 0.8); });
    }
  }
  function drawBoat(ctx, x, y, o, clock) { ctx.save(); ctx.translate(x, y + Math.sin(clock * 2.2) * 1.4); ctx.rotate(o.rot * 1.3 + Math.sin(clock * 1.7) * 0.03); ctx.fillStyle = '#c99a5b'; ctx.strokeStyle = '#3c2a22'; ctx.lineWidth = 1.8; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-40, -12); ctx.quadraticCurveTo(-20, 1, 0, 2); ctx.quadraticCurveTo(26, 2, 48, -15); ctx.lineTo(44, -6); ctx.quadraticCurveTo(26, 10, 0, 10); ctx.quadraticCurveTo(-24, 9, -40, -12); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-32, -4); ctx.quadraticCurveTo(0, 8, 40, -5); ctx.stroke(); ctx.restore(); }
  // ==== いまの弦と、しずく ====
  function drawNow(ctx, sim, clock) {
    var na = sim.ending && sim.ending.reason === 'void' ? K.clamp(1 - sim.ending.t * 3, 0.12, 1) : 1;
    var b = sim.bounds(sim.penX()), vel = sim._vel || 0, x = C.NOW_X, T = sim.T, tsx = T.active ? SXf(sim)(T.X) : -999, warn = T.active && !sim.ending ? K.clamp((0.46 * sim.L0 - (C.NOW_X - tsx)) / (0.34 * sim.L0), 0, 1) : 0, y0 = b[0] - 14, y1 = b[1] + 14, i, amp;
    S.vib = (S.vib || 0) * 0.9 + Math.abs(vel) * 0.0016; amp = Math.min(4, S.vib * 3); var gap = sim.inGap(sim.penX()), zen = sim.inZeno(sim.penX());
    // いまの線は一本。切れ目の上では薄くするだけ（点線や二重にしない）
    ctx.save(); ctx.globalAlpha = na * (gap ? 0.42 : 0.95); ctx.strokeStyle = zen ? '#b98a2c' : RED; ctx.lineWidth = 2.2 + warn * 1.6; ctx.lineCap = 'round'; ctx.beginPath(); for (i = 0; i <= 30; i++) { var yy = y0 + (y1 - y0) * i / 30, f = yy < sim.dotY ? (yy - y0) / Math.max(1, sim.dotY - y0) : (y1 - yy) / Math.max(1, y1 - sim.dotY), dx = Math.sin(f * 3.1416) * amp * Math.sin(clock * 46); if (i) ctx.lineTo(x + dx, yy); else ctx.moveTo(x + dx, yy); } ctx.stroke(); ctx.restore();
    ctx.save(); ctx.fillStyle = zen ? '#b98a2c' : RED; [y0, y1].forEach(function (yy) { ctx.beginPath(); ctx.arc(x, yy, 3.4, 0, 7); ctx.fill(); }); ctx.restore();
    if (S.showNow) text(ctx, K.T('いま', 'now'), x + 14, y0 - 1, 18, { col: RED, align: 'left', halo: 4 });
    var b12 = Math.floor(clock * 12);
    // マウスの高さ: 線の右に、鉛筆の小さな印（点が追いつくと薄くなる。光らせない）
    if (sim.target != null && !sim.ending) { var my = K.clamp(sim.target, b[0], b[1]), dd = Math.abs(my - sim.dotY), ma = 0.34 + 0.5 * K.clamp((dd - 6) / 50, 0, 1); ctx.save(); ctx.globalAlpha = ma * na; ctx.strokeStyle = '#4b4b5e'; ctx.lineCap = 'round'; ctx.lineWidth = 1.7; ctx.beginPath(); var jx = (K.hash(b12, 3, 41) - 0.5) * 0.8; ctx.moveTo(x + 17 + jx, my - 6); ctx.lineTo(x + 7, my + 0.4); ctx.lineTo(x + 17 - jx, my + 6.5); ctx.stroke(); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 9, my + 0.6); ctx.lineTo(x + 22, my + 1.2); ctx.stroke(); ctx.restore(); }
    // 点: クレヨンで塗った赤い点（つやの玉にしない）。ぶつかった直後は、泣き顔が大きく
    var bl = sim.invuln > 0 && Math.floor(clock * 16) % 2 ? 0.35 : 1, st = K.clamp(Math.abs(vel) / 420, 0, 0.5), r = C.DOT_R + 2.2, cs = 1 + 0.5 * K.clamp((S.dotCry - 0.7) / 0.9, 0, 1);
    var bph = K.audio && K.audio.beatPhase ? K.audio.beatPhase() : -1, hb = bph < 0 ? 0 : 0.07 * Math.exp(-bph * 14) + (bph > 0.2 ? 0.045 * Math.exp(-(bph - 0.2) * 16) : 0);
    ctx.save(); ctx.translate(x + (K.hash(b12, 1, 61) - 0.5) * 1.1, sim.dotY + (K.hash(b12, 2, 61) - 0.5) * 1.1); ctx.globalAlpha = bl; ctx.scale((1 - st * 0.42) * cs * (1 + hb), (1 + st * 0.6) * cs * (1 + hb));
    ctx.fillStyle = '#d8402c'; K.heart(ctx, r * 1.05, function (q) { return K.hash(q, b12, 5); }); ctx.fill();
    ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(150,28,18,0.45)'; ctx.lineWidth = 1.1; for (i = 0; i < 5; i++) { var hy = -r + (i + 0.5) * r * 0.42; ctx.beginPath(); ctx.moveTo(-r, hy + 3); ctx.lineTo(r, hy - 3 + (K.hash(i, 7, 61) - 0.5) * 2); ctx.stroke(); } ctx.restore();
    ctx.strokeStyle = 'rgba(120,20,14,0.8)'; ctx.lineWidth = 1.3; ctx.stroke(); var fk = faceK(sim); drawDotFace(ctx, sim, clock, fk); ctx.restore();
    drawDotStk(ctx, sim, x, sim.dotY, 1 - st * 0.42, 1 + st * 0.6, bl); glow(x, sim.dotY, 36, '#ff5a38', 0.45); glow(x, sim.dotY, 90, '#ff7a4a', 0.16);
    if (S.chainT > 0 && sim.chain > 2) text(ctx, '×' + sim.chain, sim.wave ? x - 62 : !S.clean && !(sim.stage && sim.stage.ch === 2) ? x + 44 : x + 20, sim.dotY - 24 - (0.9 - S.chainT) * 16, 19 + Math.min(8, sim.chain), { col: '#c9760c', align: 'left', halo: 5, alpha: Math.min(1, S.chainT * 2.2) });
    if (S.hold > 0) { ctx.save(); ctx.strokeStyle = RED; ctx.lineWidth = 3; ctx.globalAlpha = 0.85; wob(ctx, x, sim.dotY, 18 + S.hold * 46, 18 + S.hold * 46, 7); ctx.stroke(); ctx.restore(); }
    if (!S.clean && !(sim.stage && sim.stage.ch === 2)) drawNowLamp(ctx, sim, clock, x, sim.dotY, na);
    if (Math.abs(vel) > 120 && Math.random() < 0.5) S.parts.push({ X: sim.penX() - 2, y: sim.dotY + (Math.random() - 0.5) * 8, vx: 20 + Math.random() * 30, vy: -vel * 0.08 + (Math.random() - 0.5) * 30, life: 0.45, col: RED, kind: 'ink', r: 0.8 + Math.random() * 1.2, g: 160, rot: 0, w: 0 });
  }
  // 点のそばの小さなランタン: 炎の大きさと色が、灯の強さ（数字・目盛りは出さない）。弱い時は、鼓動に合わせて脈打つ
  function drawNowLamp(ctx, sim, clock, x, y, na) {
    if (!lampArt) lampArt = mkLamp(); var b = sim.bounds(sim.penX()), up = y - 50 > b[0] + 6, hx = x + 14, hy = up ? y - 42 : y + 22, Lv = S.lampL, dk = sim.dark || !!(sim.ending && sim.ending.reason === 'dark'), low = !dk && sim.light < 0.36, bt = low ? S.beatK || 0 : 0, b12 = Math.floor(clock * 12), sw = Math.sin(clock * 1.7) * 0.06 + K.clamp((sim._vel || 0) / 2400, -0.25, 0.25), sc = 0.96 * (1 + 0.2 * bt * bt);
    ctx.save(); ctx.globalAlpha = na; ctx.strokeStyle = '#5b5150'; ctx.lineWidth = 1.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(hx - 2, hy - 2); ctx.quadraticCurveTo(hx + 6, hy - 6, hx + 14, hy - 1); ctx.stroke();
    ctx.translate(hx + 14 + (K.hash(b12, 3, 72) - 0.5) * 0.8, hy - 1); ctx.rotate(sw); ctx.scale(sc, sc);
    if (dk || Lv < 0.015) ctx.drawImage(lampArt.glassOff, -LOX, -LOY, LW, LH);
    else { ctx.globalAlpha = na * (0.3 + 0.7 * K.clamp(Lv * 1.7, 0, 1)); ctx.drawImage(lampArt.glass, -LOX, -LOY, LW, LH); ctx.globalAlpha = na; var fi = [0, 1, 2, 1, 0, 2, 1, 2][Math.floor(clock * 10) % 8], set = Lv < 0.2 ? lampArt.flLow : lampArt.fl, k = 0.8 * (0.3 + 0.7 * K.clamp(Lv / 0.75, 0, 1)) * (1 + 0.35 * bt + 0.5 * S.lampPop); ctx.drawImage(set[fi], -7 * k, 20.8 - 18.5 * k, 14 * k, 20 * k); }
    ctx.drawImage(lampArt.frames[Math.floor(K.hash(b12, 9, 63) * 2.999)], -LOX, -LOY, LW, LH);
    if (dk) { var sm = SMOKE[Math.floor(clock * 8) % 3], rise = (clock * 6) % 4; ctx.strokeStyle = 'rgba(112,106,128,0.75)'; ctx.lineWidth = 1.4; ctx.beginPath(); sm.forEach(function (p, i) { if (i) ctx.lineTo(3 + p[0], 5 + p[1] - rise); else ctx.moveTo(3, 5 - rise); }); ctx.stroke(); }
    // 弱い時: 鼓動のたびに、赤えんぴつの短い線が二本、外へはじける
    if (bt > 0.05) { ctx.strokeStyle = RED; ctx.globalAlpha = na * bt * 0.9; ctx.lineWidth = 2 / sc; for (var q = 0; q < 2; q++) { var an = q ? -0.5 : -2.64, r0 = 20 + (1 - bt) * 8; ctx.beginPath(); ctx.moveTo(Math.cos(an) * r0, 14 + Math.sin(an) * r0); ctx.lineTo(Math.cos(an) * (r0 + 8), 14 + Math.sin(an) * (r0 + 8)); ctx.stroke(); } }
    ctx.restore();
    if (!dk && Lv > 0.015) glow(hx + 14, hy + 12, 10 + 24 * Lv * (1 + 0.4 * bt), Lv < 0.2 ? '#ff7a3a' : '#ffb84a', (0.2 + 0.3 * Lv) * na);
  }
  // ==== 潮の流れ ====
  function drawFlow(ctx, sim, clock) { if (!sim.flow.length) return; var f = sim.gale; if (Math.abs(f) < 4) return; ctx.save(); ctx.lineWidth = 4; ctx.lineCap = 'round'; var i, d = f > 0 ? 1 : -1; for (i = 0; i < 7; i++) { var yy = ((clock * Math.abs(f) * 2.0 * d + i * 70) % 460 + 460) % 460 + 46, x = C.NOW_X + 24 + (i % 3) * 22; ctx.globalAlpha = 0.75 * Math.abs(f) / 130; ctx.strokeStyle = '#3c6ea8'; ctx.beginPath(); ctx.moveTo(x, yy - d * 22); ctx.quadraticCurveTo(x + 7, yy, x, yy + d * 12); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 6, yy + d * 5); ctx.lineTo(x, yy + d * 13); ctx.lineTo(x + 6, yy + d * 5); ctx.stroke(); } ctx.restore(); }
  function drawZeno(ctx, sim, clock) { if (!sim.zeno.length) return; var SX = SXf(sim); sim.zeno.forEach(function (z) { [z.X0, z.X1].forEach(function (Z, k) { var x = SX(Z); if (x < -30 || x > C.W + 30) return; ctx.save(); ctx.strokeStyle = 'rgba(150,104,30,0.75)'; ctx.lineWidth = 2; ctx.setLineDash([2, 7]); ctx.beginPath(); ctx.moveTo(x, 50); ctx.lineTo(x, 500); ctx.stroke(); ctx.setLineDash([]); ctx.translate(x, 470); ctx.strokeStyle = '#7b5520'; ctx.fillStyle = 'rgba(255,248,226,0.95)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-9, -13); ctx.lineTo(9, -13); ctx.lineTo(-9, 13); ctx.lineTo(9, 13); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#d19a35'; ctx.beginPath(); if (k === 0) { ctx.moveTo(-5, -9); ctx.lineTo(5, -9); ctx.lineTo(0, -2); } else { ctx.moveTo(-6, 11); ctx.lineTo(6, 11); ctx.lineTo(0, 4); } ctx.fill(); ctx.restore(); }); });
    if (sim.inZeno(sim.penX()) && !sim.ending) { var st = K.clamp(1 - sim.f * 2.2, 0, 1); if (st > 0.1) { ctx.save(); ctx.globalAlpha = st * 0.8; ctx.strokeStyle = '#b98a2c'; ctx.lineWidth = 1.6; for (var k = 0; k < 3; k++) { var r = 26 + k * 17 + Math.sin(clock * 2 + k) * 2; ctx.beginPath(); ctx.arc(C.NOW_X, sim.dotY, r, 0.4 * k, 0.4 * k + 5.2); ctx.stroke(); } ctx.restore(); } } }

  // ==== 消しゴム ====
  function drawEraser(ctx, sim, clock) {
    var e = sim.eraser; if (!e || !e.on) return; if (K.Ch2fx && K.Ch2fx.on(sim) && K.Ch2fx.eraser) { K.Ch2fx.eraser(ctx, sim, SXf(sim), clock); return; } var SX = SXf(sim), x = SX(e.X); if (x < -200) return; var stl = e.stall > 0, use = K.clamp((sim.stageT() - 4.4) / 40, 0, 1), rub = Math.sin(clock * (stl ? 52 : 15)) * (stl ? 1.7 : 1), w = K.lerp(138, 66, use), h = K.lerp(560, 210, use), amp = K.lerp(16, 168, use), cy = C.H / 2 + Math.sin(clock * K.lerp(15, 5.2, use)) * amp, i, dTe = sim.T.X - e.X, name = use > 0.3, bare = use > 0.72;
    // こすった粉の帯（消しゴムが小さくなっても、道は上から下まで消える）
    ctx.save(); var sg0 = ctx.createLinearGradient(x - 30, 0, x + 34, 0); sg0.addColorStop(0, 'rgba(246,238,222,0)'); sg0.addColorStop(0.6, 'rgba(214,170,166,0.34)'); sg0.addColorStop(1, 'rgba(120,90,100,0)'); ctx.fillStyle = sg0; ctx.fillRect(x - 30, 0, 64, C.H); ctx.restore();
    ctx.save(); ctx.translate(x + 2 + rub * 3, cy); ctx.rotate(-0.05 + rub * 0.018); ctx.translate(-w, -h / 2);
    var rim = function () { ctx.beginPath(); ctx.moveTo(w * 0.3, 4); ctx.lineTo(w - 16, 6); ctx.quadraticCurveTo(w + 2, 10, w, h * 0.08); ctx.quadraticCurveTo(w - 9, h * 0.3, w - 3, h * 0.5); ctx.quadraticCurveTo(w + 3, h * 0.72, w - 2, h * 0.93); ctx.quadraticCurveTo(w - 4, h - 6, w - 22, h - 5); ctx.lineTo(w * 0.3, h - 4); if (bare) { ctx.quadraticCurveTo(-8, h - 8, -6, h * 0.5); ctx.quadraticCurveTo(-8, 10, w * 0.3, 4); } ctx.closePath(); };
    var g = ctx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#d98284'); g.addColorStop(0.55, '#f2a7a4'); g.addColorStop(1, '#f9c8c2'); ctx.lineJoin = 'round'; rim(); ctx.fillStyle = g; ctx.fill(); ctx.save(); rim(); ctx.clip(); ctx.fillStyle = 'rgba(120,108,110,0.34)'; for (i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(w - 8 - K.hash(i, 2, 3) * 8, h * (0.05 + i * 0.11), 7 + K.hash(i, 3, 3) * 6, 12 + K.hash(i, 4, 1) * 12, 0, 0, 7); ctx.fill(); } ctx.restore(); rim(); ctx.strokeStyle = '#8a3b43'; ctx.lineWidth = 2.4; ctx.stroke();
    if (!bare) { var sx = w * 0.6, g2 = ctx.createLinearGradient(-40, 0, sx, 0); g2.addColorStop(0, '#20417c'); g2.addColorStop(0.7, '#3a67ad'); g2.addColorStop(1, '#2c5393'); ctx.fillStyle = g2; ctx.strokeStyle = '#172b55'; ctx.beginPath(); ctx.moveTo(-60, 0); ctx.lineTo(sx, 2); for (i = 1; i < 8; i++) ctx.lineTo(sx + (use > 0.4 ? (K.hash(i, 4, 8) - 0.5) * 12 : 0), h * i / 8); ctx.lineTo(sx + 2, h - 2); ctx.lineTo(-60, h); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#f4efe2'; ctx.fillRect(-60, h * 0.3, sx + 60, h * 0.4); ctx.fillStyle = '#c8402f'; ctx.fillRect(-60, h * 0.3, sx + 60, 8); ctx.fillRect(-60, h * 0.7 - 8, sx + 60, 8); if (name) { ctx.save(); ctx.translate(sx * 0.5, h / 2); vtext(ctx, K.T('ミチ', 'MICHI'), 0, K.lang === 'en' ? -h * 0.13 : -h * 0.06, K.lang === 'en' ? Math.min(26, h * 0.065) : Math.min(46, h * 0.13), { col: '#2a3560' }); ctx.restore(); } }
    else { ctx.save(); ctx.globalAlpha = K.smooth((use - 0.72) / 0.1); vtext(ctx, K.T('ママ', 'MOM'), w * 0.36, h * 0.36, K.lang === 'en' ? 22 : 34, { col: '#2f8a4a' }); ctx.restore(); }
    ctx.restore();
    // シールの上: 消せないので、キュッキュッと空回りする
    if (stl) { var rs9 = sim.roadStk[e.si - 1], ry9 = rs9 ? sim.trailAt(rs9.X) : null; if (rs9 && ry9 != null) putStk(ctx, stkKind(rs9.k), x + Math.sin(clock * 70) * 1.4, ry9 - 13, 36, (K.hash(e.si - 1, 3, 91) - 0.5) * 0.7); }
    if (stl) { var b8 = Math.floor(clock * 9) % 2, sqk = K.T('キュッ', 'SQUEAK'); text(ctx, sqk, x + 30, cy - 70 + b8 * 8, K.lang === 'en' ? 18 : 24, { col: '#c23a28', rot: -0.22, halo: 6, alpha: b8 ? 1 : 0.55 }); text(ctx, sqk, x + 40, cy + 40 - b8 * 8, K.lang === 'en' ? 16 : 21, { col: '#c23a28', rot: 0.16, halo: 6, alpha: b8 ? 0.55 : 1 }); ctx.save(); ctx.strokeStyle = 'rgba(194,58,40,0.7)'; ctx.lineWidth = 2; ctx.lineCap = 'round'; for (i = 0; i < 3; i++) { var aa = -0.7 + i * 0.7 + b8 * 0.2; ctx.beginPath(); ctx.moveTo(x + 14 + Math.cos(aa) * 10, cy - 20 + Math.sin(aa) * 10); ctx.lineTo(x + 14 + Math.cos(aa) * 20, cy - 20 + Math.sin(aa) * 20); ctx.stroke(); } ctx.restore(); }
    if (dTe < 190) { ctx.save(); ctx.strokeStyle = 'rgba(160,60,70,0.55)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; for (i = 0; i < 9; i++) { var yy9 = 60 + i * 52 + Math.sin(clock * 30 + i) * 6, l9 = 14 + (190 - dTe) * 0.16 * (0.5 + K.hash(i, Math.floor(clock * 10), 2)); ctx.beginPath(); ctx.moveTo(x + 8, yy9); ctx.lineTo(x + 8 + l9, yy9 - 4); ctx.stroke(); } ctx.restore(); }
    // 涙（紙に落ちる、ぬれた跡）
    if (sim.stageT() > 18) for (i = 0; i < 3; i++) { var tp = (clock * 0.42 + i * 0.37) % 1, tx9 = x - 60 - K.hash(Math.floor(clock * 0.42 + i * 0.37), i, 4) * 240, ty9 = 90 + K.hash(Math.floor(clock * 0.42 + i * 0.37), i, 7) * 360; ctx.save(); if (tp < 0.2) { ctx.fillStyle = 'rgba(120,170,220,0.85)'; ctx.beginPath(); ctx.ellipse(tx9, ty9 - (0.2 - tp) * 700, 4, 7, 0, 0, 7); ctx.fill(); } else { ctx.globalAlpha = (1 - tp) * 0.8; ctx.strokeStyle = 'rgba(90,120,180,0.7)'; ctx.fillStyle = 'rgba(150,180,220,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(tx9, ty9, 10 + (tp - 0.2) * 26, 0, 7); ctx.fill(); ctx.stroke(); } ctx.restore(); }
    if (Math.random() < 0.75) S.parts.push({ X: e.X + (Math.random() - 0.5) * 16, y: cy + (Math.random() - 0.5) * h, vx: 20 + Math.random() * 70, vy: -30 - Math.random() * 60, life: 1.2, col: Math.random() < 0.5 ? '#e6a5a0' : '#9a8f94', kind: 'crumb', r: 2 + Math.random() * 3, g: 220, rot: Math.random() * 6, w: 4 });
  }
  function fadeLeft(ctx, sim) { ctx.save(); ctx.globalCompositeOperation = 'destination-out'; var gr = ctx.createLinearGradient(0, 0, 80, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.3, 'rgba(0,0,0,0.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.fillRect(-30, -30, 110, C.H + 60); ctx.restore(); gx.save(); gx.setTransform(GS, 0, 0, GS, 0, 0); gx.globalCompositeOperation = 'source-over'; gx.globalAlpha = 1; var g2 = gx.createLinearGradient(0, 0, 150, 0); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(0.35, 'rgba(0,0,0,0.85)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); gx.fillStyle = g2; gx.fillRect(0, 0, 150, C.H); gx.restore(); }
  // 未来の余白の、鉛筆の書き込み。いまを過ぎると、色に塗られて消える
  function drawGhost(ctx, sim) { var g = S.ghostTr; if (!g) return; var n = g.length, i, x, on = false; ctx.save(); ctx.strokeStyle = 'rgba(216,64,44,0.42)'; ctx.lineWidth = 2; ctx.setLineDash([2, 7]); ctx.lineCap = 'round'; ctx.beginPath(); for (i = 0; i < n; i++) { x = SXf(sim)(sim.goalX * i / (n - 1)); if (x < C.NOW_X + 4 || x > C.W + 20 || g[i] < 0) { on = false; continue; } if (on) ctx.lineTo(x, g[i]); else { ctx.moveTo(x, g[i]); on = true; } } ctx.stroke(); ctx.restore(); }
  function drawNotes(ctx, sim, stage) { var cam = sim.penX(), k0 = Math.floor(cam / C.SCROLL) + 1, kk, x9; ctx.save(); ctx.strokeStyle = 'rgba(91,91,110,0.34)'; ctx.lineWidth = 1.2; for (kk = k0; kk < k0 + 3; kk++) { x9 = SXf(sim)(kk * C.SCROLL); if (x9 < C.NOW_X + 6 || x9 > C.W) continue; ctx.setLineDash([3, 6]); ctx.beginPath(); ctx.moveTo(x9, 66); ctx.lineTo(x9, 492); ctx.stroke(); ctx.setLineDash([]); } ctx.restore(); (stage.notes || []).forEach(function (q, ni) { var x = SXf(sim)(q[0] * C.SCROLL), st9 = S.noteSt[ni] || 0; if (st9 === 0 && x < C.W - 40) { if (capFree()) { S.noteSt[ni] = st9 = 1; S.capNote = ni; capStart(); } else S.noteSt[ni] = st9 = 2; } if (st9 === 1 && x < C.NOW_X - 30) { S.noteSt[ni] = st9 = 3; if (S.capNote === ni) S.capNote = null; } if (st9 !== 1 || x > C.W + 240) return; var a = K.clamp((x - C.NOW_X + 24) / 70, 0, 1) * K.clamp((C.W - 10 - x) / 60, 0, 1); text(ctx, typeof q[2] === 'string' ? q[2] : K.T(q[2].ja, q[2].en), x, q[1], q[3] || 22, { col: '#5b5b6e', alpha: a * 0.85, align: 'left', rot: q[4] || 0 }); }); }
  function drawEdgeWarn(ctx, sim, clock) {
    if (!sim.T.active || sim.ending) return; var T = sim.T, sx = SXf(sim)(T.X), ex = sim.eraser && sim.eraser.on ? Math.max(24, SXf(sim)(sim.eraser.X)) : 24, d = sx - ex, w = K.clamp((92 - d) / 72, 0, 1); if (w <= 0 || (sim.stage.enter && sim.tReal < sim.stage.enter + 5)) return;
    var gr = ctx.createLinearGradient(ex - 30, 0, ex + 190, 0); gr.addColorStop(0, 'rgba(216,64,44,' + (0.3 * w * (0.6 + 0.4 * Math.sin(clock * 9))) + ')'); gr.addColorStop(1, 'rgba(216,64,44,0)'); ctx.fillStyle = gr; ctx.fillRect(Math.max(-20, ex - 30), 0, 230, C.H);
    // 合図: 点を下げて、下り坂を作る
    var ay = K.clamp(sim.dotY + 40, 120, 470), b = Math.sin(clock * 8) * 6; ctx.save(); ctx.globalAlpha = 0.55 + 0.45 * w; ctx.strokeStyle = RED; ctx.lineWidth = 4.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; for (var k = 0; k < 2; k++) { ctx.beginPath(); ctx.moveTo(C.NOW_X + 24, ay - 10 + k * 16 + b); ctx.lineTo(C.NOW_X + 38, ay + 4 + k * 16 + b); ctx.lineTo(C.NOW_X + 52, ay - 10 + k * 16 + b); ctx.stroke(); } ctx.restore(); text(ctx, K.T('下り坂！', 'downhill!'), C.NOW_X + 62, ay + 4, 20, { col: RED, align: 'left', halo: 5, alpha: 0.6 + 0.4 * w });
  }

  // ==== シール（お題の特典）と、隠れた猫ガリレオと、点の顔 ====
  // シールは、台紙から切りぬいた白いふちつき。絵はクレヨンの線と水彩のぬり（wash / crayon）
  var STK_Q = 4, STK_W = 40, stkCache = {}, catCache = {}, FACE_DUR = (K.Sim && K.Sim.FACE_DUR) || 1.7;
  function ell(cx, cy, rx, ry, n, a0, a1) { var p = [], i, A0 = a0 || 0, A1 = a1 == null ? 6.2832 : a1, cl = A1 - A0 > 6.28; for (i = 0; i < n; i++) { var a = A0 + (A1 - A0) * i / (cl ? n : n - 1); p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; }
  function spot(x, cx, cy, rx, ry, col) { x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill(); }
  function seg(x, a, b, w, col, al, seed) { crayon(x, [a, b], w, col, al, seed); }
  // ガリレオ（茶トラの猫）の顔。シールにも、のぞいている猫にも使う
  function catHead(x, blink) {
    var O = '#e8954a', D = '#b0561e', L = '#7a3a14', eL = [[-9.4, -2.6], [-8, -12.4], [-2.6, -6.6]], eR = [[9.4, -2.6], [8, -12.4], [2.6, -6.6]], h = ell(0, 1, 10.4, 8.8, 20);
    wash(x, eL, O, 1, 2); wash(x, eR, O, 1, 3); wash(x, [[-8, -4], [-7.4, -9.8], [-4.4, -6.6]], '#f4b0a0', 0.9, 4); wash(x, [[8, -4], [7.4, -9.8], [4.4, -6.6]], '#f4b0a0', 0.9, 5);
    wash(x, h, O, 1, 6); wash(x, ell(0, 4.4, 5, 3.4, 12), '#fbf1e0', 1, 7);
    [[-2.4, -7.4, -1.8, -4.4], [0.4, -7.8, 0.4, -4.6], [3, -7.2, 2.4, -4.2], [-9.6, 0.4, -6.8, 1], [9.6, 0.4, 6.8, 1]].forEach(function (q, i) { seg(x, [q[0], q[1]], [q[2], q[3]], 1.1, D, 0.9, 10 + i); });
    crayon(x, h, 1.2, L, 0.85, 8, true); crayon(x, eL, 1.1, L, 0.85, 9, true); crayon(x, eR, 1.1, L, 0.85, 15, true);
    if (blink) { seg(x, [-5.4, 0.6], [-2.4, 0.6], 1, '#2a1a10', 1, 20); seg(x, [2.4, 0.6], [5.4, 0.6], 1, '#2a1a10', 1, 21); }
    else { spot(x, -3.9, 0.2, 1.9, 2.3, '#8ab83e'); spot(x, 3.9, 0.2, 1.9, 2.3, '#8ab83e'); spot(x, -3.6, 0.3, 0.75, 1.8, '#1a1208'); spot(x, 4.2, 0.3, 0.75, 1.8, '#1a1208'); spot(x, -3.3, -0.8, 0.45, 0.45, '#fff'); spot(x, 4.5, -0.8, 0.45, 0.45, '#fff'); }
    wash(x, [[-1.3, 2.5], [1.3, 2.5], [0, 3.8]], '#e0708a', 1, 22); seg(x, [0, 3.8], [-1.6, 5.2], 0.8, L, 0.8, 23); seg(x, [0, 3.8], [1.6, 5.2], 0.8, L, 0.8, 24);
    [[-4, 4, -12.5, 2.6], [-4, 5, -12.4, 6], [4, 4, 12.5, 2.6], [4, 5, 12.4, 6]].forEach(function (q, i) { seg(x, [q[0], q[1]], [q[2], q[3]], 0.6, '#5a3a24', 0.7, 30 + i); });
  }
  var STK_ART = {
    foot: function (x) { var sole = [[-3.5, -8], [1.5, -9], [4.8, -5.5], [5.2, 0], [4.2, 5.5], [1.6, 9.5], [-2.6, 9.8], [-4.8, 5.2], [-3.8, 0.5], [-5.6, -3.6]]; wash(x, sole, '#b77d4e', 1, 3); crayon(x, sole, 1.2, '#5b3420', 0.85, 4, true); [[-4.6, -12.2, 2.1], [-0.8, -13.4, 1.7], [2.5, -12.6, 1.45], [5.2, -10.8, 1.25], [7.1, -8.2, 1.1]].forEach(function (q, i) { var p = ell(q[0] + 0.8, q[1] + 1.6, q[2], q[2] * 1.15, 9); wash(x, p, '#b77d4e', 1, 10 + i); crayon(x, p, 0.8, '#5b3420', 0.7, 20 + i, true); }); },
    ball: function (x) { var c = ell(0, 0, 10.5, 10.5, 20); wash(x, c, '#d9483a', 1, 3); wash(x, [[-10, -3.5], [-4, -6.5], [4, -6.5], [10, -3.5], [10.4, 0.5], [4, -2.2], [-4, -2.2], [-10.4, 0.5]], '#fbf3e4', 1, 5); wash(x, [[-8.6, 5], [0, 3], [8.6, 5], [6.4, 8.4], [0, 6.6], [-6.4, 8.4]], '#f2c44a', 1, 6); crayon(x, c, 1.3, '#7a1f16', 0.85, 7, true); spot(x, -4.5, -7.5, 1.8, 1.1, 'rgba(255,255,255,0.8)'); },
    bird: function (x) { var body = ell(-0.5, 1, 9, 8, 18); wash(x, [[-9, 2], [-13.5, -1.5], [-12.5, 4.5]], '#e0a02a', 1, 2); wash(x, body, '#f4c542', 1, 3); wash(x, ell(0.8, 4.2, 5.2, 3.4, 12), '#fbe8a6', 1, 4); wash(x, [[-6.5, 0], [-1.5, -2.4], [2, 1.8], [-3, 5]], '#e0a02a', 1, 5); crayon(x, body, 1.2, '#8a5a10', 0.85, 6, true); wash(x, [[7.6, -1.6], [12.4, 0], [7.8, 1.8]], '#e8742a', 1, 7); spot(x, 4.2, -2.4, 1.3, 1.5, '#2a1c16'); spot(x, 4.6, -2.9, 0.4, 0.4, '#fff'); seg(x, [-1.4, 8.6], [-2, 12], 1, '#8a5a10', 0.8, 8); seg(x, [2, 8.6], [2.6, 12], 1, '#8a5a10', 0.8, 9); },
    whale: function (x) { var body = [[-11.5, -0.5], [-7.5, -5], [-0.5, -6.8], [6.2, -6], [10.4, -2.8], [11.2, 1.2], [9, 5], [3, 6.8], [-4, 6], [-9, 3]]; wash(x, [[-11, -0.5], [-15, -5.6], [-13, -1.2], [-15.6, 2.4], [-10.6, 1.4]], '#4a86c8', 1, 2); wash(x, body, '#4a86c8', 1, 3); wash(x, [[-6, 4], [0, 5.6], [6, 5], [9, 3.2], [3, 6.6], [-3, 6.4]], '#bfdcf2', 1, 4); crayon(x, body, 1.2, '#1f3f6a', 0.85, 5, true); spot(x, 6.4, -1.2, 1.1, 1.2, '#16243a'); crayon(x, [[2, -6.8], [1.2, -10.4], [-1.2, -12.6]], 1.1, '#7fb6e6', 0.9, 6); crayon(x, [[2.4, -6.8], [3.6, -10.6], [6, -12.4]], 1.1, '#7fb6e6', 0.9, 7); },
    turtle: function (x) { [[-7, 3.5], [-2.2, 4.4], [3, 4.4], [7.6, 3.6]].forEach(function (q, i) { wash(x, ell(q[0], q[1] + 1.4, 2.2, 2, 8), '#9cc46a', 1, 30 + i); }); wash(x, ell(12, 0.6, 3.2, 2.7, 10), '#9cc46a', 1, 2); spot(x, 13.2, -0.2, 0.7, 0.8, '#1c2a14'); var shell = ell(0, 2, 10.5, 9, 14, Math.PI, 2 * Math.PI).concat([[10.5, 2.4], [-10.5, 2.4]]); wash(x, shell, '#5f9a46', 1, 3); crayon(x, ell(0, -2.4, 3.6, 2.6, 6), 0.9, '#2f5222', 0.8, 4, true); [[-3.6, -2.4, -8.5, -1.4], [3.6, -2.4, 8.5, -1.4], [-1.8, -4.6, -3.6, -7.6], [1.8, -4.6, 3.6, -7.6], [0, -0.2, 0, 2.2]].forEach(function (q, i) { seg(x, [q[0], q[1]], [q[2], q[3]], 0.8, '#2f5222', 0.75, 40 + i); }); crayon(x, shell, 1.2, '#2f5222', 0.85, 5, true); },
    note: function (x) { var c1 = '#6a4aa8'; wash(x, [[-2.6, -9.4], [9.4, -11.6], [9.4, -7.8], [-2.6, -5.6]], c1, 1, 2); seg(x, [-2.4, -8], [-2.4, 6], 1.6, c1, 1, 3); seg(x, [9.2, -10], [9.2, 4], 1.6, c1, 1, 4); [[-5.4, 6.4], [6.2, 4.4]].forEach(function (q, i) { x.save(); x.translate(q[0], q[1]); x.rotate(-0.4); wash(x, ell(0, 0, 3.8, 2.7, 12), c1, 1, 5 + i); crayon(x, ell(0, 0, 3.8, 2.7, 12), 0.9, '#3a2468', 0.8, 7 + i, true); x.restore(); }); },
    omelet: function (x) { var p = [], i; for (i = 0; i <= 12; i++) { var a = Math.PI + i / 12 * Math.PI; p.push([Math.cos(a) * 12.5, 2.5 + Math.sin(a) * 9.5]); } for (i = 1; i < 12; i++) { var a2 = i / 12 * Math.PI; p.push([Math.cos(a2) * 12.5, 2.5 + Math.sin(a2) * 4.5]); } wash(x, p, '#f6cf4a', 1, 3); wash(x, ell(-2, -1, 6, 3.4, 12), '#fbe38a', 0.8, 4); crayon(x, p, 1.2, '#b8861a', 0.85, 5, true); crayon(x, [[-7.5, -0.5], [-4.6, -3.8], [-1.6, -0.8], [1.4, -4], [4.4, -1], [7.6, -3.4]], 1.9, '#d23a2a', 0.95, 6); spot(x, 6.6, 3.2, 1.3, 1.1, '#5fa040'); spot(x, 8.4, 2.2, 1, 0.9, '#4f9034'); },
    star: function (x) { var p = [], i; for (i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 5.4 : 12.6; p.push([Math.cos(a) * r, Math.sin(a) * r + 0.8]); } wash(x, p, '#f7d24a', 1, 3); wash(x, p.map(function (q) { return [q[0] * 0.55 - 1, q[1] * 0.55 - 1]; }), '#fff0a8', 0.75, 4); crayon(x, p, 1.3, '#c8861a', 0.9, 5, true); },
    golf: function (x) { var i; wash(x, [[-12.6, 9], [-6, 5.4], [0, 4.8], [6, 5.4], [12.6, 9], [10.4, 11.6], [-10.4, 11.6]], '#6aaa4a', 1, 2); seg(x, [9.4, 6], [9.4, -12], 1, '#5a4a3a', 0.9, 3); wash(x, [[9.4, -12.4], [14.4, -10.4], [9.4, -8.2]], '#e04a3a', 1, 4); var b = ell(-1, -1.5, 8.2, 8.2, 18); wash(x, b, '#f6f4ee', 1, 5); for (i = 0; i < 14; i++) { var a = K.hash(i, 1, 33) * 6.28, rr = Math.sqrt(K.hash(i, 2, 33)) * 6.2; spot(x, -1 + Math.cos(a) * rr, -1.5 + Math.sin(a) * rr, 0.75, 0.75, '#bdb8ae'); } crayon(x, b, 1.1, '#7a7670', 0.85, 6, true); },
    donut: function (x) { var o = ell(0, 0.5, 11.5, 10.5, 22), fr = [], i; wash(x, o, '#d29a5a', 1, 2); for (i = 0; i < 22; i++) { var a = i / 22 * 6.2832, r = 9.6 + Math.sin(i * 2.7) * 1.1; fr.push([Math.cos(a) * r, Math.sin(a) * r * 0.92]); } wash(x, fr, '#f08aa8', 1, 3); var h = ell(0, 0.2, 3.8, 3.4, 12); wash(x, h, '#fbf3e6', 1, 4); crayon(x, h, 1, '#8a5a2a', 0.8, 5, true); crayon(x, o, 1.2, '#8a5a2a', 0.85, 6, true); var cols = ['#4a7ad8', '#f6e04a', '#ffffff', '#5fb04a', '#e04a4a']; for (i = 0; i < 12; i++) { var a2 = i / 12 * 6.2832 + K.hash(i, 1, 9), r2 = 5.4 + K.hash(i, 2, 9) * 3.4, cx = Math.cos(a2) * r2, cy = Math.sin(a2) * r2 * 0.92, an = K.hash(i, 3, 9) * 3; seg(x, [cx - Math.cos(an) * 1.1, cy - Math.sin(an) * 1.1], [cx + Math.cos(an) * 1.1, cy + Math.sin(an) * 1.1], 0.9, cols[i % 5], 1, 50 + i); } },
    pencil: function (x) { x.save(); x.rotate(-0.72); wash(x, [[-6, -3.2], [8.6, -3.2], [8.6, 3.2], [-6, 3.2]], '#f2c230', 1, 2); wash(x, [[-6, -1], [8.6, -1], [8.6, 1], [-6, 1]], '#e0a818', 0.6, 3); wash(x, [[8.6, -3.4], [11, -3.4], [11, 3.4], [8.6, 3.4]], '#b8bcc4', 1, 4); wash(x, [[11, -3.2], [13.4, -3], [14.2, 0], [13.4, 3], [11, 3.2]], '#f09aa0', 1, 5); wash(x, [[-6, -3.2], [-11.6, -0.8], [-11.6, 0.8], [-6, 3.2]], '#ecd0a2', 1, 6); wash(x, [[-10, -1.4], [-13, 0], [-10, 1.4]], '#3a3a44', 1, 7); crayon(x, [[-6, -3.2], [11, -3.2], [13.4, -3], [14.2, 0], [13.4, 3], [11, 3.2], [-6, 3.2], [-11.6, 0.8], [-13, 0], [-11.6, -0.8]], 1.1, '#6a4a10', 0.85, 8, true); x.restore(); },
    cat: function (x) { catHead(x, false); }
  };
  function mkStk(kind) {
    if (stkCache[kind]) return stkCache[kind];
    var N = STK_W * STK_Q, a = wc.canvas(N, N), x = a.getContext('2d'), i; x.scale(STK_Q, STK_Q); x.translate(STK_W / 2, STK_W / 2); (STK_ART[kind] || STK_ART.star)(x);
    // 白いふち（台紙から切りぬいた形）と、うすい影
    var b = wc.canvas(N, N), y = b.getContext('2d'), R = 2.3 * STK_Q; for (i = 0; i < 16; i++) { var an = i / 16 * 6.2832; y.drawImage(a, Math.cos(an) * R, Math.sin(an) * R); } y.drawImage(a, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#fffdf6'; y.fillRect(0, 0, N, N);
    var sh = wc.canvas(N, N), w = sh.getContext('2d'); w.drawImage(b, 0, 0); w.globalCompositeOperation = 'source-in'; w.fillStyle = '#4a3a2c'; w.fillRect(0, 0, N, N);
    var c = wc.canvas(N, N), z = c.getContext('2d'); z.globalAlpha = 0.2; z.drawImage(sh, 0.9 * STK_Q, 1.3 * STK_Q); z.globalAlpha = 0.28; for (i = 0; i < 8; i++) { var a2 = i / 8 * 6.2832; z.drawImage(sh, Math.cos(a2) * 0.45 * STK_Q, Math.sin(a2) * 0.45 * STK_Q); } z.globalAlpha = 1; z.drawImage(b, 0, 0); z.drawImage(a, 0, 0);
    return (stkCache[kind] = c);
  }
  S.stkArt = mkStk;
  // 夜番号 → シールの種類（'c'+番号 は猫）
  function stkKind(k) { if (typeof k === 'string' && k[0] === 'c') return 'cat'; var st = K.STAGES[(+k) - 1]; return st && st.stk ? st.stk : 'star'; }
  S.stkKind = stkKind;
  function putStk(ctx, kind, x, y, D, rot) { ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.drawImage(mkStk(kind), -D * 0.65, -D * 0.65, D * 1.3, D * 1.3); ctx.restore(); }
  S.putStk = putStk;
  // 点に貼ってあるシール: その夜より前にもらった分と、この夜に貼られた分
  function dotStk(sim) { var n = +sim.stage.id || 0, sv = K.save && K.save.stk, g = [], c = []; if (sv) { g = (sv.got || []).filter(function (q) { return q < n; }); c = (sv.cats || []).filter(function (q) { return q < n; }); } if (sim.stkOn) g.push(n); if (sim.catOn) c.push(n); return { g: g, c: c }; }
  // 点のまわりの貼り場所（角度・中心からの距離）。顔（まん中）にはかからない
  // シールは点のまわりに散らさず、点の左下に小さな束にして下げる
  var SLOT = [[150, 17], [138, 21], [162, 22], [146, 26], [128, 25], [158, 29], [140, 31], [170, 27], [132, 34], [152, 35], [164, 33]];
  var SLOTC = [[156, 24], [144, 29], [167, 31], [136, 30], [150, 33], [160, 37], [142, 37], [172, 35], [130, 36]];
  function slotXY(cat, i, sx, sy) { var L = cat ? SLOTC : SLOT, q = L[Math.min(i, L.length - 1)], a = q[0] * Math.PI / 180; return [Math.cos(a) * q[1] * (sx || 1), Math.sin(a) * q[1] * (sy || 1)]; }
  function drawDotStk(ctx, sim, x, y, sx, sy, al) {
    var d = dotStk(sim), i, p; if (!d.g.length && !d.c.length) return; ctx.save(); ctx.globalAlpha = al;
    var pk = S.stkPop > 0 ? 1 + 1.6 * K.smooth(S.stkPop) : 1;
    for (i = 0; i < d.c.length; i++) { p = slotXY(true, i, sx, sy); putStk(ctx, 'cat', x + p[0], y + p[1], 7 * (i === d.c.length - 1 ? pk : 1), (K.hash(i, 5, 81) - 0.5) * 0.8); }
    for (i = 0; i < d.g.length; i++) { p = slotXY(false, i, sx, sy); putStk(ctx, stkKind(d.g[i]), x + p[0], y + p[1], 8.6 * (i === d.g.length - 1 ? pk : 1), (K.hash(i, 4, 81) - 0.5) * 0.9); }
    ctx.restore();
  }
  // 飛んできて、ぺたっ（f: 0〜1）
  function drawFly(ctx, sim, from, f, kind, cat, slot, D) {
    if (!from || f <= 0 || f >= 1) return; var x0 = SXf(sim)(from.X), y0 = from.y, p = slotXY(cat, slot), x1 = C.NOW_X + p[0], y1 = sim.dotY + p[1], e = K.smooth(f), cx = (x0 + x1) / 2, cy = Math.max(64, Math.min(y0, y1) - 60 - Math.abs(x1 - x0) * 0.08), u = 1 - e, px = u * u * x0 + 2 * u * e * cx + e * e * x1, py = u * u * y0 + 2 * u * e * cy + e * e * y1, sc = K.lerp(2.8, 1, e) * (f > 0.86 ? 1 + 0.4 * Math.sin((f - 0.86) / 0.14 * Math.PI) : 1);
    // うしろに、えんぴつの点々（飛んできた道）
    ctx.save(); ctx.fillStyle = 'rgba(90,84,110,0.55)'; for (var k9 = 1; k9 <= 6; k9++) { var f9 = K.smooth(Math.max(0, f - k9 * 0.045)), u9 = 1 - f9; ctx.beginPath(); ctx.arc(u9 * u9 * x0 + 2 * u9 * f9 * cx + f9 * f9 * x1, u9 * u9 * y0 + 2 * u9 * f9 * cy + f9 * f9 * y1, 1.6 - k9 * 0.15, 0, 7); ctx.fill(); } ctx.restore();
    putStk(ctx, kind, px, py, D * sc * 1.3, (1 - e) * 6.5);
  }
  function drawStkFly(ctx, sim) {
    var d = dotStk(sim); if (sim.stkT > 0 && S.stkFrom) drawFly(ctx, sim, S.stkFrom, 1 - sim.stkT / ((K.Sim && K.Sim.STK_DELAY) || 0.75), sim.stage.stk, false, d.g.length, 11.4);
    if (sim.catT > 0 && S.catFrom) drawFly(ctx, sim, S.catFrom, 1 - sim.catT / ((K.Sim && K.Sim.CAT_DELAY) || 0.6), 'cat', true, d.c.length, 8.4);
  }
  // 点の顔（三夜に、クレヨンで描いてもらう）: 0 = まだない、0〜1 = 描いているところ、1 = ある
  function faceK(sim) { var n = +sim.stage.id || 0, fc = sim.stage.face; if (fc != null) { if (sim.faceS === 2) return 1; if (sim.faceS === 1) return Math.min(0.999, K.clamp((sim.stageT() - fc) / FACE_DUR, 0, 1)); return 0; } return n > 3 ? 1 : 0; }
  S.faceK = faceK;
  function mouthPts(cry) { var p = [], i; for (i = 0; i <= 10; i++) { var u = i / 10; p.push(cry ? [-2.2 + 4.4 * u, 3.6 + Math.sin(u * 12.6) * 0.7] : [-2.7 + 5.4 * u, 2.7 + Math.sin(u * Math.PI) * 2.3]); } return p; }
  function drawDotFace(ctx, sim, clock, k) {
    if (k <= 0) return; var b12 = Math.floor(clock * 12), J = function (i) { return (K.hash(i, b12, 77) - 0.5) * 0.45; }, vy = K.clamp((sim._vel || 0) / 320, -1, 1), lx = 0.7, ly = vy * 1.2, cry = S.dotCry > 0 && k >= 1, shy = !cry && S.dotShy > 0 && k >= 1, zz = sim.dark && k >= 1 && !cry;
    var e1 = K.clamp(k / 0.3, 0, 1), e2 = K.clamp((k - 0.32) / 0.24, 0, 1), mo = K.clamp((k - 0.58) / 0.34, 0, 1), INKF = '#1e1416', i;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = INKF; ctx.fillStyle = INKF;
    [[-3.4, e1, 0], [3.1, e2, 1]].forEach(function (q) {
      if (q[1] <= 0) return; var ex = q[0] + lx + J(q[2]), ey = -1.7 + ly + J(q[2] + 3), s = q[2] ? -1 : 1; ctx.globalAlpha = Math.min(1, q[1] * 1.6); ctx.lineWidth = 1.35;
      if (cry) { ctx.beginPath(); ctx.moveTo(ex - 1.4 * s, ey - 1.5); ctx.lineTo(ex + 1.2 * s, ey); ctx.lineTo(ex - 1.4 * s, ey + 1.5); ctx.stroke(); }
      else if (shy) { ctx.beginPath(); ctx.arc(ex, ey + 1, 1.6, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke(); }
      else if (zz) { ctx.beginPath(); ctx.moveTo(ex - 1.5, ey + 0.4); ctx.lineTo(ex + 1.5, ey + 0.4); ctx.stroke(); }
      else { ctx.beginPath(); ctx.ellipse(ex, ey, 1.2 * Math.min(1, q[1] * 1.4), 1.7 * Math.min(1, q[1] * 1.4), 0, 0, 7); ctx.fill(); if (q[1] >= 1) { ctx.fillStyle = 'rgba(255,240,230,0.9)'; ctx.beginPath(); ctx.arc(ex + 0.45, ey - 0.7, 0.42, 0, 7); ctx.fill(); ctx.fillStyle = INKF; } }
    });
    if (mo > 0) { var mp = mouthPts(cry), n = Math.max(1, Math.round(mo * 10)); ctx.globalAlpha = 1; ctx.lineWidth = 1.3; ctx.beginPath(); for (i = 0; i <= n; i++) { var px = mp[i][0] + lx * 0.6 + J(10 + i) * 0.5, py = mp[i][1] + ly * 0.7; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.stroke(); }
    // 照れ: ほっぺに、ピンクのクレヨンの斜線
    if (shy) { ctx.strokeStyle = '#ff9fb4'; ctx.lineWidth = 0.9; ctx.globalAlpha = Math.min(1, S.dotShy * 1.5); [-5.8, 5.4].forEach(function (cx0, j) { for (i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(cx0 - 1.4 + i * 1.3 + J(20 + i + j * 3) * 0.6, 2.4); ctx.lineTo(cx0 - 2.2 + i * 1.3, 4.0); ctx.stroke(); } }); }
    ctx.restore();
    // 落書きの涙（青いクレヨン）。点のそとまで流れる
    if (cry) { var tf = S.dotCry; ctx.save(); ctx.strokeStyle = '#4a8ad8'; ctx.fillStyle = '#7ab4ee'; ctx.lineCap = 'round'; ctx.lineWidth = 1.5; ctx.globalAlpha = Math.min(1, tf * 1.4); [-3.4, 3.1].forEach(function (ex, j) { var x0 = ex + lx, L = 4 + (1.6 - tf) * 7, dd = (j ? 1 : -1); ctx.beginPath(); ctx.moveTo(x0, 0.4); ctx.quadraticCurveTo(x0 + dd * 2.2, 0.4 + L * 0.5, x0 + dd * 3.2, 0.4 + L); ctx.stroke(); var dropY = 0.4 + L + ((clock * 3 + j * 0.5) % 1) * 6; ctx.beginPath(); ctx.ellipse(x0 + dd * 3.4, dropY, 1.1, 1.6, 0, 0, 7); ctx.fill(); }); ctx.restore(); }
  }
  // 三夜: 大きなクレヨンが降りてきて、線の先っぽに目と口を描く
  function drawFaceCrayon(ctx, sim, clock) {
    var fc = sim.stage.face; if (fc == null || sim.ending) return; var t = sim.stageT() - fc, D = FACE_DUR; if (t < -0.75 || t > D + 0.85) return;
    var k = t / D, tx = 0, ty = 0, lift = 0, b24 = Math.floor(clock * 24);
    if (t < 0) { lift = K.smooth(-t / 0.75); tx = -2.7; ty = -1.7; }
    else if (k < 0.3) { var a = k / 0.3 * 13; tx = -2.7 + Math.cos(a) * 0.9; ty = -1.7 + Math.sin(a) * 1.3; }
    else if (k < 0.56) { var a2 = (k - 0.3) / 0.26 * 13; tx = 3.8 + Math.cos(a2) * 0.9; ty = -1.7 + Math.sin(a2) * 1.3; }
    else if (k < 0.93) { var u = K.clamp((k - 0.58) / 0.34, 0, 1); tx = -2.3 + 5.4 * u; ty = 2.7 + Math.sin(u * Math.PI) * 2.3; }
    else if (t <= D) { tx = 2.9; ty = 2.6; lift = (k - 0.93) / 0.07 * 0.08; }
    else lift = K.smooth((t - D) / 0.85);
    var th = -2.0, dx = Math.cos(th), dy = Math.sin(th), up = lift * 420, px = C.NOW_X + tx + dx * up + (K.hash(b24, 1, 5) - 0.5) * (lift < 0.05 ? 0.8 : 0), py = sim.dotY + ty + dy * up, L = 340, W = 36, w2 = W / 2, sd = 100 + Math.floor(clock * 12) % 3;
    ctx.save();
    // 紙に落ちる影（高いほど、うすく大きい）
    ctx.globalAlpha = 0.16 * (1 - lift * 0.6); ctx.fillStyle = '#2a2030'; ctx.beginPath(); ctx.ellipse(px + 18 + lift * 50, py + 14 + lift * 36, 20 + lift * 36, 7 + lift * 12, -0.4, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    ctx.translate(px, py); ctx.rotate(th);
    // 先（すりへって丸い）・胴・紙の巻き。どれも手描きの線と水彩のぬり（1秒12コマで線がふるえる）
    var tip = [[0, -3.4], [3, -6], [34, -w2 + 1], [34, w2 - 1], [3, 6], [0, 3.4], [-1.6, 0]], bodyP = [[34, -w2], [L, -w2 + 1], [L + 3, 0], [L, w2 - 1], [34, w2]], wrap = [[78, -w2 - 1.2], [300, -w2 - 0.4], [300, w2 + 0.4], [78, w2 + 1.2]];
    wash(ctx, bodyP, '#2c2b3c', 1, sd); wash(ctx, tip, '#2c2b3c', 1, sd + 5); wash(ctx, wrap, '#e2d9c2', 1, sd + 9);
    wash(ctx, [[78, -w2 - 1.2], [92, -w2 - 1.1], [92, w2 + 1.1], [78, w2 + 1.2]], '#2c2b3c', 0.95, sd + 13); wash(ctx, [[286, -w2 - 0.5], [300, -w2 - 0.4], [300, w2 + 0.4], [286, w2 + 0.5]], '#2c2b3c', 0.95, sd + 17);
    for (var i = 0; i < 10; i++) crayon(ctx, [[38 + i * 3.4, -w2 + 4 + (i % 3) * 9], [70 + i * 1.6, -w2 + 6 + (i % 3) * 9]], 1.4, '#ffffff', 0.16, sd + 20 + i);
    for (i = 0; i < 9; i++) crayon(ctx, [[108 + i * 20, -w2 + 1], [102 + i * 20, w2 - 1]], 0.8, '#8a7a60', 0.4, sd + 40 + i);
    ctx.save(); ctx.translate(190, 0); ctx.rotate(Math.PI); text(ctx, K.T('くろ', 'BLACK'), 0, 1, K.lang === 'en' ? 15 : 20, { col: '#2c2b3c', font: F_HAND }); ctx.restore();
    crayon(ctx, tip, 1.8, '#14131c', 0.9, sd + 60, false); crayon(ctx, bodyP, 2, '#14131c', 0.9, sd + 70, false); crayon(ctx, wrap, 1.2, '#5a5040', 0.7, sd + 80, true);
    ctx.restore();
    // 描いている間: クレヨンのかす
    if (t > 0 && t < D && Math.random() < 0.4) S.parts.push({ X: sim.penX() + tx, y: sim.dotY + ty, vx: (Math.random() - 0.5) * 50, vy: 10 + Math.random() * 30, life: 0.5, L: 0.5, col: '#2c2b3c', kind: 'crumb', r: 0.7 + Math.random() * 0.8, g: 160, rot: Math.random() * 6, w: 3 });
  }
  // 隠れた猫ガリレオ: 雲・草・葉・波のうしろから、顔だけのぞいている（月の夜は、月にすわっている）
  function mkCover(kind) {
    if (catCache[kind]) return catCache[kind]; var c = wc.canvas(48 * STK_Q, 28 * STK_Q), x = c.getContext('2d'), i, p = []; x.scale(STK_Q, STK_Q); x.translate(24, 12);
    if (kind === 'cloud') { for (i = 0; i <= 20; i++) { var a = Math.PI + i / 20 * Math.PI; p.push([Math.cos(a) * 21, 6 + Math.sin(a) * (8 + 3 * Math.abs(Math.sin(i * 1.4)))]); } p.push([20, 10], [-20, 10]); wash(x, p, '#fbf8ef', 1, 3); crayon(x, p, 1.1, '#8a8fa8', 0.8, 4, true); }
    else if (kind === 'bush') { for (i = 0; i <= 18; i++) { var a3 = Math.PI + i / 18 * Math.PI; p.push([Math.cos(a3) * 20, 8 + Math.sin(a3) * (9 + 2.6 * Math.abs(Math.sin(i * 1.9)))]); } p.push([20, 12], [-20, 12]); wash(x, p, '#6fa04a', 1, 3); wash(x, ell(-6, 2, 6, 3, 10), '#8cbc5e', 0.8, 5); crayon(x, p, 1.1, '#3a5a24', 0.85, 4, true); for (i = 0; i < 5; i++) seg(x, [-14 + i * 7, 9], [-12 + i * 7, 4], 0.8, '#3a5a24', 0.6, 10 + i); }
    else if (kind === 'leaf') { [[-11, 4, -0.5], [0, 0, 0.1], [11, 4, 0.6], [-4, 7, -0.2], [6, 8, 0.3]].forEach(function (q, j) { x.save(); x.translate(q[0], q[1]); x.rotate(q[2]); var lf = [[-10, 0], [-4, -5], [5, -4.4], [10, 0], [4, 4.6], [-5, 4.4]]; wash(x, lf, j % 2 ? '#6aa64e' : '#4f8a3a', 1, 20 + j); crayon(x, lf, 1, '#2f5222', 0.8, 30 + j, true); seg(x, [-9, 0], [9, 0], 0.7, '#2f5222', 0.6, 40 + j); x.restore(); }); }
    else if (kind === 'wave') { p = [[-22, 12], [-20, 4], [-12, -2], [-2, -5], [8, -4], [15, 0], [17, 5], [12, 6], [9, 2], [4, 3], [6, 8], [12, 12]]; wash(x, p, '#4a86c8', 1, 3); crayon(x, p, 1.2, '#1f3f6a', 0.85, 4, true); crayon(x, [[-16, 3], [-8, -1.6], [2, -3.6], [10, -2.2], [15, 1]], 1.4, '#e8f2fa', 0.9, 5); }
    else if (kind === 'moon') { for (i = 0; i <= 18; i++) { var a4 = 0.2 + i / 18 * (Math.PI - 0.4); p.push([Math.cos(a4) * 18, -8 + Math.sin(a4) * 18]); } for (i = 18; i >= 0; i--) { var a5 = 0.5 + i / 18 * (Math.PI - 1.0); p.push([Math.cos(a5) * 16.4, -13 + Math.sin(a5) * 16.4]); } wash(x, p, '#f4d86a', 1, 3); crayon(x, p, 1.1, '#b8962a', 0.85, 4, true); }
    return (catCache[kind] = c);
  }
  function mkCatFace(blink) { var k = blink ? 'b' : 'o'; if (catCache[k]) return catCache[k]; var c = wc.canvas(32 * STK_Q, 32 * STK_Q), x = c.getContext('2d'); x.scale(STK_Q, STK_Q); x.translate(16, 16); catHead(x, blink); return (catCache[k] = c); }
  function drawCats(ctx, sim, clock) {
    var SX = SXf(sim), i, cats = sim.cats || []; for (i = 0; i < cats.length; i++) {
      var c = cats[i]; if (c.got) continue; var x = SX(c.X); if (x < -40 || x > C.W + 40) continue;
      var y = c.y, id = S.themeId, cover = id === 'moon' ? 'moon' : id === 'wave' ? 'wave' : id === 'forest' ? 'leaf' : y < 260 ? 'cloud' : 'bush', duck = c.marked ? K.clamp((sim.penX() - c.X) / 50, 0, 1) : 0, near = K.clamp(1 - (x - C.NOW_X) / 220, 0, 1) * (c.marked ? 0 : 1);
      var bob = Math.sin(clock * 2.2 + i) * 1.2 - near * 2.5, blink = (clock + i * 0.7) % 3.4 < 0.14, s = 0.72, hy = y - 8 + bob + duck * 16, sit = cover === 'moon';
      ctx.save();
      if (sit) { ctx.strokeStyle = '#c9762e'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + 5, y + 6); ctx.quadraticCurveTo(x + 14, y + 16 + Math.sin(clock * 2) * 3, x + 9, y + 22); ctx.stroke(); }
      if (sit || duck < 1) { ctx.save(); ctx.translate(x, sit ? y - 6 : hy); ctx.rotate(Math.sin(clock * 1.3 + i) * 0.06 + (sit ? 0 : -0.04)); ctx.drawImage(mkCatFace(blink), -16 * s, -16 * s, 32 * s, 32 * s); ctx.restore(); }
      var cv = mkCover(cover); ctx.drawImage(cv, x - 24 * 0.95, y + (sit ? -4 : 1) - 12 * 0.95, 48 * 0.95, 28 * 0.95);
      ctx.restore();
    }
  }
  // 十二夜: 道に貼ったシール。消しゴムは、これを消せない（消された紙の上にも残る）
  function drawRoadStk(ctx, sim, clock, part, er) {
    var L = sim.roadStk; if (!L || !L.length) return; var SX = SXf(sim), cam = sim.penX(), e = sim.eraser, i;
    for (i = 0; i < L.length; i++) {
      var s = L[i]; if (s.X > cam) break; var x = SX(s.X); if (x < -30 || x > C.W + 30) continue; var over = er != null && x < er + 70; if ((part === 'over') !== over) continue;
      var y = sim.trailAt(s.X); if (y == null) continue; var age = (cam - s.X) / C.SCROLL, pop = age < 0.3 ? 1 + 0.7 * (1 - age / 0.3) : 1, rub = e && e.stall > 0 && e.si - 1 === i;
      putStk(ctx, stkKind(s.k), x + (rub ? Math.sin(clock * 70) * 1.4 : 0), y - 12, 30 * pop, (K.hash(i, 3, 91) - 0.5) * 0.7);
    }
  }
  // 紙の束: 失敗して紙が巻き戻るたびに、一枚ずつ厚くなる（数は出さない）
  function drawStack(ctx, clock) {
    var n = (K.save && K.save.stats && K.save.stats.falls) || 0; if (S.stackN == null || S.stackN > n) { S.stackN = n; S.stackT0 = -9; } if (n > S.stackN) { S.stackN = n; S.stackT0 = clock; }
    var f = K.clamp((clock - (S.stackT0 || -9)) / 0.7, 0, 1), m = Math.min(n, 70), hgt = m <= 24 ? m * 1.15 : 27.6 + (m - 24) * 0.32, x0 = 890, w = 56, base = 535, i, yTop = base - hgt;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(70,55,30,0.16)'; ctx.beginPath(); ctx.ellipse(x0 + w / 2 + 4, base + 1, w * 0.62, 3.2, 0, 0, 7); ctx.fill();
    // 横から見た紙のふち（一枚ずつ、少しずれている）
    for (i = 0; i < m; i++) { var yy = base - (i + 1) * (hgt / Math.max(1, m)), o = (K.hash(i, 3, 17) - 0.5) * 3.2; ctx.fillStyle = i % 2 ? '#f3ecd8' : '#ece3cc'; ctx.fillRect(x0 + o, yy, w + 5, hgt / Math.max(1, m) + 0.4); ctx.strokeStyle = 'rgba(120,100,70,' + (0.3 + 0.25 * K.hash(i, 4, 17)) + ')'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(x0 + o, yy + 0.3); ctx.lineTo(x0 + o + w + 5, yy + 0.3 + (K.hash(i, 5, 17) - 0.5) * 0.8); ctx.stroke(); }
    // いちばん上の紙（いまの紙）。巻き戻ると、新しい一枚が上から落ちてくる
    var drop = (1 - K.smooth(f)) * 22, rot = (1 - f) * -0.12, yt = yTop - drop;
    ctx.translate(x0 + w / 2, yt); ctx.rotate(rot); ctx.globalAlpha = 0.35 + 0.65 * Math.min(1, f * 3 + (S.stackT0 < 0 ? 1 : 0));
    ctx.fillStyle = '#fbf6e8'; ctx.beginPath(); ctx.moveTo(-w / 2 - 1, 0); ctx.lineTo(w / 2 + 4, 0); ctx.lineTo(w / 2 + 10, -9); ctx.lineTo(-w / 2 + 6, -9.5); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(110,96,70,0.7)'; ctx.lineWidth = 0.9; ctx.stroke();
    ctx.strokeStyle = 'rgba(216,64,44,0.65)'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(-w / 2 + 6, -3.4); ctx.quadraticCurveTo(-6, -8, 4, -4.6); ctx.quadraticCurveTo(12, -2, w / 2 + 2, -6.6); ctx.stroke();
    ctx.restore();
  }
  // 十二夜の、消された紙の上の層（WebGL の消しあとより上に描く。シールは消えない）
  var ovCv = null, ovX = null, ovOn = false;
  S.hideOver = function () { if (ovOn && ovCv) { ovX.setTransform(1, 0, 0, 1, 0, 0); ovX.clearRect(0, 0, ovCv.width, ovCv.height); ovCv.style.display = 'none'; } ovOn = false; };
  function overStk(sim, clock, er, tf, rv) {
    var need = sim.roadStk && sim.roadStk.length && sim.eraser && sim.eraser.on && K.gl.ok && typeof document !== 'undefined'; if (!need) { S.hideOver(); return; }
    if (!ovCv) { var wr = document.getElementById('wrap'), u9 = document.getElementById('ui'); if (!wr) return; ovCv = document.createElement('canvas'); ovCv.id = 'cv3'; ovCv.style.cssText = 'position:absolute;left:0;top:0;width:960px;height:540px;pointer-events:none'; wr.insertBefore(ovCv, u9 && u9.parentNode === wr ? u9 : null); ovX = ovCv.getContext('2d'); }
    var W = Math.round(C.W * S.px), H = Math.round(C.H * S.px); if (ovCv.width !== W || ovCv.height !== H) { ovCv.width = W; ovCv.height = H; }
    ovCv.style.display = ''; ovOn = true; ovX.setTransform(1, 0, 0, 1, 0, 0); ovX.clearRect(0, 0, W, H); tf(ovX, S.px); ovX.globalAlpha = (1 - K.clamp(S.lid * 1.6, 0, 1)) * K.clamp(rv == null ? 1 : rv, 0, 1); drawRoadStk(ovX, sim, clock, 'over', er); ovX.globalAlpha = 1;
  }

  // ==== HUD ====
  var KAN =['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
  var NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
  function seal(ctx, x, y, s, str) { ctx.save(); ctx.translate(x, y); ctx.rotate(-0.03); ctx.fillStyle = '#c23a28'; ctx.beginPath(); ctx.moveTo(-s, -s + 1); ctx.lineTo(s - 1, -s); ctx.lineTo(s, s - 1); ctx.lineTo(-s + 1, s); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(255,240,220,0.85)'; ctx.lineWidth = 1.1; ctx.strokeRect(-s + 2.6, -s + 2.6, s * 2 - 5.2, s * 2 - 5.2); ctx.restore(); if (str.length > 1) { text(ctx, str[0], x, y - s * 0.42, s * 0.95, { col: '#fff3df', bold: true, font: F_UI }); text(ctx, str[1], x, y + s * 0.46, s * 0.95, { col: '#fff3df', bold: true, font: F_UI }); } else text(ctx, str, x, y + 0.5, s * 1.35, { col: '#fff3df', bold: true, font: F_UI }); }
  K.seal = seal; K.NUM = NUM;
  function scrap(ctx, x, y, w, h) { ctx.save(); ctx.fillStyle = 'rgba(90,70,40,0.16)'; ctx.beginPath(); ctx.rect(x + 2, y + 3, w, h); ctx.fill(); ctx.fillStyle = 'rgba(251,246,232,0.93)'; ctx.beginPath(); ctx.moveTo(x, y + 2); for (var i = 1; i <= 12; i++) ctx.lineTo(x + w * i / 12, y + (K.hash(i, 3, 2) - 0.5) * 3); for (i = 1; i <= 6; i++) ctx.lineTo(x + w + (K.hash(i, 5, 2) - 0.5) * 3, y + h * i / 6); for (i = 12; i >= 0; i--) ctx.lineTo(x + w * i / 12, y + h + (K.hash(i, 7, 2) - 0.5) * 4); ctx.closePath(); ctx.fill(); ctx.restore(); }
  // 「はっ！ ねてないよ！」: 起きた瞬間。大きく、はずむように
  function drawPop(ctx, s, t, a) {
    var en = K.lang === 'en', sz = en ? 34 : 40, k = 1 + 0.42 * Math.exp(-t * 6) * Math.cos(t * 24), hop = -Math.abs(Math.sin(t * 7.5)) * 13 * Math.exp(-t * 2.4), i, j, b12 = Math.floor(t * 12);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(372, 140 + hop); ctx.rotate(-0.05 + 0.05 * Math.sin(t * 10) * Math.exp(-t * 2.5)); ctx.scale(k, k);
    ctx.font = sz + 'px ' + F_HAND; var w = ctx.measureText(s).width, cx = -w / 2 + sz * 0.42, cy = -sz * 0.55;
    text(ctx, s, 0, 0, sz, { col: RED, alpha: a, halo: 10, haloCol: 'rgba(250,244,229,0.96)' });
    // びっくりの線（クレヨン）: 頭の上に、三本
    ctx.lineCap = 'round'; for (j = 0; j < 2; j++) { ctx.strokeStyle = j ? RED : 'rgba(250,244,229,0.95)'; ctx.lineWidth = j ? 3 : 8; for (i = 0; i < 3; i++) { var an = -2.35 + i * 0.78 + (K.hash(i, b12, 58) - 0.5) * 0.12, r0 = 7 + K.hash(i, b12, 57) * 2, r1 = r0 + (i === 1 ? 14 : 10); ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * r0, cy + Math.sin(an) * r0); ctx.lineTo(cx + Math.cos(an) * r1, cy + Math.sin(an) * r1); ctx.stroke(); } }
    ctx.restore();
  }
  // はなまる
  function hanamaru(ctx, x, y, r, a, grade) { if (a <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(2 - a, 2 - a); ctx.globalAlpha = a; if (grade > 2) { var gw = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.05); gw.addColorStop(0, 'rgba(255,214,110,0.55)'); gw.addColorStop(1, 'rgba(240,184,60,0.08)'); ctx.fillStyle = gw; ctx.beginPath(); ctx.arc(0, 0, r * 1.02, 0, 7); ctx.fill(); } ctx.strokeStyle = RED; ctx.lineWidth = r * 0.13; ctx.lineCap = 'round'; ctx.beginPath(); var i; for (i = 0; i <= 40; i++) { var t = i / 40 * 4.2 * Math.PI, rr = r * 0.12 + r * 0.5 * i / 40; if (i) ctx.lineTo(Math.cos(t) * rr, Math.sin(t) * rr); else ctx.moveTo(Math.cos(t) * rr, Math.sin(t) * rr); } ctx.stroke(); if (grade > 1) { if (grade > 2) { ctx.strokeStyle = '#c98a0c'; ctx.lineWidth = r * 0.16; } ctx.beginPath(); for (i = 0; i <= 60; i++) { var t2 = i / 60 * 6.2832, r2 = r * (0.82 + 0.17 * Math.abs(Math.sin(t2 * 3.5))); if (i) ctx.lineTo(Math.cos(t2) * r2, Math.sin(t2) * r2); else ctx.moveTo(Math.cos(t2) * r2, Math.sin(t2) * r2); } ctx.stroke(); } ctx.restore(); }
  S.hanamaru = hanamaru; S.hanaURL = function (g) { var c = wc.canvas(96, 96), x = c.getContext('2d'); x.scale(2, 2); if (g) hanamaru(x, 24, 24, 20, 1, g); else { x.strokeStyle = 'rgba(120,110,110,0.4)'; x.setLineDash([3, 4]); x.lineWidth = 1.6; x.beginPath(); x.arc(24, 24, 18, 0, 7); x.stroke(); } return c.toDataURL(); };
  S.bloom = mkBloom; S.star = mkStar; S.starURL = function (k) { return mkStar(k).toDataURL(); };
  function drawHud(ctx, sim, stage, clock, o) {
    var i, n = sim.stars.length, en = K.lang === 'en', hc = o.th.hudHalo || 'rgba(248,241,224,0.9)', tcol = o.th.hudCol || INK;
    if (K.Ch3fx && K.Ch3fx.ageRuler && K.Ch3fx.on && K.Ch3fx.on(sim)) K.Ch3fx.ageRuler(ctx, sim, clock);
    if (K.Loops && K.Loops.pops) K.Loops.pops(ctx, sim, S);
    // 灯の残りは、ここには出さない（ランタンの炎・紙を照らす輪・まぶたで見せる）
    // 一夜は、操作の案内だけから始める: 名前の札と光の列は、最初の光を拾ってから。進み帯は中ほどから
    var first9 = o.si === 0, prog9 = K.clamp(sim.penX() / sim.goalX, 0, 1), showStars = !first9 || sim.got > 0, showBar = !first9 || prog9 > 0.45;
    S.hudK = K.clamp((S.hudK || 0) + (first9 && sim.got === 0 ? -0.05 : 0.04), 0, 1);
    // 旅人（と、その上の吹き出し）が札の下に入る間は、札を薄くする
    var hr9 = S.hudRect, tx9 = sim.T ? SXf(sim)(sim.T.X) : -999, under9 = !!(hr9 && sim.T && tx9 > hr9[0] - 40 && tx9 < hr9[2] + 70 && sim.T.y - 150 < hr9[3]); S.hudDim = K.clamp((S.hudDim || 0) + (under9 ? 0.08 : -0.05), 0, 1);
    var ha = K.clamp((S.titleT - 3.3) / 0.5, 0, 1) * (first9 ? S.hudK : 1) * (1 - 0.68 * S.hudDim); if (ha > 0) { ctx.save(); ctx.globalAlpha = ha; var nmS = K.T(stage.name.ja, stage.name.en), whS = K.T(stage.when.ja, stage.when.en); ctx.font = '24px ' + F_HAND; var nw = ctx.measureText(nmS).width; ctx.font = '18px ' + F_HAND; var ww = ctx.measureText(whS).width, sw = Math.max(170, Math.max(nw, ww) + 76); var lph = K.live ? K.live.panelH : 0; scrap(ctx, 8, 6, sw, 66 + lph); S.hudRect = [6, 4, 12 + sw, 76 + lph]; var liH = (stage.ch || 1) >= 2 ? (stage.page || 1) - 1 : o.si; seal(ctx, 34, 37, 15, en ? String(liH + 1) : NUM[liH]); text(ctx, nmS, 60, 26, 24, { align: 'left', col: INK, alpha: ha }); text(ctx, whS, 60, 52, 18, { align: 'left', col: '#3b4668', alpha: ha }); if (K.live) K.live.drawPanel(ctx, 18, 80, sw - 4, ha, clock);
    ctx.restore(); }
    // 光
    var xr = C.W - 66, sp = n > 13 ? 14 : 18, sk = first9 ? K.clamp(S.hudK * 1.4, 0, 1) : 1; if (showStars || sk > 0) { ctx.save(); ctx.globalAlpha = sk; if (n > 18) { var bw = 170, bx = xr - bw, f = sim.got / n; ctx.strokeStyle = 'rgba(40,40,60,0.3)'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(bx, 19); ctx.quadraticCurveTo(bx + bw / 2, 22, bx + bw, 18); ctx.stroke(); var c2h = stage.ch === 2 && K.Ch2fx && K.Ch2fx.bubble; ctx.strokeStyle = c2h ? '#7fb2e0' : GOLD; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(bx, 19); ctx.quadraticCurveTo(bx + bw * f / 2, 21, bx + bw * f, 19 - f); ctx.stroke(); if (c2h) K.Ch2fx.bubble(ctx, bx - 13, 20, 10); else ctx.drawImage(mkStar('on', 1), bx - 24, 8, 24, 24); }
    else for (i = 0; i < n; i++) { var on = i < sim.got; ctx.save(); ctx.globalAlpha = sk * (on ? 1 : 0.62); ctx.translate(xr - (n - i) * sp + 10 + (K.hash(i, 3, 17) - 0.5) * 3, 19 + (K.hash(i, 4, 17) - 0.5) * 5); ctx.rotate((K.hash(i, 5, 17) - 0.5) * 0.5); var zs = 22 + K.hash(i, 6, 17) * 4; if (stage.ch === 2 && K.Ch2fx && K.Ch2fx.bubble) { if (on) K.Ch2fx.bubble(ctx, 0, 0, zs * 0.36); else { ctx.strokeStyle = 'rgba(90,110,150,0.5)'; ctx.lineWidth = 1.4; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(0, 0, zs * 0.3, 0, 7); ctx.stroke(); ctx.setLineDash([]); } } else ctx.drawImage(mkStar(on ? 'on' : 'off', i), -zs / 2, -zs / 2, zs, zs); ctx.restore(); } ctx.restore(); }
    // 進み
    var px0 = 300, px1 = 660, py = 524, g = sim.goalX, fT = K.clamp(sim.T.active ? sim.T.X / g : 0, 0, 1), fN = K.clamp(sim.penX() / g, 0, 1); S.barK = K.clamp((S.barK || 0) + (showBar ? 0.04 : -0.1), 0, 1); ctx.save(); ctx.globalAlpha = S.barK; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(250,244,229,0.9)'; ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(px0 - 4, py - 2); ctx.lineTo(px1 + 8, py - 2); ctx.stroke(); ctx.strokeStyle = 'rgba(34,48,92,0.34)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px0, py); ctx.lineTo(px1, py); ctx.stroke(); ctx.strokeStyle = RED; ctx.globalAlpha = 0.85 * S.barK; ctx.beginPath(); ctx.moveTo(px0, py); ctx.lineTo(K.lerp(px0, px1, fT), py); ctx.stroke(); ctx.globalAlpha = S.barK; (stage.check || []).forEach(function (t) { var x = K.lerp(px0, px1, t * C.SCROLL / g); ctx.fillStyle = sim.T.X >= t * C.SCROLL ? RED : 'rgba(34,48,92,0.5)'; ctx.beginPath(); ctx.moveTo(x, py - 9); ctx.lineTo(x + 7, py - 6); ctx.lineTo(x, py - 3); ctx.fill(); ctx.fillRect(x - 0.6, py - 9, 1.3, 9); }); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(K.lerp(px0, px1, fN), py, 3, 0, 7); ctx.fill(); ctx.fillStyle = '#31508f'; ctx.strokeStyle = '#fff5e2'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(K.lerp(px0, px1, fT), py, 5.5, 0, 7); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#4a2c22'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px1 + 2, py + 2); ctx.lineTo(px1 + 3, py - 15); ctx.stroke(); ctx.fillStyle = RED; ctx.beginPath(); ctx.moveTo(px1 + 3, py - 15); ctx.quadraticCurveTo(px1 + 9, py - 17, px1 + 15, py - 12); ctx.lineTo(px1 + 3, py - 8); ctx.closePath(); ctx.fill(); ctx.restore();
    // 文
    var l, lfs = en ? 24 : 26; for (i = 0; i < stage.lines.length; i++) { l = stage.lines[i]; var t = l[3] === 'z' ? sim.zt : l[3] === 'r' ? sim.tReal : sim.stageT(), lst = S.lineSt[i] || 0; if (l[3] === 'z' && sim.zt <= 0) continue; if (lst === 0 && t >= l[0]) { if (l[3] === 'r' ? t > l[1] + 6 : t > l[1] - 1.4) S.lineSt[i] = 2; else if (capFree()) { S.lineSt[i] = 1; S.capLine = { i: i, t0: l[3] === 'r' ? t : l[0] }; capStart(); } } if (lst === 1 || S.lineSt[i] === 1) { var e0 = S.capLine && S.capLine.i === i && S.capLine.t0 != null ? S.capLine.t0 : l[0], e1 = e0 + l[1] - l[0]; if (t > e1) { S.lineSt[i] = 2; if (S.capLine && S.capLine.i === i) S.capLine = null; continue; } if (!S.capLine || S.capLine.i !== i) continue; var a = K.clamp(Math.min(t - e0, e1 - t) / 0.5, 0, 1), ls = K.T(l[2].ja, l[2].en); capDraw(ctx, sim, ls, lfs, { col: tcol, alpha: a, halo: 7, haloCol: hc }); } }
    if (S.toast && !sim.dark) { var tt = S.toast.t, ta = K.clamp(Math.min(tt / 0.12, (2.2 - tt) / 0.5), 0, 1); if (S.toast.pop) drawPop(ctx, S.toast.s, tt, ta); else { var tfs = S.toast.big ? 34 : 22; ctx.font = tfs + 'px ' + F_HAND; var tw9 = ctx.measureText(S.toast.s).width; text(ctx, S.toast.s, capX(ctx, sim, tw9, 384), 100, tfs, { col: RED, alpha: ta, halo: 8, haloCol: 'rgba(250,244,229,0.95)' }); } }
    // 灯が消えている間: ミチの寝息と、短い手がかり（まぶたの上に）
    if (sim.dark && !sim.ending && sim.stage.ch === 2) { var zy2 = sim.T.y > 300 ? 132 : 438, br8 = Math.sin(clock * 5); text(ctx, K.T('はぁ、はぁ……', 'Huff, huff…'), 384, zy2 + br8 * 3, en ? 32 : 38, { col: '#c8341f', alpha: 0.9, rot: -0.04, halo: 8 }); text(ctx, K.T('シャボン玉に点を通して、息を ととのえて', 'Run the dot through a soap bubble to catch her breath'), 384, zy2 + 44, en ? 19 : 21, { col: '#3a3448', alpha: 0.95, halo: 7 }); }
    else if (sim.dark && !sim.ending) { var zy = sim.T.y > 300 ? 132 : 438, br9 = Math.sin(clock * 1.9); text(ctx, K.T('……すう', '...zzz'), 384, zy + br9 * 3, en ? 34 : 40, { col: '#f3e2b8', alpha: 0.9 + 0.08 * br9, rot: -0.04 }); text(ctx, K.T('光に点を通して、おこして', 'Run the dot through a light to wake her'), 384, zy + 44, en ? 19 : 21, { col: '#fff3d6', alpha: 0.95 }); }
    if (sim.aE + sim.aD > 0 && S.titleT > 3.9 && S.easyT < 3.6 && (S.easyT > 0 || capFree())) { if (S.easyT === 0) capStart(); S.easyT += 1 / 60; var es = K.t(sim.aE > 0 ? 'easier' : 'easierL'); ctx.font = '20px ' + F_HAND; text(ctx, es, capX(ctx, sim, ctx.measureText(es).width, 384), 100, 20, { col: RED, alpha: K.clamp(Math.min(S.easyT / 0.3, (3.6 - S.easyT) / 0.5), 0, 1) * 0.9, halo: 6, haloCol: hc }); }
    if (S.fact && S.fact.t < 1.6) { var ft = S.fact, fa = K.clamp(Math.min(ft.t / 0.25, (1.6 - ft.t) / 0.5), 0, 1); hanamaru(ctx, C.NOW_X - 58, Math.max(78, sim.dotY - 48), 19, fa * K.clamp(ft.t / 0.3, 0, 1), ft.tr.grade); }
    drawMemo(ctx, clock);
    if (stage.hint === 'updown' && sim.tReal < 14 && !o.moved) { var bob = Math.sin(clock * 4) * 20, hx = C.NOW_X + 62; ctx.save(); ctx.strokeStyle = RED; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(hx, sim.dotY - 26 + bob); ctx.lineTo(hx, sim.dotY + 26 + bob); ctx.moveTo(hx - 11, sim.dotY - 16 + bob); ctx.lineTo(hx, sim.dotY - 29 + bob); ctx.lineTo(hx + 11, sim.dotY - 16 + bob); ctx.moveTo(hx - 11, sim.dotY + 16 + bob); ctx.lineTo(hx, sim.dotY + 29 + bob); ctx.lineTo(hx + 11, sim.dotY + 16 + bob); ctx.stroke(); ctx.restore(); if (K.input && K.input.lastType && K.input.lastType !== 'mouse') drawFinger(ctx, hx + 46, sim.dotY + bob); else drawMouse(ctx, hx + 46, sim.dotY + bob); }
  }
  function drawFinger(ctx, x, y) { ctx.save(); ctx.translate(x + 4, y); ctx.scale(1.35, 1.35); ctx.strokeStyle = INK; ctx.fillStyle = 'rgba(255,252,242,0.95)'; ctx.lineWidth = 2.2; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-5, 4); ctx.lineTo(-5, -14); ctx.quadraticCurveTo(-5, -20, 0, -20); ctx.quadraticCurveTo(5, -20, 5, -14); ctx.lineTo(5, -2); ctx.quadraticCurveTo(15, -2, 15, 6); ctx.quadraticCurveTo(15, 20, 4, 22); ctx.quadraticCurveTo(-8, 22, -14, 8); ctx.quadraticCurveTo(-12, 1, -5, 8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
  function drawMouse(ctx, x, y) { ctx.save(); ctx.translate(x + 4, y); ctx.scale(1.35, 1.35); ctx.strokeStyle = INK; ctx.fillStyle = 'rgba(255,252,242,0.95)'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-11, -6); ctx.quadraticCurveTo(-11, -18, 0, -18); ctx.quadraticCurveTo(11, -18, 11, -6); ctx.lineTo(11, 7); ctx.quadraticCurveTo(11, 19, 0, 19); ctx.quadraticCurveTo(-11, 19, -11, 7); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, -3); ctx.moveTo(-11, -3); ctx.lineTo(11, -3); ctx.stroke(); ctx.restore(); }
  // 題（はじめの3秒）
  function drawTitleCard(ctx, stage, si, th) {
    var t = S.titleT; S.noTitle = si === 0; if (t > 3.9 || si === 0) return; var a = K.clamp(Math.min((t - 0.25) / 0.5, (3.9 - t) / 0.7), 0, 1); if (a <= 0) return; var en = K.lang === 'en', tc = th.hudCol || INK, hc = th.hudHalo || 'rgba(248,241,224,0.9)', cx = 838; ctx.save(); ctx.globalAlpha = a;
    // 夜の題は、右の白い紙の側（「いま」より先）に。旅人とは重ならない
    var c2 = (stage.ch || 1) >= 2, nP = ((K.chList && K.chList(stage.ch)) || K.CH2 || []).length || 6, liT = c2 ? (stage.page || 1) - 1 : si;
    if (c2) text(ctx, K.T('あと' + KAN[nP - liT] + 'ページ', (nP - liT) + (nP - liT === 1 ? ' page left' : ' pages left')), cx, 82, 22, { col: RED, alpha: a, halo: 7, haloCol: hc });
    else text(ctx, K.T('あと' + KAN[12 - si] + '夜', (12 - si) + (si === 11 ? ' night left' : ' nights left')), cx, 82, 22, { col: RED, alpha: a, halo: 7, haloCol: hc });
    if (en) { var ez = 56; ctx.font = ez + 'px ' + F_HAND; var ew = ctx.measureText(stage.name.en).width; if (ew > 230) ez = Math.floor(ez * 230 / ew); text(ctx, stage.name.en, cx, 214, ez, { col: tc, alpha: a, halo: 10, haloCol: hc }); var wz = 20; ctx.font = wz + 'px ' + F_HAND; var ww9 = ctx.measureText(stage.when.en).width; if (ww9 > 236) wz = Math.max(18, Math.floor(wz * 236 / ww9)); text(ctx, stage.when.en, cx, 262, wz, { col: tc, alpha: a, halo: 7, haloCol: hc }); seal(ctx, cx, 304, 17, String(si + 1)); }
    else { var s = stage.name.ja, sz = s.length > 4 ? 46 : 56; vtext(ctx, s, cx + 18, 230 - (s.length - 1) * sz * 0.53, sz, { col: tc, alpha: a, halo: 10, haloCol: hc }); vtext(ctx, stage.when.ja.replace(/　/g, ' '), cx - 46, 200 - Math.min(6, stage.when.ja.length) * 6, 19, { col: tc, alpha: a * 0.9, halo: 6, haloCol: hc }); ctx.globalAlpha = a; seal(ctx, cx + 18, 256 + (s.length - 1) * sz * 0.53 + 24, 17, NUM[liT]); }
    ctx.restore();
  }
  S.drawParts = function (ctx, sim) {
    var SX = SXf(sim), i, p; for (i = 0; i < S.parts.length; i++) {
      p = S.parts[i]; ctx.save(); ctx.globalAlpha = K.clamp(p.life * 1.6, 0, 1); ctx.fillStyle = p.col; var x = SX(p.X), r = p.r; ctx.translate(x, p.y);
      if (p.kind === 'leaf') { ctx.rotate(p.rot); ctx.scale(1, Math.abs(Math.cos(p.rot * 1.7)) * 0.8 + 0.2); ctx.fillRect(-r * 1.5, -r * 1.1, r * 3, r * 2.2); if (p.col === '#f2c443') glow(x, p.y, 9, '#ffd25a', 0.35 * Math.min(1, p.life)); }
      else if (p.kind === 'pstar') { ctx.rotate(p.rot); ctx.scale(Math.abs(Math.cos(p.rot * 1.9)) * 0.75 + 0.25, 1); var sr = r * 3.2, q8; ctx.beginPath(); for (q8 = 0; q8 < 10; q8++) { var aa = -Math.PI / 2 + q8 * Math.PI / 5, rr8 = q8 % 2 ? sr * 0.45 : sr; ctx.lineTo(Math.cos(aa) * rr8, Math.sin(aa) * rr8); } ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(150,92,10,0.7)'; ctx.lineWidth = 0.8; ctx.stroke(); if (p.col === '#f4c23c') glow(x, p.y, 10, '#ffd25a', 0.3 * Math.min(1, p.life)); }
      else if (p.kind === 'heart') { var hr = r * 2.6; ctx.beginPath(); ctx.moveTo(0, hr * 0.9); ctx.bezierCurveTo(-hr * 1.5, -hr * 0.2, -hr * 0.7, -hr * 1.3, 0, -hr * 0.4); ctx.bezierCurveTo(hr * 0.7, -hr * 1.3, hr * 1.5, -hr * 0.2, 0, hr * 0.9); ctx.fill(); }
      else if (p.kind === 'note') { ctx.rotate(p.rot * 0.4); ctx.beginPath(); ctx.ellipse(-2, 4, 3.4, 2.5, -0.4, 0, 7); ctx.fill(); ctx.fillRect(0.6, -9, 1.6, 13); ctx.beginPath(); ctx.moveTo(1, -9); ctx.quadraticCurveTo(8, -6, 6, 0); ctx.quadraticCurveTo(6, -4, 1, -5); ctx.fill(); }
      else if (p.kind === 'feather') { ctx.rotate(p.rot); ctx.beginPath(); ctx.ellipse(0, 0, r * 4, r * 1.2, 0, 0, 7); ctx.fill(); }
      else if (p.kind === 'puff') { ctx.globalAlpha *= 0.55; ctx.beginPath(); ctx.arc(0, 0, r * (1.6 + (0.7 - p.life)), 0, 7); ctx.fill(); }
      else if (p.kind === 'crumb') { ctx.rotate(p.rot); ctx.beginPath(); ctx.ellipse(0, 0, r * 2, r * 0.7, 0, 0, 7); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); }
      ctx.restore();
    }
  };

  function tear(ctx, x, clock) { if (x < -40) return; ctx.save(); if (x > C.NOW_X - 30) ctx.globalAlpha = K.clamp((C.NOW_X + 30 - x) / 60, 0, 1); var i, L = [], R = []; for (i = 0; i <= 45; i++) { var y = i * 12.2 - 4; L.push([x - 11 + (K.hash(i, 2, 61) - 0.5) * 11, y]); R.push([x + 9 + (K.hash(i, 4, 61) - 0.5) * 13, y]); } ctx.fillStyle = 'rgba(70,55,30,0.22)'; ctx.beginPath(); R.forEach(function (p, k) { if (k) ctx.lineTo(p[0] + 6, p[1] + 3); else ctx.moveTo(p[0] + 6, p[1] + 3); }); for (i = L.length - 1; i >= 0; i--) ctx.lineTo(L[i][0], L[i][1]); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fbf5e4'; ctx.beginPath(); R.forEach(function (p, k) { if (k) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); for (i = L.length - 1; i >= 0; i--) ctx.lineTo(L[i][0], L[i][1]); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(150,130,96,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); R.forEach(function (p, k) { if (k) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.stroke(); ctx.restore(); }
  // ===== 1 コマ描く =====
  // o: {stage, si, moved, noHud, theme, dim}
  S.draw = function (sim, clock, o) {
    o = o || {}; S.clean = !!o.clean; if ((o.stage || sim.stage).ch === 2) o.lampOff = true; var stage = o.stage || sim.stage, cam = sim.penX(), idR = themeAt(stage, cam + 40), idL = idR, split = 99999, i;
    if (stage.themes) { for (i = stage.themes.length - 1; i > 0; i--) { var bx = C.NOW_X + stage.themes[i][0] * C.SCROLL - cam; if (bx > -60 && bx < C.W + 60) { split = bx; idL = stage.themes[i - 1][1]; idR = stage.themes[i][1]; break; } } }
    S.themeId = themeAt(stage, cam - 120); var th = K.THEMES[S.themeId], thL = K.THEMES[idL]; K.needTheme(idL); K.needTheme(idR); S.spectral = !!th.spectral;
    var e = sim.ending, z = 1 + S.punch * 0.016, cx = C.NOW_X, cy = sim.dotY, T = sim.T;
    if (e && e.reason === 'void') { var et = e.t * 2 / e.dur, f = K.smooth(Math.min(1, et / 0.5)) * (1 - K.smooth((et - 1.15) / 0.4)); z = 1 + 1.5 * f; cx = C.NOW_X + T.X - cam; cy = T.y - 40; } else if (e && e.type === 'clear') { z = 1 + 0.12 * K.smooth(e.t / 1.2); cx = C.NOW_X + T.X - cam; cy = T.y - 30; } else if (e && e.reason === 'dark') { z = 1 + 0.35 * K.smooth(e.t / e.dur); cx = C.NOW_X + T.X - cam; cy = T.y - 30; }
    if (sim.v3 && K.V3 && e && cx !== C.NOW_X) { var pe9 = K.V3.p(sim, T.X, T.y, T.z); cx = pe9[0]; cy = pe9[1] - 34; }
    var sh = S.shake > 0 ? S.shake * 12 : 0, ox = (Math.random() - 0.5) * sh, oy = (Math.random() - 0.5) * sh; if (o.view) { z = o.view[2]; if (z > 1.001) { cx = (o.view[3] - z * o.view[0]) / (1 - z); cy = (o.view[4] - z * o.view[1]) / (1 - z); } else { cx = o.view[0]; cy = o.view[1]; } } S.view = [cx, cy, z];
    var boil = Math.floor(clock * 8);
    fx.setTransform(S.px, 0, 0, S.px, 0, 0); fx.clearRect(0, 0, C.W, C.H); gx.setTransform(1, 0, 0, 1, 0, 0); gx.globalCompositeOperation = 'source-over'; gx.globalAlpha = 1; gx.fillStyle = '#000'; gx.fillRect(0, 0, gw.width, gw.height); gx.globalCompositeOperation = 'lighter';
    var pan = o.pan || 0; S.viewO = [ox, oy, pan]; function tf(c, k) { c.setTransform(k * z, 0, 0, k * z, k * (cx - cx * z + ox + pan * z), k * (cy - cy * z + oy)); } tf(fx, S.px); tf(gx, GS);
    var ctx = fx, late9 = +(sim.stage.id) >= 7; if (sim.v3 && K.V3) K.V3.earth(ctx, sim, clock); layer(ctx, function (c) { if (th.behind) th.behind(c, sim, clock, SXf(sim), S); drawScenery(c, sim, stage, clock, 'back'); }, late9 ? function (c) { clearNear(c, sim, 0.55); } : null, late9 ? { alpha: 0.85, filter: 'saturate(70%)' } : null); layer(ctx, function (c) { if (K.Intrude) K.Intrude.draw(c, sim, stage, clock, 'back', S); }, null, { alpha: +(sim.stage.id) >= 7 ? 0.62 : 0.8, filter: +(sim.stage.id) >= 7 ? 'saturate(55%)' : 'saturate(80%)' }); drawPlants(ctx, sim, stage, clock, 'props'); drawBounds(ctx, sim, th, clock); drawWords(ctx, sim); drawZeno(ctx, sim, clock);
    var erS = K.gl.ok && sim.eraser && sim.eraser.on ? SXf(sim)(sim.eraser.X) - 104 : null;
    if (K.paperFx) K.paperFx.back(ctx, sim, clock, o);
    drawPlants(ctx, sim, stage, clock, 'buried'); if (sim.v3 && K.V3) { K.V3.back(ctx, sim, clock); K.V3.slabs(ctx, sim, clock, 'back'); K.V3.line(ctx, sim, th); } else drawLine(ctx, sim, th, stage); drawSup(ctx, sim, th, clock); drawPrints(ctx, sim, th); drawRoadStk(ctx, sim, clock, 'fg', erS); drawPlants(ctx, sim, stage, clock, 'flora'); drawFlags(ctx, sim, clock); drawGhostRun(ctx, sim, clock); drawMarks(ctx, sim, clock); drawGoal(ctx, sim, clock, th); drawScarfOnGround(ctx, sim); drawHaz(ctx, sim, stage, clock); if (K.Ch2fx) K.Ch2fx.line(ctx, sim, SXf(sim), clock); if (!sim.v3) drawGolds(ctx, sim, clock); if (K.Loops) K.Loops.draw(ctx, sim, clock, S); layer(ctx, function (c) { if (K.Intrude) K.Intrude.draw(c, sim, stage, clock, 'mid', S); }, function (c) { clearNear(c, sim); }); drawStains(ctx, sim, th); drawRings(ctx, sim, clock); drawTraces(ctx, sim, clock); drawStars(ctx, sim, th, clock); if (K.Bonus) K.Bonus.draw(ctx, sim, clock); drawCats(ctx, sim, clock); drawBirds(ctx, sim, clock); if (K.gapWarn) K.gapWarn.draw(ctx, sim, SXf(sim), clock);
    if (split < C.W + 40) tear(ctx, split, clock);
    drawFriend(ctx, sim, clock); drawBall(ctx, sim); if (K.Ch2fx) K.Ch2fx.behind(ctx, sim, SXf(sim), clock, null); if (K.Ch3fx) K.Ch3fx.behind(ctx, sim, SXf(sim), clock); if (K.SG) K.SG.back(ctx, sim, clock, S); drawTraveler(ctx, sim, clock, th); if (sim.v3 && K.V3) K.V3.slabs(ctx, sim, clock, 'front'); if (K.Juice) K.Juice.draw(ctx, sim, clock, S); if (K.Loops) K.Loops.front(ctx, sim, clock, S); if (K.SG) K.SG.front(ctx, sim, clock, S); if (K.Ch2fx) K.Ch2fx.front(ctx, sim, SXf(sim), clock); if (K.Ch3fx) K.Ch3fx.front(ctx, sim, SXf(sim), clock); layer(ctx, function (c) { if (th.front) th.front(c, sim, clock, SXf(sim), S); drawScenery(c, sim, stage, clock, 'front'); }, function (c) { roadBand(c, sim, 0.5); }); layer(ctx, function (c) { if (K.Intrude) K.Intrude.draw(c, sim, stage, clock, 'front', S); }, function (c) { clearNear(c, sim); }); drawWeather(ctx, th); fadeLeft(ctx, sim); drawEraser(ctx, sim, clock); drawNotes(ctx, sim, stage); drawGhost(ctx, sim); drawFlow(ctx, sim, clock); drawChasers(ctx, sim, clock); if (o.rew) { S.lid *= 0.86; S.blinkT = null; S.lampR = 1500; S.lampL = Math.max(S.lampL, sim.light); } if (!o.noHud) drawLids(ctx, sim, clock); drawNow(ctx, sim, clock); drawStkFly(ctx, sim); drawFaceCrayon(ctx, sim, clock); if (!o.noHud) drawAskHint(ctx, sim, clock); S.drawParts(ctx, sim); if (K.live && !o.noHud) K.live.drawPops(ctx, SXf(sim)); if (K.show) K.show.draw(ctx, sim, SXf(sim)); drawEdgeWarn(ctx, sim, clock); if (!o.noHud && !o.rew) drawLag(ctx, sim, clock);
    if (K.paperFx) K.paperFx.front(ctx, sim, clock, o);
    fx.setTransform(S.px, 0, 0, S.px, 0, 0); if (!o.noHud && !o.rew) { drawHud(fx, sim, stage, clock, { si: o.si || 0, moved: o.moved, th: th }); drawTitleCard(fx, stage, o.si || 0, th); } if (!o.noHud && !o.noStack) drawStack(fx, clock); if (o.over2d) o.over2d(fx);
    var sc9 = K.SCENERY[S.themeId], md = th.mood ? th.mood(sim) : sc9 && sc9.mood ? sc9.mood(sim) : null, tint = S.tint, tk = S.tintK; if (md && md[1] > tk) { tint = md[0]; tk = md[1]; }
    var anim = th.anim ? th.anim(sim, clock) : null, er = sim.eraser && sim.eraser.on ? SXf(sim)(sim.eraser.X) - 104 : -999;
    // 灯の輪: 旅人の灯りのまわりと、点のまわりだけ水彩が色づく。外は鉛筆の下絵へ戻る。炎のコマに合わせて段々にゆれる
    var lampA = null, lampB = null, lampF = null, lampC = null, lampN = null;
    if (!o.rew && !o.lampOff) { var fl9 = sim.dark ? 0 : [0, 1, 2, 1, 0, 2, 1, 2][Math.floor(clock * 10) % 8] - 1, lp = !T.active ? null : S.lant || [SXf(sim)(T.X), T.y - 34], dk9 = th.dark || 0, wk = K.clamp(1 - S.lampR / 760, 0, 1);
      lampA = lp ? [lp[0] - 4, lp[1] + 12, S.lampR * (1 + 0.022 * fl9), 1] : [C.NOW_X, sim.dotY, 0, 1]; lampB = [C.NOW_X, sim.dotY, 58 + 46 * S.lampL, sim.dark ? 0.7 : 1]; lampF = [0.05, 0.22, wk, 0]; lampC = [1.05 + 0.12 * dk9, 1.0 + 0.07 * dk9, 0.9 + 0.02 * dk9];
      // 夜の面: 灯りのまわりの紙が、あたたかく照らされる（灯が減ると小さく、消えるとなくなる）
      if (dk9 > 0.3 && S.lant && !sim.dark) { var rn = 104 * (0.45 + 0.55 * K.clamp(S.lampL, 0, 1)); lampN = [rn, 0.2 * dk9, 0.13 * dk9, 0.05 * dk9]; } }
    S.present({ hud: o.noHud ? null : S.hudRect, pan: pan, cam: cam, A: thL, B: idR !== idL ? K.THEMES[idR] : null, split: split, time: clock, boil: boil, view: S.view, erase: er, reveal: o.reveal == null ? S.reveal : o.reveal, rev: S.revC, sat: o.sat == null ? S.satNow : o.sat, vig: o.noHud ? null : 0.1 + 0.08 * (S.darkK || 0), lamp: lampA, lamp2: lampB, lampF: lampF, lampC: lampC, lampN: lampN, flash: S.hitFlash > 0 ? S.hitFlash * 0.5 : 0, flashC: [214, 60, 40], dark: o.dark || 0, darkC: o.darkC, tint: tint, tintK: tk, animA: anim, grid: 0.5, ground: function (x) { var X = cam + x - C.NOW_X, v = sim.trailAt(X); if (v == null) return null; if ((sim.gaps.length || sim.holes.length) && sim.isHole(X)) return -v; return v; }, sim: sim });
    overStk(sim, clock, erS, tf, o.reveal == null ? S.reveal : o.reveal);
  };
  // 一枚の紙に描いてから重ねる（post で消したり透かしたりする）
  var layCv = [], layN = 0;
  function layer(ctx, draw, post, o) { var i = layN++ % 3, c = layCv[i]; if (!c) c = layCv[i] = wc.canvas(fg.width, fg.height); if (c.width !== fg.width || c.height !== fg.height) { c.width = fg.width; c.height = fg.height; } var x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, c.width, c.height); x.setTransform(ctx.getTransform()); draw(x); if (post) { x.save(); x.globalCompositeOperation = 'destination-out'; post(x); x.restore(); } ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); if (o && o.alpha != null) ctx.globalAlpha = o.alpha; if (o && o.filter) ctx.filter = o.filter; ctx.drawImage(c, 0, 0); ctx.restore(); }
  // 道の上下 40px（道と旅人が見えるように、前の物を半分透かす）
  function roadBand(c, sim, k) { var cam = sim.penX(), X, x, top = [], bot = [], v; for (x = -20; x <= C.NOW_X; x += 12) { X = cam + x - C.NOW_X; v = sim.trailAt(X); if (v == null || v === Infinity) v = null; if (v != null) { top.push([x, v - 40 - 34]); bot.push([x, v + 40]); } } if (!top.length) return; c.globalAlpha = k; c.fillStyle = '#000'; c.beginPath(); c.moveTo(top[0][0], top[0][1]); top.forEach(function (q) { c.lineTo(q[0], q[1]); }); for (var i = bot.length - 1; i >= 0; i--) c.lineTo(bot[i][0], bot[i][1]); c.closePath(); c.fill(); }
  // 旅人と点のまわり（半径 200px）では、机の上の物を薄くする
  function clearNear(c, sim, k) { k = k || 1; var T = sim.T, pts = [[C.NOW_X, sim.dotY]]; if (T.active) pts.push([SXf(sim)(T.X), T.y - 40]); pts.forEach(function (q) { var g = c.createRadialGradient(q[0], q[1], 30, q[0], q[1], 200); g.addColorStop(0, 'rgba(0,0,0,' + 0.72 * k + ')'); g.addColorStop(0.55, 'rgba(0,0,0,' + 0.42 * k + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(q[0] - 200, q[1] - 200, 400, 400); }); }
  S.present = function (o) { o.fg = fg; o.glow = gw; if (K.gl.ok && K.gl.draw(o)) return; flat(o); };
  // 2D のときの灯の輪: 輪の外の過去に、紙の色を重ねて色を抜く（小さく描いて広げる）
  var poolCv, poolX;
  function flatPool(c, o) {
    var a = o.lamp; if (!a || a[3] < 0.5 || a[2] > 1100) return; if (!poolCv) { poolCv = wc.canvas(240, 135); poolX = poolCv.getContext('2d'); }
    var x = poolX, v = o.view, z = v[2], pan = o.pan || 0, k = K.clamp((1100 - a[2]) / 500, 0, 1), b8 = Math.floor((o.time || 0) * 8); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, 240, 135); x.fillStyle = wc.rgba(o.A.pal.paper, 0.74 * k); x.fillRect(0, 0, (o.nowX == null ? C.NOW_X : o.nowX) / 4 + 1, 135);
    x.globalCompositeOperation = 'destination-out';
    function hole(hx, hy, r, s) { if (r <= 0) return; var cx = (z * (hx - v[0] + pan) + v[0]) / 4, cy = (z * (hy - v[1]) + v[1]) / 4, rr = r * z / 4; [[1.14, 0.5], [1, 1]].forEach(function (q) { blobPath(x, cx, cy, rr * q[0], s, b8); x.globalAlpha = q[1]; x.fill(); }); }
    hole(a[0], a[1], a[2], 5); if (o.lamp2) hole(o.lamp2[0], o.lamp2[1], o.lamp2[2], 6);
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; c.drawImage(poolCv, 0, 0, C.W, C.H);
  }
  // WebGL2 が使えないとき: 2D だけで描く
  function flat(o) {
    var c = S.flatCtx; if (!c) return; var th = o.A, art = K.themeArt(th.id), P = th.pal, px = S.flatPx || 1, g, i; c.setTransform(px, 0, 0, px, 0, 0); c.globalAlpha = 1; if (th.id === 'blank') { c.fillStyle = P.paper; c.fillRect(0, 0, C.W, C.H); c.strokeStyle = 'rgba(120,160,205,0.2)'; c.lineWidth = 1; for (i = 0; i < 35; i++) { c.beginPath(); c.moveTo(i * 28, 0); c.lineTo(i * 28, C.H); c.moveTo(0, 20 + i * 28); c.lineTo(C.W, 20 + i * 28); c.stroke(); } c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(fg, 0, 0, c.canvas.width, c.canvas.height); return; } g = c.createLinearGradient(0, 0, 0, C.H); g.addColorStop(0, P.top); g.addColorStop(0.5, P.mid); g.addColorStop(1, P.bot); c.fillStyle = g; c.fillRect(0, 0, C.W, C.H);
    if (art && art.ready) art.layers.forEach(function (l, k) { var off = ((o.cam * [0.08, 0.22, 0.48][k]) % 1280 + 1280) % 1280; c.globalAlpha = [0.6, 0.8, 0.95][k]; c.drawImage(l, -off, 0, 1280, 540); c.drawImage(l, 1280 - off, 0, 1280, 540); }); c.globalAlpha = 1;
    if (o.ground) { c.beginPath(); c.moveTo(0, C.H); for (i = 0; i <= C.NOW_X; i += 4) { var v = o.ground(i); c.lineTo(i, v == null ? C.H + 10 : v); } c.lineTo(C.NOW_X, C.H); c.closePath(); g = c.createLinearGradient(0, 100, 0, C.H); g.addColorStop(0, P.g1); g.addColorStop(0.6, P.g2); g.addColorStop(1, P.g3); c.fillStyle = g; c.fill(); }
    c.fillStyle = P.paper; c.fillRect(C.NOW_X, 0, C.W - C.NOW_X, C.H); if (o.erase > -100) { c.fillRect(0, 0, o.erase, C.H); } flatPool(c, o); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(fg, 0, 0, c.canvas.width, c.canvas.height); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5; c.drawImage(gw, 0, 0, c.canvas.width, c.canvas.height); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; if (o.reveal != null && o.reveal < 1) { c.fillStyle = P.paper; c.globalAlpha = 1 - o.reveal; c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.globalAlpha = 1; }
  }
  S.begin2d = function () { fx.setTransform(S.px, 0, 0, S.px, 0, 0); fx.clearRect(0, 0, C.W, C.H); gx.setTransform(GS, 0, 0, GS, 0, 0); gx.globalCompositeOperation = 'source-over'; gx.globalAlpha = 1; gx.fillStyle = '#000'; gx.fillRect(0, 0, C.W, C.H); gx.globalCompositeOperation = 'lighter'; return fx; };
})(typeof window !== 'undefined' ? window : globalThis);
