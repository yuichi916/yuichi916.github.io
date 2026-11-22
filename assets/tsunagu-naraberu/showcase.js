// 見せるだけの相手の盤（物語の遊び方の「わっ」）: 自分の盤は練習と同じに動き、相手の盤は動かない。
// 自分の攻撃は相手の予告に入り、0.6 秒後に相手の盤の下からおじゃまが積もる（{type:'garbage', p:1, n}）。
// 相手は死なない（上の 4 段は空けたまま）、試合の結果は出ない。試合（match.js）と同じ形で、描画と入力はそのまま使える。
import { createPractice } from './practice.js';
import { createTsunagu, GARBAGE, ROWS, COLS } from './tsunagu.js';
import { addPending } from './damage.js';

const LAND_FRAMES = 36;   // 攻撃が届いてから積もるまで（0.6 秒。予告が見える間）
const KEEP_FREE_ROWS = 5; // 相手の盤で空けておく上の段（0〜4）

export function createShowcase({ cfg, kind, seed, setup = null, oppKind = kind }) {
  // M1 はつなぐ派の相手だけ（ならべる派の相手は M2 の 4 話で足す）
  if (oppKind !== 'tsunagu') throw new Error('showcase: oppKind tsunagu only');
  const me = createPractice({ cfg, kind, seed, setup });
  const pending = { D: 0, age: 0, kind: oppKind };
  const opp = { kind: oppKind, pending, sent: 0, board: createTsunagu({ cfg, seed: seed + 101, takeGarbage: () => 0 }) };
  let landAt = 0;

  // 相手の盤の下から、列ごとに順に積む（決まった形。乱数を使わない）
  function land() {
    const g = opp.board.grid;
    let n = Math.floor(pending.D * cfg.convT + 1e-9), placed = 0;
    pending.D = 0; pending.age = 0;
    for (let round = 0; n > 0 && round < ROWS; round++) {
      let any = false;
      for (let x = 0; x < COLS && n > 0; x++) {
        let y = ROWS - 1;
        while (y >= KEEP_FREE_ROWS && g[y][x] !== 0) y--;
        if (y < KEEP_FREE_ROWS) continue;
        g[y][x] = GARBAGE; placed++; n--; any = true;
      }
      if (!any) break;
    }
    return placed;
  }

  const M = {
    cfg,
    showcase: true,
    frame: 0,
    result: null,
    players: [me.players[0], opp],
    feverMul: () => 1,
    attackMul: () => 1,
    resetBoard: () => me.resetBoard(),
    get resets() { return me.resets; },
    step(inputs) {
      M.frame++;
      const out = me.step([inputs[0]]);
      for (const e of out) {
        if (e.type === 'attack' && e.sent > 0) { addPending(pending, e.sent, cfg); landAt = M.frame + LAND_FRAMES; }
      }
      if (pending.D > 0) pending.age++;
      if (landAt && M.frame >= landAt) {
        landAt = 0;
        const n = land();
        if (n > 0) out.push({ type: 'garbage', p: 1, n });
      }
      return out;
    },
  };
  return M;
}
