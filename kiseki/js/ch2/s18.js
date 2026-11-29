// 二章 下書き（id '18'）の曲。曲の id は景色の名前 'tracing'。K.audio.addSong(曲, 筆の音の高さ) で足す
// 五時間目、美術。午後の いねむり。シューマン『子供の情景』第 7 曲「トロイメライ」（ヘ長調 4/4）の、はじめの 8 小節（くり返しの所）。
// 楽譜は Mutopia Project の Mutopia-2005/12/27-504（Leichte Stücke, 1900。パブリック・ドメイン）。
// 旋律・左手・内声は、その楽譜の音と長さのまま（装飾音は、楽譜と同じく拍の前に。ペダルで残る低音は、ペダルの長さで）。
// 1 拍 54 拍/分（ゆっくり、少し眠い）。8 小節 32 拍で約 36 秒、ページ（40 秒）の終わりの前に頭へもどる。
// はじめの一音（弱起のド）は、曲の前の 1 拍に置く（intro 0.25 小節）。くり返しの時は、8 小節めの終わりの八分のドが弱起になる（楽譜の 1 番かっこと同じ）
(function (root) {
  'use strict';
  var K = root.K; if (!K || !K.audio || !K.audio.addSong) return;
  var M = K.audio.mk, P = M.P, gMel = M.gMel, gPerc = M.gPerc, gDesc = M.gDesc;
  var PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  function nn(s) { var m = /^([a-g])([#b]?)(-?\d)$/.exec(s); if (!m) throw new Error('note ' + s); return PC[m[1]] + 12 * (+m[3] + 1) + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); }
  // '音@拍/長さ …' を小節ごと（| で区切る）に [拍, 高さ, 長さ] へ
  function bars(str) { return str.split('|').map(function (b) { return b.split(/\s+/).filter(Boolean).map(function (t) { var p = /^([^@]+)@([\d.]+)\/([\d.]+)$/.exec(t); return [+p[2], nn(p[1]), +p[3]]; }); }); }

  // ---- 楽譜（小節 1〜8） ----
  // 旋律（右手の上の声）。8 小節めの終わりの八分のドは、くり返しの弱起
  var MEL = 'f4/2.5 e4/.5 f4 a4 | c5/.5 f5 f5/2 e5/.5 d5 | c5/.5 f5 g4 a4 bb4 d5 f4 g4 | a4/.5 c5 g4/2 c4/1 | ' +
    'f4/2.5 e4/.5 f4 a4 | c5/.5 a5 a5/1.5 g5/.5 f5 e5 | f5/.5 a5 d5 f5 e5/1.5 eb5/.5 | d5/1 e5 c5 r/.5 c4/.5';
  // 左手の低音（2・6 小節めの装飾音 シ♭・ド♯ は、ペダルで残る低音）
  var BASS = bars('f2@0/5 | bb2@.875/2.125 f3@1/3 | c3@0/1 c3@1/2 a2@3/.5 c3@3.5/.5 | f3@0/1 c3@1/.5 d3@1.5/.5 c3@2/.5 bb2@2.5/.5 g2@3/.5 a2@3.5/.5 | ' +
    'f2@0/5 | c#3@.875/2.625 | d3@0/1.5 f3@1.5/.5 g3@2/1.5 a3@3.5/.5 | g3@0/2 c3@2/.5 d3@2.5/.5 bb2@3/.5 g2@3.5/.5');
  // 左手の和音の音
  var LHC = bars('c3@1/4 a3@1/4 | | | | c3@1/4 a3@1/4 | a3@1/4.5 | c4@1.5/2 |');
  // 左手の上の声（旋律をまねて追いかける、テノールの歌）
  var TEN = bars(' | d4@1/2 c4@3/.5 bb3@3.5/.5 | a3@0/1 bb3@1/.5 a3@1.5/.5 g3@2/1 f3@3/.5 g3@3.5/.5 | a3@0/1 g3@1/2 | | e4@1/3 | d4@0/1.5 c4@3.5/.5 | b3@0/.5 g4@.5/.5 a3@1/.5 b3@1.5/.5 c4@2/.5');
  // 右手の内声（旋律の下の音も）
  var INN = bars('f3@1/3 c4@1/3 | f4@1/4 | e4@1/2 c4@3/2 e4@3.5/.5 | f4@0/.5 c4@1/2 e4@1/2 c4@3/1 | ' +
    'f3@1/3 c4@1/3 | g4@1/3 a4@1/4.5 | ab4@1.5/.5 g4@2/.5 c5@2.5/.5 e4@3/.5 f#4@3.5/.5 | f4@0/2 e4@2/1');
  // 和音（筆の音・旅人の声・絵日記の曲が使う）。左手と内声から読んだもの
  var CH = 'F:4 F:1 Bb:2 FM7:0.5 Bb/F:0.5 F/C:1 C7:2 F/A:0.5 C:0.5 F:1 C7:3 ' +
    'F:4 F:1 A7/C#:3 Dm:1.5 Fm:0.5 C/G:1.5 F#dim7/A:0.5 G7:2 C:1 C7:1';

  // 楽譜の声部を鳴らす（曲の前の 1 拍は、楽譜と同じく弱起のドだけ）
  function raw(list, vel, o) { o = o || {}; return function (x) { if (x.intro) return []; var a = []; list.forEach(function (L) { (L[x.i] || []).forEach(function (q) { var v = typeof vel === 'function' ? vel(q) : vel; a.push([q[0], q[1] + (o.t || 0), q[2] * (o.len || 1), v * (q[0] % 4 === 0 ? 1.08 : 1)]); }); }); return a; }; }
  function quiet(f) { return function (x) { return x.intro ? [] : f(x); }; }
  // のばす楽器（チェロ・オルガン・弦）: のばしている間に、旋律が半音（短二度・長七度・短九度）の所へ来たら、そこで止める。
  // ピアノは楽譜のまま（音が消えていくので、楽譜どおりの にごりは やわらかい）
  function trim(f) {
    return function (x) {
      var ml = x.mel(0).concat(x.mel(-4).map(function (q) { return { b: q.b + 4, m: q.m, d: q.d }; }));
      return f(x).map(function (e) { var end = e[0] + e[2]; ml.forEach(function (q) { var iv = ((q.m - e[1]) % 12 + 12) % 12; if ((iv === 1 || iv === 11) && q.b > e[0] + 0.24 && q.b < end) end = q.b; }); e[2] = Math.max(0.25, end - e[0]); return e; });
    };
  }

  var song = {
    id: 'tracing', key: 'ヘ長調', maj: 65, tonic: 65, bpm: 54, meter: 4, bars: 8, intro: 0.25, g: 1, hook: [-1, 6], scale: [5, 7, 9, 10, 0, 2, 4],
    pick: [{ b: -1, m: 60, d: 1 }],
    // 混ぜ具合 [旋律, 伴奏] dB と、線の音 [点の音, 旅人の声] dB。遊ばせて測った「旋律の門が開いている間の 旋律−伴奏」が -2.3 dB だったので、旋律を少し上げる（一夜 -0.9・八夜 +1.4）
    mixb: [1.5, -0.5], line: [-8.5, 2],
    mel: MEL, ch: CH,
    parts: [
      // 音楽室のピアノ。左手（低音・和音・テノール）と、右手の内声
      P('ピアノの左手', 'felt', 0, 0.46, -0.12, 0.45, raw([BASS, LHC, TEN], function (q) { return q[1] < 50 ? 0.6 : 0.42; }), { lo: 1 }),
      P('ピアノの内声', 'felt', 0, 0.36, 0.06, 0.45, raw([INN], 0.4)),
      P('旋律', 'piano', 0, 0.6, 0.1, 0.5, gMel({ vel: 0.74, len: 1.04 }), { gate: 'mel' }),
      // リコーダー（旋律の重ね。光を拾うと開く）
      P('リコーダー', 'recorder', 0, 0.3, 0.24, 0.45, gMel({ vel: 0.6, len: 0.96 }), { gate: 'mel' }),
      P('旅人の声', 'child', 0, 0.36, -0.22, 0.5, gMel({ vel: 0.6 }), { gate: 'vox' }),
      // ねむっている時の、ゆっくりの鼓動（ドクン・ドクン。1 小節に二つ）
      P('鼓動', 'heart', 3, 0.32, 0, 0.3, quiet(gPerc([[0, 'heart', 0.56], [0.25, 'heart', 0.34], [2, 'heart', 0.46], [2.25, 'heart', 0.28]]))),
      // テノールの歌を、チェロでも
      P('チェロ', 'cello', 5, 0.3, 0.3, 0.45, trim(raw([TEN], 0.56)), { a: 0.12, r: 0.35 }),
      // 教室の足踏みオルガン（内声をのばして）
      P('オルガン', 'organ', 5, 0.15, -0.32, 0.4, trim(raw([INN], 0.5)), { a: 0.25, r: 0.4 }),
      // 夢の中のオルゴール（旋律の八度上）
      P('オルゴール', 'mbox', 8, 0.24, -0.38, 0.6, quiet(gMel({ t: 12, vel: 0.5 }))),
      // 鉄琴: 旋律の長い和音の音の上に、一つずつ
      P('鉄琴', 'glock', 12, 0.18, 0.42, 0.6, quiet(gDesc({ t: 12, v: 0.44, min: 1 }))),
      P('弦', 'strings', 12, 0.18, 0, 0.6, trim(raw([LHC, TEN, INN], 0.5)), { a: 0.6, r: 0.9 })
    ]
  };
  // 筆の音: ヘ長調の五音（ファ ソ ラ ド レ）。教室の午後の、窓からの風（低く、うすく）。足音は やわらかい所
  K.audio.addSong(song, { r: 174.61, s: [0, 2, 4, 7, 9], am: ['lowpass', 600, 0.016, 8], ams: 'wind', stp: 'soft', amk: [-14, 4.8], st: [900, 0.05, 0.03] });
  var st = (K.STAGES || []).filter(function (s) { return s.id === '18'; })[0]; if (st) st.tune = { ja: 'トロイメライ　シューマン', en: 'Träumerei, Schumann' };
})(typeof window !== 'undefined' ? window : globalThis);
