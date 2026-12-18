// 積みゲー集計の記録（12/18）：config/owned.json の未開封・未訳・未プレイの件数を、日本時間の日付ごとに data/tsumi.json へ
// 画面（tsumi.js）と同じ数え方：到着予定は除く。b＝本体だけ（parent なし・関連作品・独立拡張）、a＝拡張も
// 値は [未開封, 未訳, 未プレイ, どれか1つ以上, 所持]。同じ日は上書き（その日の最後の状態）
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const cfg = JSON.parse(readFileSync("config/owned.json", "utf8"));
const info = existsSync("data/owned-info.json") ? JSON.parse(readFileSync("data/owned-info.json", "utf8")) : {};
const out = existsSync("data/tsumi.json") ? JSON.parse(readFileSync("data/tsumi.json", "utf8")) : { days: {} };
const KEYS = ["unopened", "untranslated", "unplayed"];
const bggId = (g) => String(g.bgg || "").match(/boardgame(?:expansion|accessory)?\/(\d+)/)?.[1];
const type = (g) => (info.games?.[bggId(g)] || info.exps?.[bggId(g)])?.type;
const isStandalone = (g) => g.standalone ?? (!!g.parent && type(g) === "boardgame");
const isBase = (g) => !g.parent || !!g.related || isStandalone(g);
const has = (g, k) => (g.flags || []).includes(k);

const games = (cfg.games || []).filter((g) => g?.name && !has(g, "incoming"));
const count = (list) => [...KEYS.map((k) => list.filter((g) => has(g, k)).length), list.filter((g) => KEYS.some((k) => has(g, k))).length, list.length];
const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const rec = { b: count(games.filter(isBase)), a: count(games) };
out.days ||= {};
if (JSON.stringify(out.days[day]) !== JSON.stringify(rec)) {
  out.days[day] = rec;
  out.days = Object.fromEntries(Object.entries(out.days).sort(([a], [b]) => a.localeCompare(b)));
  out.updatedAt = new Date().toISOString();
  // 1日1行で読みやすく
  const days = Object.entries(out.days).map(([d, v]) => `  ${JSON.stringify(d)}: ${JSON.stringify(v)}`).join(",\n");
  writeFileSync("data/tsumi.json", `{\n "updatedAt": ${JSON.stringify(out.updatedAt)},\n "days": {\n${days}\n }\n}\n`);
}
console.log(`積みゲー ${day}`, JSON.stringify(rec));
