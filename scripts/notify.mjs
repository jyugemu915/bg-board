// ショップの再入荷・販売開始・メーカーの新商品を、GitHub の Issue にしてプッシュ通知する（GitHub アプリで受け取る）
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
const watch = (cfg.watch || []).map(norm).filter(Boolean);
const hit = (t) => watch.find((w) => norm(t).includes(w));
const allNewFrom = new Set(cfg.allNewFrom || []);   // 新商品を全部知らせるショップ（メーカー）
const quiet = new Set(cfg.quietRestockFrom || []);  // 再入荷は気になるゲームだけ知らせるショップ

const ps = prev.shopState || {}, cs = cur.shopState || {};
const shopItems = (cur.items || []).filter((i) => i.label === "ショップ");
const out = [];
for (const i of shopItems) {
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

if (process.env.TEST) out.push({ title: "テスト通知（届いていれば設定OK）", url: "https://jyugemu915.github.io/bg-board/", source: "bg-board", kind: "販売開始", w: true });
if (!out.length) { console.log("通知なし"); process.exit(0); }
const order = { 再入荷: 0, 販売開始: 1, 新商品: 2, 発売日: 3, "発売日の変更": 4 };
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
