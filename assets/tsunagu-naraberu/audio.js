// 音。BGM（タイトル／対戦／ピンチ）と効果音は Suno で作った曲・音、キャラの声は ElevenLabs。
// どれも WebAudio のバッファで鳴らす。読み込めない・まだ読み込み中の音は鳴らさない（コードで合成した音は使わない：
// Playgama の要件 3.3.2。glint〜ui の 7 つは Kenney の CC0 素材から make_se_kenney.py で作った）。最初の操作のあとで有効になる。
import { voicePath, LINE_KEYS } from './characters.js';
import { chainSemis, chainTier } from './tier.js';

const BASE = new URL('./', import.meta.url).href;
const BGM = { title: 'sound/bgm_title.mp3', battle: 'sound/bgm_battle.mp3', pinch: 'sound/bgm_pinch.mp3' };
const SE = ['pop', 'clear', 'chain', 'land', 'swap', 'garbage', 'attack', 'win', 'lose', 'glint', 'reveal', 'thaw', 'break', 'sparkle', 'clash', 'ui'];
const VOL = { master: 1, bgm: 0.34, se: 0.7, voice: 0.75 }; // 声は -15 LUFS にそろえてある（norm_voice.py）

// store: { getItem, setItem }（platform.store）。'tn-muted' を読み書きする
export function createAudio({ store = null } = {}) {
  let ac = null, master = null, bgmBus = null, seBus = null, voiceBus = null, muted = false, duckG = null, duckUntil = 0;
  let pfMuted = false;   // 場（Playgama）が音を止めている
  let held = false;      // 広告・一時停止・タブを隠したとき。戻るまでは操作で鳴らし直さない
  try { muted = !!store && store.getItem('tn-muted') === '1'; } catch { /* 保存できない環境 */ }
  const silent = () => muted || pfMuted;
  const applyMaster = () => { if (master) master.gain.value = silent() ? 0 : VOL.master; };
  const buf = new Map();          // 名前 → AudioBuffer
  let want = null, cur = null;    // 鳴らしたい曲／鳴っている曲 {name, src, g}
  const lastSe = new Map(), voiceEnd = [0, 0], pendingLoad = new Set();
  let vols = { master: 100, bgm: 70, se: 80, voice: 90 }; // 設定画面の音量（0〜100）
  const applyVols = () => { if (!ac) return; const m = (vols.master ?? 100) / 100; bgmBus.gain.value = m * VOL.bgm * vols.bgm / 70; seBus.gain.value = m * VOL.se * vols.se / 80; voiceBus.gain.value = m * VOL.voice * vols.voice / 90; };

  function ensure() {
    if (ac) { if (ac.state === 'suspended' && !held) ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = silent() ? 0 : VOL.master; master.connect(ac.destination);
    const bus = v => { const g = ac.createGain(); g.gain.value = v; g.connect(master); return g; };
    seBus = bus(VOL.se); voiceBus = bus(VOL.voice);
    // BGM は「下げる」ための段を 1 つはさむ（大きな連鎖の間・決着。音量の設定とは別）
    duckG = ac.createGain(); duckG.connect(master); bgmBus = ac.createGain(); bgmBus.gain.value = VOL.bgm; bgmBus.connect(duckG);
    applyVols();
    // 題名の曲 → 効果音（短い。遅い回線でも最初のボタンから鳴るように）→ 試合の曲。かけ声はそのあと
    const jobs = [['bgm_title', BGM.title], ...SE.map(n => [`se_${n}`, `sound/se_${n}.mp3`]),
      ['bgm_battle', BGM.battle], ['bgm_pinch', BGM.pinch]];
    (async () => { for (const [name, path] of jobs) await load(name, path); })();
  }

  async function load(name, path) {
    try {
      const r = await fetch(BASE + path);
      if (!r.ok) return;
      buf.set(name, await ac.decodeAudioData(await r.arrayBuffer()));
      if (want && `bgm_${want}` === name) bgm(want);
    } catch { /* 読めない音は鳴らさない */ }
  }

  // ---- BGM: 曲をつなぎ目なくループし、切り替えは 0.7 秒で重ねる ----
  function bgm(name) {
    want = name;
    if (!ac) return;
    if (cur && cur.name === name) return;
    const t = ac.currentTime;
    if (cur) { const old = cur; old.g.gain.cancelScheduledValues(t); old.g.gain.setValueAtTime(old.g.gain.value, t); old.g.gain.linearRampToValueAtTime(0, t + 0.7); old.src.stop(t + 0.75); cur = null; }
    const b = name && buf.get(`bgm_${name}`);
    if (!b) return;
    const src = ac.createBufferSource(), g = ac.createGain();
    src.buffer = b; src.loop = true;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.7);
    src.connect(g); g.connect(bgmBus); src.start(t);
    cur = { name, src, g };
  }

  // ---- 効果音 ----
  function play(name, bus, { vol = 1, rate = 1, gap = 0.04, when = 0, pan = 0 } = {}) {
    if (!ac || muted) return true;
    const b = buf.get(name);
    if (!b) return false;
    const t = ac.currentTime + when;
    if (t - (lastSe.get(name) || -1) < gap) return true;   // 同じ音の重ねすぎを防ぐ
    lastSe.set(name, t);
    const src = ac.createBufferSource(), g = ac.createGain();
    src.buffer = b; src.playbackRate.value = rate; g.gain.value = vol;
    src.connect(g);
    if (pan && ac.createStereoPanner) { const pn = ac.createStereoPanner(); pn.pan.value = pan; g.connect(pn); pn.connect(bus); }
    else g.connect(bus);
    src.start(t);
    return true;
  }
  // BGM を下げる（gain は 1 が元。sec 秒たったら戻す）
  function duck(gain, sec) {
    if (!ac || !duckG) return;
    const t = ac.currentTime;
    duckUntil = Math.max(duckUntil, t + sec);
    duckG.gain.cancelScheduledValues(t);
    duckG.gain.setTargetAtTime(gain, t, 0.05);
    duckG.gain.setTargetAtTime(1, duckUntil, 0.25);
  }
  function unduck() { if (!ac || !duckG) return; const t = ac.currentTime; duckUntil = t; duckG.gain.cancelScheduledValues(t); duckG.gain.setTargetAtTime(1, t, 0.15); }
  // 連鎖の音の高さ: 音階（ペンタトニック）で 1 段ずつ。高すぎてきんきんしないよう、2 オクターブ目は 1 オクターブ下で鳴らしてきらめきを重ねる
  const chainRate = n => { const sm = chainSemis(n); return Math.pow(2, (sm > 14 ? sm - 12 : sm) / 12); };

  const semis = n => Math.pow(2, n / 12);

  function onEvents(events, humanPlayers, match) {
    for (const e of events) {
      const mine = humanPlayers.includes(e.p);
      const kind = match ? match.players[e.p].kind : 'tsunagu';
      const quiet = mine || humanPlayers.length === 0 ? 1 : 0.6;   // 相手の音は少し小さく
      const pan = match && match.players.length > 1 ? (e.p === 0 ? -0.4 : 0.4) : 0;   // 自分の盤の側から聞こえる
      switch (e.type) {
        case 'pop': {
          // そろった瞬間。つなぐ派はここで消える音、ならべる派は光り始める音（はじける音は popcell で1枚ずつ）
          // 2026-11-28: 音階で 1 段ずつ、13 連鎖まで上がり続ける（前は 7〜9 連鎖で止まっていた）
          const up = chainRate(e.chain);
          if (kind === 'tsunagu') {
            play('se_pop', seBus, { vol: quiet, rate: up, pan });
          } else play('se_glint', seBus, { vol: 0.8 * quiet, rate: up, gap: 0.05, pan });
          if (e.chain >= 2) play('se_chain', seBus, { vol: 0.75 * quiet, rate: up, pan });
          if (chainSemis(e.chain) > 14) play('se_sparkle', seBus, { vol: 0.5 * quiet, rate: Math.min(2, up), gap: 0.1, pan });
          // 大きな連鎖の間は BGM を下げて、連鎖の音を主役にする（決め技で戻す）
          if (chainTier(kind, e.chain) >= 4) duck(0.56, 2.5);
          break;
        }
        case 'popcell': {
          // 1枚ずつ、だんだん高く
          const up = semis(Math.min(14, e.k * 1.2));
          play('se_clear', seBus, { vol: 0.8 * quiet, rate: up, gap: 0.03 });
          break;
        }
        case 'reveal': play('se_reveal', seBus, { vol: 0.7 * quiet, rate: semis(Math.min(12, e.k * 2)), gap: 0.02 }); break;
        case 'thawStart': play('se_thaw', seBus, { vol: quiet }); break;
        case 'garbageClear': {
          const n = e.cells.length;
          play('se_break', seBus, { vol: Math.min(1, 0.55 + n * 0.05) * quiet });
          if (n >= 6) play('se_sparkle', seBus, { vol: 0.7 * quiet, when: 0.05, gap: 0.2 });
          break;
        }
        case 'thaw': if (e.left === 0 && e.w >= 4) play('se_sparkle', seBus, { vol: 0.6 * quiet, gap: 0.2 }); break;
        case 'garbage': play('se_garbage', seBus, { vol: quiet }); break;
        case 'rescue': play('se_break', seBus, { vol: quiet }); play('se_sparkle', seBus, { vol: 0.9 * quiet, when: 0.08 }); break;
        case 'lock': if (mine) play('se_land', seBus, { vol: 0.55, gap: 0.06 }); break;
        case 'swap': if (mine) play('se_swap', seBus, { vol: 0.5, gap: 0.03 }); break;
        case 'shieldBreak': play('se_break', seBus, { vol: 1 }); play('se_sparkle', seBus, { vol: 0.9, when: 0.1, gap: 0.2 }); break;
        case 'bell': if (e.on) for (let k = 0; k < 3; k++) play('se_glint', seBus, { vol: 1, rate: 0.5, when: k * 0.5, gap: 0 }); break;
        case 'bossAttack': if (e.p === 0) play('se_attack', seBus, { vol: 0.8, rate: 0.75, gap: 0.2 }); break;
        case 'attack':
          if (e.blocked) { play('se_clash', seBus, { vol: 0.9 * quiet, when: 0.3, rate: 0.8, gap: 0.1 }); break; }
          // 相殺: 金属がぶつかる「キン」。玉が自分の予告に届くころ（0.3 秒あと）に鳴らす
          if ((e.offset ?? 0) > 0.05) play('se_clash', seBus, { vol: 0.9 * quiet, when: 0.3, gap: 0.1 });
          if ((e.sent ?? e.D) >= 6) play('se_attack', seBus, { vol: quiet, gap: 0.2 });
          break;
        default: break;
      }
    }
  }

  // 決め技の爆発（juice の cues）: 和音（根音・3 度・5 度）ときらめき、BGM を戻す
  function onCues(cues, humanPlayers, match) {
    for (const c of cues) {
      if (c.type !== 'finisher') continue;
      const quiet = humanPlayers.includes(c.p) || humanPlayers.length === 0 ? 1 : 0.6;
      const pan = match && match.players.length > 1 ? (c.p === 0 ? -0.4 : 0.4) : 0;
      const sm = chainSemis(c.chain), root = sm > 14 ? sm - 12 : sm;
      [0, 4, 7].forEach((d, i) => play(i ? `se_chain` : 'se_chain', seBus, { vol: (i ? 0.5 : 0.8) * quiet, rate: semis(root + d), gap: 0, when: i * 0.012, pan }));
      play('se_sparkle', seBus, { vol: 0.8 * quiet, gap: 0.1, when: 0.04, pan });
      if (c.tier >= 4) play('se_attack', seBus, { vol: 0.9 * quiet, rate: 0.85, gap: 0.2, pan });
      unduck();
    }
  }
  // 開始の合図: ランプ 0〜2 は音階で上がる音、3 は始まりの和音ときらめき
  function count(k) {
    if (k < 3) play('se_glint', seBus, { vol: 0.9, rate: semis([0, 4, 7][k]), gap: 0 });
    else { play('se_chain', seBus, { vol: 0.9, rate: semis(12), gap: 0 }); play('se_sparkle', seBus, { vol: 0.8, gap: 0, when: 0.03 }); }
  }
  // 仕掛けの実演の音（札が出たとき）
  function rule(key) {
    play('se_glint', seBus, { vol: 0.8, rate: semis(7), gap: 0 });
    if (key === 'low' || key === 'fill') play('se_garbage', seBus, { vol: 0.8, when: 0.35, gap: 0 });
    else if (key === 'shield') play('se_clash', seBus, { vol: 0.9, when: 0.8, gap: 0 });
    else if (key === 'coop') for (let k = 0; k < 3; k++) play('se_glint', seBus, { vol: 0.9, rate: 0.5, when: 0.2 + k * 0.35, gap: 0 });
    else if (key === 'flip' || key === 'slow') play('se_sparkle', seBus, { vol: 0.7, when: 0.3, gap: 0 });
  }
  // 決着: 重い 1 音と、BGM をこもらせる（0.7 秒。そのあと結果の曲）
  function ko() {
    play('se_break', seBus, { vol: 1, rate: 0.62, gap: 0.2 });
    duck(0.25, 1.4);
  }

  // かけ声: キャラごとの声（ElevenLabs）。対戦するキャラの分だけ読む。同じプレイヤーは前の声が終わるまで重ねない
  const VOICE_KEYS = LINE_KEYS;
  function loadVoices(ids) {
    if (!ac) return;
    for (const id of new Set(ids)) for (const k of VOICE_KEYS) {
      const name = `v_${id}_${k}`;
      if (!buf.has(name) && !pendingLoad.has(name)) { pendingLoad.add(name); load(name, voicePath(id, k)); }
    }
  }
  const INTERRUPT = new Set(['c1', 'c2', 'c3', 'c4', 'c5', 'win', 'lose', 'f1', 'f2', 'f3', 'f4', 'hurt']);
  const voiceNow = [null, null];
  function voice(p, id, key, human = true) {
    if (!ac || muted || !id) return;
    const b = buf.get(`v_${id}_${key}`);
    if (!b) return;
    const t = ac.currentTime;
    if (t < voiceEnd[p]) {
      if (!INTERRUPT.has(key)) return;
      const v = voiceNow[p];
      if (v) { v.g.gain.setTargetAtTime(0, t, 0.02); v.src.stop(t + 0.12); }
    }
    voiceEnd[p] = t + b.duration;
    const src = ac.createBufferSource(), g = ac.createGain();
    src.buffer = b; g.gain.value = human ? 1 : 0.7;
    src.connect(g); g.connect(voiceBus); src.start(t);
    voiceNow[p] = { src, g };
  }

  // 前の試合・画面の声を止める（もう一回・メニューに戻ったとき）
  function stopVoices() {
    if (!ac) return;
    const t = ac.currentTime;
    for (let p = 0; p < 2; p++) {
      const v = voiceNow[p];
      if (v && t < voiceEnd[p]) { v.g.gain.setTargetAtTime(0, t, 0.02); try { v.src.stop(t + 0.1); } catch { /* 止まっている */ } }
      voiceNow[p] = null; voiceEnd[p] = 0;
    }
  }

  return {
    ensure,
    onEvents,
    onCues,
    ko,
    count,
    rule,
    voice,
    stopVoices,
    loadVoices,
    setVolumes(v) { vols = { ...vols, ...v }; applyVols(); },
    bgm,
    get bgmName() { return want; },
    get loaded() { return [...buf.keys()]; },   // 検証用: 読み込めた音の名前
    get played() { return Object.fromEntries(lastSe); },   // 検証用: 効果音ごとの最後に鳴らした時刻
    get playing() { return cur ? cur.name : null; },
    // ボタン・選ぶ・課題を終えたときの音。場が音を止めているあいだは鳴らさない
    ui() { if (!silent()) play('se_ui', seBus, { vol: 0.6, gap: 0.05 }); },
    sfx(name, vol = 0.8) { if (!silent()) play(`se_${name}`, seBus, { vol, gap: 0.05 }); },   // 会話の演出
    move() { if (!silent()) play('se_ui', seBus, { vol: 0.45, gap: 0.05 }); },
    honki() { play('se_attack', seBus, { vol: 1 }); play('se_sparkle', seBus, { vol: 0.8, when: 0.12 }); },   // 終章の「本気」
    win() { bgm(null); play('se_win', seBus, { gap: 0.5 }); },
    lose() { bgm(null); play('se_lose', seBus, { gap: 0.5 }); },
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      try { store && store.setItem('tn-muted', muted ? '1' : '0'); } catch { /* 保存できない環境 */ }
      applyMaster();
      return muted;
    },
    // 場が音を止める・許す（Playgama の isAudioEnabled と知らせ）。自分の「音 OFF」とは別に持つ
    setPlatformMute(on) { pfMuted = !!on; applyMaster(); },
    get platformMuted() { return pfMuted; },
    // 広告・一時停止・タブを隠したときに止め、戻ったら再開する
    suspend() { held = true; if (ac && ac.state === 'running') ac.suspend().catch(() => {}); },
    resumeCtx() { held = false; if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); },
    get state() { return ac ? ac.state : 'none'; },
  };
}

// 最初の操作で音を起こす。pointerdown は操作に数えられないことがある（一筆花火2: タッチで音が鳴らないままになった）ので、
// 離した・クリック・キーで起こす。2回目からは、止まっていれば鳴らし直す
export function unlockAudioOnGesture(audio, target = globalThis) {
  if (!target || !target.addEventListener) return;
  const wake = () => audio.ensure();
  for (const type of ['pointerup', 'touchend', 'click', 'keydown']) target.addEventListener(type, wake, { capture: true, passive: true });
}
