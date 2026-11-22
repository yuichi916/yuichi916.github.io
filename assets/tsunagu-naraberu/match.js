// 試合: 2つの盤と攻撃のやりとりを固定刻みで進める。盤の派の違いはここでは扱わない。
import { createTsunagu } from './tsunagu.js';
import { createNaraberu } from './naraberu.js';
import { sendAttack, landTsunagu, landNaraberu } from './damage.js';

// cpuAtk: CPUの攻撃補正（AI_T.atk / AI_N.atk の段の値）。人が操作する側は1
// setups: 盤を作った直後に呼ぶ仕込み（物語の「いたずら」など）。無いときは今と同じ
export function createMatch({ cfg, kinds, seeds, handicap = [0, 0], cpuAtk = [1, 1], setups = [null, null] }) {
  const M = {
    cfg,
    frame: 0,
    result: null,
    players: [],
    feverMul,
    attackMul,
    applyAttack,
    step,
  };

  for (let p = 0; p < 2; p++) {
    const pending = { D: 0, age: 0, kind: kinds[p] };
    const make = kinds[p] === 'tsunagu' ? createTsunagu : createNaraberu;
    const take = kinds[p] === 'tsunagu' ? () => landTsunagu(pending, cfg) : () => landNaraberu(pending, cfg);
    const board = make({ cfg, seed: seeds[p], takeGarbage: take });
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
    return feverMul() * (1 + cfg.handicapStep * handicap[p]) * (1 + (cpuAtk[p] - 1) * warm);
  }

  function applyAttack(p, D) {
    const me = M.players[p], opp = M.players[1 - p];
    const rest = sendAttack(D, me.pending, opp.pending, cfg);
    me.sent += rest;
    return rest;
  }

  function step(inputs) {
    if (M.result) return [];
    M.frame++;
    const out = [];
    for (let p = 0; p < 2; p++) {
      const pl = M.players[p];
      if (pl.pending.D > 0) pl.pending.age++;
      for (const e of pl.board.step(inputs[p])) {
        e.p = p;
        if (e.type === 'attack') {
          e.D *= attackMul(p);
          e.sent = applyAttack(p, e.D);
          e.offset = e.D - e.sent; // 自分の予告を打ち消した量（相殺）
        }
        out.push(e);
      }
    }
    const d0 = M.players[0].board.isDead(), d1 = M.players[1].board.isDead();
    if (d0 || d1) M.result = { winner: d0 && d1 ? -1 : d0 ? 1 : 0, frames: M.frame };
    else if (M.frame >= cfg.maxFrames) M.result = { winner: -1, frames: M.frame };
    return out;
  }

  return M;
}
