// 稽古場の問題を探す: 答えが 1 つに決まる盤（その 1 手だけが、ねらいの連鎖・同時消しになる）を、乱数で作って調べる。
// 使い方: node _dev/tsunagu-naraberu/dojo_gen.mjs → assets/tsunagu-naraberu/dojo-data.js（決まった種なので、何度作っても同じ）
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { CFG } from '../../assets/tsunagu-naraberu/config.js';
import { emptyGrid, cloneGrid, dropPiece, resolveAll, findGroups } from '../../assets/tsunagu-naraberu/tsunagu.js';
import { createRng } from '../../assets/tsunagu-naraberu/rng.js';
import { simulateSwap, matchesOf, COLS, TOP, BOTTOM, ROWS } from '../../assets/tsunagu-naraberu/naraberu.js';

const LT = '.RGBYP';
const rowsOfGrid = g => { const out = []; let top = 13; for (let y = 1; y < 13; y++) if (g[y].some(v => v)) { top = y; break; } for (let y = top; y < 13; y++) out.push(g[y].map(v => LT[v]).join('')); return out; };

// ---- つなぐ: 組 1 つで、ねらいの連鎖（または同時に消える色の数）になる置き方が 1 つだけ ----
function placements(g, a, b) {
  const out = [];
  for (let rot = 0; rot < 4; rot++) for (let x = 0; x < 6; x++) {
    const h = cloneGrid(g);
    if (!dropPiece(h, x, rot, a, b)) continue;
    const groups = findGroups(h), r = resolveAll(h, CFG);
    out.push({ x, rot, chains: r.chains, colors: new Set(groups.map(q => q.color)).size, first: groups.length });
  }
  return out;
}
function searchT(rng, want, tries) {
  for (let k = 0; k < tries; k++) {
    const g = emptyGrid(), colors = 3 + (rng.next() < 0.5 ? 1 : 0);
    for (let x = 0; x < 6; x++) {
      const h = x === 2 ? 1 + rng.int(4) : 2 + rng.int(want.kind === 'chain' && want.n >= 4 ? 6 : 5);
      for (let y = 12; y > 12 - h; y--) g[y][x] = 1 + rng.int(colors);
    }
    if (findGroups(g).length) continue;
    const a = 1 + rng.int(colors), b = 1 + rng.int(colors);
    const ps = placements(g, a, b);
    const score = p => (want.kind === 'chain' ? p.chains : p.chains === 1 ? p.colors : 0);
    const best = Math.max(...ps.map(score));
    if (best !== want.n) continue;
    const winners = ps.filter(p => score(p) >= want.n);
    // 同じ形になる置き方（回して同じ場所）は 1 つと数える
    if (new Set(winners.map(p => `${p.x}`)).size !== 1 || winners.length > 2) continue;
    if (ps.filter(p => p.chains >= 1).length > (want.kind === 'chain' ? 4 : 3)) continue;   // ほかの手で簡単に消えすぎない
    const w = winners[0];
    return { rows: rowsOfGrid(g), piece: LT[a] + LT[b], x: w.x, rot: w.rot };
  }
  return null;
}

// ---- ならべる: 入れ替え 1 回で、ねらいの連鎖（または同時消しの枚数）になる場所が 1 つだけ ----
function searchN(rng, want, tries) {
  const s = new Int8Array(ROWS * COLS), out = new Int8Array(ROWS * COLS);
  for (let k = 0; k < tries; k++) {
    s.fill(0);
    for (let x = 0; x < COLS; x++) {
      const h = 3 + rng.int(want.kind === 'chain' && want.n >= 4 ? 6 : 5);
      for (let y = BOTTOM; y > BOTTOM - h; y--) s[y * COLS + x] = 1 + rng.int(5);
    }
    if (matchesOf({ C: s, Gd: new Int16Array(s.length) }).size) continue;
    let best = 0, wins = [];
    for (let y = TOP; y <= BOTTOM; y++) for (let x = 0; x < COLS - 1; x++) {
      const r = simulateSwap(s, x, y, CFG, out);
      if (!r || !r.cleared) continue;
      const v = want.kind === 'chain' ? r.chains : r.chains === 1 ? r.cleared : 0;
      if (v > best) { best = v; wins = [{ x, y }]; } else if (v === best) wins.push({ x, y });
    }
    if (best !== want.n || wins.length !== 1) continue;
    const rows = [];
    let top = BOTTOM + 1;
    for (let y = TOP; y <= BOTTOM; y++) if ([...s.subarray(y * COLS, y * COLS + COLS)].some(v => v)) { top = y; break; }
    for (let y = top; y <= BOTTOM; y++) rows.push([...s.subarray(y * COLS, y * COLS + COLS)].map(v => LT[v]).join(''));
    return { rows, x: wins[0].x, row: wins[0].y - TOP + 1 };
  }
  return null;
}

const WANT = [
  ['t-c2a', 'T', { kind: 'chain', n: 2 }, 11], ['t-c2b', 'T', { kind: 'chain', n: 2 }, 12], ['t-two', 'T', { kind: 'colors', n: 2 }, 13],
  ['t-c3a', 'T', { kind: 'chain', n: 3 }, 14], ['t-c4', 'T', { kind: 'chain', n: 4 }, 15], ['t-off', 'T', { kind: 'chain', n: 2 }, 16], ['t-c5', 'T', { kind: 'chain', n: 5 }, 17],
  ['n-c2a', 'N', { kind: 'chain', n: 2 }, 21], ['n-c2b', 'N', { kind: 'chain', n: 2 }, 22], ['n-x4', 'N', { kind: 'combo', n: 4 }, 23], ['n-c3a', 'N', { kind: 'chain', n: 3 }, 24],
  ['n-x5', 'N', { kind: 'combo', n: 5 }, 25], ['n-c4', 'N', { kind: 'chain', n: 4 }, 26], ['n-off', 'N', { kind: 'chain', n: 2 }, 27],
];

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = {};
  for (const [id, k, want, seed] of WANT) {
    const rng = createRng(seed * 7919);
    const r = k === 'T' ? searchT(rng, want, 400000) : searchN(rng, want, 400000);
    if (!r) { console.error('not found', id); process.exitCode = 1; continue; }
    out[id] = { ...r, want };
    console.log(id, JSON.stringify(out[id]));
  }
  const dest = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'assets', 'tsunagu-naraberu', 'dojo-data.js');
  writeFileSync(dest, `// dojo_gen.mjs で探した稽古場の盤（答えが 1 つに決まる）。手で直さない\nexport const DOJO_BOARDS = ${JSON.stringify(out, null, 1)};\n`, 'utf8');
}
