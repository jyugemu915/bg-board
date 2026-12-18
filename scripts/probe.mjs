import { writeFile, mkdir } from "node:fs/promises";
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const UA2 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
await mkdir("probe-out", { recursive: true });
const q = "アズールキッズ";
const urls = {
 rakuten: `https://search.rakuten.co.jp/search/mall/${encodeURIComponent(q)}/?s=2`,
 rakutenpc: [`https://search.rakuten.co.jp/search/mall/${encodeURIComponent(q)}/?s=2`, UA2],
 yodobashi: `https://www.yodobashi.com/?word=${encodeURIComponent(q)}`,
 yodobashipc: [`https://www.yodobashi.com/?word=${encodeURIComponent(q)}`, UA2],
 amazon: [`https://www.amazon.co.jp/s?k=${encodeURIComponent(q)}`, UA2],
};
for (const [k, v] of Object.entries(urls)) {
  const [u, ua] = Array.isArray(v) ? v : [v, UA];
  try {
    const r = await fetch(u, { headers: { "User-Agent": ua, "Accept-Language": "ja" }, signal: AbortSignal.timeout(20000) });
    const t = await r.text();
    await writeFile(`probe-out/${k}.html`, t);
    console.log(k, r.status, t.length);
  } catch (e) { console.log("ERR", k, e.message); }
}
