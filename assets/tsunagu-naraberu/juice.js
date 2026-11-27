// 試合の手ざわり（見た目と音のための状態だけ。勝敗・刻み・攻撃量には触らない）。
// 盤ごとの揺れ（トラウマ値）・段階の背景・見た目の間（止め）・決め技（溜め→爆発→余韻）・決着の段取り。
// 設計 docs/superpowers/specs/2026-11-28-tsunarabe-commercial-feel-design.md 28b。描画・音・顔はここを読むだけ
import { chainTier, tierFx, finisherKey } from './tier.js';

export const KO_SEC = 1.6;          // 決着の段取りの長さ（そのあと結果の画面）
const KO_SLOW = 0.7;                // 遅く見せる間
const DECAY = 1.5;                  // トラウマの減り（1 秒あたり）
const ROT = 0.6 * Math.PI / 180;    // 傾きの最大
const BG_FADE = 0.6;                // 連鎖が終わってから背景が戻るまで

// なめらかなゆらぎ（毎コマのでたらめでなく、ゆっくりつながる揺れ）
const wave = (t, a, b, c) => (Math.sin(t * a) + Math.sin(t * b + 1.3) * 0.6 + Math.sin(t * c + 2.1) * 0.3) / 1.9;

export function createJuice({ mobile = false } = {}) {
  const maxPx = mobile ? 6 : 10;
  const B = [0, 1].map(() => ({ trauma: 0, dir: [0, 1], tier: 0, endAt: null, endSat: 0, stopAt: -9, stopUntil: -9, fin: null }));
  let calm = false, last = null, ko = null;

  function add(p, amt, dir) {
    const b = B[p];
    if (!b) return;
    b.trauma = Math.min(1, b.trauma + amt);
    if (dir) b.dir = dir;
  }

  function onEvents(events, match, now) {
    for (const e of events) {
      const b = B[e.p];
      if (!b) continue;
      const kind = match && match.players[e.p] ? match.players[e.p].kind : 'tsunagu';
      if (e.type === 'pop') {
        const t = chainTier(kind, e.chain), f = tierFx(t);
        add(e.p, f.trauma, kind === 'tsunagu' ? [0, 1] : [1, 0.5]);   // つなぐ派は下へ、ならべる派は横へ蹴る
        if (b.endAt !== null) { b.endAt = null; b.tier = 0; }
        b.tier = Math.max(b.tier, t);
        if (f.stopMs > 0) { b.stopAt = now; b.stopUntil = now + f.stopMs / 1000; }
      } else if (e.type === 'garbage') {
        const n = e.n || (e.w * e.h) || 0;
        add(e.p, n >= 12 ? 0.35 : n >= 6 ? 0.2 : 0.1, [0, 1]);
      } else if (e.type === 'attack' && (e.offset ?? 0) > 0.05) {
        add(e.p, 0.08, [1, 0]);   // 相殺: 横に小さく
      } else if (e.type === 'attack' && (e.sent ?? 0) > 0.2) {
        add(e.p, 0.05, [0, 1]);   // 送った: 小さく蹴る
      } else if (e.type === 'chainEnd') {
        b.endAt = now; b.endSat = b.tier ? tierFx(b.tier).bgSat : 0;
        if (e.chain >= 2) {
          const t = chainTier(kind, e.chain);
          b.fin = { t0: now, tier: t, chain: e.chain, sent: e.sent || 0, key: finisherKey(kind, e.chain),
            charge: 0.12 + 0.02 * (t - 2), burst: 0.15, after: 0.3 + 0.05 * (t - 2), fired: false };
        }
      }
    }
  }

  // 毎コマ: トラウマを減らし、決め技の爆発の合図を 1 回だけ返す（声・音・顔はこの合図で動く）
  function update(now) {
    const dt = last === null ? 0 : Math.max(0, Math.min(0.1, now - last));
    last = now;
    const cues = [];
    B.forEach((b, p) => {
      b.trauma = Math.max(0, b.trauma - DECAY * dt);
      if (b.endAt !== null && now - b.endAt >= BG_FADE) { b.endAt = null; b.tier = 0; }
      const f = b.fin;
      if (f) {
        const u = now - f.t0;
        if (!f.fired && u >= f.charge) { f.fired = true; add(p, 0.3 + 0.1 * f.tier); cues.push({ type: 'finisher', p, key: f.key, tier: f.tier, chain: f.chain, sent: f.sent }); }
        if (u >= f.charge + f.burst + f.after) b.fin = null;
      }
    });
    return cues;
  }

  function shake(p, now) {
    const b = B[p];
    if (!b || calm || b.trauma <= 0) return { x: 0, y: 0, rot: 0 };
    const amp = b.trauma * b.trauma * maxPx, t = now * 20 + p * 7.7;
    const wx = 0.35 + 0.65 * Math.abs(b.dir[0]), wy = 0.35 + 0.65 * Math.abs(b.dir[1]);
    return { x: amp * wave(t, 1.0, 2.3, 4.1) * wx, y: amp * wave(t + 31, 1.1, 2.7, 3.7) * wy, rot: b.trauma * b.trauma * ROT * wave(t + 57, 0.9, 1.9, 3.3) };
  }

  // 盤の背景（マスの後ろ）: sat=派の色へ寄せる量、pulse=0.5 秒周期の脈（段階 5〜）、sweep=斜めの光（段階 6）
  function bg(p, now) {
    const b = B[p];
    if (!b || !b.tier) return { sat: 0, pulse: 0, sweep: 0, tier: 0 };
    let sat = tierFx(b.tier).bgSat;
    if (b.endAt !== null) sat = b.endSat * Math.max(0, 1 - (now - b.endAt) / BG_FADE);
    const pulse = b.tier >= 5 && !calm ? 0.5 + 0.5 * Math.sin(now * Math.PI * 4) : 0;
    const sweep = b.tier >= 6 && !calm ? (now * 0.8) % 1 : 0;
    return { sat: sat > 1e-6 ? sat : 0, pulse, sweep, tier: b.tier };
  }

  // 見た目の止め: 残りの割合（1→0）。0 なら止めていない
  function stop(p, now) {
    const b = B[p];
    if (!b || now >= b.stopUntil || now < b.stopAt) return 0;
    return (b.stopUntil - now) / (b.stopUntil - b.stopAt);
  }

  // 決め技の段: charge（溜め）・burst（爆発）・after（余韻）と、その段の中の進み k（0〜1）
  function fin(p, now) {
    const f = B[p] && B[p].fin;
    if (!f) return null;
    const u = now - f.t0;
    if (u < f.charge) return { phase: 'charge', k: u / f.charge, tier: f.tier, chain: f.chain };
    if (u < f.charge + f.burst) return { phase: 'burst', k: (u - f.charge) / f.burst, tier: f.tier, chain: f.chain };
    if (u < f.charge + f.burst + f.after) return { phase: 'after', k: (u - f.charge - f.burst) / f.after, tier: f.tier, chain: f.chain };
    return null;
  }

  // 決着: slow（遅く見せる・赤・こもる）→ collapse（負けた盤が崩れる・勝者が寄る）→ done（結果の画面へ）
  function startKo(result, now) { ko = { t0: now, winner: result.winner, loser: result.winner === -1 ? -1 : 1 - result.winner, skipped: false }; }
  function skipKo() { if (ko) ko.skipped = true; }
  function koState(now) {
    if (!ko) return { phase: 'done', k: 1, winner: -1, loser: -1 };
    const u = now - ko.t0;
    const base = { winner: ko.winner, loser: ko.loser };
    if (ko.skipped || u >= KO_SEC) return { phase: 'done', k: 1, ...base };
    if (u < KO_SLOW) return { phase: 'slow', k: u / KO_SLOW, ...base };
    return { phase: 'collapse', k: (u - KO_SLOW) / (KO_SEC - KO_SLOW), ...base, u: u - KO_SLOW };
  }
  function clear() { B.forEach(b => Object.assign(b, { trauma: 0, tier: 0, endAt: null, stopAt: -9, stopUntil: -9, fin: null })); ko = null; last = null; }

  return { onEvents, update, shake, bg, stop, fin, startKo, skipKo, ko: koState, get koActive() { return !!ko; }, clear, setCalm(v) { calm = !!v; } };
}
