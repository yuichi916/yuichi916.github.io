// Playgama Bridge のまね役（検証用）。?pgmock=1 で app.js が読み込む。?pglang= で場の言語（既定 en）。?pglinks=1 で外のリンクを許す場。
// 保存は localStorage の 'pgmock:' 付きのキー（再読み込みで残る）。本物と同じく、JSON の文字列は物に直して返す。
// ?pgslow=<ミリ秒> で保存の読み込みの返事が遅れる（起動を待ちきれずに既定値で始まり、あとから届く場）。
// ?pgaudio=0 で場が音を止めた状態で始まる。?pgadfail=1 で広告が失敗する。window.__pgEmit(名前, 値) で場の知らせを送る（検証用）。
// 呼ばれたことは window.__pgLog に積む: {type: 'init'|'get'|'set'|'game_ready'|'message'|'interstitial'|'ev', ...}
const q = new URLSearchParams(location.search);
const log = (globalThis.__pgLog = []);
const PREFIX = 'pgmock:';
const handlers = {};
const on = (name, cb) => { (handlers[name] ||= []).push(cb); };
const emit = (name, v) => { for (const cb of handlers[name] || []) cb(v); };
const EVENT_NAME = {
  AUDIO_STATE_CHANGED: 'audio_state_changed',
  PAUSE_STATE_CHANGED: 'pause_state_changed',
  INTERSTITIAL_STATE_CHANGED: 'interstitial_state_changed',
};
// 本物の Bridge と同じく、一時停止と音は理由ごと（interstitial・platform・visibility …）に持ち、まとめた値が変わったときだけ知らせる。
// 理由 visibility は window の blur（枠の外を押しただけ）で立ち、focus で消える（2026-11-27 本物の playgama-bridge.js で確かめた）
function aggregator(onChange) {
  const st = {};
  const any = () => Object.values(st).some(Boolean);
  return {
    getState: (k) => !!st[k],
    getAggregatedState: any,
    setState(k, v) { const was = any(); st[k] = !!v; if (any() !== was) onChange(any()); },
  };
}
// 起動前（?pgaudio=0 の初めの状態）は bridge がまだ無いので、値を書くのは bridge ができてから
const pauseAgg = aggregator((v) => { if (globalThis.bridge) globalThis.bridge.platform.isPaused = v; emit(EVENT_NAME.PAUSE_STATE_CHANGED, v); });
const audioAgg = aggregator((v) => { if (globalThis.bridge) globalThis.bridge.platform.isAudioEnabled = !v; emit(EVENT_NAME.AUDIO_STATE_CHANGED, !v); });
if (q.get('pgaudio') === '0') audioAgg.setState('platform', true);
const setVisibility = (hidden) => { pauseAgg.setState('visibility', hidden); audioAgg.setState('visibility', hidden); };
addEventListener('blur', () => setVisibility(true));
addEventListener('focus', () => setVisibility(false));
document.addEventListener('visibilitychange', () => setVisibility(document.visibilityState === 'hidden'));
// 検証用: 場の指示（理由 platform）として一時停止・音を変える。ほかの名前はそのまま知らせる
globalThis.__pgEmit = (name, v) => {
  if (name === EVENT_NAME.PAUSE_STATE_CHANGED) pauseAgg.setState('platform', !!v);
  else if (name === EVENT_NAME.AUDIO_STATE_CHANGED) audioAgg.setState('platform', !v);
  else emit(name, v);
};

const ad = {
  interstitialState: 'closed',
  isInterstitialSupported: true,
  isRewardedSupported: false,
  minimumDelayBetweenInterstitial: 60,
  on,
  off(name, cb) { handlers[name] = (handlers[name] || []).filter((f) => f !== cb); },
  // 本物と同じく、呼んだすぐあとは loading、少し遅れて開き（一時停止・音を止める知らせ）、しばらくして閉じる
  showInterstitial(placement, closeMs = 2000) {   // closeMs: 検証用の広告の長さ
    log.push({ type: 'interstitial', placement, at: Math.round(performance.now()) });
    if (ad.interstitialState !== 'closed' && ad.interstitialState !== 'failed') return;
    ad.interstitialState = 'loading';
    emit(EVENT_NAME.INTERSTITIAL_STATE_CHANGED, 'loading');
    if (q.get('pgadfail') === '1') {
      setTimeout(() => { ad.interstitialState = 'failed'; log.push({ type: 'ad_failed' }); emit(EVENT_NAME.INTERSTITIAL_STATE_CHANGED, 'failed'); }, 300);
      return;
    }
    // 本物の順: 広告の状態の知らせが先、一時停止・音の理由の書き換えがあと
    setTimeout(() => {
      ad.interstitialState = 'opened';
      emit(EVENT_NAME.INTERSTITIAL_STATE_CHANGED, 'opened');
      pauseAgg.setState('interstitial', true); audioAgg.setState('interstitial', true);
    }, 400);
    setTimeout(() => {
      ad.interstitialState = 'closed';
      log.push({ type: 'ad_closed', at: Math.round(performance.now()) });
      emit(EVENT_NAME.INTERSTITIAL_STATE_CHANGED, 'closed');
      pauseAgg.setState('interstitial', false); audioAgg.setState('interstitial', false);
    }, closeMs);
  },
};

globalThis.bridge = {
  EVENT_NAME,
  async initialize() { log.push({ type: 'init' }); },
  platform: {
    id: 'mock',
    language: q.get('pglang') || 'en',
    isAudioEnabled: q.get('pgaudio') !== '0',
    isPaused: false,
    isExternalLinksAllowed: q.get('pglinks') === '1',
    _platformBridge: { _pauseStateAggregator: pauseAgg, _audioStateAggregator: audioAgg },
    sendMessage(message, data) {
      log.push(message === 'game_ready' ? { type: 'game_ready', at: Math.round(performance.now()) } : { type: 'message', message, data });
      return Promise.resolve();
    },
    on,
  },
  storage: {
    get(keys) {
      log.push({ type: 'get', keys });
      const read = () => keys.map((k) => {
        const v = localStorage.getItem(PREFIX + k);
        if (v === null) return null;
        try { return JSON.parse(v); } catch { return v; }
      });
      const slow = +(q.get('pgslow') || 0);
      return slow ? new Promise((res) => setTimeout(() => res(read()), slow)) : Promise.resolve(read());
    },
    set(keys, values) {
      log.push({ type: 'set', keys });
      keys.forEach((k, i) => localStorage.setItem(PREFIX + k, values[i]));
      return Promise.resolve();
    },
    delete(keys) {
      log.push({ type: 'delete', keys });
      for (const k of keys) localStorage.removeItem(PREFIX + k);
      return Promise.resolve();
    },
  },
  advertisement: ad,
  analytics: { send(name, data) { log.push({ type: 'ev', name, data }); } },
};
