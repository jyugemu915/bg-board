// 注目クラファン：ボドファンの募集中プロジェクト一覧 ＋ 登録した Kickstarter プロジェクトの状況 ＋ 海外（world）の新着
// 海外の新着は、Gamefound の公式公開API（募集中）と、Tabletop Sentinel の週1回のまとめ記事（Kickstarter など）から。Kickstarter の一覧ページは読めない（403）
import { readFile, writeFile } from "node:fs/promises";

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url) {
  const res = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "ja" }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return await res.text();
}
const dec = (s = "") => s.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const num = (s) => (s ? +String(s).replace(/[^\d.]/g, "") : null);
const read = (p, d) => readFile(new URL(p, import.meta.url)).then((b) => JSON.parse(b)).catch(() => d);

// ---- ボドファン ----
async function bodofun() {
  const base = "https://bodofun.hoobby.net";
  const list = await get(base + "/projects");
  const slugs = [...new Set([...list.matchAll(/href="\/projects\/([\w-]+)"/g)].map((m) => m[1]))].slice(0, 40);
  const out = [];
  for (const slug of slugs) {
    try {
      const h = await get(`${base}/projects/${slug}`);
      const og = (k) => dec(h.match(new RegExp(`<meta[^>]+property="og:${k}"[^>]+content="([^"]*)"`, "i"))?.[1] || "");
      const title = og("title").replace(/\s*\|\s*クラウドファンディング.*$/, "").trim();
      const total = num(h.match(/class="total font-number">([^<]+)</)?.[1]);
      const goal = num(h.match(/目標\s*<span class="font-number">([^<]+)</)?.[1]);
      const rate = num(h.match(/目標達成率<\/span>\s*<div>\s*<span class="font-number emphasis">([\d,]+)</)?.[1]);
      const end = +(h.match(/data-target="jsCountDown" data-time="(\d+)"/)?.[1] || 0);
      const delivery = dec(h.match(/ご提供予定時期[：:]\s*([^<]+)</)?.[1]?.trim() || "").replace(/^ご提供予定時期[：:]\s*/, "");
      const owner = dec(h.match(/project-owner[^>]*>[\s\S]{0,400}?<(?:a|span|div)[^>]*class="[^"]*name[^"]*"[^>]*>\s*([^<]+)</)?.[1]?.trim() || "");
      out.push({ site: "ボドファン", id: "bodofun:" + slug, title, url: `${base}/projects/${slug}`, image: og("image"),
        total, goal, rate, currency: "¥", end: end ? new Date(end * 1000).toISOString() : null, delivery, owner });
    } catch (e) { console.log("skip", slug, e.message); }
    await sleep(500);
  }
  return out;
}

// ---- Kickstarter（ページ本体は取れないので stats.json のみ）----
async function kickstarter(url) {
  const m = url.match(/kickstarter\.com\/projects\/([\w-]+)\/([\w-]+)/);
  if (!m) throw new Error("URLの形式が違います");
  const j = JSON.parse(await get(`https://www.kickstarter.com/projects/${m[1]}/${m[2]}/stats.json?v=1`)).project || {};
  return { site: "Kickstarter", id: "ks:" + m[1] + "/" + m[2], url: `https://www.kickstarter.com/projects/${m[1]}/${m[2]}`,
    title: m[2].replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()), backers: j.backers_count ?? null,
    total: j.pledged ? Math.round(+j.pledged) : null, state: j.state || "", stateAt: j.state_changed_at ? new Date(j.state_changed_at * 1000).toISOString() : null };
}

// ---- 海外の新着（12/29）----
const BOT = "bg-board personal feed reader";
async function getBot(url) {
  const res = await fetch(url, { headers: { "User-Agent": BOT }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return await res.text();
}
async function gamefound() {
  const list = JSON.parse(await getBot("https://gamefound.com/api/public/projects/getActiveCrowdfundingProjects"));
  if (!Array.isArray(list)) throw new Error("一覧の形式が違います");
  return list.map((p) => ({ site: "Gamefound", id: `gf:${p.creatorUrlName}/${p.projectUrlName}`.toLowerCase(), title: p.projectName, url: p.projectHomeUrl,
    image: p.projectImageUrl || "", desc: p.shortDescription || "", owner: p.creatorName || "", currency: p.currencyShortName || "",
    total: p.fundsGathered != null ? Math.round(p.fundsGathered) : null, rate: p.campaignGoal ? Math.floor((p.fundsGathered / p.campaignGoal) * 100) : null,
    backers: p.backerCount ?? null, start: p.campaignStartDate || null, end: p.campaignEndDate || null }));
}
const SENTINEL = "https://www.tabletopsentinel.com";
const plain = (s = "") => dec(s.replace(/<[^>]+>/g, "")).replace(/&#x27;/g, "'").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
// まとめ記事の「BOARD/CARD GAMES」「WARGAMES」の見出しの中だけを読む（RPG・ミニチュアは除く）
export function parseWeekly(html, date) {
  const out = [];
  let on = false;
  // 見出しは <h2> の回と <p><strong> の回がある
  for (const [, tag, p] of html.matchAll(/<(h2|p)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const t = plain(p);
    if (tag.toLowerCase() === "h2" || (!/<a\s/i.test(p) && /^<strong>/i.test(p) && t === t.replace(/[a-z]{4,}/g, ""))) { on = /^(BOARD|CARD|WARGAMES)/.test(t); continue; }
    if (!on) continue;
    const m = p.match(/<a[^>]+href="(https:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    if (!m) continue;
    const url = dec(m[1]).split("?")[0];
    const ks = url.match(/kickstarter\.com\/projects\/([\w-]+)\/([\w-]+)/), gf = url.match(/gamefound\.com\/(?:\w\w\/)?projects\/([\w-]+)\/([\w-]+)/);
    const bk = url.match(/backerkit\.com\/c\/projects\/([\w-]+)\/([\w-]+)/);
    const k = ks || gf || bk;
    if (!k) continue;
    out.push({ site: ks ? "Kickstarter" : gf ? "Gamefound" : "BackerKit", id: `${ks ? "ks" : gf ? "gf" : "bk"}:${k[1]}/${k[2]}`.toLowerCase(),
      title: plain(m[2]), url, desc: plain(p.split(/<\/strong>/i)[1] || "").replace(/^[“"]|[”"]$/g, ""), owner: plain(p.match(/<strong>([\s\S]*?)<\/strong>/i)?.[1]), start: date });
  }
  return out;
}
async function weekly(done) {
  const html = await getBot(SENTINEL + "/columns/crowdfund-quest");
  const urls = [...new Set([...html.matchAll(/href="(\/columns\/crowdfund-quest\/crowdfund-quest-weekly-(\d\d)-(\d\d)-(\d\d)-[^"]*)"/g)].map((m) => m[1]))].slice(0, 4);
  if (!urls.length) throw new Error("まとめ記事が見つかりません");
  const items = [], pages = [];
  for (const u of urls) {
    if (done.includes(u)) { pages.push(u); continue; }   // 読んだ記事は読み直さない
    const [, d, m, y] = u.match(/weekly-(\d\d)-(\d\d)-(\d\d)/);
    await sleep(1000);
    const got = parseWeekly(await getBot(SENTINEL + u), `20${y}-${m}-${d}T00:00:00.000Z`);
    if (got.length) pages.push(u);
    items.push(...got);
  }
  return { items, pages };
}

const prevData = await read("../data/crowd.json", {});
const cfg = await read("../config/crowd-watch.json", { kickstarter: [], other: [] });
const status = [];
let bodo = [];
try { bodo = await bodofun(); status.push({ name: "ボドファン", ok: true, n: bodo.length }); }
catch (e) { status.push({ name: "ボドファン", ok: false, error: e.message }); }
const watch = [];
for (const w of cfg.kickstarter || []) {
  const url = typeof w === "string" ? w : w.url;
  try { const r = await kickstarter(url); if (w.title) r.title = w.title; if (w.image) r.image = w.image; watch.push(r); }
  catch (e) { status.push({ name: url, ok: false, error: e.message }); }
  await sleep(500);
}
for (const w of cfg.other || []) watch.push({ site: w.site || "その他", id: "other:" + w.url, ...w });
// 海外：失敗した情報源は前回の分を残す
const world = new Map();
const prevWorld = prevData.world || [];
let pages = prevData.worldPages || [];
let gfOk = false;
try { for (const p of await gamefound()) world.set(p.id, p); gfOk = true; status.push({ name: "Gamefound", ok: true, n: world.size }); }
catch (e) { status.push({ name: "Gamefound", ok: false, error: e.message }); }
let found = [];
try { const w = await weekly(pages); found = w.items; pages = w.pages; status.push({ name: "Kickstarterなどの新着（週1回のまとめ）", ok: true, n: found.length }); }
catch (e) { status.push({ name: "Kickstarterなどの新着（週1回のまとめ）", ok: false, error: e.message }); }
const AGE = 60 * 864e5;
for (const p of [...prevWorld, ...found]) {
  if (world.has(p.id) || Date.now() - Date.parse(p.start || 0) > AGE) continue;
  if (p.site === "Gamefound" && gfOk) continue;   // 募集中の一覧にないものは終了
  if (p.end && Date.parse(p.end) < Date.now()) continue;
  world.set(p.id, p);
}
for (const p of [...world.values()].filter((x) => x.site === "Kickstarter")) {
  try {
    const r = await kickstarter(p.url);
    p.backers = r.backers; p.state = r.state;   // 金額は通貨が分からないので載せない
    if (r.state && r.state !== "live") world.delete(p.id);
  } catch (e) { console.log("skip", p.id, e.message); }
  await sleep(500);
}
const now = new Date().toISOString();
const seenAt = Object.fromEntries(prevWorld.map((p) => [p.id, p.seen]));
const worldList = [...world.values()].map((p) => ({ ...p, seen: seenAt[p.id] || now })).sort((a, b) => (b.start || "").localeCompare(a.start || ""));
await writeFile(new URL("../data/crowd.json", import.meta.url), JSON.stringify({ updatedAt: new Date().toISOString(), status, bodofun: bodo, watch, world: worldList, worldPages: pages }, null, 1));
for (const s of status) console.log(s.ok ? "OK " : "NG ", s.name, s.n ?? s.error);
console.log("watch:", watch.length, "world:", worldList.length);
