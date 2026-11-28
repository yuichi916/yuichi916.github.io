// 物語で会う人たち: 絵・名前・せりふ・解禁・設定
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CHAR, CHARACTERS, EXTRA, SELECTABLE, EXPRESSIONS, LINE_KEYS, roster, spritePath, hasVoice, voicePath } from '../../assets/tsunagu-naraberu/characters.js';
import { setLang } from '../../assets/tsunagu-naraberu/i18n.js';
import { SCRIPT } from '../../assets/tsunagu-naraberu/story-script.js';
import { loadSettings, saveSettings, unlockedChars, DEFAULTS } from '../../assets/tsunagu-naraberu/settings.js';

const assetDir = fileURLToPath(new URL('../../assets/tsunagu-naraberu/', import.meta.url));
const JP = /[぀-ヿ㐀-鿿]/;

test('新しい人たち: 一覧には解禁してから、派の最後に並ぶ', () => {
  const ids = u => roster(u).map(c => c.id);
  assert.deepEqual(ids(null), ['hinata', 'momo', 'rin', 'suzu']);
  assert.deepEqual(ids(new Set(['yui'])), ['hinata', 'momo', 'yuiT', 'rin', 'suzu', 'yuiN']);
  assert.deepEqual(ids(new Set(['yui', 'koma', 'elders'])), ['hinata', 'momo', 'yuiT', 'komaT', 'akari', 'rin', 'suzu', 'yuiN', 'komaN', 'shizuku']);
  assert.ok(!SELECTABLE.has('nanashiT') && CHAR.nanashiT && CHAR.nanashiN.faction === 'naraberu');
});

test('台本に出る人・戦う相手の絵が、表情 7 種と札の分そろっている', () => {
  const who = new Set([...CHARACTERS, ...EXTRA].map(c => c.id));
  for (const s of Object.values(SCRIPT)) for (const part of Object.values(s)) if (Array.isArray(part)) for (const e of part) if (e.who && e.who !== '-') who.add(e.who);
  for (const id of [...who, 'nanashiT', 'nanashiN']) for (const ex of [...EXPRESSIONS, 'select']) assert.ok(existsSync(assetDir + spritePath(id, ex)), `${id} ${ex}`);
  for (const id of ['akariY', 'shizukuY']) for (const ex of ['normal', 'happy', 'lose']) assert.ok(existsSync(assetDir + spritePath(id, ex)), `${id} ${ex}`);
});

const VOICED = new Set(['yuiT', 'yuiN', 'komaT', 'komaN', 'akari', 'shizuku']);
test('名前とせりふ: 日英がそろい、英語に日本語が混じらない。試合に出る人には声がある', () => {
  for (const lang of ['ja', 'en']) {
    setLang(lang);
    for (const id of ['yuiT', 'yuiN', 'komaT', 'komaN', 'akari', 'shizuku', 'nanashiT', 'nanashiN', 'yui', 'koma', 'nanashi', 'akariY', 'shizukuY']) {
      const c = CHAR[id];
      // 声: 2026-11-28 試合に出るユイ・コマ・アカリ・シズクにも掛け声（依頼主「声は選んで」）。会話だけの名前・ななしは声なし
      assert.ok(c.name && !c.name.startsWith('chara.'), id); assert.equal(hasVoice(id), VOICED.has(id), id);
      if (VOICED.has(id)) for (const k of LINE_KEYS) assert.ok(existsSync(assetDir + voicePath(id, k)), `${id} ${k} の声`);
      for (const k of LINE_KEYS) { assert.ok(c.lines[k] && !c.lines[k].startsWith('chara.'), `${id}.${k}`); if (lang === 'en') assert.doesNotMatch(c.lines[k], JP, `${id}.${k}`); }
    }
  }
  setLang('ja'); assert.equal(CHAR.koma.name, 'コマ'); assert.equal(CHAR.akariY.name, 'アカリ');
});

test('設定: 解禁したキャラは選んだまま残り、まだのキャラは既定に直す', () => {
  const m = new Map(), s = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  saveSettings(s, { ...JSON.parse(JSON.stringify(DEFAULTS)), chars: ['komaN', 'akari'] }); assert.deepEqual(loadSettings(s).chars, ['komaN', 'akari']);
  saveSettings(s, { ...JSON.parse(JSON.stringify(DEFAULTS)), chars: ['yui', 'nanashiT'] }); assert.deepEqual(loadSettings(s).chars, DEFAULTS.chars, '会話だけの人・選べない相手');
  assert.deepEqual(unlockedChars(['komaN', 'akari'], new Set(['koma'])), ['komaN', DEFAULTS.chars[1]]);
  assert.deepEqual(unlockedChars(['yuiT', 'yuiN'], null), DEFAULTS.chars); assert.deepEqual(unlockedChars(['yuiT', 'yuiN'], new Set(['yui'])), ['yuiT', 'yuiN']);
});
