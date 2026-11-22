// 操作の設定画面: キーの割り当て（1P・2P）、連続移動の調整（DAS/ARR）、スマホの操作方式、振動。
// 変えたらすぐ settings に入れて保存し、onChange で入力に反映する。
import { ACTIONS, DEFAULTS, rebind } from './settings.js';
import { t } from './i18n.js';

const label = a => t(`ctrl.${a}`);
const ARROW = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' };
const sec = (frames, digits) => t('unit.sec', { n: (frames / 60).toFixed(digits) });
const keyName = code => {
  if (ARROW[code]) return ARROW[code];
  const m = /^(Shift|Control|Alt|Meta)(Left|Right)$/.exec(code);
  if (m) return t('key.mod', { mod: m[1] === 'Control' ? 'Ctrl' : m[1], side: t(m[2] === 'Left' ? 'key.sideL' : 'key.sideR') });
  return code.replace(/^Key/, '').replace(/^Digit/, '').replace('Semicolon', ';').replace('Quote', "'").replace('Space', t('key.space'));
};

export function mountControls({ root, settings, save, onChange, mobile }) {
  let waiting = null; // {player, action}

  function render() {
    const keys = settings.keys;
    const rows = ACTIONS.map(a => `<tr><th>${label(a)}</th>${['p1', 'p2'].map(p => {
      const w = waiting && waiting.player === p && waiting.action === a;
      return `<td><button type="button" data-bind="${p}:${a}" class="${w ? 'wait' : ''}">${w ? t('ctrl.wait') : keys[p][a].map(keyName).join(' / ') || t('ctrl.none')}</button></td>`;
    }).join('')}</tr>`).join('');
    const chip = (key, val, text) => `<button class="chip${settings[key] === val ? ' sel' : ''}" type="button" data-opt="${key}:${val}">${text}</button>`;
    root.innerHTML = `
      ${mobile ? '' : `<table class="ctable"><thead><tr><th></th><th>${t('ctrl.h.p1')}</th><th>${t('ctrl.h.p2')}</th></tr></thead><tbody>${rows}</tbody></table>
      <p class="keys" style="margin:0 0 12px">${t('ctrl.note')}</p>`}
      <div class="slider"><span>${t('ctrl.das')}</span><input type="range" min="4" max="20" step="1" value="${settings.das}" data-range="das"><b>${sec(settings.das, 2)}</b></div>
      <div class="slider"><span>${t('ctrl.arr')}</span><input type="range" min="1" max="6" step="1" value="${settings.arr}" data-range="arr"><b>${sec(settings.arr, 3)}</b></div>
      <div class="row" style="margin-top:12px"><label>${t('ctrl.touch')}</label>${chip('touch', 'gesture', t('ctrl.touch.gesture'))}${chip('touch', 'buttons', t('ctrl.touch.buttons'))}</div>
      <div class="row"><label>${t('ctrl.vibrate')}</label>${chip('vibrate', true, t('common.on'))}${chip('vibrate', false, t('common.off'))}</div>`;
  }

  root.addEventListener('click', e => {
    const b = e.target.closest('[data-bind]');
    if (b) { const [player, action] = b.dataset.bind.split(':'); waiting = { player, action }; render(); return; }
    const o = e.target.closest('[data-opt]');
    if (o) {
      const [key, val] = o.dataset.opt.split(':');
      settings[key] = val === 'true' ? true : val === 'false' ? false : val;
      save(); onChange(); render();
    }
  });
  root.addEventListener('input', e => {
    const r = e.target.closest('[data-range]');
    if (!r) return;
    settings[r.dataset.range] = +r.value;
    save(); onChange();
    r.nextElementSibling.textContent = sec(+r.value, r.dataset.range === 'das' ? 2 : 3);
  });
  // 割り当て待ちのときに押したキーを取る（Esc で取り消し）
  addEventListener('keydown', e => {
    if (!waiting) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.code !== 'Escape') { rebind(settings.keys, waiting.player, waiting.action, e.code); save(); onChange(); }
    waiting = null; render();
  }, true);

  return {
    render,
    resetDefaults() {
      const d = JSON.parse(JSON.stringify(DEFAULTS));
      settings.keys = d.keys; settings.das = d.das; settings.arr = d.arr; settings.touch = d.touch; settings.vibrate = d.vibrate;
      save(); onChange(); render();
    },
    get waiting() { return waiting; },
    cancel() { if (waiting) { waiting = null; render(); } },
  };
}
