/* Bridge を初期化してからゲームを読む（Playgama SDK の必須手順 2）。4 秒で返事が無いとき・失敗したとき・
   その場で例外を出したときも、そのまま始める（読み込み画面で止めない）。build_playgama.py が index.html に inline で入れる */
var tnInit;
try {
  tnInit = window.bridge && window.bridge.initialize ? window.bridge.initialize() : null;
} catch (e) {
  tnInit = Promise.reject(e);
}
window.__tnBridgeInit = Promise.race([
  Promise.resolve(tnInit),
  new Promise(function (r) { setTimeout(r, 4000); })
]).catch(function (e) { console.warn('bridge', e); });
window.__tnBridgeInit.then(function () {
  var s = document.createElement('script'); s.type = 'module'; s.src = 'assets/tsunagu-naraberu/app.js'; document.body.appendChild(s);
});
