// 長く遊ぶ: 十二段のぼり（勝ち抜き）と、毎日の約束（日付で決まる 3 つ）。DOM を使わない。記録は tn-more-v1（dojo.js の loadMore と同じ箱）
import { createRng } from './rng.js';
import { DOJO } from './dojo.js';

// ---- 十二段のぼり: 1 段ごとに相手・段・仕掛けが強くなる。負けると灯が 1 つ消え、3 つ消えたら終わり ----
export const CLIMB_LIVES = 3;
const LEVEL_AT = ['かんたん', 'かんたん', 'かんたん', 'やさしい', 'やさしい', 'やさしい', 'ふつう', 'ふつう', 'ふつう', 'つよい', 'つよい', 'おに'];
const GIMMICKS = [null, { low: 1 }, { fill: 4 }, { shield: { chain: 2, open: 10 } }, 'rush', { low: 2 }];
// floor: 1〜12。seed: のぼり 1 回ごとの種。roster: 相手にできるキャラ（自分は除く）
export function climbFloor(floor, seed, roster, me) {
  const rng = createRng(seed * 97 + floor * 13);
  const opps = roster.filter(c => c.id !== me);
  const opp = opps[rng.int(opps.length)];
  const g = floor <= 2 ? null : GIMMICKS[rng.int(GIMMICKS.length)];
  return {
    floor, opp: opp.id, oppKind: opp.faction, level: LEVEL_AT[floor - 1],
    rules: g && g !== 'rush' ? g : {}, cfg: g === 'rush' ? { openingSec: 25, feverStartSec: 50 } : null, gimmick: g === 'rush' ? 'rush' : g ? Object.keys(g)[0] : 'none',
  };
}
export const newClimb = seed => ({ seed, floor: 1, lives: CLIMB_LIVES, done: false });
// 報酬つき広告で続ける（2026-11-28、一筆花火 2 の「広告を見て続ける」と同じ）: 灯が尽きて終わったときだけ、1 回ののぼりにつき 1 回。灯 1 つで同じ段から
export const canRevive = c => !!c && c.done && !c.top && !c.revived;
export const climbRevive = c => ({ ...c, lives: 1, done: false, top: false, revived: true });
// 試合の結果で進める（勝ち→次の段、12 段で頂上。負け→灯が 1 つ消える）
export function climbAfter(c, won) {
  if (won) return c.floor >= 12 ? { ...c, done: true, top: true } : { ...c, floor: c.floor + 1 };
  const lives = c.lives - 1;
  return lives <= 0 ? { ...c, lives: 0, done: true, top: false } : { ...c, lives };
}

// ---- 毎日の約束 ----
export const dateKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const seedOf = key => [...key].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
// その日の 3 つ: 稽古 1 題・CPU に勝つ（段とキャラ）・数の課題（連鎖・相殺・試合の数）
export function dailyTasks(key) {
  const rng = createRng(seedOf(key));
  const kind = rng.int(2) ? 'tsunagu' : 'naraberu';
  const pool = DOJO[kind].slice(0, 6);
  const trial = pool[rng.int(pool.length)];
  const level = ['かんたん', 'やさしい', 'ふつう'][rng.int(3)];
  const nums = [{ type: 'chain', n: 3 + rng.int(2) }, { type: 'offset', n: 3 + rng.int(3) }, { type: 'wins', n: 2 }];
  return [{ type: 'dojo', kind, id: trial.id, title: trial.title, vars: trial.vars }, { type: 'cpu', level }, nums[rng.int(nums.length)]];
}
// 記録（more.daily = { key, done: [false×3], count: {chain, offset, wins} }、more.streak・more.last）
export function dailyOf(more, key) {
  const d = more.daily && more.daily.key === key ? more.daily : { key, done: [false, false, false], count: { offset: 0, wins: 0 } };
  return { ...d, done: d.done.slice(), count: { ...d.count } };
}
// 出来事を足す。ev: {type:'dojo', id} | {type:'win', level, levelIndex, maxChain, offsets} 。返り値: 新しい more と、いま全部果たしたか
const LEVEL_ORDER = ['かんたん', 'やさしい', 'ふつう', 'つよい', 'おに'];
export function dailyRecord(more, key, ev) {
  const tasks = dailyTasks(key), d = dailyOf(more, key), before = d.done.every(Boolean);
  tasks.forEach((tk, i) => {
    if (d.done[i]) return;
    if (tk.type === 'dojo' && ev.type === 'dojo' && ev.id === tk.id) d.done[i] = true;
    if (tk.type === 'cpu' && ev.type === 'win' && LEVEL_ORDER.indexOf(ev.level) >= LEVEL_ORDER.indexOf(tk.level)) d.done[i] = true;
    if (ev.type === 'win' || ev.type === 'match') {
      if (tk.type === 'chain' && (ev.maxChain || 0) >= tk.n) d.done[i] = true;
      if (tk.type === 'offset') { d.count.offset += ev.offsets || 0; if (d.count.offset >= tk.n) d.done[i] = true; }
      if (tk.type === 'wins' && ev.type === 'win') { d.count.wins++; if (d.count.wins >= tk.n) d.done[i] = true; }
    }
  });
  const now = d.done.every(Boolean), fresh = now && !before;
  let { streak = 0, last = null } = more;
  if (fresh) { streak = last && dayAfter(last) === key ? streak + 1 : 1; last = key; }
  return { more: { ...more, daily: d, streak, last }, fresh };
}
function dayAfter(key) { const [y, m, d] = key.split('-').map(Number); return dateKey(new Date(y, m - 1, d + 1)); }
// 続いた日数（昨日か今日に果たしていなければ 0）
export function streakNow(more, key) {
  if (!more.last) return 0;
  return more.last === key || dayAfter(more.last) === key ? more.streak || 0 : 0;
}
