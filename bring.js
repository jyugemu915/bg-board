// ===== 次回持って行く（2027-01-02） =====
// ひよこの杜に持って行くゲームを前もって決めて、ルールを確認したら印を付ける一覧。入口は所持ゲーム・プレイしたいの上の1行、ホームの所持ゲームボックス、詳細シートの「🎒 次回持って行く」
// 友人と遊ぶときの持参リストも兼ねる（1/2 ユーザー）：行き先（BR_TO）ごとに別の一覧を持ち、上のボタンで切り替える
// 選び方（1/2 ユーザー「直接所持リストやプレイしたいゲームから選んでいく方が直感的」）：所持ゲーム・プレイしたいの一覧を「選ぶ」状態（OS.pick）にし、タップで入れる・外す。拡張・関連作品も1つずつ選べる。絞り込み・並べ替えはいつもの操作のまま
// この端末だけに保存（localStorage bgb.bring.v1）：{ to（いまの行き先）, lists: { <行き先>: { date, items: [okey], last: { date, names } } }, rules: { okey: true（ルール確認済み。行き先で共通） } }。申し送りには入れない
// 状態「ひよこの杜」（hiyoko）のゲームは店に置いてある：行き先がひよこの杜なら入れられない・一覧にも出さない（1/2 ユーザー「置いているものはあるのに持って行くのは変」）。友人なら「引き取りが必要」として別に出す
const LS_BRING = "bgb.bring.v1";
const BR_TO = [["hiyoko", "ひよこの杜"], ["friend", "友人と遊ぶ"]];
const BRING = Object.assign({ to: "hiyoko", lists: {}, rules: {} }, store.get(LS_BRING, {}));
for (const [k] of BR_TO) BRING.lists[k] = Object.assign({ date: "", items: [], last: null }, BRING.lists[k]);
const brCur = () => BRING.lists[BRING.to];
const brToJa = () => BR_TO.find(([k]) => k === BRING.to)[1];
const hasFlag = (g, k) => (g.flags || []).includes(k);
// 行き先がひよこの杜で、もう店に置いてあるもの
const brThere = (g, to = BRING.to) => to === "hiyoko" && hasFlag(g, "hiyoko");
const inBring = (g) => !brThere(g) && brCur().items.includes(okey(g));
// 一覧の中身（所持から消えたゲームは出さない）
const bringRows = (to = BRING.to) => BRING.lists[to].items.map((k) => owned.find((g) => okey(g) === k)).filter((g) => g && !brThere(g, to));
const saveBring = () => { store.set(LS_BRING, BRING); render(); drawBring(); };
// どの一覧にもなくなったゲームは、ルール確認の印も消す（次に入れたときは確認し直し）
function bringPrune() { for (const k of Object.keys(BRING.rules)) if (!BR_TO.some(([t]) => BRING.lists[t].items.includes(k))) delete BRING.rules[k]; }
function bringSet(g) {
  const c = brCur(), k = okey(g);
  c.items = c.items.includes(k) ? c.items.filter((x) => x !== k) : [...c.items, k];
  bringPrune(); store.set(LS_BRING, BRING);
}
function bringToggle(g) { bringSet(g); saveBring(); }
const bringDay = (d) => { const t = new Date(d + "T00:00:00"); return isNaN(t) ? "" : `${t.getMonth() + 1}/${t.getDate()}（${"日月火水木金土"[t.getDay()]}）`; };
function bringSummary() {
  const parts = BR_TO.map(([t, l]) => [t, l, bringRows(t)]).filter(([, , rows]) => rows.length)
    .map(([t, l, rows]) => `${l}${BRING.lists[t].date ? ` ${bringDay(BRING.lists[t].date)}` : ""} <b>${rows.length}</b>件（ルール <b>${rows.filter((g) => BRING.rules[okey(g)]).length}/${rows.length}</b>）`);
  return `<span class="brsum">🎒 次回持って行く ${parts.join("・") || "まだ決めていません"}</span><span class="tgo">›</span>`;
}
// ホームの「所持ゲーム」ボックスの1行
function bringLine() {
  const b = document.createElement("button");
  b.type = "button"; b.className = "tsumiline bringline"; b.innerHTML = bringSummary();
  b.onclick = openBring;
  return b;
}

let bringWait = false;
function openBring() {
  // 詳細シートは所持ゲームのページで開くので、ホームからは先にページを移る
  if (page() !== "owned" && page() !== "play") { bringWait = true; location.hash = "#owned"; return; }
  OS.bring = true;
  endPick();
  let w = document.getElementById("oBring");
  if (!w) { w = document.createElement("div"); w.id = "oBring"; w.className = "sheetwrap salewrap"; document.body.appendChild(w); }
  w.innerHTML = `<div class="sback" data-a="brx"></div><div class="sheet findsheet salesheet" role="dialog" aria-label="次回持って行く">
    <div class="fhead"><h2>🎒 次回持って行く <small id="brN" class="muted"></small></h2><button class="sx" data-a="brx" aria-label="閉じる">✕</button></div>
    <div class="frow salesort"><div class="seg" id="brTo">${BR_TO.map(([k, l]) => `<button type="button" data-v="${k}">${l}</button>`).join("")}</div></div>
    <label class="brdate">行く日 <input type="date" id="brDate"></label>
    <div class="brgo"><button type="button" class="chip" data-pick="owned">＋ 所持ゲームから選ぶ</button><button type="button" class="chip" data-pick="play">＋ プレイしたいから選ぶ</button></div>
    <div id="brList"></div>
    <p class="muted salenote">この一覧はこの端末だけに保存されます。</p>
    <div class="ffoot"><button type="button" class="chip ghost" id="brCopy">テキストでコピー</button><button type="button" class="chip ghost" id="brClear">空にする</button><button type="button" class="pill" data-a="brx">閉じる</button></div>
  </div>`;
  const $ = (id) => w.querySelector("#" + id);
  w.querySelectorAll("[data-a=brx]").forEach((b) => b.onclick = closeBring);
  $("brTo").onclick = (e) => { const b = e.target.closest("button[data-v]"); if (b) { BRING.to = b.dataset.v; saveBring(); } };
  $("brDate").onchange = (e) => { brCur().date = e.target.value; saveBring(); };
  w.querySelectorAll("[data-pick]").forEach((b) => b.onclick = () => startPick(b.dataset.pick));
  // 一覧のボタン。行（名前・箱絵）のタップは詳細シート
  w.querySelector(".sheet").addEventListener("click", (e) => {
    const b = e.target.closest("[data-br]");
    if (!b) return;
    const g = owned.find((x) => okey(x) === b.dataset.k);
    if (!g) return;
    if (b.dataset.br === "open") openSheet(g);
    else if (b.dataset.br === "rule") { const k = okey(g); if (BRING.rules[k]) delete BRING.rules[k]; else BRING.rules[k] = true; saveBring(); }
    else bringToggle(g);
  });
  $("brCopy").onclick = async (e) => {
    const btn = e.currentTarget;
    try { await navigator.clipboard.writeText(bringText()); flash(btn, "コピーしました"); } catch { flash(btn, "コピーできませんでした"); }
  };
  $("brClear").onclick = () => {
    const rows = bringRows();
    if (!rows.length || !confirm(`「${brToJa()}」の一覧を空にしますか？（内容は「前回」として残ります）`)) return;
    const c = brCur();
    c.last = { date: c.date, names: rows.map((g) => g.name) };
    c.items = []; c.date = ""; bringPrune();
    saveBring();
  };
  w.hidden = false;
  document.body.classList.add("noscroll");
  drawBring();
}
function closeBring() {
  OS.bring = false;
  const w = document.getElementById("oBring");
  if (w) { w.hidden = true; w.innerHTML = ""; }
  document.body.classList.toggle("noscroll", !!OS.find || !!OS.set || !!OS.sheet || !!OS.col || !!OS.sale);
}

// 選ぶ状態：一覧のタップ（owned.js の openSheet）がここに来る。描き直すと重いので、印と下のバーだけ直す
function startPick(pg) {
  closeBring();
  OS.pick = true; OS.pickMsg = "";
  if (pg && page() !== pg) location.hash = "#" + pg; else drawPick();
}
function endPick() { if (OS.pick) { OS.pick = false; drawPick(); } }
function pickTap(g) {
  const name = ownedTitle(g).main;
  if (playList.includes(g)) OS.pickMsg = `「${name}」は持っていないゲームです`;
  else if (isIncoming(g) && !inBring(g)) OS.pickMsg = `「${name}」はまだ届いていません`;
  else if (brThere(g)) OS.pickMsg = `「${name}」はひよこの杜に置いてあります`;
  else {
    bringSet(g);
    OS.pickMsg = !inBring(g) ? `「${name}」を外しました` : `「${name}」を入れました${hasFlag(g, "hiyoko") ? "（ひよこの杜から引き取りが必要）" : ""}`;
  }
  drawPick();
}
function drawPick() {
  document.body.classList.toggle("picking", !!OS.pick);
  document.querySelectorAll("#oList .brpick").forEach((e) => e.classList.remove("brpick"));
  document.querySelectorAll("#oList .brthere").forEach((e) => e.classList.remove("brthere"));
  let bar = document.getElementById("oPickBar");
  if (!OS.pick) { if (bar) bar.hidden = true; return; }
  const sel = new Set(bringRows().map(okey));
  document.querySelectorAll("#oList .tile, #oList .gpart, #oList .abox, #oList .row").forEach((e) => { if (e._bg && !playList.includes(e._bg) && sel.has(okey(e._bg))) e.classList.add("brpick"); else if (e._bg && brThere(e._bg)) e.classList.add("brthere"); });
  const top = document.getElementById("oBringBtn");
  if (top) top.innerHTML = bringSummary();
  if (!bar) {
    bar = document.createElement("div"); bar.id = "oPickBar"; document.body.appendChild(bar);
    bar.onclick = (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.v) { BRING.to = b.dataset.v; OS.pickMsg = ""; store.set(LS_BRING, BRING); drawPick(); }
      else if (b.dataset.a === "list") openBring();
      else endPick();
    };
  }
  bar.hidden = false;
  bar.innerHTML = `<div class="pmsg" role="status">${esc(OS.pickMsg || "持って行くゲームをタップ（もう一度で外す）")}</div>
    <div class="prow"><div class="seg">${BR_TO.map(([k, l]) => `<button type="button" data-v="${k}"${k === BRING.to ? ' class="on"' : ""}>${l} ${bringRows(k).length}</button>`).join("")}</div><button type="button" class="chip" data-a="list">リスト</button><button type="button" class="pill" data-a="done">完了</button></div>`;
}

const bringMeta = (g) => [shortPlayers(g), shortTime(g), oinfo(g)?.weight ? `重さ${oinfo(g).weight.toFixed(1)}` : ""].filter(Boolean).join("・");
const bringTags = (g) => FLAGS.filter(([k]) => ["unopened", "untranslated", "unplayed", "hiyoko"].includes(k) && hasFlag(g, k)).map(([, l]) => `<span class="tag">${l}</span>`).join("");
// ルールを確かめる先：PGDB の和訳ルール（3つまで）と、YouTube のルール動画の検索
function bringRules(g) {
  const ja = pgJa(pgOf(g)), name = g.name.replace(/【[^】]*】|（[^）]*）/g, "").trim();
  const links = [...ja.files, ...ja.links].slice(0, 3).map((l) => `<a href="${esc(l.u)}" target="_blank" rel="noopener nofollow">📄 ${esc(l.t)}</a>`);
  return [...links, `<a href="https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} ボードゲーム ルール`)}" target="_blank" rel="noopener">▶ 動画を探す</a>`].join("");
}
function bringRow(g) {
  const ok = !!BRING.rules[okey(g)];
  const t = ownedTitle(g), img = ownedImg(g), k = esc(okey(g));
  return `<div class="salerow pastrow brrow"><button type="button" class="bropen" data-br="open" data-k="${k}"><span class="sthumb">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : "🎲"}</span>
    <span class="sbody"><span class="sname">${esc(t.main)}${t.sub ? `<span class="ssub">${esc(t.sub)}</span>` : ""}</span><span class="sdet">${esc(bringMeta(g))}</span><span class="brtags">${bringTags(g)}</span></span></button>
    <span class="pastact"><button type="button" class="brrule${ok ? " on" : ""}" data-br="rule" data-k="${k}" aria-pressed="${ok}">${ok ? "✓ ルールOK" : "ルール未確認"}</button><button type="button" data-br="toggle" data-k="${k}">外す</button></span>
    ${!ok ? `<div class="brlinks">${bringRules(g)}</div>` : ""}</div>`;
}
function drawBring() {
  const w = document.getElementById("oBring");
  if (!w || !OS.bring) return;
  const $ = (id) => w.querySelector("#" + id);
  const rows = bringRows(), carry = rows.filter((g) => !hasFlag(g, "hiyoko")), there = rows.filter((g) => hasFlag(g, "hiyoko"));
  const lastRec = brCur().last;
  w.querySelectorAll("#brTo button").forEach((b) => b.classList.toggle("on", b.dataset.v === BRING.to));
  if ($("brDate").value !== brCur().date) $("brDate").value = brCur().date;
  $("brN").textContent = rows.length ? `${carry.length}件${there.length ? `＋引き取り${there.length}件` : ""}` : "";
  const last = lastRec?.names?.length ? `<p class="muted salenote">前回${lastRec.date ? ` ${bringDay(lastRec.date)}` : ""}：${esc(lastRec.names.join("、"))}</p>` : "";
  $("brList").innerHTML = (rows.length ? `${carry.length ? `<div class="salelist">${carry.map((g) => bringRow(g)).join("")}</div>` : ""}${there.length ? `<div class="pasthd">ひよこの杜に預けてある<small>手元にないので、先に引き取りが必要</small></div>${there.map((g) => bringRow(g)).join("")}` : ""}` : `<div class="empty">まだ決めていません。上の「＋ 所持ゲームから選ぶ」で、一覧からタップして選べます。</div>`) + last;
}
function bringText() {
  const rows = bringRows(), line = (g) => `・${g.name}${bringMeta(g) ? `（${bringMeta(g)}）` : ""}`;
  const carry = rows.filter((g) => !hasFlag(g, "hiyoko")), there = rows.filter((g) => hasFlag(g, "hiyoko"));
  return [`次回持って行くゲーム（${[brToJa(), brCur().date && bringDay(brCur().date)].filter(Boolean).join("・")}）`, ...carry.map(line), ...(there.length ? ["ひよこの杜に預けてあるもの（引き取りが必要）", ...there.map(line)] : [])].join("\n");
}

window.addEventListener("hashchange", () => {
  if (bringWait) { bringWait = false; openBring(); }
  else if (page() !== "owned" && page() !== "play") { if (OS.bring) closeBring(); endPick(); }
});
if (document.getElementById("oBringBtn")) render(); // 先に描いたページに入口を出す
