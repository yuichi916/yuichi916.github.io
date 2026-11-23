import test from 'node:test';
import assert from 'node:assert/strict';
import { createScene, sceneControls } from '../../assets/tsunagu-naraberu/storyui.js';

const L3 = [
  { who: 'hinata', expr: 'attack', key: 'story.s1.intro.0' },
  { who: 'momo', expr: 'happy', key: 'story.s1.intro.1' },
  { who: 'hinata', expr: 'win', key: 'story.s1.win.1' },
];

test('scene: 行を順に出し、最後で done', () => {
  const s = createScene(L3);
  assert.equal(s.current().key, L3[0].key);
  assert.equal(s.advance(), true); assert.equal(s.current().key, L3[1].key);
  s.advance();
  assert.equal(s.advance(), false);
  assert.equal(s.done, true);
  assert.equal(s.current(), null);
});

test('scene: skip で即 done', () => {
  const s = createScene(L3); s.skip();
  assert.equal(s.done, true); assert.equal(s.current(), null);
  assert.equal(s.advance(), false);
});

test('scene: 行が無い場面は始めから done', () => {
  const s = createScene([]);
  assert.equal(s.done, true); assert.equal(s.current(), null);
});

test('sceneControls: コントローラーの next で行を進め、最後で finish("done")・skip で finish("skipped")', () => {
  const ends = [], shown = [];
  const s = createScene(L3);
  const c = sceneControls(s, how => ends.push(how), () => shown.push(s.current().key));
  c.next(); assert.deepEqual(shown, [L3[1].key]);
  c.next(); c.next();
  assert.deepEqual(ends, ['done']);
  c.next(); assert.deepEqual(ends, ['done'], '終わったあとは何もしない');
  const ends2 = [];
  const c2 = sceneControls(createScene(L3), how => ends2.push(how), () => {});
  c2.skip(); c2.skip();
  assert.deepEqual(ends2, ['skipped']);
});
