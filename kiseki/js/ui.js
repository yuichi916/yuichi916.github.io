// 画面の部品。遊びの画面の上に重ねる
(function (root) {
  'use strict';
  var K = root.K;
  var ui = K.ui = { el: null };
  ui.init = function () { ui.el = document.getElementById('ui'); };
  function h(tag, cls, txt, on) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (on) e.addEventListener('click', function (ev) { ev.stopPropagation(); if (e.blur) e.blur(); K.audio.init(); K.audio.ui && K.audio.ui(); on(ev); }); return e; }
  ui.h = h;
  ui.clear = function () { ui.el.textContent = ''; };
  ui.btn = function (label, on, cls) { return h('button', 'nb ' + (cls || ''), label, on); };
  ui.card = function (o) {
    var c = h('div', 'card ' + (o.cls || '')); c.style.setProperty('--r', (o.rot == null ? -0.8 : o.rot) + 'deg');
    c.appendChild(h('div', 'tape t1')); if (o.big) c.appendChild(h('div', 'title', o.big)); if (o.sub) c.appendChild(h('div', 'sub', o.sub));
    (o.rows || []).forEach(function (r) { c.appendChild(r); }); return c;
  };
  ui.show = function (node) { ui.clear(); ui.el.appendChild(node); };
  ui.row = function () { var d = h('div', 'row'), i; for (i = 0; i < arguments.length; i++) if (arguments[i]) d.appendChild(arguments[i]); return d; };
  ui.col = function () { var d = h('div', 'col'), i; for (i = 0; i < arguments.length; i++) if (arguments[i]) d.appendChild(arguments[i]); return d; };
  function canvas(cls, w, hh, k) { var c = h('canvas', cls); c.width = w * k; c.height = hh * k; c.style.width = w + 'px'; c.style.height = hh + 'px'; return c; }

  // --- 手描きの印のボタン（歯車・スピーカー・一時停止）。押す所は 68×68（800×450 の窓で 56px）、見える紙の札はその中 ---
  var SVGNS = 'http://www.w3.org/2000/svg';
  function wob(i, k) { return ((K.hash(i, k, 77) - 0.5) * 1.3).toFixed(2); }
  function gearD() { var d = '', i, n = 8, a, r, pts = []; for (i = 0; i < n; i++) { a = i / n * 6.2832; [[-0.2, 13.6], [-0.13, 19], [0.13, 19], [0.2, 13.6]].forEach(function (q, k) { r = q[1] + +wob(i * 4 + k, 3); pts.push([24 + Math.cos(a + q[0]) * r, 24 + Math.sin(a + q[0]) * r]); }); } pts.forEach(function (p, k) { d += (k ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }); return d + 'Z'; }
  var ICON = {
    gear: function () { return '<path d="' + gearD() + '" fill="#fbf6e8"/><path d="M24 18.2 q6.1 0.3 5.8 6 q-0.4 5.9 -6 5.6 q-5.6 -0.5 -5.5 -5.9 q0.3 -5.6 5.7 -5.7z"/>'; },
    sound: function () { return '<path d="M8.5 19.5 l7.2 -0.4 l9.6 -8.2 l0.5 26.4 l-9.8 -8 l-7.3 0.3 z" fill="#fbf6e8"/><path d="M30.5 18 q4.6 6.2 -0.2 12.4"/><path d="M34.6 13.2 q8.8 10.9 0.1 21.8"/>'; },
    mute: function () { return '<path d="M8.5 19.5 l7.2 -0.4 l9.6 -8.2 l0.5 26.4 l-9.8 -8 l-7.3 0.3 z" fill="#fbf6e8"/><path d="M31 18.6 l10.6 11.2 M41.4 18.2 l-10.2 11.8" stroke="#c23a28" stroke-width="3.6"/>'; },
    pause: function () { return '<path d="M18.6 13 q-0.6 11 -0.8 22.6" stroke-width="5"/><path d="M29.4 12.6 q0.7 11.4 0.5 22.8" stroke-width="5"/>'; }
  };
  ui.icon = function (kind) { var s = document.createElementNS(SVGNS, 'svg'); s.setAttribute('viewBox', '0 0 48 48'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'ic'); s.innerHTML = '<g fill="none" stroke="#22305c" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' + ICON[kind]() + '</g>'; return s; };
  ui.iconBtn = function (kind, label, on, cls) { var b = h('button', 'ib ' + (cls || ''), null, on); b.setAttribute('aria-label', label); b.title = label; b.appendChild(h('span', 'tab')); b.appendChild(ui.icon(kind)); return b; };
  ui.setIcon = function (b, kind) { var old = b.querySelector('svg'); if (old) b.replaceChild(ui.icon(kind), old); };
  // 音を消すボタン。自分で消したかは K.save.set.mute、配信先が消した時も消えた印にする
  function muted() { return !!(K.save.set && K.save.set.mute) || !!(K.PF && K.PF.platformMuted && K.PF.platformMuted()); }
  ui.muteBtn = function (cls) {
    var b = ui.iconBtn(muted() ? 'mute' : 'sound', K.T('音', 'Sound'), function () { var m = !K.save.set.mute; K.save.set.mute = m; K.store(); if (K.PF) K.PF.quiet('user', m); if (m && K.onMute) K.onMute(); ui.refreshMute(); }, 'mute ' + (cls || ''));
    return b;
  };
  ui.refreshMute = function () { var bs = document.querySelectorAll('.ib.mute'), i; for (i = 0; i < bs.length; i++) { ui.setIcon(bs[i], muted() ? 'mute' : 'sound'); bs[i].classList.toggle('off', muted()); } };
  ui.gearBtn = function (on, cls) { return ui.iconBtn('gear', K.t('settings'), on, 'gear ' + (cls || '')); };
  // 触る画面か（キーの説明を出すか）。CrazyGames は SDK の端末の形を使う
  ui.touch = function () { var d = K.PF && K.PF.device ? K.PF.device() : 'desktop'; return d === 'mobile' || d === 'tablet' || (K.input && K.input.lastType === 'touch'); };
  // 前の画面の札を、0.5 秒で薄くして消す（つなぎ）
  ui.leave = function () {
    if (!ui.el || !ui.el.firstChild) return; var w = ui.el.parentNode, d = h('div', 'ui-leave'), n;
    while ((n = ui.el.firstChild)) d.appendChild(n);
    w.appendChild(d); setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 650);
  };

  // --- 題名 ---
  ui.title = function (o) {
    var wrap = h('div', 'title-screen'), sp = h('div', 'title-menu');
    if (o.top) sp.style.top = o.top + 'px';
    if (o.canCont) sp.appendChild(ui.btn(K.t('cont'), o.onCont, 'big'));
    sp.appendChild(ui.btn(K.t('start'), o.onStart, o.canCont ? '' : 'big'));
    sp.appendChild(ui.btn(K.t('stages'), o.onStages));
    wrap.appendChild(sp);
    var ic = h('div', 'icons'); ic.appendChild(ui.muteBtn()); ic.appendChild(ui.gearBtn(o.onSettings)); wrap.appendChild(ic);
    if (K.TRIAL && !K.CH3) { var tr9 = h('div', 'title-trial', K.T('体験版（二章まで）', 'Free trial (Chapters 1–2)')); tr9.style.cssText = 'margin:14px 0 0 18px;font-size:15px;color:#b8341f;letter-spacing:.08em;transform:rotate(-2deg);white-space:nowrap'; sp.appendChild(tr9); } /* 題名のボタンの列の下（右下の操作の説明と重ならない） */
    var ft = h('div', 'title-foot'); if (ui.touch()) ft.appendChild(h('div', null, K.T('上下：画面を上下になぞる', 'Drag up or down to steer the dot'))); else { ft.appendChild(h('div', null, K.t('ctrl'))); ft.appendChild(h('div', null, K.T('P・スペース：一時停止　R：やり直す', 'P / Space: pause   R: retry'))); } wrap.appendChild(ft); ui.show(wrap);
  };
  // --- 画帖（面えらび） ---
  // スクラップ帳: 夜ごとに札の大きさ・傾き・貼り方を変える。まだの夜は、その夜の景色の鉛筆の下絵。済んだ夜は、自分の線の絵
  var STICK = ['tape', 'corners', 'clip', 'tape2', 'pin', 'corners', 'tape', 'clip', 'tape2', 'corners', 'pin', 'tape'];
  // 色の絵を、鉛筆の下絵の色にする（灰色にして紙の色へ寄せ、方眼をうすく引く）
  function pencilize(cx, w, hh) {
    try { var d = cx.getImageData(0, 0, w, hh), p = d.data, i; for (i = 0; i < p.length; i += 4) { var l = 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2], k = 0.5, v = l * (1 - k) + 238 * k; v = 238 - (238 - v) * 1.1; p[i] = v + 6; p[i + 1] = v + 2; p[i + 2] = v - 10; } cx.putImageData(d, 0, 0); } catch (e) { /* 絵が読めなければ、そのまま */ }
    cx.strokeStyle = 'rgba(120,160,205,0.22)'; cx.lineWidth = 1; for (var q = 1; q < 14; q++) { cx.beginPath(); cx.moveTo(q * w / 14, 0); cx.lineTo(q * w / 14, hh); cx.stroke(); if (q < 8) { cx.beginPath(); cx.moveTo(0, q * hh / 8); cx.lineTo(w, q * hh / 8); cx.stroke(); } }
  }
  // まだの評価の丸: 鉛筆でうすく描いた丸（はっきり見える濃さ）
  var EH = {}; function emptyHana(k) { if (EH[k]) return EH[k]; var c = document.createElement('canvas'); c.width = 96; c.height = 96; var x = c.getContext('2d'); x.scale(2, 2); x.strokeStyle = 'rgba(70,76,100,0.75)'; x.lineWidth = 2; x.lineCap = 'round'; x.beginPath(); for (var i = 0; i <= 26; i++) { var a = i / 24 * 6.2832 + k, r = 17 + (K.hash(i % 24, k, 61) - 0.5) * 1.6; if (i) x.lineTo(24 + Math.cos(a) * r, 24 + Math.sin(a) * r); else x.moveTo(24 + Math.cos(a) * r, 24 + Math.sin(a) * r); } x.stroke(); return (EH[k] = c.toDataURL()); }
  ui.select = function (o) {
    var wrap = h('div', 'sel'), CH = o.ch || 1, has2 = o.unlocked > (K.CH1N || 12);
    if (!has2) wrap.appendChild(h('div', 'sel-title', K.t('chapter')));
    else { var tabs = h('div', 'sel-title sel-tabs'); [[1, K.T('一章　線', 'Chapter 1: Line')], [2, K.T('二章　紙', 'Chapter 2: Paper')]].concat(K.CH3 && o.unlocked > (K.CH12N || 19) ? [[3, K.T('三章　空', 'Chapter 3: Sky')]] : []).forEach(function (q) { var tb = h('button', 'nb chtab' + (q[0] === CH ? ' on' : ''), q[1], q[0] === CH ? null : function () { if (o.onCh) o.onCh(q[0]); }); tabs.appendChild(tb); }); wrap.appendChild(tabs); }
    K.STAGES.forEach(function (st, i) {
      if ((st.ch || 1) !== CH) return; var li = CH === 3 ? i - (K.CH12N || 19) : CH === 2 ? i - (K.CH1N || 12) : i, nc = 4;
      var open = i < o.unlocked, best = K.save.best[st.id], col = li % nc, row = Math.floor(li / nc), j = function (k) { return K.hash(i, k, 19) - 0.5; };
      var cw = Math.round(168 + 24 * (j(1) + 0.5)), ch = Math.round(cw * (0.54 + 0.06 * j(2))), x = Math.round((CH >= 2 && row === 1 ? 167 : 56) + col * 222 + (196 - cw) / 2 + 14 * j(3)), y = Math.round((CH >= 2 ? 130 : 86) + row * (CH >= 2 ? 168 : 148) + (140 - ch - 30) / 2 + 8 * j(4));
      var b = h('button', 'pic ' + STICK[li % STICK.length] + (open ? '' : ' lock') + (best ? ' done' : ''), null, open ? function () { o.onPick(i); } : null); b.disabled = !open; b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.width = (cw + 8) + 'px'; b.style.height = (ch + 32) + 'px'; b.style.setProperty('--r', (j(5) * 7).toFixed(2) + 'deg');
      var cv = canvas('', cw, ch, 2), cx = cv.getContext('2d'), W2 = cw * 2, H2 = ch * 2; K.album.blank(cx, W2, H2); b.appendChild(cv); b.appendChild(h('i', 'stick'));
      b.appendChild(h('span', 'no', K.lang === 'en' ? String(li + 1) : K.NUM[li]));
      b.appendChild(h('span', 'nm', open ? (K.lang === 'en' ? st.name.en : st.name.ja) : '？')); var stw = h('span', 'st'); if (open) for (var q = 0; q < 3; q++) { var im = h('img', best && q < best.r ? 'on' : ''); im.src = best && q < best.r ? K.Scene.hanaURL(2) : emptyHana(q); im.alt = ''; stw.appendChild(im); } if (open && best && best.gold) { var gi9 = h('img', 'on gold'); gi9.src = K.Scene.hanaURL(3); gi9.alt = ''; gi9.title = K.T('ママの 金の はなまる', 'Mom\'s golden flower'); stw.appendChild(gi9); } b.appendChild(stw);
      wrap.appendChild(b);
      var pic = best && K.album.load(st.id); if (pic) { var im2 = new Image(); im2.onload = function () { cx.drawImage(im2, 0, 0, W2, H2); }; im2.src = pic; return; }
      K.album.thumb(st.theme, function (art) {
        cx.clearRect(0, 0, W2, H2); cx.fillStyle = '#f6efdd'; cx.fillRect(0, 0, W2, H2);
        if (best) { K.album.paint(cx, W2, H2, { theme: st.theme, art: art, trail: best.tr, lights: best.li }); return; }
        K.album.paint(cx, W2, H2, { theme: st.theme, art: art, trail: null, lights: null }); pencilize(cx, W2, H2);
        if (open) { cx.fillStyle = 'rgba(216,64,44,0.9)'; cx.beginPath(); cx.arc(W2 * 0.62, H2 * 0.55, 9, 0, 7); cx.fill(); }
      });
    });
    var bk = ui.btn(K.t('back'), o.onBack); bk.classList.add('tl'); wrap.appendChild(bk);
    if (o.onOp) { var op = ui.btn(K.T('はじまりを見る', 'Watch the opening'), o.onOp, 'small'); op.classList.add('tr'); wrap.appendChild(op); }
    ui.show(wrap);
  };
  // --- 一時停止・設定 ---
  ui.pause = function (o) {
    var gear = ui.gearBtn(o.onSettings), ic = ui.row(gear, ui.muteBtn()); ic.classList.add('icrow');
    ui.show(ui.card({ big: K.t('pause'), cls: 'pausec', rows: [ui.col(ui.btn(K.t('resume'), o.onResume, 'big'), o.onFlag ? ui.btn(K.t('retryFlag'), o.onFlag) : null, ui.btn(K.t('fromStart'), o.onRetry), o.onSkip ? ui.btn(K.T('このページは、あとまわし', 'Skip this page for now'), o.onSkip) : null, ui.btn(K.t('stages'), o.onStages)), ic] }));
  };
  // 手描きのつまみ: 鉛筆の線の上を、赤いインクの丸が動く（中身はふつうの range なので、キーでも動かせる）
  function slider(label, val, on) {
    var d = h('div', 'slide'); d.appendChild(h('span', null, label)); var box = h('div', 'knob'), r = h('input'), fill = h('i', 'fill'); r.type = 'range'; r.min = 0; r.max = 1; r.step = 0.05; r.value = val; r.setAttribute('aria-label', label);
    function paint() { fill.style.width = (+r.value * 100) + '%'; } r.addEventListener('input', function () { paint(); on(+r.value); }); paint();
    box.appendChild(fill); box.appendChild(r); d.appendChild(box); return d;
  }
  ui.settings = function (o) {
    var asked = false, langs = ui.row(); langs.classList.add('langs');
    // 言葉は、どちらもその言葉の名前で並べ、選んでいるほうに丸をつける（今の言葉を知らなくても選べる）
    [['en', 'English'], ['ja', '日本語']].forEach(function (L) { var b = ui.btn(L[1], function () { if (K.lang === L[0]) return; K.lang = L[0]; K.save.set.lang = K.lang; K.store(); document.documentElement.lang = K.lang; ui.settings(o); }, 'lang' + (K.lang === L[0] ? ' on' : '')); b.lang = L[0]; b.setAttribute('aria-pressed', K.lang === L[0] ? 'true' : 'false'); langs.appendChild(b); });
    var resetB = ui.btn(K.t('reset'), function () { if (!asked) { asked = true; resetB.textContent = K.t('resetAsk'); } else { K.clearSave(); K.store(); o.onReset(); } }, 'small');
    ui.show(ui.card({ big: K.t('settings'), cls: 'setc', rows: [slider(K.t('music'), K.save.set.bgm, function (v) { K.save.set.bgm = v; K.audio.setVol('bgm', v); K.store(); if (v <= 0.001 && K.onMute) K.onMute(); }), slider(K.t('sound'), K.save.set.sfx, function (v) { K.save.set.sfx = v; K.audio.setVol('sfx', v); K.store(); }), langs, ui.row(resetB, ui.muteBtn()), ui.row(ui.btn(K.t('back'), o.onBack, 'big'))] }));
  };
  // 描けなくなった時の札（黙って固まらない）
  ui.errorCard = function (o) {
    ui.show(ui.card({ big: K.T('うまく描けませんでした', 'Something went wrong'), sub: K.T('ここから続けられます。', 'You can carry on from here.'), rows: [ui.col(o.onRetry ? ui.btn(K.t('retry'), o.onRetry, 'big') : null, ui.btn(K.T('題名へ', 'Title screen'), o.onTitle, o.onRetry ? '' : 'big'))] }));
  };
  // --- 十二の文字 ---
  var KN = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']; K.KN = KN;
  // 鏡文字（7歳のミチの字）。日本語の i 番めを左右逆に描くか
  // 手で書いた「く」（筆の入り・角で細く・とめ）。左右を逆にして描くと、鏡文字の「く」に見える（記号の〉にしない）
  K.drawKu = function (x, fs) { var s = fs / 30, P = [[5.6, -13.4], [2.9, -9.9], [-0.9, -5.9], [-5.2, -1.9], [-2.4, 2.2], [1.9, 7.0], [5.2, 12.8]], W9 = [3.3, 2.7, 2.0, 1.25, 1.9, 2.4, 3.1], L = [], R = [], i; for (i = 0; i < P.length; i++) { var a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d * W9[i] * s, ny = dx / d * W9[i] * s; L.push([P[i][0] * s + nx, P[i][1] * s + ny]); R.push([P[i][0] * s - nx, P[i][1] * s - ny]); }
    x.beginPath(); x.moveTo((L[0][0] + R[0][0]) / 2 + 1.2 * s, (L[0][1] + R[0][1]) / 2 - 1.4 * s); x.lineTo(L[0][0], L[0][1]); for (i = 1; i < L.length; i++) x.quadraticCurveTo(L[i - 1][0], L[i - 1][1], (L[i - 1][0] + L[i][0]) / 2, (L[i - 1][1] + L[i][1]) / 2); x.lineTo(L[L.length - 1][0], L[L.length - 1][1]); x.quadraticCurveTo(P[6][0] * s + 2.6 * s, P[6][1] * s + 1.2 * s, R[R.length - 1][0], R[R.length - 1][1]); for (i = R.length - 2; i >= 0; i--) x.quadraticCurveTo(R[i + 1][0], R[i + 1][1], (R[i + 1][0] + R[i][0]) / 2, (R[i + 1][1] + R[i][1]) / 2); x.lineTo(R[0][0], R[0][1]); x.closePath(); x.fill(); };
  K.msgMirror = function (i) { return K.lang !== 'en' && !!K.MSG.mirror && K.MSG.mirror.indexOf(i) >= 0; };
  // n: 届いた数。o: {w 一ます, pop いま届いた番号, t その経過秒}
  K.msgRow = function (x, px, py, n, o) {
    o = o || {}; var en = K.lang === 'en', M = en ? K.MSG.en : K.MSG.ja, w = o.w || 30, i, cx = px, cy = py, gap = o.gap || 4; x.save(); x.textBaseline = 'middle'; x.textAlign = 'center';
    for (i = 0; i < 12; i++) {
      var fs = en ? w * 0.56 : w * 0.8; x.font = fs + 'px ' + K.FONT.hand; var ww = en ? Math.max(w * 1.1, x.measureText(M[i]).width + w * 0.4) : w; if (en && i === 6) { cx = px; cy = py + w + gap; }
      x.fillStyle = i < n ? 'rgba(255,250,234,0.95)' : 'rgba(255,252,242,0.5)'; x.fillRect(cx, cy, ww, w); x.strokeStyle = i < n ? 'rgba(194,58,40,0.9)' : 'rgba(90,96,130,0.42)'; x.lineWidth = 1.3; if (i >= n) x.setLineDash([3, 3]); x.strokeRect(cx + 0.5, cy + 0.5, ww - 1, w - 1); x.setLineDash([]);
      if (i < n) { var sc = 1; if (o.pop === i && o.t != null) { var f = Math.min(1, o.t / 0.45); sc = 1 + (1 - f) * (1 - f) * 1.8; x.globalAlpha = Math.min(1, o.t / 0.15); } x.save(); x.translate(cx + ww / 2, cy + w / 2 + 1); x.scale(K.msgMirror(i) ? -sc : sc, sc); x.fillStyle = o.pop === i ? '#c23a28' : '#22305c'; if (K.msgMirror(i) && M[i] === 'く') K.drawKu(x, fs); else x.fillText(M[i], 0, 0); x.restore(); x.globalAlpha = 1; }
      cx += ww + gap;
    }
    x.restore();
  };
  // なぞった線の小さな絵（40×20）。f は図鑑の線の形（u: 0〜1 → 高さ）。なぞれた線は青えんぴつ、なぞれなかった線は灰色の点線
  function trGlyph(x, f, ok, grade) {
    var N = 32, i, p = [], lo = 1e9, hi = -1e9, v; for (i = 0; i <= N; i++) { v = +f(0.002 + 0.996 * i / N); if (!isFinite(v)) v = 0; p.push(v); lo = Math.min(lo, v); hi = Math.max(hi, v); }
    var sp = Math.max(0.2, hi - lo); x.setTransform(2, 0, 0, 2, 0, 0); x.clearRect(0, 0, 46, 20); x.lineCap = 'round'; x.lineJoin = 'round';
    x.strokeStyle = ok ? '#2560a8' : 'rgba(90,96,130,0.55)'; x.lineWidth = ok ? 1.9 : 1.4; if (!ok) x.setLineDash([2.4, 2.8]);
    x.beginPath(); for (i = 0; i <= N; i++) { var px = 3 + 31 * i / N, py = 16.5 - 13 * (p[i] - lo) / sp + (ok ? (K.hash(i, 5, 83) - 0.5) * 0.5 : 0); if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.stroke(); x.setLineDash([]);
    if (ok && grade >= 2) { x.strokeStyle = 'rgba(200,52,36,0.9)'; x.lineWidth = 1.2; x.beginPath(); for (i = 0; i <= 26; i++) { var a = i / 26 * 6.2832 * 1.6, r = 0.9 + i * 0.13; x.lineTo(40.5 + Math.cos(a) * r, 11 + Math.sin(a) * r); } x.stroke(); }
  }
  // 絵日記が窓（960×540 の紙）からはみ出さないように: 線の名前の列は字を小さく、全体は縦に縮める
  function fitCard(wrap, sheet, tl, row) {
    if (tl) { var fs = 17; tl.style.fontSize = ''; tl.classList.remove('two'); while (tl.scrollWidth > tl.clientWidth + 1 && fs > 14) { fs -= 0.5; tl.style.fontSize = fs + 'px'; } if (tl.scrollWidth > tl.clientWidth + 1) tl.classList.add('two'); }
    var inner = wrap.querySelector('.rc'); if (!inner) { inner = h('div', 'rc'); while (wrap.firstChild) inner.appendChild(wrap.firstChild); wrap.appendChild(inner); }
    var pt = parseFloat(getComputedStyle(wrap).paddingTop) || 0, room = 536 - pt, need = inner.offsetHeight;
    inner.style.transform = need > room ? 'scale(' + (room / need).toFixed(4) + ')' : '';
  }
  // --- クリア: ミチの絵日記 ---
  ui.clearCard = function (o) {
    var W = 660, H = 214, wrap = h('div', 'result'), sheet = h('div', 'sheet diary'), cv = canvas('', W, H, 2), cx = cv.getContext('2d'), st = o.stage, t0 = performance.now(), i, si = o.si, first = o.first, done = false, left = false, en = K.lang === 'en';
    wrap.style.paddingTop = '22px'; var head = h('div', 'r-head'); head.appendChild(h('b', null, K.T(st.name.ja, st.name.en))); head.appendChild(h('span', null, K.T(st.when.ja, st.when.en))); head.appendChild(h('span', 'tune', '♪ ' + K.T(st.tune.ja, st.tune.en))); sheet.appendChild(head);
    var pic = h('div', 'r-pic'); pic.appendChild(cv); sheet.appendChild(pic);
    // 赤ペンの「てん」: てんが、その夜につけた点数（せん・あかり・ぶじ・げいじゅつ 25 点ずつ）。絵ができあがると数が上がり、しるしが一つずつ押される
    var gd = o.grade, ptB = null;
    if (gd) { sheet.classList.add('pt'); var pt = h('div', 'r-pt'), pn = h('div', 'pn'); ptB = h('b', null, '0'); pn.appendChild(ptB); pn.appendChild(h('span', null, K.T('てん', '/100'))); pt.appendChild(pn); var pg = h('div', 'pg');
      // 五つのしるし（指やマウスを置くと、何を見ているかが出る）
      [['sen', 'せん', 'Line', 'えんぴつの線を、なぞれたか', 'How well you traced the pencil lines'], (st.ch === 2 ? ['akari', 'いき', 'Breath', '光で 息を ととのえた数', 'How many lights helped her breathe'] : ['akari', 'あかり', 'Light', '旅人が ひろった 光の数', 'How many lights she picked up']), ['buji', 'ぶじ', 'Safe', 'ぶつからずに 行けたか', 'Getting through without a bump'], ['art', 'げいじゅつ', 'Art', '線の 大きさと、くねくね', 'How big and lively your line is'], ['maki', 'まきもどし', 'Rewind', '紙を 巻き戻さずに 行けたか（' + (gd.rw || 0) + ' かい）', 'Finishing without rewinding (' + (gd.rw || 0) + ')']].forEach(function (c) { var m = K.gradeMark(gd[c[0]]), it = h('span', 'pm'), mk = h('i', 'mk m' + m); if (m === 2) mk.style.backgroundImage = 'url(' + K.Scene.hanaURL(2) + ')'; it.title = K.T(c[3], c[4]); it.appendChild(document.createTextNode(K.T(c[1], c[2]))); it.appendChild(mk); pg.appendChild(it); }); pic.appendChild(pt); }
    else { var hana = h('div', 'r-hana'); for (i = 0; i < 3; i++) { var im = h('img', i < o.rating ? 'on' : ''); im.src = K.Scene.hanaURL(i < o.rating ? 2 : 0); hana.appendChild(im); } sheet.appendChild(hana); }
    // その夜の線の話は一行だけ（長い説明は書かない）
    sheet.appendChild(h('div', 'r-fact', K.T(st.fact.ja, st.fact.en)));
    // ママの 金の はなまる（光を ぜんぶ・まきもどし なし・ぶつからずに）。もらった時は いわう。まだなら、足りない所だけを 一行で
    if (o.starN != null) { var gl9 = h('div', 'r-fact'); gl9.style.color = '#9a6a08'; var gim = h('img'); gim.src = K.Scene.hanaURL(o.goldNow || o.goldHad ? 3 : 0); gim.alt = ''; gim.style.cssText = 'height:22px;vertical-align:middle;margin-right:6px'; gl9.appendChild(gim);
      var need = []; if (o.gotN < o.starN) need.push(st.ch === 2 ? K.T('シャボン玉 あと ' + (o.starN - o.gotN), (o.starN - o.gotN) + ' more bubbles') : K.T('光 あと ' + (o.starN - o.gotN), (o.starN - o.gotN) + ' more lights')); if (o.rwN) need.push(K.T('まきもどし なしで', 'no rewinds')); if (o.hitN) need.push(K.T('ぶつからずに', 'no bumps'));
      gl9.appendChild(document.createTextNode(o.goldNow && !o.goldHad ? K.T('ママの 金の はなまる！', 'Mom\'s golden flower!') : o.goldHad || o.goldNow ? K.T('金の はなまる、もらったページ', 'Golden flower: earned') : K.T('金の はなまるまで: ', 'Golden flower: ') + need.join(K.T(' ・ ', ', ')))); sheet.appendChild(gl9); }
    // スタートとゴールの記録（ロケットスタート・ゴールの決め方と はやさと 位。ベストを こえたら赤で）
    if (o.run && (o.run.goal || o.run.rocket)) { var g9 = o.run.goal, pb = o.runBest, RK = { 3: ['金', 'Gold'], 2: ['銀', 'Silver'], 1: ['銅', 'Bronze'] }, KD = { dive: ['とびこみ', 'diving'], dash: ['かけぬけ', 'dash'], run: ['かけこみ', 'running'], walk: ['ふつう', 'walking'] }, nb = g9 && (!pb || g9.rank > (pb.rank || 0) || (g9.rank === pb.rank && g9.v > (+pb.v || 0) + 0.004)), ps = [], rr9 = h('div', 'r-run');
      if (o.run.rocket) ps.push(K.T('ロケットスタート', 'Rocket start'));
      if (g9) ps.push(K.T('ゴール ' + KD[g9.kind][0] + ' ×' + g9.v.toFixed(2) + '（' + RK[g9.rank][0] + '）', 'Finish: ' + KD[g9.kind][1] + ' ×' + g9.v.toFixed(2) + ' (' + RK[g9.rank][1] + ')'));
      rr9.textContent = ps.join(K.T('　／　', ' / ')); if (nb) { var nb9 = h('b', null, K.T('　ベスト更新！', '  New best!')); nb9.style.color = '#d8402c'; rr9.appendChild(nb9); }
      rr9.style.cssText = 'font-size:14px;color:#8a4a12;margin:2px 0 0;text-align:center;'; sheet.appendChild(rr9); }
    // なぞった線: 文は書かず、線の形の小さな絵と名前を一列に。なぞれた線は青えんぴつ（よくできたら赤い花まる）、なぞれなかった線は点線。豆知識は、指やマウスを置くと出る
    var trs = (o.traces || []).filter(function (q) { return K.TRACES[q.id]; });
    if (trs.length) { var tl = h('div', 'r-trs'); tl.appendChild(h('span', 'lab', K.T('なぞった線', 'Lines traced'))); trs.forEach(function (q) { var tq = K.TRACES[q.id], ok = q.st === 2, ch = h('span', ok ? 'chip' : 'chip miss'), g = canvas('', q.st === 2 && q.grade >= 2 ? 46 : 38, 20, 2); trGlyph(g.getContext('2d'), tq.f, ok, q.grade); ch.appendChild(g); ch.appendChild(h('span', null, K.T(tq.name.ja, tq.name.en))); if (tq.fact) ch.title = K.T(tq.fact.ja, tq.fact.en); tl.appendChild(ch); }); tl.className = 'r-trs onpic'; pic.appendChild(tl); }
    // てんの ひとこと: いちばん低い所を、どうすれば上げられるか（赤ペンで一行。点数がそろってから書かれる）
    var hn = gd && K.gradeHint ? K.gradeHint(gd) : null, hnE = hn ? h('div', 'r-hint' + (hn.k ? '' : ' all'), K.T(hn.t[0], hn.t[1])) : null; 
    // シール帳: その夜のシール（もらっていなければ、えんぴつの点線だけ）と、見つけた猫のシール。絵日記の角に貼る
    var c2 = (st.ch || 1) === 2, night = +st.id, sv = K.save.stk || { got: [], cats: [] }, hasS = !!st.stk, gotS = hasS && (sv.got || []).indexOf(night) >= 0, gotC = !!st.cat && (sv.cats || []).indexOf(night) >= 0, scv = null, sx9 = null;
    if (hasS || gotC) { scv = canvas('stk', 124, 124, 2); scv.style.position = 'absolute'; scv.style.right = '-34px'; scv.style.top = '-16px'; scv.style.pointerEvents = 'none'; pic.appendChild(scv); sx9 = scv.getContext('2d'); }
    function drawStk(t) {
      if (!sx9) return; sx9.setTransform(2, 0, 0, 2, 0, 0); sx9.clearRect(0, 0, 124, 124); var k = first ? K.clamp((t - 2.45) / 0.32, 0, 1) : 1, kc = first ? K.clamp((t - 2.85) / 0.3, 0, 1) : 1;
      if (gotS) { if (k > 0) { sx9.globalAlpha = Math.min(1, k * 3); K.Scene.putStk(sx9, st.stk, 56, 56, 62 * (1 + (1 - k) * 1.3), -0.16 + (1 - k) * 0.6); sx9.globalAlpha = 1; } }
      else if (hasS) { sx9.save(); sx9.strokeStyle = 'rgba(90,96,130,0.42)'; sx9.lineWidth = 1.4; sx9.setLineDash([3, 4]); sx9.beginPath(); for (var q = 0; q <= 24; q++) { var a = q / 24 * 6.2832, rr = 23 + (K.hash(q % 24, 2, 41) - 0.5) * 2.4; if (q) sx9.lineTo(58 + Math.cos(a) * rr, 54 + Math.sin(a) * rr); else sx9.moveTo(58 + rr, 54); } sx9.stroke(); sx9.restore(); }
      if (gotC && kc > 0) { sx9.globalAlpha = Math.min(1, kc * 3); K.Scene.putStk(sx9, 'cat', 98, 94, 34 * (1 + (1 - kc) * 1.3), 0.32); sx9.globalAlpha = 1; }
    }
    var dia = h('div', 'r-diary', ''); sheet.appendChild(dia); var rq = (K.REPLY && K.REPLY[st.id]) || (K.REPLY2 && K.REPLY2[st.id]), rp = rq ? h('div', 'r-reply', K.T(rq[0], rq[1])) : null; if (rp) sheet.appendChild(rp); if ((typeof pg !== 'undefined' && pg) || hnE) { var grd = h('div', 'r-grade'); if (typeof pg !== 'undefined' && pg) { pg.className = 'pg r-marks'; grd.appendChild(pg); } if (hnE) grd.appendChild(hnE); sheet.appendChild(grd); } var mcv = canvas('msg', 470, en ? 66 : 36, 2), mx = mcv.getContext('2d'); var lrow = h('div', 'r-letters'); lrow.appendChild(mcv); var cnt = h('div', 'r-count', ''); lrow.appendChild(cnt); sheet.appendChild(lrow); wrap.appendChild(sheet);
    function typed(n) { dia.textContent = ''; dia.appendChild(document.createTextNode(text.slice(0, n))); if (n < text.length) dia.appendChild(h('span', 'rest', text.slice(n))); }
    if (c2) lrow.style.display = 'none';
    function msg(n, pop, t) { if (c2) return; mx.setTransform(2, 0, 0, 2, 0, 0); mx.clearRect(0, 0, 470, 70); K.msgRow(mx, 1, 1, n, { w: en ? 28 : 34, pop: pop, t: t, gap: en ? 3 : 4 }); }
    function keep() { if (!done) { done = true; if (K.album.paintGL(cx, W * 2, H * 2, { stage: st, theme: o.theme, trail: o.trail, lights: o.lights, prog: 1, t: 2 })) K.album.keep(st.id, cv); } }
    function go(f) { return function () { if (left) return; left = true; keep(); f(); }; }
    var nextB = ui.btn(c2 ? K.T('つぎのページへ', 'Next page') : K.T('つぎの夜へ', 'Next night'), go(o.onNext), 'big next'), bar = h('i', 'fill'); nextB.appendChild(bar); var tz = o.next ? h('div', 'teaser', K.T((c2 ? 'つぎのページ　' : 'つぎの夜　') + o.next.name.ja + '　― ' + o.next.hook.ja, 'Next: ' + o.next.name.en + ' — ' + o.next.hook.en)) : null;
    var row = ui.row(ui.btn(K.t('again'), go(o.onAgain)), ui.btn(K.t('stages'), go(o.onStages)), nextB); row.className = 'row crow'; var foot = h('div', 'r-foot'); if (tz) foot.appendChild(tz); foot.appendChild(row); sheet.appendChild(foot); ui.show(wrap); fitCard(wrap, sheet, tl || null, row);
    // ぱらぱら漫画: その夜の跡を 1秒12コマでめくって、この絵日記のページで止まる（押せば飛ばせる）。終わったら、絵日記の色が仕上がるところから続ける
    var fb = K.paperFx && K.paperFx.flipbook ? K.paperFx.flipbook(sheet, cv, { stage: st, theme: o.theme, trail: o.trail, lights: o.lights, golds: o.golds, worlds: o.worlds, first: first }) : null; if (fb) fb.onEnd = function () { t0 = performance.now() - 1600; };
    var art = o.art, text = K.T(st.diary.ja, st.diary.en), T1 = 2.3, T2 = first ? 3.1 : 2.4, T3 = T2 + (first ? (c2 ? 0.6 : 0.34 * (si + 1) + 1.1) : 0.3), T4 = T3 + (first ? text.length / 26 + 0.5 : 0.3), shown = 0, stage = 0, auto0 = 0, cancel = false, skip = 0;
    wrap.addEventListener('click', function () { if (fb && !fb.done) { fb.skip(); return; } skip = 99; }); wrap.addEventListener('pointermove', function (e) { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 14) cancel = true; });
    if (!first) { msg(si + 1, -1, 9); shown = text.length; typed(shown); } else { msg(si, -1, 9); typed(0); }
    fitCard(wrap, sheet, tl || null, row);
    function tick() {
      if (!cv.isConnected || left) return; if (fb && !fb.done) { requestAnimationFrame(tick); return; } var t = (performance.now() - t0) / 1000 + (skip ? 99 : 0); if (t < 4.2 || !tick.stkDone) { drawStk(t); if (t >= 4.2) tick.stkDone = true; }
      if (!done) { var p = Math.min(1, (t - 0.2) / 2.1); if (!K.album.paintGL(cx, W * 2, H * 2, { stage: st, theme: o.theme, trail: o.trail, lights: o.lights, prog: Math.max(0.01, p), t: Math.min(t, 9) })) { cx.clearRect(0, 0, W * 2, H * 2); K.album.paint(cx, W * 2, H * 2, { theme: o.theme, art: art, trail: o.trail, lights: o.lights, prog: Math.max(0.01, p) }); } if (p >= 1) { done = true; sheet.classList.add('done'); if (K.audio.stamp) K.audio.stamp(); K.album.keep(st.id, cv); } }
      if (ptB && done && !tick.ptDone) { var pf = K.clamp((t - 2.35) / 0.9, 0, 1); ptB.textContent = String(Math.round(gd.total * K.smooth(pf))); if (pf >= 1) tick.ptDone = true; }
      if (stage < 1 && t > T2) { stage = 1; if (first && !c2 && K.audio.motif) K.audio.motif(si + 1, { last: true }); }
      if (stage >= 1 && first) { var mt = t - T2 - 0.34 * si; msg(mt > 0 ? si + 1 : si, si, Math.max(0, mt)); }
      if (t > T3 && shown < text.length) { var k = Math.floor((t - T3) * 26); if (skip) k = 9999; if (k > shown) { shown = Math.min(text.length, k); typed(shown); } }
      if (stage < 2 && t > T4) { stage = 2; cnt.classList.add('on'); var cP9 = (st.ch || 1) >= 2, rest = cP9 ? (((K.chList && K.chList(st.ch)) || K.CH2 || []).length || 6) - (st.page || 1) : 11 - si; cnt.textContent = ''; cnt.appendChild(h('span', 'n', cP9 ? K.T('あと' + KN[rest] + 'ページ', rest + (rest === 1 ? ' page left' : ' pages left')) : K.T('あと' + KN[rest] + '夜', rest + (rest === 1 ? ' night left' : ' nights left')))); wrap.classList.add('ready'); if (rp) rp.classList.add('on'); fitCard(wrap, sheet, tl || null, row); auto0 = performance.now(); }
      if (stage === 2 && !cancel && o.next) { var f = (performance.now() - auto0) / 9000; bar.style.width = Math.min(100, f * 100) + '%'; if (f >= 1) { nextB.click(); return; } } else if (cancel) bar.style.width = '0%';
      requestAnimationFrame(tick);
    }
    tick(); if (K.audio.replay) K.audio.replay(o.trail, 1.9);
  };
  ui.failCard = function (o) {
    var t = K.failText(o.reason), wrap = h('div', 'failbar' + (o.low ? ' low' : '')); wrap.appendChild(h('div', 'f-title', t.title)); wrap.appendChild(h('div', 'f-sub', t.sub));
    wrap.appendChild(ui.row(ui.btn(o.flag ? K.t('retryFlag') : K.t('retry'), o.onRetry, 'big'), o.flag ? ui.btn(K.t('fromStart'), o.onStart, 'small') : null, ui.btn(K.t('stages'), o.onStages, 'small'))); ui.show(wrap);
  };
  ui.pauseBtn = function (on) { return ui.iconBtn('pause', K.t('pause'), on, 'pausebtn'); };
  // 遊びの画面: 一時停止は右上のすみ（星の列と書き込みの札のあいだ）、音のボタンは左下のすみ（どちらも絵の札に重ならない所）
  ui.hud = function (o) { ui.clear(); var ic = h('div', 'icons hud'); ic.appendChild(ui.pauseBtn(o.onPause)); ui.el.appendChild(ic); var il = h('div', 'icons hudl'); il.appendChild(ui.muteBtn()); ui.el.appendChild(il); };
})(typeof window !== 'undefined' ? window : globalThis);
