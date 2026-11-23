// 音（audio.js）: 合成の音を使わない（Playgama の要件 3.3.2）・鳴らす音のファイルがある・場面ごとの音・場が止めたら鳴らない
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ASSETS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'assets', 'tsunagu-naraberu');
const SRC = readFileSync(path.join(ASSETS, 'audio.js'), 'utf8');

// 偽の AudioContext: 鳴らした buffer の名前を記録する。合成の部品を作ろうとしたら失敗させる
const started = [];
class Param { constructor(v = 0) { this.value = v; } setValueAtTime() {} linearRampToValueAtTime() {} exponentialRampToValueAtTime() {} setTargetAtTime() {} cancelScheduledValues() {} }
class Node { constructor() { this.gain = new Param(1); this.playbackRate = new Param(1); } connect() {} disconnect() {} start(t) { started.push({ name: this.buffer && this.buffer.name, t }); } stop() {} }
class FakeAC {
  constructor() { this.currentTime = 10; this.state = 'running'; this.destination = {}; }
  createGain() { return new Node(); }
  createBufferSource() { return new Node(); }
  decodeAudioData(b) { return Promise.resolve({ name: b.name, duration: 0.3 }); }
  resume() { return Promise.resolve(); }
  suspend() { return Promise.resolve(); }
  createOscillator() { throw new Error('synth: oscillator'); }
  createBiquadFilter() { throw new Error('synth: filter'); }
  createBuffer() { throw new Error('synth: buffer'); }
}
globalThis.window = { AudioContext: FakeAC };
globalThis.fetch = async url => ({ ok: true, arrayBuffer: async () => ({ name: url.split('/').pop().replace('.mp3', '') }) });

async function ready() {
  const { createAudio } = await import('../../assets/tsunagu-naraberu/audio.js');
  const a = createAudio({});
  a.ensure();
  for (let i = 0; i < 40; i++) await new Promise(r => setTimeout(r, 1));
  return a;
}

test('合成の音を使わない（要件 3.3.2）', () => {
  for (const bad of ['createOscillator', 'createBiquadFilter', 'Math.random', 'createBuffer(']) assert.ok(!SRC.includes(bad), `audio.js に ${bad}`);
});

test('鳴らす音のファイルがすべてある', () => {
  const list = SRC.match(/const SE = \[([^\]]*)\]/);
  assert.ok(list, 'SE の一覧');
  const names = new Set([...list[1].matchAll(/'([a-z_]+)'/g)].map(m => `se_${m[1]}`));
  for (const m of SRC.matchAll(/play\('([a-z_]+)'/g)) names.add(m[1]);
  assert.ok(names.size >= 16, `音が少ない: ${names.size}`);
  for (const n of names) assert.ok(existsSync(path.join(ASSETS, 'sound', `${n}.mp3`)), `無い: sound/${n}.mp3`);
});

test('場面ごとの音: 相殺は se_clash・ならべる派の光は se_glint・おじゃまを消すと se_break', async () => {
  const a = await ready();
  started.length = 0;
  a.onEvents([{ type: 'attack', p: 0, offset: 1, sent: 0, D: 1 }], [0], null);
  a.onEvents([{ type: 'pop', p: 0, chain: 1 }], [0], { players: [{ kind: 'naraberu' }] });
  a.onEvents([{ type: 'garbageClear', p: 0, cells: [1, 2, 3] }], [0], null);
  a.onEvents([{ type: 'thawStart', p: 0 }, { type: 'reveal', p: 0, k: 2 }], [0], null);
  const names = started.map(s => s.name);
  for (const want of ['se_clash', 'se_glint', 'se_break', 'se_thaw', 'se_reveal']) assert.ok(names.includes(want), `${want} が鳴らない: ${names}`);
  const clash = started.find(s => s.name === 'se_clash');
  assert.ok(clash.t > 10.2, `相殺の音は玉が届いてから（${clash.t}）`);
});

test('ボタンの音: 鳴る。場が音を止めているあいだは鳴らない', async () => {
  const a = await ready();
  started.length = 0;
  a.ui();
  assert.deepEqual(started.map(s => s.name), ['se_ui']);
  started.length = 0;
  a.setPlatformMute(true);
  a.ui();
  assert.deepEqual(started, []);
});

test('ボタンと効果音は、試合の曲より先に読む（遅い回線でも最初のボタンから鳴る）', async () => {
  const urls = [];
  const was = globalThis.fetch;
  globalThis.fetch = async url => { urls.push(url.split('/').pop()); return was(url); };
  await ready();
  globalThis.fetch = was;
  const at = n => urls.indexOf(n);
  assert.ok(at('se_ui.mp3') >= 0 && at('bgm_battle.mp3') >= 0, urls.join(','));
  assert.ok(at('se_ui.mp3') < at('bgm_battle.mp3'), `se_ui ${at('se_ui.mp3')} / bgm_battle ${at('bgm_battle.mp3')}`);
  assert.equal(at('bgm_title.mp3'), 0, '題名の曲がいちばん先');
});
