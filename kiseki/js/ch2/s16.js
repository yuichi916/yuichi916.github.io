// 二章 音楽室（id '16'）の曲。曲の id は景色の名前 'score'。K.audio.addSong(曲, 筆の音の高さ) で足す
//  「きらきら星」（フランスの古い歌。モーツァルト K.265 の主題）。ニ長調・80拍/分・4/4・14 小節（1 拍 0.75 秒）
//  ページの仕掛け（js/ch2/p16.js）と合わせてある: 拍の頭は紙の時刻 0.2＋0.75×n（前奏なしの拍 0 = 0.2 秒）。
//   0 小節め（0.2〜3.2 秒）= 先生のピアノの前奏（終わりの「ミミレー」）。1〜12 小節め（3.2 秒〜）= a b c c a b。シャボン玉（p16 の MEL）と同じ拍・同じ高さ。13 小節め = 終わりの和音
//  和音はモーツァルトの主題の低音（Mutopia KV265）にならう: 真ん中の c c は属音（ラ）の上で。
//   ただし二回めの c は、ベートーヴェンが飛び出す所（ソソ＝23.45 秒〜、「ジャジャジャジャーン」= ソソソ・ミ♭）なので、ピアノもつられてハ短調へ → ロ長調（ミ♭＝レ♯）→ A7 → ニ長調にもどる
//  大きさ: このページの光はみな音のある光なので、旋律の門は開かない（「旋律」はいつも 0.6）。それで旋律を大きめ・ピアノを小さめにして、遊んでいる間の「旋律 − 伴奏」を 0 dB 前後に（scratchpad m16 の part_probe16.py で測った）
//  声部は、光（シャボン玉）を続けて取るほど増える: ピアノ・たて笛 → 鼓動・オルガン → 木琴 → タンバリン・鉄琴 → みんなの歌
(function (root) {
  'use strict';
  var K = root.K; if (!K || !K.audio || !K.audio.addSong) return;
  var M = K.audio.mk, P = M.P, gPad = M.gPad, gMel = M.gMel, gPerc = M.gPerc, gDesc = M.gDesc, bassOf = M.bassOf;

  // 旋律（ニ長調。シャボン玉の音 = 60 + note、note = ドレミの段 + 2 と同じ高さ）
  var TW = 'r/4 | d4/1 d4 a4 a4 | b4 b4 a4/2 | g4/1 g4 f#4 f#4 | e4 e4 d4/2 | a4/1 a4 g4 g4 | f#4 f#4 e4/2 | a4/1 a4 g4 g4 | f#4 f#4 e4/2 | d4/1 d4 a4 a4 | b4 b4 a4/2 | g4/1 g4 f#4 f#4 | e4 e4 d4/2 | r/4';
  var CH = 'Em/G:1 A7:1 D:2 | D:4 | G/D:2 D:2 | A7/C#:2 Bm:2 | Em/G:1 A7:1 D:2 | D/A:2 A7:2 | D/A:2 A:2 | D/A:2 Cm:2 | B:2 A7:2 | D:4 | G/D:2 D:2 | A7/C#:2 Bm:2 | Em/G:1 A7:1 D:2 | D:4';

  function tones(c, lo, hi) { var out = [], m; for (m = lo; m <= hi; m++) if (c.pcs.indexOf(m % 12) >= 0) out.push(m); return out; }
  // その和音が終わる所で止める（次の和音の上に残さない）
  function clip(x, c, b, d) { var end = c.b + c.d - x.i * x.s.meter; return Math.max(0.12, Math.min(d, end - b + 0.04)); }
  function starts(x, c, b) { return Math.abs(c.b - x.i * x.s.meter - b) < 1e-6; }
  function fifth(c) { return c.pcs.length > 2 ? c.pcs[2] : (c.root + 7) % 12; }
  function rh(c) { return tones(c, 58, 71).slice(-3); } // 右手の和音: ド(C4)のあたり、旋律の下

  // 先生のピアノ: 左手の低音（1・3 拍）と右手の和音（2・4 拍）。終わりの a b は、右手が八分で分散（みんなで歌う所）
  var INTRO = [[0, 43, 0.95, 0.6], [0, [67, 71, 76], 0.95, 0.48], [1, 45, 0.95, 0.6], [1, [67, 73, 76], 0.95, 0.48], [2, 38, 1.9, 0.62], [2, 50, 1.9, 0.5], [2, [66, 69, 74], 1.9, 0.52]];
  var CODA = [[0, 38, 3.6, 0.62], [0, 50, 3.6, 0.5], [0, [62, 66, 69, 74], 3.6, 0.5]];
  function piano(x) {
    var a = [], k, c, t;
    if (x.i === 0) return INTRO; if (x.i === 13) return CODA;
    for (k = 0; k < 4; k++) {
      c = x.at(k); var st = starts(x, c, k), bs = bassOf(k === 2 && !st ? fifth(c) : c.bass, 40);
      if (k % 2 === 0 || st) a.push([k, bs, clip(x, c, k, x.v ? 1.9 : 0.95), k ? 0.54 : 0.64]);
      t = rh(c);
      if (x.v) { a.push([k, k % 2 ? t[1] : t[0], clip(x, c, k, 0.48), 0.36]); a.push([k + 0.5, t[2], clip(x, c, k + 0.5, 0.48), 0.32]); }
      else if (k % 2) a.push([k, t, clip(x, c, k, 0.85), 0.42]);
    }
    return a;
  }
  // 木琴: 旋律が二拍のばす所（2・4・6… 小節めの 3〜4 拍）で、和音の音を三つ上って こたえる。終わりの a b は、ほかの小節にも少し
  function xylo(x) {
    var i = x.i, l, c;
    if (i === 0) return [];
    if (i === 13) return [[0, 74, 0.4, 0.42], [0.25, 78, 0.4, 0.38], [0.5, 81, 0.4, 0.4], [0.75, 86, 0.9, 0.48]];
    if (i % 2 === 0) { c = x.at(2); l = tones(c, 74, 92); return [[2.5, l[0], 0.4, 0.4], [3, l[1], 0.4, 0.36], [3.5, l[2], 0.6, 0.44]]; }
    if (!x.v) return [];
    var c0 = x.at(1.5), c1 = x.at(3.5), l0 = tones(c0, 74, 92), l1 = tones(c1, 74, 92);
    return [[1.5, l0[1], 0.3, 0.3], [3.5, l1[2], 0.3, 0.32]];
  }
  // 鼓動: ドクン・ドクン（1・3 拍）。前奏では鳴らさない。終わりの和音の所は一つだけ
  var HEART = gPerc([[0, 'heart', 0.6], [0.36, 'heart', 0.36], [2, 'heart', 0.5], [2.36, 'heart', 0.3]]);
  function heart(x) { if (x.i === 0) return []; if (x.i === 13) return [[0, 60, 1, 0.5, { i: 'heart' }], [0.36, 60, 1, 0.3, { i: 'heart' }]]; return HEART(x); }
  // タンバリン（リズム合奏）: 前奏と終わりはお休み
  var TAMB = gPerc([[0, 'tamb', 0.55], [1, 'tamb', 0.28], [2, 'tamb', 0.45], [3, 'tamb', 0.28]], { b: [[0, 'tamb', 0.6], [1, 'tamb', 0.3], [1.5, 'tamb', 0.26], [2, 'tamb', 0.5], [3, 'tamb', 0.3], [3.5, 'tamb', 0.26]] });
  function tamb(x) { if (x.i === 0) return []; if (x.i === 13) return [[0, 60, 1, 0.55, { i: 'tamb' }]]; return TAMB(x); }

  var SONG = {
    id: 'score', key: 'ニ長調', maj: 62, tonic: 62, bpm: 80, meter: 4, bars: 14, intro: 0, g: 1, hook: [4, 12], vAt: 0.66, ctr: { step: 2, lo: 50, hi: 62 }, scale: [2, 4, 6, 7, 9, 11, 1],
    mel: TW,
    ch: CH,
    parts: [
      P('ピアノ', 'piano', 0, 0.27, -0.12, 0.35, piano),
      P('旋律', 'recorder', 0, 0.8, 0.12, 0.4, gMel({ t: 12, vel: 0.7 }), { gate: 'mel' }),
      P('旅人の声', 'child', 0, 0.36, -0.22, 0.45, gMel({ vel: 0.6 }), { gate: 'vox' }),
      P('鼓動', 'heart', 3, 0.34, 0, 0.3, heart),
      P('オルガン', 'organ', 3, 0.18, 0.22, 0.4, gPad({ n: 3, v: 0.5 }), { a: 0.12, r: 0.3 }),
      P('木琴', 'xylo', 5, 0.4, 0.34, 0.3, xylo),
      P('タンバリン', 'tamb', 8, 0.32, 0.36, 0.25, tamb),
      P('鉄琴', 'glock', 8, 0.24, -0.34, 0.5, gDesc({ t: 12, v: 0.42, min: 1 })),
      P('みんなの歌', 'choir', 12, 0.26, 0, 0.55, gMel({ vel: 0.5, len: 1 }), { a: 0.12, r: 0.4 })
    ]
  };
  // 筆の音（線を描く音）はニ長調の五音（レ ミ ファ♯ ラ シ）。音楽室の床は木。外の風は入れない
  K.audio.addSong(SONG, { r: 146.83, s: [0, 2, 4, 7, 9], am: null, ams: 'wind', stp: 'wood', amk: [0, 0], st: [700, 0.05, 0.04] });
})(typeof window !== 'undefined' ? window : globalThis);
