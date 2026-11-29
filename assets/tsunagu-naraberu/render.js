// 描画: 盤の状態を読むだけで、ゲームの中身は変えない。
import { TOP, BOTTOM, COLS as NC, GARB, hoverFramesFor } from './naraberu.js';
import { landingOf, lingerFrames } from './tsunagu.js';
import { t as tr } from './i18n.js';
import { createSprites } from './sprites.js';
import { chainTier, tierFx } from './tier.js';

// 粒・パネル・カーソルなどの絵の置き場と、いまの画面の細かさ（1 論理画素あたりの画素）
const SPR = createSprites();
let PX = 1;

export const PAL = [
  null,
  { fill: '#ff5d6c', dark: '#b3263a', shape: 'circle' },
  { fill: '#46d483', dark: '#1d8a4c', shape: 'tri' },
  { fill: '#4c9dff', dark: '#1f5fc0', shape: 'square' },
  { fill: '#ffcf3f', dark: '#b88a00', shape: 'diamond' },
  { fill: '#b57bff', dark: '#6d3dc4', shape: 'star' },
];
const FACTION = {
  tsunagu: { get name() { return tr('faction.tsunagu'); }, accent: '#ff8a65' },
  naraberu: { get name() { return tr('faction.naraberu'); }, accent: '#4dd0e1' },
};

function shapePath(ctx, shape, cx, cy, r) {
  ctx.beginPath();
  if (shape === 'circle') ctx.arc(cx, cy, r, 0, Math.PI * 2);
  else if (shape === 'tri') { ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r * 0.95, cy + r * 0.75); ctx.lineTo(cx - r * 0.95, cy + r * 0.75); ctx.closePath(); }
  else if (shape === 'square') ctx.rect(cx - r * 0.8, cy - r * 0.8, r * 1.6, r * 1.6);
  else if (shape === 'diamond') { ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r, cy); ctx.closePath(); }
  else if (shape === 'star') {
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r;
      const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
      if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
  }
}

function star5(ctx, x, y, r, col, rot = 0) {
  ctx.fillStyle = col; ctx.beginPath();
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + rot + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.closePath(); ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawMark(ctx, c, cx, cy, s, alpha = 0.85) {
  if (!MARKS) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = 'rgba(255,255,255,.92)';
  shapePath(ctx, PAL[c].shape, cx, cy, s * 0.17);
  ctx.fill();
  ctx.restore();
}

// 揺れや点滅を抑える設定（設定画面・OS の prefers-reduced-motion）。true なら点滅と画面の揺れを出さない
let CALM = false;
let MARKS = true;   // 粒とパネルの形の印（設定で消せる）

// ひび: 中心から外へ、crack（0→1）に合わせて伸びる。seed でマスごとに形を変える
function drawCracks(ctx, cx, cy, r, crack, seed) {
  if (crack <= 0) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(25,26,40,.8)'; ctx.lineWidth = Math.max(1.2, r * 0.09); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // 割れ始めの点は中心から少しずらし、長さと向きのそろわない枝を4本、途中で折れ曲がらせる
  const h = k => { const v = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const ox = cx + (h(1) - 0.5) * r * 0.5, oy = cy + (h(2) - 0.5) * r * 0.5;
  for (let k = 0; k < 4; k++) {
    const a0 = k * 1.57 + h(k + 3) * 1.1;
    const len = r * (0.55 + 0.45 * h(k + 9)) * Math.min(1, crack * 1.5 - k * 0.15);
    if (len <= 0) continue;
    ctx.beginPath(); ctx.moveTo(ox, oy);
    let x = ox, y = oy, a = a0;
    for (let j = 0; j < 3; j++) {
      a += (h(k * 5 + j + 20) - 0.5) * 1.3;
      x += Math.cos(a) * len / 3; y += Math.sin(a) * len / 3;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawBlob(ctx, c, x, y, s, flash = 0, face = 0, t = 0, crack = 0) {
  const cx = x + s / 2, cy = y + s / 2;
  if (c === 6) {
    SPR.put(ctx, flash ? 'g*' : 'g', x, y, s, s, PX, q => paintStone(q, s, flash));
    drawCracks(ctx, cx, cy, s * 0.44, crack, Math.round(x * 7 + y * 13));
    return;
  }
  const fc = face && s >= 18 ? face : 0;
  const blink = fc === 1 && ((t * 0.7 + cx * 0.013 + cy * 0.007) % 4) < 0.1;
  SPR.put(ctx, `b${c}${flash ? '*' : ''}${fc}${blink ? '-' : ''}`, x, y, s, s, PX, q => paintBlob(q, c, s, flash, fc, blink));
}

function paintStone(ctx, s, flash) {
  const cx = s / 2, cy = s / 2, r = s * 0.44;
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r);
  g.addColorStop(0, flash ? '#ffffff' : '#d9dbe6'); g.addColorStop(1, flash ? '#c9cde0' : '#7c8094');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(40,42,60,.55)'; ctx.lineWidth = Math.max(1.5, s * 0.06);
  ctx.beginPath(); ctx.moveTo(cx - r * 0.35, cy - r * 0.1); ctx.lineTo(cx - r * 0.1, cy - r * 0.1);
  ctx.moveTo(cx + r * 0.1, cy - r * 0.1); ctx.lineTo(cx + r * 0.35, cy - r * 0.1); ctx.stroke();
}

function paintBlob(ctx, c, s, flash, face, blink) {
  const cx = s / 2, cy = s / 2, r = s * 0.44, p = PAL[c];
  const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
  g.addColorStop(0, flash ? '#fff' : p.fill); g.addColorStop(1, flash ? p.fill : p.dark);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.beginPath(); ctx.ellipse(cx - r * 0.3, cy - r * 0.42, r * 0.28, r * 0.16, -0.5, 0, Math.PI * 2); ctx.fill();
  if (face) drawFace(ctx, cx, cy, s, face, blink);
  drawMark(ctx, c, cx, cy + s * (face ? 0.2 : 0.04), s * (face ? 0.75 : 1));
}

// つぶの顔: face=1 ふつう（ときどきまばたき）、2 にっこり（消える前）
function drawFace(ctx, cx, cy, s, face, blink) {
  const ey = cy - s * 0.08, dx = s * 0.13, er = s * 0.065;
  ctx.save();
  ctx.fillStyle = '#26162e'; ctx.strokeStyle = '#26162e'; ctx.lineWidth = Math.max(1.2, s * 0.045); ctx.lineCap = 'round';
  for (const k of [-1, 1]) {
    const ex = cx + k * dx;
    if (face === 2) { ctx.beginPath(); ctx.arc(ex, ey + er * 0.4, er, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
    else if (blink) { ctx.beginPath(); ctx.moveTo(ex - er, ey); ctx.lineTo(ex + er, ey); ctx.stroke(); }
    else { ctx.beginPath(); ctx.ellipse(ex, ey, er * 0.8, er, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + er * 0.25, ey - er * 0.35, er * 0.33, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#26162e'; }
  }
  ctx.restore();
}

function drawPanel(ctx, c, x, y, s, { flash = 0, dim = 0 } = {}) {
  if (dim) { ctx.save(); ctx.globalAlpha *= 0.38; }
  SPR.put(ctx, flash ? `p${c}*` : `p${c}`, x, y, s, s, PX, q => paintPanel(q, c, s, flash));
  if (dim) ctx.restore();
}

function paintPanel(ctx, c, s, flash) {
  const p = PAL[c], m = s * 0.05;
  const g = ctx.createLinearGradient(0, 0, 0, s);
  g.addColorStop(0, flash ? '#ffffff' : p.fill); g.addColorStop(1, p.dark);
  ctx.fillStyle = g;
  roundRect(ctx, m, m, s - m * 2, s - m * 2, s * 0.16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = Math.max(1, s * 0.04);
  ctx.stroke();
  drawMark(ctx, c, s / 2, s / 2, s);
}

// ---- つなぐ派の NEXT 枠と点数（盤の内側の横。side=1 なら盤の右、-1 なら左） ----
function drawNextAndScore(ctx, b, sc, X, Y, s, side, now) {
  const w = s * 1.55, h = s * 3.3;
  const bx = side > 0 ? X + s * 6 + s * 0.35 : X - s * 0.35 - w, by = Y + s * 2.3;
  ctx.save();
  ctx.fillStyle = 'rgba(8,10,24,.78)'; roundRect(ctx, bx, by, w, h, s * 0.25); ctx.fill();
  ctx.strokeStyle = 'rgba(255,138,101,.85)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffb59a'; ctx.font = `900 ${Math.round(s * 0.3)}px "M PLUS Rounded 1c",sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillText('NEXT', bx + w / 2, by + s * 0.1);
  const [n1, n2] = b.next;
  // 次の組（大）と、その次（小、右下にずらす）
  const s1 = s * 0.78, x1 = bx + s * 0.18, y1 = by + s * 0.55;
  drawBlob(ctx, n1.b, x1, y1, s1, 0, 1, now); drawBlob(ctx, n1.a, x1, y1 + s1, s1, 0, 1, now);
  const s2 = s * 0.5, x2 = bx + w - s2 - s * 0.12, y2 = by + s * 1.55;
  drawBlob(ctx, n2.b, x2, y2, s2); drawBlob(ctx, n2.a, x2, y2 + s2, s2);
  // 点数と、連鎖中の式
  const fy = by + h + s * 0.25;
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#9aa0c0'; ctx.font = `800 ${Math.round(s * 0.26)}px "M PLUS Rounded 1c",sans-serif`;
  ctx.fillText('SCORE', bx + w / 2, fy);
  ctx.fillStyle = '#ffffff'; ctx.font = `700 ${Math.round(s * 0.34)}px "JetBrains Mono",monospace`;
  ctx.fillText(String(sc.total).padStart(7, '0'), bx + w / 2, fy + s * 0.32);
  if (sc.formula && now - sc.formulaT < 1.6) {
    ctx.globalAlpha = Math.min(1, (1.6 - (now - sc.formulaT)) / 0.4);
    ctx.fillStyle = '#fff3a8'; ctx.font = `800 ${Math.round(s * 0.32)}px "JetBrains Mono",monospace`;
    ctx.fillText(sc.formula, bx + w / 2, fy + s * 0.78);
  }
  ctx.restore();
}

// ---- 盤 ----
export function drawTsunagu(ctx, b, X, Y, s, t, p, fx, popFrames, outline = false, aimCol = null, low = 0, noGhost = false) {
  const g = b.grid;
  const popping = new Set((b.popping || []).map(([x, y]) => y * 6 + x));
  const popGar = new Set((b.poppingGarbage || []).map(([x, y]) => y * 6 + x));
  const flash = !CALM && b.phase === 'pop' && Math.floor(b.timer / 4) % 2 === 0;
  const popU = b.phase === 'pop' ? 1 - b.timer / popFrames : 0;   // 消える動きの進み 0→1
  const vis = (x, y) => (fx && fx.tsunaguCell(p, x, y)) || null;
  // マウスで狙っている列の薄い帯（どの列を狙っているか。落ちる場所は影で出す）
  if (aimCol !== null && aimCol >= 0 && aimCol < 6) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,243,168,.07)';
    ctx.fillRect(X + aimCol * s, Y, s, s * 12);
    ctx.fillStyle = 'rgba(255,243,168,.28)';
    ctx.fillRect(X + aimCol * s, Y, Math.max(1, s * 0.04), s * 12);
    ctx.fillRect(X + (aimCol + 1) * s - Math.max(1, s * 0.04), Y, Math.max(1, s * 0.04), s * 12);
    ctx.restore();
  }
  // つながりの橋
  for (let y = 1; y <= 12; y++) for (let x = 0; x < 6; x++) {
    const c = g[y][x];
    if (c < 1 || c > 5) continue;
    const px = X + x * s, py = Y + (y - 1) * s;
    ctx.fillStyle = PAL[c].dark;
    const v0 = vis(x, y), moving = v0 && (v0.off || v0.sq);   // 落ちている・はねている間は橋をかけない
    if (moving) continue;
    if (x < 5 && g[y][x + 1] === c && !((vis(x + 1, y) || {}).off)) ctx.fillRect(px + s / 2, py + s * 0.24, s, s * 0.52);
    if (y < 12 && g[y + 1][x] === c && !((vis(x, y + 1) || {}).off)) ctx.fillRect(px + s * 0.24, py + s / 2, s * 0.52, s);
  }
  for (let y = 1; y <= 12; y++) for (let x = 0; x < 6; x++) {
    const c = g[y][x];
    if (!c) continue;
    const v = vis(x, y), off = v ? v.off || 0 : 0, sq = v ? v.sq || 0 : 0;
    const pop = popping.has(y * 6 + x), gpop = popGar.has(y * 6 + x);
    let sc = 1, alpha = 1, jx = 0;
    if (pop) { sc = popU < 0.65 ? 1 + 0.07 * Math.sin(popU * 46) : 1 + 0.35 * (popU - 0.65) / 0.35; alpha = popU < 0.75 ? 1 : 1 - (popU - 0.75) / 0.25; }
    if (gpop) { jx = CALM ? 0 : Math.sin(t * 70 + x * 2) * s * 0.05 * Math.min(1, popU * 2); alpha = popU < 0.8 ? 1 : 1 - (popU - 0.8) / 0.2; }
    const bx = X + x * s + jx, by = Y + (y - 1 + off) * s;
    if (!pop && !gpop && !sq) { drawBlob(ctx, c, bx, by, s, 0, c <= 5 ? 1 : 0, t); continue; }   // 動きのない粒は変形なしで置く
    ctx.save(); ctx.globalAlpha *= alpha;
    // 下の辺を軸に、つぶれ（sq<0 で横に広がり縦に縮む）と、消える前のふくらみ
    ctx.translate(bx + s / 2, by + s); ctx.scale(sc * (1 - 0.6 * sq), sc * (1 + sq)); ctx.translate(-(bx + s / 2), -(by + s));
    if (pop) ctx.translate(0, -s * (sc - 1) * 0.5);
    drawBlob(ctx, c, bx, by, s, (pop || gpop) && flash, c >= 1 && c <= 5 ? (pop ? 2 : 1) : 0, t, gpop ? Math.min(1, popU * 1.3) : 0);
    ctx.restore();
  }
  // 窒息点: 危ないときは心拍で脈打つ（積みが高いほど速い）
  if (g[1 + low][2] === 0) {
    const near = g[3 + low][2] !== 0;
    let h = 0;
    for (let y = 1 + low; y < 8 + low; y++) if (g[y][2]) h++;
    const beat = near ? heartbeat(t, 1.2 + h * 0.2) : 0;
    ctx.strokeStyle = near ? `rgba(255,${80 - beat * 50},${80 - beat * 50},${0.75 + 0.25 * beat})` : 'rgba(255,255,255,.18)';
    ctx.lineWidth = Math.max(2, s * (0.08 + 0.05 * beat));
    const cx = X + 2.5 * s, cy = Y + (0.5 + low) * s, r = s * 0.22 * (1 + 0.35 * beat);
    ctx.beginPath(); ctx.moveTo(cx - r, cy - r); ctx.lineTo(cx + r, cy + r); ctx.moveTo(cx + r, cy - r); ctx.lineTo(cx - r, cy + r); ctx.stroke();
  }
  if (b.piece) {
    const pIdx = p, p2 = b.piece;
    { const p = p2;
    // 落ちる場所: すぐ落としたときに 2 つのつぶが止まる場所（割れて片方が下まで落ちるのも含む）。
    // 人が動かす盤は、その色の細い輪郭も足して、マウスで狙っている列を分かりやすくする（文字は出さない）
    const land = noGhost ? null : landingOf(g, p);
    if (land) {
      ctx.save();
      for (const q of land.cells) {
        if (q.y < 1) continue;
        ctx.globalAlpha = 0.25; drawBlob(ctx, q.c, X + q.x * s, Y + (q.y - 1) * s, s);
        if (outline && PAL[q.c]) {
          ctx.globalAlpha = 0.9; ctx.strokeStyle = PAL[q.c].fill; ctx.lineWidth = Math.max(2, s * 0.07);
          ctx.beginPath(); ctx.arc(X + q.x * s + s / 2, Y + (q.y - 1) * s + s / 2, s * 0.44, 0, Math.PI * 2); ctx.stroke();
        }
      }
      ctx.restore();
    }
    const q = (fx && fx.piece(pIdx)) || { x: p.x, y: p.y, ang: p.rot * Math.PI / 2 };
    const ax = q.x, ay = q.y, chx = q.x + Math.sin(q.ang), chy = q.y - Math.cos(q.ang);
    for (const [x, y, c] of [[ax, ay, p.a], [chx, chy, p.b]]) {
      if (y >= 0.5) drawBlob(ctx, c, X + x * s, Y + (y - 1) * s, s, 0, 1, t);
    }
    // 軸の印
    if (ay >= 0.5) {
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = Math.max(1.5, s * 0.05);
      ctx.beginPath(); ctx.arc(X + ax * s + s / 2, Y + (ay - 1) * s + s / 2, s * 0.47, 0, Math.PI * 2); ctx.stroke();
    }
    }
  }
}

function drawGarbageRect(ctx, bx, by, w, h, s, flashOn, rows, single = false) {
  SPR.put(ctx, `r${Math.round(w / s)}x${Math.round(h / s)}${flashOn ? '*' : ''}${single ? '?' : ''}`, bx, by, w, h, PX, q => paintGarbageRect(q, w, h, s, flashOn, single));
}

function paintGarbageRect(ctx, w, h, s, flashOn, single) {
  const bx = 0, by = 0;
  const gr = ctx.createLinearGradient(bx, by, bx, by + h);
  gr.addColorStop(0, flashOn ? '#ffffff' : '#9aa0b8'); gr.addColorStop(1, flashOn ? '#c9d0f0' : '#5c6178');
  ctx.fillStyle = gr;
  roundRect(ctx, bx + 2, by + 2, w - 4, h - 4, s * 0.18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.save(); ctx.globalAlpha = 0.18; ctx.strokeStyle = '#1b1e2b'; ctx.lineWidth = s * 0.12;
  roundRect(ctx, bx + 2, by + 2, w - 4, h - 4, s * 0.18); ctx.clip();
  const n = Math.round(w / s), r = Math.round(h / s);
  for (let k = -r; k < n + r; k++) { ctx.beginPath(); ctx.moveTo(bx + k * s, by); ctx.lineTo(bx + (k + r) * s, by + h); ctx.stroke(); }
  ctx.restore();
  if (single) { // 変わる直前のマス: 「？」
    ctx.fillStyle = 'rgba(30,32,48,.7)';
    ctx.font = `900 ${Math.round(s * 0.5)}px "M PLUS Rounded 1c",sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', bx + w / 2, by + h / 2 + 1);
  }
}

// 解凍が始まったブロックの一番下の段に走るひび（各マスの中心から左右へ）
function drawBlockCracks(ctx, bx, ry, w, s, u, seed) {
  ctx.save();
  ctx.strokeStyle = `rgba(20,22,36,${0.5 + 0.4 * u})`; ctx.lineWidth = Math.max(1.5, s * 0.06); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const cy = ry + s * 0.5;
  for (let k = 0; k < w; k++) {
    const x0 = bx + k * s + s * 0.5, len = s * 0.5 * Math.min(1, u * 1.6 - (k % 2) * 0.2);
    if (len <= 0) continue;
    for (const dir of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(x0, cy);
      for (let j = 1; j <= 3; j++) {
        const yy = cy + Math.sin(seed * 1.3 + k * 2.1 + j * 1.9 + dir) * s * 0.18;
        ctx.lineTo(x0 + dir * len * j / 3, yy);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}

// 消える直前のパネルの「驚いた顔」
function drawPanelFace(ctx, x, y, s) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,8,30,.45)';
  roundRect(ctx, x + s * 0.05, y + s * 0.05, s * 0.9, s * 0.9, s * 0.16); ctx.fill();
  ctx.fillStyle = '#fff';
  const ey = y + s * 0.42;
  ctx.beginPath(); ctx.arc(x + s * 0.34, ey, s * 0.07, 0, Math.PI * 2); ctx.arc(x + s * 0.66, ey, s * 0.07, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + s * 0.5, y + s * 0.68, s * 0.08, s * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawNaraberu(ctx, b, X, Y, s, t, p, fx, cfg) {
  const FL = cfg.naraberuClearFlash, FA = cfg.naraberuClearFace, PO = cfg.naraberuClearPop;
  const lift = b.rise * s;
  ctx.save();
  ctx.beginPath(); ctx.rect(X, Y, NC * s, 12 * s); ctx.clip();
  const drawnBlocks = new Set();
  for (let y = TOP; y <= BOTTOM; y++) for (let x = 0; x < NC; x++) {
    const i = y * NC + x, c = b.C[i];
    if (!c) continue;
    const px = X + x * s, py = Y + (y - TOP) * s - lift;
    if (c === GARB) {
      const id = b.Gd[i];
      if (drawnBlocks.has(id)) continue;
      drawnBlocks.add(id);
      const bl = b.blocks.get(id);
      if (!bl) continue;
      const bx = X + bl.x * s, by = Y + (bl.y - TOP) * s - lift;
      const el = bl.thaw > 0 ? bl.thawTotal - bl.thaw : -1;
      const flashOn = !CALM && el >= 0 && el < FL && Math.floor(el / 3) % 2 === 0;
      const splitting = el >= FL && bl.reveal;      // 光り終わったら、下の段は1マスずつ描く
      const rh = splitting ? bl.h - 1 : bl.h;
      const quake = !CALM && el >= 0 && el < FL ? Math.sin(el * 1.9) * s * 0.05 * (1 - el / FL) : 0;
      if (rh > 0) {
        drawGarbageRect(ctx, bx + quake, by, bl.w * s, rh * s, s, flashOn, bl.h);
        if (el >= 0 && !splitting) drawBlockCracks(ctx, bx + quake, by + (rh - 1) * s, bl.w, s, Math.min(1, el / FL), id);
      }
      if (splitting) {
        const ry = by + (bl.h - 1) * s;
        for (let k = 0; k < bl.w; k++) {
          const cx = bx + k * s, at = FL + FA + k * PO;
          if (el >= at) {
            // 裏返るように横幅 0→1（少し行き過ぎて戻る）
            const u = Math.min(1, (el - at) / 8);
            const sx = u < 0.7 ? u / 0.7 * 1.12 : 1.12 - 0.12 * (u - 0.7) / 0.3;
            ctx.save(); ctx.translate(cx + s / 2, 0); ctx.scale(Math.max(0.05, sx), 1); ctx.translate(-(cx + s / 2), 0);
            drawPanel(ctx, bl.reveal[k], cx, ry, s, { flash: !CALM && el - at < 4 ? 1 : 0 });
            ctx.restore();
          } else {
            const shiver = el > at - 6 ? Math.sin(el * 2.3) * s * 0.03 : 0;
            drawGarbageRect(ctx, cx + shiver, ry, s, s, s, false, 1, true);
            drawBlockCracks(ctx, cx + shiver, ry, 1, s, 1, id + k);
          }
        }
      }
      continue;
    }
    const v = fx && fx.naraberuCell(p, i);
    const hov = b.S[i] === 3 ? Math.sin(t * 22 + x * 1.3) * s * 0.035 - s * 0.03 : 0; // 浮遊中はふわふわ揺れる
    const qx = px + (v && v.ox ? v.ox * s : 0), qy = py + hov + (v && v.oy ? v.oy * s : 0), sq = v && v.sq ? v.sq : 0;
    if (!sq && b.S[i] !== 1) { drawPanel(ctx, c, qx, qy, s); continue; }   // 消えかけ・はねている途中でなければ、変形なしで置く
    ctx.save();
    if (sq) { ctx.translate(qx + s / 2, qy + s); ctx.scale(1 - 0.6 * sq, 1 + sq); ctx.translate(-(qx + s / 2), -(qy + s)); }
    if (b.S[i] === 1) {
      const el = b.TT[i] - b.T[i], popAt = FL + FA + b.Q[i] * PO;
      if (el < FL) {
        // 光る: 白く点滅しながら少しふくらむ
        const k = 1 + 0.06 * Math.sin(el * 0.5);
        ctx.translate(qx + s / 2, qy + s / 2); ctx.scale(k, k); ctx.translate(-(qx + s / 2), -(qy + s / 2));
        drawPanel(ctx, c, qx, qy, s, { flash: !CALM && Math.floor(el / 3) % 2 === 0 ? 1 : 0 });
      } else if (el < popAt) {
        // 驚いた顔で、自分の番を待つ（番が近づくと震える）
        const jit = popAt - el < 6 ? Math.sin(el * 2.1) * s * 0.035 : 0;
        drawPanel(ctx, c, qx + jit, qy, s, { dim: 0 });
        drawPanelFace(ctx, qx + jit, qy, s);
      } else {
        // はじけた跡: 広がって消える輪
        const u = (el - popAt) / 12;
        if (u < 1) {
          ctx.globalAlpha = 1 - u;
          ctx.strokeStyle = PAL[c].fill; ctx.lineWidth = Math.max(2, s * 0.1 * (1 - u));
          ctx.beginPath(); ctx.arc(qx + s / 2, qy + s / 2, s * (0.25 + 0.45 * u), 0, Math.PI * 2); ctx.stroke();
        }
      }
    } else drawPanel(ctx, c, qx, qy, s);
    ctx.restore();
  }
  for (let x = 0; x < NC; x++) drawPanel(ctx, b.preview[x], X + x * s, Y + 12 * s - lift, s, { dim: 1 });
  ctx.restore();
  // カーソル
  const cy = Y + (b.cursor.y - TOP) * s - lift, cx = X + b.cursor.x * s;
  const pulse = CALM ? 1 : 0.9 + 0.1 * Math.sin(t * 8);   // 影も一緒に薄くなる分、幅を小さく（前と同じ濃さ）
  const pad = s * 0.8;
  ctx.save();
  ctx.globalAlpha *= pulse;
  SPR.put(ctx, 'cursor', cx - pad, cy - pad, s * 2 + pad * 2, s + pad * 2, PX, q => {
    q.shadowColor = 'rgba(255,255,255,.9)'; q.shadowBlur = s * 0.35;
    q.strokeStyle = '#ffffff'; q.lineWidth = Math.max(3, s * 0.13);
    roundRect(q, pad - 1, pad - 1, s * 2 + 2, s + 2, s * 0.22); q.stroke();
  });
  ctx.restore();
  ctx.lineWidth = Math.max(1.5, s * 0.04); ctx.strokeStyle = 'rgba(20,16,50,.85)';
  roundRect(ctx, cx + s * 0.08, cy + s * 0.08, s * 2 - s * 0.16, s - s * 0.16, s * 0.16); ctx.stroke();
}

// 間の光: 連鎖の続きに差し込める残りの時間（0〜1）。差し込めないときは null
export function gapLeft(pl, cfg) {
  const b = pl.board;
  if (pl.kind === 'tsunagu') {
    if (b.phase === 'pop' && b.piece) return 1;
    if (b.phase === 'fall' && b.chain > 0 && b.frame <= b.lingerUntil) return (b.lingerUntil - b.frame) / lingerFrames(b.chain, cfg);
    return null;
  }
  let t = -1;
  for (let i = TOP * NC; i < b.S.length; i++) if (b.S[i] === 3 && b.F[i] && b.T[i] > t) t = b.T[i];
  if (t >= 0) return Math.min(1, t / hoverFramesFor(Math.max(1, b.chain), cfg));
  for (let i = TOP * NC; i < b.S.length; i++) if (b.S[i] === 1 && b.K[i] !== undefined && b.F[i - NC]) return 1;
  return null;
}
export function drawGapLight(ctx, X, Y, s, frac, now) {
  const w = s * 6 * Math.max(0, Math.min(1, frac)), h = Math.max(3, s * 0.14), y = Y + s * 12 + 2;
  ctx.save();
  ctx.shadowColor = '#fff0b8'; ctx.shadowBlur = s * 0.5;
  ctx.fillStyle = `rgba(255,240,184,${CALM ? 0.95 : 0.75 + 0.25 * Math.sin(now * 18)})`;
  roundRect(ctx, X + (s * 6 - w) / 2, y, Math.max(h, w), h, h / 2); ctx.fill();
  ctx.restore();
}

// 低い空: 使えない上の段に、向こうの町の屋根と雲が下りてきている（盤の中身の後ろに描く）
function drawLowSky(ctx, X, Y, s, low, now) {
  const h = low * s, w = s * 6;
  const g = ctx.createLinearGradient(0, Y, 0, Y + h);
  g.addColorStop(0, 'rgba(96,84,150,.78)'); g.addColorStop(1, 'rgba(96,84,150,.34)');
  ctx.fillStyle = g; ctx.fillRect(X, Y, w, h);
  ctx.fillStyle = 'rgba(24,18,52,.85)';
  for (let k = 0; k < 6; k++) {
    const x = X + (k + 0.1) * s, rw = s * 0.8, rh = h * (0.5 + 0.28 * Math.abs(Math.sin(k * 2.7)));
    ctx.beginPath(); ctx.moveTo(x, Y); ctx.lineTo(x, Y + rh * 0.55); ctx.lineTo(x + rw / 2, Y + rh); ctx.lineTo(x + rw, Y + rh * 0.55); ctx.lineTo(x + rw, Y); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = `rgba(255,236,190,${CALM ? 0.75 : 0.6 + 0.2 * Math.sin(now * 3)})`; ctx.lineWidth = Math.max(2, s * 0.07);
  ctx.beginPath(); ctx.moveTo(X, Y + h); ctx.lineTo(X + w, Y + h); ctx.stroke();
}

// 盾: 盤のまわりの光の枠（閉じている間は太く、開いている間は破線と残りの弧）と、右上の外の札（盾の絵と、割れる連鎖の数）
function drawShield(ctx, sh, X, Y, s, small, now, hitT) {
  const pad = s * 0.28, x = X - pad, y = Y - pad, w = s * 6 + pad * 2, h = s * 12 + pad * 2;
  ctx.save();
  const hit = Math.max(0, 1 - (now - hitT) / 0.35);
  ctx.strokeStyle = sh.open ? 'rgba(160,236,255,.45)' : `rgba(${160 + 95 * hit},236,255,${0.75 + 0.25 * hit})`;
  ctx.lineWidth = Math.max(2, s * (sh.open ? 0.07 : 0.16 + 0.16 * hit));
  if (sh.open) ctx.setLineDash([s * 0.35, s * 0.35]);
  roundRect(ctx, x, y, w, h, s * 0.55); ctx.stroke();
  ctx.setLineDash([]);
  const r = Math.max(small ? 9 : 14, s * (small ? 0.5 : 0.42)), bx = X + s * 6 - r * 0.6, by = Y - (small ? r * 2.6 : s * 1.28);
  ctx.beginPath(); ctx.moveTo(bx, by - r); ctx.lineTo(bx + r * 0.86, by - r * 0.62); ctx.quadraticCurveTo(bx + r * 0.86, by + r * 0.5, bx, by + r); ctx.quadraticCurveTo(bx - r * 0.86, by + r * 0.5, bx - r * 0.86, by - r * 0.62); ctx.closePath();
  ctx.fillStyle = sh.open ? 'rgba(40,52,78,.9)' : '#2c9fc4'; ctx.fill(); ctx.strokeStyle = '#d8faff'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `900 ${Math.round(r * 1.05)}px "M PLUS Rounded 1c",sans-serif`;
  ctx.fillText(sh.open ? Math.ceil(sh.left) : sh.chain, bx, by + r * 0.04);
  ctx.restore();
}

// 灰の子（共闘）: 盤のあいだに立ち、下に体力と鐘。スマホでは上に体力の帯
function bossPlace(layout, W) {
  if (layout.mobile) return { x: W / 2, y: layout.boards[0].Y + layout.boards[0].s * 2, w: 0 };
  const a = layout.boards[0], b = layout.boards[1], left = a.X + a.s * 6, w = b.X - left;
  return { x: left + w / 2, y: a.Y + a.s * 4.6, w };
}
function drawBoss(ctx, layout, match, now, W, img, hitT) {
  const B = match.boss, at = bossPlace(layout, W), s = layout.boards[0].s, frac = Math.max(0, B.hp / B.max);
  const hit = Math.max(0, 1 - (now - hitT) / 0.3);
  let bx, by, bw, bh;
  if (layout.mobile) { bx = 64; by = 60; bw = W - 64 - 16; bh = 12; }
  else {
    const size = Math.min(at.w * 1.28, s * 5.4);
    if (img) {
      const h = size, w = img.width * h / img.height;
      ctx.save(); ctx.globalAlpha = 0.95; ctx.translate(at.x + (CALM ? 0 : Math.sin(now * 60) * s * 0.08 * hit), at.y + Math.sin(now * 1.6) * s * 0.1);
      ctx.drawImage(img, -w / 2, -h * 0.42, w, h); ctx.restore();
    }
    bw = Math.max(60, at.w - s * 0.9); bx = at.x - bw / 2; by = at.y + size * 0.62; bh = Math.max(10, s * 0.3);
  }
  ctx.fillStyle = 'rgba(8,8,20,.85)'; roundRect(ctx, bx - 2, by - 2, bw + 4, bh + 4, bh / 2 + 2); ctx.fill();
  ctx.fillStyle = hit > 0 ? '#ffffff' : '#a9aec2'; roundRect(ctx, bx, by, Math.max(bh, bw * frac), bh, bh / 2); ctx.fill();
  if (layout.mobile && img) { ctx.save(); ctx.beginPath(); ctx.arc(38, by + 6, 18, 0, 6.28); ctx.fillStyle = '#23222f'; ctx.fill(); ctx.clip(); const h = 92, w = img.width * h / img.height; ctx.drawImage(img, 38 - w / 2, by + 6 - 27, w, h); ctx.restore(); }
  // 鐘: 鳴っている間は揺れて光る。鳴るまでは残りの輪
  const r = layout.mobile ? 13 : Math.max(16, s * 0.62), gx = layout.mobile ? W - 34 : at.x, gy = layout.mobile ? by + bh + 22 : by + bh + r * 1.7;
  ctx.save(); ctx.translate(gx, gy);
  if (B.bell) { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 3); g.addColorStop(0, 'rgba(255,226,140,.65)'); g.addColorStop(1, 'rgba(255,226,140,0)'); ctx.fillStyle = g; ctx.fillRect(-r * 3, -r * 3, r * 6, r * 6); if (!CALM) ctx.rotate(Math.sin(now * 16) * 0.28); }
  ctx.fillStyle = B.bell ? '#ffd769' : '#7f7a94'; ctx.strokeStyle = '#2b2233'; ctx.lineWidth = Math.max(1.5, r * 0.1);
  ctx.beginPath(); ctx.moveTo(-r * 0.85, r * 0.5); ctx.quadraticCurveTo(-r * 0.6, r * 0.3, -r * 0.58, -r * 0.2); ctx.quadraticCurveTo(-r * 0.5, -r * 0.95, 0, -r * 0.95); ctx.quadraticCurveTo(r * 0.5, -r * 0.95, r * 0.58, -r * 0.2); ctx.quadraticCurveTo(r * 0.6, r * 0.3, r * 0.85, r * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, r * 0.64, r * 0.2, 0, 6.28); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = B.bell ? '#fff0b8' : 'rgba(255,240,184,.55)'; ctx.lineWidth = Math.max(2, r * 0.14); ctx.beginPath();
  ctx.arc(gx, gy, r * 1.42, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (B.bell ? B.bellLeft / 5 : 1 - B.bellIn / 14)); ctx.stroke();
}

const TIERS_T = [720, 360, 180, 30, 6, 1];

// つなぐ派の予告アイコン1つ（中心 cx, cy、大きさ r）
function drawPendingIcon(ctx, v, cx, cy, r) {
  ctx.save();
  if (v === 1 || v === 6) {
    const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r);
    g.addColorStop(0, '#eceef6'); g.addColorStop(1, '#7c8094');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    if (v === 6) {
      ctx.strokeStyle = 'rgba(40,42,60,.7)'; ctx.lineWidth = Math.max(1.2, r * 0.12);
      ctx.beginPath(); ctx.moveTo(cx - r * 0.42, cy - r * 0.1); ctx.lineTo(cx - r * 0.12, cy - r * 0.1);
      ctx.moveTo(cx + r * 0.12, cy - r * 0.1); ctx.lineTo(cx + r * 0.42, cy - r * 0.1); ctx.stroke();
    }
  } else if (v === 30) {
    // 岩: でこぼこの多角形
    ctx.fillStyle = '#8a7a6c'; ctx.strokeStyle = '#4a3f36'; ctx.lineWidth = Math.max(1.2, r * 0.1);
    ctx.beginPath();
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, rr = r * (k % 2 ? 0.86 : 1); ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.92); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.ellipse(cx - r * 0.3, cy - r * 0.35, r * 0.3, r * 0.16, -0.4, 0, Math.PI * 2); ctx.fill();
  } else if (v === 180) {
    star5(ctx, cx, cy, r * 1.05, '#ffd84a', -Math.PI / 2);
  } else if (v === 360) {
    ctx.fillStyle = '#fff1a8';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.arc(cx + r * 0.45, cy - r * 0.2, r * 0.85, 0, Math.PI * 2, true); ctx.fill('evenodd');
  } else {
    // 冠
    ctx.fillStyle = '#ffc93c'; ctx.strokeStyle = '#a3740a'; ctx.lineWidth = Math.max(1.2, r * 0.1);
    ctx.beginPath(); ctx.moveTo(cx - r, cy + r * 0.6); ctx.lineTo(cx - r, cy - r * 0.5); ctx.lineTo(cx - r * 0.5, cy); ctx.lineTo(cx, cy - r * 0.8);
    ctx.lineTo(cx + r * 0.5, cy); ctx.lineTo(cx + r, cy - r * 0.5); ctx.lineTo(cx + r, cy + r * 0.6); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

// 予告の目安アイコン（受ける側の単位）。つなぐ派は 720/360/180/30/6/1、ならべる派は 30/6/1 マス
// ready: 待ちが明けて、次の機会に降る（つなぐ派はアイコンが跳ねて知らせる）
// bump: 増えた直後のはずみ（0→1）。wait: 降ってくるまでの進み（0→1、1で次の機会に降る）
function drawPending(ctx, units, X, Y, s, w, kind, ready = false, now = 0, bump = 0, wait = -1, small = false) {
  let n = Math.floor(units + 1e-9);
  if (n <= 0) return;
  const total = n;
  const k = bump > 0 && !CALM ? 1 + 0.35 * Math.sin(bump * Math.PI) : 1;
  ctx.save();
  if (k !== 1) { ctx.translate(X, Y); ctx.scale(k, k); ctx.translate(-X, -Y); }
  const endX = drawPendingIcons(ctx, n, X, Y, s, w, kind, ready, now);
  ctx.restore();
  if (small) return;
  // 個数（つなぐ派はつぶの数、ならべる派はマスの数）
  ctx.save();
  ctx.font = `900 ${Math.round(Math.max(11, s * 0.34))}px "M PLUS Rounded 1c",sans-serif`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const label = kind === 'tsunagu' ? `×${total}` : tr('render.cells', { n: total });
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,8,26,.9)'; ctx.strokeText(label, endX + s * 0.08, Y + 1);
  ctx.fillStyle = ready ? '#ff8a8a' : '#e9ecff'; ctx.fillText(label, endX + s * 0.08, Y + 1);
  const lw = ctx.measureText(label).width;
  ctx.restore();
  // 降ってくるまでのゲージ（個数の右隣、同じ行。下は天井のゲージと重なるので使わない）
  if (wait >= 0) {
    const gx = endX + s * 0.16 + lw, gw = s * 1.1, gh = Math.max(4, s * 0.14), gy = Y - gh / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(8,10,24,.8)'; roundRect(ctx, gx, gy, gw, gh, gh / 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1; ctx.stroke();
    const a = ready && !CALM ? 0.65 + 0.35 * Math.sin(now * 16) : 1;
    ctx.fillStyle = ready ? `rgba(255,90,90,${a})` : '#fff3a8';
    roundRect(ctx, gx, gy, Math.max(gh, gw * Math.min(1, wait)), gh, gh / 2); ctx.fill();
    ctx.restore();
  }
}

// 予告のアイコンを並べる。返り値は並べ終わった右端
function drawPendingIcons(ctx, n, X, Y, s, w, kind, ready, now) {
  const icons = [];
  const tiers = kind === 'tsunagu' ? TIERS_T : [30, 6, 1];
  for (const v of tiers) while (n >= v && icons.length < 6) { icons.push(v); n -= v; }
  if (kind === 'tsunagu') {
    let x = X;
    for (const v of icons) {
      const r = v === 1 ? s * 0.2 : v === 6 ? s * 0.32 : s * 0.38;
      const bob = ready && !CALM ? -Math.abs(Math.sin(now * 9 + x * 0.05)) * s * 0.12 : 0;
      drawPendingIcon(ctx, v, x + r, Y + bob, r);
      x += r * 2 + s * 0.1;
      if (x > X + w) break;
    }
    return x;
  }
  let x = X;
  for (const v of icons) {
    const r = v === 30 ? s * 0.42 : v === 6 ? s * 0.34 : s * 0.2;
    ctx.fillStyle = v === 30 ? '#ff6b6b' : v === 6 ? '#c9cde0' : '#9298b0';
    roundRect(ctx, x, Y - r, r * 2, r * 2, r * 0.35); ctx.fill();
    if (v >= 6) { ctx.fillStyle = '#1b1e2b'; ctx.font = `700 ${Math.round(r * 0.9)}px "JetBrains Mono",monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(v), x + r, Y + 1); }
    x += r * 2 + s * 0.08;
    if (x > X + w) break;
  }
  return x;
}

// 天井の猶予と停止時間: 枠のすぐ上にゲージ、盤の上部に暗い札で残り秒数
function drawCeiling(ctx, b, X, Y, s, small, now) {
  const w = s * 6 + 12, h = Math.max(4, Math.round(s * (small ? 0.16 : 0.13)));
  const gy = Y - 6 - h - 3;
  const bar = (frac, color, label) => {
    ctx.fillStyle = 'rgba(8,10,24,.85)';
    roundRect(ctx, X - 6, gy, w, h, h / 2); ctx.fill();
    ctx.fillStyle = color;
    roundRect(ctx, X - 6, gy, Math.max(h, w * Math.max(0, Math.min(1, frac))), h, h / 2); ctx.fill();
    if (small) return;
    const fs = Math.round(Math.max(12, s * 0.36));
    ctx.font = `900 ${fs}px "M PLUS Rounded 1c",sans-serif`;
    const tw = ctx.measureText(label).width + fs * 1.2, th = fs * 1.55;
    const tx = X + s * 3 - tw / 2, ty = Y + s * 0.2;
    ctx.fillStyle = 'rgba(10,8,26,.88)';
    roundRect(ctx, tx, ty, tw, th, th / 2); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, X + s * 3, ty + th / 2 + 1);
  };
  if (b.stop > 0) bar(Math.min(1, b.stop / 180), '#7fdcff', tr('render.stop', { s: (b.stop / 60).toFixed(1) }));
  else if (b.grace < b.graceMax) {
    const a = CALM ? 1 : 0.7 + 0.3 * Math.sin(now * 14);
    bar(b.grace / b.graceMax, `rgba(255,90,90,${a})`, tr('render.grace', { s: (b.grace / 60).toFixed(1) }));
  }
}

// 盤の配置の切り替えを動きでつなぐ（遊び方で盤が 1 枚から 2 枚に変わるところ）
// k: 0〜1（ゆるめたあとの進み）。自分の盤は from の場所から to の場所へ動き、増えた相手の盤は to の場所で入ってくる（enter: 0→1）
export const easeInOut = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const mix = (a, b, k) => a + (b - a) * k;
// ---- 試合の演出（28b）: 盤の後ろの段階の色・決め技の光・決着 ----
// 心拍（どくん・どくん）: 0〜1。hz は 1 秒の拍の数
export function heartbeat(t, hz) {
  const ph = (t * hz) % 1, g = (c, w) => Math.exp(-(((ph - c) / w) ** 2));
  return Math.max(g(0.04, 0.055), 0.7 * g(0.24, 0.06));
}
const easeOutBack = u => { const c = 1.6; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; };
// 盤の後ろ（マスより奥）: 派の色へ寄せる・段階 5 から脈・段階 6 で斜めの光が流れる
function drawTierBg(ctx, X, Y, s, jb, accent) {
  ctx.save();
  // 下から湧き上がる色（べた塗りにしない）: 下は濃く、上へ行くほど薄く
  ctx.globalAlpha = Math.min(0.75, jb.sat * 1.1 * (1 + 0.35 * jb.pulse));
  const gr = ctx.createLinearGradient(0, Y + s * 12, 0, Y);
  gr.addColorStop(0, accent); gr.addColorStop(0.55, accent + '55'); gr.addColorStop(1, accent + '00');
  ctx.fillStyle = gr; ctx.fillRect(X, Y, s * 6, s * 12);
  if (jb.sweep) {
    const x = X - s * 4 + jb.sweep * s * 14;
    const g = ctx.createLinearGradient(x, Y, x + s * 3, Y + s * 1.6);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,246,210,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = 0.55; ctx.fillStyle = g; ctx.fillRect(X, Y, s * 6, s * 12);
  }
  ctx.restore();
}
// 決め技の光（マスより奥）: 溜めで下から光が集まり、爆発で盤いっぱいに広がり、余韻で消える
function drawFinisherBg(ctx, X, Y, s, fn, accent) {
  const cx = X + s * 3, cy = Y + s * 8;
  let a = 0, r = s * 3;
  if (fn.phase === 'charge') { a = 0.35 * fn.k; r = s * (5 - 2.5 * fn.k); }
  else if (fn.phase === 'burst') { a = 0.85 - 0.2 * fn.k; r = s * (3 + 8 * fn.k); }
  else { a = 0.65 * (1 - fn.k); r = s * 11; }
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, 'rgba(255,250,225,1)'); g.addColorStop(0.35, accent); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(X, Y, s * 6, s * 12); ctx.restore();
}
// 決め技の枠（マスより手前・枠の中だけ）: 溜めで枠が明るくなり、爆発で光の輪が盤の中を広がる
function drawFinisherFrame(ctx, X, Y, s, fn, accent, CALM) {
  ctx.save();
  const k = fn.phase === 'charge' ? fn.k : fn.phase === 'burst' ? 1 : 1 - fn.k;
  ctx.strokeStyle = accent; ctx.lineWidth = Math.max(3, s * (0.1 + 0.12 * k));
  if (!CALM) { ctx.shadowColor = accent; ctx.shadowBlur = s * 0.9 * k; }
  roundRect(ctx, X - 6, Y - 6, s * 6 + 12, s * 12 + 12, 12); ctx.stroke();
  if (fn.phase === 'burst' || (fn.phase === 'after' && fn.k < 0.5)) {
    const u = fn.phase === 'burst' ? fn.k * 0.5 : 0.5 + fn.k;
    ctx.beginPath(); ctx.rect(X, Y, s * 6, s * 12); ctx.clip();
    ctx.shadowBlur = 0; ctx.globalAlpha = Math.max(0, 1 - u);
    ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = Math.max(2, s * 0.25 * (1 - u));
    ctx.beginPath(); ctx.arc(X + s * 3, Y + s * 8, s * (1 + 9 * u), 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

export function tweenLayout(from, to, k) {
  const a = from.boards[0], b = to.boards[0];
  return {
    ...to,
    boards: [{ X: mix(a.X, b.X, k), Y: mix(a.Y, b.Y, k), s: mix(a.s, b.s, k) }, ...to.boards.slice(1)],
    hud: { x: mix(from.hud.x, to.hud.x, k), y: mix(from.hud.y, to.hud.y, k) },
    enter: from.n < to.n ? k : 1,
  };
}

export function createRenderer(canvas, { phys = null, charas = null, juice = null } = {}) {
  const ctx = canvas.getContext('2d');
  const fx = []; // {kind, p, text, x, y, t0, dur, ...}
  let shake = [0, 0];
  let layout = null;
  // 試合ごとの見た目だけの記録: つなぐ派の点数と式、負けた時刻（盤が崩れ落ちる）
  let scoreMatch = null, scoreResets = undefined, scores = [], deadAt = [0, 0];
  let shieldHitT = -9, bossHitT = -9, bossExpr = 'normal', bossExprT = -9;
  let trays = [{ units: 0, bumpT: -9, x: 0, y: 0, shownU: 0, holdU: 0, holdUntil: 0, hitT: -9 }, { units: 0, bumpT: -9, x: 0, y: 0, shownU: 0, holdU: 0, holdUntil: 0, hitT: -9 }];
  // 予告が減ったときに飛ぶかけら（画面の座標）
  const chips = [];
  function shatter(x, y, s, n, kind) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, sp = (0.6 + Math.random()) * s * 0.06;
      chips.push({ x: x + (Math.random() - 0.5) * s, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - s * 0.05, r: s * (0.06 + Math.random() * 0.06), age: 0, life: 26 + Math.random() * 12, round: kind === 'tsunagu' });
    }
  }
  function scoreOf(p, match) {
    if (scoreMatch !== match || scoreResets !== match.resets) {
      scoreMatch = match; scoreResets = match.resets;
      scores = [{ total: 0, formula: '', formulaT: 0 }, { total: 0, formula: '', formulaT: 0 }]; deadAt = [0, 0];
      trays = [{ units: 0, bumpT: -9, x: 0, y: 0, shownU: 0, holdU: 0, holdUntil: 0, hitT: -9 }, { units: 0, bumpT: -9, x: 0, y: 0, shownU: 0, holdU: 0, holdUntil: 0, hitT: -9 }];
    }
    return scores[p];
  }

  // reserve: 盤の上に空ける高さ（スマホのチュートリアルの説明など）
  function computeLayout(W, H, mobile, n = 2, reserve = 0, under = 0) {
    if (mobile) {
      const ctrlH = 100;
      const miniW = Math.floor(W * 0.24);
      const s = Math.max(6, Math.floor(Math.min((W - 26 - miniW) / 6, (H - 56 - reserve - ctrlH - 20) / 14)));
      const bw = s * 6;
      const X0 = 10;
      const Y0 = 56 + reserve + Math.round(s * 1.95);
      // 相手の小さい盤は、自分の盤より大きくしない（縦の短い画面で幅だけで決めると逆転する）
      const ms = Math.max(6, Math.min(Math.floor((W - X0 - bw - 22) / 6), Math.floor(s * 0.7)));
      return {
        mobile: true, boards: [
          { X: X0, Y: Y0, s },
          { X: X0 + bw + 14, Y: Y0 + 6, s: ms },
        ], hud: { x: X0 + bw + 14, y: n === 1 ? 370 : Y0 + ms * 12 + 16 }, // 練習（1人）は右の列の上にツールバーがあるので、その下から
        n,
      };
    }
    const bottomReserve = Math.max(n === 1 ? 64 : 0, under); // 練習のボタン列・盤の下の操作の絵の分
    const s = Math.max(6, Math.floor(Math.min((H - 56 - 100 - bottomReserve - reserve) / 13.4, (W - 40) / 17.5)));
    const bw = s * 6, gap = s * 4.2;
    // 練習（1人）: 盤を中央より少し右に置き、左に立ち絵、右に時計
    const X0 = n === 1 ? Math.round(W / 2 - bw / 2 + s * 1.5) : Math.round((W - (bw * 2 + gap)) / 2);
    const Y0 = Math.round(56 + reserve + (H - 56 - reserve - bottomReserve - s * 12) / 2 + s * 0.7);
    return { mobile: false, n, boards: [{ X: X0, Y: Y0, s }, { X: X0 + bw + gap, Y: Y0, s }], hud: { x: n === 1 ? X0 + bw + s * 2.2 : W / 2, y: Y0 } };
  }

  // 次の描画から dur 秒かけて、いまの配置から新しい配置へ動かす。slide=false（動きを減らす設定）は相手の盤を淡く出すだけ
  let tween = null;
  function slideIn(now, dur, slide = true) { if (layout) tween = { from: layout, t0: now, dur, slide }; }

  function boardCenter(p) {
    const L = layout.boards[p];
    return { x: L.X + L.s * 3, y: L.Y + L.s * 6 };
  }

  function onEvents(events, match, now) {
    for (const e of events) {
      const L = layout && layout.boards[e.p];
      if (!L) continue;
      if (e.type === 'attack' && e.blocked) { shieldHitT = now; const R = layout.boards[1 - e.p]; fx.push({ kind: 'clash', x: R.X + R.s * 3, y: R.Y - R.s * 0.3, r: R.s * 1.6, t0: now + 0.3, dur: 0.4 }); }
      if (e.type === 'shieldBreak') {
        shieldHitT = now;
        for (let k = 0; k < 5; k++) fx.push({ kind: 'clash', x: L.X + L.s * (0.6 + k * 1.2), y: L.Y + L.s * (k % 2 ? 0.2 : -0.4), r: L.s * 1.5, t0: now + 0.25 + k * 0.05, dur: 0.5 });
      }
      if (e.type === 'bossHit') { bossHitT = now + 0.4; bossExpr = 'ouch'; bossExprT = now + 0.4; }
      if (e.type === 'bossAttack' && e.p === 0) { bossExpr = 'attack'; bossExprT = now; }
      if (e.type === 'pop' && match.players[e.p].kind === 'tsunagu' && e.bonus) {
        // 点数の式（消した数×10 × ボーナス）と、点数の合計
        const sc = scoreOf(e.p, match);
        sc.total += e.n * 10 * e.bonus;
        sc.formula = `${e.n * 10} × ${e.bonus}`; sc.formulaT = now;
      }
      if (e.type === 'pop' && e.chain >= 2) {
        // 前の連鎖の文字は消して、新しい数だけを見せる（重なって読めなくなるのを防ぐ）。消えた場所の真ん中に出す
        for (let k = fx.length - 1; k >= 0; k--) if (fx[k].chainOf === e.p) fx.splice(k, 1);
        const pl = match.players[e.p];
        let cx = 3, cy = 4;
        if (e.cells && e.cells.length) {
          const pts = pl.kind === 'tsunagu' ? e.cells.map(([x, y]) => [x + 0.5, y - 0.5])
            : e.cells.map(i => [(i % NC) + 0.5, Math.floor(i / NC) - TOP + 0.5 - pl.board.rise]);
          cx = pts.reduce((a, q) => a + q[0], 0) / pts.length;
          cy = Math.min(...pts.map(q => q[1])) - 0.6;
        }
        const tierN = chainTier(pl.kind, e.chain), tf = tierFx(tierN);
        const text = tr('render.chain', { n: e.chain }), size = L.s * 0.82 * tf.textScale;
        const half = Math.min(3, text.length * size * 0.98 / L.s / 2); // 文字の幅の半分（マス）。盤からはみ出さない
        cx = Math.max(half, Math.min(6 - half, cx)); cy = Math.max(0.8, Math.min(11, cy));
        fx.push({ chainOf: e.p, kind: 'text', text, x: L.X + L.s * cx, y: L.Y + L.s * cy, t0: now, dur: 0.85, size: Math.min(size, L.s * 6.2 / text.length), color: tf.color, gold: !!tf.gold, tier: tierN, tilt: (e.chain % 2 ? 1 : -1) * 0.07, rise: L.s * 0.4, edge: FACTION[pl.kind].accent });
      }
      if (e.type === 'dead') deadAt[e.p] = now;
      // 物語の手助け: 上半分がはじけた所に、大きな光の輪（文字は出さない）
      if (e.type === 'rescue') {
        fx.push({ kind: 'clash', x: L.X + L.s * 3, y: L.Y + L.s * 3, t0: now, dur: 0.7, r: L.s * 3.4 });
        if (!CALM) shake = [now, 0.3];
      }
      if (e.type === 'pop' && e.n >= 4 && match.players[e.p].kind === 'naraberu') {
        // 同時消し: 文字は出さず、消えた所へ光が集まる（2026-11-28。説明の文字は足さない）
        fx.push({ kind: 'gather', x: L.X + L.s * 3, y: L.Y + L.s * 5.2, t0: now, dur: 0.32, r: L.s * (1.2 + Math.min(1.6, e.n * 0.18)), n: Math.min(14, 4 + e.n), color: '#bdf6ff' });
      }
      const offset = e.type === 'attack' ? (e.offset ?? e.D - (e.sent ?? e.D)) : 0;
      let delay = 0;
      if (e.type === 'attack' && offset > 0.05) {
        // 相殺: 自分の予告の列へ飛んでぶつかる → 当たった瞬間に予告が砕けて減る（文字は出さない）
        const kind = match.players[e.p].kind, conv = kind === 'tsunagu' ? match.cfg.convT : match.cfg.convN;
        const tr = trays[e.p] || { x: L.X + L.s, y: L.Y - L.s * 0.6 };
        const tx = tr.x || L.X + L.s, ty = tr.y || L.Y - L.s * 0.6;
        fx.push({ kind: 'orb', x0: L.X + L.s * 3, y0: L.Y + L.s * 4, x1: tx, y1: ty, t0: now, dur: 0.3, r: Math.min(L.s * 0.8, L.s * (0.25 + offset / 40)), offset: true, arc: 30 });
        fx.push({ kind: 'clash', x: tx, y: ty, t0: now + 0.3, dur: 0.45, r: L.s * 1.2 });
        // 玉が届くまで予告の見た目を減らさない（届いた瞬間に砕ける）
        if (trays[e.p] && now >= trays[e.p].holdUntil) trays[e.p].holdU = trays[e.p].shownU;
        if (trays[e.p]) { trays[e.p].holdUntil = now + 0.3; trays[e.p].hitT = now + 0.3; }
        delay = 0.25;
      }
      if (e.type === 'attack' && (e.sent ?? e.D) > 0.2) {
        if (match.players.length < 2) continue; // 練習: 相手がいないので攻撃の弾は飛ばさない
        const a = boardCenter(e.p), b = boardCenter(1 - e.p), sent = e.sent ?? e.D;
        const boss = match.coop ? bossPlace(layout, canvas.clientWidth) : null;
        // 盤の上の通り道を弧で飛ぶ（盤のマスの上は通らない）。大きい攻撃ほど玉が大きく・少し重く、段階 4 から 2〜3 個が回り合う
        const R = layout.boards[1 - e.p], kindA = match.players[e.p].kind, tierA = chainTier(kindA, e.chain || 1);
        const x1 = boss ? boss.x : b.x, y1 = boss ? boss.y : R.Y - R.s * 0.6, top = Math.min(L.Y, R.Y) - L.s * 1.7;
        const dur = 0.38 + Math.min(0.14, sent / 180);
        fx.push({ kind: 'orb', x0: a.x, y0: L.Y - L.s * 0.3, cx: (a.x + x1) / 2, cy: top - L.s * 1.1, x1, y1, t0: now + delay, dur, r: Math.min(L.s * 1.3, L.s * (0.3 + Math.log2(1 + sent / 6) * 0.2)), offset: false, n: tierA >= 5 ? 3 : tierA >= 4 ? 2 : 1, col: kindA === 'tsunagu' ? ['rgba(255,245,200,1)', 'rgba(255,150,60,.6)'] : ['rgba(220,255,255,1)', 'rgba(77,208,225,.6)'] });
        if (!CALM) fx.push({ kind: 'clash', x: x1, y: y1, t0: now + delay + dur, dur: 0.35, r: R.s * (0.9 + Math.min(1.2, sent / 30)) });
      }
      if (e.type === 'garbage') {
        const big = (e.n || (e.w * e.h)) >= 12;
        if (big && !CALM && !juice) shake = [now, 0.25];
      }
      // 連鎖が終わった: 最後の数字を破片に割って落とす
      if (e.type === 'chainEnd') {
        for (let k = fx.length - 1; k >= 0; k--) {
          const q = fx[k];
          if (q.chainOf !== e.p || q.kind !== 'text') continue;
          fx.splice(k, 1);
          if (CALM) continue;
          for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.3; fx.push({ kind: 'shard', x: q.x, y: q.y - (q.rise || 0) * 0.7, vx: Math.cos(a) * q.size * 1.4, vy: Math.sin(a) * q.size * 0.9 - q.size * 0.8, r: q.size * 0.16, rot: a, color: q.color, t0: now, dur: 0.45 }); }
        }
      }
    }
  }

  let blank = false;
  function draw(match, labels, now, opts = {}) {
    const dpr = PX = opts.scale || window.devicePixelRatio || 1;
    const W = canvas.clientWidth, H = canvas.clientHeight;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (match || !blank) ctx.clearRect(0, 0, W, H);   // 試合が無い間は、消し直しもしない（上に出ている画面のぼかしを毎コマ作り直さない）
    blank = !match;
    const target = computeLayout(W, H, opts.mobile, match ? match.players.length : 2, opts.topReserve || 0, opts.bottomReserve || 0);
    if (tween && (!match || now - tween.t0 >= tween.dur || tween.from.mobile !== target.mobile)) tween = null;
    layout = tween ? tweenLayout(tween.from, target, easeInOut(Math.max(0, (now - tween.t0) / tween.dur))) : target;
    SPR.direct = !!tween;   // 盤の大きさが動いている間は、絵を作り置かずにその場に描く
    const enter = layout.enter ?? 1;
    // 入ってくる相手の盤: 右から寄りながら濃くなる
    const enterDx = tween && tween.slide ? (1 - enter) * Math.max(0, W - layout.boards[1].X) * 0.55 : 0;
    if (!match) return;
    let sx = 0, sy = 0;
    if (shake[1] > 0 && now - shake[0] < shake[1]) { const k = (1 - (now - shake[0]) / shake[1]) * 6; sx = (Math.random() - 0.5) * k; sy = (Math.random() - 0.5) * k; }
    ctx.save(); ctx.translate(sx, sy);

    match.players.forEach((pl, p) => {
      const { X, Y, s } = layout.boards[p];
      const f = FACTION[pl.kind];
      const small = layout.mobile && p === 1;
      const entering = p === 1 && enter < 1;
      if (entering) { ctx.save(); ctx.globalAlpha = enter; ctx.translate(enterDx, 0); }
      const ko = juice && juice.koActive ? juice.ko(now) : null;
      const koOn = !!ko && ko.phase !== 'done';
      const koLose = koOn && (ko.loser === p || ko.loser === -1), koWin = koOn && ko.winner === p;
      const jfin = juice && !koOn ? juice.fin(p, now) : null;
      ctx.save();
      if (juice) {
        const sh = juice.shake(p, now), stopK = CALM ? 0 : juice.stop(p, now);
        const ccx = X + s * 3, ccy = Y + s * 6;
        const zoom = koLose && ko.phase === 'slow' && !CALM ? 1 + 0.06 * easeOutBack(Math.min(1, ko.k * 1.4)) : koLose ? 1.06 : 1;
        ctx.translate(ccx + sh.x + Math.sin(now * 130) * stopK * s * 0.06, ccy + sh.y);
        ctx.rotate(sh.rot); ctx.scale(zoom, zoom);
        ctx.translate(-ccx, -ccy);
      }
      // 枠
      ctx.fillStyle = `rgba(8,10,24,${opts.shadeAlpha ?? 0.72})`;
      roundRect(ctx, X - 6, Y - 6, s * 6 + 12, s * 12 + 12, 12); ctx.fill();
      let danger = false;
      if (pl.kind === 'naraberu') danger = pl.board.grace < pl.board.graceMax;
      else danger = pl.board.grid[3 + (match.cfg.lowRows || 0)][2] !== 0;
      // 危ない枠: 心拍の形で光る。ならべる派は猶予が減るほど速く、最後の 3 割で脈を止める（止まることで最後だと伝わる）
      let beatK = 0;
      if (danger && !CALM) {
        const left = pl.kind === 'naraberu' ? pl.board.grace / pl.board.graceMax : 1;
        beatK = pl.kind === 'naraberu' && left < 0.3 ? 1 : heartbeat(now, pl.kind === 'naraberu' ? 1 + 0.6 * (1 - left) : 1.1);
      }
      ctx.strokeStyle = danger ? `rgba(255,70,70,${CALM ? 0.9 : 0.45 + 0.55 * beatK})` : f.accent;
      ctx.lineWidth = small ? 2 : 3;
      roundRect(ctx, X - 6, Y - 6, s * 6 + 12, s * 12 + 12, 12); ctx.stroke();
      ctx.save();
      ctx.beginPath(); ctx.rect(X, Y, s * 6, s * 12); ctx.clip();
      // 背景の目
      ctx.fillStyle = 'rgba(255,255,255,.025)';
      for (let x = 0; x < 6; x += 2) ctx.fillRect(X + x * s, Y, s, s * 12);
      if (juice && !CALM) { const jb = juice.bg(p, now); if (jb.sat > 0) drawTierBg(ctx, X, Y, s, jb, f.accent); }
      if (jfin && !CALM) drawFinisherBg(ctx, X, Y, s, jfin, f.accent);
      const low = match.cfg.lowRows || 0;
      // 空の向こうの盤はさかさに見える（flip: 1 がふつう、-1 がさかさ。雲が割れるときに回る）
      const fl = p === 1 && opts.flip != null ? opts.flip : 1;
      if (fl !== 1) { ctx.translate(0, Y + s * 6); ctx.scale(1, Math.abs(fl) < 0.02 ? 0.02 : fl); ctx.translate(0, -(Y + s * 6)); }
      const ik = opts.intro && !opts.intro.done ? opts.intro : null, ikey = ik && ik.cards[ik.idx] ? ik.cards[ik.idx].key : null;
      const ie = ik ? 1 - (1 - Math.min(1, ik.k * 1.5)) ** 3 : 1;
      if (low) { if (ikey === 'low') { ctx.save(); ctx.translate(0, -(1 - ie) * (low + 1) * s); drawLowSky(ctx, X, Y, s, low, now); ctx.restore(); } else drawLowSky(ctx, X, Y, s, low, now); }
      if (ikey === 'fill') ctx.translate(0, (1 - ie) * s * 5);
      const bsh = phys ? phys.shake(p) : 0;
      if (bsh && !CALM) ctx.translate(Math.sin(now * 90) * bsh * 0.4, Math.cos(now * 70) * bsh * 0.3);
      scoreOf(p, match);
      if (pl.kind === 'tsunagu') {
        const dt = pl.board.isDead() && deadAt[p] ? now - deadAt[p] : 0;
        const drawT = () => drawTsunagu(ctx, pl.board, X, Y, s, now, p, phys, Math.round(match.cfg.tsunaguPopSec * 60), !!(opts.ghost && opts.ghost.includes(p)), p === 0 ? opts.aimCol ?? null : null, low, !!opts.noGhost && !!(opts.ghost && opts.ghost.includes(p)));
        if (koLose && ko.phase === 'collapse' && !CALM) {
          for (let c = 0; c < 6; c++) {
            const d = Math.max(0, ko.u - c * 0.035);
            ctx.save(); ctx.beginPath(); ctx.rect(X + c * s, Y - s * 2, s, s * 16); ctx.clip();
            ctx.translate(0, Math.min(s * 14, d * d * s * 34)); drawT(); ctx.restore();
          }
        } else {
          if (dt > 0.35 && !CALM && !koOn) ctx.translate(0, Math.min(s * 14, (dt - 0.35) ** 2 * s * 26));
          drawT();
        }
      }
      else {
        // ならべる派の負け: 上の段から 40ms ずつ灰になり、そのあと落ちる
        const fall = koLose && ko.phase === 'collapse' && !CALM && ko.u > 0.5 ? (ko.u - 0.5) ** 2 * s * 34 : 0;
        if (fall) ctx.translate(0, Math.min(s * 14, fall));
        drawNaraberu(ctx, pl.board, X, Y, s, now, p, phys, match.cfg);
        if (koLose && ko.phase === 'collapse') {
          const rows = Math.min(12, Math.floor(ko.u / 0.04) + 1);
          ctx.fillStyle = 'rgba(96,98,116,.82)'; ctx.fillRect(X, Y, s * 6, s * rows);
        }
      }
      // 決着: 負けた盤の中を赤く
      if (koLose) { ctx.fillStyle = `rgba(200,30,50,${(ko.phase === 'slow' ? ko.k : 1) * 0.32})`; ctx.fillRect(X, Y - s * 2, s * 6, s * 16); }
      ctx.restore();
      if (pl.kind === 'naraberu') drawCeiling(ctx, pl.board, X, Y, s, small, now);
      if (opts.gapLight && opts.ghost && opts.ghost.includes(p) && !pl.board.isDead()) { const g = gapLeft(pl, match.cfg); if (g !== null) drawGapLight(ctx, X, Y, s, g, now); }
      if (jfin) drawFinisherFrame(ctx, X, Y, s, jfin, f.accent, CALM);
      if (koWin) { ctx.save(); ctx.strokeStyle = f.accent; ctx.lineWidth = Math.max(4, s * 0.18); if (!CALM) { ctx.shadowColor = f.accent; ctx.shadowBlur = s * (0.6 + 0.4 * Math.sin(now * 9)); } roundRect(ctx, X - 8, Y - 8, s * 6 + 16, s * 12 + 16, 14); ctx.stroke(); ctx.restore(); }
      if (match.shield && match.shield.p === p) {
        const sk = opts.intro && !opts.intro.done && opts.intro.cards[opts.intro.idx] && opts.intro.cards[opts.intro.idx].key === 'shield' ? opts.intro.k : null;
        if (sk !== null) {
          ctx.save(); ctx.globalAlpha = Math.min(1, sk * 4); drawShield(ctx, match.shield, X, Y, s, small, now, sk > 0.55 && sk < 0.7 ? now : shieldHitT); ctx.restore();
          if (!CALM && sk > 0.25 && sk < 0.85) {
            const O = layout.boards[1 - p] || layout.boards[p], u = (sk - 0.25) / 0.6, bx = O.X + O.s * 3, by = O.Y - O.s * 0.8, tx = X + s * 3, ty = Y - s * 0.4;
            const k2 = u < 0.5 ? u * 2 : 2 - u * 2, x = bx + (tx - bx) * k2, y = by + (ty - by) * k2 - Math.sin(k2 * Math.PI) * s * 1.5;
            const g = ctx.createRadialGradient(x, y, 0, x, y, s * 0.6); g.addColorStop(0, 'rgba(255,245,200,1)'); g.addColorStop(1, 'rgba(255,150,60,0)');
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, s * 0.6, 0, Math.PI * 2); ctx.fill();
          }
        } else drawShield(ctx, match.shield, X, Y, s, small, now, shieldHitT);
      }
      // ゆっくり: 自分の盤に時計の輪が広がる／共闘: 盤のまわりに鐘の光
      if (opts.intro && !opts.intro.done && !CALM && opts.ghost && opts.ghost.includes(p)) {
        const c = opts.intro.cards[opts.intro.idx], u = opts.intro.k;
        if (c && (c.key === 'slow' || c.key === 'coop')) {
          ctx.save(); ctx.strokeStyle = c.key === 'slow' ? '#bfe9ff' : '#ffd84a'; ctx.lineWidth = Math.max(2, s * 0.1);
          for (let i = 0; i < 3; i++) { const v = (u * 1.5 - i * 0.25); if (v <= 0 || v >= 1) continue; ctx.globalAlpha = 1 - v; ctx.beginPath(); ctx.arc(X + s * 3, Y + s * 6, s * (0.5 + v * 5), 0, Math.PI * 2); ctx.stroke(); }
          ctx.restore();
        }
      }
      if (match.coop && match.boss.bell) { ctx.save(); ctx.strokeStyle = `rgba(255,220,120,${CALM ? 0.8 : 0.6 + 0.4 * Math.sin(now * 10)})`; ctx.lineWidth = Math.max(3, s * 0.16); roundRect(ctx, X - 10, Y - 10, s * 6 + 20, s * 12 + 20, 16); ctx.stroke(); ctx.restore(); }
      if (pl.board.isDead()) {
        ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(X, Y, s * 6, s * 12);
      }
      // 見出し
      if (!small) {
        ctx.fillStyle = f.accent;
        ctx.font = `800 ${Math.round(Math.max(13, s * 0.42))}px "M PLUS Rounded 1c",sans-serif`;
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.fillText(`${labels[p]}  ${f.name}`, X - 4, Y - s * 1.25);
      }
      // 予告
      const conv = pl.kind === 'tsunagu' ? match.cfg.convT : match.cfg.convN;
      const tr = trays[p];
      const target = now < tr.holdUntil ? Math.max(pl.pending.D * conv, tr.holdU) : pl.pending.D * conv;
      // 減るときは 1 つずつ砕ける（まとめて消えない。いくつ消したかが数えられる。28b-7）
      const dtT = Math.max(0, Math.min(0.1, now - (tr.lastT ?? now))); tr.lastT = now;
      const units = target >= (tr.dispU ?? 0) || CALM ? target : Math.max(target, tr.dispU - dtT * 20);
      tr.dispU = units;
      tr.shownU = units;
      const landSec = (pl.kind === 'tsunagu' ? match.cfg.tsunaguLandSec : match.cfg.naraberuLandSec) || 0;
      const wait = landSec > 0 && landSec < 100 ? Math.min(1, pl.pending.age / (landSec * 60)) : -1;
      const ready = wait >= 1 && (pl.kind === 'tsunagu' || units >= 3);
      const trayY = Y - (small ? 12 : s * 0.62);
      const whole = Math.floor(units + 1e-9);
      const hit = now - tr.hitT >= 0 && now - tr.hitT < 0.1; // 相殺の玉が当たった直後は、かけらを多めに
      if (whole > tr.units) tr.bumpT = now;
      else if (whole < tr.units && !CALM) shatter(X + s * 0.6, trayY, s, Math.min(hit ? 24 : 14, (tr.units - whole) * (hit ? 4 : 2)), pl.kind);
      tr.units = whole; tr.x = X + s * 0.8; tr.y = trayY;
      const bump = now - tr.bumpT < 0.25 ? (now - tr.bumpT) / 0.25 : 0;
      drawPending(ctx, units, X, trayY, small ? s * 1.6 : s, s * 6 - (pl.kind === 'tsunagu' && !small && layout.mobile ? s * 2.2 : 0) - s * 1.2, pl.kind, ready, now, bump, wait, small);
      // つなぐ派の次の組
      if (pl.kind === 'tsunagu' && !small && layout.mobile) {
        const ns = s * 0.5;
        pl.board.next.forEach((n, k) => {
          const nx = X + s * 6 - ns * (2.4 - k * 1.2) - 2, ny = Y - s * 1.0 - ns * 0.6;
          drawBlob(ctx, n.b, nx, ny - ns, ns);
          drawBlob(ctx, n.a, nx, ny, ns);
        });
      } else if (pl.kind === 'tsunagu' && !layout.mobile) {
        drawNextAndScore(ctx, pl.board, scores[p], X, Y, s, p === 0 || match.players.length === 1 ? 1 : -1, now);
      }
      ctx.restore();   // 揺れ・間・決着の寄り
      if (entering) ctx.restore();
    });

    // しずく・破片・星（盤の外にも飛ぶ）
    if (phys) for (const q of phys.parts) {
      const L = layout.boards[q.p], pl = match.players[q.p];
      const s = L.s, lift = pl.kind === 'naraberu' ? pl.board.rise * s : 0;
      const x = L.X + q.x * s, y0 = pl.kind === 'naraberu' ? L.Y + (q.y - TOP) * s - lift : L.Y + q.y * s;
      const y = q.p === 1 && opts.flip != null && opts.flip < 0 ? 2 * (L.Y + s * 6) - y0 : y0;
      const a = 1 - q.age / q.life;
      ctx.save(); ctx.globalAlpha = Math.max(0, a);
      if (q.kind === 'star') { star5(ctx, x, y, q.r * s * (0.6 + 0.4 * Math.sin(q.age * 0.5)), '#fffbe0', q.rot); }
      else if (q.kind === 'rubble') {
        const r = q.r * s; ctx.translate(x, y); ctx.rotate(q.rot);
        ctx.fillStyle = q.age < 4 ? '#ffffff' : '#a3a8bf';
        ctx.beginPath(); ctx.moveTo(-r, -r * 0.4); ctx.lineTo(r * 0.2, -r); ctx.lineTo(r, -r * 0.1); ctx.lineTo(r * 0.4, r); ctx.lineTo(-r * 0.7, r * 0.6); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(30,32,48,.7)'; ctx.lineWidth = 1.2; ctx.stroke();
      } else if (q.kind === 'ring') {
        const u = q.age / q.life;
        ctx.globalAlpha = Math.max(0, 0.55 * (1 - u));
        ctx.strokeStyle = '#e8ebf8'; ctx.lineWidth = Math.max(1.5, s * 0.08 * (1 - u));
        ctx.beginPath(); ctx.arc(x, y, s * q.r * (0.4 + 1.6 * u), 0, Math.PI * 2); ctx.stroke();
      }
      else if (q.kind === 'drop') {
        const r = q.r * s; ctx.fillStyle = PAL[q.c] ? PAL[q.c].fill : '#ccc';
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, Math.PI * 2); ctx.fill();
      } else {
        const r = q.r * s; ctx.translate(x, y); ctx.rotate(q.rot); ctx.fillStyle = PAL[q.c] ? PAL[q.c].fill : '#ccc';
        roundRect(ctx, -r, -r, r * 2, r * 2, r * 0.35); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1.5; ctx.stroke();
      }
      ctx.restore();
    }
    if (charas) charas.draw(ctx, layout, match, now, W, { paused: !!opts.paused, labels, enter, enterDx });

    if (match.coop && opts.bossImage) drawBoss(ctx, layout, match, now, W, opts.bossImage(now - bossExprT < 0.7 && now >= bossExprT ? bossExpr : match.boss.hp < match.boss.max * 0.35 ? 'pinch' : 'normal'), bossHitT);

    // 中央表示
    const tsec = match.frame / 60;
    const mm = Math.floor(tsec / 60), ss = Math.floor(tsec % 60);
    const fever = match.shownMul();
    ctx.textAlign = layout.mobile ? 'left' : 'center'; ctx.textBaseline = 'top';
    const hx = layout.hud.x, hy = layout.hud.y;
    ctx.fillStyle = '#e9ecff';
    ctx.font = `600 ${layout.mobile ? 15 : 26}px "JetBrains Mono",monospace`;
    ctx.fillText(`${mm}:${String(ss).padStart(2, '0')}`, hx, hy + (layout.mobile ? 0 : 10));
    if (Math.abs(fever - 1) > 1e-6) {
      ctx.fillStyle = fever > 1 ? `rgba(255,${180 - (fever - 1) * 120},80,1)` : '#9fe3ff';
      const gapW = layout.mobile || match.players.length < 2 ? 999 : layout.boards[1].X - (layout.boards[0].X + layout.boards[0].s * 6) - 16;
      const label = tr(layout.mobile ? 'render.atkShort' : fever > 1 ? 'render.atk' : 'render.warmup', { x: fever.toFixed(1) });
      let fs = layout.mobile ? 13 : 18;
      ctx.font = `800 ${fs}px "M PLUS Rounded 1c",sans-serif`;
      const tw = ctx.measureText(label).width;
      if (tw > gapW) { fs = Math.max(9, Math.floor(fs * gapW / tw)); ctx.font = `800 ${fs}px "M PLUS Rounded 1c",sans-serif`; }
      ctx.fillText(label, hx, hy + (layout.mobile ? 20 : 48));
    }

    // 演出
    for (let k = fx.length - 1; k >= 0; k--) {
      const e = fx[k];
      const u = (now - e.t0) / e.dur;
      if (u >= 1) { fx.splice(k, 1); continue; }
      if (u < 0) continue; // まだ始まっていない（相殺のあとに相手へ飛ぶ玉など）
      if (e.kind === 'glow') {
        const B = layout.boards[e.p];
        if (B) {
          ctx.save();
          ctx.globalAlpha = (CALM ? 0.8 : 0.55 + 0.45 * Math.sin(now * 14)) * (1 - u * u);
          ctx.strokeStyle = '#f6d7ff'; ctx.lineWidth = Math.max(4, B.s * 0.22);
          ctx.shadowColor = '#d7b3ff'; ctx.shadowBlur = B.s * 1.2;
          const pad = B.s * 0.16;
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(B.X - pad, B.Y - pad, B.s * 6 + pad * 2, B.s * 12 + pad * 2, B.s * 0.4); else ctx.rect(B.X - pad, B.Y - pad, B.s * 6 + pad * 2, B.s * 12 + pad * 2);
          ctx.stroke();
          ctx.restore();
        }
        continue;
      }
      if (e.kind === 'clash') {
        // 相殺: 予告の列で広がる光の輪と、十字の光
        ctx.save();
        ctx.globalAlpha = 1 - u;
        ctx.strokeStyle = '#bff7ff'; ctx.lineWidth = Math.max(2, e.r * 0.12 * (1 - u));
        ctx.beginPath(); ctx.arc(e.x, e.y, e.r * (0.2 + 0.9 * u), 0, Math.PI * 2); ctx.stroke();
        if (!CALM) { star5(ctx, e.x, e.y, e.r * 0.5 * (1 - u * 0.6), '#ffffff', u * 2); }
        ctx.restore();
        continue;
      }
      if (e.kind === 'text') {
        ctx.save();
        ctx.globalAlpha = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3;
        ctx.font = `900 ${Math.round(e.size)}px "M PLUS Rounded 1c",sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        if (e.tier) {
          // 連鎖の数字（28b-13）: 0.6→1.25→1.0 に 160ms ではずむ・1 発ごとに左右へ傾く・0.4 マス上へ流れて最後に薄くなる
          const ms = u * e.dur;
          const pop = ms < 0.08 ? 0.6 + 0.65 * (ms / 0.08) : ms < 0.16 ? 1.25 - 0.25 * ((ms - 0.08) / 0.08) : 1;
          const y = e.y - Math.min(1, ms / 0.6) * e.rise;
          ctx.globalAlpha = u < 0.75 ? 1 : 1 - (u - 0.75) / 0.25;
          ctx.translate(e.x, y); ctx.rotate(CALM ? 0 : e.tilt); ctx.scale(pop, pop);
          ctx.lineJoin = 'round';
          ctx.fillStyle = 'rgba(10,6,30,.55)'; ctx.fillText(e.text, 2, 3);
          ctx.lineWidth = Math.max(4, e.size * 0.24); ctx.strokeStyle = '#140f33'; ctx.strokeText(e.text, 0, 0);
          ctx.lineWidth = Math.max(2, e.size * 0.1); ctx.strokeStyle = e.edge || '#fff'; ctx.strokeText(e.text, 0, 0);
          if (e.gold) {
            const w = ctx.measureText(e.text).width, sx = -w / 2 + ((now * 1.4) % 1) * w * 1.6 - w * 0.3;
            const g = ctx.createLinearGradient(sx - w * 0.2, -e.size / 2, sx + w * 0.2, e.size / 2);
            g.addColorStop(0, e.color); g.addColorStop(0.5, '#fffbea'); g.addColorStop(1, e.color);
            ctx.fillStyle = g;
          } else ctx.fillStyle = e.color;
          ctx.fillText(e.text, 0, 0);
          ctx.restore();
          continue;
        }
        const y = e.y - u * (e.rise ?? 24);
        const pop = u < 0.18 ? 0.4 + 0.75 * (u / 0.18) : u < 0.28 ? 1.15 - 0.15 * ((u - 0.18) / 0.1) : 1;
        ctx.translate(e.x, y); ctx.scale(pop, pop); ctx.translate(-e.x, -y);
        ctx.lineWidth = Math.max(3, e.size * 0.16); ctx.strokeStyle = 'rgba(20,10,40,.85)';
        ctx.strokeText(e.text, e.x, y);
        ctx.fillStyle = e.color; ctx.fillText(e.text, e.x, y);
        ctx.restore();
      } else if (e.kind === 'shard') {
        const t2 = u * e.dur, x = e.x + e.vx * t2, y = e.y + e.vy * t2 + 9.8 * 60 * t2 * t2 * 0.5 * (e.r / 6);
        ctx.save(); ctx.globalAlpha = 1 - u; ctx.fillStyle = e.color; ctx.translate(x, y); ctx.rotate(e.rot + u * 6);
        ctx.beginPath(); ctx.moveTo(-e.r, -e.r * 0.5); ctx.lineTo(e.r, -e.r * 0.2); ctx.lineTo(-e.r * 0.2, e.r); ctx.closePath(); ctx.fill();
        ctx.restore();
      } else if (e.kind === 'gather') {
        ctx.save(); ctx.globalAlpha = u < 0.8 ? 1 : (1 - u) / 0.2; ctx.fillStyle = e.color;
        const rr2 = e.r * (1 - u) ** 2;
        for (let i = 0; i < e.n; i++) { const a = (i / e.n) * Math.PI * 2; ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * rr2, e.y + Math.sin(a) * rr2 * 0.6, Math.max(1.5, e.r * 0.06), 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
      } else if (e.kind === 'ember') {
        const t2 = u * e.dur, x = e.x + e.vx * t2, y = e.y + e.vy * t2 + e.g * t2 * t2;
        ctx.save(); ctx.globalAlpha = (1 - u) * 0.9; ctx.fillStyle = e.color;
        ctx.beginPath(); ctx.arc(x, y, e.r * (1 - u * 0.5), 0, Math.PI * 2); ctx.fill(); ctx.restore();
      } else if (e.kind === 'orb') {
        // 弧（cx,cy があれば 2 次ベジエ）を、終わりで速くなる進み（u²）で。先頭が明るく、後ろに 6 つの残像
        const at = v => {
          const k = Math.max(0, Math.min(1, e.cx != null ? v * v : v));
          if (e.cx != null) { const m = 1 - k; return [m * m * e.x0 + 2 * m * k * e.cx + k * k * e.x1, m * m * e.y0 + 2 * m * k * e.cy + k * k * e.y1]; }
          return [e.x0 + (e.x1 - e.x0) * k, e.y0 + (e.y1 - e.y0) * k - Math.sin(k * Math.PI) * (e.arc ?? 60)];
        };
        const c0 = e.col ? e.col[0] : e.offset ? 'rgba(180,255,255,1)' : 'rgba(255,245,200,1)';
        const c1 = e.col ? e.col[1] : e.offset ? 'rgba(80,200,255,.6)' : 'rgba(255,150,60,.6)';
        const n = e.n || 1, trail = CALM ? 0 : 6;
        for (let j = 0; j < n; j++) {
          const ph = (j / n) * Math.PI * 2 + u * 10, off = n > 1 ? e.r * 0.9 : 0;
          for (let k = trail; k >= 0; k--) {
            const [x0, y0] = at(u - k * 0.045);
            const x = x0 + Math.cos(ph) * off, y = y0 + Math.sin(ph) * off * 0.6;
            const rr = e.r * (k ? 1 - k * 0.11 : 1) * (n > 1 ? 0.75 : 1), a = k ? 0.32 * (1 - k / (trail + 1)) : 1;
            const g = ctx.createRadialGradient(x, y, 0, x, y, rr * 2);
            g.addColorStop(0, c0); g.addColorStop(0.4, c1); g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rr * 2, 0, Math.PI * 2); ctx.fill(); ctx.restore();
          }
        }
      }
    }
    // 予告が減ったときのかけら
    for (let k = chips.length - 1; k >= 0; k--) {
      const q = chips[k];
      q.age++; q.x += q.vx; q.y += q.vy; q.vy += 0.4;
      if (q.age >= q.life) { chips.splice(k, 1); continue; }
      ctx.save(); ctx.globalAlpha = 1 - q.age / q.life; ctx.fillStyle = '#c9cde0';
      if (q.round) { ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2); ctx.fill(); }
      else ctx.fillRect(q.x - q.r, q.y - q.r, q.r * 2, q.r * 2);
      ctx.restore();
    }
    ctx.restore();
  }

  // 決め技の爆発の合図（juice.update の cues）: 盤の中に火の粉
  function onCues(cues, match, now) {
    if (CALM || !layout) return;
    for (const c of cues) {
      if (c.type !== 'finisher' || !layout.boards[c.p]) continue;
      const L = layout.boards[c.p], s = L.s, kind = match.players[c.p].kind;
      const n = Math.min(40, Math.round(tierFx(c.tier).particles * 1.5)), col = kind === 'tsunagu' ? ['#ffcf3f', '#ff8a65', '#fff3d0'] : ['#4dd0e1', '#b57bff', '#e8fbff'];
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, sp = s * (2 + Math.random() * 5);
        fx.push({ kind: 'ember', x: L.X + s * 3, y: L.Y + s * 8, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - s * 3, g: s * 9, r: s * (0.05 + Math.random() * 0.07), color: col[i % 3], t0: now, dur: 0.6 + Math.random() * 0.4 });
      }
    }
  }

  // 盤のまわりを光らせる（終章の「本気」）
  function glowBoard(p, now, dur) { const L = layout && layout.boards[p]; if (L) fx.push({ kind: 'glow', p, t0: now, dur }); }
  return { draw, onEvents, onCues, slideIn, glowBoard, clearFx() { fx.length = 0; shake = [0, 0]; }, setCalm(v) { CALM = !!v; }, setMarks(v) { if (MARKS !== !!v) { MARKS = !!v; SPR.clear(); } }, get layout() { return layout; } };
}
