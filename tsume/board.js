/* 動かせる詰将棋盤。index.html の .tb に組み立てる */
(function () {
  'use strict';
  var E = window.TsumeEngine;
  var KJ = E.KANJI;
  var worker = null, reqId = 0, waiting = {};
  function ask(msg) {
    if (!worker) {
      worker = new Worker('worker.js');
      worker.onmessage = function (ev) { var cb = waiting[ev.data.id]; delete waiting[ev.data.id]; if (cb) cb(ev.data); };
    }
    msg.id = ++reqId;
    return new Promise(function (res) { waiting[msg.id] = res; worker.postMessage(msg); });
  }

  // 木の駒を打つ音（電子音にしない: 雑音を短く絞って、低い胴鳴りを足す）
  var ac = null, muted = false;
  function clack(strong) {
    if (muted) return;
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      var t = ac.currentTime, len = 0.09, buf = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 6);
      var src = ac.createBufferSource(); src.buffer = buf;
      var bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = strong ? 1500 : 2100; bp.Q.value = 1.4;
      var g = ac.createGain(); g.gain.value = strong ? 0.9 : 0.55;
      src.connect(bp); bp.connect(g); g.connect(ac.destination); src.start(t);
      var o = ac.createOscillator(), og = ac.createGain();
      o.frequency.setValueAtTime(strong ? 170 : 220, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.12);
      og.gain.setValueAtTime(strong ? 0.35 : 0.18, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      o.connect(og); og.connect(ac.destination); o.start(t); o.stop(t + 0.15);
    } catch (e) { /* 音が出せない環境では黙る */ }
  }

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function sqXY(sq) { return { x: sq % 9, y: (sq / 9) | 0 }; }
  var SVGNS = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs) { var e = document.createElementNS(SVGNS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function Board(root, opts) {
    this.root = root;
    this.opts = opts || {};
    this.build();
  }

  Board.prototype.build = function () {
    var r = this.root;
    r.innerHTML = '';
    var stage = el('div', 'tb-stage'), table = el('div', 'tb-table');
    var handW = el('div', 'tb-dai tb-dai-w', '<div class="tb-dai-k">玉方の持駒</div><div class="tb-dai-v">残り全部</div>');
    var board = el('div', 'tb-board');
    var files = el('div', 'tb-files'), ranks = el('div', 'tb-ranks');
    for (var i = 0; i < 9; i++) { files.appendChild(el('span', null, E.ZEN[9 - i])); ranks.appendChild(el('span', null, E.KAN[i + 1])); }
    var grid = el('div', 'tb-grid');
    var shape = el('div', 'tb-shape');
    var cells = el('div', 'tb-cells');
    this.cellEls = [];
    for (var s = 0; s < 81; s++) {
      var c = el('div', 'tb-cell'); c.dataset.sq = s;
      c.style.left = (s % 9) * 100 / 9 + '%'; c.style.top = ((s / 9) | 0) * 100 / 9 + '%';
      cells.appendChild(c); this.cellEls.push(c);
    }
    var pieces = el('div', 'tb-pieces');
    var ink = svg('svg', { viewBox: '0 0 900 900', class: 'tb-ink' });
    var smoke = el('canvas', 'tb-smoke'); smoke.width = 900; smoke.height = 900;
    var stamp = el('div', 'tb-stamp');
    board.appendChild(grid); board.appendChild(shape); board.appendChild(cells); board.appendChild(ink);
    board.appendChild(pieces); board.appendChild(smoke); board.appendChild(stamp);
    board.appendChild(files); board.appendChild(ranks);
    var handB = el('div', 'tb-dai tb-dai-b', '<div class="tb-dai-k">攻方の持駒</div><div class="tb-dai-p"></div>');
    table.appendChild(handW); table.appendChild(board); table.appendChild(handB);
    stage.appendChild(table);
    var status = el('p', 'tb-status');
    var bar = el('div', 'tb-bar');
    var self = this;
    function btn(label, fn, cls) { var b = el('button', 'tb-btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; b.addEventListener('click', fn); bar.appendChild(b); return b; }
    this.btnUndo = btn('一手戻す', function () { self.undo(); });
    this.btnReset = btn('はじめから', function () { self.reset(); });
    this.btnEye = btn('機械の読みを見る', function () { self.toggleEye(); }, 'tb-eye');
    this.btnAns = btn('答えを見る', function () { self.playAnswer(); });
    this.btnSnd = btn('音 あり', function () { muted = !muted; self.btnSnd.textContent = muted ? '音 なし' : '音 あり'; }, 'tb-snd');
    var slip = el('div', 'tb-slip');
    var kifu = el('ol', 'tb-kifu');
    var scan = el('div', 'tb-scan');
    slip.appendChild(el('div', 'tb-slip-h', '棋譜'));
    slip.appendChild(kifu); slip.appendChild(scan);
    r.appendChild(stage); r.appendChild(status); r.appendChild(bar); r.appendChild(slip);
    if (this.opts.compact) r.classList.add('tb-compact');
    if (this.opts.noSlip) r.classList.add('tb-noslip');
    this.stage = stage; this.table = table; this.boardEl = board; this.piecesEl = pieces; this.ink = ink; this.smoke = smoke;
    this.stampEl = stamp; this.shapeEl = shape; this.handBEl = handB.querySelector('.tb-dai-p'); this.statusEl = status;
    this.kifuEl = kifu; this.scanEl = scan;
    cells.addEventListener('click', function (ev) { var c = ev.target.closest('.tb-cell'); if (c) self.clickSq(+c.dataset.sq); });
    pieces.addEventListener('click', function (ev) { var p = ev.target.closest('.tb-pc'); if (p) self.clickSq(+p.dataset.sq); });
    this.handBEl.addEventListener('click', function (ev) { var p = ev.target.closest('.tb-hp'); if (p) self.clickHand(+p.dataset.t); });
  };

  Board.prototype.load = function (prob) {
    this.prob = prob;
    this.shapeEl.innerHTML = '';
    if (this.opts.showShape) this.boardEl.classList.toggle('show-shape', !!prob.shape);
    if (prob.shape) prob.shape.forEach(function (sq) {
      var d = el('div', 'tb-shape-c'); d.style.left = (sq % 9) * 100 / 9 + '%'; d.style.top = ((sq / 9) | 0) * 100 / 9 + '%';
      this.shapeEl.appendChild(d);
    }, this);
    this.reset();
  };

  Board.prototype.reset = function () {
    this.busy = false; this.token = (this.token || 0) + 1;
    this.pos = E.fromSfen(this.prob.sfen);
    this.hist = [];
    this.sel = null; this.done = false;
    this.clearInk(); this.scanEl.innerHTML = '';
    this.stampEl.className = 'tb-stamp';
    this.renderAll();
    this.renderKifu();
    this.say(this.opts.hint || this.prob.intro || '王手をかけて、玉を詰ませてください。駒をつまむと、王手になる升が光ります。');
    this.refreshTargets();
    if (this.eye) this.runScan();
  };

  Board.prototype.say = function (t, cls) { this.statusEl.innerHTML = t; this.statusEl.className = 'tb-status' + (cls ? ' ' + cls : ''); };

  Board.prototype.makePiece = function (sq, pc) {
    var a = Math.abs(pc), p = el('div', 'tb-pc' + (pc < 0 ? ' tb-w' : '') + (a > 8 ? ' tb-pro' : '') + (a === 8 ? ' tb-k' : ''));
    p.innerHTML = '<i>' + KJ[a] + '</i>';
    p.dataset.sq = sq;
    this.place(p, sq);
    return p;
  };
  Board.prototype.place = function (p, sq) {
    var xy = sqXY(sq);
    p.style.setProperty('--x', xy.x); p.style.setProperty('--y', xy.y);
    p.dataset.sq = sq;
  };
  Board.prototype.renderAll = function () {
    this.piecesEl.innerHTML = '';
    this.pcEls = {};
    for (var s = 0; s < 81; s++) {
      var pc = this.pos.b[s];
      if (!pc) continue;
      var p = this.makePiece(s, pc);
      this.piecesEl.appendChild(p); this.pcEls[s] = p;
    }
    this.renderHand();
  };
  Board.prototype.renderHand = function () {
    var h = this.pos.hand[0], out = '', order = [7, 6, 5, 4, 3, 2, 1];
    for (var i = 0; i < order.length; i++) {
      var t = order[i];
      if (!h[t]) continue;
      out += '<button type="button" class="tb-hp' + (this.sel && this.sel.hand === t ? ' tb-on' : '') + '" data-t="' + t + '"><i>' + KJ[t] + '</i>' + (h[t] > 1 ? '<b>' + h[t] + '</b>' : '') + '</button>';
    }
    this.handBEl.innerHTML = out || '<span class="tb-none">なし</span>';
  };

  Board.prototype.refreshTargets = function () {
    this.legalChecks = (!this.done && this.pos.side === 0) ? E.checks(this.pos) : [];
    this.paintSel();
  };
  Board.prototype.paintSel = function () {
    var self = this;
    this.cellEls.forEach(function (c) { c.classList.remove('tb-to', 'tb-from'); });
    Object.keys(this.pcEls).forEach(function (k) { self.pcEls[k].classList.remove('tb-lift', 'tb-can'); });
    if (this.done || this.busy) return;
    var movable = {};
    this.legalChecks.forEach(function (m) { if (m.f >= 0) movable[m.f] = 1; });
    Object.keys(movable).forEach(function (k) { if (self.pcEls[k]) self.pcEls[k].classList.add('tb-can'); });
    if (!this.sel) return;
    if (this.sel.sq != null && this.pcEls[this.sel.sq]) this.pcEls[this.sel.sq].classList.add('tb-lift');
    this.targets().forEach(function (m) { self.cellEls[m.t].classList.add('tb-to'); });
  };
  Board.prototype.targets = function () {
    var s = this.sel;
    if (!s) return [];
    return this.legalChecks.filter(function (m) { return s.hand ? (m.f < 0 && m.d === s.hand) : m.f === s.sq; });
  };

  Board.prototype.clickSq = function (sq) {
    if (this.busy || this.done || this.pos.side !== 0) return;
    unlockAudio();
    var ts = this.targets().filter(function (m) { return m.t === sq; });
    if (ts.length) { this.choose(ts); return; }
    var pc = this.pos.b[sq];
    if (pc > 0) {
      var has = this.legalChecks.some(function (m) { return m.f === sq; });
      this.sel = (this.sel && this.sel.sq === sq) ? null : { sq: sq };
      if (!has) { this.sel = null; this.say('その駒では王手になりません。詰将棋は、攻方が毎回王手をかけます。'); }
      else this.say('光っている升へ動かすと王手です。');
    } else this.sel = null;
    this.renderHand(); this.paintSel();
  };
  Board.prototype.clickHand = function (t) {
    if (this.busy || this.done || this.pos.side !== 0) return;
    unlockAudio();
    var has = this.legalChecks.some(function (m) { return m.f < 0 && m.d === t; });
    this.sel = (this.sel && this.sel.hand === t) ? null : { hand: t };
    if (!has && this.sel) { this.sel = null; this.say('その駒を打っても王手になる升がありません。'); }
    else if (this.sel) this.say('光っている升に打つと王手です。');
    this.renderHand(); this.paintSel();
  };

  // 成る・成らないの両方があるときは選ばせる
  Board.prototype.choose = function (ms) {
    var self = this;
    if (ms.length === 1) { this.userMove(ms[0]); return; }
    var box = el('div', 'tb-promo');
    var cell = this.cellEls[ms[0].t];
    ms.forEach(function (m) {
      var a = Math.abs(m.pc), b = el('button', 'tb-pc tb-pick' + (m.pr ? ' tb-pro' : ''), '<i>' + KJ[m.pr ? a + 8 : a] + '</i><small>' + (m.pr ? '成る' : '成らない') + '</small>');
      b.type = 'button';
      b.addEventListener('click', function (ev) { ev.stopPropagation(); box.remove(); self.userMove(m); });
      box.appendChild(b);
    });
    box.style.left = cell.style.left; box.style.top = cell.style.top;
    this.boardEl.appendChild(box);
    this.busy = true; this.paintSel();
    this.busy = false;
  };

  Board.prototype.ply = function () { return this.hist.length; };
  Board.prototype.onMain = function () {
    var pv = this.prob.pv;
    for (var i = 0; i < this.hist.length; i++) if (this.hist[i].usi !== pv[i]) return false;
    return true;
  };

  // 盤の上で一手動かす（見た目）。dir=-1 は戻す
  Board.prototype.animate = function (m, dir) {
    var self = this, from = m.f, to = m.t, a = Math.abs(m.pc), sg = m.pc > 0 ? 1 : -1;
    if (dir > 0) {
      if (m.cap && this.pcEls[to]) this.vanish(this.pcEls[to], to);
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
      p.classList.add('tb-last');
      Object.keys(this.pcEls).forEach(function (k) { if (+k !== to) self.pcEls[k].classList.remove('tb-last'); });
    } else {
      var q = this.pcEls[to]; delete this.pcEls[to];
      if (from < 0) { q.classList.add('tb-drop'); setTimeout(function () { q.remove(); }, 300); }
      else {
        this.place(q, from); this.pcEls[from] = q;
        if (m.pr) { q.classList.remove('tb-pro'); q.querySelector('i').textContent = KJ[a]; }
      }
      if (m.cap) { var c = this.makePiece(to, m.cap); c.classList.add('tb-drop'); this.piecesEl.appendChild(c); this.pcEls[to] = c; requestAnimationFrame(function () { requestAnimationFrame(function () { c.classList.remove('tb-drop'); }); }); }
    }
    setTimeout(function () { clack(!!m.cap || from < 0); }, 170);
    void sg;
  };

  // 取られた駒は煙になって消える（煙詰にかけて）
  Board.prototype.vanish = function (p, sq) {
    p.classList.add('tb-gone');
    setTimeout(function () { p.remove(); }, 500);
    var cx = (sq % 9) * 100 + 50, cy = ((sq / 9) | 0) * 100 + 50, ctx = this.smoke.getContext('2d'), parts = [];
    for (var i = 0; i < 26; i++) parts.push({ x: cx + (Math.random() - 0.5) * 50, y: cy + (Math.random() - 0.5) * 50, vx: (Math.random() - 0.5) * 1.2, vy: -0.6 - Math.random() * 1.4, r: 8 + Math.random() * 16, a: 0.55 });
    var t0 = performance.now(), cv = this.smoke;
    (function tick(now) {
      var k = (now - t0) / 1100;
      ctx.clearRect(0, 0, cv.width, cv.height);
      if (k >= 1) return;
      parts.forEach(function (q) {
        q.x += q.vx; q.y += q.vy; q.r += 0.45;
        var g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.r);
        g.addColorStop(0, 'rgba(235,228,214,' + (q.a * (1 - k)) + ')'); g.addColorStop(1, 'rgba(235,228,214,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 7); ctx.fill();
      });
      requestAnimationFrame(tick);
    })(t0);
  };

  Board.prototype.commit = function (m) {
    var prevTo = this.hist.length ? this.hist[this.hist.length - 1].t : -1;
    var name = E.moveName(this.pos, m, prevTo);
    this.animate(m, 1);
    E.make(this.pos, m);
    this.hist.push({ m: m, usi: E.usi(m), name: name, t: m.t });
    this.renderHand(); this.renderKifu();
  };

  Board.prototype.userMove = async function (m) {
    var tok = this.token;
    this.sel = null; this.clearInk(); this.scanEl.innerHTML = '';
    this.commit(m);
    this.busy = true; this.paintSel();
    await wait(380);
    if (tok !== this.token) return;
    await this.defend(tok);
  };

  // 玉方の番: 逃げ道を全部読んで、いちばん長く逃げる手を指す（読んだ跡を盤に描く）
  Board.prototype.defend = async function (tok) {
    var limit = this.prob.len + 6 - this.ply();
    this.say('玉方が逃げ道を読んでいます…', 'tb-think');
    var main = this.onMain() ? this.prob.pv[this.ply()] : '';
    var res = await ask({ type: 'reply', sfen: E.toSfen(this.pos, true), budget: limit, main: main });
    if (tok !== this.token) return;
    if (res.error) { this.say('読みでつまずきました: ' + res.error); this.busy = false; return; }
    if (res.mated) { this.finish(); return; }
    await this.drawThinking(res, tok);
    if (tok !== this.token) return;
    var m = E.findUsi(this.pos, res.choice);
    this.commit(m);
    await wait(420);
    if (tok !== this.token) return;
    this.clearInk();
    this.busy = false;
    if (res.escape) {
      this.say('この王手では詰みません。玉は ' + this.hist[this.hist.length - 1].name + ' と逃げて、もう捕まりません。「一手戻す」で別の王手を。', 'tb-bad');
      this.legalChecks = []; this.paintSel();
      return;
    }
    this.say('あなたの番です。王手を続けてください。');
    this.refreshTargets();
    if (this.eye) this.runScan();
  };

  Board.prototype.drawThinking = async function (res, tok) {
    var k = E.kingSq(this.pos.b, 1), kx = (k % 9) * 100 + 50, ky = ((k / 9) | 0) * 100 + 50, self = this;
    var evals = res.evals.slice().sort(function (a, b) { return a.eff - b.eff; });
    var step = Math.max(60, Math.min(220, 1300 / evals.length));
    for (var i = 0; i < evals.length; i++) {
      if (tok !== this.token) return;
      var e = evals[i], tx = (e.t % 9) * 100 + 50, ty = ((e.t / 9) | 0) * 100 + 50;
      var fx = e.f >= 0 ? (e.f % 9) * 100 + 50 : kx, fy = e.f >= 0 ? ((e.f / 9) | 0) * 100 + 50 : ky;
      var line = svg('line', { x1: fx, y1: fy, x2: tx, y2: ty, class: 'tb-read' });
      this.ink.appendChild(line);
      if (e.f < 0) this.ink.appendChild(svg('text', { x: tx, y: ty + 12, class: 'tb-read-t' })).textContent = E.KANJI[e.d];
      await wait(step);
      if (e.usi === res.choice) continue;
      var mark;
      if (e.eff === 999) mark = svg('circle', { cx: tx, cy: ty, r: 26, class: 'tb-read-ok' });
      else { mark = svg('path', { d: 'M' + (tx - 18) + ' ' + (ty - 18) + 'l36 36M' + (tx + 18) + ' ' + (ty - 18) + 'l-36 36', class: 'tb-read-x' }); line.classList.add('tb-dead'); }
      this.ink.appendChild(mark);
    }
    var pick = null;
    [].forEach.call(this.ink.querySelectorAll('.tb-read'), function (l) { pick = l; });
    void self; void pick;
    await wait(260);
  };

  Board.prototype.clearInk = function () { while (this.ink.firstChild) this.ink.removeChild(this.ink.firstChild); };

  Board.prototype.finish = function () {
    this.done = true; this.busy = false;
    var n = this.ply(), left = 0, h = this.pos.hand[0];
    for (var t = 1; t < 8; t++) left += h[t];
    var exact = this.onMain() && n === this.prob.len;
    var msg;
    if (exact) msg = '詰みました。' + n + '手、作意（作者の用意した手順）どおりです。';
    else if (n === this.prob.len) msg = '詰みました。' + n + '手。作意とは別の順ですが、同じ手数です。';
    else msg = '詰みました（' + n + '手）。作意は ' + this.prob.len + '手です。';
    if (left) msg += ' 攻方の持駒が ' + left + '枚 余りました。';
    this.say(msg, 'tb-good');
    this.stampEl.innerHTML = '<span>詰</span><small>' + n + '手</small>';
    this.stampEl.className = 'tb-stamp tb-stamp-on';
    clack(true);
    this.paintSel();
    if (this.opts.onSolved) this.opts.onSolved(this.prob, exact);
  };

  Board.prototype.undo = function () {
    if (!this.hist.length) return;
    this.token++; this.busy = false; this.done = false;
    this.stampEl.className = 'tb-stamp';
    this.clearInk(); this.scanEl.innerHTML = '';
    // 攻方の番まで戻す
    do {
      var h = this.hist.pop();
      E.unmake(this.pos, h.m);
      this.animate(h.m, -1);
    } while (this.hist.length && this.pos.side !== 0);
    this.sel = null;
    this.renderHand(); this.renderKifu();
    this.say('戻しました。王手を選び直してください。');
    this.refreshTargets();
    if (this.eye) this.runScan();
  };

  Board.prototype.renderKifu = function () {
    var out = '';
    this.hist.forEach(function (h, i) { out += '<li><span>' + (i + 1) + '</span>' + h.name + '</li>'; });
    this.kifuEl.innerHTML = out || '<li class="tb-empty">（まだ指していません）</li>';
  };

  // 機械の読み: いまの局面の王手を全部調べ、詰むものと詰まないものを盤に書きこむ
  Board.prototype.toggleEye = function () {
    this.eye = !this.eye;
    this.btnEye.classList.toggle('tb-on', this.eye);
    this.btnEye.textContent = this.eye ? '読みを消す' : '機械の読みを見る';
    if (this.eye) this.runScan(); else { this.clearInk(); this.scanEl.innerHTML = ''; }
  };
  Board.prototype.runScan = async function () {
    if (this.done || this.busy || this.pos.side !== 0) return;
    var tok = this.token, self = this;
    var bound = this.onMain() ? this.prob.len - this.ply() : this.prob.len + 6 - this.ply();
    this.scanEl.innerHTML = '<p class="tb-scan-h">いまの王手 ' + this.legalChecks.length + '通りを読んでいます…</p>';
    var prevTo = this.hist.length ? this.hist[this.hist.length - 1].t : -1;
    var res = await ask({ type: 'scan', sfen: E.toSfen(this.pos, true), bound: bound, prevTo: prevTo });
    if (tok !== this.token || !this.eye || this.busy) return;
    this.clearInk();
    var list = res.checks.slice().sort(function (a, b) { return (a.len == null ? 99 : a.len) - (b.len == null ? 99 : b.len); });
    var nMate = list.filter(function (c) { return c.len != null && c.len > 0; }).length;
    var html = '<p class="tb-scan-h">王手 ' + list.length + '通りのうち、' + bound + '手以内に詰むのは ' + nMate + '通り</p><ul>';
    var byTo = {}, nameCount = {};
    list.forEach(function (c) { nameCount[c.name] = (nameCount[c.name] || 0) + 1; });
    list.forEach(function (c) {
      var ok = c.len != null && c.len > 0;
      // 同じ名前の王手が2つ以上あるときは、どこから動いたかを添える（例: ▲４三金（４四から））
      var nm = c.name;
      if (nameCount[c.name] > 1 && c.f >= 0) nm += '<small>（' + E.ZEN[9 - (c.f % 9)] + E.KAN[((c.f / 9) | 0) + 1] + 'から）</small>';
      html += '<li class="' + (ok ? 'tb-y' : 'tb-n') + '"><span>' + nm + '</span><em>' + (ok ? c.len + '手で詰む' : (c.len === -1 ? '読み切れず' : '詰まない')) + '</em></li>';
      var tx = (c.t % 9) * 100 + 50, ty = ((c.t / 9) | 0) * 100 + 50;
      if (c.f >= 0) {
        var fx = (c.f % 9) * 100 + 50, fy = ((c.f / 9) | 0) * 100 + 50;
        self.ink.appendChild(svg('line', { x1: fx, y1: fy, x2: tx, y2: ty, class: ok ? 'tb-arrow tb-arrow-y' : 'tb-arrow' }));
      }
      // 同じ升に行く王手はまとめる（詰むものがあればそれを見せる）
      var g = byTo[c.t];
      if (!g || (ok && !(g.len > 0)) || (ok && g.len > 0 && c.len < g.len)) byTo[c.t] = c;
    });
    Object.keys(byTo).forEach(function (k) {
      var c = byTo[k], ok = c.len != null && c.len > 0, tx = (c.t % 9) * 100 + 50, ty = ((c.t / 9) | 0) * 100 + 50;
      if (c.f < 0 && !self.pos.b[c.t]) self.ink.appendChild(svg('text', { x: tx, y: ty + 17, class: ok ? 'tb-ghost tb-ghost-y' : 'tb-ghost' })).textContent = E.KANJI[c.d];
      var lab = svg('text', { x: tx + 34, y: ty - 18, class: ok ? 'tb-lab tb-lab-y' : 'tb-lab' });
      lab.textContent = ok ? String(c.len) : '×';
      self.ink.appendChild(lab);
    });
    this.scanEl.innerHTML = html + '</ul>';
  };

  // 答え: はじめから作意を一手ずつ
  Board.prototype.playAnswer = async function () {
    this.reset();
    var tok = this.token, pv = this.prob.pv;
    this.busy = true; this.paintSel();
    this.say('作意を並べています。');
    for (var i = 0; i < pv.length; i++) {
      await wait(i ? 900 : 400);
      if (tok !== this.token) return;
      var m = E.findUsi(this.pos, pv[i]);
      this.commit(m);
    }
    await wait(500);
    if (tok !== this.token) return;
    this.finish();
  };

  // 逆算の見せ方: 詰上りから一手ずつ戻す
  Board.prototype.playBackward = async function () {
    this.reset();
    var tok = this.token, pv = this.prob.pv, i;
    for (i = 0; i < pv.length; i++) { var m = E.findUsi(this.pos, pv[i]); this.commit(m); }
    this.renderAll(); this.busy = true; this.paintSel();
    this.say('詰上りの形です。ここから一手ずつ、さかのぼります。');
    await wait(1400);
    while (this.hist.length) {
      if (tok !== this.token) return;
      var h = this.hist.pop();
      E.unmake(this.pos, h.m);
      this.animate(h.m, -1);
      this.renderHand(); this.renderKifu();
      this.say('さかのぼって ' + (this.hist.length) + '手目の局面。');
      await wait(950);
    }
    this.busy = false;
    this.say('初形に戻りました。逆算は、この向きで局面を作ります。');
    this.refreshTargets();
  };

  // 飾り駒の検査: 動かない駒を1枚ずつ抜いてみる
  Board.prototype.decoCheck = async function (out) {
    this.reset();
    var tok = this.token, pv = this.prob.pv, q = E.fromSfen(this.prob.sfen), moved = {}, i;
    for (i = 0; i < pv.length; i++) { var m = E.findUsi(q, pv[i]); if (m.f >= 0) moved[m.f] = 1; moved[m.t] = 1; E.make(q, m); }
    var sqs = [];
    for (var s = 0; s < 81; s++) { var pc = this.pos.b[s]; if (pc && Math.abs(pc) !== 8 && !moved[s]) sqs.push(s); }
    this.busy = true; this.paintSel();
    if (!sqs.length) { this.say('この問題は、全部の駒が一度は動くか取られます。'); this.busy = false; return; }
    this.say('最後まで動かない駒が ' + sqs.length + '枚あります。1枚ずつ抜いて読み直します。', 'tb-think');
    var words = { nomate: '抜くと詰まない', short: '抜くと早く詰む', changed: '抜くと手順が変わる', yozume: '抜くと別の詰め方が出る', same: '抜いても同じ（飾り駒）', unknown: '読み切れず' };
    var lines = [], results = [];
    for (i = 0; i < sqs.length; i++) {
      var p = this.pcEls[sqs[i]];
      if (p) p.classList.add('tb-lift', 'tb-out');
      var res = await ask({ type: 'deco', sfen: this.prob.sfen, squares: [sqs[i]], len: this.prob.len, pv: pv });
      if (tok !== this.token) return;
      var r = res.results[0]; results.push(r);
      if (p) { p.classList.remove('tb-lift', 'tb-out'); p.dataset.v = r.verdict === 'same' ? 'deco' : 'role'; p.classList.add('tb-judged'); }
      var nm = E.ZEN[9 - (r.sq % 9)] + E.KAN[((r.sq / 9) | 0) + 1] + E.NAME[Math.abs(this.pos.b[r.sq])];
      lines.push('<li class="' + (r.verdict === 'same' ? 'tb-n' : 'tb-y') + '">' + nm + '<em>' + words[r.verdict] + '</em></li>');
      if (out) out.innerHTML = '<ul>' + lines.join('') + '</ul>';
      this.say('抜いて読み直しています（' + (i + 1) + ' / ' + sqs.length + '）', 'tb-think');
    }
    res = { results: results };
    if (out) out.innerHTML = '<ul>' + lines.join('') + '</ul>';
    var nDeco = res.results.filter(function (r) { return r.verdict === 'same'; }).length;
    this.say(nDeco ? '飾り駒が ' + nDeco + '枚ありました。' : '動かない ' + sqs.length + '枚は、どれも抜くと詰み方が変わります。飾り駒はありません。', nDeco ? 'tb-bad' : 'tb-good');
    this.busy = false;
  };

  var audioReady = false;
  function unlockAudio() { if (audioReady) return; audioReady = true; try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { } }

  window.TsumeBoard = Board;
})();
