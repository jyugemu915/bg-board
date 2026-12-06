// 所持ゲームの拡張・プロモの新着を見張る（12/6）
// 所持ゲーム（本体）の BGG の拡張一覧を1日1回まとめて読み、前回なかった拡張・プロモが現れたら data/exp-watch.json の items に入れる
// 最初の1回は、owned-info の拡張一覧から「今年以降・発売年なし（これから）」のものを items に入れて始める（seen: null）
// items：{ id, name, base（本体のBGG ID）, year, thumb, type, promo, fan, seen（見つけた日時。最初の分は null） }
import { readFile, writeFile } from "node:fs/promises";

const TOKEN = process.env.BGG_TOKEN;
if (!TOKEN) { console.log("BGG_TOKEN が未設定のためスキップ"); process.exit(0); }
const EVERY_H = 20;      // 見張る間隔（時間）
const KEEP_DAYS = 400;   // items を残す日数（見つけた日から）
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const read = (p, d) => readFile(new URL(p, import.meta.url)).then((b) => JSON.parse(b)).catch(() => d);
const idOf = (url) => String(url || "").match(/boardgame(?:expansion|accessory)?\/(\d+)/)?.[1];
const dec = (s = "") => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&quot;/g, '"').replace(/&apos;|&#039;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
async function api(path) {
  for (let i = 0; i < 5; i++) {
    const res = await fetch("https://boardgamegeek.com/xmlapi2/" + path, { headers: { Authorization: `Bearer ${TOKEN}` } });
    if (res.status === 202 || res.status === 429 || res.status >= 500) { await sleep(5000); continue; }
    if (!res.ok) throw new Error(`${res.status} ${path}`);
    return await res.text();
  }
  throw new Error("BGGが混雑しています");
}
const items = (xml) => [...xml.matchAll(/<item type="(\w+)" id="(\d+)">([\s\S]*?)<\/item>/g)].map(([, type, id, x]) => ({ type, id, x }));
const val = (x, tag, type) => dec(x.match(new RegExp(`<${tag}${type ? ` type="${type}"` : ""}[^>]*value="([^"]*)"`))?.[1] || "");
const txt = (x, tag) => dec(x.match(new RegExp(`<${tag}>([^<]+)</${tag}>`))?.[1] || "").trim();
const isPromo = (n) => /\bpromo|promotional|プロモ/i.test(n);

const owned = await read("../config/owned.json", { games: [] });
const info = await read("../data/owned-info.json", { games: {}, exps: {} });
const db = await read("../data/exp-watch.json", { known: {}, items: [] });
if (db.checkedAt && Date.now() - Date.parse(db.checkedAt) < EVERY_H * 3600e3 && !process.env.FORCE) { console.log("前回から間がないのでスキップ"); process.exit(0); }

const ownedIds = new Set((owned.games || []).map((g) => idOf(g.bgg)).filter(Boolean));
// 本体＝config で parent がないもの
const bases = [...new Set((owned.games || []).filter((g) => !g.parent).map((g) => idOf(g.bgg)).filter(Boolean))];
const first = !Object.keys(db.known).length;
const found = [];   // 今回はじめて見つけた [拡張ID, 本体ID]
let ok = 0;
for (let i = 0; i < bases.length; i += 20) {
  const ids = bases.slice(i, i + 20);
  try {
    for (const it of items(await api(`thing?id=${ids.join(",")}`))) {
      const exps = [...it.x.matchAll(/<link type="boardgameexpansion" id="(\d+)" value="[^"]*"( inbound="true")?/g)].filter((m) => !m[2]).map((m) => m[1]);
      const prev = db.known[it.id];
      if (prev) { const s = new Set(prev); for (const e of exps) if (!s.has(e)) found.push([e, it.id]); }
      db.known[it.id] = exps;
      ok++;
    }
  } catch (e) { console.log("ERR", e.message); if (/401|403/.test(e.message)) break; }
  await sleep(2500);
}
console.log(`本体 ${ok}/${bases.length} を確認、新しい拡張 ${found.length} 件`);

const have = new Set(db.items.map((x) => x.id));
// 最初の1回：owned-info の拡張から、今年以降・発売年なしのものを入れる
if (first) {
  const y = new Date().getFullYear();
  for (const [bid, g] of Object.entries(info.games || {})) {
    if (!bases.includes(bid)) continue;
    for (const e of g.expansions || []) {
      const x = info.exps?.[e.id];
      if (!x || ownedIds.has(e.id) || have.has(e.id) || (x.year && x.year < y) || /fan[ -]?(expansion|erweiterung|made)|\(fan|fan-/i.test(x.en || e.name)) continue;
      db.items.push({ id: e.id, name: x.en || e.name, base: bid, year: x.year || null, thumb: x.thumb || "", type: "boardgameexpansion", promo: isPromo(x.en || e.name), seen: null });
      have.add(e.id);
    }
  }
  console.log(`最初の登録：${db.items.length} 件`);
}
// 新しく見つけた拡張の詳細（名前・発売年・箱絵・ファン拡張か）
const todo = found.filter(([e]) => !have.has(e) && !ownedIds.has(e));
for (let i = 0; i < todo.length; i += 20) {
  const part = todo.slice(i, i + 20), baseOf = Object.fromEntries(part);
  try {
    for (const it of items(await api(`thing?id=${part.map((x) => x[0]).join(",")}`))) {
      const name = val(it.x, "name", "primary");
      const fan = /<link type="boardgamefamily"[^>]*value="[^"]*Fan Expansion/i.test(it.x);
      db.items.push({ id: it.id, name, base: baseOf[it.id], year: +val(it.x, "yearpublished") || null, thumb: txt(it.x, "thumbnail"), type: it.type, promo: isPromo(name), fan, seen: new Date().toISOString() });
      console.log("NEW", it.id, name, "←", baseOf[it.id]);
    }
  } catch (e) { console.log("ERR detail", e.message); }
  await sleep(2500);
}
db.items = db.items.filter((x) => !x.seen || Date.now() - Date.parse(x.seen) < KEEP_DAYS * 864e5);
db.checkedAt = new Date().toISOString();
await writeFile(new URL("../data/exp-watch.json", import.meta.url), JSON.stringify(db) + "\n");
