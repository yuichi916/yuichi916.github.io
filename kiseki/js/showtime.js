// 見せ場の出し方の型（第5案 8.）: 予告 → 登場（止め絵） → 逃げる → 落ち。見た目だけ（遊びの決まり sim.js には触らない）
//  予告: その夜の大きな出来事（stage.fx）の 1 秒前から、画面のはしが小さくゆれ、旅人が上を見る「ん？」
//  登場: 出た瞬間に白く光り、旅人のまわりに集中線、画面の上に手書きの大きな擬音（赤）、旅人の頭の上に「!?」、カメラが一瞬寄る
// scene.js が S.reset で SH.reset、S.update で SH.update、出来事を SH.onEvent、いちばん上で SH.draw を呼ぶ
(function (root) {
  'use strict';
  var K = root.K, C = K.C, SH = K.show = {};
  // 登場の出来事 → 擬音（ja, en）と、予告の文
  var HIT = {
    ballGo: ['ごろんっ！', 'ROLL!'], sneeze: ['へっくしょーん！', 'ACHOO!'], ruler: ['ドスーン！', 'THOOM!'], tail: ['バシーン！', 'WHAM!'],
    crumbs: ['……けしかす？', '...eraser crumbs?'], coinRoll: ['ごろごろごろっ！', 'ROLL ROLL!'], mug: ['ドンッ！', 'THUNK!'], juice: ['ザバーッ！', 'SPLOOSH!'],
    // 二章（js/ch2fx.js が絵を描く）
    plane: ['ビューン！', 'WHOOSH!'], chime: ['キーンコーン！', 'DING-DONG!'], batsuRain: ['ザクッ ザクッ！', 'STAB STAB!'], eraserGiant: ['ゴシゴシッ！', 'SCRUB SCRUB!'], sphere: ['ぬっ！', 'BLOOP!'], takoMarch: ['ぴょこぴょこっ！', 'BOING BOING!'], whistle: ['ピーッ！', 'TWEEET!']
  };
  SH.HIT = HIT; // 二章のページの部品（js/ch2/pNN.js）は、ここに自分の見せ場の擬音を足せる
  var st;
  SH.reset = function () { st = { hit: null, pre: {}, t: 0 }; };
  SH.reset();
  // いちばん近い、これからの登場（stage.fx の時刻）
  function nextHit(sim) { var fx = sim.stage.fx || [], t = sim.stageT(), i; for (i = 0; i < fx.length; i++) if (HIT[fx[i][1]] && fx[i][0] > t - 0.01) return { t: fx[i][0], k: fx[i][1], i: i }; return null; }
  SH.update = function (dt, sim) {
    if (st.hit) { st.hit.t += dt; if (st.hit.t > 1.6) st.hit = null; }
    if (!sim || sim.ending || !sim.T || !sim.T.active) return;
    var n = nextHit(sim), S = K.Scene; if (!n) return; var lead = n.t - sim.stageT();
    // 予告: 1 秒前から、ゆれがだんだん大きく。0.9 秒前に旅人が気づく
    if (lead < 1.0 && lead > 0) { if (S) S.shake = Math.max(S.shake || 0, 0.04 + 0.1 * (1 - lead)); if (!st.pre[n.i] && lead < 0.9) { st.pre[n.i] = 1; st.look = 0.9; if (K.moves && K.moves.say) { K.moves.say(sim, K.T('ん？', 'Hm?')); K.moves.cue('lookUp', 0.9); } } }
    if (st.look > 0) st.look -= dt;
  };
  SH.onEvent = function (e, sim) {
    if (!HIT[e.type] || !sim) return; var S = K.Scene;
    st.hit = { t: 0, k: e.type, s: K.T(HIT[e.type][0], HIT[e.type][1]), rot: (Math.random() - 0.5) * 0.12 };
    if (S) { S.punch = Math.max(S.punch || 0, 3); S.shake = Math.max(S.shake || 0, 0.3); }
  };
  // 旅人の頭は上を見る（pose が読む）
  SH.lookUp = function () { return st.look > 0 ? K.smooth(Math.min(1, st.look / 0.25)) : 0; };
  SH.shocked = function () { return st.hit && st.hit.t < 1.1; };
  SH.draw = function (ctx, sim, SX) {
    var h = st.hit; if (!h || !sim || !sim.T) return; var T = sim.T, x = SX(T.X), y = T.y - 34, t = h.t, i;
    ctx.save();
    // 白い光（すぐ消える）
    if (t < 0.18) { ctx.globalAlpha = 0.55 * (1 - t / 0.18); ctx.fillStyle = '#fffaf0'; ctx.fillRect(0, 0, C.W, C.H); }
    // 集中線（旅人のまわり。0.5 秒）
    if (t < 0.5) { var a = t < 0.06 ? t / 0.06 : 1 - (t - 0.06) / 0.44; ctx.globalAlpha = 0.5 * a; ctx.strokeStyle = '#22305c'; ctx.lineCap = 'round';
      for (i = 0; i < 34; i++) { var an = i / 34 * 6.2832 + K.hash(i, 7, 3) * 0.12, r0 = 58 + K.hash(i, 8, 3) * 40, r1 = 300 + K.hash(i, 9, 3) * 260; ctx.lineWidth = 1 + K.hash(i, 10, 3) * 2.2; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); ctx.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); ctx.stroke(); } }
    // 頭の上の「!?」
    if (t < 1.1) { var ka = t < 0.08 ? t / 0.08 : t > 0.85 ? 1 - (t - 0.85) / 0.25 : 1, bounce = t < 0.2 ? 1.6 - 0.6 * (t / 0.2) : 1;
      ctx.save(); ctx.translate(x + 8, T.y - 92); ctx.scale(bounce, bounce); K.sceneText(ctx, '!?', 0, 0, 30, { col: '#c8341f', halo: 5, rot: -0.12, alpha: Math.max(0, ka) }); ctx.restore(); }
    // 手書きの大きな擬音（画面の上のほう）
    if (t < 1.5) { var kb = t < 0.1 ? t / 0.1 : t > 1.1 ? 1 - (t - 1.1) / 0.4 : 1, sc = t < 0.14 ? 1.9 - 0.9 * K.smooth(t / 0.14) : 1 + 0.02 * Math.sin(t * 20) * (t < 0.5 ? 1 : 0);
      ctx.save(); ctx.translate(C.W * 0.58, 130); ctx.scale(sc, sc); K.sceneText(ctx, h.s, 0, 0, K.lang === 'en' ? 46 : 52, { col: '#c8341f', halo: 9, rot: h.rot - 0.06, alpha: Math.max(0, kb) }); ctx.restore(); }
    ctx.restore();
  };
})(typeof window !== 'undefined' ? window : globalThis);
