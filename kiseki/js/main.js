// 全体の流れ: 起動 → OP（10秒）→ 十二夜 → 終章
(function (root) {
  'use strict';
  var K = root.K, C = K.C, ui = K.ui, I = K.input, Sc = K.Scene, A = K.actor, wc = K.wc;
  var wrap, cv, px = 1, clock = 0, last = 0, acc = 0, INK = '#22305c', RED = '#d8402c';
  var S = { screen: 'boot', si: 0, stage: null, sim: null, overlay: false, paused: false, bootT: 0, endT: 0, attract: null, lastY: 0, moved: false, ready: false, newbie: true, q: 0, ft: [], fails: {}, hold: 0, moveSum: 0, ghosts: {}, worlds: {}, rew: null };
  K.state = S;

  function resize() {
    var s = Math.min(innerWidth / C.W, innerHeight / C.H); S.scale = s; I.scale = s;
    wrap.style.transform = 'translate(' + (-C.W * s / 2) + 'px,' + (-C.H * s / 2) + 'px) scale(' + s + ')';
    px = Math.min([1.8, 1.4, 1.0, 0.8][S.q], s * (root.devicePixelRatio || 1)); px = Math.max(0.6, px); var w = Math.round(C.W * px), h = Math.round(C.H * px);
    if (K.gl.alive) K.gl.resize(w, h, [0.85, 0.75, 0.62, 0.5][S.q]); if (S.flatCv) { S.flatCv.width = w; S.flatCv.height = h; } Sc.flatPx = px;
    Sc.setSize(px); backdrop(s); S.redraw = true; watchRot();
  }
  // ---------- 窓いっぱい: 遊ぶ枠（960×540）のまわりに、同じ紙の地を窓のはしまで描き足す（黒い帯や空いた所・机の帯を出さない） ----------
  // 方眼は遊びの紙と同じ 28 の目（うすめ）。紙の色は遊びの紙に合わせた色
  var bgCv = null;
  function backdrop(s) {
    if (!bgCv) { bgCv = document.createElement('canvas'); bgCv.id = 'bg'; document.body.insertBefore(bgCv, document.body.firstChild); }
    var W = innerWidth, H = innerHeight, dpr = Math.min(2, root.devicePixelRatio || 1); bgCv.width = Math.round(W * dpr); bgCv.height = Math.round(H * dpr);
    var x = bgCv.getContext('2d'), fw = C.W * s, fh = C.H * s, fx = (W - fw) / 2, fy = (H - fh) / 2, r = wc.rng(9), i, X, Y, st = 28 * s;
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = '#f1eadb'; x.fillRect(0, 0, W, H);
    // 枠のふちを紙へなじませる（上下・左右に紙が続く時だけ）
    var eg = document.getElementById('edge'); if (!eg) { eg = document.createElement('div'); eg.id = 'edge'; wrap.insertBefore(eg, ui.el); }
    eg.className = (fh < H - 2 ? 'tb ' : '') + (fw < W - 2 ? 'lr' : '');
    if (fw >= W - 2 && fh >= H - 2) return;
    // ざらつき（紙の繊維）
    var n = Math.min(5000, Math.round(W * H / 260)); for (i = 0; i < n; i++) { x.fillStyle = 'rgba(' + (r() < 0.5 ? '120,100,70' : '255,255,250') + ',' + (0.035 + r() * 0.06).toFixed(3) + ')'; x.fillRect(r() * W, r() * H, 1 + r() * 1.6, 1 + r() * 1.6); }
    x.strokeStyle = 'rgba(120,160,205,0.16)'; x.lineWidth = 1;
    for (X = fx - Math.ceil(fx / st) * st; X < W; X += st) { x.beginPath(); x.moveTo(X + 0.5, 0); x.lineTo(X + 0.5, H); x.stroke(); }
    for (Y = fy + 20 * s - Math.ceil((fy + 20 * s) / st) * st; Y < H; Y += st) { x.beginPath(); x.moveTo(0, Y + 0.5); x.lineTo(W, Y + 0.5); x.stroke(); }
    x.strokeStyle = 'rgba(120,160,205,0.2)'; st *= 5;
    for (X = fx - Math.ceil(fx / st) * st; X < W; X += st) { x.beginPath(); x.moveTo(X + 0.5, 0); x.lineTo(X + 0.5, H); x.stroke(); }
    for (Y = fy + 20 * s - Math.ceil((fy + 20 * s) / st) * st; Y < H; Y += st) { x.beginPath(); x.moveTo(0, Y + 0.5); x.lineTo(W, Y + 0.5); x.stroke(); }
  }
  // ---------- 触る画面の縦向き: 遊びを止めて「横にしてね」を出す（音も止める） ----------
  var rotMQ = root.matchMedia ? root.matchMedia('(orientation: portrait) and (pointer: coarse)') : null;
  function watchRot() { var on = !!(rotMQ && rotMQ.matches); if (on === !!S.rot) return; S.rot = on; K.PF.hold('rot', on); }
  // ---------- つなぎ: 前の画面を一枚写して、0.8 秒で薄くする（下では紙のにじみが広がる）。明るさは行き過ぎずに変わる ----------
  var veil = null, veilT = 0, veilDur = 0;
  function veilEl() { if (!veil) { veil = document.createElement('canvas'); veil.id = 'veil'; wrap.insertBefore(veil, ui.el); } return veil; }
  function snapVeil(dur) {
    var v = veilEl(), src = K.gl.ok ? K.gl.cv : S.flatCv; if (!src || !src.width) return colorVeil('#efe6d3', dur);
    try { v.width = src.width; v.height = src.height; v.getContext('2d').drawImage(src, 0, 0); } catch (e) { return colorVeil('#efe6d3', dur); }
    v.style.opacity = 1; v.style.display = 'block'; veilT = 0; veilDur = dur || 0.8;
  }
  function colorVeil(col, dur) { var v = veilEl(), x; v.width = 96; v.height = 54; x = v.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, 96, 54); v.style.opacity = 1; v.style.display = 'block'; veilT = 0; veilDur = dur || 0.9; }
  function stepVeil(dt) { if (!veil || !veilDur) return; veilT += dt; var f = K.clamp(veilT / veilDur, 0, 1), a = 1 - f * f * (3 - 2 * f); veil.style.opacity = a.toFixed(3); if (f >= 1) { veil.style.display = 'none'; veilDur = 0; } }
  // 画面を変える: 次のこまで今の絵を描き終えてから写し、つないで変える
  function go(fn) { S.pend = fn; }
  // 遅い機械では、画面の細かさを自動で下げる
  function watchSpeed(dt) { if (S.q >= 3 || S.screen !== 'play' || S.paused || S.overlay || S.noWatch) return; S.ft.push(dt); if (S.ft.length >= 90) { var a = S.ft.slice().sort(function (x, y) { return x - y; }), m = a[45]; S.ft = []; if (m > 0.0235) { S.q++; resize(); } } }
  // マウスはとらえない（前の版の呼び出しが残っていても何もしない）
  K.tryLock = function () { };
  function body(menu) { document.body.className = menu ? 'menu' : ''; I.playing = !menu && (S.screen === 'play' || S.screen === 'finale' || S.screen === 'aed' || S.screen === 'ch3end') && !S.paused && !S.overlay; I.unlock(); }
  function themesOf(st) { return st.themes ? st.themes.map(function (a) { return a[1]; }) : [st.theme]; }

  // ---------- 題名 ----------
  var AT = [1, 8, 3, 10, 4, 2];
  function startAttract() { if (!S.attract) { S.attract = { sim: null, bot: null, n: 0 }; nextAttract(); } }
  function nextAttract() {
    var a = S.attract, ai = AT[a.n++ % AT.length], st = K.STAGES[ai]; a.stage = st; a.sim = new K.Sim(st, { scarf: ai >= 6, lang: K.lang }); a.bot = K.makeBot({}); K.needTheme(st.theme); K.prepTheme(K.STAGES[AT[a.n % AT.length]].theme); Sc.reset(); Sc.reveal = 0; Sc.revC = [C.NOW_X, 300]; K.audio.setTheme(st.theme);
    for (var i = 0; i < 120 * 4; i++) a.sim.step(a.bot(a.sim)); a.t = 0;
  }
  // 題名の十二の語の札: 日本語は一段、英語は二段（menuTop はその下から）
  function msgRows() { return K.lang === 'en' ? 2 : 1; }
  function title() {
    S.screen = 'title'; S.overlay = false; S.paused = false; body(true); K.audio.quiet(); K.audio.mood = 0.1; K.audio.boss = false; sceneA('title'); S.rew = null; S.attract = null; startAttract();
    ui.title({ canCont: K.save.unlocked > 1 && (!K.save.ch1 || (K.save.unlocked > (K.CH1N || 12) && !K.save.ch2)), n: K.save.ch1 ? 12 : K.save.unlocked - 1, top: msgRows() > 1 ? 304 : 276,
      onCont: function () { var i = Math.min(K.save.unlocked, K.STAGES.length) - 1; go(function () { if (!K.save.op && i >= 1) startOp(false, function () { play(i); }); else play(i); }); },
      onStart: function () { go(function () { play(0, { intro: !K.save.op && !K.save.ch1 }); }); }, onStages: select, onSettings: function () { settings(title); } });
  }
  function musicTitle() { var M = K.music; if (!M || typeof M.play !== 'function') return false; try { if (M.playing && M.playing('title')) return true; return K.save.ch1 && M.play('title', { loop: true, fade: 1.2, from: 7.3 }) === true; } catch (e) { return false; } }
  function musicOff(sec) { var M = K.music; if (M && M.stop) { try { M.stop(sec == null ? 0.8 : sec); } catch (e) { } } }
  function sceneA(n) { if (n === 'title' && musicTitle()) { if (K.audio.scene) K.audio.scene(null); return; } if (n !== 'title') musicOff(); if (K.audio.scene) K.audio.scene(n); }
  // OP（約51秒、押せば飛ばせる）。はじめての人は一夜のあとに見る。then: 終わったら（なければ一夜へ）
  function startOp(fromBoot, then) { K.audio.init(); S.screen = 'op'; S.overlay = false; body(true); ui.clear(); K.audio.quiet(); sceneA(null); K.save.op = true; K.store(); K.OP.start(function () { colorVeil('#f6efdd', 0.9); if (then) then(); else play(0); }, { fromBoot: fromBoot === true }); }
  function select() { S.screen = 'select'; body(true); K.audio.quiet(); startAttract(); if (S.selCh == null) S.selCh = K.CH3 && K.save.unlocked > (K.CH12N || 19) ? 3 : K.save.unlocked > (K.CH1N || 12) ? 2 : 1; ui.select({ unlocked: K.save.unlocked, ch: S.selCh, onCh: function (c) { S.selCh = c; select(); }, onPick: function (i) { go(function () { play(i); }); }, onBack: title, onOp: K.save.op || K.save.unlocked > 1 ? function () { go(function () { startOp(false, title); }); } : null }); }
  function settings(back) { body(true); ui.settings({ onBack: back, onReset: function () { title(); } }); S.screen = 'settings'; }

  // ---------- 遊び ----------
  function play(i, o) {
    o = o || {}; K.audio.init(); musicOff(0.6); S.si = i; S.stage = K.STAGES[i]; var st = S.stage, th = themesOf(st); S.screen = 'play'; S.overlay = false; S.paused = false; S.moved = false; acc = 0; S.attract = null; S.ft = [];
    K.needTheme(th[0]); th.slice(1, 3).forEach(K.prepTheme); var nx = K.STAGES[i + 1]; K.trimThemes(th.concat(nx ? [themesOf(nx)[0]] : [])); if (th.length < 2 && nx) setTimeout(function () { K.prepTheme(themesOf(nx)[0]); }, 4000);
    var f = S.fails[i] || { e: 0, d: 0 }, as = { aE: f.e, aD: st.boss ? f.d : Math.max(0, f.d - 1) };
    // 赤い襟巻きは六夜の道でひろう（一夜〜五夜は巻いていない。七夜からは巻いている）。十二夜は、もらったシールを道に貼る
    S.sim = o.snap ? K.Sim.restore(st, o.snap, as) : new K.Sim(st, { scarf: i >= 6, recordFirst: !!st.first && !K.save.first, aE: as.aE, aD: as.aD, lang: K.lang, start: true, stk: st.boss ? K.stkList() : 0, drafts: st.drafts ? (K.save.stats.rewinds || 0) : null });
    // 点の行き先は いまのマウスの高さ（巻き戻した時は、しおりの時のマウスの高さが残っていて、マウスを動かすまで点が そこへ向かっていた。三章は、はじめからでも）
    S.holdY = null; if (o.snap || st.ch === 3) { S.sim.target = I.lastType === 'mouse' && I.absY != null ? I.absY : S.sim.dotY; if (o.snap) S.holdY = S.sim.target; }
    S.hold = o.snap ? 0.4 : 0; S.moveSum = 0; S.mOff = 0; S.rew = null; if (!o.back) { S.rwN = 0; S.rwWhy = {}; } if (K.live) K.live.rw = S.rwN || 0; K.audio.boss = !!st.boss; sceneA('stage'); S.friends = null; var bt = K.save.best[st.id]; Sc.ghostTr = bt && bt.tr ? bt.tr : null;
    Sc.reset(); Sc.ghostRun = S.ghosts[st.id] || null; Sc.reveal = o.back ? 1 : 0; Sc.revC = [C.NOW_X, S.sim.dotY]; if (o.back) Sc.titleT = 9; if (o.snap) { Sc.titleT = 9; S.sim.cps.forEach(function (c) { if (c.done) Sc.flags.push({ X: c.X, t: 1 }); }); } Sc.showNow = i < 2; S.lastY = S.sim.dotY; I.acc = 0; K.save.stats.plays++; K.store();
    ui.hud({ onPause: pause }); body(false); K.tryLock(); S.playStart = clock; K.audio.setTheme(Sc.themeAt(st, S.sim.penX())); K.audio.mood = st.boss ? 1 : 0.2; K.audio.starN = 0;
    // はじめての一夜: OP の二つの文字だけを、遊びの冒頭に書く（夜の題は、そのあとに出す）
    S.intro = o.intro && i === 0 ? { t: 0 } : null; if (S.intro) Sc.titleT = -INTRO_T;
    K.PF.level('started', i + 1);
  }
  // ---------- はじめての一夜の冒頭の文字（OP の文字と同じ二つ） ----------
  var INTRO_T = 6.6;
  function drawIntro(x) {
    var it = S.intro; if (!it || it.t > INTRO_T + 0.2) return; var SAY = K.OP && K.OP.SAY, en = K.lang === 'en' ? 1 : 0; if (!SAY) return;
    var a = SAY.girl, b = SAY.two, out = K.clamp((INTRO_T - it.t) / 0.6, 0, 1), sz = en ? 30 : 32;
    writeLine(x, a[0][en], 480, 92, sz, 0.35, it.t, out); writeLine(x, a[1][en], 480, 136, sz, 0.35 + a[0][en].length / 15 + 0.15, it.t, out);
    writeLine(x, b[0][en], 480, 196, sz + 2, 3.3, it.t, out, '#b9301f');
  }
  // 一文字ずつ書かれていく字（op.js の書き方と同じ速さ: 一秒に 15 字）
  function writeLine(x, s, cx, cy, size, t0, t, alpha, col) {
    if (t < t0 || alpha <= 0) return; x.save(); x.font = size + 'px ' + K.FONT.hand; x.textBaseline = 'middle'; x.textAlign = 'left'; var w = x.measureText(s).width, x0 = cx - w / 2, n = (t - t0) * 15, k = Math.floor(n);
    x.lineJoin = 'round'; x.lineWidth = 8; x.strokeStyle = 'rgba(248,241,224,0.92)'; x.fillStyle = col || INK; x.globalAlpha = alpha;
    var pre = s.slice(0, Math.min(s.length, k)); x.strokeText(pre, x0, cy); x.fillText(pre, x0, cy);
    if (k < s.length) { var p = x0 + x.measureText(pre).width, f = n - k; x.globalAlpha = alpha * f; x.strokeText(s[k], p, cy + (1 - f) * 3); x.fillText(s[k], p, cy + (1 - f) * 3); }
    x.restore();
  }
  // 一回だけの書き込み（とまった？／どこ いってたの／なんで、しずかに するの）。見せたら保存して、二度と出さない
  function onceSay(k, delay) { K.save.once = K.save.once || {}; if (K.save.once[k]) return; K.save.once[k] = 1; K.store(); var a = K.X.once[k]; S.onceQ = S.onceQ || []; S.onceQ.push({ s: { ja: a[0], en: a[1] }, t: delay || 0 }); }
  K.onMute = function () { K.save.once = K.save.once || {}; if (!K.save.once.mute) { K.save.once.mutePend = 1; K.store(); } };
  function stepOnce(dt) { if (S.screen !== 'play' || S.rew || S.overlay) return; if (K.save.once && K.save.once.mutePend && !K.save.once.mute) { delete K.save.once.mutePend; onceSay('mute', 0.9); } var q = S.onceQ; if (!q || !q.length) return; q[0].t -= dt; if (q[0].t <= 0) { var m = q.shift(); Sc.say(m.s, 3.4, '', '', true); if (K.audio.ev) K.audio.ev({ type: 'memo', X: 0, y: 0, a: { text: m.s, dur: 3.4 } }, S.sim); } }
  // byPf: 配信先が止めた（広告・タブ・縦向き）。その時は「とまった？」を言わない
  function pause(byPf) { if (S.screen !== 'play' || S.overlay) return; if (byPf === true) S.pfAway = true; if (!S.paused) K.PF.level('paused', S.si + 1); S.paused = true; body(true); K.audio.quiet(); if (!document.hidden && !S.away && !S.pfAway) onceSay('pause', 1.1); ui.pause({ onResume: resume, onFlag: S.sim.snap ? function () { again(S.sim.snap); } : null, onRetry: function () { again(null); }, onSkip: skipOk() ? skipPage : null, onStages: function () { S.paused = false; go(select); }, onSettings: function () { settings(function () { S.screen = 'play'; pause(); }); } }); }
  // 同じページで 5 回つまずいたら、一時停止の画面から「あとまわし」にできる（つぎのページへ。物語の山のページ＝十二夜・AED・26 は とばせない）
  function skipOk() { var st = S.stage, fl = S.fails[S.si], n = fl ? (fl.e || 0) + (fl.d || 0) : 0; return n >= 5 && !st.boss && !st.aed && !st.mom && S.si + 1 < K.STAGES.length && !(K.TRIAL && !K.CH3 && S.si + 1 >= (K.CH12N || 19)); }
  function skipPage() { var i = S.si; S.paused = false; K.save.skipped = K.save.skipped || {}; K.save.skipped[S.stage.id] = 1; if (K.save.unlocked < i + 2) K.save.unlocked = Math.min(K.STAGES.length, i + 2); K.store(); go(function () { play(i + 1); }); }
  function resume() { if (K.PF.frozen()) return; if (S.sim && S.sim.sp && S.sim.calm && S.screen === 'play') { var pX = S.sim.penX(); S.sim.calm.push([pX - 4, pX + 0.7 * K.C.SCROLL]); } S.paused = false; S.pfAway = false; K.PF.level('resumed', S.si + 1); ui.hud({ onPause: pause }); body(false); K.tryLock(); last = performance.now(); }
  function again(snap, back) { S.paused = false; K.save.stats.retries++; K.store(); if (back) play(S.si, { snap: snap, back: back }); else go(function () { play(S.si, { snap: snap, back: back }); }); }

  // 二章: ドクンを受け付けるか（遊んでいる最中だけ）
  function beatable() { var s = S.sim; return !!(s && (s.beatOn || s.v3 || s.momBeatOn) && !S.paused && !S.overlay && !S.rew && !s.ending && !s.over); }
  function finishStage() {
    var sim = S.sim, st = S.stage, ov = sim.over, i = S.si; S.overlay = true; K.audio.quiet();
    if (st.first && sim.first && !K.save.first) K.save.first = sim.first;
    if (sim.scarf === 'worn') K.save.scarf = true; K.save.traced = K.save.traced || {}; sim.traces.forEach(function (t) { if (t.st === 2) K.save.traced[t.id] = Math.max(K.save.traced[t.id] || 0, t.grade); });
    if (ov.type === 'clear') {
      S.fails[i] = null; var n = st.stars.length, rating = 1 + (sim.got >= Math.ceil(n * 0.75) ? 1 : 0) + (sim.traced >= sim.traces.length ? 1 : 0), b = K.save.best[st.id], tr = K.album.sample(sim, 150), li = sim.stars.filter(function (s) { return s.taken; }).map(function (s) { return [+(s.X / sim.goalX).toFixed(3), Math.round(s.y)]; });
      K.save.raw = K.save.raw || {}; if (!K.save.raw[st.id]) K.save.raw[st.id] = rawLine(sim);
      var gd = K.grade ? K.grade(sim, st, S.rwN || 0, S.rwWhy) : null; var gm = (sim.golds || []).map(function (X) { return +(X / sim.goalX).toFixed(3); }), gold = sim.got >= n && !(S.rwN || 0) && !(sim.hits || 0) && !(sim.obsHits || 0), wl = S.worlds[st.id] || []; S.worlds[st.id] = [];
      K.save.best[st.id] = { r: Math.max(rating, b ? b.r : 0), tr: tr, li: li, gm: gm, gold: !!(gold || (b && b.gold)), got: Math.max(sim.got, b ? b.got || 0 : 0), n: n, pt: Math.max(gd ? gd.total : 0, b ? b.pt || 0 : 0), go: goBest(b && b.go, sim.run) }; K.save.stats.yes = (K.save.stats.yes || 0) + sim.yes; S.ghosts[st.id] = null; if (K.save.unlocked < i + 2) K.save.unlocked = Math.min(K.STAGES.length, i + 2); K.store();
      K.PF.level('completed', i + 1);
      if (st.boss) { return finale(); }
      if (st.aed) { K.save.best[st.id].seen = 1; K.store(); return aedScene(); }
      if (ov.reason === 'overtake') { K.save.best[st.id].seen = 1; K.store(); return ch3Scene(sim); }
      var art = K.themeArt(st.theme), first = !(b && b.seen); K.save.best[st.id].seen = 1; K.store(); sceneA('clear'); body(true); ui.clearCard({ stage: st, si: i, first: first, run: sim.run, runBest: b && b.go ? b.go : null, next: K.STAGES[i + 1], theme: st.theme, art: art ? art.layers : null, trail: tr, lights: li, golds: gm, worlds: wl, goldNow: gold, goldHad: !!(b && b.gold), rwN: S.rwN || 0, gotN: sim.got, starN: n, hitN: (sim.hits || 0) + (sim.obsHits || 0), rating: rating, grade: gd, best: b ? b.pt || 0 : 0, traced: sim.traced, traces: sim.traces,
        onAgain: function () { breakAd('retry', function () { play(i); }); }, onStages: function () { breakAd('menu', select); },
        // はじめての人は、一夜のあとに OP を見てから二夜へ（OP の前には広告を頼まない）
        onNext: function () { if (!K.save.op) go(function () { startOp(false, function () { play(i + 1); }); }); else breakAd('next_night', function () { play(i + 1); }); } });
    } else {
      var fl = S.fails[i] || { e: 0, d: 0 }; if (ov.reason === 'erased') fl.e++; else fl.d++; S.fails[i] = fl; K.save.stats.falls++;
      K.save.fp = K.save.fp || {}; var fpa = K.save.fp[st.id] || (K.save.fp[st.id] = []); if (fpa.length < 30) fpa.push([Math.round(sim.T.X / K.C.SCROLL * 10), ov.reason]); K.store(); S.ghosts[st.id] = ghostOf(sim); var wa = S.worlds[st.id] || (S.worlds[st.id] = []); if (wa.length < 16) wa.push(worldOf(sim, ov.reason)); K.PF.level('failed', i + 1); rewind(ov.reason);
    }
  }
  // スタートとゴールの記録（ゴールの位 3 金・2 銀・1 銅・はやさ・ロケットスタートをしたことがあるか）。いちばん良いものを残す
  function goBest(old, run) { var g = run && run.goal, o = old || { rank: 0, v: 0, rocket: false }, n = { rank: o.rank || 0, v: +o.v || 0, rocket: !!o.rocket, kind: o.kind || null }; if (g && (g.rank > n.rank || (g.rank === n.rank && g.v > n.v))) { n.rank = g.rank; n.v = g.v; n.kind = g.kind; } if (run && run.rocket) n.rocket = true; return n.rank || n.rocket ? n : old || null; }
  // 区切り: 全画面広告を頼むだけ（出るか、いつ出るかは配信先が決める）。広告の間は止まり、終わったら（出なくても）つないで次へ
  function breakAd(name, fn) { K.PF.interstitial(name).then(function () { go(fn); }); }
  // 失敗したら、紙を巻き戻す。やめどきを作らず、そのまま続ける
  // 落ちた回の線（ほかの世界線）: クリアした時の ぱらぱら漫画に、いっしょに流す（Super Meat Boy の「失敗した全部の自分」を、軌跡の世界線として）。150 点（K.album.sample と同じ並び）で、落ちた所まで
  function worldOf(sim, why) { var tr = [], i, x1 = sim.penX(); for (i = 0; i < 150; i++) { var X = sim.goalX * i / 149; if (X > x1) break; tr.push(sim.isHole(X) ? -1 : Math.round(sim.trailAt(X) || C.START_Y)); } return { tr: tr, f: Math.min(1, x1 / sim.goalX), why: why }; }
  function ghostOf(sim) { var tr = [], X, x1 = sim.penX(); for (X = 0; X <= x1; X += 8) { var v = sim.trailAt(X); tr.push(v == null || sim.isHole(X) ? null : Math.round(v)); } return { tr: tr, rec: sim.rec.slice(), X1: x1 }; }
  // 失敗のわけの札は、読める間だけ止めて見せてから巻き戻す（はじめて見るわけは字の数に合わせて 2.2〜3.6 秒、二回目からは 1.3 秒）。
  // 巻き戻した回数は、その夜の「まきもどし」の点になる（はじめから遊びなおすまで数える）
  // 生の線（1秒に20点。崖の高さが残るように、ならさない）
  function rawLine(sim) { var C = K.C, out = '', X, y, n = Math.ceil(sim.goalX / (C.SCROLL / 20)); for (var k = 0; k <= n; k++) { X = k * C.SCROLL / 20; if (sim.isHole(X)) { out += '--'; continue; } y = sim.trailAt(X); y = K.clamp(Math.round((y == null ? C.START_Y : y) / 2), 0, 1295); out += (y < 36 ? '0' : '') + y.toString(36); } return out; }
  function rewind(reason) {
    var sim = S.sim, snap = sim.snap, msg = K.failText(reason), seen = S.failSeen || (S.failSeen = {}), en = K.lang === 'en', n = (msg.title + msg.sub).length, hold = seen[reason] ? 1.3 : K.clamp(0.9 + n * (en ? 0.028 : 0.055), 2.2, 3.6);
    seen[reason] = 1; S.rwN = (S.rwN || 0) + 1; if (K.live) K.live.rw = S.rwN; S.rwWhy = S.rwWhy || {}; S.rwWhy[reason] = (S.rwWhy[reason] || 0) + 1; K.save.stats.rewinds = (K.save.stats.rewinds || 0) + 1; K.store();
    S.overlay = false; S.rew = { t: 0, hold: hold, dur: 1.0, pk0: sim.pk, pk1: snap ? snap.pk : 0, snap: snap, rec: sim.rec, msg: msg, l0: sim.light, n: S.rwN }; K.audio.quiet();
  }
  // 失敗の演出（0.6秒）と札・巻き戻しは、押せば飛ばせる（札が出てすぐの 0.45 秒は、押しても飛ばさない。指をはなした拍子に読みとばさない）
  function skipFail() { var sim = S.sim; if (S.rew) { if (S.rew.t < 0.45) return true; var sn = S.rew.snap; S.rew = null; again(sn, true); return true; } if (S.screen === 'play' && sim && sim.ending && sim.ending.type === 'fail' && !S.paused && !S.overlay) { sim.ending.t = sim.ending.dur; return true; } return false; }
  function stepRewind(dt) {
    // 札を読んでいる間は、しくじった所のまま止めておく（落ちた旅人・暗くなった紙のまま）。そのあと巻き戻す
    var r = S.rew, sim = S.sim, f; r.t += dt; if (r.t < r.hold) return; if (!r.snd) { r.snd = 1; if (K.audio.rewind) K.audio.rewind(r.dur + 0.5); } f = K.smooth(K.clamp((r.t - r.hold - 0.05) / r.dur, 0, 1)); sim.ending = null; sim.over = null; sim.dark = false; Sc.darkK *= 0.9; sim.light = K.lerp(r.l0, 0.9, f); sim.pk = K.lerp(r.pk0, r.pk1, f);
    var a = r.rec, lo = 0, hi = a.length - 1, m; while (lo < hi) { m = (lo + hi) >> 1; if (a[m][3] < sim.pk) lo = m + 1; else hi = m; } var q = a[lo]; if (q) { sim.T.X = Math.min(q[0], sim.penX() - 20); sim.T.y = q[1]; sim.T.active = !!q[2]; sim.T.phase -= dt * 26 * (f > 0 && f < 1 ? 1 : 0); sim.T.u = 150; sim.T.onGround = true; } var v = sim.trailAt(sim.penX()); if (v != null && v !== Infinity) sim.dotY = v;
    if (sim.eraser) sim.eraser.X = sim.penX() - 900; if (r.t > r.hold + r.dur + 0.1) { var sn = r.snap; S.rew = null; again(sn, true); }
  }
  function drawRew(x) {
    var r = S.rew; if (!r) return; var f = K.clamp((r.t - r.hold - 0.05) / r.dur, 0, 1), go = f > 0 && f < 1, i; x.save(); if (go) { x.strokeStyle = 'rgba(255,252,240,0.55)'; for (i = 0; i < 26; i++) { var yy = (K.hash(i, 3, 5) * 540 + r.t * 900 * (i % 2 ? 1 : -1)) % 540; x.lineWidth = 1 + K.hash(i, 4, 5) * 3; x.globalAlpha = 0.25 + 0.4 * K.hash(i, 5, 5); x.beginPath(); x.moveTo(K.hash(i, 6, 5) * 300, (yy + 540) % 540); x.lineTo(400 + K.hash(i, 7, 5) * 560, (yy + 540) % 540); x.stroke(); } }
    // 帯の幅は字の幅に合わせる（英語の一行目がはみ出さない）。広すぎる時は字を少し小さく
    var en9 = K.lang === 'en', ts = en9 ? 25 : 27, ss = en9 ? 18 : 19, note = (r.snap ? K.T('しおりまで、巻き戻す', 'Rewinding to the bookmark') : K.T('紙を、巻き戻す', 'Rewinding the paper')) + K.T('（' + r.n + 'かいめ）', ' (#' + r.n + ')'); x.font = ts + 'px ' + K.FONT.hand; var tw = x.measureText(r.msg.title).width; x.font = ss + 'px ' + K.FONT.hand; var sw9 = x.measureText(r.msg.sub).width;
    if (tw > 840) ts = Math.floor(ts * 840 / tw); if (sw9 > 840) ss = Math.max(16, Math.floor(ss * 840 / sw9)); var bw = K.clamp(Math.max(tw * ts / (en9 ? 25 : 27), sw9) + 80, 540, 920), cx9 = K.clamp(366, bw / 2 + 20, C.W - bw / 2 - 20), L9 = cx9 - bw / 2, R9 = cx9 + bw / 2, n9 = Math.ceil(bw / 45);
    x.globalAlpha = K.clamp(r.t / 0.2, 0, 1); x.fillStyle = 'rgba(251,246,232,0.94)'; x.beginPath(); x.moveTo(L9, 196); for (i = 0; i <= n9; i++) x.lineTo(L9 + i * bw / n9, 194 + (K.hash(i, 3, 9) - 0.5) * 4); for (i = 0; i <= 4; i++) x.lineTo(R9 + (K.hash(i, 5, 9) - 0.5) * 4, 196 + i * 28); for (i = n9; i >= 0; i--) x.lineTo(L9 + i * bw / n9, 308 + (K.hash(i, 7, 9) - 0.5) * 5); x.closePath(); x.fill(); x.restore();
    // 一行目のわけ → 0.3 秒おいて、二行目の直し方。巻き戻しが始まるまでは、押せば続けられることを小さく
    txt(x, r.msg.title, cx9, 228, ts, { col: '#b9301f' }); txt(x, r.msg.sub, cx9, 263, ss, { col: '#3b4661', alpha: K.clamp((r.t - 0.3) / 0.3, 0, 1) }); txt(x, note, cx9, 290, 18, { col: '#6f7488' });
    if (r.t < r.hold && r.t > 0.6) txt(x, K.T('おすと、すぐ つづける', 'Tap to go on'), cx9, 328, 15, { col: '#5d6275', halo: 4, alpha: 0.85 * K.clamp((r.t - 0.6) / 0.4, 0, 1) });
    if (go) { x.save(); x.fillStyle = RED; x.globalAlpha = 0.85; for (i = 0; i < 2; i++) { var ax = 560 + i * 26 - (r.t * 60 % 12); x.beginPath(); x.moveTo(ax, 150); x.lineTo(ax + 24, 136); x.lineTo(ax + 24, 164); x.fill(); } x.restore(); }
  }
  // 2章の終わり（js/aed.js）: 持久走で倒れる → AED と胸骨圧迫 → 病院 →「ママの年まで あと 18年」→ 章の終わりの紙
  function aedScene() {
    S.screen = 'aed'; S.overlay = false; body(false); I.playing = true; ui.clear(); K.audio.quiet(); K.audio.boss = false; I.take();
    if (!K.AED || !K.AED.start) { ch2End(); return; }
    K.AED.start({ lang: K.lang, onEnd: function () { ch2End(); } });
  }
  function ch2End() {
    K.save.ch2 = true; K.store(); S.screen = 'ch2end'; body(true); K.audio.quiet();
    ui.show(ui.card({ big: K.T('二章　おわり', 'End of Chapter 2'), sub: K.TRIAL && !K.CH3 ? K.T('体験版は ここまで。\nつづき（三章から）は、完成版で。\n遊んでくれて、ありがとう。', 'This free trial ends here.\nChapter 3 onward comes in the full version.\nThank you for playing.') : null, cls: 'ch2end', rows: [ui.col(ui.btn(K.T('つづく', 'To be continued'), function () { breakAd('chapter_end', K.CH3 ? function () { play(K.CH12N); } : title); }, 'big'), ui.btn(K.t('stages'), function () { go(select); }))] }));
  }
  // 3章の終わり（js/ch3end.js）: ママの線を追いこす → 正面から見ると、らせんは円、円は点（てん）→ 章の終わりの紙
  function ch3Scene(sim) {
    S.screen = 'ch3end'; S.overlay = false; body(false); I.playing = true; ui.clear(); K.audio.quiet(); K.audio.boss = false; I.take();
    if (!K.CH3END || !K.CH3END.start) { ch3End(); return; }
    K.CH3END.start({ lang: K.lang, sim: sim, onEnd: function () { ch3End(); } });
  }
  function ch3End() {
    K.save.ch3 = true; K.store(); S.screen = 'ch3end2'; body(true); K.audio.quiet();
    ui.show(ui.card({ big: K.T('三章　おわり', 'End of Chapter 3'), sub: K.T('ミチは、ママの年を こえた。\nつづきは、四章で。', 'Michi is now older than Mom ever got to be.\nTo be continued in Chapter 4.'), cls: 'ch2end', rows: [ui.col(ui.btn(K.T('つづく', 'To be continued'), function () { breakAd('chapter_end', title); }, 'big'), ui.btn(K.t('stages'), function () { go(select); }))] }));
  }
  // 1章の終わり（js/finale.js）。消しゴムが去った紙を、旅人と点と消しゴムをのけて一枚写しておく
  function finale() {
    K.save.ch1 = true; K.save.scarf = true; K.store(); S.screen = 'finale'; S.overlay = false; body(false); I.playing = true; ui.clear(); K.audio.quiet(); K.audio.boss = false;
    var sim = S.sim, shot = null, ground = [], trav = null, dotY = 300;
    if (sim) {
      var cam = sim.penX(), T = sim.T, i, v; trav = [C.NOW_X + T.X - cam, T.y]; dotY = sim.dotY;
      for (i = 0; i <= C.NOW_X; i += 4) { v = sim.trailAt(cam + i - C.NOW_X); ground.push(v == null || v === Infinity || v !== v || (sim.isHole && sim.isHole(cam + i - C.NOW_X)) ? null : v); }
      var keep = { a: T.active, e: sim.eraser ? sim.eraser.on : null, d: sim.dotY, n: sim.ending, v: sim._vel };
      try {
        sim.ending = null; T.active = false; if (sim.eraser) sim.eraser.on = false; sim.dotY = -400; sim._vel = 0; Sc.punch = 0; Sc.shake = 0; Sc.parts.length = 0; Sc.memo = null; Sc.toast = null; Sc.fact = null; Sc.poseX = null;
        Sc.draw(sim, clock, { stage: S.stage, si: S.si, noHud: true, lampOff: true });
        var src = K.gl.ok ? K.gl.cv : Sc.flatCtx ? Sc.flatCtx.canvas : null; if (src) { shot = wc.canvas(src.width, src.height); shot.getContext('2d').drawImage(src, 0, 0); }
      } catch (x) { shot = null; }
      T.active = keep.a; if (sim.eraser) sim.eraser.on = keep.e; sim.dotY = keep.d; sim.ending = keep.n; sim._vel = keep.v;
    }
    K.PF.happy();
    K.Finale.start({ shot: shot, ground: ground, trav: trav, dotY: dotY, onEnd: function () { breakAd('chapter_end', title); }, onStages: function () { go(select); } });
  }
  // ---------- 章の終わり ----------
  function end() { S.screen = 'end'; S.overlay = false; S.endT = 0; S.endBtns = false; S.endL = false; S.endPic = false; body(true); ui.clear(); K.audio.quiet(); K.audio.mood = 0; K.audio.setTheme('ash'); K.needTheme('ash'); Sc.reset(); }

  // ---------- 起動 ----------
  // 読みこみバーは本当の読みこみの進み。読み終わったら 99% でつまずいて落ち、そのまま次へ（押さなくてよい。押すと早く進む）。
  // はじめての人は一夜へ（OP は一夜のあと）、二回目からは題名へ
  function bootTap() { if (S.screen !== 'boot') return; S.bootFast = true; K.Boot.tap(); }
  // 本当の読みこみ: 字の形・最初の景色の絵・絵の道具（WebGL）・題名の曲。どれも 15 秒たったら待たない
  function firstTheme() { return S.newbie ? K.STAGES[0].theme : K.STAGES[AT[0]].theme; }
  function themeProg(id) {
    var b = K.themeArt(id), th = K.THEMES[id]; if (!b || !th) return 0; if (b.ready) return 1;
    var n = 3 + (th.flora || []).length + (th.props || []).length + (th.ground !== 3 ? (th.buried || K.BURIED || []).length : 0) + 2, d = 0, k = function (a) { var c = 0; (a || []).forEach(function (v) { if (v) c++; }); return c; };
    d = k(b.layers) + k(b.flora) + k(b.props) + k(b.buried) + (b.haz ? 1 : 0); return K.clamp(d / n, 0, 0.98);
  }
  function bootProg() {
    if (S.bootT > 15) return 1; var L = S.ld || {}, M = K.music, mus = S.newbie || !M || !M.ok || M.ok.title != null || S.bootT > 6;
    return K.clamp(0.2 * (L.font ? 1 : 0) + 0.6 * themeProg(firstTheme()) + 0.1 * (K.gl.ok || !K.gl.alive || S.bootT > 6 ? 1 : 0) + 0.1 * (mus ? 1 : 0), 0, 1);
  }
  // op.js の K.Boot と同じ数（走りはじめ・つまずく秒・落ちる秒・進みの表）。op.js は変えず、進めかただけをここで決める
  var BT = { RUN0: 0.45, TRIP: 3.1, FALL: 0.72, PK: [[0, 0], [0.5, 0.12], [0.9, 0.31], [1.2, 0.36], [1.65, 0.52], [2.2, 0.77], [2.55, 0.83], [2.95, 0.97], [3.1, 0.99]] };
  function pkAt(s) { var P = BT.PK; if (s <= 0) return 0; for (var i = 0; i < P.length - 1; i++) if (s <= P[i + 1][0]) { var f = (s - P[i][0]) / (P[i + 1][0] - P[i][0]); return K.lerp(P[i][1], P[i + 1][1], f * f * (3 - 2 * f) * 0.35 + f * 0.65); } return 0.99; }
  function pkInv(p) { var lo = 0, hi = BT.TRIP; for (var i = 0; i < 24; i++) { var m = (lo + hi) / 2; if (pkAt(m) < p) lo = m; else hi = m; } return hi; }
  function bootRun(dt) {
    var B = K.Boot, real = bootProg(), ok = real >= 1; if (ok && !S.loadedAt) S.loadedAt = S.bootT;
    if (B.go != null || B.t < BT.RUN0) return; var s = B.t - BT.RUN0;
    if (s < BT.TRIP) { var want = ok ? BT.TRIP : Math.min(BT.TRIP - 0.1, pkInv(real * 0.99)), v = (S.bootFast ? 4.5 : ok ? 2.6 : 1.6) * dt; s = Math.min(want, s + v); B.speed = 0; B.t = BT.RUN0 + s; if (s >= BT.TRIP) B.speed = 1; }
    if (ok && s >= BT.TRIP) { if (soundReady()) B.want = true; else B.wait = true; }
  }
  // もう音を出せるか: 押した・キーを打った／ブラウザが音を許している／配信先の中（配信先の画面で押してから始まる）／消音にしてある
  function soundReady() {
    if (S.gest || K.PF.kind !== 'none' || root.bridge || root.CrazyGames) return true; /* 配信先の SDK がある時は、起き終わる前でも待たない */
    try { if (navigator.userActivation && navigator.userActivation.hasBeenActive) return true; } catch (e) { }
    if (K.audio.ctx && K.audio.ctx.state === 'running') return true;
    return !!(K.save && K.save.set && K.save.set.mute);
  }

  // ---------- 更新 ----------
  function stepPlay(dt) {
    if (S.paused || S.overlay) return; if (S.rew) { I.take(); return stepRewind(dt); }
    var sim = S.sim, i, e, add = I.take(), my = I.mouse(); if (my != null) { var my09 = S.lastMy, dm9 = my09 != null ? Math.abs(my - my09) : 0; S.moveSum += dm9; S.lastMy = my;
      // 輪で跳んだあとの、マウスとハートのずれ: マウスを動かした距離の 4 割ずつ小さくする（ハートは いつもマウスと同じ向きに動く。
      //   近づく向きは 0.6 倍・離れる向きは 1.4 倍の速さ）。ハートが上下の端で止まっている間に はみ出す分は、すぐ消す（動かない所を作らない）。
      //   マウスが画面の端まで行けば、ハートも その側の端まで行ける
      //（前は、画面のいちばん上か下までマウスを持っていくまで ずれが消えず、端の近くでハートが動かない所ができて「操作が変」になった）
      if (S.mOff) { var red9 = Math.min(Math.abs(S.mOff), 0.4 * dm9); S.mOff -= S.mOff > 0 ? red9 : -red9;
        // 画面の端へ向かう時は、端に着くまでに ずれが 0 になる割合で小さくする（一度に縮めると、ハートが逆に跳んだ）
        if (my09 != null) { if (S.mOff > 0 && my < my09 && my09 > 1) S.mOff *= Math.max(0, my) / my09; else if (S.mOff < 0 && my > my09 && K.C.H - my09 > 1) S.mOff *= Math.max(0, K.C.H - my) / (K.C.H - my09); }
        var bb9 = sim.bounds(sim.penX()), tt9 = my + S.mOff; if (S.mOff > 0 && tt9 > bb9[1]) S.mOff = Math.max(0, S.mOff - (tt9 - bb9[1])); else if (S.mOff < 0 && tt9 < bb9[0]) S.mOff = Math.min(0, S.mOff + (bb9[0] - tt9)); if (Math.abs(S.mOff) < 1.5) S.mOff = 0; }
      my += S.mOff || 0; add = 0; } if (S.hold > 0) { S.hold -= dt; Sc.hold = Math.max(0, S.hold); if (my != null) S.holdY = my; else if (add) S.holdY = (S.holdY != null ? S.holdY : sim.target) + add; sim.target = K.clamp(S.holdY != null ? S.holdY : sim.target, sim.dotY - 60, sim.dotY + 60); return; } Sc.hold = 0; if (S.holdY != null) { sim.target = S.holdY; S.holdY = null; } if (my != null) { sim.target = my; } else if (add) { sim.target += add; S.moveSum += Math.abs(add); } if (I.dir) S.moveSum += dt * 160; if (S.moveSum > 130) S.moved = true;
    acc += dt; var n = 0;
    while (acc >= C.DT && n < 12) {
      var inp9 = S.autoBot ? S.autoBot(sim) : { dir: I.dir }; if (S.beatReq) { inp9.beat = true; S.beatReq = false; } sim.step(inp9); acc -= C.DT; n++;
      for (i = 0; i < sim.ev.length; i++) {
        e = sim.ev[i]; K.audio.ev(e, sim); Sc.onEvent(e, sim); if (e.type === 'ring' && S.lastMy != null && I.lastType === 'mouse') S.mOff = sim.dotY - S.lastMy; if (e.type === 'eraserWarn') S.friendAt = sim.stageT() + 1.7;
        if (e.type === 'scarf') Sc.say({ ja: K.X.scarfOn[0], en: K.X.scarfOn[1] }, 2.6, 'joy', '', true);
        if (e.type === 'sticker') K.addStk('got', e.a.night); if (e.type === 'cat') K.addStk('cats', e.a.night);
      }
      if (sim.over) break;
    }
    if (n >= 12) acc = 0;
    var v = (sim.dotY - S.lastY) / Math.max(dt, 0.001); S.lastY = sim.dotY; sim._vel = v * 0.5 + (sim._vel || 0) * 0.5;
    var el = sim.eraser && sim.eraser.on ? K.clamp(1 - (sim.penX() - C.NOW_X + C.EDGE - sim.eraser.X) / 260, 0.15, 1) : 0, zen = sim.inZeno(sim.penX()), ti = Sc.themeAt(S.stage, sim.penX());
    if (K.audio.thId !== ti) K.audio.setTheme(ti);
    if (S.friendAt && sim.stageT() >= S.friendAt) { S.friendAt = 0; var fr = pickFriend(); if (fr && !sim.ending) sim.friend(fr); for (i = 0; i < sim.ev.length; i++) if (sim.ev[i].type === 'friend') { K.audio.ev(sim.ev[i], sim); Sc.onEvent(sim.ev[i], sim); } }
    var tron = 0; sim.traces.forEach(function (q) { if (q.st === 1 && q.on) tron = 1; });
    K.audio.frame({ chain: sim.chain, dark: sim.dark ? 1 : 0, prog: K.clamp(sim.penX() / sim.goalX, 0, 1), trace: tron, st: sim.stageT(), sup: sim.y2() != null ? 1 : 0, vel: Math.abs(sim._vel), y: sim.dotY, eraser: sim.ending ? 0 : el, flow: sim.gale, rate: zen ? sim.f : (sim.sp || sim.teachHold || sim.pre || sim.ending ? 1 : sim.f), hold: !!sim.pre, light: sim.ending ? 1 : sim.light, soot: S.stage.song ? sim.stageT() : 0 });
    if (S.stage.themes) { var t = sim.stageT(); S.stage.themes.forEach(function (a) { if (a[0] > t && a[0] < t + 14) K.prepTheme(a[1]); }); }
    K.save.stats.sec += dt;
    if (sim.over) finishStage();
  }
  function pickFriend() { var have = K.save.traced || {}, all = ['hare', 'whale', 'tern', 'owl', 'halley', 'bounce', 'fish', 'leaf', 'cannon', 'retro', 'golf', 'icarus', 'wheel', 'walk']; S.friends = S.friends || []; for (var i = 0; i < all.length; i++) if (have[all[i]] && S.friends.indexOf(all[i]) < 0) { S.friends.push(all[i]); return all[i]; } return null; }
  function stepAttract(dt) {
    var a = S.attract; if (!a) return; a.acc = (a.acc || 0) + dt; a.t += dt; var n = 0, i;
    while (a.acc >= C.DT && n < 6) { a.sim.step(a.bot(a.sim)); for (i = 0; i < a.sim.ev.length; i++) Sc.onEvent(a.sim.ev[i], a.sim); a.acc -= C.DT; n++; if (a.sim.over) break; }
    if (n >= 6) a.acc = 0; var v = (a.sim.dotY - (a.ly == null ? a.sim.dotY : a.ly)) / Math.max(dt, 0.001); a.ly = a.sim.dotY; a.sim._vel = v * 0.5 + (a.sim._vel || 0) * 0.5; if (a.sim.over || a.t > 17) { a.ly = null; nextAttract(); }
  }

  // ---------- 起動の画面 ----------
  function txt(x, s, a, b, size, o) { K.sceneText(x, s, a, b, size, o); }
  // 読み込みバーの上を赤い襟巻きの人が走り、99% で落ちて赤い点になる（js/op.js の K.Boot が描く）。はじめての人は、その間に OP の絵を少しずつ描いておく
  function drawBoot(dt) {
    bootRun(dt); K.Boot.frame(S.bootT, clock);
    // 落ちた点が 100% になったら（闇が寄ってくる前に）、その絵を写してつなぐ
    var B = K.Boot; if (S.screen === 'boot' && B.go != null && B.t - B.go >= 0.26) { B.done = false; snapVeil(0.85); if (S.newbie) play(0, { intro: true }); else title(); }
  }
  // ---------- 題名の絵 ----------
  function drawTitle() {
    var a = S.attract; if (!a || !a.sim) return;
    Sc.draw(a.sim, clock, { noHud: true, pan: S.screen === 'title' ? 206 : 0, stage: a.stage, si: 0, over2d: function (x) {
      if (S.screen !== 'title') return; var gr = x.createLinearGradient(0, 0, 430, 0); gr.addColorStop(0, 'rgba(248,242,226,0.97)'); gr.addColorStop(0.72, 'rgba(248,242,226,0.9)'); gr.addColorStop(1, 'rgba(248,242,226,0)'); x.fillStyle = gr; x.fillRect(0, 0, 430, C.H);
      txt(x, K.t('logo'), 44, 108, K.lang === 'en' ? 96 : 112, { align: 'left', col: INK, halo: 4, haloCol: INK }); if (K.lang === 'ja') { K.seal(x, 298, 140, 18, '軌'); txt(x, 'KISEKI', 280, 88, 20, { align: 'left', col: RED }); }
      var f = K.save.ch1 && K.save.first && K.save.first.length > 20 ? K.save.first : null; x.lineJoin = 'round'; x.lineCap = 'round'; x.strokeStyle = RED; x.lineWidth = 3.6; x.beginPath(); if (f) f.forEach(function (v, i) { var X = 48 + i * 3.1, Y = 200 + (v - 350) * 0.2; if (i) x.lineTo(X, Y); else x.moveTo(X, Y); }); else { x.moveTo(48, 194); x.bezierCurveTo(130, 186, 240, 202, 352, 190); } x.stroke(); txt(x, K.save.ch1 ? K.T('線は、ひとりでに引かれていた。', 'The line had been drawing itself.') : K.t('sub'), 48, 222, 20, { align: 'left', col: '#3b4260' }); K.msgRow(x, 48, 242, K.save.ch1 ? 12 : Math.max(0, K.save.unlocked - 1), { w: 24 });
    } });
  }
  // ---------- 章の終わりの絵 ----------
  function endGround(x) { return 372 + Math.sin(x * 0.012) * 8; }
  function drawEnd() {
    var t = S.endT, x = Sc.begin2d(), i, edge = 300 + t * 5; x.lineJoin = 'round'; x.lineCap = 'round';
    x.strokeStyle = INK; x.lineWidth = 6; x.beginPath(); for (i = 0; i <= 800; i += 6) { if (i) x.lineTo(i, endGround(i)); else x.moveTo(i, endGround(i)); } x.stroke();
    var art = K.themeArt('ash'); if (art && art.flora[0]) for (i = 0; i < 34; i++) { var gxp = 330 + i * 13.4, sp = art.flora[0].s[i % art.flora[0].s.length]; x.save(); x.translate(gxp, endGround(gxp) + 2); x.drawImage(sp.c, -sp.ax, -sp.ay, sp.w, sp.h); x.restore(); }
    for (i = 0; i < 12; i++) { x.fillStyle = 'rgba(52,40,44,0.6)'; x.beginPath(); x.ellipse(360 + i * 21, endGround(360 + i * 21) + 8 + (i % 2) * 4, 4.4, 1.9, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(124,63,54,0.75)'; x.beginPath(); x.ellipse(352 + i * 21, endGround(352 + i * 21) + 19 + (i % 2) * 4, 4.4, 1.9, 0, 0, 7); x.fill(); }
    var cx = 610, cy = endGround(610), write = t > 5.4, wave = t > 1.6 && t < 5.0, o = { t: clock, phase: 0, u: 100, still: true, scale: 1.5, dir: t < 1.0 ? 1 : -1, wave: wave, smile: wave, scarf: true, blink: (clock % 3.1) < 0.12, look: t > 1.0 && t < 1.5 ? 1 : 0, slide: write ? K.smooth((t - 5.4) / 0.4) * 0.8 : 0 };
    S.eScarf = S.eScarf || new A.Scarf(9, 8.4); var nk = A.neck(cx, cy, o); S.eScarf.step(nk[0], nk[1], 1 / 60, 30 * (o.dir < 0 ? -1.6 : 1), Math.sin(clock) * 40); S.eScarf.draw(x, 10); A.michi(x, cx, cy, o);
    if (write) { var k = K.clamp((t - 5.8) / 2.0, 0, 1), nm = K.t('michi'); x.save(); x.beginPath(); x.rect(640, cy - 10, 8 + 140 * k, 80); x.clip(); txt(x, nm, 650, cy + 34, 40, { align: 'left', col: INK }); x.restore(); }
    // 消しゴムが去っていく
    if (t < 6) { x.save(); x.translate(edge - 60 - t * 46, 270); x.rotate(-0.05); x.fillStyle = '#f2a7a4'; x.strokeStyle = '#8a3b43'; x.lineWidth = 2.4; x.fillRect(-20, -280, 78, 560); x.strokeRect(-20, -280, 78, 560); x.fillStyle = '#3a67ad'; x.fillRect(-180, -284, 176, 568); x.fillStyle = '#f4efe2'; x.fillRect(-180, -110, 176, 220); x.restore(); }
    if (t > 8.4 && !S.endL) { S.endL = true; ui.show(ui.h('div', 'endline', K.t('endLine'))); }
    Sc.present({ cam: 5400, A: K.THEMES.ash, time: clock, boil: Math.floor(clock * 8), view: [480, 270, 1], nowX: 800, reveal: Math.min(1, t / 1.2), rev: [610, 340], sat: 1, erase: edge, ground: function (q) { return q < 800 ? endGround(q) : null; } });
    if (t > 7.9 && !S.endPic && K.gl.ok) { S.endPic = true; var pc = wc.canvas(376, 184), gw9 = K.gl.cv.width, gh9 = K.gl.cv.height; pc.getContext('2d').drawImage(K.gl.cv, gw9 * 0.2, gh9 * 0.24, gw9 * 0.76, gw9 * 0.76 * 184 / 376, 0, 0, 376, 184); K.album.keep('12', pc); }
    if (t > 9.8 && !S.endBtns) { S.endBtns = true; var row = ui.row(ui.btn(K.t('stages'), select), ui.h('span', 'soon', K.t('soon')), ui.btn(K.t('back'), title)); row.className = 'endbtns'; ui.el.appendChild(row); }
  }

  // 遊べる画面（一夜の操作できるこま・題名）が描けた時に、配信先へ「遊べる」と知らせる
  function readyCheck(sc0) { if (K.PF.told || sc0 !== S.screen) return; if ((S.screen === 'play' && !S.overlay && !S.rew && !S.paused) || S.screen === 'title') K.PF.gameReady(); }
  function frame(now) {
    if (!K.gl.ok && K.gl.alive) K.gl.poll(); if (K.gl.ok && S.flatCv && S.glDrawn) { S.flatCv.remove(); S.flatCv = null; Sc.flatCtx = null; } if (K.gl.ok) S.glDrawn = true;
    var dt0 = (now - last) / 1000, dt = Math.min(0.05, dt0); last = now;
    // 広告・配信先の一時停止・ほかのタブ・縦向きの間は、何も進めない（音も K.PF が止めてある）。窓の大きさが変わった時だけ描き直す
    if (K.PF.frozen()) { if (S.redraw) { S.redraw = false; dt = 0; } else { requestAnimationFrame(frame); return; } }
    clock += dt; S.ready = true; watchSpeed(dt0); if (S.screen !== 'play' && Sc.hideOver) Sc.hideOver();
    try {
    var sc0 = S.screen;
    if (S.screen === 'boot') { S.bootT += dt; drawBoot(dt); }
    else if (S.screen === 'title' || S.screen === 'select' || S.screen === 'settings') { stepAttract(dt); var a = S.attract; if (a && a.sim) { Sc.update(dt, a.sim, clock); drawTitle(); } else if (S.sim) Sc.draw(S.sim, clock, { stage: S.stage, si: S.si, noHud: true }); }
    else if (S.screen === 'play') {
      stepPlay(dt); stepOnce(dt); if (S.paused && Sc.tickMemo) Sc.tickMemo(dt); if (S.intro && !S.paused && !S.overlay) S.intro.t += dt;
      // はじめての人は、一夜の絵日記を見ている間に OP の絵を少しずつ描いておく
      if (S.overlay && !K.save.op && K.OP.work) K.OP.work(4);
      if (S.screen === 'play') { if (!S.paused && !S.overlay && !S.rew) Sc.update(dt, S.sim, clock); Sc.draw(S.sim, clock, { stage: S.stage, si: S.si, moved: S.moved || clock - S.playStart > 12, noHud: S.overlay, rew: S.rew ? 1 : 0, sat: S.rew ? 0.35 : null, over2d: S.rew ? drawRew : S.intro ? drawIntro : null }); }
    } else if (S.screen === 'op') { K.OP.step(dt); if (S.screen === 'op') K.OP.draw(clock); }
    else if (S.screen === 'finale') { K.Finale.step(dt, I.take(), I.dir); if (S.screen === 'finale') K.Finale.draw(clock); }
    else if (S.screen === 'aed' && K.AED) { K.AED.step(dt, I.take(), I.dir); if (S.screen === 'aed') K.AED.draw(clock); }
    else if (S.screen === 'ch3end' && K.CH3END) { K.CH3END.step(dt); if (S.screen === 'ch3end') K.CH3END.draw(clock); }
    // 画面を変える頼みがあれば、いま描いた絵を写してから変える
    if (S.pend) { var fn = S.pend; S.pend = null; snapVeil(0.8); ui.leave(); fn(); }
    readyCheck(sc0); S.errRun = 0;
    } catch (ex) { oops(ex); }
    // 遊んでいる間だけ gameplay（CrazyGames）。最初は「遊べる」の知らせ（loadingStop）のあと
    if (K.PF.told || K.PF.kind !== 'crazygames') K.PF.gameplay((S.screen === 'play' && !S.paused && !S.overlay) || S.screen === 'finale' || S.screen === 'aed' || S.screen === 'ch3end');
    stepVeil(dt);
    requestAnimationFrame(frame);
  }
  // 描けない・進めない時: はじめの数回は書き残し、続けて 20 こま失敗したら、黙って固まらずに札を出す（やり直す／題名へ）
  function oops(ex) {
    S.errN = (S.errN || 0) + 1; S.errRun = (S.errRun || 0) + 1; if (S.errN <= 5 && root.console) console.error(ex);
    if (S.errN === 1) K.PF.ev('error', { screen: S.screen, msg: String(ex && ex.message || ex).slice(0, 120) });
    if (S.errRun < 20 || S.screen === 'error') return;
    var st = S.stage, si = S.si, was = S.screen; S.screen = 'error'; S.pend = null; S.overlay = false; S.paused = false; S.rew = null; body(true); K.audio.quiet(); musicOff(0.5);
    ui.errorCard({ onRetry: st && (was === 'play' || was === 'finale') ? function () { S.errRun = 0; play(si); } : null, onTitle: function () { S.errRun = 0; title(); } });
  }

  function boot() {
    wrap = document.getElementById('wrap'); cv = document.getElementById('cv'); ui.init();
    // 配信先を起こしてから保存を読み、そのあとで始める（Bridge は index.html が先に起こしてある）
    K.PF.init().then(function () { return K.loadSave(); }).then(start, function (e) { if (root.console) console.error(e); start(K.save); });
  }
  function start(sv) {
    // 言葉: 自分で選んだ言葉 → 配信先の言葉（配信先では配信先だけ） → file:// の時だけブラウザの言葉。既定と予備は英語
    if (K.CH3 && root.location && /ch3/.test(root.location.hash || '')) sv.unlocked = Math.max(sv.unlocked || 1, (K.CH12N || 19) + 1);
    var pl = K.PF.language(); K.lang = sv.set.lang || pl || ((navigator.language || 'en').slice(0, 2) === 'ja' ? 'ja' : 'en'); if (K.lang !== 'ja') K.lang = 'en'; document.documentElement.lang = K.lang;
    K.audio.vol.bgm = sv.set.bgm; K.audio.vol.sfx = sv.set.sfx; S.newbie = !sv.stats.plays; K.PF.hookAudio(K.audio); K.PF.quiet('user', !!sv.set.mute);
    K.gl.init(cv); S.flatCv = document.createElement('canvas'); S.flatCv.id = 'cv2'; wrap.insertBefore(S.flatCv, ui.el); Sc.flatCtx = S.flatCv.getContext('2d');
    K.THEMES.blank = Object.assign({}, K.THEMES.road, { id: 'blank', _pal: null, weather: null, far: null, mid: null, near: null, flora: [], props: [], buried: [], haz: function () { } }); if (K.gl.alive) { var e = wc.canvas(4, 4); K.gl.upload('blank', [e, e, e]); }
    resize(); root.addEventListener('resize', resize); if (rotMQ && rotMQ.addEventListener) rotMQ.addEventListener('change', watchRot); I.attach(cv); if (/Mobi|Android|iPhone|iPad/.test(navigator.userAgent)) { S.q = 1; resize(); }
    // 長押しで字が選ばれない・メニューが出ない
    document.addEventListener('contextmenu', function (ev) { ev.preventDefault(); }); document.addEventListener('selectstart', function (ev) { ev.preventDefault(); });
    // 音はブラウザが押されるまで止めているので、最初に押された・キーを打った時に起こす
    var wake = function () { S.gest = true; K.audio.init(); }; ['pointerdown', 'keydown', 'touchend'].forEach(function (n) { root.addEventListener(n, wake, true); });
    I.tapCb = function () { if (S.screen === 'boot') { K.audio.init(); bootTap(); } else if (S.screen === 'op') K.OP.skip(); else if (S.screen === 'finale') K.Finale.tap(); else if (S.screen === 'aed' && K.AED) K.AED.tap(); else if (S.screen === 'ch3end' && K.CH3END) K.CH3END.tap(); else if (S.screen === 'play') { if (!skipFail() && beatable() && (!I.lastType || I.lastType === 'mouse' || I.lastType === 'pen')) S.beatReq = true; } };
    I.tapUpCb = function () { if (S.screen === 'play' && beatable() && I.lastType !== 'mouse') S.beatReq = true; };
    // Esc は使わない（ブラウザが全画面をやめるのに使う）。一時停止は P・Space と画面のボタン、OP を飛ばすのは押す・Space・Enter
    I.keyCb = function (k) {
      if (S.screen === 'boot' && (k === 'Space' || k === 'Enter')) { K.audio.init(); bootTap(); return true; }
      if (S.screen === 'op' && (k === 'Space' || k === 'Enter')) { K.OP.skip(); return true; }
      if (S.screen === 'finale' && (k === 'Space' || k === 'Enter')) { K.Finale.tap(); return true; }
      if (S.screen === 'aed' && K.AED && (k === 'Space' || k === 'Enter')) { K.AED.tap(); return true; }
      if (S.screen === 'ch3end' && K.CH3END && (k === 'Space' || k === 'Enter')) { K.CH3END.tap(); return true; }
      if (S.screen === 'play' && !S.overlay && (k === 'Space' || k === 'Enter') && skipFail()) return true;
      if (S.screen === 'play' && beatable() && (k === 'Space' || k === 'Enter' || k === 'KeyZ' || k === 'KeyX')) { S.beatReq = true; return true; }
      if (S.screen === 'play' && !S.overlay) { if (k === 'KeyP' || k === 'Space') { S.paused ? resume() : pause(); return true; } if (k === 'KeyR') { again(S.sim.snap); return true; } }
      if (S.screen === 'play' && S.overlay && (k === 'Space' || k === 'Enter')) { var b = document.querySelector('#ui .nb.big'); if (b) b.click(); return true; }
      return false;
    };
    // ほかのタブへ行ったら遊びを止める（音は K.PF が止め、戻ったら続きから鳴らす）
    document.addEventListener('visibilitychange', function () { if (document.hidden) { if (S.screen === 'play' && !S.overlay) { S.away = true; if (!S.paused) pause(); } } else { if (S.away && S.screen === 'play') onceSay('tab', 0.7); S.away = false; } });
    // 広告・配信先の一時停止・縦向きでも、遊んでいれば一時停止の札にする（戻った時に、そこから続けられる）
    K.PF.on(function (frozen) { if (frozen && S.screen === 'play' && !S.overlay && !S.paused && !document.hidden) pause(true); if (ui.refreshMute) ui.refreshMute(); last = performance.now(); });
    S.bootT = 0; last = performance.now(); Sc.reset(); requestAnimationFrame(frame); S.ready = true; S.ld = {};
    // はじめの景色を、起動の絵のあいだに描いておく
    setTimeout(function () { if (S.newbie) { K.prepTheme('ash'); setTimeout(function () { K.prepTheme('slope'); }, 5000); } else K.prepTheme(K.STAGES[AT[0]].theme); }, 60);
    if (document.fonts && document.fonts.load) Promise.all([document.fonts.load("20px 'KisekiHand'"), document.fonts.load("20px 'KisekiKlee'")]).then(function () { S.ld.font = true; }, function () { S.ld.font = true; }); else S.ld.font = true;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  root.__ks = { finale: finale, aedScene: aedScene, ch2End: ch2End, ch3Scene: ch3Scene, ch3End: ch3End, startOp: startOp, rewind: rewind, S: S, play: play, title: title, select: select, pause: pause, resume: resume, end: end, finishStage: finishStage, again: again, settings: settings, oops: oops, K: K };
})(window);
