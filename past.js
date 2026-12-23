// ===== 手放したゲーム（12/22） =====
// 過去に持っていて手放したゲームの一覧。所持ゲームの件数・コラージュ・友人用の一覧には入れない
// config/past.json：{ games: [{ name, en?, bgg?, bodoge?（ボードゲーマの slug。BGGにないとき）, img?, when?（"2019-12" か "2019"）, about?（true＝時期は推定）, how?, note? }] }
const LS_PAST = "bgb.past.v1";
const PAST = Object.assign({ sort: "when", ng: [] }, store.get(LS_PAST, {}), { open: false, q: "" });   // ng：「違う」の印を付けた名前（この端末だけ）
const savePast = () => store.set(LS_PAST, { sort: PAST.sort, ng: PAST.ng });
const PAST_SORTS = [["when", "時期の新しい順"], ["name", "名前順"]];
let pastCfg = [];
fetch("config/past.json?" + Date.now()).then((r) => r.json()).then((d) => { pastCfg = d.games || []; drawPast(); }).catch(() => {});

const pastWhen = (g) => {
  const [y, m] = String(g.when || "").split("-");
  return y ? `${y}年${m ? `${+m}月` : ""}${g.about ? "ごろ" : ""}` : "時期不明";
};
const pastImg = (g) => { const o = g.bgg && oinfo(g); return g.img || o?.thumb || o?.image || bodogeInfo[bodogeSlug(g)]?.img || ""; };   // 小さく出すだけなので軽い thumb を先に
// 登録しているゲームのページ。BGG → ボードゲーマ → どちらもなければ BGG の検索
const pastLink = (g) => {
  const slug = bodogeSlug(g);
  if (bggId(g)) return [g.bgg, "BGG ↗"];
  if (slug) return [`https://bodoge.hoobby.net/games/${slug}`, "ボドゲーマ ↗"];
  return [`https://boardgamegeek.com/geeksearch.php?action=search&objecttype=boardgame&q=${encodeURIComponent(g.en || g.name)}`, "BGGで探す ↗"];
};
// BGG での名前と発売年（違うゲームが登録されていないか見比べるため）
const pastBgg = (g) => { const o = g.bgg && oinfo(g); return o?.en ? `${o.en}${o.year ? `（${o.year}）` : ""}` : ""; };
const pastNg = () => pastCfg.filter((g) => PAST.ng.includes(g.name));
function pastFixText() {
  return ["手放したゲームの訂正", ...pastNg().map((g) => `・${g.name}${pastBgg(g) ? `［今の登録：${pastBgg(g)}］` : ""} → 正しくは：`)].join("\n");
}
function pastRows() {
  const q = norm(PAST.q), byName = (a, b) => a.name.localeCompare(b.name, "ja");
  return pastCfg.filter((g) => !q || norm(`${g.name} ${g.en || ""}`).includes(q))
    .sort((a, b) => PAST.sort === "name" ? byName(a, b) : String(b.when || "").localeCompare(String(a.when || "")) || byName(a, b));
}

function openPast() {
  PAST.open = true; PAST.q = "";
  let w = document.getElementById("oPast");
  if (!w) {
    w = document.createElement("div");
    w.id = "oPast"; w.className = "sheetwrap salewrap";
    document.body.appendChild(w);
  }
  w.innerHTML = `<div class="sback" data-a="pastx"></div><div class="sheet findsheet salesheet" role="dialog" aria-label="手放したゲーム">
    <div class="fhead"><h2>📦 手放したゲーム <small id="pastN" class="muted"></small></h2><button class="sx" data-a="pastx" aria-label="閉じる">✕</button></div>
    <div class="osearch"><input id="pastQ" type="search" placeholder="名前で探す" enterkeyhint="search" autocomplete="off"></div>
    <div class="frow salesort"><div class="seg" id="pastSort">${PAST_SORTS.map(([k, l]) => `<button data-v="${k}">${l}</button>`).join("")}</div></div>
    <div id="pastList" class="salelist"></div>
    <p class="muted salenote">所持ゲームの件数・コラージュ・友人に見せる一覧には入りません。間違っているものは「違う」を押し、下の「訂正をコピー」でチャットに貼って、正しい名前かBGGのリンクを書き足して送ってください。</p>
    <div class="ffoot"><button type="button" class="chip on" id="pastFix" hidden></button><button type="button" class="chip ghost" id="pastCopy">テキストでコピー</button><button type="button" class="pill" data-a="pastx">閉じる</button></div>
  </div>`;
  w.querySelectorAll("[data-a=pastx]").forEach((b) => b.onclick = closePast);
  w.querySelector("#pastQ").oninput = (e) => { PAST.q = e.target.value; drawPast(); };
  w.querySelector("#pastSort").onclick = (e) => { const b = e.target.closest("button[data-v]"); if (b) { PAST.sort = b.dataset.v; savePast(); drawPast(); } };
  w.querySelector("#pastCopy").onclick = async (e) => {
    const btn = e.currentTarget;
    try { await navigator.clipboard.writeText(pastText()); flash(btn, "コピーしました"); } catch { flash(btn, "コピーできませんでした"); }
  };
  w.querySelector("#pastFix").onclick = async (e) => {
    const btn = e.currentTarget;
    try { await navigator.clipboard.writeText(pastFixText()); flash(btn, "コピーしました"); } catch { flash(btn, "コピーできませんでした"); }
  };
  w.querySelector("#pastList").onclick = (e) => {
    const b = e.target.closest("button[data-ng]");
    if (!b) return;
    const n = b.dataset.ng;
    PAST.ng = PAST.ng.includes(n) ? PAST.ng.filter((x) => x !== n) : [...PAST.ng, n];
    savePast(); drawPast();
  };
  w.hidden = false;
  document.body.classList.add("noscroll");
  drawPast();
}
function closePast() {
  PAST.open = false;
  const w = document.getElementById("oPast");
  if (w) { w.hidden = true; w.innerHTML = ""; }
  document.body.classList.toggle("noscroll", !!OS.find || !!OS.set || !!OS.sheet || !!OS.col || !!OS.sale);
}
function drawPast() {
  const w = document.getElementById("oPast");
  if (!w || !PAST.open) return;
  const rows = pastRows();
  w.querySelector("#pastN").textContent = `${rows.length}件`;
  w.querySelectorAll("#pastSort button").forEach((b) => b.classList.toggle("on", b.dataset.v === PAST.sort));
  const ng = pastNg().length, fix = w.querySelector("#pastFix");
  fix.hidden = !ng; fix.textContent = fix.dataset.label = `訂正${ng}件をコピー`;
  let last = null;
  w.querySelector("#pastList").innerHTML = rows.map((g) => {
    const img = pastImg(g), wh = pastWhen(g), head = PAST.sort === "when" && wh !== last ? `<div class="pasthd">${esc(wh)}<small>${rows.filter((x) => pastWhen(x) === wh).length}件</small></div>` : "";
    last = wh;
    const [href, label] = pastLink(g), bad = PAST.ng.includes(g.name), en = g.en || pastBgg(g);
    const sub = [PAST.sort === "when" ? "" : wh, g.how, g.note].filter(Boolean).join("・");
    return `${head}<div class="salerow pastrow"><span class="sthumb">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : "🎲"}</span>
      <span class="sbody"><span class="sname">${esc(g.name)}${en ? `<span class="ssub">${esc(en)}</span>` : ""}</span>${sub ? `<span class="sdet">${esc(sub)}</span>` : ""}</span>
      <span class="pastact"><a href="${esc(href)}" target="_blank" rel="noopener">${label}</a><button type="button" class="${bad ? "on" : ""}" data-ng="${esc(g.name)}" aria-pressed="${bad}">違う</button></span></div>`;
  }).join("") || `<div class="empty">${pastCfg.length ? "見つかりません。" : "まだ登録がありません。"}</div>`;
}
function pastText() {
  const rows = pastRows();
  return [`手放したゲーム ${rows.length}件`, ...rows.map((g) => `・${g.name}（${[pastWhen(g), g.how].filter(Boolean).join("・")}）`)].join("\n");
}

window.addEventListener("hashchange", () => { if (PAST.open) closePast(); });
