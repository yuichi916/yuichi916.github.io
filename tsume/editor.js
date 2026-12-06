/* 自分の詰将棋を並べて、機械に解かせる盤。index.html の #jibun に組み立てる */
(function () {
  'use strict';
  var E = window.TsumeEngine, KJ = E.KANJI, NAME = E.NAME;
  var BOX = [7, 6, 5, 4, 3, 2, 1];          // 飛 角 金 銀 桂 香 歩
  var CANPRO = { 1: 1, 2: 1, 3: 1, 4: 1, 6: 1, 7: 1 };
  var HOME = 'https://yuichi916.github.io/tsume/';
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function sqName(s) { return E.ZEN[9 - (s % 9)] + E.KAN[((s / 9) | 0) + 1]; }
  function base(a) { return a > 8 ? a - 8 : a; }
  // SFEN の盤と持駒の欄が、9段×9マス・正しい駒の字・上限までの枚数になっているか（だめなら理由）
  function shapeError(rows, hs) {
    var rs = rows.split('/');
    if (rs.length !== 9) return '段の数が' + rs.length + 'です';
    for (var r = 0; r < 9; r++) {
      var n = 0, pro = false;
      for (var i = 0; i < rs[r].length; i++) {
        var ch = rs[r][i];
        if (ch === '+') { if (pro) return '「+」が続いています'; pro = true; continue; }
        if (ch >= '1' && ch <= '9') { if (pro) return '「+」のあとに数字があります'; n += +ch; continue; }
        if (!/[plnsgbrk]/i.test(ch)) return '「' + ch + '」は駒の字ではありません';
        if (pro && /[gk]/i.test(ch)) return '金と玉は成れません';
        pro = false; n++;
      }
      if (pro) return '段の終わりに「+」があります';
      if (n !== 9) return (r + 1) + '段目のマスの数が' + n + 'です';
    }
    if (hs !== '-') {
      var m, re = /(\d*)([A-Za-z])/g, seen = '';
      while ((m = re.exec(hs))) {
        seen += m[0];
        var t = 'plnsgbr'.indexOf(m[2].toLowerCase()) + 1, k = m[1] ? +m[1] : 1;
        if (!t) return '持駒に「' + m[2] + '」があります';
        if (k > E.TOTAL[t]) return '持駒の' + NAME[t] + 'が' + k + '枚です';
      }
      if (seen !== hs) return '持駒の欄が読めません';
    }
    return null;
  }

  function Editor(root, opts) {
    this.root = root; this.opts = opts || {};
    this.b = new Int8Array(81); this.hand = new Int8Array(8);
    this.tool = null; this.lift = null; this.pro = false;
    this.build();
    this.setSfen('4k4/9/9/9/9/9/9/9/9 b G 1');
    this.idle();
  }

  Editor.prototype.build = function () {
    var r = this.root, self = this;
    r.innerHTML = '';
    var edit = el('div', 'ed-edit'), play = el('div', 'ed-play');
    // 盤
    var stage = el('div', 'tb-stage ed-stage'), table = el('div', 'tb-table');
    var handW = el('div', 'tb-dai tb-dai-w', '<div class="tb-dai-k">玉方の持駒</div><div class="tb-dai-v">残り全部</div>');
    var board = el('div', 'tb-board');
    var files = el('div', 'tb-files'), ranks = el('div', 'tb-ranks');
    for (var i = 0; i < 9; i++) { files.appendChild(el('span', null, E.ZEN[9 - i])); ranks.appendChild(el('span', null, E.KAN[i + 1])); }
    var cells = el('div', 'tb-cells'); this.cellEls = [];
    for (var s = 0; s < 81; s++) {
      var c = el('div', 'tb-cell ed-cell'); c.dataset.sq = s;
      c.style.left = (s % 9) * 100 / 9 + '%'; c.style.top = ((s / 9) | 0) * 100 / 9 + '%';
      cells.appendChild(c); this.cellEls.push(c);
    }
    var pieces = el('div', 'tb-pieces');
    board.appendChild(el('div', 'tb-grid')); board.appendChild(cells); board.appendChild(pieces);
    board.appendChild(files); board.appendChild(ranks);
    var handB = el('div', 'tb-dai tb-dai-b', '<div class="tb-dai-k">攻方の持駒</div><div class="tb-dai-p ed-hand"></div>');
    table.appendChild(handW); table.appendChild(board); table.appendChild(handB);
    stage.appendChild(table);
    // 駒箱
    var box = el('div', 'ed-box');
    box.innerHTML = '<div class="ed-box-h">駒箱<small>駒をえらんで、盤か攻方の駒台を押す</small></div>' +
      '<div class="ed-row" data-side="0"><span class="ed-who">攻方</span></div>' +
      '<div class="ed-row" data-side="1"><span class="ed-who">玉方</span></div>' +
      '<div class="ed-tools"><button type="button" class="ed-t" data-act="pro" aria-pressed="false">成駒にする</button>' +
      '<button type="button" class="ed-t" data-act="erase" aria-pressed="false">消しゴム</button></div>' +
      '<div class="ed-lift" hidden></div>';
    this.rows = [box.querySelector('[data-side="0"]'), box.querySelector('[data-side="1"]')];
    this.liftEl = box.querySelector('.ed-lift');
    this.proBtn = box.querySelector('[data-act="pro"]'); this.eraseBtn = box.querySelector('[data-act="erase"]');
    var warn = el('p', 'ed-warn');
    var bar = el('div', 'ed-bar');
    function btn(label, fn, cls) { var b = el('button', 'go' + (cls ? ' ' + cls : ''), label); b.type = 'button'; b.addEventListener('click', fn); bar.appendChild(b); return b; }
    this.btnSolve = btn('この詰将棋を解いてもらう', function () { self.solve(); }, 'ed-main');
    this.btnStop = btn('読むのをやめる', function () { self.stop(); }); this.btnStop.hidden = true;
    btn('盤を空にする', function () { self.setSfen('4k4/9/9/9/9/9/9/9/9 b - 1'); self.idle('玉だけにしました。駒箱から駒をえらんで並べてください。'); });
    btn('上の問題を写す', function () { var h = window.__tsumeHero; if (h && h.prob) { self.setSfen(h.prob.sfen); self.idle('上の盤の「' + h.prob.title + '」を写しました。駒を足したり抜いたりして、解かせてみてください。'); } });
    btn('この局面のアドレスを写す', function () { self.share(); });
    var io = el('details', 'ed-io');
    io.innerHTML = '<summary>SFEN（局面を1行で書いた文字）で入れる・写す</summary><div><input type="text" class="ed-sfen" spellcheck="false" aria-label="SFEN"><button type="button" class="go ed-read">読みこむ</button></div><p class="ed-io-n">将棋所・ShogiGUI・ShogiHome などの「局面のコピー（SFEN）」をそのまま貼れます。</p>';
    this.sfenIn = io.querySelector('.ed-sfen');
    io.querySelector('.ed-read').addEventListener('click', function () { self.readSfen(self.sfenIn.value); });
    var slip = el('div', 'tb-slip ed-slip');
    this.slipEl = slip;
    var left = el('div', 'ed-left'); left.appendChild(stage); left.appendChild(warn);
    var right = el('div', 'ed-right'); right.appendChild(box); right.appendChild(bar); right.appendChild(io);
    edit.appendChild(left); edit.appendChild(right); edit.appendChild(slip);
    r.appendChild(edit); r.appendChild(play);
    this.editEl = edit; this.playEl = play; this.boardEl = board; this.piecesEl = pieces; this.handEl = handB.querySelector('.ed-hand'); this.warnEl = warn;
    cells.addEventListener('click', function (ev) { var c = ev.target.closest('.tb-cell'); if (c) self.clickSq(+c.dataset.sq); });
    pieces.addEventListener('click', function (ev) { var p = ev.target.closest('.tb-pc'); if (p) self.clickSq(+p.dataset.sq); });
    handB.addEventListener('click', function (ev) { var p = ev.target.closest('.tb-hp'); self.clickHand(p ? +p.dataset.t : 0); });
    box.addEventListener('click', function (ev) {
      if (self.solving) self.stop();
      var b = ev.target.closest('button'); if (!b) { if (self.lift != null) self.toBox(); return; }
      if (b.dataset.act === 'pro') { self.pro = !self.pro; self.renderBox(); return; }
      if (b.dataset.act === 'erase') { self.tool = self.tool === 'erase' ? null : 'erase'; self.lift = null; self.renderAll(); return; }
      if (b.dataset.lift) { self.liftAct(b.dataset.lift); return; }
      if (b.dataset.t) {
        var t = +b.dataset.t, sd = +b.dataset.side;
        if (self.lift != null) { self.toBox(); return; }
        var cur = self.tool;
        self.tool = (cur && cur.t === t && cur.side === sd) ? null : { t: t, side: sd };
        self.renderAll();
      }
    });
  };

  // 盤・駒台にある駒の数（成駒は元の駒に数える）
  Editor.prototype.used = function () {
    var u = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (var s = 0; s < 81; s++) { var a = Math.abs(this.b[s]); if (a) u[a === 8 ? 8 : base(a)]++; }
    for (var t = 1; t < 8; t++) u[t] += this.hand[t];
    return u;
  };
  Editor.prototype.left = function (t) { var u = this.used(); return t === 8 ? (u[8] ? 0 : 1) : E.TOTAL[t] - u[t]; };

  Editor.prototype.setSfen = function (sf) {
    if (this.solving) this.stop();
    var p = E.fromSfen(sf);
    this.b = new Int8Array(p.b); this.hand = new Int8Array(p.hand[0]);
    this.tool = null; this.lift = null;
    if (this.result) this.result = null;
    this.renderAll();
  };
  Editor.prototype.sfen = function () {
    var p = new E.Pos(); p.b.set(this.b); p.hand[0].set(this.hand); p.side = 0;
    return E.toSfen(p, false);
  };
  Editor.prototype.pos = function () { var p = E.fromSfen(this.sfen()); return p; };

  Editor.prototype.readSfen = function (txt) {
    var t = String(txt || '').trim().replace(/^position\s+/, '').replace(/^sfen\s+/, '').replace(/\s+moves\b.*$/, '');
    if (!/^[1-9plnsgbrkPLNSGBRK+\/]+\s+[bw]/.test(t)) { this.idle('SFEN として読めませんでした。「4k4/9/4P4/9/9/9/9/9/9 b G 1」のような形です。', true); return false; }
    var parts = t.split(/\s+/), bad = shapeError(parts[0], parts[2] || '-');
    if (bad) { this.idle('SFEN として読めませんでした（' + bad + '）。', true); return false; }
    if (parts[1] === 'w') { this.idle('玉方の手番の局面です。詰将棋は攻方（先手）の番から始まる局面を入れてください。', true); return false; }
    // 玉方の持駒の欄は読まない（詰将棋では残り全部）
    var hs = '', m, re = /(\d*)([A-Za-z])/g, src = parts[2] || '-';
    while ((m = re.exec(src))) if (m[2] === m[2].toUpperCase()) hs += m[1] + m[2];
    this.setSfen(parts[0] + ' b ' + (hs || '-') + ' 1');
    this.idle('局面を読みこみました。');
    return true;
  };

  Editor.prototype.renderAll = function () { this.renderBoard(); this.renderHand(); this.renderBox(); this.renderWarn(); };
  Editor.prototype.renderBoard = function () {
    var out = '';
    for (var s = 0; s < 81; s++) {
      var pc = this.b[s]; if (!pc) continue;
      var a = Math.abs(pc);
      out += '<div class="tb-pc' + (pc < 0 ? ' tb-w' : '') + (a > 8 ? ' tb-pro' : '') + (a === 8 ? ' tb-k' : '') + (this.lift === s ? ' tb-lift ed-lifted' : '') +
        '" data-sq="' + s + '" style="--x:' + (s % 9) + ';--y:' + ((s / 9) | 0) + '"><i>' + KJ[a] + '</i></div>';
    }
    this.piecesEl.innerHTML = out;
    var t = this.tool, lifting = this.lift != null;
    this.boardEl.classList.toggle('ed-placing', !!(t && t !== 'erase') || lifting);
    this.boardEl.classList.toggle('ed-erasing', t === 'erase');
  };
  Editor.prototype.renderHand = function () {
    var out = '';
    for (var i = 0; i < BOX.length; i++) {
      var t = BOX[i]; if (!this.hand[t]) continue;
      out += '<button type="button" class="tb-hp" data-t="' + t + '" aria-label="持駒の' + NAME[t] + 'を1枚減らす"><i>' + KJ[t] + '</i>' + (this.hand[t] > 1 ? '<b>' + this.hand[t] + '</b>' : '') + '</button>';
    }
    var t0 = this.tool, canAdd = (t0 && t0 !== 'erase' && t0.t !== 8) || (this.lift != null && Math.abs(this.b[this.lift]) !== 8);
    this.handEl.innerHTML = out || '<span class="tb-none">' + (canAdd ? 'ここを押すと持駒に入ります' : 'なし') + '</span>';
    this.handEl.classList.toggle('ed-target', !!canAdd);
  };
  Editor.prototype.renderBox = function () {
    var self = this;
    [0, 1].forEach(function (sd) {
      var row = self.rows[sd], html = '<span class="ed-who">' + (sd ? '玉方' : '攻方') + '</span>';
      var list = sd ? [8].concat(BOX) : BOX;
      list.forEach(function (t) {
        var face = (self.pro && CANPRO[t]) ? t + 8 : t, n = self.left(t);
        var on = self.tool && self.tool !== 'erase' && self.tool.t === t && self.tool.side === sd;
        html += '<button type="button" class="tb-hp ed-bp' + (sd ? ' ed-bw' : '') + (face > 8 ? ' tb-pro' : '') + (on ? ' tb-on' : '') + '"' + (n <= 0 ? ' disabled' : '') +
          ' data-t="' + t + '" data-side="' + sd + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + (sd ? '玉方の' : '攻方の') + NAME[face] + '（残り' + n + '枚）"><i>' + KJ[face] + '</i>' + (t !== 8 ? '<b>' + n + '</b>' : '') + '</button>';
      });
      row.innerHTML = html;
    });
    this.proBtn.setAttribute('aria-pressed', this.pro ? 'true' : 'false');
    this.eraseBtn.setAttribute('aria-pressed', this.tool === 'erase' ? 'true' : 'false');
    // 持ち上げた駒の操作
    if (this.lift != null) {
      var pc = this.b[this.lift], a = Math.abs(pc);
      var h = '<span>' + (pc > 0 ? '▲' : '△') + sqName(this.lift) + NAME[a] + ' を持ち上げています。置きたい升を押してください。</span>';
      if (CANPRO[base(a)]) h += '<button type="button" class="ed-t" data-lift="pro">' + (a > 8 ? '成りを戻す' : '成る') + '</button>';
      if (a !== 8) h += '<button type="button" class="ed-t" data-lift="flip">向きを変える</button>';
      h += '<button type="button" class="ed-t" data-lift="box">駒箱へ戻す</button>';
      this.liftEl.innerHTML = h; this.liftEl.hidden = false;
    } else { this.liftEl.hidden = true; this.liftEl.innerHTML = ''; }
  };
  Editor.prototype.renderWarn = function () {
    var err = E.problemError(this.pos());
    this.warnEl.textContent = err || '';
    this.btnSolve.disabled = !!err || this.solving;
    if (this.sfenIn && document.activeElement !== this.sfenIn) this.sfenIn.value = this.sfen();
  };

  Editor.prototype.changed = function () {
    this.result = null;
    if (!this.solving) this.idle();
    this.renderAll();
  };

  Editor.prototype.clickSq = function (sq) {
    if (this.solving) this.stop();
    var t = this.tool, pc = this.b[sq];
    if (this.lift != null) {
      if (this.lift === sq) { this.lift = null; this.renderAll(); return; }
      var mv = this.b[this.lift];
      // 玉の上には置かない（その玉を持ち上げ直す）。ほかの駒の上に置くと、その駒は駒箱へ戻る
      if (Math.abs(pc) === 8) { this.lift = sq; this.renderAll(); return; }
      this.b[sq] = mv; this.b[this.lift] = 0; this.lift = null; this.changed(); return;
    }
    if (t === 'erase') { if (pc) { this.b[sq] = 0; this.changed(); } return; }
    if (t) {
      var face = (this.pro && CANPRO[t.t]) ? t.t + 8 : t.t, want = t.side ? -face : face;
      if (pc === want) { this.b[sq] = 0; this.changed(); return; }
      if (t.t === 8) {
        // 玉は1枚だけ。別の升を押したら、そこへ動かす
        for (var s = 0; s < 81; s++) if (this.b[s] === -8) this.b[s] = 0;
        this.b[sq] = -8; this.tool = null; this.changed(); return;
      }
      if (this.left(t.t) <= 0 && !(pc && base(Math.abs(pc)) === t.t)) { this.idle(NAME[t.t] + 'は駒箱に残っていません。', true); return; }
      if (Math.abs(pc) === 8) return;
      this.b[sq] = want;
      if (this.left(t.t) <= 0) this.tool = null;
      this.changed(); return;
    }
    if (pc) { this.lift = sq; this.renderAll(); }
  };
  Editor.prototype.clickHand = function (t) {
    if (this.solving) this.stop();
    var tool = this.tool;
    if (this.lift != null) {
      var a = Math.abs(this.b[this.lift]);
      if (a !== 8) { this.hand[base(a)]++; this.b[this.lift] = 0; this.lift = null; this.changed(); }
      return;
    }
    if (tool && tool !== 'erase' && tool.t !== 8) {
      if (this.left(tool.t) <= 0) { this.idle(NAME[tool.t] + 'は駒箱に残っていません。', true); return; }
      this.hand[tool.t]++; this.changed(); return;
    }
    if (t && this.hand[t]) { this.hand[t]--; this.changed(); }
  };
  Editor.prototype.toBox = function () {
    if (this.lift == null) return;
    if (this.solving) this.stop();
    this.b[this.lift] = 0; this.lift = null; this.changed();
  };
  Editor.prototype.liftAct = function (act) {
    var s = this.lift; if (s == null) return;
    if (this.solving) this.stop();
    var pc = this.b[s], a = Math.abs(pc), sg = pc > 0 ? 1 : -1;
    if (act === 'pro' && CANPRO[base(a)]) this.b[s] = sg * (a > 8 ? a - 8 : a + 8);
    else if (act === 'flip' && a !== 8) this.b[s] = -pc;
    else if (act === 'box') { this.toBox(); return; }
    this.changed();
  };

  // 紙に書く
  Editor.prototype.idle = function (msg, bad) {
    this.slipEl.innerHTML = '<div class="tb-slip-h">機械の読み</div><p class="ed-msg' + (bad ? ' ed-bad' : '') + '">' +
      (msg || '駒を並べたら「この詰将棋を解いてもらう」を押してください。攻方の持駒は、駒箱で駒をえらんで駒台を押すと入ります。玉方の持駒は、盤と駒台に無い駒ぜんぶです。') + '</p>';
  };

  // 解く（重いので専用の係を立て、やめるときは係ごと止める）
  Editor.prototype.solve = function () {
    var self = this, sf = this.sfen(), err = E.problemError(E.fromSfen(sf));
    if (err) { this.idle(err, true); return; }
    this.stop();
    this.solving = true; this.btnStop.hidden = false; this.btnSolve.disabled = true;
    var log = [], w = new Worker('worker.js');
    this.worker = w;
    var t0 = Date.now();
    function draw(extra) {
      self.slipEl.innerHTML = '<div class="tb-slip-h">機械の読み</div><ul class="ed-log">' + log.map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ul>' + (extra || '');
    }
    draw('<p class="ed-msg">読みはじめます…</p>');
    w.onmessage = function (ev) {
      var m = ev.data;
      if (m.progress) {
        if (m.stage === 'len') { if (m.d > 1) log[0] = (m.d - 2) + '手までには詰まない'; draw('<p class="ed-msg">' + m.d + '手で詰むか読んでいます…（' + ((Date.now() - t0) / 1000).toFixed(0) + '秒）</p>'); }
        else if (m.stage === 'pv') { log[0] = m.d + '手で詰む'; draw('<p class="ed-msg">作意（いちばん短い詰め方）をたどっています…</p>'); }
        else if (m.stage === 'audit') { draw('<p class="ed-msg">' + m.k + '手目のほかの手を読んでいます（' + m.k + ' / ' + m.n + '）</p>'); }
        return;
      }
      self.finishSolve(m, sf);
    };
    w.onerror = function (e) { self.finishSolve({ error: String(e.message || e) }, sf); };
    w.postMessage({ type: 'solve', id: 1, sfen: sf, max: 31, ms: 30000, auditMs: 30000, extra: 4 });
  };
  Editor.prototype.stop = function () {
    if (this.worker) { this.worker.terminate(); this.worker = null; }
    if (this.solving) { this.solving = false; this.btnStop.hidden = true; this.idle('読むのをやめました。'); this.renderWarn(); }
  };

  Editor.prototype.finishSolve = function (r, sf) {
    if (this.worker) { this.worker.terminate(); this.worker = null; }
    this.solving = false; this.btnStop.hidden = true; this.renderWarn();
    var h = '<div class="tb-slip-h">機械の読み</div>';
    if (r.error) { this.idle('読みでつまずきました: ' + r.error, true); return; }
    if (r.bad) { this.idle(r.bad, true); return; }
    if (r.nomate) { this.idle(r.upto + '手以内では詰みませんでした。王手をかけ続けても、玉が逃げ切ります。', true); return; }
    if (r.aborted) {
      this.idle((r.found ? r.found + '手で詰むところまでは分かりましたが、' : (r.reached > 0 ? r.reached + '手以内には詰まないところまで読みましたが、' : '')) +
        '時間内に読み切れませんでした。このページの読みは、短い問題向けの簡易版です。', true);
      return;
    }
    this.result = { sfen: sf, len: r.len, pv: r.pv };
    var clean = !r.yozume.length && !r.hendo.length && !r.left && !r.unknown;
    h += '<p class="ed-big">' + r.len + '手で詰みます</p>';
    h += '<ol class="tb-kifu">' + r.names.map(function (n, i) { return '<li><span>' + (i + 1) + '</span>' + n + '</li>'; }).join('') + '</ol>';
    function mv(o) { return o.ply + '手目 ' + o.name + (o.from >= 0 && o.from != null ? '' : '') + '（全部で' + o.len + '手）'; }
    var rows = [];
    rows.push(['別の詰め方（余詰）', r.yozume.length ? r.yozume.slice(0, 4).map(mv).join('<br>') + (r.yozume.length > 4 ? '<br>ほか' + (r.yozume.length - 4) + '通り' : '') : 'なし<small>作意より' + r.extra + '手長いところまで</small>', !!r.yozume.length]);
    rows.push(['最後の1手だけの別解', r.last.length ? r.last.map(function (o) { return o.name; }).join('、') + '<small>多くの場で許される傷</small>' : 'なし', false]);
    rows.push(['同じ手数の逃げ方（変同）', r.hendo.length ? r.hendo.slice(0, 4).map(mv).join('<br>') : 'なし', !!r.hendo.length]);
    rows.push(['詰んだとき余る持駒', r.left ? r.left + '枚' : 'なし', !!r.left]);
    if (r.unknown) rows.push(['時間内に読み切れなかった手', r.unknown + '通り', true]);
    h += '<ul class="ed-check">' + rows.map(function (x) { return '<li class="' + (x[2] ? 'ed-ng' : 'ed-ok') + '"><span>' + x[0] + '</span><em>' + x[1] + '</em></li>'; }).join('') + '</ul>';
    h += '<p class="ed-verdict">' + (clean ? 'この読みの範囲では、傷は見つかりませんでした。' : '赤い行を直すと、完全作に近づきます。') + '</p>';
    h += '<p class="ed-fine">合駒は「取られて2手延びるだけなら数えない」近似です。送る前には、別の解図ソフトでも確かめてください。</p>';
    h += '<div class="ed-acts"><button type="button" class="go ed-play-btn">この盤で指してみる</button></div>';
    this.slipEl.innerHTML = h;
    var self = this;
    this.slipEl.querySelector('.ed-play-btn').addEventListener('click', function () { self.play(); });
    if (this.opts.onSolved) this.opts.onSolved(r);
  };

  // 解いた問題を、上と同じ盤で指す（玉方は機械が逃げる）
  Editor.prototype.play = function () {
    if (!this.result) return;
    var self = this, prob = { id: 'mine', title: 'あなたの問題', len: this.result.len, sfen: this.result.sfen, pv: this.result.pv };
    this.playEl.innerHTML = '';
    var bar = el('div', 'mini-acts'), host = el('div', 'tb'), out = el('div', 'mini-out');
    var back = el('button', 'go', '並べる盤に戻る'); back.type = 'button';
    var deco = el('button', 'go', '動かない駒を1枚ずつ抜く（飾り駒）'); deco.type = 'button';
    bar.appendChild(back); bar.appendChild(deco);
    this.playEl.appendChild(bar); this.playEl.appendChild(host); this.playEl.appendChild(out);
    var b = new window.TsumeBoard(host, { hint: 'あなたの問題です。王手をかけてください。玉方は機械が逃げます。' });
    b.load(prob);
    back.addEventListener('click', function () { self.root.classList.remove('ed-playing'); self.playEl.innerHTML = ''; self.root.scrollIntoView({ block: 'start' }); });
    deco.addEventListener('click', function () { if (b.eye) b.toggleEye(); b.decoCheck(out); });
    this.root.classList.add('ed-playing');
    this.playBoard = b;
    this.root.scrollIntoView({ block: 'start' });
  };

  Editor.prototype.share = function () {
    var url = HOME + '?sfen=' + encodeURIComponent(this.sfen()) + '#jibun', self = this;
    function done(ok) { self.idle((ok ? 'この局面のアドレスを写しました。' : 'この局面のアドレスです。') + '開くと、この盤に同じ局面が並んで、すぐ読みはじめます。<br><code class="ed-url">' + url.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</code>'); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { done(true); }, function () { done(false); });
    else done(false);
  };

  window.TsumeEditor = Editor;
})();
