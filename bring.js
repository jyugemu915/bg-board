// ===== 次回持って行く（2027-01-02） =====
// ひよこの杜に持って行くゲームを前もって決めて、ルールを確認したら印を付ける一覧。入口は所持ゲーム・プレイしたいの上の1行、ホームの所持ゲームボックス、詳細シートの「🎒 次回持って行く」
// 友人と遊ぶときの持参リストも兼ねる（1/2 ユーザー）：行き先（BR_TO）ごとに別の一覧を持ち、上のボタンで切り替える
// この端末だけに保存（localStorage bgb.bring.v1）：{ to（いまの行き先）, lists: { <行き先>: { date, items: [okey], last: { date, names } } }, rules: { okey: true（ルール確認済み。行き先で共通） } }。申し送りには入れない
// 状態「ひよこの杜」（hiyoko）のゲームは預けてあるので、持ち物の数に入れず別に出す。行き先がひよこの杜なら「持って行かなくてよい」、友人なら「手元にない」
const LS_BRING = "bgb.bring.v1";
const BR_TO = [["hiyoko", "ひよこの杜"], ["friend", "友人と遊ぶ"]];
const BRING = Object.assign({ to: "hiyoko", lists: {}, rules: {} }, store.get(LS_BRING, {}));
for (const [k] of BR_TO) BRING.lists[k] = Object.assign({ date: "", items: [], last: null }, BRING.lists[k]);
const brCur = () => BRING.lists[BRING.to];
const brToJa = () => BR_TO.find(([k]) => k === BRING.to)[1];
const BRP = { src: "play", players: 0, q: "", n: 20 };   // 候補の選び方（保存しない）
const BR_SRC = [["play", "プレイしたい"], ["unplayed", "未プレイ"], ["like", "★・評価8以上"], ["votes", "友人の投票"], ["all", "すべて"]];
const hasFlag = (g, k) => (g.flags || []).includes(k);
const inBring = (g) => brCur().items.includes(okey(g));
// 一覧の中身（所持から消えたゲームは出さない）
const bringRows = (to = BRING.to) => BRING.lists[to].items.map((k) => owned.find((g) => okey(g) === k)).filter(Boolean);
const saveBring = () => { store.set(LS_BRING, BRING); render(); drawBring(); };
// どの一覧にもなくなったゲームは、ルール確認の印も消す（次に入れたときは確認し直し）
function bringPrune() { for (const k of Object.keys(BRING.rules)) if (!BR_TO.some(([t]) => BRING.lists[t].items.includes(k))) delete BRING.rules[k]; }
function bringToggle(g) {
  const c = brCur(), k = okey(g);
  c.items = c.items.includes(k) ? c.items.filter((x) => x !== k) : [...c.items, k];
  bringPrune(); saveBring();
}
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
  Object.assign(BRP, { q: "", n: 20 });
  let w = document.getElementById("oBring");
  if (!w) { w = document.createElement("div"); w.id = "oBring"; w.className = "sheetwrap salewrap"; document.body.appendChild(w); }
  w.innerHTML = `<div class="sback" data-a="brx"></div><div class="sheet findsheet salesheet" role="dialog" aria-label="次回持って行く">
    <div class="fhead"><h2>🎒 次回持って行く <small id="brN" class="muted"></small></h2><button class="sx" data-a="brx" aria-label="閉じる">✕</button></div>
    <div class="frow salesort"><div class="seg" id="brTo">${BR_TO.map(([k, l]) => `<button type="button" data-v="${k}">${l}</button>`).join("")}</div></div>
    <label class="brdate">行く日 <input type="date" id="brDate"></label>
    <div id="brList"></div>
    <h3 class="vh">候補から選ぶ</h3>
    <div class="ofilters">
      <div class="frow"><div class="seg" id="brSrc">${BR_SRC.map(([k, l]) => `<button type="button" data-v="${k}">${l}</button>`).join("")}</div></div>
      <div class="frow"><span class="flbl">人数</span><div class="seg" id="brPl">${[0, 1, 2, 3, 4, 5, 6].map((n) => `<button type="button" data-v="${n}">${n ? (n === 6 ? "6+" : n) : "指定なし"}</button>`).join("")}</div></div>
    </div>
    <div class="osearch"><input id="brQ" type="search" placeholder="名前で探す" enterkeyhint="search" autocomplete="off"></div>
    <div id="brCand" class="salelist"></div>
    <p class="muted salenote">この一覧はこの端末だけに保存されます。</p>
    <div class="ffoot"><button type="button" class="chip ghost" id="brCopy">テキストでコピー</button><button type="button" class="chip ghost" id="brClear">空にする</button><button type="button" class="pill" data-a="brx">閉じる</button></div>
  </div>`;
  const $ = (id) => w.querySelector("#" + id);
  w.querySelectorAll("[data-a=brx]").forEach((b) => b.onclick = closeBring);
  $("brTo").onclick = (e) => { const b = e.target.closest("button[data-v]"); if (b) { BRING.to = b.dataset.v; saveBring(); } };
  $("brDate").onchange = (e) => { brCur().date = e.target.value; saveBring(); };
  $("brSrc").onclick = (e) => { const b = e.target.closest("button[data-v]"); if (b) { BRP.src = b.dataset.v; BRP.n = 20; drawBring(); } };
  $("brPl").onclick = (e) => { const b = e.target.closest("button[data-v]"); if (b) { BRP.players = +b.dataset.v; BRP.n = 20; drawBring(); } };
  $("brQ").oninput = (e) => { BRP.q = e.target.value; BRP.n = 20; drawBring(); };
  // 一覧と候補のボタン。行（名前・箱絵）のタップは詳細シート
  w.querySelector(".sheet").addEventListener("click", (e) => {
    const b = e.target.closest("[data-br]");
    if (!b) return;
    if (b.dataset.br === "more") { BRP.n += 40; drawBring(); return; }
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

// 候補：本体・関連作品・独立拡張。到着予定と、もう入れたものは除く
function bringCands() {
  const q = norm(BRP.q), n = BRP.players;
  const fits = (g) => { const i = oinfo(g); return !n || (!!i?.minp && (n === 6 ? i.maxp >= 6 : i.minp <= n && n <= i.maxp)); };
  const src = { play: (g) => hasFlag(g, "play"), unplayed: (g) => hasFlag(g, "unplayed"), like: (g) => g.fav || +g.rate >= 8, votes: (g) => voteTotal(g) > 0, all: () => true }[BRP.src];
  const by = BRP.src === "votes" ? (a, b) => voteTotal(b) - voteTotal(a) : (a, b) => bringBest(b) - bringBest(a) || (+b.rate || 0) - (+a.rate || 0) || ownedTitle(a).main.localeCompare(ownedTitle(b).main, "ja");
  const { rootOf } = ownedGroups();
  return owned.filter((g) => (!rootOf.has(g) || g.related || isStandalone(g)) && !isIncoming(g) && !inBring(g) && src(g) && fits(g) && (!q || hay(g).includes(q))).sort((a, b) => (BRING.to === "friend" ? hasFlag(a, "hiyoko") - hasFlag(b, "hiyoko") : 0) || by(a, b));   // 友人のときは預けてあるものを後ろに
}
// 選んだ人数がベストか
const bringBest = (g) => { if (!BRP.players) return false; const b = numSet(oinfo(g)?.best); return BRP.players === 6 ? [...b].some((x) => x >= 6) : b.has(BRP.players); };
const bringMeta = (g) => [shortPlayers(g), shortTime(g), oinfo(g)?.weight ? `重さ${oinfo(g).weight.toFixed(1)}` : ""].filter(Boolean).join("・");
const bringTags = (g) => FLAGS.filter(([k]) => ["unopened", "untranslated", "unplayed", "hiyoko"].includes(k) && hasFlag(g, k)).map(([, l]) => `<span class="tag">${l}</span>`).join("");
// ルールを確かめる先：PGDB の和訳ルール（3つまで）と、YouTube のルール動画の検索
function bringRules(g) {
  const ja = pgJa(pgOf(g)), name = g.name.replace(/【[^】]*】|（[^）]*）/g, "").trim();
  const links = [...ja.files, ...ja.links].slice(0, 3).map((l) => `<a href="${esc(l.u)}" target="_blank" rel="noopener nofollow">📄 ${esc(l.t)}</a>`);
  return [...links, `<a href="https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} ボードゲーム ルール`)}" target="_blank" rel="noopener">▶ 動画を探す</a>`].join("");
}
function bringRow(g, x) {
  const ok = !!BRING.rules[okey(g)];
  const t = ownedTitle(g), img = ownedImg(g), k = esc(okey(g)), votes = voteTotal(g);
  return `<div class="salerow pastrow brrow"><button type="button" class="bropen" data-br="open" data-k="${k}"><span class="sthumb">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : "🎲"}</span>
    <span class="sbody"><span class="sname">${esc(t.main)}${t.sub ? `<span class="ssub">${esc(t.sub)}</span>` : ""}</span><span class="sdet">${esc(bringMeta(g))}${!x && bringBest(g) ? `・<b>${BRP.players === 6 ? "6人以上" : `${BRP.players}人`}がベスト</b>` : ""}${!x && votes ? `・♥${votes}` : ""}</span><span class="brtags">${bringTags(g)}</span></span></button>
    <span class="pastact">${x ? `<button type="button" class="brrule${ok ? " on" : ""}" data-br="rule" data-k="${k}" aria-pressed="${ok}">${ok ? "✓ ルールOK" : "ルール未確認"}</button><button type="button" data-br="toggle" data-k="${k}">外す</button>` : `<button type="button" data-br="toggle" data-k="${k}">＋ 入れる</button>`}</span>
    ${x && !ok ? `<div class="brlinks">${bringRules(g)}</div>` : ""}</div>`;
}
function drawBring() {
  const w = document.getElementById("oBring");
  if (!w || !OS.bring) return;
  const $ = (id) => w.querySelector("#" + id);
  const rows = bringRows(), carry = rows.filter((g) => !hasFlag(g, "hiyoko")), there = rows.filter((g) => hasFlag(g, "hiyoko"));
  const friend = BRING.to === "friend", lastRec = brCur().last;
  w.querySelectorAll("#brTo button").forEach((b) => b.classList.toggle("on", b.dataset.v === BRING.to));
  if ($("brDate").value !== brCur().date) $("brDate").value = brCur().date;
  $("brN").textContent = rows.length ? `${carry.length}件${there.length ? `＋杜に${there.length}件` : ""}` : "";
  const last = lastRec?.names?.length ? `<p class="muted salenote">前回${lastRec.date ? ` ${bringDay(lastRec.date)}` : ""}：${esc(lastRec.names.join("、"))}</p>` : "";
  $("brList").innerHTML = (rows.length ? `${carry.length ? `<div class="salelist">${carry.map((g) => bringRow(g, true)).join("")}</div>` : ""}${there.length ? `<div class="pasthd">ひよこの杜に預けてある<small>${friend ? "手元にないので、先に引き取りが必要" : "持って行かなくてよいもの"}</small></div>${there.map((g) => bringRow(g, true)).join("")}` : ""}` : `<div class="empty">まだ決めていません。下の候補の「＋ 入れる」で選んでください。</div>`) + last;
  w.querySelectorAll("#brSrc button").forEach((b) => b.classList.toggle("on", b.dataset.v === BRP.src));
  w.querySelectorAll("#brPl button").forEach((b) => b.classList.toggle("on", +b.dataset.v === BRP.players));
  const cands = bringCands();
  $("brCand").innerHTML = cands.slice(0, BRP.n).map((g) => bringRow(g)).join("") + (cands.length > BRP.n ? `<button type="button" class="more" data-br="more">さらに表示（全 ${cands.length} 件）</button>` : "") || `<div class="empty">当てはまるゲームがありません。</div>`;
}
function bringText() {
  const rows = bringRows(), line = (g) => `・${g.name}${bringMeta(g) ? `（${bringMeta(g)}）` : ""}`;
  const carry = rows.filter((g) => !hasFlag(g, "hiyoko")), there = rows.filter((g) => hasFlag(g, "hiyoko"));
  return [`次回持って行くゲーム（${[brToJa(), brCur().date && bringDay(brCur().date)].filter(Boolean).join("・")}）`, ...carry.map(line), ...(there.length ? [BRING.to === "friend" ? "ひよこの杜に預けてあるもの（引き取りが必要）" : "ひよこの杜にあるもの", ...there.map(line)] : [])].join("\n");
}

window.addEventListener("hashchange", () => {
  if (bringWait) { bringWait = false; openBring(); }
  else if (OS.bring && page() !== "owned" && page() !== "play") closeBring();
});
if (document.getElementById("oBringBtn")) render(); // 先に描いたページに入口を出す
