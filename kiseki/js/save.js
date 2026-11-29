// 保存。読み書きは配信先の層 K.PF を通す（Playgama は Bridge の storage だけ、CrazyGames は SDK の data、file:// の時だけブラウザの中）。
// 失敗・やり直しの回数は、あとの章の物語で使う
(function (root) {
  'use strict';
  var K = root.K, KEY = 'kiseki.save.v3';
  // stk: もらったシール。got = お題のシールの夜番号、cats = 隠れた猫を見つけた夜番号（1章の終わりの机で枚数を読む）
  // once: 一回だけの書き込みを、もう見せたか。set.mute: 自分で音を消した（ミュートのボタン）。set.lang: 自分で選んだ言葉（選んでいなければ null）
  // raw: 夜ごとに、はじめて通った時の生の線（5章で、あなたが自分の線を歩くため。1秒に20点、高さ/2 を36進2字、道の切れ目は '--'）
  // fp: 夜ごとの、しくじった場所（[旅人の位置の秒×10, わけ]、30 個まで）
  var def = function () { return { v: 2, unlocked: 1, best: {}, raw: {}, fp: {}, scarf: false, first: null, ch1: false, stats: { retries: 0, falls: 0, rewinds: 0, plays: 0, sec: 0 }, set: { bgm: 0.7, sfx: 0.9, lang: null, mute: false }, stk: { got: [], cats: [] }, once: {} }; };
  K.save = def();
  function take(s) {
    try { if (s) { var o = JSON.parse(s), d = def(), sk = o.stk || {}; K.save = Object.assign(d, o, { stats: Object.assign(d.stats, o.stats || {}), set: Object.assign(d.set, o.set || {}), stk: { got: Array.isArray(sk.got) ? sk.got : [], cats: Array.isArray(sk.cats) ? sk.cats : [] }, once: o.once || {} }); } } catch (e) { K.save = def(); }
    return K.save;
  }
  // 起動の時に一度だけ。Promise で K.save を返す（Bridge は読み出しを待つ）
  K.loadSave = function () {
    // 前の版は絵日記の絵（JPEG）をブラウザの中に残していた。いまは線の数字から描き直すので、残りを片づける（file:// の時だけ）
    if (K.PF && K.PF.dropLocal) K.PF.dropLocal('kiseki.pic.');
    if (!K.PF) return Promise.resolve(K.save);
    return K.PF.load(KEY).then(take, function () { K.save = def(); return K.save; });
  };
  // シールをもらう（同じ夜は一枚だけ）。kind: 'got' | 'cats'
  K.addStk = function (kind, night) { var s = K.save.stk || (K.save.stk = { got: [], cats: [] }), a = s[kind] || (s[kind] = []); if (a.indexOf(night) < 0) { a.push(night); a.sort(function (x, y) { return x - y; }); K.store(); return true; } return false; };
  // 道に貼るシールの列（十二夜）: 夜番号の数と、'c'+夜番号（猫）
  K.stkList = function () { var s = K.save.stk || { got: [], cats: [] }; return s.got.filter(function (n) { return n < 12; }).concat(s.cats.map(function (n) { return 'c' + n; })); };
  // 書く。Bridge へは数秒に一回まとめて書く（同じ中身なら書かない）。保存できない環境では、そのまま遊ぶ
  K.store = function () { try { if (K.PF) K.PF.write(KEY, JSON.stringify(K.save)); } catch (e) { /* 保存できなくても遊べる */ } };
  K.clearSave = function () { var keep = { lang: K.save.set.lang, mute: K.save.set.mute }; K.save = def(); K.save.set.lang = keep.lang; K.save.set.mute = keep.mute; K.store(); };
})(typeof window !== 'undefined' ? window : globalThis);
