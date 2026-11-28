// 物語「あと十二段」: 話のデータ・進みの読み書き・手助け・結末・解禁・本気・雲が割れる条件
import test from 'node:test';
import assert from 'node:assert/strict';
import JA from '../../assets/tsunagu-naraberu/text-ja.js';
import EN from '../../assets/tsunagu-naraberu/text-en.js';
import { CHAR } from '../../assets/tsunagu-naraberu/characters.js';
import { CFG, LEVELS, MENU_LEVELS, AI_T, AI_N, cpuAtkOf } from '../../assets/tsunagu-naraberu/config.js';
import { createMatch } from '../../assets/tsunagu-naraberu/match.js';
import { TOP } from '../../assets/tsunagu-naraberu/naraberu.js';
import {
  ROUTES, STORY, ENDINGS, BONUS, STORY_KEY, loadStory, saveStory, startStage, recordStage, skipStage, assistFor, canSkip, stageHelp, helpFor, FAST_WIN_SEC,
  nextStageId, stageById, routeOf, isFresh, firstStageCleared, stagesOf, chapterOf, stepsAfter, stepsNow, stageCpuAtk, endingFor, markTrueSeen, bonusOpen,
  unlocks, honkiDue, breakDue, peopleMet, PEOPLE, resetStory, storyEntry, rungsOf, goalAfter } from '../../assets/tsunagu-naraberu/story.js';

function mem() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
}
const ALL = () => ROUTES.flatMap(r => STORY[r]);
const IDS = r => STORY[r].map(s => s.id);
const winAll = (p, route, ids = IDS(route)) => ids.reduce((q, id) => recordStage(q, route, id, 'win', { sec: 90, rescued: 1 }), p);

test('話: 1 道すじ 12 話。id・主人公・派・段・背景・コツがそろう', () => {
  for (const r of ROUTES) assert.deepEqual(IDS(r), Array.from({ length: 12 }, (_, i) => `${r[0]}${i + 1}`));
  for (const st of ALL()) {
    assert.equal(CHAR[st.hero].faction, st.heroKind, st.id); assert.equal(CHAR[st.opp].faction, st.oppKind, st.id);
    assert.equal(st.hero, st.route); assert.ok(LEVELS[st.level], st.id); assert.ok(st.bg, st.id);
    assert.ok(st.tipsKey in JA && st.tipsKey in EN, st.tipsKey); assert.ok(st.title in JA && st.title in EN, st.title);
    assert.ok(st.intro.length && st.outroWin.length, st.id);
    assert.ok(stageCpuAtk(st) > 0 && stageCpuAtk(st) <= 3, st.id);
  }
  assert.equal(routeOf('r2'), 'rin'); assert.equal(routeOf('zz'), null); assert.equal(stageById('h3').opp, 'rin');
  assert.equal(nextStageId('hinata', 'h4'), 'h5'); assert.equal(nextStageId('rin', 'r12'), null);
  assert.deepEqual(stagesOf('rin'), STORY.rin);
});

test('話: 続けて同じ相手・同じ仕掛けにならない', () => {
  for (const r of ROUTES) for (let i = 1; i < STORY[r].length; i++) {
    const a = STORY[r][i - 1], b = STORY[r][i];
    const sig = s => JSON.stringify([s.opp, s.rules, s.cfg || null, !!s.setup, s.tutorial || null]);
    assert.notEqual(sig(a), sig(b), `${a.id} と ${b.id}`);
  }
});

test('話: 1 話は遊び方つき・はじめての CPU、6 話は間の手ほどき、8 話は盾、4 話は雲が割れる、11 話は共闘、12 話は本気', () => {
  for (const r of ROUTES) {
    const s = STORY[r];
    assert.equal(s[0].level, 'はじめて'); assert.equal(s[0].tutorial, r === 'hinata' ? 'tsunagu' : 'naraberu');
    assert.equal(s[5].tutorial, r === 'hinata' ? 'gapT' : 'gapN'); assert.ok(s[5].rules.slow && !s[5].rules.shield, '6 話は ゆっくり だけ（盾と同時に初めて出さない 11/28）');
    assert.ok(s[7].rules.shield && Object.keys(s[7].rules).length === 1, '盾は 8 話で単独'); assert.ok(s[9].rules.shield && s[9].rules.low, '10 話で 盾と空が低い を組み合わせる');
    assert.ok(s[3].rules.breakSec && s[3].mid && s[3].breakBg); assert.ok(s[10].rules.coop && CHAR[s[10].ally]);
    assert.ok(s[11].honki && LEVELS[s[11].honkiLevel] && s[11].honkiAtk > 0);
    for (const i of [1, 2, 3]) assert.ok(s[i].rules.flip && s[i].shade, s[i].id);
  }
  assert.equal(typeof STORY.hinata[1].setup, 'function');
});

test('章: 4 話ずつ 3 章', () => {
  assert.deepEqual(chapterOf('h1'), { chapter: 1, n: 1 }); assert.deepEqual(chapterOf('r5'), { chapter: 2, n: 5 }); assert.deepEqual(chapterOf('h12'), { chapter: 3, n: 12 });
  assert.equal(chapterOf('zz'), null);
});

test('はかり塔: 話を終えるたびの段。何も終えていなければ 12、最後は 99（ひらいた空）', () => {
  assert.equal(stepsAfter('h1'), 12); assert.equal(stepsAfter('h2'), 11); assert.equal(stepsAfter('r4'), 9); assert.equal(stepsAfter('h9'), 3); assert.equal(stepsAfter('r11'), 1); assert.equal(stepsAfter('h12'), 99);
  let p = loadStory(mem()); assert.equal(stepsNow(p, 'rin'), 12);
  p = winAll(p, 'rin', ['r1', 'r2', 'r3']); assert.equal(stepsNow(p, 'rin'), 10); assert.equal(stepsNow(p, 'hinata'), 12);
});

test('新しい進みは両方の道すじが 1 話から', () => {
  const p = loadStory(mem());
  assert.equal(STORY_KEY, 'tn-story-v3');
  assert.equal(p.routes.hinata.current, 'h1'); assert.equal(p.routes.rin.current, 'r1'); assert.equal(p.last, null); assert.equal(p.legacyYui, false);
});

test('前の物語の保存（v1・v2）: 新しい物語は始めから。両方を終えていた人は、ユイが使えるまま', () => {
  const s = mem(); s.setItem('tn-story-v1', JSON.stringify({ v: 1, current: 's2', cleared: ['s1'], losses: {}, skipped: [] }));
  assert.equal(loadStory(s).routes.hinata.current, 'h1'); assert.equal(isFresh(s), false);
  const route = (cur, done) => ({ current: cur, cleared: [], losses: {}, skipped: [], done, strong: false });
  const s2 = mem(); s2.setItem('tn-story-v2', JSON.stringify({ v: 2, last: 'rin', seenTrue: true, routes: { hinata: route('hf2', true), rin: route('rf2', true) } }));
  const p = loadStory(s2);
  assert.equal(p.legacyYui, true); assert.ok(unlocks(p).has('yui')); assert.equal(p.routes.rin.current, 'r1'); assert.equal(p.routes.rin.done, false); assert.equal(p.seenTrue, false);
  const s3 = mem(); s3.setItem('tn-story-v2', JSON.stringify({ v: 2, last: 'rin', routes: { hinata: route('h2', false), rin: route('rf2', true) } }));
  assert.equal(loadStory(s3).legacyYui, false);
  for (const bad of ['{oops', '"x"', '{"v":2}', '{"v":2,"routes":null}', '{"v":2,"routes":{"hinata":3}}']) { const b = mem(); b.setItem('tn-story-v2', bad); assert.equal(loadStory(b).routes.hinata.current, 'h1', bad); }
  const s4 = mem(); s4.setItem('tn-story-v2', s2.getItem('tn-story-v2')); saveStory(s4, startStage(loadStory(mem()), 'rin', 'r2'));
  assert.equal(loadStory(s4).routes.rin.current, 'r2'); assert.equal(loadStory(s4).legacyYui, false, 'v3 があれば古いものは見ない');
});

test('12 話まで勝つと done・次は null・もう一方は変わらない', () => {
  const p = winAll(loadStory(mem()), 'rin');
  assert.equal(p.routes.rin.done, true); assert.deepEqual(p.routes.rin.cleared, IDS('rin'));
  assert.equal(p.routes.hinata.current, 'h1'); assert.equal(p.last, 'rin');
});

test('1 回負けで手加減 1 段・2 回で 2 段（それより先は増えない）、2 回でとばせる', () => {
  let p = loadStory(mem());
  assert.equal(assistFor(p, 'hinata', 'h1'), 0);
  p = recordStage(p, 'hinata', 'h1', 'lose'); assert.equal(assistFor(p, 'hinata', 'h1'), 1); assert.equal(canSkip(p, 'hinata', 'h1'), false);
  p = recordStage(p, 'hinata', 'h1', 'lose'); assert.equal(assistFor(p, 'hinata', 'h1'), 2); assert.equal(canSkip(p, 'hinata', 'h1'), true);
  p = recordStage(p, 'hinata', 'h1', 'lose'); assert.equal(assistFor(p, 'hinata', 'h1'), 2);
  assert.equal(assistFor(p, 'rin', 'r1'), 0);
});

test('手助けの量: 1 話は 2 回助かる・開幕の弱めなし・消すたびに届く・時間で強くなる。ほかの話は助けと少しの攻撃だけ。負けるたびに増える', () => {
  for (const id of ['h1', 'r1']) {
    const h = stageHelp(stageById(id), 0);
    assert.equal(h.rescue, 2, id); assert.equal(h.opening, false, id); assert.ok(h.clear > 0, id); assert.ok(h.boost.length > 0, id);
  }
  for (const st of ALL().filter(s => !['h1', 'r1'].includes(s.id))) {
    const zero = stageHelp(st, 0), one = stageHelp(st, 1), two = stageHelp(st, 2);
    assert.ok(zero.rescue >= 1, st.id); assert.equal(zero.opening, undefined, st.id); assert.deepEqual(zero.boost, [], st.id);
    assert.equal(one.rescue, zero.rescue + 1, st.id); assert.equal(two.rescue, zero.rescue + 2, st.id);
    assert.ok(one.clear > zero.clear && two.clear > one.clear, st.id); assert.equal(one.opening, false, st.id);
  }
  const h1 = stageById('h1'), r1 = stageById('r1');
  assert.ok(Math.abs(stageHelp(h1, 0).clear * CFG.convT - h1.help.clearCells) < 1e-9);
  assert.ok(Math.abs(stageHelp(r1, 0).clear * CFG.convN - r1.help.clearCells) < 1e-9);
});

test('うまい人（1 話を 45 秒かからず、助けなしで勝った）には、2 話から手助けをつけない。負けたらつく', () => {
  let p = loadStory(mem());
  p = recordStage(p, 'hinata', 'h1', 'win', { sec: FAST_WIN_SEC - 1, rescued: 0 });
  assert.equal(p.routes.hinata.strong, true); assert.equal(helpFor(p, 'hinata', 'h2'), null); assert.equal(helpFor(p, 'hinata', 'h12'), null);
  const s = mem(); saveStory(s, p); assert.equal(loadStory(s).routes.hinata.strong, true, '保存にも残る');
  p = recordStage(p, 'hinata', 'h2', 'lose', { sec: 30, rescued: 0 });
  assert.equal(p.routes.hinata.strong, false); assert.ok(helpFor(p, 'hinata', 'h2').rescue >= 2);
  const win = o => recordStage(loadStory(mem()), 'rin', 'r1', 'win', o).routes.rin.strong;
  assert.equal(win({ sec: 60, rescued: 0 }), false); assert.equal(win({ sec: 30, rescued: 1 }), false); assert.equal(win(), false);
});

test('引き分けは負けに数えない・とばすと印が残り次へ・勝つと負けの回数は 0・物を変えない', () => {
  assert.equal(recordStage(loadStory(mem()), 'hinata', 'h2', 'draw').routes.hinata.losses.h2 ?? 0, 0);
  const p = skipStage(loadStory(mem()), 'rin', 'r1'); assert.deepEqual(p.routes.rin.skipped, ['r1']); assert.equal(p.routes.rin.current, 'r2');
  let q = recordStage(loadStory(mem()), 'hinata', 'h2', 'lose'); q = recordStage(q, 'hinata', 'h2', 'win', { sec: 90, rescued: 1 }); assert.equal(assistFor(q, 'hinata', 'h2'), 0);
  const p0 = loadStory(mem()); const p1 = recordStage(p0, 'hinata', 'h1', 'lose'); assert.notEqual(p0, p1); assert.deepEqual(p0.routes.hinata.losses, {});
});

test('途中で閉じたら同じ話から。壊れた保存は新しい進み。片方だけ壊れていれば、もう片方は残す', () => {
  const s = mem(); saveStory(s, startStage(loadStory(s), 'hinata', 'h7')); assert.equal(loadStory(s).routes.hinata.current, 'h7'); assert.equal(loadStory(s).last, 'hinata');
  for (const bad of ['{oops', '"str"', 'null', '{"v":9}', '{"v":3,"routes":{"hinata":{"current":"zz"}}}']) {
    const b = mem(); b.setItem(STORY_KEY, bad); const p = loadStory(b);
    assert.equal(p.routes.hinata.current, 'h1', bad); assert.equal(p.routes.rin.current, 'r1', bad);
  }
  const b = mem(), p0 = winAll(loadStory(mem()), 'rin');
  b.setItem(STORY_KEY, JSON.stringify({ ...p0, seenTrue: true, routes: { ...p0.routes, hinata: { current: 'zz' } } }));
  const p = loadStory(b); assert.equal(p.routes.hinata.current, 'h1'); assert.equal(p.routes.rin.done, true); assert.equal(p.seenTrue, true);
  for (const [v, want] of [[-1, 0], [0.5, 0], [1.7, 1], [99, 2], ['3', 0], [null, 0]]) {
    const c = mem(), q = loadStory(mem()); saveStory(c, { ...q, last: 'rin', routes: { ...q.routes, rin: { ...q.routes.rin, losses: { r1: v } } } });
    assert.equal(assistFor(loadStory(c), 'rin', 'r1'), want, String(v));
  }
});

test('結末: 片方だけ → その道すじ（2 場面）、両方の 1 回目 → 本当の結末、2 回目からは無し。おまけは本当の結末のあと', () => {
  for (const k of ['hinata', 'rin', 'true']) { assert.equal(ENDINGS[k].length, 2); for (const sc of ENDINGS[k]) assert.ok(sc.some(e => e.key), k); }
  let p = winAll(loadStory(mem()), 'hinata'); assert.equal(endingFor(p, 'hinata'), 'hinata'); assert.equal(bonusOpen(p), false);
  p = winAll(p, 'rin', IDS('rin').slice(0, 11)); p = skipStage(p, 'rin', 'r12');
  assert.equal(p.routes.rin.done, true); assert.equal(endingFor(p, 'rin'), 'true');
  p = markTrueSeen(p); assert.equal(endingFor(p, 'rin'), 'none'); assert.equal(bonusOpen(p), true);
  const s = mem(); saveStory(s, p); assert.equal(loadStory(s).seenTrue, true);
  assert.ok(BONUS.intro.length && BONUS.outroWin.length && BONUS.title in JA);
});

test('解禁: コマは 6 話、ユイは道すじ 1 本、祖母の二人は両方', () => {
  let p = loadStory(mem()); assert.deepEqual([...unlocks(p)], []);
  p = winAll(p, 'rin', IDS('rin').slice(0, 6)); assert.deepEqual([...unlocks(p)], ['koma']);
  p = winAll(p, 'rin'); assert.deepEqual([...unlocks(p)].sort(), ['koma', 'yui']);
  p = winAll(p, 'hinata'); assert.deepEqual([...unlocks(p)].sort(), ['elders', 'koma', 'yui']);
});

test('広告の解禁・はじめての人の判定', () => {
  let p = loadStory(mem()); assert.equal(firstStageCleared(p), false); p = recordStage(p, 'rin', 'r1', 'win'); assert.equal(firstStageCleared(p), true);
  const s = mem(); assert.equal(isFresh(s), true); s.setItem('tn-settings-v2', '{}'); assert.equal(isFresh(s), false);
  for (const k of [STORY_KEY, 'tn-story-v2', 'tn-story-v1']) { const a = mem(); a.setItem(k, '{}'); assert.equal(isFresh(a), false, k); }
});

test('話ごとの CPU の攻撃: 段の補正に、話の倍率（atk、無ければ 1）をかける', () => {
  const st = { oppKind: 'tsunagu', level: 'かんたん' };
  assert.equal(stageCpuAtk(st), cpuAtkOf('tsunagu', 'かんたん')); assert.equal(stageCpuAtk({ ...st, atk: 0.5 }), cpuAtkOf('tsunagu', 'かんたん') * 0.5);
});

test('MENU_LEVELS に はじめて は入らない', () => {
  assert.deepEqual(MENU_LEVELS, ['かんたん', 'やさしい', 'ふつう', 'つよい', 'おに']);
  for (const tbl of [AI_T.noise, AI_T.minChain, AI_T.atk, AI_N.speed, AI_N.noise, AI_N.minChain, AI_N.raiseBelow, AI_N.atk]) assert.ok('はじめて' in tbl);
  assert.ok('level.はじめて' in JA && 'level.はじめて' in EN);
});

// ---- 本気・雲が割れる ----
const mk = (kinds, opts = {}) => createMatch({ cfg: CFG, kinds, seeds: [1, 2], ...opts });
test('本気の条件: 20 秒より後で、90 秒たつか、相手の盤が危ないとき', () => {
  const m = mk(['tsunagu', 'tsunagu']);
  m.frame = 89 * 60; assert.equal(honkiDue(m), false); m.frame = 90 * 60; assert.equal(honkiDue(m), true); m.frame = 30 * 60; assert.equal(honkiDue(m), false);
  const g = m.players[1].board.grid, fill = n => { for (let y = 0; y < 13; y++) g[y].fill(0); for (let k = 0; k < n; k++) g[12 - Math.floor(k / 6)][k % 6] = 1; };
  fill(39); assert.equal(honkiDue(m), false, '39 マス'); fill(40); assert.equal(honkiDue(m), true, '40 マス'); fill(54); assert.equal(honkiDue(m), false, '出口の列が高い');
  fill(40); m.frame = 19 * 60; assert.equal(honkiDue(m), false, '20 秒より前は出ない');
  const n = mk(['naraberu', 'naraberu']); n.frame = 30 * 60; assert.equal(honkiDue(n), false);
  const C = n.players[1].board.C, col = h => { for (let y = 0; y < 24; y++) C[y * 6] = y >= 24 - h ? 1 : 0; };
  for (let i = TOP * 6; i < (TOP + 2) * 6; i++) C[i] = 9; assert.equal(honkiDue(n), false, '降ってくる途中のおじゃま');
  for (let i = TOP * 6; i < (TOP + 2) * 6; i++) C[i] = 0;
  col(9); assert.equal(honkiDue(n), false); col(10); assert.equal(honkiDue(n), true); col(12); assert.equal(honkiDue(n), false, '天井');
});
test('本気: 途中で CPU の攻撃の倍率を変えられる（setCpuAtk）', () => {
  const m = mk(['tsunagu', 'tsunagu'], { cpuAtk: [1, 0.8] }); m.frame = 120 * 60;
  const before = m.attackMul(1); m.setCpuAtk(1, 1.2); assert.ok(Math.abs(m.attackMul(1) / before - 1.2 / 0.8) < 1e-9);
});
test('雲が割れる: 20 秒より後で、2 連鎖が決まったか、決めた秒を過ぎたとき。その仕掛けがない話では割れない', () => {
  const m = mk(['tsunagu', 'naraberu']), r = { breakSec: 35 };
  m.frame = 19 * 60; assert.equal(breakDue(m, r, 5), false); m.frame = 21 * 60; assert.equal(breakDue(m, r, 1), false); assert.equal(breakDue(m, r, 2), true);
  m.frame = 36 * 60; assert.equal(breakDue(m, r, 0), true); assert.equal(breakDue(m, {}, 5), false); assert.equal(breakDue(m, undefined, 5), false);
});

test('人物帳: 会った話を越えると並び、本当のことが分かる話を越えると 2 行目。文は日英にある', () => {
  let p = loadStory(mem());
  assert.deepEqual(peopleMet(p).map(x => x.id), ['hinata', 'rin']);
  p = winAll(p, 'hinata', IDS('hinata').slice(0, 8));
  const met = Object.fromEntries(peopleMet(p).map(x => [x.id, x.lines]));
  assert.equal(met.momo, 2); assert.equal(met.suzu, 2); assert.equal(met.yui, 1); assert.equal(met.koma, 2); assert.equal(met.akari, 1); assert.equal(met.nanashi, undefined); assert.equal(met.shizuku, undefined);
  for (const [id] of PEOPLE) for (const k of [0, 1]) assert.ok(`people.${id}.${k}` in JA && `people.${id}.${k}` in EN, `${id}.${k}`);
});

test('地図から前の話を遊び直しても、栞（つづきから）は いちばん先のまま。勝っても戻らない・とばしても戻らない', () => {
  let p = winAll(loadStory(mem()), 'hinata', IDS('hinata').slice(0, 7));
  assert.equal(p.routes.hinata.current, 'h8');
  p = startStage(p, 'hinata', 'h2');
  assert.equal(p.routes.hinata.current, 'h8', '遊び直しを始めても栞は h8');
  p = recordStage(p, 'hinata', 'h2', 'win', { sec: 90, rescued: 0 });
  assert.equal(p.routes.hinata.current, 'h8', '遊び直しで勝っても栞は h8');
  p = skipStage(p, 'hinata', 'h3');
  assert.equal(p.routes.hinata.current, 'h8', '遊び直しの話をとばしても栞は h8');
  p = startStage(p, 'hinata', 'h8');
  p = recordStage(p, 'hinata', 'h8', 'win', { sec: 90, rescued: 0 });
  assert.equal(p.routes.hinata.current, 'h9', '先の話を勝てば進む');
});

test('物語をはじめからにしても、使えるようになった人（コマ・ユイ・祖母の二人）はそのまま。保存して読み直しても残る', () => {
  let p = winAll(loadStory(mem()), 'hinata');
  p = winAll(p, 'rin');
  assert.deepEqual([...unlocks(p)].sort(), ['elders', 'koma', 'yui']);
  const r = resetStory(p);
  assert.equal(r.routes.hinata.current, 'h1'); assert.equal(r.routes.rin.done, false); assert.equal(r.seenTrue, false);
  assert.deepEqual([...unlocks(r)].sort(), ['elders', 'koma', 'yui']);
  const s = mem(); saveStory(s, r);
  assert.deepEqual([...unlocks(loadStory(s))].sort(), ['elders', 'koma', 'yui']);
  const few = resetStory(winAll(loadStory(mem()), 'rin', IDS('rin').slice(0, 6)));
  assert.deepEqual([...unlocks(few)], ['koma'], 'まだの人は増えない');
  const s2 = mem(); s2.setItem(STORY_KEY, JSON.stringify({ ...r, legacyYui: false, kept: ['koma', 'nanashi', 3] }));
  assert.deepEqual([...unlocks(loadStory(s2))], ['koma'], '知らない名前は捨てる');
});

test('物語の入口: 主人公を選ぶのは初めの 1 回だけ。終えたら次はもう一人、両方終えたら本当の結末、そのあとは最後の道すじ', () => {
  const p0 = loadStory(mem());
  assert.deepEqual(storyEntry(p0), { pick: true });
  const p1 = startStage(p0, 'rin', 'r1');
  assert.deepEqual(storyEntry(p1), { route: 'rin' });
  const p2 = winAll(p1, 'rin');
  assert.deepEqual(storyEntry(p2), { route: 'hinata' }, 'りんを終えたら、次はひなた');
  const p3 = winAll(startStage(p2, 'hinata', 'h1'), 'hinata');
  assert.deepEqual(storyEntry(p3), { route: 'hinata', ending: true }, '両方を終えて、本当の結末をまだ見ていない');
  assert.deepEqual(storyEntry(markTrueSeen(p3)), { route: 'hinata' });
  const p4 = winAll(p0, 'hinata', ['h1']);
  assert.deepEqual(storyEntry({ ...p4, last: null }), { route: 'hinata' }, '栞が無くても、始めた道すじがあればそこへ');
});

test('物語の地図の段: 終えた段と、いまの段と、次の段の番号だけ。その先は見せない', () => {
  const p = winAll(startStage(loadStory(mem()), 'hinata', 'h1'), 'hinata', ['h1', 'h2', 'h3', 'h4']);
  const rs = rungsOf(p, 'hinata');
  assert.equal(rs.length, 12);
  assert.deepEqual(rs.map(r => r.state), ['done', 'done', 'done', 'done', 'cur', 'next', 'far', 'far', 'far', 'far', 'far', 'far']);
  assert.deepEqual(rs.slice(0, 2).map(r => [r.id, r.n]), [['h1', 1], ['h2', 2]]);
  const q = skipStage(p, 'hinata', 'h5');
  assert.equal(rungsOf(q, 'hinata')[4].state, 'done'); assert.equal(rungsOf(q, 'hinata')[4].skipped, true); assert.equal(rungsOf(q, 'hinata')[5].state, 'cur');
  assert.ok(rungsOf(winAll(p, 'hinata'), 'hinata').every(r => r.state === 'done'), '終えた道すじは全部が終えた段');
  assert.deepEqual(rungsOf(loadStory(mem()), 'rin').slice(0, 3).map(r => r.state), ['cur', 'next', 'far']);
});

// 2026-11-29 依頼主「10 分以上離脱させない仕組みを確実に」: 勝ったあとの見通し（次に何が起きるか・あと何話か）
test('見通し: コマが仲間になるまで あと何話 → そのあとは この物語のこり何話 → 終えたら無し', () => {
  let p = loadStory(mem());
  p = recordStage(p, 'hinata', 'h1', 'win', { sec: 90, rescued: 1 });
  assert.deepEqual(goalAfter(p, 'hinata'), { kind: 'unlock', who: 'koma', left: 5 });
  p = winAll(p, 'hinata', IDS('hinata').slice(1, 5));
  assert.deepEqual(goalAfter(p, 'hinata'), { kind: 'unlock', who: 'koma', left: 1 });
  p = recordStage(p, 'hinata', 'h6', 'win', { sec: 90, rescued: 1 });
  assert.deepEqual(goalAfter(p, 'hinata'), { kind: 'left', left: 6 });
  assert.deepEqual(goalAfter(p, 'rin'), { kind: 'left', left: 12 }, 'コマはもう仲間（もう一方の道ではのこりだけ）');
  p = winAll(p, 'hinata', IDS('hinata').slice(6));
  assert.equal(goalAfter(p, 'hinata'), null, '終えた道は無し');
});
