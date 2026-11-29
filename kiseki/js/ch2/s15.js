// 二章 フラットランド（id '15'）の曲。曲の id は景色の名前 'graph'。K.audio.addSong(曲, 筆の音の高さ) で足す
// ゴセック「ガヴォット」（オペラ『ロジーヌ』1786 年から。ニ長調・2/2）。三時間目の数学、図形の国
//   旋律は、主題 A（1〜8 小節）と、つづきの B（17〜24 小節）の 16 小節。8notes の公開の楽譜（MIDI）の音を、ニ長調へ移して写した
//   1 小節 2 秒（四分＝120）。光は 2 秒ごとなので、どの光も小節の 2 拍め（「レ レ' レ」の高いレの所）あたりに乗る。16 小節（32 秒）で一回り、ページ（37 秒）の終わりで頭へ戻る
//   伴奏は学校のピアノの「ズン・チャッ」。光をつづけて拾うと、オルガン・鼓動 → 鍵盤ハーモニカふうの対旋律・木琴 → 鉄琴・トライアングル → 合奏の弦
(function (root) {
  'use strict';
  var K = root.K; if (!K || !K.audio || !K.audio.addSong) return;
  var M = K.audio.mk, P = M.P, gPad = M.gPad, gArp = M.gArp, gPerc = M.gPerc, gMel = M.gMel, gCtr = M.gCtr, gDesc = M.gDesc, bassOf = M.bassOf;
  // 主題 A（1〜8 小節）: ラシラファ# ソラソミ｜レ（ド#）レ' レ — ／ ソラソミ ファ#ソファ#レ｜ミ（ソ#）ラ ラ —
  var GA = 'a5/.5 b5 a5 f#5 g5 a5 g5 e5 | d5/.875 c#6/.125 d6/1 d5 r | g5/.5 a5 g5 e5 f#5 g5 f#5 d5 | e5/.875 g#5/.125 a5/1 a4 r | ' +
    'a5/.5 b5 a5 f#5 g5 a5 g5 e5 | d5/.875 c#6/.125 d6/1 d5 r | f#5/1 d5/.5 b4 d5/1 b4/.5 g#4 | a4/.875 g#5/.125 a5/1 a4 r';
  // つづき B（17〜24 小節）: 二つずつ上がって、下がって、主音のレへ
  var GB = 'e5/.5 g5 f#5 a5 g5 f#5 e5 d5 | c#5/1 e5 g5 r | f#5/.5 a5 g5 b5 a5 g5 f#5 e5 | d5/1 f#5 a5 r | ' +
    'b5/.5 a5 a5 g5 g5 f#5 f#5 e5 | e5/1 g5 b5 r | a5/.5 f#5 c#5 d5 g5 e5 b4 c#5 | d5/.875 c#6/.125 d6/1 d5 r';
  // 和音（同じ楽譜の伴奏から。B の 1・3・5 小節めだけ、拍の旋律の音が和音に入るように 1 拍ずつ変えた）。1 小節 4 拍
  var GCH = 'D:2 A7 D:4 A7/C#:2 D A:4 D:2 A7 D:4 Bm/D:2 E7 A:2 A7 ' +
    'A7/C#:1 D A7/E:2 A7/C# A7 D:1 G D/A:2 D:4 G:1 D/F# Em Bm Em:4 D/A:2 A7 D:4';
  // ピアノの左手: 1・3 拍めに低音（同じ和音が続く時は 3 拍めを五度に）、2・4 拍めに和音
  function oompah(x) {
    var a = [], b, c, c0 = x.at(0);
    for (b = 0; b < 4; b++) {
      c = x.at(b);
      if (b % 2 === 0) a.push([b, b === 2 && c === c0 && c.bass === c.root ? bassOf((c.root + 7) % 12, 38) : bassOf(c.bass, 38), 0.9, b ? 0.62 : 0.74]);
      else a.push([b, c.vo.slice(-3), 0.42, 0.4]);
    }
    if (x.v) a.push([3.5, x.at(3.5).vo.slice(-3), 0.3, 0.3]);
    return a;
  }
  K.audio.addSong({
    id: 'graph', key: 'ニ長調', maj: 62, tonic: 62, bpm: 120, meter: 4, bars: 16, intro: 0, g: 0.88, hook: [0, 8], ctr: { step: 2, lo: 54, hi: 66 }, scale: [2, 4, 6, 7, 9, 11, 1],
    mel: GA + ' | ' + GB,
    ch: GCH,
    parts: [
      P('ピアノ', 'piano', 0, 0.42, -0.12, 0.35, oompah),
      P('旋律', 'piano', 0, 0.5, 0.08, 0.4, gMel({ vel: 0.72, len: 0.8 }), { gate: 'mel' }),
      P('旋律の笛', 'recorder', 0, 0.36, 0.2, 0.45, gMel({ vel: 0.6, len: 0.85 }), { gate: 'mel' }),
      P('旅人の声', 'child', 0, 0.42, -0.22, 0.45, gMel({ vel: 0.6 }), { gate: 'vox' }),
      P('オルガン', 'organ', 3, 0.14, 0, 0.35, gPad({ n: 3, v: 0.5 }), { a: 0.15, r: 0.3 }),
      P('鼓動', 'heart', 3, 0.34, 0, 0.3, gPerc([[0, 'heart', 0.6], [0.34, 'heart', 0.36], [2, 'heart', 0.5], [2.34, 'heart', 0.3]])),
      P('対旋律', 'clar', 5, 0.24, 0.34, 0.35, gCtr({ v: 0.6 })),
      P('木琴', 'xylo', 5, 0.26, -0.36, 0.3, gArp([[0.5, 1, 0.42], [1.5, 2, 0.36], [2.5, 1, 0.4], [3.5, 2, 0.36]], { lo: 62, len: 0.4, b: [[0.5, 1, 0.42], [1, 2, 0.3], [1.5, 3, 0.36], [2.5, 1, 0.4], [3, 2, 0.3], [3.5, 3, 0.36]] })),
      P('鉄琴', 'glock', 8, 0.2, 0.42, 0.5, gDesc({ t: 12, v: 0.46, min: 1 })),
      P('トライアングル', 'tri', 8, 0.22, -0.3, 0.4, gPerc([[0, 'tri', 0.46]], { b: [[0, 'tri', 0.46], [2, 'tri', 0.28]] })),
      P('ウッドブロック', 'wood', 8, 0.22, 0.3, 0.3, gPerc([[1, 'wood', 0.42], [3, 'wood', 0.4]], { b: [[1, 'wood', 0.42], [1.5, 'wood', 0.26], [3, 'wood', 0.4], [3.5, 'wood', 0.26]] })),
      P('合奏の弦', 'strings', 12, 0.2, 0, 0.55, gPad({ n: 3, v: 0.46 }), { a: 0.4, r: 0.6 })
    ]
  }, { r: 146.83, s: [0, 2, 4, 7, 9], am: null, ams: 'wind', stp: 'soft', amk: [0, 0], st: [1100, 0.04, 0.025] });
  // 筆の音はニ長調の五音（レミファ#ラシ）。足音は紙の上（ほかの二章のページと同じ、やわらかい足音・環境音なし。st が無いと足音の所で止まる）
  var st = (K.STAGES || []).filter(function (s) { return s.id === '15'; })[0];
  if (st) st.tune = { ja: 'ガヴォット　ゴセック', en: 'Gavotte, Gossec' };
})(typeof window !== 'undefined' ? window : globalThis);
