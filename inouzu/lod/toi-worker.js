import init, { Store } from 'https://cdn.jsdelivr.net/npm/oxigraph@0.5.14/web.js';
const say = (joukyou) => postMessage({ joukyou });
let ready = null;
async function junbi() {
  say('はじめの1回だけ、データと部品を読みこみます（10MBほど）。');
  const [, ...ts] = await Promise.all([init({ module_or_path: 'https://cdn.jsdelivr.net/npm/oxigraph@0.5.14/web_bg.wasm' }), ...['inouzu.ttl', 'goi.ttl', 'soto/jinko.ttl', 'soto/dx.ttl'].map(async (f) => {
    const r = await fetch(f); if (!r.ok) throw new Error(f + ' を読みこめません'); return r.text();
  })]);
  say('データを並べています。');
  const s = new Store(); for (const t of ts) s.load(t, { format: 'text/turtle', base_iri: 'https://yuichi916.github.io/inouzu/lod/' });
  say('引いています。'); return s;
}
const mono = (x) => x && { t: x.termType, v: x.value };
onmessage = async ({ data: { ban, q } }) => {
  try {
    ready ??= junbi(); const s = await ready, t0 = performance.now(), r = s.query(q), ms = performance.now() - t0;
    if (typeof r === 'boolean') return postMessage({ ban, cols: ['答え'], rows: [{ 答え: { t: 'Literal', v: r ? 'はい' : 'いいえ' } }], n: 1, ms });
    if (r[0] && r[0].subject) return postMessage({ ban, cols: ['主語', '述語', '目的語'], rows: r.slice(0, 500).map((x) => ({ 主語: mono(x.subject), 述語: mono(x.predicate), 目的語: mono(x.object) })), n: r.length, ms });
    const m = /select\s+(?:distinct\s+|reduced\s+)?([\s\S]*?)\s*(?:from|where|\{)/i.exec(q.replace(/^\s*#.*$/gm, ''));
    const seen = new Set(r.flatMap((x) => [...x.keys()]));
    const jun = [...(m ? m[1].matchAll(/\?([^\s()?,*]+)\s*(?=\)|\?|\(|$)/g) : [])].map((x) => x[1]).filter((c) => seen.has(c));
    const cols = [...new Set([...jun, ...seen])];
    postMessage({ ban, cols, rows: r.slice(0, 500).map((x) => Object.fromEntries(cols.map((c) => [c, mono(x.get(c))]))), n: r.length, ms });
  } catch (e) { if (!(await Promise.resolve(ready).then(() => true, () => false))) ready = null; postMessage({ ban, error: String(e.message || e) }); }
};
