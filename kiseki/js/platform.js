// 配信先の層 K.PF。Playgama Bridge（window.bridge）・CrazyGames SDK（window.CrazyGames）・どちらもない時（file:// でそのまま遊ぶ）の
// 3通りを、同じ呼び方で使う。どれも失敗してもゲームは止めない。
//
//   K.PF.init()              → Promise。配信先を起こす（Bridge は index.html が先に起こしてあれば、それを待つ）
//   K.PF.kind                'playgama' | 'crazygames' | 'none'
//   K.PF.language()          配信先の言葉（'ja' | 'en'）。配信先がない時は null（呼んだ側が navigator.language を見る）
//   K.PF.gameReady()         最初の遊べる画面が描かれた時に一度だけ（Playgama: game_ready、CrazyGames: loadingStop）
//   K.PF.gameplay(on)        遊んでいる間だけ true（CrazyGames: gameplayStart / gameplayStop。同じ値は送らない）
//   K.PF.level(kind, n)      夜の進み（Playgama: level_started / completed / failed / paused / resumed）
//   K.PF.happy()             大事な場面（1章の終わり）
//   K.PF.interstitial(name)  → Promise。区切りで全画面広告を「頼むだけ」。間隔は配信先が決める（自前の時計は持たない）。
//                             広告の間は音と遊びを止め、終わる・失敗する・出ない時は、そのまま進む
//   K.PF.load(key) / write(key, str) / flush()   保存。Playgama は Bridge の storage だけ（数秒に一回まとめて書く）
//   K.PF.hold(reason, on)    止める理由（'ad' 'pf' 'hidden'）。どれかが立っていれば、音も遊びも止まる
//   K.PF.quiet(reason, on)   音だけ消す理由（'user' 'pf'）
//   K.PF.frozen() / silent() / platformMuted()
//   K.PF.on(fn)              止まる・消える の状態が変わった時に呼ぶ
//   K.PF.hookAudio(K.audio)  AudioContext の止め・戻しをつなぐ（main.js が起動時に一度）
//   K.PF.lbType() / lbSet(score) / lbTop()     順位表（使える配信先でだけ。ない時は 'not_available'）
//   K.PF.ev(name, data)      Bridge の分析へ（ほかの配信先では何もしない）
(function (root) {
  'use strict';
  var K = root.K = root.K || {};
  var PF = K.PF = { kind: 'none', ready: false, told: false, playing: null };
  var pg = null, cg = null, holds = {}, quiets = {}, subs = [], audio = null, lastW = {}, pend = {}, tm = 0, q = [];
  function noop() { }
  function safe(f) { try { return f(); } catch (e) { return undefined; } }

  // ---------- 起こす ----------
  // Playgama の Bridge は、枠の外を押されて焦点が外れただけ（window の blur）でも「見えていない」とみなし、止める・消すを出す。
  // 理由ごとに持っているので、ページが本当に隠れている時だけ「見えていない」に従う（広告・場の消音はそのまま従う）。一筆花火2 と同じ
  var REASONS = ['interstitial', 'rewarded', 'platform', 'rate'];
  function realState(which) {
    try { var a = pg && pg.platform && pg.platform._platformBridge && pg.platform._platformBridge[which]; if (!a || !a.getState) return null;
      for (var i = 0; i < REASONS.length; i++) if (a.getState(REASONS[i])) return true;
      return !!(a.getState('visibility') && document.visibilityState === 'hidden'); } catch (e) { return null; }
  }
  function pgMuted() { var r = realState('_audioStateAggregator'); return r === null ? safe(function () { return pg.platform.isAudioEnabled === false; }) === true : r; }
  function pgPaused() { var r = realState('_pauseStateAggregator'); return r === null ? !!safe(function () { return pg.platform.isPaused; }) : r; }
  function adOpen(s) { return s === 'opened' || s === 'loading'; }

  PF.init = function () {
    var B = root.bridge, CG = root.CrazyGames;
    if (B && B.initialize) {
      var w = root.KISEKI_BRIDGE ? root.KISEKI_BRIDGE : B.initialize().then(function () { return true; }, function (e) { if (root.console) console.warn('bridge', e); return false; });
      return Promise.resolve(w).then(function (ok) {
        if (!ok) return;
        pg = B; PF.kind = 'playgama'; PF.ready = true;
        var E = B.EVENT_NAME || {};
        quiet('pf', pgMuted());
        safe(function () { B.platform.on(E.AUDIO_STATE_CHANGED, function () { quiet('pf', pgMuted()); }); });
        safe(function () { B.platform.on(E.PAUSE_STATE_CHANGED, function () { hold('pf', pgPaused()); }); });
        safe(function () { B.advertisement.on(E.INTERSTITIAL_STATE_CHANGED, function (s) { hold('ad', adOpen(s)); if (PF._adCb) PF._adCb(s); }); });
        // 起きた時に広告が出ていれば、すぐ止める
        safe(function () { if (adOpen(B.advertisement.interstitialState)) hold('ad', true); });
        if (pgPaused()) hold('pf', true);
      }, noop);
    }
    if (CG && CG.SDK && CG.SDK.init) {
      return Promise.resolve().then(function () { return CG.SDK.init(); }).then(function () {
        cg = CG.SDK; PF.kind = 'crazygames'; PF.ready = true;
        safe(function () { cg.game.loadingStart(); });
        var st = safe(function () { return cg.game.settings; }) || {};
        quiet('pf', !!st.muteAudio);
        safe(function () { cg.game.addSettingsChangeListener(function (s) { quiet('pf', !!(s && s.muteAudio)); }); });
      }, function (e) { if (root.console) console.warn('sdk', e); });
    }
    return Promise.resolve();
  };

  // ---------- 言葉: 既定と予備は英語。配信先では配信先の言葉だけを見る ----------
  function two(s) { s = String(s || '').toLowerCase(); return s.slice(0, 2) === 'ja' ? 'ja' : 'en'; }
  PF.language = function () {
    if (pg) return two(safe(function () { return pg.platform.language; }));
    if (cg) { var l = safe(function () { return cg.user.systemInfo.locale; }); return l ? two(l) : 'en'; }
    return null;
  };

  // ---------- 配信先への知らせ ----------
  // game_ready より前の知らせは取っておき、game_ready のあとに順に送る
  function later(f) { if (PF.told || !pg) safe(f); else q.push(f); }
  PF.gameReady = function () {
    if (PF.told) return; PF.told = true;
    if (pg) safe(function () { var p = pg.platform.sendMessage('game_ready'); if (p && p.catch) p.catch(noop); });
    if (cg) safe(function () { cg.game.loadingStop(); });
    var a = q; q = []; a.forEach(safe);
  };
  PF.gameplay = function (on) {
    on = !!on; if (PF.playing === on) return; if (!on && PF.playing === null) { PF.playing = false; return; } PF.playing = on;
    if (cg) safe(function () { if (on) cg.game.gameplayStart(); else cg.game.gameplayStop(); });
  };
  PF.level = function (kind, n) { if (!pg) return; later(function () { var p = pg.platform.sendMessage('level_' + kind, { world: 'chapter1', level: String(n) }); if (p && p.catch) p.catch(noop); }); };
  PF.happy = function () {
    if (cg) safe(function () { cg.game.happytime(); });
    if (pg) later(function () { var p = pg.platform.sendMessage('player_got_achievement'); if (p && p.catch) p.catch(noop); });
  };
  PF.ev = function (name, data) { if (!pg) return; var t = Math.round((root.performance ? performance.now() : 0) / 1000); later(function () { if (pg.analytics && pg.analytics.send) pg.analytics.send(name, Object.assign({ t: t, build: PF.build }, data || {})); }); };
  PF.build = '2026-11-28i';

  // ---------- 全画面広告（頼むだけ） ----------
  PF.interstitial = function (name) {
    return new Promise(function (done) {
      var fin = false, t0 = Date.now(), seen = false;
      function end() { if (fin) return; fin = true; PF._adCb = null; hold('ad', false); done(); }
      PF.flush();
      if (pg) {
        if (!safe(function () { return pg.advertisement.isInterstitialSupported; })) return end();
        PF._adCb = function (s) { if (s === 'opened' || s === 'loading') seen = true; if (s === 'closed' || s === 'failed') end(); };
        try { pg.advertisement.showInterstitial(name); } catch (e) { return end(); }
        // 出るか出ないか分からないまま待たせない: 読みこみの知らせがなければ 1.5 秒、読みこみ中のまま 12 秒たったら進む（あとで開いたら、その時に止まる）
        var iv = setInterval(function () { if (fin) { clearInterval(iv); return; } var dt = Date.now() - t0, s = safe(function () { return pg.advertisement.interstitialState; });
          if (s === 'opened') return; if ((!seen && dt > 1500) || dt > 12000) { clearInterval(iv); fin = true; PF._adCb = null; done(); } }, 200);
        return;
      }
      if (cg) {
        var rel = function () { hold('ad', false); end(); };
        try { cg.ad.requestAd('midgame', { adStarted: function () { hold('ad', true); }, adFinished: rel, adError: rel }); } catch (e) { return end(); }
        setTimeout(function () { if (!holds.ad) end(); }, 4000);
        return;
      }
      end();
    });
  };

  // ---------- 保存 ----------
  // Playgama: Bridge の storage だけ。続けて来た分をまとめて 2.5 秒に一回（同じ中身なら書かない）。隠れる時・広告の前はすぐ書く
  // CrazyGames: SDK の data（SDK がまとめ書きする）。ない時: このブラウザの中（file:// で遊ぶ時だけ）
  var LS = null; function ls() { if (LS === null) LS = safe(function () { return root.localStorage; }) || false; return LS; }
  PF.load = function (key) {
    if (pg) return Promise.resolve().then(function () { return pg.storage.get([key]); }).then(function (d) { var v = d && d[0]; return v == null ? null : (typeof v === 'string' ? v : JSON.stringify(v)); }, function () { return null; });
    if (cg && cg.data) return Promise.resolve(safe(function () { return cg.data.getItem(key); }) || null);
    var s = ls(); return Promise.resolve(s ? safe(function () { return s.getItem(key); }) || null : null);
  };
  PF.write = function (key, v) {
    if (lastW[key] === v) { delete pend[key]; return; }
    if (pg) { pend[key] = v; if (document.visibilityState === 'hidden') { PF.flush(); return; } if (!tm) tm = setTimeout(PF.flush, 2500); return; }
    lastW[key] = v;
    if (cg && cg.data) { safe(function () { cg.data.setItem(key, v); }); return; }
    var s = ls(); if (s) safe(function () { s.setItem(key, v); });
  };
  PF.flush = function () {
    clearTimeout(tm); tm = 0; if (!pg) return; var ks = Object.keys(pend); if (!ks.length) return;
    var vs = ks.map(function (k) { return pend[k]; }); ks.forEach(function (k, i) { lastW[k] = vs[i]; }); pend = {};
    try { var p = pg.storage.set(ks, vs); if (p && p.catch) p.catch(function () { lastW = {}; }); } catch (e) { lastW = {}; }
  };
  // ブラウザの中にだけある古い物を消す（file:// の時だけ。前の版の絵日記の絵）
  PF.dropLocal = function (prefix) { var s = ls(); if (!s || pg || cg) return; safe(function () { for (var i = s.length - 1; i >= 0; i--) { var k = s.key(i); if (k && k.indexOf(prefix) === 0) s.removeItem(k); } }); };
  root.addEventListener('pagehide', function () { PF.flush(); });

  // ---------- 止める・音を消す ----------
  function any(o) { for (var k in o) if (o[k]) return true; return false; }
  PF.frozen = function () { return any(holds); };
  PF.silent = function () { return any(holds) || any(quiets); };
  PF.platformMuted = function () { return !!quiets.pf; };
  PF.on = function (f) { subs.push(f); };
  function hold(r, on) { on = !!on; if (!!holds[r] === on) return; holds[r] = on; apply(); }
  function quiet(r, on) { on = !!on; if (!!quiets[r] === on) return; quiets[r] = on; apply(); }
  PF.hold = hold; PF.quiet = quiet;
  PF.state = function () { return { holds: Object.assign({}, holds), quiets: Object.assign({}, quiets), ctx: audio && audio.ctx ? audio.ctx.state : null }; };

  // 曲（music.js）と声（voice.js）は HTMLAudio。止める間は一時停止して、戻ったら続きから鳴らす。音を消す間は muted にする
  // （music.js は毎こま muted を書き直すので、muted の書きこみを受けて、消している間は消したままにする）
  var MP = root.HTMLMediaElement && root.HTMLMediaElement.prototype, media = [], play0 = MP && MP.play, pause0 = MP && MP.pause, MD = MP && Object.getOwnPropertyDescriptor(MP, 'muted');
  function isVoice(a) { return /(^|\/)voice\//.test(safe(function () { return a.getAttribute('src'); }) || ''); }
  function track(a) { if (media.indexOf(a) < 0) { media.push(a); if (media.length > 24) media = media.filter(function (m) { return m === a || !!safe(function () { return m.getAttribute('src'); }); }); } }
  if (MP && play0) {
    MP.play = function () {
      track(this);
      if (MD && MD.set) safe(function () { MD.set.call(this, !!this.__kWant || PF.silent()); }.bind(this));
      if (PF.frozen()) { if (isVoice(this)) { var e = new Error('held'); e.name = 'AbortError'; return Promise.reject(e); } this.__kResume = true; return Promise.resolve(); }
      return play0.apply(this, arguments);
    };
    MP.pause = function () { this.__kResume = false; return pause0.apply(this, arguments); };
  }
  if (MD && MD.set && MD.get && MD.configurable) {
    safe(function () {
      Object.defineProperty(MP, 'muted', { configurable: true, enumerable: MD.enumerable,
        get: function () { return this.__kWant != null ? this.__kWant : MD.get.call(this); },
        set: function (v) { this.__kWant = !!v; track(this); MD.set.call(this, !!v || PF.silent()); } });
    });
  }
  var wasFrozen = false;
  function apply() {
    var fr = PF.frozen(), sil = PF.silent();
    media.forEach(function (a) {
      safe(function () { if (MD && MD.set) MD.set.call(a, !!a.__kWant || sil); });
      if (fr && !wasFrozen) safe(function () { if (!a.paused && !a.ended) { pause0.call(a); a.__kResume = !isVoice(a); } });
      if (!fr && a.__kResume) safe(function () { a.__kResume = false; var p = play0.call(a); if (p && p.catch) p.catch(noop); });
    });
    if (fr && !wasFrozen && K.voice && K.voice.stop) safe(function () { K.voice.stop(); });
    wasFrozen = fr;
    ctxApply();
    subs.forEach(function (f) { safe(function () { f(fr, sil); }); });
  }
  function ctxApply() {
    var c = audio && audio.ctx; if (!c || audio.offline) return;
    // state は resume()/suspend() のあと少し遅れて変わるので、見ずに頼む（あとに頼んだほうが勝つ）
    safe(function () { if (c.state === 'closed') return; var p = PF.silent() ? c.suspend() : c.resume(); if (p && p.catch) p.catch(noop); });
  }
  // audio.js は押すたびに K.audio.init() で AudioContext を起こし直すので、そのあとで止めるべきなら止め直す
  PF.hookAudio = function (A) {
    if (!A || A.__pf) return; audio = A; A.__pf = true;
    var i0 = A.init; if (typeof i0 === 'function') A.init = function () { var r = i0.apply(this, arguments); ctxApply(); return r; };
    var m0 = A.mute; if (typeof m0 === 'function') A.mute = function (on) { if (!on && PF.silent()) return; return m0.apply(this, arguments); };
    ctxApply();
  };
  // 音を鳴らせるか（ブラウザが、押されるまで音を止めている時は false）
  PF.audioBlocked = function () { var c = audio && audio.ctx; return !c || c.state !== 'running'; };

  document.addEventListener('visibilitychange', function () { if (document.hidden) PF.flush(); hold('hidden', document.hidden); });

  // ---------- 順位表（使える配信先でだけ） ----------
  PF.lbType = function () { return pg ? safe(function () { return pg.leaderboards.type; }) || 'not_available' : 'not_available'; };
  PF.lbSet = function (id, score) { if (PF.lbType() === 'not_available') return Promise.resolve(false); return Promise.resolve().then(function () { return pg.leaderboards.setScore(id, Math.max(0, Math.floor(score))); }).then(function () { return true; }, function () { return false; }); };
  PF.lbTop = function (id) { if (PF.lbType() !== 'in_game') return Promise.resolve(null); return Promise.resolve().then(function () { return pg.leaderboards.getEntries(id); }).then(null, function () { return null; }); };
  // 端末の形（CrazyGames は SDK の system info を使う。触れる画面かだけで決めない）
  PF.device = function () {
    var t = cg ? safe(function () { return cg.user.systemInfo.device.type; }) : pg ? safe(function () { return pg.device.type; }) : null;
    if (t) return String(t);
    return root.matchMedia && root.matchMedia('(pointer:coarse)').matches ? 'mobile' : 'desktop';
  };
})(typeof window !== 'undefined' ? window : globalThis);
