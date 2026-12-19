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
const spyIds = ["top", "about", "projects", "hire", "contact"];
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

// ===== Count-up / ring animations =====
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

      if (el.dataset.percent) {
        const ring = el.querySelector(".ring");
        const label = el.querySelector("strong");
        animate(1400, (k) => {
          const v = +el.dataset.percent * k;
          ring.style.setProperty("--p", v);
          label.textContent = Math.round(v) + "%";
        });
      }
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
        (p) => `<article class="project" data-cat="${esc(p.cat)}">
          <div class="project__img"><img src="${esc(encodeURI(p.src))}" alt="${esc(p.title)}" loading="lazy" /></div>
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
      filters.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      current = btn.dataset.filter;
      shown = PAGE;
      apply();
    })
  );
  moreBtn?.addEventListener("click", () => {
    shown += PAGE;
    apply();
  });
  apply();

  // ----- Viewer: click a project image to see it large -----
  const box = document.createElement("div");
  box.className = "lightbox";
  box.hidden = true;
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
    const card = list[idx];
    const img = card.querySelector("img");
    const [title, label] = [...card.querySelectorAll(".project__info span")].map((s) => s.textContent);
    bImg.src = img.src;
    bImg.alt = img.alt;
    bCap.innerHTML = `<strong>${esc(title)}</strong> <span>${esc(label || "")}</span> <em>${idx + 1} / ${list.length}</em>`;
  };
  const open = (card) => {
    list = cards.filter((c) => !c.classList.contains("hide") && c.querySelector(".project__img img"));
    if (!list.length) return;
    box.hidden = false;
    document.body.style.overflow = "hidden";
    showAt(list.indexOf(card));
  };
  const close = () => {
    box.hidden = true;
    document.body.style.overflow = "";
  };

  grid.addEventListener("click", (e) => {
    const card = e.target.closest(".project");
    if (card && card.querySelector(".project__img img")) open(card);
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
  });
}

// ===== Hire page: "Choose plan" fills the form =====
const planSelect = document.getElementById("planSelect");
document.querySelectorAll("[data-plan]").forEach((btn) =>
  btn.addEventListener("click", () => {
    if (planSelect) planSelect.value = btn.dataset.plan;
  })
);

// ===== Forms (front-end only) =====
// Sends the form to Christian's Gmail through FormSubmit (free, no account).
// The very first message sends an "Activate" email to the Gmail: click it once.
const FORM_TO = "https://formsubmit.co/ajax/christiancapuyan092@gmail.com";
async function sendForm(form, msg) {
  const btn = form.querySelector('button[type="submit"]');
  const data = Object.fromEntries(new FormData(form));
  if (data._honey) return;                       // spam bot filled the hidden field
  delete data._honey;
  const isHire = form.id === "hireForm";
  const payload = {
    _subject: (isHire ? "New Hire Request" : "New Message") + " from " + (data.name || "your portfolio"),
    _template: "table",
    _replyto: data.email,
    "Sent from": isHire ? "Hire Me form" : "Contact form",
    ...data,
  };
  btn.disabled = true;
  const label = btn.textContent;
  btn.textContent = "Sending...";
  msg.textContent = "";
  try {
    const r = await fetch(FORM_TO, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    });
    const res = await r.json().catch(() => ({}));
    if (!r.ok || String(res.success) === "false") throw new Error(res.message || "failed");
    msg.textContent = "Thank you! Your message was sent. Christian will reply to your email soon.";
    msg.classList.remove("form__msg--err");
    form.reset();
  } catch {
    msg.innerHTML = 'Sorry, it didn\'t send. Please email <a href="mailto:christiancapuyan092@gmail.com">christiancapuyan092@gmail.com</a> or message him on <a href="https://m.me/christian.capuyan.247922" target="_blank" rel="noopener">Messenger</a>.';
    msg.classList.add("form__msg--err");
  } finally {
    btn.disabled = false;
    btn.textContent = label;
  }
}

document.querySelectorAll(".form").forEach((form) => {
  const msg = form.querySelector(".form__msg");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    let ok = true;
    form.querySelectorAll("[required]").forEach((f) => {
      const bad = !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value));
      f.classList.toggle("invalid", bad);
      if (bad) ok = false;
    });
    if (!ok) {
      msg.textContent = "Please fill in the highlighted fields.";
      return;
    }
    sendForm(form, msg);
  });
  form.querySelectorAll("input, select").forEach((f) =>
    f.addEventListener("input", () => f.classList.remove("invalid"))
  );
});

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
