import test from 'node:test';
import assert from 'node:assert/strict';
import JA from '../../assets/tsunagu-naraberu/text-ja.js';
import EN from '../../assets/tsunagu-naraberu/text-en.js';
import { CHAR, EXPRESSIONS } from '../../assets/tsunagu-naraberu/characters.js';
import { LEVELS, MENU_LEVELS, AI_T, AI_N } from '../../assets/tsunagu-naraberu/config.js';
import {
  ROUTES, STORY, STORY_KEY, loadStory, saveStory, startStage, recordStage, skipStage, assistFor, canSkip,
  nextStageId, stageById, routeOf, isFresh, firstStageCleared,
} from '../../assets/tsunagu-naraberu/story.js';

function mem() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}
const ALL = () => ROUTES.flatMap((r) => STORY[r]);

test('story v2: 新しい進みは両方の道すじが 1 話から', () => {
  const p = loadStory(mem());
  assert.equal(STORY_KEY, 'tn-story-v2');
  assert.equal(p.routes.hinata.current, 'h1'); assert.equal(p.routes.rin.current, 'r1'); assert.equal(p.last, null);
  assert.equal(p.routes.hinata.done, false);
});

test('story v2: v1 の保存を読み替える', () => {
  const s = mem(); s.setItem('tn-story-v1', JSON.stringify({ v: 1, current: 's2', cleared: ['s1'], losses: { s2: 1 }, skipped: [] }));
  const p = loadStory(s);
  assert.equal(p.routes.hinata.current, 'h2'); assert.deepEqual(p.routes.hinata.cleared, ['h1']); assert.equal(p.routes.hinata.losses.h2, 1);
  assert.equal(p.routes.rin.current, 'r1'); assert.equal(p.last, 'hinata');
});

test('story v2: v2 があれば v1 は見ない', () => {
  const s = mem();
  s.setItem('tn-story-v1', JSON.stringify({ v: 1, current: 's2', cleared: ['s1'], losses: {}, skipped: [] }));
  saveStory(s, startStage(loadStory(mem()), 'rin', 'r2'));
  const p = loadStory(s);
  assert.equal(p.routes.rin.current, 'r2'); assert.equal(p.routes.hinata.current, 'h1'); assert.equal(p.last, 'rin');
});

test('story v2: 3 話に勝つと done・次は null・もう一方は変わらない', () => {
  let p = loadStory(mem());
  for (const id of ['r1', 'r2', 'r3']) p = recordStage(p, 'rin', id, 'win');
  assert.equal(p.routes.rin.done, true); assert.deepEqual(p.routes.rin.cleared, ['r1', 'r2', 'r3']);
  assert.equal(nextStageId('rin', 'r3'), null); assert.equal(nextStageId('hinata', 'h1'), 'h2');
  assert.equal(p.routes.hinata.current, 'h1');
});

test('story v2: 2 回負けで手加減、3 回でとばせる', () => {
  let p = loadStory(mem());
  p = recordStage(p, 'hinata', 'h1', 'lose'); assert.equal(assistFor(p, 'hinata', 'h1'), 0);
  p = recordStage(p, 'hinata', 'h1', 'lose'); assert.equal(assistFor(p, 'hinata', 'h1'), 1); assert.equal(canSkip(p, 'hinata', 'h1'), false);
  p = recordStage(p, 'hinata', 'h1', 'lose'); assert.equal(canSkip(p, 'hinata', 'h1'), true);
  assert.equal(assistFor(p, 'rin', 'r1'), 0);
});

test('story v2: 引き分けは負けに数えない', () => {
  const p = recordStage(loadStory(mem()), 'hinata', 'h2', 'draw');
  assert.equal(p.routes.hinata.losses.h2 ?? 0, 0);
});

test('story v2: とばすと印が残り、次の話へ', () => {
  const p = skipStage(loadStory(mem()), 'rin', 'r1');
  assert.deepEqual(p.routes.rin.skipped, ['r1']); assert.equal(p.routes.rin.current, 'r2');
});

test('story v2: reload mid-stage resumes same stage', () => {
  const s = mem(); saveStory(s, startStage(loadStory(s), 'hinata', 'h2'));
  const p = loadStory(s); assert.equal(p.routes.hinata.current, 'h2'); assert.equal(p.last, 'hinata');
});

test('story v2: 壊れた保存は新しい進み', () => {
  for (const bad of ['{oops', '"str"', 'null', '{"v":9}', '{"v":2,"routes":{"hinata":{"current":"zz"}}}']) {
    const s = mem(); s.setItem(STORY_KEY, bad);
    const p = loadStory(s);
    assert.equal(p.routes.hinata.current, 'h1', bad); assert.equal(p.routes.rin.current, 'r1', bad);
  }
});

test('story v2: 進みは物を変えずに新しい物を返す', () => {
  const p0 = loadStory(mem()); const p1 = recordStage(p0, 'hinata', 'h1', 'lose');
  assert.notEqual(p0, p1); assert.deepEqual(p0.routes.hinata.losses, {});
});

test('story v2: 広告の解禁はどちらかの 1 話を勝ち終えてから', () => {
  let p = loadStory(mem()); assert.equal(firstStageCleared(p), false);
  p = recordStage(p, 'rin', 'r1', 'win'); assert.equal(firstStageCleared(p), true);
});

test('story v2: 話の id と道すじ', () => {
  assert.deepEqual(STORY.hinata.map((s) => s.id), ['h1', 'h2', 'h3']);
  assert.deepEqual(STORY.rin.map((s) => s.id), ['r1', 'r2', 'r3']);
  assert.equal(routeOf('r2'), 'rin'); assert.equal(routeOf('zz'), null); assert.equal(stageById('h3').opp, 'rin');
});

test('story v2: はじめての人の判定', () => {
  const s = mem(); assert.equal(isFresh(s), true);
  s.setItem('tn-settings-v2', '{}'); assert.equal(isFresh(s), false);
  const s1 = mem(); s1.setItem('tn-story-v1', '{}'); assert.equal(isFresh(s1), false);
  const s2 = mem(); s2.setItem(STORY_KEY, '{}'); assert.equal(isFresh(s2), false);
});

test('story v2: 全部の Line の key が ja/en にあり、話し手・表情・派・段が正しい', () => {
  for (const st of ALL()) {
    assert.ok(CHAR[st.hero] && CHAR[st.opp], st.id);
    assert.equal(st.hero, st.route === 'hinata' ? 'hinata' : 'rin');
    assert.equal(CHAR[st.hero].faction, st.heroKind);
    assert.equal(CHAR[st.opp].faction, st.oppKind);
    assert.ok(LEVELS[st.level], st.level);
    assert.ok(st.tipsKey in JA && st.tipsKey in EN, st.tipsKey);
    for (const part of ['intro', 'preMatch', 'outroWin']) {
      const lines = st[part] || [];
      if (part !== 'preMatch') assert.ok(lines.length >= 2 && lines.length <= 4, `${st.id}.${part} は 2〜4 行`);
      for (const l of lines) {
        assert.ok(l.key in JA && l.key in EN, l.key);
        assert.ok([st.hero, st.opp].includes(l.who), `${l.key} の話し手`);
        assert.ok(EXPRESSIONS.includes(l.expr), `${l.key} の表情`);
      }
    }
  }
  assert.ok('story.m2end' in JA && 'story.m2end' in EN);
});

test('story v2: 1 話は遊び方つき・はじめての CPU、h2 はすずのいたずら', () => {
  const [h1, h2] = STORY.hinata, [r1] = STORY.rin;
  assert.equal(h1.tutorial, 'tsunagu'); assert.equal(h1.level, 'はじめて'); assert.equal(h1.opp, 'momo');
  assert.equal(r1.tutorial, 'naraberu'); assert.equal(r1.level, 'はじめて'); assert.equal(r1.opp, 'suzu');
  assert.equal(h2.opp, 'suzu'); assert.equal(typeof h2.setup, 'function');
});

test('MENU_LEVELS に はじめて は入らない', () => {
  assert.ok(!MENU_LEVELS.includes('はじめて') && LEVELS['はじめて']);
  assert.deepEqual(MENU_LEVELS, ['かんたん', 'やさしい', 'ふつう', 'つよい', 'おに']);
  for (const tbl of [AI_T.noise, AI_T.minChain, AI_T.atk, AI_N.speed, AI_N.noise, AI_N.minChain, AI_N.raiseBelow, AI_N.atk]) assert.ok('はじめて' in tbl);
  assert.ok('level.はじめて' in JA && 'level.はじめて' in EN);
});

test('story v2: M1 で 2 話まで勝った人は 3 話から', () => {
  const s = mem(); s.setItem('tn-story-v1', JSON.stringify({ v: 1, current: 's2', cleared: ['s1', 's2'], losses: {}, skipped: [] }));
  const p = loadStory(s);
  assert.equal(p.routes.hinata.current, 'h3'); assert.deepEqual(p.routes.hinata.cleared, ['h1', 'h2']);
});

test('話ごとの CPU の攻撃: 段の補正に、話の倍率（atk、無ければ 1）をかける', async () => {
  const { stageCpuAtk, STORY } = await import('../../assets/tsunagu-naraberu/story.js');
  const { cpuAtkOf } = await import('../../assets/tsunagu-naraberu/config.js');
  const st = { oppKind: 'tsunagu', level: 'かんたん' };
  assert.equal(stageCpuAtk(st), cpuAtkOf('tsunagu', 'かんたん'));
  assert.equal(stageCpuAtk({ ...st, atk: 0.5 }), cpuAtkOf('tsunagu', 'かんたん') * 0.5);
  for (const s of Object.values(STORY).flat()) assert.ok(stageCpuAtk(s) > 0 && stageCpuAtk(s) <= 2, s.id);
});
