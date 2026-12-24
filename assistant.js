// ===== Floating "Ask me" assistant (free, runs in the browser) =====
// No paid AI: it matches the question to the facts below and replies in
// English, Bisaya or Tagalog. Edit the answers here when your info changes.
(() => {
  const EMAIL = "christiancapuyan092@gmail.com";
  const PHONE = "0970 915 7089";
  const P = () => window.PROJECTS || [];
  const total = () => P().length || 36;
  const count = (cat) => P().filter((p) => p.cat === cat).length;

  // ---- Language: Bisaya (ceb), Tagalog (tl) or English (en) ----
  const CEB = /\b(unsa|asa|pila|kinsa|imong|nimo|naa|wala|dili|unsaon|kanus-a|kanusa|ganahan|mahimo|pwede ba|diay|gyud|lagi|ug|sa imo|ka sa|ikaw ba|nag|maayo|salamat kaayo|unya|kay)\b/;
  const TL = /\b(ano|saan|magkano|sino|paano|kailan|ikaw|mo|ka ba|po|opo|gusto|pwede po|meron|wala po|salamat po|ba ang|niyo|nyo|kayo)\b/;
  function lang(t) {
    const c = (t.match(new RegExp(CEB.source, "g")) || []).length;
    const g = (t.match(new RegExp(TL.source, "g")) || []).length;
    if (!c && !g) return "en";
    return c >= g ? "ceb" : "tl";
  }

  // ---- Topics: keywords + answers in 3 languages ----
  const T = [
    { id: "greet", w: ["hi", "hello", "hey", "kumusta", "kamusta", "musta", "maayong", "morning", "afternoon", "evening", "gandang", "~yo"],
      en: () => "Hi! 👋 I'm Christian's assistant. Ask me about his work, services, skills or how to contact him.",
      ceb: () => "Hi! 👋 Ako ang assistant ni Christian. Pangutana lang bahin sa iyang mga gibuhat, serbisyo, skills o unsaon pag-contact niya.",
      tl: () => "Hi! 👋 Ako ang assistant ni Christian. Magtanong ka tungkol sa kanyang mga gawa, serbisyo, skills o kung paano siya makontak." },
    { id: "price", w: ["price", "prices", "rate", "rates", "cost", "how much", "pila ang", "pila man", "pila imong", "pila sa", "pila ba", "pila ni", "pila tanan", "presyo", "magkano", "bayad", "budget", "fee", "quote", "quotation", "charge", "mahal", "barato"],
      en: () => `Christian prices his work per project, depending on what you need. Contact him at ${EMAIL} / ${PHONE} for a quote.`,
      ceb: () => `Ang presyo ni Christian kay per project, depende sa imong kinahanglan. I-contact siya sa ${EMAIL} / ${PHONE} para sa quote.`,
      tl: () => `Per project ang presyo ni Christian, depende sa kailangan mo. Kontakin siya sa ${EMAIL} / ${PHONE} para sa quote.` },
    { id: "intern", w: ["intern", "internship", "ojt", "practicum", "trainee", "training"],
      en: () => "Yes! Christian is open to an internship now, with a creative, marketing, multimedia or IT team. He can help with graphic and layout design, UI design, photography and photo editing, and project planning. Email him or tap \"Offer an Internship\" in the Hire Me section.",
      ceb: () => "Oo! Open si Christian sa internship karon, sa creative, marketing, multimedia o IT team. Makatabang siya sa graphic ug layout design, UI design, photography ug photo editing, ug project planning. I-tap ang \"Offer an Internship\" sa Hire Me section.",
      tl: () => "Oo! Open si Christian sa internship ngayon, sa creative, marketing, multimedia o IT team. Makakatulong siya sa graphic at layout design, UI design, photography at photo editing, at project planning. I-tap ang \"Offer an Internship\" sa Hire Me section." },
    { id: "contact", w: ["email", "gmail", "phone", "number", "numero", "contact", "kontak", "call", "~text", "reach", "tawag", "~message", "mensahe", "cellphone", "cp", "~mobile"],
      en: () => `You can reach Christian at:\n• Email: ${EMAIL}\n• Phone: ${PHONE}\n• Messenger: https://m.me/christian.capuyan.247922\nOr tap the buttons in the Contact section.`,
      ceb: () => `Ma-contact nimo si Christian sa:\n• Email: ${EMAIL}\n• Phone: ${PHONE}\n• Messenger: https://m.me/christian.capuyan.247922\nO i-tap ang mga button sa Contact section.`,
      tl: () => `Makokontak mo si Christian sa:\n• Email: ${EMAIL}\n• Phone: ${PHONE}\n• Messenger: https://m.me/christian.capuyan.247922\nO i-tap ang mga button sa Contact section.` },
    { id: "social", w: ["facebook", "fb", "instagram", "ig", "tiktok", "social", "socials", "~page", "~account"],
      en: () => "Christian's socials:\n• Facebook: https://www.facebook.com/christian.capuyan.247922\n• Instagram: https://www.instagram.com/chann.y14/\n• TikTok: https://www.tiktok.com/@kynpangraphic5",
      ceb: () => "Mga social ni Christian:\n• Facebook: https://www.facebook.com/christian.capuyan.247922\n• Instagram: https://www.instagram.com/chann.y14/\n• TikTok: https://www.tiktok.com/@kynpangraphic5",
      tl: () => "Mga social ni Christian:\n• Facebook: https://www.facebook.com/christian.capuyan.247922\n• Instagram: https://www.instagram.com/chann.y14/\n• TikTok: https://www.tiktok.com/@kynpangraphic5" },
    { id: "place", w: ["~where", "location", "~asa", "taga", "address", "saan", "located", "based", "lugar", "city", "tangub"],
      en: () => "Christian is based in Tangub City, Misamis Occidental, Philippines.",
      ceb: () => "Taga Tangub City, Misamis Occidental si Christian.",
      tl: () => "Taga Tangub City, Misamis Occidental si Christian." },
    { id: "school", w: ["school", "study", "studying", "~student", "course", "education", "university", "college", "bsis", "eskwela", "skwela", "graduate", "~year", "unm", "kurso"],
      en: () => "Christian is taking a Bachelor of Science in Information Systems (BSIS) at the University of Northwestern Mindanao, Tangub City (2023–2027).",
      ceb: () => "Nag-eskwela si Christian og Bachelor of Science in Information Systems (BSIS) sa University of Northwestern Mindanao, Tangub City (2023–2027).",
      tl: () => "Nag-aaral si Christian ng Bachelor of Science in Information Systems (BSIS) sa University of Northwestern Mindanao, Tangub City (2023–2027)." },
    { id: "award", w: ["award", "awards", "champion", "contest", "achievement", "achievements", "won", "win", "winner", "daog", "nanalo", "leader", "ambassador", "creatives"],
      en: () => "Achievements:\n• Champion, Logo Making Contest – Linggo ng Kabataan, Ramon Magsaysay (2025)\n• Head of Creatives Team\n• School Ambassador, University of Northwestern Mindanao",
      ceb: () => "Mga nakab-ot ni Christian:\n• Champion, Logo Making Contest – Linggo ng Kabataan, Ramon Magsaysay (2025)\n• Head of Creatives Team\n• School Ambassador, University of Northwestern Mindanao",
      tl: () => "Mga nakamit ni Christian:\n• Champion, Logo Making Contest – Linggo ng Kabataan, Ramon Magsaysay (2025)\n• Head of Creatives Team\n• School Ambassador, University of Northwestern Mindanao" },
    { id: "glassframe", w: ["glassframe", "glass", "frame", "monitor", "app", "apps", "apk", "android", "windows", "download", "install", "widget"],
      en: () => "Christian made GlassFrame Monitor, a floating glass widget for Windows plus an Android app and home-screen widget. It shows how much Claude usage is left, battery, CPU, RAM and storage. You can download it for free in the Projects section: tap \"Download for Windows\" (.exe) or \"Download for Android\" (.apk).",
      ceb: () => "Gihimo ni Christian ang GlassFrame Monitor, usa ka floating glass widget para sa Windows ug Android app nga naay home-screen widget. Makita nimo pila pa ang nabilin sa Claude usage, battery, CPU, RAM ug storage. Libre ni ma-download sa Projects section: i-tap ang \"Download for Windows\" (.exe) o \"Download for Android\" (.apk).",
      tl: () => "Ginawa ni Christian ang GlassFrame Monitor, isang floating glass widget para sa Windows at Android app na may home-screen widget. Makikita mo kung gaano pa karami ang natitirang Claude usage, battery, CPU, RAM at storage. Libre itong ma-download sa Projects section: i-tap ang \"Download for Windows\" (.exe) o \"Download for Android\" (.apk)." },
    { id: "shann", w: ["shann", "chann", "shann photo studio", "editor", "lightroom", "attire", "barong", "suit", "toga", "passport", "2x2", "1x1", "id photo", "id picture", "photo editor", "photo app"],
      en: () => "Christian made Shann Photo Studio, a free photo editor for small studios. It corrects studio lighting, puts formal attire (suits, barong, blazers, toga) on an ID photo, and lays out 1×1, 2×2 and passport print sheets. In the Projects section, tap \"Download for Android\" (.apk) or \"Open in Browser\".",
      ceb: () => "Gihimo ni Christian ang Shann Photo Studio, usa ka libre nga photo editor para sa gagmay nga studio. Mo-ayo ni sa lighting, mosul-ob og formal attire (suit, barong, blazer, toga) sa ID photo, ug mo-layout og 1×1, 2×2 ug passport nga print sheet. Sa Projects section, i-tap ang \"Download for Android\" (.apk) o \"Open in Browser\".",
      tl: () => "Ginawa ni Christian ang Shann Photo Studio, isang libreng photo editor para sa maliliit na studio. Inaayos nito ang lighting, nilalagyan ng formal attire (suit, barong, blazer, toga) ang ID photo, at nagla-layout ng 1×1, 2×2 at passport na print sheet. Sa Projects section, i-tap ang \"Download for Android\" (.apk) o \"Open in Browser\"." },
    { id: "stained", w: ["stained", "stained glass", "glass studio", "rose window", "sunlight"],
      en: () => "Christian made Stained Glass Studio, a free web app where you draw a stained glass window, pick the glass colors and watch sunlight shine through it into a stone room. In the Projects section, find Stained Glass Studio and tap \"Open in Browser\".",
      ceb: () => "Gihimo ni Christian ang Stained Glass Studio, usa ka libre nga web app diin maka-drawing ka og stained glass nga bintana, makapili og kolor sa bildo, ug makakita sa kahayag sa adlaw nga molapos niini. Sa Projects section, pangitaa ang Stained Glass Studio ug i-tap ang \"Open in Browser\".",
      tl: () => "Ginawa ni Christian ang Stained Glass Studio, isang libreng web app kung saan makakapag-drawing ka ng stained glass na bintana, makakapili ng kulay ng salamin, at mapapanood ang sikat ng araw na tumatagos dito. Sa Projects section, hanapin ang Stained Glass Studio at i-tap ang \"Open in Browser\"." },
    { id: "capstone", w: ["capstone", "pickleball", "hideout", "~system", "mis", "thesis", "website", "websites", "web", "frontend", "front-end", "developer", "programming", "coding", "booking"],
      en: () => "For his capstone, Christian was the UI Designer, Front-end Developer and Project Manager of the Hideout Pickleball Court Management Information System, an online court booking system. He designed the screens, built the responsive front-end and led the team. See it live: https://hideoutpickleballcourt.online/index.php",
      ceb: () => "Sa iyang capstone, si Christian ang UI Designer, Front-end Developer ug Project Manager sa Hideout Pickleball Court Management Information System, usa ka online court booking system. Siya ang nag-design sa screens, naghimo sa front-end ug nangulo sa team. Tan-awa: https://hideoutpickleballcourt.online/index.php",
      tl: () => "Sa kanyang capstone, si Christian ang UI Designer, Front-end Developer at Project Manager ng Hideout Pickleball Court Management Information System, isang online court booking system. Siya ang nag-design ng screens, gumawa ng front-end at namuno sa team. Tingnan: https://hideoutpickleballcourt.online/index.php" },
    { id: "exp", w: ["experience", "experiences", "~work", "job", "trabaho", "freelance", "freelancer", "freelancing", "~long", "~years", "kanus-a", "kailan", "~since", "started"],
      en: () => "Christian has been a Freelance Graphic Designer since September 2024 (flyers, posters, logos and T-shirt prints for businesses, events and clients) and a Layout Artist for school publications and events. He was also UI Designer & Project Manager for his capstone.",
      ceb: () => "Freelance Graphic Designer si Christian sukad Septyembre 2024 (flyers, posters, logos ug T-shirt prints para sa negosyo, events ug clients) ug Layout Artist sa school publications ug events. UI Designer ug Project Manager pud siya sa iyang capstone.",
      tl: () => "Freelance Graphic Designer si Christian mula Setyembre 2024 (flyers, posters, logos at T-shirt prints para sa negosyo, events at clients) at Layout Artist sa school publications at events. UI Designer at Project Manager din siya sa kanyang capstone." },
    { id: "skills", w: ["skill", "skills", "~good", "expert", "kahibalo", "~kaya", "abilidad", "galing", "talent", "software", "tools", "~app", "photoshop", "canva", "illustrator"],
      en: () => "His skills: Graphic Design, Logo Design, Layout Design, UI Design, Front-end Development, Poster & Flyer Design, T-shirt Design, Photo Editing, Photography, Print-ready file preparation, Project Management and Client Communication.",
      ceb: () => "Iyang mga skills: Graphic Design, Logo Design, Layout Design, UI Design, Poster ug Flyer Design, T-shirt Design, Photo Editing, Photography, Print-ready files, Project Management ug Client Communication.",
      tl: () => "Mga skills niya: Graphic Design, Logo Design, Layout Design, UI Design, Poster at Flyer Design, T-shirt Design, Photo Editing, Photography, Print-ready files, Project Management at Client Communication." },
    { id: "logo", w: ["logo", "logos", "branding", "brand"],
      en: () => `Yes, Christian designs logos. He has ${count("logo")} logo projects here, like the Dagan Finisher logos and SK Cluster 8 Logo, and he won a Logo Making Contest in 2025. Tap "Logo Design" in Projects to see them.`,
      ceb: () => `Oo, nag-design si Christian og logo. Naa siyay ${count("logo")} ka logo diri, sama sa Dagan Finisher logos ug SK Cluster 8 Logo, ug champion siya sa Logo Making Contest 2025. I-tap ang "Logo Design" sa Projects.`,
      tl: () => `Oo, gumagawa si Christian ng logo. May ${count("logo")} na logo projects dito, tulad ng Dagan Finisher logos at SK Cluster 8 Logo, at nanalo siya sa Logo Making Contest 2025. I-tap ang "Logo Design" sa Projects.` },
    { id: "shirt", w: ["shirt", "shirts", "tshirt", "t-shirt", "polo", "jersey", "jerseys", "uniform", "sinina", "damit", "sublimation"],
      en: () => `Yes! He designs T-shirts, polo shirts and jerseys. There are ${count("tshirt")} of them in Projects under "T-shirts & Polo Shirts".`,
      ceb: () => `Oo! Nag-design siya og T-shirts, polo shirts ug jerseys. Naa'y ${count("tshirt")} ka designs sa Projects ubos sa "T-shirts & Polo Shirts".`,
      tl: () => `Oo! Gumagawa siya ng T-shirts, polo shirts at jerseys. May ${count("tshirt")} na designs sa Projects sa ilalim ng "T-shirts & Polo Shirts".` },
    { id: "layout", w: ["layout", "layouts", "publication", "tarpaulin", "tarp", "banner", "banners", "~program", "certificate", "invitation"],
      en: () => `Christian does school layouts, tarpaulins and event materials. See ${count("layout")} of them under "School Layouts" in Projects.`,
      ceb: () => `Nagbuhat si Christian og school layouts, tarpaulins ug event materials. Tan-awa ang ${count("layout")} ka layouts sa "School Layouts" sa Projects.`,
      tl: () => `Gumagawa si Christian ng school layouts, tarpaulins at event materials. Tingnan ang ${count("layout")} na layouts sa "School Layouts" sa Projects.` },
    { id: "poster", w: ["poster", "posters", "flyer", "flyers", "brochure", "pubmat", "pubmats"],
      en: () => `He designs posters, flyers and brochures. See ${count("poster")} of them under "Posters & Flyers" in Projects.`,
      ceb: () => `Nag-design siya og posters, flyers ug brochures. Tan-awa ang ${count("poster")} ka designs sa "Posters & Flyers" sa Projects.`,
      tl: () => `Gumagawa siya ng posters, flyers at brochures. Tingnan ang ${count("poster")} na designs sa "Posters & Flyers" sa Projects.` },
    { id: "projects", w: ["how many", "pila ka", "ilan", "project", "projects", "portfolio", "~works", "sample", "samples", "example", "examples", "gawa", "buhat", "gibuhat", "~output", "outputs", "~design", "~designs"],
      en: () => `Christian has ${total()} projects on this site: ${count("tshirt")} T-shirts & polo shirts, ${count("layout")} school layouts, ${count("logo")} logos and ${count("poster")} posters & flyers. Scroll to Projects to see them.`,
      ceb: () => `Naa'y ${total()} ka projects si Christian diri: ${count("tshirt")} T-shirts ug polo shirts, ${count("layout")} school layouts, ${count("logo")} logos ug ${count("poster")} posters ug flyers. Adto sa Projects para makita.`,
      tl: () => `May ${total()} na projects si Christian dito: ${count("tshirt")} T-shirts at polo shirts, ${count("layout")} school layouts, ${count("logo")} logos at ${count("poster")} posters at flyers. Pumunta sa Projects para makita.` },
    { id: "services", w: ["service", "services", "offer", "offers", "hire", "commission", "order", "serbisyo", "avail", "~available", "magpa", "pagawa", "padesign", "pa-design", "~tabang", "~help"],
      en: () => "Christian offers:\n• Freelance Design – logos, posters, flyers, T-shirt prints\n• Layout & Print – publication layouts, tarpaulins, event materials\n• Internship – open to creative, marketing, multimedia or IT teams\nEmail, call or message him to get started.",
      ceb: () => "Mga serbisyo ni Christian:\n• Freelance Design – logos, posters, flyers, T-shirt prints\n• Layout & Print – publication layouts, tarpaulins, event materials\n• Internship – open sa creative, marketing, multimedia o IT teams\nI-email, tawagi o i-message siya para magsugod.",
      tl: () => "Mga serbisyo ni Christian:\n• Freelance Design – logos, posters, flyers, T-shirt prints\n• Layout & Print – publication layouts, tarpaulins, event materials\n• Internship – open sa creative, marketing, multimedia o IT teams\nI-email, tawagan o i-message siya para magsimula." },
    { id: "process", w: ["process", "steps", "step", "revision", "revisions", "revise", "~edit", "deadline", "rush", "~fast", "dali", "tagal", "dugay", "~file", "~files", "~unsaon", "~paano"],
      en: () => "How it works: 1) Discuss your idea, purpose and deadline. 2) He makes a first design. 3) He revises it based on your feedback. 4) You get print-ready and digital files on time.",
      ceb: () => "Proseso: 1) Istoryahan ang imong idea, purpose ug deadline. 2) Himuon niya ang first design. 3) I-revise base sa imong feedback. 4) Madawat nimo ang print-ready ug digital files sa saktong oras.",
      tl: () => "Proseso: 1) Pag-usapan ang idea, purpose at deadline mo. 2) Gagawa siya ng first design. 3) Ire-revise base sa feedback mo. 4) Matatanggap mo ang print-ready at digital files sa tamang oras." },
    { id: "cv", w: ["resume", "cv", "biodata"],
      en: () => "You can download Christian's resume with the \"Download CV\" button at the top of the page.",
      ceb: () => "Ma-download nimo ang resume ni Christian gamit ang \"Download CV\" button sa taas sa page.",
      tl: () => "Mada-download mo ang resume ni Christian gamit ang \"Download CV\" button sa itaas ng page." },
    { id: "who", w: ["who", "~about", "kinsa", "sino", "introduce", "yourself", "~christian", "~name", "ngalan", "pangalan"],
      en: () => "Christian Capuyan is a graphic designer from Tangub City and a BSIS student at the University of Northwestern Mindanao. He freelances on logos, posters and T-shirt prints, does school layouts, leads his school's Creatives Team, and is open to internships.",
      ceb: () => "Si Christian Capuyan kay graphic designer taga Tangub City ug BSIS student sa University of Northwestern Mindanao. Nag-freelance siya sa logos, posters ug T-shirt prints, nagbuhat og school layouts, nangulo sa Creatives Team sa iyang school, ug open sa internship.",
      tl: () => "Si Christian Capuyan ay graphic designer mula Tangub City at BSIS student sa University of Northwestern Mindanao. Nagfi-freelance siya sa logos, posters at T-shirt prints, gumagawa ng school layouts, namumuno sa Creatives Team ng school niya, at open sa internship." },
    { id: "thanks", w: ["thank", "thanks", "salamat", "ty", "thankyou", "~okay", "~ok", "~nice", "ayos", "~sige"],
      en: () => "You're welcome! 😊 Anything else you'd like to know about Christian?",
      ceb: () => "Walay sapayan! 😊 Naa pa kay gusto mahibal-an bahin ni Christian?",
      tl: () => "Walang anuman! 😊 May iba ka pa bang gustong malaman tungkol kay Christian?" },
  ];
  const UNKNOWN = {
    en: `Sorry, I can only answer questions about Christian and his portfolio. Try asking about his services, projects, skills or contact details, or message him at ${EMAIL}.`,
    ceb: `Pasensya, mga pangutana lang bahin ni Christian ug iyang portfolio ang akong matubag. Pangutana bahin sa iyang serbisyo, projects, skills o contact, o i-message siya sa ${EMAIL}.`,
    tl: `Pasensya, mga tanong lang tungkol kay Christian at sa portfolio niya ang masasagot ko. Magtanong tungkol sa serbisyo, projects, skills o contact niya, o i-message siya sa ${EMAIL}.`,
  };

  // ---- Matching: words + small typos, can answer up to 2 topics ----
  function near(a, b) {           // true if a and b differ by at most 1 letter
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, d = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++d > 1) return false;
      if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
    }
    return d + (a.length - i) + (b.length - j) <= 1;
  }
  // each word counts once (its best keyword); "~word" = common word, counts less
  function score(words, topic) {
    const line = " " + words.join(" ") + " ";
    let s = 0;
    for (const raw of topic.w) {
      const k = raw.replace("~", "");
      if (k.includes(" ")) { if (line.includes(" " + k + " ")) s += 3; }
    }
    for (const w of words) {
      let best = 0;
      for (const raw of topic.w) {
        const weak = raw[0] === "~", k = weak ? raw.slice(1) : raw;
        if (k.includes(" ")) continue;
        let v = 0;
        if (w === k) v = weak ? 1 : 2;
        else if (!weak && k.length >= 4 && w.length >= 4 && (w.startsWith(k) || near(w, k))) v = 1;
        if (v > best) best = v;
      }
      s += best;
    }
    return s;
  }
  function answer(q) {
    const t = q.toLowerCase();
    const L = lang(t);
    const words = t.replace(/[^\p{L}\p{N}\s-]/gu, " ").split(/\s+/).filter(Boolean);
    const ranked = T.map((x) => ({ x, s: score(words, x) })).filter((r) => r.s > 0).sort((a, b) => b.s - a.s);
    if (!ranked.length) return UNKNOWN[L];
    // "Pila ang logo?" can mean "how many" or "how much": answer the number first, then the price.
    // "Pila ka logo?" only means "how many".
    if (/\bpila\b/.test(t) && !/presyo|bayad|price|budget|barato|mahal/.test(t)) {
      const item = ranked.find((r) => ["logo", "shirt", "layout", "poster"].includes(r.x.id));
      if (item) return (/\bpila ka\b/.test(t) ? [item.x] : [item.x, T.find((x) => x.id === "price")]).map((x) => x[L]()).join("\n\n");
    }
    let picks = ranked.slice(0, 2).filter((r, i) => i === 0 || r.s >= 2);
    // greetings/thanks only alone; skip them when a real question is also asked
    if (picks.length > 1) picks = picks.filter((r) => !["greet", "thanks"].includes(r.x.id));
    return picks.map((r) => r.x[L]()).join("\n\n");
  }

  // ---- UI ----
  const SUGGEST = ["What services do you offer?", "Open ka sa internship?", "How can I contact you?", "Pila ang logo?"];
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

  function getReply(q) {
    return new Promise((r) => setTimeout(() => r(answer(q)), 450 + Math.random() * 350));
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
