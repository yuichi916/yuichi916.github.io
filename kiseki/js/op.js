// OP（約40秒。押せば飛ばせる）と、起動の画面（読み込みバーの上を走る人）。
// 一本の線が、絵から絵へそのままつながる: 点 → 線 → 地面 → 紙の縁 → 窓枠 → 紙飛行機の軌跡 → ロケットの光 → 襟巻き → 紙の束の線 → 二つの点。
// 絵の区切りの秒は、下の CUE の表に全部まとめてある。曲（music/op.mp3）の頂点に合わせる時は、この表の t だけを直せばよい。
(function (root) {
  'use strict';
  var K = root.K, C = K.C, A = K.actor, wc = K.wc, Sc = K.Scene, RED = '#d8402c', INK = '#22305c';
  // ---- 前の版からの道具（desk.js・finale.js も使う。形を変えない） ----
  var P = K.PAINT = {};
  P.night = function (w, h, seed, o) {
    o = o || {}; var c = wc.canvas(w, h), x = c.getContext('2d'), r = wc.rng(seed || 7), i, g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, o.top || '#141a3a'); g.addColorStop(0.6, o.mid || '#26305e'); g.addColorStop(1, o.bot || '#4a4a78'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (i = 0; i < 60; i++) { var bx = r() * w, by = r() * h, br = w * (0.06 + r() * 0.15), bg = x.createRadialGradient(bx, by, 0, bx, by, br), bc = i % 2 ? (o.b1 || '#1c2450') : (o.b2 || '#3a3f74'); bg.addColorStop(0, wc.rgba(bc, 0.2)); bg.addColorStop(0.55, wc.rgba(bc, 0.12)); bg.addColorStop(1, wc.rgba(bc, 0)); x.save(); x.translate(bx, by); x.scale(1, 0.42 + r() * 0.3); x.translate(-bx, -by); x.fillStyle = bg; x.fillRect(bx - br, by - br, br * 2, br * 2); x.restore(); } for (i = 0; i < 26; i++) wc.blob(x, r() * w, r() * h, w * (0.04 + r() * 0.1), h * (0.02 + r() * 0.06), { c: i % 2 ? (o.b1 || '#1c2450') : (o.b2 || '#3a3f74'), a: 0.1, n: 16, r: r, v: 0.9, d: 3, base: 0.1, edge: 0.02 });
    for (i = 0; i < (o.stars == null ? 240 : o.stars); i++) { var s = r() < 0.08 ? 1.7 : 0.5 + r() * 0.8; x.fillStyle = 'rgba(255,' + (236 + r() * 19 | 0) + ',' + (200 + r() * 55 | 0) + ',' + (0.35 + r() * 0.6) + ')'; x.beginPath(); x.arc(r() * w, Math.pow(r(), 1.2) * h * (o.starH || 1), s, 0, 7); x.fill(); }
    return c;
  };
  P.soft = function (x, bx, by, rx, ry, col, a) { var g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, wc.rgba(col, a)); g.addColorStop(0.55, wc.rgba(col, a * 0.62)); g.addColorStop(0.86, wc.rgba(col, a * 0.34)); g.addColorStop(1, wc.rgba(col, 0)); x.save(); x.translate(bx, by); x.scale(rx, ry); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); };
  P.dot = function (x, px, py, r, k) { var g = x.createRadialGradient(px - r * 0.3, py - r * 0.4, 1, px, py, r); g.addColorStop(0, '#ffb08c'); g.addColorStop(0.4, '#f0502f'); g.addColorStop(1, '#a51f17'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); Sc.glow(px, py, r * 6, '#ff5a38', k == null ? 0.6 : k); };

  var OA = K.OPA;
  // op_art.js が読まれていない時: OP は飛ばし、起動は押せば始まるだけにする（止めない）
  if (!OA) { if (root.console) console.error('js/op_art.js が index.html にない'); K.OP = { start: function (cb) { if (cb) cb(); }, step: function () { }, draw: function () { }, skip: function () { }, work: function () { return 0; }, preload: function () { } }; K.Boot = { done: false, tap: function () { this.done = true; }, frame: function () { Sc.begin2d(); Sc.present({ cam: 0, A: K.THEMES.blank, time: 0, boil: 0, view: [480, 270, 1], nowX: -9999, reveal: 1, sat: 1 }); } }; return; }

  // ================= 絵の区切り（秒） =================
  // t: その絵が始まる秒。次の絵の t までがその絵の長さ。曲に合わせる時は t だけを直せばよい。
  //   dot〜desk: 点は決まった速さで進み、カメラ（寄り・引き）は t に合わせて動く。plane・stack: 動きが全部、長さと同じ割合で伸び縮みする。
  //   rocket・elder: カメラと光の筋の伸びが t に合わせて動く。two: シールは始まりの 0.5 秒後に貼られ、最後の 0.9 秒で紙の色になる。end: OP が終わり、一夜へ。
  // say: その絵の中で文字を出す [出す秒, 消す秒]（絵の始まりからの秒）。snd: 曲（op.mp3）がない時に鳴らす audio.js の音（ある時は鳴らさない）。
  // 曲に合わせる目安: 最初の大きな音 → 'desk'（机へ引く）、曲の頂点（K.music.INFO.op.peak）→ 'elder'（老人の背中）。
  // いまの秒は music/op.mp3（55 秒）に合わせた: 8 秒で弦が入る（文字の一つめの最中）／18.3 秒の一つめの頂点で紙飛行機が窓を出る（plane の t + 長さ×0.52）／
  //   28〜33 秒で老人が手を上げ（elder の t + 2.2〜3.9 秒）／32〜44 秒の二つめのふくらみ（34 秒がいちばん明るい）で、老人の絵が机の上の紙の束のいちばん上だと分かり、
  //   束のどの絵の赤い線も机の上で一本にまとまって、白い紙の上で点になる／38.6〜44.6 秒で二つの点と文字。白い紙が画面いっぱいになり、点が次の夜（はじめての人は二夜）の「いま」の点の位置 (700,350) へ。
  //   曲は 44.6 秒で終わる（その MFADE 秒前から消す。曲の 46 秒からの静かな所は使わない）。曲がない時も同じ秒。
  var CUE = [
    { id: 'dot', t: 0.0, snd: 'op' },
    { id: 'line', t: 2.0 },
    { id: 'girl', t: 5.0, say: [1.2, 5.2] },
    { id: 'desk', t: 10.6, snd: 'desk' },
    { id: 'plane', t: 14.7 },
    { id: 'rocket', t: 21.7 },
    { id: 'elder', t: 28.0 },
    { id: 'stack', t: 33.4 },
    { id: 'two', t: 38.6, say: [1.2, 3.6] },
    { id: 'end', t: 44.6 }
  ];
  // 紙飛行機と紙の束の動きを作った時の長さ（表の長さに合わせて、同じ割合で伸び縮みする）。曲の終わりを消しはじめる秒（end の何秒前か）
  var D0 = { plane: 5.2, stack: 5.2, two: 6.0 }, MFADE = 2.4;
  var SAY = { girl: [['この子は、あなたの', 'This child walks'], ['三秒うしろを歩いている。', 'three seconds behind you.']], two: [['追いついたら、会える。', 'Catch up, and you will meet.']] };

  var O = K.OP = { t: 0, on: false, CUE: CUE, SAY: SAY }, done = null, fired = {}, mp3 = false, fromBoot = false, dtNow = 1 / 60, scarfE = null, snapC = null, mfade = false;
  function cue(id) { for (var i = 0; i < CUE.length; i++) if (CUE[i].id === id) return CUE[i].t; return 0; }
  function shotAt(T) { for (var i = CUE.length - 2; i >= 0; i--) if (T >= CUE[i].t) return i; return 0; }
  O.cue = cue;

  // ---- 曲: music/op.mp3 があればそれ、なければ audio.js の音 ----
  function musicStart() { var M = K.music; mp3 = false; if (!M || typeof M.play !== 'function') return; try { mp3 = M.play('op', { fade: 0.05 }) === true; } catch (e) { mp3 = false; } }
  function musicCheck() { var M = K.music; if (mp3 && O.t > 0.7 && !(M.playing && M.playing('op'))) { mp3 = false; try { M.stop(0.1); } catch (e) { } fallback(true); } if (mp3 && M.playing && M.playing('op') && M.time) { var mt = M.time(); if (isFinite(mt) && mt > 0 && Math.abs(mt - O.t) > 0.06 && Math.abs(mt - O.t) < 3) O.t += (mt - O.t) * 0.5; } }
  function fallback(late) { CUE.forEach(function (c) { if (c.snd && !fired[c.id] && O.t >= c.t - 0.001) { fired[c.id] = true; sound(c.snd); } }); }
  function sound(s) { var a = K.audio; if (!a) return; try { if (s === 'op') { if (a.op) a.op(); } else if (a.scene) a.scene(s); } catch (e) { } }
  function musicStop(sec) { if (K.audio && K.audio.opStop) K.audio.opStop(sec || 0.4); if (mp3 && K.music && K.music.stop) { try { K.music.stop(sec || 0.8); } catch (e) { } } }

  O.preload = function () { OA.work(0); };
  O.work = function (ms) { return OA.work(ms); };
  O.start = function (cb, o) {
    o = o || {}; done = cb; O.t = o.t || 0; O.on = true; fired = {}; fromBoot = !!o.fromBoot; scarfE = null; snapC = null; snapM = null; mixC = null; mfade = false; Sc.poseX = null; Sc.reset(); Sc.reveal = 1; Sc.titleT = 9;
    OA.work(12); musicStart(); if (!mp3) fallback();
  };
  function finish() { if (!O.on) return; O.on = false; musicStop(1.5); Sc.poseX = null; release(); var f = done; done = null; if (f) f(); }
  // OP の大きな絵を放す（遊びの間は持たない）
  function release() { OA.free(); snapC = null; snapM = null; mixC = null; mk = tk = hk = null; scarfE = null; }
  O.skip = function () { if (!O.on || O.t < 0.35) return; musicStop(0.4); finish(); };
  // 曲の終わり: end の MFADE 秒前から消していく（曲の静かな所は使わず、ふくらみの終わりで閉じる）
  function fadeOut() { mfade = true; try { if (mp3 && K.music && K.music.stop) K.music.stop(MFADE + 0.2); else if (K.audio && K.audio.opStop) K.audio.opStop(MFADE); } catch (e) { } }
  O.step = function (dt) {
    dtNow = dt; O.t += dt; OA.work(O.t < 2 ? 9 : 5); if (!mfade && O.t >= cue('end') - MFADE) fadeOut(); if (!mfade) { if (mp3) musicCheck(); if (!mp3) fallback(); }
    if (O.t >= cue('end')) finish();
  };

  // ================= 道具 =================
  var F_HAND = "'KisekiHand','Zen Kurenaido','Klee One',sans-serif", CREAM = '#f1e8d6';
  function sm(f) { return K.smooth(f); }
  function lerp(a, b, f) { return a + (b - a) * f; }
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function boil(T) { return Math.floor(T * 12); }
  function cam(cx, cy, z, r) { return { cx: cx, cy: cy, z: z, r: r || 0 }; }
  function applyCam(x, c) { x.translate(480, 270); if (c.r) x.rotate(c.r); x.scale(c.z, c.z); x.translate(-c.cx, -c.cy); }
  function toS(c, X, Y) { var dx = (X - c.cx) * c.z, dy = (Y - c.cy) * c.z, co = Math.cos(c.r), si = Math.sin(c.r); return [480 + dx * co - dy * si, 270 + dx * si + dy * co]; }
  function glow(p, r, col, a) { if (O.noGlow) return; Sc.glow(p[0], p[1], r, col, a); }
  // 一文字ずつ書かれていく字（中央そろえ）
  function writeText(x, s, cx, cy, size, t0, t, o) {
    o = o || {}; if (t < t0) return; var a = o.alpha == null ? 1 : o.alpha; if (a <= 0) return; x.save(); x.font = size + 'px ' + F_HAND; x.textBaseline = 'middle'; x.textAlign = 'left'; var w = x.measureText(s).width, x0 = cx - w / 2, n = (t - t0) * (o.cps || 15), i, k = Math.floor(n);
    x.lineJoin = 'round'; x.lineWidth = o.halo || 7; x.strokeStyle = o.haloCol || 'rgba(8,10,26,0.55)'; x.fillStyle = o.col || CREAM;
    var pre = s.slice(0, Math.min(s.length, k)); x.globalAlpha = a; x.strokeText(pre, x0, cy); x.fillText(pre, x0, cy);
    if (k < s.length) { var px = x0 + x.measureText(pre).width, ch = s[k], f = n - k; x.globalAlpha = a * f; x.strokeText(ch, px, cy + (1 - f) * 3); x.fillText(ch, px, cy + (1 - f) * 3); }
    x.restore();
  }
  function sayLines(x, id, u, cx, y0, size, gap) { var c = CUE[idx(id)], s = c.say; if (!s || u < s[0] - 0.01) return; var a = cl((s[1] - u) / 0.5, 0, 1), en = K.lang === 'en', ls = SAY[id]; ls.forEach(function (l, i) { var str = en ? l[1] : l[0], t0 = s[0] + (i ? (en ? ls[0][1] : ls[0][0]).length / 15 + 0.25 : 0); writeText(x, str, cx, y0 + i * gap, size, t0, u, { alpha: a }); }); }
  function idx(id) { for (var i = 0; i < CUE.length; i++) if (CUE[i].id === id) return i; return 0; }
  // とばす案内: 右下に、テープでとめた紙の切れはし（どの絵の上でも読めるように、紙の上に濃い字）
  var tagC = {};
  function tagArt(s) {
    if (tagC[s]) return tagC[s]; var fo = !document.fonts || !document.fonts.check || document.fonts.check("24px 'KisekiHand'"); if (!fo && O.t < 4) return null;
    var S = 2, x0 = wc.canvas(8, 8).getContext('2d'); x0.font = "24px " + F_HAND; var tw = x0.measureText(s).width, w = Math.ceil(tw + 34), h = 42, c = wc.canvas((w + 16) * S, (h + 16) * S), x = c.getContext('2d'), r = wc.rng(29), p = [], X, i;
    x.setTransform(S, 0, 0, S, 8 * S, 8 * S);
    for (X = 0; X <= w; X += 7) p.push([X, (r() - 0.5) * 2.6 + (X % 14 ? 1 : -0.6)]); p.push([w + 1.4, h * 0.5]); for (X = w; X >= 0; X -= 7) p.push([X, h + (r() - 0.5) * 2.6 + (X % 14 ? -0.8 : 0.8)]); p.push([-1.2, h * 0.5]);
    x.save(); x.translate(2, 3.4); x.fillStyle = 'rgba(8,8,20,0.34)'; OA.P(x, p, true); x.fill(); x.restore();
    x.fillStyle = '#f2e9d5'; OA.P(x, p, true); x.fill(); x.save(); OA.P(x, p, true); x.clip(); for (i = 0; i < 5; i++) wc.blob(x, r() * w, r() * h, 20 + r() * 30, 8 + r() * 10, { c: i % 2 ? '#e4d6b6' : '#fbf6ea', a: 0.3, n: 3, r: r, v: 0.4 }); for (i = 0; i < 260; i++) { x.fillStyle = r() < 0.6 ? 'rgba(120,98,76,0.12)' : 'rgba(255,255,255,0.4)'; x.fillRect(r() * w, r() * h, 0.7, 0.7); } x.restore();
    x.strokeStyle = 'rgba(110,88,60,0.4)'; x.lineWidth = 0.8; OA.P(x, p, true); x.stroke();
    x.save(); x.translate(10, 2); x.rotate(-0.5); x.fillStyle = 'rgba(232,214,160,0.75)'; x.fillRect(-11, -6, 22, 12); x.restore();
    K.sceneText(x, s, w / 2 + 3, h / 2 + 1, 24, { col: INK });
    return (tagC[s] = { cv: c, w: w + 16, h: h + 16 });
  }
  function skipHint(x, T) { if (T < 1.4) return; var a = cl((T - 1.4) / 0.6, 0, 1) * cl((cue('end') - 1.1 - T) / 0.5, 0, 1); if (a <= 0) return; var g = tagArt(K.T('押すと、とばす', 'tap to skip')); if (!g) return; x.save(); x.globalAlpha = a * 0.95; x.translate(948 - g.w / 2, 518 - g.h / 2); x.rotate(-0.022); x.drawImage(g.cv, -g.w / 2, -g.h / 2, g.w, g.h); x.restore(); }
  function darkFill(x, a) { x.save(); x.globalAlpha = a == null ? 1 : a; if (!OA.put(x, 'dark')) { x.fillStyle = '#0c0e21'; x.fillRect(0, 0, 960, 540); } x.restore(); }

  // ================= 1〜4: 点、線、旅人、机（紙の世界と机は同じ座標。紙は机の (0,0)-(960,540)） =================
  var X0 = OA.X0, XS = OA.XS, V = 84, ACC = 0.7, lineY = OA.lineY;
  function dotX(T) { var s = T - cue('line'), d = s <= 0 ? 0 : s < ACC ? V * s * s / (2 * ACC) : V * (s - ACC / 2), X = X0 + d, k = XS - 50; return X > k ? XS - 50 * Math.exp(-(X - k) / 50) : X; }
  function dotT(X) { var d = X - X0, d0 = V * ACC / 2; return cue('line') + (d <= 0 ? 0 : d < d0 ? Math.sqrt(2 * ACC * d / V) : ACC / 2 + d / V); }
  function girlX(T) { return Math.min(dotX(T - 3), dotX(T) - 210); }
  var CY = 326, DESKC = cam(560, 330, 0.5, 0.05);
  function followCam(T) {
    var tl = cue('line'), tg = cue('girl'), td = cue('desk'), y0 = lineY(X0), z, sx, cy;
    if (T < tl) { z = lerp(2.75, 2.5, T / tl); sx = 480; cy = y0 - 10 / z; }
    else { var f1 = sm((T - tl) / (tg - tl)), f2 = sm((T - tg) / (td - tg)); z = T < tg ? lerp(2.5, 1.75, f1) : lerp(1.75, 1.42, f2); sx = T < tg ? lerp(480, 640, f1) : lerp(640, 700, f2); cy = lerp(y0 - 4, CY, f1); }
    return cam(dotX(T) - (sx - 480) / z, cy, z, 0);
  }
  function worldCam(T) {
    var td = cue('desk'); if (T < td) return followCam(T);
    var f = followCam(T), e = sm((T - td) / 3.4), z = Math.exp(lerp(Math.log(f.z), Math.log(DESKC.z), e)) * (1 + 0.05 * sm((T - td - 3.2) / 2.2));
    return cam(lerp(f.cx, DESKC.cx, e), lerp(f.cy, DESKC.cy, e), z, lerp(0, DESKC.r, e));
  }
  // 塗り（過去）は点の少しうしろまで。ふちは、にじんで薄くなる
  function paintUpTo(x, n, Xp, T) {
    var k = sm((T - cue('line')) / 1.2), j, y; if (k <= 0) return; x.save(); x.globalAlpha = k; OA.part(x, n, 0, 0, Math.max(0, Xp - 40), 540); x.restore();
    for (j = 0; j < 3; j++) { x.save(); x.beginPath(); x.moveTo(Xp - 42, -2); for (y = -2; y <= 560; y += 16) x.lineTo(Xp - 40 + (j + 1) * 12.5 + Math.sin(y * 0.045 + j * 2.1) * 6 + Math.sin(y * 0.13 + j) * 3, y); x.lineTo(Xp - 42, 560); x.closePath(); x.clip(); x.globalAlpha = k * [0.75, 0.45, 0.25][j]; OA.part(x, n, Xp - 44, 0, 60, 540); x.restore(); }
  }
  function drawPaper(x, T, c, o) {
    o = o || {}; var b = boil(T), Xd = dotX(T), yd = lineY(Xd);
    OA.put(x, 'pbase'); OA.put(x, 'psketch');
    var dim = o.dim == null ? 0 : o.dim; if (dim > 0) { var dg = x.createLinearGradient(Xd - 96, 0, Xd - 16, 0); dg.addColorStop(0, 'rgba(22,26,58,0)'); dg.addColorStop(1, 'rgba(22,26,58,' + (0.42 * dim) + ')'); x.fillStyle = dg; x.fillRect(Xd - 96, 0, 1100, 540); }
    paintUpTo(x, 'paint', Xd - 4, T);
    OA.part(x, 'pline', 0, 0, Xd, 540);
    // 旅人（ミチ）。点の三秒うしろ
    var tg = cue('girl'); if (T >= tg) { var Xg = girlX(T), v = (Xg - girlX(T - 0.05)) / 0.05, ap = sm((T - tg) / 0.5); x.save(); x.globalAlpha = ap; A.michi(x, Xg, lineY(Xg) + 0.5, { t: T, phase: Xg / 6.5, u: 140, scale: 0.92, still: v < 6, boil: b }); x.restore(); if (ap < 1) { x.save(); x.globalAlpha = (1 - ap) * 0.8; OA.pencil(x, [[Xg - 12, lineY(Xg) - 2], [Xg - 4, lineY(Xg) - 58], [Xg + 10, lineY(Xg) - 4]], 1.2, 0.8, b); x.restore(); } }
    // 点
    // 点: はじめの三つの音でふくらみ、動きだす前に、少しかがむ
    var kd = fromBoot ? 1 : sm((T - 0.25) / 0.75), tl0 = cue('line'), pu = 0, q2 = 0, k2; [0, 0.55, 1.1].forEach(function (tk) { pu += 0.14 * Math.exp(-Math.pow((T - tk - 0.04) / 0.09, 2)); });
    if (T > tl0 - 0.45 && T < tl0 + 0.4) { k2 = T < tl0 ? sm((T - tl0 + 0.45) / 0.45) : 1 - sm((T - tl0) / 0.4); q2 = T < tl0 ? k2 : -0.6 * k2; }
    x.save(); x.translate(Xd, yd); x.scale((1 + pu) * (1 + 0.16 * q2), (1 + pu) * (1 - 0.13 * q2)); OA.dot(x, 0, 0, 7.5, b, kd); x.restore();
    if (!o.noGlow) { var p = toS(c, Xd, yd), br = 1 + 0.12 * Math.sin(T * 3.1); glow(p, 34 * c.z * br, '#ff6a48', 0.55 * kd); glow(p, 12 * c.z, '#ffd0b0', 0.35 * kd); }
  }
  // 闇: 線のまわりから、紙がにじんで見えてくる
  var mk = null, mkx, tk = null, tkx, blot = [];
  function blots() { if (blot.length) return; for (var k = 0; k < 4; k++) { var c = wc.canvas(96, 96), x = c.getContext('2d'), r = wc.rng(300 + k), i; for (i = 0; i < 7; i++) { var bx = 48 + (r() - 0.5) * 26, by = 48 + (r() - 0.5) * 22, br = 18 + r() * 16, g = x.createRadialGradient(bx, by, 0, bx, by, br); g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(0.6, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 96, 96); } blot.push(c); } }
  function darkOver(x, T, c, a) {
    if (a <= 0.003) return; blots(); var cw = x.canvas.width, ch = x.canvas.height, mw = Math.ceil(cw / 4), mh = Math.ceil(ch / 4), tw = Math.ceil(cw / 2), th = Math.ceil(ch / 2);
    if (!mk || mk.width !== mw || mk.height !== mh) { mk = wc.canvas(mw, mh); mkx = mk.getContext('2d'); tk = wc.canvas(tw, th); tkx = tk.getContext('2d'); }
    mkx.setTransform(mw / 960, 0, 0, mh / 540, 0, 0); mkx.globalCompositeOperation = 'source-over'; mkx.globalAlpha = 1; mkx.clearRect(0, 0, 960, 540);
    var Xd = dotX(T), b12 = boil(T), X, i = 0, p, r, rx, ry, f;
    function put(px, py, rx2, ry2, k, al) { mkx.globalAlpha = al; mkx.drawImage(blot[k % 4], px - rx2, py - ry2, rx2 * 2, ry2 * 2); }
    // 点のまわり（はじめから小さく）と、行く先（鉛筆が見える）
    var pd = toS(c, Xd, lineY(Xd)), r0 = (fromBoot ? 30 : 30 * sm((T - 0.35) / 0.9)) * c.z * (1 + 0.04 * Math.sin(T * 3.1)); mkx.globalAlpha = 1; bleedCut(mkx, pd[0], pd[1], r0, b12);
    if (T > cue('line')) { var ah = sm((T - cue('line')) / 1.2); p = toS(c, Xd + 44, lineY(Xd) - 8); put(p[0], p[1], 60 * c.z, 46 * c.z, 2, 0.5 * ah); }
    for (X = X0; X < Xd - 4; X += 9, i++) {
      var age = T - dotT(X); f = 0.78 + 0.44 * K.hash(i, 7, 3) + 0.04 * (K.hash(i, b12, 9) - 0.5); r = (24 + 122 * (1 - Math.exp(-age / 1.7))) * f; rx = r * 1.3; ry = r * (1.0 + 0.3 * K.hash(i, 8, 3));
      var cxp = Math.max(X, rx + 10); p = toS(c, cxp, lineY(X) - r * 0.18); put(p[0], p[1], rx * c.z, ry * c.z, i, 0.9);
    }
    tkx.setTransform(tw / 960, 0, 0, th / 540, 0, 0); tkx.globalCompositeOperation = 'source-over'; tkx.globalAlpha = 1; tkx.clearRect(0, 0, 960, 540); darkFill(tkx, 1);
    tkx.setTransform(1, 0, 0, 1, 0, 0); tkx.globalCompositeOperation = 'destination-out'; tkx.drawImage(mk, 0, 0, tw, th); tkx.globalCompositeOperation = 'source-over';
    var rk = 1 - sm((T - cue('line') - 0.2) / 0.8); if (rk > 0 && r0 > 1) { tkx.setTransform(tw / 960, 0, 0, th / 540, 0, 0); tkx.globalAlpha = rk; bleedRim(tkx, pd[0], pd[1], r0, b12); tkx.globalAlpha = 1; }
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = a; x.drawImage(tk, 0, 0, cw, ch); x.restore();
  }
  // 点を中心にした、手描きのにじみの穴（闇の水彩の縁）。形は手で描いたように少しいびつだが、中心は点からずれない。横は縦の 1.15 倍
  var BPH = [1.3, 4.1, 2.2, 5.0];
  function bleedPath(ctx, cx, cy, R, b, j) { var n = 80, i; ctx.beginPath(); for (i = 0; i <= n; i++) { var a = i / n * 6.2832, q = 1 + 0.05 * Math.sin(3 * a + BPH[0]) + 0.032 * Math.sin(5 * a + BPH[1]) + 0.018 * Math.sin(9 * a + BPH[2]) + j * (0.011 * Math.sin(17 * a + BPH[3] + (b % 7) * 0.9) + 0.006 * Math.sin(29 * a + b)), rr = R * q; if (i) ctx.lineTo(cx + Math.cos(a) * rr * 1.15, cy + Math.sin(a) * rr); else ctx.moveTo(cx + Math.cos(a) * rr * 1.15, cy + Math.sin(a) * rr); } ctx.closePath(); }
  // ctx に「消す量」を白で描く（destination-out で闇を消す。マスクなら source-over）
  function bleedCut(ctx, cx, cy, R, b) {
    if (!(R > 1)) return; var f = Math.min(18, R * 0.18), i, a0 = ctx.globalAlpha; ctx.save(); ctx.fillStyle = '#fff';
    ctx.globalAlpha = a0; bleedPath(ctx, cx, cy, R - f, b, 0.4); ctx.fill();
    for (i = 0; i < 5; i++) { ctx.globalAlpha = a0 * 0.34; bleedPath(ctx, cx, cy, R - f * (0.8 - i * 0.2), b + i, 1); ctx.fill(); }
    // にじみが縁で少しひろがった所（花のような形）
    for (i = 0; i < 7; i++) { var an = K.hash(i, 3, 211) * 6.2832, d = R * (0.86 + 0.05 * K.hash(i, 4, 211)), br = R * (0.05 + 0.05 * K.hash(i, 5, 211)); ctx.globalAlpha = a0 * 0.3; ctx.beginPath(); ctx.ellipse(cx + Math.cos(an) * d * 1.15, cy + Math.sin(an) * d, br * 1.3, br, an, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  // 縁に色がたまる（にじみの止まった所が、すこし濃い）
  function bleedRim(ctx, cx, cy, R, b) { var a0 = ctx.globalAlpha; ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(3,4,12,0.55)'; ctx.lineWidth = Math.max(1.6, Math.min(5, R * 0.045)); ctx.globalAlpha = a0; bleedPath(ctx, cx, cy, R + 1.2, b, 1); ctx.stroke(); ctx.lineWidth *= 2.4; ctx.strokeStyle = 'rgba(3,4,12,0.2)'; bleedPath(ctx, cx, cy, R + 5, b + 2, 1); ctx.stroke(); ctx.restore(); }
  // 闇の中の、点のまわりだけの明かり（起動から OP へのつなぎ。OP のはじめの明かりと同じ形）
  var hk = null, hkx;
  // 押したあと: 闇の水彩が外から点へ向かってにじんできて、点のまわりだけ紙が残る（縁は手描きのにじみ）
  function darkHole(x, cx, cy, R, a, b) { var cw = x.canvas.width, ch = x.canvas.height, tw = Math.ceil(cw / 2), th = Math.ceil(ch / 2); if (!hk || hk.width !== tw || hk.height !== th) { hk = wc.canvas(tw, th); hkx = hk.getContext('2d'); } hkx.setTransform(tw / 960, 0, 0, th / 540, 0, 0); hkx.globalCompositeOperation = 'source-over'; hkx.globalAlpha = 1; hkx.clearRect(0, 0, 960, 540); darkFill(hkx, 1); hkx.globalCompositeOperation = 'destination-out'; bleedCut(hkx, cx, cy, R, b || 0); hkx.globalCompositeOperation = 'source-over'; bleedRim(hkx, cx, cy, R, b || 0); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = a; x.drawImage(hk, 0, 0, cw, ch); x.restore(); }
  function drawWorld(x, T, c, o) {
    o = o || {}; x.fillStyle = '#16142a'; x.fillRect(0, 0, 960, 540);
    var td0 = cue('desk'), dm = (T < td0 + 0.2 ? 1 : 1 - sm((T - td0 - 0.2) / 1.7)) * sm((T - 0.5) / 1.5); o.dim = dm;
    x.save(); applyCam(x, c); OA.put(x, 'dwood'); drawPaper(x, T, c, o); OA.put(x, 'dover'); x.globalCompositeOperation = 'multiply'; OA.put(x, 'dlight'); x.globalCompositeOperation = 'source-over'; x.restore();
    var td = cue('desk'), da = T < td + 0.2 ? 1 : 1 - sm((T - td - 0.2) / 1.7); darkOver(x, T, c, da);
    if (!o.noGlow && T > td) { var e = sm((T - td) / 2.4); glow(toS(c, -250, -150), 300 * c.z / 0.5, '#ffcf90', 0.28 * e); }
  }
  function shotPaper(x, u, d, T) { var c = worldCam(T); drawWorld(x, T, c); }

  // ================= 5: 紙の縁が窓枠になり、紙飛行機が夜へ =================
  var WIN = OA.WIN, WC = [(WIN[0] + WIN[2]) / 2, (WIN[1] + WIN[3]) / 2], WHW = (WIN[2] - WIN[0]) / 2, WHH = (WIN[3] - WIN[1]) / 2;
  // 窓の口をくぐる時（UWIN）は、開いた右の窓（486〜660）の真ん中を通す。閉じた左のガラス（300〜474）と真ん中の桟はくぐらない
  var PATH = [[1.9, 250, 640, 1.7], [2.35, 490, 480, 1.25], [2.7, 556, 322, 0.92], [3.2, 596, 262, 0.66], [3.9, 626, 226, 0.5], [4.6, 680, 186, 0.42], [5.4, 772, 112, 0.34]];
  function planeAt(u) { var p = PATH, i; if (u <= p[0][0]) return { x: p[0][1], y: p[0][2], s: p[0][3] }; for (i = 0; i < p.length - 1; i++) if (u <= p[i + 1][0]) break; if (i >= p.length - 1) { var L = p[p.length - 1]; return { x: L[1], y: L[2], s: L[3] }; } var a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], dd = p[Math.min(p.length - 1, i + 2)], f = (u - b[0]) / (c[0] - b[0]); function cr(k) { var f2 = f * f, f3 = f2 * f; return 0.5 * (2 * b[k] + (-a[k] + c[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - dd[k]) * f2 + (-a[k] + 3 * b[k] - 3 * c[k] + dd[k]) * f3); } return { x: cr(1), y: cr(2), s: cr(3) }; }
  // 窓へ寄る: 開いた右のガラスの方へ寄る（真ん中の桟が画面の左四分の一へ逃げ、右の枠は画面の外へ）
  var ZC = [548, 228];
  function roomZ(u) { return 1 + 3.0 * sm((u - 2.9) / 1.6); }
  function townCam(u) { var rz = roomZ(u), tz = 0.55 * (1 + (rz - 1) * 0.42); return cam(800, lerp(560, 492, sm((u - 2.4) / 3.0)), tz, 0); }
  function invS(c, sx, sy) { var dx = sx - 480, dy = sy - 270; return [c.cx + dx / c.z, c.cy + dy / c.z]; }
  var UWIN = 2.7;
  function trailPts(u, cNow) { var p = [], v, q, w; for (v = UWIN; v <= u + 1e-6; v += 0.04) { q = planeAt(v); w = invS(townCam(v), q.x, q.y); p.push(toS(cNow, w[0], w[1])); } return p; }
  function drawTown(x, c) { x.save(); applyCam(x, c); if (!OA.put(x, 'town')) { x.fillStyle = '#1a2046'; x.fillRect(0, 0, 1600, 900); } x.restore(); }
  function drawRoom(x, u) {
    var rz = roomZ(u); x.save(); x.translate(ZC[0], ZC[1]); x.scale(rz, rz); x.translate(-ZC[0], -ZC[1]);
    if (!OA.put(x, 'room')) { x.fillStyle = '#262842'; x.fillRect(0, 0, 960, WIN[1]); x.fillRect(0, WIN[3], 960, 540 - WIN[3]); x.fillRect(0, 0, WIN[0], 540); x.fillRect(WIN[2], 0, 960 - WIN[2], 540); }
    x.restore();
  }
  function winClip(x, u) { var rz = roomZ(u); x.beginPath(); x.rect(ZC[0] + (WIN[0] - ZC[0]) * rz, ZC[1] + (WIN[1] - ZC[1]) * rz, (WIN[2] - WIN[0]) * rz, (WIN[3] - WIN[1]) * rz); x.clip(); }
  function drawPlane(x, u, T) { var q = planeAt(u), q2 = planeAt(u + 0.04), a = Math.atan2(q2.y - q.y, q2.x - q.x), bob = Math.sin(T * 5.2) * 0.06; OA.plane(x, q.x, q.y, a + bob, q.s, Math.sin(T * 3) * 0.3, boil(T)); }
  function drawTrail(x, pts, a, w) { if (pts.length < 2 || a <= 0) return; x.save(); x.globalAlpha = a; x.lineCap = 'round'; x.lineJoin = 'round'; x.setLineDash([5, 7]); x.strokeStyle = 'rgba(232,228,244,0.8)'; x.lineWidth = w || 1.6; OA.smoothP(x, pts); x.stroke(); x.setLineDash([]); x.restore(); }
  // 窓の外と部屋（窓のまわりは部屋の絵）
  function drawOutside(x, u, T, withPlane) {
    var tc = townCam(u); x.save(); winClip(x, u); drawTown(x, tc); if (u > UWIN) drawTrail(x, trailPts(u, tc), 0.85); if (withPlane && u > UWIN) drawPlane(x, u, T); x.restore();
    drawRoom(x, u); if (withPlane && u > 1.85 && u <= UWIN) drawPlane(x, u, T);
  }
  var mixC = null;
  function shotPlane(x, u, d, T) {
    var M0 = 1.75, m = sm(u / M0);
    if (u < M0 + 0.1) {
      // 机の紙 → 窓。紙の縁が太くなって窓枠になり、紙の絵が抜けて、窓の外の夜になる
      var tp = cue('plane'), cD = worldCam(tp - 0.001); drawWorld(x, tp - 0.001 + u * 0.3, cD);
      var cw = Math.ceil(x.canvas.width / 2), ch = Math.ceil(x.canvas.height / 2); if (!mixC || mixC.width !== cw || mixC.height !== ch) { mixC = wc.canvas(cw, ch); mixC.done = false; } var mx = mixC.getContext('2d'), ra = sm((u - 0.55) / (M0 - 0.55));
      if (ra > 0) { if (!mixC.done && OA.ok('town') && OA.ok('room')) { mx.setTransform(cw / 960, 0, 0, ch / 540, 0, 0); mx.clearRect(0, 0, 960, 540); drawOutside(mx, 0, T, false); mixC.done = true; } x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = ra; x.drawImage(mixC, 0, 0, x.canvas.width, x.canvas.height); x.restore(); }
      var p0 = toS(cD, 480, 270), qc = [lerp(p0[0], WC[0], m), lerp(p0[1], WC[1], m)], qr = lerp(cD.r, 0, m), qw = lerp(480 * cD.z, WHW, m), qh = lerp(270 * cD.z, WHH, m), pa = 1 - sm((m - 0.25) / 0.55);
      x.save(); x.translate(qc[0], qc[1]); x.rotate(qr);
      if (pa > 0) { x.save(); x.scale(qw / 480, qh / 270); x.translate(-480, -270); x.globalAlpha = pa; x.beginPath(); x.rect(0, 0, 960, 540); x.clip(); drawPaper(x, tp + u * 0.3, cam(480, 270, qw / 480, qr), { noGlow: true }); x.globalCompositeOperation = 'multiply'; OA.put(x, 'dlight'); x.restore(); }
      var fw = lerp(1.6, 20, m), fa = 1 - sm((m - 0.8) / 0.2); if (fa > 0) { x.globalAlpha = fa; x.lineJoin = 'round'; x.strokeStyle = wc.rgba(wc.mix('#8a7a68', '#c8ad86', m), 1); x.lineWidth = fw; x.strokeRect(-qw - fw / 2, -qh - fw / 2, qw * 2 + fw, qh * 2 + fw); x.strokeStyle = 'rgba(60,40,26,0.8)'; x.lineWidth = 1.4; x.strokeRect(-qw - fw, -qh - fw, qw * 2 + fw * 2, qh * 2 + fw * 2); x.strokeRect(-qw, -qh, qw * 2, qh * 2); if (m > 0.4) { x.globalAlpha = fa * sm((m - 0.4) / 0.4); x.fillStyle = '#c8ad86'; x.fillRect(-6, -qh, 12, qh * 2); } }
      x.restore(); return;
    }
    x.fillStyle = '#16142a'; x.fillRect(0, 0, 960, 540); drawOutside(x, u, T, true);
    if (u < 2.6) glow([90, 520], 240, '#ffcf90', 0.3);
  }

  // ================= 6: 紙飛行機の軌跡が、ロケットの光の筋になる =================
  var SKY = OA.SKY, ARC = [[370, 598], [380, 372], [560, 196], [990, 120]];
  function bez(f) { var u = 1 - f, a = ARC; return [u * u * u * a[0][0] + 3 * u * u * f * a[1][0] + 3 * u * f * f * a[2][0] + f * f * f * a[3][0], u * u * u * a[0][1] + 3 * u * u * f * a[1][1] + 3 * u * f * f * a[2][1] + f * f * f * a[3][1]]; }
  function skyCam(T) { var tr = cue('rocket'), te = cue('elder'), z = lerp(1.0, 0.96, sm((T - tr) / (te - tr))), cy = 360; if (T > te) { var e = sm((T - te) / 2.0); z = lerp(0.96, 0.9, e) * (1 + 0.035 * sm((T - te - 2) / 3)); cy = lerp(360, 418, e); } return cam(650, cy, z, 0); }
  function resample(p, n) { var L = [0], i, k, out = []; for (i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); var tot = L[L.length - 1] || 1; for (k = 0, i = 1; k < n; k++) { var s = tot * k / (n - 1); while (i < p.length - 1 && L[i] < s) i++; var f = (s - L[i - 1]) / ((L[i] - L[i - 1]) || 1); out.push([lerp(p[i - 1][0], p[i][0], f), lerp(p[i - 1][1], p[i][1], f)]); } return out; }
  function arcPts(c, p, n) { var a = [], i; for (i = 0; i <= n; i++) { var q = bez(p * i / n); a.push(toS(c, q[0] + Math.sin(i * 1.7) * 0.6, q[1])); } return a; }
  function drawStreak(x, pts, a, T) {
    if (a <= 0 || pts.length < 2) return; var n = pts.length, i, b = boil(T); x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
    for (i = 0; i < n; i += 2) { var f = i / (n - 1), gap = f > 0.6 && f < 0.64; if (!gap) glow(pts[i], 20 + 10 * (1 - f), '#ffc878', 0.16 * a * (0.5 + 0.5 * (1 - f))); }
    [[6, 'rgba(255,190,110,0.22)'], [3.2, 'rgba(255,214,150,0.75)'], [1.3, 'rgba(255,250,232,0.95)']].forEach(function (s) { x.strokeStyle = s[1]; x.lineWidth = s[0]; x.globalAlpha = a; x.beginPath(); var on = false; for (i = 0; i < n; i++) { var f = i / (n - 1), gap = f > 0.6 && f < 0.64, jx = (K.hash(i, b, 61) - 0.5) * 0.7; if (gap) { on = false; continue; } if (!on) { x.moveTo(pts[i][0] + jx, pts[i][1]); on = true; } else x.lineTo(pts[i][0] + jx, pts[i][1]); } x.stroke(); });
    var tip = pts[n - 1]; glow(tip, 36, '#fff0c8', 0.7 * a); x.fillStyle = 'rgba(255,252,240,' + a + ')'; x.beginPath(); x.arc(tip[0], tip[1], 2.6, 0, 7); x.fill(); x.restore();
  }
  function seaGlow(x, c, a, T) { var p = toS(c, ARC[0][0], ARC[0][1]); glow(p, 150 * c.z, '#ffae60', 0.4 * a); glow([p[0], p[1] - 30], 70 * c.z, '#ffd8a0', 0.4 * a); x.save(); x.lineCap = 'round'; for (var i = 0; i < 14; i++) { var yy = p[1] + 6 + i * 7 * c.z, w = (14 + i * 3) * c.z * (0.7 + 0.6 * K.hash(i, boil(T), 63)); x.strokeStyle = 'rgba(255,200,130,' + (0.5 * a * (1 - i / 14)) + ')'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(p[0] - w / 2 + (K.hash(i, 3, 64) - 0.5) * 8, yy); x.lineTo(p[0] + w / 2, yy); x.stroke(); } x.restore(); }
  function drawSky(x, c) { x.save(); applyCam(x, c); if (!OA.put(x, 'sky')) { x.fillStyle = '#141a3d'; x.fillRect(0, 0, SKY.w, SKY.h); } x.restore(); }
  function arcP(T) { var tr = cue('rocket'), te = cue('elder'); return 0.44 + 0.56 * sm((T - tr - 0.2) / (te - tr + 0.6)); }
  function shotRocket(x, u, d, T) {
    var c = skyCam(T), m = sm(u / 1.5), PE = D0.plane; drawSky(x, c);
    // 町が下へ沈んでいく（見上げる）
    if (m < 1) { var dp = PE, tc = townCam(dp), tc2 = cam(tc.cx, tc.cy - 300 * m / tc.z, tc.z, 0); x.save(); x.globalAlpha = 1 - m; drawTown(x, tc2); x.restore(); }
    var ap = arcPts(c, arcP(T), 60);
    if (m < 1) { var dp2 = PE, tr0 = trailPts(dp2, townCam(dp2)).map(function (p) { return [p[0], p[1] + 300 * m]; }); if (tr0.length > 2) { var A1 = resample(tr0, 61), mix = A1.map(function (p, i) { return [lerp(p[0], ap[i][0], m), lerp(p[1], ap[i][1], m)]; }); drawTrail(x, mix, 1 - m); drawStreak(x, mix, m, T); var q = planeAt(dp2); if (m < 0.6) { x.save(); x.globalAlpha = 1 - m / 0.6; OA.plane(x, lerp(q.x, ap[60][0], m), lerp(q.y + 300 * m, ap[60][1], m), -0.5, q.s * (1 - m), 0, boil(T)); x.restore(); } } else drawStreak(x, ap, m, T); }
    else drawStreak(x, ap, 1, T);
    seaGlow(x, c, m, T);
  }

  // ================= 7: 赤い襟巻きの老人の背中 =================
  function shotElder(x, u, d, T) {
    var c = skyCam(T); drawSky(x, c); drawStreak(x, arcPts(c, arcP(T), 60), 1 - 0.25 * sm((u - 1) / 3), T); seaGlow(x, c, 1 - 0.3 * sm(u / 3), T);
    var oy = 300 * (1 - sm(u / 1.9)), fs = 1 + 0.04 * sm((u - 2) / 3), b = boil(T), es = 0.9;
    x.save(); x.translate(480, 300); x.scale(fs, fs); x.translate(-480, -300 + oy);
    // 丘
    if (!OA.put(x, 'hill')) { x.fillStyle = '#0e1418'; x.fillRect(-170, 450, 1300, 200); }
    var bx = 600, by = OA.hillTop(600) + 5;
    // 灯りの暖かい輪（地面）
    var lh = [bx - 49 * es, by - 66 * es], lt = [lh[0] - 1, lh[1] + 6 * es]; x.save(); x.globalAlpha = 0.5; K.PAINT.soft(x, lt[0] + 6, by + 2, 120, 26, '#f0b070', 0.4); x.restore();
    // 体
    if (OA.ok('elder')) { var l = OA.L.elder, br = 1 + 0.006 * Math.sin(T * 1.6); x.save(); x.translate(bx, by); x.scale(1, br); x.drawImage(l.c, -OA.ELDER.ax * es, -OA.ELDER.ay * es, l.w * es, l.h * es); x.restore(); }
    // 髪が風になびく
    x.save(); x.strokeStyle = 'rgba(200,198,210,0.75)'; x.lineWidth = 1.1; x.lineCap = 'round'; for (var i = 0; i < 5; i++) { var hx = bx + 18 * es, hy = by - (186 - i * 7) * es, w = Math.sin(T * 4 + i * 1.3) * 2.5; x.beginPath(); x.moveTo(hx, hy); x.quadraticCurveTo(hx + 7 + w, hy - 2, hx + 13 + w * 1.6, hy + 2 + i * 0.6); x.stroke(); } x.restore();
    // 襟巻きの尾（風で右へ）
    var nk = [bx + 6 * es, by - 150 * es]; if (!scarfE) scarfE = new A.Scarf(12, 9.5 * es); var wind = 250 + 60 * Math.sin(T * 1.3), st = Math.min(4, Math.round(dtNow / (1 / 60))) || 1; for (var k = 0; k < st; k++) scarfE.step(nk[0], nk[1], 1 / 60, 0, wind); scarfE.draw(x, 15 * es);
    OA.elderCollar(x, bx, by, es);
    OA.elderArm(x, bx, by, es, sm((u - 2.2) / 1.7), T, b);
    OA.lantern(x, lt[0], lt[1], es * 1.15, T, b);
    x.restore();
    var gp = [lt[0], (lt[1] + 16 * es) - 0 + oy]; glow([(gp[0] - 480) * fs + 480, (gp[1] - 300) * fs + 300], 80, '#ffc070', 0.55); glow([(gp[0] - 480) * fs + 480, (gp[1] - 300) * fs + 300], 26, '#fff0c0', 0.5);
  }

  // ================= 8: 老人の絵は、机の上の紙の束のいちばん上の一枚。どの絵の赤い線も、机の上で一本にまとまる =================
  // 8 と 9 は同じ机の上。カメラ（tableCam）は 8 のはじめから 9 の終わりまで一続き。tau＝8 のはじめからの秒（8 は D0.stack 秒、9 は D0.two 秒の長さで作ってある）
  // 机の上の置き場所は op_art.js の K.OPA.TABLE（束・白い紙・線の通り道）
  var TB = OA.TABLE, BS = TB.blank, snapM = null, TKS = null;
  function snapElder() { var cw = Math.round(960 * Math.min(1.5, Sc.px || 1)), ch = Math.round(540 * Math.min(1.5, Sc.px || 1)); snapC = wc.canvas(cw, ch); var sx = snapC.getContext('2d'); sx.setTransform(cw / 960, 0, 0, ch / 540, 0, 0); O.noGlow = true; try { var te = cue('elder'), ds = cue('stack') - te; shotElder(sx, ds, ds, cue('stack')); } catch (e) { } O.noGlow = false; sx.save(); sx.globalCompositeOperation = 'lighter'; K.PAINT.soft(sx, 600 - 44, OA.hillTop(600) - 40, 40, 40, '#ffb860', 0.25); sx.restore(); snapM = deckle(snapC); }
  // 紙に描いた絵の縁（絵の具がちぎれたように止まり、縁に色がたまる）
  function deckle(src) {
    var c = wc.canvas(src.width, src.height), x = c.getContext('2d'), r = wc.rng(77), p = [], X, Y;
    for (X = 0; X <= 960; X += 12) p.push([X, 4 + r() * 5]); for (Y = 12; Y <= 540; Y += 12) p.push([956 - r() * 5, Y]); for (X = 948; X >= 0; X -= 12) p.push([X, 536 - r() * 5]); for (Y = 528; Y > 0; Y -= 12) p.push([4 + r() * 5, Y]);
    x.drawImage(src, 0, 0); x.setTransform(src.width / 960, 0, 0, src.height / 540, 0, 0); x.globalCompositeOperation = 'destination-in'; x.fillStyle = '#000'; OA.P(x, p, true); x.fill();
    x.globalCompositeOperation = 'source-atop'; x.lineJoin = 'round'; x.strokeStyle = 'rgba(26,22,44,0.28)'; x.lineWidth = 3.2; OA.P(x, p, true); x.stroke(); x.strokeStyle = 'rgba(26,22,44,0.12)'; x.lineWidth = 9; x.stroke();
    return c;
  }
  // いちばん上の一枚（老人の絵）。紙の縁と、下の紙に落ちる影
  function topSheet(x) {
    var t = TB.top, pb = OA.L.pbase; x.save(); x.translate(t.c[0], t.c[1]); x.rotate(t.r);
    x.fillStyle = 'rgba(16,8,2,0.2)'; x.fillRect(-t.w / 2 + 6, -t.h / 2 + 9, t.w, t.h); x.fillStyle = 'rgba(16,8,2,0.24)'; x.fillRect(-t.w / 2 + 1.6, -t.h / 2 + 2.6, t.w, t.h);
    if (pb && pb.ok) x.drawImage(pb.c, -t.w / 2, -t.h / 2, t.w, t.h); else { x.fillStyle = '#efe5cf'; x.fillRect(-t.w / 2, -t.h / 2, t.w, t.h); }
    if (snapM) x.drawImage(snapM, -480, -270, 960, 540);
    x.strokeStyle = 'rgba(92,68,44,0.45)'; x.lineWidth = 1.1; x.strokeRect(-t.w / 2, -t.h / 2, t.w, t.h); x.restore();
  }
  // カメラの通り道 [tau, 中心x, 中心y, 寄り, 回転, 止まる]。最後の一つで白い紙が画面いっぱいになり、紙の中の点が (700,350) に来る
  function tableKeys() {
    if (TKS) return TKS; var s = D0.stack;
    return (TKS = [[0, 480, 270, 1.035, 0.03, 1], [1.8, 560, 296, 0.43, 0.012, 0], [2.6, 700, 312, 0.45, 0.004, 0], [4.0, 1230, 322, 0.64, -0.008, 0], [s, 1375, 300, 1.0, -BS.r * 0.5, 0],
      [s + 3.4, 1382, 300, 1.04, -BS.r * 0.6, 1], [s + 5.15, BS.c[0], BS.c[1], BS.zf, -BS.r, 1], [s + D0.two + 1, BS.c[0], BS.c[1], BS.zf, -BS.r, 1]]);
  }
  // 点の間をなめらかにつなぐ（止まる所だけ、速さを 0 に）
  function tableCam(tau) {
    var k = tableKeys(), n = k.length, i = 0, j, v = [0, 0, 0, 0]; if (tau <= k[0][0]) return cam(k[0][1], k[0][2], k[0][3], k[0][4]); if (tau >= k[n - 1][0]) return cam(k[n - 1][1], k[n - 1][2], k[n - 1][3], k[n - 1][4]);
    while (i < n - 2 && tau > k[i + 1][0]) i++;
    var a = k[i], b = k[i + 1], h = b[0] - a[0], s = (tau - a[0]) / h, s2 = s * s, s3 = s2 * s, h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s, h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
    function val(q, m) { return m === 3 ? Math.log(q[m]) : q[m]; }
    function tan(idx, m) { var q = k[idx]; if (q[5] || idx === 0 || idx === n - 1) return 0; var p0 = k[idx - 1], p1 = k[idx + 1]; return (val(p1, m) - val(p0, m)) / (p1[0] - p0[0]); }
    for (j = 1; j <= 4; j++) v[j - 1] = h00 * val(a, j) + h10 * h * tan(i, j) + h01 * val(b, j) + h11 * h * tan(i + 1, j);
    return cam(v[0], v[1], Math.exp(v[2]), v[3]);
  }
  // 線を、はじめから f の割合まで（先は、点の間をのばして）
  function partPts(p, f) { if (f <= 0) return null; if (f >= 1) return p; var L = [0], i, tot; for (i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); tot = L[L.length - 1] * f; var out = [p[0]]; for (i = 1; i < p.length; i++) { if (L[i] <= tot) out.push(p[i]); else { var g = (tot - L[i - 1]) / ((L[i] - L[i - 1]) || 1); out.push([lerp(p[i - 1][0], p[i][0], g), lerp(p[i - 1][1], p[i][1], g)]); break; } } return out.length > 1 ? out : null; }
  function tipOf(p) { return p[p.length - 1]; }
  var PAPER0 = '#f6efdd';
  // 白い紙の過去（水彩）を、紙の中の Xl まで（ふちは、にじんで薄くなる）。紙の座標で
  function pastUpTo(x, Xl) {
    var hw = BS.w / 2, hh = BS.h / 2 + 4, j, y; if (Xl <= -hw + 2 || !OA.ok('bpast')) return;
    x.save(); x.beginPath(); x.rect(-hw - 2, -hh, Xl - 24 + hw, hh * 2); x.clip(); OA.put(x, 'bpast'); x.restore();
    for (j = 0; j < 3; j++) { x.save(); x.beginPath(); x.moveTo(Xl - 26, -hh); for (y = -hh; y <= hh; y += 10) x.lineTo(Xl - 24 + (j + 1) * 7 + Math.sin(y * 0.07 + j * 2.1) * 4 + Math.sin(y * 0.19 + j) * 2, y); x.lineTo(Xl - 26, hh); x.closePath(); x.clip(); x.globalAlpha = [0.75, 0.45, 0.22][j]; OA.put(x, 'bpast'); x.restore(); }
  }
  function toLocal(p) { var co = Math.cos(-BS.r), si = Math.sin(-BS.r), dx = p[0] - BS.c[0], dy = p[1] - BS.c[1]; return [dx * co - dy * si, dx * si + dy * co]; }
  function drawTable(x, tau, T, u2) {
    var c = tableCam(tau), b = boil(T), s0 = D0.stack, i, ex = TB.exits;
    x.fillStyle = '#16142a'; x.fillRect(0, 0, 960, 540);
    x.save(); applyCam(x, c);
    if (!OA.put(x, 'sdesk')) { x.fillStyle = '#4a3122'; x.fillRect(TB.x0, TB.y0, TB.w, TB.h); }
    // 束のどの絵の線も、紙と紙の間から出てきて、机の上で集まる（1.6 秒〜）。出だしは束の下
    for (i = 0; i < ex.length; i++) { var g = sm((tau - 1.6 - 0.06 * i) / 0.9), q = partPts(ex[i].path, g); if (q) OA.crayon(x, q, 6.4, RED, 0.92, 40 + i, '#f07a5c'); }
    OA.put(x, 'pile');
    var gm = sm((tau - 2.45) / 2.25), mp = partPts(TB.main, gm), tl = mp ? toLocal(tipOf(mp)) : [-1e4, 0];
    x.save(); x.translate(BS.c[0], BS.c[1]); x.rotate(BS.r); if (!OA.put(x, 'blank')) { x.fillStyle = PAPER0; x.fillRect(-BS.w / 2, -BS.h / 2, BS.w, BS.h); } pastUpTo(x, gm >= 1 ? BS.dl[0] + 4 : tl[0]); x.restore();
    topSheet(x);
    // ランプの明かり（はじめは老人の絵のまま。白い紙に寄るころには、紙の色にもどしていく）
    var la = sm(tau / 1.2) * (1 - 0.72 * sm((tau - s0 - 3.4) / 1.75)); if (la > 0.004) { x.save(); x.globalAlpha = la; x.globalCompositeOperation = 'multiply'; OA.put(x, 'slight'); x.restore(); }
    // 一本になった線が白い紙へ（2.45 秒〜）。通ったあとに、紙の過去が水彩で塗られていく
    if (mp) { OA.crayon(x, mp, 6.6, RED, 0.95, 61, '#f07a5c'); OA.crayon(x, mp.map(function (p) { return [p[0], p[1] + 0.9]; }), 2.4, '#a3241b', 0.4, 62); }
    // 点（線の先で、ぐるぐると描かれる）。画面の上の大きさがほぼ変わらないように、寄るほど小さく
    var D = TB.D, kd = sm((tau - 4.55) / 0.55), rr = lerp(12.5, 9 / BS.zf, sm((tau - s0 - 3.4) / 1.75)), br = 1 + 0.025 * Math.sin(T * 2.4);
    if (kd > 0) OA.dot(x, D[0], D[1], rr * br, b, kd);
    // 二つめの点（赤い丸いシール）が、点の右に貼られる。最後に紙の色にとけて見えなくなる（見えなくても、そこにある）
    var lift = 1 - sm((u2 - 0.4) / 0.5), sa = sm((u2 - 0.3) / 0.25), fe = sm((u2 - (D0.two - 0.85)) / 0.6);
    if (u2 > 0 && sa > 0) { var S = TB.pose(BS, BS.dl[0] + 80, BS.dl[1] - 2), sr = 12.5 * lerp(1, 0.78, sm((u2 - 3.4) / 1.75)); x.save(); x.translate(S[0], S[1]); x.rotate(BS.r); x.globalAlpha = sa; OA.sticker(x, 14 * lift, -22 * lift, sr * (1 + 0.02 * Math.sin(T * 2.4 + 1)), lift, b); x.restore(); }
    // 文字（白い紙の上に、手で書かれる）
    if (u2 > 0) { var sy = CUE[idx('two')].say, ta = cl((sy[1] - u2) / 0.6, 0, 1), en = K.lang === 'en'; if (u2 >= sy[0] && ta > 0) { x.save(); x.translate(BS.c[0], BS.c[1]); x.rotate(BS.r); writeText(x, en ? SAY.two[0][1] : SAY.two[0][0], 40, -76, en ? 28 : 32, sy[0], u2, { alpha: ta, col: INK, halo: 6, haloCol: 'rgba(246,239,221,0.85)', cps: 11 }); x.restore(); } }
    x.restore();
    // 光（点と、まだ机の上にある間だけ、ランプのあたたかさ）
    var dp = toS(c, D[0], D[1]); if (kd > 0) { glow(dp, 46 * rr * c.z / 11, '#ff6a48', 0.36 * kd); glow(dp, 14 * rr * c.z / 11, '#ffd0b0', 0.26 * kd); }
    if (tau < s0 + 3.4) glow(toS(c, 1020, 60), 420 * c.z, '#ffcf90', 0.16 * la);
    // 終わり: 紙の色だけになり、点が次の夜（二夜）の「いま」の点として残る（どの夜も、はじめの点は (700, startY=350)）
    if (fe > 0) { x.save(); x.globalAlpha = fe; x.fillStyle = (K.THEMES.blank && K.THEMES.blank.pal && K.THEMES.blank.pal.paper) || PAPER0; x.fillRect(0, 0, 960, 540); x.restore(); x.save(); x.globalAlpha = fe; OA.dot(x, dp[0], dp[1], rr * c.z * br, b, 1); x.restore(); glow(dp, 40, '#ff6a48', 0.34 * fe); }
  }
  function shotStack(x, u, d, T) { if (!snapC) snapElder(); drawTable(x, u, T, 0); }

  // ================= 9: 並んだ二つの赤い点（白い紙の上）。最後に白い紙が画面いっぱいになり、点が次の夜の点の位置へ =================
  function shotTwo(x, u, d, T) { if (!snapC) snapElder(); drawTable(x, D0.stack + u, T, u); }

  var SHOTS = { dot: shotPaper, line: shotPaper, girl: shotPaper, desk: shotPaper, plane: shotPlane, rocket: shotRocket, elder: shotElder, stack: shotStack, two: shotTwo };
  O.draw = function (clock) {
    var T = O.t, x = Sc.begin2d(), i = shotAt(T), cu = CUE[i], d = CUE[i + 1].t - cu.t, u = T - cu.t;
    if (D0[cu.id] && d > 0.1) { u = u * D0[cu.id] / d; d = D0[cu.id]; }
    x.save(); x.lineCap = 'round'; try { SHOTS[cu.id](x, u, d, T); } catch (e) { if (root.console && !O.err) { O.err = 1; console.error(e); } } x.restore();
    if (cu.id === 'girl') sayLines(x, 'girl', u, 480, 74, K.lang === 'en' ? 32 : 34, 50);
    skipHint(x, T);
    Sc.present({ cam: 0, A: K.THEMES.blank, time: clock, boil: boil(clock), view: [480, 270, 1], nowX: -9999, reveal: 1, sat: 1 });
  };
  // 起動の間に、OP の場面を一度ずつ小さな紙に描いておく（はじめて描く時の重さを、OP の途中で出さない）
  (function () { var c = null, x = null; OA.after([['dot', 0.5], ['line', 0.5], ['girl', 0.4], ['desk', 0.3], ['plane', 0.17], ['plane', 0.7], ['rocket', 0.15], ['elder', 0.6], ['stack', 0.1], ['stack', 0.6], ['two', 0.3], ['two', 0.95]].map(function (q) { return function () { if (!c) { c = wc.canvas(480, 270); x = c.getContext('2d'); } var k = idx(q[0]), T = CUE[k].t + q[1] * (CUE[k + 1].t - CUE[k].t), i = shotAt(T), cu = CUE[i], d = CUE[i + 1].t - cu.t, u = T - cu.t; x.setTransform(0.5, 0, 0, 0.5, 0, 0); O.noGlow = true; try { SHOTS[cu.id](x, u, d, T); } catch (e) { } O.noGlow = false; snapC = null; scarfE = null; }; })); })();
  // 撮影・確かめ用: その秒へ飛ぶ
  O.seek = function (t) { O.t = t; scarfE = null; if (t < cue('stack')) { snapC = null; snapM = null; } };

  // ================= 起動: 読み込みバーの上を、赤い襟巻きの人が走る。99% でつまずいて落ち、赤い点になる =================
  var B = K.Boot = { t: 0, last: null, speed: 1, go: null, want: false, done: false, scarf: null };
  var BX0 = 200, BX1 = 760, BY0 = 296, BY1 = 322, RUN0 = 0.45, TRIP = 3.1, FALL = 0.72, DOTB = [808, 412];
  var PK = [[0, 0], [0.5, 0.12], [0.9, 0.31], [1.2, 0.36], [1.65, 0.52], [2.2, 0.77], [2.55, 0.83], [2.95, 0.97], [3.1, 0.99]];
  function prog(s) { if (s <= 0) return 0; for (var i = 0; i < PK.length - 1; i++) if (s <= PK[i + 1][0]) { var f = (s - PK[i][0]) / (PK[i + 1][0] - PK[i][0]); return lerp(PK[i][1], PK[i + 1][1], f * f * (3 - 2 * f) * 0.35 + f * 0.65); } return 0.99; }
  var hatchB = null;
  function barHatch() { if (hatchB) return hatchB; var r = wc.rng(5), a = [], X; for (X = BX0 + 2; X < BX1; X += 3.2 + r() * 1.6) a.push([X, BY1 - 3 - r() * 2, X + 12 + r() * 4, BY0 + 3 + r() * 2, 2.4 + r() * 1.6, 0.55 + r() * 0.4]); return (hatchB = a); }
  B.tap = function () { var s = B.t - RUN0; if (B.go != null) return; if (s < TRIP) { B.speed = 4.5; B.want = true; return; } if (s < TRIP + FALL + 0.15) { B.want = true; return; } B.go = B.t; };
  B.frame = function (bootT, clock) {
    var dt = B.last == null ? 0 : Math.max(0, bootT - B.last); B.last = bootT; B.t += dt * B.speed; if (B.t - RUN0 >= TRIP) B.speed = 1;
    var t = B.t, s = t - RUN0, x = Sc.begin2d(), b = boil(clock), i, en = K.lang === 'en';
    if (B.want && B.go == null && s >= TRIP + FALL + 0.15) B.go = t;
    var g = B.go == null ? -1 : t - B.go, p = Math.min(prog(s), 0.99); if (g >= 0) p = lerp(0.99, 1, sm(g / 0.25));
    // バー（鉛筆）
    var ba = sm(t / 0.35); x.save(); x.globalAlpha = ba; OA.pencil(x, [[BX0, BY0], [BX1, BY0 + 1]], 1.6, 0.85, b); OA.pencil(x, [[BX0 - 1, BY1], [BX1 + 1, BY1 - 1]], 1.6, 0.85, b + 1); OA.pencil(x, [[BX0, BY0 - 2], [BX0 + 1, BY1 + 2]], 1.5, 0.85, b + 2); OA.pencil(x, [[BX1, BY0 - 2], [BX1 - 1, BY1 + 3]], 1.5, 0.85, b + 3);
    // 赤いクレヨンの塗り（走った分）
    var xf = BX0 + (BX1 - BX0) * p; x.lineCap = 'round'; barHatch().forEach(function (h, k) { if (h[0] > xf - 6) return; x.strokeStyle = wc.rgba(k % 5 ? RED : '#b62a1c', h[5]); x.lineWidth = h[4]; x.beginPath(); x.moveTo(h[0], h[1]); x.lineTo(Math.min(h[2], xf), h[3] + (h[2] > xf ? (h[2] - xf) * 0.4 : 0)); x.stroke(); });
    K.sceneText(x, K.T('読みこみ中', 'Loading'), BX0 - 16, (BY0 + BY1) / 2, 18, { align: 'right', col: '#4a4f6a', alpha: 0.85 });
    var num = Math.floor(p * 100 + 1e-6) + '%'; K.sceneText(x, num, 480, 362, 34, { col: INK });
    if (g < 0 && s > TRIP + FALL + 1.0) { var dd = Math.min(3, Math.floor((s - TRIP - FALL - 1.0) / 0.45) + 1); x.font = "34px " + F_HAND; var nw = x.measureText(num).width; K.sceneText(x, '.'.repeat(dd), 480 + nw / 2 + 6, 366, 30, { align: 'left', col: '#6b7084' }); }
    x.restore();
    // 走る人
    var rx, ry, rot = 0, fall = 0, ra = 1, rsz = 1.15, fF = 0;
    if (s < TRIP) { rx = BX0 + (BX1 - BX0) * Math.min(prog(s), 0.99) - 6; ry = BY0 - 1; }
    else { var f = cl((s - TRIP) / FALL, 0, 1); rx = BX1 - 6 + 54 * sm(f); ry = BY0 - 1 + (-50 * f + 166 * f * f); rot = f * 2.8; fall = sm(f / 0.6); ra = 1 - sm((f - 0.6) / 0.35); rsz = 1.15 * (1 - 0.8 * sm((f - 0.4) / 0.5)); fF = f; }
    var ph = (Math.min(prog(Math.min(s, TRIP)), 0.99) * 560) * 0.115, vx = s < TRIP ? (prog(s + 0.02) - prog(s)) * 560 / 0.02 : 40;
    if (t > RUN0 - 0.2 && ra > 0) {
      x.save(); x.globalAlpha = ra * sm((t - RUN0 + 0.2) / 0.25); if (!B.scarf) B.scarf = new A.Scarf(8, 5.4); var nk = OA.runner(x, rx, ry, ph, { s: rsz, rot: rot, fall: fall, b: b });
      var st = Math.max(1, Math.min(4, Math.round(dt / (1 / 60)))); for (i = 0; i < st; i++) B.scarf.step(nk[0], nk[1], 1 / 60, Math.min(vx, 420), 70 * (1 - Math.min(1, vx / 160))); B.scarf.draw(x, 5.2 * rsz / 1.15); OA.runner(x, rx, ry, ph, { s: rsz, rot: rot, fall: fall, b: b }); x.restore();
      if (s > TRIP && s < TRIP + 0.55) { var ea = 1 - sm((s - TRIP - 0.3) / 0.25), ej = (s - TRIP) < 0.08 ? (s - TRIP) / 0.08 : 1; x.save(); x.globalAlpha = ea; x.translate(BX1 + 14, BY0 - 54); x.scale(ej, ej); OA.crayon(x, [[0, -24], [1, -12], [1.6, -5]], 5, RED, 0.95, 7); x.fillStyle = RED; x.beginPath(); x.arc(2, 4, 2.8, 0, 7); x.fill(); x.restore(); }
    }
    // 落ちて、赤い点になる
    var da = s < TRIP ? 0 : sm((fF - 0.45) / 0.35);
    if (da > 0) {
      var dx = DOTB[0], dy = DOTB[1], land = s - TRIP - FALL, sq = 0; if (land < 0) { var bcx = rx + Math.sin(rot) * 20 * rsz, bcy = ry - Math.cos(rot) * 20 * rsz, f2 = sm((fF - 0.6) / 0.4); dx = lerp(bcx, DOTB[0], f2); dy = lerp(bcy, DOTB[1], f2); } else { var bo = Math.exp(-land * 6), sn = Math.abs(Math.sin(land * 13)); dy -= 16 * bo * sn; sq = bo * (1 - sn) * 0.35; }
      var gm = g < 0 ? 0 : sm(g / 0.12) * (1 - sm((g - 0.12) / 0.12)), mv = g < 0 ? 0 : sm((g - 0.3) / 0.6), dpx = lerp(dx, 480, mv), dpy = lerp(dy, 280, mv), rr = lerp(11, 20.6, mv) * (1 + 0.03 * Math.sin(clock * 3)) * (land < 0 ? 0.3 + 0.7 * sm((fF - 0.4) / 0.5) : 1);
      // 闇が寄ってくる（押したあと）
      if (g > 0.2) darkHole(x, dpx, dpy, Math.exp(lerp(Math.log(1500), Math.log(82.5), sm((g - 0.2) / 0.7))), sm((g - 0.2) / 0.25), b);
      x.save(); x.globalAlpha = da; x.translate(dpx, dpy); x.scale(1 + sq * 0.6 + gm * 0.25, 1 - sq - gm * 0.3); OA.dot(x, 0, 0, rr, b, 1); x.restore(); Sc.glow(dpx, dpy, rr * 3.5, '#ff6a48', 0.5 * da);
      if (g < 0 && land > 0.5 && !B.wait) { var ha = sm((land - 0.5) / 0.5) * (0.62 + 0.38 * Math.sin(clock * 3.6)); K.sceneText(x, K.t('tapBegin'), DOTB[0] - 20, DOTB[1] + 56, 24, { col: INK, alpha: ha }); x.save(); x.globalAlpha = ha * 0.8; OA.pencil(x, [[DOTB[0] - 66, DOTB[1] + 34], [DOTB[0] - 30, DOTB[1] + 10]], 1.6, 0.9, b); OA.pencil(x, [[DOTB[0] - 30, DOTB[1] + 10], [DOTB[0] - 44, DOTB[1] + 13]], 1.6, 0.9, b + 1); OA.pencil(x, [[DOTB[0] - 30, DOTB[1] + 10], [DOTB[0] - 33, DOTB[1] + 24]], 1.6, 0.9, b + 2); x.restore(); }
    }
    if (g < 0 && B.wait && s > TRIP + FALL + 0.5) { var hw = sm((s - TRIP - FALL - 0.5) / 0.4), pw = 0.5 + 0.5 * Math.sin(clock * 3.6), tc = K.input && K.input.lastType === 'touch' || (root.matchMedia && root.matchMedia('(pointer: coarse)').matches);
      K.sceneText(x, tc ? K.T('タップして、はじめる', 'Tap to start') : K.T('クリックして、はじめる', 'Click to start'), 480, 446, 32, { col: RED, alpha: hw * (0.7 + 0.3 * pw), halo: 8 });
      x.save(); x.globalAlpha = hw * 0.85; OA.pencil(x, [[360, 470], [600, 469]], 1.8, 0.9, b + 3); x.restore(); }
    if (g < 0) K.sceneText(x, K.T('音が出ます', 'sound on'), 480, 500, 18, { col: '#5e6378', alpha: 0.8 * sm((t - 0.6) / 0.4) });
    if (g >= 0.95) B.done = true;
    Sc.present({ cam: 0, A: K.THEMES.blank, time: clock, boil: boil(clock), view: [480, 270, 1], nowX: -9999, reveal: 1, sat: 1 });
  };
  B.reset = function () { B.t = 0; B.last = null; B.speed = 1; B.go = null; B.want = false; B.wait = false; B.done = false; B.scarf = null; };
})(typeof window !== 'undefined' ? window : globalThis);
