// 検証用のまねのコントローラー（e2e_m2a.py が add_init_script で読み込む）。navigator.getGamepads を差し替える。
// window.__fakePad.press(i) / release(i) / axis(i, v) / setId(id)、rumbles（振動の回数）
(() => {
  const buttons = Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 }));
  const pad = {
    id: 'Fake Xbox Controller (XInput STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', timestamp: 0,
    axes: [0, 0, 0, 0], buttons,
    vibrationActuator: { type: 'dual-rumble', playEffect() { window.__fakePad.rumbles++; return Promise.resolve('complete'); } },
  };
  window.__fakePad = {
    pad, rumbles: 0,
    press(i) { buttons[i].pressed = true; buttons[i].value = 1; pad.timestamp++; },
    release(i) { buttons[i].pressed = false; buttons[i].value = 0; pad.timestamp++; },
    axis(i, v) { pad.axes[i] = v; pad.timestamp++; },
    setId(id) { pad.id = id; },
  };
  navigator.getGamepads = () => [pad, null, null, null];
})();
