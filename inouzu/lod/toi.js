// 問い合わせは、読む人のパソコンの中だけで動く。重い計算で画面が止まらないように、別の働き手（worker）に任せる。
const $ = (s) => document.querySelector(s), ta = $('#shiki'), hiku = $('#hiku'), jo = $('#joukyou'), ke = $('#kekka');
const PRE = { 'https://yuichi916.github.io/inouzu/lod/goi#': 'ino:', 'http://www.wikidata.org/entity/': 'wd:', 'http://data.e-stat.go.jp/lod/sac/': 'sac:', 'https://yuichi916.github.io/inouzu/lod/': '' };
let w = null, ban = 0;
function worker() {
  if (w) return w;
  w = new Worker('toi-worker.js', { type: 'module' });
  w.onmessage = ({ data }) => {
    if (data.joukyou) { jo.textContent = data.joukyou; return; }
    if (data.ban !== ban) return;
    hiku.disabled = false;
    if (data.error) { jo.textContent = 'うまく引けませんでした：' + data.error; ke.replaceChildren(); return; }
    miseru(data);
  };
  w.onerror = () => { hiku.disabled = false; w = null; jo.textContent = '問い合わせの部品を読みこめませんでした。通信を確かめて、もう一度押してください。'; };
  return w;
}
function mono(v) {
  if (!v) return document.createTextNode('');
  if (v.t !== 'NamedNode') return document.createTextNode(v.v);
  const a = document.createElement('a'); let s = v.v;
  for (const k in PRE) if (s.startsWith(k)) { s = PRE[k] + s.slice(k.length); break; }
  try { s = decodeURI(s); } catch { /* そのまま見せる */ }
  a.textContent = s.length > 70 ? s.slice(0, 68) + '…' : s; if (/^https?:/.test(v.v)) a.href = v.v; return a;
}
function miseru({ cols, rows, n, ms }) {
  jo.textContent = `${n.toLocaleString()}行（${(ms / 1000).toFixed(1)}秒）` + (n > rows.length ? `。はじめの${rows.length}行を見せています。` : '');
  const t = document.createElement('table'), h = t.createTHead().insertRow(), b = t.createTBody();
  const su = cols.map((c) => rows.length && rows.every((r) => !r[c] || (r[c].t === 'Literal' && r[c].v !== '' && !/^0\d/.test(r[c].v) && !isNaN(r[c].v))));
  cols.forEach((c, i) => { const th = document.createElement('th'); th.scope = 'col'; th.textContent = c; if (su[i]) th.className = 'su'; h.append(th); });
  for (const r of rows) {
    const tr = b.insertRow();
    cols.forEach((c, i) => {
      const td = tr.insertCell(); td.append(mono(r[c])); if (su[i]) td.className = 'su';
      if (su[i] && c.includes('割合') && r[c]) { const bo = document.createElement('span'); bo.className = 'bo'; bo.style.width = Math.max(1, Math.min(100, +r[c].v)) + '%'; td.append(bo); td.style.minWidth = '130px'; }
    });
  }
  ke.replaceChildren(t); ke.scrollTop = 0;
}
function hikuyo() { hiku.disabled = true; jo.textContent = '引いています。'; worker().postMessage({ ban: ++ban, q: ta.value }); }
hiku.onclick = hikuyo;
for (const b of document.querySelectorAll('.toi-list button')) b.onclick = async () => {
  document.querySelectorAll('.toi-list button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  try { const r = await fetch('toi/' + b.dataset.f); if (!r.ok) throw 0; ta.value = await r.text(); hikuyo(); } catch { jo.textContent = '問い合わせの文を読みこめませんでした。'; }
};
