// PGDB（play:game https://pgdb.org/ ・日本語のボードゲームDB）から、所持ゲーム・プレイしたい・ほしいものの
// 日本語名・play:game評価・言語依存度・日本語ルールの有無・和訳ファイル・ルール／プレイエイドのリンクを取って data/pgdb.json に書く（12/19）
// - PGDB に API はないので、ページを読む。サイトに負荷をかけないよう1リクエストごとに間をあけ、1回の実行の時間にも上限を置く
// - 対応づけ：名前で検索 → 候補のゲームページの BoardGameGeek リンクが BGG ID と一致したものを採用（同じ BGG ID の版が複数あれば、名前が一致するもの → 評価件数が多いもの）
// - 取り直し：見つかったものは30日ごと、見つからなかったものは30日後にもう一度探す
// - 手で直すとき：config/pgdb.json の map に { "BGG ID": PGDBのゲーム番号 }（0 なら「PGDBにない」扱い）
// - PGDB の文章・投稿は CC BY-NC-SA 4.0。画面では出典（play:game）を表示し、個人用の参照にとどめる
// 環境変数：ONLY=BGG ID（その1件だけ。確認用）、BUDGET=秒（1回の実行で使う時間。既定 600）、GAP=ミリ秒（リクエストの間隔。既定 2500）
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const BASE = "https://pgdb.org";
const UA = "bg-board/1.0 (personal board game collection page; low-frequency)";
const GAP = +(process.env.GAP || 2500);
const BUDGET = +(process.env.BUDGET || 600) * 1000;
const FRESH = 30 * 864e5, RETRY = 30 * 864e5;
const t0 = Date.now();
const nowIso = new Date().toISOString();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const read = (f, d) => (existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : d);
const unesc = (s = "") => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n));
const strip = (s = "") => unesc(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
// 名前の比較用（記号・空白・「拡張」「日本語版」などを落とす）
const norm = (s = "") => s.normalize("NFKC").toLowerCase()
  .replace(/【[^】]*】|\[[^\]]*\]/g, "")
  .replace(/日本語版|完全日本語版|拡張セット|拡張|エクスパンション|expansion|第2版|第二版|新版/g, "")
  .replace(/[\s・·:：'’"!！?？\-–—―ー〜~()（）［］\[\]【】「」『』〈〉<>.,、。/／&＆+＋]/g, "");
const bggIdOf = (u) => String(u || "").match(/boardgame(?:expansion|accessory)?\/(\d+)/)?.[1];

let last = 0, reqs = 0, lastUrl = "";
async function get(path) {
  const wait = last + GAP - Date.now();
  if (wait > 0) await sleep(wait);
  last = Date.now(); reqs++;
  const r = await fetch(BASE + path, { headers: { "User-Agent": UA, "Accept-Language": "ja", Accept: "text/html" }, signal: AbortSignal.timeout(30000) });
  lastUrl = r.url;
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`${r.status} ${path}`);
  return r.text();
}

// 検索結果：[{ id, ja, orig, n }]
function parseSearch(h) {
  const out = [];
  for (const li of h.split(/<li[\s>]/).slice(1)) {
    const m = li.match(/<a href="https:\/\/pgdb\.org\/games\/(\d+)"[^>]*>([\s\S]*?)<\/a>\s*<span[^>]*>([\s\S]*?)<\/span>/);
    if (!m) continue;
    const orig = strip(m[3]).replace(/\s*·\s*\d{4}年.*$/, "");
    const n = +(li.match(/>\s*([\d,]+)\s*件\s*</)?.[1] || "0").replace(/,/g, "");
    if (!out.some((x) => x.id === +m[1])) out.push({ id: +m[1], ja: strip(m[2]), orig, n });
  }
  return out;
}

// ゲームページ
function parseGame(h, id) {
  const main = h.slice(h.indexOf("<main"), h.lastIndexOf("</main>"));
  const ja = strip(main.match(/<h1[^>]*id="game-title"[^>]*>([\s\S]*?)<\/h1>/)?.[1] || "");
  const sub = strip(main.match(/<h1[^>]*id="game-title"[\s\S]*?<\/h1>\s*<p[^>]*>([\s\S]*?)<\/p>/)?.[1] || "");
  const year = sub.match(/(\d{4})年/)?.[1] || "";
  const orig = sub.replace(/\s*·\s*\d{4}年.*$/, "").trim();
  const bgg = main.match(/href="https?:\/\/(?:www\.)?boardgamegeek\.com\/boardgame(?:expansion|accessory)?\/(\d+)/)?.[1] || "";
  // 統計の dl（プレイ人数・時間・言語依存など）
  const stat = (label) => strip(main.match(new RegExp(`<dt[^>]*>\\s*${label}[\\s\\S]*?</dt>\\s*<dd[^>]*>([\\s\\S]*?)</dd>`))?.[1] || "");
  const ld = stat("言語依存");
  const rm = main.match(/<span[^>]*>\s*([\d.]+)\s*<\/span>\s*<span[^>]*>\s*\/\s*10\s*<\/span>/);
  const r = rm ? +rm[1] : null;
  const n = +(main.match(/([\d,]+)件の評価/)?.[1] || "0").replace(/,/g, "");
  const dd = (label) => strip((main.match(new RegExp(`<dt[^>]*>\\s*${label}[\\s\\S]*?</dt>\\s*<dd[^>]*>([\\s\\S]*?)</dd>`))?.[1] || "").replace(/<span[^>]*>（翻訳ファイルは[\s\S]*?<\/span>/, ""));
  const jr = dd("日本語ルール"), rl = dd("ルール言語"), sale = dd("販売状況");
  // ファイル（和訳ルール・プレイエイドなど）：横の欄。件数より少なければファイルのタブを読む
  const fsec = main.match(/<section aria-labelledby="h-files"[\s\S]*?<\/section>/)?.[0] || "";
  const fcount = +(strip(fsec.match(/<h2[\s\S]*?<\/h2>/)?.[0] || "").match(/(\d+)件/)?.[1] || "0");
  const files = [...fsec.matchAll(/<a href="(https:\/\/pgdb\.org\/files\/\d+\/download)"[^>]*>([\s\S]*?)<\/a>(?:<br>)?\s*<span[^>]*>([\s\S]*?)<\/span>/g)]
    .map((m) => ({ t: strip(m[2]), u: m[1], k: strip(m[3]) }));
  // リンクの種類ごとの件数（ルール type=7・プレイエイド type=8）
  const lc = (type) => +(main.match(new RegExp(`/games/${id}/links\\?type=${type}"[^>]*>[^<]*?(\\d+)\\s*</a>`))?.[1] || "0");
  return { id, ja, orig, year, bgg, r, n, ld, jr, rl, sale, files, fcount, rules: lc(7), aids: lc(8) };
}

function parseFiles(h) {
  const main = h.slice(h.indexOf("<main"), h.lastIndexOf("</main>"));
  return [...main.matchAll(/<a href="(https:\/\/pgdb\.org\/files\/\d+\/download)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<span[^>]*>([\s\S]*?)<\/span>/g)]
    .map((m) => ({ t: strip(m[2]), u: m[1], k: strip(m[3]).split("·")[0].trim() }));
}

function parseLinks(h, k) {
  const out = [];
  for (const m of h.matchAll(/<li id="link-\d+"[^>]*>([\s\S]*?)<\/li>/g)) {
    const a = m[1].match(/<a href="([^"]+)"[^>]*>([\s\S]*?)<span[^>]*>（外部サイト/);
    if (!a) continue;
    const meta = strip(m[1].slice(m[1].lastIndexOf("外部サイト")));
    out.push({ t: strip(a[2]), u: unesc(a[1]), k, d: meta.match(/(\d{4})年(\d+)月(\d+)日/)?.slice(1, 4).map((x) => x.padStart(2, "0")).join("-") || "" });
  }
  return out;
}

async function fetchGame(id) {
  const h = await get(`/games/${id}`);
  if (!h) return null;
  const g = parseGame(h, id);
  if (g.fcount > g.files.length) { const f = await get(`/games/${id}/files`); if (f) g.files = parseFiles(f); }
  g.links = [];
  if (g.rules) { const l = await get(`/games/${id}/links?type=7`); if (l) g.links.push(...parseLinks(l, "ルール")); }
  if (g.aids) { const l = await get(`/games/${id}/links?type=8`); if (l) g.links.push(...parseLinks(l, "プレイエイド")); }
  delete g.fcount; delete g.rules; delete g.aids;
  return g;
}

// 対象：所持ゲーム（remove を除く）・プレイしたい（持っていないもの）・ほしいもの。BGG ID ごとに名前の候補を集める
const owned = read("config/owned.json", { games: [] });
const notify = read("config/notify.json", { wish: [] });
const info = read("data/owned-info.json", {});
const cfg = read("config/pgdb.json", { map: {} });
const rm = new Set((owned.remove || []).map(norm));
const targets = new Map();
const add = (bgg, ...names) => {
  const id = bggIdOf(bgg);
  if (!id) return;
  const i = info.games?.[id] || info.exps?.[id] || {};
  const t = targets.get(id) || { id, names: [] };
  for (const n of [...names, i.ja, i.en]) if (n && !t.names.includes(n)) t.names.push(n);
  targets.set(id, t);
};
for (const g of owned.games || []) if (g?.name && !rm.has(norm(g.name))) add(g.bgg, g.name);
for (const p of owned.play || []) add(p.bgg, p.name);
for (const w of notify.wish || []) add(w.bgg, w.q, w.en);

const old = read("data/pgdb.json", {});
const games = old.games || {}, miss = old.miss || {};
const age = (iso) => (iso ? Date.now() - Date.parse(iso) : Infinity);

// 名前で探す
async function find(t) {
  const want = new Set(t.names.map(norm).filter(Boolean));
  const queries = [];
  for (const n of t.names) {
    const q = n.replace(/【[^】]*】|\[[^\]]*\]|（[^）]*）|\([^)]*\)/g, "").replace(/\s*(拡張|エクスパンション)\s*[：:]\s*/, " ").trim();
    if (q && !queries.includes(q)) queries.push(q);
  }
  const seen = new Map();
  for (const q of queries.slice(0, 3)) {
    const h = await get(`/search?q=${encodeURIComponent(q)}`);
    // 1件だけのときはゲームページに直接移る
    const direct = lastUrl.match(/\/games\/(\d+)\/?$/)?.[1];
    if (h && direct) {
      const g = parseGame(h, +direct);
      if (g.bgg === t.id) return fetchGame(+direct);
      continue;
    }
    for (const c of h ? parseSearch(h) : []) {
      const a = norm(c.ja), b = norm(c.orig);
      let s = want.has(a) || want.has(b) ? 3 : [...want].some((w) => w.length >= 3 && (a.includes(w) || w.includes(a) || (b && (b.includes(w) || w.includes(b))))) ? 1 : 0;
      if (s && (!seen.has(c.id) || seen.get(c.id).s < s)) seen.set(c.id, { ...c, s });
    }
    if ([...seen.values()].some((c) => c.s === 3)) break;
  }
  // 名前の一致が強い順 → 評価件数の多い順に、最大4件のページを読んで BGG ID を確かめる
  const cands = [...seen.values()].sort((x, y) => y.s - x.s || y.n - x.n).slice(0, 4);
  const hits = [];
  let noLink = null;   // 名前が完全に一致して、PGDB 側に BGG のリンクがないもの（ほかに一致がなければ採用）
  for (const c of cands) {
    const g = await fetchGame(c.id);
    if (g?.bgg === t.id) { hits.push({ g, s: c.s }); if (c.s === 3) break; }
    else if (g && !g.bgg && c.s === 3 && !noLink) noLink = g;
  }
  hits.sort((x, y) => y.s - x.s || y.g.n - x.g.n);
  return hits[0]?.g || noLink;
}

const list = [...targets.values()].filter((t) => !process.env.ONLY || t.id === process.env.ONLY);
// 古いもの・まだ探していないものから
const order = (t) => (t.id in (cfg.map || {}) ? (games[t.id] ? age(games[t.id].at) : Infinity) : games[t.id] ? age(games[t.id].at) : miss[t.id] ? age(miss[t.id]) - RETRY : Infinity);
list.sort((a, b) => order(b) - order(a));
const sorted = (o) => Object.fromEntries(Object.keys(o).sort((a, b) => a - b).map((k) => [k, o[k]]));
const save = () => writeFileSync("data/pgdb.json", JSON.stringify({ updatedAt: nowIso, source: "play:game (https://pgdb.org/) CC BY-NC-SA 4.0", games: sorted(games), miss: sorted(miss) }, null, 0) + "\n");
let done = 0, found = 0, missed = 0, errors = 0;
for (const t of list) {
  if (Date.now() - t0 > BUDGET) break;
  const fixed = cfg.map?.[t.id];
  const g0 = games[t.id];
  if (!process.env.ONLY) {
    if (fixed === 0) { delete games[t.id]; continue; }
    if (g0 && age(g0.at) < FRESH && (fixed == null || g0.id === fixed)) continue;
    if (!g0 && fixed == null && miss[t.id] && age(miss[t.id]) < RETRY) continue;
  }
  try {
    const g = fixed ? await fetchGame(fixed) : g0 ? await fetchGame(g0.id) : await find(t);
    // 版の対応が切れていたら探し直す
    const ok = g && (fixed || g.bgg === t.id || (!g.bgg && g0)) ? g : !fixed && g0 ? await find(t) : null;
    done++;
    if (ok) { delete ok.bgg; games[t.id] = { ...ok, at: nowIso }; delete miss[t.id]; found++; }
    else { delete games[t.id]; miss[t.id] = nowIso; missed++; }
    if (done % 20 === 0) save();
  } catch (e) {
    errors++;
    console.log(`  × ${t.id} ${t.names[0]}: ${e.message}`);
    if (/^(429|403|5\d\d)/.test(e.message)) { console.log("サイト側の制限・不調のため中断"); break; }
  }
}
// 対象から外れたものは消す
for (const k of Object.keys(games)) if (!targets.has(k)) delete games[k];
for (const k of Object.keys(miss)) if (!targets.has(k)) delete miss[k];
save();
console.log(`PGDB：対象 ${targets.size}・今回 ${done}件（見つかった ${found}・なし ${missed}・エラー ${errors}）・リクエスト ${reqs}・登録済み ${Object.keys(games).length}・未登録 ${Object.keys(miss).length}・${Math.round((Date.now() - t0) / 1000)}秒`);
