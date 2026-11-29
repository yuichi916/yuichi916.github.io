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
      // マウス用・コントローラー用の文（コントローラーの文は {A} などの印を含む。札にするのは app）
      textMouse: { get: () => t(`${k}.textMouse`), enumerable: true },
      textPad: { get: () => t(`${k}.textPad`), enumerable: true },
    });
  });
}

// チュートリアルの盤の設定: 勝手にせり上がらない（せり上げの課題は手動だけで動かす）
export function tutorialCfg(cfg, kind, step) {
  return { ...cfg, naraberuRiseStartSec: 1e6, naraberuRiseEndSec: 1e6, ...(step && step.cfg) };
}

// ---- 物語の 1 話の遊び方（先にやらせる。文は盤の外に 1 行だけ、止まったときだけ手の影）----
// 各課題: {id, line: 辞書のキーの頭（.mouse / .key / .touch を足す）, setup(board), goal(board, events),
//          demo: 手本の手 [{act:'aim', col} | {act:'drop'} | {act:'rotate'}], showcase?: 見せるだけの相手の盤を置く}
export const STORY_TUTORIAL = {
  tsunagu: [
    {
      // 左はしをすすめるが、出てきた列（2）から動かして置けば合格（どこでもよい。失敗を減らす）
      id: 'place', line: 'stut.place',
      setup(b) { b.grid = emptyGrid(); b.piece = { x: 2, y: 1, rot: 0, a: R, b: G }; },
      goal: (b, ev) => has(ev, 'lock') && b.grid.some((r, y) => y >= 1 && r.some((c, x) => c !== 0 && x !== 2)),
      demo: [{ act: 'aim', col: 0 }, { act: 'drop' }],
    },
    {
      id: 'connect', line: 'stut.connect',
      setup(b) { b.grid = tsGrid(['RRR...']); b.piece = { x: 2, y: 1, rot: 0, a: R, b: R }; },
      goal: (b, ev) => has(ev, 'pop'),
      demo: [{ act: 'aim', col: 3 }, { act: 'drop' }],
    },
    {
      // 左はしに赤緑の組を落とすだけで、赤→緑→青→黄→赤→緑の 6 連鎖が順に崩れる階段。
      // 組ははじめから左はしで、列と向きは動かせない（lock）。2026-11-29 Sandbox で、左へ動かさずに落として 13 回失敗した人がいた。見せ場は腕を試す場面ではない
      id: 'bigchain', line: 'stut.bigchain', showcase: true, lock: { x: 0, rot: 0 },
      setup(b) { b.grid = tsGrid(['.BYRG.', 'RGBYRG', 'RGBYRG', 'RGBYRG']); b.piece = { x: 0, y: 1, rot: 0, a: R, b: G }; },
      goal: (b, ev) => has(ev, 'pop', e => e.chain >= 5),
      demo: [{ act: 'aim', col: 0 }, { act: 'drop' }],
    },
  ],
  // ならべる派（りんの 1 話）。swap: 見える盤の上から row 段目（1〜12）の x と x+1 を入れ替える（grab: 手本でつかむ側）。raise: frames 刻み押し続ける
  naraberu: [
    {
      id: 'swap', line: 'stut.nswap',
      setup(b) { fillFromRows(b, ['GB....', 'YPGBYP']); b.cursor = { x: 0, y: BOTTOM - 1 }; },
      goal: (b, ev) => has(ev, 'swap'),
      demo: [{ act: 'swap', x: 0, row: 11, grab: 'left' }],
    },
    {
      id: 'line3', line: 'stut.nline3',
      setup(b) { fillFromRows(b, ['RR.R..', 'GBYGBY']); b.cursor = { x: 2, y: BOTTOM - 1 }; },
      goal: (b, ev) => has(ev, 'pop'),
      demo: [{ act: 'swap', x: 2, row: 11, grab: 'right' }],
    },
    {
      // 左の 2 枚（緑と赤）を入れ替えるだけで、赤→黄→青と緑の 3 連鎖が続く階段。
      // 見せる相手つきの課題はどちらの道も最後に置く（盤が 1 枚から 2 枚に変わるのは 1 度だけで、そのまま試合へ）
      id: 'bigchain', line: 'stut.nbigchain', showcase: true,
      setup(b) { fillFromRows(b, ['Y.....', 'GRG...', 'RBBG..', 'RYYBRP']); b.cursor = { x: 0, y: BOTTOM - 2 }; },
      goal: (b, ev) => has(ev, 'pop', e => e.chain >= 3),
      demo: [{ act: 'swap', x: 0, row: 10, grab: 'right' }],
    },
  ],
  // せり上げ（りんの 2 話の試合の前に 1 つだけ）。1 話に入れていたとき、Sandbox の来訪者 3 人中 2 人がここで帰り、1 人は 4 回やり直した（2026-11-24）
  raise: [
    {
      id: 'raise', line: 'stut.nraise',
      setup(b) { fillFromRows(b, ['GBYGBY', 'YPGBYP']); b.cursor = { x: 2, y: BOTTOM - 1 }; b.__tutRc = b.riseCount; },
      goal: b => b.riseCount - (b.__tutRc ?? 0) >= 1,
      demo: [{ act: 'raise', frames: 40 }],
    },
  ],
};
// 2 連鎖の手ほどき（3 話、はじめて りん／ひなた と戦う前）。1 話で教えるのは 動かす・消す・向こうに降る の 3 つだけ（2026-11-28 依頼主）
STORY_TUTORIAL.chain2T = [
  {
    // 2 連鎖の手ほどき: 盤は少しゆっくり。消えるたびに数える（notes: 盤の外の 1 行を変える段の数）
    id: 'chain2', line: 'stut.chain2', notes: 2, slow: 0.6,
    setup(b) { b.grid = tsGrid(['..R..G', '.RR.GG']); b.piece = { x: 2, y: 1, rot: 0, a: R, b: G }; },
    goal: (b, ev) => has(ev, 'pop', e => e.chain >= 2),
    demo: [{ act: 'aim', col: 3 }, { act: 'drop' }],
  },
];
STORY_TUTORIAL.chain2N = [
  {
    id: 'chain2', line: 'stut.nchain2', notes: 2, slow: 0.6, waitMs: 4200,
    setup(b) { fillFromRows(b, ['..G...', 'GGRR.R', 'BYPBYP']); b.cursor = { x: 4, y: BOTTOM - 1 }; },
    goal: (b, ev) => has(ev, 'pop', e => e.chain >= 2),
    demo: [{ act: 'swap', x: 4, row: 11, grab: 'right' }],
  },
];
// 時計番の手ほどき（6 話）: 間に差し込む（アクティブ連鎖）だけ。間のあいだは時間がゆっくり（gapSlow）。3 連鎖は教えず、試合で起きたらほめる
STORY_TUTORIAL.gapT = [
  {
    // 赤を消している間に、次の緑の組を 3 列目へ置くと、落ちてきた緑とつながって 2 連鎖になる
    id: 'gap', line: 'stut.gapt', notes: 2, slow: 0.45, gapSlow: 0.4, pieces: 2,
    setup(b) { b.grid = tsGrid(['GG....', 'RRR...']); b.piece = { x: 2, y: 1, rot: 0, a: R, b: B }; b.next = [{ a: G, b: G }, { a: B, b: B }]; },
    goal: (b, ev) => has(ev, 'pop', e => e.chain >= 2),
    demo: [{ act: 'aim', col: 3 }, { act: 'drop' }, { act: 'aim', col: 2 }, { act: 'drop' }],
  },
];
STORY_TUTORIAL.gapN = [
  {
    // 赤が消えて緑が浮いている間に、右の緑を下へ差し込むと 2 連鎖になる（始めから赤がそろっている）
    id: 'gap', line: 'stut.gapn', notes: 2, slow: 0.45, gapSlow: 0.4, waitMs: 2600, auto: true,
    cfg: { naraberuHoverFrames: 40 },
    setup(b) { fillFromRows(b, ['..G...', '..G...', 'RRRG..']); b.cursor = { x: 2, y: BOTTOM }; },
    goal: (b, ev) => has(ev, 'pop', e => e.chain >= 2),
    demo: [{ act: 'gapswap', x: 2, row: 12, grab: 'right' }],
  },
];
// 3 連鎖の階段（物語では教えない。稽古場の「階段」の題だけが使う）
export const STAIRS = {
  tsunagu: {
    id: 'chain3', line: 'stut.chain3', notes: 3, slow: 0.6,
    setup(b) { b.grid = tsGrid(['.B....', 'RGB...', 'RGB...', 'RGB...']); b.piece = { x: 2, y: 1, rot: 0, a: R, b: G }; },
    goal: (b, ev) => has(ev, 'pop', e => e.chain >= 3),
    demo: [{ act: 'aim', col: 0 }, { act: 'drop' }],
  },
  naraberu: {
    id: 'chain3', line: 'stut.nchain3', notes: 3, slow: 0.6, waitMs: 6200,
    setup(b) { fillFromRows(b, ['Y.....', 'GRG...', 'RBBG..', 'RYYBRP']); b.cursor = { x: 0, y: BOTTOM - 2 }; },
    goal: (b, ev) => has(ev, 'pop', e => e.chain >= 3),
    demo: [{ act: 'swap', x: 0, row: 10, grab: 'right' }],
  },
};
// 課題のまとまり（話の tutorial）→ その盤の派
export const TUTORIAL_KIND = { tsunagu: 'tsunagu', naraberu: 'naraberu', raise: 'naraberu', chain2T: 'tsunagu', chain2N: 'naraberu', gapT: 'tsunagu', gapN: 'naraberu' };
// 手の影の目安（2026-11-28 依頼主「遊び方は先にやらせて、止まったときだけ薄い手の影で見せる（自動で動くお手本はやめる）」）:
// さわらずに idleSec 秒（失敗したあとは retryIdleSec 秒）たったら、薄い手の影が 1 回だけ動いて消える。見せたあとは、また同じだけ待つ
export const TUT_HELP = { idleSec: 6, retryIdleSec: 3 };
export function hintDue({ now, lastInputAt, hintAt, misses }) {
  const wait = (misses > 0 ? TUT_HELP.retryIdleSec : TUT_HELP.idleSec) * 1000;
  return now - Math.max(lastInputAt || 0, hintAt || 0) >= wait;
}

// 課題の決まり lock（{x, rot}）があれば、つなぐ派の組の列と向きをそれに決め、横と回転の入力を消す（落とす入力は残す）。input を書きかえて返す
export function applyLock(board, input, lock) {
  if (!lock || !board || !board.piece) return input;
  board.piece.x = lock.x;
  board.piece.rot = lock.rot ?? 0;
  for (const k of ['left', 'right', 'a', 'b']) input[k] = false;
  return input;
}

// 物語の課題の盤: 勝手にせり上がらず、つなぐ派の組はゆっくり落ちる（手本を見てから動かせるように）
export function storyTutorialCfg(cfg, step) {
  return { ...tutorialCfg(cfg, 'tsunagu', step), tsunaguFallSec: 1.2 };
}

export { COLS };
