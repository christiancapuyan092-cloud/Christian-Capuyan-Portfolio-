// ===== Mobile menu =====
const header = document.querySelector(".header");
const toggle = document.querySelector(".nav__toggle");
toggle.addEventListener("click", () => {
  const open = header.classList.toggle("open");
  toggle.setAttribute("aria-expanded", open);
});

// Close the phone menu after tapping a link
document.querySelectorAll(".nav__links a").forEach((a) =>
  a.addEventListener("click", () => {
    header.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
  })
);

// ===== Header shadow + highlight the section you are looking at =====
const navLinks = [...document.querySelectorAll(".nav__links a, .footer__links a, .tabbar a")];
const spyIds = ["top", "projects", "about", "hire", "contact"];
function onScroll() {
  header.classList.toggle("scrolled", window.scrollY > 10);
  let current = "top";
  for (const id of spyIds.slice(1)) {
    const el = document.getElementById(id);
    if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.35) current = id;
  }
  // at the very bottom, the last section is the current one
  if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) current = "contact";
  navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + current));
  document.querySelector(".header__cta")?.classList.toggle("is-current", current === "hire");
}
window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", onScroll);
onScroll();

// ===== Count-up animation =====
const ease = (t) => 1 - Math.pow(1 - t, 3);
function animate(duration, step) {
  const start = performance.now();
  (function tick(now) {
    const t = Math.min((now - start) / duration, 1);
    step(ease(t));
    if (t < 1) requestAnimationFrame(tick);
  })(start);
}

// ===== Reveal on scroll =====
const io = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      el.classList.add("visible");

      el.querySelectorAll("[data-count]").forEach((n) => {
        // data-count="projects" = number of projects in projects-data.js
        const target = n.dataset.count === "projects" ? (window.PROJECTS || []).length : +n.dataset.count;
        animate(1200, (k) => (n.textContent = Math.round(target * k)));
      });

      io.unobserve(el);
    }),
  { threshold: 0.2 }
);
document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

// ===== Projects: build from projects-data.js, filter, "show more", viewer =====
const grid = document.querySelector(".projects");
if (grid) {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const data = window.PROJECTS || [];

  // If images were added with update-projects.bat, replace the placeholder cards
  if (data.length) {
    grid.innerHTML = data
      .map(
        (p, i) => `<article class="project" data-cat="${esc(p.cat)}" data-i="${i}" role="button" tabindex="0" aria-label="View ${esc(p.title)}${p.badge ? ", " + esc(p.badge) : ""}">
          <div class="project__img"><img src="${esc(encodeURI(p.src))}" alt="${esc(p.title)}" loading="lazy" />${
            p.images?.length > 1 ? `<span class="project__count">${p.images.length} images</span>` : ""}${p.badge ? `<span class="project__count project__badge">🏆 ${esc(p.badge)}</span>` : ""}</div>
          <div class="project__info"><span>${esc(p.title)}</span><span>${esc(p.label)}</span></div>
        </article>`
      )
      .join("");
  }

  const cards = [...grid.querySelectorAll(".project")];
  const filters = document.querySelectorAll(".filter");
  const moreBtn = document.getElementById("showMore");
  const PAGE = 12;
  let current = "all";
  let shown = PAGE;

  // Show how many projects are in each category on the filter buttons
  if (data.length) {
    filters.forEach((b) => {
      const f = b.dataset.filter;
      const n = f === "all" ? cards.length : cards.filter((c) => c.dataset.cat === f).length;
      b.insertAdjacentHTML("beforeend", ` <small class="filter__count">${n}</small>`);
      if (n === 0) b.hidden = true; // hide categories with no projects yet
    });
  }

  function apply() {
    const matching = cards.filter((c) => current === "all" || c.dataset.cat === current);
    cards.forEach((c) => c.classList.add("hide"));
    matching.slice(0, shown).forEach((c) => c.classList.remove("hide"));
    if (moreBtn) {
      const left = matching.length - shown;
      moreBtn.hidden = left <= 0;
      moreBtn.textContent = `Show more (${left})`;
    }
  }

  filters.forEach((btn) =>
    btn.addEventListener("click", () => {
      filters.forEach((b) => { b.classList.toggle("active", b === btn); b.setAttribute("aria-pressed", b === btn); });
      current = btn.dataset.filter;
      shown = PAGE;
      apply();
    })
  );
  filters.forEach((b) => b.setAttribute("aria-pressed", b.classList.contains("active")));
  moreBtn?.addEventListener("click", () => {
    const firstNew = cards.filter((c) => current === "all" || c.dataset.cat === current)[shown];
    shown += PAGE;
    apply();
    if (moreBtn.hidden) firstNew?.focus({ preventScroll: true }); // the button is gone: keep the keyboard position
  });
  apply();

  // ----- Viewer: click a project image to see it large -----
  const box = document.createElement("div");
  box.className = "lightbox";
  box.hidden = true;
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.setAttribute("aria-label", "Project viewer");
  box.innerHTML = `<button class="lightbox__close" aria-label="Close">&times;</button>
    <button class="lightbox__nav lightbox__prev" aria-label="Previous">&#8249;</button>
    <figure><img alt="" /><figcaption></figcaption></figure>
    <button class="lightbox__nav lightbox__next" aria-label="Next">&#8250;</button>`;
  document.body.appendChild(box);
  const bImg = box.querySelector("img");
  const bCap = box.querySelector("figcaption");
  let list = [];
  let idx = 0;

  const showAt = (i) => {
    idx = (i + list.length) % list.length;
    const { p, n } = list[idx];
    const many = p.images.length > 1 ? `<em>${n + 1} / ${p.images.length}</em>` : "";
    bImg.src = encodeURI(p.images[n]);
    bImg.alt = p.images.length > 1 ? `${p.title}, image ${n + 1}` : p.title;
    bCap.innerHTML = `<strong>${esc(p.title)}</strong> ${p.badge ? `<b class="badge-win">${esc(p.badge)}</b>` : ""} <span>${esc(p.label)}</span> ${many}`;
  };
  // The arrows go through every image of a project, then on to the next project
  let opener = null;
  const open = (card) => {
    list = cards
      .filter((c) => !c.classList.contains("hide") && c.dataset.i)
      .flatMap((c) => { const p = data[c.dataset.i]; return p.images.map((_, n) => ({ p, n })); });
    if (!list.length) return;
    opener = card;
    box.hidden = false;
    document.body.style.overflow = "hidden";
    showAt(list.findIndex((x) => x.p === data[card.dataset.i]));
    box.querySelector(".lightbox__close").focus();
  };
  const close = () => {
    box.hidden = true;
    document.body.style.overflow = "";
    opener?.focus({ preventScroll: true });
  };

  grid.addEventListener("click", (e) => {
    const card = e.target.closest(".project");
    if (card && card.dataset.i) open(card);
  });
  grid.addEventListener("keydown", (e) => {
    if ((e.key !== "Enter" && e.key !== " ") || !e.target.dataset.i) return;
    e.preventDefault();
    open(e.target);
  });
  // The designs around the hero photo open the same viewer
  document.querySelectorAll(".piece[data-project]").forEach((piece) => {
    const card = cards.find((c) => data[c.dataset.i]?.title === piece.dataset.project);
    if (!card) return void (piece.disabled = true); // renamed or removed project: just a picture
    piece.addEventListener("click", () => {
      filters[0].click(); // "All", so the project is in the viewer's list
      while (card.classList.contains("hide") && !moreBtn.hidden) moreBtn.click();
      open(card);
      opener = piece;
    });
  });
  box.querySelector(".lightbox__close").addEventListener("click", close);
  box.querySelector(".lightbox__prev").addEventListener("click", () => showAt(idx - 1));
  box.querySelector(".lightbox__next").addEventListener("click", () => showAt(idx + 1));
  box.addEventListener("click", (e) => { if (e.target === box) close(); });
  document.addEventListener("keydown", (e) => {
    if (box.hidden) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") showAt(idx - 1);
    if (e.key === "ArrowRight") showAt(idx + 1);
    if (e.key === "Tab") { // keep the keyboard inside the viewer
      const btns = [...box.querySelectorAll("button")];
      const i = btns.indexOf(document.activeElement);
      e.preventDefault();
      btns[(i + (e.shiftKey ? -1 : 1) + btns.length) % btns.length].focus();
    }
  });
}

// ===== Hero designs drift slightly with the mouse =====
const stage = document.querySelector(".hero__stage");
if (stage && matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) {
  const pieces = [...stage.querySelectorAll(".piece")];
  document.querySelector(".hero").addEventListener("pointermove", (e) => {
    const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
    pieces.forEach((p) => p.style.setProperty("translate", `${(-x * p.dataset.depth).toFixed(1)}px ${(-y * p.dataset.depth).toFixed(1)}px`));
  });
}

// ===== Footer year =====
const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();

// ===== PWA: register the service worker (works on https / localhost only) =====
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

// ===== Logo / Home: scroll back to the very top =====
// (#top is the sticky header, so the browser would not move on its own)
document.querySelectorAll('a[href="#top"]').forEach(a => {
  a.addEventListener("click", (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
    history.replaceState(null, "", location.pathname);
  });
});

/* ================= Color palette picker ================= */
(() => {
  const PALETTES = [
    { id: "orange",  name: "Sunset Orange", c: "#fd6f00", c2: "#ff8a2b" },
    { id: "ocean",   name: "Ocean Blue",    c: "#2b7fff", c2: "#5aa2ff" },
    { id: "emerald", name: "Emerald Green", c: "#0ea371", c2: "#2fc48d" },
    { id: "purple",  name: "Royal Purple",  c: "#8b5cf6", c2: "#a78bfa" },
    { id: "rose",    name: "Rose Pink",     c: "#f43f5e", c2: "#fb7185" },
    { id: "teal",    name: "Calm Teal",     c: "#0891b2", c2: "#22b8d6" },
  ];
  const DEFAULT = "orange"; // the palette new visitors see first

  const box = document.querySelector(".palette");
  if (!box) return;
  const btn = box.querySelector(".palette__btn");
  const menu = box.querySelector(".palette__menu");
  const root = document.documentElement;

  menu.innerHTML = '<p class="palette__title">Color palette</p>' + PALETTES.map((p) =>
    `<button class="palette__opt" type="button" role="menuitemradio" data-id="${p.id}" style="--sw:${p.c};--sw2:${p.c2}">
       <span class="palette__sw"></span>${p.name}</button>`).join("");

  const apply = (id) => {
    if (id === DEFAULT) delete root.dataset.palette; else root.dataset.palette = id;
    menu.querySelectorAll(".palette__opt").forEach((o) => o.setAttribute("aria-checked", String(o.dataset.id === id)));
  };
  let saved = null;
  try { saved = localStorage.getItem("palette"); } catch (e) {}
  apply(PALETTES.some((p) => p.id === saved) ? saved : DEFAULT);

  const setOpen = (open) => { box.classList.toggle("open", open); btn.setAttribute("aria-expanded", String(open)); };
  btn.addEventListener("click", (e) => { e.stopPropagation(); setOpen(!box.classList.contains("open")); });
  menu.addEventListener("click", (e) => {
    const opt = e.target.closest(".palette__opt");
    if (!opt) return;
    apply(opt.dataset.id);
    try { localStorage.setItem("palette", opt.dataset.id); } catch (e) {}
    setOpen(false);
  });
  document.addEventListener("click", (e) => { if (!box.contains(e.target)) setOpen(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
})();
