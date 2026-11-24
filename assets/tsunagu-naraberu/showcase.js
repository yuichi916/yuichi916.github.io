// 見せるだけの相手の盤（物語の遊び方の「わっ」）: 自分の盤は練習と同じに動き、相手の盤は動かない（入力もせり上げもない）。
// 自分の攻撃は相手の予告に入り、0.6 秒後に相手の盤におじゃまが降る（{type:'garbage', p:1, ...}）。
// 相手は死なない（上の段は空けたまま）、試合の結果は出ない。試合（match.js）と同じ形で、描画と入力はそのまま使える。
// 相手の派: つなぐ派（ひなたの 1 話・ももの盤）は下から決まった形で積む。ならべる派（りんの 1 話・すずの盤）は盤そのものに予告を降らせる。
import { createPractice } from './practice.js';
import { createTsunagu, GARBAGE, ROWS, COLS } from './tsunagu.js';
import { createNaraberu } from './naraberu.js';
import { addPending, landNaraberu } from './damage.js';

const LAND_FRAMES = 36;    // 攻撃が届いてから降るまで（0.6 秒。予告が見える間）
const KEEP_FREE_ROWS = 5;  // つなぐ派の相手の盤で空けておく上の段（0〜4）
const NARABERU_MAX_CELLS = 24; // ならべる派の相手に降らせるおじゃまの上限（4 段。上の 4 段は空く）
const NONE = { left: false, right: false, up: false, down: false, a: false, b: false, downHeld: false, bHeld: false };

// boost: 見せるだけの盤に降る量の倍率（ならべる派の盤は 1 マスあたりの攻撃が重く、そのままだと少ししか降らないので 3 倍）。自分の盤と本番の試合は変えない
export function createShowcase({ cfg, kind, seed, setup = null, oppKind = kind, boost = oppKind === 'naraberu' ? 3 : 1 }) {
  const me = createPractice({ cfg, kind, seed, setup });
  const pending = { D: 0, age: 0, kind: oppKind };
  let opp, landAt = 0, naraberuCells = 0;

  if (oppKind === 'naraberu') {
    const ocfg = { ...cfg, naraberuRiseStartSec: 1e6, naraberuRiseEndSec: 1e6, naraberuLandSec: LAND_FRAMES / 60 };
    opp = { kind: oppKind, pending, sent: 0, board: createNaraberu({ cfg: ocfg, seed: seed + 101, takeGarbage: () => landNaraberu(pending, ocfg) }) };
  } else {
    opp = { kind: oppKind, pending, sent: 0, board: createTsunagu({ cfg, seed: seed + 101, takeGarbage: () => 0 }) };
  }

  // つなぐ派の相手の盤の下から、列ごとに順に積む（決まった形。乱数を使わない）
  function landTsunagu() {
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

  // ならべる派の相手へ: 上限のマス数を超えない分だけ予告に足す
  function sendNaraberu(D) {
    const room = (NARABERU_MAX_CELLS - naraberuCells) / cfg.convN;
    const add = Math.max(0, Math.min(D, room));
    if (add <= 0) return;
    naraberuCells += add * cfg.convN;
    addPending(pending, add, cfg);
  }

  const M = {
    cfg,
    showcase: true,
    frame: 0,
    result: null,
    players: [me.players[0], opp],
    feverMul: () => 1,
    shownMul: () => 1,
    attackMul: () => 1,
    resetBoard: () => me.resetBoard(),
    get resets() { return me.resets; },
    step(inputs) {
      M.frame++;
      const out = me.step([inputs[0]]);
      for (const e of out) {
        if (e.type !== 'attack' || !(e.sent > 0)) continue;
        if (oppKind === 'naraberu') sendNaraberu(e.sent * boost);
        else { addPending(pending, e.sent * boost, cfg); landAt = M.frame + LAND_FRAMES; }
      }
      if (pending.D > 0) pending.age++;
      if (oppKind === 'naraberu') {
        for (const e of opp.board.step(NONE)) { e.p = 1; out.push(e); }
      } else if (landAt && M.frame >= landAt) {
        landAt = 0;
        const n = landTsunagu();
        if (n > 0) out.push({ type: 'garbage', p: 1, n });
      }
      return out;
    },
  };
  return M;
}
