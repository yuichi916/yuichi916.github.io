// 二章 持久走（id '19'）の曲。曲の id は景色の名前 'track'。K.audio.addSong(曲, 筆の音の高さ) で足す
// ネッケ「クシコス・ポスト」（ギャロップ。ホ短調・2/4）。六時間目の体育、校庭が運動会になる
//   楽譜: free-scores.com の公有の楽譜（ピアノ独奏、PDF と MIDI。Wayback Machine の 2015 年の写し）で、音と長さを一つずつ確かめた。調・音の高さは元のまま
//   形: 前奏（B の呼び声）4 小節 → 主題 A 16 小節（元の 5〜20 小節）→ B 16 小節（ff の馬の足音の和音と、主題の続き。元の 21〜36 小節）＝ 36 小節で一回り
//   速さは走るほど上がる（四分＝116 → 140。ページの 34.4 秒で 140）。36 小節めの終わりの和音が、だいたい 34 秒で鳴りおわる
//   34.6 秒（p19.js の QUIET）から先は「静かな終わり」: 曲の音はそこで全部止め（そこにかかる音も切る）、鼓動だけが残る。
//     34.6〜36.4 秒は速い鼓動（一拍ごとにドクン）、36.4 秒（線がふるえだす）からは「ドッ……ドドッ……」と乱れて、だんだん弱くなる
//   伴奏は学校のピアノの「ズン・チャッ」（元の左手のまま）。光をつづけて拾うと、鼓動・低音 → 小太鼓・大太鼓・オルガン → 鉄琴・トライアングル・シンバル → ホルン
(function (root) {
  'use strict';
  var K = root.K; if (!K || !K.audio || !K.audio.addSong) return;
  var M = K.audio.mk, P = M.P, gDesc = M.gDesc, gCtr = M.gCtr, bassOf = M.bassOf;
  var QUIET = 34.6, TREM = 36.4, NB = 36;
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }

  // ---- 楽譜（四分＝1 拍、1 小節 2 拍）。ホ短調、元の高さ ----
  // 前奏: シファ#シ― シソシ― シシレ#ファ# シ。最後の拍に、主題の頭の前打音（ミソシ）
  var INTRO = 'b5/.5 f#5 b5/1 | b5/.5 g5 b5/1 | b5/.5 b4 d#5 f#5 | b5/.5 r/1.125 e5/.125 g5 b5';
  // 主題 A: ミ' ・ミファ# ソ・シ・ド・ミ・シ― ／ ラ・ラミファ#ド ソ・ソミソシ ファ#・ファ#レ#ファ#シ ソファ#ミ― ／ くり返して、ロ短調へ
  var A1 = 'e6/.5 r e5 f#5 | g5 r b5 r | c6 r e6 r | b5/2';
  var A2 = 'a5/.25 a4 e5 f#5 c6/.5 r | g5/.25 g4 e5 g5 b5/.5 r | f#5/.25 f#4 d#5 f#5 b5/.5 r | g5/.5 f#5 e5/.75 g5/.125 b5';
  var A4 = 'b5/.5 a#5 b5 c#6 | d6 c#6 d6 e6 | f#6 r c#6 f#6 | b5 r b6 r';
  // B: ff の和音の連打（上の音）と、主題の続き（一オクターブ上がる）
  var B1 = 'b5/.5 b5 b5 b5 | b5 b5 b5 b5 | c6 c6 c6 c6 | c6 c6 c6 c6';
  var B2 = 'b5/.5 r b5 c#6 | d#6 b5 f#6/1 | e6/.5 r e6 f#6 | g6 e6 b6/1';
  var B4 = 'b5/.5 e6 b5/1 | g5/.5 b5 e6 g6 | f#6 b6 d#6 f#6 | e6 r e6 r';
  // 和音（同じ楽譜の左手から）
  var CI = 'B:2 Em/B:2 B:2 B7:2 ';
  var CA = 'Em:2 Em:2 Am/E:2 Em:2 Am6:2 Em/B:2 B7:2 Em:.5 B7:.5 Em:1 Em:2 Em:2 Am/E:2 Em:2 Bm/F#:2 Bm/F#:2 F#7:2 Bm:2 ';
  var CB = 'Em:2 Em/B:2 Am:2 Am/E:2 B7/D#:1 B7:1 B7/F#:1 B7:1 Em:1 Em/B:1 Em:1 Em/B:1 Em:2 Em/B:2 Am:2 Am/E:2 Em/B:2 Em/B:2 B7/D#:1 B7:1 Em:2 ';
  // B の中で、和音を連打する小節（ff marcato）。左手は低い八度で、ミ・ソ｜シ―｜ラ・ド｜ミ―
  var CHB = { 20: 1, 21: 1, 22: 1, 23: 1, 28: 1, 29: 1, 30: 1, 31: 1 };

  // ---- 静かな終わり: 面の時刻（曲の拍の対応は audio.js の planOf と同じ物）で、34.6 秒から先の音を止める ----
  function mapOf(x) {
    var A = x && x.A, S = K.state, st = S && S.stage, pl, g;
    if (!A || typeof A.planOf !== 'function' || !st || st.id !== '19') return null;
    try { pl = A.planOf(st); } catch (e) { return null; }
    g = pl && pl.segs && pl.segs[0]; return g && g.id === 'track' && g.map && g.map.time ? g.map : null;
  }
  // 曲の声部をつつむ: 36 小節より先は鳴らさない。面の中では 34.6 秒より先の音を消し、そこにかかる音は 34.6 秒の少しあとで切る
  function hush(gen) {
    return function (x) {
      if (x.i >= NB) return [];
      var L = gen(x) || [], Mp = mapOf(x), b0, qb; if (!Mp) return L;
      b0 = x.n * x.s.meter; qb = Mp.beat(QUIET);
      return L.filter(function (e) { return b0 + e[0] < qb - 0.04; }).map(function (e) { if (b0 + e[0] + e[2] <= qb + 0.3) return e; var f = e.slice(); f[2] = Math.max(0.1, qb + 0.3 - b0 - e[0]); return f; });
    };
  }
  function lad(c, lo, n) { var out = [], m = lo; while (out.length < n && m < lo + 24) { if (c.pcs.indexOf(m % 12) >= 0) out.push(m); m++; } return out; }
  function pc(m) { return ((m % 12) + 12) % 12; }

  // 旋律（ピアノの右手）: 八分はスタッカート、のばす音はアクセント。前打音は小さく。ff の小節と、二つの終わりの所は和音で
  function rh(x) {
    var a = []; x.mel(0).forEach(function (q) {
      var v = q.d <= 0.13 ? 0.42 : (q.b % 2 === 0 ? 0.8 : q.b % 1 === 0 ? 0.72 : 0.64) * (q.d >= 1 ? 1.08 : 1), len = q.d <= 0.13 ? 0.9 : q.d <= 0.5 ? 0.62 : 0.92, ms = q.m, c;
      if (CHB[x.i] || (x.i === 19 || x.i === 35) && q.b === 1) { c = x.at(q.b); ms = [q.m]; for (var k = q.m - 1; k >= q.m - 11; k--) if (c.pcs.indexOf(pc(k)) >= 0) ms.unshift(k); if (ms.length > 3) ms = ms.slice(-3); if (x.i === 35 || x.i === 19) ms.unshift(q.m - 12); v *= 1.05; }
      a.push([q.b, ms, q.d * len, v]);
    }); return a;
  }
  // 木琴: 八分は一打ち、四分より長い音はトレモロ（十六分で打ちつづける）
  function xylo(x) {
    var a = []; x.mel(0).forEach(function (q) {
      if (q.d <= 0.13) return; if (q.d < 1) { a.push([q.b, q.m, 0.3, q.b % 1 === 0 ? 0.62 : 0.54]); return; }
      for (var k = 0; k < Math.round(q.d * 4); k++) a.push([q.b + k * 0.25, q.m, 0.24, k === 0 ? 0.64 : 0.4 + 0.06 * (k % 2)]);
    }); return a;
  }
  // 笛: 上の声。主題の 9〜11 小節は、楽譜の上の声（アクセントの四分 → 八分）だけを吹く（ラー・ド、ソー・シ、ファ#ー・シ）
  function fife(x) {
    var up = x.i >= 8 && x.i <= 10;
    return x.mel(0).filter(function (q) { return q.d > 0.13 && !(up && q.b > 0 && q.b < 1); }).map(function (q) { var d = up && q.b === 0 ? 1 : q.d; return [q.b, q.m, d * (d <= 0.5 ? 0.7 : 0.9), q.b % 1 === 0 ? 0.6 : 0.52]; });
  }
  // ピアノの左手: 前奏は旋律と同じ音を低い八度で。主題と B の続きは「低音・和音・低音・和音」（ギャロップ）。ff の小節は低い八度の歩み
  function lh(x) {
    var i = x.i, a = [], c, k, r;
    if (i < 4) { x.mel(0).forEach(function (q) { if (q.d > 0.13) a.push([q.b, [q.m - 36, q.m - 24], q.d >= 1 ? q.d * 0.9 : q.d * 0.6, q.b === 0 ? 0.76 : 0.64]); }); return a; }
    if (CHB[i]) {
      c = x.at(0); r = bassOf(c.bass, 40);
      if (i % 2 === 0) { k = bassOf(x.at(1).pcs[1], 40); a.push([0, [r, r + 12], 0.45, 0.84]); a.push([1, [k, k + 12], 0.45, 0.76]); }
      else { if (i === 23 || i === 31) r += 12; a.push([0, [r, r + 12], 1.9, 0.8]); }
      return a;
    }
    for (k = 0; k < 2; k++) { c = x.at(k); a.push([k, bassOf(c.bass, 45), 0.45, k ? 0.62 : 0.72]); c = x.at(k + 0.5); a.push([k + 0.5, lad(c, 55, 2), 0.36, 0.42]); }
    if (i === 35) a.splice(1, 3, [1, [40, 52], 0.9, 0.86]);
    return a;
  }
  // 低音（コントラバス）: 拍の頭に、左手の低音を一つ下の八度で
  function low(x) {
    var i = x.i, a = [], c, k;
    if (i < 4) return i < 3 ? [[0, 35, 0.9, 0.7]] : [[0, 35, 0.45, 0.7]];
    if (CHB[i]) { c = x.at(0); var r = bassOf(c.bass, 28); if (i % 2 === 0) { k = bassOf(x.at(1).pcs[1], 28); return [[0, r, 0.45, 0.8], [1, k, 0.45, 0.72]]; } return [[0, r, 1.8, 0.75]]; }
    for (k = 0; k < 2; k++) { c = x.at(k); a.push([k, bassOf(c.bass, 33), 0.42, k ? 0.6 : 0.74]); }
    if (i === 35) a[1] = [1, 28, 0.9, 0.8];
    return a;
  }
  function hit(b, ins, v) { return [b, 60, 1, v, { i: ins }]; }
  // 鼓動（曲の中）: 一小節に一度、ドクン（主題から）
  function beat(x) { if (x.i < 4) return []; var v = x.i >= 20 ? 0.66 : 0.58; return [hit(0, 'heart', v), hit(0.375, 'heart', v * 0.58)]; }
  // 小太鼓: 前奏の終わりにロール、主題は裏拍、ff の小節は八分の連打、B の前と最後に打ちこみ
  function snare(x) {
    var i = x.i, a = [], k;
    if (i === 2) { for (k = 0; k < 8; k++) a.push(hit(k * 0.25, 'snare', 0.16 + 0.03 * k)); return a; }
    if (i === 3) return [hit(0, 'snare', 0.56)];
    if (i < 4) return [];
    if (CHB[i]) return [hit(0, 'snare', 0.56), hit(0.5, 'snare', 0.38), hit(1, 'snare', 0.5), hit(1.5, 'snare', 0.4)];
    if (i === 19 || i === 27) return [hit(0.5, 'snare', 0.36), hit(1, 'snare', 0.3), hit(1.25, 'snare', 0.36), hit(1.5, 'snare', 0.42), hit(1.75, 'snare', 0.5)];
    if (i === 35) return [hit(0, 'snare', 0.5), hit(1, 'snare', 0.66)];
    a = [hit(0.5, 'snare', 0.36), hit(1.5, 'snare', 0.42)]; if (i >= 20) a.push(hit(1.75, 'snare', 0.24)); return a;
  }
  function bdrum(x) { var i = x.i; if (i === 3) return [hit(0, 'bdrum', 0.6)]; if (i < 4) return []; if (i === 35) return [hit(0, 'bdrum', 0.6), hit(1, 'bdrum', 0.8)]; return i >= 20 ? [hit(0, 'bdrum', 0.62), hit(1, 'bdrum', 0.46)] : [hit(0, 'bdrum', 0.5)]; }
  function cym(x) { var i = x.i; if (i < 4) return []; if (i === 35) return [hit(1, 'cym', 0.6)]; return i % 4 === 0 ? [hit(0, 'cym', i === 20 || i === 28 ? 0.6 : 0.44)] : []; }
  function tri(x) { return x.i < 4 || CHB[x.i] || x.i === 35 ? [] : [hit(0, 'tri', 0.38), hit(1, 'tri', 0.22)]; }
  // ホルン: B だけ、和音をのばして（金管の厚み）
  function horn(x) { if (x.i < 20) return []; return x.ch.map(function (c) { return [c.b, c.vo.slice(-3), c.d * 0.94, CHB[x.i] ? 0.56 : 0.46]; }); }
  function after4(gen) { return function (x) { return x.i < 4 ? [] : gen(x); }; }

  // ---- 静かな終わりの鼓動（34.6 秒から。光を拾っていなくても、暗くても鳴る） ----
  // 34.6〜36.4 秒: 一拍ごとに速いドクン。36.4 秒から: ドッ……ドドッ……（四拍で一回り）。38.4 秒から少しずつ弱く
  var IRR = [[[0, 0.78]], [], [[0, 0.7], [0.25, 0.56]], [[0.75, 0.3]]];
  function lastBeat(x) {
    var Mp = mapOf(x), b0 = x.n * x.s.meter, a = [], k, t, j, fade;
    for (k = 0; k < x.s.meter; k++) {
      if (Mp) { t = Mp.time(b0 + k); if (t < QUIET - 0.02) continue; }
      else { if (x.i < NB) continue; t = QUIET + ((x.i - NB) * 2 + k) * 0.43; }
      if (t < TREM) { a.push(hit(k, 'heart', 0.76), hit(k + 0.375, 'heart', 0.44)); continue; }
      j = Mp ? Math.floor(Mp.beat(t) - Mp.beat(TREM) + 1e-6) : Math.floor((t - TREM) / 0.43); fade = cl(1 - (t - 38.4) / 4, 0.35, 1);
      IRR[((j % 4) + 4) % 4].forEach(function (q) { a.push(hit(k + q[0], 'heart', q[1] * fade)); });
    }
    return a;
  }

  K.audio.addSong({
    id: 'track', key: 'ホ短調', maj: 67, tonic: 64, meter: 2, bars: 48, intro: 0, g: 0.75, hook: [8, 16], ctr: { step: 1, lo: 59, hi: 71 }, scale: [4, 6, 7, 9, 11, 0, 2], vAt: 2,
    // 大きさ（mel_probe で測った値から。直す前: 伴奏 -23.4 dB・旋律−伴奏 -2.1・点 -20・旅人 -18.5）: 旋律と伴奏 [dB]、点の音と旅人の声 [dB]
    //   直したあと: 伴奏 -25.3・旋律−伴奏 +0.9・旋律より 点 -12.6・旅人 -14.3（一夜の「カノン」とほぼ同じ）
    mixb: [1, -2], line: [-3.5, 6],
    // 34.6 秒から先は、点の音・旅人の声も止めたい（土台が s.hush を読めば止まる。いまの audio.js は読まない）
    hush: QUIET,
    // 走るほど速く（心拍の表示も 118 から上がっていく）
    bpm: function (A) { return 116 + 24 * cl((A && A.prog || 0) / 0.84, 0, 1); },
    mel: INTRO + ' | ' + A1 + ' | ' + A2 + ' | ' + A1 + ' | ' + A4 + ' | ' + B1 + ' | ' + B2 + ' | ' + B1 + ' | ' + B4 + ' | r/24',
    ch: CI + CA + CB + 'Em:24',
    parts: [
      P('ピアノ', 'piano', 0, 0.4, -0.14, 0.3, hush(lh)),
      P('旋律', 'piano', 0, 0.5, 0.06, 0.32, hush(rh), { gate: 'mel' }),
      P('旋律の木琴', 'xylo', 0, 0.32, 0.3, 0.3, hush(xylo), { gate: 'mel' }),
      P('旋律の笛', 'flute', 0, 0.2, -0.3, 0.35, hush(fife), { gate: 'mel' }),
      P('旅人の声', 'child', 0, 0.34, -0.22, 0.45, M.gMel({ vel: 0.6 }), { gate: 'vox' }),
      P('鼓動', 'heart', 3, 0.36, 0, 0.3, hush(beat)),
      P('低音', 'bass', 3, 0.42, 0, 0.15, hush(low), { lo: 1 }),
      P('小太鼓', 'snare', 5, 0.26, 0.16, 0.2, hush(snare)),
      P('大太鼓', 'bdrum', 5, 0.3, 0, 0.2, hush(bdrum)),
      P('オルガン', 'organ', 5, 0.18, -0.36, 0.35, hush(after4(gCtr({ v: 0.55 }))), { a: 0.03, r: 0.12 }),
      P('鉄琴', 'glock', 8, 0.2, 0.42, 0.45, hush(after4(gDesc({ t: -12, v: 0.44, min: 0.5 })))),
      P('トライアングル', 'tri', 8, 0.2, -0.42, 0.4, hush(tri)),
      P('シンバル', 'cym', 8, 0.14, 0.22, 0.4, hush(cym)),
      P('ホルン', 'horn', 12, 0.18, -0.1, 0.45, hush(horn), { a: 0.06, r: 0.2 }),
      P('静かな鼓動', 'heart', 0, 0.62, 0, 0.5, lastBeat, { lo: 1 })
    ]
  // 筆の音はホ短調の五音（ミソラシレ＝ト長調の五音）。足音は校庭の土、外の風は弱く
  }, { r: 196.0, s: [0, 2, 4, 7, 9], am: ['lowpass', 600, 0.02, 6], ams: 'wind', stp: 'sand', amk: [-12, 4], st: [700, 0.06, 0.04] });
  var st = (K.STAGES || []).filter(function (s) { return s.id === '19'; })[0];
  if (st) st.tune = { ja: 'クシコス・ポスト　ネッケ', en: 'Csikós Post, Necke' };
})(typeof window !== 'undefined' ? window : globalThis);
