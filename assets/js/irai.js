/* 頼みたいこと・仕事の依頼（irai.html）。入力を確かめて、Google フォームへ直接送る。サーバーは持たない。
   回答は非公開のシートにたまり、作者にはメールで届く。 */
(function () {
  var FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSd0WUokcR0niZOxNHjgecKuNDGaL8Kq4KslaOXOQZLczzbx8w/formResponse';
  var ENTRY = { kind: 'entry.692179555', body: 'entry.1718590606', reply: 'entry.137694437', name: 'entry.2142079161', topic: 'entry.1150882893' };
  var MIN_BODY = 5;      // これより短い内容は送らない
  var MIN_MS = 3000;     // 開いてすぐの送信は、もう一度押してもらう（機械よけ）

  var d = document;
  var form = d.getElementById('iraiForm');
  if (!form) return;
  var done = d.getElementById('iraiDone');
  var out = d.getElementById('f-out');
  var send = d.getElementById('f-send');
  var openedAt = Date.now();
  var f = {
    body: d.getElementById('f-body'), reply: d.getElementById('f-reply'), name: d.getElementById('f-name'),
    topic: d.getElementById('f-topic'), site: d.getElementById('f-site')
  };

  // 返事の宛先: メールアドレス、X の @ID、x.com / twitter.com のアドレスのどれか
  function replyOk(s) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ||
      /^[@＠][A-Za-z0-9_]{1,15}$/.test(s) ||
      /^(https?:\/\/)?(www\.)?(x|twitter)\.com\/[A-Za-z0-9_]{1,15}\/?$/i.test(s);
  }

  function showErr(id, msg) {
    var e = d.getElementById('e-' + id);
    var box = e.closest('.irai-f');
    if (msg) { e.textContent = msg; e.hidden = false; box.classList.add('bad'); }
    else { e.textContent = ''; e.hidden = true; box.classList.remove('bad'); }
    return !msg;
  }

  function read() {
    var k = form.querySelector('input[name=kind]:checked');
    return {
      kind: k ? k.value : '',
      body: f.body.value.trim(),
      reply: f.reply.value.trim().replace(/^＠/, '@'),
      name: f.name.value.trim(),
      topic: f.topic.checked ? 'はい' : 'いいえ',
      site: f.site.value
    };
  }

  function check(v) {
    var ok = true, first = null;
    function mark(id, msg, el) { if (!showErr(id, msg)) { ok = false; if (!first) first = el; } }
    mark('kind', v.kind ? '' : 'どちらかを選んでください', form.querySelector('input[name=kind]'));
    mark('body', !v.body ? '内容を書いてください' : v.body.length < MIN_BODY ? 'もう少しくわしく書いてください' : '', f.body);
    mark('reply', !v.reply ? '返事の宛先を書いてください' : replyOk(v.reply) ? '' : 'メールアドレスか、X の @ID（@ から）を書いてください', f.reply);
    if (first) first.focus();
    return ok;
  }

  function finish() {
    form.hidden = true;
    done.hidden = false;
    done.focus();
    window.scrollTo(0, 0);
  }

  function count(path, title) {
    try {
      if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: path, title: title, event: true });
    } catch (e) {}
  }

  // 書き直したら、その欄の注意を消す
  form.addEventListener('input', function (ev) {
    var n = ev.target.name;
    if (n === 'kind' || n === 'body' || n === 'reply') showErr(n, '');
  });
  form.addEventListener('change', function (ev) { if (ev.target.name === 'kind') showErr('kind', ''); });

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (send.disabled) return;
    var v = read();
    out.classList.remove('bad');
    out.textContent = '';
    if (v.site) { finish(); return; } // 見えない欄を埋めるのは機械だけ。届いたふりをする
    if (!check(v)) return;
    if (Date.now() - openedAt < MIN_MS) { // 人のこともあるので、届いたふりはしない
      out.textContent = 'まだ送っていません。もう一度「送る」を押してください。';
      out.classList.add('bad');
      return;
    }

    var body = new URLSearchParams();
    body.append(ENTRY.kind, v.kind);
    body.append(ENTRY.body, v.body);
    body.append(ENTRY.reply, v.reply);
    body.append(ENTRY.name, v.name);
    body.append(ENTRY.topic, v.topic);

    send.disabled = true;
    out.textContent = '送っています…';
    fetch(FORM_URL, { method: 'POST', mode: 'no-cors', body: body })
      .then(function () {
        count('irai/sent', '依頼を送った');
        finish();
      })
      .catch(function () {
        // 書いた中身は消さずに残す
        out.textContent = '送れませんでした。通信を確かめて、もう一度押してください。';
        out.classList.add('bad');
      })
      .then(function () { send.disabled = false; });
  });
})();
