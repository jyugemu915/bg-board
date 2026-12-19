// ===== マップ一覧（12/18） =====
// ユーザー「蒸気の時代は、たくさんマップがあり印刷したりマップのみ購入しているので個別で登録したい」
// 「所持しているマップについて収録されている拡張、プレイ人数、(特徴など)という内容で一覧で登録したい」
// 所持ゲームに1件ずつ入れると溢れるので、本体の詳細シートの中に一覧で持つ。
// config/maps.json：{ "<本体名>": { sources: [{id, label, game?}], maps: [{name, en?, src, p?, pq?, how?, note?}] } }
// 画面で足した個別マップは localStorage（bgb.maps.v1：{ "<本体名>": [map...] }）→ 申し送りで config へ
let mapCfg = {};
fetch("config/maps.json?" + Date.now()).then((r) => r.json()).then((d) => { mapCfg = d || {}; render(); }).catch(() => {});
let mapLocal = store.get("bgb.maps.v1", {});
const saveMapLocal = () => { store.set("bgb.maps.v1", mapLocal); render(); };
// 表示のオプション（12/18 ユーザー「表示のオプションに未所持は除くパターンを追加してほしい」）：未所持＝収録元の拡張を持っていない・到着予定
let mapOpt = store.get("bgb.mapopt.v1", { hideNot: false });
const MAP_HOW = ["印刷", "単品購入", "雑誌・同梱", "その他"];

// 人数 "3-6" / "2" → [3, 6]
// 人数 "3-6" / "2" / "1,3-4"（とびとび）→ [[3, 6]] など
const mapRange = (p) => { const parts = String(p || "").split(",").map((x) => /^(\d+)(?:\s*[-〜~]\s*(\d+))?$/.exec(x.trim())); return parts.length && parts.every(Boolean) ? parts.map((m) => [+m[1], +(m[2] || m[1])]) : null; };
const mapPlayers = (m) => { const r = mapRange(m.p); return r ? r.map(([a, b]) => a === b ? a : `${a}〜${b}`).join("・") + `人${m.pq ? "?" : ""}` : "人数？"; };
const mapFits = (m, n) => { const r = mapRange(m.p); return !!r && r.some(([a, b]) => a <= n && n <= b); };
const MAP_DIFF = { 1: "初心者向け", 2: "標準", 3: "難しい", 4: "激しい", 5: "極悪" };
// マップの画像：config の img → 元マップの BGG 画像（data/owned-info.json の exps。高画質版があればそれ）
const mapImg = (m) => { const u = m.img || expInfo[m.bgg?.[0]]?.image || expInfo[m.bgg?.[0]]?.thumb || ownedInfo[m.bgg?.[0]]?.image; return u ? { s: hq(u), l: u } : null; };

// g の詳細シートに出すマップ一覧の元（本体ならすべて、収録元の拡張ならその分だけ）
function mapSetFor(g, base) {
  const nm = norm(g.name), bn = base ? norm(base.name) : null;
  for (const [key, set] of Object.entries(mapCfg)) {
    if (key.startsWith("_") || !set) continue;
    const k = norm(key);
    if (k === nm && !base) return { key, set, only: null };
    if (bn === k) { const s = (set.sources || []).find((x) => x.game && norm(x.game) === nm); if (s) return { key, set, only: s.id }; }
  }
  return null;
}

function mapBlock(g, base) {
  const hit = mapSetFor(g, base);
  if (!hit) return null;
  const { key, set, only } = hit;
  const local = (mapLocal[key] || []).map((m) => ({ ...m, local: true }));
  const cfgNames = new Set((set.maps || []).map((m) => norm(m.name)));
  let all = [...(set.maps || []), ...local.filter((m) => !cfgNames.has(norm(m.name)))];
  if (only) all = all.filter((m) => m.src === only);
  const srcs = [...(set.sources || [])];
  if (!srcs.some((s) => s.id === "own")) srcs.push({ id: "own", label: "個別" });
  const srcOf = (id) => srcs.find((s) => s.id === id) || { id, label: id };
  const srcGame = (s) => s.game ? owned.find((o) => norm(o.name) === norm(s.game) || okey(o) === norm(s.game)) : null;
  // 持っているか：個別・収録元のないものは持っている扱い。収録元があれば、所持していて到着予定でないこと
  const mapHave = (m) => { const s = srcOf(m.src); if (!s.game) return true; const sg = srcGame(s); return !!sg && !isIncoming(sg); };
  const notHave = all.filter((m) => !mapHave(m)).length;
  if (mapOpt.hideNot) all = all.filter(mapHave);
  const n = OS.mapP || 0;
  const shown = n ? all.filter((m) => mapFits(m, n)) : all;
  const unknown = n ? all.filter((m) => !mapRange(m.p)).length : 0;
  const p = document.createElement("div");
  p.className = "mapblk";
  const counts = [1, 2, 3, 4, 5, 6].map((k) => [k, all.filter((m) => mapFits(m, k)).length]);
  let html = `<div class="lbl">🗺 マップ一覧（${all.length}）</div>
    <div class="mapfilter"><button class="chip${n ? "" : " on"}" data-mp="0">すべて</button>${counts.map(([k, c]) => `<button class="chip${n === k ? " on" : ""}" data-mp="${k}" ${c ? "" : "disabled"}>${k}人<small>${c}</small></button>`).join("")}</div>`;
  if (notHave || mapOpt.hideNot) html += `<label class="mapopt"><input type="checkbox" data-a="hidenot" ${mapOpt.hideNot ? "checked" : ""}>未所持は除く${notHave ? `<span>（到着予定・持っていない拡張の${notHave}件）</span>` : ""}</label>`;
  if (n) html += `<div class="s mapnote">${n}人で遊べるマップ ${shown.length}件${unknown ? `（人数が未確認の${unknown}件は除いています）` : ""}</div>`;
  const order = srcs.map((s) => s.id);
  const groups = new Map();
  for (const m of shown) { if (!groups.has(m.src)) groups.set(m.src, []); groups.get(m.src).push(m); }
  for (const id of [...groups.keys()].sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99))) {
    const s = srcOf(id), sg = srcGame(s), maps = groups.get(id);
    const inc = sg && isIncoming(sg);
    html += `<div class="mapsrc">${only ? "" : `<span class="msname${sg ? " link" : ""}" ${sg ? `data-sg="${esc(s.game)}"` : ""}>${esc(s.label)}${sg ? " ›" : ""}</span>`}${inc ? `<span class="tag">到着予定</span>` : ""}<span class="mscount">${maps.length}</span></div>`;
    for (const m of maps) {
      const sub = [m.en, m.by, m.year && `${m.year}年`, m.how, m.local ? "画面で追加" : ""].filter(Boolean).join("・");
      const im = mapImg(m);
      html += `<div class="maprow${inc ? " inc" : ""}">${im ? `<a class="mimg" href="${esc(im.l)}" target="_blank" rel="noopener" style="background-image:url('${esc(im.s)}')" aria-label="画像を大きく"></a>` : `<div class="mimg none">🗺</div>`}<div class="mt"><div class="t">${esc(m.name)}</div>${sub ? `<div class="s">${esc(sub)}</div>` : ""}${m.diff ? `<span class="mdiff d${m.diff}">難易度${m.diff}・${MAP_DIFF[m.diff]}</span>` : ""}${m.note ? `<div class="mn">${esc(m.note)}</div>` : ""}</div>
        <span class="mpw"><span class="mp${mapRange(m.p) ? "" : " unk"}">${esc(mapPlayers(m))}</span>${m.best?.length ? `<span class="mbest${n && m.best.includes(n) ? " hit" : ""}">ベスト ${m.best.join("・")}人</span>` : ""}</span>${m.local ? `<button class="mapx" data-rm="${esc(m.name)}" aria-label="外す">✕</button>` : ""}</div>`;
    }
  }
  if (!shown.length) html += `<div class="s mapnote">該当するマップはありません</div>`;
  if (!only) html += OS.mapAdd
    ? `<form class="mapadd"><input name="name" placeholder="マップ名（例：Japan）" required autocomplete="off">
        <div class="r"><input name="p" placeholder="人数（例：3-5）" inputmode="numeric"><select name="how">${MAP_HOW.map((h) => `<option>${h}</option>`).join("")}</select></div>
        <input name="note" placeholder="特徴（任意）"><div class="r"><button>追加</button><button type="button" data-a="mapcancel">やめる</button></div>
        <div class="s">公式の拡張に入っていないマップ（印刷・単品購入など）を「個別」に足します。申し送りで保存されます。</div></form>`
    : `<button class="chip mapaddbtn" data-a="mapadd">＋ 個別マップを追加</button>`;
  p.innerHTML = html;
  p.querySelector("[data-a=hidenot]")?.addEventListener("change", (e) => { mapOpt = { ...mapOpt, hideNot: e.target.checked }; store.set("bgb.mapopt.v1", mapOpt); drawSheet(); });
  p.querySelectorAll("[data-mp]").forEach((b) => b.onclick = () => { OS.mapP = +b.dataset.mp; drawSheet(); });
  p.querySelectorAll("[data-sg]").forEach((b) => b.onclick = () => {
    const x = owned.find((o) => norm(o.name) === norm(b.dataset.sg) || okey(o) === norm(b.dataset.sg));
    if (x) { OS.sheet = x; OS.edit = false; OS.sleeveEdit = false; drawSheet(); }
  });
  p.querySelectorAll("[data-rm]").forEach((b) => b.onclick = () => {
    mapLocal[key] = (mapLocal[key] || []).filter((m) => m.name !== b.dataset.rm);
    if (!mapLocal[key].length) delete mapLocal[key];
    saveMapLocal();
  });
  p.querySelector("[data-a=mapadd]")?.addEventListener("click", () => { OS.mapAdd = true; drawSheet(); p.ownerDocument.querySelector(".mapadd input")?.focus(); });
  p.querySelector("[data-a=mapcancel]")?.addEventListener("click", () => { OS.mapAdd = false; drawSheet(); });
  const f = p.querySelector(".mapadd");
  if (f) f.onsubmit = (e) => {
    e.preventDefault();
    const name = f.name.value.trim();
    if (!name) return;
    const m = { name, src: "own", how: f.how.value, added: new Date().toISOString() };
    const pv = f.p.value.trim().replace(/[〜~－]/g, "-").normalize("NFKC");
    if (pv) m.p = pv;
    if (f.note.value.trim()) m.note = f.note.value.trim();
    mapLocal[key] = [...(mapLocal[key] || []).filter((x) => norm(x.name) !== norm(name)), m];
    OS.mapAdd = false; saveMapLocal();
  };
  return p;
}

// 申し送り：画面で足した個別マップで config にないもの
function mapSyncRows() {
  const rows = [];
  for (const [key, list] of Object.entries(mapLocal)) {
    const have = new Set((mapCfg[key]?.maps || []).map((m) => norm(m.name)));
    for (const m of list || []) if (!have.has(norm(m.name))) rows.push(["マップ", [`${key}：${m.name}`, m.p ? `人数:${m.p}` : "人数:未記入", m.how, m.note && `特徴:${m.note}`].filter(Boolean).join(" / ")]);
  }
  return rows;
}
