/* 付録の盤。ホームページの盤（board.js）から分けて、本の読者向けに作り直したもの。
   - 盤は本の図面と同じ「紙に刷った図」。駒は明朝の字、玉方は逆さ
   - まちがえた王手にも、王手が続くかぎり玉が応じる
   - 同じ形のくり返しと、手数をのばすだけの順は打ち切る
   - 選んだ駒と玉の応じ方は鉛筆で、詰みは赤ペンの丸で書きこむ */
(function () {
  'use strict';
  var E = window.TsumeEngine;
  var KJ = E.KANJI;
  var EXTRA = 10;          // まちがえたあと、玉方の応手を含めて何手まで付き合うか
  var FLOOR = 7;           // まちがえた順で、玉方が最低限読む手数（浅いと、読者が偶然詰ませてしまう）

  var worker = null, reqId = 0, waiting = {};
  function ask(msg) {
    if (!worker) {
      worker = new Worker('worker.js');
      worker.onmessage = function (ev) { var cb = waiting[ev.data.id]; delete waiting[ev.data.id]; if (cb) cb(ev.data); };
    }
    msg.id = ++reqId;
    return new Promise(function (res) { waiting[msg.id] = res; worker.postMessage(msg); });
  }

  // 駒音: 短い雑音を帯域で絞った「コッ」。低い正弦波はほんの少しだけ（強いと電子音の「ポン」になる）
  var ac = null, muted = false;
  function clack(strong) {
    if (muted) return;
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      var t = ac.currentTime, len = 0.07, buf = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 8);
      var src = ac.createBufferSource(); src.buffer = buf;
      var bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = strong ? 1250 : 1800; bp.Q.value = 2.2;
      var g = ac.createGain(); g.gain.value = strong ? 0.95 : 0.6;
      src.connect(bp); bp.connect(g); g.connect(ac.destination); src.start(t);
      var o = ac.createOscillator(), og = ac.createGain();
      o.frequency.setValueAtTime(strong ? 150 : 190, t); o.frequency.exponentialRampToValueAtTime(80, t + 0.08);
      og.gain.setValueAtTime(strong ? 0.10 : 0.05, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      o.connect(og); og.connect(ac.destination); o.start(t); o.stop(t + 0.1);
    } catch (e) { /* 音が出せない環境では黙る */ }
  }
  var audioReady = false;
  function unlockAudio() { if (audioReady) return; audioReady = true; try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { } }

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  var SVGNS = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs) { var e = document.createElementNS(SVGNS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function cx(sq) { return (sq % 9) * 100 + 50; }
  function cy(sq) { return ((sq / 9) | 0) * 100 + 50; }
  // 横書きの画面では升の数字を半角にする（全角は前後に空きが出る）
  function han(s) { return String(s).replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); }); }
  function mv(name) { return '<span class="mv">' + han(name) + '</span>'; }

  // 漢数字（1〜99）
  var KAN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  function kan(n) {
    if (n >= 100) return '百' + (n > 100 ? kan(n - 100) : '');
    if (n < 10) return KAN[n];
    var t = (n / 10) | 0, o = n % 10;
    return (t > 1 ? KAN[t] : '') + '十' + (o ? KAN[o] : '');
  }

  // ── 手で書いた線 ── 升の番号から決まる乱数で、毎回少しずつ形を変える
  function rng(seed) { var s = (seed * 9301 + 49297) % 233280 || 1; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function smooth(pts) {
    var d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (var i = 1; i < pts.length - 1; i++) {
      var mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      d += 'Q' + pts[i][0].toFixed(1) + ' ' + pts[i][1].toFixed(1) + ' ' + mx.toFixed(1) + ' ' + my.toFixed(1);
    }
    var l = pts[pts.length - 1];
    return d + 'L' + l[0].toFixed(1) + ' ' + l[1].toFixed(1);
  }
  // 丸: 一周より少し多く回して、書き終わりが書き始めに重なる
  function circleD(x, y, rx, ry, seed) {
    var r = rng(seed), pts = [], n = 40, st = -2.3 + r() * 0.5, tilt = (r() - 0.5) * 0.25;
    for (var i = 0; i <= n; i++) {
      var a = st + i / n * Math.PI * 2.16, k = 1 + (r() - 0.5) * 0.05 + i / n * 0.07;
      var px = Math.cos(a) * rx * k, py = Math.sin(a) * ry * k;
      pts.push([x + px * Math.cos(tilt) - py * Math.sin(tilt), y + px * Math.sin(tilt) + py * Math.cos(tilt)]);
    }
    return smooth(pts);
  }
  // 鉛筆の矢印: たわんだ線と、左右ふぞろいの矢じり。一升だけの動きは横へふくらませて長さを出す
  function arrowD(x1, y1, x2, y2, seed) {
    var r = rng(seed), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    var short = L < 150, s0 = short ? -30 : 8, e0 = short ? 50 : 50;
    var sx = x1 + ux * s0, sy = y1 + uy * s0, ex = x2 - ux * e0, ey = y2 - uy * e0;
    var bend = short ? 0.1 * L * (r() < 0.5 ? -1 : 1) : (r() - 0.5) * 0.08 * L;
    var mx = (sx + ex) / 2 - uy * bend, my = (sy + ey) / 2 + ux * bend;
    var pts = [], n = 12;
    for (var i = 0; i <= n; i++) {
      var t = i / n, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t;
      pts.push([a * sx + b * mx + c * ex + (r() - 0.5) * 1.4, a * sy + b * my + c * ey + (r() - 0.5) * 1.4]);
    }
    var shaft = 0;
    for (var j = 1; j <= n; j++) shaft += Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]);
    var hl = Math.max(22, Math.min(30, shaft / 3));
    var ang = Math.atan2(ey - pts[n - 2][1], ex - pts[n - 2][0]), h1 = hl * (1 + r() * 0.15), h2 = hl * (0.78 + r() * 0.1);
    var head = 'M' + (ex - Math.cos(ang - 0.48) * h1).toFixed(1) + ' ' + (ey - Math.sin(ang - 0.48) * h1).toFixed(1) +
      'L' + ex.toFixed(1) + ' ' + ey.toFixed(1) + 'L' + (ex - Math.cos(ang + 0.4) * h2).toFixed(1) + ' ' + (ey - Math.sin(ang + 0.4) * h2).toFixed(1);
    return [smooth(pts), head];
  }
  // 線を書く速さで見せる
  function drawIn(path, ms, delay) {
    var len = path.getTotalLength();
    path.style.strokeDasharray = len + ' ' + len;
    path.style.strokeDashoffset = len;
    path.getBoundingClientRect();
    path.style.transition = 'stroke-dashoffset ' + ms + 'ms cubic-bezier(.45,.05,.4,1) ' + (delay || 0) + 'ms';
    path.style.strokeDashoffset = 0;
  }

  function Board(root, opts) {
    this.root = root;
    this.opts = opts || {};
    this.build();
  }

  Board.prototype.build = function () {
    var r = this.root, self = this;
    r.innerHTML = '';
    var stage = el('div', 'tb-stage'), table = el('div', 'tb-table');
    var board = el('div', 'tb-board');
    var files = el('div', 'tb-files'), ranks = el('div', 'tb-ranks');
    for (var i = 0; i < 9; i++) { files.appendChild(el('span', null, E.ZEN[9 - i])); ranks.appendChild(el('span', null, E.KAN[i + 1])); }
    // 升目: 細い線と太い外枠、星は四つ
    var lines = svg('svg', { viewBox: '0 0 900 900', class: 'tb-lines', 'aria-hidden': 'true' });
    for (var k = 1; k < 9; k++) {
      lines.appendChild(svg('line', { x1: k * 100, y1: 0, x2: k * 100, y2: 900, class: 'tb-l' }));
      lines.appendChild(svg('line', { x1: 0, y1: k * 100, x2: 900, y2: k * 100, class: 'tb-l' }));
    }
    lines.appendChild(svg('rect', { x: 0, y: 0, width: 900, height: 900, class: 'tb-frame' }));
    [[300, 300], [600, 300], [300, 600], [600, 600]].forEach(function (p) { lines.appendChild(svg('circle', { cx: p[0], cy: p[1], r: 7, class: 'tb-star' })); });
    var cells = el('div', 'tb-cells');
    this.cellEls = [];
    for (var s = 0; s < 81; s++) {
      var c = el('div', 'tb-cell'); c.dataset.sq = s;
      c.style.left = (s % 9) * 100 / 9 + '%'; c.style.top = ((s / 9) | 0) * 100 / 9 + '%';
      cells.appendChild(c); this.cellEls.push(c);
    }
    var pieces = el('div', 'tb-pieces');
    var pen = svg('svg', { viewBox: '0 0 900 900', class: 'tb-pen', 'aria-hidden': 'true' });
    board.appendChild(lines); board.appendChild(cells); board.appendChild(pieces); board.appendChild(pen);
    board.appendChild(files); board.appendChild(ranks);
    var hand = el('div', 'tb-hand', '<span class="tb-hand-k">持駒</span><span class="tb-hand-p"></span>');
    table.appendChild(board); table.appendChild(hand);
    stage.appendChild(table);
    var status = el('div', 'tb-status'); status.setAttribute('aria-live', 'polite');
    var after = el('div', 'tb-after'); after.hidden = true;
    var bar = el('div', 'tb-bar');
    function btn(label, fn, cls) { var b = el('button', 'tb-btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; b.addEventListener('click', fn); bar.appendChild(b); return b; }
    this.btnUndo = btn('一手戻す', function () { self.undo(); }, 'tb-undo');
    this.btnReset = btn('はじめから', function () { self.reset(); }, 'tb-reset');
    // 答えはうっかり押しても出ないように、二度押しで並べる
    this.btnAns = btn('答えを並べる', function () {
      if (self.ansArmed) { self.disarmAns(); self.playAnswer(); return; }
      self.ansArmed = true; self.btnAns.textContent = 'もう一度押すと並べる'; self.btnAns.classList.add('tb-armed');
      clearTimeout(self.ansTimer); self.ansTimer = setTimeout(function () { self.disarmAns(); }, 3500);
    }, 'tb-ans');
    this.btnSnd = btn('駒音　あり', function () { muted = !muted; self.btnSnd.textContent = muted ? '駒音　なし' : '駒音　あり'; }, 'tb-snd');
    var slip = el('div', 'tb-slip'), kifu = el('ol', 'tb-kifu');
    slip.appendChild(el('div', 'tb-slip-h', '棋譜'));
    slip.appendChild(kifu);
    r.appendChild(stage); r.appendChild(status); r.appendChild(after); r.appendChild(bar); r.appendChild(slip);
    this.boardEl = board; this.piecesEl = pieces; this.pen = pen; this.afterEl = after;
    this.handEl = hand.querySelector('.tb-hand-p'); this.statusEl = status; this.kifuEl = kifu;
    cells.addEventListener('click', function (ev) { var c = ev.target.closest('.tb-cell'); if (c) self.clickSq(+c.dataset.sq); });
    pieces.addEventListener('click', function (ev) { var p = ev.target.closest('.tb-pc'); if (p) self.clickSq(+p.dataset.sq); });
    this.handEl.addEventListener('click', function (ev) { var p = ev.target.closest('.tb-hp'); if (p) self.clickHand(+p.dataset.t); });
  };

  Board.prototype.load = function (prob) { this.prob = prob; this.reset(); };
  Board.prototype.disarmAns = function () { this.ansArmed = false; clearTimeout(this.ansTimer); if (this.btnAns) { this.btnAns.textContent = '答えを並べる'; this.btnAns.classList.remove('tb-armed'); } };

  // 外から見た状態（詰んだ・指した手の数）を知らせる
  Board.prototype.state = function () { this.root.classList.toggle('tb-solved', !!this.done); if (this.opts.onState) this.opts.onState(this); };

  Board.prototype.reset = function () {
    this.busy = false; this.token = (this.token || 0) + 1;
    this.pos = E.fromSfen(this.prob.sfen);
    this.hist = []; this.sel = null; this.done = false; this.ended = false;
    this.dev = -1; this.seen = {};
    var bx = this.boardEl.querySelector('.tb-promo'); if (bx) bx.remove();
    this.clearPen(); this.hideAfter();
    this.renderAll(); this.renderKifu();
    this.say(this.opts.hint || '王手をかけて、玉を詰ます。駒を選ぶと、王手になるマスに点が出る。');
    this.disarmAns();
    this.refreshTargets();
    this.state();
  };

  Board.prototype.say = function (t, cls) { this.statusEl.innerHTML = han(t); this.statusEl.className = 'tb-status' + (cls ? ' ' + cls : ''); };

  Board.prototype.makePiece = function (sq, pc) {
    var a = Math.abs(pc), p = el('div', 'tb-pc' + (pc < 0 ? ' tb-w' : '') + (a > 8 ? ' tb-pro' : '') + (a === 8 ? ' tb-k' : ''));
    p.innerHTML = '<i>' + KJ[a] + '</i>';
    this.place(p, sq);
    return p;
  };
  Board.prototype.place = function (p, sq) { p.style.setProperty('--x', sq % 9); p.style.setProperty('--y', (sq / 9) | 0); p.dataset.sq = sq; };
  Board.prototype.renderAll = function () {
    this.piecesEl.innerHTML = ''; this.pcEls = {};
    for (var s = 0; s < 81; s++) {
      var pc = this.pos.b[s];
      if (!pc) continue;
      var p = this.makePiece(s, pc);
      this.piecesEl.appendChild(p); this.pcEls[s] = p;
    }
    this.renderHand();
  };
  // 持駒は本の図と同じ書き方（銀桂、歩二）。字を押して選ぶ
  Board.prototype.renderHand = function () {
    var h = this.pos.hand[0], out = '', order = [7, 6, 5, 4, 3, 2, 1];
    for (var i = 0; i < order.length; i++) {
      var t = order[i];
      if (!h[t]) continue;
      var on = this.sel && this.sel.hand === t;
      out += '<button type="button" class="tb-hp' + (on ? ' tb-on' : '') + '" data-t="' + t + '" aria-label="持駒の' + E.NAME[t] + '" aria-pressed="' + (on ? 'true' : 'false') + '"><i>' + KJ[t] + '</i>' + (h[t] > 1 ? '<b>' + kan(h[t]) + '</b>' : '') +
        (on ? '<svg class="tb-hsel" viewBox="0 0 100 100" aria-hidden="true"><path class="tb-pencil" d="' + circleD(50, 50, 40, 44, t * 11 + 3) + '"/></svg>' : '') + '</button>';
    }
    this.handEl.innerHTML = out || '<span class="tb-none">なし</span>';
  };

  Board.prototype.refreshTargets = function () {
    this.legalChecks = (!this.done && !this.ended && this.pos.side === 0) ? E.checks(this.pos) : [];
    this.paintSel();
  };
  Board.prototype.paintSel = function () {
    var self = this;
    this.cellEls.forEach(function (c) { c.classList.remove('tb-to', 'tb-occ'); });
    Object.keys(this.pcEls).forEach(function (k) { self.pcEls[k].classList.remove('tb-can'); });
    [].slice.call(this.pen.querySelectorAll('.tb-sel')).forEach(function (n) { n.remove(); });
    if (this.done || this.busy || this.ended) return;
    var movable = {};
    this.legalChecks.forEach(function (m) { if (m.f >= 0) movable[m.f] = 1; });
    Object.keys(movable).forEach(function (k) { if (self.pcEls[k]) self.pcEls[k].classList.add('tb-can'); });
    if (!this.sel) return;
    if (this.sel.sq != null) {
      var c = svg('path', { d: circleD(cx(this.sel.sq), cy(this.sel.sq), 40, 44, this.sel.sq * 5 + 1), class: 'tb-pencil tb-sel' });
      this.pen.appendChild(c); drawIn(c, 200, 0);
    }
    this.targets().forEach(function (m) { self.cellEls[m.t].classList.add('tb-to'); if (self.pos.b[m.t]) self.cellEls[m.t].classList.add('tb-occ'); });
  };
  Board.prototype.targets = function () {
    var s = this.sel;
    if (!s) return [];
    return this.legalChecks.filter(function (m) { return s.hand ? (m.f < 0 && m.d === s.hand) : m.f === s.sq; });
  };

  Board.prototype.clickSq = function (sq) {
    if (this.busy || this.done || this.ended || this.pos.side !== 0) return;
    unlockAudio();
    var ts = this.targets().filter(function (m) { return m.t === sq; });
    if (ts.length) { this.choose(ts); return; }
    var bx = this.boardEl.querySelector('.tb-promo'); if (bx) bx.remove();
    var pc = this.pos.b[sq];
    if (pc > 0) {
      var has = this.legalChecks.some(function (m) { return m.f === sq; });
      this.sel = (this.sel && this.sel.sq === sq) ? null : { sq: sq };
      if (!has) { this.sel = null; this.say('その駒では王手にならない。詰将棋では、攻方は毎回王手をかける。'); }
    } else this.sel = null;
    this.renderHand(); this.paintSel();
  };
  Board.prototype.clickHand = function (t) {
    if (this.busy || this.done || this.ended || this.pos.side !== 0) return;
    unlockAudio();
    var bx = this.boardEl.querySelector('.tb-promo'); if (bx) bx.remove();
    var has = this.legalChecks.some(function (m) { return m.f < 0 && m.d === t; });
    this.sel = (this.sel && this.sel.hand === t) ? null : { hand: t };
    if (!has && this.sel) { this.sel = null; this.say('その駒を打っても、王手になる升がない。'); }
    this.renderHand(); this.paintSel();
  };

  // 成る・成らないの両方があるときは、その升の上に二つ並べて選ばせる
  Board.prototype.choose = function (ms) {
    var self = this;
    if (ms.length === 1) { this.userMove(ms[0]); return; }
    var old = this.boardEl.querySelector('.tb-promo'); if (old) old.remove();
    var box = el('div', 'tb-promo'), m0 = ms[0];
    ms.sort(function (a, b) { return (b.pr ? 1 : 0) - (a.pr ? 1 : 0); });
    ms.forEach(function (m) {
      var a = Math.abs(m.pc), b = el('button', 'tb-pick', '<i>' + KJ[m.pr ? a + 8 : a] + '</i><small>' + (m.pr ? '成る' : '成らない') + '</small>');
      b.type = 'button';
      b.addEventListener('click', function (ev) { ev.stopPropagation(); box.remove(); self.userMove(m); });
      box.appendChild(b);
    });
    box.style.setProperty('--x', m0.t % 9); box.style.setProperty('--y', (m0.t / 9) | 0);
    this.boardEl.appendChild(box);
  };

  Board.prototype.ply = function () { return this.hist.length; };
  Board.prototype.onMain = function () {
    var pv = this.prob.pv;
    for (var i = 0; i < this.hist.length; i++) if (this.hist[i].usi !== pv[i]) return false;
    return true;
  };
  function posKey(p) { return E.toSfen(p, true).split(' ').slice(0, 3).join(' '); }

  // 盤の上で一手動かす（見た目）。dir=-1 は戻す
  Board.prototype.animate = function (m, dir) {
    var from = m.f, to = m.t, a = Math.abs(m.pc);
    if (dir > 0) {
      if (m.cap && this.pcEls[to]) { var g = this.pcEls[to]; g.classList.add('tb-gone'); setTimeout(function () { g.remove(); }, 260); }
      var p;
      if (from < 0) {
        p = this.makePiece(to, m.pc); p.classList.add('tb-drop');
        this.piecesEl.appendChild(p);
        requestAnimationFrame(function () { requestAnimationFrame(function () { p.classList.remove('tb-drop'); }); });
      } else {
        p = this.pcEls[from]; delete this.pcEls[from];
        this.place(p, to);
        if (m.pr) { setTimeout(function () { p.classList.add('tb-pro'); p.querySelector('i').textContent = KJ[a + 8]; }, 220); }
      }
      this.pcEls[to] = p;
    } else {
      var q = this.pcEls[to]; delete this.pcEls[to];
      if (from < 0) { q.classList.add('tb-gone'); setTimeout(function () { q.remove(); }, 240); }
      else {
        this.place(q, from); this.pcEls[from] = q;
        if (m.pr) { q.classList.remove('tb-pro'); q.querySelector('i').textContent = KJ[a]; }
      }
      if (m.cap) { var c = this.makePiece(to, m.cap); c.classList.add('tb-drop'); this.piecesEl.appendChild(c); this.pcEls[to] = c; requestAnimationFrame(function () { requestAnimationFrame(function () { c.classList.remove('tb-drop'); }); }); }
    }
    setTimeout(function () { clack(!!m.cap || from < 0); }, 150);
  };

  Board.prototype.commit = function (m) {
    var prevTo = this.hist.length ? this.hist[this.hist.length - 1].t : -1;
    var name = E.moveName(this.pos, m, prevTo);
    this.animate(m, 1);
    E.make(this.pos, m);
    this.hist.push({ m: m, usi: E.usi(m), name: name, t: m.t });
    this.renderHand(); this.renderKifu();
    this.state();
  };

  Board.prototype.userMove = async function (m) {
    var tok = this.token;
    this.sel = null; this.clearPen();
    if (this.dev < 0 && this.prob.pv[this.ply()] !== E.usi(m)) this.dev = this.ply();
    this.commit(m);
    this.busy = true; this.paintSel();
    await wait(260);
    if (tok !== this.token) return;
    await this.defend(tok);
  };

  // 玉方の番
  Board.prototype.defend = async function (tok) {
    var off = this.dev >= 0, firstOff = off && this.ply() === this.dev + 1;
    var budget = this.prob.len + 6 - this.ply();
    if (off && !firstOff) budget = Math.max(budget, FLOOR);
    var main = this.onMain() ? this.prob.pv[this.ply()] : '';
    var t0 = Date.now(), self = this;
    // 最初にそれた王手への応手は、同じ読み（worker の reply）で前もって出してある。考えずにすぐ指す
    var pre = firstOff && this.prob.rep ? this.prob.rep[this.dev + ':' + this.hist[this.dev].usi] : null;
    var res;
    if (pre) res = pre === '#' ? { mated: true } : { choice: pre.replace('!', ''), escape: pre.slice(-1) === '!' };
    else {
      var slow = setTimeout(function () { if (tok === self.token) self.say('玉方が考えている。', 'tb-think'); }, 700);
      res = await ask({ type: 'reply', sfen: E.toSfen(this.pos, true), budget: budget, main: main });
      clearTimeout(slow);
    }
    if (tok !== this.token) return;
    if (res.error) {
      if (window.console) console.error('玉方の読み:', res.error);
      this.say('ここで読みが止まった。「一手戻す」で戻して、指し直してほしい。'); this.busy = false; this.state(); return;
    }
    if (res.mated) { this.finish(); return; }
    var spent = Date.now() - t0;
    if (spent < 520) await wait(520 - spent);           // 人が指すくらいの間をおく
    if (tok !== this.token) return;
    var m = E.findUsi(this.pos, res.choice);
    this.commit(m);
    await wait(380);
    if (tok !== this.token) return;
    this.busy = false;
    var name = this.hist[this.hist.length - 1].name;
    if (!res.escape || !off) {
      this.say(mv(name) + '。');
      this.refreshTargets();
      return;
    }
    this.markReply(m);
    var checks = E.checks(this.pos), key = posKey(this.pos);
    var why = firstOff && this.opts.explain ? this.opts.explain(this) : '';
    if (!checks.length) return this.endLine('nocheck', name);
    if (this.seen[key]) return this.endLine('repeat', name);
    if (this.ply() - (this.dev + 1) >= EXTRA) return this.endLine('cap', name);
    this.seen[key] = 1;
    if (firstOff) this.say(mv(name) + '。これで詰まなくなった。' + (why ? '<span class="tb-why">' + why + '</span>' : '') +
      '<span class="tb-cont">このまま王手を続けてもよい。玉は、まちがえてから十手まで逃げる。</span>', 'tb-bad');
    else this.say(mv(name) + '。まだ詰まない。', 'tb-bad');
    this.refreshTargets();
  };

  // 玉方の応手を鉛筆で書きこむ
  Board.prototype.markReply = function (m) {
    var seed = m.t * 7 + this.ply();
    if (m.f >= 0) {
      var d = arrowD(cx(m.f), cy(m.f), cx(m.t), cy(m.t), seed);
      var a = svg('path', { d: d[0], class: 'tb-pencil' }), h = svg('path', { d: d[1], class: 'tb-pencil' });
      this.pen.appendChild(a); this.pen.appendChild(h);
      drawIn(a, 420, 0); drawIn(h, 160, 420);
    } else {
      var c = svg('path', { d: circleD(cx(m.t), cy(m.t), 42, 44, seed), class: 'tb-pencil' });
      this.pen.appendChild(c); drawIn(c, 520, 0);
    }
  };

  // 王手が続かない・同じ形・手数をのばすだけ のどれかで、この順を終える
  Board.prototype.endLine = function (kind, name) {
    this.ended = true; this.legalChecks = []; this.paintSel();
    var lead = {
      nocheck: mv(name) + 'で、もう王手がない。',
      repeat: mv(name) + 'で、前と同じ形にもどった。王手をくり返しても詰まない。',
      cap: mv(name) + '。まちがえてから十手を過ぎたので、ここで打ち切る。'
    }[kind];
    this.say(lead, 'tb-bad');
    var d = this.dev, first = this.hist[d];
    var why = this.opts.explain ? this.opts.explain(this) : '';
    var self = this;
    this.afterEl.innerHTML =
      (why ? '<p class="tb-after-why">' + han(why) + '</p>' : '') +
      '<p class="tb-after-go"><button type="button" class="tb-btn tb-back">' + mv(first.name) + 'の前に戻る</button></p>';
    this.afterEl.hidden = false;
    this.afterEl.querySelector('.tb-back').addEventListener('click', function () { self.backTo(d); });
    this.state();
  };
  Board.prototype.hideAfter = function () { this.afterEl.hidden = true; this.afterEl.innerHTML = ''; };

  Board.prototype.clearPen = function () { while (this.pen.firstChild) this.pen.removeChild(this.pen.firstChild); };

  // 詰み: 玉を赤ペンで丸くかこみ、本と同じ書き方で手順を出す
  Board.prototype.finish = function () {
    this.done = true; this.busy = false; this.paintSel(); this.state();
    var n = this.ply(), left = 0, h = this.pos.hand[0];
    for (var t = 1; t < 8; t++) left += h[t];
    var exact = this.onMain() && n === this.prob.len;
    var k = E.kingSq(this.pos.b, 1);
    var ring = svg('path', { d: circleD(cx(k), cy(k), 56, 52, k * 13 + n), class: 'tb-akapen' });
    this.pen.appendChild(ring);
    drawIn(ring, 640, 120);
    var line = this.hist.map(function (x) { return mv(x.name); }).join('　') + '　' + mv('まで' + kan(n) + '手詰');
    var msg = '<span class="tb-mate-h">詰み。</span><span class="tb-mate-line">' + line + '</span>';
    if (!exact && n === this.prob.len) msg += '<span class="tb-why">本の手順とは別の順だが、同じ' + kan(n) + '手で詰んでいる。</span>';
    else if (!exact) msg += '<span class="tb-why">本の手順は' + kan(this.prob.len) + '手。</span>';
    if (left) msg += '<span class="tb-why">攻方の持駒が' + kan(left) + '枚余った。</span>';
    var self = this;
    setTimeout(function () { if (self.done) self.say(msg, 'tb-good'); }, 300);
    if (this.opts.onSolved) setTimeout(function () { if (self.done) self.opts.onSolved(self.prob, exact); }, 900);
  };

  // 攻方の番まで戻す
  Board.prototype.undo = function () {
    if (!this.hist.length) return;
    this.backTo(Math.max(0, (this.pos.side === 0 ? this.ply() - 2 : this.ply() - 1)));
  };
  Board.prototype.backTo = function (n) {
    this.token++; this.busy = false; this.done = false; this.ended = false;
    this.clearPen(); this.hideAfter();
    var bx = this.boardEl.querySelector('.tb-promo'); if (bx) bx.remove();
    while (this.hist.length > n) { var h = this.hist.pop(); E.unmake(this.pos, h.m); this.animate(h.m, -1); }
    while (this.hist.length && this.pos.side !== 0) { var g = this.hist.pop(); E.unmake(this.pos, g.m); this.animate(g.m, -1); }
    if (this.dev >= this.hist.length) this.dev = -1;
    this.seen = {};
    this.sel = null;
    this.renderHand(); this.renderKifu();
    this.say(this.hist.length ? '戻した。ほかの王手も試せる。' : '初めの形。');
    this.refreshTargets();
    this.state();
    if (this.opts.onBack) this.opts.onBack();
  };

  Board.prototype.renderKifu = function () {
    var out = '', d = this.dev;
    this.hist.forEach(function (h, i) {
      if (i === d) out += '<li class="tb-note">ここから正解と別の順</li>';
      out += '<li' + (d >= 0 && i >= d ? ' class="tb-off"' : '') + '><span>' + (i + 1) + '</span>' + han(h.name) + '</li>';
    });
    this.kifuEl.innerHTML = out || '<li class="tb-empty">まだ指していない</li>';
  };

  // 答え: はじめから一手ずつ並べる
  Board.prototype.playAnswer = async function () {
    this.reset();
    var tok = this.token, pv = this.prob.pv;
    this.busy = true; this.paintSel();
    this.say('本の手順を並べる。');
    for (var i = 0; i < pv.length; i++) {
      await wait(i ? 950 : 450);
      if (tok !== this.token) return;
      this.commit(E.findUsi(this.pos, pv[i]));
    }
    await wait(420);
    if (tok !== this.token) return;
    this.finish();
  };

  Board.circleD = circleD; Board.drawIn = drawIn; Board.kan = kan;
  window.TsumeBoard = Board;
})();
