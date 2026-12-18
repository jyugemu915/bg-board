// ほしいもの（config/notify.json の wish）の値段と在庫を、楽天市場・ヨドバシの検索結果から調べて data/wish-price.json に書く（12/18）
// notify.mjs が前回（git の HEAD）と比べて、値下がり・再入荷・販売開始・目標価格をプッシュ通知する
// wish の各項目で使える設定：
//   pw: ["…"]  値段を調べるときの商品名（ショップの商品名にこれが含まれるものだけ拾う）。なければ q と en
//   px: ["…"]  除く語（例：拡張の値段に本体が混ざるとき "本体"）
//   pq: ["…"]  検索に使う語。なければ pw（なければ q と en）
//   target: 4000  この値段以下になったら通知
//   noPrice: true  値段を調べない
// 環境変数：ONLY=名前の一部（その項目だけ調べる。確認用）
import { readFile, writeFile } from "node:fs/promises";

const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const nowIso = new Date().toISOString();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s = "") => s.normalize("NFKC").toLowerCase().replace(/[\s・:：'’!！?？\-–—()（）［］\[\]【】「」『』〈〉<>.,、。/／]/g, "");
// 本体以外の小物・中古は除く
const NOT_GAME = /スリーブ|プレイマット|オーガナイザー|インサート|収納ケース|ストレージ|ステッカー|tシャツ|電子書籍|中古|ジャンク|レンタル/i;
const unesc = (s = "") => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n));
const strip = (s = "") => unesc(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

async function get(url) {
  const r = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "ja,en;q=0.8", Accept: "text/html,*/*" }, redirect: "follow", signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error(`${r.status}`);
  return r.text();
}

// 楽天市場：ジャンル「おもちゃ」（566382。ボードゲームは 566382/566383/207662）の検索結果。ページに入っている __INITIAL_STATE__（安い順）
async function rakuten(q) {
  const h = await get(`https://search.rakuten.co.jp/search/mall/${encodeURIComponent(q)}/566382/?s=2`);
  const i = h.indexOf("window.__INITIAL_STATE__");
  if (i < 0) throw new Error("形式が変わった");
  const s = h.slice(h.indexOf("{", i));
  // JSON の終わりを括弧の数で探す（文字列の中は数えない）
  let d = 0, str = false, esc = false, end = 0;
  for (let k = 0; k < s.length; k++) {
    const c = s[k];
    if (str) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') str = false; continue; }
    if (c === '"') str = true; else if (c === "{") d++; else if (c === "}" && --d === 0) { end = k + 1; break; }
  }
  const items = JSON.parse(s.slice(0, end))?.state?.data?.ichibaSearch?.items || [];
  return items.filter((x) => x?.name && x.price && !x.itemOptions?.used && (!x.genreIdList || x.genreIdList.includes("/566382/"))).map((x) => ({
    shop: "楽天", seller: x.shop?.name || "", title: x.name, url: (x.url || "").split("?")[0], price: +x.price, avail: !x.isSoldOut,
  }));
}

// ヨドバシ：検索結果の一覧（スマホ版）。在庫の表示から在庫の有無を見る
const YODO_OUT = /販売休止|販売を終了|在庫切れ|在庫なし|入荷待ち|受付を終了|生産終了/;
async function yodobashi(q) {
  const h = await get(`https://www.yodobashi.com/?word=${encodeURIComponent(q)}`);
  const out = [];
  for (const b of h.split(/<div[^>]+class="pListBlock/).slice(1)) {
    const sku = b.match(/data-sku="(\d+)"/)?.[1] || b.match(/href(?:Url)?="\/product\/(\d+)\//)?.[1];
    const title = strip(b.match(/<div class="fs14"><strong>([\s\S]*?)<\/strong>/)?.[1] || "");
    const price = +(b.match(/￥([\d,]+)/)?.[1] || "").replace(/,/g, "");
    // 「[ボードゲーム]」「[カードゲーム]」「[知育玩具]」などの分類が付いたものだけ
    if (!sku || !title || !price || !/\[[^\]]*(ゲーム|玩具)[^\]]*\]/.test(title)) continue;
    const stock = strip((b.match(/<li><span class="(?:green|gray|red|orange)[^"]*">([^<]*)<\/span><\/li>/) || [])[1] || "");
    out.push({ shop: "ヨドバシ", seller: "", title, url: `https://www.yodobashi.com/product/${sku}/`, price, avail: !YODO_OUT.test(stock + " " + b.slice(0, 4000).replace(/<[^>]+>/g, " ")), stock });
  }
  return out;
}
const SHOPS = { 楽天: rakuten, ヨドバシ: yodobashi };

const cfg = JSON.parse(await readFile("config/notify.json", "utf8"));
const old = JSON.parse(await readFile("data/wish-price.json", "utf8").catch(() => "{}"));
const oldItems = old.items || {};
const wish = (cfg.wish || []).filter((w) => w?.q && !w.noPrice && (!process.env.ONLY || norm(w.q).includes(norm(process.env.ONLY))));
const shopsStatus = Object.fromEntries(Object.keys(SHOPS).map((k) => [k, { ok: 0, ng: 0, error: "" }]));
const items = process.env.ONLY ? { ...oldItems } : {};

for (const w of wish) {
  const keys = [...new Set((w.pw?.length ? w.pw : [w.q, w.en]).filter(Boolean).map(norm).filter((k) => k.length >= 3))];
  const ex = (w.px || []).map(norm).filter(Boolean);
  const queries = [...new Set((w.pq?.length ? w.pq : w.pw?.length ? w.pw : [w.q, w.en]).filter(Boolean))].slice(0, 3);
  const prev = oldItems[w.q] || {};
  const offers = [];
  for (const [shop, fn] of Object.entries(SHOPS)) {
    let got = [], failed = false;
    for (const q of queries) {
      try { got.push(...await fn(q)); shopsStatus[shop].ok++; }
      catch (e) { failed = true; shopsStatus[shop].ng++; shopsStatus[shop].error = String(e.message || e); }
      await sleep(1500);
    }
    // 取れなかったときは前回の分を使う（取れなかっただけで「在庫切れ→再入荷」と誤通知しないように）
    if (failed && !got.length) { offers.push(...(prev.offers || []).filter((o) => o.shop === shop)); continue; }
    const seen = new Set();
    for (const o of got) {
      const t = norm(o.title);
      if (seen.has(o.url) || !keys.some((k) => t.includes(k)) || ex.some((k) => t.includes(k)) || NOT_GAME.test(o.title)) continue;
      seen.add(o.url); offers.push(o);
    }
  }
  offers.sort((a, b) => (b.avail - a.avail) || a.price - b.price);
  const inStock = offers.filter((o) => o.avail);
  const m = inStock[0];
  const min = m ? { price: m.price, shop: m.shop, seller: m.seller, url: m.url, title: m.title } : null;
  const e = { q: w.q, bgg: w.bgg || "", at: nowIso, offers: offers.slice(0, 8), n: offers.length, inStock: inStock.length, min,
    low: prev.low && (!min || prev.low.price <= min.price) ? prev.low : min ? { price: min.price, at: nowIso } : null,
    everStock: !!(prev.everStock || inStock.length), chg: prev.chg || null, ...(w.target ? { target: w.target } : {}) };
  // 値段が変わったら前の値段を残す（画面の「↓」用）
  if (min && prev.min && min.price !== prev.min.price) e.chg = { from: prev.min.price, to: min.price, at: nowIso };
  items[w.q] = e;
  console.log(`${w.q}: ${offers.length}件・在庫あり${inStock.length}${min ? `・最安 ${min.price}円（${min.shop}${min.seller ? " " + min.seller : ""}）` : ""}`);
}
await writeFile("data/wish-price.json", JSON.stringify({ updatedAt: nowIso, shops: shopsStatus, items }, null, 1) + "\n");
for (const [k, s] of Object.entries(shopsStatus)) console.log(`${s.ng && !s.ok ? "NG" : "OK"} ${k} 成功${s.ok} 失敗${s.ng} ${s.error}`);
