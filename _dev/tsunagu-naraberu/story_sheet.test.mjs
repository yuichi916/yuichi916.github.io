// 依頼主が読む台本（docs/tsunagu-naraberu-story-script.md）の書き出し
import test from 'node:test';
import assert from 'node:assert/strict';
import JA from '../../assets/tsunagu-naraberu/text-ja.js';
import EN from '../../assets/tsunagu-naraberu/text-en.js';

const S = await import('../../assets/tsunagu-naraberu/story.js');
const { buildSheet } = await import('./story_sheet.mjs');

function allLines() {
  const out = [];
  for (const r of S.ROUTES) for (const st of S.STORY[r]) for (const p of ['intro', 'preMatch', 'outroWin']) out.push(...(st[p] || []));
  for (const r of S.ROUTES) for (const f of S.FINALE[r]) for (const p of ['intro', 'preMatch', 'honki', 'outroWin']) out.push(...(f[p] || []));
  out.push(...S.ENDINGS.hinata, ...S.ENDINGS.rin, ...S.ENDINGS.true.flat());
  return out;
}

test('台本: 全部の行の番号がちょうど 1 回ずつ、日英の文といっしょに出る', () => {
  const md = buildSheet({ STORY: S.STORY, FINALE: S.FINALE, ENDINGS: S.ENDINGS, JA, EN });
  const lines = allLines();
  assert.ok(lines.length > 80, `行の数 ${lines.length}`);
  for (const l of lines) {
    const id = l.key.replace(/^story\./, '');
    const rows = md.split('\n').filter(r => r.startsWith(`| ${id} |`));
    assert.equal(rows.length, 1, `${id} の行`);
    assert.ok(rows[0].includes(JA[l.key]) && rows[0].includes(EN[l.key]), `${id} の文`);
  }
});
test('台本: 見出しは ひなたの道すじ → りんの道すじ → 終章（ひなた版）→ 終章（りん版）→ 結末 の順', () => {
  const md = buildSheet({ STORY: S.STORY, FINALE: S.FINALE, ENDINGS: S.ENDINGS, JA, EN });
  const heads = md.split('\n').filter(r => r.startsWith('## ')).map(r => r.slice(3));
  assert.deepEqual(heads, ['ひなたの道すじ', 'りんの道すじ', '終章（ひなた版）', '終章（りん版）', '結末']);
});
test('台本: 同じ文でつながっている場面（3 話の出会いと試合の前、終章の始まり）には、両方直す注意書きがある', () => {
  const md = buildSheet({ STORY: S.STORY, FINALE: S.FINALE, ENDINGS: S.ENDINGS, JA, EN });
  assert.match(md, /r3 の「はじめ」と「試合の前」は h3 と同じ文/);
  assert.match(md, /rf1 の「はじめ」の 1〜3 行は hf1 と同じ文/);
});
