import test from 'node:test';
import assert from 'node:assert/strict';
import { ruleCards, introSec } from '../../assets/tsunagu-naraberu/rules_intro.js';
import { STORY } from '../../assets/tsunagu-naraberu/story.js';

// 2026-11-28 依頼主「ギミックが違うステージの意味がわからない」: 試合の前に、絵の札と盤の上の実演で 1 回見せる（設計 28c-1・2）
test('ruleCards: 仕掛けの札は 1 話に 2 枚まで、大事な順（共闘・盾・空が低い・積もった色・さかさ・ゆっくり）', () => {
  assert.deepEqual(ruleCards({ shield: { chain: 2 }, slow: 0.4 }).map(c => c.key), ['shield', 'slow']);
  assert.deepEqual(ruleCards({ low: 2 }).map(c => c.key), ['low']);
  assert.deepEqual(ruleCards({ flip: true, breakSec: 35 }).map(c => c.key), ['flip'], '雲が割れるのは話の山場なので先に見せない');
  assert.deepEqual(ruleCards({ coop: { hp: 150 }, low: 1, shield: {} }).map(c => c.key), ['coop', 'shield']);
  assert.deepEqual(ruleCards({}), []);
  assert.deepEqual(ruleCards(undefined), []);
  for (const c of ruleCards({ low: 2 })) assert.equal(c.label, `rule.${c.key}`);
});

test('introSec: 札があるときだけ、開始の合図の前に 1.4 秒（札が 2 枚なら 2.2 秒）', () => {
  assert.equal(introSec({}), 0);
  assert.equal(introSec({ low: 2 }), 1.4);
  assert.equal(introSec({ shield: { chain: 2 }, slow: 0.4 }), 2.2);
});

test('物語の仕掛けのある話には、どれも札が出る（さかさだけの話も）', () => {
  let n = 0;
  for (const st of Object.values(STORY).flat()) {
    const r = st.rules || {};
    const has = ['coop', 'shield', 'low', 'fill', 'flip', 'slow'].some(k => r[k]);
    if (has) { n++; assert.ok(ruleCards(r).length > 0, st.id); }
  }
  assert.ok(n >= 15, `仕掛けのある話 ${n}`);
});
