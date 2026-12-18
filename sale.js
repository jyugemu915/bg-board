// ===== 売却候補と相場の一覧（12/18） =====
// 状態「売却候補」（flags の sell）が付いた所持ゲームを、config の sale（相場）付きで一覧にし、目安と買取の合計を出す
// 相場の項目は owned.js の saleBlock と同じ：{ est（目安・円）, buy（駿河屋の買取：数値なら円）, m, y, shop, note, at }
const LS_SALE = "bgb.sale.v1";
const SALE = Object.assign({ sort: "est" }, store.get(LS_SALE, {}));
const SALE_SORTS = [["est", "目安の高い順"], ["buy", "買取の高い順"], ["name", "名前順"]];
const saleNum = (v) => typeof v === "number" && isFinite(v) ? v : null;

function saleItems() {
  return owned.filter((g) => (g.flags || []).includes("sell"));
}
function saleTotals(list) {
  const est = list.map((g) => saleNum(g.sale?.est)).filter((v) => v != null);
  const buy = list.map((g) => saleNum(g.sale?.buy)).filter((v) => v != null);
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  return { n: list.length, estN: est.length, est: sum(est), buyN: buy.length, buy: sum(buy) };
}

function openSale() {
  OS.sale = true;
  let w = document.getElementById("oSale");
  if (!w) {
    w = document.createElement("div");
    w.id = "oSale"; w.className = "sheetwrap salewrap";
    document.body.appendChild(w);
  }
  w.innerHTML = `<div class="sback" data-a="salex"></div><div class="sheet findsheet salesheet" role="dialog" aria-label="売却候補と相場">
    <div class="fhead"><h2>💴 売却候補と相場 <small id="saleN" class="muted"></small></h2><button class="sx" data-a="salex" aria-label="閉じる">✕</button></div>
    <div id="saleSum" class="salesum"></div>
    <div class="frow salesort"><div class="seg" id="saleSort">${SALE_SORTS.map(([k, l]) => `<button data-v="${k}">${l}</button>`).join("")}</div></div>
    <div id="saleList" class="salelist"></div>
    <p class="muted salenote">相場はメルカリ・ヤフオクの落札、駿河屋の買取を調べたものです。調べ直しや追加はチャットで頼めます。行をタップすると詳細（売却候補を外す・相場の内訳）を開きます。</p>
    <div class="ffoot"><button type="button" class="chip ghost" id="saleCopy">テキストでコピー</button><button type="button" class="pill" data-a="salex">閉じる</button></div>
  </div>`;
  w.querySelectorAll("[data-a=salex]").forEach((b) => b.onclick = closeSale);
  w.querySelector("#saleSort").onclick = (e) => { const b = e.target.closest("button[data-v]"); if (b) { SALE.sort = b.dataset.v; store.set(LS_SALE, SALE); drawSale(); } };
  w.querySelector("#saleList").onclick = (e) => {
    const r = e.target.closest("[data-i]");
    if (r) { const g = saleRows[+r.dataset.i]; if (g) openSheet(g); }
  };
  w.querySelector("#saleCopy").onclick = async (e) => {
    try { await navigator.clipboard.writeText(saleText()); flash(e.currentTarget, "コピーしました"); } catch { flash(e.currentTarget, "コピーできませんでした"); }
  };
  w.hidden = false;
  document.body.classList.add("noscroll");
  drawSale();
}
function closeSale() {
  OS.sale = false;
  const w = document.getElementById("oSale");
  if (w) { w.hidden = true; w.innerHTML = ""; }
  document.body.classList.toggle("noscroll", !!OS.find || !!OS.set || !!OS.sheet || !!OS.col);
}

let saleRows = [];
function saleSorted() {
  const list = saleItems();
  const nm = (g) => ownedTitle(g).main;
  const val = (g) => saleNum(g.sale?.[SALE.sort]);
  return list.sort((a, c) => {
    if (SALE.sort === "name") return nm(a).localeCompare(nm(c), "ja");
    const x = val(a), y = val(c);
    if (x == null && y == null) return (saleNum(c.sale?.est) ?? -1) - (saleNum(a.sale?.est) ?? -1) || nm(a).localeCompare(nm(c), "ja");
    if (x == null) return 1;
    if (y == null) return -1;
    return y - x || nm(a).localeCompare(nm(c), "ja");
  });
}
function drawSale() {
  const w = document.getElementById("oSale");
  if (!w || !OS.sale) return;
  const list = saleSorted(), t = saleTotals(list);
  saleRows = list;
  w.querySelector("#saleN").textContent = `${t.n}件`;
  w.querySelectorAll("#saleSort button").forEach((b) => b.classList.toggle("on", b.dataset.v === SALE.sort));
  w.querySelector("#saleSum").innerHTML = t.n ? `
    <div class="ssum"><span class="lbl">売れそうな目安の合計</span><b>約${t.est.toLocaleString()}円</b><span class="sub">${t.estN}件分${t.n - t.estN ? `・${t.n - t.estN}件は相場なし` : ""}</span></div>
    <div class="ssum"><span class="lbl">駿河屋の買取の合計</span><b>${t.buy.toLocaleString()}円</b><span class="sub">買取額が分かる${t.buyN}件分</span></div>` : "";
  const box = w.querySelector("#saleList");
  if (!list.length) { box.innerHTML = `<div class="empty">売却候補はありません。詳細の状態で「売却候補」を付けると、ここに並びます。</div>`; return; }
  box.innerHTML = list.map((g, i) => {
    const s = g.sale || {}, t = ownedTitle(g), img = ownedImg(g), est = saleNum(s.est);
    const buy = s.buy != null && s.buy !== "" ? (saleNum(s.buy) != null ? `買取 ${yenJa(s.buy)}` : String(s.buy)) : "";
    const det = [s.m && `メルカリ：${s.m}`, s.y && `ヤフオク：${s.y}`, s.shop && `中古：${s.shop}`, s.note].filter(Boolean);
    return `<button type="button" class="salerow${est == null ? " noest" : ""}" data-i="${i}">
      <span class="sthumb">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : "🎲"}</span>
      <span class="sbody"><span class="sname">${esc(t.main)}${t.sub ? `<span class="ssub">${esc(t.sub)}</span>` : ""}${isIncoming(g) ? ` <span class="tag">到着予定</span>` : ""}</span>
        ${buy ? `<span class="sbuy">${esc(buy)}</span>` : ""}
        ${det.length ? `<span class="sdet">${esc(det.join(" ／ "))}</span>` : ""}
        ${s.at ? `<span class="sat">${esc(s.at)} 調べ</span>` : !g.sale ? `<span class="sat">相場は未調査</span>` : ""}</span>
      <span class="sest">${est != null ? `${est.toLocaleString()}<small>円</small>` : `<small>相場なし</small>`}</span>
    </button>`;
  }).join("");
}

// 一覧をテキストに（メモ・フリマの下書き用）
function saleText() {
  const list = saleSorted(), t = saleTotals(list);
  const lines = list.map((g) => {
    const s = g.sale || {}, est = saleNum(s.est), buy = saleNum(s.buy);
    return `・${g.name}：${est != null ? `目安 ${est.toLocaleString()}円` : "相場なし"}${buy != null ? `（買取 ${buy.toLocaleString()}円）` : ""}`;
  });
  return [`売却候補 ${t.n}件（${new Date().toLocaleDateString("ja-JP")}）`, ...lines, "", `目安の合計：約${t.est.toLocaleString()}円（${t.estN}件分）`, `駿河屋の買取の合計：${t.buy.toLocaleString()}円（${t.buyN}件分）`].join("\n");
}

window.addEventListener("hashchange", () => { if (OS.sale && location.hash !== "#owned" && location.hash !== "#play") closeSale(); });
