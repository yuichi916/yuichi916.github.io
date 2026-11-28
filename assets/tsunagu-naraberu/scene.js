// 会話の場面の進み（DOM を使わない）。台本の並び（せりふと合図）を、せりふ 1 つずつに進める。
// 席は 3 つ: left（主人公）・right（相手）・top（空の向こうの人。さかさに出る）。合図の種類は台本 script/story.txt の頭にある。
// next() → { effects: その前の合図, line: せりふ（最後の合図だけのときは null）}。終わったら null。state は画面に出すもの
const ON = v => v === 'on';

function effectOf(cue, a) {
  switch (cue) {
    case 'bg': return { type: 'bg', id: a[0], cut: a[1] === 'cut' };
    case 'fx': return { type: 'fx', kind: a[0], n: a[0] === 'none' ? 0 : Number(a[1] || 1) };
    case 'chapter': return { type: 'chapter', n: Number(a[0]) };
    case 'steps': return { type: 'steps', from: Number(a[0]), to: Number(a[1]) };
    case 'flash': return { type: 'flash', color: a[0] || 'white' };
    case 'wait': return { type: 'wait', ms: Number(a[0]) };
    case 'se': case 'bgm': return { type: cue, name: a[0] };
    case 'prop': return { type: 'prop', name: a[0] };
    case 'item': return { type: 'item', id: a[0] };
    case 'shake': return { type: 'shake' };
    case 'flip': case 'sepia': case 'dark': return { type: cue, on: ON(a[0]) };
    case 'omen': return { type: 'omen', key: a[0] };                       // 会話の背景で仕掛けを 1 回起こす（11/28 C1）
    case 'cg': return { type: 'cg', id: a[0] && a[0] !== 'off' ? a[0] : null };   // 一枚絵（off で消す。11/28 C7）
    default: return null;   // 立ち絵の出入り（in・out・turn・back）は席だけを変える
  }
}

export function createScenePlayer(entries, { hero, bg = null } = {}) {
  let i = 0, done = !entries || !entries.length;
  const state = { bg, fx: { kind: 'none', n: 0 }, slots: { left: null, right: null, top: null }, speaker: null, flip: false, sepia: false, dark: false, cg: null, line: null };
  const seatOf = who => ['left', 'right', 'top'].find(k => state.slots[k] && state.slots[k].who === who) || null;

  function put(seat, who, expr = 'normal', shade = false) {
    const old = seatOf(who);
    if (old && old !== seat) state.slots[old] = null;
    state.slots[seat] = { who, expr, shade, back: false };
  }
  function cue(e) {
    const a = e.a, name = a[0] ? a[0].replace('*', '') : '';
    if (e.cue === 'in') put(a[1] || 'right', name, 'normal', a[0].endsWith('*'));
    else if (e.cue === 'out') { const s = seatOf(name); if (s) state.slots[s] = null; }
    else if (e.cue === 'back' || e.cue === 'turn') { const s = seatOf(name); if (s) state.slots[s] = { ...state.slots[s], back: e.cue === 'back' }; }
    const ef = effectOf(e.cue, a);
    if (!ef) return null;
    if (ef.type === 'bg') state.bg = ef.id;
    else if (ef.type === 'fx') state.fx = { kind: ef.kind, n: ef.n };
    else if (ef.type === 'flip' || ef.type === 'sepia' || ef.type === 'dark') state[ef.type] = ef.on;
    else if (ef.type === 'cg') state.cg = ef.id;
    return ef;
  }
  function speak(line) {
    state.line = line;
    if (line.who === '-') { state.speaker = null; return; }
    let seat = seatOf(line.who);
    if (!seat) { seat = line.who === hero ? 'left' : 'right'; put(seat, line.who, line.expr, !!line.shade); }
    state.slots[seat] = { ...state.slots[seat], expr: line.expr, shade: !!line.shade || (state.slots[seat].shade && line.shade !== false && !!line.shade) };
    state.speaker = seat;
  }
  function finish() { done = true; state.line = null; state.speaker = null; state.flip = false; state.sepia = false; state.dark = false; state.cg = null; }

  return {
    state,
    get done() { return done; },
    next() {
      if (done) return null;
      const effects = [];
      while (i < entries.length) {
        const e = entries[i++];
        if (e.cue) { const ef = cue(e); if (ef) effects.push(ef); continue; }
        speak(e);
        return { effects, line: e };
      }
      const rest = effects.length > 0;
      finish();
      return rest ? { effects, line: null } : null;
    },
    skip() {
      while (i < entries.length) { const e = entries[i++]; if (e.cue) cue(e); }
      finish();
    },
  };
}
