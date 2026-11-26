// 物語の会話の画面。進みは scene.js、ここは描く・待つ・押したら進む。
// 背景（ゆっくり動く）・降るもの（色の雨・色の潮・灰・光）・立ち絵 3 席（上の席はさかさ）・章の札・はかり塔・小道具・文字送り・ログ・自動送り。
// クリック・タップ・Enter・Space で「出しかけの文を全部出す → 次へ」。演出の途中で押すと、その演出を切り上げる。「とばす」でその場面を終える。
import { t, getLang } from './i18n.js';
import { CHAR, spritePath } from './characters.js';
import { createScenePlayer } from './scene.js';

const BASE = new URL('./', import.meta.url).href;
const sprite = (id, expr) => BASE + spritePath(id, expr);
export const bgUrl = id => `${BASE}bg/${id}.webp`;

// 「とばす」は、場面が出た直後（0.3 秒）は効かない（2 度押しで、次の場面＝一度きりの結末まで消さないように）
export const skipAllowed = (startAt, now) => now - startAt > 300;

// 文字送りの速さ（1 秒あたりの字数。0 は一度に全部）。英語は字が細かいので倍
export const TEXT_SPEED = { slow: 22, normal: 40, fast: 80, instant: 0 };
export function typedCount(len, sec, speed, lang = 'ja') {
  const cps = TEXT_SPEED[speed] ?? TEXT_SPEED.normal;
  if (cps === 0) return len;
  return Math.min(len, Math.floor(sec * cps * (lang === 'en' ? 2 : 1)));
}
// 自動送り: 文が出終わってから次へ進むまでの秒
export const autoWait = (len, lang = 'ja') => Math.max(1.1, len * (lang === 'en' ? 0.04 : 0.085));

// 演出の長さ（ミリ秒）。ひかえめ（calm）のときは揺れ・光を出さず、短くする
const DUR = { chapter: 1900, flash: 320, shake: 380, steps: 2100, flip: 1300, bg: 700, sepia: 400, dark: 350 };
const PROP_DUR = { plane: 1500, 'blink-coral': 1700, 'blink-teal': 1700, 'blink-lav': 1700, ledger: 700, letter: 700, halves: 1600, marks: 900, memory: 700, title: 1400 };
// 出したまま残す小道具（次の背景・次の小道具・場面の終わりまで）
const STAY = new Set(['ledger', 'letter', 'halves', 'marks', 'memory', 'title']);

export function effectMs(ef, { calm = false } = {}) {
  let ms = 0;
  if (ef.type === 'wait') ms = ef.ms;
  else if (ef.type === 'prop') ms = PROP_DUR[ef.name] || 0;
  else if (ef.type === 'bg') ms = ef.cut ? 0 : DUR.bg;
  else if (ef.type === 'steps') ms = ef.from === ef.to ? 1300 : DUR.steps;
  else ms = DUR[ef.type] || 0;
  if (calm && (ef.type === 'shake' || ef.type === 'flash')) return 0;
  return calm ? Math.round(ms * 0.6) : ms;
}

// ---- 降るもの ----
const DOTS = ['#ff5d6c', '#46d483', '#4c9dff', '#ffcf3f', '#b57bff'];
const KIND = {
  color: { per: 16, dir: 1, sp: [0.10, 0.22], size: [5, 11] },
  tide: { per: 14, dir: -1, sp: [0.07, 0.16], size: [9, 18] },
  gray: { per: 22, dir: 1, sp: [0.22, 0.5], size: [7, 17] },
  light: { per: 16, dir: -1, sp: [0.03, 0.08], size: [2, 5] },
};
export function createRain(canvas, { calm = () => false } = {}) {
  let kind = 'none', n = 0, list = [], raf = 0, last = 0;
  const ctx = canvas.getContext('2d');
  const rnd = (a, b) => a + Math.random() * (b - a);
  function spawn(k, anywhere) {
    const c = KIND[k];
    return { x: Math.random(), y: anywhere ? Math.random() : c.dir > 0 ? -0.06 : 1.06, v: rnd(...c.sp) * c.dir, r: rnd(...c.size), col: DOTS[Math.floor(Math.random() * 5)], sq: k === 'tide' || (k === 'gray' && Math.random() < 0.4), w: Math.random() * 6.28, a: rnd(0.45, 0.95) };
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const W = canvas.clientWidth, H = canvas.clientHeight, q = Math.min(1.5, devicePixelRatio || 1);
    if (!W || !H) return;
    if (canvas.width !== Math.round(W * q) || canvas.height !== Math.round(H * q)) { canvas.width = Math.round(W * q); canvas.height = Math.round(H * q); }
    ctx.setTransform(q, 0, 0, q, 0, 0); ctx.clearRect(0, 0, W, H);
    const k = Math.min(1.25, Math.max(0.7, H / 720));
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      p.y += p.v * dt; p.w += dt * 1.6;
      if (p.y > 1.08 || p.y < -0.08) { list[i] = spawn(kind, false); continue; }
      const x = (p.x + Math.sin(p.w) * 0.008) * W, y = p.y * H, r = p.r * k;
      ctx.globalAlpha = p.a;
      if (kind === 'light') {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2); g.addColorStop(0, 'rgba(255,246,214,.95)'); g.addColorStop(1, 'rgba(255,246,214,0)');
        ctx.fillStyle = g; ctx.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4); continue;
      }
      ctx.fillStyle = kind === 'gray' ? (p.sq ? '#8b8fa3' : '#a6aabb') : p.col;
      if (p.sq) { ctx.beginPath(); const s = r * 1.7; ctx.roundRect ? ctx.roundRect(x - s / 2, y - s / 2, s, s, s * 0.22) : ctx.rect(x - s / 2, y - s / 2, s, s); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.28); ctx.fill(); }
      ctx.globalAlpha = p.a * 0.5; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.28, 0, 6.28); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  return {
    set(k, amount = 1) {
      if (k === kind && amount === n) return;
      kind = k; n = amount;
      const count = k === 'none' ? 0 : Math.round(KIND[k].per * amount * (calm() ? 0.4 : 1));
      list = Array.from({ length: count }, () => spawn(k, true));
      if (count && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
      if (!count) { cancelAnimationFrame(raf); raf = 0; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); }
    },
    stop() { this.set('none', 0); },
  };
}

// ---- 章の札・はかり塔・小道具の中身（HTML） ----
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function towerHtml(n) {
  const rungs = Array.from({ length: 12 }, (_, i) => `<i class="rung${i < n ? ' on' : ''}" data-i="${i + 1}"></i>`).reverse().join('');
  return `<div class="twsky"></div><div class="twstack">${rungs}</div><div class="twnum"></div>`;
}
const MARK = '<svg viewBox="0 0 40 60" class="mark" aria-hidden="true"><rect x="9" y="3" width="22" height="32" rx="6" fill="#b79be0" stroke="#4b3b6b" stroke-width="2"/><path d="M20 10l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" fill="#fff"/><circle cx="20" cy="48" r="9" fill="#ff8a7a" stroke="#8d2f3a" stroke-width="2"/></svg>';
function propHtml(name) {
  const dots = Array.from({ length: 8 }, (_, i) => `<p><em>${i * 7 + 3}</em><b>•••</b><b>•••</b><b>•••</b></p>`).join('');
  switch (name) {
    case 'plane': return '<svg class="pp-plane" viewBox="0 0 120 80" aria-hidden="true"><path d="M4 40L116 4 78 76 52 50z" fill="#fff"/><path d="M116 4L52 50l2 24 14-16" fill="#cfd6ea"/><path d="M4 40l48 10L116 4z" fill="#eef1fb"/></svg>';
    case 'blink-coral': case 'blink-teal': case 'blink-lav': return `<i class="pp-blink ${name.slice(6)}"></i>`;
    case 'ledger': return `<div class="pp-paper ledger">${dots}<p class="last"><em>59</em><b>•••</b></p></div>`;
    case 'letter': return '<div class="pp-paper letter"><span></span><span></span><span></span><span class="s"></span><u></u></div>';
    case 'halves': return `<div class="pp-halves"><div class="h l">${t('prop.halfL')}</div><div class="h r">${t('prop.halfR')}</div>${MARK}</div>`;
    case 'marks': return `<div class="pp-marks"><img class="up" src="${sprite('akariY', 'lose')}" alt=""><div class="plank"><span>${esc(t('prop.markTop'))}</span><span class="under">${esc(t('prop.markUnder'))}</span></div><img class="down" src="${sprite('shizukuY', 'lose')}" alt=""></div>`;
    case 'memory': return `<div class="pp-memory"><img src="${sprite('akariY', 'happy')}" alt=""><img src="${sprite('shizukuY', 'happy')}" alt=""></div>`;
    case 'title': return `<div class="pp-title"><img src="${BASE}brand/${getLang() === 'ja' ? 'logo' : 'logo_en'}.webp" alt=""></div>`;
    default: return '';
  }
}

// この場面で使う絵を先に読む（背景・立ち絵）
export function preloadScene(entries) {
  const done = new Set();
  const load = src => { if (done.has(src)) return; done.add(src); const im = new Image(); im.src = src; };
  for (const e of entries || []) {
    if (e.cue === 'bg') load(bgUrl(e.a[0]));
    else if (e.cue === 'prop' && (e.a[0] === 'marks' || e.a[0] === 'memory')) for (const w of ['akariY', 'shizukuY']) for (const x of ['happy', 'lose']) load(sprite(w, x));
    else if (e.who && e.who !== '-') load(sprite(e.who, e.expr));
  }
}

// ---- 画面 ----
// root: #story。entries: 台本の並び。hero: 左に立つ主人公
// opts: bg（前の場面の背景）・title（話の題。出すなら {chapter, n, text}）・onLine・bind({next, skip, close})・onKey・speed・auto・calm・sfx(name)・log（[{name, text}] をためる入れ物）
// 返り値: 'done'（最後まで読んだ）か 'skipped'（とばした）
export function playScene(root, entries, { hero, bg = null, title = null, onLine, bind, onKey: onKeyUsed, speed = 'normal', auto = null, calm = false, sfx = () => {}, log = [] } = {}) {
  return new Promise(resolve => {
    const $ = sel => root.querySelector(sel);
    const player = createScenePlayer(entries, { hero, bg });
    const el = { world: $('.stworld'), a: $('.stbg.a'), b: $('.stbg.b'), top: $('.stp.top'), left: $('.stp.l'), right: $('.stp.r'), prop: $('.stprop'), tower: $('.sttower'), card: $('.stcard'), flash: $('.stflash'), box: $('.stbox'), name: $('.stname'), text: $('.sttext'), tri: $('.stnext'), skip: $('.stskip'), autoBtn: $('.stauto'), logBtn: $('.stlogbtn'), logPanel: $('.stlog') };
    const rain = root.__rain || (root.__rain = createRain($('.stfx'), { calm: () => root.__calm === true }));
    root.__calm = calm;
    const startAt = performance.now();
    let ended = false, typing = null, shownAt = 0, hurry = null, busy = false, autoTimer = 0, autoOn = auto ? auto.on : false;
    preloadScene(entries);

    function finish(how) {
      if (ended) return;
      ended = true;
      clearTimeout(autoTimer); stopTyping(true);
      if (hurry) hurry();
      root.removeEventListener('click', onClick); removeEventListener('keydown', onKey, true);
      el.skip.onclick = null; el.autoBtn.onclick = null; el.logBtn.onclick = null; el.logPanel.onclick = null;
      el.logPanel.hidden = true; el.prop.innerHTML = ''; el.prop.hidden = true; el.tower.hidden = true; el.card.hidden = true; el.box.classList.remove('idle');
      el.world.classList.remove('flip', 'sepia', 'dark', 'shake'); el.top.hidden = true;
      rain.stop();
      if (bind) bind(null);
      resolve(how);
    }
    const sleep = ms => new Promise(res => { const id = setTimeout(done, ms); function done() { clearTimeout(id); hurry = null; res(); } hurry = done; });

    // --- 絵 ---
    function setBg(id, cut) {
      if (!id || root.dataset.bg === id) return;
      root.dataset.bg = id;
      const front = el.a.classList.contains('on') ? el.a : el.b, back = front === el.a ? el.b : el.a;
      back.style.backgroundImage = `url("${bgUrl(id)}")`;
      back.classList.toggle('cut', !!cut); front.classList.toggle('cut', !!cut);
      back.classList.remove('pan'); void back.offsetWidth; if (!calm) back.classList.add('pan');
      back.classList.add('on'); front.classList.remove('on');
    }
    function setSprite(img, slot, seat) {
      if (!slot) { img.hidden = true; img.dataset.id = ''; return; }
      const src = sprite(slot.who, slot.expr), swap = img.dataset.id !== slot.who;
      img.hidden = false;
      if (swap) { img.style.visibility = 'hidden'; img.onload = img.onerror = () => { img.style.visibility = ''; }; img.classList.remove('enter'); void img.offsetWidth; if (!calm) img.classList.add('enter'); }
      if (img.src !== src) img.src = src;
      if (img.complete && img.naturalWidth) img.style.visibility = '';
      img.dataset.id = slot.who;
      const c = CHAR[slot.who];
      img.style.setProperty('--cc', c ? c.color.main : '#fff');
      img.classList.toggle('dim', player.state.speaker !== seat);
      img.classList.toggle('shade', !!slot.shade);
      img.classList.toggle('back', !!slot.back);
      img.classList.toggle('ghost', slot.who === 'nanashi');
    }
    function drawSeats() {
      const s = player.state.slots;
      setSprite(el.left, s.left, 'left'); setSprite(el.right, s.right, 'right'); setSprite(el.top, s.top, 'top');
      root.classList.toggle('hastop', !!s.top);
    }

    // --- 演出 ---
    async function play(ef) {
      const ms = effectMs(ef, { calm });
      switch (ef.type) {
        case 'bg': clearProp(); setBg(ef.id, ef.cut); if (ms) await sleep(ms); break;
        case 'fx': rain.set(ef.kind, ef.n); break;
        case 'chapter': await showCard({ chapter: ef.n }); break;
        case 'flash': if (ms) { el.flash.className = `stflash ${ef.color}`; void el.flash.offsetWidth; el.flash.classList.add('on'); await sleep(ms); } break;
        case 'shake': if (ms) { el.world.classList.remove('shake'); void el.world.offsetWidth; el.world.classList.add('shake'); sfx('garbage'); await sleep(ms); } break;
        case 'flip': el.world.classList.toggle('flip', ef.on); if (ms) { sfx('attack'); await sleep(ms); } break;
        case 'sepia': case 'dark': el.world.classList.toggle(ef.type, ef.on); if (ef.type === 'sepia') { if (ef.on) showProp('memory'); else clearProp(); } if (ms) await sleep(ms); break;
        case 'wait': await sleep(ms); break;
        case 'se': sfx(ef.name); break;
        case 'steps': await showTower(ef.from, ef.to, ms); break;
        case 'prop': showProp(ef.name); if (ms) await sleep(ms); if (!STAY.has(ef.name)) clearProp(); break;
        default: break;
      }
    }
    function showProp(name) {
      el.prop.hidden = false; el.prop.innerHTML = propHtml(name); el.prop.dataset.name = name;
      if (name.startsWith('blink')) sfx('glint'); else if (name === 'plane') sfx('swap'); else if (name === 'halves') sfx('break'); else sfx('reveal');
    }
    function clearProp() { el.prop.innerHTML = ''; el.prop.hidden = true; el.prop.dataset.name = ''; }
    async function showCard({ chapter, n, text }) {
      el.card.hidden = false;
      el.card.innerHTML = chapter ? `<small>${esc(t(`chapter.${chapter}.no`))}</small><b>${esc(t(`chapter.${chapter}`))}</b>` : `<small>${esc(t('story.no', { n }))}</small><b>${esc(text)}</b>`;
      el.card.className = 'stcard'; void el.card.offsetWidth; el.card.classList.add(chapter ? 'chap' : 'ep', 'on');
      if (chapter) sfx('sparkle');
      await sleep(chapter ? effectMs({ type: 'chapter' }, { calm }) : calm ? 800 : 1250);
      el.card.hidden = true; el.card.classList.remove('on');
    }
    async function showTower(from, to, ms) {
      el.tower.hidden = false; el.tower.innerHTML = towerHtml(Math.min(12, from));
      el.tower.classList.toggle('open', to === 99); el.tower.classList.remove('fall');
      const num = el.tower.querySelector('.twnum');
      num.textContent = t('story.steps', { n: Math.min(12, from) });
      await sleep(ms * 0.38);
      if (ended) return;
      if (to === 99) { el.tower.classList.add('rise'); for (const r of el.tower.querySelectorAll('.rung')) r.classList.add('on'); num.textContent = t('story.stepsOpen'); sfx('sparkle'); }
      else if (to < from) {
        for (const r of el.tower.querySelectorAll('.rung')) if (+r.dataset.i > to && +r.dataset.i <= from) { r.classList.remove('on'); r.classList.add('drop'); }
        el.tower.classList.add('fall'); num.textContent = t('story.steps', { n: to }); sfx('break');
      }
      await sleep(ms * 0.62);
      el.tower.hidden = true; el.tower.classList.remove('rise', 'open', 'fall');
    }

    // --- 文 ---
    function stopTyping(full) {
      if (!typing) return;
      cancelAnimationFrame(typing.raf);
      if (full) el.text.textContent = typing.text;
      typing = null;
      el.tri.classList.add('on');
    }
    function type(text) {
      const lang = getLang(), chars = [...text];
      typing = { text, raf: 0 };
      el.tri.classList.remove('on');
      const t0 = performance.now();
      // 高さが変わらないように、まだの字は透明で置いておく
      const step = now => {
        if (!typing) return;
        const k = typedCount(chars.length, (now - t0) / 1000, speed, lang);
        el.text.innerHTML = `${esc(chars.slice(0, k).join(''))}<span class="rest">${esc(chars.slice(k).join(''))}</span>`;
        if (k >= chars.length) { stopTyping(true); scheduleAuto(chars.length); return; }
        typing.raf = requestAnimationFrame(step);
      };
      step(t0);
    }
    function scheduleAuto(len) {
      clearTimeout(autoTimer);
      if (autoOn && !ended) autoTimer = setTimeout(() => { if (autoOn && !ended && !busy) step(); }, autoWait(len, getLang()) * 1000);
    }
    function showLine(line) {
      const narr = line.who === '-', c = CHAR[line.who];
      el.box.classList.toggle('narr', narr);
      el.box.classList.remove('idle');
      el.name.hidden = narr;
      const shade = player.state.speaker && player.state.slots[player.state.speaker].shade;
      const name = narr ? '' : shade ? t('story.shadow') : c ? c.name : '';
      el.name.textContent = name;
      el.name.style.setProperty('--cc', c && !shade ? c.color.main : '#a9aec2');
      el.name.classList.toggle('r', player.state.speaker === 'right');
      el.name.classList.toggle('m', player.state.speaker === 'top');
      const text = t(line.key);
      log.push({ name, text });
      if (log.length > 120) log.shift();
      shownAt = performance.now();
      type(text);
      if (onLine) onLine(line);
    }

    async function step() {
      if (ended || busy) return;
      busy = true;
      clearTimeout(autoTimer);
      const r = player.next();
      if (!r) { busy = false; finish('done'); return; }
      if (r.effects.length) el.box.classList.add('idle');
      for (const ef of r.effects) { await play(ef); if (ended) return; }
      drawSeats();
      busy = false;
      if (!r.line) { finish('done'); return; }
      showLine(r.line);
    }
    // 押した: 演出の途中なら切り上げる、出しかけの文なら全部出す、どちらでもなければ次へ（出た直後 0.12 秒の連打では読み飛ばさない）
    function next() {
      if (ended || !el.logPanel.hidden) return;
      if (busy) { if (hurry) hurry(); return; }
      if (typing) { const n = [...typing.text].length; stopTyping(true); scheduleAuto(n); return; }
      if (performance.now() - shownAt >= 120) step();
    }
    function userSkip() { if (!skipAllowed(startAt, performance.now())) return; player.skip(); if (player.state.bg) setBg(player.state.bg, true); finish('skipped'); }
    const onClick = e => { if (e.target.closest('.sttools') || e.target.closest('.stlog')) return; next(); };
    const onKey = e => {
      if (e.repeat) return;
      if (['Enter', 'Space', 'NumpadEnter'].includes(e.code)) {
        if (e.target && e.target.closest && (e.target.closest('.sttools') || e.target.closest('.stlog'))) return;
        e.preventDefault(); e.stopImmediatePropagation();
        if (onKeyUsed) onKeyUsed();
        next();
      }
    };
    el.skip.onclick = e => { e.stopPropagation(); userSkip(); };
    const showAuto = () => { el.autoBtn.classList.toggle('on', autoOn); el.autoBtn.setAttribute('aria-pressed', String(autoOn)); };
    el.autoBtn.onclick = e => { e.stopPropagation(); autoOn = !autoOn; if (auto && auto.set) auto.set(autoOn); showAuto(); if (autoOn && !typing && !busy) scheduleAuto(8); };
    el.logBtn.onclick = e => {
      e.stopPropagation();
      el.logPanel.innerHTML = `<div class="loglist">${log.map(x => `<p>${x.name ? `<b>${esc(x.name)}</b>` : ''}<span>${esc(x.text)}</span></p>`).join('')}</div><button class="btn2" type="button">${esc(t('common.back'))}</button>`;
      el.logPanel.hidden = false; clearTimeout(autoTimer);
      const li = el.logPanel.querySelector('.loglist'); li.scrollTop = li.scrollHeight;
    };
    el.logPanel.onclick = e => { if (e.target.closest('button') || e.target === el.logPanel) { e.stopPropagation(); el.logPanel.hidden = true; } };
    showAuto();
    root.addEventListener('click', onClick);
    addEventListener('keydown', onKey, true);
    el.text.textContent = ''; el.name.hidden = true; el.box.classList.add('idle'); el.tri.classList.remove('on');
    for (const im of [el.left, el.right, el.top]) { im.hidden = true; im.dataset.id = ''; }
    clearProp(); el.tower.hidden = true; el.card.hidden = true;
    if (bg) setBg(bg, true);
    if (bind) bind({ next, skip: userSkip, close: () => { player.skip(); finish('skipped'); } });   // close: 画面を離れるとき（待たずに終える）
    if (player.done) { finish('done'); return; }
    (async () => { if (title) { busy = true; await showCard(title); busy = false; if (ended) return; } step(); })();
  });
}
