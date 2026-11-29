// オープニング（約 30 秒・いつでもとばせる）。題名の画面のボタンから流す（2026-11-29 から、はじめての人にも自動では流さない）
// 場面: あかね町の色の雨 → 浅葱町の色の潮 → 雲の穴をくぐって、空の向こうの逆さの町 → 空に映る影どうしが撃ち合う（影の形は、向こうの主人公と同じ） → あと十二段
// DOM と粒だけ（絵は bg/ と kv/）。粒は storyui の createRain を借りる。キーと押したときの扱いは呼ぶ側（app）
export const OPENING = [
  { id: 'rain', bg: ['akane_dusk'], ms: 6000, line: 'op.rain', fx: 'color' },
  { id: 'tide', bg: ['asagi_tide'], ms: 6000, line: 'op.tide', fx: 'tide' },
  { id: 'sky', bg: ['sky_break_asagi', 'sky_break_akane'], ms: 6500, line: 'op.sky', fx: 'light' },
  { id: 'duel', bg: ['gray_storm'], ms: 6500, line: 'op.duel', fx: 'gray' },
  { id: 'steps', bg: [], ms: 5000, line: 'op.steps', fx: 'light' },
];

const bgUrl = name => new URL(`./bg/${name}.webp`, import.meta.url).href;

// root: #opening（.opl が 2 枚・.opline・.opkv）。rain: createRain の戻り。t: 辞書。calm: 動きを減らすか。sfx(name)。onEnd(done: 最後まで見たか)
export function createOpening(root, { rain, t, calm = () => false, sfx = () => {}, onEnd = () => {} }) {
  const layers = [...root.querySelectorAll('.opl')], line = root.querySelector('.opline');
  let i = -1, live = false, timers = [];
  const later = (ms, f) => timers.push(setTimeout(f, ms));
  const clear = () => { for (const x of timers) clearTimeout(x); timers = []; };
  // 背景を 1 枚替える（2 枚の層を交互に使い、重ねて替える）
  function paint(name, anim) {
    const nx = layers.find(l => !l.classList.contains('on')) || layers[0];
    for (const l of layers) if (l !== nx) l.classList.remove('on');
    nx.style.backgroundImage = name ? `url("${bgUrl(name)}")` : 'none';
    nx.dataset.anim = '';
    void nx.offsetWidth;   // 同じ動きでも、はじめから
    nx.dataset.anim = anim;
    nx.classList.add('on');
  }
  function scene(k) {
    clear();
    if (k >= OPENING.length) { end(true); return; }
    i = k;
    const s = OPENING[k], ms = calm() ? Math.round(s.ms * 0.8) : s.ms;
    root.dataset.scene = s.id;
    root.style.setProperty('--ms', `${ms}ms`);
    paint(s.bg[0], s.id);
    if (s.bg[1]) later(Math.round(ms * 0.5), () => paint(s.bg[1], `${s.id}2`));   // 雲の穴をくぐって、向こう側へ
    rain.set(s.fx, s.fx === 'light' ? 0.6 : 1);
    line.textContent = t(s.line);
    line.classList.remove('on'); void line.offsetWidth; line.classList.add('on');
    if (s.id === 'duel') for (const at of [0.25, 0.5, 0.72]) later(Math.round(ms * at), () => { root.classList.remove('hit'); void root.offsetWidth; root.classList.add('hit'); sfx('break'); });
    if (s.id === 'steps') { later(Math.round(ms * 0.62), () => { root.classList.add('lit'); sfx('sparkle'); }); }
    later(ms, () => scene(k + 1));
  }
  function end(done) {
    if (!live) return;
    live = false; clear();
    rain.set('none');
    onEnd(done);
  }
  return {
    start() { live = true; root.classList.remove('lit', 'hit'); for (const l of layers) l.classList.remove('on'); scene(0); },
    next() { if (live) scene(i + 1); },
    skip() { end(false); },
    get live() { return live; },
    get scene() { return live ? OPENING[i].id : null; },
  };
}
