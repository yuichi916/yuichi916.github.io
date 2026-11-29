// 画面遷移とゲームループ。ゲームの中身は match.js、見た目は render.js、画面の中身は ui.js。
// 流れ: 読み込み → タイトル → モード選択 → キャラ選択 → VS → 対戦 → 結果（ほかに 練習・あそびかた・戦績・設定）
import { BUILD, CFG, LEVELS, MENU_LEVELS, cpuAtkOf } from './config.js';
import { createMatch } from './match.js';
import { createTsunaguAI } from './ai-tsunagu.js';
import { createNaraberuAI } from './ai-naraberu.js';
import { createRenderer } from './render.js';
import { createJuice } from './juice.js';
import { ruleCards, introSec } from './rules_intro.js';
import { createInput, touchDragStep, createTsunaguGesture, createTsunaguMouse, createRaiseHold, createRaiseTap, startNaraberuPointer, mouseButtonsChange, borderPressResult, nearestBorder } from './input.js';
import { createAudio, unlockAudioOnGesture } from './audio.js';
import { createFx } from './fx.js';
import { createCharas, loadCharacter, loadSelect, preloadSprites, charImage } from './chara.js';
import { CHAR, CHARACTERS, hasVoice, charsOf, roster, spritePath } from './characters.js';
import { TOP, BOTTOM } from './naraberu.js';
import { loadSettings, saveSettings, unlockedChars, KEY_V2 } from './settings.js';
import { createPractice } from './practice.js';
import { mountControls } from './controls.js';
import { loadRecords, saveRecords, recordResult } from './records.js';
import { TUTORIALS, tutorialCfg, STORY_TUTORIAL, TUTORIAL_KIND, hintDue, storyTutorialCfg, applyLock } from './tutorial.js';
import * as ui from './ui.js';
import { setLang, getLang, pickLang, applyDom, t, setVariant } from './i18n.js';
import { fillIcons, setIcon } from './icons.js';
import { createPlatform, withTimeout } from './platform.js';
import { goalAfter, storyEntry, rungsOf, PEOPLE, peopleMet, ROUTES, STORY, ENDINGS, BONUS, HONKI, honkiDue, breakDue, endingFor, markTrueSeen, bonusOpen, markBonus, resetStory, stepsNow, stageHelp, unlocks, chapterOf, stagesOf, STORY_KEY, loadStory, saveStory, startStage, recordStage, skipStage, assistFor, canSkip, helpFor, nextStageId, isFresh, stageById, routeOf, firstStageCleared, stageCpuAtk } from './story.js';
import { createCoop } from './coop.js';
import { createPerf } from './perf.js';
import { createQuality } from './quality.js';
import { createShowcase } from './showcase.js';
import { playScene, bgUrl, createRain } from './storyui.js';
import { createOpening } from './opening.js';
import { setWorld, renderMap, renderOptions, renderDojo } from './screens.js';
import { DOJO, TIER, starsFor, isOpen, loadMore, saveMore, recordDojo } from './dojo.js';
import { climbFloor, newClimb, climbAfter, CLIMB_LIVES, dateKey, dailyTasks, dailyOf, dailyRecord, streakNow, canRevive, climbRevive } from './climb.js';
import { createHand } from './hand.js';
import { createPickDemos } from './pickdemo.js';
import { padKind, glyphHtml, glyphText } from './padglyph.js';

// 場とのつなぎ。?pgmock=1 なら Bridge のまね役で Playgama の動きを確かめる（検証用）
const query = new URLSearchParams(location.search);
if (query.has('pgmock')) await import('../../_dev/tsunagu-naraberu/bridge_mock.js');
// Playgama 用の index.html は Bridge の初期化を待ってからこのファイルを読む（__tnBridgeInit。SDK の必須手順 2）。
// サイトと検証のまね役では、ここで初期化する
const bridgeInit = globalThis.__tnBridgeInit ?? (globalThis.bridge && globalThis.bridge.initialize ? globalThis.bridge.initialize() : null);
if (bridgeInit) { try { await withTimeout(bridgeInit, 4000, null); } catch (e) { console.warn('bridge', e); } }
const pf = await createPlatform();
// サイトへのリンク（TOP・NEXT）を隠す: 場が外のリンクを許さないとき（Playgama の要件 1.2.6・SDK 必須手順 8）と、
// Bridge の場ではいつも（リンクは自分のサイトの相対の住所なので、Playgama の zip の中には行き先が無い）
document.body.classList.toggle('noext', pf.kind === 'bridge' || !pf.externalLinks);
const store = pf.store;
// 言語: Playgama は場の言語だけ。サイトは ?lang= → 保存 → ブラウザ → en
setLang(pickLang({ bridge: pf.kind === 'bridge' ? pf.language : null, query: query.get('lang'), saved: store.getItem('tn-lang'), nav: navigator.language }));
// Playgama ではほかのゲームの名前を出さない文にする（要件 4.2.3）
if (pf.kind === 'bridge') setVariant('pg');
document.documentElement.lang = getLang();
applyDom();
fillIcons();

const $ = id => document.getElementById(id);
const BASE_URL = new URL('./', import.meta.url).href;
const canvas = $('stage');
const input = createInput();
const audio = createAudio({ store });
unlockAudioOnGesture(audio);
audio.setPlatformMute(!pf.audioEnabled());
pf.onAudio(on => audio.setPlatformMute(!on));
const phys = createFx();
// 初めての人（物語の進みも設定も無い）は、題名画面を出さずに物語の 1 話へ。設定を保存する前に見る
const freshStart = isFresh(store);
let progress = loadStory(store);
const settings = loadSettings(store);
const firstVisit = !store.getItem(KEY_V2);

// ---- 独自のイベント（どこで帰ったかを見る）: 起動・最初の入力・遊んだ分数 ----
const T0 = performance.now();
pf.ev('boot', { fresh: freshStart, lang: getLang(), kind: pf.kind });
let firstInputSent = false;
const onFirstInput = e => {
  if (firstInputSent) return;
  firstInputSent = true;
  pf.ev('first_input', { dev: e.type === 'keydown' ? 'key' : e.pointerType || 'mouse' });
};
addEventListener('pointerdown', onFirstInput, { capture: true, passive: true });
addEventListener('keydown', onFirstInput, { capture: true, passive: true });
const PLAY_MIN = [1, 2, 5, 10, 15];
let playMinNext = 0;
setInterval(() => {
  while (playMinNext < PLAY_MIN.length && performance.now() - T0 >= PLAY_MIN[playMinNext] * 60000) pf.ev('play_min', { m: PLAY_MIN[playMinNext++] });
}, 5000);
// 隠した（離れた）ときの場面（5 回まで）と、遊んでいる間の動きの重さ（約 30 秒ごと）
let hides = 0, pausedAt = -1e9;   // pausedAt: 試合が一時停止になった時刻
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'hidden' || hides >= 5) return;
  hides++;
  // 窓の blur が先に来て一時停止に変わっていたら、その前の場面（自分で一時停止していた人と分ける）
  const sc = screen === 'pause' && performance.now() - pausedAt < 500 ? 'play' : screen;
  pf.ev('hide', { sc, stage: story ? story.stage.id : '', ph: story ? story.phase : '', step: stut ? stut.steps[stut.idx].id : '' });
}, { capture: true });   // 場の一時停止（screen が pause に変わる）より先に
const quality = createQuality();   // 画面の細かさ（重い機種では 1 段ずつ下げる）
const perf = createPerf({ send: d => pf.ev('performance_sample', { ...d, build_version: BUILD, px: quality.scale(devicePixelRatio) }) });
// 指の操作（画面のボタン・なぞり）にするか。Playgama では Bridge の端末の種類に従う（要件 1.5.4: 画面の幅で決めない・タブレットの横向きも指。2026-11-29）
const mobile = pf.deviceType ? ['mobile', 'tablet'].includes(pf.deviceType) : (matchMedia('(pointer: coarse)').matches || innerWidth < 600);
if (firstVisit && matchMedia('(prefers-reduced-motion: reduce)').matches) settings.reduceMotion = true;
if (mobile && settings.mode === '2p') settings.mode = 'cpu';
const save = () => saveSettings(store, settings);
const records = loadRecords(store);
// 起動時に遅れていた保存（Playgama）があとから届いたら、進み・設定・戦績を読み直す（手元の既定値のまま次に保存して、前の保存を消さないように）
pf.onLateLoad(() => {
  progress = loadStory(store);
  Object.assign(settings, loadSettings(store));
  const rec = loadRecords(store);
  for (const k of Object.keys(records)) delete records[k];
  Object.assign(records, rec);
  more = loadMore(store);
  applyInputSettings(); applyLook();
  if (screen === 'title' || screen === 'menu') renderContinue();
  if (screen === 'menu') renderMenu();
  if (screen === 'storymap') renderStoryMap();
});
const calmOrLow = () => settings.reduceMotion || settings.effects === 'low';
const charas = createCharas({
  onSay: (p, key, id) => match && audio.voice(p, id, key, humans.length === 0 || humans.includes(p)),
  effects: () => (calmOrLow() ? 'low' : 'high'),
});
// 試合の手ざわり（盤ごとの揺れ・段階の背景・間・決め技・決着）。見た目と音だけ（2026-11-28 28b）
const juice = createJuice({ mobile });
const renderer = createRenderer(canvas, { phys, charas, juice });
document.body.classList.toggle('mobile', mobile);

const kindName = k => t(`faction.${k}`);
// 負けたときのひとこと（派ごとに 4 つ。辞書の tip.<派>.0〜3）
const TIP_COUNT = 4;
const tipOf = kind => t(`tip.${kind}.${Math.floor(Math.random() * TIP_COUNT)}`);
const REPEAT = { tsunagu: ['left', 'right'], naraberu: ['left', 'right', 'up', 'down'] };
const LEVEL_NAMES = MENU_LEVELS;
const levelName = n => t(`level.${n}`);
// 段の説明（人の代わりで測った難しさに合わせる。docs/tsunagu-naraberu-balance.md の「人対CPU」）
const levelDesc = n => t(`level.desc.${n}`);
// 言語を変えたとき・起動時に、HTML の固定の文字と、app が書く文字を入れ直す
function applyTexts() {
  document.documentElement.lang = getLang();
  applyDom();
  showMute();
}
// 音のボタン: 絵と名前（aria-label）を今の状態に
function showMute() { setIcon($('btnMute'), audio.muted ? 'soundOff' : 'soundOn', t(audio.muted ? 'bar.soundOff' : 'bar.soundOn')); }

function applyInputSettings() { input.setKeys(settings.keys); input.setTiming(settings.das, settings.arr); input.setPadMap(settings.pad); }
function applyLook() {
  renderer.setCalm(settings.reduceMotion);
  renderer.setMarks(settings.marks !== false);
  $('arena').style.setProperty('--arena', { bright: 0.78, mid: 0.62, dark: 0.42 }[settings.arenaDim] ?? 0.62);
  document.body.classList.toggle('lefthand', !!settings.leftHand);
  document.body.dataset.pad = settings.padSize || 'm';
  charas.setCalm(settings.reduceMotion);
  phys.setLevel(calmOrLow() ? 0.5 : 1);
  document.body.classList.toggle('calm', settings.reduceMotion);
  audio.setVolumes(settings.volume);
}
applyInputSettings();
applyLook();

let screen = 'loading';
let match = null, ais = [null, null], humans = [0], labels = [t('setup.you'), 'CPU'];
let acc = 0, last = 0, countdown = 0, stats = null, pinchUntil = 0, dangerSince = null;
let playChars = settings.chars.slice();   // 試合中のキャラ（おまかせを決めたあと）
let starting = false;                     // VS 演出中・開始処理中（二重に始めない）
let tut = null;                           // チュートリアル中 {kind, idx, events, done}
let ctrlBack = 'setup';                   // 操作の設定から戻る先
let cancelRebind = null;                  // 操作の設定のキー割り当て待ちを取り消す（画面を出るとき）
let tutTimer = 0;                         // あそびかたの「できた！」から次へ進むまでのタイマー
let vsVoiceTimer = 0;                     // VS 画面の 2P の名乗り
let story = null;                         // 物語の話の途中 {stage, phase: 'talk'|'tut'|'match'|'result', tries, busy, go}
let stut = null;                          // 物語の遊び方の課題 {kind, steps, idx, done, events, locked, retryAt, lastInputAt, dev}
let fixedMatch = null;                    // 設定を書きかえずに決まった顔ぶれで遊ぶ試合（おまけの一戦） {chars, level, bonus}
let cpuMatchesDone = 0;                   // 物語の外で最後まで終えた試合（広告の区切りの判定）
const hand = createHand($('hand'));

// ---- 画面の切り替え ----
const BACK = { menu: 'title', setup: 'versus', records: 'versus', options: 'menu', tutpick: 'dojo', heroPick: 'menu', dojo: 'menu', storymap: 'menu', versus: 'menu' };
let optTab = 'sound', optBack = 'menu';   // 設定の見出し・設定から戻る先（一時停止から開いたら pause）
let pickDemos = null;   // 主人公を選ぶ画面の見本の盤（画面が出ている間だけ動かす）
// 勝ったら、そのまま次へ（2026-11-29 依頼主「10 分以上離脱させない仕組みを確実に」。一筆花火 2 の autoNext と同じ考え）:
// 結果の画面の「つぎへ」を AUTO_NEXT 秒で押す。ボタンの下に減っていく線。ほかの所を押す・Enter とスペース以外のキー・画面が変わったら止める。
// タブが隠れている・場が止めているときは進めない
const AUTO_NEXT = 6;
let autoNextT = 0;
function disarmAutoNext() { clearTimeout(autoNextT); autoNextT = 0; const b = document.getElementById('btnStoryNext'); if (b) b.classList.remove('autonext'); }
function armAutoNext() {
  disarmAutoNext();
  const b = $('btnStoryNext');
  if (b.hidden || screen !== 'result') return;
  b.style.setProperty('--auto', `${AUTO_NEXT}s`);
  b.classList.add('autonext');
  autoNextT = setTimeout(() => {
    autoNextT = 0; b.classList.remove('autonext');
    if (screen !== 'result' || b.hidden || b.disabled || document.visibilityState !== 'visible' || pf.paused()) return;
    pf.ev('auto_next', { mode: climb && !climb.done && !story ? 'climb' : 'story', stage: story ? story.stage.id : '' });
    b.click();
  }, AUTO_NEXT * 1000);
}
// ほかの所を押した・Enter とスペース以外のキーを押したら、自動で次へは止める（結果を読みたい人・ほかのボタンへ行く人）
document.getElementById('result').addEventListener('pointerdown', e => { if (!e.target.closest('#btnStoryNext')) disarmAutoNext(); }, true);
addEventListener('keydown', e => { if (screen === 'result' && !['Enter', 'NumpadEnter', 'Space'].includes(e.code)) disarmAutoNext(); }, true);
// 勝ったあとの見通しの 1 行: g = goalAfter() の答え・{kind:'climb', left}・null（出さない）
function showGoal(g) {
  const el = $('resultGoal');
  if (!g) { el.hidden = true; el.textContent = ''; return; }
  const one = g.left === 1 ? '1' : '';
  el.textContent = g.kind === 'climb' ? t(`climb.goal${one}`, { n: g.left }) : t(`story.goal.${g.kind}${one}`, { n: g.left, who: g.who ? t(`chara.${g.who}.name`) : '' });
  el.hidden = false;
}
function show(id) {
  if (id !== 'controls' && cancelRebind) cancelRebind();
  for (const el of document.querySelectorAll('.overlay')) el.classList.toggle('on', el.id === id);
  screen = id || 'play';
  if (screen !== 'heroPick' && pickDemos) pickDemos.stop();
  if (screen !== 'result') disarmAutoNext();
  if (!['vs', 'play', 'pause', 'result', 'options', 'controls'].includes(screen)) fixedMatch = null;
  document.body.dataset.screen = screen;
  document.body.classList.toggle('inmatch', !!match && !match.result && ['pause', 'options', 'controls'].includes(screen));
  // 曲: 試合以外はタイトル曲、試合中は対戦曲（ピンチで切り替え）、結果はジングルだけ
  if (['opening', 'title', 'menu', 'storymap', 'versus', 'setup', 'records', 'options', 'tutpick', 'controls', 'story'].includes(screen)) audio.bgm('title');
  else if (screen === 'play' && !audio.bgmName) { pinchUntil = 0; audio.bgm('battle'); }
  if (screen !== 'play') { hand.stop(); document.body.classList.remove('teach-raise'); }
  // 画面のいちばん大事なボタンにフォーカス（キーボード・パッドですぐ選べる）。会話は Enter/Space で次へ進むので、とばすには当てない
  const el = id && $(id);
  if (id === 'story' || id === 'opening') { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }
  else if (el && !mobile) {
    // 隠れているボタン（物語の結果の「もう一回」など）は飛ばし、見えている最初のボタンに当てる
    setTimeout(() => {
      const shown = b => !b.hidden && b.offsetParent !== null;
      const primary = [...el.querySelectorAll('[data-primary]')].find(shown) || [...el.querySelectorAll('.big, .mword, .mbtn, .ccard.sel, button')].find(shown);   // data-primary（地図の「はじめる」など）を先に
      if (primary) primary.focus({ preventScroll: true });
    }, 30);
  }
}
function back() {
  if (screen === 'controls') { openScreen(ctrlBack); return; }
  if (screen === 'options') { if (optBack === 'pause') show('pause'); else openScreen(optBack); return; }
  if (screen === 'pause') { resume(); return; }
  if (BACK[screen]) openScreen(BACK[screen]);
}
function openScreen(id) {
  if (id === 'heroPick') { openHeroPick(); return; }
  if (id === 'setup') { setupSide = 0; renderSetup(); }
  if (id === 'records') ui.renderRecords($('recBody'), records, LEVEL_NAMES, roster(unlocks(progress)), peopleMet(progress));
  if (['options', 'records', 'setup', 'tutpick', 'dojo'].includes(id)) worldFor('dim');
  if (id === 'dojo') renderDojoNow();
  if (id === 'options') renderOptions($('optBody'), settings, optTab, { mobile });
  if (id === 'title') { renderContinue(); worldFor('title'); }
  if (id === 'menu') { renderContinue(); renderMenu(); worldFor('map'); }
  if (id === 'storymap') { renderStoryMap(); worldFor('map'); }
  if (id === 'versus') { setKv($('versusKv'), menuHero()); worldFor('map'); }
  show(id);
}
// ---- 世界の背景（題名・主人公を選ぶ・地図）----
const worldRain = createRain(document.querySelector('#world .wfx'), { calm: () => settings.reduceMotion });
function worldFor(mode) {
  const steps = Math.min(...ROUTES.map(r => stepsNow(progress, r)));
  setWorld($('world'), progress.seenTrue ? 'open' : mode, { steps: Math.min(12, steps) });
  worldRain.set(mode === 'map' ? 'light' : 'color', mode === 'map' ? 1 : 0.6);
}
// ---- メニュー: 今の主人公の一枚絵と、5 つの一語。説明と数は 1 段下 ----
const KV = { hinata: [757, 1400], rin: [973, 1400] };
const menuHero = () => storyEntry(progress).route || 'hinata';
function setKv(im, r) {
  const src = new URL(`assets/tsunagu-naraberu/kv/${r}.webp`, document.baseURI).href;
  if (im.src !== src) { im.src = src; [im.width, im.height] = KV[r]; }
  im.parentElement.dataset.kv = r;
}
function renderMenu() {
  setKv($('menuKv'), menuHero());
  $('dailyBox').hidden = true; $('btnDaily').setAttribute('aria-expanded', 'false');
  renderDaily();
}
// ---- 物語の地図: いまの話と次の番号。もう一人の話・結末・おまけは下に小さく ----
let mapRoute = null;   // 地図で見ている道すじ（「もう一人の話へ」で変わる。メニューから開き直すと、いまの道すじに戻る）
function renderStoryMap() {
  const r = mapRoute || menuHero();
  renderMap($('storymap'), {
    route: r, rungs: rungsOf(progress, r), titles: Object.fromEntries(STORY[r].map(s => [s.id, s.title])),
    chapter: id => chapterOf(id).chapter, endings: progress.routes[r].done, bonus: bonusOpen(progress), other: ROUTES.find(x => x !== r),
  });
}
$('storymap').addEventListener('click', e => {
  const tab = e.target.closest('[data-maproute]'), st = e.target.closest('[data-mapstage]'), end = e.target.closest('[data-mapend]'), bonus = e.target.closest('[data-mapbonus]');
  if (tab) { audio.move(); mapRoute = tab.dataset.maproute; renderStoryMap(); const go = $('btnMapGo'); if (go && !mobile) go.focus({ preventScroll: true }); return; }
  if (st) { audio.ensure(); const id = st.dataset.mapstage; startStory(routeOf(id), id); return; }
  if (end) { audio.ensure(); resumeEnding(end.dataset.mapend); return; }
  if (bonus) { audio.ensure(); startBonus(); }
});

// ---- 主人公を選ぶ（初めの 1 回だけ。題名と同じ一枚絵で、名前だけ）----
function openHeroPick({ fromOpening = false } = {}) {
  clearTimeout(tutTimer); hand.stop();
  ui.renderHeroPick($('heroCards'));
  if (pickDemos) pickDemos.stop();
  pickDemos = createPickDemos([...$('heroCards').querySelectorAll('.pkdemo')], { calm: () => settings.reduceMotion, touch: mobile });
  $('heroPick').classList.remove('go', 'go-hinata', 'go-rin');
  $('heroPick').classList.toggle('fromop', fromOpening);
  worldFor('pick'); $('world').classList.remove('flip');
  show('heroPick');
  pickDemos.start();
  pf.ready();
}
$('heroCards').addEventListener('click', e => {
  const c = e.target.closest('[data-hero]');
  if (!c) return;
  audio.ensure();
  const route = c.dataset.hero;
  if ($('heroPick').classList.contains('go')) return;
  pf.ev('hero_pick', { hero: route });
  // 選んだ子が光り、もう一人は遠のく。りんのときは世界ごと回って、りんが下に来る
  $('heroPick').classList.add('go', `go-${route}`);
  if (route === 'rin') $('world').classList.add('flip');
  audio.sfx('sparkle');
  setTimeout(() => {
    $('world').classList.remove('flip');
    // 回っている間にメニューなどへ移ったら、物語はかぶせて始めない
    if (screen !== 'heroPick') return;
    startStory(route, progress.routes[route].done ? STORY[route][0].id : undefined);
  }, settings.reduceMotion ? 150 : route === 'rin' ? 1150 : 650);
});
// ---- オープニング（はじめての人に 1 回だけ自動で。題名の画面から見直せる）----
const opRain = createRain(document.querySelector('#opening .opfx'), { calm: () => settings.reduceMotion });
let opBack = 'pick';   // 終わったあとに開く画面（はじめての人は主人公を選ぶ、題名から見直した人は題名）
const opening = createOpening($('opening'), {
  rain: opRain, t, calm: () => settings.reduceMotion, sfx: n => audio.sfx(n),
  onEnd: done => {
    pf.ev('opening', { done, from: opBack });
    try { store.setItem('tn-op', '1'); } catch { /* 保存できなくても遊べる */ }
    if (screen !== 'opening') return;
    if (opBack === 'title') openScreen('title'); else openHeroPick({ fromOpening: true });
  },
});
function playOpening(backTo) { opBack = backTo; worldFor('pick'); $('world').classList.remove('flip'); show('opening'); opening.start(); pf.ready(); }
$('btnOpSkip').onclick = e => { e.stopPropagation(); audio.ensure(); audio.move(); opening.skip(); };
$('opening').addEventListener('click', e => { if (e.target.closest('button')) return; audio.ensure(); opening.next(); });
$('btnOpening').onclick = e => { e.stopPropagation(); audio.ensure(); audio.move(); playOpening('title'); };
$('btnPickMenu').onclick = () => { audio.move(); openScreen('menu'); };

// ---- 最後に触った入力（マウス・キー・指・コントローラー）: 遊び方の 1 行・手本・盤の下の操作の絵を合わせる ----
let talkCtl = null;   // 会話の画面の「次へ・とばす」（コントローラーから押す）
const curPadKind = () => padKind(input.pads[0] && input.pads[0].id);
function setDevice(dev) {
  if (lastDevice === dev) return;
  lastDevice = dev;
  if (dev !== 'mouse') mouse.cancel();
  if (tut && screen === 'play') renderTutText();
  updateCursor();
}
// メニューの「あそびかた」の文（課題ごと）
function renderTutText() {
  if (!tut) return;
  const step = TUTORIALS[tut.kind][tut.idx];
  const el = $('tutText');
  if (lastDevice === 'pad') el.innerHTML = glyphHtml(step.textPad, curPadKind());
  else el.textContent = lastDevice === 'mouse' ? step.textMouse : lastDevice === 'touch' && step.textMobile ? step.textMobile : step.text;
}
// 盤の上のマウスの形: つなぐ派は指し示す、ならべる派はつかむ（つかんでいる間はにぎる）
function updateCursor() {
  const play = !mobile && match && screen === 'play' && humans.length === 1 && lastDevice === 'mouse';
  canvas.style.cursor = !play ? '' : match.players[0].kind === 'tsunagu' ? 'pointer' : drag && drag.active ? 'grabbing' : 'grab';
}
// 盤の外の下に、使っている入力の操作の絵（マウス・コントローラーのときだけ。盤の上には何も足さない）
const ctlBarWanted = () => !mobile && screen === 'play' && !!match && humans.length === 1 && (lastDevice === 'mouse' || lastDevice === 'pad');
function placeCtlBar() {
  const bar = $('ctlBar');
  const L = renderer.layout?.boards[0];
  const show = ctlBarWanted() && L;
  if (!show) { if (!bar.hidden) bar.hidden = true; return; }
  const kind = match.players[0].kind;
  const key = `ctl.${lastDevice}.${kind}`;
  if (bar.dataset.key !== `${key}:${getLang()}:${curPadKind()}`) {
    bar.dataset.key = `${key}:${getLang()}:${curPadKind()}`;
    $('ctlHint').innerHTML = glyphHtml(t(key), curPadKind());
  }
  $('raiseBtn').hidden = !(kind === 'naraberu' && lastDevice === 'mouse');
  bar.hidden = false;
  // 自分の盤の真下（盤の下に空けた場所）に 1 行で。画面からはみ出さないように左右を寄せる
  const r = canvas.getBoundingClientRect(), w = bar.offsetWidth;
  const cx = r.left + L.X + L.s * 3;
  bar.style.left = `${Math.round(Math.max(8, Math.min(innerWidth - w - 8, cx - w / 2)))}px`;
  bar.style.top = `${Math.round(r.top + L.Y + L.s * 12 + 8)}px`;
}
addEventListener('gamepadconnected', () => { ui.toast(t('pad.connected'), 1400); setDevice('pad'); });

// 題名の「つづきから（第 N 話）」とメニューの「ストーリー」の一言
function renderContinue() {
  const r = progress.last || 'hinata';
  const started = !!progress.last && !progress.routes[r].done;   // M1 の保存（v1）から読み替えた人も last がある
  const n = chapterOf(progress.routes[r].current).n;
  $('btnContinue').hidden = !started;
  $('btnContinue').textContent = t('title.continue', { n });
}

// ---- 読み込み ----
// 最初の画面の札の絵だけを待って（長くても 2.5 秒）始める。ほかの絵は裏で 1 人ずつ読み、話を選んだらその 2 人を先に読む（startStory）。
// 4 人分の絵 32 枚と字を全部待っていたころは、遅い 4G で 7 秒・3G で 14 秒かかった（2026-11-24）
async function boot() {
  const ids = freshStart ? ['hinata', 'rin'] : CHARACTERS.map(c => c.id);
  let done = 0;
  const step = () => { done++; $('loadFill').style.width = `${Math.round((done / ids.length) * 100)}%`; };
  await Promise.race([Promise.all(ids.map(id => loadSelect(id).then(step))), new Promise(res => setTimeout(res, 2500))]);
  $('loadText').textContent = t('load.ready');
  if (!freshStart) { openScreen('title'); pf.ready(); loadRest(); return; }
  // オープニングは自動では流さない（2026-11-29 依頼主。Sandbox のブーストで来た約 35 人のうち 8 人以上が、約 30 秒のオープニングの途中で帰った）。
  // 題名の画面のボタンから見られる
  openHeroPick();
  // 選ぶ画面にいる間に、どちらを選んでも最初の会話に出る絵だけ。残りは選んだあと（startStory）
  for (const r of ROUTES) { const st = STORY[r][0]; preloadSprites([...st.intro.filter(l => l.who).map(l => [l.who, l.expr]), [st.hero, 'normal'], [st.opp, 'normal']]); preloadArena(st); }
}
let restStarted = false;
async function loadRest() {
  if (restStarted) return;
  restStarted = true;
  for (const id of ['hinata', 'momo', 'rin', 'suzu']) await loadCharacter(id);
}

// ---- キャラ選択 ----
let setupSide = 0;   // キャラえらびで、顔の列が変える側（0: あなた・1P、1: あいて・2P）。絵を押すと替わる
function renderSetup() {
  settings.chars = unlockedChars(settings.chars, unlocks(progress));
  const practice = settings.mode === 'practice', cpu = settings.mode === 'cpu';
  if (practice) setupSide = 0;
  ui.renderVersusPick({ chars: settings.chars, side: setupSide, random: cpu && settings.oppRandom, showRandom: cpu, practice, list: roster(unlocks(progress)) });
  // 強さの説明は、札に指を置いたとき（title）だけ
  $('levelChips').innerHTML = LEVEL_NAMES.map(n => `<button class="chip" data-set="level:0:${n}" type="button" title="${levelDesc(n).replace(/"/g, '&quot;')}">${levelName(n)}</button>`).join('');
  for (const btn of document.querySelectorAll('#setup [data-set]')) {
    const [key, idx, val] = btn.dataset.set.split(':');
    if (key === 'level') btn.classList.toggle('sel', settings.level === val);
    if (key === 'hc') btn.classList.toggle('sel', String(settings.handicap[+idx]) === val);
  }
  $('levelRow').hidden = !cpu;
  $('suR').hidden = practice; $('suVs').hidden = practice;
  $('hcRow').hidden = practice;
  if (practice) { $('hcBox').hidden = true; $('btnHc').setAttribute('aria-expanded', 'false'); }
  $('btnGo').textContent = t(practice ? 'setup.goPractice' : 'setup.go');
  $('p1label').textContent = cpu || practice ? t('setup.you') : '1P';
  $('p2label').textContent = cpu ? t('setup.opp') : '2P';
  $('keys2p').hidden = settings.mode !== '2p' || mobile;
  $('hcL').textContent = $('p1label').textContent;
  $('hcR').textContent = cpu ? 'CPU' : '2P';
}
$('btnHc').onclick = () => { audio.move(); const box = $('hcBox'); box.hidden = !box.hidden; $('btnHc').setAttribute('aria-expanded', String(!box.hidden)); };
for (const b of document.querySelectorAll('#setup [data-side]')) {
  b.onclick = () => {
    audio.ensure(); audio.move();
    setupSide = +b.dataset.side; renderSetup();
    const f = $('suFaces').querySelector('.sel') || $('suFaces').querySelector('button');
    if (f && !mobile) f.focus({ preventScroll: true });
  };
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-set]');
  if (!b) return;
  audio.ensure(); audio.move();
  const [key, idx, val] = b.dataset.set.split(':');
  if (key === 'char') {
    if (val === 'random') settings.oppRandom = true;
    else { settings.chars[+idx] = val; if (+idx === 1) settings.oppRandom = false; audio.voice(+idx, val, 'select'); }
  } else if (key === 'level') settings.level = val;
  else if (key === 'hc') settings.handicap[+idx] = +val;
  save(); renderSetup();
  const again = document.querySelector(`[data-set="${b.dataset.set}"]`);
  if (again && !mobile) again.focus({ preventScroll: true });
});

// ---- メニュー ----
for (const b of document.querySelectorAll('[data-menu]')) {
  b.onclick = () => {
    audio.ensure(); audio.move();
    const m = b.dataset.menu;
    if (m === 'cpu' || m === '2p' || m === 'practice') { settings.mode = m; save(); openScreen('setup'); }
    else if (m === 'story') { const en = storyEntry(progress); mapRoute = null; if (en.pick) openHeroPick(); else openScreen('storymap'); }
    else if (m === 'versus') openScreen('versus');
    else if (m === 'tutorial') openScreen('tutpick');
    else if (m === 'options') openOptions('menu');
    else if (m === 'dojo') openScreen('dojo');
    else if (m === 'climb') startClimb();
    else openScreen(m);
  };
}
$('menu2p').hidden = mobile;
for (const b of document.querySelectorAll('[data-back]')) b.onclick = () => { audio.move(); back(); };
for (const b of document.querySelectorAll('[data-tut]')) b.onclick = () => { audio.ensure(); startTutorial(b.dataset.tut); };

// ---- 設定 ----
function openOptions(from = 'menu') { optBack = from; openScreen('options'); }
const rerenderOptions = () => renderOptions($('optBody'), settings, optTab, { mobile });
$('optBody').addEventListener('input', e => {
  const r = e.target.closest('[data-vol]');
  if (!r) return;
  settings.volume[r.dataset.vol] = +r.value;
  r.nextElementSibling.textContent = r.value;
  applyLook();
});
$('optBody').addEventListener('change', e => { if (e.target.closest('[data-vol]')) save(); });
let armed = null, armedTimer = 0;   // 消す操作は 2 回押し
$('optBody').addEventListener('click', e => {
  const tab = e.target.closest('[data-otab]');
  if (tab) { optTab = tab.dataset.otab; audio.move(); rerenderOptions(); const b = $('optBody').querySelector(`[data-otab="${optTab}"]`); if (b && !mobile) b.focus(); return; }
  const lg = e.target.closest('[data-lang]');
  if (lg) { setLang(lg.dataset.lang); store.setItem('tn-lang', getLang()); applyTexts(); audio.move(); rerenderOptions(); return; }
  const test = e.target.closest('[data-test]');
  if (test) { audio.ensure(); const k = test.dataset.test; if (k === 'bgm') audio.bgm('title'); else if (k === 'se') audio.sfx('chain', 1); else audio.voice(0, 'hinata', 'c3'); return; }
  const open = e.target.closest('[data-open]');
  if (open) {
    audio.move();
    if (open.dataset.open === 'controls') { ctrlBack = 'options'; controls.render(); show('controls'); }
    else if (optBack !== 'pause') { settings.mode = 'practice'; save(); playChars = settings.chars.slice(); startMatch(); }
    return;
  }
  const rs = e.target.closest('[data-reset]');
  if (rs) {
    const k = rs.dataset.reset;
    if (armed !== k) { armed = k; rs.classList.add('armed'); rs.textContent = t('opt.confirm'); clearTimeout(armedTimer); armedTimer = setTimeout(() => { armed = null; rerenderOptions(); }, 4000); return; }
    armed = null; clearTimeout(armedTimer);
    if (k === 'story') { progress = resetStory(progress); saveStory(store, progress); }
    else { for (const x of Object.keys(records)) delete records[x]; Object.assign(records, loadRecords({ getItem: () => null })); saveRecords(store, records); }
    ui.toast(t('opt.done'), 1200); rerenderOptions(); renderContinue();
    return;
  }
  const n = e.target.closest('[data-optn]');
  if (n) { const [key, val] = n.dataset.optn.split(':'); settings[key] = +val; save(); applyLook(); audio.move(); rerenderOptions(); return; }
  const o = e.target.closest('[data-opt]');
  if (!o) return;
  const [key, val] = o.dataset.opt.split(':');
  settings[key] = val === 'true' ? true : val === 'false' ? false : val;
  save(); applyLook(); applyInputSettings(); audio.move(); rerenderOptions();
});
const controls = mountControls({ root: $('ctrlBody'), settings, save, onChange: applyInputSettings, mobile, padKindNow: () => padKind(input.pads[0] && input.pads[0].id) });
cancelRebind = () => controls.cancel();
$('btnCtrl').onclick = () => { ctrlBack = 'setup'; controls.render(); show('controls'); };
$('btnPauseOpt').onclick = () => { audio.move(); openOptions('pause'); };
$('btnCtrlClose').onclick = () => back();
$('btnCtrlReset').onclick = () => controls.resetDefaults();

// ---- 開始 ----
$('btnStart').onclick = () => goMenu();
$('title').addEventListener('click', e => { if (!e.target.closest('button')) goMenu(); });
function goMenu() {
  audio.ensure();
  audio.loadVoices(CHARACTERS.filter(c => hasVoice(c.id)).map(c => c.id));
  openScreen('menu');
}
$('btnContinue').onclick = e => { e.stopPropagation(); audio.ensure(); startStory(); };
$('btnGo').onclick = () => { audio.ensure(); startFlow(); };
$('btnAgain').onclick = async () => { if (tut || adWaiting) return; await adBreak('again'); if (!fixedMatch) rollOpponent(); startMatch(); };
$('btnSetup').onclick = async () => { if (adWaiting) return; await adBreak('setup'); openScreen('setup'); };
$('btnMenu').onclick = async () => { if (adWaiting) return; await adBreak('menu'); quitToMenu(); };
const climbRetry = () => { if (climb && !climb.done) runClimbFloor(); };
$('btnStoryNext').onclick = () => (climb && !climb.done && !story ? climbNext() : storyNext());
$('btnStoryRetry').onclick = () => (climb && !climb.done && !story ? climbNext() : storyRetry());
async function climbNext() { if (adWaiting) return; await adBreak('again'); if (climb && !climb.done) runClimbFloor(); }
// 広告を見て続ける（2026-11-28、一筆花火 2 の「広告を見て続ける」と同じ）: 最後まで見たら灯 1 つで同じ段から。
// 途中で閉じた・失敗したら灯は戻さず、札は残す（もう一度見るか、ふつうにやめられる）
let reviving = false;
$('btnRevive').onclick = async () => {
  if (reviving || !climb || !canRevive(climb)) return;
  reviving = true; $('btnRevive').disabled = true; audio.ensure();
  const ok = await pf.rewarded('climb_continue');
  reviving = false; $('btnRevive').disabled = false;
  pf.ev('revive', { ok, floor: climb.floor });
  if (!ok) { ui.toast(t('climb.reviveNo'), 2400); return; }
  $('btnRevive').hidden = true;
  climb = climbRevive(climb);
  runClimbFloor();
};
$('btnStorySkip').onclick = () => storySkip();
$('btnResume').onclick = () => resume();
$('btnRetry').onclick = () => {
  if (stut) startStoryStep();
  else if (story && story.phase === 'match') runStoryMatch();
  else if (climb && !climb.done) climbRetry();
  else if (tut) startTutStep();
  else startMatch();
};
$('btnQuit').onclick = () => quitToMenu();
$('btnMute').onclick = () => { audio.ensure(); audio.toggle(); showMute(); };
applyTexts();
$('btnPause').onclick = () => { if (screen === 'play') pause(); else if (screen === 'pause') resume(); };
$('btnHelp').onclick = () => { if (screen === 'play') pause(); $('help').classList.toggle('on'); };
$('help').onclick = () => $('help').classList.remove('on');
for (const b of document.querySelectorAll('[data-garbage]')) b.onclick = () => { if (match && match.practice && !tut) { match.dropGarbage(+b.dataset.garbage); audio.move(); } };
$('btnPracReset').onclick = () => { if (match && match.practice) { match.resetBoard(); phys.reset(); } };
$('btnPracQuit').onclick = () => quitToMenu();
$('btnTutRetry').onclick = () => tut && startTutStep();
$('btnTutSkip').onclick = () => tut && nextTutStep();
$('btnTutQuit').onclick = () => quitToMenu();

function quitToMenu() {
  arena(null); climb = null;
  const fromDojo = !!(stut && stut.dojo);
  clearTimeout(tutTimer); clearTimeout(vsVoiceTimer); clearTimeout(vsTimer); audio.stopVoices();
  match = null; tut = null; starting = false; story = null; stut = null;
  if (talkCtl) talkCtl.close();   // 出ている会話（と、そのキーの待ち）を残さない
  hand.stop(); $('tutLine').hidden = true;
  $('practiceBar').hidden = true; $('tutBar').hidden = true;
  setResultMode(null);
  openScreen(fromDojo ? 'dojo' : 'menu');
}

// 広告の区切り: 結果のあとのボタンを押した瞬間だけ。物語の 1 話を勝ち終えるまで（物語の外では試合を 1 回終えるまで）は呼ばない。
// 間隔と回数は Bridge が決める（自分で時計や回数を数えない）。広告が閉じるまで待ってから次の場面へ（広告の裏で試合を始めない）
let adWaiting = false;
async function adBreak(place) {
  if (!firstStageCleared(progress) && cpuMatchesDone === 0) return;
  if (story) {
    const st = story.stage, first = STORY[st.route][0];
    if (st.id === first.id && !progress.routes[st.route].cleared.includes(first.id)) return;
  }
  if (adWaiting) return;
  adWaiting = true;
  try {
    const r = await pf.interstitial(place);
    if (r && r.shown) pf.ev('ad', { place });
  } finally { adWaiting = false; }
}

// ---- 物語 ----
// 流れ: 会話（intro）→ 遊び方の課題（お手本 → やってみる）→ 会話（preMatch）→ 試合 → 結果 →「つぎへ」で会話（outroWin）→ 次の話
const shownName = (id, shade) => (shade ? t('story.shadow') : CHAR[id].name);
const storyLabels = st => [CHAR[st.hero].name, shownName(st.opp, st.shade && !breakDone)];
const talkLog = [];   // 読み返しのログ（この回に読んだ分）
let sceneBg = null;   // いまの会話の背景（次の場面が背景を指定しなければ、そのまま使う）
async function talk(entries, part, { hero = story && story.stage.hero, title = null, bg = null } = {}) {
  if (!story || !entries || !entries.length) return 'done';
  const st = story.stage;
  show('story');
  const skipBtn = $('story').querySelector('.stskip');
  if (lastDevice === 'pad') skipBtn.innerHTML = glyphHtml(`{Y} ${t('common.skip')}`, curPadKind());
  else skipBtn.textContent = t('common.skip');
  const how = await playScene($('story'), entries, {
    hero, title, bg: bg || sceneBg, log: talkLog, calm: settings.reduceMotion, speed: settings.textSpeed,
    auto: { on: settings.autoTalk, set: v => { settings.autoTalk = v; save(); } },
    sfx: name => audio.sfx(name), onLine: () => pf.ready(), bind: c => { talkCtl = c; }, onKey: () => setDevice('key'),
  });
  sceneBg = $('story').dataset.bg || null;
  if (how === 'skipped' && story && story.stage === st) pf.ev('talk_skip', { id: st.id, part });
  return how;
}
async function startStory(route = progress.last || 'hinata', id = progress.routes[route].current) {
  const st = stageById(id) || STORY[route][0];
  clearTimeout(tutTimer); clearTimeout(vsTimer); hand.stop(); audio.stopVoices();
  match = null; tut = null; stut = null; starting = false; breakDone = false; sceneBg = null; arena(null);
  $('practiceBar').hidden = true; $('tutBar').hidden = true; $('tutLine').hidden = true;
  progress = startStage(progress, st.route, st.id); saveStory(store, progress);
  const me = { stage: st, phase: 'talk', tries: 0, busy: true, go: null };
  story = me;
  if (talkCtl) talkCtl.close();
  Promise.all([loadCharacter(st.hero), loadCharacter(st.ally || st.opp)]).then(loadRest);
  if (st.honki || st.rules.coop) loadCharacter(st.opp);
  audio.loadVoices([st.hero, st.opp].filter(hasVoice));
  preloadArena(st);
  const ch = chapterOf(st.id);
  // 始めの話は、章の札だけで、すぐ会話へ（話の題の札は 2 話から）
  await talk(st.intro, 'intro', { title: ch.n === 1 ? null : { n: ch.n, text: t(st.title) } });
  if (story !== me) return;   // 会話の途中でメニューへ戻った
  if (st.tutorial) startStoryTutorial(); else afterTutorial();
}
async function afterTutorial() {
  const me = story;
  arena(null);
  await talk(me.stage.preMatch, 'pre');
  if (story !== me) return;
  runStoryMatch();
}

// 遊び方の課題。1 つずつ、先にやらせる（2026-11-28 依頼主「遊び方は先にやらせて、止まったときだけ薄い手の影で見せる（自動で動くお手本はやめる）」）。
// 文は盤の外に 1 行。さわらずに止まったときだけ、薄い手の影が 1 回動いて消える（hintDue）
function startStoryTutorial() {
  story.phase = 'tut';
  const name = story.stage.tutorial;
  stut = { kind: TUTORIAL_KIND[name], steps: STORY_TUTORIAL[name], idx: 0, misses: 0, frames: 0, watch: false };
  arena(story.stage.bg);
  startStoryStep();
}
// retry: 失敗してのやり直し（手の影が早めに出る）
function startStoryStep({ retry = false } = {}) {
  clearTimeout(tutTimer);
  const st = stut.steps[stut.idx], sg = tutStage();
  if (retry) stut.misses++;
  else { stut.misses = 0; stut.frames = 0; }
  // 1 枚の盤から見せる相手つきの 2 枚へ変わるとき: 自分の盤を横へすべらせて相手を迎える（終わるまで盤は止めておく）
  const entering = !!st.showcase && screen === 'play' && !!match && match.players.length === 1;
  const cfg = storyTutorialCfg(CFG, st);
  const seed = 11 + stut.idx;
  match = st.showcase ? createShowcase({ cfg, kind: stut.kind, oppKind: sg.oppKind, seed, setup: st.setup }) : createPractice({ cfg, kind: stut.kind, seed, setup: st.setup, pending: st.pending || 0 });
  Object.assign(stut, { events: [], done: false, locked: false, popped: false, retryAt: 0, lastSwapAt: 0, lastInputAt: performance.now(), hintAt: 0, dev: null, holdUntil: 0, raiseLatch: true, calm: 0, watch: false, note: 0, fell: false });
  const ids = st.showcase ? [sg.hero, sg.opp] : [sg.hero, null];
  ais = st.showcase ? [null, null] : [null];
  labels = st.showcase ? storyLabels(sg) : [CHAR[sg.hero].name];
  humans = [0]; playChars = ids;
  const keep = stut;
  beginPlay(ids, 0, false, { keepScene: screen === 'play' });
  stut = keep;
  $('practiceBar').hidden = true; $('tutBar').hidden = true;
  if (entering) {
    const dur = settings.reduceMotion ? 0.3 : 0.8, t0 = performance.now(), holdMs = dur * 1000 + 120;
    renderer.slideIn(t0 / 1000, dur, !settings.reduceMotion);
    charas.say(1, 'start', t0 / 1000 + dur * 0.6, 1.2);   // 入ってきた相手のひとこと
    stut.holdUntil = t0 + holdMs;
    tutTimer = setTimeout(() => { if (stut === keep) refreshStoryHelp(); }, holdMs);   // 手本の手は盤が止まってから
  }
  refreshStoryHelp();
  pf.ev(stut.dojo ? 'dojo' : 'tut', { stage: sg.id, step: st.id, s: 'try', n: stut.misses });
}
// 盤の外の 1 行（「やってみよう」の札つき）を、最後に触った入力に合わせて出し直す。手の影はここでは出さない（止まったときだけ storyHint）
function refreshStoryHelp() {
  if (!stut) return;
  const st = stut.steps[stut.idx];
  stut.dev = lastDevice;
  const tag = $('tutTag'), msg = $('tutMsg');
  tag.textContent = t('stut.try');
  $('tutLine').classList.remove('watch');
  $('btnTutTry').hidden = true;
  const note = stut.fell ? t('stut.fall') : stut.note && st.notes && !stut.dojo ? t(`${st.line}.n${Math.min(stut.note, st.notes)}`) : null;
  if (note) msg.textContent = note;
  else if (lastDevice === 'pad') msg.innerHTML = glyphHtml(t(`${st.line}.pad`, st.vars), curPadKind());
  else msg.textContent = t(`${st.line}.${lastDevice}`, st.vars);
  $('tutLine').hidden = false;
  document.body.classList.toggle('teach-raise', st.id === 'raise' && !stut.done);   // せり上げのボタンを光らせる
}
// 止まったときの薄い手の影: 1 回だけ動いて消える。盤が動いている間・置いて落ち着くのを待つ間・一時停止の上には出さない
function storyHint(now) {
  const st = stut.steps[stut.idx];
  if (stut.done || stut.popped || stut.locked || stut.retryAt || hand.playing || screen !== 'play' || now < stut.holdUntil) return;
  if (!hintDue({ now, lastInputAt: stut.lastInputAt, hintAt: stut.hintAt, misses: stut.misses })) return;
  const sec = hand.play(st.demo, lastDevice, handWhere, { padLabel: n => glyphText(n, curPadKind()), once: true, faint: true });
  stut.hintAt = now + sec * 1000;
  pf.ev(stut.dojo ? 'dojo' : 'tut', { stage: tutStage().id, step: st.id, s: 'hint', n: stut.misses });
}
// いまの遊び方・稽古の持ち主（物語の話か、稽古場）
const tutStage = () => (stut && stut.stage) || story.stage;
let more = loadMore(store);

// ---- 毎日の約束 ----
const esc2 = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function taskText(tk) {
  if (tk.type === 'dojo') return t('daily.dojo', { title: t(tk.title, tk.vars), kind: t(`faction.${tk.kind}`) });
  if (tk.type === 'cpu') return t('daily.cpu', { level: t(`level.${tk.level}`) });
  return t(`daily.${tk.type}`, { n: tk.n });
}
function renderDaily() {
  const key = dateKey(), tasks = dailyTasks(key), d = dailyOf(more, key), n = streakNow(more, key);
  $('dailyBox').innerHTML = `<h3>${esc2(t('daily.title'))}${n ? `<small>${esc2(t('daily.streak', { n }))}</small>` : ''}</h3>`
    + tasks.map((tk, i) => `<button class="dtask${d.done[i] ? ' ok' : ''}" type="button" data-task="${i}"><i>${d.done[i] ? '✓' : ''}</i><span>${esc2(taskText(tk))}</span></button>`).join('');
  $('dailyDots').innerHTML = tasks.map((_, i) => `<b${d.done[i] ? ' class="ok"' : ''}></b>`).join('');
}
// メニューには印（3 つの点）だけ。押すと約束の中身が開く
$('btnDaily').onclick = () => { audio.ensure(); audio.move(); const box = $('dailyBox'); box.hidden = !box.hidden; $('btnDaily').setAttribute('aria-expanded', String(!box.hidden)); };
$('dailyBox').addEventListener('click', e => {
  const b = e.target.closest('[data-task]');
  if (!b) return;
  audio.ensure(); audio.move();
  const tk = dailyTasks(dateKey())[+b.dataset.task];
  if (tk.type === 'dojo') { dojoKind = tk.kind; startDojo(tk.kind, DOJO[tk.kind].findIndex(x => x.id === tk.id)); return; }
  settings.mode = 'cpu'; if (tk.type === 'cpu') settings.level = tk.level; save(); openScreen('setup');
});
// 出来事を毎日の約束に数える。3 つ果たした瞬間に、ユイの「また明日」
function dailyEvent(ev) {
  const r = dailyRecord(more, dateKey(), ev);
  more = r.more; saveMore(store, more);
  if (r.fresh) { pf.ev('daily_done', { streak: more.streak }); setTimeout(() => ui.toast(t('daily.done'), 2400), 1200); }
}

// ---- 十二段のぼり ----
let climb = null;
function startClimb() {
  audio.ensure();
  climb = newClimb((Date.now() ^ (Math.random() * 1e9)) >>> 0);
  settings.mode = 'cpu'; save();
  runClimbFloor();
}
function runClimbFloor() {
  const me = settings.chars[0], f = climbFloor(climb.floor, climb.seed, roster(unlocks(progress)), me);
  climb.cur = f;
  story = null; stut = null; tut = null;
  playChars = [me, f.opp];
  const seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0, cfg = f.cfg ? { ...CFG, ...f.cfg } : CFG;
  const kinds = [CHAR[me].faction, f.oppKind];
  match = createMatch({ cfg, kinds, seeds: [seed, seed + 7919], cpuAtk: [1, cpuAtkOf(f.oppKind, f.level)], rules: f.rules });
  ais = [null, makeAI(f.oppKind, f.level, seed, match.cfg)];
  humans = [0]; labels = [t('setup.you'), 'CPU'];
  arena(['akane_roof', 'asagi_tide', 'awai_bridge', 'awai_clock', 'bridge_star', 'gray_storm'][climb.floor % 6]);
  pf.ev('climb', { floor: climb.floor, lives: climb.lives, g: f.gimmick });
  const m0 = match;
  ui.setupVS(playChars, [t('climb.floor', { n: climb.floor }), t('climb.lives', { n: climb.lives })]);
  show('vs');
  clearTimeout(vsTimer);
  climb.go = () => { clearTimeout(vsTimer); if (match !== m0 || screen !== 'vs') return false; beginPlay(playChars, 1.6, false); return true; };
  vsTimer = setTimeout(climb.go, settings.reduceMotion ? 900 : 2000);
}
function finishClimb(r) {
  const won = r.winner === 0;
  climb = climbAfter(climb, won);
  if (won) more = { ...more, climbBest: Math.max(more.climbBest || 0, climb.top ? 12 : climb.floor - 1) };
  saveMore(store, more);
  dailyEvent({ type: won ? 'win' : 'match', level: climb.cur.level, maxChain: stats[0].maxChain, offsets: stats[0].offsets || 0 });
  if (won) audio.win(); else audio.lose();
  charas.finish(match, performance.now() / 1000);
  const title = climb.done ? t(climb.top ? 'climb.top' : 'climb.over', { n: more.climbBest || 0 }) : won ? t('climb.cleared', { n: climb.floor - 1 }) : t('climb.lost', { n: climb.lives });
  ui.renderResult({ title, best: [], statsHtml: statsHtmlOf(r), win: { id: playChars[won ? 0 : 1], expr: 'win' }, lose: { id: playChars[won ? 1 : 0], expr: 'lose' } });
  setResultMode('climb', won ? 'win' : 'lose');
  showGoal(won && !climb.done ? { kind: 'climb', left: 13 - climb.floor } : null);
  setTimeout(() => { show('result'); if (won && !climb.done) armAutoNext(); }, 900);
}

// ---- 稽古場 ----
let dojoKind = 'tsunagu', dojoSpeed = 'slow';
function renderDojoNow() {
  renderDojo($('dojoBody'), { kind: dojoKind, speed: dojoSpeed, list: DOJO[dojoKind], tiers: TIER[dojoKind], stars: more.dojo, open: i => isOpen(more.dojo, dojoKind, i) });
}
$('dojoBody').addEventListener('click', e => {
  const k = e.target.closest('[data-dojokind]'), sp = e.target.closest('[data-dojospeed]'), tr = e.target.closest('[data-dojo]');
  if (k) { dojoKind = k.dataset.dojokind; audio.move(); renderDojoNow(); return; }
  if (sp) { dojoSpeed = sp.dataset.dojospeed; audio.move(); renderDojoNow(); return; }
  if (tr) { audio.ensure(); startDojo(dojoKind, +tr.dataset.dojo); }
});
function startDojo(kind, i) {
  const st = DOJO[kind][i], mine = CHAR[settings.chars[0]];
  const hero = mine && mine.faction === kind ? mine.id : kind === 'tsunagu' ? 'hinata' : 'rin';
  clearTimeout(tutTimer); story = null; tut = null; arena('awai_clock');
  stut = { kind, steps: [st], idx: 0, misses: 0, frames: 0, watch: false, dojo: { i, speed: dojoSpeed }, stage: { id: 'dojo', hero, opp: 'komaT', oppKind: kind } };
  loadCharacter(hero);
  startStoryStep();
}
function dojoDone(st) {
  const d = stut.dojo, n = starsFor({ speed: d.speed, misses: stut.misses, auto: false });
  more = recordDojo(more, st.id, n); saveMore(store, more);
  dailyEvent({ type: 'dojo', id: st.id });
  pf.ev('dojo', { step: st.id, s: 'done', stars: n, speed: d.speed, misses: stut.misses });
  const f = $('okFlash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
  audio.win();
  ui.toast(`${t('dojo.clear')}　${'★'.repeat(n)}${'☆'.repeat(3 - n)}`, 1600);
  const keep = stut;
  tutLater(() => { if (stut !== keep) return; stut = null; match = null; $('tutLine').hidden = true; arena(null); openScreen('dojo'); }, 1800);
}

function handWhere(col, row) {
  const L = renderer.layout?.boards[0];
  if (!L) return null;
  const r = canvas.getBoundingClientRect();
  // ならべる派の盤はせり上がった分だけ上に描かれる
  const rise = match && match.players[0].kind === 'naraberu' ? match.players[0].board.rise || 0 : 0;
  return { x: r.left + L.X + (col + 0.5) * L.s, y: r.top + L.Y + (row - 0.5 - rise) * L.s };
}
function checkStoryTut(ev, humanInput) {
  if (!stut) return;
  // 見せ場: 消した色が向こうの盤に降った瞬間に、盤の外の 1 行で言う（1 話で教える 3 つ目「向こうに降る」。降るのは達成のあとのこともある）
  if (stut.steps[stut.idx].showcase && !stut.fell && ev.some(e => e.type === 'garbage' && e.p === 1)) { stut.fell = true; refreshStoryHelp(); }
  if (stut.done) return;
  const now = performance.now();
  stut.frames++;
  if (humanInput) { stut.lastInputAt = now; if (hand.playing) hand.stop(); }
  if (stut.dev !== lastDevice) refreshStoryHelp();
  stut.events.push(...ev);
  const st = stut.steps[stut.idx], b = match.players[0].board;
  // 連鎖の手ほどき: 消えるたびに、盤の外の 1 行で「何が起きたか」を数える
  const pop = ev.filter(e => e.type === 'pop' && e.p === 0).pop();
  if (pop) { stut.popped = true; if (hand.playing) hand.stop(); }
  if (pop && st.notes && pop.chain > stut.note) { stut.note = pop.chain; refreshStoryHelp(); hand.stop(); }
  if (st.goal(b, stut.events)) { storyStepDone(st); return; }
  // 置いたのに達成していない: 盤が落ち着いて次の組が出たら、何も言わずに同じ課題をやり直す（手本ももう一度）
  if (ev.some(e => e.type === 'lock' && e.p === 0)) stut.locked = true;
  if (stut.locked && !stut.retryAt && b.phase === 'fall' && b.piece && !(b.chain > 0) && !(st.pieces && stut.events.filter(e => e.type === 'lock' && e.p === 0).length < st.pieces)) stut.retryAt = now + 450;
  // ならべる派: 入れ替えて 2 秒たっても達成していなければ、やり直す（せり上げの課題では、入れ替えても何も起きない）
  if (stut.kind === 'naraberu' && st.id !== 'raise' && ev.some(e => e.type === 'swap' && e.p === 0)) stut.lastSwapAt = now;
  if (stut.kind === 'naraberu' && stut.lastSwapAt && !stut.retryAt && now - stut.lastSwapAt > (st.waitMs || 2000) && !b.S.some(v => v)) stut.retryAt = now;
  // 始めから消え始める課題（間の手ほどき）: 何もしないまま盤が静まったら、やり直す
  if (st.auto && stut.popped && !stut.retryAt && stut.kind === 'naraberu') { stut.calm = b.S.some(v => v) ? 0 : stut.calm + 1; if (stut.calm > 50) stut.retryAt = now; }
  // 見せ場で何かが消えたのに達成しないまま、盤が 2 秒静か: やり直す（連鎖のあとは操作を切っているので、ここで止まらないように）
  if (st.showcase && stut.popped && !stut.retryAt) {
    stut.calm = (stut.kind === 'tsunagu' ? b.phase === 'pop' : b.S.some(v => v)) ? 0 : stut.calm + 1;
    if (stut.calm > 120) stut.retryAt = now;
  }
  if (stut.retryAt && now >= stut.retryAt) { startStoryStep({ retry: true }); return; }
  storyHint(now);
}
// 遊び方・稽古の「次へ」は、試合の画面にいるときだけ進める（一時停止・設定・Playgama の一時停止の間は待つ。ほかの画面へ移ったらやめる）
function tutLater(fn, ms) {
  clearTimeout(tutTimer);
  const go = () => { if (screen === 'play') fn(); else if (['pause', 'options', 'controls'].includes(screen)) tutTimer = setTimeout(go, 300); };
  tutTimer = setTimeout(go, ms);
}
function storyStepDone(st) {
  stut.done = true;
  hand.stop();
  document.body.classList.remove('teach-raise');
  const keep = stut;
  if (stut.dojo) { dojoDone(st); return; }
  pf.ev('tut', { stage: story.stage.id, step: st.id, s: 'done', n: stut.misses, sec: Math.round(stut.frames / 60) });
  const f = $('okFlash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
  audio.move();
  // 大連鎖は、相手におじゃまが降り切るまで見せてから
  tutLater(() => {
    if (stut !== keep) return;
    stut.idx++;
    if (stut.idx < stut.steps.length) { startStoryStep(); return; }
    stut = null; $('tutLine').hidden = true; hand.stop();
    match = null;
    afterTutorial();
  }, st.showcase ? 2800 : st.notes ? 1400 : 900);
}

// 試合。負けるたびに 1 段（2 段まで）、相手の攻撃を弱く・助けを増やす（手加減）。1 話は VS を出さずに よーい だけ
function runStoryMatch() {
  const st = story.stage;
  clearTimeout(vsTimer);
  story.phase = 'match'; story.tries++; story.busy = false; breakDone = false;
  const seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0;
  const assist = assistFor(progress, st.route, st.id);
  const help = settings.storyHelp === false ? (assist ? stageHelp({ ...st, help: null }, assist) : null) : helpFor(progress, st.route, st.id);
  const cfg = st.cfg ? { ...CFG, ...st.cfg } : CFG;
  if (st.rules.coop) {
    // 共闘: 左が自分、右が仲間。負けるたびに灰の体力を減らす
    match = createCoop({ cfg, kinds: [st.heroKind, CHAR[st.ally].faction], seeds: [seed, seed + 7919], boss: { hp: st.rules.coop.hp * (1 - 0.2 * assist), power: st.rules.coop.power ?? 1 }, helps: [help, null] });
    ais = [null, makeAI(CHAR[st.ally].faction, st.level, seed, cfg)];
    labels = [CHAR[st.hero].name, CHAR[st.ally].name];
    playChars = [st.hero, st.ally];
  } else {
    const rules = assist && st.rules.shield ? { ...st.rules, shield: { ...st.rules.shield, open: st.rules.shield.open * (1 + assist) } } : st.rules;
    match = createMatch({ cfg, kinds: [st.heroKind, st.oppKind], seeds: [seed, seed + 7919], handicap: [0, -assist], cpuAtk: [1, stageCpuAtk(st)], setups: [st.setup || null, null], helps: [help, null], rules });
    ais = [null, makeAI(st.oppKind, st.level, seed, match.cfg)];
    labels = storyLabels(st);
    playChars = [st.hero, st.opp];
  }
  humans = [0];
  story.matchAt = performance.now();
  arena(st.bg);
  pf.ev('stage_start', { id: st.id, try: story.tries, assist });
  const me = story;
  let went = false;
  const go = () => {
    if (went || story !== me) return;
    went = true; me.go = null; clearTimeout(vsTimer);
    beginPlay(playChars, 1.6, false);
    charas.setShade(1, !!st.shade);
    if (assist) ui.toast(t('story.assist'), 1800);
  };
  if (st.id === STORY[st.route][0].id) { go(); return; }
  me.go = go;
  ui.setupVS(playChars, [t('setup.you'), st.rules.coop ? t('story.ally') : 'CPU'], { shade: !!st.shade, coop: !!st.rules.coop });
  show('vs');
  audio.voice(0, st.hero, 'select');
  vsTimer = setTimeout(go, settings.reduceMotion ? 900 : 2300);
}
const vsGo = () => {
  if (story && story.go) { story.go(); return; }
  if (climb && !climb.done && climb.go && climb.go()) return;
  startMatch();
};

function finishStage(r) {
  const st = story.stage;
  const res = r.winner === 0 ? 'win' : r.winner === 1 ? 'lose' : 'draw';
  const sec = Math.round(r.frames / 60);
  const rescued = match.rescued ? match.rescued[0] : 0;
  progress = recordStage(progress, st.route, st.id, res, { sec: r.frames / 60, rescued }); saveStory(store, progress);
  dailyEvent({ type: res === 'win' ? 'win' : 'match', level: st.level, maxChain: stats[0].maxChain, offsets: stats[0].offsets || 0 });
  pf.ev('stage_end', { id: st.id, res, sec, try: story.tries, mc: stats[0].maxChain, sent: Math.round(match.players[0].sent), got: Math.round(match.players[1].sent), resc: rescued });
  story.phase = 'result'; story.busy = false;
  if (res === 'win') audio.win(); else audio.lose();
  if (match.coop) charas.finish({ result: { winner: r.winner === 0 ? 0 : 1 } }, performance.now() / 1000, r.winner === 0);
  else charas.finish(match, performance.now() / 1000);
  const w = r.winner === -1 ? null : r.winner;
  const shade = !!st.shade && !breakDone;
  ui.renderResult({
    title: t(res === 'win' ? 'story.win' : res === 'draw' ? 'result.draw' : 'story.lose'), best: [], statsHtml: statsHtmlOf(r),
    win: w === null ? { id: playChars[0], expr: 'normal' } : match.coop ? { id: playChars[0], expr: w === 0 ? 'win' : 'lose' } : { id: playChars[w], expr: 'win', shade: shade && w === 1 },
    lose: w === null ? { id: playChars[1], expr: 'normal', shade } : match.coop ? { id: playChars[1], expr: w === 0 ? 'win' : 'lose' } : { id: playChars[1 - w], expr: 'lose', shade: shade && w === 0 },
  });
  setResultMode('story', res);
  showGoal(res === 'win' ? goalAfter(progress, st.route) : null);
  setTimeout(() => { if (story && story.phase === 'result') { show('result'); if (res === 'win') armAutoNext(); } }, 900);
}
// 結果の画面のボタン: 物語（勝ち→つぎへ、負け→コツ・もう一回・2 回負けたら とばす）と、ふつうの対戦
function setResultMode(mode, res) {
  showGoal(null);
  // 報酬つき広告で続ける札: のぼりで灯が尽きて終わったときだけ（1 回ののぼりにつき 1 回・場が対応しているとき）
  $('btnRevive').hidden = !(mode === 'climb' && canRevive(climb) && pf.rewardedOk);
  if (mode === 'climb') {
    $('btnAgain').hidden = true; $('btnSetup').hidden = true; $('btnStorySkip').hidden = true; $('resultTip').hidden = true;
    $('btnStoryNext').hidden = climb.done || res !== 'win'; $('btnStoryRetry').hidden = climb.done || res === 'win';
    $('btnStoryNext').textContent = t('climb.next'); $('btnStoryRetry').textContent = t('climb.again');
    return;
  }
  $('btnStoryNext').textContent = t('story.next'); $('btnStoryRetry').textContent = t('story.retry');
  const isStory = mode === 'story';
  $('btnAgain').hidden = isStory; $('btnSetup').hidden = isStory;
  $('btnStoryNext').hidden = !(isStory && res === 'win');
  $('btnStoryRetry').hidden = !(isStory && res !== 'win');
  $('btnStorySkip').hidden = !(isStory && res !== 'win' && canSkip(progress, story.stage.route, story.stage.id));
  $('resultTip').hidden = !(isStory && res !== 'win');
  if (isStory && res !== 'win') $('resultTip').textContent = t(story.stage.tipsKey);
}
async function storyNext() {
  if (adWaiting || !story || story.busy || story.phase !== 'result') return;
  story.busy = true;
  const me = story, st = me.stage;
  await adBreak('stage_next');
  if (story !== me) return;
  arena(null);
  await talk(st.outroWin, 'win', { bg: st.breakBg && breakDone ? st.breakBg : st.bg });
  if (story !== me) return;
  goNextStage(st.id);
}
// 次の話へ。12 話のあとは結末の会話 → 主人公を選ぶ画面へ（もう一人の物語・解禁を案内する）
function goNextStage(id) {
  const route = routeOf(id), next = nextStageId(route, id);
  if (next) startStory(route, next);
  else if (story) endRoute(route);
}
// 結末の会話だけを出す（本当の結末の途中で閉じた人が、選ぶ画面で札を選んだとき）
function resumeEnding(route) {
  match = null; tut = null; stut = null; starting = false; sceneBg = null; arena(null);
  story = { stage: stagesOf(route).at(-1), phase: 'ending', tries: 0, busy: true, go: null };
  loadCharacter('yui');
  endRoute(route);
}
async function endRoute(route) {
  const me = story, end = endingFor(progress, route);
  me.phase = 'ending'; me.busy = true;
  arena(null);
  for (const sc of end === 'none' ? [] : ENDINGS[end]) {
    await talk(sc, 'end', { hero: end === 'true' ? 'hinata' : me.stage.hero });
    if (story !== me) return;   // 結末の途中でメニューへ戻った
  }
  pf.ev('ending', { route, end });
  if (end === 'true') { progress = markTrueSeen(progress); saveStory(store, progress); }
  quitToMenu();
  // 主人公をもう一度選ばせない: メニューに戻り、ひとことだけ出す（メニューの「物語」は、もう一人の話へつながる）
  const other = ROUTES.find(r => r !== route && !progress.routes[r].done) || null;
  ui.toast(t(other ? 'story.otherHero' : end === 'true' ? 'story.allOpen' : 'story.over'), 4200);
}
async function storyRetry() {
  if (adWaiting || !story || story.busy || story.phase !== 'result') return;
  story.busy = true;
  const me = story;
  await adBreak('stage_retry');
  if (story !== me) return;
  runStoryMatch();
}
async function storySkip() {
  if (adWaiting || !story || story.busy || story.phase !== 'result') return;
  story.busy = true;
  const me = story, id = story.stage.id;
  progress = skipStage(progress, story.stage.route, id); saveStory(store, progress);
  pf.ev('stage_skip', { id });
  await adBreak('stage_skip');
  if (story !== me) return;
  goNextStage(id);
}

// おまけの一戦: 五十年おくれのアカリ対シズク。会話は物語と同じ画面、試合はふつうの段のCPU戦（どちらで遊ぶかは、いま選んでいる派）
async function startBonus() {
  match = null; tut = null; stut = null; starting = false; sceneBg = null; arena(null);
  const me = { stage: { ...BONUS, hero: 'akari', route: 'bonus', rules: {}, opp: 'shizuku' }, phase: 'talk', tries: 0, busy: true, go: null };
  story = me;
  await Promise.all(['akari', 'shizuku'].map(loadCharacter));
  await talk(BONUS.intro, 'intro', { hero: 'akari' });
  if (story !== me) return;
  story = null;
  settings.mode = 'cpu';
  fixedMatch = { chars: ['akari', 'shizuku'], level: BONUS.level, bonus: true };
  pf.ev('bonus', {});
  startFlow();
}

// おまけの一戦に勝った: しるしを付けて、結びの会話を流してから地図へ
async function bonusWon() {
  audio.win(); charas.finish(match, performance.now() / 1000);
  fixedMatch = null;
  progress = markBonus(progress); saveStory(store, progress);
  pf.ev('bonus', { s: 'win' });
  const me = { stage: { ...BONUS, hero: 'akari', route: 'bonus', rules: {}, opp: 'shizuku' }, phase: 'talk', tries: 0, busy: true, go: null };
  story = me;
  await new Promise(res => setTimeout(res, 900));
  if (story !== me) return;
  match = null;
  await talk(BONUS.outroWin, 'win', { hero: 'akari' });
  if (story !== me) return;
  story = null;
  openScreen('menu');
}

// 試合の背景（盤の後ろ）。id が無ければ消す。会話・メニューの画面は自分の背景を持つ
function arena(id) {
  const el = $('arena');
  if (settings.arenaDim === 'off') id = null;
  if (!id) { el.classList.remove('on'); el.dataset.bg = ''; return; }
  if (el.dataset.bg === id) { el.classList.add('on'); return; }
  el.dataset.bg = id;
  const front = el.querySelector('.ar.on'), back = [...el.querySelectorAll('.ar')].find(x => x !== front);
  back.style.backgroundImage = `url("${bgUrl(id)}")`;
  back.classList.add('on'); if (front) front.classList.remove('on');
  el.classList.add('on');
}
function preloadArena(st) { for (const id of [st.bg, st.breakBg]) if (id) { const im = new Image(); im.src = bgUrl(id); } }

// 雲が割れる（4 話）: 両方の盤を止め、背景と曲を替え、さかさの盤がもどり、影が人になる。盤を横切る帯は出さない
let breakDone = false, flipAt = -1;
const FLIP_SEC = 1.1;
const breakWanted = () => !!story && story.phase === 'match' && !breakDone && countdown <= 0 && honkiLeft <= 0 && !!match && !match.result && breakDue(match, story.stage.rules, stats[0].maxChain);
function startBreak(nowSec) {
  const st = story.stage, line = st.mid.find(e => e.key);
  breakDone = true; honkiLeft = HONKI.holdSec + 0.4; flipAt = nowSec;
  arena(st.breakBg);
  const f = $('okFlash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
  charas.setShade(1, false); charas.mood(1, 'ouch', nowSec, 2);
  labels = storyLabels(st);
  renderer.glowBoard(1, nowSec, 2.4);
  $('honkiFace').src = new URL(spritePath(st.opp, line.expr), BASE_URL).href;
  $('honkiText').textContent = t(line.key);
  $('honkiBox').hidden = false;
  audio.honki();
  pf.ev('sky_break', { id: st.id, sec: Math.round(match.frame / 60) });
}
// 相手の盤の向き: 1 ふつう、-1 さかさ（雲が割れると、回ってもどる）
function flipNow(nowSec) {
  if (!story || story.phase !== 'match' && story.phase !== 'result' || !match || !match.rules || !match.rules.flip) return null;
  if (!breakDone) return -1;
  if (settings.reduceMotion) return 1;
  const k = Math.min(1, Math.max(0, (nowSec - flipAt) / FLIP_SEC));
  return -Math.cos(k * Math.PI);
}
// 間（ま）: 連鎖の最後の猶予・連鎖で浮いているパネルがある間。slow の試合と修行では、この間だけ時間がゆっくりになる
function inGap(pl) {
  const b = pl.board;
  if (pl.kind === 'tsunagu') return b.phase === 'fall' && b.chain > 0 && b.frame <= b.lingerUntil;
  for (let i = TOP * 6; i < b.S.length; i++) if (b.S[i] === 3 && b.F[i]) return true;
  return false;
}
function timeScale() {
  if (stut) {
    const st = stut.steps[stut.idx], pl = match.players[0];
    if (stut.dojo) return stut.dojo.speed === 'slow' ? (st.gapSlow && (inGap(pl) || pl.board.phase === 'pop') ? st.gapSlow : 0.6) : 1;
    return st.gapSlow && (inGap(pl) || pl.board.phase === 'pop') ? st.gapSlow : 1;
  }
  const k = (story || (match && match.practice)) ? settings.gameSpeed || 1 : 1;   // 物語・れんしゅうだけ、試合の速さの設定が効く
  if (story && story.phase === 'match' && match.rules && match.rules.slow && humans.includes(0) && inGap(match.players[0])) return match.rules.slow * k;
  return k;
}

// CPU戦の相手が「おまかせ」なら、試合ごとに選び直す
function rollOpponent() {
  if (settings.mode === 'cpu' && settings.oppRandom) { const list = roster(unlocks(progress)); playChars[1] = list[Math.floor(Math.random() * list.length)].id; }
}

// VS 演出をはさんで始める（練習は演出なし）
let vsTimer = 0;
function startFlow() {
  if (starting) return;
  if (settings.mode === 'practice') { startMatch(); return; }
  starting = true;
  playChars = fixedMatch ? fixedMatch.chars.slice() : settings.chars.slice();
  if (!fixedMatch) rollOpponent();
  const cpu = settings.mode === 'cpu';
  ui.setupVS(playChars, cpu ? [t('setup.you'), 'CPU'] : ['1P', '2P']);
  // VS の左右の色は、出てくる人の色
  playChars.forEach((id, i) => CHAR[id] && $('vs').style.setProperty(i ? '--vsr' : '--vsl', CHAR[id].color.main));
  show('vs');
  audio.voice(0, playChars[0], 'select');
  clearTimeout(vsVoiceTimer);
  vsVoiceTimer = setTimeout(() => { if (screen === 'vs') audio.voice(1, playChars[1], 'select'); }, 700);
  clearTimeout(vsTimer);
  vsTimer = setTimeout(() => startMatch(), settings.reduceMotion ? 900 : 2300);
}
$('vs').addEventListener('click', () => { if (screen === 'vs') vsGo(); });

function startMatch(demo = false, seedFix = null) {
  clearTimeout(vsTimer);
  breakDone = false; arena(demo ? null : freeArena());
  starting = false;
  tut = null; $('tutBar').hidden = true;
  const seed = seedFix ?? (Date.now() ^ (Math.random() * 1e9)) >>> 0; // seedFix: 紹介動画などで同じ試合を再現する
  const practice = settings.mode === 'practice' && !demo;
  settings.chars = unlockedChars(settings.chars, unlocks(progress));
  if (!demo && settings.mode !== 'cpu') playChars = settings.chars.slice();
  if (demo) playChars = settings.chars.slice();
  // あそびかたのあとなどで試合のキャラが欠けていたら、選択中のキャラで補う
  if (!playChars.every(id => CHAR[id])) { playChars = settings.chars.slice(); rollOpponent(); }
  const kinds = playChars.map(id => CHAR[id].faction);
  const cpu = settings.mode === 'cpu' || practice;
  if (practice) {
    match = createPractice({ cfg: CFG, kind: kinds[0], seed });
    ais = [null];
    labels = [t('setup.you')];
  } else {
    const lv = !demo && fixedMatch ? fixedMatch.level : settings.level;
    const cpuAtk = [demo ? cpuAtkOf(kinds[0], lv) : 1, cpu ? cpuAtkOf(kinds[1], lv) : 1];
    match = createMatch({ cfg: CFG, kinds, seeds: [seed, seed + 7919], handicap: settings.handicap.slice(), cpuAtk });
    labels = demo ? ['CPU', 'CPU'] : cpu ? [t('setup.you'), 'CPU'] : ['1P', '2P'];
    ais = [demo ? makeAI(kinds[0], lv, seed + 1) : null, cpu ? makeAI(kinds[1], lv, seed) : null];
  }
  humans = demo ? [] : cpu ? [0] : [0, 1];
  beginPlay(practice ? [playChars[0], null] : playChars, practice ? 0.8 : 1.6, !cpu);
  $('practiceBar').hidden = !practice;
}

// 物語の外の試合の背景（たどり着いた場所から、試合ごとに 1 つ）
function freeArena() {
  const seen = ROUTES.flatMap(r => progress.routes[r].cleared.map(id => stageById(id).bg));
  const list = [...new Set(['akane_roof', 'asagi_tide', ...seen])];
  return list[Math.floor(Math.random() * list.length)];
}

function beginPlay(ids, cd, twoP, { keepScene = false } = {}) {
  clearTimeout(vsVoiceTimer); audio.stopVoices();
  applyInputSettings();
  input.setMode(twoP);
  stats = [{ maxChain: 0 }, { maxChain: 0 }];
  // 物語の仕掛けのある試合は、開始の合図の前に札と実演（28c-1）
  const ist = cd > 0 && story && story.phase === 'match' ? story.stage : null;
  introCards = ist ? ruleCards(ist.rules) : []; introDur = ist ? introSec(ist.rules) : 0; introSaid = -1;
  countdown = cd + introDur; countdownMax = countdown || 1.6; lampsLit = 0;
  drag = null; gesture = null; mouse.cancel(); raiseHold.clear(); raiseTap.forEach(r => r.clear());
  honkiCount = 0; honkiLeft = 0; $('honkiBox').hidden = true;
  input.reset();
  acc = 0; last = performance.now();
  phys.reset(); charas.reset(); charas.setChars(ids); audio.loadVoices(ids.filter(id => id && hasVoice(id)));
  juice.clear(); koActive = false;
  if (!keepScene) {
    renderer.clearFx();
    charas.start(performance.now() / 1000 + 0.4);
    audio.bgm(null); audio.bgm('battle');
  } else if (!audio.bgmName) audio.bgm('battle');
  pinchUntil = 0; dangerSince = null;
  show(null);
  setupTouch();
  updateCursor();   // 盤の上のマウスの形（つなぐ派は指す・ならべる派はつかむ）を、始まった時点で合わせる
}

function makeAI(kind, level, seed, cfg = CFG) {
  return kind === 'tsunagu' ? createTsunaguAI(level, cfg, { seed }) : createNaraberuAI(level, cfg, { seed });
}

function pause() { if (!match || match.result) return; pausedAt = performance.now(); show('pause'); }
function resume() { show(null); input.reset(); last = performance.now(); acc = 0; if (stut && !stut.done) refreshStoryHelp(); }

// ---- チュートリアル ----
function startTutorial(kind) {
  const mine = CHAR[settings.chars[0]];
  const id = mine && mine.faction === kind ? mine.id : charsOf(kind)[0].id;
  tut = { kind, idx: 0, id };
  startTutStep();
}
function startTutStep() {
  clearTimeout(tutTimer);
  const step = TUTORIALS[tut.kind][tut.idx];
  tut.events = []; tut.done = false;
  match = createPractice({ cfg: tutorialCfg(CFG, tut.kind, step), kind: tut.kind, seed: 7 + tut.idx, setup: step.setup, pending: step.pending || 0 });
  ais = [null]; labels = [t('setup.you')]; humans = [0];
  playChars = [tut.id, null];
  const keep = tut;
  beginPlay([tut.id, null], 0, false);
  tut = keep;
  $('practiceBar').hidden = true;
  $('tutBar').hidden = false;
  $('tutStep').textContent = t('tut.step', { faction: kindName(tut.kind), n: tut.idx + 1, total: TUTORIALS[tut.kind].length, title: step.title });
  renderTutText();
}
function nextTutStep() {
  tut.idx++;
  if (tut.idx >= TUTORIALS[tut.kind].length) {
    ui.toast(t('tut.clear'), 1600);
    audio.win();
    tutLater(() => quitToMenu(), 1700);
    tut.done = true;
    return;
  }
  startTutStep();
}
function checkTutorial(ev) {
  if (!tut || tut.done) return;
  tut.events.push(...ev);
  const step = TUTORIALS[tut.kind][tut.idx];
  if (step.goal(match.players[0].board, tut.events)) {
    tut.done = true;
    ui.toast(t('tut.done'));
    audio.move();
    tutLater(() => { if (tut) nextTutStep(); }, 1400);
  }
}

addEventListener('keydown', e => {
  if (e.repeat && ['KeyP', 'Enter', 'Backspace'].includes(e.code)) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Quote', 'Semicolon'].includes(e.code) && screen === 'play') e.preventDefault();
  audio.ensure();
  // キーを押したら、マウスの狙いは捨てる（最後に触った入力が勝つ）
  mouse.cancel(); setDevice('key');
  // Esc はブラウザが全画面の解除に使うので使わない（Playgama の要件 1.5.2）。一時停止は P
  const pauseKey = e.code === 'KeyP' && !keyBound('KeyP');
  if (screen === 'play') { if (pauseKey) pause(); return; }
  if (screen === 'pause' && (pauseKey || e.code === 'Backspace')) { e.preventDefault(); resume(); return; }
  if (screen === 'loading') return;
  if (screen === 'opening') { if (['Enter', 'Space', 'ArrowRight'].includes(e.code)) { e.preventDefault(); opening.next(); } else if (e.code === 'Backspace') { e.preventDefault(); opening.skip(); } return; }
  // 題名: ボタンに当てて Enter/Space なら、そのボタン（オープニング・つづきから）。ほかのキーはメニューへ
  if (screen === 'title') { if (['Enter', 'Space'].includes(e.code) && document.activeElement && document.activeElement.closest && document.activeElement.closest('#title button')) return; if (!/^(Shift|Control|Alt|Meta|Tab|CapsLock|F\d+$)/.test(e.code)) goMenu(); return; }
  if (screen === 'vs') { if (['Enter', 'Space'].includes(e.code)) vsGo(); return; }
  if (screen === 'controls' && controls.waiting) return;
  // メニュー類: 矢印で選び、Enter/Space で決定（ボタンの標準動作）、Backspace で戻る
  const root = $(screen);
  if (!root) return;
  if (e.code === 'Backspace') { e.preventDefault(); back(); return; }
  const dir = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.code];
  if (dir && !(document.activeElement && document.activeElement.type === 'range' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight'))) { e.preventDefault(); ui.moveFocus(root, dir); }
});
addEventListener('blur', () => { if (screen === 'play') pause(); });
// 画面のボタンの音（Playgama の要件 3.3.1）。盤の操作のパッドとせり上げは除く。audio.move() と同じ音なので、
// 同じ押しで両方が呼ばれても 1 回だけ鳴る（同じ音は 0.05 秒あけないと鳴らない）
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('button');
  if (b && !b.closest('.pad') && b.id !== 'raiseBtn') audio.ui();
}, true);
// 長押し・右クリックでブラウザのメニューを出さない（Playgama の要件 1.4.5。右クリックはマウスの回転に使う）
addEventListener('contextmenu', e => e.preventDefault());
// 場の一時停止（広告・タブを隠した）: 試合中なら止め、音も止める。戻ったら音だけ再開（試合は「つづける」で）
pf.onPause(paused => {
  if (paused) { if (screen === 'play') pause(); audio.suspend(); } else audio.resumeCtx();
});
// そのキーが操作に割り当てられているか（割り当てたキーは一時停止に使わない）
function keyBound(code) { return ['p1', 'p2'].some(p => Object.values(settings.keys[p]).some(list => list.includes(code))); }

// ゲームパッドでメニューを操作する（十字キー・スティックで選ぶ・A か Start で決定・B で戻る）。
// メニューのボタンは割り当てに関係なく固定（割り当てを変えてもメニューから出られなくならないように）
function padMenu() {
  if (screen === 'play' || screen === 'loading') return;
  input.pollPads(() => (navigator.getGamepads ? navigator.getGamepads() : []));
  const m = n => input.padMenu(n);
  const root = $(screen);
  if (screen === 'story') {
    if (talkCtl && input.padRawPressed(0)) talkCtl.next();
    else if (talkCtl && input.padRawPressed(3)) talkCtl.skip();
    input.endFrame();
    return;
  }
  // 割り当て待ちの間は、押したボタンを割り当てに使う（メニューは動かさない）
  if (screen === 'controls' && controls.waiting) { input.endFrame(); return; }
  if (screen === 'opening') { if (m('ok')) opening.next(); else if (m('back')) opening.skip(); }
  else if (screen === 'title' && m('ok')) goMenu();
  else if (screen === 'vs' && m('ok')) vsGo();
  else if (screen === 'pause' && input.padRawPressed(9)) resume();
  else if (root) {
    const f0 = document.activeElement;
    if (f0 && f0.type === 'range' && root.contains(f0) && (m('left') || m('right'))) {
      f0.value = String(+f0.value + (m('right') ? 1 : -1) * (+f0.step || 1));
      f0.dispatchEvent(new Event('input', { bubbles: true }));
      f0.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      if (m('up') || m('left')) ui.moveFocus(root, -1);
      if (m('down') || m('right')) ui.moveFocus(root, 1);
    }
    if (m('ok')) { const f = document.activeElement; if (f && root.contains(f)) f.click(); }
    if (m('back')) back();
  }
  input.endFrame();
}

// 結果の画面の成績（両方の盤）
function statsHtmlOf(r) {
  const sec = Math.round(r.frames / 60);
  return match.players.map((p, i) => `
    <div class="stat"><b>${labels[i] === CHAR[playChars[i]].name || labels[i] === t('story.shadow') ? t('stat.headSolo', { name: labels[i], faction: kindName(p.kind) }) : t('stat.head', { label: labels[i], name: CHAR[playChars[i]].name, faction: kindName(p.kind) })}</b>
    <span>${t('stat.chain', { n: stats[i].maxChain })}</span><span>${t('stat.sent', { n: Math.round(p.sent) })}</span><span>${t('stat.offsets', { n: stats[i].offsets || 0 })}</span></div>`).join('')
    + `<div class="stat time">${t('stat.time', { m: Math.floor(sec / 60), s: sec % 60 })}</div>`;
}

function finish() {
  if (story && story.phase === 'match') { finishStage(match.result); return; }
  if (climb && !climb.done && climb.cur) { finishClimb(match.result); return; }
  const r = match.result;
  const cpu = settings.mode === 'cpu';
  cpuMatchesDone++;
  setResultMode(null);
  let title;
  if (r.winner === -1) title = t('result.draw');
  else if (cpu) title = t(r.winner === 0 ? 'result.youWin' : 'result.cpuWin');
  else title = t('result.pWin', { label: labels[r.winner], name: CHAR[playChars[r.winner]].name });
  if (cpu && r.winner === 0) audio.win(); else if (cpu && r.winner === 1) audio.lose(); else audio.win();
  charas.finish(match, performance.now() / 1000);
  // 戦績
  const result = r.winner === -1 ? 'draw' : r.winner === 0 ? 'win' : 'lose';
  const lv = fixedMatch ? fixedMatch.level : settings.level;
  const best = recordResult(records, { mode: settings.mode, level: lv, chars: playChars, result, maxChain: stats[0].maxChain, attack: match.players[0].sent });
  saveRecords(store, records);
  if (fixedMatch && fixedMatch.bonus && r.winner === 0) { bonusWon(); return; }
  const badges = [];
  if (best.newBestChain) badges.push(t('badge.chain', { n: stats[0].maxChain }));
  if (best.newBestAttack) badges.push(t('badge.attack', { n: Math.round(match.players[0].sent) }));
  // CPU戦: 勝ったら次の段へ、負けたらひとことのコツ
  if (cpu && r.winner === 0 && !fixedMatch) {
    const next = LEVEL_NAMES[LEVEL_NAMES.indexOf(lv) + 1];
    if (next) badges.push(t('badge.next', { level: levelName(next) }));
  } else if (cpu && r.winner === 1) {
    badges.push(tipOf(match.players[0].kind));
  }
  if (cpu) dailyEvent({ type: r.winner === 0 ? 'win' : 'match', level: lv, maxChain: stats[0].maxChain, offsets: stats[0].offsets || 0 });
  const statsHtml = statsHtmlOf(r);
  const w = r.winner === -1 ? null : r.winner;
  ui.renderResult({
    title, best: badges, statsHtml,
    win: w === null ? { id: playChars[0], expr: 'normal' } : { id: playChars[w], expr: 'win' },
    lose: w === null ? { id: playChars[1], expr: 'normal' } : { id: playChars[1 - w], expr: 'lose' },
  });
  setTimeout(() => show('result'), 900);
}

// ---- タッチ ----
let touchKind = null;
function setupTouch() {
  if (!mobile) return;
  touchKind = match.players[0].kind;
  $('padT').hidden = touchKind !== 'tsunagu';
  $('padN').hidden = touchKind !== 'naraberu';
}
for (const btn of document.querySelectorAll('[data-pad]')) {
  const n = btn.dataset.pad;
  const down = e => { e.preventDefault(); audio.ensure(); input.press(0, n); btn.classList.add('down'); };
  const up = e => { e.preventDefault(); input.release(0, n); btn.classList.remove('down'); };
  btn.addEventListener('pointerdown', down);
  btn.addEventListener('pointerup', up);
  btn.addEventListener('pointercancel', up);
  btn.addEventListener('pointerleave', up);
}
let drag = null, gesture = null;
// ---- マウス（パソコン）: つなぐ派は、マウスの横の位置で組が列を追い、左クリックで落とす。右クリック・ホイールで回す（「クリックで落とす」を切ると左クリックも回す） ----
const mouse = createTsunaguMouse();
let lastDevice = mobile ? 'touch' : 'mouse';   // 最後に触った入力（遊び方の 1 行と手本の手を合わせる）
const mouseOn = () => !mobile && match && screen === 'play' && humans.length === 1 && humans[0] === 0 && match.players[0].kind === 'tsunagu';
// マウスの位置 → 自分の盤のマス（x: 列、y: 行。盤の外なら null）
function tsunaguCellAt(e) {
  const L = renderer.layout?.boards[0];
  if (!L) return null;
  const r = canvas.getBoundingClientRect();
  const px = e.clientX - r.left - L.X, py = e.clientY - r.top - L.Y;
  if (px < -L.s * 0.5 || px > L.s * 6.5 || py < -L.s * 1.5 || py > L.s * 12) return null;
  return { x: Math.floor(px / L.s), y: Math.floor(py / L.s) + 1 };
}
canvas.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || !mouseOn()) return;
  const c = tsunaguCellAt(e);
  if (c) { mouse.aim(c.x); setDevice('mouse'); }
});
canvas.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse') { setDevice(mobile ? 'touch' : 'mouse'); return; }
  setDevice('mouse');
  if (!mouseOn()) return;
  const c = tsunaguCellAt(e);
  if (!c) return;
  audio.ensure();
  e.preventDefault();
  if (e.button === 2) { mouse.rotate('b'); return; }
  if (e.button !== 0) return;
  // 左クリックの意味は設定だけで決める。組の上かどうかで変えると、落ちてくる組と重なった瞬間だけ回ってしまう（2026-11-28）
  if (settings.mouseDrop === false) { mouse.rotate('b'); return; }
  mouse.aim(c.x); mouse.drop();
});
canvas.addEventListener('contextmenu', e => { if (match && screen === 'play') e.preventDefault(); });
let wheelAt = 0;
canvas.addEventListener('wheel', e => {
  if (!mouseOn()) return;
  e.preventDefault();
  if (e.timeStamp - wheelAt < 120 || !e.deltaY) return; // トラックパッドの細かい回転で回りすぎない
  wheelAt = e.timeStamp;
  mouse.rotate(e.deltaY < 0 ? 'a' : 'b');
  setDevice('mouse');
}, { passive: false });
// 振動（設定でオフ可）: 入れ替え・消去・おじゃま着地で短く
function buzz(ev) {
  if (!settings.vibrate) return;
  let ms = 0, pad = 0;
  for (const e of ev) {
    if (!humans.includes(e.p)) continue;
    if (e.type === 'garbage') { ms = Math.max(ms, 30); pad = Math.max(pad, 0.7); }
    else if (e.type === 'pop') { ms = Math.max(ms, 15); if (e.chain >= 3) pad = Math.max(pad, 0.45); }
    else if (e.type === 'swap') ms = Math.max(ms, 8);
  }
  if (ms && mobile && navigator.vibrate) try { navigator.vibrate(ms); } catch { /* 振動できない端末 */ }
  // コントローラー: 大きな連鎖とおじゃまが降ったときだけ（コントローラーで遊んでいるとき）
  if (pad && lastDevice === 'pad') input.rumble(0, pad > 0.6 ? 160 : 90, pad);
}
function cellAt(e) {
  const L = renderer.layout?.boards[0];
  if (!L || !match) return null;
  const b = match.players[0].board;
  const r = canvas.getBoundingClientRect();
  const px = e.clientX - r.left - L.X, py = e.clientY - r.top - L.Y + b.rise * L.s;
  const x = Math.floor(px / L.s), y = Math.floor(py / L.s) + TOP;
  if (x < 0 || x > 5 || y < TOP || y > BOTTOM) return null;
  return { x, y };
}
// つなぐ派のジェスチャー（スマホ・設定が gesture のとき）
canvas.addEventListener('pointerdown', e => {
  if (!match || screen !== 'play' || !mobile || settings.touch !== 'gesture' || match.players[0].kind !== 'tsunagu') return;
  const L = renderer.layout?.boards[0];
  if (!L) return;
  audio.ensure();
  if (!gesture) gesture = createTsunaguGesture({ cell: L.s, width: canvas.clientWidth, flick: { soft: 8, mid: 12, hard: 17 }[settings.flick] || 12 });
  const r = canvas.getBoundingClientRect();
  gesture.down(e.clientX - r.left, e.clientY - r.top, e.timeStamp / 1000);
  try { canvas.setPointerCapture(e.pointerId); } catch { /* 指を追えない環境でも操作は続ける */ }
});
canvas.addEventListener('pointermove', e => { if (gesture) { const r = canvas.getBoundingClientRect(); gesture.move(e.clientX - r.left, e.clientY - r.top, e.timeStamp / 1000); } });
canvas.addEventListener('pointerup', e => { if (gesture) { const r = canvas.getBoundingClientRect(); gesture.up(e.clientX - r.left, e.clientY - r.top, e.timeStamp / 1000); } });
canvas.addEventListener('pointercancel', () => gesture && gesture.cancel());
canvas.addEventListener('pointerdown', e => {
  if (!match || screen !== 'play' || match.players[0].kind !== 'naraberu') return;
  if (e.pointerType === 'mouse' && humans.length === 1) return;   // 1 人で遊ぶときのマウスは下の onMouseButtons で
  const c = cellAt(e);
  if (!c) return;
  audio.ensure();
  grabAt(c, e.pointerId);
});
// ブロックをつかむ（つかんだまま動かした列まで運ぶ）
function grabAt(c, pointerId) {
  const b = match.players[0].board;
  b.cursor = { x: Math.min(4, c.x), y: c.y };
  drag = { col: c.x, y: c.y, rc: b.riseCount, c: b.C[c.y * 6 + c.x], target: c.x, pending: null, active: true };
  try { canvas.setPointerCapture(pointerId); } catch { /* 指を追えない環境でも操作は続ける */ }
  updateCursor();
}
// ならべる派のマウス（1 人で遊ぶとき）: 左で境目を押して離すと入れ替え、境目から動かすとつかんで運ぶ、ブロックの上で押すとつかむ、右を押している間せり上げ。
// 2 つ目に押した・離したボタン（左を押したまま右など）は pointerdown/up ではなく pointermove で来るので、buttons の変化で見る
const naraberuMouseOn = () => !mobile && match && screen === 'play' && humans.length === 1 && humans[0] === 0 && match.players[0].kind === 'naraberu';
let mouseBtns = 0, borderPress = null;   // borderPress: 境目で押して、入れ替えかつかむかをまだ決めていない
function naraberuLeftDown(e) {
  const L = renderer.layout?.boards[0];
  if (!L) return;
  const r = canvas.getBoundingClientRect(), bd = match.players[0].board;
  const hit = startNaraberuPointer(e.clientX - r.left - L.X, e.clientY - r.top - L.Y + bd.rise * L.s, L.s);
  if (!hit) return;
  audio.ensure();
  if (hit.swapAt) { borderPress = { x0: e.clientX, x: hit.swapAt.x, row: hit.swapAt.row, rc: bd.riseCount }; return; }
  const c = cellAt(e);
  if (c) grabAt(c, e.pointerId);
  // 動かさずに離したら、いちばん近い境目の 2 枚を入れ替える（真ん中寄りのクリックが空振りしない。11/28「つっかかる」）
  if (c && drag) drag.click = { x0: e.clientX, col0: c.x, b: nearestBorder(e.clientX - r.left - L.X, L.s), row: hit.drag.row, rc: bd.riseCount };
}
// 境目から動かした: 動かした向きと反対側のブロックをつかむ（右へ動かしたら左のブロックを右へ運ぶ）
function borderToDrag(e) {
  const bp = borderPress, b = match.players[0].board;
  borderPress = null;
  const y = TOP + bp.row - (b.riseCount - bp.rc);
  if (y < TOP || y > BOTTOM) return;
  const col = e.clientX > bp.x0 ? bp.x : bp.x + 1;
  b.cursor = { x: bp.x, y };
  drag = { col, y, rc: b.riseCount, c: b.C[y * 6 + col], target: col, pending: null, active: true };
  const now = cellAt(e);
  if (now) drag.target = now.x;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* 追えなくても操作は続ける */ }
  updateCursor();
}
function naraberuLeftUp(e) {
  const L = renderer.layout?.boards[0], k = drag && drag.click;
  if (k && L && match && drag.col === k.col0 && drag.pending == null && Math.abs(e.clientX - k.x0) < 0.3 * L.s) {
    const b = match.players[0].board, y = TOP + k.row - (b.riseCount - k.rc);
    if (y >= TOP && y <= BOTTOM) { b.cursor = { x: k.b, y }; input.tap(0, 'a'); }
  }
  if (borderPress) {
    const bp = borderPress, b = match && match.players[0].board;
    borderPress = null;
    const y = b ? TOP + bp.row - (b.riseCount - bp.rc) : -1;
    if (b && y >= TOP && y <= BOTTOM) { b.cursor = { x: bp.x, y }; input.tap(0, 'a'); }
  }
  endDrag();
}
function onMouseButtons(e) {
  if (e.pointerType !== 'mouse') return;
  const ch = mouseButtonsChange(mouseBtns, e.buttons);
  mouseBtns = e.buttons;
  if (ch.rightUp) raiseHold.up('mouse');
  if (!naraberuMouseOn()) { borderPress = null; return; }
  if (ch.leftUp) naraberuLeftUp(e);
  const onCanvas = e.target === canvas;
  if (ch.rightDown && onCanvas) { setDevice('mouse'); audio.ensure(); raiseHold.down('mouse'); }
  if (ch.leftDown && onCanvas) { setDevice('mouse'); naraberuLeftDown(e); }
  else if (borderPress && (e.buttons & 1)) {
    const L = renderer.layout?.boards[0];
    if (L && borderPressResult(borderPress.x0, e.clientX, L.s) === 'drag') borderToDrag(e);
  }
}
for (const type of ['pointerdown', 'pointermove', 'pointerup']) addEventListener(type, onMouseButtons, true);
// 指の列だけ覚え、実際の入れ替えは simulate で1刻み1列ずつ進める
canvas.addEventListener('pointermove', e => {
  if (!drag || !drag.active || !match) return;
  const c = cellAt(e);
  if (c) drag.target = c.x;
});
// 指（マウス）を離したら、それ以上は追わない。なぞった列までは進める
const endDrag = () => { if (drag) drag.active = false; updateCursor(); };
// せり上げ: 右ボタン・盤の横のボタンを離したら止める（盤の外で離しても・窓を離れても）
const raiseHold = createRaiseHold();
const raiseTap = [createRaiseTap(CFG.naraberuManualRiseFrames), createRaiseTap(CFG.naraberuManualRiseFrames)];   // 一瞬の押しでも 1 段・押し直しを盤に伝える
addEventListener('blur', () => { raiseHold.clear(); mouseBtns = 0; borderPress = null; });
$('raiseBtn').addEventListener('pointerdown', e => { e.preventDefault(); audio.ensure(); raiseHold.down('button'); $('raiseBtn').classList.add('down'); });
for (const type of ['pointerup', 'pointercancel', 'pointerleave']) $('raiseBtn').addEventListener(type, () => { raiseHold.up('button'); $('raiseBtn').classList.remove('down'); });
$('raiseBtn').addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

// あそびかたの説明の札が盤の上を隠さないように空ける高さ（スマホ・幅1300px未満のPCでは札が上に出る）
function tutReserve() {
  // 物語の遊び方: 盤の外の 1 行の下から盤を始める
  if (stut && !$('tutLine').hidden) return Math.max(0, $('tutLine').getBoundingClientRect().bottom - 56 + 8);
  if (!tut) return 0;
  const bar = $('tutBar');
  if (mobile) return bar.offsetHeight + 6;
  if (innerWidth >= 1300) return 0; // 札は右に出る
  return Math.max(0, bar.getBoundingClientRect().bottom - 56 + 8);
}

// ---- ループ ----
// 検証用: 自分の側を CPU が動かす（__tn.autopilot(true)。通しの確認で試合を勝ち切るため）
let autopilot = false, autoAI = null, autoFor = null;
function autoInput(p) {
  if (!autopilot || p !== 0 || ais[0]) return null;
  if (autoFor !== match) { autoFor = match; autoAI = makeAI(match.players[0].kind, 'つよい', 4242); }
  return { ...autoAI.next(match.players[0].board, match.players[0].pending.D) };   // CPU の入力は書き換えられない物なので写す（マウスの入力を足すため）
}
// 遊び方で人の操作を効かせない間: 見せ場の大連鎖が始まったあと
const tutHandsOff = () => !!stut && stut.popped && !!stut.steps[stut.idx].showcase;
function simulate(n, t) {
  for (let k = 0; k < n && match && !match.result; k++) {
    if (tutHandsOff()) { drag = null; borderPress = null; mouse.cancel(); if (gesture) gesture.cancel(); }
    if (drag && match.players[0].kind === 'naraberu' && touchDragStep(match.players[0].board, drag)) input.tap(0, 'a');
    if (input.pollPads(() => (navigator.getGamepads ? navigator.getGamepads() : [])).pause && !match.result) { pause(); return; }
    const inputs = match.players.map((pl, p) => (ais[p]
      ? ais[p].next(match.players[p].board, match.players[p].pending.D)
      : autoInput(p) || input.poll(p, REPEAT[match.players[p].kind])));
    if (gesture && humans.includes(0)) {
      const g = gesture.next(), o = inputs[0];
      for (const k2 of ['left', 'right', 'up', 'a', 'b']) o[k2] = o[k2] || g[k2];
      o.downHeld = o.downHeld || g.downHeld;
    }
    if (humans.length === 1 && humans[0] === 0 && match.players[0].kind === 'tsunagu') {
      const m = mouse.next(match.players[0].board), o = inputs[0];
      for (const k2 of ['left', 'right', 'up', 'a', 'b']) o[k2] = o[k2] || m[k2];
    }
    for (const p of humans) {
      if (!match.players[p] || match.players[p].kind !== 'naraberu' || ais[p]) continue;
      const solo = p === 0 && humans.length === 1;
      let held = inputs[p].bHeld || (solo && raiseHold.held), presses = (inputs[p].b ? 1 : 0) + (solo ? raiseHold.takePresses() : 0);
      // 遊び方の課題が変わった時点で押していたせり上げは、一度離すまで効かせない（前の課題から押しっぱなしで次の盤が崩れないように）
      if (p === 0 && stut && stut.raiseLatch) { if (held) { held = false; presses = 0; } else stut.raiseLatch = false; }
      inputs[p].bHeld = raiseTap[p].next(presses, held);
    }
    // 見せ場の大連鎖が始まったあとは、人の操作を効かせない（せっかくの連鎖を崩さない）
    if (tutHandsOff()) for (const n2 of Object.keys(inputs[0])) inputs[0][n2] = false;
    // 列と向きが決まっている課題（ひなたの 1 話の見せ場）: どこを押しても見せ場の 1 手になる
    if (stut && !stut.dojo && match.players[0].kind === 'tsunagu') applyLock(match.players[0].board, inputs[0], stut.steps[stut.idx].lock);
    const humanInput = !ais[0] && Object.values(inputs[0]).some(Boolean);
    input.endFrame();
    const pre = phys.snapshot(match);
    const ev = match.step(inputs);
    phys.afterStep(match, ev, pre);
    phys.tick();
    charas.onEvents(ev, match, t);
    for (const e of ev) {
      if (e.type === 'pop' && e.chain > stats[e.p].maxChain) stats[e.p].maxChain = e.chain;
      if (e.type === 'attack' && e.offset > 0.05 && stats[e.p]) { stats[e.p].offsets = (stats[e.p].offsets || 0) + 1; }
    }
    renderer.onEvents(ev, match, t);
    juice.onEvents(ev, match, t);
    audio.onEvents(ev, humans, match);
    buzz(ev);
    checkTutorial(ev);
    checkStoryTut(ev, humanInput);
    if (match && match.result) { beginKo(t); return; }
  }
}

// 盤を止めている間の操作を捨てる（解けた瞬間にまとめて効かないように）。コントローラーの Start の一時停止だけは効く
function holdInputs() {
  mouse.cancel(); if (gesture) gesture.cancel();
  drag = null; borderPress = null; raiseHold.drop(); raiseTap.forEach(r => r.clear());
  if (input.pollPads(() => (navigator.getGamepads ? navigator.getGamepads() : [])).pause) pause();
  input.endFrame();
}

let lastDraw = 0;
// 決着の段取り（1.6 秒）: 遅く見せる → 負けた盤が崩れる → 結果の画面。押せばとばせる。
// 相手のいない練習・共闘・n 刻みで進める確かめ（advance）は、段取りをはさまずにすぐ結果へ
let koActive = false;
function beginKo(t) {
  if (koActive || !match) return;
  if (match.players.length < 2 || match.coop) { finish(); return; }
  koActive = true;
  juice.startKo(match.result, t);
  charas.finish(match, t);
  audio.ko && audio.ko(match.result, humans);
}
function endKo() { if (!koActive) return; koActive = false; finish(); }
addEventListener('keydown', e => { if (koActive && ['Enter', 'Space', 'NumpadEnter'].includes(e.code)) juice.skipKo(); }, true);
addEventListener('pointerdown', () => { if (koActive) juice.skipKo(); }, true);

function frame(now) {
  requestAnimationFrame(frame);
  const t = now / 1000;
  // 決め技の爆発などの合図（声・音・顔・光）
  const cues = juice.update(t);
  if (cues.length && match) { audio.onCues && audio.onCues(cues, humans, match); charas.onCues && charas.onCues(cues, t); renderer.onCues && renderer.onCues(cues, match, t); }
  if (koActive && juice.ko(t).phase === 'done') endKo();
  // 場が止めている間（広告・タブを隠した）は試合を進めない（広告の裏で始まった試合も）。
  // 止まったのが会話・VS の間で、そのまま試合・遊び方に入ったときは、黙って盤を止めずに一時停止の画面を出す（2026-11-27）
  if (screen === 'play' && match && !match.result && pf.paused()) pause();
  if (screen === 'play' && match && !match.result && !pf.paused()) {
    let dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (countdown > 0) { countdown -= dt; dt = 0; holdInputs(); } // よーい中に押したキー・はじいた指・クリックは始まりに持ち越さない
    if (stut && now < stut.holdUntil) { dt = 0; acc = 0; holdInputs(); }   // 遊び方で相手の盤が入ってくる間は盤を止める
    if (breakWanted()) startBreak(t);
    if (honkiWanted()) startHonki(t);
    if (honkiLeft > 0) { stepHonki(dt); dt = 0; acc = 0; holdInputs(); }   // 本気の 2 秒は両方の盤を止める
    dt *= timeScale();   // 間のあいだ・お手本の間だけ、時間がゆっくりになる
    acc += dt;
    let steps = 0;
    while (acc >= 1 / 60 && steps < 5) { acc -= 1 / 60; steps++; }
    simulate(steps, t);
    updatePinch(t);
  } else { last = now; padMenu(); }
  const playing = screen === 'play' && !!match && !match.result && !pf.paused() && countdown <= 0;
  perf.frame(now, playing);
  quality.frame(now - lastDraw, playing); lastDraw = now;
  if (input.padActive && lastDevice !== 'pad') setDevice('pad');
  const aimCol = lastDevice === 'mouse' && mouseOn() ? mouse.aimCol : null;
  const intro = screen === 'play' ? introState() : null;
  const introFlip = intro && !intro.done && intro.cards[intro.idx] && intro.cards[intro.idx].key === 'flip' ? Math.cos(Math.min(1, intro.k * 1.6) * Math.PI) : null;
  renderer.draw(match, labels, t, { mobile, scale: drawScale(), paused: screen !== 'play', topReserve: screen === 'play' ? tutReserve() : 0, ghost: humans, noGhost: settings.ghost === false, gapLight: settings.gapLight !== false, flip: introFlip ?? flipNow(t), intro, shadeAlpha: $('arena').classList.contains('on') ? 0.84 : 0.72, bossImage: match && match.coop ? ex => charImage('nanashiT', ex) : null, aimCol, bottomReserve: !mobile && screen === 'play' && humans.length === 1 ? 46 : 0 });   // 盤の下の操作の絵の場所は、出ていなくても空けておく（出たときに盤が動かないように）
  placeCtlBar();
  if (screen === 'play' && countdown > 0) drawCountdown();
}
// 終章 2 戦目の「本気」（1 試合に一度だけ）: 両方の盤を 2 秒止め、ユイのせりふの箱と盤のまわりの光を出し、曲を替え、CPU の段と攻撃を上げる。
// 盤を横切る帯は出さない。止まっている 2 秒は、一時停止や広告の間は減らない
let honkiCount = 0, honkiLeft = 0;
const honkiWanted = () => !!story && story.phase === 'match' && !!story.stage.honki && honkiCount === 0 && countdown <= 0 && !!match && !match.result && honkiDue(match);
function startHonki(nowSec) {
  const st = story.stage, sec = Math.round(match.frame / 60);
  honkiCount++; honkiLeft = HONKI.holdSec;
  match.setCpuAtk(1, cpuAtkOf(st.oppKind, st.honkiLevel) * st.honkiAtk);
  ais[1] = makeAI(st.oppKind, st.honkiLevel, match.frame + 17, match.cfg);
  charas.mood(1, 'super', nowSec, HONKI.holdSec);
  renderer.glowBoard(1, nowSec, HONKI.holdSec + 1.2);
  const line = st.honki.find(e => e.key);
  $('honkiFace').src = new URL(spritePath(st.opp, line.expr), BASE_URL).href;
  $('honkiText').textContent = t(line.key);
  $('honkiBox').hidden = false;
  audio.honki();
  pf.ev('honki', { id: st.id, sec });
}
function stepHonki(dt) {
  if (honkiLeft <= 0) return;
  honkiLeft -= dt;
  if (honkiLeft <= 0) $('honkiBox').hidden = true;
}
// ピンチの曲: 自分の盤が上まで迫ったら切り替え、3秒落ち着いたら戻す
function inDanger(pl) {
  const b = pl.board;
  const low = (match.cfg && match.cfg.lowRows) || 0;
  if (pl.kind === 'tsunagu') return b.grid.slice(1, 4 + low).some(r => r.some(c => c));
  for (let i = TOP * 6; i < (TOP + 2 + low) * 6; i++) if (b.C[i]) return true;
  return false;
}
function updatePinch(t) {
  if (!match || match.result || tut || stut) return;
  if (honkiCount) { if (audio.bgmName !== 'pinch') audio.bgm('pinch'); return; }   // 本気のあとは、ずっとピンチの曲
  // どちらかの盤が 0.5 秒続けて危ないと曲を切り替え、安全が 3 秒続いたら戻す（相手のピンチも聞こえて、決めに行く気分になる。11/28）
  const watch = [0, 1].filter(p => p < match.players.length);
  if (watch.some(p => inDanger(match.players[p]))) { if (dangerSince === null) dangerSince = t; if (t - dangerSince >= 0.5) pinchUntil = t + 3; }
  else dangerSince = null;
  const name = t < pinchUntil ? 'pinch' : 'battle';
  if (audio.bgmName !== name) audio.bgm(name);
}

// 画面の細かさ: 自動（重い機種では下げる）・細かい・軽い
function drawScale() {
  const dpr = devicePixelRatio || 1;
  return settings.quality === 'high' ? Math.min(2, dpr) : settings.quality === 'low' ? 1 : quality.scale(dpr);
}

// 開始の合図（2026-11-28 28b-10）: 文字はやめ、両方の盤の真ん中でランプ 3 つが音階で灯り、最後に枠が光って始まる
let countdownMax = 1.6, lampsLit = 0, introCards = [], introDur = 0, introSaid = -1;
// 仕掛けの実演の進み（0〜1）と札。実演が無い・終わったら null
function introState() {
  if (!introDur || countdown <= 0) return null;
  const e = countdownMax - countdown;
  if (e >= introDur + (countdownMax - introDur)) return null;
  const idx = e < 1.4 ? 0 : 1, k = idx === 0 ? Math.min(1, e / 1.4) : Math.min(1, (e - 1.4) / 0.8);
  return { cards: introCards, idx: Math.min(idx, introCards.length - 1), k: e < introDur ? k : 1, done: e >= introDur, e };
}
// 札（盤と盤の間・絵と一語）。開始の合図の間も出しておき、始まりで消える
function drawRuleCard(ctx, L, st, fade) {
  const c = st.cards[st.idx];
  if (!c) return;
  const B = L.boards[0], s = B.s, cx = L.boards.length > 1 ? (B.X + s * 6 + L.boards[1].X) / 2 : B.X + s * 3;
  const w = Math.min(s * 4.6, 260), h = s * 2.1, x = cx - w / 2, y = B.Y + s * 1.2;
  const pop = st.done ? 1 : Math.min(1, st.k * 5);
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(cx, y + h / 2); ctx.scale(0.8 + 0.2 * pop, 0.8 + 0.2 * pop); ctx.translate(-cx, -(y + h / 2));
  ctx.fillStyle = 'rgba(14,12,34,.92)'; ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 3;
  ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, 12); else ctx.rect(x, y, w, h); ctx.fill(); ctx.stroke();
  drawRuleIcon(ctx, c.key, x + h * 0.55, y + h / 2, h * 0.34);
  ctx.fillStyle = '#fff6d8'; ctx.font = `900 ${Math.round(Math.min(26, h * 0.36))}px "M PLUS Rounded 1c",sans-serif`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(t(c.label), x + h * 1.05, y + h / 2 + 1, w - h * 1.2);
  ctx.restore();
}
// 札の絵（canvas で描く小さな印）
function drawRuleIcon(ctx, key, cx, cy, r) {
  ctx.save(); ctx.strokeStyle = '#ffd84a'; ctx.fillStyle = '#ffd84a'; ctx.lineWidth = Math.max(2, r * 0.18); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  if (key === 'shield') { ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r * 0.85, cy - r * 0.6); ctx.lineTo(cx + r * 0.7, cy + r * 0.3); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r * 0.7, cy + r * 0.3); ctx.lineTo(cx - r * 0.85, cy - r * 0.6); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx - r * 0.2, cy - r * 0.5); ctx.lineTo(cx + r * 0.1, cy); ctx.lineTo(cx - r * 0.15, cy + r * 0.45); ctx.stroke(); }
  else if (key === 'low') { ctx.moveTo(cx - r, cy - r * 0.8); ctx.lineTo(cx + r, cy - r * 0.8); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.5); ctx.lineTo(cx, cy + r * 0.6); ctx.moveTo(cx - r * 0.45, cy + r * 0.15); ctx.lineTo(cx, cy + r * 0.6); ctx.lineTo(cx + r * 0.45, cy + r * 0.15); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx - r, cy + r); ctx.lineTo(cx + r, cy + r); ctx.stroke(); }
  else if (key === 'fill') { for (let i = 0; i < 3; i++) ctx.fillRect(cx - r, cy + r * (0.55 - i * 0.6), r * 2, r * 0.42); }
  else if (key === 'flip') { ctx.arc(cx, cy, r * 0.8, Math.PI * 0.15, Math.PI * 0.95); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, r * 0.8, Math.PI * 1.15, Math.PI * 1.95); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx - r * 0.95, cy + r * 0.05); ctx.lineTo(cx - r * 0.7, cy + r * 0.45); ctx.lineTo(cx - r * 0.45, cy + r * 0.05); ctx.moveTo(cx + r * 0.95, cy - r * 0.05); ctx.lineTo(cx + r * 0.7, cy - r * 0.45); ctx.lineTo(cx + r * 0.45, cy - r * 0.05); ctx.stroke(); }
  else if (key === 'slow') { ctx.arc(cx, cy, r * 0.9, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - r * 0.6); ctx.moveTo(cx, cy); ctx.lineTo(cx + r * 0.4, cy + r * 0.2); ctx.stroke(); }
  else if (key === 'coop') { ctx.arc(cx - r * 0.45, cy - r * 0.3, r * 0.35, 0, Math.PI * 2); ctx.moveTo(cx + r * 0.8, cy - r * 0.3); ctx.arc(cx + r * 0.45, cy - r * 0.3, r * 0.35, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx - r, cy + r * 0.9); ctx.quadraticCurveTo(cx - r * 0.45, cy + r * 0.1, cx, cy + r * 0.55); ctx.quadraticCurveTo(cx + r * 0.45, cy + r * 0.1, cx + r, cy + r * 0.9); ctx.stroke(); }
  ctx.restore();
}
function drawCountdown() {
  const L = renderer.layout;
  if (!L || !match) return;
  const st = introState();
  if (st && !st.done && st.idx !== introSaid) { introSaid = st.idx; audio.rule && audio.rule(st.cards[st.idx].key); }
  const e = countdownMax - countdown - introDur, k = (countdownMax - introDur) / 1.6;
  const lit = e >= 0.95 * k ? 3 : e >= 0.55 * k ? 2 : e >= 0.15 * k ? 1 : 0, go = e >= 1.35 * k;
  if (lit > lampsLit && lampsLit < 3) { lampsLit = lit; audio.count && audio.count(lit - 1); }
  if (go && lampsLit === 3) { lampsLit = 4; audio.count && audio.count(3); }
  const ctx = canvas.getContext('2d');
  if (st) drawRuleCard(ctx, L, st, go ? Math.max(0, 1 - (e - 1.35 * k) / (0.25 * k)) : 1);
  if (e < 0) return;   // 仕掛けの実演の間は、ランプを出さない
  ctx.save();
  match.players.forEach((pl, p) => {
    const B = L.boards[p];
    if (!B) return;
    const s = B.s, cx = B.X + s * 3, cy = B.Y + s * 5.5, r = s * 0.5, gap = s * 1.55;
    ctx.globalAlpha = go ? Math.max(0, 1 - (e - 1.35 * k) / (0.25 * k)) : 1;
    ctx.fillStyle = 'rgba(8,8,24,.72)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(cx - gap - r * 1.7, cy - r * 1.7, gap * 2 + r * 3.4, r * 3.4, r * 1.7); else ctx.rect(cx - gap - r * 1.7, cy - r * 1.7, gap * 2 + r * 3.4, r * 3.4);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      const x = cx + (i - 1) * gap, on = lit > i;
      ctx.beginPath(); ctx.arc(x, cy, r, 0, Math.PI * 2);
      if (on) { ctx.fillStyle = go ? '#ffffff' : '#ffd84a'; if (!calmOrLow()) { ctx.shadowColor = '#ffd84a'; ctx.shadowBlur = s * 0.8; } }
      else { ctx.fillStyle = '#2b2d44'; ctx.shadowBlur = 0; }
      ctx.fill(); ctx.shadowBlur = 0;
      ctx.lineWidth = Math.max(2, s * 0.08); ctx.strokeStyle = on ? '#fff6c8' : '#55597a'; ctx.stroke();
    }
    if (go) {
      ctx.globalAlpha = Math.max(0, 1 - (e - 1.35 * k) / (0.25 * k));
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(4, s * 0.2);
      if (!calmOrLow()) { ctx.shadowColor = '#ffffff'; ctx.shadowBlur = s * 1.2; }
      ctx.strokeRect(B.X - 6, B.Y - 6, s * 6 + 12, s * 12 + 12); ctx.shadowBlur = 0;
    }
  });
  ctx.restore();
}
requestAnimationFrame(frame);
show('loading');
boot();

// デバッグ用
window.__tn = {
  get match() { return match; }, get screen() { return screen; }, get tut() { return tut; },
  phys, charas, audio, settings, records, startMatch, startFlow, startTutorial, openScreen, demo: seed => startMatch(true, seed ?? null), LEVELS,
  // 検証用: 描画ループが止まる環境でも n 刻み進めて描く
  // reserve: 盤の上に空ける高さ（紹介動画の字幕の置き場所）
  advance(n, reserve = null) { countdown = 0; const t = performance.now() / 1000; simulate(n, t); if (koActive) endKo(); renderer.draw(match, labels, t, { mobile, scale: quality.scale(devicePixelRatio), topReserve: reserve ?? tutReserve(), ghost: humans }); return match && match.frame; },
  get lastDevice() { return lastDevice; }, mouse, get raiseHeld() { return raiseHold.held; }, get koActive() { return koActive; }, juice,
  // 検証用: 演出だけに出来事を流す（中身は変えない。連鎖の段階・決め技の見た目を撮るため）
  fxEvents(ev) { if (!match) return; const t = performance.now() / 1000; renderer.onEvents(ev, match, t); juice.onEvents(ev, match, t); charas.onEvents(ev, match, t); audio.onEvents(ev, humans, match); },
  // 検証用: いまの試合を、この勝ち負けで決着の段取りに入れる
  ko(winner = 0) { if (!match || match.result) return false; match.result = { winner, frames: match.frame }; beginKo(performance.now() / 1000); return true; }, get mouseState() { return { humans: humans.slice(), mobile, ais: ais.map(Boolean), naraberu: !!naraberuMouseOn(), btns: mouseBtns }; },
  // 検証用: 物語の進みと、いまの話・場面・課題
  get story() {
    return {
      progress: JSON.parse(JSON.stringify(progress)),
      stage: story ? story.stage.id : null, phase: story ? story.phase : null, tries: story ? story.tries : 0,
      // hold: 相手の盤が入ってくる間（盤は止まっていて、押しても効かない）
      stut: stut ? { idx: stut.idx, step: stut.steps[stut.idx].id, done: stut.done, watch: false, note: stut.note, hold: performance.now() < stut.holdUntil, misses: stut.misses, frames: stut.frames, hintAt: stut.hintAt, hinting: hand.playing, fell: stut.fell } : null,
      rescues: match && match.rescues ? match.rescues.slice() : null,
      honki: { done: honkiCount > 0, count: honkiCount, left: honkiLeft },
      broke: breakDone, arena: $('arena').dataset.bg || null, coop: match && match.coop ? { hp: match.boss.hp, max: match.boss.max, bell: match.boss.bell } : null,
      shield: match && match.shield ? match.shield : null, slow: match ? timeScale() : 1,
    };
  },
  startStory,
  // 検証用: いまの試合を、この結果で終える
  win(p = 0) { if (match && !match.result) { match.result = { winner: p, frames: match.frame }; finish(); return true; } return false; },
  autopilot(on) { autopilot = !!on; autoFor = null; },
  // 検証用: 物語の遊び方の課題を、いまの課題から最後まで済ませる（通し遊びで試合から先の流れを見るため）
  // to を渡すと、その課題の手前まで済ませて、その課題から始める
  finishTut(to = null) {
    if (!stut || stut.done) return false;
    const i = to ? stut.steps.findIndex(s => s.id === to) : stut.steps.length;
    if (i <= stut.idx) return false;
    stut.idx = i - 1; storyStepDone(stut.steps[stut.idx]); return true;
  },
  // 検証用: 盤の位置（ページの座標。X・Y=左上、s=1 マス）
  boardBox(p = 0) { const L = renderer.layout?.boards[p]; if (!L) return null; const r = canvas.getBoundingClientRect(); return { X: r.left + L.X, Y: r.top + L.Y, s: L.s }; },
};
