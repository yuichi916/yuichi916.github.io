import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  CHARACTERS, CHAR, charsOf, EXPRESSIONS, LINE_KEYS, spritePath, voicePath,
} from '../../assets/tsunagu-naraberu/characters.js';
import { setLang } from '../../assets/tsunagu-naraberu/i18n.js';

const assetDir = fileURLToPath(new URL('../../assets/tsunagu-naraberu/', import.meta.url));

test('4人・各派2人', () => {
  assert.equal(CHARACTERS.length, 4);
  assert.equal(charsOf('tsunagu').length, 2);
  assert.equal(charsOf('naraberu').length, 2);
  for (const c of CHARACTERS) assert.equal(CHAR[c.id], c);
});

test('全員に台詞17本（決め技 f1〜f4・相殺 off・重い被弾 hurt を足した 11/28）・名前・色・相棒', () => {
  assert.equal(LINE_KEYS.length, 17);
  for (const c of CHARACTERS) {
    for (const k of LINE_KEYS) assert.ok(c.lines[k] && c.lines[k].length > 0, `${c.id}.${k}`);
    assert.ok(c.name && c.color.main && c.color.sub);
    assert.equal(c.partner, c.faction === 'tsunagu' ? 'punimaru' : 'kakutan');
  }
});

test('表情7種＋選択用＋カットインの絵が実在する', () => {
  assert.equal(EXPRESSIONS.length, 7);
  for (const c of CHARACTERS) {
    for (const e of [...EXPRESSIONS, 'select', 'cutin']) {
      const p = spritePath(c.id, e);
      assert.match(p, new RegExp(`^chara/${c.id}/${e}\\.webp$`));
      assert.ok(existsSync(assetDir + p), `missing ${p}`);
    }
  }
});

test('声のパスの形', () => {
  assert.equal(voicePath('rin', 'c3'), 'voice/rin_c3.mp3');
});

test('キャラ名は言語で変わる', () => {
  setLang('en'); assert.equal(CHAR.hinata.name, 'Hinata'); assert.equal(CHAR.suzu.name, 'Suzu');
  setLang('ja'); assert.equal(CHAR.hinata.name, 'ひなた');
});

test('台詞と性格も言語で変わり、英語に日本語の文字がない', () => {
  setLang('en');
  for (const c of CHARACTERS) {
    for (const k of LINE_KEYS) assert.doesNotMatch(c.lines[k], /[぀-ヿ一-鿿]/, `${c.id}.${k}`);
    assert.doesNotMatch(c.trait, /[぀-ヿ一-鿿]/);
  }
  setLang('ja');
  assert.equal(CHAR.rin.lines.win, '当然の結果ね');
});

// 2026-11-28: 台本が使う表情の絵が全部そろっているか（会話の表情 6 つを足したとき、絵より先に台本が入って 404 が出た）
test('台本で話す人の表情の絵は、どれも実在する（影の人も）', async () => {
  const { SCRIPT } = await import('../../assets/tsunagu-naraberu/story-script.js');
  const need = new Set();
  const walk = v => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') { if (v.who && v.who !== '-' && v.expr) need.add(`${v.who.replace(/\*$/, '')}|${v.expr}`); Object.values(v).forEach(walk); }
  };
  walk(SCRIPT);
  assert.ok(need.size > 30, `表情の組 ${need.size}`);
  const missing = [];
  for (const k of need) {
    const [who, expr] = k.split('|');
    const p = spritePath(who, expr);
    if (!existsSync(assetDir + p)) missing.push(p);
  }
  assert.deepEqual(missing, []);
});
