// 二章 余白（id '13'）の曲。曲の id は景色の名前 'note'。K.audio.addSong(曲, 筆の音の高さ) で足す
// 「メヌエット ト長調」ペツォールト（BWV Anh.114、『アンナ・マグダレーナ・バッハの音楽帳』）。前半の 16 小節（いちばん知られた所）を一めぐりに
//   楽譜: Mutopia Project「Menuet in G」BWV Anh.114（Bach-Gesellschaft 版、Allen Garvin 入力、パブリックドメイン）
//   旋律（右手）と左手は、その楽譜のまま（飾りの音＝モルデント・前打音だけ省く）。和音の名前は、左手の音から読んだもの
//   ト長調・3/4・80 拍/分（16 小節＝36 秒。十二夜の曲と同じ拍の格子なので、光（シャボン玉）の置き場所は変わらない）
//   ページの 35.8 秒のチャイムの所で、ちょうど 16 小節めの終わりの G（ト長調の主和音）に着く
//   学校の音: ピアノ（右手＝旋律・左手＝本物の左手）・リコーダー・木琴の「ずん・ちゃっ・ちゃっ」・オルガン・鉄琴・トライアングル
(function (root) {
  'use strict';
  var K = root.K; if (!K || !K.audio || !K.audio.addSong) return;
  var M = K.audio.mk, P = M.P, gMel = M.gMel, gPerc = M.gPerc, gDesc = M.gDesc;

  // 右手（旋律）。1 拍＝四分音符、1 小節 3 拍
  var MEL = 'd5/1 g4/.5 a4 b4 c5 | d5/1 g4 g4 | e5/1 c5/.5 d5 e5 f#5 | g5/1 g4 g4 | c5/1 d5/.5 c5 b4 a4 | b4/1 c5/.5 b4 a4 g4 | f#4/1 g4/.5 a4 b4 g4 | a4/3 | ' +
    'd5/1 g4/.5 a4 b4 c5 | d5/1 g4 g4 | e5/1 c5/.5 d5 e5 f#5 | g5/1 g4 g4 | c5/1 d5/.5 c5 b4 a4 | b4/1 c5/.5 b4 a4 g4 | a4/1 b4/.5 a4 g4 f#4 | g4/3';
  // 和音（左手の音から読んだもの。経過の音は和音に入れない）。分散・対旋律・絵日記の間の曲（clearSongOf の低い弦）が使う
  var CH = 'G:3 G/B:3 C:3 G/B:3 Am:1 D/A:2 G:1 Am7/G:2 D:1 G/B:1 G:1 D:3 ' +
    'G/B:3 G:3 C:3 G/B:1 C:.5 G/B:1.5 Am:1 D/A:1 D/F#:1 G:1 C/G:1 G/B:1 Am/C:1 G/D:1 Dsus4:1 G:3';
  // 左手（楽譜のまま）。[拍, 音（MIDI）, 長さ]
  var LH = [
    [[0, [55, 59, 62], 2], [2, 57, 1]], [[0, 59, 3]], [[0, 60, 3]], [[0, 59, 3]], [[0, 57, 3]], [[0, 55, 3]], [[0, 62, 1], [1, 59, 1], [2, 55, 1]], [[0, 62, 1], [1, 50, 0.5], [1.5, 60, 0.5], [2, 59, 0.5], [2.5, 57, 0.5]],
    [[0, 59, 2], [2, 57, 1]], [[0, 55, 1], [1, 59, 1], [2, 55, 1]], [[0, 60, 3]], [[0, 59, 1], [1, 60, 0.5], [1.5, 59, 0.5], [2, 57, 0.5], [2.5, 55, 0.5]], [[0, 57, 2], [2, 54, 1]], [[0, 55, 2], [2, 59, 1]], [[0, 60, 1], [1, 62, 1], [2, 50, 1]], [[0, 55, 2], [2, 43, 1]]
  ];
  function clip(x, c, b, d) { var end = c.b + c.d - x.i * x.s.meter; return Math.max(0.12, Math.min(d, end - b + 0.04)); }
  // 左手: 2 回め（ページの後半）は、拍の頭の音に 1 オクターブ下を重ねる
  function leftHand(x) {
    return LH[x.i].map(function (q) { var m = q[1], v = q[0] === 0 ? 0.62 : 0.5; if (x.v && q[0] === 0 && !m.length && m - 12 >= 40) m = [m - 12, m]; return [q[0], m, q[2] * 0.98, v]; });
  }
  // 木琴の「ちゃっ・ちゃっ」: 2 拍めと 3 拍めに、旋律の下の和音（上の 3 音）を短く
  function pahPah(x) {
    var a = []; [1, 2].forEach(function (b) { var c = x.at(b); a.push([b, c.vo.slice(-3), clip(x, c, b, 0.5), b === 1 ? 0.44 : 0.36]); });
    if (x.v) { var c = x.at(2.5); a.push([2.5, c.vo.slice(-2), clip(x, c, 2.5, 0.4), 0.28]); }
    return a;
  }
  // 下のパート（学校の合奏の「下」）: 旋律の 3 度下を、音階の音で一緒に動く。拍の頭で 3 度下が和音にない時は、和音の音（3〜9 半音下）へ。
  //   拍の裏で、和音の音と半音になる経過の音は吹かず、前の音をのばす。同じ音が続く所は一つにつなぐ（オルガンらしく）
  function pc(m) { return ((m % 12) + 12) % 12; }
  function lowPart(x) {
    var sc = x.s.scale, out = [];
    function down(m, k) { var r = m; while (k > 0) { r--; if (sc.indexOf(pc(r)) >= 0) k--; } return r; }
    x.mel(0).forEach(function (q) {
      var c = x.at(q.b), ps = c.pcs, m = down(q.m, 2), k, last = out[out.length - 1], tied = last && Math.abs(last[0] + last[2] - q.b) < 1e-6;
      if (q.b % 1 === 0 && ps.indexOf(pc(m)) < 0) for (k = 3; k <= 9; k++) if (ps.indexOf(pc(q.m - k)) >= 0) { m = q.m - k; break; }
      if (ps.indexOf(pc(m)) < 0 && ps.some(function (p) { var d = Math.abs(p - pc(m)); return d === 1 || d === 11; })) { if (tied) last[2] += q.d; return; }
      if (tied && last[1] === m) { last[2] += q.d; return; }
      out.push([q.b, m, q.d, q.b % 1 === 0 ? 0.56 : 0.48]);
    });
    return out.map(function (e) { return [e[0], e[1], e[2] * 0.95, e[3]]; });
  }

  // チャイム（ページの fx 'chime'、35.8 秒）は、ちょうど 16 小節めの終わりの G に重なる。そのあとの二めぐりめは、鼓動のほかは だまる（授業の終わり）
  var st = (K.STAGES || []).filter(function (s) { return s.id === '13'; })[0];
  function chimeT() { var f = st && (st.fx || []).filter(function (q) { return q[1] === 'chime'; })[0]; return f ? f[0] : 1e9; }
  function rest(gen) { return function (x) { var S = K.state, sim = S && S.screen === 'play' && S.stage === st && S.sim; if (x.pass >= 1 && sim && sim.stageT() > chimeT() - 1.5) return []; return gen(x); }; }

  var SONG = {
    id: 'note', key: 'ト長調', maj: 67, tonic: 67, bpm: 80, meter: 3, bars: 16, intro: 0, g: 1, hook: [0, 6], vAt: 0.5, scale: [7, 9, 11, 0, 2, 4, 6],
    mel: MEL, ch: CH,
    parts: [
      P('左手', 'piano', 0, 0.44, -0.14, 0.3, rest(leftHand), { lo: 1 }),
      P('旋律', 'piano', 0, 0.5, 0.08, 0.35, rest(gMel({ vel: 0.7 })), { gate: 'mel' }),
      P('旋律の笛', 'recorder', 0, 0.32, 0.2, 0.4, rest(gMel({ vel: 0.6, len: 0.92 })), { gate: 'mel' }),
      P('旅人の声', 'child', 0, 0.36, -0.22, 0.45, gMel({ vel: 0.6 }), { gate: 'vox' }),
      P('鼓動', 'heart', 3, 0.3, 0, 0.3, gPerc([[0, 'heart', 0.56], [0.375, 'heart', 0.32]])),
      P('木琴', 'marimba', 3, 0.3, 0.3, 0.3, rest(pahPah)),
      P('下のパート', 'organ', 5, 0.2, -0.32, 0.4, rest(lowPart), { a: 0.04, r: 0.14 }),
      P('鉄琴', 'glock', 8, 0.17, 0.4, 0.55, rest(gDesc({ t: 12, v: 0.42, min: 1 }))),
      P('トライアングル', 'tri', 8, 0.16, -0.4, 0.45, rest(gPerc([[0, 'tri', 0.4]], { every: 2 }))),
      P('二本めの笛', 'recorder', 12, 0.22, 0.36, 0.45, rest(gDesc({ t: 0, v: 0.46, min: 0.5 })))
    ]
  };
  // 筆の音: ト（G）の五音。足音・環境の音も（足音の出来事は th.st が要る）。教室なので外の風の音は消す
  K.audio.addSong(SONG, { r: 196.00, s: [0, 2, 4, 7, 9], am: null, ams: 'wind', stp: 'soft', amk: [0, 0], st: [1100, 0.04, 0.025] });
  if (st) st.tune = { ja: 'メヌエット ト長調　ペツォールト', en: 'Minuet in G, Petzold' };
})(typeof window !== 'undefined' ? window : globalThis);
