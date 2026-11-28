// 台本 script/story.txt から、ゲームが読むファイルと、依頼主が読む一覧を作る。
// 使い方: node _dev/tsunagu-naraberu/script_build.mjs
//   → assets/tsunagu-naraberu/story-script.js（場面の並び）・story-ja.js・story-en.js（文）・docs/tsunagu-naraberu-story-script.md（番号つきの一覧）
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const WHO = ['hinata', 'rin', 'momo', 'suzu', 'yui', 'koma', 'akari', 'shizuku', 'nanashi'];
export const EXPR = ['normal', 'happy', 'attack', 'ouch', 'pinch', 'win', 'lose', 'surprise', 'think', 'worry', 'pout', 'serious', 'sad'];
export const CUES = ['chapter', 'bg', 'fx', 'in', 'out', 'turn', 'back', 'shake', 'flash', 'dark', 'sepia', 'flip', 'wait', 'se', 'bgm', 'steps', 'prop', 'item', 'omen', 'cg'];   // omen 会話の背景で仕掛けを 1 回起こす・cg 一枚絵（11/28）
export const PARTS = ['intro', 'pre', 'mid', 'honki', 'win', 's0', 's1'];

// 台本の文字 → { 話: { title: {ja, en}, 場面: [{who, expr, shade, ja, en, key} | {cue, a}] } }
export function parseScript(src) {
  const out = {};
  let id = null, part = null, n = 0;
  src.split(/\r?\n/).forEach((raw, i) => {
    const ln = raw.trim(), where = `${i + 1} 行目`;
    if (!ln || ln.startsWith('#')) return;
    if (ln.startsWith('==')) {
      const [a, ja, en] = ln.slice(2).split('|').map(s => s.trim());
      if (!a || !ja || !en) throw new Error(`${where}: 話の行 ${ln}`);
      if (out[a]) throw new Error(`${where}: 話 ${a} が 2 回ある`);
      id = a; part = null; out[id] = { title: { ja, en }, parts: {} };
      return;
    }
    if (!id) throw new Error(`${where}: 話が始まっていない`);
    if (ln.startsWith('-- ')) {
      part = ln.slice(3).trim();
      if (!PARTS.includes(part)) throw new Error(`${where}: 場面 ${part}`);
      if (out[id].parts[part]) throw new Error(`${where}: ${id}.${part} が 2 回ある`);
      out[id].parts[part] = []; n = 0;
      return;
    }
    if (!part) throw new Error(`${where}: 場面が始まっていない`);
    const list = out[id].parts[part];
    if (ln.startsWith('!')) {
      const [cue, ...a] = ln.slice(1).split(/\s+/);
      if (!CUES.includes(cue)) throw new Error(`${where}: 合図 ${cue}`);
      list.push({ cue, a });
      return;
    }
    const m = /^(-|\S+\s+\S+)\s*\|\s*(.*?)\s*\|\s*(.*)$/.exec(ln);
    if (!m) throw new Error(`${where}: 読めない行 ${ln}`);
    let who = '-', expr = null, shade = false;
    if (m[1] !== '-') {
      [who, expr] = m[1].split(/\s+/);
      if (who.endsWith('*')) { shade = true; who = who.slice(0, -1); }
      if (!WHO.includes(who)) throw new Error(`${where}: だれ ${who}`);
      if (!EXPR.includes(expr)) throw new Error(`${where}: 表情 ${expr}`);
    }
    if (!m[2] || !m[3]) throw new Error(`${where}: 文が無い`);
    list.push({ who, expr, shade, ja: m[2], en: m[3], key: `story.${id}.${part}.${n++}` });
  });
  return out;
}

const js = v => JSON.stringify(v);
const HEAD = '// script/story.txt から自動で作ったファイル（node _dev/tsunagu-naraberu/script_build.mjs）。直すときは台本のほうを直す。\n';

// ゲームが読む場面の並び（せりふは文でなく辞書のキー）
export function scriptModule(S) {
  const ids = Object.keys(S).map(id => {
    const parts = Object.entries(S[id].parts).map(([p, list]) => {
      const rows = list.map(e => (e.cue
        ? `{ cue: ${js(e.cue)}, a: ${js(e.a)} }`
        : `{ who: ${js(e.who)}, expr: ${js(e.expr || 'normal')}${e.shade ? ', shade: true' : ''}, key: ${js(e.key)} }`));
      return `    ${p}: [\n      ${rows.join(',\n      ')},\n    ],`;
    });
    return `  ${js(id)}: {\n    title: ${js(`story.${id}.title`)},\n${parts.join('\n')}\n  },`;
  });
  return `${HEAD}export const SCRIPT = {\n${ids.join('\n')}\n};\n`;
}

export function dictModule(S, lang) {
  const rows = [];
  for (const id of Object.keys(S)) {
    rows.push(`  ${js(`story.${id}.title`)}: ${js(S[id].title[lang])},`);
    for (const list of Object.values(S[id].parts)) for (const e of list) if (e.key) rows.push(`  ${js(e.key)}: ${js(e[lang])},`);
  }
  return `${HEAD}export default {\n${rows.join('\n')}\n};\n`;
}

const NAME = { hinata: 'ひなた', rin: 'りん', momo: 'もも', suzu: 'すず', yui: 'ユイ', koma: 'コマ', akari: 'アカリ', shizuku: 'シズク', nanashi: 'ナナシ', '-': '（語り）' };
const EXPR_JA = { normal: 'ふつう', happy: 'にこにこ', attack: 'さけぶ', ouch: 'いたい', pinch: 'あせる', win: 'かち', lose: 'なみだ', surprise: 'おどろき', think: 'かんがえる', worry: 'こまり', pout: 'むっ', serious: 'けつい', sad: 'しんみり' };
const PART_JA = { intro: 'はじめ', pre: '試合の前', mid: '試合の途中（雲が割れる）', honki: '試合の途中（本気）', win: '勝ったあと', s0: '場面 1', s1: '場面 2' };
const CUE_JA = { chapter: '章の札', bg: '背景', fx: '降るもの', in: '出る', out: '去る', turn: '振りむく', back: '背を向ける', shake: '揺れ', flash: '光', dark: '暗転', sepia: '回想', flip: '世界が回る', wait: '間', se: '音', bgm: '曲', steps: 'はかり塔', prop: '小道具', item: '落としもの', omen: '仕掛けの前ぶれ', cg: '一枚絵' };
const cell = s => String(s).replace(/\|/g, '\\|');

export function sheet(S) {
  const out = ['# ツナラベ！「あと十二段」台本', '',
    '直すときは「h3.pre.1 を〜に」のように番号で言ってください。この表は `_dev/tsunagu-naraberu/script/story.txt`（台本の正本）から作っています。',
    '話の並び: h1〜h12 がひなた、r1〜r12 がりん。end.hinata・end.rin は片方を終えたとき、end.true は両方を終えたとき、bonus はそのあとのおまけの一戦。', ''];
  for (const [id, s] of Object.entries(S)) {
    out.push(`## ${id} ${s.title.ja} / ${s.title.en}`, '');
    for (const [p, list] of Object.entries(s.parts)) {
      out.push(`**${PART_JA[p]}**`, '', '| 番号 | 話し手 | 表情 | 日本語 | English |', '|---|---|---|---|---|');
      for (const e of list) {
        if (e.cue) out.push(`| | *${CUE_JA[e.cue]}* | | *${cell(e.a.join(' '))}* | |`);
        else out.push(`| ${e.key.replace(/^story\./, '')} | ${NAME[e.who]}${e.shade ? '（影）' : ''} | ${e.expr ? EXPR_JA[e.expr] : ''} | ${cell(e.ja)} | ${cell(e.en)} |`);
      }
      out.push('');
    }
  }
  return out.join('\n');
}

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
export const SOURCE = path.join(HERE, 'script', 'story.txt');
export const OUTPUTS = S => [
  [path.join(ROOT, 'assets', 'tsunagu-naraberu', 'story-script.js'), scriptModule(S)],
  [path.join(ROOT, 'assets', 'tsunagu-naraberu', 'story-ja.js'), dictModule(S, 'ja')],
  [path.join(ROOT, 'assets', 'tsunagu-naraberu', 'story-en.js'), dictModule(S, 'en')],
  [path.join(ROOT, 'docs', 'tsunagu-naraberu-story-script.md'), sheet(S)],
];

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const S = parseScript(readFileSync(SOURCE, 'utf8'));
  for (const [p, body] of OUTPUTS(S)) { writeFileSync(p, body, 'utf8'); console.log('wrote', path.relative(ROOT, p)); }
}
