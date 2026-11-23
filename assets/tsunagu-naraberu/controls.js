// 操作の設定画面: キーの割り当て（1P・2P）、連続移動の調整（DAS/ARR）、スマホの操作方式、振動。
// 変えたらすぐ settings に入れて保存し、onChange で入力に反映する。
import { ACTIONS, DEFAULTS, PAD_FIXED, rebind } from './settings.js';
import { t } from './i18n.js';
import { glyphText } from './padglyph.js';

// 操作に割り当てられるキー（文字・数字・矢印・テンキー・記号・Shift/Ctrl/Alt・Space）。P は一時停止、Backspace は取り消しと
// 「もどる」に使うので割り当てない。ブラウザが使うキー（全画面を抜けるキー・Tab・F キーなど）は一覧に入れない（Playgama の要件 1.5.2）
const BINDABLE = /^(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|Numpad[0-9A-Za-z]+|Space|Comma|Period|Slash|Semicolon|Quote|BracketLeft|BracketRight|Backslash|Minus|Equal|Backquote|IntlRo|IntlYen|(Shift|Control|Alt)(Left|Right))$/;
export function bindableKey(code) { return code !== 'KeyP' && BINDABLE.test(code); }

const label = a => t(`ctrl.${a}`);
const ARROW = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' };
const sec = (frames, digits) => t('unit.sec', { n: (frames / 60).toFixed(digits) });
const keyName = code => {
  if (ARROW[code]) return ARROW[code];
  const m = /^(Shift|Control|Alt|Meta)(Left|Right)$/.exec(code);
  if (m) return t('key.mod', { mod: m[1] === 'Control' ? 'Ctrl' : m[1], side: t(m[2] === 'Left' ? 'key.sideL' : 'key.sideR') });
  return code.replace(/^Key/, '').replace(/^Digit/, '').replace('Semicolon', ';').replace('Quote', "'").replace('Space', t('key.space'));
};

// コントローラーのボタン番号 → 札の名前（standard mapping）
const PAD_NAME = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'BACK', 'START', 'LS', 'RS', '↑', '↓', '←', '→', 'HOME'];
const PAD_ACTIONS = ['a', 'b', 'up'];
// 割り当て待ちで受けないボタン: B（もどる）と、固定の Start（一時停止）・十字キー（メニューの移動）
const PAD_RESERVED = new Set([1, ...PAD_FIXED]);

export function mountControls({ root, settings, save, onChange, mobile, padKindNow = () => 'xbox', getPads = () => (navigator.getGamepads ? [...navigator.getGamepads()] : []) }) {
  let waiting = null; // {player, action}
  let padWaiting = null; // 'a' | 'b' | 'up'
  let padRaf = 0, padSeen = new Set();

  const padLabel = i => glyphText(PAD_NAME[i] ?? String(i), padKindNow());

  function render() {
    const keys = settings.keys;
    const rows = ACTIONS.map(a => `<tr><th>${label(a)}</th>${['p1', 'p2'].map(p => {
      const w = waiting && waiting.player === p && waiting.action === a;
      return `<td><button type="button" data-bind="${p}:${a}" class="${w ? 'wait' : ''}">${w ? t('ctrl.wait') : keys[p][a].map(keyName).join(' / ') || t('ctrl.none')}</button></td>`;
    }).join('')}</tr>`).join('');
    const padRows = PAD_ACTIONS.map(a => {
      const w = padWaiting === a;
      // すぐ落とすは十字キー上がいつでも効くので、↑ のあとに足したボタンを並べる
      const list = (a === 'up' ? [12, ...settings.pad.up] : settings.pad[a]).map(padLabel).join(' / ');
      return `<tr><th>${t(`ctrl.pad.${a}`)}</th><td><button type="button" data-padbind="${a}" class="${w ? 'wait' : ''}">${w ? t('ctrl.pad.wait') : list}</button></td></tr>`;
    }).join('');
    const chip = (key, val, text) => `<button class="chip${settings[key] === val ? ' sel' : ''}" type="button" data-opt="${key}:${val}">${text}</button>`;
    root.innerHTML = `
      ${mobile ? '' : `<table class="ctable"><thead><tr><th></th><th>${t('ctrl.h.p1')}</th><th>${t('ctrl.h.p2')}</th></tr></thead><tbody>${rows}</tbody></table>
      <p class="keys" style="margin:0 0 12px">${t('ctrl.note')}</p>
      <table class="ctable"><thead><tr><th></th><th>${t('ctrl.pad')}</th></tr></thead><tbody>${padRows}</tbody></table>
      <p class="keys" style="margin:0 0 12px">${t('ctrl.pad.note')}</p>`}
      <div class="slider"><span>${t('ctrl.das')}</span><input type="range" min="4" max="20" step="1" value="${settings.das}" data-range="das"><b>${sec(settings.das, 2)}</b></div>
      <div class="slider"><span>${t('ctrl.arr')}</span><input type="range" min="1" max="6" step="1" value="${settings.arr}" data-range="arr"><b>${sec(settings.arr, 3)}</b></div>
      <div class="row" style="margin-top:12px"><label>${t('ctrl.touch')}</label>${chip('touch', 'gesture', t('ctrl.touch.gesture'))}${chip('touch', 'buttons', t('ctrl.touch.buttons'))}</div>
      <div class="row"><label>${t('ctrl.vibrate')}</label>${chip('vibrate', true, t('common.on'))}${chip('vibrate', false, t('common.off'))}</div>`;
  }

  // コントローラーの割り当て待ち: 次に押されたボタン（B・Start を除く）を、その操作だけに割り当てる（他の操作からは外す）
  function waitPad() {
    cancelAnimationFrame(padRaf);
    padSeen = new Set();
    for (const g of getPads()) if (g && g.buttons) g.buttons.forEach((b, i) => { if (b.pressed) padSeen.add(i); });
    const tick = () => {
      if (!padWaiting) return;
      for (const g of getPads()) {
        if (!g || !g.buttons) continue;
        for (let i = 0; i < g.buttons.length; i++) {
          const down = g.buttons[i].pressed || g.buttons[i].value > 0.5;
          if (!down) { padSeen.delete(i); continue; }
          if (padSeen.has(i) || PAD_RESERVED.has(i)) continue;
          for (const a of PAD_ACTIONS) settings.pad[a] = settings.pad[a].filter(n => n !== i);
          settings.pad[padWaiting] = [i];
          // 空になった操作は既定に戻す（ほかの操作が使っているボタンは除く）
          for (const a of PAD_ACTIONS) if (!settings.pad[a].length) {
            const used = new Set(PAD_ACTIONS.filter(x => x !== a).flatMap(x => settings.pad[x]));
            settings.pad[a] = DEFAULTS.pad[a].filter(n => !used.has(n));
          }
          padWaiting = null; save(); onChange(); render();
          return;
        }
      }
      padRaf = requestAnimationFrame(tick);
    };
    padRaf = requestAnimationFrame(tick);
  }

  root.addEventListener('click', e => {
    const pb = e.target.closest('[data-padbind]');
    if (pb) { waiting = null; padWaiting = pb.dataset.padbind; render(); waitPad(); return; }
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
    onChange();
    r.nextElementSibling.textContent = sec(+r.value, r.dataset.range === 'das' ? 2 : 3);
  });
  // 保存は離したときだけ（動かすたびに保存しない。Bridge の保存の回数を増やさない）
  root.addEventListener('change', e => { if (e.target.closest('[data-range]')) save(); });
  // 割り当て待ちのときに押したキーを取る。Backspace で取り消し、割り当てられないキーは無視して待ち続ける
  addEventListener('keydown', e => {
    if (!waiting) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.code !== 'Backspace') {
      if (!bindableKey(e.code)) return;
      rebind(settings.keys, waiting.player, waiting.action, e.code); save(); onChange();
    }
    waiting = null; render();
  }, true);

  return {
    render,
    resetDefaults() {
      const d = JSON.parse(JSON.stringify(DEFAULTS));
      settings.keys = d.keys; settings.das = d.das; settings.arr = d.arr; settings.touch = d.touch; settings.vibrate = d.vibrate; settings.pad = d.pad;
      save(); onChange(); render();
    },
    get waiting() { return waiting || padWaiting; },
    cancel() { if (waiting || padWaiting) { waiting = null; padWaiting = null; cancelAnimationFrame(padRaf); render(); } },
  };
}
