/* Views Engineer — トップ・人類初の記録・作品一覧・プロフィールの共通スクリプト */
(function () {
  var d = document;
  if (/[?&]nofx=1/.test(location.search)) d.body.classList.add('nofx');
  var y = d.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();

  // 公開から30日以内の作品に NEW を出す（日付は台帳から。手で外す作業をなくす）
  var now = Date.now();
  d.querySelectorAll('[data-added]').forEach(function (el) {
    var t = Date.parse(el.getAttribute('data-added'));
    if (t && now - t < 30 * 864e5 && now - t > -864e5) el.classList.add('is-new');
  });

  // どの入口が押されたかを数える（GoatCounter のイベント）
  d.querySelectorAll('[data-start]').forEach(function (a) {
    a.addEventListener('click', function () {
      try {
        if (window.goatcounter && window.goatcounter.count) {
          window.goatcounter.count({ path: 'start/' + a.dataset.start, title: '入口: ' + a.dataset.start, event: true });
        }
      } catch (e) {}
    });
  });

  // いまいる段に印をつける（#で始まるナビだけ）
  var links = [].slice.call(d.querySelectorAll('[data-spy] a[href^="#"], #siteNav a[href^="#"]'));
  if ('IntersectionObserver' in window && links.length) {
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove('on'); });
        var a = byId[e.target.id];
        if (a) {
          a.classList.add('on');
          if (a.parentNode.scrollWidth > a.parentNode.clientWidth) a.parentNode.scrollLeft = a.offsetLeft - 16;
        }
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    Object.keys(byId).forEach(function (id) { var el = d.getElementById(id); if (el) io.observe(el); });
  }

  // 訪問者数（GoatCounter の合計）
  var v = d.getElementById('visitorCount');
  if (v && window.fetch) {
    fetch('https://viewsengineer.goatcounter.com/counter/TOTAL.json', { mode: 'cors' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j && j.count) v.textContent = j.count; })
      .catch(function () {});
  }
})();

/* 実績＋このごろの帯（.kgr）: きょう・きのうの赤ペンの印、数字の数え上げ → 判子 → 赤ペンの下線 */
(function () {
  var d = document;
  var bands = [].slice.call(d.querySelectorAll('.kgr'));
  if (!bands.length) return;
  function jst(off) { return new Date(Date.now() + 9 * 3600e3 + off * 864e5).toISOString().slice(0, 10); }
  var today = jst(0), yday = jst(-1);
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  bands.forEach(function (band) {
    band.querySelectorAll('[data-d]').forEach(function (el) {
      var x = el.getAttribute('data-d');
      if (x === today) el.classList.add('is-today');
      else if (x === yday) el.classList.add('is-yday');
    });
    if (reduce || !('IntersectionObserver' in window) || d.body.classList.contains('nofx')) return;
    var nums = [].slice.call(band.querySelectorAll('b[data-n]'));
    var stamps = [].slice.call(band.querySelectorAll('.kgr-stamp'));
    band.classList.add('anim');
    nums.forEach(function (b) { b.style.minWidth = b.offsetWidth + 'px'; });  // 数え上げで幅が動かないように
    function press() {
      stamps.forEach(function (s, i) {
        setTimeout(function () {
          s.classList.add('on');
          var li = s.closest('li');
          setTimeout(function () { if (li) li.classList.add('hit'); }, 150);
        }, 120 + i * 320);
      });
      setTimeout(function () { band.classList.add('drawn'); }, 200 + stamps.length * 320);
    }
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      var t0 = 0;
      (function step(ts) {
        if (!t0) t0 = ts;
        var p = Math.min(1, (ts - t0) / 1000), k = 1 - Math.pow(1 - p, 3);
        nums.forEach(function (b) { b.textContent = Math.round(+b.getAttribute('data-n') * k).toLocaleString('ja-JP'); });
        if (p < 1) requestAnimationFrame(step); else press();
      })(performance.now());
    }, { threshold: 0.3 });
    io.observe(band);
  });
})();
