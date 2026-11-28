// 手本の手: 遊び方の課題で、マウスの矢印・指・キー・コントローラーのボタンが「動かす → 押す」をやって見せる（文字の説明は出さない）。
// play(demo, device, where, { padLabel }): demo=[{act:'aim', col}|{act:'drop'}|{act:'rotate'}（つなぐ派）
//   | {act:'swap', x, row, grab}|{act:'raise', frames}（ならべる派）]、device='mouse'|'key'|'touch'|'pad'、
// where(col, row) → 画面の座標 {x, y}（col は列の番号、row は見える盤の上から 1 段目＝1。毎コマ呼ぶので窓の大きさが変わってもついてくる）。
// padLabel(name) → コントローラーのボタンの札の字（A・×など）。くり返し見せ、stop() で止める。
// once: 1 回だけ動いて消える（止まったときの手の影、2026-11-28）・faint: 薄く出す。play は 1 回分の秒を返す
const SPAWN_COL = 2;   // 組が出てくる列
const HOVER_ROW = 6;   // 手が動く高さ（盤の中ほど）
const LEAD = 0.35, TAIL = 0.9;
const DUR = { move: 1.0, key: 0.45, click: 0.5, flick: 0.55, drag: 1.1 };
// せり上げは盤の外の「押してる間 せり上げ」ボタン（タッチは画面の下、マウスは盤の下）。手本の指・矢印と丸はそのボタンの真ん中に置く
const RAISE_BTN = '#raiseBtn, #padN .wide';

const ICON = {
  mouse: '<svg viewBox="0 0 24 24" width="36" height="36" aria-hidden="true"><path d="M5 2.5l14.5 8.3-6.2 1.6-3.6 6.8z" fill="#fff" stroke="#140f26" stroke-width="1.7" stroke-linejoin="round"/></svg>',
  touch: '<svg viewBox="0 0 24 24" width="44" height="44" aria-hidden="true"><path d="M9 11V4.5a1.6 1.6 0 0 1 3.2 0V10l.1-1.3a1.5 1.5 0 0 1 3 .2v1.4l.1-.8a1.5 1.5 0 0 1 3 .3V15c0 3.6-2.4 6.5-6 6.5h-.6c-2 0-3.4-.9-4.5-2.5L4.4 14a1.5 1.5 0 0 1 2.4-1.8L9 14.5" fill="#fff" stroke="#140f26" stroke-width="1.5" stroke-linejoin="round"/></svg>',
};

function build(demo, device, padLabel) {
  const keyLike = device === 'key' || device === 'pad';
  const btn = (keyName, padName) => (device === 'pad' ? padLabel(padName) : keyName);
  const segs = [];
  let col = SPAWN_COL;
  for (const d of demo) {
    if (d.act === 'aim') {
      if (keyLike) {
        const glyph = d.col < col ? '←' : '→';
        for (let i = 1; i <= Math.abs(d.col - col); i++) segs.push({ kind: 'key', glyph, col: col + Math.sign(d.col - col) * i });
      } else segs.push({ kind: 'move', from: col, to: d.col });
      col = d.col;
    } else if (d.act === 'drop') {
      segs.push(keyLike ? { kind: 'key', glyph: '↑', col } : device === 'touch' ? { kind: 'flick', col } : { kind: 'click', col });
    } else if (d.act === 'rotate' || d.act === 'rotateL') {
      const left = d.act === 'rotateL';
      segs.push(keyLike ? { kind: 'key', glyph: left ? btn('Z', 'A') : btn('X', 'B'), col } : { kind: 'click', col, row: 1.5 });
    } else if (d.act === 'swap' || d.act === 'gapswap') {
      const from = d.grab === 'right' ? d.x + 1 : d.x, to = d.grab === 'right' ? d.x : d.x + 1;
      segs.push(keyLike ? { kind: 'key', glyph: btn('F', 'A'), col: d.x + 0.5, row: d.row } : { kind: 'drag', from, to, row: d.row });
    } else if (d.act === 'raise') {
      const dur = Math.max(0.9, (d.frames || 40) / 60);
      if (keyLike) segs.push({ kind: 'key', glyph: btn('G', 'RT'), col: 2.5, row: 12, dur });
      // マウスも、盤の下のボタンを左で押して見せる（右ボタンの長押しは気づかれなかった：2026-11-24）
      else segs.push({ kind: 'hold', icon: device, col: 2.5, row: device === 'touch' ? 13.3 : 12.4, dur, el: RAISE_BTN });
    }
  }
  return segs.map(s => ({ ...s, dur: s.dur ?? DUR[s.kind] }));
}

// u 秒目の手の様子 {col, row, press(0〜1), glyph, ring, icon}
function poseAt(segs, u) {
  let t = 0, col = SPAWN_COL;
  for (const s of segs) {
    if (u < t + s.dur) {
      const k = (u - t) / s.dur;
      if (s.kind === 'move') return { col: s.from + (s.to - s.from) * ease(k), row: HOVER_ROW, press: 0 };
      if (s.kind === 'flick') return { col: s.col, row: HOVER_ROW + 2.5 * ease(Math.min(1, k * 1.6)), press: k < 0.3 ? k / 0.3 : 1, ring: true };
      if (s.kind === 'key') return { col: s.col, row: s.row ?? HOVER_ROW, press: s.dur > 0.6 ? 1 : Math.sin(Math.PI * k), glyph: s.glyph };
      if (s.kind === 'drag') {
        const m = k < 0.2 ? 0 : k > 0.85 ? 1 : ease((k - 0.2) / 0.65);
        return { col: s.from + (s.to - s.from) * m, row: s.row, press: k < 0.12 ? k / 0.12 : k > 0.9 ? (1 - k) / 0.1 : 1, ring: true, ringCol: s.from };
      }
      if (s.kind === 'hold') return { col: s.col, row: s.row, press: 1, ring: true, icon: s.icon, el: s.el };
      return { col: s.col, row: s.row ?? HOVER_ROW, press: Math.sin(Math.PI * k), ring: true };
    }
    t += s.dur;
    col = s.kind === 'move' ? s.to : s.kind === 'drag' ? s.to : s.col;
  }
  const last = segs[segs.length - 1];
  return { col, row: last && last.kind === 'flick' ? HOVER_ROW + 2.5 : (last && last.row) || HOVER_ROW, press: 0, glyph: last && last.glyph, icon: last && last.icon };
}
const ease = k => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);

function elCenter(sel) {
  const e = [...document.querySelectorAll(sel)].find(x => x.offsetParent);
  if (!e) return null;
  const b = e.getBoundingClientRect();
  return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
}

export function createHand(el) {
  el.innerHTML = '<div class="hand-ring"></div><div class="hand-icon"></div>';
  const ring = el.querySelector('.hand-ring'), icon = el.querySelector('.hand-icon');
  let raf = 0, segs = [], total = 0, t0 = 0, device = 'mouse', where = null, once = false, peak = 1;

  function frame(now) {
    const cyc = LEAD + total + TAIL;
    if (once && (now - t0) / 1000 >= cyc) { stopNow(); return; }
    raf = requestAnimationFrame(frame);
    const u = ((now - t0) / 1000) % cyc - LEAD;
    if (u < 0 || u > total + TAIL * 0.6) { el.style.opacity = '0'; return; }
    const pose = poseAt(segs, Math.min(u, total));
    const fade = u > total ? 1 - (u - total) / (TAIL * 0.6) : Math.min(1, (u + LEAD) / LEAD);
    el.style.opacity = String(Math.max(0, fade) * peak);
    // 盤の外のボタンを指すときは、見えているそのボタンの真ん中（無ければ盤の座標）
    const at = pose.el ? elCenter(pose.el) : null;
    const p = at || where(pose.col, pose.row);
    if (!p) return;
    const sc = 1 - 0.16 * (pose.press || 0);
    if (device === 'key' || device === 'pad') {
      icon.className = `hand-icon key${device === 'pad' ? ' pad' : ''}`;
      icon.textContent = pose.glyph || '';
      icon.dataset.dev = '';
      const top = where(2.5, 0.2) || p;
      icon.style.transform = `translate(${top.x}px, ${top.y}px) translate(-50%, -100%) scale(${sc})`;
    } else {
      const name = pose.icon || device;
      icon.className = `hand-icon ${device}`;
      if (icon.dataset.dev !== name) { icon.innerHTML = ICON[name] || ICON.mouse; icon.dataset.dev = name; }
      const off = name === 'touch' ? '-35%, -10%' : '-12%, -8%';
      icon.style.transform = `translate(${p.x}px, ${p.y}px) translate(${off}) scale(${sc})`;
    }
    const r = at || where(pose.ringCol ?? pose.col, pose.row);
    ring.style.opacity = pose.ring || device === 'key' || device === 'pad' ? String(0.35 + 0.65 * (pose.press || 0)) : '0';
    if (r) ring.style.transform = `translate(${r.x}px, ${r.y}px) translate(-50%, -50%) scale(${0.7 + 0.5 * (pose.press || 0)})`;
  }

  function stopNow() { cancelAnimationFrame(raf); raf = 0; el.hidden = true; el.classList.remove('faint'); }

  return {
    play(demo, dev, whereFn, { padLabel = n => n, once: one = false, faint = false } = {}) {
      cancelAnimationFrame(raf);
      once = one; peak = faint ? 0.55 : 1;
      el.classList.toggle('faint', faint);
      device = ['touch', 'key', 'pad'].includes(dev) ? dev : 'mouse';
      segs = build(demo, device, padLabel);
      total = segs.reduce((s, x) => s + x.dur, 0);
      where = whereFn;
      icon.dataset.dev = '';
      t0 = performance.now();
      el.hidden = false;
      el.style.opacity = '0';
      raf = requestAnimationFrame(frame);
      return LEAD + total + TAIL;
    },
    stop: stopNow,
    get playing() { return raf !== 0 && !el.hidden; },
  };
}
