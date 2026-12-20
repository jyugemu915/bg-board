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
// マップごとの詳細（12/19 ユーザー「こういう感じでマップをまとめるのはどうかな？」＋蒸気の時代ファンブック2のマップ紹介ページの写真）
// 項目：note 特徴（基本ルールからの変更点）・act 特別アクション・get 入手方法・memo 感想・コメント・photo 自分の写真（data/photos/maps/…）
// 画面で書いたものは localStorage（bgb.mapedit.v1：{ "<本体名>": { "<マップ名>": {note, act, get, memo} } }）→ 申し送りで config へ
const MAP_TEXT = [["note", "特徴", "基本ルールからの変更点"], ["act", "特別アクション", "そのマップだけの特別アクション"], ["get", "入手方法", "購入場所・印刷データの公開元など"], ["memo", "感想・コメント", "遊んだ感想"]];
let mapEdits = store.get("bgb.mapedit.v1", {});
const saveMapEdits = () => { store.set("bgb.mapedit.v1", mapEdits); render(); };
const mapVal = (key, m, f) => { const e = mapEdits[key]?.[m.name]; return e && f in e ? e[f] : m[f] || ""; };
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
const mapImg = (m) => { if (m.photo) return { s: m.photo.replace(/([^/]+)$/, "t/$1"), l: m.photo, own: true }; const u = m.img || expInfo[m.bgg?.[0]]?.image || expInfo[m.bgg?.[0]]?.thumb || ownedInfo[m.bgg?.[0]]?.image; return u ? { s: hq(u), l: u } : null; };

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
      const open = OS.mapOpen === m.name;
      html += `<div class="maprow${inc ? " inc" : ""}${open ? " open" : ""}" data-open="${esc(m.name)}">${im ? `<a class="mimg" href="${esc(im.l)}" target="_blank" rel="noopener" style="background-image:url('${esc(im.s)}')" aria-label="画像を大きく"></a>` : `<div class="mimg none">🗺</div>`}<div class="mt"><div class="t">${esc(m.name)}</div>${sub ? `<div class="s">${esc(sub)}</div>` : ""}${m.diff ? `<span class="mdiff d${m.diff}">難易度${m.diff}・${MAP_DIFF[m.diff]}</span>` : ""}${mapVal(key, m, "note") ? `<div class="mn">${esc(mapVal(key, m, "note"))}</div>` : ""}</div>
        <span class="mpw">${mapMini(m, n)}</span><span class="mchev">${open ? "▾" : "›"}</span></div>`;
      if (open) html += mapDetail(key, m, s, im);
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
  p.querySelectorAll("[data-open]").forEach((r) => r.onclick = (e) => { if (e.target.closest("a,button")) return; OS.mapOpen = OS.mapOpen === r.dataset.open ? null : r.dataset.open; OS.mapEdit = false; drawSheet(); });
  p.querySelector("[data-a=mapedit]")?.addEventListener("click", () => { OS.mapEdit = true; drawSheet(); });
  p.querySelector("[data-a=mapeditx]")?.addEventListener("click", () => { OS.mapEdit = false; drawSheet(); });
  const ef = p.querySelector(".mapeditf");
  if (ef) ef.onsubmit = (e) => {
    e.preventDefault();
    const m = all.find((x) => x.name === ef.dataset.map); if (!m) return;
    const cur = { ...(mapEdits[key]?.[m.name] || {}) };
    for (const [f] of MAP_TEXT) { const v = ef[f].value.trim(); if (v === (m[f] || "")) delete cur[f]; else cur[f] = v; }
    mapEdits[key] ||= {};
    if (Object.keys(cur).length) mapEdits[key][m.name] = cur; else delete mapEdits[key][m.name];
    if (!Object.keys(mapEdits[key]).length) delete mapEdits[key];
    OS.mapEdit = false; saveMapEdits();
  };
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

// マップを開いたときの詳細（ファンブックのマップ紹介ページの形）
// 人数の帯：1〜6人（必要なら7・8人も）のマスで、遊べる人数を塗り、ベストは★（12/20 ユーザー「人数表示をわかりやすくしたい」）
function mapPlayerStrip(m) {
  const r = mapRange(m.p);
  if (!r) return `<div class="mpstrip unk">人数：未確認</div>`;
  const max = Math.max(6, ...r.map(([, b]) => b));
  const cells = Array.from({ length: max }, (_, k) => k + 1).map((n) => {
    const ok = mapFits(m, n), best = m.best?.includes(n);
    return `<span class="mpc${ok ? " ok" : ""}${best ? " best" : ""}">${n}${best ? "<i>★</i>" : ""}</span>`;
  }).join("");
  return `<div class="mpstrip">${cells}<span class="mpleg">${m.best?.length ? "★＝ベスト" : ""}${m.pq ? " ・要確認" : ""}</span></div>`;
}

// 一覧の行の小さい人数の帯（1〜6人。遊べる人数を塗り、ベストは赤。絞り込み中の人数は枠）
function mapMini(m, n) {
  const r = mapRange(m.p);
  if (!r) return `<span class="mp unk">人数？</span>`;
  const max = Math.max(6, ...r.map(([, b]) => b));
  return `<span class="mpmini" title="${esc(mapPlayers(m))}">${Array.from({ length: max }, (_, k) => k + 1).map((k) => `<b class="${mapFits(m, k) ? "ok" : ""}${m.best?.includes(k) ? " best" : ""}${n === k ? " cur" : ""}">${k}</b>`).join("")}</span>`;
}

// マップを開いたときの詳細（簡潔に：写真、人数の帯、1行の基本情報、書いてある項目だけ。12/20）
function mapDetail(key, m, s, im) {
  const ph = m.photo || null, ph2 = m.photo2 || null;
  const autoGet = s.id === "own" ? "" : s.game ? "" : `${s.label.replace(/^個別：/, "")}${m.how ? `（${m.how}）` : ""}`;
  const meta = [m.by, m.year && `${m.year}年`, m.diff && `難易度${m.diff}（${MAP_DIFF[m.diff]}）`].filter(Boolean).join("・");
  let h = `<div class="mapdet">`;
  const imgs = [ph ? [ph, ph] : im ? [im.l, im.s] : null, ph2 ? [ph2, ph2] : null].filter(Boolean);
  if (imgs.length) h += `<div class="mdimgs">${imgs.map(([l, sm]) => `<a class="mdimg" href="${esc(l)}" target="_blank" rel="noopener"><img src="${esc(sm)}" alt="" loading="lazy">${ph ? "" : `<span>BGGの画像（旧版の表紙）</span>`}</a>`).join("")}</div>`;
  h += mapPlayerStrip(m);
  if (meta) h += `<div class="mdmeta">${esc(meta)}</div>`;
  if (OS.mapEdit) {
    h += `<form class="mapeditf" data-map="${esc(m.name)}">${MAP_TEXT.map(([f, l, hint]) => `<label>${l}<textarea name="${f}" rows="${f === "memo" ? 3 : 2}" placeholder="${esc(f === "get" && autoGet ? autoGet : hint)}">${esc(mapVal(key, m, f))}</textarea></label>`).join("")}
      <div class="r"><button>保存</button><button type="button" data-a="mapeditx">やめる</button></div><div class="s">申し送りで config に残せます。写真はチャットに送ってもらえれば付けます。</div></form>`;
  } else {
    const secs = MAP_TEXT.map(([f, l]) => [l, mapVal(key, m, f) || (f === "get" ? autoGet : "")]).filter(([, v]) => v);
    if (secs.length) h += `<dl class="mdtext">${secs.map(([l, v]) => `<dt>${l}</dt><dd>${esc(v).replace(/\n/g, "<br>")}</dd>`).join("")}</dl>`;
    h += `<div class="mdacts"><button class="chip" data-a="mapedit">✎ 書き込む</button>${m.local ? `<button class="chip" data-rm="${esc(m.name)}">✕ 一覧から外す</button>` : ""}</div>`;
  }
  return h + `</div>`;
}

// 申し送り：画面で足した個別マップで config にないもの
function mapSyncRows() {
  const rows = [];
  for (const [key, list] of Object.entries(mapLocal)) {
    const have = new Set((mapCfg[key]?.maps || []).map((m) => norm(m.name)));
    for (const m of list || []) if (!have.has(norm(m.name))) rows.push(["マップ", [`${key}：${m.name}`, m.p ? `人数:${m.p}` : "人数:未記入", m.how, ...MAP_TEXT.map(([f, l]) => (mapEdits[key]?.[m.name]?.[f] ?? m[f]) && `${l}:${mapEdits[key]?.[m.name]?.[f] ?? m[f]}`)].filter(Boolean).join(" / ")]);
  }
  // 公式・config にあるマップへの書き込み（特徴・特別アクション・入手方法・感想）
  for (const [key, ed] of Object.entries(mapEdits)) {
    const cm = new Map((mapCfg[key]?.maps || []).map((m) => [m.name, m]));
    for (const [name, e] of Object.entries(ed || {})) {
      const m = cm.get(name); if (!m) continue;
      const diff = MAP_TEXT.filter(([f]) => f in e && e[f] !== (m[f] || ""));
      if (diff.length) rows.push(["マップ変更", `${key}：${name} → ` + diff.map(([f, l]) => `${l}:${e[f] || "（消す）"}`).join(" / ")]);
    }
  }
  return rows;
}
