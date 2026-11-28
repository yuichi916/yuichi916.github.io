// キー・タッチ → 1刻みぶんの入力 {left,right,up,down,a,b,downHeld,bHeld}
import { TOP, COLS } from './naraberu.js';

import { DEFAULTS, soloKeys } from './settings.js';

const NAMES = ['left', 'right', 'up', 'down', 'a', 'b'];

// ゲームパッド（standard mapping）→ 操作名の集合。a・b は割り当ての表 padMap（設定で変えられる）、up は十字キー上に表のボタンを足したもの。
// 十字キー・スティック・Start は固定（ならべる派のカーソルの上は、いつでも十字キー上）。トリガー（6・7）は浅く握っても押した扱い
const STICK = 0.5;
const padOn = (gp, i) => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > (i === 6 || i === 7 ? 0.35 : 0.5)));
export function padButtons(gp, padMap = DEFAULTS.pad) {
  const out = new Set();
  if (!gp || !gp.buttons) return out;
  const on = i => padOn(gp, i);
  const any = list => (list || []).some(on);
  const ax = gp.axes || [];
  if (on(12) || any(padMap.up) || ax[1] < -STICK) out.add('up');
  if (on(13) || ax[1] > STICK) out.add('down');
  if (on(14) || ax[0] < -STICK) out.add('left');
  if (on(15) || ax[0] > STICK) out.add('right');
  if (any(padMap.a)) out.add('a');
  if (any(padMap.b)) out.add('b');
  if (on(9)) out.add('pause');
  return out;
}

export function createInput() {
  const held = new Set();
  const pressed = new Set();
  const virt = [new Set(), new Set()];
  const virtPressed = [new Set(), new Set()];
  const padHeld = [new Set(), new Set()], padPrev = [new Set(), new Set()];
  const hold = [{}, {}];
  let keys = DEFAULTS.keys, twoP = false;
  let maps = [soloKeys(keys), keys.p2];
  let DAS = DEFAULTS.das, ARR = DEFAULTS.arr;
  let padMap = DEFAULTS.pad;
  // 生のボタン（どのコントローラーでも）: 押した刻みを知る（会話の A／Y、割り当て直しの「ボタンを押して…」）
  let rawNow = new Set(), rawPrev = new Set(), axisSig = '', active = false, lastPads = [];
  let stick = { x: 0, y: 0 }, stickPrev = { x: 0, y: 0 };   // 最初に倒れているスティックの向き（メニューは倒した刻みだけ）

  addEventListener('keydown', e => {
    if (e.repeat) return;
    held.add(e.code); pressed.add(e.code);
  });
  addEventListener('keyup', e => held.delete(e.code));
  addEventListener('blur', () => held.clear());

  function remap() { maps = twoP ? [keys.p1, keys.p2] : [soloKeys(keys), keys.p2]; }
  function setMode(twoPlayer) { twoP = !!twoPlayer; remap(); }
  function setKeys(k) { keys = k; remap(); }
  function setTiming(das, arr) { DAS = Math.max(1, das | 0); ARR = Math.max(1, arr | 0); }

  // 毎刻みの最初に呼ぶ。接続順に 1P・2P（ひとりで遊ぶときは、どのパッドでも 1P）。返り値 {pause}: Start を押した瞬間
  function pollPads(getPads) {
    let pads = [];
    try { pads = Array.from(getPads() || []).filter(g => g && g.connected !== false); } catch { pads = []; }
    pads.sort((x, y) => x.index - y.index);
    lastPads = pads;
    let pause = false;
    for (let p = 0; p < 2; p++) {
      padPrev[p] = padHeld[p];
      const list = twoP ? (pads[p] ? [pads[p]] : []) : (p === 0 ? pads : []);
      const now = new Set();
      for (const g of list) for (const n of padButtons(g, padMap)) now.add(n);
      padHeld[p] = now;
      if (now.has('pause') && !padPrev[p].has('pause')) pause = true;
    }
    // 生のボタンと、スティックの向き（この刻みに何か動いたか）
    rawPrev = rawNow; rawNow = new Set();
    let sig = '';
    for (const g of pads) {
      if (!g.buttons) continue;
      g.buttons.forEach((_, i) => { if (padOn(g, i)) rawNow.add(i); });
      const ax = g.axes || [];
      sig += `${Math.sign(Math.trunc((ax[0] || 0) / STICK))},${Math.sign(Math.trunc((ax[1] || 0) / STICK))};`;
    }
    active = [...rawNow].some(i => !rawPrev.has(i)) || (sig !== axisSig && /[-1]/.test(sig.replace(/0/g, '')));
    axisSig = sig;
    stickPrev = stick; stick = { x: 0, y: 0 };
    for (const g of pads) {
      const ax = g.axes || [];
      const x = Math.abs(ax[0] || 0) > STICK ? Math.sign(ax[0]) : 0, y = Math.abs(ax[1] || 0) > STICK ? Math.sign(ax[1]) : 0;
      if (x || y) { stick = { x, y }; break; }
    }
    return { pause };
  }

  // 振動（対応しているコントローラーだけ）。ひとりで遊ぶときは、つないでいる全部を震わせる
  function rumble(p, ms, strength = 0.6) {
    const list = twoP ? (lastPads[p] ? [lastPads[p]] : []) : lastPads;
    for (const g of list) {
      const act = g && g.vibrationActuator;
      if (!act || !act.playEffect) continue;
      try { act.playEffect('dual-rumble', { duration: ms, strongMagnitude: strength, weakMagnitude: strength * 0.6 })?.catch?.(() => {}); } catch { /* 震えなくても遊べる */ }
    }
  }

  const isHeld = (p, n) => maps[p][n].some(c => held.has(c)) || virt[p].has(n) || padHeld[p].has(n);
  const wasPressed = (p, n) => maps[p][n].some(c => pressed.has(c)) || virtPressed[p].has(n)
    || (padHeld[p].has(n) && !padPrev[p].has(n));

  function poll(p, repeatDirs) {
    const out = { left: false, right: false, up: false, down: false, a: false, b: false, downHeld: false, bHeld: false };
    for (const n of NAMES) {
      const h = isHeld(p, n), pr = wasPressed(p, n);
      if (pr) { out[n] = true; hold[p][n] = 0; continue; }
      if (!h) { hold[p][n] = 0; continue; }
      hold[p][n] = (hold[p][n] || 0) + 1;
      if (repeatDirs.includes(n) && hold[p][n] >= DAS && (hold[p][n] - DAS) % ARR === 0) out[n] = true;
    }
    out.downHeld = isHeld(p, 'down');
    out.bHeld = isHeld(p, 'b');
    return out;
  }

  // 両プレイヤーの poll が終わってから呼ぶ
  function endFrame() {
    pressed.clear();
    virtPressed[0].clear(); virtPressed[1].clear();
    padPrev[0] = padHeld[0]; padPrev[1] = padHeld[1];
  }

  // 止まっている間（カウントダウン・一時停止）に押したものを捨てる
  function reset() {
    pressed.clear();
    virt[0].clear(); virt[1].clear();
    virtPressed[0].clear(); virtPressed[1].clear();
    hold[0] = {}; hold[1] = {};
    padPrev[0] = padHeld[0]; padPrev[1] = padHeld[1];
  }

  return {
    setMode,
    setKeys,
    setTiming,
    setPadMap(m) { padMap = m || DEFAULTS.pad; },
    pollPads,
    padRawPressed: i => rawNow.has(i) && !rawPrev.has(i),
    // メニューの動き（割り当てに左右されない）: ok=A か Start、back=B、up/down/left/right=十字キーかスティックを倒した刻み
    padMenu(name) {
      const raw = i => rawNow.has(i) && !rawPrev.has(i);
      const st = (k, v) => stick[k] === v && stickPrev[k] !== v;
      if (name === 'ok') return raw(0) || raw(9);
      if (name === 'back') return raw(1);
      if (name === 'up') return raw(12) || st('y', -1);
      if (name === 'down') return raw(13) || st('y', 1);
      if (name === 'left') return raw(14) || st('x', -1);
      if (name === 'right') return raw(15) || st('x', 1);
      return false;
    },
    get padActive() { return active; },
    get pads() { return lastPads; },
    rumble,
    // メニュー操作用: パッドでこの刻みに押された操作か
    padPressed: (p, n) => padHeld[p].has(n) && !padPrev[p].has(n),
    reset,
    poll,
    endFrame,
    isDown: code => held.has(code),
    press(p, n) { virt[p].add(n); virtPressed[p].add(n); },
    release(p, n) { virt[p].delete(n); },
    tap(p, n) { virtPressed[p].add(n); },
    consumeKey(code) { const had = pressed.has(code); pressed.delete(code); return had; },
  };
}

// ならべる派のなぞり入れ替えを1刻みに1列ずつ進める。
// drag = {col, y, rc, c, target, pending}: col=つかんだパネルの今の列、c=その色、target=指の列
// 返り値が真なら、この刻みで入れ替え(a)を押す。前の刻みの入れ替えが断られていたら追いかけるのをやめる。
export function touchDragStep(b, drag) {
  if (!drag) return false;
  const y = drag.y - (b.riseCount - drag.rc);
  if (y < TOP) { drag.target = drag.col; drag.pending = null; return false; }
  if (drag.pending != null) {
    if (b.C[y * COLS + drag.pending] === drag.c) drag.col = drag.pending;
    else if (b.swapBuf) return false;   // 浮いている・落ちている途中で断られた: 盤の先行入力が試し続けている間は待つ
    else drag.target = drag.col;
    drag.pending = null;
  }
  if (drag.target === drag.col) return false;
  const nc = drag.col + Math.sign(drag.target - drag.col);
  b.cursor = { x: Math.min(nc, drag.col), y };
  drag.pending = nc;
  return true;
}

// ならべる派のマウス: px（盤の左はしからの横の位置）が列 c と c+1 の境目から tol マス以内なら c（0〜4）。左右のはしは境目ではない
export function boundaryHit(px, cell, tol = 0.22) {
  const k = Math.round(px / cell);
  if (k < 1 || k > COLS - 1) return null;
  return Math.abs(px - k * cell) <= tol * cell ? k - 1 : null;
}

// ならべる派のマウス: 動かさずに離したクリックで入れ替える 2 枚（いちばん近い境目 0〜4。左右のはしの列は内側の境目）
export function nearestBorder(px, cell) {
  return Math.max(1, Math.min(COLS - 1, Math.round(px / cell))) - 1;
}

// 盤の上で押したとき: 境目なら「その 2 枚を入れ替える」、ほかは「そのパネルをつかむ」のどちらか一方だけ。盤の外なら null
// px・py は盤の左上（せり上がりの分を足した位置）からの距離。row は見える盤の上から 0 段目
export function startNaraberuPointer(px, py, cell) {
  if (px < 0 || px >= COLS * cell) return null;
  const row = Math.floor(py / cell);
  const c = boundaryHit(px, cell);
  return c !== null ? { swapAt: { x: c, row } } : { drag: { x: Math.floor(px / cell), row } };
}

// せり上げを押している間: 右ボタン（mouse）と盤の横のボタン（button）のどちらかが押されていれば held。
// 盤の外で離した・窓が隠れた・試合が終わったときは clear で必ず離す
// マウスのボタンの変化（buttons のビット: 1=左、2=右）。2 つ目のボタンの押す・離すは pointerdown/up ではなく pointermove で来るので、どれでも同じに見る
export function mouseButtonsChange(prev, cur) {
  const was = b => (prev & b) !== 0, is = b => (cur & b) !== 0;
  return { leftDown: !was(1) && is(1), leftUp: was(1) && !is(1), rightDown: !was(2) && is(2), rightUp: was(2) && !is(2) };
}

// 境目で押したあと: 0.3 マス未満しか動かさずに離したら入れ替え、それ以上動かしたらつかんで動かす（押した瞬間には決めない）
export function borderPressResult(x0, x1, cell, tol = 0.3) {
  return Math.abs(x1 - x0) < tol * cell ? 'swap' : 'drag';
}

export function createRaiseHold() {
  const on = new Set();
  let presses = 0;
  return {
    down(src) { if (!on.has(src)) presses++; on.add(src); },
    up(src) { on.delete(src); },
    clear() { on.clear(); presses = 0; },
    drop() { presses = 0; },   // 盤を止めている間: 押した回数だけ捨てる（押しっぱなしは残す。押したまま動きだしたら上がる）
    get held() { return on.size > 0; },
    takePresses() { const n = presses; presses = 0; return n; },   // 前に聞いてから新しく押した回数
  };
}

// 手動せり上げの押し（人の入力の層。CPU は通らない）: 一瞬の押しでも 1 段ぶん（frames 刻み）は押したことにし、
// 押し直し（連打・別のボタンとの両押し）は 1 刻みの離れをはさんで盤に伝える（天井の手前では、押し直すごとに 1 段だから）
export function createRaiseTap(frames) {
  let queued = 0, run = 0, last = false;   // queued: まだ効かせていない押し（2 回まで）、run: いまの押しの残りの刻み、last: 前の刻みに押していたか
  return {
    next(presses, held) {
      queued = Math.min(2, queued + presses);
      let out = held;
      if (run > 0) { run--; out = true; }
      else if (queued > 0 && last) out = false;
      else if (queued > 0) { queued--; run = frames - 1; out = true; }
      last = out;
      return out;
    },
    clear() { queued = 0; run = 0; last = false; },
  };
}

// つなぐ派のマウス操作（パソコン）: 狙った列へ組を 1 刻み 1 列ずつ寄せ、着いたら落とす。回すのは寄せるより先。
// aim(列)=マウスの横の位置、rotate('a'|'b')=右クリック・ホイール（「クリックで落とす」なしなら左クリックも）、drop()=左クリック、cancel()=キーを押した
export function createTsunaguMouse() {
  let target = null, dropWanted = false, sentFrom = null;
  const rots = [];
  return {
    aim(col) { target = col == null ? null : Math.max(0, Math.min(COLS - 1, Math.round(col))); },
    rotate(dir) { rots.push(dir === 'a' ? 'a' : 'b'); },
    drop() { dropWanted = true; },
    cancel() { target = null; dropWanted = false; rots.length = 0; sentFrom = null; },
    get aimCol() { return target; },
    next(board) {
      const o = { left: false, right: false, up: false, a: false, b: false };
      if (rots.length) { o[rots.shift()] = true; sentFrom = null; return o; }
      const p = board && board.piece;
      if (!p) { dropWanted = false; sentFrom = null; return o; } // 組が無いあいだの「落とす」は次の組に持ち越さない
      const blocked = sentFrom !== null && sentFrom === p.x; // 前の刻みで寄せたのに動けなかった（壁・つぶ）
      sentFrom = null;
      if (target !== null && p.x !== target && !blocked) {
        o[target < p.x ? 'left' : 'right'] = true;
        sentFrom = p.x;
        return o;
      }
      if (dropWanted) { o.up = true; dropWanted = false; }
      return o;
    },
  };
}

// つなぐ派のスマホ操作: 盤の上で指を動かした様子 → 1刻みぶんの入力に足すもの。
// 横に1マス分すべるごとに1列（1刻みに1列ずつ出す）／半マス未満の動きで離したらタップ（左半分=左回転・右半分=右回転）
// ／下へ速くはじく=すぐ落とす／ゆっくり下へ1マス以上=離すまで速く落とす
export function createTsunaguGesture({ cell, width, flick = 12 }) {
  const queue = [];
  let g = null, soft = false;
  const FLICK = flick; // はじく速さのしきい値（マス/秒）。ふつうは 12（1.2マスを0.1秒）

  function down(x, y, t) { g = { x0: x, y0: y, t0: t, ax: x, moved: false }; soft = false; }
  function move(x, y, t) {
    if (!g) return;
    while (x - g.ax >= cell) { queue.push('right'); g.ax += cell; }
    while (g.ax - x >= cell) { queue.push('left'); g.ax -= cell; }
    if (Math.abs(x - g.x0) >= cell / 2 || Math.abs(y - g.y0) >= cell / 2) g.moved = true;
    const dy = y - g.y0, dt = Math.max(1e-3, t - g.t0);
    soft = dy >= cell && dy / dt / cell < FLICK;
  }
  function up(x, y, t) {
    if (!g) return;
    move(x, y, t);
    const dy = y - g.y0, dt = Math.max(1e-3, t - g.t0);
    if (dy >= cell && dy / dt / cell >= FLICK) queue.push('up');
    else if (!g.moved) queue.push(x < width / 2 ? 'a' : 'b');
    g = null; soft = false;
  }
  function next() {
    const o = { left: false, right: false, up: false, a: false, b: false, downHeld: soft };
    const k = queue.shift();
    if (k) o[k] = true;
    return o;
  }
  return { down, move, up, next, cancel() { g = null; soft = false; queue.length = 0; } };
}
