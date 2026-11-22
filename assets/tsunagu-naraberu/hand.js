// 手本の手: 遊び方の課題で、マウスの矢印・指・キーが「動かす → 押す」をやって見せる（文字は出さない）。
// play(demo, device, where): demo=[{act:'aim', col}|{act:'drop'}|{act:'rotate'}]、device='mouse'|'key'|'touch'、
// where(col, row) → 画面の座標 {x, y}（毎コマ呼ぶので、窓の大きさが変わっても盤についてくる）。くり返し見せ、stop() で止める
const SPAWN_COL = 2;   // 組が出てくる列
const HOVER_ROW = 6;   // 手が動く高さ（盤の中ほど）
const LEAD = 0.35, TAIL = 0.9;
const DUR = { move: 1.0, key: 0.45, click: 0.5, flick: 0.55 };

const ICON = {
  mouse: '<svg viewBox="0 0 24 24" width="36" height="36" aria-hidden="true"><path d="M5 2.5l14.5 8.3-6.2 1.6-3.6 6.8z" fill="#fff" stroke="#140f26" stroke-width="1.7" stroke-linejoin="round"/></svg>',
  touch: '<svg viewBox="0 0 24 24" width="44" height="44" aria-hidden="true"><path d="M9 11V4.5a1.6 1.6 0 0 1 3.2 0V10l.1-1.3a1.5 1.5 0 0 1 3 .2v1.4l.1-.8a1.5 1.5 0 0 1 3 .3V15c0 3.6-2.4 6.5-6 6.5h-.6c-2 0-3.4-.9-4.5-2.5L4.4 14a1.5 1.5 0 0 1 2.4-1.8L9 14.5" fill="#fff" stroke="#140f26" stroke-width="1.5" stroke-linejoin="round"/></svg>',
};

function build(demo, device) {
  const segs = [];
  let col = SPAWN_COL;
  for (const d of demo) {
    if (d.act === 'aim') {
      if (device === 'key') {
        const glyph = d.col < col ? '←' : '→';
        for (let i = 1; i <= Math.abs(d.col - col); i++) segs.push({ kind: 'key', glyph, col: col + Math.sign(d.col - col) * i });
      } else segs.push({ kind: 'move', from: col, to: d.col });
      col = d.col;
    } else if (d.act === 'drop') {
      segs.push(device === 'key' ? { kind: 'key', glyph: '↑', col } : device === 'touch' ? { kind: 'flick', col } : { kind: 'click', col });
    } else if (d.act === 'rotate') {
      segs.push(device === 'key' ? { kind: 'key', glyph: 'X', col } : { kind: 'click', col, row: 1.5 });
    }
  }
  return segs.map(s => ({ ...s, dur: DUR[s.kind] }));
}

// u 秒目の手の様子 {col, row, press(0〜1), glyph, ring}
function poseAt(segs, u) {
  let t = 0, col = SPAWN_COL;
  for (const s of segs) {
    if (u < t + s.dur) {
      const k = (u - t) / s.dur;
      if (s.kind === 'move') return { col: s.from + (s.to - s.from) * ease(k), row: HOVER_ROW, press: 0 };
      if (s.kind === 'flick') return { col: s.col, row: HOVER_ROW + 2.5 * ease(Math.min(1, k * 1.6)), press: k < 0.3 ? k / 0.3 : 1, ring: true };
      if (s.kind === 'key') return { col: s.col, row: HOVER_ROW, press: Math.sin(Math.PI * k), glyph: s.glyph };
      return { col: s.col, row: s.row ?? HOVER_ROW, press: Math.sin(Math.PI * k), ring: true };
    }
    t += s.dur;
    col = s.kind === 'move' ? s.to : s.col;
  }
  const last = segs[segs.length - 1];
  return { col, row: last && last.kind === 'flick' ? HOVER_ROW + 2.5 : (last && last.row) || HOVER_ROW, press: 0, glyph: last && last.glyph };
}
const ease = k => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);

export function createHand(el) {
  el.innerHTML = '<div class="hand-ring"></div><div class="hand-icon"></div>';
  const ring = el.querySelector('.hand-ring'), icon = el.querySelector('.hand-icon');
  let raf = 0, segs = [], total = 0, t0 = 0, device = 'mouse', where = null;

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const u = ((now - t0) / 1000) % (LEAD + total + TAIL) - LEAD;
    if (u < 0 || u > total + TAIL * 0.6) { el.style.opacity = '0'; return; }
    const pose = poseAt(segs, Math.min(u, total));
    const fade = u > total ? 1 - (u - total) / (TAIL * 0.6) : Math.min(1, (u + LEAD) / LEAD);
    el.style.opacity = String(Math.max(0, fade));
    const p = where(pose.col, pose.row);
    if (!p) return;
    const sc = 1 - 0.16 * (pose.press || 0);
    if (device === 'key') {
      icon.className = 'hand-icon key';
      icon.textContent = pose.glyph || '';
      const top = where(2.5, 0.2) || p;
      icon.style.transform = `translate(${top.x}px, ${top.y}px) translate(-50%, -100%) scale(${sc})`;
    } else {
      icon.className = `hand-icon ${device}`;
      if (icon.dataset.dev !== device) { icon.innerHTML = ICON[device]; icon.dataset.dev = device; }
      icon.style.transform = `translate(${p.x}px, ${p.y}px) translate(${device === 'touch' ? '-35%, -10%' : '-12%, -8%'}) scale(${sc})`;
    }
    const r = where(pose.col, device === 'key' ? HOVER_ROW : pose.row);
    ring.style.opacity = pose.ring || device === 'key' ? String(0.35 + 0.65 * (pose.press || 0)) : '0';
    if (r) ring.style.transform = `translate(${r.x}px, ${r.y}px) translate(-50%, -50%) scale(${0.7 + 0.5 * (pose.press || 0)})`;
  }

  return {
    play(demo, dev, whereFn) {
      cancelAnimationFrame(raf);
      device = dev === 'touch' || dev === 'key' ? dev : 'mouse';
      segs = build(demo, device);
      total = segs.reduce((s, x) => s + x.dur, 0);
      where = whereFn;
      icon.dataset.dev = '';
      t0 = performance.now();
      el.hidden = false;
      el.style.opacity = '0';
      raf = requestAnimationFrame(frame);
    },
    stop() { cancelAnimationFrame(raf); raf = 0; el.hidden = true; },
    get playing() { return raf !== 0 && !el.hidden; },
  };
}
