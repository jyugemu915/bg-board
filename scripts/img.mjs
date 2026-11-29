// 箱絵の高画質版を作る：元画像を取得し、まわりの単色の余白を切り落として、幅400px前後の webp に縮めて data/img/<key>.webp に保存
// 対象：data/owned-info.json の各ゲームの標準箱絵、data/bgg.json の箱絵（key＝BGGの picID）、
//       ボードゲーマの箱絵（data/owned-info.json の bodoge）と config/owned.json の img（key＝"u"＋URLのハッシュ。app.js の imgKey と同じ計算）
// 版ごとの箱絵（versions）は数が多いので対象外
// 一覧は data/img.json：ok＝作成済みのキー、fail＝失敗回数、meta[key]＝{t: 処理の版, a: 縦÷横, s: 1（斜め・立体の写真かもしれない）, c: 1（余白を切った）}
// alt[ゲームID]＝標準の箱絵が斜めのとき代わりに使う版の箱絵のキー
// 1回の実行で最大 MAX 件。処理の版（T）を上げると、作成済みのものも順に作り直す
import fs from "node:fs";
import sharp from "sharp";

const MAX = 250, TRIES = 3, CONC = 4, T = 2;
const read = (f, d) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return d; } };
const db = read("data/img.json", { ok: [], fail: {} });
const ok = new Set(db.ok), fail = db.fail || {}, meta = db.meta || {};
fs.mkdirSync("data/img", { recursive: true });

// app.js の imgKey と同じ（FNV-1a 32bit → 36進）
const fnv = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); };
const keyOf = (u) => /geekdo-images\.com\/.*\/pic(\d+)\.[a-z]+$/i.exec(u || "")?.[1] || (/^https?:\/\//.test(u || "") ? "u" + fnv(u) : null);
const todo = new Map();
const add = (u) => {
  const id = keyOf(u);
  if (!id || todo.has(id) || (fail[id] || 0) >= TRIES) return;
  if (ok.has(id) && (meta[id]?.t || 0) >= T) return;
  todo.set(id, u);
};
const info = read("data/owned-info.json", {});
for (const g of Object.values(info.games || {})) add(g.image);
for (const g of Object.values(read("data/bgg.json", {}).games || {})) add(g.image);
for (const b of Object.values(info.bodoge || {})) add(b.img);
for (const g of read("config/owned.json", {}).games || []) add(g.img);
// 標準の箱絵が斜め・立体のゲームは、版ごとの箱絵も作る（日本語版→英語版→その他の順に最大10件）。正面のものがあれば alt に入れて画面で代わりに使う
const LANG = (v) => /japanese/i.test(v.lang || v.name || "") ? 0 : /english/i.test(v.lang || v.name || "") ? 1 : 2;
const altCands = {};
for (const [gid, g] of Object.entries(info.games || {})) {
  if (!meta[keyOf(g.image)]?.s) continue;
  const vs = (g.versions || []).filter((v) => v.image && keyOf(v.image) !== keyOf(g.image)).sort((a, b) => LANG(a) - LANG(b)).slice(0, 10);
  altCands[gid] = vs.map((v) => keyOf(v.image));
  for (const v of vs) add(v.image);
}

// まだ作っていないものを先に
const list = [...todo].sort((a, b) => ok.has(a[0]) - ok.has(b[0])).slice(0, MAX);
console.log(`高画質化：対象 ${todo.size} 件のうち ${list.length} 件を処理（作成済み ${ok.size} 件）`);

const dist = (p, q) => Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]), Math.abs(p[2] - q[2]));
async function one([id, url]) {
  try {
    const r = await fetch(url, { headers: { "user-agent": "bg-board (github.com/jyugemu915/bg-board)" } });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const buf = Buffer.from(await r.arrayBuffer());
    // 向きを直し、透過は白に
    const base = await sharp(buf).rotate().flatten({ background: "#ffffff" }).toBuffer();
    const { width: W0, height: H0 } = await sharp(base).metadata();
    // 余白の色：四隅の色がそろっていれば、それを余白とみなす
    const px = await sharp(base).raw().toBuffer({ resolveWithObject: true });
    const at = (x, y) => { const i = (y * px.info.width + x) * px.info.channels; return [px.data[i], px.data[i + 1], px.data[i + 2]]; };
    const corners = [at(1, 1), at(W0 - 2, 1), at(1, H0 - 2), at(W0 - 2, H0 - 2)];
    const bg = corners[0], same = corners.filter((c) => dist(c, bg) <= 24).length;
    let img = base, cut = false;
    if (same >= 3) {
      const t = await sharp(base).trim({ background: { r: bg[0], g: bg[1], b: bg[2] }, threshold: 24 }).toBuffer({ resolveWithObject: true });
      // 切りすぎ（元の55%未満）のときは切らない
      if (t.info.width >= W0 * 0.55 && t.info.height >= H0 * 0.55 && (t.info.width < W0 - 2 || t.info.height < H0 - 2)) { img = t.data; cut = true; }
    }
    // 斜め・立体の写真の目安：余白を切ったあとも、四隅の2つ以上が余白の色のまま（箱が四角く写っていない）
    let skew = false;
    if (same >= 3) {
      const q = await sharp(img).raw().toBuffer({ resolveWithObject: true });
      const w = q.info.width, h = q.info.height, ch = q.info.channels;
      const patch = (x0, y0) => {   // 隅の小さな四角（辺の6%）がほぼ余白の色か
        const s = Math.max(3, Math.round(Math.min(w, h) * 0.06)); let n = 0, m = 0;
        for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
          const xx = x0 ? w - 1 - x : x, yy = y0 ? h - 1 - y : y, i = (yy * w + xx) * ch;
          m++; if (dist([q.data[i], q.data[i + 1], q.data[i + 2]], bg) <= 24) n++;
        }
        return n / m > 0.6;
      };
      skew = [patch(0, 0), patch(1, 0), patch(0, 1), patch(1, 1)].filter(Boolean).length >= 2;
    }
    const out = await sharp(img).resize({ width: 400, height: 640, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 78 }).toFile(`data/img/${id}.webp`);
    ok.add(id); delete fail[id];
    meta[id] = { t: T, a: +(out.height / out.width).toFixed(3), ...(skew ? { s: 1 } : {}), ...(cut ? { c: 1 } : {}) };
  } catch (e) {
    fail[id] = (fail[id] || 0) + 1;
    console.log(`  失敗 ${id}: ${e.message}`);
  }
}
for (let i = 0; i < list.length; i += CONC) await Promise.all(list.slice(i, i + CONC).map(one));

const alt = {};
for (const [gid, ks] of Object.entries(altCands)) { const k = ks.find((k) => ok.has(k) && meta[k] && !meta[k].s); if (k) alt[gid] = k; }
const left = [...todo.keys()].filter((id) => !(ok.has(id) && meta[id]?.t >= T)).length;
fs.writeFileSync("data/img.json", JSON.stringify({ ok: [...ok].sort(), fail, meta, alt, left, updatedAt: new Date().toISOString() }));
console.log(`完了：作成済み ${ok.size} 件、残り ${left} 件、余白を切った ${Object.values(meta).filter((m) => m.c).length} 件、斜めかも ${Object.values(meta).filter((m) => m.s).length} 件、正面の版に切り替え ${Object.keys(alt).length}/${Object.keys(altCands).length} 件、失敗中 ${Object.keys(fail).length} 件`);
