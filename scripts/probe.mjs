const T = process.env.BGG_TOKEN, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function api(p) { for (let i = 0; i < 6; i++) { const r = await fetch("https://boardgamegeek.com/xmlapi2/" + p, { headers: { Authorization: `Bearer ${T}` } }); if (r.status === 202 || r.status === 429) { await sleep(3000); continue; } return r.text(); } return ""; }
for (const q of ["Challengers! Beach Cup", "Camel Up"]) {
  const x = await api(`search?type=boardgame&query=${encodeURIComponent(q)}`);
  console.log("Q", q, [...x.matchAll(/id="(\d+)">\s*<name type="\w+" value="([^"]*)"\/>(?:\s*<yearpublished value="(\d+)")?/g)].slice(0, 12).map((m) => `${m[1]}:${m[2]}(${m[3] || ""})`).join(" | "));
  await sleep(1300);
}
const x = await api(`thing?id=153938&versions=1`);
for (const m of x.matchAll(/<item type="boardgameversion" id="(\d+)">([\s\S]*?)<\/item>/g)) if (/Japanese|English/.test(m[2])) console.log("V", m[1], m[2].match(/<name type="primary" value="([^"]*)"/)?.[1], m[2].match(/<yearpublished value="(\d+)"/)?.[1], [...m[2].matchAll(/<link type="language"[^>]*value="([^"]*)"/g)].map((a) => a[1]).join("/"), [...m[2].matchAll(/<link type="boardgamepublisher"[^>]*value="([^"]*)"/g)].map((a) => a[1]).join("/"), m[2].match(/<image>([^<]*)/)?.[1]);
