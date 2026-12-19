/* 詰将棋の小さな頭脳（ブラウザ・Web Worker・Node で同じものを使う）
 * 盤: sq = r*9 + c。r=0 が一段目、c=0 が９筋（左端）。筋 = 9-c、段 = r+1。
 * 駒: 攻方（先手）は正、玉方（後手）は負。1歩 2香 3桂 4銀 5金 6角 7飛 8玉、成りは +8（9と 10成香 11成桂 12成銀 14馬 15龍）。
 * 持駒: hand[0] は攻方、hand[1] は玉方。添字は駒の種類 1..7。玉方の持駒は「残り全部」（詰将棋の決まり）。
 * 無駄合: 遠くからの王手に間へ打つ合駒は、取られて2手延びるだけなら数えない（+2 手まで猶予して判定する）。
 */
(function (root) {
  'use strict';
  var P = 1, L = 2, N = 3, S = 4, G = 5, B = 6, R = 7, K = 8;
  var KANJI = { 1: '歩', 2: '香', 3: '桂', 4: '銀', 5: '金', 6: '角', 7: '飛', 8: '玉', 9: 'と', 10: '杏', 11: '圭', 12: '全', 14: '馬', 15: '龍' };
  var NAME = { 1: '歩', 2: '香', 3: '桂', 4: '銀', 5: '金', 6: '角', 7: '飛', 8: '玉', 9: 'と', 10: '成香', 11: '成桂', 12: '成銀', 14: '馬', 15: '龍' };
  var TOTAL = [0, 18, 4, 4, 4, 4, 2, 2];
  var SFEN_CH = { p: 1, l: 2, n: 3, s: 4, g: 5, b: 6, r: 7, k: 8 };
  var CH_SFEN = ['', 'p', 'l', 'n', 's', 'g', 'b', 'r', 'k'];
  var ZEN = ['', '１', '２', '３', '４', '５', '６', '７', '８', '９'];
  var KAN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

  // 攻方から見た利き（dr は段の増減。玉方は符号を反転して使う）
  var GOLD = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0]];
  var STEP = {
    1: [[-1, 0]], 3: [[-2, -1], [-2, 1]], 4: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 1]], 5: GOLD,
    8: [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]],
    9: GOLD, 10: GOLD, 11: GOLD, 12: GOLD, 14: [[-1, 0], [0, -1], [0, 1], [1, 0]], 15: [[-1, -1], [-1, 1], [1, -1], [1, 1]]
  };
  var SLIDE = { 2: [[-1, 0]], 6: [[-1, -1], [-1, 1], [1, -1], [1, 1]], 7: [[-1, 0], [1, 0], [0, -1], [0, 1]], 14: [[-1, -1], [-1, 1], [1, -1], [1, 1]], 15: [[-1, 0], [1, 0], [0, -1], [0, 1]] };

  // ゾブリストの乱数（決まった種から作るので、どこで動かしても同じ）
  var seed = 0x9e3779b9;
  function rnd() { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed; }
  var ZB = [], ZH = [];
  for (var i = 0; i < 81 * 32; i++) ZB.push([rnd(), rnd()]);
  for (var j = 0; j < 2 * 8 * 20; j++) ZH.push([rnd(), rnd()]);
  var ZSIDE = [rnd(), rnd()];

  function pidx(pc) { return pc > 0 ? pc : 16 - pc; }

  function Pos() {
    this.b = new Int8Array(81);
    this.hand = [new Int8Array(8), new Int8Array(8)];
    this.side = 0; // 0 攻方 1 玉方
    this.h1 = 0; this.h2 = 0;
  }
  Pos.prototype.rehash = function () {
    var a = 0, c = 0, s, t;
    for (s = 0; s < 81; s++) if (this.b[s]) { var z = ZB[s * 32 + pidx(this.b[s])]; a ^= z[0]; c ^= z[1]; }
    for (var sd = 0; sd < 2; sd++) for (t = 1; t < 8; t++) { var n = this.hand[sd][t]; if (n) { var zh = ZH[(sd * 8 + t) * 20 + n]; a ^= zh[0]; c ^= zh[1]; } }
    if (this.side) { a ^= ZSIDE[0]; c ^= ZSIDE[1]; }
    this.h1 = a >>> 0; this.h2 = c >>> 0;
  };
  Pos.prototype.key = function () { return this.h1 * 2097152 + (this.h2 & 0x1fffff); };
  Pos.prototype.clone = function () {
    var p = new Pos(); p.b.set(this.b); p.hand[0].set(this.hand[0]); p.hand[1].set(this.hand[1]);
    p.side = this.side; p.h1 = this.h1; p.h2 = this.h2; return p;
  };

  function fromSfen(sf) {
    var parts = sf.trim().split(/\s+/), p = new Pos(), r = 0, c = 0, prom = false, i, ch;
    var rows = parts[0];
    for (i = 0; i < rows.length; i++) {
      ch = rows[i];
      if (ch === '/') { r++; c = 0; continue; }
      if (ch === '+') { prom = true; continue; }
      if (ch >= '1' && ch <= '9') { c += +ch; continue; }
      var t = SFEN_CH[ch.toLowerCase()]; if (prom) t += 8;
      p.b[r * 9 + c] = ch === ch.toUpperCase() ? t : -t; c++; prom = false;
    }
    p.side = parts[1] === 'w' ? 1 : 0;
    var hs = parts[2] || '-', given1 = false, num = 0;
    if (hs !== '-') for (i = 0; i < hs.length; i++) {
      ch = hs[i];
      if (ch >= '0' && ch <= '9') { num = num * 10 + (+ch); continue; }
      var tt = SFEN_CH[ch.toLowerCase()], up = ch === ch.toUpperCase();
      if (!up) given1 = true;
      p.hand[up ? 0 : 1][tt] += num || 1; num = 0;
    }
    if (!given1) fillDefenderHand(p);
    p.rehash();
    return p;
  }
  // 玉方の持駒＝盤上と攻方の持駒に無い駒ぜんぶ
  function fillDefenderHand(p) {
    var used = [0, 0, 0, 0, 0, 0, 0, 0];
    for (var s = 0; s < 81; s++) { var a = Math.abs(p.b[s]); if (a && a !== K) used[a > 8 ? a - 8 : a]++; }
    for (var t = 1; t < 8; t++) { var n = TOTAL[t] - used[t] - p.hand[0][t]; p.hand[1][t] = n > 0 ? n : 0; }
  }
  function toSfen(p, withDefHand) {
    var out = [], r, c;
    for (r = 0; r < 9; r++) {
      var row = '', e = 0;
      for (c = 0; c < 9; c++) {
        var pc = p.b[r * 9 + c];
        if (!pc) { e++; continue; }
        if (e) { row += e; e = 0; }
        var a = Math.abs(pc), base = a > 8 ? a - 8 : a, s = (a > 8 ? '+' : '') + CH_SFEN[base];
        row += pc > 0 ? s.toUpperCase() : s;
      }
      if (e) row += e;
      out.push(row);
    }
    var hs = '', order = [7, 6, 5, 4, 3, 2, 1];
    for (var sd = 0; sd < (withDefHand ? 2 : 1); sd++) order.forEach(function (t) {
      var n = p.hand[sd][t]; if (!n) return; var ch = CH_SFEN[t]; hs += (n > 1 ? n : '') + (sd === 0 ? ch.toUpperCase() : ch);
    });
    return out.join('/') + ' ' + (p.side ? 'w' : 'b') + ' ' + (hs || '-') + ' 1';
  }

  function inBoard(r, c) { return r >= 0 && r < 9 && c >= 0 && c < 9; }

  // pc（符号つき）が from から to に利いているか
  function attacksSq(b, from, pc, to) {
    var a = Math.abs(pc), sg = pc > 0 ? 1 : -1;
    var fr = (from / 9) | 0, fc = from % 9, tr = (to / 9) | 0, tc = to % 9;
    var st = STEP[a], k, d;
    if (st) for (k = 0; k < st.length; k++) { d = st[k]; if (fr + d[0] * sg === tr && fc + d[1] === tc) return true; }
    var sl = SLIDE[a];
    if (sl) for (k = 0; k < sl.length; k++) {
      d = sl[k]; var dr = d[0] * sg, dc = d[1], r = fr + dr, c = fc + dc;
      while (inBoard(r, c)) {
        if (r === tr && c === tc) return true;
        if (b[r * 9 + c]) break;
        r += dr; c += dc;
      }
    }
    return false;
  }
  var RAYS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  var KNIGHT_SRC = [[-2, -1], [-2, 1], [2, -1], [2, 1]];
  function mine(q, side) { return q && ((q > 0) === (side === 0)); }
  function attacked(b, sq, bySide) {
    var tr = (sq / 9) | 0, tc = sq % 9, k, r, c, q;
    for (k = 0; k < 4; k++) {
      r = tr + KNIGHT_SRC[k][0]; c = tc + KNIGHT_SRC[k][1];
      if (inBoard(r, c)) { q = b[r * 9 + c]; if (mine(q, bySide) && Math.abs(q) === N && attacksSq(b, r * 9 + c, q, sq)) return true; }
    }
    for (k = 0; k < 8; k++) {
      var dr = RAYS[k][0], dc = RAYS[k][1];
      r = tr + dr; c = tc + dc;
      while (inBoard(r, c)) {
        q = b[r * 9 + c];
        if (q) { if (mine(q, bySide) && attacksSq(b, r * 9 + c, q, sq)) return true; break; }
        r += dr; c += dc;
      }
    }
    return false;
  }
  function kingSq(b, side) {
    var want = side === 0 ? K : -K;
    for (var s = 0; s < 81; s++) if (b[s] === want) return s;
    return -1;
  }
  function inCheck(p, side) {
    var k = kingSq(p.b, side);
    return k >= 0 && attacked(p.b, k, 1 - side);
  }

  function canPromote(a) { return a >= 1 && a <= 7 && a !== G; }
  function inZone(side, r) { return side === 0 ? r <= 2 : r >= 6; }
  function mustPromote(side, a, r) {
    var rr = side === 0 ? r : 8 - r;
    if ((a === P || a === L) && rr === 0) return true;
    if (a === N && rr <= 1) return true;
    return false;
  }

  // 手: {f: from（打つ手は -1）, t: to, pc: 動く駒（符号つき・成る前）, pr: 成るか, d: 打つ駒の種類, cap: 取った駒}
  function pseudo(p, side, dropFilter) {
    var b = p.b, out = [], s, k, d;
    var sg = side === 0 ? 1 : -1;
    for (s = 0; s < 81; s++) {
      var pc = b[s];
      if (!pc || (pc > 0) !== (side === 0)) continue;
      var a = Math.abs(pc), fr = (s / 9) | 0, fc = s % 9;
      var add = function (to) {
        var tr = (to / 9) | 0, q = b[to];
        if (q && (q > 0) === (side === 0)) return false;
        if (canPromote(a) && (inZone(side, fr) || inZone(side, tr))) {
          out.push({ f: s, t: to, pc: pc, pr: true, d: 0, cap: q });
          if (!mustPromote(side, a, tr)) out.push({ f: s, t: to, pc: pc, pr: false, d: 0, cap: q });
        } else out.push({ f: s, t: to, pc: pc, pr: false, d: 0, cap: q });
        return !q;
      };
      var st = STEP[a];
      if (st) for (k = 0; k < st.length; k++) { d = st[k]; var r = fr + d[0] * sg, c = fc + d[1]; if (inBoard(r, c)) add(r * 9 + c); }
      var sl = SLIDE[a];
      if (sl) for (k = 0; k < sl.length; k++) {
        d = sl[k]; var dr = d[0] * sg, dc = d[1], rr = fr + dr, cc = fc + dc;
        while (inBoard(rr, cc)) { if (!add(rr * 9 + cc)) break; rr += dr; cc += dc; }
      }
    }
    var hand = p.hand[side];
    for (var t = 1; t < 8; t++) {
      if (!hand[t]) continue;
      for (s = 0; s < 81; s++) {
        if (b[s]) continue;
        if (dropFilter && !dropFilter(s, t)) continue;
        var r2 = (s / 9) | 0, rel = side === 0 ? r2 : 8 - r2;
        if ((t === P || t === L) && rel === 0) continue;
        if (t === N && rel <= 1) continue;
        if (t === P) { // 二歩
          var c2 = s % 9, dup = false;
          for (var rr2 = 0; rr2 < 9; rr2++) if (b[rr2 * 9 + c2] === (side === 0 ? P : -P)) { dup = true; break; }
          if (dup) continue;
        }
        out.push({ f: -1, t: s, pc: side === 0 ? t : -t, pr: false, d: t, cap: 0 });
      }
    }
    return out;
  }

  function hx(p, sd, t, before, after) {
    if (before) { var z = ZH[(sd * 8 + t) * 20 + before]; p.h1 ^= z[0]; p.h2 ^= z[1]; }
    if (after) { var z2 = ZH[(sd * 8 + t) * 20 + after]; p.h1 ^= z2[0]; p.h2 ^= z2[1]; }
  }
  function bx(p, s, pc) { var z = ZB[s * 32 + pidx(pc)]; p.h1 ^= z[0]; p.h2 ^= z[1]; }

  function make(p, m) {
    var side = m.pc > 0 ? 0 : 1, sg = side === 0 ? 1 : -1;
    if (m.f < 0) {
      var n = p.hand[side][m.d]; p.hand[side][m.d] = n - 1; hx(p, side, m.d, n, n - 1);
      p.b[m.t] = m.pc; bx(p, m.t, m.pc);
    } else {
      bx(p, m.f, m.pc); p.b[m.f] = 0;
      if (m.cap) {
        bx(p, m.t, m.cap);
        var ca = Math.abs(m.cap), base = ca > 8 ? ca - 8 : ca, h = p.hand[side][base];
        p.hand[side][base] = h + 1; hx(p, side, base, h, h + 1);
      }
      var np = m.pr ? m.pc + 8 * sg : m.pc;
      p.b[m.t] = np; bx(p, m.t, np);
    }
    p.side ^= 1; p.h1 ^= ZSIDE[0]; p.h2 ^= ZSIDE[1]; p.h1 >>>= 0; p.h2 >>>= 0;
  }
  function unmake(p, m) {
    var side = m.pc > 0 ? 0 : 1, sg = side === 0 ? 1 : -1;
    p.side ^= 1; p.h1 ^= ZSIDE[0]; p.h2 ^= ZSIDE[1];
    if (m.f < 0) {
      bx(p, m.t, m.pc); p.b[m.t] = 0;
      var n = p.hand[side][m.d]; p.hand[side][m.d] = n + 1; hx(p, side, m.d, n, n + 1);
    } else {
      var np = m.pr ? m.pc + 8 * sg : m.pc;
      bx(p, m.t, np); p.b[m.t] = m.cap;
      if (m.cap) {
        bx(p, m.t, m.cap);
        var ca = Math.abs(m.cap), base = ca > 8 ? ca - 8 : ca, h = p.hand[side][base];
        p.hand[side][base] = h - 1; hx(p, side, base, h, h - 1);
      }
      p.b[m.f] = m.pc; bx(p, m.f, m.pc);
    }
    p.h1 >>>= 0; p.h2 >>>= 0;
  }

  function filterLegal(p, side, ms) {
    var out = [];
    for (var i = 0; i < ms.length; i++) {
      make(p, ms[i]);
      if (!inCheck(p, side)) out.push(ms[i]);
      unmake(p, ms[i]);
    }
    return out;
  }
  // 王手をかけられている側の受け（玉が動く・王手の駒を取る・間に駒を入れる）
  function evasions(p, side, k) {
    var b = p.b, chk = [];
    for (var s = 0; s < 81; s++) { var q = b[s]; if (q && mine(q, 1 - side) && attacksSq(b, s, q, k)) chk.push(s); }
    var between = {};
    if (chk.length === 1) {
      var cs = chk[0], kr = (k / 9) | 0, kc = k % 9, sr = (cs / 9) | 0, sc = cs % 9;
      var dr = Math.sign(sr - kr), dc = Math.sign(sc - kc);
      if ((sr === kr || sc === kc || Math.abs(sr - kr) === Math.abs(sc - kc)) && (Math.abs(sr - kr) > 1 || Math.abs(sc - kc) > 1)) {
        var r = kr + dr, c = kc + dc;
        while (r !== sr || c !== sc) { between[r * 9 + c] = 1; r += dr; c += dc; }
      }
    }
    var single = chk.length === 1;
    var ms = pseudo(p, side, function (s2) { return single && between[s2] === 1; });
    var cand = [];
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i];
      if (m.f === k) cand.push(m);
      else if (single && (m.t === chk[0] || between[m.t] === 1)) cand.push(m);
    }
    return filterLegal(p, side, cand);
  }
  function legal(p) {
    var side = p.side, k = kingSq(p.b, side);
    if (k >= 0 && attacked(p.b, k, 1 - side)) return evasions(p, side, k);
    return filterLegal(p, side, pseudo(p, side));
  }
  // 攻方の王手だけ（打ち歩詰めを除く）。打つ手は、打った駒が玉に利く升だけ
  function checks(p) {
    var k = kingSq(p.b, 1); if (k < 0) return [];
    var side = p.side, b = p.b;
    var ms = pseudo(p, side, function (s2, t) { return attacksSq(b, s2, t, k); });
    var k0 = kingSq(b, 0), inChk0 = k0 >= 0 && attacked(b, k0, 1);
    var out = [];
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i];
      make(p, m);
      var ok = inCheck(p, 1) && !(k0 >= 0 && inCheck(p, 0));
      if (ok && m.d === P && legal(p).length === 0) ok = false;
      unmake(p, m);
      if (ok) out.push(m);
    }
    return out;
  }

  // 玉方の手が「間に打つ合駒」か（遠くから王手している駒と玉の間の空き升に打つ）
  function isDropInterpose(p, m) {
    if (m.f >= 0) return false;
    var k = kingSq(p.b, 1); if (k < 0) return false;
    var kr = (k / 9) | 0, kc = k % 9;
    for (var s = 0; s < 81; s++) {
      var pc = p.b[s];
      if (pc <= 0 || !attacksSq(p.b, s, pc, k)) continue;
      var sr = (s / 9) | 0, sc = s % 9, dr = Math.sign(sr - kr), dc = Math.sign(sc - kc);
      if (!(sr === kr || sc === kc || Math.abs(sr - kr) === Math.abs(sc - kc))) continue;
      var r = kr + dr, c = kc + dc;
      while (r !== sr || c !== sc) {
        if (r * 9 + c === m.t) return true;
        r += dr; c += dc;
      }
    }
    return false;
  }

  function evRank(m, k) { return m.f === k ? 0 : (m.cap ? 1 : (m.f >= 0 ? 2 : 3)); }
  // 詰みそうな王手から見る: 取る手・成る手 → 盤上の駒 → 打つ手
  function chRank(m) { return (m.cap ? 0 : 2) + (m.pr ? 0 : 1) + (m.f < 0 ? 2 : 0); }

  function Solver(opts) {
    this.tt = new Map();
    this.nodes = 0;
    this.limit = (opts && opts.limit) || 3000000;
    this.deadline = (opts && opts.deadline) || 0; // Date.now() の値。0 は時間の上限なし
    this.aborted = false;
  }
  // 攻方の番: d 手以内（d は奇数）に詰むか
  Solver.prototype.or = function (p, d) {
    if (this.aborted) return false;
    if (++this.nodes > this.limit) { this.aborted = true; return false; }
    if (this.deadline && (this.nodes & 1023) === 0 && Date.now() > this.deadline) { this.aborted = true; return false; }
    var key = p.key(), e = this.tt.get(key);
    if (e) { if (e[0] <= d) return true; if (e[1] >= d) return false; }
    else { e = [999, -1]; this.tt.set(key, e); }
    var ms = checks(p), res = false;
    ms.sort(function (x, y) { return chRank(x) - chRank(y); });
    for (var i = 0; i < ms.length && !res; i++) {
      make(p, ms[i]);
      res = this.and(p, d - 1);
      unmake(p, ms[i]);
    }
    if (this.aborted) return false;
    if (res) { if (d < e[0]) e[0] = d; } else if (d > e[1]) e[1] = d;
    return res;
  };
  // 玉方の番（王手をかけられている）: 残り d 手で詰むか
  Solver.prototype.and = function (p, d) {
    if (this.aborted) return false;
    var ms = legal(p);
    if (ms.length === 0) return true;
    if (d <= 0) return false;
    var key = p.key() + 0.5, e = this.tt.get(key);
    if (e) { if (e[0] <= d) return true; if (e[1] >= d) return false; }
    else { e = [999, -1]; this.tt.set(key, e); }
    // 逃げ道の少ない順ではなく、合駒を後に（無駄合は猶予つきで最後に見る）
    // 逃げ切れそうな手から見る: 玉が動く手 → 王手の駒を取る手 → 移動合 → 合駒を打つ手
    var kq = kingSq(p.b, 1);
    ms.sort(function (x, y) { return evRank(x, kq) - evRank(y, kq); });
    var drops = [], res = true, i;
    for (i = 0; i < ms.length && res; i++) {
      var m = ms[i];
      if (isDropInterpose(p, m)) { drops.push(m); continue; }
      make(p, m); res = this.or(p, d - 1); unmake(p, m);
    }
    for (i = 0; i < drops.length && res; i++) {
      make(p, drops[i]); res = this.or(p, d + 1); unmake(p, drops[i]);
    }
    if (this.aborted) return false;
    if (res) { if (d < e[0]) e[0] = d; } else if (d > e[1]) e[1] = d;
    return res;
  };
  // 攻方の番の局面で、詰むまでの最短手数（maxLen 以内に無ければ null、打ち切りなら undefined）
  Solver.prototype.mateLen = function (p, maxLen) {
    for (var d = 1; d <= maxLen; d += 2) {
      if (this.or(p, d)) return d;
      if (this.aborted) return undefined;
    }
    return null;
  };
  // 玉方の番の局面で、詰むまでの手数（玉方の手から数える。0 はもう詰み）
  Solver.prototype.andLen = function (p, maxLen) {
    if (legal(p).length === 0) return 0;
    for (var d = 2; d <= maxLen; d += 2) {
      if (this.and(p, d)) return d;
      if (this.aborted) return undefined;
    }
    return null;
  };

  // 同じ升へ行ける同じ駒がほかにもあるときの「上・引・寄・左・右・直」（日本将棋連盟の棋譜の書き方）。
  // まず動き（上・引・寄）で分け、それで分からなければ指す側から見た左右。金・銀・成駒がまっすぐ上がるときは「直」
  function relSuffix(p, m, side, a) {
    var seen = {}, list = [];
    filterLegal(p, side, pseudo(p, side)).forEach(function (x) {
      if (x.f >= 0 && x.t === m.t && Math.abs(x.pc) === a && !seen[x.f]) { seen[x.f] = 1; list.push(x.f); }
    });
    if (list.length < 2) return '';
    var tr = (m.t / 9) | 0;
    var dir = function (f) { var v = ((f / 9) | 0) - tr; if (side === 1) v = -v; return v > 0 ? '上' : v < 0 ? '引' : '寄'; };
    var my = dir(m.f), same = list.filter(function (f) { return dir(f) === my; });
    if (same.length === 1) return my;
    if ((a === S || a === G || (a >= 9 && a <= 12)) && my === '上' && m.f % 9 === m.t % 9) return '直';
    var col = function (f) { var c = f % 9; return side === 0 ? c : 8 - c; }; // 小さいほど、指す側から見て左
    var mc = col(m.f);
    var isL = same.every(function (f) { return f === m.f || col(f) > mc; });
    var isR = same.every(function (f) { return f === m.f || col(f) < mc; });
    if (!isL && !isR) return my;
    var alone = list.every(function (f) { return f === m.f || (isL ? col(f) > mc : col(f) < mc); });
    return (isL ? '左' : '右') + (alone ? '' : my);
  }
  // 表記: ▲７六歩 のような日本語（同・打・成・不成と、上・引・寄・左・右・直つき）
  function moveName(p, m, prevTo) {
    var side = m.pc > 0 ? 0 : 1, a = Math.abs(m.pc);
    var head = side === 0 ? '▲' : '△';
    var place = m.t === prevTo ? '同' : ZEN[9 - (m.t % 9)] + KAN[((m.t / 9) | 0) + 1];
    var s = head + place + NAME[a];
    if (!m.d) s += relSuffix(p, m, side, a);
    if (m.d) {
      // 盤上の同じ種類の駒も同じ升に行けるときだけ「打」をつける
      var same = pseudo(p, side).some(function (x) { return x.f >= 0 && x.t === m.t && Math.abs(x.pc) === a; });
      if (same) s += '打';
    } else if (m.pr) s += '成';
    else if (canPromote(a) && (inZone(side, (m.f / 9) | 0) || inZone(side, (m.t / 9) | 0))) s += '不成';
    return s;
  }
  function usi(m) {
    var f = function (s) { return (9 - (s % 9)) + String.fromCharCode(97 + ((s / 9) | 0)); };
    if (m.d) return CH_SFEN[m.d].toUpperCase() + '*' + f(m.t);
    return f(m.f) + f(m.t) + (m.pr ? '+' : '');
  }
  function findUsi(p, u) {
    var ms = legal(p);
    for (var i = 0; i < ms.length; i++) if (usi(ms[i]) === u) return ms[i];
    return null;
  }

  // 並べた局面が詰将棋の初形として成り立つか。だめなら理由の文を返す（よければ null）
  function problemError(p) {
    var nk1 = 0, nk0 = 0, used = [0, 0, 0, 0, 0, 0, 0, 0], s, t;
    for (s = 0; s < 81; s++) {
      var pc = p.b[s]; if (!pc) continue;
      var a = Math.abs(pc), side = pc > 0 ? 0 : 1, r = (s / 9) | 0;
      if (a === K) { if (side) nk1++; else nk0++; continue; }
      used[a > 8 ? a - 8 : a]++;
      if (a <= 7 && mustPromote(side, a, r)) return ZEN[9 - (s % 9)] + KAN[r + 1] + 'の' + NAME[a] + 'は、それ以上進めない升にいます（行き所のない駒）。';
    }
    for (t = 1; t < 8; t++) used[t] += p.hand[0][t];
    if (nk1 === 0) return '玉方の玉を1枚置いてください。';
    if (nk1 > 1) return '玉方の玉が' + nk1 + '枚あります。1枚にしてください。';
    if (nk0) return '攻方の玉（双玉）は、この盤ではまだ読めません。攻方の玉を外してください。';
    for (t = 1; t < 8; t++) if (used[t] > TOTAL[t]) return NAME[t] + 'が' + used[t] + '枚あります。将棋の駒は' + TOTAL[t] + '枚までです（成駒と持駒も数えます）。';
    for (var sd = 0; sd < 2; sd++) for (var c = 0; c < 9; c++) {
      var n = 0; for (var r2 = 0; r2 < 9; r2++) if (p.b[r2 * 9 + c] === (sd ? -P : P)) n++;
      if (n > 1) return ZEN[9 - c] + '筋に' + (sd ? '玉方' : '攻方') + 'の歩が' + n + '枚あります（二歩）。';
    }
    if (attacked(p.b, kingSq(p.b, 1), 0)) return 'はじめから玉に王手がかかっています。王手のかかっていない形にしてください。';
    return null;
  }

  var api = {
    Pos: Pos, fromSfen: fromSfen, toSfen: toSfen, legal: legal, checks: checks, make: make, unmake: unmake,
    inCheck: inCheck, kingSq: kingSq, Solver: Solver, moveName: moveName, usi: usi, findUsi: findUsi,
    isDropInterpose: isDropInterpose, problemError: problemError, fillDefenderHand: fillDefenderHand,
    KANJI: KANJI, NAME: NAME, ZEN: ZEN, KAN: KAN, TOTAL: TOTAL
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TsumeEngine = api;
})(typeof self !== 'undefined' ? self : this);
