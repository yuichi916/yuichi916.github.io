// 二章 16 ページ「音楽室」（四時間目・音楽）の部品。K.CH2P['16']
//  線が、そのまま「きらきら星」になる。光（シャボン玉）は 音の高さに、曲の拍（BGM と同じ 80 拍/分）の上に並ぶ。全曲 6 フレーズ（ドドソソララソ…）
//  ドクン = ハートの所の線に 心電図の波を きざむ。旅人は ひとりで歩き、波を ふむと 跳ぶ。跳ぶかどうかは、線を描いた時に決まる（2026-11-29 作り直し）
//  しかけ（紙の時刻。旅人は 2.2 秒ほどあとに そこへ着く。帯 = 線の先が そこにある時に ドクン）
//   1.6  指揮棒（予告→登場「コンコンッ！」）。先生の指揮棒が 右上で 4 拍子をふりつづける。拍に ぴったり ドクンで「ぴったり」（ハートに 金色の細い輪。押さなくても困らない）
//   3.2〜 ピアノの鍵盤の階段（1・5 フレーズ）。旅人がふむと 鍵がしずんで 鳴る
//   ★ 鍵盤のバネ: ドの段の上で 波を ふむと、鍵が バネになって 次の高い段（ソ）の上まで はね上げる（3.3 / 14.1 / 20.3 赤い木琴の板 / 27.5 の帯）
//   8.7 ねむっている休符（波で 跳ぶ）。上の トライアングルは 高い波（ドクン×2）で とどく
//   10.3 / 13.2 カスタネット怪獣（旅人が 近づくと 口を あけて 待つ。波で 跳びこすと 空ぶりで「カッ！」）
//   13.9 たて笛「ピーーーッ！」（予告→登場）。音の帯（14.1〜14.7）に 点を入れない。落ち: 名札は「ナギ」
//   15.2〜20.7 木琴（3 フレーズ）。ふむと 鳴る。19.3 に 大きな ト音記号が 立っている（波で 跳びこす）。最後の 赤い大きな板は バネ（ソの段まで ポーン）
//   肖像画（滝廉太郎・バッハ〔ミチの らくがき〕・モーツァルト・ベートーヴェン）が、道の上の壁に かかっていて、目が旅人を追う
//   22.5 ベートーヴェンが 額から 飛び出す「ジャジャジャジャーン！」。こぶしで 音符を ハートの所に 打ちこむ（23.7〜24.15）。その手前で 高い波（ドクン×2）。落ち: 額は「るす」→ ななめ
//   26.0〜26.85 全休符の あな（音がない所は 道もない。高い波で 跳びこす。ここだけは 落ちると ミス＝must）
//   30.6 さかさまのメトロノーム（おもりが 頭の上を ゆれる。旅人の 歩みに 合わせて ゆれ、真上で チッ。青い帯の中では ドクン しない＝くぐる）
//   32.95 むっとした四分音符の 通せんぼ（高い波。越えられないと 止められて よじのぼる。上に トライアングル）
//   34.3 シンバル「ジャーーン！」（予告→登場）。片方が 先へ 飛んで 落ち、旅人が 近づくと ころがって来て、たおれて 止まる（その位置に帯）。落ち: 正体は なべのふた
//   38.6 最後の休符、38.9 みんなで ブラボー
//  息（drain 8）: 線が メロディを はずれると、息が 苦しくなる。波で 跳ぶと シャボン玉を 一つ二つ 取りそこねる。波を 置きそこねて ぶつかると 息 −0.2（壁・あなは −0.24）
(function (root) {
  'use strict';
  var K = root.K; K.CH2P = K.CH2P || {};
  var C = K.C, SC = C.SCROLL;
  var st = (K.STAGES || []).filter(function (s) { return s.id === '16'; })[0];
  if (!st) return;
  function L(ja, en) { return { ja: ja, en: en }; }
  function H(a, b, c) { return K.hash(a, b, c); }
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sm(f) { f = cl(f, 0, 1); return f * f * (3 - 2 * f); }
  function T2(ja, en) { return K.T ? K.T(ja, en) : ja; }

  // ==== 拍（曲 'ash' の拍と同じ。init で audio.js の planOf に合わせなおす） ====
  var BM = { t0: 0.2, k: 0.75 };
  function beatAt(t) { return (t - BM.t0) / BM.k; }
  function tOfBeat(b) { return +(0.2 + b * 0.75).toFixed(3); }
  function syncMap() { try { var p = K.audio && K.audio.planOf ? K.audio.planOf(st) : null, m = p && p.at ? p.at(10).map : null; if (m && m.k > 0.3 && m.k < 1.5 && isFinite(m.t0)) { BM.t0 = m.t0; BM.k = m.k; } } catch (e) { void e; } }

  // ==== 「きらきら星」全曲（a b c c a b）。1 拍 = 0.75 秒。4 拍目（3.2 秒）から ====
  var PH = { a: 'C C G G A A G2', b: 'F F E E D D C2', c: 'G G F F E E D2' }, SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9 }, MEL = [];
  (function () { var b = 4; ['a', 'b', 'c', 'c', 'a', 'b'].forEach(function (ph, pi) { PH[ph].split(' ').forEach(function (n) { var s = SEMI[n[0]], len = n.length > 1 ? +n[1] : 1; MEL.push({ t: tOfBeat(b), s: s, len: len, ph: pi, y: 446 - s * 27 }); b += len; }); }); })();
  function mt(j) { return MEL[j].t; }
  // しかけの時刻（紙の秒）
  var T_BATON = 1.6, R1 = mt(6) + 1.0, R6 = mt(41) + 0.9, GAP = [mt(27) + 0.3, mt(27) + 1.15];
  var CAST = [(mt(8) + mt(9)) / 2, mt(12) + 0.25];
  var SQ0 = mt(13) + 0.4, SQ1 = mt(13) + 1.0, T_SQ = SQ0 - 0.2;
  // 木琴の板（ふむと 鳴る）。最後の 赤い大きな板は バネ（帯）
  var XY = [[mt(14), 0], [mt(16), 0], [mt(18), 0], [mt(20), 0], [mt(20) + 0.55, 1]];
  var T_UNMEI = 22.5, SLAM = [mt(24) + 0.25, mt(24) + 0.35, mt(24) + 0.45, mt(24) + 0.7];
  var CLEF = mt(19) + 0.35, PEND_T = (mt(32) + mt(33)) / 2, BIG = mt(34) + 1.25, T_CYM = mt(36) + 0.35, T_BRAVO = mt(41) + 1.2;
  var TRI = [[R1, 172], [BIG, 168]];
  var PY = 62, PORT = [{ id: 'taki', t: 5.6 }, { id: 'bach', t: 11.0 }, { id: 'moz', t: 17.4 }, { id: 'beet', t: 23.0 }];
  // 鍵盤のバネの帯（線の先が この間で ドクン → 波を ふむと、鍵が バネになって 次の高い段まで はね上げる）
  var SPRZ = [{ t0: mt(0) + 0.08, t1: mt(1) - 0.27, key: 1 }, { t0: mt(13) + 0.4, t1: mt(13) + 0.78, key: 1 }, { t0: mt(20) + 0.55, t1: mt(20) + 1.0, key: 0 }, { t0: mt(28) + 0.25, t1: mt(29) - 0.15, key: 1 }];
  SPRZ.forEach(function (z) { z.z0 = z.t0 * SC; z.z1 = z.t1 * SC; });
  // さかさまのメトロノーム: 上の支点から、おもりが 頭の上で ゆれる（旅人の 歩みに 合わせる。真上に来た時に まん中）
  var PIV_Y = 30, PB = 15, PTH = 0.5, M_ALT = 86, M_SW = 150;
  function pendTh(sim) { var T = sim.T, d = PEND_T * SC - (T.active ? T.X : sim.penX() - sim.L0); return PTH * Math.sin(Math.PI * cl(d, -600, 900) / M_SW); }
  // シンバル: 先へ 飛んで 落ちる所（X0）と、ころがって 止まる所（X0 − CYM_R）
  var CYM_X0 = (T_CYM + 1.0) * SC, CYM_R = 70, CYM_V = 128, CYM_GO = 250;
  // カスタネット: 旅人との 間で 口の あき方が 決まる（遠いと ねむって 閉じている。近づくと あーん。上を 跳びこされると 空ぶりで カッ）
  function castOpen(sim, o) { if (o.past || o.hit || (o.data && o.data.clap)) return 0; var d = sim.obsX(o) - sim.T.X; if (!sim.T.active || d > 210) return 0; if (d > 90) return sm((210 - d) / 120); return 1; }

  // ==== 1) ページのデータ ====
  st.goal = +(mt(41) + 1.7).toFixed(2); st.drain = 8; st.gain = 0.2; st.check = [12.8, 27.3]; st.hazArt = null; st.bells = true; st.rhythm = true;
  st.obsHurt = 0.2; st.missHurt = 0.24; st.relax = 0.8; // 波を 置きそこねると、ぶつかった分だけ 息が へる（つづくと 息が きれる） // 鍵盤の段を 何度も のぼり下りする歌なので、足の速さの もどりは 一章より 早め（線が メロディを 追いやすい）
  st.stars = MEL.map(function (m) { return [m.t, m.y, { note: m.s + 2 }]; }); // 音は ニ長調（曲 'ash' と同じ調）。高さは ドレミの線のまま
  st.gaps = [[GAP[0], GAP[1]]]; // 全休符の あな（音がない所は、道もない。高い波で 跳びこす）。ここは「決めてほしい所」: 落ちたら はい上がれない（must）
  st.must = [[GAP[0] - 0.15, GAP[1] + 0.1]];
  // 点がぶつかる物: 不協和音のかたまり（メロディから 100px 以上はなれた所）と、たて笛の音の帯
  st.haz = [[mt(2) + 0.15, mt(2) + 0.55, 380, 380, 24, 'p16w'], [mt(4) + 0.15, mt(4) + 0.55, 340, 340, 24, 'p16w'], [mt(9) + 0.15, mt(9) + 0.55, 230, 230, 24, 'p16w'],
    [SQ0, SQ1, 270, 270, 22, 'p16sq'], [SQ0, SQ1, 316, 316, 22, 'p16sq'], [SQ0, SQ1, 362, 362, 22, 'p16sq'],
    [mt(21) + 0.15, mt(21) + 0.55, 370, 370, 24, 'p16w'], [mt(32) + 0.15, mt(32) + 0.55, 330, 330, 24, 'p16w'], [mt(37) + 0.15, mt(37) + 0.55, 440, 440, 24, 'p16w']];
  // 道の上の物（ふつうの物は 帯が ひとりでに出る。ベートーヴェンの 音符は 四つで 一つの帯 → zones）
  st.obs = [[R1, 34, 24, 'rest'], [R6, 34, 24, 'rest'], [CLEF, 44, 26, 'p16clef'],
    [SLAM[0], 22, 16, 'p16ja', { fall: SLAM[0] }], [SLAM[1], 22, 16, 'p16ja', { fall: SLAM[1] }], [SLAM[2], 22, 16, 'p16ja', { fall: SLAM[2] }], [SLAM[3], 46, 24, 'p16jan', { fall: SLAM[3] }],
    [BIG, 56, 30, 'p16big', { block: true }]]; // むっとした四分音符は 通せんぼ（越えられないと 止まって、よじのぼる）
  st.bounce = [];
  st.fx = [[T_BATON, 'baton'], [T_SQ, 'squeak'], [T_UNMEI, 'unmei'], [T_CYM, 'cymbal'], [T_BRAVO, 'bravo']];
  st.fact = L('音の高さは、1秒に ふるえる回数。高い音ほど、たくさん ふるえる。', 'Pitch is how many times a second it shakes. Higher notes shake more.');
  st.diary = L('シャボン玉を 音の高さに ならべたら、「きらきら星」になった。ドの鍵で 波を きざんだら、ソまで ポーン。肖像画の ベートーヴェンが 飛び出して、ジャジャジャジャーン。ナギの たて笛は、また ピーッて 鳴った。', 'Bubbles at each pitch made "Twinkle, Twinkle". A wave on the do key sprang me up to so. Beethoven leapt out of his portrait: da-da-da-DUM. Nagi\'s recorder squealed again.');
  st.notes = [[2.4, 128, L('四時間目は、音楽室', '4th period: the music room'), 20, -0.03], [10.2, 462, L('バッハの ひげ、描いたの わたしじゃない', 'I did NOT draw that mustache on Bach'), 18, 0.03],
    [17.2, 462, L('モーツァルトも、この歌で 変奏曲を 12こ 書いた', 'Mozart wrote 12 variations on this song'), 17, 0.02], [32.4, 120, L('シンバル、なんか 軽くない？', 'Those cymbals look… light?'), 18, -0.03]];
  // 字幕（ミチのノート）と 旅人の 一言は、8 秒に 一つしか 出ない（scene.js の CAP_GAP）。だから だいじな 四つと、さいごの 一言だけ。ほかの 旅人の 声は 出来事の時に 足もとで（K.moves.say）
  st.memos = [[37.6, L('みんなで うたった！', 'We all sang it!'), 3.4, 'joy']];
  st.lines = [[3.0, 7.2, L('ドの鍵で ドクン。波を ふむと、鍵が バネになって ソの段まで ポーン。', 'Thump on the do key. Her step on the wave springs her up to so.')],
    [11.6, 15.0, L('笛の「ピーッ」の 帯に、点を 入れない。', 'Keep the dot out of the squeal.')],
    [20.4, 24.2, L('ジャジャジャジャーンの 前に、すばやく 二回 ドクン。高い波で 大ジャンプ。', 'Before the da-da-da-DUM: two quick thumps. A tall wave, a big leap.')],
    [28.5, 31.6, L('メトロノームの 下（青い帯）では、ドクン しない。旅人は そのまま くぐる。', 'Under the metronome (blue band): no thump. She walks right under it.')]];
  st.asks = [];
  if (K.REPLY2) K.REPLY2['16'] = ['ピーッて なったの、わたしの たて笛。ごめん ―ナギ', 'That squeal was my recorder. Sorry. —Nagi'];
  if (K.show && K.show.HIT) { K.show.HIT.baton = ['コンコンッ！', 'TAP TAP!']; K.show.HIT.squeak = ['ピーーーッ！', 'SQUEEEAL!']; K.show.HIT.unmei = ['ジャジャジャジャーン！', 'DA-DA-DA-DUMMM!']; K.show.HIT.cymbal = ['ジャーーン！', 'CRAAASH!']; }

  // ==== 波と バネ（遊びの決まり。Node でも動く） ====
  // 紙の上の はしの近くでは、旅人は それより上へ跳べない。道が高すぎる時は、物を低くして 必ず越えられるように
  var H0 = { p16jan: 46, p16big: 56, rest: 34, p16ja: 22, p16clef: 44 };
  function capH(sim, o, h) { var gq = sim.g(o.X); return gq == null || gq === Infinity ? h : Math.max(8, Math.min(h, gq - 62)); }
  // ベートーヴェンの 音符 四つ（♪♪♪ と 二分音符）は、まとめて 一つの帯（高い波）
  var CL0 = SLAM[0] * SC - 8, CLW = SLAM[3] * SC + 12 - CL0;
  function clusterZone() { var r = K.Sim && K.Sim.padRange ? K.Sim.padRange(46, Math.round(CLW), 0, K.Sim.WAVE_H2 || 165) : null; return r ? { z0: CL0 - r[1], z1: CL0 - r[0] } : { z0: CL0 - 90, z1: CL0 - 30 }; }
  var CLZ = null;
  // 鍵盤のバネ: 旅人が 波を ふんで 弾んだ時、すぐ先（200px）に 高い段があれば、その段の上まで 届くように はね上げる。
  //  段の はしまでの 道のり d と 高さ R から、上へ（R+44 まで）と 前への 速さを決める（段の かべに 先に ぶつからないように）。
  //  先に 道の上の物や あながあれば バネには ならず、波の高さを その手前の 高い道から 数えなおすだけ。跳ぶかどうか・どこへ降りるかは、波を きざんだ所と 線の形で 決まる
  function spring(sim, sp) {
    var T = sim.T, G = C.G * sim.gravAt(T.X), X, mn = T.y, d = null, i, blk = null;
    for (i = 0; i < sim.obs.length; i++) { var o = sim.obs[i]; if (o.hit || o.past) continue; var ox = o.zoneX != null ? o.zoneX : sim.obsX(o); if (ox > T.X - 10 && ox < T.X + 230 && (blk == null || ox < blk)) blk = ox - (o.w || 30) / 2; }
    for (X = T.X + 4; X <= T.X + 230; X += 3) { var g = sim.g(X); if (g === Infinity) { if (blk == null || X < blk) blk = X; break; } if (g == null) break; if (blk != null && X >= blk) break; if (X > T.X + 200) continue; if (d == null && g < T.y - 24) d = X - T.X; if (g < mn) mn = g; }
    var R = T.y - mn;
    // 先に 物か あなが ある: 波の高さを、その手前の いちばん高い道から 数えなおす（のぼり坂の 下で ふんでも、平らな所と 同じに 越えられる）
    if (blk != null) { if (R < 16) return false; var H = (sim.bounce[sp.pi] && sim.bounce[sp.pi].h) || 100; T.vy = -Math.sqrt(2 * G * (H + R)); T.u = Math.max(T.u, SC * 0.95); return true; }
    if (R < 40 || d == null) return false;
    var vy = Math.sqrt(2 * G * (R + 44)), dsc = vy * vy - 2 * G * (R + 8), t1 = (vy - Math.sqrt(Math.max(0, dsc))) / G, u = cl(d / Math.max(0.2, t1), C.UMIN + 2, 176);
    T.vy = -vy; T.u = u; T.onGround = false; T.jumped = true; sim.pp.fly = { u: u, X: T.X, R: R };
    sim.emit('p16spring', sp.X, T.y, { R: R, k: sprIdx(sp.X) }); return true;
  }
  function sprIdx(X) { for (var i = 0; i < SPRZ.length; i++) if (X >= SPRZ[i].z0 - 40 && X <= SPRZ[i].z1 + 40) return i; return -1; }

  // ==== 絵の道具 ====
  var GR = '#4a4c58', INK = '#23253a', BLU = '#24368c', RED = '#cf3a3a', GOLD = '#c9a24a';
  var RAIN = { 0: '#e0524a', 2: '#ef9a3a', 4: '#f0cf45', 5: '#6db35a', 7: '#55a8d6', 9: '#5b6cc4', 11: '#9a64b8' };
  function rgba(c, a) { return K.wc ? K.wc.rgba(c, a) : c; }
  function ring(cx, cy, rx, ry, n, a0, a1) { var p = [], i; a0 = a0 || 0; a1 = a1 == null ? 6.2832 : a1; for (i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; }
  function rotP(p, a, ox, oy) { var ca = Math.cos(a), sa = Math.sin(a); return p.map(function (q) { var x = q[0] - ox, y = q[1] - oy; return [ox + x * ca - y * sa, oy + x * sa + y * ca]; }); }
  function sub(P, step) { var out = [P[0]], i, k; for (i = 1; i < P.length; i++) { var a = P[i - 1], b = P[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return out; }
  function path0(c, P, close) { c.beginPath(); c.moveTo(P[0][0], P[0][1]); for (var i = 1; i < P.length; i++) c.lineTo(P[i][0], P[i][1]); if (close) c.closePath(); }
  // 毎コマの線（二度がき。ゆれは K.hash で決まる）
  function pen(x, pts, col, w, seed, close) { var k, i; x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = col; for (k = 0; k < 2; k++) { x.globalAlpha *= k ? 0.55 : 1; x.lineWidth = w * (k ? 0.6 : 1); x.beginPath(); for (i = 0; i < pts.length; i++) { var px = pts[i][0] + (H(i, k + 2, seed) - 0.5) * w * 1.1, py = pts[i][1] + (H(i, k + 5, seed) - 0.5) * w * 1.1; if (i) x.lineTo(px, py); else x.moveTo(px, py); } if (close) x.closePath(); x.stroke(); } x.restore(); }
  function txt(x, s, px, py, size, o) { if (K.sceneText) K.sceneText(x, s, px, py, size, o); }
  // 一度だけ描く絵（鉛筆・色鉛筆・水彩）
  function sp(c, pts, o) { var r = o.r, n = o.n || 2, j = o.j == null ? 0.45 : o.j, P = o.step ? sub(o.close ? pts.concat([pts[0]]) : pts, o.step) : (o.close ? pts.concat([pts[0]]) : pts), k, i; c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    for (k = 0; k < n; k++) { var dx = (r() - 0.5) * j * 1.6, dy = (r() - 0.5) * j * 1.6; c.strokeStyle = rgba(o.c || GR, (o.a == null ? 0.6 : o.a) * (k ? 0.5 : 1)); c.lineWidth = (o.w || 1) * (k ? 0.7 : 1); c.beginPath(); for (i = 0; i < P.length; i++) { var x = P[i][0] + dx + (r() - 0.5) * j, y = P[i][1] + dy + (r() - 0.5) * j; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
    c.restore(); }
  function wash(c, P, col, a, r, o) { if (K.wc) K.wc.wash(c, P, Object.assign({ c: col, a: a, n: 5, v: 0.06, r: r, d: 2 }, o || {})); }
  function hatch(c, P, o) { var r = o.r, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; P.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    var ang = o.ang == null ? -1 : o.ang, ca = Math.cos(ang), sa = Math.sin(ang), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 2, d; c.save(); path0(c, P, true); c.clip(); c.lineCap = 'round';
    for (d = -R; d <= R; d += (o.gap || 3) * (0.8 + 0.4 * r())) { var px = cx - sa * d, py = cy + ca * d; c.strokeStyle = rgba(o.c || GR, (o.a == null ? 0.25 : o.a) * (0.6 + 0.5 * r())); c.lineWidth = (o.w || 0.8) * (0.8 + 0.4 * r()); c.beginPath(); c.moveTo(px - ca * R, py - sa * R); c.lineTo(px + ca * R, py + sa * R); c.stroke(); }
    c.restore(); }
  var SPR = {};
  function spr(key, w, h, ox, oy, q, draw) { var s = SPR[key]; if (s) return s; if (!K.wc || typeof document === 'undefined') return null; var c = K.wc.canvas(w * q, h * q), x = c.getContext('2d'); x.setTransform(q, 0, 0, q, ox * q, oy * q); draw(x, K.wc.rng(17 + key.length * 31 + w)); return (SPR[key] = { c: c, w: w, h: h, ox: ox, oy: oy }); }
  function blit(ctx, s, x, y, sc, rot, a) { if (!s) return; ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (sc && sc !== 1) ctx.scale(sc, sc); if (a != null) ctx.globalAlpha *= a; ctx.drawImage(s.c, -s.ox, -s.oy, s.w, s.h); ctx.restore(); }

  // ---- 肖像画（鉛筆の似顔絵。額は金。目と口は 毎コマ描く） ----
  var SKIN = '#efd2b2';
  function bustArt(c, id, r) {
    var i;
    if (id === 'taki') { // 滝廉太郎: 七三の黒髪・丸めがね・詰襟
      var Bd = [[-34, 46], [-30, 22], [-12, 12], [12, 12], [30, 22], [34, 46]]; wash(c, Bd, '#2a2a34', 0.85, r); sp(c, Bd, { r: r, a: 0.7, step: 6 });
      sp(c, [[-9, 12], [-6, 20], [6, 20], [9, 12]], { r: r, c: '#f4efe2', a: 0.9, w: 1.6, n: 1 }); for (i = 0; i < 3; i++) c.fillStyle = 'rgba(201,162,74,0.9)', c.beginPath(), c.arc(0, 26 + i * 7, 1.4, 0, 7), c.fill();
      var F = ring(0, -12, 13, 16, 22); wash(c, F, SKIN, 0.9, r); sp(c, F, { r: r, a: 0.6, close: true });
      var Hr = [[-14, -10], [-15, -22], [-8, -30], [4, -31], [13, -25], [14, -12], [9, -20], [-2, -24], [-10, -19]]; wash(c, Hr, '#1e1d24', 0.92, r); sp(c, Hr, { r: r, a: 0.6, close: true, step: 4 }); sp(c, [[-5, -30], [-3, -22]], { r: r, c: '#f4efe2', a: 0.5, n: 1 });
      [-1, 1].forEach(function (s) { sp(c, ring(s * 5.6, -13, 4.8, 4.2, 14), { r: r, c: '#2a2622', a: 0.85, w: 0.9, n: 1 }); }); sp(c, [[-1, -13], [1, -13]], { r: r, c: '#2a2622', a: 0.85, n: 1 });
      sp(c, [[0, -10], [-1, -6], [1, -5]], { r: r, a: 0.5, n: 1 });
    } else if (id === 'bach') { // バッハ: もこもこの白いかつら・二重あご・茶色の上着・白いえり。ミチの青ペンの ひげ
      var Bd2 = [[-34, 46], [-31, 20], [-12, 10], [12, 10], [31, 20], [34, 46]]; wash(c, Bd2, '#5a3c2c', 0.85, r); sp(c, Bd2, { r: r, a: 0.7, step: 6 });
      var Cr = [[-8, 8], [8, 8], [5, 22], [0, 26], [-5, 22]]; wash(c, Cr, '#f6f1e4', 0.95, r, { n: 3 }); sp(c, Cr, { r: r, a: 0.5, close: true });
      [[-20, -10], [-21, 4], [20, -10], [21, 4], [-12, -26], [0, -30], [12, -26]].forEach(function (p, k) { var P = ring(p[0], p[1], 9, 8, 14); wash(c, P, '#ece8dc', 0.95, r, { n: 3 }); hatch(c, P, { r: r, a: 0.22, gap: 2.2, ang: 0.8 + k }); sp(c, ring(p[0], p[1], 4, 3.4, 10, 0, 5), { r: r, a: 0.5, n: 1 }); });
      var F2 = ring(0, -11, 13.5, 16, 22); wash(c, F2, '#e9c4a0', 0.92, r); sp(c, F2, { r: r, a: 0.6, close: true }); sp(c, ring(0, 0, 8, 4, 10, 0.3, 2.8), { r: r, a: 0.45, n: 1 });
      sp(c, [[0, -11], [-1.5, -6], [1.5, -5]], { r: r, a: 0.55, n: 1 });
      sp(c, [[-9, -4], [-4, -5.5], [0, -4.5], [4, -5.5], [9, -4], [11, -7]], { r: r, c: BLU, a: 0.95, w: 1.6, n: 2, j: 0.2 }); sp(c, [[-9, -4], [-11, -7]], { r: r, c: BLU, a: 0.95, w: 1.4, n: 1 }); // らくがきの ひげ
      sp(c, ring(9, -4, 1.8, 1.6, 8), { r: r, c: BLU, a: 0.6, n: 1 });
    } else if (id === 'moz') { // モーツァルト: 白いかつら（よこの まき毛）・赤い上着・白いレースのえり
      var Bd3 = [[-34, 46], [-30, 20], [-12, 10], [12, 10], [30, 20], [34, 46]]; wash(c, Bd3, '#b8403c', 0.85, r); hatch(c, Bd3, { r: r, c: '#7e2a28', a: 0.25, gap: 2.4 }); sp(c, Bd3, { r: r, a: 0.65, step: 6 });
      for (i = 0; i < 3; i++) { c.fillStyle = 'rgba(214,176,80,0.95)'; c.beginPath(); c.arc(-14, 26 + i * 7, 1.5, 0, 7); c.arc(14, 26 + i * 7, 1.5, 0, 7); c.fill(); }
      for (i = 0; i < 3; i++) { var Jb = ring(0, 12 + i * 5, 7 - i, 3, 10); wash(c, Jb, '#fbf8f0', 0.95, r, { n: 2 }); sp(c, Jb, { r: r, a: 0.35, n: 1 }); }
      var Hw = ring(0, -15, 15, 16, 22); wash(c, Hw, '#eeeae0', 0.95, r, { n: 3 }); hatch(c, Hw, { r: r, a: 0.16, gap: 2.4, ang: -0.4 });
      var F3 = ring(0, -10, 12, 15, 22); wash(c, F3, SKIN, 0.92, r); sp(c, F3, { r: r, a: 0.55, close: true }); [-1, 1].forEach(function (s) { wash(c, ring(s * 8, -4, 3.4, 2.4, 10), '#f2a0a0', 0.5, r, { n: 2 }); });
      [[-15, -10], [-15, -3], [15, -10], [15, -3]].forEach(function (p) { var P = ring(p[0], p[1], 5.5, 3.2, 12); wash(c, P, '#f3f0e8', 0.95, r, { n: 2 }); sp(c, P, { r: r, a: 0.5, n: 1 }); sp(c, ring(p[0], p[1], 2.4, 1.4, 8, 0, 5), { r: r, a: 0.45, n: 1 }); });
      sp(c, ring(0, -16, 14.5, 15, 16, 3.3, 6.1), { r: r, a: 0.5, n: 1 }); sp(c, [[0, -8], [-1.2, -4], [1, -3.6]], { r: r, a: 0.5, n: 1 });
    } else { // ベートーヴェン: ぼさぼさの髪・赤いスカーフ・黒い上着
      var Bd4 = [[-35, 46], [-31, 18], [-12, 9], [12, 9], [31, 18], [35, 46]]; wash(c, Bd4, '#2c2c38', 0.88, r); sp(c, Bd4, { r: r, a: 0.7, step: 6 });
      var Sc = [[-12, 8], [12, 8], [10, 18], [3, 22], [6, 34], [-2, 32], [-1, 22], [-10, 18]]; wash(c, Sc, '#c0392b', 0.92, r); hatch(c, Sc, { r: r, c: '#7e1f18', a: 0.3, gap: 2 }); sp(c, Sc, { r: r, c: '#7e1f18', a: 0.6, close: true });
      var F4 = ring(0, -11, 14, 16.5, 22); wash(c, F4, '#e6c29f', 0.92, r); sp(c, F4, { r: r, a: 0.6, close: true }); sp(c, [[-9, 1], [0, 4.5], [9, 1]], { r: r, a: 0.35, n: 1 });
      for (i = 0; i < 26; i++) { var a = 3.0 + i / 25 * 3.4, r0 = 14 + r() * 2, r1 = 20 + r() * 9, b = a + (r() - 0.5) * 0.5; wash(c, [[Math.cos(a - 0.12) * r0, -12 + Math.sin(a - 0.12) * r0 * 1.1], [Math.cos(b) * r1, -12 + Math.sin(b) * r1 * 1.05], [Math.cos(a + 0.12) * r0, -12 + Math.sin(a + 0.12) * r0 * 1.1]], i % 4 ? '#5a5652' : '#9a958c', 0.85, r, { n: 2, v: 0.03 }); }
      for (i = 0; i < 16; i++) { var a2 = 3.1 + r() * 3.2; sp(c, [[Math.cos(a2) * 13, -12 + Math.sin(a2) * 14], [Math.cos(a2 + 0.2) * (22 + r() * 6), -12 + Math.sin(a2 + 0.2) * (22 + r() * 6)]], { r: r, c: '#3a3634', a: 0.6, n: 1 }); }
      sp(c, [[0, -10], [-2, -4], [1.5, -3.5]], { r: r, a: 0.55, n: 1 });
    }
  }
  var EYE = { taki: [5.6, -13, 2.6], bach: [5.5, -12, 2.6], moz: [5.2, -11, 2.8], beet: [5.8, -12, 2.6] };
  var MOUTH = { taki: -2, bach: -1, moz: 0, beet: -1 };
  function portraitSpr(id) {
    return spr('pf_' + id, 104, 130, 52, 58, 2, function (c, r) {
      var O = [[-42, -52], [42, -52], [42, 52], [-42, 52]], I = [[-33, -43], [33, -43], [33, 43], [-33, 43]];
      wash(c, O, GOLD, 0.92, r, { n: 4 }); hatch(c, O, { r: r, c: '#8a6a2a', a: 0.3, gap: 2.2, ang: 0.6 });
      wash(c, I, id === 'taki' ? '#8f8670' : id === 'moz' ? '#6b6046' : '#5a4c3c', 0.85, r, { n: 4 });
      c.save(); path0(c, I, true); c.clip(); bustArt(c, id, r); c.restore();
      sp(c, O, { r: r, c: '#5a4220', a: 0.75, close: true, step: 8, w: 1.2 }); sp(c, I, { r: r, c: '#5a4220', a: 0.7, close: true, step: 8 });
      sp(c, [[-38, -48], [38, -48], [38, 48], [-38, 48]], { r: r, c: '#fff3c8', a: 0.5, close: true, step: 10, n: 1, w: 0.8 });
      [[-38, -48], [38, -48], [38, 48], [-38, 48]].forEach(function (p) { sp(c, ring(p[0], p[1], 4, 4, 10, 0, 5.2), { r: r, c: '#5a4220', a: 0.7, n: 1 }); });
      sp(c, [[-24, -38], [-6, -42]], { r: r, c: '#ffffff', a: 0.55, n: 1, w: 1.6 }); // ガラスの光
      var Pl = [[-26, 56], [26, 56], [26, 70], [-26, 70]]; wash(c, Pl, '#f7f2e2', 0.95, r, { n: 3 }); sp(c, Pl, { r: r, a: 0.5, close: true, n: 1 });
    });
  }
  function bustSpr(id) { return spr('pb_' + id, 90, 110, 45, 62, 2.4, function (c, r) { bustArt(c, id, r); }); }
  var NAME = { taki: ['滝 廉太郎', 'R. Taki'], bach: ['J.S.バッハ', 'J.S. Bach'], moz: ['モーツァルト', 'Mozart'], beet: ['ベートーヴェン', 'Beethoven'] };
  // 目（旅人を追う）・まゆ・口。x, y は額のまん中、s は大きさ
  function feat(ctx, id, x, y, s, mood, lx, ly, now) {
    var E = EYE[id], ex = E[0] * s, ey = y + E[1] * s, er = E[2] * s, k, my = y + MOUTH[id] * s;
    ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#2a2420'; ctx.fillStyle = '#2a2420';
    var blink = (Math.floor(now * 1.3 + H(id.length, 3, 9) * 7) % 7 === 0) && ((now * 1.3) % 1) < 0.12;
    for (k = -1; k <= 1; k += 2) {
      var cx = x + k * ex;
      if (mood === 'wince') { ctx.lineWidth = 1.3 * s; ctx.beginPath(); ctx.moveTo(cx - er, ey - er); ctx.lineTo(cx + k * er * 0.2, ey); ctx.lineTo(cx - er, ey + er); ctx.stroke(); continue; }
      if (mood === 'sing' || (mood === 'wink' && k < 0) || blink) { ctx.lineWidth = 1.1 * s; ctx.beginPath(); ctx.arc(cx, ey + er * 0.4, er, 3.5, 5.9); ctx.stroke(); continue; }
      var big = mood === 'shock' ? 1.45 : 1; ctx.fillStyle = '#fbf8ee'; ctx.beginPath(); ctx.ellipse(cx, ey, er * 1.15 * big, er * 0.95 * big, 0, 0, 7); ctx.fill(); ctx.lineWidth = 0.7 * s; ctx.stroke();
      ctx.fillStyle = '#1c1814'; ctx.beginPath(); ctx.arc(cx + lx * er * 0.55, ey + ly * er * 0.4, er * (mood === 'shock' || mood === 'angry' ? 0.34 : 0.52), 0, 7); ctx.fill();
    }
    // まゆ
    var bw = er * 1.4, by = ey - er * 1.7, tilt = mood === 'angry' ? 0.5 : mood === 'wince' ? -0.3 : mood === 'shock' || mood === 'happy' || mood === 'sing' ? -0.15 : id === 'beet' ? 0.32 : 0.05;
    ctx.lineWidth = (id === 'beet' ? 1.9 : 1.2) * s; for (k = -1; k <= 1; k += 2) { var bx = x + k * ex, lift = mood === 'shock' ? er * 0.6 : 0; ctx.beginPath(); ctx.moveTo(bx - k * bw * 0.6, by + tilt * bw * 0.6 - lift); ctx.lineTo(bx + k * bw, by - tilt * bw * 0.6 - lift); ctx.stroke(); }
    // 口
    ctx.lineWidth = 1.1 * s; var mw = 4.6 * s;
    if (mood === 'shock') { ctx.fillStyle = '#5a2620'; ctx.beginPath(); ctx.ellipse(x, my + 1 * s, 2.4 * s, 3.2 * s, 0, 0, 7); ctx.fill(); }
    else if (mood === 'sing') { ctx.fillStyle = '#5a2620'; ctx.beginPath(); ctx.ellipse(x, my + 1.2 * s, 3.6 * s, 3.4 * s + Math.sin(now * 14) * 0.8 * s, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#e07a70'; ctx.beginPath(); ctx.ellipse(x, my + 3 * s, 2 * s, 1.2 * s, 0, 0, 7); ctx.fill(); }
    else if (mood === 'wince') { ctx.beginPath(); for (k = 0; k <= 4; k++) ctx.lineTo(x - mw + k * mw / 2, my + (k % 2 ? -1.2 : 1.2) * s); ctx.stroke(); }
    else if (mood === 'happy' || mood === 'wink' || (mood === 'idle' && (id === 'moz' || id === 'taki'))) { ctx.beginPath(); ctx.arc(x, my - 2.2 * s, mw * 0.85, 0.5, 2.64); ctx.stroke(); }
    else if (mood === 'angry' || (mood === 'idle' && id === 'beet')) { ctx.beginPath(); ctx.arc(x, my + 3.4 * s, mw * 0.8, 3.75, 5.67); ctx.stroke(); if (mood === 'angry') { ctx.globalAlpha = 0.28; ctx.fillStyle = '#e0403a'; ctx.beginPath(); ctx.ellipse(x, y - 8 * s, 12 * s, 9 * s, 0, 0, 7); ctx.fill(); } }
    else { ctx.beginPath(); ctx.moveTo(x - mw * 0.7, my); ctx.lineTo(x + mw * 0.7, my + 0.3 * s); ctx.stroke(); }
    ctx.restore();
  }

  // ---- 指揮棒を持つ手（先生。白いカフスと黒い袖） ----
  function handSpr() {
    return spr('hand', 120, 60, 22, 30, 2, function (c, r) {
      var Sl = [[44, -18], [100, -22], [100, 22], [44, 18]]; wash(c, Sl, '#2c2c38', 0.9, r); sp(c, Sl, { r: r, a: 0.7, close: true, step: 6 });
      var Cf = [[30, -14], [46, -16], [46, 16], [30, 14]]; wash(c, Cf, '#f6f3ea', 0.95, r, { n: 3 }); sp(c, Cf, { r: r, a: 0.6, close: true }); c.fillStyle = 'rgba(201,162,74,0.95)'; c.beginPath(); c.arc(38, 0, 2.2, 0, 7); c.fill();
      var Hd = [[-2, -10], [14, -14], [32, -12], [34, 10], [16, 13], [2, 9]]; wash(c, Hd, SKIN, 0.95, r); sp(c, Hd, { r: r, a: 0.65, close: true, step: 4 });
      var k; for (k = 0; k < 3; k++) sp(c, [[4 + k * 7, -9], [2 + k * 7, -2], [5 + k * 7, 6]], { r: r, a: 0.5, n: 1 });
      var Ck = [[-14, -4.5], [0, -4.5], [0, 4.5], [-14, 4.5]]; wash(c, Ck, '#c99a64', 0.95, r, { n: 3 }); sp(c, Ck, { r: r, c: '#7a5030', a: 0.7, close: true, n: 1 });
      var Th = [[0, -10], [-6, -14], [-2, -6]]; wash(c, Th, SKIN, 0.95, r, { n: 2 }); sp(c, Th, { r: r, a: 0.6, n: 1 });
    });
  }
  // 指揮棒の先: 4 拍子（1 下・2 左・3 右・4 上）。拍の点で とまるように
  var PAT = [[0, 46], [-58, 20], [48, 24], [6, -30]];
  function batonTip(t) { var b = beatAt(t), k = Math.floor(b), f = b - k, i0 = ((k % 4) + 4) % 4, i1 = (i0 + 1) % 4, e = f < 0.5 ? 2 * f * f : 1 - 2 * (1 - f) * (1 - f), A = PAT[i0], B = PAT[i1]; return [A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e - 16 * Math.sin(Math.PI * f), k, f]; }

  // ---- たて笛（ナギの。名札つき） ----
  function recSpr() {
    return spr('rec', 360, 70, 30, 35, 1.6, function (c, r) {
      var B = [[0, -11], [250, -14], [300, -12], [330, -22], [330, 22], [300, 12], [250, 14], [0, 11]]; wash(c, B, '#f3e6c4', 0.95, r, { n: 5 }); hatch(c, [[0, 4], [250, 6], [300, 6], [330, 14], [330, 22], [300, 12], [250, 14], [0, 11]], { r: r, c: '#b8a27a', a: 0.4, gap: 2 }); sp(c, B, { r: r, a: 0.7, close: true, step: 8 });
      [60, 248].forEach(function (x) { sp(c, [[x, -15], [x, 15]], { r: r, c: '#8a6a4a', a: 0.85, w: 2.4, n: 1 }); });
      var M = [[-26, -8], [0, -11], [0, 11], [-22, 6]]; wash(c, M, '#e8d8b0', 0.95, r, { n: 3 }); sp(c, M, { r: r, a: 0.7, close: true }); c.fillStyle = 'rgba(70,58,50,0.8)'; c.fillRect(-4, -6, 8, 3);
      var i; for (i = 0; i < 7; i++) { c.fillStyle = 'rgba(70,58,50,0.85)'; c.beginPath(); c.ellipse(96 + i * 22, -1, 4, 3.4, 0, 0, 7); c.fill(); }
      var Tg = [[70, 14], [118, 14], [118, 32], [70, 32]]; wash(c, Tg, '#ffffff', 0.95, r, { n: 2 }); sp(c, Tg, { r: r, a: 0.6, close: true, n: 1 }); sp(c, [[94, 11], [94, 14]], { r: r, a: 0.6, n: 1 });
    });
  }
  // ---- さかさまのメトロノーム（上が台。支点が 0,0） ----
  function metroSpr() {
    return spr('metro', 96, 110, 48, 70, 2, function (c, r) {
      var B = [[-40, -64], [40, -64], [16, 22], [-16, 22]]; wash(c, B, '#9a6a44', 0.92, r, { n: 4 }); hatch(c, [[10, -64], [40, -64], [16, 22], [6, 22]], { r: r, c: '#5e3a22', a: 0.36, gap: 2 }); sp(c, B, { r: r, a: 0.7, close: true, step: 6 });
      var F = [[-18, -54], [18, -54], [8, 8], [-8, 8]]; wash(c, F, '#efe2c4', 0.95, r, { n: 3 }); sp(c, F, { r: r, a: 0.5, close: true, n: 1 });
      var i; for (i = 0; i < 8; i++) { var y = -46 + i * 7, hw = 10 - i * 1; sp(c, [[-hw, y], [hw, y]], { r: r, a: 0.45, n: 1, w: 0.6 }); }
      c.fillStyle = 'rgba(201,162,74,0.95)'; c.beginPath(); c.arc(0, 0, 3.4, 0, 7); c.fill(); sp(c, [[-44, -64], [44, -64]], { r: r, a: 0.6, w: 1.4, n: 1 });
    });
  }
  function cymFace(c, r, R) { var P = ring(0, 0, R, R, 30); wash(c, P, '#dcb54c', 0.95, r, { n: 5 }); hatch(c, P, { r: r, c: '#a0782a', a: 0.3, gap: 2.4, ang: 0.7 }); var k; for (k = 1; k < 5; k++) sp(c, ring(0, 0, R * k / 5, R * k / 5, 24), { r: r, c: '#8a6a2a', a: 0.4, n: 1, w: 0.6 }); sp(c, P, { r: r, c: '#6a4a1a', a: 0.7, close: true }); }
  function cymSpr() { return spr('cym', 80, 80, 40, 40, 2, function (c, r) { cymFace(c, r, 34); var D = ring(0, 0, 9, 9, 16); wash(c, D, '#e8c868', 0.95, r, { n: 3 }); sp(c, D, { r: r, c: '#6a4a1a', a: 0.6, close: true, n: 1 }); }); }
  function lidSpr() { return spr('lid', 80, 80, 40, 40, 2, function (c, r) { cymFace(c, r, 34); var D = ring(0, 0, 8, 8, 16); wash(c, D, '#3a3434', 0.92, r, { n: 3 }); sp(c, D, { r: r, c: '#1a1414', a: 0.6, close: true, n: 1 }); }); }

  // ==== 見た目だけの状態（遊びの決まりには使わない） ====
  var V = { sim: null };
  // 旅人の 一言（7 歳。ひらがな）: 0 指揮棒 1 鍵盤 2 カスタネット 3 たて笛 4 木琴 5 ベートーヴェン 6 メトロノーム
  var TALK = [['しきぼうだ！ はじまるよ', 'A baton! It is starting!'], ['けんばんの かいだん、なってる！', 'The piano-key stairs are playing!'], ['カスタネット、かむの？！', 'Do castanets BITE?!'], ['……いまの、だれの ふえ？', '…Whose recorder WAS that?'], ['もっきん、ぽんぽん！', 'Xylophone, boing boing!'], ['ベートーヴェンさん、おこってる！', 'Mr. Beethoven is FURIOUS!'], ['メトロノーム、さかさま……', 'The metronome is upside down…']];
  function vs(sim) { if (V.sim !== sim) V = { sim: sim, perfT: -9, hitT: -9, clapT: [-9, -9], slamT: [-9, -9, -9, -9], keyT: {}, xyT: {}, triT: [-9, -9], cymStop: null, sprT: -9, sprX: 0, sprK: -1, tickT: -9, tickN: 0 }; return V; }

  // ==== 2) 部品 ====
  K.CH2P['16'] = {
    // ハートの合図（ch2hint.js）: 指揮棒の拍で、細い金色の輪がハートに重なる（押さなくても困らない）
    cue: function (sim) { var t = sim.stageT(); if (t < 3.2 || t > st.goal - 1) return null; var A = K.audio, bp = A && A.beatPhase ? A.beatPhase() : -1; if (bp < 0) { var bb = beatAt(t); bp = bb - Math.floor(bb); } return { soft: true, lead: (1 - bp) * BM.k }; },
    // 部品の帯: 鍵盤のバネ（ドの段で ドクン）と、ベートーヴェンの 音符 四つ（ドクン×2）
    zones: function (sim) {
      var out = [], i, z; if (!CLZ) CLZ = clusterZone();
      for (i = 0; i < SPRZ.length; i++) { z = SPRZ[i]; out.push({ kind: 'obs', X: z.z1 + 40, z0: z.z0, z1: z.z1, lv: 1, spr: 1, label: z.key ? ['ドの鍵で ドクン', 'THUMP the do key'] : ['赤い板で ドクン', 'THUMP the red bar'] }); }
      var cdone = false; for (i = 0; i < sim.obs.length; i++) { var o = sim.obs[i]; if ((o.kind === 'p16ja' || o.kind === 'p16jan') && (o.past || o.hit)) cdone = true; }
      if (!cdone) out.push({ kind: 'obs', X: CL0, z0: CLZ.z0, z1: CLZ.z1, lv: 2, o: { h: 46, w: CLW, alt: 0 }, });
      return out;
    },
    init: function (sim) {
      syncMap(); var pp = sim.pp, i;
      pp.keys = []; MEL.forEach(function (m, j) { if (m.ph === 0 || m.ph === 4 || j === 13) pp.keys.push({ X0: (m.t - 0.33) * SC, X1: (m.t + 0.75 * m.len - 0.42) * SC, s: m.s, yk: m.y + C.BODY, on: 0, j: j }); });
      pp.xy = XY.map(function (q, k) { var m = MEL[14 + Math.min(3, k) * 2], big = q[1]; return big ? { X0: SPRZ[2].z0 - 4, X1: SPRZ[2].z1 + 4, s: m.s, used: 0, big: 1 } : { X0: q[0] * SC - 6, X1: q[0] * SC + 20, s: m.s, used: 0, big: 0 }; });
      pp.tris = TRI.map(function (q) { return { X: q[0] * SC, dy: q[1], y: null, got: 0 }; });
      // ベートーヴェンの 音符は 四つで 一つの帯（部品の zones）
      for (i = 0; i < sim.obs.length; i++) if (sim.obs[i].kind === 'p16ja' || sim.obs[i].kind === 'p16jan') sim.obs[i].noCue = true;
      CAST.forEach(function (t, k) { sim.addObs(t, 40, 44, 'p16cast', { data: { k: k, clap: 0 } }); });
      // さかさまのメトロノーム: 頭の上（alt 50）。帯は「くぐる」（青）
      var mo = sim.addObs(PEND_T, PB * 2, PB * 2, 'p16metro', { alt: M_ALT }); mo.zoneX = PEND_T * SC; mo.data = { X0: PEND_T * SC };
      // シンバル（片方）: 先へ 飛んで、線が来た所に 落ちる。旅人が 近づくと ころがって来て、たおれて 止まる（帯は 止まる所）
      var cy = sim.addObs(T_CYM + 1.0, 30, 36, 'p16cym', { fall: T_CYM + 1.0, go: 1e9, data: { X0: CYM_X0, st: 0 } }); cy.zoneX = CYM_X0 - CYM_R;
      sim.obs.sort(function (a, b) { return a.X - b.X; });
      pp.lb = null; pp.sl = 0; pp.perfN = 0; pp.fly = null; pp.th = null;
    },
    step: function (sim) {
      var pp = sim.pp, T = sim.T, t = sim.stageT(), i, o;
      for (i = 0; i < sim.obs.length; i++) { o = sim.obs[i]; if (H0[o.kind] && !o.hit && !o.past) o.h = capH(sim, o, H0[o.kind]); }
      if (T.active && !T.arrived) {
        // 波の山に 足が ふれたら 跳ぶ: 線が 下りで 旅人が 少し 浮いていても、波の山（ch2fx の 絵の高さ 30／46）より 低く 通れば ふむ
        for (i = Math.max(0, sim.spikes.length - 12); i < sim.spikes.length; i++) { var sq = sim.spikes[i], pb = sim.bounce[sq.pi]; if (!pb || T.onGround || T.vy < -80 || T.slip || Math.abs(T.X - pb.X) > pb.w / 2 || t - (pb.used || -9) < 0.4) continue;
          var gw = sim.g(sq.X); if (gw == null || gw === Infinity) continue; var up = gw - T.y; if (up < -4 || up > (sq.lv === 2 ? 46 : 30) + 6) continue;
          pb.used = t; sq.used = t; T.vy = -Math.sqrt(2 * C.G * sim.gravAt(T.X) * (pb.h || 100)); T.u = Math.max(T.u, SC * 0.95); T.jumped = true; T.dj = false; T.y0air = T.y; T.roll = null; T.inHole = false; sim.emit('bounce', T.X, T.y, { si: i, touch: 1 }); }
        // 鍵盤のバネ: 波を ふんだ（sim が spikes[].used に 時刻を 書く）すぐあと
        for (i = Math.max(0, sim.spikes.length - 12); i < sim.spikes.length; i++) { var sp = sim.spikes[i]; if (sp.used && sp.used !== sp.u16) { sp.u16 = sp.used; if (!T.onGround && T.vy < 0) spring(sim, sp); } }
        if (pp.fly) { if (T.onGround) { T.u = Math.max(T.u, SC * 0.95); pp.fly = null; } else T.u = pp.fly.u; }
        for (i = 0; i < sim.obs.length; i++) { o = sim.obs[i];
          // カスタネット: 上を 跳びこされたら 空ぶりで「カッ！」
          if (o.kind === 'p16cast' && !o.data.clap && !o.hit && T.X > o.X - 4) { o.data.clap = 1; sim.emit('p16clap', o.X, 0, { k: o.data.k, miss: T.onGround ? 0 : 1 }); }
          // メトロノーム: おもりは 旅人の 真上で まん中を 通る（絵と同じ）。だから 当たるのは、下で 跳んだ時だけ（線の 小さな でこぼこでは 当たらない）
          if (o.kind === 'p16metro') o.X = o.data.X0 + cl(T.X - o.data.X0, -20, 20);
          // シンバル: 旅人が 近づくと ころがって来て（CYM_R）、たおれて 止まる
          if (o.kind === 'p16cym') { var cd = o.data; if (cd.st === 0 && sim.obsOn(o) && T.X > cd.X0 - CYM_GO) { cd.st = 1; o.go = t; o.v = CYM_V; sim.emit('p16roll', o.X, 0, {}); } else if (cd.st === 1 && (t - o.go) * CYM_V >= CYM_R) { cd.st = 2; o.X = cd.X0 - CYM_R; o.v = 0; o.go = 1e9; sim.emit('p16flat', o.X, 0, {}); } } }
        var TK = [T_BATON * SC - 60, MEL[0].t * SC + 40, CAST[0] * SC - 200, (SQ1 + 0.4) * SC, MEL[15].t * SC, SLAM[0] * SC - 260, PEND_T * SC - 230]; pp.tk = pp.tk || 0; while (pp.tk < TK.length && T.X >= TK[pp.tk]) { sim.emit('p16talk', T.X, T.y, { k: pp.tk }); pp.tk++; }
        var gnd = T.onGround && !T.slip && !(T.down > 0);
        if (T.onGround) for (i = 0; i < pp.keys.length; i++) { var ky = pp.keys[i]; if (!ky.on && T.X >= ky.X0 && T.X <= ky.X1 && Math.abs(T.y - ky.yk) < 16) { ky.on = 1; sim.emit('p16key', T.X, T.y, { s: ky.s, j: ky.j }); } }
        // 木琴: ふむと 鳴る（もう ひとりでは はねない。赤い大きな板は バネの帯）
        if (gnd) for (i = 0; i < pp.xy.length; i++) { var b = pp.xy[i]; if (!b.used && T.X >= b.X0 && T.X <= b.X1) { b.used = 1; sim.emit('p16xy', T.X, T.y, { s: b.s, big: b.big, i: i }); } }
        for (i = 0; i < pp.tris.length; i++) { var tr = pp.tris[i]; if (tr.y == null) { var gy = sim.g(tr.X); if (gy != null && gy !== Infinity && sim.penX() > tr.X + 4) tr.y = gy - tr.dy; } if (!tr.got && tr.y != null && Math.abs(T.X - tr.X) < 20 && T.y - 44 < tr.y + 14 && T.y - 44 > tr.y - 40) { tr.got = 1; sim.light = Math.min(1, sim.light + 0.12); sim.emit('p16tri', tr.X, tr.y, { i: i }); } }
        // メトロノーム: おもりが まん中を 通るたびに チッ・タッ（旅人の 歩みに 合わせて ゆれる）
        var th = pendTh(sim); if (pp.th != null && (th >= 0) !== (pp.th >= 0) && Math.abs(PEND_T * SC - T.X) < 900) sim.emit('p16tick', PEND_T * SC, 0, {}); pp.th = th;
      }
      var bt = Math.floor(beatAt(t) + 1e-6); if (pp.lb == null) pp.lb = bt; if (bt !== pp.lb) pp.lb = bt;
      while (pp.sl < SLAM.length && t >= SLAM[pp.sl]) { sim.emit('p16slam', SLAM[pp.sl] * SC, sim.dotY, { k: pp.sl }); pp.sl++; }
    },
    kinds: {
      // カスタネット怪獣（下は青、上は赤。右がちょうつがい。あくと 目が出る）
      p16cast: function (ctx, o, sim, t, i) {
        var op = castOpen(sim, o), a = -op * 1.05, v = vs(sim), cs = sim.tReal - v.clapT[o.data ? o.data.k : 0]; ctx.scale(1.2, 1.2);
        if (op < 0.05 && !o.past && !o.hit) { var zz = (t * 0.7 + i * 0.37) % 1; txt(ctx, 'z', 20 + zz * 8, -24 - zz * 14, 10 + zz * 5, { col: '#2f4f9a', halo: 3, alpha: 1 - zz }); } // まだ ねむっている
        if (op > 0.85) txt(ctx, T2('あーん', 'AHHH'), -8, -66 + Math.sin(t * 9) * 2, 13, { col: '#7a1e1e', halo: 4, rot: -0.12 });
        ctx.save(); ctx.fillStyle = 'rgba(40,30,30,0.18)'; ctx.beginPath(); ctx.ellipse(0, 1, 26, 4, 0, 0, 7); ctx.fill(); ctx.restore();
        var Lo = ring(0, -9, 23, 9, 18, 0, 3.1416); ctx.fillStyle = '#3d5d9e'; path0(ctx, Lo.concat([[-23, -9]]), true); ctx.fill(); pen(ctx, Lo.concat([[-23, -9], [23, -9]]), '#26386a', 1.6, 700 + i);
        if (op > 0.05) { ctx.fillStyle = '#7a1e1e'; ctx.beginPath(); ctx.moveTo(22, -10); ctx.lineTo(-22, -10); ctx.lineTo(22 + Math.cos(3.1416 + a) * 44, -10 + Math.sin(3.1416 + a) * 44); ctx.closePath(); ctx.fill(); }
        ctx.save(); ctx.translate(22, -10); ctx.rotate(a); var Up = ring(-22, 0, 23, 10, 18, 3.1416, 6.2832); ctx.fillStyle = '#c9443e'; path0(ctx, Up, true); ctx.fill(); pen(ctx, Up.concat([[-45, 0]]), '#7a2622', 1.6, 710 + i);
        ctx.fillStyle = 'rgba(255,220,210,0.5)'; ctx.beginPath(); ctx.ellipse(-30, -5, 6, 2.4, -0.2, 0, 7); ctx.fill();
        if (op > 0.2) { ctx.fillStyle = '#fbf8ee'; [-30, -16].forEach(function (ex) { ctx.beginPath(); ctx.arc(ex, -5, 3.6, 0, 7); ctx.fill(); ctx.strokeStyle = '#3a2020'; ctx.lineWidth = 0.9; ctx.stroke(); ctx.fillStyle = '#1c1414'; ctx.beginPath(); ctx.arc(ex - 1.2, -4.4, 1.6, 0, 7); ctx.fill(); ctx.fillStyle = '#fbf8ee'; }); }
        ctx.restore();
        pen(ctx, [[22, -12], [30, -18], [34, -10], [28, -6]], '#3a3040', 1.2, 720 + i); // ひも
        if (cs >= 0 && cs < 0.35) { txt(ctx, T2('カッ！', 'CLACK!'), 0, -36 - cs * 30, 18, { col: '#c8341f', halo: 5, alpha: 1 - cs / 0.35, rot: -0.1 }); pen(ctx, [[-30, -22], [-38, -30]], 'rgba(200,52,31,0.8)', 1.6, 730 + i); pen(ctx, [[30, -22], [38, -30]], 'rgba(200,52,31,0.8)', 1.6, 731 + i); }
      },
      // ねむっている四分休符（ナイトキャップ。跳ぶと起きる）
      rest: function (ctx, o, sim, t, i) {
        var h = o.h; ctx.save(); ctx.fillStyle = 'rgba(40,30,30,0.16)'; ctx.beginPath(); ctx.ellipse(0, 1, 13, 3, 0, 0, 7); ctx.fill(); ctx.restore();
        pen(ctx, [[-4, -h], [6, -h * 0.72], [-5, -h * 0.5], [6, -h * 0.28], [-2, -h * 0.12], [3, 0]], '#1f2340', 4.6, 330 + i);
        var Cp = [[-9, -h + 2], [7, -h - 2], [14, -h - 16], [18, -h - 12]]; ctx.fillStyle = '#d24a4a'; ctx.beginPath(); ctx.moveTo(-9, -h + 2); ctx.lineTo(7, -h - 2); ctx.lineTo(16, -h - 15); ctx.closePath(); ctx.fill(); pen(ctx, Cp, '#7a2622', 1.1, 335 + i);
        ctx.fillStyle = '#fbf8ee'; ctx.beginPath(); ctx.arc(18, -h - 13, 3, 0, 7); ctx.fill(); pen(ctx, [[-10, -h + 3], [8, -h - 1]], '#fbf8ee', 2.2, 336 + i);
        if (o.past || o.hit) txt(ctx, '!', 12, -h - 26, 20, { col: '#c8341f', halo: 4 });
        else { var z = (t * 0.8 + i * 0.3) % 1; txt(ctx, 'z', 16 + z * 10, -h - 20 - z * 18, 11 + z * 6, { col: '#2f4f9a', halo: 3, alpha: 1 - z }); txt(ctx, 'Z', 22 + z * 12, -h - 34 - z * 16, 9 + z * 5, { col: '#2f4f9a', halo: 3, alpha: 0.7 * (1 - z) }); }
      },
      // ベートーヴェンが 打ちこんだ 八分音符（♪）
      p16ja: function (ctx, o, sim, t, i) {
        if (!sim.obsOn(o)) return; var u = t - o.fall, sq = u < 0.18 ? 1 - u / 0.18 : 0; ctx.save(); ctx.scale(1 + 0.4 * sq, 1 - 0.3 * sq);
        ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(-2, -6, 8, 5.6, -0.4, 0, 7); ctx.fill(); ctx.fillRect(4, -34, 3, 28); pen(ctx, [[7, -34], [16, -26], [13, -16]], INK, 2.6, 740 + i);
        ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.ellipse(-4, -8, 3, 1.4, -0.4, 0, 7); ctx.fill(); ctx.restore();
        if (u < 0.4) { ctx.save(); ctx.globalAlpha = 1 - u / 0.4; ctx.strokeStyle = '#7a3a30'; ctx.lineWidth = 1.5; for (var k = 0; k < 5; k++) { var an = -Math.PI + k * 0.78; ctx.beginPath(); ctx.moveTo(Math.cos(an) * 10, Math.sin(an) * 4); ctx.lineTo(Math.cos(an) * 26, Math.sin(an) * 11 - 4); ctx.stroke(); } ctx.restore(); }
      },
      // 二分音符と フェルマータ（のばす）。通せんぼ
      p16jan: function (ctx, o, sim, t, i) {
        if (!sim.obsOn(o)) return; var u = t - o.fall, sq = u < 0.22 ? 1 - u / 0.22 : 0, k; ctx.save(); ctx.scale(1 + 0.5 * sq, 1 - 0.35 * sq);
        var Hd = rotP(ring(-3, -9, 12, 8.4, 20), -0.4, -3, -9); ctx.fillStyle = '#fbf8ee'; path0(ctx, Hd, true); ctx.fill(); pen(ctx, Hd, INK, 3, 750 + i, true); ctx.fillStyle = INK; ctx.fillRect(7, -54, 3.4, 46);
        pen(ctx, ring(0, -60, 13, 11, 14, 3.1416, 6.2832), INK, 2.4, 752 + i); ctx.beginPath(); ctx.arc(0, -62, 2.2, 0, 7); ctx.fill(); ctx.restore();
        if (u < 0.5) { ctx.save(); ctx.globalAlpha = 1 - u / 0.5; ctx.strokeStyle = '#7a3a30'; ctx.lineWidth = 2; for (k = 0; k < 7; k++) { var an = -Math.PI + k * 0.52; ctx.beginPath(); ctx.moveTo(Math.cos(an) * 14, Math.sin(an) * 5); ctx.lineTo(Math.cos(an) * 40, Math.sin(an) * 16 - 6); ctx.stroke(); } ctx.restore(); }
      },
      // 大きな ト音記号（インクの 太い線。下の くるりが 道に ささっている。目が ついていて、旅人を じっと 見る）
      p16clef: function (ctx, o, sim, t, i) {
        var h = o.h, T = sim.T, k, P = [], lk = T.active ? cl((sim.obsX(o) - T.X) / 200, -1, 1) : 0;
        ctx.save(); ctx.fillStyle = 'rgba(40,30,30,0.16)'; ctx.beginPath(); ctx.ellipse(0, 1, 14, 3, 0, 0, 7); ctx.fill(); ctx.restore();
        for (k = 0; k <= 46; k++) { var f = k / 46, a = f * 9.4 - 1.2, r = 3 + 13 * (1 - Math.abs(f - 0.42) * 1.6); P.push([Math.cos(a) * Math.max(3, r) * 0.9, -h * 0.42 - Math.sin(a) * Math.max(3, r) * 0.95 - (f > 0.62 ? (f - 0.62) * h * 1.25 : 0)]); }
        pen(ctx, P, '#1f2340', 3.6, 950 + i); pen(ctx, [[3, -h - 8], [6, -h + 6], [-2, -h * 0.4], [0, -4], [-4, 4]], '#1f2340', 3, 952 + i);
        ctx.save(); ctx.fillStyle = '#1f2340'; ctx.beginPath(); ctx.arc(-5, 5, 4.2, 0, 7); ctx.fill(); ctx.fillStyle = '#fbf8ee'; ctx.beginPath(); ctx.arc(-3, -h * 0.46, 3.2, 0, 7); ctx.arc(5, -h * 0.47, 3.2, 0, 7); ctx.fill(); ctx.fillStyle = '#1c1814'; ctx.beginPath(); ctx.arc(-3 - lk * 1.4, -h * 0.45, 1.5, 0, 7); ctx.arc(5 - lk * 1.4, -h * 0.46, 1.5, 0, 7); ctx.fill(); ctx.restore();
        if (o.past) txt(ctx, T2('ト〜♪', 'G~♪'), 14, -h - 14, 14, { col: '#2f4f9a', halo: 4 }); else if (o.hit) txt(ctx, T2('ひっかかった', 'snagged'), 0, -h - 16, 13, { col: '#c8341f', halo: 4 });
      },
      // 通せんぼの 四分音符（むっとした顔）
      p16big: function (ctx, o, sim, t, i) {
        var h = o.h; ctx.save(); ctx.fillStyle = 'rgba(40,30,30,0.18)'; ctx.beginPath(); ctx.ellipse(0, 1, 22, 4, 0, 0, 7); ctx.fill();
        var Hd = rotP(ring(-4, -12, 17, 12, 22), -0.4, -4, -12); ctx.fillStyle = '#1f2340'; path0(ctx, Hd, true); ctx.fill(); ctx.fillRect(9, -h - 6, 5, h - 6); pen(ctx, [[14, -h - 6], [28, -h + 10], [22, -h + 30]], '#1f2340', 4, 760 + i);
        ctx.fillStyle = '#fbf8ee'; ctx.beginPath(); ctx.arc(-10, -15, 3.4, 0, 7); ctx.arc(1, -17, 3.4, 0, 7); ctx.fill(); ctx.fillStyle = '#1c1814'; ctx.beginPath(); ctx.arc(-11, -14, 1.6, 0, 7); ctx.arc(0, -16, 1.6, 0, 7); ctx.fill();
        ctx.strokeStyle = '#fbf8ee'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-14, -21); ctx.lineTo(-7, -19); ctx.moveTo(4, -22); ctx.lineTo(-2, -20.5); ctx.moveTo(-8, -8); ctx.lineTo(-2, -9); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(-12, -19, 4, 2, -0.4, 0, 7); ctx.fill(); ctx.restore();
      },
      p16metro: function () { }, p16cym: function () { }
    },
    // 旅人より奥: 肖像画（道の上の壁。目が旅人を追う）
    back: function (ctx, sim, SX, clock) {
      var T = sim.T, t = sim.stageT(), v = vs(sim), now = sim.tReal, i;
      for (i = 0; i < PORT.length; i++) {
        var P = PORT[i], x = SX(P.t * SC); if (x < -70 || x > C.W + 70) continue; var id = P.id, y = PY, PS = 0.86, sw = Math.sin(clock * 1.3 + i) * 0.015, out = id === 'beet' && t >= T_UNMEI && t < SLAM[3] + 0.95;
        if (id === 'beet' && t >= SLAM[3] + 0.95) sw += 0.13 * (1 - Math.exp(-(t - SLAM[3] - 0.95) * 3)) + Math.sin((t - SLAM[3]) * 9) * 0.06 * Math.exp(-(t - SLAM[3] - 0.95) * 2);
        if (id === 'beet' && t > T_UNMEI - 1.2 && t < T_UNMEI) sw += Math.sin(clock * 40) * 0.035;
        pen(ctx, [[x - 22, y - 45], [x, y - 58], [x + 22, y - 45]], 'rgba(70,60,50,0.7)', 1.1, 600 + i); ctx.save(); ctx.fillStyle = '#6a5a48'; ctx.beginPath(); ctx.arc(x, y - 58, 2.4, 0, 7); ctx.fill(); ctx.restore();
        ctx.save(); ctx.translate(x, y); ctx.rotate(sw); ctx.translate(-x, -y);
        var fs = portraitSpr(id); if (fs) blit(ctx, fs, x, y, PS); else { ctx.fillStyle = GOLD; ctx.fillRect(x - 36, y - 45, 72, 90); }
        if (out) { ctx.save(); ctx.fillStyle = 'rgba(244,236,214,0.96)'; ctx.fillRect(x - 28, y - 37, 56, 74); ctx.restore(); pen(ctx, [[x - 18, y - 6], [x + 18, y - 9], [x + 19, y + 12], [x - 17, y + 14]], '#3a3448', 1.3, 640, true); txt(ctx, T2('るす', 'OUT'), x, y + 4, 16, { col: '#c8341f', halo: 0, rot: -0.06 }); }
        else { var lx = SX(T.X) - x, ly = (T.y - 30) - (y - 12), ln = Math.hypot(lx, ly) || 1; feat(ctx, id, x, y, PS, moodOf(id, sim, t, now, v), lx / ln, ly / ln, now); }
        txt(ctx, T2(NAME[id][0], NAME[id][1]), x, y + 54, 10, { col: '#3a3030', halo: 0 });
        ctx.restore();
      }
    },
    // 道の上の物と同じ層: 鍵盤・木琴の板・メトロノーム・ころがるシンバル・トライアングル・点がぶつかる物の絵
    line: function (ctx, sim, SX, clock) {
      var pp = sim.pp, v = vs(sim), now = sim.tReal, t = sim.stageT(), T = sim.T, i, k, X;
      // ピアノの鍵盤の階段: 線が その音の高さを通っている所だけ、線の下に 白い鍵が出る（ふむと しずんで 鳴る）
      for (i = 0; i < pp.keys.length; i++) { var ky = pp.keys[i]; if (SX(ky.X1) < -10 || SX(ky.X0) > C.NOW_X + 4) continue; var dn = ky.on && now - (v.keyT[i] || -9) < 0.22 ? 5 : ky.on ? 2 : 0, run0 = null, run1 = null;
        for (X = ky.X0; X <= ky.X1 + 0.1; X += 5) { var gy = sim.g(X); if (gy != null && gy !== Infinity && Math.abs(gy - ky.yk) < 13) { if (run0 == null) run0 = X; run1 = X; } else if (run0 != null && run1 - run0 < 20) run0 = null; else if (run0 != null) break; }
        if (run0 == null || run1 - run0 < 20) continue; var kx0 = SX(run0) + 2, kx1 = SX(run1) - 2, ky0 = ky.yk + 4 + dn, KH = 34;
        ctx.save(); ctx.fillStyle = 'rgba(40,30,30,0.16)'; ctx.fillRect(kx0 + 3, ky0 + 4, kx1 - kx0, KH); ctx.fillStyle = ky.on ? '#efe9dc' : '#fdfbf3'; ctx.fillRect(kx0, ky0, kx1 - kx0, KH); ctx.fillStyle = 'rgba(190,175,150,0.35)'; ctx.fillRect(kx0, ky0 + KH - 7, kx1 - kx0, 7); ctx.restore();
        pen(ctx, [[kx0, ky0], [kx1, ky0], [kx1, ky0 + KH], [kx0, ky0 + KH]], '#2b2a36', 1.3, 800 + i, true);
        if (ky.s !== 4 && ky.s !== 11) { ctx.save(); ctx.fillStyle = '#23253a'; ctx.fillRect(kx1 - 6, ky0, 12, KH * 0.58); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(kx1 - 4, ky0 + 2, 2, KH * 0.45); ctx.restore(); }
        ctx.save(); ctx.fillStyle = rgba(RAIN[ky.s], 0.9); ctx.beginPath(); ctx.arc((kx0 + kx1) / 2 - 4, ky0 + KH - 12, 4.2, 0, 7); ctx.fill(); ctx.restore();
        if (ky.on && now - (v.keyT[i] || -9) < 0.6) { var ka = 1 - (now - v.keyT[i]) / 0.6; txt(ctx, '♪', (kx0 + kx1) / 2, ky0 - 34 - (1 - ka) * 20, 18, { col: RAIN[ky.s], halo: 4, alpha: ka }); } }
      // 木琴の板（ふむと 鳴る。色は 音の高さ。赤い大きな板は バネ）
      for (i = 0; i < pp.xy.length; i++) { var b = pp.xy[i], bx0 = SX(b.X0), bx1 = SX(b.X1); if (bx1 < -10 || bx0 > C.NOW_X + 4) continue; var gq = sim.g((b.X0 + b.X1) / 2); if (gq == null || gq === Infinity) continue; var ag = now - (v.xyT[i] || -9), wob = ag < 0.5 ? Math.sin(ag * 50) * 3 * (1 - ag / 0.5) : 0, bh = b.big ? 14 : 9;
        var Bp = [[bx0 - 4, gq + 2 + wob], [bx1 + 4, gq + 2 - wob], [bx1 + 2, gq + 2 + bh - wob], [bx0 - 2, gq + 2 + bh + wob]]; ctx.save(); ctx.fillStyle = b.big ? '#e0524a' : RAIN[b.s]; path0(ctx, Bp, true); ctx.fill(); ctx.restore(); pen(ctx, Bp, '#5a3a22', 1.4, 820 + i, true);
        ctx.save(); ctx.fillStyle = '#3a2a20'; ctx.beginPath(); ctx.arc(bx0 + 3, gq + 2 + bh / 2, 1.6, 0, 7); ctx.arc(bx1 - 3, gq + 2 + bh / 2, 1.6, 0, 7); ctx.fill(); ctx.restore();
        if (b.big) { pen(ctx, [[bx0, gq + 2 + bh], [bx0 + 4, gq + 26], [bx0 - 2, gq + 30], [bx0 + 6, gq + 36]], '#7d808a', 1.6, 830); pen(ctx, [[bx1, gq + 2 + bh], [bx1 - 4, gq + 26], [bx1 + 2, gq + 30], [bx1 - 6, gq + 36]], '#7d808a', 1.6, 831); if (!b.used) txt(ctx, T2('ポーン', 'BOING'), (bx0 + bx1) / 2, gq + 48, 13, { col: '#c8341f', halo: 4 }); } }
      // トライアングル（上から ひもで。二回ドクンで とどく）
      for (i = 0; i < pp.tris.length; i++) { var tr = pp.tris[i], tx = SX(tr.X); if (tx < -40 || tx > C.W + 40) continue; var ty = tr.y != null ? tr.y : (sim.g(tr.X) != null && sim.g(tr.X) !== Infinity ? sim.g(tr.X) - tr.dy : TRI[i][1] + 100), ag2 = now - v.triT[i], sw = ag2 < 1.4 ? Math.sin(ag2 * 16) * 0.25 * (1 - ag2 / 1.4) : Math.sin(clock * 1.7 + i) * 0.05;
        ctx.save(); ctx.translate(tx, 0); ctx.rotate(sw); pen(ctx, [[0, 0], [0, ty - 18]], 'rgba(70,60,50,0.6)', 1, 860 + i); var Tp = [[-1, ty - 18], [-16, ty + 10], [16, ty + 10], [3, ty - 15]]; pen(ctx, Tp, '#80838e', 2.6, 862 + i); pen(ctx, Tp.map(function (q) { return [q[0] - 1, q[1] - 1]; }), '#ffffff', 0.9, 864 + i); ctx.restore();
        if (ag2 < 1.2) { ctx.save(); ctx.globalAlpha = 1 - ag2 / 1.2; ctx.strokeStyle = '#f2c84b'; ctx.lineWidth = 2; for (k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(tx, ty, 14 + k * 9 + ag2 * 40, 0, 7); ctx.stroke(); } ctx.restore(); txt(ctx, T2('チーン♪', 'TING♪'), tx + 22, ty - 24 - ag2 * 16, 17, { col: '#c8341f', halo: 5, alpha: 1 - ag2 / 1.2 }); } }
      // さかさまのメトロノーム（おもりは 旅人の 歩みに 合わせて 頭の上で ゆれる。真上で まん中）
      var pxp = SX(PEND_T * SC); if (pxp > -200 && pxp < C.W + 200) { var gqm = sim.g(PEND_T * SC); if (gqm == null || gqm === Infinity) gqm = MEL[32].y + C.BODY; var PLc = Math.max(40, gqm - M_ALT - PB - PIV_Y), th = pendTh(sim), bxs = pxp + PLc * Math.sin(th), bys = PIV_Y + PLc * Math.cos(th); ctx.save();
        ctx.globalAlpha = 0.25; pen(ctx, ring(pxp, PIV_Y, PLc, PLc, 18, 1.5708 - PTH, 1.5708 + PTH), '#2f4f9a', 1.2, 870); ctx.globalAlpha = 1; ctx.restore();
        pen(ctx, [[pxp, PIV_Y], [bxs, bys]], '#7d808a', 2.4, 871); var ms = metroSpr(); if (ms) blit(ctx, ms, pxp, PIV_Y, 1); else { ctx.fillStyle = '#9a6a44'; ctx.fillRect(pxp - 30, PIV_Y - 60, 60, 80); }
        var Wt = rotP([[bxs - 15, bys - 13], [bxs + 15, bys - 13], [bxs + 11, bys + 14], [bxs - 11, bys + 14]], -th, bxs, bys); ctx.save(); ctx.fillStyle = '#d9b44a'; path0(ctx, Wt, true); ctx.fill(); ctx.restore(); pen(ctx, Wt, '#6a4a1a', 1.6, 872, true);
        ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(bxs - 8, bys - 9, 4, 14); ctx.restore();
        var spd = Math.abs(th) < PTH * 0.45; if (spd && T.active && Math.abs(T.X - PEND_T * SC) < 500) { var dirm = Math.cos(Math.PI * (PEND_T * SC - T.X) / M_SW) >= 0 ? 1 : -1; ctx.save(); ctx.globalAlpha = 0.5; pen(ctx, [[bxs + 24 * dirm, bys - 8], [bxs + 42 * dirm, bys - 10]], '#3a3448', 1.4, 873); ctx.restore(); }
        // 頭の上の 高さの しるし（ここを くぐる）
        ctx.save(); ctx.globalAlpha = 0.35; ctx.setLineDash([3, 5]); ctx.strokeStyle = '#2f5fae'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(pxp - 30, gqm - M_ALT + 2); ctx.lineTo(pxp + 30, gqm - M_ALT + 2); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
        var tk = now - (v.tickT || -9); if (tk < 0.3) txt(ctx, (v.tickN || 0) % 2 ? T2('タッ', 'tock') : T2('チッ', 'tick'), pxp + 40, PIV_Y + 30, 15, { col: '#3a3448', halo: 4, alpha: 1 - tk / 0.3 }); }
      // シンバル（片方）: 線の上に 立って ゆれる → 旅人が 近づくと ころがって来る → たおれて ジャワワ… → 跳びこすと 正体（なべのふた）
      for (i = 0; i < sim.obs.length; i++) { var o = sim.obs[i]; if (o.kind !== 'p16cym' || !sim.obsOn(o)) continue; var cd = o.data, oX = sim.obsX(o), cx = SX(oX), gyc; if (cx < -60 || cx > C.W + 60) continue;
        gyc = sim.g(oX); if (gyc == null || gyc === Infinity) gyc = sim.trailAt(oX); if (gyc == null) continue; var cs = cymSpr();
        ctx.save(); ctx.fillStyle = 'rgba(40,30,30,0.18)'; ctx.beginPath(); ctx.ellipse(cx, gyc + 1, 18, 3, 0, 0, 7); ctx.fill(); ctx.restore();
        if (cd.st < 2) { var rr = cd.st === 1 ? (cd.X0 - oX) / 19 : Math.sin(clock * 6) * 0.12;
          ctx.save(); ctx.translate(cx, gyc - 20); ctx.rotate(cd.st === 0 ? Math.sin(clock * 4.4) * 0.07 : 0); if (cs) blit(ctx, cs, 0, 0, 0.56, -rr); ctx.restore();
          if (cd.st === 1) { pen(ctx, [[cx + 22, gyc - 30], [cx + 36, gyc - 32]], 'rgba(60,60,80,0.5)', 1.2, 880); pen(ctx, [[cx + 22, gyc - 14], [cx + 40, gyc - 14]], 'rgba(60,60,80,0.5)', 1.2, 881); txt(ctx, T2('ゴロゴロ', 'rumble'), cx, gyc - 50, 13, { col: '#3a3448', halo: 4, rot: -0.06 }); } continue; }
        var ag = now - (v.cymFlatT == null ? now : v.cymFlatT);
        if (!(o.past || o.hit)) { var wv = Math.abs(Math.sin(ag * 13)) * (0.25 + 0.3 * Math.exp(-ag * 0.4)); ctx.save(); ctx.translate(cx, gyc - 14); ctx.scale(1, 0.4 + wv); if (cs) blit(ctx, cs, 0, 0, 0.6, ag * 3); ctx.restore(); txt(ctx, T2('ジャワワワ…', 'wobble-wobble…'), cx + 6, gyc - 44, 13, { col: '#b8862a', halo: 4, rot: -0.05 }); continue; }
        if (v.cymStop == null) v.cymStop = { t: now }; var fa = Math.min(1, (now - v.cymStop.t) / 0.4), ls = lidSpr();
        ctx.save(); ctx.translate(cx, gyc - 4 - 10 * (1 - fa)); ctx.scale(1, 1 - 0.78 * fa); if (ls) blit(ctx, ls, 0, -10 * (1 - fa), 0.6, 0); ctx.restore(); if (fa >= 1) { ctx.save(); ctx.fillStyle = '#2a2424'; ctx.beginPath(); ctx.ellipse(cx, gyc - 12, 5, 3.4, 0, 0, 7); ctx.fill(); ctx.fillRect(cx - 1.6, gyc - 12, 3.2, 6); ctx.restore(); }
        if (now - v.cymStop.t < 2.6) txt(ctx, T2('なべの ふた!?', 'A POT LID?!'), cx, gyc - 40, 16, { col: '#c8341f', halo: 5 }); }
      // 鍵盤のバネ: 波の下から バネが はねる（ポーン！）
      var sa = now - v.sprT; if (sa < 0.7) { var spx = SX(v.sprX), gsp = sim.trailAt(v.sprX); if (gsp != null) { var ext = sa < 0.12 ? sa / 0.12 : Math.max(0, 1 - (sa - 0.12) / 0.5), coil = []; for (k = 0; k <= 8; k++) coil.push([spx + (k % 2 ? 7 : -7), gsp + 4 - k * (2 + 4 * ext)]);
          pen(ctx, coil, '#7d808a', 2, 885); txt(ctx, T2('ポーン！', 'BOING!'), spx + 18, gsp - 46 - sa * 30, 18, { col: '#c8341f', halo: 6, alpha: 1 - sa / 0.7, rot: -0.08 }); } }
      // 全休符の あな（音がない所は、道もない）: 切れ目の上に、線からぶらさがる 黒い長方形
      for (i = 0; i < sim.gaps.length; i++) { var gp = sim.gaps[i], ga = SX(gp.X0), gb = SX(gp.X1); if (gb < -40 || ga > C.NOW_X + 40) continue; var ge = sim.g(gp.X0 - 6); if (ge == null || ge === Infinity) continue; var gm = (ga + gb) / 2, gl = ge - 6;
        ctx.save(); ctx.setLineDash([5, 6]); ctx.strokeStyle = 'rgba(35,37,58,0.55)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(ga, gl); ctx.lineTo(gb, gl); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
        var bob2 = Math.sin(clock * 2.4) * 2; ctx.save(); ctx.fillStyle = '#1f2340'; ctx.fillRect(gm - 20, gl + bob2, 40, 17); ctx.restore(); pen(ctx, [[gm - 20, gl + bob2], [gm + 20, gl + bob2], [gm + 20, gl + 17 + bob2], [gm - 20, gl + 17 + bob2]], '#11131f', 1.2, 850, true);
        ctx.save(); ctx.strokeStyle = '#fbf8ee'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(gm - 8, gl + 8 + bob2, 3, 0.2, 2.9); ctx.arc(gm + 8, gl + 8 + bob2, 3, 0.2, 2.9); ctx.stroke(); ctx.restore();
        txt(ctx, T2('全休符', 'whole rest'), gm, gl + 34, 13, { col: '#3a3448', halo: 4 }); var zq = (clock * 0.7) % 1; txt(ctx, 'z', gm + 26 + zq * 10, gl - 6 - zq * 16, 11 + zq * 5, { col: '#2f4f9a', halo: 3, alpha: 1 - zq }); }
      // 点がぶつかる物: 不協和音の かたまり（♯♭ と 黒い玉が ぎゅうぎゅう）・たて笛の 音の帯
      for (i = 0; i < sim.haz.length; i++) { var hz = sim.haz[i]; if (hz.kind !== 'p16w' && hz.kind !== 'p16sq') continue; var ha = SX(hz.X0), hb = SX(hz.X1); if (hb < -40 || ha > C.W + 40) continue; var hcx = (ha + hb) / 2, hcy = hz.y0, past = hz.X1 < sim.penX(), al = past ? (hz.kind === 'p16sq' ? 0.5 * cl(1 - (sim.penX() - hz.X1) / 110, 0, 1) : 0.45) : 1; if (al <= 0.01) continue;
        ctx.save(); ctx.globalAlpha = al;
        if (hz.kind === 'p16w') { var shk = past ? 0 : Math.sin(clock * 30 + i) * 1.4;
          for (k = 0; k < 4; k++) { var nx = hcx - 9 + (k % 2) * 13 + shk, ny = hcy - 15 + k * 9; ctx.fillStyle = '#1f2340'; ctx.beginPath(); ctx.ellipse(nx, ny, 7, 5, -0.4, 0, 7); ctx.fill(); }
          ctx.fillStyle = '#1f2340'; ctx.fillRect(hcx + 10 + shk, hcy - 40, 2.4, 40); pen(ctx, [[hcx - 22, hcy - 24], [hcx - 22, hcy - 4]], '#1f2340', 1.4, 890 + i); pen(ctx, [[hcx - 26, hcy - 18], [hcx - 18, hcy - 20]], '#1f2340', 2, 891 + i); pen(ctx, [[hcx - 26, hcy - 10], [hcx - 18, hcy - 12]], '#1f2340', 2, 892 + i);
          pen(ctx, [[hcx + 18, hcy + 4], [hcx + 18, hcy + 22]], '#1f2340', 1.4, 893 + i); pen(ctx, ring(hcx + 21, hcy + 18, 3.6, 3.6, 8, 3.6, 8.2), '#1f2340', 1.6, 894 + i);
          pen(ctx, ring(hcx, hcy - 4, 36, 31, 24, -2.2, 4.4), 'rgba(207,58,58,0.85)', 2.2, 895 + i); if (!past) { pen(ctx, [[hcx - 40, hcy - 36], [hcx - 48, hcy - 44]], RED, 1.6, 896 + i); pen(ctx, [[hcx + 38, hcy - 36], [hcx + 47, hcy - 45]], RED, 1.6, 897 + i); } }
        else { var ph = clock * 18 + i * 2; ctx.strokeStyle = 'rgba(220,70,40,0.9)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; for (k = 0; k < 3; k++) { var yy = hcy - 12 + k * 12; ctx.beginPath(); for (X = ha - 10; X <= hb + 10; X += 6) ctx.lineTo(X, yy + Math.sin(X * 0.4 + ph + k) * 6 * (k === 1 ? 1.3 : 1)); ctx.stroke(); }
          if (i % 3 === 1) txt(ctx, T2('ピーッ', 'SQUEE'), hcx, hcy - 34, 16, { col: '#c8341f', halo: 5, rot: -0.08 }); }
        ctx.restore(); }
    },
    // 旅人より手前: 指揮棒・たて笛・ベートーヴェン・シンバル・ブラボー
    front: function (ctx, sim, SX, clock) {
      var t = sim.stageT(), now = sim.tReal, v = vs(sim), pp = sim.pp, en = K.lang === 'en', i, k, u;
      // --- 指揮棒（先生の手）。1.6 秒に 入ってきて コンコン、そのあとは 4 拍子 ---
      var hx = 924, hy = 150, tip, inK = sm((t - 0.3) / 0.9), shake = (t > SQ0 - 0.3 && t < SQ1 + 0.2) || (t > SLAM[0] - 0.2 && t < SLAM[3] + 0.3) ? Math.sin(clock * 47) * 3 : 0;
      if (inK > 0) { var bx = 790, by = 152;
        if (t < 3.2) { var tp = t - T_BATON; tip = tp < 0 ? [0, -30 + 30 * sm((t - 0.6) / 0.9)] : tp < 0.8 ? [0, 70 * Math.abs(Math.sin(tp / 0.4 * Math.PI * 0.5 + 0.0)) * (Math.floor(tp / 0.4) % 2 ? 1 : 1)] : [0, -34 + 22 * sm((t - 2.45) / 0.75)];
          if (tp >= 0 && tp < 0.8) { var tq = tp % 0.4; tip = [0, 74 * (tq < 0.12 ? tq / 0.12 : 1 - (tq - 0.12) / 0.28)]; } }
        else tip = batonTip(t);
        var tx = bx + tip[0] + shake, ty = by + tip[1], ox = (1 - inK) * 300, ang = Math.atan2(ty - hy, tx - hx - ox) + Math.PI, len = Math.hypot(tx - hx - ox, ty - hy);
        ctx.save(); ctx.translate(hx + ox, hy); ctx.rotate(ang); var St = [[-14, -2.6], [-len, -0.7], [-len, 0.7], [-14, 2.6]]; ctx.fillStyle = '#fdfbf4'; path0(ctx, St, true); ctx.fill(); pen(ctx, St, '#3a3448', 1.1, 901, true);
        var hs = handSpr(); if (hs) blit(ctx, hs, 0, 0, 1); else { ctx.fillStyle = SKIN; ctx.fillRect(-4, -10, 36, 20); } ctx.restore();
        // 拍の点（打点）: 小さな はね。1 拍目は 大きく
        if (t >= 3.2) { var bf = tip[3], bk2 = tip[2]; if (bf < 0.16) { var a9 = 1 - bf / 0.16, big = ((bk2 % 4) + 4) % 4 === 0; ctx.save(); ctx.globalAlpha = a9 * 0.85; ctx.strokeStyle = big ? '#c8341f' : '#2f4f9a'; ctx.lineWidth = big ? 2.2 : 1.4; for (k = 0; k < 3; k++) { var an = -0.9 + k * 0.9; ctx.beginPath(); ctx.moveTo(tx + Math.cos(an - 1.57) * 8, ty + Math.sin(an - 1.57) * 8); ctx.lineTo(tx + Math.cos(an - 1.57) * (big ? 20 : 14), ty + Math.sin(an - 1.57) * (big ? 20 : 14)); ctx.stroke(); } ctx.restore(); } }
        else if (t > T_BATON && t < T_BATON + 0.9) { var tq2 = (t - T_BATON) % 0.4; if (tq2 > 0.1 && tq2 < 0.32) txt(ctx, T2('コン', 'tap'), tx - 24, ty + 18, 16, { col: '#3a3448', halo: 5, rot: -0.1 }); }
        if (t > 0.6 && t < 3.4) txt(ctx, T2('先生の 指揮棒', 'teacher\'s baton'), 868, 214, 13, { col: '#3a3448', halo: 5, alpha: sm((t - 0.6) / 0.4) * (1 - sm((t - 3.0) / 0.4)) });
        // ぴったり
        var pf = now - v.perfT; if (pf < 0.7) { ctx.save(); ctx.globalAlpha = 1 - pf / 0.7; ctx.strokeStyle = '#f2c84b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(tx, ty, 10 + pf * 50, 0, 7); ctx.stroke(); ctx.restore(); txt(ctx, T2('ぴったり！', 'ON THE BEAT!'), tx - 10, ty + 34 + pf * 10, en ? 16 : 18, { col: '#c8341f', halo: 6, alpha: 1 - pf / 0.7, rot: -0.05 }); }
        if (pp.perfN > 0) txt(ctx, '♪×' + pp.perfN, 904, 194, 15, { col: '#b8862a', halo: 5 }); }
      // --- たて笛「ピーーーッ！」（右上から ななめに。名札は ナギ） ---
      if (t > T_SQ - 1.0 && t < SQ1 + 1.0) { var inR = sm((t - (T_SQ - 1.0)) / 0.8), outR = sm((t - (SQ1 + 0.3)) / 0.7), rs = recSpr(), vib = t > T_SQ && t < SQ1 ? Math.sin(clock * 60) * 2.2 : 0;
        var rx = 1060 - 180 * inR + 260 * outR, ry = 70 - 30 * inR - 120 * outR + vib, ra = 2.62 + 0.25 * outR;
        if (rs) { ctx.save(); ctx.translate(rx, ry); ctx.rotate(ra); blit(ctx, rs, 0, 0, 1); ctx.restore(); }
        ctx.save(); ctx.translate(rx, ry); ctx.rotate(ra); ctx.translate(94, 23); ctx.rotate(-ra); txt(ctx, T2('ナギ', 'NAGI'), 0, 0, 12, { col: '#2a2622', halo: 0 }); ctx.restore();
        var bellX = rx + Math.cos(ra) * 330, bellY = ry + Math.sin(ra) * 330;
        if (t > T_SQ && t < SQ1 + 0.1) { for (k = 0; k < 5; k++) { var ph2 = ((t - T_SQ) * 2.2 + k / 5) % 1, rr2 = 20 + ph2 * 260; ctx.save(); ctx.globalAlpha = 0.7 * (1 - ph2); ctx.strokeStyle = k % 2 ? '#e0603a' : '#f2c84b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(bellX, bellY, rr2, Math.PI * 0.78, Math.PI * 1.22); ctx.stroke(); ctx.restore(); }
          for (k = 0; k < 8; k++) pen(ctx, [[bellX - 10, bellY], [bellX - 50 - 30 * H(k, 1, 77), bellY + (k - 3.5) * 14]], 'rgba(207,58,58,0.55)', 1.4, 910 + k); }
        if (outR > 0.2 && outR < 1) txt(ctx, T2('しゅん……', 'droop…'), rx - 120, ry + 60, 15, { col: '#3a3448', halo: 5, alpha: 1 - outR }); }
      // --- ベートーヴェン「ジャジャジャジャーン！」 ---
      if (t >= T_UNMEI - 0.05 && t < SLAM[3] + 1.0) { var fxp = SX(PORT[3].t * SC), fyp = PY, bs = bustSpr('beet'), ph3, sc3, cx3, cy3;
        if (t < T_UNMEI + 0.35) { ph3 = sm((t - T_UNMEI) / 0.35); sc3 = 0.5 + 1.25 * ph3; cx3 = fxp + (790 - fxp) * ph3; cy3 = fyp + (150 - fyp) * ph3; }
        else if (t < SLAM[3] + 0.45) { sc3 = 1.75; cx3 = 790 + Math.sin(clock * 5) * 6; cy3 = 150 + Math.sin(clock * 7) * 4; }
        else { ph3 = sm((t - SLAM[3] - 0.45) / 0.5); sc3 = 1.75 - 1.25 * ph3; cx3 = 790 + (fxp - 790) * ph3; cy3 = 150 + (fyp - 150) * ph3; }
        // こぶし（拍の打ちこみ）
        var lastS = -1; for (k = 0; k < 4; k++) if (t >= SLAM[k] - 0.06) lastS = k; var fistX = 700, fistY = sim.dotY - 14, reach = 0;
        if (lastS >= 0) { var us = t - SLAM[lastS]; reach = us < 0 ? 1 + us / 0.06 : us < 0.1 ? 1 : Math.max(0, 1 - (us - 0.1) / 0.18); }
        if (t > SLAM[0] - 0.06 && t < SLAM[2] + 0.12) { var ub = ((t - SLAM[0] + 0.06) % 0.15) / 0.15; reach = 0.86 + 0.14 * Math.abs(Math.cos(ub * Math.PI)); } // ジャ・ジャ・ジャは こぶしを 道の近くで 小きざみに
        else if (t > SLAM[3] - 0.3 && t < SLAM[3] - 0.06) reach = 0.1 * (1 - (t - SLAM[3] + 0.3) / 0.24); // 大きく ふりかぶって ジャーン
        if (t > SLAM[0] - 0.35 && t < SLAM[3] + 0.4) { var shX = cx3 - 40 * sc3 / 1.75, shY = cy3 + 30 * sc3 / 1.75, fx2 = shX + (fistX - shX) * (0.35 + 0.65 * reach), fy2 = shY + (fistY - shY) * (0.35 + 0.65 * reach), aw = 13, an2 = Math.atan2(fy2 - shY, fx2 - shX), nx2 = -Math.sin(an2) * aw, ny2 = Math.cos(an2) * aw;
          var ex2 = fx2 - Math.cos(an2) * 20, ey2 = fy2 - Math.sin(an2) * 20, Arm = [[shX + nx2 * 1.25, shY + ny2 * 1.25], [ex2 + nx2 * 0.75, ey2 + ny2 * 0.75], [ex2 - nx2 * 0.75, ey2 - ny2 * 0.75], [shX - nx2 * 1.25, shY - ny2 * 1.25]];
          ctx.save(); ctx.fillStyle = '#2c2c38'; path0(ctx, Arm, true); ctx.fill(); ctx.strokeStyle = 'rgba(120,120,140,0.5)'; ctx.lineWidth = 1; for (k = 1; k < 5; k++) { var fk = k / 5; ctx.beginPath(); ctx.moveTo(shX + (ex2 - shX) * fk + nx2 * 0.5, shY + (ey2 - shY) * fk + ny2 * 0.5); ctx.lineTo(shX + (ex2 - shX) * (fk + 0.06) - nx2 * 0.6, shY + (ey2 - shY) * (fk + 0.06) - ny2 * 0.6); ctx.stroke(); } ctx.restore(); pen(ctx, Arm, '#14141c', 1.6, 920, true);
          var Cf2 = [[ex2 + nx2 * 0.85, ey2 + ny2 * 0.85], [ex2 + nx2 * 0.85 + Math.cos(an2) * 9, ey2 + ny2 * 0.85 + Math.sin(an2) * 9], [ex2 - nx2 * 0.85 + Math.cos(an2) * 9, ey2 - ny2 * 0.85 + Math.sin(an2) * 9], [ex2 - nx2 * 0.85, ey2 - ny2 * 0.85]]; ctx.save(); ctx.fillStyle = '#f6f2e6'; path0(ctx, Cf2, true); ctx.fill(); ctx.restore(); pen(ctx, Cf2, '#3a3448', 1.1, 919, true);
          var Fs = ring(fx2, fy2, 15, 13, 14); ctx.save(); ctx.fillStyle = '#e6c29f'; path0(ctx, Fs, true); ctx.fill(); ctx.restore(); pen(ctx, Fs, '#5a3a2a', 1.6, 921, true); for (k = 0; k < 3; k++) pen(ctx, [[fx2 - 8 + k * 6, fy2 + 4], [fx2 - 6 + k * 6, fy2 + 11]], '#5a3a2a', 1.1, 922 + k);
          if (reach > 0.95 && lastS >= 0) { var big2 = lastS === 3; ctx.save(); ctx.strokeStyle = '#c8341f'; ctx.lineWidth = big2 ? 3 : 2; for (k = 0; k < (big2 ? 10 : 6); k++) { var an3 = k / (big2 ? 10 : 6) * 6.283; ctx.beginPath(); ctx.moveTo(fx2 + Math.cos(an3) * 20, fy2 + 6 + Math.sin(an3) * 10); ctx.lineTo(fx2 + Math.cos(an3) * (big2 ? 60 : 38), fy2 + 6 + Math.sin(an3) * (big2 ? 26 : 18)); ctx.stroke(); } ctx.restore(); } }
        if (bs) blit(ctx, bs, cx3, cy3, sc3 / 1.2, Math.sin(clock * 6) * 0.04); var mood3 = t < SLAM[3] + 0.45 ? 'angry' : 'idle'; feat(ctx, 'beet', cx3, cy3, sc3 / 1.2 * 1.0, mood3, -0.6, 0.8, now);
        for (k = 0; k < 4; k++) { u = t - SLAM[k]; if (u >= 0 && u < 0.6) txt(ctx, k < 3 ? T2('ジャ！', 'DA!') : T2('ジャーーン！', 'DUMMM!'), 640 - k * 6 + (k < 3 ? k * 40 : 60), 228 - (k < 3 ? 0 : 20) - u * 30, k < 3 ? 26 : 40, { col: '#c8341f', halo: 8, alpha: 1 - u / 0.6, rot: -0.08 + k * 0.05 }); }
        if (t > SLAM[3] + 0.45) txt(ctx, T2('フン', 'Hmph.'), cx3 + 40, cy3 - 50, 18, { col: '#3a3448', halo: 5, alpha: 1 - sm((t - SLAM[3] - 0.7) / 0.3) }); }
      // --- シンバル「ジャーーン！」: 左右から来て、点の上で 打ち合わせる ---
      if (t > T_CYM - 0.9 && t < T_CYM + 1.05) { var cyY = sim.dotY - 74, cs2 = cymSpr(), u4 = t - T_CYM;
        if (u4 < 0) { var f4 = sm((u4 + 0.9) / 0.9); [-1, 1].forEach(function (s) { var cxx = 700 + s * (460 - 440 * f4); ctx.save(); ctx.translate(cxx, cyY - 120 * (1 - f4)); ctx.scale(0.3, 1); if (cs2) blit(ctx, cs2, 0, 0, 1.2); ctx.restore(); pen(ctx, [[cxx + s * 14, cyY - 120 * (1 - f4)], [cxx + s * 34, cyY - 120 * (1 - f4) - 6]], '#7a4a2a', 3, 930 + s); }); }
        else { var fl = 1 - Math.min(1, u4 / 0.3); if (u4 < 0.12) { ctx.save(); ctx.globalAlpha = 0.5 * (1 - u4 / 0.12); ctx.fillStyle = '#fff6d0'; ctx.fillRect(0, 0, C.W, C.H); ctx.restore(); }
          for (k = 0; k < 4; k++) { ctx.save(); ctx.globalAlpha = 0.8 * (1 - Math.min(1, u4 / 0.9)); ctx.strokeStyle = k % 2 ? '#f2c84b' : '#e0603a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(700, cyY, 30 + u4 * 300 + k * 26, 0, 7); ctx.stroke(); ctx.restore(); }
          var up9 = Math.min(1, u4 / 1.0), lx9 = SX(CYM_X0), lg9 = sim.g(CYM_X0); if (lg9 == null || lg9 === Infinity) lg9 = sim.dotY; var sc9 = 1.2 - 0.53 * up9; // 先へ はね上がって、線が来た所に 落ちる（そこで 道の上の物になる）
          if (up9 < 1) { ctx.save(); ctx.translate(720 + (lx9 - 720) * up9, cyY + (lg9 - 20 - cyY) * up9 - 230 * Math.sin(Math.PI * up9)); ctx.rotate(up9 * 9); ctx.scale(0.4 + 0.6 * Math.abs(Math.cos(up9 * 7)), 1); if (cs2) blit(ctx, cs2, 0, 0, sc9); ctx.restore(); }
          if (u4 < 0.05) { ctx.save(); ctx.translate(690, cyY); ctx.scale(0.3, 1); if (cs2) blit(ctx, cs2, 0, 0, 1.2); ctx.restore(); }
          for (k = 0; k < 6; k++) pen(ctx, [[700 + Math.cos(k) * 40, cyY + Math.sin(k) * 30], [700 + Math.cos(k) * (60 + 50 * fl), cyY + Math.sin(k) * (40 + 40 * fl)]], 'rgba(200,140,40,0.7)', 2, 940 + k); } }
      // --- ブラボー: 肖像画の みんなが 上から のぞいて、歌う ---
      if (t >= T_BRAVO) { u = t - T_BRAVO; var dn9 = sm(u / 0.6); for (i = 0; i < PORT.length; i++) { var id9 = PORT[i].id, px9 = 250 + i * 140, py9 = -70 + 150 * dn9 + Math.sin(clock * 6 + i) * 4, fs9 = portraitSpr(id9);
          ctx.save(); ctx.translate(px9, py9); ctx.rotate(Math.sin(clock * 3 + i) * 0.06); if (fs9) blit(ctx, fs9, 0, 0, 0.8); feat(ctx, id9, 0, 0, 0.8, 'sing', 0, 0.5, now); txt(ctx, T2(NAME[id9][0], NAME[id9][1]), 0, 50, 10, { col: '#3a3030', halo: 0 }); ctx.restore();
          var nq = (clock * 0.9 + i * 0.27) % 1; txt(ctx, i % 2 ? '♪' : '♫', px9 + 34 + nq * 20, py9 - 30 - nq * 40, 18, { col: ['#e0524a', '#55a8d6', '#6db35a', '#b8862a'][i], halo: 3, alpha: 1 - nq }); }
        if (u > 0.4) txt(ctx, T2('ブラボー！', 'BRAVO!'), 480, 210, en ? 34 : 38, { col: '#c8341f', halo: 9, rot: -0.05, alpha: sm((u - 0.4) / 0.3) }); }
    },
    onEvent: function (e, sim, S) {
      var v = vs(sim), now = sim.tReal, A = K.audio, au = A && A.ctx ? A : null, mv = K.moves && K.moves.say ? K.moves : null, s;
      try {
        switch (e.type) {
          case 'beat': { var abp = A && A.beatPhase ? A.beatPhase() : -1, bp = abp; if (bp < 0) { var bb = beatAt(sim.stageT()); bp = bb - Math.floor(bb); } if (sim.stageT() > 3 && (bp < 0.12 || bp > 0.88)) { sim.pp.perfN = (sim.pp.perfN || 0) + 1; v.perfT = now; if (S && S.burst) S.burst(e.X, e.y - 30, 5, { col: '#f2c84b', kind: 'pstar', sp: 0.6, g: -20, life: 0.8, r: 0.8 });
              if (abp < 0) { sim.light = Math.min(1, sim.light + 0.06); if (mv) mv.say(sim, T2('♪ ぴったり', '♪ on the beat')); } } break; } // 曲が鳴っていない時は、ch2fx の rhythm のかわりに 息を ととのえる
          case 'p16key': for (s = 0; s < sim.pp.keys.length; s++) if (sim.pp.keys[s].j === e.a.j) v.keyT[s] = now; if (au) au.p('piano', 50 + e.a.s, 0, 0.32, 1.4); break;
          case 'p16xy': v.xyT[e.a.i] = now; if (au) { if (e.a.big) { [0, 4, 7].forEach(function (d, q) { au.p('xylo', 74 + d, q * 0.045, 0.3, 0.8); }); } else au.p('xylo', 74 + e.a.s, 0, 0.42, 0.9); } if (mv && !e.a.big) mv.say(sim, T2('ポン♪', 'pong♪')); break;
          case 'p16spring': v.sprT = now; v.sprX = e.X; v.sprK = e.a.k; if (au) { [0, 4, 7, 12].forEach(function (d, q) { au.p(e.a.k === 2 ? 'xylo' : 'piano', (e.a.k === 2 ? 74 : 62) + d, q * 0.05, 0.32, 0.9); }); au.sx('swish', { v: 0.3, rate: 1.3 }); } if (mv) mv.say(sim, T2('ポーーン！', 'BOOOING!')); if (S) { S.shake = Math.max(S.shake || 0, 0.12); if (S.burst) S.burst(e.X, e.y, 8, { col: '#f2c84b', kind: 'pstar', sp: 0.8, g: 40, life: 0.8, r: 0.8 }); } break;
          case 'p16roll': if (au) au.sx('whooshS', { v: 0.25, rate: 0.7 }); break;
          case 'p16flat': v.cymFlatT = now; if (au) { au.hit('cym', 0, 0.22, 1.4); au.hit('cym', 0.18, 0.14, 1.6); au.hit('cym', 0.32, 0.09, 1.8); } break;
          case 'p16clap': v.clapT[e.a.k] = now; if (au) { au.hit('wood', 0, 0.34, 1.35); au.hit('hyoshi', 0.005, 0.18, 1.2); } if (mv && e.a.miss) mv.say(sim, T2('からぶり！', 'Missed me!')); break;
          case 'p16tick': v.tickT = now; v.tickN = (v.tickN || 0) + 1; if (au) au.hit(v.tickN % 2 ? 'tock' : 'tick', 0, 0.28); break;
          case 'p16tri': v.triT[e.a.i] = now; if (au) { au.hit('tri', 0, 0.5); au.p('glock', 98, 0.02, 0.18, 1.6); } if (mv) mv.say(sim, T2('チーン♪', 'TING♪')); if (S && S.burst) S.burst(e.X, e.y, 8, { col: '#f2c84b', kind: 'pstar', sp: 0.8, g: 30, life: 1, r: 0.9 }); break;
          case 'p16slam': v.slamT[e.a.k] = now; if (S) { S.shake = Math.max(S.shake || 0, e.a.k === 3 ? 0.5 : 0.22); if (e.a.k === 3) S.punch = Math.max(S.punch || 0, 2); if (S.burst) S.burst(e.X, e.y, e.a.k === 3 ? 14 : 6, { col: '#2a2440', kind: 'ink', sp: 1, g: 200, life: 0.7, r: 1 }); }
            if (au) { if (e.a.k < 3) { au.p('piano', 55, 0, 0.5, 0.3); au.p('piano', 67, 0, 0.4, 0.3); au.p('strings', 67, 0, 0.3, 0.25); au.hit('taiko', 0, 0.35); } else { au.p('piano', 51, 0, 0.6, 2.4); au.p('piano', 63, 0, 0.5, 2.4); au.p('strings', 63, 0, 0.4, 1.8); au.p('lowstr', 39, 0, 0.5, 2); au.p('timp', 39, 0, 0.6, 2); au.sx('thudL', { v: 0.5, rate: 0.8 }); } } break;
          case 'baton': if (au) { au.hit('rim', 0, 0.36); au.hit('rim', 0.4, 0.36); } break;
          case 'squeak': if (au) { au.p('recorder', 98, 0, 0.42, 0.9); au.p('recorder', 99, 0.02, 0.2, 0.9); au.sx('squeak', { v: 0.5, rate: 1.4 }); } break;
          case 'p16talk': if (mv) mv.say(sim, T2(TALK[e.a.k][0], TALK[e.a.k][1])); break;
          case 'unmei': if (au) { au.p('timp', 43, 0, 0.5, 1.2); au.sx('whooshL', { v: 0.4, rate: 0.9 }); } break;
          case 'cymbal': if (au) { au.hit('cym', 0, 0.7); au.hit('cym', 0.01, 0.5, 0.8); au.hit('gong', 0.02, 0.25); } if (S && S.burst) S.burst(e.X, sim.dotY - 74, 16, { col: '#f2c84b', kind: 'pstar', sp: 1.3, g: 60, life: 1.1, r: 1 }); break;
          case 'bravo': if (au) { au.hit('tri', 0, 0.5); [0, 4, 7, 12].forEach(function (d, q) { au.p('glock', 86 + d, q * 0.09, 0.2, 1.6); }); au.hit('cym', 0.4, 0.3); } break;
          case 'obsHit': v.hitT = now; if (mv && e.a) { if (e.a.kind === 'p16cast') mv.say(sim, T2('かまれた！', 'It bit me!')); else if (e.a.kind === 'p16metro') mv.say(sim, T2('ゴンッ', 'BONK')); else if (e.a.kind === 'rest') mv.say(sim, T2('おこしちゃった', 'I woke it up')); else if (e.a.kind === 'p16clef') mv.say(sim, T2('ト音記号に ひっかかった', 'Snagged on the clef!')); } break;
          case 'obsPass': if (mv && e.a) { if (e.a.kind === 'p16cast') mv.say(sim, T2('セーフ！', 'Safe!')); else if (e.a.kind === 'p16jan') mv.say(sim, T2('ジャーン、こえた！', 'Over the DUM!')); else if (e.a.kind === 'p16metro') mv.say(sim, T2('チッタッ、セーフ', 'Tick-tock, safe')); else if (e.a.kind === 'p16cym') mv.say(sim, T2('……かるい？', '…so light?')); } break;
        }
      } catch (err) { void err; }
    }
  };
  function moodOf(id, sim, t, now, v) {
    if (t >= T_BRAVO) return 'sing';
    if (now - v.hitT < 0.9) return id === 'beet' ? 'angry' : 'wince';
    if (t > SQ0 - 0.4 && t < SQ1 + 0.4) return 'wince';
    if (id === 'beet' && t > T_UNMEI - 1.3 && t < T_UNMEI) return 'angry';
    if (t >= T_UNMEI && t < SLAM[3] + 0.9) return 'shock';
    if (t > T_CYM - 0.2 && t < T_CYM + 0.9) return 'shock';
    if (now - v.perfT < 0.7) return id === 'moz' ? 'wink' : 'happy';
    if (sim.chain >= 6) return 'happy';
    return 'idle';
  }

  // ==== 3) 景色の描き足し（'score' は この面だけ）: 時計・今月の歌・ドレミの色の表・旗かざり・譜面台・大太鼓・鍵盤のシール ====
  if (K.THEMES && K.THEMES.score) {
    var th = K.THEMES.score, far0 = th.far, mid0 = th.mid, near0 = th.near;
    th.far = function (x, W, Hh, r) { far0(x, W, Hh, r); try { farExtra(x, W, r); } catch (e) { void e; } };
    th.mid = function (x, W, Hh, r) { mid0(x, W, Hh, r); try { midExtra(x, W, r); } catch (e) { void e; } };
    th.near = function (x, W, Hh, r) { near0(x, W, Hh, r); try { nearExtra(x, W, r); } catch (e) { void e; } };
  }
  function put(c, W, x, hw, seed, fn) { if (K.wc && K.wc.put) K.wc.put(c, W, x, hw, seed, fn); }
  function farExtra(x, W) {
    // 黒板の上の時計（十二時十分。もうすぐ 給食）
    put(x, W, 578, 30, 61, function (c, q) { var P = ring(0, 40, 21, 21, 28); wash(c, P, '#fbf8ef', 0.95, q, { n: 3 }); sp(c, P, { r: q, a: 0.7, close: true, w: 1.6 }); sp(c, ring(0, 40, 24, 24, 28), { r: q, a: 0.5, close: true, n: 1 });
      var k; for (k = 0; k < 12; k++) { var a = k / 12 * 6.2832; sp(c, [[Math.cos(a) * 16, 40 + Math.sin(a) * 16], [Math.cos(a) * 19, 40 + Math.sin(a) * 19]], { r: q, a: 0.7, n: 1, w: k % 3 ? 0.8 : 1.6 }); }
      sp(c, [[0, 40], [Math.cos(-1.48) * 10, 40 + Math.sin(-1.48) * 10]], { r: q, a: 0.85, n: 1, w: 2 }); sp(c, [[0, 40], [Math.cos(-0.52) * 15, 40 + Math.sin(-0.52) * 15]], { r: q, a: 0.85, n: 1, w: 1.4 }); sp(c, [[0, 40], [Math.cos(1.9) * 17, 40 + Math.sin(1.9) * 17]], { r: q, c: RED, a: 0.8, n: 1, w: 0.8 }); });
    // 左の壁: 今月の歌「きらきら星」と、音楽室の やくそく
    put(x, W, 308, 76, 62, function (c, q) { var P = rotP([[-62, 58], [62, 56], [63, 148], [-61, 150]], -0.02, 0, 100); wash(c, P, '#fffbea', 0.95, q, { n: 3 }); sp(c, P, { r: q, a: 0.55, close: true, step: 10 });
      var k, cols = ['#e0524a', '#ef9a3a', '#f0cf45', '#6db35a', '#55a8d6', '#9a64b8']; for (k = 0; k < 12; k++) { var bx = -58 + k * 10; sp(c, [[bx, 61], [bx + 8, 61]], { r: q, c: cols[k % 6], a: 0.9, w: 3, n: 1 }); sp(c, [[bx, 146], [bx + 8, 146]], { r: q, c: cols[(k + 3) % 6], a: 0.9, w: 3, n: 1 }); }
      if (K.sceneText) { K.sceneText(c, '今月の歌', 0, 80, 14, { col: '#3a3448' }); K.sceneText(c, 'きらきら星', 0, 108, 22, { col: '#2f4f9a' }); }
      var S5 = [], a0 = -1.5708; for (k = 0; k <= 10; k++) { var rr = k % 2 ? 6 : 14, an = a0 + k * 0.6283; S5.push([44 + Math.cos(an) * rr, 128 + Math.sin(an) * rr]); } wash(c, S5, '#f0cf45', 0.9, q, { n: 2 }); sp(c, S5, { r: q, c: '#b8862a', a: 0.8, close: true, n: 1 });
      var R = rotP([[-54, 172], [52, 170], [54, 300], [-52, 302]], 0.02, 0, 236); wash(c, R, '#f4f7fb', 0.92, q, { n: 3 }); sp(c, R, { r: q, a: 0.5, close: true, step: 10 }); if (K.sceneText) K.sceneText(c, '音楽室の やくそく', 0, 188, 12, { col: '#c8341f' });
      for (k = 0; k < 5; k++) { sp(c, [[-44, 212 + k * 18], [40 - (k % 2) * 16, 212 + k * 18]], { r: q, a: 0.35, n: 1, j: 0.8 }); c.fillStyle = 'rgba(207,58,58,0.6)'; c.beginPath(); c.arc(-48, 212 + k * 18, 1.6, 0, 7); c.fill(); }
      [[-54, 172], [52, 170]].forEach(function (p) { c.fillStyle = 'rgba(207,58,58,0.85)'; c.beginPath(); c.arc(p[0] + 4, p[1] + 4, 3, 0, 7); c.fill(); }); });
    // 右の壁: ドレミの 色の かいだん（ド赤・レだいだい・ミ黄・ファ緑・ソ水色・ラあい・シむらさき）
    put(x, W, 1000, 120, 63, function (c, q) { var P = [[-112, 40], [112, 38], [114, 192], [-110, 194]]; wash(c, P, '#fffdf4', 0.95, q, { n: 3 }); sp(c, P, { r: q, a: 0.55, close: true, step: 12 });
      var k, nm = ['ド', 'レ', 'ミ', 'ファ', 'ソ', 'ラ', 'シ', 'ド'], cs = ['#e0524a', '#ef9a3a', '#f0cf45', '#6db35a', '#55a8d6', '#5b6cc4', '#9a64b8', '#e0524a'];
      for (k = 0; k < 8; k++) { var bx = -100 + k * 25.5, bh = 22 + k * 15, B = [[bx, 184 - bh], [bx + 22, 184 - bh], [bx + 22, 184], [bx, 184]]; wash(c, B, cs[k], 0.85, q, { n: 3 }); sp(c, B, { r: q, a: 0.5, close: true, n: 1 }); if (K.sceneText) K.sceneText(c, nm[k], bx + 11, 176 - bh, k === 3 ? 9 : 11, { col: '#2a2622' }); }
      if (K.sceneText) K.sceneText(c, 'ドレミの かいだん', -40, 56, 12, { col: '#3a3448' }); sp(c, [[60, 52], [100, 52]], { r: q, c: RED, a: 0.6, n: 1 }); });
  }
  function midExtra(x, W) {
    // 旗かざり（色紙の 三角の旗に、白い音符）。1280 で つながる
    var A = 14, k, pts = []; for (k = 0; k <= 64; k++) { var X = k * W / 64; pts.push([X, A + 26 * Math.pow(Math.sin(k / 64 * 2 * Math.PI * 2 + 0.0), 2)]); }
    var r = K.wc.rng(77); sp(x, pts, { r: r, c: '#6a5a48', a: 0.7, n: 1, w: 1 });
    var cols = ['#e0524a', '#f0cf45', '#6db35a', '#55a8d6', '#ef9a3a', '#e98ab0'];
    for (k = 0; k < 40; k++) { var f = (k + 0.5) / 40, X0 = f * W, Y0 = A + 26 * Math.pow(Math.sin(f * 4 * Math.PI), 2), F = [[X0 - 10, Y0], [X0 + 10, Y0 + 1], [X0 + 1, Y0 + 24]];
      wash(x, F, cols[k % 6], 0.85, r, { n: 3 }); sp(x, F, { r: r, a: 0.45, close: true, n: 1 }); x.fillStyle = 'rgba(255,253,245,0.9)'; x.beginPath(); x.ellipse(X0 - 1, Y0 + 11, 2.6, 1.9, -0.4, 0, 7); x.fill(); x.fillRect(X0 + 1, Y0 + 3, 1, 8); }
    // 譜面台の森（赤いのが 一本）と、吹奏楽部の 大太鼓
    [[330, 0.98, '#3a3634'], [1120, 0.9, '#a8343a'], [1210, 1.05, '#3a3634']].forEach(function (d, i) { put(x, W, d[0], 60, 80 + i, function (c, q) { c.translate(0, 497); var h = 96 * d[1]; sp(c, [[0, -h * 0.34], [-h * 0.24, 0]], { r: q, c: d[2], a: 0.85, w: 1.4, n: 1 }); sp(c, [[0, -h * 0.34], [h * 0.24, 0]], { r: q, c: d[2], a: 0.85, w: 1.4, n: 1 }); sp(c, [[0, -h * 0.34], [0, -h * 0.72]], { r: q, c: d[2], a: 0.85, w: 2, n: 1 });
      var D = [[-h * 0.31, -h * 0.71], [h * 0.31, -h * 0.71], [h * 0.27, -h], [-h * 0.27, -h]]; wash(c, D, d[2], 0.7, q, { n: 3 }); sp(c, D, { r: q, c: d[2], a: 0.8, close: true, n: 1 }); }); });
    put(x, W, 1030, 70, 84, function (c, q) { c.translate(0, 497); var P = ring(0, -56, 54, 54, 32); wash(c, P, '#f4ead2', 0.92, q, { n: 4 }); var Rm = ring(0, -56, 58, 58, 32); sp(c, Rm, { r: q, c: '#a8343a', a: 0.85, w: 5, n: 1 }); sp(c, P, { r: q, a: 0.5, n: 1 });
      var k2; for (k2 = 0; k2 < 10; k2++) { var a = k2 / 10 * 6.2832; sp(c, [[Math.cos(a) * 58, -56 + Math.sin(a) * 58], [Math.cos(a) * 64, -56 + Math.sin(a) * 64]], { r: q, c: '#c9a24a', a: 0.9, w: 2, n: 1 }); }
      if (K.sceneText) { K.sceneText(c, '吹奏楽部', 0, -62, 14, { col: '#2f4f9a' }); } sp(c, [[-30, -40], [30, -40]], { r: q, c: '#2f4f9a', a: 0.4, n: 1 }); });
  }
  function nearExtra(x, W) {
    // 下の鍵盤の 白い鍵に、色のシール（はじめての人のための ドレミの印）
    var KW = W / 49, i, r = K.wc.rng(91), cs = ['#e0524a', '#ef9a3a', '#f0cf45', '#6db35a', '#55a8d6', '#5b6cc4', '#9a64b8'];
    for (i = 0; i < 49; i++) { var cx = i * KW + KW / 2, P = ring(cx, 532, 4.2, 3.6, 10); wash(x, P, cs[i % 7], 0.85, r, { n: 2 }); sp(x, P, { r: r, a: 0.4, close: true, n: 1 }); }
  }
})(typeof window !== 'undefined' ? window : globalThis);
