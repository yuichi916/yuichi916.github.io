// コントローラーのボタンの絵の札。文の中の {A} {B} {X} {Y} {LB} {RB} {RT} {DPAD} {START} を札の HTML にする。
// Xbox 配置が基本。PlayStation のコントローラー（Gamepad.id に 054c などの印）なら ×○□△ の字にする。
const PS = /054c|playstation|dualshock|dualsense/i;
export const padKind = id => (PS.test(String(id || '')) ? 'ps' : 'xbox');

const LABEL = {
  xbox: { A: 'A', B: 'B', X: 'X', Y: 'Y', LB: 'LB', RB: 'RB', LT: 'LT', RT: 'RT', BACK: 'BACK', START: 'START', LS: 'LS', RS: 'RS', HOME: 'HOME', DPAD: '' },
  ps: { A: '×', B: '○', X: '□', Y: '△', LB: 'L1', RB: 'R1', LT: 'L2', RT: 'R2', BACK: 'CREATE', START: 'OPTIONS', LS: 'L3', RS: 'R3', HOME: 'PS', DPAD: '' },
};

export const glyphText = (name, kind = 'xbox') => (LABEL[kind] || LABEL.xbox)[name] ?? name;

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// 十字キーは小さな十字の絵（文字なし）
const DPAD_SVG = '<svg viewBox="0 0 24 24" width="1.1em" height="1.1em" aria-hidden="true"><path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z" fill="currentColor"/></svg>';

export function glyphHtml(text, kind = 'xbox') {
  const plain = String(text).replace(/<[^>]*>/g, '');
  return esc(plain).replace(/\{(A|B|X|Y|LB|RB|RT|DPAD|START)\}/g, (m, name) => {
    if (name === 'DPAD') return `<span class="pg pg-dpad">${DPAD_SVG}</span>`;
    return `<span class="pg pg-${name.toLowerCase()}">${esc(glyphText(name, kind))}</span>`;
  });
}
