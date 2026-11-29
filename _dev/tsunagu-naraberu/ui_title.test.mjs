// 結果の見出しの折り返し（2026-11-29 QA Tool で「のぼりはここまで（最 / 高 0 段）」と括弧の中で折れていた）
import test from 'node:test';
import assert from 'node:assert/strict';
import { titleParts } from '../../assets/tsunagu-naraberu/ui.js';
import { setLang, t } from '../../assets/tsunagu-naraberu/i18n.js';

test('見出しの終わりの括弧は、ひとかたまりで次の行へ送れるように切り出す', () => {
  assert.deepEqual(titleParts('のぼりはここまで（最高 3 段）'), ['のぼりはここまで', '（最高 3 段）']);
  assert.deepEqual(titleParts('灯がひとつ消えた（のこり 2）'), ['灯がひとつ消えた', '（のこり 2）']);
  assert.deepEqual(titleParts('The climb ends here (best: step 3)'), ['The climb ends here ', '(best: step 3)']);
});

test('括弧が終わりにない見出し・括弧だけの見出しは切らない', () => {
  assert.deepEqual(titleParts('3 段目を越えた！'), ['3 段目を越えた！', '']);
  assert.deepEqual(titleParts('（まえ）うしろ'), ['（まえ）うしろ', '']);
  assert.deepEqual(titleParts('（ぜんぶ）'), ['（ぜんぶ）', '']);
});

test('のぼりの見出しの本物の文で、日本語も英語も括弧ごと切り出せる', () => {
  for (const lang of ['ja', 'en']) {
    setLang(lang);
    for (const key of ['climb.over', 'climb.lost']) {
      const [head, tail] = titleParts(t(key, { n: 3 }));
      assert.ok(head && tail, `${lang} ${key}`);
      assert.match(tail, /^[（(].*3.*[）)]$/u, `${lang} ${key}`);
    }
  }
  setLang('ja');
});
