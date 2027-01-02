// 友人に見せる用の所持ゲーム一覧（12/19）：config/owned.json と data/owned-info.json などから、share.html が読む軽い data/share.json を作る
// 出すのは名前・箱絵・人数・時間・重さ・発売年・拡張だけ。状態タグ（売却候補・ひよこの杜など）・相場・メモ・評価・スリーブは出さない
// 到着予定（まだ届いていない）と config の remove は除く。拡張・関連作品・独立拡張は本体の下にまとめる（アプリの所持ゲームと同じ。top＝関連作品・独立拡張＝モザイクで本体の横に同じ大きさ）
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const read = (f, d) => (existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : d);
const cfg = read("config/owned.json", { games: [] });
const info = read("data/owned-info.json", {});
const imgs = read("data/img.json", {});
const bgg = read("data/bgg.json", {});

// app.js と同じ計算
const norm = (s) => (s || "").normalize("NFKC").toLowerCase().replace(/[\s・:：\-－〜~!！?？「」『』【】()（）\[\]、。,.]/g, "");
const bggId = (g) => String(g.bgg || "").match(/boardgame(?:expansion|accessory)?\/(\d+)/)?.[1];
const oinfo = (g) => info.games?.[bggId(g)] || info.exps?.[bggId(g)] || null;
const fnv36 = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); };
const imgKey = (u) => /geekdo-images\.com\/.*\/pic(\d+)\.[a-z]+$/i.exec(u || "")?.[1] || (/^https?:\/\//.test(u || "") ? "u" + fnv36(u) : null);
const hiImg = new Set(imgs.ok || []), meta = imgs.meta || {};
const hq = (u) => { const id = imgKey(u); return id && hiImg.has(id) ? `data/img/${id}.webp${meta[id]?.t ? "?t=" + meta[id].t : ""}` : u || ""; };
const aspect = (u) => meta[imgKey(u)]?.a || null;
const bodogeSlug = (g) => String(g.bodoge || "").match(/(?:games\/)?([a-z0-9][a-z0-9-]*)\/?$/)?.[1] || "";
function art(name) {
  const gs = bgg.games;
  if (!gs || !name) return "";
  const base = name.replace(/【[^】]*】|\[[^\]]*\]|（[^）]*）|\([^)]*\)/g, "").trim();
  for (const k of [name, base, base.split(/[：:]/)[0]]) { const v = gs[norm(k)]; if (v && !v.miss) return v.thumb || v.image; }
  return "";
}
// 箱の大きさ（owned.js の boxSize と同じ）：手動（g.box）→ 手動の寸法 → 選んだ版の寸法 → BGG。長い辺 17cm 未満＝小・29cm 以上＝大
function boxSize(g) {
  const i = oinfo(g);
  const v = g.img && (i?.versions || []).find((x) => (x.thumb === g.img || x.image === g.img) && x.size);
  const raw = g.dims || v?.size || i?.box || null, cm = raw ? [...raw].sort((a, b) => b - a) : null;
  const L = cm ? Math.max(cm[0], cm[1]) : 0;
  return { t: g.box || (cm ? (L < 17 ? "S" : L < 29 ? "M" : "L") : "M"), L: g.box ? { L: 30, M: 24, S: 13 }[g.box] : L || null };
}
const rawImg = (g) => g.img || oinfo(g)?.thumb || info.bodoge?.[bodogeSlug(g)]?.img || art(g.name);

const rm = new Set((cfg.remove || []).map(norm));
const games = (cfg.games || []).filter((g) => g?.name && !rm.has(norm(g.name)) && !(g.flags || []).includes("incoming"));

// 本体と拡張のまとまり（owned.js の ownedGroups と同じ探し方）
const byName = new Map(), byId = new Map();
for (const g of games) {
  for (const k of [norm(g.name), norm(oinfo(g)?.en)]) if (k && !byName.has(k)) byName.set(k, g);
  const id = bggId(g);
  if (id && !byId.has(id)) byId.set(id, g);
}
const isExp = (g) => /boardgameexpansion/.test(g.bgg || "") || oinfo(g)?.type === "boardgameexpansion";
const standalone = (g) => g.standalone ?? (!!g.parent && oinfo(g)?.type === "boardgame");
const findParent = (g) => {
  let p = g.parent ? byName.get(norm(g.parent)) : null;
  if (!p && !g.parent && isExp(g)) for (const b of oinfo(g)?.bases || []) { const x = byId.get(b.id); if (x && x !== g) { p = x; break; } }
  return p && p !== g ? p : null;
};
const kids = new Map(), bases = [];
for (const g of games) {
  let cur = g, p;
  const seen = new Set([g]);
  while ((p = findParent(cur)) && !seen.has(p)) { seen.add(p); cur = p; }
  if (cur === g) bases.push(g);
  else { if (!kids.has(cur)) kids.set(cur, []); kids.get(cur).push(g); }
}

// 拡張は本体名を省く（owned.js の ownedTitle と同じ）
const cut = (t, p) => (p && t.startsWith(p) ? t.slice(p.length).replace(/^[\s：:–—-]*(拡張[：:]?)?\s*/, "").trim() : t) || t;
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== "" && v != null && !(Array.isArray(v) && !v.length)));
function item(g, parent) {
  const i = oinfo(g) || {}, u = rawImg(g);
  const en = i.en && norm(i.en) !== norm(g.name) ? i.en : "";
  return clean({
    n: parent ? cut(cut(g.name, parent.name), oinfo(parent)?.en) : g.name,
    e: parent ? (en && cut(en, oinfo(parent)?.en)) : en,
    i: hq(u), a: aspect(u),
    top: parent && (g.related || standalone(g)) ? 1 : null, f: parent && g.rec ? 1 : null,   // 拡張・関連作だけにおすすめ（1/2 ユーザー「関連作だけを選べない」）
    s: boxSize(g).t, cm: boxSize(g).L, tr: i.minTime && i.maxTime && i.minTime !== i.maxTime ? `${i.minTime}〜${i.maxTime}` : null, r: i.rating ? +i.rating.toFixed(2) : null,
    p: i.minp ? [i.minp, i.maxp || i.minp] : null, best: i.best, t: i.maxTime || i.time || i.minTime || null,
    w: i.weight ? +i.weight.toFixed(2) : null, y: i.year, b: bggId(g) ? `https://boardgamegeek.com/${isExp(g) ? "boardgameexpansion" : "boardgame"}/${bggId(g)}` : "",
  });
}
// 並びは config の順（登録順）。画面で「最近入った順」に使う
// f＝おすすめ（画面の「👍 友人におすすめ」＝owned の rec。見せる用ページで先頭に。12/31）、mr＝自分の評価・bt＝買った時期（本体とまとめたもののいちばん新しいもの。おすすめ順の並びに使う。数値は画面に出さない）
// k＝投票（友人の「プレイしたい！」「興味ある！」。Supabase の votes.game）の鍵：BGG ID か "n:"＋名前。owned.js の voteKey と同じ
const list = bases.map((g, idx) => clean({ ...item(g), k: bggId(g) || "n:" + norm(g.name), o: idx, f: g.rec || (kids.get(g) || []).some((k) => k.rec) ? 1 : null, fb: g.rec ? 1 : null, mr: +g.rate || null, bt: [g, ...(kids.get(g) || [])].map((x) => x.bought || "").sort().pop() || null, x: (kids.get(g) || []).map((k) => item(k, g)) }));
const out = { updatedAt: new Date().toISOString(), count: list.length, expCount: list.reduce((s, g) => s + (g.x?.length || 0), 0), games: list };
const prev = read("data/share.json", null);
if (!prev || JSON.stringify({ ...prev, updatedAt: 0 }) !== JSON.stringify({ ...out, updatedAt: 0 })) writeFileSync("data/share.json", JSON.stringify(out));
console.log(`見せる用一覧：本体 ${out.count}・拡張 ${out.expCount}`);
