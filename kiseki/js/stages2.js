// 二章「紙」（2次元）ミチ 17歳・ノート。正本の筋は docs/2026-11-28-saga-v5.md の 2章（2026-11-29 依頼主の指摘で作り直し）
// 十二夜（stages.js）のあとに、七つのページを足す。ch: 2 の面は、十二夜だけのもの（夜の文字・シール・猫・なぞる軌跡）を使わない
//   旅人: 17歳のミチが、ノートの余白に描いた「7歳の自分」の落書き（鉛筆の線で描く）。点（あなた）は、今度はミチ自身の心臓
//   二章で増える力「ドクン」: クリック・タップ・スペースで心臓が一拍うつと、紙がはねて旅人が跳ぶ（空中でもう一拍で、もう一段）
//     一章では、旅人には さわれなかった。自分の心臓になって、はじめて、自分の鼓動で旅人を動かせる
//     最後の胸骨圧迫は、二章ずっと打ってきた同じ一拍を、止まった心臓のために 1分に 100〜120 回うつ
//   決まり（sim.js）:
//     obs:[[時刻, 高さ, はば, 種類, {v 歩く速さ, go 歩きだす時刻, fall ささる時刻}]]  道の上の物。ぶつかると転んで、灯が減る。跳べばこえられる
//       種類: scrib ボールペンのぐしゃぐしゃ / pile 教科書の山（二拍） / x 赤ペンの×（空からささる） / tako タコさんウインナー（歩いてくる）
//             rest 休符 / hurdle ハードル / book 本
//     bounce:[[時刻, はば]]  はずむ ○。上に降りると、高くはねる
//     flat:[[始,終]]  フラットランド。点を動かしている所は点線になって、歩けない。止めている所だけが道になる
//     drafts: true    急な崖で、ずり落ちる前に、鉛筆の「下書きのミチ」たちが、うしろから押してくれる（人数は、本当に巻き戻した回数）
//     tremble:[始,終] 点が、ひとりでに細かくふるえる（心臓がふるえている）
//     aed: true       ゴールのあと、AED の場面（js/aed.js）へ
//   memos は落書きの旅人（7歳の口調）、notes は 17歳のミチがノートのすみに書いた字
//   光の高さは 297〜363 をさける（何もしない線＝350 でも取れてしまう）。高い光と低い光を交互に
(function (root) {
  'use strict';
  var K = root.K;
  function L(ja, en) { return { ja: ja, en: en }; }
  var NOTE_TUNE = L('カノン　パッヘルベル', 'Canon in D, Pachelbel');
  // 音楽室: 「きらきら星」（フランスの古い歌）。音の高さ＝光の高さ（高い音ほど上）。光をとると、その音が鳴る
  function twinkle(t0, q, phrases) {
    var P = { a: 'C C G G A A G2', b: 'F F E E D D C2', c: 'G G F F E E D2' }, S = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9 }, out = [], t = t0;
    phrases.forEach(function (ph) { P[ph].split(' ').forEach(function (n) { var s = S[n[0]], len = n.length > 1 ? +n[1] : 1; out.push([+t.toFixed(2), 446 - s * 27, { note: s }]); t += q * len; }); });
    return out;
  }
  var CH2 = [
    {
      id: '13', ch: 2, page: 1, tune: NOTE_TUNE, theme: 'note', lag: 2.4, name: L('余白', 'The Margin'), when: L('十年後　一時間目', 'Ten years later, 1st period'), hook: L('自分の鼓動で、旅人が跳ぶ', 'Your own heartbeat makes her jump'),
      fact: L('紙の上の世界には、たて と よこ しかない。', 'A world on paper has only across and up.'),
      diary: L('授業中、ノートのすみに 昔の旅人を描いた。わたしの心臓が ドクンと鳴ったら、旅人が 跳んだ。', 'In class I drew my old traveler in the margin. When my heart went thump, she jumped.'),
      fx: [[20.6, 'plane'], [31.4, 'chime']],
      goal: 34, drain: 14, gain: 0.32, slope: 1.3, relax: 0.35, check: [17], obsHurt: 0.1, teach: 6.3, gaps: [[12.2, 13.2], [29.6, 31.0]],
      stars: [[3, 270], [5.2, 430], [7.4, 250], [9.6, 440], [11.8, 270], [14, 420], [16.2, 240], [18.4, 430], [20.6, 270], [22.8, 440], [25, 250], [27.2, 420], [29.4, 270], [31.6, 400]],
      haz: [[13, 13.6, 200, 200, 28], [26.2, 26.8, 190, 190, 28]],
      obs: [[6.3, 50, 34, 'pile', { block: true }], [8.8, 32, 30, 'scrib'], [10.4, 30, 32, 'scrib'], [15.1, 58, 36, 'pile', { block: true }], [19.5, 32, 30, 'scrib'], [21.7, 30, 30, 'scrib'], [23.6, 56, 36, 'pile'], [26.4, 76, 40, 'pile', { block: true }]],
      notes: [[4.8, 140, L('十年ぶりに 描いた', 'First time in ten years'), 20, -0.03], [12, 456, L('国語。ねむい', 'Japanese class. So sleepy'), 20, 0.04], [21, 140, L('……跳んだ？', '…Did she jump?'), 21, -0.02]],
      memos: [[1.6, L('……あれ？ また、かいて くれたの？', '…Huh? You drew me again?'), 3.4, 'joy'], [7.4, L('ドクンって したら、とべた！', 'When it went thump, I jumped!'), 3.4, 'joy'], [13.4, L('ほんの やま。にかい ドクン！', 'A pile of books. Thump twice!'), 3.4], [24.6, L('てんの こどう、あったかい', 'Your heartbeat is warm, Ten.'), 3.6, 'joy']],
      asks: [{ t: 17.6, kind: 'up', q: L('てん なら、うえに あがって', 'If you are Ten, go up.'), yes: L('ほんとに てんだ！', 'It really is you!'), none: L('ちがう ひと？', 'Someone else?') }],
      lines: [[0.8, 5.4, L('クリック・タップ・スペースで、ドクン。旅人が跳ぶ。', 'Click, tap or Space: thump. She jumps.')], [10.6, 13.6, L('紙の切れ目は、ドクンで 跳びこす。', 'Thump to jump the torn gap.')], [14.2, 17.2, L('教科書の山は、跳ばないと 通れない。', 'You can\'t pass the book pile without jumping.')], [24.6, 27.6, L('高い山は、すばやく 二回で。', 'A tall pile: thump twice, quickly.')]]
    },
    {
      id: '14', ch: 2, page: 2, tune: NOTE_TUNE, theme: 'test', lag: 2.2, name: L('赤ペン', 'Red Pen'), when: L('二時間目　テスト返し', '2nd period, tests returned'), hook: L('×が、空からささる', 'The ×s stab down from the sky'),
      fact: L('点と点を むすぶと、線。線と線が 交わると、点。', 'Join two dots: a line. Cross two lines: a dot.'),
      diary: L('テストは ×だらけ。×は 空からふってきて、道にささった。○の上では、旅人が ぽよんと はねた。', 'My test was full of ×s. They fell from the sky and stuck in the road. On the ○s, my traveler bounced.'),
      fx: [[9.6, 'batsuRain'], [23.4, 'eraserGiant']],
      goal: 38, drain: 13, gain: 0.3, slope: 1.4, relax: 0.35, check: [19.4], hurt: 0.1, eraser: { t0: 8, warn: [12.4, 24.4], peaks: [15, 27], rel: [[8, -960], [10, -760], [13, -720], [14.5, -640], [15.5, -580], [16.5, -580], [18, -720], [23, -740], [26, -660], [27, -580], [28.4, -580], [30, -740], [40, -760]] }, obsHurt: 0.1, hazArt: 'batsu',
      stars: [[2.6, 280], [4.2, 290], [5.35, 290], [6.8, 250], [8.35, 190], [9.9, 230], [11.35, 270], [12.9, 290], [14.35, 410], [15.9, 290], [17.35, 290], [19.1, 260], [20.85, 200], [22.6, 250], [24.35, 290], [26.1, 290], [27.85, 410], [29.6, 290], [31.35, 290], [33, 290], [34.6, 280], [36.2, 420]],
      haz: [[5, 5.7, 190, 190, 32], [5, 5.7, 430, 430, 32], [8, 8.7, 300, 300, 32], [11, 11.7, 160, 160, 32], [11, 11.7, 380, 380, 32], [14, 14.7, 270, 270, 32], [17, 17.7, 200, 200, 32], [17, 17.7, 440, 440, 32], [20.5, 21.2, 320, 320, 32], [24, 24.7, 180, 180, 32], [24, 24.7, 400, 400, 32], [27.5, 28.2, 290, 290, 32], [31, 31.7, 210, 210, 32], [31, 31.7, 440, 440, 32]],
      obs: [[7.6, 46, 34, 'x', { fall: 7.8 }], [10.4, 46, 34, 'x', { fall: 10.6 }], [13.4, 46, 34, 'x', { fall: 13.6 }], [16.6, 46, 34, 'x', { fall: 16.8 }], [18.4, 46, 34, 'x', { fall: 18.6 }], [22.4, 46, 34, 'x', { fall: 22.6 }], [26.9, 46, 34, 'x', { fall: 27.1 }], [29.0, 46, 34, 'x', { fall: 29.2 }], [32.2, 46, 34, 'x', { fall: 32.4 }], [32.6, 46, 34, 'x', { fall: 32.8 }], [33.0, 46, 34, 'x', { fall: 33.2 }]],
      bounce: [[31.4, 54]],
      notes: [[3.4, 120, L('テスト、返ってきた', 'The tests came back'), 20, -0.03], [15, 456, L('×が、ふってくる', 'The ×s are falling'), 20, 0.03], [29, 124, L('○は、ひとつでも うれしい', 'Even one ○ makes me happy'), 19, -0.02]],
      memos: [[2, L('あかい ばってん、いっぱい！', 'So many red ×s!'), 3.2], [11.6, L('ささった！ とんで よけて！', 'It stuck in! Jump over it!'), 3.2], [28.6, L('まるの うえで、ぽよん！', 'Boing, on the ○!'), 3.2, 'joy']],
      asks: [{ t: 20, kind: 'down', q: L('まる、いっぱい あった？ あったら したへ', 'Did you get lots of ○s? Then go down.'), yes: L('やったー！', 'Yay!'), none: L('ないしょ？', 'A secret?') }],
      lines: [[0.8, 4.6, L('点は ×を よける。旅人は ×を 跳ぶ。', 'The dot dodges the ×. She jumps the ×.')], [29.4, 32.4, L('○に 降りると、ぽよんと はねる。', 'Land on a ○ and you bounce.')], [8.2, 11.6, L('うしろから、黒板消し！ 止まらないで。', 'A blackboard eraser behind you! Don\'t stop.')]]
    },
    {
      id: '15', ch: 2, page: 3, tune: NOTE_TUNE, theme: 'graph', lag: 2.4, name: L('フラットランド', 'Flatland'), when: L('三時間目　数学', '3rd period, math'), hook: L('止めた所だけが、道になる', 'Only where you hold still becomes a road'),
      fact: L('1884年の本『フラットランド』。紙の国の人には、"上" が見えない。', 'The 1884 book "Flatland". People in a paper world cannot see "up".'),
      diary: L('止まっている間だけ、道になる。点線のすきまは、ドクンで跳んだ。紙の国の旅人には、わたしの手が 点にしか見えない。', 'It is a road only while I hold still. I jumped the dotted gaps with a thump. To a paper traveler, my hand is only a dot.'),
      fx: [[11.2, 'sphere']],
      goal: 37, drain: 14, gain: 0.3, slope: 1.0, relax: 0.35, check: [19.6], flat: [[4.2, 35]], obsHurt: 0.08,
      stars: [[3, 270], [5, 270], [7, 270], [9, 400], [11, 400], [13, 400], [15.4, 260], [17.4, 260], [19.4, 260], [21.6, 400], [23.6, 400], [25.6, 400], [27.8, 280], [29.8, 280], [31.8, 280], [34, 400]],
      haz: [],
      obs: [[10, 46, 40, 'circle', { pulse: [1.8, 0] }], [16.6, 54, 34, 'square', { block: true }], [18.4, 50, 44, 'circle', { pulse: [1.6, 0.3] }], [24.6, 52, 44, 'circle', { pulse: [1.4, 0.1] }], [29.0, 60, 36, 'triangle', { block: true }], [30.8, 54, 46, 'circle', { pulse: [1.2, 0.5] }]],
      bounce: [[12, 50], [28.8, 50]],
      notes: [[5, 128, L('1884年の本。紙の国の人には「上」が見えない', 'An 1884 book: paper people cannot see "up"'), 17, -0.02], [24, 446, L('点が、急に あらわれて、消える', 'A dot suddenly appears, then vanishes'), 19, 0.03]],
      memos: [[2.4, L('ねえ、うえに だれか いるの？', 'Hey, is someone up there?'), 3.6], [11.4, L('まるが、おおきく なって、きえた！', 'A circle grew, then vanished!'), 3.4], [26, L('てんせんは、ドクンで とびこす', 'Thump to jump the dotted gaps.'), 3.6], [32, L('とまって くれると、あるける', 'When you stay still, I can walk.'), 3.6, 'joy']],
      lines: [[0.8, 5, L('うごかすと、点線。止めると、道。', 'Moving leaves dots. Holding still makes a road.')], [17.6, 21.6, L('止めている間だけ、足場になる。', 'It is a foothold only while you hold still.')], [8.4, 11.8, L('丸い住人は、ふくらんだり しぼんだり。しぼんだ時に 跳ぶ。', 'The round folk swell and shrink. Jump when they shrink.')]]
    },
    {
      id: '16', ch: 2, page: 4, tune: L('きらきら星　フランスの古い歌', 'Twinkle, Twinkle (old French song)'), theme: 'score', lag: 2.2, name: L('音楽室', 'Music Room'), when: L('四時間目　音楽', '4th period, music'), hook: L('線が、そのまま歌になる', 'The line becomes the song'),
      loops: [[16.9, 311]], loopTeach: true,
      fact: L('音の高さは、1秒に ふるえる回数。高い音ほど、たくさん ふるえる。', 'Pitch is how many times a second it shakes. Higher notes shake more.'),
      diary: L('光を 音の高さに ならべたら、「きらきら星」になった。休符の上は、ドクンで 跳んだ。', 'Lights set at the height of each note made "Twinkle, Twinkle". I jumped the rests with a thump.'),
      goal: 38, drain: 12, gain: 0.28, slope: 1.3, relax: 0.35, check: [20], obsHurt: 0.1, bells: true, rhythm: true,
      stars: twinkle(3, 1.1, ['a', 'b', 'c', 'a']),
      haz: [[5.6, 6.1, 350, 350, 26], [7.8, 8.3, 350, 350, 26], [21, 21.5, 350, 350, 26], [30.8, 31.3, 350, 350, 26], [33, 33.5, 350, 350, 26]], hazArt: 'batsu',
      obs: [[25.6, 70, 30, 'quarter', { block: true }], [32.2, 66, 30, 'quarter', { block: true }], [19.5, 40, 24, 'rest'], [28.3, 40, 24, 'rest'], [37.1, 40, 24, 'rest'], [14.6, 30, 24, 'rest'], [23.4, 30, 24, 'rest']], gaps: [[10.0, 11.4]],
      notes: [[2.4, 128, L('四時間目は、音楽室', '4th period: the music room'), 20, -0.03], [21, 456, L('五本線の、いちばん下が ド', 'The bottom line is do'), 19, 0.03]],
      memos: [[1.8, L('ドレミの そらだ！', 'A do-re-mi sky!'), 3, 'joy'], [12.6, L('ひかりを とると、うたう', 'The lights sing when I take them.'), 3.4], [28.6, L('てんの うた、しってる', 'I know your song, Ten.'), 3.4, 'joy']],
      lines: [[0.8, 5, L('光は、音の高さに ならんでいる。', 'The lights sit at the height of each note.')], [9.4, 12.6, L('切れ目と 休符は、跳んで こえる。', 'Jump the gap and the rests.')], [13.6, 17.6, L('曲の拍に ぴったり ドクンで、息が ととのう。', 'Thump right on the beat to catch your breath.')]]
    },
    {
      id: '17', ch: 2, page: 5, tune: NOTE_TUNE, theme: 'bento', lag: 2.0, name: L('お弁当', 'Lunch Box'), when: L('昼休み', 'Lunch break'), hook: L('父の弁当が、地形になる', 'Dad\'s lunch becomes the land'),
      fact: L('心電図の紙は、1秒に 25ミリずつ 進む。', 'ECG paper moves 25 millimeters every second.'),
      diary: L('父の弁当の 最後の段に、ご飯で描いた線と「ガンバレ」。ママの線と、同じ形だった。', 'On the last tier of Dad\'s lunch: a line drawn in rice, and "GO FOR IT". The same shape as Mama\'s line.'),
      fx: [[18.4, 'takoMarch'], [33.6, 'bento']],
      goal: 39, drain: 14, gain: 0.34, slope: 1.4, relax: 0.35, check: [18.4], hurt: 0.1, obsHurt: 0.1, gaps: [[10.8, 11.8], [27.7, 28.9]],
      stars: [[3, 440], [4.6, 440], [5.4, 384], [6.6, 384], [7.4, 270], [8.6, 270], [9.4, 214], [10.6, 214], [12, 260], [13.4, 430], [15, 250], [16.6, 420], [19.4, 260], [21, 420], [22.6, 250], [24.2, 430], [25.8, 270], [27.4, 430], [29.2, 410], [30.6, 260], [32.2, 260], [34, 400], [36.6, 280]],
      haz: [[17.6, 18.4, 220, 220, 28], [23.4, 24.2, 400, 400, 28], [29.6, 30.4, 200, 200, 28]],
      obs: [[14.0, 64, 26, 'hashi', { fall: 14.2, until: 16.4 }], [23.0, 64, 26, 'hashi', { fall: 23.2, until: 25.4 }], [33.0, 64, 26, 'hashi', { fall: 33.2, until: 35.0 }], [19.6, 32, 30, 'tako', { v: 70, go: 18.2 }], [20.6, 32, 30, 'tako', { v: 70, go: 18.2 }], [21.6, 32, 30, 'tako', { v: 70, go: 18.2 }], [31.0, 32, 30, 'tako', { v: 70, go: 29.8 }], [31.8, 34, 30, 'tako', { v: 70, go: 29.8 }]],
      notes: [[3, 128, L('昼休み。父の弁当', 'Lunch break. Dad\'s bento'), 20, -0.03], [17, 456, L('たこさん、多すぎ', 'Way too many octopus sausages'), 19, 0.03], [34, 120, L('最後の段に、ご飯の線と「ガンバレ」', 'Last tier: a rice line and "GO FOR IT"'), 18, -0.02]],
      memos: [[1.6, L('いい におい！', 'Smells good!'), 3, 'joy'], [4.2, L('たまごやきの かいだん。ドクンで のぼる！', 'Omelet stairs. Thump to climb!'), 3.6], [18.6, L('たこさんが、ならんで くる！', 'The octopus sausages are marching in!'), 3.4], [35.2, L('……ママの せんと、おなじ かたち', '…The same shape as Mama\'s line.'), 4.4]],
      lines: [[0.8, 4.4, L('急な段は、ドクンで 跳び上がる。', 'Thump to jump up a steep step.')], [12.4, 15.6, L('空から 箸！ 影が出たら 跳ぶ。', 'Chopsticks from the sky! Jump when the shadow shows.')]]
    },
    {
      id: '18', ch: 2, page: 6, tune: NOTE_TUNE, theme: 'tracing', lag: 2.0, name: L('下書き', 'Drafts'), when: L('五時間目', '5th period'), hook: L('落とした わたしが、押してくれる', 'The me you dropped gives a push'),
      loops: [[6.5, 420], [17.0, 280]],
      fact: L('鉛筆の線は、消しても、下の紙に あとが残る。', 'Erase a pencil line, and the page below still keeps its mark.'),
      diary: L('ページの下に、鉛筆の わたしが いた。一章で 巻き戻した 数だけ。だれも 怒っていなかった。うしろから、押してくれた。', 'Under the page were pencil versions of me, one for every rewind in chapter one. None of them were angry. They pushed me from behind.'),
      goal: 40, drain: 13, gain: 0.3, slope: 1.4, relax: 0.35, check: [21.4], drafts: true, draftsShow: [0.6, 9], obsHurt: 0.1, gaps: [[27.6, 28.6]],
      stars: [[5, 420], [6.4, 420], [7.2, 420], [8.4, 170], [9.8, 170], [11, 170], [12.4, 430], [13.6, 430], [14.6, 430], [15.8, 150], [17.4, 150], [19, 150], [20.4, 420], [21.8, 420], [23, 420], [24.2, 160], [25.8, 160], [27.4, 160], [28.8, 430], [30, 430], [31, 430], [32.2, 170], [33.6, 170], [35, 170], [36.6, 240], [38, 280]],
      haz: [],
      obs: [[10.4, 30, 30, 'scrib'], [18.2, 56, 34, 'pile', { block: true }], [26.2, 30, 30, 'scrib'], [34.2, 60, 34, 'pile', { block: true }]],
      notes: [[2.4, 128, L('消しても、下の紙に あとが残る', 'Erased, but the page below keeps the mark'), 18, -0.03], [22, 456, L('落ちた数だけ、下書きがある', 'One draft for every fall'), 19, 0.03]],
      memos: [[2.6, L('えんぴつの、わたし……？', 'Me, in pencil…?'), 3.4], [5.6, L('ころんだ ばしょ、ぜんぶ おぼえてる', 'They remember every place I fell.'), 3.6], [16.4, L('「つぎは、おちないでね」', '"Don\'t fall next time."'), 4], [30, L('みんな、おこって ないの？', 'Aren\'t you all angry?'), 3.6]],
      lines: [[0.8, 3.2, L('ページの下に、だれか いる。', 'Someone is under the page.')], [3.4, 8.8, L('一章で 巻き戻した 数だけ、下のページに わたしがいる。', 'One of me under the page for every rewind in chapter one.')]]
    },
    {
      id: '19', ch: 2, page: 7, tune: NOTE_TUNE, theme: 'track', lag: 1.8, name: L('持久走', 'The Long Run'), when: L('六時間目　体育', '6th period, P.E.'), hook: L('線が、ふるえだす', 'The line begins to tremble'),
      fact: L('心臓は、一日に 約10万回 動く。', 'A heart beats about 100,000 times a day.'),
      diary: L('……', '…'),
      fx: [[1.6, 'whistle']],
      goal: 41, drain: 15, gain: 0.3, slope: 1.3, relax: 0.35, check: [20.4], aed: true, tremble: [36.4, 41], obsHurt: 0.1,
      stars: [[3, 260], [4.8, 420], [6.6, 250], [8.4, 430], [10.2, 260], [12, 420], [13.8, 250], [15.6, 430], [17.4, 260], [19.2, 420], [21, 250], [22.8, 430], [24.6, 260], [26.4, 420], [28.2, 250], [30, 430], [31.8, 260], [33.6, 420], [35.2, 290]],
      haz: [[9.1, 9.6, 200, 200, 24], [16.3, 16.8, 480, 480, 24], [23.6, 24.1, 196, 196, 24], [30.8, 31.3, 486, 486, 24]],
      obs: [[5.7, 40, 14, 'hurdle'], [7.5, 40, 14, 'hurdle'], [11.1, 42, 14, 'hurdle'], [12.9, 42, 14, 'hurdle'], [14.7, 42, 14, 'hurdle'], [18.3, 44, 14, 'hurdle'], [20.1, 44, 14, 'hurdle'], [25.5, 46, 14, 'hurdle'], [27.3, 46, 14, 'hurdle'], [29.1, 46, 14, 'hurdle'], [32.7, 48, 14, 'hurdle']],
      notes: [[3, 128, L('六時間目、持久走', '6th period: the long run'), 20, -0.03], [20, 456, L('ナギが、となりを 走ってる', 'Nagi is running beside me'), 19, 0.03]],
      memos: [[1.8, L('はしるの、すき！', 'I love running!'), 3, 'joy'], [10, L('ハードル、ドクンで とぶ！', 'Thump over the hurdles!'), 3, 'joy'], [22, L('ミチ、くるしそう', 'Michi looks like it hurts.'), 3.4], [31, L('どきどき、はやい', 'Thump-thump. So fast.'), 3.4], [37, L('……てん？', '…Ten?'), 3]],
      lines: [[0.8, 4.4, L('いっしょに、走って。', 'Run with her.')]]
    }
  ];
  CH2.forEach(function (s) { s.traces = s.traces || []; s.asks = s.asks || []; s.lines = s.lines || []; K.STAGES.push(s); });
  K.CH1N = 12; K.CH2 = CH2;
  K.chOf = function (st) { return (st && st.ch) || 1; };
  // 二章の、ナギから回ってきた手紙（クリアの紙の返事の欄）
  // （grade.js が K.REPLY を作りなおすので、二章のぶんは K.REPLY2 に置く。ui.js が両方を見る）
  var R2 = K.REPLY2 = {};
  [['13', 'その らくがき、ちっちゃい ミチ？ 跳んでたよ ―となりの席の ナギ', 'Is that doodle little Michi? She was jumping. —Nagi, next seat'],
   ['14', 'わたしは ×が 12こ。ミチは？ ―ナギ', 'I got twelve ×s. You? —Nagi'],
   ['15', '点々の道、わかる。止まると 落ちつくよね ―ナギ', 'I get the dotted road. Holding still feels calm. —Nagi'],
   ['16', 'ミチの ハミング、きこえてた。きらきら星 ―ナギ', 'I heard you humming. Twinkle, Twinkle. —Nagi'],
   ['17', 'おとうさんの たこさん、ひとつ ちょうだい ―ナギ', 'Give me one of your dad\'s octopus sausages. —Nagi'],
   ['18', '下書きの ミチたち、なんか やさしい顔 ―ナギ', 'The pencil Michis all look so kind. —Nagi']].forEach(function (q) { R2[q[0]] = [q[1], q[2]]; });
})(typeof window !== 'undefined' ? window : globalThis);
