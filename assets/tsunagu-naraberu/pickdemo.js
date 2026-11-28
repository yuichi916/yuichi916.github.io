// 主人公を選ぶ画面の見本の盤（2026-11-28 依頼主「つなぐ派とならべる派のパズルがどういうものか、目で見て分かるようにしてから選べるように」）。
// 本物の盤（練習の盤）を、遊び方の課題の並べ方とお手本の手で動かし続ける。絵は試合と同じ描き方。字は出さない。
// つなぐ派: 組が落ちて同じ色が 4 つつながると消える → 階段の 6 連鎖。ならべる派: 横の 2 枚を入れ替えて 3 つ並ぶと消える → 3 連鎖
import { CFG } from './config.js';
import { createPractice } from './practice.js';
import { createDemoPlay } from './demoplay.js';
import { createFx } from './fx.js';
import { STORY_TUTORIAL } from './tutorial.js';
import { drawTsunagu, drawNaraberu, PAL } from './render.js';
import { TOP } from './naraberu.js';

export const PICK_STEPS = { tsunagu: ['connect', 'bigchain'], naraberu: ['line3', 'bigchain'] };
export const ROWS_SHOWN = 7;      // 盤の下から見せる段
const PIECE_Y = 7;                // つなぐ派の組は、上のつぶまで見える段から出す（上の見えない所で動かさない）
const REST = 60;                  // 消え終わってから次の盤まで（刻み）
const QUIET = 24;                 // この刻みだけ何も起きなければ、消え終わったとみなす
const DEMO_CFG = { ...CFG, naraberuRiseStartSec: 1e6, naraberuRiseEndSec: 1e6 };   // 見本の盤はせり上がらない

// 1 つの盤の見本: 手順（steps）を順に、終わったら初めから。step(): 1 刻み進める。idle: 消え終わって次を待っている
export function createPickSim(kind, { seed = 7 } = {}) {
  const steps = PICK_STEPS[kind].map(id => STORY_TUTORIAL[kind].find(s => s.id === id));
  const fx = createFx();
  let k = -1, m = null, demo = null, quiet = 0, rest = 0, popped = false, frozen = false, id0 = 0;
  function next() {
    k = (k + 1) % steps.length;
    const st = steps[k];
    m = createPractice({ cfg: DEMO_CFG, kind, seed: seed + k, setup: b => { st.setup(b); if (kind === 'tsunagu' && b.piece) b.piece.y = PIECE_Y; } });
    demo = createDemoPlay(st.demo);
    fx.reset();
    quiet = 0; rest = 0; popped = false; frozen = false; id0 = 0;
  }
  next();
  return {
    get kind() { return kind; },
    get board() { return m.players[0].board; },
    get fx() { return fx; },
    get index() { return k; },
    get popped() { return popped; },
    get frozen() { return frozen; },
    step() {
      if (frozen) {
        fx.tick();
        if (++rest >= REST) next();
        return [];
      }
      const b = m.players[0].board;
      if (demo.done && !id0 && kind === 'tsunagu') id0 = b.pieceId || 0;
      // つなぐ派は連鎖が始まると次の組が出る（連鎖の最中も操作できる作り）。見本ではその組を見えない一番上に留める（階段に乗って連鎖を崩さない）
      if (id0 && b.piece && (b.pieceId || 0) > id0) b.piece.y = 1;
      const pre = fx.snapshot(m);
      const ev = m.step([demo.next(b)]);
      fx.afterStep(m, ev, pre);
      fx.tick();
      if (ev.some(e => e.type === 'pop')) popped = true;
      quiet = ev.length ? 0 : quiet + 1;
      // 消え終わった: 消えている最中でなく、しばらく何も起きない（ならべる派は動いているパネルもない）
      const settled = popped && quiet >= QUIET && (kind === 'tsunagu' ? b.phase !== 'pop' : b.S.every(v => v === 0));
      if (demo.done && settled) frozen = true;
      return ev;
    },
  };
}

// 見本を canvas に描く。消え終わって止まっている間、つなぐ派は次の組を描かない（消え終わった盤だけを見せる）
export function drawPickSim(ctx, sim, W, H, now) {
  const b = sim.board, s = Math.max(4, Math.floor(Math.min(W / 6.4, H / (ROWS_SHOWN + 0.4))));
  const X = Math.round((W - 6 * s) / 2), Y = Math.round(H - s * 0.2 - 12 * s);
  ctx.clearRect(0, 0, W, H);
  // 盤の下地: 積んだ所のまわりだけ暗く、まわりは景色に溶ける楕円（箱にしない）
  const cx = W / 2, cy = H - s * 2.4, rx = s * 4.4, ry = s * 4.2;
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, 'rgba(10,8,26,.7)');
  g.addColorStop(0.62, 'rgba(10,8,26,.5)');
  g.addColorStop(1, 'rgba(10,8,26,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
  if (sim.kind === 'tsunagu') {
    const shown = sim.frozen ? { ...b, grid: b.grid, piece: null } : b;
    drawTsunagu(ctx, shown, X, Y, s, now, 0, sim.fx, Math.round(CFG.tsunaguPopSec * 60), false, null, 0, true);
  } else {
    drawNaraberu(ctx, b, X, Y, s, now, 0, sim.fx, DEMO_CFG);
  }
  // 消えたときのしずく（試合の描き方を小さく）
  for (const q of sim.fx.parts) {
    const lift = sim.kind === 'naraberu' ? b.rise * s : 0;
    const x = X + q.x * s, y = sim.kind === 'naraberu' ? Y + (q.y - TOP) * s - lift : Y + q.y * s;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - q.age / q.life);
    ctx.fillStyle = PAL[q.c] ? PAL[q.c].fill : '#fffbe0';   // 消えたつぶ・パネルの色
    ctx.beginPath(); ctx.arc(x, y, Math.max(1, (q.r || 0.08) * s), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

// 画面の見本 2 枚を動かす。start/stop は主人公を選ぶ画面が出ている間だけ。calm（動きを減らす）なら動かさず、消える前の盤を 1 枚だけ描く
export function createPickDemos(canvases, { calm = () => false } = {}) {
  const sims = canvases.map(c => createPickSim(c.dataset.kind));
  let raf = 0, last = 0, acc = 0;
  function paint(now) {
    canvases.forEach((c, i) => {
      const r = c.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
      const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      drawPickSim(c.getContext('2d'), sims[i], w, h, now);
    });
  }
  function loop(ms) {
    raf = requestAnimationFrame(loop);
    const now = ms / 1000;
    acc = Math.min(acc + (last ? now - last : 0), 0.25);
    last = now;
    while (acc >= 1 / 60) { acc -= 1 / 60; sims.forEach(s => s.step()); }
    paint(now);
  }
  // 動かさないときも、窓の大きさが変わったら描き直す（止まった絵が引き伸ばされない）。聞くのは出ている間だけ
  const onResize = () => { if (!raf) paint(performance.now() / 1000); };
  return {
    sims,
    start() {
      cancelAnimationFrame(raf); raf = 0; last = 0; acc = 0;
      addEventListener('resize', onResize);
      if (calm()) { paint(performance.now() / 1000); return; }
      raf = requestAnimationFrame(loop);
    },
    stop() { cancelAnimationFrame(raf); raf = 0; removeEventListener('resize', onResize); },
  };
}
