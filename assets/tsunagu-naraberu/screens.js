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

// ---- 地図 ----
// info: { route, routes: { hinata: {cleared:Set, skipped:Set, current, done}, ... }, stages: {hinata:[{id,title}], rin:[...]}, steps: {hinata, rin}, bonus, endings }
export function renderMap(el, info) {
  const r = info.route, rp = info.routes[r], list = info.stages[r];
  const tabs = ['hinata', 'rin'].map(id => `<button class="maptab ${id === r ? 'sel' : ''}" type="button" data-maproute="${id}" style="--cc:${CHAR[id].color.main}"><img src="${img(id, 'select')}" alt=""><span>${esc(CHAR[id].name)}</span><small>${esc(t(`map.town.${id}`))}</small></button>`).join('');
  const rungs = list.map((st, i) => {
    const done = rp.cleared.has(st.id) || rp.skipped.has(st.id), cur = rp.current === st.id && !rp.done, open = done || cur;
    const ch = Math.floor(i / 4) + 1;
    return `<button class="rung2 ${done ? 'done' : ''} ${cur ? 'cur' : ''}" type="button" ${open ? `data-mapstage="${st.id}"` : 'disabled'} data-ch="${ch}">
      <em>${i + 1}</em><b>${open ? esc(t(st.title)) : '？？？'}</b>${cur ? `<i>${esc(t('map.now'))}</i>` : done && rp.skipped.has(st.id) && !rp.cleared.has(st.id) ? `<i class="sk">${esc(t('map.skipped'))}</i>` : ''}</button>`;
  }).reverse();
  // 章の見出しは、その章の 4 話の上に
  const withHeads = [];
  rungs.forEach((h, k) => { const i = list.length - 1 - k; if (i % 4 === 3) withHeads.push(`<div class="chhead"><small>${esc(t(`chapter.${Math.floor(i / 4) + 1}.no`))}</small>${esc(t(`chapter.${Math.floor(i / 4) + 1}`))}</div>`); withHeads.push(h); });
  const n = info.steps[r];
  el.innerHTML = `
    <div class="maptabs">${tabs}</div>
    <div class="mapsteps"><span>${n >= 99 ? esc(t('story.stepsOpen')) : esc(t('story.steps', { n }))}</span></div>
    <div class="ladder" style="--cc:${CHAR[r].color.main}">${withHeads.join('')}</div>
    <div class="mapextra">${info.endings ? `<button class="btn2" type="button" data-mapend="${r}">${esc(t('map.ending'))}</button>` : ''}${info.bonus ? `<button class="btn2" type="button" data-mapbonus>${esc(t('map.bonus'))}</button>` : ''}</div>`;
}

// ---- 設定 ----
export const OPT_TABS = ['sound', 'view', 'play', 'easy', 'data'];
const chip = (s, key, val, text) => `<button class="chip${s[key] === val ? ' sel' : ''}" type="button" data-opt="${key}:${val}">${esc(text)}</button>`;
const row = (label, body, note) => `<div class="orow"><label>${esc(label)}</label><div class="oval">${body}</div>${note ? `<p class="onote">${esc(note)}</p>` : ''}</div>`;
const slider = (s, key, label, test) => row(label, `<input type="range" min="0" max="100" step="5" value="${s.volume[key]}" data-vol="${key}"><b>${s.volume[key]}</b>${test ? `<button class="chip s" type="button" data-test="${key}">${esc(t('opt.test'))}</button>` : ''}`);
const onoff = (s, key, label, note) => row(label, chip(s, key, true, t('common.on')) + chip(s, key, false, t('common.off')), note);

export function renderOptions(el, s, tab = 'sound', { mobile = false } = {}) {
  const tabs = OPT_TABS.map(k => `<button class="otab${k === tab ? ' sel' : ''}" type="button" data-otab="${k}">${ICONS[`opt_${k}`] || ''}<span>${esc(t(`opt.tab.${k}`))}</span></button>`).join('');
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
      + onoff(s, 'demoFirst', t('opt.demoFirst'), t('opt.demoFirst.note'))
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
