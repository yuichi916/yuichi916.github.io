// M2b 会話の全文: 6 話・終章 2 通り・結末 3 つの台本のデータと文
import test from 'node:test';
import assert from 'node:assert/strict';
import JA from '../../assets/tsunagu-naraberu/text-ja.js';
import EN from '../../assets/tsunagu-naraberu/text-en.js';
import { EXPRESSIONS } from '../../assets/tsunagu-naraberu/characters.js';

const S = await import('../../assets/tsunagu-naraberu/story.js');
const JP = /[぀-ヿ㐀-鿿]/;

// 全部の場面: [名前, Line[], 行数の下限, 上限]
function scenes() {
  const out = [];
  for (const r of S.ROUTES) for (const st of S.STORY[r]) for (const part of ['intro', 'preMatch', 'outroWin']) out.push([`${st.id}.${part}`, st[part] || [], 2, 4]);
  for (const r of S.ROUTES) for (const f of S.FINALE[r]) {
    for (const part of ['intro', 'preMatch', 'outroWin']) out.push([`${f.id}.${part}`, f[part], 2, 4]);
    if (f.honki) out.push([`${f.id}.honki`, f.honki, 1, 2]);
  }
  out.push(['end.hinata', S.ENDINGS.hinata, 2, 4], ['end.rin', S.ENDINGS.rin, 2, 4]);
  S.ENDINGS.true.forEach((sc, i) => out.push([`end.true${i}`, sc, 2, 4]));
  return out;
}

test('終章: 道すじごとに 2 戦。ユイの派は ひなた版 ならべる→つなぐ、りん版 つなぐ→ならべる。「本気」は 2 戦目だけ', () => {
  assert.deepEqual(S.FINALE.hinata.map(f => [f.id, f.hero, f.heroKind, f.oppKind]), [['hf1', 'hinata', 'tsunagu', 'naraberu'], ['hf2', 'hinata', 'tsunagu', 'tsunagu']]);
  assert.deepEqual(S.FINALE.rin.map(f => [f.id, f.hero, f.heroKind, f.oppKind]), [['rf1', 'rin', 'naraberu', 'tsunagu'], ['rf2', 'rin', 'naraberu', 'naraberu']]);
  for (const r of S.ROUTES) {
    assert.equal(S.FINALE[r][0].honki, undefined, `${r} 1 戦目に本気はない`);
    assert.ok(S.FINALE[r][1].honki.every(l => l.who === 'yui'), `${r} 本気はユイ`);
  }
});
test('結末: 片方だけ終えたときは道すじごとに 1 場面、2 本目を終えたときの本当の結末は 2 場面', () => {
  assert.ok(Array.isArray(S.ENDINGS.hinata) && Array.isArray(S.ENDINGS.rin));
  assert.equal(S.ENDINGS.true.length, 2);
});
test('台本: 全部の場面の行数、話し手、表情、ja/en の文がそろう', () => {
  for (const [name, lines, lo, hi] of scenes()) {
    assert.ok(lines.length >= lo && lines.length <= hi, `${name} は ${lo}〜${hi} 行（${lines.length}）`);
    for (const l of lines) {
      assert.ok(S.SPEAKERS.includes(l.who), `${l.key} の話し手 ${l.who}`);
      assert.ok(EXPRESSIONS.includes(l.expr), `${l.key} の表情 ${l.expr}`);
      assert.ok(l.key in JA && l.key in EN, `${l.key} が ja/en にある`);
    }
  }
});
test('台本: ja は 1 行 40 字まで、en は 90 字までで日本語なし', () => {
  for (const [, lines] of scenes()) for (const l of lines) {
    assert.ok([...JA[l.key]].length <= 40, `${l.key} ja ${[...JA[l.key]].length} 字`);
    assert.ok(EN[l.key].length <= 90, `${l.key} en ${EN[l.key].length} 字`);
    assert.ok(!JP.test(EN[l.key]), `${l.key} en に日本語`);
  }
});
test('台本: 6 話すべてに試合前の場面がある', () => {
  for (const r of S.ROUTES) for (const st of S.STORY[r]) assert.ok((st.preMatch || []).length >= 2, `${st.id} の試合前`);
});
test('台本: 相殺は 3 話（h3）の試合前の会話で教える', () => {
  const pre = S.STORY.hinata[2].preMatch.map(l => JA[l.key]).join('');
  assert.match(pre, /相殺/);
  assert.match(pre, /打ち消/);
});
test('台本: 手がかりは「つぶとパネルを両方抱えた子」（つぶはもともと色とりどりなので、色では言わない）', () => {
  const win = id => S.stageById(id).outroWin.map(l => JA[l.key]).join('');
  for (const id of ['r2', 'h3', 'r3']) assert.match(win(id), /つぶとパネルを両方/, id);   // r2 はももの証言
  for (const k of Object.keys(JA)) if (k.startsWith('story.')) assert.doesNotMatch(JA[k], /両方の色/, k);
});
test('台本: 同じ場面の裏表は同じ文（3 話の出会いと試合の前、終章の始まりの 3 行）', () => {
  const text = (lines) => lines.map(l => [l.who, JA[l.key], EN[l.key]]);
  const [h3, r3] = [S.stageById('h3'), S.stageById('r3')];
  assert.deepEqual(text(r3.intro), text(h3.intro));
  assert.deepEqual(text(r3.preMatch), text(h3.preMatch));
  assert.deepEqual(text(S.FINALE.rin[0].intro.slice(0, 3)), text(S.FINALE.hinata[0].intro.slice(0, 3)));
});
test('台本: 本当の結末では、題名「ツナラベ」をユイが言い、最後の 1 行もユイ', () => {
  const lines = S.ENDINGS.true.flat();
  const first = lines.find(l => JA[l.key].includes('ツナラベ'));
  assert.equal(first.who, 'yui');
  assert.equal(lines.at(-1).who, 'yui');
});
test('台本の英語: 派のルールは Linker・Liner の呼び名で言い、"~." のような二重の句読点がない', () => {
  for (const k of Object.keys(EN)) if (k.startsWith('story.')) {
    assert.doesNotMatch(EN[k], /\b(Linking|Lining) rules\b/, k);
    assert.doesNotMatch(EN[k], /~\./, k);
  }
});
test('台本: りんの 3 話で負けたひなたの最初の台詞は「じゃあ」で受けない（りんは否定する前に話を切られている）', () => {
  assert.doesNotMatch(JA[S.stageById('r3').outroWin[0].key], /^くぅ〜……じゃあ/);
});
