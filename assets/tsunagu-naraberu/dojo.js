// 稽古場（時計番コマの修行）: つなぐ 11 題・ならべる 10 題。題の形は物語の遊び方（tutorial.js の STORY_TUTORIAL）と同じ
// {id, title, line, vars, setup(board), goal(board, events), demo, pieces?, pending?, cfg?, gapSlow?, watchSlow?}。
// 盤は dojo_gen.mjs が探した「答えが 1 つに決まる盤」（dojo-data.js）と、物語の手ほどきの盤。星: ゆっくり 1・本番 2・本番を 1 回目で 3
import { DOJO_BOARDS } from './dojo-data.js';
import { STORY_TUTORIAL, STAIRS } from './tutorial.js';
import { emptyGrid } from './tsunagu.js';
import { fillFromRows, BOTTOM, TOP } from './naraberu.js';

const L = { '.': 0, R: 1, G: 2, B: 3, Y: 4, P: 5 };
const tsGrid = rows => { const g = emptyGrid(); rows.forEach((r, k) => { g[13 - rows.length + k] = [...r].map(c => L[c]); }); return g; };
const has = (ev, type, f = () => true) => ev.some(e => e.type === type && f(e));
const NO_LAND = { tsunaguLandSec: 999, naraberuLandSec: 999 };

// 回す手（右回り 1・2、左回り 1）→ 動かす → 落とす
const rotDemo = rot => (rot === 3 ? [{ act: 'rotateL' }] : Array.from({ length: rot }, () => ({ act: 'rotate' })));
function genT(id, title, o = {}) {
  const d = DOJO_BOARDS[id], n = d.want.n;
  const goal = d.want.kind === 'chain' ? (b, ev) => has(ev, 'pop', e => e.chain >= n) : (b, ev) => has(ev, 'pop', e => e.chain === 1 && e.n >= 4 * n);
  return {
    id, title, line: d.want.kind === 'chain' ? 'dojo.tchain' : 'dojo.ttwo', vars: { n }, pieces: 1,
    setup(b) { b.grid = tsGrid(d.rows); b.piece = { x: 2, y: 1, rot: 0, a: L[d.piece[0]], b: L[d.piece[1]] }; b.next = [{ a: 4, b: 3 }, { a: 2, b: 1 }]; },
    goal, demo: [...rotDemo(d.rot), { act: 'aim', col: d.x }, { act: 'drop' }], ...o,
  };
}
function genN(id, title, o = {}) {
  const d = DOJO_BOARDS[id], n = d.want.n;
  const goal = d.want.kind === 'chain' ? (b, ev) => has(ev, 'pop', e => e.chain >= n) : (b, ev) => has(ev, 'pop', e => e.chain === 1 && e.n >= n);
  return {
    id, title, line: d.want.kind === 'chain' ? 'dojo.nchain' : 'dojo.ncombo', vars: { n }, waitMs: 2600 + n * 900,
    setup(b) { fillFromRows(b, d.rows); b.cursor = { x: 2, y: BOTTOM - 1 }; },
    goal, demo: [{ act: 'swap', x: d.x, row: d.row, grab: 'right' }], ...o,
  };
}
const from = (st, o) => ({ ...st, ...o });
const stepOf = (list, id) => list.find(s => s.id === id);
const mirrorT = rows => rows.map(r => [...r].reverse().join(''));

export const DOJO = {
  tsunagu: [
    genT('t-c2a', 'dojo.title.chain'), genT('t-c2b', 'dojo.title.chain'), genT('t-two', 'dojo.title.two'),
    from(STAIRS.tsunagu, { id: 't-stairs', title: 'dojo.title.stairs', vars: { n: 3 }, pieces: 1 }),
    genT('t-c3a', 'dojo.title.chain'),
    from(stepOf(STORY_TUTORIAL.gapT, 'gap'), { id: 't-gap1', title: 'dojo.title.gap', vars: {} }),
    {
      ...stepOf(STORY_TUTORIAL.gapT, 'gap'), id: 't-gap2', title: 'dojo.title.gap', vars: {}, line: 'dojo.tgap2',
      setup(b) { b.grid = tsGrid(mirrorT(['GG....', 'RRR...'])); b.piece = { x: 2, y: 1, rot: 0, a: 1, b: 3 }; b.next = [{ a: 2, b: 2 }, { a: 3, b: 3 }]; },
      demo: [{ act: 'aim', col: 2 }, { act: 'drop' }, { act: 'aim', col: 3 }, { act: 'drop' }],
    },
    genT('t-off', 'dojo.title.offset', { line: 'dojo.toff', pending: 8, cfg: NO_LAND, goal: (b, ev) => has(ev, 'attack', e => e.offset > 0 && e.chain >= 2) }),
    genT('t-c4', 'dojo.title.chain'), genT('t-c5', 'dojo.title.chain'),
    from(stepOf(STORY_TUTORIAL.tsunagu, 'bigchain'), { id: 't-master', title: 'dojo.title.master', line: 'dojo.tmaster', vars: { n: 5 }, showcase: false, pieces: 1 }),
  ],
  naraberu: [
    genN('n-c2a', 'dojo.title.chain'), genN('n-c2b', 'dojo.title.chain'), genN('n-x4', 'dojo.title.combo'),
    from(STAIRS.naraberu, { id: 'n-stairs', title: 'dojo.title.stairs', vars: { n: 3 } }),
    genN('n-c3a', 'dojo.title.chain'), genN('n-x5', 'dojo.title.combo'),
    from(stepOf(STORY_TUTORIAL.gapN, 'gap'), { id: 'n-gap1', title: 'dojo.title.gap', vars: {} }),
    {
      ...stepOf(STORY_TUTORIAL.gapN, 'gap'), id: 'n-gap2', title: 'dojo.title.gap', vars: {}, line: 'dojo.ngap2',
      setup(b) { fillFromRows(b, ['...G..', '...G..', '..GRRR']); b.cursor = { x: 2, y: BOTTOM }; },
      demo: [{ act: 'gapswap', x: 2, row: 12, grab: 'left' }],
    },
    genN('n-off', 'dojo.title.offset', { line: 'dojo.noff', pending: 10, cfg: NO_LAND, goal: (b, ev) => has(ev, 'attack', e => e.offset > 0 && e.chain >= 2) }),
    genN('n-c4', 'dojo.title.chain'),
  ],
};
export const DOJO_KIND = { tsunagu: 'tsunagu', naraberu: 'naraberu' };
// 段（4 つ）: 連鎖の段・打ち返しの段・間の段・達人の段
export const TIER = { tsunagu: [1, 1, 1, 2, 2, 3, 3, 3, 4, 4, 4], naraberu: [1, 1, 1, 2, 2, 2, 3, 3, 3, 4] };
export const dojoById = id => [...DOJO.tsunagu, ...DOJO.naraberu].find(d => d.id === id) || null;

// 星: ゆっくりで 1、本番で 2、本番を 1 回目で 3（auto は前の お手本の自動。いまは常に false）
export function starsFor({ speed, misses, auto }) { return speed === 'slow' ? 1 : misses === 0 && !auto ? 3 : 2; }
// 開いている題: 1 題目と、前の題に星が 1 つ以上ある題
export const isOpen = (stars, kind, i) => i === 0 || (stars[DOJO[kind][i - 1].id] || 0) >= 1;

// ---- 稽古の記録（tn-more-v1）: 星 ----
export const MORE_KEY = 'tn-more-v1';
export function loadMore(store) {
  let o = null;
  try { o = JSON.parse(store.getItem(MORE_KEY) || 'null'); } catch { o = null; }
  const dojo = {};
  if (o && typeof o === 'object' && o.dojo && typeof o.dojo === 'object') for (const [k, v] of Object.entries(o.dojo)) if (dojoById(k) && Number.isInteger(v) && v >= 1 && v <= 3) dojo[k] = v;
  const out = { v: 1, dojo };
  if (o && typeof o === 'object') {
    const d = o.daily;
    if (d && typeof d === 'object' && typeof d.key === 'string' && Array.isArray(d.done) && d.done.length === 3) {
      const c = d.count && typeof d.count === 'object' ? d.count : {};
      out.daily = { key: d.key, done: d.done.map(v => v === true), count: { offset: Number.isFinite(c.offset) ? c.offset : 0, wins: Number.isFinite(c.wins) ? c.wins : 0 } };
    }
    if (Number.isInteger(o.streak) && o.streak >= 0) out.streak = o.streak;
    if (typeof o.last === 'string') out.last = o.last;
    if (Number.isInteger(o.climbBest) && o.climbBest >= 0 && o.climbBest <= 12) out.climbBest = o.climbBest;
  }
  return out;
}
export function saveMore(store, m) { try { store.setItem(MORE_KEY, JSON.stringify(m)); } catch { /* 保存できなくても遊べる */ } }
export const recordDojo = (m, id, stars) => ({ ...m, dojo: { ...m.dojo, [id]: Math.max(m.dojo[id] || 0, stars) } });
export { TOP };
