// 一時的な調査用（終わったら削除）
const T = process.env.BGG_TOKEN, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function api(p) { for (let i = 0; i < 6; i++) { const r = await fetch("https://boardgamegeek.com/xmlapi2/" + p, { headers: { Authorization: `Bearer ${T}` } }); if (r.status === 202 || r.status === 429) { await sleep(3000); continue; } return r.text(); } return ""; }
const dec = (s) => s.replace(/&#10;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&[a-z]+;/g, " ").replace(/&#\d+;/g, " ");
const Q = ["Terraforming Mars Big Box", "Orleans", "Canvas Big Box", "Snow Planner", "Merchants Cove", "Lost Ruins of Arnak Big Box", "Hansa Teutonica Big Box", "Le Havre"];
const found = new Set();
for (const q of Q) {
  const x = await api(`search?type=boardgame,boardgameexpansion,boardgameaccessory&query=${encodeURIComponent(q)}`);
  const it = [...x.matchAll(/<item type="(\w+)" id="(\d+)">\s*<name type="\w+" value="([^"]*)"\/>(?:\s*<yearpublished value="(\d+)")?/g)].filter((m) => /big|box|jubil|anniv|complete|deluxe/i.test(m[3])).slice(0, 10);
  console.log("Q", q, it.map((m) => `${m[2]}:${m[1]}:${m[3]}(${m[4] || ""})`).join(" | "));
  it.forEach((m) => found.add(m[2]));
  await sleep(1300);
}
// ベースのゲームの版のうち名前に big box / anniversary 等があるもの
for (const id of [167791, 164928, 290236, 394094, 277700, 312484, 35677]) {
  const x = await api(`thing?id=${id}&versions=1`);
  for (const m of x.matchAll(/<item type="boardgameversion" id="(\d+)">([\s\S]*?)<\/item>/g)) {
    const n = m[2].match(/<name type="primary" value="([^"]*)"/)?.[1] || "";
    if (/big|box|jubil|anniv|complete|deluxe|collector|grande|kollektor/i.test(n)) console.log("V", id, m[1], n, m[2].match(/<yearpublished value="(\d+)"/)?.[1], [...m[2].matchAll(/<link type="language"[^>]*value="([^"]*)"/g)].map((a) => a[1]).join("/"), m[2].match(/<image>([^<]*)/)?.[1], [m[2].match(/<width value="([^"]*)"/)?.[1], m[2].match(/<length value="([^"]*)"/)?.[1], m[2].match(/<depth value="([^"]*)"/)?.[1]].join("x"));
  }
  await sleep(1300);
}
const ids = [...found];
for (let i = 0; i < ids.length; i += 15) {
  const x = await api(`thing?id=${ids.slice(i, i + 15).join(",")}`);
  for (const m of x.matchAll(/<item type="(\w+)" id="(\d+)">([\s\S]*?)<\/item>/g)) console.log("T", m[2], m[1], m[3].match(/<name type="primary"[^>]*value="([^"]*)"/)?.[1], m[3].match(/<yearpublished value="(\d+)"/)?.[1], m[3].match(/<image>([^<]*)/)?.[1], "::", dec(m[3].match(/<description>([\s\S]*?)<\/description>/)?.[1] || "").slice(0, 900));
  await sleep(1300);
}
