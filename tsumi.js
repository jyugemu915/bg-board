// 積みゲー集計（12/18 ユーザー「集計機能はいいかも」）：所持ゲームの未開封・未訳・未プレイの件数と、その推移のグラフ
// owned.js の後に読み込む（owned / FLAGS / OS / isIncoming / isStandalone / store / esc を共有）
// 記録：スマホ（localStorage bgb.tsumi.v1）に開いた日ごと、サーバー（data/tsumi.json。scripts/tsumi.mjs が config から毎回）にも日ごと。
// 同じ日はスマホの記録を優先（申し送り前の変更も入るので）。記録は 2026-12-18 から
const LS_TSUMI = "bgb.tsumi.v1", LS_TSUMIOPT = "bgb.tsumiopt.v1";
// 線の色：データ可視化の既定の3色（色覚の違いでも区別できるもの。線の端に名前を出す）
const TSUMI_KEYS = [["unopened", "未開封", "#257de0"], ["untranslated", "未訳", "#f47230"], ["unplayed", "未プレイ", "#00b894"]];
const TSUMI_RANGES = [["30", "30日"], ["90", "90日"], ["365", "1年"], ["all", "すべて"]];
let tsumiLog = store.get(LS_TSUMI, {}); // { "2026-12-18": { b: [未開封, 未訳, 未プレイ, どれか, 所持], a: [...] } }  b＝本体だけ、a＝拡張も
let tsumiSrv = {};
const TSO = Object.assign({ scope: "b", range: "90" }, store.get(LS_TSUMIOPT, {}));
fetch("data/tsumi.json?" + Date.now()).then((r) => r.json()).then((d) => { tsumiSrv = d.days || {}; if (TSO.open) drawTsumi(); }).catch(() => {});

// 日本時間の日付
const tsumiDay = (t = Date.now()) => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
// 本体＝parent がない・関連作品・独立拡張（scripts/tsumi.mjs と同じ決め方）
const tsumiIsBase = (g) => !g.parent || !!g.related || !!isStandalone(g);
// 届いていないもの（到着予定）は数えない
function tsumiCount(scope) {
  const list = owned.filter((g) => !isIncoming(g) && (scope === "a" || tsumiIsBase(g)));
  const has = (g, k) => (g.flags || []).includes(k);
  return [...TSUMI_KEYS.map(([k]) => list.filter((g) => has(g, k)).length), list.filter((g) => TSUMI_KEYS.some(([k]) => has(g, k))).length, list.length];
}
function tsumiRecord() {
  if (!owned.length) return;
  const d = tsumiDay(), rec = { b: tsumiCount("b"), a: tsumiCount("a") };
  if (JSON.stringify(tsumiLog[d]) === JSON.stringify(rec)) return;
  tsumiLog[d] = rec; store.set(LS_TSUMI, tsumiLog);
}
let tsumiT;
const tsumiSoon = () => { clearTimeout(tsumiT); tsumiT = setTimeout(tsumiRecord, 1500); };
// 状態を変えたら記録（saveOwned は owned.js。差し替えて後で記録を足す）
{ const save0 = saveOwned; saveOwned = function () { save0(); tsumiSoon(); }; }
setTimeout(tsumiRecord, 6000); // config・BGGの詳細の取り込みを待ってから
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") tsumiRecord(); });

// スマホとサーバーの記録をまとめる（日付の順）
function tsumiSeries() {
  const days = { ...tsumiSrv, ...tsumiLog };
  return Object.keys(days).sort().map((d) => ({ d, v: days[d]?.[TSO.scope] })).filter((x) => Array.isArray(x.v));
}

// ホームの「所持ゲーム」ボックスに1行（タップで集計を開く）
function tsumiLine() {
  const [u, t, p] = tsumiCount("b");
  const b = document.createElement("button");
  b.className = "tsumiline"; b.type = "button"; b.title = "積みゲー集計（件数と推移のグラフ）";
  b.innerHTML = `<span class="tl">📊 積みゲー</span>${TSUMI_KEYS.map(([k, l, c], i) => `<span class="tv"><i style="background:${c}"></i>${l} <b>${[u, t, p][i]}</b></span>`).join("")}<span class="tgo">›</span>`;
  b.onclick = openTsumi;
  return b;
}

function openTsumi() {
  tsumiRecord();
  TSO.open = true;
  let w = document.getElementById("oTsumi");
  if (!w) { w = document.createElement("div"); w.id = "oTsumi"; w.className = "sheetwrap tsumiwrap"; document.body.appendChild(w); }
  w.hidden = false;
  document.body.classList.add("noscroll");
  drawTsumi();
}
function closeTsumi() {
  TSO.open = false;
  const w = document.getElementById("oTsumi");
  if (w) { w.hidden = true; w.innerHTML = ""; }
  document.body.classList.toggle("noscroll", !!OS.find || !!OS.set || !!OS.sheet || !!OS.col);
}
const tsumiSave = () => { const { open, ...o } = TSO; store.set(LS_TSUMIOPT, o); };
const fmtDay = (d) => `${+d.slice(5, 7)}/${+d.slice(8, 10)}`;

function drawTsumi() {
  const w = document.getElementById("oTsumi");
  if (!w || w.hidden) return;
  const cur = tsumiCount(TSO.scope), series = tsumiSeries();
  const total = cur[4], pct = (n) => total ? Math.round((n / total) * 100) : 0;
  // 比べる日：30日前（なければ一番古い記録）
  const today = tsumiDay(), past = series.filter((x) => x.d < today), ref = past.find((x) => x.d >= tsumiDay(Date.now() - 30 * 864e5)) || past[0];
  const diff = (i) => { if (!ref) return ""; const n = cur[i] - ref.v[i]; return `<span class="tdiff">${fmtDay(ref.d)}から ${n > 0 ? "+" + n : n < 0 ? "−" + -n : "±0"}</span>`; };
  const seg = (id, list, v) => `<div class="seg" id="${id}">${list.map(([k, l]) => `<button data-v="${k}"${k === v ? ' class="on"' : ""}>${l}</button>`).join("")}</div>`;
  const ico = (k) => FLAGS.find((x) => x[0] === k)?.[2] || "";
  w.innerHTML = `<div class="sback" data-a="tsx"></div><div class="sheet findsheet tsumisheet" role="dialog" aria-label="積みゲー集計">
    <div class="fhead"><h2>積みゲー集計</h2><button class="sx" data-a="tsx" aria-label="閉じる">✕</button></div>
    <div class="ofilters"><div class="frow"><span class="flbl">数える</span>${seg("tsScope", [["b", "本体だけ"], ["a", "拡張も"]], TSO.scope)}</div></div>
    <div class="tstiles">
      ${TSUMI_KEYS.map(([k, l, c], i) => `<button type="button" class="tstile" data-flag="${k}" title="${l}のゲームを一覧で見る"><span class="tsl"><i style="background:${c}"></i>${ico(k)}${l}</span><b>${cur[i]}</b><span class="tsp">所持の ${pct(cur[i])}%</span>${diff(i)}</button>`).join("")}
      <div class="tstile any"><span class="tsl">どれか1つ以上</span><b>${cur[3]}</b><span class="tsp">${total} のうち（${pct(cur[3])}%）</span>${diff(3)}</div>
    </div>
    <p class="muted tsnote">到着予定（まだ届いていないもの）は数えません。数字をタップするとそのゲームの一覧を出します。</p>
    <div class="tshead"><h3>推移</h3>${seg("tsRange", TSUMI_RANGES, TSO.range)}</div>
    <div id="tsChart" class="tschart"></div>
    <details class="tstable"><summary>記録の表</summary><div id="tsTable"></div></details>
    <div class="ffoot"><span class="muted">記録は 12/18 から。開いた日と毎日の自動更新で残ります</span><button type="button" class="pill" data-a="tsx">閉じる</button></div>
  </div>`;
  w.querySelectorAll("[data-a=tsx]").forEach((b) => b.onclick = closeTsumi);
  w.querySelector("#tsScope").onclick = (e) => { const b = e.target.closest("button[data-v]"); if (b) { TSO.scope = b.dataset.v; tsumiSave(); drawTsumi(); } };
  w.querySelector("#tsRange").onclick = (e) => { const b = e.target.closest("button[data-v]"); if (b) { TSO.range = b.dataset.v; tsumiSave(); drawTsumi(); } };
  w.querySelectorAll(".tstile[data-flag]").forEach((b) => b.onclick = () => {
    Object.assign(OS, { q: "", flag: b.dataset.flag, players: 0, best: false, time: "", weight: "", cat: "", mech: "", rate: "", n: Infinity });
    closeTsumi();
    if (location.hash === "#owned") drawOwned(); else location.hash = "#owned";
    scrollTo(0, 0);
  });
  // 期間で絞る
  const from = TSO.range === "all" ? "" : tsumiDay(Date.now() - (+TSO.range - 1) * 864e5);
  const pts = series.filter((x) => x.d >= from);
  tsumiChart(w.querySelector("#tsChart"), pts);
  w.querySelector("#tsTable").innerHTML = `<table><thead><tr><th>日付</th>${TSUMI_KEYS.map(([, l]) => `<th>${l}</th>`).join("")}<th>どれか</th><th>所持</th></tr></thead><tbody>${[...series].reverse().map((x) => `<tr><td>${x.d.slice(0, 4)}/${fmtDay(x.d)}</td>${x.v.map((n) => `<td>${n}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}

// 折れ線（SVG）：3本、線の端に名前と数、なぞると日付ごとの数
function tsumiChart(box, pts) {
  if (!pts.length) { box.innerHTML = `<div class="empty">まだ記録がありません。</div>`; return; }
  const W = Math.max(280, box.clientWidth || 320), H = 210, L = 30, R = 92, T = 12, B = 26;
  const t0 = Date.parse(pts[0].d), t1 = Date.parse(pts[pts.length - 1].d), span = Math.max(t1 - t0, 864e5);
  const max = Math.max(4, ...pts.flatMap((p) => p.v.slice(0, 3)));
  const step = max <= 10 ? 2 : max <= 25 ? 5 : max <= 60 ? 10 : 20, top = Math.ceil(max / step) * step;
  const x = (d) => pts.length === 1 ? L + (W - L - R) / 2 : L + ((Date.parse(d) - t0) / span) * (W - L - R);
  const y = (n) => T + (1 - n / top) * (H - T - B);
  let s = "";
  for (let n = 0; n <= top; n += step) s += `<line class="tg" x1="${L}" x2="${W - R}" y1="${y(n)}" y2="${y(n)}"/><text class="ta" x="${L - 6}" y="${y(n) + 3.5}" text-anchor="end">${n}</text>`;
  // 日付の目盛り：最初・最後と、間に2つまで
  const ticks = pts.length === 1 ? [pts[0]] : [...new Set([0, Math.round((pts.length - 1) / 3), Math.round((2 * (pts.length - 1)) / 3), pts.length - 1])].map((i) => pts[i]);
  for (const p of ticks) s += `<text class="ta" x="${x(p.d)}" y="${H - 8}" text-anchor="middle">${fmtDay(p.d)}</text>`;
  const dots = pts.length <= 20;
  TSUMI_KEYS.forEach(([, , c], i) => {
    if (pts.length > 1) s += `<polyline fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${pts.map((p) => `${x(p.d).toFixed(1)},${y(p.v[i]).toFixed(1)}`).join(" ")}"/>`;
    if (dots) s += pts.map((p) => `<circle cx="${x(p.d)}" cy="${y(p.v[i])}" r="4" fill="${c}" stroke="#fbfaf6" stroke-width="2"/>`).join("");
  });
  // 線の端の名前：重ならないよう12px以上離す
  const last = pts[pts.length - 1], labs = TSUMI_KEYS.map(([, l], i) => ({ l, n: last.v[i], y: y(last.v[i]) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < labs.length; i++) labs[i].y = Math.max(labs[i].y, labs[i - 1].y + 13);
  const over = labs[labs.length - 1].y - (H - B); if (over > 0) labs.forEach((o) => o.y -= over);
  for (const o of labs) s += `<text class="tl2" x="${x(last.d) + 8}" y="${o.y + 4}">${o.l} ${o.n}</text>`;
  s += `<line class="tx" x1="0" x2="0" y1="${T}" y2="${H - B}" visibility="hidden"/><rect class="thit" x="${L - 10}" y="0" width="${W - L - R + 20}" height="${H}" fill="transparent"/>`;
  box.innerHTML = `<div class="tslegend">${TSUMI_KEYS.map(([, l, c]) => `<span><i style="background:${c}"></i>${l}</span>`).join("")}</div>
    <div class="tsplot"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="未開封・未訳・未プレイの件数の推移">${s}</svg><div class="tstip" hidden></div></div>
    ${pts.length === 1 ? `<p class="muted tsnote">記録が2日分以上たまると線になります。</p>` : ""}`;
  const svg = box.querySelector("svg"), cross = svg.querySelector(".tx"), tip = box.querySelector(".tstip");
  const move = (e) => {
    const r = svg.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * W;
    let best = pts[0];
    for (const p of pts) if (Math.abs(x(p.d) - px) < Math.abs(x(best.d) - px)) best = p;
    const cx = x(best.d);
    cross.setAttribute("x1", cx); cross.setAttribute("x2", cx); cross.setAttribute("visibility", "visible");
    tip.innerHTML = `<b>${best.d.slice(0, 4)}/${fmtDay(best.d)}</b>${TSUMI_KEYS.map(([, l, c], i) => `<div><i style="background:${c}"></i>${l}<span>${best.v[i]}</span></div>`).join("")}<div class="any">どれか<span>${best.v[3]}</span></div>`;
    tip.hidden = false;
    const left = (cx / W) * r.width;
    tip.style.left = `${Math.min(Math.max(left - tip.offsetWidth / 2, 0), r.width - tip.offsetWidth)}px`;
  };
  const hit = svg.querySelector(".thit");
  hit.addEventListener("pointermove", move); hit.addEventListener("pointerdown", move);
  hit.addEventListener("pointerleave", () => { cross.setAttribute("visibility", "hidden"); tip.hidden = true; });
}
window.addEventListener("hashchange", () => { if (TSO.open) closeTsumi(); });
if (document.getElementById("oTsumiBtn")) render(); // 先に描いた所持ゲームのページに入口の数を出す
