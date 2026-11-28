// 物語の会話の画面。進みは scene.js、ここは描く・待つ・押したら進む。
// 背景（ゆっくり動く）・降るもの（色の雨・色の潮・灰・光）・立ち絵 3 席（上の席はさかさ）・章の札・はかり塔・小道具・文字送り・ログ・自動送り。
// クリック・タップ・Enter・Space で「出しかけの文を全部出す → 次へ」。演出の途中で押すと、その演出を切り上げる。「とばす」でその場面を終える。
import { t, getLang } from './i18n.js';
import { CHAR, spritePath } from './characters.js';
import { createScenePlayer } from './scene.js';

const BASE = new URL('./', import.meta.url).href;
const sprite = (id, expr) => BASE + spritePath(id, expr);
export const bgUrl = id => `${BASE}bg/${id}.webp`;
export const cgUrl = id => `${BASE}cg/${id}.webp`;

// ---- 立ち絵の動き・目パチ・口パク（2026-11-28 依頼主「会話の立ち絵に動き・まばたき・口パクをつける」）----
// 表情が変わった時の動き: 跳ねる＝驚き・喜び、一歩前＝強気、沈む＝落ちこみ（背を向ける・振りむくは台本の !back・!turn）
const MOTION = { surprise: 'hop', happy: 'hop', win: 'hop', serious: 'step', attack: 'step', sad: 'sink', lose: 'sink', worry: 'sink', ouch: 'sink' };
export const motionOf = expr => MOTION[expr] || null;
// 口パクの長さ（台詞の字数で。文字送りの速さに関係なく、読み上げたぶんだけ動く）・まばたきの間と長さ
export const talkMs = (len, lang = 'ja') => Math.round(Math.min(2600, Math.max(400, len * (lang === 'en' ? 28 : 70))));
export const blinkGapMs = r => Math.floor(4000 + r * 2000);
export const BLINK_MS = 90;
const FLAP_MS = 120;

// 目を閉じた絵・口の開いた絵は、差分の切り抜き（chara/<絵>/<表情>.e.webp・.m.webp と chara/patches.json の矩形）を
// 元の絵に重ねて、その場で 1 枚にする（全部の絵を持つと zip が重い）。差分の無い絵・読めないときは、動かさないだけ
let patches = null;
const loadPatches = () => patches || (patches = fetch(`${BASE}chara/patches.json`).then(r => (r.ok ? r.json() : {})).catch(() => ({})));
const READY = new Map(), MAKING = new Map(), MAX_FRAMES = 30;
const loadImg = src => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
function framesOf(who, expr) {
  const k = `${who}/${expr}`;
  if (READY.has(k)) { const v = READY.get(k); READY.delete(k); READY.set(k, v); return v; }   // 使った順に並べ直す（古いものから捨てる）
  if (!MAKING.has(k) && typeof document !== 'undefined') MAKING.set(k, makeFrames(who, expr).then(v => { READY.set(k, v); trimFrames(); }).catch(() => READY.set(k, null)));
  return null;
}
function trimFrames() {
  while (READY.size > MAX_FRAMES) {
    const [k, v] = READY.entries().next().value;
    READY.delete(k); MAKING.delete(k);
    if (v) for (const u of [v.e, v.m]) if (u) URL.revokeObjectURL(u);
  }
}
async function makeFrames(who, expr) {
  const path = spritePath(who, expr), m = path.match(/chara\/([^/]+)\/([^/.]+)\.webp$/);
  const ent = m && (await loadPatches())[m[1]]?.[m[2]];
  if (!ent || !(ent.e || ent.m)) return null;
  const base = await loadImg(BASE + path), out = { base: BASE + path };
  for (const kk of ['e', 'm']) {
    if (!ent[kk]) continue;
    const patch = await loadImg(`${BASE}chara/${m[1]}/${m[2]}.${kk}.webp`), [x, y, w, h] = ent[kk];
    const c = document.createElement('canvas'); c.width = base.naturalWidth; c.height = base.naturalHeight;
    const g = c.getContext('2d'); g.drawImage(base, 0, 0); g.drawImage(patch, x, y, w, h);   // 差し替えの絵は周りが透けている。消さずに上に重ねるだけ
    const blob = await new Promise(res => c.toBlob(res, 'image/png'));
    if (!blob) continue;
    out[kk] = URL.createObjectURL(blob);
    await loadImg(out[kk]);   // 先に読んでおく（入れ替えた瞬間に消えないように）
  }
  return out;
}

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
const DUR = { chapter: 1900, flash: 320, shake: 380, steps: 2100, flip: 1300, bg: 700, sepia: 400, dark: 350, cg: 650, omen: 1300 };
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

// 仕掛けの前ぶれ（!omen）の絵。盤の上に文字を出さないのと同じで、ここも文字なし
const OMEN_COLORS = ['#ff5d6c', '#46d483', '#4c9dff', '#ffcf3f', '#b57bff'];
function omenHtml(key) {
  switch (key) {
    case 'low': return '<i class="om-sky"></i>';
    case 'fill': return Array.from({ length: 30 }, (_, i) => { const row = Math.floor(i / 12), x = (i % 12) * 8.6 + (row % 2) * 4.3 - 2 + ((i * 37) % 7) * 0.4; return `<i class="om-blk" style="left:${x.toFixed(1)}%;bottom:${(row * 6.2 + ((i * 13) % 5) * 0.5).toFixed(1)}vmin;--c:${OMEN_COLORS[(i * 3 + row) % 5]};animation-delay:${(((i * 7) % 30) * 0.035).toFixed(2)}s"></i>`; }).join('');
    case 'shield': return '<svg class="om-shield" viewBox="0 0 100 120" aria-hidden="true"><path d="M50 6l38 14v34c0 28-17 50-38 60C29 104 12 82 12 54V20z" fill="rgba(110,205,255,.5)" stroke="#effaff" stroke-width="6"/><path d="M50 22l24 9v23c0 18-10 32-24 39" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/></svg>';
    case 'slow': return '<svg class="om-clock" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="rgba(14,10,34,.78)" stroke="#ffd98a" stroke-width="5"/>' + Array.from({ length: 12 }, (_, i) => `<rect x="48.5" y="9" width="3" height="${i % 3 ? 5 : 9}" fill="#e8d9a8" transform="rotate(${i * 30} 50 50)"/>`).join('') + '<rect class="om-hand" x="48" y="14" width="4" height="38" rx="2" fill="#fff3c4"/><circle cx="50" cy="50" r="4" fill="#fff3c4"/></svg>';
    case 'coop': return '<svg class="om-bell" viewBox="0 0 100 110" aria-hidden="true"><path d="M50 12c-18 0-28 14-28 34v20l-8 14h72l-8-14V46c0-20-10-34-28-34z" fill="#ffd35a" stroke="#8a5a12" stroke-width="4"/><circle cx="50" cy="90" r="8" fill="#ffd35a" stroke="#8a5a12" stroke-width="4"/><circle class="om-ring" cx="50" cy="52" r="46" fill="none" stroke="#fff3c4" stroke-width="3"/></svg>';
    default: return '';
  }
}

// この場面で使う絵を先に読む（背景・立ち絵・一枚絵）
export function preloadScene(entries) {
  const done = new Set();
  const load = src => { if (done.has(src)) return; done.add(src); const im = new Image(); im.src = src; };
  for (const e of entries || []) {
    if (e.cue === 'bg') load(bgUrl(e.a[0]));
    else if (e.cue === 'cg' && e.a[0] && e.a[0] !== 'off') load(cgUrl(e.a[0]));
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
    const el = { world: $('.stworld'), a: $('.stbg.a'), b: $('.stbg.b'), top: $('.stp.top'), left: $('.stp.l'), right: $('.stp.r'), prop: $('.stprop'), cg: $('.stcg'), omen: $('.stomen'), tower: $('.sttower'), card: $('.stcard'), flash: $('.stflash'), box: $('.stbox'), name: $('.stname'), text: $('.sttext'), tri: $('.stnext'), skip: $('.stskip'), autoBtn: $('.stauto'), logBtn: $('.stlogbtn'), logPanel: $('.stlog') };
    const rain = root.__rain || (root.__rain = createRain($('.stfx'), { calm: () => root.__calm === true }));
    root.__calm = calm;
    const startAt = performance.now();
    let ended = false, typing = null, shownAt = 0, hurry = null, busy = false, autoTimer = 0, autoOn = auto ? auto.on : false;
    let animRaf = 0, talkSeat = null, talkStart = 0, talkUntil = 0;
    const blink = {};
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
      cancelAnimationFrame(animRaf); setCg(null); clearOmen();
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
      if (!slot) { img.hidden = true; img.dataset.id = ''; img.dataset.expr = ''; img.classList.remove('hop', 'fwd', 'sink'); return; }
      const src = sprite(slot.who, slot.expr), swap = img.dataset.id !== slot.who, changed = !swap && img.dataset.expr !== slot.expr;
      img.hidden = false;
      if (swap) { img.style.visibility = 'hidden'; img.onload = img.onerror = () => { img.style.visibility = ''; }; img.classList.remove('enter'); void img.offsetWidth; if (!calm) img.classList.add('enter'); }
      if (img.src !== src) img.src = src;
      img.dataset.src = src;
      if (img.complete && img.naturalWidth) img.style.visibility = '';
      img.dataset.id = slot.who; img.dataset.expr = slot.expr;
      // 表情が変わった時の動き（入ってくる時は入る動きだけ）。ひかえめ（calm）では動かさない
      const mo = calm || slot.shade ? null : motionOf(slot.expr);
      img.classList.toggle('fwd', mo === 'step'); img.classList.toggle('sink', mo === 'sink');
      if (changed && mo === 'hop') { img.classList.remove('hop'); void img.offsetWidth; img.classList.add('hop'); }
      framesOf(slot.who, slot.expr);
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
    // 目パチ（4〜6 秒に 1 回）と口パク（話している人だけ、台詞の長さのあいだ）。差分がまだ無い絵は動かさない
    function animate(now) {
      animRaf = requestAnimationFrame(animate);
      for (const [seat, img] of [['left', el.left], ['right', el.right], ['top', el.top]]) {
        const slot = player.state.slots[seat];
        if (!slot || img.hidden || slot.shade || slot.back || slot.who === 'nanashi') continue;
        const fr = framesOf(slot.who, slot.expr);
        if (!fr || img.dataset.id !== slot.who || img.dataset.expr !== slot.expr) continue;
        const b = blink[seat] || (blink[seat] = { next: now + blinkGapMs(Math.random()), until: 0 });
        if (now >= b.next) { b.until = now + BLINK_MS; b.next = now + blinkGapMs(Math.random()); }
        let want = fr.base;
        if (now < b.until && fr.e) want = fr.e;
        else if (seat === talkSeat && now < talkUntil && fr.m && Math.floor((now - talkStart) / FLAP_MS) % 2 === 1) want = fr.m;
        if (img.dataset.src !== want) { img.src = want; img.dataset.src = want; }
      }
    }
    function setCg(id) {
      if (!el.cg) return;
      if (!id) { el.cg.classList.remove('on'); root.classList.remove('cgon'); return; }
      el.cg.style.backgroundImage = `url("${cgUrl(id)}")`;
      el.cg.classList.remove('on'); void el.cg.offsetWidth; el.cg.classList.add('on'); root.classList.add('cgon');
    }
    function showOmen(key) {
      if (!el.omen) return;
      el.omen.innerHTML = omenHtml(key);
      el.omen.className = 'stomen'; void el.omen.offsetWidth; el.omen.classList.add(key, 'on');
      sfx({ low: 'garbage', fill: 'garbage', shield: 'glint', slow: 'reveal', coop: 'sparkle' }[key] || 'reveal');
    }
    function clearOmen() { if (el.omen) { el.omen.className = 'stomen'; el.omen.innerHTML = ''; } }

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
        case 'cg': setCg(ef.id); if (ef.id) sfx('reveal'); if (ms) await sleep(ms); break;
        case 'omen': showOmen(ef.key); if (ms) await sleep(ms); break;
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
      talkSeat = narr ? null : player.state.speaker; talkStart = shownAt; talkUntil = shownAt + talkMs([...text].length, getLang());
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
    clearProp(); el.tower.hidden = true; el.card.hidden = true; setCg(null); clearOmen();
    animRaf = requestAnimationFrame(animate);
    if (bg) setBg(bg, true);
    if (bind) bind({ next, skip: userSkip, close: () => { player.skip(); finish('skipped'); } });   // close: 画面を離れるとき（待たずに終える）
    if (player.done) { finish('done'); return; }
    (async () => { if (title) { busy = true; await showCard(title); busy = false; if (ended) return; } step(); })();
  });
}
