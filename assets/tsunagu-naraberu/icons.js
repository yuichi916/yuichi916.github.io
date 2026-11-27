// ボタンのアイコン（このゲームのために描いた SVG。記号の字や絵文字はアイコンに使わない：Playgama の要件 4.3.2）。
// 色は currentColor、線は丸い端。fillIcons(root) が [data-icon] のボタンの中身をその絵にする。
const svg = (body, { fill = false } = {}) =>
  `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

// 右回り: 中心 (12,12)・半径 7.5 の弧を 270 度、終わりに三角の矢じり。左回りは左右を写す
const ROT = '<path d="M15.75 18.5A7.5 7.5 0 1 1 18.5 8.25"/><path d="M19.9 10.6L20.4 5.6L15.6 8.4Z" fill="currentColor" stroke-width="1.4"/>';

export const ICONS = {
  pause: svg('<rect x="6.2" y="5" width="3.8" height="14" rx="1.3" fill="currentColor" stroke="none"/><rect x="14" y="5" width="3.8" height="14" rx="1.3" fill="currentColor" stroke="none"/>'),
  help: svg('<circle cx="12" cy="12" r="9.3"/><path d="M9.2 9.4a2.9 2.9 0 1 1 4 2.6c-.8.4-1.2 1-1.2 1.9v.5"/><circle cx="12" cy="17.3" r="1.15" fill="currentColor" stroke="none"/>'),
  soundOn: svg('<path d="M3.8 9.4h3.4l4.6-3.8v12.8l-4.6-3.8H3.8z" fill="currentColor"/><path d="M15.2 9.1a4 4 0 0 1 0 5.8"/><path d="M17.9 6.5a7.6 7.6 0 0 1 0 11"/>'),
  soundOff: svg('<path d="M3.8 9.4h3.4l4.6-3.8v12.8l-4.6-3.8H3.8z" fill="currentColor"/><path d="M15.6 9.4l5 5.2M20.6 9.4l-5 5.2"/>'),
  rotR: svg(ROT),
  rotL: svg(`<g transform="matrix(-1 0 0 1 24 0)">${ROT}</g>`),
  left: svg('<path d="M15 5l-7 7 7 7"/>'),
  right: svg('<path d="M9 5l7 7-7 7"/>'),
  down: svg('<path d="M5 9l7 7 7-7"/>'),
  hardDrop: svg('<path d="M6 4.5l6 6 6-6M6 10.5l6 6 6-6"/><path d="M5 20.3h14"/>'),
  film: svg('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M10.2 9.2l4.6 2.8-4.6 2.8z" fill="currentColor" stroke-width="1.4"/>'),
  gear: svg('<circle cx="12" cy="12" r="3"/><path d="M12 3v2.4M12 18.6V21M3 12h2.4M18.6 12H21M5.6 5.6l1.7 1.7M16.7 16.7l1.7 1.7M5.6 18.4l1.7-1.7M16.7 7.3l1.7-1.7"/><circle cx="12" cy="12" r="6.4"/>'),
  opt_sound: svg('<path d="M3.8 9.4h3.4l4.6-3.8v12.8l-4.6-3.8H3.8z" fill="currentColor"/><path d="M15.2 9.1a4 4 0 0 1 0 5.8"/>'),
  opt_view: svg('<rect x="3" y="5" width="18" height="13" rx="2"/><path d="M8 21h8"/>'),
  opt_play: svg('<path d="M7 7h10a5 5 0 0 1 5 5v1a4 4 0 0 1-7 2.6L14 14h-4l-1 1.6A4 4 0 0 1 2 13v-1a5 5 0 0 1 5-5z"/><path d="M7 10v4M5 12h4"/>'),
  opt_easy: svg('<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/><circle cx="9" cy="10" r="1" fill="currentColor"/><circle cx="15" cy="10" r="1" fill="currentColor"/>'),
  opt_data: svg('<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>'),
  globe: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.5 3.6 3.5 14.4 0 18M12 3c-3.5 3.6-3.5 14.4 0 18"/>'),
};

// root の中の [data-icon] の中身を絵にする（文字の中身は消える。名前は aria-label で持つ）
export function fillIcons(root = globalThis.document) {
  if (!root) return;
  for (const el of root.querySelectorAll('[data-icon]')) {
    const s = ICONS[el.dataset.icon];
    if (s) el.innerHTML = s;
  }
}

// ボタンの絵と名前を入れ替える（音の ON/OFF）
export function setIcon(el, name, label) {
  if (!el) return;
  el.dataset.icon = name;
  el.innerHTML = ICONS[name] || '';
  if (label) { el.setAttribute('aria-label', label); el.title = label; }
}
