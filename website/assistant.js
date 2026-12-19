// ===== Floating "Ask me" assistant =====
// Sends questions to /api/chat (AI, answers only from the portfolio).
// If the AI is not set up or offline, it answers from the facts below.
(() => {
  const EMAIL = "christiancapuyan092@gmail.com";
  const PHONE = "0970 915 7089";
  const total = () => (window.PROJECTS || []).length || 77;
  const count = (cat) => (window.PROJECTS || []).filter((p) => p.cat === cat).length;

  // ---- Built-in answers (used when the AI is not available) ----
  const FAQ = [
    { k: /\b(hi|hello|hey|kumusta|kamusta|maayong|good (morning|afternoon|evening)|musta)\b/,
      a: () => "Hi! 👋 I'm Christian's portfolio assistant. Ask me about his work, skills, services, education or how to contact him." },
    { k: /(price|rate|cost|how much|pila|presyo|magkano|bayad|budget|fee|quote)/,
      a: () => `Christian prices his work per project, depending on what you need. Send a request through the Hire Me form, or contact him at ${EMAIL} or ${PHONE} for a quote.` },
    { k: /(intern|ojt|on the job|practicum)/,
      a: () => "Yes! Christian is open to an internship (available now) with a creative, marketing, multimedia or IT team. He can help with graphic and layout design, UI design, photography and photo editing, and project planning. Use the \"Offer an Internship\" button in the Hire Me section." },
    { k: /(email|gmail|phone|number|numero|contact|kontak|call|text|reach|message him|tawag)/,
      a: () => `You can reach Christian at:\n• Email: ${EMAIL}\n• Phone: ${PHONE}\nOr use the Contact form at the bottom of this page.` },
    { k: /(facebook|instagram|tiktok|social|fb\b|ig\b)/,
      a: () => "Christian's socials:\n• Facebook: https://www.facebook.com/christian.capuyan.247922\n• Instagram: https://www.instagram.com/chann.y14/\n• TikTok: https://www.tiktok.com/@kynpangraphic5" },
    { k: /(where|location|asa|taga|address|saan|located|based)/,
      a: () => "Christian is based in Tangub City, Misamis Occidental, Philippines." },
    { k: /(school|study|studying|course|education|university|college|bsis|eskwela|skwela|nag eskwela|graduate)/,
      a: () => "Christian is taking a Bachelor of Science in Information Systems (BSIS) at the University of Northwestern Mindanao, Tangub City (2023–2027)." },
    { k: /(award|champion|contest|achievement|won|winner|daog|leader|ambassador)/,
      a: () => "Achievements:\n• Champion, Logo Making Contest – Linggo ng Kabataan, Ramon Magsaysay (2025)\n• Head of Creatives Team\n• School Ambassador, University of Northwestern Mindanao" },
    { k: /(capstone|pickleball|system|ui design|app design)/,
      a: () => "For his capstone, Christian was the UI Designer & Project Manager of the Hideout Pickleball Management Information System. He designed the screens and user flow, and led the team's planning and deadlines." },
    { k: /(experience|work history|job|trabaho|freelanc|how long|years)/,
      a: () => "Christian has been a Freelance Graphic Designer since September 2024 (flyers, posters, logos and T-shirt prints for businesses, events and clients) and a Layout Artist for school publications and events. He was also UI Designer & Project Manager for his capstone project." },
    { k: /(skill|good at|expert|kahibalo|abilidad|software|tools?)/,
      a: () => "His skills: Graphic Design, Logo Design, Layout Design, UI Design, Poster & Flyer Design, T-shirt Design, Photo Editing, Photography, Print-ready file preparation, Project Management and Client Communication." },
    { k: /(logo)/,
      a: () => `Yes, Christian designs logos. He has ${count("logo")} logo projects here, like the Dagan Finisher logos and SK Cluster 8 Logo, and he won a Logo Making Contest in 2025. Tap "Logo Design" in Projects to see them.` },
    { k: /(shirt|polo|jersey|tshirt|t-shirt|uniform|sinina)/,
      a: () => `Yes! He designs T-shirts, polo shirts and jerseys. There are ${count("tshirt")} of them in the Projects section under "T-shirts & Polo Shirts".` },
    { k: /(layout|publication|tarpaulin|tarp|banner|program)/,
      a: () => `Christian does school layouts, tarpaulins and event materials. See ${count("layout")} of them under "School Layouts" in Projects.` },
    { k: /(poster|flyer|brochure)/,
      a: () => `He designs posters, flyers and brochures. See ${count("poster")} of them under "Posters & Flyers" in Projects.` },
    { k: /(project|portfolio|works?|sample|example|gawa|buhat|output)/,
      a: () => `Christian has ${total()} projects on this site: ${count("tshirt")} T-shirts & polo shirts, ${count("layout")} school layouts, ${count("logo")} logos and ${count("poster")} posters & flyers. Scroll to the Projects section to see them.` },
    { k: /(service|offer|hire|commission|order|pa ?design|can you|can he|unsa.*(buhat|himo)|what do)/,
      a: () => "Christian offers:\n• Freelance Design – logos, posters, flyers, T-shirt prints\n• Layout & Print – publication layouts, tarpaulins, event materials\n• Internship – open to creative, marketing, multimedia or IT teams\nUse the Hire Me section to send a request." },
    { k: /(process|how does it work|steps|revision|revise|deadline|how long.*(take|finish))/,
      a: () => "How it works: 1) Discuss your idea, purpose and deadline. 2) He makes a first design. 3) He revises it based on your feedback. 4) You get print-ready and digital files on time." },
    { k: /(resume|cv)/,
      a: () => "You can download Christian's resume with the \"Download CV\" button at the top of the page." },
    { k: /(who|about|kinsa|sino|introduce|tell me about)/,
      a: () => "Christian Capuyan is a graphic designer from Tangub City and a BSIS student at the University of Northwestern Mindanao. He freelances on logos, posters and T-shirt prints, does school layouts, leads his school's Creatives Team, and is open to internships." },
    { k: /(thank|salamat|thanks|ty\b)/, a: () => "You're welcome! 😊 Anything else you'd like to know about Christian?" },
  ];
  function localAnswer(q) {
    const t = q.toLowerCase();
    for (const f of FAQ) if (f.k.test(t)) return f.a();
    return `I can only answer questions about Christian and his portfolio. Try asking about his services, projects, skills or contact details, or message him at ${EMAIL}.`;
  }

  // ---- UI ----
  const SUGGEST = ["What services do you offer?", "Are you open to internship?", "How can I contact you?", "How much is a logo?"];
  const root = document.createElement("div");
  root.className = "chat";
  root.innerHTML = `
    <button class="chat__fab" aria-label="Ask about Christian" aria-expanded="false">
      <svg class="chat__ic-open" viewBox="0 0 24 24"><path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.4A8.5 8.5 0 1 1 21 12z"/><path d="M8.5 10.5h7M8.5 13.5h4.5"/></svg>
      <svg class="chat__ic-close" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>
      <span class="chat__fab-label">Ask me</span>
    </button>
    <section class="chat__panel" role="dialog" aria-label="Ask about Christian" hidden>
      <header class="chat__head">
        <img src="icons/icon-192.png" alt="" class="chat__avatar" />
        <div><strong>Ask about Christian</strong><span>Answers come from this portfolio</span></div>
        <button class="chat__x" aria-label="Close">&times;</button>
      </header>
      <div class="chat__log" aria-live="polite"></div>
      <div class="chat__chips"></div>
      <form class="chat__form">
        <input type="text" maxlength="500" placeholder="Type your question…" aria-label="Your question" autocomplete="off" />
        <button type="submit" aria-label="Send"><svg viewBox="0 0 24 24"><path d="M4 12 20 4l-6 16-3-7z"/></svg></button>
      </form>
    </section>`;
  document.body.appendChild(root);

  const fab = root.querySelector(".chat__fab");
  const panel = root.querySelector(".chat__panel");
  const log = root.querySelector(".chat__log");
  const chips = root.querySelector(".chat__chips");
  const form = root.querySelector(".chat__form");
  const input = form.querySelector("input");
  const history = [];
  let busy = false;

  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const linkify = (s) => esc(s)
    .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')
    .replace(/([\w.+-]+@[\w-]+\.[\w.]+)/g, '<a href="mailto:$1">$1</a>')
    .replace(/\b(09\d{2} ?\d{3} ?\d{4})\b/g, (m) => `<a href="tel:+63${m.replace(/\D/g, "").slice(1)}">${m}</a>`)
    .replace(/\n/g, "<br>");

  function add(role, text) {
    const el = document.createElement("div");
    el.className = "chat__msg chat__msg--" + role;
    el.innerHTML = linkify(text);
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }
  function showChips() {
    chips.innerHTML = "";
    SUGGEST.forEach((s) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = s;
      b.addEventListener("click", () => ask(s));
      chips.appendChild(b);
    });
  }

  async function getReply(q) {
    if (location.protocol === "file:") return localAnswer(q);
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 30000);
      const r = await fetch("/api/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }), signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (!r.ok) return localAnswer(q);
      const data = await r.json();
      return data.reply || localAnswer(q);
    } catch {
      return localAnswer(q);
    }
  }

  async function ask(q) {
    q = q.trim();
    if (!q || busy) return;
    busy = true; chips.innerHTML = ""; input.value = "";
    add("user", q);
    history.push({ role: "user", content: q });
    const typing = add("bot", "");
    typing.classList.add("chat__msg--typing");
    typing.innerHTML = "<i></i><i></i><i></i>";
    const reply = await getReply(q);
    typing.remove();
    add("bot", reply);
    history.push({ role: "assistant", content: reply });
    busy = false; input.focus();
  }

  function setOpen(open) {
    panel.hidden = !open;
    root.classList.toggle("open", open);
    fab.setAttribute("aria-expanded", open);
    if (open) {
      if (!log.children.length) { add("bot", "Hi! 👋 I'm Christian's assistant. Ask me anything about his work, services, skills or how to reach him."); showChips(); }
      setTimeout(() => input.focus(), 50);
    }
  }
  fab.addEventListener("click", () => setOpen(panel.hidden));
  root.querySelector(".chat__x").addEventListener("click", () => setOpen(false));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) setOpen(false); });
  form.addEventListener("submit", (e) => { e.preventDefault(); ask(input.value); });
})();
