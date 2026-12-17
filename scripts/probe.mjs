// 一時的：BGG の検索（終わったら消す）
for (const q of ["Pyramido", "Pyramidomino", "Ahoy", "OK Play", "Mü", "Epochs"]) {
  const r = await fetch(`https://boardgamegeek.com/xmlapi2/search?type=boardgame&query=${encodeURIComponent(q)}`, { headers: { Authorization: `Bearer ${process.env.BGG_TOKEN}` } });
  const t = await r.text();
  console.log("==", q);
  for (const m of [...t.matchAll(/<item type="(\w+)" id="(\d+)">\s*<name type="\w+" value="([^"]*)"\/>(?:\s*<yearpublished value="(\d+)")?/g)].slice(0, 15)) console.log("R", m[2], m[3], m[4] || "");
}
