// 物語モード: 主人公ごとの道すじ（ひなた＝つなぐ派／りん＝ならべる派）の話のデータと、進みの読み書き。DOM は使わない。
// 会話の文は辞書（text-*.js の story.<話>.<場面>.<番号>）。Line = { who: キャラ, expr: 表情, key: 辞書のキー }
// 各道すじは 3 話（1 話目に遊び方）→ 終章（ユイと 2 戦）→ 結末。設計: docs/superpowers/specs/2026-11-23-tsunarabe-hero-controller-mouse-design.md
import { GARBAGE } from './tsunagu.js';
import { TOP, BOTTOM, COLS as NCOLS } from './naraberu.js';
import { CFG, cpuAtkOf } from './config.js';

const line = (who, expr, key) => ({ who, expr, key });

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
const lines = (id, part, specs) => specs.map(([who, expr], i) => line(who, expr, `story.${id}.${part}.${i}`));

// すずの「いたずら」: 人の盤の下 2 段におじゃまを 6 つ（組が出てくる 3 列目・4 列目は空ける）
function suzuPrank(board) {
  const g = board.grid;
  for (const [x, y] of [[0, 12], [1, 12], [4, 12], [5, 12], [0, 11], [5, 11]]) g[y][x] = GARBAGE;
}

export const ROUTES = ['hinata', 'rin'];

export const STORY = {
  hinata: [
    {
      id: 'h1', route: 'hinata', hero: 'hinata', opp: 'momo', heroKind: 'tsunagu', oppKind: 'tsunagu', level: 'はじめて',
      help: { rescue: 2, opening: false, clearCells: 2, boost: [[40, 1.5], [70, 2.2], [100, 3]] },
      intro: lines('h1', 'intro', [['hinata', 'attack'], ['momo', 'happy']]),
      tutorial: 'tsunagu',
      preMatch: lines('h1', 'pre', [['momo', 'happy'], ['hinata', 'attack']]),
      outroWin: lines('h1', 'win', [['momo', 'happy'], ['hinata', 'win'], ['momo', 'happy']]),
      tipsKey: 'tip.story.h1',
    },
    {
      id: 'h2', route: 'hinata', hero: 'hinata', opp: 'suzu', heroKind: 'tsunagu', oppKind: 'naraberu', level: 'かんたん',
      help: { rescue: 1, clearCells: 0.8 },
      intro: lines('h2', 'intro', [['suzu', 'happy'], ['hinata', 'attack'], ['suzu', 'win']]),
      preMatch: lines('h2', 'pre', [['suzu', 'happy'], ['hinata', 'ouch'], ['suzu', 'happy']]),
      outroWin: lines('h2', 'win', [['suzu', 'lose'], ['hinata', 'pinch'], ['suzu', 'normal']]),
      tipsKey: 'tip.story.h2',
      setup: suzuPrank,
    },
    {
      id: 'h3', route: 'hinata', hero: 'hinata', opp: 'rin', heroKind: 'tsunagu', oppKind: 'naraberu', level: 'やさしい', atk: 0.8,
      help: { rescue: 1, clearCells: 1 },
      intro: lines('h3', 'intro', [['hinata', 'attack'], ['rin', 'normal'], ['hinata', 'attack'], ['rin', 'pinch']]),
      // 相殺はここで教える（盤の上の一言は出さない）
      preMatch: lines('h3', 'pre', [['rin', 'normal'], ['hinata', 'pinch'], ['rin', 'attack']]),
      outroWin: lines('h3', 'win', [['rin', 'lose'], ['rin', 'normal'], ['hinata', 'pinch'], ['rin', 'attack']]),
      tipsKey: 'tip.story.h3',
    },
  ],
  rin: [
    {
      id: 'r1', route: 'rin', hero: 'rin', opp: 'suzu', heroKind: 'naraberu', oppKind: 'naraberu', level: 'はじめて',
      help: { rescue: 2, opening: false, clearCells: 1.5, boost: [[40, 1.5], [70, 2.2], [100, 3]] },
      intro: lines('r1', 'intro', [['rin', 'pinch'], ['suzu', 'happy']]),
      tutorial: 'naraberu',
      preMatch: lines('r1', 'pre', [['suzu', 'happy'], ['suzu', 'win'], ['rin', 'normal']]),
      outroWin: lines('r1', 'win', [['suzu', 'happy'], ['rin', 'attack'], ['suzu', 'win']]),
      tipsKey: 'tip.story.r1',
    },
    {
      id: 'r2', route: 'rin', hero: 'rin', opp: 'momo', heroKind: 'naraberu', oppKind: 'tsunagu', level: 'かんたん', atk: 0.75,
      help: { rescue: 1, clearCells: 1.5 },
      intro: lines('r2', 'intro', [['rin', 'pinch'], ['rin', 'normal'], ['momo', 'happy'], ['rin', 'pinch']]),
      tutorial: 'raise',
      preMatch: lines('r2', 'pre', [['momo', 'happy'], ['rin', 'normal']]),
      outroWin: lines('r2', 'win', [['momo', 'normal'], ['rin', 'attack'], ['momo', 'happy']]),
      tipsKey: 'tip.story.r2',
    },
    {
      id: 'r3', route: 'rin', hero: 'rin', opp: 'hinata', heroKind: 'naraberu', oppKind: 'tsunagu', level: 'やさしい', atk: 0.8,
      help: { rescue: 2, clearCells: 1.5 },
      // 出会いと試合の前は、ひなたの 3 話（同じ場面の反対側）と同じ文
      intro: lines('r3', 'intro', [['hinata', 'attack'], ['rin', 'normal'], ['hinata', 'attack'], ['rin', 'pinch']]),
      preMatch: lines('r3', 'pre', [['rin', 'normal'], ['hinata', 'pinch'], ['rin', 'attack']]),
      outroWin: lines('r3', 'win', [['hinata', 'lose'], ['rin', 'normal'], ['hinata', 'pinch'], ['rin', 'attack']]),
      tipsKey: 'tip.story.r3',
    },
  ],
};

// 会話に出る 5 人（ユイは終章から）
export const SPEAKERS = ['hinata', 'rin', 'momo', 'suzu', 'yui'];

// 終章: ユイと 2 戦（2 戦目の途中で一度だけ「本気」: CPU の段と攻撃が honkiLevel・honkiAtk に上がる）。もう一人の主人公も会話に出る
export const FINALE = {
  hinata: [
    {
      id: 'hf1', route: 'hinata', hero: 'hinata', opp: 'yuiN', heroKind: 'tsunagu', oppKind: 'naraberu', level: 'やさしい', atk: 1,
      help: { rescue: 2, clearCells: 1.2 }, tipsKey: 'tip.story.hf1',
      intro: lines('hf1', 'intro', [['rin', 'normal'], ['hinata', 'attack'], ['yui', 'happy'], ['hinata', 'ouch']]),
      preMatch: lines('hf1', 'pre', [['yui', 'attack'], ['hinata', 'attack']]),
      outroWin: lines('hf1', 'win', [['yui', 'happy'], ['rin', 'normal'], ['yui', 'attack']]),
    },
    {
      id: 'hf2', route: 'hinata', hero: 'hinata', opp: 'yuiT', heroKind: 'tsunagu', oppKind: 'tsunagu', level: 'かんたん', atk: 0.6, honkiLevel: 'やさしい', honkiAtk: 0.9,
      help: { rescue: 2, clearCells: 1.5 }, tipsKey: 'tip.story.hf2',
      intro: lines('hf2', 'intro', [['hinata', 'attack'], ['yui', 'normal'], ['rin', 'pinch']]),
      preMatch: lines('hf2', 'pre', [['yui', 'attack'], ['hinata', 'attack']]),
      honki: lines('hf2', 'honki', [['yui', 'attack']]),
      outroWin: lines('hf2', 'win', [['yui', 'lose'], ['yui', 'pinch'], ['yui', 'normal'], ['hinata', 'happy']]),
    },
  ],
  rin: [
    {
      id: 'rf1', route: 'rin', hero: 'rin', opp: 'yuiT', heroKind: 'naraberu', oppKind: 'tsunagu', level: 'やさしい', atk: 1,
      help: { rescue: 2, clearCells: 1.5 }, tipsKey: 'tip.story.rf1',
      intro: lines('rf1', 'intro', [['rin', 'normal'], ['hinata', 'attack'], ['yui', 'happy'], ['rin', 'pinch']]),
      preMatch: lines('rf1', 'pre', [['yui', 'attack'], ['rin', 'attack']]),
      outroWin: lines('rf1', 'win', [['yui', 'happy'], ['hinata', 'attack'], ['yui', 'attack']]),
    },
    {
      id: 'rf2', route: 'rin', hero: 'rin', opp: 'yuiN', heroKind: 'naraberu', oppKind: 'naraberu', level: 'ふつう', atk: 1.15, honkiLevel: 'ふつう', honkiAtk: 2.1,
      help: { rescue: 2, clearCells: 1.2 }, tipsKey: 'tip.story.rf2',
      intro: lines('rf2', 'intro', [['rin', 'normal'], ['yui', 'normal'], ['hinata', 'pinch']]),
      preMatch: lines('rf2', 'pre', [['yui', 'attack'], ['rin', 'attack']]),
      honki: lines('rf2', 'honki', [['yui', 'attack']]),
      outroWin: lines('rf2', 'win', [['yui', 'lose'], ['yui', 'pinch'], ['yui', 'normal'], ['rin', 'normal']]),
    },
  ],
};

// 結末: 片方の道すじだけ終えたとき（道すじごと。もう一人の話へ誘う）と、2 本目を終えたときに一度だけ出る本当の結末（2 場面）
export const ENDINGS = {
  hinata: lines('end', 'hinata', [['rin', 'normal'], ['hinata', 'happy'], ['yui', 'happy']]),
  rin: lines('end', 'rin', [['hinata', 'happy'], ['rin', 'normal'], ['yui', 'happy']]),
  true: [
    lines('end', 'true0', [['suzu', 'happy'], ['momo', 'happy'], ['rin', 'normal'], ['hinata', 'attack']]),
    lines('end', 'true1', [['yui', 'pinch'], ['hinata', 'happy'], ['rin', 'happy'], ['yui', 'win']]),
  ],
};

export const STORY_KEY = 'tn-story-v2';
const OLD_KEY = 'tn-story-v1';
// 道すじの話の並び: 3 話 → 終章 2 戦
export const stagesOf = route => [...STORY[route], ...FINALE[route]];
const ALL = ROUTES.flatMap(stagesOf);
const IDS = Object.fromEntries(ROUTES.map(r => [r, stagesOf(r).map(s => s.id)]));
const FINALE_IDS = new Set(ROUTES.flatMap(r => FINALE[r].map(s => s.id)));
export const isFinale = id => FINALE_IDS.has(id);
// 何話目か（1〜3）。終章は null
export const chapterNo = id => { const st = stageById(id); return st && !isFinale(id) ? IDS[st.route].indexOf(id) + 1 : null; };

export const stageById = id => ALL.find(s => s.id === id) || null;
export const routeOf = id => (stageById(id) ? stageById(id).route : null);
export const nextStageId = (route, id) => IDS[route][IDS[route].indexOf(id) + 1] ?? null;

const freshRoute = route => ({ current: IDS[route][0], cleared: [], losses: {}, skipped: [], done: false, strong: false });
const fresh = () => ({ v: 2, last: null, seenTrue: false, routes: Object.fromEntries(ROUTES.map(r => [r, freshRoute(r)])) });

// 道すじ 1 つ分の保存を確かめて直す（知らない話・壊れた値は捨てる）
function cleanRoute(route, o) {
  if (!o || typeof o !== 'object' || !IDS[route].includes(o.current)) return null;
  const ids = a => (Array.isArray(a) ? [...new Set(a.filter(id => IDS[route].includes(id)))] : []);
  const losses = {};
  if (o.losses && typeof o.losses === 'object') for (const id of IDS[route]) if (Number.isFinite(o.losses[id]) && o.losses[id] >= 1) losses[id] = Math.floor(o.losses[id]);
  const cleared = ids(o.cleared), skipped = ids(o.skipped), last = IDS[route][IDS[route].length - 1];
  const done = o.done === true && (cleared.includes(last) || skipped.includes(last));
  // 終章が無かったころに 3 話で終えていた人は、終章 1 から
  const current = o.done === true && !done ? FINALE[route][0].id : o.current;
  return { current, cleared, losses, skipped, done, strong: o.strong === true };
}

const parse = (store, key) => { try { return JSON.parse(store.getItem(key) || 'null'); } catch { return null; } };

// v2 が無く M1 の v1（s1・s2）があれば、ひなたの道すじの h1・h2 として読み替える
function fromV1(o) {
  if (!o || typeof o !== 'object' || o.v !== 1) return null;
  const map = id => ({ s1: 'h1', s2: 'h2' }[id] || null);
  const losses = {};
  if (o.losses && typeof o.losses === 'object') for (const [k, v] of Object.entries(o.losses)) if (map(k) && Number.isFinite(v)) losses[map(k)] = v;
  const cleared = (Array.isArray(o.cleared) ? o.cleared : []).map(map), skipped = (Array.isArray(o.skipped) ? o.skipped : []).map(map);
  // M1 は 2 話までだったので、勝ち終えた・とばした話にいたら次の話から（2 話まで終えた人は 3 話から）
  let current = map(o.current) || 'h1';
  while ((cleared.includes(current) || skipped.includes(current)) && nextStageId('hinata', current)) current = nextStageId('hinata', current);
  const hin = cleanRoute('hinata', { current, cleared, skipped, losses });
  return { ...fresh(), last: 'hinata', routes: { ...fresh().routes, hinata: hin } };
}

export function loadStory(store) {
  const o = parse(store, STORY_KEY);
  if (o && typeof o === 'object' && o.v === 2 && o.routes && typeof o.routes === 'object') {
    const routes = {};
    for (const r of ROUTES) routes[r] = cleanRoute(r, o.routes[r]) || freshRoute(r);   // 壊れているのが片方だけなら、もう片方は残す
    return { v: 2, last: ROUTES.includes(o.last) ? o.last : null, seenTrue: o.seenTrue === true, routes };
  }
  if (o) return fresh();
  return fromV1(parse(store, OLD_KEY)) || fresh();
}

export function saveStory(store, p) {
  try { store.setItem(STORY_KEY, JSON.stringify(p)); } catch { /* 保存できなくても遊べる */ }
}

const withRoute = (p, route, f) => ({ ...p, last: route, routes: { ...p.routes, [route]: f(p.routes[route]) } });
const addOnce = (list, id) => (list.includes(id) ? list.slice() : [...list, id]);

export function startStage(p, route, id) { return withRoute(p, route, r => ({ ...r, current: id })); }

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
      return { ...r, cleared: addOnce(r.cleared, id), current: next ?? id, done: r.done || next === null, strong: r.strong || fast, losses };
    });
  }
  if (result === 'draw') return withRoute(p, route, r => ({ ...r }));
  return withRoute(p, route, r => ({ ...r, losses: { ...r.losses, [id]: (r.losses[id] || 0) + 1 }, strong: false }));
}

export function skipStage(p, route, id) {
  return withRoute(p, route, r => {
    const next = nextStageId(route, id);
    return { ...r, skipped: addOnce(r.skipped, id), current: next ?? id, done: r.done || next === null };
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
export const markTrueSeen = p => ({ ...p, seenTrue: true });
// 両方の道すじを終えると、ユイが使える
export const yuiUnlocked = p => ROUTES.every(r => p.routes[r].done);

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

// 広告の解禁: どちらかの道すじの 1 話を勝ち終えている
export const firstStageCleared = p => ROUTES.some(r => p.routes[r].cleared.includes(IDS[r][0]));

// 初めての人（物語の進みも設定も無い）は、主人公を選ぶ画面から
export function isFresh(store) {
  try { return !store.getItem(STORY_KEY) && !store.getItem(OLD_KEY) && !store.getItem('tn-settings-v2'); } catch { return true; }
}
