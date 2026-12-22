// 所持ゲームの詳細（英語名・日本語名・人数・推奨人数・時間・発売年・重さ・評価・メカニクス・カテゴリー・デザイナー・アーティスト・出版社・説明文・版ごとの箱絵・拡張一覧）を
// BGG から取って data/owned-info.json に貯める
// 対象：config/owned.json の bgg（URL）から読み取った ID。所持ゲームの拡張一覧に出てくる拡張は簡易情報（exps）だけ取る
import { readFile, writeFile } from "node:fs/promises";

const TOKEN = process.env.BGG_TOKEN;
if (!TOKEN) { console.log("BGG_TOKEN が未設定のためスキップ"); process.exit(0); }
const MAX = 300;             // 1回の実行で取得する件数（11/30：全件取り直しのため 70→300）
const REFRESH_DAYS = 60;     // 取り直すまでの日数
const MAX_VERSIONS = 24;     // 箱絵の候補として残す版の数
const SCHEMA = 5;            // 取得項目を増やしたら上げる（全件取り直し）。4：箱の寸法（box・版ごとの size）。5：版ごとの出版社 pub・メーカー maker（11/30 整列表示用）
const EXP_BATCHES = 15;      // 拡張の簡易情報：1回の実行で取る束の数（1束20件）
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dec1 = (s = "") => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&ndash;/g, "–").replace(/&mdash;/g, "—")
  .replace(/&hellip;/g, "…").replace(/&rsquo;|&lsquo;/g, "'").replace(/&rdquo;|&ldquo;/g, '"').replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
const dec = (s = "") => dec1(dec1(s));   // 説明文は二重にエスケープされている
const read = (p, d) => readFile(new URL(p, import.meta.url)).then((b) => JSON.parse(b)).catch(() => d);
const idOf = (url) => String(url || "").match(/boardgame(?:expansion|accessory)?\/(\d+)/)?.[1];

async function api(path) {
  for (let i = 0; i < 4; i++) {
    const res = await fetch("https://boardgamegeek.com/xmlapi2/" + path, { headers: { Authorization: `Bearer ${TOKEN}` } });
    if (res.status === 202 || res.status === 429) { await sleep(5000); continue; }
    if (!res.ok) throw new Error(`${res.status} ${path}`);
    return await res.text();
  }
  throw new Error("BGGが混雑しています");
}
const attr = (xml, tag, type) => dec(xml.match(new RegExp(`<${tag}${type ? ` type="${type}"` : ""}[^>]*value="([^"]*)"`))?.[1] || "");
const text = (xml, tag) => dec(xml.match(new RegExp(`<${tag}>([^<]+)</${tag}>`))?.[1] || "").trim();
// 版の箱の寸法（BGGはインチ）→ [長辺, 短辺, 厚さ]（cm・小数1桁）。0 や明らかにおかしい値は捨てる
const dims = (v) => {
  const cm = (t) => +(+attr(v, t) * 2.54).toFixed(1);
  const [a, b] = [cm("width"), cm("length")].sort((x, y) => y - x), d = cm("depth");
  return a >= 3 && b >= 3 && a <= 120 ? [a, b, d || 0] : null;
};
// 説明文：改行を整えて長すぎる分は切る
const desc = (xml) => {
  const t = text(xml, "description").replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return t.length > 1500 ? t.slice(0, 1500).replace(/\s+\S*$/, "") + "…" : t;
};

async function info(id) {
  const xml = await api(`thing?id=${id}&versions=1&stats=1`);
  // 版の一覧（<versions>）と本体の情報を分ける。評価などの <statistics> は版の一覧の後ろにある
  const vers = xml.match(/<versions>[\s\S]*?<\/versions>/)?.[0] || "";
  const main = xml.replace(vers, "");
  const alts = [...main.matchAll(/<name type="alternate"[^>]*value="([^"]*)"/g)].map((m) => dec(m[1]));
  const versions = [...vers.matchAll(/<item type="boardgameversion" id="(\d+)">([\s\S]*?)<\/item>/g)].map(([, vid, v]) => ({
    id: vid, name: attr(v, "name", "primary"), year: +attr(v, "yearpublished") || null,
    lang: [...v.matchAll(/<link type="language"[^>]*value="([^"]*)"/g)].map((m) => dec(m[1])).join("・"),
    thumb: text(v, "thumbnail"), image: text(v, "image"), size: dims(v),
    pub: [...v.matchAll(/<link type="boardgamepublisher"[^>]*value="([^"]*)"/g)].map((m) => dec(m[1])).filter((x) => !/^\((Unknown|Self-Published|Public Domain)\)$/.test(x)),
  }));
  // メーカー（整列表示用）：日本語版の出版社 → いちばん古い版の出版社 → 本体の出版社の先頭
  const jaPub = versions.find((v) => /Japanese/.test(v.lang) && v.pub.length)?.pub[0];
  const oldPub = [...versions].filter((v) => v.pub.length).sort((a, b) => (a.year || 9999) - (b.year || 9999))[0]?.pub[0];
  // 箱の寸法：日本語版に寸法があればそれ、なければ寸法のある版の面積の中央値
  const sized = versions.filter((v) => v.size);
  const ja = sized.find((v) => /Japanese/.test(v.lang));
  const mid = [...sized].sort((a, b) => a.size[0] * a.size[1] - b.size[0] * b.size[1])[Math.floor((sized.length - 1) / 2)];
  const box = (ja || mid)?.size || null;
  // 日本語版を先頭に、あとは新しい順。同じ画像は1つに
  const seen = new Set();
  const picked = versions.filter((v) => v.thumb && !/nophoto|noimage/i.test(v.thumb)).sort((a, b) => (/Japanese/.test(b.lang) - /Japanese/.test(a.lang)) || ((b.year || 0) - (a.year || 0)))
    .filter((v) => !seen.has(v.thumb) && seen.add(v.thumb)).slice(0, MAX_VERSIONS);
  const links = (type) => [...main.matchAll(new RegExp(`<link type="${type}" id="(\\d+)" value="([^"]*)"( inbound="true")?`, "g"))];
  const range = (re) => main.match(re)?.[1]?.replace(/[–-]/g, "〜") || "";
  return {
    v: SCHEMA,
    id: String(id), type: main.match(/<item type="(\w+)"/)?.[1] || "",
    best: range(/name="bestwith" value="Best with ([^"]*?) players?"/), rec: range(/name="recommm?endedwith" value="Recommended with ([^"]*?) players?"/),
    minTime: +attr(main, "minplaytime") || null, maxTime: +attr(main, "maxplaytime") || null, age: +attr(main, "minage") || null,
    rating: +(+attr(main, "average")).toFixed(2) || null, weight: +(+attr(main, "averageweight")).toFixed(2) || null,
    rank: +main.match(/<rank type="subtype"[^>]*name="boardgame"[^>]*value="(\d+)"/)?.[1] || null,
    mechanics: links("boardgamemechanic").map((m) => dec(m[2])), categories: links("boardgamecategory").map((m) => dec(m[2])),
    designers: links("boardgamedesigner").map((m) => dec(m[2])).filter((x) => x !== "(Uncredited)"),
    artists: links("boardgameartist").map((m) => dec(m[2])).filter((x) => x !== "(Uncredited)").slice(0, 10),
    publishers: links("boardgamepublisher").map((m) => dec(m[2])).filter((x) => !/^\((Unknown|Self-Published|Public Domain)\)$/.test(x)).slice(0, 12),
    families: links("boardgamefamily").map((m) => dec(m[2])).filter((x) => !/^(Admin|Players|Crowdfunding|Digital Implementations|Misc|Versions)/.test(x)).slice(0, 12),
    desc: desc(main),
    expansions: links("boardgameexpansion").filter((m) => !m[3]).map((m) => ({ id: m[1], name: dec(m[2]) })),
    bases: links("boardgameexpansion").filter((m) => m[3]).map((m) => ({ id: m[1], name: dec(m[2]) })),
    en: attr(main, "name", "primary"), ja: alts.find((n) => /[぀-ヿ]/.test(n)) || "",
    minp: +attr(main, "minplayers") || null, maxp: +attr(main, "maxplayers") || null,
    time: +attr(main, "playingtime") || null, year: +attr(main, "yearpublished") || null,
    thumb: text(main, "thumbnail"), image: text(main, "image"), box, versions: picked,
    maker: jaPub || oldPub || links("boardgamepublisher").map((m) => dec(m[2])).find((x) => !/^\(/.test(x)) || "", at: new Date().toISOString(),
  };
}

const owned = await read("../config/owned.json", { games: [] });
const db = await read("../data/owned-info.json", { games: {} });
// プレイしたい・持っていないゲーム（config/owned.json の play。12/17）も同じ詳細を取る（人数・時間などで絞り込むため）
const ids = [...new Set([...(owned.games || []), ...(owned.play || [])].map((g) => idOf(g.bgg)).filter(Boolean))];
let n = 0;
for (const id of ids) {
  const cur = db.games[id];
  if (cur && cur.v === SCHEMA && Date.now() - Date.parse(cur.at) < REFRESH_DAYS * 864e5) continue;
  if (n >= MAX) break;
  n++;
  try {
    db.games[id] = await info(id);
    console.log("OK ", id, db.games[id].en, `${db.games[id].minp}-${db.games[id].maxp}人`, `版${db.games[id].versions.length}`);
  } catch (e) { console.log("ERR", id, e.message); if (/401|403/.test(e.message)) break; }
  await sleep(2500);
}
// 拡張の簡易情報（英語名・箱絵・人数・発売年）を20件ずつまとめて取得
db.exps ||= {};
// ほしいもの（config/notify.json の wish）の BGG ID も同じ簡易情報で取る（箱絵を出すため。12/14）
const wishIds = ((await read("../config/notify.json", {})).wish || []).map((w) => idOf(w.bgg)).filter(Boolean);
// マップ一覧（config/maps.json）の元マップの BGG ID（最初の1つ）も取る（マップの画像を出すため。12/19）
const mapIds = Object.entries(await read("../config/maps.json", {})).filter(([k]) => !k.startsWith("_")).flatMap(([, s]) => (s?.maps || []).map((m) => m.bgg?.[0] && String(m.bgg[0]))).filter(Boolean);
// 手放したゲーム（config/past.json）の BGG ID も取る（箱絵を出すため。12/22）
const pastIds = ((await read("../config/past.json", {})).games || []).map((g) => idOf(g.bgg)).filter(Boolean);
wishIds.push(...mapIds, ...pastIds);
const expIds = [...new Set([...wishIds, ...Object.values(db.games).flatMap((g) => (g.expansions || []).map((e) => e.id))])]
  .filter((id) => !db.games[id] && (!db.exps[id] || (wishIds.includes(id) && db.exps[id].image == null) || Date.now() - Date.parse(db.exps[id].at) > REFRESH_DAYS * 864e5));
let nb = 0;
for (let i = 0; i < expIds.length && nb < EXP_BATCHES; i += 20, nb++) {
  try {
    const xml = await api(`thing?id=${expIds.slice(i, i + 20).join(",")}`);
    for (const [, id, it] of xml.matchAll(/<item type="\w+" id="(\d+)">([\s\S]*?)<\/item>/g)) {
      db.exps[id] = { id, en: attr(it, "name", "primary"), thumb: text(it, "thumbnail"), image: text(it, "image"), year: +attr(it, "yearpublished") || null,
        minp: +attr(it, "minplayers") || null, maxp: +attr(it, "maxplayers") || null, time: +attr(it, "playingtime") || null, at: new Date().toISOString() };
    }
  } catch (e) { console.log("ERR exps", e.message); break; }
  await sleep(2500);
}
console.log(`exps: ${Object.keys(db.exps).length}（残り ${Math.max(0, expIds.length - nb * 20)}）`);
// スリーブ（BGGのゲームページの Sleeves 欄と同じ非公式API。版ごとにカードの種類・サイズmm・枚数）→ db.sleeves[id] = { at, sets:[{ name, cards:[{name,w,h,n}] }] }
db.sleeves ||= {};
const SLEEVE_MAX = 90, sleeveIds = ids.filter((id) => !db.sleeves[id] || Date.now() - Date.parse(db.sleeves[id].at) > REFRESH_DAYS * 864e5);
let ns = 0;
for (const id of sleeveIds.slice(0, SLEEVE_MAX)) {
  try {
    const res = await fetch(`https://api.geekdo.com/api/cardsetsbygame?nosession=1&objectid=${id}`, { headers: { "User-Agent": "bg-board (personal collection viewer)" } });
    if (res.status === 404) { db.sleeves[id] = { at: new Date().toISOString(), sets: [] }; await sleep(1500); continue; }
    if (!res.ok) { console.log("ERR sleeves", id, res.status); if (res.status === 403 || res.status === 429) break; continue; }
    const j = await res.json();
    db.sleeves[id] = { at: new Date().toISOString(), sets: (j.cardSets || []).filter((c) => c.itemstate !== "rejected").map((c) => ({
      name: dec(c.name || ""), addon: !!c.addon, notes: dec(c.notes || "").slice(0, 200),
      cards: (c.cardTypes || []).map((t) => ({ name: dec(t.name || ""), w: +t.width || 0, h: +t.height || 0, n: +t.quantity || 0, note: dec(t.quantity_note || "") }))
        .filter((t) => t.w && t.h).map((t) => (t.w > t.h ? { ...t, w: t.h, h: t.w } : t)),
    })).filter((c) => c.cards.length) };
    ns++;
  } catch (e) { console.log("ERR sleeves", id, e.message); }
  await sleep(1500);
}
console.log(`sleeves: ${ns}件取得（スリーブ情報あり ${Object.values(db.sleeves).filter((x) => x.sets.length).length} / ${Object.keys(db.sleeves).length}、残り ${Math.max(0, sleeveIds.length - SLEEVE_MAX)}）`);
// ボードゲーマ（BGGにないゲームの箱絵）：config の bodoge（URL か slug）→ db.bodoge[slug] = { at, img, title }
// 画像はページの og:image（1200×630 の余白付き）から、縦横比そのままの 500px 版に変える
db.bodoge ||= {};
// 手放したゲーム（config/past.json）の bodoge も取る（12/22）
const pastGames = (await read("../config/past.json", {})).games || [];
const slugs = [...new Set([...(owned.games || []), ...pastGames].map((g) => String(g.bodoge || "").match(/(?:games\/)?([a-z0-9][a-z0-9-]*)\/?$/)?.[1]).filter(Boolean))];
let nb2 = 0;
for (const slug of slugs.filter((s) => !db.bodoge[s] || Date.now() - Date.parse(db.bodoge[s].at) > REFRESH_DAYS * 864e5).slice(0, 30)) {
  try {
    const res = await fetch(`https://bodoge.hoobby.net/games/${slug}`, { headers: { "User-Agent": "Mozilla/5.0 (bg-board personal collection viewer)", "Accept-Language": "ja" } });
    if (!res.ok) { console.log("ERR bodoge", slug, res.status); continue; }
    const h = await res.text();
    const og = (h.match(/property="og:image" content="([^"]+)"/)?.[1] || "").replace(/&amp;/g, "&");
    const img = /noimage/.test(og) ? "" : og.replace(/\/small_light\([^)]*\)\//, "/small_light(dw=500,dh=500,da=l,ds=s)/").replace(/\?[\d-]+$/, "");
    db.bodoge[slug] = { at: new Date().toISOString(), img, title: dec((h.match(/<title>([^<]*)/)?.[1] || "").replace(/（.*$|｜.*$/, "").replace(/ レビュー評価など.*$/, "").trim()) };
    nb2++;
  } catch (e) { console.log("ERR bodoge", slug, e.message); }
  await sleep(1200);
}
console.log(`bodoge: ${nb2}件取得（${Object.keys(db.bodoge).length}件）`);
db.updatedAt = new Date().toISOString();
await writeFile(new URL("../data/owned-info.json", import.meta.url), JSON.stringify(db, null, 1));
console.log(`fetched ${n}, total ${Object.keys(db.games).length}`);
