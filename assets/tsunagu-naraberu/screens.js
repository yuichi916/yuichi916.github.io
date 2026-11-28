// 画面まわり（DOM だけ）: 世界の背景（題名・選ぶ・地図）、地図（十二段）、設定（5 つの見出し）。中身の決まりは app が渡す
import { t } from './i18n.js';
import { CHAR, spritePath } from './characters.js';
import { LANGS, LANG_NAMES, getLang } from './i18n.js';
import { ICONS } from './icons.js';

const BASE = new URL('./', import.meta.url).href;
const img = (id, ex) => BASE + spritePath(id, ex);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---- 世界の背景（#world）: 上にさかさの浅葱町、下にあかね町。真ん中に「あいだ」の光。mode: 'title' | 'pick' | 'map' | 'open'（空がひらいた） ----
export function setWorld(el, mode, { flip = false, steps = 12 } = {}) {
  el.dataset.mode = mode || '';
  el.classList.toggle('flip', !!flip);
  el.style.setProperty('--gap', String(Math.max(0.1, Math.min(1, steps / 12))));
}

// ---- 物語の地図（十二段）----
// ひなたは下の町から上へ、りんは上の町から下へ 12 段。見せるのは、終えた段（押すと遊び直せる）・いまの段・次の段の番号だけ。その先は何も書かない
// info: { route, rungs: rungsOf(), titles: {id: 辞書のキー}, chapter: id => 章の番号, endings, bonus, other: もう一人の道すじ }
export function renderMap(root, info) {
  const { route, rungs } = info;
  const cur = rungs.find(r => r.state === 'cur');
  const q = sel => root.querySelector(sel);
  q('.smladder').dataset.route = route;
  q('.smladder').style.setProperty('--cc', CHAR[route].color.main);
  // 並びは見た目の上から（ひなたは 12 段目が上）。矢印のキーで、見たとおりに上下へ動く
  q('.smladder').innerHTML = (route === 'rin' ? rungs : [...rungs].reverse()).map(r => {
    const open = r.state === 'done' || r.state === 'cur';
    const label = open ? `${t('map.ep', { n: r.n })}　${t(info.titles[r.id])}` : '';
    const num = r.state === 'cur' || r.state === 'next' ? `<em>${r.n}</em>` : '';
    const face = r.state === 'cur' ? `<img src="${img(route, 'select')}" alt="">` : '';
    return `<button class="smrung ${r.state}${r.skipped ? ' sk' : ''}" type="button" data-rung="${r.n}" data-state="${r.state}" ${open ? `data-mapstage="${r.id}" aria-label="${esc(label)}" data-tip="${esc(label)}"` : 'disabled tabindex="-1" aria-hidden="true"'}>${num}${face}</button>`;
  }).join('');
  if (cur) {
    const ch = info.chapter(cur.id);
    q('.smnow').innerHTML = `<small class="smch">${esc(t(`chapter.${ch}.no`))}　${esc(t(`chapter.${ch}`))}</small>
      <b class="smep">${esc(t('map.ep', { n: cur.n }))}</b><strong class="smtitle">${esc(t(info.titles[cur.id]))}</strong>
      <button class="big" id="btnMapGo" type="button" data-primary data-mapstage="${cur.id}">${esc(t('map.go'))}</button>`;
  } else {
    q('.smnow').innerHTML = `<strong class="smtitle">${esc(t('map.clear'))}</strong>${info.endings ? `<button class="big" id="btnMapGo" type="button" data-primary data-mapend="${route}">${esc(t('map.ending'))}</button>` : ''}`;
  }
  q('.smextra').innerHTML = (info.other ? `<button class="btn2 smroute" type="button" data-maproute="${info.other}">${esc(t(`map.other.${info.other}`))}</button>` : '')
    + (info.bonus ? `<button class="btn2" type="button" data-mapbonus>${esc(t('map.bonus'))}</button>` : '');
}

// ---- 設定 ----
export const OPT_TABS = ['sound', 'view', 'play', 'easy', 'data'];
const chip = (s, key, val, text) => `<button class="chip${s[key] === val ? ' sel' : ''}" type="button" data-opt="${key}:${val}">${esc(text)}</button>`;
const row = (label, body, note) => `<div class="orow"><label>${esc(label)}</label><div class="oval">${body}</div>${note ? `<p class="onote">${esc(note)}</p>` : ''}</div>`;
const slider = (s, key, label, test) => row(label, `<input type="range" min="0" max="100" step="5" value="${s.volume[key]}" data-vol="${key}"><b>${s.volume[key]}</b>${test ? `<button class="chip s" type="button" data-test="${key}">${esc(t('opt.test'))}</button>` : ''}`);
const onoff = (s, key, label, note) => row(label, chip(s, key, true, t('common.on')) + chip(s, key, false, t('common.off')), note);

export function renderOptions(el, s, tab = 'sound', { mobile = false } = {}) {
  // 言葉の札がある見出し（data）は地球の印（要件 3.4.4: 今の言葉が読めなくても、歯車 → 地球でたどれる。2026-11-29）
  const tabs = OPT_TABS.map(k => `<button class="otab${k === tab ? ' sel' : ''}" type="button" data-otab="${k}">${ICONS[k === 'data' ? 'globe' : `opt_${k}`] || ''}<span>${esc(t(`opt.tab.${k}`))}</span></button>`).join('');
  let body = '';
  if (tab === 'sound') {
    body = slider(s, 'master', t('opt.master')) + slider(s, 'bgm', t('opt.bgm'), true) + slider(s, 'se', t('opt.se'), true) + slider(s, 'voice', t('opt.voice'), true);
  } else if (tab === 'view') {
    body = row(t('opt.effects'), chip(s, 'effects', 'high', t('opt.effects.high')) + chip(s, 'effects', 'low', t('opt.effects.low')), t('opt.effects.note'))
      + row(t('opt.motion'), chip(s, 'reduceMotion', false, t('common.on')) + chip(s, 'reduceMotion', true, t('opt.motion.off')), t('opt.motion.note'))
      + row(t('opt.arena'), ['bright', 'mid', 'dark', 'off'].map(v => chip(s, 'arenaDim', v, t(`opt.arena.${v}`))).join(''), t('opt.arena.note'))
      + onoff(s, 'ghost', t('opt.ghost'), t('opt.ghost.note'))
      + onoff(s, 'marks', t('opt.marks'), t('opt.marks.note'))
      + onoff(s, 'gapLight', t('opt.gapLight'), t('opt.gapLight.note'))
      + row(t('opt.quality'), ['auto', 'high', 'low'].map(v => chip(s, 'quality', v, t(`opt.quality.${v}`))).join(''), t('opt.quality.note'));
  } else if (tab === 'play') {
    body = row(t('opt.keymap'), `<button class="chip" type="button" data-open="controls">${esc(t('common.controls'))}</button><button class="chip" type="button" data-open="trial">${esc(t('opt.trial'))}</button>`, t('opt.keymap.note'))
      + (mobile ? row(t('ctrl.touch'), chip(s, 'touch', 'gesture', t('ctrl.touch.gesture')) + chip(s, 'touch', 'buttons', t('ctrl.touch.buttons')))
        + row(t('opt.flick'), ['soft', 'mid', 'hard'].map(v => chip(s, 'flick', v, t(`opt.flick.${v}`))).join(''), t('opt.flick.note'))
        + row(t('opt.padSize'), ['s', 'm', 'l'].map(v => chip(s, 'padSize', v, t(`opt.padSize.${v}`))).join(''))
        + onoff(s, 'leftHand', t('opt.leftHand'), t('opt.leftHand.note'))
        + onoff(s, 'vibrate', t('ctrl.vibrate'))
        : onoff(s, 'mouseDrop', t('opt.mouseDrop'), t('opt.mouseDrop.note')));
  } else if (tab === 'easy') {
    body = row(t('opt.textSpeed'), ['slow', 'normal', 'fast', 'instant'].map(v => chip(s, 'textSpeed', v, t(`opt.textSpeed.${v}`))).join(''))
      + onoff(s, 'autoTalk', t('opt.autoTalk'))
      + onoff(s, 'storyHelp', t('opt.storyHelp'), t('opt.storyHelp.note'))
      + row(t('opt.gameSpeed'), [0.8, 1].map(v => `<button class="chip${s.gameSpeed === v ? ' sel' : ''}" type="button" data-optn="gameSpeed:${v}">${esc(t(`opt.gameSpeed.${v === 1 ? 'normal' : 'slow'}`))}</button>`).join(''), t('opt.gameSpeed.note'));
  } else {
    const langs = LANGS.map(l => `<button class="chip${getLang() === l ? ' sel' : ''}" type="button" data-lang="${l}" lang="${l}">${LANG_NAMES[l]}</button>`).join('');
    body = row(t('opt.lang'), langs)
      + row(t('opt.resetStory'), `<button class="chip danger" type="button" data-reset="story">${esc(t('opt.resetStory.go'))}</button>`, t('opt.resetStory.note'))
      + row(t('opt.resetRecords'), `<button class="chip danger" type="button" data-reset="records">${esc(t('opt.resetRecords.go'))}</button>`)
      + `<div class="credits">${t('opt.credits')}</div>`;
  }
  el.innerHTML = `<nav class="otabs">${tabs}</nav><div class="obody" data-tab="${tab}">${body}</div>`;
}

// ---- 稽古場 ----
// info: { kind, speed: 'slow'|'normal', list: [{id, title, vars}], tiers: [1..4], stars: {id: 1..3}, open: i => bool }
export function renderDojo(el, info) {
  const tab = k => `<button class="chip${info.kind === k ? ' sel' : ''}" type="button" data-dojokind="${k}">${esc(t(`faction.${k}`))}</button>`;
  const sp = k => `<button class="chip${info.speed === k ? ' sel' : ''}" type="button" data-dojospeed="${k}">${esc(t(`dojo.${k}`))}</button>`;
  const groups = {};
  info.list.forEach((d, i) => { (groups[info.tiers[i]] = groups[info.tiers[i]] || []).push([d, i]); });
  const tiers = Object.entries(groups).map(([tier, items]) => `<div class="dojotier"><h3>${esc(t(`dojo.tier.${tier}`))}</h3><div class="dojogrid">${items.map(([d, i]) => {
    const open = info.open(i), n = info.stars[d.id] || 0;
    return `<button class="dtrial" type="button" ${open ? `data-dojo="${i}"` : `disabled title="${esc(t('dojo.locked'))}"`}><em>${i + 1}</em><b>${open ? esc(t(d.title, d.vars)) : '？？？'}</b><span class="st">${'★'.repeat(n)}${'☆'.repeat(3 - n)}</span></button>`;
  }).join('')}</div></div>`).join('');
  el.innerHTML = `<div class="dojobar"><div class="dojotabs">${tab('tsunagu')}${tab('naraberu')}</div><div class="dojospeed">${sp('slow')}${sp('normal')}</div></div><div class="dojolist">${tiers}</div>`;
}
