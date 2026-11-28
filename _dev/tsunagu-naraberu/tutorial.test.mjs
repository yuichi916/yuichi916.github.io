import test from 'node:test';
import assert from 'node:assert/strict';
import { CFG } from '../../assets/tsunagu-naraberu/config.js';
import { TUTORIALS, tutorialCfg } from '../../assets/tsunagu-naraberu/tutorial.js';
import { createTsunagu } from '../../assets/tsunagu-naraberu/tsunagu.js';
import { createNaraberu } from '../../assets/tsunagu-naraberu/naraberu.js';
import { createPractice } from '../../assets/tsunagu-naraberu/practice.js';

const NONE = { left: false, right: false, up: false, down: false, a: false, b: false, downHeld: false, bHeld: false };
// 予告を持って始める課題（相殺）は、ゲームと同じく練習モードの中で動かす（盤だけでは相殺が起きない）
const make = (kind, step) => {
  const cfg = tutorialCfg(CFG, kind, step);
  if (step.pending) {
    const m = createPractice({ cfg, kind, seed: 1, setup: step.setup, pending: step.pending });
    const b = m.players[0].board;
    return { ...b, step: inp => m.step([inp]), board: b, isPractice: true };
  }
  const b = kind === 'tsunagu' ? createTsunagu({ cfg, seed: 1, takeGarbage: () => 0 }) : createNaraberu({ cfg, seed: 1, takeGarbage: () => [] });
  if (kind === 'tsunagu') b.step(NONE); // 最初の組を出す
  step.setup(b);
  return b;
};
// 手順: [入力, くり返し] の列。1刻みずつ進め、出来事をためる
function play(b, script, tail = 200) {
  const ev = [];
  for (const [o, n = 1] of script) for (let i = 0; i < n; i++) ev.push(...b.step({ ...NONE, ...o }));
  for (let i = 0; i < tail; i++) ev.push(...b.step(NONE));
  return ev;
}

// 各課題を解く手順（人が操作する想定の、最短の入力）
const SOLVE = {
  tsunagu: [
    [[{ left: true }], [{}], [{ left: true }], [{}], [{ up: true }]],   // 左はしに置く
    [[{ right: true }], [{}], [{ up: true }]],                        // 4つつなげる
    [[{ up: true }]],                                                 // 2連鎖（そのまま落とす）
    [[{ right: true }], [{}], [{ up: true }]],                        // おじゃまを巻き込む
    [[{ right: true }], [{}], [{ up: true }]],                        // 相殺: 4つつなげて消し、予告を打ち消す
  ],
  naraberu: [
    [[{ a: true }]],                                                  // 入れ替え
    [[{ a: true }]],                                                  // 3つ並べる（カーソルは用意済み）
    [[{ a: true }]],                                                  // 2連鎖
    [[{}, 90], [{ a: true }]],                                        // アクティブ連鎖: 消え終わって（81刻み）浮いている間（45刻み）に差し込む
    [[{ bHeld: true }, 40]],                                          // せり上げ
    [[{ a: true }]],                                                  // 相殺: 2連鎖で攻撃し、予告を打ち消す
  ],
};

for (const kind of ['tsunagu', 'naraberu']) {
  TUTORIALS[kind].forEach((step, k) => {
    test(`チュートリアル ${kind} ${k + 1}「${step.title}」: 始めは未達、手順で達成できる`, () => {
      const b0 = make(kind, step);
      const goalOf = (x, ev) => step.goal(x.board || x, ev);
      assert.equal(goalOf(b0, []), false, '始めた直後は未達');
      // 何もしなくても達成してしまわない（つなぐ派は自動落下するので短めに見る）
      const idle = play(make(kind, step), [[{}, kind === 'tsunagu' ? 20 : 40]], 0);
      assert.equal(goalOf(b0, idle), false, '何もしないで達成しない');
      const b = make(kind, step);
      const ev = play(b, SOLVE[kind][k]);
      assert.equal(goalOf(b, ev), true, '手順で達成できる');
      assert.ok(step.text && step.text.length > 5);
    });
  });
}

test('チュートリアルは つなぐ派5課題・ならべる派6課題（最後は相殺）', () => {
  assert.equal(TUTORIALS.tsunagu.length, 5);
  assert.equal(TUTORIALS.naraberu.length, 6);
  for (const kind of ['tsunagu', 'naraberu']) assert.ok(TUTORIALS[kind].at(-1).pending > 0, `${kind}: 最後は予告つきの相殺の課題`);
});

// ---- 物語の 1 話の課題（遊びながら覚える）: 手本の手（aim・drop・rotate）どおりにマウスで動かすと達成 ----
const { STORY_TUTORIAL, storyTutorialCfg } = await import('../../assets/tsunagu-naraberu/tutorial.js');
const { createShowcase } = await import('../../assets/tsunagu-naraberu/showcase.js');
globalThis.addEventListener ??= () => {};
const { createTsunaguMouse } = await import('../../assets/tsunagu-naraberu/input.js');
const JA = (await import('../../assets/tsunagu-naraberu/text-ja.js')).default;
const EN = (await import('../../assets/tsunagu-naraberu/text-en.js')).default;
const storyMake = (st) => (st.showcase
  ? createShowcase({ cfg: storyTutorialCfg(CFG, st), kind: 'tsunagu', seed: 1, setup: st.setup })
  : createPractice({ cfg: storyTutorialCfg(CFG, st), kind: 'tsunagu', seed: 1, setup: st.setup }));
function storyRun(m, demo, frames) {
  const mouse = createTsunaguMouse();
  for (const d of demo || []) {
    if (d.act === 'aim') mouse.aim(d.col); else if (d.act === 'drop') mouse.drop(); else if (d.act === 'rotate') mouse.rotate('b');
  }
  const ev = [];
  for (let f = 0; f < frames; f++) ev.push(...m.step([{ ...NONE, ...mouse.next(m.players[0].board) }]));
  return ev;
}
[...STORY_TUTORIAL.tsunagu, ...STORY_TUTORIAL.chain2T].forEach((st, i) => {
  test(`物語の課題 ${i + 1} ${st.id}: 始めは未達、demo のとおりに動かすと達成`, () => {
    const m0 = storyMake(st);
    assert.equal(st.goal(m0.players[0].board, []), false, '始めた直後は未達');
    const idle = storyRun(storyMake(st), [], 30);
    assert.equal(st.goal(storyMake(st).players[0].board, idle), false, '何もしないで達成しない');
    const m = storyMake(st);
    const ev = storyRun(m, st.demo, 600);
    assert.equal(st.goal(m.players[0].board, ev), true, 'demo で達成');
    for (const dev of ['mouse', 'key', 'touch']) assert.ok(`${st.line}.${dev}` in JA && `${st.line}.${dev}` in EN, `${st.line}.${dev}`);
  });
});
// 2026-11-28 依頼主「1 話で教えるのは 3 つだけ」: 動かす・消す・向こうに降る（大連鎖の見せ場）。2 連鎖は 3 話（はじめて りん と戦う話）の前へ
test('物語の 1 話の課題は 置く → つなげる → 大連鎖（大連鎖だけ見せる相手つき）の 3 つ。2 連鎖は 3 話の前', () => {
  assert.deepEqual(STORY_TUTORIAL.tsunagu.map(s => s.id), ['place', 'connect', 'bigchain']);
  assert.deepEqual(STORY_TUTORIAL.tsunagu.map(s => !!s.showcase), [false, false, true]);
  assert.deepEqual(STORY_TUTORIAL.chain2T.map(s => s.id), ['chain2']);
});
test('物語の課題の盤: 勝手に落ちるのは遅い', () => {
  assert.ok(storyTutorialCfg(CFG, STORY_TUTORIAL.tsunagu[0]).tsunaguFallSec > CFG.tsunaguFallSec);
});

// ---- りんの 1 話の課題（ならべる派）: 手本（swap・raise）どおりに動かすと達成 ----
const { TOP: NTOP } = await import('../../assets/tsunagu-naraberu/naraberu.js');
const storyMakeN = (st) => (st.showcase
  ? createShowcase({ cfg: storyTutorialCfg(CFG, st), kind: 'naraberu', oppKind: 'naraberu', seed: 1, setup: st.setup })
  : createPractice({ cfg: storyTutorialCfg(CFG, st), kind: 'naraberu', seed: 1, setup: st.setup }));
function storyRunN(m, demo, frames) {
  const ev = [];
  for (const d of demo || []) {
    if (d.act === 'swap') { m.players[0].board.cursor = { x: d.x, y: NTOP + d.row - 1 }; ev.push(...m.step([{ ...NONE, a: true }])); }
    else if (d.act === 'raise') for (let f = 0; f < d.frames; f++) ev.push(...m.step([{ ...NONE, bHeld: true }]));
  }
  for (let f = 0; f < frames; f++) ev.push(...m.step([NONE]));
  return ev;
}
[...STORY_TUTORIAL.naraberu, ...STORY_TUTORIAL.raise, ...STORY_TUTORIAL.chain2N].forEach((st, i) => {
  test(`物語の課題 naraberu ${i + 1} ${st.id}: 始めは未達、demo のとおりで達成`, () => {
    assert.equal(st.goal(storyMakeN(st).players[0].board, []), false, '始めた直後は未達');
    const idle = storyRunN(storyMakeN(st), [], 60);
    assert.equal(st.goal(storyMakeN(st).players[0].board, idle), false, '何もしないで達成しない');
    const m = storyMakeN(st);
    const ev = storyRunN(m, st.demo, 400);
    assert.equal(st.goal(m.players[0].board, ev), true, 'demo で達成');
    for (const dev of ['mouse', 'key', 'touch', 'pad']) assert.ok(`${st.line}.${dev}` in JA && `${st.line}.${dev}` in EN, `${st.line}.${dev}`);
  });
});
test('物語の課題 naraberu は 入れ替え → 3 つ並べる → 大連鎖（見せる相手つき）。せり上げは r2 の試合の前に 1 つだけ', async () => {
  assert.deepEqual(STORY_TUTORIAL.naraberu.map(s => s.id), ['swap', 'line3', 'bigchain']);
  assert.deepEqual(STORY_TUTORIAL.naraberu.map(s => !!s.showcase), [false, false, true]);
  assert.deepEqual(STORY_TUTORIAL.raise.map(s => s.id), ['raise']);
  assert.deepEqual(STORY_TUTORIAL.chain2N.map(s => s.id), ['chain2']);
  const { STORY } = await import('../../assets/tsunagu-naraberu/story.js');
  const { TUTORIAL_KIND } = await import('../../assets/tsunagu-naraberu/tutorial.js');
  assert.equal(STORY.rin[0].tutorial, 'naraberu'); assert.equal(STORY.rin[1].tutorial, 'raise'); assert.equal(STORY.rin[2].tutorial, 'chain2N');
  assert.equal(STORY.hinata[0].tutorial, 'tsunagu'); assert.equal(STORY.hinata[1].tutorial, undefined); assert.equal(STORY.hinata[2].tutorial, 'chain2T');
  for (const r of ['hinata', 'rin']) for (const st of STORY[r]) if (st.tutorial) assert.equal(TUTORIAL_KIND[st.tutorial], st.heroKind, st.id);
});
test('せり上げの課題は 1 段で合格。パネルを入れ替えても合格にならない', () => {
  const st = STORY_TUTORIAL.raise[0];
  const m = storyMakeN(st);
  for (let k = 0; k < 14; k++) m.step([{ ...NONE, bHeld: true }]);
  assert.equal(st.goal(m.players[0].board, []), true);
  const q = storyMakeN(st);
  q.step([{ ...NONE, a: true }]);
  for (let k = 0; k < 60; k++) q.step([NONE]);
  assert.equal(st.goal(q.players[0].board, []), false);
});
test('「置く」の課題は、出てきた列から動かして置けば合格（左はしでなくてよい）。そのまま落としたら不合格', () => {
  const st = STORY_TUTORIAL.tsunagu[0];
  for (const col of [0, 1, 3, 5]) { const m = storyMake(st); const ev = storyRun(m, [{ act: 'aim', col }, { act: 'drop' }], 20); assert.equal(st.goal(m.players[0].board, ev), true, `列 ${col}`); }
  const m = storyMake(st); const ev = storyRun(m, [{ act: 'drop' }], 20);
  assert.equal(st.goal(m.players[0].board, ev), false, 'そのまま');
});
test('どちらの道も、見せる相手つきの課題は最後の 1 つだけ（盤が 1 枚から 2 枚に変わるのは 1 度で、そのまま試合へ）', () => {
  for (const kind of ['tsunagu', 'naraberu']) {   /* raise は r2 の試合の前の 1 つだけ（相手の盤は出ない） */
    const flags = STORY_TUTORIAL[kind].map(s => !!s.showcase);
    assert.deepEqual(flags, flags.map((_, i) => i === flags.length - 1), kind);
  }
});
test('つなぐ派の物語の課題にもコントローラーの文がある', () => {
  for (const st of STORY_TUTORIAL.tsunagu) assert.ok(`${st.line}.pad` in JA && `${st.line}.pad` in EN, st.line);
});
test('メニューの「あそびかた」の全課題に、マウスとコントローラーの文がある（en に日本語なし）', () => {
  for (const kind of ['tsunagu', 'naraberu']) TUTORIALS[kind].forEach((step, k) => {
    for (const f of ['textMouse', 'textPad']) {
      const key = `tut.${kind}.${k}.${f}`;
      assert.ok(key in JA && key in EN, key);
      assert.doesNotMatch(EN[key], /[぀-ヿ一-鿿]/, key);
    }
  });
});

test('せり上げのボタンは盤の下にある（マウスの文がそう言う）', () => {
  assert.match(EN['tut.naraberu.4.textMouse'], /below/); assert.doesNotMatch(EN['tut.naraberu.4.textMouse'], /beside/);
  assert.match(JA['tut.naraberu.4.textMouse'], /盤の下/);
  assert.match(EN['stut.nraise.mouse'], /below/);
});

test('連鎖の手ほどき: お手本の間の一言・段ごとの一言・4 つの操作の文が、日英にある', () => {
  for (const [name, steps] of Object.entries(STORY_TUTORIAL)) for (const st of steps) {
    for (const dev of ['mouse', 'key', 'touch', 'pad']) assert.ok(`${st.line}.${dev}` in JA && `${st.line}.${dev}` in EN, `${st.line}.${dev}`);
    if (!st.notes) continue;
    for (const k of ['w', ...Array.from({ length: st.notes }, (_, i) => `n${i + 1}`)]) { assert.ok(`${st.line}.${k}` in JA && `${st.line}.${k}` in EN, `${name} ${st.line}.${k}`); assert.doesNotMatch(EN[`${st.line}.${k}`], /[぀-ヿ一-鿿]/); }
  }
  for (const k of ['stut.try', 'stut.fall']) assert.ok(k in JA && k in EN, k);
});
// 3 連鎖は教えない（試合で起きたらほめるだけ）。時計番の手ほどきは「間」だけ
test('間の手ほどき: つなぐは連鎖の途中に置いて、ならべるは浮いている間に差し込んで、2 連鎖になる（何もしなければならない）', () => {
  for (const name of ['gapT', 'gapN']) {
    assert.deepEqual(STORY_TUTORIAL[name].map(s => s.id), ['gap'], name);
    const st = STORY_TUTORIAL[name][0];
    assert.equal(st.id, 'gap'); assert.ok(st.gapSlow < 1 && st.slow < 1);
    const m = createPractice({ cfg: storyTutorialCfg(CFG, st), kind: name === 'gapT' ? 'tsunagu' : 'naraberu', seed: 1, setup: st.setup });
    const ev = []; for (let f = 0; f < 400; f++) ev.push(...m.step([NONE]));
    assert.equal(st.goal(m.players[0].board, ev), false, name);
  }
});

// 2026-11-28 依頼主「遊び方は先にやらせて、止まったときだけ薄い手の影で見せる（自動で動くお手本はやめる）」
test('手の影は さわらずに 6 秒（失敗したあとは 3 秒）で 1 回だけ。自動で盤を動かすお手本の目安はもう無い', async () => {
  const { TUT_HELP, hintDue } = await import('../../assets/tsunagu-naraberu/tutorial.js');
  assert.deepEqual(TUT_HELP, { idleSec: 6, retryIdleSec: 3 });
  assert.equal(hintDue({ now: 5900, lastInputAt: 0, hintAt: 0, misses: 0 }), false);
  assert.equal(hintDue({ now: 6100, lastInputAt: 0, hintAt: 0, misses: 0 }), true);
  assert.equal(hintDue({ now: 3100, lastInputAt: 0, hintAt: 0, misses: 1 }), true, '失敗したあとは早め');
  assert.equal(hintDue({ now: 8000, lastInputAt: 0, hintAt: 6100, misses: 0 }), false, '見せたあとは、また 6 秒待つ');
  assert.equal(hintDue({ now: 12200, lastInputAt: 0, hintAt: 6100, misses: 0 }), true);
  assert.equal(hintDue({ now: 9000, lastInputAt: 4000, hintAt: 0, misses: 0 }), false, 'さわったら数え直し');
});
