// 2章の まんなか: 持久走で ミチが たおれる。赤い線は、こんどは ミチの 心臓。
//   たおれる（線が こまかく ふるえる）→ AED が しらべる（うごかさない）→ ボタンを おす（電気ショック）
//   → むねを おす（1分に 100〜120 回、30 回）→ せんせいが かわる → 病院で 線が また うごく → 「ママの年まで あと 18年」
// つかいかた（main.js から。js/finale.js と おなじ 形）:
//   K.AED.start({ onEnd: function () {}, lang })   はじめから
//   K.AED.step(dt, K.input.take(), K.input.dir)    毎コマ。マウスの うごきは、ここで K.input.mouse() と 自分の 見はりで 見る
//   K.AED.draw(clock)                             毎コマ
//   K.AED.tap()                                   クリック・タップ・Space・Enter
//   K.AED.time() / phase() / info()               いまの 秒・場面の 名前・ためし用の 中身
//   K.AED.seek(秒 か 場面の名前, { after, bpm, auto, noShock })  はじめから 自動で すすめて、そこへ とぶ（ためし・写真 用）
// main.js で つなぐ ときは、終章と おなじく K.input.playing = true にする（タッチの ドラッグが K.input.take() に 入る）
// 場面の名前: collapse たおれる / analyze しらべる / shock ボタン / cpr むねを おす / takeover せんせい / hospital 病院 / end おわり
(function (root) {
  'use strict';
  var K = root.K, C = K.C, Sc = K.Scene;
  var RED = '#d8402c', INK = '#22305c', PEN = '#5a617a', RPEN = '#c23a28', ORG = '#ef7d22', PAPER = 'rgba(250,244,229,0.95)';
  var F = K.AED = {};
  var DOTX = 700, SPD = 140; // てんの 横の 場所と、線が 左へ ながれる はやさ（1秒に 140px。遊びと おなじ）

  // 字（日本語・英語）。AED の ことばは、どの 機械でも にている 短い ものだけ
  F.LINES = {
    run: ['じきゅうそう', 'Endurance run'],
    michi: ['ミチ！', 'Michi!'],
    dareka: ['だれか、AED！', 'Someone, get the AED!'],
    touch: ['体に 触らないで ください。', 'Do not touch the patient.'],
    ecg: ['心電図を 調べています', 'Analyzing heart rhythm'],
    hands_m: ['マウスから 手を はなして', 'Take your hand off the mouse'],
    hands_t: ['画面から 指を はなして', 'Take your finger off the screen'],
    hands_k: ['キーから 手を はなして', 'Take your hands off the keys'],
    dont: ['動かさないで！', 'Don\'t move!'],
    need: ['電気ショックが 必要です', 'Shock advised'],
    press: ['ボタンを 押して ください', 'Press the shock button'],
    cpr: ['胸骨圧迫を 始めて ください', 'Start chest compressions'],
    kotsu: ['つよく、はやく、たえまなく', 'Push hard, push fast, don\'t stop'],
    dokun: ['二章で ずっと うってきた ドクンを、こんどは ミチの 心臓の ために', 'The thump you made all chapter long, now for Michi\'s heart'],
    how_m: ['クリックで 1回 おす', 'Click to push once'],
    how_t: ['タップで 1回 おす', 'Tap to push once'],
    how_k: ['スペースで 1回 おす', 'Press Space to push once'],
    slow: ['もっと はやく', 'Faster'],
    fast: ['もう すこし ゆっくり', 'A little slower'],
    good: ['その はやさ', 'Keep that speed'],
    more: ['つづけて', 'Keep going'],
    sensei: ['せんせいが かわります', 'A teacher takes over'],
    nagi: ['AED を はしって とってきたのは、ナギ だった。', 'The one who ran to get the AED was Nagi.'],
    byoki: ['ママと おなじ 心臓の 病気', 'The same heart disease as Mama.'],
    kikai: ['とまった 心臓を 動かしなおす 小さな 機械を、\n体の 中に いれた', 'A small device that restarts a stopped heart\nwas put inside her body.'],
    toshi: ['ママの年まで あと 18年', '18 years until Mama\'s age']
  };
  function EN() { return (D && D.lang ? D.lang : K.lang) === 'en'; }
  function LN(id) { var a = F.LINES[id]; return EN() ? a[1] : a[0]; }

  // ---------- 時間の きまり（秒）----------
  var T = F.T = {
    vf: 1.4, michi: 1.9, dareka: 2.9, an0: 4.4,                      // たおれる: 線が ふるえだす・「ミチ！」・「だれか」・AED が つく
    lead: 1.6, lead2: 1.0, fill: 5.0, maxRe: 3, warn: 1.8, still: 5, // しらべる: はじめの 間・やりなおしの 間・しらべる 長さ・やりなおしは 3 回まで
    sh1: 0.3, sh2: 1.5, shReady: 1.9, shAuto: 16, shAfter: 2.4,     // ボタン: 字・ボタンが 出る・押せる・押さなくても 16 秒で ひとりでに・押したあと
    cprMin: 0.2, tick0: 0.9, beat: 60 / 110, idle: 4, giveUp: 25, cap: 70, n: 30, cprAfter: 1.4, // むねを おす
    take: 5.0,                                                        // せんせいが かわる
    h: { flat: 1.8, nagi: 3.0, byoki: 8.2, kikai: 12.6, toshi: 18.6, end: 23.4 } // 病院（病院に 入ってからの 秒）
  };
  var HB = [T.h.nagi, T.h.byoki, T.h.kikai, T.h.toshi, T.h.end];

  var D = null, t = 0, ended = false, st = {}, quiet = false, BOIL = 0;
  // 自分の 見はり: マウス（横にも）・タッチの ドラッグ・矢印キー。しらべる 間に「うごいた」を 見のがさない
  var pm = { acc: 0, key: false, x: null, y: null, id: null };
  if (root.addEventListener) {
    root.addEventListener('pointerdown', function (e) { pm.x = e.clientX; pm.y = e.clientY; pm.id = e.pointerId; }, true);
    root.addEventListener('pointermove', function (e) { if (!D || ended) return; if (pm.id === e.pointerId && pm.x != null) pm.acc += Math.abs(e.clientX - pm.x) + Math.abs(e.clientY - pm.y); pm.x = e.clientX; pm.y = e.clientY; pm.id = e.pointerId; }, true);
    root.addEventListener('keydown', function (e) { if (!D || ended) return; if (/^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(e.code || '')) pm.key = true; }, true);
  }

  // ---------- 音（いまある 楽器だけ。音が なくても すすむ）----------
  function Au() { return K.audio || {}; }
  function note(ins, m, at, v, d) { if (quiet) return null; var a = Au(); try { if (a.ctx && a.p) return a.p(ins, m, at || 0, v, d); } catch (e) { /* */ } return null; }
  function hit(ins, at, v, rate) { if (quiet) return null; var a = Au(); try { if (a.ctx && a.hit) return a.hit(ins, at || 0, v, rate); } catch (e) { /* */ } return null; }
  function sx(key, o) { if (quiet) return null; var a = Au(); try { if (a.ctx && a.sx) return a.sx(key, o); } catch (e) { /* */ } return null; }
  function wantAll() { var a = Au(); if (st.wanted || !a.ctx || !a.want) return; st.wanted = true; try { a.want('tick'); a.want('recorder'); } catch (e) { /* */ } }

  // ---------- 線の 形 ----------
  function gs(v, w) { return Math.exp(-(v * v) / (w * w)); }
  // 一つの 拍（P・Q・R・S・T）。s: 拍の 頭からの 秒、per: 一拍の 秒。上が マイナス
  function pqrst(s, per) { var k = Math.min(1, per / 0.8); return -5 * gs(s - 0.1 * k, 0.035 * k) + 5 * gs(s - 0.2 * k, 0.012) - 46 * gs(s - 0.225 * k, 0.013) + 15 * gs(s - 0.252 * k, 0.012) - 11 * gs(s - 0.44 * k, 0.06 * k); }
  function sinus(tau, per, t0) { var b = Math.floor((tau - t0) / per); return pqrst(tau - t0 - b * per, per); }
  // こまかく ふるえる 線（そろわない ぎざぎざ）
  function vf(tau) {
    var e = 0.68 + 0.32 * Math.sin(tau * 2.1) * Math.sin(tau * 0.77 + 1), y = 0.5 * Math.sin(tau * 27 + 1.7 * Math.sin(tau * 3.1)) + 0.3 * Math.sin(tau * 43 + 0.6) + 0.22 * Math.sin(tau * 61 + 2.2);
    var k = Math.floor(tau * 45), fr = tau * 45 - k, n = (K.hash(k, 7, 3) + (K.hash(k + 1, 7, 3) - K.hash(k, 7, 3)) * fr) - 0.5;
    return (y * e + n * 0.55) * 18;
  }
  function vfAmp(tau) {
    if (tau < T.vf) return 0; var a = K.clamp((tau - T.vf) / 0.35, 0, 1) * 1.25 * (1 - 0.3 * K.clamp((tau - T.vf - 1) / 6, 0, 1));
    if (st.shockT != null && tau >= st.shockT) { var s = tau - st.shockT; a *= s < 0.25 ? 0 : s < 0.9 ? 0.08 : 0.08 + 0.62 * K.clamp((s - 0.9) / 0.8, 0, 1); }
    return a;
  }
  // 電気ショックの 一回の はね
  function jolt(s) { return s < 0 ? 0 : -92 * gs(s - 0.03, 0.022) + 38 * gs(s - 0.085, 0.03) + 9 * gs(s - 0.2, 0.06); }
  // むねを おした 波（押した 時刻の 列 st.taps と、せんせいの 圧迫）
  function pressWave(tau) {
    var y = 0, L = st.taps, i, s;
    for (i = L.length - 1; i >= 0; i--) { s = tau - L[i]; if (s < 0) continue; if (s > 0.42) break; y = Math.min(y, -36 * Math.pow(Math.sin(Math.PI * s / 0.42), 2)); }
    if (st.tk0 != null && tau >= st.tk0 + 0.6 && (st.h0 == null || tau < st.h0)) { s = (tau - st.tk0 - 0.6) % T.beat; if (s < 0.42) y = Math.min(y, -34 * Math.pow(Math.sin(Math.PI * s / 0.42), 2)); }
    return y;
  }
  // 病院: ぎざぎざが しずまって、しずかな 拍に なる
  function hosp(tau) {
    var s = tau - st.h0 - T.h.flat; if (s < 0) { var f = K.clamp(-s / T.h.flat, 0, 1); return 0.55 * Math.sqrt(f) * vf(tau) + (K.hash(Math.floor(tau * 40), 5, 9) - 0.5) * 1.0; }
    var per = 0.84, b = Math.floor(s / per); return Math.min(1, 0.6 + b * 0.14) * pqrst(s - b * per, per);
  }
  function sig(tau) {
    if (st.h0 != null && tau >= st.h0) return hosp(tau);
    var y = 0, a = vfAmp(tau);
    if (tau < T.vf + 0.35) y += (1 - K.clamp((tau - T.vf) / 0.35, 0, 1)) * sinus(tau, 0.42, -0.1); // 走っている 時の はやい 拍
    if (a > 0) y += a * vf(tau);
    if (st.shockT != null) y += jolt(tau - st.shockT);
    return y + pressWave(tau);
  }
  // てんの 拍（R の あと すこし ふくらむ）
  function pulse() {
    var s, per;
    if (st.h0 != null) { s = t - st.h0 - T.h.flat; if (s < 0) return 0; per = 0.84; s = s - Math.floor(s / per) * per - 0.225; return s >= 0 ? Math.exp(-s * 7) : 0; }
    if (t < T.vf) { per = 0.42; s = t + 0.1; s = s - Math.floor(s / per) * per - 0.118; return s >= 0 ? Math.exp(-s * 9) : 0; }
    return 0;
  }

  // ---------- 場面を かえる ----------
  function go(ph) {
    st.prevPh = st.ph; st.prevP0 = st.p0; st.ph = ph; st.p0 = t; st.log.push([ph, t]);
    if (ph === 'analyze') { st.aStage = 'lead'; st.aT = t; st.aProg = 0; note('mbox', 79, 0, 0.18, 1.2); note('mbox', 86, 0.14, 0.14, 1.4); }
    else if (ph === 'shock') { note('glock', 91, 0, 0.14, 0.6); }
    else if (ph === 'takeover') { st.tk0 = t; siren(); }
    else if (ph === 'hospital') { st.h0 = t; st.hOff = 0; st.bandY = 286; st.amp = 1; }
  }
  function finish() { if (ended) return; ended = true; st.ph = 'end'; if (D && D.onEnd) { try { D.onEnd(); } catch (e) { if (root.console) console.error(e); } } }
  // サイレン（ピーポー。笛の 音で、だんだん 近づく）
  function siren() { for (var i = 0; i < 4; i++) { var v = 0.05 + 0.035 * i; note('recorder', 83, 0.5 + i * 1.3, v, 0.6); note('recorder', 79, 1.15 + i * 1.3, v, 0.6); } }

  function reset() {
    t = 0; ended = false; pm.acc = 0; pm.key = false;
    st = { ph: 'collapse', p0: 0, prevPh: null, prevP0: 0, log: [['collapse', 0]], aStage: null, aT: 0, aProg: 0, restarts: 0, warnT: -99, mvAcc: 0, shockT: null, taps: [], rtaps: [], count: 0, lastTap: -99, done: null, bpm: 0, bpmShow: 60, fb: null, tk0: null, h0: null, hOff: 0, bandY: 300, amp: 1, shake: 0, flash: 0, my: K.input ? K.input.mY : null, toshiRung: false, wanted: false };
  }
  F.start = function (o) {
    D = o || {}; reset();
    if (!D.keepMusic) { var a = Au(); try { if (a.scene) a.scene(null); } catch (e) { /* */ } }
    if (Sc && Sc.reset) Sc.reset(); if (Sc) Sc.reveal = 1;
  };

  // ---------- 入力 ----------
  // しらべている 間に うごいた（さわった）: やりなおし。3 回 やりなおしたら、もう 止めない（先へ すすめる）
  function disturb() {
    if (st.ph !== 'analyze' || st.aStage !== 'fill' || st.restarts >= T.maxRe) return;
    st.restarts++; st.warnT = t; st.aStage = 'lead'; st.aT = t; st.aProg = 0; st.mvAcc = 0; st.shake = Math.max(st.shake, 0.35);
    hit('woodL', 0, 0.4); note('glock', 79, 0.04, 0.1, 0.3);
  }
  function doShock() {
    if (st.shockT != null) return; st.shockT = t; st.flash = 1; st.shake = 0.9;
    hit('bdrum', 0, 0.6); sx('thudL', { v: 0.4 }); hit('cym', 0.01, 0.12); sx('whooshS', { v: 0.16, rate: 1.6 });
  }
  // rt: 押した 本当の 時刻（秒）。はやさは これで はかる（おそい 機械で コマが おくれても、はやさが ずれない）。seek の 自動では 場面の 秒
  function realNow() { return root.performance && root.performance.now ? root.performance.now() / 1000 : null; }
  function compress(rt) {
    if (st.count >= T.n || t - st.p0 < T.cprMin) return; var L = st.taps; // 押した 回数は 一回も こぼさない（コマが おくれて 同じ 時刻に 二つ 来ても 数える）
    L.push(t); st.rtaps.push(rt == null ? t : rt); st.count++; st.lastTap = t; measure(); sx('thudS', { v: 0.3, rate: 0.86 + 0.2 * K.hash(st.count, 3, 77) });
    if (st.count >= T.n) st.done = t;
  }
  // はやさ: 新しい 4 つの 間（2 秒より あいたら、そこで 切る。0.05 秒より 短い 間は コマの おくれなので 見ない）。2 つ そろったら 出す
  function measure() {
    var L = st.rtaps, iv = [], i, s = 0; for (i = L.length - 1; i > 0 && iv.length < 4; i--) { var d = L[i] - L[i - 1]; if (d > 2.0) break; if (d >= 0.05) iv.push(d); }
    if (iv.length < 2) { st.bpm = 0; st.fb = null; return; } iv.forEach(function (d) { s += d; }); st.bpm = 60 / (s / iv.length);
    st.fb = st.bpm < 100 ? 'slow' : st.bpm > 120 ? 'fast' : 'good';
  }
  function idleNow() { return t - Math.max(st.lastTap, st.p0); }
  function fbNow() { if (st.ph !== 'cpr' || st.done != null) return null; var id = idleNow(); if (id >= T.idle) return 'more'; if (id > 2.0) return null; return st.fb; }
  function hNow() { return st.h0 == null ? -1 : t - st.h0 + st.hOff; }
  function skipText() { var h = hNow(), cur = 0, nb = null; HB.forEach(function (b) { if (b <= h + 0.02) cur = Math.max(cur, b); else if (nb == null) nb = b; }); if (nb == null || h - cur < 1.4) return; st.hOff += nb - h; }
  F.tap = function () {
    if (!D || ended) return; wantAll();
    if (st.ph === 'analyze') disturb();
    else if (st.ph === 'shock') { if (st.shockT == null && t - st.p0 >= T.shReady) doShock(); }
    else if (st.ph === 'cpr') compress(realNow());
    else if (st.ph === 'hospital') skipText();
  };

  // ---------- すすめる ----------
  function cross(o, n, t0, per) { return Math.floor((n - t0) / per) > Math.floor((o - t0) / per) && n >= t0; }
  function core(dt, mv) {
    var o = t; t += dt; var e = t - st.p0; wantAll();
    st.shake = Math.max(0, st.shake - dt * 0.6); st.flash = Math.max(0, st.flash - dt * 1.8);
    if (st.ph === 'collapse') {
      if (t < T.vf && cross(o, t, 0.018, 0.42)) note('heart', 52, 0, 0.2, 0.5);
      if (o < T.vf && t >= T.vf) { st.shake = 1; sx('flump', { v: 0.3 }); note('strings', 45, 0.1, 0.08, 2.6); }
      if (o < T.michi && t >= T.michi) note('glock', 84, 0, 0.08, 0.4);
      if (t >= T.an0) go('analyze');
    } else if (st.ph === 'analyze') {
      st.mvAcc = st.mvAcc * Math.exp(-dt * 5) + mv;
      if (st.aStage === 'lead') { if (t - st.aT >= (st.restarts ? T.lead2 : T.lead)) { st.aStage = 'fill'; st.aT = t; st.aProg = 0; st.mvAcc = 0; } }
      else if (st.mvAcc > T.still && st.restarts < T.maxRe) disturb();
      else { st.aProg = Math.min(1, (t - st.aT) / T.fill); if (st.aProg >= 1) go('shock'); }
    } else if (st.ph === 'shock') {
      if (st.shockT == null) { if (e >= T.sh2 && cross(o - st.p0, e, T.sh2, 0.9)) note('glock', 96, 0, 0.07, 0.15); if (e >= T.shAuto) doShock(); }
      else if (t - st.shockT >= T.shAfter) go('cpr');
    } else if (st.ph === 'cpr') {
      if (st.done == null && cross(o - st.p0, e, T.tick0, T.beat)) { if (!hit('tick', 0, 0.3)) hit('wood', 0, 0.12); }
      if (st.done != null) { if (t - st.done >= T.cprAfter) go('takeover'); }
      else if (idleNow() >= T.giveUp || e >= T.cap) go('takeover');
    } else if (st.ph === 'takeover') {
      if (e > 0.6 && e < T.take - 1 && cross(o - st.p0, e, 0.6, T.beat)) sx('thudS', { v: 0.12, rate: 0.8 });
      if (e >= T.take) go('hospital');
    } else if (st.ph === 'hospital') {
      var hs = st.h0 + T.h.flat + 0.225;
      if (t >= hs && cross(o, t, hs, 0.84)) { if (t - hs < 0.1) { note('heart', 52, 0, 0.4, 1); note('mbox', 86, 0.05, 0.2, 2.2); } else { note('glock', 96, 0, 0.08, 0.2); note('heart', 52, 0.02, 0.26, 1); } }
      var h = hNow(); if (h >= T.h.toshi && !st.toshiRung) { st.toshiRung = true; note('mbox', 74, 0.2, 0.16, 3); }
      if (h >= T.h.end) finish();
    }
    // 線の 帯（むねを おす 間は 下へ 小さく）
    var tg = st.ph === 'cpr' || st.ph === 'takeover' ? [484, 0.45] : st.ph === 'hospital' ? [286, 1] : [300, 1], kk = 1 - Math.exp(-dt * 3.5);
    st.bandY += (tg[0] - st.bandY) * kk; st.amp += (tg[1] - st.amp) * kk;
    var bt = st.ph === 'cpr' && idleNow() < 2 && st.bpm > 0 ? st.bpm : 60; st.bpmShow += (bt - st.bpmShow) * (1 - Math.exp(-dt * 6));
  }
  F.step = function (dt, move, dir) {
    if (!D || ended) return;
    var mv = Math.abs(move || 0) + pm.acc + (dir ? 20 : 0) + (pm.key ? 20 : 0); pm.acc = 0; pm.key = false;
    var I = K.input, my = I && I.mouse ? I.mouse() : null; if (my != null) { if (st.my != null) mv += Math.abs(my - st.my); st.my = my; }
    core(Math.min(Math.max(dt || 0, 0), 0.1), mv);
  };
  // 自動の 入力（seek の 間だけ）: うごかない・ボタンは 出て すこしで おす・むねは bpm で おす
  function autoIn(o, s) {
    if (o.auto === false) return;
    if (st.ph === 'shock' && !o.noShock && st.shockT == null && t - st.p0 >= T.shReady + 0.6) doShock();
    if (st.ph === 'cpr' && s.bpm > 0 && t - st.p0 >= 1.0 && (s.last == null || t - s.last >= 60 / s.bpm - 1e-6)) { s.last = t; compress(null); }
  }
  F.seek = function (target, o) {
    o = o || {}; if (!D) D = {}; reset(); quiet = true;
    var s = { bpm: o.bpm == null ? 110 : o.bpm, last: null }, tEnd = typeof target === 'number' ? target : null, n = 0;
    while (n++ < 40000 && !ended) {
      if (tEnd == null && st.ph === target) tEnd = t + (o.after || 0);
      if (tEnd != null && t >= tEnd - 1e-9) break;
      autoIn(o, s); core(1 / 60, 0);
    }
    quiet = false; return { t: t, phase: F.phase() };
  };
  F.time = function () { return t; };
  F.phase = function () { return ended ? 'end' : st.ph; };
  F.info = function () { return { phase: F.phase(), t: t, stage: st.aStage, prog: st.aProg, restarts: st.restarts, warn: t - st.warnT < T.warn, shock: st.shockT, count: st.count, bpm: Math.round(st.bpm), fb: fbNow(), h: st.h0 == null ? null : hNow(), ended: ended, input: inputKind() }; };

  // ---------- 描く 道具（手描きの ゆれ。1 秒に 8 回 かわる）----------
  function J(i, s, a) { return (K.hash(i, BOIL, s) - 0.5) * a; }
  function path(x, P, s, a, close) { x.beginPath(); for (var i = 0; i < P.length; i++) { var px = P[i][0] + J(i, s, a), py = P[i][1] + J(i, s + 1, a); if (i) x.lineTo(px, py); else x.moveTo(px, py); } if (close) x.closePath(); }
  function ring(x, cx, cy, r, f0, f1, s, a) { var n = Math.max(3, Math.ceil(56 * Math.abs(f1 - f0))), i; x.beginPath(); for (i = 0; i <= n; i++) { var f = f0 + (f1 - f0) * i / n, an = -Math.PI / 2 + f * Math.PI * 2, rr = r + J(i, s, a); if (i) x.lineTo(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr); else x.moveTo(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr); } }
  function txt(x, s, px, py, size, o) { K.sceneText(x, s, px, py, size, o); }
  function ease(f) { return K.smooth(K.clamp(f, 0, 1)); }
  // 手書きの 字（左から 書かれていく）。e: 場面の 秒、e0: 出る 秒、o.e1: 消える 秒、o.k: こさ
  function hand(x, s, e, e0, px, py, size, o) {
    o = o || {}; if (e < e0) return; var a = K.clamp((e - e0) / 0.22, 0, 1) * (o.k == null ? 1 : o.k); if (o.e1 != null) a *= K.clamp((o.e1 - e) / 0.45, 0, 1); if (a <= 0.004) return;
    var L = s.split('\n'), n = Math.floor((e - e0) * (o.cps || 14) * (EN() ? 2 : 1)) + 1, lh = size * 1.34, y0 = py - (L.length - 1) * lh / 2, i;
    x.save(); x.font = size + 'px ' + K.FONT.hand;
    for (i = 0; i < L.length && n > 0; i++) {
      var ln = L[i], m = Math.min(ln.length, n), w = x.measureText(ln).width, lx = o.align === 'left' ? px : o.align === 'right' ? px - w : px - w / 2; n -= ln.length;
      txt(x, ln.slice(0, m), lx, y0 + i * lh, size, { col: o.col || INK, alpha: a, halo: o.halo == null ? 9 : o.halo, haloCol: o.hc || PAPER, align: 'left', rot: o.rot });
    }
    x.restore();
  }
  function textW(x, s, size) { x.save(); x.font = size + 'px ' + K.FONT.hand; var w = x.measureText(s).width; x.restore(); return w; }
  function inputKind() { var I = K.input, k = I && I.lastType; return k === 'touch' || k === 'pen' ? 't' : k === 'key' ? 'k' : 'm'; }
  // いなずま（cx, cy の まわり、高さ 2s）
  function bolt(x, cx, cy, s, fill, s2) {
    var P = [[0.1, -1], [-0.42, 0.08], [-0.02, 0.08], [-0.28, 1], [0.44, -0.16], [0.04, -0.16], [0.42, -1]].map(function (q) { return [cx + q[0] * s, cy + q[1] * s]; });
    x.save(); x.lineJoin = 'round'; x.fillStyle = fill; path(x, P, s2 || 61, 1.2, true); x.fill(); x.strokeStyle = INK; x.lineWidth = 2; x.stroke(); x.restore();
  }
  function heartAt(x, cx, cy, r, sc) { x.save(); x.translate(cx, cy); x.scale(sc || 1, sc || 1); if (K.OPA && K.OPA.dot) K.OPA.dot(x, 0, 0, r, Math.floor(BOIL * 1.5), 1); else { x.fillStyle = RED; K.heart(x, r); x.fill(); } x.restore(); }
  function speaker(x, cx, cy, s, a) {
    x.save(); x.globalAlpha = a; x.strokeStyle = INK; x.lineWidth = 2; x.lineJoin = 'round'; x.lineCap = 'round';
    path(x, [[cx - s, cy - s * 0.4], [cx - s * 0.35, cy - s * 0.4], [cx + s * 0.25, cy - s], [cx + s * 0.25, cy + s], [cx - s * 0.35, cy + s * 0.4], [cx - s, cy + s * 0.4]], 31, 1, true); x.stroke();
    for (var i = 1; i <= 2; i++) { x.beginPath(); x.arc(cx + s * 0.35, cy, s * 0.6 * i + J(i, 32, 1.2), -0.7, 0.7); x.stroke(); } x.restore();
  }

  // ---------- 赤い 線と てん ----------
  function drawLine(x, x0, from) {
    var by = st.bandY, amp = st.amp, i, n = 0, X1 = DOTX; x.save(); x.lineJoin = 'round'; x.lineCap = 'round'; x.beginPath();
    for (i = x0; i <= X1; i++) { var tau = t - (X1 - i) / SPD; if (tau < from) continue; var y = by + sig(tau) * amp; if (n++) x.lineTo(i, y); else x.moveTo(i, y); }
    x.strokeStyle = PAPER; x.lineWidth = 6; x.stroke();
    var g = x.createLinearGradient(x0, 0, x0 + 110, 0); g.addColorStop(0, 'rgba(216,64,44,0)'); g.addColorStop(1, RED); x.strokeStyle = g; x.lineWidth = 2.8; x.stroke(); x.restore();
    var dy = by + sig(t) * amp, p = pulse(), r = st.ph === 'cpr' || st.ph === 'takeover' ? 9 : 11;
    heartAt(x, DOTX, dy, r, 1 + 0.32 * p);
    Sc.glow(DOTX, dy, 60 + 30 * p, '#ff7a50', 0.3 + 0.4 * p + 0.5 * st.flash);
    return dy;
  }

  // ---------- AED（右下の 箱）。胸の パッドと コードは、ミチの 絵の 中で 描く ----------
  var PLUG = [[786, 396], [802, 392]]; // 箱の コードの 出口（手前の パッド・奥の パッド）
  function device(x, a) {
    if (a <= 0.01) return; var cx = 840, cy = 430;
    x.save(); x.globalAlpha = a; x.lineJoin = 'round'; x.lineCap = 'round';
    var B = [[770, 390], [904, 384], [910, 480], [774, 486]];
    x.fillStyle = ORG; path(x, B, 41, 1.4, true); x.fill();
    x.save(); path(x, B, 41, 1.4, true); x.clip(); x.strokeStyle = 'rgba(170,70,14,0.32)'; x.lineWidth = 2; for (var i = 0; i < 16; i++) { var hx = 758 + i * 12 + J(i, 42, 4); x.beginPath(); x.moveTo(hx, 378); x.lineTo(hx + 30, 492); x.stroke(); } x.restore();
    x.strokeStyle = INK; x.lineWidth = 2.4; path(x, B, 41, 1.4, true); x.stroke();
    x.lineWidth = 3; x.beginPath(); x.moveTo(806, 390); x.quadraticCurveTo(838, 354 + J(1, 43, 2), 870, 388); x.stroke();
    // 赤い ハートと、となりに 黄色い いなずま（かさねると、われた ハートに 見える）
    x.save(); x.translate(cx - 14, cy); x.fillStyle = '#e8432c'; K.heart(x, 13, function (q) { return K.hash(q, BOIL, 44); }); x.fill(); x.strokeStyle = '#fff6e4'; x.lineWidth = 2.2; x.stroke(); x.restore();
    bolt(x, cx + 16, cy - 1, 15, '#ffd23e', 45);
    txt(x, 'AED', cx, 467, 19, { col: '#fff6e4', bold: true });
    x.restore();
  }
  // しらべている 輪（てんの まわりを、上から 時計まわりに）
  function analyzeRing(x, a) {
    var cx = DOTX, cy = st.bandY, r = 54; x.save(); x.globalAlpha = a; x.lineCap = 'round';
    x.strokeStyle = 'rgba(90,97,122,0.35)'; x.lineWidth = 2; ring(x, cx, cy, r, 0, 1.02, 71, 1.4); x.stroke();
    if (st.aStage === 'fill' && st.aProg > 0) { x.strokeStyle = INK; x.lineWidth = 4.2; ring(x, cx, cy, r, 0, st.aProg, 72, 1.6); x.stroke(); var an = -Math.PI / 2 + st.aProg * Math.PI * 2; x.fillStyle = INK; x.beginPath(); x.arc(cx + Math.cos(an) * r, cy + Math.sin(an) * r, 4.4, 0, 7); x.fill(); }
    x.restore();
  }
  // 大きな オレンジの ボタン（手描き。点めつ）
  function shockButton(x, e) {
    var e0 = T.sh2 - 0.1, pop = ease((e - e0) / 0.35); if (pop <= 0) return; var cx = 480, cy = 418, r = 58 * (0.6 + 0.4 * pop) * (1 + 0.12 * Math.sin(Math.min(1, (e - e0) / 0.35) * Math.PI)), done = st.shockT != null;
    var fl = done ? 0 : 0.5 + 0.5 * Math.cos((e - T.sh2) * Math.PI * 2 * 1.4), gone = done ? 1 - ease((t - st.shockT - 0.6) / 0.8) : 1; if (gone <= 0) return;
    x.save(); x.globalAlpha = gone; x.lineJoin = 'round'; x.lineCap = 'round';
    x.fillStyle = 'rgba(60,40,20,0.18)'; ring(x, cx + 4, cy + 6, r, 0, 1, 81, 2); x.fill();
    x.fillStyle = done ? '#c4621c' : fl > 0.5 ? '#ff9a3a' : ORG; ring(x, cx, cy, r, 0, 1, 82, 2.4); x.fill();
    x.save(); ring(x, cx, cy, r, 0, 1, 82, 2.4); x.clip(); x.strokeStyle = 'rgba(176,74,16,0.35)'; x.lineWidth = 3; for (var i = 0; i < 16; i++) { var hx = cx - r - 20 + i * 10 + J(i, 83, 3); x.beginPath(); x.moveTo(hx, cy - r - 4); x.lineTo(hx + 34, cy + r + 4); x.stroke(); } x.restore();
    x.strokeStyle = INK; x.lineWidth = 3; ring(x, cx, cy, r, 0.02, 1.04, 84, 2.2); x.stroke(); x.lineWidth = 1.4; ring(x, cx + 1, cy - 1, r - 5, 0.5, 1.3, 85, 2); x.globalAlpha = 0.5 * gone; x.stroke(); x.globalAlpha = gone;
    bolt(x, cx, cy, r * 0.52, '#fff6e4', 86);
    if (!done) { x.strokeStyle = 'rgba(200,52,31,' + (0.25 + 0.6 * fl) + ')'; x.lineWidth = 2.6; ring(x, cx, cy, r + 12 + fl * 7, 0.05, 1.0, 87, 2.4); x.stroke(); }
    x.restore();
    Sc.glow(cx, cy, r * 2.6, '#ffa040', (done ? 0.1 : 0.22 + 0.32 * fl) * gone);
  }

  // ---------- 人の 絵（ねた ミチ・おす 両手・病院の ミチ）----------
  // 大きさは ぜんぶ 頭の 高さ H で 決める。ミチは 17 さい、7 頭身
  //   ねた ミチを 横から 見る（頭が 左・足が 右・体の 右がわが 手前）。u: 頭の てっぺんからの 長さ、v: 地面からの 高さ（どちらも H の 何倍）
  //   あご 1.0・肩 1.3・ももの つけね 3.55・ひざ 5.3・足くび 6.95・かかと 7.1（肩〜腰 2.25、もも 1.75、すね 1.65）
  //   二の腕 1.3・前腕 1.1・手 0.75。ねた 体の 厚み: むね 0.9・おなか 0.68・もも 0.6・ひざ 0.46・すね 0.38（山ではなく、人の 体の 厚み）
  var SKIN = '#f6dcc7', SKINP = '#f0dcd1', SKL = '#a3725f', HAIR = '#2a2031', HAIRL = '#140f1c', SHIRT = '#fbf8f1', TRIM = '#2f4c8e', PANT = '#2f3b68';
  var GOWN = '#d3dfec', GOWNL = '#5f7594', SHEET = '#f7f4ee';
  // なめらかに する（点の 列の 角を 何回か けずる）
  function chk(P, it, closed) { for (var k = 0; k < it; k++) { var q = [], n = P.length, m = closed ? n : n - 1, i; if (!closed) q.push(P[0]); for (i = 0; i < m; i++) { var a = P[i], b = P[(i + 1) % n]; q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } if (!closed) q.push(P[n - 1]); P = q; } return P; }
  // 手描きの ゆれ（なめらかに する 前の 点を ずらす。線は がたがたに ならない）
  function wob(P, s, a) { if (!a) return P; var Q = [], i; for (i = 0; i < P.length; i++) Q.push([P[i][0] + J(i, s, a), P[i][1] + J(i, s + 1, a)]); return Q; }
  function trace(x, P, closed) { x.beginPath(); x.moveTo(P[0][0], P[0][1]); for (var i = 1; i < P.length; i++) x.lineTo(P[i][0], P[i][1]); if (closed) x.closePath(); }
  // ぬった 形（ink が あれば ふちも）。it: なめらかさ（なければ 2）
  function blob(x, P, fill, ink, lw, s, a, it) { var Q = chk(wob(P, s, a), it == null ? 2 : it, true); trace(x, Q, true); if (fill) { x.fillStyle = fill; x.fill(); } if (ink) { x.strokeStyle = ink; x.lineWidth = lw || 1.6; x.stroke(); } return Q; }
  function curve(x, P, ink, lw, s, a, it) { var Q = chk(wob(P, s, a), it == null ? 2 : it, false); trace(x, Q, false); x.strokeStyle = ink; x.lineWidth = lw || 1.4; x.stroke(); }
  // うで・あしの 筒（まん中の 線 C と、太さ W）
  function tube(C, W) { var L = [], R = [], n = C.length, i; for (i = 0; i < n; i++) { var a = C[Math.max(0, i - 1)], b = C[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = W[i] / 2; L.push([C[i][0] - dy / l * w, C[i][1] + dx / l * w]); R.push([C[i][0] + dy / l * w, C[i][1] - dx / l * w]); } return L.concat(R.reverse()); }
  function lp(a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function sc(A, k, ox, oy) { var B = [], i; for (i = 0; i < A.length; i++) B.push([(ox || 0) + A[i][0] * k, (oy || 0) + A[i][1] * k]); return B; }
  // 体の 座標（u, v → 画面）。t: むねの 上の 線（おすと へこむ・息で ふくらむ・機械で すこし もりあがる）
  function rig(o) {
    o.m = function (u, v) { return [o.x0 + u * o.H, o.g - v * o.H]; };
    o.t = function (u, v) { return o.m(u, v - (o.dip || 0) * gs(u - (o.pu || 2.05), 0.42) + (o.rise || 0) * gs(u - 2.1, 0.6) + (o.bump || 0) * gs(u - 1.64, 0.1)); };
    o.L = function (A, top, dv) { var B = [], i; for (i = 0; i < A.length; i++) B.push(top ? o.t(A[i][0], A[i][1] + (dv || 0)) : o.m(A[i][0], A[i][1] + (dv || 0))); return B; };
    return o;
  }

  // 頭: 右を 向いて 立った 横顔で 形を 決めて、まわして 置く（H=1・まん中が (0,0)・てっぺん y-0.5・あご y+0.5・顔の 前が +x）
  //   -90 度 まわすと、鼻が 上・あごが 体の ほう・後ろ頭が 地面に なる（目・鼻・口・耳の ならびが くずれない）
  //   目の 高さは 頭の まん中（y 0）・まゆ -0.08・鼻の 下 +0.2・口 +0.285。目は 鼻の つけねの すぐ 後ろ（x 0.24〜0.32）で、顔の 線より 内がわ
  //   耳は 頭の 前後の まん中（x -0.03〜-0.15）、まゆから 鼻の 下までの 高さ。髪は 耳に かけて いて、耳の すぐ 後ろが 髪の さかい目
  //   ねて いるので、髪は 地面（x -0.5）へ たれて ひろがる
  var HD = {
    prof: [[0.30, -0.27], [0.338, -0.20], [0.362, -0.11], [0.372, -0.06], [0.354, -0.003], [0.392, 0.075], [0.447, 0.15], [0.438, 0.178], [0.396, 0.198], [0.40, 0.25], [0.379, 0.283], [0.389, 0.312], [0.357, 0.352], [0.374, 0.41], [0.34, 0.466], [0.25, 0.492], [0.10, 0.457], [-0.035, 0.365]],
    back: [[-0.12, 0.30], [-0.15, 0.15], [-0.15, -0.06], [0.04, -0.22], [0.14, -0.30], [0.24, -0.33]],
    hair: [[0.335, -0.22], [0.365, -0.31], [0.31, -0.415], [0.17, -0.50], [-0.02, -0.545], [-0.22, -0.53], [-0.37, -0.47], [-0.44, -0.54], [-0.50, -0.63], [-0.50, -0.40], [-0.50, 0.0], [-0.50, 0.28], [-0.47, 0.44], [-0.41, 0.38], [-0.34, 0.30], [-0.26, 0.25], [-0.18, 0.21], [-0.155, 0.06], [-0.13, -0.08], [-0.04, -0.13], [0.08, -0.20], [0.20, -0.235], [0.28, -0.19]],
    strands: [[[0.30, -0.33], [0.12, -0.45], [-0.12, -0.49], [-0.34, -0.44]], [[0.22, -0.26], [0.04, -0.36], [-0.2, -0.40], [-0.42, -0.34]], [[0.06, -0.20], [-0.08, -0.26], [-0.28, -0.24], [-0.46, -0.14]], [[-0.17, 0.02], [-0.3, 0.08], [-0.45, 0.2]], [[-0.40, -0.50], [-0.47, -0.62]]],
    ear: [[-0.03, -0.035], [-0.085, -0.062], [-0.135, -0.027], [-0.147, 0.06], [-0.127, 0.15], [-0.077, 0.197], [-0.035, 0.168], [-0.024, 0.08]],
    earIn: [[-0.055, 0.0], [-0.105, 0.008], [-0.112, 0.08], [-0.085, 0.135]]
  };
  HD.face = HD.prof.concat(HD.back);
  // まくらの 上では、えりあしの 毛先が まくらの 前へ たれすぎない
  HD.hairB = HD.hair.map(function (q) { return q[1] > -0.05 && q[0] < -0.3 ? [Math.max(q[0], -0.47), q[1] * 0.8] : q; });
  // o: { skin, blush（ほおの 赤み 0..1）, lip（くちびるの 色）}
  function head(x, cx, cy, H, rot, o) {
    var lw = Math.max(1.1, H / 44), i;
    x.save(); x.translate(cx, cy); x.rotate(rot); x.lineCap = 'round'; x.lineJoin = 'round';
    // 顔（髪の 下まで ぬる）→ 髪 → 耳 → 顔の 前の 線
    blob(x, sc(HD.face, H), o.skin, null, 0, 0, 0, 1);
    blob(x, sc(o.bed ? HD.hairB : HD.hair, H), HAIR, HAIRL, 1.3, 201, 0.45);
    for (i = 0; i < HD.strands.length; i++) curve(x, sc(HD.strands[i], H), 'rgba(126,112,156,0.5)', 1, 205 + i * 3, 0.4);
    curve(x, sc([[0.2, -0.42], [0.02, -0.48], [-0.16, -0.48]], H), 'rgba(150,136,182,0.55)', 2, 220, 0.4);
    if (o.blush > 0.01) { x.fillStyle = 'rgba(232,140,130,' + (0.32 * o.blush) + ')'; x.beginPath(); x.ellipse(0.23 * H, 0.13 * H, 0.07 * H, 0.042 * H, 0, 0, 7); x.fill(); }
    blob(x, sc(HD.ear, H), o.skin, SKL, lw * 0.85, 0, 0, 1);
    curve(x, sc(HD.earIn, H), 'rgba(163,114,95,0.8)', lw * 0.7, 0, 0, 1);
    curve(x, sc(HD.prof, H), SKL, lw, 0, 0, 1);
    // まゆ・とじた 目（まぶたの 線と、前下へ 向く まつげ）・鼻の あな・口
    curve(x, sc([[0.338, -0.074], [0.29, -0.092], [0.245, -0.083]], H), '#5a3f34', lw * 1.05, 0, 0, 1);
    curve(x, sc([[0.305, -0.02], [0.275, -0.014], [0.25, -0.004]], H), 'rgba(120,80,70,0.45)', lw * 0.7, 0, 0, 1);
    x.strokeStyle = '#3a2622'; x.lineWidth = lw * 1.1; x.beginPath(); x.moveTo(0.318 * H, 0.008 * H); x.quadraticCurveTo(0.285 * H, 0.042 * H, 0.236 * H, 0.02 * H); x.stroke();
    x.lineWidth = lw * 0.8; x.beginPath(); x.moveTo(0.311 * H, 0.022 * H); x.lineTo(0.331 * H, 0.05 * H); x.moveTo(0.295 * H, 0.03 * H); x.lineTo(0.311 * H, 0.058 * H); x.moveTo(0.278 * H, 0.033 * H); x.lineTo(0.289 * H, 0.058 * H); x.stroke();
    curve(x, sc([[0.41, 0.172], [0.398, 0.184], [0.386, 0.176]], H), 'rgba(163,114,95,0.9)', lw * 0.8, 0, 0, 1);
    curve(x, sc([[0.378, 0.284], [0.36, 0.289], [0.343, 0.287]], H), o.lip || '#a8584a', lw * 0.9, 0, 0, 1);
    x.restore();
  }
  // 横に のびた うで（肩 → ひじ → 手くび）と、手（手の こうが 手前・親ゆびが 上）
  //   o: { skin, slvCol（そでの 色）, slvInk, trim（そで口の 色の 線）, arm / slv（ちがう 形の とき）, handUp（手を 上へ。ふとんの 上）}
  var ARM = [[1.36, 0.32], [1.95, 0.225], [2.62, 0.14], [3.18, 0.125], [3.66, 0.115]], ARMW = [0.40, 0.33, 0.27, 0.26, 0.21];
  var SLV = [[1.24, 0.30], [1.6, 0.27], [1.97, 0.235]], SLVW = [0.50, 0.46, 0.40];
  var HAND = [[3.64, 0.01], [3.63, 0.21], [3.80, 0.26], [3.98, 0.30], [4.14, 0.29], [4.30, 0.25], [4.40, 0.19], [4.42, 0.11], [4.38, 0.04], [4.22, 0.0], [3.95, 0.0], [3.76, 0.0]];
  var THUMB = [[3.72, 0.20], [3.86, 0.28], [3.98, 0.335], [4.08, 0.355], [4.13, 0.33], [4.05, 0.29], [3.92, 0.25]];
  function sideArm(x, G, o) {
    var H = G.H, i, A = o.arm || ARM, dh = o.handUp || 0, sk = o.skin;
    blob(x, tube(G.L(A), ARMW.map(function (w) { return w * H; })), sk, SKL, 1.5, 250, 0.5);
    curve(x, G.L([[2.56, 0.255], [2.62, 0.262], [2.68, 0.25]], false, A[2][1] - 0.14), 'rgba(163,114,95,0.75)', 1.1, 0, 0, 1); // ひじの しわ
    blob(x, G.L(HAND, false, dh), sk, SKL, 1.5, 252, 0.4, 1);
    blob(x, G.L(THUMB, false, dh), sk, SKL, 1.3, 254, 0.3, 1);
    for (i = 0; i < 3; i++) curve(x, G.L([[[4.03, 0.075], [4.38, 0.065]], [[4.03, 0.15], [4.40, 0.135]], [[4.0, 0.225], [4.33, 0.21]]][i], false, dh), 'rgba(163,114,95,0.7)', 1, 0, 0, 1);
    // 半そで（肩を つつむ。体と おなじ 布なので、ふちは うすく）と、そで口
    //   ふちは 下がわ（地面がわ）だけ しっかり、上がわは うすく、肩の がわは 描かない（体と つながって 見える）
    var S = o.slv || SLV, SP = G.L(S), TP = tube(SP, SLVW.map(function (w) { return w * H; })), n2 = TP.length / 2, ik = o.slvInk || 'rgba(34,48,92,';
    blob(x, TP, o.slvCol, null, 0, 256, 0.4);
    curve(x, TP.slice(0, n2), ik + '0.85)', 1.7, 257, 0.4); curve(x, TP.slice(n2), ik + '0.35)', 1.1, 259, 0.4);
    var a = SP[1], b = SP[2], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, hw = SLVW[2] * H / 2 - 1.5, e0 = [b[0] - (b[0] - a[0]) / l * 3, b[1] - (b[1] - a[1]) / l * 3];
    curve(x, [[e0[0] + nx * hw, e0[1] + ny * hw], e0, [e0[0] - nx * hw, e0[1] - ny * hw]], o.trim || 'rgba(34,48,92,0.5)', o.trim ? 2.6 : 1.2, 258, 0.3, 1);
  }
  // パッド（体の 上の 線に そって 置く 白い 四角）
  function padP(G, u, v, an) { return { c: G.t(u, v), an: an }; }
  function pad(x, P, H, fill) { var w = 0.19 * H, h = 0.06 * H; x.save(); x.translate(P.c[0], P.c[1]); x.rotate(P.an); blob(x, [[-w, -h], [w, -h], [w, h], [-w, h]], fill, INK, 1.6, 40, 0.5, 1); x.strokeStyle = 'rgba(90,97,122,0.45)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-w * 0.6, 0); x.lineTo(w * 0.6, 0); x.stroke(); x.restore(); }
  // コード: パッドから 体を おりて 地面へ、地面を とおって 箱へ。a0: 体の ほうの こさ、a1: 箱の ほうの こさ
  function wire(x, P, a0, a1, col, w) {
    if (Math.max(a0, a1) <= 0.01) return; x.beginPath(); x.moveTo(P[0][0], P[0][1]); x.bezierCurveTo(P[1][0], P[1][1], P[2][0], P[2][1], P[3][0], P[3][1]); x.bezierCurveTo(P[4][0], P[4][1], P[5][0], P[5][1], P[6][0], P[6][1]);
    var g = x.createLinearGradient(P[3][0], 0, P[6][0], 0); g.addColorStop(0, rgba(col, a0)); g.addColorStop(1, rgba(col, a1)); x.strokeStyle = g; x.lineWidth = w; x.stroke();
  }
  function wires(x, P, a0, a1) {
    wire(x, P, a0, a1, [70, 74, 96], 2);
    if (st.shockT != null && t >= st.shockT && t - st.shockT < 0.35) { var f = 1 - (t - st.shockT) / 0.35; wire(x, P, a0 * f, a1 * f, [255, 214, 90], 5); } // 電気が とおる
  }

  // うすく 出す・消す ときは、べつの 紙に こく 描いてから、まとめて うすく 重ねる（うでと 足の 重なりが すけて 見えない）
  var layer = null;
  function faded(x, a, fn) {
    if (a <= 0.01) return; if (a >= 0.995 || !x.getTransform || !x.canvas) { fn(x, a >= 0.995 ? 1 : a); return; }
    var w = x.canvas.width, h = x.canvas.height;
    if (!layer || layer.width !== w || layer.height !== h) { layer = K.wc && K.wc.canvas ? K.wc.canvas(w, h) : root.document.createElement('canvas'); layer.width = w; layer.height = h; }
    var lx = layer.getContext('2d'); lx.setTransform(1, 0, 0, 1, 0, 0); lx.clearRect(0, 0, w, h); lx.setTransform(x.getTransform()); lx.globalAlpha = 1;
    fn(lx, 1);
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = a; x.drawImage(layer, 0, 0); x.restore();
  }
  // ---------- 地面に ねた ミチ（しらべる・ボタン・むねを おす・せんせい）----------
  var GC = rig({ x0: 96, g: 397, H: 70, pu: 2.05 });
  var SH_T = [[1.30, 0.62], [1.42, 0.69], [1.60, 0.78], [1.80, 0.86], [2.00, 0.90], [2.20, 0.885], [2.40, 0.82], [2.62, 0.74], [2.90, 0.69], [3.15, 0.685], [3.40, 0.70], [3.58, 0.69]];
  var SH_B = [[3.62, 0.40], [3.58, 0.0], [3.0, 0.02], [2.4, 0.0], [1.6, 0.0], [1.26, 0.0], [1.15, 0.1], [1.13, 0.24]];
  var PANTS = [[3.45, 0.71], [3.70, 0.645], [3.95, 0.615], [4.40, 0.575], [4.90, 0.51], [5.22, 0.465], [5.42, 0.47], [5.62, 0.43], [6.10, 0.39], [6.55, 0.35], [6.86, 0.32], [6.98, 0.335], [7.02, 0.18], [7.0, 0.03], [6.6, 0.02], [6.1, 0.0], [5.45, 0.05], [4.8, 0.0], [4.0, 0.0], [3.45, 0.0]];
  var STRIPE = [[3.72, 0.34], [4.4, 0.30], [5.3, 0.245], [6.1, 0.2], [6.95, 0.175]];
  // くつ: かかとが 地面、つま先は 上へ（足の ゆびの ほうが すこし 外へ たおれる）。足の 長さ 1H
  var SHOE = [[6.90, 0.36], [6.98, 0.41], [7.10, 0.49], [7.24, 0.60], [7.37, 0.71], [7.47, 0.79], [7.57, 0.80], [7.64, 0.74], [7.61, 0.62], [7.47, 0.42], [7.33, 0.22], [7.22, 0.07], [7.12, 0.0], [6.99, 0.0], [6.91, 0.07], [6.87, 0.2]];
  var SOLE = [[7.12, 0.0], [7.22, 0.07], [7.33, 0.22], [7.47, 0.42], [7.61, 0.62], [7.64, 0.74], [7.57, 0.75], [7.54, 0.64], [7.41, 0.45], [7.27, 0.25], [7.16, 0.11], [7.06, 0.05]];
  var NECK = [[0.78, 0.24], [0.86, 0.5], [0.97, 0.60], [1.16, 0.645], [1.34, 0.64], [1.30, 0.40], [1.22, 0.18], [1.0, 0.20]];
  function hatch(x, P, col, step, x0, x1, y0, y1, k) { x.save(); trace(x, P, true); x.clip(); x.strokeStyle = col; x.lineWidth = 1.1; for (var hx = x0; hx < x1; hx += step) { x.beginPath(); x.moveTo(hx, y0); x.lineTo(hx - k, y1); x.stroke(); } x.restore(); }
  function shoe(x, G, du, dv, fill, ink) {
    var P = G.L(SHOE.map(function (q) { return [q[0] + du, q[1] + dv]; }));
    blob(x, P, fill, ink, 1.6, 270 + (du ? 9 : 0), 0.4, 1);
    if (du) return;
    blob(x, G.L(SOLE), '#d8d2c6', ink, 1.3, 274, 0.3, 1);
    curve(x, G.L([[6.98, 0.28], [7.15, 0.33], [7.33, 0.46]]), 'rgba(47,76,142,0.8)', 2, 276, 0.3, 1); // よこの 線
    for (var i = 0; i < 3; i++) curve(x, G.L([[7.06 + i * 0.1, 0.5 + i * 0.09], [7.12 + i * 0.1, 0.455 + i * 0.09]]), INK, 1.2, 0, 0, 0); // くつひも
  }
  // o: { a: こさ, p: おしこみ 0..1, wa: コードの 先（箱の ほう）の こさ（ミチの こさに かける）, tw: ショックで 体が はねる 0..1, heart: むねの 中の 心臓の こさ }
  //   パッドは AED が 来てから ずっと はったまま（むねを おす 間も）
  function lyingMichi(x, o) {
    if (o.a <= 0.01) return; var G = GC, H = G.H, i, p = o.p || 0; G.dip = 0.18 * p; // 押すと むねが 厚みの 1/5 ほど しずむ（0.9H の 0.2）
    x.save(); x.globalAlpha = o.a; x.lineCap = 'round'; x.lineJoin = 'round';
    // 地面
    x.strokeStyle = PEN; x.lineWidth = 1.6; path(x, [[50, 397], [200, 396], [360, 398], [520, 396], [668, 397]], 11, 1.2); x.stroke();
    x.lineWidth = 1.2; for (i = 0; i < 9; i++) { var gx = 74 + i * 66 + J(i, 12, 6); x.beginPath(); x.moveTo(gx, 402); x.lineTo(gx - 6, 409); x.stroke(); }
    if (o.tw) x.translate(0, -3 * o.tw);
    var pN = padP(G, 1.53, 0.715, -0.46), pF = padP(G, 2.56, 0.79, 0.33), wa = o.wa == null ? 1 : o.wa;
    // コード 2 本: どちらも 体の むこうがわへ まわって、地面を とおり、足の 先から 箱へ（体の 前を よこぎらない）
    //   手前の パッドの コードは、むねの 上を こえて 奥へ（むねの 線の 上に 小さく 見える）
    wires(x, [G.t(1.62, 0.76), G.t(1.76, 0.93), G.m(1.95, 0.6), G.m(2.4, 0.02), G.m(6.0, 0.0), [700, 396], PLUG[0]], 1, wa);
    // 奥の パッド（左の わきの 下。体の むこうがわ なので、はしが 少し 見える）
    wires(x, [G.t(2.6, 0.7), G.m(2.8, 0.4), G.m(3.0, 0.05), G.m(3.4, 0.01), G.m(6.5, 0.0), [720, 394], PLUG[1]], 1, wa);
    pad(x, pF, H, '#e6dfcf');
    // くつ（奥の 足 → 手前の 足）→ ジャージ → 首 → 体操服
    shoe(x, G, 0.07, 0.045, '#dcd7cc', 'rgba(34,48,92,0.75)');
    shoe(x, G, 0, 0, '#f6f3ec', INK);
    var PP = G.L(PANTS); blob(x, PP, PANT, INK, 2, 280, 0.6);
    hatch(x, PP, 'rgba(14,20,44,0.28)', 13, G.m(3.4, 0)[0], G.m(7.2, 0)[0] + 30, G.g - 0.75 * H, G.g + 2, 22);
    curve(x, G.L(STRIPE), 'rgba(246,242,232,0.85)', 1.6, 282, 0.4); curve(x, G.L(STRIPE, false, -0.045), 'rgba(246,242,232,0.85)', 1.6, 283, 0.4);
    curve(x, G.L([[5.3, 0.30], [5.42, 0.36], [5.36, 0.44]]), 'rgba(10,16,40,0.55)', 1.2, 284, 0.3, 1); // ひざの しわ
    var nk = G.L(NECK); blob(x, nk, SKINP, null, 0, 286, 0.3);
    curve(x, G.L([[0.97, 0.60], [1.16, 0.645], [1.33, 0.636]]), SKL, 1.4, 287, 0.3, 1);
    var SP = G.L(SH_T, true).concat(G.L(SH_B)); blob(x, SP, SHIRT, INK, 2.1, 290, 0.6);
    hatch(x, SP, 'rgba(90,97,122,0.16)', 17, G.m(1.1, 0)[0], G.m(3.7, 0)[0] + 40, G.g - 1.0 * H, G.g + 2, 40);
    curve(x, G.L([[2.75, 0.62], [3.0, 0.55], [3.3, 0.58]]), 'rgba(90,97,122,0.5)', 1.2, 292, 0.4); // おなかの しわ
    curve(x, G.L([[3.56, 0.66], [3.6, 0.38], [3.57, 0.04]]), 'rgba(34,48,92,0.6)', 1.3, 293, 0.4); // すその 線
    curve(x, G.L([[1.29, 0.6], [1.31, 0.632], [1.36, 0.655]], true), TRIM, 0.04 * H, 294, 0.2, 1); // えり（のどの 下に 色の 線が すこし。首の まわりは 肩に かくれる）
    // むねの 中の 心臓（うすい 赤ペン）。押すと ちぢむ
    if (o.heart > 0.01) { var hc = G.m(2.1, 0.52 - G.dip * 0.6); x.save(); x.globalAlpha = o.a * o.heart; x.translate(hc[0], hc[1]); x.scale(1 - 0.2 * p, 1 - 0.3 * p); x.strokeStyle = 'rgba(216,64,44,0.6)'; x.lineWidth = 2; K.heart(x, 0.15 * H, function (q) { return K.hash(q, BOIL, 21); }); x.stroke(); x.restore(); }
    // 頭（目は とじている。顔色は すこし 青白い）
    head(x, G.x0 + 0.5 * H, G.g - 0.5 * H, H, -Math.PI / 2, { skin: SKINP, blush: 0, lip: '#a87064' });
    // 手前の うで（右うで。体の よこの 地面に のびている）
    sideArm(x, G, { skin: SKINP, slvCol: SHIRT, trim: TRIM });
    // 手前の パッド（右の さこつの 下）と コード（肩を こえて 地面へ、地面を とおって 箱へ）
    pad(x, pN, H, '#f7f1e2');
    x.restore();
  }
  // 上から おす 両手（ミチの 体の むこうに ひざを ついた 人を、前から 見た 形）
  //   ひじは まっすぐ・肩は 手の 真上（左右の 肩の まん中が 手の 上）。下の 手の つけねが むねの 骨の 下半分に のり、上の 手の 指が 下の 手の 指の 間に 入る
  //   大人の うで: 手くび〜肩 2.6H・肩はば 1.6H（H は ミチの 頭）。上の ほうは 紙に とける
  var BH = [[-0.23, -0.015], [-0.245, -0.1], [-0.2, -0.19], [0.2, -0.19], [0.245, -0.1], [0.23, -0.015], [0.12, 0.004], [-0.12, 0.004]];
  var TH = [[-0.215, -0.12], [-0.225, -0.24], [-0.15, -0.32], [0.15, -0.32], [0.225, -0.24], [0.215, -0.12], [0.0, -0.13]];
  var BTH = [[-0.2, -0.13], [-0.285, -0.105], [-0.305, -0.05], [-0.26, -0.025], [-0.215, -0.05]], TTH = [[0.19, -0.27], [0.27, -0.245], [0.3, -0.18], [0.265, -0.155], [0.205, -0.18]];
  function pressArms(x, o) {
    if (o.a <= 0.01) return; var G = GC, H = G.H, c = G.t(G.pu, 0.893), i, sd, sl = o.sl, sk = o.skin, sk2 = o.skin2;
    x.save(); x.globalAlpha = o.a; x.lineCap = 'round'; x.lineJoin = 'round';
    for (sd = -1; sd <= 1; sd += 2) {
      var W = [c[0] + sd * 0.12 * H, c[1] - 0.26 * H], S = [c[0] + sd * 0.8 * H, c[1] - 2.75 * H], E = lp(W, S, 0.46), K1 = lp(W, S, 0.34);
      blob(x, tube([lp(W, S, -0.02), lp(W, S, 0.18), K1], [0.25 * H, 0.29 * H, 0.33 * H]), sk, SKL, 1.5, 310 + sd * 3, 0.5, 1); // 前腕（はだ）
      var g = x.createLinearGradient(0, S[1], 0, S[1] + 1.25 * H); g.addColorStop(0, rgba(sl, 0)); g.addColorStop(1, rgba(sl, 0.96));
      var gi = x.createLinearGradient(0, S[1], 0, S[1] + 1.25 * H); gi.addColorStop(0, 'rgba(34,48,92,0)'); gi.addColorStop(1, INK);
      blob(x, tube([lp(W, S, 0.3), E, S], [0.44 * H, 0.43 * H, 0.47 * H]), g, gi, 2, 320 + sd * 3, 0.6, 1); // そで（ひじの すぐ 下まで まくって いる）
      for (i = 0; i < 2; i++) { var f0 = lp(W, S, 0.36 + i * 0.07); curve(x, [[f0[0] - 0.19 * H, f0[1] + 2], [f0[0], f0[1] + 4 - i], [f0[0] + 0.19 * H, f0[1] + 1]], 'rgba(20,26,50,0.45)', 1.2, 324 + i + sd, 0.4); } // まくった しわ
    }
    function R(A) { return sc(A, H, c[0], c[1]); }
    blob(x, R(BH), sk2, SKL, 1.5, 330, 0.4, 1); // 下の 手（指は 上の 手の 指の 間）
    blob(x, R(BTH), sk2, SKL, 1.3, 331, 0.3, 1);
    blob(x, R(TH), sk, SKL, 1.5, 332, 0.4, 1); // 上の 手
    for (i = 0; i < 4; i++) { var fx = -0.15 + i * 0.1; blob(x, R(tube([[fx, -0.17], [fx + 0.004, -0.045]], [0.088, 0.08])), sk, SKL, 1.1, 340 + i, 0.25, 1); }
    blob(x, R(TTH), sk, SKL, 1.3, 335, 0.3, 1);
    curve(x, R([[-0.2, -0.235], [0.0, -0.25], [0.2, -0.235]]), 'rgba(163,114,95,0.55)', 1, 336, 0.3); // ゆびの つけね
    x.restore();
    // はじめの 1回までは、赤ペンの 下むき 矢じるし（メトロノームに あわせて）
    if (o.hint > 0.01) { var ax = c[0] + 1.25 * H, ay = 214 + 10 * o.beat; x.save(); x.globalAlpha = o.a * o.hint; x.strokeStyle = RPEN; x.lineWidth = 3.2; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(ax, ay - 34); x.lineTo(ax, ay + 18); x.stroke(); x.beginPath(); x.moveTo(ax - 12, ay + 6); x.lineTo(ax, ay + 20); x.lineTo(ax + 12, ay + 6); x.stroke(); x.restore(); }
  }

  // ---------- 病院の ベッドの ミチ（まくらに 頭・ふとんは むねまで・右うでは ふとんの 上）----------
  //   ねた ミチと 同じ 体の きまり（H だけ 小さい）。頭は まくらで 少し 上がり、あごが むねの ほうへ 引く
  var GH = rig({ x0: 152, g: 396, H: 58 });
  var GOWN_T = [[1.30, 0.62], [1.45, 0.70], [1.62, 0.79], [1.82, 0.86], [2.05, 0.91], [2.25, 0.905]], GOWN_B = [[2.3, 0.4], [2.25, 0.0], [1.6, 0.0], [1.26, 0.0], [1.15, 0.1], [1.13, 0.24]];
  var BL_T = [[1.96, 1.0], [2.2, 0.985], [2.45, 0.91], [2.75, 0.81], [3.1, 0.77], [3.5, 0.79], [3.9, 0.73], [4.5, 0.66], [5.1, 0.60], [5.4, 0.59], [6.0, 0.51], [6.6, 0.47], [6.95, 0.52], [7.2, 0.67], [7.42, 0.80], [7.62, 0.78], [7.82, 0.6], [7.98, 0.3], [8.06, 0.05]];
  var BL_B = [[8.08, -0.24], [7.0, -0.265], [6.0, -0.24], [5.0, -0.27], [4.0, -0.25], [3.0, -0.27], [2.0, -0.25], [1.95, 0.3]];
  var NECKH = [[0.80, 0.47], [0.92, 0.76], [1.02, 0.84], [1.18, 0.75], [1.34, 0.645], [1.30, 0.42], [1.2, 0.3], [1.0, 0.40]]; // 首の 厚み 0.45H ほど
  var ARMH = [[1.36, 0.32], [1.95, 0.25], [2.62, 0.20], [3.18, 0.2], [3.66, 0.21]], SLVH = [[1.24, 0.30], [1.6, 0.28], [1.97, 0.255]];
  var IVA = [918, 218]; // 点滴の しずくの 下（管の 出口）
  // ia: 体の 中の 機械の こさ（「機械を いれた」の 字に あわせて 出る）
  function bedMichi(x, ia) {
    var G = GH, H = G.H, i; G.rise = 0.014 * (0.5 - 0.5 * Math.cos(t * Math.PI * 2 / 4.2)); G.bump = 0.035 * ia; // ゆっくり 息を して いる
    x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
    // ベッド: 頭の いた・足の いた → マットレス → わく・あし
    var hb = [[95, 436], [94, 346], [97, 336], [105, 334], [108, 341], [108, 436]], fb = [[621, 436], [621, 362], [624, 355], [631, 354], [634, 360], [634, 436]];
    [hb, fb].forEach(function (P, j) { x.fillStyle = '#dde1e4'; path(x, P, 120 + j, 0.6, true); x.fill(); x.strokeStyle = INK; x.lineWidth = 1.8; x.stroke(); });
    x.fillStyle = '#c3cad2'; path(x, [[100, 413], [628, 413], [628, 423], [100, 423]], 123, 0.6, true); x.fill(); x.strokeStyle = INK; x.lineWidth = 1.6; x.stroke();
    [150, 586].forEach(function (lx, j) { x.strokeStyle = PEN; x.lineWidth = 3; path(x, [[lx, 423], [lx, 431]], 125 + j, 0.4); x.stroke(); x.lineWidth = 1.6; x.beginPath(); x.arc(lx, 434, 3.4, 0, 7); x.stroke(); });
    var mt = [[107, 398], [110, 395], [618, 395], [621, 399], [621, 413], [107, 413]]; x.fillStyle = SHEET; path(x, mt, 127, 0.6, true); x.fill(); x.strokeStyle = INK; x.lineWidth = 1.7; x.stroke();
    // まくら（頭の 重みで まん中が へこむ）
    var pw = G.L([[-0.62, 0.0], [-0.70, 0.16], [-0.62, 0.34], [-0.32, 0.40], [0.02, 0.38], [0.3, 0.32], [0.7, 0.32], [1.0, 0.34], [1.17, 0.27], [1.2, 0.1], [1.12, 0.0]]);
    blob(x, pw, '#fbf9f4', INK, 1.6, 130, 0.5); curve(x, G.L([[-0.55, 0.2], [0.2, 0.17], [1.08, 0.15]]), 'rgba(90,97,122,0.35)', 1, 131, 0.4);
    // 首 → ねまき（むねから 上）→ ふとん
    blob(x, G.L(NECKH), SKIN, null, 0, 132, 0.3); curve(x, G.L([[0.97, 0.82], [1.16, 0.755], [1.33, 0.646]]), SKL, 1.3, 133, 0.3, 1);
    var gp = G.L(GOWN_T, true).concat(G.L(GOWN_B)), gq = blob(x, gp, GOWN, GOWNL, 1.7, 134, 0.5);
    x.save(); trace(x, gp, true); x.clip(); x.fillStyle = 'rgba(95,117,148,0.35)'; for (i = 0; i < 18; i++) { var d = G.m(1.15 + (i % 6) * 0.2 + (Math.floor(i / 6) % 2) * 0.1, 0.12 + Math.floor(i / 6) * 0.26); x.beginPath(); x.arc(d[0], d[1], 1.3, 0, 7); x.fill(); } x.restore();
    curve(x, G.L([[1.315, 0.628], [1.25, 0.45], [1.17, 0.24]], true), '#93a9c4', 0.04 * H, 135, 0.3, 1); // えり
    implant(x, G, ia, gq);
    var bp = G.L(BL_T, true).concat(G.L(BL_B)); blob(x, bp, '#f1ece2', INK, 1.9, 136, 0.6);
    hatch(x, bp, 'rgba(150,140,120,0.16)', 15, G.m(1.9, 0)[0], G.m(8.1, 0)[0] + 30, G.g - 1.05 * H, G.g + 18, 26);
    [[[3.2, 0.7], [3.35, 0.3], [3.3, -0.2]], [[5.05, 0.56], [5.2, 0.15], [5.12, -0.22]], [[6.6, 0.44], [6.75, 0.1], [6.7, -0.2]]].forEach(function (L, j) { curve(x, G.L(L, true), 'rgba(110,104,90,0.4)', 1.2, 137 + j, 0.4); }); // ふとんの しわ
    blob(x, G.L([[1.95, 1.0], [2.12, 0.99], [2.16, 0.6], [2.14, -0.25], [1.96, -0.25], [1.94, 0.4]], true), '#faf7f1', 'rgba(34,48,92,0.6)', 1.4, 140, 0.4, 1); // ふとんの 折りかえし
    // 頭（まくらの へこみに のる。ほおの 赤みが もどって いる）
    head(x, G.x0 + 0.5 * H, G.g - 0.8 * H, H, -Math.PI / 2 + 0.16, { skin: SKIN, blush: 0.7, bed: true });
    // ふとんの 上の 右うで（ねまきの 半そで）
    sideArm(x, G, { skin: SKIN, slvCol: GOWN, slvInk: 'rgba(95,117,148,', arm: ARMH, slv: SLVH, handUp: 0.1 });
    // 点滴: 手の こうの テープから、管が 点滴へ
    var tp = G.m(3.93, 0.28); x.save(); x.translate(tp[0], tp[1]); x.rotate(-0.06); x.fillStyle = 'rgba(252,250,244,0.95)'; path(x, [[-0.09 * H, -0.05 * H], [0.09 * H, -0.05 * H], [0.09 * H, 0.05 * H], [-0.09 * H, 0.05 * H]], 142, 0.4, true); x.fill(); x.strokeStyle = 'rgba(90,97,122,0.7)'; x.lineWidth = 1.1; x.stroke(); x.restore();
    x.strokeStyle = PEN; x.lineWidth = 1.4; x.beginPath(); x.moveTo(tp[0] + 0.08 * H, tp[1] - 0.01 * H); x.bezierCurveTo(660, 392, 921, 404, IVA[0], IVA[1]); x.stroke(); // 画面の かどに かからない よう、下を とおる
    x.restore();
  }
  // 体の 中に いれた 小さな 機械: 左の さこつの 下（体の 奥がわ）。ねまきの 下に、平たい 四角が うっすら。出た ときだけ すこし 光る
  //   gq: ねまきの 形（この 中だけに 描く。体の 外へ はみ出さない）
  function implant(x, G, a, gq) {
    if (a <= 0.01) return; var H = G.H, c = G.t(1.66, 0.69), w = 0.15 * H, h = 0.045 * H, p = pulse(), since = Math.max(0, hNow() - T.h.kikai - 0.6);
    x.save(); trace(x, gq, true); x.clip(); x.globalAlpha = a; x.translate(c[0], c[1]); x.rotate(-0.41);
    var hi = 0.1 + 0.35 * Math.exp(-since / 2.5); x.fillStyle = 'rgba(255,196,150,' + hi + ')'; x.beginPath(); x.ellipse(0, 0, w * 1.9, h * 3.2, 0, 0, 7); x.fill(); // 出た ときだけ、まわりが すこし あたたかい 色
    blob(x, [[-w, -h], [w, -h], [w, h], [-w, h]], 'rgba(226,234,243,0.9)', 'rgba(80,100,132,0.75)', 1.1, 111, 0.3, 1);
    x.restore();
    Sc.glow(c[0], c[1], 20 + 6 * p, '#ffc080', a * (0.06 + 0.22 * Math.exp(-since / 2) + 0.05 * p));
  }
  function pressAmt() {
    var p = 0, s;
    if (st.lastTap > -50) { s = t - st.lastTap; if (s >= 0 && s < 0.34) p = Math.pow(Math.sin(Math.PI * s / 0.34), 1.2); }
    if (st.tk0 != null && t >= st.tk0 + 0.6) { s = (t - st.tk0 - 0.6) % T.beat; if (s < 0.34) p = Math.max(p, Math.pow(Math.sin(Math.PI * s / 0.34), 1.2)); }
    return p;
  }
  // はやさの 目もり（半円。100〜120 に 黄色い しるし）
  function meter(x, cx, cy, r, a, e) {
    if (a <= 0.01) return; var i;
    function ang(b) { return Math.PI + K.clamp((b - 60) / 100, 0, 1) * Math.PI; }
    x.save(); x.globalAlpha = a; x.lineCap = 'round';
    var bp = 0.5 + 0.5 * Math.cos(((e - T.tick0) / T.beat) * Math.PI * 2);
    x.strokeStyle = 'rgba(246,200,70,' + (0.5 + 0.2 * bp) + ')'; x.lineWidth = 16; x.beginPath(); x.arc(cx, cy, r, ang(100), ang(120)); x.stroke();
    x.strokeStyle = PEN; x.lineWidth = 2; x.beginPath(); for (i = 0; i <= 40; i++) { var an = Math.PI + Math.PI * i / 40, rr = r + J(i, 91, 1.4); if (i) x.lineTo(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr); else x.moveTo(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr); } x.stroke();
    for (i = 60; i <= 160; i += 20) { var a2 = ang(i), r0 = r - 7, r1 = r + 7; x.lineWidth = i === 100 || i === 120 ? 2.4 : 1.4; x.strokeStyle = i === 100 || i === 120 ? RPEN : PEN; x.beginPath(); x.moveTo(cx + Math.cos(a2) * r0, cy + Math.sin(a2) * r0); x.lineTo(cx + Math.cos(a2) * r1, cy + Math.sin(a2) * r1); x.stroke(); }
    txt(x, '100', cx + Math.cos(ang(100)) * (r + 22), cy + Math.sin(ang(100)) * (r + 22), 17, { col: RPEN, halo: 5 }); txt(x, '120', cx + Math.cos(ang(120)) * (r + 22), cy + Math.sin(ang(120)) * (r + 22), 17, { col: RPEN, halo: 5 });
    var na = ang(st.bpmShow); x.strokeStyle = INK; x.lineWidth = 3.2; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(na) * (r - 10) + J(1, 92, 1), cy + Math.sin(na) * (r - 10) + J(2, 92, 1)); x.stroke();
    x.fillStyle = INK; x.beginPath(); x.arc(cx, cy, 5, 0, 7); x.fill();
    x.restore();
  }
  var JA1 = ['', 'いち', 'に', 'さん', 'し', 'ご', 'ろく', 'なな', 'はち', 'きゅう'], EN1 = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  var EN10 = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  function word(n) {
    if (EN()) { if (n < 10) return EN1[n]; if (n < 20) return EN10[n - 10]; return (n < 30 ? 'twenty' : 'thirty') + (n % 10 ? '-' + EN1[n % 10] : ''); }
    var tn = Math.floor(n / 10), one = n % 10; return (tn ? (tn > 1 ? JA1[tn] : '') + 'じゅう' : '') + JA1[one];
  }

  // ---------- 場面ごとの 字と 絵（上に かさねる）。k: こさ（場面が かわる時に うすれる）----------
  function overCollapse(x, e, k) {
    var en = EN();
    hand(x, LN('run'), e, 0.2, 44, 40, 22, { align: 'left', col: PEN, k: k * (1 - ease((e - 3.6) / 0.8)), halo: 6 });
    var sh = st.shake * 3; hand(x, LN('michi'), e, T.michi, 330 + J(1, 101, sh), 160 + J(2, 101, sh), en ? 56 : 64, { cps: 10, k: k, rot: -0.04 });
    hand(x, LN('dareka'), e, T.dareka, 640, 112, en ? 26 : 30, { cps: 12, col: PEN, k: k, rot: 0.02 });
  }
  function overAnalyze(x, e, k) {
    var en = EN(), s1 = LN('touch'), sz = en ? 26 : 28, w = textW(x, s1, sz);
    speaker(x, 480 - w / 2 - 34, 66, 12, k * K.clamp((e - 0.2) / 0.3, 0, 1));
    hand(x, s1, e, 0.3, 480, 66, sz, { k: k }); hand(x, LN('ecg'), e, 1.0, 480, 106, sz, { k: k });
    var ik = inputKind(), hs = LN(ik === 't' ? 'hands_t' : ik === 'k' ? 'hands_k' : 'hands_m'), hz = en ? 38 : 46;
    hand(x, hs, e, 0.6, 430, 432, hz, { k: k, cps: 16 });
    if (e > 0.9) { var hw = textW(x, hs, hz), u = ease((e - 0.9) / 0.6), i; x.save(); x.globalAlpha = k; x.strokeStyle = RPEN; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath(); for (i = 0; i <= 30 * u; i++) { var px = 430 - hw / 2 + hw * i / 30, py = 462 + Math.sin(i * 0.8) * 2 + J(i, 102, 1.4); if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.stroke(); x.restore(); }
    analyzeRing(x, k * K.clamp(e / 0.5, 0, 1));
    var we = t - st.warnT; if (we < T.warn) { var wa = 1 - ease((we - T.warn + 0.5) / 0.5), jj = 6 * (1 - K.clamp(we / 0.5, 0, 1)); hand(x, LN('dont'), we, 0, 480 + J(3, 103, jj), 204 + J(4, 103, jj), en ? 58 : 66, { col: RPEN, k: k * wa, cps: 40, halo: 12 }); }
  }
  function overShock(x, e, k) {
    var en = EN(); hand(x, LN('need'), e, T.sh1, 480, 66, en ? 30 : 32, { k: k }); hand(x, LN('press'), e, T.sh2, 480, 110, en ? 28 : 30, { k: k, col: RPEN });
    x.save(); x.globalAlpha = k; shockButton(x, e); x.restore();
  }
  function overCpr(x, e, k) {
    var en = EN(), ik = inputKind();
    hand(x, LN('cpr'), e, 0.2, 480, 58, en ? 30 : 32, { k: k }); hand(x, LN('kotsu'), e, 0.8, 480, 100, en ? 24 : 27, { k: k, col: RPEN }); hand(x, LN('dokun'), e, 2.2, 480, 138, en ? 19 : 21, { k: k * (1 - ease((st.count - 8) / 2)), col: PEN });
    hand(x, LN(ik === 't' ? 'how_t' : ik === 'k' ? 'how_k' : 'how_m'), e, 1.2, 330, 446, en ? 22 : 24, { k: k * (1 - ease((st.count - 2) / 1)), col: PEN });
    var ca = k * K.clamp((e - 0.5) / 0.4, 0, 1);
    if (ca > 0.01) {
      var n = st.count, pop = st.lastTap > -50 ? Math.max(0, 1 - (t - st.lastTap) / 0.25) : 0;
      x.save(); x.globalAlpha = ca; x.translate(770, 196); x.scale(1 + 0.12 * pop, 1 + 0.12 * pop); txt(x, String(n), 0, 0, 84, { col: n ? INK : 'rgba(90,97,122,0.5)', halo: 10 }); x.restore();
      txt(x, '/ ' + T.n, 836, 214, 22, { col: PEN, alpha: ca, align: 'left', halo: 5 });
      if (n) txt(x, word(n), 770, 258, en ? 22 : 24, { col: PEN, alpha: ca, halo: 6 });
      meter(x, 770, 390, 70, ca, e);
      var fb = fbNow(); if (fb) { var fc = fb === 'good' ? INK : RPEN, fs = LN(fb), fz = en ? 26 : 30; txt(x, fs, 770, 436, fz, { col: fc, alpha: ca, halo: 8 }); if (fb === 'good') { var fw = textW(x, fs, fz); x.save(); x.globalAlpha = ca * 0.85; x.strokeStyle = RPEN; x.lineWidth = 2.4; x.beginPath(); x.ellipse(770, 436, fw / 2 + 18, 24, -0.03, 0.3, 6.9); x.stroke(); x.restore(); } }
    }
  }
  function overTakeover(x, e, k) {
    var en = EN(); if (e < 0.6) overCpr(x, t - st.prevP0, k * (1 - e / 0.6));
    hand(x, LN('sensei'), e, 0.4, 480, 96, en ? 32 : 36, { k: k, cps: 10 });
    var sp = (e % 1.3) / 1.3, sa = K.clamp((e - 0.5) / 2.5, 0, 1) * 0.3 * k; Sc.glow(sp < 0.5 ? -20 : 980, 250, 280, '#ff4a3a', sa * (0.6 + 0.4 * Math.sin(sp * Math.PI * 2)));
  }
  function overHospital(x, h, k) {
    var en = EN(), z = en ? 25 : 28;
    hand(x, LN('nagi'), h, T.h.nagi, 480, 466, z, { k: k, cps: 9, e1: T.h.byoki - 0.3 });
    hand(x, LN('byoki'), h, T.h.byoki, 480, 466, z + 2, { k: k, cps: 8, e1: T.h.kikai - 0.3 });
    hand(x, LN('kikai'), h, T.h.kikai, 480, 470, z - 2, { k: k, cps: 10, e1: T.h.toshi - 0.4 });
    var ta = ease((h - T.h.toshi) / 1.2) * k; if (ta > 0) { var s = LN('toshi'), tz = en ? 26 : 30, tw = textW(x, s, tz); txt(x, s, 910, 498, tz, { col: RPEN, alpha: ta, align: 'right', halo: 8 }); x.save(); x.globalAlpha = ta * 0.8; x.strokeStyle = RPEN; x.lineWidth = 2; x.beginPath(); x.moveTo(910 - tw, 520); x.lineTo(910, 518); x.moveTo(910 - tw + 6, 525); x.lineTo(910 - 4, 524); x.stroke(); x.restore(); }
  }
  // 病院の 画面のわく（夜の 病室の 色を うすく）と、右の 点滴
  function monitor(x, a) {
    x.save(); x.globalAlpha = a; x.fillStyle = 'rgba(30,44,86,0.13)'; x.fillRect(0, 0, C.W, C.H); x.lineJoin = 'round'; x.lineCap = 'round';
    // 画面は かべの 上（下の ふちは ベッドの ミチより 上。ミチが 画面の 中に いるように 見えない）
    x.strokeStyle = INK; x.lineWidth = 2.6; path(x, [[70, 150], [858, 146], [861, 316], [67, 320]], 51, 1.6, true); x.stroke();
    x.lineWidth = 1.2; x.globalAlpha = a * 0.55; path(x, [[82, 160], [848, 157], [850, 306], [79, 309]], 53, 1.6, true); x.stroke(); x.globalAlpha = a;
    // 点滴（ぼう・ふくろ・しずく・管）
    x.strokeStyle = PEN; x.lineWidth = 2.2; path(x, [[916, 96], [918, 420]], 54, 1); x.stroke(); path(x, [[898, 104], [936, 102]], 55, 1); x.stroke();
    x.fillStyle = 'rgba(236,242,246,0.92)'; path(x, [[902, 116], [932, 114], [936, 178], [918, 190], [900, 178]], 56, 1, true); x.fill(); x.strokeStyle = INK; x.lineWidth = 1.8; x.stroke();
    x.fillStyle = 'rgba(160,190,220,0.45)'; path(x, [[904, 150], [934, 149], [935, 177], [918, 188], [901, 177]], 57, 0.8, true); x.fill();
    x.strokeStyle = INK; x.lineWidth = 1.4; path(x, [[913, 196], [923, 196], [922, 216], [914, 216]], 58, 0.6, true); x.stroke();
    var dp = (t * 0.9) % 1; x.fillStyle = 'rgba(120,160,205,0.9)'; x.beginPath(); x.arc(918, 199 + dp * 13, 1.8, 0, 7); x.fill();
    x.restore(); // 管は bedMichi が 描く（ミチの 手の こうまで）
  }

  // ---------- 出す ----------
  // 終章の flatGlow は つかわない: この場面の 絵は すきとおっていて（紙は 下の 景色）、黒い 光の 地が 紙を 灰色に する。2D の 光は scene.js の flat() が 足す
  function present(x, clock) { void x; Sc.present({ cam: 0, A: K.THEMES.blank, time: clock, boil: Math.floor(clock * 8), view: [480, 270, 1], nowX: -9999, reveal: 1, sat: 1 }); }
  function overOf(ph) { return ph === 'collapse' ? overCollapse : ph === 'analyze' ? overAnalyze : ph === 'shock' ? overShock : ph === 'cpr' ? overCpr : ph === 'takeover' ? overTakeover : null; }
  F.draw = function (clock) {
    if (!D || !K.THEMES || !K.THEMES.blank) return; BOIL = Math.floor((clock || 0) * 8);
    var x = Sc.begin2d(), ph = ended ? 'hospital' : st.ph, e = t - st.p0, inH = st.h0 != null, sh = st.shake * 7;
    x.save(); if (sh > 0.05) x.translate(J(1, 7, sh), J(2, 7, sh));
    if (inH) monitor(x, 1);
    // ふちが くらく ゆれる（たおれた時・しらべる 間）
    var vg = !inH ?K.clamp((t - T.vf) / 0.6, 0, 1) * (st.ph === 'cpr' || st.ph === 'takeover' ? 0.5 : 1) : 0; if (vg > 0) { var g = x.createRadialGradient(480, 270, 230, 480, 270, 600); g.addColorStop(0, 'rgba(30,26,60,0)'); g.addColorStop(1, 'rgba(30,26,60,' + (0.16 + 0.1 * st.shake) * vg + ')'); x.fillStyle = g; x.fillRect(-20, -20, C.W + 40, C.H + 40); }
    // 下に 描く もの: ねた ミチ（AED が 来てから）・おす 両手・AED の 箱
    var da = st.ph === 'analyze' ? ease(e / 0.6) : st.ph === 'shock' ? 1 : st.ph === 'cpr' && e < 0.6 ? 1 - e / 0.6 : 0;
    if (!inH && (st.ph === 'analyze' || st.ph === 'shock' || st.ph === 'cpr' || st.ph === 'takeover')) {
      var ga = st.ph === 'analyze' ? da : st.ph === 'takeover' ? 1 - ease((e - (T.take - 1.2)) / 0.8) : 1, pr = pressAmt(), cpr = st.ph === 'cpr' || st.ph === 'takeover';
      var tw = st.shockT != null && t >= st.shockT ? gs(t - st.shockT - 0.06, 0.07) : 0; // 電気ショックで 体が 一回 はねる
      var mo = { a: 1, p: pr, wa: ga > 0.01 ? Math.min(1, da / ga) : 0, tw: tw, heart: cpr ? (st.ph === 'cpr' ? ease(e / 0.6) : 1) : 0 }, ao = null;
      if (cpr) {
        var ca = st.ph === 'cpr' ? ease(e / 0.6) : ga, tf = st.ph === 'takeover' ? ease((e - 0.6) / 0.8) : 0, s0 = [52, 72, 130], s1 = [104, 110, 96], k0 = [242, 213, 189], k1 = [226, 190, 160];
        var sl = [0, 1, 2].map(function (i) { return Math.round(s0[i] + (s1[i] - s0[i]) * tf); }), sk = [0, 1, 2].map(function (i) { return Math.round(k0[i] + (k1[i] - k0[i]) * tf); }), bf = Math.exp(-(((e - T.tick0) % T.beat + T.beat) % T.beat) * 6);
        ao = { a: 1, sl: sl, skin: rgba(sk, 1), skin2: rgba([sk[0] - 10, sk[1] - 14, sk[2] - 14], 1), hint: st.ph === 'cpr' && st.count === 0 ? K.clamp((e - 1.2) / 0.4, 0, 1) : 0, beat: bf };
      }
      // せんせいの 場面の 終わりは、ミチと 両手を いっしょに うすく。むねを おす はじめは、両手だけ うすく 出る
      var together = ao && st.ph === 'takeover';
      faded(x, ga, function (lx, k) { mo.a = k; lyingMichi(lx, mo); if (together) { ao.a = k; pressArms(lx, ao); } });
      if (ao && !together) faded(x, ca, function (lx, k) { ao.a = k; pressArms(lx, ao); });
    }
    device(x, da);
    if (inH) bedMichi(x, ease((hNow() - T.h.kikai - 0.6) / 1.0));
    // 赤い 線と てん
    drawLine(x, inH ? 96 : 30, inH ? st.h0 : -1e9);
    // 上に かさねる 字
    if (inH) overHospital(x, hNow(), 1);
    else { var f = overOf(ph); if (f) f(x, e, 1); var pe = t - st.p0; if (st.prevPh && pe < 0.45 && st.prevPh !== 'takeover') { var pf = overOf(st.prevPh); if (pf && st.prevPh !== 'cpr') pf(x, t - st.prevP0, 1 - pe / 0.45); } }
    x.restore();
    // 白い 光（電気ショック）・紙の 色で かわる
    if (st.flash > 0) { x.fillStyle = 'rgba(255,253,246,' + Math.min(1, st.flash * 1.1) + ')'; x.fillRect(0, 0, C.W, C.H); }
    var fo = 0; if (st.ph === 'takeover') fo = ease((e - (T.take - 1.0)) / 1.0); if (inH) fo = Math.max(fo, 1 - ease((t - st.h0) / 1.2)); if (t < 0.6) fo = Math.max(fo, 1 - t / 0.6);
    if (fo > 0) { x.fillStyle = 'rgba(244,236,216,' + fo + ')'; x.fillRect(0, 0, C.W, C.H); }
    present(x, clock || 0);
  };
})(typeof window !== 'undefined' ? window : globalThis);
