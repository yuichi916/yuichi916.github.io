// 絵日記の赤ペン: その夜の「てん」（点数）。せん・あかり・ぶじ・げいじゅつ・まきもどし を 20 点ずつ、100 てんまで。
// 「てん」は、ミチが線をかく人につけた名前でもある。点数は、てんが赤ペンでつける（交換日記の返事といっしょに）
// 画面には触らない（tests から node で呼べる）
(function (root) {
  'use strict';
  var K = root.K;
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  // げいじゅつの手本: 人に近い自動操作で引いた、その夜の線の形（J: 曲がりの多さ、sd: 高さの広がり px）。tests/art_probe.mjs で測った
  var REF = { 1: [3.6, 110], 2: [3.6, 127], 3: [4.8, 112], 4: [2.9, 82], 5: [11.2, 101], 6: [5.3, 79], 7: [0.9, 107], 8: [4.0, 108], 9: [2.7, 95], 10: [3.9, 109], 11: [3.0, 108], 12: [2.9, 107] };
  K.ARTREF = REF;
  // 線の形: 8px ごとの高さから、曲がりの多さ（二階差の平均。ぶつかってはじかれた所は数えない）と、高さの広がり
  K.lineShape = function (sim) {
    var X1 = Math.min(sim.goalX, sim.penX()), ys = [], X, v, i, jag = 0, nj = 0, s1 = 0, s2 = 0, n = 0;
    for (X = 0; X <= X1; X += 8) { v = sim.trailAt(X); ys.push(v == null || v === Infinity || sim.isHole(X) ? null : v); }
    for (i = 1; i < ys.length - 1; i++) { if (ys[i - 1] == null || ys[i] == null || ys[i + 1] == null) continue; var d2 = Math.abs(ys[i + 1] - 2 * ys[i] + ys[i - 1]); if (d2 > 60) continue; jag += d2; nj++; }
    for (i = 0; i < ys.length; i++) if (ys[i] != null) { s1 += ys[i]; s2 += ys[i] * ys[i]; n++; }
    return { J: nj ? jag / nj : 0, sd: n ? Math.sqrt(Math.max(0, s2 / n - (s1 / n) * (s1 / n))) : 0 };
  };
  // 0〜1 を、赤ペンのしるしに（2 ◎ はなまる・1 ○・0 △）
  K.gradeMark = function (v) { return v >= 0.9 ? 2 : v >= 0.6 ? 1 : 0; };
  // rw: その夜（はじめから）に紙を巻き戻した回数。why: 巻き戻したわけごとの回数（いちばん多いわけを、ひとことに使う）
  K.grade = function (sim, st, rw, why) {
    var tr = sim.traces || [], i, sen = 0;
    // せん: 図鑑の線をなぞれたか（よくできた 1、できた 0.75、とちゅうまで は なぞれた割合の分だけ）
    for (i = 0; i < tr.length; i++) { var t = tr[i]; sen += t.st === 2 ? (t.grade >= 2 ? 1 : 0.75) : 0.8 * Math.min(0.55, t.r || 0); }
    sen = tr.length ? sen / tr.length : 1;
    // あかり: 旅人に通した光（夜の光の 85% で満点）
    var n = (st.stars || []).length, akari = n ? cl(sim.got / (0.85 * n)) : 1;
    // ぶじ: ぶつからなかったか（一回で 3 分の 1 ずつ減る）
    // 二章: 道の上の物に当たった数（obsHits）は、点が当たった数の半分の重さ
    var oh = sim.obsHits || 0, buji = cl(1 - 0.34 * Math.max(0, (sim.hits || 0) - oh) - 0.15 * oh);
    // げいじゅつ: 線ののびやかさ（高さを使ったか）と、いきいき（曲がりの多さ）。手本の線で満点
    var sh = K.lineShape(sim), rf = REF[st.id] || [3.5, 100], aH = cl(sh.sd / (0.9 * rf[1])), aK = cl(sh.J / (0.75 * rf[0])), art = 0.5 * aH + 0.5 * aK;
    // まきもどし: 紙を巻き戻さずに最後まで行けたか（0 回で満点、1 回 0.7、2 回 0.45、あとは 0.1 ずつ減って 0.15 まで）
    rw = rw || 0; var maki = rw <= 0 ? 1 : rw === 1 ? 0.7 : rw === 2 ? 0.45 : Math.max(0.15, 0.45 - 0.1 * (rw - 2));
    var tr0 = 0; for (i = 0; i < tr.length; i++) if (tr[i].st !== 2) tr0++;
    return { ch: st.ch || 1, obsH: oh, sen: sen, akari: akari, buji: buji, art: art, maki: maki, aH: aH, aK: aK, rw: rw, why: why || null, trMiss: tr0, total: Math.round(20 * (sen + akari + buji + art + maki)), J: sh.J, sd: sh.sd };
  };
  // 赤ペンのひとこと: いちばん低い所を、どうすれば上がるか（つぎに何をすればいいか、が分かる言い方で）。全部 ◎ ならほめる
  //   げいじゅつは、高さの広がり（aH）と曲がりの多さ（aK）の低いほうを言う。まきもどしは、いちばん多かったわけの直し方を言う
  K.HINT = {
    sen: ['「せん」は、えんぴつの線に 点を かさねて なぞると 上がるよ。', '"Line" rises if the dot rides the pencil line.'],
    sen2: ['「せん」は、線から はみださずに なぞりきると はなまる。', '"Line": stay on the pencil line all the way.'],
    akari: ['「あかり」は、金の光の まんなかへ 点を 通すと 上がるよ。', '"Light" rises if the dot goes through each light.'],
    iki: ['「いき」は、シャボン玉に 点を 通して、ぱちんと わると 上がるよ。', '"Breath" rises if the dot pops the soap bubbles.'],
    buji: ['「ぶじ」は、赤い しるしを 早めに 上か 下へ よけると 上がるよ。', '"Safe" rises if you dodge red marks early.'],
    bujiB: ['「ぶじ」は、道の上の物の 少し手前で ドクンと 跳ぶと 上がるよ。', '"Safe" rises if you thump a little before things on the road.'],
    artH: ['「げいじゅつ」は、上から 下まで 紙を 大きく つかうと 上がるよ。', '"Art" rises if you use the page, top to bottom.'],
    artK: ['「げいじゅつ」は、小さな 波を まぜて くねくね かくと 上がるよ。', '"Art" rises if you add little waves.'],
    maki: ['「まきもどし」は、巻き戻さずに 最後まで 行くと はなまる。', '"Rewind": reach the end without rewinding.'],
    makiW: ['「まきもどし」を へらすには: ', 'To rewind less: '],
    all: ['ぜんぶ はなまる。', 'Flowers all round.']
  };
  K.gradeHint = function (g) {
    var L = [['sen', g.sen], ['akari', g.akari], ['buji', g.buji], ['art', g.art], ['maki', g.maki]], i, lo = null;
    for (i = 0; i < L.length; i++) if (L[i][1] < 0.9 && (!lo || L[i][1] < lo[1] - 1e-6)) lo = L[i];
    if (!lo) return { k: null, t: K.HINT.all };
    var k = lo[0], t;
    if (k === 'sen') t = g.trMiss ? K.HINT.sen : K.HINT.sen2;
    else if (k === 'art') t = g.aH <= g.aK ? K.HINT.artH : K.HINT.artK;
    else if (k === 'maki') { var w = null, n = 0, r; for (r in g.why || {}) if (g.why[r] > n) { n = g.why[r]; w = r; } var f = w && K.X && K.X.fail && K.X.fail[w]; t = f ? [K.HINT.makiW[0] + f[2], K.HINT.makiW[1] + f[3]] : K.HINT.maki; }
    else if (k === 'buji' && g.obsH && g.obsH * 2 >= 1) t = K.HINT.bujiB;
    else if (k === 'akari' && g.ch === 2) t = K.HINT.iki;
    else t = K.HINT[k];
    return { k: k, t: t };
  };
  // 赤ペンの返事（てんから、ミチの絵日記へ）。夜ごとに一行。ミチの日記の問いかけに答えていて、読み返すと、書いているのがだれか分かる
  K.REPLY = {
    1: ['てん、って いい なまえね。', 'Ten. What a lovely name.'],
    2: ['へんじが おそくて、ごめんね。', 'Sorry my answers come late.'],
    3: ['かおを ありがとう。にあう？', 'Thank you for my face. Does it suit me?'],
    4: ['だれだと おもう？', 'Who do you think it is?'],
    5: ['おいつくのは、もうすこし さき。', 'You will catch up a little later.'],
    6: ['その うた、おぼえてたのね。', 'You remembered that song.'],
    7: ['おなかは すかないの。だいじょうぶ。', 'I never get hungry. Don\'t worry.'],
    8: ['いちばん ちかい ほしに するね。', 'I will be the closest star.'],
    9: ['うん。もう すぐ そこ。', 'Yes. I am right there.'],
    10: ['ずっと となりに いたよ。', 'I was beside you all along.'],
    11: ['その ねがい、ママも おなじ。', 'Mommy wishes the same.']
  };
})(typeof window !== 'undefined' ? window : globalThis);
