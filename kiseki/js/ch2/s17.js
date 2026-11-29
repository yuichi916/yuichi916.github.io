// 二章 お弁当（id '17'）の曲。曲の id は景色の名前 'bento'。K.audio.addSong(曲, 筆の音の高さ) で足す
// ドヴォルザーク「ユーモレスク」（8 つのユーモレスク Op.101 の第 7 曲）。原曲と同じ変ト長調・2/4。Poco lento e grazioso（八分 = 96。使った楽譜の ♩=48 と同じ）。
// ゲームの 1 拍 = 八分音符、1 小節（2/4）= 4 拍。A（1〜8 小節、いちばん有名な付点の節）＋ B（9〜16 小節、なかほどの節）の 16 小節で一めぐり（40 秒）。
// 旋律は flutetunes.com の楽譜（ト長調に移したもの）と MIDI で、音の高さと出だしを 1 音ずつたしかめた（89 音、ちがい 0。装飾音はのぞく）。
// 和音は、その楽譜のフルート三重奏の伴奏から読んで組んだもの（ドヴォルザークのピアノ譜とは、まだくらべていない）。
// 原曲は付点を「十六分・三十二分休符・三十二分」で書くので、付点の長い音は短めに切って、はずむように鳴らす。
// 和音は、付点の長い音が和音に入るように 6 の和音（Gb6・Cb6）を使い、IV の和音（Cb）の上の旋律の「ファ（#4）」の所だけ Db7/Cb にして、ぶつけない。
// 声部: ピアノ（左手の低音と右手の和音を交互に。原曲の伴奏の形）とリコーダーの旋律から。光を続けて拾うと、低音と鼓動、オルガンの対旋律と竪琴、
// カスタネット・タンバリン・トライアングル、鉄琴と二本めのリコーダー、の順に増える
(function (root) {
  'use strict';
  var K = root.K; if (!K || !K.audio || !K.audio.addSong) return;
  var M = K.audio.mk, P = M.P, gPad = M.gPad, gArp = M.gArp, gPerc = M.gPerc, gMel = M.gMel, gCtr = M.gCtr, gDesc = M.gDesc, bassOf = M.bassOf;
  function semi(a, b) { var iv = ((a - b) % 12 + 12) % 12; return iv === 1 || iv === 11; }
  // 拍 b から d 拍の間に鳴る旋律の音と、半音（短二度・長七度・短九度）になる音をのぞく
  function safe(x, b, d, ms) { var ml = x.mel(0).filter(function (q) { return q.b < b + d - 1e-6 && q.b + q.d > b + 1e-6; }); return ms.filter(function (m) { return !ml.some(function (q) { return semi(q.m, m); }); }); }
  // 旋律: 付点の長い音（.75 拍）は 4 分の 3 に切ってはずませ、短い音（三十二分）は少し弱く。のばす音（1 拍以上）は、ほぼそのまま
  function melG(t, vel) { return function (x) { return x.mel(0).map(function (q) { var d = q.d >= 1 ? q.d * 0.93 : q.d * 0.75, v = vel * (q.d <= 0.25 ? 0.82 : 1) * (q.b === 0 ? 1.1 : 1); return [q.b, q.m + t, d, v]; }); }; }
  // ピアノ: 表の拍（0・2）に左手の低音、裏の拍（1・3）に右手の和音（原曲の伴奏と同じ、ブン・チャッ）。同じ和音の 2 拍めの低音は 5 度
  function piano(x) {
    var a = [], b, c, c0 = x.at(0), pc, ms;
    for (b = 0; b < 4; b++) {
      c = x.at(b);
      if (b % 2 === 0) { pc = b && c === c0 ? (c.bass !== c.root ? c.root : c.pcs[2]) : c.bass; a.push([b, bassOf(pc, 42), 0.9, b ? 0.52 : 0.64]); }
      else { ms = safe(x, b, 0.55, c.vo.slice(-3)); if (ms.length) a.push([b, ms, 0.5, 0.4]); }
    }
    return a;
  }
  // 低音: 表の拍（0・2）に和音の低音。裏の拍で低音の変わる和音になったら（Db/F → Ebm、Cdim7 → Db7 など）、そこでも鳴らす
  function bassL(lo) { return function (x) { var a = [], b, c, pv = -1, lb = -9; for (b = 0; b < 4; b++) { c = x.at(b); if (b === 2 && lb === 1 && c === x.at(1)) continue; if (b % 2 === 0 || (c !== x.at(b - 1) && c.bass !== pv)) { a.push([b, bassOf(c.bass, lo), 0.9, b === 0 ? 0.78 : b === 2 ? 0.6 : 0.52]); pv = c.bass; lb = b; } } return a; }; }
  // 対旋律の音は、途中で和音が変わって和音の外の音になる所で止める（次の和音の上に残して、半音でぶつけない）
  function hold(f) { return function (x) { return f(x).map(function (e) { var d = e[2]; x.ch.forEach(function (c) { if (c.b > e[0] + 1e-6 && c.b < e[0] + d - 1e-6 && c.pcs.indexOf(((e[1] % 12) + 12) % 12) < 0) d = c.b - e[0] - 0.04; }); return [e[0], e[1], d, e[3]]; }); }; }
  // 高すぎる音は一つ下の八度へ（鉄琴の飾りが、耳に痛い高さまで上がらないように）
  function cap(f, top) { return function (x) { return f(x).map(function (e) { return e[1] > top ? [e[0], e[1] - 12, e[2], e[3]] : e; }); }; }
  var MEL = 'gb4/.75 ab4/.25 gb4/.75 ab4/.25 bb4/.75 db5/.25 eb5/.75 db5/.25 | gb5/.75 f5/.25 ab5/.75 gb5/.25 f5/.75 ab5/.25 gb5/.75 eb5/.25 | db5/.75 db5/.25 eb5/.75 db5/.25 gb5/.75 eb5/.25 db5/.75 bb4/.25 | ab4/4 | ' +
    'gb4/.75 ab4/.25 gb4/.75 ab4/.25 bb4/.75 db5/.25 eb5/.75 db5/.25 | gb5/.75 f5/.25 ab5/.75 gb5/.25 f5/.75 ab5/.25 gb5/.75 eb5/.25 | db5/.75 db5/.25 gb5/.75 gb4/.25 ab4/1 db5/1 | gb4/3 r/1 | ' +
    'bb4/1 bb5/.75 ab5/.25 ab5/1 gb5/1 | gb5/1 f5/.75 eb5/.25 eb5/1 db5/1 | db5/1 cb5/.5 eb5/.5 db5/1 cb5/1 | bb4/.5 ab4/.5 gb4/2 gb4/.5 ab4/.5 | ' +
    'bb4/1 bb5/.75 ab5/.25 ab5/1 gb5/1 | gb5/1 f5/.75 eb5/.25 eb5/1 db5/1 | db5/.5 cb5/.5 db5/.5 eb5/.5 bb4/.5 ab4/.5 bb4/.5 cb5/.5 | bb4/1 a4/2 ab4/1';
  var CH = 'Gb6:4 | Cb6:2 Db7/Cb:1 Cb6:1 | Gb6:2 Ebm7:2 | Abm7:2 Db7:2 | Gb6:4 | Cb6:2 Db7/Cb:1 Cb6:1 | Gb/Db:2 Db7:2 | Gb:4 | ' +
    'Gb:2 Db/F:1 Ebm:1 | Cb:1 Db7/Cb:1 Eb7/G:2 | Abm7:2 Db7:2 | Gb:4 | Gb:2 Db/F:1 Ebm:1 | Cb:1 Db7/Cb:1 Eb7/G:2 | Abm7:1 Db7:1 Gb:2 | Gb:1 Cdim7:2 Db7:1';
  K.audio.addSong({
    id: 'bento', key: '変ト長調', maj: 66, tonic: 66, bpm: 96, meter: 4, bars: 16, intro: 0, g: 1, hook: [0, 4], ctr: { step: 2, lo: 53, hi: 65 }, scale: [6, 8, 10, 11, 1, 3, 5],
    mel: MEL, ch: CH,
    // 線の音の大きさの直し（dB）[点の音, 旅人の声]。audio.js の LINE_G と同じ意味（いまの lineG は LINE_G しか読まないので、まだ効かない）。
    // 2026-11-29 に遊ばせて測った伴奏との差: 点 −4.5 dB（一章は −12〜−15）。旅人の声は、声部の大きさ（0.62）のほうで一章（−12〜−14）にそろえた
    line: [-8, 0],
    parts: [
      P('ピアノ', 'piano', 0, 0.44, -0.12, 0.35, piano),
      P('下地', 'strings', 0, 0.16, 0, 0.5, gPad({ n: 3, v: 0.5 }), { a: 0.5, r: 0.6 }),
      P('旋律', 'recorder', 0, 0.85, 0.12, 0.4, melG(0, 0.74), { gate: 'mel' }),
      P('旋律の木琴', 'xylo', 0, 0.46, 0.26, 0.3, melG(12, 0.62), { gate: 'mel' }),
      P('旅人の声', 'child', 0, 0.62, -0.22, 0.45, gMel({ vel: 0.6 }), { gate: 'vox' }),
      P('低音', 'bass', 3, 0.46, 0, 0.2, bassL(34), { lo: 1 }),
      P('鼓動', 'heart', 3, 0.36, 0, 0.3, gPerc([[0, 'heart', 0.6], [0.44, 'heart', 0.36], [2, 'heart', 0.5], [2.44, 'heart', 0.3]])),
      P('オルガン', 'organ', 5, 0.24, -0.34, 0.4, hold(gCtr({ v: 0.55 })), { a: 0.04, r: 0.12 }),
      P('竪琴', 'harp', 5, 0.26, 0.36, 0.45, gArp([[0.5, 1, 0.36], [1.5, 2, 0.32], [2.5, 1, 0.34], [3.5, 3, 0.3]], { lo: 54, len: 0.9, b: [[0, 0, 0.36], [0.5, 1, 0.3], [1, 2, 0.34], [1.5, 3, 0.3], [2, 1, 0.34], [2.5, 2, 0.3], [3, 3, 0.32], [3.5, 2, 0.28]] })),
      P('カスタネット', 'wood', 8, 0.24, 0.3, 0.2, gPerc([[0, 'woodL', 0.5], [0.75, 'wood', 0.26], [1, 'wood', 0.38], [2, 'woodL', 0.44], [2.75, 'wood', 0.26], [3, 'wood', 0.38]], { b: [[0, 'woodL', 0.52], [0.75, 'wood', 0.28], [1, 'wood', 0.4], [1.75, 'wood', 0.24], [2, 'woodL', 0.46], [2.75, 'wood', 0.28], [3, 'wood', 0.4], [3.75, 'wood', 0.24]] })),
      P('タンバリン', 'tamb', 8, 0.24, -0.3, 0.2, gPerc([[2, 'tamb', 0.44], [3.5, 'tamb', 0.2]])),
      P('トライアングル', 'tri', 8, 0.2, 0.42, 0.4, gPerc([[0, 'tri', 0.45]], { every: 2 })),
      P('鉄琴', 'glock', 12, 0.2, 0.4, 0.55, cap(gDesc({ t: 12, v: 0.45, min: 0.75 }), 93)),
      P('二本めの笛', 'recorder', 12, 0.24, 0.44, 0.5, gDesc({ t: 0, v: 0.5, min: 0.75 }))
    ]
  }, { r: 184.997, s: [0, 2, 4, 7, 9], am: ['lowpass', 520, 0.02, 6], ams: 'wind', stp: 'soft', amk: [-14, 4], st: [900, 0.05, 0.03] });
  var st = (K.STAGES || []).filter(function (s) { return s.id === '17'; })[0];
  if (st) st.tune = { ja: 'ユーモレスク　ドヴォルザーク', en: 'Humoresque, Dvořák' };
})(typeof window !== 'undefined' ? window : globalThis);
