// 絵の使い回し: 粒やパネルのように毎コマ何十個も描く絵を、同じ色・同じ大きさなら 1 度だけ描いて置き場に取っておく。
// 塗り（グラデーション・影のぼかし・しるし・顔）を毎コマやり直さないので、遅いスマホで軽くなる。見た目は変えない
export function createSprites({ make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, limit = 400 } = {}) {
  const map = new Map();
  return {
    // (x, y) に w×h（論理の画素）で置く。k は画面の細かさ（1 論理画素あたりの画素）。無ければ paint(c) で作る（c は左上が 0,0 の論理の画素）
    put(ctx, key, x, y, w, h, k, paint) {
      const pw = Math.ceil(w * k), ph = Math.ceil(h * k);
      if (!(pw > 0 && ph > 0)) return;
      const id = `${key}|${pw}x${ph}`;
      let cv = map.get(id);
      if (!cv) {
        if (map.size >= limit) map.clear();   // 盤の大きさが動いている間にたまった分を捨てる
        cv = make(pw, ph);
        const c = cv.getContext('2d');
        c.setTransform(pw / w, 0, 0, ph / h, 0, 0);
        paint(c);
        map.set(id, cv);
      }
      ctx.drawImage(cv, x, y, w, h);
    },
    get size() { return map.size; },
    clear() { map.clear(); },
  };
}
