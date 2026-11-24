// 依頼主が読む台本を、story.js（話し手・表情・並び）と辞書（文）から作る。
// 使い方: node _dev/tsunagu-naraberu/story_sheet.mjs → docs/tsunagu-naraberu-story-script.md
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const NAME = { hinata: 'ひなた', rin: 'りん', momo: 'もも', suzu: 'すず', yui: 'ユイ' };
const FACTION = { tsunagu: 'つなぐ派', naraberu: 'ならべる派' };
const EXPR = { normal: 'ふつう', happy: 'にこにこ', attack: 'やる気', ouch: 'いたい', pinch: 'こまり', win: 'かち', lose: 'まけ' };
const ROUTE = { hinata: 'ひなたの道すじ', rin: 'りんの道すじ' };

const cell = s => String(s).replace(/\|/g, '\\|');
// 同じ場面を反対側から描いた所は同じ文（テストでそろえている）。直すときは両方
const LINKED = {
  r3: '> r3 の「はじめ」と「試合の前」は h3 と同じ文です（同じ場面の反対側）。直すときは両方そろえます。',
  rf1: '> rf1 の「はじめ」の 1〜3 行は hf1 と同じ文です（同じ夜）。直すときは両方そろえます。',
};

function table(title, lines, JA, EN) {
  if (!lines || !lines.length) return [];
  const out = [`**${title}**`, '', '| 番号 | 話し手 | 表情 | 日本語 | English |', '|---|---|---|---|---|'];
  for (const l of lines) out.push(`| ${l.key.replace(/^story\./, '')} | ${NAME[l.who] || l.who} | ${EXPR[l.expr] || l.expr} | ${cell(JA[l.key])} | ${cell(EN[l.key])} |`);
  out.push('');
  return out;
}

export function buildSheet({ STORY, FINALE, ENDINGS, JA, EN }) {
  const out = [
    '# ツナラベ！ 物語の台本',
    '',
    '直すときは「h3.pre.1 を〜に」のように番号で言ってください。この表は `node _dev/tsunagu-naraberu/story_sheet.mjs` で、ゲームの中の文（text-ja.js・text-en.js）から作っています。',
    '',
    '1 つの道すじ = 3 話 → 終章（ユイと 2 戦）→ 結末。どちらの道すじから遊んでも話が通じるように書いています。終章と結末は実装済みで、ユイの絵が入ったら公開します（ユイの声は台本が決まってから）。',
    '',
  ];
  for (const r of Object.keys(ROUTE)) {
    out.push(`## ${ROUTE[r]}`, '');
    STORY[r].forEach((st, i) => {
      out.push(`### ${i + 1} 話 vs ${NAME[st.opp]}（${FACTION[st.oppKind]}）${st.tutorial ? '— 遊び方つき' : ''}`, '');
      if (LINKED[st.id]) out.push(LINKED[st.id], '');
      out.push(...table('はじめ', st.intro, JA, EN));
      out.push(...table(st.tutorial ? '遊び方のあと・試合の前' : '試合の前', st.preMatch, JA, EN));
      out.push(...table('勝ったあと', st.outroWin, JA, EN));
    });
  }
  for (const r of Object.keys(ROUTE)) {
    out.push(`## 終章（${NAME[r]}版）`, '');
    FINALE[r].forEach((f, i) => {
      out.push(`### 終章 ${i + 1} vs ユイ（${FACTION[f.oppKind]}）`, '');
      if (LINKED[f.id]) out.push(LINKED[f.id], '');
      out.push(...table('はじめ', f.intro, JA, EN));
      out.push(...table('試合の前', f.preMatch, JA, EN));
      out.push(...table('試合の途中（一度だけの「本気」）', f.honki, JA, EN));
      out.push(...table('勝ったあと', f.outroWin, JA, EN));
    });
  }
  out.push('## 結末', '');
  out.push('### ひなたの道すじだけ終えたとき', '', ...table('', ENDINGS.hinata, JA, EN).slice(2));
  out.push('### りんの道すじだけ終えたとき', '', ...table('', ENDINGS.rin, JA, EN).slice(2));
  ENDINGS.true.forEach((sc, i) => out.push(`### 両方の道すじを終えたとき（本当の結末 ${i + 1}/${ENDINGS.true.length}）`, '', ...table('', sc, JA, EN).slice(2)));
  return out.join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  const S = await import('../../assets/tsunagu-naraberu/story.js');
  const JA = (await import('../../assets/tsunagu-naraberu/text-ja.js')).default;
  const EN = (await import('../../assets/tsunagu-naraberu/text-en.js')).default;
  const md = buildSheet({ STORY: S.STORY, FINALE: S.FINALE, ENDINGS: S.ENDINGS, JA, EN });
  const dest = path.join(root, 'docs', 'tsunagu-naraberu-story-script.md');
  writeFileSync(dest, md + '\n', 'utf8');
  console.log('wrote', dest);
}
