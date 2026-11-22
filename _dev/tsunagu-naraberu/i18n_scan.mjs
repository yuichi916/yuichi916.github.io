// 辞書の抜けを調べる道具（テスト用）。JS の文字列と HTML の文字に、辞書を通さない日本語が残っていないかを見る。
const JP = /[぀-ヿ一-鿿]/;

// 調べるゲームのファイル（assets/tsunagu-naraberu/ からの名前）
export const SCAN_FILES = ['ui.js', 'controls.js', 'app.js', 'render.js', 'chara.js', 'characters.js', 'tutorial.js',
  'audio.js', 'input.js', 'settings.js', 'records.js', 'practice.js', 'platform.js', 'story.js', 'showcase.js', 'storyui.js', 'hand.js'];

// 画面に出さない内部の名前（CPU の段。表示は t('level.<名前>')）。これだけは文字列のまま使ってよい
export const INTERNAL = new Set(['はじめて', 'かんたん', 'やさしい', 'ふつう', 'つよい', 'おに']);

const KEYWORDS_BEFORE_REGEX = /^(return|typeof|case|do|else|in|of|new|delete|void|throw|yield|await)$/;

// JS の文字列とテンプレートの文字の部分を、コメントと正規表現を飛ばして全部取り出す
function jsStrings(src) {
  const out = [];
  let i = 0;
  let last = '';
  const regexOK = () => last === '' || /^[(,=:[!&|?{};+\-*%<>~^]$/.test(last) || KEYWORDS_BEFORE_REGEX.test(last);

  function quoted(q) {
    let s = '';
    i++;
    while (i < src.length && src[i] !== q) {
      if (src[i] === '\\') { s += src.slice(i, i + 2); i += 2; continue; }
      if (src[i] === '\n') break;
      s += src[i++];
    }
    i++;
    return s;
  }

  function regex() {
    let cls = false;
    i++;
    while (i < src.length) {
      const c = src[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '\n') return;
      if (c === '[') cls = true;
      else if (c === ']') cls = false;
      else if (c === '/' && !cls) { i++; break; }
      i++;
    }
    while (i < src.length && /[a-z]/.test(src[i])) i++;
  }

  function template() {
    let s = '';
    i++;
    while (i < src.length) {
      const c = src[i];
      if (c === '\\') { s += src.slice(i, i + 2); i += 2; continue; }
      if (c === '`') { i++; break; }
      if (c === '$' && src[i + 1] === '{') {
        if (s) out.push(s);
        s = '';
        i += 2;
        code(true);
        continue;
      }
      s += c;
      i++;
    }
    if (s) out.push(s);
  }

  function code(untilBrace) {
    let depth = 0;
    while (i < src.length) {
      const c = src[i];
      if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? src.length : e + 2; continue; }
      if (c === "'" || c === '"') { out.push(quoted(c)); last = 'str'; continue; }
      if (c === '`') { template(); last = 'str'; continue; }
      if (c === '/') {
        if (regexOK()) { regex(); last = 'str'; } else { i++; last = '/'; }
        continue;
      }
      if (/\s/.test(c)) { i++; continue; }
      if (/[\w$]/.test(c)) {
        let j = i;
        while (j < src.length && /[\w$]/.test(src[j])) j++;
        last = src.slice(i, j);
        i = j;
        continue;
      }
      if (c === '{') depth++;
      if (c === '}') {
        if (untilBrace && depth === 0) { i++; return; }
        depth--;
      }
      last = c;
      i++;
    }
  }

  code(false);
  return out;
}

export function jsLeaks(src) {
  return jsStrings(src).filter((s) => JP.test(s) && !INTERNAL.has(s));
}

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

// <head>・script・style・noscript（検索向けの文。JS が動けば見えない）・コメントの外で、
// 自分か先祖に data-i18n / data-i18n-html が無い日本語の文字と、data-i18n-attr で覆われていない日本語の属性
export function htmlLeaks(html) {
  const body = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<head\b[\s\S]*?<\/head>/gi, '')
    .replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/gi, '');
  const out = [];
  const stack = [];
  const covered = () => (stack.length ? stack[stack.length - 1].covered : false);
  const re = /<(\/?)([a-zA-Z][\w-]*)([^>]*)>|([^<]+)/g;
  let m;
  while ((m = re.exec(body))) {
    if (m[4] !== undefined) {
      const text = m[4].trim();
      if (text && JP.test(text) && !covered()) out.push(text);
      continue;
    }
    const [, close, tagRaw, attrs] = m;
    const tag = tagRaw.toLowerCase();
    if (close) {
      const k = stack.map((e) => e.tag).lastIndexOf(tag);
      if (k >= 0) stack.length = k;
      continue;
    }
    const list = [...attrs.matchAll(/([\w:-]+)\s*=\s*"([^"]*)"/g)].map((a) => [a[1], a[2]]);
    const attrKeys = list.find(([n]) => n === 'data-i18n-attr');
    const coveredAttrs = new Set(attrKeys ? attrKeys[1].split(';').map((p) => p.split(':')[0].trim()) : []);
    for (const [n, v] of list) {
      if (n.startsWith('data-i18n')) continue;
      if (JP.test(v) && !coveredAttrs.has(n)) out.push(`${n}="${v}"`);
    }
    const self = list.some(([n]) => n === 'data-i18n' || n === 'data-i18n-html');
    if (!VOID.has(tag) && !/\/\s*$/.test(attrs)) stack.push({ tag, covered: covered() || self });
  }
  return out;
}

// t('…') / t("…") の固定のキー（render.js は時刻の t と分けるため tr と呼ぶ）
export function usedKeys(src) {
  return [...src.matchAll(/(?<![\w$])tr?\(\s*(['"])([^'"\n]+)\1/g)].map((m) => m[2]);
}

// data-i18n・data-i18n-html・data-i18n-attr のキー（書いてある順）
export function htmlKeys(html) {
  const out = [];
  for (const m of html.matchAll(/data-i18n(-html|-attr)?="([^"]*)"/g)) {
    if (m[1] === '-attr') out.push(...m[2].split(';').map((p) => p.split(':')[1]?.trim()).filter(Boolean));
    else out.push(m[2]);
  }
  return out;
}
