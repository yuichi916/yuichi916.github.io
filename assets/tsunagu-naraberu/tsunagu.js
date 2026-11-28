// つなぐ派の盤: 2個1組が落ち、同色4つ以上の連結で消える。
// grid[y][x]: 13行×6列。y=0 は隠し行（消えない・見えない）。0=空 1〜5=色 6=おじゃま
import { createRng } from './rng.js';
import { tsunaguDamage, tsunaguBonus } from './damage.js';

export const ROWS = 13;
export const COLS = 6;
export const GARBAGE = 6;
const IRS_FRAMES = 36; // 回転の先行入力が効く、出現前の刻み数（0.6秒）
const MAX_FLOOR_KICKS = 8; // 床で持ち上がる回転の上限（1組あたり）
const RESCUE_ROWS = 6; // 物語の手助けではじける段（上から。見えている 12 段の半分）
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];

export const emptyGrid = () => Array.from({ length: ROWS }, () => Array(COLS).fill(0));
export const cloneGrid = g => g.map(r => r.slice());

export function childPos(p) {
  return { x: p.x + DX[p.rot], y: p.y + DY[p.rot] };
}

const free = (g, x, y) => x >= 0 && x < COLS && y >= 0 && y < ROWS && g[y][x] === 0;

export function applyGravity(g) {
  for (let x = 0; x < COLS; x++) {
    let w = ROWS - 1;
    for (let y = ROWS - 1; y >= 0; y--) {
      if (g[y][x] !== 0) { const v = g[y][x]; g[y][x] = 0; g[w][x] = v; w--; }
    }
  }
}

// 隠し行(y=0)を除き、同色4つ以上の群を返す
export function findGroups(g) {
  const seen = new Uint8Array(ROWS * COLS);
  const groups = [];
  for (let y = 1; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const c = g[y][x];
      if (c < 1 || c > 5 || seen[y * COLS + x]) continue;
      const cells = [];
      const st = [[x, y]];
      seen[y * COLS + x] = 1;
      while (st.length) {
        const [cx, cy] = st.pop();
        cells.push([cx, cy]);
        for (let d = 0; d < 4; d++) {
          const nx = cx + DX[d], ny = cy + DY[d];
          if (nx < 0 || nx >= COLS || ny < 1 || ny >= ROWS) continue;
          if (seen[ny * COLS + nx] || g[ny][nx] !== c) continue;
          seen[ny * COLS + nx] = 1;
          st.push([nx, ny]);
        }
      }
      if (cells.length >= 4) groups.push({ color: c, cells });
    }
  }
  return groups;
}

// 群を消し（隣接おじゃまも）、その段の情報を返す
export function popGroups(g, groups, chain, cfg) {
  const n = groups.reduce((s, gr) => s + gr.cells.length, 0);
  const colors = new Set(groups.map(gr => gr.color)).size;
  const D = tsunaguDamage({ n, chain, groupSizes: groups.map(gr => gr.cells.length), colors }, cfg);
  for (const gr of groups) {
    for (const [x, y] of gr.cells) {
      g[y][x] = 0;
      for (let d = 0; d < 4; d++) {
        const nx = x + DX[d], ny = y + DY[d];
        if (nx >= 0 && nx < COLS && ny >= 1 && ny < ROWS && g[ny][nx] === GARBAGE) g[ny][nx] = 0;
      }
    }
  }
  return { n, D };
}

// 消えるセルの上下左右にあるおじゃま（popGroups が一緒に消すもの。隠し行は除く）
export function adjacentGarbage(g, cells) {
  const seen = new Set(), out = [];
  for (const [x, y] of cells) {
    for (let d = 0; d < 4; d++) {
      const nx = x + DX[d], ny = y + DY[d];
      if (nx < 0 || nx >= COLS || ny < 1 || ny >= ROWS || g[ny][nx] !== GARBAGE || seen.has(ny * COLS + nx)) continue;
      seen.add(ny * COLS + nx); out.push([nx, ny]);
    }
  }
  return out;
}

// 時間を飛ばして連鎖を最後まで解決する（AI・テスト用）
export function resolveAll(g, cfg) {
  let chains = 0, D = 0, cleared = 0;
  applyGravity(g);
  for (;;) {
    const groups = findGroups(g);
    if (!groups.length) break;
    chains++;
    const r = popGroups(g, groups, chains, cfg);
    D += r.D; cleared += r.n;
    applyGravity(g);
  }
  return { chains, D, cleared };
}

// 組を (x, rot) で真下に落として置く。置けなければ false
export function dropPiece(g, x, rot, a, b) {
  const p = { x, y: 1, rot, a, b };
  if (!pieceFits(g, p)) return false;
  while (pieceFits(g, { ...p, y: p.y + 1 })) p.y++;
  placePiece(g, p);
  return true;
}

// 今の組をすぐ落としたときに、2 つのつぶが止まる場所（組が割れて片方が下まで落ちるのも含む）。盤は変えない。置けなければ null
export function landingOf(g, piece) {
  const p = { ...piece };
  if (!pieceFits(g, p)) return null;
  while (pieceFits(g, { ...p, y: p.y + 1 })) p.y++;
  const c = childPos(p);
  const cells = [{ x: p.x, y: p.y, c: p.a }, { x: c.x, y: c.y, c: p.b }].filter(q => q.y >= 0);
  const h = cloneGrid(g);
  cells.sort((q, r) => r.y - q.y); // 下のつぶから落とす
  for (const q of cells) {
    while (q.y + 1 < ROWS && h[q.y + 1][q.x] === 0) q.y++;
    h[q.y][q.x] = q.c;
  }
  return { cells };
}

function placePiece(g, p) {
  const c = childPos(p);
  if (p.y >= 0) g[p.y][p.x] = p.a;
  if (c.y >= 0) g[c.y][c.x] = p.b;
  applyGravity(g);
}

function pieceFits(g, p) {
  const c = childPos(p);
  return free(g, p.x, p.y) && free(g, c.x, c.y);
}

// 連鎖の最後の段のあと、組を置いてそろえば連鎖の続きになる猶予（刻み）。chain 段目のあと
export function lingerFrames(chain, cfg) {
  return Math.max(cfg.tsunaguLingerMin, cfg.tsunaguLingerFrames - cfg.tsunaguLingerStep * Math.max(0, chain - 1));
}

export function createTsunagu({ cfg, seed, takeGarbage }) {
  const rng = createRng(seed);
  const randPiece = () => ({ a: rng.int(cfg.colorsT) + 1, b: rng.int(cfg.colorsT) + 1 });
  const fallFrames = Math.round(cfg.tsunaguFallSec * 60);
  const popFrames = Math.round(cfg.tsunaguPopSec * 60);
  const chainDrops = cfg.tsunaguChainDrops ?? Infinity;   // 連鎖の最中、消える 1 段に置ける組の数
  const exitRow = 1 + (cfg.lowRows || 0);   // 組の出口（空が低い試合では、この段がふさがったら負け）

  const B = {
    kind: 'tsunagu',
    grid: emptyGrid(),
    piece: null,
    next: [randPiece(), randPiece()],
    // phase は盤の段階: spawn（組を出す）/ fall（落ち着いていて組を操作中）/ pop（連鎖の段の最中。組も操作できる）/
    // garbage（おじゃまの着地）/ dead。piece は phase に関係なく、いま操作している組（アクティブ連鎖: 2026-11-24）
    phase: 'spawn',
    chain: 0,
    lingerUntil: 0, // 連鎖の最後の段のあと、組を置いてそろえば続きになる刻み（この刻みまで）
    stepDrops: 0,   // いまの連鎖の段（消えている最中）に置いた組の数（cfg.tsunaguChainDrops まで。2026-11-28）
    timer: 0,
    fallTimer: 0,
    frame: 0,
    popping: null, // 消去演出中のセル [[x,y]...]
    poppingGarbage: null, // 一緒に消えるおじゃまのセル [[x,y]...]（演出が光らせる）
    pieceId: 0,
    isDead: () => B.phase === 'dead',
    step,
    rescue,
  };

  function spawn(ev) {
    if (B.grid[exitRow][2] !== 0 || B.grid[1][2] !== 0) {
      if (B.phase === 'pop') return false;   // 連鎖の最中は負けにしない（消えたあとにもう一度出す）
      B.phase = 'dead'; B.piece = null; ev.push({ type: 'dead' }); return false;
    }
    if (B.grid[0][2] !== 0) B.grid[0][2] = 0;
    const n = B.next.shift();
    B.next.push(randPiece());
    B.piece = { x: 2, y: 1, rot: 0, a: n.a, b: n.b };
    B.pieceId++;
    if (B.phase !== 'pop') B.phase = 'fall';
    B.fallTimer = 0;
    B.floorKicks = 0;
    B.lockT = 0; B.lockResets = 0;
    // 出る直前（tsunaguMoveBuffer 刻み以内）に押した左右
    if (B.mv && B.frame - B.mvT <= (cfg.tsunaguMoveBuffer ?? 0)) tryMove(B.mv, 0);
    B.mv = 0;
    // 先行入力（IRS）: 組が出る直前（IRS_FRAMES 刻み以内）に押した回転をここでかける。
    // 長い連鎖の最初に押したものまで覚えていると、忘れたころに回って驚く
    if (B.irs && B.frame - B.irsT <= IRS_FRAMES) rotate(B.irs);
    B.irs = 0;
    return true;
  }

  function tryMove(dx, dy) {
    const p = { ...B.piece, x: B.piece.x + dx, y: B.piece.y + dy };
    if (!pieceFits(B.grid, p)) return false;
    B.piece = p;
    return true;
  }

  // 回転。床で持ち上がる（上へずれる）回転は1組 MAX_FLOOR_KICKS 回まで（回し続けて着地を引き延ばせないように）
  function rotate(dir) {
    const p = B.piece;
    const ok = q => pieceFits(B.grid, q) && (q.y >= p.y || B.floorKicks < MAX_FLOOR_KICKS);
    const take = q => { if (q.y < p.y) B.floorKicks++; B.piece = q; return true; };
    const nr = (p.rot + dir + 4) % 4;
    const cand = { ...p, rot: nr };
    if (ok(cand)) return take(cand);
    const kick = { ...cand, x: p.x - DX[nr], y: p.y - DY[nr] };
    if (ok(kick)) return take(kick);
    if (nr === 1 || nr === 3) {
      const fr = (p.rot + 2) % 4;
      const flip = { ...p, rot: fr };
      if (ok(flip)) return take(flip);
      const fk = { ...flip, x: p.x - DX[fr], y: p.y - DY[fr] };
      if (ok(fk)) return take(fk);
    }
    return false;
  }

  function lock(ev) {
    placePiece(B.grid, B.piece);
    B.piece = null;
    ev.push({ type: 'lock' });
    // 連鎖の最中に置いた組は、盤に入って連鎖の次の段（消える → 落ちる → そろうか見る）にそのまま加わる。
    // 次の組は、消える 1 段に置ける数（tsunaguChainDrops）まではすぐ出し、それを超えたらその段が消え終わってから出す
    // （2026-11-28 依頼主「連打で適当にアクティブ連鎖ができてしまう」: 0.5 秒の間に何組でも落とせていた）
    if (B.phase === 'pop') { B.stepDrops++; if (B.stepDrops < chainDrops) spawn(ev); return; }
    checkPop(ev, true);
  }

  // fromLock: 組を置いた直後（盤は落ち着いている）。false は連鎖の段のあと（落ちたあと）
  function checkPop(ev, fromLock) {
    B.stepDrops = 0;   // 連鎖の次の段（または連鎖の終わり）: また置ける
    const groups = findGroups(B.grid);
    if (groups.length) {
      // 連鎖の続き: 連鎖の段のあと、または最後の段のあとの猶予のうちに置いた組でそろった
      const cont = !fromLock || (B.chain > 0 && B.frame <= B.lingerUntil);
      B.chain = cont ? B.chain + 1 : 1;
      B.lingerUntil = 0;
      B.popping = groups.flatMap(g => g.cells);
      B.poppingGarbage = adjacentGarbage(B.grid, B.popping);
      B.pendingGroups = groups;
      B.phase = 'pop';
      B.timer = popFrames;
      const n = B.popping.length;
      const colors = new Set(groups.map(g => g.color)).size;
      const groupSizes = groups.map(g => g.cells.length);
      const D = tsunaguDamage({ n, chain: B.chain, groupSizes, colors }, cfg);
      const bonus = tsunaguBonus({ chain: B.chain, groupSizes, colors }, cfg);
      ev.push({ type: 'pop', chain: B.chain, n, cells: B.popping, garbage: B.poppingGarbage, bonus });
      ev.push({ type: 'attack', D, chain: B.chain });
      if (!B.piece) spawn(ev);   // 連鎖が始まったら次の組を出す（連鎖の最中も操作できる）
      return;
    }
    if (!fromLock && B.piece) {
      // 連鎖の最後の段が終わった。組を操作中なら、猶予のうちに置いてそろえば続き。
      // おじゃまは今までどおり連鎖が終わったときに降る（組が空中でも。重なれば組を上へずらす）
      B.lingerUntil = B.frame + lingerFrames(B.chain, cfg);
      B.phase = 'fall';
      landGarbage(ev);
      return;
    }
    // 連鎖が終わった（組を置いて何も消えなかった・操作中の組がない）: おじゃまの着弾
    B.chain = 0; B.lingerUntil = 0;
    const n = takeGarbage();
    if (n > 0) {
      ev.push({ type: 'garbage', n: dropGarbage(n) }); // 実際に置けた数（列が埋まっていると少ない）
      B.phase = 'garbage';
      B.timer = cfg.tsunaguGarbageFrames;
      return;
    }
    B.phase = 'spawn';
    spawn(ev);
  }

  // 組が空中のときのおじゃまの着地。組と重なったら組を上へずらす（同じ組のまま＝その刻みの操作も効く）。
  // ずらしても入らないときは組を出し直す（出口がふさがっていれば負け）。重なったまま置くと、おじゃまを上書きしてつぶが消える
  function landGarbage(ev) {
    const n = takeGarbage();
    if (n <= 0) return;
    ev.push({ type: 'garbage', n: dropGarbage(n) });
    if (!B.piece) return;
    while (!pieceFits(B.grid, B.piece) && B.piece.y > 0) B.piece.y--;
    if (!pieceFits(B.grid, B.piece)) { B.piece = null; B.phase = 'spawn'; }
  }

  // 物語の手助け（match の helps）: 上半分（隠し行と見えている 6 段）をはじけさせ、次の組から続ける。返り値: 消えたつぶ [[x, y, 色]...]（隠し行は除く）
  function rescue() {
    const cells = [];
    for (let y = 0; y <= RESCUE_ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (B.grid[y][x] && y > 0) cells.push([x, y, B.grid[y][x]]);
      B.grid[y][x] = 0;
    }
    B.piece = null; B.phase = 'spawn'; B.popping = null; B.poppingGarbage = null;
    endLinger();
    return cells;
  }

  // 猶予が過ぎた: 連鎖は終わり（次にそろったら 1 連鎖から）
  function endLinger() { B.chain = 0; B.lingerUntil = 0; }

  function dropGarbage(n) {
    const per = Math.floor(n / COLS);
    const counts = Array(COLS).fill(per);
    const cols = [0, 1, 2, 3, 4, 5];
    for (let i = 0; i < n % COLS; i++) {
      const j = i + rng.int(COLS - i);
      [cols[i], cols[j]] = [cols[j], cols[i]];
      counts[cols[i]]++;
    }
    let placed = 0;
    for (let x = 0; x < COLS; x++) {
      let y = ROWS - 1;
      while (y >= 0 && B.grid[y][x] !== 0) y--;
      for (let k = 0; k < counts[x] && y >= 0; k++, y--) { B.grid[y][x] = GARBAGE; placed++; }
    }
    return placed;
  }

  function step(inp) {
    const ev = [];
    B.frame++;
    if (B.phase === 'dead') return ev;
    if (!B.piece) {
      if (inp.a) { B.irs = -1; B.irsT = B.frame; }
      if (inp.b) { B.irs = 1; B.irsT = B.frame; }
      if (inp.left || inp.right) { B.mv = inp.left ? -1 : 1; B.mvT = B.frame; }
    }
    const had = B.piece;
    // 盤の段階
    if (B.phase === 'spawn') spawn(ev);
    else if (B.phase === 'pop') {
      if (--B.timer <= 0) {
        popGroups(B.grid, B.pendingGroups, B.chain, cfg);
        if (B.poppingGarbage.length) ev.push({ type: 'garbageClear', cells: B.poppingGarbage });
        B.popping = null;
        B.poppingGarbage = null;
        applyGravity(B.grid);
        checkPop(ev, false);
      } else if (!B.piece && B.stepDrops < chainDrops) spawn(ev);   // 出口が空くのを待っていた組（この段に置ける数を使い切ったら出さない）
    } else if (B.phase === 'garbage') {
      if (--B.timer <= 0) { B.phase = 'spawn'; spawn(ev); }
    } else if (B.phase === 'fall' && B.chain > 0 && B.frame > B.lingerUntil) endLinger();
    if (B.phase === 'dead') return ev;
    // 組の操作（この刻みに出た組は動かさない）
    if (B.piece && B.piece === had) {
      const before = B.piece;
      if (inp.a) rotate(-1);
      if (inp.b) rotate(1);
      if (inp.left) tryMove(-1, 0);
      if (inp.right) tryMove(1, 0);
      if (inp.up) {
        while (tryMove(0, 1));
        lock(ev);
        return ev;
      }
      // 床に着いている間は、猶予のあとで固まる。床で動かせた・回せたら猶予を数え直す（回数まで）
      const grounded = !pieceFits(B.grid, { ...B.piece, y: B.piece.y + 1 });
      if (grounded) {
        if (B.piece !== before && B.lockT > 0 && B.lockResets < cfg.tsunaguLockResets) { B.lockT = 0; B.lockResets++; }
        B.lockT++;
        B.fallTimer = 0;
        if (B.lockT >= (inp.downHeld ? cfg.tsunaguLockSoft : cfg.tsunaguLockFrames)) lock(ev);
      } else {
        B.lockT = 0;
        B.fallTimer++;
        const th = inp.downHeld ? cfg.tsunaguSoftFrames : fallFrames;
        if (B.fallTimer >= th) { B.fallTimer = 0; tryMove(0, 1); }
      }
    }
    return ev;
  }

  return B;
}
