// 1章の終わり: 消しゴムが使いきられて静かになる → 旅人が「いま」に追いつき、はじめて点が見える → 十二の文字
// → まぶたが閉じる → 夜の机（紙の世界は7歳のミチの絵だった）→ 答え合わせ → 「……ママ？」 → 本当の題名
(function (root) {
  'use strict';
  var K = root.K, C = K.C, A = K.actor, wc = K.wc, Sc = K.Scene, Dk = K.Desk, RED = '#d8402c', INK = '#22305c';
  var F = K.Finale = {};
  // 曲: audio.js の場面の名前か、音のファイル（例 'music/ch1_title.mp3'）。Suno の曲に差しかえるときは、ここだけ変える
  F.SONG = { desk: 'desk', title: 'title' };
  // 台詞（声をあとでつなぐ名前 → 字）。声がそろったら F.voice = function (id) {...} にする
  F.LINES = {
    f_ten_q: ['……てん？', '…Ten?'],
    f_ten_mitsuketa: ['てん、みつけた', 'Found you, Ten.'],
    f_mienakutemo: ['みえなくても　そばにいるよ', 'Even if you can\'t see me, I am right here beside you.'],
    f_mama_kuchiguse: ['ママの、くちぐせ', 'Mama always says that.'],
    f_fua: ['ふぁ……', 'Haaah…'],
    f_suu: ['すう……', 'Zzz…'],
    f_mama_q: ['……ママ？', '…Mama?'],
    f_line_hitori: ['線は、ひとりでに引かれていた。', 'The line had been drawing itself.'],
    f_tsuzuku: ['2章『紙』へ　つづく', 'To be continued in Chapter 2: Paper'],
    // 第5案: 病室
    f_kodou: ['あなたが うごかしていた てんは、ママの こどうだった。', 'The dot you were moving was Mama\'s heartbeat.'],
    f_mama_mitsuketa: ['……みつけた？', '…Did you find me?'],
    f_mama_mienai: ['みえなくても、そばにいるよ', 'Even if you can\'t see me, I am right beside you.'],
    f_juuni: ['その十二日後、線は、まっすぐになった。', 'Twelve days later, the line went flat.']
  };
  F.voice = null;
  // ミチの台詞は声にする（K.voice があれば、出した字をそのまま渡す）。章の一行と「つづく」は声にしない
  function say(id) { try { if (F.voice) F.voice(id); if (K.voice && K.voice.say && !/^f_(line_hitori|tsuzuku|kodou|mama_mitsuketa|mama_mienai|juuni)$/.test(id)) K.voice.say(LN(id)); } catch (e) { /* 声がなくても進む */ } }
  function LN(id) { var a = F.LINES[id]; return K.lang === 'en' ? a[1] : a[0]; }
  function txt(x, s, a, b, size, o) { K.sceneText(x, s, a, b, size, o); }
  function ease(f) { return K.smooth(K.clamp(f, 0, 1)); }
  function lerp(a, b, f) { return a + (b - a) * f; }
  function bump(t, a, b, fi, fo) { return K.clamp(Math.min((t - a) / (fi || 0.4), (b - t) / (fo || 0.5)), 0, 1); }

  // ---------- 場面の区切り（この場面のはじまりからの秒）。曲と声は、この表だけ見て合わせる ----------
  // walk 旅人が「いま」へ / q 「……てん？」 / found 「てん、みつけた」 / let0 十二の文字 / read 文を読む / kuchi 「ママの、くちぐせ」
  // lids まぶたが閉じる（fua あくび・close0〜close1・suu 寝息）/ desk 夜の机（机の曲）/ morph まぶたの線が目になる / pull 机まで引き終わる
  // face 寝顔 / ans 答え合わせ（ansD 秒ずつ九つ）/ line だれも描いていない線 / out0〜out1 ランプが消える（机の曲を止める）/ wake 目をさます
  // mama 「……ママ？」/ title 本当の題名（題名の曲。ここを曲の頂点に）/ under 下線 / hitori 一行 / tsuzuku 「2章へ」/ end 題名の画面へ
  var CUES = F.CUES = {
    walk0: 0.6, walk1: 5.0, q: 5.4, found: 8.3, let0: 11.6, read: 16.9, kuchi: 19.9, lids: 22.8, fua: 22.9, close0: 23.4, close1: 25.6, suu: 25.8,
    desk: 27.8, morph: 29.2, pull: 34.4, full: 35.8, face: 38.2, ans: 38.2, ansD: 2.2, line: 58.0, full2: 62.8, out0: 64.0, out1: 64.8, wake: 64.4, eye0: 64.4, mama: 65.8, fade0: 999, fade1: 999,
    ward0: 67.2, wardIn: 69.0, mon0: 70.4, mon1: 72.2, hand0: 73.4, hand1: 74.8, reach0: 75.0, reach1: 76.8, eye0m: 74.0, eye1m: 74.8, kodou: 999, mitsuketa: 77.4, mienai: 79.8, black0: 82.4, black1: 83.4, juuni: 83.8,
    title: 88.0, under: 88.8, sub: 90.6, hitori: 999, tsuzuku: 95.8, end: 99.3
  };
  var TT = CUES, DK = { ansD: CUES.ansD }; Object.keys(CUES).forEach(function (k) { if (k !== 'ansD' && CUES[k] >= CUES.desk) DK[k] = CUES[k] - CUES.desk; });
  var ANS = [
    { id: 'scarf', c: [968, 790], z: 1.6 }, { id: 'juice', c: [1150, 318], z: 1.45 }, { id: 'mug', c: [1034, 290], z: 1.4 }, { id: 'coin', c: [950, 314], z: 2.2 },
    { id: 'crumbs', c: [856, 430], z: 1.5 }, { id: 'cat', c: [790, 240], z: 1.25 }, { id: 'ruler', c: [568, 420], z: 1.75 }, { id: 'stickers', c: [520, 262], z: 1.22 }, { id: 'book', c: [240, 160], z: 1.45 }
  ];
  var BEATS = [0, TT.q, TT.found, TT.let0 - 0.2, TT.read, TT.kuchi, TT.lids, TT.suu, TT.desk, TT.desk + DK.full - 1.4, TT.desk + DK.face - 2.4].concat(ANS.map(function (a, k) { return TT.desk + DK.ans + DK.ansD * k; })).concat([TT.desk + DK.line, TT.desk + DK.full2, TT.desk + DK.mama - 0.6, TT.ward0, TT.mon0, TT.hand0, TT.mitsuketa, TT.mienai, TT.juuni, TT.title, TT.tsuzuku]);

  var D, t = 0, st = {}, desk = null, ended = false, lastTap = -9, audioEl = null;
  // ---------- 音（今ある呼び方だけ） ----------
  var Au = function () { return K.audio || {}; };
  // 曲: K.music（Suno の曲。js/music.js）で鳴らせればそれを使い、鳴らない時（ファイルがない等）は今ある曲にもどす
  var musKey = null;
  function song(key) {
    var v = key ? F.SONG[key] : null, a = Au(), M = K.music;
    try {
      if (M && M.stop && musKey && musKey !== key) { M.stop(1.2); musKey = null; }
      if (M && M.play && key) { var ok = M.play(key, { loop: key === 'title', fade: key === 'title' ? 0.4 : 1.5 }); if (ok !== false) { if (a.scene) a.scene(null); musKey = key; setTimeout(function () { try { if (musKey === key && M.playing && !M.playing(key)) { musKey = null; if (a.scene) a.scene(v || null); } } catch (e) { /* */ } }, 1600); return; } }
      if (audioEl) { var el = audioEl; audioEl = null; var g = el.volume, i = setInterval(function () { g -= 0.05; if (g <= 0) { clearInterval(i); el.pause(); } else el.volume = g; }, 60); }
      if (v && /\.(mp3|ogg|m4a|wav)$/i.test(v)) { if (a.scene) a.scene(null); audioEl = new Audio(v); audioEl.loop = key === 'title'; audioEl.volume = (a.vol && a.vol.bgm != null ? a.vol.bgm : 0.7) * 0.9; audioEl.play().catch(function () { }); }
      else if (a.scene) a.scene(v || null);
    } catch (e) { /* 音がなくても進む */ }
  }
  function note(ins, m, at, v, d) { var a = Au(); try { if (a.ctx && a.p) a.p(ins, m, at || 0, v, d); } catch (e) { /* */ } }
  function chordTone(lo) { var a = Au(); try { if (a.ctx && a.tone_) return a.tone_(0, lo); } catch (e) { /* */ } return lo; }
  function chime(k) { var a = Au(); try { if (a.phrase) { a.phrase(k); return; } } catch (e) { /* */ } var m = chordTone(84); note('glock', m, 0, 0.22, 1.8); note('mbox', m - 12, 0.02, 0.3, 2.2); }
  function charNote(i) { var a = Au(); try { if (a.charNote) a.charNote(i); } catch (e) { /* */ } }
  function scribble() { var a = Au(); try { if (a.ctx && a.scrib) a.scrib(12, 0.22, true); } catch (e) { /* */ } }

  // ---------- 出来事（時間を飛ばしても、曲だけは必ず切りかえる） ----------
  var EV = [];
  function ev(time, f, always) { EV.push([time, f, !!always]); }
  ev(TT.q, function () { say('f_ten_q'); note('glock', 91, 0, 0.16, 1.4); note('glock', 96, 0.12, 0.12, 1.4); });
  ev(TT.found, function () { say('f_ten_mitsuketa'); note('mbox', 86, 0, 0.3, 2); });
  for (var li = 0; li < 12; li++) (function (i) { ev(TT.let0 + 0.42 * i + 0.6, function () { charNote(i); }); })(li);
  ev(TT.read, function () { say('f_mienakutemo'); });
  ev(TT.kuchi, function () { say('f_mama_kuchiguse'); });
  ev(TT.fua, function () { say('f_fua'); });
  ev(TT.suu, function () { say('f_suu'); });
  ev(TT.desk, function () { song('desk'); }, true);
  ANS.forEach(function (a, k) { ev(TT.desk + DK.ans + DK.ansD * k + 0.9, function () { chime(k); }); });
  ev(TT.desk + DK.out0, function () { song(null); }, true);
  ev(TT.desk + DK.mama, function () { say('f_mama_q'); });
  ev(TT.title, function () { song('title'); K.save.finSeen = true; K.store(); }, true);
  ev(TT.title + 0.8, function () { scribble(); });
  for (var hb = TT.desk + 9.2; hb < TT.black0; hb += 0.86) (function (tt) { ev(tt, function () { var near = tt >= TT.ward0 ? 1 : 0.35; note('glock', 96, 0, 0.1 * near, 0.22); if (tt >= TT.ward0) note('heart', 52, 0.02, 0.32, 1); }); })(hb);
  ev(TT.mitsuketa, function () { note('mbox', 86, 0, 0.22, 2.4); });
  ev(TT.juuni, function () { note('mbox', 74, 0.2, 0.16, 3); });
  function fire(t0, t1, jumped) { EV.forEach(function (e) { if (e[0] > t0 && e[0] <= t1 && (e[2] || !jumped)) e[1](); }); }

  // ---------- はじまり ----------
  F.start = function (o) {
    D = o || {}; t = 0; st = { dy: 0, crumbs: [], ph: 0 }; ended = false; lastTap = -9; Sc.reset(); Sc.reveal = 1;
    st.scarf = new A.Scarf(9, 6.4); st.stk = Dk.stk(); st.kinds = []; st.stk.got.forEach(function (g, i) { if (g) st.kinds.push(Dk.kindOf(i)); }); st.stk.cats.forEach(function (g) { if (g) st.kinds.push('cat'); });
    var q = K.state && K.state.q || 0, tr = (K.STAGES || []).slice(0, K.CH1N || 12).map(function (s) { var b = K.save.best && K.save.best[s.id]; return b && b.tr ? b.tr : null; });
    desk = Dk.make({ trails: tr, scale: [1.8, 1.5, 1.2, 1.0][q] || 1.8 }); st.trails = tr; wLine = null;
    var g = D.ground || [], i; st.gy = function (px) { var k = Math.round(px / 4); for (var d = 0; d < 30; d++) { var v = g[k - d]; if (v != null) return v; v = g[k + d]; if (v != null) return v; } return D.dotY || 300; };
    st.x0 = K.clamp(D.trav ? D.trav[0] : 420, 60, 640); st.dotY = K.clamp(D.dotY == null ? 300 : D.dotY, 120, 450);
    for (i = 0; i < 14; i++) st.crumbs.push({ x: 120 + Math.random() * 640, y: -20 - Math.random() * 200, vy: 60 + Math.random() * 80, r: 2 + Math.random() * 3, c: Math.random() < 0.5 ? '#e6a5a0' : '#9a8f94', land: 0 });
    song(null);
  };
  function finish() { if (ended) return; ended = true; if (audioEl) song(null); if (D && D.onEnd) D.onEnd(); }
  function seek(nt) { var o = t; t = nt; if (t > TT.desk - 1.5 && desk) desk.finish(); fire(o, t, true); }
  F.tap = function () {
    if (ended || t < 0.8) return; var seen = !!K.save.finSeen, cur = 0, nb = null;
    BEATS.forEach(function (b) { if (b <= t + 0.02) cur = Math.max(cur, b); else if (nb == null || b < nb) nb = b; });
    if (!seen && t - Math.max(cur, lastTap) < 2.2) return; if (seen && t - lastTap < 0.3) return; lastTap = t;
    if (t >= TT.title + 2) { if (nb == null || nb >= TT.end) { finish(); return; } }
    if (nb == null) { finish(); return; } seek(nb); lastTap = t;
  };
  F.step = function (dt, move, dir) {
    if (ended || !D) return; var o = t; t += dt; if (desk && !desk.done && (desk.n === 0 || t >= 0.6 + (desk.n - 1) * 0.45)) desk.step(1); fire(o, t, false);
    if (t > TT.q && t < TT.lids) { st.dy = K.clamp(st.dy + (move || 0) * 0.55 + (dir || 0) * dt * 110, -44, 44); } else st.dy *= Math.exp(-dt * 2);
    st.crumbs.forEach(function (c) { if (c.land) return; c.y += c.vy * dt; var g = st.gy(c.x); if (c.y >= g - 1) { c.y = g - 1; c.land = 1; } });
    if (t >= TT.end) finish();
  };
  F.draw = function (clock) {
    if (!D) return; if (t < TT.desk) drawWorld(clock); else if (t < TT.ward0) drawDesk(clock); else if (t < TT.wardIn) drawDesk(clock, function (x) { var a = ease((t - TT.ward0) / (TT.wardIn - TT.ward0)); x.save(); x.globalAlpha = a; wardFrame(x, clock); x.restore(); }); else if (t < TT.title) drawWard(clock); else drawTitle(clock);
  };
  F.seek = function (nt) { seek(nt); };
  F.debug = function (n, tt) { seek(tt || 0); };
  F.time = function () { return t; };
  F.scene = function () { return t < TT.desk ? 'world' : t < TT.title ? 'desk' : 'title'; };
  F.T = TT; F.DK = DK; F.ANS = ANS; F.BEATS = BEATS;

  // ---------- 出す ----------
  function flatGlow(x) { if (K.gl.ok || !Sc.gw) return; x.save(); x.setTransform(Sc.px, 0, 0, Sc.px, 0, 0); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.55; x.drawImage(Sc.gw, 0, 0, C.W, C.H); x.restore(); }
  function present(x, clock) { flatGlow(x); Sc.present({ cam: 0, A: K.THEMES.blank, time: clock, boil: Math.floor(clock * 8), view: [480, 270, 1], nowX: -9999, reveal: 1, sat: 1 }); }
  // 手書きの字（少しずつ書かれる）
  function hand(x, s, t0, t1, px, py, size, o) { o = o || {}; var a = K.clamp(Math.min((t - t0) / 0.2, (t1 - t) / 0.6), 0, 1); if (a <= 0) return; var n = Math.floor((t - t0) * (o.cps || 9)) + 1; txt(x, s.slice(0, Math.max(1, n)), px, py, size, { col: o.col || INK, alpha: a, halo: o.halo == null ? 10 : o.halo, haloCol: o.hc || 'rgba(250,244,229,0.95)', align: o.align }); }

  // ---------- 紙の世界（十二夜のつづき） ----------
  var lidTile, lidPat;
  function mkLidTile() {
    var T = 256, c = wc.canvas(T, T), x = c.getContext('2d'), i, k; x.fillStyle = 'rgba(30,25,58,0.94)'; x.fillRect(0, 0, T, T);
    for (i = 0; i < 16; i++) { x.fillStyle = i % 3 ? 'rgba(54,42,96,0.24)' : 'rgba(90,42,72,0.22)'; x.beginPath(); x.ellipse(K.hash(i, 1, 41) * T, K.hash(i, 2, 41) * T, 20 + K.hash(i, 3, 41) * 40, 14 + K.hash(i, 4, 41) * 26, 0.6, 0, 7); x.fill(); }
    var COL = ['#4d4b92', '#3c3676', '#6b3d6c', '#57548f']; x.lineCap = 'round';
    for (k = 0; k < 104; k++) { var j = k % 52, y = -K.hash(j, 4, 43) * 24; while (y < T) { var len = 14 + K.hash(j, Math.floor(y), 44) * 30, x0 = k * T / 52 - y; x.strokeStyle = COL[Math.floor(K.hash(j, Math.floor(y), 47) * 4)]; x.globalAlpha = 0.3 + 0.38 * K.hash(j, Math.floor(y), 48); x.lineWidth = 1.3 + K.hash(j, Math.floor(y), 46) * 1.4; x.beginPath(); x.moveTo(x0, y); x.lineTo(x0 - len, y + len); x.stroke(); y += len + 2 + K.hash(j, Math.floor(y), 45) * 6; } }
    return c;
  }
  // まぶた（c: 0 あいている → 1 とじた）。遊びの中のまぶたと同じクレヨン
  function lids(x, c, b, cy) {
    if (c <= 0.004) return; cy = cy || 300; if (!lidTile) lidTile = mkLidTile(); if (!lidPat) lidPat = x.createPattern(lidTile, 'repeat');
    var i, E = [[], []]; for (i = 0; i <= 40; i++) { var ex = -24 + i * 25.2, u = (ex - 480) / 480, u2 = u * u; E[0].push([ex, lerp(-64, cy, c) + (1 - c) * (54 + 300 * c) * u2 + (K.hash(i, b, 31) - 0.5) * 1.6]); E[1].push([ex, lerp(604, cy, c) - (1 - c) * (54 + 230 * c) * u2 + (K.hash(i, b, 37) - 0.5) * 1.6]); }
    x.save(); x.fillStyle = lidPat; x.beginPath(); x.moveTo(-30, -30); E[0].forEach(function (p) { x.lineTo(p[0], p[1]); }); x.lineTo(990, -30); x.closePath(); x.fill(); x.beginPath(); x.moveTo(-30, 570); E[1].forEach(function (p) { x.lineTo(p[0], p[1]); }); x.lineTo(990, 570); x.closePath(); x.fill();
    x.lineCap = 'round'; x.lineJoin = 'round'; [0, 1].forEach(function (k) { var s = k ? 1 : -1; x.strokeStyle = 'rgba(150,86,104,0.5)'; x.lineWidth = 2.4; x.beginPath(); E[k].forEach(function (p, m) { if (m) x.lineTo(p[0], p[1] + s * 4.5); else x.moveTo(p[0], p[1] + s * 4.5); }); x.stroke(); x.strokeStyle = '#15122a'; x.lineWidth = 3.6; x.beginPath(); E[k].forEach(function (p, m) { if (m) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.stroke();
      for (i = 1; i < 40; i += 2) { var p = E[k][i], u = (p[0] - 480) / 480, a = (k ? -Math.PI / 2 + u * 0.8 : Math.PI / 2 - u * 0.8) + (K.hash(i, k, 60) - 0.5) * 0.35, len = (k ? 6 : 10) + K.hash(i, k, 51) * 7; x.lineWidth = k ? 1.4 : 2; x.beginPath(); x.moveTo(p[0], p[1]); x.quadraticCurveTo(p[0] + Math.cos(a) * len * 0.5, p[1] + Math.sin(a) * len * 0.5, p[0] + Math.cos(a) * len + u * 3, p[1] + Math.sin(a) * len); x.stroke(); } });
    x.restore();
  }
  function lidC() { if (t < TT.close0) return 0; var k = [[TT.close0, 0], [TT.close0 + 0.6, 0.55], [TT.close0 + 0.95, 0.32], [TT.close1, 1]], i; for (i = 0; i < k.length - 1; i++) if (t < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], ease((t - k[i][0]) / (k[i + 1][0] - k[i][0]))); return 1; }
  function worldCam() { var f = ease((t - 1.2) / 6.6), gy = st.gy(690); return { z: lerp(1, 1.9, f), cx: lerp(480, 640, f), cy: lerp(270, K.clamp(gy - 62, 190, 380), f) }; }
  function dotDrop(x, px, py, r, b) {
    x.save(); x.translate(px + (K.hash(b, 1, 61) - 0.5) * 0.9, py + (K.hash(b, 2, 61) - 0.5) * 0.9); var g = x.createRadialGradient(-r * 0.2, -r * 0.3, 1, 0, 0, r); g.addColorStop(0, '#f2664a'); g.addColorStop(0.72, '#dc3d28'); g.addColorStop(1, '#a3241b'); x.fillStyle = g; K.heart(x, r * 1.05, function (q) { return K.hash(q, b, 5); }); x.closePath(); x.fill(); x.strokeStyle = 'rgba(120,20,14,0.7)'; x.lineWidth = 1.2; x.stroke(); x.fillStyle = 'rgba(255,214,190,0.6)'; x.beginPath(); x.ellipse(-r * 0.34, -r * 0.42, r * 0.26, r * 0.15, -0.6, 0, 7); x.fill(); x.restore();
  }
  function drawWorld(clock) {
    var x = Sc.begin2d(), cam = worldCam(), b12 = Math.floor(clock * 12), i;
    function S(px, py) { return [480 + (px - cam.cx) * cam.z, 270 + (py - cam.cy) * cam.z]; }
    x.save(); x.translate(480, 270); x.scale(cam.z, cam.z); x.translate(-cam.cx, -cam.cy);
    if (D.shot) x.drawImage(D.shot, 0, 0, C.W, C.H); else { x.fillStyle = '#f6efdd'; x.fillRect(0, 0, C.W, C.H); x.strokeStyle = INK; x.lineWidth = 5; x.beginPath(); for (i = 0; i <= 700; i += 8) { if (i) x.lineTo(i, st.gy(i)); else x.moveTo(i, st.gy(i)); } x.stroke(); x.strokeStyle = RED; x.lineWidth = 2; x.beginPath(); x.moveTo(700, 50); x.lineTo(700, 496); x.stroke(); }
    // 消しかすが、しずかに落ちてくる
    st.crumbs.forEach(function (c) { if (c.y < -10) return; x.fillStyle = c.c; x.beginPath(); x.ellipse(c.x, c.y, c.r * 1.6, c.r * 0.7, c.x, 0, 7); x.fill(); });
    // 旅人が「いま」に追いつく
    var w = ease((t - TT.walk0) / (TT.walk1 - TT.walk0)), tx = lerp(st.x0, 676, w), ty = st.gy(tx), walking = t > TT.walk0 && t < TT.walk1;
    st.ph = (st.ph || 0) + (walking ? 0.16 : 0); var o = { t: clock, phase: lerp(0, (676 - st.x0) * 0.11, w), u: walking ? 130 : 0, still: !walking, scale: 1.28, scarf: true, boil: b12, dir: 1, look: 0, blink: (clock % 3.3) < 0.12 };
    var dy = st.dy, up = t > TT.let0 && t < TT.lids;
    if (t > TT.q - 0.3 && t < TT.found) { o.headTilt = 0.16 + dy * 0.004; }
    if (t >= TT.found && t < TT.lids) { o.smile = true; o.headTilt = up ? -0.18 : 0.1 + dy * 0.004; if (t < TT.found + 2.4) o.wave = true; }
    if (t >= TT.kuchi && t < TT.lids) { o.smile = false; o.look = 0.55; o.headTilt = 0.08; }
    if (t >= TT.fua && t < TT.fua + 0.9) { o.sing = 0.9; o.look = 0.5; }
    if (t >= TT.close0) { o.blink = true; o.headTilt = 0.22; }
    var nk = A.neck(tx, ty, o); st.scarf.step(nk[0], nk[1], 1 / 60, walking ? 130 : 20, Math.sin(clock * 0.8) * 20); st.scarf.draw(x, 8); A.michi(x, tx, ty + 0.5, o);
    // 遅れ（三秒うしろ）が、ゼロになる
    var lagA = bump(t, 0.3, TT.walk1 + 0.7, 0.4, 0.5); if (lagA > 0) { var ly = Math.min(492, Math.max(ty, st.dotY) + 44), sec = Math.max(0, (690 - tx) / C.SCROLL); x.save(); x.globalAlpha = lagA; x.lineCap = 'round'; x.strokeStyle = 'rgba(250,244,229,0.9)'; x.lineWidth = 6; x.beginPath(); x.moveTo(tx + 4, ly); x.lineTo(698, ly); x.stroke(); x.strokeStyle = RED; x.lineWidth = 2.6; x.stroke(); x.restore(); txt(x, sec.toFixed(1) + K.T('秒', ' s'), Math.min(640, (tx + 698) / 2), ly + 22, 24, { col: RED, alpha: lagA, halo: 8, haloCol: 'rgba(250,244,229,0.95)' }); }
    // 点（顔つき。もらったシールが、ふちに貼ってある）
    var py = st.dotY + dy, mood = t > TT.q && t < TT.found ? 1 : t >= TT.found && t < TT.kuchi ? 2 : 0, r = 10.4; dotDrop(x, 700, py, r, b12); st.kinds.slice(0, 5).forEach(function (k, j) { var a = -2.3 + j * 1.15; Dk.sticker(x, k, 700 + Math.cos(a) * r * 0.95, py + Math.sin(a) * r * 0.95, 3.4, { rot: a }); }); Dk.face(x, 700, py, r, mood, b12);
    if (t > TT.q && t < TT.q + 1.4) { var sp = ease((t - TT.q) / 0.4) * (1 - ease((t - TT.q - 0.8) / 0.6)); x.save(); x.strokeStyle = '#e0a51e'; x.lineCap = 'round'; x.lineWidth = 2.2; x.globalAlpha = sp; for (i = 0; i < 6; i++) { var a2 = -2.6 + i * 1.04, r0 = r + 7, r1 = r + 14 + (K.hash(i, b12, 3) - 0.5) * 3; x.beginPath(); x.moveTo(700 + Math.cos(a2) * r0, py + Math.sin(a2) * r0); x.lineTo(700 + Math.cos(a2) * r1, py + Math.sin(a2) * r1); x.stroke(); } x.restore(); }
    x.restore();
    var dp = S(700, py); Sc.glow(dp[0], dp[1], 70 * cam.z, '#ff7a50', (0.45 + (t > TT.q ? 0.2 : 0)) * (1 - lidC()));
    // 字
    var hp = S(tx - 6, ty - 96), en = K.lang === 'en';
    hand(x, LN('f_ten_q'), TT.q + 0.2, TT.found - 0.1, hp[0], hp[1], en ? 26 : 32, { cps: 6 }); hand(x, LN('f_ten_mitsuketa'), TT.found + 0.1, TT.let0 - 0.2, hp[0] - 10, hp[1], en ? 26 : 32, { cps: 8 });
    drawLetters(x, S(700, py), clock);
    hand(x, LN('f_mama_kuchiguse'), TT.kuchi, TT.fua - 0.05, 480, en ? 212 : 188, en ? 26 : 32, { cps: 7, col: '#3f4d78' });
    hand(x, LN('f_fua'), TT.fua, TT.close0 + 1.0, hp[0] + 96, hp[1] + 44, 28, { cps: 6 });
    var c = lidC(); lids(x, c, Math.floor(clock * 8));
    hand(x, LN('f_suu'), TT.suu, TT.desk + 0.6, 480, 400, 30, { cps: 5, col: '#d9d2f0', halo: 6, hc: 'rgba(20,16,44,0.8)' });
    if (t < 0.6) { x.fillStyle = 'rgba(246,239,221,' + (0.5 * (1 - t / 0.6)) + ')'; x.fillRect(0, 0, C.W, C.H); }
    present(x, clock);
  }
  // 十二の文字が、点から一つずつ出てきて、ならぶ
  function drawLetters(x, from, clock) {
    if (t < TT.let0) return; var en = K.lang === 'en', M = K.MSG && K.MSG.ja && K.MSG.ja.length === 12 ? K.MSG : { ja: 'みえなくてもそばにいるよ'.split(''), en: 'EVEN|IF|YOU|CAN\'T|SEE|ME,|I|AM|RIGHT|HERE|BESIDE|YOU'.split('|'), mirror: [3] };
    var fade = 1 - ease((t - TT.close0) / 1.2); if (fade <= 0) return; var slots = [], i, size = en ? 34 : 52;
    x.save(); x.font = size + 'px ' + K.FONT.hand;
    if (!en) { for (i = 0; i < 12; i++) slots.push([480 - 350 + 28 + i * 56 + (i > 5 ? 28 : 0), 92]); }
    else { [M.en.slice(0, 6), M.en.slice(6)].forEach(function (ws, li) { var tot = 0; ws.forEach(function (w) { tot += x.measureText(w).width + 16; }); var cx = 480 - tot / 2 + 8; ws.forEach(function (w) { var ww = x.measureText(w).width; slots.push([cx + ww / 2, 74 + li * 50]); cx += ww + 16; }); }); }
    x.restore();
    for (i = 0; i < 12; i++) {
      var t0 = TT.let0 + 0.42 * i, f = (t - t0) / 0.6; if (f <= 0) continue; var e = ease(f), sx = lerp(from[0], slots[i][0], e), sy = lerp(from[1], slots[i][1], e) - Math.sin(e * Math.PI) * 60, pop = f > 1 ? Math.max(0, 1 - (f - 1) * 1.8) : 0, s = (0.3 + 0.7 * e) * (1 + pop * 0.35), ch = en ? M.en[i] : M.ja[i];
      x.save(); x.globalAlpha = fade * Math.min(1, f * 3); x.translate(sx, sy); x.rotate((K.hash(i, 2, 9) - 0.5) * 0.12); x.scale(s, s); var mirK = K.msgMirror ? K.msgMirror(i) : !en && (M.mirror || []).indexOf(i) >= 0; if (mirK) x.scale(-1, 1); if (mirK && ch === 'く' && K.drawKu) { x.fillStyle = 'rgba(250,244,229,0.95)'; x.save(); x.scale(1.18, 1.1); K.drawKu(x, size); x.restore(); x.fillStyle = pop > 0.3 ? '#c23a28' : INK; K.drawKu(x, size); } else txt(x, ch, 0, 0, size, { col: pop > 0.3 ? '#c23a28' : INK, halo: 9, haloCol: 'rgba(250,244,229,0.95)' }); x.restore();
      if (f < 1) Sc.glow(sx, sy, 40, '#ffd98a', 0.5 * fade);
    }
    // 読みながら、下に線を引く
    var u = ease((t - TT.read) / 1.8); if (u > 0) { var y0 = en ? 152 : 128, xa = slots[0][0] - (en ? 40 : 28), xb = slots[11][0] + (en ? 40 : 28); x.save(); x.globalAlpha = fade * 0.85; x.strokeStyle = '#e0a51e'; x.lineCap = 'round'; x.lineWidth = 3; x.beginPath(); for (i = 0; i <= 40 * u; i++) { var px = lerp(xa, xb, i / 40), py = y0 + Math.sin(i * 0.7) * 1.6 + (K.hash(i, 1, 4) - 0.5) * 1.2; if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.stroke(); x.restore(); }
  }

  // ---------- 夜の机 ----------
  var CAMK = null;
  function camKeys() {
    if (CAMK) return CAMK; var e0 = Dk.eye(0), e1 = Dk.eye(1), mid = [(e0[0] + e1[0]) / 2, (e0[1] + e1[1]) / 2], full = [Dk.W / 2, Dk.H / 2, 960 / Dk.W, 0], k = [];
    function key(tt, c, z, rl, ax, ay) { k.push({ t: tt, c: c, z: z, r: rl || 0, a: [ax || 480, ay || 270] }); }
    key(0, mid, 2.6, -Dk.HROT, 480, 300); key(DK.morph, mid, 2.6, -Dk.HROT, 480, 300); key(DK.pull, [full[0], full[1]], full[2], 0); key(DK.full, [full[0], full[1]], full[2], 0);
    key(DK.face - 1.2, [1196, 548], 1.9, 0); key(DK.face, [1196, 548], 1.9, 0);
    ANS.forEach(function (a, i) { var s = DK.ans + DK.ansD * i; key(s + 0.8, a.c, a.z, 0); key(s + DK.ansD, a.c, a.z, 0); });
    key(DK.line + 1.2, [140, 450], 1.35, 0); key(DK.line + 2.4, [196, 690], 1.3, 0); key(DK.line + 3.4, [196, 700], 1.3, 0); key(DK.full2, [full[0], full[1]], full[2], 0);
    key(DK.wake, [1236, 500], 1.85, 0); key(DK.fade1 + 1, [1240, 498], 1.95, 0);
    return (CAMK = k);
  }
  function camRaw(rel) { var k = camKeys(), i; if (rel <= k[0].t) return k[0]; for (i = 0; i < k.length - 1; i++) { if (rel < k[i + 1].t) { var a = k[i], b = k[i + 1], f = ease((rel - a.t) / Math.max(0.001, b.t - a.t)), zf = Math.pow(b.z / a.z, f); return { c: [lerp(a.c[0], b.c[0], f), lerp(a.c[1], b.c[1], f)], z: a.z * zf, r: lerp(a.r, b.r, f), a: [lerp(a.a[0], b.a[0], f), lerp(a.a[1], b.a[1], f)] }; } } return k[k.length - 1]; }
  // カメラは机の絵（0..Dk.W × 0..Dk.HC）の中だけを動く（絵の外の、塗っていない所を見せない）
  function camAt(rel) {
    var k = camRaw(rel), z = k.z, co = Math.abs(Math.cos(k.r)), si = Math.abs(Math.sin(k.r)), l = k.a[0] / z, rt = (C.W - k.a[0]) / z, tp = k.a[1] / z, bt = (C.H - k.a[1]) / z, hw = (l + rt) / 2, hh = (tp + bt) / 2, ex = co * hw + si * hh, ey = si * hw + co * hh, ox = (rt - l) / 2, oy = (bt - tp) / 2, cx = k.c[0] + ox, cy = k.c[1] + oy;
    cx = ex * 2 >= Dk.W ? Dk.W / 2 : K.clamp(cx, ex, Dk.W - ex); cy = ey * 2 >= Dk.HC ? Dk.HC / 2 : K.clamp(cy, ey, Dk.HC - ey);
    return { c: [cx - ox, cy - oy], z: z, r: k.r, a: k.a };
  }
  function toScr(cm, p) { var dx = (p[0] - cm.c[0]) * cm.z, dy = (p[1] - cm.c[1]) * cm.z, co = Math.cos(cm.r), si = Math.sin(cm.r); return [cm.a[0] + dx * co - dy * si, cm.a[1] + dx * si + dy * co]; }
  // ランプのちらつき（消えかけの電球）
  function flick(clock, rel) { var n = Math.sin(clock * 7.3) * 0.5 + Math.sin(clock * 13.1 + 1) * 0.3, d = 0.06 + 0.03 * n; if (K.hash(Math.floor(clock * 6), 3, 17) > 0.93) d += 0.12; if (rel > DK.face - 1.0 && rel < DK.face - 0.6) d += 0.2; return d; }
  var cb0 = 0;
  function twinkle(x, px, py, s, a) { x.save(); x.globalAlpha = a; x.strokeStyle = '#fff6d6'; x.lineCap = 'round'; x.lineWidth = s * 0.22; x.beginPath(); x.moveTo(px - s, py); x.lineTo(px + s, py); x.moveTo(px, py - s * 1.3); x.lineTo(px, py + s * 1.3); x.stroke(); x.restore(); }
  function drawDesk(clock, ov) {
    var x = Sc.begin2d(), rel = t - TT.desk, cm = camAt(rel), b12 = Math.floor(clock * 12), i;
    if (desk && !desk.done) desk.finish();
    x.fillStyle = '#100d16'; x.fillRect(0, 0, C.W, C.H);
    x.save(); x.translate(cm.a[0], cm.a[1]); x.rotate(cm.r); x.scale(cm.z, cm.z); x.translate(-cm.c[0], -cm.c[1]);
    x.drawImage(desk.cv, 0, 0, Dk.W, Dk.HC);
    var out = ease((rel - DK.out0) / (DK.out1 - DK.out0));
    Dk.drawLine(x); var dot = Dk.DOT; if (K.OPA && K.OPA.dot) K.OPA.dot(x, dot[0], dot[1], 6.4, Math.floor(clock * 6), 1); else { x.save(); x.fillStyle = '#c8321f'; x.beginPath(); x.arc(dot[0], dot[1], 6.4, 0, 7); x.fill(); x.restore(); } Dk.face(x, dot[0], dot[1], 6.4, rel > DK.mama ? 2 : 0, b12);
    // 猫（寝息）としっぽの先
    var A_ = ANS, ak = Math.floor((rel - DK.ans) / DK.ansD), af = rel - DK.ans - DK.ansD * ak, on = ak >= 0 && ak < A_.length ? bump(af, 0.6, DK.ansD + 0.1, 0.4, 0.6) : 0, aid = on > 0 ? A_[ak].id : '';
    var cb = 0, cat = desk.cat; cb0 = cb; x.save(); x.translate(768, 182); x.scale(1 + cb, 1 + cb * 0.7); x.translate(-768, -182); x.drawImage(cat.cv, cat.bb[0], cat.bb[1], cat.bb[2], cat.bb[3]); x.restore();
    var sw = (aid === 'cat' ? Math.sin(clock * 5) * 0.5 * on : 0); Dk.tailTip(x, sw, b12, desk.lightAt(800, 440));
    // ミチ（寝息）
    var gb = Math.sin(clock * 1.25) * 0.007, gl2 = desk.girl; x.save(); x.translate(1300, 900); x.scale(1 + gb, 1 + gb); x.translate(-1300, -900); x.drawImage(gl2.cv, gl2.bb[0], gl2.bb[1], gl2.bb[2], gl2.bb[3]);
    var op = 0; if (rel > DK.eye0) { var q = rel - DK.eye0; op = q < 0.4 ? 0.35 * ease(q / 0.4) : q < 0.62 ? lerp(0.35, 0.08, ease((q - 0.4) / 0.22)) : 0.08 + 0.8 * ease((q - 0.62) / 0.6); }
    var e0 = Dk.eye(0), dx = dot[0] - e0[0], dy2 = dot[1] - e0[1], co = Math.cos(-Dk.HROT), si = Math.sin(-Dk.HROT), lx = dx * co - dy2 * si, ly = dx * si + dy2 * co, ln = Math.hypot(lx, ly) || 1;
    if (rel > DK.morph - 0.1) Dk.eyes(x, op, [lx / ln, ly / ln], rel > DK.face - 1.2 && rel < DK.face ? b12 : Math.floor(clock * 3)); x.restore();
    // 答え合わせ（物が一つずつ、少し光る・ゆれる）
    if (on > 0) answerFx(x, aid, on, af, clock, b12);
    x.restore();
    // 部屋の暗さ（ちらつき → 消える）
    var dk = flick(clock, rel) * (1 - out) + out * 0.7; x.fillStyle = 'rgba(8,8,22,' + dk + ')'; x.fillRect(0, 0, C.W, C.H);
    if (out > 0) { x.save(); x.translate(cm.a[0], cm.a[1]); x.rotate(cm.r); x.scale(cm.z, cm.z); x.translate(-cm.c[0], -cm.c[1]); Dk.drawLine(x, out * 0.8); x.globalAlpha = out * 0.85; x.fillStyle = '#e8462c'; x.beginPath(); x.arc(dot[0], dot[1], 6.4, 0, 7); x.fill(); Dk.face(x, dot[0], dot[1], 6.4, 2, b12); x.restore(); }
    // 光
    var bulb = toScr(cm, [1274, 164]); Sc.glow(bulb[0], bulb[1], 150 * cm.z, '#ffc27a', (0.55 - dk * 1.2) * (1 - out)); var ds = toScr(cm, dot); Sc.glow(ds[0], ds[1], (40 + 50 * out) * cm.z, '#ff5a38', 0.35 + 0.5 * out); if (out > 0) { var fs = toScr(cm, Dk.head(10, 10)); Sc.glow(fs[0], fs[1], 160 * cm.z, '#ff6a48', 0.22 * out); var lp = Dk.linePts(); for (i = 0; i < lp.length; i += 22) { var q2 = toScr(cm, lp[i]); Sc.glow(q2[0], q2[1], 22 * cm.z, '#ff5a38', 0.22 * out); } }
    if (on > 0) { var A0 = A_[ak], gp = toScr(cm, A0.c); Sc.glow(gp[0], gp[1], 140 * cm.z, '#ffdcaa', 0.42 * on); }
    // まぶたの線が、ミチの閉じた目になる
    if (rel < DK.morph + 0.2) morph(x, cm, rel, clock);
    if (rel > DK.face - 1.0 && rel < DK.face - 0.4) lids(x, 0.22 * bump(rel, DK.face - 1.0, DK.face - 0.4, 0.15, 0.25), Math.floor(clock * 8));
    // 「……ママ？」
    var fp = toScr(cm, Dk.head(-20, -96)); hand(x, LN('f_mama_q'), DK.mama + TT.desk, TT.ward0 + 1.4, Math.min(860, Math.max(100, fp[0])), Math.max(60, fp[1]), K.lang === 'en' ? 30 : 36, { cps: 5, col: '#fff1dc', halo: 7, hc: 'rgba(16,12,30,0.75)' });
    var ff = ease((rel - DK.fade0) / (DK.fade1 - DK.fade0)); if (ff > 0) { x.fillStyle = 'rgba(244,236,216,' + ff + ')'; x.fillRect(0, 0, C.W, C.H); }
    if (ov) ov(x);
    present(x, clock);
  }
  function morph(x, cm, rel, clock) {
    var f = ease(rel / DK.morph), h = 1 - ease(rel / 0.9), b = Math.floor(clock * 8);
    if (h > 0) { if (!lidTile) lidTile = mkLidTile(); if (!lidPat) lidPat = x.createPattern(lidTile, 'repeat'); x.save(); x.globalAlpha = h; x.fillStyle = lidPat; x.fillRect(0, 0, C.W, C.H); x.restore(); }
    if (rel >= DK.morph) return;
    // まぶたの線は顔の中で目へ縮む。顔の外へはみ出す所は、まぶたの影（h）といっしょに消える
    var fp = Dk.facePts ? Dk.facePts().map(function (q) { return toScr(cm, q); }) : null;
    [0, 1].forEach(function (i) {
      var e = Dk.eye(i), sp = toScr(cm, e), w = Dk.EYES[i][2] * cm.z, cx = lerp(i ? 720 : 240, sp[0], f), cy = lerp(300, sp[1], f), W = lerp(500, w, f);
      function draw() { Dk.lash(x, cx, cy, W, lerp(0, 3.2 * cm.z, f), lerp(3.6, 2.3 * cm.z, f), Math.round(lerp(10, 4, f)), lerp(12, 5 * cm.z, f), b + i, true); }
      if (!fp) { draw(); return; }
      if (h > 0.01) { x.save(); x.globalAlpha = h * h; draw(); x.restore(); }
      x.save(); x.beginPath(); fp.forEach(function (q, j) { if (j) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.closePath(); x.clip(); draw(); x.restore();
    });
  }
  function answerFx(x, id, on, af, clock, b) {
    var i, k = ease((af - 0.6) / 0.5);
    if (id === 'scarf') { x.save(); x.strokeStyle = 'rgba(200,70,50,' + 0.7 * on + ')'; x.lineWidth = 1.6; var sh = ((af - 0.6) * 0.8) % 1; x.strokeStyle = 'rgba(255,170,140,' + 0.55 * on + ')'; x.lineWidth = 3; x.lineCap = 'round'; [[944, 806, 950, 860], [984, 804, 1012, 860]].forEach(function (q) { var y0 = lerp(q[1], q[3], sh), xx = lerp(q[0], q[2], sh); x.beginPath(); x.moveTo(xx - 8, y0); x.lineTo(xx + 8, y0 + 3); x.stroke(); }); x.restore(); twinkle(x, 930, 800, 5, on * 0.8); }
    else if (id === 'juice') { var dp = (af * 1.3) % 1, dxp = 1140 + dp * 20, dyp = 266 + dp * 12; x.save(); x.fillStyle = 'rgba(240,166,58,' + 0.9 * on + ')'; if (dp < 0.8) { x.beginPath(); x.ellipse(dxp, dyp, 3.4, 2.2, 0.5, 0, 7); x.fill(); } else { x.strokeStyle = 'rgba(255,220,150,' + on + ')'; x.lineWidth = 1; x.beginPath(); x.ellipse(1162, 278, 4 + (dp - 0.8) * 30, 1.5 + (dp - 0.8) * 8, 0, 0, 7); x.stroke(); } x.restore(); twinkle(x, 1176, 276, 4, on * 0.7); twinkle(x, 1160, 330, 3.5, on * 0.5 * Math.abs(Math.sin(clock * 3))); }
    else if (id === 'mug') { x.save(); x.strokeStyle = 'rgba(255,214,160,' + 0.55 * on + ')'; x.lineWidth = 2.4; x.beginPath(); x.arc(1062, 372, 35 + Math.sin(clock * 3) * 0.6, 0, 7); x.stroke(); x.globalAlpha = 0.5 * on; x.fillStyle = '#fff0d8'; x.beginPath(); x.ellipse(1000 + Math.sin(clock * 1.5) * 6, 210, 9, 3, -0.4, 0, 7); x.fill(); x.restore(); }
    else if (id === 'coin') { var g = (af - 0.6) * 1.6, ga = lerp(2.4, 0.7, ease(g % 1)); x.save(); x.strokeStyle = 'rgba(255,255,255,' + 0.95 * on + ')'; x.lineWidth = 1.6; x.lineCap = 'round'; x.beginPath(); x.arc(950, 296, 12.2, ga + 3.1, ga + 3.6); x.stroke(); x.strokeStyle = 'rgba(255,240,210,' + 0.5 * on + ')'; x.lineWidth = 1.2; x.beginPath(); x.arc(950, 332, 13.5, 0, 7); x.stroke(); x.restore(); twinkle(x, 941, 289, 4, on * Math.abs(Math.sin(clock * 4))); }
    else if (id === 'crumbs') { for (i = 0; i < 7; i++) { var px = 864 + K.hash(i, 1, 21) * 44 - 22, py = 364 + K.hash(i, 2, 21) * 36 - 18, ph = (clock * 1.6 + i * 0.37) % 1; twinkle(x, px, py, 3 + 2 * Math.sin(ph * 3.14), on * Math.sin(ph * 3.14)); } x.save(); x.globalAlpha = on; x.strokeStyle = 'rgba(255,246,214,0.75)'; x.lineWidth = 1.2; x.lineCap = 'round'; var sh = (af * 0.9) % 1; x.beginPath(); x.moveTo(836 + sh * 50, 330 + sh * 30); x.lineTo(826 + sh * 50, 324 + sh * 30); x.stroke(); x.restore(); }
    else if (id === 'cat') { twinkle(x, 794, 218, 5, on * Math.abs(Math.sin(clock * 3))); twinkle(x, 660, 190, 3.5, on * 0.6); }
    else if (id === 'ruler') { x.save(); x.translate(568, 420); x.rotate(-Math.PI / 2 + 0.04); var p = lerp(-100, 100, ((af - 0.6) * 0.7) % 1); var g2 = x.createLinearGradient(p - 30, 0, p + 30, 0); g2.addColorStop(0, 'rgba(255,255,255,0)'); g2.addColorStop(0.5, 'rgba(255,255,255,' + 0.5 * on + ')'); g2.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g2; x.fillRect(-91, -16, 182, 32); x.restore(); }
    else if (id === 'stickers') { var n = 0; for (i = 0; i < 20; i++) { var have = i < 11 ? st.stk.got[i] : st.stk.cats[i - 11]; if (st.stk.n > 0 && !have) continue; var col = i % 4, row = Math.floor(i / 4), lx = -76 + 22 + col * 36, ly = -103 + 46 + row * 36, a = 0.1, px2 = 505 + lx * Math.cos(a) - ly * Math.sin(a), py2 = 150 + lx * Math.sin(a) + ly * Math.cos(a), ph2 = (clock * 1.2 + n * 0.29) % 1; twinkle(x, px2 + 6, py2 - 6, 3.5, on * Math.sin(ph2 * 3.14)); n++; } }
    else if (id === 'book') { var lift = Math.sin(K.clamp((af - 0.6) / 1.4, 0, 1) * Math.PI) * on, L2 = 26 + 18 * lift; x.save(); x.translate(240, 152); x.rotate(-0.06); x.translate(168, 112); x.fillStyle = 'rgba(30,20,10,' + 0.3 * lift + ')'; x.beginPath(); x.moveTo(-L2 - 4, 2); x.lineTo(2, -L2 - 4); x.lineTo(2, 2); x.fill(); x.fillStyle = '#e4dac0'; x.beginPath(); x.moveTo(-L2, 0); x.quadraticCurveTo(-L2 * 0.5, -L2 * 0.5 - 8 * lift, -L2 * 0.62 - 6 * lift, -L2 * 0.62 - 6 * lift); x.quadraticCurveTo(-L2 * 0.5 - 8 * lift, -L2 * 0.5, 0, -L2); x.lineTo(0, 0); x.closePath(); x.globalAlpha = lift; x.fill(); x.strokeStyle = 'rgba(90,70,40,0.5)'; x.lineWidth = 0.8; x.stroke(); x.restore(); twinkle(x, 150, 80, 5, on * Math.abs(Math.sin(clock * 3))); }
  }

  // ---------- 病室（第5案）: 横から見た病室の一枚絵（js/ward.js）。字は、ママの言葉と最後の一行だけ ----------
  var wLine = null;
  function wardLine() { if (wLine) return wLine; var out = []; (st.trails || []).forEach(function (tr) { if (!tr) return; tr.forEach(function (v) { if (v != null && v >= 0) out.push(K.clamp((v - C.TOP) / (C.BOT - C.TOP), 0, 1)); }); }); if (out.length < 20) for (var i = 0; i < 300; i++) out.push(0.5 + 0.3 * Math.sin(i / 14)); return (wLine = out); }
  // カメラ（部屋の座標の中心、寄り）: 引き → 画面と机の紙 → ママの手と顔 → 少し引く
  function wardCam() {
    var keys = [[TT.ward0, [960, 540], 1], [TT.mon0, [960, 540], 1], [TT.mon1, [660, 380], 1.5], [TT.hand0, [660, 380], 1.5], [TT.hand1, [810, 620], 1.75], [TT.mienai, [810, 620], 1.75], [TT.black0, [830, 600], 1.3]], i;
    if (t <= keys[0][0]) return { c: keys[0][1], z: keys[0][2] };
    for (i = 0; i < keys.length - 1; i++) if (t < keys[i + 1][0]) { var a = keys[i], b = keys[i + 1], f = ease((t - a[0]) / Math.max(0.001, b[0] - a[0])); return { c: [lerp(a[1][0], b[1][0], f), lerp(a[1][1], b[1][1], f)], z: a[2] * Math.pow(b[2] / a[2], f) }; }
    var L = keys[keys.length - 1]; return { c: L[1], z: L[2] };
  }
  function wardFrame(x, clock) {
    var W = K.Ward, wcv = W && W.paint(); if (!wcv) return; var cm = wardCam(), z = 0.5 * cm.z, beat = (t - TT.desk - 9.2) / 0.86;
    x.save(); x.translate(480, 270); x.scale(z, z); x.translate(-cm.c[0], -cm.c[1]); x.drawImage(wcv, 0, 0);
    W.draw(x, { t: t, beat: beat, line: wardLine(), wake: ease((t - TT.ward0 - 0.6) / 1.4), reach: ease((t - TT.reach0) / (TT.reach1 - TT.reach0)), eye: ease((t - TT.eye0m) / (TT.eye1m - TT.eye0m)) * (1 - 0.6 * ease((t - TT.black0 + 1.2) / 1.2)) });
    x.restore();
    x.fillStyle = 'rgba(6,8,22,0.18)'; x.fillRect(0, 0, C.W, C.H);
    function S(px, py) { return [480 + (px - cm.c[0]) * z, 270 + (py - cm.c[1]) * z]; }
    return S;
  }
  function drawWard(clock) {
    var x = Sc.begin2d(), en = K.lang === 'en', i;
    x.fillStyle = '#0c0a12'; x.fillRect(0, 0, C.W, C.H);
    var S = wardFrame(x, clock);
    if (S) {
      // ママの言葉（赤ペンの赤）。ママの顔のそばに
      var mp = S(K.Ward.HEADM[0] - 120, K.Ward.HEADM[1] - 150);
      hand(x, LN('f_mama_mitsuketa'), TT.mitsuketa, TT.mienai - 0.2, K.clamp(mp[0], 160, 800), K.clamp(mp[1], 70, 440), en ? 28 : 34, { cps: 4, col: '#ff8a70', halo: 7, hc: 'rgba(16,12,30,0.78)' });
      hand(x, LN('f_mama_mienai'), TT.mienai, TT.black0 + 0.4, 480, 486, en ? 26 : 32, { cps: 6, col: '#ff8a70', halo: 7, hc: 'rgba(16,12,30,0.78)' });
    }
    // 黒 → 脈打つ赤い線が、右へ進みながら、まっすぐになる ＋ 最後の一行
    var bk = ease((t - TT.black0) / (TT.black1 - TT.black0)); if (bk > 0) { x.fillStyle = 'rgba(4,4,8,' + bk + ')'; x.fillRect(0, 0, C.W, C.H); }
    if (t > TT.black1) {
      var p = ease((t - TT.black1 - 0.3) / 3.2), x0 = 120, x1 = 840, xe = lerp(x0, x1, p), y0 = 330, flatAt = lerp(x0, x1, 0.62);
      x.save(); x.strokeStyle = '#d8402c'; x.lineWidth = 2.6; x.lineJoin = 'round'; x.beginPath();
      for (i = 0; i <= 200; i++) { var xx = lerp(x0, x1, i / 200); if (xx > xe) break; var ph = ((xx - x0) % 90) / 90, amp = xx < flatAt ? 1 - 0.55 * (xx - x0) / (flatAt - x0) : 0, yy = y0 + amp * (ph > 0.42 && ph < 0.47 ? -46 : ph >= 0.47 && ph < 0.52 ? 26 : ph >= 0.6 && ph < 0.72 ? -8 : 0); if (i) x.lineTo(xx, yy); else x.moveTo(xx, yy); }
      x.stroke(); if (p < 1) { x.fillStyle = '#ff5a3c'; x.save(); x.translate(xe, xe < flatAt ? y0 : y0); K.heart(x, 6); x.fill(); x.restore(); } x.restore();
      hand(x, LN('f_juuni'), TT.juuni, TT.title - 0.3, 480, 230, en ? 26 : 30, { cps: 6, col: '#f3ead6', halo: 0 });
    }
    var wi = ease((t - TT.title + 0.5) / 0.5); if (wi > 0) { x.fillStyle = 'rgba(244,236,216,' + wi + ')'; x.fillRect(0, 0, C.W, C.H); }
    present(x, clock);
  }
  // ---------- 本当の題名 ----------
  var paperCv = null;
  function paperBg() { if (paperCv) return paperCv; var c = wc.canvas(960, 540), x = c.getContext('2d'), r = wc.rng(77), i; x.fillStyle = '#f4ecd8'; x.fillRect(0, 0, 960, 540); for (i = 0; i < 26; i++) wc.blob(x, r() * 960, r() * 540, 60 + r() * 140, 40 + r() * 90, { c: r() < 0.5 ? '#e6dcc2' : '#efe4cc', a: 0.18, r: r, n: 5 }); x.fillStyle = 'rgba(120,96,64,0.06)'; for (i = 0; i < 1600; i++) x.fillRect(r() * 960, r() * 540, 1, 1); return (paperCv = c); }
  function drawTitle(clock) {
    var x = Sc.begin2d(), rel = t - TT.title, en = K.lang === 'en', a = ease(rel / 0.8), i; x.drawImage(paperBg(), 0, 0);
    var sz = en ? 120 : 150, lx = 480, ly = 228; txt(x, K.t('logo'), lx, ly, sz, { col: INK, alpha: a, halo: 4, haloCol: INK });
    if (!en) { var L0 = lx - sz; x.save(); x.globalAlpha = a; K.seal(x, L0 + 2.27 * sz, ly + 0.29 * sz, 24, '軌'); x.restore(); txt(x, 'KISEKI', L0 + 2.1 * sz, ly - 0.18 * sz, 26, { align: 'left', col: RED, alpha: a }); }
    var f = K.save.first && K.save.first.length > 20 ? K.save.first : null, u = ease((rel - 0.8) / 1.8), n = f ? f.length : 60, x0 = lx - 160, x1 = lx + 160; x.save(); x.lineJoin = 'round'; x.lineCap = 'round'; x.strokeStyle = RED; x.lineWidth = 4; x.beginPath();
    for (i = 0; i < n * u; i++) { var X = lerp(x0, x1, i / (n - 1)), Y = f ? 312 + (f[i] - 350) * 0.24 : 312 + Math.sin(i / n * 7) * 6 * Math.sin(i / n * 3.14); if (i) x.lineTo(X, Y); else x.moveTo(X, Y); } x.stroke(); x.restore();
    if (u >= 1) { var eY = f ? 312 + (f[n - 1] - 350) * 0.24 : 312; K.PAINT.dot(x, x1, eY, 4.6, 0.5); }
    if (u > 0 && u < 1) { var ti = Math.floor(n * u), tX = lerp(x0, x1, ti / (n - 1)), tY = f ? 312 + (f[Math.min(n - 1, ti)] - 350) * 0.24 : 312; K.PAINT.dot(x, tX, tY, 5, 0.6); }
    txt(x, K.t('sub'), 480, 372, en ? 21 : 23, { col: '#3b4260', alpha: ease((rel - 2.6) / 0.8) });
    var c = ease((t - TT.tsuzuku) / 0.8); if (c > 0) txt(x, LN('f_tsuzuku'), 900, 504, en ? 18 : 21, { col: '#4a5378', alpha: c, align: 'right' });
    var o = ease((t - TT.end + 0.8) / 0.8); if (o > 0) { x.fillStyle = 'rgba(244,236,216,' + o + ')'; x.fillRect(0, 0, C.W, C.H); }
    if (rel < 0.4) { x.fillStyle = 'rgba(244,236,216,' + (1 - rel / 0.4) + ')'; x.fillRect(0, 0, C.W, C.H); }
    present(x, clock);
  }
})(typeof window !== 'undefined' ? window : globalThis);
