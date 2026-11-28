// 主人公を選ぶ画面の見本（2026-11-28 依頼主「絵だけでなく、実際のプレイ動画のようなデモを流して、遊び方を想起させて」）
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPickSim, CLIPS } from '../../assets/tsunagu-naraberu/pickdemo.js';

// 場面を 1 周流し、場面ごとの最大連鎖・押した回数・手が盤の中にいたかを数える
function lap(kind) {
  const sim = createPickSim(kind), n = CLIPS[kind].length;
  const chains = Array(n).fill(0), presses = Array(n).fill(0);
  let laps = 0, prev = sim.index, outside = 0, frames = 0;
  for (let f = 0; f < 60 * 120 && laps < 1; f++) {
    const i = sim.index;
    for (const e of sim.step()) if (e.type === 'pop') chains[i] = Math.max(chains[i], e.chain || 1);
    if (sim.hand.ring > 0.9) presses[i]++;   // 押した刻み（輪はその刻みのうちに 1 から少し小さくなる）
    if (sim.hand.x < 0 || sim.hand.x > 6 || sim.hand.y < -1 || sim.hand.y > 13) outside++;
    frames++;
    if (sim.index !== prev) { if (sim.index === 0) laps++; prev = sim.index; }
  }
  return { chains, presses, laps, outside, frames };
}

for (const kind of ['tsunagu', 'naraberu']) {
  test(`見本（${kind}）: CPU が遊ぶ場面を順に流し、どの場面も決めた数の連鎖が起きて、初めに戻る`, () => {
    const r = lap(kind);
    assert.equal(r.laps, 1, '1 周して初めに戻る');
    CLIPS[kind].forEach((c, i) => assert.ok(r.chains[i] >= c.chain, `場面 ${i}（種 ${c.seed}）: ${r.chains[i]} 連鎖（${c.chain} 連鎖のはず）`));
    r.presses.forEach((p, i) => assert.ok(p >= 3, `場面 ${i}: 手が押した回数 ${p}`));
    assert.equal(r.outside, 0, '手は盤の中を指す');
    assert.ok(r.frames < 60 * 40, `1 周 ${Math.round(r.frames / 60)} 秒`);
  });
}

test('見本: 連鎖すると「N れんさ！」が出て、少しで消える', () => {
  const sim = createPickSim('tsunagu');
  let seen = 0;
  for (let f = 0; f < 60 * 12; f++) { sim.step(); seen = Math.max(seen, sim.pops.length); if (sim.pops.some(q => q.age > 52)) assert.fail('消えない'); }
  assert.ok(seen >= 1);
});
