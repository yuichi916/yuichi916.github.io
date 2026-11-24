// 動きの重さの記録（Playgama の手引き performance_sample）: 遊んでいる間のコマだけを手元で集め、約 30 秒ごとに 1 つにまとめて送る。
// 読み込み・メニュー・一時停止・隠れている間は入れない（その前後の大きな間も、固まったコマとして数えない）
const WINDOW_MS = 30000;
const OVER = [50, 100, 250, 500, 1000];
const GAP_MS = 5000;   // これより長い間は、眠りからの復帰など（遊んでいる間の重さではない）

export function createPerf({ send, target = 60, windowMs = WINDOW_MS }) {
  let last = 0, active = false, start = 0, sum = 0, list = [];
  const at = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
  const r1 = v => Math.round(v * 10) / 10;

  function flush(now) {
    const s = list.slice().sort((a, b) => a - b);
    const out = {
      target_fps: target, window_ms: Math.round(now - start), active_ms: Math.round(sum), frame_count: list.length,
      fps_avg: r1(list.length * 1000 / sum), fps_p10: r1(1000 / at(s, 0.9)),
      frame_time_p50_ms: r1(at(s, 0.5)), frame_time_p95_ms: r1(at(s, 0.95)), frame_time_p99_ms: r1(at(s, 0.99)), frame_time_max_ms: r1(s[s.length - 1]),
    };
    for (const ms of OVER) out[`frames_over_${ms}ms`] = list.filter(v => v > ms).length;
    list = []; sum = 0; start = now;
    send(out);
  }

  return {
    // 毎コマ呼ぶ（now: ms、on: いま遊んでいるか）。前のコマも遊んでいたときだけ、その間を数える
    frame(now, on) {
      const dt = now - last;
      last = now;
      const counted = on && active;
      active = on;
      if (!counted || dt <= 0 || dt > GAP_MS) return;
      if (!list.length && !sum) start = now - dt;
      list.push(dt); sum += dt;
      if (sum >= windowMs) flush(now);
    },
  };
}
