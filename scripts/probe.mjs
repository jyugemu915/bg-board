const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const q = "アズール";
const urls = [
 `https://www.suruga-ya.jp/search?category=&search_word=${encodeURIComponent(q)}`,
 `https://search.rakuten.co.jp/search/mall/${encodeURIComponent(q)}/`,
 `https://shopping.yahoo.co.jp/search?p=${encodeURIComponent(q)}`,
 `https://joshinweb.jp/search?KEYWORD=${encodeURIComponent(q)}`,
 `https://www.yodobashi.com/?word=${encodeURIComponent(q)}`,
 `https://www.amazon.co.jp/s?k=${encodeURIComponent(q)}`,
 `https://www.banesto.jp/`,
 `https://sugorokuya.jp/`,
 `https://tendays.jp/`,
 `https://www.tendaysgames.com/`,
 `https://shop.hobbyjapan.co.jp/`,
 `https://arclightgames.jp/`,
 `https://bodoge.hoobby.net/`,
 `https://www.biccamera.com/bc/category/?q=${encodeURIComponent(q)}`,
 `https://www.mercari.com/jp/search/?keyword=${encodeURIComponent(q)}`,
 `https://www.boardgamegeek.com/`,
];
for (const u of urls) {
  try {
    const r = await fetch(u, { headers: { "User-Agent": UA, "Accept-Language": "ja" }, redirect: "follow", signal: AbortSignal.timeout(20000) });
    const t = await r.text();
    const gen = t.match(/<meta name="generator" content="([^"]+)"/i)?.[1] || (/cdn\.shopify|Shopify\.shop/.test(t) ? "Shopify" : /makeshop/i.test(t) ? "makeshop" : /thebase|base\.shop/i.test(t) ? "BASE" : /futureshop/i.test(t) ? "futureshop" : /ecbeing/i.test(t) ? "ecbeing" : "");
    const prices = (t.match(/[¥￥][\s]*[\d,]{3,}|[\d,]{3,}\s*円/g) || []).length;
    const ld = (t.match(/application\/ld\+json/g) || []).length;
    console.log(`${r.status} ${r.url} len=${t.length} gen=${gen} prices=${prices} ld=${ld} title=${(t.match(/<title[^>]*>([^<]*)/i)?.[1] || "").trim().slice(0, 60)}`);
  } catch (e) { console.log("ERR", u, e.message); }
}
for (const d of ["https://www.banesto.jp","https://sugorokuya.jp","https://tendays.jp","https://shop.hobbyjapan.co.jp","https://arclightgames.jp","https://jellyjellystore.jp","https://shop.newgamesorder.jp","https://store.oinkgames.com","https://engames.shop","https://www.hobbybase.co.jp"]) {
  try { const r = await fetch(d + "/search/suggest.json?q=" + encodeURIComponent(q) + "&resources[type]=product", { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(15000) }); const t = await r.text(); console.log("suggest", r.status, d, t.slice(0, 200).replace(/\s+/g, " ")); } catch (e) { console.log("suggest ERR", d, e.message); }
}
