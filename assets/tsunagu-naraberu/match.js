// 試合: 2つの盤と攻撃のやりとりを固定刻みで進める。盤の派の違いはここでは扱わない。
import { createTsunagu, findGroups } from './tsunagu.js';
import { createRng } from './rng.js';
import { createNaraberu } from './naraberu.js';
import { sendAttack, landTsunagu, landNaraberu } from './damage.js';

// cpuAtk: CPUの攻撃補正（AI_T.atk / AI_N.atk の段の値）。人が操作する側は1
// setups: 盤を作った直後に呼ぶ仕込み（物語の「いたずら」など）。無いときは今と同じ
// helps: 物語の手助け（人の側だけ。無いとき・null のときは今と同じ）。
//   { rescue: 盤があふれても上半分がはじけて助かる回数, opening: false=自分の攻撃に開幕の弱めをかけない,
//     boost: [[秒, 倍率]...]=その秒を過ぎたら自分の攻撃がその倍率, clear: 1 回消すたびに足す攻撃（倍率の前の D） }
// rules: 物語の仕掛け（無いときは今と同じ）。low=空が低い（使える段が減る）、fill=始めから積む段、
//   shield={chain, open}=相手（1）の盾（この連鎖数より小さい攻撃は届かない。届いたら open 秒のあいだ開く）。flip・slow などの見た目は app と render が読む
export function createMatch({ cfg, kinds, seeds, handicap = [0, 0], cpuAtk = [1, 1], setups = [null, null], helps = [null, null], rules = null }) {
  if (rules && (rules.low || rules.fill)) cfg = { ...cfg, lowRows: rules.low || 0, naraberuStartRows: cfg.naraberuStartRows + (rules.fill ? 2 : 0) };
  const shield = rules && rules.shield ? { p: 1, chain: rules.shield.chain, sec: rules.shield.open, openUntil: -1 } : null;
  const M = {
    cfg,
    rules,
    frame: 0,
    result: null,
    players: [],
    rescues: [0, 1].map(p => (helps[p] && helps[p].rescue) || 0), // 残りの助け
    rescued: [0, 0],   // 使った助け
    feverMul,
    shownMul: () => (helps.some(h => h && h.opening === false) ? Math.max(1, feverMul()) : feverMul()), // 画面に出す攻撃の倍率
    attackMul,
    applyAttack,
    step,
    // 盾の様子（無ければ null）: open=開いている、left=閉じるまでの秒
    get shield() { return shield && { p: shield.p, chain: shield.chain, open: M.frame < shield.openUntil, left: Math.max(0, (shield.openUntil - M.frame) / 60) }; },
    setCpuAtk(p, v) { cpuAtk = cpuAtk.map((x, i) => (i === p ? v : x)); },   // 終章の「本気」（CPU の攻撃を途中で上げる）
  };

  for (let p = 0; p < 2; p++) {
    const pending = { D: 0, age: 0, kind: kinds[p] };
    const make = kinds[p] === 'tsunagu' ? createTsunagu : createNaraberu;
    const take = kinds[p] === 'tsunagu' ? () => landTsunagu(pending, cfg) : () => landNaraberu(pending, cfg);
    const board = make({ cfg, seed: seeds[p], takeGarbage: take });
    if (rules && rules.fill && kinds[p] === 'tsunagu') fillColors(board, rules.fill, cfg, seeds[p]);
    if (setups && setups[p]) setups[p](board);
    M.players.push({ kind: kinds[p], pending, sent: 0, board });
  }

  function feverMul() {
    const t = M.frame / 60;
    if (t < cfg.openingSec) return cfg.openingMul + (1 - cfg.openingMul) * (t / cfg.openingSec);
    if (t < cfg.feverStartSec) return 1;
    const steps = Math.floor((t - cfg.feverStartSec) / cfg.feverStepSec) + 1;
    return Math.min(cfg.feverMaxMul, 1 + steps * cfg.feverStepMul);
  }

  // CPUの攻撃補正は開幕のウォームアップに合わせて0から満額へ（序盤の瞬殺を増やさない）
  function attackMul(p) {
    const warm = Math.min(1, M.frame / 60 / cfg.openingSec);
    const h = helps[p];
    const fever = h && h.opening === false ? Math.max(1, feverMul()) : feverMul();
    return fever * (1 + cfg.handicapStep * handicap[p]) * (1 + (cpuAtk[p] - 1) * warm) * boostMul(h);
  }

  function boostMul(h) {
    let mul = 1;
    if (h && h.boost) for (const [sec, v] of h.boost) if (M.frame >= sec * 60) mul = v;
    return mul;
  }

  function applyAttack(p, D) {
    const me = M.players[p], opp = M.players[1 - p];
    const rest = sendAttack(D, me.pending, opp.pending, cfg);
    me.sent += rest;
    return rest;
  }

  // 連鎖のひとまとまり（見た目と音の手がかり chainEnd のため。中身には使わない）
  const runs = [null, null];
  function step(inputs) {
    if (M.result) return [];
    M.frame++;
    const out = [];
    for (let p = 0; p < 2; p++) {
      const pl = M.players[p], bonus = (helps[p] && helps[p].clear) || 0;
      if (pl.pending.D > 0) pl.pending.age++;
      let owed = null;   // 消すたびの攻撃のうち、まだ攻撃に足していない分（その消しの連鎖の段）
      const fire = e => {
        if (owed !== null) { e.D += bonus; owed = null; }
        e.D *= attackMul(p);
        if (shield && shield.p === 1 - p) {
          if (e.chain >= shield.chain) {
            if (M.frame >= shield.openUntil) out.push({ type: 'shieldBreak', p: shield.p, chain: e.chain });
            shield.openUntil = M.frame + shield.sec * 60;
          } else if (M.frame >= shield.openUntil) {   // はね返る: 自分の予告を打ち消す分だけは効く
            e.offset = Math.min(e.D, pl.pending.D); pl.pending.D -= e.offset; e.sent = 0; e.blocked = true;
            return;
          }
        }
        e.sent = applyAttack(p, e.D);
        e.offset = e.D - e.sent; // 自分の予告を打ち消した量（相殺）
      };
      for (const e of pl.board.step(inputs[p])) {
        e.p = p;
        if (e.type === 'pop' && bonus) owed = e.chain;
        if (e.type === 'pop') { runs[p] ||= { chain: 0, sent: 0, offset: 0 }; runs[p].chain = Math.max(runs[p].chain, e.chain); }
        if (e.type === 'attack') { fire(e); if (runs[p]) { runs[p].sent += e.sent ?? 0; runs[p].offset += e.offset ?? 0; } }
        out.push(e);
      }
      // 攻撃にならない消し（ならべる派の 3 つ消し）でも、手助けの分だけ届く
      if (owed !== null) { const e = { type: 'attack', D: 0, chain: owed, p }; fire(e); out.push(e); if (runs[p]) { runs[p].sent += e.sent ?? 0; runs[p].offset += e.offset ?? 0; } }
      // 連鎖が終わった（盤の連鎖の段が 0 に戻った）: 最大の段と、送った量・打ち消した量（決め技の演出）
      if (runs[p] && !pl.board.chain) { out.push({ type: 'chainEnd', p, ...runs[p] }); runs[p] = null; }
      if (pl.board.isDead() && M.rescues[p] > 0) rescue(p, out);
    }
    const d0 = M.players[0].board.isDead(), d1 = M.players[1].board.isDead();
    if (d0 || d1) M.result = { winner: d0 && d1 ? -1 : d0 ? 1 : 0, frames: M.frame };
    else if (M.frame >= cfg.maxFrames) M.result = { winner: -1, frames: M.frame };
    return out;
  }

  // 盤があふれた: 上半分がはじけて助かる（届く予定のおじゃまも消える）。負けの合図は取り消す
  function rescue(p, out) {
    M.rescues[p]--; M.rescued[p]++;
    const pl = M.players[p];
    for (let k = out.length - 1; k >= 0; k--) if (out[k].p === p && out[k].type === 'dead') out.splice(k, 1);
    pl.pending.D = 0; pl.pending.age = 0;
    out.push({ type: 'rescue', p, cells: pl.board.rescue() });
  }

  return M;
}

// 始めから積む（つなぐ）: 下 rows 段を色で埋める。4 つ以上つながる並びは作らない
function fillColors(board, rows, cfg, seed) {
  const rng = createRng(seed + 4099), g = board.grid;
  for (let y = g.length - 1; y > g.length - 1 - rows; y--) for (let x = 0; x < g[y].length; x++) {
    const first = rng.int(cfg.colorsT);
    for (let k = 0; k < cfg.colorsT; k++) { g[y][x] = ((first + k) % cfg.colorsT) + 1; if (!findGroups(g).length) break; }
  }
}
