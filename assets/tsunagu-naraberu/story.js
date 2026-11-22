// 物語モード: 話のデータと、進み（どこまで勝ったか・何回負けたか）の読み書き。DOM は使わない。
// 会話の文は辞書（text-*.js の story.<話>.<場面>.<番号>）。Line = { who: キャラ, expr: 表情, key: 辞書のキー }
// M1 は 1 話・2 話だけ（設計書 5.2・5.3。残りは M2）
import { GARBAGE } from './tsunagu.js';

const line = (who, expr, key) => ({ who, expr, key });
const lines = (id, part, specs) => specs.map(([who, expr], i) => line(who, expr, `story.${id}.${part}.${i}`));

// すずの「いたずら」: 人の盤の下 2 段におじゃまを 6 つ（組が出てくる 3 列目・4 列目は空ける）
function suzuPrank(board) {
  const g = board.grid;
  for (const [x, y] of [[0, 12], [1, 12], [4, 12], [5, 12], [0, 11], [5, 11]]) g[y][x] = GARBAGE;
}

export const STORY = [
  {
    id: 's1', hero: 'hinata', opp: 'momo', heroKind: 'tsunagu', oppKind: 'tsunagu', level: 'はじめて',
    intro: lines('s1', 'intro', [['hinata', 'attack'], ['momo', 'happy']]),
    tutorial: 'tsunagu',
    preMatch: lines('s1', 'pre', [['momo', 'happy'], ['hinata', 'attack']]),
    outroWin: lines('s1', 'win', [['momo', 'happy'], ['hinata', 'win']]),
    tipsKey: 'tip.story.s1',
  },
  {
    id: 's2', hero: 'hinata', opp: 'suzu', heroKind: 'tsunagu', oppKind: 'naraberu', level: 'かんたん',
    intro: lines('s2', 'intro', [['suzu', 'happy'], ['hinata', 'attack'], ['suzu', 'win']]),
    preMatch: lines('s2', 'pre', [['suzu', 'happy'], ['hinata', 'ouch']]),
    outroWin: lines('s2', 'win', [['suzu', 'lose'], ['hinata', 'pinch']]),
    tipsKey: 'tip.story.s2',
    setup: suzuPrank,
  },
];

export const STORY_KEY = 'tn-story-v1';
const IDS = STORY.map(s => s.id);
const fresh = () => ({ v: 1, current: IDS[0], cleared: [], losses: {}, skipped: [] });

// 壊れた値・無い・知らない話 → 新しい進み
export function loadStory(store) {
  let p = null;
  try { p = JSON.parse(store.getItem(STORY_KEY) || 'null'); } catch { p = null; }
  if (!p || typeof p !== 'object' || p.v !== 1 || !IDS.includes(p.current)) return fresh();
  const ids = a => (Array.isArray(a) ? a.filter(id => IDS.includes(id)) : []);
  const losses = {};
  if (p.losses && typeof p.losses === 'object') for (const id of IDS) if (Number.isFinite(p.losses[id])) losses[id] = p.losses[id];
  return { v: 1, current: p.current, cleared: ids(p.cleared), losses, skipped: ids(p.skipped) };
}

export function saveStory(store, p) {
  try { store.setItem(STORY_KEY, JSON.stringify(p)); } catch { /* 保存できなくても遊べる */ }
}

export const nextStageId = id => IDS[IDS.indexOf(id) + 1] ?? null;
const addOnce = (list, id) => (list.includes(id) ? list.slice() : [...list, id]);

export function startStage(p, id) { return { ...p, current: id }; }

export function recordStage(p, id, result) {
  if (result === 'win') return { ...p, cleared: addOnce(p.cleared, id), current: nextStageId(id) ?? id };
  return { ...p, losses: { ...p.losses, [id]: (p.losses[id] || 0) + 1 } };
}

export function skipStage(p, id) { return { ...p, skipped: addOnce(p.skipped, id), current: nextStageId(id) ?? id }; }

// 同じ話で 2 回負けたら手加減 1 段、3 回でとばせる（設計書 5.4）
export const assistFor = (p, id) => ((p.losses[id] || 0) >= 2 ? 1 : 0);
export const canSkip = (p, id) => (p.losses[id] || 0) >= 3;

// 初めての人（物語の進みも設定も無い）は題名画面を出さずに 1 話へ
export function isFresh(store) {
  try { return !store.getItem(STORY_KEY) && !store.getItem('tn-settings-v2'); } catch { return true; }
}

export const stageById = id => STORY.find(s => s.id === id) || null;
