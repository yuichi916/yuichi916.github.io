// 文言の辞書（ja/en）。今の言語 → en → キーの順に探す。DOM には applyDom で入れる。
import JA from './text-ja.js';
import EN from './text-en.js';

export const LANGS = ['en', 'ja'];
// 言語の切り替えに出す名前は、その言語での書き方（要件 3.4.4）。辞書には入れない（英語の辞書に日本語を入れない）
export const LANG_NAMES = { en: 'English', ja: '日本語' };
const DICT = { ja: JA, en: EN };
let lang = 'en';

export function setLang(l) { lang = l === 'ja' ? 'ja' : 'en'; }
export function getLang() { return lang; }
export function hasKey(key) { return key in JA || key in EN; }

export function t(key, vars) {
  let s = DICT[lang][key];
  if (s === undefined) s = EN[key];
  if (s === undefined) return key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  return s;
}

const norm = (v) => (typeof v === 'string' && v ? (v.toLowerCase().startsWith('ja') ? 'ja' : 'en') : null);

// Bridge があるときは Bridge の言語だけで決める（要件 3.4.2: ブラウザの言語を見ない）
export function pickLang({ bridge = null, query = null, saved = null, nav = null } = {}) {
  if (typeof bridge === 'string' && bridge) return norm(bridge);
  return norm(query) ?? norm(saved) ?? norm(nav) ?? 'en';
}

export function applyDom(root = globalThis.document) {
  if (!root) return;
  for (const el of root.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  // 太字やキーの印を含む文。中身は辞書（自分で書いた固定の文）だけなので innerHTML でよい
  for (const el of root.querySelectorAll('[data-i18n-html]')) el.innerHTML = t(el.dataset.i18nHtml);
  for (const el of root.querySelectorAll('[data-i18n-attr]')) {
    for (const pair of el.dataset.i18nAttr.split(';')) {
      const [attr, key] = pair.split(':').map((s) => s.trim());
      if (attr && key) el.setAttribute(attr, t(key));
    }
  }
}
