// 終章（ユイと 2 戦・結末・解禁・本気）: 話の並び、保存、結末の出し分け、ユイのキャラ、会話の 3 人目、本気の条件
import test from 'node:test';
import assert from 'node:assert/strict';
import JA from '../../assets/tsunagu-naraberu/text-ja.js';
import EN from '../../assets/tsunagu-naraberu/text-en.js';
import { CFG, LEVELS } from '../../assets/tsunagu-naraberu/config.js';
import { createMatch } from '../../assets/tsunagu-naraberu/match.js';
import { setLang } from '../../assets/tsunagu-naraberu/i18n.js';
import { TOP } from '../../assets/tsunagu-naraberu/naraberu.js';

const S = await import('../../assets/tsunagu-naraberu/story.js');
const C = await import('../../assets/tsunagu-naraberu/characters.js');
const JP = /[぀-ヿ㐀-鿿]/;
function mem() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}
const winAll = (p, route, ids) => ids.reduce((q, id) => S.recordStage(q, route, id, 'win', { sec: 90, rescued: 1 }), p);
const H = ['h1', 'h2', 'h3', 'hf1', 'hf2'], R = ['r1', 'r2', 'r3', 'rf1', 'rf2'];

test('話の並び: 3 話のあとに終章 2 戦。done は終章 2 のあと', () => {
  assert.deepEqual(S.stagesOf('hinata').map(s => s.id), H);
  assert.deepEqual(S.stagesOf('rin').map(s => s.id), R);
  assert.equal(S.nextStageId('hinata', 'h3'), 'hf1'); assert.equal(S.nextStageId('hinata', 'hf1'), 'hf2'); assert.equal(S.nextStageId('hinata', 'hf2'), null);
  assert.equal(S.routeOf('rf2'), 'rin'); assert.equal(S.stageById('hf1').id, 'hf1');
  let p = winAll(S.loadStory(mem()), 'hinata', H.slice(0, 3));
  assert.equal(p.routes.hinata.done, false); assert.equal(p.routes.hinata.current, 'hf1');
  p = winAll(p, 'hinata', ['hf1', 'hf2']);
  assert.equal(p.routes.hinata.done, true);
  assert.equal(S.chapterNo('h2'), 2); assert.equal(S.chapterNo('hf1'), null); assert.equal(S.isFinale('rf2'), true); assert.equal(S.isFinale('r3'), false);
});

test('終章の話: 段・攻撃・手助け・ヒントがそろい、2 戦目だけ本気（段が上がる）', () => {
  for (const r of S.ROUTES) {
    const [a, b] = S.FINALE[r];
    for (const st of [a, b]) {
      assert.ok(LEVELS[st.level], st.id); assert.ok(st.help.rescue >= 1 && st.help.clearCells > 0, st.id);
      assert.ok(st.tipsKey in JA && st.tipsKey in EN && !JP.test(EN[st.tipsKey]), st.tipsKey);
      assert.ok(S.stageCpuAtk(st) > 0);
      assert.equal(C.CHAR[st.opp].faction, st.oppKind, st.id); assert.equal(C.CHAR[st.opp].art, 'yui', st.id);
    }
    assert.equal(a.honkiLevel, undefined); assert.ok(LEVELS[b.honkiLevel]); assert.ok(b.honkiAtk > 0);
  }
});

test('古い保存: 3 話で終わっていた人は、終章 1 から続けられる。終章まで終えた人はそのまま', () => {
  const s = mem(), p0 = S.loadStory(mem());
  S.saveStory(s, { ...p0, last: 'rin', routes: { ...p0.routes, rin: { current: 'r3', cleared: ['r1', 'r2', 'r3'], losses: {}, skipped: [], done: true, strong: false } } });
  const p = S.loadStory(s);
  assert.equal(p.routes.rin.done, false); assert.equal(p.routes.rin.current, 'rf1');
  assert.equal(p.seenTrue, false);
  const q = winAll(p, 'rin', ['rf1', 'rf2']);
  const s2 = mem(); S.saveStory(s2, q);
  assert.equal(S.loadStory(s2).routes.rin.done, true); assert.equal(S.loadStory(s2).routes.rin.current, 'rf2');
  // 3 話をとばして終わっていた人も
  const s3 = mem();
  S.saveStory(s3, { ...p0, last: 'hinata', routes: { ...p0.routes, hinata: { current: 'h3', cleared: ['h1', 'h2'], losses: {}, skipped: ['h3'], done: true } } });
  assert.equal(S.loadStory(s3).routes.hinata.current, 'hf1');
});

test('結末: 片方だけ → その道すじ、両方の 1 回目 → 本当の結末、2 回目からは無し。とばしても同じ', () => {
  let p = winAll(S.loadStory(mem()), 'hinata', H);
  assert.equal(S.endingFor(p, 'hinata'), 'hinata'); assert.equal(S.yuiUnlocked(p), false);
  p = winAll(p, 'rin', R.slice(0, 4));
  p = S.skipStage(p, 'rin', 'rf2');
  assert.equal(p.routes.rin.done, true);
  assert.equal(S.endingFor(p, 'rin'), 'true'); assert.equal(S.yuiUnlocked(p), true);
  p = S.markTrueSeen(p);
  assert.equal(S.endingFor(p, 'rin'), 'none'); assert.equal(S.endingFor(p, 'hinata'), 'none');
  const s = mem(); S.saveStory(s, p);
  assert.equal(S.loadStory(s).seenTrue, true); assert.equal(S.yuiUnlocked(S.loadStory(s)), true);
});

test('片方の道すじの保存が壊れていても、もう片方と結末の印は残る', () => {
  const s = mem(), p0 = winAll(S.loadStory(mem()), 'rin', R);
  s.setItem(S.STORY_KEY, JSON.stringify({ ...p0, seenTrue: true, routes: { ...p0.routes, hinata: { current: 'zz' } } }));
  const p = S.loadStory(s);
  assert.equal(p.routes.hinata.current, 'h1'); assert.equal(p.routes.rin.done, true); assert.equal(p.seenTrue, true); assert.equal(p.last, 'rin');
});

test('手助けと手加減は終章にも効く（うまい人には付かず、負けたら付く）', () => {
  let p = S.recordStage(S.loadStory(mem()), 'hinata', 'h1', 'win', { sec: 30, rescued: 0 });
  assert.equal(S.helpFor(p, 'hinata', 'hf1'), null);
  p = S.recordStage(p, 'hinata', 'hf1', 'lose', { sec: 60, rescued: 0 });
  assert.ok(S.helpFor(p, 'hinata', 'hf1').rescue >= 2);
});

// ---- ユイのキャラ ----
test('ユイ: つなぐ派・ならべる派の 2 人分。絵は 1 組、一覧には解禁してから並ぶ', () => {
  assert.deepEqual(C.roster(false).map(c => c.id), ['hinata', 'momo', 'rin', 'suzu']);
  assert.deepEqual(C.roster(true).map(c => c.id), ['hinata', 'momo', 'yuiT', 'rin', 'suzu', 'yuiN']);
  assert.equal(C.CHAR.yuiT.faction, 'tsunagu'); assert.equal(C.CHAR.yuiN.faction, 'naraberu');
  for (const id of ['yuiT', 'yuiN', 'yui']) assert.equal(C.spritePath(id, 'win'), 'chara/yui/win.webp', id);
  assert.equal(C.spritePath('rin', 'win'), 'chara/rin/win.webp');
  assert.equal(C.hasVoice('yuiT'), false);
  for (const lang of ['ja', 'en']) {
    setLang(lang);
    for (const id of ['yuiT', 'yuiN', 'yui']) {
      const c = C.CHAR[id];
      assert.equal(c.name, lang === 'ja' ? 'ユイ' : 'Yui');
      for (const k of C.LINE_KEYS) { assert.ok(c.lines[k], `${id}.${k}`); if (lang === 'en') assert.doesNotMatch(c.lines[k], JP, k); }
    }
  }
  setLang('ja');
});

test('ユイを選んだ設定が、保存と読み込みで残る', async () => {
  const { loadSettings, saveSettings, DEFAULTS } = await import('../../assets/tsunagu-naraberu/settings.js');
  const s = mem();
  saveSettings(s, { ...JSON.parse(JSON.stringify(DEFAULTS)), chars: ['yuiN', 'yuiT'] });
  assert.deepEqual(loadSettings(s).chars, ['yuiN', 'yuiT']);
  saveSettings(s, { ...JSON.parse(JSON.stringify(DEFAULTS)), chars: ['yui', 'rin'] });
  assert.deepEqual(loadSettings(s).chars, ['hinata', 'rin'], '会話だけの yui は選べない');
});

// ---- 会話の 3 人目 ----
test('会話の右の立ち絵: 左（主人公）以外で、その行までに最後に話した人。まだいなければ、これから最初に話す人', async () => {
  const { rightSpeaker } = await import('../../assets/tsunagu-naraberu/storyui.js');
  const L = S.FINALE.hinata[0].intro;   // りん、ひなた、ユイ、ひなた
  assert.deepEqual(L.map((_, i) => rightSpeaker(L, i, 'hinata', 'yuiN')), ['rin', 'rin', 'yui', 'yui']);
  const two = S.STORY.hinata[0].intro;   // ひなた、もも
  assert.deepEqual(two.map((_, i) => rightSpeaker(two, i, 'hinata', 'momo')), ['momo', 'momo']);
  const solo = [{ who: 'hinata' }];
  assert.equal(rightSpeaker(solo, 0, 'hinata', 'momo'), 'momo', '左の人だけの場面は、いつもの相手');
});

test('とばすは、場面が出た直後（0.3 秒）の 2 度押しでは効かない（一度きりの結末が消えないように）', async () => {
  const { skipAllowed } = await import('../../assets/tsunagu-naraberu/storyui.js');
  assert.equal(skipAllowed(1000, 1080), false); assert.equal(skipAllowed(1000, 1299), false); assert.equal(skipAllowed(1000, 1301), true);
});

test('まだ使えないキャラが選ばれていたら、既定のキャラに直す', async () => {
  const { unlockedChars, DEFAULTS } = await import('../../assets/tsunagu-naraberu/settings.js');
  assert.deepEqual(unlockedChars(['yuiT', 'yuiN'], false), DEFAULTS.chars);
  assert.deepEqual(unlockedChars(['momo', 'yuiN'], false), ['momo', DEFAULTS.chars[1]]);
  assert.deepEqual(unlockedChars(['yuiT', 'yuiN'], true), ['yuiT', 'yuiN']);
});

// ---- 本気 ----
const mk = (kinds, opts = {}) => createMatch({ cfg: CFG, kinds, seeds: [1, 2], ...opts });
test('本気の条件: 20 秒より後で、90 秒たつか、ユイの盤が危ないとき', () => {
  const m = mk(['tsunagu', 'tsunagu']);
  m.frame = 89 * 60; assert.equal(S.honkiDue(m), false);
  m.frame = 90 * 60; assert.equal(S.honkiDue(m), true);
  m.frame = 30 * 60; assert.equal(S.honkiDue(m), false);
  // つなぐ派: 盤が 40 マス以上埋まり、出口の列にはまだ余裕がある（出口がふさがる寸前＝もう決まるときは出さない）
  const g = m.players[1].board.grid, fill = n => { for (let y = 0; y < 13; y++) g[y].fill(0); for (let k = 0; k < n; k++) g[12 - Math.floor(k / 6)][k % 6] = 1; };
  fill(39); assert.equal(S.honkiDue(m), false, '39 マス');
  fill(40); assert.equal(S.honkiDue(m), true, '40 マス');
  fill(54); assert.equal(S.honkiDue(m), false, '出口の列が高い（もう決まる）');
  fill(40); m.frame = 19 * 60; assert.equal(S.honkiDue(m), false, '20 秒より前は出ない');
  // ならべる派: 隙間なく積まれた高さが 10 段。落ちてくる途中のおじゃまは数えない。天井に届いていたら（もう決まる）出さない
  const n = mk(['naraberu', 'naraberu']);
  n.frame = 30 * 60; assert.equal(S.honkiDue(n), false);
  const C = n.players[1].board.C, col = h => { for (let y = 0; y < 24; y++) C[y * 6] = y >= 24 - h ? 1 : 0; };
  for (let i = TOP * 6; i < (TOP + 2) * 6; i++) C[i] = 9;
  assert.equal(S.honkiDue(n), false, '降ってくる途中のおじゃま');
  for (let i = TOP * 6; i < (TOP + 2) * 6; i++) C[i] = 0;
  col(9); assert.equal(S.honkiDue(n), false); col(10); assert.equal(S.honkiDue(n), true); col(12); assert.equal(S.honkiDue(n), false, '天井');
  col(0); const D = n.players[0].board.C; for (let y = 24 - 10; y < 24; y++) D[y * 6] = 1;
  assert.equal(S.honkiDue(n), false, '自分の盤は関係ない');
});

test('本気: 途中で CPU の攻撃の倍率を変えられる（setCpuAtk）。使わなければ今までと同じ', () => {
  const m = mk(['tsunagu', 'tsunagu'], { cpuAtk: [1, 0.8] });
  m.frame = 120 * 60;
  const before = m.attackMul(1);
  m.setCpuAtk(1, 1.2);
  assert.ok(Math.abs(m.attackMul(1) / before - 1.2 / 0.8) < 1e-9); assert.equal(m.attackMul(0), m.feverMul());
});
