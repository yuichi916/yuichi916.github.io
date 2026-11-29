// マウス・タッチ・キー。マウスはとらえない（高さをそのまま使う）。タッチとキーは動いた量をためる
(function (root) {
  'use strict';
  var K = root.K;
  var I = K.input = { acc: 0, moved: false, dir: 0, up: false, down: false, tapCb: null, keyCb: null, playing: false, scale: 1, lastY: null, tid: null, TOUCH: 1.5, absY: null, absNew: false, mY: null };
  var cv;
  // 画面上の高さ → 遊びの座標（960×540）
  function gameY(e) { var r = cv.getBoundingClientRect(); return r.height > 0 ? (e.clientY - r.top) * K.C.H / r.height : null; }
  I.attach = function (canvas) {
    cv = canvas;
    root.addEventListener('pointerdown', function (e) {
      I.lastType = e.pointerType;
      if (I.ignore && I.ignore(e.target)) return;
      if (e.pointerType !== 'mouse') { I.tid = e.pointerId; I.lastY = e.clientY; I.tdT = performance.now(); I.tdX = e.clientX; I.tdY = e.clientY; } else { var y = gameY(e); if (y != null) { I.absY = y; I.absNew = true; I.mY = y; } }
      if (I.tapCb) I.tapCb(e);
    });
    root.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'mouse') {
        I.lastType = 'mouse'; var y = gameY(e); if (y == null) return;
        if (I.playing && I.mY != null && Math.abs(y - I.mY) > 0.5) { I.acc += y - I.mY; I.moved = true; }
        I.mY = y; I.absY = y; I.absNew = true; return;
      }
      if (!I.playing) return;
      if (e.pointerId === I.tid && I.lastY != null) { I.acc += (e.clientY - I.lastY) / I.scale * I.TOUCH; I.lastY = e.clientY; I.moved = true; }
    });
    var up = function (e) { if (e.pointerId === I.tid) { var quick = e.type === 'pointerup' && I.tdT && performance.now() - I.tdT < 240 && Math.abs(e.clientX - I.tdX) < 14 && Math.abs(e.clientY - I.tdY) < 14; I.tid = null; I.lastY = null; I.tdT = 0; if (quick && I.tapUpCb && !(I.ignore && I.ignore(e.target))) I.tapUpCb(e); } };
    root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
    root.addEventListener('keydown', function (e) {
      var k = e.code;
      if (k === 'ArrowUp' || k === 'KeyW') { I.up = true; I.moved = true; I.lastType = 'key'; if (I.playing) e.preventDefault(); }
      else if (k === 'ArrowDown' || k === 'KeyS') { I.down = true; I.moved = true; I.lastType = 'key'; if (I.playing) e.preventDefault(); }
      else if (I.keyCb && !e.repeat) { if (I.keyCb(k)) e.preventDefault(); }
      I.dir = (I.down ? 1 : 0) - (I.up ? 1 : 0);
    });
    root.addEventListener('keyup', function (e) {
      var k = e.code; if (k === 'ArrowUp' || k === 'KeyW') I.up = false; else if (k === 'ArrowDown' || k === 'KeyS') I.down = false;
      I.dir = (I.down ? 1 : 0) - (I.up ? 1 : 0);
    });
    root.addEventListener('blur', function () { I.up = I.down = false; I.dir = 0; });
  };
  // 動いた量（タッチ・キー・終章で使う）
  I.take = function () { var a = I.acc; I.acc = 0; return a; };
  // マウスの高さ（遊びの中で点がついていく先）。動かしていなければ null
  I.mouse = function () { if (I.lastType !== 'mouse' || !I.absNew) return null; I.absNew = false; return I.absY; };
  // 前の版の名残り。とらえていたら放す
  I.unlock = function () { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); };
})(typeof window !== 'undefined' ? window : globalThis);
