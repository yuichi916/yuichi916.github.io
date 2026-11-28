// 主人公を選ぶ画面の見本の盤（2026-11-28 依頼主「つなぐ派とならべる派のパズルがどういうものか、目で見て分かるようにしてから選べるように」）
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPickSim, PICK_STEPS, ROWS_SHOWN } from '../../assets/tsunagu-naraberu/pickdemo.js';

// 1 周ぶん回し、手順ごとの最大連鎖と、消え終わって止まった回数を数える
function lap(kind, maxFrames = 60 * 40) {
  const sim = createPickSim(kind);
  const chains = PICK_STEPS[kind].map(() => 0), froze = PICK_STEPS[kind].map(() => 0);
  let wasFrozen = false, laps = 0, prev = sim.index, firstPieceY = kind === 'tsunagu' ? sim.board.piece.y : null;
  for (let f = 0; f < maxFrames && laps < 1; f++) {
    for (const e of sim.step()) if (e.type === 'pop') chains[sim.index] = Math.max(chains[sim.index], e.chain || 1);
    if (sim.frozen && !wasFrozen) froze[sim.index]++;
    wasFrozen = sim.frozen;
    if (sim.index !== prev) { if (sim.index === 0) laps++; prev = sim.index; }
  }
  return { chains, froze, laps, firstPieceY };
}

test('見本の盤: つなぐ派は 4 つつなげて消す → 6 連鎖、の順に見せて、初めに戻る', () => {
  const r = lap('tsunagu');
  assert.equal(r.laps, 1, '1 周して初めに戻る');
  assert.ok(r.chains[0] >= 1, `つなげて消える（${r.chains[0]}）`);
  assert.ok(r.chains[1] >= 5, `階段の連鎖（${r.chains[1]} 連鎖）`);
  assert.deepEqual(r.froze, [1, 1], 'どちらも消え終わってから次へ');
  assert.ok(r.firstPieceY - 1 >= 12 - ROWS_SHOWN + 1, `組は上のつぶまで見える段から出る（y=${r.firstPieceY}、上のつぶ y=${r.firstPieceY - 1}）`);
});

test('見本の盤: ならべる派は 3 つ並べて消す → 3 連鎖、の順に見せて、初めに戻る', () => {
  const r = lap('naraberu');
  assert.equal(r.laps, 1, '1 周して初めに戻る');
  assert.ok(r.chains[0] >= 1, `並べて消える（${r.chains[0]}）`);
  assert.ok(r.chains[1] >= 3, `階段の連鎖（${r.chains[1]} 連鎖）`);
  assert.deepEqual(r.froze, [1, 1], 'どちらも消え終わってから次へ');
});

test('見本の盤: ならべる派の見本はせり上がらない（積んだ形が崩れない）', () => {
  const sim = createPickSim('naraberu');
  for (let f = 0; f < 60 * 20; f++) sim.step();
  assert.equal(sim.board.riseCount, 0);
});
