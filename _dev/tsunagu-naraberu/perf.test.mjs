// 動きの重さの記録（perf.js）: Playgama の手引きの performance_sample。遊んでいる間だけ集め、約 30 秒ごとに 1 つ送る
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPerf } from '../../assets/tsunagu-naraberu/perf.js';

const NEED = ['target_fps', 'window_ms', 'active_ms', 'frame_count', 'fps_avg', 'fps_p10', 'frame_time_p50_ms', 'frame_time_p95_ms', 'frame_time_p99_ms', 'frame_time_max_ms',
  'frames_over_50ms', 'frames_over_100ms', 'frames_over_250ms', 'frames_over_500ms', 'frames_over_1000ms'];
function run(list, opts = {}) { // list: [[コマの間隔 ms, 遊んでいるか, 個数]...]
  const sent = [], p = createPerf({ send: d => sent.push(d), ...opts });
  let t = 1000; p.frame(t, false);
  for (const [dt, active, n] of list) for (let i = 0; i < n; i++) { t += dt; p.frame(t, active); }
  return { sent, p };
}

test('60fps で 30 秒遊ぶと 1 つ送る。項目は手引きのとおり', () => {
  const { sent } = run([[1000 / 60, true, 1801]]);
  assert.equal(sent.length, 1);
  for (const k of NEED) assert.equal(typeof sent[0][k], 'number', k);
  assert.equal(sent[0].target_fps, 60);
  assert.ok(Math.abs(sent[0].fps_avg - 60) < 1); assert.ok(Math.abs(sent[0].frame_time_p50_ms - 16.7) < 0.3);
  assert.equal(sent[0].frames_over_50ms, 0);
});

test('遊んでいない間（メニュー・一時停止・隠した間）は集めない。戻ったあとの大きな間は数えない', () => {
  const { sent } = run([[1000 / 60, true, 600], [1000 / 60, false, 3000], [40000, true, 1], [1000 / 60, true, 1201]]);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].frames_over_1000ms, 0);
  assert.ok(sent[0].active_ms < 31000 && sent[0].active_ms > 29000, String(sent[0].active_ms));
  assert.ok(sent[0].window_ms > 60000, '実際の時間は遊んでいない間も含む');
});

test('重いコマを数える: 30fps と、ときどき 120ms・300ms', () => {
  const list = [];
  for (let k = 0; k < 9; k++) list.push([1000 / 30, true, 97], [120, true, 1], [300, true, 1]);
  const { sent } = run(list);
  assert.equal(sent.length, 1);
  const s = sent[0];
  assert.ok(s.fps_avg < 30 && s.fps_avg > 24, String(s.fps_avg)); assert.equal(s.fps_p10, 30);   /* 遅い方から 1 割のコマの速さ（たまの引っかかりは 1 割に届かない） */
  assert.ok(s.frames_over_100ms >= 14 && s.frames_over_250ms >= 7 && s.frames_over_500ms === 0);
  assert.equal(s.frame_time_max_ms, 300);
});

test('次の 30 秒は数え直す', () => {
  const { sent } = run([[1000 / 60, true, 1801], [1000 / 20, true, 601]]);
  assert.equal(sent.length, 2);
  assert.ok(Math.abs(sent[1].fps_avg - 20) < 1.5); assert.ok(sent[0].fps_avg > 59);
});

test('眠りからの復帰などの大きすぎる間（5 秒超）は数えない', () => {
  const { sent } = run([[1000 / 60, true, 900], [3600000, true, 1], [1000 / 60, true, 910]]);
  assert.equal(sent.length, 1);
  assert.ok(sent[0].frame_time_max_ms < 100, String(sent[0].frame_time_max_ms)); assert.ok(sent[0].fps_avg > 59);
});
