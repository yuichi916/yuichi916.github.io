// 十二夜。どの夜も、実在の「軌跡」を一つずつ題材にしている
// lag: 旅人との遅れ（秒）  stars:[時刻,高さ,{A 上下の幅,P 周期,ph,note 音}]  haz:[始,終,高さ始,高さ終,半幅]  arrows:[時刻,高さ,半幅]  pads:[時刻,入口,出口,半径]
// traces:[{id,t 始,L 秒,b 基準の高さ,a 幅,st:[光を置く所 0〜1]}]（なぞると、よみがえる）  sup:[始,終,中心]（二つの道）
// memos:[時刻,{ja,en},秒,気分]  asks:[{t,kind:up|down|stop|wave|yn,q,yes,none,up,down}]（動きが返事になる）
// zeno:[始,終]  flow:[始,終,速さ]  gaps:[始,終]  birds:[時刻,高さ]  bounds:[時刻,上端,下端]  words:[{X,y,ch,w}]  lines:[始,終,{ja,en}]  check:[しおり]
(function (root) {
  'use strict';
  var K = root.K;
  function word(text, t0, y0, dy, gap, w) { var a = [], i, x = t0; gap = gap || 0.36; for (i = 0; i < text.length; i++) { if (text[i] !== ' ') a.push({ ch: text[i], X: x, y: y0 + dy * i, w: w || 50 }); x += gap; } return a; }
  function wall(t0, t1, a, b, dmg) { var out = [], y, hw = 38; for (y = a + hw; y <= b - hw + 1; y += 74) out.push(dmg ? [t0, t1, y, y, hw, null, dmg] : [t0, t1, y, y, hw]); return out; }
  // 輪のそばの壁（輪を通らないと、ぶつかるしかない）。ぶつかると灯が大きく減る
  var RW = 0.45;
  function L(ja, en) { return { ja: ja, en: en }; }
  // 「月の光に」（フランスの古い歌）。do=330、一段 45px
  function melody(t0, u, parts) {
    var N = { G: [465, 0], A: [420, 1], B: [375, 2], C: [330, 3], D: [285, 4], E: [240, 5] }, A = 'C1 C1 C1 D1 E2 D2 C1 E1 D1 D1 C4', B = 'D1 D1 D1 D1 A2 A2 D1 C1 B1 A1 G4', out = [], t = t0;
    parts.map(function (p) { return p === 'A' ? A : B; }).forEach(function (s) { s.split(' ').forEach(function (n) { out.push([+t.toFixed(3), N[n[0]][0], { note: { G: -5, A: -3, B: -1, C: 0, D: 2, E: 4 }[n[0]], len: +n[1] * u }]); t += +n[1] * u; }); });
    return out;
  }
  // 十二の文字（一夜に一つ）
  // 「みえなくても そばにいるよ」。七夜の「そ」だけ鏡文字（mirror の番号は左右を逆に描く）
  K.MSG = { ja: ['み', 'え', 'な', 'く', 'て', 'も', 'そ', 'ば', 'に', 'い', 'る', 'よ'], en: ['EVEN', 'IF', 'YOU', 'CAN\'T', 'SEE', 'ME,', 'I', 'AM', 'RIGHT', 'HERE', 'BESIDE', 'YOU'], mirror: [6] };
  // お題に答えると、ミチがくれるシール（夜ごとに一枚）と、隠れた猫のシール
  K.STK = { foot: L('足あと', 'footprint'), ball: L('ボール', 'ball'), bird: L('ことり', 'little bird'), whale: L('クジラ', 'whale'), turtle: L('かめ', 'turtle'), note: L('おんぷ', 'music note'), omelet: L('オムレツ', 'omelet'), star: L('ほし', 'star'), golf: L('ゴルフボール', 'golf ball'), donut: L('ドーナツ', 'donut'), pencil: L('えんぴつ', 'pencil'), cat: L('ねこ', 'cat') };
  // 十二の音（文字といっしょに、一つずつ増える旋律。半音の数）
  K.TUNE = [0, 4, 7, 9, 7, 4, 5, 2, 4, 9, 11, 12];

  K.STAGES = [
    {
      id: '1', tune: L('カノン　パッヘルベル', 'Canon in D, Pachelbel'), theme: 'ash', lag: 3.0, name: L('足跡', 'Footprints'), when: L('366万年前　ラエトリ', '3.66 million years ago, Laetoli'), hook: L('一本の線が、とどく', 'A line arrives'),
      fact: L('灰の上に、ならんで歩いた ふたりの足跡。', 'Two walked side by side. The ash kept their steps.'),
      diary: L('きょうから、せんが とどく。せんを かく だれかを「てん」と よぶことに した。', 'A line came today. I will call the one who draws it Ten.'),
      goal: 30.6, enter: 1.4, first: true, hint: 'updown', twin: 17, drain: 9, gain: 0.3, slope: 2.0, relax: 0.2, check: [15.6], stk: 'foot',
      notes: [[2.6, 170, L('ここを、とおってね', 'come this way!'), 23, -0.04], [9, 440, L('左、右、左', 'left, right, left'), 20, 0.05], [19, 150, L('小さいほうが、左', 'the smaller one, on the left'), 20, -0.03], [13.2, 140, L('ママは、ちょっとだけ さきを あるいてる、って', 'Mommy says she is only a little ahead'), 19, -0.03], [26.8, 170, L('二人？', 'two of them?'), 24, 0.04]],
      traces: [{ id: 'walk', t: 13.8, L: 3, b: 300, a: 22, st: [0.167, 0.5, 0.833] }, { id: 'hare', t: 20.6, L: 3, b: 390, a: 60, st: [0.167, 0.5, 0.833] }],
      stars: [[4.2, 300], [7.2, 190], [10.2, 390], [12.4, 290], [18.6, 170], [25.8, 390], [28.4, 330]], haz: [[11.1, 11.8, 300, 300, 30], [19, 19.7, 330, 330, 30], [24.6, 25.3, 420, 420, 30]],
      asks: [{ t: 4.8, kind: 'up', q: L('だれか いるなら、上に あがって', 'If someone is there, go up.'), yes: L('……いた！', '…Someone IS there!'), none: L('きこえないか。とおいもんね', 'You can\'t hear me. You are far away.') }],
      memos: [[1.4, L('せんが、とどいた！', 'A line! It came!'), 3.2, 'joy'], [12.2, L('ずかんの せん、なぞれる？', 'Can you trace the line in my book?'), 4], [18.2, L('ふたりぶんの、足あと', 'Footprints for two.'), 4], [25.6, L('だれが、みちを かいてるの？', 'Who is drawing my road?'), 4.2]],
      lines: []
    },
    {
      id: '2', tune: L('グリーンスリーブス', 'Greensleeves'), theme: 'slope', lag: 2.8, name: L('斜面', 'The Slope'), when: L('1604年ごろ　パドヴァ', 'c. 1604, Padua'), hook: L('坂で、走りだす', 'A slope, and they run'),
      loops: [[9.0, 284]], loopTeach: true,
      fact: L('同じ時間で 1、3、5、7。坂の玉は 速くなる。', 'Equal times: 1, 3, 5, 7. A rolling ball speeds up.'),
      diary: L('さかで、はやく はしれた。てんの へんじは、いつも すこし おそい。', 'I ran fast down the hill. Ten always answers a little late.'),
      notes: [[7.2, 330, '1', 26, 0], [8.6, 366, '3', 26, 0], [10, 440, '5', 26, 0], [12.6, 200, '1 : 3 : 5 : 7', 24, -0.05], [21.4, 220, L('玉はどこまで行くか', 'how far will it roll?'), 20, 0.03], [31.6, 420, L('投げれば、弓なり', 'thrown: an arch'), 21, -0.04]],
      goal: 38.6, drain: 11, gain: 0.23, slope: 2.2, relax: 0.2, check: [21.4], bells: true, stick: 0.8, ball: 5.4, stk: 'ball', cat: [17.6, 104], fx: [[4.1, 'galileo'], [5.4, 'ballGo']],
      traces: [{ id: 'wheel', t: 13.4, L: 3.4, b: 300, a: 92, st: [0.25, 0.75] }, { id: 'bounce', t: 22.2, L: 3.8, b: 330, a: 92, st: [0.177, 0.49] }, { id: 'cannon', t: 28.6, L: 3.4, b: 420, a: 185, st: [0.2, 0.5, 0.8] }],
      stars: [[4.4, 150], [6, 162], [7.6, 206], [9.2, 284], [10.8, 396], [19.6, 250], [27.2, 396], [33.8, 386], [36.4, 280]], haz: [[11.8, 12.6, 330, 330, 34], [26.3, 27, 270, 270, 34], [34.6, 35.4, 210, 210, 34]],
      asks: [{ t: 18.8, kind: 'down', q: L('わたしを、はしらせて！', 'Make me run!'), yes: L('はやーい！', 'So fast!'), none: L('のんびりも、いいね', 'Slow is nice too.') }],
      memos: [[5.2, L('こんやは、さかの ページ', 'Tonight is the hill page.'), 3.4], [7.0, L('ガリレオは、ねこ。うちの ねこの なまえ', 'Galileo is a cat. That is our cat\'s name.'), 4.2, 'joy'], [32.8, L('へんじは、すこし おくれて くる', 'Your answers come a little late.'), 4]],
      lines: [[0.8, 4.8, L('下りで速く、上りで遅く。', 'Faster downhill. Slower uphill.')], [23.8, 28.4, L('「いま」に、追いつかせないで。', 'Never let them catch up with now.')]]
    },
    {
      id: '3', tune: L('ちょうちょう', 'Hänschen klein'), theme: 'forest', lag: 2.6, name: L('パンくず', 'Breadcrumbs'), when: L('1812年　グリムの森', '1812, the Grimms\' forest'), hook: L('黒い鳥が、道を食べる', 'Black birds eat the road'),
      loops: [[8.25, 250], [30.5, 270]],
      fact: L('帰り道のしるしは、鳥に食べられた。', 'The birds ate the trail home.'),
      diary: L('てんに、かおを かいて あげた。とっても にあってた。', 'I drew a face on Ten. It looks really good.'),
      notes: [[4, 440, L('目じるしに、パンくず', 'crumbs, to find the way'), 21, -0.03], [16.6, 440, L('夜までに', 'before dark'), 22, 0.05], [37, 140, L('家が見える', 'a house!'), 22, 0.03]],
      goal: 40.2, drain: 10, gain: 0.34, slope: 1.3, relax: 0.3, check: [16.4], stk: 'bird', cat: [15.2, 300], face: 2.4, waveBack: [35.2, 37.8],
      birds: [[6, 300], [17, 290], [22, 300], [35.4, 262]],
      traces: [{ id: 'leaf', t: 11, L: 3.6, b: 280, a: 85, st: [0.28, 0.72] }, { id: 'owl', t: 24.2, L: 3, b: 220, a: 160, st: [0.2, 0.5] }],
      stars: [[3.6, 300], [7.4, 250], [9.8, 190], [15.8, 330], [18.2, 230], [20.8, 230], [23, 220], [31.4, 250], [34, 270], [36.6, 320], [38.8, 300]], haz: [[20, 20.8, 350, 350, 36], [32.4, 33.1, 160, 160, 36], [37.2, 37.9, 210, 210, 32]],
      asks: [{ t: 27.5, kind: 'wave', wait: 0.9, len: 4.4, q: L('てん、手を ふって', 'Ten, wave to me.'), yes: L('ふってる、ふってる！', 'You are waving! You are!'), none: L('手が、ないのかな', 'Maybe you have no hands.') }],
      memos: [[0.9, L('てんには、かおが ないの？', 'Ten, don\'t you have a face?'), 2.8], [4.3, L('にあう！', 'It suits you!'), 2.4, 'joy'], [13.2, L('まいごに、ならないで', 'Don\'t get lost.'), 3.4], [35.2, L('あっちにも、だれか いる 気が する', 'I think someone is back there, too.'), 4]],
      lines: [[0.8, 5.6, L('黒い鳥は、さわると逃げる。', 'Touch the black birds and they fly away.')], [6.2, 10.6, L('さわらないと、道を食べる。', 'Miss them, and they eat the road.')]]
    },
    {
      id: '4', tune: L('さくらさくら', 'Sakura Sakura'), theme: 'wave', lag: 2.5, name: L('大波', 'The Great Wave'), when: L('1831年ごろ　神奈川沖', 'c. 1831, off Kanagawa'), hook: L('海が、あばれる', 'The sea fights back'),
      fact: L('くずれる一瞬の波を、北斎は 線でとめた。', 'Hokusai stopped a breaking wave with a line.'),
      diary: L('てがみの 字が、四つに なった。だれが かいて くれてるんだろう。', 'Four words in the letter now. Who is writing to me?'),
      notes: [[21, 250, L('富士は、動かない', 'Fuji does not move'), 22, -0.03], [31.6, 250, L('くずれる、ひとつ前', 'the moment before'), 21, 0.03]],
      goal: 40.8, drain: 12, gain: 0.36, slope: 2.2, relax: 0.3, check: [19], wallHurt: true, stk: 'whale', cat: [22.2, 300], fx: [[2.4, 'waveRise'], [5.7, 'sneezeIn'], [6.6, 'sneeze']],
      bounds: [[0, 60, 496], [5, 60, 496], [8, 140, 410], [12, 150, 400], [15, 60, 496], [19, 70, 480], [22, 200, 380], [26, 210, 380], [29, 60, 496], [32, 120, 330], [35, 200, 420], [38, 60, 496]],
      flow: [[4.5, 7.5, 90], [10, 13, -140], [18.8, 21, 140], [23, 25.6, -100], [30.6, 32.6, 130], [33, 36, -130]],
      traces: [{ id: 'whale', t: 14.6, L: 3.4, b: 300, a: 98, st: [0.25, 0.5] }, { id: 'fish', t: 27, L: 3, b: 350, a: 72, st: [0.25, 0.75] }],
      stars: [[3.4, 330], [8.6, 260], [11.6, 320], [20, 300], [23, 290], [25.4, 250], [32.4, 220], [35.4, 310], [39.2, 200]], haz: [[18.6, 19.4, 450, 450, 36], [39.4, 40.0, 420, 420, 34]],
      asks: [{ t: 35.4, kind: 'up', q: L('なみの 上に、つれてって！', 'Take me above the waves!'), yes: L('空だ！', 'The sky!'), none: L('まだ、なみの 中だ', 'Still in the waves.') }],
      memos: [[4.0, L('なみにも、かおを かいた', 'I drew a face on the wave, too.'), 3.4, 'joy'], [8.6, L('こわい ときは、うたうと いいよ', 'When you are scared, sing.'), 3.6], [25.8, L('クジラも、いきを しに くる', 'Whales come up to breathe, too.'), 3.6]],
      lines: [[0.8, 4.4, L('潮が、点を押す。', 'The tide pushes the dot.')]]
    },
    {
      id: '5', tune: L('ジムノペディ　サティ', 'Gymnopédie No.1, Satie'), theme: 'greek', lag: 2.3, name: L('飛ぶ矢', 'The Arrow'), when: L('紀元前450年ごろ　エレア', 'c. 450 BC, Elea'), hook: L('時間が、止まる', 'Time stands still'),
      fact: L('飛ぶ矢は、どの一瞬にも 止まっている。――ゼノン', 'In every instant, a flying arrow is still. — Zeno'),
      diary: L('はんぶん、また はんぶん。おいかけっこは、いつ おわるのかな。', 'Half, then half again. When does the chase end?'),
      notes: [[3.6, 170, L('一瞬に、動きはない', 'no motion in an instant'), 21, -0.03], [17.6, 180, L('では、いつ動く？', 'then when does it move?'), 22, 0.04]],
      goal: 41, drain: 12, gain: 0.22, slope: 2.0, relax: 0.3, check: [17.4], stick: 2.8, zeno: [[5.8, 13], [18.5, 32.6]], stk: 'turtle', cat: [18.2, 100],
      arrows: [[8, 180], [8, 240], [8, 420], [9.3, 140], [9.3, 320], [9.3, 380], [9.3, 440], [10.6, 220], [10.6, 280], [10.6, 340], [10.6, 400], [12, 120], [12, 180], [12, 380], [12, 440], [20.4, 200], [20.4, 260], [20.4, 320], [21.6, 340], [21.6, 400], [21.6, 140], [22.8, 120], [22.8, 180], [22.8, 240], [24, 300], [24, 360], [24, 420], [29.4, 160], [29.4, 220], [29.4, 400], [30.6, 300], [30.6, 360], [30.6, 420], [31.8, 140], [31.8, 200], [31.8, 260]],
      haz: [[25.7, 26.5, 392, 392, 152, 'ruler']], fx: [[24.5, 'rulerFall'], [24.95, 'ruler']],
      traces: [{ id: 'tortoise', t: 14, L: 3.4, b: 300, a: 108, st: [0.2, 0.6, 0.95] }, { id: 'icarus', t: 33.6, L: 4, b: 285, a: 112, st: [0.33, 0.66] }],
      stars: [[3.2, 300], [6.9, 300, { A: 70, P: 5 }], [9.3, 215], [11.3, 160], [12.6, 270], [20.4, 375], [21.9, 270, { A: 60, P: 4.4 }], [23.8, 200], [26.8, 250], [28.8, 290, { A: 60, P: 4.6 }], [31.2, 210], [39, 300]],
      asks: [{ t: 1.0, kind: 'stop', wait: 0.6, len: 4.2, q: L('とまって、って いったら、とまる？', 'If I say stop, will you stop?'), yes: L('ほんとに、とまった', 'You really stopped.'), none: L('いそいでるんだね', 'You are in a hurry.') }],
      memos: [[16, L('はんぶん、また はんぶん', 'Half, then half again.'), 3.4], [25.2, L('まっすぐな せんは、じょうぎで ひくの', 'You draw straight lines with a ruler.'), 3.8], [37, L('たかく とびすぎたんだ', 'He flew too high.'), 3.6]],
      lines: [[0.8, 4.6, L('飛んでいる矢も、一瞬を見れば止まっている。', 'In any one instant, a flying arrow is still.')], [0.1, 4.2, L('点が動かないと、時間も止まる。', 'If the dot stops, time stops too.'), 'z'], [4.6, 9, L('でも、旅人は止まらない。', 'But the traveler keeps walking.'), 'z'], [12, 16, L('光は、止まった時間の中でも動く。', 'Lights keep moving in stopped time.'), 'z']]
    },
    {
      id: '6', tune: L('月の光に', 'Au clair de la lune'), theme: 'soot', lag: 2.1, name: L('声の線', 'A Voice Drawn'), when: L('1860年　パリ', '1860, Paris'), hook: L('声が、線になる', 'A voice becomes a line'),
      loops: [[8.0, 270], [24.0, 310]],
      fact: L('煤に刻まれた歌。148年たって、はじめて聞かれた。', 'A song scratched in soot, first heard 148 years later.'),
      diary: L('あかい えりまきを ひろった。あったかい。ママの うたを、てんが うたって くれた。', 'I found a red scarf. It is warm. Ten sang Mommy\'s song for me.'),
      notes: [[3, 200, L('声のふるえを、煤の紙に', 'a trembling voice, on soot'), 20, -0.03], [13.6, 190, L('月の光に', 'Au clair de la lune'), 23, 0.03], [20.6, 190, L('聞こえない音', 'a sound no one hears'), 21, -0.03], [23.6, 180, '2008', 28, 0.04]],
      goal: 41.4, drain: 12, gain: 0.13, slope: 1.2, relax: 0.3, startY: 424, check: [20], song: true, heard: 22.6, scarf: 2.6, stk: 'note', cat: [12.4, 310],
      traces: [{ id: 'heart', t: 32.8, L: 3.2, b: 380, a: 80, st: [] }, { id: 'bell', t: 37, L: 3, b: 300, a: 44, st: [0.083] }],
      stars: melody(5, 0.55, ['A', 'B', 'A']).concat([[32.4, 380], [36.4, 270], [40.4, 270]]), haz: [],
      asks: [{ t: 28.6, kind: 'wave', wait: 0.9, len: 3.0, q: L('いっしょに、うたって', 'Sing with me.'), yes: L('じょうず！', 'You sing well!'), none: L('はずかしいの？', 'Are you shy?') }],
      memos: [[0.9, L('だれかの、わすれもの', 'Someone left this behind.'), 3.2], [7.6, L('このうた、しってる。ママの うた', 'I know this song. It is Mommy\'s song.'), 4], [12.4, L('ずかんに かいてあった。こえを、せんで かいたんだって', 'My book says someone drew a voice as a line.'), 4.8], [17.8, L('148ねん、だれにも きこえなかった', 'For 148 years, nobody could hear it.'), 4.2], [22.8, L('せんが、うたってる', 'The line is singing!'), 3.6, 'joy'], [36.4, L('てん、おぼえていてね', 'Remember it for me, Ten.'), 3.2], [39.6, L('ママの こえ、もう おもいだせない', 'I can\'t remember Mommy\'s voice anymore.'), 4.4, 'sad']],
      lines: []
    },
    {
      id: '7', tune: L('天国と地獄　オッフェンバック', 'Can-can, Offenbach'), theme: 'rope', lag: 2.0, name: L('一本の綱', 'The Tightrope'), when: L('1859年　ナイアガラ', '1859, Niagara'), hook: L('だれとも、すれ違えない', 'No one can pass'),
      fact: L('滝の上に、綱が一本。だれとも すれ違えない。', 'One rope above the falls. No one can pass.'),
      diary: L('つなの 上で オムレツを やいた 人の はなしを した。てんも、おなかが すくのかな。', 'I told Ten about the omelet man on the rope. Does Ten get hungry?'),
      notes: [[2.6, 430, L('滝の上に、一本', 'one rope above the falls'), 21, -0.03], [17.6, 130, L('戻る道はない', 'no way back'), 22, 0.04], [36.4, 420, L('だれだろう', 'who was it?'), 23, -0.04]],
      goal: 39.8, drain: 11, gain: 0.3, slope: 1.6, relax: 0.3, ringAlways: true, check: [21], stk: 'omelet', cat: [4.4, 466],
      chasers: [{ t: 3.5, y: 250, v: 22, until: 41, stay: true, span: 18 }],
      pads: [[7, 312, 188, 44], [13.5, 188, 312, 44], [20, 312, 188, 44], [26.5, 188, 312, 44], [32.5, 312, 188, 44]], hurt: 0.2,
      traces: [{ id: 'catenary', t: 14.9, L: 3.4, b: 335, a: 85, st: [0.25, 0.5, 0.75] }, { id: 'swing', t: 22, L: 3.3, b: 140, a: 34, st: [0.167, 0.833] }],
      stars: [[3.2, 400], [5.4, 370], [9, 150], [11.5, 150], [19, 370], [28.2, 400], [31, 370], [35, 150], [38.5, 150]], haz: wall(7.12, 8.3, 268, 496, RW).concat([[9.8, 10.6, 208, 208, 16], [13.62, 14.8, 150, 150, 92, null, RW], [18.6, 19.5, 155, 155, 100, 'tail'], [18.7, 19.4, 302, 302, 48, 'tailTip']], wall(20.12, 21.3, 268, 496, RW), [[26.62, 27.7, 150, 150, 92, null, RW]], wall(32.62, 33.8, 268, 496, RW), [[36.4, 37.2, 208, 208, 16]]),
      fx: [[9.0, 'omelet'], [10.4, 'flip'], [11.8, 'flip'], [13.2, 'flip'], [17.4, 'tailFall'], [17.9, 'tail'], [20.4, 'tailUp']],
      asks: [{ t: 28.0, kind: 'wave', amp: 46, wait: 1.0, len: 4.4, q: L('むこうの 人に、手を ふって', 'Wave to the person over there.'), yes: L('ふりかえした！', 'They waved back!'), none: L('いっちゃうよ', 'They are going away.') }],
      memos: [[4, L('むこうから、だれか くる', 'Someone is coming from the other side.'), 3.6], [9.4, L('つなの 上で、オムレツを やいたんだって。ほんとの はなし', 'A man cooked an omelet on the rope. It\'s true!'), 5, 'joy'], [12.4, L('たべたい', 'I want some.'), 2.4], [18.0, L('しっぽ！？', 'A TAIL?!'), 2.6], [34.6, L('あの 人にも、たびびとが いるの？', 'Does that person have a traveler, too?'), 4]],
      lines: [[3.4, 7.4, L('ハートを 輪に通すと、もう一つの輪へ ワープ。', 'Pass the heart through a ring to warp to the other one.')], [8.4, 13, L('一本の線の上では、だれともすれ違えない。', 'On a single line, no one can pass.')]]
    },
    {
      id: '8', tune: L('きらきら星', 'Twinkle, Twinkle'), theme: 'star', lag: 1.8, name: L('星の輪', 'Star Trails'), when: L('北の空　一晩', 'The northern sky, one night'), hook: L('未来の星は、動いている', 'Future stars still move'),
      loops: [[36.25, 260]],
      fact: L('ひと晩じゅう写すと、星は 輪をえがく。', 'Photograph all night, and the stars draw rings.'),
      diary: L('ほしが いっぱい。てんは、どの ほしでも いいよ。', 'So many stars. You can be any one of them, Ten.'),
      notes: [[4, 450, L('一時間に 15度', '15 degrees an hour'), 22, -0.03], [15.4, 130, L('動いているのは、どっち', 'which one is moving?'), 21, 0.03], [37, 430, L('夜明けまで', 'until dawn'), 22, 0.03]],
      goal: 40, drain: 11, gain: 0.3, slope: 2.2, relax: 0.3, check: [19.5], stk: 'star', cat: [33.4, 330], fx: [[5.0, 'meteor'], [6.45, 'crumbs']],
      traces: [{ id: 'retro', t: 11.2, L: 3.8, b: 310, a: 74, st: [0.2, 0.8] }, { id: 'halley', t: 26, L: 3.4, b: 180, a: 150, st: [0.15, 0.5, 0.85] }],
      stars: [[3.4, 290, { A: 24, P: 6 }], [6.4, 290, { A: 30, P: 6 }], [9.4, 330, { A: 45, P: 6.7, ph: 0.3 }], [18, 240, { A: 50, P: 6.2, ph: 0.1 }], [21.6, 300, { A: 92, P: 7, ph: 0.8 }], [24.4, 230, { A: 40, P: 5.3, ph: 0.4 }], [32, 270, { A: 100, P: 6.5, ph: 0.2 }], [35.4, 250, { A: 85, P: 5.8, ph: 0.5 }], [38.6, 300, { A: 34, P: 5 }]],
      haz: [[7.6, 8.6, 400, 400, 40], [20.6, 21.4, 140, 140, 38], [23, 23.8, 410, 410, 40], [30.4, 31.2, 420, 420, 42], [33.6, 34.4, 150, 150, 38]],
      asks: [{ t: 15.2, kind: 'yn', wait: 1.1, len: 4.6, q: L('あかい ほしが、てん？　はい↑　いいえ↓', 'Is the red star you? Yes: up. No: down.'), up: L('やっぱり！', 'I knew it!'), down: L('じゃあ、どこに いるの', 'Then where are you?'), none: L('ひみつ？', 'A secret?') }],
      memos: [[1.4, L('てんは、どの ほしだろう', 'Which star is Ten?'), 3.4], [5.9, L('ながれぼし！……じゃなくて、けしかす？', 'A shooting star! …No. Eraser crumbs?'), 4.4, 'joy'], [30, L('きて、さって、また くる', 'It comes, it goes, it comes again.'), 4]],
      lines: [[0.8, 5.4, L('未来の光は、まだ動いている。', 'Lights in the future are still moving.')], [6, 10.6, L('「いま」を過ぎた光は、もう動かない。', 'Once past now, they never move again.')]]
    },
    {
      id: '9', tune: L('月光　ベートーヴェン', 'Moonlight Sonata, Beethoven'), theme: 'moon', lag: 1.3, name: L('月の足跡', 'On the Moon'), when: L('1969年　静かの海', '1969, Sea of Tranquility'), hook: L('道が、切れる', 'The road breaks'),
      fact: L('風のない月では、足跡が 消えない。', 'No wind on the Moon. The footprints stay.'),
      diary: L('へんじが はやく なった。てんは、もう ちかくに いるのかな。', 'Your answers come faster now. Are you close by, Ten?'),
      notes: [[2.4, 170, L('体重 1/6', 'weight 1/6'), 24, -0.04], [8, 170, L('月まで 38万キロ', 'Moon: 380,000 km'), 21, 0.03], [17, 150, L('光なら、1.3びょう', 'by light: 1.3 seconds'), 22, -0.03], [37, 170, L('1.3びょう……？', '1.3 seconds…?'), 24, 0.03]],
      goal: 40.2, drain: 10, gain: 0.26, slope: 1.3, relax: 0.3, check: [18.4], grav: 0.2, hop: 42, stick: 1.4, stk: 'golf', cat: [24.8, 330], fx: [[4.2, 'rub'], [7.3, 'coinRoll']],
      gaps: [[13.4, 14.5], [21.4, 22.6], [27.2, 28.6], [31.6, 32.9], [35.7, 37.2]],
      traces: [{ id: 'golf', t: 9.5, L: 3.4, b: 395, a: 145, st: [0.2, 0.5, 0.8] }, { id: 'apollo', t: 22.4, L: 3.6, b: 300, a: 98, st: [0.25, 0.75] }],
      stars: [[3.4, 300], [6.6, 380], [8.2, 340], [12.8, 370], [13.95, 330], [16.4, 380], [19.5, 380], [22.2, 342], [26.5, 320], [28.0, 290], [29.6, 380], [30.8, 210], [32.2, 300], [35.0, 320], [36.5, 290], [38.8, 360]],
      haz: [[33.6, 34.3, 250, 250, 30], [38.0, 38.6, 240, 240, 30]],
      asks: [{ t: 16.2, kind: 'yn', wait: 1.0, len: 4.2, q: L('もう、月くらい ちかい？　はい↑　いいえ↓', 'Are you as close as the moon now? Yes: up. No: down.'), up: L('じゃあ、もうすぐだ', 'Then you are almost here.'), down: L('もっと、ちかいの？', 'Even closer?'), none: L('……', '…') }],
      memos: [[2, L('へんじが、はやく なった', 'Your answers come faster now.'), 2.8], [5.0, L('月に、すうじが かいてある', 'There is a number on the moon.'), 3.2], [8.6, L('月が、ころがってった……', 'The moon rolled away…'), 3.2, 'joy'], [12.2, L('月で、ゴルフを した 人が いるんだって', 'Someone played golf on the moon!'), 3.8], [36.4, L('てんは、どこに いるの？', 'Ten, where are you?'), 4]],
      lines: [[0.8, 4.6, L('重さは、六分の一。', 'One sixth of your weight.')], [9.0, 13.0, L('線が切れる。向こう側は、低くして受け止めて。', 'The line breaks. Catch them low on the other side.')]]
    },
    {
      id: '10', tune: L('前奏曲 ハ長調　バッハ', 'Prelude in C, Bach'), theme: 'atom', lag: 1.2, name: L('跳ぶ点', 'The Leap'), when: L('1913年　コペンハーゲン', '1913, Copenhagen'), hook: L('点が、二つになる', 'One dot becomes two'),
      fact: L('電子は あいだを通らず、光を出して 跳ぶ。', 'An electron leaps, never in between, and gives off light.'),
      diary: L('てんが ふたり いたら、ひとりは わたしの となりに いてね。', 'If there are two of you, Ten, one can stay right next to me.'),
      notes: [[9, 120, L('あいだに、いた時はない', 'it was never in between'), 21, -0.03], [20.4, 250, 'n = 3', 24, 0.05], [22.6, 140, 'n = 2', 24, -0.05], [30, 450, L('赤は浅く、青は深い', 'red is shallow, blue is deep'), 20, 0.03]],
      goal: 40.2, drain: 9, gain: 0.24, slope: 1.7, relax: 0.3, check: [24.2], sup: [[12.6, 23.0, 278]], stk: 'donut', cat: [37.4, 300], hurt: 0.2, fx: [[2.6, 'mugDown'], [3.4, 'mug'], [4.7, 'mugUp']], stkSay: L('わっかは、ドーナツ', 'Rings are donuts.'),
      pads: [[6.6, 200, 430, 44], [11.8, 400, 215, 28], [27.6, 170, 350, 44], [32.4, 370, 185, 28], [35.0, 160, 400, 44]],
      traces: [{ id: 'brown', t: 8.2, L: 3, b: 400, a: 42, st: [0.35, 0.8] }, { id: 'chirp', t: 19, L: 3.4, b: 395, a: 26, st: [0.15, 0.5] }, { id: 'positron', t: 28.8, L: 2.8, b: 350, a: 140, st: [0.5, 0.95] }],
      stars: [[3.4, 260], [6.2, 180], [11.5, 380], [13.4, 190], [15.0, 366], [16.9, 176], [18.9, 300], [21.1, 250], [23.2, 300], [25.8, 290], [27.2, 150], [32.8, 372], [34.4, 170], [36.6, 160], [38.4, 384]],
      haz: [[5.9, 6.57, 398, 398, 96, null, RW]].concat(wall(6.62, 7.4, 60, 345, RW), [[14.0, 14.5, 150, 150, 30], [16.0, 16.5, 278, 278, 26], [17.8, 18.3, 410, 410, 30], [19.8, 20.3, 200, 200, 30], [21.7, 22.2, 278, 278, 26], [27.25, 27.57, 380, 380, 112, null, RW], [27.62, 28.4, 165, 165, 105, null, RW]], [[34.3, 34.97, 390, 390, 104, null, RW]], wall(35.02, 35.8, 60, 325, RW)),
      asks: [{ t: 23.6, kind: 'yn', wait: 1.0, len: 3.6, q: L('てんは、ふたり いるの？　はい↑　いいえ↓', 'Are there two of you? Yes: up. No: down.'), up: L('どっちも、てんだね', 'Both of them are you.'), down: L('じゃあ、どっちが ほんもの？', 'Then which one is the real you?'), none: L('……', '…') }],
      memos: [[4.0, L('パパの マグカップ！', 'Daddy\'s mug!'), 2.8, 'joy'], [12.7, L('ふたつの みちを、いちどに とおれるんだって', 'They say it can go on two roads at once.'), 4.2], [34.8, L('わたしも、ふたりに なれたら いいのに', 'I wish there were two of me, too.'), 4]],
      lines: [[0.8, 5, L('ハートを 輪に通すと、もう一つの輪へ 跳ぶ。', 'Pass the heart through a ring: it leaps to the other one.')], [5.2, 8.6, L('跳んだ跡は、崖になる。', 'The leap leaves a cliff.')]]
    },
    {
      id: '11', tune: L('家路　ドヴォルザーク', 'Largo, Dvořák'), theme: 'road', lag: 1.1, name: L('道程', 'The Road'), when: L('1914年　高村光太郎', '1914, Kotaro Takamura'), hook: L('言葉が、道になる', 'Words become the road'),
      fact: L('僕の後ろに道は出来る　――高村光太郎『道程』', 'Behind me, a road is made. — Kotaro Takamura'),
      diary: L('あした、ママの けしゴムを つかいきる。ねがいごとは、ひみつ。', 'Tomorrow I will use up Mommy\'s eraser. My wish is a secret.'),
      notes: [[4, 440, L('道は、まだない', 'no road yet'), 23, -0.03], [23, 450, L('歩くと、できる', 'walk, and it is made'), 22, 0.03]],
      goal: 41.2, drain: 10, gain: 0.22, slope: 2.1, relax: 0.3, check: [18.2], stk: 'pencil', hurt: 0.12, fx: [[5.5, 'juice'], [11.0, 'juiceOut']], juice: { t0: 5.5, t1: 7.8, t2: 11.0, t3: 13.6, y: 338 },
      words: word('僕の前に', 7, 320, -14).concat(word('道はない', 15.5, 150, 16), word('僕の後ろに', 24, 330, -14), word('道は出来る', 33, 400, -14)),
      wordsEn: word('NO ROAD', 7, 320, -8, 0.25, 35).concat(word('BEFORE', 15.5, 150, 10, 0.25, 35), word('BEHIND ME', 24, 330, -7, 0.25, 35), word('A ROAD', 33, 400, -12, 0.25, 35)),
      gaps: [[6.98, 8.44], [15.48, 16.94], [23.98, 25.8], [32.98, 34.8]], gapsEn: [[6.98, 8.75], [15.48, 17], [23.98, 26.25], [32.98, 34.5]],
      traces: [{ id: 'coast', t: 9.6, L: 3.8, b: 240, a: 50, st: [0.15, 0.85] }, { id: 'tern', t: 18.2, L: 4.2, b: 275, a: 100, st: [0.12, 0.5, 0.88] }, { id: 'grow', t: 26.2, L: 3.4, b: 290, a: 88, st: [0.2, 0.7] }],
      stars: [[3.2, 300], [8.0, 250], [14.6, 150], [16.4, 145], [25.1, 250], [31.6, 320], [34.1, 330], [39.6, 270]], haz: [[4.2, 4.9, 250, 250, 34], [13.9, 14.4, 300, 300, 34], [20.8, 21.4, 230, 230, 30], [28.0, 28.6, 150, 150, 30], [36.0, 36.6, 250, 250, 32], [38, 38.7, 190, 190, 36]],
      guide: [[7, 320], [9, 268], [15.5, 150], [17.3, 202], [24, 330], [26, 268], [33, 400], [35.2, 344]],
      asks: [{ t: 29.7, kind: 'yn', wait: 1.0, len: 3.1, q: L('あした、ママの けしゴム つかうの。いい？　はい↑　いいえ↓', 'Tomorrow I will use Mommy\'s eraser. Okay? Yes: up. No: down.'), up: L('うん。ねがい、かなうかな', 'Okay. Will my wish come true?'), down: L('……でも、つかいたいの', '…But I want to use it.'), none: L('……', '…') }],
      memos: [[2.4, L('はしらに、せいくらべの せん', 'Height marks on the post.'), 3.4], [6.0, L('あっ、ジュース！', 'Oh! Juice!'), 2.6, 'joy'], [12.8, L('みちは、うしろに できる', 'The road is made behind you.'), 3.4], [36.6, L('つかいきったら、ねがいが かなうんだって', 'If you use it all up, your wish comes true.'), 4.2]],
      lines: [[0.8, 5.4, L('線が切れる所では、言葉が道になる。', 'Where the line breaks, words become the road.')]]
    },
    {
      id: '12', tune: L('蛍の光', 'Auld Lang Syne'), theme: 'road', themes: [[0, 'road'], [9, 'moon'], [17, 'star'], [25, 'wave'], [33, 'slope'], [41, 'ash']], lag: 1.25, name: L('消しゴム', 'The Eraser'), when: L('十二夜め', 'The twelfth night'), hook: L('道が、消えていく', 'The road is vanishing'),
      fact: L('消された道の上に、足跡がひとつ残った。', 'On the erased road, one footprint remained.'), diary: L('', ''),
      goal: 47.8, drain: 9, gain: 0.28, slope: 1.2, relax: 0.3, boss: true, check: [15.2, 32.6],
      eraser: { t0: 4.4, warn: [14.8, 27.2, 39.4], peaks: [17.6, 30.0, 42.0], rel: [[4.4, -760], [5.4, -420], [8, -360], [14, -340], [16.2, -240], [17.0, -170], [18.4, -170], [19.8, -300], [21, -340], [26.5, -330], [28.6, -236], [29.4, -165], [30.8, -165], [32.2, -300], [33.4, -340], [38.5, -330], [40.6, -232], [41.4, -160], [42.8, -160], [44.2, -300], [45, -340], [48, -330]] },
      traces: [{ id: 'voyager', t: 9.6, L: 3.4, b: 262, a: 80, st: [0.2, 0.9] }, { id: 'tracks', t: 21.4, L: 3.2, b: 418, a: 34, st: [0.12, 0.6] }, { id: 'hayabusa', t: 34.6, L: 3.6, b: 300, a: 96, st: [0.12, 0.55] }],
      stars: [[3, 300], [6.2, 260], [8.6, 240], [14.4, 400], [18, 420], [20.4, 396], [26, 400], [30, 430], [33.4, 220], [42, 400], [45.6, 270]],
      haz: [[13.4, 14, 270, 270, 30], [19.4, 20, 300, 300, 30], [25.2, 25.8, 260, 260, 30], [32, 32.6, 350, 350, 30], [40, 40.8, 300, 300, 32]],
      memos: [[1, L('ママの なまえを かいた けしゴム', 'An eraser with Mommy\'s name on it.'), 3.6], [8, L('ごしごし。つかいきるの', 'Rub, rub. I will use it all up.'), 3.4], [18.6, L('あ……みちが、きえちゃう', 'Oh… the road is going away.'), 3.6, 'sad'], [31.2, L('ごめんね、てん。でも、あいたいの', 'Sorry, Ten. But I want to see her.'), 4, 'sad'], [38.2, L('もうすこし', 'Almost.'), 3], [42, L('ママ', 'Mommy.'), 2.6, 'sad'], [45, L('……なくなっちゃった', '…It\'s all gone.'), 4, 'sad']],
      stallSay: [L('シールは、きえないね', 'Stickers don\'t rub off.'), L('てんに あげた シールだ', 'Those are the stickers I gave you.')],
      lines: [[0.8, 5, L('消しゴムが、来る。', 'The eraser is coming.')], [5.4, 8.6, L('上りすぎないで。下り坂で、逃がして。', 'Don\'t climb too long. Run downhill.')]]
    }
  ];
  // なぞる線の上に、光を置く
  K.STAGES.forEach(function (st) {
    (st.traces || []).forEach(function (t) { (t.st || []).forEach(function (u) { st.stars.push([+(t.t + t.L * u).toFixed(3), Math.round(t.b - t.a * K.TRACES[t.id].f(u)) - 20]); }); });
    st.stars.sort(function (a, b) { return a[0] - b[0]; });
  });
  K.stageById = function (id) { for (var i = 0; i < K.STAGES.length; i++) if (K.STAGES[i].id === id) return K.STAGES[i]; return null; };
})(typeof window !== 'undefined' ? window : globalThis);
