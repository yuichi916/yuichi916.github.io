"use strict";
// AIの伊能図：全国の小図（粗大ごみ）と高知の大図（5つの用事）。データは data/ の静かなファイルだけ。
const SVGNS = "http://www.w3.org/2000/svg";
const TASKS = [["sodai", "粗大ごみ"], ["hinan", "避難所"], ["juminhyo", "住民票の写し"], ["iryohi", "子どもの医療費"], ["bunbetsu", "ごみの分別"]];
const TASK_JA = Object.fromEntries(TASKS);
const TASK_SHORT = { sodai: "粗大", hinan: "避難", juminhyo: "住民票", iryohi: "医療", bunbetsu: "分別" };
const LV = {
  sumu: ["済む", "AIの答えだけで、用事を終えられる"],
  hito: ["人が最後の一歩", "電話・窓口・郵送が要ると分かった"],
  tochu: ["途中まで", "ページはあるが、肝心な所が無い・読めない"],
  todokazu: ["たどり着けない", "6歩で、答えのページに届かなかった"],
  mochi: ["済むのうち、見つかったのは持ちこみだけ", "粗大ごみ"],
  misoku: ["未測", "まだ測っていない"],
};
const TOMARI = { hito: "ここから先は人（電話・窓口・郵送）", tochu: "ここで止まった（肝心な所が無い・読めない）", todokazu: "ここで6歩が尽きた" };
const MARK = { "紙": "PDF か画像にしか無い", "壁": "ボットよけで止まった", "迷": "公式サイトが見つけにくい・引っ越した", "持ちこみ": "見つかったのは持ちこみだけ" };

const st = { view: "n", task: "sodai", code: null, shapes: null, index: null, byCode: {}, machi: {} };
const $ = (s) => document.querySelector(s);
const el = (tag, attrs = {}, kids = []) => {
  const e = tag.startsWith("svg:") ? document.createElementNS(SVGNS, tag.slice(4)) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "text") e.textContent = v; else e.setAttribute(k, v);
  }
  for (const k of kids) e.append(k);
  return e;
};

function levelKey(code, task) {
  const t = st.byCode[code];
  const lv = t && t.levels[task];
  if (!lv) return "misoku";
  if (task === "sodai" && lv === "sumu" && t.marks && (t.marks.sodai || []).includes("持ちこみ")) return "mochi";
  return lv;
}

function defs(svg) {
  const d = el("svg:defs");
  const h = el("svg:pattern", { id: "hatch", width: "6", height: "6", patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" });
  h.append(el("svg:rect", { width: "6", height: "6", fill: "#f3ede0" }), el("svg:line", { x1: "0", y1: "0", x2: "0", y2: "6", stroke: "#2a2521", "stroke-width": "1" }));
  const p = el("svg:pattern", { id: "dots", width: "6", height: "6", patternUnits: "userSpaceOnUse" });
  p.append(el("svg:rect", { width: "6", height: "6", fill: "#5f879e" }), el("svg:circle", { cx: "3", cy: "3", r: "1", fill: "#2a2521" }));
  d.append(h, p);
  svg.append(d);
}

function rose(g, cx, cy, r) {
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    g.append(el("svg:line", { class: "rose", x1: cx, y1: cy, x2: cx + r * Math.cos(a), y2: cy + r * Math.sin(a) }));
  }
}

function drawMap() {
  const svg = $("#map");
  svg.replaceChildren();
  defs(svg);
  const v = st.shapes.view;
  const key = st.view === "n" ? "n" : "k";
  svg.setAttribute("viewBox", v[key].join(" "));
  const g = el("svg:g");
  svg.append(g);
  if (st.view === "n") {
    rose(g, 870, 1410, 1400);
    const towns = st.shapes.towns.filter((t) => t.n);
    for (const t of towns) g.append(el("svg:path", { d: t.n, class: `machi lv-${levelKey(t.code, "sodai")}`, "data-code": t.code }));
    const [ox, oy, ow, oh] = v.o;
    g.append(el("svg:rect", { class: "waku", x: ox, y: oy, width: ow, height: oh }), el("svg:text", { class: "waku-na", x: ox + 4, y: oy + 15, text: "小笠原" }));
    const [, , sw, sh] = v.s;
    const s = el("svg:svg", { x: "8", y: "8", width: String(sw * 0.62), height: String(sh * 0.62), viewBox: v.s.join(" ") });
    s.append(el("svg:rect", { class: "waku", x: "1", y: "1", width: String(sw - 2), height: String(sh - 2) }), el("svg:text", { class: "waku-na", x: "12", y: "34", style: "font-size:22px", text: "南西諸島" }));
    for (const t of st.shapes.towns.filter((t) => t.s)) s.append(el("svg:path", { d: t.s, class: `machi lv-${levelKey(t.code, "sodai")}`, "data-code": t.code }));
    g.append(s);
  } else {
    rose(g, 935, 1070, 1600);
    const towns = st.shapes.towns.filter((t) => t.k);
    for (const t of towns) g.append(el("svg:path", { d: t.k, class: `machi lv-${levelKey(t.code, st.task)}`, "data-code": t.code }));
    for (const t of towns) g.append(el("svg:text", { class: "na", x: t.kpt[0], y: t.kpt[1], text: t.name }));
  }
  if (st.code) mark(st.code);
  drawLegend();
}

function mark(code) {
  document.querySelectorAll("#map path.erabi").forEach((p) => p.classList.remove("erabi"));
  document.querySelectorAll(`#map path[data-code="${code}"]`).forEach((p) => p.classList.add("erabi"));
}

function swatch(k) {
  const s = el("svg:svg", { class: "iro", viewBox: "0 0 20 16", width: "20", height: "16", "aria-hidden": "true" });
  s.append(el("svg:rect", { width: "20", height: "16", class: `lv-${k}` }));
  return s;
}

function drawLegend() {
  const task = st.view === "n" ? "sodai" : st.task;
  const codes = st.view === "n" ? st.index.map((t) => t.code) : st.shapes.towns.filter((t) => t.k).map((t) => t.code);
  const cnt = {};
  for (const c of codes) { const k = levelKey(c, task); cnt[k] = (cnt[k] || 0) + 1; }
  if (cnt.mochi) cnt.sumuAll = (cnt.sumu || 0) + cnt.mochi;
  const ol = $("#hanrei");
  ol.replaceChildren();
  for (const k of ["sumu", "hito", "tochu", "todokazu", "mochi", "misoku"]) {
    if (k === "mochi" && !cnt.mochi) continue;
    if (k === "misoku" && !cnt.misoku) continue;
    const n = k === "sumu" ? (cnt.sumuAll || cnt.sumu || 0) : (cnt[k] || 0);
    ol.append(el("li", {}, [swatch(k), el("span", {}, [LV[k][0], el("small", { text: LV[k][1] })]), el("span", { class: "kazu", text: n.toLocaleString("ja-JP") })]));
  }
}

function drawTasks() {
  const box = $("#yoji");
  box.hidden = st.view !== "k";
  box.replaceChildren();
  for (const [k, name] of TASKS) {
    const b = el("button", { type: "button", "aria-pressed": String(k === st.task), text: name });
    b.addEventListener("click", () => { st.task = k; drawTasks(); drawMap(); if (st.code) showTown(st.code); });
    box.append(b);
  }
}

const norm = (u) => (u || "").replace(/^https?:\/\//, "").replace(/\/$/, "").toLowerCase();

async function showTown(code) {
  st.code = code;
  mark(code);
  const box = $("#ashiato");
  const t = st.byCode[code];
  if (!t) return;
  let m = st.machi[code];
  if (!m) {
    try {
      m = st.machi[code] = await (await fetch(`data/machi/${code}.json`)).json();
    } catch (e) {
      box.replaceChildren(el("h2", { text: t.name }), el("p", { class: "hajime", text: "この町の記録を読めませんでした。" }));
      return;
    }
  }
  if (st.code !== code) return;
  const task = m.tasks[st.task] ? st.task : "sodai";
  const r = m.tasks[task];
  const kids = [el("h2", {}, [t.name, el("small", { text: t.pref })])];
  if (Object.keys(m.tasks).length > 1) {
    const five = el("div", { class: "itsutsu", role: "group", "aria-label": "5つの用事" });
    for (const [k, name] of TASKS) {
      if (!m.tasks[k]) continue;
      const b = el("button", { type: "button", "aria-pressed": String(k === task), title: name }, [swatch(levelKey(code, k)), TASK_SHORT[k]]);
      b.addEventListener("click", () => { st.task = k; if (st.view === "k") { drawTasks(); drawMap(); } showTown(code); });
      five.append(b);
    }
    kids.push(five);
  }
  if (!r) {
    kids.push(el("p", { class: "hajime", text: `${TASK_JA[task]}は、まだ測っていません。` }));
    box.replaceChildren(...kids);
    return;
  }
  const lk = levelKey(code, task);
  kids.push(el("p", { class: "hantei" }, [swatch(lk), `${TASK_JA[task]}：${LV[r.level][0]}`]));
  if (r.reason) kids.push(el("p", { class: "wake", text: r.reason }));
  const ol = el("ol", { class: "michi", "aria-label": "読んだ順" });
  const ans = norm(r.answer_url);
  r.trail.forEach((s, i) => {
    const li = el("li");
    if (s.startsWith("検索: ")) li.append(`検索「${s.slice(4)}」`);
    else {
      li.append(el("a", { href: s, rel: "noopener nofollow", target: "_blank", text: s.replace(/^https?:\/\//, "") }));
      if (ans && norm(s) === ans) li.append(el("span", { class: "kotae", text: "答えのページ" }));
    }
    if (i === r.trail.length - 1 && TOMARI[r.level]) {
      const t = r.level === "todokazu" && r.steps < 6 ? "ここで止まった（答えのページに届かなかった）" : TOMARI[r.level];
      li.append(el("span", { class: "tomari", text: t }));
    }
    ol.append(li);
  });
  kids.push(ol);
  const dl = el("dl", { class: "kuwashiku" });
  const add = (k, v) => { if (v) dl.append(el("dt", { text: k }), el("dd", {}, [v])); };
  if (r.answer_url) add("答えのページ", el("a", { href: r.answer_url, rel: "noopener nofollow", target: "_blank", text: r.answer_url.replace(/^https?:\/\//, "") }));
  add("形", r.format && r.format !== "なし" ? r.format : "");
  add("窓口", r.contact);
  add("申し込み", r.detail && r.detail.apply && r.detail.apply !== "不明" ? r.detail.apply : "");
  add("料金", r.detail && r.detail.fee);
  add("印", (r.marks || []).map((x) => `${x}：${MARK[x] || ""}`).join("　"));
  add("歩いた数", `${r.steps}歩（6歩まで）`);
  add("測った日", `${r.measured}　${r.model}`);
  kids.push(dl);
  if (r.yomikae) {
    const y = r.yomikae;
    kids.push(el("p", { class: "naoshi", text: y.from !== r.level ? `前の判定は「${LV[y.from] ? LV[y.from][0] : y.from}」。${y.why}` : y.why }));
  }
  box.replaceChildren(...kids);
}

function tipOn(ev) {
  const p = ev.target.closest && ev.target.closest("path.machi");
  const tip = $("#tip");
  if (!p) { tip.hidden = true; return; }
  const c = p.dataset.code;
  const t = st.byCode[c];
  const task = st.view === "n" ? "sodai" : st.task;
  const k = levelKey(c, task);
  tip.textContent = `${t ? t.name : c}　${LV[k][0]}`;
  tip.hidden = false;
  tip.style.left = `${ev.clientX + 14}px`;
  tip.style.top = `${ev.clientY + 12}px`;
}

function setView(v) {
  st.view = v;
  document.querySelectorAll(".kirikae button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === v)));
  if (v === "k" && st.code && !st.code.startsWith("39")) st.code = null;
  drawTasks();
  drawMap();
  if (st.code) showTown(st.code);
}

async function main() {
  const [shapes, index, meta] = await Promise.all(["data/shapes.json", "data/index.json", "data/meta.json"].map((u) => fetch(u).then((r) => r.json())));
  st.shapes = shapes;
  st.index = index;
  for (const t of index) st.byCode[t.code] = t;
  $("#note").textContent = meta.note;
  const dl = $("#machi-list");
  for (const t of index) dl.append(el("option", { value: `${t.name}（${t.pref}）` }));
  $("#q").addEventListener("change", (e) => {
    const v = e.target.value.trim();
    const hit = index.find((t) => `${t.name}（${t.pref}）` === v) || index.find((t) => t.name === v);
    if (!hit) return;
    if (st.view === "k" && !hit.code.startsWith("39")) setView("n");
    showTown(hit.code);
  });
  document.querySelectorAll(".kirikae button").forEach((b) => b.addEventListener("click", () => setView(b.dataset.view)));
  const svg = $("#map");
  svg.addEventListener("click", (ev) => { const p = ev.target.closest("path.machi"); if (p) showTown(p.dataset.code); });
  svg.addEventListener("mousemove", tipOn);
  svg.addEventListener("mouseleave", () => { $("#tip").hidden = true; });
  drawTasks();
  drawMap();
}
main();
