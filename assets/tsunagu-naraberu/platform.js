// ゲームを置く場とのつなぎ。Playgama Bridge があれば Bridge、無ければ自分のサイト向けの動き。
// 保存: 起動時に全部のキーを 1 回で読み、書くのは変わったときだけ（同じ刻みの書き込みは 1 回にまとめる）。
// localStorage に直接触れるのはこのファイルだけ（Playgama の要件 3.2.1。platform.test が確かめる）。
import { BUILD } from './config.js';

export const STORE_KEYS = ['tn-settings-v2', 'tn-settings', 'tn-records-v1', 'tn-muted', 'tn-hint-offset', 'tn-story-v1', 'tn-story-v2', 'tn-story-v3', 'tn-more-v1', 'tn-lang'];

function safeLocal() {
  try { const s = globalThis.localStorage; s.getItem('tn-lang'); return s; } catch { return null; }
}

// Bridge の storage.get は JSON の文字列を物に直して返すので、文字に戻して持つ
const asText = v => (v === null || v === undefined || v === '' ? null : typeof v === 'string' ? v : JSON.stringify(v));

function listeners() {
  const list = [];
  return { add: cb => list.push(cb), fire: v => { for (const cb of list) { try { cb(v); } catch (e) { console.error(e); } } } };
}

function watchVisibility(cb) {
  const d = globalThis.document;
  if (!d || !d.addEventListener) return;
  d.addEventListener('visibilitychange', () => cb(d.visibilityState === 'hidden'));
}

// 時間内に終われば値、過ぎた・失敗したら予備の値（起動時に Bridge が返事をしないと読み込み画面のまま止まるのを防ぐ）
export function withTimeout(promise, ms, fallback) {
  return new Promise(resolve => {
    const timer = setTimeout(() => resolve(fallback), ms);
    Promise.resolve(promise).then(v => { clearTimeout(timer); resolve(v); }, () => { clearTimeout(timer); resolve(fallback); });
  });
}

// 2026-11-27 依頼主「せり上げの練習で進まない」: Bridge は枠の外を押して焦点が外れただけ（window の blur）でも、理由 visibility で一時停止を出す。
// 広告を閉じる操作は枠の外なので、閉じたあとも止まったままで、知らせも来ない。盤やボタンを押しても焦点は枠へ戻らず、練習の盤が黙って止まっていた。
// 理由ごとに読み、広告・場の指示・評価の窓には従い、visibility はページが本当に隠れているときだけ従う（一筆花火 2 で本番に出した読み方）。
// 音を消す知らせも同じ作り（広告のあと、焦点が戻るまで無音になる）。which: '_pauseStateAggregator' か '_audioStateAggregator'。said: 理由を読めない版の Bridge の値
const HOLD_REASONS = ['interstitial', 'rewarded', 'platform', 'rate'];
function bridgeHeld(bridge, which, said) {
  try {
    const a = bridge?.platform?._platformBridge?.[which];
    if (!a || typeof a.getState !== 'function') return !!said;
    return HOLD_REASONS.some(k => !!a.getState(k)) || (!!a.getState('visibility') && globalThis.document?.visibilityState === 'hidden');
  } catch { return !!said; }
}
const bridgePaused = (bridge, said) => bridgeHeld(bridge, '_pauseStateAggregator', said);

export async function createPlatform({ bridge = globalThis.bridge ?? null, local = safeLocal(), now = () => performance.now(), bootTimeoutMs = 4000 } = {}) {
  const audio = listeners(), pause = listeners();
  const stamp = data => ({ ...data, build: BUILD, t: Math.round(now() / 1000) });
  // 一時停止は「場（広告など）」と「タブを隠した」の 2 つの元を別に持ち、どちらかが止めている間は止まっている
  const held = { bridge: bridgePaused(bridge, bridge?.platform?.isPaused === true), hidden: false };
  // まとめた値が変わらないと Bridge は知らせない（焦点が外にある間に広告・場の指示が来ても黙っている）。
  // ゲームは毎コマここを読むので、そのたびに理由を読み直し、変わっていたら知らせる
  let told = held.bridge;
  const isPaused = () => {
    if (bridge) held.bridge = bridgePaused(bridge, held.bridge);
    const p = held.bridge || held.hidden;
    if (p !== told) { told = p; pause.fire(p); }
    return p;
  };
  const setPause = (src, v) => { held[src] = !!v; isPaused(); };
  watchVisibility(h => setPause('hidden', h));

  if (!bridge) {
    const mem = new Map();
    const unsaved = new Set(); // 書き込みに失敗したキー（その回のあいだはメモリの値を読む）
    const store = {
      getItem(k) {
        if (!unsaved.has(k)) { try { if (local) return local.getItem(k); } catch { /* 読めない環境 */ } }
        return mem.has(k) ? mem.get(k) : null;
      },
      setItem(k, v) {
        mem.set(k, String(v));
        try { if (local) { local.setItem(k, String(v)); unsaved.delete(k); } } catch { unsaved.add(k); }
      },
      removeItem(k) { mem.delete(k); try { local && local.removeItem(k); } catch { /* 保存できない環境 */ } },
    };
    // 保存できない環境では、その回のあいだだけ覚える
    if (local) { try { local.getItem('tn-lang'); } catch { local = null; } }
    return {
      kind: 'site', language: null, store,
      ready() {}, audioEnabled: () => true, onAudio: audio.add, onPause: pause.add, paused: isPaused,
      deviceType: null,
      interstitial: () => Promise.resolve({ shown: false }), rewardedOk: false, rewarded: () => Promise.resolve(false), ev() {}, externalLinks: true, onLateLoad() {},
    };
  }

  const copy = new Map();
  const dirty = new Set();
  const late = listeners();
  // 起動時の読み込みが遅れたら既定値で始めるが、届くまでは書かない（届く前に書くと、前の保存を既定値で上書きして消してしまう）。
  // 遅れて届いた保存は、そのあいだに変えたキーより優先する。30 秒たっても届かなければあきらめて書く
  let pending = false;
  const SLOW = {};
  let getP = null;
  try { getP = Promise.resolve(bridge.storage.get(STORE_KEYS)); } catch { getP = null; }
  const vals = getP ? await withTimeout(getP, bootTimeoutMs, SLOW) : null;
  if (Array.isArray(vals)) STORE_KEYS.forEach((k, i) => { const v = asText(vals[i]); if (v !== null) copy.set(k, v); });
  if (vals === SLOW) {
    pending = true;
    const settle = () => { if (!pending) return false; pending = false; return true; };
    const cap = setTimeout(() => { if (settle()) flush(); }, 30000);
    cap.unref?.();
    getP.then(v => {
      if (!settle()) return;
      clearTimeout(cap);
      if (Array.isArray(v)) STORE_KEYS.forEach((k, i) => { const t = asText(v[i]); if (t !== null) { copy.set(k, t); dirty.delete(k); } });
      late.fire();
      flush();
    }, () => { if (settle()) { clearTimeout(cap); flush(); } });
  }

  let queued = false;
  const flush = () => {
    queued = false;
    if (pending) return;   // 届くまで dirty に残しておく
    const keys = [...dirty];
    dirty.clear();
    if (!keys.length) return;
    try { bridge.storage.set(keys, keys.map(k => copy.get(k) ?? ''))?.catch?.(() => {}); } catch { /* 書けなくても遊べる */ }
  };
  const store = {
    getItem: k => (copy.has(k) ? copy.get(k) : null),
    setItem(k, v) {
      v = String(v);
      if (copy.get(k) === v) return;
      copy.set(k, v); dirty.add(k);
      if (!queued) { queued = true; queueMicrotask(flush); }
    },
    removeItem(k) {
      if (!copy.has(k)) return;
      copy.delete(k); dirty.delete(k);
      try { bridge.storage.delete?.([k])?.catch?.(() => {}); } catch { /* 消せなくても遊べる */ }
    },
  };

  const E = bridge.EVENT_NAME || {};
  // 音も一時停止と同じく理由ごとに読む。saidOn: 理由を読めない版の Bridge が知らせた値
  let saidOn = bridge.platform?.isAudioEnabled !== false;
  let audioOn = !bridgeHeld(bridge, '_audioStateAggregator', !saidOn);
  const syncAudio = () => {
    const on = !bridgeHeld(bridge, '_audioStateAggregator', !saidOn);
    if (on !== audioOn) { audioOn = on; audio.fire(on); }
    return on;
  };
  // 広告の状態・タブの見え方が変わったら、一時停止と音の両方を読み直す
  const resync = () => { setPause('bridge', bridgePaused(bridge, held.bridge)); syncAudio(); };
  try {
    bridge.platform.on?.(E.AUDIO_STATE_CHANGED, on => { saidOn = !!on; syncAudio(); });
    bridge.platform.on?.(E.PAUSE_STATE_CHANGED, p => setPause('bridge', bridgePaused(bridge, p)));
    // 広告が閉じても、焦点が外にあるあいだは まとめた一時停止が変わらず知らせが来ない → 広告の状態が変わるたびに読み直す。
    // Bridge は広告の知らせを先に出し、理由はそのあとで書き換えるので、読み直しは書き換えのあと（次の小さな刻み）
    bridge.advertisement?.on?.(E.INTERSTITIAL_STATE_CHANGED, () => queueMicrotask(resync));
    bridge.advertisement?.on?.(E.REWARDED_STATE_CHANGED, () => queueMicrotask(resync));
  } catch { /* 知らせが無い版でも遊べる */ }
  watchVisibility(resync);

  const rewardedOk = () => { try { return !!bridge.advertisement?.isRewardedSupported; } catch { return false; } };
  let readySent = false;
  return {
    kind: 'bridge',
    language: bridge.platform?.language ?? null,
    // 端末の種類（mobile・tablet・desktop・tv）。操作の形はこれで決める（要件 1.5.4: 画面の幅で決めない。2026-11-29）
    deviceType: (() => { try { return bridge.device?.type ?? null; } catch { return null; } })(),
    store,
    ready() {
      if (readySent) return;
      readySent = true;
      try { bridge.platform.sendMessage('game_ready')?.catch?.(() => {}); } catch { /* */ }
    },
    audioEnabled: syncAudio,
    onAudio: audio.add,
    onPause: pause.add,
    // 試合の間は毎コマ読まれる: 知らせの来ない変わり目（焦点が外にある間の場の指示）も、ここで音ごと拾う
    paused: () => { syncAudio(); return isPaused(); },
    onLateLoad: late.add,   // 起動時に遅れていた保存が届いたとき（進み・設定を読み直す）
    // 区切りの広告。広告が閉じる（失敗する）まで待つ Promise を返す。Bridge が出さなかった（間隔が足りない・対応していない）ときはすぐ終わる。
    // 次の場面（試合など）は、これを待ってから始める（広告の裏で試合が進まないように）
    interstitial(placement) {
      return new Promise(resolve => {
        const ad = bridge.advertisement;
        let done = false, poll = 0, safety = 0, shown = false;   // shown: 広告が本当に開いた（記録はこのときだけ）
        const busy = () => { const s = ad && ad.interstitialState; if (s === 'opened') shown = true; return s === 'loading' || s === 'opened'; };
        const onState = s => { if (s === 'opened') shown = true; if (s === 'closed' || s === 'failed') fin(); };
        const fin = () => {
          if (done) return;
          done = true; clearInterval(poll); clearTimeout(safety);
          try { ad.off?.(E.INTERSTITIAL_STATE_CHANGED, onState); } catch { /* */ }
          resolve({ shown });
        };
        try { ad.on?.(E.INTERSTITIAL_STATE_CHANGED, onState); ad.showInterstitial(placement); } catch { fin(); return; }
        poll = setInterval(() => { if (!busy()) fin(); }, 150);
        safety = setTimeout(fin, 60000);
      });
    },
    // 報酬つき広告（2026-11-28、一筆花火 2 と同じ作り）: 最後まで見て rewarded が来たら true。途中で閉じた・失敗・対応していない場は false。
    // 報酬は rewarded のときだけ（closed で渡すと見ずに取れる: Bridge の説明）。広告の間の一時停止・消音は理由 'rewarded' で場から来る
    get rewardedOk() { return rewardedOk(); },
    rewarded(placement) {
      return new Promise(resolve => {
        if (!rewardedOk()) { resolve(false); return; }
        const ad = bridge.advertisement;
        let got = false, done = false, safety = 0;
        const on = s => { if (s === 'rewarded') got = true; if (s === 'closed') fin(got); if (s === 'failed') fin(false); };
        const fin = v => {
          if (done) return;
          done = true; clearTimeout(safety);
          try { ad.off?.(E.REWARDED_STATE_CHANGED, on); } catch { /* */ }
          resolve(v);
        };
        try { ad.on?.(E.REWARDED_STATE_CHANGED, on); ad.showRewarded(placement); } catch { fin(false); return; }
        safety = setTimeout(() => fin(got), 120000);
      });
    },
    ev(name, data = {}) { try { bridge.analytics?.send?.(name, stamp(data)); } catch { /* 送れなくても遊べる */ } },
    externalLinks: bridge.platform?.isExternalLinksAllowed === true,
  };
}
