// 二章 19 ページ「持久走」の部品（六時間目　体育）。校庭が、なぜか 運動会のごった煮になる
//  決まり（二章）: ドクン＝ハートの所の線に 心電図の波を きざむ。旅人は ひとりで歩き、波を ふむと 跳ぶ（跳ぶかは、線を描いた時に決まる）
//  動く物は、旅人の歩いた所で動く（旅人が来た時に いる所が、いつも同じ）。だから 帯（線の先が この間で ドクン）を 先に出せる
//  見せ場（紙の時刻＝線の先が その所を通る時刻。旅人が通るのは 1.8 秒ほど あと。帯は その 0.6〜1 秒 手前）:
//    5.0 / 7.2  ハードル（一回）
//    9.8 サッカーボールが ころがってくる（一回）→ 12.4 大玉ころがしの大玉（すばやく 二回）。落ち: 紅白帽の子たちが「まってー！」
//   14〜16.4 「2しゅうめ」（ひと休み。シャボン玉）
//   17.2〜18.4 ドッジボール（頭の高さ。青い帯＝ここでは ドクンしない。波をふむと 跳ねて当たる）。落ち: 最後の一球が ナギの顔に「がんめん セーフ！」
//   20.3 / 22.1 / 23.9 大縄とび（縄は 旅人の歩みに合わせて回る。縄が足もとに来る所の手前に 帯）。落ち: 「クラス しんきろく！」
//   25.9 跳び箱 8段（二回）。ぶつかると がらがら くずれる。落ち: ふたが あいて、かくれんぼの子が「……みつかった」
//   27〜29 「3しゅうめ さいご」。バレーのサーブが道に落ちる。上を通ると レシーブで ぽよん（ひとりでに跳ぶ）
//   29.8 / 30.4 / 31.3 応援団「フレー！ フレー！ ミ・チ！」（帯が三つ。その波で 旅人が跳んで、ぶら下がった パンを くわえる）
//   点の時刻 34.6 から 校庭が遠くなり（色がぬけ、まわりがゆっくりになる）、36.4 から 線がふるえる。ここは まじめに。ゴールのあと AED の場面
//  打ち上げの白いボールのような「フライ」は、点がよける物（sim.haz の kind 'fly'。絵はここで描く）
(function (root) {
  'use strict';
  var K = root.K; K.CH2P = K.CH2P || {};
  var st = (K.STAGES || []).filter(function (s) { return s.id === '19'; })[0];
  if (!st) return;
  var C = K.C, SC = C.SCROLL, PI = Math.PI;
  function L(ja, en) { return { ja: ja, en: en }; }
  function H(a, b, c) { return K.hash(a, b, c); }
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sm(f) { return K.smooth(f); }

  // ================= 1) ページのデータ =================
  // 置き場（紙の時刻）。動く物は [会う所, 速さ（旅人の歩みの何倍）, 動きだす所（会う所の何 px 手前に旅人が来た時）]
  var HUR = [[5.0, 40], [7.2, 40]];
  var SOC = [[9.8, 0.5, 220]], ODA = [12.4, 0.18, 900];
  var DODGE = [17.2, 17.8, 18.4], DK = 230 / SC, DL = 161, DR = 11;
  var ROPE_S = [20.3, 22.1, 23.9], ROPE_A = 19.7, ROPE_B = 24.3;
  var BOX = 25.86, PAD = 27.9, SERVE = [28.3, 29.0];
  var CHEER = [29.8, 30.4, 31.3], PANH = 128, PAN = [CHEER[0] + 72 / SC, CHEER[2] + 72 / SC], QUIET = 34.6;
  st.fx = [[1.6, 'whistle'], [10.9, 'p19odama'], [17.7, 'p19dodge'], [18.6, 'p19nawa'], [24.3, 'p19box'], [PAD + 0.2, 'p19serve'], [28.6, 'p19ouen']];
  //  （ch2fx.js が 14.0 と 27.0 に 周回の札を 上に出すので、その間は 帯を出さない。27〜29 は ひとりでに跳ぶ サーブ）
  st.check = [14.5];
  st.drain = 6.9; st.gain = 0.27; st.obsHurt = 0.15;
  // 線は 上のほうから始まる（何もしないと シャボン玉に とどかない）。坂の効きは 弱め（持久走の 速さが そろうように）
  st.startY = 236; st.slope = 0.5; st.relax = 0.5;
  // 光（シャボン玉）。旅人が歩いている所に（跳んでいる所・縄の中は さける）。物の前後は 道が平らになる高さに
  st.stars = [[1.8, 300], [2.7, 292], [3.6, 288], [6.05, 288], [8.4, 288], [10.95, 288], [13.9, 280], [14.8, 256, { A: 16, P: 2.2 }], [15.6, 272], [17.5, 276], [18.1, 276], [18.85, 280], [20.95, 280], [22.75, 280], [24.65, 280], [27.3, 282], [29.45, 282], [33.1, 292], [34.4, 262], [35.6, 292], [36.8, 275]];
  // フライ（点がよける）。kind 'fly' は scene.js が描かないので、ここで野球のボールに描く
  st.haz = [[7.6, 8.0, 228, 228, 24, 'fly'], [14.2, 14.6, 262, 262, 24, 'fly'], [26.2, 26.6, 220, 220, 24, 'fly'], [33.6, 34.1, 226, 226, 24, 'fly']];
  st.obs = [];          // 道の上の物は、init で 旅人に会う順に足す
  st.bounce = [[PAD, 50]];  // バレーボールの落ちる所（レシーブ）
  // 上の帯の字（下の文・ふきだし・ノートの字）は、scene.js で 8 秒に一つしか出ない。だから帯には、四つの教えと最後の一言だけを置く
  //   ほかの字（ノートの字・旅人のひとこと・ドッジボールとパンの合図）は、この部品が 道の上に 自分で描く
  st.notes = [];
  st.memos = [[37.0, L('……てん？', '…Ten?'), 3]];
  st.lines = [[3.4, 6.8, L('金色の ハートで ドクン。波を ふんで、ハードルを 跳ぶ。', 'Thump on the gold heart. She jumps off the wave.')], [11.4, 14.0, L('大玉は、すばやく 二回 ドクン！ 高い波に。', 'The giant ball: thump twice, quick, for a tall wave!')],
    [19.4, 22.4, L('大縄とび。縄の 手前で 波を きざむ。', 'Long rope: carve a wave before the rope comes.')], [29.0, 31.6, L('「フレー！」で ドクン。波で 跳んで、パンを ぱくっ。', 'Thump on each "Hooray!" Jump and grab the bread.')]];
  // 17歳のミチが ノートのすみに書いた字（紙の時刻, 高さ, 字, 大きさ, かたむき）と、旅人のひとこと（点の時刻）
  var NOTES = [[8.8, 456, L('なぜか、校庭が 運動会に なった', 'Somehow the schoolyard turned into sports day'), 18, 0.03], [21.0, 456, L('ナギが、となりを 走ってる', 'Nagi is running beside me'), 19, 0.03], [35.4, 128, L('……音が、遠い', '…The sounds feel far away'), 20, -0.02]];
  var SAYS = [[6.6, L('はしるの、すき！', 'I love running!')], [9.4, L('サッカー？ ハードル？ ぜんぶ？', 'Soccer? Hurdles? All of it?')], [20.4, L('ぜんぶ よけた！', 'Dodged them all!')], [33.4, L('どきどき、はやい', 'Thump-thump. So fast.')], [34.4, L('ミチ、くるしそう', 'Michi looks like it hurts.')]];

  // ================= 2) 遊びの決まり（Node でも動く。画面にさわらない） =================
  // 波の跳び方（平らな道）。旅人は 波の 8px 手前で弾む。このページでは、波で跳んだ旅人は 着くまで 同じ速さ（UB0〜UB1）でとぶ
  //  （線が がたがたでも、坂や着地で速さが変わっても、帯で決めた跳び方になる）。その どの速さでも越えられる 波の位置だけを 帯にする
  var UB0 = 138, UB1 = 152, UL = [UB0 - 2, 145, UB1 + 2];
  function feetAt(c, H0, u) { var vy0 = Math.sqrt(2 * C.G * H0), t = c / u, tL = 2 * vy0 / C.G; if (t < 0 || t > tL) return -1; return vy0 * t - C.G * t * t / 2; }
  // 物のまん中から 波までの 手前の長さ d の、越えられる範囲 [a, b]（物のはばの半分 w2、こえる高さ hr）
  function robust(w2, hr, H0) { var a = null, b = null, d, j;
    for (d = -30; d <= 360; d += 2) { var c = d + 8, ok = true; for (j = 0; j < UL.length && ok; j++) if (feetAt(c - w2, H0, UL[j]) < hr || feetAt(c + w2, H0, UL[j]) < hr) ok = false;
      if (ok) { if (a == null) a = d; b = d; } else if (a != null) break; }
    return a == null ? null : [a, b]; }
  var WC = {};
  // 帯の形（物のまん中からの手前の長さ）: { d0, d1, lv }。帯は 遠い側から はば ZW まで（人は 帯に入ってすぐ押す）
  function zwin(w2, hr, maxW) { var key = w2.toFixed(1) + '|' + hr + '|' + maxW; if (WC[key]) return WC[key];
    var S = K.Sim, r = robust(w2, hr, S.WAVE_H1), lv = 1; if (!r || r[1] - r[0] < 38) { r = robust(w2, hr, S.WAVE_H2); lv = 2; }
    if (!r) return (WC[key] = null); var d1 = r[1] - 4, d0 = Math.max(r[0] + 4, d1 - (maxW || (lv === 2 ? 62 : 46)));
    return (WC[key] = { d0: d0, d1: d1, lv: lv }); }
  function bonk(sim, kind) { // 道の上の物に当たった時と同じ（sim.js の obsStep と同じ重さ）
    var T = sim.T, G = C.G * sim.gravAt(T.X); sim.hits++; sim.obsHits = (sim.obsHits || 0) + 1; sim.light = Math.max(0.02, sim.light - (st.obsHurt || 0.1));
    T.u = Math.max(C.UMIN * 0.55, T.u * 0.45); if (T.onGround) { T.vy = -Math.sqrt(2 * G * 18); T.onGround = false; T.jumped = true; T.dj = true; } T.roll = { t: 0, dur: 0.5, crash: false, v: 0 };
    sim.emit('obsHit', T.X, T.y, { kind: kind });
  }
  // 帯をひとつ足す（物の番号 oi か、なし）
  function addZone(pp, kind, Fc, w, zw, oi, label, key) { if (!zw) return; pp.zl.push({ kind: kind, X: Fc - w / 2, z0: Fc - zw.d1, z1: Fc - zw.d0, lv: zw.lv, oi: oi, label: label || null, key: key }); }
  function init(sim) {
    var pp = sim.pp = { ev: {}, bn: 0, zl: [] }, i;
    var list = [];
    HUR.forEach(function (q) { list.push({ t: q[0], h: q[1], w: 14, kind: 'hurdle' }); });
    SOC.forEach(function (q) { list.push({ t: q[0], h: 24, w: 24, kind: 'p19soccer', k: q[1], L: q[2] }); });
    list.push({ t: ODA[0], h: 82, w: 62, kind: 'p19odama', k: ODA[1], L: ODA[2] });
    list.push({ t: BOX, h: 78, w: 44, kind: 'p19box' });
    list.sort(function (a, b) { return a.t - b.t; });
    list.forEach(function (q, n) { var Xm = q.t * SC, mv = !!q.k, o = sim.addObs(q.t, q.h, q.w, q.kind, { data: { tm: q.t, i: n, Xm: Xm, k: q.k || 0, L: q.L || 0, mv: 0, goT: null } });
      o.noCue = true; if (mv) o.X = Xm + q.L * q.k;
      var w2 = (q.w / 2 + 6) / (1 + (q.k || 0)), zw = zwin(w2, q.h + 10, q.kind === 'p19odama' ? 64 : null);
      addZone(pp, 'obs', Xm, q.w, zw, sim.obs.length - 1, null, 'o' + n); });
    // 大縄: 縄が足もとに来る所（旅人の X）。そこで足が地面にあると ひっかかる
    var RS = ROPE_S.map(function (t) { return t * SC; }), zr = zwin(2, 20, 40);
    pp.rope = { S: RS, D: RS[1] - RS[0], Za: ROPE_A * SC, Zb: ROPE_B * SC, k: 0, n: 0, kb: null, out: 0, stop: 0, hit: 0 };
    RS.forEach(function (X, k) { addZone(pp, 'rope', X, 4, zr, null, ['なわ！', 'ROPE!'], 'r' + k); });
    // ドッジボール: 旅人と 会う所（Xm）。旅人が DL 手前に来た時に投げる。投げた時の道の高さから 62 上を、まっすぐ
    pp.dodge = DODGE.map(function (t, i) { return { Xm: t * SC, go: 0, goT: null, y: null, past: 0, hit: 0, nagi: i === DODGE.length - 1 ? 1 : 0 }; });
    // ここでは ドクンしない（波があると、跳ねて 頭が 球に当たる）
    pp.zl.push({ kind: 'under', X: DODGE[0] * SC - 12, z0: DODGE[0] * SC - 188, z1: DODGE[DODGE.length - 1] * SC + 16, oi: null, key: 'dodge' });
    // 応援団: かけ声の所で ドクン（その波で 旅人が跳び、パンをくわえる）
    pp.cheer = { ok: CHEER.map(function () { return 0; }), all: 0 };
    CHEER.forEach(function (t, i) { pp.zl.push({ kind: 'obs', X: t * SC, z0: t * SC - 8, z1: t * SC + 26, lv: 1, oi: null, label: i < 2 ? ['フレー！', 'Hooray!'] : ['ミ・チ！', 'MI-CHI!'], key: 'c' + i, cheer: i }); });
    pp.pan = PAN.map(function (t) { return { X: t * SC, y: null, got: 0 }; });
    pp.zl.sort(function (a, b) { return a.z0 - b.z0; });
  }
  // 帯の一覧（sim.waveZones が読む）
  function zones(sim) {
    var pp = sim.pp, out = [], i, R = pp.rope; if (!pp || !pp.zl) return out;
    for (i = 0; i < pp.zl.length; i++) { var z = pp.zl[i], o = z.oi != null ? sim.obs[z.oi] : null;
      if (o && (o.hit || o.past)) continue;
      if (z.kind === 'rope') { var rk = +z.key.slice(1); if (R.stop || R.k > rk) continue; }
      if (z.kind === 'under' && pp.dodge.every(function (b) { return b.past || b.hit; })) continue;
      if (z.cheer != null && pp.cheer.ok[z.cheer]) continue;
      out.push({ kind: z.kind === 'under' ? 'under' : 'obs', X: z.X, z0: z.z0, z1: z.z1, lv: z.lv || 1, o: o, label: z.label, key: z.key }); }
    return out;
  }
  // 決まった時刻に一度だけ、出来事を出す（音と絵が聞く）
  function once(sim, key, t, type, a) { var pp = sim.pp; if (pp.ev[key] || sim.stageT() < t) return; pp.ev[key] = 1; sim.emit(type, sim.penX(), sim.dotY, a || {}); }
  // ドッジボールの位置（旅人の X で決まる。旅人が会う所に来た時、球も そこ）
  function dodgeX(b, TX) { return b.Xm + Math.min(DL, b.Xm - TX) * DK; }
  // 縄の回り（旅人の X で決まる）: 0 = 縄が地面
  function ropePh(sim) { var R = sim.pp.rope, TX = sim.T.X; if (!R || R.stop || !sim.T.active || TX < R.S[0] - R.D) return null; return 2 * PI * (TX - R.S[0]) / R.D; }
  function step(sim) {
    var pp = sim.pp, T = sim.T, tS = sim.stageT(), R = pp.rope, i, TX = T.X; if (!R) return;
    // 波で跳んだ: 速さを UB0〜UB1 にそろえて、着くまで そのまま（跳び方を 帯のとおりにする）
    for (i = sim.spikes.length - 1; i >= 0 && i >= sim.spikes.length - 4; i--) { var sp = sim.spikes[i]; if (sp.used && sp.used !== sp.u19) { sp.u19 = sp.used; if (!T.onGround && T.vy < -200) pp.ju = cl(T.u, UB0, UB1); } }
    if (pp.ju) { if (T.onGround || !T.active) pp.ju = 0; else T.u = pp.ju; }
    // 動く物: 旅人が近づくと、ける・ころがす。位置は 旅人の X で決まる
    for (i = 0; i < sim.obs.length; i++) { var o = sim.obs[i], d = o.data; if (!d || !d.k || o.hit) continue;
      if (!d.mv && T.active && TX >= d.Xm - d.L) { d.mv = 1; d.goT = tS; sim.emit('p19throw', o.X, 0, { kind: o.kind }); }
      o.X = d.Xm + Math.min(d.L, d.Xm - TX) * d.k; }
    // 大縄: 縄が 旅人の足もとに来た時、足が地面にあると ひっかかる
    if (!R.stop && R.k < R.S.length && T.active && !T.arrived && TX >= R.S[R.k]) { var gT = sim.g(TX), fh = gT == null || gT === Infinity ? 99 : gT - T.y;
      if (fh < 8) { R.hit = 1; R.stop = tS; bonk(sim, 'p19nawa'); sim.emit('p19nawaHit', TX, T.y, { n: R.n }); } else { R.n++; sim.emit('p19nawaOk', TX, T.y, { n: R.n }); } R.k++; }
    if (!R.stop && T.active && TX > R.S[0] - R.D) { var kb = Math.floor((TX - R.S[0]) / R.D); if (R.kb != null && kb > R.kb) sim.emit('p19slap', sim.penX(), 0, {}); R.kb = kb; }
    if (!R.out && T.active && TX > R.Zb) { R.out = tS; sim.emit('p19nawaOut', TX, T.y, { n: R.n, hit: R.hit }); }
    if (R.out && !R.stop && tS > R.out + 0.8) R.stop = tS;
    // パン: 頭のあたりに来たら、くわえる（息 +0.15）。高さは、線の先が通った時の道から PANH 上
    for (i = 0; i < pp.pan.length; i++) { var b = pp.pan[i];
      if (b.y == null && sim.penX() >= b.X) { var ty = sim.trailAt(b.X); b.y = Math.max(C.TOP - 6, (ty == null ? sim.dotY : ty) - PANH); }
      if (!b.got && b.y != null && T.active && !T.arrived && Math.abs(TX - b.X) < 20 && b.y > T.y - 62 && b.y < T.y - 20) { b.got = 1; sim.light = Math.min(1, sim.light + 0.15); sim.emit('p19pan', b.X, b.y, { i: i }); } }
    // ドッジボール: 旅人が 手前に来たら投げる。会う所の いちばん高い道より 62 上を、まっすぐ飛ぶ。跳んでいると当たる
    for (i = 0; i < pp.dodge.length; i++) { var db = pp.dodge[i]; if (db.past || db.hit) continue;
      if (!db.go) { if (!T.active || TX < db.Xm - DL) continue; db.go = 1; db.goT = tS; var gm = 1e9, X9; for (X9 = db.Xm - 50; X9 <= db.Xm + 50; X9 += 10) { var g9 = sim.trailAt(X9); if (g9 != null) gm = Math.min(gm, g9); } if (gm > 1e8) gm = sim.dotY; db.y = Math.max(C.TOP - 10, gm - 62); sim.emit('p19throw', dodgeX(db, TX), 0, { kind: 'p19dodge' }); }
      if (!T.active || T.arrived) continue; var bx = dodgeX(db, TX), dxd = TX - bx;
      if (dxd > DR + 5) { db.past = 1; sim.emit('obsPass', bx, db.y, { kind: 'p19dodge' }); }
      else if (dxd > -DR - 5 && T.y > db.y - DR + 2 && T.y - 44 < db.y + DR - 2) { db.hit = 1; bonk(sim, 'p19dodge'); } }
    // 応援団: かけ声に合わせて ドクン（前の刻みで打った拍を、ここで見る）
    if (sim.beatN !== pp.bn) { pp.bn = sim.beatN; var ch = pp.cheer;
      for (i = 0; i < CHEER.length; i++) if (!ch.ok[i] && Math.abs(tS - CHEER[i]) < 0.2) { ch.ok[i] = 1; sim.light = Math.min(1, sim.light + 0.06); sim.emit('p19ouenOk', T.X, T.y, { i: i });
        if (!ch.all && ch.ok.every(function (v) { return v; })) { ch.all = 1; sim.light = Math.min(1, sim.light + 0.06); sim.emit('p19ouenAll', T.X, T.y, {}); } break; } }
    // 跳び箱: 道が紙の上のはしに近い時は、高い波で こえられる高さまで 段をへらす（上のはしより上へは跳べない）
    for (i = 0; i < sim.obs.length; i++) { var bo9 = sim.obs[i]; if (bo9.kind !== 'p19box' || bo9.fixed || sim.penX() < bo9.X + 30) continue; var gb9 = sim.trailAt(bo9.X); bo9.fixed = 1; if (gb9 != null) { var nt9 = cl(Math.floor((gb9 - (C.TOP - 24) - 30 - 10) / 8.5), 2, 8); bo9.h = Math.min(bo9.h0, nt9 * 8.5 + 10); } }
    // 音の合図
    once(sim, 'lap2', 14.0, 'p19lap', { n: 2 }); once(sim, 'lap3', 27.0, 'p19lap', { n: 3 });
    once(sim, 'tier1', BOX - 0.7, 'p19tier', { n: 6 }); once(sim, 'tier2', BOX - 0.3, 'p19tier', { n: 7 });
    once(sim, 'land', SERVE[1], 'p19land', {});
    for (i = 0; i < CHEER.length; i++) once(sim, 'call' + i, CHEER[i], 'p19call', { i: i });
    once(sim, 'quiet', QUIET, 'p19quiet', {});
    for (i = 0; i < SAYS.length; i++) once(sim, 'say' + i, SAYS[i][0], 'p19say', { i: i });
  }

  // ================= 3) 絵（ブラウザだけ） =================
  var INK = '#2c2c3a', NAVY = '#2b3270', SHIRT = '#fbfaf2', SKIN = '#f3d6b8', RED = '#d8402c', WHITE = '#fbfbf6', HAIR = '#2e2a30', GAKU = '#23232c';
  // 鉛筆・ボールペンの線（二度がきで、少しぶれる）
  function pen(x, pts, col, w, seed, close) { var k, i; x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = col; for (k = 0; k < 2; k++) { x.globalAlpha *= k ? 0.55 : 1; x.lineWidth = w * (k ? 0.6 : 1); x.beginPath(); for (i = 0; i < pts.length; i++) { var px = pts[i][0] + (H(i, k + 2, seed) - 0.5) * w * 1.2, py = pts[i][1] + (H(i, k + 5, seed) - 0.5) * w * 1.2; if (i) x.lineTo(px, py); else x.moveTo(px, py); } if (close) x.closePath(); x.stroke(); } x.restore(); }
  function fillP(x, pts, col, a) { x.save(); if (a != null) x.globalAlpha *= a; x.fillStyle = col; x.beginPath(); for (var i = 0; i < pts.length; i++) { if (i) x.lineTo(pts[i][0], pts[i][1]); else x.moveTo(pts[i][0], pts[i][1]); } x.closePath(); x.fill(); x.restore(); }
  function ring(cx, cy, rx, ry, n, a0, a1) { var p = [], i; a0 = a0 || 0; a1 = a1 == null ? 6.2832 : a1; for (i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; }
  function rc(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
  // 色鉛筆の斜線（形の中だけ。少ない本数で）
  function hat(x, poly, col, a, gap, ang, w, seed) { var i, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; poly.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    var ca = Math.cos(ang), sa = Math.sin(ang), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 2, d, n = 0;
    x.save(); x.beginPath(); x.moveTo(poly[0][0], poly[0][1]); for (i = 1; i < poly.length; i++) x.lineTo(poly[i][0], poly[i][1]); x.closePath(); x.clip(); x.strokeStyle = col; x.lineCap = 'round';
    for (d = -R; d <= R; d += gap) { n++; var px = cx - sa * d, py = cy + ca * d; x.globalAlpha = a * (0.7 + 0.5 * H(n, 3, seed)); x.lineWidth = w * (0.8 + 0.4 * H(n, 4, seed)); x.beginPath(); x.moveTo(px - ca * R, py - sa * R); x.lineTo(px + ca * R, py + sa * R); x.stroke(); }
    x.restore(); }
  function txt(x, s, px, py, size, o) { if (K.sceneText) K.sceneText(x, s, px, py, size, o); }
  function TT(ja, en) { return K.T ? K.T(ja, en) : ja; }
  // 体操服の子（紅白帽）。足もとが (x, y)、s は背の高さ
  //  o: pose 'stand'|'run'|'throw'|'cheer'|'pull'|'turn'|'sit'|'wave'|'jump'|'kick'|'push'|'carry', ph 足の位相, dir 向き, cap 'r'|'w', seed, boil, hand [x,y]（turn の手）, mouth, a, shirt, pants, gaku（学ラン）
  function kid(c, x, y, s, o) {
    o = o || {}; var d = o.dir || 1, ph = o.ph || 0, sd = (o.seed || 1) * 31 + (o.boil || 0) * 7, pose = o.pose || 'stand', lw = Math.max(0.9, s * 0.036), q, a;
    c.save(); c.translate(x, y); c.scale(d, 1); if (o.a != null) c.globalAlpha *= o.a;
    var lean = pose === 'run' ? 0.24 : pose === 'pull' ? -0.45 : pose === 'push' ? 0.55 : pose === 'throw' ? -0.14 : pose === 'kick' ? -0.1 : 0;
    var sit = pose === 'sit', hipY = sit ? -s * 0.16 : pose === 'jump' ? -s * 0.5 : -s * 0.44;
    var nkX = Math.sin(lean) * s * 0.3, nkY = hipY - Math.cos(lean) * s * 0.3, hdX = nkX + Math.sin(lean) * s * 0.14, hdY = nkY - Math.cos(lean) * s * 0.14, hr = s * 0.12;
    // あし
    var legs;
    if (sit) legs = [[[0, hipY], [s * 0.2, -s * 0.38], [s * 0.27, 0]], [[0, hipY], [s * 0.15, -s * 0.35], [s * 0.21, 0]]];
    else if (pose === 'run' || pose === 'push') { legs = []; for (q = 0; q < 2; q++) { a = Math.sin(ph + q * PI) * 0.8; var kx = Math.sin(a) * s * 0.22, ky = hipY + Math.cos(a) * s * 0.22, bend = 0.2 + 0.9 * Math.max(0, Math.sin(ph + q * PI + 1.3)); legs.push([[0, hipY], [kx, ky], [kx + Math.sin(a - bend) * s * 0.23, Math.min(0, ky + Math.cos(a - bend) * s * 0.23)]]); } }
    else if (pose === 'jump') legs = [[[0, hipY], [s * 0.12, hipY + s * 0.16], [0, hipY + s * 0.32]], [[0, hipY], [-s * 0.05, hipY + s * 0.17], [-s * 0.16, hipY + s * 0.28]]];
    else if (pose === 'pull') legs = [[[0, hipY], [s * 0.2, -s * 0.22], [s * 0.32, 0]], [[0, hipY], [s * 0.05, -s * 0.21], [s * 0.1, 0]]];
    else if (pose === 'ouen') legs = [[[0, hipY], [-s * 0.15, -s * 0.22], [-s * 0.24, 0]], [[0, hipY], [s * 0.15, -s * 0.22], [s * 0.24, 0]]];
    else if (pose === 'kick') legs = [[[0, hipY], [-s * 0.04, -s * 0.22], [-s * 0.06, 0]], [[0, hipY], [s * 0.2, hipY + s * 0.12], [s * 0.36, hipY + s * 0.1 + Math.sin(ph) * s * 0.06]]];
    else legs = [[[0, hipY], [-s * 0.05, -s * 0.22], [-s * 0.09, 0]], [[0, hipY], [s * 0.05, -s * 0.22], [s * 0.09, 0]]];
    for (q = 0; q < legs.length; q++) pen(c, legs[q], INK, lw, sd + q);
    // 短パン・体（白い体操服。学ランなら黒い長い上着）
    if (!o.gaku) fillP(c, [[-s * 0.09, hipY - s * 0.05], [s * 0.09, hipY - s * 0.05], [s * 0.115, hipY + s * 0.08], [-s * 0.115, hipY + s * 0.08]], o.pants || NAVY, 0.92);
    var bw = s * 0.11, body = o.gaku ? [[nkX - bw, nkY + s * 0.02], [nkX + bw, nkY + s * 0.02], [s * 0.13, hipY + s * 0.14], [-s * 0.13, hipY + s * 0.14]] : [[nkX - bw, nkY + s * 0.02], [nkX + bw, nkY + s * 0.02], [s * 0.09, hipY], [-s * 0.09, hipY]];
    fillP(c, body, o.gaku ? GAKU : (o.shirt || SHIRT)); pen(c, body, INK, lw * 0.8, sd + 3, true);
    if (o.gaku) for (q = 0; q < 3; q++) { c.fillStyle = '#e8c860'; c.beginPath(); c.arc(K.lerp(nkX, 0, (q + 1) / 4) + s * 0.01, K.lerp(nkY, hipY, (q + 1) / 4), Math.max(0.8, s * 0.012), 0, 7); c.fill(); }
    else if (o.cap) pen(c, [[nkX - bw * 0.7, nkY + s * 0.03], [nkX + bw * 0.7, nkY + s * 0.03]], o.cap === 'r' ? RED : '#7a8ab8', lw * 1.1, sd + 4);
    // うで
    var sh = [nkX, nkY + s * 0.03], arms;
    if (pose === 'run' || pose === 'push') { arms = []; for (q = 0; q < 2; q++) { a = pose === 'push' ? 1.25 : -Math.sin(ph + q * PI) * 0.9; arms.push([sh, [sh[0] + Math.sin(a) * s * 0.15, sh[1] + Math.cos(a) * s * 0.15], [sh[0] + Math.sin(a + (pose === 'push' ? 0.1 : 1.1)) * s * 0.28, sh[1] + Math.cos(a + (pose === 'push' ? 0.1 : 1.1)) * s * 0.26]]); } }
    else if (pose === 'throw') arms = [[sh, [sh[0] - s * 0.15, sh[1] - s * 0.06], [sh[0] - s * 0.2, sh[1] - s * 0.24]], [sh, [sh[0] + s * 0.15, sh[1] + s * 0.06], [sh[0] + s * 0.3, sh[1] + s * 0.02]]];
    else if (pose === 'cheer') { var up = o.up == null ? 1 : o.up; arms = [[sh, [sh[0] - s * 0.13, sh[1] - s * 0.12 * up + s * 0.06 * (1 - up)], [sh[0] - s * (0.16 + 0.06 * up), sh[1] - s * 0.3 * up + s * 0.14 * (1 - up)]], [sh, [sh[0] + s * 0.13, sh[1] - s * 0.12 * up + s * 0.06 * (1 - up)], [sh[0] + s * (0.16 + 0.06 * up), sh[1] - s * 0.3 * up + s * 0.14 * (1 - up)]]]; }
    else if (pose === 'ouen') { var up2 = o.up || 0; arms = up2 > 0.2 ? [[sh, [sh[0] - s * 0.14, sh[1] - s * 0.1 * up2], [sh[0] - s * 0.12, sh[1] - s * 0.32 * up2]], [sh, [sh[0] + s * 0.14, sh[1] - s * 0.1 * up2], [sh[0] + s * 0.12, sh[1] - s * 0.32 * up2]]] : [[sh, [sh[0] - s * 0.15, sh[1] + s * 0.12], [sh[0] - s * 0.03, sh[1] + s * 0.25]], [sh, [sh[0] + s * 0.15, sh[1] + s * 0.12], [sh[0] + s * 0.03, sh[1] + s * 0.25]]]; }
    else if (pose === 'pull') arms = [[sh, [sh[0] + s * 0.16, sh[1] + s * 0.07], [sh[0] + s * 0.33, sh[1] + s * 0.1]], [sh, [sh[0] + s * 0.14, sh[1] + s * 0.1], [sh[0] + s * 0.3, sh[1] + s * 0.14]]];
    else if (pose === 'turn') { var hd2 = o.hand || [s * 0.3, -s * 0.5]; arms = [[sh, [(sh[0] + hd2[0]) / 2 + s * 0.02, (sh[1] + hd2[1]) / 2 + s * 0.06], hd2], [sh, [sh[0] - s * 0.08, sh[1] + s * 0.16], [sh[0] - s * 0.04, sh[1] + s * 0.3]]]; }
    else if (pose === 'wave') { a = Math.sin(ph) * 0.4; arms = [[sh, [sh[0] + s * 0.12, sh[1] - s * 0.12], [sh[0] + s * (0.16 + a * 0.2), sh[1] - s * 0.3]], [sh, [sh[0] - s * 0.08, sh[1] + s * 0.16], [sh[0] - s * 0.05, sh[1] + s * 0.3]]]; }
    else if (pose === 'carry') arms = [[sh, [sh[0] - s * 0.1, sh[1] - s * 0.14], [sh[0] - s * 0.06, sh[1] - s * 0.32]], [sh, [sh[0] + s * 0.1, sh[1] - s * 0.14], [sh[0] + s * 0.08, sh[1] - s * 0.32]]];
    else if (sit) arms = [[sh, [sh[0] + s * 0.14, sh[1] + s * 0.1], [s * 0.2, -s * 0.3]]];
    else if (pose === 'jump') arms = [[sh, [sh[0] - s * 0.14, sh[1] - s * 0.06], [sh[0] - s * 0.22, sh[1] - s * 0.2]], [sh, [sh[0] + s * 0.14, sh[1] - s * 0.06], [sh[0] + s * 0.24, sh[1] - s * 0.2]]];
    else arms = [[sh, [sh[0] - s * 0.09, sh[1] + s * 0.15], [sh[0] - s * 0.07, sh[1] + s * 0.3]], [sh, [sh[0] + s * 0.09, sh[1] + s * 0.15], [sh[0] + s * 0.07, sh[1] + s * 0.3]]];
    for (q = 0; q < arms.length; q++) { pen(c, arms[q], o.gaku ? GAKU : INK, lw * (o.gaku ? 1.6 : 1), sd + 5 + q); if (o.gaku) { var e = arms[q][arms[q].length - 1]; c.fillStyle = WHITE; c.beginPath(); c.arc(e[0], e[1], Math.max(1.4, s * 0.035), 0, 7); c.fill(); pen(c, ring(e[0], e[1], Math.max(1.4, s * 0.035), Math.max(1.4, s * 0.035), 6), INK, lw * 0.5, sd + 8, true); } }
    // 頭
    var hp = ring(hdX, hdY, hr, hr * 1.05, 12); fillP(c, hp, SKIN); pen(c, hp, INK, lw * 0.85, sd + 9, true);
    if (o.cap) { var cp = ring(hdX, hdY - hr * 0.08, hr * 1.1, hr * 0.98, 8, PI, PI * 2); cp.push([hdX + hr * 1.1, hdY - hr * 0.05]); fillP(c, cp, o.cap === 'r' ? RED : WHITE); pen(c, cp, INK, lw * 0.75, sd + 10); pen(c, [[hdX + hr * 0.5, hdY - hr * 0.12], [hdX + hr * 1.55, hdY - hr * 0.02]], INK, lw * 0.9, sd + 11); }
    else { var hp2 = ring(hdX - hr * 0.08, hdY - hr * 0.12, hr * 1.06, hr * 0.98, 8, PI * 0.95, PI * 2.05); fillP(c, hp2, HAIR); if (o.band) pen(c, [[hdX - hr * 1.05, hdY - hr * 0.35], [hdX + hr * 1.05, hdY - hr * 0.35], [hdX - hr * 1.5, hdY - hr * 0.1]], o.band, lw * 1.3, sd + 12); }
    c.fillStyle = INK; c.beginPath(); c.arc(hdX + hr * 0.42, hdY + hr * 0.02, Math.max(0.7, hr * 0.12), 0, 7); c.fill();
    if (o.mouth) { c.beginPath(); c.ellipse(hdX + hr * 0.55, hdY + hr * 0.5, hr * 0.16, hr * 0.24 * o.mouth, 0, 0, 7); c.fill(); }
    c.restore();
  }
  // 体育の先生（紺のジャージ・首から笛・ストップウォッチ）。足もとが (x, y)
  function teacher(c, x, y, s, o) {
    o = o || {}; var sd = (o.seed || 3) * 17 + (o.boil || 0) * 5, lw = Math.max(1, s * 0.03); c.save(); c.translate(x, y); c.scale(o.dir || 1, 1);
    var J = [[-s * 0.13, -s * 0.8], [s * 0.13, -s * 0.8], [s * 0.15, -s * 0.44], [s * 0.1, 0], [s * 0.02, 0], [0, -s * 0.38], [-s * 0.02, 0], [-s * 0.1, 0], [-s * 0.15, -s * 0.44]];
    fillP(c, J, '#2f3a78', 0.92); hat(c, J, '#1c2350', 0.5, 3, -0.9, 1, sd); pen(c, J, INK, lw, sd + 1, true);
    pen(c, [[-s * 0.13, -s * 0.78], [-s * 0.1, -s * 0.02]], WHITE, lw * 0.9, sd + 2); pen(c, [[s * 0.13, -s * 0.78], [s * 0.1, -s * 0.02]], WHITE, lw * 0.9, sd + 3);
    var up = o.up || 0; // ストップウォッチを持つ手を上げる 0〜1
    pen(c, [[s * 0.12, -s * 0.76], [s * 0.24, -s * (0.62 + 0.22 * up)], [s * 0.3, -s * (0.5 + 0.48 * up)]], '#2f3a78', lw * 2.2, sd + 4);
    var wx = s * 0.31, wy = -s * (0.48 + 0.48 * up); fillP(c, ring(wx, wy, s * 0.05, s * 0.05, 10), '#e9e6da'); pen(c, ring(wx, wy, s * 0.05, s * 0.05, 10), INK, lw * 0.8, sd + 5, true); pen(c, [[wx, wy - s * 0.05], [wx, wy - s * 0.075]], INK, lw * 0.9, sd + 6); pen(c, [[wx, wy], [wx + s * 0.025, wy - s * 0.03]], RED, lw * 0.7, sd + 7);
    pen(c, [[-s * 0.12, -s * 0.76], [-s * 0.2, -s * 0.56], [-s * 0.14, -s * 0.42]], '#2f3a78', lw * 2.2, sd + 8);
    pen(c, [[-s * 0.06, -s * 0.8], [0, -s * 0.66], [s * 0.06, -s * 0.8]], '#c8b070', lw * 0.7, sd + 9); fillP(c, ring(0, -s * 0.65, s * 0.025, s * 0.02, 6), '#c0c0c8');
    var hy = -s * 0.9, hr = s * 0.1, hp = ring(0, hy, hr, hr * 1.06, 12); fillP(c, hp, SKIN); pen(c, hp, INK, lw, sd + 10, true); fillP(c, ring(-hr * 0.05, hy - hr * 0.25, hr * 1.02, hr * 0.8, 8, PI, PI * 2), HAIR);
    c.fillStyle = INK; c.beginPath(); c.arc(hr * 0.4, hy - hr * 0.05, hr * 0.1, 0, 7); c.fill();
    if (o.blow) { fillP(c, ring(hr * 0.85, hy + hr * 0.35, hr * 0.38, hr * 0.32, 8), '#f4b8a0'); fillP(c, rc(hr * 0.9, hy + hr * 0.3, hr * 0.7, hr * 0.28), '#c0c0c8'); for (var k = 0; k < 3; k++) pen(c, [[hr * 1.8 + k * 4, hy + hr * (0.1 + k * 0.3) - 6], [hr * 2.6 + k * 6, hy + hr * (k * 0.5) - 10]], RED, lw * 0.8, sd + 12 + k); }
    else if (o.mouth) { c.beginPath(); c.ellipse(hr * 0.5, hy + hr * 0.5, hr * 0.18, hr * 0.26, 0, 0, 7); c.fill(); }
    c.restore();
  }
  // ボールの絵（中心が 0,0）
  function soccer(c, r, ang, sd) { c.save(); c.rotate(ang); fillP(c, ring(0, 0, r, r, 16), '#fbfbf6'); var i, p = []; for (i = 0; i < 5; i++) p.push([Math.cos(i * 1.2566 - 1.57) * r * 0.36, Math.sin(i * 1.2566 - 1.57) * r * 0.36]); fillP(c, p, '#26262e');
    for (i = 0; i < 5; i++) { var a = i * 1.2566 - 1.57 + 0.63, q = []; for (var k = 0; k < 5; k++) q.push([Math.cos(a) * r * 0.95 + Math.cos(k * 1.2566 + a) * r * 0.26, Math.sin(a) * r * 0.95 + Math.sin(k * 1.2566 + a) * r * 0.26]); c.save(); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip(); fillP(c, q, '#26262e'); c.restore(); }
    c.restore(); pen(c, ring(0, 0, r, r, 18), INK, 1.5, sd, true); }
  function dodgeball(c, r, ang, sd) { c.save(); c.rotate(ang); fillP(c, ring(0, 0, r, r, 14), '#e8653a'); fillP(c, ring(-r * 0.3, -r * 0.35, r * 0.35, r * 0.22, 8), '#f6a47e', 0.8); pen(c, [[-r, 0], [-r * 0.3, r * 0.2], [r * 0.3, -r * 0.2], [r, 0]], '#8a2a14', 1, sd + 1); c.restore(); pen(c, ring(0, 0, r, r, 14), '#6a2010', 1.4, sd, true); }
  function volley(c, r, ang, sd) { c.save(); c.rotate(ang); fillP(c, ring(0, 0, r, r, 14), '#fbfbf2'); c.save(); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip(); fillP(c, [[-r, -r * 0.2], [r, -r * 0.6], [r, -r * 0.2], [-r, r * 0.2]], '#f2c230'); fillP(c, [[-r, r * 0.4], [r, 0], [r, r * 0.4], [-r, r * 0.8]], '#2f58b8'); c.restore(); c.restore(); pen(c, ring(0, 0, r, r, 14), INK, 1.3, sd, true); }
  function baseball(c, r, ang, sd) { c.save(); c.rotate(ang); fillP(c, ring(0, 0, r, r, 14), '#fbfaf2'); pen(c, ring(-r * 1.32, 0, r * 0.72, r * 0.86, 10, -PI * 0.38, PI * 0.38), RED, 1.1, sd); pen(c, ring(r * 1.32, 0, r * 0.72, r * 0.86, 10, PI * 0.62, PI * 1.38), RED, 1.1, sd + 1); c.restore(); pen(c, ring(0, 0, r, r, 14), INK, 1.3, sd + 3, true); }
  function anpan(c, r, sd) { fillP(c, ring(0, 0, r, r * 0.82, 14), '#c98a44'); fillP(c, ring(-r * 0.2, -r * 0.25, r * 0.5, r * 0.3, 10), '#e0aa66', 0.9); pen(c, ring(0, 0, r, r * 0.82, 14), '#6a3a14', 1.3, sd, true); c.fillStyle = '#f2e6d2'; c.beginPath(); c.arc(0, -r * 0.18, r * 0.12, 0, 7); c.fill(); }

  // ---- 見た目だけの状態（ページごとに作りなおす）----
  var V = { sim: null };
  function vs(sim) { if (V.sim !== sim) V = { sim: sim, fy: sim.dotY, pops: [] }; return V; }
  // 道の高さ。まだ描いていない所（点より右）は、点の高さをならしたもの
  function gAt(sim, X) { var g = sim.g(X); if (g == null) return V.fy; if (g === Infinity) { var t = sim.trailAt(X); return t == null ? V.fy : t; } return g; }
  function nagiPos(sim, tS) { var nx = sim.T.X - 46 - 10 * Math.sin(tS * 0.7), ny = sim.g(nx); if (ny == null || ny === Infinity) return null; return [nx, ny]; }
  function pop(v, s, X, y, o) { v.pops.push({ s: s, X: X, y: y, t: 0, o: o || {} }); if (v.pops.length > 8) v.pops.shift(); }
  var boil = 0;

  // ---- 道の上の物 ----
  var kinds = {
    p19soccer: function (ctx, o, sim, t, i) { var r = o.h / 2, mv = o.data && o.data.mv, hop = mv ? Math.abs(Math.sin(t * 7 + i)) * 4 : 0; ctx.save(); ctx.translate(0, -r - hop); soccer(ctx, r, sim.obsX(o) / r, 600 + i); ctx.restore();
      if (mv) for (var k = 0; k < 3; k++) pen(ctx, [[r + 4 + k * 3, -r - 6 + k * 6], [r + 14 + k * 5, -r - 6 + k * 6]], 'rgba(70,70,90,0.5)', 1.2, 610 + k); },
    p19odama: function (ctx, o, sim, t, i) { var r = o.h / 2, ang = sim.obsX(o) / r, k; ctx.save(); ctx.translate(0, -r);
      ctx.save(); ctx.rotate(ang); fillP(ctx, ring(0, 0, r, r, 22), '#fbf6ee'); fillP(ctx, ring(0, 0, r, r, 16, 0, PI), '#d8402c'); hat(ctx, ring(0, 0, r, r, 16, 0, PI), '#a82818', 0.35, 4, 0.8, 1.2, 620); hat(ctx, ring(0, 0, r, r, 16, PI, 2 * PI), '#d9cbb8', 0.3, 5, -0.8, 1, 621);
      for (k = 0; k < 4; k++) pen(ctx, ring(0, 0, r * (0.3 + k * 0.2), r * 0.98, 12, -PI / 2, PI / 2), 'rgba(90,60,50,0.28)', 0.8, 630 + k);
      txt(ctx, '2-3', 0, -r * 0.42, 18, { col: '#2f3a78', halo: 0 }); ctx.restore();
      pen(ctx, ring(0, 0, r, r, 26), INK, 2.4, 640, true); ctx.restore();
      if (o.data && o.data.mv) for (k = 0; k < 4; k++) { ctx.save(); ctx.globalAlpha *= 0.35 - k * 0.06; ctx.fillStyle = '#c9a77a'; ctx.beginPath(); ctx.arc(r * 0.8 + k * 13 + H(k, i, 7) * 6, -6 - k * 4, 6 + k * 3, 0, 7); ctx.fill(); ctx.restore(); } },
    p19box: function (ctx, o, sim, t, i) { boxArt(ctx, o, sim, t, i); }
  };
  // 跳び箱（8段）。積んでいる間は段がふえる。旅人がこえると、ふたがあいて かくれんぼの子
  function boxArt(ctx, o, sim, t, i) {
    var th = 8.5, nMax = cl(Math.round((o.h - 10) / th), 0, 8), n = Math.min(nMax, t < BOX - 0.7 ? 5 : t < BOX - 0.3 ? 6 : t < BOX + 0.1 ? 7 : 8), k, w0 = o.w + 14, w1 = o.w - 4, top = -(n * th) - 10, pop = V.boxT != null ? cl((t - V.boxT) / 0.25, 0, 1) : 0;
    // 踏み切り板
    var sp = [[-w0 / 2 - 40, 0], [-w0 / 2 - 6, -9], [-w0 / 2 - 4, -5], [-w0 / 2 - 38, 2]]; fillP(ctx, sp, '#4a78c8'); pen(ctx, sp, INK, 1.4, 700, true);
    // ぶつかったら: 段が がらがら くずれる（道の上の物の絵は 倒れる向きに回っているので、もどしてから）
    if (o.hit) { var uh = t - (o.hitT == null ? t : o.hitT), fh = cl(uh / 0.5, 0, 1), kn = Math.min(1, uh / 0.3); ctx.save(); ctx.rotate(0.9 * kn);
      for (k = 0; k < nMax; k++) { var wk = K.lerp(w0, w1, k / 8), hx = (H(k, 1, 91) - 0.3) * 70 * fh + k * 5 * fh, hy = K.lerp(-(k + 0.5) * th, -th * 0.5 - (k % 3) * th * 0.9, sm(fh)) - Math.sin(fh * PI) * 14 * H(k, 3, 91);
        ctx.save(); ctx.translate(hx, hy); ctx.rotate((H(k, 2, 91) - 0.5) * 1.4 * fh); var Pk = rc(-wk / 2, -th / 2, wk, th); fillP(ctx, Pk, k % 2 ? '#d9b07a' : '#e2bd88'); pen(ctx, Pk, '#5a3a1e', 1.2, 720 + k, true); ctx.restore(); }
      if (fh > 0.4) kid(ctx, 6, 0, 32, { pose: 'sit', cap: 'w', seed: 77, boil: boil });
      if (uh < 1.1) txt(ctx, TT('ガラガラッ', 'CRASH!'), 6, -nMax * th - 26, 20, { col: '#c8341f', halo: 6, rot: -0.08, alpha: cl((1.1 - uh) / 0.3, 0, 1) });
      ctx.restore(); return; }
    for (k = 0; k < n; k++) { var y0 = -k * th, y1 = -(k + 1) * th, wa = K.lerp(w0, w1, k / 8), wb = K.lerp(w0, w1, (k + 1) / 8), P = [[-wa / 2, y0], [wa / 2, y0], [wb / 2, y1], [-wb / 2, y1]];
      fillP(ctx, P, k % 2 ? '#d9b07a' : '#e2bd88'); hat(ctx, P, '#a8743c', 0.3, 3.2, -0.15, 0.8, 710 + k); pen(ctx, P, '#5a3a1e', 1.2, 720 + k, true);
      if (k === 2 || k === 5) fillP(ctx, ring(0, (y0 + y1) / 2, wa * 0.16, th * 0.22, 8), '#3a2614', 0.8); }
    // 一番上のふた（白い布）。落ちでは、ふたが持ち上がって中から子
    ctx.save(); if (pop > 0) { ctx.translate(-w1 / 2, top + 10); ctx.rotate(-0.5 * pop); ctx.translate(w1 / 2, -(top + 10) - 14 * pop); }
    var Tp = [[-w1 / 2 - 2, top + 10], [w1 / 2 + 2, top + 10], [w1 / 2 - 2, top], [-w1 / 2 + 2, top]]; fillP(ctx, Tp, '#f6f2e6'); pen(ctx, Tp, '#5a3a1e', 1.4, 730, true); pen(ctx, [[-w1 / 2 + 6, top + 5], [w1 / 2 - 6, top + 5]], '#c0b8a6', 0.8, 731);
    txt(ctx, String(n), 0, top + 5, 9, { col: '#5a3a1e', halo: 0 }); ctx.restore();
    if (pop > 0) { kid(ctx, 2, top + 18 - 12 * pop, 34, { pose: 'stand', cap: 'w', seed: 77, boil: boil }); }
    // 段を運ぶ子（もう一段！）
    if (t < BOX + 1.3 && V.boxT == null && !o.hit) { var cy = t < BOX + 0.1 ? 1 : 0; kid(ctx, w0 / 2 + 22, 0, 44, { pose: cy ? 'carry' : 'cheer', dir: -1, cap: 'r', seed: 78, boil: boil, mouth: 0.8 });
      if (cy) { var Pc = rc(w0 / 2 + 2, -66, 40, 9); fillP(ctx, Pc, '#e2bd88'); pen(ctx, Pc, '#5a3a1e', 1.1, 740, true); } }
  }
  // 点より右（まだ描いていない紙）の、道の上の物と、投げる子・ける子
  function drawFuture(ctx, sim, SX, t) {
    var cam = sim.penX(), i, o;
    for (i = 0; i < sim.obs.length; i++) { o = sim.obs[i]; if (!kinds[o.kind]) continue; var X = sim.obsX(o), x = SX(X); if (X <= cam + 0.5 || x > C.W + 110) continue;
      ctx.save(); ctx.translate(x, V.fy); kinds[o.kind](ctx, o, sim, t, i); ctx.restore(); }
    // ける子・投げる子（動きだす 1 秒前から、動きだして 0.5 秒まで）
    for (i = 0; i < sim.obs.length; i++) { o = sim.obs[i]; var d = o.data; if (!d || !d.k) continue; var dg = sinceGo(sim, d.Xm - d.L, d.goT, t); if (dg < -1.0 || dg > 0.5) continue; var X0 = d.Xm + d.L * d.k, x0 = SX(X0), y0 = gAt(sim, X0);
      if (x0 > C.W + 80) continue; var al = dg < -0.8 ? (dg + 1) / 0.2 : dg > 0.3 ? 1 - (dg - 0.3) / 0.2 : 1;
      if (o.kind === 'p19soccer') { kid(ctx, x0 + 20, y0, 46, { pose: 'kick', ph: dg < 0 ? -1 : 1.4, dir: -1, cap: 'r', seed: 40 + i, boil: boil, a: al }); if (dg > -0.4 && dg < 0.3) txt(ctx, TT('パース！', 'Pass!'), x0 + 26, y0 - 70, 15, { col: '#3a3448', halo: 5, alpha: al }); }
    }
  }
  // 動きだしてからの秒（まだなら、旅人が動きだす所に来るまでの 見こみの秒を 負で）
  function sinceGo(sim, Xgo, goT, t) { if (goT != null) return t - goT; var T = sim.T; return -Math.max(0, Xgo - T.X) / Math.max(60, T.u); }
  // ドッジボール: 点より右の子が投げる。投げた高さのまま、まっすぐ左へ
  function drawDodge(ctx, sim, SX, t) {
    var pp = sim.pp, i, k; if (!pp.dodge) return;
    for (i = 0; i < pp.dodge.length; i++) { var b = pp.dodge[i], dg = sinceGo(sim, b.Xm - DL, b.goT, t); if (dg < -1.0) continue; var X0 = b.Xm + DL * DK, x0 = SX(X0), y0 = gAt(sim, X0);
      if (dg < 0.5 && x0 < C.W + 80) { var al = dg < -0.8 ? (dg + 1) / 0.2 : dg > 0.3 ? 1 - (dg - 0.3) / 0.2 : 1; kid(ctx, x0 + 24, y0, 52, { pose: dg < 0 ? 'throw' : 'stand', dir: -1, cap: 'w', seed: 50 + i, boil: boil, a: al, mouth: dg > -0.3 ? 1 : 0 }); if (dg > -0.5 && dg < 0.3) txt(ctx, TT('それっ！', 'Take that!'), x0 + 30, y0 - 84, 15, { col: '#3a3448', halo: 5, alpha: al }); }
      if (b.nagi && V.nagiT != null) continue; var x, y;
      if (dg < 0 || b.y == null) { x = x0 + 14; y = y0 - 54; } else { x = SX(dodgeX(b, sim.T.X)); y = b.y; if (b.hit) { var uh = (t - (b.hitT || (b.hitT = t))); if (uh > 1) continue; x += 60 * uh; y += -200 * uh + 420 * uh * uh; } }
      if (x < -30 || x > C.W + 60) continue; ctx.save(); ctx.translate(x, y); dodgeball(ctx, DR, (dg > 0 ? -dg * 20 : 0), 650 + i); ctx.restore();
      if (dg > 0 && !b.hit) for (k = 0; k < 4; k++) pen(ctx, [[x + DR + 5, y - 7 + k * 5], [x + DR + 24 + k * 8, y - 7 + k * 5]], 'rgba(200,80,40,0.55)', 1.3, 660 + k + i * 4); }
  }
  // フライ（点がよける）。空から落ちてきて、点の来る所で とまる。点が通りすぎると、地面へ
  function drawFly(ctx, sim, SX, clock) {
    var cam = sim.penX(), i;
    for (i = 0; i < sim.haz.length; i++) { var h = sim.haz[i]; if (h.kind !== 'fly') continue; var x = SX((h.X0 + h.X1) / 2), y = (h.y0 + h.y1) / 2; if (x < -60 || x > C.W + 200) continue;
      var lead = (h.X0 - cam) / SC, f = cl((1.7 - lead) / 0.8, 0, 1); if (f <= 0) continue; var past = cam > h.X1, bx = x, by, r = 19, k;
      if (!past) { by = K.lerp(C.TOP - 60, y, sm(f)); bx = x + (1 - sm(f)) * 140;
        // 落ちる所の印（点線の輪）
        if (f < 1) { ctx.save(); ctx.globalAlpha = 0.5 * f; ctx.setLineDash([4, 5]); pen(ctx, ring(x, y, 30, 30, 18), RED, 1.4, 760 + i); ctx.restore(); }
        else { ctx.save(); ctx.globalAlpha = 0.35; pen(ctx, ring(x, y, 30 + Math.sin(clock * 8) * 2, 30, 18), RED, 1.2, 761 + i); ctx.restore(); }
        if (f > 0.2 && f < 1) for (k = 0; k < 3; k++) pen(ctx, [[bx - 6 + k * 6, by - r - 6], [bx - 10 + k * 8, by - r - 26 - k * 4]], 'rgba(70,70,90,0.45)', 1.2, 765 + k);
        if (f > 0.4 && lead > -0.2) txt(ctx, TT('オーライ！', 'Mine!'), x + 4, Math.max(C.TOP + 14, y - 46), 17, { col: '#2f3a78', halo: 6, rot: -0.05 }); }
      else { var u = (cam - h.X1) / SC; by = Math.min(C.H - 14, y + 260 * u * u + 80 * u); bx = x - 30 * u; if (by >= C.H - 14) { var b2 = u - Math.sqrt((C.H - 14 - y) / 260); by = C.H - 14 - Math.max(0, 60 * Math.sin(Math.min(PI, b2 * 6))); } }
      ctx.save(); ctx.translate(bx, by); baseball(ctx, r, clock * 6 + i, 770 + i); ctx.restore(); }
  }
  // 大縄の形（u 0〜1 の点の列）。front = 手前を通る半周か
  function ropeArt(ctx, sim, SX, t, front) {
    var XA = ROPE_A * SC - 22, XB = ROPE_B * SC + 22, xa = SX(XA), xb = SX(XB); if (xb < -60 || xa > C.W + 60) return;
    var R = sim.pp.rope, ga = gAt(sim, XA), gb = gAt(sim, XB), ph0 = ropePh(sim), on = ph0 != null, ph = on ? ph0 : 0, cp = Math.cos(ph), sp = Math.sin(ph);
    var isFront = on ? sp < 0 : false; if (front !== isFront) { if (!front) turners(ctx, sim, SX, t, xa, ga, xb, gb, ph, on); return; }
    var ha = [xa + 12 + (on ? Math.cos(ph) * 5 : 0), ga - 40 + (on ? Math.sin(ph) * 5 : 0)], hb = [xb - 12 - (on ? Math.cos(ph) * 5 : 0), gb - 40 + (on ? Math.sin(ph) * 5 : 0)], pts = [], k, c = on ? (1 + cp) / 2 : 1;
    for (k = 0; k <= 22; k++) { var u = k / 22, X = K.lerp(XA, XB, u), gy = gAt(sim, X), hx = K.lerp(ha[0], hb[0], u), hy = K.lerp(ha[1], hb[1], u), s9 = Math.sin(PI * u);
      pts.push([hx, hy + c * (gy - 2 - hy) * Math.pow(s9, on ? 0.55 : 0.3) - (1 - c) * 78 * s9]); }
    pen(ctx, pts, '#8a6a3a', 3.4, 780); pen(ctx, pts, '#d8b878', 1.4, 781);
    if (!front) turners(ctx, sim, SX, t, xa, ga, xb, gb, ph, on);
  }
  function turners(ctx, sim, SX, t, xa, ga, xb, gb, ph, on) {
    var R = sim.pp.rope, cheer = R.out && R.n >= 2 && t - R.out < 2.5, sad = R.hit && t - R.stop < 2;
    kid(ctx, xa, ga, 58, { pose: cheer ? 'cheer' : 'turn', hand: [12 + (on ? Math.cos(ph) * 5 : 0), -40 + (on ? Math.sin(ph) * 5 : 0)], cap: 'r', seed: 90, boil: boil, mouth: on || cheer ? 0.8 : 0 });
    kid(ctx, xb, gb, 58, { pose: cheer ? 'cheer' : 'turn', dir: -1, hand: [12 + (on ? Math.cos(ph) * 5 : 0), -40 + (on ? Math.sin(ph) * 5 : 0)], cap: 'w', seed: 91, boil: boil, mouth: on || cheer ? 0.8 : 0 });
    if (sad) { txt(ctx, TT('あーっ！', 'Awww!'), xa + 10, ga - 82, 18, { col: '#3a3448', halo: 6 }); txt(ctx, TT('あーっ！', 'Awww!'), xb - 10, gb - 82, 18, { col: '#3a3448', halo: 6 }); }
  }
  // パン食い競走: 二本の柱と、たるんだひも。パンは、点が通った時の道から 92 上に下がる
  function panArt(ctx, sim, SX, t) {
    var pp = sim.pp, XA = (PAN[0] - 0.6) * SC, XB = (PAN[1] + 0.6) * SC, xa = SX(XA), xb = SX(XB); if (xb < -40 || xa > C.W + 40) return;
    var ga = gAt(sim, XA), gb = gAt(sim, XB), ta = Math.max(C.TOP - 30, ga - PANH - 46), tb = Math.max(C.TOP - 30, gb - PANH - 46), i;
    pen(ctx, [[xa, ga], [xa, ta]], '#6a5a4a', 2.4, 800); pen(ctx, [[xb, gb], [xb, tb]], '#6a5a4a', 2.4, 801);
    var line = []; for (i = 0; i <= 16; i++) { var u = i / 16; line.push([K.lerp(xa, xb, u), K.lerp(ta, tb, u) + Math.sin(PI * u) * 14]); } pen(ctx, line, '#8a7a6a', 1.2, 802);
    for (i = 0; i < pp.pan.length; i++) { var b = pp.pan[i], x = SX(b.X); if (b.got) continue; var u2 = (x - xa) / Math.max(1, xb - xa), ly = K.lerp(ta, tb, u2) + Math.sin(PI * u2) * 14, by = b.y != null ? b.y : Math.max(C.TOP - 6, V.fy - PANH), sw = Math.sin(t * 3 + i) * 3;
      pen(ctx, [[x, ly], [x + sw, by - 12]], '#8a7a6a', 1, 805 + i); ctx.save(); ctx.translate(x + sw, by); anpan(ctx, 12, 810 + i); ctx.restore(); }
    txt(ctx, TT('パン食い競走', 'Bread-biting race'), (xa + xb) / 2, Math.min(ta, tb) - 16, 15, { col: '#6a4a2a', halo: 6, rot: -0.03 });
  }
  // バレーのサーブ: 点より右の子がサーブ → 道の上の印（○）に落ちる → レシーブで遠くへ
  function serveArt(ctx, sim, SX, t, clock) {
    var Xp = PAD * SC, xp = SX(Xp), gp = gAt(sim, Xp), Xs = SERVE[0] * SC + 200, xs = SX(Xs), gs = gAt(sim, Xs), bx, by, k;
    if (t > SERVE[0] - 1.2 && t < SERVE[0] + 0.5 && xs < C.W + 60) { var al = cl((t - SERVE[0] + 1.2) / 0.3, 0, 1) * cl((SERVE[0] + 0.5 - t) / 0.3, 0, 1); kid(ctx, xs, gs, 52, { pose: t < SERVE[0] ? 'jump' : 'throw', dir: -1, cap: 'w', seed: 95, boil: boil, a: al, mouth: 1 });
      if (t < SERVE[0]) { ctx.save(); ctx.globalAlpha *= al; ctx.translate(xs - 4, gs - 70 - 20 * Math.sin(cl((t - SERVE[0] + 1.2) / 1.2, 0, 1) * PI)); volley(ctx, 11, 0, 820); ctx.restore(); }
      if (t > SERVE[0] - 0.6) txt(ctx, TT('サーブ、いきまーす！', 'Serving!'), xs - 6, gs - 104, 15, { col: '#3a3448', halo: 6, alpha: al }); }
    if (t < SERVE[0]) return;
    if (t < SERVE[1]) { var f = (t - SERVE[0]) / (SERVE[1] - SERVE[0]); bx = K.lerp(xs - 4, xp, f); by = K.lerp(gs - 72, gp - 13, f) - 170 * Math.sin(PI * f); for (k = 1; k < 4; k++) pen(ctx, [[bx + k * 9, by - k * 4], [bx + k * 9 + 6, by - k * 4 - 2]], 'rgba(70,70,90,0.4)', 1.2, 825 + k); }
    else if (V.recvT == null) { bx = xp; by = gp - 13 - Math.abs(Math.sin((t - SERVE[1]) * 6)) * 6 * Math.exp(-(t - SERVE[1]) * 2); }
    else { var u = t - V.recvT; if (u > 1.6) return; bx = xp - 260 * u; by = gp - 13 - 520 * u + 300 * u * u; }
    if (xp < -40 && V.recvT == null) return; ctx.save(); ctx.translate(bx, by); volley(ctx, 13, clock * (V.recvT != null ? 12 : 3), 830); ctx.restore();
  }
  // 応援団（学ランと白い手袋、はちまき）。点の時刻 27.4〜31.8。かけ声で 腕を つき上げる
  function cheerArt(ctx, sim, t, a) {
    var xs = 860 - (t - (CHEER[0] - 1.0)) * 70, gy = 372, k, up = 0, i; for (i = 0; i < CHEER.length; i++) { var dd = t - CHEER[i]; if (dd > -0.1 && dd < 0.45) up = Math.max(up, 1 - Math.abs(dd - 0.1) / 0.35); }
    ctx.save(); ctx.globalAlpha *= a;
    // 団旗
    var fx = xs + 150, wv = Math.sin(t * 5) * 8; pen(ctx, [[fx, gy], [fx, gy - 230]], '#5a4630', 3, 840); var F = []; for (k = 0; k <= 8; k++) F.push([fx + k * 14, gy - 228 + Math.sin(t * 6 + k * 0.7) * 6 * k / 8 + wv * k / 16]); for (k = 8; k >= 0; k--) F.push([fx + k * 14, gy - 150 + Math.sin(t * 6 + k * 0.7) * 6 * k / 8 + wv * k / 16]);
    fillP(ctx, F, '#b8282a'); hat(ctx, F, '#7a1418', 0.35, 5, 0.7, 1.4, 841); pen(ctx, F, INK, 1.4, 842, true); txt(ctx, TT('応援団', 'CHEER'), fx + 56, gy - 190 + wv * 0.3, K.lang === 'en' ? 20 : 24, { col: '#fbf2d8', halo: 0, rot: 0.04 });
    // 太鼓
    var dx = xs - 130; fillP(ctx, rc(dx - 22, gy - 44, 44, 40), '#b8823a'); pen(ctx, rc(dx - 22, gy - 44, 44, 40), INK, 1.4, 843, true); fillP(ctx, ring(dx, gy - 44, 22, 6, 12), '#f2e8d0'); pen(ctx, ring(dx, gy - 44, 22, 6, 12), INK, 1.2, 844, true);
    // 太鼓をたたく ばち
    var hitB = up > 0.5 ? 1 : 0; pen(ctx, [[dx - 30, gy - 70], [dx - 6, gy - 50 + hitB * 6]], '#6a4a2a', 2.2, 845);
    kid(ctx, dx - 40, gy, 92, { pose: 'ouen', up: 0, gaku: 1, band: RED, seed: 120, boil: boil, mouth: up > 0.3 ? 1 : 0.3 });
    kid(ctx, xs, gy + 6, 132, { pose: 'ouen', up: up, gaku: 1, band: RED, seed: 121, boil: boil, mouth: up > 0.3 ? 1.4 : 0.4 });
    kid(ctx, xs + 74, gy, 104, { pose: 'ouen', up: up, gaku: 1, band: RED, seed: 122, boil: boil, mouth: up > 0.3 ? 1 : 0.3, dir: -1 });
    ctx.restore();
  }
  // 背景で動く、ほかの組の体育（奥の地面。紙より少しゆっくり流れる）
  var GROUPS = [{ x: 140, k: 'dodge' }, { x: 640, k: 'tug' }, { x: 1120, k: 'jrope' }, { x: 1560, k: 'bat' }, { x: 2000, k: 'pyramid' }, { x: 2440, k: 'liner' }, { x: 2860, k: 'relay' }], GL = 3300, GY = 344;
  function groupArt(c, g, x, ta, bo) {
    var s = 34, k, y = GY;
    if (g.k === 'dodge') { // ドッジボール: 二人が投げあい、まん中の子がよける
      var ph = (ta * 0.9) % 2, f = ph < 1 ? ph : 2 - ph, bx = x - 70 + 140 * f, by = y - 40 - Math.sin(f * PI) * 26;
      pen(c, [[x - 90, y + 2], [x + 90, y + 2]], 'rgba(250,250,250,0.9)', 1.4, 900); pen(c, [[x, y - 6], [x, y + 6]], 'rgba(250,250,250,0.9)', 1.4, 901);
      kid(c, x - 80, y, s, { pose: f < 0.15 ? 'throw' : 'stand', cap: 'r', seed: 1, boil: bo }); kid(c, x + 80, y, s, { pose: f > 0.85 ? 'throw' : 'stand', cap: 'w', dir: -1, seed: 2, boil: bo });
      for (k = 0; k < 3; k++) { var jx = x - 30 + k * 30, jump = Math.abs(bx - jx) < 24 ? 1 : 0; kid(c, jx, y - jump * 10, s * 0.92, { pose: jump ? 'jump' : 'stand', cap: k % 2 ? 'w' : 'r', dir: k % 2 ? -1 : 1, seed: 3 + k, boil: bo }); }
      c.save(); c.translate(bx, by); dodgeball(c, 5, ta * 8, 905); c.restore(); }
    else if (g.k === 'tug') { // 綱引き: 紅と白が ゆれる
      var sw = Math.sin(ta * 1.7) * 8; pen(c, [[x - 110 + sw, y - 16], [x + 110 + sw, y - 16]], '#a8885a', 2.2, 910); fillP(c, rc(x - 3 + sw, y - 24, 6, 12), RED);
      for (k = 0; k < 4; k++) { kid(c, x - 30 - k * 22 + sw, y, s, { pose: 'pull', dir: -1, cap: 'r', seed: 10 + k, boil: bo, mouth: 0.6 }); kid(c, x + 30 + k * 22 + sw, y, s, { pose: 'pull', cap: 'w', seed: 20 + k, boil: bo, mouth: 0.6 }); }
      if ((ta * 1.1) % 1 < 0.5) txt(c, TT('オーエス！', 'Heave!'), x + sw, y - 58, 13, { col: '#3a3448', halo: 4 }); }
    else if (g.k === 'jrope') { // 小さな縄とび
      var a = ta * 6, cy = Math.cos(a); pen(c, (function () { var p = [], i; for (i = 0; i <= 10; i++) { var u = i / 10; p.push([x - 50 + 100 * u, y - 20 + (cy * 20 + 1) * Math.sin(PI * u)]); } return p; })(), '#8a6a3a', 1.4, 920);
      kid(c, x - 56, y, s, { pose: 'turn', hand: [8, -20], cap: 'r', seed: 30, boil: bo }); kid(c, x + 56, y, s, { pose: 'turn', dir: -1, hand: [8, -20], cap: 'r', seed: 31, boil: bo });
      for (k = 0; k < 2; k++) { var j = cy > 0.6 ? 8 : 0; kid(c, x - 12 + k * 24, y - j, s * 0.9, { pose: j ? 'jump' : 'stand', cap: 'w', seed: 32 + k, boil: bo }); } }
    else if (g.k === 'bat') { // 野球: 打つと、ボールが高く飛んでいく
      var cyc = ta % 3.2, sw2 = cyc > 1.0 && cyc < 1.25; kid(c, x - 40, y, s, { pose: sw2 ? 'throw' : 'stand', dir: 1, cap: 'w', seed: 40, boil: bo });
      kid(c, x + 40, y, s, { pose: cyc < 0.9 ? 'throw' : 'stand', dir: -1, cap: 'r', seed: 41, boil: bo }); pen(c, sw2 ? [[x - 34, y - 22], [x - 10, y - 30]] : [[x - 36, y - 22], [x - 46, y - 44]], '#8a5a2a', 2.2, 930);
      if (cyc < 1.0) { c.save(); c.translate(K.lerp(x + 34, x - 30, cyc), y - 22); baseball(c, 3.5, 0, 931); c.restore(); } else if (cyc < 2.6) { var u = cyc - 1.0; c.save(); c.translate(x - 30 + 120 * u, y - 22 - 140 * u + 40 * u * u); baseball(c, 3.5, u * 9, 932); c.restore(); if (u < 0.7) txt(c, TT('カキーン！', 'CRACK!'), x - 20, y - 64, 13, { col: RED, halo: 4 }); } }
    else if (g.k === 'pyramid') { // 組体操のピラミッド（ときどき くずれる）
      var cyc3 = ta % 6, fall = cyc3 > 4.4 ? cl((cyc3 - 4.4) / 0.4, 0, 1) : 0, rows = [[-36, -12, 12, 36], [-24, 0, 24], [-12, 12], [0]];
      for (k = 0; k < rows.length; k++) rows[k].forEach(function (dx, i) { var yy = y - k * 18 + fall * k * 18, xx = x + dx + fall * (H(k, i, 9) - 0.5) * 40; kid(c, xx, yy, k ? s * 0.7 : s * 0.74, { pose: fall ? 'sit' : k ? 'stand' : 'pull', cap: (k + i) % 2 ? 'w' : 'r', seed: 50 + k * 4 + i, boil: bo, dir: i % 2 ? -1 : 1 }); });
      if (fall >= 1) txt(c, TT('わーっ', 'Waaah'), x, y - 50, 13, { col: '#3a3448', halo: 4 }); }
    else if (g.k === 'liner') { // ライン引き: 白い線が、なぜか ぐるぐる
      var P = [], i2; for (i2 = 0; i2 <= 40; i2++) { var aa = i2 * 0.32, rr = 4 + i2 * 1.4; P.push([x + Math.cos(aa) * rr * 1.8, y - 2 + Math.sin(aa) * rr * 0.32]); } pen(c, P, 'rgba(252,252,248,0.95)', 2.2, 940);
      var la = ta * 1.2, lx = x + Math.cos(la) * 60, ly = y - 2 + Math.sin(la) * 10; fillP(c, rc(lx - 8, ly - 8, 16, 8), '#e8e2d2'); pen(c, rc(lx - 8, ly - 8, 16, 8), INK, 1, 941, true); kid(c, lx - 18 * (Math.sin(la) > 0 ? 1 : -1), ly, s, { pose: 'push', ph: ta * 8, dir: Math.sin(la) > 0 ? 1 : -1, cap: 'w', seed: 60, boil: bo }); }
    else if (g.k === 'relay') { // リレー: バトンを わたす
      var cyc4 = ta % 2.4, rx = x - 80 + cyc4 * 50; kid(c, rx, y, s, { pose: 'run', ph: ta * 10, cap: 'r', seed: 70, boil: bo }); kid(c, x + 50, y, s, { pose: cyc4 > 1.8 ? 'run' : 'wave', ph: ta * 10, cap: 'r', seed: 71, boil: bo });
      fillP(c, rc(rx + 8, y - 22, 7, 3), cyc4 > 1.8 ? RED : RED); if (cyc4 > 1.8) txt(c, TT('はい！', 'Here!'), x + 30, y - 52, 13, { col: '#3a3448', halo: 4 }); }
  }
  function behindArt(c, sim, clock, SX) {
    if (sim.stage.id !== '19') return; vs(sim); var t = sim.stageT(), cam = sim.penX(), q = sm((t - QUIET) / 3.2), ta = t < QUIET ? t : QUIET + (t - QUIET) * 0.15, bo = t < QUIET ? Math.floor(clock * 8) : 0, i;
    c.save(); c.globalAlpha = 0.95 * (1 - 0.85 * q);
    for (i = 0; i < GROUPS.length; i++) { var g = GROUPS[i], x = ((g.x - cam * 0.3) % GL + GL) % GL - 180; if (x < -160 || x > C.W + 160) continue; groupArt(c, g, x, ta + i * 0.7, bo); }
    // 放送のスピーカーから、運動会の音楽（♪）
    if (t > 3 && t < QUIET) { var sx = ((560 - cam * 0.08) % 1280 + 1280) % 1280; for (i = 0; i < 4; i++) { var u = (clock * 0.5 + i * 0.25) % 1; txt(c, i % 2 ? '♪' : '♫', sx + 14 + u * 60 + Math.sin(u * 8 + i) * 8, 110 - u * 70, 14 + i * 2, { col: 'rgba(60,60,110,' + (0.7 * (1 - u)) + ')', halo: 0 }); } }
    // 万国旗が 風でゆれる（上の空に、ひもごと少し）
    c.restore();
    var c0 = CHEER[0] - 1.8, c1 = CHEER[2] + 1.6; if (t > c0 && t < c1) cheerArt(c, sim, t, cl((t - c0) / 0.5, 0, 1) * cl((c1 - t) / 0.6, 0, 1));
    // おわり: 校庭が遠くなる（紙の色が、うしろの景色を ゆっくり おおう）
    if (q > 0) { c.save(); c.globalAlpha = 0.66 * q; c.fillStyle = '#f7f3ea'; c.fillRect(-20, -20, C.W + 40, C.H + 40); c.restore(); }
  }
  function lineArt(ctx, sim, SX, clock) {
    var v = vs(sim), t = sim.stageT(); v.fy += (sim.dotY - v.fy) * 0.12; boil = Math.floor(clock * 8);
    drawFly(ctx, sim, SX, clock); panArt(ctx, sim, SX, t); serveArt(ctx, sim, SX, t, clock); drawFuture(ctx, sim, SX, t); drawDodge(ctx, sim, SX, t); ropeArt(ctx, sim, SX, t, false); drawNotes(ctx, sim, SX);
  }
  function backArt(ctx, sim, SX, clock) { vs(sim); }
  // ノートの字（scene.js の notes と同じ見た目。帯の順番は使わない）
  function drawNotes(ctx, sim, SX) { for (var i = 0; i < NOTES.length; i++) { var q = NOTES[i], x = SX(q[0] * SC); if (x > C.W + 240 || x < C.NOW_X - 260) continue; var a = cl((x - C.NOW_X + 220) / 90, 0, 1) * cl((C.W - 10 - x) / 60, 0, 1); txt(ctx, TT(q[2].ja, q[2].en), x, q[1], q[3], { col: '#5b5b6e', alpha: a * 0.85, align: 'left', rot: q[4] }); } }
  // 合図: ドッジボールの前は「とばない！」、大縄は 跳ぶ時に「ドクン！」、パンは「ドクンで ぱくっ」
  function drawCues(ctx, sim, SX, t, clock) {
    var T = sim.T, pp = sim.pp, i; if (!T.active || T.arrived) return; var x = SX(T.X), u = Math.max(60, T.u);
    // ドッジボールが来る前: 旅人が「なみ、いらない！」（波があると 跳ねて、頭に当たる）
    var dg = 0; for (i = 0; i < pp.dodge.length; i++) { var b = pp.dodge[i]; if (b.past || b.hit) continue; var dd = b.Xm - T.X; if (dd < u * 1.5 && dd > -20) dg = 1; }
    if (dg) { var pa = 0.75 + 0.25 * Math.sin(clock * 10); txt(ctx, TT('なみ、いらない！', 'NO WAVES HERE!'), x + 34, T.y - 58, K.lang === 'en' ? 17 : 20, { col: '#2f5fae', halo: 7, rot: -0.05, alpha: pa, align: 'left' }); txt(ctx, TT('あたまの うえを とおるよ', 'it flies over her head'), x + 36, T.y - 36, 13, { col: '#3a3448', halo: 5, align: 'left' }); }
    // パン: 近づいたら「とんで ぱくっ！」
    for (i = 0; i < pp.pan.length; i++) { var p = pp.pan[i]; if (p.got || p.y == null) continue; var dx = p.X - T.X; if (dx > 0 && dx < u * 1.1) { txt(ctx, TT('とんで ぱくっ！', 'Jump and CHOMP!'), SX(p.X) + 4, p.y - 26, 15, { col: '#c8341f', halo: 6, rot: -0.04 }); break; } }
  }
  // 手前: 大縄の手前の半周・先生・落ちの絵・大きな字・ナギのひとこと
  function frontArt(ctx, sim, SX, clock) {
    var v = vs(sim), t = sim.stageT(), T = sim.T, i, k, x9, y9;
    ropeArt(ctx, sim, SX, t, true); drawCues(ctx, sim, SX, t, clock);
    // スタート: 先生「よーい……ピーッ！」（左下）
    if (t < 3.6) { var ta = cl(t / 0.3, 0, 1) * cl((3.6 - t) / 0.4, 0, 1), sl = (1 - ta) * -120; ctx.save(); ctx.globalAlpha *= ta; teacher(ctx, 190 + sl, 556, 150, { up: t < 1.6 ? 1 : 0.4, blow: t > 1.5 && t < 2.3, mouth: t > 2.3, boil: boil }); ctx.restore();
      if (t > 0.3 && t < 1.5) txt(ctx, TT('いちについて、よーい……', 'On your marks, get set…'), 250, 382, 20, { col: '#2f3a78', halo: 7, rot: -0.03 }); if (t > 2.3) txt(ctx, TT('ほら、はしれー！', 'Go, go, go!'), 250, 382, 22, { col: '#2f3a78', halo: 7, rot: -0.03, alpha: ta }); }
    // 周回: 先生がストップウォッチを見て
    [[14.0, TT('ペース おちてるぞー！ ……なんで 運動会？', 'You\'re slowing down! …Why is it sports day?'), 150, 1, 250], [27.0, TT('ラスト 1しゅう！', 'Last lap!'), 790, -1, 740]].forEach(function (q) { var u = t - q[0]; if (u < 0 || u > 2.6) return; var a = cl(u / 0.3, 0, 1) * cl((2.6 - u) / 0.4, 0, 1); ctx.save(); ctx.globalAlpha *= a; teacher(ctx, q[2] - q[3] * (1 - a) * 80, 560, 130, { up: 1, mouth: 1, boil: boil, dir: q[3] }); ctx.restore(); txt(ctx, q[1], q[4], 400, 19, { col: '#2f3a78', halo: 7, rot: -0.03, alpha: a }); });
    // 大玉の落ち: 紅白帽の子たちが「まってー！」と走りぬける
    if (v.mobT != null) { var um = t - v.mobT; if (um < 2.0) for (k = 0; k < 6; k++) { var mx = 1010 + k * 46 + (H(k, 2, 5) - 0.5) * 20 - 820 * um; if (mx < -60 || mx > C.W + 60) continue; var mX = sim.penX() + mx - C.NOW_X, my = gAt(sim, mX); kid(ctx, mx, my, 44 + H(k, 3, 5) * 8, { pose: 'run', ph: clock * 14 + k, dir: -1, cap: k % 2 ? 'w' : 'r', seed: 130 + k, boil: boil, mouth: 1 });
        if (k === 0) txt(ctx, TT('まってー！', 'Wait up!'), mx, my - 70, 17, { col: '#3a3448', halo: 6 }); if (k === 5) txt(ctx, TT('すみませーん！', 'Sorry!'), mx, my - 66, 15, { col: '#3a3448', halo: 6 }); } }
    // ドッジボールの落ち: 最後の一球が、ナギの顔に
    var ball3 = sim.pp.dodge ? sim.pp.dodge[sim.pp.dodge.length - 1] : null;
    if (ball3 && ball3.past && !ball3.hit && v.nagiT == null && T.active) { var np = nagiPos(sim, t); if (np && dodgeX(ball3, T.X) <= np[0] + 8) { v.nagiT = t; v.nagiX = np[0]; v.nagiY = Math.min(ball3.y, np[1] - 40); if (K.audio && K.audio.ctx) { K.audio.sx('thudS', { v: 0.5, rate: 1.4 }); K.audio.hit('wood', 0.02, 0.2, 1.6); } } }
    if (v.nagiT != null) { var un = t - v.nagiT, np2 = nagiPos(sim, t); if (un < 1.4) { ctx.save(); ctx.translate(SX(v.nagiX) + 110 * un, v.nagiY - 240 * un + 420 * un * un); dodgeball(ctx, 11, un * 14, 690); ctx.restore(); }
      if (un < 1.5 && np2) { x9 = SX(np2[0]); y9 = np2[1]; for (k = 0; k < 4; k++) { var aa = clock * 5 + k * 1.57; txt(ctx, '✦', x9 + Math.cos(aa) * 16, y9 - 44 + Math.sin(aa) * 6, 10, { col: '#e0a020', halo: 0 }); } txt(ctx, TT('がんめん セーフ！', 'Face hits are safe!'), x9 - 34, y9 - 134, 18, { col: '#c8341f', halo: 7, rot: -0.05, alpha: cl((1.5 - un) / 0.3, 0, 1) }); } }
    // 大縄: 回数
    for (i = v.pops.length - 1; i >= 0; i--) { var p = v.pops[i]; p.t = (p.t || 0) + 1 / 60; if (p.t > (p.o.life || 1.2)) { v.pops.splice(i, 1); continue; } var pa = cl(Math.min(p.t / 0.08, ((p.o.life || 1.2) - p.t) / 0.3), 0, 1), sc = p.t < 0.12 ? 1.6 - 0.6 * (p.t / 0.12) : 1;
      ctx.save(); ctx.translate(SX(p.X), Math.max(150, p.y) - 20 * p.t); ctx.scale(sc, sc); txt(ctx, p.s, 0, 0, p.o.size || 30, { col: p.o.col || '#c8341f', halo: 8, rot: p.o.rot || -0.06, alpha: pa }); ctx.restore(); }
    // レシーブ
    if (v.recvT != null && t - v.recvT < 1.8) { var ur = t - v.recvT, ra = cl(Math.min(ur / 0.1, (1.8 - ur) / 0.4), 0, 1); txt(ctx, TT('レシーブ！', 'Nice dig!'), SX(T.X) + 70, Math.max(170, T.y - 40), 30, { col: '#c8341f', halo: 9, rot: -0.08, alpha: ra }); var np3 = nagiPos(sim, t); if (np3 && ur > 0.4) txt(ctx, TT('ナイス！', 'Nice!'), SX(np3[0]) - 8, np3[1] - 100, 16, { col: '#3a3448', halo: 6, alpha: ra }); }
    // 跳び箱の落ち
    if (v.boxT != null && t - v.boxT < 2.6) { var ub = t - v.boxT, bxo = null; for (i = 0; i < sim.obs.length; i++) if (sim.obs[i].kind === 'p19box') bxo = sim.obs[i]; if (bxo) { var xb = SX(sim.obsX(bxo)), gb = gAt(sim, sim.obsX(bxo)); txt(ctx, TT('……みつかった', '…You found me.'), xb + 8, gb - 132, 17, { col: '#3a3448', halo: 6, alpha: cl((2.6 - ub) / 0.4, 0, 1) * cl((ub - 0.2) / 0.2, 0, 1) }); if (ub < 0.8) txt(ctx, TT('パカッ', 'POP'), xb - 30, gb - 104, 20, { col: '#c8341f', halo: 6, alpha: cl((0.8 - ub) / 0.3, 0, 1) }); } }
    // 応援団の かけ声と、合った時の「！」
    for (i = 0; i < CHEER.length; i++) { var dc = t - CHEER[i]; if (dc < -0.05 || dc > 0.7) continue; var ca = cl(Math.min((dc + 0.05) / 0.08, (0.7 - dc) / 0.25), 0, 1), cs = i < 2 ? TT('フレー！', 'Hoo-RAY!') : TT('ミ・チ！', 'MI-CHI!'), xs = 860 - (t - (CHEER[0] - 1.0)) * 70; txt(ctx, cs, xs - 10 + i * 30, 168 - i * 6, i < 2 ? 40 : 46, { col: '#b8282a', halo: 9, rot: -0.06 + i * 0.03, alpha: ca }); }
    if (v.cheerAllT != null && t - v.cheerAllT < 2) txt(ctx, TT('いいぞー！ ミチー！', 'That\'s it, Michi!'), 640, 226, 26, { col: '#b8282a', halo: 8, rot: -0.04, alpha: cl((2 - (t - v.cheerAllT)) / 0.4, 0, 1) });
    // パンを くわえて走る
    if (v.panT != null && t - v.panT < 1.6 && T.active) { ctx.save(); ctx.translate(SX(T.X) + 9, T.y - 31); anpan(ctx, 7, 850); ctx.restore(); if (t - v.panT < 0.8) txt(ctx, TT('パクッ！', 'CHOMP!'), SX(T.X) + 30, T.y - 96, 20, { col: '#c8341f', halo: 6, alpha: cl((0.8 - (t - v.panT)) / 0.3, 0, 1) }); }
    // おわり（まじめに）: ナギの声と、ふるえる鼓動
    var np4 = T.active ? nagiPos(sim, t) : null;
    if (np4 && t > 35.2 && t < 37.0) txt(ctx, TT('ミチ、顔 まっさお……', 'Michi, you\'re so pale…'), SX(np4[0]) - 6, np4[1] - 100, 16, { col: '#3a3448', halo: 6, alpha: cl(Math.min((t - 35.2) / 0.4, (37 - t) / 0.4), 0, 1) });
    if (np4 && t > 38.4 && t < 40.6) txt(ctx, TT('ミチ！？', 'Michi!?'), SX(np4[0]) - 6, np4[1] - 100, 19, { col: '#3a3448', halo: 6, alpha: cl(Math.min((t - 38.4) / 0.3, (40.6 - t) / 0.4), 0, 1) });
    if (t > 36.8) { var tk = cl((t - 36.4) / 4.6, 0, 1), jit = Math.sin(clock * 37) * 2 * tk; txt(ctx, TT('ドッ……ドドッ……', 'thud… thud-thud…'), C.NOW_X + 70 + jit, sim.dotY - 44 + jit, 15 + 5 * tk, { col: 'rgba(160,40,30,' + (0.35 + 0.5 * tk) + ')', halo: 4, rot: -0.04 }); }
  }
  // 出来事: 音・ひとこと・落ちの時刻
  function onEvent(e, sim, S) {
    var v = vs(sim), A = K.audio && K.audio.ctx ? K.audio : null, t = sim.stageT(), M = K.moves;
    switch (e.type) {
      case 'whistle': if (A) { A.nt('flute', 96, A.ctx.currentTime, 0.5, 0.09, A.sfx); A.nt('flute', 97, A.ctx.currentTime + 0.12, 0.35, 0.05, A.sfx); } break;
      case 'p19lap': if (A) { A.nt('flute', 96, A.ctx.currentTime, 0.12, 0.08, A.sfx); A.nt('flute', 96, A.ctx.currentTime + 0.18, 0.3, 0.08, A.sfx); } break;
      case 'p19odama': if (A) { A.sx('rumble', { d: 2.0, v: 0.35 }); A.sx('roll', { d: 2.4, v: 0.3, rate: 0.7, a: 0.1, r: 0.6 }); } break;
      case 'p19throw': if (A) A.sx(e.a.kind === 'p19soccer' ? 'thudS' : 'whooshS', { v: 0.3, rate: e.a.kind === 'p19soccer' ? 1.3 : 1.2 }); break;
      case 'p19nawa': if (A) A.sx('whooshL', { v: 0.2, rate: 1.2 }); break;
      case 'p19slap': if (A) { A.sx('whooshS', { v: 0.1, rate: 0.9 }); A.hit('wood', 0, 0.12, 1.5); } break;
      case 'p19nawaOk': pop(v, [TT('いち！', 'ONE!'), TT('に！', 'TWO!'), TT('さん！', 'THREE!'), TT('よん！', 'FOUR!'), TT('ご！', 'FIVE!')][Math.min(4, e.a.n - 1)], sim.T.X + 30, sim.T.y - 110, { size: 34 }); if (A) A.hit('glock', 0, 0.22, 1 + 0.12 * e.a.n); break;
      case 'p19nawaHit': pop(v, TT('ひっかかった！', 'Tripped!'), sim.T.X + 20, sim.T.y - 100, { size: 26, life: 1.4 }); break;
      case 'p19nawaOut': if (e.a.n >= 3 && !e.a.hit) { pop(v, TT('クラス しんきろく！', 'New class record!'), sim.T.X + 60, sim.T.y - 150, { size: 30, life: 1.8, rot: -0.08 }); if (S && S.burst) { S.burst(sim.T.X + 20, sim.T.y - 80, 18, { col: '#e0503c', kind: 'pstar', sp: 1.2, g: 60, life: 1.2, r: 1 }); S.burst(sim.T.X + 20, sim.T.y - 80, 14, { col: '#3a68c8', kind: 'pstar', sp: 1.1, g: 60, life: 1.2, r: 1 }); } if (A) A.hit('glock', 0, 0.25, 1.6); } else if (!e.a.hit && e.a.n >= 1) pop(v, TT('ナイス！', 'Nice!'), sim.T.X + 40, sim.T.y - 130, { size: 26 }); break;
      case 'p19serve': if (A) A.sx('thudL', { v: 0.35, rate: 1.5 }); break;
      case 'p19land': if (A) A.sx('thudS', { v: 0.35, rate: 1.1 }); break;
      case 'bounce': if (Math.abs(e.X - PAD * SC) < 60 && v.recvT == null) v.recvT = t; break;
      case 'p19tier': if (A) A.hit('woodL', 0, 0.3, 1); break;
      case 'p19box': if (A) { A.sx('thudL', { v: 0.45 }); A.hit('woodL', 0, 0.35, 0.8); } break;
      case 'p19ouen': if (A) { A.hit('taiko', 0, 0.5); A.hit('taiko', 0.2, 0.35); } break;
      case 'p19call': if (A) { A.hit('taiko', 0, 0.55); A.hit('taikoS', 0.15, 0.3); } break;
      case 'p19ouenOk': pop(v, '！', sim.T.X + 10, sim.T.y - 96, { size: 30, life: 0.7 }); if (A) A.hit('glock', 0, 0.22, 1.3 + 0.1 * e.a.i); break;
      case 'p19ouenAll': v.cheerAllT = t; break;
      case 'p19pan': v.panT = t; if (A) { A.sx('gulp', { v: 0.45 }); A.hit('glock', 0, 0.2, 1.2); } if (S && S.burst) S.burst(e.X, e.y, 8, { col: '#c98a44', kind: 'crumb', sp: 0.7, g: 120, life: 0.8, r: 0.8 }); break;
      case 'p19quiet': if (A) A.sx('wind', { v: 0.1 }); break;
      case 'p19say': if (M && M.say && SAYS[e.a.i]) M.say(sim, TT(SAYS[e.a.i][1].ja, SAYS[e.a.i][1].en)); break;
      case 'obsPass': if (e.a && e.a.kind === 'p19dodge' && M && M.say) M.say(sim, TT('セーフ！', 'Safe!')); if (e.a && e.a.kind === 'p19box' && v.boxT == null) { v.boxT = t; if (A) A.sx('cork', { v: 0.4 }); } if (e.a && e.a.kind === 'p19odama' && v.mobT == null) v.mobT = t; break;
      case 'obsHit': if (e.a && e.a.kind === 'p19odama' && v.mobT == null) v.mobT = t + 0.4; if (e.a && e.a.kind === 'p19box' && v.boxT == null) { v.boxT = t; if (A) { A.sx('thudL', { v: 0.5, rate: 0.9 }); A.hit('woodL', 0.05, 0.3, 0.9); A.hit('woodL', 0.16, 0.25, 1.1); A.hit('wood', 0.26, 0.2, 1.3); } } break;
    }
  }
  // 合図は 帯（zones）で出す。応援団の「フレー！」も 帯（その波で 旅人が跳んで パンを くわえる）
  // シャボン玉は、一夜のカノンの拍（80 拍/分）へ動かした位置で、物の前後の平らな所に合わせてある。曲（だんだん速くなる）の拍で動かすと、取りにくい所へずれる
  st.snapTheme = 'ash';
  K.CH2P['19'] = { init: init, step: step, kinds: kinds, back: backArt, line: lineArt, front: frontArt, onEvent: onEvent, zones: zones };
  // 見せ場の擬音（予告 → 登場。showtime.js が描く）
  if (K.show && K.show.HIT) { var HT = K.show.HIT; HT.p19odama = ['ゴロゴロゴロッ！', 'RUMBLE ROLL!']; HT.p19dodge = ['ビュンッ！', 'ZOOM!']; HT.p19nawa = ['ブン ブン ブン！', 'WHIRR WHIRR!']; HT.p19box = ['ドンッ！ 8だん！', 'THUD! 8 TIERS!']; }

  // ================= 4) 景色の描き足し（'track' はこのページだけ。画面だけ） =================
  if (K.THEMES && K.THEMES.track && K.wc) (function () {
    var th = K.THEMES.track, wc = K.wc, far0 = th.far, mid0 = th.mid, near0 = th.near, mood0 = th.mood;
    // 焼きつける絵（一度だけ）用: 乱数つきの鉛筆と斜線
    function bpen(c, pts, r, o) { o = o || {}; var k, i, n = o.n || 2; c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; for (k = 0; k < n; k++) { c.strokeStyle = wc.rgba(o.c || '#4a4c58', (o.a == null ? 0.55 : o.a) * (k ? 0.5 : 1)); c.lineWidth = (o.w || 1) * (k ? 0.7 : 1); c.beginPath(); var j = o.j == null ? 0.6 : o.j; for (i = 0; i < pts.length; i++) { var x = pts[i][0] + (r() - 0.5) * j, y = pts[i][1] + (r() - 0.5) * j; if (i) c.lineTo(x, y); else c.moveTo(x, y); } if (o.close) c.closePath(); c.stroke(); } c.restore(); }
    function bhat(c, poly, r, col, a, gap, ang, w) { var i, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; poly.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
      var ca = Math.cos(ang), sa = Math.sin(ang), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 2, d; c.save(); c.beginPath(); c.moveTo(poly[0][0], poly[0][1]); for (i = 1; i < poly.length; i++) c.lineTo(poly[i][0], poly[i][1]); c.closePath(); c.clip(); c.globalCompositeOperation = 'multiply'; c.lineCap = 'round';
      for (d = -R; d <= R; d += gap * (0.8 + 0.4 * r())) { var px = cx - sa * d, py = cy + ca * d; c.strokeStyle = wc.rgba(col, a * (0.6 + 0.5 * r())); c.lineWidth = (w || 1) * (0.8 + 0.4 * r()); c.beginPath(); c.moveTo(px - ca * R, py - sa * R); c.lineTo(px + ca * R + (r() - 0.5), py + sa * R + (r() - 0.5)); c.stroke(); } c.restore(); }
    function put(c, W, x, hw, seed, fn) { wc.put(c, W, x, hw, seed, fn); }
    function word(c, s, x, y, size, col, o) { o = o || {}; c.save(); c.font = (o.b ? 'bold ' : '') + size + 'px ' + ((K.FONT && K.FONT.hand) || 'sans-serif'); c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.translate(x, y); if (o.rot) c.rotate(o.rot); c.fillText(s, 0, 0); c.restore(); }
    var FLAGC = ['#d8402c', '#2f58b8', '#f2c230', '#3a9a5a', '#fbfbf6', '#e07a2a', '#7a4ab0', '#2a9ac0'];
    th.far = function (x, W, H, r) {
      far0(x, W, H, r);
      var i, k;
      // 万国旗（二本のひも）
      [[-10, 64, 1290, 58, 46], [-10, 104, 1290, 118, 38]].forEach(function (g, gi) { var P = [], n = 64; for (i = 0; i <= n; i++) { var u = i / n; P.push([K.lerp(g[0], g[2], u), K.lerp(g[1], g[3], u) + Math.sin(u * PI * 2) * g[4] * 0.5 + Math.sin(u * PI) * 10]); } bpen(x, P, r, { a: 0.5, w: 0.8 });
        for (i = 1; i < n; i += 2) { var p = P[i], col = FLAGC[(i * 3 + gi * 5) % FLAGC.length], F = [[p[0] - 6, p[1]], [p[0] + 6, p[1]], [p[0] + 5, p[1] + 13], [p[0] - 5, p[1] + 12]];
          x.save(); x.globalAlpha = 0.75; x.fillStyle = col; x.beginPath(); F.forEach(function (q, j) { if (j) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.closePath(); x.fill(); x.restore(); if (col === '#fbfbf6') { x.fillStyle = 'rgba(216,64,44,0.85)'; x.beginPath(); x.arc(p[0], p[1] + 6, 2.6, 0, 7); x.fill(); } else bhat(x, F, r, '#3a3448', 0.18, 2.4, 1.1, 0.7); bpen(x, F, r, { a: 0.45, w: 0.7, close: true, n: 1 }); } });
      // 校舎の たれまく
      put(x, W, 478, 20, 801, function (c, q) { var F = rc(-11, 146, 22, 140); c.fillStyle = 'rgba(252,250,244,0.95)'; c.fillRect(-11, 146, 22, 140); bpen(c, F, q, { a: 0.6, close: true, w: 0.9 }); bhat(c, rc(-11, 146, 3, 140), q, '#d8402c', 0.6, 1.4, 0.2, 1); bhat(c, rc(8, 146, 3, 140), q, '#d8402c', 0.6, 1.4, 0.2, 1);
        var s = TT('祝県大会出場陸上部', 'GOTRACKTEAM'); for (k = 0; k < s.length; k++) word(c, s[k], 0, 156 + k * 14.6, 12, k === 0 ? '#c8341f' : '#2a2a3a'); });
      // 窓の中の生徒（ほおづえ・手をふる）
      [[2, 1], [5, 0], [9, 3], [13, 2], [16, 1], [17, 0], [6, 2]].forEach(function (w, j) { var wx = 715 - 300 + 12 + w[0] * 30.5 + 10, wy = 150 + 12 + w[1] * 34 + 16; put(x, W, wx, 12, 820 + j, function (c, q) { c.fillStyle = 'rgba(243,214,184,0.9)'; c.beginPath(); c.arc(0, wy - 2, 4, 0, 7); c.fill(); c.fillStyle = 'rgba(46,42,48,0.85)'; c.beginPath(); c.arc(0, wy - 4, 4.2, PI, 0); c.fill(); if (j % 3 === 0) bpen(c, [[3, wy + 1], [7, wy - 7], [9, wy - 10]], q, { a: 0.7, w: 0.9 }); }); });
      // 屋上の放送スピーカー
      put(x, W, 560, 24, 830, function (c, q) { bpen(c, [[0, 140], [0, 112]], q, { a: 0.7, w: 1.2 }); var S = [[-2, 108], [14, 100], [14, 120], [-2, 114]]; c.fillStyle = 'rgba(200,200,190,0.9)'; c.beginPath(); S.forEach(function (p, j) { if (j) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); bpen(c, S, q, { a: 0.7, close: true }); });
      // テント（本部・救護）
      [[880, TT('本部', 'HQ'), '#d8402c'], [985, TT('救護', 'First aid'), '#2f58b8']].forEach(function (tn, j) { put(x, W, tn[0], 60, 840 + j, function (c, q) {
        var Tp = [[-50, 300], [50, 300], [56, 312], [-56, 312]]; c.fillStyle = 'rgba(252,250,244,0.95)'; c.beginPath(); Tp.forEach(function (p, m) { if (m) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fill();
        for (k = 0; k < 6; k++) if (k % 2 === 0) bhat(c, [[-50 + k * 16.6, 300], [-50 + (k + 1) * 16.6, 300], [-56 + (k + 1) * 18.6, 312], [-56 + k * 18.6, 312]], q, tn[2], 0.7, 1.6, 0.4, 1.2);
        bpen(c, Tp, q, { a: 0.6, close: true }); bpen(c, [[-52, 312], [-52, 344]], q, { a: 0.55 }); bpen(c, [[52, 312], [52, 344]], q, { a: 0.55 }); c.fillStyle = 'rgba(252,250,244,0.95)'; c.fillRect(-18, 314, 36, 12); bpen(c, rc(-18, 314, 36, 12), q, { a: 0.6, close: true, n: 1 }); word(c, tn[1], 0, 320.5, 9, '#2a2a3a');
        bpen(c, [[-40, 338], [40, 338]], q, { a: 0.4 }); for (k = 0; k < 3; k++) { c.fillStyle = 'rgba(243,214,184,0.9)'; c.beginPath(); c.arc(-26 + k * 26, 330, 3.4, 0, 7); c.fill(); c.fillStyle = k === 1 && j === 1 ? 'rgba(252,252,250,0.9)' : 'rgba(46,42,48,0.8)'; c.beginPath(); c.arc(-26 + k * 26, 328, 3.6, PI, 0); c.fill(); } }); });
      // 体育館の戸と AED の箱（緑）
      put(x, W, 1110, 30, 850, function (c, q) { bpen(c, rc(-14, 262, 28, 38), q, { a: 0.55, close: true }); bpen(c, [[0, 262], [0, 300]], q, { a: 0.4, n: 1 });
        var A0 = rc(20, 268, 20, 16); c.fillStyle = 'rgba(60,160,90,0.92)'; c.fillRect(20, 268, 20, 16); bpen(c, A0, q, { a: 0.7, close: true, n: 1 }); word(c, 'AED', 30, 273.5, 6.5, '#ffffff', { b: 1 }); c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.arc(28.6, 279.5, 1.5, 0, 7); c.arc(31.4, 279.5, 1.5, 0, 7); c.fill(); c.beginPath(); c.moveTo(27.2, 280); c.lineTo(30, 283); c.lineTo(32.8, 280); c.fill(); });
      // 得点板（紅・白）
      put(x, W, 304, 40, 860, function (c, q) { var B = rc(-30, 250, 60, 46); c.fillStyle = 'rgba(40,64,52,0.85)'; c.fillRect(-30, 250, 60, 46); bpen(c, B, q, { a: 0.7, close: true }); bpen(c, [[-24, 296], [-24, 322]], q, { a: 0.6 }); bpen(c, [[24, 296], [24, 322]], q, { a: 0.6 }); bpen(c, [[0, 254], [0, 292]], q, { a: 0.45, c: '#f2f2ea', n: 1 });
        word(c, TT('紅', 'R'), -15, 260, 10, '#ff8a7a'); word(c, TT('白', 'W'), 15, 260, 10, '#ffffff'); word(c, '236', -15, 280, 12, '#ffffff'); word(c, '228', 15, 280, 12, '#ffffff'); });
      // 朝礼台と先生（メガホン）
      put(x, W, 1214, 40, 870, function (c, q) { var P = rc(-30, 304, 60, 10); c.fillStyle = 'rgba(200,200,196,0.9)'; c.fillRect(-30, 304, 60, 10); bpen(c, P, q, { a: 0.6, close: true }); for (k = 0; k < 4; k++) bpen(c, [[-26 + k * 17, 314], [-26 + k * 17, 336]], q, { a: 0.5, n: 1 }); bpen(c, [[-26, 330], [26, 330]], q, { a: 0.4, n: 1 });
        teacher(c, -6, 304, 40, { up: 0.3, mouth: 1, seed: 5 }); var M2 = [[4, 268], [20, 262], [20, 276], [4, 272]]; c.fillStyle = 'rgba(240,240,236,0.95)'; c.beginPath(); M2.forEach(function (p, j) { if (j) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); bpen(c, M2, q, { a: 0.7, close: true }); });
      // 二宮金次郎の像（まきを背負って、本を読む）
      put(x, W, 1262, 20, 880, function (c, q) { var B = rc(-12, 314, 24, 20); c.fillStyle = 'rgba(190,186,176,0.9)'; c.fillRect(-12, 314, 24, 20); bpen(c, B, q, { a: 0.6, close: true }); c.save(); c.globalAlpha = 0.75; kid(c, 0, 314, 30, { pose: 'stand', seed: 6, shirt: '#9a9a92', pants: '#8a8a84' }); c.restore(); c.fillStyle = 'rgba(120,110,96,0.85)'; c.fillRect(-9, 286, 7, 14); bpen(c, rc(-9, 286, 7, 14), q, { a: 0.6, close: true, n: 1 }); bpen(c, rc(3, 296, 6, 4), q, { a: 0.7, close: true, n: 1 }); });
      // 百葉箱
      put(x, W, 398, 16, 885, function (c, q) { var B = rc(-9, 296, 18, 16); c.fillStyle = 'rgba(252,252,248,0.95)'; c.fillRect(-9, 296, 18, 16); bpen(c, B, q, { a: 0.6, close: true }); for (k = 0; k < 4; k++) bpen(c, [[-7, 299 + k * 3.4], [7, 299 + k * 3.4]], q, { a: 0.35, n: 1 }); bpen(c, [[-6, 312], [-6, 332]], q, { a: 0.55 }); bpen(c, [[6, 312], [6, 332]], q, { a: 0.55 }); bpen(c, [[-11, 296], [0, 290], [11, 296]], q, { a: 0.6 }); });
      // 鉄棒（逆上がり中の子）とジャングルジム
      put(x, W, 236, 40, 890, function (c, q) { for (k = 0; k < 3; k++) { var hx = -30 + k * 24, hy = 312 - k * 6; bpen(c, [[hx, 334], [hx, hy]], q, { a: 0.55 }); if (k) bpen(c, [[hx - 24, hy + 6], [hx, hy]], q, { a: 0.6, w: 1.1 }); } c.save(); c.translate(-6, 306); c.rotate(PI * 0.9); kid(c, 0, 0, 22, { pose: 'jump', cap: 'r', seed: 7 }); c.restore(); });
      put(x, W, 1040, 40, 895, function (c, q) { for (k = 0; k < 4; k++) { bpen(c, [[-30 + k * 20, 334], [-30 + k * 20, 292]], q, { a: 0.45, n: 1 }); } for (k = 0; k < 3; k++) bpen(c, [[-30, 334 - k * 14 - 14], [30, 334 - k * 14 - 14]], q, { a: 0.45, n: 1 }); kid(c, 10, 306, 20, { pose: 'wave', cap: 'w', seed: 8 }); });
    };
    th.mid = function (x, W, H, r) {
      mid0(x, W, H, r);
      var k;
      // 玉入れのかご（高い柱）と、まわりの紅白の玉
      put(x, W, 590, 40, 901, function (c, q) { bpen(c, [[0, 352], [0, 210]], q, { a: 0.7, w: 1.4 }); var B = [[-16, 196], [16, 196], [11, 214], [-11, 214]]; c.fillStyle = 'rgba(252,250,244,0.6)'; c.beginPath(); B.forEach(function (p, j) { if (j) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); bhat(c, B, q, '#6a6a6a', 0.35, 2.2, 0.8, 0.7); bhat(c, B, q, '#6a6a6a', 0.35, 2.2, -0.8, 0.7); bpen(c, B, q, { a: 0.6, close: true });
        for (k = 0; k < 14; k++) { var bx = (q() - 0.5) * 70, by = 340 + q() * 10 - (k < 5 ? 0 : q() * 110); c.fillStyle = k % 2 ? 'rgba(216,64,44,0.85)' : 'rgba(252,252,250,0.95)'; c.beginPath(); c.arc(bx, by, 3.4, 0, 7); c.fill(); bpen(c, ring(bx, by, 3.4, 3.4, 6), q, { a: 0.45, n: 1, close: true }); } });
      // 大玉（休けい中）と、ライン引き
      put(x, W, 1000, 80, 905, function (c, q) { for (k = 0; k < 5; k++) { var cx = -64 + k * 32, cy = 350; c.fillStyle = ['rgba(216,64,44,0.8)', 'rgba(242,194,48,0.85)', 'rgba(47,88,184,0.8)', 'rgba(58,154,90,0.8)', 'rgba(252,252,246,0.95)'][k]; c.beginPath(); c.ellipse(cx, cy, 14, 13, 0, PI, 0); c.fill(); bpen(c, ring(cx, cy, 14, 13, 10, PI, 2 * PI), q, { a: 0.6 }); bpen(c, ring(cx, cy, 7, 6, 8, PI, 2 * PI), q, { a: 0.5, n: 1 }); } kid(c, -32, 337, 24, { pose: 'jump', cap: 'r', seed: 9 }); });
      put(x, W, 420, 40, 906, function (c, q) { var B = rc(-10, 340, 20, 9); c.fillStyle = 'rgba(232,226,210,0.95)'; c.fillRect(-10, 340, 20, 9); bpen(c, B, q, { a: 0.6, close: true }); bpen(c, [[10, 342], [26, 332]], q, { a: 0.6 }); bpen(c, ring(-6, 351, 3, 3, 6), q, { a: 0.6, n: 1 }); bpen(c, ring(6, 351, 3, 3, 6), q, { a: 0.6, n: 1 }); bpen(c, [[-12, 352], [-150, 354]], q, { c: '#ffffff', a: 0.95, w: 2.4, n: 1 }); });
      // コースの白線を、もう一本ずつ（白いチョーク）
      var P = []; for (k = -4; k <= W + 4; k += 40) P.push([k, 352 + Math.sin(k / W * 6.2832 + 0.7) * 5 - 2]); bpen(x, P, r, { c: '#ffffff', a: 0.7, w: 1.6, n: 1 });
      // 走っている子の体操服に色（紅白帽）
      [[120, 1], [300, 3], [520, 2], [610, 4], [880, 5], [1060, 3], [1210, 1]].forEach(function (a, i) { var f = [0, 0.12, 0.26, 0.42, 0.6, 0.8, 1], ly = function (kk) { var top = 352 + Math.sin(a[0] / W * 6.2832 + 0.7) * 5, bot = 470 + Math.sin(a[0] / W * 6.2832 * 2 + 1.9) * 6; return top + (bot - top) * f[kk]; }, y = (ly(a[1]) + ly(a[1] + 1)) / 2 + 2, s = 22 + (y - 352) * 0.17, hx = s * 0.22 * 0.9 + s * 0.04, hy = y - s * 0.9;
        put(x, W, a[0], 30, 910 + i, function (c, q) { c.fillStyle = i % 2 ? 'rgba(216,64,44,0.85)' : 'rgba(252,252,250,0.95)'; c.beginPath(); c.arc(hx, hy - s * 0.04, s * 0.11, PI, 0); c.fill(); bpen(c, ring(hx, hy - s * 0.04, s * 0.11, s * 0.1, 6, PI, 2 * PI), q, { a: 0.5, n: 1 }); }); });
    };
    th.near = function (x, W, H, r) {
      near0(x, W, H, r);
      var k;
      // 体育座りで見ている、クラスの子たち（手前。うしろ姿）
      [[40, 'r'], [78, 'w'], [116, 'r'], [470, 'w'], [508, 'r'], [546, 'w'], [584, 'r'], [1130, 'w'], [1168, 'r'], [1206, 'w'], [1244, 'r']].forEach(function (a, i) { put(x, W, a[0], 24, 950 + i, function (c, q) { var y = 546, B = [[-11, y - 30], [11, y - 30], [17, y - 6], [18, y + 6], [-18, y + 6], [-17, y - 6]]; c.fillStyle = 'rgba(252,250,242,0.97)'; c.beginPath(); B.forEach(function (p, j) { if (j) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); bhat(c, B, q, '#9aa0b8', 0.25, 3, -0.9, 0.8); bpen(c, B, q, { a: 0.6, close: true });
        bpen(c, [[-10, y - 26], [-16, y - 8], [-6, y - 2]], q, { a: 0.55 }); bpen(c, [[10, y - 26], [16, y - 8], [6, y - 2]], q, { a: 0.55 }); c.fillStyle = 'rgba(43,50,112,0.85)'; c.fillRect(-18, y - 2, 36, 8);
        c.fillStyle = 'rgba(46,42,48,0.9)'; c.beginPath(); c.arc(0, y - 40, 10, 0, 7); c.fill(); c.fillStyle = a[1] === 'r' ? 'rgba(216,64,44,0.92)' : 'rgba(252,252,250,0.98)'; c.beginPath(); c.arc(0, y - 42, 10.8, PI * 1.02, PI * 1.98); c.lineTo(10.8, y - 40); c.lineTo(-10.8, y - 40); c.fill(); bpen(c, ring(0, y - 42, 10.8, 10.8, 10, PI, 2 * PI), q, { a: 0.6 }); bpen(c, [[-11, y - 40], [11, y - 40]], q, { a: 0.5, n: 1 });
        if (i % 4 === 1) { bpen(c, [[10, y - 26], [20, y - 46], [18, y - 54]], q, { a: 0.65, w: 1.3 }); c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.arc(18, y - 56, 3, 0, 7); c.fill(); } }); });
      // ボールかご・コーン・タイヤ・なわとび・メガホン
      put(x, W, 230, 40, 970, function (c, q) { var B = [[-22, 500], [22, 500], [18, 530], [-18, 530]]; for (k = 0; k < 5; k++) { var bx = -14 + k * 7, by = 494 - (k % 2) * 6; c.fillStyle = ['rgba(232,101,58,0.9)', 'rgba(252,252,246,0.95)', 'rgba(242,194,48,0.9)'][k % 3]; c.beginPath(); c.arc(bx, by, 7, 0, 7); c.fill(); bpen(c, ring(bx, by, 7, 7, 8), q, { a: 0.5, n: 1, close: true }); } bhat(c, B, q, '#5a5a66', 0.5, 3, 0.9, 0.9); bhat(c, B, q, '#5a5a66', 0.5, 3, -0.9, 0.9); bpen(c, B, q, { a: 0.7, close: true }); });
      put(x, W, 760, 50, 975, function (c, q) { var Hc = ring(-14, 526, 13, 10, 10, PI, 2 * PI); c.fillStyle = 'rgba(216,64,44,0.85)'; c.beginPath(); Hc.forEach(function (p, j) { if (j) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); bpen(c, Hc, q, { a: 0.6 }); bpen(c, [[-30, 526], [4, 528]], q, { a: 0.6 }); bpen(c, [[-26, 528], [-10, 534], [6, 528]], q, { a: 0.4, n: 1, c: '#6a6a72' });
        var Sh = [[14, 530], [36, 528], [40, 534], [14, 536]]; c.fillStyle = 'rgba(252,252,248,0.95)'; c.beginPath(); Sh.forEach(function (p, j) { if (j) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); bpen(c, Sh, q, { a: 0.6, close: true }); bhat(c, [[30, 528], [36, 528], [40, 534], [30, 535]], q, '#2f58b8', 0.7, 1.4, 0.5, 1); });
      put(x, W, 1060, 30, 980, function (c, q) { var P = [], i; for (i = 0; i <= 30; i++) { var a = i * 0.6; P.push([Math.cos(a) * (8 + i * 0.2), 522 + Math.sin(a) * (4 + i * 0.1)]); } bpen(c, P, q, { c: '#2f58b8', a: 0.7, w: 1.1 }); bpen(c, rc(-16, 518, 5, 9), q, { c: RED, a: 0.8, close: true }); });
      put(x, W, 860, 30, 985, function (c, q) { var M2 = [[-12, 528], [10, 520], [10, 536], [-12, 532]]; c.fillStyle = 'rgba(242,242,236,0.95)'; c.beginPath(); M2.forEach(function (p, j) { if (j) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); bpen(c, M2, q, { a: 0.7, close: true }); c.fillStyle = 'rgba(216,64,44,0.9)'; c.beginPath(); c.arc(24, 532, 6, PI, 0); c.fill(); bpen(c, ring(24, 532, 6, 5, 8, PI, 2 * PI), q, { a: 0.6 }); });
    };
    th.behind = function (c, sim, clock, SX) { behindArt(c, sim, clock, SX); };
    if (th.props && th.props[1]) th.props[1] = { p: 1, h: [14, 18], w: 1.6, draw: function (c, r, h) { // 落とし物の紅白帽
      var cap = ring(0, -h * 0.05, h * 0.62, h * 0.55, 10, PI, 2 * PI); c.fillStyle = r() < 0.5 ? 'rgba(216,64,44,0.9)' : 'rgba(252,252,248,0.98)'; c.beginPath(); cap.forEach(function (p, j) { if (j) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); bpen(c, cap, r, { a: 0.7, w: 1 }); bpen(c, [[-h * 0.7, -h * 0.05], [h * 1.05, h * 0.02]], r, { a: 0.7, w: 1.1 }); bpen(c, [[-h * 0.5, 0], [0, h * 0.18], [h * 0.5, 0]], r, { a: 0.4, w: 0.7, n: 1 }); } };
    // 終わり: 夕日の色が、つめたく ぬけていく
    th.mood = function (sim) { var m = mood0(sim), t = sim.stageT(), qq = sm((t - QUIET) / 4); if (qq <= 0 || sim.stage.id !== '19') return m; return [[K.lerp(m[0][0], 0.9, qq), K.lerp(m[0][1], 0.94, qq), K.lerp(m[0][2], 1.05, qq)], K.lerp(m[1], 0.62, qq)]; };
  })();
})(typeof window !== 'undefined' ? window : globalThis);
