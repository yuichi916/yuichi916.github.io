// 主人公を選ぶ画面の見本（2026-11-28 依頼主「つなぐ派とならべる派のパズルがどういうものか、目で見て分かるように」
// →「絵だけでなく、実際のプレイ動画のようなデモを流して、遊び方を想起させて」）。
// 練習の盤を CPU に遊ばせ、連鎖が起きる場面（CLIPS: 種と、連鎖の 6 秒前〜終わりの刻み）を順に流す。場面の始めまでは見えない所で一気に進める。
// 盤は試合と同じ描き方。操作する手（PC は矢印・スマホは指）が、つなぐ派は組についていって落とすときに押し、ならべる派は 2 枚をつかんで横へ動かす。
// 連鎖すると試合と同じ「N れんさ！」。字の説明は出さない。場面を探す道具: _dev/tsunagu-naraberu/pick_clips.mjs
import { CFG } from './config.js';
import { createPractice } from './practice.js';
import { createTsunaguAI } from './ai-tsunagu.js';
import { createNaraberuAI } from './ai-naraberu.js';
import { createFx } from './fx.js';
import { drawTsunagu, drawNaraberu, drawGapLight, gapLeft, PAL } from './render.js';
import { createDemoPlay } from './demoplay.js';
import { STORY_TUTORIAL } from './tutorial.js';
import { TOP } from './naraberu.js';
import { chainTier, tierFx } from './tier.js';
import { t as tr } from './i18n.js';

export const PICK_LEVEL = 'ふつう';
export const PICK_CFG = CFG;
export const CLIP_LEAD = 360;   // 連鎖の 6 秒前から見せる
export const CLIP_TAIL = 80;    // 連鎖が終わってから
export const ROWS_SHOWN = 10;   // 盤の下から見せる段（上の 2 段は見せず、そのぶん大きく）
const FADE = 16;                // 場面の入れ替わりの溶け（刻み）
// pick_clips.mjs で選んだ場面（同じ種・同じ CPU なら毎回同じに動く。pickdemo.test が確かめる）
export const CLIPS = {
  tsunagu: [{ seed: 4, from: 518, to: 1119, chain: 6 }, { seed: 9, from: 396, to: 956, chain: 5 }, { seed: 50, from: 823, to: 1448, chain: 6 }],
  naraberu: [{ seed: 7, from: 877, to: 1411, chain: 4 }, { seed: 33, from: 138, to: 611, chain: 3 }, { seed: 72, from: 109, to: 748, chain: 3 }],
};

const mkAI = (kind, seed) => (kind === 'tsunagu' ? createTsunaguAI : createNaraberuAI)(PICK_LEVEL, PICK_CFG, { seed: seed * 3 });

// アクティブ連鎖の見本（2026-11-29 依頼主「アクティブ連鎖は最初イメージがつきづらいので、デモを大きめに」）: 遊び方の課題と同じ盤と手順。
// 連鎖の続きに差し込める間は、課題と同じく時間がゆっくり（gapSlow）になり、盤の下に間の光
export const GAP_STEP = { tsunagu: STORY_TUTORIAL.gapT[0], naraberu: STORY_TUTORIAL.gapN[0] };
const GAP_HOLD = 80;     // アクティブ連鎖が消え終わってから次の場面まで（刻み）
const GAP_MAX = 60 * 14; // 何かで進まなくなっても、この刻みで次へ
// 場面の並び: アクティブ連鎖の見本と CPU の場面を交互に
export const scenesOf = kind => CLIPS[kind].flatMap(c => [{ type: 'gap' }, { type: 'clip', ...c }]);

// 1 つの盤の見本: 場面を順に、終わったら初めから。step(): 1 刻み進める
export function createPickSim(kind, { scenes = scenesOf(kind) } = {}) {
  const fx = createFx();
  let k = -1, scene = null, m = null, ai = null, demo = null, cfg = PICK_CFG, f = 0, input = null;
  let acc = 0, popped = 0, quiet = 0, hold = -1, gapActs = 0, lastPid = -1, gapFrac = null;
  const pops = [];   // 連鎖の文字 {text, x, y, age, color}
  const hand = { x: 2.5, y: 2, ring: 0, drag: 0, dragFrom: 0 };   // 盤のマスの座標（x: 列、y: つなぐ派は行・ならべる派は見える段）
  function load() {
    k = (k + 1) % scenes.length;
    scene = scenes[k];
    fx.reset(); pops.length = 0; input = null;
    acc = 0; popped = 0; quiet = 0; hold = -1; gapActs = 0; lastPid = -1; gapFrac = null;
    if (scene.type === 'gap') {
      const st = GAP_STEP[kind];
      cfg = { ...PICK_CFG, ...(st.cfg || {}) };
      m = createPractice({ cfg, kind, seed: 11, setup: st.setup });
      demo = createDemoPlay(st.demo);
      ai = null; f = 0;
    } else {
      cfg = PICK_CFG;
      m = createPractice({ cfg, kind, seed: scene.seed });
      ai = mkAI(kind, scene.seed); demo = null;
      for (f = 0; f < scene.from; f++) m.step([ai.next(m.players[0].board, 0)]);   // 場面の始めまでは見えない所で進める
    }
    aimHand(true);
  }
  // 手の行き先: つなぐ派は組の上（組の 2 つのつぶの真ん中）、ならべる派は入れ替える 2 枚の境目
  function aimHand(jump) {
    const b = m.players[0].board;
    let tx = hand.x, ty = hand.y;
    if (kind === 'tsunagu') {
      const p = b.piece;
      if (p) { const dx = [0, 1, 0, -1][p.rot], dy = [-1, 0, 1, 0][p.rot]; tx = p.x + 0.5 + dx / 2; ty = p.y - 0.5 + dy / 2; }
    } else if (b.cursor) { tx = b.cursor.x + 1; ty = b.cursor.y - TOP + 0.5; }
    if (jump) { hand.x = tx; hand.y = ty; return; }
    hand.x += (tx - hand.x) * 0.35; hand.y += (ty - hand.y) * 0.35;
  }
  // 盤を 1 刻み進める（CPU か手本の手で）。返り値: 出来事
  function tick() {
    const b = m.players[0].board, pl = m.players[0];
    // アクティブ連鎖の見本のつなぐ派: 出てきた組を見える段（3 段目）まで下ろしておく（上の 2 段は見せていないので）
    if (scene.type === 'gap' && kind === 'tsunagu' && b.piece && b.pieceId !== lastPid) {
      lastPid = b.pieceId;
      if (b.grid[2][b.piece.x] === 0 && b.grid[3][b.piece.x] === 0) b.piece.y = Math.max(b.piece.y, 3);
    }
    input = scene.type === 'gap' ? demo.next(b) : ai.next(b, 0);
    const inGap = gapLeft(pl, cfg) !== null;
    const pre = fx.snapshot(m);
    const ev = m.step([input]);
    f++;
    fx.afterStep(m, ev, pre);
    fx.tick();
    // 押した: つなぐ派は落とす（up）、ならべる派は入れ替え（a）。手の下に輪、ならべる派は 1 枚ぶん横へ運ぶ
    const pressed = (kind === 'tsunagu' && input.up) || (kind === 'naraberu' && input.a);
    if (pressed) { hand.ring = 1; if (kind === 'naraberu') { hand.drag = 1; hand.dragFrom = hand.x - 0.5; } if (inGap) gapActs++; }
    return ev;
  }
  load();
  return {
    get kind() { return kind; },
    get board() { return m.players[0].board; },
    get fx() { return fx; },
    get index() { return k; },
    get scene() { return scene; },
    get clip() { return scene; },
    get frame() { return f; },
    get pops() { return pops; },
    get hand() { return hand; },
    get gapActs() { return gapActs; },
    // 間の光（0〜1、出ていないときは null）: アクティブ連鎖の見本のときだけ描く
    get gapFrac() { return gapFrac; },
    // 場面の溶け: 始めと終わりの FADE 刻みで 0→1→0
    get alpha() {
      if (scene.type === 'gap') return Math.max(0, Math.min(1, f / FADE, hold < 0 ? 1 : (GAP_HOLD - hold) / FADE));
      return Math.max(0, Math.min(1, (f - scene.from) / FADE, (scene.to - f) / FADE));
    },
    step() {
      if (scene.type === 'clip' && f >= scene.to) { load(); return []; }
      if (scene.type === 'gap' && (hold >= GAP_HOLD || f >= GAP_MAX)) { load(); return []; }
      const ev = [];
      if (scene.type === 'gap') {
        if (hold >= 0) { hold++; fx.tick(); }
        else {
          // 連鎖の続きに差し込める間は、遊び方の課題と同じくゆっくり
          acc += gapLeft(m.players[0], cfg) !== null ? (GAP_STEP[kind].gapSlow || 1) : 1;
          while (acc >= 1) { acc -= 1; ev.push(...tick()); }
          const b = m.players[0].board;
          for (const e of ev) if (e.type === 'pop') popped = Math.max(popped, e.chain || 1);
          quiet = ev.some(e => e.type === 'pop' || e.type === 'lock' || e.type === 'swap') ? 0 : quiet + 1;
          const settled = kind === 'tsunagu' ? b.phase !== 'pop' : b.S.every(v => v === 0);
          if (demo.done && popped >= 2 && quiet >= 30 && settled) hold = 0;
        }
        const g = gapLeft(m.players[0], cfg);
        gapFrac = hold < 0 && g !== null ? g : null;
      } else {
        ev.push(...tick());
        gapFrac = null;
      }
      if (hand.ring > 0) hand.ring = Math.max(0, hand.ring - 1 / 16);
      if (hand.drag > 0) hand.drag = Math.max(0, hand.drag - 1 / 12);
      aimHand(false);
      for (const e of ev) {
        if (e.type !== 'pop' || (e.chain || 1) < 2) continue;
        const cells = (e.cells || []).map(c => (Array.isArray(c) ? c : [c % 6, Math.floor(c / 6) - TOP + 0.5]));
        const cx = cells.reduce((sum, c) => sum + c[0], 0) / Math.max(1, cells.length) + 0.5;
        const cy = cells.reduce((sum, c) => sum + c[1], 0) / Math.max(1, cells.length) - (kind === 'tsunagu' ? 0.5 : 0);
        for (const q of pops) q.age = Math.max(q.age, 40);   // 前の数は消して新しい数だけ（試合と同じ）
        pops.push({ text: tr('render.chain', { n: e.chain }), x: cx, y: cy, age: 0, color: tierFx(chainTier(kind, e.chain)).color || '#fff3a8' });
      }
      for (let i = pops.length - 1; i >= 0; i--) if (++pops[i].age > 52) pops.splice(i, 1);
      return ev;
    },
  };
}

// 手の絵（hand.js の矢印と指と同じ形）
const ARROW = typeof Path2D === 'function' ? new Path2D('M5 2.5l14.5 8.3-6.2 1.6-3.6 6.8z') : null;
const FINGER = typeof Path2D === 'function' ? new Path2D('M9 11V4.5a1.6 1.6 0 0 1 3.2 0V10l.1-1.3a1.5 1.5 0 0 1 3 .2v1.4l.1-.8a1.5 1.5 0 0 1 3 .3V15c0 3.6-2.4 6.5-6 6.5h-.6c-2 0-3.4-.9-4.5-2.5L4.4 14a1.5 1.5 0 0 1 2.4-1.8L9 14.5') : null;

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// 見本を canvas に描く（W・H は画素）。touch: 指で見せる
export function drawPickSim(ctx, sim, W, H, now, { touch = false } = {}) {
  // 上の 2 段は見せず（空いていることが多い）、下の ROWS_SHOWN 段を大きく。いちばん下に間の光の分をあける
  const b = sim.board, s = Math.max(4, Math.floor(Math.min(W / 6.6, H / (ROWS_SHOWN + 0.9))));
  const X = Math.round((W - 6 * s) / 2), Y = Math.round(H - s * 0.6 - 12 * s);
  ctx.clearRect(0, 0, W, H);
  // 盤の地と縁: 試合と同じ（暗い地・派の色の縁・うっすらとした列の目）。見せている段だけを囲む
  const top = Math.max(2, Y + (12 - ROWS_SHOWN) * s - 6), bot = Y + 12 * s + 6;
  ctx.save();
  ctx.fillStyle = 'rgba(8,10,24,.78)';
  roundRectPath(ctx, X - 6, top, s * 6 + 12, bot - top, 12); ctx.fill();
  ctx.strokeStyle = sim.kind === 'tsunagu' ? '#ff8a65' : '#4dd0e1';
  ctx.lineWidth = Math.max(2, s * 0.1);
  roundRectPath(ctx, X - 6, top, s * 6 + 12, bot - top, 12); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.025)';
  for (let x = 0; x < 6; x += 2) ctx.fillRect(X + (x + 1) * s, top + 6, s, bot - top - 12);
  ctx.restore();
  // 盤の中身は縁の中だけに描く（見せていない上の段の組・出口の印が、縁の外に出ないように）
  ctx.save();
  ctx.beginPath(); ctx.rect(X - 6, top, s * 6 + 12, bot - top); ctx.clip();
  // つなぐ派の盤は 1〜12 段目を Y から描く。ならべる派は見える 12 段を Y から（上の 2 段は縁の外で切れる）
  if (sim.kind === 'tsunagu') drawTsunagu(ctx, b, X, Y, s, now, 0, sim.fx, Math.round(CFG.tsunaguPopSec * 60), false, null, 0, false);
  else drawNaraberu(ctx, b, X, Y, s, now, 0, sim.fx, PICK_CFG);
  const lift = sim.kind === 'naraberu' ? b.rise * s : 0;
  if (sim.gapFrac !== null) drawGapLight(ctx, X, Y, s, sim.gapFrac, now);   // 連鎖の続きに差し込める残りの時間（試合と同じ光）
  // 消えたときのしずく（試合の描き方を小さく）
  for (const q of sim.fx.parts) {
    const x = X + q.x * s, y = sim.kind === 'naraberu' ? Y + (q.y - TOP) * s - lift : Y + q.y * s;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - q.age / q.life);
    ctx.fillStyle = PAL[q.c] ? PAL[q.c].fill : '#fffbe0';
    ctx.beginPath(); ctx.arc(x, y, Math.max(1, (q.r || 0.08) * s), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  // 連鎖の数（試合と同じ字と色。少し浮いて消える）
  for (const q of sim.pops) {
    const u = q.age / 52, size = Math.min(s * 1.25, ((6.4 * s) / Math.max(4, q.text.length)) * 1.6);
    ctx.save();
    ctx.globalAlpha = u < 0.75 ? 1 : Math.max(0, 1 - (u - 0.75) / 0.25);
    ctx.font = `900 ${Math.round(size)}px "M PLUS Rounded 1c",sans-serif`;
    // 字が枠からはみ出さないように寄せる（盤の端で消えたときも数が切れない）
    const pop = 1 + Math.max(0, 0.25 - u) * 1.4, half = (ctx.measureText(q.text).width * pop) / 2 + s * 0.2;
    const tx = Math.max(half, Math.min(W - half, X + q.x * s));
    ctx.translate(tx, Y + q.y * s - lift - u * s * 0.6);
    ctx.scale(pop, pop);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(3, size * 0.18); ctx.strokeStyle = '#140f26'; ctx.lineJoin = 'round';
    ctx.strokeText(q.text, 0, 0);
    ctx.fillStyle = q.color; ctx.fillText(q.text, 0, 0);
    ctx.restore();
  }
  // 操作する手: 先が組（つなぐ派）・入れ替える 2 枚の境目（ならべる派）を指す。押したときは輪、ならべる派は横へ運ぶ
  const h = sim.hand;
  const hx = X + (h.drag > 0 ? h.dragFrom + 0.5 + (1 - h.drag) : h.x) * s;
  const hy = Math.max(top + s * 0.45, sim.kind === 'tsunagu' ? Y + h.y * s : Y + h.y * s - lift);   // 見せていない上の段の組を指すときは、縁の上の端で
  if (h.ring > 0) {
    ctx.save();
    ctx.globalAlpha = h.ring;
    ctx.strokeStyle = '#fff3a8'; ctx.lineWidth = Math.max(2, s * 0.12);
    ctx.beginPath(); ctx.arc(hx, hy, s * (0.35 + (1 - h.ring) * 0.55), 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  const icon = touch ? FINGER : ARROW;
  if (icon) {
    const k = (s * (touch ? 1.5 : 1.15)) / 24;
    ctx.save();
    // 矢印は先（左上の角）を、指は指先を、指す場所に合わせる
    ctx.translate(hx - (touch ? 10.6 : 5) * k, hy - (touch ? 3 : 2.5) * k + (h.ring > 0.6 ? s * 0.06 : 0));
    ctx.scale(k, k);
    ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 6 / k; ctx.shadowOffsetY = 2 / k;
    ctx.fillStyle = '#fff'; ctx.fill(icon);
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#140f26'; ctx.lineWidth = 1.6; ctx.lineJoin = 'round'; ctx.stroke(icon);
    ctx.restore();
  }
  // 場面の入れ替わり: 描いたものを溶かす（暗い箱をかぶせない）
  const a = sim.alpha;
  if (a < 1) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = `rgba(0,0,0,${1 - a})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

// 画面の見本 2 枚を動かす。start/stop は主人公を選ぶ画面が出ている間だけ。calm（動きを減らす）なら動かさず、場面の始めの盤を 1 枚だけ描く
export function createPickDemos(canvases, { calm = () => false, touch = false } = {}) {
  const sims = canvases.map(c => createPickSim(c.dataset.kind));
  let raf = 0, last = 0, acc = 0;
  function paint(now) {
    canvases.forEach((c, i) => {
      const r = c.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
      const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      drawPickSim(c.getContext('2d'), sims[i], w, h, now, { touch });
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
      if (calm()) { sims.forEach(s => { for (let i = 0; i < 20; i++) s.step(); }); paint(performance.now() / 1000); return; }
      raf = requestAnimationFrame(loop);
    },
    stop() { cancelAnimationFrame(raf); raf = 0; removeEventListener('resize', onResize); },
  };
}
