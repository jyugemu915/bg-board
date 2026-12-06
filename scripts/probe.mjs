const T = process.env.BGG_TOKEN, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(p) { for (let i = 0; i < 5; i++) { const r = await fetch("https://boardgamegeek.com/xmlapi2/" + p, { headers: { Authorization: `Bearer ${T}` } }); if (r.status === 200) return r.text(); await sleep(3000); } return ""; }
for (const q of ["Isle of Penguins", "Navoria World's Edge", "Age of Steam Deluxe Expansion Volume V", "Age of Steam Deluxe Expansion Volume VI", "DECKO Pistachio", "Flame & Forge", "Premium Big Box"]) {
  const x = await get("search?type=boardgame,boardgameexpansion&query=" + encodeURIComponent(q));
  const items = [...x.matchAll(/<item type="(\w+)" id="(\d+)">\s*<name type="\w+" value="([^"]*)"\/>(?:\s*<yearpublished value="(\d+)")?/g)].map((m) => `${m[2]} ${m[1]} ${m[3]} ${m[4] || ""}`);
  console.log("##", q, "\n" + items.slice(0, 15).join("\n"));
  await sleep(1300);
}
