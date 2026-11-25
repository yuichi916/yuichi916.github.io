// 設定の読み書き。localStorage が使えない環境でも既定値で動く。
// 保存先 tn-settings-v2。古い tn-settings（kinds 形式）は読み替える。
import { SELECTABLE, CHARACTERS, EXTRA } from './characters.js';
import { LEVELS } from './config.js';

export const KEY_V2 = 'tn-settings-v2';
export const KEY_V1 = 'tn-settings';
export const ACTIONS = ['left', 'right', 'up', 'down', 'a', 'b'];
// コントローラーで割り当てられないボタン（十字キー・Start は固定）
export const PAD_FIXED = new Set([9, 12, 13, 14, 15]);

export const DEFAULTS = Object.freeze({
  mode: 'cpu',
  chars: ['hinata', 'rin'],
  oppRandom: false, // CPU戦の相手キャラを「おまかせ」にする
  level: 'ふつう',
  handicap: [0, 0],
  // CPU戦の1Pは p1 と p2 の両方のキーを受け付ける
  keys: {
    p1: { left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], a: ['KeyF', 'KeyZ'], b: ['KeyG', 'KeyX'] },
    p2: { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], a: ['Semicolon'], b: ['Quote'] },
  },
  // コントローラーのボタン番号（standard mapping）: a=回す左・入れ替え、b=回す右・せり上げ、up=すぐ落とす。
  // 0=A/×, 1=B/○, 2=X/□, 3=Y/△, 4=LB, 5=RB, 7=RT, 12=十字上。十字キーの左右下・スティック・Start(9) は固定
  pad: { a: [0, 3, 4], b: [1, 2, 5, 7], up: [] },   // up は十字キー上に足すボタン（十字キー上はいつでも up）
  das: 10, // 押しっぱなしで連続移動が始まるまで（刻み）
  arr: 2, // 連続移動の間隔（刻み）
  touch: 'gesture', // スマホのつなぐ派: gesture（指でなぞる）/ buttons
  vibrate: true,
  // 第3部（設定画面）で使う
  volume: { master: 100, bgm: 70, se: 80, voice: 90 },
  effects: 'high',
  reduceMotion: false,
  // 会話と遊び方
  textSpeed: 'normal', autoTalk: false, demoFirst: true, storyHelp: true, gameSpeed: 1,
  // 画面と操作
  arenaDim: 'mid', ghost: true, marks: true, gapLight: true, quality: 'auto', mouseDrop: true, leftHand: false, padSize: 'm', flick: 'mid',
});

const clone = o => JSON.parse(JSON.stringify(o));
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);

// 保存値を既定値にかぶせる（型の違う値・知らない項目は捨てる）
function merge(base, over) {
  const out = clone(base);
  if (!isObj(over)) return out;
  for (const k of Object.keys(base)) {
    if (!(k in over)) continue;
    const b = base[k], v = over[k];
    if (isObj(b)) out[k] = merge(b, v);
    else if (Array.isArray(b)) { if (Array.isArray(v)) out[k] = v.slice(); }
    else if (typeof v === typeof b) out[k] = v;
  }
  return out;
}

function charsFromKinds(kinds) {
  return kinds.map((k, i) => {
    const list = CHARACTERS.filter(c => c.faction === k);
    if (!list.length) return DEFAULTS.chars[i];
    return list[i === 1 && kinds[0] === k ? 1 : 0].id;
  });
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = v => typeof v === 'number' && Number.isFinite(v);

// 型は合っていても使えない値（知らない段・遊び方、範囲外の数、文字でないキー）を既定値・範囲内に直す
function fixChars(s) {
  s.chars = [0, 1].map(i => (SELECTABLE.has(s.chars[i]) ? s.chars[i] : DEFAULTS.chars[i]));
  if (!LEVELS[s.level]) s.level = DEFAULTS.level;
  if (!['cpu', '2p', 'practice'].includes(s.mode)) s.mode = DEFAULTS.mode;
  s.handicap = [0, 1].map(i => (num(s.handicap[i]) ? clamp(Math.round(s.handicap[i]), -2, 2) : 0));
  for (const k of Object.keys(DEFAULTS.volume)) s.volume[k] = num(s.volume[k]) ? clamp(s.volume[k], 0, 100) : DEFAULTS.volume[k];
  s.das = num(s.das) ? clamp(Math.round(s.das), 4, 20) : DEFAULTS.das;
  const oneOf = (k, list) => { if (!list.includes(s[k])) s[k] = DEFAULTS[k]; };
  oneOf('textSpeed', ['slow', 'normal', 'fast', 'instant']); oneOf('arenaDim', ['bright', 'mid', 'dark', 'off']); oneOf('quality', ['auto', 'high', 'low']);
  oneOf('padSize', ['s', 'm', 'l']); oneOf('flick', ['soft', 'mid', 'hard']); oneOf('gameSpeed', [0.8, 1]); oneOf('effects', ['high', 'low']); oneOf('touch', ['gesture', 'buttons']);
  s.arr = num(s.arr) ? clamp(Math.round(s.arr), 1, 6) : DEFAULTS.arr;
  for (const p of ['p1', 'p2']) for (const a of ACTIONS) {
    const v = Array.isArray(s.keys[p][a]) ? s.keys[p][a].filter(c => typeof c === 'string' && c) : [];
    s.keys[p][a] = v.length || Array.isArray(s.keys[p][a]) ? v : DEFAULTS.keys[p][a].slice();
  }
  // コントローラー: 0〜16 の整数のボタン番号だけ。十字キー（12〜15）と Start（9）は固定なので入れない。
  // 同じボタンは先の操作（a → b → up）だけに残す。1 つも残らなければ既定（ほかの操作が使っているボタンは除く）
  const used = new Set();
  for (const a of Object.keys(DEFAULTS.pad)) {
    const ok = n => Number.isInteger(n) && n >= 0 && n <= 16 && !PAD_FIXED.has(n);
    let v = Array.isArray(s.pad[a]) ? [...new Set(s.pad[a].filter(ok))].filter(n => !used.has(n)) : [];
    if (!v.length && (!Array.isArray(s.pad[a]) || s.pad[a].some(n => !ok(n)) || DEFAULTS.pad[a].length)) v = DEFAULTS.pad[a].filter(n => !used.has(n));
    v.forEach(n => used.add(n));
    s.pad[a] = v;
  }
  return s;
}

export function loadSettings(storage) {
  let raw = null;
  try { raw = storage && storage.getItem(KEY_V2); } catch { raw = null; }
  try {
    if (raw) return fixChars(merge(DEFAULTS, JSON.parse(raw)));
  } catch { return clone(DEFAULTS); }
  let old = null;
  try { old = JSON.parse((storage && storage.getItem(KEY_V1)) || 'null'); } catch { old = null; }
  if (!isObj(old)) return clone(DEFAULTS);
  const s = merge(DEFAULTS, old);
  if (!Array.isArray(old.chars) && Array.isArray(old.kinds)) s.chars = charsFromKinds(old.kinds);
  return fixChars(s);
}

// まだ使えないキャラ（解禁前。進みの保存だけが消えたときなど）が選ばれていたら、既定のキャラに直す。unlocked: 解禁した名前の集まり
export function unlockedChars(chars, unlocked) {
  const shut = id => EXTRA.some(c => c.id === id && !(unlocked && unlocked.has(c.unlock)));
  return chars.map((id, i) => (shut(id) ? DEFAULTS.chars[i] : id));
}

export function saveSettings(storage, s) {
  try { storage && storage.setItem(KEY_V2, JSON.stringify(s)); } catch { /* 保存できない環境 */ }
}

// action に code を割り当てる。同じ code の古い割り当ては、ほかの操作・プレイヤーから外す
export function rebind(keys, player, action, code) {
  for (const p of Object.keys(keys)) for (const a of ACTIONS) keys[p][a] = keys[p][a].filter(c => c !== code);
  keys[player][action] = [code];
  return keys;
}

// CPU戦の1P: 両方の割り当てを合わせる
export function soloKeys(keys) {
  const out = {};
  for (const a of ACTIONS) out[a] = [...new Set([...keys.p1[a], ...keys.p2[a]])];
  return out;
}
