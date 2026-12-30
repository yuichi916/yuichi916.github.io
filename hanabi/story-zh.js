// 物語モードの中国語（簡体字・繁体字）。日本語のときは何もしない。訳は zh/story-hans.js・story-hant.js（鍵は日本語）
// 会話は文まるごと、画面の言葉は知っている言い回しを長い順に置きかえる
import { normLang, isZh } from './i18n.js';
let D = null, re = null, quote = (s) => s; const cache = new Map();
export const missed = new Set(); // 訳が無かった文（確かめ用）
let lang = 'ja';
try { lang = normLang(new URLSearchParams(location.search).get('lang')) || normLang(JSON.parse(localStorage.getItem('hanabi2') || '{}').lang) || normLang(navigator.language) || 'ja'; } catch { /* 日本語で遊べる */ }
if (!isZh(lang)) lang = 'ja';
export const storyLang = lang;
const rules = [
  [/^第(.)章「(.+)」へ$/, (_, n, t) => `前往第${n}章“${ui(t)}”`],
  [/^最終章「送り火」へ$/, () => (lang === 'zh-Hant' ? '前往最終章“送火”' : '前往最终章“送火”')],
  [/^一筆花火2 物語「送り火」\n第(.)章「(.+)」を越えた（星 (\d+) \/ (\d+)）\n#一筆花火$/, (_, n, t, a, b) => (lang === 'zh-Hant' ? `一筆煙火2 物語“送火”\n越過了第${n}章“${ui(t)}”（星星 ${a} / ${b}）\n#一筆煙火2` : `一笔烟花2 物语“送火”\n越过了第${n}章“${ui(t)}”（星星 ${a} / ${b}）\n#一笔烟花2`)],
];
function ui(s) {
  if (Object.prototype.hasOwnProperty.call(D.ui, s)) return D.ui[s];
  for (const [r, f] of rules) if (r.test(s)) return s.replace(r, f);
  return s.replace(re, (m) => D.ui[m]).replace(/「/g, '“').replace(/」/g, '”');
}
// 会話
export const T = (s) => { if (!D) return s; const r = D.talk[s]; if (r == null && s !== '……') missed.add(s); return r ?? s; };
// 画面の言葉（タグが混ざってもよい）
export function Z(s) {
  if (!D || typeof s !== 'string' || !s) return s;
  let r = cache.get(s); if (r !== undefined) return r;
  r = quote(ui(s)); if (/[ぁ-んァ-ヺ]/.test(r)) missed.add(s);
  if (cache.size > 2000) cache.clear();
  cache.set(s, r); return r;
}
if (isZh(lang)) {
  try {
    D = (await (lang === 'zh-Hant' ? import('./zh/story-hant.js') : import('./zh/story-hans.js'))).default;
    if (lang === 'zh-Hant') quote = (s) => s.replace(/“/g, '「').replace(/”/g, '」');
    const esc = (k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // 1 文字の言葉（狐・灯など）と、かな 2 文字の名前は、ほかの言葉の一部を書きかえないよう、それだけで置かれたときに限る
    re = new RegExp(Object.keys(D.ui).sort((a, b) => b.length - a.length).map((k) => (k.length === 1 || (/^[ぁ-ん]{2}$/.test(k) && k !== 'ひび') ? `(?<=^|>)${esc(k)}(?=$|<)` : esc(k))).join('|'), 'g');
    document.documentElement.lang = lang;
    for (const href of [lang === 'zh-Hant' ? 'https://fonts.googleapis.com/css2?family=LXGW+WenKai+TC:wght@700&family=Noto+Serif+TC:wght@500;700;900&display=swap' : 'https://fonts.googleapis.com/css2?family=Ma+Shan+Zheng&family=Noto+Serif+SC:wght@500;700;900&display=swap', './zh/zh.css']) { const e = document.createElement('link'); e.rel = 'stylesheet'; e.href = href; document.head.append(e); }
    const hans = lang === 'zh-Hans';
    document.title = hans ? '一笔烟花2 物语“送火”' : '一筆煙火2 物語「送火」';
    document.querySelector('.logo-ja').firstChild.data = hans ? '一笔烟花' : '一筆煙火'; document.querySelector('.logo-no').textContent = '2';
    document.querySelector('.logo-en').textContent = 'STORY — 送火';
    document.querySelector('#smenu .tagline').textContent = Z('七つの祭りを巡り、送り火の尺玉を上げる'); document.getElementById('dSkip').textContent = Z('スキップ') + ' ▶▶';
  } catch (e) { D = null; lang = 'ja'; document.documentElement.lang = 'ja'; } // 読めなければ日本語で遊べる
}
