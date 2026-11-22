// ゲームを置く場とのつなぎ。Playgama Bridge があれば Bridge、無ければ自分のサイト向けの動き。
// 保存: 起動時に全部のキーを 1 回で読み、書くのは変わったときだけ（同じ刻みの書き込みは 1 回にまとめる）。
// localStorage に直接触れるのはこのファイルだけ（Playgama の要件 3.2.1。platform.test が確かめる）。
import { BUILD } from './config.js';

export const STORE_KEYS = ['tn-settings-v2', 'tn-settings', 'tn-records-v1', 'tn-muted', 'tn-hint-offset', 'tn-story-v1', 'tn-lang'];

function safeLocal() {
  try { const s = globalThis.localStorage; s.getItem('tn-lang'); return s; } catch { return null; }
}

// Bridge の storage.get は JSON の文字列を物に直して返すので、文字に戻して持つ
const asText = v => (v === null || v === undefined || v === '' ? null : typeof v === 'string' ? v : JSON.stringify(v));

function listeners() {
  const list = [];
  return { add: cb => list.push(cb), fire: v => { for (const cb of list) { try { cb(v); } catch (e) { console.error(e); } } } };
}

function watchVisibility(pause) {
  const d = globalThis.document;
  if (!d || !d.addEventListener) return;
  d.addEventListener('visibilitychange', () => pause.fire(d.visibilityState === 'hidden'));
}

export async function createPlatform({ bridge = globalThis.bridge ?? null, local = safeLocal(), now = () => performance.now() } = {}) {
  const audio = listeners(), pause = listeners();
  const stamp = data => ({ ...data, build: BUILD, t: Math.round(now() / 1000) });
  watchVisibility(pause);

  if (!bridge) {
    const mem = new Map();
    const store = {
      getItem(k) { try { if (local) return local.getItem(k); } catch { /* 読めない環境 */ } return mem.has(k) ? mem.get(k) : null; },
      setItem(k, v) { mem.set(k, String(v)); try { local && local.setItem(k, String(v)); } catch { /* 保存できない環境 */ } },
      removeItem(k) { mem.delete(k); try { local && local.removeItem(k); } catch { /* 保存できない環境 */ } },
    };
    // 保存できない環境では、その回のあいだだけ覚える
    if (local) { try { local.getItem('tn-lang'); } catch { local = null; } }
    return {
      kind: 'site', language: null, store,
      ready() {}, audioEnabled: () => true, onAudio: audio.add, onPause: pause.add,
      interstitial() {}, ev() {}, externalLinks: true,
    };
  }

  const copy = new Map();
  try {
    const vals = await bridge.storage.get(STORE_KEYS);
    if (Array.isArray(vals)) STORE_KEYS.forEach((k, i) => { const v = asText(vals[i]); if (v !== null) copy.set(k, v); });
  } catch { /* 読めないときは既定値で始める */ }

  const dirty = new Set();
  let queued = false;
  const flush = () => {
    queued = false;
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
    bridge.platform.on?.(E.PAUSE_STATE_CHANGED, p => pause.fire(!!p));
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
    interstitial(placement) { try { bridge.advertisement.showInterstitial(placement); } catch { /* 出せなくても遊べる */ } },
    ev(name, data = {}) { try { bridge.analytics?.send?.(name, stamp(data)); } catch { /* 送れなくても遊べる */ } },
    externalLinks: bridge.platform?.isExternalLinksAllowed === true,
  };
}
