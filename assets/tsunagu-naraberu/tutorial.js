// あそびかた（チュートリアル）: 派ごとに、用意した盤面で課題を出し、できたら次へ進む。
// 各課題: {title, text, textMobile?, cfg?, pending?, setup(board), goal(board, events)}。events は課題を始めてからの出来事。
// pending: 始めから出しておく自分への予告（受ける側の単位）。相殺の課題で使う
import { emptyGrid } from './tsunagu.js';
import { fillFromRows, BOTTOM, COLS } from './naraberu.js';
import { t, hasKey } from './i18n.js';

const R = 1, G = 2, B = 3, GARB = 6;
const T = s => [...s].map(ch => ({ '.': 0, R, G, B, Y: 4, P: 5, O: GARB }[ch]));
function tsGrid(rows) { // 下詰め（最後の文字列が y=12）
  const g = emptyGrid();
  rows.forEach((r, k) => { g[13 - rows.length + k] = T(r); });
  return g;
}
const has = (ev, type, f = () => true) => ev.some(e => e.type === type && f(e));
const garbageCount = b => b.grid.flat().filter(v => v === GARB).length;

export const TUTORIALS = {
  tsunagu: [
    {
      setup(b) { b.grid = emptyGrid(); b.piece = { x: 2, y: 1, rot: 0, a: R, b: G }; },
      goal: (b, ev) => has(ev, 'lock') && b.grid.some((r, y) => y >= 1 && r[0] !== 0),
    },
    {
      setup(b) { b.grid = tsGrid(['RRR...']); b.piece = { x: 2, y: 1, rot: 0, a: R, b: R }; },
      goal: (b, ev) => has(ev, 'pop'),
    },
    {
      setup(b) { b.grid = tsGrid(['.R....', 'RR.GGG']); b.piece = { x: 2, y: 1, rot: 0, a: R, b: G }; },
      goal: (b, ev) => has(ev, 'pop', e => e.chain >= 2),
    },
    {
      setup(b) { b.grid = tsGrid(['RRR.O.']); b.piece = { x: 2, y: 1, rot: 0, a: R, b: R }; b.__tutG = garbageCount(b); },
      goal: (b, ev) => has(ev, 'pop') && garbageCount(b) < (b.__tutG ?? 1),
    },
    {
      cfg: { tsunaguLandSec: 999 },
      pending: 6,
      setup(b) { b.grid = tsGrid(['RRR...']); b.piece = { x: 2, y: 1, rot: 0, a: R, b: R }; },
      goal: (b, ev) => has(ev, 'attack', e => e.offset > 0),
    },
  ],
  naraberu: [
    {
      setup(b) { fillFromRows(b, ['GB....', 'YPGBYP']); b.cursor = { x: 0, y: BOTTOM - 1 }; },
      goal: (b, ev) => has(ev, 'swap'),
    },
    {
      setup(b) { fillFromRows(b, ['RR.R..', 'GBYGBY']); b.cursor = { x: 2, y: BOTTOM - 1 }; },
      goal: (b, ev) => has(ev, 'pop'),
    },
    {
      setup(b) { fillFromRows(b, ['..G...', 'GGRR.R', 'BYPBYP']); b.cursor = { x: 4, y: BOTTOM - 1 }; },
      goal: (b, ev) => has(ev, 'pop', e => e.chain >= 2),
    },
    {
      cfg: { naraberuHoverFrames: 45 },
      setup(b) { fillFromRows(b, ['..G...', '..G...', 'RRRG..']); b.cursor = { x: 2, y: BOTTOM }; },
      goal: (b, ev) => has(ev, 'pop', e => e.chain >= 2),
    },
    {
      setup(b) { fillFromRows(b, ['GBYGBY']); b.cursor = { x: 2, y: BOTTOM - 1 }; b.__tutRc = b.riseCount; },
      goal: b => b.riseCount - (b.__tutRc ?? 0) >= 2,
    },
    {
      cfg: { naraberuLandSec: 999 },
      pending: 6,
      setup(b) { fillFromRows(b, ['..G...', 'GGRR.R', 'BYPBYP']); b.cursor = { x: 4, y: BOTTOM - 1 }; },
      goal: (b, ev) => has(ev, 'attack', e => e.offset > 0),
    },
  ],
};

// 課題の文（題・文・スマホ用の文）は辞書の tut.<派>.<番号>.* から、今の言語で返す
for (const [kind, steps] of Object.entries(TUTORIALS)) {
  steps.forEach((step, i) => {
    const k = `tut.${kind}.${i}`;
    Object.defineProperties(step, {
      title: { get: () => t(`${k}.title`), enumerable: true },
      text: { get: () => t(`${k}.text`), enumerable: true },
      textMobile: { get: () => (hasKey(`${k}.textMobile`) ? t(`${k}.textMobile`) : undefined), enumerable: true },
    });
  });
}

// チュートリアルの盤の設定: 勝手にせり上がらない（せり上げの課題は手動だけで動かす）
export function tutorialCfg(cfg, kind, step) {
  return { ...cfg, naraberuRiseStartSec: 1e6, naraberuRiseEndSec: 1e6, ...(step && step.cfg) };
}

export { COLS };
