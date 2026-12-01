// 一時的な調査用（終わったら削除）
const T = process.env.BGG_TOKEN, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function api(p) { for (let i = 0; i < 6; i++) { const r = await fetch("https://boardgamegeek.com/xmlapi2/" + p, { headers: { Authorization: `Bearer ${T}` } }); if (r.status === 202 || r.status === 429) { await sleep(3000); continue; } return r.text(); } return ""; }
for (const q of ["Beyond the Sun", "Faraway"]) {
  const x = await api(`search?type=boardgame&exact=1&query=${encodeURIComponent(q)}`);
  console.log("Q", q, [...x.matchAll(/id="(\d+)"/g)].map((m) => m[1]).join(","));
  await sleep(1300);
}
for (const id of [317985, 385761]) {
  const x = await api(`thing?id=${id}&versions=1`);
  console.log("G", id, x.match(/<name type="primary"[^>]*value="([^"]*)"/)?.[1], x.match(/<yearpublished value="(\d+)"/)?.[1], x.match(/<image>([^<]*)/)?.[1]);
  for (const m of x.matchAll(/<item type="boardgameversion" id="(\d+)">([\s\S]*?)<\/item>/g)) console.log("V", id, m[1], m[2].match(/<name type="primary" value="([^"]*)"/)?.[1], m[2].match(/<yearpublished value="(\d+)"/)?.[1], [...m[2].matchAll(/<link type="language"[^>]*value="([^"]*)"/g)].map((a) => a[1]).join("/"), [...m[2].matchAll(/<link type="boardgamepublisher"[^>]*value="([^"]*)"/g)].map((a) => a[1]).join("/"), m[2].match(/<image>([^<]*)/)?.[1]);
  await sleep(1500);
}
