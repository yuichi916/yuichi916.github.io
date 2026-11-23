// キャラ定義。強さは全員同じで、見た目と声だけが違う。絵と声のファイル名はここだけが知っている。
// 設定の正本: docs/tsunagu-naraberu-stylebook.md
// 名前・性格・台詞の文は辞書（text-ja.js / text-en.js の chara.<id>.*）にあり、今の言語で返す。
import { t } from './i18n.js';

export const EXPRESSIONS = ['normal', 'happy', 'attack', 'ouch', 'pinch', 'win', 'lose'];
export const LINE_KEYS = ['select', 'start', 'c1', 'c2', 'c3', 'c4', 'c5', 'ouch', 'danger', 'win', 'lose'];

function chara(def) {
  const k = `chara.${def.id}`;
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

export const CHAR = Object.fromEntries(CHARACTERS.map(c => [c.id, c]));
export const charsOf = faction => CHARACTERS.filter(c => c.faction === faction);
export const spritePath = (id, expr) => `chara/${id}/${expr}.webp`;
export const voicePath = (id, key) => `voice/${id}_${key}.mp3`;
// 声のファイルがあるキャラだけ（ElevenLabs で作ったもの）
export const hasVoice = id => !!(CHAR[id] && CHAR[id].voice);
