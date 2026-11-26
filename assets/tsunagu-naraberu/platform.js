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

export async function createPlatform({ bridge = globalThis.bridge ?? null, local = safeLocal(), now = () => performance.now(), bootTimeoutMs = 4000 } = {}) {
  const audio = listeners(), pause = listeners();
  const stamp = data => ({ ...data, build: BUILD, t: Math.round(now() / 1000) });
  // 一時停止は「場（広告など）」と「タブを隠した」の 2 つの元を別に持ち、どちらかが止めている間は止まっている
  const held = { bridge: bridge?.platform?.isPaused === true, hidden: false };
  const isPaused = () => held.bridge || held.hidden;
  const setPause = (src, v) => {
    const was = isPaused();
    held[src] = !!v;
    if (isPaused() !== was) pause.fire(isPaused());
  };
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
      interstitial: () => Promise.resolve({ shown: false }), ev() {}, externalLinks: true, onLateLoad() {},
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
  let audioOn = bridge.platform?.isAudioEnabled !== false;
  try {
    bridge.platform.on?.(E.AUDIO_STATE_CHANGED, on => { audioOn = !!on; audio.fire(audioOn); });
    bridge.platform.on?.(E.PAUSE_STATE_CHANGED, p => setPause('bridge', p));
  } catch { /* 知らせが無い版でも遊べる */ }

  let readySent = false;
  return {
    kind: 'bridge',
    language: bridge.platform?.language ?? null,
    store,
    ready() {
      if (readySent) return;
      readySent = true;
      try { bridge.platform.sendMessage('game_ready')?.catch?.(() => {}); } catch { /* */ }
    },
    audioEnabled: () => audioOn,
    onAudio: audio.add,
    onPause: pause.add,
    paused: isPaused,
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
    ev(name, data = {}) { try { bridge.analytics?.send?.(name, stamp(data)); } catch { /* 送れなくても遊べる */ } },
    externalLinks: bridge.platform?.isExternalLinksAllowed === true,
  };
}
