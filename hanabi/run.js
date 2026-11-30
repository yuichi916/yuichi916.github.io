// 一筆花火 2 — 1 周のルール（夜の並び・目標・屋台・小判）。DOM に触らない
import { CHARMS, CHARM_BY_ID } from './charms.js';
import { rng32, SHELLS, ENGI, starsFor } from './sim.js';

export const WORLDS = [
  { id: 1, ja: '川辺の夏祭り', en: 'Riverside Festival', theme: 'summer', mix: ['kin', 'ootama', 'senrin', 'chouchin'], rules: ['kasha', 'kaze'] },
  { id: 2, ja: '雪の山里', en: 'Snowy Mountain Village', theme: 'winter', mix: ['kin', 'ootama', 'koori', 'chouchin', 'shime'], rules: ['ame', 'yamiyo'] },
  { id: 3, ja: '百鬼の宵山', en: 'Night of a Hundred Demons', theme: 'demon', mix: ['kin', 'ootama', 'oni', 'senrin', 'koori'], rules: ['kagami', 'ishun'] },
];
export const NIGHTS_PER_WORLD = 8;

export const RULES = {
  kasha: { ja: '鎌鼬', en: 'Kamaitachi', dj: '今夜の火は 1.55 倍速い', de: 'Tonight the flame is 55% faster', cast: 'kamaitachi' },
  kaze: { ja: '天狗', en: 'Tengu', dj: '大うちわの風で、玉が流される', de: 'A great fan blows the shells around', cast: 'tengu' },
  ame: { ja: '雪女', en: 'Yuki-onna', dj: '雪に打たれた線は、そこで切れる', de: 'Falling snow cuts your unburnt fuse', cast: 'yukionna' },
  yamiyo: { ja: '狐', en: 'Kitsune', dj: '玉が闇に沈む。筆先の近くだけ見える', de: 'Shells vanish in the dark, except near your brush', cast: 'kitsune' },
  kagami: { ja: '狸', en: 'Tanuki', dj: '線の鏡写しも燃える', de: 'Your line also burns in mirror image', cast: 'tanuki' },
  ishun: { ja: '山彦', en: 'Yamabiko', dj: '墨がほぼ半分', de: 'Almost half the ink', cast: 'yamabiko' },
};

// 夜ごとの趣向。線の引き方か、爆発のあとの展開が変わるものだけを置く。coin は、その夜を選んだときの上乗せ
export const TWISTS = {
  nezumi: { tier: 1, coin: 1, ja: 'ねずみ花火', en: 'Whirling Mice', dj: '火がつくと走り回って、ふれた玉に火を移す', de: 'Once lit they scurry around, lighting whatever they touch' },
  roket: { tier: 1, coin: 1, ja: 'ロケット花火', en: 'Bottle Rockets', dj: '矢の向きへ一直線に飛んで、道すじの玉を燃やす', de: 'They shoot straight where the arrow points, lighting everything in the way' },
  oyako: { tier: 1, coin: 1, ja: '親子玉', en: 'Mother Shells', dj: 'ひらくと子玉が飛び散る。子玉も線で拾え', de: 'They scatter small shells when they open. Catch those too' },
  kingyo: { tier: 1, coin: 2, ja: '金魚すくい', en: 'Goldfish Scoop', dj: '玉が泳ぎ回る。すくえば小判', de: 'These shells swim around. Scoop them for coins' },
  bake: { tier: 1, coin: 1, ja: '化け玉', en: 'Trickster Shells', dj: '何が起きるかは、ひらくまで分からない', de: 'Nobody knows what happens until they open' },
  katamono: { tier: 1, coin: 2, ja: '型物の夜', en: 'Picture Night', dj: '玉が絵になっている。何筆かけてもいい。全部ひらけば、点が足りなくても突破', de: 'The shells form a picture. Open them all, in as many strokes as you have, and you pass whatever the score' },
  gyoretsu: { tier: 1, coin: 1, ja: '提灯行列', en: 'Lantern Parade', dj: '提灯の列が空を渡っていく', de: 'Rows of lanterns march across the sky' },
  senpatsu: { tier: 1, coin: 1, ja: '千発の夜', en: 'A Thousand Sparks', dj: '小さな玉が空いっぱいに。道をえらんで全部さらえ', de: 'Tiny shells fill the sky. Pick a route and sweep them all' },
  tome: { tier: 2, coin: 1, ja: '止め玉', en: 'Stopper Shells', dj: '線の火でひらくと、火が 1 秒止まる。息つぎに使え', de: 'Lit by your line, they freeze the flame for a second. Catch your breath' },
  meoto: { tier: 2, coin: 2, ja: '夫婦玉', en: 'Twin Shells', dj: '片方ひらくと、離れていてももう片方もひらく。倍率 +1', de: 'Open one and its twin opens too, however far away. +1 MULT' },
  nige: { tier: 2, coin: 3, ja: '逃げ玉', en: 'Runaway Shells', dj: '筆が近づくと逃げる。追いつめれば倍率 +3', de: 'They flee from your brush. Corner them for +3 MULT' },
  juzu: { tier: 2, coin: 2, ja: '連ね玉', en: 'Chain Beads', dj: '1 から順に通すほど倍率が上がる。全部つなげば、さらに +5', de: 'Thread them in order for rising MULT. All six: +5 more' },
  ryusei: { tier: 2, coin: 2, ja: '流れ玉の夜', en: 'Falling Shells', dj: '引いている間、空から玉が降ってくる。墨は多め', de: 'Shells rain down as long as you keep drawing. Extra ink' },
  abura: { tier: 2, coin: 2, ja: '油と水の川', en: 'Oil and Water', dj: '油の上は火が速いが点 ×3。水の上は火が遅い', de: 'On oil the flame races but POINTS ×3. On water it crawls' },
  ippatsu: { tier: 2, coin: 3, ja: '尺玉一発', en: 'One Grand Shell', dj: '尺玉だけ。熱 ×3 以上で火を入れれば、点が足りなくても突破', de: 'Just one Grand Shell. Light it at HOT ×3+ and you pass, whatever the score' },
  kaza: { tier: 3, coin: 3, ja: '風車の夜', en: 'Pinwheels', dj: 'まわる羽根が、まだ燃えていない線を切る', de: 'Spinning blades cut any fuse that has not burned yet' },
  karasu: { tier: 3, coin: 3, ja: '烏の夜', en: 'Crows', dj: '烏が玉をさらう。線を通した玉は無事。筆で追い払える', de: 'Crows steal shells. Threaded ones are safe. Shoo them with your brush' },
};
export const INTRUDES = {
  fuku: { ja: '招き猫が乱入！', en: 'A lucky cat drops in!', dj: '金の玉が降ってきた', de: 'Gold shells appear' },
  nezumi: { ja: 'ねずみが乱入！', en: 'Mice on the loose!', dj: 'ねずみ花火が上がった', de: 'Whirling mice appear' },
  oyako: { ja: '親子連れが乱入！', en: 'A family drops in!', dj: '親子玉が上がった', de: 'Mother shells appear' },
  bake: { ja: '化け狸が乱入！', en: 'A tanuki drops in!', dj: '化け玉が混ざった', de: 'Trickster shells appear' },
  karasu: { ja: '烏が乱入！', en: 'Crows swoop in!', dj: '玉をさらっていく。筆で追い払え', de: 'They steal shells. Shoo them away' },
  kaza: { ja: '大風車が乱入！', en: 'A pinwheel appears!', dj: '羽根が線を切る', de: 'Its blades cut your fuse' },
};

// ---- 大一番の封じ: 作りを試す。地図で前もって見えるので、備えて散らすか、構わず尖るかを選べる
export const SEALS = {
  kinfuu: { ja: '金封じ', en: 'Gold Seal', dj: '金の玉と金箔は、倍率を生まない', de: 'Gold shells and Gold Leaf give no MULT' },
  nemuri: { ja: '札眠り', en: 'Sleeping Charms', dj: '一筆ごとに、お守りが 1 つ眠る（左から順に）', de: 'Each stroke, one charm sleeps (left to right)' },
  kokuin: { ja: '刻印封じ', en: 'Engraving Seal', dj: '玉の刻印が効かない', de: 'Engravings do nothing' },
  hoshi: { ja: '星隠し', en: 'Starless', dj: '星屑がこぼれない', de: 'No star dust falls' },
  kiku: { ja: '菊攻め', en: 'Peony Flood', dj: '盤に菊玉が 8 つ増える', de: '8 extra Peonies crowd the sky' },
  sumi: { ja: '墨削り', en: 'Dry Ink', dj: '墨が 0.75 倍', de: 'Ink ×0.75' },
};
// はじめの大一番（1-4）は封じなし。千秋楽では 2 つ重なる
export function sealsFor(run, world, night) {
  if (!isBoss(night) || (world === 1 && night === 4)) return [];
  const ids = Object.keys(SEALS), r = rng32((run.seed * 13 + world * 389 + night * 41) >>> 0);
  const a = ids[Math.floor(r() * ids.length)];
  if (world <= WORLDS.length) return [a];
  let b = a; while (b === a) b = ids[Math.floor(r() * ids.length)];
  return [a, b];
}

// ---- 祭りの地図: 世界ごとに 3 本の道。寄り道の種類で、目標と、越えたあとのごほうびが変わる（夜の数は変わらない）
export const NODES = {
  plain: { k: '夜', ja: '夜', en: 'Night', col: '#6a6f8a', dj: 'ふつうの夜', de: 'An ordinary night' },
  matsuri: { k: '祭', ja: '祭', en: 'Festival', col: '#d4573a', dj: '趣向のある夜。趣向の分だけ小判が上乗せ', de: 'A night with a twist, and bonus coins' },
  nazo: { k: '？', ja: '謎', en: 'Mystery', col: '#7a5ac8', dj: '何の夜かは、行くまで分からない。小判 +2', de: 'You find out when you get there. +2 coins' },
  shoubu: { k: '勝', ja: '大勝負', en: 'High Stakes', col: '#c8323a', dj: '目標 1.5 倍。越えれば、珍しいお守りを 3 つから 1 つ ただで', de: 'Target ×1.5. Win to take 1 of 3 rare charms for free' },
  chaya: { k: '茶', ja: '茶屋', en: 'Teahouse', col: '#3f8a5a', dj: '目標 0.7 倍。越えると灯 +1', de: 'Target ×0.7. Clear it for +1 light' },
  tonya: { k: '問', ja: '問屋', en: 'Wholesaler', col: '#b8862a', dj: '越えたあとの屋台に品が 2 つ増え、どれも 1 小判安い', de: 'The next shop has 2 more items, all 1 coin cheaper' },
  ennichi: { k: '縁', ja: '縁日', en: 'Fair', col: '#c2508a', dj: '越えたあとの屋台に「灯ひとつで伝説のお守り」の取り引きが出る', de: 'The next shop offers a legendary charm for one of your lights' },
  boss: { k: '鬼', ja: '大一番', en: 'Boss', col: '#8a1e2a', dj: '妖怪との大一番', de: 'The boss night' },
};
export const NODE_TARGET = { shoubu: 1.5, chaya: 0.7 };
const NODE_W = [['matsuri', 40], ['nazo', 10], ['shoubu', 15], ['chaya', 12], ['tonya', 13], ['ennichi', 10]];
export function mapFor(run, world) {
  const rnd = rng32((run.seed * 17 + world * 7907 + 3) >>> 0), cols = [], usedTw = new Set();
  const pick = () => { let r = rnd() * 100; for (const [t, w] of NODE_W) { r -= w; if (r <= 0) return t; } return 'matsuri'; };
  for (let n = 1; n <= NIGHTS_PER_WORLD; n++) {
    if (isBoss(n)) { cols.push([{ type: 'boss', lane: 1, n }]); continue; }
    if (n === 1 || (world === 1 && n <= 3)) { cols.push([{ type: 'plain', lane: 1, n }]); continue; } // はじめの夜は遊び方を覚える間（道は分かれない）
    const tier = allowedTier(Math.min(world, WORLDS.length), n), all = Object.keys(TWISTS).filter((id) => TWISTS[id].tier <= tier);
    let col = null;
    for (let t = 0; t < 30; t++) {
      col = [0, 1, 2].map((lane) => ({ type: pick(), lane, n }));
      if (new Set(col.map((x) => x.type)).size >= 2) break;
    }
    for (const x of col) {
      if (x.type === 'matsuri' || x.type === 'nazo' || (x.type === 'shoubu' && rnd() < 0.5)) {
        let pool = all.filter((id) => !usedTw.has(id)); if (!pool.length) pool = all;
        x.twist = pool[Math.floor(rnd() * pool.length)]; usedTw.add(x.twist);
      }
      x.coin = (x.twist ? TWISTS[x.twist].coin : 0) + (x.type === 'nazo' ? 2 : 0) + (x.type === 'tonya' || x.type === 'ennichi' ? 1 : 0);
    }
    cols.push(col);
  }
  return cols;
}
// 道のつながり: 3 本に分かれた列どうしは、となりの道までしか移れない
export const linked = (a, b, ca, cb) => ca.length === 1 || cb.length === 1 || Math.abs(a.lane - b.lane) <= 1;
// 越えた夜の寄り道のごほうび（画面とボットの両方から呼ぶ）
export function nodeReward(run, node) {
  run.lastNode = node || null; run.lastNodeGot = null;
  if (node === 'chaya') { if (run.lives < MAX_LIVES) { run.lives++; run.lastNodeGot = 'life'; } else { run.coins += 4; run.lastNodeGot = 'coin'; } }
  if (node === 'shoubu') run.shoubu = (run.shoubu || 0) + 1;
}
// 大勝負のごほうび・縁日の取り引き。引き直しても変わらない
export function bonusItems(run, unlocked, exclude = []) {
  const rnd = rng32((run.seed * 29 + run.world * 613 + run.night * 71) >>> 0), out = [];
  // まだ開いていない珍しいお守りにも、ここでなら出会える（大勝負・縁日の値打ち）
  const pool = (rar) => CHARMS.filter((c) => rar.includes(c.rar) && !run.charms.includes(c.id) && !exclude.includes(c.id) && !c.need);
  if (run.lastNode === 'shoubu') { const p = pool(['r', 'l']); for (let i = 0; i < 3 && p.length; i++) out.push({ kind: 'charm', id: p.splice(Math.floor(rnd() * p.length), 1)[0].id, cost: 0, gift: true }); }
  if (run.lastNode === 'raid') { const p = pool(['l']).length >= 3 ? pool(['l']) : pool(['r', 'l']); for (let i = 0; i < 3 && p.length; i++) out.push({ kind: 'charm', id: p.splice(Math.floor(rnd() * p.length), 1)[0].id, cost: 0, gift: true }); }
  if (run.lastNode === 'ennichi') { const p = pool(['l']); if (p.length) out.push({ kind: 'trade', id: p[Math.floor(rnd() * p.length)].id, cost: 0, life: 1 }); }
  return out;
}

// ---- 流派: 芯のルールそのものを変える開始の型（導火線とは別にえらぶ）
export const SCHOOLS = [
  { id: 'hon', ja: '本流', en: 'Classic', dj: '火に追われながら引く。ふつうの遊び方', de: 'Draw with the flame on your heels' },
  { id: 'tanpitsu', ja: '短筆', en: 'Short Brush', dj: '筆 7 本、墨は 0.45 倍。継ぎ火の輪が大きく、倍率をまるごと持ちこむ', de: '7 strokes, ink ×0.45. Big relight rings carry ALL your MULT', unlock: { best: 4 } },
  { id: 'hoshiyomi', ja: '星読み', en: 'Star Reader', dj: '玉の点は 0.5 倍。星屑の値は 6 倍で、拾いやすく長く残る', de: 'Shell POINTS ×0.5. Star dust is worth ×6, easier to grab, and lingers', unlock: { best: 8 } },
  { id: 'okibi', ja: '置き火', en: 'Slow Match', dj: '引いている間は火がつかない。離した瞬間に燃える。熱はずっと ×3、墨は 0.6 倍', de: 'No flame while you draw; it lights when you let go. Always HOT ×3. Ink ×0.6', unlock: { best: 12 } },
];
export const schoolOf = (id) => SCHOOLS.find((s) => s.id === id) || SCHOOLS[0];

// ---- 玉袋: 自分の玉が、そのまま夜の盤になる。屋台で玉を足し、菊を間引き、玉に刻印を入れる
export const HAZARDS = ['shime', 'koori', 'oni']; // 世界の邪魔玉（袋に入らない）
// 屋台で買える玉。tier = 出はじめる世界
export const POUCH_SHELLS = {
  kin: { cost: 4, tier: 1 }, ootama: { cost: 3, tier: 1 }, senrin: { cost: 4, tier: 1 }, chouchin: { cost: 4, tier: 1 },
  nezumi: { cost: 4, tier: 1 }, roket: { cost: 4, tier: 1 }, oyako: { cost: 5, tier: 1 }, bake: { cost: 4, tier: 1 },
  tome: { cost: 5, tier: 2 }, kingyo: { cost: 5, tier: 2 }, nige: { cost: 6, tier: 2 },
};
export const MODS = {
  gold: { ja: '金箔', en: 'Gold Leaf', dj: 'ひらくと 倍率 +1', de: 'Opens for +1 MULT', cost: 5, col: '#e8b53a' },
  twice: { ja: '二度咲き', en: 'Double Bloom', dj: 'ひらいたあと、もう一度ひらく', de: 'Opens twice', cost: 6, col: '#f2f2ff' },
  glass: { ja: '硝子', en: 'Glass', dj: '点 ×3。ひらくたび 2 割で割れて袋から消える', de: 'POINTS ×3. 20% chance to shatter each time', cost: 4, col: '#7fe8ff' },
  fuse: { ja: '導火', en: 'Fuse Link', dj: 'ひらくと、いちばん近い 2 つの玉へ火を渡す', de: 'Opens and lights the 2 nearest shells', cost: 5, col: '#ff6a3a' },
  star: { ja: '星宿し', en: 'Star-Bearing', dj: '星屑が 3 倍こぼれる', de: 'Drops 3× star dust', cost: 4, col: '#7fb6ff' },
};
export const POUCH_MIN = 8;
export const MAX_SLOTS = 6;
export const ENGI_SLOTS = 2;
// おみくじ（11/23 依頼主「何回でもやりたくなるギミック」→ おみくじ）: 祭りの初めに 1 枚。運はその祭りのあいだ続く。w=出やすさ（合計 100）
// 凶・大凶は「火が速い・そのかわり点が多い」の賭け。引き直しは祭りに 1 回。くじは種から決まる（同じ祭りで同じくじ）
export const OMIKUJI = {
  daikichi: { ja: '大吉', en: 'Great Blessing', w: 6, coins: 12, kin: 2, dj: '小判 +12・金の玉が毎夜 2 つ多い', de: '+12 coins · 2 extra gold shells each night', tj: '大吉！ 今年の夏は、きっと金色だよ', te: 'Great Blessing! This summer will be golden.' },
  chukichi: { ja: '中吉', en: 'Middle Blessing', w: 14, coins: 8, dj: '小判 +8', de: '+8 coins', tj: '中吉。ほどほどが、いちばん長持ちさ', te: 'Middle Blessing. Moderation lasts the longest.' },
  shokichi: { ja: '小吉', en: 'Small Blessing', w: 18, engi: 'shaku', dj: '札「尺玉札」を 1 枚', de: 'A Grand Shell talisman', tj: '小吉でも、札は札。大事に使いな', te: 'Small, but a talisman is a talisman. Use it well.' },
  kichi: { ja: '吉', en: 'Blessing', w: 24, coins: 4, dj: '小判 +4', de: '+4 coins', tj: '吉。まあ、悪くない夜になるよ', te: 'Blessing. Not a bad night ahead.' },
  suekichi: { ja: '末吉', en: 'Future Blessing', w: 16, lives: 1, dj: '灯 +1（やり直しが 1 回ふえる）', de: '+1 light (one more retry)', tj: '末吉は、あとから良くなるくじさ', te: 'Future Blessing gets better as you go.' },
  kyo: { ja: '凶', en: 'Curse', w: 15, flameX: 1.12, chipsX: 1.3, dj: '火が少し速い。そのかわり点 ×1.3', de: 'Flame a bit faster, but POINTS ×1.3', tj: '凶かい。……火は速いけど、そのぶん点が出るよ', te: 'A curse, eh. The flame is faster, but the points come too.' },
  daikyo: { ja: '大凶', en: 'Great Curse', w: 7, flameX: 1.2, chipsX: 1.6, dj: '火が速い。そのかわり点 ×1.6', de: 'Faster flame, but POINTS ×1.6', tj: '大凶は、当たりくじだよ。覚悟しな', te: 'A Great Curse is the jackpot. Brace yourself.' },
};
export function drawOmikuji(seed, n = 0) {
  const rnd = rng32(((seed | 0) * 13 + n * 7919 + 5) >>> 0); rnd(); rnd(); rnd(); let x = rnd() * 100; // 最初の数個は種に引きずられるので捨てる
  for (const [k, o] of Object.entries(OMIKUJI)) { x -= o.w; if (x < 0) return k; }
  return 'kichi';
}
// 効き目を周に入れる。引き直しのときは、引く前の小判・灯・札に戻してから入れ直す
export function applyOmikuji(run, key) {
  const o = OMIKUJI[key]; if (!o) return;
  if (!run.omiBase) run.omiBase = { coins: run.coins, lives: run.lives, engi: [...(run.engi || [])] };
  const b = run.omiBase; run.coins = b.coins; run.lives = b.lives; run.engi = [...b.engi];
  run.omi = key;
  if (o.coins) run.coins += o.coins;
  if (o.lives) run.lives += o.lives;
  if (o.engi && run.engi.length < ENGI_SLOTS) run.engi.push(o.engi);
}
export function bossEngi(run) { const ids = Object.keys(ENGI), r = rng32((run.seed * 5 + run.world * 77) >>> 0); return ids[Math.floor(r() * ids.length)]; }
export const startPouch = (extra = []) => [...Array(10).fill('kiku'), 'kin', 'ootama', 'chouchin', ...extra].map((t) => ({ t, m: null }));
export function pouchCount(pouch) { const c = {}; for (const x of pouch || []) c[x.t] = (c[x.t] || 0) + 1; return c; }
// 夜ごとに袋を切る（同じ周回・同じ夜なら同じ順）
export function deckFor(run, seed) {
  const d = (run.pouch || startPouch()).map((x, i) => ({ t: x.t, m: x.m || null, pi: i }));
  const rnd = rng32(seed + 4049);
  for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
}
// 屋台の品を周回に反映する（画面とボットの両方から呼ぶ）
export function applyItem(run, it) {
  if (it.kind === 'charm') run.charms.push(it.id);
  else if (it.kind === 'recipe') run.recipes[it.id] = (run.recipes[it.id] || 0) + 1;
  else if (it.kind === 'add') run.pouch.push({ t: it.id, m: null });
  else if (it.kind === 'slot') { run.slots = Math.min(MAX_SLOTS, run.slots + 1); run.slotBought = (run.slotBought || 0) + 1; }
  else if (it.kind === 'trade') { run.lives -= it.life || 1; run.charms.push(it.id); }
  else if (it.kind === 'engi') { run.engi = run.engi || []; if (run.engi.length < ENGI_SLOTS) run.engi.push(it.id); }
  else if (it.kind === 'thin') { const i = run.pouch.findIndex((x) => x.t === 'kiku' && !x.m); if (i >= 0 && run.pouch.length > POUCH_MIN) run.pouch.splice(i, 1); run.thinned = (run.thinned || 0) + 1; }
  else if (it.kind === 'engrave') { const x = run.pouch.find((y) => y.t === it.target && !y.m) || run.pouch.find((y) => !y.m); if (x) x.m = it.id; }
}

// 開始の型。夜の形が変わるものだけ
export const FUSES = [
  { id: 'asa', ja: '麻の縄', en: 'Hemp Fuse', dj: 'ふつうの導火線', de: 'The standard fuse', start: [], coins: 4 },
  { id: 'kinshi', ja: '金糸', en: 'Gold Thread', dj: '金運を持って始まる。小判 +4', de: 'Start with Gold Luck and +4 coins', start: ['kinun'], coins: 8, unlock: { wins: 1 } },
  { id: 'hibana', ja: '火花筒', en: 'Spark Tube', dj: '千輪師と飛び火を持つ。墨 0.8 倍', de: 'Crossette Master & Leaping Sparks. Ink ×0.8', start: ['senrin', 'sekirei'], coins: 2, inkX: 0.8, unlock: { best: 8 } },
  { id: 'gouka', ja: '業火', en: 'Hellfire', dj: '鬼火を持つ。火が 1.2 倍速い', de: 'Will-o-wisp. Flame 20% faster', start: ['oniibi'], coins: 4, flameX: 1.2, unlock: { best: 12 } },
  { id: 'hitosuji', ja: '一筋', en: 'One Thread', dj: '一発勝負を持つ。墨 1.5 倍', de: 'All or Nothing. Ink ×1.5', start: ['ippatsu'], coins: 4, inkX: 1.5, unlock: { wins: 2 } },
  { id: 'chouchin', ja: '祭り提灯', en: 'Festival Lantern', dj: '提灯職人と灯りを持つ', de: 'Lantern Maker & Glow', start: ['chouchinshi', 'akari'], coins: 2, unlock: { best: 16 } },
];

// 段位: 上がるごとに 1 つ厳しくなる
export const RANKS = [
  { ja: '見習い', en: 'Apprentice', dj: '', de: '' },
  { ja: '手代', en: 'Journeyman', dj: '目標 +15%', de: 'Targets +15%', target: 1.15 },
  { ja: '職人', en: 'Artisan', dj: '上に加えて 屋台の品 +1 小判', de: '+ Shop items cost +1', target: 1.15, costAdd: 1 },
  { ja: '親方', en: 'Master', dj: '上に加えて 火が 1.1 倍速い', de: '+ Flame 10% faster', target: 1.15, costAdd: 1, flameX: 1.1 },
  { ja: '名人', en: 'Virtuoso', dj: '上に加えて 目標 +40%・灯 2 つ', de: '+ Targets +40%, 2 lights', target: 1.4, costAdd: 1, flameX: 1.1 },
  { ja: '鍵屋', en: 'Grandmaster', dj: '上に加えて 筆 −1 の夜あり（大一番）', de: '+ Boss nights: 1 less stroke', target: 1.4, costAdd: 1, flameX: 1.1, bossStroke: -1 },
  { ja: '玉屋', en: 'Legend', dj: '上に加えて 目標 +80%・灯 1 つ', de: '+ Targets +80%, 1 light', target: 1.8, costAdd: 1, flameX: 1.15, bossStroke: -1 },
  { ja: '花火の極み', en: 'Fireworks Legend', dj: '上に加えて 持てるお守り −1', de: '+ One fewer charm slot', target: 1.8, costAdd: 1, flameX: 1.2, bossStroke: -1, slots: -1 },
];

// 目標点。作りが育つ前提で、夜ごとに伸びる（_dev/hanabi-bot.mjs で測る）
const BASE_TARGET = [200, 400, 700, 1200, 1700, 2400, 3300, 5000];
const WORLD_X = [1, 3.7, 12];

// 目標点: 24 夜を通してなめらかに伸びる（ボットの「3 筆の点」の中央値に合わせた曲線 × TARGET_K）。
// 世界の変わり目で目標が下がって楽になる夜をなくした
// はじめの夜はゆるく（×0.45）、終盤ほどきつく（×0.75）。大一番は ×1.35（技のボーナスと第二幕があるぶん）
export const TARGET_K = [0.39, 0.0155];
export function targetFor(i, rank = RANKS[0], boss = false) {
  const k = TARGET_K[0] + TARGET_K[1] * (i - 1);
  return Math.round((k * 1190 * Math.pow(i, 1.12) * (rank.target || 1) * (boss ? 1.35 : 1)) / 10) * 10;
}
// 千秋楽（24 夜のあとに続く祭り）: 世界は 3 つをめぐり、目標は 1 巡ごとに 1.6 倍、火も速くなる
export const worldOf = (w) => WORLDS[(w - 1) % WORLDS.length];
export const endlessX = (w) => (w > WORLDS.length ? Math.pow(1.6, w - WORLDS.length) : 1);
export function startEndless(run) { run.endless = true; run.done = false; run.world = WORLDS.length + 1; run.night = 1; run.retry = 0; run.lives = Math.max(run.lives, 1); }
export function isBoss(night) { return night === 4 || night === 8; }

// 短い周（run.len 夜で終わる。Reddit の今日の祭りは 4 夜＝第 1 の大一番まで）: いまの夜がその周の最後か
export const lastNight = (run) => !!run.len && (run.world - 1) * NIGHTS_PER_WORLD + run.night >= run.len;
// 次の夜の座標
export const nextCoord = (run) => (lastNight(run) ? null : run.night < NIGHTS_PER_WORLD ? [run.world, run.night + 1] : run.world < WORLDS.length ? [run.world + 1, 1] : null);
const allowedTier = (w, n) => (w === 1 ? (n <= 4 ? 1 : 2) : w === 2 ? (n <= 2 ? 2 : 3) : 3);
// 次の夜に行ける寄り道（地図の次の列のうち、いまの道からつながっているもの）。分かれていなければ []
export function routeChoices(run) {
  const nx = nextCoord(run);
  if (!nx || nx[0] !== run.world) return [];
  const cols = mapFor(run, nx[0]), col = cols[nx[1] - 1], prev = cols[nx[1] - 2];
  if (!col || col.length === 1) return [];
  const at = prev.find((x) => x.lane === (run.lane ?? 1)) || prev[0];
  return col.filter((x) => linked(at, x, prev, col)).map((x) => ({ id: x.twist || null, coin: x.coin, hide: x.type === 'nazo', node: x.type, lane: x.lane, n: x.n }));
}
export function chooseRoute(run, c) {
  const nx = nextCoord(run);
  if (!nx || !c) return;
  run.plan = run.plan || {}; run.used = run.used || [];
  run.plan[`${nx[0]}-${nx[1]}`] = { id: c.id, coin: c.coin, hide: c.hide, node: c.node, lane: c.lane };
  run.lane = c.lane ?? 1;
  if (c.id) run.used.push(c.id);
}
// 古い保存にも新しい項目を足す
export function fixRun(run) {
  if (!run) return run;
  run.lives ??= 3; run.retry ??= 0; run.bloomStreak ??= 0; run.plan ??= {}; run.used ??= [];
  run.pv ??= 4; run.dust ??= 0; run.graze ??= 0; run.waitedNights ??= 0; run.spells ??= {};
  run.pouch ??= startPouch(); run.engi ??= []; run.grow ??= {}; run.school ??= 'hon'; run.lane ??= 1;
  return run;
}
// 1 周で拾った星屑がここに届くたび、提灯が 1 つ増える（5 まで）
export const EXTENDS = [150, 400, 800, 1400, 2200];
export const MAX_LIVES = 5;
// 夜の結果を周回に反映する。'clear' | 'retry' | 'over'
export const freeNight = (run) => (run.rv || 1) >= 11 && !!run.assist && !run.daily && !run.endless && run.world === 1 && run.night === 1;
export function afterNight(run, st) {
  run.bloomStreak = st.blooms > 0 ? st.streak : 0;
  // 腕の層は周回をまたいで持ちこす（星の値・星屑・かすり・技の記録）
  fixRun(run);
  const d0 = run.dust; run.dust += st.dustGot; run.graze += st.graze; run.pv = st.pv;
  run.grow = { ...(st.grow || run.grow) }; // 育つお守りの育ち（負けた夜の分も残る）
  if (st.waited > 0) run.waitedNights++;
  for (const r of st.spellLog || []) { const x = run.spells[r.id] || (run.spells[r.id] = { t: 0, g: 0 }); x.t++; if (r.got) x.g++; }
  run.lastExt = 0;
  // 割れた硝子は袋から消える（後ろから消して番号をずらさない）
  run.lastBroken = 0;
  for (const i of [...(st.broken || [])].sort((a, b) => b - a)) if (run.pouch?.[i]?.m === 'glass') { run.pouch.splice(i, 1); run.lastBroken++; }
  for (const e of EXTENDS) if (d0 < e && run.dust >= e && run.lives < MAX_LIVES) { run.lives++; run.lastExt++; }
  if (st.cleared) { run.retry = 0; return 'clear'; }
  // 版 11（11/22）: 練習の周の第 1 夜は、負けても灯を減らさない（夜の途中で帰るいちばん多い所が第 1 夜。11/19 MCP: 82 回中 42 回）
  if (freeNight(run)) { run.retry++; return 'retry'; }
  run.lives--;
  if (run.lives <= 0) return 'over';
  run.retry++;
  return 'retry';
}

// 異変の予定: 大一番は世界と夜ごとに決まった異変（2 筆目）。世界 2 からはふつうの夜にも、ときどき（千秋楽は多め）
const BOSS_IHEN = { '1-4': 'katamuku', '1-8': 'uragaeru', '2-4': 'hanten', '2-8': 'moeru', '3-4': 'furu', '3-8': 'moeru' };
export function ihenFor(run, world, night, twist, seed) {
  if (twist === 'ippatsu' || twist === 'katamono') return [];
  const key = `${(world - 1) % WORLDS.length + 1}-${night}`, out = [];
  if (BOSS_IHEN[key]) { out.push({ id: BOSS_IHEN[key], at: 1 }); if (key === '3-8') out.push({ id: 'katamuku', at: 'act2' }); return out; }
  const idx = (world - 1) * NIGHTS_PER_WORLD + night, r = rng32(seed + 6151)();
  if (idx >= 9 && r < (world > WORLDS.length ? 0.35 : 0.15)) { const ids = ['katamuku', 'uragaeru', 'hanten', 'moeru', 'furu', 'utsuru']; out.push({ id: ids[Math.floor(rng32(seed + 6152)() * ids.length)], at: 1 }); }
  return out;
}
// 練習の周（初めの 2 周）: 世界 1 の大一番の目標をゆるめる。第 3 夜から 1.94 倍に跳ねて、ほとんどの人がここで終わっていた（Playgama 11/14〜16: 越えた夜の平均 2.9）
export const ASSIST_BOSS = 0.75;
// 情け（決まりの版 8）: 世界 1 のふつうの夜で負けると、次の挑戦は目標 ×0.85、2 度目からは ×0.72（今日の祭りは除く）。
// 11/21 MCP: 遊んだ 104 人の 73% が第 1〜2 夜で終わり、同じ夜で 2 度以上負けた 39 件のうち 28 件はそのまま帰った
export const MERCY = [1, 0.85, 0.72];
// 版 10（11/22 依頼主「中毒性が足りない」）: 情けを世界 2・3 のふつうの夜にも。11/21 MCP: 第 11 夜で 4 回続けて負けてそのまま帰った周があった
export const mercyFor = (run, world, boss) => ((run.rv || 1) >= 8 && !run.daily && !boss && (world === 1 || ((run.rv || 1) >= 10 && world <= WORLDS.length)) ? MERCY[Math.min(2, run.retry || 0)] : 1);
// 版 10: 世界 2・3 の入り口（第 1〜3 夜）の目標 ×0.88。世界 1 は連勝で抜けるのに、第 9〜11 夜・第 17 夜で急に止まっていた（11/21 MCP）
export const ENTRY_EASE = 0.88;
const entryEase = (run, world, night, boss) => ((run.rv || 1) >= 10 && !boss && world >= 2 && world <= WORLDS.length && night <= 3 ? ENTRY_EASE : 1);
// 大妖怪の体力: その人の直前 3 夜の「一筆あたりの点」×3 ×RAID_FORM。上手な人にも初めての人にも、3〜4 筆の勝負になる
export const RAID_FORM = [0.85, 1.0, 0.3], RAID_SPD = 1.5; // 世界ごと（世界 3 は道中の夜で点が伸びやすく、一筆あたりの点が大妖怪の夜より高く出る）
function raidHp(run, target, world) {
  const f = run.form || [], per = f.length ? f.reduce((a, b) => a + b, 0) / f.length : target / 12; // 記録が無い時（途中から入った時）はやさしめ
  return Math.round((Math.max(target * 0.6, per * 3 * RAID_FORM[Math.min(2, world - 1)]) * RAID_SPD) / 10) * 10; // 速攻（ボットの平均 ×2.5）のぶん固く
}
// 夜ごとに中身を変える（決まりの版 9）: 道で趣向を選ばなかった夜にも、前の夜と違う軽い趣向を 1 つ。
// 11/21 依頼主「同じような面が続くとやめる」。第 1 夜（教え）・大一番・大仕掛けの夜・練習の周の第 2 夜（福の神）は除く。やり直しでも同じ趣向
const AUTO_TW = ['nezumi', 'roket', 'oyako', 'kingyo', 'bake', 'katamono', 'gyoretsu', 'senpatsu'];
export function autoTwist(run, world, night) {
  if ((run.rv || 1) < 9 || isBoss(night) || world > WORLDS.length || night === 1 || night === 6 || (night === 3 && world >= 2) || (night === 2 && run.assist && world === 1)) return null;
  // 世界ごとに趣向の順番を混ぜて、夜の順に配る（同じ世界で重ならない）。道で選んだ趣向と、直前の夜の趣向は避ける
  const r = rng32((run.seed * 7919 + world * 131 + 17) >>> 0), order = AUTO_TW.slice();
  for (let k = 0; k < 3; k++) r();
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const used = new Set(run.used || []), prev = run.plan?.[`${world}-${night - 1}`]?.id, cand = order.filter((x) => !used.has(x) && x !== prev), list = cand.length >= 4 ? cand : order;
  return list[[2, 3, 5, 7].indexOf(night) % list.length];
}
export function nightDef(run, world, night) {
  const W = worldOf(world), rank = RANKS[run.rank] || RANKS[0];
  const seed = (run.seed * 31 + world * 1009 + night * 97 + (run.retry || 0) * 7919) >>> 0;
  const rnd = rng32(seed + 13);
  const boss = isBoss(night);
  const mix = {};
  const pool = W.mix.slice(0, Math.min(W.mix.length, 1 + Math.floor((world - 1) * 2 + night / 2)));
  // 盤は玉袋から。世界の邪魔玉（湿り・氷・鬼）だけを、この夜の分だけ混ぜる
  for (const t of pool) if (HAZARDS.includes(t)) mix[t] = 1 + Math.floor(rnd() * (1 + night / 3));
  if (boss) mix.shaku = 1;
  // 大妖怪（版 6〜）: 各世界の最後の夜は、大一番をこえる本物の戦い。封じ・異変・技はかけない
  const raid = (run.rv || 1) >= 6 && night === NIGHTS_PER_WORLD && world <= WORLDS.length;
  const seals = raid ? [] : sealsFor(run, world, night);
  if (seals.includes('kiku')) mix.kiku = (mix.kiku || 0) + 8;
  const rule = boss ? W.rules[(night / 4 - 1 + (run.seed % 2)) % W.rules.length] : null;
  const count = 13 + Math.min(14, world * 2 + night);
  const pl = run.plan?.[`${world}-${night}`], node = pl?.node || (boss ? 'boss' : 'plain'), tid = pl?.id || autoTwist(run, world, night);
  // 練習の周: 世界 1 の大一番 ×0.75、版 4 からは世界 2 の大一番も ×0.85（11/16 の数字: 世界 2 の大一番で目標の 65% 止まり・周が終わっていた）
  const assist = run.assist && boss ? (world === 1 ? ASSIST_BOSS : world === 2 && (run.rv || 1) >= 4 ? 0.85 : 1) : 1;
  const target = Math.round(targetFor((world - 1) * NIGHTS_PER_WORLD + night, rank, boss) * endlessX(world) * (NODE_TARGET[node] || 1) * (SCHOOL_TARGET[run.school] || 1) * assist * (run.assist && (run.rv || 1) >= 6 && world === 1 && (night === 2 || night === 3) ? 0.8 : 1) * mercyFor(run, world, boss) * entryEase(run, world, night, boss) / 10) * 10; // 練習の周の第 2〜3 夜は目標 ×0.8（11/19 MCP: 勝ちは第 2 夜 40%・第 3 夜 39%、夜の途中で帰るのが最多）
  const strokes = 3 + (boss && rank.bossStroke ? rank.bossStroke : 0);
  const idx = (world - 1) * NIGHTS_PER_WORLD + night - 1;
  // 乱入は予告なし。大一番と、はじめの 2 夜にはこない
  const irnd = rng32(seed + 77);
  let intrude = null;
  if (!boss && idx >= 2 && irnd() < 0.26 + world * 0.08) {
    const kinds = world === 1 ? ['fuku', 'nezumi', 'oyako', 'bake'] : ['fuku', 'nezumi', 'oyako', 'bake', 'karasu', 'kaza'];
    intrude = kinds[Math.floor(irnd() * kinds.length)];
    if (tid && tid === intrude) intrude = 'fuku';
  }
  if ((run.rv || 1) >= 8 && run.assist && world === 1 && night === 2) intrude = 'fuku'; // 練習の周の第 2 夜: 招き猫のトラが金の玉をばらまく（序盤に驚きを 1 つ。乱数は上で引き終えている）
  // 大仕掛けの夜（各世界の第 6 夜。gr の周から）: 盤は画面の 2.2 倍の横長、玉 1.8 倍・目標 1.7 倍。異変は起こさない
  // 版 10: 天の川 ×1.5→×1.2・大仕掛け ×1.7→×1.5（11/21 MCP: 第 11 夜＝天の川で 4 回負けて帰った。ボットも前の夜の 1/3 しか取れない）
  const sky = run.grand && (run.rv || 1) >= 3 && night === 3 && world >= 2 && world <= WORLDS.length; // 天の川の夜（版 3〜）
  const grand = sky ? { gw: 1, gh: 2.4, kind: 'seiza' } : run.grand && night === 6 && world <= WORLDS.length && !boss ? { gw: 2.2, kind: ['taki', 'moji', 'renpatsu'][world - 1] } : null;
  return { raid: raid ? { cast: RULES[rule].cast, hp: raidHp(run, target, world) } : null, node, seals, ihen: grand || raid ? null : ihenFor(run, world, night, tid || null, seed), grand, endless: world > WORLDS.length, deck: deckFor(run, seed), flame: (run.assist && (run.rv || 1) >= 5 && world === 1 && night <= 3 ? [0.8, 0.85, 0.9][night - 1] : 1) /* 練習の周の第 1〜3 夜は火を遅く（11/17: 第 1 夜の 3 回に 1 回が負け、負けた回は追いつかれ 2〜3 度） */ * (1 + Math.min(idx, 23) * 0.022) * (world > WORLDS.length ? 1 + 0.06 * (world - WORLDS.length) : 1), gusts: idx >= 2, id: idx + 1, rv: run.rv || 1, world, night, seed, count: grand ? Math.round(count * 1.8) : count, mix, strokes: grand ? strokes + 1 : strokes, refill: 7 + Math.floor(night / 2), target: grand ? Math.round((target * (grand.kind === 'seiza' ? ((run.rv || 1) >= 10 ? 1.2 : (run.rv || 1) >= 4 ? 1.5 : 1.7) : (run.rv || 1) >= 10 ? 1.5 : 1.7)) / 10) * 10 : target, /* 天の川は版 4 から 1.5 倍（11/16: 中央値 97% でやり直しが半分） */ rule, boss, twist: tid || null, twistCoin: pl?.id ? pl.coin || 0 : 0, twistHide: !!pl?.hide, intrude };
}

// 流派ごとの目標の合わせ（_dev/hanabi-bot.mjs の完走率が本流 ±10 ポイントに入るように）
export const SCHOOL_TARGET = { hon: 1, tanpitsu: 1.7, hoshiyomi: 1.05, okibi: 2.05 };
export function newRun({ seed, fuse = 'asa', rank = 0, school = 'hon', len = 0 } = {}) {
  const f = FUSES.find((x) => x.id === fuse) || FUSES[0];
  const run = {
    seed: seed ?? (Date.now() % 100000000), fuse: f.id, rank, world: 1, night: 1,
    charms: f.start.slice(), recipes: {}, coins: f.coins, slots: 5 + (RANKS[rank]?.slots || 0), rerolls: 0, totalScore: 0, nightsCleared: 0, bestChain: 0, stars: 0,
    shopRound: 0, done: false, won: false,
    lives: rank >= 6 ? 1 : rank >= 4 ? 2 : 3, retry: 0, bloomStreak: 0, plan: {}, used: [],
    pv: 4, dust: 0, graze: 0, waitedNights: 0, spells: {},
    pouch: startPouch(f.pouch || []), engi: [], grow: {}, school: schoolOf(school).id, lane: 1,
  };
  if (len > 0) run.len = len; // ふつうの周には項目を足さない（保存と記録を前と同じ形に）
  return run;
}

export function loadoutFor(run) {
  const f = FUSES.find((x) => x.id === run.fuse) || FUSES[0], rank = RANKS[run.rank] || RANKS[0];
  const charms = run.charms.map((id) => CHARM_BY_ID[id]).filter(Boolean);
  const pre = {
    id: '_fuse', mod: (m) => {
      if (f.inkX) m.ink *= f.inkX;
      if (f.flameX) m.flameX *= f.flameX;
      if (rank.flameX) m.flameX *= rank.flameX;
      // 流派: 芯のルールを変える
      if (run.school === 'tanpitsu') { m.ink *= 0.45; m.strokesAdd += 4; m.tsugiKeepX = 1; m.tsugiRX = 1.6; m.tsugiWinX = 1.8; }
      if (run.school === 'hoshiyomi') { m.chipsX *= 0.5; m.dustValX = 6; m.dustLifeX = 1.6; m.dustPickX = 1.5; }
      if (run.school === 'okibi') { m.okibi = true; m.ink *= 0.6; m.heatHold = true; }
      const om = run.omi && OMIKUJI[run.omi]; // おみくじの運（火の速さ・点の倍率・金の玉）
      if (om?.flameX) m.flameX *= om.flameX;
      if (om?.chipsX) m.chipsX *= om.chipsX;
      if (om?.kin) m.addMix.kin = (m.addMix.kin || 0) + om.kin;
    },
  };
  return { charms: [pre, ...charms], recipes: run.recipes, coins: run.coins, streak: run.bloomStreak || 0, pv: run.pv ?? 4, grow: { ...(run.grow || {}) } };
}

// 夜の報酬: 基本 + 残った筆 + 星
export function rewardFor(st, stars, boss) {
  return { base: st.raid ? 12 : boss ? 6 : 3, left: (st.keptStrokes ?? st.strokesLeft) * 1, star: Math.max(0, stars - 1), earned: st.coinsEarned, twist: st.level.twistCoin || 0, interest: 0 };
}
export function interestFor(coins) { return Math.min(3, Math.floor(coins / 5)); }

// 屋台: 持っていないお守り 3 つ + 花火の秘伝 2 つ
const RAR_WEIGHT = { c: 70, r: 25, l: 5 };
export function shopFor(run, unlocked) {
  const rnd = rng32((run.seed * 7 + run.world * 131 + run.night * 17 + run.shopRound * 1013) >>> 0);
  const rank = RANKS[run.rank] || RANKS[0];
  const disc = run.charms.reduce((a, id) => a + (CHARM_BY_ID[id]?.discount || 0), 0);
  const tonya = run.lastNode === 'tonya';
  const cost = (c) => Math.max(1, c + (rank.costAdd || 0) - disc - (tonya ? 1 : 0));
  // その玉が出ない世界・袋に無い玉のためのお守りは並べない
  const hazardWorld = { shime: 2, koori: 2, oni: 3 };
  const usable = (c) => !c.need || (hazardWorld[c.need] ? run.world >= hazardWorld[c.need] : (run.pouch || []).some((x) => x.t === c.need));
  const pool = CHARMS.filter((c) => !run.charms.includes(c.id) && (!unlocked || unlocked.has(c.id)) && usable(c));
  const items = [];
  const taken = new Set();
  // 今の作りに合う型を少し出やすく
  const held = {}; for (const id of run.charms) { const t = CHARM_BY_ID[id]?.tag; if (t) held[t] = (held[t] || 0) + 1; }
  for (let i = 0; i < (tonya ? 4 : 3) && pool.length; i++) {
    let total = 0; const w = pool.map((c) => { const v = taken.has(c.id) ? 0 : RAR_WEIGHT[c.rar] * (1 + (held[c.tag] || 0) * 0.45); total += v; return v; });
    if (total <= 0) break;
    let r = rnd() * total, pick = 0; for (let j = 0; j < pool.length; j++) { r -= w[j]; if (r <= 0) { pick = j; break; } }
    taken.add(pool[pick].id);
    items.push({ kind: 'charm', id: pool[pick].id, cost: cost(pool[pick].cost) });
  }
  const pouch = run.pouch || startPouch();
  const shellPool = Object.keys(POUCH_SHELLS).filter((t) => POUCH_SHELLS[t].tier <= run.world);
  // 1) 玉を足す
  const add = shellPool[Math.floor(rnd() * shellPool.length)];
  const bought = Math.max(0, pouch.length - 13 + (run.thinned || 0)), mods = pouch.filter((x) => x.m).length;
  items.push({ kind: 'add', id: add, cost: cost(POUCH_SHELLS[add].cost + Math.floor(bought / 2)) }); // 玉は買うほど高くなる
  // 刻印の候補: 袋のまだ刻印のない玉ひとつ（半分は菊以外を狙う）
  const modIds = Object.keys(MODS), mod = modIds[Math.floor(rnd() * modIds.length)];
  const bare = pouch.filter((x) => !x.m), nonKiku = bare.filter((x) => x.t !== 'kiku');
  const tgt = (nonKiku.length && rnd() < 0.5 ? nonKiku : bare)[Math.floor(rnd() * Math.max(1, (nonKiku.length && rnd() < 0.5 ? nonKiku : bare).length))];
  // 2) 刻印・間引き・秘伝のどれか 1 つ（屋台の札は 6 枚まで）
  const kikuN = pouch.filter((x) => x.t === 'kiku' && !x.m).length, roll = rnd();
  if (tgt && roll < 0.45) items.push({ kind: 'engrave', id: mod, target: tgt.t, cost: cost(MODS[mod].cost + mods) });
  else if (kikuN > 0 && pouch.length > POUCH_MIN && roll < 0.8) items.push({ kind: 'thin', id: 'kiku', cost: cost(2 + (run.thinned || 0)) });
  else { const own = [...new Set(pouch.map((x) => x.t))]; const t = own[Math.floor(rnd() * own.length)] || 'kiku'; if (SHELLS[t]) items.push({ kind: 'recipe', id: t, cost: cost(3 + (run.recipes[t] || 0) * 2) }); }
  // 4) 縁起物（使い切り）。持てるのは 2 つまで
  const eids = Object.keys(ENGI), e = eids[Math.floor(rnd() * eids.length)];
  items.push({ kind: 'engi', id: e, cost: cost(ENGI[e].cost) });
  // お守りの枠が埋まったら「袋を広げる」（6 枠まで。買うほど高い）
  if (run.charms.length >= run.slots - 1 && run.slots < MAX_SLOTS) items.push({ kind: 'slot', id: 'slot', cost: cost(18 + 10 * (run.slotBought || 0)) });
  if (tonya) { const a2 = shellPool[Math.floor(rnd() * shellPool.length)]; items.push({ kind: 'add', id: a2, cost: cost(POUCH_SHELLS[a2].cost + Math.floor(bought / 2)) }); }
  return items;
}

export function rerollCost(run) {
  const free = run.charms.some((id) => CHARM_BY_ID[id]?.freeReroll) && run.rerolls === 0;
  return free ? 0 : 2 + run.rerolls;
}

export function advance(run) {
  run.rerolls = 0; run.shopRound = 0; run.retry = 0; run.lastNode = null; run.lastNodeGot = null; run.shopAt = null;
  if (lastNight(run)) { run.done = true; run.won = true; return 'won'; } // 短い周は、最後の夜を越えたら完走
  if (run.night < NIGHTS_PER_WORLD) { run.night++; return 'night'; }
  if (run.world < WORLDS.length || run.endless) { run.world++; run.night = 1; run.lane = 1; return 'world'; } // 千秋楽: 世界 4 から先も続く
  run.done = true; run.won = true;
  return 'won';
}
export const clearedCount = (run) => (run.world - 1) * NIGHTS_PER_WORLD + run.night - 1;

// ---- 周回をまたぐ記録: 周回ごとに経験がたまり、お守りと開始の型が開く
export const START_POOL = 38;
export function unlockedCharms(meta) {
  const xp = meta?.xp || 0, n = Math.min(CHARMS.length, START_POOL + Math.floor(xp / 30));
  const order = CHARMS.slice().sort((a, b) => ({ c: 0, r: 1, l: 2 }[a.rar] - { c: 0, r: 1, l: 2 }[b.rar]));
  return new Set(order.slice(0, n).map((c) => c.id));
}
export function fuseOpen(f, meta) {
  if (!f.unlock) return true;
  return (f.unlock.wins ? (meta?.wins || 0) >= f.unlock.wins : true) && (f.unlock.best ? (meta?.best || 0) >= f.unlock.best : true);
}
export function xpFor(run) { return run.nightsCleared * 5 + (run.won && !run.len ? 60 : 0) + run.rank * 5; } // 短い周の完走は、祭りの大団円のぶんを足さない

// ---------------------------------------------------------------- 夜の結果と屋台の手続き
// 画面（main.js）・ボット・ランキングの確かめ役（verify.js）が同じ関数を通るので、1 周をそっくり再現できる
export const LOG_VERSION = 1;
export function settleNight(run, st, def) {
  run.bestChain = Math.max(run.bestChain || 0, st.bestChain); run.totalScore += st.score; run.inNight = null;
  const res = afterNight(run, st);
  if (res !== 'clear') return { res };
  const stars = starsFor(st); run.stars += stars; run.nightsCleared++;
  const rw = rewardFor(st, stars, def.boss), interest = interestFor(run.coins);
  let engi = null;
  if (def.boss) { run.engi = run.engi || []; if (run.engi.length < ENGI_SLOTS) { engi = bossEngi(run); run.engi.push(engi); } }
  // 大成功のごほうび（版 6〜）: ふつうの夜で星 3 つなら、札が 1 枚（札がいっぱいなら小判 +3）
  let fuku = null;
  if ((run.rv || 1) >= 6 && stars === 3 && !def.boss) { run.engi = run.engi || []; if (run.engi.length < ENGI_SLOTS) { const ids = Object.keys(ENGI); fuku = ids[Math.floor(rng32((run.seed * 7 + run.world * 131 + run.night * 17) >>> 0)() * ids.length)]; run.engi.push(fuku); } else { run.coins += 3; fuku = 'coin'; } }
  const gain = rw.base + rw.left + rw.star + rw.earned + rw.twist + interest;
  run.coins += gain;
  nodeReward(run, def.node);
  if (def.raid) { run.lastNode = 'raid'; run.raids = (run.raids || 0) + 1; }
  else if ((run.rv || 1) >= 6) run.form = [...(run.form || []), Math.round(st.score / Math.max(1, st.strokesUsed))].slice(-3);
  run.shopAt = `${run.world}-${run.night}`; // 屋台で読みなおしても、越えた夜をもう一度遊ばない
  return { res, stars, rw, interest, gain, engi, fuku };
}
// 屋台を開く: ふつうの品・買い戻し（売った値 +1）・大勝負のほうびと縁日の取り引き（引き直しても残る）
export function openShop(run, unlocked) {
  const sh = { items: shopFor(run, unlocked), sold: [], back: null, bonus: [], giftTaken: false };
  let back = null;
  while (run.soldIds?.length && !back) { const id = run.soldIds.shift(); if (!run.charms.includes(id) && CHARM_BY_ID[id]) back = id; }
  if (back) { sh.back = { kind: 'charm', id: back, cost: Math.max(1, Math.floor(CHARM_BY_ID[back].cost / 2)) + 1, back: true }; sh.items.push({ ...sh.back }); }
  sh.bonus = bonusItems(run, unlocked, sh.items.map((x) => x.id));
  sh.bonus.forEach((x, bi) => sh.items.push({ ...x, bi }));
  return sh;
}
export function rerollShop(sh, run, unlocked) {
  const c = rerollCost(run); if (c > run.coins) return false;
  run.coins -= c; run.rerolls++; run.shopRound++;
  sh.items = shopFor(run, unlocked); sh.sold = [];
  if (sh.back && !run.charms.includes(sh.back.id)) sh.items.push({ ...sh.back });
  sh.bonus.forEach((x, bi) => { if (!x.taken && !(x.gift && sh.giftTaken)) sh.items.push({ ...x, bi }); });
  return true;
}
// 買えない理由（買えるなら ''）
export function cantBuy(sh, run, i) {
  const it = sh.items[i];
  if (!it || sh.sold.includes(i) || (it.gift && sh.giftTaken)) return 'gone';
  if (it.cost > run.coins) return 'coins';
  if (it.kind === 'charm' || it.kind === 'trade') { if (run.charms.includes(it.id)) return 'held'; if (run.charms.length >= run.slots) return 'full'; }
  if (it.kind === 'trade' && run.lives < 2) return 'lives';
  if (it.kind === 'engi' && (run.engi || []).length >= ENGI_SLOTS) return 'engi';
  if (it.kind === 'slot' && run.slots >= MAX_SLOTS) return 'gone';
  return '';
}
export function buyItem(sh, run, i) {
  const why = cantBuy(sh, run, i); if (why) return why;
  const it = sh.items[i];
  run.coins -= it.cost; sh.sold.push(i);
  applyItem(run, it);
  if (it.back) sh.back = null;
  if (it.bi !== undefined) { sh.bonus[it.bi].taken = true; if (it.gift) { sh.giftTaken = true; sh.items.forEach((x, j) => { if (x.gift && !sh.sold.includes(j)) sh.sold.push(j); }); } }
  return '';
}
export const sellPrice = (run, id) => Math.max(1, Math.floor(CHARM_BY_ID[id].cost / 2)) + (CHARM_BY_ID[id].sellGrow ? (run.grow?.[id] || 0) : 0);
// 売ったら育ちは消える（買い戻しで育ちが残らない）
export function sellCharm(run, i) {
  const id = run.charms[i]; if (!id || !CHARM_BY_ID[id]) return 0;
  const p = sellPrice(run, id);
  run.charms.splice(i, 1); if (run.grow) delete run.grow[id];
  run.coins += p; (run.soldIds = run.soldIds || []).push(id);
  return p;
}
export function swapCharms(run, i, j) { const a = run.charms; if (i < 0 || j < 0 || i >= a.length || j >= a.length) return false; [a[i], a[j]] = [a[j], a[i]]; return true; }
// 線香花火の小判（いちばん長く保って 15）
export const SENKO_MAX = 15;
