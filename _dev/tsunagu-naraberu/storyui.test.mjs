// 会話の画面の、DOM を使わない部分: 文字送り・自動送り・演出の長さ・とばすの約束・塔の絵
import test from 'node:test';
import assert from 'node:assert/strict';
import { typedCount, autoWait, effectMs, skipAllowed, towerHtml } from '../../assets/tsunagu-naraberu/storyui.js';
import { SCRIPT } from '../../assets/tsunagu-naraberu/story-script.js';
import { setLang, t } from '../../assets/tsunagu-naraberu/i18n.js';

test('文字送り: 速さに合わせて増え、最後は全部。一度に全部の設定・英語は倍', () => {
  assert.equal(typedCount(20, 0, 'normal'), 0); assert.equal(typedCount(20, 0.25, 'normal'), 10); assert.equal(typedCount(20, 9, 'normal'), 20);
  assert.equal(typedCount(20, 0, 'instant'), 20); assert.equal(typedCount(80, 0.25, 'normal', 'en'), 20); assert.equal(typedCount(20, 0.25, '知らない'), 10);
  assert.ok(typedCount(99, 1, 'slow') < typedCount(99, 1, 'normal') && typedCount(99, 1, 'normal') < typedCount(99, 1, 'fast'));
});
test('自動送り: 短い文でも 1.1 秒は待ち、長い文ほど長い', () => { assert.equal(autoWait(3), 1.1); assert.ok(autoWait(40) > autoWait(20)); assert.ok(autoWait(60, 'en') < autoWait(60)); });
test('演出の長さ: ひかえめでは揺れ・光を出さず、ほかも短い。すぐ替える背景は待たない', () => {
  assert.equal(effectMs({ type: 'shake' }, { calm: true }), 0); assert.equal(effectMs({ type: 'flash' }, { calm: true }), 0); assert.ok(effectMs({ type: 'shake' }) > 0);
  assert.equal(effectMs({ type: 'bg', cut: true }), 0); assert.ok(effectMs({ type: 'bg' }) > 0);
  assert.ok(effectMs({ type: 'steps', from: 12, to: 12 }) < effectMs({ type: 'steps', from: 12, to: 11 }));
  for (const s of Object.values(SCRIPT)) for (const list of Object.values(s)) if (Array.isArray(list)) for (const e of list) if (e.cue === 'prop') assert.ok(effectMs({ type: 'prop', name: e.a[0] }) > 0, e.a[0]);
});
test('とばすは、場面が出た直後（0.3 秒）の 2 度押しでは効かない（一度きりの結末が消えないように）', () => {
  assert.equal(skipAllowed(1000, 1080), false); assert.equal(skipAllowed(1000, 1299), false); assert.equal(skipAllowed(1000, 1301), true);
});
test('はかり塔の絵: 12 段のうち n 段が点く', () => {
  const on = n => (towerHtml(n).match(/class="rung on"/g) || []).length;
  assert.equal(on(12), 12); assert.equal(on(3), 3); assert.equal(on(0), 0);
});
test('会話の画面の文: 日英にある', () => {
  for (const lang of ['ja', 'en']) {
    setLang(lang);
    for (const k of ['chapter.1', 'chapter.2', 'chapter.3', 'chapter.1.no', 'chapter.2.no', 'chapter.3.no', 'story.no', 'story.steps', 'story.stepsOpen', 'story.shadow', 'story.log', 'story.auto', 'prop.halfL', 'prop.halfR', 'prop.markTop', 'prop.markUnder']) assert.notEqual(t(k), k, `${lang} ${k}`);
  }
  setLang('ja');
});
