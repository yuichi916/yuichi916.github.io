// なぞると よみがえる「軌跡」。f(u) は 0〜1 を受けて高さ（上が正）を返す
(function (root) {
  'use strict';
  var K = root.K, P2 = Math.PI * 2, T = K.TRACES = {};
  function def(id, ja, en, fja, fen, f) { T[id] = { id: id, name: { ja: ja, en: en }, fact: { ja: fja, en: fen }, f: f }; }
  function hop(x) { return 4 * x * (1 - x); }
  function fr(x) { return x - Math.floor(x); }
  var bH = [1, 0.6, 0.36, 0.2], bD = bH.map(Math.sqrt), bS = bD.reduce(function (a, b) { return a + b; }, 0);
  var BR = [0, 0.7, -0.35, 0.5, -0.8, -0.1, -0.9, 0.2, 0.95, 0.1, 0.4];
  function beat(q) { // 心電図の一拍
    function b(c, w, h) { var d = (q - c) / w; return h * Math.exp(-d * d); }
    return b(0.16, 0.06, 0.16) + b(0.40, 0.055, 1) - b(0.52, 0.045, 0.34) + b(0.74, 0.085, 0.3);
  }
  def('walk', '歩く人の頭', 'A walking head', '歩くとき、頭は波をえがいて進む。', 'When you walk, your head draws a wave.', function (u) { return -Math.cos(P2 * 3 * u); });
  def('hare', 'ノウサギの跳ね', 'A hare\'s leaps', 'ラエトリの灰には、ゾウやウサギの足跡も残っている。', 'The ash of Laetoli kept elephant and hare tracks too.', function (u) { return hop(fr(u * 3 - 1e-6)); });
  def('wheel', '車輪のしるし', 'A mark on a wheel', '転がる輪の一点がえがく線。さかさにすると、いちばん速く下れる坂になる。', 'A point on a rolling wheel. Upside down, it is the fastest slide.', function (u) { var q = fr(u * 2 - 1e-6) * P2, th = q, i; for (i = 0; i < 7; i++) th -= (th - Math.sin(th) - q) / Math.max(0.12, 1 - Math.cos(th)); return (1 - Math.cos(th)) / 2; });
  def('bounce', 'はずむ玉', 'A bouncing ball', 'はずむたびに、少しずつ低くなる。止まるまで、音の間は短くなる。', 'Each bounce is lower, and the beats come closer.', function (u) { var x = u * bS, i; for (i = 0; i < 3 && x > bD[i]; i++) x -= bD[i]; return bH[i] * hop(Math.min(1, x / bD[i])); });
  def('cannon', '投げた石', 'A thrown stone', '投げたものは、みんな同じ形の線を空に残す。', 'Everything thrown leaves the same kind of curve.', hop);
  def('leaf', '落ち葉', 'A falling leaf', '落ち葉は、まっすぐ落ちない。ゆれながら、道をさがす。', 'A leaf never falls straight. It sways its way down.', function (u) { return 1 - 2 * u + 0.3 * Math.sin(P2 * 3 * u); });
  def('owl', 'フクロウの飛びかた', 'An owl\'s dive', 'フクロウの羽は、ほとんど音をたてない。', 'An owl\'s wings make almost no sound.', function (u) { return -Math.sin(Math.PI * u); });
  def('whale', 'クジラの跳ね', 'A whale\'s breach', '海の底から空まで、体を持ちあげる。', 'From the deep, it lifts itself into the sky.', function (u) { return -Math.cos(P2 * u); });
  def('fish', 'トビウオ', 'Flying fish', '波の上を、つばさのようなひれで飛ぶ。', 'It glides above the waves on fins like wings.', function (u) { return hop(fr(u * 2 - 1e-6)); });
  def('tortoise', 'アキレスと亀', 'Achilles and the tortoise', '半分、また半分。追いつくまでに、いくつの半分があるだろう。', 'Half, then half again. How many halves until you catch up?', function (u) { return -1 + 2 * (1 - Math.pow(2, -5 * u)) / (1 - 1 / 32); });
  def('icarus', 'イカロスの飛びかた', 'The flight of Icarus', 'ろうの翼で高く飛びすぎた、昔話の若者。', 'A boy of legend who flew too high on wings of wax.', function (u) { return u < 0.66 ? -1 + 2 * Math.pow(u / 0.66, 0.85) : 1 - 2.2 * Math.pow((u - 0.66) / 0.34, 1.35); });
  def('heart', '心臓の線', 'A heartbeat', '1900年代のはじめ、心臓の鼓動を、くわしい線に写せるようになった。', 'In the early 1900s, a heartbeat could be drawn in fine detail.', function (u) { return beat(fr(u * 2 - 1e-6)); });
  def('bell', '鐘の音', 'The sound of a bell', '鳴ったあとの音は、小さな波になって消えていく。', 'After the strike, the sound fades in smaller waves.', function (u) { return Math.sin(P2 * 3 * u) * Math.exp(-1.9 * u); });
  def('catenary', '綱のたるみ', 'A hanging rope', '両はしを持った綱は、いつも決まった形にたれる。懸垂線という。', 'A rope held at both ends always hangs in one shape: the catenary.', function (u) { var k = 1.7; return (Math.cosh(k * (2 * u - 1)) - Math.cosh(k)) / (Math.cosh(k) - 1); });
  def('swing', '振り子', 'A pendulum', '1851年、パリ。揺れる振り子の跡が、地球の自転を見せた。', 'Paris, 1851: a pendulum\'s trace showed the Earth turning.', function (u) { return Math.sin(P2 * 1.5 * u); });
  def('retro', '惑星の後もどり', 'A planet turns back', '火星は、ときどき空を後もどりして見える。追いこすのは、地球のほう。', 'Mars seems to go backward. It is Earth, overtaking.', function (u) { return -1 + 2 * u + 0.55 * Math.sin(P2 * 2 * u); });
  def('halley', 'ハレー彗星', 'Halley\'s Comet', '約76年で、ひとまわり。来て、去って、また来る。', 'One round in about 76 years. It comes, it goes, it returns.', function (u) { var d = (u - 0.5) / 0.2; return -Math.exp(-d * d); });
  def('golf', '月のゴルフボール', 'Golf on the Moon', '1971年、月で打たれたゴルフボールは、約37メートル先で止まった。', 'In 1971 a golf ball hit on the Moon came to rest about 40 yards away.', hop);
  def('apollo', '帰り道', 'The way home', '月のうらをまわると、力を使わなくても地球へ帰れる道がある。', 'Swing behind the Moon, and there is a path home that needs no engine.', function (u) { return Math.sin(P2 * u); });
  def('brown', 'ふるえる粒', 'A trembling grain', '水の中の粒は、見えない分子に押されて、でたらめに動く。', 'A grain in water jitters, pushed by molecules no one can see.', function (u) { var x = u * 10, i = Math.min(9, Math.floor(x)); return K.lerp(BR[i], BR[i + 1], x - i); });
  def('positron', '逆に曲がる線', 'The track that bent the other way', '1932年、電子と逆に曲がる飛跡が写った。反物質が、はじめて見つかった。', 'In 1932 one track bent the wrong way. Antimatter was found.', function (u) { return Math.pow(u, 2.1); });
  def('chirp', '13億年前のふるえ', 'A tremor 1.3 billion years old', '二つのブラックホールが、ひとつになった跡。13億年かけて届いた。', 'Two black holes became one. The tremor took 1.3 billion years to arrive.', function (u) { var e = u < 0.82 ? 0.35 + 0.65 * Math.pow(u / 0.82, 1.6) : Math.exp(-(u - 0.82) * 11); return e * Math.sin(P2 * (1.5 * u + 2.0 * u * u)); });
  def('coast', '歩いて測った海岸', 'A coast measured on foot', '伊能忠敬は、地球ひとまわりぶんを歩いて、日本の形を線にした。', 'Ino Tadataka walked the length of the globe to draw Japan.', function (u) { return 0.5 * Math.sin(P2 * 1.3 * u + 0.4) + 0.3 * Math.sin(P2 * 2.9 * u + 1) + 0.2 * Math.sin(P2 * 4.3 * u) - 0.35; });
  def('tern', 'キョクアジサシ', 'The Arctic tern', '北の極から南の極へ。一生で、月まで3往復ぶん飛ぶ。', 'From pole to pole. In a lifetime, three trips to the Moon and back.', function (u) { return Math.cos(P2 * u); });
  def('grow', '背のびの線', 'A growing child', '柱のきず、母子手帳の線。大きくなった跡。', 'Marks on a doorframe. The trace of growing up.', function (u) { return -1 + 2 * Math.log(1 + 9 * u) / Math.log(10); });
  def('voyager', 'ボイジャーの道', 'Voyager\'s path', '2026年11月、ボイジャー1号は、光で一日の遠さに届いた。', 'In November 2026, Voyager 1 reached one light-day from home.', function (u) { return u < 0.48 ? -Math.pow(u / 0.48, 1.6) : -1 + 2 * Math.pow((u - 0.48) / 0.52, 0.92); });
  def('tracks', '火星のわだち', 'Wheel tracks on Mars', '火星の車は、45キロを走った。最後に送ってきたのは、暗い空だった。', 'A rover drove 45 km on Mars. The last thing it sent was a dark sky.', function (u) { return 0.6 * Math.sin(P2 * 2 * u) * (1 - 0.5 * u) + 0.25 * Math.sin(P2 * 3.4 * u + 1); });
  def('hayabusa', 'はやぶさの帰り道', 'Hayabusa comes home', '2010年、探査機はやぶさは、カプセルを届けて、空で燃えつきた。', 'In 2010 Hayabusa delivered its capsule and burned up in the sky.', function (u) { return 1 - 2 * Math.pow(u, 1.45); });
  // 面の中の高さ
  K.traceY = function (tr, u) { return tr.b - tr.a * T[tr.id].f(K.clamp(u, 0, 1)); };
})(typeof window !== 'undefined' ? window : globalThis);
