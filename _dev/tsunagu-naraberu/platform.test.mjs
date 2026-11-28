import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createPlatform, STORE_KEYS, withTimeout } from '../../assets/tsunagu-naraberu/platform.js';

const dir = new URL('../../assets/tsunagu-naraberu/', import.meta.url);
const read = (f) => readFileSync(new URL(f, dir), 'utf8');
const gameFiles = () => readdirSync(dir).filter((f) => f.endsWith('.js'));
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/.*$/gm, '$1');

function memStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

// 物で値を返す Bridge のまね（本物の storage.get は JSON の文字列を物に直して返す）
function fakeBridge(data, { getRejects = false, language = 'en' } = {}) {
  const handlers = {};
  const b = {
    calls: { get: 0, set: 0 }, lastGetKeys: null, lastSet: null, messages: [], shown: [], sent: [],
    EVENT_NAME: { AUDIO_STATE_CHANGED: 'audio_state_changed', PAUSE_STATE_CHANGED: 'pause_state_changed', INTERSTITIAL_STATE_CHANGED: 'interstitial_state_changed' },
    platform: {
      language, isAudioEnabled: true,
      sendMessage(m) { b.messages.push(m); return Promise.resolve(); },
      on(name, cb) { (handlers[name] ||= []).push(cb); },
    },
    storage: {
      get(keys) {
        b.calls.get++; b.lastGetKeys = keys;
        if (getRejects) return Promise.reject(new Error('no storage'));
        return Promise.resolve(keys.map((k) => (data && k in data ? data[k] : null)));
      },
      set(keys, values) { b.calls.set++; b.lastSet = [keys, values]; return Promise.resolve(); },
    },
    advertisement: {
      interstitialState: 'closed', opens: true,
      showInterstitial(p) { b.shown.push(p); if (b.advertisement.opens) b.advertisement.interstitialState = 'loading'; },
      on(name, cb) { (handlers[name] ||= []).push(cb); },
      off(name, cb) { handlers[name] = (handlers[name] || []).filter((f) => f !== cb); },
    },
    analytics: { send(name, data) { b.sent.push([name, data]); } },
    emit(name, v) { for (const cb of handlers[name] || []) cb(v); },
  };
  return b;
}

test('platform: get は 1 回、物は文字に直す', async () => {
  const b = fakeBridge({ 'tn-settings-v2': { mode: 'cpu' } });
  const pf = await createPlatform({ bridge: b });
  assert.equal(b.calls.get, 1); assert.deepEqual(b.lastGetKeys, STORE_KEYS);
  assert.equal(pf.kind, 'bridge'); assert.equal(pf.store.getItem('tn-settings-v2'), '{"mode":"cpu"}');
});

test('platform: 文字のまま返る値と数はそのまま文字で持つ', async () => {
  const pf = await createPlatform({ bridge: fakeBridge({ 'tn-lang': 'ja', 'tn-hint-offset': 2, 'tn-muted': '' }) });
  assert.equal(pf.store.getItem('tn-lang'), 'ja');
  assert.equal(pf.store.getItem('tn-hint-offset'), '2');
  assert.equal(pf.store.getItem('tn-muted'), null);
});

test('platform: 同じ刻みの書き込みは set 1 回', async () => {
  const b = fakeBridge({}); const pf = await createPlatform({ bridge: b });
  pf.store.setItem('tn-muted', '1'); pf.store.setItem('tn-lang', 'en'); await Promise.resolve();
  assert.equal(b.calls.set, 1); assert.deepEqual(b.lastSet, [['tn-muted', 'tn-lang'], ['1', 'en']]);
  assert.equal(pf.store.getItem('tn-muted'), '1');
});

test('platform: 同じ値の書き込みは送らない', async () => {
  const b = fakeBridge({ 'tn-lang': 'en' }); const pf = await createPlatform({ bridge: b });
  pf.store.setItem('tn-lang', 'en'); await Promise.resolve();
  assert.equal(b.calls.set, 0);
});

test('platform: get rejects → empty store, still bridge', async () => {
  const pf = await createPlatform({ bridge: fakeBridge(null, { getRejects: true }) });
  assert.equal(pf.kind, 'bridge'); assert.equal(pf.store.getItem('tn-settings-v2'), null);
});

test('platform: get が配列でない値を返しても既定値で起動する', async () => {
  const b = fakeBridge({}); b.storage.get = () => Promise.resolve(null);
  const pf = await createPlatform({ bridge: b });
  assert.equal(pf.store.getItem('tn-settings-v2'), null);
});

test('platform: game_ready は 1 回だけ', async () => {
  const b = fakeBridge({}); const pf = await createPlatform({ bridge: b }); pf.ready(); pf.ready();
  assert.equal(b.messages.filter((m) => m === 'game_ready').length, 1);
});

test('platform: 言語・広告・記録・音と一時停止の知らせ', async () => {
  const b = fakeBridge({}, { language: 'ja' });
  const pf = await createPlatform({ bridge: b, now: () => 12345 });
  assert.equal(pf.language, 'ja');
  pf.interstitial('stage_next'); assert.deepEqual(b.shown, ['stage_next']);
  pf.ev('boot', { a: 1 });
  assert.equal(b.sent[0][0], 'boot'); assert.equal(b.sent[0][1].a, 1); assert.equal(typeof b.sent[0][1].build, 'string'); assert.equal(b.sent[0][1].t, 12);
  const audio = [], pause = [];
  pf.onAudio((on) => audio.push(on)); pf.onPause((p) => pause.push(p));
  b.emit('audio_state_changed', false); b.emit('pause_state_changed', true);
  assert.deepEqual(audio, [false]); assert.deepEqual(pause, [true]);
  assert.equal(pf.audioEnabled(), false);
});

const tick = (ms) => new Promise((r) => setTimeout(r, ms));
test('platform: 広告が出たら、閉じるまで interstitial は終わらない', async () => {
  const b = fakeBridge({}); const pf = await createPlatform({ bridge: b });
  let done = false;
  const p = pf.interstitial('stage_retry').then(() => { done = true; });
  await tick(400);
  assert.equal(done, false, '広告が開いている間は待つ');
  b.advertisement.interstitialState = 'opened'; b.emit('interstitial_state_changed', 'opened');
  await tick(50); assert.equal(done, false);
  b.advertisement.interstitialState = 'closed'; b.emit('interstitial_state_changed', 'closed');
  await p; assert.equal(done, true);
});
test('platform: Bridge が広告を出さなかったら、すぐ終わる', async () => {
  const b = fakeBridge({}); b.advertisement.opens = false;
  const pf = await createPlatform({ bridge: b });
  const t0 = Date.now(); await pf.interstitial('menu');
  assert.ok(Date.now() - t0 < 1000);
});
test('platform: 広告が失敗しても終わる・site はすぐ終わる', async () => {
  const b = fakeBridge({}); const pf = await createPlatform({ bridge: b });
  const p = pf.interstitial('x'); await tick(10);
  b.emit('interstitial_state_changed', 'failed'); await p;
  const site = await createPlatform({ bridge: null, local: memStorage() });
  await site.interstitial('x');
});
test('platform: 場の一時停止の状態を持つ（広告・タブ）', async () => {
  const b = fakeBridge({}); const pf = await createPlatform({ bridge: b });
  assert.equal(pf.paused(), false);
  b.emit('pause_state_changed', true); assert.equal(pf.paused(), true);
  b.emit('pause_state_changed', false); assert.equal(pf.paused(), false);
});

// 本物の Bridge は一時停止の理由を別々に持ち、まとめた値が変わったときだけ知らせる。理由 visibility は window の blur（枠の外を押しただけ）でも立つ
function withReasons(b) {
  const st = {};
  const agg = { getState: (k) => !!st[k], getAggregatedState: () => Object.values(st).some(Boolean) };
  b.platform._platformBridge = { _pauseStateAggregator: agg };
  return (k, v) => {
    const was = agg.getAggregatedState();
    st[k] = v;
    if (agg.getAggregatedState() !== was) b.emit('pause_state_changed', agg.getAggregatedState());
  };
}
test('platform: 焦点が外れただけ（理由 visibility）では止めない。広告・場の指示では止める', async () => {
  const b = fakeBridge({}); const set = withReasons(b);
  const pf = await createPlatform({ bridge: b });
  const seen = []; pf.onPause((p) => seen.push(p));
  set('visibility', true);
  assert.equal(pf.paused(), false, '枠の外を押しただけでは止めない（ページは見えている）');
  // 本物の順: 広告の状態の知らせが先、理由の書き換えがあと（まとめた値は true のままなので PAUSE の知らせは来ない）
  b.advertisement.interstitialState = 'opened'; b.emit('interstitial_state_changed', 'opened'); set('interstitial', true);
  await tick(0);
  assert.equal(pf.paused(), true, '広告の間は止める');
  // 広告を閉じる操作は枠の外なので visibility は立ったまま＝まとめた値は true のまま、PAUSE の知らせは来ない
  b.advertisement.interstitialState = 'closed'; b.emit('interstitial_state_changed', 'closed'); set('interstitial', false);
  await tick(0);
  assert.equal(pf.paused(), false, '広告が閉じたら、焦点が外にあっても動かす');
  assert.deepEqual(seen, [true, false]);
  set('platform', true);
  assert.equal(pf.paused(), true, '場の一時停止の指示では止める');
});
test('platform: 焦点が外れただけでは音を消さない。広告の間・場の指示では消す', async () => {
  const b = fakeBridge({});
  const st = {};
  const agg = { getState: (k) => !!st[k], getAggregatedState: () => Object.values(st).some(Boolean) };
  b.platform._platformBridge = { _audioStateAggregator: agg };
  const set = (k, v) => { const was = agg.getAggregatedState(); st[k] = v; if (agg.getAggregatedState() !== was) b.emit('audio_state_changed', !agg.getAggregatedState()); };
  const pf = await createPlatform({ bridge: b });
  set('visibility', true);
  assert.equal(pf.audioEnabled(), true, '枠の外を押しただけでは音を消さない');
  b.advertisement.interstitialState = 'opened'; b.emit('interstitial_state_changed', 'opened'); set('interstitial', true);
  await tick(0);
  assert.equal(pf.audioEnabled(), false, '広告の間は消す');
  b.advertisement.interstitialState = 'closed'; b.emit('interstitial_state_changed', 'closed'); set('interstitial', false);
  await tick(0);
  assert.equal(pf.audioEnabled(), true, '広告が閉じたら、焦点が外にあっても音を戻す');
  set('platform', true);
  assert.equal(pf.audioEnabled(), false, '場が音を止めたら消す');
});
test('platform: 理由 visibility でも、ページが本当に隠れているときは止める', async () => {
  const prev = globalThis.document;
  globalThis.document = { visibilityState: 'hidden', addEventListener() {} };
  try {
    const b = fakeBridge({}); const set = withReasons(b);
    const pf = await createPlatform({ bridge: b });
    set('visibility', true);
    assert.equal(pf.paused(), true);
  } finally { globalThis.document = prev; }
});

test('platform: 物語の保存（v2 と読み替え前の v1）を起動時に読む', () => {
  assert.ok(STORE_KEYS.includes('tn-story-v2'));
  assert.ok(STORE_KEYS.includes('tn-story-v1'));
});

test('platform: 記録の送り先が壊れていても止まらない', async () => {
  const b = fakeBridge({}); b.analytics.send = () => { throw new Error('x'); };
  const pf = await createPlatform({ bridge: b });
  assert.doesNotThrow(() => pf.ev('boot'));
});

test('platform: site は localStorage の写し', async () => {
  const local = memStorage(); const pf = await createPlatform({ bridge: null, local });
  pf.store.setItem('tn-lang', 'ja'); assert.equal(local.getItem('tn-lang'), 'ja'); assert.equal(pf.kind, 'site');
  assert.equal(pf.externalLinks, true);
  assert.doesNotThrow(() => { pf.ready(); pf.interstitial('x'); pf.ev('boot'); });
});

test('platform: site で保存できなくても、その回のあいだは覚えている', async () => {
  const pf = await createPlatform({ bridge: null, local: null });
  pf.store.setItem('tn-lang', 'ja');
  assert.equal(pf.store.getItem('tn-lang'), 'ja');
  const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); }, removeItem() { throw new Error('denied'); } };
  const pf2 = await createPlatform({ bridge: null, local: broken });
  assert.doesNotThrow(() => pf2.store.setItem('tn-lang', 'en'));
  assert.equal(pf2.store.getItem('tn-lang'), 'en');
});

test('localStorage に直接触れるのは platform.js だけ', () => {
  const hits = gameFiles().filter((f) => f !== 'platform.js' && /localStorage/.test(stripComments(read(f))));
  assert.deepEqual(hits, []);
});

// ---- M1 の点検で残した軽い指摘 ----
test('platform: get が返らなくても決めた時間で始まる（既定値）', async () => {
  const b = fakeBridge({}); b.storage.get = () => new Promise(() => {});
  const t0 = Date.now();
  const pf = await createPlatform({ bridge: b, bootTimeoutMs: 80 });
  assert.ok(Date.now() - t0 < 1500);
  assert.equal(pf.kind, 'bridge'); assert.equal(pf.store.getItem('tn-lang'), null);
});
test('platform: withTimeout は時間内なら値、過ぎたら予備の値', async () => {
  assert.equal(await withTimeout(Promise.resolve(5), 50, 0), 5);
  assert.equal(await withTimeout(new Promise(() => {}), 30, 'late'), 'late');
  assert.equal(await withTimeout(Promise.reject(new Error('x')), 30, 'err'), 'err');
});
test('platform: site で setItem だけ失敗しても、書いた値を読む', async () => {
  const local = { m: new Map(), getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }, setItem() { throw new Error('quota'); }, removeItem() {} };
  const pf = await createPlatform({ bridge: null, local });
  pf.store.setItem('tn-lang', 'ja');
  assert.equal(pf.store.getItem('tn-lang'), 'ja');
});
test('platform: 広告が出たかを返す（出なかった広告は shown:false）', async () => {
  const b = fakeBridge({}); b.advertisement.opens = false;
  const pf = await createPlatform({ bridge: b });
  assert.deepEqual(await pf.interstitial('x'), { shown: false });
  const b2 = fakeBridge({}); const pf2 = await createPlatform({ bridge: b2 });
  const p = pf2.interstitial('y'); await tick(20);
  b2.advertisement.interstitialState = 'opened'; b2.emit('interstitial_state_changed', 'opened');
  b2.advertisement.interstitialState = 'closed'; b2.emit('interstitial_state_changed', 'closed');
  assert.deepEqual(await p, { shown: true });
  const site = await createPlatform({ bridge: null, local: memStorage() });
  assert.deepEqual(await site.interstitial('z'), { shown: false });
});

test('platform: get が遅れても保存を消さない（遅れて届いた保存を優先し、届くまで書かない）', async () => {
  let resolveGet;
  const b = fakeBridge({});
  b.storage.get = (keys) => { b.calls.get++; return new Promise((r) => { resolveGet = () => r(keys.map((k) => ({ 'tn-story-v2': '{"remote":1}', 'tn-lang': 'ja' }[k] ?? null))); }); };
  const late = [];
  const pf = await createPlatform({ bridge: b, bootTimeoutMs: 40 });
  pf.onLateLoad(() => late.push(1));
  pf.store.setItem('tn-story-v2', '{"fresh":1}');
  pf.store.setItem('tn-muted', '1');
  await tick(30);
  assert.equal(b.calls.set, 0, '遅れている間は書かない');
  resolveGet(); await tick(30);
  assert.equal(pf.store.getItem('tn-story-v2'), '{"remote":1}', '遅れて届いた保存が勝つ');
  assert.equal(pf.store.getItem('tn-lang'), 'ja');
  assert.equal(b.calls.set, 1);
  assert.deepEqual(b.lastSet, [['tn-muted'], ['1']], '届いた保存と重なるキーは書かず、ほかは書く');
  assert.deepEqual(late, [1]);
});

// 2026-11-28 報酬つき広告（一筆花火 2 と同じ作り。Bridge の説明「報酬は rewarded のときだけ。closed で渡すと見ずに取れる」）
function rewardBridge(supported = true) {
  const b = fakeBridge({});
  b.EVENT_NAME.REWARDED_STATE_CHANGED = 'rewarded_state_changed';
  b.rewShown = [];
  Object.assign(b.advertisement, { isRewardedSupported: supported, showRewarded(p) { b.rewShown.push(p); } });
  return b;
}
test('platform: 報酬つき広告は、最後まで見て rewarded が来たときだけ true', async () => {
  const b = rewardBridge();
  const pf = await createPlatform({ bridge: b });
  assert.equal(pf.rewardedOk, true);
  const p = pf.rewarded('climb_continue');
  assert.deepEqual(b.rewShown, ['climb_continue']);
  for (const s of ['loading', 'opened', 'rewarded', 'closed']) b.emit('rewarded_state_changed', s);
  assert.equal(await p, true);
});
test('platform: 報酬つき広告を途中で閉じた・失敗したら false', async () => {
  const b = rewardBridge();
  const pf = await createPlatform({ bridge: b });
  const p1 = pf.rewarded('climb_continue');
  for (const s of ['loading', 'opened', 'closed']) b.emit('rewarded_state_changed', s);
  assert.equal(await p1, false, '閉じた');
  const p2 = pf.rewarded('climb_continue');
  b.emit('rewarded_state_changed', 'failed');
  assert.equal(await p2, false, '失敗');
});
test('platform: 報酬つき広告に対応していない場・サイトでは出さない', async () => {
  const b = rewardBridge(false);
  const pf = await createPlatform({ bridge: b });
  assert.equal(pf.rewardedOk, false);
  assert.equal(await pf.rewarded('climb_continue'), false);
  assert.deepEqual(b.rewShown, []);
  const site = await createPlatform({ bridge: null, local: memStorage() });
  assert.equal(site.rewardedOk, false);
  assert.equal(await site.rewarded('climb_continue'), false);
});

// 2026-11-29 Playgama の決まり 1.5.4「操作の形は device.type に従う（画面の幅で決めない。タブレットの横向きも指）」
test('platform: Bridge の端末の種類を渡す（サイトと、種類の無い Bridge は null）', async () => {
  const b = fakeBridge({});
  b.device = { type: 'tablet' };
  assert.equal((await createPlatform({ bridge: b })).deviceType, 'tablet');
  assert.equal((await createPlatform({ bridge: fakeBridge({}) })).deviceType, null);
  assert.equal((await createPlatform({ bridge: null, local: memStorage() })).deviceType, null);
});
