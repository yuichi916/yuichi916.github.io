// 一筆花火 2 — 中国語（簡体字 zh-Hans・繁体字 zh-Hant）。日本語と英語の文はもとのコードのまま。
// 英語の文を鍵にした対訳（zh/hans.js・zh/hant.js）を、中国語のときだけ読む。訳が無い文は英語のまま出す。
// 鍵の {0} {1}… は、英語の文に入る値。値の中の英語（夜の名前など）も訳す。{0=} は訳さずそのまま（遊ぶ人の名前）
const IS_ZH = (v) => v === 'zh-Hans' || v === 'zh-Hant';
// ?lang= やブラウザの言葉を ja / en / zh-Hans / zh-Hant のどれかへ
export function normLang(v) {
  if (!v) return v;
  if (!/^zh\b/i.test(v)) return v;
  return /hant|-(tw|hk|mo)\b/i.test(v) ? 'zh-Hant' : 'zh-Hans';
}
export const isZh = IS_ZH;
let D = null, now = '', pats = null, cache = new Map();
export const missed = new Set(); // 訳が無かった英語（確かめ用）
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function build() {
  pats = [];
  for (const k in D) {
    if (!/\{\d\}/.test(k)) continue;
    const ord = [], re = k.split(/(\{\d\})/).map((p) => { const m = /^\{(\d)\}$/.exec(p); if (m) { ord.push(+m[1]); return '([\\s\\S]*?)'; } return esc(p); }).join('');
    const lit = k.replace(/\{\d\}/g, ''); pats.push({ head: k.slice(0, k.search(/\{\d\}/)), n: lit.length, re: new RegExp('^' + re + '$'), ord, to: D[k] });
  }
  pats.sort((a, b) => b.n - a.n);
}
export async function useLang(l) {
  if (!IS_ZH(l)) { D = null; now = l; return; }
  if (now === l && D) return;
  try { const m = await (l === 'zh-Hant' ? import('./zh/hant.js') : import('./zh/hans.js')); D = m.default; now = l; cache = new Map(); build(); } catch { D = null; now = ''; } // 読めなければ英語で遊べる
  document.head.querySelectorAll('link[data-zh]').forEach((e) => { if (e.dataset.zh !== l) e.remove(); });
  if (D && !document.head.querySelector('link[data-zh]')) for (const href of [l === 'zh-Hant' ? 'https://fonts.googleapis.com/css2?family=LXGW+WenKai+TC:wght@700&family=Noto+Serif+TC:wght@500;700;900&display=swap' : 'https://fonts.googleapis.com/css2?family=Ma+Shan+Zheng&family=Noto+Serif+SC:wght@500;700;900&display=swap', 'zh/zh.css']) {
    const e = document.createElement('link'); e.rel = 'stylesheet'; e.href = href; e.dataset.zh = l; document.head.append(e);
  }
}
const own = (k) => Object.prototype.hasOwnProperty.call(D, k);
function find(s) {
  if (own(s)) return D[s];
  for (const p of pats) {
    if (s.length < p.n || !s.startsWith(p.head)) continue;
    const m = p.re.exec(s); if (!m) continue;
    const v = {}; p.ord.forEach((n, i) => { v[n] = m[i + 1]; });
    return p.to.replace(/\{(\d)(=?)\}/g, (_, n, raw) => (raw ? v[n] : part(v[n])));
  }
  return null;
}
// 値の中身: 数や記号はそのまま。「A, B」と並んだものは 1 つずつ
function part(s) {
  if (!s || !/[A-Za-z]/.test(s)) return s;
  const t = find(s) ?? find(s.trim()); if (t != null) return t;
  if (s.includes(', ')) return s.split(', ').map(part).join('、');
  return s;
}
export function L(s) {
  if (!D || typeof s !== 'string' || !s) return s;
  let r = cache.get(s); if (r !== undefined) return r;
  r = find(s);
  if (r == null) { r = s; if (/[A-Za-z]{2}/.test(s.replace(/<[^>]*>/g, ''))) missed.add(s); }
  if (cache.size > 3000) cache.clear();
  cache.set(s, r); return r;
}
