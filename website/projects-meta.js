// ===== Titles, grouping and order of the projects (safe to edit by hand) =====
// projects-data.js is rebuilt by update-projects.bat; this file is NOT, so your
// titles and order stay.
//
// - The order here is the order on the website: best work first.
// - images: "folder/file name" without .jpg/.png. Several images = one project.
// - cover (optional): use a different picture for the first image.
// - badge (optional): small label beside the title, e.g. badge: "Champion"
// - New images that are not listed here still show, at the very top.
window.PROJECT_GROUPS = [
  { title: "National Heroes Day Poster", images: ["poster/I-GENS"] },
  { title: "SK Barangay Esperanza Logo", badge: "Champion", images: ["logo/BARANGAY ESPERANZA"] },
  { title: "Thunder Wolves CICT Jersey Set", images: ["tshirt/T-shirt 1", "tshirt/T-shirt 2", "tshirt/T-shirt 3", "tshirt/T-shirt 4", "tshirt/Jersey 2", "tshirt/Jersey 3", "tshirt/Jersey 4", "tshirt/Jersey 5"] },
  { title: "CICT Days 2025 Poster", images: ["layout/dsds"] },
  { title: "SK Barangay Caniangan Logo", badge: "Champion", images: ["logo/BARANGAY CANIANGAN"] },
  { title: "I-GENS Banner Set", images: ["layout/IGENS Banners"], cover: "featured/igens-banners.jpg" },
  { title: "TCGC Gandaw Singers Polo", images: ["tshirt/SSC POLO SHIRT-Recovered"] },
  { title: "UNM I-GENS 2026 Event Slides", images: ["layout/1 (3)", "layout/7", "layout/12", "layout/5", "layout/6", "layout/8", "layout/9", "layout/10", "layout/13", "layout/14", "layout/15", "layout/3 (2)", "layout/4", "layout/11", "layout/16", "layout/17", "layout/18"] },
  { title: "Setting Sail for ASEAN 2026 Poster", images: ["poster/sail"] },
  { title: "Altar Server Jersey", images: ["tshirt/Esports jersey mockup1 (1)"] },
  { title: "SK Barangay Switch Logo", badge: "Champion", images: ["logo/BARANGAY SWITCH"] },
  { title: "BSIT Polo Shirt", images: ["tshirt/Polo Shirt 5", "tshirt/Polo Shirt 7", "tshirt/Polo Shirt 9", "tshirt/Polo Shirt 11"] },

  { title: "CICT Convocation 2026 Program", images: ["layout/1 (2)", "layout/2 (2)", "layout/3"] },
  { title: "Cambodia Travel Brochure", images: ["poster/Cambodia Brochure", "poster/Cambodia"] },
  { title: "Dagan Para sa Kabataan Finisher Logos", images: ["logo/Dagan 3K Finisher Logo", "logo/Dagan 6K Finisher Logo", "logo/Dagan 500M Finisher Logo"] },
  { title: "Student Council Polo Series", images: ["tshirt/apollo (1) (1)", "tshirt/CET Polo Shirt", "tshirt/apollo (1) cbm"] },
  { title: "Pride Icon 2025 Candidates", images: ["layout/MR AND MISS"] },
  { title: "Globe Emblem", images: ["logo/channy"] },
  { title: "Praise and Worship Team Polo", images: ["tshirt/apollo (1)"] },
  { title: "CAES Convocation 2025 Program", images: ["layout/1", "layout/2"] },
  { title: "NMSCST Varsity Jacket", images: ["tshirt/chinese collar design (1) (1)"] },
  { title: "Red Lynx Basketball Uniform", images: ["tshirt/Jersey 1"] },
  { title: "SK Cluster 8 Logo", badge: "Champion", images: ["logo/SK Cluster 8 Logo"] },
  { title: "Realizing Internationalization Event", images: ["layout/PPT Program", "layout/19"] },
  { title: "Baybayin Student Council Polo", images: ["tshirt/Polo Shirt 2"] },
  { title: "Internationalization Phase I Posters", images: ["poster/1", "poster/2"] },
  { title: "SSLG Polo Shirt", images: ["tshirt/Polo Shirt 1"] },
  { title: "Agriculture Students Polo", images: ["tshirt/Polo Shirt 4", "tshirt/Copy of POLO SHIRT"] },
  { title: "Farm Landscape Polo", images: ["tshirt/Polo Shirt 3"] },
  { title: "CICT Governor Polo", images: ["tshirt/SSC POLO SHIRT (1)"] },
  { title: "Thunder Wolves Polo", images: ["tshirt/joven"] },
  { title: "UP Cebu Student Government Polo", images: ["tshirt/Copy of chinese collar design (1) (1)-Recovered"] },
  { title: "Isabela State University Council Polo", images: ["tshirt/polo 3 design"] },
  { title: "I-GENS Profile Cards", images: ["layout/Name_"] },
  { title: "Midterm Clearance Pubmat", images: ["layout/MIDTERM"] },
  { title: "Hideout Pickleball MIS", images: ["ui/Hideout Pickleball MIS"] },
];

// Exact copies of images above: not shown again.
window.PROJECT_HIDDEN = ["layout/2 (3)", "tshirt/Polo Shirt 6", "tshirt/Polo Shirt 8", "tshirt/Polo Shirt 10", "tshirt/Polo Shirt 12"];

// Turns the image list into the project list used by the page and the assistant.
(() => {
  const key = (src) => src.replace(/^.*_web\//, "").replace(/\.\w+$/, "");
  const left = new Map((window.PROJECTS || []).map((p) => [key(p.src), p]));
  window.PROJECT_HIDDEN.forEach((k) => left.delete(k));
  const listed = [];
  window.PROJECT_GROUPS.forEach((g) => {
    const found = g.images.filter((k) => left.has(k));
    if (!found.length) return; // its images were deleted
    const first = left.get(found[0]);
    const images = found.map((k) => left.get(k).src);
    if (g.cover) images[0] = g.cover;
    found.forEach((k) => left.delete(k));
    listed.push({ ...first, src: images[0], title: g.title, badge: g.badge, images });
  });
  const fresh = [...left.values()].map((p) => ({ ...p, images: [p.src] }));
  window.PROJECTS = [...fresh, ...listed];
})();
