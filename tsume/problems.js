/* ページで動かす見本の問題（このページのために作ったもの）。shape は字の形の升（sq = 段*9 + (9-筋)） */
(function () {
  function cells(list) { return list.map(function (fr) { return (fr[1] - 1) * 9 + (9 - fr[0]); }); }
  var HEART_R = cells([[1, 2], [1, 3], [2, 1], [2, 4], [3, 2], [3, 5], [4, 1], [4, 4], [5, 2], [5, 3]]);
  window.TSUME_PROBLEMS = [
    {
      // 確かめ: 自作の読み（厳しい基準・飾り駒0）、shtsume 7手（変同・余詰の印なし）、
      // 脊尾詰 7手（余詰なし）、KomoringHeights（別の王手20通りすべて不詰・変長なし）、詰将棋同一検索「同一作なし」（2026-12-06）
      id: 'heart', title: 'ハートの曲詰', len: 7,
      sfen: '5s1l1/4r1k1L/4G3P/5G1G1/6p2/9/9/9/9 b L 1',
      pv: 'L*3d 3b2b 4d3c 2b3a 3c4b 3a2b 3d3c+'.split(' '),
      shape: HEART_R
    },
    {
      // 確かめ: 自作の読み（厳しい基準・飾り駒0）、shtsume 3手、脊尾詰 3手（余詰なし）、
      // KomoringHeights（別の王手14通りすべて不詰）、詰将棋同一検索「同一作なし」（2026-12-06）
      id: 'first', title: 'やさしい一問', len: 3,
      sfen: '5gk2/9/6N+S1/9/9/9/9/9/9 b 2G 1',
      pv: 'G*3b 4a3b G*4a'.split(' ')
    }
  ];
})();
