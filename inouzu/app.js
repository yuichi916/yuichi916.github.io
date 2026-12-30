// AIの伊能図：動かす所。計算は ma.js、絵は e.js、データは data/ の静かなファイルだけ。
import * as M from "./ma.js";
import * as E from "./e.js";

const $ = (s) => document.querySelector(s);
const el = (tag, attrs = {}, kids = []) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k === "text") e.textContent = v; else if (v !== null) e.setAttribute(k, v);
  for (const k of kids) e.append(k);
  return e;
};
const svg = (d, cls = "") => { const t = document.createElement("template"); t.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"${cls ? ` class="${cls}"` : ""}><path d="${M.maru(d)}"/></svg>`; return t.content.firstChild; };
const suji = (n) => n.toLocaleString("ja-JP");

const LV1 = { sumu: "s", hito: "h", tochu: "t", todokazu: "x" };
const MARK = { "紙": "PDF か画像にしか無い", "壁": "ボットよけで止まった", "迷": "公式サイトが見つけにくい・引っ越した", "持ちこみ": "見つかったのは持ちこみだけ" };
const E1 = {
  s: "@10,10,6.500@M15 15l6 6", p: "M5 3h10l4 4v14H5zM15 3v4h4M8 11h8M8 14.500h8M8 18h5", f: "M5 3h10l4 4v14H5zM15 3v4h4M8 18v-6h2.200a1.800 1.800 0 0 1 0 3.600H8M14 18v-6h3M14 15h2.500",
  A: "M5 3h10l4 4v14H5zM15 3v4h4M8 14l3 3 5.500-7", H: "M6 3l4 1 1 5-3 2c1 3 3 5 5 6l2-3 5 1 1 4c-1 2-3 2-5 2C9 20 4 14 4 7c0-2 0-3 2-4z",
  N: "M8 8.500a4 4 0 1 1 5.500 3.700c-1 .5-1.500 1.200-1.500 2.800M12 18.500v.1", dots: "@5,12,1.300@@12,12,1.300@@19,12,1.300@", x: "M5 5l14 14M19 5L5 19",
};
const E1_NA = { s: "検索", p: "ページ", f: "PDF", A: "答えのページ" };
const SHIRASE = "https://github.com/yuichi916/yuichi916.github.io/issues/new?title=" + encodeURIComponent("歩いてほしい用事：");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

// mode：minna＝用事をぜんぶ見わたす、taira＝いつもの地図、moguru＝1段ずつもぐる
const cv = $("#c"), c = cv.getContext("2d");
const st = { W: 0, H: 0, dpr: 1, id: null, kind: "n", mode: "taira", pin: null, hover: null, tile: null, yori: { m: 1, x: 0, y: 0 }, dan: null, P: {}, base: {}, sakai: {}, S: {}, lights: [], D: {}, youji: [], byCode: {}, machi: {}, kazu: null, chiisai: [], michi: null };

// ---- 動き：名前つきの値を、決まった時間で動かす ----
const tw = {};
const now = () => performance.now();
function val(n, t = now()) {
  const w = tw[n]; if (!w) return 0;
  const p = w.ms ? Math.max(0, Math.min(1, (t - w.t0) / w.ms)) : 1;
  return w.a + (w.b - w.a) * (w.lin ? p : p * p * (3 - 2 * p));
}
function go(n, b, ms = 0, { delay = 0, lin = false } = {}) {
  const t = now(); tw[n] = { a: val(n, t), b, t0: still ? t : t + delay, ms: still ? 0 : ms, lin }; wake();
}
const put = (n, b) => go(n, b, 0);
const moving = (t) => Object.values(tw).some((w) => t < w.t0 + w.ms);
let asleep = true, ato = null;                                              // ato＝用事のかえ替えの続き：とちゅうで何か押されたら、先に済ませる
const tsugi = (f, ms) => { ato = { f, id: setTimeout(sumasu, still ? 0 : ms) }; };
function sumasu() { if (!ato) return; const { f, id } = ato; ato = null; clearTimeout(id); f(); }
function wake() { if (asleep) { asleep = false; requestAnimationFrame(frame); } }
function frame() { const t = now(); koma(t); if (moving(t)) requestAnimationFrame(frame); else { asleep = true; koma(now()); } }

const mado = (o = {}) => M.view({ W: st.W, H: st.H, kind: st.kind, f: val("f"), e: val("e"), q: val("q"), tile: st.tile, yori: st.yori, ...o });
function koma(t) {
  const v = mado(), f = val("f", t), e = val("e", t), sunk = val("sunk", t), koi = Math.max(0, 1 - f * 1.8);
  const o = { ...st, v, P: st.P[st.kind], base: st.base[st.kind], sakai: st.sakai[st.kind], sunk, e, q: val("q", t), dn: val("dn", t), pn: val("pn", t), lit: val("lit", t), alpha: val("alpha", t), aruku: val("aruku", t) * (1 - e), pin: st.mode === "minna" ? null : st.pin, hover: st.hover === st.pin ? null : st.hover };
  E.egaku(c, o);
  $("#minna").style.opacity = String(koi); $("#minna").style.visibility = koi > 0 ? "visible" : "hidden";
  for (const m of st.chiisai) { const a = m.dataset.id === st.id && val("alpha", t) > 0 ? "hidden" : ""; if (m.style.visibility !== a) m.style.visibility = a; } // 大きい方で描いている間だけ、小さい方をしまう
  kazoeru(sunk); okuMichi(v, e, val("sen", t));
}

// ---- 大きさ ----
function hakaru() {
  st.W = innerWidth; st.H = innerHeight; st.dpr = Math.min(devicePixelRatio || 1, st.W < 760 ? 2 : 1.5);
  cv.width = Math.round(st.W * st.dpr); cv.height = Math.round(st.H * st.dpr);
  if (st.mode === "minna") st.tile = ichi(st.id);
}
const komakasa = (kind) => Math.max(0.42, Math.min(st.W < 760 ? 0.9 : 1.25, Math.max(...[0, 1].map((e) => M.view({ W: st.W, H: st.H, kind, e, yori: st.yori }).z)) * st.dpr * 1.05));
function kami(kind) {
  const S = komakasa(kind);
  if (st.base[kind] && Math.abs(S / st.S[kind] - 1) < 0.22) return false;
  st.S[kind] = S; st.base[kind] = E.shitaji(st.P[kind], kind, S); st.sakai[kind] = E.kyokai(st.P[kind], kind, S); return true;
}
const akari = () => { st.lights = youjiOf(st.id).s === "0" ? [] : E.akari(st.P[st.kind], st.kind, st.S[st.kind]); };
let kr; const kamiAto = () => { clearTimeout(kr); kr = setTimeout(() => { if (kami(st.kind)) { akari(); wake(); } }, 260); };

// ---- 用事を敷く ----
const youjiOf = (id) => st.youji.find((y) => y.id === id);
const iroNo = () => (youjiOf(st.id)?.imi ? youjiOf(st.id) : youjiOf("sodai")), imi = (k) => iroNo().imi[k], dan = (k) => iroNo().dan[k] || "答えは「窓口か郵送で」";
function shiku(id) {
  const y = youjiOf(id), kind = y.s === "k" ? "k" : "n", P = st.P[kind];
  st.id = id; st.kind = kind; st.hover = null; st.yori = { m: 1, x: 0, y: 0 }; st.dan = null; put("dn", 0);
  E.awaseru(P, (code) => st.D[code] && st.D[code][id]);
  kami(kind); akari();
  st.list = P.filter((o) => o.r);
  st.kazu = M.counts(st.list.map((o) => o.r)); st.cum = M.made(st.list.map((o) => o.r)); st.kazoeta = -1;
  put("lit", y.s === "0" ? 0 : 1);
  document.body.classList.toggle("mada", y.s === "0");
  document.querySelectorAll("#tana button[data-id]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === id)));
  $(`#tana button[data-id="${id}"]`).scrollIntoView({ block: "nearest", inline: "center", behavior: "auto" });
  hanrei(); ashiato(); midashi(); zentai();
  const { lv } = st.kazu;
  cv.setAttribute("aria-label", y.s === "0" ? `${y.na}：まだ、AIが歩いていない用事` : `${y.q}をAIに調べさせた地図。${y.s === "z" ? "全国" : "高知県"}の${suji(st.list.length)}市区町村のうち、${["s", "h", "t", "x"].filter((k) => y.dan[k]).map((k) => `${y.dan[k]}のは${lv[k]}`).join("、")}`);
}
// 左上の見出し：何の地図かを、いちばん大きい字で言う
function midashi() {
  const y = youjiOf(st.id), h = $("#midashi"), s = $("#soe"), put2 = (a, b, t) => { h.replaceChildren(el("span", { text: a }), el("span", { text: b })); s.replaceChildren(...t.match(/[^。]+?(?:のうち、|。|$)/g).map((q) => el("span", { text: q }))); };
  $("#nanmai").textContent = st.mode === "minna" ? "" : `${st.youji.length}の用事のうち、${y.s === "z" ? "全国はこれが1枚め" : y.s === "k" ? "高知県だけの1枚" : "これからの1枚"}`;
  if (st.mode === "minna") return put2("用事の数だけ、", "日本がある", "明るいのは、AIが歩き終えた用事。暗いのは、これから。");
  if (y.s === "0") return put2(y.na, "", "この用事は、まだAIが歩いていない。");
  const k = st.mode === "moguru" ? Math.round(tw.q.b) : st.dan, n = k && st.kazu.at[k], tsuita = st.kazu.lv.s + st.kazu.lv.h;
  put2(`${y.q}を、`, "AIに調べさせた", k ? (k === 7 ? `6歩までに着かなかった町 ${suji(n)}` : `${k}歩で答えに着いた町 ${suji(n)}`) : `${y.s === "z" ? `全国${suji(st.list.length)}の市区町村` : `高知県の${st.list.length}市町村`}のうち、${suji(tsuita)}で答えに着いた。${suji(st.list.length - tsuita)}では着けなかった。`);
}
function hanrei() {
  const y = iroNo(); $("#iro-na").textContent = `「${y.na}」の色`;
  [...document.querySelectorAll("#iro li")].forEach((e, i) => { const k = "shtx"[i]; e.hidden = !y.dan[k]; e.querySelector("b").textContent = y.dan[k] || ""; e.querySelector("span").textContent = y.imi[k]; });
  $("#han").replaceChildren(...["s", "h", "t", "x"].filter((k) => y.dan[k]).map((k) => el("li", { title: y.imi[k], "data-k": k }, [el("i", { style: `background:${E.IRO[k]}` }), y.dan[k], el("b", { text: "0" })])));
  const box = $("#koko"), m = st.kind === "k" && st.chiisai.find((q) => q.dataset.id === st.id); box.hidden = !m; if (m) { const w = document.createElement("canvas"); w.width = m.width; w.height = m.height; w.getContext("2d").drawImage(m, 0, 0); box.replaceChildren(w, "高知県だけ"); }
}
// 灯りがつくのに合わせて、凡例の数と足あとを進める
function kazoeru(sunk) {
  const k = Math.max(0, Math.min(7, Math.floor(sunk + 0.45))); if (k === st.kazoeta || !st.cum) return; st.kazoeta = k;
  for (const li of document.querySelectorAll("#han li")) li.lastChild.textContent = suji(st.cum[k][li.dataset.k]);
  document.querySelectorAll("#fukasa button").forEach((b, i) => b.classList.toggle("mae", i + 1 > k));
  const ato = st.list.length - Object.values(st.cum[k]).reduce((a, n) => a + n, 0);          // 赤い点の意味。歩き終えたら、同じ所で、次にできる事を言う
  $("#aru").replaceChildren(...(ato ? [el("i"), "調べ歩いているAI", el("b", { text: suji(ato) })] : [el("u"), el("span", {}, ["町を押すと、", el("em", { text: "AIがたどった" }), "道が見える"])]));
}
// 右下の棒：何歩で着いたか。色は凡例と同じ。押すと、その歩数の町だけが光る（もぐっている時は、その段へ）
function ashiato() {
  const uchi = Array.from({ length: 8 }, () => ({ s: 0, h: 0, t: 0, x: 0 })), ue = Math.max(...st.kazu.at.slice(1)); for (const o of st.list) uchi[o.d][o.r[0]]++;
  $("#fukasa div").replaceChildren(...[1, 2, 3, 4, 5, 6, 7].map((k) => {
    const n = st.kazu.at[k], na = k === 7 ? `6歩までに着かなかった町 ${n}（とちゅうまで分かった${st.kazu.lv.t}、見つからなかった${st.kazu.lv.x}）` : `${k}歩で答えに着いた町 ${n}`;
    const bo = el("i", { style: `--h:${(n / ue).toFixed(4)}` }, ["s", "h", "t", "x"].filter((q) => uchi[k][q]).map((q) => el("u", { style: `flex:${uchi[k][q]};background:${E.IRO[q]}` })));
    const b = el("button", { type: "button", "aria-label": na, title: na, "aria-pressed": "false", "data-k": k }, [el("span", { text: suji(n) }), bo, el("em", { text: k === 7 ? "着かず" : `${k}歩` })]);
    if (!n) b.classList.add("nashi");
    b.addEventListener("click", () => danErabu(k)); return b;
  }));
  ashiKata();
}
function ashiKata() { const k = st.mode === "moguru" ? Math.round(tw.q.b) : st.dan; document.querySelectorAll("#fukasa button").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.k === k))); $("#b-moguru").setAttribute("aria-pressed", String(st.mode === "moguru")); $("#b-moguru span").textContent = st.mode === "moguru" ? "地図にもどる" : "歩数ごとに見る"; document.body.classList.toggle("moguru", st.mode === "moguru"); }
function danErabu(k) {
  sumasu();
  if (st.mode === "moguru") { if (Math.round(tw.q.b) === k) taira(); else moguru(k); return; }
  if (st.pin) tomeru(null);
  if (st.dan === k) { st.dan = null; go("dn", 0, 260); } else { st.dan = k; go("dn", 1, 260); if (val("sunk") < 7) { put("sunk", 7); put("aruku", 0); } }
  ashiKata(); midashi(); wake();
}

// ---- 画面の行き来 ----
const ichi = (id) => { const b = $(`#minna button[data-id="${id}"] canvas`).getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
function kasaneru(on) { document.body.classList.toggle("minna", on); $("#minna").classList.toggle("on", on); }
// AIを歩かせる：赤い点が、1歩ごとに灯りへかわる
function arukaseru(ms, delay = 0) { put("sunk", 0); put("aruku", 0); go("aruku", 1, 380, { delay }); go("sunk", 7, ms, { delay: delay + 420, lin: true }); }

function miwatasu() {               // 用事をぜんぶ見わたす
  sumasu(); if (st.mode === "minna") return;
  st.mode = "minna"; tomeru(null); midashi(); ashiKata();
  st.tile = ichi(st.id);
  go("e", 0, 420); put("sunk", 7); put("aruku", 0); go("dn", 0, 200); go("f", 0, 800, { delay: val("e") > 0.01 ? 380 : 0 }); put("alpha", 1); go("alpha", 0, 1, { delay: val("e") > 0.01 ? 1200 : 820 });
  kasaneru(true); document.body.classList.remove("mada");
}
function hairu(id, code = null) {   // 小さな一枚に入る
  sumasu(); st.mode = "taira"; kasaneru(false);
  st.tile = ichi(id); shiku(id);
  put("f", 0); put("e", 0); put("pn", 0); put("alpha", 1); go("f", 1, 900);
  if (youjiOf(id).s === "0") { kaku(); return; }
  arukaseru(3000, 700); if (code) tsugi(() => tomeru(code), 950); kaku();
}
function erabu(id, code = null, owari = null) {   // 下の列・さがす・住所のうしろ から
  sumasu();
  if (st.mode === "minna") { hairu(id, code); if (owari) owari(); return; }
  if (id === st.id) { if (code) tomeru(code); if (owari) owari(); return; }
  const keep = code || (st.pin && st.D[st.pin.t.code][id] ? st.pin.t.code : null);
  tomeru(null, true); go("alpha", 0, 200);
  tsugi(() => {
    st.mode = "taira"; put("e", 0); shiku(id); go("alpha", 1, 320);
    if (youjiOf(id).s !== "0") { if (keep) { put("sunk", 7); put("aruku", 0); tomeru(keep); } else arukaseru(2600, 250); }
    kaku(); if (owari) owari();
  }, 210);
}
function taira() { sumasu(); if (st.mode !== "moguru") return; st.mode = "taira"; go("e", 0, 800); ashiKata(); midashi(); }
function moguru(k) {                // その段まで下りる
  sumasu();
  if (st.mode === "minna" || youjiOf(st.id).s === "0") return;
  if (st.pin) tomeru(null);
  if (st.mode !== "moguru") { put("q", k); st.dan = null; go("dn", 0, 200); put("sunk", 7); put("aruku", 0); st.yori = { m: 1, x: 0, y: 0 }; zentai(); } else go("q", k, 620);
  st.mode = "moguru"; go("e", 1, 1000); ashiKata(); midashi();
}
const hajime = () => M.step(0, 1, st.kazu.at);
function idan(by) { if (st.mode !== "moguru") return; const k = M.step(tw.q.b, by, st.kazu.at); if (k < 1) taira(); else moguru(k); }
const kaku = () => { if (st.mode !== "minna") history.replaceState(null, "", M.writeHash(st.id, st.pin ? st.pin.t.code : null)); };

// ---- 町 ----
async function yomu(code) {
  if (!st.machi[code]) { const r = await fetch(`data/machi/${code}.json`); if (!r.ok) throw new Error(String(r.status)); st.machi[code] = await r.json(); }
  return st.machi[code];
}
const e1 = (k) => svg(E1[k]);
async function tomeru(code, damaru = false) {
  const box = $("#ito"), o = code && st.list.find((q) => q.t.code === code);
  st.pin = o || null; st.michi = null; put("sen", 0);
  st.hover = null; $("#fuda").hidden = true; box.replaceChildren(); box.dataset.code = o ? code : ""; if (!o) kiroku(null);
  go("pn", o ? 1 : 0, 260); if (st.mode !== "minna" && !damaru) kaku();
  wake(); if (!o) return;
  if (st.mode === "moguru") taira();
  if (st.dan) { st.dan = null; go("dn", 0, 200); ashiKata(); midashi(); }
  if (val("sunk") < 7) { put("sunk", 7); put("aruku", 0); }
  const r = o.r;
  let m = null; try { m = (await yomu(code)).tasks[st.id]; } catch { /* 記録が読めない時も、線と形は出す */ }
  if (st.pin !== o) return;
  const tama = M.beads(r, m ? m.trail : []).map((b) => {
    if (b.c === "A" && r[0] === "t") b.c = "p";                             // とちゅうまでの町には「答え」と書かない
    const na = b.q ? `検索「${b.q}」` : `${E1_NA[b.c]}　${b.url}`;
    return el(b.url ? "a" : "span", { class: `tama ${b.c}`, title: na, "aria-label": na, href: b.url || null, target: b.url ? "_blank" : null, rel: b.url ? "noopener nofollow" : null }, [e1(b.c)]);
  });
  const kids = [], url = m && /^https?:\/\//.test(m.answer_url || "") ? m.answer_url : "";
  if (r[0] === "s") kids.push(url ? el("a", { href: url, target: "_blank", rel: "noopener nofollow", text: "答えをひらく" }) : el("span", { text: dan("s") }));
  if (r[0] === "h") { const t = (m && m.contact) || "電話・窓口", tel = M.denwa(t); tama.push(el("span", { class: "tama H", title: "ここから先は人" }, [e1("H")])); kids.push(tel ? el("a", { href: `tel:${tel.replaceAll("-", "")}`, title: t, text: tel }) : el("span", { class: "ji", text: t, title: t })); }
  if (r[0] === "t" || r[0] === "x") { tama.push(el("span", { class: "tama N", title: imi(r[0]) }, [e1("N")])); kids.push(el("span", { text: dan(r[0]), title: imi(r[0]) })); }
  const more = el("button", { type: "button", "aria-label": `${o.t.name}の記録をぜんぶ見る`, title: "記録をぜんぶ見る" }, [e1("dots")]);
  more.addEventListener("click", () => kiroku(code)); kids.push(more);
  const na = el("div", { class: "na" }, [o.t.name, el("small", { text: st.byCode[code].pref })]);
  tama.forEach((b, i) => b.style.setProperty("--i", i));
  box.style.visibility = "hidden";                                          // 置き場が決まる（次の1こま）まで見せない
  box.append(na, ...tama, el("div", { class: "saki", style: `--i:${tama.length}` }, kids));
  yokeru(); go("sen", 1, 160 + tama.length * 150, { lin: true });
}
// 測り線の置き場を決める（見出し・題・足あと・道具・下の列をよける）
function yokeru() {
  const o = st.pin, box = $("#ito"), na = box.querySelector(".na"); if (!o || !na) return;
  const [x, y] = M.at(M.view({ W: st.W, H: st.H, kind: st.kind, yori: st.yori }), o.x, o.y, 0), P = 6;
  const sake = ["#dai", "h1", "#fukasa", ".dougu", "#yori", "#tana"].map((s) => $(s).getBoundingClientRect()).filter((r) => r.width).map((r) => [r.left - P, r.top - P, r.right + P, r.bottom + P]);
  st.michi = M.michi({ x, y, n: box.querySelectorAll(":scope > .tama").length, lw: box.querySelector(".saki").offsetWidth, nw: na.offsetWidth, W: st.W, H: st.H, sake, step: st.W < 360 ? 34 : st.W < 760 ? 38 : 42 });
}
const MIHON = { n: "07203", k: "39412" };     // 郡山市と四万十町：面が大きく、押しやすい
function okuMichi(v, e, t) {
  const box = $("#ito"), o = st.pin, f = $("#fuda"), h = st.hover;
  f.hidden = !h || h === o; if (!f.hidden) { const [x, y] = M.at(v, h.x, h.y, e > 0.5 ? h.d : 0); f.textContent = h.t.name; f.style.transform = `translate(${Math.min(x + 12, st.W - f.offsetWidth - 8)}px,${Math.max(4, y - 28)}px)`; }
  box.style.visibility = o && e < 0.05 && st.mode === "taira" ? "" : "hidden";
  // 押せる所の合図：歩き終えたら、町をひとつ、赤い輪でさす。いちど町を押したら、もう出さない
  const w = $("#sasoi"), q = !st.oshita && !o && !st.dan && st.mode === "taira" && e < 0.05 && val("sunk") >= 7 && st.list.find((p) => p.t.code === MIHON[st.kind]);
  if (o) st.oshita = true; w.hidden = !q; if (q) { const [x, y] = M.at(v, q.x, q.y, 0); w.style.transform = `translate(${x}px,${y}px)`; }
  if (!o || !st.michi || st.mode !== "taira" || e > 0.05) return;
  const m = st.michi; E.sen(c, st.dpr, [M.at(v, o.x, o.y, 0), ...m.tama], t);
  box.querySelector(".na").style.transform = `translate(${m.na[0]}px,${m.na[1]}px)`;
  box.querySelectorAll(":scope > .tama").forEach((b, i) => { b.style.transform = `translate(${m.tama[i][0]}px,${m.tama[i][1]}px)`; });
  const s = box.querySelector(".saki"); s.classList.toggle("hidari", m.muki < 0 && m.yoko); s.style.transform = `translate(${m.fuda[0]}px,${m.fuda[1]}px)`;
}

// 和紙の1枚：その町の記録ぜんぶ
const norm = (u) => (u || "").replace(/^https?:\/\//, "").replace(/\/$/, "").toLowerCase();
const soto = (u, text = u.replace(/^https?:\/\//, "")) => (/^https?:\/\//.test(u) ? el("a", { href: u, rel: "noopener nofollow", target: "_blank", text }) : text);
async function kiroku(code) {
  const box = $("#kiroku");
  if (!code) { box.hidden = true; return; }
  const t = st.byCode[code], x = el("button", { type: "button", class: "tojiru", "aria-label": "閉じる" }, [e1("x")]);
  x.addEventListener("click", () => { box.hidden = true; const b = $("#ito .saki button"); if (b) b.focus(); });
  const kids = [x, el("h2", {}, [t.name, el("small", { text: t.pref })])];
  let m; try { m = await yomu(code); } catch { box.replaceChildren(...kids, el("p", { class: "wake", text: "この町の記録を読めませんでした。" })); box.hidden = false; return; }
  if (Object.keys(m.tasks).length > 1) {
    const five = el("div", { class: "itsutsu", role: "group", "aria-label": "用事" });
    for (const y of st.youji) if (m.tasks[y.id]) {
      const b = el("button", { type: "button", "aria-pressed": String(y.id === st.id), "aria-label": y.na, title: y.na }, [svg(y.e)]);
      b.addEventListener("click", () => { erabu(y.id, code, () => kiroku(code)); }); five.append(b);
    }
    kids.push(five);
  }
  const r = m.tasks[st.id], k = LV1[r.level];
  kids.push(el("p", { class: "hantei" }, [el("i", { style: `background:${E.IRO[k]}` }), `${youjiOf(st.id).na}：${dan(k)}`]));
  if (r.reason) kids.push(el("p", { class: "wake", text: r.reason }));
  const ol = el("ol", { class: "michi", "aria-label": "歩いた順" }), ans = norm(r.answer_url);
  r.trail.forEach((s, i) => {
    const li = el("li", {}, [s.startsWith("検索: ") ? `検索「${s.slice(4)}」` : soto(s)]);
    if (ans && norm(s) === ans) li.append(el("span", { class: "kotae", text: k === "t" ? "見つけたページ" : "答えのページ" }));
    if (i === r.trail.length - 1 && k !== "s") li.append(el("span", { class: "tomari", text: k === "h" ? "ここから先は人（電話・窓口・郵送）" : k === "t" ? "ここで止まった（肝心な所が無い・読めない）" : r.steps < 6 ? "ここで止まった（答えのページに届かなかった）" : "ここで6歩が尽きた" }));
    ol.append(li);
  });
  kids.push(ol);
  const dl = el("dl", { class: "kuwashiku" }), add = (a, b) => { if (b) dl.append(el("dt", { text: a }), el("dd", {}, [b])); };
  if (r.answer_url) add(k === "t" ? "見つけたページ" : "答えのページ", soto(r.answer_url));
  add("形", r.format && r.format !== "なし" ? r.format : ""); add("窓口", r.contact);
  add("申し込み", r.detail?.apply === "不明" ? (k === "s" ? "要るかは分からなかった" : "") : r.detail?.apply); add("料金", r.detail && r.detail.fee);
  add("印", (r.marks || []).map((q) => `${q}：${MARK[q] || ""}`).join("　"));
  add("測った日", `${r.measured}　${r.model}`); kids.push(dl);
  if (r.yomikae) { const y = r.yomikae; kids.push(el("p", { class: "naoshi", text: y.from !== r.level ? `前の判定は「${LV1[y.from] ? dan(LV1[y.from]) : y.from}」。${y.why}` : y.why })); }
  box.replaceChildren(...kids); box.hidden = false; box.scrollTop = 0; $("#chu").classList.remove("on");
}

// ---- 手：いつもの地図のように、回すと大きくなり、引くと動く。もぐっている時は、1段ずつ ----
const yubi = new Map(); let te = null, tama = 0, mae = 0, matsu = 0;
const machi = (x, y, m) => (st.mode === "minna" || !st.list.length ? null : M.near(mado(), st.list, x, y, m, st.mode === "moguru" ? Math.round(tw.q.b) : 0));
const zentai = () => { $("#b-zentai").hidden = st.yori.m <= 1; };
function yoru(by, x, y, dx = 0, dy = 0) { if (st.mode !== "taira") return; st.yori = M.yoseru(st.yori, by, x, y, dx, dy, st.W, st.H, st.kind); zentai(); if (st.pin) yokeru(); kamiAto(); wake(); }
cv.addEventListener("pointerdown", (ev) => {
  yubi.set(ev.pointerId, [ev.clientX, ev.clientY]); cv.setPointerCapture(ev.pointerId);
  te = { x: ev.clientX, y: ev.clientY, m: yubi.size > 1 ? 99 : 0, dan: ev.clientY, yubi: ev.pointerType !== "mouse" };
});
cv.addEventListener("pointermove", (ev) => {
  if (!te || !yubi.has(ev.pointerId)) { const o = machi(ev.clientX, ev.clientY, 16); if (o !== st.hover) { st.hover = o; cv.classList.toggle("sawaru", !!o); wake(); } return; }
  const a = [...yubi.values()].map((q) => [...q]); yubi.set(ev.pointerId, [ev.clientX, ev.clientY]); const b = [...yubi.values()];
  te.m = Math.max(te.m, Math.hypot(ev.clientX - te.x, ev.clientY - te.y));
  if (b.length === 2) { const d = (q) => Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]), n = (q, i) => (q[0][i] + q[1][i]) / 2; yoru(d(b) / Math.max(1, d(a)), n(a, 0), n(a, 1), n(b, 0) - n(a, 0), n(b, 1) - n(a, 1)); return; }
  if (te.m < 7) return;
  if (st.mode === "moguru") { if (Math.abs(ev.clientY - te.dan) > 58) { idan(ev.clientY < te.dan ? 1 : -1); te.dan = ev.clientY; } return; }
  yoru(1, 0, 0, b[0][0] - a[0][0], b[0][1] - a[0][1]);
});
const hanasu = (ev) => { yubi.delete(ev.pointerId); if (!yubi.size) te = null; };
cv.addEventListener("pointerup", (ev) => {
  const t = te; hanasu(ev); if (!t || t.m >= 7 || yubi.size) return;
  if (st.mode === "minna" || youjiOf(st.id).s === "0") return;
  sumasu(); const o = machi(ev.clientX, ev.clientY, t.yubi ? 26 : 18); tomeru(o ? o.t.code : null);
});
cv.addEventListener("pointercancel", hanasu);
cv.addEventListener("pointerleave", () => { if (st.hover) { st.hover = null; wake(); } });
cv.addEventListener("wheel", (ev) => {
  ev.preventDefault();
  if (st.mode === "taira") { yoru(Math.exp(-Math.max(-160, Math.min(160, ev.deltaY)) * (ev.ctrlKey ? 0.01 : 0.0022)), ev.clientX, ev.clientY); return; }
  const t = now(); if (t - mae > 400) tama = 0; mae = t; tama += ev.deltaY;
  if (Math.abs(tama) >= 60 && t > matsu) { idan(Math.sign(tama)); tama = 0; matsu = t + 420; }
}, { passive: false });
function modosu() { st.yori = { m: 1, x: 0, y: 0 }; zentai(); if (st.pin) yokeru(); kamiAto(); wake(); }
$("#b-zentai").addEventListener("click", modosu);
function yukkuri(by) {              // ＋と−：止めた町か、まん中を動かさずに
  if (st.mode !== "taira") return;
  const m = M.basho(st.W, st.H, st.kind), [x, y] = st.pin ? M.at(mado(), st.pin.x, st.pin.y, 0) : [(m.x0 + m.x1) / 2, (m.y0 + m.y1) / 2], N = still ? 1 : 12; let n = 0;
  const f = () => { yoru(by ** (1 / N), x, y); if (++n < N) requestAnimationFrame(f); }; f();
}
$("#b-tasu").addEventListener("click", () => yukkuri(1.8));
$("#b-hiku").addEventListener("click", () => yukkuri(1 / 1.8));
addEventListener("keydown", (ev) => {
  const kaku = /^(INPUT|TEXTAREA)$/.test(ev.target.tagName);
  if (ev.key === "Escape") {
    if ($("#chu").classList.contains("on")) { $("#chu").classList.remove("on"); $("#b-chu").focus(); } else if (!$("#kiroku").hidden) kiroku(null); else if ($("#sagasu").classList.contains("on")) sagasuHiraku(false); else if (st.pin) tomeru(null); else if (st.mode === "moguru") taira(); else if (st.dan) danErabu(st.dan); else if (st.yori.m > 1) modosu();
  } else if (!kaku && !ev.target.closest("#kiroku,#chu") && st.mode === "moguru" && (ev.key === "ArrowDown" || ev.key === "ArrowUp")) { ev.preventDefault(); idan(ev.key === "ArrowDown" ? 1 : -1); }
});
$("#b-zenbu").addEventListener("click", miwatasu);
$("#b-modoru").addEventListener("click", () => hairu(st.id));
$("#b-moguru").addEventListener("click", () => (st.mode === "moguru" ? taira() : moguru(st.dan || hajime())));
$("#b-chu").addEventListener("click", () => { const on = $("#chu").classList.toggle("on"); if (on) { $("#kiroku").hidden = true; $("#b-chu-x").focus({ preventScroll: true }); } });
$("#han").addEventListener("click", () => { if (!$("#chu").classList.contains("on")) $("#b-chu").click(); $("#iro-na").scrollIntoView({ block: "start" }); });
$("#b-chu-x").addEventListener("click", () => { $("#chu").classList.remove("on"); $("#b-chu").focus(); });

// ---- さがす ----
function sagasuHiraku(on) { const f = $("#sagasu"), q = $("#q"); f.classList.toggle("on", on); f.classList.remove("nai"); q.tabIndex = on ? 0 : -1; $("#koho").replaceChildren(); if (on) q.focus(); else { q.value = ""; q.blur(); } }
function sagasu() {
  const v = $("#q").value.trim(); if (!v) return false;
  const all = Object.values(st.byCode), hits = [all.filter((t) => `${t.name}（${t.pref}）` === v || `${t.pref}${t.name}` === v), all.filter((t) => t.name === v)].find((a) => a.length) || [];
  $("#sagasu").classList.toggle("nai", !hits.length); if (!hits.length) return true;
  if (hits.length > 1) { $("#koho").replaceChildren(...hits.map((t) => { const b = el("button", { type: "button" }, [t.name, el("small", { text: t.pref })]); b.addEventListener("click", () => iku(t)); return b; })); $("#koho button").focus(); return true; } // 同じ名前の町
  iku(hits[0]); return true;
}
function iku(hit) {
  sagasuHiraku(false); $("#chu").classList.remove("on");
  erabu(st.id && st.D[hit.code][st.id] ? st.id : "sodai", hit.code);
}
$("#sagasu").addEventListener("submit", (ev) => { ev.preventDefault(); if (!$("#sagasu").classList.contains("on")) sagasuHiraku(true); else if (!sagasu()) sagasuHiraku(false); });
$("#q").addEventListener("input", () => { $("#sagasu").classList.remove("nai"); $("#koho").replaceChildren(); if (/（.+）$/.test($("#q").value)) sagasu(); }); // 候補から選んだ時は、そのまま行く

// ---- 並べる ----
const HIROSA = { z: "全国", k: "高知だけ", 0: "" };
function naraberu() {
  const tana = $("#tana"), minna = $("#minna"), w = Math.round((Math.min(innerHeight * 0.155, innerWidth * (innerWidth < 760 ? 0.16 : 0.092)) * 8 / 9) * Math.max(1.5, Math.min(devicePixelRatio || 1, 2))), P = st.P.n;
  const kurai = E.chiisai(P, w, null), ato = $("#b-zenbu");
  for (const y of st.youji) {
    const na = y.na + (HIROSA[y.s] ? `　${HIROSA[y.s]}` : "");
    const b = el("button", { type: "button", "data-id": y.id, "data-s": y.s, title: na, "aria-label": na, "aria-pressed": "false" }, [svg(y.e), el("span", { text: y.mi }), el("small", {}, y.s === "k" ? ["高知", el("i", { text: "だけ" })] : [HIROSA[y.s]])]);
    b.addEventListener("click", () => erabu(y.id)); tana.insertBefore(b, ato);
    let m; if (y.s === "0") { m = document.createElement("canvas"); m.width = kurai.width; m.height = kurai.height; m.getContext("2d").drawImage(kurai, 0, 0); } else m = E.chiisai(P, w, (code) => st.D[code][y.id]);
    m.dataset.id = y.id; st.chiisai.push(m);
    const g = el("button", { type: "button", "data-id": y.id, "data-s": y.s, "aria-label": na, title: na }, [m, el("span", {}, [svg(y.e), y.mi])]);
    g.addEventListener("click", () => hairu(y.id)); minna.append(g);
  }
  $("#b-zenbu b").textContent = String(st.youji.filter((y) => y.s === "0").length);
  const mata = el("button", { type: "button", "data-s": "0", "aria-label": "歩いてほしい用事を知らせる", title: "歩いてほしい用事を知らせる" }, [el("span", { class: "mata" }, [svg("M12 3v18M3 12h18")]), el("span", { text: "ほかの用事" })]);
  mata.addEventListener("click", () => open(SHIRASE, "_blank", "noopener")); minna.append(mata);
}

async function main() {
  const [shapes, index, D, youji] = await Promise.all(["shapes", "index", "fukasa", "youji"].map((u) => fetch(`data/${u}.json`).then((r) => { if (!r.ok) throw new Error(`${u} ${r.status}`); return r.json(); })));
  st.D = D; st.youji = youji; for (const t of index) st.byCode[t.code] = t;
  st.P = { n: M.points(shapes.towns, "n"), k: M.points(shapes.towns, "k") };
  $("#machi-list").append(...index.map((t) => el("option", { value: `${t.name}（${t.pref}）` })));
  for (const [k, v] of Object.entries({ f: 1, e: 0, q: 1, sunk: 0, aruku: 0, dn: 0, pn: 0, sen: 0, lit: 1, alpha: 1 })) tw[k] = { a: v, b: v, t0: 0, ms: 0 };
  naraberu(); hakaru();
  const uke = () => M.readHash(location.hash, youji.map((y) => y.id), new Set(index.map((t) => t.code)));
  const h = uke() || { id: "sodai", code: null }, pin = h.code && D[h.code][h.id];
  kasaneru(false); shiku(h.id);
  if (pin) { put("sunk", 7); tomeru(h.code); } else if (youjiOf(h.id).s !== "0") arukaseru(3900, 1000);   // まず、暗い日本。1秒おいて、AIが歩き出す
  addEventListener("hashchange", () => { const g = uke(); if (g) erabu(g.id, g.code); });
  let rs; addEventListener("resize", () => { st.yori = { m: 1, x: 0, y: 0 }; zentai(); hakaru(); if (st.pin) yokeru(); wake(); clearTimeout(rs); rs = setTimeout(() => { if (kami(st.kind)) { akari(); wake(); } }, 250); });
  window.__ok = true;
}
main().catch((e) => { console.error(e); $("#mada").textContent = "地図を読めませんでした。少し待って、開き直してください。"; document.body.classList.add("dame"); });
