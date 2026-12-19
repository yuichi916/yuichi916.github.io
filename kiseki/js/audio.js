// 音と音楽。夜ごとに、だれでも知っている公有の曲を 1 本の時計で流す。旋律は、光を通ると開く
// 楽器と効果音は、録音した音（CC0 などの許諾。sound/CREDITS.md）を mp3 の束にしたもの（sound/banks/、file:// では js/sound_*.js）。高さは再生の速さで合わせる
(function (root) {
  'use strict';
  var K = root.K, C = K.C, P2 = Math.PI * 2;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  // ==================== 面ごとの音階と環境音 ====================
  // r 主音, s 歌の音階（その夜の曲に合う五音）, am 環境音 [種類, 周波数, 大きさ, 揺れの周期], st 足音 [周波数, 長さ, 大きさ]。ams 環境の録音（wind・leaves・ocean）, stp 足音の地面（sand・grass・hard・soft・wood・snow）, amk 環境の録音の大きさの直し [風, 葉] dB
  var TH = {
    ash: { r: 174.61, s: [0, 2, 4, 7, 9], am: ['lowpass', 420, 0.05, 7], ams: 'wind', stp: 'sand', amk: [-15.3, 4.3], st: [620, 0.07, 0.05] },
    slope: { r: 130.81, s: [0, 2, 4, 7, 9], am: ['bandpass', 1800, 0.008, 5], ams: 'wind', stp: 'grass', amk: [-1.2, 8.1], st: [1500, 0.05, 0.035] },
    forest: { r: 146.83, s: [0, 2, 4, 7, 9], am: ['bandpass', 3600, 0.01, 1.7], ams: 'leaves', stp: 'grass', amk: [6.2, 9.1], st: [2600, 0.07, 0.04] },
    greek: { r: 146.83, s: [0, 2, 4, 7, 9], am: ['lowpass', 700, 0.026, 6], ams: 'ocean', stp: 'hard', amk: [-13.1, 5.3], st: [1900, 0.03, 0.04] },
    star: { r: 155.56, s: [0, 2, 4, 7, 9], am: ['bandpass', 5200, 0.004, 9], ams: 'wind', stp: 'soft', amk: [11.3, 9.1], st: [900, 0.05, 0.03] },
    wave: { r: 164.81, s: [0, 1, 5, 7, 8], am: ['lowpass', 900, 0.1, 4.2], ams: 'ocean', stp: 'sand', amk: [-12.0, 5.9], st: [760, 0.09, 0.045] },
    atom: { r: 130.81, s: [0, 2, 4, 7, 9], am: ['bandpass', 240, 0.026, 3], ams: 'wind', stp: 'hard', amk: [-14.2, 3.2], st: [3200, 0.02, 0.03] },
    moon: { r: 164.81, s: [0, 2, 4, 7, 9], am: null, ams: 'wind', stp: 'soft', amk: [0, 0], st: [260, 0.12, 0.06] },
    rope: { r: 146.83, s: [0, 2, 4, 7, 9], am: ['lowpass', 1500, 0.075, 11], ams: 'wind', stp: 'wood', amk: [-10.4, 7.4], st: [420, 0.05, 0.05] },
    soot: { r: 130.81, s: [0, 2, 4, 7, 9], am: ['bandpass', 2600, 0.008, 0.9], ams: 'wind', stp: 'soft', amk: [3.1, 9.1], st: [1100, 0.03, 0.02] },
    road: { r: 138.59, s: [0, 2, 4, 7, 9], am: ['bandpass', 900, 0.012, 6], ams: 'wind', stp: 'hard', amk: [-7.9, 5.9], st: [1300, 0.06, 0.045] }
  };

  // ==================== 楽器（録音の束） ====================
  // どの楽器も、録音した楽器の音（CC0 など。sound/CREDITS.md）を、元の音ごとに束にしたもの（js/sound_index.js の表・sound/banks/*.mp3）。
  // 鳴らす高さは、いちばん近い元の音を再生の速さで合わせる。伸ばす楽器（loop）は、録音の頭のあとを輪にして伸ばす
  // roots 元の音（束の表と同じ）, a 立ち上がり, r 消え, damp 離すと止まる, g 大きさ, rg 元の音ごとの大きさの倍率, perc 高さのない打楽器, bank ほかの楽器の束を借りる
  // g は、前の版（合成）と曲の中の声部ごとの大きさがそろうように、声部を一つずつ書き出して測った差で直した値（scratchpad の rend_parts.py・ins_gain.py）
  // 子どもの声・母の声・合唱は、人の声の CC0 の録音で高さのそろったものがないので、笛（リコーダー・フルート）と弦・オルガンで代える
  var INS = {
    piano: { roots: [32, 38, 44, 50, 56, 62, 68, 74, 80, 86, 92], r: 0.22, damp: 1, g: 0.95 },
    felt: { roots: [33, 39, 45, 51, 57, 63, 69, 75, 81, 87], r: 0.3, damp: 1, g: 1 },
    mbox: { roots: [53, 57, 67, 71, 74, 76, 79, 81, 83, 86, 88, 91, 93, 95, 98, 100, 103], g: 0.44, rg: { 53: 0.21, 57: 0.21 } },
    celesta: { roots: [53, 57, 67, 71, 74, 77, 81, 84, 88, 91, 96], g: 0.581 },
    glock: { roots: [79, 84, 91, 96, 103, 108], g: 0.5 },
    bell: { roots: [60, 64, 68, 72, 76, 80, 84, 88, 92, 96], g: 0.468 },
    xylo: { roots: [67, 72, 79, 84, 91, 96, 103], g: 0.8 },
    marimba: { roots: [41, 48, 55, 59, 65, 72, 79, 83, 89], g: 0.95 },
    kalimba: { roots: [59, 63, 66, 71, 73, 78], g: 0.85 },
    timp: { roots: [41, 47, 50], g: 1 },
    lute: { roots: [50, 55, 57, 61, 64, 67, 69, 73, 76, 79, 81], r: 0.3, damp: 1, g: 0.9 },
    harp: { roots: [38, 45, 52, 59, 65, 72, 79, 86, 93], g: 0.85 },
    lyre: { roots: [36, 42, 48, 54, 60, 66, 72, 78], g: 0.85 },
    koto: { roots: [36, 42, 47, 54, 59, 63, 68, 73, 78, 83], g: 0.745 },
    shami: { roots: [50, 55, 57, 61, 64, 67, 69, 73, 76, 79, 81], bank: 'lute', r: 0.12, damp: 1, g: 0.5 },
    pizz: { roots: [36, 43, 50, 57, 64, 69, 76, 83], g: 0.95 },
    bass: { roots: [28, 31, 34, 38, 42, 45, 49, 52], r: 0.12, damp: 1, g: 0.891 },
    strings: { roots: [43, 47, 50, 53, 57, 62, 66, 69, 72, 76, 79, 83, 86], loop: 1, a: 0.16, r: 0.35, g: 0.974 },
    strem: { roots: [55, 62, 69, 76, 83], loop: 1, a: 0.16, r: 0.35, g: 0.974 },
    lowstr: { roots: [28, 31, 34, 38, 42, 45, 49, 52], loop: 1, a: 0.14, r: 0.32, g: 1.103 },
    cello: { roots: [40, 43, 47, 50, 53, 57, 60, 64, 67], loop: 1, a: 0.1, r: 0.2, g: 0.724 },
    violin: { roots: [55, 60, 64, 67, 72, 76, 79, 84, 88], loop: 1, a: 0.09, r: 0.18, g: 0.773 },
    choir: { roots: [36, 40, 43, 48, 52, 55, 59, 62, 65, 69, 72, 76, 79, 83], loop: 1, a: 0.26, r: 0.5, g: 1.008 },
    choirO: { roots: [36, 42, 48, 54, 60, 66, 72, 78, 84], loop: 1, a: 0.32, r: 0.6, g: 0.96 },
    child: { roots: [60, 64, 65, 68, 72, 76, 80, 84], loop: 1, a: 0.06, r: 0.16, g: 0.6 },
    mother: { roots: [60, 64, 69, 72, 76, 81], loop: 1, a: 0.07, r: 0.2, g: 0.6 },
    bone: { roots: [69, 73, 76, 80, 84], loop: 1, a: 0.05, r: 0.14, g: 0.62 },
    recorder: { roots: [65, 70, 74, 78, 82, 86], loop: 1, a: 0.035, r: 0.1, g: 0.55 },
    flute: { roots: [60, 64, 69, 72, 76, 81, 84, 88, 93], loop: 1, a: 0.05, r: 0.14, g: 0.55 },
    shaku: { roots: [60, 64, 69, 72, 76, 81], bank: 'mother', loop: 1, a: 0.09, r: 0.22, g: 0.57 },
    aulos: { roots: [58, 62, 65, 70, 74, 77, 82, 86], loop: 1, a: 0.06, r: 0.16, g: 0.45 },
    eh: { roots: [58, 62, 65, 70, 74, 77], loop: 1, a: 0.08, r: 0.22, g: 0.5 },
    bassoon: { roots: [34, 37, 41, 45, 48, 55, 60], loop: 1, a: 0.03, r: 0.09, g: 0.6 },
    clar: { roots: [50, 53, 58, 62, 65, 70, 74, 77, 82, 86], loop: 1, a: 0.05, r: 0.14, g: 0.55 },
    organ: { roots: [45, 51, 57, 63, 69, 75, 81], loop: 1, a: 0.02, r: 0.07, g: 0.57 },
    horn: { roots: [39, 43, 46, 50, 53, 57, 60, 74, 77], loop: 1, a: 0.1, r: 0.24, g: 0.97 },
    glass: { roots: [57, 64, 67, 74, 78, 83, 86], loop: 1, a: 0.28, r: 0.9, g: 0.6 },
    taiko: prc(1), taikoS: prc(1), rim: prc(0.7), hyoshi: prc(0.6), fdrum: prc(1.293), fdrumH: prc(0.8), tabor: prc(0.8), tamb: prc(0.6), shaker: prc(0.7), seeds: prc(0.7), wood: prc(0.621), woodL: prc(0.8), tri: prc(0.488), snare: prc(0.569), bdrum: prc(1), cym: prc(0.385), swell: prc(1.433), heart: prc(0.861), tick: prc(0.6), tock: prc(0.6), paper: prc(0.8), gong: prc(0.8)
  };
  function prc(g) { return { roots: [60], perc: 1, g: g }; }

  // ==================== 楽譜 ====================
  var PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  function noteNum(s) { var m = /^([a-g])([#b]*)(-?\d)$/.exec(s), i, v; if (!m) throw new Error('note ' + s); v = PC[m[1]] + 12 * (+m[3] + 1); for (i = 0; i < m[2].length; i++) v += m[2][i] === '#' ? 1 : -1; return v; }
  // 'c4/1 d4 r/2 | …' 音名/長さ（四分＝1。長さは前の音を引きつぐ）
  function mel(str, at) { var b = at || 0, d = 1, out = []; str.split(/\s+/).forEach(function (t) { if (!t || t === '|') return; var p = t.split('/'); if (p[1]) d = +p[1]; if (p[0] !== 'r') out.push({ b: b, m: noteNum(p[0]), d: d }); b += d; }); out.len = b; return out; }
  var QU = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], add9: [0, 4, 7, 2], madd9: [0, 3, 7, 2], M9: [0, 4, 11, 2, 7], m9: [0, 3, 10, 2, 7], 9: [0, 4, 10, 2, 7], sus4: [0, 5, 7], sus2: [0, 2, 7], '7sus': [0, 5, 7, 10], dim: [0, 3, 6], dim7: [0, 3, 6, 9], m7b5: [0, 3, 6, 10], 5: [0, 7] };
  function pcOf(s) { var v = PC[s[0].toLowerCase()], i; for (i = 1; i < s.length; i++) v += s[i] === '#' ? 1 : -1; return (v + 12) % 12; }
  // 'C:4 Am7 F/A:2' 和音:拍数（低音は /）
  function chords(str) { var b = 0, d = 4, out = []; str.split(/\s+/).forEach(function (t) { if (!t || t === '|') return; var p = t.split(':'); if (p[1]) d = +p[1]; var q = p[0].split('/'), m = /^([A-G][#b]?)(.*)$/.exec(q[0]), r = pcOf(m[1]), qu = QU[m[2]]; if (!qu) throw new Error('chord ' + t); out.push({ b: b, d: d, n: p[0], root: r, bass: q[1] ? pcOf(q[1]) : r, pcs: qu.map(function (x) { return (r + x) % 12; }) }); b += d; }); out.len = b; return out; }
  // 和音の積み方: 前の積み方からいちばん近い音へ動く
  function voicing(ch, prev, lo, hi, n) {
    var have = [], i, best = null, bc = 1e9, need = ch.pcs.length > n ? ch.pcs.slice(0, 2).concat(ch.pcs[3]).filter(function (x) { return x != null; }).slice(0, n) : ch.pcs; for (i = lo; i <= hi; i++) if (ch.pcs.indexOf(i % 12) >= 0) have.push(i);
    (function rec(k, s) {
      if (s.length === n) { var c = 0, z; for (z = 0; z < need.length; z++) if (!s.some(function (q) { return q % 12 === need[z]; })) c += 9; if (prev) for (z = 0; z < n; z++) c += Math.abs(s[z] - prev[z]); else c += Math.abs(s.reduce(function (a, b) { return a + b; }, 0) / n - (lo + hi) / 2) * 2; for (z = 1; z < n; z++) { var g = s[z] - s[z - 1]; if (g < 2) c += 12; else if (g < 3) c += 2.5; else if (g > 9) c += (g - 9); } c += Math.abs(s.reduce(function (a, b) { return a + b; }, 0) / n - (lo + hi) / 2) * 0.35; if (c < bc) { bc = c; best = s; } return; }
      for (var q = k; q < have.length; q++) { if (s.length && have[q] - s[s.length - 1] > 12) break; rec(q + 1, s.concat(have[q])); }
    })(0, []); return best || have.slice(0, n);
  }
  function chAt(list, b) { var i, c = list[0]; for (i = 0; i < list.length; i++) if (list[i].b <= b + 1e-6) c = list[i]; else break; return c; }
  function melAt(list, b) { var i; for (i = 0; i < list.length; i++) if (list[i].b <= b + 1e-6 && list[i].b + list[i].d > b + 1e-6) return list[i].m; return null; }
  // b0〜b1 にかかる旋律の音
  function melIn(list, b0, b1) { return list.filter(function (q) { return q.b < b1 - 1e-6 && q.b + q.d > b0 + 1e-6; }); }
  function semi(a, b) { var iv = ((a - b) % 12 + 12) % 12; return iv === 1 || iv === 11; }
  // 対旋律: 和音の音の上を、旋律と反対へ、なめらかに
  function counter(chs, ml, o) {
    var n = Math.round(chs.len / o.step), st = [], i, j, k, lo = o.lo, hi = o.hi, mm; for (i = 0; i < n; i++) { var c = chAt(chs, i * o.step), a = []; for (k = lo; k <= hi; k++) if (c.pcs.indexOf(k % 12) >= 0) a.push({ m: k, c: 1e9, p: -1 }); st.push(a); }
    for (i = 0; i < n; i++) { mm = melAt(ml, i * o.step); var ovl = melIn(ml, i * o.step, (i + 1) * o.step), cin = chs.filter(function (c) { return c.b < (i + 1) * o.step - 1e-6 && c.b + c.d > i * o.step + 1e-6; }); for (j = 0; j < st[i].length; j++) { var x = st[i][j], self = 0, iv; if (mm != null) { iv = ((mm - x.m) % 12 + 12) % 12; self = iv === 0 ? 1.5 : iv === 1 || iv === 11 ? 6 : iv === 2 || iv === 10 ? 1.2 : iv === 7 ? 0.5 : 0; if (x.m > mm - 2) self += 2; }
        // 伸ばしている間に旋律が動いても、半音でぶつからない。途中で和音が変わっても、その和音の外で半音にならない
        ovl.forEach(function (q) { if (q.m !== mm && semi(q.m, x.m)) self += 5; if (x.m > q.m - 2) self += 1; }); cin.forEach(function (c) { if (c.pcs.indexOf(x.m % 12) < 0 && c.pcs.some(function (pc) { return semi(pc, x.m); })) self += 4; }); if (!i) { x.c = self + Math.abs(x.m - (lo + hi) / 2) * 0.1; continue; } var pm = melAt(ml, (i - 1) * o.step); for (k = 0; k < st[i - 1].length; k++) { var y = st[i - 1][k], d = x.m - y.m, ad = Math.abs(d), co = ad === 0 ? 1.6 : ad <= 2 ? 0 : ad <= 4 ? 0.9 : ad <= 5 ? 1.7 : ad <= 7 ? 2.6 : 6; if (pm != null && mm != null && d * (mm - pm) > 0) co += 0.5; co += y.c + self; if (co < x.c) { x.c = co; x.p = k; } } } }
    var e = 0, out = [], path = []; for (j = 1; j < st[n - 1].length; j++) if (st[n - 1][j].c < st[n - 1][e].c) e = j; for (i = n - 1; i >= 0; i--) { path[i] = st[i][e].m; e = Math.max(0, st[i][e].p); } for (i = 0; i < n; i++) { if (out.length && out[out.length - 1].m === path[i] && i % Math.round(4 / o.step)) out[out.length - 1].d += o.step; else out.push({ b: i * o.step, m: path[i], d: o.step }); } return out;
  }

  // ---- パートの書き方 ----
  // P(名前, 楽器, 入る chain, 大きさ, 左右, 響き, 音の作り方, その他)
  function P(n, i, L, g, p, r, gen, o) { o = o || {}; return { n: n, i: i, L: L, g: g, p: p, r: r, gen: gen, o: o }; }
  function gPad(o) { o = o || {}; return function (x) { return x.ch.map(function (c) { var v = o.n ? c.vo.slice(-o.n) : c.vo; return [c.b, v.map(function (m) { return m + (o.t || 0); }), c.d * (o.len || 1.02), (o.v || 0.6) * (x.pk ? 1.12 : 1)]; }); }; }
  function bassOf(pc, lo) { var m = lo - lo % 12 + pc; while (m < lo) m += 12; return m; }
  function gBass(pat, o) { o = o || {}; return function (x) { return (x.v && o.b ? o.b : pat).map(function (q) { var c = x.at(q[0]), lo = o.lo || 36, r = bassOf(c.bass, lo), m = q[1] === 0 ? r : q[1] === 8 ? r + 12 : q[1] === 5 ? bassOf((c.root + (c.pcs[2] == null || c.pcs.length < 3 ? 7 : (c.pcs[2] - c.root + 12) % 12)) % 12, lo) : q[1] === 3 ? bassOf(c.pcs[1], lo) : r; if (q[1] === 'n') { var nx = bassOf(x.next(q[0]).bass, lo); m = nx + (nx > lo + 3 ? -2 : 2); if (x.s.scale && x.s.scale.indexOf(((m % 12) + 12) % 12) < 0) m += 1; } return [q[0], m, q[1] === 'n' ? q[2] : clipD(x, c, q[0], q[2]), q[3]]; }); }; }
  function ladder(c, lo) { var out = [], m = lo; while (out.length < 14) { if (c.pcs.indexOf(m % 12) >= 0) out.push(m); m++; } return out; }
  // 分散和音の音は、その和音が終わる所で止める（次の和音の上に残して、ぶつけない）
  function clipD(x, c, b, d) { var end = c.b + c.d - x.i * x.s.meter; return Math.max(0.12, Math.min(d, end - b + 0.04)); }
  // 鳴っている間の旋律の音と半音（短二度・長七度）になる段は、となりの段へずらす（ずらせなければ鳴らさない）
  function gArp(pat, o) { o = o || {}; return function (x) { var ml = x.mel(0); return (x.v && o.b ? o.b : pat).map(function (q) { var c = x.at(q[0]), l = ladder(c, o.lo || 55), k = q[1], d = clipD(x, c, q[0], q[3] || o.len || 0.6), mm = melIn(ml, q[0], q[0] + Math.min(d, 1)).map(function (z) { return z.m; }), bad = function (j) { return mm.some(function (m) { return semi(m, l[j]); }); }; if (bad(k)) { k = [k - 1, k + 1, k - 2, k + 2].filter(function (j) { return j >= 0 && !bad(j); })[0]; if (k == null) return null; } return [q[0], l[k], d, q[2]]; }).filter(Boolean); }; }
  function gPerc(pat, o) { o = o || {}; return function (x) { var p = x.v && o.b ? o.b : pat; if (o.every && x.i % o.every !== (o.ph || 0)) return []; return p.map(function (q) { return [q[0], 60, 1, q[2] * (x.pk ? 1.15 : 1), { i: q[1] }]; }); }; }
  function gMel(o) { o = o || {}; return function (x) { if (o.v != null && x.v !== o.v) return []; return x.mel(o.delay || 0).map(function (q) { return [q.b, q.m + (o.t || 0), q.d * (o.len || 0.97), (o.vel || 0.72) * (q.b % x.s.meter === 0 ? 1.1 : q.b % 1 === 0 ? 1 : 0.9)]; }); }; }
  function gBones(o) { o = o || {}; return function (x) { var q = x.mel(0)[0]; return q && q.b < 0.01 ? [[0, q.m + (o.t || 0), Math.min(3, x.s.meter * 0.8), o.v || 0.5]] : []; }; }
  function gCtr(o) { o = o || {}; return function (x) { return x.ctr().map(function (q) { return [q.b, q.m + (o.t || 0), q.d * 0.98, o.v || 0.6]; }); }; }
  // 飾り: 旋律の拍の音が和音の音の時だけ、その上に和音の音を重ねる（経過の音には重ねない）。旋律の音が終わる前に止める
  function gDesc(o) { o = o || {}; return function (x) { return x.mel(0).filter(function (q) { var c = x.at(q.b); return q.b % 1 === 0 && q.d >= (o.min || 0.5) && c.pcs.indexOf(((q.m % 12) + 12) % 12) >= 0; }).map(function (q) { var c = x.at(q.b), m = q.m + 3 + (o.t || 0), k = 0; while (c.pcs.indexOf(((m % 12) + 12) % 12) < 0 && k++ < 9) m++; return [q.b, m, clipD(x, c, q.b, q.d * 0.85), o.v || 0.5]; }); }; }
  function gLong(f) { return function (x) { return f(x) || []; }; }

  // ==================== 曲 ====================
  var SONGS = {}, SUP = { on: 0 };
  // 一夜「カノン」パッヘルベル（ニ長調・80拍/分）。和音 D A Bm F#m G D G A を 2 拍ずつ、4 小節で一めぐり
  // 二声めは 16 拍（一めぐり）おくれて同じ旋律（本物のカノンと同じ。和音が同じなので、ぶつからない）。三声めは 32 拍おくれ
  // 旅人の声は 4 拍（遅れ 3 秒）おくれ。4 小節めから鼓動（ドクン・ドクン）、8 小節めから鐘とティンパニで盛り上がる
  var CANON_CH = 'D:2 A Bm F#m G D G A ';
  SONGS.ash = {
    id: 'ash', key: 'ニ長調', maj: 62, tonic: 62, bpm: 80, meter: 4, bars: 12, intro: 0, g: 1, hook: [0, 8], voT: 0, ctr: { step: 2, lo: 50, hi: 62 }, scale: [2, 4, 6, 7, 9, 11, 1],
    mel: 'f#5/2 e5 | d5 c#5 | b4 a4 | b4 c#5 | d5 c#5 | b4 a4 | g4 f#4 | g4 e4 | d5/1 f#5 a5 g5 | f#5 d5 f#5 e5 | d5 b4 d5 a5 | g5 b5 a5 g5',
    ch: CANON_CH + CANON_CH + CANON_CH,
    parts: [
      P('弦', 'strings', 0, 0.34, 0, 0.6, gPad({ v: 0.55 }), { a: 0.8, r: 1.0 }),
      P('低音', 'cello', 0, 0.5, 0, 0.3, gBass([[0, 0, 1.92, 0.78], [2, 0, 1.92, 0.7]], { lo: 38 }), { lo: 1, a: 0.06, r: 0.5 }),
      P('旋律', 'violin', 0, 0.44, 0.08, 0.5, gMel({ vel: 0.72, len: 1 }), { gate: 'mel' }),
      P('オルゴール', 'mbox', 0, 0.3, -0.12, 0.45, gMel({ vel: 0.6 }), { gate: 'mel' }),
      P('旅人の声', 'child', 0, 0.36, -0.22, 0.5, gMel({ delay: 4, vel: 0.6 }), { gate: 'vox' }),
      P('二声め', 'violin', 4, 0.3, -0.34, 0.55, gMel({ delay: 16, vel: 0.62, len: 1 })),
      P('分散', 'harp', 4, 0.32, 0.3, 0.45, gArp([[0, 0, 0.5], [0.5, 2, 0.38], [1, 3, 0.44], [1.5, 2, 0.36], [2, 0, 0.5], [2.5, 2, 0.38], [3, 3, 0.44], [3.5, 4, 0.4]], { lo: 57, len: 1.4 })),
      P('鼓動', 'heart', 4, 0.36, 0, 0.3, gPerc([[0, 'heart', 0.6], [0.36, 'heart', 0.36], [2, 'heart', 0.5], [2.36, 'heart', 0.3]])),
      P('ピチカート', 'pizz', 6, 0.3, 0.36, 0.4, gArp([[0, 0, 0.5], [1, 2, 0.42], [2, 1, 0.46], [3, 3, 0.42]], { lo: 62, len: 0.5 })),
      P('三声め', 'flute', 8, 0.26, 0.4, 0.55, gMel({ delay: 32, vel: 0.58, len: 1 })),
      P('ティンパニ', 'timp', 8, 0.34, 0, 0.4, gLong(function (x) { return x.i % 2 === 0 ? [[0, 38, 2, 0.52]] : x.i % 4 === 3 ? [[2, 45, 1, 0.34], [3, 45, 1, 0.42]] : []; }), { lo: 1 }),
      P('高い鐘', 'glock', 8, 0.22, 0.44, 0.6, gDesc({ t: 12, v: 0.46, min: 1 })),
      P('合唱', 'choir', 8, 0.24, 0, 0.6, gPad({ n: 3, t: 12, v: 0.46 }), { a: 0.6, r: 0.9 }),
      P('シンバル', 'swell', 8, 0.14, 0, 0.4, gPerc([[0.4, 'swell', 0.5]], { every: 4, ph: 3 }))
    ]
  };
  // 二夜「グリーンスリーブス」。6/8。前半は自然、サビは六度を上げた古い形
  SONGS.slope = {
    id: 'slope', key: 'イ短調', maj: 60, tonic: 57, bpm: 78, meter: 3, bars: 16, intro: 1, g: 1, hook: [-0.5, 5.5], ctr: { step: 1.5, lo: 55, hi: 66 }, scale: [9, 11, 0, 2, 4, 5, 7],
    mel: 'c5/1 d5/.5 e5/.75 f5/.25 e5/.5 | d5/1 b4/.5 g4/.75 a4/.25 b4/.5 | c5/1 a4/.5 a4/.75 g#4/.25 a4/.5 | b4/1 g#4/.5 e4/1 a4/.5 | c5/1 d5/.5 e5/.75 f5/.25 e5/.5 | d5/1 b4/.5 g4/.75 a4/.25 b4/.5 | c5/.75 b4/.25 a4/.5 g#4/.75 f#4/.25 g#4/.5 | a4/1.5 a4/1 r/.5 | g5/1.5 g5/.75 f#5/.25 e5/.5 | d5/1 b4/.5 g4/.75 a4/.25 b4/.5 | c5/1 a4/.5 a4/.75 g#4/.25 a4/.5 | b4/1 g#4/.5 e4/1 r/.5 | g5/1.5 g5/.75 f#5/.25 e5/.5 | d5/1 b4/.5 g4/.75 a4/.25 b4/.5 | c5/.75 b4/.25 a4/.5 g#4/.75 f#4/.25 g#4/.5 | a4/1.5 a4/1 a4/.5',
    pick: [{ b: -0.5, m: 69, d: 0.5 }],
    // 2 回めは 3 小節めを F に（旋律の G# とぶつかる add9 の G は入れない）
    ch: ['Am:3 G Am E Am G Am:1.5 E:1.5 Am:3 C G Am E C G Am:1.5 E:1.5 Am:3', 'Am:3 G F E Am G F:1.5 E:1.5 Am:3 C G/B Am E C G/B F:1.5 E:1.5 Am:3'],
    parts: [
      P('リュート', 'lute', 0, 0.5, -0.2, 0.3, gArp([[0, 0, 0.85, 1.4], [0.5, 2, 0.45], [1, 3, 0.5], [1.5, 4, 0.66], [2, 3, 0.42], [2.5, 2, 0.4]], { lo: 45, len: 1, b: [[0, 0, 0.85, 1.4], [0.5, 2, 0.45], [1, 4, 0.5], [1.25, 3, 0.34], [1.5, 5, 0.64], [2, 4, 0.42], [2.5, 2, 0.42]] })),
      P('下地', 'strings', 0, 0.2, 0, 0.5, gPad({ n: 3, v: 0.5 }), { a: 0.5, r: 0.6 }),
      P('旋律', 'recorder', 0, 0.6, 0.14, 0.4, gMel(), { gate: 'mel' }),
      P('旅人の声', 'child', 0, 0.36, -0.2, 0.45, gMel({ vel: 0.6 }), { gate: 'vox' }),
      P('低音', 'lowstr', 3, 0.5, 0, 0.2, gBass([[0, 0, 1.45, 0.8], [1.5, 5, 1.3, 0.6]], { lo: 33, b: [[0, 0, 1.45, 0.8], [1.5, 5, 0.9, 0.6], [2.5, 'n', 0.5, 0.5]] }), { lo: 1, a: 0.06, r: 0.18 }),
      P('ヴィオール', 'cello', 5, 0.34, 0.34, 0.4, gCtr({ v: 0.6 })),
      P('リュート二', 'lute', 5, 0.24, 0.42, 0.3, gArp([[0.5, 2, 0.5], [0.75, 3, 0.4], [1, 4, 0.5], [2, 5, 0.5], [2.25, 4, 0.4], [2.5, 3, 0.4]], { lo: 57, len: 0.5 })),
      P('小太鼓', 'tabor', 8, 0.36, 0.1, 0.2, gPerc([[0, 'tabor', 0.85], [1, 'tabor', 0.34], [1.5, 'tabor', 0.6], [2, 'tabor', 0.26], [2.5, 'tabor', 0.42]])),
      P('タンバリン', 'tamb', 8, 0.3, 0.3, 0.2, gPerc([[0, 'tamb', 0.3], [1.5, 'tamb', 0.62], [2.5, 'tamb', 0.4]])),
      P('二本めの笛', 'recorder', 12, 0.26, 0.44, 0.5, gDesc({ t: 0, v: 0.5, min: 0.5 }))
    ]
  };
  // 三夜「ちょうちょう」。後半の夜は短調
  SONGS.forest = {
    id: 'forest', key: 'ニ長調→ニ短調', maj: 62, tonic: 62, bpm: 100, meter: 4, bars: 16, intro: 0, g: 1, hook: [0, 8], vAt: 0.5, ctr: { step: 2, lo: 54, hi: 66 }, scale: [2, 4, 6, 7, 9, 11, 1],
    mel: ['a4/1 f#4 f#4/2 | g4/1 e4 e4/2 | d4/1 e4 f#4 g4 | a4 a4 a4/2 | a4/1 f#4 f#4 f#4 | g4 e4 e4 e4 | d4 f#4 a4 a4 | f#4 f#4 f#4/2 | e4/1 e4 e4 e4 | e4 f#4 g4/2 | f#4/1 f#4 f#4 f#4 | f#4 g4 a4/2 | a4/1 f#4 f#4 f#4 | g4 e4 e4/2 | d4/1 f#4 a4 a4 | f#4 f#4 f#4/2', 'a4/1 f4 f4/2 | g4/1 e4 e4/2 | d4/1 e4 f4 g4 | a4 a4 a4/2 | a4/1 f4 f4 f4 | g4 e4 e4 e4 | d4 f4 a4 a4 | f4 f4 f4/2 | e4/1 e4 e4 e4 | e4 f4 g4/2 | f4/1 f4 f4 f4 | f4 g4 a4/2 | a4/1 f4 f4 f4 | g4 e4 e4/2 | d4/1 f4 a4 a4 | f4 f4 f4/2'],
    // 3 小節め（ドレミファ）は D のまま、12 小節め（ミファソー）は D→A7 で次の頭へ
    ch: ['D:4 Em7:2 A7:2 D:4 F#m7:2 D:2 Bm7:2 D:2 Em7:2 A7:2 D:2 A:2 D:4 A7:4 Em7:2 A7:2 D:4 D:2 A7:2 D:2 Bm7:2 Em7:2 A7:2 D:2 A:2 D:4', 'Dm:4 Em7b5:2 A7:2 Dm:2 Bb:2 F:2 Dm:2 Dm:2 F:2 Em7b5:2 A7:2 Dm:2 A7:2 Dm:4 A7:4 A7:2 Gm:2 Dm:4 Bb:2 F:2 Dm:2 F:2 Em7b5:2 A7:2 Dm:2 A7:2 Dm:4'],
    parts: [
      P('ピチカート', 'pizz', 0, 0.5, -0.14, 0.3, function (x) { var a = [], b, c; for (b = 0; b < 4; b++) { c = x.at(b); if (b % 2) a.push([b, c.vo.slice(-3), 0.5, 0.5]); else a.push([b, bassOf(b ? (c.root + 7) % 12 : c.bass, 43), 0.5, 0.72]); } return a; }),
      P('下地', 'strings', 0, 0.2, 0, 0.5, gPad({ n: 3, v: 0.5 }), { a: 0.6, r: 0.6 }),
      P('旋律', 'celesta', 0, 0.62, 0.12, 0.45, gMel({ t: 12 }), { gate: 'mel' }),
      P('旋律の笛', 'flute', 0, 0.3, 0.2, 0.45, gMel({ vel: 0.6 }), { gate: 'mel' }),
      P('旅人の声', 'child', 0, 0.38, -0.2, 0.45, gMel({ vel: 0.6 }), { gate: 'vox' }),
      P('ファゴット', 'bassoon', 3, 0.5, 0.16, 0.2, gBass([[0, 0, 0.45, 0.8], [1, 5, 0.3, 0.45], [2, 0, 0.45, 0.72], [3, 5, 0.3, 0.45], [3.5, 'n', 0.4, 0.5]], { lo: 38, b: [[0, 0, 1.6, 0.75], [2, 5, 1.4, 0.62], [3.5, 'n', 0.4, 0.5]] }), { lo: 1 }),
      P('クラリネット', 'clar', 5, 0.3, -0.36, 0.4, gCtr({ v: 0.6 })),
      P('分散', 'pizz', 5, 0.3, 0.4, 0.3, gArp([[0, 3, 0.5], [0.5, 2, 0.4], [1, 4, 0.5], [1.5, 3, 0.4], [2, 5, 0.5], [2.5, 3, 0.4], [3, 4, 0.5], [3.5, 2, 0.4]], { lo: 57 })),
      P('木つつき', 'wood', 8, 0.3, 0.3, 0.3, gPerc([[0, 'woodL', 0.6], [1.5, 'wood', 0.42], [1.75, 'wood', 0.3], [2, 'woodL', 0.5], [3, 'wood', 0.5], [3.5, 'wood', 0.36]], { b: [[0, 'woodL', 0.66], [0.5, 'woodL', 0.2], [2, 'woodL', 0.56], [2.5, 'woodL', 0.2], [3.75, 'wood', 0.3]] })),
      P('トライアングル', 'tri', 8, 0.26, -0.3, 0.4, gPerc([[0, 'tri', 0.5], [2, 'tri', 0.3]])),
      P('鳥の笛', 'flute', 12, 0.2, 0.5, 0.6, function (x) { if (x.v) return []; var h = x.i % 4, l = ladder(x.at(h === 1 ? 2 : 0), 81); return h === 1 ? [[2, l[1], 0.2, 0.5], [2.25, l[2], 0.2, 0.5], [2.5, l[1], 0.2, 0.45], [2.75, l[3], 0.9, 0.55]] : h === 3 ? [[0, l[2], 0.2, 0.5], [0.25, l[1], 0.2, 0.45], [0.5, l[2], 0.2, 0.5], [0.75, l[0], 0.6, 0.5]] : []; }),
      P('夜の震え', 'strem', 0, 0.16, 0.1, 0.5, function (x) { return x.v ? [[0, [x.at(0).vo[0] + 12, x.at(0).vo[1] + 12], 3.9, 0.5]] : []; }, { a: 0.5, r: 0.5 }),
      P('高い鐘', 'glock', 12, 0.2, -0.4, 0.5, gDesc({ t: 24, v: 0.45, min: 2 }))
    ]
  };
  // 四夜「さくらさくら」
  SONGS.wave = {
    id: 'wave', key: '都節（ホ）', maj: 60, tonic: 64, bpm: 84, meter: 4, bars: 14, intro: 0, g: 1, hook: [0, 8], ctr: { step: 2, lo: 50, hi: 62 }, scale: [4, 5, 9, 11, 0],
    mel: 'a4/1 a4 b4/2 | a4/1 a4 b4/2 | a4/1 b4 c5 b4 | a4 b4/.5 a4 f4/2 | e4/1 c4 e4 f4 | e4 e4/.5 c4 b3/2 | a4/1 b4 c5 b4 | a4 b4/.5 a4 f4/2 | e4/1 c4 e4 f4 | e4 e4/.5 c4 b3/2 | a4/1 a4 b4/2 | a4/1 a4 b4/2 | e4/1 f4 b4/.5 a4 f4/1 | e4/4',
    // 「そらは」「くもか」の B-A（八分）の下は Am のまま、F は F の音から
    ch: 'A5:2 E5:2 A5:2 E5:2 Am:2 Am/C:2 Am:2 F:2 Am/E:2 Am:2 Am/E:2 E5:2 Am:2 Am/C:2 Am:2 F:2 Am/E:2 Am:2 Am/E:2 E5:2 A5:2 E5:2 A5:2 E5:2 E5:1 F:1 Bdim:2 E5:4',
    parts: [
      P('箏', 'koto', 0, 0.52, -0.2, 0.35, function (x) { var a = [], b, c, l; for (b = 0; b < 4; b++) { c = x.at(b); l = ladder(c, 45); a.push([b, l[0], clipD(x, c, b, 1.4), b ? 0.5 : 0.72]); a.push([b + 0.5, l[x.v ? 3 : 2], clipD(x, c, b + 0.5, 1), 0.42]); if (x.v && b % 2) a.push([b + 0.75, l[4], clipD(x, c, b + 0.75, 0.8), 0.34]); } return a; }),
      P('潮のうねり', 'lowstr', 0, 0.24, 0, 0.5, gPad({ n: 2, t: -12, v: 0.5 }), { a: 1.0, r: 0.8, lo: 1 }),
      P('旋律', 'shaku', 0, 0.62, 0.12, 0.5, gMel({ vel: 0.74 }), { gate: 'mel' }),
      P('旋律の箏', 'koto', 0, 0.44, 0.24, 0.35, gMel({ t: 0, vel: 0.7 }), { gate: 'mel' }),
      P('旅人の声', 'child', 0, 0.36, -0.22, 0.45, gMel({ vel: 0.6 }), { gate: 'vox' }),
      P('低い箏', 'koto', 3, 0.5, 0, 0.2, gBass([[0, 0, 2, 0.8], [2, 0, 1.6, 0.62], [3.5, 5, 0.6, 0.42]], { lo: 33 }), { lo: 1 }),
      P('三味線', 'shami', 5, 0.36, 0.36, 0.2, function (x) { return x.mel(0).reduce(function (a, q) { a.push([q.b, q.m - 12, 0.5, 0.6]); if (q.d >= 1) a.push([q.b + 0.5, q.m - 12, 0.4, 0.36]); if (q.d >= 2) { a.push([q.b + 1, q.m, 0.4, 0.42]); a.push([q.b + 1.5, q.m - 12, 0.4, 0.36]); } return a; }, []); }),
      P('合わせの弦', 'strings', 5, 0.22, -0.3, 0.5, gCtr({ v: 0.5 }), { a: 0.4, r: 0.5 }),
      P('和太鼓', 'taiko', 8, 0.62, 0, 0.25, gPerc([[0, 'taiko', 0.9], [1.5, 'taikoS', 0.34], [2, 'taiko', 0.5], [2.5, 'taikoS', 0.4], [3, 'taikoS', 0.5], [3.5, 'rim', 0.4]], { b: [[0, 'taiko', 0.95], [0.75, 'taiko', 0.4], [1.5, 'taikoS', 0.5], [2, 'taiko', 0.6], [2.5, 'rim', 0.5], [3, 'taikoS', 0.55], [3.25, 'taikoS', 0.35], [3.5, 'taikoS', 0.5]] })),
      P('拍子木', 'hyoshi', 8, 0.3, 0.3, 0.4, gPerc([[0, 'hyoshi', 0.7]], { every: 4 })),
      // サラリン: 4 拍めから次の小節の頭へ、和音の音だけで駆けおりる（半音の隣どうしを同時に鳴らし残さない）
      P('サラリン', 'koto', 12, 0.3, 0.4, 0.4, function (x) { if (x.i % 2) return []; var l = ladder(x.at(3), 64).slice(0, 7).reverse(), i, a = []; for (i = 0; i < l.length; i++) a.push([3 + i / 8, l[i], 0.35, 0.42 - i * 0.03]); return a; }),
      P('合唱', 'choir', 12, 0.24, 0, 0.6, gMel({ t: 0, vel: 0.5, len: 1 }), { a: 0.12 })
    ]
  };
  // 五夜 サティ「ジムノペディ第1番」。5 小節めから旋律。はじめの 2 小節は前奏
  var GY = [[43, [59, 62, 66]], [38, [57, 61, 66]]], GYB = [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1].map(function (k) { return GY[k]; }).concat([[42, [57, 61, 66]], [35, [59, 62, 66]], [40, [55, 59]], [40, [59, 62, 67]], [38, [53, 57, 62]], [33, [57, 60, 64]], [38, [55, 59, 64]], [38, [50, 55, 59, 64]], [38, [48, 52, 57, 62]], [38, [48, 54, 57, 62]], [38, [57, 60, 65]], [38, [57, 60, 64]], [38, [50, 55, 59, 64]], [38, [48, 52, 57, 62]], [38, [48, 54, 57, 62]], [40, [59, 64, 67]], [42, [57, 61, 66]], [35, [59, 62, 66]], [40, [61, 64, 69]], [40, [57, 61, 66, 69]], [40, [57, 62, 67]], [33, [60, 64, 69]], [38, [62, 66, 69]]]);
  SONGS.greek = {
    id: 'greek', key: 'ニ長調', maj: 62, tonic: 62, bpm: 80, meter: 3, bars: 37, intro: 0, g: 1, hook: [6, 18], scale: [2, 4, 6, 7, 9, 11, 1],
    mel: 'r/6 | r/1 f#5 a5 | g5 f#5 c#5 | b4 c#5 d5 | a4/3 | f#4/12 | r/1 f#5 a5 | g5 f#5 c#5 | b4 c#5 d5 | a4/3 | c#5 | f#5 | e4/9 | a4/1 b4 c5 | e5 d5 b4 | d5 c5 b4 | d5/5 d5/1 | e5 f5 g5 | a5 c5 d5 | e5 d5 b4 | d5/5 d5/1 | g5/3 | f#5 | b4/1 a4 b4 | c#5 d5 e5 | c#5 d5 e5 | f#4/3 | c5 | d5',
    raw: GYB,
    parts: [
      P('竪琴', 'lyre', 0, 0.56, -0.2, 0.45, function (x) { var q = GYB[x.i], a = [[0, q[0], 3, 0.7], [1, q[1], 2, 0.46]]; if (x.v) a.push([2, q[1][q[1].length - 1], 1, 0.3]); return a; }, { strum: 0.02 }),
      P('下地', 'choirO', 0, 0.2, 0, 0.6, function (x) { return [[0, GYB[x.i][1].slice(-3), 2.95, 0.5]]; }, { a: 0.7, r: 0.6 }),
      P('旋律', 'aulos', 0, 0.56, 0.16, 0.5, gMel({ vel: 0.72, len: 1 }), { gate: 'mel', a: 0.08, r: 0.3 }),
      P('旋律の琴', 'harp', 0, 0.36, 0.2, 0.5, gMel({ vel: 0.6 }), { gate: 'mel' }),
      P('旅人の声', 'child', 0, 0.36, -0.22, 0.5, gMel({ vel: 0.6, len: 1 }), { gate: 'vox' }),
      P('低音', 'bass', 3, 0.6, 0, 0.2, function (x) { return [[0, GYB[x.i][0] - (GYB[x.i][0] > 40 ? 12 : 0), 2.8, 0.75]]; }, { lo: 1 }),
      P('弦', 'strings', 3, 0.22, 0.1, 0.5, function (x) { var q = GYB[x.i][1]; return [[0, [q[0] - 12 < 45 ? q[0] : q[0] - 12, q[q.length - 1]], 3.02, 0.5]]; }, { a: 0.5, r: 0.8 }),
      // 分散は和音と同じ高さで（旋律の下に）。一つ上の八度へ上げると、旋律の経過の音と半音でぶつかる
      P('分散', 'harp', 5, 0.28, 0.38, 0.5, function (x) { var q = GYB[x.i][1], n = q.length, a = [], k; for (k = 0; k < 4; k++) a.push([1 + k * 0.5, q[k % n] + (k >= n ? 12 : 0), 1, 0.4 - k * 0.03]); return a; }),
      P('手太鼓', 'fdrum', 8, 0.3, 0.1, 0.35, gPerc([[0, 'fdrum', 0.6], [1, 'fdrumH', 0.22], [2, 'fdrumH', 0.3]])),
      P('小さな鉦', 'tri', 8, 0.2, -0.3, 0.5, gPerc([[0, 'tri', 0.4]], { every: 2 })),
      P('二本めの笛', 'flute', 12, 0.2, 0.4, 0.6, gMel({ t: 0, vel: 0.5, len: 1 }), { gate: 'mel' })
    ]
  };
  // 六夜「月の光に」。時計は面の時刻そのもの（5 秒から 1 単位 0.55 秒）。旋律は光のほうで歌う
  SONGS.soot = {
    id: 'soot', key: 'ハ長調', maj: 60, tonic: 60, bpm: 60 / 0.55, meter: 4, bars: 12, intro: 2, locked: { t0: 5, u: 0.55 }, g: 1, hook: [0, 11], ctr: { step: 2, lo: 52, hi: 64 }, scale: [0, 2, 4, 5, 7, 9, 11],
    mel: 'c4/1 c4 c4 d4 | e4/2 d4 | c4/1 e4 d4 d4 | c4/4 | d4/1 d4 d4 d4 | a3/2 a3 | d4/1 c4 b3 a3 | g3/4 | c4/1 c4 c4 d4 | e4/2 d4 | c4/1 e4 d4 d4 | c4/4',
    ch: 'C:3 G/B:1 C/E:2 G:2 Am:2 G:2 C:4 G:4 Dm7/F:4 G:2 Em7:1 D7/F#:1 G:4 C:3 G/B:1 Am:2 G/B:2 F:1 C/G:1 G7:2 C:4',
    parts: [
      P('オルゴール', 'mbox', 0, 0.5, -0.1, 0.35, gArp([[0, 0, 0.6], [1, 2, 0.4], [2, 1, 0.5], [3, 2, 0.4]], { lo: 60, len: 1.5, b: [[0, 0, 0.6], [0.5, 2, 0.34], [1, 3, 0.44], [1.5, 2, 0.3], [2, 1, 0.5], [2.5, 3, 0.34], [3, 2, 0.42], [3.5, 3, 0.3]] }), { old: 1 }),
      P('低い歯', 'mbox', 0, 0.4, 0.1, 0.35, function (x) { var c0 = x.at(0), c2 = x.at(2); return [[0, bassOf(c0.bass, 48), clipD(x, c0, 0, 2), 0.5], [2, bassOf(c2.bass, 48), clipD(x, c2, 2, 2), 0.42]]; }, { old: 1 }),
      P('古い弦', 'strings', 3, 0.28, 0, 0.3, gPad({ n: 3, v: 0.5 }), { a: 0.4, r: 0.6, old: 1 }),
      P('開いた弦', 'strings', 0, 0.42, 0, 0.6, gPad({ v: 0.62 }), { a: 0.5, r: 0.8, heard: 1 }),
      P('合唱', 'choir', 0, 0.42, 0, 0.6, gPad({ v: 0.6 }), { a: 0.5, r: 0.9, heard: 1 }),
      P('ピアノ', 'piano', 0, 0.36, -0.2, 0.4, gArp([[0, 0, 0.6], [0.5, 2, 0.4], [1, 3, 0.46], [1.5, 4, 0.4], [2, 5, 0.5], [2.5, 4, 0.4], [3, 3, 0.44], [3.5, 2, 0.36]], { lo: 48, len: 1.4 }), { heard: 1 }),
      P('低音', 'bass', 0, 0.6, 0, 0.15, gBass([[0, 0, 1.9, 0.8], [2, 0, 1.8, 0.7]], { lo: 31 }), { heard: 1, lo: 1 }),
      P('対旋律', 'cello', 5, 0.36, 0.3, 0.45, gCtr({ v: 0.62 }), { heard: 1 }),
      P('鐘', 'glock', 8, 0.2, 0.36, 0.5, gDesc({ t: 24, v: 0.45, min: 2 }), { heard: 1 }),
      P('ティンパニ', 'timp', 8, 0.4, 0, 0.3, gLong(function (x) { return [[0, 48 - 12 + (x.at(0).bass > 6 ? x.at(0).bass - 12 : x.at(0).bass), 2, 0.5]]; }), { heard: 1, lo: 1 }),
      P('高い弦', 'violin', 12, 0.24, 0.2, 0.5, gMel({ t: 24, vel: 0.5, len: 1 }), { heard: 1 })
    ]
  };
  // 七夜 オッフェンバック「天国と地獄」のカンカン。A 16 小節（いちばん有名な所）＋ B 16 小節
  var CC = 'd4/2 | e4/.5 g4 f#4 e4 | a4/1 a4 | a4/.5 b4 f#4 g4 | e4/1 e4 | e4/.5 g4 f#4 e4 | d4 d5 c#5 b4 | a4 g4 f#4 e4 | d4/2 | e4/.5 g4 f#4 e4 | a4/1 a4 | a4/.5 b4 f#4 g4 | e4/1 e4 | e4/.5 g4 f#4 e4 | d4 a4 e4 f#4 | d4/1 r/1', CB = 'f#5/1 d5 | b4 a4 | a4/.5 e4 f#4 g4 | f#4 e4 d4/1 | f#5 d5 | b4 a4 | g#4/.5 a4 b4 c#5 | e5 d5 d5/1';
  SONGS.rope = {
    id: 'rope', key: 'ニ長調', maj: 62, tonic: 62, bpm: function (A) { return 112 + 44 * clamp(A.prog * 1.15, 0, 1); }, meter: 2, bars: 32, intro: 0, g: 1, hook: [0, 8], ctr: { step: 1, lo: 54, hi: 66 }, scale: [2, 4, 6, 7, 9, 11, 1], vAt: 0.42,
    mel: CC + ' | ' + CB + ' | ' + CB,
    ch: 'D:2 A7 D D A7 A7 D A7 D A7 D D A7 A7 D:1 A7:1 D:2 D:2 G:1 D:1 A7:2 D D G:1 D:1 E7:2 A7:1 D:1 D:2 G:1 D:1 A7:2 D D G:1 D:1 E7:2 A7:1 D:1',
    parts: [
      P('忍び足', 'pizz', 0, 0.52, -0.14, 0.25, function (x) { var c = x.at(0), e = x.at(1); return [[0, bassOf(c.bass, 43), 0.4, 0.72], [0.5, c.vo.slice(-3), 0.3, 0.42], [1, bassOf((e.root + 7) % 12, 43), 0.4, 0.6], [1.5, e.vo.slice(-3), 0.3, 0.42]]; }),
      P('下地', 'organ', 0, 0.1, 0, 0.3, gPad({ n: 3, v: 0.5 }), { a: 0.12, r: 0.2 }),
      P('旋律', 'organ', 0, 0.42, 0.1, 0.3, gMel({ vel: 0.7, len: 0.88 }), { gate: 'mel' }),
      P('旋律の木琴', 'xylo', 0, 0.4, 0.26, 0.25, gMel({ t: 12, vel: 0.62 }), { gate: 'mel' }),
      P('旅人の声', 'child', 0, 0.32, -0.22, 0.4, gMel({ vel: 0.6, len: 0.9 }), { gate: 'vox' }),
      P('低音', 'bassoon', 3, 0.52, 0.1, 0.15, gBass([[0, 0, 0.42, 0.8], [1, 5, 0.42, 0.66]], { lo: 38, b: [[0, 0, 0.42, 0.85], [1, 5, 0.42, 0.7], [1.5, 'n', 0.3, 0.45]] }), { lo: 1 }),
      P('手回しの和音', 'organ', 5, 0.22, -0.34, 0.2, function (x) { var a = [], k; for (k = 0; k < 4; k++) if (k % 2) a.push([k * 0.5, x.at(k * 0.5).vo.slice(-3), 0.3, 0.6]); if (x.v) a.push([1.75, x.at(1.75).vo.slice(-3), 0.2, 0.4]); return a; }),
      P('対旋律', 'clar', 5, 0.24, 0.36, 0.3, gCtr({ v: 0.6 })),
      P('小太鼓', 'snare', 8, 0.32, 0.12, 0.15, gPerc([[0, 'bdrum', 0.6], [0.5, 'snare', 0.6], [1, 'bdrum', 0.5], [1.5, 'snare', 0.62]], { b: [[0, 'bdrum', 0.7], [0.5, 'snare', 0.62], [0.75, 'snare', 0.3], [1, 'bdrum', 0.6], [1.25, 'snare', 0.26], [1.5, 'snare', 0.66], [1.75, 'snare', 0.36]] })),
      P('合わせ鉦', 'cym', 8, 0.16, -0.3, 0.3, gPerc([[0, 'cym', 0.55]], { every: 8 })),
      P('トライアングル', 'tri', 12, 0.2, 0.4, 0.3, gPerc([[0.5, 'tri', 0.34], [1, 'tri', 0.22], [1.5, 'tri', 0.4]])),
      P('ピッコロ', 'flute', 12, 0.2, 0.44, 0.35, gMel({ t: 12, vel: 0.5, len: 0.8 }), { gate: 'mel' })
    ]
  };
  // 八夜「きらきら星」。2 回めは、モーツァルトの変奏ふうに十六分で
  var TWK = 'eb4/1 eb4 bb4 bb4 | c5 c5 bb4/2 | ab4/1 ab4 g4 g4 | f4 f4 eb4/2 | bb4/1 bb4 ab4 ab4 | g4 g4 f4/2 | bb4/1 bb4 ab4 ab4 | g4 g4 f4/2 | eb4/1 eb4 bb4 bb4 | c5 c5 bb4/2 | ab4/1 ab4 g4 g4 | f4 f4 eb4/2';
  SONGS.star = {
    id: 'star', key: '変ホ長調', maj: 63, tonic: 63, bpm: 80, meter: 4, bars: 12, intro: 0, g: 1, hook: [0, 8], vAt: 0.6, ctr: { step: 2, lo: 51, hi: 63 }, scale: [3, 5, 7, 8, 10, 0, 2],
    mel: TWK,
    ch: 'Eb:4 Ab:2 Eb/G:2 Fm7:2 Cm7:2 Bb7:2 Eb:2 Eb:2 Fm7:2 Eb/G:2 Bb7:2 Gm7:2 Ab:2 Cm7:2 Bb7:2 Eb:4 AbM7:2 Eb/G:2 Fm7:2 Cm7:2 Bb7:2 Eb:2',
    parts: [
      P('弦', 'strings', 0, 0.36, 0, 0.6, gPad({ v: 0.6 }), { a: 0.7, r: 0.9 }),
      P('星のまたたき', 'celesta', 0, 0.26, -0.34, 0.6, gArp([[0, 1, 0.4], [1.5, 3, 0.34], [2.5, 2, 0.3], [3.5, 4, 0.3]], { lo: 75, len: 2 })),
      P('旋律', 'bell', 0, 0.46, 0.1, 0.5, gMel({ vel: 0.66 }), { gate: 'mel' }),
      P('旋律の弦', 'violin', 0, 0.3, -0.06, 0.5, gMel({ vel: 0.66, len: 1 }), { gate: 'mel' }),
      // 2 回め: 十六分の変奏。拍の頭は旋律の音、となりは音階の音だけ（半音の外れた音を入れない）
      P('変奏', 'celesta', 0, 0.34, 0.24, 0.4, function (x) { if (!x.v) return []; var a = [], sc = x.s.scale; function nb(m, d) { var k = m + d; while (sc.indexOf(((k % 12) + 12) % 12) < 0) k += d; return k; } x.mel(0).forEach(function (q) { var up = nb(q.m, 1), dn = nb(q.m, -1), n = Math.round(q.d * 4), k, f = q.d >= 2 ? [q.m, up, q.m, dn, q.m, up, nb(up, 1), up] : [q.m, up, q.m, dn]; for (k = 0; k < n; k++) a.push([q.b + k * 0.25, f[k % f.length] + 12, 0.24, k % 4 === 0 ? 0.55 : 0.4]); }); return a; }, { gate: 'mel' }),
      P('旅人の声', 'child', 0, 0.38, -0.2, 0.5, gMel({ vel: 0.6 }), { gate: 'vox' }),
      P('低音', 'lowstr', 3, 0.5, 0, 0.3, gBass([[0, 0, 1.95, 0.75], [2, 0, 1.95, 0.66]], { lo: 34 }), { lo: 1, a: 0.1, r: 0.4 }),
      P('分散', 'harp', 5, 0.36, -0.3, 0.45, gArp([[0, 0, 0.5], [0.5, 2, 0.4], [1, 3, 0.45], [1.5, 4, 0.4], [2, 0, 0.5], [2.5, 2, 0.4], [3, 3, 0.45], [3.5, 4, 0.4]], { lo: 51, len: 1.4 })),
      P('対旋律', 'cello', 5, 0.32, 0.3, 0.45, gCtr({ v: 0.6 })),
      P('ティンパニ', 'timp', 8, 0.36, 0, 0.4, gLong(function (x) { return x.i % 2 === 0 ? [[0, 39, 2, 0.5]] : x.i % 4 === 3 ? [[2, 46, 1, 0.34], [3, 46, 1, 0.4]] : []; }), { lo: 1 }),
      P('星くず', 'tri', 8, 0.22, 0.4, 0.6, gPerc([[0, 'tri', 0.4], [2, 'tri', 0.26]])),
      P('シンバル', 'swell', 8, 0.14, 0, 0.4, gPerc([[0.4, 'swell', 0.5]], { every: 4, ph: 3 })),
      P('合唱', 'choir', 12, 0.3, 0, 0.6, gPad({ n: 3, t: 12, v: 0.5 }), { a: 0.6, r: 0.9 }),
      P('高い鐘', 'glock', 12, 0.22, 0.4, 0.6, gDesc({ t: 24, v: 0.45, min: 1 }))
    ]
  };
  // 九夜 ベートーヴェン「月光」第1楽章。5 小節め（旋律の出る所）から 18 小節め、4 小節めの和音で頭へ戻る
  var MN = [
    [[1, 'e3 g#3 c#4', 37], [3, 'g#3 c#4 e4', 0]], [[4, 'g#3 d#4 f#4', 36]], [[2, 'g#3 c#4 e4', 37], [2, 'a3 c#4 f#4', 30]], [[2, 'g#3 b3 e4', 35], [2, 'a3 b3 d#4', 35, 6]], [[4, 'g#3 b3 e4', 40]], [[4, 'g3 b3 e4', 40]], [[4, 'g3 b3 f4', 38]],
    [[1, 'g3 c4 e4', 36], [1, 'g3 b3 e4', 35], [1, 'g3 c#4 e4', 34], [1, 'f#3 c#4 e4', 0]], [[2, 'f#3 b3 d4', 35], [1, 'g3 b3 c#4', 40], [1, 'e3 b3 c#4', 43]], [[2, 'f#3 b3 d4', 42], [2, 'f#3 a#3 c#4', 30]], [[2, 'b3 d4 f#4', 35], [2, 'b3 d#4 f#4', 35]], [[1, 'b3 e4 g4', 35], [1, 'b3 e4 g4', 40], [1, 'b3 e4 g4', 43], [1, 'b3 e4 g4', 40]], [[4, 'b3 d#4 f#4', 35]], [[1, 'b3 e4 g4', 35], [1, 'b3 e4 g4', 40], [1, 'b3 e4 g4', 43], [1, 'b3 e4 g4', 40]], [[1, 'g#3 c4 f#4', 32], [1, 'g#3 c#4 e4', 0], [1, 'g#3 c#4 d#4', 32], [1, 'f#3 c4 d#4', 0]]
  ].map(function (bar) { var b = 0; return bar.map(function (q) { var o = { b: b, d: q[0], n: q[1].split(' ').map(noteNum), bass: q[2], x: q[3] }; b += q[0]; return o; }); });
  SONGS.moon = {
    id: 'moon', key: '嬰ハ短調', maj: 64, tonic: 61, bpm: 60, meter: 4, bars: 15, intro: 0, g: 1, hook: [3, 12], scale: [1, 3, 4, 6, 8, 9, 11],
    mel: 'r/3 g#4/.75 g#4/.25 | g#4/3 g#4/.75 g#4/.25 | g#4/2 a4 | g#4 f#4/1 b4 | e4/4 | r/3 g4/.75 g4/.25 | g4/3 g4/.75 g4/.25 | g4/3 f#4/1 | f#4/2 g4/1 e4 | f#4/2 f#4 | b4/1 r/2 b4/1 | c5/3 a#4/1 | b4/3 b4/1 | c5/3 a#4/1 | g#4/2 r/2',
    raw: MN,
    parts: [
      // 三連符は、和音が変わる所で響きを切る（ペダルを踏みかえる）
      P('三連符', 'felt', 0, 0.56, -0.1, 0.55, function (x) { var a = []; MN[x.i].forEach(function (q) { var k, j, at; for (k = 0; k < q.d; k++) for (j = 0; j < 3; j++) { at = q.b + k + j / 3; a.push([at, q.n[j], Math.max(0.3, Math.min(0.95, q.b + q.d - at + 0.03)), j ? 0.4 : 0.48]); } }); return a; }),
      P('左手', 'felt', 0, 0.5, 0.06, 0.5, function (x) { var a = []; MN[x.i].forEach(function (q) { if (q.bass) { var d = q.d, z = MN[x.i].indexOf(q), nx = MN[x.i][z + 1]; if (nx && !nx.bass) d += nx.d; a.push([q.b, [q.bass, q.bass + 12], d, 0.55]); } }); return a; }, { lo: 1 }),
      P('無重力', 'glass', 0, 0.24, 0, 0.9, function (x) { return MN[x.i].filter(function (q) { return q.b % 2 === 0; }).map(function (q) { return [q.b, [q.n[0], q.n[2]], Math.max(0.9, q.d - 0.05), 0.5]; }); }, { a: 0.8, r: 0.7 }),
      P('旋律', 'piano', 0, 0.62, 0.14, 0.7, gMel({ vel: 0.78, len: 1.1 }), { gate: 'mel' }),
      P('旋律の尾', 'glass', 0, 0.44, 0.24, 0.9, gMel({ vel: 0.6, len: 1.05 }), { gate: 'mel', a: 0.14, r: 1.2 }),
      P('旅人の声', 'child', 0, 0.38, -0.24, 0.7, gMel({ vel: 0.6, len: 1 }), { gate: 'vox' }),
      P('低音', 'lowstr', 3, 0.44, 0, 0.5, function (x) { var a = []; MN[x.i].forEach(function (q) { if (q.bass) a.push([q.b, q.bass < 33 ? q.bass + 12 : q.bass, q.d + 0.1, 0.6]); }); return a; }, { lo: 1, a: 0.4, r: 0.9 }),
      P('弦', 'strings', 5, 0.24, -0.2, 0.7, function (x) { return MN[x.i].map(function (q) { return [q.b, q.n, q.d - 0.04, 0.5]; }); }, { a: 0.5, r: 0.45 }),
      P('こだま', 'harp', 5, 0.24, 0.42, 0.8, function (x) { var a = []; MN[x.i].forEach(function (q) { a.push([q.b + 0.5, q.n[2] + 12, Math.max(0.3, q.d - 0.5), 0.4]); if (q.d >= 2) a.push([q.b + 1.5, q.n[1] + 12, Math.max(0.3, q.d - 1.5), 0.34]); }); return a; }),
      P('遠い鼓動', 'heart', 8, 0.4, 0, 0.4, gPerc([[0, 'heart', 0.6], [0.36, 'heart', 0.36]])),
      P('銀の鐘', 'glock', 8, 0.14, 0.36, 0.9, gMel({ t: 24, vel: 0.5 })),
      // 合唱は和音と同じ高さで、旋律の下に（八度上げると旋律と半音でぶつかる）
      P('合唱', 'choirO', 12, 0.3, 0, 0.8, function (x) { return MN[x.i].map(function (q) { return [q.b, q.n, q.d - 0.04, 0.5]; }); }, { a: 0.6, r: 0.6 })
    ]
  };
  // 十夜 バッハ「前奏曲 ハ長調」。二つの道の間は、半拍ずれた 2 声
  var BW = 'c4 e4 g4 c5 e5|c4 d4 a4 d5 f5|b3 d4 g4 d5 f5|c4 e4 g4 c5 e5|c4 e4 a4 e5 a5|c4 d4 f#4 a4 d5|b3 d4 g4 d5 g5|b3 c4 e4 g4 c5|a3 c4 e4 g4 c5|d3 a3 d4 f#4 c5|g3 b3 d4 g4 b4|g3 bb3 e4 g4 c#5|f3 a3 d4 a4 d5|f3 ab3 d4 f4 b4|e3 g3 c4 g4 c5|e3 f3 a3 c4 f4|d3 f3 a3 c4 f4|g2 d3 g3 b3 f4|c3 e3 g3 c4 e4|c3 g3 bb3 c4 e4|f2 f3 a3 c4 e4|f#2 c3 a3 c4 eb4|ab2 f3 b3 c4 d4|g2 f3 g3 b3 d4|g2 e3 g3 c4 e4|g2 d3 g3 c4 f4|g2 d3 g3 b3 f4|g2 eb3 a3 c4 f#4|g2 e3 g3 c4 g4|g2 d3 g3 c4 f4|g2 d3 g3 b3 f4|c3 e3 g3 c4 e4'.split('|').map(function (s) { return s.split(' ').map(noteNum); });
  var BMEL = (function () { var a = [], i; for (i = 0; i < BW.length; i++) [0, 2].forEach(function (h) { [0, 1, 2, 3, 4, 2, 3, 4].forEach(function (v, n) { a.push({ b: i * 4 + h + n * 0.25, m: BW[i][v], d: 0.25 }); }); }); a.len = BW.length * 4; return a; })();
  SONGS.atom = {
    id: 'atom', key: 'ハ長調', maj: 60, tonic: 60, bpm: 88, meter: 4, bars: 32, intro: 0, g: 1, hook: [0, 4], scale: [0, 2, 4, 5, 7, 9, 11],
    mel: BMEL, raw: BW,
    parts: [
      P('やわらかな鍵', 'felt', 0, 0.42, -0.14, 0.35, function (x) { var q = BW[x.i], a = []; [0, 2].forEach(function (h) { [0, 1, 2, 3, 4, 2, 3, 4].forEach(function (v, n) { a.push([h + n * 0.25, q[v], n < 2 ? 1.9 - n * 0.25 : 0.4, n === 0 ? 0.52 : n === 1 ? 0.42 : 0.3]); }); }); return a; }),
      P('下地', 'strings', 0, 0.2, 0, 0.5, function (x) { var q = BW[x.i]; return [[0, [q[1], q[2], q[4] > 71 ? q[4] - 12 : q[4]], 4.05, 0.5]]; }, { a: 0.6, r: 0.8 }),
      P('旋律', 'piano', 0, 0.6, 0.1, 0.35, function (x) { var q = BW[x.i], a = []; [0, 2].forEach(function (h) { [0, 1, 2, 3, 4, 2, 3, 4].forEach(function (v, n) { a.push([h + n * 0.25, q[v], n < 2 ? 1.9 - n * 0.25 : 0.5, [0.74, 0.6, 0.56, 0.58, 0.68, 0.54, 0.58, 0.64][n]]); }); }); return a; }, { gate: 'mel' }),
      P('旋律の光', 'celesta', 0, 0.26, 0.28, 0.45, function (x) { var q = BW[x.i], a = []; [0, 2].forEach(function (h) { [2, 3, 4, 2, 3, 4].forEach(function (v, n) { a.push([h + 0.5 + n * 0.25, q[v] + 12, 0.4, n % 3 === 2 ? 0.55 : 0.42]); }); }); return a; }, { gate: 'mel' }),
      P('旅人の声', 'child', 0, 0.38, -0.24, 0.5, function (x) { var q = BW[x.i], m = q[4] > 79 ? q[4] - 12 : q[4]; return [[0, m, 3.9, 0.6]]; }, { gate: 'vox', a: 0.1 }),
      // 半拍おくれの 2 声め。次の小節へはみ出す所は、次の小節の和音の音で（前の和音を新しい和音の上に残さない）
      P('もう一つの道', 'celesta', 0, 0.4, 0.6, 0.45, function (x) { var q = BW[x.i], q2 = BW[(x.i + 1) % BW.length], a = []; [0, 2].forEach(function (h) { [0, 1, 2, 3, 4, 2, 3, 4].forEach(function (v, n) { var b = h + n * 0.25 + 0.5, r = b >= 3.999 ? q2 : q; a.push([b, r[v] + (r[v] < 60 ? 12 : 0), 0.4, n % 4 === 0 ? 0.6 : 0.48, { sup: 1 }]); }); }); return a; }, { gate: 'sup' }),
      P('低音', 'bass', 3, 0.62, 0, 0.15, function (x) { var m = BW[x.i][0]; while (m > 48) m -= 12; return [[0, m, 1.9, 0.8], [2, m, 1.8, 0.62]]; }, { lo: 1 }),
      P('チェロ', 'cello', 5, 0.32, -0.3, 0.4, function (x) { var q = BW[x.i], m = q[1]; while (m > 62) m -= 12; return [[0, m, 3.95, 0.6]]; }),
      P('チェンバロ', 'lute', 5, 0.24, 0.4, 0.3, function (x) { var q = BW[x.i], a = [], k; for (k = 0; k < 8; k++) a.push([k * 0.5, q[[4, 2, 3, 2, 4, 3, 2, 3][k]], 0.5, k % 4 ? 0.36 : 0.5]); return a; }),
      P('拍の粒', 'wood', 8, 0.2, 0.3, 0.2, gPerc([[0, 'bdrum', 0.6], [0.5, 'tick', 0.4], [1, 'tock', 0.5], [1.5, 'tick', 0.36], [2, 'bdrum', 0.46], [2.5, 'tick', 0.4], [3, 'tock', 0.5], [3.5, 'tick', 0.4], [3.75, 'tick', 0.24]])),
      P('高い粒', 'glock', 12, 0.2, -0.4, 0.5, function (x) { var q = BW[x.i]; return [[0, q[4] + 12 > 91 ? q[4] : q[4] + 12, 1, 0.5], [2, q[3] + 12, 1, 0.42]]; }),
      P('合唱', 'choir', 12, 0.26, 0, 0.6, function (x) { var q = BW[x.i]; return [[0, [q[2], q[3] > 72 ? q[3] - 12 : q[3]], 4, 0.5]]; }, { a: 0.5, r: 0.8 })
    ]
  };
  // 十一夜 ドヴォルザーク「新世界より」第2楽章（家路）
  SONGS.road = {
    id: 'road', key: '変ニ長調', maj: 61, tonic: 61, bpm: 49, meter: 4, bars: 8, intro: 0, g: 1, hook: [0, 4], ctr: { step: 1, lo: 49, hi: 63 }, scale: [1, 3, 5, 6, 8, 10, 0],
    mel: 'f4/.75 ab4/.25 ab4/1 f4/.75 eb4/.25 db4/1 | eb4/.75 f4/.25 ab4/.75 f4/.25 eb4/2 | f4/.75 ab4/.25 ab4/1 f4/.75 eb4/.25 db4/1 | eb4/.5 f4 eb4/.75 db4/.25 db4/2 | bb4/.75 db5/.25 db5/1 c5/.5 ab4 bb4/1 | bb4/.5 db5 c5 ab4 bb4/2 | f4/.75 ab4/.25 ab4/1 db5/.75 eb5/.25 f5/1 | eb5/.75 db5/.25 eb5/.5 bb4 db5/2',
    ch: 'Db:2 Bbm7:2 Gb6:1 Db/Ab:1 Ab7:2 Db:2 Bbm7:2 Ebm7:1 Ab7:1 Db:2 Bbm:2 Fm7:1 Bbm:1 Gb:1 Fm7:1 Bbm:2 Db:2 Bbm7:1 Db/F:1 Ebm7:1 Gb6:1 Db:2',
    parts: [
      P('弦', 'strings', 0, 0.36, 0, 0.55, gPad({ v: 0.62 }), { a: 0.45, r: 0.8 }),
      P('ピアノ', 'felt', 0, 0.46, -0.16, 0.4, gArp([[0, 0, 0.6], [0.5, 2, 0.4], [1, 3, 0.46], [1.5, 2, 0.36], [2, 0, 0.56], [2.5, 2, 0.4], [3, 3, 0.46], [3.5, 2, 0.36]], { lo: 46, len: 1.2, b: [[0, 0, 0.62], [0.25, 2, 0.36], [0.5, 3, 0.42], [0.75, 4, 0.4], [1, 5, 0.46], [1.25, 4, 0.36], [1.5, 3, 0.38], [1.75, 2, 0.34], [2, 0, 0.6], [2.25, 2, 0.36], [2.5, 3, 0.42], [2.75, 4, 0.4], [3, 5, 0.46], [3.25, 4, 0.36], [3.5, 3, 0.38], [3.75, 2, 0.34]] })),
      P('旋律', 'eh', 0, 0.62, 0.1, 0.5, gMel({ vel: 0.74, len: 1 }), { gate: 'mel', a: 0.07, r: 0.26 }),
      P('旋律のピアノ', 'piano', 0, 0.3, -0.06, 0.4, gMel({ t: 12, vel: 0.5, v: 1 }), { gate: 'mel' }),
      P('旅人の声', 'child', 0, 0.44, -0.2, 0.5, gMel({ vel: 0.66, len: 1 }), { gate: 'vox' }),
      P('低音', 'lowstr', 3, 0.5, 0, 0.25, gBass([[0, 0, 1.98, 0.78], [2, 0, 1.96, 0.7]], { lo: 34 }), { lo: 1, a: 0.1, r: 0.35 }),
      P('チェロ', 'cello', 5, 0.42, 0.26, 0.45, gCtr({ v: 0.64 })),
      P('ティンパニ', 'timp', 8, 0.4, 0, 0.35, gLong(function (x) { return [[0, x.at(0).bass === 1 ? 37 : x.at(0).bass === 10 ? 34 : 44, 2, 0.46], [3.5, 44, 0.5, 0.26], [3.75, 44, 0.4, 0.32]]; }), { lo: 1 }),
      P('ホルン', 'horn', 8, 0.3, -0.3, 0.5, gPad({ n: 2, t: -12, v: 0.6 }), { a: 0.2 }),
      P('シンバル', 'swell', 8, 0.16, 0, 0.4, gPerc([[2.2, 'swell', 0.6]], { every: 2, ph: 1 })),
      P('高い弦', 'violin', 12, 0.34, 0.16, 0.55, gMel({ t: 12, vel: 0.6, len: 1 })),
      P('合唱', 'choir', 12, 0.36, 0, 0.6, gPad({ n: 3, v: 0.6 }), { a: 0.4, r: 0.8 })
    ]
  };
  // 十二夜「蛍の光」。ホ短調の影の中で、断片だけが灯る
  var ALS = 'g4/1.5 g4/.5 g4/1 b4 | a4/1.5 g4/.5 a4/1 b4 | g4/1.5 g4/.5 b4/1 d5 | e5/3 e5/1 | d5/1.5 b4/.5 b4/1 g4 | a4/1.5 g4/.5 a4/1 b4 | g4/1.5 e4/.5 e4/1 d4 | g4/3 e5/1 | d5/1.5 b4/.5 b4/1 g4 | a4/1.5 g4/.5 a4/1 e5 | d5/1.5 b4/.5 b4/1 d5 | e5/3 e5/1 | d5/1.5 b4/.5 b4/1 g4 | a4/1.5 g4/.5 a4/1 b4 | g4/1.5 e4/.5 e4/1 d4 | g4/3 d4/1';
  function ostin(x) { var a = [], k, c, n = x.A.er > 0.45 ? 16 : 8; for (k = 0; k < n; k++) { var b = k * 4 / n; c = x.at(b); a.push([b, bassOf(c.bass, 40) + (k % (n / 4) === n / 8 ? 12 : 0), 0.3, (k % (n / 4) ? 0.42 : 0.62) * (0.8 + 0.4 * x.A.er)]); } return a; }
  SONGS.boss = {
    // 速さは一定（光を拍の上に置くため）。消しゴムが迫る不穏さは、刻みと太鼓と弦のふるえで出す
    id: 'boss', key: 'ホ短調（ト長調へ）', maj: 67, tonic: 64, bpm: 120, meter: 4, bars: 16, intro: 0, g: 1, hook: [0, 8], ctr: { step: 2, lo: 47, hi: 59 }, scale: [4, 6, 7, 9, 11, 0, 2],
    mel: ALS, pick: [{ b: -1, m: 62, d: 1 }],
    ch: 'Em:4 Am:4 Em:2 G/B:2 C:4 Bm:2 Em:2 Am:4 Em:2 C:2 Em:4 G/B:2 Em:2 Am:4 Bm:2 G:2 C:4 Bm:2 Em:2 Am:4 C:2 Am:2 Em:4',
    parts: [
      P('低い弦', 'lowstr', 0, 0.5, 0, 0.3, gBass([[0, 0, 3.96, 0.7]], { lo: 28 }), { lo: 1, a: 0.4, r: 0.6 }),
      P('刻み', 'pizz', 0, 0.5, -0.16, 0.2, ostin),
      P('震える弦', 'strem', 0, 0.26, 0.1, 0.4, gPad({ n: 3, v: 0.6 }), { a: 0.3, r: 0.5 }),
      P('旋律', 'horn', 0, 0.6, 0.06, 0.4, gMel({ vel: 0.74, len: 1 }), { gate: 'mel', a: 0.06 }),
      P('旋律の弦', 'violin', 0, 0.34, -0.1, 0.4, gMel({ t: 12, vel: 0.62, len: 1 }), { gate: 'mel' }),
      P('旅人の声', 'child', 0, 0.42, -0.2, 0.5, gMel({ vel: 0.64 }), { gate: 'vox' }),
      P('低音', 'bass', 3, 0.6, 0, 0.1, gBass([[0, 0, 0.9, 0.8], [1.5, 0, 0.4, 0.6], [2.5, 5, 0.9, 0.7], [3.5, 'n', 0.4, 0.55]], { lo: 28 }), { lo: 1 }),
      P('対旋律', 'cello', 5, 0.4, 0.3, 0.35, gCtr({ v: 0.66 })),
      P('分散', 'harp', 5, 0.3, 0.36, 0.35, gArp([[0, 0, 0.5], [0.5, 1, 0.4], [1, 2, 0.46], [1.5, 3, 0.4], [2, 4, 0.5], [2.5, 3, 0.4], [3, 2, 0.46], [3.5, 1, 0.4]], { lo: 52 })),
      P('太鼓', 'taiko', 0, 0.5, 0, 0.25, function (x) { var e = x.A.er, a = [[0, 60, 1, 0.5 + 0.3 * e, { i: 'taiko' }]]; if (e > 0.2 || x.A.dens >= 8) a.push([1.5, 60, 1, 0.3 + 0.2 * e, { i: 'taikoS' }], [2.5, 60, 1, 0.4 + 0.2 * e, { i: 'taiko' }]); if (e > 0.5 || x.A.dens >= 8) a.push([3, 60, 1, 0.34, { i: 'taikoS' }], [3.25, 60, 1, 0.3, { i: 'taikoS' }], [3.5, 60, 1, 0.42, { i: 'taikoS' }]); return a; }, { lo: 1 }),
      P('小太鼓', 'snare', 8, 0.24, 0.14, 0.2, gPerc([[0.5, 'snare', 0.4], [1, 'snare', 0.6], [1.75, 'snare', 0.3], [2.5, 'snare', 0.4], [3, 'snare', 0.66], [3.5, 'snare', 0.4], [3.75, 'snare', 0.34]])),
      // 影: 消しゴムが近いと、高い所で和音の音がふるえる（ぶつかる音の塊は使わない）
      P('影', 'strem', 0, 0.3, -0.2, 0.5, function (x) { if (x.A.er <= 0.3) return []; return x.ch.map(function (c) { var l = ladder(c, 76); return [c.b, [l[0], l[1]], c.d - 0.05, 0.34 + 0.4 * x.A.er]; }); }, { a: 0.6, r: 0.5, er: 1 }),
      P('合唱', 'choir', 12, 0.34, 0, 0.6, gPad({ n: 3, v: 0.6 }), { a: 0.4, r: 0.8 })
    ]
  };
  SONGS.bossEnd = {
    id: 'bossEnd', key: 'ト長調', maj: 67, tonic: 67, bpm: 100, meter: 4, bars: 5, intro: 0, once: 1, scene: 1, g: 1, hook: [0, 8], scale: [7, 9, 11, 0, 2, 4, 6],
    mel: 'r/3 e5/1 | d5/1.5 b4/.5 b4/1 g4 | a4/1.5 g4/.5 a4/1 b4 | g4/1.5 e4/.5 e4/1 d4 | g4/4', ch: 'G:4 G:2 Em7:2 Am7:2 D7:2 Em7:1 C:1 Am7:1 D7:1 G:4',
    parts: [P('オルゴール', 'mbox', 0, 0.66, 0.1, 0.5, gMel({ t: 12, vel: 0.7 })), P('低い歯', 'mbox', 0, 0.36, -0.2, 0.5, gArp([[0, 0, 0.5], [1, 2, 0.36], [2, 1, 0.42], [3, 2, 0.34]], { lo: 55, len: 2 }))]
  };

  // ==================== 場面の曲 ====================
  var TUNE = K.TUNE || [0, 4, 7, 9, 7, 4, 5, 2, 4, 9, 11, 12];
  function known() { return K.save ? (K.save.ch1 ? 12 : Math.max(0, (K.save.unlocked || 1) - 1)) : 0; }
  // 題名: 主題。十二音めは、終章のあとにだけ鳴る
  SONGS.title = {
    id: 'title', key: 'ニ長調', maj: 62, tonic: 62, bpm: 66, meter: 4, bars: 16, intro: 0, scene: 1, g: 1, ctr: { step: 2, lo: 50, hi: 62 }, scale: [2, 4, 6, 7, 9, 11, 1],
    mel: 'd5/2 f#5 | a5 b5 | a5 f#5 | g5 e5 | f#5 b5 | c#6/4 | r/4 | r/4 | d5/2 f#5 | a5 b5 | a5 f#5 | g5 e5 | f#5 b5 | c#6/4 | r/4 | r/4',
    ch: 'D:4 Bm7 D/F# Em7 GM7 A7 Bm9 GM9:2 A7sus:2 D/F#:4 Bm7 F#m7 Em7 GM7 A7 Bm9 Em7:2 A7sus:2',
    parts: [
      P('オルゴール', 'mbox', 0, 0.62, 0.08, 0.6, function (x) { var a = x.mel(0).map(function (q) { return [q.b, q.m, 2, 0.66]; }); if (x.i === 6 || x.i === 14) { if (known() >= 12) a.push([0, 86, 4, 0.7]); else a.push([0, 78, 3, 0.34], [2, 81, 3, 0.28]); } return a; }),
      P('ピアノ', 'felt', 0, 0.5, -0.14, 0.5, gArp([[0, 0, 0.6], [0.5, 2, 0.4], [1, 3, 0.46], [1.5, 4, 0.4], [2, 5, 0.5], [2.5, 4, 0.38], [3, 3, 0.42], [3.5, 2, 0.36]], { lo: 45, len: 1.6, b: [[0, 0, 0.6], [0.5, 2, 0.4], [1, 4, 0.46], [1.5, 5, 0.4], [2, 6, 0.5], [2.5, 5, 0.38], [3, 4, 0.42], [3.5, 2, 0.36]] })),
      P('弦', 'strings', 0, 0.34, 0, 0.6, gPad({ v: 0.56 }), { a: 1.0, r: 1.2 }),
      P('低音', 'lowstr', 0, 0.36, 0, 0.3, gBass([[0, 0, 3.95, 0.6]], { lo: 38 }), { a: 0.3, r: 0.6 }),
      P('チェロ', 'cello', 0, 0.34, 0.24, 0.5, function (x) { return x.pass || x.i >= 8 ? gCtr({ v: 0.56 })(x) : []; }),
      P('声', 'choirO', 0, 0.3, -0.1, 0.7, function (x) { return x.i >= 8 || x.pass ? gPad({ n: 3, v: 0.5 })(x) : []; }, { a: 1.2, r: 1.4 }),
      P('星', 'glock', 0, 0.16, 0.4, 0.8, function (x) { var l = ladder(x.at(2), 86); return x.i % 2 ? [[2.5, l[1], 2, 0.4], [3.5, l[2], 2, 0.34]] : []; }),
      P('電波', 'glass', 0, 0.14, -0.4, 0.7, function (x) { return x.i % 2 === 0 ? [[3, 86, 0.18, 0.5], [3.4, 86, 0.18, 0.4]] : []; }, { a: 0.01, r: 0.1 })
    ]
  };
  // 夜の机: 時計の針と、オルゴールの「月の光に」
  SONGS.desk = {
    id: 'desk', key: 'ハ長調', maj: 60, tonic: 60, bpm: 60, meter: 4, bars: 16, intro: 0, scene: 1, g: 1, scale: [0, 2, 4, 5, 7, 9, 11],
    mel: 'c5/1 c5 c5 d5 | e5/2 d5 | c5/1 e5 d5 d5 | c5/4 | c5/1 c5 c5 d5 | e5/2 d5 | c5/1 e5 d5 d5 | c5/4 | d5/1 d5 d5 d5 | a4/2 a4 | d5/1 c5 b4 a4 | g4/4 | c5/1 c5 c5 d5 | e5/2 d5 | c5/1 e5 d5 d5 | c5/4',
    ch: 'C:3 G/B:1 Am7:2 G:2 F:1 C/G:1 G7:2 C:4 C:3 G/B:1 C/E:2 G:2 Am:2 G7:2 C:4 G:4 Dm7:4 G/B:2 Em7:1 D7/F#:1 G:4 Am:3 G/B:1 C:2 G:2 F:1 C/G:1 G7:2 C:4',
    parts: [
      P('オルゴール', 'mbox', 0, 0.6, 0.12, 0.45, gMel({ t: 12, vel: 0.62 })),
      P('低い歯', 'mbox', 0, 0.4, -0.16, 0.45, gArp([[0, 0, 0.5], [1, 2, 0.34], [2, 1, 0.42], [3, 2, 0.32]], { lo: 55, len: 2 })),
      P('下地', 'strings', 0, 0.18, 0, 0.5, gPad({ n: 3, v: 0.5 }), { a: 1.0, r: 1.2 }),
      P('時計', 'tick', 0, 0.2, 0.36, 0.2, gPerc([[0, 'tick', 0.5], [1, 'tock', 0.44], [2, 'tick', 0.5], [3, 'tock', 0.44]]))
    ]
  };
  // 宇宙: 広く、さびしい。拍はない
  SONGS.space = {
    id: 'space', key: 'ニ（開いた五度）', maj: 62, tonic: 62, bpm: 60, meter: 4, bars: 8, intro: 0, scene: 1, g: 1, scale: [2, 4, 6, 7, 9, 11, 1],
    mel: 'a4/3 f#5/1 | r/4 | d5/3 e5/1 | r/4 | f#4/3 b4/1 | r/4 | c#5/4 | r/4', ch: 'Dsus2:8 BbM7:8 GM9:8 A7:8',
    parts: [
      P('遠い声', 'choirO', 0, 0.4, 0, 0.9, function (x) { return x.i % 2 ? [] : [[0, x.at(0).vo.slice(-3), 8.2, 0.55]]; }, { a: 2.4, r: 2.6 }),
      P('底', 'lowstr', 0, 0.4, 0, 0.6, function (x) { return x.i % 2 ? [] : [[0, [bassOf(x.at(0).bass, 31), bassOf(x.at(0).bass, 31) + 7], 8.2, 0.55]]; }, { a: 2.0, r: 2.4 }),
      P('ピアノ', 'felt', 0, 0.56, 0.1, 0.95, gMel({ vel: 0.6, len: 1.4 })),
      P('ガラス', 'glass', 0, 0.3, -0.3, 0.95, function (x) { return x.i % 2 ? [[1, x.at(0).vo[x.at(0).vo.length - 1] + 12, 3, 0.5]] : []; }, { a: 1.2, r: 2.0 }),
      P('電波', 'glass', 0, 0.16, 0.36, 0.8, gLong(function () { return [[0.4, 86, 0.16, 0.5], [0.8, 86, 0.16, 0.38]]; }), { a: 0.01, r: 0.1 })
    ]
  };
  // 終章の山場。1 小節 2.1 秒。十二の文字（3.2 秒から 2.1 秒ごと）が、そのまま主題になる。最後の一音の前で息を止める
  var RT = 60 / 2.1 * 4, RCH = 'D5:4 D D/F# F#m/A G/B A/C# Bm/D Em7 A7sus Bm GM7 A7 A7 D', RN = [62, 66, 69, 71, 69, 66, 67, 64, 66, 71, 73, 74];
  function rn(x) { return x.i - 1; }
  SONGS.reentry = {
    id: 'reentry', key: 'ニ長調', maj: 62, tonic: 62, bpm: RT, meter: 4, bars: 14, intro: 0, once: 1, scene: 1, lead: 1.1, g: 1, scale: [2, 4, 6, 7, 9, 11, 1],
    mel: 'r/4 | d4/4 f#4 a4 b4 a4 f#4 g4 e4 f#4 b4 c#5 | c#5/4 | r/4', ch: RCH,
    parts: [
      P('底の弦', 'lowstr', 0, 0.5, 0, 0.4, gBass([[0, 0, 4.0, 0.7]], { lo: 33 }), { a: 0.5, r: 0.5 }),
      P('風', 'choirO', 0, 0.28, 0, 0.7, function (x) { return x.i < 13 ? gPad({ n: 3, v: 0.4 + 0.03 * x.i })(x) : []; }, { a: 0.8, r: 0.8 }),
      P('鼓動', 'heart', 0, 0.5, 0, 0.2, function (x) { return x.i < 5 ? [[0, 60, 1, 0.6, { i: 'heart' }], [0.7, 60, 1, 0.4, { i: 'heart' }]] : []; }),
      P('ピアノ', 'piano', 0, 0.5, -0.16, 0.5, function (x) { var k, a = [], c = x.at(0), l = ladder(c, 50), n = x.i < 3 ? 0 : x.i < 7 ? 8 : x.i < 13 ? 16 : 0; for (k = 0; k < n; k++) a.push([k * 4 / n, l[[0, 2, 3, 4, 5, 4, 3, 2][k % 8]], 0.8, (k % 4 ? 0.36 : 0.5) + 0.016 * x.i]); return a; }),
      P('刻む弦', 'strings', 0, 0.3, 0.14, 0.35, function (x) { if (x.i < 4 || x.i > 12) return []; var k, a = [], v = x.at(0).vo; for (k = 0; k < 8; k++) a.push([k * 0.5, [v[1], v[v.length - 1]], 0.42, (k % 2 ? 0.4 : 0.56) + 0.02 * x.i]); return a; }, { a: 0.03, r: 0.1 }),
      P('主題の笛', 'eh', 0, 0.4, 0.1, 0.5, function (x) { var n = rn(x); return n >= 1 && n < 4 ? [[0, RN[n], 3.9, 0.66]] : []; }),
      P('主題の弦', 'violin', 0, 0.46, -0.1, 0.5, function (x) { var n = rn(x); return n >= 3 && n <= 10 ? [[0, RN[n] + 12, n === 10 ? 7.2 : 3.95, 0.6 + 0.03 * n]] : []; }),
      P('主題のホルン', 'horn', 0, 0.5, 0.2, 0.5, function (x) { var n = rn(x); return n >= 5 && n <= 10 ? [[0, RN[n], n === 10 ? 7.2 : 3.95, 0.66 + 0.03 * n]] : []; }),
      P('主題の合唱', 'choir', 0, 0.5, 0, 0.6, function (x) { var n = rn(x); return n >= 7 && n <= 10 ? [[0, [RN[n], RN[n] + 12], n === 10 ? 7.2 : 3.95, 0.7]] : []; }, { a: 0.2 }),
      P('チェロ', 'cello', 0, 0.44, 0.28, 0.4, function (x) { if (x.i < 3 || x.i > 12) return []; var v = x.at(0).vo, n = rn(x); return [[0, v[0], 1.9, 0.6], [2, n % 2 ? v[1] : v[0], 1.9, 0.56]]; }),
      P('ティンパニ', 'timp', 0, 0.6, 0, 0.35, function (x) { var a = [], k, t = [2, 6, 7, 4].indexOf(x.at(0).bass) >= 0 ? 38 : 45; if (x.i < 6 || x.i > 12) return a; a.push([0, t, 2, 0.6 + 0.02 * x.i]); if (x.i >= 9) a.push([2, t, 1, 0.44], [3, t, 1, 0.5], [3.5, t, 1, 0.5]); if (x.i >= 11) for (k = 0; k < (x.i === 12 ? 8 : 16); k++) a.push([k * 0.25, 45, 0.5, 0.2 + 0.03 * k]); return a; }),
      P('太鼓', 'taiko', 0, 0.5, 0, 0.25, function (x) { return x.i >= 8 && x.i <= 12 ? [[0, 60, 1, 0.8, { i: 'taiko' }], [1.5, 60, 1, 0.4, { i: 'taikoS' }], [2, 60, 1, 0.5, { i: 'taiko' }], [3, 60, 1, 0.5, { i: 'taikoS' }], [3.5, 60, 1, 0.56, { i: 'taikoS' }]].filter(function (q) { return x.i < 12 || q[0] < 2; }) : []; }),
      P('シンバル', 'cym', 0, 0.34, 0, 0.4, function (x) { var a = []; if (x.i === 5 || x.i === 9 || x.i === 11) a.push([0, 60, 1, 0.6, { i: 'cym' }]); if (x.i === 4 || x.i === 8 || x.i === 10) a.push([0.1, 60, 1, 0.5, { i: 'swell' }]); if (x.i === 12) a.push([0, 60, 1, 0.8, { i: 'swell' }]); return a; }),
      P('鐘', 'glock', 0, 0.2, 0.4, 0.6, function (x) { if (x.i < 6 || x.i > 12) return []; var l = ladder(x.at(0), 86); return [[0.5, l[0], 1, 0.4], [1.5, l[1], 1, 0.4], [2.5, l[2], 1, 0.42], [3.5, l[1], 1, 0.4]]; }),
      P('息', '', 0, 0, 0, 0, function (x) { return x.i === 12 ? [[2, 0, 0, 1, { fn: function (d, t) { d.cut(t); } }]] : []; })
    ]
  };
  // 朝: ピアノ一本から
  SONGS.morning = {
    id: 'morning', key: 'ニ長調', maj: 62, tonic: 62, bpm: 70, meter: 4, bars: 16, intro: 0, scene: 1, g: 1, ctr: { step: 2, lo: 50, hi: 62 }, scale: [2, 4, 6, 7, 9, 11, 1],
    mel: 'd5/2 f#5/1 a5 | b5/3 a5/1 | f#5/2 g5/1 e5 | f#5/4 | b5/2 a5/1 f#5 | g5/3 e5/1 | f#5/1 e5 d5 e5 | a4/4 | d5/2 f#5/1 a5 | b5/3 a5/1 | f#5/2 g5/1 e5 | f#5/2 b5 | c#6/3 b5/1 | a5/2 f#5 | e5/1 f#5 e5 d5 | d5/4',
    ch: 'D:4 G/D D:2 A7/C#:2 D:4 Bm7 Em7 G:2 A7sus:2 A7:4 D G6 D/F#:2 A7/E:2 D:2 Bm7:2 A/C#:4 D:2 Bm7:2 G:1 A7:1 A7sus:2 D:4',
    parts: [
      P('ピアノの歌', 'piano', 0, 0.56, 0.06, 0.45, gMel({ vel: 0.6, len: 1.1 })),
      P('左手', 'felt', 0, 0.5, -0.14, 0.4, gArp([[0, 0, 0.56], [0.5, 2, 0.36], [1, 3, 0.42], [1.5, 2, 0.34], [2, 4, 0.46], [2.5, 3, 0.34], [3, 2, 0.4], [3.5, 3, 0.32]], { lo: 43, len: 1.4 })),
      P('弦', 'strings', 0, 0.32, 0, 0.5, function (x) { return x.pass || x.i >= 8 ? gPad({ v: 0.56 })(x) : []; }, { a: 0.8, r: 1.0 }),
      P('チェロ', 'cello', 0, 0.34, 0.24, 0.45, function (x) { return x.pass || x.i >= 10 ? gCtr({ v: 0.56 })(x) : []; }),
      P('笛', 'flute', 0, 0.28, 0.3, 0.5, function (x) { return x.pass ? gMel({ vel: 0.5, len: 1 })(x) : []; }),
      P('低音', 'lowstr', 0, 0.34, 0, 0.3, function (x) { return x.pass || x.i >= 8 ? gBass([[0, 0, 3.9, 0.6]], { lo: 38 })(x) : []; }, { a: 0.3, r: 0.6 })
    ]
  };
  // 打ち上げ: 上へ動かすまで待ち、飛び立つと主題が開いて終わる
  SONGS.launch = {
    id: 'launch', key: 'ニ長調', maj: 62, tonic: 62, bpm: 112, meter: 4, bars: 12, intro: 0, once: 1, scene: 1, wait: [1, 3], g: 1, scale: [2, 4, 6, 7, 9, 11, 1],
    mel: 'r/4 | r/4 | d4/1 f#4 a4 b4 | a4 f#4 g4 e4 | f#4 b4 c#5/2 | d5/4 | d5/1 f#5 a5 b5 | a5 f#5 g5 e5 | f#5 b5 c#6/2 | d6/4 | r/4 | r/4',
    ch: 'Dsus2:4 Dsus2 D:2 Bm7:2 D/F#:2 Em7:2 GM7:2 A7:2 Dadd9:4 D:2 Bm7:2 D/F#:2 Em7:2 GM7:2 A7:2 Dadd9:4 G6:2 Dadd9:2 Dadd9:4',
    parts: [
      P('刻み', 'strings', 0, 0.3, -0.1, 0.35, function (x) { if (x.i > 9) return []; var k, a = [], v = x.at(0).vo; for (k = 0; k < 8; k++) { v = x.at(k * 0.5).vo; a.push([k * 0.5, [v[k % 2], v[2]], 0.4, (k % 2 ? 0.4 : 0.54) + 0.02 * x.i]); } return a; }, { a: 0.03, r: 0.1 }),
      P('底', 'lowstr', 0, 0.46, 0, 0.3, gBass([[0, 0, 1.95, 0.7], [2, 0, 1.95, 0.64]], { lo: 36 }), { a: 0.08, r: 0.4 }),
      P('ピアノ', 'piano', 0, 0.44, -0.2, 0.4, gArp([[0, 0, 0.6], [0.5, 2, 0.42], [1, 3, 0.5], [1.5, 4, 0.42], [2, 5, 0.54], [2.5, 4, 0.42], [3, 3, 0.5], [3.5, 4, 0.42]], { lo: 50, len: 0.9 })),
      P('主題のホルン', 'horn', 0, 0.56, 0.16, 0.45, function (x) { return x.i < 6 ? gMel({ vel: 0.8, len: 1 })(x) : gMel({ vel: 0.8, len: 1, t: -12 })(x); }, { a: 0.04 }),
      P('主題の弦', 'violin', 0, 0.5, -0.06, 0.5, function (x) { return x.i >= 6 ? gMel({ vel: 0.8, len: 1 })(x) : []; }),
      P('主題の鐘', 'glock', 0, 0.26, 0.3, 0.6, function (x) { return x.i >= 6 ? gMel({ vel: 0.6, t: 0 })(x) : gMel({ vel: 0.5, t: 24 })(x); }),
      P('合唱', 'choir', 0, 0.46, 0, 0.6, function (x) { return x.i >= 5 ? gPad({ v: 0.62 })(x) : []; }, { a: 0.3, r: 1.0 }),
      P('ティンパニ', 'timp', 0, 0.5, 0, 0.35, function (x) { var a = [], k; if (x.i < 2) return a; if (x.i <= 10) a.push([0, 38, 2, 0.66]); if (x.i === 4 || x.i === 8 || x.i === 1) for (k = 0; k < 8; k++) a.push([2 + k * 0.25, 45, 0.5, 0.3 + 0.05 * k]); return a; }),
      P('太鼓', 'taiko', 0, 0.4, 0, 0.2, function (x) { return x.i >= 2 && x.i <= 9 ? [[0, 60, 1, 0.8, { i: 'taiko' }], [1, 60, 1, 0.44, { i: 'snare' }], [2, 60, 1, 0.6, { i: 'taiko' }], [2.5, 60, 1, 0.3, { i: 'snare' }], [3, 60, 1, 0.5, { i: 'snare' }]] : []; }),
      P('シンバル', 'cym', 0, 0.3, 0, 0.4, function (x) { return x.i === 2 || x.i === 6 || x.i === 9 ? [[0, 60, 1, 0.7, { i: 'cym' }]] : x.i === 1 || x.i === 5 || x.i === 8 ? [[0.2, 60, 1, 0.5, { i: 'swell' }]] : []; }),
      P('終わりの和音', 'harp', 0, 0.5, -0.1, 0.6, function (x) { return x.i === 9 || x.i === 11 ? [[0, [50, 57, 62, 66, 69, 74, 76, 81], 4, 0.6]] : []; }, { strum: 0.05 })
    ]
  };
  // 絵が完成する間。五度だけの持続（どの音が重なっても、ぶつからない）
  SONGS.clear = {
    id: 'clear', key: '（その夜の主音）', maj: 60, tonic: 60, bpm: 60, meter: 4, bars: 4, intro: 0, scene: 1, g: 1, scale: [0, 2, 4, 5, 7, 9, 11], mel: 'r/16', ch: 'C5:16',
    parts: [
      P('持続', 'strings', 0, 0.3, 0, 0.6, function (x) { var t = x.A.clearKey(); return x.i % 2 ? [] : [[0, [t - 12, t - 5], 8.3, x.pass ? 0.4 : 0.5]]; }, { a: 1.4, r: 1.8 }),
      P('声', 'choirO', 0, 0.26, 0, 0.7, function (x) { var t = x.A.clearKey(); return x.i % 2 ? [[0, [t, t + 7], 7, 0.4]] : []; }, { a: 2.0, r: 2.2 }),
      P('粒', 'mbox', 0, 0.2, 0.3, 0.7, function (x) { var t = x.A.clearKey(); return x.pass && x.i === 1 ? [[0, t + 12, 3, 0.4], [1, t + 19, 3, 0.36], [2, t + 24, 3, 0.36]] : []; })
    ]
  };
  // 旅人の声（門 'vox'）は、曲の旋律ではなく、足もとの線（lag 秒前に点が描いた線）を歌う（A.voxStep）。
  // 声部そのものは、旅人の声の通り道（定位・響き・門）として残す。前の作り方は gen0 にとっておく
  Object.keys(SONGS).forEach(function (id) { SONGS[id].parts.forEach(function (p) { if (p.o.gate === 'vox') { p.gen0 = p.gen; p.gen = function () { return []; }; } }); });
  // 曲の下ごしらえ
  function prep(s) {
    if (s.ok) return s; s.ok = true; s.len = s.bars * s.meter; s.mels = (typeof s.mel === 'string' || s.mel.len ? [s.mel] : s.mel).map(function (t) { return typeof t === 'string' ? mel(t) : t; });
    if (s.raw === GYB) s.chs = [s.raw.map(function (q, i) { return { b: i * 3, d: 3, n: 'raw', root: q[0] % 12, bass: q[0] % 12, pcs: uniq([q[0] % 12].concat(q[1].map(function (m) { return m % 12; }))), vo: q[1].slice() }; })];
    else if (s.raw === BW) s.chs = [s.raw.map(function (q, i) { return { b: i * 4, d: 4, n: 'raw', root: q[0] % 12, bass: q[0] % 12, pcs: uniq(q.map(function (m) { return m % 12; })), vo: q.slice(1) }; })];
    else if (s.raw === MN) { var l = []; MN.forEach(function (bar, i) { var bs = 0; bar.forEach(function (q) { if (q.bass) bs = q.bass; l.push({ b: i * 4 + q.b, d: q.d, n: 'raw', root: bs % 12, bass: bs % 12, pcs: uniq([bs % 12].concat(q.n.map(function (m) { return m % 12; }), q.x == null ? [] : [q.x])), vo: q.n.slice() }); }); }); s.chs = [l]; }
    else s.chs = [].concat(s.ch).map(chords);
    // 和音の積み方は、その間に鳴る旋律のいちばん低い音より下に収める（同じ高さで旋律の経過の音とぶつけない）
    s.chs.forEach(function (c, ci) { c.len = c.len || s.len; if (s.raw) return; var pv = null, ml = s.mels[Math.min(ci, s.mels.length - 1)]; c.forEach(function (q) { var n = 4, hi = s.padHi || padCeil(ml, q); q.vo = voicing(q, pv, hi - 20, hi, n); pv = q.vo.length === n ? q.vo : null; }); });
    s.ctrs = s.ctr ? s.chs.map(function (c, i) { return counter(c, s.mels[Math.min(i, s.mels.length - 1)], s.ctr); }) : null;
    return s;
  }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  function padCeil(ml, q) { var lo = 99; ml.forEach(function (m) { if (m.b < q.b + q.d - 1e-6 && m.b + m.d > q.b + 1e-6) lo = Math.min(lo, m.m); }); return lo > 90 ? 71 : clamp(lo - 2, 56, 71); }

  // ==================== 面の時刻と曲の拍 ====================
  // 曲の速さが一定か、面の進み（時刻÷goal）だけで決まるので、面の時刻から曲の拍が一つに決まる。
  // 拍 0 は曲の 1 小節めの頭（前奏は負の拍）。光はこの拍の格子に置き、曲はこの対応で面の時計に合わせる
  function bpmAt(s, goal, st) { var b = s.bpm; return typeof b === 'function' ? b({ prog: clamp(st / goal, 0, 1), er: 0, tempo: 1, dens: 0, light: 1 }) : b; }
  function TMap(s, goal, t0) {
    var i, n, b = 0; this.s = s; this.meter = s.meter; this.first = -(s.intro || 0) * s.meter;
    if (typeof s.bpm !== 'function') { this.k = 60 / s.bpm; this.spb0 = this.k; }
    else { this.lo = -12; this.dt = 0.01; n = Math.ceil((goal + 80 - this.lo) / this.dt) + 1; this.B = new Float64Array(n); for (i = 0; i < n; i++) { this.B[i] = b; b += bpmAt(s, goal, this.lo + i * this.dt) / 60 * this.dt; } this.k0 = 60 / bpmAt(s, goal, this.lo); this.k1 = 60 / bpmAt(s, goal, this.lo + (n - 1) * this.dt); this.spb0 = 60 / bpmAt(s, goal, 0); }
    // 格子のこまかさ: 半拍（遅い曲は四分の一拍）。どれも 0.42 秒以内
    this.unit = this.spb0 * 0.5 <= 0.42 ? 0.5 : 0.25; this.setT0(t0);
  }
  TMap.prototype.setT0 = function (t0) { this.t0 = t0; if (!this.k) { this.off = 0; this.off = this.beat(t0); } return this; };
  TMap.prototype.beat = function (st) { if (this.k) return (st - this.t0) / this.k; var B = this.B, x = (st - this.lo) / this.dt, i = Math.floor(x), L = B.length - 1; if (i < 0) return B[0] + (st - this.lo) / this.k0 - this.off; if (i >= L) return B[L] + (st - this.lo - L * this.dt) / this.k1 - this.off; return B[i] + (B[i + 1] - B[i]) * (x - i) - this.off; };
  TMap.prototype.time = function (b) { if (this.k) return this.t0 + b * this.k; var B = this.B, w = b + this.off, lo = 0, hi = B.length - 1, m; if (w <= B[0]) return this.lo + (w - B[0]) * this.k0; if (w >= B[hi]) return this.lo + hi * this.dt + (w - B[hi]) * this.k1; while (hi - lo > 1) { m = (lo + hi) >> 1; if (B[m] <= w) lo = m; else hi = m; } return this.lo + (lo + (w - B[lo]) / (B[hi] - B[lo])) * this.dt; };
  TMap.prototype.spb = function (b) { return this.k || (this.time(b + 0.125) - this.time(b - 0.125)) * 4; };
  // いちばん近い格子の点 {b 拍, t 面の時刻}
  TMap.prototype.snap = function (st) { var b = Math.round(this.beat(st) / this.unit) * this.unit; return { b: b, t: this.time(b) }; };
  // 光の時刻（そろえる前の元の時刻）。音のある光（六夜の旋律そのもの）は動かさないので数えない
  function starTimes(stage) { return (stage.stars || []).filter(function (s) { return !(s[2] && s[2].note != null); }).map(function (s) { return s._t0 != null ? s._t0 : s[0]; }); }
  // 光の動く量がいちばん小さくなる位相（曲の 1 拍めの頭を、面の 0.2 秒から 1 拍の間で探す）。拍の頭に乗る光を少しだけ好む
  function bestPhase(m, ts, lo, span) {
    var best = lo, bc = 1e18, T, c, i, b, q, d; for (T = lo; T < lo + span - 1e-9; T += 0.005) { m.setT0(T); c = 0; for (i = 0; i < ts.length; i++) { b = m.beat(ts[i]); q = Math.round(b / m.unit) * m.unit; d = m.time(q) - ts[i]; c += d * d + (Math.abs(q - Math.round(q)) > 1e-6 ? 0.0006 : 0); } if (c < bc - 1e-12) { bc = c; best = T; } }
    m.setT0(best); return best;
  }
  // 面の曲の並び: [{id, from, until, map}]。十二夜は、終わりの 8 秒前からあとの最初の小節の頭で、オルゴールの「蛍の光」へ
  function Plan(stage) {
    var goal = stage.goal || 40, sg9 = stage.song || stage.theme, id = stage.boss ? 'boss' : SONGS[sg9] && !SONGS[sg9].scene ? sg9 : 'ash', s = SONGS[id], m, ts = starTimes(stage), t0, sw;
    m = new TMap(s, goal, 0);
    if (s.locked) m.setT0(s.locked.t0);
    else { t0 = bestPhase(m, stage.boss ? ts.filter(function (t) { return t < goal - 8.5; }) : ts, 0.2 + (s.intro || 0) * s.meter * m.spb0, m.spb0); void t0; }
    this.segs = [{ id: id, from: -1e9, map: m, plan: this }];
    if (stage.boss && SONGS.bossEnd) { sw = m.time(Math.ceil(m.beat(goal - 8) / s.meter - 1e-6) * s.meter); this.segs[0].until = sw; this.segs.push({ id: 'bossEnd', from: sw, map: new TMap(SONGS.bossEnd, goal, sw), plan: this }); }
  }
  Plan.prototype.at = function (st) { var i, g = this.segs[0]; for (i = 1; i < this.segs.length; i++) if (st >= this.segs[i].from - 1e-6) g = this.segs[i]; return g; };
  Plan.prototype.snap = function (st) { return this.at(st).map.snap(st); };

  // ==================== 曲を流す機械（一曲＝一台） ====================
  // 夜ごとの釣り合い（dB）[旋律, 伴奏]。遊んでいる間に声部ごとの出口で測った「旋律 − 伴奏ぜんぶ」が、0 dB 前後になるように（旋律をはっきり聞かせる）。
  // 旋律は「旋律」と、それを重ねる声部（旋律の笛など）。伴奏は、門のない声部。測った値は 2026-11-28 の mel_probe（直す前: 一夜 -2.0・二夜 -4.3・四夜 -3.1・五夜 -5.7・七夜 -9.6・八夜 -0.3・九夜 -8.5・十一夜 -7.8）
  var MIXB = { ash: [2, 0], slope: [3, -1.5], forest: [0, 0], wave: [2.5, -1], greek: [4, -2], rope: [5, -4.5], star: [0.5, 0], moon: [5, -3.5], atom: [0, 0], road: [4.5, -3.5], boss: [5, -3] };
  function Deck(A, song, o) {
    o = o || {}; prep(song); this.A = A; this.s = song; var c = A.ctx, self = this; this.q = []; this.gn = null; this.hb = 0; this.ht = 0; this.dead = false; this.done = false; this.shift = 0; this.chQ = []; this.born = c.currentTime;
    this.out = c.createGain(); this.wet = c.createGain(); this.out.connect(A.bgmIn); this.wet.connect(A.bgmWet);
    this.parts = song.parts.map(function (d) {
      var p = { d: d, tv: -1, inn: c.createGain(), lay: c.createGain() }, pan = c.createStereoPanner ? c.createStereoPanner() : c.createGain(), snd = c.createGain(), bal = MIXB[song.id] || song.mixb, bd = !bal ? 0 : d.o.gate === 'mel' ? bal[0] : !d.o.gate ? bal[1] : 0; p.inn.gain.value = d.g * Math.pow(10, bd / 20); p.lay.gain.value = 0; if (pan.pan) pan.pan.value = d.p; snd.gain.value = d.r;
      p.inn.connect(p.lay); p.lay.connect(pan); pan.connect(d.o.old ? A.oldIn : self.out); if (!d.o.old) { pan.connect(snd); snd.connect(self.wet); }
      return p;
    });
    // 線の音の通り道（面の曲だけ）。点の音は右（「いま」の線の側）、二つめの点はもう少し右。旅人の声は「旅人の声」の声部をそのまま使う（定位・響き・門）
    this.vox = null; this.pen = null; if (!song.scene) { this.parts.forEach(function (p) { if (p.d.o.gate === 'vox') self.vox = p; }); this.pen = [0.3, 0.46].map(function (pv) { var q = { inn: c.createGain(), lay: c.createGain(), tv: -1 }, pn = c.createStereoPanner ? c.createStereoPanner() : c.createGain(), sn = c.createGain(); q.lay.gain.value = 0; if (pn.pan) pn.pan.value = pv; sn.gain.value = 0.35; q.inn.connect(q.lay); q.lay.connect(pn); pn.connect(self.out); pn.connect(sn); sn.connect(self.wet); return q; }); }
  }
  var D = Deck.prototype;
  D.bpm = function () { var b = this.s.bpm; return (typeof b === 'function' ? b(this.A) : b) * (this.s.scene ? 1 : this.A.tempo); };
  D.start = function (beat, at) { var s = this.s; this.hb = beat; this.ht = at; this.gn = Math.floor(beat / s.meter + 1e-6); this.q = []; this.skipTo = beat; this.layers(true); };
  D.fade = function (sec) { if (this.dead) return; var t = this.A.ctx.currentTime, self = this; this.dead = true; [this.out.gain, this.wet.gain].forEach(function (g) { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + sec); }); this.killAt = t + sec + 0.4; if (this.s.locked || this.hasOld()) this.parts.forEach(function (p) { p.lay.gain.cancelScheduledValues(t); p.lay.gain.setTargetAtTime(0, t, sec / 3); }); void self; };
  D.hasOld = function () { return this.parts.some(function (p) { return p.d.o.old; }); };
  D.kill = function () { try { this.out.disconnect(); this.wet.disconnect(); this.parts.forEach(function (p) { p.inn.disconnect(); p.lay.disconnect(); }); (this.pen || []).forEach(function (q) { q.inn.disconnect(); q.lay.disconnect(); }); } catch (e) { void e; } };
  // 息を止めるように切る
  D.cut = function (t) { var A = this.A, c = A.ctx; [this.out.gain, this.wet.gain].forEach(function (g) { g.setValueAtTime(1, t); g.linearRampToValueAtTime(0.0001, t + 0.03); }); A.revRet.gain.setValueAtTime(A.revLv, t); A.revRet.gain.linearRampToValueAtTime(0.02, t + 0.07); A.revRet.gain.setValueAtTime(0.02, t + 0.34); A.revRet.gain.linearRampToValueAtTime(A.revLv, t + 0.44); this.done = true; void c; };
  D.varNow = function (pass) { var s = this.s, A = this.A; if (s.scene) return pass % 2; return pass % 2 === 1 || A.prog >= (s.vAt || 0.5) ? 1 : 0; };
  D.ctxOf = function (n) {
    var s = this.s, A = this.A, i = ((n % s.bars) + s.bars) % s.bars, pass = Math.floor(n / s.bars), v = this.varNow(Math.max(0, pass)), chs = s.chs[Math.min(v, s.chs.length - 1)], ml = s.mels[Math.min(v, s.mels.length - 1)], b0 = i * s.meter, b1 = b0 + s.meter, self = this;
    var x = { A: A, s: s, n: n, i: i, pass: pass, v: v, pk: !s.scene && A.prog > 0.85, ch: [] };
    chs.forEach(function (c) { var a = Math.max(c.b, b0), z = Math.min(c.b + c.d, b1); if (z > a + 1e-6) x.ch.push({ b: a - b0, d: z - a, pcs: c.pcs, root: c.root, bass: c.bass, vo: c.vo, n: c.n }); });
    x.at = function (b) { return chAt(chs, b0 + b); };
    x.next = function (b) { var c = chAt(chs, b0 + b), k = chs.indexOf(c); return chs[(k + 1) % chs.length]; };
    x.mel = function (delay) { var a = [], ab = n * s.meter - delay, k, q, sb; if (n < 0 && s.pick && !delay) { s.pick.forEach(function (p) { var r = p.b + (0 - n) * s.meter; if (r >= 0 && r < s.meter) a.push({ b: r, m: p.m, d: p.d }); }); return a; } if (ab < 0) { if (ab + s.meter <= 0) return a; } sb = ((ab % s.len) + s.len) % s.len; for (k = 0; k < ml.length; k++) { q = ml[k].b - sb; if (q < 0) q += s.len; if (q < s.meter - 1e-6 && ab + q >= -1e-6) a.push({ b: q, m: ml[k].m, d: ml[k].d }); } a.sort(function (p, r) { return p.b - r.b; }); return a; };
    x.ctr = function () { var cl = s.ctrs && s.ctrs[Math.min(v, s.ctrs.length - 1)]; return cl ? cl.filter(function (q) { return q.b >= b0 - 1e-6 && q.b < b1 - 1e-6; }).map(function (q) { return { b: q.b - b0, m: q.m, d: q.d }; }) : []; };
    void self; return x;
  };
  D.genBar = function (n) {
    var s = this.s, self = this, src = n - this.shift; if (s.wait && src === s.wait[0] + 1 && !this.A.lift && this.shift < s.wait[1]) { this.shift++; src--; }
    if (s.once && src >= s.bars) { this.done = true; return; } var x = this.ctxOf(src), b0 = n * s.meter; if (n < 0) x.intro = true;
    this.parts.forEach(function (p) { var L; if (x.intro && (p.d.o.gate || p.d.n === '旋律の骨') && !s.pick) return; L = p.d.gen(x) || []; L.forEach(function (e) { self.q.push({ b: b0 + e[0], p: p, m: e[1], d: e[2], v: e[3], o: e[4] || null, x: x }); }); });
    x.ch.forEach(function (c) { self.q.push({ b: b0 + c.b, ch: c }); }); this.q.sort(function (a, b) { return a.b - b.b; });
  };
  // 一パートの入り切り。光を続けて拾うほど増える
  D.layers = function (hard) {
    var A = this.A, s = this.s, t = A.ctx.currentTime, dens = A.dens; this.parts.forEach(function (p) {
      // 旋律（名前が「旋律」）はいつも小さく鳴る。光を拾うと大きくなり、重ねの声部（旋律の笛など）が加わる
      var o = p.d.o, v = 1, main = p.d.n === '旋律'; if (!s.scene) { if (o.gate === 'mel') v = main ? A.gateV.mel : A.gateV.mel2; else if (o.gate === 'vox') v = A.gateV.vox; else if (o.gate === 'sup') v = SUP.on; else if (o.gate === 'mom') v = A.momOn || 0; else v = dens >= p.d.L ? 1 : 0; if (o.heard && !A.heard) v = 0; if (s.locked && p.d.o.old && A.heard) v *= 0.45; if (A.darkK && !o.lo && !(main && o.gate === 'mel')) v = 0; }
      if (v !== p.tv || hard) { var up = v > p.tv; p.lay.gain.cancelScheduledValues(t); p.lay.gain.setTargetAtTime(v, t, o.gate ? (up ? 0.025 : 0.22) : up ? 0.22 : 0.5); p.tv = v; }
    });
    // 点の音: いつも開いている。暗い間は、ほかの声部と同じく消す
    if (this.pen) { var pv = A.darkK ? 0 : 1; this.pen.forEach(function (q) { if (pv !== q.tv || hard) { q.lay.gain.cancelScheduledValues(t); q.lay.gain.setTargetAtTime(pv, t, pv > q.tv ? 0.03 : 0.22); q.tv = pv; } }); }
  };
  D.tick = function (now) {
    if (this.killAt) { if (now > this.killAt) this.kill(); return; } var s = this.s, A = this.A, q = 0.25, e; if (this.done) return; this.layers(false);
    // 面の曲は、面の時計（A.sclk）に合わせて流す。時計が止まったら（一時停止など）、六夜はだまり、ほかはいまの所からふつうの速さで続ける
    if (this.map) { if (A.sclk && now - A.frameT < 0.4) return this.tickMap(now); if (this.sync) { this.sync = false; this.ht = A.sclk ? A.ctOf(this.map.time(this.hb)) : now + 0.06; } if (s.locked) return; }
    if (this.ht < now - 0.05) this.ht = now + 0.06;
    while (this.ht < now + 0.3 && !this.done) {
      var sp = 60 / this.bpm(); while (this.gn * s.meter < this.hb + q && !this.done) { this.genBar(this.gn); this.gn++; }
      while (this.q.length && this.q[0].b < this.hb + q - 1e-6) { e = this.q.shift(); if (e.b >= this.skipTo - 1e-6) this.fire(e, this.ht + (e.b - this.hb) * sp, sp); }
      this.hb += q; this.ht += q * sp;
    }
  };
  // 面の時刻にぴったり合わせる（拍の時刻＝面の時刻→ctx の時刻）。面の時間が遅い所（五夜）では、曲も同じだけ遅くなる。音の高さは変えない
  D.tickMap = function (now) {
    var A = this.A, M = this.map, s = this.s, sb = M.beat(A.stAt(now)), lim = this.until != null ? M.beat(this.until) : 1e9, e, t, n = 0;
    if (!this.sync || Math.abs(this.hb - sb) > 1.6) { this.hb = Math.max(Math.ceil((sb + 0.02) * 4) / 4, M.first); this.gn = Math.floor(this.hb / s.meter + 1e-6); this.q = []; this.skipTo = this.hb; this.sync = true; }
    while (!this.done && n++ < 64 && this.hb < lim - 1e-6 && A.ctOf(M.time(this.hb)) < now + 0.3) {
      while (this.gn * s.meter < this.hb + 0.25 && !this.done) { this.genBar(this.gn); this.gn++; }
      while (this.q.length && this.q[0].b < this.hb + 0.25 - 1e-6) { e = this.q.shift(); if (e.b < this.skipTo - 1e-6 || e.b >= lim - 1e-6) continue; t = A.ctOf(M.time(e.b)); if (t > now - 0.03) this.fire(e, Math.max(t, now + 0.002), this.spAt(e.b)); }
      this.hb += 0.25;
    }
    this.ht = A.ctOf(M.time(this.hb));
  };
  // 一拍の秒（音の長さに使う）。時間が遅い所でも、伸ばしすぎない
  D.spAt = function (b) { var r = this.A.sclk ? this.A.sclk.r : 1; return this.map.spb(b) / clamp(r, 0.4, 2.0); };
  // ---- 拍の上の時刻（光の音を拍に合わせる） ----
  D.unit = function () { return this.map ? this.map.unit : (30 / this.bpm() <= 0.42 ? 0.5 : 0.25); };
  D.beatNow = function (t) { if (this.map && this.A.sclk && this.sync) return this.map.beat(this.A.stAt(t)); return this.hb - (this.ht - t) * this.bpm() / 60; };
  D.timeOf = function (b) { if (this.map && this.A.sclk && this.sync) return this.A.ctOf(this.map.time(b)); return this.ht + (b - this.hb) * 60 / this.bpm(); };
  D.varAt = function (b) { var s = this.s; return this.varNow(Math.max(0, Math.floor(Math.floor(b / s.meter + 1e-6) / s.bars))); };
  D.noteAt = function (b) { var s = this.s, v = this.varAt(b), ml = s.mels[Math.min(v, s.mels.length - 1)], p = ((b % s.len) + s.len) % s.len; return ml && ml.length ? melAt(ml, p) : null; };
  D.chordAt = function (b) { var s = this.s, v = this.varAt(b), chs = s.chs[Math.min(v, s.chs.length - 1)], p = ((b % s.len) + s.len) % s.len; return chAt(chs, p); };
  // 拍 b の和音が終わる拍
  D.chordEnd = function (b) { var s = this.s, p = ((b % s.len) + s.len) % s.len, c = this.chordAt(b); return b + Math.max(0.25, c.b + c.d - p); };
  // 拍 b0〜b1 に鳴る旋律の音（四分の一拍ごとに見る）
  D.melSpan = function (b0, b1) { var out = [], b, m; for (b = b0; b < b1 - 1e-6; b += 0.25) { m = this.noteAt(b); if (m != null && out.indexOf(m) < 0) out.push(m); } return out; };
  D.fire = function (e, t, sp) {
    var A = this.A, p = e.p, i, ms, d, o; if (e.ch) { this.chQ.push([t, e.ch]); if (this.chQ.length > 12) this.chQ.shift(); return; } if (e.o && e.o.fn) { e.o.fn(this, t); return; } d = p.d; o = d.o; if (!o.gate && p.tv < 0.02) return; if (o.gate === 'sup' && !SUP.on) return; if (o.gate === 'mom' && !A.momOn) return; if (o.gate && p.tv < 0.02 && p.lay.gain.value < 0.02) return;
    var ins = e.o && e.o.i || d.i, I = INS[ins]; if (!I) return; ms = e.m.length ? e.m : [e.m]; var h = K.hash(Math.round(e.b * 24), d.n.charCodeAt(0), ms[0]), j = (h - 0.5) * 0.014, v = e.v * (0.92 + 0.16 * K.hash(Math.round(e.b * 24), 7, ms.length)), st = o.strum || (I.loop || I.perc ? 0 : 0.008), dur = Math.max(0.03, e.d * sp); if (I.perc) j *= 0.5; t = Math.max(A.ctx.currentTime + 0.002, t + j);
    for (i = 0; i < ms.length; i++) A.nt(ins, ms[i], t + i * st, dur, v * (ms.length > 2 ? 0.8 : 1), p.inn, { a: o.a, r: o.r, pri: o.gate || o.lo });
    // 軌跡の高さで、旋律に八度上・下の音を重ねる（和音は変わらないので、ぶつからない）
    if (!this.s.scene && d.n === '旋律' && A.sc === 'stage') { if (A.hiK > 0.04) A.nt('celesta', ms[0] + 12, t + 0.004, Math.min(dur, 1.2), v * 0.55 * A.hiK, p.inn, { pri: 0 }); if (A.loK > 0.04) A.nt('pizz', ms[0] - 12, t + 0.004, Math.min(dur, 0.9), v * 0.5 * A.loK, p.inn, { pri: 0 }); }
    if (o.gate === 'vox') { A.voxQ.push([t, dur]); if (A.voxQ.length > 24) A.voxQ.shift(); } if (o.gate === 'mel' && d.n === '旋律') { A.melQ.push([t, t + dur, ms[0]]); if (A.melQ.length > 24) A.melQ.shift(); }
  };
  D.chord = function (t) { var i, c = null; for (i = 0; i < this.chQ.length; i++) if (this.chQ[i][0] <= t + 0.05) c = this.chQ[i][1]; return c || chAt(this.s.chs[0], 0); };

  // ==================== 音の本体 ====================
  // 旋律は光を拾わなくても、この大きさで鳴りつづける（曲がとぎれない）
  var MEL_BASE = 0.6;
  function Audio() {
    this.ctx = null; this.vol = { bgm: 0.7, sfx: 0.9 }; this.lastHz = 0; this.timer = null; this.mood = 0; this.th = TH.ash; this.thId = 'ash'; this.rate = 1; this.starN = 0; this.boss = false;
    this.bk = {}; this.bs = {}; this.loopsW = []; this.nv = 0; this.decks = []; this.deck = null; this.sc = undefined; this.sceneUsed = false; this.tempo = 1; this.dens = 0; this.prog = 0; this.er = 0; this.light = 1; this.darkK = 0; this.heard = false; this.st = null; this.stOff = 0; this.frameT = -9; this.chainN = 0; this.gateV = { mel: MEL_BASE, mel2: 0, vox: 0 }; this.gateT = { mel: -9, vox: -9 }; this.hint = -9; this.sclk = null; this.srate = 1; this.voxQ = []; this.melQ = []; this.tl = null; this.lift = false; this.stg = null; this.lastSong = null; this.stepN = 0; this.ended = false; this.lineReset();
  }
  var A = Audio.prototype;
  A.songs = SONGS; A.instruments = INS; A.themes = TH; A.prepSong = prep;
  // 外から曲を足す口（二章のページの曲 js/ch2/sNN.js）。曲の id は景色（stage.theme）の名前。th は筆の音の高さ r と音階 s（ほかは無くてよい）
  //   旅人の声（門 'vox'）は、ほかの曲と同じく、曲の旋律ではなく足もとの線を歌う形にそろえる
  A.addSong = function (s, th) { s.parts.forEach(function (p) { if (p.o && p.o.gate === 'vox' && !p.gen0) { p.gen0 = p.gen; p.gen = function () { return []; }; } }); SONGS[s.id] = s; if (th) { if (!th.st) th.st = [1100, 0.04, 0.025]; if (!th.stp) th.stp = 'soft'; if (!th.s) th.s = [0, 2, 4, 7, 9]; if (!th.r) th.r = 174.61; TH[s.id] = th; } return s; }; /* 足音（step）は th.st を読むので、無ければ補う */
  A.mk = { P: P, gPad: gPad, gBass: gBass, gArp: gArp, gPerc: gPerc, gMel: gMel, gCtr: gCtr, gDesc: gDesc, gLong: gLong, bassOf: bassOf };
  // 十二夜は景色（th）が変わっても曲は「蛍の光」（ト長調）なので、筆の音程もト長調の五音に
  var TH_BOSS = { r: 196.0, s: [0, 2, 4, 7, 9] };
  A.keyTh = function () { return this.isBoss() ? TH_BOSS : this.th; };
  A.base = function () { var r = this.keyTh().r; while (r < 185) r *= 2; return r; };
  // 高さ → 音の高さ（その夜の曲に合う五音。低い所が低い音）
  A.hz = function (y) { var s = this.keyTh().s, idx = Math.round((C.BOT - y) / (C.BOT - C.TOP) * 11) - 2, oct = Math.floor(idx / 5), deg = ((idx % 5) + 5) % 5; return this.base() * Math.pow(2, oct + s[deg] / 12); };

  A.init = function (ext) {
    if (this.ctx) { if (this.ctx.state === 'suspended' && this.ctx.resume && !this.offline) this.ctx.resume(); return; }
    try { this.ctx = ext || new (root.AudioContext || root.webkitAudioContext)(); } catch (e) { this.ctx = null; return; }
    var c = this.ctx, i, self = this; this.offline = !!ext;
    function G(v) { var g = c.createGain(); g.gain.value = v; return g; }
    function F(type, f, q) { var b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q == null ? 0.7 : q; return b; }
    // 出口: 合わせる → 丸める → 割れない所で止める
    this.master = G(1); this.lp = F('lowpass', 18000, 0.4); this.comp = c.createDynamicsCompressor(); this.comp.threshold.value = -20; this.comp.knee.value = 18; this.comp.ratio.value = 2.2; this.comp.attack.value = 0.012; this.comp.release.value = 0.22;
    this.lim = c.createDynamicsCompressor(); this.lim.threshold.value = -5; this.lim.knee.value = 4; this.lim.ratio.value = 20; this.lim.attack.value = 0.0015; this.lim.release.value = 0.09; this.outG = G(0.86); this.clip = c.createWaveShaper(); var cv = new Float32Array(2049); for (i = 0; i < 2049; i++) { var x = i / 1024 - 1, ax = Math.abs(x), y = ax < 0.8 ? ax : 0.8 + 0.18 * (1 - Math.exp(-(ax - 0.8) / 0.18)); cv[i] = x < 0 ? -y : y; } this.clip.curve = cv;
    this.master.connect(this.lp); this.lp.connect(this.comp); this.comp.connect(this.lim); this.lim.connect(this.outG); this.outG.connect(this.clip); this.clip.connect(c.destination);
    // 曲の通り道
    this.bgmIn = G(1); this.bgmWet = G(1); this.duckG = G(1); this.duckW = G(1); this.bLP = F('lowpass', 18000, 0.5); this.bLPw = F('lowpass', 18000, 0.5); this.bgm = G(0); this.bgmW = G(0); this.bgmIn.connect(this.duckG); this.duckG.connect(this.bLP); this.bLP.connect(this.bgm); this.bgm.connect(this.master); this.bgmWet.connect(this.duckW); this.duckW.connect(this.bLPw); this.bLPw.connect(this.bgmW);
    // 古い録音の通り道（細く）
    this.oldIn = G(1); var hp = F('highpass', 420, 0.7), pk = F('peaking', 1150, 1.1), lo = F('lowpass', 2300, 0.8), dl = c.createDelay(0.05); pk.gain.value = 7; dl.delayTime.value = 0.008; this.oldIn.connect(hp); hp.connect(pk); pk.connect(lo); lo.connect(dl); dl.connect(this.bgmIn); this.oldV = G(1); this.oldV.connect(hp2(this)); function hp2(s) { var h = F('highpass', 480, 0.7), p = F('peaking', 1300, 1.2), l = F('lowpass', 2500, 0.8), dd = c.createDelay(0.05); p.gain.value = 8; dd.delayTime.value = 0.008; h.connect(p); p.connect(l); l.connect(dd); s.oldVOut = G(0.8); dd.connect(s.oldVOut); return h; }
    this.sfx = G(0); this.voice = G(0); this.sfx.connect(this.master); this.voice.connect(this.master); this.oldVOut.connect(this.voice);
    // 響き: 録音した広間のインパルス応答（束 ir。読めるまでは響きなし）
    this.rev = c.createConvolver(); this.revLv = 0.9; this.revRet = G(this.revLv); this.rev.connect(this.revRet); this.revRet.connect(this.master); this.bgmW.connect(this.rev); var s1 = G(0.14), s2 = G(0.34); this.sfx.connect(s1); s1.connect(this.rev); this.voice.connect(s2); s2.connect(this.rev);
    this.tape = c.createConstantSource ? c.createConstantSource() : null; if (this.tape) { this.tape.offset.value = 0; this.tape.start(); }
    this.applyVol();
    // 伸ばしつづける録音（鉛筆・消しゴム・風・水・針の音）。束 loops が読めたら、輪にして流しはじめる
    // c: 前の版の白い音を同じフィルタに通した時と同じ大きさになる直し（dB。録音のスペクトルは平らでないので。scratchpad の loop_cal.py で測った値）
    function loop(type, f, q, key, dest, c) { var b = F(type, f, q || 0.7), g = G(0); b.connect(g); g.connect(dest || self.sfx); var o = { g: g, f: b, key: key, s: null, k: G(1), c: c || 0, n: 0 }; o.k.connect(b); self.loopsW.push(o); return o; }
    this.loopsW = [];
    this.scratch = loop('bandpass', 2400, 0.6, 'penLoop', null, 0.6); this.eraserN = loop('lowpass', 620, 0.7, 'eraserLoop', null, -13); this.amb = loop('lowpass', 500, 0.7, this.th.ams || 'wind'); this.amb2 = loop('bandpass', 3000, 0.6, 'leaves'); this.flowN = loop('bandpass', 600, 0.8, 'stream', null, -6.6); this.crk = loop('bandpass', 2600, 0.5, 'crackle', this.bgm, -17.5);
    // 筆の音程（なぞりが合うと澄む）: 弓でこすった鉄琴の伸ばす音（束 glass）を、点の高さの速さで鳴らしつづける
    this.humG = G(0); this.hum2G = G(0); this.humG.connect(this.voice); this.hum2G.connect(this.voice); this.hum = { s: null, S: null, g: this.humG, at: 57, mul: 1 }; this.hum2 = { s: null, S: null, g: this.hum2G, at: 74, mul: 2 };
    this.opBus = G(1); this.opBus.connect(this.master); var os = G(0.4); this.opBus.connect(os); os.connect(this.rev);
    // 先に読む束: 効果音・響き・伸ばす音と、どの画面でも鳴る楽器
    ['sfx', 'ir', 'loops', 'mbox', 'harp', 'piano', 'bell', 'glock', 'marimba', 'child', 'glass', 'paper', 'heart', 'woodL', 'wood', 'bdrum', 'felt', 'strings', 'choir', 'choirO'].forEach(function (b) { self.loadBank(b); });
    this.onBank('ir', function () { self.setIR(); }); this.onBank('loops', function () { self.startLoops(); }); this.onBank('glass', function () { self.startHum(); });
    this.startMusic(); this.setTheme(this.thId);
  };
  // ==================== 録音の束を読む ====================
  // 表は js/sound_index.js（KISEKI_SND.idx）。中身の mp3 は、http なら sound/banks/ から要る時に読み、file:// なら js/sound_*.js（base64）を差しこんで読む
  // 束の頭には一つだけの点（合図）がある。mp3 の頭のずれ（作る道具・読む道具でちがう）は、その点を探してそろえる
  function SNDX() { return root.KISEKI_SND || null; }
  A.bankOf = function (n) { var I = INS[n]; return I && I.bank || n; };
  A.onBank = function (b, fn) { var st = this.loadBank(b); if (st.ok) fn(); else if (!st.err) st.cb.push(fn); };
  A.addScript = function (src, cb) {
    var S = this.scripts || (this.scripts = {}), q = S[src], d = root.document, el;
    if (q) { if (q.done) cb(q.ok); else q.cb.push(cb); return; }
    q = S[src] = { done: false, ok: false, cb: [cb] };
    function end(ok) { q.done = true; q.ok = ok; var l = q.cb; q.cb = []; l.forEach(function (f) { try { f(ok); } catch (e) { void e; } }); }
    if (!d || !d.createElement) { end(false); return; }
    el = d.createElement('script'); el.src = 'js/' + src; el.async = true; el.onload = function () { end(true); }; el.onerror = function () { end(false); }; (d.head || d.body || d.documentElement).appendChild(el);
  };
  A.loadBank = function (b) {
    var self = this, st = this.bk[b], X = SNDX(), e = X && X.idx && X.idx[b], loc = root.location;
    if (st) return st;
    if (!this.ctx) return { ok: false, err: false, cb: [] };
    st = this.bk[b] = { ok: false, err: false, cb: [], t0: (root.performance && performance.now) ? performance.now() : 0 };
    if (!e) { st.err = true; return st; }
    function fail() { st.err = true; st.cb = []; }
    function dec(ab, again) {
      // 響き（ir）は、ConvolverNode が本体と同じ速さの AudioBuffer しか受けないので、本体で読む。32 kHz の入れ物で読めなかった時も、本体で読みなおす
      var dc = again || b === 'ir' ? self.ctx : self.decCtx(), done = false, keep = dc !== self.ctx && ab.slice ? ab.slice(0) : null;
      function ok(buf) { if (done) return; done = true; try { self.cutBank(b, e, buf); } catch (x) { fail(); return; } st.ok = true; st.ms = ((root.performance && performance.now) ? performance.now() : 0) - st.t0; var l = st.cb; st.cb = []; l.forEach(function (f) { try { f(); } catch (y) { void y; } }); }
      function ng() { if (done) return; done = true; if (keep) dec(keep, true); else fail(); }
      try { var p = dc.decodeAudioData(ab, ok, ng); if (p && p.then) p.then(ok, ng); } catch (x) { ng(); }
    }
    function fromB64() { var s = X.data && X.data[b], bin, u, i; if (!s) return false; bin = root.atob(s); u = new Uint8Array(bin.length); for (i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); delete X.data[b]; dec(u.buffer); return true; }
    function viaScript() { self.addScript(e.js, function (okk) { if (!okk || !fromB64()) fail(); }); }
    if (fromB64()) return st;
    if (loc && /^https?:$/.test(loc.protocol) && root.fetch) root.fetch(e.mp3).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.arrayBuffer(); }).then(dec, viaScript); else viaScript();
    return st;
  };
  // 読むための入れ物: 32 kHz のままにして、記憶を半分ほどに（できない時は本体の速さで）
  A.decCtx = function () { if (this.dctx) return this.dctx; var O = root.OfflineAudioContext || root.webkitOfflineAudioContext; try { if (O) this.dctx = new O(1, 1, 32000); } catch (e) { this.dctx = null; } if (!this.dctx) this.dctx = this.ctx; return this.dctx; };
  // 読めた束を、音ごとの AudioBuffer に切り分ける。楽器の束は元の高さで、効果音の束は名前で引けるように
  A.cutBank = function (b, e, buf) {
    var d = buf.getChannelData(0), sr = buf.sampleRate, w = Math.min(d.length, Math.floor(0.13 * sr)), mk = 0, mx = 0, i, c = this.ctx, B = { roots: {}, keys: {}, groups: {} };
    for (i = 0; i < w; i++) { var a = d[i] < 0 ? -d[i] : d[i]; if (a > mx) { mx = a; mk = i; } }
    e.t.forEach(function (q) {
      var a0 = mk + Math.round(q[2] * sr), n = Math.max(1, Math.min(Math.round(q[3] * sr), d.length - a0)), ab = c.createBuffer(1, n, sr), S;
      if (ab.copyToChannel) ab.copyToChannel(d.subarray(a0, a0 + n), 0); else ab.getChannelData(0).set(d.subarray(a0, a0 + n));
      S = { b: ab, f: q[1], l: q[4] >= 0 ? [q[4], q[5]] : null, dur: n / sr, g: q[6], rate: e.rate || 1, key: q[0], o: 0 };
      if (typeof q[0] === 'number') S.o = leadIn(ab.getChannelData(0), sr);
      if (typeof q[0] === 'number') B.roots[q[0]] = S; else { B.keys[q[0]] = S; var gname = String(q[0]).split('.')[0]; (B.groups[gname] = B.groups[gname] || []).push(S); }
    });
    this.bs[b] = B;
  };
  function leadIn(x, sr) { var w = Math.min(x.length, Math.floor(0.3 * sr)), mx = 0, i, z = Math.min(x.length, Math.floor(0.08 * sr)); for (i = 0; i < w; i++) { var a = x[i] < 0 ? -x[i] : x[i]; if (a > mx) mx = a; } for (i = 0; i < z; i++) if ((x[i] < 0 ? -x[i] : x[i]) >= mx * 0.2) break; return Math.max(0, i / sr - 0.002); }
  A.setIR = function () { var B = this.bs.ir, c = this.ctx, L, R, n, ir; if (!B || !B.keys.irL) return; L = B.keys.irL.b.getChannelData(0); R = B.keys.irR.b.getChannelData(0); n = Math.min(L.length, R.length); ir = c.createBuffer(2, n, B.keys.irL.b.sampleRate); ir.getChannelData(0).set(L.subarray(0, n)); ir.getChannelData(1).set(R.subarray(0, n)); try { this.rev.buffer = ir; } catch (e) { void e; } };
  // 伸ばす録音の大きさ: 輪の所の大きさ（RMS）を 0.58（前の白い音と同じ）にそろえる
  function loopRms(S) { var d = S.b.getChannelData(0), sr = S.b.sampleRate, a = Math.floor(S.l[0] * sr), z = Math.min(d.length, Math.floor(S.l[1] * sr)), s = 0, i; for (i = a; i < z; i++) s += d[i] * d[i]; return Math.sqrt(s / Math.max(1, z - a)) || 1; }
  A.loopSrc = function (S, dest, off) { var c = this.ctx, s = c.createBufferSource(), sr = S.b.sampleRate; s.buffer = S.b; s.loop = true; s.loopStart = S.l[0]; s.loopEnd = S.l[1]; s.connect(dest); s.start(0, S.l[0] + (off || 0) * (S.l[1] - S.l[0])); void sr; return s; };
  A.startLoops = function () { var self = this; this.loopsW.forEach(function (o) { self.setLoop(o, o.key); }); };
  // 伸ばす音の大きさの直し（dB）を変える（夜ごとにフィルタがちがうので）
  A.loopTrim = function (o, c) { o.c = c || 0; if (o.s && o.n) o.k.gain.setTargetAtTime(o.n * Math.pow(10, o.c / 20), this.ctx.currentTime, 0.3); };
  // 伸ばす音の素材を差しかえる（夜ごとの風・波・葉）
  A.setLoop = function (o, key) {
    var B = this.bs.loops, S = B && B.keys[key], t = this.ctx.currentTime, old = o.s, ok = o.k; if (!S) { o.key = key; return; } if (o.s && o.key === key) return; o.key = key;
    var k = this.ctx.createGain(); o.n = 0.58 / loopRms(S); k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(o.n * Math.pow(10, o.c / 20), t + 0.6); k.connect(o.f); o.k = k; o.s = this.loopSrc(S, k, Math.random());
    if (old) { ok.gain.cancelScheduledValues(t); ok.gain.setValueAtTime(ok.gain.value, t); ok.gain.linearRampToValueAtTime(0, t + 0.6); try { old.stop(t + 0.7); } catch (e) { void e; } }
  };
  A.startHum = function () { var self = this, B = this.bs.glass; [this.hum, this.hum2].forEach(function (h) { var S = B && B.roots[h.at]; if (!S || h.s) return; h.S = S; h.k = self.ctx.createGain(); h.k.gain.value = 0.707 / loopRms(S); h.k.connect(h.g); h.s = self.loopSrc(S, h.k, 0); }); };
  // 筆の音程の高さ（f0 Hz）
  A.humTo = function (f0, t, tc) { [this.hum, this.hum2].forEach(function (h) { if (h.s) h.s.playbackRate.setTargetAtTime(clamp(f0 * h.mul / h.S.f, 0.2, 4), t, tc); }); };
  // ---- 楽器の音を引く ----
  A.want = function (n) { if (INS[n]) this.loadBank(this.bankOf(n)); };
  A.getNow = function (n) { this.want(n); };
  A.work = function () { };
  A.rootOf = function (I, m) { var i, b = I.roots[0]; for (i = 1; i < I.roots.length; i++) if (Math.abs(I.roots[i] - m) < Math.abs(b - m)) b = I.roots[i]; return b; };
  A.getS = function (n, m) { var I = INS[n], bn = this.bankOf(n), B = this.bs[bn], S; if (!I) return null; if (!B) { this.loadBank(bn); return null; } S = B.roots[this.rootOf(I, m)]; return S || null; };
  // 曲に要る楽器の束を、前もって読む
  A.order = function (s) {
    prep(s); if (!s.need) { var set = {}, v, n, f = D.ctxOf; var fake = { s: s, A: { prog: 0, er: 0.6, dens: 12, clearKey: function () { return 60; } }, varNow: function () { return v; } }; for (v = 0; v < 2; v++) for (n = 0; n < s.bars; n++) { var x = f.call(fake, n); x.v = v; s.parts.forEach(function (p) { (p.gen(x) || []).forEach(function (e) { var ins = e[4] && e[4].i || p.i; if (INS[ins]) set[ins] = 1; }); }); } s.need = Object.keys(set); }
    var self2 = this; s.need.forEach(function (k) { self2.want(k); });
    // 面の曲: 点の音（木琴）と旅人の声の楽器も
    if (!s.scene) ['marimba', 'child', 'paper', 'woodL', 'wood', 'bdrum', 'taiko', 'tri', 'glock', 'celesta', 'mbox'].forEach(function (k) { self2.want(k); });
  };
  // ---- 一つの音 ----
  A.nt = function (ins, m, t, d, v, dest, o) {
    if (ins === 'pluck') ins = 'harp'; var I = INS[ins]; if (!I || !this.ctx || !(v > 0.002)) return null; o = o || {}; if (this.nv >= (o.pri ? 48 : 43)) { this.drops_ = (this.drops_ || 0) + 1; return null; } var S = this.getS(ins, m); if (!S) { this.miss_ = (this.miss_ || 0) + 1; return null; } var c = this.ctx, s = c.createBufferSource(), g = c.createGain(), self = this, rt = I.perc ? (o.rate || 1) * (S.rate || 1) : mtof(m) / S.f, end, a, r; v *= I.g * (S.g || 1) * (I.rg && I.rg[S.key] || 1); s.buffer = S.b; s.playbackRate.value = rt; t = Math.max(t, c.currentTime + 0.001);
    if (S.l) { a = o.a || I.a || 0.02; r = o.r || I.r || 0.2; a = Math.min(a, Math.max(0.02, d * 0.6)); s.loop = true; s.loopStart = S.l[0]; s.loopEnd = S.l[1]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); if (d > a + 0.3) g.gain.linearRampToValueAtTime(v * 0.86, t + d); g.gain.setValueAtTime(d > a + 0.3 ? v * 0.86 : v, t + Math.max(a, d)); g.gain.setTargetAtTime(0, t + Math.max(a, d), r / 3); end = t + Math.max(a, d) + r * 1.7; s.start(t, o.mid ? S.l[0] : S.o || 0); }
    else { g.gain.setValueAtTime(v, t); end = t + S.dur / rt; if (I.damp && !o.ring) { r = o.r || I.r; g.gain.setTargetAtTime(0, t + d, r / 3); end = Math.min(end, t + d + r * 2); } else if (!I.perc && !o.ring) { r = Math.max(0.5, Math.min(1.4, d * 1.5)); g.gain.setTargetAtTime(0, t + d + r * 0.4, r / 3); end = Math.min(end, t + d + r * 1.6); } s.start(t, S.o || 0); }
    // o.cut: この時刻（和音の変わり目など）で、残りの響きも消す
    if (o.cut) { g.gain.setTargetAtTime(0, Math.max(t + 0.02, o.cut), 0.022); end = Math.min(end, Math.max(t + 0.02, o.cut) + 0.16); }
    s.stop(end); s.connect(g); g.connect(dest); var tp = o.tape && this.tape && s.detune ? this.tape : null; if (tp) tp.connect(s.detune); this.nv++; s.onended = function () { self.nv--; if (tp) try { tp.disconnect(s.detune); } catch (e) { void e; } g.disconnect(); };
    if (this.offline) this.ends_ = (this.ends_ || []).concat(end); return { s: s, g: g, end: end, rt: rt };
  };
  // 公開の play: kind（楽器の名前）, hz, 大きさ, 時刻, 行き先
  A.play = function (kind, hz, v, t, bus) { if (!this.ctx) return; if (kind === 'pluck') kind = 'harp'; if (!INS[kind]) kind = 'piano'; var m = 69 + 12 * Math.log(hz / 440) / Math.LN2; if (bus === this.bgm) { hz *= this.rate; m = 69 + 12 * Math.log(hz / 440) / Math.LN2; } return this.nt(kind, m, t || this.ctx.currentTime, 2.2, v * 1.5, bus || this.sfx, { pri: 1 }); };
  A.p = function (ins, m, at, v, d, o) { if (!(o && (o.pri != null || o.bus))) o = Object.assign({ pri: 1 }, o || {}); return this.nt(ins, m, this.ctx.currentTime + (at || 0), d || 1.6, v, o.bus || this.sfx, o); }; // 効果音（光を拾った鈴など）は 曲が混んでも 落とさない（上限 48 の側）
  A.hit = function (ins, at, v, rate, bus) { return this.nt(ins, 60, this.ctx.currentTime + (at || 0), 1, v, bus || this.sfx, { rate: rate }); };
  A.applyVol = function () { if (!this.ctx) return; this.bgm.gain.value = this.vol.bgm * 0.8; this.bgmW.gain.value = this.vol.bgm * 0.8; this.sfx.gain.value = this.vol.sfx * 0.7; this.voice.gain.value = this.vol.sfx * 0.6; };
  A.setVol = function (k, v) { this.vol[k] = v; this.applyVol(); };
  A.isBoss = function () { var s = K.state; return !!(this.boss || s && s.screen === 'play' && s.stage && s.stage.boss); };
  A.stageSong = function () { var s = K.state, pl = s && s.screen === 'play' && s.stage ? this.planOf(s.stage) : null; if (pl) return pl.at(this.st || 0).id; if (this.isBoss()) return this.ended ? 'bossEnd' : 'boss'; var id = s && s.screen === 'play' && s.stage ? s.stage.theme : this.thId; return SONGS[id] && !SONGS[id].scene ? id : 'ash'; };
  // 面ごとの曲の並びと拍の格子（光をそろえるのにも使う。js/beat.js）。fresh で作りなおす
  A.planOf = function (stage, fresh) { if (!stage) return null; if (!stage._mp || fresh) { try { Object.defineProperty(stage, '_mp', { value: new Plan(stage), writable: true, configurable: true, enumerable: false }); } catch (e) { return null; } } return stage._mp; };
  // 面の時計: 面の時刻 st ⇔ ctx の時刻
  A.stAt = function (t) { var k = this.sclk; return k.st + (t - k.ct) * k.r; };
  A.ctOf = function (st) { var k = this.sclk; return k.ct + (st - k.st) / Math.max(0.02, k.r); };
  A.setTheme = function (id) {
    if (!TH[id]) return; this.thId = id; this.th = TH[id]; if (!this.ctx) return; var am = this.th.am, t = this.ctx.currentTime; if (this.th.ams) this.setLoop(this.amb, this.th.ams); this.loopTrim(this.amb, this.th.amk ? this.th.amk[0] : 0); this.loopTrim(this.amb2, this.th.amk ? this.th.amk[1] : 0); if (am) { this.amb.f.type = am[0]; this.amb.f.frequency.setTargetAtTime(am[1], t, 0.4); this.amb2.f.frequency.setTargetAtTime(Math.min(7000, am[1] * 2.6 + 900), t, 0.4); } else { this.amb.g.gain.setTargetAtTime(0, t, 0.5); this.amb2.g.gain.setTargetAtTime(0, t, 0.5); }
    if (this.sc === 'stage' && !this.isBoss()) { var sg = this.stageSong(); if (!this.deck || this.deck.s.id !== sg) this.beginStage(); } else if (!this.sceneUsed && this.sc === undefined) this.auto();
  };
  // seg があれば、その曲を面の時計に合わせて流す（拍は seg.map で決まる）
  A.setDeck = function (id, beat, fadeIn, lead, seg) {
    var t = this.ctx.currentTime, s = SONGS[id], d; if (this.deck) { this.deck.fade(fadeIn ? Math.max(0.6, fadeIn) : 0.6); } this.deck = null; if (!s) return; this.order(s); d = new Deck(this, s); d.out.gain.setValueAtTime(0, t); d.wet.gain.setValueAtTime(0, t); var sg = s.g || 1; d.out.gain.linearRampToValueAtTime(sg, t + (fadeIn || 0.4)); d.wet.gain.linearRampToValueAtTime(sg, t + (fadeIn || 0.4)); this.deck = d; this.decks.push(d); d.start(beat, t + (lead == null ? 0.12 : lead)); d.t0 = t; if (seg && seg.map && seg.map.s === s) { d.map = seg.map; d.seg = seg; d.until = seg.until; d.sync = false; } if (!s.scene) this.lastSong = s; return d;
  };
  // 面の曲を、面の時刻 st から始める（面の拍の格子どおりの所から）
  A.beginStage = function () {
    var S = K.state, sim = S && S.screen === 'play' && S.sim, st = sim ? sim.stageT() : this.st || 0, pl = sim && S.stage ? this.planOf(S.stage) : null, seg = pl ? pl.at(st) : null, id = seg ? seg.id : this.stageSong(), s = SONGS[id], beat, t = this.ctx.currentTime; prep(s); this.st = st;
    this.gateT.mel = this.gateT.vox = -9; this.gateV.mel = MEL_BASE; this.gateV.mel2 = this.gateV.vox = 0; this.chainN = 0; this.dens = 0; this.voxQ = []; this.melQ = []; this.lineReset(); this.er = 0; this.prog = sim ? clamp(sim.penX() / sim.goalX, 0, 1) : 0; this.ended = !!(seg && seg.id === 'bossEnd');
    if (seg) { this.sclk = { st: st, ct: t + 0.02, r: 1 }; this.stOff = t + 0.02 - st; this.frameT = t; this.srate = 1; this.vclk = null; this.mref = null; }
    var spb = 60 / (typeof s.bpm === 'function' ? s.bpm(this) : s.bpm); beat = st < 1.5 ? -(s.intro || 0) * s.meter : Math.round(st / spb / s.meter) * s.meter - (s.intro || 0) * s.meter; this.setDeck(id, beat, 0.4, 0.1, seg);
  };
  A.scene = function (name) {
    this.sceneUsed = true; if (name === undefined) name = null; if (!this.ctx) { this.pendSc = name; this.sc = name; return; } this.unduck(); this.lift = false;
    if (name === 'stage') { this.ended = false; this.sc = 'stage'; this.heard = false; this.darkK = 0; this.tempo = 1; this.beginStage(); return; }
    if (name === this.sc && this.deck && !this.deck.dead && name !== 'clear' && name !== 'reentry' && name !== 'launch') return; this.sc = name; this.ended = false; this.crk.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2); this.lpTo(18000, 0.1);
    if (!name || !SONGS[name]) { if (this.deck) this.deck.fade(1.0); this.deck = null; return; }
    // 絵日記の間は、のばした和音のくり返しではなく、その夜の旋律を静かな編成（オルゴール・ハープ・弦）で一曲ぶん通して流す
    var dk = name; if (name === 'clear') { var cs = this.clearSongOf(this.lastSong); if (cs) dk = cs; }
    var s = SONGS[dk]; this.setDeck(dk, 0, s.once ? 0.3 : 0.9, s.lead || 0.12); if (name === 'clear' || name === 'desk') this.ahead();
  };
  // 呼ばれ方が古い main でも、画面の名前から曲を決める
  A.auto = function () { if (this.sceneUsed || !this.ctx) return; var s = K.state && K.state.screen, want = s === 'play' ? 'stage' : s === 'title' || s === 'select' || s === 'settings' ? 'title' : s === 'end' ? 'morning' : undefined; if (want && want !== this.sc) { this.sc = want; this.unduck(); if (want === 'stage') this.beginStage(); else this.setDeck(want, 0, 0.9); } };
  // 次の夜の楽器を、ひまな時に作っておく
  A.ahead = function () { var s = K.state, st = s && s.si != null && K.STAGES[s.si + 1]; if (st) this.order(SONGS[st.boss ? 'boss' : st.theme] || SONGS.ash); };
  // その夜の曲から、絵日記の間の静かな曲を作る（旋律と和音はそのまま、少しゆっくり）
  A.clearSongOf = function (s0) {
    if (!s0 || typeof s0.mel !== 'string' || typeof s0.ch !== 'string' || s0.scene) return null; var id = 'clear_' + s0.id; if (SONGS[id]) return id;
    var bpm = typeof s0.bpm === 'function' ? 100 : s0.bpm, m3 = s0.meter === 3, mt = s0.meter || 4;
    SONGS[id] = { id: id, key: s0.key, maj: s0.maj, tonic: s0.tonic, bpm: Math.max(50, bpm * 0.85), meter: mt, bars: s0.bars, intro: 0, scene: 1, g: 1, scale: s0.scale, ctr: s0.ctr, mel: s0.mel, ch: s0.ch,
      parts: [
        P('弦', 'strings', 0, 0.2, 0, 0.7, gPad({ v: 0.42 }), { a: 1.2, r: 1.6 }),
        P('オルゴール', 'mbox', 0, 0.36, -0.1, 0.55, gMel({ vel: 0.55 })),
        P('分散', 'harp', 0, 0.2, 0.25, 0.55, gArp(m3 ? [[0, 0, 0.4], [1, 2, 0.3], [2, 1, 0.32]] : [[0, 0, 0.4], [1, 2, 0.32], [2, 1, 0.36], [3, 2, 0.3]], { lo: 55, len: 1.6 })),
        P('低い弦', 'cello', 0, 0.2, 0, 0.5, gBass([[0, 0, mt - 0.2, 0.5]], { lo: 38 }), { lo: 1, a: 0.3, r: 1.0 })
      ] };
    return id;
  };
  A.clearKey = function () { var m = this.lastSong ? this.lastSong.maj : 62; return m > 65 ? m - 12 : m; };
  A.keyNow = function () { if (this.sc === 'reentry' || this.sc === 'space' || this.sc === 'title' || this.sc === 'launch' || this.sc === 'morning') return 62; if (this.sc === 'desk') return 60; return this.lastSong ? this.clearKey() : 62; };
  A.duck = function (v, sec) { var t = this.ctx.currentTime; [this.duckG.gain, this.duckW.gain].forEach(function (g) { g.cancelScheduledValues(t); g.setTargetAtTime(v, t, 0.08); g.setTargetAtTime(1, t + sec, 0.4); }); };
  A.unduck = function () { var t = this.ctx.currentTime; this.paused = false; [this.duckG.gain, this.duckW.gain].forEach(function (g) { g.cancelScheduledValues(t); g.setTargetAtTime(1, t, 0.12); }); };
  A.lpTo = function (f, tc) { var t = this.ctx.currentTime; if (this.lpF === f) return; this.lpF = f; this.bLP.frequency.setTargetAtTime(f, t, tc || 0.1); this.bLPw.frequency.setTargetAtTime(f, t, tc || 0.1); };

  // ---- 旋律の扉 ----
  // 開いた扉は、小節の終わりまで開けておく（句の途中で切らない）
  A.openGate = function (k, sec) { var t = this.ctx.currentTime, d = this.deck, bar, left, b, nb; this.gateT[k] = Math.max(this.gateT[k], t + sec); if (d && !d.s.scene && !d.dead) { b = d.beatNow(t); if (isFinite(b)) { nb = Math.ceil(b / d.s.meter - 1e-6) * d.s.meter; left = d.timeOf(nb) - t; bar = d.timeOf(nb + d.s.meter) - d.timeOf(nb); if (bar > 0 && bar < 20 && left >= 0) { while (left < sec - 0.6) left += bar; if (left < sec + 1.4) this.gateT[k] = Math.max(this.gateT[k], t + left); } } } this.gates(); };
  A.closeGate = function (k) { this.gateT[k] = Math.min(this.gateT[k], this.ctx.currentTime + 0.05); };
  A.gates = function () { var t = this.ctx.currentTime, op = t < this.gateT.mel; this.gateV.mel = op ? 1 : MEL_BASE; this.gateV.mel2 = op ? 1 : 0; this.gateV.vox = t < this.gateT.vox ? 1 : 0; if (this.darkK) { this.gateV.mel = 0.4; this.gateV.mel2 = this.gateV.vox = 0; } if (this.deck) this.deck.layers(false); };
  // 光の音を拍に合わせる。t0 は理想の時刻。いちばん近い格子の点が少し前（late 秒以内）なら今すぐ、それより前なら次の点、先なら、その点で鳴らす
  A.onBeat = function (t0, late) {
    var d = this.deck, now = this.ctx.currentTime, u, b, bq, tq, t1; if (!d || d.dead || d.s.scene || this.sc !== 'stage' && this.sceneUsed) return { t: now, b: null, u: 0.2 };
    u = d.unit(); b = d.beatNow(t0); if (!isFinite(b)) return { t: now, b: null, u: 0.2 }; bq = Math.round(b / u) * u; tq = d.timeOf(bq); if (tq < now - late) { bq += u; tq = d.timeOf(bq); }
    t1 = d.timeOf(bq + u); if (!(tq > now - 0.3) || tq - now > 0.45) return { t: now, b: bq, u: clamp(t1 - tq, 0.1, 0.5) }; return { t: Math.max(now, tq), b: bq, u: clamp(t1 - tq, 0.1, 0.5) };
  };
  // 拍 b に鳴っている旋律の音（休みなら和音の音）を、lo より上に
  A.noteFor = function (b, lo) { var d = this.deck, m = null; if (d && !d.s.scene && b != null) { m = d.noteAt(b); if (m == null) m = ladder(d.chordAt(b), lo)[0]; } if (m == null) m = this.tone_(0, lo); while (m < lo) m += 12; while (m >= lo + 12) m -= 12; return m; };
  A.toneAbove = function (m, b) { var d = this.deck, c = d && !d.s.scene && b != null ? d.chordAt(b) : this.chNow(); return ladder(c, m + 1)[0]; };
  // 面の光が拍の上にあるときの理想の時刻（点が光を通った面の時刻 → ctx）
  A.idealOf = function (e) { var d = this.deck; return d && d.map && d.sync && this.sclk && e && e.X != null ? this.ctOf(e.X / C.SCROLL) : this.ctx.currentTime; };
  // 拍の上で 1→0 に減る値（画面の光を拍で小さく脈打たせる）
  // 拍の中の位置（0〜1）。曲が鳴っていない時は -1
  A.beatPhase = function () { var d = this.deck, b; if (!this.ctx || !d || d.dead || d.s.scene || this.sc !== 'stage') return -1; b = d.beatNow(this.ctx.currentTime); if (!isFinite(b)) return -1; return b - Math.floor(b); };
  A.beatPulse = function () { var d = this.deck, b; if (!this.ctx || !d || d.dead || d.s.scene || this.sc !== 'stage') return 0; b = d.beatNow(this.ctx.currentTime); if (!isFinite(b)) return 0; b -= Math.floor(b); return Math.exp(-b * 6); };
  A.melNow = function () { var t = this.ctx.currentTime, i, m = null; for (i = 0; i < this.melQ.length; i++) if (this.melQ[i][0] <= t + 0.06 && this.melQ[i][1] > t) m = this.melQ[i][2]; return m; };
  A.chNow = function () { if (this.deck && this.deck.chQ.length) return this.deck.chord(this.ctx.currentTime); var k = this.clearKey() % 12; return { root: k, bass: k, pcs: [k, (k + 4) % 12, (k + 7) % 12] }; };
  // いまの和音の、lo より上の k 番目の音
  // 時刻 t のあと、曲の格子（g 拍きざみ）の いちばん近い点までの待ち時間。格子の間の mx 割より先なら 0（すぐ鳴らす）
  A.gridAt = function (t, g, mx) { var d = this.deck; if (!d || d.dead || !d.map || !d.sync || !this.sclk || d.s.scene) return 0; var b = d.beatNow(t); if (!isFinite(b)) return 0; var bq = Math.ceil(b / g - 1e-6) * g, tq = d.timeOf(bq), gl = tq - d.timeOf(bq - g); return tq - t >= 0 && tq - t <= gl * mx && tq - t < 0.085 ? tq - t : 0; };
  A.tone_ = function (k, lo) { return ladder(this.chNow(), lo || 72)[k]; };

  // ==================== 線の音（点の音・旅人の輪唱） ====================
  // 点の高さ → 音の高さ（半音の連続値）。下の端が LINE_LO、上の端が LINE_LO + 24。上ほど高く、単調。
  // 点の音も旅人の声もこの同じ写し方で、その時の和音の音に丸める。だから同じ和音の間は、旅人は点と同じ音を歌う
  var LINE_LO = 57, LINE_SPAN = 24, PEN_V = 0.27, VOX_V = 0.42, PEN_MOVE = 30;
  function pcm(m) { return ((m % 12) + 12) % 12; }
  function nearest(a, p) { var b = a[0], i; for (i = 1; i < a.length; i++) if (Math.abs(a[i] - p) < Math.abs(b - p)) b = a[i]; return b; }
  // 和音 c の音（lo〜hi）のうち、avoid のどの音とも半音（短二度・長七度・短九度）にならないもの。なければ和音の音すべて
  function lineCands(c, avoid, lo, hi) { var a = [], m; for (m = lo; m <= hi; m++) if (c.pcs.indexOf(pcm(m)) >= 0 && !avoid.some(function (q) { return semi(q, m); })) a.push(m); if (!a.length) for (m = lo; m <= hi; m++) if (c.pcs.indexOf(pcm(m)) >= 0) a.push(m); return a; }
  A.lineP = function (y) { return LINE_LO + LINE_SPAN * clamp((C.BOT - y) / (C.BOT - C.TOP), 0, 1); };
  // 光の高さ → 音の高さ。光は旅人の体の高さ（足もと＋BODY）で拾うので、その足もとの高さで点と同じ写し方をして、一つ上の八度に
  A.lightP = function (y) { return this.lineP(y + C.GRAB) + 12; };
  // 光の音: その拍の旋律の音と和音の音を lo〜hi に並べ、高さ p にいちばん近いもの
  A.lightNote = function (b, p, lo, hi) {
    var d = this.deck, c, mn = null, a = [], m; if (d && !d.s.scene && b != null) { c = d.chordAt(b); mn = d.noteAt(b); } else c = this.chNow();
    for (m = lo; m <= hi; m++) if (c.pcs.indexOf(pcm(m)) >= 0 || mn != null && pcm(m) === pcm(mn)) a.push(m);
    return a.length ? nearest(a, clamp(p, lo, hi)) : this.noteFor(b, lo);
  };
  // 線がとらえた光の音: その拍に旋律の音があれば、その音（高さは光の高さにいちばん近い八度）。休みなら和音の音（lightNote）
  A.lightMel = function (b, p, lo, hi) {
    var d = this.deck, mn = d && !d.s.scene && b != null ? d.noteAt(b) : null, best = null, m; if (mn == null) return this.lightNote(b, p, lo, hi);
    for (m = lo; m <= hi; m++) if (pcm(m) === pcm(mn) && (best == null || Math.abs(m - p) < Math.abs(best - p))) best = m;
    return best == null ? this.lightNote(b, p, lo, hi) : best;
  };
  // 旋律の音の出だしで 1、すぐ 0 へ（画面の光を、拍ではなく旋律の一音ずつに合わせて光らせる）。旋律の門が閉じている間は小さく
  A.melPulse = function () { if (!this.ctx || this.sc !== 'stage' || !this.deck || this.deck.dead || this.deck.s.scene) return -1; var t = this.ctx.currentTime, i, s0 = -9; for (i = 0; i < this.melQ.length; i++) if (this.melQ[i][0] <= t && this.melQ[i][0] > s0) s0 = this.melQ[i][0]; if (s0 < 0) return -1; return Math.exp(-(t - s0) * 5) * (this.gateV.mel > 0.9 ? 1 : 0.5); };
  A.lineReset = function () { this.lineD = null; this.lineOn = false; this.penB = this.voxB = -1e9; this.penL = [null, null]; this.penH = []; this.echoX = -1e9; this.vxL = { b: -1e9, m: null, t1: -9 }; this.vxN = null; this.starM = {}; this.penM = null; this.y2P = null; this.y2V = 0; this.lgT = -9; };
  // ほかの線の音のうち、時刻 t0〜t1 に鳴っているもの（点の音どうし・旅人の声と、半音にしない）
  A.lineBusy = function (t0, t1, skip) { var a = [], i, q; for (i = 0; i < 2; i++) { q = this.penL[i]; if (q && i !== skip && q.t < t1 && q.t1 > t0) a.push(q.m); } q = this.vxL; if (skip !== 'vox' && q.m != null && q.t < t1 && q.t1 > t0) a.push(q.m); return a; };
  // 毎コマ: 曲の格子の点が来たら、点の音と旅人の声を決めて鳴らす（先読みは 0.05 秒まで。コマが遅れた時は 0.06 秒前の点まで拾う）
  A.lineFrame = function (o, t) {
    var S = K.state, sim = S && S.screen === 'play' && S.sim, d = this.deck, u, b, bq, tq, bp, y2, dt;
    if (!sim || sim.ending || this.sc !== 'stage' || !d || d.dead || d.s.scene || !d.pen || !d.map || !d.sync || !this.sclk) { this.lineOn = false; return; }
    if (d.s.hush != null && sim.stageT() >= d.s.hush) { this.lineOn = false; return; } /* 曲の hush（静かにする時刻）から先は、点の音と旅人の声も鳴らさない（二章の持久走の静かな終わり） */
    if (!this.penH) this.lineReset(); if (this.lineD !== d) { this.lineD = d; this.penB = this.voxB = -1e9; }
    this.lineOn = true; dt = clamp(t - (this.lineT || t), 0.001, 0.2); this.lineT = t;
    y2 = sim.y2 ? sim.y2() : null; if (y2 != null && this.y2P != null) this.y2V += (Math.abs(y2 - this.y2P) / dt - this.y2V) * 0.5; else this.y2V = 0; this.y2P = y2;
    // いまの点の音（筆のうなりに使う）
    var bn = d.beatNow(t); if (isFinite(bn)) this.penM = this.penPick(d, sim, bn, this.lineP(sim.dotY), d.melSpan(bn, bn + 0.5), this.penM).m;
    u = d.unit(); b = bn; if (!isFinite(b)) return; bq = Math.ceil(b / u - 1e-6) * u; tq = d.timeOf(bq); bp = bq - u;
    if (bp > this.penB + 1e-6 && d.timeOf(bp) > t - 0.06) { bq = bp; tq = d.timeOf(bp); }
    if (bq > this.penB + 1e-6 && tq < t + 0.05) { this.penB = bq; this.penStep(d, sim, bq, Math.max(t + 0.003, tq), o, y2); }
    if (bq > this.voxB + 1e-6 && tq < t + 0.05) { this.voxB = bq; this.voxStep(d, sim, bq, Math.max(t + 0.003, tq), t); }
    if (this.lineLog && t - this.lgT >= 0.05) { this.lgT = t; this.lineLog.push({ k: 'f', t: t, st: sim.stageT(), y: sim.dotY, y2: y2, v: Math.abs(sim._vel || 0), TX: sim.T.X, Ta: sim.T.active ? 1 : 0, px: sim.penX(), gv: this.gateV.vox, gm: this.gateV.mel, dk: this.darkK, rate: this.sclk.r }); }
  };
  // 点の音の選び方: 拍 b の和音の音（avoid と半音にならないもの）のうち、高さ P にいちばん近い音。
  // 旅人がこの所へ来る時（L0 秒あと）の和音にも入る音は、LINE_BONUS 半音ぶん近いとみなす（輪唱で同じ音を歌える音を少し好む。近さの順は変わらないので、高さと音の順はそのまま）。
  // last（前の音）は、ほかの音より 0.6 半音ぶん近いとみなす（境目で音がふらつかない）
  var LINE_BONUS = 0.9;
  // 夜ごとの大きさの直し（dB）[点の音, 旅人の声]。旋律の大きさが夜ごとにちがうので、録って測った値から決めた（旋律より 点 -9 dB・旅人 -6 dB ほど）
  var LINE_G = { ash: [-7.2, 2.1], slope: [-9.0, 2.0], forest: [-4.5, 7.1], wave: [-8.6, 3.4], greek: [-9.8, 1.7], soot: [-9.0, 0], rope: [-14.7, -0.2], star: [-9.9, 1.6], moon: [-9.2, 2.3], atom: [-1.2, 8], road: [-8.4, 0.8], boss: [-12.4, -1.7] };
  function lineG(d, k) { var g = LINE_G[d.s.id] || d.s.line || (d.s.scene ? null : [-9.5, 1.5]); return g ? Math.pow(10, g[k] / 20) : 1; } /* 二章の曲（表に無い）は、曲に書いた line か、一章のふつうの値 */
  A.penPick = function (d, sim, b, P, avoid, last) {
    var c = d.chordAt(b), ca = lineCands(c, avoid, LINE_LO - 3, LINE_LO + LINE_SPAN + 3), fb = d.map ? d.map.beat(d.map.time(b) + (sim.L0 || 0) / C.SCROLL) : b, cf = d.chordAt(fb), fm = d.melSpan(fb, fb + 1), i, best = null, bc = 1e9, m, k;
    for (i = 0; i < ca.length; i++) { m = ca[i]; k = Math.abs(P - m); if (cf.pcs.indexOf(pcm(m)) >= 0 && !fm.some(function (q) { return semi(q, m); })) k -= LINE_BONUS; if (m === last) k -= 0.6; if (k < bc - 1e-9) { bc = k; best = m; } }
    return { m: best, c: c };
  };
  // 点の音: 動いている間だけ。格子の点で、音が変わった時（同じ音のままなら 2 拍に一度）に鳴らしなおす。止まっている間は鳴らさない
  A.penStep = function (d, sim, b, tq, o, y2) {
    var two = y2 != null, spb = d.timeOf(b + 1) - d.timeOf(b), c = d.chordAt(b), durB = Math.min(1, d.chordEnd(b) - b), t1 = tq + durB * spb, i, dots = [[sim.dotY, Math.abs(sim._vel || 0)]];
    if (two) dots.push([y2, this.y2V]);
    for (i = 0; i < dots.length; i++) {
      var y = dots[i][0], moving = dots[i][1] > PEN_MOVE, L = this.penL[i], P = this.lineP(y), av = d.melSpan(b, b + durB).concat(this.lineBusy(tq, t1, i)), m = this.penPick(d, sim, b, P, av, L ? L.m : null).m;
      if (!moving || L && m === L.m && b - L.b < 2 - 1e-6) continue;
      // 二つの点が同じ音になる時は、一つだけ鳴らす
      if (i === 1 && this.penL[0] && this.penL[0].b === b && this.penL[0].m === m) continue;
      var v = PEN_V * lineG(d, 0) * (two ? 0.7 : 1) * (0.92 + 0.16 * K.hash(Math.round(b * 4), i, m));
      this.nt('marimba', m, tq, durB * spb, v, d.pen[i].inn, { pri: 1, cut: d.timeOf(d.chordEnd(b)) - 0.03 });
      this.penL[i] = { m: m, b: b, t: tq, t1: Math.min(t1 + 0.25, d.timeOf(d.chordEnd(b))) };
      if (i === 0) { this.penH.push({ X: d.map.time(b) * C.SCROLL, b: b, m: m, P: P, y: y }); if (this.penH.length > 80) this.penH.shift(); }
      if (this.lineLog) this.lineLog.push({ k: 'pen', dot: i, t: tq, b: b, st: d.map.time(b), m: m, P: P, y: y, pcs: c.pcs.slice(), mm: d.melSpan(b, b + durB), d: durB * spb, e: d.timeOf(d.chordEnd(b)) });
    }
  };
  // 旅人の声: 足もとの線（点が lag 秒前に描いた所）を歌う。点の音が鳴った所に旅人が来たら、その音を、一拍に一音まで。
  // その音が旅人の今の和音に入っていなければ、足もとの高さを今の和音の音に丸める。旋律と半音でぶつかる音は使わない
  A.voxStep = function (d, sim, b, tq, now) {
    var vp = d.vox, T = sim.T, H = this.penH, i, s = null, Xg, g, c, durB, spb, av, m, P;
    if (!vp || !T.active || T.arrived) return;
    // 旅人の位置は、この格子の点から半格子あとまでを見る（来た所を、いちばん近い格子の点で歌う）
    Xg = T.X + T.u * Math.max(0, tq - now + 0.5 * (d.timeOf(b + d.unit()) - d.timeOf(b))) * sim.zoneF(T.X);
    for (i = 0; i < H.length; i++) if (H[i].X > this.echoX + 1e-6 && H[i].X <= Xg + 1e-6) s = H[i];
    if (!s || b - this.vxL.b < 1 - 1e-6) return;
    this.echoX = Xg; g = sim.g(Xg); if (g == null || g === Infinity) return;
    if (vp.tv < 0.02 && vp.lay.gain.value < 0.02) return;
    spb = d.timeOf(b + 1) - d.timeOf(b); c = d.chordAt(b); durB = Math.min(1, d.chordEnd(b) - b) * 0.95; av = d.melSpan(b, b + durB).concat(this.lineBusy(tq, tq + durB * spb, 'vox'));
    m = s.m; if (c.pcs.indexOf(pcm(m)) < 0 || av.some(function (q) { return semi(q, m); })) { P = Math.abs(g - s.y) > 8 ? this.lineP(g) : s.P; m = nearest(lineCands(c, av, LINE_LO - 3, LINE_LO + LINE_SPAN + 3), P); }
    this.voxSing(d, m, b, tq, durB * spb, s, g);
  };
  A.voxSing = function (d, m, b, tq, dur, s, g) {
    // 旅人は一人なので、声は一つ: 前の音がまだ鳴っていれば、新しい音の頭で消す
    var vp = d.vox; if (this.vxN && this.vxL.t1 > tq) { try { this.vxN.g.gain.cancelScheduledValues(tq); this.vxN.g.gain.setTargetAtTime(0, tq, 0.03); } catch (x) { void x; } }
    this.vxN = this.nt('child', m, tq, dur, VOX_V * lineG(d, 1) * (0.94 + 0.12 * K.hash(Math.round(b * 4), 5, m)), vp.inn, { a: 0.05, r: 0.16, pri: 1, cut: d.timeOf(d.chordEnd(b)) - 0.03 });
    this.voxQ.push([tq, dur]); if (this.voxQ.length > 24) this.voxQ.shift(); this.vxL = { b: b, m: m, t: tq, t1: tq + dur };
    if (this.lineLog) this.lineLog.push({ k: 'vox', t: tq, b: b, d: Math.min(dur, d.timeOf(d.chordEnd(b)) - 0.03 - tq), st: d.map.time(b), m: m, src: s ? s.m : null, srcX: s ? s.X : null, srcB: s ? s.b : null, star: s ? 0 : 1, g: g, pcs: d.chordAt(b).pcs.slice(), mm: d.melSpan(b, b + dur / Math.max(0.05, d.timeOf(b + 1) - d.timeOf(b))) });
  };
  // 旅人が光を拾った: その光の音（点が光を通った時の音）を、旅人が歌う。今の和音にも旋律にもない音なら、今の和音の音に丸める
  A.voxStar = function (e, qs, sim) {
    var d = this.deck, m0, m, c, av, dur, spb; if (!d || d.dead || d.s.scene || !d.vox || qs.b == null || !this.lineOn) return;
    m0 = this.starM[e.X]; if (m0 == null) m0 = Math.round(this.lightP(e.y)); m = m0 - 12; while (m > LINE_LO + LINE_SPAN + 3) m -= 12; while (m < LINE_LO - 3) m += 12;
    // 一拍に一音まで: 前の声から一拍たっていなければ、一拍たった格子の点で
    var b = Math.max(qs.b, this.vxL.b + 1), tq = Math.max(this.ctx.currentTime + 0.003, d.timeOf(b));
    spb = d.timeOf(b + 1) - d.timeOf(b); c = d.chordAt(b); dur = Math.min(1, d.chordEnd(b) - b) * 0.95; av = d.melSpan(b, b + dur).concat(this.lineBusy(tq, tq + dur * spb, 'vox'));
    if (c.pcs.indexOf(pcm(m)) < 0 || av.some(function (q) { return semi(q, m); })) m = nearest(lineCands(c, av, LINE_LO - 3, LINE_LO + LINE_SPAN + 3), m);
    // 点が光の所で鳴らした音は、ここで歌ったことにする（同じ音を二度歌わない）
    this.echoX = Math.max(this.echoX, e.X + 1); this.voxB = Math.max(this.voxB, b);
    this.voxSing(d, m, b, tq, dur * spb, null, sim && sim.g ? sim.g(sim.T.X) : null);
  };

  // ==================== 録音の効果音を鳴らす道具 ====================
  // 効果音はぜんぶ録音（束 sfx。紙・鉛筆・クレヨン・消しゴム・シール・猫・くしゃみ・定規・硬貨・マグ・瓶・水・風 など。sound/CREDITS.md）
  // 出来事ごとの大きさの直し（前の版を録って測った値にそろえるための倍率。SXK[出来事の名前]）
  var SXK = {"askMark": 0.149, "beep": 0.29, "birdDive": 0.143, "birdOff": 0.166, "cat": 0.779, "catOn": 0.288, "chaserGone": 0.395, "check": 0.149, "eraser": 0.133, "eraserRush": 0.6, "eraserWarn": 0.01, "faceDone": 0.092, "faceDraw": 0.279, "fail": 0.039, "fail:dark": 0.416, "fail:fall": 0.039, "fail:void": 2.253, "friend": 0.573, "fx:ballGo": 0.449, "fx:coinRoll": 0.407, "fx:crumbs": 0.145, "fx:flip": 0.075, "fx:galileo": 0.303, "fx:juice": 0.358, "fx:juiceOut": 0.24, "fx:meteor": 1.293, "fx:mug": 0.176, "fx:mugDown": 0.148, "fx:mugUp": 0.144, "fx:omelet": 0.293, "fx:rub": 0.27, "fx:ruler": 0.251, "fx:rulerFall": 0.499, "fx:sneeze": 0.448, "fx:sneezeIn": 0.273, "fx:tail": 0.038, "fx:tailFall": 1.017, "fx:tailUp": 0.215, "fx:waveRise": 0.619, "graze": 0.111, "hit": 0.191, "jump": 0.085, "land": 0.153, "paper:flipPage": 0.818, "paper:flipStop": 0.709, "paper:pencilDraw": 0.184, "paper:pencilIn": 0.568, "paper:pencilOut": 0.655, "paper:pencilScribble": 0.323, "paper:pencilWrite": 0.209, "peck": 0.01, "relight": 0.159, "rewind": 2.092, "ring": 0.656, "scrib": 1.8, "spark": 0.178, "stamp": 0.663, "step": 0.033, "sticker": 0.225, "stickerOn": 0.275, "stickerStall": 0.167, "tear": 0.217, "traceStart": 2.576, "ui": 0.118, "wallBreak": 0.217, "wordFall": 0.191};
  A.sfxS = function (key) { var B = this.bs.sfx, L; if (!B) { this.loadBank('sfx'); return null; } if (B.keys[key]) return B.keys[key]; L = B.groups[key]; return L && L.length ? L[Math.floor(Math.random() * L.length) % L.length] : null; };
  // 一つ鳴らす。key は束 sfx の名前（'flip' のように番号を省くと、flip.1〜 から一つ）か、sfxS で引いた音
  // o: at 今からの秒, v 大きさ, rate 速さ（高さも変わる）, off 素材の中の始まり（秒）, d 鳴らす長さ（そこで消す）, a 立ち上がり, r 消え, f [種類, 周波数, Q, 終わりの周波数] のフィルタ, bus 行き先
  A.sx = function (key, o) {
    if (!this.ctx) return null; o = o || {}; var S = typeof key === 'string' ? this.sfxS(key) : key; if (!S || this.nv >= 46) return null;
    var c = this.ctx, t = c.currentTime + Math.max(0, o.at || 0), s = c.createBufferSource(), g = c.createGain(), rate = clamp(o.rate || 1, 0.25, 4), off = clamp(o.off || 0, 0, Math.max(0, S.dur - 0.02)), full = (S.dur - off) / rate, d = o.d ? Math.min(o.d, full) : full, v = (o.v == null ? 1 : o.v) * (S.g || 1) * (this.k_ || 1), a = Math.min(o.a || 0.002, d * 0.5), r = Math.min(o.r == null ? 0.02 : o.r, d * 0.5), src = s, b = null, self = this;
    if (!(v > 0.0005) || d < 0.005) return null;
    s.buffer = S.b; s.playbackRate.value = rate;
    if (o.f) { b = c.createBiquadFilter(); b.type = o.f[0]; b.frequency.setValueAtTime(o.f[1], t); if (o.f[3]) b.frequency.exponentialRampToValueAtTime(o.f[3], t + d); b.Q.value = o.f[2] || 0.7; s.connect(b); src = b; }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + d - r); g.gain.linearRampToValueAtTime(0, t + d);
    src.connect(g); g.connect(o.bus || this.sfx); s.start(t, off); s.stop(t + d + 0.01); this.nv++; s.onended = function () { self.nv--; g.disconnect(); if (b) b.disconnect(); };
    if (this.offline) this.ends_ = (this.ends_ || []).concat(t + d + 0.01);
    return { s: s, g: g, d: d };
  };
  // 長い録音（鉛筆で書く・クレヨン）の、ところどころを len 秒ずつ（同じ所ばかりにならないように）
  A.grain = function (key, at, len, v, o) { var S = this.sfxS(key); if (!S) return null; o = o || {}; o.at = at; o.d = len; o.v = v; o.off = Math.random() * Math.max(0, S.dur - len * (o.rate || 1) - 0.02); if (o.a == null) o.a = Math.min(0.012, len * 0.3); if (o.r == null) o.r = Math.min(0.03, len * 0.3); return this.sx(S, o); };
  // 高さのある録音（猫・しずく・ゴム・ぽん）を、音 m の高さで。速さは lo〜hi まで（それより遠い時は、そこで止める）
  A.sxAt = function (key, m, o, lo, hi) { var S = this.sfxS(key); if (!S) return null; o = o || {}; o.rate = S.f > 0 ? clamp(mtof(m) / S.f, lo || 0.75, hi || 1.35) : 1; return this.sx(S, o); };
  // 出来事ごとの大きさの倍率をかけて、fn の中の効果音を鳴らす
  A.withK = function (name, fn) { var k0 = this.k_, kk = SXK[name] || SXK[String(name).split(':').slice(0, name.indexOf('fx:') === 0 || name.indexOf('paper:') === 0 ? 2 : 1).join(':')] || 1; this.k_ = kk * (k0 || 1); try { fn.call(this); } finally { this.k_ = k0; } };
  // 声。o.old 古い録音, o.who 'mother'|'child', o.jump 前の音からすべらない
  A.sing = function (hz, dur, o) {
    if (!this.ctx) return; o = o || {}; var m = 69 + 12 * Math.log(hz / 440) / Math.LN2, t0 = this.ctx.currentTime + (o.at || 0), q = this.nt(o.who || 'child', m, t0, dur, (o.v || 0.16) * 2.6, o.bus || (o.old ? this.oldV : this.voice), { a: 0.05, r: 0.16, pri: 1 }); if (q && !o.jump && this.lastHz) { var from = clamp(this.lastHz / hz, 0.84, 1.19); q.s.playbackRate.setValueAtTime(q.rt * from, t0); q.s.playbackRate.exponentialRampToValueAtTime(q.rt, t0 + 0.06); } this.lastHz = hz; if (K.Scene && !o.at && !o.mute) K.Scene.singT = dur; return q;
  };
  A.bell = function (hz, at, v) { if (!this.ctx) return; this.play('bell', hz, v || 0.16, this.ctx.currentTime + (at || 0), this.sfx); };
  // 画面のボタン: ハープの一音と、ペンの「かちっ」
  A.ui = function () { if (!this.ctx) return; this.p('harp', 76, 0, 0.2); this.withK('ui', function () { this.sx('click', { v: 0.12, rate: 1 + 0.08 * Math.random() }); }); };
  // 鉛筆の音: 鉛筆で書いた録音から、短く切って n 画
  A.scrib = function (n, v, slow) { this.withK('scrib', function () { var i, at = 0; for (i = 0; i < n; i++) { var d = (0.05 + Math.random() * 0.07) * (slow ? 1.9 : 1); this.grain('pencilW', at, d, v * (0.6 + Math.random() * 0.5), { rate: 0.92 + Math.random() * 0.2 }); at += d + (0.012 + Math.random() * 0.05) * (slow ? 2.4 : 1); } }); };
  // 機械の「ぴっ」: 鉄琴の高い一音と、ペンの「かちっ」
  A.beep = function (v) { if (!this.ctx) return; v = v == null ? 0.3 : v; this.p('glock', 84, 0, 0.3 * v, 0.14); this.withK('beep', function () { this.sx('click', { v: 0.1 * v }); }); if (this.sc === 'launch') this.lift = true; };
  A.stamp = function () { if (!this.ctx) return; this.hit('bdrum', 0, 0.5); this.withK('stamp', function () { this.sx('stamp', { v: 0.5 }); }); this.hit('paper', 0.02, 0.3); this.p('mbox', this.clearKey() + 24, 0.06, 0.22); this.p('mbox', this.clearKey() + 31, 0.12, 0.16); };
  A.page = function () { if (!this.ctx) return; this.hit('paper', 0, 0.5, 0.8); this.withK('page', function () { this.sx('pturn', { v: 0.3, d: 0.6, r: 0.15 }); }); this.hit('paper', 0.2, 0.3, 1.4); };
  A.tear = function () { if (!this.ctx) return; this.withK('tear', function () { this.sx('tear', { v: 0.3, rate: 0.9 + Math.random() * 0.3 }); }); this.hit('paper', 0.02, 0.08, 1.5); };

  // ==================== 紙の仕掛けの音（js/paperfx.js から K.audio.paper(名前, 中身)） ====================
  // どれも高さのない音（こする・めくる・ずれる）なので、曲とぶつからない。絵と同じ時刻に鳴らす。鉛筆は、曲の邪魔をしないごく小さな音
  A.paper = function (name, o) {
    if (!this.ctx) return; o = o || {}; var d = clamp(+o.dur || 0.5, 0.05, 6), i, n, v, k;
    this.withK('paper:' + name, function () {
      switch (name) {
        // 鉛筆で一本の線
        case 'pencilDraw': this.grain('pencilD', 0, d, 0.12, { a: 0.04, r: 0.08 }); break;
        case 'pencilScribble': this.grain('scrib', 0, d, 0.16, { a: 0.01, r: 0.05 }); this.hit('paper', 0, 0.05, 1.3); break;
        // 字を二つ: ひと文字に三画ずつ、間を少しあけて
        case 'pencilWrite': for (k = 0; k < 2; k++) for (i = 0; i < 3; i++) this.grain('pencilW', k * d * 0.52 + i * d * 0.15, d * 0.11, 0.22); break;
        case 'pencilIn': this.sx('stroke', { d: 0.22, v: 0.05, a: 0.12, r: 0.05 }); this.hit('paper', 0.2, 0.035, 1.6); break;
        case 'pencilOut': this.hit('paper', 0, 0.03, 1.7); this.sx('stroke', { at: 0.02, d: 0.2, v: 0.04, a: 0.02, r: 0.12 }); break;
        // 紙が机の上をずれる「かさっ」。夜が進むほど大きく、重く
        case 'paperEdge': n = clamp(((+o.night || 1) - 1) / 11, 0, 1); v = (0.045 + 0.065 * n) * (0.8 + 0.4 * clamp(o.size == null ? 0.5 : +o.size, 0, 1)); d = Math.min(d, 0.6); this.sx('pslide', { d: Math.max(0.12, d), v: v * 2.2, a: 0.03, r: 0.08, rate: 1.05 - 0.2 * n }); this.sx('pslide2', { d: Math.max(0.1, d * 0.8), v: v * 1.2 * (0.4 + n), a: 0.03, r: 0.06, rate: 0.8, f: ['lowpass', 900, 0.7] }); this.hit('paper', 0, v * 1.4, 0.75); break;
        // めくれる「ぱらぱら」: 本をめくる録音（一枚ずつの音は flipPage）
        case 'flipStart': this.flipN = Math.max(1, +o.pages || 6); this.flipT = -9; this.grain('riffle', 0, d, 0.06, { a: Math.min(0.25, d * 0.3), r: 0.1 }); this.hit('paper', 0, 0.06, 1.1); break;
        // 一枚ごと: 速くめくる時は、0.05 秒より近い音を間引き、枚数が多いほど一枚の音を小さく
        case 'flipPage': n = Math.max(1, +o.n || this.flipN || 6); if (this.ctx.currentTime - (this.flipT || -9) < 0.05) break; this.flipT = this.ctx.currentTime; v = 0.11 / Math.sqrt(Math.max(1, n / 3)); this.sx('flip', { v: v * 1.6 * (0.8 + 0.4 * Math.random()), rate: 1.05 + 0.35 * Math.random(), d: 0.3, r: 0.08 }); break;
        case 'flipStop': this.hit('paper', 0, 0.1, 0.8); this.sx('thudS', { v: 0.12, rate: 1.3 }); break;
      }
    });
  };

  // ==================== 机の上の物が入ってくる音（stage.fx の出来事。絵は js/intrude.js） ====================
  // 笑いの場面なので、少し大げさに。高さのある音は和音の音（tone_）を中心に。いちばん大きい音（くしゃみ・しっぽ・定規）でも、光を拾う音より少し上まで
  // 小さな水の粒・ゴムの粒（ぱらぱら・ぽろぽろ）: n 粒を len 秒に、だんだん間をあけて（しずく・小石の録音を、高さを変えて）
  A.drops = function (at, n, len, v, lo, hi, kind) { var i, t = at; for (i = 0; i < n; i++) { var f = lo + Math.random() * (hi - lo), q = v * (1 - 0.6 * i / n) * (0.7 + 0.6 * Math.random()); if (kind === 'rub') this.sx('pebble', { at: t, v: q * 1.4, rate: 0.6 + f / 900, d: 0.14, r: 0.05 }); else { var S = this.sfxS('drop'); if (S) this.sx(S, { at: t, v: q * 1.6, rate: clamp(f / 3 / S.f, 0.5, 2.6), d: 0.18, r: 0.05 }); } t += len / n * (0.5 + Math.random() * 0.9) * (0.7 + 0.6 * i / n); } };
  A.fx = function (name, e) {
    var self = this, k, i, m, g, n;
    this.withK('fx:' + name, function () {
      switch (name) {
        // 二夜: 猫が玉の上へ着地「ぽてっ」と小さな「にゃ」。玉が押し出される「ごろん」
        case 'galileo': this.sx('catland', { v: 0.5 }); this.hit('paper', 0.01, 0.14, 0.55); this.p('pizz', this.tone_(0, 45), 0, 0.22, 0.2); this.meow(0.2, this.tone_(2, 79), 0.65); break;
        case 'ballGo': this.sx('thudL', { v: 0.5 }); this.sx('card', { at: 0.01, v: 0.2, rate: 1.2 }); this.sx('roll', { at: 0.05, d: 1.4, v: 0.3, a: 0.05, r: 0.6 }); break;
        // 四夜: 大波がせり上がる「ざざーっ」
        case 'waveRise': this.sx('wave', { d: 1.6, v: 0.5, a: 0.5, r: 0.4 }); break;
        // 吸いこみ「は…は…」: 人の息を二回、少し高くして
        case 'sneezeIn': this.sx('inhale', { d: 0.36, v: 0.35, a: 0.06, r: 0.08 }); this.sx('inhale', { at: 0.44, d: 0.42, v: 0.45, a: 0.06, r: 0.1, rate: 1.12, off: 0.1 }); break;
        // 「はっくしょん！」→ 水の「ざばっ」→ しずくの「ぱらぱら」（しずくの高い粒は和音の音）
        case 'sneeze':
          this.sx('sneeze', { v: 0.55 }); this.sx('splash', { at: 0.58, d: 0.9, v: 0.35, r: 0.4 });
          this.drops(0.95, 14, 1.1, 0.06, 2500, 6000); this.grid(4, 1.0).forEach(function (q, j) { self.p('celesta', self.toneAt(q.b, 3 - j, 84), q.at, 0.05, 0.8); }); break;
        // 五夜: 風を切る「ひゅー」と、木が刺さる「ドン」・定規の「びよよよん」
        case 'rulerFall': this.sx('whooshLong', { d: 0.55, v: 0.3, rate: 1.25, a: 0.12, r: 0.1 }); break;
        case 'ruler': this.sx('card', { v: 0.5, rate: 0.8 }); this.sx('thudL', { v: 0.4 }); this.sx('ruler', { at: 0.02, v: 0.6, d: 1.4, r: 0.4 }); this.p('pizz', this.tone_(0, 50), 0.05, 0.25, 0.3); break;
        // 七夜: オムレツの「じゅー」（5 秒ほど、ぱちぱち入り）、ひっくり返す「ぽん」
        case 'omelet': this.sx('sizzle', { d: 5.0, v: 0.3, a: 0.08, r: 0.6 }); break;
        case 'flip': g = this.grid(1, 0)[0]; this.sx('swish', { v: 0.25 }); this.pon(0.03, this.tone_(1, 72), 1.1); this.p('glock', this.toneAt(g.b, 2, 84), g.at, 0.05, 0.8); break;
        // 落ちてくる低い風、やわらかくて重い「どさっ」、上がる「ふぁさっ」
        case 'tailFall': this.sx('whooshLong', { d: 0.6, v: 0.45, rate: 0.7, a: 0.3, r: 0.1 }); break;
        case 'tail': this.sx('flump', { v: 0.6 }); this.sx('thudL', { v: 0.5, rate: 0.8 }); this.p('bass', this.tone_(0, 33), 0, 0.35, 0.3); break;
        case 'tailUp': this.sx('fur', { v: 0.4 }); this.sx('swish2', { at: 0.22, v: 0.25, rate: 1.2 }); break;
        // 八夜: 流れ星の雨「しゃららら」（ウインドチャイムの録音と、格子の点を四つに割り、その拍の和音の高い音を下りながら）。ゴムが落ちる「ぽろぽろ」
        case 'meteor': this.sx('chimesD', { d: 1.4, v: 0.12, r: 0.4 }); g = this.grid(6, 0); n = 0; g.forEach(function (q, j) { var nx = g[j + 1] ? g[j + 1].at : q.at + 0.25, s; for (s = 0; s < 4; s++) { var at = q.at + (nx - q.at) * s / 4; if (at > 1.38) return; var l = ladder(self.deck && !self.deck.s.scene && q.b != null ? self.deck.chordAt(q.b) : self.chNow(), 84); self.p(n % 2 ? 'celesta' : 'glock', l[(7 - n % 8 + 8) % 8], at, 0.06 + 0.025 * Math.random(), 0.7); n++; } }); break;
        case 'crumbs': this.drops(0.02, 12, 0.9, 0.7, 500, 900, 'rub'); break;
        // 九夜: 鉛筆でこする「しゃかしゃか」、硬貨の「ちゃりん」「しゅるる」「ころころ」
        case 'rub': this.grain('scrib', 0, 0.85, 0.35, { a: 0.02, r: 0.1 }); this.sx('erase', { d: 0.85, v: 0.15, r: 0.2 }); break;
        case 'coinRoll': this.sx('coin2', { v: 0.3 }); this.sx('coinSpin', { at: 0.12, v: 0.35, d: 2.2, r: 0.3 }); this.p('glock', this.tone_(0, 88), 2.3, 0.04, 0.8); break;
        // 十夜: マグの影（その時の和音の低い音で、うなるように）、陶器の「ごとっ」とコーヒーの「ちゃぷ」、上がる「すっ」
        case 'mugDown': this.sx('whooshL', { d: 0.8, v: 0.3, rate: 0.55, a: 0.4, r: 0.2 }); this.nt('lowstr', bassOf(this.chNow().bass, 33), this.ctx.currentTime, 0.9, 0.25, this.sfx, { a: 0.4, r: 0.3, pri: 1 }); break;
        case 'mug': this.sx('mug', { v: 0.6 }); this.sx('splashS', { at: 0.13, v: 0.2, rate: 1.3 }); this.p('bell', this.tone_(0, 76), 0, 0.04, 0.35); break;
        case 'mugUp': this.sx('swish2', { v: 0.3, rate: 1.1 }); break;
        // 十一夜: 瓶の「カチン」と、そそぐ「とぽとぽ」2.3 秒、すする「ずずず…」
        case 'juice': this.sx('clink', { v: 0.35 }); this.p('glock', this.tone_(1, 84), 0, 0.05, 0.45); this.sx('pour', { at: 0.2, d: 2.3, v: 0.35, a: 0.15, r: 0.4 }); break;
        case 'juiceOut': this.sx('slurp', { d: 1.3, v: 0.45, a: 0.05, r: 0.3 }); break;
      }
    });
  };

  // ==================== クレヨン・シール・猫の音 ====================
  // 高さのある音は、どれもその時の和音の音（tone_）。絵と同時に起きる音（こする・はがす・貼る）は、その時に鳴らし、飾りの鈴だけ曲の格子の上に置く
  // 拍 b の次の格子の点から、n 個の格子の点の時刻（今からの秒）。曲がない時は、等間隔
  // 返り値は [{ at: 今からの秒, b: 拍（曲がなければ null） }]。toneAt(b, k, lo) は、その拍の和音の、lo より上の k 番目の音
  A.grid = function (n, from) { var d = this.deck, t = this.ctx.currentTime, out = [], u, b, i; from = from || 0; b = d && !d.dead && !d.s.scene ? d.beatNow(t + from) : NaN; if (!isFinite(b)) { for (i = 0; i < n; i++) out.push({ at: from + i * 0.25, b: null }); return out; } u = d.unit(); b = Math.ceil(b / u - 1e-6) * u; for (i = 0; i < n; i++) out.push({ at: Math.max(0, d.timeOf(b + i * u) - t), b: b + i * u }); return out; };
  A.toneAt = function (b, k, lo) { var d = this.deck; return d && !d.dead && !d.s.scene && b != null ? ladder(d.chordAt(b), lo)[k] : this.tone_(k, lo); };
  // クレヨンのひと筆: クレヨンで描いた録音の一部。circ は丸を描く筆（少し高く、明るく）
  A.crayon = function (at, len, circ, v) { v = v || 1; this.hit('paper', at, 0.1 * v, 0.7); this.withK('crayon', function () { this.grain('crayon', at, Math.max(0.08, len), 0.3 * v, { rate: circ ? 1.08 : 0.94, a: 0.015, r: 0.05 }); }); };
  // 小さな「ぽん」: 口の「ぽん」の録音を和音の音の近くの高さで、木琴の小さな一音と
  A.pon = function (at, m, v) { v = v || 1; this.sxAt('pop', m, { at: at, v: 0.35 * v }, 0.7, 1.5); this.p('marimba', m, at + 0.01, 0.1 * v, 0.3); };
  // シールをはがす「ぺりっ」
  A.peel = function (at) { this.sx('peel', { at: at, v: 0.3 }); this.sx('peel2', { at: at + 0.03, v: 0.12, d: 0.3 }); this.hit('paper', at + 0.1, 0.1, 1.9); };
  // 貼る「ぺたっ」
  A.petta = function (at, v) { v = v || 1; this.sx('stick', { at: at, v: 0.35 * v, d: 0.35 }); this.hit('paper', at + 0.03, 0.12 * v, 0.62); };
  // 「にゃ」: 子猫の鳴き声の録音を、和音の音の近くの高さで（元の高さから遠すぎる時は、そこまで）
  A.meow = function (at, m, v) { var a = this.sfxS('meow'), b = this.sfxS('meow2'), S = a && b ? (Math.abs(12 * Math.log(mtof(m) / a.f) / Math.LN2) <= Math.abs(12 * Math.log(mtof(m) / b.f) / Math.LN2) ? a : b) : a || b; if (!S) return; v = v || 1; this.withK('meow', function () { this.sx(S, { at: at || 0, v: 0.28 * v, rate: clamp(mtof(m) / S.f, 0.8, 1.3) }); }); };
  // ゴムがこすれる「キュッ」: 靴のゴムの録音を、少しだけ和音の高さに寄せて
  A.squeak = function (at, m, len, v) { var S = this.sfxS('squeak'); if (!S) return; v = v || 1; this.withK('squeak', function () { this.sx(S, { at: at || 0, v: 0.3 * v, d: Math.max(0.12, len + 0.08), rate: clamp(mtof(m + 24) / S.f, 0.85, 1.2), r: 0.04 }); }); };
  // 紙が巻き戻る: 本をめくる録音と、紙の「ぱらっ」、オルゴールの下がる音
  A.rewind = function (sec) { if (!this.ctx) return; sec = sec || 1; var i, n = Math.floor(sec * 16), k = this.clearKey(); this.withK('rewind', function () { this.grain('riffle', 0, sec, 0.12, { a: sec * 0.25, r: 0.15, rate: 1.15 }); this.sx('whooshLong', { d: sec, v: 0.08, a: sec * 0.5, r: 0.2, rate: 1.3 }); }); for (i = 0; i < n; i++) { var at = sec * (1 - Math.pow(1 - i / n, 0.7)); this.hit('paper', at, 0.1 + 0.08 * Math.random(), 1.6 + i / n); if (i % 3 === 0) this.p('mbox', k + 24 - TUNE[11 - (i / 3 | 0) % 12] + 12, at, 0.05); } this.hit('woodL', sec, 0.3); this.p('harp', k, sec + 0.02, 0.24); };

  // ==================== 主題 ====================
  // 1〜n 音め。n 音めは長く強く。12 音そろうと解決する
  A.motif = function (n, o) {
    if (!this.ctx) return 0; o = o || {}; n = clamp(n | 0, 1, 12); var k = o.key || this.keyNow(), sp = o.step || 0.34, v = o.v || 1, i, self = this, t = o.at || 0; this.duck(0.34, t + n * sp + 2.2);
    for (i = 0; i < n; i++) { var m = k + TUNE[i], last = i === n - 1, at = t + i * sp; this.p('mbox', m + 12, at, (last ? 0.62 : 0.4) * v, 2); this.p('mbox', m + 24, at, (last ? 0.16 : 0.1) * v, 2); this.nt('child', m, this.ctx.currentTime + at, last ? 1.5 : sp * 0.95, (last ? 0.3 : 0.2) * v, this.voice, { a: 0.05, r: last ? 0.5 : 0.14, pri: 1 }); if (last) this.p('piano', m, at, 0.3 * v, 2.4); }
    var te = t + (n - 1) * sp, now = this.ctx.currentTime, H = n === 12 ? [-12, -5, 0, 4, 7] : { 0: [-12, -5, 2], 4: [-12, -5, 2], 7: [-15, -8, 2], 9: [-15, -8, -1], 5: [-10, -3, 0], 2: [-10, -3, 5], 11: [-5, 2, 5] }[TUNE[n - 1]] || [-12, -5, 2];
    H.forEach(function (s, q) { self.nt('strings', k + s, now + te + 0.02, n === 12 ? 3.4 : 2.0, 0.3 * v, self.sfx, { a: 0.3, r: n === 12 ? 1.6 : 1.1, pri: 1 }); if (n === 12) { self.p('harp', k + s, te + 0.05 + q * 0.07, 0.3 * v, 2.6); self.nt('choir', k + s + (q > 1 ? 0 : 12), now + te + 0.05, 3.2, 0.26 * v, self.voice, { a: 0.35, r: 1.6, pri: 1 }); } });
    if (n === 12) { [12, 16, 19, 24].forEach(function (s, q) { self.p('glock', k + s + 12, te + 0.3 + q * 0.14, 0.22 * v, 2); }); } if (K.Scene) K.Scene.singT = Math.max(K.Scene.singT || 0, 0.4); return te + 1.6;
  };
  // 十二の文字の一音（終章）。大きく、美しく
  A.charNote = function (i) {
    if (!this.ctx) return; i = clamp(i | 0, 0, 11); var k = 62, m = k + TUNE[i], now = this.ctx.currentTime, self = this, sup = [[-12, -5, 4], [-8, -5, 0], [-10, -3, 2], [-15, -8, 2], [-13, -5, 2], [-8, -1, 2], [-7, 0, 4], [-10, -3, 5], [-3, 0, 4], [-7, 2, 4], [-5, 2, 5], [-24, -12, -5, 0, 4, 7]][i];
    this.p('mbox', m + 12, 0, 0.72, 2.4); this.p('mbox', m + 24, 0.012, 0.22, 2.4); this.p('piano', m, 0, 0.56, 2.6); this.p('bell', m + 12, 0, 0.26, 2.4); this.nt('child', m, now + 0.01, i === 11 ? 3.6 : 1.5, 0.4, this.voice, { a: 0.06, r: 0.6, pri: 1 });
    if (i === 11) { sup.forEach(function (s, q) { self.p('piano', k + s, q * 0.016, 0.4, 3.2); self.nt('strings', k + s, now + 0.02, 4.4, 0.4, self.sfx, { a: 0.12, r: 2.2, pri: 1 }); self.nt('choir', k + s + (s < -6 ? 12 : 0), now + 0.02, 4.4, 0.4, self.voice, { a: 0.16, r: 2.2, pri: 1 }); }); [0, 4, 7, 12, 16, 19, 24].forEach(function (s, q) { self.p('harp', k + s, 0.1 + q * 0.09, 0.4, 2.6); self.p('glock', k + 24 + s, 0.5 + q * 0.16, 0.2, 2); }); this.hit('cym', 0, 0.24); this.p('timp', 38, 0, 0.6, 2); }
    else if (this.sc !== 'reentry') sup.forEach(function (s) { self.nt('choirO', k + s, now + 0.02, 1.2, 0.2, self.voice, { a: 0.2, r: 0.8, pri: 1 }); }); if (i < 11) this.p('harp', k + sup[0] + 12, 0.03, 0.26, 2); if (K.Scene) K.Scene.singT = i === 11 ? 2 : 0.7;
    var d = this.deck; if (this.sc === 'reentry' && d && d.s.id === 'reentry' && i < 11) { var want = now - ((i + 1) * 4 - d.hb) * (60 / d.bpm()), df = want - 0; df = now + (d.hb - (i + 1) * 4) * (60 / d.bpm()); if (Math.abs(df - d.ht) < 1.5) d.ht += clamp((df - d.ht) * 0.6, -0.12, 0.12); }
  };
  // 一枚の絵のとき: その夜の曲の、いちばん有名な一節を、dur に収める
  A.replay = function (tr, dur) {
    if (!this.ctx) return; dur = dur || 1.9; var s = this.lastSong || SONGS[this.stageSong()] || SONGS.ash; prep(s); var h = s.hook, ml = s.mels[0], list = (s.pick || []).concat(ml).filter(function (q) { return q.b >= h[0] - 1e-6 && q.b < h[1] - 1e-6; }), self = this, k = (dur - 0.22) / (h[1] - h[0]), t0 = 0.22, lo = 99; list.forEach(function (q) { lo = Math.min(lo, q.m); }); var up = lo < 64 ? 12 : 0;
    list.forEach(function (q, i) { var at = t0 + (q.b - h[0]) * k, vv = i === 0 || q.b % s.meter === 0 ? 1.1 : 0.95; self.p('mbox', q.m + up + (q.m + up < 72 ? 12 : 0), at, 0.5 * vv, 1.6); self.p('piano', q.m + up, at, 0.42 * vv, Math.max(0.25, q.d * k)); var c = chAt(s.chs[0], Math.max(0, q.b)); if (Math.abs(c.b - Math.max(0, q.b)) < 1e-6) self.p('piano', bassOf(c.bass, 43), at, 0.3, 1.2); });
    var b = this.clearKey(); [0, 4, 7, 12].forEach(function (x, i) { self.p('mbox', b + 12 + x, dur + 0.12 + i * 0.06, 0.24, 2); self.p('piano', b + x, dur + 0.12 + i * 0.02, 0.2, 2); });
  };

  // ==================== OP（10 秒） ====================
  A.op = function () {
    if (!this.ctx) return; this.opStop(0.02); var t = this.ctx.currentTime, self = this, b = this.opBus, k = 62, ev = [], i, c = this.ctx; b.gain.cancelScheduledValues(t); b.gain.setValueAtTime(0.9, t + 0.03); if (this.deck) { this.deck.fade(0.4); this.deck = null; } this.sc = null; this.sceneUsed = true; this.crk.g.gain.setTargetAtTime(0, t, 0.2);
    ['violin', 'lowstr', 'child', 'heart', 'taikoS', 'taiko', 'piano', 'mbox', 'marimba', 'choirO', 'snare', 'gong', 'swell', 'glock'].forEach(function (q) { self.want(q); });
    function at(x, f) { ev.push([x, f]); }
    function nt(ins, m, x, d, v, o) { at(x, function () { o = o || {}; o.pri = 1; self.nt(ins, m, t + x, d, v, b, o); }); }
    function rel(x) { return t + x - c.currentTime; }
    function ping(x, v) { at(x, function () { self.nt('glock', 84, t + x, 0.12, v * 1.6, b, { pri: 1 }); self.withK('op', function () { self.sx('click', { at: rel(x), v: v * 0.5, bus: b }); }); }); }
    ping(0.0, 0.16); ping(0.55, 0.12); ping(1.1, 0.08);
    at(0.02, function () { self.withK('op', function () { self.sx('rumble', { at: rel(0.02), d: 2.6, v: 0.25, a: 1.1, r: 0.8, rate: 0.8, f: ['lowpass', 320, 0.7], bus: b }); }); self.nt('lowstr', 33, t + 0.02, 2.6, 0.3, b, { a: 1.1, r: 0.6, pri: 1 }); });
    nt('violin', 69, 1.4, 3.5, 0.3, { a: 0.7, r: 0.5 }); nt('lowstr', 38, 1.4, 3.6, 0.28, { a: 0.8, r: 0.5 });
    for (i = 0; i < 9; i++) (function (q) { at(1.62 + q * 0.2, function () { self.withK('op', function () { self.sx('st_hard.' + (1 + q % 2), { at: rel(1.62 + q * 0.2), v: 0.35 - 0.012 * q, rate: q % 2 ? 0.9 : 1, f: ['lowpass', 2400, 0.7], bus: b }); }); }); })(i);
    nt('child', k, 3.5, 0.34, 0.5); nt('child', k + 4, 3.86, 0.34, 0.52); nt('child', k + 7, 4.22, 0.95, 0.56, { r: 0.3 }); nt('mbox', k + 12, 3.5, 1, 0.16); nt('mbox', k + 16, 3.86, 1, 0.16); nt('mbox', k + 19, 4.22, 1.6, 0.18); nt('choirO', k - 5, 4.2, 1.0, 0.2, { a: 0.3 });
    for (i = 0; i < 11; i++) { var x = 5.2 + i * 0.1833; nt('marimba', k + TUNE[i], x, 0.5, 0.5 + 0.03 * i); nt('mbox', k + 12 + TUNE[i], x, 1, 0.36 + 0.03 * i); nt('piano', k + TUNE[i], x, 0.3, 0.3 + 0.03 * i); nt('taikoS', 60, x, 1, 0.3 + 0.035 * i); if (i % 2 === 0) nt('taiko', 60, x, 1, 0.36 + 0.03 * i); if (i > 4) nt('snare', 60, x + 0.0917, 1, 0.1 + 0.03 * i); if (i > 7) { nt('snare', 60, x + 0.0458, 1, 0.1 + 0.02 * i); nt('snare', 60, x + 0.1375, 1, 0.1 + 0.02 * i); } }
    nt('swell', 60, 5.25, 2, 0.5, { rate: 1.02 }); nt('lowstr', 38, 5.2, 2.16, 0.4, { a: 0.3, r: 0.05 }); nt('choirO', 57, 6.0, 1.36, 0.34, { a: 0.6, r: 0.05 }); nt('violin', 73, 6.4, 0.96, 0.34, { a: 0.3, r: 0.05 });
    at(7.1, function () { var z = t + 7.4; b.gain.setValueAtTime(0.9, z - 0.012); b.gain.linearRampToValueAtTime(0.0001, z); b.gain.setValueAtTime(0.9, z + 0.22); self.revRet.gain.setValueAtTime(self.revLv, z); self.revRet.gain.linearRampToValueAtTime(0.02, z + 0.04); self.revRet.gain.setValueAtTime(0.02, z + 0.55); self.revRet.gain.linearRampToValueAtTime(self.revLv, z + 0.65); });
    nt('heart', 60, 7.68, 1, 0.9); nt('heart', 60, 7.86, 1, 0.6);
    nt('piano', 38, 8.1, 2.6, 0.8); nt('piano', 50, 8.1, 2.6, 0.3); nt('piano', 31, 9.0, 3, 0.95); nt('piano', 43, 9.0, 3, 0.3); nt('gong', 60, 9.0, 1, 0.4); nt('heart', 60, 9.0, 1, 0.5);
    ev.sort(function (p, q) { return p[0] - q[0]; }); this.tl = { t0: t, ev: ev, i: 0 }; this.tick(true);
  };
  A.opStop = function (sec) { if (!this.ctx) return; sec = sec || 0.25; var t = this.ctx.currentTime, g = this.opBus.gain; if (this.tl) { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + sec); this.revRet.gain.cancelScheduledValues(t); this.revRet.gain.setTargetAtTime(this.revLv, t + sec, 0.1); } this.tl = null; };

  // ==================== できごと ====================
  A.ev = function (e, sim) {
    if (!this.ctx || !e) return; var self = this; this.withK(typeof e.a === 'string' ? e.type + ':' + e.a : e.type, function () { self.ev_(e, sim); });
  };
  // 知らない出来事の名前が来ても、何もしないで帰る（遊びの担当が新しい出来事を足してもよいように）
  A.ev_ = function (e, sim) {
    var t = this.ctx.currentTime, st = sim && sim.stage || {}, n, self = this, b = this.base(), k = this.clearKey(), m, ch; this.stg = st; void b;
    switch (e.type) {
      // 足音: その夜の地面の録音（草・土・木・雪・やわらかい所）。高さは少しずつ変える
      // 旅人のしぐさ（js/moves.js）: すべり出す時は、小石のこすれと短い風の音（どちらも録音）
      case 'tmove': if (e.a === 'slide') { this.sx('whooshS', { v: 0.11, rate: 0.85 }); for (n = 0; n < 6; n++) this.sx('pebble', { at: n * 0.07, v: 0.07 + 0.03 * Math.random(), rate: 0.65 + 0.3 * Math.random(), d: 0.12, r: 0.05 }); } break;
      // 足音は、曲の 16 分の格子に そろえる（次の格子まで 6 割以内なら待つ。絵とのずれは 0.08 秒まで）。旅人の足どりが曲にのる
      case 'step': var fs = this.th.st, atS = this.gridAt(t, 0.25, 0.6); this.stepN++; this.sx('st_' + (this.th.stp || 'soft'), { at: atS, v: fs[2] * 3.2 * (0.75 + 0.35 * Math.random()), rate: (this.stepN % 2 ? 1 : 0.92) * (0.95 + 0.1 * Math.random()), f: ['lowpass', Math.min(9000, fs[0] * 5), 0.7] }); if (this.thId === 'greek' || this.thId === 'atom') this.hit('tick', 0, 0.05, this.stepN % 2 ? 0.9 : 0.8); break;
      case 'mark':
        this.chainN++;
        // 光の音は拍の上で、その拍の旋律の音を鳴らす（六夜は光そのものが旋律）
        var qb = this.onBeat(this.idealOf(e), 0.12), at = qb.t - t;
        if (e.a && e.a.note != null) { var f = 261.63 * Math.pow(2, e.a.note / 12), ln = e.a.len || 0.55, hd = st.heard == null || e.X / C.SCROLL >= st.heard - 0.01, o = { v: hd ? 0.24 : 0.3, old: !hd, jump: true, who: 'mother', mute: true, at: at }; this.sing(f, ln * 0.96, o); if (K.Scene) K.Scene.singT = ln * 0.96; this.p('mbox', 72 + e.a.note, at, hd ? 0.14 : 0.1, 1.4); this.mk = { t: qb.t, m: 72 + e.a.note }; if (hd) { ch = this.deck && qb.b != null ? this.deck.chordAt(qb.b) : this.chNow(); m = 60 + e.a.note - 3; n = 0; while (ch.pcs.indexOf(((m % 12) + 12) % 12) < 0 && n++ < 6) m--; this.nt('choir', m, qb.t, ln, 0.3, this.voice, { a: 0.06, r: 0.3, pri: 1 }); this.nt('choir', 60 + e.a.note + 12, qb.t, ln, 0.16, this.voice, { a: 0.08, r: 0.3, pri: 1 }); this.p('piano', 60 + e.a.note, at, 0.26, ln); } }
        // 高い光ほど高い音: その拍の旋律の音と和音の音のうち、光の高さにいちばん近いもの（旅人が拾う時に歌うので、とっておく）
        else { this.openGate('mel', 4); m = this.lightMel(qb.b, this.lightP(e.y), 67, 91); if (this.starM) this.starM[e.X] = m; this.mk = { t: qb.t, m: m }; this.p('mbox', m, at, 0.22, 1.6); this.p('glock', m + 12, at + 0.006, 0.08, 1.2); }
        // 画面の光の輪を、音の鳴る時刻にそろえる（Scene が読む。音が先の拍なら、そのぶん遅らせて描く）
        e.sd = Math.max(0, qb.t - t); break;
      case 'miss': this.chainN = 0; if (e.a && e.a.note != null) { var qm = this.onBeat(this.idealOf(e), 0.12); this.p('mbox', 72 + e.a.note, qm.t - t, 0.2, 1.4); } else { this.closeGate('mel'); this.closeGate('vox'); this.hit('woodL', 0, 0.07, 0.7); } break;
      case 'star':
        // 旅人が光を拾った: 次の拍（すぐ前の拍から 60ms 以内なら今）に、その拍の旋律の音の鈴と、和音の音をもう一つ次の格子に
        var qs = this.onBeat(t, 0.06), as = qs.t - t;
        // 鈴も光の高さで（点が通った時の音より五度ほど上の所）。旅人は、その光の音を歌う
        e.sd = Math.max(0, as); if (e.a && e.a.note != null) { this.p('glock', 84 + e.a.note, as, 0.1, 1.4); } else { this.starN++; this.openGate('vox', 3.6); var a0 = this.lightNote(qs.b, this.lightP(e.y) + 7, 76, 93), a1 = this.toneAbove(a0, qs.b != null && this.deck ? qs.b + this.deck.unit() : null); this.p('bell', a0, as, 0.26, 1.6); this.p('mbox', a0 + 12, as + 0.004, 0.1, 1.6); this.p('mbox', a1, as + qs.u, 0.18, 1.6); if (st.bells) this.p('bell', a0 + 12, as + 0.01, 0.12, 1.6); this.voxStar(e, qs, sim); } break;
      // ぶつかる: 紙の箱を打つ録音と、やわらかい「どすっ」
      // a.by: 'chaser'（追ってくる影）なら低く重く、'twin'（もう一つの点）なら軽く
      case 'hit': var hb = e.a && e.a.by, hr = hb === 'chaser' ? 0.85 : hb === 'twin' ? 1.15 : 1; this.sx('card', { v: 0.6, rate: hr }); this.sx('thudL', { v: hb === 'twin' ? 0.35 : 0.5, rate: 0.9 * hr }); this.hit('paper', 0, 0.26, 0.7 * hr); this.hit('bdrum', 0, hb === 'twin' ? 0.2 : 0.3, hr); break;
      case 'ring': var dn = e.a && e.a.down; this.sx('whoosh', { v: 0.25, d: 0.5, rate: dn ? 0.8 : 1.2, r: 0.15 }); for (n = 0; n < 4; n++) this.p('glock', this.tone_(dn ? 3 - n : n, 76), 0.04 + n * 0.055, 0.16, 1.2); break;
      case 'jump': case 'hop': this.sx('swish', { v: 0.12, rate: 1.05 + 0.15 * Math.random() }); m = this.sing(this.hz(e.y) * 1, 0.1, { v: 0.05, jump: true }); if (m) m.s.playbackRate.exponentialRampToValueAtTime(m.rt * 1.18, t + 0.14); break;
      case 'land': this.sx('thudS', { v: 0.35, rate: 0.9 }); break;
      case 'beat': this.hit('heart', 0, e.a && e.a.n === 2 ? 0.6 : 0.5, e.a && e.a.n === 2 ? 1.18 : 1); this.hit('heart', 0.16, 0.28, 0.9); this.sx('swish', { v: 0.1, rate: e.a && e.a.n === 2 ? 1.35 : 1.15 }); break;
      case 'obsHit': this.sx('thudS', { v: 0.5, rate: 1.2 }); this.sx('whooshS', { v: 0.08, rate: 1.4 }); break;
      case 'bounce': this.sx('swish', { v: 0.16, rate: 0.7 }); this.hit('glock', 0, 0.25, 1.5); break;
      // 物理のふるまいの音（録音の効果音だけ）
      case 'slip': this.sx('whooshS', { v: 0.12, rate: 0.7 }); for (n = 0; n < 8; n++) this.sx('pebble', { at: n * 0.06, v: 0.06 + 0.03 * Math.random(), rate: 0.6 + 0.3 * Math.random(), d: 0.12, r: 0.05 }); break;
      case 'roll': case 'trip': this.sx('thudS', { v: 0.28, rate: 1.05 }); this.sx('swish', { at: 0.05, v: 0.08, rate: 0.8 }); break;
      case 'crash': this.sx('thudL', { v: 0.42, rate: 0.95 }); this.sx('roll', { at: 0.04, d: 0.7, v: 0.16, a: 0.04, r: 0.3 }); for (n = 0; n < 3; n++) this.sx('thudS', { at: 0.18 + n * 0.17, v: 0.16 - n * 0.04, rate: 1 + n * 0.08 }); break;
      case 'sprawl': this.sx('thudS', { v: 0.3, rate: 0.8 }); this.sx('pslide', { at: 0.03, d: 0.35, v: 0.1, r: 0.15 }); break;
      case 'sprint': this.sx('swish', { v: 0.14, rate: 1.2 }); break;
      case 'scarf': [0, 4, 7, 12, 16].forEach(function (s, i) { self.p('harp', k + 12 + s, i * 0.13, 0.4, 2); self.p('mbox', k + 24 + s, i * 0.13, 0.16, 2); }); this.nt('choirO', k + 4, t + 0.3, 1.6, 0.26, this.voice, { a: 0.4, r: 1, pri: 1 }); this.nt('choirO', k + 7, t + 0.3, 1.6, 0.22, this.voice, { a: 0.4, r: 1, pri: 1 }); break;
      case 'check': this.sx('flip', { v: 0.2, d: 0.14, r: 0.05 }); this.p('harp', this.tone_(0, 67), 0, 0.36); this.p('harp', this.tone_(2, 67), 0.1, 0.36); this.p('mbox', this.tone_(1, 79), 0.2, 0.2); break;
      // 鳥: 羽ばたきの録音
      case 'birdOff': this.sx('wings', { v: 0.4 }); this.sx('wing1', { at: 0.14, v: 0.25 }); this.p('mbox', this.tone_(0, 84), 0.1, 0.14); break;
      case 'birdDive': this.sx('whoosh', { v: 0.22, rate: 0.85 }); break;
      case 'peck': for (n = 0; n < 3; n++) { this.hit('wood', n * 0.12, 0.3, 0.8); this.sx('peck', { at: n * 0.12, v: 0.3, d: 0.08, r: 0.03 }); } break;
      case 'wordFall': this.sx('whooshS', { v: 0.15, rate: 0.9 }); break;
      case 'wordLand': this.hit('bdrum', 0, 0.36); this.hit('paper', 0, 0.16, 0.8); this.p('piano', this.tone_(e.a == null ? 0 : e.a % 4, 60), 0, 0.34, 1.6); break;
      case 'chaser': this.nt('lowstr', 31, t, 0.9, 0.34, this.sfx, { a: 0.2, r: 0.6, pri: 1 }); this.nt('lowstr', 32, t, 0.8, 0.2, this.sfx, { a: 0.3, r: 0.6, pri: 1 }); break;
      case 'chaserGone': this.sx('whooshL', { v: 0.3, d: 0.7, rate: 0.7, r: 0.3 }); break;
      case 'enter': this.sing(mtof(k + 4), 0.2, { v: 0.12, jump: true }); this.sing(mtof(k + 7), 0.34, { v: 0.13, at: 0.22 }); this.p('harp', k + 12, 0, 0.3); this.p('harp', k + 19, 0.12, 0.3); break;
      // 消しゴム: ドラ・ティンパニの連打の録音（低い地鳴り）と、消しゴムでこする録音
      case 'eraserWarn': this.hit('gong', 0, 0.4); this.sx('rumble', { d: 1.4, v: 0.4, a: 0.9, r: 0.3 }); this.nt('lowstr', 28, t, 1.2, 0.5, this.sfx, { a: 0.7, r: 0.4, pri: 1 }); this.nt('lowstr', 34, t + 0.1, 1.1, 0.34, this.sfx, { a: 0.8, r: 0.4, pri: 1 }); break;
      case 'graze': this.sx('erase', { v: 0.3, d: 0.16, r: 0.06 }); break;
      case 'eraser': this.hit('gong', 0, 0.6, 0.8); this.sx('erase', { v: 0.5, d: 1.0, r: 0.3 }); this.sx('rumble', { v: 0.3, d: 1.2, a: 0.05, r: 0.5 }); this.hit('taiko', 0, 0.6); this.nt('lowstr', 28, t, 1.4, 0.5, this.sfx, { a: 0.1, r: 0.8, pri: 1 }); break;
      // 火花: マッチに火がつく録音と、鉄琴
      case 'spark': this.sx('ignite', { v: 0.35, d: 0.5, r: 0.2 }); for (n = 0; n < 4; n++) this.p('glock', this.tone_(n, 84), 0.03 + n * 0.045, 0.2); break;
      case 'relight': [0, 1, 2, 3].forEach(function (q) { self.nt('choirO', self.tone_(q, 57), t, 1.1, 0.3, self.voice, { a: 0.25, r: 1.0, pri: 1 }); self.p('harp', self.tone_(q, 64), q * 0.07, 0.36); }); this.p('bell', this.tone_(0, 76), 0.28, 0.24); this.sx('match', { v: 0.3, d: 0.7, r: 0.3 }); break;
      case 'low': this.p('felt', k + 7, 0, 0.36, 0.5); this.p('felt', k + 3, 0.28, 0.36, 0.9); this.hit('heart', 0.1, 0.4); break;
      case 'dark': this.hit('gong', 0, 0.5, 0.9); this.sx('whooshLong', { v: 0.3, d: 0.5, rate: 0.6, r: 0.2 }); this.p('piano', 33, 0, 0.5, 2); this.hit('heart', 0.3, 0.6); this.closeGate('mel'); this.closeGate('vox'); this.hint = -9; break;
      // なぞりの始まり: 点の高さの、ガラスのような一音（弓でこすった鉄琴の録音）
      case 'traceStart': this.nt('glass', 69 + 12 * Math.log(this.hz(e.y) / 440) / Math.LN2, t, 0.34, 0.12, this.sfx, { a: 0.08, r: 0.2, pri: 1 }); this.p('glock', this.tone_(1, 84), 0, 0.12); break;
      case 'trace': this.chainN += 2; this.openGate('mel', 5.2); this.openGate('vox', 4.4); var g2 = e.a && e.a.grade === 2; for (n = 0; n < (g2 ? 6 : 4); n++) { this.p('harp', this.tone_(n, 67), n * 0.06, 0.4); this.p('mbox', this.tone_(n, 79), n * 0.06, 0.24); } [0, 1, 2].forEach(function (q) { self.nt('choir', self.tone_(q, 62), t + 0.06, g2 ? 1.4 : 0.8, g2 ? 0.3 : 0.2, self.voice, { a: 0.12, r: 0.8, pri: 1 }); }); if (g2) { this.hit('cym', 0.02, 0.22); this.hit('tri', 0.3, 0.3); for (n = 0; n < 3; n++) this.p('glock', this.tone_(n + 1, 91), 0.4 + n * 0.1, 0.2); } if (this.sc === 'stage' || !this.sceneUsed) this.sing(mtof(this.tone_(1, 69)), 0.5, { v: 0.1, jump: true }); break;
      case 'traceMiss': this.p('felt', this.tone_(1, 62), 0, 0.2, 0.4); this.p('felt', this.tone_(0, 60), 0.14, 0.18, 0.5); break;
      case 'chainLost': this.hit('paper', 0, 0.16, 0.6); this.sx('whooshL', { v: 0.12, rate: 0.85, d: 0.25 }); break;
      // 三夜: クレヨンが点に顔を描く（目・目・口。絵の筆の動きと同じ時刻）
      case 'faceDraw': var fd = e.a && e.a.dur || 1.7; this.crayon(0, fd * 0.28, true); this.crayon(fd * 0.3, fd * 0.25, true); this.crayon(fd * 0.58, fd * 0.34, false, 1.1); break;
      case 'faceDone': var gfd = this.grid(1, 0.05)[0]; this.pon(0, this.tone_(0, 72)); this.p('mbox', this.toneAt(gfd.b, 2, 84), gfd.at, 0.08, 1.2); break;
      // シールが飛ぶ: はがす音、飛ぶ風、飛ぶ間の格子の点に小さな鈴（その拍の和音の音で、上へ）
      case 'sticker': var dl = e.a && e.a.delay || 0.75; this.peel(0); this.sx('whooshLong', { at: 0.12, d: dl * 0.85, v: 0.08, a: dl * 0.35, r: 0.15, rate: 1.2 }); this.grid(3, 0.15).forEach(function (q, i) { if (q.at < dl - 0.05) self.p('glock', self.toneAt(q.b, i + 1, 84), q.at, 0.05 + 0.01 * i, 1); }); break;
      case 'stickerOn': var gso = this.grid(1, 0)[0]; this.petta(0, 1); this.p('mbox', this.toneAt(gso.b, 1, 79), gso.at, 0.12, 1.4); break;
      case 'cat': this.meow(0, this.tone_(1, 76), 1); break;
      case 'catOn': var gco = this.grid(1, 0)[0]; this.petta(0, 0.7); this.p('mbox', this.toneAt(gco.b, 2, 84), gco.at, 0.09, 1.2); break;
      // 十二夜: 消しゴムがシールの上で止まる。「キュッ」の二つめは、曲の格子の点で
      // 夜ごとの見せ場（机の上の物が入ってくる。A.fx）
      case 'galileo': case 'ballGo': case 'waveRise': case 'sneezeIn': case 'sneeze': case 'rulerFall': case 'ruler': case 'omelet': case 'flip': case 'tailFall': case 'tail': case 'tailUp': case 'meteor': case 'crumbs': case 'rub': case 'coinRoll': case 'mugDown': case 'mug': case 'mugUp': case 'juice': case 'juiceOut': this.fx(e.type, e); break;
      case 'stickerStall': var sdu = e.a && e.a.dur || 0.75, gst = this.grid(4, 0.28).filter(function (q) { return q.at <= sdu - 0.2; })[0], sq = this.tone_(0, 79); this.squeak(0, sq, 0.2); this.squeak(gst ? gst.at : sdu * 0.5, gst ? this.toneAt(gst.b, 0, 79) : sq, 0.22); break;
      case 'memo': this.scrib(e.a && e.a.mood === 'sad' ? 6 : 9, 0.05, e.a && e.a.mood === 'sad'); if (e.a && e.a.mood === 'sad') this.p('felt', k + 3, 0.1, 0.14, 1); break;
      case 'ask': this.scrib(6, 0.05); this.p('mbox', this.tone_(0, 79), 0.45, 0.22); this.p('mbox', this.tone_(1, 79) + 0, 0.62, 0.26); break;
      case 'answer': this.beep(0.7); break;
      case 'reply': if (e.a && e.a.ok) { [0, 1, 2].forEach(function (q) { self.p('mbox', self.tone_(q, 76), q * 0.11, 0.32); self.p('harp', self.tone_(q, 64), q * 0.11, 0.26); }); this.sing(mtof(this.tone_(2, 67)), 0.4, { v: 0.12, at: 0.24, jump: true }); if (K.Scene) K.Scene.singT = 0.5; } else this.p('felt', this.tone_(0, 57), 0, 0.22, 1); this.scrib(4, 0.035); break;
      case 'friend': for (n = 0; n < 5; n++) { m = k + (k < 60 ? 12 : 0) + TUNE[n]; this.p('harp', m, n * 0.12, 0.46, 1.6); this.nt('horn', m, t + n * 0.12, n === 4 ? 1.1 : 0.14, 0.4, this.sfx, { a: 0.03, r: 0.3, pri: 1 }); this.p('mbox', m + 12, n * 0.12, 0.2); } this.nt('choir', k + (k < 60 ? 12 : 0), t + 0.48, 1.2, 0.3, this.voice, { a: 0.15, r: 0.8, pri: 1 }); this.nt('choir', k + (k < 60 ? 19 : 7), t + 0.48, 1.2, 0.26, this.voice, { a: 0.15, r: 0.8, pri: 1 }); this.sx('whoosh', { v: 0.12, rate: 1.1, a: 0.1 }); break;
      case 'clear': this.starN = 0; if (st.boss) { [0, 7, 12, 16].forEach(function (p, i) { self.p('mbox', k + 12 + p, 0.2 + i * 0.16, 0.3, 2.4); }); break; } if (this.deck && !this.deck.s.scene) { this.deck.fade(1.3); this.deck = null; } [0, 4, 7, 12, 16].forEach(function (p, i) { self.p('piano', k + p, i * 0.09, 0.44, 2.4); self.p('bell', k + 12 + p, i * 0.09, 0.16, 2); self.nt('strings', k + p - (i < 2 ? 12 : 0), t + 0.04, 1.6, 0.26, self.sfx, { a: 0.2, r: 1.2, pri: 1 }); }); this.nt('choir', k + 4, t + 0.1, 1.4, 0.24, this.voice, { a: 0.2, r: 1, pri: 1 }); this.nt('choir', k + 12, t + 0.1, 1.4, 0.2, this.voice, { a: 0.2, r: 1, pri: 1 }); break;
      // 灯が 0.36 より下の間、遊びの側がだんだん速く出す鼓動（a.k 0〜1）: 胸に当てたマイクで録った心臓の音を二つ（どっ・くん）。曲より小さく
      case 'lowBeat': n = clamp(e.a && e.a.k != null ? +e.a.k : 0.5, 0, 1); this.lowBeatT = t; this.hit('heart', 0, 0.16 + 0.16 * n); this.hit('heart', 0.17 - 0.03 * n, 0.1 + 0.1 * n, 1.06); break;
      // お題の返事の印が一本増えた（a.n 1・2）: 鉛筆の小さな一画と、その拍の和音の音の鈴（二本めは一つ上）
      case 'askMark': var gam = this.grid(1, 0)[0], an = clamp(e.a && e.a.n || 1, 1, 3); this.sx('stroke', { v: 0.2, d: 0.16, r: 0.05, rate: 1.1 }); this.p('bell', this.toneAt(gam.b, an, 79), gam.at, 0.09 + 0.03 * an, 1.2); break;
      // 上り坂が続いて消しゴムが速くなった（a.k）: こする音を一度強く。しばらくは伸ばす音も速く・強く（毎コマの所）
      case 'eraserRush': n = clamp(e.a && e.a.k != null ? +e.a.k : 0.5, 0, 1.5); this.rushK = n; this.rushT = t + 2.4; this.sx('erase', { v: 0.35 + 0.25 * n, d: 0.6, r: 0.15, rate: 1.15 + 0.3 * n }); break;
      // 輪のそばの壁に当たって線が切れた: 紙が破れる音
      case 'wallBreak': this.sx('tear', { v: 0.45, rate: 0.85 + 0.15 * Math.random() }); this.hit('paper', 0, 0.22, 0.7); this.sx('thudS', { at: 0.02, v: 0.2, rate: 1.2 }); break;
      case 'fail':
        this.starN = 0; if (this.deck && this.sc === 'stage') { this.deck.fade(0.9); this.deck = null; } if (this.tape) { this.tape.offset.cancelScheduledValues(t); this.tape.offset.setTargetAtTime(-900, t, 0.3); this.tape.offset.setTargetAtTime(0, t + 1.2, 0.1); }
        if (e.a === 'void') { this.sx('whooshLong', { v: 0.35, d: 1.6, rate: 0.5, r: 0.8 }); this.p('bell', 58, 0.1, 0.24, 2); } else if (e.a === 'dark') { this.sx('rumble', { v: 0.35, d: 1.4, a: 0.03, r: 0.6 }); this.p('piano', 45, 0, 0.4, 2); this.p('piano', 33, 0.05, 0.4, 2); } else { this.sx('whooshL', { v: 0.3, d: 0.7, rate: 0.7, r: 0.3 }); this.sx('thudL', { v: 0.3 }); this.p('felt', k + 3, 0.05, 0.3, 1); this.p('felt', k - 5, 0.2, 0.3, 1.4); } break;
    }
  };

  // ==================== 毎コマ ====================
  A.frame = function (o) {
    if (!this.ctx) return; var t = this.ctx.currentTime, sp = clamp((o.vel || 0) / 300, 0, 1), self = this, rate = o.rate == null ? 1 : o.rate, light = o.light == null ? 1 : o.light, tr = o.trace ? 1 : 0, ds = !!o.dark || o.dark == null && light <= 0, goal, f0, cut, d;
    if (this.paused) this.unduck(); if (!this.sceneUsed && this.sc !== 'stage') this.auto(); this.frameT = t; this.er = clamp(o.eraser || 0, 0, 1); this.light = light; SUP.on = o.sup ? 1 : 0;
    // 面の時刻
    if (o.st != null && o.hold) { this.sclk = { st: o.st, ct: t + 0.6, r: 1 }; this.stOff = t + 0.6 - o.st; this.vclk = null; this.mref = null; this.st = o.st; this.lastFT = t; } /* スタートの「よーい」の間: 面の時計を 0.6 秒先に止めておく（曲は「ドン」で頭から） */
    else if (o.st != null) {
      if (this.sc === 'stage' && this.st != null && o.st < this.st - 1.2 && this.deck) { this.st = o.st; this.ended = false; this.beginStage(); }
      // 面の時計。ふつうは面の時刻と ctx の差をなめらかにし、時間の遅い所（五夜）は今の速さで写す
      // 実際の面の進みの速さ（約 1 秒ごとに測る）。コマ落ちで面が遅れつづける時は、曲もその速さについていく
      // 一度だけのつまずき（音の時計やコマの一回の遅れ）では切りかえない。同じ向きに 2 回つづけて 5% 以上ずれた時だけ
      if (!this.mref || o.st < this.mref.st - 0.01 || t - this.mref.t > 1.6) this.mref = { t: t, st: o.st, r: 1, n: 0 }; else if (t - this.mref.t >= 0.8) { var mr = (o.st - this.mref.st) / (t - this.mref.t), dv = Math.abs(mr - 1) > 0.05 ? (mr > 1 ? 1 : -1) : 0; this.mref = { t: t, st: o.st, r: dv && this.mref.dv === dv ? (mr + this.mref.m) / 2 : 1, m: mr, dv: dv }; }
      var rr = Math.abs(rate - 1) > 0.001 ? clamp(rate, 0.02, 2.0) : Math.abs(this.mref.r - 1) > 0.05 ? clamp(this.mref.r, 0.3, 1.1) : 1, off = t - o.st;
      // ずれの直しは、1 秒あたり 2.5% までにする（画面のコマのゆれで、曲の速さがゆれないように）。0.25 秒より大きくずれたら合わせなおす
      var dtf = clamp(t - (this.lastFT || t), 0, 0.1);
      if (rr === 1) { var mx = 0.025 * dtf + 0.0004; if (this.vclk) { this.stOff = t - this.vclk.st; this.vclk = null; } if (this.st == null || !this.sclk || Math.abs(off - this.stOff) > 0.25) this.stOff = off; else this.stOff += clamp((off - this.stOff) * 0.08, -mx, mx); this.sclk = { st: o.st, ct: o.st + this.stOff, r: 1 }; }
      else {
        // 時間の速さが変わる所: 曲の時計（vclk）は、その速さへ 0.3 秒ほどでなめらかに寄り、面の時刻とのずれも少しずつ直す（拍が毎コマ揺れないように）
        var v = this.vclk || (this.vclk = { st: this.sclk ? this.stAt(t) : o.st, r: this.sclk ? this.sclk.r : 1 }), er; v.st += v.r * dtf; er = o.st - v.st; if (Math.abs(er) > 1.2) { v.st = o.st; er = 0; }
        v.r += (rr + clamp(er * 1.5, -0.4, 0.4) - v.r) * clamp(dtf * 3.3, 0, 1); v.r = clamp(v.r, 0.03, 2.1); this.stOff = t - v.st; this.sclk = { st: v.st, ct: t, r: v.r };
      }
      this.st = o.st; this.lastFT = t; var hs_ = this.stg && this.stg.heard || K.state && K.state.stage && K.state.stage.heard; this.heard = !!(hs_ && o.st >= hs_ - 0.06);
      // 面の曲の切りかえ（十二夜の終わり: 小節の頭で、オルゴールの「蛍の光」へ）
      var sgd = this.sc === 'stage' && this.deck && this.deck.seg, nsg = sgd && sgd.plan.at(o.st + 0.3 * rr); if (nsg && nsg !== sgd) { this.ended = nsg.id === 'bossEnd'; this.setDeck(nsg.id, 0, 1.0, 0.05, nsg); }
      else if (!sgd && this.sc === 'stage' && this.isBoss() && !this.ended) { goal = K.state && K.state.stage && K.state.stage.goal || this.stg && this.stg.goal; if (goal ? o.st >= goal - 8 : (o.prog || 0) > 0.833) { this.ended = true; this.setDeck('bossEnd', 0, 1.0, 0.4); } }
    }
    if (o.prog != null) this.prog = clamp(o.prog, 0, 1); var ch = o.chain != null ? o.chain : this.chainN; this.dens = ch + (this.prog > 0.85 ? 4 : 0) + (rate > 1.3 ? 3 : rate > 1.12 ? 1 : 0); /* 速い時は、パートが増える */
    // 軌跡の高さ: 点（ハート）が高いほど曲が明るく、旋律に 一つ上の八度（チェレスタ）が重なる。低いほど こもって、一つ下の八度（ピチカート）が重なる
    if (o.y != null && this.sc === 'stage') { var hk0 = clamp((C.BOT - o.y) / (C.BOT - C.TOP), 0, 1), dtH = clamp(t - (this.hkT || t), 0, 0.2); this.hkT = t; this.hk = this.hk == null ? hk0 : this.hk + (hk0 - this.hk) * (1 - Math.exp(-dtH / 0.35)); this.hiK = clamp((this.hk - 0.6) / 0.25, 0, 1); this.loK = clamp((0.34 - this.hk) / 0.24, 0, 1); } else { this.hk = null; this.hiK = this.loK = 0; } this.darkK = ds ? 1 : 0; this.gates();
    // 点の音と旅人の輪唱（面の曲の格子の上で）
    if (o.hold) this.lineOn = false; else this.lineFrame(o, t); var ln = this.lineOn && this.penM != null;
    // 筆。なぞりが合うと、澄んだ音程になる。面では、うなりの高さも点の音（その時の和音の音）にそろえ、なぞっていない時のうなりは点の音にまかせる
    f0 = ln ? mtof(this.penM) : this.hz(o.y == null ? 300 : o.y); this.scratch.g.gain.setTargetAtTime(sp * (tr ? 0.02 : 0.06), t, 0.03); this.humTo(f0, t, tr ? 0.025 : 0.05); this.humG.gain.setTargetAtTime(tr ? 0.07 + 0.03 * sp : ln ? 0 : sp * 0.022, t, 0.06); this.hum2G.gain.setTargetAtTime(tr ? 0.03 : ln ? 0 : sp * 0.004, t, 0.06);
    var rk = t < (this.rushT || 0) ? this.rushK || 0 : 0; this.eraserN.g.gain.setTargetAtTime((o.eraser || 0) * 0.14 * (1 + 0.6 * rk), t, 0.12); if (this.eraserN.s) this.eraserN.s.playbackRate.setTargetAtTime(1 + 0.45 * rk, t, 0.15); this.flowN.g.gain.setTargetAtTime(Math.abs(o.flow || 0) / 130 * 0.11, t, 0.2);
    var am = this.th.am; if (am) { var sw = 0.6 + 0.4 * Math.sin(t * P2 / am[3]); this.amb.g.gain.setTargetAtTime(am[2] * sw * this.vol.bgm * 0.8, t, 0.2); this.amb2.g.gain.setTargetAtTime(am[2] * 0.12 * (0.5 + 0.5 * Math.sin(t * P2 / (am[3] * 1.7) + 1)) * this.vol.bgm, t, 0.3); }
    // 時間の遅れ（五夜）: 曲は面の時計について遅くなる（上の sclk）。音の高さは変えず、こもらせるだけ
    this.rate = clamp(rate, 0.25, 1); this.tempo = 1; void d; /* 速い時は テンポだけ上げて、音の高さは上げない */
    // 灯: 弱いと高い音が痩せ、消えると低い音と心音だけ
    cut = 18000; if (rate < 0.6) cut = 900 + 12000 * rate; if (light < 0.36) cut = Math.min(cut, 1500 + (light / 0.36) * 4200); if (ds) cut = 380; if (this.hk != null && !ds && !o.hold) cut = Math.min(cut, 4000 + 14000 * this.hk); this.lpTo(Math.round(cut / 50) * 50, ds ? 0.12 : 0.18); if (this.er > 0.6 && this.isBoss()) this.bLP.Q.value = 0.5;
    var crk = o.soot != null && o.soot > 0 && !this.heard ? 0.16 : 0; if (crk !== this.crkV) { this.crkV = crk; this.crk.g.gain.setTargetAtTime(crk, t, 0.3); }
    if ((ds || light < 0.25 && t - (this.lowBeatT || -9) > 2.5) && t > (this.beatT || 0)) { this.beatT = t + (ds ? 0.62 : 0.6 + light); this.hit('heart', 0, ds ? 0.55 : 0.4); this.hit('heart', 0.18, ds ? 0.36 : 0.26); }
    while (this.voxQ.length && this.voxQ[0][0] <= t) { var q = this.voxQ.shift(); if (this.gateV.vox > 0.5 && K.Scene && t - q[0] < 0.15) K.Scene.singT = Math.min(q[1], 1.6); } void self;
  };
  // 止める: 筆・風を消し、曲は遠のく
  A.quiet = function () { if (!this.ctx) return; var t = this.ctx.currentTime; [this.scratch.g, this.humG, this.hum2G, this.eraserN.g, this.flowN.g, this.amb.g, this.amb2.g].forEach(function (g) { g.gain.setTargetAtTime(0, t, 0.06); }); this.lp.frequency.setTargetAtTime(18000, t, 0.1); this.rate = 1; this.tempo = 1; this.tapeV = 0; if (this.tape) this.tape.offset.setTargetAtTime(0, t, 0.1); this.darkK = 0; SUP.on = 0; if (this.sc === 'stage' && this.deck && !this.deck.s.scene) { this.paused = true; this.gateT.mel = this.gateT.vox = -9; [this.duckG.gain, this.duckW.gain].forEach(function (g) { g.cancelScheduledValues(t); g.setTargetAtTime(0.4, t, 0.25); }); this.lpTo(1400, 0.2); } else this.lpTo(18000, 0.1); if (this.crkV) { this.crkV = 0; this.crk.g.gain.setTargetAtTime(0, t, 0.2); } };
  A.mute = function (on) { if (!this.ctx || this.offline) return; if (on) this.ctx.suspend(); else this.ctx.resume(); };
  A.startMusic = function () { var self = this; if (this.timer || this.offline) return; this.timer = setInterval(function () { self.tick(); }, 60); if (this.pendSc !== undefined) { var n = this.pendSc; this.pendSc = undefined; this.sc = undefined; this.scene(n); } };
  // 60 ミリ秒ごと: 0.3 秒先まで予約する
  A.tick = function (force) {
    var c = this.ctx, now, i, e, self = this; if (!c || !force && !this.offline && c.state !== 'running') return; now = c.currentTime; if (!this.offline) this.work(16); else if (this.ends_) { this.ends_ = this.ends_.filter(function (x) { return x > now; }); this.nv = this.ends_.length; }
    this.auto(); var scr = K.state && K.state.screen; if (this.sceneUsed && (this.sc === 'stage' || this.sc === 'clear') && (scr === 'select' || scr === 'title')) this.scene('title'); if (this.paused && this.sc !== 'stage') this.unduck(); this.gates();
    for (i = 0; i < this.decks.length; i++) { this.decks[i].tick(now); } this.decks = this.decks.filter(function (d) { return !d.killAt || now <= d.killAt; }); if (this.tl) { while (this.tl && this.tl.i < this.tl.ev.length && this.tl.t0 + this.tl.ev[this.tl.i][0] < now + 0.3) { e = this.tl.ev[this.tl.i++]; if (this.tl.t0 + e[0] > now - 0.1) e[1](); } if (this.tl && this.tl.i >= this.tl.ev.length && now > this.tl.t0 + 14) this.tl = null; } void self;
  };
  K.audio = new Audio();
})(typeof window !== 'undefined' ? window : globalThis);
