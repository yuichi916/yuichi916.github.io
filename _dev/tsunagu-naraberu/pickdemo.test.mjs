// 主人公を選ぶ画面の見本（2026-11-28 依頼主「絵だけでなく、実際のプレイ動画のようなデモを流して、遊び方を想起させて」・
// 2026-11-29「アクティブ連鎖は最初イメージがつきづらいので、アクティブ連鎖のデモを大きめに」）
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPickSim, CLIPS, scenesOf } from '../../assets/tsunagu-naraberu/pickdemo.js';

// 場面を 1 周流し、場面ごとの最大連鎖・押した回数・間に手を入れた回数・間の光が出たかを数える
function lap(kind) {
  const sim = createPickSim(kind), n = scenesOf(kind).length;
  const chains = Array(n).fill(0), presses = Array(n).fill(0), gapActs = Array(n).fill(0), lit = Array(n).fill(false);
  let laps = 0, prev = sim.index, outside = 0, frames = 0;
  for (let f = 0; f < 60 * 150 && laps < 1; f++) {
    const i = sim.index;
    for (const e of sim.step()) if (e.type === 'pop') chains[i] = Math.max(chains[i], e.chain || 1);
    if (sim.hand.ring > 0.9) presses[i]++;
    gapActs[i] = Math.max(gapActs[i], sim.gapActs);
    if (sim.gapFrac !== null) lit[i] = true;
    if (sim.hand.x < 0 || sim.hand.x > 6 || sim.hand.y < -1 || sim.hand.y > 13) outside++;
    frames++;
    if (sim.index !== prev) { if (sim.index === 0) laps++; prev = sim.index; }
  }
  return { chains, presses, gapActs, lit, laps, outside, frames };
}

for (const kind of ['tsunagu', 'naraberu']) {
  test(`見本（${kind}）: アクティブ連鎖の見本と CPU の場面を交互に流し、どれも決めたとおりに連鎖して、初めに戻る`, () => {
    const scenes = scenesOf(kind);
    assert.deepEqual(scenes.map(s => s.type), ['gap', 'clip', 'gap', 'clip', 'gap', 'clip']);
    const r = lap(kind);
    assert.equal(r.laps, 1, '1 周して初めに戻る');
    scenes.forEach((s, i) => {
      if (s.type === 'gap') {
        assert.ok(r.chains[i] >= 2, `場面 ${i}（アクティブ連鎖）: ${r.chains[i]} 連鎖`);
        assert.ok(r.gapActs[i] >= 1, `場面 ${i}: 連鎖の続きに差し込める間に手を入れた`);
        assert.ok(r.lit[i], `場面 ${i}: 間の光が出た`);
      } else {
        assert.ok(r.chains[i] >= s.chain, `場面 ${i}（種 ${s.seed}）: ${r.chains[i]} 連鎖（${s.chain} 連鎖のはず）`);
        assert.ok(r.presses[i] >= 3, `場面 ${i}: 手が押した回数 ${r.presses[i]}`);
      }
    });
    assert.equal(r.outside, 0, '手は盤の中を指す');
    assert.ok(r.frames < 60 * 75, `1 周 ${Math.round(r.frames / 60)} 秒`);
  });
}

test('見本: 連鎖すると「N れんさ！」が出て、少しで消える', () => {
  const sim = createPickSim('tsunagu');
  let seen = 0;
  for (let f = 0; f < 60 * 12; f++) { sim.step(); seen = Math.max(seen, sim.pops.length); if (sim.pops.some(q => q.age > 52)) assert.fail('消えない'); }
  assert.ok(seen >= 1);
});

test('見本: CPU の場面は書いた種のとおり（CLIPS を場面の並びに全部使う）', () => {
  for (const kind of ['tsunagu', 'naraberu']) assert.deepEqual(scenesOf(kind).filter(s => s.type === 'clip').map(s => s.seed), CLIPS[kind].map(c => c.seed));
});
