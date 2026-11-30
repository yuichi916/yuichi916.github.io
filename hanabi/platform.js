// 一筆花火 2 — ゲームサイトとのつなぎ。SDK が無い場所（自分のサイト・テスト）では何もしない
// CrazyGames（window.CrazyGames）と Playgama Bridge（window.bridge。YouTube Playables・MSN などへ配る）に対応
// 広告の間（最初の 1 本・間隔）は、場の Bridge が決める。ゲームの側では時計も回数も数えない
// （2026-11-25: Playgama の必須項目 7「自前の時計や回数を足さない」。前は最初の 10 分と 200 秒の間を自前で足していた）
// 11/23 依頼主「広告の後はやっぱり音が出ない」: Playgama の bridge は、枠の外が押されて焦点が外れただけ（window の blur）でも「見えていない」とみなし、
// 止める・音を消すを出す。広告を閉じる操作はまさに枠の外なので、ゲームに触れるまで音が戻らなかった。
// bridge は理由ごとに持っているので、ページが本当に見えていない時だけ「見えていない」に従う（広告・場の消音・評価の窓はそのまま従う）
const REASONS = ['interstitial', 'rewarded', 'platform', 'rate'];
function realState(pg, which) {
  try { const a = pg?.platform?._platformBridge?.[which]; if (!a?.getState) return null;
    return REASONS.some((k) => a.getState(k)) || (a.getState('visibility') && document.visibilityState === 'hidden'); } catch { return null; }
}
export function createPlatform() {
  let sdk = null, pg = null, playing = false;
  const P = {
    ready: false, kind: null, noLocal: false, lang: null, muted: false,
    async init() {
      // Reddit（Devvit Web）: 同じ場所のサーバー（/api/…）に、名前・この投稿の日・保存を聞く。localStorage は版を上げるたびに消えるので、保存はサーバーにも置く
      if (window.HANABI_DEVVIT) {
        try {
          const j = await (await fetch('/api/me', { headers: { Accept: 'application/json' } })).json();
          if (j && j.ok) { P.ready = true; P.kind = 'devvit'; P.user = j.name || null; P.avatar = j.avatar || null; P.streak = j.streak || 0; if (/^\d{8}$/.test(j.day || '')) window.HANABI_DAY = j.day; }
        } catch (e) { console.warn('devvit', e); }
        return;
      }
      // Playgama: 保存は Bridge の storage だけ（localStorage を使わない）。言葉・音・一時停止は場の指示に従う
      const B = window.bridge;
      if (B && B.initialize) {
        try {
          // 枠の頁（index.html）が、ゲームを読み込む前に Bridge を起こしてある。手元など、起こしていない所ではここで起こす
          if (window.HANABI_BRIDGE ? !(await window.HANABI_BRIDGE) : (await B.initialize(), false)) throw new Error('bridge init');
          pg = B; P.ready = true; P.kind = 'playgama'; P.noLocal = true;
          const L = String(B.platform.language || '');
          P.lang = L.startsWith('ja') ? 'ja' : 'en';
          const realMuted = () => { const r = realState(B, '_audioStateAggregator'); return r === null ? B.platform.isAudioEnabled === false : r; };
          const realPaused = () => { const r = realState(B, '_pauseStateAggregator'); return r === null ? !!B.platform.isPaused : r; };
          P.realPaused = realPaused; P.realMuted = realMuted;
          P.muted = realMuted();
          const E = B.EVENT_NAME || {};
          B.platform.on?.(E.AUDIO_STATE_CHANGED, () => { const m = realMuted(); if (m !== P.muted) { P.muted = m; P.onMute && P.onMute(P.muted); } });
          B.platform.on?.(E.PAUSE_STATE_CHANGED, () => { P.onPause && P.onPause(realPaused()); });
          B.advertisement?.on?.(E.INTERSTITIAL_STATE_CHANGED, (st) => { P.onAd && P.onAd(st === 'opened' || st === 'loading'); });
        } catch (e) { console.warn('bridge', e); }
        return;
      }
      const CG = window.CrazyGames;
      if (!CG || !CG.SDK) return;
      try {
        await CG.SDK.init();
        sdk = CG.SDK; P.ready = true; P.kind = 'crazygames';
        // 「音を消す」の設定に従う
        try {
          P.muted = !!sdk.game.settings?.muteAudio;
          sdk.game.addSettingsChangeListener?.((s) => { P.muted = !!s.muteAudio; P.onMute && P.onMute(P.muted); });
        } catch { /* 無い版でも遊べる */ }
      } catch (e) { console.warn('sdk', e); }
    },
    loadingStart() { try { sdk?.game.loadingStart?.(); } catch { /* */ } },
    // 遊べる最初の画面が出たら知らせる（Playgama は game_ready が必須）
    loadingStop() { try { sdk?.game.loadingStop?.(); } catch { /* */ } try { pg?.platform.sendMessage('game_ready'); } catch { /* */ } P.told = true; for (const f of P.q || []) f(); P.q = null; },
    // game_ready より前の知らせは取っておき、game_ready のあとに順に送る
    later(f) { if (P.told || !pg) f(); else (P.q ||= []).push(f); },
    start() { if (playing) return; playing = true; try { sdk?.game.gameplayStart(); } catch { /* */ } },
    stop() { if (!playing) return; playing = false; try { sdk?.game.gameplayStop(); } catch { /* */ } },
    // 夜の進み（Playgama: level_started / level_completed / level_failed / level_paused / level_resumed）。どの夜で離れたかが場の数字に出る
    level(kind, world, night) { P.later(() => { try { pg?.platform.sendMessage('level_' + kind, { world: String(world), level: String(night) })?.catch?.(() => {}); } catch { /* */ } }); },
    // 大事な場面（大一番の勝ち・完走）
    milestone() { try { pg?.platform.sendMessage('player_got_achievement')?.catch?.(() => {}); } catch { /* */ } },
    happy() { try { sdk?.game.happytime(); } catch { /* */ } },
    // 区切り（夜のあと・祭りの終わり）の広告。広告どうしの間隔は場の SDK が決める。
    // 11/21 依頼主「大勝負の後の夜に音や声が出なくなる」（最初の広告は 7 分すぎ＝大勝負のころ）: 広告が本当に出ているか・場が音を許しているかを、知らせを待たずに読み直す
    adBusy() { try { const s = pg?.advertisement?.interstitialState, r = pg?.advertisement?.rewardedState; return s === 'opened' || s === 'loading' || r === 'opened' || r === 'loading'; } catch { return false; } },
    pausedNow() { try { return P.realPaused ? P.realPaused() : !!pg?.platform?.isPaused; } catch { return false; } },
    audioOk() { try { return pg ? (P.realMuted ? !P.realMuted() : pg.platform?.isAudioEnabled !== false) : !P.muted; } catch { return true; } },
    ad() { try { if (pg?.advertisement?.isInterstitialSupported) { P.flush(); pg.advertisement.showInterstitial(); return true; } } catch { /* */ } return false; },
    // 独自のイベント（どこで離れたかを見る）。名前は固定、変わる値は data に。版の名前を必ず付ける
    ev(name, data = {}) { const t = Math.round(performance.now() / 1000); P.later(() => { try { pg?.analytics?.send?.(name, { ...data, t, build: '2026-11-25e' }); } catch { /* 送れなくても遊べる */ } }); },
    // ランキング（Bridge）。Playgama は Bridge SaaS で in_game（自分で表を描く）、YouTube は native（点を送るだけ）
    lbType() { try { return pg?.leaderboards?.type || 'not_available'; } catch { return 'not_available'; } },
    async lbSet(score) { if (P.lbType() === 'not_available') return; try { await pg.leaderboards.setScore('best_score', Math.max(0, Math.floor(score))); } catch { /* 送れなくても遊べる */ } },
    async lbTop() { if (P.lbType() !== 'in_game') return null; try { return await pg.leaderboards.getEntries('best_score'); } catch { return null; } },
    lbPopup() { try { if (P.lbType() === 'native_popup') pg.leaderboards.showNativePopup('best_score')?.catch?.(() => {}); } catch { /* */ } },
    get playerId() { try { return pg?.player?.id || null; } catch { return null; } },
    // ログイン（Playgama のアカウント名でランキングに載る）。ログインしていない人の名前は Playgama が英語で自動につける（例: Ivory Pheasant）
    get loginOk() { try { return !!pg?.player?.isAuthorizationSupported && !pg.player.isAuthorized; } catch { return false; } },
    async login() { try { await pg.player.authorize(); return !!pg.player.isAuthorized; } catch { return false; } },
    // 報酬つき広告: 見終わって報酬が出たら true。失敗・途中で閉じたら false。広告の間は音を消す
    get rewardedOk() { try { return !!pg?.advertisement?.isRewardedSupported; } catch { return false; } },
    rewarded(placement = 'revive') {
      return new Promise((resolve) => {
        if (!P.rewardedOk) { resolve(false); return; }
        const E = pg.EVENT_NAME || {}; let got = false, done = false;
        const fin = (v) => { if (done) return; done = true; try { pg.advertisement.off?.(E.REWARDED_STATE_CHANGED, h); } catch { /* */ } P.onAd && P.onAd(false); resolve(v); };
        const h = (s) => { if (done) return; if (s === 'opened' || s === 'loading') P.onAd && P.onAd(true); if (s === 'rewarded') got = true; if (s === 'closed') fin(got); if (s === 'failed') fin(false); };
        try { pg.advertisement.on(E.REWARDED_STATE_CHANGED, h); pg.advertisement.showRewarded(placement); } catch { fin(false); }
        setTimeout(() => fin(got), 120000);
      });
    },
    read(key) { try { return sdk?.data ? sdk.data.getItem(key) : null; } catch { return null; } },
    async load(key) {
      if (P.kind === 'devvit') { try { const j = await (await fetch('/api/save?key=' + encodeURIComponent(key))).json(); return j && typeof j.data === 'string' ? j.data : null; } catch { return null; } }
      // Bridge は JSON の文字列を読み出し時に自動で物に直して返す（そのまま JSON.parse すると失敗し、続きからが消えていた）
      if (pg) { try { const d = await pg.storage.get([key]); const v = d && d[0]; return v == null ? null : (typeof v === 'string' ? v : JSON.stringify(v)); } catch { return null; } }
      return P.read(key);
    },
    // 保存。Bridge へは、続けて来た分をまとめて 2.5 秒に 1 回（同じ中身なら書かない）。頁が隠れる時・広告の前はすぐ書く
    write(key, v) {
      try { sdk?.data?.setItem(key, v); } catch { /* */ }
      if (!pg && P.kind !== 'devvit') return;
      if (P.last?.[key] === v) { delete (P.pend || {})[key]; return; }
      (P.pend ||= {})[key] = v;
      if (document.visibilityState === 'hidden') return P.flush();
      P.tm ||= setTimeout(P.flush, 2500);
    },
    flush() {
      clearTimeout(P.tm); P.tm = 0;
      const ks = Object.keys(P.pend || {}); if ((!pg && P.kind !== 'devvit') || !ks.length) return;
      const vs = ks.map((k) => P.pend[k]); P.last = { ...P.last, ...P.pend }; P.pend = {};
      if (P.kind === 'devvit') { ks.forEach((k, i) => { fetch('/api/save', { method: 'POST', keepalive: vs[i].length < 60000, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: k, data: vs[i] }) }).catch(() => { P.last = {}; }); }); return; }
      try { pg.storage.set(ks, vs)?.catch?.(() => { P.last = {}; }); } catch { P.last = {}; }
    },
  };
  addEventListener('pagehide', () => P.flush());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') P.flush(); });
  return P;
}
