// 「伏せる」のルール検出に、手元のLLMで人名を足したら、どこまで拾えるかを測る。
//
//   node eval_hybrid.mjs --set dev|h1|h2 --model <名前> [--port 8080] [--no-llm] [--limit N] [--merge v1|v2|v3] [--concat N] [--key-file 鍵のファイル]
//
// - ルール側は「凍結版」（2組目のテストを初めて走らせた時点の検出器）を使う。2組目(h2)はこの版にとって未見。
// - LLMには原文をそのまま渡す（手元のPCの中だけで動くので外に出ない）。返ってきた人名を本文で探して足す。
// - 判定は test_core.mjs と同じ：種類が同じで範囲の重なり（IoU）が 0.5 以上なら当たり。
// - LLMの返事は cache/<model>_<set>.json に残す。同じ条件で2度目に走らせると、キャッシュから読む。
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
const SET = arg('set', 'dev');
const MODEL = arg('model', 'none');
const PORT = arg('port', '8080');
const LIMIT = Number(arg('limit', '0'));
const NO_LLM = process.argv.includes('--no-llm');
const MERGE = arg('merge', 'v1');  // v1: 初めて通したときの足し方 / v2・v3: 2組目の外れを見たあとに直した足し方（v3 は空白を無視して探す）
const FUZZY_SPACE = MERGE === 'v3';
// llama-server を --api-key-file で起動したときは、同じ鍵のファイルを --key-file で渡す
const KEY = arg('key-file') ? readFileSync(arg('key-file'), 'utf8').trim() : '';
// --think：Qwen3 の考えるモードを入れる（上限は4096トークン）。キャッシュを分けるため --model も別の名前にする
const THINK = process.argv.includes('--think');
// h3：モデルを Gemma 4 12B に決めたあとで、別のAIに新しく書いてもらった75件（人名だけに印）
const FILES = { dev: 'cases_dev.json', h1: 'cases_heldout.json', h2: 'cases_heldout2.json', h3: 'cases_heldout3.json' };
const casesPath = [path.join(SITE, 'scripts/fuseru', FILES[SET]), path.join(HERE, FILES[SET])].find(p => existsSync(p));
let cases = JSON.parse(readFileSync(casesPath, 'utf8'));
if (LIMIT) cases = cases.slice(0, LIMIT);
const CONCAT = Number(arg('concat', '0'));
// --chunk N：1件の文を、文の切れ目（改行か「。」）で N 字以内のかたまりに分けて別々に聞き、返ってきた名前を合わせる。
//            1文が N 字を超えるときは、その文だけで1つにする（文の途中では切らない）
const CHUNK = Number(arg('chunk', '0'));
function splitText(text, n) {
  const sents = text.match(/[^\n。]*(?:。|\n|$)/g).filter(s => s.length);
  const out = []; let cur = '';
  for (const s of sents) { if (cur && cur.length + s.length > n) { out.push(cur); cur = ''; } cur += s; }
  if (cur.trim()) out.push(cur);
  return out;
}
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

const PROMPT = text => `次の文章に出てくる「人の名前」を、文中の書き方のまま、すべて挙げてください。
- 姓だけ、名だけ、フルネーム、ふりがな（ひらがな・カタカナ・ローマ字）も、それぞれ1つとして挙げる
- 会社名・店名・団体名・地名・役職・敬称（様・さん・氏・先生）は含めない
- 人名が1つもなければ空の配列

文章：
"""
${text}
"""`;

const SCHEMA = { type: 'object', properties: { names: { type: 'array', items: { type: 'string' } } }, required: ['names'] };

async function askLLM(text) {
  const t0 = performance.now();
  const body = {
    model: MODEL,
    messages: [{ role: 'user', content: PROMPT(text) }],
    temperature: 0,
    max_tokens: THINK ? 4096 : 2048,
    response_format: { type: 'json_schema', json_schema: { name: 'names', schema: SCHEMA } },
    chat_template_kwargs: { enable_thinking: THINK },
    reasoning_effort: 'low'
  };
  // fetch は応答の頭が5分来ないと切れる。長い文書で遅いときに備えて、待ち時間に上限のない http を使う
  const j = await new Promise((resolve, reject) => {
    const payload = Buffer.from(JSON.stringify(body));
    const req = http.request({ host: '127.0.0.1', port: Number(PORT), path: '/v1/chat/completions', method: 'POST',
      headers: { 'content-type': 'application/json', 'content-length': payload.length, ...(KEY ? { authorization: 'Bearer ' + KEY } : {}) } }, res => {
      const chunks = []; res.on('data', d => chunks.push(d));
      res.on('end', () => {
        if (res.statusCode === 401) return reject(new Error('鍵が違います（--key-file と llama-server の --api-key-file）'));
        try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch (e) { reject(e); } });
    });
    req.on('error', reject); req.end(payload);
  });
  const ms = performance.now() - t0;
  const raw = j.choices?.[0]?.message?.content ?? '';
  let names = [];
  try { names = JSON.parse(raw).names ?? []; } catch { names = null; }
  return { names, raw, ms, usage: j.usage ?? null, timings: j.timings ?? null };
}

const HONORIFIC = /(様|さま|さん|氏|先生|殿|くん|君|ちゃん)$/;
function llmSpans(text, names, base) {
  const out = [];
  const taken = base.map(s => [s.start, s.end]);
  const overl = (a, b) => Math.min(a[1], b[1]) > Math.max(a[0], b[0]);
  const uniqNames = [...new Set((names || []).map(n => String(n).trim().replace(HONORIFIC, '')).filter(n => n.length >= 1))];
  // 長い名前から先に置く（「佐々木 美咲」を置いてから「佐々木」）
  uniqNames.sort((a, b) => b.length - a.length);
  for (const n of uniqNames) {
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

const KANJI = /[一-鿿々]/;
const AFTER_OK = /^(?:部長|課長|係長|次長|主任|社長|専務|常務|会長|所長|店長|室長|局長|教授|先生|様|氏|殿|君)/;
const BEFORE_OK = /(?:部|課|係|室|班|局|担当|営業|経理|総務|人事)$/;
// v2：(1) 前後が漢字の所は足さない（「宮崎県」「中村橋」「森林」の中の名字）
//     (2) ルールの人名と重なったら、LLMの範囲を優先する（ルールが「御中　工藤」「KAITO」のように範囲を誤ったとき）
function llmSpansV2(text, names, base) {
  const overl = (a, b) => Math.min(a[1], b[1]) > Math.max(a[0], b[0]);
  // (3) LLMが「西村 隆（ニシムラ タカシ）」「渡辺（記録）」「中村部長」のように余計な所まで返したら、切り分ける
  const ROLE = /(部長|課長|係長|主任|社長|専務|常務|会長|所長|店長|室長|教授|先生|様|さま|さん|氏|殿|くん|君|ちゃん)$/;
  const parts = [];
  for (const raw of names || []) {
    for (let x of String(raw).split(/[（(][^）)]*[）)]|[（()）]/)) {
      x = x.trim(); let prev;
      do { prev = x; x = x.replace(ROLE, '').trim(); } while (x !== prev);
      if (x) parts.push(x);
    }
    const inner = String(raw).match(/[（(]([^）)]*)[）)]/);
    if (inner && /^[\p{Script=Katakana}\p{Script=Hiragana}A-Za-z\s　ー]+$/u.test(inner[1].trim())) parts.push(inner[1].trim());
  }
  // (4) v3：LLMは空白を書き換えて返す（本文「オダギリ　ハヤト」→「オダギリ ハヤト」、「小田切　隼人」→「小田切隼人」）。
  //     v3 では空白を無視して本文を探す。改行はまたがない
  const squeeze = s => s.replace(/[ \t　]+/g, '');
  const uniqNames = FUZZY_SPACE ? [...new Map(parts.map(p => [squeeze(p), p])).keys()].filter(Boolean) : [...new Set(parts)];
  uniqNames.sort((a, b) => b.length - a.length);
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let keep = base.slice();
  const added = [];
  for (const n of uniqNames) {
    const re = FUZZY_SPACE ? new RegExp([...n].map(esc).join('[ \\t\\u3000]*'), 'g') : null;
    const find = from => {
      if (!re) { const i = text.indexOf(n, from); return i < 0 ? null : [i, i + n.length]; }
      re.lastIndex = from; const m = re.exec(text); return m ? [m.index, m.index + m[0].length] : null;
    };
    let sp, from = 0;
    while ((sp = find(from))) {
      from = sp[0] + 1;
      const i = sp[0];
      const prev = text[i - 1] || '', next = text[sp[1]] || '';
      // ただし「中村部長」「田中様」のように後ろが役職・敬称、「営業部田中」のように前が部署なら、漢字が続いても伏せる
      if (KANJI.test(n[0]) && KANJI.test(prev) && !BEFORE_OK.test(text.slice(Math.max(0, i - 4), i))) continue;
      if (KANJI.test(n.at(-1)) && KANJI.test(next) && !AFTER_OK.test(text.slice(sp[1]))) continue;
      if (added.some(a => overl([a.start, a.end], sp))) continue;
      const hit = keep.filter(s => overl([s.start, s.end], sp));
      if (hit.some(s => s.type !== 'person')) continue;          // 会社名・住所などはルールを優先
      keep = keep.filter(s => !hit.includes(s));                   // 人名どうしなら、ルールとLLMの範囲を合わせた広いほうにする
      // （初めはLLMの範囲に置き換えていたが、ルールの「石川 遥」をLLMの「石川」で上書きして「遥」が出た）
      const st = Math.min(sp[0], ...hit.map(s => s.start)), en = Math.max(sp[1], ...hit.map(s => s.end));
      added.push({ type: 'person', start: st, end: en, value: text.slice(st, en), rule: 'llm' });
    }
  }
  return { keep, added };
}

// ---- test_core.mjs と同じ判定
function occurrences(text, value) { const o = []; let i = -1; while ((i = text.indexOf(value, i + 1)) >= 0) o.push([i, i + value.length]); return o; }
function iou(a, b) { const inter = Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0])); const uni = Math.max(a[1], b[1]) - Math.min(a[0], b[0]); return uni ? inter / uni : 0; }
function score(c, pred, per, log) {
  const get = k => (per[k] ??= { tp: 0, fp: 0, fn: 0 });
  const gold = (c.gold || goldOf(c)).map(g => ({ ...g, hit: false }));
  const uniq = []; for (const g of gold) if (!uniq.some(u => u.type === g.type && u.span[0] === g.span[0] && u.span[1] === g.span[1])) uniq.push(g);
  for (const p of pred) {
    let best = null, bi = 0;
    for (const g of uniq) { if (g.hit || g.type !== p.type) continue; const v = iou([p.start, p.end], g.span); if (v > bi) { bi = v; best = g; } }
    if (best && bi >= 0.5) { best.hit = true; get(p.type).tp++; }
    else { get(p.type).fp++; log.push({ id: c.id, kind: 'FP', type: p.type, value: p.value, rule: p.rule }); }
  }
  for (const g of uniq) if (!g.hit) { get(g.type).fn++; log.push({ id: c.id, kind: 'FN', type: g.type, value: g.value }); }
}

// 漏れ：伏せるべき所の文字が1文字でも伏せられずに残ったか（範囲がずれても、全部覆えていれば漏れではない）
function leaks(c, pred, acc, list) {
  const seen = new Set();
  for (const { type, span: o, value } of (c.gold || goldOf(c))) {
    const e = { type, value };
    const key = e.type + o[0] + ':' + o[1]; if (seen.has(key)) continue; seen.add(key);
    const a = (acc[e.type] ??= { n: 0, leak: 0 }); a.n++;
    let left = '';
    for (let i = o[0]; i < o[1]; i++) if (!/\s/.test(c.text[i]) && !pred.some(p => p.start <= i && i < p.end)) left += c.text[i];
    if (left) { a.leak++; list.push({ id: c.id, type: e.type, value: e.value, left }); }
  }
}
const leakBase = {}, leakHyb = {}, leakListBase = [], leakListHyb = [];

const TAG = (CONCAT ? `_c${CONCAT}` : '') + (CHUNK ? `_k${CHUNK}` : '');
// 切って聞くときは、かたまりごとの答えを合わせて1件分の答えにする（時間は合計、読めなかったかたまりは空として数える）
async function askChunked(text) {
  const parts = splitText(text, CHUNK), rs = [];
  for (const p of parts) rs.push(await askLLM(p));
  const names = [...new Set(rs.flatMap(r => r.names || []))];
  const failed = rs.filter(r => r.names === null).length;
  const sum = k => rs.reduce((a, r) => a + (r.usage?.[k] || 0), 0);
  return { names: failed === rs.length ? null : names, parts: parts.length, failed, ms: rs.reduce((a, r) => a + r.ms, 0),
    usage: { prompt_tokens: sum('prompt_tokens'), completion_tokens: sum('completion_tokens') }, timings: rs[0]?.timings ?? null,
    raw: rs.map(r => r.raw) };
}
const cacheFile = path.join(HERE, 'cache', `${MODEL}_${SET}${TAG}.json`);
const cache = existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, 'utf8')) : {};
const perBase = {}, perHyb = {}, logBase = [], logHyb = [], stats = [];
for (const c of cases) {
  const base = F.detect(c.text, { enabled: { date: true } });
  score(c, base, perBase, logBase);
  leaks(c, base, leakBase, leakListBase);
  if (NO_LLM) continue;
  let r = cache[c.id];
  if (!r) { r = CHUNK ? await askChunked(c.text) : await askLLM(c.text); cache[c.id] = r; writeFileSync(cacheFile, JSON.stringify(cache, null, 1)); }
  stats.push(r);
  let pred;
  if (MERGE === 'v2' || MERGE === 'v3') { const m = llmSpansV2(c.text, r.names, base); pred = m.keep.concat(m.added); }
  else pred = base.concat(llmSpans(c.text, r.names, base));
  score(c, pred, perHyb, logHyb);
  leaks(c, pred, leakHyb, leakListHyb);
}

const row = (per, k) => { const r = per[k] || { tp: 0, fp: 0, fn: 0 }; const P = r.tp + r.fp ? r.tp / (r.tp + r.fp) : null; const R = r.tp + r.fn ? r.tp / (r.tp + r.fn) : null; return { ...r, P, R }; };
const tot = per => Object.values(per).reduce((a, r) => ({ tp: a.tp + r.tp, fp: a.fp + r.fp, fn: a.fn + r.fn }), { tp: 0, fp: 0, fn: 0 });
const pct = v => v == null ? '  -  ' : (v * 100).toFixed(1) + '%';
const line = (name, per) => { const p = row(per, 'person'); const t = tot(per); return `${name.padEnd(10)} 人名 当たり${p.tp} 誤検出${p.fp} 見逃し${p.fn} 適合率${pct(p.P)} 再現率${pct(p.R)} | 全体 適合率${pct(t.tp / (t.tp + t.fp))} 再現率${pct(t.tp / (t.tp + t.fn))}`; };
console.log(`set=${SET}${TAG} cases=${cases.length} model=${MODEL} merge=${MERGE}`);
console.log(line('ルールのみ', perBase));
if (!NO_LLM) {
  console.log(line('＋LLM', perHyb));
  const ok = stats.filter(s => s.names !== null).length;
  const ms = stats.map(s => s.ms).sort((a, b) => a - b);
  const tps = stats.map(s => s.timings?.predicted_per_second).filter(Boolean);
  const pps = stats.map(s => s.timings?.prompt_per_second).filter(Boolean);
  const med = a => a.length ? a[Math.floor(a.length / 2)] : null;
  console.log(`JSONとして読めた ${ok}/${stats.length}  1件の時間 中央値${(med(ms) / 1000).toFixed(2)}s 最大${(ms.at(-1) / 1000).toFixed(2)}s  生成 中央値${med(tps)?.toFixed(1)} tok/s  読み込み 中央値${med(pps)?.toFixed(0)} tok/s`);
}
const lk = acc => { const t = Object.values(acc).reduce((a, r) => ({ n: a.n + r.n, leak: a.leak + r.leak }), { n: 0, leak: 0 }); const p = acc.person || { n: 0, leak: 0 }; return `人名 ${p.n}件中 ${p.leak}件 / 全体 ${t.n}件中 ${t.leak}件`; };
console.log(`漏れ（1文字でも残った）ルールのみ: ${lk(leakBase)}` + (NO_LLM ? '' : `  ＋LLM: ${lk(leakHyb)}`));
const out = { set: SET, model: MODEL, cases: cases.length, base: perBase, hybrid: perHyb, logBase, logHyb, leakBase, leakHyb, leakListBase, leakListHyb };
writeFileSync(path.join(HERE, 'cache', `result_${MODEL}_${SET}${TAG}_${MERGE}.json`), JSON.stringify(out, null, 1));
