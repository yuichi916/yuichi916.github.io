// お手本の自動（demoplay.js）: 課題の手本どおりに盤を動かすと、どの課題も必ず達成する。人の操作なしで、決まった時間のうちに
import test from 'node:test';
import assert from 'node:assert/strict';
import { CFG } from '../../assets/tsunagu-naraberu/config.js';
import { STORY_TUTORIAL, TUTORIAL_KIND, storyTutorialCfg } from '../../assets/tsunagu-naraberu/tutorial.js';
import { createPractice } from '../../assets/tsunagu-naraberu/practice.js';
import { createShowcase } from '../../assets/tsunagu-naraberu/showcase.js';
import { createDemoPlay } from '../../assets/tsunagu-naraberu/demoplay.js';

const NONE = { left: false, right: false, up: false, down: false, a: false, b: false, downHeld: false, bHeld: false };
const make = (kind, st, seed) => (st.showcase
  ? createShowcase({ cfg: storyTutorialCfg(CFG, st), kind, oppKind: kind, seed, setup: st.setup })
  : createPractice({ cfg: storyTutorialCfg(CFG, st), kind, seed, setup: st.setup }));

for (const [name, steps] of Object.entries(STORY_TUTORIAL)) {
  const kind = TUTORIAL_KIND[name];
  steps.forEach((st, i) => {
    test(`お手本の自動 ${name} ${i + 1} ${st.id}: 6 秒のうちに達成する`, () => {
      for (const seed of [11 + i, 1]) {
        const m = make(kind, st, seed), d = createDemoPlay(st.demo), ev = [];
        let at = -1;
        for (let f = 0; f < 360 && at < 0; f++) {
          const o = { ...NONE, ...d.next(m.players[0].board) };
          ev.push(...m.step([o]));
          if (st.goal(m.players[0].board, ev)) at = f;
        }
        assert.ok(at > 0, `達成しない（seed ${seed}）`);
        assert.ok(at >= 30, `手本の手が見える前に動いている（${at} 刻み）`);
      }
    });
  });
}

test('お手本の自動: 操作する組が無い間は待つ・終わったら何もしない', () => {
  const d = createDemoPlay([{ act: 'aim', col: 0 }, { act: 'drop' }]);
  for (let f = 0; f < 100; f++) assert.deepEqual(Object.values(d.next({ kind: 'tsunagu', piece: null })).filter(Boolean), []);
  const p = { x: 2 }; let drops = 0;
  for (let f = 0; f < 200; f++) { const o = d.next({ kind: 'tsunagu', piece: p }); if (o.left) p.x--; if (o.right) p.x++; if (o.up) drops++; }
  assert.equal(p.x, 0); assert.equal(drops, 1); assert.equal(d.done, true);
});
