// 二章 赤ペン（id '14'）の曲。曲の id は景色の名前 'test'。K.audio.addSong(曲, 筆の音の高さ) で足す
// モーツァルト「トルコ行進曲」（ピアノ・ソナタ イ長調 K.331 第3楽章 Alla turca）。音は Mutopia Project の LilyPond の楽譜（No.108、IMSLP の版から。パブリックドメイン）と、
//   そこから書き出された MIDI で一音ずつ確かめた（scratchpad の m14）。右手の上の音＝旋律、右手の下の音（三度・八度）、左手は、楽譜のまま
//   イ短調 2/4。A（主題 8 小節）→ B（ハ長調の中ほど 8 小節）→ A'（主題の終わりの形 8 小節）→ C（イ長調の「行進」8 小節）の 32 小節で、ひとめぐり
//   （本物は A をくり返し、B A' をくり返してから C。ページの長さに合わせて、くり返しをはぶいた）
//   速さは、壁の時計がせかすように、ページの進みでだんだん速くなる（下の BPM）。C の終わりが、採点の嵐の終わり・「やめ！」のすぐ前に来る
//   弱起（シ・ラ・ソ#・ラ）は、はじめは前奏の一拍（pick）で鳴らし、二回めからは C の終わりの小節に書いてある
(function (root) {
  'use strict';
  var K = root.K; if (!K || !K.audio || !K.audio.addSong) return;
  var M = K.audio.mk, P = M.P, gBass = M.gBass, gMel = M.gMel, gCtr = M.gCtr, gDesc = M.gDesc;
  var PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  function nn(s) { var m = /^([a-g])([#b]*)(-?\d)$/.exec(s), v, i; if (!m) throw new Error('note ' + s); v = PC[m[1]] + 12 * (+m[3] + 1); for (i = 0; i < m[2].length; i++) v += m[2][i] === '#' ? 1 : -1; return v; }
  // 'c4 e4' → [60, 64]（一つなら数）
  function N(s) { var a = s.split(' ').map(nn); return a.length > 1 ? a : a[0]; }
  // 'c5/.5 r/.5 d5/.25 …'（audio.js の旋律と同じ書き方）→ [{b, m, d}]
  function line(str) { var b = 0, d = 1, out = []; str.split(/\s+/).forEach(function (t) { if (!t || t === '|') return; var p = t.split('/'); if (p[1]) d = +p[1]; if (p[0] !== 'r') out.push({ b: b, m: nn(p[0]), d: d }); b += d; }); out.len = b; return out; }

  // ---- 旋律（右手の上の音）。拍＝四分音符、1 小節 2 拍 ----
  var MA = 'c5/.5 r/.5 d5/.25 c5 b4 c5 | e5/.5 r/.5 f5/.25 e5 d#5 e5 | b5/.25 a5 g#5 a5 b5 a5 g#5 a5 | c6/1 a5/.5 c6 | b5/.5 a5 g5 a5 | b5 a5 g5 a5 | b5 a5 g5 f#5 | e5/1 e5/.5 f5';
  var MB = 'g5/.5 g5 a5/.25 g5 f5 e5 | d5/1 e5/.5 f5 | g5/.5 g5 a5/.25 g5 f5 e5 | d5/1 c5/.5 d5 | e5/.5 e5 f5/.25 e5 d5 c5 | b4/1 c5/.5 d5 | e5/.5 e5 f5/.25 e5 d5 c5 | b4/1 b4/.25 a4 g#4 a4';
  var MA2 = 'c5/.5 r/.5 d5/.25 c5 b4 c5 | e5/.5 r/.5 f5/.25 e5 d#5 e5 | b5/.25 a5 g#5 a5 b5 a5 g#5 a5 | c6/.5 r/.5 a5/.5 b5 | c6 b5 a5 g#5 | a5 e5 f5 d5 | c5/1 b4/.75 a4/.125 b4 | a4/1 a5/.5 b5';
  var MC = 'c#6/1 a5/.5 b5 | c#6 b5 a5 g#5 | f#5 g#5 a5 b5 | g#5 e5 a5 b5 | c#6/1 a5/.5 b5 | c#6 b5 a5 g#5 | f#5 b5 g#5 e5 | a5/1 b4/.25 a4 g#4 a4';
  // ---- 右手の下の音（A の 5〜7 小節の三度、B の重音、C の八度） ----
  var LO = line('r/8 | r/.5 f#5/.5 e5 f#5 | r/.5 f#5 e5 f#5 | r/.5 f#5 e5 d#5 | r/1 c5/.5 d5 | ' +
    'e5/.5 e5 r/1 | b4/.5 g4 c5 d5 | e5/.5 e5 r/1 | b4/1 a4/.5 b4 | c5/.5 c5 r/1 | g#4/.5 e4 a4 b4 | c5/.5 c5 r/1 | g#4/1 r/1 | ' +
    'r/14 | r/1 a4/.5 b4 | ' +
    'c#5/1 a4/.5 b4 | c#5 b4 a4 g#4 | f#4 g#4 a4 b4 | g#4 e4 a4 b4 | c#5/1 a4/.5 b4 | c#5 b4 a4 g#4 | f#4 b4 g#4 e4 | a4/1 r/1');
  // ---- 和音（左手から読んだもの）。A'4 は増六の和音（F A C D#）を F7 で書く ----
  var CH = 'Am:2 Am Am Am Em Em Em:1 Em/B:.5 B:.5 E5:1 C:1 ' +
    'C:2 G:1 C:.5 G7:.5 C:2 G:1 Am:.5 G:.5 Am:2 E:1 Am:.5 E7:.5 Am:2 E:2 ' +
    'Am:2 Am Am F7 Am/E:1 Bm7b5/D:1 Am/C:1 Bdim/D:1 Am/E:1 E:1 A5:2 ' +
    'A:2 A D:1 D#dim7:1 E:2 A A D:1 E:1 A:1 A5:1';

  // ---- 左手（楽譜のまま。A・B・A' はアルベルティふうの重音、C は「ジャラン」と鳴らす太鼓の左手） ----
  function ev(b, s, d, v) { return [b, N(s), d, v]; }
  function alb(bs, dy) { return [ev(0, bs, 0.45, 0.62), ev(0.5, dy, 0.4, 0.4), ev(1, dy, 0.4, 0.46), ev(1.5, dy, 0.4, 0.4)]; }
  function alt(bs, dy) { return [ev(0, bs, 0.45, 0.62), ev(0.5, dy, 0.4, 0.42), ev(1, bs, 0.45, 0.54), ev(1.5, dy, 0.4, 0.42)]; }
  function ei(a, b, c, d) { return [ev(0, a, 0.42, 0.6), ev(0.5, b, 0.4, 0.44), ev(1, c, 0.42, 0.52), ev(1.5, d, 0.4, 0.44)]; }
  function one(s) { return [ev(0, s, 0.9, 0.6)]; }
  function jan(g, m) { return [ev(0, g + ' ' + m, 0.45, 0.62), ev(0.5, m, 0.4, 0.44), ev(1, m, 0.4, 0.52), ev(1.5, m, 0.4, 0.44)]; }
  var CE = 'c4 e4', LH = [
    alb('a3', CE), alb('a3', CE), alt('a3', CE), alb('a3', CE), alb('e3', 'b3 e4'), alb('e3', 'b3 e4'), [ev(0, 'e3', 0.45, 0.62), ev(0.5, 'b3 e4', 0.4, 0.42), ev(1, 'b2', 0.42, 0.56), ev(1.5, 'b3', 0.4, 0.46)], one('e3'),
    ei('c3', 'c4', 'e3', 'e4'), one('g3'), ei('c3', 'c4', 'e3', 'e4'), one('g3'), ei('a2', 'a3', 'c3', 'c4'), one('e3'), ei('a2', 'a3', 'c3', 'c4'), one('e3'),
    alb('a3', CE), alb('a3', CE), alt('a3', CE), alb('f3', 'a3 d#4'), [ev(0, 'e3', 0.45, 0.6), ev(0.5, 'a3 e4', 0.4, 0.42), ev(1, 'd3', 0.45, 0.54), ev(1.5, 'f3 b3', 0.4, 0.42)], [ev(0, 'c3', 0.45, 0.6), ev(0.5, 'e3 a3', 0.4, 0.42), ev(1, 'd3', 0.45, 0.54), ev(1.5, 'f3 b3', 0.4, 0.42)], [ev(0, 'e3 a3', 0.42, 0.56), ev(0.5, 'e3 a3', 0.4, 0.44), ev(1, 'e3 g#3', 0.42, 0.52), ev(1.5, 'e3 g#3', 0.4, 0.44)], one('a2 a3'),
    jan('a2 c#3 e3', 'a3'), jan('a2 c#3 e3', 'a3'), [ev(0, 'd2 f#2 a2 d3', 0.45, 0.62), ev(0.5, 'd3', 0.4, 0.44), ev(1, 'd#2 f#2 a2 d#3', 0.45, 0.58), ev(1.5, 'd#3', 0.4, 0.44)], jan('e2 g#2 b2', 'e3'),
    jan('a2 c#3 e3', 'a3'), jan('a2 c#3 e3', 'a3'), [ev(0, 'd2 f#2 a2 d3', 0.45, 0.62), ev(0.5, 'd3', 0.4, 0.44), ev(1, 'e2 g#2 b2 e3', 0.45, 0.58), ev(1.5, 'e3', 0.4, 0.44)], one('a2')
  ];
  function sec(x) { return Math.floor(x.i / 8); }
  // 前奏（弱起の一拍）の間は、伴奏をださない
  function body(g) { return function (x) { return x.n < 0 ? [] : g(x) || []; }; }
  function leftHand(c) { return body(function (x) { return (sec(x) === 3) === !!c ? LH[x.i].map(function (e) { return e.slice(); }) : []; }); }
  function lowVoice(x) { var b0 = x.i * 2; return LO.filter(function (q) { return q.b >= b0 - 1e-6 && q.b < b0 + 2 - 1e-6; }).map(function (q) { return [q.b - b0, q.m, q.d * 0.9, q.b % 1 ? 0.4 : 0.48]; }); }
  // 鼓動: ふだんは 1 小節に一度（ドクン・ドクン）。C の行進では、拍ごとに（胸が どきどきする）
  function heart(x) { if (sec(x) === 3 || x.pk) return [[0, 60, 1, 0.56, { i: 'heart' }], [0.5, 60, 1, 0.34, { i: 'heart' }], [1, 60, 1, 0.5, { i: 'heart' }], [1.5, 60, 1, 0.3, { i: 'heart' }]]; return [[0, 60, 1, 0.56, { i: 'heart' }], [0.5, 60, 1, 0.34, { i: 'heart' }]]; }
  // 太鼓: A は軽く、B（静かな所）は大太鼓だけ、C はトルコの軍楽ふうに 大太鼓が拍ごと（ページの後半 vAt からは小太鼓を足す）
  function drums(x) {
    var s = sec(x), a = [];
    if (s === 3) { a.push([0, 60, 1, 0.74, { i: 'bdrum' }], [1, 60, 1, 0.6, { i: 'bdrum' }], [0.5, 60, 1, 0.5, { i: 'snare' }], [1.5, 60, 1, 0.56, { i: 'snare' }]); if (x.v) a.push([1.75, 60, 1, 0.3, { i: 'snare' }]); return a; }
    if (s === 1) return x.i % 2 ? [] : [[0, 60, 1, 0.42, { i: 'bdrum' }]];
    a.push([0, 60, 1, 0.56, { i: 'bdrum' }], [1, 60, 1, 0.4, { i: 'snare' }]); if (x.v) a.push([1.5, 60, 1, 0.3, { i: 'snare' }]); return a;
  }
  // シンバルと鈴は響きが長いので（同時に鳴る音の数をおさえる）、区切りの頭と、C の 2 小節ごとだけ
  function cymbal(x) { var s = sec(x); if (s === 3) return x.i % 2 ? [] : [[0, 60, 1, x.i % 4 === 0 ? 0.6 : 0.38, { i: 'cym' }]]; return x.i % 8 === 0 && s !== 1 ? [[0, 60, 1, 0.45, { i: 'cym' }]] : []; }
  function triangle(x) { var s = sec(x); if (s === 1) return x.i % 2 ? [] : [[1, 60, 1, 0.3, { i: 'tri' }]]; return s === 3 ? [[1.5, 60, 1, 0.38, { i: 'tri' }]] : x.i % 2 ? [[1.5, 60, 1, 0.32, { i: 'tri' }]] : []; }

  // 速さ: 94 → 118 拍/分。ページの進み p で、はじめはゆっくり、終わりほど速く（時計の のこりが せまる）
  var BPM = function (A) { var p = Math.max(0, Math.min(1, A.prog || 0)); return 94 + 24 * p * p; };

  var song = {
    id: 'test', key: 'イ短調（イ長調へ）', maj: 60, tonic: 57, bpm: BPM, meter: 2, bars: 32, intro: 1, g: 1, hook: [-1, 7], vAt: 0.7,
    ctr: { step: 1, lo: 60, hi: 72 }, scale: [9, 11, 0, 2, 4, 5, 7],
    mel: [MA, MB, MA2, MC].join(' | '), ch: CH,
    pick: [{ b: -1, m: nn('b4'), d: 0.25 }, { b: -0.75, m: nn('a4'), d: 0.25 }, { b: -0.5, m: nn('g#4'), d: 0.25 }, { b: -0.25, m: nn('a4'), d: 0.25 }],
    parts: [
      P('左手', 'piano', 0, 0.4, -0.16, 0.3, leftHand(false), { lo: 1 }),
      P('太鼓の左手', 'piano', 0, 0.4, -0.16, 0.3, leftHand(true), { lo: 1, strum: 0.03 }),
      P('右手の下', 'piano', 0, 0.3, 0.04, 0.3, body(lowVoice)),
      P('旋律', 'piano', 0, 0.56, 0.08, 0.3, gMel({ vel: 0.74, len: 0.9 }), { gate: 'mel' }),
      P('旋律の木琴', 'xylo', 0, 0.44, 0.26, 0.25, function (x) { return gMel({ vel: 0.6, len: 0.6 })(x).filter(function (e) { return e[2] >= 0.29; }); }, { gate: 'mel' }),
      P('旅人の声', 'child', 0, 0.32, -0.22, 0.4, gMel({ vel: 0.6, len: 0.9 }), { gate: 'vox' }),
      P('鼓動', 'heart', 3, 0.3, 0, 0.25, body(heart)),
      P('低音', 'bass', 3, 0.34, 0, 0.15, body(gBass([[0, 0, 0.45, 0.74], [1, 0, 0.4, 0.52]], { lo: 33 })), { lo: 1 }),
      P('リコーダー', 'recorder', 5, 0.22, 0.34, 0.35, body(gCtr({ v: 0.55 }))),
      P('鉄琴', 'glock', 5, 0.18, -0.36, 0.45, body(gDesc({ t: 0, v: 0.42, min: 0.5 }))),
      P('大太鼓', 'bdrum', 8, 0.3, 0.06, 0.15, body(drums)),
      P('シンバル', 'cym', 8, 0.14, -0.3, 0.3, body(cymbal)),
      P('トライアングル', 'tri', 12, 0.18, 0.4, 0.35, body(triangle)),
      P('鍵盤ハーモニカ', 'organ', 12, 0.18, 0.3, 0.25, body(gMel({ vel: 0.5, len: 0.8 })))
    ]
  };
  // 筆の音: イ（220 Hz）の 短調の五音（ラ・ド・レ・ミ・ソ）。教室の中なので外の風（am）は入れない。足音は 教室の 木の床
  K.audio.addSong(song, { r: 220, s: [0, 3, 5, 7, 10], am: null, stp: 'wood', st: [420, 0.05, 0.045] });
  var st = (K.STAGES || []).filter(function (s) { return s.id === '14'; })[0]; if (st) st.tune = { ja: 'トルコ行進曲　モーツァルト', en: 'Turkish March, Mozart' };
})(typeof window !== 'undefined' ? window : globalThis);
