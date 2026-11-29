// 日本語と英語の文
(function (root) {
  'use strict';
  var K = root.K;
  K.lang = 'ja';
  K.T = function (ja, en) { return K.lang === 'en' ? en : ja; };
  K.X = {
    loading: ['読み込み中', 'Loading'],
    tapBegin: ['押して、はじめる', 'Tap to begin'],
    start: ['はじめる', 'Start'],
    cont: ['つづきから', 'Continue'],
    stages: ['画帖', 'Album'],
    settings: ['設定', 'Settings'],
    resume: ['つづける', 'Resume'],
    retry: ['やり直す', 'Try again'],
    retryFlag: ['しおりから', 'From the bookmark'],
    fromStart: ['はじめから', 'From the start'],
    again: ['もう一度', 'Again'],
    next: ['つぎへ', 'Next'],
    back: ['もどる', 'Back'],
    pause: ['一時停止', 'Paused'],
    cleared: ['あなたの線', 'Your line'],
    light: ['光', 'Light'],
    hit: ['当たった', 'Hits'],
    music: ['音楽', 'Music'],
    sound: ['音と歌', 'Sound & song'],
    language: ['言語', 'Language'],
    reset: ['記録を消す', 'Erase progress'],
    resetAsk: ['ほんとうに消す', 'Really erase'],
    chapter: ['十二夜', 'Twelve Nights'],
    ctrl: ['上下：マウス ／ 画面を上下になぞる ／ ↑↓キー', 'Up/Down: mouse / drag / arrow keys'],
    key: ['P：一時停止　R：やり直す', 'P: pause   R: retry'],
    soon: ['第2章は準備中', 'Chapter 2 is in the making'],
    endLine: ['旅人は、まだ一度も、あなたを見たことがない。', 'The traveler has never once seen you.'],
    michi: ['ミチ', 'Michi'],
    logo: ['軌跡', 'Kiseki'],
    sub: ['動いた跡が、だれかの道になる。', 'Where you move, someone walks.'],
    subAfter: ['あなたの最初の跡が、ここに残っている。', 'Your first line is still here.'],
    check: ['しおりを立てた', 'Bookmark placed'],
    easier: ['消しゴムの手が、少しゆるんだ', 'The eraser eases off a little'],
    easierL: ['灯が、少し長くもつ', 'The light lasts a little longer'],
    comes: ['来る！', 'Here it comes!'],
    lowL: ['灯が弱い。光を拾って', 'The lamp is low. Gather light.'],
    relit: ['灯がともった', 'The lamp is lit again'],
    rot: ['横向きにすると大きく遊べます', 'Rotate your device for a bigger view'],
    // 一回だけの、ミチの書き込み（一時停止・ほかのタブ・音を消す）
    once: { pause: ['とまった？', 'Did you stop?'], tab: ['どこ いってたの', 'Where did you go?'], mute: ['なんで、しずかに するの', 'Why did you make it quiet?'] },
    scarfOn: ['あったかい', 'It\'s warm.'],
    fail: {
      oblivion: ['紙のはしから、落ちてしまった。', 'The traveler slipped off the edge of the paper.', '点を下げると下り坂になり、旅人は速くなる。', 'Move down: a downhill makes the traveler faster.'],
      wall: ['旅人は、壁の前で立ち止まった。', 'The traveler stopped at a wall.', '赤い囲みにぶつかった跡と、赤い輪は、壁になる。', 'Bumping into red marks or taking red rings raises a wall.'],
      void: ['旅人が「いま」に追いついた。先は、まだ白い紙。', 'The traveler caught up with now. Beyond it, only blank paper.', '点を上げると上り坂になり、旅人はゆっくりになる。', 'Move up: an uphill slows the traveler down.'],
      erased: ['道ごと、消されてしまった。', 'Erased, along with the road.', '上りすぎないで。下り坂で先へ逃がす。', 'Don\'t climb too long. Run downhill.'],
      steep: ['坂が急すぎて、旅人は のぼれなかった。', 'The slope was too steep to climb.', '点は、ゆっくり上げる。急に上げると、がけになる。', 'Raise the dot slowly. A sudden rise makes a cliff.'],
      fall: ['旅人は、道の切れ目に落ちた。', 'The traveler fell through a break in the road.', '切れ目の先は、低くして受け止める。', 'Land them low on the other side.'],
      dark: ['ミチが、ねむってしまった。', 'Michi fell asleep.', '金色の光に点を通すと、旅人が拾って、目がさめる。', 'Guide the dot through golden lights. She picks them up and stays awake.']
    }
  };
  K.t = function (k) { var a = K.X[k]; return a ? a[K.lang === 'en' ? 1 : 0] : k; };
  K.X.fail.breath = ['ミチの 息が、きれた。', 'Michi ran out of breath.', 'シャボン玉に点を通すと、息が ととのう。', 'Guide the dot through soap bubbles: she catches her breath.'];
  K.X.fail.misses = ['つづけて、しくじった。', 'Too many misses in a row.', '金色の ハートが 来たら ドクン（少し 早くても よい）。線に 波を きざむと、旅人が ふんで 跳ぶ。', 'Thump when a gold heart comes (a little early is fine): she jumps off the wave.'];
  K.X.fail.blockW = ['壁の前で、つかまった。', 'Caught at the wall.', '金色の ハートが 来たら ドクン（少し 早くても よい）。波を ふむと 跳べる。', 'Thump when a gold heart comes (a little early is fine): step on the wave to jump.'];
  K.failText = function (r) { var st = K.state && K.state.stage; if (st && st.ch === 2 && r === 'dark') r = 'breath'; if (st && st.ch === 2 && r === 'wall') r = 'blockW'; var a = K.X.fail[r] || K.X.fail.oblivion, e = K.lang === 'en' ? 1 : 0; return { title: a[e], sub: a[e + 2] }; };
})(typeof window !== 'undefined' ? window : globalThis);
