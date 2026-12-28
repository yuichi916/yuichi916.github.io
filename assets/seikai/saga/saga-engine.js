/* 「正解の外側」サーガ 共通エンジン（CASE 00 / 02 / 03 / 04 / CASE 01 第三部 / FINAL）
   台本は saga-<case>.js が window.SAGA_DATA に入れる。本文は tools/seikai/src の台本から compile.py で作る。
   画面を止める命令は Promise を返し、止めない命令は何も返さない。ここを混ぜると進行不能になる。 */
(function () {
'use strict';
const D = window.SAGA_DATA, A = 'assets/seikai/', S = A + 'saga/';
const TEST = /[#&]test/.test(location.hash);
const $ = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const sleep = ms => new Promise(r => setTimeout(r, TEST ? Math.min(ms, 3) : ms));

/* ---------- 保存 ---------- */
const LS = 'seikai_saga_' + D.id, LG = 'seikai_saga_done', LC = 'seikai_saga_cfg';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const sv = Object.assign({ ep: -1, i: 0, max: 0, clear: false, my: '', burnt: false }, read(LS, {}));
const cfg = Object.assign({ speed: 55, auto: 50, bgm: 65, se: 70, voice: 90 }, read(LC, {}));
const save = () => write(LS, sv);

/* ---------- 画面の部品 ---------- */
const root = $('div'); root.id = 'sg'; root.dataset.theme = D.theme; document.body.appendChild(root);
root.innerHTML = `
<div id="bga" class="bg"></div><div id="bgb" class="bg"></div><canvas id="gl"></canvas><canvas id="air"></canvas>
<div id="shade"></div><div id="cutimg"></div>
<div id="sprites"></div><svg id="line" viewBox="0 0 1000 560" preserveAspectRatio="none" aria-hidden="true"></svg><div id="beat"></div><div id="flash"></div>
<div id="tm"></div><dl id="hud"></dl>
<div id="talk"><div id="who"></div><div id="tx" aria-live="polite"></div><i id="adv"></i></div>
<div id="ov"></div><div id="card"></div>
<nav id="menu"><button data-m="log">履歴</button><button data-m="auto">オート</button><button data-m="skip">早送り</button><button data-m="chap">章</button><button data-m="set">設定</button></nav>
<div id="panel"></div><div id="title"></div>`;
const q = id => root.querySelector('#' + id);
const who = q('who'), tx = q('tx'), ov = q('ov');
function re(e, c) { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); clearTimeout(e['_' + c]); e['_' + c] = setTimeout(() => e.classList.remove(c), 1700); }

/* ---------- 音（効果音はその場で合成する） ---------- */
let ac = null; const vol = () => cfg.se / 100;
// 音の口は4つだけ作り、最初に画面へ触れたときに開けておく（iPhone は、触れた瞬間に鳴らした口しか、あとで鳴らせない）
const SIL = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQIAAAAAAA==';
let mouth = null;
function mouths() { if (!mouth) { mouth = [0, 1, 2, 3].map(() => new Audio()); mouth.forEach(a => { a.src = SIL; a.play().catch(() => {}); }); if (D.id === 'final') { mouth[3].preload = 'auto'; setTimeout(() => { mouth[3].src = S + 'ohayou.mp3'; mouth[3].load(); }, 400); } } return mouth; }
function audio() { if (TEST) return null; mouths(); if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (ac && ac.state === 'suspended') ac.resume(); return ac; }
function noise(dur) { const b = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(); s.buffer = b; return s; }
function tone(f, t0, dur, g, type) { const o = ac.createOscillator(), a = ac.createGain(); o.type = type || 'sine'; o.frequency.value = f; a.gain.setValueAtTime(0, t0); a.gain.linearRampToValueAtTime(Math.max(.0002, g * vol()), t0 + .012); a.gain.exponentialRampToValueAtTime(.0001, t0 + dur); o.connect(a).connect(ac.destination); o.start(t0); o.stop(t0 + dur + .05); return o; }
function burst(t0, dur, g, type, f, f2) { const n = noise(dur), fl = ac.createBiquadFilter(), a = ac.createGain(); fl.type = type; fl.frequency.setValueAtTime(f, t0); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t0 + dur); a.gain.setValueAtTime(0, t0); a.gain.linearRampToValueAtTime(Math.max(.0002, g * vol()), t0 + Math.min(.02, dur * .2)); a.gain.exponentialRampToValueAtTime(.0001, t0 + dur); n.connect(fl).connect(a).connect(ac.destination); n.start(t0); }
const SE = {
  key(t) { burst(t, .05, .55, 'lowpass', 2600, 300); tone(95, t, .11, .5, 'triangle'); burst(t + .07, .03, .16, 'highpass', 2400); },
  type(t) { burst(t, .02, .07, 'bandpass', 2200 + Math.random() * 900); },
  tap(t) { tone(660, t, .09, .06); },
  heart(t) { tone(58, t, .2, .75); tone(50, t + .24, .26, .5); },
  shake(t) { burst(t, 1.5, .8, 'lowpass', 220, 50); },
  flash(t) { burst(t, .3, .16, 'highpass', 900, 5000); },
  hit(t) { burst(t, .09, .7, 'lowpass', 700, 90); tone(70, t, .16, .6, 'triangle'); },
  water(t) { burst(t, 1.5, .15, 'bandpass', 900, 520); const o = tone(740, t + 1.9, .42, .3); o.frequency.exponentialRampToValueAtTime(380, t + 2.2); },
  drop(t) { const o = tone(900, t, .3, .2); o.frequency.exponentialRampToValueAtTime(420, t + .2); },
  pline(t) { [523, 784, 1175].forEach((f, i) => tone(f, t + i * .09, .7, .07)); },
  gone(t) { burst(t, .5, .12, 'bandpass', 1600, 240); },
  on(t) { tone(392, t, .5, .1); tone(587, t + .12, .9, .1); }
};
const se = k => { if (audio()) { try { SE[k](ac.currentTime); } catch (e) {} } };
let bgmEl = null, bgmKey = null, bgmN = 0;
const bgmVol = () => cfg.bgm / 100 * .55;
function fade(el, to, ms, end) { const from = el.volume, t0 = performance.now(); clearInterval(el._f); el._f = setInterval(() => { const p = Math.min(1, (performance.now() - t0) / ms); el.volume = Math.max(0, Math.min(1, from + (to - from) * p)); if (p >= 1) { clearInterval(el._f); end && end(); } }, 40); }
function setBgm(k) {
  if (k === bgmKey) return; bgmKey = k;
  if (bgmEl) { const o = bgmEl; fade(o, 0, 1400, () => o.pause()); bgmEl = null; }
  if (!k || TEST) return;
  bgmN ^= 1; const a = mouths()[bgmN]; clearInterval(a._f); a.pause(); a.src = A + 'bgm/seikai-' + k + '.mp3'; a.loop = true; a.volume = 0; bgmEl = a;
  const go = () => a.play().then(() => fade(a, bgmVol(), 1800)); go().catch(() => { addEventListener('pointerdown', () => { if (bgmEl === a) go().catch(() => {}); }, { once: true }); });
}
const duck = v => { if (bgmEl) fade(bgmEl, bgmVol() * v, 700); };
let vo = null;
function voice(f) { if (vo) { vo.pause(); vo = null; } if (!f || TEST || !cfg.voice || skip) return; vo = mouths()[2]; vo.src = A + 'voice/v' + f + '.mp3'; vo.volume = cfg.voice / 100; vo.play().catch(() => {}); }

/* ---------- 背景（360度の写真は、自前の小さな WebGL で見回せる） ---------- */
const GL = (function () {
  const cv = q('gl'), none = { ok: false, set() {}, off() {} }; let g; if (TEST) return none; try { g = cv.getContext('webgl', { antialias: false }); } catch (e) {} if (!g) return none;
  const vs = 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}';
  const fs = 'precision highp float;varying vec2 v;uniform sampler2D a,b;uniform float m,lon,lat,asp,fov,oa,ob;const float PI=3.14159265;vec3 s(sampler2D t,vec3 d,float o){vec2 u=vec2(fract(atan(d.x,d.z)/(2.*PI)+.5+o),.5+asin(clamp(d.y,-1.,1.))/PI);return texture2D(t,u).rgb;}void main(){vec3 d=normalize(vec3(v.x*asp*fov,v.y*fov,1.));float c=cos(lat),e=sin(lat);d=vec3(d.x,d.y*c+d.z*e,d.z*c-d.y*e);c=cos(lon);e=sin(lon);d=vec3(d.x*c+d.z*e,d.y,d.z*c-d.x*e);gl_FragColor=vec4(mix(s(a,d,oa),s(b,d,ob),m),1.);}';
  const mk = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o; };
  const p = g.createProgram(); g.attachShader(p, mk(g.VERTEX_SHADER, vs)); g.attachShader(p, mk(g.FRAGMENT_SHADER, fs)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) return none;
  g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  const lp = g.getAttribLocation(p, 'p'); g.enableVertexAttribArray(lp); g.vertexAttribPointer(lp, 2, g.FLOAT, false, 0, 0);
  const U = {}; ['a', 'b', 'm', 'lon', 'lat', 'asp', 'fov', 'oa', 'ob'].forEach(n => U[n] = g.getUniformLocation(p, n)); g.uniform1i(U.a, 0); g.uniform1i(U.b, 1);
  const cache = {}; let cur = null, prev = null, m = 1, run = false, lon = 0, lat = .03, tl = 0, ta = .03, t0 = 0, want = null, oc = 0, op = 0;
  function tex(k, ok, ng) { if (cache[k]) return ok(cache[k]); const im = new Image(); im.onload = () => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, im); [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(x => g.texParameteri(g.TEXTURE_2D, x[0], x[1])); cache[k] = t; ok(t); }; im.onerror = ng; im.src = A + 'pano-' + k + '.jpg'; }
  function size() { const r = Math.min(1.5, devicePixelRatio || 1); cv.width = innerWidth * r; cv.height = innerHeight * r; g.viewport(0, 0, cv.width, cv.height); } addEventListener('resize', size); size();
  function loop(t) { if (!run) return; requestAnimationFrame(loop); if (document.hidden) return; const dt = Math.min(60, t - t0); t0 = t; m = Math.min(1, m + dt / 1300); lon += (tl + Math.sin(t / 16000) * .16 - lon) * .035; lat += (ta - lat) * .035;
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, prev || cur); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, cur);
    const asp = cv.width / cv.height; g.uniform1f(U.m, m); g.uniform1f(U.lon, lon); g.uniform1f(U.oa, prev ? op : oc); g.uniform1f(U.ob, oc); g.uniform1f(U.lat, lat); g.uniform1f(U.asp, asp); g.uniform1f(U.fov, asp < 1 ? .95 : .62); g.drawArrays(g.TRIANGLES, 0, 3); }
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { tl = (e.clientX / innerWidth - .5) * .5; ta = .03 - (e.clientY / innerHeight - .5) * .22; } });
  let dx = null; addEventListener('touchstart', e => { dx = [e.touches[0].clientX, tl]; }, { passive: true }); addEventListener('touchmove', e => { if (dx) tl = Math.max(-1.2, Math.min(1.2, dx[1] - (e.touches[0].clientX - dx[0]) / innerWidth * 1.4)); }, { passive: true });
  const api = { ok: true, set(k, o, ng) { if (!api.ok) return; want = k; tex(k, t => { if (want !== k) return; prev = run ? cur : null; op = oc; oc = o || 0; cur = t; m = prev ? 0 : 1; cv.classList.add('on'); if (!run) { run = true; t0 = performance.now(); requestAnimationFrame(loop); } }, ng); }, off() { want = null; cv.classList.remove('on'); setTimeout(() => { if (!cv.classList.contains('on')) { run = false; cur = null; } }, 1300); } };
  cv.addEventListener('webglcontextlost', () => { api.ok = false; want = null; run = false; cv.style.display = 'none'; });   // 映らなくなったら、下に敷いてある静止画を見せる
  return api;
})();
const AIR = (function () {
  const cv = q('air'), c = cv.getContext('2d'); let mode = null, ps = [], run = false, t0 = 0; const rnd = (a, b) => a + Math.random() * (b - a);
  function size() { cv.width = innerWidth; cv.height = innerHeight; if (mode) make(); } addEventListener('resize', size);
  function make() { const W = cv.width, H = cv.height, n = { rain: 170, dust: 46, stars: 210, snow: 70, sphere: 90 }[mode] || 0; ps = []; for (let i = 0; i < n; i++) ps.push({ x: rnd(0, W), y: rnd(0, mode === 'stars' ? H * .62 : mode === 'sphere' ? H * .58 : H), z: Math.pow(Math.random(), 1.8) * .85 + .15, a: rnd(0, 6.28), v: rnd(.6, 1.3) }); }
  function loop(t) { if (!run) return; requestAnimationFrame(loop); if (document.hidden) return; const dt = Math.min(50, t - t0) / 16; t0 = t; const W = cv.width, H = cv.height; c.clearRect(0, 0, W, H);
    if (mode === 'rain') { c.strokeStyle = 'rgba(190,215,235,.32)'; c.lineWidth = 1; c.beginPath(); ps.forEach(p => { p.y += 26 * p.z * dt * p.v; p.x -= 2.2 * p.z * dt; if (p.y > H) { p.y = -30; p.x = rnd(0, W * 1.1); } c.moveTo(p.x, p.y); c.lineTo(p.x + 2, p.y - 24 * p.z); }); c.stroke(); }
    else if (mode === 'stars') ps.forEach(p => { p.a += .012 * p.v * dt; c.globalAlpha = .35 + .6 * Math.abs(Math.sin(p.a)); c.fillStyle = p.v > 1.15 ? '#ffe9c9' : '#dfeaff'; c.beginPath(); c.arc(p.x, p.y, p.z * 1.9, 0, 6.3); c.fill(); });
    else if (mode === 'sphere') ps.forEach(p => { p.a += .006 * dt; const s = 1.5 + p.z * 8, y = p.y + Math.sin(p.a) * 4 * p.z, gr = c.createRadialGradient(p.x - s * .3, y - s * .35, s * .1, p.x, y, s); gr.addColorStop(0, '#fff'); gr.addColorStop(.7, '#d5dee4'); gr.addColorStop(1, 'rgba(120,140,155,.75)'); c.globalAlpha = .35 + .6 * p.z; c.fillStyle = gr; c.beginPath(); c.arc(p.x, y, s, 0, 6.3); c.fill(); });
    else ps.forEach(p => { p.a += .01 * dt; p.x += Math.sin(p.a) * .25 * dt; p.y += (mode === 'snow' ? .9 : -.12) * p.z * p.v * dt; if (p.y < 0) p.y = H; if (p.y > H) p.y = 0; c.globalAlpha = (mode === 'snow' ? .55 : .3) * p.z; c.fillStyle = mode === 'snow' ? '#fff' : '#ffe6c0'; c.beginPath(); c.arc(p.x, p.y, p.z * 2.1, 0, 6.3); c.fill(); });
    c.globalAlpha = 1; }
  size(); return { set(m) { if (m === mode) return; mode = m; if (!m || TEST) { run = false; c.clearRect(0, 0, cv.width, cv.height); return; } make(); if (!run) { run = true; t0 = performance.now(); requestAnimationFrame(loop); } } };
})();
const BG = D.bgs; let bgFlip = 0, bgKey = null;
function setBg(k, quick) {
  if (k === bgKey) return; bgKey = k; const b = BG[k] || {}, inn = bgFlip ? q('bga') : q('bgb'), out = bgFlip ? q('bgb') : q('bga'); bgFlip ^= 1;
  inn.style.backgroundImage = b.img ? `url(${A}${b.img})` : 'none'; inn.style.backgroundPosition = b.at || ''; inn.style.filter = b.f || ''; [inn, out].forEach(e => e.classList.toggle('quick', !!quick)); inn.classList.add('on'); out.classList.remove('on');
  if (b.pano && GL.ok) { q('gl').style.filter = b.f || ''; GL.set(b.pano, b.yaw, () => GL.off()); } else GL.off();
  AIR.set(b.air || null); root.classList.toggle('dark', k === 'void');
}

/* ---------- 立ち絵 ---------- */
const CH = D.chars, POS = { left: 25, center: 50, right: 75 }; let sprites = {};
function layout() {
  const box = q('sprites');
  [...box.children].forEach(e => { if (!sprites[e.dataset.id]) { e.classList.remove('on'); setTimeout(() => { if (!sprites[e.dataset.id]) e.remove(); }, 500); } });
  Object.keys(sprites).forEach(id => { const s = sprites[id], c = CH[id]; if (!c || !c.file) return; let e = box.querySelector(`[data-id="${id}"]`); const f = A + c.file + (s.ex && c.ex && c.ex.includes(s.ex) ? '-' + s.ex : '') + '.png';
    if (!e) { e = $('img', 'sp'); e.dataset.id = id; e.alt = ''; box.appendChild(e); requestAnimationFrame(() => requestAnimationFrame(() => e.classList.add('on'))); } else e.classList.add('on');
    if (e.getAttribute('src') !== f) e.src = f; e.style.left = POS[s.pos] + '%'; e.style.setProperty('--h', c.h || 1); });
}
function put(o, a) { const [id, pos, ex] = a.split(' '), p = pos || 'right'; for (const k in o) if (k !== id && o[k].pos === p) delete o[k]; o[id] = { pos: p, ex }; }
function speak(w) { const id = D.names[w]; [...q('sprites').children].forEach(e => e.classList.toggle('dim', !!id && !!sprites[id] && e.dataset.id !== id)); }

/* ---------- 文字 ---------- */
let typing = null, lastSys = false; const logs = []; const PAUSE = { '。': 6, '、': 2.4, '…': 2, '―': 1.6, '？': 4, '！': 4 };
function typeInto(el, s, done) {
  const ms = 92 - cfg.speed * .82; if (TEST || skip || ms < 12) { el.textContent = s; done(); return; }
  let k = 0, tm; const fin = () => { clearTimeout(tm); el.textContent = s; typing = null; done(); }; typing = fin;
  const nx = () => { k++; el.innerHTML = esc(s.slice(0, k)) + '<s>' + esc(s.slice(k)) + '</s>'; if (k >= s.length) return fin(); tm = setTimeout(nx, ms * (PAUSE[s[k - 1]] || 1)); }; nx();
}
function say(b) {
  const sys = b.s != null, s = sys ? b.s : b.n != null ? b.n : b.x; root.classList.remove('hush'); q('adv').classList.remove('on');
  if (sys && lastSys && tx.childElementCount < (innerHeight < 560 ? 4 : 7)) [...tx.children].forEach(e => e.classList.add('old')); else tx.textContent = '';
  lastSys = sys; const p = $('p', sys ? 'sys' : b.x != null ? (s[0] === '（' ? 'inn' : 'say') : 'nar'); tx.appendChild(p);
  who.textContent = b.w || ''; const c = CH[D.names[b.w]]; who.style.color = c ? c.color : ''; speak(b.w); voice(b.v || null); if (/すー……、?とん|すー……$/.test(s)) se('water');
  logs.push([b.w || '', s, sys ? 1 : 0]); if (logs.length > 400) logs.shift();
  typeInto(p, s, () => { q('adv').classList.add('on'); if (skip || TEST) timer(next, 45); else if (auto) timer(next, 700 + s.length * (128 - cfg.auto)); });
}
const clearTalk = () => { root.classList.add('hush'); tx.textContent = ''; who.textContent = ''; lastSys = false; voice(null); };

/* ---------- 進行 ---------- */
let ep = -1, i = 0, sub = null, busy = false, auto = false, skip = false, tid = null, playing = false, keep = false, gen = 0;
const timer = (f, ms) => { clearTimeout(tid); tid = setTimeout(f, TEST ? 1 : ms); };
const beats = () => D.eps[ep].b;
const peek = () => sub && sub.length ? sub[0] : beats()[i];
const closeOv = () => { ov.className = ''; ov.innerHTML = ''; ov.onclick = null; root.classList.remove('hasov'); };
function next() {
  if (!playing) return; if (typing) { typing(); return; } if (busy) return; clearTimeout(tid);
  for (;;) {
    let b; if (sub) { b = sub.shift(); if (!b) { sub = null; continue; } } else { b = beats()[i]; if (!b) { endEp(); return; } i++; sv.ep = ep; sv.i = i; }
    if (b.bg != null) { setBg(b.bg); sprites = {}; layout(); if (b.m) setBgm(b.m); continue; }
    if (b.card) { save(); card(b.card); return; }
    if (b.n != null || b.s != null || b.x != null) { save(); say(b); return; }
    const f = OPS[b.o]; if (!f) { console.error('unknown op', b.o); continue; }
    const r = f(b.a, b);
    if (r && r.then) { busy = true; const g0 = gen; r.then(() => { if (gen !== g0) return; busy = false; if (keep) keep = false; else closeOv(); next(); }); return; }
  }
}
function replay(n) {
  sprites = {}; let bg = 'void', bgm = null, hud = null, tm = '';
  beats().slice(0, n).forEach(b => { if (b.bg != null) { bg = b.bg; sprites = {}; if (b.m) bgm = b.m; } else if (b.o === 'bg') bg = b.a; else if (b.o === 'bgm') bgm = b.a; else if (b.o === 'bgmoff') bgm = null; else if (b.o === 'show') put(sprites, b.a); else if (b.o === 'hide') sprites = {}; else if (b.o === 'hud') hud = b.a; else if (b.o === 'hudoff') hud = null; else if (b.o === 'tm') tm = b.a; else if (b.o === 'morning') bg = 'kitchen_dawn'; });
  setBg(bg); setBgm(bgm); layout(); hud ? OPS.hud(hud) : OPS.hudoff(); q('tm').textContent = tm;
}
function start(e, at) {
  gen++; ep = e; i = at || 0; sub = null; busy = false; keep = false; typing = null; playing = true; closeOv(); q('card').className = ''; q('card').onclick = null; root.classList.remove('attitle'); q('title').className = ''; clearTalk(); sv.max = Math.max(sv.max, e); audio(); replay(i);
  document.title = D.eps[e].t + '｜' + D.name; if (!i) count('start_' + D.eps[e].id); next();
}
function card(c) {
  clearTalk(); const el = q('card'); el.innerHTML = `<small>${esc(c[0] || '')}</small><b>${esc(c[1] || '')}</b><span>${esc(c[2] || '')}</span>`; el.className = 'on'; busy = true; const g0 = gen;
  const go = () => { if (gen !== g0 || el.className !== 'on') return; el.className = ''; busy = false; el.onclick = null; next(); }; el.onclick = e => { e.stopPropagation(); go(); }; timer(go, skip ? 60 : 3800);
}
function endEp() {
  const e = ep; count('end_' + D.eps[e].id); if (D.id === 'final' && e === 4) sv.burnt = true;
  if (e < D.eps.length - 1) { sv.max = Math.max(sv.max, e + 1); sv.ep = e + 1; sv.i = 0; save(); clearTalk(); busy = true; const g0 = gen; setTimeout(() => { if (gen === g0) start(e + 1, 0); }, TEST ? 1 : 900); }
}
function finish(a) {
  const [no, ttl, line] = a.split('|'); gen++; playing = false; if (skip) setSkip(false); sv.clear = true; sv.ep = -1; sv.i = 0; save(); const g = read(LG, {}); g[D.id] = 1; write(LG, g); count('clear');
  clearTalk(); closeOv(); sprites = {}; layout(); OPS.hudoff(); q('tm').textContent = ''; setBg('void'); if (D.endBgm) setBgm(D.endBgm); const el = q('card');
  el.innerHTML = `<small>${esc(no)}</small><b>${esc(ttl)}</b><span>${esc(line)}</span><p>${D.after.map(x => `<a href="${x[1]}">${esc(x[0])}</a>`).join('')}<a href="#" data-t>表紙へ</a></p>`; el.className = 'on fin'; el.onclick = e => { if (e.target.dataset.t != null) { e.preventDefault(); el.className = ''; title(); } };
}
function count(p) { try { if (!TEST && window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: 'saga/' + D.id + '/' + p, event: true }); } catch (e) {} }

/* ---------- 仕掛け ---------- */
const open = (cls, html) => { clearTalk(); root.classList.add('hasov'); ov.className = 'on ' + cls; ov.innerHTML = html || ''; return ov; };
const need = (el, ev) => new Promise(r => { const f = e => { if (e && e.preventDefault) e.preventDefault(); el.removeEventListener(ev || 'click', f); r(e); }; el.addEventListener(ev || 'click', f); if (TEST) setTimeout(() => f(), 1); });
function tapOr(ms) {
  if (skip) return sleep(40);
  return new Promise(r => { let ok = false; const f = () => { if (ok) return; ok = true; clearTimeout(t); root.removeEventListener('click', f); removeEventListener('keydown', k, true); r(); }; const k = e => { if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); f(); } }; const t = setTimeout(f, TEST ? 1 : ms * 1.4); setTimeout(() => { if (!ok) { root.addEventListener('click', f); addEventListener('keydown', k, true); } }, 120); });
}
function typeSlow(p, t) { return new Promise(r => { if (TEST || skip) { p.textContent = t; return r(); } let k = 0; const f = () => { k++; p.textContent = t.slice(0, k); if (k >= t.length) return r(); setTimeout(f, 58 * (PAUSE[t[k - 1]] || 1)); }; f(); }); }
const again = o => { const n = peek(); if (n && n.o === o) keep = true; };
/* 娘の絵。羽根 n 枚。子どもの線と、上からはみ出す大人の線。 */
function bird(n, hole) {
  let s = ''; const R = k => { const x = Math.sin(k * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }, cl = ['#5b9fd6', '#6fb0e2', '#4a8bc6', '#7dbbe8', '#3f7fb8'];
  for (let k = 0; k < 40; k++) { const x = 116 + k * 4.4 + R(k) * 8, y = 180 - Math.sin(k / 40 * 3.14) * 30; s += `<path d="M${x.toFixed(1)} ${(y + 34).toFixed(1)}l${(12 + R(k + 5) * 8).toFixed(1)} ${(-36 - R(k + 9) * 16).toFixed(1)}" stroke="${cl[k % 5]}" stroke-width="7" opacity=".5"/>`; }
  const wing = k => { const row = k % 3, col = Math.floor(k / 3), L = 40 + R(k + 40) * 24 + row * 6; return [238 - col * 9 + row * 4, 158 - row * 24 - col * 1.2, -(24 + R(k + 71) * 12 + col * 1.2), L]; };
  const d = k => { const [x, y, sl, L] = wing(k).map(v => +v.toFixed(1)); return `M${x} ${y}q${(sl * .2).toFixed(1)} ${(-L * .55).toFixed(1)} ${sl} ${-L}q${(-sl * .5).toFixed(1)} ${(L * .2).toFixed(1)} ${(-sl + 9).toFixed(1)} ${L}`; };
  for (let k = 0; k < n; k++) s += `<path class="fe" data-k="${k + 1}" d="${d(k)}" fill="${cl[(k + 2) % 5]}" fill-opacity=".5" stroke="${cl[(k + 1) % 5]}" stroke-width="3.2"/>`;
  if (hole) s += `<path class="hole" d="${d(n)}" fill="#fff" fill-opacity=".45" stroke="#5f7f99" stroke-width="2.4" stroke-dasharray="4 5"/>`;
  return `<svg class="bird" viewBox="0 0 440 300" role="img" aria-label="青いクレヨンの、雲のような鳥の絵"><defs><filter id="cr" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.4" result="d"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -3.4 0 0 0 2.75" result="m"/><feComposite in="d" in2="m" operator="in"/></filter></defs><rect width="440" height="300" fill="#f3ecdb"/><path d="M0 270l440-9v39H0z" fill="#e8dfc8"/><g fill="none" stroke-linecap="round" stroke-linejoin="round" filter="url(#cr)"><circle cx="54" cy="46" r="21" stroke="#eab14c" stroke-width="9" fill="#f2c766"/><path d="M96 192q24-56 82-44q40-28 88 2q58-8 66 34q18 42-44 46H146q-60 0-50-38z" stroke="#4a86bd" stroke-width="6" fill="#bfe0f4" fill-opacity=".75"/>${s}<path d="M330 172l34 5l-31 12" stroke="#e59a3c" stroke-width="6" fill="#f0b25e"/><circle cx="306" cy="168" r="4" fill="#333" stroke="#333"/><path d="M184 230l-3 26m-9 3l10-4l8 5M232 230l1 26m-9 3l10-4l9 5" stroke="#e59a3c" stroke-width="5"/></g></svg>`;
}
const cells = s => { const c = [...s]; let h = ''; for (let k = 0; k < 14; k++) h += `<i>${esc(c[k] || '')}</i>`; return h; };
/* 盤。白 Kc1 Rg7 Bh8 ／ 黒 Ka1 Pa2 Bb3 Pe3。白の合法手は14、どれも詰み（python-chess で全手を確認ずみ） */
const PC = {
  K: '<path d="M22 6v8M18.500 9.500h7"/><path d="M22 17c-3 0-4 3-3 6-5-5-13-1-11 6 1 4 4 6 5 9h18c1-3 4-5 5-9 2-7-6-11-11-6 1-3 0-6-3-6z"/>',
  R: '<path d="M11 9h5v4h4V9h4v4h4V9h5v8l-4 4v11l3 6H12l3-6V21l-4-4z"/>',
  B: '<circle cx="22" cy="7.500" r="2.500"/><path d="M22 11c-6 4-9 9-9 13 0 3 2 5 4 6h10c2-1 4-3 4-6 0-4-3-9-9-13z"/><path d="M22 17v8M18.500 21h7"/><path d="M17 31l-2 3c-3 1-6 1-8 4h30c-2-3-5-3-8-4l-2-3"/>',
  P: '<path d="M22 10a5 5 0 0 0-3.500 8.600C15.500 20.500 14 24 15 27c-4 2-6 6-6 11h26c0-5-2-9-6-11 1-3-.5-6.500-3.500-8.400A5 5 0 0 0 22 10z"/>'
};
function board() {
  const o = open('board', '<div class="bd"></div><p class="bdt">白の番。駒を選んで、好きなところへ。</p><button class="lnk" hidden>もう、いい</button>');
  return new Promise(done => {
    const bd = o.querySelector('.bd'), msg = o.querySelector('.bdt'), btn = o.querySelector('.lnk'), found = new Set(); let R = [6, 6], sel = false, live = true;
    const pcs = [['K', 1, 2, 0], ['B', 1, 7, 7], ['K', 0, 0, 0], ['P', 0, 0, 1], ['B', 0, 1, 2], ['P', 0, 4, 2]], legal = []; for (let x = 0; x < 6; x++) legal.push([x, 6]); legal.push([7, 6]); for (let y = 0; y < 6; y++) legal.push([6, y]); legal.push([6, 7]);
    const sq = (x, y) => `left:${x * 12.5}%;top:${(7 - y) * 12.5}%`, pc = (t, w, x, y, c) => `<svg class="pc ${w ? 'w' : 'b'} ${c || ''}" style="${sq(x, y)}" viewBox="0 0 44 44">${PC[t]}</svg>`;
    function draw(mate) {
      let h = ''; for (let y = 7; y >= 0; y--) for (let x = 0; x < 8; x++) h += `<b class="${(x + y) % 2 ? 'l' : 'd'}"></b>`; if (mate) h += '<svg class="ray" viewBox="0 0 80 80"><path d="M75 5L5 75"/></svg>';
      pcs.forEach(p => h += pc(...p)); h += pc('R', 1, R[0], R[1], 'rk' + (sel ? ' sel' : '')); if (sel) legal.forEach(m => h += `<button class="mv" data-x="${m[0]}" data-y="${m[1]}" style="${sq(...m)}" aria-label="${'abcdefgh'[m[0]]}${m[1] + 1}へ動かす"></button>`);
      bd.innerHTML = h; bd.onclick = e => { e.stopPropagation(); if (mate || !live) return; const m = e.target.closest('.mv'); if (m) return move(+m.dataset.x, +m.dataset.y); const p = e.target.closest('.pc'); if (p && !p.classList.contains('rk')) { msg.textContent = p.classList.contains('w') ? 'その駒は、いまは動かさなくていい。' : 'それは、向こうの駒だ。'; } sel = p && p.classList.contains('rk') ? !sel : false; if (sel) se('tap'); draw(); };
    }
    function move(x, y) {
      R = [x, y]; sel = false; live = false; found.add(x + ',' + y); se('hit'); draw(true); setTimeout(() => se('on'), 260); msg.textContent = found.size >= 14 ? '十四とおり、ぜんぶ、詰み。' : '詰み。'; if (found.size >= 3) btn.hidden = false;
      setTimeout(() => { live = true; R = [6, 6]; if (!o.classList.contains('board')) return; draw(); if (found.size < 14) msg.textContent = found.size < 2 ? '……たまたまだ。べつの場所なら。' : found.size < 3 ? 'ここなら。' : `べつの場所も、ためす。　いま、${found.size}とおり。`; }, TEST ? 2 : 1500);
    }
    btn.onclick = e => { e.stopPropagation(); done(); }; draw(); if (TEST) { move(0, 6); setTimeout(done, 6); }
  });
}
const OPS = {
  tm(a) { const e = q('tm'); e.classList.remove('on'); void e.offsetWidth; e.textContent = a; e.classList.add('on'); },
  wait(a) { if (skip) return; q('adv').classList.remove('on'); return sleep(+a); },
  bg(a) { setBg(a); }, bgm(a) { setBgm(a); }, bgmoff() { setBgm(null); },
  show(a) { put(sprites, a); layout(); }, hide() { sprites = {}; layout(); },
  hud(a) { q('hud').innerHTML = a.split('|').map(x => { const k = x.indexOf('='); return `<dt>${esc(x.slice(0, k))}</dt><dd>${esc(x.slice(k + 1))}</dd>`; }).join(''); q('hud').className = 'on'; },
  hudoff() { q('hud').className = ''; },
  fx(a) {
    if (a === 'heart') { se('heart'); re(q('beat'), 'on'); } else if (a === 'shake') { se('shake'); re(root, 'shake'); } else if (a === 'flash') { se('flash'); re(q('flash'), 'on'); } else if (a === 'hit') se('hit');
    else if (a === 'pline') { se('pline'); const l = q('line'); l.innerHTML = '<path d="M500 560C520 430 380 400 470 300S690 220 600 130 520 60 610 0"/>'; re(l, 'on'); } else if (a.startsWith('sepia')) re(root, 'sepia');
  },
  silence(a) { if (skip) return; duck(.1); clearTalk(); return sleep(+a * 1000).then(() => duck(1)); },
  key(a) {
    const o = open('key', '<div class="scr"><span></span><u></u></div><button class="ent" aria-label="Enter キーを押す"><em>Enter</em></button>'), sp = o.querySelector('span'), bt = o.querySelector('.ent');
    return (async () => {
      for (const c of a) { sp.textContent += c; if (!skip) { se('type'); await sleep(60 + Math.random() * 70); } }
      bt.classList.add('rdy'); logs.push(['', a, 1]); const kd = e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); bt.dispatchEvent(new Event('pointerdown')); } }; addEventListener('keydown', kd, true); await need(bt, 'pointerdown'); removeEventListener('keydown', kd, true);
      bt.classList.add('dn'); se('key'); re(root, 'thud'); const u = o.querySelector('u'); if (u) u.remove(); await sleep(620);
    })();
  },
  look(a) {
    const [n, over, hint] = a.split('|'), o = open('look', `<div class="pap">${bird(+n)}</div><p class="clk"><b>0.0</b>秒</p><p class="hint">${esc(hint || '')}</p>`), pap = o.querySelector('.pap'), clk = o.querySelector('.clk'), num = clk.querySelector('b');
    return new Promise(res => {
      let t0 = 0, dn = false, up = 0, raf, fin = false; const kd = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); e.type === 'keydown' ? D0() : U0(); } };
      const done = () => { if (fin) return; fin = true; cancelAnimationFrame(raf); removeEventListener('pointerup', U0); removeEventListener('pointercancel', U0); removeEventListener('keydown', kd, true); removeEventListener('keyup', kd, true); setTimeout(res, TEST ? 1 : 750); };
      const tick = () => { const t = (performance.now() - t0) / 1000; num.textContent = t.toFixed(1); clk.classList.toggle('over', t > 1); if (up && performance.now() > up) { pap.classList.remove('on'); o.classList.remove('stay'); done(); return; } raf = requestAnimationFrame(tick); };
      function D0(e) { if (dn || up || fin) return; if (e && e.preventDefault) e.preventDefault(); dn = true; t0 = performance.now(); pap.classList.add('on'); o.classList.add('dn'); audio(); tick(); }
      function U0() { if (!dn || up) return; dn = false; const h = performance.now() - t0; up = performance.now() + Math.max(0, 1000 - h) + (+over) * 1000; if (+over) o.classList.add('stay'); }
      o.addEventListener('pointerdown', D0); addEventListener('pointerup', U0); addEventListener('pointercancel', U0); addEventListener('keydown', kd, true); addEventListener('keyup', kd, true); if (TEST) done();
    });
  },
  feather(a) {
    const n = +a, o = open('look dn', `<div class="pap on">${bird(n - 1, true)}</div><p class="hint">空いているところに、触れる。</p>`);
    return need(o, 'pointerdown').then(async () => { se('drop'); o.querySelector('.pap').innerHTML = bird(n); o.querySelector(`[data-k="${n}"]`).classList.add('new'); o.querySelector('.hint').textContent = ''; await sleep(2000); });
  },
  roll(a) {
    const o = open('roll', '<ol></ol>'), ol = o.querySelector('ol');
    return (async () => { for (const x of a.split('|')) { const k = x.indexOf('：'), n = x.slice(0, k), r = x.slice(k + 1); const li = $('li', '', `<button>${esc(n)}</button><span></span>`); ol.appendChild(li); li.scrollIntoView({ block: 'nearest' }); if (skip) await sleep(30); else await need(li.querySelector('button'), 'click'); se('tap'); li.className = 'ok'; await sleep(280); li.querySelector('span').textContent = r; logs.push([n, r]); if (r !== '……') se('drop'); else await sleep(500); await sleep(240); } await sleep(700); })();
  },
  best(a) {
    const [ng, ok, no, ttl] = a.split('|'), o = open('best', `<p>${esc(ttl || '返答を、選ぶ。')}</p><button class="ng">${esc(ng)}</button><button class="ok">${esc(ok)}</button><small></small>`);
    o.querySelector('.ng').onclick = e => { e.stopPropagation(); e.currentTarget.classList.add('off'); se('hit'); o.querySelector('small').textContent = no || '幸福度、マイナス〇・三の見込み。この返答は、推奨されません。'; };
    return need(o.querySelector('.ok'), 'click').then(() => se('on'));
  },
  table(a) { const [l, r] = a.split('|').map(x => { const k = x.indexOf('　'); return [x.slice(0, k), x.slice(k + 1)]; }); const o = ov.classList.contains('table') ? ov : open('table', ''); o.appendChild($('div', 'rw', `<div><small>${esc(l[0])}</small>${esc(l[1])}</div><div><small>${esc(r[0])}</small>${esc(r[1])}</div>`)); se('tap'); logs.push(['', l.join('　') + '　／　' + r.join('　'), 1]); return tapOr(3400).then(() => again('table')); },
  cut(a) { const [k, t] = a.split('|'), c = q('cutimg'), b = BG['cut_' + k] || BG[k] || {}; c.style.backgroundImage = b.img ? `url(${A}${b.img})` : 'none'; c.style.filter = b.f || ''; c.className = ''; void c.offsetWidth; c.className = 'on'; open('cut', `<p>${esc(t)}</p>`); logs.push(['', t, 1]); se('flash'); return tapOr(1500 + t.length * 85).then(() => { const n = peek(); if (!(n && n.o === 'cut')) c.className = ''; }); },
  del(a) {
    const L = a.split('|'), sp = x => (x.match(/[「『（]*[^][。、」』）]*/gu) || []).map(c => `<i>${esc(c)}</i>`).join(''), o = open('del', `<p class="hint">押すと、消える。</p><ul>${L.map(x => `<li><button>${sp(x)}</button></li>`).join('')}</ul><button class="rest" hidden>のこりを、まとめて消す</button>`); duck(.35);
    return new Promise(done => { let left = L.length; const bs = [...o.querySelectorAll('li button')], rs = o.querySelector('.rest'); rs.onclick = e => { e.stopPropagation(); rs.hidden = true; bs.filter(b => !b.classList.contains('gone')).forEach((b, k) => setTimeout(() => b.click(), k * 420)); }; bs.forEach(b => b.onclick = e => { e.stopPropagation(); if (b.classList.contains('gone')) return; se('gone'); [...b.children].forEach((c, k) => { c.style.transitionDelay = (Math.random() * .5 + k * .012) + 's'; }); b.classList.add('gone'); if (L.length - left === 3 && left > 2) rs.hidden = false; if (left < 2) rs.hidden = true; if (!--left) setTimeout(() => { duck(1); done(); }, TEST ? 2 : 1700); }); if (TEST) bs.forEach(b => b.click()); });
  },
  delfail(a) { const o = open('del one', `<ul><li><button>${(a.match(/[「『（]*[^][。、」』）]*/gu) || []).map(c => `<i>${esc(c)}</i>`).join('')}</button></li></ul>`), b = o.querySelector('button'); return need(b, 'click').then(async () => { se('gone'); b.classList.add('gone'); await sleep(1100); b.classList.remove('gone'); b.classList.add('back'); se('heart'); await sleep(1500); }); },
  towns(a) {
    const [d, n, t] = a.split('|'), o = open('towns', `<p class="hint">${'〇一二三四五六七八九'[+d]}日目</p><div class="gr"></div><p class="cap">${esc(t)}</p>`), ord = []; for (let k = 0; k < 412; k++) { const v = Math.sin(k * 91.7 + 3) * 1e4; ord.push([k === 411 ? -1 : k === 206 ? 9 : v - Math.floor(v), k]); } ord.sort((x, y) => x[0] - y[0]);
    const lit = new Set(ord.slice(0, +n).map(x => x[1])); let h = ''; for (let k = 0; k < 412; k++) h += `<i class="${lit.has(k) ? 'r' : 'w'}" style="animation-delay:${(k % 28) * 14 + Math.floor(k / 28) * 26}ms"></i>`; o.querySelector('.gr').innerHTML = h; logs.push(['', t, 1]); return sleep(700).then(() => tapOr(4600));
  },
  cells(a) {
    const o = ov.classList.contains('cells') ? ov : open('cells', ''); [...o.children].forEach(e => e.classList.add('old')); while (o.children.length > 4) o.firstChild.remove(); const r = $('div', 'cl', cells(a)); r.setAttribute('aria-label', a); o.appendChild(r); logs.push(['申告欄', a]);
    return (async () => { const n = [...a].length; for (let k = 0; k < n; k++) { r.children[k].classList.add('on'); if (!skip) { se('type'); await sleep(62); } } await tapOr(2300); again('cells'); })();
  },
  myline(a) {
    const o = open('my', `<p>${esc(a)}</p><input maxlength="14" aria-label="十四字までで書く"><div class="cl"></div><div class="bt"><button class="ok">書く</button><button class="lnk">書かない</button></div>`), ip = o.querySelector('input'), cl = o.querySelector('.cl'); ip.value = sv.my || ''; const val = () => [...ip.value.trim()].slice(0, 14).join('');
    const up = () => { cl.innerHTML = cells([...ip.value].slice(0, 14).join('')); [...cl.children].forEach(c => c.classList.add('on')); }; ip.oninput = up; up(); cl.onclick = () => ip.focus();
    return new Promise(done => { o.querySelector('.ok').onclick = e => { e.stopPropagation(); sv.my = val(); save(); se('key'); done(); }; o.querySelector('.lnk').onclick = e => { e.stopPropagation(); sv.my = ''; save(); done(); }; ip.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); o.querySelector('.ok').click(); } }; if (TEST) setTimeout(() => { ip.value = 'いやです'; o.querySelector('.ok').click(); }, 2); });
  },
  myshow() { if (!sv.my) return; const o = open('cells', `<p class="hint">それと、どこの町でもない、一行。</p><div class="cl">${cells(sv.my)}</div>`); o.querySelectorAll('i').forEach(c => c.classList.add('on')); return tapOr(3800); },
  roll17(a) { duck(.4); const o = open('seventeen', '<ol></ol>'), ol = o.firstChild; return (async () => { for (const x of a.split('|')) { const li = $('li', '', esc(x)); ol.appendChild(li); li.scrollIntoView({ block: 'nearest' }); logs.push(['', x]); await tapOr(1500); } await tapOr(3000); duck(1); })(); },
  feathers(a) {
    const o = open('fea', `<div class="pap on">${bird(37)}</div><p class="ln"></p><p class="sc"><b>0</b>秒</p>`), fs = [...o.querySelectorAll('.fe')], ln = o.querySelector('.ln'), sc = o.querySelector('.sc b'); fs.forEach(f => f.classList.add('off')); let k = 0;
    return (async () => { await sleep(700); for (const x of a.split('|')) { const c = x.indexOf(':'), n = +x.slice(0, c), t = x.slice(c + 1); while (k < n) { fs[k].classList.remove('off'); k++; sc.textContent = k * 2; if (!skip) { se('tap'); await sleep(150); } } ln.classList.remove('on'); void ln.offsetWidth; ln.textContent = t; ln.classList.add('on'); logs.push(['', t]); await tapOr(4200); } await sleep(900); })();
  },
  log(a) { const o = ov.classList.contains('flog') ? ov : open('flog', ''); return (async () => { for (const t of a.split('|')) { const p = $('p'); o.appendChild(p); logs.push(['', t, 1]); await typeSlow(p, t); await tapOr(1900); } again('log'); })(); },
  memorial(a) { duck(.35); const o = open('mem', ''); return (async () => { for (const t of a.split('|')) { const p = $('p', '', esc(t).replace(/^([^　]+)(　{2,})/, '<b>$1</b>').replace(/^　{3,}/, '<b></b>')); if (!p.querySelector('b')) p.className = 'nm'; o.appendChild(p); p.scrollIntoView({ block: 'nearest' }); logs.push(['', t, 1]); await tapOr(2200); } await tapOr(3400); duck(1); })(); },
  ten(a) {
    q('tm').textContent = '';
    const o = open('ten', '<p class="ck">六時二十九分　<b>五十</b>秒</p><div></div>'), ck = o.querySelector('b'), box = o.querySelector('div'), J = ['五十', '五十一', '五十二', '五十三', '五十四', '五十五', '五十六', '五十七', '五十八', '五十九'];
    return (async () => { let s = 0; await sleep(1200); for (const x of a.split('|')) { const c = x.indexOf(':'), n = +x.slice(0, c), t = x.slice(c + 1), nn = '〇一二三四'[n] + '秒'; box.appendChild($('p', '', `<b>${nn}</b>${esc(t)}`)); logs.push(['', nn + '　' + t, 1]); for (let k = 0; k < n; k++) { await sleep(1000); s++; if (s < 10) ck.textContent = J[s]; se('tap'); } } o.querySelector('.ck').textContent = '六時三十分'; await sleep(1100); })();
  },
  morning(a) {
    q('tm').textContent = ''; setBg('kitchen_dawn'); const p = open('morn', '<p></p>').firstChild; logs.push(['', a]);
    return (async () => { await sleep(1500); if (!TEST) { const v = mouths()[3]; if (!v.src.endsWith('ohayou.mp3')) v.src = S + 'ohayou.mp3'; v.volume = Math.min(1, cfg.voice / 100 + .05); v.play().catch(() => {}); } let k = 0; for (const x of a.match(/[^。、]+[。、]?」?/g) || [a]) { const s = $('span', '', esc(x)); p.appendChild(s); requestAnimationFrame(() => s.classList.add('on')); await sleep([1600, 1050, 1200][k++] || 900); } await tapOr(2800); })();
  },
  recv(a) { const b = open('recv', `<button>${esc(a || '受け取る')}</button>`).firstChild; return sleep(700).then(() => need(b, 'click')).then(() => { se('on'); b.classList.add('ok'); return sleep(1100); }); },
  countdark() { setBg('void', true); const o = open('dark', '<p></p>'), p = o.firstChild; return (async () => { await sleep(1600); for (const c of ['一', '二', '三']) { await need(o, 'pointerdown'); p.className = ''; void p.offsetWidth; p.textContent = c; p.className = 'on'; se('tap'); await sleep(850); } await sleep(700); })(); },
  board() { return board(); },
  choose(a, b) { const o = open('cho', b.opts.map((x, k) => `<button data-k="${k}">${esc(x.l)}</button>`).join('')); return new Promise(r => { o.querySelectorAll('button').forEach(e => e.onclick = v => { v.stopPropagation(); se('tap'); const x = b.opts[+e.dataset.k]; sub = x.b.slice(); logs.push(['', '▷ ' + x.l]); r(); }); if (TEST) setTimeout(() => o.firstChild.click(), 1); }); },
  end(a) { finish(a); return new Promise(() => {}); }
};

/* ---------- 操作 ---------- */
root.addEventListener('click', e => { if (e.target.closest('#menu,#panel,#title,#card') || root.classList.contains('hasov')) return; if (skip) { setSkip(false); return; } next(); });
addEventListener('keydown', e => { if (!playing || q('panel').className || root.classList.contains('hasov')) return; if ([' ', 'Enter', 'ArrowRight', 'ArrowDown'].includes(e.key)) { e.preventDefault(); if (q('card').className) q('card').click(); else next(); } else if (e.key === 'Escape') panel('set'); });
function toggleAuto() { auto = !auto; root.querySelector('[data-m=auto]').classList.toggle('on', auto); if (auto && playing && !typing && !busy) next(); }
function setSkip(v) { skip = v; root.querySelector('[data-m=skip]').classList.toggle('on', v); if (v && playing && !busy) { if (typing) typing(); else next(); } }
q('menu').addEventListener('click', e => { const m = e.target.dataset.m; if (!m) return; e.stopPropagation(); if (m === 'auto') toggleAuto(); else if (m === 'skip') setSkip(!skip); else panel(m); });
const erased = k => D.id === 'final' && sv.burnt && !sv.clear && k < 5;
function chapList() { return `<ol class="chap">${D.eps.map((e, k) => { const lock = k > sv.max && !sv.clear, gone = erased(k); return `<li><button data-e="${k}" ${gone || lock ? 'disabled' : ''}><em>${esc(e.no)}</em>${lock ? '――' : gone ? '<s>削除ずみ</s>' : esc(e.t) + `<small>${esc(e.s)}</small>`}</button></li>`; }).join('')}</ol>` + (D.id === 'final' && sv.clear ? '<p class="note">消えた章は、あなたが、覚えていた。</p>' : ''); }
function panel(m) {
  if (skip) setSkip(false); if (auto) toggleAuto(); const p = q('panel'); p.className = 'on ' + m; let h = '';
  if (m === 'log') h = '<h2>履歴</h2><div class="lg">' + logs.slice(-160).map(l => `<p${l[2] ? ' class="sys"' : ''}>${l[0] ? `<b>${esc(l[0])}</b>` : ''}${esc(l[1])}</p>`).join('') + '</div>';
  if (m === 'chap') h = '<h2>章</h2>' + chapList();
  if (m === 'set') h = '<h2>設定</h2>' + [['speed', '文字の速さ'], ['auto', 'オートの速さ'], ['bgm', '音楽'], ['se', '効果音'], ['voice', '声']].map(x => `<label>${x[1]}<input type="range" min="0" max="100" value="${cfg[x[0]]}" data-c="${x[0]}"></label>`).join('') + '<p class="lk"><button data-t>表紙へ戻る</button><a href="seikai-saga.html">サーガの地図へ</a></p>';
  p.innerHTML = `<div class="in">${h}<button class="x">閉じる</button></div>`; const lg = p.querySelector('.lg'); if (lg) lg.scrollTop = 9e9;
  p.onclick = e => { e.stopPropagation(); const b = e.target.closest('[data-e]'); if (b && !b.disabled) { p.className = ''; start(+b.dataset.e, 0); return; } if (e.target.dataset.t != null) { p.className = ''; title(); return; } if (e.target === p || e.target.classList.contains('x')) p.className = ''; };
  p.oninput = e => { const c = e.target.dataset.c; if (c) { cfg[c] = +e.target.value; write(LC, cfg); if (c === 'bgm' && bgmEl) { clearInterval(bgmEl._f); bgmEl.volume = bgmVol(); } } };
}
function title() {
  gen++; playing = false; clearTimeout(tid); if (typing) { typing(); clearTimeout(tid); } busy = false; clearTalk(); closeOv(); q('cutimg').className = ''; sprites = {}; layout(); q('tm').textContent = ''; OPS.hudoff(); q('card').className = ''; root.classList.add('attitle'); setBg(D.titleBg); setBgm(null); document.title = D.docTitle;
  const t = q('title'), can = sv.ep >= 0 && D.eps[sv.ep], g = read(LG, {}), warn = D.id === 'final' && !(g.case00 || g.case02 || g.case03 || g.case04 || g.case01_3);
  t.innerHTML = `<div class="tt"><small>${esc(D.no)}</small><h1>${D.h1}</h1><p>${esc(sv.clear && D.tagClear ? D.tagClear : D.tag)}</p></div><div class="tb">${can ? `<button data-g="c">つづきから<small>${esc(D.eps[sv.ep].t)}</small></button>` : ''}<button data-g="n">はじめから</button>${sv.max || sv.clear ? '<button data-g="s">章をえらぶ</button>' : ''}<a href="seikai-saga.html">サーガの地図へ</a>${warn ? '<p class="note">さきに、ほかの物語を読んでおくと、よく見えます。</p>' : ''}</div>`; t.className = 'on';
  t.onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; e.stopPropagation(); audio(); if (b.dataset.g === 'c') start(sv.ep, Math.max(0, sv.i - 1)); else if (b.dataset.g === 'n') start(0, 0); else panel('chap'); };
}
window.SAGA = { start, next, title, get state() { return { ep, i, playing, busy, clear: sv.clear, n: D.eps[ep] ? D.eps[ep].b.length : 0, bg: bgKey }; }, sv };
title(); const hm = location.hash.match(/[#&]ep=(\d+)(?:&at=(\d+))?/); if (hm && D.eps[+hm[1]]) start(+hm[1], +(hm[2] || 0));
})();
