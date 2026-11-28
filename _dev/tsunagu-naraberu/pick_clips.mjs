// 主人公を選ぶ画面の見本に流す「遊んでいる場面」を探す（2026-11-28 依頼主「絵だけでなく、実際のプレイ動画のようなデモを流して遊び方を想起させて」）。
// 練習の盤を CPU に遊ばせ、連鎖（3 連鎖以上）が起きる場面を、連鎖の LEAD 刻み前から終わりまで切り出す。
// 使い方: node _dev/tsunagu-naraberu/pick_clips.mjs [種の数]  → assets の pickdemo.js の CLIPS に貼る候補を出す
import { CFG } from '../../assets/tsunagu-naraberu/config.js';
import { createPractice } from '../../assets/tsunagu-naraberu/practice.js';
import { createTsunaguAI } from '../../assets/tsunagu-naraberu/ai-tsunagu.js';
import { createNaraberuAI } from '../../assets/tsunagu-naraberu/ai-naraberu.js';
import { PICK_LEVEL, PICK_CFG, CLIP_LEAD, CLIP_TAIL } from '../../assets/tsunagu-naraberu/pickdemo.js';

const N = +(process.argv[2] || 60);
const MAX_F = 60 * 45;
const want = { tsunagu: 3, naraberu: 3 };

for (const kind of ['tsunagu', 'naraberu']) {
  const found = [];
  for (let seed = 1; seed <= N; seed++) {
    const m = createPractice({ cfg: PICK_CFG, kind, seed });
    const ai = kind === 'tsunagu' ? createTsunaguAI(PICK_LEVEL, PICK_CFG, { seed: seed * 3 }) : createNaraberuAI(PICK_LEVEL, PICK_CFG, { seed: seed * 3 });
    let start = -1, best = 0, last = -1, resets = 0;
    for (let f = 1; f <= MAX_F; f++) {
      const b = m.players[0].board;
      const ev = m.step([ai.next(b, 0)]);
      for (const e of ev) {
        if (e.type === 'reset') resets++;
        if (e.type !== 'pop') continue;
        if ((e.chain || 1) === 1) { if (best >= want[kind]) break; start = f; best = 1; }
        best = Math.max(best, e.chain || 1); last = f;
      }
      if (resets) break;
      // 連鎖が終わった（最後の消えから 1 秒なにも消えない）: 大きければ場面として取る
      if (best >= want[kind] && f - last > 60) {
        if (start - CLIP_LEAD > 60) found.push({ seed, from: start - CLIP_LEAD, to: last + CLIP_TAIL, chain: best });
        break;
      }
    }
  }
  found.sort((a, b) => b.chain - a.chain || a.from - b.from);
  console.log(kind, found.length, 'clips');
  console.log(JSON.stringify(found.slice(0, 8)));
}
