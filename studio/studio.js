// Jersey studio: the controls, undo, roster, saving and the order brief.
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id), Art = window.Art, KEY = "jersey-studio-1";
  const CUTS = { tee: "Crew neck", vneck: "V-neck", polo: "Polo", tank: "Basketball" }, SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];
  // base, second, accent, trim, lettering, outline, backdrop
  const KITS = [
    ["Blue, navy and gold", "#1457c9", "#0a1f5c", "#ffc21a", "#ffc21a", "#ffffff", "#0a1f5c", "#17a5dc"],
    ["Red, black and white", "#d3122a", "#17090c", "#ffffff", "#17090c", "#ffffff", "#17090c", "#ef8a17"],
    ["White, black and grey", "#ffffff", "#141414", "#8d9196", "#141414", "#141414", "#ffffff", "#c81e3a"],
    ["Green, forest and lime", "#1c8a3e", "#0a3a22", "#c8ec3f", "#0a3a22", "#ffffff", "#0a3a22", "#e3b91d"],
    ["White, orange and maroon", "#fffaf0", "#e4541b", "#6d1224", "#6d1224", "#6d1224", "#fffaf0", "#12857f"],
    ["Black, gold and white", "#151515", "#d6a01c", "#fff3cf", "#d6a01c", "#fff3cf", "#151515", "#8a1538"],
    ["Pink, magenta and white", "#ff5fa8", "#b30e63", "#ffffff", "#ffffff", "#ffffff", "#8a0a4c", "#5a2ab0"],
    ["Sky, white and red", "#5cc3f2", "#ffffff", "#e4203b", "#ffffff", "#0d2a5b", "#ffffff", "#14418f"],
    ["Purple, ink and mint", "#5b2bbd", "#1d0d4d", "#6ff0c4", "#1d0d4d", "#ffffff", "#1d0d4d", "#f0644a"],
    ["Yellow, green and black", "#ffd21f", "#0c7a3d", "#141414", "#0c7a3d", "#141414", "#ffffff", "#0b5c8f"],
  ];
  const PARTS = ["base", "second", "accent", "trim", "ink", "outline", "bg"], LABELS = ["Main", "Pattern", "Accent", "Collar and cuffs", "Lettering", "Outline", "Backdrop"];
  const kit = (i) => Object.fromEntries(PARTS.map((p, j) => [p, KITS[i][j + 1]]));

  const fresh = () => ({
    cut: "polo", pattern: "weave", seed: 3, ...kit(4), font: "graduate", outlined: true, team: "Tangub", pick: 0,
    roster: [["Capuyan", "14", "L"], ["Reyes", "7", "M"], ["Santos", "23", "XL"], ["Dela Cruz", "10", "M"], ["Villanueva", "5", "S"]].map(([name, number, size]) => ({ name, number, size })),
  });
  // Accept only known values, so a pasted code or old saved data cannot break the page.
  function clean(o) {
    const d = fresh(); if (!o || typeof o !== "object") return d;
    const own = (t, k) => Object.prototype.hasOwnProperty.call(t, k), str = (v, n) => String(v ?? "").slice(0, n);
    if (own(CUTS, o.cut)) d.cut = o.cut; if (own(Art.PATTERNS, o.pattern)) d.pattern = o.pattern; if (own(Art.FONTS, o.font)) d.font = o.font;
    if (Number.isFinite(o.seed)) d.seed = Math.abs(o.seed | 0) % 100000; for (const p of PARTS) if (/^#[0-9a-f]{6}$/i.test(o[p])) d[p] = o[p];
    d.outlined = o.outlined !== false; if (o.team !== undefined) d.team = str(o.team, 16);
    if (Array.isArray(o.roster)) d.roster = o.roster.slice(0, 60).map((r) => ({ name: str(r && r.name, 14), number: str(r && r.number, 2).replace(/\D/g, ""), size: SIZES.includes(r && r.size) ? r.size : "M" }));
    if (Number.isInteger(o.pick)) d.pick = Math.max(0, Math.min(o.pick, d.roster.length - 1)); return d;
  }

  let S, crest = null, crestURL = "", stage = null, past = [], next = [], queued = false, thumbKey = "";
  const sheet = document.createElement("canvas"), small = innerWidth < 700; sheet.width = small ? 2560 : 4096; sheet.height = sheet.width / 2 * Art.PH / Art.PW;
  const design = () => { const r = S.roster[S.pick] || { name: "", number: "" }; return { ...S, name: r.name, number: r.number }; };
  const say = (t) => { $("say").textContent = t; clearTimeout(say.t); say.t = setTimeout(() => ($("say").textContent = ""), 5000); };

  // ---------- Changes and undo ----------
  let lastTag = "", lastAt = 0;
  function change(patch, tag) {
    // Quick repeats of the same edit (typing, dragging a colour) count as one undo step.
    const now = Date.now(); if (!tag || tag !== lastTag || now - lastAt > 1200) { past.push(JSON.stringify(S)); if (past.length > 80) past.shift(); }
    lastTag = tag || ""; lastAt = now; next = []; S = clean({ ...S, ...patch }); show();
  }
  function travel(from, to) { if (!from.length) return; to.push(JSON.stringify(S)); S = clean(JSON.parse(from.pop())); lastTag = ""; show(true); }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage is off: the page still works */ } }

  // ---------- Drawing ----------
  function paint() {
    if (queued) return; queued = true;
    requestAnimationFrame(() => {
      queued = false; Art.draw(sheet, design(), crest);
      if (stage) { stage.map.needsUpdate = true; stage.trim.color.set(S.trim); stage.dirty = true; }
      else { const v = $("view"), c = v.getContext("2d"); if (c) { v.width = 1400; v.height = v.width / 2 * Art.PH / Art.PW; v.style.objectFit = "contain"; c.drawImage(sheet, 0, 0, v.width, v.height); } }
    });
  }
  function thumbs() {
    const k = PARTS.slice(0, 4).map((p) => S[p]).join() + S.seed; if (k === thumbKey) return; thumbKey = k; clearTimeout(thumbs.t);
    thumbs.t = setTimeout(() => {
      const tmp = document.createElement("canvas"); tmp.width = 264; tmp.height = 112;
      for (const c of $("patterns").querySelectorAll("canvas")) { Art.draw(tmp, { ...S, cut: "tee", pattern: c.dataset.p, team: "", name: "", number: "" }, null); c.getContext("2d").drawImage(tmp, 0, 0, 132, 112, 0, 0, 132, 112); }
    }, 60);
  }
  const press = (box, key) => { for (const b of $(box).children) b.setAttribute("aria-pressed", b.dataset.k === String(key)); };
  const setv = (el, v) => { if (el.value !== v) el.value = v; };

  function wall() {
    const f = Art.FONTS[S.font], w = $("wall"), word = (S.team || "Team").toUpperCase(), key = word + S.font + w.clientWidth;
    $("stage").style.setProperty("--bg", S.bg); $("stage").style.setProperty("--on", Art.contrast(S.bg, "#ffffff") > 3 ? "#fff" : "#141414");
    if (wall.k === key) return; wall.k = key;
    w.style.fontFamily = "'" + f[1] + "', Impact, sans-serif"; w.style.fontWeight = f[1].startsWith("Saira") ? 800 : 400; w.style.fontSize = "min(19vh, 24vw)";
    w.replaceChildren(...Array.from({ length: 6 }, (_, i) => { const d = document.createElement("div"); d.textContent = Array(9).fill(word).join("  "); d.style.transform = "translateX(" + (i % 2 ? -6 : 6) + "%)"; d.style.alignSelf = "center"; return d; }));
  }

  function show(rows) {
    if (stage && stage.cutName !== S.cut) { stage.cutName = S.cut; stage.cut(S.cut); }
    paint(); wall(); thumbs(); keep();
    press("cuts", S.cut); press("patterns", S.pattern); press("fonts", S.font);
    press("kits", KITS.findIndex((k) => PARTS.every((p, j) => k[j + 1] === S[p])));
    PARTS.forEach((p) => setv($("c-" + p), S[p])); setv($("team"), S.team); $("outlined").checked = S.outlined;
    $("weak").textContent = !S.outlined && Art.contrast(S.ink, S.base) < 2.5 ? "The lettering is close to the main colour and will be hard to read from a distance. Turn on the outline or change a colour." : "";
    $("undo").disabled = !past.length; $("redo").disabled = !next.length;
    if (rows || $("roster").children.length !== S.roster.length) roster(); else for (const li of $("roster").children) fill(li);
    const count = SIZES.map((s) => [s, S.roster.filter((r) => r.size === s).length]).filter((x) => x[1]);
    $("sizes").replaceChildren(...count.map(([s, n]) => { const d = document.createElement("span"), b = document.createElement("b"); b.textContent = n; d.append(b, s); return d; }));
    if (!count.length) $("sizes").textContent = "Add a player to start the count.";
    $("brief").value = brief(count);
    $("mail").href = "mailto:christiancapuyan092@gmail.com?subject=" + encodeURIComponent("Jersey order: " + (S.team || "my team")) + "&body=" + encodeURIComponent($("brief").value.slice(0, 1700));
  }

  // ---------- Roster ----------
  function fill(li) {
    const i = +li.dataset.i, r = S.roster[i], on = i === S.pick, [b, n, num, sz] = li.children;
    b.setAttribute("aria-pressed", on); b.textContent = on ? "Shown" : "Show"; setv(n, r.name); setv(num, r.number); setv(sz, r.size);
  }
  function roster() {
    $("roster").replaceChildren(...S.roster.map((r, i) => {
      const li = document.createElement("li"); li.dataset.i = i;
      const mk = (t, id, label, p) => { const e = document.createElement(t); if (id) e.id = id + i; e.setAttribute("aria-label", label + " for player " + (i + 1)); return Object.assign(e, p); };
      const edit = (k) => (e) => { const list = S.roster.map((x) => ({ ...x })); list[i][k] = e.target.value; change({ roster: list, pick: i }, k + i); };
      const size = mk("select", "size", "Size", { onchange: edit("size") }); size.append(...SIZES.map((s) => new Option(s, s)));
      li.append(
        mk("button", "", "Show jersey", { type: "button", onclick: () => { change({ pick: i }, "pick"); turn(true); } }),
        mk("input", "name", "Name", { maxLength: 14, autocomplete: "off", placeholder: "Name", oninput: edit("name"), onfocus: () => turn(true) }),
        mk("input", "number", "Number", { maxLength: 2, inputMode: "numeric", autocomplete: "off", placeholder: "No.", oninput: edit("number"), onfocus: () => turn(true) }),
        size,
        mk("button", "", "Remove", { type: "button", textContent: "×", onclick: () => change({ roster: S.roster.filter((_, j) => j !== i), pick: S.pick > i ? S.pick - 1 : S.pick }) || roster() }));
      fill(li); return li;
    }));
  }

  // ---------- Brief and design code ----------
  const encode = () => { const { roster, ...d } = S, b = new TextEncoder().encode(JSON.stringify({ ...d, roster: roster.map((r) => [r.name, r.number, r.size]) })); return btoa(String.fromCharCode(...b)); };
  function decode(t) {
    const b = Uint8Array.from(atob(t.trim().replace(/^.*Design code:/s, "").replace(/\s/g, "")), (c) => c.charCodeAt(0)), o = JSON.parse(new TextDecoder().decode(b));
    if (!o || !own(o, "cut") || !Array.isArray(o.roster)) throw new Error("not a design");
    o.roster = o.roster.map((r) => ({ name: r[0], number: r[1], size: r[2] })); return clean(o);
  }
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function brief(count) {
    return ["Jersey order for " + (S.team || "(team name)"), "",
      "Cut: " + CUTS[S.cut], "Pattern: " + Art.PATTERNS[S.pattern][0] + " (version " + S.seed + ")", "Lettering: " + Art.FONTS[S.font][0] + (S.outlined ? ", outlined" : ""),
      "Colours: " + PARTS.slice(0, 6).map((p, i) => LABELS[i].toLowerCase() + " " + S[p]).join(", "), "Crest: " + (crest ? "yes, file attached separately" : "none"), "",
      "Players (" + S.roster.length + "):", ...S.roster.map((r) => (r.number || "--") + "  " + (r.name || "(no name)") + "  " + r.size), "",
      "Sizes: " + (count.map(([s, n]) => n + " " + s).join(", ") || "none yet"), "", "Design code:", encode()].join("\n");
  }

  // ---------- Saving pictures ----------
  let store = null;
  const hosted = window.claude && typeof window.claude.use === "function";
  if (hosted) Promise.resolve(window.claude.use("downloads")).then((d) => (store = d)).catch(() => {});
  async function save(canvas, name) {
    const blob = await new Promise((r) => canvas.toBlob(r, "image/png")); if (!blob) return say("This device ran out of memory for the picture. Close other tabs and try again.");
    if (hosted) {
      if (!store) return say("Saving pictures isn't available in this view.");
      try { await store.save({ filename: name, data: blob }); say("Saved " + name); } catch (e) { say("The picture was not saved."); } return;
    }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); say("Saved " + name);
  }
  const file = (s) => ((S.team || "team").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "team") + "-" + s + ".png";
  function mockup() {
    const W = 2800, H = 1750, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
    g.fillStyle = S.bg; g.fillRect(0, 0, W, H); const f = Art.FONTS[S.font], word = (S.team || "Team").toUpperCase();
    g.save(); g.globalAlpha = 0.17; g.fillStyle = "#fff"; g.font = (f[1].startsWith("Saira") ? "800 " : "400 ") + "330px '" + f[1] + "', Impact"; g.textAlign = "center";
    for (let i = 0; i < 6; i++) g.fillText(Array(9).fill(word).join("  "), W / 2 + (i % 2 ? -160 : 160), 290 + i * 300); g.restore();
    const v = g.createRadialGradient(W / 2, H * 0.42, 100, W / 2, H * 0.5, W * 0.62); v.addColorStop(0, "rgba(255,255,255,.26)"); v.addColorStop(0.5, "rgba(255,255,255,0)"); v.addColorStop(1, "rgba(0,0,0,.32)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
    if (stage) { g.drawImage(stage.still(1650, 1650, Math.PI + 0.3), 1130, 20); g.drawImage(stage.still(1650, 1650, 0.3), 20, 80); } else g.drawImage(sheet, 100, 300, W - 200, (W - 200) / 2 * Art.PH / Art.PW);
    return c;
  }

  // ---------- Controls ----------
  function turn(back) { if (stage) stage.face(back); flipLabel(); }
  function flipLabel() { $("flip").textContent = stage && stage.showsBack ? "Show front" : "Show back"; }
  const btn = (k, text, fn) => { const b = document.createElement("button"); b.type = "button"; b.dataset.k = k; b.textContent = text; b.onclick = fn; return b; };
  function build() {
    for (const k in CUTS) $("cuts").append(btn(k, CUTS[k], () => change({ cut: k })));
    for (const k in Art.PATTERNS) { const b = btn(k, "", () => change({ pattern: k })), c = document.createElement("canvas"); c.width = 132; c.height = 112; c.dataset.p = k; b.append(c, Art.PATTERNS[k][0]); $("patterns").append(b); }
    for (const k in Art.FONTS) { const b = btn(k, Art.FONTS[k][0], () => change({ font: k })); b.style.fontFamily = "'" + Art.FONTS[k][1] + "', sans-serif"; if (k === "saira") b.style.fontWeight = 800; $("fonts").append(b); }
    KITS.forEach((K, i) => { const b = btn(i, "", () => change(kit(i))); b.setAttribute("aria-label", K[0]); b.title = K[0]; b.append(...[1, 2, 3].map((j) => { const s = document.createElement("i"); s.style.background = K[j]; return s; })); $("kits").append(b); });
    PARTS.forEach((p, i) => { const l = document.createElement("label"), e = document.createElement("input"); e.type = "color"; e.id = "c-" + p; e.oninput = () => change({ [p]: e.value }, p); l.append(LABELS[i], e); $("wells").append(l); });

    $("vary").onclick = () => change({ seed: S.seed + 1 });
    $("mixup").onclick = () => { const any = (o) => { const k = Object.keys(o); return k[(Math.random() * k.length) | 0]; }; change({ ...kit((Math.random() * KITS.length) | 0), pattern: any(Art.PATTERNS), font: any(Art.FONTS), seed: (Math.random() * 9999) | 0 }); };
    $("team").oninput = (e) => change({ team: e.target.value }, "team"); $("team").onfocus = () => turn(false);
    $("outlined").onchange = (e) => change({ outlined: e.target.checked });
    $("add").onclick = () => { if (S.roster.length >= 60) return say("One brief holds up to 60 players."); change({ roster: [...S.roster, { name: "", number: "", size: "M" }], pick: S.roster.length }); $("name" + (S.roster.length - 1)).focus(); };
    $("undo").onclick = () => travel(past, next); $("redo").onclick = () => travel(next, past);
    addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) { e.preventDefault(); e.shiftKey ? travel(next, past) : travel(past, next); } });

    const tabs = [...document.querySelectorAll("[role=tab]")], open = (t) => { tabs.forEach((x) => { const on = x === t; x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1; $(x.getAttribute("aria-controls")).hidden = !on; }); };
    tabs.forEach((t, i) => { t.onclick = () => open(t); t.onkeydown = (e) => { const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (s) { const n = tabs[(i + s + tabs.length) % tabs.length]; open(n); n.focus(); } }; });

    const mode = (m) => { if (stage) stage.mode = m; $("m-turn").setAttribute("aria-pressed", m === "turn"); $("m-pull").setAttribute("aria-pressed", m === "pull"); };
    $("m-turn").onclick = () => mode("turn"); $("m-pull").onclick = () => mode("pull"); $("flip").onclick = () => turn(!stage.showsBack);
    $("breeze").onclick = (e) => { stage.breeze = !stage.breeze; e.target.setAttribute("aria-pressed", stage.breeze); stage.wake(); }; $("sew").onclick = () => { stage.sew(); flipLabel(); };

    $("crestpick").onclick = () => $("crestfile").click(); $("crestfile").onchange = (e) => { useFile(e.target.files[0]); e.target.value = ""; };
    $("crestdrop").onclick = () => { crest = null; crestShow(); };
    addEventListener("dragover", (e) => e.preventDefault()); addEventListener("drop", (e) => { e.preventDefault(); if (e.dataTransfer.files[0]) useFile(e.dataTransfer.files[0]); });

    $("savemock").onclick = () => save(mockup(), file("mockup")); $("saveflat").onclick = () => save(sheet, file("artwork"));
    $("copy").onclick = async () => { try { await navigator.clipboard.writeText($("brief").value); say("Brief copied"); } catch (e) { $("brief").focus(); $("brief").select(); say("Press Ctrl+C or Cmd+C to copy the selected brief."); } };
    $("load").onclick = () => { try { const d = decode($("code").value); change(d); roster(); $("code").value = ""; say("Design opened"); } catch (e) { say("That isn't a complete design code. Copy everything after “Design code:” and try again."); } };
  }
  function crestShow() { $("crestimg").hidden = !crest; $("crestdrop").hidden = !crest; if (crest) $("crestimg").src = crestURL; show(); }
  function useFile(f) {
    if (!f || !/^image\/(png|jpeg|webp|svg\+xml)$/.test(f.type)) return say("Use a PNG, JPG, WebP or SVG picture for the crest.");
    const url = URL.createObjectURL(f); setCrest(url, () => { say("Crest added"); turn(false); }, () => say("That picture could not be opened. Try saving it as a PNG first."));
  }
  function setCrest(url, ok, bad) { const im = new Image(); im.onload = () => { if (!im.width) return bad && bad(); crest = im; crestURL = url; crestShow(); if (ok) ok(); }; im.onerror = () => bad && bad(); im.src = url; }

  // ---------- Start ----------
  let saved = null; try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* first visit or storage off */ }
  S = clean(saved); build();
  try { stage = new window.Stage($("view"), sheet); stage.onturn = flipLabel; window.stage = stage; }
  catch (e) { console.warn(e); $("tools").hidden = true; say("3D isn't available in this browser, so the flat artwork is shown."); }
  show(true); setCrest("crest.png");
  // Lettering needs its fonts before the first real draw.
  Promise.all(Object.values(Art.FONTS).map((f) => document.fonts.load((f[1].startsWith("Saira") ? "800" : "400") + " 40px '" + f[1] + "'"))).then(() => { wall.k = ""; paint(); wall(); }).catch(() => {});
  if (stage && !matchMedia("(prefers-reduced-motion: reduce)").matches) stage.sew();
  if (hosted) $("home").removeAttribute("href");
  window.claude?.hot?.snapshot?.(() => S);
})();
