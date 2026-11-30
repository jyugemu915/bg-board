// 一時的な調査用（終わったら削除）
const T = process.env.BGG_TOKEN, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function api(p) { for (let i = 0; i < 6; i++) { const r = await fetch("https://boardgamegeek.com/xmlapi2/" + p, { headers: { Authorization: `Bearer ${T}` } }); if (r.status === 202 || r.status === 429) { await sleep(3000); continue; } return r.text(); } return ""; }
const x = await api(`search?type=boardgame&query=DECKO`);
const ids = [...x.matchAll(/<item type="boardgame" id="(\d+)">\s*<name type="(\w+)" value="([^"]*)"\/>(?:\s*<yearpublished value="(\d+)")?/g)].map((m) => (console.log("Q", m[1], m[3], m[4]), m[1]));
await sleep(1500);
const t = await api(`thing?id=${ids.slice(0, 15).join(",")}`);
for (const m of t.matchAll(/<item type="boardgame" id="(\d+)">([\s\S]*?)<\/item>/g)) console.log("T", m[1], m[2].match(/<name type="primary"[^>]*value="([^"]*)"/)?.[1], m[2].match(/<yearpublished value="(\d+)"/)?.[1], [...m[2].matchAll(/boardgamedesigner"[^>]*value="([^"]*)"/g)].map((a) => a[1]).join("/"));
