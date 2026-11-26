// お手本の自動: 遊び方の課題で 2 回失敗したか、14 秒できないとき、課題の手本（demo）を入力に変えて盤を実際に動かす。
// 手本の手（hand.js）が動き出してから、目で追える速さで動かす。demo の形は tutorial.js のとおり
import { TOP } from './naraberu.js';

const LEAD = 40;   // 始めるまで（手本の手が見えてから）
const STEP = 12;   // 列を 1 つ動かすごと
const BEFORE = 16; // 落とす・入れ替えるの前

export function createDemoPlay(demo) {
  const q = demo.slice();
  let wait = LEAD, held = 0, ready = false;
  return {
    get done() { return q.length === 0; },
    next(board) {
      const o = { left: false, right: false, up: false, a: false, b: false, bHeld: false };
      const d = q[0];
      if (!d) return o;
      if (board.kind === 'tsunagu' && !board.piece) return o;   // 組が出るのを待つ
      if (wait > 0) { wait--; return o; }
      if (d.act === 'aim') {
        const x = board.piece.x;
        if (x === d.col) { q.shift(); wait = BEFORE; } else { o[d.col < x ? 'left' : 'right'] = true; wait = STEP; }
      } else if (d.act === 'rotate' || d.act === 'rotateL') {
        o[d.act === 'rotate' ? 'b' : 'a'] = true; q.shift(); wait = BEFORE;
      } else if (d.act === 'drop') {
        o.up = true; q.shift();
      } else if (d.act === 'swap') {
        // カーソルを合わせてから、ひと呼吸おいて入れ替える
        board.cursor = { x: d.x, y: TOP + d.row - 1 };
        if (!ready) { ready = true; wait = BEFORE; } else { ready = false; o.a = true; q.shift(); }
      } else if (d.act === 'gapswap') {
        // 上のパネルが浮いたら、その下へ差し込む
        board.cursor = { x: d.x, y: TOP + d.row - 1 };
        if (!ready) { if (board.S.some(v => v === 3)) { ready = true; wait = 8; } } else { ready = false; o.a = true; q.shift(); }
      } else if (d.act === 'raise') {
        o.bHeld = true;
        if (++held >= d.frames) { held = 0; q.shift(); }
      }
      return o;
    },
  };
}
