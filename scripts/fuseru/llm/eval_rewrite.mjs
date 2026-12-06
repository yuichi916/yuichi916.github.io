// 比べるための実験：LLMに「伏せ字の文を書かせる」やり方と、「人名の一覧だけ返させる」やり方を、同じ75件で比べる。
//
//   node eval_rewrite.mjs --model <名前> [--port 8083] [--limit N] [--key-file 鍵のファイル] [--list-masked]
//
//   書かせる：ルールで伏せた文をLLMに渡し、残っている人名を伏せた文を全部書いてもらう
//   一覧    ：eval_hybrid.mjs の v1（初めて通した版）と同じ。元の文を渡し、LLMは名前の一覧だけ、伏せるのはコード
//   --list-masked：一覧のやり方にも、書かせるほうと同じ「ルールで伏せたあとの文」を渡して比べる
//                  （プロンプトと足し方は一覧と同じ。答えは cache/list-masked_<model>_h2.json）
// 漏れは、できあがった文に正解の名前が残っているかで数える（位置ではなく文字列で。空白の違いは無視）。
// 一覧のほうは eval_hybrid.mjs のキャッシュ（cache/<model>_h2.json）を読み、同じ数え方で数え直す。
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(HERE, '../../..');   // リポジトリの一番上
require(path.join(SITE, 'data/fuseru/places.js'));
require(path.join(SITE, 'data/fuseru/surnames.js'));
const F = require(path.join(SITE, '_dev/fuseru/fuseru-core.frozen.js'));

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i >= 0 ? process.argv[i + 1] : d; };
const MODEL = arg('model', 'none');
const PORT = Number(arg('port', '8083'));
const LIMIT = Number(arg('limit', '0'));
const DRY = process.argv.includes('--dry');   // LLMを呼ばずに、数え方だけ確かめる
const LIST_MASKED = process.argv.includes('--list-masked');
const KEY = arg('key-file') ? readFileSync(arg('key-file'), 'utf8').trim() : '';
let cases = JSON.parse(readFileSync(path.join(SITE, 'scripts/fuseru/cases_heldout2.json'), 'utf8'));
if (LIMIT) cases = cases.slice(0, LIMIT);

const PROMPT = text => `次の文章には、まだ伏せていない人の名前が残っているかもしれません。
残っている人の名前を [追加1]、[追加2] のような記号に置き換えて、文章の全体を返してください。
- 姓だけ、名だけ、フルネーム、ふりがな（ひらがな・カタカナ・ローマ字）も伏せる。同じ人には同じ記号
- 会社名・店名・団体名・地名・役職・敬称（様・さん・氏・先生）は伏せない
- すでにある [人名1] [電話1] などの記号は、そのまま残す
- 人名以外は一字も変えない。説明は書かず、置き換えた文章だけを返す

文章：
"""
${text}
"""`;

function post(body) {
  return new Promise((resolve, reject) => {
    const payload = Buffer.from(JSON.stringify(body));
    const req = http.request({ host: '127.0.0.1', port: PORT, path: '/v1/chat/completions', method: 'POST',
      headers: { 'content-type': 'application/json', 'content-length': payload.length, ...(KEY ? { authorization: 'Bearer ' + KEY } : {}) } }, res => {
      const chunks = []; res.on('data', d => chunks.push(d));
      res.on('end', () => { if (res.statusCode === 401) return reject(new Error('鍵が違います（--key-file と llama-server の --api-key-file）')); try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch (e) { reject(e); } });
    });
    req.on('error', reject); req.end(payload);
  });
}
async function askRewrite(text) {
  const t0 = performance.now();
  const j = await post({
    model: MODEL, messages: [{ role: 'user', content: PROMPT(text) }], temperature: 0, max_tokens: 2048,
    chat_template_kwargs: { enable_thinking: false }, reasoning_effort: 'low'
  });
  let out = j.choices?.[0]?.message?.content ?? '';
  out = out.replace(/^\s*"""\s*\n?/, '').replace(/\n?\s*"""\s*$/, '');   // 引用符ごと返すことがあるので外す
  return { out, ms: performance.now() - t0, finish: j.choices?.[0]?.finish_reason, usage: j.usage ?? null };
}

// 一覧のプロンプトは eval_hybrid.mjs と同じ
const LIST_PROMPT = text => `次の文章に出てくる「人の名前」を、文中の書き方のまま、すべて挙げてください。
- 姓だけ、名だけ、フルネーム、ふりがな（ひらがな・カタカナ・ローマ字）も、それぞれ1つとして挙げる
- 会社名・店名・団体名・地名・役職・敬称（様・さん・氏・先生）は含めない
- 人名が1つもなければ空の配列

文章：
"""
${text}
"""`;
async function askList(text) {
  const t0 = performance.now();
  const j = await post({
    model: MODEL, messages: [{ role: 'user', content: LIST_PROMPT(text) }], temperature: 0, max_tokens: 2048,
    response_format: { type: 'json_schema', json_schema: { name: 'names', schema: { type: 'object', properties: { names: { type: 'array', items: { type: 'string' } } }, required: ['names'] } } },
    chat_template_kwargs: { enable_thinking: false }, reasoning_effort: 'low'
  });
  const raw = j.choices?.[0]?.message?.content ?? '';
  let names = null; try { names = JSON.parse(raw).names ?? []; } catch {}
  return { names, raw, ms: performance.now() - t0, usage: j.usage ?? null };
}

// ---- 文字列で数える漏れ
const squeeze = s => s.replace(/[\s\u3000]+/g, '');
function countOf(hay, needle) { if (!needle) return 0; let n = 0, i = -1; while ((i = hay.indexOf(needle, i + 1)) >= 0) n++; return n; }
function goldPersons(c) {
  const m = new Map();
  for (const e of c.expect) {
    if (e.type !== 'person') continue;
    let k = 0, i = -1, g = 0;
    while ((i = c.text.indexOf(e.value, i + 1)) >= 0) { if (!e.at || e.at.includes(k)) g++; k++; }
    m.set(e.value, (m.get(e.value) || 0) + g);
  }
  return [...m.entries()].sort((a, b) => squeeze(b[0]).length - squeeze(a[0]).length);
}
function textLeaks(c, output) {
  // 「宮崎さんと宮崎県」の宮崎県のように、正解でない所にも同じ字がある。元の文にもともとある分は差し引く
  let s = squeeze(output), s0 = squeeze(c.text), leak = 0; const list = [];
  for (const [v, g] of goldPersons(c)) {
    const sv = squeeze(v);
    const allowed = Math.max(0, countOf(s0, sv) - g);
    const full = Math.min(g, Math.max(0, countOf(s, sv) - allowed));
    s = s.split(sv).join('\u0000'); s0 = s0.split(sv).join('\u0000');
    let part = 0;
    const parts = v.split(/[\s　・]+/).map(squeeze).filter(p => p.length >= 2 && p !== sv);
    for (const p of parts) part = Math.max(part, countOf(s, p) - Math.max(0, countOf(s0, p)));
    part = Math.min(g - full, Math.max(0, part));
    if (full + part) list.push(`${v}${full + part > 1 ? '×' + (full + part) : ''}`);
    leak += full + part;
  }
  return { leak, list };
}
// 書かせた文が、伏せ字以外の所まで変わったか：記号を外した文が、元の文から文字を消しただけで作れるか
const stripTokens = s => s.replace(/[\[［【〔][^\]］】〕\n]{1,12}[\]］】〕]/g, '');
function isSubsequence(small, big) { let j = 0; for (const ch of big) if (ch === small[j]) j++; return j === small.length; }
const tokensIn = s => (s.match(/\[[^\]\n]{1,12}\]/g) || []);

const cacheFile = path.join(HERE, 'cache', `rewrite_${MODEL}_h2.json`);
const cache = existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, 'utf8')) : {};
const listCacheFile = path.join(HERE, 'cache', `${MODEL}_h2.json`);
const listCache = existsSync(listCacheFile) ? JSON.parse(readFileSync(listCacheFile, 'utf8')) : null;
const lmCacheFile = path.join(HERE, 'cache', `list-masked_${MODEL}_h2.json`);
const lmCache = existsSync(lmCacheFile) ? JSON.parse(readFileSync(lmCacheFile, 'utf8')) : {};

// 一覧のやり方（v1）を、ここでも同じ数え方で数えるための足し方（eval_hybrid.mjs の llmSpans と同じ）
const HONORIFIC = /(様|さま|さん|氏|先生|殿|くん|君|ちゃん)$/;
function listSpansV1(text, names, base) {
  const out = [], taken = base.map(s => [s.start, s.end]);
  const ov = (a, b) => Math.min(a[1], b[1]) > Math.max(a[0], b[0]);
  const u = [...new Set((names || []).map(n => String(n).trim().replace(HONORIFIC, '')).filter(Boolean))].sort((a, b) => b.length - a.length);
  for (const n of u) { let i = -1; while ((i = text.indexOf(n, i + 1)) >= 0) { const sp = [i, i + n.length]; if (taken.some(t => ov(t, sp))) continue; taken.push(sp); out.push({ type: 'person', start: sp[0], end: sp[1], value: n }); } }
  return out;
}

const tot = { n: 0, rule: 0, list: 0, listMasked: 0, rewrite: 0, changed: 0, lostTok: 0, ms: [], msList: [] };
const rows = [];
for (const c of cases) {
  const base = F.detect(c.text, { enabled: { date: true } });
  const ruleText = F.mask(c.text, base).text;
  let r = cache[c.id];
  if (DRY) r = { out: ruleText, ms: 0 };
  else if (!r) { r = await askRewrite(ruleText); cache[c.id] = r; writeFileSync(cacheFile, JSON.stringify(cache, null, 1)); }
  tot.ms.push(r.ms);
  const gp = goldPersons(c).reduce((a, [, g]) => a + g, 0); tot.n += gp;
  const L0 = textLeaks(c, ruleText); tot.rule += L0.leak;
  let L1 = null;
  if (listCache?.[c.id]) {
    const listText = F.mask(c.text, base.concat(listSpansV1(c.text, listCache[c.id].names, base))).text;
    L1 = textLeaks(c, listText); tot.list += L1.leak;
  }
  let L3 = null;
  if (LIST_MASKED) {
    // 伏せたあとの文から挙げた名前を、元の文で探して足す（ルールが伏せた所には重ねない。足し方は一覧と同じ）
    let m = lmCache[c.id];
    if (!m) { m = await askList(ruleText); lmCache[c.id] = m; writeFileSync(lmCacheFile, JSON.stringify(lmCache, null, 1)); }
    tot.msList.push(m.ms);
    L3 = textLeaks(c, F.mask(c.text, base.concat(listSpansV1(c.text, m.names, base))).text); tot.listMasked += L3.leak;
  }
  const L2 = textLeaks(c, r.out); tot.rewrite += L2.leak;
  const changed = !isSubsequence(squeeze(stripTokens(r.out)), squeeze(stripTokens(ruleText)));   // 空白の違いは数えない
  const lost = tokensIn(ruleText).filter(t => !r.out.includes(t));
  if (changed) tot.changed++;
  if (lost.length) tot.lostTok++;
  rows.push({ id: c.id, rule: L0.list, list: L1?.list, listMasked: L3?.list, rewrite: L2.list, changed, lost, finish: r.finish, out: r.out, ruleText });
}
const med = a => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
console.log(`model=${MODEL} cases=${cases.length} 人名 ${tot.n}か所`);
console.log(`漏れ（できあがった文に残った名前）ルールだけ ${tot.rule} / 一覧（v1） ${listCache ? tot.list : '-'}` + (LIST_MASKED ? ` / 一覧（伏せたあとの文から） ${tot.listMasked}` : '') + ` / 書かせる ${tot.rewrite}`);
if (LIST_MASKED) console.log(`一覧（伏せたあとの文から）：JSONとして読めた ${Object.values(lmCache).filter(m => m.names !== null).length}件、1件の時間 中央値${(med(tot.msList) / 1000).toFixed(2)}s`);
console.log(`書かせた文：伏せ字と空白以外も変わった ${tot.changed}/${cases.length}件、元の記号が消えた・変わった ${tot.lostTok}件、1件の時間 中央値${(med(tot.ms) / 1000).toFixed(2)}s`);
writeFileSync(path.join(HERE, 'cache', `result_rewrite_${MODEL}_h2.json`), JSON.stringify({ tot, rows }, null, 1));
