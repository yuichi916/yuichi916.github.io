/* 盤の裏で読む係。重い読みは画面を止めないようにここでやる */
importScripts('engine.js');
var E = self.TsumeEngine;

function info(p, m) {
  return { usi: E.usi(m), f: m.f, t: m.t, d: m.d, pr: m.pr, pc: m.pc };
}

// 玉方の応手を選ぶ。どの応手も残り手数で詰むなら最も長く逃げる手、詰まない手があればそれ
function reply(msg) {
  var p = E.fromSfen(msg.sfen), sv = new E.Solver({ limit: 4e6 });
  var ms = E.legal(p);
  if (ms.length === 0) return { mated: true, evals: [] };
  var budget = msg.budget, evals = [], i;
  for (i = 0; i < ms.length; i++) {
    var m = ms[i], drop = E.isDropInterpose(p, m);
    E.make(p, m);
    var L = sv.mateLen(p, Math.max(1, budget - 1 + (drop ? 2 : 0)));
    E.unmake(p, m);
    var o = info(p, m);
    o.len = L === undefined ? -1 : L;      // -1 は読み切れず
    o.drop = drop;
    o.eff = L == null || L === undefined ? 999 : (drop ? L - 2 : L);
    evals.push(o);
  }
  var best = null;
  for (i = 0; i < evals.length; i++) {
    var e = evals[i];
    if (!best) { best = e; continue; }
    var better = e.eff > best.eff ||
      (e.eff === best.eff && e.usi === msg.main) ||
      (e.eff === best.eff && best.usi !== msg.main && best.drop && !e.drop);
    if (better) best = e;
  }
  return { mated: false, evals: evals, choice: best.usi, escape: best.eff === 999 };
}

// いまの局面の王手を全部調べる（余詰の検査を目で見る）
function scan(msg) {
  var p = E.fromSfen(msg.sfen), sv = new E.Solver({ limit: 4e6 });
  var cs = E.checks(p), out = [];
  for (var i = 0; i < cs.length; i++) {
    var m = cs[i], o = info(p, m);
    o.name = E.moveName(p, m, msg.prevTo);
    E.make(p, m);
    var L = sv.andLen(p, msg.bound - 1);
    E.unmake(p, m);
    o.len = L === undefined ? -1 : (L == null ? null : L + 1);
    out.push(o);
  }
  return { checks: out };
}

// 動かない駒を1枚ずつ抜いて、詰み方が変わるかを見る（飾り駒の検査）
function deco(msg) {
  var base = E.fromSfen(msg.sfen), out = [];
  for (var i = 0; i < msg.squares.length; i++) {
    var sq = msg.squares[i], p = base.clone();
    var pc = p.b[sq];
    p.b[sq] = 0;
    // 玉方の持駒は「残り全部」なので、抜いた駒は玉方の持駒に入る
    var t = Math.abs(pc); t = t > 8 ? t - 8 : t;
    if (t !== 8) p.hand[1][t]++;
    p.rehash();
    var sv = new E.Solver({ limit: 4e6 });
    var L = sv.mateLen(p, msg.len);
    var verdict;
    if (L === undefined) verdict = 'unknown';
    else if (L == null) verdict = 'nomate';
    else if (L < msg.len) verdict = 'short';
    else {
      // 同じ手数で詰む: 作意の手順がそのまま通り、どの手番でも別の詰め手が無いか
      verdict = 'same';
      var q = p.clone(), ok = true;
      for (var k = 0; k < msg.pv.length && ok; k++) {
        var mv = E.findUsi(q, msg.pv[k]);
        if (!mv) { ok = false; verdict = 'changed'; break; }
        if (k % 2 === 0) {
          var rest = msg.len - k, cs = E.checks(q), sv2 = new E.Solver({ limit: 2e6 });
          for (var j = 0; j < cs.length; j++) {
            if (E.usi(cs[j]) === msg.pv[k]) continue;
            E.make(q, cs[j]);
            var L2 = sv2.andLen(q, rest - 1);
            E.unmake(q, cs[j]);
            if (L2 != null && L2 !== undefined) { verdict = 'yozume'; ok = false; break; }
          }
        }
        E.make(q, mv);
      }
    }
    out.push({ sq: sq, verdict: verdict, len: L });
  }
  return { results: out };
}

// ── 自分で並べた局面を解く（手数・作意・余詰・変同・駒余り） ─────────
function handCount(q) { var n = 0; for (var t = 1; t < 8; t++) n += q.hand[0][t]; return n; }

// q から rest 手で詰む手順を1本つくる。攻方は最短、玉方は最長（同じ長さなら合駒でない手、そのうち駒の余らない手）
function mainLine(q, rest, sv, depth) {
  var ms = [], rests = [];
  while (rest > 0) {
    rests.push(rest);
    var cs = E.checks(q), pick = null, i, a;
    for (i = 0; i < cs.length; i++) {
      E.make(q, cs[i]); a = sv.andLen(q, rest - 1); E.unmake(q, cs[i]);
      if (a === undefined) return null;
      if (a === rest - 1) { pick = cs[i]; break; }
    }
    if (!pick) return null;
    ms.push(pick); E.make(q, pick); rest--;
    var ev = E.legal(q);
    if (!ev.length) break;
    rests.push(rest);
    var best = [], be = -1, ys = {};
    for (i = 0; i < ev.length; i++) {
      var drop = E.isDropInterpose(q, ev[i]);
      E.make(q, ev[i]); var y = sv.mateLen(q, rest - 1 + (drop ? 2 : 0)); E.unmake(q, ev[i]);
      if (y === undefined || y === null) return null;
      var eff = drop ? y - 2 : y;
      ys[i] = y;
      if (eff > be) { be = eff; best = [i]; } else if (eff === be) best.push(i);
    }
    var nd = best.filter(function (j) { return !E.isDropInterpose(q, ev[j]); });
    var cand = nd.length ? nd : best, ch = cand[0];
    if (cand.length > 1 && depth < 2) {
      for (i = 0; i < cand.length; i++) {
        var q2 = q.clone(); E.make(q2, ev[cand[i]]);
        var sub = mainLine(q2, ys[cand[i]], sv, depth + 1);
        if (sub && sub.left === 0) { ch = cand[i]; break; }
      }
    }
    ms.push(ev[ch]); E.make(q, ev[ch]); rest = ys[ch];
  }
  return { ms: ms, rests: rests, left: handCount(q) };
}

function solve(msg) {
  var t0 = Date.now(), p = E.fromSfen(msg.sfen), say = function (o) { o.id = msg.id; o.progress = true; self.postMessage(o); };
  var err = E.problemError(p);
  if (err) return { bad: err };
  if (!E.checks(p).length) return { bad: 'この形では、攻方に王手がありません。' };
  var sv = new E.Solver({ limit: 1e9, deadline: t0 + msg.ms }), len = null, d;
  for (d = 1; d <= msg.max; d += 2) {
    say({ stage: 'len', d: d });
    if (sv.or(p, d)) { len = d; break; }
    if (sv.aborted) return { aborted: true, reached: d - 2, ms: Date.now() - t0 };
  }
  if (len === null) return { nomate: true, upto: msg.max, ms: Date.now() - t0 };
  say({ stage: 'pv', d: len });
  sv.deadline = Date.now() + msg.ms;
  var ml = mainLine(p.clone(), len, sv, 0);
  if (!ml) return { aborted: true, reached: len, found: len, ms: Date.now() - t0 };
  var q = p.clone(), names = [], pv = [], prevTo = -1, k;
  for (k = 0; k < ml.ms.length; k++) { names.push(E.moveName(q, ml.ms[k], prevTo)); pv.push(E.usi(ml.ms[k])); prevTo = ml.ms[k].t; E.make(q, ml.ms[k]); }
  // 検査: 作意の手ごとに、攻方の別の王手（作意より EXTRA 手長いところまで）と、玉方の別の応手
  var EX = msg.extra, yozume = [], last = [], hendo = [], unknown = 0, total = pv.length;
  var av = new E.Solver({ limit: 1e9, deadline: Date.now() + msg.auditMs });
  q = p.clone(); prevTo = -1;
  for (k = 0; k < ml.ms.length; k++) {
    var rest = ml.rests[k], i, a;
    say({ stage: 'audit', k: k + 1, n: total });
    if (k % 2 === 0) {
      var cs = E.checks(q);
      for (i = 0; i < cs.length; i++) {
        if (E.usi(cs[i]) === pv[k]) continue;
        var nm = E.moveName(q, cs[i], prevTo), from = cs[i].f;
        E.make(q, cs[i]); a = av.andLen(q, rest - 1 + EX); E.unmake(q, cs[i]);
        if (a === undefined) { unknown++; av.aborted = false; av.deadline = Date.now() + 4000; continue; }
        if (a === null) continue;
        var o = { ply: k + 1, name: nm, from: from, len: k + 1 + a };
        if (rest === 1 && a === 0) last.push(o); else yozume.push(o);
      }
    } else {
      var ev = E.legal(q);
      for (i = 0; i < ev.length; i++) {
        if (E.usi(ev[i]) === pv[k]) continue;
        var drop = E.isDropInterpose(q, ev[i]);
        if (drop) continue;
        var nm2 = E.moveName(q, ev[i], prevTo);
        E.make(q, ev[i]);
        a = av.mateLen(q, rest - 1);
        if (a === undefined) { unknown++; av.aborted = false; av.deadline = Date.now() + 4000; E.unmake(q, ev[i]); continue; }
        if (a === rest - 1) {
          var sub = mainLine(q.clone(), a, av, 1);
          if (!sub) { av.aborted = false; av.deadline = Date.now() + 4000; }
          if (sub && sub.left === 0) hendo.push({ ply: k + 1, name: nm2, len: k + 1 + a });
          else if (!sub) unknown++;
        }
        E.unmake(q, ev[i]);
      }
    }
    prevTo = ml.ms[k].t; E.make(q, ml.ms[k]);
  }
  return { len: total, pv: pv, names: names, left: ml.left, yozume: yozume, last: last, hendo: hendo, unknown: unknown, extra: EX, ms: Date.now() - t0 };
}

self.onmessage = function (ev) {
  var msg = ev.data, res;
  try {
    if (msg.type === 'reply') res = reply(msg);
    else if (msg.type === 'scan') res = scan(msg);
    else if (msg.type === 'deco') res = deco(msg);
    else if (msg.type === 'solve') res = solve(msg);
    res.id = msg.id;
  } catch (e) {
    res = { id: msg.id, error: String(e && e.stack || e) };
  }
  self.postMessage(res);
};
