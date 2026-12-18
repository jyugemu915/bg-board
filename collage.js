// ===== 所持ゲームのコラージュ（12/17） =====
// 所持ゲームページで今表示している順・絞り込みのまま、箱絵を1枚の画像に並べる。保存・共有用
// 箱絵は画面と同じ ownedImg（本人が選んだ版・高画質版）を使う
const LS_COL = "bgb.collage.v1";
const COL = Object.assign({ shape: "story", lay: "fit", exps: "base", incoming: false, bg: "beige", title: "", showTitle: true, theme: "" }, store.get(LS_COL, {}));
const COL_SHAPES = [["story", "縦長", 1440, 2560], ["square", "正方形", 2048, 2048], ["wide", "横長", 2560, 1440], ["long", "縦に伸ばす", 1440, 0]];
const COL_BGS = { beige: ["#f1eee6", "#2e2c26", "#8a8578", "#e4dfd3"], white: ["#ffffff", "#2e2c26", "#8a8578", "#ebe8e1"], black: ["#1b1a17", "#f4f1ea", "#a8a294", "#2c2a25"] };
const colImgs = new Map(); // URL → Promise<Image|null>
let colGen = 0, colUrl = "", colBlob = null, colTimer = 0;

// テーマ（12/18 ユーザー「今年買ったもの」「未プレイだけ」「好きなメーカー」などで絞って作る）
// いまの表示（詳細検索の絞り込み）の中からさらに絞る。k は COL.theme に保存する値、test(x, base) は1件ずつの判定
// 状態・★・評価・買った年は拡張も1件ずつ見る。メーカー・箱の大きさは本体に合わせる（kids: "base"）
const boughtYear = (x) => /^\d{4}/.exec(String(x.bought || ""))?.[0] || "";
function colThemes() {
  const items = lastOwnedRows.flatMap(({ g, kids }) => [g, ...kids]), bases = lastOwnedRows.map((r) => r.g);
  const y = new Date().getFullYear(), years = new Set([String(y), String(y - 1), ...items.map(boughtYear).filter(Boolean)]);
  const makers = new Map();
  for (const g of bases) { const m = makerOf(g); if (m) makers.set(m, (makers.get(m) || 0) + 1); }
  const flagT = (k) => { const l = FLAGS.find((x) => x[0] === k)[1]; return { k: "f:" + k, label: l, title: k === "incoming" ? "到着予定のゲーム" : k === "sell" ? "売却候補" : k === "play" ? "プレイしたいゲーム" : k === "hiyoko" ? "ひよこの杜に預けているゲーム" : `${l}のゲーム`, test: (x) => (x.flags || []).includes(k) }; };
  return [
    ["買った年", [...years].sort().reverse().map((v) => ({ k: "y:" + v, label: `${v}年${+v === y ? "（今年）" : +v === y - 1 ? "（去年）" : ""}`, title: `${v}年に買ったゲーム`, test: (x) => boughtYear(x) === v }))],
    ["状態", ["unplayed", "unopened", "untranslated", "incoming", "sell", "hiyoko", "play"].map(flagT)],
    ["お気に入り・評価", [{ k: "fav", label: "★お気に入り", title: "お気に入りのゲーム", test: (x) => !!x.fav }, ...RATES.slice(0, 2).map(([k, l, f]) => ({ k: "r:" + k, label: `評価${l}`, title: `評価${l}のゲーム`, test: (x) => f(+x.rate || 0) }))]],
    ["メーカー", [...makers].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ja")).map(([m]) => ({ k: "m:" + m, label: m, title: `${m}のゲーム`, kids: "base", test: (x, b) => makerOf(b) === m }))],
    ["箱の大きさ", BOXES.map(([k, l]) => ({ k: "b:" + k, label: l, title: `${l}のゲーム`, kids: "base", test: (x, b) => boxSize(b).t === k }))],
  ];
}
const colTheme = () => COL.theme ? colThemes().flatMap((g) => g[1]).find((t) => t.k === COL.theme) || null : null;

// 本体ごとのまとまり：[本体, 関連作品・独立拡張…, 拡張…]（「拡張も」のとき。並びは画面のまとまりと同じ）
function collageGroups(th = colTheme()) {
  const inc = COL.incoming || th?.k === "f:incoming";
  const ok = (x) => inc || !isIncoming(x), top = (k) => k.related || isStandalone(k), out = [];
  for (const { g, kids } of lastOwnedRows) {
    const tk = (x) => !th || th.test(x, g);
    const ks = COL.exps === "all" ? kids.filter((k) => ok(k) && tk(k)) : [];
    const tops = ks.filter(top), exps = ks.filter((k) => !top(k));
    if (ok(g) && tk(g)) out.push({ g, tops, exps });
    else for (const k of [...tops, ...exps]) out.push({ g: k, tops: [], exps: [] }); // 本体が到着予定で外れるときは単体で
  }
  return out;
}
function collageItems() { return collageGroups().flatMap(({ g, tops, exps }) => [g, ...tops, ...exps]); }

function colLoad(src) {
  if (!src) return Promise.resolve(null);
  if (!colImgs.has(src)) colImgs.set(src, new Promise((ok) => {
    const im = new Image();
    // 他のサイトの画像はCORSで読む（許可されていない画像は名前の札にする。キャンバスを保存できなくなるため）
    if (/^https?:/i.test(src) && new URL(src, location.href).origin !== location.origin) im.crossOrigin = "anonymous";
    const t = setTimeout(() => ok(null), 20000);
    im.onload = () => { clearTimeout(t); ok(im.naturalWidth ? im : null); };
    im.onerror = () => { clearTimeout(t); ok(null); };
    im.src = src;
  }));
  return colImgs.get(src);
}

// 敷き詰め：高さ h の段に左から並べ、段ごとに横幅いっぱいへ拡大（最後の段は h のまま中央）
function colRows(as, W, h, gap) {
  const rows = []; let cur = [], sw = 0;
  for (let i = 0; i < as.length; i++) {
    const w = h * as[i];
    if (cur.length && sw + gap + w > W) {
      const s = (W - gap * (cur.length - 1)) / (sw - gap * (cur.length - 1));
      rows.push({ idx: cur, h: h * s, full: true }); cur = []; sw = 0;
    }
    sw += (cur.length ? gap : 0) + w; cur.push(i);
  }
  if (cur.length) rows.push({ idx: cur, h, full: false, sw });
  const H = rows.reduce((a, r) => a + r.h, 0) + gap * Math.max(0, rows.length - 1);
  return { rows, H };
}

async function drawCollage() {
  const gen = ++colGen, box = document.getElementById("colOut");
  if (!box) return;
  const groups = collageGroups(), items = groups.flatMap(({ g, tops, exps }) => [g, ...tops, ...exps]), status = document.getElementById("colStat");
  document.getElementById("colN").textContent = `${items.length}件`;
  if (!items.length) { box.innerHTML = `<div class="empty">${COL.theme ? "このテーマに当てはまるゲームがありません。" : "表示中のゲームがありません。"}${COL.theme?.startsWith("y:") ? "<br>買った時期は、ゲームの詳細の ✎ 編集で入れられます。" : ""}</div>`; colBlob = null; colButtons(); return; }
  let done = 0;
  status.textContent = `箱絵を読み込み中… 0/${items.length}`;
  const ims = await Promise.all(items.map((g) => colLoad(ownedImg(g)).then((im) => { done++; if (gen === colGen) status.textContent = `箱絵を読み込み中… ${done}/${items.length}`; return im; })));
  if (gen !== colGen) return;
  const [, , W0, H0] = COL_SHAPES.find((s) => s[0] === COL.shape) || COL_SHAPES[0];
  const [bg, ink, sub, ph] = COL_BGS[COL.bg] || COL_BGS.beige;
  const W = W0, pad = Math.round(W * 0.035), gap = Math.max(4, Math.round(W * 0.006));
  const title = COL.showTitle ? (COL.title.trim() || colDefTitle()) : "";
  const d = new Date(), subt = `${items.length}本・${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
  const th = title ? Math.round(W * 0.075) : 0;
  const innerW = W - pad * 2;
  // 縦横比（横÷縦）。読めない箱絵は名前の札（正方形）
  const as = ims.map((im) => im ? Math.min(2.2, Math.max(0.45, im.naturalWidth / im.naturalHeight)) : 1);
  let place = []; // {i, x, y, w, h}
  let H = H0;
  if (COL.lay === "grid") {
    const n = items.length;
    let cols, cell;
    if (H0) {
      const ah = H0 - pad * 2 - th; cell = 0;
      for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), s = Math.min((innerW - gap * (c - 1)) / c, (ah - gap * (r - 1)) / r); if (s > cell) { cell = s; cols = c; } }
    } else { cols = n <= 9 ? 3 : Math.ceil(Math.sqrt(n / 1.6)); cell = (innerW - gap * (cols - 1)) / cols; }
    const rws = Math.ceil(n / cols), gw = cols * cell + gap * (cols - 1), gh = rws * cell + gap * (rws - 1);
    if (!H0) H = Math.round(gh + pad * 2 + th);
    const x0 = (W - gw) / 2, y0 = th + pad + ((H - th - pad * 2) - gh) / 2;
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / cols), c = i % cols, inRow = r === rws - 1 ? n - r * cols : cols, off = (cols - inRow) * (cell + gap) / 2;
      place.push({ i, x: x0 + off + c * (cell + gap), y: y0 + r * (cell + gap), w: cell, h: cell, cover: true });
    }
  } else {
    // 箱の形のまま：本体と拡張は1つのまとまり（拡張は本体の下か横に小さく。画面のモザイクと同じ配置 groupGeom）。まとまりの形で段に並べて全体を埋める
    let k0 = 0;
    const units = groups.map(({ tops, exps }) => {
      const idx = [k0, ...tops.map((_, j) => k0 + 1 + j), ...exps.map((_, j) => k0 + 1 + tops.length + j)]; k0 += idx.length;
      if (idx.length === 1) return { idx, a: as[idx[0]], G: null };
      const hw = (i) => 1 / as[i];
      const G = groupGeom(hw(idx[0]), idx.slice(1 + tops.length).map(hw), idx.slice(1, 1 + tops.length).map(hw));
      return { idx, a: Math.min(3, Math.max(0.35, G.W / G.H)), G };
    });
    const ua = units.map((u) => u.a);
    let L;
    if (H0) {
      // 決まった大きさに収まる、いちばん大きい段の高さを探す
      const ah = H0 - pad * 2 - th;
      let lo = 8, hi = Math.min(ah, innerW);
      for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (colRows(ua, innerW, m, gap).H <= ah) lo = m; else hi = m; }
      L = colRows(ua, innerW, lo, gap);
    } else {
      const per = units.length <= 6 ? 2 : units.length <= 20 ? 3 : units.length <= 60 ? 5 : 7;
      L = colRows(ua, innerW, innerW / per, gap);
      H = Math.round(L.H + pad * 2 + th);
    }
    let y = th + pad + Math.max(0, (H - th - pad * 2 - L.H) / 2);
    for (const r of L.rows) {
      const rw = r.full ? innerW : r.idx.reduce((a, i) => a + r.h * ua[i], 0) + gap * (r.idx.length - 1);
      let x = pad + (innerW - rw) / 2;
      for (const ui of r.idx) {
        const u = units[ui], w = r.h * ua[ui];
        if (!u.G) place.push({ i: u.idx[0], x, y, w, h: r.h });
        else {
          // まとまりの台（トレー）と、その中の本体・拡張。縦横比をはさみ込んだ分は中央に
          const s = Math.min(w / u.G.W, r.h / u.G.H), ox = x + (w - u.G.W * s) / 2, oy = y + (r.h - u.G.H * s) / 2;
          place.push({ tray: true, x: ox, y: oy, w: u.G.W * s, h: u.G.H * s });
          u.G.parts.forEach((q, j) => place.push({ i: u.idx[j], x: ox + q.x * s, y: oy + q.y * s, w: q.w * s, h: q.h * s }));
        }
        x += w + gap;
      }
      y += r.h + gap;
    }
  }
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const cx = cv.getContext("2d");
  cx.fillStyle = bg; cx.fillRect(0, 0, W, H);
  const font = `-apple-system,"Hiragino Sans","Noto Sans JP",sans-serif`;
  if (title) {
    cx.textBaseline = "alphabetic"; cx.fillStyle = ink;
    cx.font = `700 ${Math.round(th * 0.5)}px ${font}`;
    cx.fillText(title, pad, pad + th * 0.55, innerW * 0.7);
    cx.fillStyle = sub; cx.font = `400 ${Math.round(th * 0.26)}px ${font}`; cx.textAlign = "right";
    cx.fillText(subt, W - pad, pad + th * 0.55, innerW * 0.3);
    cx.textAlign = "left";
  }
  for (const p of place) {
    if (p.tray) { cx.fillStyle = ph; cx.beginPath(); cx.roundRect ? cx.roundRect(p.x, p.y, p.w, p.h, Math.min(p.w, p.h) * 0.03) : cx.rect(p.x, p.y, p.w, p.h); cx.fill(); continue; }
    const im = ims[p.i], rad = Math.min(p.w, p.h) * 0.025;
    cx.save();
    cx.beginPath(); cx.roundRect ? cx.roundRect(p.x, p.y, p.w, p.h, rad) : cx.rect(p.x, p.y, p.w, p.h); cx.clip();
    if (im) {
      if (p.cover) { // 正方形：箱絵の中央を切り抜く
        const s = Math.max(p.w / im.naturalWidth, p.h / im.naturalHeight), sw = p.w / s, sh = p.h / s;
        cx.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, p.x, p.y, p.w, p.h);
      } else cx.drawImage(im, p.x, p.y, p.w, p.h);
    } else {
      cx.fillStyle = ph; cx.fillRect(p.x, p.y, p.w, p.h);
      colLabel(cx, ownedTitle(items[p.i]).main, p, ink, font);
    }
    cx.restore();
  }
  status.textContent = "";
  const miss = ims.filter((x) => !x).length;
  if (miss) status.textContent = `箱絵を読めなかった ${miss}件は名前で表示しています`;
  cv.toBlob((b) => {
    if (gen !== colGen || !b) return;
    if (colUrl) URL.revokeObjectURL(colUrl);
    colBlob = b; colUrl = URL.createObjectURL(b);
    box.innerHTML = `<img src="${colUrl}" alt="コラージュのプレビュー">`;
    colButtons();
  }, "image/jpeg", 0.9);
}
// 箱絵がないときの名前の札
function colLabel(cx, text, p, color, font) {
  const fs = Math.max(10, p.w * 0.11);
  cx.fillStyle = color; cx.font = `600 ${fs}px ${font}`; cx.textAlign = "center"; cx.textBaseline = "middle";
  const lines = []; let cur = "";
  for (const ch of String(text)) { if (cx.measureText(cur + ch).width > p.w * 0.86) { lines.push(cur); cur = ch; } else cur += ch; }
  if (cur) lines.push(cur);
  const sh = lines.slice(0, 4), lh = fs * 1.3, y0 = p.y + p.h / 2 - (sh.length - 1) * lh / 2;
  sh.forEach((l, k) => cx.fillText(k === 3 && lines.length > 4 ? l.slice(0, -1) + "…" : l, p.x + p.w / 2, y0 + k * lh));
  cx.textAlign = "left"; cx.textBaseline = "alphabetic";
}
function colDefTitle() { return colTheme()?.title || (page() === "play" ? "プレイしたいゲーム" : "所持ゲーム"); }
function colFile() { return new File([colBlob], `boardgames-${new Date().toISOString().slice(0, 10)}.jpg`, { type: "image/jpeg" }); }
function colButtons() {
  const sh = document.getElementById("colShare"), dl = document.getElementById("colSave");
  if (!sh) return;
  const can = !!colBlob && !!navigator.canShare?.({ files: [colFile()] });
  sh.hidden = !can; sh.disabled = dl.disabled = !colBlob;
  dl.className = can ? "chip" : "pill";
}

function openCollage() {
  OS.col = true;
  let w = document.getElementById("oCol");
  if (!w) {
    w = document.createElement("div");
    w.id = "oCol"; w.className = "sheetwrap colwrap";
    document.body.appendChild(w);
  }
  const seg = (id, list) => `<div class="seg" id="${id}">${list.map(([k, l]) => `<button data-v="${k}">${l}</button>`).join("")}</div>`;
  w.innerHTML = `<div class="sback" data-a="colx"></div><div class="sheet findsheet colsheet" role="dialog" aria-label="コラージュ">
    <div class="fhead"><h2>コラージュ <small id="colN" class="muted"></small></h2><button class="sx" data-a="colx" aria-label="閉じる">✕</button></div>
    <p class="muted colnote">いま表示しているゲーム（詳細検索の絞り込み・並べ替えのまま）の箱絵を1枚の画像にします。テーマを選ぶと、その中からさらに絞れます。</p>
    <div class="ofilters">
      <div class="frow sel"><span class="flbl">テーマ</span><select id="colTheme"></select></div>
      <div id="colThemeNote" class="muted colnote" hidden></div>
      <div class="frow"><span class="flbl">形</span>${seg("colShape", COL_SHAPES.map(([k, l]) => [k, l]))}</div>
      <div class="frow"><span class="flbl">並べ方</span>${seg("colLay", [["fit", "箱の形のまま"], ["grid", "正方形にそろえる"]])}</div>
      <div class="frow"><span class="flbl">拡張</span>${seg("colExps", [["base", "本体だけ"], ["all", "拡張も"]])}<label class="ck"><input type="checkbox" id="colInc">到着予定も</label></div>
      <div class="frow"><span class="flbl">背景</span>${seg("colBg", [["beige", "ベージュ"], ["white", "白"], ["black", "黒"]])}</div>
      <div class="frow"><span class="flbl">見出し</span><label class="ck"><input type="checkbox" id="colShowT">入れる</label><input id="colTitle" type="text" placeholder="${esc(colDefTitle())}" autocomplete="off"></div>
    </div>
    <div id="colStat" class="muted colstat"></div>
    <div id="colOut" class="colout"></div>
    <div class="ffoot"><button type="button" class="chip ghost" data-a="colx">閉じる</button><span style="flex:1"></span><button type="button" id="colSave" class="pill" disabled>画像を保存</button><button type="button" id="colShare" class="pill" hidden>共有・写真に保存</button></div>
  </div>`;
  const $ = (id) => w.querySelector("#" + id);
  const sync = () => {
    for (const [id, k] of [["colShape", "shape"], ["colLay", "lay"], ["colExps", "exps"], ["colBg", "bg"]]) $(id).querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.v === COL[k]));
    if (COL.theme && !colTheme()) COL.theme = "";
    // テーマの候補（件数つき。いまの表示・拡張の設定で数える。0件のものは出さない。選んでいるものは残す）
    const n = (t) => collageGroups(t).reduce((a, u) => a + 1 + u.tops.length + u.exps.length, 0);
    $("colTheme").innerHTML = `<option value="">いま表示しているもの（${n(null)}）</option>` + colThemes().map(([gl, ts]) => {
      let os = ts.map((t) => [t, n(t)]).filter(([t, c]) => c || t.k === COL.theme || t.k.startsWith("y:"));
      if (gl === "メーカー") os = os.filter(([t, c]) => c >= 2 || t.k === COL.theme).sort((a, b) => b[1] - a[1]); // 1件だけのメーカーは出さない
      return os.length ? `<optgroup label="${esc(gl)}">${os.map(([t, c]) => `<option value="${esc(t.k)}"${t.k === COL.theme ? " selected" : ""}>${esc(t.label)}（${c}）</option>`).join("")}</optgroup>` : "";
    }).join("");
    $("colTheme").value = COL.theme; $("colTheme").classList.toggle("on", !!COL.theme);
    const yn = lastOwnedRows.flatMap(({ g, kids }) => [g, ...kids]).filter((x) => x.bought).length;
    $("colThemeNote").hidden = !COL.theme.startsWith("y:");
    $("colThemeNote").textContent = `買った時期が入っているのは ${yn}件です。ゲームの詳細の ✎ 編集で入れられます（ほしいものの「買った」で移したものは自動で入ります）。`;
    $("colTitle").placeholder = colDefTitle();
    $("colInc").checked = COL.incoming; $("colShowT").checked = COL.showTitle; $("colTitle").value = COL.title; $("colTitle").disabled = !COL.showTitle;
  };
  const redraw = (now) => { store.set(LS_COL, COL); sync(); clearTimeout(colTimer); colTimer = setTimeout(drawCollage, now ? 0 : 350); };
  for (const [id, k] of [["colShape", "shape"], ["colLay", "lay"], ["colExps", "exps"], ["colBg", "bg"]]) $(id).onclick = (e) => { const b = e.target.closest("button[data-v]"); if (b) { COL[k] = b.dataset.v; redraw(true); } };
  $("colTheme").onchange = (e) => { COL.theme = e.target.value; redraw(true); };
  $("colInc").onchange = (e) => { COL.incoming = e.target.checked; redraw(true); };
  $("colShowT").onchange = (e) => { COL.showTitle = e.target.checked; redraw(true); };
  $("colTitle").oninput = (e) => { COL.title = e.target.value; redraw(); };
  w.querySelectorAll("[data-a=colx]").forEach((b) => b.onclick = closeCollage);
  $("colSave").onclick = () => { if (colBlob) Object.assign(document.createElement("a"), { href: colUrl, download: colFile().name }).click(); };
  $("colShare").onclick = async () => { try { await navigator.share({ files: [colFile()] }); } catch {} };
  sync();
  w.hidden = false;
  document.body.classList.add("noscroll");
  colBlob = null; colButtons();
  drawCollage();
}
function closeCollage() {
  OS.col = false; colGen++;
  const w = document.getElementById("oCol");
  if (w) { w.hidden = true; w.innerHTML = ""; }
  if (colUrl) { URL.revokeObjectURL(colUrl); colUrl = ""; colBlob = null; }
  document.body.classList.toggle("noscroll", !!OS.find || !!OS.set || !!OS.sheet);
}
window.addEventListener("hashchange", () => { if (OS.col) closeCollage(); });
