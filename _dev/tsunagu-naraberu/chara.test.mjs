import test from 'node:test';
import assert from 'node:assert/strict';
import { fitBubble } from '../../assets/tsunagu-naraberu/chara.js';

test('fitBubble: 画面の中なら動かさない', () => {
  assert.deepEqual(fitBubble({ bx: 400, tw: 200, W: 1280 }), { shift: 0, scale: 1 });
});

test('fitBubble: 左にはみ出す吹き出しは右へずらす', () => {
  const f = fitBubble({ bx: 100, tw: 320, W: 1280, margin: 6 });
  assert.equal(f.scale, 1);
  assert.equal(100 + f.shift - 160, 6);
});

test('fitBubble: 右にはみ出す吹き出しは左へずらす', () => {
  const f = fitBubble({ bx: 1250, tw: 200, W: 1280, margin: 6 });
  assert.equal(1250 + f.shift + 100, 1274);
});

test('fitBubble: 画面より広い吹き出しは縮めて中に収める', () => {
  const f = fitBubble({ bx: 195, tw: 500, W: 390, margin: 6 });
  assert.ok(f.scale < 1);
  const half = (500 * f.scale) / 2;
  assert.ok(195 + f.shift - half >= 6 - 1e-9 && 195 + f.shift + half <= 384 + 1e-9);
});
