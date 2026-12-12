const T = process.env.BGG_TOKEN;
const qs = ["Steampunk Rally","Queen's New Capital","Bahamut","Queen of 12","Millimemory","Demonuki","Color Flush","Tatamokatsu","Mission Complete","Spicy","Mind Up","Castle Combo","Auf der Pirsch","Hungry Monkey","Bombardum","Reversalers","Black Jacky","Epic Mechs","Munchkin","8282","Kokopelli"];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const q of qs) {
  const r = await fetch("https://boardgamegeek.com/xmlapi2/search?type=boardgame&query=" + encodeURIComponent(q), { headers: { Authorization: `Bearer ${T}` } });
  const x = await r.text();
  const items = [...x.matchAll(/<item type="(\w+)" id="(\d+)">\s*<name type="\w+" value="([^"]*)"\s*\/>\s*(?:<yearpublished value="(\d+)"\s*\/>)?/g)].slice(0, 12).map((m) => `${m[2]} ${m[3]} (${m[4] || "?"})`);
  console.log("Q:", q, "=>", items.join(" | "));
  await sleep(2500);
}
