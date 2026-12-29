const H={headers:{"User-Agent":"bg-board personal feed reader"}};const B="https://www.tabletopsentinel.com";
const h=await (await fetch(B+"/columns/crowdfund-quest",H)).text();
const us=[...new Set([...h.matchAll(/href="(\/columns\/crowdfund-quest\/crowdfund-quest-weekly-[^"]*)"/g)].map(m=>m[1]))].slice(0,5);
for(const u of us){const r=await fetch(B+u,H);const t=await r.text();const i=t.search(/BOARD\/CARD|BOARD (?:&amp;|AND) CARD|BOARD GAMES/i);
console.log("@@",u,r.status,t.length,[...t.matchAll(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/g)].map(m=>m[0].slice(0,70)).slice(0,9).join(" / "),"##",JSON.stringify(t.slice(i-120,i+500)));await new Promise(r=>setTimeout(r,800))}
const rr=await fetch("https://bodoge.hoobby.net/feed",H);console.log("@@ bodoge",rr.status,rr.headers.get("server"),rr.headers.get("cf-mitigated"));
