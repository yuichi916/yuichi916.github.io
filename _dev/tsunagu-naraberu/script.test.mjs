// 台本（script/story.txt）の決まり: 話がそろう・行数・字数・禁句・合図・両側の同じ場面・作ったファイルが新しい
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseScript, OUTPUTS, SOURCE, WHO } from './script_build.mjs';

const S = parseScript(readFileSync(SOURCE, 'utf8'));
const lines = (id, p) => (S[id].parts[p] || []).filter(e => e.key);
const cues = (id, p) => (S[id].parts[p] || []).filter(e => e.cue);
const all = () => Object.entries(S).flatMap(([id, s]) => Object.keys(s.parts).map(p => [id, p]));
const JP = /[぀-ヿ㐀-鿿]/;
const STAGES = ['h', 'r'].flatMap(k => Array.from({ length: 12 }, (_, i) => `${k}${i + 1}`));

test('台本: 24 話と結末 3 つとおまけがある', () => {
  assert.deepEqual(Object.keys(S), [...STAGES, 'end.hinata', 'end.rin', 'end.true', 'bonus']);
  for (const id of STAGES) for (const p of ['intro', 'win']) assert.ok(lines(id, p).length >= 2, `${id}.${p}`);
  for (const id of ['h4', 'r4']) assert.equal(lines(id, 'mid').length, 1, `${id} は途中で雲が割れる`);
  for (const id of ['h12', 'r12']) assert.equal(lines(id, 'honki').length, 1, `${id} の本気`);
});

test('台本: はじめの話は、盤に触るまで会話 4 行以内。ほかも 1 場面 11 行まで', () => {
  for (const id of ['h1', 'r1']) assert.ok(lines(id, 'intro').length <= 4, id);
  for (const [id, p] of all()) assert.ok(lines(id, p).length <= 11, `${id}.${p} は ${lines(id, p).length} 行`);
});

test('台本: 日本語は 1 行 40 字、英語は 95 字まで。英語に日本語が混じらない', () => {
  for (const [id, p] of all()) for (const l of lines(id, p)) {
    assert.ok([...l.ja].length <= 40, `${l.key} ${[...l.ja].length} 字: ${l.ja}`);
    assert.ok(l.en.length <= 95, `${l.key} ${l.en.length}: ${l.en}`);
    assert.ok(!JP.test(l.en), `${l.key} 英語に日本語: ${l.en}`);
    assert.ok(!/[“”]/.test(l.en), `${l.key} 曲がった引用符`);
  }
});

test('台本: 説明口調の言葉・派の呼び名を使わない', () => {
  const ja = /派|ルール|つまり|すなわち|ということね|説明/, en = /\bLinkers?\b|\bLiners?\b|\brules?\b|\bfaction\b/i;
  for (const [id, p] of all()) for (const l of lines(id, p)) {
    assert.ok(!ja.test(l.ja), `${l.key} ${l.ja}`);
    assert.ok(!en.test(l.en), `${l.key} ${l.en}`);
  }
});

test('台本: 同じ場面（h7/r7 のはじめ）は、同じ言葉', () => {
  const t = id => lines(id, 'intro').map(l => l.ja);
  assert.deepEqual(t('h7'), t('r7'));
  assert.deepEqual(lines('h7', 'win').map(l => l.ja), lines('r7', 'win').map(l => l.ja));
  assert.deepEqual(lines('h11', 'intro').map(l => l.ja), lines('r11', 'intro').map(l => l.ja));
});

test('台本: 伏線の三つ編み（三回の光・数の減る朝・橋の上・また明日）が置いてある', () => {
  const ja = (id, p) => lines(id, p).map(l => l.ja).join('\n');
  assert.match(ja('h1', 'win'), /ちか、ちか、ちか/); assert.match(ja('r1', 'win'), /光、三回/);
  for (const id of ['h2', 'r2']) assert.ok(cues(id, 'win').some(c => c.cue === 'steps' && c.a.join(' ') === '12 11'), id);
  for (const id of ['h5', 'r5']) { assert.match(ja(id, 'win'), /いい声だった/); assert.match(ja(id, 'win'), /また明日/); }
  assert.match(ja('h10', 'intro'), /橋の上で待ってる/); assert.match(ja('r10', 'intro'), /橋の上で待ってる/);
  assert.match(ja('end.true', 's0'), /また明日/);
});

test('台本: 段の数は、話の順に減る', () => {
  for (const k of ['h', 'r']) {
    let now = 12;
    for (let i = 1; i <= 12; i++) for (const p of ['intro', 'win']) for (const c of cues(`${k}${i}`, p).filter(x => x.cue === 'steps')) {
      const [a, b] = c.a.map(Number);
      assert.equal(a, now, `${k}${i}.${p} の始まり`); if (b !== 99) assert.ok(b <= a, `${k}${i} は増えない`);
      now = b;
    }
    assert.equal(now, 99, `${k} は最後に開く`);
  }
});

test('台本: 出る人は知っている人だけ。背景と小道具の名前が決まりのとおり', () => {
  const BG = ['akane_dusk', 'akane_roof', 'akane_tower', 'akane_home', 'asagi_town', 'asagi_tide', 'asagi_library', 'asagi_attic', 'awai_bridge', 'awai_shop', 'awai_clock', 'sky_break_asagi', 'sky_break_akane', 'gray_storm', 'bridge_star', 'dawn_open'];
  const PROP = ['plane', 'blink-coral', 'blink-teal', 'blink-lav', 'ledger', 'letter', 'halves', 'marks', 'title'];
  for (const [id, p] of all()) for (const c of cues(id, p)) {
    const at = `${id}.${p} !${c.cue} ${c.a.join(' ')}`;
    if (c.cue === 'bg') assert.ok(BG.includes(c.a[0]), at);
    if (c.cue === 'prop') assert.ok(PROP.includes(c.a[0]), at);
    if (c.cue === 'fx') assert.ok(['color', 'tide', 'gray', 'light', 'none'].includes(c.a[0]), at);
    if (['in', 'out', 'turn', 'back'].includes(c.cue)) assert.ok(WHO.includes(c.a[0].replace('*', '')), at);
    if (c.cue === 'in') assert.ok(['left', 'right', 'top'].includes(c.a[1]), at);
  }
});

test('台本から作ったファイルが新しい（直したら script_build.mjs を実行する）', () => {
  for (const [p, body] of OUTPUTS(S)) assert.equal(readFileSync(p, 'utf8').replace(/\r\n/g, '\n'), body, p);
});
