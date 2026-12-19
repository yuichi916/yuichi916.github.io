// Qwen3 の「考えるモード」を切らないと何が返ってくるかを、同じ文・同じ JSON Schema で比べる。
//   node check_thinking.mjs [--port 8083] [--key-file 鍵のファイル]
import http from 'node:http';
import { readFileSync } from 'node:fs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i >= 0 ? process.argv[i + 1] : d; };
const PORT = Number(arg('port', '8083'));
const KEY = arg('key-file') ? readFileSync(arg('key-file'), 'utf8').trim() : '';
const TEXT = '・先週の件は、斎藤が先方の部長と話して決着した\n・次回は12/10。森と林も呼ぶ';
const PROMPT = `次の文章に出てくる「人の名前」を、文中の書き方のまま、すべて挙げてください。
- 姓だけ、名だけ、フルネーム、ふりがな（ひらがな・カタカナ・ローマ字）も、それぞれ1つとして挙げる
- 会社名・店名・団体名・地名・役職・敬称（様・さん・氏・先生）は含めない
- 人名が1つもなければ空の配列

文章：
"""
${TEXT}
"""`;
const SCHEMA = { type: 'object', properties: { names: { type: 'array', items: { type: 'string' } } }, required: ['names'] };

function post(body) {
  return new Promise((resolve, reject) => {
    const payload = Buffer.from(JSON.stringify(body));
    const req = http.request({ host: '127.0.0.1', port: PORT, path: '/v1/chat/completions', method: 'POST',
      headers: { 'content-type': 'application/json', 'content-length': payload.length, ...(KEY ? { authorization: 'Bearer ' + KEY } : {}) } }, res => {
      const c = []; res.on('data', d => c.push(d)); res.on('end', () => resolve(JSON.parse(Buffer.concat(c).toString('utf8'))));
    });
    req.on('error', reject); req.end(payload);
  });
}

for (const [label, extra] of [['考えるモードのまま', {}], ['enable_thinking: false', { chat_template_kwargs: { enable_thinking: false } }]]) {
  for (const max_tokens of [1024, 2048]) {
    const t0 = performance.now();
    const j = await post({ messages: [{ role: 'user', content: PROMPT }], temperature: 0, max_tokens,
      response_format: { type: 'json_schema', json_schema: { name: 'names', schema: SCHEMA } }, ...extra });
    const m = j.choices?.[0]?.message ?? {};
    let parsed = 'JSON.parse 失敗';
    try { parsed = JSON.stringify(JSON.parse(m.content ?? '')); } catch (e) { parsed = 'JSON.parse 失敗: ' + e.message; }
    console.log(`--- ${label} / max_tokens ${max_tokens} / ${((performance.now() - t0) / 1000).toFixed(1)}s`);
    console.log(`finish_reason=${j.choices?.[0]?.finish_reason} completion_tokens=${j.usage?.completion_tokens}`);
    console.log(`content(${(m.content ?? '').length}字): ${JSON.stringify((m.content ?? '').slice(0, 120))}`);
    console.log(`reasoning_content(${(m.reasoning_content ?? '').length}字): ${JSON.stringify((m.reasoning_content ?? '').slice(0, 80))}`);
    console.log(`→ ${parsed}`);
  }
}
