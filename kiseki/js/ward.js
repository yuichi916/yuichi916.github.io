// 1章の終わり（第5案）: 机は、病室のベッドの横の机だった。横から見た病室の一枚絵（夜）
//  K.Ward.paint()     部屋の絵（一度だけ。1920×1080、画面の 2 倍）。動かない物（ベッド・机・ミチの体・猫）はここで描く
//  K.Ward.draw(x, o)  毎コマ（部屋の座標のまま）: 壁の心電図の画面（遊びの画面と同じ方眼・赤い線・ハートの点）、机から垂れた紙の同じ線、
//                     ママ（o.eye 0..1 で目がうすく開く、o.reach 0..1 で胸の上の手を、すぐ横のミチの頭へのせる）、指先の赤い明かり、
//                     ミチの頭（机にふせて眠る後ろ姿。o.wake 0..1 で少し頭を上げ、まつげが上を向く）
//  o.line: 画面に流す線（0..1 の高さの列。プレイヤーが十二夜で描いた線）。o.beat: 鼓動の位置（1 で一拍）
// 置き方（2026-11-28 依頼主「胴と腕が長い・太い。人間らしい骨格に」）:
//   手前から、丸いすのミチ（後ろ姿。机の場面と同じ向き）→ ベッドの横の机 → ベッドのママ（頭は左）。
//   ミチの頭は、ママの胸のすぐ横。ママは、ひじを曲げたまま手をのせられる（腕をのばしきらない）
// 体の割合: ママ = 頭の高さ HM=92（二の腕 1.3 頭・前腕 1.1 頭。手前へ向く腕なので、絵の上では短く見える）
//           ミチ = 7 歳、頭の高さ HC=80。肩はば 1.4 頭はば・腰 1.1 頭はば。前かがみなので背中は短く見える
// 前の版: ward.js.bak-side2（ミチが遠く、ママの腕がのびきる）、ward.js.bak-side1、ward.js.bak-topdown
(function (root) {
  'use strict';
  var K = root.K, wc = K.wc, Wd = K.Ward = {};
  var W = 1920, H = 1080;
  Wd.W = W; Wd.H = H;
  // 置き場所（部屋の座標）
  var MON = [470, 150, 830, 390], SCR = [492, 172, 808, 368];
  var BED = [560, 1400], MAT = 662;                    // ベッドのはし・マットレスの上
  var DESK = [790, 1240, 672];                         // 机の左右と、天板の上（マットレスより少し低い）
  var PAP = [[1132, 689], [1222, 688], [1225, 856], [1135, 860]]; // 机の前に垂れた紙
  var LX = 1212;                                       // 机のランプ
  var HM = 92, HC = 80;
  var MHEAD = [668, 616];                              // ママの頭（上を向いた横顔）
  var MS0 = [744, 628], MS1 = [756, 622];              // ママの肩（ふだん / 手をのばす時、肩が少し上がる）
  var MX = 1010, SY = 790;                             // ミチの体のまん中・丸いすの座面
  var CHEAD = [MX + 2, 638];                           // ミチの頭（後ろ姿。両うでの上に、ほおをのせて）
  Wd.MON = MON; Wd.SCR = SCR; Wd.HEADM = MHEAD; Wd.MHEAD = CHEAD;
  var cv = null, mcv = null;
  function kit() { return K.Desk && K.Desk.kit; }
  function R(s) { return wc.rng(s); }
  function rect(k, x0, y0, x1, y1) { return k.rectP(x0, y0, x1, y1, 24); }
  function ellP(cx, cy, rx, ry, n, a) { var p = [], i, co = Math.cos(a || 0), si = Math.sin(a || 0); n = n || 24; for (i = 0; i < n; i++) { var t = i / n * 6.2832, px = rx * Math.cos(t), py = ry * Math.sin(t); p.push([cx + px * co - py * si, cy + px * si + py * co]); } return p; }
  function lerp(a, b, f) { return a + (b - a) * f; }
  function lp(a, b, f) { return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; }
  // 二つの骨の長さから、ひじの位置を決める（bend: +1 / -1 で曲がる向き）
  function joint(a, c, l1, l2, bend) { var dx = c[0] - a[0], dy = c[1] - a[1], d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01), an = Math.atan2(dy, dx), cs = K.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), b = Math.acos(cs) * (bend || 1); return [a[0] + Math.cos(an - b) * l1, a[1] + Math.sin(an - b) * l1]; }
  function fillPoly(x, P, col, ec, lw) { x.beginPath(); x.moveTo(P[0][0], P[0][1]); for (var i = 1; i < P.length; i++) x.lineTo(P[i][0], P[i][1]); x.closePath(); x.fillStyle = col; x.fill(); if (ec) { x.strokeStyle = ec; x.lineWidth = lw || 1.6; x.stroke(); } }
  function heartAt(x, cx, cy, s, col) { x.save(); x.translate(cx, cy); K.heart(x, s); x.fillStyle = col; x.fill(); x.restore(); }

  Wd.paint = function () {
    if (cv) return cv; var k = kit(); if (!k) return null;
    cv = wc.canvas(W, H); var x = cv.getContext('2d'), r = R(5151), i;
    // 壁（月の光の青い灰色）と床
    x.fillStyle = '#5a6476'; x.fillRect(0, 0, W, H);
    k.wf(x, rect(k, -40, -40, W + 40, 840), '#7d8aa0', { c2: '#66728a', a: 0.95, n: 7, v: 0.06, r: r });
    k.wf(x, rect(k, -40, 820, W + 40, H + 40), '#3c4250', { c2: '#30353f', a: 0.97, n: 6, v: 0.05, r: r });
    k.pl(x, [[-20, 822], [W + 20, 818]], false, 0.4, 5160, '#262a33', 2);
    // 窓（右。夜空・月・町のあかり）
    var WX = 1290; k.wf(x, rect(k, WX, 110, WX + 420, 530), '#d4d8de', { a: 0.97, n: 4, v: 0.03, base: 0.9, edge: 0.6, ec: '#6a7280', r: r });
    k.wf(x, rect(k, WX + 22, 132, WX + 398, 508), '#1c2444', { c2: '#2a3866', a: 0.98, n: 6, v: 0.05, base: 0.9, edge: 0.3, r: r });
    var mg = x.createRadialGradient(WX + 290, 230, 10, WX + 290, 230, 150); mg.addColorStop(0, 'rgba(255,248,220,0.55)'); mg.addColorStop(1, 'rgba(255,248,220,0)'); x.fillStyle = mg; x.fillRect(WX + 22, 132, 376, 376);
    k.wf(x, ellP(WX + 290, 230, 42, 42), '#fbf3d8', { a: 0.98, n: 4, v: 0.02, base: 0.95, edge: 0.3, ec: '#c8bc90', r: r });
    for (i = 0; i < 13; i++) { x.fillStyle = 'rgba(16,20,40,0.85)'; var bw = 20 + r() * 46, bh = 30 + r() * 70; x.fillRect(WX + 22 + i * 29 + r() * 8, 508 - bh, bw, bh); }
    for (i = 0; i < 56; i++) { x.fillStyle = r() < 0.6 ? 'rgba(255,210,140,0.8)' : 'rgba(200,220,255,0.7)'; x.fillRect(WX + 30 + r() * 360, 432 + r() * 72, 3 + r() * 3, 3 + r() * 2); }
    k.wf(x, rect(k, WX + 204, 132, WX + 216, 508), '#c4c8d0', { a: 0.97, n: 3, v: 0.02, base: 0.9, edge: 0.5, r: r });
    // カーテン（右のはし。病室の、うすい緑のしきり）
    k.wf(x, rect(k, 1756, 30, W + 30, 960), '#a9c4b4', { c2: '#8eae9c', a: 0.96, n: 7, v: 0.05, base: 0.85, edge: 0.5, ec: '#5a7a68', r: r });
    for (i = 0; i < 6; i++) k.pl(x, [[1772 + i * 24, 40], [1768 + i * 24 + (r() - 0.5) * 8, 500], [1774 + i * 24, 950]], false, 0.4, 5170 + i, '#5a7a68', 1.6);
    k.pl(x, [[1730, 28], [W + 20, 28]], false, 0.7, 5180, '#9aa4ae', 4);
    // 点滴の柱（ベッドの頭のうしろ）と袋、細い管
    var IV = 520; k.wf(x, rect(k, IV - 6, 150, IV + 6, 948), '#b8c0c8', { a: 0.97, n: 3, v: 0.02, base: 0.9, edge: 0.6, ec: '#5c6670', r: r });
    k.wf(x, k.chaikin([[IV - 34, 170], [IV + 34, 170], [IV + 40, 290], [IV, 304], [IV - 40, 290]], 2, true), '#e6f0f2', { a: 0.85, n: 4, v: 0.03, base: 0.9, edge: 0.4, ec: '#8aa0a8', r: r });
    k.wf(x, k.chaikin([[IV - 46, 948], [IV + 46, 948], [IV + 40, 968], [IV - 40, 968]], 1, true), '#8a929a', { a: 0.95, n: 3, v: 0.02, r: r });
    k.pl(x, [[IV, 304], [IV + 8, 420], [IV + 40, 540], [596, 612]], false, 0.55, 5185, '#c8d4da', 1.6);
    // 壁の心電図の画面（枠だけ。中身は毎コマ）と、取りつけの腕
    k.wf(x, rect(k, 638, MON[3], 662, 452), '#9aa4ae', { a: 0.95, n: 3, v: 0.02, r: r });
    k.shadow(x, rect(k, MON[0], MON[1], MON[2], MON[3]), 0.4, 5190, 10, 12);
    k.wf(x, rect(k, MON[0], MON[1], MON[2], MON[3]), '#d8dce2', { c2: '#bcc2ca', a: 0.99, n: 5, v: 0.03, base: 0.9, edge: 0.6, ec: '#4a525c', r: r }); k.pl(x, rect(k, MON[0], MON[1], MON[2], MON[3]), true, 0.6, 5191, '#2e343c', 2.2);
    // ベッド（頭は左）: 頭板・足板、脚と車、わく、マットレス、まくら
    [BED[0] + 40, BED[1] - 40].forEach(function (lx) { k.wf(x, rect(k, lx - 8, 736, lx + 8, 946), '#a0a8b0', { a: 0.97, n: 3, v: 0.02, r: r }); k.wf(x, ellP(lx, 954, 20, 14), '#3a3f46', { a: 0.97, n: 3, v: 0.02, r: r }); });
    k.wf(x, rect(k, BED[0] - 4, 560, BED[0] + 14, 738), '#b8c0c8', { a: 0.97, n: 3, v: 0.02, base: 0.9, edge: 0.6, ec: '#5c6670', r: r });
    k.wf(x, rect(k, BED[1] - 14, 604, BED[1] + 4, 738), '#b8c0c8', { a: 0.97, n: 3, v: 0.02, base: 0.9, edge: 0.6, ec: '#5c6670', r: r });
    k.shadow(x, rect(k, BED[0], 700, BED[1], 738), 0.4, 5200, 6, 14);
    k.wf(x, rect(k, BED[0], 704, BED[1], 736), '#b8c0c8', { a: 0.98, n: 4, v: 0.02, base: 0.9, edge: 0.6, ec: '#5c6670', r: r });
    k.wf(x, k.chaikin([[BED[0] + 8, MAT], [BED[1] - 10, MAT - 2], [BED[1] - 6, 706], [BED[0] + 6, 708]], 1, true), '#eef0f2', { c2: '#d8dce2', a: 0.98, n: 5, v: 0.03, base: 0.9, edge: 0.45, ec: '#8c98a4', r: r });
    k.wf(x, k.chaikin([[586, 630], [606, 604], [728, 602], [752, 630], [738, 664], [594, 666]], 2, true), '#f6f7f4', { a: 0.98, n: 5, v: 0.03, base: 0.92, edge: 0.4, ec: '#9aa4ae', r: r });
    // 毛布（首の下から足まで。胸・おなか・腰・ひざ・足先の山。足先は x 1300 ほど = 頭から 7 頭）と、えりもとの白いシーツの折り返し
    var blk = k.chaikin([[712, 664], [716, 630], [744, 620], [800, 622], [870, 630], [940, 634], [1010, 628], [1070, 636], [1140, 630], [1200, 632], [1256, 624], [1296, 612], [1326, 626], [1338, 668], [1334, 712], [712, 712]], 2, true);
    k.wf(x, blk, '#9fbad3', { c2: '#7f9fbe', a: 0.97, n: 8, v: 0.05, base: 0.85, edge: 0.5, ec: '#4e6a88', r: r });
    for (i = 0; i < 5; i++) k.pl(x, [[830 + i * 100, 642 - (i % 2) * 4], [872 + i * 100, 690]], false, 0.3, 5210 + i, '#4e6a88', 1.5);
    k.wf(x, k.chaikin([[708, 666], [712, 628], [740, 616], [806, 618], [810, 640], [752, 642], [730, 666]], 2, true), '#f2f4f2', { a: 0.98, n: 4, v: 0.03, base: 0.92, edge: 0.45, ec: '#9aa4ae', r: r });
    // 足のほうの柵
    k.wf(x, rect(k, 1214, 608, 1378, 616), '#c4ccd4', { a: 0.95, n: 3, v: 0.02, base: 0.9, edge: 0.6, ec: '#5c6670', r: r }); [1228, 1300, 1370].forEach(function (lx) { k.wf(x, rect(k, lx - 5, 608, lx + 5, 702), '#b8c0c8', { a: 0.95, n: 3, v: 0.02, r: r }); });
    // ベッドの横の机（手前）。天板は少し上から見える
    var D0 = DESK[0], D1 = DESK[1], DT = DESK[2];
    k.wf(x, rect(k, D0 + 20, DT + 40, D1 - 20, 940), '#141820', { a: 0.4, base: 0, edge: 0, n: 3, v: 0.05, r: r });
    [D0 + 8, D1 - 22].forEach(function (lx) { k.wf(x, rect(k, lx, DT + 38, lx + 14, 950), '#6a4a2e', { a: 0.98, n: 3, v: 0.02, base: 0.9, edge: 0.4, ec: '#3a2414', r: r }); });
    k.shadow(x, rect(k, D0, DT, D1, DT + 40), 0.4, 5230, 4, 10);
    k.wf(x, rect(k, D0 + 6, DT + 18, D1 - 6, DT + 40), '#7a5230', { a: 0.99, n: 4, v: 0.03, base: 0.88, edge: 0.5, ec: '#3a2414', r: r });
    k.wf(x, rect(k, D0, DT, D1, DT + 10), '#b07a48', { c2: '#9a683a', a: 0.99, n: 5, v: 0.03, base: 0.9, edge: 0.45, ec: '#4a2e14', r: r });
    k.wf(x, rect(k, D0, DT + 10, D1, DT + 19), '#80562e', { a: 0.99, n: 3, v: 0.02, base: 0.9, edge: 0.45, ec: '#3a2414', r: r });
    // 机の左はしにかけた、赤い襟巻き
    // （平たい編み物: たての編み目と、すその房）
    var SC = [[D0 - 4, DT - 2], [D0 + 40, DT - 3], [D0 + 42, DT + 50], [D0 + 38, DT + 116], [D0 - 2, DT + 118], [D0 - 6, DT + 54]];
    k.wf(x, SC, '#d8402c', { c2: '#c23424', a: 0.98, n: 5, v: 0.03, base: 0.9, edge: 0.55, ec: '#7a1a10', r: r });
    for (i = 1; i < 8; i++) k.pl(x, [[D0 - 4 + i * 5.6, DT], [D0 - 4 + i * 5.6 + 0.6, DT + 116]], false, 0.4, 5236 + i, '#9a2416', 1.1);
    for (i = 0; i < 5; i++) k.pl(x, [[D0 - 4, DT + 24 + i * 20], [D0 + 41, DT + 23 + i * 20]], false, 0.25, 5250 + i, '#f08a70', 1);
    for (i = 0; i < 9; i++) k.pl(x, [[D0 - 1 + i * 4.6, DT + 117], [D0 - 2 + i * 4.6 + (i % 2) * 1.5, DT + 134]], false, 0.75, 5240 + i, '#b02c1c', 1.6);
    // 机の前に垂れた紙（心電図の目もり。赤い線は毎コマ）。天板の上から、ふちを回って垂れる
    k.wf(x, k.chaikin([[PAP[0][0], DT + 2], [PAP[1][0], DT + 1], [PAP[1][0] + 4, DT + 18], [PAP[0][0] + 2, DT + 19]], 1, true), '#f6e2dc', { a: 0.98, n: 3, v: 0.02, base: 0.92, edge: 0.4, ec: '#b89a94', r: r });
    k.wf(x, k.dens(PAP, 16), '#f6e4de', { a: 0.98, n: 4, v: 0.02, base: 0.92, edge: 0.45, ec: '#a8847c', r: r });
    x.save(); x.beginPath(); x.moveTo(PAP[0][0], PAP[0][1]); PAP.forEach(function (q) { x.lineTo(q[0], q[1]); }); x.closePath(); x.clip();
    var px0 = PAP[0][0], py0 = PAP[0][1], pw = PAP[1][0] - px0 + 6, ph = PAP[3][1] - py0 + 4;
    x.strokeStyle = 'rgba(214,110,100,0.32)'; x.lineWidth = 1; for (i = 0; i * 6.5 <= pw; i++) { x.beginPath(); x.moveTo(px0 + i * 6.5, py0 - 3); x.lineTo(px0 + 3 + i * 6.5, py0 + ph); x.stroke(); } for (i = 0; i * 6.5 <= ph; i++) { x.beginPath(); x.moveTo(px0 - 6, py0 + 3 + i * 6.5); x.lineTo(px0 + pw + 4, py0 + 2 + i * 6.5); x.stroke(); }
    x.strokeStyle = 'rgba(200,90,80,0.45)'; x.lineWidth = 1.4; for (i = 0; i * 32.5 <= pw; i++) { x.beginPath(); x.moveTo(px0 + i * 32.5, py0 - 3); x.lineTo(px0 + 3 + i * 32.5, py0 + ph); x.stroke(); } x.restore();
    // 机のランプ（右のはし）
    k.wf(x, ellP(LX, DT + 2, 24, 6), '#4a5a50', { a: 0.97, n: 3, v: 0.02, r: r }); k.wf(x, rect(k, LX - 4, DT - 70, LX + 4, DT), '#6a7a70', { a: 0.97, n: 3, v: 0.02, r: r });
    k.wf(x, k.chaikin([[LX - 30, DT - 92], [LX + 30, DT - 92], [LX + 44, DT - 62], [LX - 44, DT - 62]], 2, true), '#4a7a5a', { a: 0.97, n: 4, v: 0.03, base: 0.88, edge: 0.5, ec: '#1e3a28', r: r });
    // ぬいぐるみの猫「がりれお」（机の上に香箱すわり。体はほっそり、頭は大きめ）
    paintCat(x, k, r);
    k.paperGrain(x, [0, 0, W, H], 0.4);
    // ミチの体（後ろ姿）は、別の絵に描いておく
    mcv = wc.canvas(W, H); paintMichi(mcv.getContext('2d'), k, R(5301));
    return cv;
  };
  function paintCat(x, k, r) {
    var cx = 1134, cy = DESK[2] - 12;
    k.wf(x, ellP(cx, cy, 25, 11), '#e8954a', { c2: '#d6803a', a: 0.98, n: 4, v: 0.03, base: 0.9, edge: 0.5, ec: '#8a4a1e', r: r });
    k.wf(x, ellP(cx + 26, cy - 9, 13, 12), '#e8954a', { a: 0.98, n: 4, v: 0.03, base: 0.9, edge: 0.5, ec: '#8a4a1e', r: r });
    k.wf(x, [[cx + 17, cy - 17], [cx + 20, cy - 29], [cx + 26, cy - 19]], '#d6853e', { a: 0.98, n: 3, v: 0.02, base: 0.9, edge: 0.5, ec: '#8a4a1e', r: r });
    k.wf(x, [[cx + 28, cy - 19], [cx + 33, cy - 29], [cx + 37, cy - 16]], '#d6853e', { a: 0.98, n: 3, v: 0.02, base: 0.9, edge: 0.5, ec: '#8a4a1e', r: r });
    x.save(); x.strokeStyle = '#c06a28'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx - 22, cy + 4); x.quadraticCurveTo(cx - 36, cy - 2, cx - 30, cy - 14); x.stroke();
    x.strokeStyle = 'rgba(122,58,20,0.7)'; x.lineWidth = 1; x.setLineDash([3, 3]); x.beginPath(); x.ellipse(cx, cy, 20, 7, 0, 3.4, 6.1); x.stroke(); x.setLineDash([]);
    x.strokeStyle = '#2a1c18'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(cx + 28, cy - 9); x.quadraticCurveTo(cx + 31, cy - 7, cx + 34, cy - 9); x.stroke();
    x.fillStyle = '#fbf6ea'; x.fillRect(cx - 6, cy + 2, 16, 7); x.restore();
  }
  // ミチの体（後ろ姿。丸いすにすわり、机にふせている）。7 歳・頭の高さ HC=80
  //   肩はば 96（頭はば 72 の 1.35 倍）・腰 80・すそ 108。前かがみなので、背中は 116 に見える
  //   うでは、机の上でたたむ: ひじは横へ張り出し（肩より少し外）、前腕は頭の下で重なる（ほとんど頭にかくれる）
  //   足: もも は前へのびて見えない。すねは座面の下にさがり、くつはゆかにとどかない
  function paintMichi(x, k, r) {
    var CO = '#31508f', CO2 = '#284684', INK = '#141c3c', LEG = '#4a4457', DT = DESK[2];
    function cloth(pts) { k.wf(x, pts, CO, { c2: CO2, a: 0.98, n: 5, v: 0.03, base: 0.86, edge: 0.55, ec: INK, r: r }); }
    // 丸いすの奥の脚 → すね・くつ → 座面と手前の脚
    k.wf(x, rect(k, MX - 4, SY + 10, MX + 4, 946), '#4a525c', { a: 0.95, n: 3, v: 0.02, r: r });
    [-1, 1].forEach(function (sd) { var pts = k.sleevePoly([[MX + sd * 19, SY + 6], [MX + sd * 20, SY + 44], [MX + sd * 22, SY + 78]], [25, 22, 19]).poly; k.wf(x, pts, LEG, { a: 0.98, n: 3, v: 0.03, base: 0.9, edge: 0.5, ec: '#262234', r: r });
      k.wf(x, k.chaikin([[MX + sd * 22 - 14, SY + 78], [MX + sd * 22 + 14, SY + 78], [MX + sd * 22 + 15, SY + 90], [MX + sd * 22, SY + 95], [MX + sd * 22 - 15, SY + 90]], 1, true), '#6b4434', { a: 0.98, n: 3, v: 0.02, base: 0.9, edge: 0.5, ec: '#3a2018', r: r });
      k.wf(x, rect(k, MX + sd * 22 - 11, SY + 72, MX + sd * 22 + 11, SY + 79), '#e8e4dc', { a: 0.95, n: 2, v: 0.02, r: r }); });
    [-1, 1].forEach(function (sd) { k.wf(x, k.sleevePoly([[MX + sd * 48, SY + 8], [MX + sd * 62, 950]], [8, 7]).poly, '#7a828c', { a: 0.97, n: 3, v: 0.02, base: 0.9, edge: 0.5, ec: '#3a4048', r: r }); });
    k.wf(x, rect(k, MX - 64, SY, MX + 64, SY + 11), '#3e4450', { a: 0.98, n: 3, v: 0.02, r: r });
    k.wf(x, ellP(MX, SY, 64, 9), '#5a6270', { a: 0.98, n: 4, v: 0.02, base: 0.9, edge: 0.5, ec: '#2e343c', r: r });
    // 机の上でたたんだ前腕（頭の下。いちばん奥）
    cloth(k.sleevePoly([[MX - 62, DT - 8], [MX - 30, DT - 11], [MX, DT - 12], [MX + 30, DT - 11], [MX + 62, DT - 8]], [24, 25, 25, 25, 24]).poly);
    // 二の腕: 肩から、横へ張り出したひじへ（後ろから見ると短い）
    [-1, 1].forEach(function (sd) { cloth(k.sleevePoly([[MX + sd * 36, DT + 24], [MX + sd * 52, DT + 12], [MX + sd * 62, DT - 2]], [34, 31, 28]).poly); });
    // 背中（藍の半纏）: なで肩、腰でしまり、すそは座面に広がる
    var back = k.chaikin([[MX - 54, SY + 12], [MX - 48, SY - 14], [MX - 40, SY - 40], [MX - 42, SY - 64], [MX - 48, SY - 88], [MX - 46, SY - 104], [MX - 30, SY - 113], [MX, SY - 116], [MX + 30, SY - 113], [MX + 46, SY - 104], [MX + 48, SY - 88], [MX + 42, SY - 64], [MX + 40, SY - 40], [MX + 48, SY - 14], [MX + 54, SY + 12]], 2, true);
    k.shadow(x, back, 0.3, 5310, -6, 8);
    k.wf(x, back, CO, { c2: CO2, a: 0.98, n: 8, v: 0.04, base: 0.84, edge: 0.55, ec: INK, r: r });
    x.save(); x.beginPath(); x.moveTo(back[0][0], back[0][1]); back.forEach(function (q) { x.lineTo(q[0], q[1]); }); x.closePath(); x.clip();
    k.wf(x, [[MX + 14, SY - 118], [MX + 60, SY - 118], [MX + 60, SY + 14], [MX + 18, SY + 14]], '#20366b', { a: 0.4, n: 4, v: 0.06, base: 0, edge: 0, r: r });
    k.pl(x, [[MX - 2, SY - 104], [MX + 2, SY - 60], [MX - 1, SY + 10]], false, 0.4, 5311, '#0c1434', 1.6);
    [[-22, -88], [20, -92], [-26, -58], [24, -56], [-30, -20], [26, -16], [-4, -74], [2, -30]].forEach(function (q, j) { k.crossW(x, MX + q[0], SY + q[1], 4, 0.72, 5320 + j); });
    x.restore();
    // 帯（腰）と、えり（首のうしろ）
    k.pl(x, [[MX - 40, SY - 40], [MX, SY - 37], [MX + 40, SY - 40]], false, 0.5, 5330, '#0c1434', 2.2);
    k.wf(x, k.sleevePoly([[MX - 30, SY - 106], [MX, SY - 114], [MX + 30, SY - 106]], [11, 12, 11]).poly, '#20366b', { a: 0.98, n: 3, v: 0.02, base: 0.9, edge: 0.4, ec: INK, r: r });
    k.pl(x, [[MX - 24, SY - 110], [MX, SY - 117], [MX + 24, SY - 110]], false, 0.5, 5331, '#e9d9b6', 1.4);
    // 机の上の、手からはなれたクレヨン（右のひじの先）
    k.wf(x, k.sleevePoly([[MX + 78, DT - 4], [MX + 104, DT - 7]], [7, 6]).poly, '#2f77c9', { a: 0.98, n: 3, v: 0.02, base: 0.9, edge: 0.5, ec: '#14305a', r: r });
  }
  // ミチの頭（毎コマ）: おかっぱの後ろ姿。左へかしげ、左のほおが少しだけ見える（まつげの先も）
  function drawMichiHead(x, o) {
    var wk = o.wake || 0, hx = CHEAD[0] - 1 * wk, hy = CHEAD[1] - 3 * wk, rot = -0.22 + 0.08 * wk, s = HC / 80;
    // うなじ（えりから頭へ。首でつながる）
    x.fillStyle = '#e8c4a6'; x.beginPath(); x.moveTo(hx - 13, hy + 22); x.lineTo(hx + 13, hy + 22); x.lineTo(MX + 13, SY - 112); x.lineTo(MX - 13, SY - 112); x.closePath(); x.fill();
    x.save(); x.translate(hx, hy); x.rotate(rot); x.scale(s, s);
    // 左のほお（髪の外へ、少しだけ）
    x.fillStyle = '#f7dcc0'; x.beginPath(); x.moveTo(-31, 6); x.quadraticCurveTo(-38, 14, -36, 24); x.quadraticCurveTo(-33, 31, -27, 32); x.lineTo(-26, 8); x.closePath(); x.fill(); x.strokeStyle = 'rgba(176,112,90,0.7)'; x.lineWidth = 1.2; x.stroke();
    // 髪（おかっぱ。後ろから見た丸い頭と、切りそろえたすそ）
    x.fillStyle = '#2a2031'; x.beginPath(); x.moveTo(-34, 28); x.quadraticCurveTo(-42, -14, -16, -36); x.quadraticCurveTo(4, -46, 22, -36); x.quadraticCurveTo(42, -18, 36, 28); x.lineTo(30, 30); x.lineTo(20, 27); x.lineTo(8, 30); x.lineTo(-4, 27); x.lineTo(-16, 30); x.lineTo(-26, 27); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(122,108,150,0.5)'; x.lineWidth = 2; x.beginPath(); x.moveTo(-20, -28); x.quadraticCurveTo(0, -38, 20, -28); x.stroke();
    x.strokeStyle = 'rgba(14,9,20,0.6)'; x.lineWidth = 1.1; for (var i = 0; i < 6; i++) { x.beginPath(); x.moveTo(-14 + i * 6, -34); x.quadraticCurveTo(-20 + i * 8, 0, -26 + i * 10, 26); x.stroke(); }
    x.restore();
  }
  // ママ: 頭の高さ HM=92。二の腕 1.3 頭（120）・前腕 1.1 頭（100）・手 0.63 頭（58）。太さは 二の腕 28・ひじ 24・手首 17
  //   ふだんの手は、ミチのひじの上（手前へ向く腕なので、絵の上では 3/4 ほどに短く見える）。のばすと、ミチの頭の左上へ
  function drawMamaHead(x, k, o) {
    // 右を向いて立った横顔（頭の高さ 92: てっぺん y=-46、あご y=+36）を描いて、-90 度まわす。
    //   まわすと: 鼻は上、頭のてっぺんは左、あごは右（体のほう）、後ろ頭は下（まくら）
    var e = o.eye || 0, i;
    x.save(); x.translate(MHEAD[0], MHEAD[1]); x.rotate(-Math.PI / 2);
    // 髪（後ろ頭と、まくらに広がる分）
    fillPoly(x, k.chaikin([[2, -47], [-24, -42], [-42, -24], [-48, 2], [-58, 26], [-50, 46], [-30, 44], [-22, 36], [-12, 22], [-6, 8], [2, -4], [10, -20], [16, -36]], 2, true), '#2a2031');
    for (i = 0; i < 4; i++) { x.strokeStyle = 'rgba(80,66,96,0.7)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-2 - i * 8, -40 + i * 4); x.quadraticCurveTo(-30 - i * 6, -14 + i * 6, -40 - i * 4, 30 + i * 3); x.stroke(); }
    // 首（あごの下から体へ。体の向きは、まわしたあとで右）
    fillPoly(x, [[-12, 30], [14, 34], [12, 46], [-14, 44]], '#e6c4b0');
    // 顔（髪の生えぎわから前。ひたい → まゆ → 目のくぼみ → 鼻 → くちびる → あご → あごの下 → 耳の前）
    var face = k.chaikin([[10, -36], [24, -30], [30, -16], [27, -7], [30, -2], [41, 7], [33, 11], [34, 15], [31, 18], [33, 21], [30, 29], [22, 37], [6, 38], [-6, 30], [-8, 14], [-4, -4], [4, -24]], 1, true);
    fillPoly(x, face, '#efd4c2', '#a8786a', 1.4);
    // 耳（髪の生えぎわの前、目と鼻の高さ）
    fillPoly(x, k.chaikin([[-10, -2], [-4, -6], [0, 2], [-2, 12], [-8, 14], [-12, 6]], 1, true), '#e8c4b0', '#a8786a', 1.2);
    x.strokeStyle = 'rgba(168,120,106,0.8)'; x.lineWidth = 1; x.beginPath(); x.arc(-6, 4, 3.4, -1.2, 1.6); x.stroke();
    // まゆ・目（横から: 閉じたまぶたの線と、下へ向くまつげ → うすく開くと、前の方に黒目）・口
    // まゆ: まゆの骨にそって、前から後ろへ短く
    x.strokeStyle = '#4a3428'; x.lineWidth = 1.5; x.lineCap = 'round'; x.beginPath(); x.moveTo(28, -13); x.quadraticCurveTo(23, -15, 18, -13); x.stroke();
    // 目（横から見ると小さい）: 閉じたまぶたは、目がしらから目じりへの短いカーブ。まつげは前下へ
    x.strokeStyle = '#3a2420'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(27, -6); x.quadraticCurveTo(24, -4 - 2.5 * e, 20, -5); x.stroke();
    if (e > 0.25) { x.fillStyle = '#2a1c18'; x.beginPath(); x.ellipse(25.5, -5 + 0.8 * e, 1.3, 1.4 * e, 0, 0, 7); x.fill(); x.lineWidth = 1.1; x.beginPath(); x.moveTo(27, -5); x.quadraticCurveTo(24, -3, 21, -4); x.stroke(); }
    else { x.lineWidth = 1; x.beginPath(); x.moveTo(26, -5); x.lineTo(28, -2.5); x.moveTo(23.5, -4.4); x.lineTo(25, -1.8); x.stroke(); }
    x.strokeStyle = '#a8584a'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(26, 18.5); x.lineTo(31.5, 18.5); x.stroke();
    x.fillStyle = 'rgba(232,150,140,0.3)'; x.beginPath(); x.ellipse(16, 10, 6, 4, 0, 0, 7); x.fill();
    x.restore();
  }
  function mamaArm(o) {
    var rc = K.smooth ? K.smooth(o.reach || 0) : (o.reach || 0);
    var sh = lp(MS0, MS1, rc), rest = [906, 642], tgt = [CHEAD[0] - 50, CHEAD[1] - 34], wrist = lp(rest, tgt, rc);
    var l1 = lerp(92, 118, rc), l2 = lerp(78, 100, rc), elb = joint(sh, wrist, l1, l2, -1), an = lerp(0.2, 0.55, rc);
    return { sh: sh, elb: elb, wrist: wrist, an: an };
  }
  function drawMamaArm(x, k, A) {
    // 机の天板より下は、机のかげ（ママの腕は机の奥）
    x.save(); x.beginPath(); x.rect(0, 0, W, DESK[2]); x.rect(0, DESK[2], DESK[0], H); x.rect(DESK[1], DESK[2], W - DESK[1], H); x.clip();
    tubeP(x, k, [A.sh, A.elb, A.wrist], [30, 25, 18], '#efd4c2', '#a8786a');
    // ひじのしわ（曲がる所が分かるように）
    var ea = Math.atan2(A.wrist[1] - A.elb[1], A.wrist[0] - A.elb[0]); x.strokeStyle = 'rgba(168,120,106,0.75)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(A.elb[0] - Math.sin(ea) * 3 + Math.cos(ea) * 2, A.elb[1] + Math.cos(ea) * 3 + Math.sin(ea) * 2); x.lineTo(A.elb[0] - Math.sin(ea) * 11, A.elb[1] + Math.cos(ea) * 11); x.stroke();
    // 寝まきの半そで（ふくらんだ袖口）
    tubeP(x, k, [A.sh, lp(A.sh, A.elb, 0.22), lp(A.sh, A.elb, 0.4)], [36, 36, 31], '#c9d7e6', '#6a7e98');
    // 手（横から: 手の甲・指・親指）。指先にクリップ
    x.save(); x.translate(A.wrist[0], A.wrist[1]); x.rotate(A.an);
    fillPoly(x, k.chaikin([[-2, -8], [18, -9], [34, -8], [46, -5], [55, -1], [56, 3], [48, 6], [32, 7], [16, 8], [2, 8]], 1, true), '#f2d8c6', '#a8786a', 1.3);
    fillPoly(x, k.chaikin([[12, 4], [24, 9], [32, 11], [34, 8], [22, 2]], 1, true), '#ecd0bc', '#a8786a', 1.1);
    x.strokeStyle = 'rgba(168,120,106,0.8)'; x.lineWidth = 1; x.beginPath(); x.moveTo(34, -2); x.lineTo(52, 0); x.moveTo(30, 2); x.lineTo(46, 4); x.stroke();
    fillPoly(x, k.chaikin([[44, -8], [58, -8], [60, 5], [44, 6]], 1, true), '#c8ccd0', '#5c6670', 1.2);
    x.restore(); x.restore();
    return [A.wrist[0] + Math.cos(A.an) * 52, A.wrist[1] + Math.sin(A.an) * 52 - 1];
  }
  function tubeP(x, k, pts, ws, col, ec) { fillPoly(x, k.sleevePoly(pts, ws).poly, col, ec, 1.4); }
  // 毎コマ
  Wd.draw = function (x, o) {
    var k = kit(), beat = o.beat || 0, pulse = Math.exp(-((beat % 1 + 1) % 1) * 7), i;
    // 壁の画面: 遊びの画面と同じ方眼、赤い線（プレイヤーの線）が右から流れて、ハートの点が脈打つ
    var sx0 = SCR[0], sy0 = SCR[1], sw = SCR[2] - SCR[0], sh = SCR[3] - SCR[1], nowX = sx0 + sw * 0.72;
    x.save(); x.beginPath(); x.rect(sx0, sy0, sw, sh); x.clip(); x.fillStyle = '#f3e6df'; x.fillRect(sx0, sy0, sw, sh);
    x.strokeStyle = 'rgba(214,110,100,0.32)'; x.lineWidth = 1; for (i = 0; i <= 40; i++) { x.beginPath(); x.moveTo(sx0 + i * 8, sy0); x.lineTo(sx0 + i * 8, sy0 + sh); x.stroke(); } for (i = 0; i <= 26; i++) { x.beginPath(); x.moveTo(sx0, sy0 + i * 8); x.lineTo(sx0 + sw, sy0 + i * 8); x.stroke(); }
    x.strokeStyle = 'rgba(200,90,80,0.5)'; x.lineWidth = 1.4; for (i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(sx0 + i * 40, sy0); x.lineTo(sx0 + i * 40, sy0 + sh); x.stroke(); }
    var L = o.line || [], n = L.length, sp = 0.55 * (o.t || 0) + n * 0.18 / 60, span = 150, dyN = sy0 + sh / 2;
    if (n > 1) { x.strokeStyle = '#c8341f'; x.lineWidth = 3; x.lineJoin = 'round'; x.beginPath();
      for (i = 0; i <= span; i++) { var u = i / span, px = sx0 + (nowX - sx0) * u, fi = ((sp * 60 + i) % n + n) % n, v = L[Math.floor(fi)], py = sy0 + 14 + (sh - 28) * v; if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.stroke();
      dyN = sy0 + 14 + (sh - 28) * L[Math.floor(((sp * 60 + span) % n + n) % n)];
      var g = x.createRadialGradient(nowX, dyN, 2, nowX, dyN, 30 + 14 * pulse); g.addColorStop(0, 'rgba(255,90,60,' + (0.5 + 0.4 * pulse) + ')'); g.addColorStop(1, 'rgba(255,90,60,0)'); x.fillStyle = g; x.fillRect(nowX - 50, dyN - 50, 100, 100);
      heartAt(x, nowX, dyN, 9 + 3 * pulse, '#d8402c'); }
    x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(sx0, sy0, sw, sh * 0.4); x.restore();
    var mcx = (MON[0] + MON[2]) / 2, mcy = (MON[1] + MON[3]) / 2, gl = x.createRadialGradient(mcx, mcy, 40, mcx, mcy, 340); gl.addColorStop(0, 'rgba(255,220,210,0.18)'); gl.addColorStop(1, 'rgba(255,220,210,0)'); x.fillStyle = gl; x.fillRect(mcx - 340, mcy - 340, 680, 760);
    // 机から垂れた紙の赤い線（画面と同じ形）
    if (n > 1) { x.save(); x.strokeStyle = '#c8341f'; x.lineWidth = 2.4; x.lineJoin = 'round'; x.beginPath(); var off = Math.floor(n * 0.18); for (i = 0; i <= 60; i++) { var u2 = i / 60, qx = PAP[0][0] + 6 + (PAP[1][0] - PAP[0][0] - 10) * u2, qv = L[(off + Math.floor(u2 * 150)) % n], qy = 716 + 136 * qv; if (i) x.lineTo(qx, qy); else x.moveTo(qx, qy); } x.stroke(); x.restore(); }
    // 机のランプ
    var lg = x.createRadialGradient(1170, 640, 6, 1170, 640, 280); lg.addColorStop(0, 'rgba(255,214,150,0.5)'); lg.addColorStop(1, 'rgba(255,214,150,0)'); x.fillStyle = lg; x.fillRect(890, 360, 560, 560);
    if (!k) return;
    // ママの頭 → ミチの体・頭 → ママの腕（手は、ミチのひじの上 → 頭の上）
    drawMamaHead(x, k, o);
    if (mcv) x.drawImage(mcv, 0, 0);
    drawMichiHead(x, o);
    var tip = drawMamaArm(x, k, mamaArm(o));
    // クリップから画面へ、細い線（手が動けば、線もついていく）
    x.save(); x.strokeStyle = 'rgba(122,132,142,0.75)'; x.lineWidth = 2; x.beginPath(); x.moveTo(tip[0], tip[1]); x.bezierCurveTo(tip[0] + 10, tip[1] - 90, 700, 520, 652, 452); x.stroke(); x.restore();
    // 指先の赤い明かり（画面の点と同じ鼓動）
    var cg = x.createRadialGradient(tip[0], tip[1], 1, tip[0], tip[1], 32 + 22 * pulse); cg.addColorStop(0, 'rgba(255,70,50,' + (0.7 * (0.5 + 0.5 * pulse)) + ')'); cg.addColorStop(1, 'rgba(255,70,50,0)'); x.fillStyle = cg; x.fillRect(tip[0] - 80, tip[1] - 80, 160, 160);
    heartAt(x, tip[0], tip[1], 4.2 + 1.3 * pulse, '#ff3a26');
  };
})(typeof window !== 'undefined' ? window : globalThis);
