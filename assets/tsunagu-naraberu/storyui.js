// 物語の会話の画面。createScene は DOM を使わない進み（テスト用にも）、playScene は画面に出して終わるまで待つ。
// 会話は 1 場面 2〜4 行。クリック・タップ・Enter・Space で次、「とばす」でその場面を終える。話し手の立ち絵を明るく、他を暗く。
import { t } from './i18n.js';
import { CHAR, spritePath } from './characters.js';

const BASE = new URL('./', import.meta.url).href;
const sprite = (id, expr) => BASE + spritePath(id, expr);

export function createScene(lines) {
  let i = 0, done = !lines || lines.length === 0;
  return {
    current: () => (done ? null : lines[i]),
    advance() {
      if (done) return false;
      i++;
      if (i >= lines.length) { done = true; return false; }
      return true;
    },
    skip() { done = true; },
    get done() { return done; },
    get index() { return i; },
  };
}

// 右の立ち絵: 左（主人公）以外で、その行までに最後に話した人。まだいなければ、これから最初に話す人。だれもいなければ、いつもの相手（fallback）
export function rightSpeaker(lines, i, left, fallback) {
  for (let k = i; k >= 0; k--) if (lines[k].who !== left) return lines[k].who;
  for (let k = i + 1; k < lines.length; k++) if (lines[k].who !== left) return lines[k].who;
  return fallback;
}

// 「とばす」は、場面が出た直後（0.3 秒）は効かない（2 度押しで、次の場面＝一度きりの結末まで消さないように）
export const skipAllowed = (startAt, now) => now - startAt > 300;

// 次へ・とばすの約束（クリック・キー・コントローラーで同じ）。終わったあとは何もしない
export function sceneControls(scene, finish, render) {
  let ended = false;
  const end = how => { if (ended) return; ended = true; finish(how); };
  return {
    next() { if (ended) return; if (scene.advance()) render(); else end('done'); },
    skip() { if (ended) return; scene.skip(); end('skipped'); },
    get ended() { return ended; },
  };
}

// root: #story。left / right: 左右に立つキャラ（主人公が左）。onLine(line, index): 行が出るたび（声・記録）
// bind({ next, skip }): コントローラー（A で次・Y でとばす）につなぐ口。onKey(): Enter・Space で進めた（キーボードの人と分かる）
// 返り値: 'done'（最後まで読んだ）か 'skipped'（とばした）
export function playScene(root, lines, { left, right, onLine, bind, onKey: onKeyUsed } = {}) {
  return new Promise(resolve => {
    const s = createScene(lines);
    if (s.done) { resolve('done'); return; }
    const $ = sel => root.querySelector(sel);
    const imgL = $('.stp.l'), imgR = $('.stp.r'), name = $('.stname'), text = $('.sttext'), skipBtn = $('.stskip');
    let shownAt = 0;
    const startAt = performance.now();
    const render = () => {
      const line = s.current();
      if (!line) return;
      const onLeft = line.who === left;
      for (const [img, id] of [[imgL, left], [imgR, rightSpeaker(lines, s.index, left, right)]]) {
        if (!id) { img.hidden = true; continue; }
        img.hidden = false;
        const speaking = line.who === id, swap = img.dataset.id !== id;
        if (swap) {   // 人が入れ替わるときは、次の絵が読めるまで前の人の絵を見せない
          img.style.visibility = 'hidden';
          img.onload = () => { img.style.visibility = ''; };
          img.onerror = () => { img.style.visibility = ''; };
        }
        if (speaking) img.src = sprite(id, line.expr);
        else if (swap) img.src = sprite(id, 'normal');
        if (img.complete && img.naturalWidth) img.style.visibility = '';
        img.dataset.id = id;
        img.classList.toggle('dim', !speaking);
      }
      const c = CHAR[line.who];
      name.textContent = c ? c.name : '';
      name.style.setProperty('--cc', c ? c.color.main : '');
      name.classList.toggle('r', !onLeft);
      text.textContent = t(line.key);
      shownAt = performance.now();
      if (onLine) onLine(line, s.index);
    };
    const finish = how => {
      root.removeEventListener('click', onClick);
      removeEventListener('keydown', onKey, true);
      skipBtn.onclick = null;
      if (bind) bind(null);
      resolve(how);
    };
    const ctl = sceneControls(s, finish, render);
    // 出た直後（0.15 秒）の連打で読み飛ばさない
    const next = () => { if (performance.now() - shownAt >= 150) ctl.next(); };
    const onClick = e => { if (e.target.closest('.stskip')) return; next(); };
    const onKey = e => {
      if (e.repeat) return;
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter') {
        e.preventDefault(); e.stopImmediatePropagation();
        if (onKeyUsed) onKeyUsed();
        next();
      }
    };
    const userSkip = () => { if (skipAllowed(startAt, performance.now())) ctl.skip(); };
    skipBtn.onclick = e => { e.stopPropagation(); userSkip(); };
    root.addEventListener('click', onClick);
    addEventListener('keydown', onKey, true);
    imgL.dataset.id = ''; imgR.dataset.id = '';
    for (const l of lines) { const im = new Image(); im.src = sprite(l.who, l.expr); }   // この場面の絵を先に読む
    render();
    if (bind) bind({ next, skip: userSkip, close: () => ctl.skip() });   // close: 画面を離れるとき（待たずに終える）
  });
}
