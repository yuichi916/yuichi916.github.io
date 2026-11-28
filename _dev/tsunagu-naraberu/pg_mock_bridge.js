// Playgama Bridge の代役（試験用。一筆花火 2 の _dev/qa/mock_bridge.js から）。広告は loading → opened → closed、その間は消音・一時停止の知らせを出す。保存は裏の箱に残す
window.__cnt = window.__cnt || { set: [], setKeys: [], get: 0, inter: [], interShown: 0, interState: [], rew: [], msg: [], ev: [], osc: 0, ls: [], initAt: 0, initDone: 0 };
(() => {
  const c = window.__cnt, t = () => Math.round(performance.now()), O = window.__mock || {};
  try { const o = BaseAudioContext.prototype.createOscillator; BaseAudioContext.prototype.createOscillator = function () { c.osc++; return o.call(this); }; } catch {}
  const LS = window.localStorage, raw = Storage.prototype.setItem, rawG = Storage.prototype.getItem;
  Storage.prototype.setItem = function (k, v) { if (!String(k).startsWith('__mock_')) c.ls.push(k); return raw.call(this, k, v); };
  const E = { AUDIO_STATE_CHANGED: 'a', PAUSE_STATE_CHANGED: 'p', INTERSTITIAL_STATE_CHANGED: 'i', REWARDED_STATE_CHANGED: 'r', VISIBILITY_STATE_CHANGED: 'v' };
  const mod = () => { const H = {}; return { on: (e, f) => { (H[e] ||= []).push(f); }, off: (e, f) => { H[e] = (H[e] || []).filter((x) => x !== f); }, _emit: (e, v) => (H[e] || []).slice().forEach((f) => f(v)) }; };
  const plat = mod(), ad = mod(); let ready = false;
  Object.assign(plat, { id: 'mock', language: O.lang || (navigator.language || 'en').slice(0, 2), isAudioEnabled: !O.mute, isPaused: false, isExternalLinksAllowed: false, sendMessage: (m) => { if (!ready) throw new Error('init'); c.msg.push([t(), m]); return Promise.resolve(); } });
  const hold = (on) => { plat.isAudioEnabled = !on && !O.mute; plat.isPaused = on; plat._emit(E.AUDIO_STATE_CHANGED, plat.isAudioEnabled); plat._emit(E.PAUSE_STATE_CHANGED, on); };
  let last = -1e9; const t0 = performance.now();
  const show = () => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;background:#222;color:#fff;z-index:99999;display:flex;align-items:center;justify-content:center;font:40px sans-serif'; d.textContent = 'AD'; document.body.appendChild(d); return d; };
  Object.assign(ad, { isInterstitialSupported: true, isRewardedSupported: !O.noRew, interstitialState: null, rewardedState: null,
    showInterstitial() {
      c.inter.push(t()); const st = (s) => { ad.interstitialState = s; c.interState.push([t(), s]); ad._emit(E.INTERSTITIAL_STATE_CHANGED, s); };
      const now = performance.now(); if (now - t0 < (O.first ?? 30000) || now - last < (O.gap ?? 60000)) { st('failed'); return Promise.resolve(); }
      last = now; st('loading');
      setTimeout(() => { c.interShown++; const d = show(); st('opened'); hold(true); setTimeout(() => { d.remove(); last = performance.now(); st('closed'); hold(false); }, O.adMs || 2500); }, 500);
      return Promise.resolve();
    },
    showRewarded() {
      c.rew.push(t()); const st = (s) => { ad.rewardedState = s; ad._emit(E.REWARDED_STATE_CHANGED, s); }; st('loading');
      setTimeout(() => { const d = show(); st('opened'); hold(true); setTimeout(() => { d.remove(); if (O.rewFail) st('failed'); else { if (!O.rewCancel) st('rewarded'); st('closed'); } hold(false); }, O.adMs || 2500); }, 400);
      return Promise.resolve();
    } });
  const P = {
    EVENT_NAME: E, isInitialized: false, version: 'mock', platform: plat, advertisement: ad,
    initialize() { c.initAt = t(); return new Promise((ok) => setTimeout(() => { ready = P.isInitialized = true; c.initDone = t(); ok(); }, O.initMs ?? 150)); },
    storage: {
      get: (ks) => { c.get++; return Promise.resolve(ks.map((k) => { const v = rawG.call(LS, '__mock_' + k); try { return v == null ? null : JSON.parse(v); } catch { return v; } })); },
      set: (ks, vs) => { c.set.push(t()); c.setKeys.push(ks.length); ks.forEach((k, i) => raw.call(LS, '__mock_' + k, typeof vs[i] === 'string' ? vs[i] : JSON.stringify(vs[i]))); return Promise.resolve(); },
    },
    device: { type: O.device || 'desktop' },   // 端末の種類（ツナラベ！の確かめで足した。要件 1.5.4）
    analytics: { send: (n) => c.ev.push([t(), n]) }, player: { id: 'x', isAuthorizationSupported: false, isAuthorized: false, authorize: () => Promise.reject() },
    leaderboards: { type: O.lb || 'not_available', setScore: () => Promise.resolve(), getEntries: () => Promise.resolve([]) },
  };
  window.bridge = P;
})();
