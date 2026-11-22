import test from 'node:test';
import assert from 'node:assert/strict';
import { padKind, glyphHtml, glyphText } from '../../assets/tsunagu-naraberu/padglyph.js';

test('padKind: PlayStation の印なら ps、ほかは xbox', () => {
  assert.equal(padKind('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'), 'ps');
  assert.equal(padKind('Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)'), 'ps');
  assert.equal(padKind('Xbox 360 Controller (XInput STANDARD GAMEPAD)'), 'xbox');
  assert.equal(padKind('Unknown Gamepad'), 'xbox');
  assert.equal(padKind(''), 'xbox');
});

test('glyphHtml: 印を札にする・ps は ×○□△・ほかの HTML の印は消す', () => {
  assert.match(glyphHtml('{A} で落とす', 'xbox'), /<span class="pg pg-a">A<\/span> で落とす/);
  assert.match(glyphHtml('{A}', 'ps'), /<span class="pg pg-a">×<\/span>/);
  assert.match(glyphHtml('{RT}', 'ps'), />R2</);
  assert.match(glyphHtml('{DPAD}', 'xbox'), /pg-dpad/);
  assert.doesNotMatch(glyphHtml('<b>x</b>{B}', 'xbox'), /<b>/);
  assert.equal(glyphHtml('a & b', 'xbox'), 'a &amp; b');
});

test('glyphText: 札の字だけ（手本の手の札に使う）', () => {
  assert.equal(glyphText('A', 'xbox'), 'A'); assert.equal(glyphText('A', 'ps'), '×');
  assert.equal(glyphText('B', 'ps'), '○'); assert.equal(glyphText('RT', 'xbox'), 'RT');
});
