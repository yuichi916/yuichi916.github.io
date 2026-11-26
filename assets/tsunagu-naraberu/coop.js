// 共闘（11 話）: 自分の盤と仲間の盤で、灰（boss）に向かう。試合（match.js）と同じ形なので、描画・音・入力はそのまま使える。
// 灰は両方の盤へ、だんだん多く送ってくる。攻撃はまず自分の予告を打ち消し、余りが灰に届く。
// 時計番の鐘が鳴っている間（bellEvery 秒ごとに bellSec 秒）は、届く分が 2 倍。仲間の盤は倒れない（あふれたら上半分がはじける）。
import { createTsunagu } from './tsunagu.js';
import { createNaraberu } from './naraberu.js';
import { addPending, landTsunagu, landNaraberu } from './damage.js';

export const COOP = {
  bellEvery: 14, bellSec: 5, bellMul: 2,
  first: 8, every: 9, everyMin: 6, speedUp: 0.4,          // 灰の攻撃: 始めの秒・間かく・いちばん短い間かく・1 回ごとに短くなる秒
  units: { tsunagu: [3, 0.5, 9], naraberu: [3, 0.35, 7] }, // 受ける側の単位（つぶ／マス）: 始め・1 回ごとに増える・上限
};

export function createCoop({ cfg, kinds, seeds, boss, helps = [null, null], handicap = [0, 0], cpuAtk = [1, 1] }) {
  let nextAt = COOP.first * 60, waves = 0, gap = COOP.every, ringing = false;
  const players = kinds.map((kind, p) => {
    const pending = { D: 0, age: 0, kind };
    const make = kind === 'tsunagu' ? createTsunagu : createNaraberu;
    const take = kind === 'tsunagu' ? () => landTsunagu(pending, cfg) : () => landNaraberu(pending, cfg);
    return { kind, pending, sent: 0, board: make({ cfg, seed: seeds[p], takeGarbage: take }) };
  });
  const bellOn = () => M.frame % (COOP.bellEvery * 60) < COOP.bellSec * 60 && M.frame >= COOP.bellEvery * 60;
  const M = {
    cfg, coop: true, rules: null, frame: 0, result: null, players,
    rescues: [(helps[0] && helps[0].rescue) || 0, 0], rescued: [0, 0],
    feverMul: () => 1, shownMul: () => 1, attackMul, step, shield: null,
    setCpuAtk() { /* 共闘では使わない */ },
    boss: {
      hp: boss.hp, max: boss.hp,
      get bell() { return bellOn(); },
      get bellLeft() { return bellOn() ? COOP.bellSec - (M.frame % (COOP.bellEvery * 60)) / 60 : 0; },
      get bellIn() { return bellOn() ? 0 : COOP.bellEvery - (M.frame % (COOP.bellEvery * 60)) / 60; },
      get waveIn() { return Math.max(0, (nextAt - M.frame) / 60); },
    },
  };

  function attackMul(p) {
    const h = helps[p];
    let mul = (1 + cfg.handicapStep * handicap[p]) * cpuAtk[p];
    if (h && h.boost) for (const [sec, v] of h.boost) if (M.frame >= sec * 60) mul *= v;
    return mul;
  }

  function wave(out) {
    for (let p = 0; p < 2; p++) {
      const [a, up, max] = COOP.units[players[p].kind], conv = players[p].kind === 'tsunagu' ? cfg.convT : cfg.convN;
      const D = (Math.min(max, a + up * waves) * (boss.power ?? 1)) / conv;
      addPending(players[p].pending, D, cfg);
      out.push({ type: 'bossAttack', p, D });
    }
    waves++; gap = Math.max(COOP.everyMin, gap - COOP.speedUp); nextAt = M.frame + Math.round(gap * 60);
  }

  function rescue(p, out) {
    const pl = players[p];
    for (let k = out.length - 1; k >= 0; k--) if (out[k].p === p && out[k].type === 'dead') out.splice(k, 1);
    pl.pending.D = 0; pl.pending.age = 0;
    out.push({ type: 'rescue', p, cells: pl.board.rescue() });
  }

  function step(inputs) {
    if (M.result) return [];
    M.frame++;
    const out = [];
    const bell = bellOn();
    if (bell !== ringing) { ringing = bell; out.push({ type: 'bell', on: bell, p: 0 }); }
    if (M.frame >= nextAt) wave(out);
    for (let p = 0; p < 2; p++) {
      const pl = players[p], bonus = (helps[p] && helps[p].clear) || 0;
      if (pl.pending.D > 0) pl.pending.age++;
      let owed = null;
      const fire = e => {
        if (owed !== null) { e.D += bonus; owed = null; }
        e.D *= attackMul(p);
        e.offset = Math.min(e.D, pl.pending.D); pl.pending.D -= e.offset;
        const hit = (e.D - e.offset) * (bell ? COOP.bellMul : 1);
        e.sent = hit; pl.sent += hit;
        if (hit > 0) { M.boss.hp = Math.max(0, M.boss.hp - hit); out.push({ type: 'bossHit', p, D: hit, bell, chain: e.chain }); }
      };
      for (const e of pl.board.step(inputs[p])) {
        e.p = p;
        if (e.type === 'pop' && bonus) owed = e.chain;
        if (e.type === 'attack') fire(e);
        out.push(e);
      }
      if (owed !== null) { const e = { type: 'attack', D: 0, chain: owed, p }; fire(e); out.push(e); }
      if (pl.board.isDead()) {
        if (p === 1) rescue(1, out);
        else if (M.rescues[0] > 0) { M.rescues[0]--; M.rescued[0]++; rescue(0, out); }
      }
    }
    if (M.boss.hp <= 0) M.result = { winner: 0, frames: M.frame };
    else if (players[0].board.isDead()) M.result = { winner: 1, frames: M.frame };
    else if (M.frame >= cfg.maxFrames) M.result = { winner: -1, frames: M.frame };
    return out;
  }
  return M;
}
