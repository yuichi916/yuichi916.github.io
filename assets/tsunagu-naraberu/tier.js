// 連鎖の段階（T1〜T6）。見た目と音だけに使う（勝敗・刻み・攻撃量には使わない）。
// 声・音程・間・揺れ・粒子・盤の背景・文字・玉の大きさを、全部ここから決める（どこかで頭打ちにしない）。
// 2026-11-28 依頼主「10 連鎖などの演出もチープ」: 要素ごとに別の上限があり、6〜9 連鎖で全部止まっていた

// 段階の区切り: つなぐ派は 1／2〜3／4〜6／7〜9／10〜12／13〜。ならべる派は連鎖が伸びにくいので 1／2／3／4〜5／6〜7／8〜
const EDGES = { tsunagu: [1, 2, 4, 7, 10, 13], naraberu: [1, 2, 3, 4, 6, 8] };

export function chainTier(kind, chain) {
  const e = EDGES[kind] || EDGES.tsunagu;
  let t = 0;
  for (let k = 0; k < e.length; k++) if (chain >= e[k]) t = k + 1;
  return Math.max(1, t);
}

// 段階ごとの強さ。stopMs: 消える 1 発ごとの見た目の止め／trauma: 揺れに足す量／particles: 1 発の粒子／
// （揺れ＝トラウマ²×最大。連鎖の 1 発の間は約 0.5 秒で揺れが消えるので、1 発ずつで見える量にする）
// textScale: 「N れんさ！」の大きさの倍率（T1 は出さない）／bgSat: 盤の背景を派の色へ寄せる量／color: 数字の塗り
const FX = [
  null,
  { stopMs: 0, trauma: 0.12, particles: 8, textScale: 0, bgSat: 0.06, color: '#ffffff' },
  { stopMs: 33, trauma: 0.25, particles: 12, textScale: 1, bgSat: 0.1, color: '#ffffff' },
  { stopMs: 50, trauma: 0.35, particles: 16, textScale: 1.15, bgSat: 0.2, color: '#ffcf3f' },
  { stopMs: 67, trauma: 0.45, particles: 20, textScale: 1.3, bgSat: 0.4, color: '#ff9a3c' },
  { stopMs: 83, trauma: 0.55, particles: 24, textScale: 1.45, bgSat: 0.5, color: '#ff5a4e' },
  { stopMs: 100, trauma: 0.65, particles: 28, textScale: 1.6, bgSat: 0.6, color: '#ffe27a', gold: true },
];
export function tierFx(tier) {
  return FX[Math.max(1, Math.min(6, tier | 0))];
}

// 連鎖の音の高さ（半音）: ペンタトニックで 1 段ずつ。13 連鎖で 2 オクターブ上、その先も上がり続ける
export const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33, 36, 38, 40, 43, 45];
export function chainSemis(chain) {
  return SCALE[Math.max(0, Math.min(SCALE.length - 1, (chain | 0) - 1))];
}

// 決め技の声（連鎖の終わり）: 段階 2→f1、3→f2、4→f3、5 以上→f4。1 連鎖は無し
export function finisherKey(kind, chain) {
  const t = chainTier(kind, chain);
  return t < 2 ? null : `f${Math.min(4, t - 1)}`;
}
