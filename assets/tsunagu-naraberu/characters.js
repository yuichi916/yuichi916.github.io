// キャラ定義。強さは全員同じで、見た目と声だけが違う。絵と声のファイル名はここだけが知っている。
// 設定の正本: docs/tsunagu-naraberu-stylebook.md
// 名前・性格・台詞の文は辞書（text-ja.js / text-en.js の chara.<id>.*）にあり、今の言語で返す。
import { t } from './i18n.js';

export const EXPRESSIONS = ['normal', 'happy', 'attack', 'ouch', 'pinch', 'win', 'lose'];
export const LINE_KEYS = ['select', 'start', 'c1', 'c2', 'c3', 'c4', 'c5', 'ouch', 'danger', 'win', 'lose'];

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

// ユイ（物語の終章）: 両方のルールを使える子。絵と名前は 1 組で、つなぐ派・ならべる派の 2 人分のキャラになる。両方の道すじを終えると一覧に並ぶ
const yui = (id, faction, partner) => chara({ id, key: 'yui', art: 'yui', voiceId: 'yui', voice: false, faction, partner, color: { main: '#d7b3ff', sub: '#7fe3ef' } });
export const YUI = [yui('yuiT', 'tsunagu', 'punimaru'), yui('yuiN', 'naraberu', 'kakutan')];

export const CHAR = Object.fromEntries([...CHARACTERS, ...YUI].map(c => [c.id, c]));
// 選べるキャラ（会話の話し手だけの yui は入らない）
export const SELECTABLE = new Set([...CHARACTERS, ...YUI].map(c => c.id));
CHAR.yui = yui('yui', 'tsunagu', 'punimaru');
export const charsOf = faction => CHARACTERS.filter(c => c.faction === faction);
// 一覧に並べるキャラ（派ごとに。ユイは解禁してから、それぞれの派の最後に）
export const roster = unlocked => ['tsunagu', 'naraberu'].flatMap(f => [...charsOf(f), ...(unlocked ? YUI.filter(c => c.faction === f) : [])]);
const artOf = id => (CHAR[id] && CHAR[id].art) || id;
export const spritePath = (id, expr) => `chara/${artOf(id)}/${expr}.webp`;
export const voicePath = (id, key) => `voice/${(CHAR[id] && CHAR[id].voiceId) || id}_${key}.mp3`;
// 声のファイルがあるキャラだけ（ElevenLabs で作ったもの）
export const hasVoice = id => !!(CHAR[id] && CHAR[id].voice);
