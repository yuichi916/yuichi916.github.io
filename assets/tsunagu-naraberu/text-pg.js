// Playgama で出す文の上書き（ほかのゲームの名前を出さない：Playgama の要件 4.2.3）。
// サイト版はこれを使わない（2026-10-18 の指示で、サイトはほかのゲームの名前と商標の断りを残す）。キーは text-ja.js・text-en.js にあるものだけ
export default {
  ja: {
    'title.lead': '<b class="ls-t">4つつなげる派</b> vs <b class="ls-n">3つ並べる派</b>。ルールのちがう2つの盤で、直接戦う。',
    'like.tsunagu': '',
    'like.naraberu': '',
    'tutpick.tsunagu': '4つつなげて消す（5課題）',
    'tutpick.naraberu': '3つ並べて消す（6課題）',
    'help.tm': '',
    // サイトの作品へのリンク（相対の住所なので Playgama の zip の中には行き先が無い。欄ごと隠している）
    'result.next': '',
  },
  en: {
    'result.next': '',
  },
};
