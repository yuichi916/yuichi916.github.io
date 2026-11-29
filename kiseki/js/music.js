// 曲（Suno で作った mp3）を鳴らす。file:// でも鳴るように HTMLAudio だけを使う
// （WebAudio の MediaElementSource は file:// で無音になるので使わない）。
// 大きさは設定の「曲」（K.save.set.bgm）に従う。ファイルがない・鳴らせない時は何もしない（ゲームは止めない）。
//
//   K.music.play(name, { loop, fade, from })  name: 'op' | 'title' | 'desk'。fade=入りの秒、from=始める秒
//       もう同じ曲が鳴っていれば何もしない。別の曲が鳴っていれば、それを fade 秒（なければ 1 秒）で消す。
//       返り値: 鳴らしにかかれたら true、この環境では鳴らせないなら false。
//       実際に鳴ったかは、少しあとに K.music.playing(name) で見る（読めない・自動再生が止められた時は false）。
//   K.music.stop(fade)          fade 秒で消して止める（なければ 1 秒）
//   K.music.duck(dB, sec)       大きさを dB（例 -9）まで下げ、sec 秒たったら戻す。sec を省くと duck(0) まで下げたまま
//   K.music.playing(name)       その曲が今鳴っているか。name を省くと、鳴っている曲の名前（なければ ''）
//   K.music.time()              鳴っている曲の今の位置（秒）。INFO の秒と合わせて場面を合わせるのに使う
//   K.music.preload(name, ...)  先に読んでおく（入りの頭を遅らせないため）
//   K.music.INFO[name]          曲の中の区切りの秒（頂点・ループの区間など。music/README.md と同じ）
(function (root) {
  'use strict';
  var K = root.K = root.K || {};
  var M = K.music = {};
  M.FILES = { op: 'music/op.mp3', title: 'music/title.mp3', desk: 'music/desk.mp3' };
  // 秒は、切りだしたファイルの頭からの秒。loopStart〜loopEnd がループの区間（loopEnd はファイルの終わり。
  // 終わりの直前は loopStart の直前の音へなめらかにつないで焼きこんである）
  // （数字は音の強さ・帯の強さの測定から。耳では確かめていない）
  M.INFO = {
    // 0〜7 低音のない、高い音だけの入り（頂点より 4〜5 dB 小さいだけ） → 8 低音（弦）が入る → 16〜20 一つめのふくらみ（18.3 がいちばん大きい）
    // → 22〜28 いったん引く → 32〜44 二つめのふくらみ（高い音がいちばん明るいのは 34 前後）→ 46〜51 静かにのばす → 51〜55 消える
    op: { dur: 55.0, strings: 8.0, swell1: 16.5, peak: 18.3, swell2: 32.5, bright: 34.0, quiet: 46.0, fade: 51.0 },
    // 0〜7 ふくらみながら入る（7.3 の小節の頭で、低音から高音までそろう）→ そのあと大きさはほぼ一定。
    // 20.689〜79.505 をくり返す（58.8 秒）
    title: { dur: 79.505, full: 7.3, peak: 19.5, loopStart: 20.689, loopEnd: 79.505 },
    // 全体にうすく一定。31.5〜33.5 に自然に静かになる所。69〜74 で消える
    desk: { dur: 74.1, soft: 31.5, fade: 69.0 }
  };
  M.GAIN = 1.0; // ファイルは約 -18 LUFS。設定 0.7（既定）で約 -21 LUFS になる

  var cur = null, olds = [], duckDb = 0, duckTo = 0, duckUntil = 0, timer = null, XF = 0.3, cache = {};
  function now() { return (root.performance && root.performance.now ? root.performance.now() : Date.now()) / 1000; }
  function bgm() { try { var v = K.save && K.save.set ? K.save.set.bgm : 0.7; return v == null ? 0.7 : Math.max(0, Math.min(1, +v || 0)); } catch (e) { return 0.7; } }
  function can() { try { return typeof root.Audio === 'function'; } catch (e) { return false; } }
  function mkEl(name) {
    var a = new root.Audio(); a.preload = 'auto'; a.src = M.FILES[name]; a.volume = 0; a.muted = true;
    return a;
  }
  function getEl(name) { var a = cache[name]; if (a) { delete cache[name]; return a; } return mkEl(name); }
  function kill(a) { try { a.pause(); a.removeAttribute('src'); a.load(); } catch (e) { /* */ } }

  // 一つの曲 = 一本か二本（ループのつなぎで重ねる）の Audio
  function Track(name, o) {
    var T = this; T.name = name; T.loop = !!o.loop; T.failed = false; T.started = false;
    var markBad = function () { M.ok[name] = false; };
    T.g = 0; T.g0 = 0; T.g1 = 1; T.f0 = now(); T.fd = Math.max(0.01, o.fade || 0.05);
    var inf = M.INFO[name] || {};
    T.ls = inf.loopStart || 0; T.le = inf.loopEnd || 0; T.seam = T.loop && T.le > T.ls + 2 && T.ls >= XF;
    T.a = getEl(name); T.b = null; T.bOn = false; T.xf0 = 0;
    T.a.loop = T.loop && !T.seam;
    var bad = function () { T.failed = true; };
    T.a.addEventListener('error', function () { bad(); markBad(); }); if (T.a.error) { bad(); markBad(); }
    T.a.addEventListener('playing', function () { T.started = true; });
    T.a.addEventListener('ended', function () { if (T.seam && !T.bOn) T.jump(); });
    try { if (o.from) T.a.currentTime = o.from; } catch (e) { /* */ }
    try { var p = T.a.play(); if (p && p.catch) p.catch(bad); } catch (e) { bad(); }
  }
  Track.prototype.fadeTo = function (g1, sec) { this.g0 = this.g; this.g1 = g1; this.f0 = now(); this.fd = Math.max(0.01, sec); };
  Track.prototype.level = function () { var f = (now() - this.f0) / this.fd; f = f < 0 ? 0 : f > 1 ? 1 : f; this.g = this.g0 + (this.g1 - this.g0) * f; return this.g; };
  // ループのつなぎ: もう一本を loopStart の少し手前から重ねて鳴らし、XF 秒で入れかえる
  Track.prototype.prepB = function () {
    if (this.b) return; var b = this.b = mkEl(this.name), T = this;
    b.addEventListener('error', function () { T.seam = false; T.a.loop = true; });
    try { b.currentTime = Math.max(0, this.ls - XF); } catch (e) { /* */ }
  };
  Track.prototype.startB = function () {
    var T = this; if (!T.b) T.prepB(); T.bOn = true; T.xf0 = now();
    try { var rem = Math.max(0, T.le - T.a.currentTime); T.b.currentTime = Math.max(0, T.ls - rem); T.b.volume = 0; var p = T.b.play(); if (p && p.catch) p.catch(function () { T.seam = false; }); } catch (e) { T.seam = false; }
  };
  Track.prototype.swap = function () { var a = this.a; this.a = this.b; this.b = null; this.bOn = false; kill(a); var T = this; this.a.addEventListener('ended', function () { if (T.seam && !T.bOn) T.jump(); }); };
  Track.prototype.jump = function () { try { this.a.currentTime = this.ls; this.a.play(); } catch (e) { /* */ } };
  Track.prototype.tick = function (vol) {
    var T = this, a = T.a, g = T.level() * vol;
    if (T.seam && !a.paused) {
      var t = a.currentTime;
      if (!T.b && t > T.le - 4) T.prepB();
      if (!T.bOn && t >= T.le - XF - 0.02) T.startB();
    }
    if (T.bOn) {
      var f = Math.min(1, (now() - T.xf0) / XF);
      setV(a, g * Math.cos(f * Math.PI / 2)); setV(T.b, g * Math.sin(f * Math.PI / 2));
      if (f >= 1 || a.ended) T.swap();
    } else {
      setV(a, g);
    }
  };
  Track.prototype.end = function () { kill(this.a); if (this.b) kill(this.b); this.b = null; };
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  // iPhone などでは volume が効かないので、0 の時は muted でも消す
  function setV(a, v) { try { v = clamp(v); a.volume = v; a.muted = v < 0.0005; } catch (e) { /* */ } }

  function loop() {
    var vol = bgm() * M.GAIN, t = now();
    if (duckUntil && t >= duckUntil) { duckUntil = 0; duckTo = 0; }
    duckDb += (duckTo - duckDb) * (duckTo < duckDb ? 0.35 : 0.08);
    vol *= Math.pow(10, duckDb / 20);
    try {
      if (cur) { if (cur.failed) { cur.end(); cur = null; } else cur.tick(vol); }
      olds = olds.filter(function (o) { o.tick(vol); if (o.g <= 0.001 && now() - o.f0 >= o.fd) { o.end(); return false; } return true; });
    } catch (e) { /* 鳴らせなくても進む */ }
    if (!cur && !olds.length) { clearInterval(timer); timer = null; }
  }
  function run() { if (!timer) timer = setInterval(loop, 25); }

  M.play = function (name, o) {
    o = o || {};
    try {
      if (!can() || !M.FILES[name] || M.ok[name] === false) return false;
      if (cur && cur.name === name && !cur.failed) return true;
      if (cur) { cur.fadeTo(0, o.fade != null ? Math.max(0.3, o.fade) : 1); olds.push(cur); cur = null; }
      cur = new Track(name, o); cur.fadeTo(1, o.fade || 0.05); run();
      return true;
    } catch (e) { cur = null; return false; }
  };
  M.stop = function (fade) {
    try { if (cur) { cur.fadeTo(0, fade != null ? fade : 1); olds.push(cur); cur = null; run(); } } catch (e) { /* */ }
  };
  M.duck = function (dB, sec) {
    duckTo = Math.min(0, +dB || 0); duckUntil = sec > 0 ? now() + sec : 0;
  };
  M.playing = function (name) {
    var ok = !!(cur && !cur.failed && cur.started && !cur.a.paused);
    if (name == null) return ok ? cur.name : '';
    return ok && cur.name === name;
  };
  M.time = function () { try { return cur ? cur.a.currentTime : 0; } catch (e) { return 0; } };
  M.level = function () { try { return cur ? cur.a.volume : 0; } catch (e) { return 0; } }; // 今かけている大きさ（0〜1。確かめる用）
  // 読みこめるかを、最初に一度だけ見ておく（ない曲は play がすぐ false を返し、呼んだ側が今ある曲にもどせる）
  M.ok = {};
  M.check = function () {
    try {
      if (!can()) return;
      Object.keys(M.FILES).forEach(function (n) {
        if (M.ok[n] != null) return;
        var a = new root.Audio(); a.preload = 'metadata';
        a.addEventListener('loadedmetadata', function () { M.ok[n] = true; a.removeAttribute('src'); a.load(); });
        a.addEventListener('error', function () { M.ok[n] = false; });
        a.src = M.FILES[n];
      });
    } catch (e) { /* */ }
  };
  setTimeout(M.check, 0);
  M.preload = function () {
    try { if (!can()) return; for (var i = 0; i < arguments.length; i++) { var n = arguments[i]; if (M.FILES[n] && !cache[n] && !(cur && cur.name === n)) cache[n] = mkEl(n); } } catch (e) { /* */ }
  };
})(typeof window !== 'undefined' ? window : globalThis);
