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

// キャラ選択のカード。random=true なら「おまかせ」も出す
export function renderCards(el, { player, selected, random = false, showRandom = false, list = CHARACTERS }) {
  el.classList.toggle('six', list.length > 4);
  const cards = list.map(c => `
    <button class="ccard${!random && selected === c.id ? ' sel' : ''}" data-set="char:${player}:${c.id}" style="--cc:${c.color.main}" title="${esc(t('card.title', { name: c.name, faction: faction(c.faction), trait: c.trait }))}" type="button">
      <img src="${img(c.id, 'select')}" alt=""><b>${esc(c.name)}</b><small>${faction(c.faction)}</small>${like(c.faction)}
    </button>`).join('');
  el.innerHTML = cards;
  // 「おまかせ」はカードの段の下に小さく（段の列数をそろえる）
  let r = el.parentElement.querySelector('.randrow');
  if (!r) { r = document.createElement('div'); r.className = 'randrow'; el.after(r); }
  r.innerHTML = showRandom ? `<button class="chip${random ? ' sel' : ''}" data-set="char:${player}:random" type="button">${t('card.random')}</button>` : '';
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

// 主人公を選ぶ画面の 2 枚の札。info[route] = { n: 次の話の番号, done, started }、next: すすめる主人公（札を目立たせる）
const HERO = { hinata: { route: 'hinata', kind: 'tsunagu' }, rin: { route: 'rin', kind: 'naraberu' } };
export function renderHeroPick(el, info, next = null) {
  el.innerHTML = Object.entries(HERO).map(([id, h]) => {
    const c = CHAR[id], r = info[h.route] || {};
    const prog = r.done ? t('pick.done') : r.started ? t('pick.cont', { n: r.n }) : t('pick.new');
    return `<button class="herocard ${h.kind === 'tsunagu' ? 't' : 'n'}${id === next ? ' next' : ''}" data-hero="${id}" type="button" style="--cc:${c.color.main}">
      <img src="${img(id, 'select')}" alt=""><span class="hctext"><b>${esc(c.name)}</b><small>${esc(t(`pick.town.${id}`))}</small>
      <span class="rule">${t(`pick.rule.${h.kind}`)}</span><span class="prog">${prog}</span></span></button>`;
  }).join('');
}

export function renderResult({ title, win, lose, best, statsHtml }) {
  const $ = id => document.getElementById(id);
  $('resultTitle').textContent = title;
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
