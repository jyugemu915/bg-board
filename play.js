// ===== プレイしたいゲーム（#play。12/17） =====
// 画面は所持ゲーム（owned.js）と同じ。持っているものは状態タグ play、持っていないものは playList（app.js）
// ここは「＋ 追加」のフォームと、持っていないゲームの詳細シート

// 名前で所持ゲームを探す（日本語名・登録時の名前・英語名）
function ownedByName(name) {
  const k = norm(name);
  return k ? owned.find((g) => okey(g) === k || norm(g.name) === k || norm(enName(g)) === k) || null : null;
}

function drawPlayAdd(box) {
  const form = document.createElement("form");
  form.className = "add card";
  const names = [...new Set(owned.map((g) => g.name))];
  form.innerHTML = `<div class="r"><input name="name" list="playOwned" placeholder="ゲーム名（持っているものは候補から）" required autocomplete="off"><button>追加</button></div>
    <datalist id="playOwned">${names.map((n) => `<option value="${esc(n)}">`).join("")}</datalist>
    <input name="bgg" placeholder="BGGのURL（持っていないゲーム・任意）" inputmode="url">
    <div class="s playhint">持っているゲームは「プレイしたい」の印が付きます（所持ゲームの詳細の状態ボタンからも付けられます）。持っていないゲームはここだけに入ります。</div>`;
  form.onsubmit = (e) => {
    e.preventDefault();
    const name = form.name.value.trim(), url = form.bgg.value.trim();
    if (!name) return;
    const g = ownedByName(name);
    if (g) {
      if (!(g.flags || []).includes("play")) { g.flags = FLAGS.map(([x]) => x).filter((x) => x === "play" || (g.flags || []).includes(x)); g.edited = [...new Set([...(g.edited || []), "flags"])]; }
      saveOwned();
    } else if (!playList.some((p) => okey(p) === norm(name))) {
      playList.unshift({ name, key: norm(name), bgg: /boardgamegeek\.com/.test(url) ? url : "", added: new Date().toISOString(), from: "画面で追加" });
      playGone.delete(norm(name)); savePlay();
    }
    form.name.value = ""; form.bgg.value = ""; form.name.focus();
  };
  box.innerHTML = "";
  box.appendChild(form);
}

// 持っていないゲームの詳細：箱絵・名前・BGG、「持っている」「ほしいものへ」「外す」、BGGの情報
function drawPlaySheet(w, g) {
  const i = oinfo(g), t = ownedTitle(g), img = ownedImg(g), id = bggId(g);
  const wished = (id && inWish(id)) || watch.some((x) => norm(x.q) === okey(g));
  w.hidden = false; document.body.classList.add("noscroll");
  w.innerHTML = `<div class="sback"></div><div class="sheet" role="dialog">
    <div class="shead"><button class="sx" data-a="close" aria-label="閉じる">✕</button></div>
    <div class="shero">${img ? `<img src="${esc(img)}" alt="">` : `<div class="noimg">🎲</div>`}
      <div class="sttl"><h2>${esc(t.main)}</h2>${t.sub ? `<div class="en">${esc(t.sub)}</div>` : ""}
        <div class="stags"><span class="tag notowntag">${FLAGS.find((x) => x[0] === "play")[2]} プレイしたい・持っていない</span></div>
        ${OS.edit ? `<form class="memoform playedit"><input name="name" value="${esc(g.name)}" placeholder="名前"><input name="bgg" value="${esc(g.bgg || "")}" placeholder="BGGのURL" inputmode="url"><button>保存</button><button type="button" data-a="editx">やめる</button></form>` : ""}
        <div class="sacts"><button data-a="edit" class="${OS.edit ? "on" : ""}">✎ 編集</button>${g.bgg ? `<a href="${esc(g.bgg)}" target="_blank" rel="noopener">BGG ↗</a>` : ""}</div>
        <div class="sacts playacts"><button data-a="own" title="所持ゲームに移す（プレイしたいの印は残す）">持っている → 所持ゲームへ</button>${wished ? `<a class="tag wishtag" href="#wish">ほしいものに入っています</a>` : `<button data-a="wish" title="ほしいもの（購入検討）にも入れる。新しい情報をプッシュ通知">＋ほしいもの</button>`}<button data-a="drop" class="danger">外す</button></div>
      </div></div>
    <div class="sbody"></div></div>`;
  w.querySelector(".sback").onclick = closeSheet;
  w.querySelector("[data-a=close]").onclick = closeSheet;
  w.querySelector("[data-a=edit]").onclick = () => { OS.edit = !OS.edit; drawSheet(); };
  w.querySelector("[data-a=editx]")?.addEventListener("click", () => { OS.edit = false; drawSheet(); });
  const ef = w.querySelector(".playedit");
  if (ef) ef.onsubmit = (e) => {
    e.preventDefault();
    const n = ef.name.value.trim(), u = ef.bgg.value.trim();
    if (n) g.name = n;   // key（登録時の名前）はそのまま
    g.bgg = /boardgamegeek\.com/.test(u) ? u : "";
    OS.edit = false; savePlay();
  };
  w.querySelector("[data-a=own]").onclick = () => {
    if (!confirm(`「${t.main}」を所持ゲームに移しますか？`)) return;
    playList = playList.filter((p) => p !== g); playGone.add(okey(g));
    const o = { name: g.name, key: norm(g.name), bgg: g.bgg || "", ...(g.img ? { img: g.img } : {}), flags: ["play"], from: "プレイしたいから", added: new Date().toISOString() };
    owned.unshift(o); ownedGone.delete(norm(g.name)); store.set("bgb.ownedgone.v1", [...ownedGone]);
    OS.sheet = o; store.set(LS_OWNED, owned); savePlay();
  };
  w.querySelector("[data-a=wish]")?.addEventListener("click", () => { wishAdd({ q: g.name, ...(g.bgg ? { bgg: g.bgg } : {}), from: "プレイしたいから" }); drawSheet(); });
  w.querySelector("[data-a=drop]").onclick = () => {
    if (!confirm(`「${t.main}」をプレイしたいから外しますか？`)) return;
    playList = playList.filter((p) => p !== g); playGone.add(okey(g));
    OS.sheet = null; savePlay(); closeSheet();
  };
  w.querySelector(".sbody").appendChild(infoBlock(g, i));
  w.querySelector(".sbody").appendChild(pgdbBlock(g, t.main, true));
}
