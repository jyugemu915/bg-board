// 一時的な調査用（終わったら削除）
const T = process.env.BGG_TOKEN, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function api(p) { for (let i = 0; i < 6; i++) { const r = await fetch("https://boardgamegeek.com/xmlapi2/" + p, { headers: { Authorization: `Bearer ${T}` } }); if (r.status === 202 || r.status === 429) { await sleep(3000); continue; } return r.text(); } return ""; }
for (const id of [420068, 370170, 452115, 312484, 394094]) {
  const x = await api(`thing?id=${id}&versions=1`);
  console.log("G", id, x.match(/<name type="primary"[^>]*value="([^"]*)"/)?.[1], x.match(/<image>([^<]*)/)?.[1]);
  for (const m of x.matchAll(/<item type="\w*version" id="(\d+)">([\s\S]*?)<\/item>/g)) console.log("V", id, m[1], m[2].match(/<name type="primary" value="([^"]*)"/)?.[1], m[2].match(/<yearpublished value="(\d+)"/)?.[1], m[2].match(/<image>([^<]*)/)?.[1], [m[2].match(/<width value="([^"]*)"/)?.[1], m[2].match(/<length value="([^"]*)"/)?.[1], m[2].match(/<depth value="([^"]*)"/)?.[1]].join("x"));
  await sleep(1500);
}
