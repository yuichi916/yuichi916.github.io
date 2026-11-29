// 画面ごとの中身を組み立てる（DOM だけ。ゲームの中身は知らない）。
import { CHARACTERS, CHAR, spritePath } from './characters.js';
import { t, getLang, LANGS, LANG_NAMES } from './i18n.js';
import { ICONS } from './icons.js';

const BASE = new URL('./', import.meta.url).href;
const img = (id, name) => BASE + spritePath(id, name);
const faction = f => t(`faction.${f}`);
// どんな遊びかを一目で伝える一言（サイトの日本語版だけ。英語は空で出さない）
const like = f => { const s = t(`like.${f}`); return s ? `<i>${s}</i>` : ''; };
const GLOBE = ICONS.globe.replace('width="20" height="20"', 'width="18" height="18" style="vertical-align:-4px"');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function renderTitleCast(el) {
  el.innerHTML = ['hinata', 'rin', 'momo', 'suzu'].map(id => `<img src="${img(id, 'select')}" alt="${esc(CHAR[id].name)}">`).join('');
}

// 対戦の準備: 左右の大きな絵（あなた・あいて）と、顔の 1 列。顔の列は、光っている側（side）のキャラを変える。random: あいては「おまかせ」
export function renderVersusPick({ chars, side, random = false, showRandom = false, practice = false, list = CHARACTERS }) {
  const $ = id => document.getElementById(id);
  for (const p of [0, 1]) {
    const el = $(p ? 'suR' : 'suL'), c = p === 1 && random ? null : CHAR[chars[p]];
    const im = el.querySelector('.suimg');
    if (c) { const src = img(c.id, 'select'); if (im.src !== src) im.src = src; }
    im.hidden = !c; el.querySelector('.suq').hidden = !!c;
    el.querySelector('.suname').textContent = c ? c.name : t('card.randomShort');
    el.querySelector('.sufac').textContent = c ? faction(c.faction) : '';
    el.style.setProperty('--cc', c ? c.color.main : '#b9b0d8');
    el.classList.toggle('on', side === p && !practice);
    el.setAttribute('aria-pressed', String(side === p));
  }
  const cur = side === 1 && random ? 'random' : chars[side];
  const faces = list.map(c => `<button class="sface${cur === c.id ? ' sel' : ''}" type="button" data-set="char:${side}:${c.id}" style="--cc:${c.color.main}" aria-label="${esc(c.name)}" title="${esc(t('card.title', { name: c.name, faction: faction(c.faction), trait: c.trait }))}"><img src="${img(c.id, 'select')}" alt=""></button>`);
  if (side === 1 && showRandom) faces.unshift(`<button class="sface rand${random ? ' sel' : ''}" type="button" data-set="char:1:random" aria-label="${esc(t('card.randomShort'))}" title="${esc(t('card.random'))}">${ICONS.help}</button>`);
  $('suFaces').innerHTML = faces.join('');
  $('suFaces').style.setProperty('--cc', cur === 'random' ? '#b9b0d8' : CHAR[cur].color.main);
}

const pct = (w, l) => (w + l ? `${Math.round((w / (w + l)) * 100)}%` : '―');
export function renderRecords(el, rec, levels, list = CHARACTERS, people = []) {
  const lv = levels.map(name => {
    const r = rec.cpu[name] || { win: 0, lose: 0, draw: 0 };
    return `<tr><th>${esc(t(`level.${name}`))}</th><td class="num">${t('rec.win', { n: r.win })}</td><td class="num">${t('rec.lose', { n: r.lose })}</td><td class="num">${pct(r.win, r.lose)}</td></tr>`;
  }).join('');
  const ch = list.map(c => {
    const r = rec.chars[c.id] || { win: 0, lose: 0, plays: 0 };
    return `<tr><th style="color:${c.color.main}">${esc(list.some(o => o !== c && o.name === c.name) ? t('rec.nameFaction', { name: c.name, faction: faction(c.faction) }) : c.name)}</th><td class="num">${t('rec.times', { n: r.plays })}</td><td class="num">${t('rec.wl', { w: r.win, l: r.lose })}</td><td class="num">${pct(r.win, r.lose)}</td></tr>`;
  }).join('');
  el.innerHTML = `
    <div class="rbig"><div>${t('rec.plays')}<b>${rec.plays}</b></div><div>${t('rec.bestChain')}<b>${rec.bestChain}</b></div><div>${t('rec.bestAttack')}<b>${rec.bestAttack}</b></div></div>
    <table class="rtable"><thead><tr><th>${t('setup.level')}</th><th>${t('rec.h.win')}</th><th>${t('rec.h.lose')}</th><th>${t('rec.h.rate')}</th></tr></thead><tbody>${lv}</tbody></table>
    <table class="rtable"><thead><tr><th>${t('rec.h.char')}</th><th>${t('rec.h.played')}</th><th>${t('rec.h.cpu')}</th><th>${t('rec.h.rate')}</th></tr></thead><tbody>${ch}</tbody></table>
    <p class="keys" style="margin:0 0 16px">${t('rec.note')}</p>
    ${people.length ? `<h3 class="pphead">${t('people.title')}</h3><div class="people">${people.map(pp => `<div class="person" style="--cc:${CHAR[pp.id].color.main}"><img src="${img(pp.id, 'normal')}" alt=""><div><b>${esc(CHAR[pp.id].name)}</b><p>${esc(t(`people.${pp.id}.0`))}</p>${pp.lines > 1 ? `<p class="deep">${esc(t(`people.${pp.id}.1`))}</p>` : ''}</div></div>`).join('')}</div>` : ''}`;
}

export function renderOptions(el, s) {
  const slider = (key, label) => `<div class="slider"><span style="min-width:5em">${label}</span><input type="range" min="0" max="100" step="5" value="${s.volume[key]}" data-vol="${key}"><b>${s.volume[key]}</b></div>`;
  const chip = (key, val, text) => `<button class="chip${s[key] === val ? ' sel' : ''}" type="button" data-opt="${key}:${val}">${text}</button>`;
  // 言語: 地球儀のアイコンと、その言語での名前（English / 日本語）
  const langs = LANGS.map(l => `<button class="chip${getLang() === l ? ' sel' : ''}" type="button" data-lang="${l}" lang="${l}">${LANG_NAMES[l]}</button>`).join('');
  el.innerHTML = `
    <div class="row"><label>${GLOBE} ${t('opt.lang')}</label>${langs}</div>
    ${slider('bgm', t('opt.bgm'))}${slider('se', t('opt.se'))}${slider('voice', t('opt.voice'))}
    <div class="row" style="margin-top:14px"><label>${t('opt.effects')}</label>${chip('effects', 'high', t('opt.effects.high'))}${chip('effects', 'low', t('opt.effects.low'))}</div>
    <p class="keys" style="margin:-6px 0 12px">${t('opt.effects.note')}</p>
    <div class="row"><label>${t('opt.motion')}</label>${chip('reduceMotion', false, t('common.on'))}${chip('reduceMotion', true, t('opt.motion.off'))}</div>
    <p class="keys" style="margin:-6px 0 0">${t('opt.motion.note')}</p>`;
}

// 主人公を選ぶ画面: 上半分がりん・下半分がひなた。見せるのは名前と、その子のパズルが動く見本の盤（字の説明は出さない。2026-11-28）
export function renderHeroPick(el) {
  el.innerHTML = ['hinata', 'rin'].map(id => `<button class="pkhit ${id === 'rin' ? 'r' : 'h'}" data-hero="${id}" type="button" style="--cc:${CHAR[id].color.main}"><canvas class="pkdemo" data-kind="${CHAR[id].faction}" aria-hidden="true"></canvas><b>${esc(CHAR[id].name)}</b></button>`).join('');
}

// 見出しの終わりの括弧（「（最高 3 段）」など）を切り出す。括弧の中では折り返さず、入らなければ括弧ごと次の行へ送るため
export function titleParts(s) {
  const m = /^(.+?)([（(][^（()）]*[）)])$/u.exec(String(s));
  return m ? [m[1], m[2]] : [String(s), ''];
}

export function renderResult({ title, win, lose, best, statsHtml }) {
  const $ = id => document.getElementById(id);
  const [head, tail] = titleParts(title), h = $('resultTitle');
  h.textContent = head;
  if (tail) { const sp = document.createElement('span'); sp.className = 'nobr'; sp.textContent = tail; h.append(sp); }
  $('resWin').src = win ? img(win.id, win.expr) : '';
  $('resWin').hidden = !win;
  $('resLose').src = lose ? img(lose.id, lose.expr) : '';
  $('resLose').hidden = !lose;
  $('resWin').classList.toggle('shade', !!(win && win.shade)); $('resLose').classList.toggle('shade', !!(lose && lose.shade));
  $('resultBest').innerHTML = best.map(b => `<span class="badge">${esc(b)}</span>`).join('');
  $('resultStats').innerHTML = statsHtml;
}

// shade: 相手は影（名前も出さない）、coop: 仲間と並ぶ
export function setupVS([l, r], labels, { shade = false, coop = false } = {}) {
  const $ = id => document.getElementById(id);
  $('vsL').src = img(l, 'select'); $('vsR').src = img(r, 'select');
  $('vsNameL').innerHTML = `${esc(CHAR[l].name)}<small>${esc(labels[0])}</small>`;
  $('vsNameR').innerHTML = `${esc(shade ? t('story.shadow') : CHAR[r].name)}<small>${esc(labels[1])}</small>`;
  $('vsR').classList.toggle('shade', shade);
  document.querySelector('#vs .vsmark').textContent = coop ? '＆' : 'VS';
  // アニメをやり直す
  const w = $('vsWrap'); w.style.display = 'none'; void w.offsetWidth; w.style.display = '';
}

let toastTimer = 0;
export function toast(text, ms = 1100) {
  const el = document.getElementById('toast');
  el.textContent = text; el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), ms);
}

// キーボード・ゲームパッドで、表示中の画面のボタンを選ぶ（左右上下＝前後、決定、戻る）
export function focusables(root) {
  return [...root.querySelectorAll('button, input[type=range], summary')].filter(e => !e.hidden && !e.disabled && e.offsetParent !== null && !e.closest('[hidden]'));
}
export function moveFocus(root, dir) {
  const list = focusables(root);
  if (!list.length) return;
  const i = list.indexOf(document.activeElement);
  const n = i < 0 ? 0 : (i + dir + list.length) % list.length;
  list[n].focus();
}
