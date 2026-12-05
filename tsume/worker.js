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

self.onmessage = function (ev) {
  var msg = ev.data, res;
  try {
    if (msg.type === 'reply') res = reply(msg);
    else if (msg.type === 'scan') res = scan(msg);
    else if (msg.type === 'deco') res = deco(msg);
    res.id = msg.id;
  } catch (e) {
    res = { id: msg.id, error: String(e && e.stack || e) };
  }
  self.postMessage(res);
};
