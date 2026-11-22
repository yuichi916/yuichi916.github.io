import test from 'node:test';
import assert from 'node:assert/strict';
import JA from '../../assets/tsunagu-naraberu/text-ja.js';
import EN from '../../assets/tsunagu-naraberu/text-en.js';
import { CHAR, EXPRESSIONS } from '../../assets/tsunagu-naraberu/characters.js';
import { LEVELS, MENU_LEVELS, AI_T, AI_N } from '../../assets/tsunagu-naraberu/config.js';
import {
  STORY, STORY_KEY, loadStory, saveStory, startStage, recordStage, skipStage, assistFor, canSkip, nextStageId, isFresh,
} from '../../assets/tsunagu-naraberu/story.js';

function mem() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

test('story: 新しい進みは s1 から', () => assert.equal(loadStory(mem()).current, 's1'));

test('story: s1 に勝つと s2', () => {
  const p = recordStage(loadStory(mem()), 's1', 'win');
  assert.equal(p.current, 's2'); assert.deepEqual(p.cleared, ['s1']);
});

test('story: 同じ話に 2 回勝っても cleared は 1 つ', () => {
  let p = recordStage(loadStory(mem()), 's1', 'win');
  p = recordStage(startStage(p, 's1'), 's1', 'win');
  assert.deepEqual(p.cleared, ['s1']);
});

test('story: 2 回負けで手加減、3 回でとばせる', () => {
  let p = loadStory(mem()); p = recordStage(p, 's1', 'lose'); assert.equal(assistFor(p, 's1'), 0);
  p = recordStage(p, 's1', 'lose'); assert.equal(assistFor(p, 's1'), 1); assert.equal(canSkip(p, 's1'), false);
  p = recordStage(p, 's1', 'lose'); assert.equal(canSkip(p, 's1'), true);
  assert.equal(p.current, 's1');
});

test('story: 引き分けは負けと同じに数える', () => {
  const p = recordStage(loadStory(mem()), 's2', 'draw');
  assert.equal(p.losses.s2, 1);
});

test('story: とばすと印が残り、次の話へ', () => {
  const p = skipStage(loadStory(mem()), 's1');
  assert.deepEqual(p.skipped, ['s1']); assert.equal(p.current, 's2');
});

test('story: reload mid-stage resumes same stage', () => {
  const s = mem(); saveStory(s, startStage(loadStory(s), 's2')); assert.equal(loadStory(s).current, 's2');
});

test('story: 壊れた保存は新しい進み', () => {
  for (const bad of ['{oops', '"str"', 'null', '{"v":9}', '{"v":1,"current":"zz"}']) {
    const s = mem(); s.setItem(STORY_KEY, bad);
    const p = loadStory(s);
    assert.equal(p.current, 's1', bad); assert.deepEqual(p.cleared, []);
  }
});

test('story: 進みは物を変えずに新しい物を返す', () => {
  const p0 = loadStory(mem()); const p1 = recordStage(p0, 's1', 'lose');
  assert.notEqual(p0, p1); assert.deepEqual(p0.losses, {});
});

test('story: 次の話と最後の話', () => {
  assert.equal(nextStageId('s1'), 's2');
  assert.equal(nextStageId(STORY[STORY.length - 1].id), null);
});

test('story: はじめての人の判定', () => {
  const s = mem(); assert.equal(isFresh(s), true);
  s.setItem('tn-settings-v2', '{}'); assert.equal(isFresh(s), false);
  const s2 = mem(); s2.setItem(STORY_KEY, '{}'); assert.equal(isFresh(s2), false);
});

test('story: 全部の Line の key が ja/en にあり、話し手と表情が正しい', () => {
  for (const st of STORY) {
    assert.ok(CHAR[st.hero] && CHAR[st.opp], st.id);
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
});

test('story: s1 は遊び方つき・はじめての CPU、s2 はすずのいたずら', () => {
  const [s1, s2] = STORY;
  assert.equal(s1.id, 's1'); assert.equal(s1.tutorial, 'tsunagu'); assert.equal(s1.level, 'はじめて');
  assert.equal(s1.hero, 'hinata'); assert.equal(s1.opp, 'momo');
  assert.equal(s2.id, 's2'); assert.equal(s2.opp, 'suzu'); assert.equal(typeof s2.setup, 'function');
});

test('MENU_LEVELS に はじめて は入らない', () => {
  assert.ok(!MENU_LEVELS.includes('はじめて') && LEVELS['はじめて']);
  assert.deepEqual(MENU_LEVELS, ['かんたん', 'やさしい', 'ふつう', 'つよい', 'おに']);
  for (const tbl of [AI_T.noise, AI_T.minChain, AI_T.atk, AI_N.speed, AI_N.noise, AI_N.minChain, AI_N.raiseBelow, AI_N.atk]) assert.ok('はじめて' in tbl);
  assert.ok('level.はじめて' in JA && 'level.はじめて' in EN);
});
