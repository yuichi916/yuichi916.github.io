// 物語モード「あと十二段」: 主人公ごとの道すじ（ひなた h1〜h12／りん r1〜r12）の話のデータと、進みの読み書き。DOM は使わない。
// 会話と題は台本（script/story.txt → story-script.js と辞書の story.*）。設計: docs/superpowers/specs/2026-11-26-tsunarabe-twelve-steps-design.md
import { GARBAGE } from './tsunagu.js';
import { TOP, BOTTOM, COLS as NCOLS } from './naraberu.js';
import { CFG, cpuAtkOf } from './config.js';
import { SCRIPT } from './story-script.js';

// 話の CPU の攻撃: 段の補正（config の atk）に、話ごとの倍率 atk（無ければ 1）をかける。
// 段そのもの（CPU 戦・CPU どうしの釣り合い）は変えずに、その話だけを人の代わりの勝率に合わせるつまみ
export function stageCpuAtk(st) { return cpuAtkOf(st.oppKind, st.level) * (st.atk ?? 1); }

// 話の手助け（match の helps の人の側）。1 話だけは最初から: 盤があふれても 2 回まで助かる・開幕の弱めなし・消すたびに相手へ届く・時間で強くなる。
// 2・3 話は助けと少しの攻撃だけ。そこへ、負けた回数の手加減（assistFor の 1・2 段）を足す。届く量 clearCells は「相手に届くマスの数」で書き、相手の派の変換率で D に直す
const ASSIST = [null, { rescue: 1, clearCells: 0.5 }, { rescue: 2, clearCells: 1 }];
export function stageHelp(st, assist = 0) {
  const h = st.help || null, a = ASSIST[assist];
  if (!h && !a) return null;
  const cells = ((h && h.clearCells) || 0) + (a ? a.clearCells : 0);
  return {
    rescue: ((h && h.rescue) || 0) + (a ? a.rescue : 0),
    opening: !!a || (h && h.opening === false) ? false : undefined,
    clear: cells / (st.oppKind === 'tsunagu' ? CFG.convT : CFG.convN),
    boost: (h && h.boost) || [],
  };
}

// 灰が降ったあとの盤: 人の盤の下 2 段におじゃまを 6 つ（組が出てくる 3 列目・4 列目は空ける）
function fallenGray(board) {
  const g = board.grid;
  for (const [x, y] of [[0, 12], [1, 12], [4, 12], [5, 12], [0, 11], [5, 11]]) g[y][x] = GARBAGE;
}

export const ROUTES = ['hinata', 'rin'];
const HERO = { hinata: { hero: 'hinata', heroKind: 'tsunagu' }, rin: { hero: 'rin', heroKind: 'naraberu' } };

// 話: opp 相手、level・atk 相手の段と攻撃の倍率、help 手助け、bg 試合の背景、cfg その試合だけの決まりの数、setup 盤の仕込み、
// rules 仕掛け（match・render・app が読む）: flip 相手の盤がさかさ／breakSec 雲が割れる秒／fill 始めから積む段／shield 小さい攻撃をはね返す盾／
// slow 連鎖の間だけ時間がゆっくり／low 空が低い（使える段が減る）／coop 共闘。
// 新しい仕掛けは 1 話に 1 つずつ（2026-11-28 C2）: 盾は 8 話で単独（8 話の「早くから激しい」は外した）→ 10 話で空が低いと組み合わせる。6 話の時計番は ゆっくり だけ
const stage = (route, id, o) => ({
  id, route, ...HERO[route], help: null, rules: {}, tipsKey: `tip.story.${id}`, title: SCRIPT[id].title,
  intro: SCRIPT[id].intro, preMatch: SCRIPT[id].pre || [], mid: SCRIPT[id].mid || null, honki: SCRIPT[id].honki || null, outroWin: SCRIPT[id].win, ...o,
});
const BOOST = [[40, 1.5], [70, 2.2], [100, 3]];
const LONG_WARN = { tsunaguLandSec: 6, naraberuLandSec: 6 };   // 予告が長い（打ち消し合いになりやすい）

export const STORY = {
  hinata: [
    ['h1', { opp: 'momo', oppKind: 'tsunagu', level: 'はじめて', bg: 'akane_roof', tutorial: 'tsunagu', help: { rescue: 2, opening: false, clearCells: 2, boost: BOOST } }],
    ['h2', { opp: 'suzu', oppKind: 'naraberu', level: 'かんたん', bg: 'akane_roof', help: { rescue: 1, clearCells: 0.8 }, setup: fallenGray, shade: true, rules: { flip: true } }],
    ['h3', { opp: 'rin', oppKind: 'naraberu', level: 'やさしい', atk: 0.7, bg: 'akane_roof', tutorial: 'chain2T', help: { rescue: 1, clearCells: 1 }, shade: true, rules: { flip: true } }],
    ['h4', { opp: 'rin', oppKind: 'naraberu', level: 'やさしい', atk: 0.85, bg: 'akane_roof', breakBg: 'sky_break_asagi', help: { rescue: 2, clearCells: 1.2 }, shade: true, rules: { flip: true, breakSec: 35 } }],
    ['h5', { opp: 'yuiN', oppKind: 'naraberu', level: 'やさしい', atk: 1, bg: 'awai_shop', help: { rescue: 2, clearCells: 1.2 }, rules: { fill: 4 } }],
    ['h6', { opp: 'komaT', oppKind: 'tsunagu', level: 'かんたん', atk: 0.9, bg: 'awai_clock', tutorial: 'gapT', help: { rescue: 2, clearCells: 0 }, rules: { slow: 0.4 } }],
    ['h7', { opp: 'rin', oppKind: 'naraberu', level: 'やさしい', atk: 1.1, bg: 'awai_bridge', help: { rescue: 2, clearCells: 1 }, cfg: LONG_WARN }],
    ['h8', { opp: 'suzu', oppKind: 'naraberu', level: 'ふつう', atk: 0.8, bg: 'awai_bridge', help: { rescue: 2, clearCells: 1 }, rules: { shield: { chain: 2, open: 8 } } }],
    ['h9', { opp: 'momo', oppKind: 'tsunagu', level: 'かんたん', atk: 0.95, bg: 'akane_dusk', help: { rescue: 2, clearCells: 1 }, rules: { low: 2 } }],
    ['h10', { opp: 'akari', oppKind: 'tsunagu', level: 'やさしい', atk: 0.45, bg: 'akane_home', help: { rescue: 2, clearCells: 0.5 }, rules: { shield: { chain: 2, open: 12 }, low: 1 } }],
    ['h11', { opp: 'nanashiN', ally: 'rin', oppKind: 'naraberu', level: 'ふつう', atk: 1, bg: 'bridge_star', help: { rescue: 2, clearCells: 0 }, rules: { coop: { hp: 150, power: 0.55 } } }],
    ['h12', { opp: 'nanashiT', oppKind: 'tsunagu', level: 'かんたん', atk: 0.42, honkiLevel: 'やさしい', honkiAtk: 0.9, bg: 'gray_storm', help: { rescue: 2, clearCells: 1.5 }, rules: { low: 2 } }],
  ].map(([id, o]) => stage('hinata', id, o)),
  rin: [
    ['r1', { opp: 'suzu', oppKind: 'naraberu', level: 'はじめて', bg: 'asagi_tide', tutorial: 'naraberu', help: { rescue: 2, opening: false, clearCells: 1.5, boost: BOOST } }],
    ['r2', { opp: 'momo', oppKind: 'tsunagu', level: 'かんたん', atk: 0.75, bg: 'asagi_town', tutorial: 'raise', help: { rescue: 1, clearCells: 1.5 }, shade: true, rules: { flip: true } }],
    ['r3', { opp: 'hinata', oppKind: 'tsunagu', level: 'やさしい', atk: 0.75, bg: 'asagi_tide', tutorial: 'chain2N', help: { rescue: 2, clearCells: 1.5 }, shade: true, rules: { flip: true } }],
    ['r4', { opp: 'hinata', oppKind: 'tsunagu', level: 'やさしい', atk: 0.85, bg: 'asagi_tide', breakBg: 'sky_break_akane', help: { rescue: 2, clearCells: 1.5 }, shade: true, rules: { flip: true, breakSec: 35 } }],
    ['r5', { opp: 'yuiT', oppKind: 'tsunagu', level: 'やさしい', atk: 1, bg: 'awai_shop', help: { rescue: 2, clearCells: 1.5 }, rules: { fill: 4 } }],
    ['r6', { opp: 'komaN', oppKind: 'naraberu', level: 'かんたん', atk: 1, bg: 'awai_clock', tutorial: 'gapN', help: { rescue: 2, clearCells: 0 }, rules: { slow: 0.4 } }],
    ['r7', { opp: 'hinata', oppKind: 'tsunagu', level: 'やさしい', atk: 1.1, bg: 'awai_bridge', help: { rescue: 2, clearCells: 1.2 }, cfg: LONG_WARN }],
    ['r8', { opp: 'momo', oppKind: 'tsunagu', level: 'ふつう', atk: 0.8, bg: 'awai_bridge', help: { rescue: 2, clearCells: 1.2 }, rules: { shield: { chain: 2, open: 8 } } }],
    ['r9', { opp: 'suzu', oppKind: 'naraberu', level: 'ふつう', atk: 1, bg: 'asagi_town', help: { rescue: 2, clearCells: 1 }, rules: { low: 2 } }],
    ['r10', { opp: 'shizuku', oppKind: 'naraberu', level: 'ふつう', atk: 1, bg: 'asagi_attic', help: { rescue: 2, clearCells: 0 }, rules: { shield: { chain: 2, open: 10 }, low: 2 } }],
    ['r11', { opp: 'nanashiT', ally: 'hinata', oppKind: 'tsunagu', level: 'ふつう', atk: 1, bg: 'bridge_star', help: { rescue: 2, clearCells: 0 }, rules: { coop: { hp: 180, power: 0.85 } } }],
    ['r12', { opp: 'nanashiN', oppKind: 'naraberu', level: 'ふつう', atk: 1.15, honkiLevel: 'ふつう', honkiAtk: 2.1, bg: 'gray_storm', help: { rescue: 2, clearCells: 1.2 }, rules: { low: 2 } }],
  ].map(([id, o]) => stage('rin', id, o)),
};

// 結末（場面の並び）: 片方だけ終えた・両方を終えた（一度だけ）。おまけの一戦は両方を終えてから
export const ENDINGS = Object.fromEntries(['hinata', 'rin', 'true'].map(k => [k, [SCRIPT[`end.${k}`].s0, SCRIPT[`end.${k}`].s1]]));
export const BONUS = { id: 'bonus', title: SCRIPT.bonus.title, intro: SCRIPT.bonus.intro, outroWin: SCRIPT.bonus.win, bg: 'bridge_star', level: 'ふつう' };

export const STORY_KEY = 'tn-story-v3';
const OLD_KEYS = ['tn-story-v2', 'tn-story-v1'];
export const stagesOf = route => STORY[route];
const ALL = ROUTES.flatMap(stagesOf);
const IDS = Object.fromEntries(ROUTES.map(r => [r, stagesOf(r).map(s => s.id)]));
export const stageById = id => ALL.find(s => s.id === id) || null;
export const routeOf = id => (stageById(id) ? stageById(id).route : null);
export const nextStageId = (route, id) => IDS[route][IDS[route].indexOf(id) + 1] ?? null;
export const stageIndex = id => (routeOf(id) ? IDS[routeOf(id)].indexOf(id) : -1);
// 何章の何話か（章 1〜3、話 1〜12）
export const chapterOf = id => { const i = stageIndex(id); return i < 0 ? null : { chapter: Math.floor(i / 4) + 1, n: i + 1 }; };

// はかり塔の段: その場面の合図（!steps 前 後）から。話を終えたところの段（99 は、ひらいた空）
const stepsIn = list => (list || []).filter(e => e.cue === 'steps').map(e => Number(e.a[1]));
export function stepsAfter(id) {
  let now = 12;
  for (const st of stagesOf(routeOf(id))) {
    for (const v of [...stepsIn(st.intro), ...stepsIn(st.outroWin)]) now = v;
    if (st.id === id) break;
  }
  return now;
}
// その道すじで、いま何段か（終えたいちばん先の話まで。何も終えていなければ 12）
export function stepsNow(p, route) {
  const done = IDS[route].filter(id => p.routes[route].cleared.includes(id) || p.routes[route].skipped.includes(id));
  return done.length ? stepsAfter(done[done.length - 1]) : 12;
}

const KEEPABLE = ['koma', 'yui', 'elders'];
const freshRoute = route => ({ current: IDS[route][0], cleared: [], losses: {}, skipped: [], done: false, strong: false });
const fresh = () => ({ v: 3, last: null, seenTrue: false, bonus: false, legacyYui: false, kept: [], routes: Object.fromEntries(ROUTES.map(r => [r, freshRoute(r)])) });

// 道すじ 1 つ分の保存を確かめて直す（知らない話・壊れた値は捨てる）
function cleanRoute(route, o) {
  if (!o || typeof o !== 'object' || !IDS[route].includes(o.current)) return null;
  const ids = a => (Array.isArray(a) ? [...new Set(a.filter(id => IDS[route].includes(id)))] : []);
  const losses = {};
  if (o.losses && typeof o.losses === 'object') for (const id of IDS[route]) if (Number.isFinite(o.losses[id]) && o.losses[id] >= 1) losses[id] = Math.floor(o.losses[id]);
  const cleared = ids(o.cleared), skipped = ids(o.skipped), last = IDS[route][IDS[route].length - 1];
  const done = o.done === true && (cleared.includes(last) || skipped.includes(last));
  return { current: o.current, cleared, losses, skipped, done, strong: o.strong === true };
}

const parse = (store, key) => { try { return JSON.parse(store.getItem(key) || 'null'); } catch { return null; } };

// 前の物語（v1・v2）の保存: 新しい物語は始めから。前の物語を終えていた人は、ユイが使えるまま
function fromOld(store) {
  const old = parse(store, 'tn-story-v2');
  const done = !!old && typeof old === 'object' && !!old.routes && typeof old.routes === 'object' && ROUTES.every(r => old.routes[r] && old.routes[r].done === true);
  return { ...fresh(), legacyYui: done };
}

export function loadStory(store) {
  const o = parse(store, STORY_KEY);
  if (o && typeof o === 'object' && o.v === 3 && o.routes && typeof o.routes === 'object') {
    const routes = {};
    for (const r of ROUTES) routes[r] = cleanRoute(r, o.routes[r]) || freshRoute(r);   // 壊れているのが片方だけなら、もう片方は残す
    const kept = Array.isArray(o.kept) ? [...new Set(o.kept.filter(k => KEEPABLE.includes(k)))] : [];
    return { v: 3, last: ROUTES.includes(o.last) ? o.last : null, seenTrue: o.seenTrue === true, bonus: o.bonus === true, legacyYui: o.legacyYui === true, kept, routes };
  }
  if (o) return fresh();
  return fromOld(store);
}

// 物語をはじめからにする: 進みは消すが、使えるようになった人はそのまま（設定の「物語をはじめから」の注のとおり）
export const resetStory = p => { const u = unlocks(p); return { ...fresh(), legacyYui: p.legacyYui === true || u.has('yui'), kept: [...u] }; };

export function saveStory(store, p) {
  try { store.setItem(STORY_KEY, JSON.stringify(p)); } catch { /* 保存できなくても遊べる */ }
}

const withRoute = (p, route, f) => ({ ...p, last: route, routes: { ...p.routes, [route]: f(p.routes[route]) } });
const addOnce = (list, id) => (list.includes(id) ? list.slice() : [...list, id]);

// 栞（つづきから）は先へだけ動く。地図から前の話を遊び直しても、いちばん先の話は閉じない
const later = (route, a, b) => (IDS[route].indexOf(b) > IDS[route].indexOf(a) ? b : a);
export function startStage(p, route, id) { return withRoute(p, route, r => ({ ...r, current: later(route, r.current, id) })); }

// 1 話を、助けられず・負けずに、この秒数かからず勝った人は「うまい人」（人の代わりでは ふつうの人以上の 9 割強、はじめての人の 3% 未満）
export const FAST_WIN_SEC = 45;

// 勝ち → 次の話へ（終章 2 戦目なら done）。負け → 負けの回数（うまい人の印は消える）。引き分けは数えない（もう一回）
// info: { sec: 試合の秒, rescued: 使った助けの回数 }
export function recordStage(p, route, id, result, info = {}) {
  if (result === 'win') {
    return withRoute(p, route, r => {
      const next = nextStageId(route, id);
      const fast = id === IDS[route][0] && !r.losses[id] && info.rescued === 0 && info.sec < FAST_WIN_SEC;
      const { [id]: _, ...losses } = r.losses;   // 勝ったら負けの回数は 0 に戻す（遊び直しがずっと手加減にならない）
      return { ...r, cleared: addOnce(r.cleared, id), current: later(route, r.current, next ?? id), done: r.done || next === null, strong: r.strong || fast, losses };
    });
  }
  if (result === 'draw') return withRoute(p, route, r => ({ ...r }));
  return withRoute(p, route, r => ({ ...r, losses: { ...r.losses, [id]: (r.losses[id] || 0) + 1 }, strong: false }));
}

export function skipStage(p, route, id) {
  return withRoute(p, route, r => {
    const next = nextStageId(route, id);
    return { ...r, skipped: addOnce(r.skipped, id), current: later(route, r.current, next ?? id), done: r.done || next === null };
  });
}

// 同じ話で負けるたびに手加減を 1 段（2 段まで）、2 回負けたらとばせる（Sandbox の実データと、一筆花火2 で 2 回負けた人の 7 割が帰ったことから早めた）
export const assistFor = (p, route, id) => Math.min(2, Math.max(0, p.routes[route].losses[id] || 0));
// その話の手助け。うまい人には 2 話から話の手助けをつけない（負けたら印が消えて、つく）
export function helpFor(p, route, id) {
  const st = stageById(id), off = p.routes[route].strong && id !== IDS[route][0];
  return stageHelp(off ? { ...st, help: null } : st, assistFor(p, route, id));
}
export const canSkip = (p, route, id) => (p.routes[route].losses[id] || 0) >= 2;

// 結末: 片方の道すじだけ終えた → その道すじの結末、両方を終えた 1 回目 → 本当の結末、そのあとは無し
export function endingFor(p, route) {
  if (!ROUTES.every(r => p.routes[r].done)) return route;
  return p.seenTrue ? 'none' : 'true';
}
// 物語の入口（メニューの「物語」）: 主人公を選ぶのは初めの 1 回だけ。いまの道すじ → 終えていればもう一人 → 両方終えて本当の結末がまだなら結末
export function storyEntry(p) {
  const begun = r => p.routes[r].done || p.routes[r].cleared.length > 0 || p.routes[r].skipped.length > 0 || p.routes[r].current !== IDS[r][0];
  const last = ROUTES.includes(p.last) ? p.last : ROUTES.find(begun);
  if (!last) return { pick: true };
  if (!p.routes[last].done) return { route: last };
  const other = ROUTES.find(r => !p.routes[r].done);
  if (other) return { route: other };
  return p.seenTrue ? { route: last } : { route: last, ending: true };
}
// 物語の地図の段: done（終えた・とばした）・cur（いま）・next（次。番号だけ見せる）・far（その先。見せない）
export function rungsOf(p, route) {
  const r = p.routes[route], cur = r.done ? -1 : IDS[route].indexOf(r.current);
  return IDS[route].map((id, i) => {
    const cleared = r.cleared.includes(id), skipped = r.skipped.includes(id) && !cleared;
    const state = cleared || skipped ? 'done' : i === cur ? 'cur' : cur >= 0 && i === cur + 1 ? 'next' : 'far';
    return { id, n: i + 1, state, skipped };
  });
}
export const markTrueSeen = p => ({ ...p, seenTrue: true });
export const markBonus = p => ({ ...p, bonus: true });
// おまけの一戦は、本当の結末を見てから
export const bonusOpen = p => p.seenTrue === true;
const reached = (p, n) => ROUTES.some(r => { const id = IDS[r][n - 1]; return p.routes[r].cleared.includes(id) || p.routes[r].skipped.includes(id); });
// 勝ったあとの見通し（2026-11-29 依頼主「10 分以上離脱させない仕組みを確実に」）: 次に起きること・あと何話か。
// コマがまだなら「あと n 話でコマが仲間に」、そのあとは「この物語のこり n 話」、道を終えたら null
export function goalAfter(p, route) {
  const r = p.routes[route];
  if (!r || r.done) return null;
  const passed = IDS[route].filter(id => r.cleared.includes(id) || r.skipped.includes(id)).length;
  if (!reached(p, 6)) return { kind: 'unlock', who: 'koma', left: Math.max(1, 6 - passed) };
  return { kind: 'left', left: IDS[route].length - passed };
}
// 使えるようになったキャラ: コマ（時計番の話を越えた）・ユイ（どちらかを終えた・前の物語を終えていた）・祖母の二人（両方を終えた）
export function unlocks(p) {
  const u = new Set();
  for (const k of p.kept || []) if (KEEPABLE.includes(k)) u.add(k);
  if (reached(p, 6)) u.add('koma');
  if (p.legacyYui || ROUTES.some(r => p.routes[r].done)) u.add('yui');
  if (ROUTES.every(r => p.routes[r].done)) u.add('elders');
  return u;
}

// 終章 2 戦目の「本気」: 20 秒より後で、90 秒たつか、ユイ（2 人目）の盤が追い込まれたとき（1 試合に一度だけ。呼ぶ側が数える）。
// 追い込まれた: つなぐ派は盤が 40 マス以上埋まり、出口の列にはまだ余裕がある。ならべる派は隙間なく積まれた高さが 10 段（降ってくる途中のおじゃまは
// 数えない）。もう決まる盤（出口がふさがる寸前・天井）では出さない（せりふのすぐあとに決着しないように。人の代わりで 3 秒未満の決着は 0）
export const HONKI = { minSec: 20, atSec: 90, holdSec: 2, tCells: 40, tExitRow: 4, nHeight: 10 };
export function honkiDue(match) {
  const sec = match.frame / 60, b = match.players[1].board;
  if (sec < HONKI.minSec) return false;
  if (sec >= HONKI.atSec) return true;
  if (match.players[1].kind === 'tsunagu') {
    let n = 0;
    for (let y = 1; y < b.grid.length; y++) for (const c of b.grid[y]) if (c !== 0) n++;
    return n >= HONKI.tCells && b.grid[HONKI.tExitRow][2] === 0;
  }
  let h = 0;
  for (let x = 0; x < NCOLS; x++) {
    let y = BOTTOM;
    while (y >= TOP && b.C[y * NCOLS + x] !== 0) y--;
    h = Math.max(h, BOTTOM - y);
  }
  return h >= HONKI.nHeight && h < BOTTOM - TOP + 1;
}

// 雲が割れる（h4・r4）: 20 秒より後で、2 連鎖以上が決まったか、決めた秒を過ぎたとき（1 試合に一度。呼ぶ側が数える）
export function breakDue(match, rules, maxChain) {
  if (!rules || !rules.breakSec) return false;
  const sec = match.frame / 60;
  return sec >= 20 && (maxChain >= 2 || sec >= rules.breakSec);
}

// 広告の解禁: どちらかの道すじの 1 話を勝ち終えている
export const firstStageCleared = p => ROUTES.some(r => p.routes[r].cleared.includes(IDS[r][0]));

// 初めての人（物語の進みも設定も無い）は、主人公を選ぶ画面から
export function isFresh(store) {
  try { return ![STORY_KEY, ...OLD_KEYS, 'tn-settings-v2'].some(k => store.getItem(k)); } catch { return true; }
}

// 人物帳（戦績の画面）: 会った話を越えたら 1 行目、本当のことが分かる話を越えたら 2 行目
export const PEOPLE = [
  ['hinata', [], ['h4', 'r7']], ['rin', [], ['r4', 'h7']], ['momo', ['h1', 'r2'], ['h8', 'r8']], ['suzu', ['r1', 'h2'], ['h8', 'r8']],
  ['akari', ['h2'], ['h10', 'h11', 'r11']], ['shizuku', ['r2'], ['r10', 'h11', 'r11']], ['yui', ['h5', 'r5'], ['h12', 'r12']], ['koma', ['h6', 'r6'], ['h6', 'r6']], ['nanashi', ['h11', 'r11'], ['h12', 'r12']],
];
// 会った人の一覧 [{id, lines: 1 か 2}]
export function peopleMet(p) {
  const passed = id => ROUTES.some(r => p.routes[r].cleared.includes(id) || p.routes[r].skipped.includes(id));
  return PEOPLE.filter(([, meet]) => !meet.length || meet.some(passed)).map(([id, , deep]) => ({ id, lines: deep.some(passed) ? 2 : 1 }));
}
