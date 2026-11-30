/* pCloud の公開フォルダ (P:\Public Folder\hitoritabi\site-media\<サイト内のパス>) に置いた音と動画を、
   見る人のブラウザが直接取りに行くための小さな道具。toeic.html の動画と同じ方式。

   - 署名つきの配信 URL は API を呼んだ人の IP に結びつくので、Worker を通さずブラウザから呼ぶ。
   - <video> / <audio> / new Audio() で鳴らすもの専用。fetch() で読むもの (GLB・decodeAudioData) には使えない
     (pCloud の配信元は他サイトからの fetch に CORS ヘッダーを返さない。2026-11-29 に確認)。
   - 配信 URL は約6時間で切れるので、4時間たったら取り直す。再生中に切れて error になったら1回だけ取り直す。

   使い方
     <video data-pcloud="assets/seikai/op.mp4">       … 読み込み時に src を入れる
     PCLOUD_MEDIA.setSrc(audioEl, 'assets/music-1.mp3', () => 鳴らしてよいか)
     PCLOUD_MEDIA.prefetch(['assets/music-1.mp3', ...]) … 先に URL を取っておく (クリックした瞬間に鳴らすため)

   ファイルを足すとき: P:\Public Folder\hitoritabi\site-media\ に同じパスで置き、上がりきってから
   showpublink で fileid を引いて下の IDS に足す。表に無いパスは今まで通りサイトから読む。 */
(function () {
  'use strict';
  var CODE = 'kZqt6O5Z4gUlPEmDoLyJhwfgiE5ztFhhp9Fk';
  var IDS = {
    /* サイト内のパス: fileid (2026-11-29 に site-media へ移したもの) */
    'assets/koe/bgm/koe-deai.mp3': 96829585357,
    'assets/koe/bgm/koe-ed.mp3': 96829586345,
    'assets/koe/bgm/koe-fuon.mp3': 96829587555,
    'assets/koe/bgm/koe-hibi.mp3': 96829588523,
    'assets/koe/bgm/koe-kansei.mp3': 96829589373,
    'assets/koe/bgm/koe-mizu.mp3': 96829590159,
    'assets/koe/bgm/koe-shigoto.mp3': 96829590857,
    'assets/koe/bgm/koe-shoutai.mp3': 96829591516,
    'assets/koe/bgm/koe-tansaku.mp3': 96829592255,
    'assets/koe/bgm/koe-title.mp3': 96829593240,
    'assets/music-1.mp3': 96829577123,
    'assets/music-2.mp3': 96829578108,
    'assets/music-3.mp3': 96829579518,
    'assets/music-4.mp3': 96829580242,
    'assets/music-5.mp3': 96829581474,
    'assets/music-6.mp3': 96829582775,
    'assets/music-moonlight-caprice.mp3': 96829583787,
    'assets/seikai/op.mp4': 96829594374,
    'assets/sfx-fire.mp3': 96829584672,
    'kototsugi/op.mp4': 96829595838,
    /* ヨルダン・イスラエルの旅の映画 (2026-11-30。hitoritabi/journey-jordan_israel.html で流す。4K は元ファイル H.265) */
    'assets/jordan-film/video/six_days_of_sand_ja_1080p.mp4': 96851593013,
    'assets/jordan-film/video/six_days_of_sand_en_1080p.mp4': 96851664551,
    'assets/jordan-film/video/six_days_of_sand_v1_1080p.mp4': 96851676425,
    'assets/jordan-film/video/six_days_of_sand_ja_4k.mp4': 96851309846,
    'assets/jordan-film/video/six_days_of_sand_en_4k.mp4': 96851515542,
    'assets/jordan-film/video/six_days_of_sand_v1_4k.mp4': 96851194610,
    'assets/jordan-film/video/petra_short.mp4': 96851079235,
  };
  var TTL = 4 * 60 * 60 * 1000;
  var memo = {};   // path -> {url, t} 取れたもの
  var inflight = {};

  function fresh(path) {
    var m = memo[path];
    return m && (Date.now() - m.t) < TTL ? m.url : null;
  }
  function resolve(path) {
    var fid = IDS[path];
    if (!fid) return Promise.resolve(path);
    var now = fresh(path);
    if (now) return Promise.resolve(now);
    if (inflight[path]) return inflight[path];
    inflight[path] = fetch('https://api.pcloud.com/getpublinkdownload?code=' + CODE + '&fileid=' + fid,
      { referrerPolicy: 'no-referrer', credentials: 'omit' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d.result !== 0 || !d.hosts || !d.hosts.length) throw new Error('pcloud ' + d.result + ' ' + (d.error || ''));
        var url = 'https://' + d.hosts[0] + d.path;
        memo[path] = { url: url, t: Date.now() };
        delete inflight[path];
        return url;
      }, function (e) { delete inflight[path]; throw e; });
    return inflight[path];
  }
  /* 取れていれば同期で URL を返す (クリックの処理の中で、待たずに src を入れたいとき) */
  function urlNow(path) { return IDS[path] ? fresh(path) : path; }

  function setSrc(el, path, shouldPlay) {
    if (!el) return Promise.resolve();
    if (el.__pcloudPath !== path) el.__pcloudRetried = false;
    el.__pcloudPath = path;
    if (!el.__pcloudRetry) {
      el.__pcloudRetry = true;
      el.addEventListener('error', function () {
        var p = el.__pcloudPath;
        if (!p || !IDS[p] || el.__pcloudRetried) return;
        el.__pcloudRetried = true;
        var wasPlaying = !el.paused, at = el.currentTime || 0;
        delete memo[p];
        resolve(p).then(function (u) {
          if (el.__pcloudPath !== p) return;
          el.src = u;
          try { el.currentTime = at; } catch (_) {}
          if (wasPlaying) el.play().catch(function () {});
        }).catch(function (e) { console.warn('pcloud-media: 取り直しに失敗', p, e); });
      });
    }
    var now = urlNow(path);
    if (now) { el.src = now; return Promise.resolve(now); }
    return resolve(path).then(function (u) {
      if (el.__pcloudPath !== path) return u;   // 待っている間に別の曲に替わった
      el.src = u;
      if (shouldPlay && shouldPlay()) el.play().catch(function () {});
      return u;
    }).catch(function (e) { console.warn('pcloud-media: 取れなかった', path, e); });
  }
  function prefetch(paths) {
    (paths || []).forEach(function (p) { if (IDS[p]) resolve(p).catch(function () {}); });
  }
  function scan(root) {
    (root || document).querySelectorAll('[data-pcloud]').forEach(function (el) {
      setSrc(el, el.getAttribute('data-pcloud'));
    });
  }
  window.PCLOUD_MEDIA = { resolve: resolve, urlNow: urlNow, setSrc: setSrc, prefetch: prefetch, scan: scan, ids: IDS };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { scan(); });
  else scan();
})();
