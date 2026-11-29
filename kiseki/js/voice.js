// ミチの声。K.voice.say(文字列) で、その字に合う声を鳴らす。
// - 声は voice/ja/*.mp3・voice/en/*.mp3。HTMLAudio で鳴らす（file:// でも鳴る。fetch・XHR・WebAudio の MediaElementSource は使わない）
// - 行と声は、表示の字そのもので結ぶ（K.VOICE_LINES、voice_lines.js。空白や記号の違いは丸める）
// - 遊びの中の書き込み・お題・返事は、K.audio.ev の 'memo'・'ask'・'reply' を上から包んで受け、字が画面に出た時に言う
// - 声が出ている間は曲を少し下げる（約 3.6dB）。声の大きさは設定の効果音（K.save.set.sfx）に従う
// - 同時に二つは鳴らさない。新しいほうを優先、ただし大事な行（いま鳴っている行より大事さが上）は切らずに、終わってから言う
(function (root) {
  'use strict';
  var K = root.K = root.K || {};
  var V = K.voice = { base: 'voice/', gain: 1.0, duckTo: 0.66, log: [], cur: null };
  var lastKey = '', lastT = -9, queued = null, pend = [], cut = {}, seenMemo = null, ticking = false;

  function now() { return (root.performance && performance.now ? performance.now() : Date.now()) / 1000; }
  // 鍵: NFKC → 小文字 → 文字と数字だけ（voice_build.py の key_of と同じ）
  function key(s) { try { return String(s == null ? '' : s).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''); } catch (e) { return String(s || '').toLowerCase().replace(/[\s　、。，．,.!！?？…‥・「」『』（）()\-—~〜♪↑↓:：;；'"’‘“”]/g, ''); } }
  V.key = key;
  function raw(s) { try { return String(s == null ? '' : s).normalize('NFKC').toLowerCase().replace(/\s+/g, ''); } catch (e) { return String(s || ''); } }
  // 同じ鍵の行が二つあるとき（「ママ」と「……ママ？」）は、記号つきの字が同じほう → 問いかどうかが同じほう → 一つめ
  function pickOf(list, s) {
    if (!list || !list.length) return null;
    var r = raw(s), q = /[?？][.…\s]*$/.test(r), i;
    for (i = 0; i < list.length; i++) if (list[i][3] === r) return list[i];
    for (i = 0; i < list.length; i++) if (/[?？][.…\s]*$/.test(list[i][3] || '') === q) return list[i];
    return list[0];
  }
  function find(k, s) {
    var T = K.VOICE_LINES || {}, lang = K.lang === 'en' ? 'en' : 'ja', other = lang === 'en' ? 'ja' : 'en', e;
    if (T[lang] && (e = pickOf(T[lang][k], s))) return { lang: lang, e: e };
    if (T[other] && (e = pickOf(T[other][k], s))) return { lang: other, e: e };
    return null;
  }
  V.has = function (s) { s = s && typeof s === 'object' ? K.T(s.ja, s.en) : s; return !!find(key(s), s); };
  function vol() {
    var s = K.save && K.save.set && K.save.set.sfx != null ? K.save.set.sfx : (K.audio && K.audio.vol ? K.audio.vol.sfx : 0.9);
    return Math.max(0, Math.min(1, +s || 0)) * V.gain;
  }
  // 曲を少し下げる（audio.js の duck を借りる。もっと深く下げている最中なら、触らない）
  // 曲が music.js（Suno の mp3）のときは、K.music.duck で同じだけ下げる
  function duck(sec) {
    var A = K.audio, M = K.music;
    try { if (A && A.ctx && A.duck && A.duckG && A.duckG.gain.value > V.duckTo - 0.04) A.duck(V.duckTo, Math.max(0.3, sec)); } catch (e) { /* 曲がなくても声は出す */ }
    try { if (M && M.duck && M.playing && M.playing()) M.duck(20 * Math.log(V.duckTo) / Math.LN10, Math.max(0.3, sec)); } catch (e) { /* */ }
  }
  function stop(c, why) {
    if (!c || c.done) return; c.done = true; c.cut = why || 'cut';
    try { c.a.pause(); } catch (e) { /* */ }
    if (why === 'new') cut[c.k] = now();
  }
  function start(hit, k, pri, text) {
    var a = document.createElement('audio'), c = { a: a, k: k, pri: pri, t0: now(), dur: hit.e[1], file: hit.lang + '/' + hit.e[0], done: false, text: text };
    a.preload = 'auto'; a.volume = vol(); a.src = V.base + hit.lang + '/' + hit.e[0] + '.mp3';
    a.onended = function () { if (c.done) return; c.done = true; c.end = now(); if (V.cur === c) V.cur = null; next(); };
    a.onerror = function () { c.done = true; c.err = 'load'; V.log.push({ t: now(), file: c.file, err: 'load' }); if (V.cur === c) V.cur = null; next(); };
    V.cur = c; lastKey = k; lastT = c.t0; delete cut[k];
    var p; try { p = a.play(); } catch (e) { c.err = String(e); }
    var rec = { t: c.t0, file: c.file, text: text, pri: pri, vol: +a.volume.toFixed(2) }; V.log.push(rec); if (V.log.length > 200) V.log.shift();
    if (p && p.then) p.then(function () { rec.playing = true; }, function (e) { rec.err = String(e && e.name || e); c.done = true; if (V.cur === c) V.cur = null; });
    duck(hit.e[1] + 0.25);
    return c;
  }
  function next() { var q = queued; queued = null; if (q && now() - q.t < 3) V.say(q.text, q.o); }

  // text: 字（いまの言語の字）か {ja, en}。o.pri で大事さを上書き（1〜3）
  V.say = function (text, o) {
    o = o || {};
    if (text && typeof text === 'object') text = K.T ? K.T(text.ja, text.en) : text.ja;
    var k = key(text); if (!k) return false;
    var hit = find(k, text); if (!hit) { V.log.push({ t: now(), miss: String(text) }); return false; }
    if (vol() <= 0.001) return false;
    var t = now(), id = hit.lang + '/' + hit.e[0];
    // 同じ行を、場面と出来事の両方から言われたとき（一回だけの反応など）は一度だけ
    if (id === lastKey && t - lastT < 2.5 && !cut[id]) return false;
    var pri = o.pri || hit.e[2] || 1, c = V.cur;
    if (c && !c.done && !c.a.ended) {
      if (pri < c.pri) { queued = { text: text, o: o, t: t }; return 'queued'; }
      stop(c, 'new');
    }
    start(hit, id, pri, text);
    return true;
  };
  // 名前（ファイルの名前、例 'f_ten_q'）で言う
  V.sayId = function (id, o) {
    var T = K.VOICE_LINES || {}, lang = K.lang === 'en' ? 'en' : 'ja', k, i, L;
    for (k in T[lang] || {}) { L = T[lang][k]; for (i = 0; i < L.length; i++) if (L[i][0] === id) { var c = V.cur; if (c && !c.done) stop(c, 'new'); start({ lang: lang, e: L[i] }, lang + '/' + id, (o && o.pri) || L[i][2] || 1, id); return true; } }
    return false;
  };
  V.stop = function () { stop(V.cur, 'stop'); V.cur = null; queued = null; pend.length = 0; };

  // ---------- 遊びの中の書き込み・お題・返事: 字が画面に出た時に言う ----------
  function memoNow() { var S = K.Scene; return S && S.memo ? S.memo : null; }
  function tick() {
    ticking = false;
    var m = memoNow(), t = now(), i;
    if (m !== seenMemo) {
      seenMemo = m;
      if (m) {
        var k = key(m.s), at = -1, h = find(k, m.s), id = h ? h.lang + '/' + h.e[0] : '';
        for (i = 0; i < pend.length; i++) if (pend[i].k === k) { at = i; break; }
        if (at >= 0) { pend.splice(at, 1); V.say(m.s); }
        // 新しい行に切られた書き込みが、もう一度画面に出たとき
        else if (id && cut[id] && t - cut[id] < 9 && !(V.cur && V.cur.k === id && !V.cur.done)) { delete cut[id]; V.say(m.s); }
      }
    }
    pend = pend.filter(function (p) { return t - p.t < 7.5; });
    for (i in cut) if (t - cut[i] > 9) delete cut[i];
    if (V.cur && !V.cur.done) { try { var v = vol(); if (Math.abs(V.cur.a.volume - v) > 0.01) V.cur.a.volume = v; } catch (e) { /* */ } }
    if (pend.length || (V.cur && !V.cur.done) || Object.keys(cut).length) loop();
  }
  function loop() { if (ticking) return; ticking = true; (root.requestAnimationFrame || function (f) { return setTimeout(f, 50); })(tick); }
  function want(s, type) {
    var k = key(s); if (!k || !find(k, s)) return;
    var m = memoNow();
    if (!K.Scene) { V.say(s); return; }
    if (m && key(m.s) === k) { V.say(s); seenMemo = m; return; }
    pend.push({ k: k, t: now(), type: type }); loop();
  }
  function onEv(e) {
    if (!e || !e.a || (e.type !== 'memo' && e.type !== 'ask' && e.type !== 'reply')) return;
    var tx = e.a.text; if (!tx) return;
    var s = typeof tx === 'string' ? tx : (K.T ? K.T(tx.ja, tx.en) : tx.ja);
    // 字は Sc.onEvent のあとで画面に出る → 次のこまで見る
    want(s, e.type);
  }
  function hook() {
    var A = K.audio; if (!A || typeof A.ev !== 'function' || A.ev._voice) return !!(A && A.ev && A.ev._voice);
    var ev0 = A.ev;
    var w = function (e, sim) { var r = ev0.apply(this, arguments); try { onEv(e); } catch (x) { /* 声がなくても遊べる */ } return r; };
    w._voice = true; A.ev = w; return true;
  }
  V.hook = hook;
  if (!hook()) { var tries = 0, iv = setInterval(function () { if (hook() || ++tries > 100) clearInterval(iv); }, 100); }
  // ほかのタブへ行ったら止める（戻った時に古い行は言わない）
  if (root.document) document.addEventListener('visibilitychange', function () { if (document.hidden) V.stop(); });
})(typeof window !== 'undefined' ? window : globalThis);
