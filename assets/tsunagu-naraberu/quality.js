// 画面の細かさ（1 論理画素あたりの画素）: 2 倍を上限に、遊んでいて重い間は 1 段ずつ下げる（見た目が行ったり来たりしないよう、上げ直さない）。
// いちばん下まで下げても軽くならない機種（30fps で固定など）は、元に戻してもう触らない。
// 遊び始めの重さ（絵の用意・相手の盤が入ってくる動き）や一度だけの重さでは下げない: 始めの 1.5 秒は見ず、2 秒の平均が 2 回続けて重いときだけ下げる
const STEPS = [2, 1.5, 1.2];
const WINDOW_MS = 2000, SLOW_MS = 22, SLOW_RUNS = 2, WARM_MS = 1500, SETTLE_MS = 300, GAP_MS = 1000, BETTER = 0.92;

export function createQuality({ steps = STEPS } = {}) {
  let i = 0, dev = Infinity, sum = 0, n = 0, runs = 0, settle = 0, first = 0, locked = false, was = false;
  const at = k => Math.min(dev, steps[k]);
  // いまより見た目が粗くなる次の段（無ければ -1）
  const next = () => { for (let k = i + 1; k < steps.length; k++) if (at(k) < at(i)) return k; return -1; };
  const restart = ms => { sum = 0; n = 0; runs = 0; settle = ms; };
  return {
    scale(devicePixelRatio) { dev = devicePixelRatio || 1; return at(i); },
    // 毎コマ呼ぶ（dt: ミリ秒、on: いま遊んでいるか）。止めていた・隠れていたあとの長いコマは数えない
    frame(dt, on) {
      if (on && !was) restart(WARM_MS);
      was = on;
      if (locked || !on || dt <= 0 || dt > GAP_MS) return;
      if (settle > 0) { settle -= dt; return; }
      sum += dt; n++;
      if (sum < WINDOW_MS) return;
      const avg = sum / n;
      sum = 0; n = 0;
      if (avg <= SLOW_MS) { runs = 0; return; }
      if (++runs < SLOW_RUNS) return;
      const k = next();
      if (k >= 0) { if (!first) first = avg; i = k; restart(SETTLE_MS); return; }
      locked = true;   // これより下は無い
      if (first && avg > first * BETTER) i = 0;
    },
  };
}
