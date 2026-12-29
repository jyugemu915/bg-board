// ショップの再入荷・販売開始・メーカーの新商品、ほしいものの値下がり（data/wish-price.json）を、GitHub の Issue にしてプッシュ通知する（GitHub アプリで受け取る）
// fetch.mjs のあとに実行。前回保存した data/news.json（git の HEAD）と今回のものを比べる
// 環境変数：GITHUB_TOKEN（issues: write）、GITHUB_REPOSITORY、DRY=1 なら送らずに表示だけ、PREV=比べるコミット（既定 HEAD）
import { readFile } from "node:fs/promises";
import { execSync } from "node:child_process";

const cfg = JSON.parse(await readFile("config/notify.json", "utf8").catch(() => "{}"));
const cur = JSON.parse(await readFile("data/news.json", "utf8"));
let prev;
try { prev = JSON.parse(execSync(`git show ${process.env.PREV || "HEAD"}:data/news.json`, { maxBuffer: 64 << 20 }).toString()); }
catch { console.log("前回の news.json がないので通知しない"); process.exit(0); }

const norm = (s = "") => s.normalize("NFKC").toLowerCase().replace(/[\s・:：'’!！?？\-–—]/g, "");
// 通知の対象：watch（キーワード）＋ wish（ほしいもの。名前・英語名・words。12/6）
const wish = cfg.wish || [];
const watch = [...new Set([...(cfg.watch || []), ...wish.flatMap((w) => [w.q, w.en, ...(w.words || [])])].map(norm).filter((k) => k.length >= 3))];
const hit = (t) => watch.find((w) => norm(t).includes(w));
const allNewFrom = new Set(cfg.allNewFrom || []);   // 新商品を全部知らせるショップ（メーカー）
const quiet = new Set(cfg.quietRestockFrom || []);  // 再入荷は気になるゲームだけ知らせるショップ

// 持っているもの（到着予定も）の商品は知らせない（12/19）。商品名からゲーム名だけを取り出して所持ゲームの名前と完全一致したもの。拡張は別の名前なので残る
const ownedCfg = JSON.parse(await readFile("config/owned.json", "utf8").catch(() => "{}"));
const oinfoAll = JSON.parse(await readFile("data/owned-info.json", "utf8").catch(() => "{}"));
const oinfo = oinfoAll.games || {}, einfo = oinfoAll.exps || {};
const idOf = (url) => String(url || "").match(/boardgame(?:expansion|accessory)?\/(\d+)/)?.[1];
const shopKey = (t = "") => norm(String(t).replace(/※.*$/, "").replace(/【[^】]*】|\[[^\]]*\]|（[^）]*）|\([^)]*\)/g, "").replace(/完全日本語版|日本語版|和訳ルール付き|和訳付き|新版/g, "").replace(/[「」『』【】()（）\[\]、。,.]/g, ""));
const ownedKeys = new Set((ownedCfg.games || []).flatMap((g) => { const x = oinfo[idOf(g.bgg)] || einfo[idOf(g.bgg)] || {}; return [g.name, g.nameEn, x.en, x.ja]; }).filter(Boolean).map(shopKey).filter((k) => k.length >= 2));
const ps = prev.shopState || {}, cs = cur.shopState || {};
const shopItems = (cur.items || []).filter((i) => i.label === "ショップ");
const out = [];
for (const i of shopItems) {
  if (ownedKeys.has(shopKey(i.title))) continue;
  const p = ps[i.url], c = cs[i.url] || {};
  const w = hit(i.title);
  let kind = "";
  if (c.saleAt && c.saleAt !== p?.saleAt) kind = p?.status === "sold" ? "再入荷" : "販売開始";
  else if (!p && c.firstSeen !== null) kind = "新商品";
  if (!kind) continue;
  const ok = w || (kind === "新商品" ? allNewFrom.has(i.source) : !quiet.has(i.source));
  if (ok) out.push({ ...i, kind, w });
}
// 発売カレンダー：気になるゲームの発売日が新しく出た・変わった
const pr = Object.fromEntries((prev.releases || []).map((r) => [r.key, r.date]));
for (const r of cur.releases || []) {
  if (r.type !== "発売" || !hit(r.game) || pr[r.key] === r.date) continue;
  const l = r.links?.[0] || {};
  out.push({ title: r.game, url: l.url || "", source: l.source || "発売カレンダー", kind: pr[r.key] ? "発売日の変更" : "発売日", date: r.label || r.date, w: true });
}

// 所持ゲームの拡張・プロモ（12/6）：exp-watch.mjs が新しく見つけたもの＋記事・商品のタイトルに所持ゲームの名前と「拡張・プロモ」があるもの
const baseName = {};
for (const g of ownedCfg.games || []) if (!g.parent && idOf(g.bgg)) baseName[idOf(g.bgg)] = g.name;
let prevEW = { items: [] };
try { prevEW = JSON.parse(execSync(`git show ${process.env.PREV || "HEAD"}:data/exp-watch.json`).toString()); } catch {}
const curEW = JSON.parse(await readFile("data/exp-watch.json", "utf8").catch(() => '{"items":[]}'));
const seenBefore = new Set((prevEW.items || []).map((x) => x.id));
// ほしいもの（wish）の BGG の情報が変わった（発売年が付いた・変わった）
const wishIds = new Set(wish.map((w) => idOf(w.bgg)).filter(Boolean));
const pEW = Object.fromEntries((prevEW.items || []).map((x) => [x.id, x]));
for (const x of curEW.items || []) {
  if (!wishIds.has(String(x.id)) || !pEW[x.id] || pEW[x.id].year === x.year || !x.year) continue;
  out.push({ title: `${x.name}（ほしいもの）：発売年 ${x.year}`, url: `https://boardgamegeek.com/boardgameexpansion/${x.id}`, source: "BGG", kind: "発売日の変更", date: String(x.year), w: true });
}
for (const x of curEW.items || []) {
  if (!x.seen || x.fan || seenBefore.has(x.id)) continue;
  out.push({ title: `${x.name}（${baseName[x.base] || "所持ゲーム"}の${x.promo ? "プロモ" : "拡張"}）`, url: `https://boardgamegeek.com/boardgameexpansion/${x.id}`, source: "BGG", kind: "拡張", date: x.year ? String(x.year) : "", w: true });
}
const EXP_WORD = /拡張|エクスパンション|プロモ|追加セット|expansion|promo/i;
const ownedNames = [...new Set((ownedCfg.games || []).filter((g) => !g.parent).flatMap((g) => [g.name, oinfo[idOf(g.bgg)]?.en]).filter(Boolean).map(norm).filter((n) => n.length >= 3))];
const prevUrls = new Set((prev.items || []).map((i) => i.url));
const prevSrc = new Set((prev.sources || []).map((s) => s.name));
for (const i of cur.items || []) {
  if (prevUrls.has(i.url) || !EXP_WORD.test(i.title) || out.some((o) => o.url === i.url)) continue;
  if (i.label === "ショップ" && ownedKeys.has(shopKey(i.title))) continue;   // 持っている拡張の商品
  if (i.kind === "blog" && (!prevSrc.has(i.source) || /レビュー|リプレイ|戦略|review/i.test(i.title))) continue;   // ブログ：足したばかりの分と、感想記事は知らせない
  const t = norm(i.title), nm = ownedNames.find((n) => t.includes(n));
  if (nm) out.push({ ...i, kind: i.label === "ショップ" ? "拡張の商品" : "拡張の記事", w: true });
}

// ほしいもののクラファンが始まった（12/29。data/crowd.json の海外・ボドファンに新しく出たもの）
let prevCF = null;
try { prevCF = JSON.parse(execSync(`git show ${process.env.PREV || "HEAD"}:data/crowd.json`, { maxBuffer: 64 << 20 }).toString()); } catch {}
const curCF = JSON.parse(await readFile("data/crowd.json", "utf8").catch(() => "{}"));
const cfIds = new Set([...(prevCF?.world || []), ...(prevCF?.bodofun || [])].map((p) => p.id));
// 英字の名前は単語の区切りで比べる（Pock が Pocket に当たらないように）
const wtext = (s = "") => s.normalize("NFKC").toLowerCase().replace(/['’]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const cfKeys = [...new Set([...(cfg.watch || []), ...wish.flatMap((w) => [w.q, w.en, ...(w.words || [])])].filter(Boolean).map(wtext).filter((k) => k.length >= 3))];
const cfHit = (t) => cfKeys.some((k) => (/^[\x20-\x7e]+$/.test(k) ? ` ${wtext(t)} `.includes(` ${k} `) : wtext(t).includes(k)));
for (const p of prevCF ? [...(curCF.world || []), ...(curCF.bodofun || [])] : []) {
  if (!cfIds.has(p.id) && cfHit(p.title)) out.push({ title: p.title, url: p.url, source: p.site, kind: "クラファン開始", w: true });
}

// ほしいものの値段・在庫（scripts/wish-price.mjs → data/wish-price.json。12/18）：値下がり・再入荷・販売開始・目標価格
let prevWP = null;
try { prevWP = JSON.parse(execSync(`git show ${process.env.PREV || "HEAD"}:data/wish-price.json`, { maxBuffer: 64 << 20 }).toString()).items; } catch {}
const curWP = JSON.parse(await readFile("data/wish-price.json", "utf8").catch(() => "{}")).items || {};
const yen = (n) => `${Number(n).toLocaleString("ja-JP")}円`;
const where = (m) => `${m.shop}${m.seller ? " " + m.seller : ""}`;
for (const [q, c] of Object.entries(prevWP ? curWP : {})) {
  const p = prevWP[q];
  if (!p || !c.min) continue;   // 前回なし（追加したばかり）・今回在庫なしは知らせない
  const base = { url: c.min.url, source: where(c.min), price: yen(c.min.price), w: true };
  if (!p.inStock) out.push({ ...base, title: `${q}（${c.min.title}）`, kind: p.everStock ? "再入荷" : "販売開始" });
  else if (p.min && c.min.price < p.min.price && (p.min.price - c.min.price >= 100 || c.min.price <= p.min.price * 0.97)) {
    const best = !p.low || c.min.price < p.low.price;
    out.push({ ...base, title: `${q}：${yen(p.min.price)} → ${yen(c.min.price)}${best ? "（これまでの最安）" : ""}`, kind: "値下がり" });
  }
  if (c.target && c.min.price <= c.target && !(p.min && p.min.price <= c.target) && !out.some((o) => o.url === c.min.url && o.kind === "値下がり"))
    out.push({ ...base, title: `${q}：${yen(c.min.price)}（目標 ${yen(c.target)} 以下）`, kind: "目標価格" });
}

if (process.env.TEST) out.push({ title: "テスト通知（届いていれば設定OK）", url: "https://jyugemu915.github.io/bg-board/", source: "bg-board", kind: "販売開始", w: true });
if (!out.length) { console.log("通知なし"); process.exit(0); }
const order = { クラファン開始: -4, 目標価格: -3, 値下がり: -2, 販売開始: -1, 拡張: 0, 拡張の商品: 1, 拡張の記事: 2, 再入荷: -1, 新商品: 5, 発売日: 6, "発売日の変更": 7 };
out.sort((a, b) => (b.w ? 1 : 0) - (a.w ? 1 : 0) || order[a.kind] - order[b.kind]);
const counts = Object.entries(out.reduce((m, x) => ((m[x.kind] = (m[x.kind] || 0) + 1), m), {})).map(([k, n]) => `${k}${n}`).join("・");
const jst = new Date(Date.now() + 9 * 3600e3);
const when = `${jst.getUTCMonth() + 1}/${jst.getUTCDate()} ${String(jst.getUTCHours()).padStart(2, "0")}:${String(jst.getUTCMinutes()).padStart(2, "0")}`;
const top = out.find((x) => x.w) || out[0];
const title = `${out.some((x) => x.w) ? "⭐" : "🛒"} ${counts}：${top.title}${out.length > 1 ? ` ほか${out.length - 1}件` : ""}（${when}）`;
const line = (x) => `- ${x.w ? "⭐ " : ""}**${x.kind}** [${x.title}](${x.url})　${x.source || ""}${x.price ? "・" + x.price : ""}${x.date && x.kind.startsWith("発売日") ? "・" + x.date : ""}`;
const body = `${out.map(line).join("\n")}\n\n[ボードを開く](https://jyugemu915.github.io/bg-board/)\n\n@${cfg.mention || "jyugemu915"}`;
console.log(title + "\n" + body);
if (process.env.DRY) process.exit(0);

const repo = process.env.GITHUB_REPOSITORY;
const api = (path, method, data) => fetch(`https://api.github.com/repos/${repo}${path}`, {
  method, headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json", "Content-Type": "application/json" },
  body: JSON.stringify(data) }).then(async (r) => { if (!r.ok) throw new Error(`${r.status} ${await r.text()}`); return r.json(); });
const iss = await api("/issues", "POST", { title, body, labels: ["通知"] });
// 通知は届くので、一覧が散らからないようすぐ閉じる
await api(`/issues/${iss.number}`, "PATCH", { state: "closed", state_reason: "completed" });
console.log("送信:", iss.html_url);
