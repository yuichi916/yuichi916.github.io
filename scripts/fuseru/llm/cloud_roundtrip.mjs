// 伏せた文をクラウドのAIに渡して、返事の中の [人名1] などが元の名前に戻るかを数える。
//
//   node cloud_roundtrip.mjs --set h3 --task summary|translate|translate-keep --name <記録用の名前>      … cache/ に残した返事だけで数える
//
//   自分で送るとき（どちらか）
//     --via claude --model claude-sonnet-5-5        … ログイン済みの Claude Code（claude -p）に送る。API の鍵は要らない
//     --url <chat completions の URL> --model <名前> --key-file <鍵のファイル> [--auth bearer|api-key|x-api-key] [--format openai|anthropic]
//
// - claude -p は、設定・記憶・道具を切って呼ぶ（下の CLAUDE_ARGS）。それでも Claude Code が作業フォルダなどの環境情報を
//   1,000トークンほど自動で足すので、「まっさらな API」とは少し違う。
//
// - 伏せ方は記事の表と同じ：凍結版のルール＋Gemma 4 12B が挙げた名前（cache/gemma4-12b_<set>.json、足し方は v1）。
//   GPU は使わない。--concat 15 で、15件ずつつないだ長い文書にする（h2 だけ、Gemma の答えが残っているので）。
// - クラウドに渡すのは伏せた文だけ。頼む文は、ふつうの人が書きそうな一言にして、記号の扱いには触れない。
// - 鍵はファイルから読むだけで、画面にもキャッシュにも書かない。
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';

const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(HERE, '../../..');
require(path.join(SITE, 'data/fuseru/places.js'));
require(path.join(SITE, 'data/fuseru/surnames.js'));
const F = require(path.join(SITE, '_dev/fuseru/fuseru-core.frozen.js'));

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i >= 0 ? process.argv[i + 1] : d; };
const SET = arg('set', 'h3');
const TASK = arg('task', 'summary');
const NAME = arg('name', 'cloud');
const MODEL = arg('model', '');
const URL_ = arg('url', '');
const VIA = arg('via', '');
const JOBS = Number(arg('jobs', '3'));
const AUTH = arg('auth', 'bearer');
const FORMAT = arg('format', 'openai');
const CONCAT = Number(arg('concat', '0'));
const LIMIT = Number(arg('limit', '0'));
function readKey(p) {
  if (!p) return '';
  let s = readFileSync(p, 'utf8').trim();
  const m = s.match(/^[A-Za-z_][A-Za-z0-9_]*\s*=\s*["']?([^"'\r\n]+)/);   // OPENAI_API_KEY=... の形でもよい
  if (m) s = m[1].trim();
  return s;
}
const KEY = readKey(arg('key-file'));
// --price-in / --price-out（100万トークンあたりのドル）と --max-usd を渡すと、見積もりがその額を超えた時点で止める
const PRICE_IN = Number(arg('price-in', '0')), PRICE_OUT = Number(arg('price-out', '0')), MAX_USD = Number(arg('max-usd', '0'));
let spentUsd = 0;

const TASKS = {
  summary: t => `次の文章を3行で要約してください。\n\n${t}`,
  'translate-keep': t => `次の文章を英語に訳してください。[人名1] のような角括弧の記号は、訳さずそのまま残してください。\n\n${t}`,
  translate: t => `次の文章を英語に訳してください。\n\n${t}`,
};
if (!TASKS[TASK]) throw new Error('--task は ' + Object.keys(TASKS).join(' / '));

// ---- テスト文と、記事の表と同じ伏せ方
const FILES = { h2: 'cases_heldout2.json', h3: 'cases_heldout3.json' };
let cases = JSON.parse(readFileSync(path.join(SITE, 'scripts/fuseru', FILES[SET]), 'utf8'));
function occurrences(text, value) { const o = []; let i = -1; while ((i = text.indexOf(value, i + 1)) >= 0) o.push([i, i + value.length]); return o; }
function goldOf(c) {
  const g = [];
  for (const e of c.expect) for (const [k, o] of occurrences(c.text, e.value).entries()) if (!e.at || e.at.includes(k)) g.push({ type: e.type, span: o, value: e.value });
  return g;
}
if (CONCAT) {
  const merged = [];
  for (let i = 0; i < cases.length; i += CONCAT) {
    const part = cases.slice(i, i + CONCAT); let text = '', gold = [];
    for (const c of part) {
      if (text) text += '\n\n';
      const off = text.length;
      for (const g of goldOf(c)) gold.push({ ...g, span: [g.span[0] + off, g.span[1] + off] });
      text += c.text;
    }
    merged.push({ id: `${part[0].id}-${part.at(-1).id}`, text, gold });
  }
  cases = merged;
}
if (LIMIT) cases = cases.slice(0, LIMIT);
const TAG = CONCAT ? `_c${CONCAT}` : '';
const names = JSON.parse(readFileSync(path.join(HERE, 'cache', `gemma4-12b_${SET}${TAG}.json`), 'utf8'));

const HONORIFIC = /(様|さま|さん|氏|先生|殿|くん|君|ちゃん)$/;
function llmSpans(text, list, base) {   // eval_hybrid.mjs の v1 と同じ
  const out = [], taken = base.map(s => [s.start, s.end]);
  const overl = (a, b) => Math.min(a[1], b[1]) > Math.max(a[0], b[0]);
  const uniq = [...new Set((list || []).map(n => String(n).trim().replace(HONORIFIC, '')).filter(n => n.length >= 1))];
  uniq.sort((a, b) => b.length - a.length);
  for (const n of uniq) {
    let i = -1;
    while ((i = text.indexOf(n, i + 1)) >= 0) {
      const sp = [i, i + n.length];
      if (taken.some(t => overl(t, sp))) continue;
      taken.push(sp);
      out.push({ type: 'person', start: sp[0], end: sp[1], value: n, rule: 'llm' });
    }
  }
  return out;
}

// ---- クラウドに聞く
const CLAUDE_ARGS = ['-p', '--safe-mode', '--setting-sources', '', '--tools', '', '--strict-mcp-config', '--disable-slash-commands',
  '--no-session-persistence', '--system-prompt', 'You are a helpful assistant.', '--output-format', 'json'];
const EMPTY = VIA === 'claude' ? mkdtempSync(path.join(os.tmpdir(), 'roundtrip-')) : '';
function askClaude(prompt) {
  return new Promise((resolve, reject) => {
    const p = spawn('claude', [...CLAUDE_ARGS, '--model', MODEL], { cwd: EMPTY, stdio: ['pipe', 'pipe', 'pipe'] });
    const out = [], err = []; p.stdout.on('data', d => out.push(d)); p.stderr.on('data', d => err.push(d));
    p.on('error', reject);
    p.on('close', () => {
      let j; try { j = JSON.parse(Buffer.concat(out).toString('utf8')); } catch { return reject(new Error('claude の返事が読めない: ' + Buffer.concat(err).toString('utf8').slice(0, 200))); }
      if (j.is_error) return reject(new Error('claude: ' + String(j.result).slice(0, 200)));
      resolve({ reply: j.result, ms: j.duration_api_ms, usage: { output_tokens: j.usage?.output_tokens ?? 0 }, model: Object.keys(j.modelUsage || {}).join('+') || MODEL });
    });
    p.stdin.end(prompt);
  });
}
async function ask(prompt) {
  if (VIA === 'claude') return askClaude(prompt);
  const headers = { 'content-type': 'application/json' };
  if (AUTH === 'bearer') headers.authorization = 'Bearer ' + KEY;
  else if (AUTH === 'api-key') headers['api-key'] = KEY;
  else if (AUTH === 'x-api-key') { headers['x-api-key'] = KEY; headers['anthropic-version'] = '2023-06-01'; }
  const body = FORMAT === 'anthropic'
    ? { model: MODEL, max_tokens: 2048, messages: [{ role: 'user', content: prompt }] }
    : { ...(MODEL ? { model: MODEL } : {}), messages: [{ role: 'user', content: prompt }] };
  for (let tryN = 0; ; tryN++) {
    const t0 = performance.now();
    const res = await fetch(URL_, { method: 'POST', headers, body: JSON.stringify(body) });
    const ms = performance.now() - t0;
    const txt = await res.text();
    if ((res.status === 429 || res.status >= 500) && tryN < 4) { await new Promise(r => setTimeout(r, 2000 * 2 ** tryN)); continue; }
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${txt.slice(0, 300)}`);
    const j = JSON.parse(txt);
    const reply = FORMAT === 'anthropic' ? (j.content || []).map(c => c.text || '').join('') : (j.choices?.[0]?.message?.content ?? '');
    return { reply, ms: Math.round(ms), usage: j.usage ?? null, model: j.model ?? MODEL };
  }
}

// ---- 数える
// 戻したあとに残る「[Date 1]」「【人物2】」のような番号つきの括弧と、括弧の取れた「人名2」「Person 1」。元の文にもある書き方は数えない
const BRACKET = /[\[［【〔][^\[\]［］【】〔〕\n0-9０-９\/]{1,24}[0-9０-９]+\s*[\]］】〕]/g;
const BARE = new RegExp('(?:' + Object.values(F.LABEL).filter(l => /^[^A-Za-z]+$/.test(l)).join('|') + '|人物|氏名|Person|Name)\s*[1-9１-９][0-9０-９]?(?![0-9０-９-])', 'gi');
const cacheFile = path.join(HERE, 'cache', `cloud-${NAME}_${SET}${TAG}_${TASK}.json`);
const cache = existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, 'utf8')) : {};
const jobs = [];
for (const c of cases) {
  const base = F.detect(c.text, { enabled: { date: true } });
  const m = F.mask(c.text, base.concat(llmSpans(c.text, names[c.id]?.names, base)));
  if (m.table.some(r => r.type === 'person')) jobs.push({ c, m });   // 人名の記号が1つも無い文は、戻すものが無いので送らない
}
const todo = jobs.filter(({ c }) => !cache[c.id]);
if (KEY || VIA) {
  let stop = false;
  await Promise.all(Array.from({ length: JOBS }, async () => {
    while (todo.length && !stop) {
      if (MAX_USD && spentUsd >= MAX_USD) { if (!stop) console.log(`見積もりが ${MAX_USD} ドルに届いたので止めました`); stop = true; break; }
      const { c, m } = todo.shift();
      const r = await ask(TASKS[TASK](m.text));
      const u = r.usage || {};
      spentUsd += ((u.prompt_tokens || u.input_tokens || 0) * PRICE_IN + (u.completion_tokens || u.output_tokens || 0) * PRICE_OUT) / 1e6;
      cache[c.id] = { sent: m.text, ...r };
      writeFileSync(cacheFile, JSON.stringify(cache, null, 1));
    }
  }));
}

const goldOfAny = c => c.gold || goldOf(c);
const rows = [];
for (const { c, m } of jobs) {
  const r = cache[c.id]; if (!r) continue;
  if (r.sent !== m.text) throw new Error(`${c.id}: 送った文が、いまの伏せ方と違う`);
  const back = F.restore(r.reply, m.table);
  const left = [...(back.text.match(BRACKET) || []), ...(back.text.replace(BRACKET, '').match(BARE) || [])]
    .filter(t => !c.text.includes(t) && !back.missing.includes(t));
  const norm = F.normalize(r.reply);
  const has = t => new RegExp('[\\[［【〔「『]\\s*' + t.label + '\\s*' + t.n + '\\s*[\\]］】〕」』]').test(norm);
  const person = m.table.filter(t => t.type === 'person');
  // 伏せたはずの名前（送った文のどこにも無い文字列）が、返事に出てきたか。「[人名1]稿」「[人名1]因不明」から「原」を言い当てるような場合
  const guessed = [...new Set(goldOfAny(c).map(g => g.value))].filter(v => !r.sent.includes(v) && r.reply.includes(v));
  rows.push({ id: c.id, kinds: m.table.length, kindsBack: m.table.filter(has).length, person: person.length, personBack: person.filter(has).length,
    restored: back.count, gone: m.table.filter(t => !has(t)).map(t => t.token), missing: back.missing, left, guessed, ms: r.ms, out: r.usage?.output_tokens || r.usage?.completion_tokens || 0 });
}
const sum = k => rows.reduce((a, r) => a + (typeof r[k] === 'number' ? r[k] : r[k].length), 0);
const bad = rows.filter(r => r.missing.length || r.left.length);
const ms = rows.map(r => r.ms).filter(Boolean).sort((a, b) => a - b);
console.log(`set=${SET}${TAG} task=${TASK} name=${NAME} 返事のあった件 ${rows.length}/${jobs.length}`);
console.log(`送った記号 ${sum('kinds')}種類（うち人名 ${sum('person')}）  返事に出てきた ${sum('kindsBack')}種類（うち人名 ${sum('personBack')}）  元に戻した ${sum('restored')}か所`);
console.log(`戻せない記号が残った件 ${bad.length}（対応表に無い番号 ${sum('missing')}か所、形の変わった記号 ${sum('left')}か所）`);
for (const r of bad) console.log(`  ${r.id}: ${[...r.missing, ...r.left].slice(0, 6).join(' / ')}`);
const told = rows.filter(r => r.guessed.length);
console.log(`伏せた名前が返事に出てきた件 ${told.length}${told.length ? '：' + told.map(r => `${r.id} ${r.guessed.join('・')}`).join('、') : ''}`);
const dropped = rows.filter(r => r.gone.length);
if (dropped.length) console.log(`返事に出てこなかった記号のある件 ${dropped.length}：` + dropped.slice(0, 15).map(r => `${r.id} ${r.gone.join('')}`).join('、'));
if (PRICE_IN || PRICE_OUT) console.log(`今回送った分の見積もり 約${spentUsd.toFixed(4)}ドル`);
if (ms.length) console.log(`1件の時間 中央値${(ms[Math.floor(ms.length / 2)] / 1000).toFixed(2)}s 最大${(ms.at(-1) / 1000).toFixed(2)}s  出力 計${sum('out')}トークン`);
