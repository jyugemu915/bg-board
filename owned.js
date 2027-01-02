// 所持ゲームの専用ページ（#owned）：検索・絞り込み・並べ替え・リスト／箱絵の切り替え・詳細シート
// app.js の後に読み込む（owned / ownedInfo / expInfo / store / norm / esc などを共有）

// BGGカテゴリーの日本語
const CAT = {
  "Abstract Strategy": "アブストラクト", "Action / Dexterity": "アクション", "Adventure": "冒険", "Age of Reason": "理性の時代", "American West": "西部劇",
  "Ancient": "古代", "Animals": "動物", "Arabian": "アラビア", "Aviation / Flight": "航空", "Bluffing": "ブラフ", "Book": "本", "Card Game": "カードゲーム",
  "Children's Game": "子ども向け", "City Building": "街づくり", "Civil War": "南北戦争", "Civilization": "文明", "Collectible Components": "コレクタブル",
  "Comic Book / Strip": "コミック", "Deduction": "推理", "Dice": "ダイス", "Economic": "経済", "Educational": "教育", "Electronic": "電子",
  "Environmental": "環境", "Expansion for Base-game": "拡張", "Exploration": "探検", "Fan Expansion": "ファン拡張", "Fantasy": "ファンタジー",
  "Farming": "農業", "Fighting": "戦闘", "Game System": "ゲームシステム", "Horror": "ホラー", "Humor": "ユーモア", "Industry / Manufacturing": "産業",
  "Mafia": "マフィア", "Math": "数字", "Mature / Adult": "大人向け", "Maze": "迷路", "Medical": "医療", "Medieval": "中世", "Memory": "記憶",
  "Miniatures": "ミニチュア", "Modern Warfare": "現代戦", "Movies / TV / Radio theme": "映画・テレビ", "Murder / Mystery": "ミステリー", "Music": "音楽",
  "Mythology": "神話", "Napoleonic": "ナポレオン", "Nautical": "海", "Negotiation": "交渉", "Novel-based": "小説が原作", "Number": "数字",
  "Party Game": "パーティー", "Pike and Shot": "近世戦", "Pirates": "海賊", "Political": "政治", "Post-Napoleonic": "19世紀", "Prehistoric": "先史時代",
  "Print & Play": "プリント＆プレイ", "Puzzle": "パズル", "Racing": "レース", "Real-time": "リアルタイム", "Religious": "宗教", "Renaissance": "ルネサンス",
  "Science Fiction": "SF", "Space Exploration": "宇宙", "Spies / Secret Agents": "スパイ", "Sports": "スポーツ", "Territory Building": "陣取り",
  "Trains": "鉄道", "Transportation": "輸送", "Travel": "旅行", "Trivia": "クイズ", "Video Game Theme": "ビデオゲーム", "Wargame": "ウォーゲーム",
  "Word Game": "言葉", "World War I": "第一次大戦", "World War II": "第二次大戦", "Zombies": "ゾンビ", "Ancient Rome": "古代ローマ",
  "Pattern Building": "パターン作り", "Japanese": "日本",
};
const catJa = (c) => CAT[c] || c;
const mechJa = (m) => MECH[m] || m;

// 状態タグ（✎編集でチェック。一覧のタグと絞り込みに使う）
// hiyoko＝ひよこの杜に預けている（2026-11-30）
// 3つ目はアイコン（11/30：単色の線のSVG。色は CSS の color。箱の上はアイコンだけ、一覧・詳細・絞り込みはアイコン＋文字）
const ICO = (b) => `<svg class="fi" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${b}</g></svg>`;
const FLAGS = [["unopened", "未開封", ICO('<g><path d="M4 8.5 12 5l8 3.5v8L12 20l-8-3.5z"/><path d="M4 8.5 12 12l8-3.5M12 12v8"/><path d="M8 6.8l8 3.5v3"/></g>')], ["untranslated", "未訳", ICO('<g><path d="M5 5h9a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H9l-3 2.5V14H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><path d="M7 11.5 9.5 7.5l2.5 4M7.9 10h3.2"/><path d="M18 10h1a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-.5v2L16 18h-3"/></g>')], ["unplayed", "未プレイ", ICO('<g><path d="M10 4.5a2.3 2.3 0 0 1 2.3 2.3c0 .8-.4 1.4-.9 1.8 2.3.4 5.6 1.5 5.6 3.1 0 .9-1.3 1.2-2.6.9l1.8 5.4c.2.6-.2 1-.8 1h-2.6L10 15.8 7.2 19h-2.6c-.6 0-1-.4-.8-1l1.8-5.4C4.3 12.9 3 12.6 3 11.7 3 10.1 6.3 9 8.6 8.6c-.5-.4-.9-1-.9-1.8A2.3 2.3 0 0 1 10 4.5z"/><path d="M19 2.8v3.4M17.3 4.5h3.4"/></g>')], ["hiyoko", "ひよこの杜", ICO('<g><path d="M9.5 9.2A3.6 3.6 0 1 1 15.6 8c2.6.9 4.4 3.3 4.4 6.2 0 3.4-2.9 5.8-7 5.8s-8-2-8-5.5c0-2.4 1.8-4.4 4.5-5.3z"/><path d="M16.8 7.6l2.4.6-2 1.4"/><path d="M7.6 12.6c2.2-.3 4.2.8 4.9 2.9-1.9.9-4.3.4-4.9-2.9z"/><path d="M10 20.3v1.2M14 20.3v1.2"/></g><circle cx="14.2" cy="7.4" r=".95" fill="currentColor"/>')], ["incoming", "到着予定", ICO('<g><path d="M2.5 6.5h10.5v9.5H2.5z"/><path d="M13 9.5h4l3.5 3.5v3H13"/><circle cx="6.5" cy="17.5" r="1.7"/><circle cx="16.5" cy="17.5" r="1.7"/></g>')], ["sell", "売却候補", ICO('<g><path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1.4 1.4 0 0 1 0 2l-6.3 6.3a1.4 1.4 0 0 1-2 0z"/><path d="M9 9.2 11 12l2-2.8M9.4 12.4h3.2M9.4 14h3.2M11 12v4"/></g>')], ["play", "プレイしたい", ICO('<g><circle cx="12" cy="12" r="8.5"/><path d="M10 8.3v7.4l5.8-3.7z"/></g>')]];
// play＝プレイしたい（12/17）。#play のページに出る。持っていないものは playList（app.js）
// incoming＝到着予定（予約・クラファンなど、まだ届いていない。12/6）。届く時期のメモは g.eta
// sell＝売却候補（12/12）。相場は g.sale（config から。saleBlock で詳細に表示）
const isIncoming = (g) => (g.flags || []).includes("incoming");
const etaKey = (e) => { const m = String(e || "").normalize("NFKC").match(/(\d{4})\D{0,3}(\d{1,2})?/); return m ? m[1] + String(m[2] || 13).padStart(2, "0") : "999999"; };
const flagIcons = (g) => (g.flags || []).map((f) => FLAGS.find((x) => x[0] === f)).filter(Boolean).map(([k, l, ic]) => `<span class="tflag f-${k}" title="${l}">${ic}</span>`).join("");
const flagTags = (g, cls = "tag flag") => (g.flags || []).map((f) => FLAGS.find((x) => x[0] === f)).filter(Boolean).map(([k, l, ic]) => `<span class="${cls} f-${k}">${ic} ${l}</span>`).join("");
const LS_OVIEW = "bgb.ownedview.v1";
const OS = { q: "", flag: "", players: 0, best: false, time: "", weight: "", cat: "", mech: "", rate: "", ja: "", find: false, set: false, n: Infinity, sheet: null, edit: false, adding: false, bulk: false, expN: 8, link: null,
  sleeveEdit: false, slvTab: "cat", slvQ: "", slvGf: "all", slvOpen: null, slvBgg: false, slvUnopened: false, boxes: "size", meta: "on", exps: "show", ...store.get(LS_OVIEW, { view: "mosaic", sort: "added", mv: 1 }) };
if (!OS.mv) { OS.view = "mosaic"; OS.mv = 1; } // 2026-11-29：モザイクを既定に（前の保存があっても一度だけ切り替える）
if (OS.view === "grid") OS.view = "pack";   // 旧設定（棚表示）→ 詰める表示を既定に
// 12/16：箱（大中小／実寸／そろえる）・拡張（並べる／本体だけ）の切替は画面から外し、大中小・並べるに固定
OS.boxes = "size"; OS.exps = "show";
// 箱絵の縦横比（読み込んだ画像から覚えておき、詰める表示の配置に使う）
const aspects = store.get("bgb.aspect.v1", {});
// 箱絵の縦横比：高画質版の情報（余白を切ったあとの比）→ 読み込んだ画像から覚えた比 → 正方形
const aspectOf = (u) => (u && (hqMeta(u)?.a || aspects[u])) || 1;
// 箱絵が斜め・立体の写真かもしれない（画面で箱絵を選び直したものは除く）
const skewAuto = (g) => !g.edited?.includes?.("img") && !!hqMeta(ownedImg(g))?.s;
// 手動の指定（g.skew："y" 斜め／"n" まっすぐ。12/20 ユーザー「画像を確認しながらオンオフしたい」）があればそちらを優先
const skewArt = (g) => g.skew === "y" ? true : g.skew === "n" ? false : skewAuto(g);
let aspectSave = 0;
const saveView = () => store.set(LS_OVIEW, { view: OS.view, sort: OS.sort, meta: OS.meta, icons: OS.icons, own: OS.own, mv: 1 });
if (!OS.own) OS.own = "all"; // 未所持（到着予定・プレイしたいの持っていないもの）を出すか（12/18。"owned"＝除く。コラージュにも効く）
if (!OS.icons) OS.icons = "on"; // 箱絵の上の状態アイコン（未開封・未プレイなど）の表示（12/17）

// 箱の大きさ（大中小）：手動（g.box）→ 選んだ版の寸法 → BGGの寸法（日本語版優先）。長い辺で判定（17cm未満＝小：オインク・ボーナンザ級、29cm以上＝大：30cm角級、間は中）、寸法がなければ中箱
const BOXES = [["L", "大箱"], ["M", "中箱"], ["S", "小箱"]];
function boxSize(g) {
  const i = oinfo(g);
  const v = g.img && (i?.versions || []).find((x) => (x.thumb === g.img || x.image === g.img) && x.size);
  // 手動の寸法（g.dims）→ 選んだ版 → BGG。BGG は縦横厚さの順がばらばらなことがあるので大きい順に並べ直す（例：トロイカ 10.9×3.8×6.6）
  const raw = g.dims || v?.size || i?.box || null, cm = raw ? [...raw].sort((a, b) => b - a) : null;
  const L = cm ? Math.max(cm[0], cm[1]) : 0;
  const auto = cm ? (L < 17 ? "S" : L < 29 ? "M" : "L") : "M";
  return { t: g.box || auto, auto, cm, manual: !!g.box };
}
// メーカー（整列表示用）：手動・config（g.maker）→ 編集で選んだ版の出版社 → 日本語版の出版社（owned-info の maker）
function makerOf(g) {
  if (g.maker) return g.maker;
  const i = oinfo(g), v = g.img && (i?.versions || []).find((x) => (x.thumb === g.img || x.image === g.img) && x.pub?.length);
  return v?.pub[0] || i?.maker || "";
}
const boxLabel = (t) => BOXES.find((x) => x[0] === t)?.[1] || "";
const cmText = (cm) => cm ? `${cm[0]}×${cm[1]}${cm[2] ? `×${cm[2]}` : ""}cm` : "";

// スリーブ：g.sleeves = [{ name, w, h, n, sid, kind, done }]（カードの名前・サイズmm・枚数・手持ちスリーブのID・スリーブの名前・スリーブ済み）
// 手持ちのスリーブ：localStorage bgb.sleevecat.v1 = [{ id, brand, name, w, h, pack, stock, note, buy, img, url, fav, preset, sz:2 }]（img=商品画像、url=商品ページ、buy=購入予定のメモ。買ったら ""）
//   w×h はスリーブの大きさ（袋の表示・mm）、pack は1袋の枚数、stock は在庫枚数、fav は「よく使う」（自動で選ぶときに優先）
//   config/sleeves.json の候補（preset）を取り込む。画面で削除した候補は bgb.sleevecat.removed に入れて戻さない
// よくあるカードのサイズ（カードの大きさ・mm）
const SLEEVE_SIZES = [["41×63", "ミニUSA"], ["43×65", "ミニアメリカン"], ["44×63", "TCGハーフ"], ["44×67", "ミニユーロ"], ["44×68", "ミニユーロ"], ["54×86", "名刺・メンバーズ"], ["56×87", "USA（アメリカン）"], ["57×89", "ブリッジ"], ["59×86", "スモール（遊戯王）"], ["59×91", "ユーロ（ドミニオン）"], ["59×92", "ユーロ"], ["63×88", "TCG（MTG・ポケカ）"], ["63.5×88", "スタンダード（トランプ）"], ["65×100", "世界の七不思議"], ["70×70", "スクエア"], ["80×80", "スクエア（大）"], ["70×110", "タロット（小）"], ["70×120", "タロット"], ["80×120", "ディクシット"]];
const sizeKey = (s) => `${+s.w}×${+s.h}`;
const sizeName = (k) => SLEEVE_SIZES.find((x) => x[0] === k)?.[1] || "";
function parseSize(t) { const m = String(t).replace(/[０-９．]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).match(/(\d+(?:\.\d+)?)\s*[x×*✕]\s*(\d+(?:\.\d+)?)/i); return m ? [+m[1], +m[2]].sort((a, b) => a - b) : null; }
const LS_SLVCAT = "bgb.sleevecat.v1";
let sleeveCat = store.get(LS_SLVCAT, []);
const saveCat = () => store.set(LS_SLVCAT, sleeveCat);
// 前の形（w×h が対応カードのサイズ）からスリーブの大きさへ直す
if (sleeveCat.some((x) => !x.sz)) { for (const x of sleeveCat) if (!x.sz) { x.w = +(x.w + 1.5).toFixed(1); x.h = +(x.h + 2).toFixed(1); x.sz = 2; } saveCat(); }
const LS_SLVRM = "bgb.sleevecat.removed";
fetch("config/sleeves.json?" + Date.now()).then((r) => r.json()).then((d) => {
  const rm = new Set(store.get(LS_SLVRM, [])); let add = 0;
  for (const p of d.products || []) for (const it of p.items || []) {
    const have = catById(it.id);
    // 取り込み済みの候補には、あとから増えた画像・商品ページだけ足す（画面で変えた項目は触らない）
    if (have) { for (const k of ["img", "url"]) if (it[k] && !have[k]) { have[k] = it[k]; add++; } continue; }
    if (rm.has(it.id)) continue;
    const saved = (ownedCfg?.sleeveCat || []).find((x) => x.id === it.id) || {};   // 申し送りで残した在庫・★
    sleeveCat.push({ id: it.id, brand: p.brand, name: [p.brand, p.line, it.label].filter(Boolean).join(" "), w: it.w, h: it.h, pack: p.pack, note: p.note, img: it.img, url: it.url, preset: 1, sz: 2, ...(saved.stock != null ? { stock: saved.stock } : {}), ...(saved.fav ? { fav: saved.fav } : {}), ...(saved.buy ? { buy: saved.buy } : {}) }); add++;
  }
  if (add) { saveCat(); drawSleeveSum(); }
}).catch(() => {});
const catById = (id) => sleeveCat.find((x) => x.id === id);
const slvName = (r) => catById(r.sid)?.name || r.kind || "";
// カードがスリーブに入るか：カードがスリーブより縦横とも0.5mm以上小さければ入る。余り（縦＋横）が5mm以内は「ぴったり」、12mm以内は「ゆるめ」
function fitOf(cat, c) {
  if (!cat?.w || !c?.w || c.w > cat.w - 0.5 || c.h > cat.h - 0.5) return null;
  const slack = (cat.w - c.w) + (cat.h - c.h);
  return slack <= 5 ? "ぴったり" : slack <= 12 ? "ゆるめ" : null;
}
// 合うスリーブ：ぴったり → 「よく使う」→ 在庫あり → 余りが小さい順
function suggest(c) {
  const ok = sleeveCat.map((x) => ({ x, f: fitOf(x, c), d: (x.w - c.w) + (x.h - c.h) })).filter((o) => o.f)
    .sort((a, b) => (b.f === "ぴったり") - (a.f === "ぴったり") || !!b.x.fav - !!a.x.fav || (+b.x.stock > 0) - (+a.x.stock > 0) || a.d - b.d);
  return ok[0]?.x || null;
}
// そのスリーブにぴったり合う、よくあるカードのサイズ
const fitCards = (x) => SLEEVE_SIZES.filter(([k]) => { const [w, h] = k.split("×").map(Number); return fitOf(x, { w, h }) === "ぴったり"; });
const packsText = (n, cat) => cat?.pack && n ? `${Math.ceil(n / cat.pack)}袋` : "";
const slvImg = (cat, cls = "simg") => cat?.img ? `<img class="${cls}" src="${esc(cat.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : "";

// 本体と拡張のまとまり：parent の名前（日本語名・英語名・登録時の名前）か、BGGの「この拡張の本体」で探す。拡張の拡張も本体の下にまとめる
function ownedGroups() {
  const byName = new Map(), byId = new Map();
  for (const g of owned) {
    for (const k of [norm(g.name), g.key, norm(g.nameEn)]) if (k && !byName.has(k)) byName.set(k, g);
    const id = bggId(g);
    if (id && !byId.has(id)) byId.set(id, g);
  }
  const isExp = (g) => /boardgameexpansion/.test(g.bgg || "") || oinfo(g)?.type === "boardgameexpansion";
  const findParent = (g) => {
    let p = g.parent ? byName.get(norm(g.parent)) : null;
    if (!p && !g.parent && isExp(g)) for (const b of oinfo(g)?.bases || []) { const x = byId.get(b.id); if (x && x !== g) { p = x; break; } }
    return p && p !== g ? p : null;
  };
  const rootOf = new Map(), kids = new Map(), bases = [];
  for (const g of owned) {
    let cur = g, p;
    const seen = new Set([g]);
    while ((p = findParent(cur)) && !seen.has(p)) { seen.add(p); cur = p; }
    if (cur === g) bases.push(g);
    else { rootOf.set(g, cur); if (!kids.has(cur)) kids.set(cur, []); kids.get(cur).push(g); }
  }
  return { bases, kids, rootOf };
}

// 検索用の文字列（名前・英語名・デザイナー・アーティスト・出版社・メカニクス・カテゴリー）
function hay(g) {
  const i = oinfo(g) || {};
  return norm([g.name, enName(g), i.ja, pgOf(g)?.ja, g.includes, ...(g.sleeves || []).map(slvName), ...(i.designers || []), ...(i.artists || []), ...(i.publishers || []), ...(i.families || []),
    ...(i.mechanics || []).flatMap((m) => [m, mechJa(m)]), ...(i.categories || []).flatMap((c) => [c, catJa(c)])].filter(Boolean).join("|"));
}
// "3〜4" "2, 4" "5+" → 数の集合
function numSet(s) {
  const out = new Set();
  for (const part of String(s || "").split(/[,、]/)) {
    const m = part.match(/(\d+)\s*(?:〜\s*(\d+)|(\+))?/);
    if (!m) continue;
    const a = +m[1], b = m[2] ? +m[2] : m[3] ? 99 : a;
    for (let n = a; n <= Math.min(b, 20); n++) out.add(n);
  }
  return out;
}
const playTime = (i) => i?.maxTime || i?.time || i?.minTime || 0;
const TIMES = [["s", "〜30分", (t) => t <= 30], ["m", "〜60分", (t) => t > 30 && t <= 60], ["l", "〜2時間", (t) => t > 60 && t <= 120], ["xl", "2時間〜", (t) => t > 120]];
const WEIGHTS = [["1", "軽め", (w) => w < 2], ["2", "中量", (w) => w >= 2 && w < 3], ["3", "重め", (w) => w >= 3]];
// 自分の評価（1〜10。12/14）
const RATES = [["8", "8以上", (r) => r >= 8], ["6", "6以上", (r) => r >= 6], ["low", "5以下", (r) => r && r <= 5], ["none", "未評価", (r) => !r]];
const SORTS = [["added", "登録順"], ["name", "名前順"], ["mine", "自分の評価が高い順"], ["rating", "BGG評価が高い順"], ["pgdb", "PGDB評価が高い順"], ["heavy", "重い順"], ["light", "軽い順"], ["short", "短い順"], ["year", "発売が新しい順"], ["votes", "友人の投票が多い順"]];

function passFilters(g, noFlag) {
  const i = oinfo(g);
  if (OS.players) {
    if (!i?.minp) return false;
    const n = OS.players;
    if (OS.best) { const b = numSet(i.best); if (!(n === 6 ? [...b].some((x) => x >= 6) : b.has(n))) return false; }
    else if (!(n === 6 ? i.maxp >= 6 : i.minp <= n && n <= i.maxp)) return false;
  }
  if (OS.time) { const t = playTime(i); if (!t || !TIMES.find((x) => x[0] === OS.time)[2](t)) return false; }
  if (OS.weight) { const w = i?.weight; if (!w || !WEIGHTS.find((x) => x[0] === OS.weight)[2](w)) return false; }
  if (OS.flag && !noFlag && !(OS.flag === "fav" ? g.fav : OS.flag === "skew" ? skewArt(g) : (g.flags || []).includes(OS.flag))) return false;
  if (OS.cat && !(i?.categories || []).includes(OS.cat)) return false;
  if (OS.mech && !(i?.mechanics || []).includes(OS.mech)) return false;
  if (OS.rate && !RATES.find((x) => x[0] === OS.rate)[2](+g.rate || 0)) return false;
  if (OS.ja && !pgJaPass(g, OS.ja)) return false;   // 和訳（PGDB。12/19）
  return true;
}
// 友人の投票（12/31）：見せる用ページ（share.html）で友人が押した「プレイしたい！」「興味ある！」。Supabase（プロジェクト bg-board）の vote_counts を読む
// 鍵は BGG ID か "n:"＋名前（scripts/share.mjs の k と同じ）。本体ごと
const VOTE_KINDS = [["play", "🎲 プレイしたい"], ["interest", "👀 興味ある"]];
let friendVotes = {};   // friendVotes["key|kind"] = { n, names }
const voteKey = (g) => bggId(g) || "n:" + norm(g.name);
const voteOf = (g, k) => friendVotes[voteKey(g) + "|" + k];
const voteTotal = (g) => VOTE_KINDS.reduce((a, [k]) => a + (voteOf(g, k)?.n || 0), 0);
fetch("https://xotunpztmyeovywvgbfx.supabase.co/rest/v1/rpc/vote_counts", { method: "POST", headers: { apikey: "sb_publishable__qVhvrADNym2uumRzYDwkg_TuKj0LVa", "Content-Type": "application/json" }, body: "{}" })
  .then((r) => r.json()).then((rows) => { friendVotes = {}; for (const r of rows || []) friendVotes[r.game + "|" + r.kind] = { n: +r.n, names: r.names || [] }; render(); drawVisits(); }).catch(() => {});
// 見せる用ページを見た人（12/31）：開いたときに入れてもらうニックネーム。Supabase の visit_list（最後に見た順・日数）。⚙ 表示の設定の「友人に見せる」の下に出す
let friendVisits = null;
fetch("https://xotunpztmyeovywvgbfx.supabase.co/rest/v1/rpc/visit_list", { method: "POST", headers: { apikey: "sb_publishable__qVhvrADNym2uumRzYDwkg_TuKj0LVa", "Content-Type": "application/json" }, body: "{}" })
  .then((r) => r.json()).then((rows) => { friendVisits = Array.isArray(rows) ? rows : []; drawVisits(); }).catch(() => {});
// 入口は所持ゲームページの積みゲーの行の右端「👀 見た人 N」（12/31 ユーザー「設定の奥ではなく基本画面から直接」）→ ポップアップ
function drawVisits() {
  const b = document.getElementById("oVisitBtn");
  if (!b || !friendVisits) return;
  b.hidden = false;
  const nv = Object.values(friendVotes).reduce((a, v) => a + v.n, 0);
  b.innerHTML = `👀 <b>${friendVisits.length}</b>人${nv ? `・♥<b>${nv}</b>` : ""}<span class="tgo">›</span>`;
  b.title = "見せる用ページを見た人と、友人の投票";
}
function openVisits() {
  let w = document.getElementById("oVisitW");
  if (!w) { w = document.createElement("div"); w.id = "oVisitW"; w.className = "sheetwrap"; document.body.appendChild(w); }
  const d = (t) => { const x = new Date(t); return `${x.getMonth() + 1}/${x.getDate()} ${x.getHours()}:${String(x.getMinutes()).padStart(2, "0")}`; };
  const vs = friendVisits || [];
  // 友人の投票（1/1 ユーザー「投票だけをまとめた一覧」）：票の多い順。タップで詳細シート
  const voted = ownedGroups().bases.filter((g) => voteTotal(g)).sort((a, b) => voteTotal(b) - voteTotal(a) || (voteOf(b, "play")?.n || 0) - (voteOf(a, "play")?.n || 0));
  w.innerHTML = `<div class="sback" data-a="vx"></div><div class="sheet findsheet" role="dialog" aria-label="見た人と友人の投票">
    <div class="fhead"><h2>👀 見た人 <small class="muted">${vs.length}人</small></h2><button class="sx" data-a="vx" aria-label="閉じる">✕</button></div>
    <div class="vtop"><button type="button" class="chip" data-a="vopen">👁 友人の見え方を開く</button><button type="button" class="chip" data-a="vshare">💬 友人に送る</button></div>
    ${vs.length ? `<ul class="ovisits">${vs.map((v) => `<li><b>${esc(v.name)}</b><span>最後に見た ${d(v.last_seen)}${v.n > 1 ? `・${v.n}日` : ""}</span></li>`).join("")}</ul>` : `<p class="muted">まだ誰も見ていません。⚙ 表示の設定の「友人に見せる」からURLを送れます</p>`}
    <p class="muted">見せる用ページを開いたときに入れてもらったニックネームです（新しく見た順）</p>
    <h3 class="vh">♥ 友人の投票 <small class="muted">${voted.length}件</small></h3>
    ${voted.length ? `<ul class="ovisits ovotes">${voted.map((g, i) => `<li data-vi="${i}"><div><b>${esc(ownedTitle(g).main)}</b>${VOTE_KINDS.filter(([k]) => voteOf(g, k)?.n).map(([k, l]) => { const v = voteOf(g, k); return `<div class="vk">${l} <b>${v.n}</b>${v.names.length ? `　${esc(v.names.join("、"))}${v.names.length < v.n ? " ほか" : ""}` : ""}</div>`; }).join("")}</div><span class="rd">›</span></li>`).join("")}</ul>` : `<p class="muted">まだ投票はありません</p>`}
    <div class="ffoot"><button type="button" class="pill" data-a="vx">閉じる</button></div></div>`;
  w.hidden = false; document.body.classList.add("noscroll");
  w.querySelectorAll("[data-a=vx]").forEach((x) => x.onclick = () => { w.hidden = true; document.body.classList.remove("noscroll"); });
  w.querySelector("[data-a=vopen]").onclick = openFriendPage;
  w.querySelectorAll("[data-vi]").forEach((li) => li.onclick = () => { w.hidden = true; document.body.classList.remove("noscroll"); openSheet(voted[+li.dataset.vi]); });
  w.querySelector("[data-a=vshare]").onclick = (e) => shareFriend(e.currentTarget);
}
const voteBlock = (g) => !voteTotal(g) ? "" : `<div class="svote" title="見せる用ページで友人が押したもの">友人の投票：${VOTE_KINDS.filter(([k]) => voteOf(g, k)?.n).map(([k, l]) => { const v = voteOf(g, k); return `<span>${l} <b>${v.n}</b>${v.names.length ? `（${esc(v.names.join("、"))}${v.names.length < v.n ? " ほか" : ""}）` : ""}</span>`; }).join("")}</div>`;
function sortRows(rows) {
  const num = (f, dir) => (a, b) => { const x = f(oinfo(a.g)), y = f(oinfo(b.g)); return (!x) - (!y) || (x && y ? dir * (y - x) : 0); };
  const by = {
    name: (a, b) => ownedTitle(a.g).main.localeCompare(ownedTitle(b.g).main, "ja"),
    rating: num((i) => i?.rating, 1), heavy: num((i) => i?.weight, 1), light: num((i) => i?.weight, -1),
    short: num((i) => playTime(i), -1), year: num((i) => i?.year, 1),
    mine: (a, b) => (+b.g.rate || 0) - (+a.g.rate || 0),
    votes: (a, b) => voteTotal(b.g) - voteTotal(a.g),
    pgdb: (a, b) => { const x = pgOf(a.g)?.r, y = pgOf(b.g)?.r; return (!x) - (!y) || (x && y ? y - x : 0); },
  }[OS.sort];
  return by ? [...rows].sort(by) : rows;
}
const shortPlayers = (g) => {
  const i = oinfo(g);
  if (g.players) return g.players;
  if (!i?.minp) return "";
  return `${i.minp === i.maxp ? i.minp : `${i.minp}〜${i.maxp}`}人`;
};
const shortTime = (g) => { const i = oinfo(g); if (!i) return ""; return i.minTime && i.maxTime && i.minTime !== i.maxTime ? `${i.minTime}〜${i.maxTime}分` : playTime(i) ? `${playTime(i)}分` : ""; };

// ホームの「所持ゲーム」ボックス：件数・検索・最近の登録・一覧ページへのリンク
function ownedBox(b) {
  const { bases } = ownedGroups();
  const el = boxShell(b, TYPES.owned.title, bases.length);
  const expN = owned.length - bases.length;
  if (expN) el.querySelector(".count").insertAdjacentHTML("afterend", `<span class="count">＋拡張 ${expN}</span>`);
  // 検索はあまり使わないので、ボタンから詳細検索のポップアップを開く（12/14）
  const fb = document.createElement("button");
  fb.className = "chip ghost findbtn"; fb.textContent = "🔍 詳細検索";
  fb.onclick = () => { OS.find = true; location.hash = "#owned"; };
  el.appendChild(fb);
  if (typeof tsumiLine === "function") el.appendChild(tsumiLine()); // 積みゲー集計（tsumi.js）
  if (typeof bringLine === "function") el.appendChild(bringLine()); // 次回持って行く（bring.js）
  // 到着予定（届く時期の順）
  const inc = owned.filter(isIncoming).sort((a, c) => etaKey(a.eta).localeCompare(etaKey(c.eta)));
  if (inc.length) {
    el.insertAdjacentHTML("beforeend", `<div class="lbl2">到着予定（${inc.length}）</div>`);
    for (const g of inc) {
      const img = ownedImg(g), t = ownedTitle(g);
      const r = document.createElement("div");
      r.className = "row incoming"; r.style.cursor = "pointer";
      r.innerHTML = `<div class="thumb" ${img ? `style="background-image:url('${esc(img)}')"` : ""}>${img ? "" : "🎲"}</div>
        <div class="rt"><div class="t">${esc(t.main)}</div><div class="s">${esc(g.eta || "時期未定")}${g.parent ? ` ・ ${esc(g.parent)} の拡張` : ""}</div></div>`;
      r.onclick = () => { OS.sheet = g; OS.edit = false; location.hash = "#owned"; };
      el.appendChild(r);
    }
  }
  const recent = [...bases].sort((a, c) => String(c.added || "").localeCompare(String(a.added || ""))).slice(0, 4);
  if (recent.length) el.insertAdjacentHTML("beforeend", `<div class="lbl2">最近の登録</div>`);
  for (const g of recent) {
    const img = ownedImg(g), t = ownedTitle(g), meta = [shortPlayers(g), shortTime(g)].filter(Boolean).join("・");
    const r = document.createElement("div");
    r.className = "row";
    r.style.cursor = "pointer";
    r.innerHTML = `<div class="thumb" ${img ? `style="background-image:url('${esc(img)}')"` : ""}>${img ? "" : "🎲"}</div>
      <div class="rt"><div class="t">${esc(t.main)}</div><div class="s">${meta ? "👥 " + esc(meta) : ""}${g.from ? `${meta ? " ・ " : ""}${esc(g.from)}` : ""}</div></div>`;
    r.onclick = () => { OS.sheet = g; OS.edit = false; location.hash = "#owned"; };
    el.appendChild(r);
  }
  if (!owned.length) el.insertAdjacentHTML("beforeend", `<div class="empty">まだ登録がありません。一覧ページから追加するか、棚の写真をチャットで送ってもらえればまとめて登録します。</div>`);
  const nSync = syncRows()?.length || 0;
  if (nSync) {
    const sb = document.createElement("button");
    sb.className = "more syncbtn"; sb.textContent = `Claudeに申し送り（${nSync}件）をコピー`;
    sb.title = "画面で追加・変更・削除した内容を、Claude に反映を頼む文章にしてコピー";
    sb.onclick = () => copySync(sb);
    el.appendChild(sb);
  }
  const go = document.createElement("a");
  go.className = "more"; go.href = "#owned"; go.textContent = "一覧を開く（箱絵・検索・絞り込み）→";
  el.appendChild(go);
  return el;
}

// ===== 専用ページ =====
let opageBuilt = false;
function renderOwnedPage() {
  const root = document.getElementById("ownedPage");
  if (!opageBuilt) { buildOwnedPage(root); opageBuilt = true; }
  // 所持ゲーム（#owned）とプレイしたい（#play）は同じ画面。切り替えたら追加フォームを閉じて作り直す
  const mode = page();
  if (OS.mode !== mode) { OS.mode = mode; OS.adding = false; OS.n = Infinity; drawAdd(); }
  drawOwned();
  drawSheet();
}

function buildOwnedPage(root) {
  root.innerHTML = `
    <div class="ohead"><h1>所持ゲーム</h1><span id="oCount" class="muted"></span><button type="button" data-a="sync" class="pill syncbtn osync" title="画面で追加・変更・削除した内容を、Claude に反映を頼む文章にしてコピー（箱絵の高画質化・BGGの詳細取得・機種変更でも消えないように）">Claudeに申し送り</button></div>
    <div class="obar otools"><button id="oAddBtn" class="chip tbtn" title="ゲームを追加">＋追加</button><button id="oFindBtn" class="chip tbtn findbtn" title="名前・人数・時間・重さ・状態・評価・カテゴリー・メカニクスで絞り込む"><span class="ic">🔍 </span>詳細検索</button><button id="oColBtn" class="chip tbtn" title="いま表示しているゲームの箱絵を並べた画像を作る（保存・共有）"><span class="ic">🖼 </span>コラージュ</button>
      <select id="oSort" title="並べ替え">${SORTS.map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select><button id="oIconBtn" class="chip tbtn iconbtn" title="箱絵の上の状態アイコン（未開封・未プレイなど）と★を表示／隠す" aria-label="状態アイコンと★の表示">${ICO('<g><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></g>')}<span class="slash"></span></button><button id="oSetBtn" class="chip tbtn setbtn" title="表示の設定（並べ方・名前の表記・箱の下の人数・時間）" aria-label="表示の設定">⚙</button></div>
    <div class="tsrow" id="oTsRow"><button type="button" id="oTsumiBtn" class="tsmini" title="積みゲー集計：未開封・未訳・未プレイの件数と推移"></button><button type="button" id="oVisitBtn" class="tsvisit" hidden title="見せる用ページを見た人（ニックネーム）"></button></div>
    <div class="tsrow" id="oBrRow"><button type="button" id="oBringBtn" class="tsmini" title="ひよこの杜や友人との会に次回持って行くゲームと、ルール確認の印"></button><button type="button" id="oPickBtn" class="chip">＋ 選ぶ</button></div>
    <div class="ohits"><span id="oHits" class="muted"></span><button id="oSaleBtn" class="chip" hidden title="売却候補の相場と合計額の一覧">💴 相場の一覧</button><button id="oClear" class="chip ghost" hidden>条件をクリア</button></div>
    <div id="oAdd"></div>
    <div id="oList"></div>
    <div id="oSet" class="sheetwrap findwrap" hidden><div class="sback" data-a="setx"></div><div class="sheet findsheet setsheet" role="dialog" aria-label="表示の設定">
      <div class="fhead"><h2>表示の設定</h2><button class="sx" data-a="setx" aria-label="閉じる">✕</button></div>
      <div class="ofilters">
      <div class="frow"><span class="flbl">未所持</span><div class="seg" id="oOwn"><button data-v="all" title="到着予定（まだ届いていない）も出す">表示</button><button data-v="owned" title="到着予定など、まだ持っていないものを一覧とコラージュから外す">除く</button></div></div>
      <div class="frow"><span class="flbl">並べ方</span><div class="seg" id="oView"><button data-v="mosaic" title="すきまなく敷き詰める">▩ モザイク</button><button data-v="pack" title="列ごとに詰めて表示">▦ 詰める</button><button data-v="align" title="箱の大きさごと・同じメーカーを近くに、実際の大きさの比で並べる（形がそろっているか確かめる）">整列</button><button data-v="shelf">棚</button><button data-v="list">☰ リスト</button></div></div>
      <p class="muted setnote">表記・箱の下は、棚・詰める・リストで使います（モザイク・整列は箱絵だけ）</p>
      <div class="frow"><span class="flbl">表記</span><div class="seg" id="oNm">${[["both", "両方"], ["ja", "日本語"], ["en", "English"]].map(([k, l]) => `<button data-v="${k}">${l}</button>`).join("")}</div></div>
      <div class="frow"><span class="flbl">箱の下</span><div class="seg" id="oMeta"><button data-v="on" title="箱の下に人数・時間を出す">人数・時間</button><button data-v="off" title="箱絵だけを敷き詰める">なし</button></div></div>
      </div>
      <div class="ofriendbox"><button type="button" data-a="friend" class="chip ofriend" title="友人に見せる用の一覧（閲覧専用。状態・相場・メモは出ません）のURLを、LINEなどで送る">💬 友人に見せる</button><button type="button" data-a="friendview" class="chip ofriend" title="友人に見えている一覧を自分で開く（見た人には記録されません）">👁 見え方を開く</button></div><p class="muted ofriendnote">いまの並べ方・表記で開く一覧です（状態・相場・メモは出ません）</p>
      <div class="ffoot"><button type="button" class="pill" data-a="setx">閉じる</button></div>
    </div></div>
    <div id="oFind" class="sheetwrap findwrap" hidden><div class="sback" data-a="findx"></div><div class="sheet findsheet" role="dialog" aria-label="詳細検索">
      <div class="fhead"><h2>詳細検索</h2><button class="sx" data-a="findx" aria-label="閉じる">✕</button></div>
      <div class="osearch"><input id="oQ" type="search" placeholder="名前・英語名・メカニクス・カテゴリー・デザイナー・出版社" enterkeyhint="search" autocomplete="off"></div>
      <div class="ofilters">
      <div class="frow"><span class="flbl">人数</span><div class="seg" id="oPl">${[0, 1, 2, 3, 4, 5, 6].map((n) => `<button data-v="${n}">${n ? (n === 6 ? "6+" : n) : "指定なし"}</button>`).join("")}</div>
        <label class="ck"><input type="checkbox" id="oBest">ベスト</label></div>
      <div class="frow"><span class="flbl">時間</span><div class="seg" id="oTime"><button data-v="">指定なし</button>${TIMES.map(([k, l]) => `<button data-v="${k}">${l}</button>`).join("")}</div></div>
      <div class="frow"><span class="flbl">重さ</span><div class="seg" id="oWt"><button data-v="">指定なし</button>${WEIGHTS.map(([k, l]) => `<button data-v="${k}">${l}</button>`).join("")}</div></div>
      <div class="frow"><span class="flbl">状態</span><div class="seg" id="oFlag"><button data-v="">指定なし</button><button data-v="fav">★お気に入り</button>${FLAGS.map(([k, l, ic]) => `<button data-v="${k}">${ic}${l}</button>`).join("")}<button data-v="skew" title="箱絵が斜め・立体の写真かもしれないもの（箱の写真をチャットに送って直す）">箱絵が斜め</button></div></div>
      <div class="frow"><span class="flbl">評価</span><div class="seg" id="oRate"><button data-v="">指定なし</button>${RATES.map(([k, l]) => `<button data-v="${k}">${l}</button>`).join("")}</div></div>
      <div class="frow"><span class="flbl" title="play:game（PGDB）に和訳ルール（ファイル・リンク）があるか。状態の「未訳」と組み合わせると、和訳を探せます">和訳</span><div class="seg" id="oJa"><button data-v="">指定なし</button>${PG_JA.map(([k, l]) => `<button data-v="${k}">${l}</button>`).join("")}</div></div>
      <div class="frow sel"><select id="oCat"></select><select id="oMech"></select></div>
    </div>
      <div class="ffoot"><button type="button" id="oClear2" class="chip ghost">条件をクリア</button><button type="button" id="oFindGo" class="pill" data-a="findx">表示する</button></div>
    </div></div>
    <div class="foot"><button type="button" data-a="sale" title="売却候補に相場を付けた一覧と合計額">💴 売却候補と相場</button><button type="button" data-a="past" title="過去に持っていて手放したゲームの一覧">📦 手放したゲーム</button><button type="button" data-a="req" title="BGGの詳細が取れていないゲームを、チャットで登録を頼むための文章にしてコピー">未登録をコピー</button><button type="button" data-a="exp">書き出し</button><label>読み込み<input type="file" accept=".json" hidden></label></div>
`;
  const $ = (id) => root.querySelector("#" + id);
  const segs = [["oPl", "players", (v) => +v], ["oTime", "time"], ["oWt", "weight"], ["oFlag", "flag"], ["oRate", "rate"], ["oJa", "ja"], ["oView", "view"], ["oNm", null], ["oMeta", "meta"], ["oOwn", "own"]];
  for (const [id, key, conv] of segs) $(id).onclick = (e) => {
    const btn = e.target.closest("button[data-v]");
    if (!btn) return;
    if (id === "oNm") { nameMode = btn.dataset.v; store.set("bgb.ownedname.v2", nameMode); }
    else { OS[key] = conv ? conv(btn.dataset.v) : btn.dataset.v; if (["view", "meta", "sort", "icons", "own"].includes(key)) saveView(); }
    OS.n = Infinity; drawOwned();
  };
  $("oQ").oninput = (e) => { OS.q = e.target.value; OS.n = Infinity; drawOwned(); };
  $("oBest").onchange = (e) => { OS.best = e.target.checked; drawOwned(); };
  $("oCat").onchange = (e) => { OS.cat = e.target.value; drawOwned(); };
  $("oMech").onchange = (e) => { OS.mech = e.target.value; drawOwned(); };
  $("oSort").onchange = (e) => { OS.sort = e.target.value; saveView(); drawOwned(); };
  $("oClear").onclick = $("oClear2").onclick = () => { Object.assign(OS, { q: "", flag: "", players: 0, best: false, time: "", weight: "", cat: "", mech: "", rate: "", ja: "", n: Infinity }); drawOwned(); };
  $("oFindBtn").onclick = () => { OS.find = true; drawOwned(); };
  $("oSetBtn").onclick = () => { OS.set = true; drawOwned(); };
  $("oIconBtn").onclick = () => { OS.icons = OS.icons === "off" ? "on" : "off"; saveView(); drawOwned(); };
  root.querySelectorAll("[data-a=setx]").forEach((b) => b.onclick = () => { OS.set = false; drawOwned(); });
  $("oColBtn").onclick = () => openCollage();
  $("oTsumiBtn").onclick = () => openTsumi();
  $("oVisitBtn").onclick = () => openVisits();
  $("oBringBtn").onclick = () => openBring();
  $("oPickBtn").onclick = () => startPick();
  $("oSaleBtn").onclick = () => openSale();
  root.querySelector("[data-a=sale]").onclick = () => openSale();
  root.querySelector("[data-a=past]").onclick = () => openPast();
  root.querySelectorAll("[data-a=findx]").forEach((b) => b.onclick = () => { OS.find = false; drawOwned(); });
  $("oQ").onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); e.target.blur(); OS.find = false; drawOwned(); } };
  $("oAddBtn").onclick = () => { OS.adding = !OS.adding; drawAdd(); };
  root.querySelector("[data-a=sync]").onclick = (e) => copySync(e.currentTarget);
  root.querySelector("[data-a=friend]").onclick = (e) => shareFriend(e.currentTarget);
  root.querySelector("[data-a=friendview]").onclick = openFriendPage;
  drawVisits();
  root.querySelector("[data-a=req]").onclick = async (e) => {
    const btn = e.currentTarget, txt = unregisteredText();
    if (!txt) { flash(btn, "未登録はありません"); return; }
    try { await navigator.clipboard.writeText(txt); }
    catch {
      const ta = Object.assign(document.createElement("textarea"), { value: txt });
      document.body.append(ta); ta.select(); document.execCommand("copy"); ta.remove();
    }
    flash(btn, `${txt.split("\n").length - 1}件コピーしました`);
  };
  root.querySelector("[data-a=exp]").onclick = () => {
    const blob = new Blob([JSON.stringify({ owned, sleeves: sleeveCat }, null, 1)], { type: "application/json" });
    Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "owned-games.json" }).click();
  };
  root.querySelector(".foot input").onchange = async (e) => {
    try {
      const d = JSON.parse(await e.target.files[0].text()), arr = Array.isArray(d) ? d : d?.owned;
      if (!Array.isArray(arr)) throw 0;
      // 手持ちのスリーブ：同じIDがなければ追加
      for (const x of d.sleeves || []) if (x?.id && !catById(x.id)) sleeveCat.push(x);
      saveCat();
      // 同じ名前のゲームは、こちらにないスリーブ・箱の大きさ・状態・お気に入りだけ写す
      const byName = new Map(owned.map((g) => [g.name, g]));
      for (const x of arr) { const g = byName.get(x?.name); if (g) for (const k of ["sleeves", "box", "flags", "fav"]) if (x[k] && !g[k]) g[k] = x[k]; }
      owned = [...owned, ...arr.filter((g) => g?.name && !byName.has(g.name))];
      saveOwned();
    } catch { alert("読み込めないファイルです"); }
  };
  // 戻る操作で詳細シートを閉じる
  window.addEventListener("popstate", () => { if (OS.sheet && sheetPage()) { OS.sheet = null; OS.edit = false; drawSheet(); } });
  drawAdd();
}
// ===== Claude への申し送り（12/6） =====
// 画面で追加・変更・削除した内容（config/owned.json との違い）を、チャットに貼る文章にする。Claude が config に反映すると、違いは消える
const FLAG_JA = (fs) => (fs || []).map((f) => FLAGS.find(([k]) => k === f)?.[1] || f).join("・") || "なし";
const SYNC_LABEL = { sleeves: "スリーブ", fav: "お気に入り", box: "箱の大きさ", parent: "本体", includes: "メモ", bgg: "BGG", flags: "状態", img: "箱絵", bodoge: "ボードゲーマ", maker: "メーカー", dims: "寸法cm", standalone: "独立拡張", inbox: "箱の中身", related: "関連作品", eta: "届く予定", sale: "相場", rate: "評価", bought: "買った時期", skew: "箱絵の斜め", rec: "おすすめ" };
const ALL_SYNC = () => [...SYNC_FIELDS, ...PERSONAL_FIELDS];
const slvJson = (v) => JSON.stringify((v || []).map(({ name, w, h, n, sid, kind, done }) => ({ name, w, h, n, ...(sid ? { sid } : {}), ...(kind ? { kind } : {}), ...(done ? { done: true } : {}) })));
const syncShow = (f, v) => f === "skew" ? ({ y: "斜め", n: "まっすぐ" }[v] || "自動") : f === "rate" ? (v ? `${v}/10` : "なし") : f === "sleeves" ? (v?.length ? slvJson(v) : "なし") : f === "box" ? ({ L: "大", M: "中", S: "小" }[v] || "自動") : f === "flags" ? FLAG_JA(v) : f === "dims" ? (v || []).join("×") || "なし" : typeof v === "boolean" ? (v ? "はい" : "いいえ") : v || "なし";
function syncRows() {
  if (!ownedCfg) return null;
  const cfg = new Map((ownedCfg.games || []).map((c) => [norm(c.name), c]));
  const rm = new Set((ownedCfg.remove || []).map(norm));
  const rows = [];
  for (const g of owned) {
    const c = cfg.get(okey(g)) || cfg.get(norm(g.name));
    if (!c) {
      rows.push(["追加", [g.name, g.nameEn, g.bgg || "BGG未設定", ...ALL_SYNC().filter((f) => f !== "bgg" && cfgVal(g[f])).map((f) => `${SYNC_LABEL[f]}:${syncShow(f, g[f])}`), g.from && `登録元:${g.from}`].filter(Boolean).join(" / ")]);
      continue;
    }
    const diff = ALL_SYNC().filter((f) => f === "sleeves" ? (g.sleeves?.length ? slvJson(g.sleeves) : "") !== (c.sleeves?.length ? slvJson(c.sleeves) : "") : !fieldSame(f, g[f], c[f])).map((f) => `${SYNC_LABEL[f]}:${syncShow(f, g[f])}${f === "img" && g[f] ? "（高画質に）" : ""}`);
    if (g.name !== c.name) diff.unshift(`名前:${g.name}`);
    if (diff.length) rows.push(["変更", `${c.name}${bggId(g) ? `（BGG ${bggId(g)}）` : ""} → ${diff.join(" / ")}`]);
  }
  // 手持ちのスリーブ：自分で足したもの・在庫やメモ・★を付けたものを config の sleeveCat と比べる
  // 候補（preset）は在庫・★だけ、自分で足したものは全部
  const catPick = (x) => JSON.stringify(Object.fromEntries((x.preset ? ["id", "preset", "stock", "fav", "buy"] : ["id", "brand", "name", "w", "h", "pack", "stock", "note", "buy", "fav", "sz"]).filter((k) => x[k] != null && x[k] !== "").map((k) => [k, x[k]])));
  const cfgCat = new Map((ownedCfg.sleeveCat || []).map((x) => [x.id, catPick(x)]));
  const mineCat = sleeveCat.filter((x) => !x.preset || x.stock != null || x.fav || x.buy || cfgCat.has(x.id));
  for (const x of mineCat) if (cfgCat.get(x.id) !== catPick(x)) rows.push(["手持ち", catPick(x)]);
  // ほしいもの：config/notify.json の wish と比べる（通知の対象に入れる・外す）
  if (wishCfg) {
    const cw = new Set(wishCfg.flatMap((c) => [norm(c.q), c.bgg && bggId(c)]).filter(Boolean));
    for (const w of watch) if (!cw.has(norm(w.q)) && !(w.bgg && cw.has(bggId(w)))) rows.push(["ほしい", [w.q, w.en && w.en !== w.q && `英語名:${w.en}`, w.bgg || "BGG未設定", w.prio && `優先度:${w.prio}`, w.base && `本体:${w.base}`, w.thumb && `箱絵:${w.thumb}`, w.from && `登録元:${w.from}`].filter(Boolean).join(" / ")]);
    // 優先度（1〜5。12/14）が config と違うもの
    for (const w of watch) { const c = wishCfg.find((c) => norm(c.q) === norm(w.q) || (w.bgg && c.bgg && bggId(c) === bggId(w))); if (c && (+w.prio || 0) !== (+c.prio || 0)) rows.push(["ほしい変更", `${c.q} → 優先度:${w.prio || "なし"}`]); }
    const mine = new Set(watch.flatMap((w) => [norm(w.q), w.bgg && bggId(w)]).filter(Boolean));
    for (const c of wishCfg) if (!mine.has(norm(c.q)) && !(c.bgg && mine.has(bggId(c))) && wishGone.has(norm(c.q))) rows.push(["ほしい削除", c.q]);
  }
  // プレイしたい（持っていない）：config/owned.json の play と比べる
  const cp = new Set((ownedCfg.play || []).map((x) => norm(x.name)));
  for (const p of playList) if (!cp.has(okey(p)) && !cp.has(norm(p.name))) rows.push(["プレイ", [p.name, p.bgg || "BGG未設定", p.from && `登録元:${p.from}`].filter(Boolean).join(" / ")]);
  const mineP = new Set(playList.flatMap((p) => [okey(p), norm(p.name)]));
  for (const x of ownedCfg.play || []) { const k = norm(x.name); if (!mineP.has(k) && playGone.has(k)) rows.push(["プレイ削除", x.name]); }
  const present = new Set(owned.flatMap((g) => [okey(g), norm(g.name)]));
  for (const c of ownedCfg.games || []) { const k = norm(c.name); if (ownedGone.has(k) && !present.has(k) && !rm.has(k)) rows.push(["削除", c.name]); }
  if (typeof mapSyncRows === "function") rows.push(...mapSyncRows());
  return rows;
}
function syncText() {
  const rows = syncRows();
  if (!rows?.length) return "";
  const by = (k) => rows.filter((r) => r[0] === k).map((r) => "・" + r[1]);
  return [`bg-board 申し送り（${rows.length}件）`, "画面で変えた内容を config に反映してください（所持ゲームは config/owned.json、箱絵は持っている版のまま高画質に・BGGの詳細も取得。ほしいものは config/notify.json の wish に入れて通知の対象に）。",
    ...[["追加", "■ 画面で追加"], ["変更", "■ 画面で変更"], ["削除", "■ 画面で削除"], ["手持ち", "■ 手持ちのスリーブ（sleeveCat に入れる）"], ["ほしい", "■ ほしいもの（wish に追加・通知の対象に）"], ["ほしい変更", "■ ほしいものの変更（wish の prio を直す）"], ["ほしい削除", "■ ほしいものから削除（wish から外す）"], ["プレイ", "■ プレイしたい・持っていない（owned.json の play に追加）"], ["プレイ削除", "■ プレイしたいから削除（play から外す）"], ["マップ", "■ マップ一覧に個別マップを追加（config/maps.json の maps に src: \"own\" で）"], ["マップ変更", "■ マップ一覧の書き込み（config/maps.json の該当マップの note・act・get・memo）"]].flatMap(([k, h]) => by(k).length ? [h, ...by(k)] : [])].join("\n");
}
// 友人に見せる（12/19。12/20 見出しの行から ⚙ 表示の設定の中へ・いまの表示を URL に）：閲覧専用の share.html のURLを共有シート（LINE など）で送る。共有できない端末はURLをコピー
// share.html は data/share.json（config/owned.json から自動で作る）を読むので、画面だけで追加したものは申し送りの反映後に出る
// 所持ゲームのいまの表示（並べ方・表記・箱の下）を share.html の URL に付ける。share.html にないもの（整列など）はモザイクに。並び順はいつも「新着・おすすめ順」
const friendQuery = () => new URLSearchParams({ view: { mosaic: "mosaic", pack: "pack", shelf: "shelf", list: "list" }[OS.view] || "mosaic", sort: "rec", nm: nameMode, meta: OS.meta === "off" ? "off" : "on" });
const friendUrl = (q) => new URL("share.html", location.href.split(/[?#]/)[0]).href + "?" + q;
// 自分で友人の見え方を開く（12/31 ユーザー「共有ページを自分のアプリから見れるように」）：owner=1 でニックネームを聞かず「見た人」にも記録しない。左上に「← アプリに戻る」
const openFriendPage = () => { const q = friendQuery(); q.set("owner", "1"); location.href = friendUrl(q); };
async function shareFriend(btn) {
  const q = friendQuery();
  const url = friendUrl(q);
  if (navigator.share) { try { await navigator.share({ title: "所持ゲーム一覧", text: "持っているボードゲームの一覧です", url }); return; } catch (e) { if (e?.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(url); }
  catch { const ta = Object.assign(document.createElement("textarea"), { value: url }); document.body.append(ta); ta.select(); document.execCommand("copy"); ta.remove(); }
  flash(btn, "URLをコピーしました。LINEに貼ってください");
}
async function copySync(btn) {
  const txt = syncText();
  if (!txt) { flash(btn, ownedCfg ? "申し送りはありません" : "読み込み中です"); return; }
  try { await navigator.clipboard.writeText(txt); }
  catch { const ta = Object.assign(document.createElement("textarea"), { value: txt }); document.body.append(ta); ta.select(); document.execCommand("copy"); ta.remove(); }
  flash(btn, `${txt.split("\n").filter((l) => l.startsWith("・")).length}件コピーしました。チャットに貼ってください`);
}
// BGGの詳細（owned-info）が取れていないゲームを、チャットに貼る登録依頼の文章にする
function unregisteredText() {
  const rows = owned.filter((g) => !ownedInfo[bggId(g)] && !(g.img && !g.bgg)).map((g) => [
    g.name, g.nameEn, g.bgg || "BGG未設定", g.parent && `本体:${g.parent}`, g.includes && `メモ:${g.includes}`,
    g.flags?.length && `状態:${g.flags.map((f) => FLAGS.find(([k]) => k === f)?.[1] || f).join("・")}`, g.eta && `届く予定:${g.eta}`,
  ].filter(Boolean).join(" / "));
  return rows.length ? `所持ゲームの登録依頼（${rows.length}件）\n${rows.map((r) => "・" + r).join("\n")}` : "";
}
function flash(btn, msg) {
  const old = btn.dataset.label ||= btn.textContent;
  btn.textContent = msg; clearTimeout(btn._t); btn._t = setTimeout(() => (btn.textContent = old), 2500);
}
function saveOwned() { store.set(LS_OWNED, owned); render(); }

function drawAdd() {
  const box = document.getElementById("oAdd");
  document.getElementById("oAddBtn").classList.toggle("on", OS.adding);
  if (!OS.adding) { box.innerHTML = ""; return; }
  if (page() === "play") return drawPlayAdd(box);
  const baseNames = ownedGroups().bases.map((g) => g.name);
  const form = document.createElement("form");
  form.className = "add card";
  form.innerHTML = OS.bulk
    ? `<textarea name="names" rows="6" placeholder="1行に1つずつゲーム名を貼り付け"></textarea><label class="ck"><input type="checkbox" name="inc">全部「到着予定」にする</label><div class="r"><span class="s" style="flex:1;font-size:12px;color:var(--muted)">登録済みの名前は飛ばします</span><button>まとめて追加</button></div>`
    : `<div class="r"><input name="name" placeholder="ゲーム名" required><button>追加</button></div>
      <input name="parent" list="ownedBases" placeholder="拡張のときは本体の名前（任意）"><datalist id="ownedBases">${baseNames.map((n) => `<option value="${esc(n)}">`).join("")}</datalist>
      <input name="bgg" placeholder="BGGのURL（任意）" inputmode="url">
      <div class="r"><label class="ck"><input type="checkbox" name="inc">到着予定</label><input name="eta" placeholder="届く時期（例：2027年3月）" style="flex:1"></div>`;
  form.insertAdjacentHTML("beforeend", `<button type="button" class="linkbtn">${OS.bulk ? "1件ずつ追加に戻す" : "まとめて貼り付けで追加"}</button>`);
  form.querySelector(".linkbtn").onclick = () => { OS.bulk = !OS.bulk; drawAdd(); };
  form.onsubmit = (e) => {
    e.preventDefault();
    const f = new FormData(form);
    const have = new Set(owned.map((g) => norm(g.name)));
    const list = OS.bulk ? String(f.get("names")).split(/\n/).map((x) => x.replace(/^[\s・\-*\d.、)]+/, "").trim()).filter(Boolean) : [f.get("name").trim()];
    const now = new Date().toISOString();
    for (const name of list) {
      if (have.has(norm(name))) continue;
      have.add(norm(name)); ownedGone.delete(norm(name));
      const g = { name, key: norm(name), bgg: OS.bulk ? "" : f.get("bgg").trim(), added: now };
      const parent = OS.bulk ? "" : String(f.get("parent") || "").trim();
      if (parent) g.parent = parent;
      if (f.get("inc")) { g.flags = ["incoming"]; const eta = OS.bulk ? "" : String(f.get("eta") || "").trim(); if (eta) g.eta = eta; }
      owned.unshift(g);
    }
    store.set("bgb.ownedgone.v1", [...ownedGone]); OS.adding = false; OS.bulk = false; drawAdd(); saveOwned();
  };
  box.innerHTML = ""; box.appendChild(form);
}

// 詳細検索で選んでいる条件（短い言葉で）
function findConds() {
  const lbl = (list, k) => list.find((x) => x[0] === k)?.[1];
  return [OS.q.trim() && `「${OS.q.trim()}」`, OS.players && `${OS.players === 6 ? "6人以上" : OS.players + "人"}${OS.best ? "（ベスト）" : ""}`, OS.time && lbl(TIMES, OS.time), OS.weight && lbl(WEIGHTS, OS.weight),
    OS.flag && (OS.flag === "fav" ? "★お気に入り" : OS.flag === "skew" ? "箱絵が斜め" : lbl(FLAGS, OS.flag)), OS.rate && `評価${lbl(RATES, OS.rate)}`, OS.ja && lbl(PG_JA, OS.ja), OS.cat && catJa(OS.cat), OS.mech && mechJa(OS.mech)].filter(Boolean);
}
let lastOwnedRows = [];
function drawOwned() {
  const root = document.getElementById("ownedPage");
  if (!root || !opageBuilt) return;
  const $ = (id) => root.querySelector("#" + id);
  const { bases, kids } = ownedGroups();
  $("oCount").textContent = `${bases.length} 本体${owned.length > bases.length ? `・拡張 ${owned.length - bases.length}` : ""}`;
  $("oFlag").querySelectorAll("button[data-v]").forEach((b) => { const k = b.dataset.v, l = k === "fav" ? "★お気に入り" : k === "skew" ? "箱絵が斜め" : k ? FLAGS.find((x) => x[0] === k).slice(1).reverse().join("") : "指定なし", html = l.includes("<svg"); const n = k === "fav" ? owned.filter((g) => g.fav).length : k === "skew" ? owned.filter(skewArt).length : k ? owned.filter((g) => (g.flags || []).includes(k)).length : 0; if (html) b.innerHTML = n ? `${l} ${n}` : l; else b.textContent = n ? `${l} ${n}` : l; if (k === "skew") b.hidden = !n && OS.flag !== "skew"; });
  // 操作部品の状態
  if ($("oQ").value !== OS.q) $("oQ").value = OS.q;
  const on = (id, v) => $(id).querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.v === String(v)));
  on("oPl", OS.players); on("oTime", OS.time); on("oWt", OS.weight); on("oFlag", OS.flag); on("oRate", OS.rate); on("oJa", OS.ja); on("oView", OS.view); on("oNm", nameMode); on("oMeta", OS.meta); on("oOwn", OS.own);
  $("oIconBtn").classList.toggle("off", OS.icons === "off"); $("oIconBtn").setAttribute("aria-pressed", OS.icons !== "off");
  $("oSet").hidden = !OS.set;
  $("oBest").checked = OS.best; $("oBest").disabled = !OS.players; $("oSort").value = OS.sort;
  // カテゴリー・メカニクスの候補（多い順）
  const count = (f) => { const m = new Map(); for (const g of bases) for (const x of f(oinfo(g)) || []) m.set(x, (m.get(x) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };
  const opts = (list, label, cur, tr) => `<option value="">${label}：すべて</option>` + list.map(([k, n]) => `<option value="${esc(k)}"${k === cur ? " selected" : ""}>${esc(tr(k))}（${n}）</option>`).join("");
  $("oCat").innerHTML = opts(count((i) => i?.categories), "カテゴリー", OS.cat, catJa);
  $("oMech").innerHTML = opts(count((i) => i?.mechanics), "メカニクス", OS.mech, mechJa);
  $("oCat").classList.toggle("on", !!OS.cat); $("oMech").classList.toggle("on", !!OS.mech);
  // 絞り込み
  const terms = OS.q.split(/[\s　]+/).map(norm).filter(Boolean);
  const hit = (g) => { const h = hay(g); return terms.every((t) => h.includes(t)); };
  const PLAY = page() === "play", hasP = (x) => (x.flags || []).includes("play");
  root.querySelector(".ohead h1").textContent = PLAY ? "プレイしたい" : "所持ゲーム";
  root.classList.toggle("playmode", PLAY);
  let rows = PLAY
    // 関連作品（related）・独立拡張は単体で、拡張は本体と一緒に出す（12/17）
    ? [...playList.map((g) => ({ g, kids: [] })), ...bases.flatMap((g) => {
        const ks = kids.get(g) || [], solo = (k) => k.related || isStandalone(k), exps = ks.filter((k) => hasP(k) && !solo(k)), rel = ks.filter((k) => hasP(k) && solo(k));
        return [...(hasP(g) || exps.length ? [{ g, kids: exps }] : []), ...rel.map((k) => ({ g: k, kids: [] }))];
      })]
    : bases.map((g) => ({ g, kids: kids.get(g) || [] }));
  if (PLAY) $("oCount").textContent = `${rows.length}件${playList.length ? `（持っていない ${playList.length}）` : ""}`;
  // 未所持は除く（12/18）：到着予定と、プレイしたいの持っていないもの
  if (OS.own === "owned") rows = rows.filter((r) => !isIncoming(r.g) && !playList.includes(r.g)).map((r) => ({ ...r, kids: r.kids.filter((k) => !isIncoming(k)) }));
  // 箱絵が斜め：拡張だけが斜めのものも本体ごと出して、その拡張を強調（12/20）
  rows = rows.flatMap((r) => passFilters(r.g) ? [r] : OS.flag === "skew" && r.kids.some(skewArt) && passFilters(r.g, true) ? [{ ...r, skewKid: true }] : []);
  if (terms.length) rows = rows.map((r) => ({ ...r, kidHit: !hit(r.g) && r.kids.some(hit) })).filter((r) => hit(r.g) || r.kidHit);
  rows = sortRows(rows);
  lastOwnedRows = rows; // コラージュ（collage.js）が今の表示の順・絞り込みで使う
  const conds = findConds();
  const active = conds.length;
  // 詳細検索（ポップアップ）：開閉・件数・条件の数
  $("oFind").hidden = !OS.find;
  document.body.classList.toggle("noscroll", !!OS.find || !!OS.set || !!OS.sheet || !!OS.col || !!OS.sale || !!OS.bring);
  $("oFindGo").textContent = active ? `${rows.length}件を表示` : "閉じる";
  $("oClear2").hidden = !active;
  $("oFindBtn").innerHTML = `<span class="ic">🔍 </span>詳細検索${active ? `（${active}）` : ""}`;
  $("oFindBtn").classList.toggle("on", !!active);
  $("oHits").textContent = active ? `${rows.length} 件：${conds.join("・")}${OS.flag === "sell" ? ((t, n) => n ? `・目安の合計 約${t.toLocaleString()}円（買取 ${rows.reduce((a, { g }) => a + (typeof g.sale?.buy === "number" ? g.sale.buy : 0), 0).toLocaleString()}円）` : "")(rows.reduce((a, { g }) => a + (typeof g.sale?.est === "number" ? g.sale.est : 0), 0), rows.filter(({ g }) => g.sale).length) : ""}` : "";
  $("oClear").hidden = !active;
  $("oSaleBtn").hidden = OS.flag !== "sell" || page() !== "owned";
  root.querySelector(".ohits").hidden = !active;
  // 積みゲー集計への入口（絞り込み中は件数の行を出すので隠す。tsumi.js）
  $("oTsumiBtn").hidden = PLAY || active;
  $("oTsRow").hidden = PLAY || active;
  // 次回持って行く（bring.js）。プレイしたいのページにも、絞り込み中にも出す（絞り込んでから「選ぶ」を押せるように）
  if (typeof bringSummary === "function") $("oBringBtn").innerHTML = bringSummary();
  if (!$("oTsumiBtn").hidden && typeof tsumiCount === "function") { const c = tsumiCount("b"); $("oTsumiBtn").innerHTML = `📊 積みゲー ${TSUMI_KEYS.map(([, l], i) => `${l} <b>${c[i]}</b>`).join("・")}<span class="tgo">›</span>`; }
  const list = $("oList");
  list.className = ({ pack: "opack", shelf: "ogrid", mosaic: "omosaic", align: "oalign" }[OS.view] || "olist") + (OS.meta === "off" && OS.view !== "list" ? " nometa" : "") + (OS.icons === "off" ? " noicons" : "");
  list.style.gap = ""; list.style.gridTemplateColumns = ""; list.style.gridAutoRows = "";
  list.innerHTML = rows.length ? "" : `<div class="empty">${active ? "条件に合うゲームがありません。" : PLAY ? "まだありません。「＋ 追加」から入れるか、所持ゲームの詳細で「プレイしたい」をタップしてください。" : "まだ登録がありません。「＋ 追加」から登録するか、棚の写真をチャットで送ってください。"}</div>`;
  const shown = rows.slice(0, OS.n);
  if (OS.view === "align" && shown.length) alignLayout(list, shown);
  else if (OS.view === "pack" && shown.length) packLayout(list, shown.map(tile));
  else if (OS.view === "mosaic" && shown.length) mosaicLayout(list, shown.map((r) => OS.exps !== "badge" && r.kids.length ? groupTile(r) : tile(r)));
  else for (const r of shown) list.appendChild(OS.view === "list" ? listRow(r) : tile(r));
  if (rows.length > OS.n) {
    const m = document.createElement("button");
    m.className = "more"; m.textContent = `さらに表示（全 ${rows.length} 件）`;
    m.onclick = () => { OS.n += 60; drawOwned(); };
    list.appendChild(m);
  }
  if (OS.pick) drawPick();   // 次回持って行くを選んでいる間の印（bring.js）
}
// 詰める表示：箱の縦横比に合わせて、いちばん短い列へ順に積む（左上から並ぶ順はおおむね保つ）
// 箱の「長い辺」で大きさを決める：大中小＝大は列幅・中は8割・小は半分／実寸＝長い辺 30cm で列幅（比例）／そろえる＝全部列幅。
// 幅が列の72%以下の箱（小箱・縦長の箱など）は同じ段に2〜3つ並べ、高さをそろえて列幅いっぱいに広げる（すきまを減らす）
let packTiles = [];
function packLayout(list, tiles) {
  if (tiles) packTiles = tiles;
  const meta = OS.meta !== "off", w = list.clientWidth || 360, n = Math.max(3, Math.floor((w + 8) / 128));
  const gap = meta ? 8 : 5, pgap = meta ? 6 : 5, colW = (w - gap * (n - 1)) / n, mh = meta ? 20 : 0;
  list.style.gap = gap + "px";
  const cols = Array.from({ length: n }, () => { const c = document.createElement("div"); c.className = "pcol"; c.style.gap = gap + "px"; return c; });
  const hs = new Array(n).fill(0), last = new Array(n).fill(null);
  const LONG = { L: colW, M: colW * 0.8, S: (colW - pgap) / 2 };
  // 段の高さ：2つ以上なら、高さをそろえて列幅いっぱい（広げすぎ・縮めすぎは抑える）
  const rowH = (row) => {
    const ts = row._t;
    if (ts.length < 2) return ts[0]._w * ts[0]._r;
    const H = (colW - pgap * (ts.length - 1)) / ts.reduce((a, t) => a + 1 / t._r, 0);
    return Math.min(H, Math.max(...ts.map((t) => t._w * t._r)) * 1.35);
  };
  const fitRow = (row) => {
    const H = rowH(row);
    for (const t of row._t) t.style.width = (row._t.length < 2 ? t._w : H / t._r).toFixed(1) + "px";
    return H + mh;
  };
  for (const t of packTiles) {
    const r = Math.min(aspectOf(t.dataset.img), 2.5), sz = OS.boxes === "same" ? "L" : t.dataset.box || "M";
    let long = OS.boxes === "real" ? colW * Math.min(1, (+t.dataset.cm || 24) / 30) : LONG[sz];
    if (OS.boxes === "same") long = colW * Math.max(1, r);
    let tw = r > 1 ? long / r : long;
    tw = Math.min(colW, Math.max(tw, colW * 0.3));
    t._r = r; t._w = tw;
    t.classList.remove("pS", "pM", "pL"); t.classList.add("p" + sz);
    t.classList.toggle("pnarrow", tw < colW * 0.56);
    t.style.width = tw.toFixed(1) + "px";
    if (tw <= colW * 0.72) {
      // 空きのある段：並べたときの自然な幅の合計が列幅の1.45倍以内、3つまで。いちばん低い列を優先
      const fits = (x) => x && x._t.length < 3 && x._t.reduce((a, y) => a + y._w, 0) + tw <= colW * 1.45;
      const open = last.map((x, k) => fits(x) ? k : -1).filter((k) => k >= 0).sort((a, b) => hs[a] - hs[b])[0];
      if (open !== undefined) {
        const row = last[open], before = +row.dataset.h;
        row.appendChild(t); row._t.push(t);
        const h = fitRow(row); row.dataset.h = h; hs[open] += h - before;
        continue;
      }
      const k = hs.indexOf(Math.min(...hs)), row = document.createElement("div");
      row.className = "prow"; row.style.gap = pgap + "px"; row._t = [t]; row.appendChild(t);
      const h = fitRow(row); row.dataset.h = h;
      cols[k].appendChild(row); hs[k] += h + gap; last[k] = row;
      continue;
    }
    const k = hs.indexOf(Math.min(...hs));
    cols[k].appendChild(t); last[k] = null;
    hs[k] += tw * r + mh + gap;
  }
  list.querySelectorAll(".pcol").forEach((c) => c.remove());
  list.prepend(...cols);
}
// 整列：大箱・中箱・小箱の見出しごとに、同じメーカーをひとかたまりにして、箱を実際の大きさの比（cm）で下そろえに並べる。
// 拡張も1つの箱として並べる。寸法がない箱は点線の枠（長い辺 24cm 扱い）。目的：同じシリーズ・メーカーの箱の形がそろっているか確かめる
let alignBoxes = [];
// 画像を読み込んで縦横比が分かったら、箱の向き（縦長・横長）だけ直す（並べ直しはしない）
function alignResize() { for (const b of alignBoxes) { const f = b._face(b._g); b.style.width = (f.w * b._px).toFixed(1) + "px"; b.style.height = (f.h * b._px).toFixed(1) + "px"; } }
function alignLayout(list, rows) {
  alignBoxes = [];
  const { kids } = ownedGroups();
  const items = [];
  for (const r of rows) { items.push(r.g); for (const k of kids.get(r.g) || []) if (!k.inbox) items.push(k); } // 箱の中身は別の箱ではないので並べない
  const w = list.clientWidth || 360;
  const SEC = [["L", "大箱", w / 105], ["M", "中箱", w / 75], ["S", "小箱", w / 55]]; // 1cm あたりの px（大箱30cm≒画面の3割弱）
  for (const [t, label, pxcm] of SEC) {
    const gs = items.filter((g) => boxSize(g).t === t);
    if (!gs.length) continue;
    const byMk = new Map();
    for (const g of gs) { const m = makerOf(g) || "メーカー不明"; if (!byMk.has(m)) byMk.set(m, []); byMk.get(m).push(g); }
    const mks = [...byMk].sort((a, b) => (a[0] === "メーカー不明") - (b[0] === "メーカー不明") || b[1].length - a[1].length || a[0].localeCompare(b[0]));
    const sec = document.createElement("section");
    sec.className = "asec";
    sec.innerHTML = `<h3>${label}<span>${gs.length}</span></h3><div class="amks"></div>`;
    const wrap = sec.lastElementChild;
    for (const [m, arr] of mks) {
      let face = (g) => { const cm = boxSize(g).cm, r = aspectOf(ownedImg(g)); if (!cm) return { w: r > 1 ? 24 / r : 24, h: r > 1 ? 24 : 24 * r, none: true }; const L = Math.max(cm[0], cm[1]), S = Math.min(cm[0], cm[1]); return r > 1.04 ? { w: S, h: L } : r < 0.96 ? { w: L, h: S } : { w: L, h: S }; };
      // BGGの寸法は登録した人によって少しずつ違う（6cm と 6.5cm など）。同じメーカーでいちばん多い面の大きさから 8% 以内なら、それに合わせる
      const raw = face, cnt = new Map();
      for (const g of arr) { const f = raw(g); if (f.none) continue; const k = Math.round(f.w * 2) / 2 + "×" + Math.round(f.h * 2) / 2; cnt.set(k, (cnt.get(k) || 0) + 1); }
      const [mk] = [...cnt].sort((a, b) => b[1] - a[1])[0] || [];
      const [mw, mh] = mk ? mk.split("×").map(Number) : [];
      const near = (a, b) => Math.abs(a - b) / b <= 0.08;
      face = (g) => { const f = raw(g); return mk && !f.none && !g.dims && cnt.get(mk) >= 3 && near(f.w, mw) && near(f.h, mh) ? { w: mw, h: mh } : f; };
      arr.sort((a, b) => { const A = face(a), B = face(b); return B.h - A.h || B.w - A.w || ownedTitle(a).main.localeCompare(ownedTitle(b).main); });
      const c = document.createElement("div");
      c.className = "amk";
      c.innerHTML = `<div class="amkl">${esc(m)}<span>${arr.length}</span></div><div class="abx"></div>`;
      const bx = c.lastElementChild;
      for (const g of arr) {
        const f = face(g), img = ownedImg(g), b = document.createElement("button");
        b.className = "abox" + (f.none ? " nodim" : "");
        b.style.width = (f.w * pxcm).toFixed(1) + "px"; b.style.height = (f.h * pxcm).toFixed(1) + "px";
        b.title = ownedTitle(g).main + (boxSize(g).cm ? `（${cmText(boxSize(g).cm)}）` : "（寸法なし）");
        b.innerHTML = img ? `<img src="${esc(img)}" alt="" loading="lazy" onload="noteAspect(this)">` : `<span class="tname">${esc(ownedTitle(g).main)}</span>`;
        if (g.flags?.length) b.insertAdjacentHTML("beforeend", `<div class="tflags">${flagIcons(g)}</div>`);
        b.onclick = () => openSheet(g);
        b._g = b._bg = g; b._face = face; b._px = pxcm; alignBoxes.push(b);
        bx.appendChild(b);
      }
      wrap.appendChild(c);
    }
    list.appendChild(sec);
  }
}
let packTimer = 0;
const repack = () => { clearTimeout(packTimer); packTimer = setTimeout(() => { const l = document.querySelector("#oList.opack"), m = document.querySelector("#oList.omosaic"); if (l) packLayout(l); if (m) mosaicLayout(m); if (document.querySelector("#oList.oalign")) alignResize(); }, 120); };
// モザイク：細かいマス目（約12px）に、箱の大きさと縦横比に合わせて何マス分かを決め、上から空いている所へ詰める（並ぶ順は多少前後する）。
// 箱絵は切り取らない（マス目に丸めた分だけ、最大1〜2割ほど縦横比を伸び縮みさせて全体を表示）。
// 詰め方：①各箱は「元の大きさ・少し小さく・少し大きく」などの候補のうち、より上に入るものを選ぶ ②残った穴は、隣の箱を広げて埋める
let mosTiles = [];
function mosaicLayout(list, tiles) {
  if (tiles) mosTiles = tiles;
  const w = list.clientWidth || 360, gap = 3, cols = Math.max(40, Math.round(w / 7)), unit = (w - gap * (cols - 1)) / cols, step = unit + gap;
  list.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
  list.style.gridAutoRows = unit.toFixed(2) + "px";
  list.style.gap = gap + "px";
  const px = (n) => n * unit + (n - 1) * gap;
  const occ = [], row = (y) => occ[y] || (occ[y] = new Int16Array(cols).fill(-1));
  const free = (y, x, cw, ch) => { for (let j = 0; j < ch; j++) { const R = row(y + j); for (let i = 0; i < cw; i++) if (R[x + i] >= 0) return false; } return true; };
  const fill = (k, y, x, cw, ch) => { for (let j = 0; j < ch; j++) row(y + j).fill(k, x, x + cw); };
  // 正方形に近い箱は伸び縮みが目立つので、ずれの上限を半分にする
  const distOk = (cw, ch, r, lim) => Math.abs(Math.log(px(ch) / px(cw) / r)) <= (Math.abs(Math.log(r)) < 0.12 ? lim / 2 : lim);
  const big = w / 3; // 大箱の長い辺 ≒ 画面幅の1/3
  let top = 0;
  const rects = [];
  mosTiles.forEach((t, k) => {
    const r0 = Math.min(aspectOf(t.dataset.img), 2.5), sz = OS.boxes === "same" ? "L" : t.dataset.box || "M";
    const long = OS.boxes === "real" ? big * Math.max(0.4, Math.min(1, (+t.dataset.cm || 24) / 30)) : big * { L: 1, M: 0.78, S: 0.55 }[sz];
    let r = r0, W = r0 > 1 ? long / r0 : long, H = r0 > 1 ? long : long * r0;
    // 本体＋拡張のまとまり：本体の大きさはそのままで、拡張の分だけ広げる（画面幅を超えるなら縮める）
    if (t._geo) { const G = t._geo(); r = G.H / G.W; const s = Math.min(1, (w * 0.98) / (W * G.W)); H = W * G.H * s; W = W * G.W * s; }
    // 候補：大きさ ×1・×0.92・×0.85・×1.08、それぞれ幅か高さを1マス増減したもの（縦横比のずれは約6%まで・正方形に近い箱は3%まで。11/30：正方形が横長に見えるとの指摘で 15%→5%、マス目も約12px→約7px に細かく）
    const cands = new Map();
    for (const s of [1, 0.96, 0.92, 0.88, 0.85, 1.04, 1.08]) {
      const cw0 = Math.max(2, Math.round((W * s + gap) / step)), ch0 = Math.max(2, Math.round((H * s + gap) / step));
      for (const [cw, ch] of [[cw0, ch0], [cw0 + 1, ch0], [cw0 - 1, ch0], [cw0, ch0 + 1], [cw0, ch0 - 1]])
        if (cw >= 2 && ch >= 2 && cw <= cols && distOk(cw, ch, r, 0.06)) cands.set(cw + "x" + ch, [cw, ch, s]);
    }
    if (!cands.size) { const cw = Math.min(cols, Math.max(2, Math.round((W + gap) / step))); cands.set("f", [cw, Math.max(2, Math.round((cw * step * r + gap) / step)), 1]); }
    const area0 = W * H;
    let best = null;
    for (const [cw, ch, s] of cands.values()) {
      let pos = null;
      for (let y = top; !pos && y < top + 4000; y++) for (let x = 0; x + cw <= cols; x++) if (free(y, x, cw, ch)) { pos = [y, x]; break; }
      const score = pos[0] + 8 * Math.abs(1 - px(cw) * px(ch) / area0) + 10 * Math.abs(Math.log(px(ch) / px(cw) / r)) + pos[1] / cols * 0.1;
      if (!best || score < best.score) best = { score, y: pos[0], x: pos[1], cw, ch };
    }
    fill(k, best.y, best.x, best.cw, best.ch);
    rects[k] = { y: best.y, x: best.x, cw: best.cw, ch: best.ch, r };
    while (occ[top] && occ[top].every((v) => v >= 0)) top++;
  });
  // 穴埋め：下の端（ガタガタの部分）より上にある空きマスを、隣の箱を広げて埋める（縦横比のずれは約8%まで・正方形に近い箱は4%まで）
  const colBottom = Array.from({ length: cols }, (_, x) => { let y = occ.length - 1; while (y >= 0 && row(y)[x] < 0) y--; return y; });
  const limit = Math.min(...colBottom);
  // 1方向に1マス広げられるか（広げた後の位置と大きさを返す。縦横比は見ない）
  const ext = (q, dir) => {
    let { y, x, cw, ch } = q;
    if (dir === "R") { if (x + cw >= cols) return null; for (let j = 0; j < ch; j++) if (row(y + j)[x + cw] >= 0) return null; cw++; }
    if (dir === "L") { if (x <= 0) return null; for (let j = 0; j < ch; j++) if (row(y + j)[x - 1] >= 0) return null; x--; cw++; }
    if (dir === "D") { for (let i = 0; i < cw; i++) if (row(y + ch)[x + i] >= 0) return null; ch++; }
    if (dir === "U") { if (y <= 0) return null; for (let i = 0; i < cw; i++) if (row(y - 1)[x + i] >= 0) return null; y--; ch++; }
    return { y, x, cw, ch, r: q.r };
  };
  // 穴の方向へ広げる。縦横比がずれすぎるときは、直角の方向にも1マス広げて比率を保つ
  const grow = (k, dir) => {
    const q = rects[k], a = ext(q, dir);
    if (!a) return false;
    let n = distOk(a.cw, a.ch, q.r, 0.08) ? a : null;
    if (!n) for (const d2 of /[RL]/.test(dir) ? ["D", "U"] : ["R", "L"]) {
      const b = ext(a, d2);
      if (b && distOk(b.cw, b.ch, q.r, 0.08)) { n = b; break; }
    }
    if (!n) return false;
    Object.assign(q, n); fill(k, n.y, n.x, n.cw, n.ch); return true;
  };
  for (let pass = 0, changed = true; changed && pass < 10; pass++) {
    changed = false;
    for (let y = 0; y < limit; y++) for (let x = 0; x < cols; x++) {
      if (row(y)[x] >= 0) continue;
      const nb = [[row(y)[x - 1], "R"], [y > 0 ? row(y - 1)[x] : -1, "D"], [row(y)[x + 1], "L"], [row(y + 1)[x], "U"]];
      for (const [k, dir] of nb) if (k >= 0 && grow(k, dir)) { changed = true; break; }
    }
  }
  mosTiles.forEach((t, k) => {
    const q = rects[k];
    t.style.width = ""; t.style.gridColumn = `${q.x + 1} / span ${q.cw}`; t.style.gridRow = `${q.y + 1} / span ${q.ch}`;
    t.classList.toggle("pnarrow", px(q.cw) < 62);
    if (t.parentNode !== list) list.appendChild(t);
  });
}

window.addEventListener("resize", repack);
function noteAspect(img) {
  const u = img.getAttribute("src");
  if (!img.naturalWidth || aspects[u]) return;
  aspects[u] = +(img.naturalHeight / img.naturalWidth).toFixed(3);
  clearTimeout(aspectSave); aspectSave = setTimeout(() => store.set("bgb.aspect.v1", aspects), 1000);
  repack();
}

function openSheet(g) {
  if (OS.pick) return pickTap(g);   // 次回持って行くを選んでいる間（bring.js）
  if (!OS.sheet) history.pushState({ sheet: 1 }, "", location.hash || "#owned");
  OS.sheet = g; OS.edit = false; OS.sleeveEdit = false; OS.memo = false; OS.expN = 8; OS.link = null; drawSheet();
}
function closeSheet() { if (history.state?.sheet) history.back(); else { OS.sheet = null; drawSheet(); } }

function tile({ g, kids, kidHit, skewKid }) {
  const t = document.createElement("button");
  const notOwn = playList.includes(g);
  t.className = "tile" + (isIncoming(g) ? " incoming" : "") + (notOwn ? " notown" : "");
  const img = ownedImg(g), tt = ownedTitle(g), meta = [shortPlayers(g), shortTime(g)].filter(Boolean);
  t.innerHTML = `<div class="tart"><span class="tbox">${img ? `<img src="${esc(img)}" alt="" loading="lazy" onload="noteAspect(this)">` : `<span class="tname">${esc(tt.main)}</span>`}
      ${g.flags?.length ? `<div class="tflags">${flagIcons(g)}</div>` : ""}
      ${g.fav ? `<span class="tfav" title="お気に入り">★</span>` : ""}
      ${kids.length ? `<span class="tbadge${kidHit || skewKid ? " hit" : ""}">＋拡張${kids.length}</span>` : ""}${notOwn ? `<span class="tnotown">持っていない</span>` : ""}</span></div>
    <div class="tov">${meta.length ? meta.map((m, k) => `<span class="ic">${k ? "⏱" : "👥"}</span>${esc(m.replace(/〜/g, "-"))}`).join(" ") : "&nbsp;"}</div>`;
  if (img) t.dataset.img = img;
  const bs = boxSize(g);
  t.dataset.box = bs.t;
  if (bs.cm && !bs.manual) t.dataset.cm = Math.max(bs.cm[0], bs.cm[1]);
  else if (bs.manual) t.dataset.cm = { L: 30, M: 24, S: 13 }[bs.t];
  if (OS.boxes !== "same") t.classList.add("b" + t.dataset.box);
  t.title = tt.main;
  t._bg = g; t.onclick = () => openSheet(g);
  return t;
}
// 本体＋拡張のまとまり（モザイク）：本体の箱絵の横か下に、拡張の箱絵を小さく並べ、同じ台（トレー）に載せて1つのまとまりに見せる
// 位置は本体の幅＝1 の単位。本体が縦長（縦÷横 ≥ 1.15）なら右に縦の列、それ以外は下に横の段
// 独立拡張（単体でも遊べる拡張。例：フロマージュに対するフォルマッジオ、ドミニオンの陰謀）：手動（g.standalone）→ BGG で拡張ではなくゲームとして登録されている
const isStandalone = (g) => g.standalone ?? (!!g.parent && oinfo(g)?.type === "boardgame");
// ss＝独立拡張（単体でも遊べる）の縦横比：本体と同じ高さで本体の横に並べる（11/30）。拡張はその下の段に
function groupGeom(r0, rs, ss = []) {
  const g = 0.035, p = 0.03, side = r0 >= 1.15 && !ss.length;
  const clamp = (a) => Math.min(2.5, Math.max(0.4, a));
  // 「下に段を並べる」形で計算（右に並べるときは縦横を入れ替えて同じ計算をする）
  const below = (A, as, tops = []) => {
    const Wb = 1 + tops.reduce((s, a) => s + g + A / a, 0); // 上の段（本体＋独立拡張）の幅
    const hT = A * 0.42 * Math.min(1, Math.sqrt(6 / Math.max(1, as.length))), rows = []; // 拡張が多い（7個以上）ときは小さくして1段に多く並べる
    let cur = [], sw = 0;
    for (const a of as) { const w = hT / a; if (cur.length && sw + g + w > Wb) { rows.push(cur); cur = []; sw = 0; } sw += (cur.length ? g : 0) + w; cur.push(a); }
    if (cur.length) rows.push(cur);
    const parts = [{ x: 0, y: 0, w: 1, h: A }];
    { let x = 1; for (const a of tops) { x += g; parts.push({ x, y: 0, w: A / a, h: A }); x += A / a; } }
    let y = A;
    for (const row of rows) {
      const inv = row.reduce((s, a) => s + 1 / a, 0), gs = g * (row.length - 1);
      const fillH = (Wb - gs) / inv, nat = hT * inv + gs;
      const h = nat >= 0.7 * Wb ? Math.min(fillH, hT * 1.35) : Math.min(rows.length === 1 ? A * 0.5 : hT, fillH); // 1段だけで少ないときは少し大きく
      const rw = h * inv + gs;
      let x = nat >= 0.7 * Wb ? (Wb - rw) / 2 : 0; y += g; // 少ないときは端（左・上）に寄せる
      for (const a of row) { parts.push({ x, y, w: h / a, h }); x += h / a + g; }
      y += h;
    }
    return { W: Wb, H: y, parts };
  };
  let G;
  if (!side) G = below(r0, rs.map(clamp), ss.map(clamp));
  else {
    const T = below(1 / r0, rs.map((a) => 1 / clamp(a)));
    G = { W: T.H * r0, H: T.W * r0, parts: T.parts.map((q) => ({ x: q.y * r0, y: q.x * r0, w: q.h * r0, h: q.w * r0 })) };
  }
  return { W: G.W + 2 * p, H: G.H + 2 * p, parts: G.parts.map((q) => ({ ...q, x: q.x + p, y: q.y + p })) };
}
function groupTile({ g, kids: kids0, kidHit, skewKid }) {
  const top = (k) => k.related || isStandalone(k); // 関連作品・独立拡張は本体と同じ大きさで横に
  const kids = [...kids0.filter(top), ...kids0.filter((k) => !top(k))], nS = kids0.filter(top).length;
  const t = document.createElement("div");
  t.className = "tile tgroup" + (isIncoming(g) ? " incoming" : "");
  const terms = OS.q.split(/[\s　]+/).map(norm).filter(Boolean);
  const hitK = (k) => (kidHit && terms.every((x) => hay(k).includes(x))) || (skewKid && skewArt(k));
  const art = (x, cls) => { const img = ownedImg(x), tt = ownedTitle(x); return `<button type="button" class="gpart ${cls}" title="${esc(tt.main)}">${img ? `<img src="${esc(img)}" alt="" loading="lazy" onload="noteAspect(this)">` : `<span class="tname">${esc(tt.main)}</span>`}</button>`; };
  t.innerHTML = art(g, "gbase") + kids.map((k) => art(k, "gexp" + (k.inbox ? " inbox" : "") + (isIncoming(k) ? " incoming" : "") + (hitK(k) ? " hit" : ""))).join("");
  const base = t.firstElementChild;
  base.insertAdjacentHTML("beforeend", `${g.flags?.length ? `<div class="tflags">${flagIcons(g)}</div>` : ""}${g.fav ? `<span class="tfav" title="お気に入り">★</span>` : ""}`);
  // 拡張のアイコンは本体と違う状態だけ（同じ印がずらっと並ばないように）
  [...t.children].slice(1).forEach((b, i) => { const fl = (kids[i].flags || []).filter((f) => !(g.flags || []).includes(f)); if (fl.length) b.insertAdjacentHTML("beforeend", `<div class="tflags">${flagIcons({ flags: fl })}</div>`); });
  const parts = [...t.children], all = [g, ...kids];
  parts.forEach((b, i) => { b._bg = all[i]; b.onclick = () => openSheet(all[i]); });
  const img = ownedImg(g);
  if (img) t.dataset.img = img;
  const bs = boxSize(g);
  t.dataset.box = bs.t;
  if (bs.cm && !bs.manual) t.dataset.cm = Math.max(bs.cm[0], bs.cm[1]);
  else if (bs.manual) t.dataset.cm = { L: 30, M: 24, S: 13 }[bs.t];
  t.title = ownedTitle(g).main;
  // 縦横比は呼ぶたびに読み直す（画像を読み込むと分かるため）。位置は％で入れる
  t._geo = () => {
    const as = kids.map((k) => aspectOf(ownedImg(k)));
    const G = groupGeom(Math.min(aspectOf(img), 2.5), as.slice(nS), as.slice(0, nS));
    G.parts.forEach((q, i) => Object.assign(parts[i].style, { left: (q.x / G.W * 100).toFixed(2) + "%", top: (q.y / G.H * 100).toFixed(2) + "%", width: (q.w / G.W * 100).toFixed(2) + "%", height: (q.h / G.H * 100).toFixed(2) + "%" }));
    return G;
  };
  return t;
}
function listRow({ g, kids, kidHit, skewKid }) {
  const r = document.createElement("div");
  r.className = "row";
  const img = ownedImg(g), t = ownedTitle(g), i = oinfo(g);
  const meta = [shortPlayers(g) && "👥 " + shortPlayers(g), shortTime(g) && "⏱ " + shortTime(g), i?.weight && "重さ " + i.weight].filter(Boolean).join("　");
  r.innerHTML = `<div class="thumb" ${img ? `style="background-image:url('${esc(img)}')"` : ""}>${img ? "" : "🎲"}</div><div class="rt">
    <div class="t">${g.fav ? `<span class="favmark">★</span>` : ""}${esc(t.main)}${g.rate ? `<span class="tag rate">評価 ${g.rate}</span>` : ""}${kids.length ? `<span class="tag rel${kidHit || skewKid ? " hit" : ""}">拡張 ${kids.length}</span>` : ""}${g.includes ? `<span class="tag">${esc(g.includes)}</span>` : ""}${flagTags(g)}${(g.flags || []).includes("untranslated") && pgJa(pgOf(g)).any ? `<span class="tag pgja" title="play:game（PGDB）に和訳ルールがあります">和訳あり</span>` : ""}</div>
    ${t.sub ? `<div class="en">${esc(t.sub)}</div>` : ""}<div class="s">${esc(meta || (g.bgg ? "BGGの情報は自動取得のあとに表示" : "BGG未設定"))}</div></div><div class="rd">›</div>`;
  r.style.cursor = "pointer";
  r._bg = g; r.onclick = () => openSheet(g);
  return r;
}

// 詳細シート
// 詳細シートは所持ゲームとスリーブのページで使う（body 直下に置く）
const sheetPage = () => location.hash === "#owned" || location.hash === "#play" || location.hash === "#sleeves";
function drawSheet() {
  if (OS.sale) drawSale(); // 売却候補の一覧から開いたとき、状態の変更を一覧にも映す
  let w = document.getElementById("oSheet");
  if (!w) { w = document.createElement("div"); w.id = "oSheet"; w.className = "sheetwrap"; w.hidden = true; document.body.appendChild(w); }
  const g = OS.sheet;
  const known = g && (owned.includes(g) || playList.includes(g));
  if (!known || !sheetPage()) { w.hidden = true; w.innerHTML = ""; document.body.classList.toggle("noscroll", (!!OS.find || !!OS.set || !!OS.col || !!OS.sale || !!OS.bring) && (page() === "owned" || page() === "play")); if (g && !known) OS.sheet = null; return; }
  if (playList.includes(g)) return drawPlaySheet(w, g);
  const keep = w.querySelector(".sheet")?.scrollTop || 0;
  const { kids, rootOf } = ownedGroups();
  const base = rootOf.get(g) || null, i = oinfo(g), t = ownedTitle(g, base), img = ownedImg(g);
  w.hidden = false; document.body.classList.add("noscroll");
  w.innerHTML = `<div class="sback"></div><div class="sheet" role="dialog">
    <div class="shead"><button class="sx" data-a="close" aria-label="閉じる">✕</button></div>
    <div class="shero">${img ? `<img src="${esc(img)}" alt="">` : `<div class="noimg">${base ? "🧩" : "🎲"}</div>`}
      <div class="sttl"><h2><button class="favbtn${g.fav ? " on" : ""}" data-a="fav" aria-label="お気に入り" title="お気に入り">${g.fav ? "★" : "☆"}</button>${esc(t.main)}</h2>${t.sub ? `<div class="en">${esc(t.sub)}</div>` : ""}
        ${`<button class="recbtn${g.rec ? " on" : ""}" data-a="rec" aria-pressed="${!!g.rec}" title="友人に見せる用ページで先頭に出す（申し送りで反映）">👍 友人におすすめ${g.rec ? "中" : ""}</button>`}
        ${isIncoming(g) || brThere(g) ? "" : `<button class="recbtn${inBring(g) ? " on" : ""}" data-a="bring" aria-pressed="${inBring(g)}" title="次回持って行く一覧（いま選んでいる行き先）に入れる">🎒 次回持って行く（${brToJa()}）${inBring(g) ? "・入れた" : ""}</button>`}
        ${base ? `<button class="plink" data-a="base">本体：${esc(ownedTitle(base).main)} ›</button>` : ""}
        ${isIncoming(g) ? `<div class="etarow">${FLAGS.find((x) => x[0] === "incoming")[2]} 到着予定${g.eta ? `：${esc(g.eta)}` : ""}<button data-a="arrived">届いた</button></div>` : ""}
        <div class="sflags">${FLAGS.map(([k, l, ic]) => `<button class="sflag f-${k}${(g.flags || []).includes(k) ? " on" : ""}" data-flag="${k}" aria-pressed="${(g.flags || []).includes(k)}">${ic}${l}</button>`).join("")}</div>
        <div class="srate" title="自分の評価（タップで付ける・同じ数をもう一度で消す）"><span class="flbl">評価</span><div class="rbtns">${Array.from({ length: 10 }, (_, k) => k + 1).map((n) => `<button data-rate="${n}" class="${+g.rate >= n ? "on" : ""}${+g.rate === n ? " cur" : ""}" aria-label="${n}点">${n}</button>`).join("")}</div><span class="rv">${g.rate ? `${g.rate}<small>/10</small>` : "未評価"}</span></div>
        ${img ? `<div class="srate sskew" title="箱絵が斜め・立体の写真か（自動の判定を手で切り替える）"><span class="flbl">箱絵の斜め</span><div class="seg sm">${[["", `自動（${skewAuto(g) ? "斜め" : "まっすぐ"}）`], ["y", "斜め"], ["n", "まっすぐ"]].map(([v, l]) => `<button type="button" data-skew="${v}" class="${(g.skew || "") === v ? "on" : ""}">${l}</button>`).join("")}</div></div>` : ""}
        ${base ? "" : voteBlock(g)}
        ${saleBlock(g)}
        <div class="stags">${OS.memo ? "" : `<button class="memobtn" data-a="memo">${g.includes ? `<span class="tag">${esc(g.includes)}</span> ✎` : "＋メモ"}</button>`}</div>
        ${OS.memo ? `<form class="memoform"><input name="m" value="${esc(g.includes || "")}" placeholder="例：拡張入り・スリーブ済み"><button>保存</button><button type="button" data-a="memox">やめる</button></form>` : ""}
        <div class="sacts"><button data-a="edit" class="${OS.edit ? "on" : ""}">✎ 編集</button>${g.bgg ? `<a href="${esc(g.bgg)}" target="_blank" rel="noopener">BGG ↗</a>` : ""}${bodogeSlug(g) ? `<a href="https://bodoge.hoobby.net/games/${esc(bodogeSlug(g))}" target="_blank" rel="noopener">ボードゲーマ ↗</a>` : ""}${pgOf(g) ? `<a href="${esc(pgUrl(pgOf(g)))}" target="_blank" rel="noopener">PGDB ↗</a>` : ""}</div></div></div>
    <div class="sbody"></div></div>`;
  const body = w.querySelector(".sbody");
  w.querySelector(".sback").onclick = closeSheet;
  w.querySelector("[data-a=close]").onclick = closeSheet;
  w.querySelector("[data-a=salelist]")?.addEventListener("click", () => { closeSheet(); openSale(); });
  w.querySelector("[data-a=memo]")?.addEventListener("click", () => { OS.memo = true; drawSheet(); w.querySelector(".memoform input").focus(); });
  w.querySelector("[data-a=memox]")?.addEventListener("click", () => { OS.memo = false; drawSheet(); });
  const mf = w.querySelector(".memoform");
  if (mf) mf.onsubmit = (e) => {
    e.preventDefault();
    const v = mf.m.value.trim();
    if (v !== (g.includes || "")) { if (v) g.includes = v; else delete g.includes; g.edited = [...new Set([...(g.edited || []), "includes"])]; }
    OS.memo = false; saveOwned();
  };
  // 自分の評価（1〜10。12/14）。同じ数をもう一度タップで消す
  w.querySelectorAll("[data-rate]").forEach((btn) => btn.onclick = () => {
    const n = +btn.dataset.rate;
    if (+g.rate === n) delete g.rate; else g.rate = n;
    saveOwned();
  });
  // 状態はその場でタップして切り替える（12/6。編集を開かなくてよい）
  w.querySelectorAll("[data-flag]").forEach((btn) => btn.onclick = () => {
    const k = btn.dataset.flag, cur = new Set(g.flags || []);
    if (cur.has(k)) cur.delete(k); else cur.add(k);
    const flags = FLAGS.map(([x]) => x).filter((x) => cur.has(x));
    if (flags.length) g.flags = flags; else delete g.flags;
    if (k === "incoming" && !cur.has(k)) delete g.eta;
    g.edited = [...new Set([...(g.edited || []), "flags"])]; saveOwned();
  });
  // 届いた：到着予定を外して未開封にする
  w.querySelector("[data-a=arrived]")?.addEventListener("click", () => {
    g.flags = [...new Set([...(g.flags || []).filter((f) => f !== "incoming"), "unopened"])];
    delete g.eta; g.arrived = new Date().toISOString();
    g.edited = [...new Set([...(g.edited || []), "flags", "eta"])]; saveOwned();
  });
  // 箱絵の斜め：自動／斜め／まっすぐ（12/20）
  w.querySelectorAll("[data-skew]").forEach((btn) => btn.onclick = () => {
    const v = btn.dataset.skew;
    if (v) g.skew = v; else delete g.skew;
    saveOwned();
  });
  w.querySelector("[data-a=fav]").onclick = () => { g.fav = !g.fav; if (!g.fav) delete g.fav; saveOwned(); };
  w.querySelector("[data-a=bring]")?.addEventListener("click", () => bringToggle(g));
  w.querySelector("[data-a=rec]")?.addEventListener("click", () => { g.rec = !g.rec; if (!g.rec) delete g.rec; saveOwned(); });
  w.querySelector("[data-a=edit]").onclick = () => { OS.edit = !OS.edit; drawSheet(); };
  w.querySelector("[data-a=base]")?.addEventListener("click", () => { OS.sheet = base; OS.edit = false; OS.sleeveEdit = false; drawSheet(); });
  if (OS.edit) body.appendChild(editPanel(g));
  body.appendChild(infoBlock(g, i));
  body.appendChild(pgdbBlock(g, t.main));   // play:game（PGDB）の日本語名・評価・和訳（12/19）
  if (typeof mapBlock === "function") { const mb = mapBlock(g, base); if (mb) body.appendChild(mb); }   // マップ一覧（maps.js。12/18）
  body.appendChild(sleeveBlock(g));
  // 所持している拡張
  // 箱の中身（ビッグボックスなどに入っているもの。g.inbox）は「箱の中身」、別の箱は「所持している拡張」
  const all0 = !base ? kids.get(g) || [] : [];
  for (const [label, mine] of [["関連作品", all0.filter((x) => x.related)], ["箱の中身", all0.filter((x) => x.inbox && !x.related)], ["所持している拡張", all0.filter((x) => !x.inbox && !x.related)]]) {
    if (!mine.length) continue;
    body.insertAdjacentHTML("beforeend", `<div class="lbl">${label}（${mine.length}）</div>`);
    for (const x of mine) {
      const r = document.createElement("div");
      r.className = "xrow"; r.style.cursor = "pointer";
      const xi = ownedImg(x), xt = ownedTitle(x, g);
      r.innerHTML = `<div class="thumb" ${xi ? `style="background-image:url('${esc(xi)}')"` : ""}>${xi ? "" : "🧩"}</div><div class="rt"><div class="t">${esc(xt.main)}${flagTags(x)}${skewArt(x) ? `<span class="tag">箱絵が斜め</span>` : ""}</div>${xt.sub ? `<div class="s">${esc(xt.sub)}</div>` : ""}</div><div class="rd">›</div>`;
      r.onclick = () => { OS.sheet = x; OS.edit = false; OS.sleeveEdit = false; drawSheet(); };
      body.appendChild(r);
    }
  }
  body.appendChild(expBlock(g, base || g, i));
  w.querySelector(".sheet").scrollTop = keep;
}

// 売却候補の相場（12/12）。config の sale：{ est（売れそうな値段の目安・円）, buy（駿河屋の買取・円）, m（メルカリ）, y（ヤフオク）, shop（中古の販売価格など）, note, at（調べた日） }
const yenJa = (n) => n == null || n === "" ? "" : typeof n === "number" ? `${n.toLocaleString()}円` : String(n);
function saleBlock(g) {
  const s = g.sale;
  if (!s || !(g.flags || []).includes("sell")) return "";
  const rows = [["目安", yenJa(s.est)], ["メルカリ", s.m], ["ヤフオク", s.y], ["買取", s.buy != null ? (typeof s.buy === "number" ? `駿河屋 ${yenJa(s.buy)}` : s.buy) : ""], ["中古販売", s.shop], ["メモ", s.note]].filter(([, v]) => v);
  return `<div class="salebox"><div class="salehd">💴 相場${s.at ? `<span>（${esc(s.at)} 調べ）</span>` : ""}${OS.sale ? "" : `<button type="button" class="salego" data-a="salelist">売却候補の一覧 ›</button>`}</div><dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl></div>`;
}

function infoBlock(g, i) {
  const p = document.createElement("div");
  p.className = "sinfo";
  if (!i) { p.innerHTML = `<div class="s">${bggId(g) ? "BGGの情報は次の自動取得のあとに表示されます。" : "BGGのURLを登録すると（✎ 編集から）、人数やメカニクスなどが表示されます。"}</div>`; return p; }
  const who = (arr) => (arr || []).map((n) => `<button class="pchip" data-q="${esc(n)}">${esc(n)}</button>`).join("");
  const facts = [
    i.minp && ["人数", `${i.minp === i.maxp ? i.minp : `${i.minp}〜${i.maxp}`}人${i.best ? `（ベスト ${i.best}人` : ""}${i.rec ? `${i.best ? "・" : "（"}推奨 ${i.rec}人）` : i.best ? "）" : ""}`],
    (i.time || i.minTime) && ["時間", shortTime(g)],
    i.age && ["対象年齢", `${i.age}歳〜`], i.year && ["発売年", `${i.year}年`],
    i.weight && ["重さ", `${i.weight} / 5`], i.rating && ["BGG評価", `${i.rating}${i.rank ? `（${i.rank}位）` : ""}`],
    ((b) => (b.cm || b.manual) && ["箱", [boxLabel(b.t), cmText(b.cm)].filter(Boolean).join("・")])(boxSize(g)),
    skewArt(g) && ["箱絵", g.skew === "y" ? "斜め・立体の写真（手動で指定。箱の写真をチャットに送れば直せます）" : "斜め・立体の写真かもしれません（気になるなら箱の写真をチャットに送って直す）"],
  ].filter(Boolean).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`);
  for (const [k, arr] of [["デザイナー", i.designers], ["アーティスト", i.artists], ["出版社", i.publishers]]) if (arr?.length) facts.push(`<dt>${k}</dt><dd class="pchips">${who(arr)}</dd>`);
  const chips = (arr, kind, tr) => (arr || []).map((x) => `<button class="${kind === "cat" ? "cchip" : "mchip"}" data-${kind}="${esc(x)}">${esc(tr(x))}</button>`).join("");
  p.innerHTML = `<dl>${facts.join("")}</dl>
    ${i.categories?.length ? `<div class="lbl">カテゴリー</div><div class="mechs">${chips(i.categories, "cat", catJa)}</div>` : ""}
    ${i.mechanics?.length ? `<div class="lbl">メカニクス</div><div class="mechs">${chips(i.mechanics, "mech", mechJa)}</div>` : ""}
    ${i.desc && descJa[i.id] ? `<details class="desc" open><summary>説明</summary><p>${esc(descJa[i.id]).replace(/\n/g, "<br>")}</p>
        <details class="desc en"><summary>原文（BGG・英語）</summary><p>${esc(i.desc).replace(/\n/g, "<br>")}</p></details></details>`
      : i.desc ? `<details class="desc"><summary>説明（BGG・英語）</summary><p>${esc(i.desc).replace(/\n/g, "<br>")}</p></details>`
      : i.v < 3 ? `<div class="s">カテゴリー以外の追加情報（出版社・アーティスト・説明）は次の自動取得で入ります。</div>` : ""}`;
  // タップで絞り込み・検索
  const jump = (patch) => { Object.assign(OS, { q: "", flag: "", players: 0, best: false, time: "", weight: "", cat: "", mech: "", ja: "", n: Infinity }, patch); closeSheet(); drawOwned(); window.scrollTo(0, 0); };
  p.querySelectorAll("[data-cat]").forEach((b) => b.onclick = () => jump({ cat: b.dataset.cat }));
  p.querySelectorAll("[data-mech]").forEach((b) => b.onclick = () => jump({ mech: b.dataset.mech }));
  p.querySelectorAll("[data-q]").forEach((b) => b.onclick = () => jump({ q: b.dataset.q }));
  return p;
}

// BGGの拡張一覧（＋所持で追加。名前だけで登録済みの拡張があれば、同じものとして紐づけもできる）
function expBlock(g, base, i) {
  const p = document.createElement("div");
  const exps = (i?.expansions || []).filter((e) => !/fan expansion/i.test(e.name))
    .sort((a, c) => /promo/i.test(a.name) - /promo/i.test(c.name) || (expInfo[c.id]?.year || 0) - (expInfo[a.id]?.year || 0));
  if (!exps.length) return p;
  const ids = new Set(owned.map(bggId).filter(Boolean));
  const names = new Set(owned.flatMap((o) => [norm(o.name), norm(enName(o))]).filter(Boolean));
  const kidsNoId = (ownedGroups().kids.get(base) || []).filter((x) => !bggId(x));
  p.innerHTML = `<div class="lbl">BGGの拡張一覧（${exps.length}件）</div>`;
  for (const e of exps.slice(0, OS.expN)) {
    const x = expInfo[e.id] || {};
    const have = ids.has(e.id) || names.has(norm(e.name));
    const r = document.createElement("div");
    r.className = "xrow";
    r.innerHTML = `<div class="thumb" ${x.thumb ? `style="background-image:url('${esc(hq(x.thumb))}')"` : ""}>${x.thumb ? "" : "🧩"}</div>
      <a class="rt" href="https://boardgamegeek.com/boardgameexpansion/${e.id}" target="_blank" rel="noopener"><div class="t">${esc(e.name)}</div><div class="s">${x.year ? x.year + "年" : ""}</div></a>
      ${have ? `<span class="tag">所持</span>` : `${inWish(e.id) ? `<a class="tag wishtag" href="#wish">ほしい</a>` : `<button class="addx" data-w="1" title="ほしいもの（購入検討）へ。新しい情報をプッシュ通知">＋ほしい</button>`}${isBigBox(base) ? `<button class="addx" data-in="1" title="この箱の中に入っている">＋中身</button>` : ""}<button class="addx">＋所持</button>`}`;
    p.appendChild(r);
    if (OS.link === e.id) {
      const c = document.createElement("div");
      c.className = "linkask";
      c.innerHTML = `<div class="s">名前だけで登録済みの拡張と同じものですか？</div>${kidsNoId.map((k, n) => `<button data-n="${n}">「${esc(ownedTitle(k, base).main)}」と同じ</button>`).join("")}<button data-new="1">新しく追加</button>`;
      c.querySelectorAll("[data-n]").forEach((b) => b.onclick = () => {
        const k = kidsNoId[+b.dataset.n];
        k.bgg = `https://boardgamegeek.com/boardgameexpansion/${e.id}`; k.nameEn ||= e.name; k.edited = [...new Set([...(k.edited || []), "bgg"])];
        OS.link = null; saveOwned();
      });
      c.querySelector("[data-new]").onclick = () => addExp(e, base);
      p.appendChild(c);
    }
    r.querySelectorAll(".addx").forEach((b) => b.addEventListener("click", () => { if (b.dataset.w) { wishAdd({ q: e.name, en: e.name, bgg: `https://boardgamegeek.com/boardgameexpansion/${e.id}`, base: base.name, ...(x.thumb ? { thumb: x.thumb } : {}), from: "拡張一覧から" }); return drawSheet(); } if (b.dataset.in) return addExp(e, base, true); if (kidsNoId.length) { OS.link = OS.link === e.id ? null : e.id; drawSheet(); } else addExp(e, base); }));
  }
  if (exps.length > OS.expN) {
    const m = document.createElement("button");
    m.className = "more"; m.textContent = `拡張をさらに表示（全 ${exps.length} 件）`;
    m.onclick = () => { OS.expN += 20; drawSheet(); };
    p.appendChild(m);
  }
  return p;
}
// ビッグボックス・アニバーサリーボックスなど（中に基本や拡張がまとめて入っている箱）：BGGの拡張一覧に「＋中身」を出す
const isBigBox = (g) => g.bigbox ?? /ビッグボックス|アニバーサリー|メガボックス|big ?box|mega ?box|anniversary/i.test(`${g.name} ${g.includes || ""}`);
function addExp(e, base, inbox = false) {
  owned.unshift({ name: e.name, nameEn: e.name, key: norm(e.name), bgg: `https://boardgamegeek.com/boardgameexpansion/${e.id}`, parent: base.name, ...(inbox ? { inbox: true } : {}), from: "拡張一覧から追加", added: new Date().toISOString() });
  ownedGone.delete(norm(e.name)); store.set("bgb.ownedgone.v1", [...ownedGone]); OS.link = null; saveOwned();
}

// 編集パネル：名前・英語名・本体・人数・同梱メモ・BGG・箱絵の選択・削除
function editPanel(g) {
  const i = oinfo(g);
  const p = document.createElement("form");
  p.className = "add oedit";
  const baseNames = ownedGroups().bases.map((x) => x.name).filter((n) => n !== g.name);
  const choices = [];
  if (i?.thumb) choices.push({ thumb: i.thumb, label: "BGG標準" });
  for (const v of i?.versions || []) choices.push({ thumb: v.thumb, label: [v.lang, v.year].filter(Boolean).join(" ") || v.name });
  const auto = art(g.name);
  if (auto && !choices.some((c) => c.thumb === auto)) choices.push({ thumb: auto, label: "自動" });
  let pick = g.img || "";
  p.innerHTML = `<label>日本語名<input name="name" value="${esc(g.name)}"></label>
    <label>英語名<input name="nameEn" value="${esc(g.nameEn || "")}" placeholder="${esc(i?.en || "BGGから自動で入ります")}"></label>
    <div class="r"><label>本体（拡張のとき）<input name="parent" list="ownedBases2" value="${esc(g.parent || "")}"></label>
      <label>人数・時間<input name="players" value="${esc(g.players || "")}" placeholder="${esc(playersText({ ...g, players: "" }) || "例：2〜4人・45分")}"></label></div>
    <datalist id="ownedBases2">${baseNames.map((n) => `<option value="${esc(n)}">`).join("")}</datalist>
    <label>箱の寸法 cm（BGGの寸法が実物と違うとき。例：11×6.5×3.5。空ならBGG）<input name="dims" value="${esc(g.dims ? g.dims.join("×") : "")}" placeholder="${esc((oinfo(g)?.box || []).join("×"))}" inputmode="decimal"></label>
    <label>箱の大きさ（大中小の表示用）<select name="box"><option value="">自動（${(({ auto, cm }) => boxLabel(auto) + (cm ? `・BGG ${cmText(cm)}` : "・寸法なし"))(boxSize({ ...g, box: "" }))}）</option>${BOXES.map(([k, l]) => `<option value="${k}"${g.box === k ? " selected" : ""}>${l}</option>`).join("")}</select></label>
    <div class="lbl">状態</div><div class="flagck">${FLAGS.map(([k, l, ic]) => `<label><input type="checkbox" name="flag_${k}"${(g.flags || []).includes(k) ? " checked" : ""}>${ic}${l}</label>`).join("")}</div>
    <label>届く予定（到着予定のとき。例：2027年3月・クラファン）<input name="eta" value="${esc(g.eta || "")}" placeholder="時期やメモ"></label>
    ${g.parent ? `<label><input type="checkbox" name="related"${g.related ? " checked" : ""}>関連作品（同じシリーズの別のゲーム。混ぜては遊ばない。本体と同じ大きさで並べる）</label>` : ""}
    ${g.parent ? `<label><input type="checkbox" name="inbox"${g.inbox ? " checked" : ""}>箱の中身（ビッグボックスなどの中に入っている。整列には出さない）</label>` : ""}
    ${g.parent ? `<label><input type="checkbox" name="standalone"${isStandalone(g) ? " checked" : ""}>独立拡張（単体でも遊べる。まとまりで本体と同じ大きさ）</label>` : ""}
    <label>買った時期（コラージュの「買った年」に使う。例：2026、2026-03）<input name="bought" value="${esc(g.bought || "")}" placeholder="例：2026-03" inputmode="numeric"></label>
    <label>メモ（名前の後ろに表示）<input name="includes" value="${esc(g.includes || "")}" placeholder="例：拡張入り・スリーブ済み"></label>
    <label>登録元<input name="from" value="${esc(g.from || "")}" placeholder="例：写真 11/26"></label>
    <label>BGGのURL<input name="bgg" value="${esc(g.bgg || "")}" inputmode="url" placeholder="https://boardgamegeek.com/boardgame/…"></label>
    <label>メーカー（整列表示のまとまり。空なら自動：${esc(makerOf({ ...g, maker: "" }) || "不明")}）<input name="maker" value="${esc(g.maker || "")}" placeholder="例：Oink Games"></label>
    <label>ボードゲーマのURL（BGGにないとき）<input name="bodoge" value="${esc(g.bodoge || "")}" inputmode="url" placeholder="https://bodoge.hoobby.net/games/…"></label>
    <div class="lbl">箱絵${choices.length ? "（タップで選択）" : ""}</div>
    <div class="arts">${choices.map((c) => `<button type="button" class="art${pick === c.thumb || (!pick && c.label === "BGG標準") ? " on" : ""}" data-t="${esc(c.thumb)}" style="background-image:url('${esc(c.thumb)}')"><span>${esc(c.label)}</span></button>`).join("")}
      ${!choices.length ? `<div class="s" style="font-size:12px;color:var(--muted)">${bggId(g) ? "BGGから候補を取得中です（次の自動取得のあと表示されます）" : "BGGのURLを入れると、版ごとの箱絵から選べるようになります"}</div>` : ""}</div>
    <input name="img" value="${esc(choices.some((c) => c.thumb === pick) ? "" : pick)}" inputmode="url" placeholder="画像のURLを直接指定（BGGにない版など）">
    <div class="r"><button type="button" class="ghostbtn" data-a="del">削除</button><span style="flex:1"></span><button type="button" class="ghostbtn" data-a="close">閉じる</button><button>保存</button></div>`;
  p.querySelectorAll(".art").forEach((x) => x.onclick = () => {
    pick = x.dataset.t; p.querySelectorAll(".art").forEach((y) => y.classList.toggle("on", y === x)); p.img.value = "";
  });
  p.querySelector("[data-a=close]").onclick = () => { OS.edit = false; drawSheet(); };
  p.querySelector("[data-a=del]").onclick = () => {
    if (!confirm(`「${g.name}」を削除しますか？`)) return;
    ownedGone.add(okey(g)); ownedGone.add(norm(g.name)); store.set("bgb.ownedgone.v1", [...ownedGone]);
    owned = owned.filter((x) => x !== g); closeSheet(); saveOwned();
  };
  p.onsubmit = (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(p));
    const edited = new Set(g.edited || []);
    const oldName = g.name;
    g.key ||= norm(oldName);
    if (f.name.trim() && f.name.trim() !== oldName) {
      g.name = f.name.trim();
      for (const x of owned) if (x.parent && norm(x.parent) === norm(oldName)) x.parent = g.name;   // 拡張の紐づけも付け替え
    }
    for (const k of ["nameEn", "players", "parent", "includes", "bgg", "bodoge", "from", "maker", "eta"]) {
      const v = f[k].trim();
      if (v !== (g[k] || "")) { if (v) g[k] = v; else delete g[k]; if (["parent", "includes", "bgg", "bodoge", "maker", "eta"].includes(k)) edited.add(k); }
    }
    { const m = /^(\d{4})(?:\D+(\d{1,2}))?/.exec(String(f.bought || "").trim()), v = m ? m[1] + (m[2] ? "-" + m[2].padStart(2, "0") : "") : ""; if (v !== (g.bought || "")) { if (v) g.bought = v; else delete g.bought; } }
    if (f.box !== (g.box || "")) { if (f.box) g.box = f.box; else delete g.box; }
    if (g.parent && !!f.related !== !!g.related) { g.related = !!f.related; edited.add("related"); }
    if (g.parent && !!f.inbox !== !!g.inbox) { if (f.inbox) g.inbox = true; else g.inbox = false; edited.add("inbox"); }
    if (g.parent && !!f.standalone !== isStandalone(g)) { g.standalone = !!f.standalone; edited.add("standalone"); }
    { const d = String(f.dims || "").split(/[×xX*＊,\s]+/).map((x) => parseFloat(x.replace(/[^\d.]/g, ""))).filter((x) => x > 0); if (d.length >= 2) { g.dims = d.slice(0, 3); edited.add("dims"); } else if (g.dims && !f.dims) { delete g.dims; edited.add("dims"); } }
    const flags = FLAGS.map(([k]) => k).filter((k) => f["flag_" + k]);
    if (flags.join() !== (g.flags || []).join()) { if (flags.length) g.flags = flags; else delete g.flags; edited.add("flags"); }
    const img = f.img.trim() || (pick && pick !== i?.thumb ? pick : "");
    if (img !== (g.img || "")) { if (img) g.img = img; else delete g.img; edited.add("img"); }
    g.edited = [...edited];
    OS.edit = false; saveOwned();
  };
  return p;
}

// ===== スリーブ =====
// BGGの版ごとのカード（日本語版を先頭に）
function bggSleeveSets(g) {
  const sets = sleeveInfo[bggId(g)]?.sets || [];
  return [...sets].sort((a, b) => /japan|日本/i.test(b.name) - /japan|日本/i.test(a.name) || a.addon - b.addon);
}
// 版のカードを読み込むとき、手持ちのスリーブから合うものを選んでおく
const setCards = (set) => (set?.cards || []).map((c) => ({ name: c.name, w: c.w, h: c.h, n: c.n, sid: suggest(c)?.id }));
const slvLine = (r) => {
  const cat = catById(r.sid), pk = packsText(r.n, cat);
  return `${r.done ? "✓ " : ""}${esc(slvName(r) || (r.done ? "スリーブ済み" : "スリーブ未定"))}${pk ? `・${pk}` : ""}${cat && fitOf(cat, r) === "ゆるめ" ? "（ゆるめ）" : ""}${cat && !fitOf(cat, r) ? "（サイズ違い？）" : ""}`;
};

// 詳細シートのスリーブ欄：登録済みの一覧と編集（BGGのデータがあれば版を選んで読み込み）
function sleeveBlock(g) {
  const p = document.createElement("div");
  p.className = "sleeves";
  const sets = bggSleeveSets(g);
  const list = g.sleeves || [], bgg = setCards(sets[0]);
  const total = list.reduce((a, s) => a + (+s.n || 0), 0), done = list.filter((s) => s.done).reduce((a, s) => a + (+s.n || 0), 0);
  p.innerHTML = `<div class="lbl">スリーブ${list.length ? `（${total}枚${done ? done === total ? "・すべてスリーブ済み" : `・${done}枚スリーブ済み` : ""}）` : ""}<button class="mini" data-a="sedit">${OS.sleeveEdit ? "やめる" : list.length ? "✎ 編集" : "＋ 登録"}</button></div>`;
  if (!OS.sleeveEdit) {
    for (const s of list) p.insertAdjacentHTML("beforeend", `<div class="srow${s.done ? " done" : ""}"><span class="sz">${s.w ? esc(sizeKey(s)) + "<small>mm</small>" : "サイズ未入力"}</span>
      <span class="sn">${esc(s.name || "カード")}${sizeName(sizeKey(s)) ? `<small>${esc(sizeName(sizeKey(s)))}</small>` : ""}</span><span class="sc">${s.n ? `${s.n}枚` : ""}</span>
      <span class="sk">${slvImg(catById(s.sid), "simg xs")}${slvLine(s)}</span></div>`);
    if (!list.length && bgg.length) p.insertAdjacentHTML("beforeend", `<div class="s">BGGのデータ${sets.length > 1 ? `（${sets.length}版。${esc(sets[0].name)} ほか）` : sets[0].name ? `（${esc(sets[0].name)}）` : ""}：${bgg.map((s) => `${esc(s.name || "カード")} ${sizeKey(s)}mm ${s.n || "?"}枚${s.sid ? ` → ${esc(catById(s.sid).name)} ${packsText(s.n, catById(s.sid))}` : ""}`).join("、")}<br>「＋ 登録」で取り込めます。</div>`);
    else if (!list.length) p.insertAdjacentHTML("beforeend", `<div class="s">カードのサイズと枚数、使うスリーブを記録できます。</div>`);
    p.querySelector("[data-a=sedit]").onclick = () => { OS.sleeveEdit = true; drawSheet(); };
    return p;
  }
  // 編集フォーム
  let rows = (list.length ? list : bgg.length ? bgg : [{}]).map((s) => ({ ...s }));
  const f = document.createElement("form");
  f.className = "add sform";
  const opts = (r) => {
    const fit = sleeveCat.map((x) => [x, fitOf(x, r)]).sort((a, b) => !!b[1] - !!a[1]);
    const other = !r.sid && r.kind;
    return `<option value="">スリーブ未定</option>${fit.map(([x, ft]) => `<option value="${esc(x.id)}"${r.sid === x.id ? " selected" : ""}>${ft ? (ft === "ぴったり" ? "◎ " : "○ ") : ""}${esc(x.name)}（${x.w}×${x.h}${x.stock ? `・在庫${x.stock}` : ""}）</option>`).join("")}
      <option value="_other"${other ? " selected" : ""}>その他（名前を入力）</option>`;
  };
  const draw = () => {
    f.innerHTML = `${sets.length ? `<div class="r bggset"><select name="set">${sets.map((x, k) => `<option value="${k}">${esc(x.name || "版の名前なし")}（${x.cards.reduce((a, c) => a + c.n, 0)}枚）</option>`).join("")}</select><button type="button" class="ghostbtn" data-a="bgg">${list.length ? "この版で置き換え" : "この版を読み込む"}</button></div>` : ""}
      ${rows.map((s, k) => `<div class="sedit" data-k="${k}">
        <div class="r"><input name="name" value="${esc(s.name || "")}" placeholder="カードの名前（例：メインデッキ）"><button type="button" class="ghostbtn" data-del="${k}" title="この行を消す">✕</button></div>
        <div class="r"><input name="size" value="${s.w ? esc(sizeKey(s)) : ""}" list="slvSizes" placeholder="サイズ mm（例：63.5×88）" inputmode="decimal"><input name="n" value="${esc(s.n || "")}" placeholder="枚数" inputmode="numeric" class="num"></div>
        <div class="r"><select name="sid">${opts(s)}</select><label class="ck"><input type="checkbox" name="done"${s.done ? " checked" : ""}>済み</label></div>
        <input name="kind" value="${esc(s.sid ? "" : s.kind || "")}" placeholder="スリーブの名前（例：Mayday スタンダード）"${!s.sid && s.kind ? "" : " hidden"}></div>`).join("")}
      <datalist id="slvSizes">${SLEEVE_SIZES.map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</datalist>
      ${sleeveCat.length ? "" : `<div class="s">◎○は手持ちのスリーブで合うもの。ページ下の「スリーブ」→「手持ち」で、よく使うスリーブを登録すると選べます。</div>`}
      <div class="r"><button type="button" class="ghostbtn" data-a="add">＋ 行を追加</button><span style="flex:1"></span><button>保存</button></div>`;
    f.querySelector("[data-a=add]").onclick = () => { rows = read(); rows.push({}); draw(); };
    f.querySelector("[data-a=bgg]")?.addEventListener("click", () => { const k = +f.querySelector("[name=set]").value; rows = setCards(sets[k]); if (!rows.length) rows.push({}); draw(); f.querySelector("[name=set]").value = k; });
    f.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => { rows = read(); rows.splice(+b.dataset.del, 1); if (!rows.length) rows.push({}); draw(); });
    f.querySelectorAll("[name=sid]").forEach((sel) => sel.onchange = () => { const k = sel.closest(".sedit").querySelector("[name=kind]"); k.hidden = sel.value !== "_other"; if (!k.hidden) k.focus(); });
    // サイズを入れたら、未定の行に合うスリーブを選ぶ
    f.querySelectorAll("[name=size]").forEach((inp) => inp.onchange = () => {
      const sel = inp.closest(".sedit").querySelector("[name=sid]"), sz = parseSize(inp.value);
      const x = sz && !sel.value && suggest({ w: sz[0], h: sz[1] });
      if (x) sel.value = x.id;
    });
  };
  const read = () => [...f.querySelectorAll(".sedit")].map((d) => {
    const v = (n) => d.querySelector(`[name=${n}]`);
    const sz = parseSize(v("size").value), sid = v("sid").value;
    const o = { name: v("name").value.trim(), n: parseInt(v("n").value.replace(/[^\d]/g, "")) || 0, done: v("done").checked };
    if (sz) [o.w, o.h] = sz;
    if (sid === "_other") o.kind = v("kind").value.trim();
    else if (sid) { o.sid = sid; o.kind = catById(sid)?.name || ""; }   // 名前も残す（手持ちから消しても分かるように）
    return o;
  });
  f.onsubmit = (e) => {
    e.preventDefault();
    const out = read().filter((s) => s.w || s.name || s.n || s.kind).map((s) => Object.fromEntries(Object.entries(s).filter(([, x]) => x !== "" && x !== 0 && x !== false && x != null)));
    if (out.some((s) => !s.w) && !confirm("サイズが入っていない行があります。このまま保存しますか？")) return;
    if (out.length) g.sleeves = out; else delete g.sleeves;
    OS.sleeveEdit = false; saveOwned();
  };
  draw();
  p.querySelector("[data-a=sedit]").onclick = () => { OS.sleeveEdit = false; drawSheet(); };
  p.appendChild(f);
  return p;
}

// ===== スリーブのページ（#sleeves）：手持ち／ゲーム別／集計 =====
let spageBuilt = false;
function renderSleevePage() {
  const root = document.getElementById("sleevePage");
  if (!spageBuilt) {
    root.innerHTML = `<div class="ohead"><h1>スリーブ</h1><span id="sCount" class="muted"></span></div>
      <div class="seg" id="slvTab"><button data-v="cat">手持ち</button><button data-v="games">ゲーム別</button><button data-v="sum">集計</button></div>
      <div class="card ssum spage" id="slvBody"></div>`;
    root.querySelectorAll("#slvTab button").forEach((b) => b.onclick = () => { OS.slvTab = b.dataset.v; OS.slvOpen = null; drawSleeveSum(); window.scrollTo(0, 0); });
    spageBuilt = true;
  }
  drawSleeveSum();
  drawSheet();
}
function drawSleeveSum() {
  const root = document.getElementById("sleevePage");
  if (!root || !spageBuilt || location.hash !== "#sleeves") return;
  const reg = owned.filter((g) => g.sleeves?.length);
  root.querySelector("#sCount").textContent = `手持ち ${sleeveCat.length}種類・登録 ${reg.length}ゲーム`;
  root.querySelectorAll("#slvTab button").forEach((b) => b.classList.toggle("on", b.dataset.v === OS.slvTab));
  const body = root.querySelector("#slvBody");
  if (OS.slvTab === "sum") sleeveTotals(body); else if (OS.slvTab === "games") sleeveGames(body); else sleeveCatalog(body);
  body.querySelectorAll("[data-g]").forEach((b) => b.onclick = () => openSheet(owned[+b.dataset.g]));
}

// ゲーム別：名前で探して、どのスリーブを何枚使っているか（破れたときの確認・開封時の準備）
function sleeveGames(body) {
  const q = norm(OS.slvQ || "");
  const st = (g) => { const l = g.sleeves || []; return !l.length ? (bggSleeveSets(g).length ? "bgg" : "none") : l.every((r) => r.done) ? "done" : "todo"; };
  const FILTERS = [["all", "すべて"], ["todo", "未スリーブあり"], ["done", "スリーブ済み"], ["bgg", "未登録（BGGにデータあり）"]];
  const cnt = Object.fromEntries(FILTERS.map(([k]) => [k, 0]));
  for (const g of owned) { const s = st(g); if (s !== "none") cnt.all++; if (cnt[s] !== undefined && s !== "all") cnt[s]++; }
  let list = owned.filter((g) => !q || hay(g).includes(q));
  if (!q) list = list.filter((g) => OS.slvGf === "all" ? st(g) !== "none" : st(g) === OS.slvGf);
  list.sort((a, b) => ownedTitle(a).main.localeCompare(ownedTitle(b).main, "ja"));
  body.innerHTML = `<div class="osearch"><input id="sQ" type="search" placeholder="ゲーム名・スリーブ名で探す" value="${esc(OS.slvQ || "")}" autocomplete="off"></div>
    ${q ? "" : `<div class="seg sm sfil">${FILTERS.map(([k, l]) => `<button data-f="${k}" class="${OS.slvGf === k ? "on" : ""}">${l} ${cnt[k]}</button>`).join("")}</div>`}
    <div class="sgl">${list.slice(0, 200).map((g) => {
      const rows = g.sleeves || [], s = st(g);
      const sub = rows.length ? rows.map((r) => `<div class="sgr${r.done ? " done" : ""}"><span>${esc(r.name || "カード")} ${r.w ? esc(sizeKey(r)) : "?"}mm ${r.n ? `${r.n}枚` : ""}</span><span>${slvImg(catById(r.sid), "simg xs")}${slvLine(r)}</span></div>`).join("")
        : s === "bgg" ? `<div class="sgr"><span class="muted">BGG：${bggSleeveSets(g)[0].cards.map((c) => `${sizeKey(c)}mm ${c.n}枚`).join("、")}</span></div>` : `<div class="sgr"><span class="muted">登録なし</span></div>`;
      return `<button class="sg" data-g="${owned.indexOf(g)}"><span class="sgn">${esc(ownedTitle(g).main)}${s === "done" ? ' <b class="ok">✓</b>' : ""}</span>${sub}</button>`;
    }).join("") || `<div class="s">該当するゲームはありません。</div>`}${list.length > 200 ? `<div class="s">ほか ${list.length - 200} 件（検索で絞り込んでください）</div>` : ""}</div>`;
  const inp = body.querySelector("#sQ");
  inp.oninput = () => { OS.slvQ = inp.value; const pos = inp.selectionStart; drawSleeveSum(); const n = document.getElementById("sQ"); n.focus(); n.setSelectionRange(pos, pos); };
  body.querySelectorAll("[data-f]").forEach((b) => b.onclick = () => { OS.slvGf = b.dataset.f; drawSleeveSum(); });
}
const gameChip = (g, extra = "") => `<button class="pchip" data-g="${owned.indexOf(g)}">${esc(ownedTitle(g).main)}${extra}</button>`;

// 手持ち：一覧（在庫・使用済み・これから必要）。タップで使っているゲームと編集
function sleeveCatalog(body) {
  const use = (x) => {
    const rows = owned.flatMap((g) => (g.sleeves || []).filter((r) => r.sid === x.id).map((r) => ({ g, r })));
    return { rows, used: rows.filter((o) => o.r.done).reduce((a, o) => a + (+o.r.n || 0), 0), need: rows.filter((o) => !o.r.done).reduce((a, o) => a + (+o.r.n || 0), 0) };
  };
  const list = [...sleeveCat].sort((a, b) => !!b.fav - !!a.fav || (a.brand || "ん").localeCompare(b.brand || "ん", "ja") || a.w * a.h - b.w * b.h);
  body.innerHTML = list.length ? `<div class="s">★はよく使うスリーブ（ゲームのスリーブ欄で優先して選ばれます）。大きさは袋に書いてあるスリーブの寸法です。</div>` : `<div class="s">よく使うスリーブを登録しておくと、ゲームのスリーブ欄でサイズに合うものが自動で選ばれ、何袋いるかも表示されます。スリーブ側からは、使っているゲームを確認できます。</div>`;
  // 買う予定：購入予定のメモがあるもの・在庫より「これから」が多いもの（12/11）
  const buys = list.map((x) => { const u = use(x), lack = x.stock != null && x.stock !== "" ? u.need - +x.stock : 0; return { x, u, lack }; }).filter((o) => o.x.buy || o.lack > 0);
  if (buys.length) body.insertAdjacentHTML("beforeend", `<div class="buyl"><div class="lbl3 catg">🛒 買う予定（${buys.length}）</div>${buys.map(({ x, u, lack }) => `<div class="buyr">
      <button class="buyn" data-open="${esc(x.id)}">${esc(x.name)} <small>${x.w}×${x.h}mm</small></button>
      ${x.buy ? `<div class="buym">${esc(x.buy)}</div>` : ""}
      ${lack > 0 ? `<div class="buym left">在庫より ${lack}枚足りない${x.pack ? `（${Math.ceil(lack / x.pack)}袋）` : ""}</div>` : ""}
      ${u.rows.some((o) => !o.r.done) ? `<div class="todos">${u.rows.filter((o) => !o.r.done).map((o) => gameChip(o.g, ` ${o.r.n || "?"}枚`)).join("")}</div>` : ""}
      <div class="r">${x.url ? `<a class="slink" href="${esc(x.url)}" target="_blank" rel="noopener">商品ページ ↗</a>` : ""}${x.buy ? `<span style="flex:1"></span><button class="ghostbtn" data-bought="${esc(x.id)}">買った（メモを消す）</button>` : ""}</div></div>`).join("")}</div>`);
  body.querySelectorAll("[data-open]").forEach((b) => b.onclick = () => { OS.slvOpen = b.dataset.open; drawSleeveSum(); document.querySelector(".ssum .cat.open")?.scrollIntoView({ block: "start" }); });
  body.querySelectorAll("[data-bought]").forEach((b) => b.onclick = () => {
    const x = catById(b.dataset.bought); if (!x) return;
    const add = prompt(`「${x.name}」の購入予定メモを消します。\n在庫に足す枚数があれば入れてください（空欄でもOK）`, x.pack || "");
    if (add === null) return;
    const n = parseInt(String(add).replace(/[^\d]/g, ""));
    if (Number.isFinite(n) && n > 0) x.stock = (+x.stock || 0) + n;
    x.buy = ""; saveCat(); drawSleeveSum();
  });
  let group = null;
  for (const x of list) {
    const gname = x.fav ? "★ よく使う" : x.brand || "その他";
    if (gname !== group) { group = gname; body.insertAdjacentHTML("beforeend", `<div class="lbl3 catg">${esc(gname)}</div>`); }
    const u = use(x), open = OS.slvOpen === x.id, short = x.stock != null && x.stock !== "" && u.need > +x.stock;
    const d = document.createElement("div");
    d.className = "cat" + (open ? " open" : "");
    const fc = fitCards(x);
    d.innerHTML = `<button class="cath${x.img ? " hasimg" : ""}">${slvImg(x)}<span class="cn">${x.fav ? "★ " : ""}${esc(x.name)}${x.buy ? " 🛒" : ""}</span><span class="cs">${x.w}×${x.h}mm${x.pack ? `・1袋${x.pack}枚` : ""}</span>
        ${fc.length ? `<span class="cf">カード ${fc.map(([k, l]) => `${k}`).join("・")}</span>` : ""}
        <span class="cc">使用 ${u.used}枚${u.need ? `・<b class="${short ? "left" : ""}">これから ${u.need}枚</b>` : ""}${x.stock !== undefined && x.stock !== "" ? `・在庫 ${x.stock}枚` : ""}</span></button>`;
    d.querySelector(".cath").onclick = () => { OS.slvOpen = open ? null : x.id; drawSleeveSum(); };
    if (open) {
      const usedBy = u.rows.filter((o) => o.r.done), needBy = u.rows.filter((o) => !o.r.done);
      d.insertAdjacentHTML("beforeend", `<div class="catb">
        ${x.img ? `<img class="sbig" src="${esc(x.img)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}
        ${x.note ? `<div class="s">${esc(x.note)}</div>` : ""}${x.url ? `<a class="slink" href="${esc(x.url)}" target="_blank" rel="noopener">商品ページ ↗</a>` : ""}
        <div class="lbl3">使っているゲーム（${usedBy.length}）</div><div class="todos">${usedBy.map((o) => gameChip(o.g, ` ${o.r.n || "?"}枚`)).join("") || `<span class="s">まだありません</span>`}</div>
        ${needBy.length ? `<div class="lbl3">これから使う予定（${needBy.length}）</div><div class="todos">${needBy.map((o) => gameChip(o.g, ` ${o.r.n || "?"}枚`)).join("")}</div>` : ""}</div>`);
      d.querySelector(".catb").appendChild(catForm(x));
    }
    body.appendChild(d);
  }
  const add = document.createElement("details");
  add.className = "catadd";
  add.open = OS.slvOpen === "_new";
  add.innerHTML = `<summary>＋ スリーブを登録</summary>`;
  add.ontoggle = () => { OS.slvOpen = add.open ? "_new" : null; };
  add.appendChild(catForm(null));
  body.appendChild(add);
}
function catForm(x) {
  const f = document.createElement("form");
  f.className = "add sform catf";
  f.innerHTML = `<input name="name" value="${esc(x?.name || "")}" placeholder="名前（例：Mayday スタンダード プレミアム）" required>
    <div class="r"><input name="brand" value="${esc(x?.brand || "")}" placeholder="メーカー（まとめて表示）"><label class="ck"><input type="checkbox" name="fav"${x?.fav ? " checked" : ""}>★よく使う</label></div>
    <div class="r"><input name="size" value="${x ? esc(sizeKey(x)) : ""}" placeholder="スリーブの大きさ mm（袋の表示。例：65×90）" required inputmode="decimal"><input name="pack" value="${esc(x?.pack || "")}" placeholder="1袋の枚数" inputmode="numeric" class="num"></div>
    <div class="r"><input name="stock" value="${esc(x?.stock ?? "")}" placeholder="在庫の枚数（任意）" inputmode="numeric"><input name="note" value="${esc(x?.note || "")}" placeholder="メモ（厚さ・買った店など）"></div>
    <input name="buy" value="${esc(x?.buy || "")}" placeholder="🛒 購入予定のメモ（例：2袋買う。入れると「買う予定」に出ます）">
    <input name="img" value="${esc(x?.img || "")}" placeholder="画像のURL（任意）" inputmode="url">
    <input name="url" value="${esc(x?.url || "")}" placeholder="商品ページのURL（任意）" inputmode="url">
    <div class="r">${x ? `<button type="button" class="ghostbtn" data-a="del">削除</button>` : ""}<span style="flex:1"></span><button>${x ? "保存" : "登録"}</button></div>`;
  f.querySelector("[data-a=del]")?.addEventListener("click", () => {
    const n = owned.filter((g) => (g.sleeves || []).some((r) => r.sid === x.id)).length;
    if (!confirm(`「${x.name}」を手持ちから削除しますか？${n ? `\n使っている${n}ゲームには名前だけ残ります。` : ""}`)) return;
    sleeveCat = sleeveCat.filter((y) => y !== x); saveCat();
    if (x.preset) store.set(LS_SLVRM, [...new Set([...store.get(LS_SLVRM, []), x.id])]);
    OS.slvOpen = null; drawSleeveSum();
  });
  f.onsubmit = (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(f)), sz = parseSize(v.size);
    if (!sz) { alert("サイズは「63.5×88」の形で入れてください"); return; }
    const num = (t) => { const n = parseInt(String(t).replace(/[^\d]/g, "")); return Number.isFinite(n) ? n : undefined; };
    const o = x || { id: "s" + Date.now().toString(36) };
    Object.assign(o, { name: v.name.trim(), brand: v.brand.trim() || undefined, fav: v.fav ? 1 : undefined, w: sz[0], h: sz[1], pack: num(v.pack), stock: num(v.stock), note: v.note.trim() || undefined, buy: v.buy.trim() || (x?.buy != null ? "" : undefined), img: v.img.trim() || undefined, url: v.url.trim() || undefined, sz: 2 });
    for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k];
    if (!x) sleeveCat.push(o);
    // 名前を変えたら、ゲーム側に残している名前も直す
    for (const g of owned) for (const r of g.sleeves || []) if (r.sid === o.id) r.kind = o.name;
    saveCat(); store.set(LS_OWNED, owned); OS.slvOpen = x ? x.id : null; drawSleeveSum();
  };
  return f;
}

// 集計：カードサイズごとに必要・済み・あと。未開封だけ・BGGのデータ（未登録のゲーム）も含める切り替え
function sleeveTotals(body) {
  const by = new Map();
  let games = 0;
  for (const g of owned) {
    if (OS.slvUnopened && !(g.flags || []).some((f) => f === "unopened" || f === "incoming")) continue;
    let rows = g.sleeves || [], fromBgg = false;
    if (!rows.length && OS.slvBgg) { rows = setCards(bggSleeveSets(g)[0]); fromBgg = true; }
    if (rows.length) games++;
    for (const s of rows) {
      const k = s.w ? sizeKey(s) : "サイズ未入力";
      if (!by.has(k)) by.set(k, { k, need: 0, done: 0, cats: new Map(), todo: [], area: (s.w || 0) * (s.h || 0), w: s.w, h: s.h });
      const x = by.get(k);
      x.need += +s.n || 0;
      if (s.done) x.done += +s.n || 0; else x.todo.push([g, s, fromBgg]);
      if (s.sid) x.cats.set(s.sid, (x.cats.get(s.sid) || 0) + (s.done ? 0 : +s.n || 0));
    }
  }
  const rows = [...by.values()].sort((a, b) => a.area - b.area);
  body.innerHTML = `<div class="sopts"><label class="ck"><input type="checkbox" data-o="slvUnopened"${OS.slvUnopened ? " checked" : ""}>未開封・到着予定のゲームだけ</label>
      <label class="ck"><input type="checkbox" data-o="slvBgg"${OS.slvBgg ? " checked" : ""}>未登録のゲームはBGGのデータで数える</label></div>
    ${rows.length ? `<table><tr><th>サイズ(mm)<small>${games}ゲーム</small></th><th>必要</th><th>済み</th><th>あと</th></tr>${rows.map((r) => {
      // 手持ちで合うスリーブと在庫
      // おすすめ（自動で選ばれるもの）と、在庫があってぴったりのもの
      const best = suggest(r), more = sleeveCat.filter((x) => x !== best && +x.stock > 0 && fitOf(x, r) === "ぴったり");
      const fit = [best, ...more].filter(Boolean).slice(0, 3).map((x) => `${esc(x.name)}${x.stock !== undefined ? `（在庫${x.stock}）` : ""}${x.pack && r.need - r.done > 0 ? ` ${Math.ceil((r.need - r.done) / x.pack)}袋` : ""}`);
      return `<tr><td>${esc(r.k)}${sizeName(r.k) ? `<small>${esc(sizeName(r.k))}</small>` : ""}${fit.length ? `<div class="kinds">手持ち：${fit.join("・")}</div>` : r.w ? `<div class="kinds none">手持ちに合うスリーブなし</div>` : ""}</td>
      <td>${r.need}</td><td>${r.done}</td><td class="${r.need - r.done ? "left" : ""}">${r.need - r.done}</td></tr>
      ${r.todo.length ? `<tr class="todo"><td colspan="4"><div class="todos">${r.todo.map(([g, s, b]) => gameChip(g, `${s.n ? ` ${s.n}枚` : ""}${b ? "<small>BGG</small>" : ""}`)).join("")}</div></td></tr>` : ""}`;
    }).join("")}</table>`
    : `<div class="s">${OS.slvUnopened || !OS.slvBgg ? "条件に合う登録がありません。" : "まだ登録がありません。"}各ゲームの詳細の「スリーブ」から登録できます。</div>`}`;
  body.querySelectorAll("[data-o]").forEach((c) => c.onchange = () => { OS[c.dataset.o] = c.checked; drawSleeveSum(); });
}

// ===== 所持ゲームの拡張・プロモ（ホームのボックス、12/6） =====
// BGG新着：scripts/exp-watch.mjs が所持ゲーム（本体）の BGG の拡張一覧を毎日見て、新しく出た拡張・プロモを data/exp-watch.json に入れる
// 記事・商品：ニュース・メーカー記事・ショップのタイトルに、所持ゲームの名前と「拡張・プロモ」などの言葉があるもの
const EXP_WORD = /拡張|エクスパンション|プロモ|追加セット|expansion|promo/i;
const FAN_RE = /fan[ -]?(expansion|erweiterung|made)|\(fan|fan-/i;   // ファン拡張は出さない
let expHide = new Set(store.get("bgb.exphide.v1", []));
function ownedNameList() {
  const out = [];
  for (const g of owned) {
    if (g.parent) continue;
    for (const n of [g.name, oinfo(g)?.en, oinfo(g)?.ja]) { const k = norm(n); if (k && k.length >= 3) out.push([k, g]); }
  }
  return out.sort((a, b) => b[0].length - a[0].length);
}
function expNewBox(b) {
  const st = (ui[b.id] ||= { tab: "bgg", n: 8 });
  const mine = new Set(owned.map(bggId).filter(Boolean));
  const baseById = new Map(owned.filter((g) => !g.parent && bggId(g)).map((g) => [bggId(g), g]));
  const now = Date.now(), y = new Date().getFullYear();
  const list = (expWatch?.items || []).filter((x) => !x.fan && !FAN_RE.test(x.name) && !mine.has(x.id) && !expHide.has(x.id) && !inWish(x.id) && baseById.has(x.base))
    .sort((a, c) => String(c.seen || "").localeCompare(String(a.seen || "")) || (c.year || 9999) - (a.year || 9999));
  const names = ownedNameList();
  const okeys = ownedShopKeys();
  const arts = (news?.items || []).filter((i) => EXP_WORD.test(i.title) && !expHide.has(i.url) && (!i.date || now - Date.parse(i.date) < 90 * 864e5) && !(i.label === "ショップ" && isOwnedItem(okeys, i.title)))
    .map((i) => { const t = norm(i.title), h = names.find(([k]) => t.includes(k)); return h ? { ...i, base: h[1] } : null; }).filter(Boolean)
    .sort((a, c) => String(c.date || "").localeCompare(String(a.date || "")));
  const fresh = list.filter((x) => x.seen && now - Date.parse(x.seen) < 14 * 864e5).length;
  const el = boxShell(b, TYPES.expnew.title, list.length + arts.length, fresh + arts.filter((i) => !read.has(i.url)).length, "新着");
  const chips = document.createElement("div");
  chips.className = "chips";
  for (const [k, l] of [["bgg", `BGG新着・発売前 ${list.length}`], ["art", `記事・商品 ${arts.length}`]]) {
    const c = document.createElement("button");
    c.className = "chip" + (st.tab === k ? " on" : ""); c.textContent = l;
    c.onclick = () => { st.tab = k; st.n = 8; render(); };
    chips.appendChild(c);
  }
  el.appendChild(chips);
  const hideBtn = (key) => `<button class="xbtn" data-hide="${esc(key)}" title="表示しない">✕</button>`;
  if (st.tab === "bgg") {
    if (!expWatch) el.insertAdjacentHTML("beforeend", `<div class="empty">次の自動取得のあとに表示されます（BGGの拡張一覧を1日1回確認します）。</div>`);
    else if (!list.length) el.insertAdjacentHTML("beforeend", `<div class="empty">新しい拡張・プロモはまだありません。</div>`);
    for (const x of list.slice(0, st.n)) {
      const base = baseById.get(x.base), isNew = x.seen && now - Date.parse(x.seen) < 14 * 864e5;
      const when = !x.year ? "発売前" : x.year > y ? `${x.year}年予定` : `${x.year}年`;
      const r = document.createElement("div");
      r.className = "row exprow";
      r.innerHTML = `<div class="thumb" ${x.thumb ? `style="background-image:url('${esc(hq(x.thumb))}')"` : ""}>${x.thumb ? "" : "🧩"}</div>
        <div class="rt"><div class="t">${isNew ? `<span class="tag newtag">新</span>` : ""}${esc(x.name)}</div>
        <div class="s">${esc(ownedTitle(base).main)} の${x.promo ? "プロモ" : "拡張"}<span class="tag rel">${esc(when)}</span>${x.seen ? ` ・ ${md(x.seen)} 登録` : ""}</div></div>
        <div class="xacts"><a class="bggl" href="https://boardgamegeek.com/boardgameexpansion/${esc(x.id)}" target="_blank" rel="noopener">BGG</a>
        <button class="incbtn wishbtn" data-wish title="ほしいもの（購入検討）へ移して、新しい情報をプッシュ通知">＋ほしい</button>${hideBtn(x.id)}</div>`;
      r.querySelector("[data-wish]").onclick = () => wishAdd({ q: x.name, en: x.name, bgg: `https://boardgamegeek.com/boardgameexpansion/${x.id}`, base: base.name, ...(x.thumb ? { thumb: x.thumb } : {}), from: "拡張の新着から" });
      el.appendChild(r);
    }
    if (list.length > st.n) { const m = document.createElement("button"); m.className = "more"; m.textContent = `もっと見る（あと${list.length - st.n}件）`; m.onclick = () => { st.n += 20; render(); }; el.appendChild(m); }
  } else {
    if (!arts.length) el.insertAdjacentHTML("beforeend", `<div class="empty">所持ゲームの拡張・プロモの記事や商品は、ここ90日ありません。</div>`);
    for (const i of arts.slice(0, st.n)) {
      el.insertAdjacentHTML("beforeend", `<div class="row exprow${read.has(i.url) ? " read" : ""}"><a class="rowlink" data-u="${esc(i.url)}" href="${esc(i.url)}" target="_blank" rel="noopener">
        <div class="thumb" ${i.image ? `style="background-image:url('${esc(i.image)}')"` : ""}>${i.image ? "" : "📰"}</div>
        <div class="rt"><div class="t">${esc(i.title)}</div><div class="s">${esc(ownedTitle(i.base).main)} ・ ${esc(i.source)}${i.price ? " ・ " + esc(i.price) : ""}</div></div></a>
        <div class="xacts"><span class="rd">${md(i.date)}</span>${hideBtn(i.url)}</div></div>`);
    }
    if (arts.length > st.n) { const m = document.createElement("button"); m.className = "more"; m.textContent = `もっと見る（あと${arts.length - st.n}件）`; m.onclick = () => { st.n += 20; render(); }; el.appendChild(m); }
  }
  el.querySelectorAll("[data-hide]").forEach((btn) => btn.onclick = () => { expHide.add(btn.dataset.hide); store.set("bgb.exphide.v1", [...expHide]); render(); });
  return el;
}
// 所持ゲームのページを離れたら詳細検索のポップアップは閉じる
window.addEventListener("hashchange", () => { if (location.hash !== "#owned" && location.hash !== "#play" && (OS.find || OS.set)) { OS.find = OS.set = false; if (!sheetPage()) document.body.classList.remove("noscroll"); } });
