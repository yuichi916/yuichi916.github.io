// キャラ定義。強さは全員同じで、見た目と声だけが違う。絵と声のファイル名はここだけが知っている。
// 設定の正本: docs/tsunagu-naraberu-stylebook.md
// 名前・性格・台詞の文は辞書（text-ja.js / text-en.js の chara.<id>.*）にあり、今の言語で返す。
import { t } from './i18n.js';

export const EXPRESSIONS = ['normal', 'happy', 'attack', 'ouch', 'pinch', 'win', 'lose'];
// f1〜f4: 決め技（連鎖の終わり、段階で 4 段）、off: 相殺、hurt: 重い被弾（2026-11-28）
export const LINE_KEYS = ['select', 'start', 'c1', 'c2', 'c3', 'c4', 'c5', 'ouch', 'danger', 'win', 'lose', 'f1', 'f2', 'f3', 'f4', 'off', 'hurt'];

// key: 名前と台詞の辞書の名前、art: 絵のフォルダ、voiceId: 声のファイルの名前（どれも無ければ id）
function chara(def) {
  const k = `chara.${def.key ?? def.id}`;
  return Object.defineProperties(def, {
    name: { get: () => t(`${k}.name`), enumerable: true },
    trait: { get: () => t(`${k}.trait`), enumerable: true },
    lines: { get: () => Object.fromEntries(LINE_KEYS.map(key => [key, t(`${k}.line.${key}`)])), enumerable: true },
  });
}

export const CHARACTERS = [
  chara({ id: 'hinata', voice: true, faction: 'tsunagu', partner: 'punimaru', color: { main: '#ff8a3d', sub: '#ffd23f' } }),
  chara({ id: 'momo', voice: true, faction: 'tsunagu', partner: 'punimaru', color: { main: '#ff8fb8', sub: '#fff1d6' } }),
  chara({ id: 'rin', voice: true, faction: 'naraberu', partner: 'kakutan', color: { main: '#3fc8e4', sub: '#2a3f8f' } }),
  chara({ id: 'suzu', voice: true, faction: 'naraberu', partner: 'kakutan', color: { main: '#7fdcb4', sub: '#a77bff' } }),
];

// 物語で会う人たち。条件を満たすと一覧に並ぶ（unlock）。ユイ・コマは 1 組の絵で、つなぐ・ならべるの 2 人分のキャラになる
const two = (key, voice, color, unlock) => [
  chara({ id: `${key}T`, key, art: key, voiceId: key, voice, faction: 'tsunagu', partner: 'punimaru', color, unlock }),
  chara({ id: `${key}N`, key, art: key, voiceId: key, voice, faction: 'naraberu', partner: 'kakutan', color, unlock }),
];
const YUI_COLOR = { main: '#d7b3ff', sub: '#7fe3ef' }, KOMA_COLOR = { main: '#e0b96f', sub: '#8a6b3d' }, GRAY_COLOR = { main: '#a9aec2', sub: '#5b6076' };
// 声: 2026-11-28 ユイ・コマ・アカリ・シズクにも掛け声 17 種（gen_voice_v2.py の VOICE_ID）
export const YUI = two('yui', true, YUI_COLOR, 'yui');
export const EXTRA = [
  ...YUI,
  ...two('koma', true, KOMA_COLOR, 'koma'),
  chara({ id: 'akari', voice: true, faction: 'tsunagu', partner: 'punimaru', color: { main: '#ff9a4d', sub: '#c9853f' }, unlock: 'elders' }),
  chara({ id: 'shizuku', voice: true, faction: 'naraberu', partner: 'kakutan', color: { main: '#6fb7e0', sub: '#3a5f8c' }, unlock: 'elders' }),
];
// 戦う相手としてだけ出る（選べない）
const NANASHI = two('nanashi', false, GRAY_COLOR, null);
// 会話にだけ出る名前（派のない話し手と、回想の若いころ）
const talkOnly = (id, key, art, color) => chara({ id, key, art, voiceId: key, voice: false, faction: 'tsunagu', partner: 'punimaru', color });

export const CHAR = Object.fromEntries([...CHARACTERS, ...EXTRA, ...NANASHI].map(c => [c.id, c]));
// 選べるキャラ
export const SELECTABLE = new Set([...CHARACTERS, ...EXTRA].map(c => c.id));
CHAR.yui = talkOnly('yui', 'yui', 'yui', YUI_COLOR);
CHAR.koma = talkOnly('koma', 'koma', 'koma', KOMA_COLOR);
CHAR.nanashi = talkOnly('nanashi', 'nanashi', 'nanashi', GRAY_COLOR);
CHAR.akariY = talkOnly('akariY', 'akari', 'akariY', CHAR.akari.color);
CHAR.shizukuY = talkOnly('shizukuY', 'shizuku', 'shizukuY', CHAR.shizuku.color);
export const charsOf = faction => CHARACTERS.filter(c => c.faction === faction);
// 一覧に並べるキャラ（派ごと。unlocked: 解禁した名前の集まり 'yui' 'koma' 'elders'。派の最後に並ぶ）
export const roster = unlocked => ['tsunagu', 'naraberu'].flatMap(f => [...charsOf(f), ...EXTRA.filter(c => c.faction === f && unlocked && unlocked.has(c.unlock))]);
const artOf = id => (CHAR[id] && CHAR[id].art) || id;
export const spritePath = (id, expr) => `chara/${artOf(id)}/${expr}.webp`;
export const voicePath = (id, key) => `voice/${(CHAR[id] && CHAR[id].voiceId) || id}_${key}.mp3`;
// 声のファイルがあるキャラだけ（ElevenLabs で作ったもの）
export const hasVoice = id => !!(CHAR[id] && CHAR[id].voice);
