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
  // 起動前の HTML の絵（src を data-pgsrc にしてある）を読み、起動前の印（背景の絵の層を出さない・端末の字形）を外す。
  // 先読み（ゲームの module 全部と最初の画面の絵）も、初期化が終わってから入れる（Playgama の決まり: Bridge のあとでゲームを読む。2026-11-28）
  var imgs = document.querySelectorAll('img[data-pgsrc]');
  for (var j = 0; j < imgs.length; j++) { imgs[j].src = imgs[j].getAttribute('data-pgsrc'); imgs[j].removeAttribute('data-pgsrc'); }
  if (document.body.classList) document.body.classList.remove('preboot');
  var pre = window.__tnPre || [];
  for (var i = 0; i < pre.length; i++) {
    var l = document.createElement('link');
    if (/\.js$/.test(pre[i])) l.rel = 'modulepreload'; else { l.rel = 'preload'; l.as = 'image'; }
    l.href = pre[i];
    document.head.appendChild(l);
  }
  var s = document.createElement('script'); s.type = 'module'; s.src = 'assets/tsunagu-naraberu/app.js'; document.body.appendChild(s);
});
