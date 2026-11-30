// 一時的な調査用（終わったら削除）
const T = process.env.BGG_TOKEN, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function api(p) { for (let i = 0; i < 6; i++) { const r = await fetch("https://boardgamegeek.com/xmlapi2/" + p, { headers: { Authorization: `Bearer ${T}` } }); if (r.status === 202 || r.status === 429) { await sleep(3000); continue; } return r.text(); } return ""; }
const Q = ["Falling", "Magical Athlete", "Dobble Giant", "Spot it! Giant", "Formatio", "Fromage", "Dreadful Circus", "The Game Makers", "Sweet Lands", "Dominion", "That's Not a Hat", "ルドフィール", "Ludofil"];
const ids = new Set();
for (const q of Q) {
  const x = await api(`search?type=boardgame&query=${encodeURIComponent(q)}`);
  const items = [...x.matchAll(/<item type="boardgame" id="(\d+)">\s*<name type="(\w+)" value="([^"]*)"\/>(?:\s*<yearpublished value="(\d+)")?/g)].slice(0, 12);
  console.log("Q", q, items.map((m) => `${m[1]}:${m[3]}(${m[4] || ""})`).join(" | "));
  await sleep(1200);
}
for (const id of [375651, 36218]) {
  const x = await api(`thing?id=${id}&versions=1`);
  for (const m of x.matchAll(/<item type="boardgameversion" id="(\d+)">([\s\S]*?)<\/item>/g)) {
    const v = m[2]; console.log("V", id, m[1], v.match(/<name type="primary" value="([^"]*)"/)?.[1], v.match(/<yearpublished value="(\d+)"/)?.[1], [...v.matchAll(/<link type="boardgamepublisher"[^>]*value="([^"]*)"/g)].map((a) => a[1]).join("/"), [...v.matchAll(/<link type="language"[^>]*value="([^"]*)"/g)].map((a) => a[1]).join("/"), v.match(/<image>([^<]*)/)?.[1]);
  }
  await sleep(1200);
}
