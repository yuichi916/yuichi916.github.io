// 設定の画面（2026-11-29 Playgama の決まり 3.4.4「言葉を選ぶ所へは、今の言葉が読めなくても絵の印でたどれる（設定は歯車・言葉は地球）」）
import test from 'node:test';
import assert from 'node:assert/strict';
import { renderOptions, OPT_TABS } from '../../assets/tsunagu-naraberu/screens.js';
import { DEFAULTS } from '../../assets/tsunagu-naraberu/settings.js';
import { ICONS } from '../../assets/tsunagu-naraberu/icons.js';

const html = tab => { const el = { innerHTML: '' }; renderOptions(el, structuredClone(DEFAULTS), tab); return el.innerHTML; };
const tabButton = (h, k) => (h.match(new RegExp(`<button class="otab[^"]*" type="button" data-otab="${k}">[\\s\\S]*?</button>`)) || [''])[0];

test('設定: 言葉の札がある見出しには地球の印、ほかの見出しには地球を使わない', () => {
  const where = OPT_TABS.filter(k => html(k).includes('data-lang="ja"'));
  assert.equal(where.length, 1, '言葉の札は 1 つの見出しにだけある');
  const h = html(where[0]);
  assert.ok(tabButton(h, where[0]).includes(ICONS.globe), `「${where[0]}」の見出しに地球の印`);
  for (const k of OPT_TABS.filter(k => k !== where[0])) assert.ok(!tabButton(h, k).includes(ICONS.globe), `「${k}」には地球を使わない`);
});

test('設定: 言葉は、その言葉での名前で並ぶ（English・日本語）', () => {
  const h = html(OPT_TABS.find(k => html(k).includes('data-lang="ja"')));
  assert.match(h, /data-lang="en" lang="en">English</);
  assert.match(h, /data-lang="ja" lang="ja">日本語</);
});
