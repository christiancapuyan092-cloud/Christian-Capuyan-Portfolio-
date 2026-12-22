// Jersey artwork: draws the flat front and back panels on a canvas.
// The same canvas wraps the 3D cloth and is saved as the artwork sheet.
(function () {
  "use strict";

  // One panel is 92 x 78 cm; the sheet holds front (left) and back (right).
  const PW = 92, PH = 78, X0 = -46, Y0 = -3;

  // Small seeded random generator, so a design always redraws the same.
  const rng = (s) => () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return "#" + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
  const lum = (h) => { const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

  const poly = (c, pts) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill(); };
  const fade = (c, y0, y1, a, b) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };

  // Every pattern draws in centimetres with y pointing up: x -46..46, y 0..73.
  // k = {base, second, accent}, r = random, back = is this the back panel.
  const PATTERNS = {
    claws: ["Claw marks", (c, k, r, back) => {
      c.fillStyle = fade(c, 2, 37, k.second, k.base); c.fillRect(-46, -3, 92, 40);
      const slash = (x, y, len, w, lean) => {
        const L = [], R = [], n = 14;
        for (let i = 0; i <= n; i++) {
          const t = i / n, bend = Math.sin(t * 2.6) * 3.2, wd = w * Math.sin(Math.PI * Math.min(1, t * 0.93 + 0.05)) ** 0.8;
          const jag = () => (r() - 0.5) * w * 0.42;
          L.push([x + lean * t * len + bend - wd / 2 + jag(), y + t * len]); R.unshift([x + lean * t * len + bend + wd / 2 + jag(), y + t * len]);
        }
        poly(c, L.concat(R));
      };
      for (const m of [1, -1]) {
        c.save(); c.scale(m, 1);
        for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? k.accent : k.second; slash(6 + i * 4.8, -4 + i * 4.6, 33 - i * 1.5 + r() * 6, 3.3 - i * 0.22, 0.24); }
        for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? k.accent : k.second; slash(25.5 + i * 4, 37 + i * 2.6, 19, 2.3, 0.3); }
        c.restore();
      }
    }],
    rays: ["Sunburst", (c, k, r) => {
      const cx = 0, cy = 4, n = 30;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + 0.05, w = (0.32 + 0.3 * r()) * Math.PI / n * 1.5;
        c.fillStyle = i % 3 === 0 ? k.accent : k.second;
        poly(c, [[cx + Math.cos(a) * 13, cy + Math.sin(a) * 13], [cx + Math.cos(a - w) * 95, cy + Math.sin(a - w) * 95], [cx + Math.cos(a + w) * 95, cy + Math.sin(a + w) * 95]]);
      }
      const g = c.createRadialGradient(0, 48, 5, 0, 48, 36); g.addColorStop(0, k.base); g.addColorStop(0.45, k.base); g.addColorStop(1, k.base + "00");
      c.fillStyle = g; c.fillRect(-46, -3, 92, 80);
    }],
    weave: ["Woven bands", (c, k, r) => {
      // Stepped diamonds, built on a grid like a loom would.
      const u = 0.95, W = 20, set = Array.from({ length: 6 }, () => 2 + Math.floor(r() * 3));
      const cell = (x, y, col) => { c.fillStyle = col; c.fillRect(x, y, u + 0.04, u + 0.04); };
      const band = (y0, rows, period, a, b) => {
        for (let j = 0; j < rows; j++) for (let i = -49; i < 49; i++) {
          const px = Math.abs(((i % period) + period) % period - period / 2), py = Math.abs(j - rows / 2 + 0.5), d = Math.floor(px) + Math.floor(py);
          const v = d % (set[0] + 2);
          if (v === 0) cell(i * u, y0 + j * u, a); else if (v === 2 || d < 1) cell(i * u, y0 + j * u, b);
        }
      };
      c.fillStyle = k.second; c.fillRect(-46, -3, 92, 25);
      band(1, 19, W, k.base, k.accent);
      c.fillStyle = k.accent; c.fillRect(-46, 22, 92, 1); c.fillStyle = k.second; c.fillRect(-46, 24, 92, 0.6);
      for (const m of [1, -1]) {
        c.save(); c.scale(m, 1); c.beginPath(); c.moveTo(24.6, 73); c.lineTo(50, 73); c.lineTo(50, 24); c.lineTo(24.6, 40); c.closePath(); c.clip();
        c.translate(33, 55); c.rotate(-0.62); c.fillStyle = k.second; c.fillRect(-30, -9, 60, 13); c.translate(0, -7.6); band(0, 11, 12, k.base, k.accent); c.restore();
      }
    }],
    shards: ["Shards", (c, k, r) => {
      const cols = 13, rows = 12, P = [];
      for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) P.push([-50 + (i * 100) / cols + (r() - 0.5) * 6.5 + (j % 2 ? 3.8 : 0), -6 + (j * 84) / rows + (r() - 0.5) * 5]);
      const at = (i, j) => P[j * (cols + 1) + i];
      const tri = (a, b, d) => {
        const y = (a[1] + b[1] + d[1]) / 3, x = Math.abs(a[0] + b[0] + d[0]) / 3;
        const t = Math.max(0, Math.min(1, 1.12 - y / 52 + (x > 25 ? 0.45 : 0) + (r() - 0.5) * 0.75));
        const hot = r() > 0.88 && t > 0.35;
        c.fillStyle = c.strokeStyle = hot ? k.accent : mix(k.base, k.second, Math.round(t * 6) / 6); c.lineWidth = 0.12; poly(c, [a, b, d]); c.stroke();
      };
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { tri(at(i, j), at(i + 1, j), at(i, j + 1)); tri(at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)); }
    }],
    contour: ["Contour lines", (c, k, r) => {
      const hills = Array.from({ length: 9 }, () => [(r() - 0.5) * 90, r() * 74, 7 + r() * 13, r() > 0.35 ? 1 : -0.8]);
      const f = (x, y) => hills.reduce((s, h) => s + h[3] * Math.exp(-((x - h[0]) ** 2 + (y - h[1]) ** 2) / (2 * h[2] ** 2)), 0) + y * -0.012;
      const n = 120, m = 100, dx = 94 / n, dy = 80 / m, V = [];
      for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) V.push(f(-47 + i * dx, -4 + j * dy));
      c.lineCap = "round";
      for (let l = 0; l < 26; l++) {
        const iso = -1.7 + l * 0.115; c.beginPath();
        for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
          const o = j * (n + 1) + i, a = V[o], b = V[o + 1], d = V[o + n + 1], e = V[o + n + 2], x = -47 + i * dx, y = -4 + j * dy, q = [];
          if (a < iso !== b < iso) q.push([x + ((iso - a) / (b - a)) * dx, y]);
          if (b < iso !== e < iso) q.push([x + dx, y + ((iso - b) / (e - b)) * dy]);
          if (d < iso !== e < iso) q.push([x + ((iso - d) / (e - d)) * dx, y + dy]);
          if (a < iso !== d < iso) q.push([x, y + ((iso - a) / (d - a)) * dy]);
          for (let s = 0; s + 1 < q.length; s += 2) { c.moveTo(q[s][0], q[s][1]); c.lineTo(q[s + 1][0], q[s + 1][1]); }
        }
        c.strokeStyle = l % 5 === 0 ? k.accent : k.second; c.lineWidth = l % 5 === 0 ? 0.62 : 0.3; c.stroke();
      }
    }],
    halftone: ["Halftone fade", (c, k, r) => {
      const s = 1.75, off = r() * 6;
      c.fillStyle = k.second; c.fillRect(-46, -3, 92, 9);
      for (let j = 0; j < 48; j++) for (let i = -30; i < 30; i++) {
        const x = (i + (j % 2) / 2) * s, y = 4 + j * s * 0.8, wave = Math.sin(x * 0.11 + off) * 5;
        const t = Math.max(0, 1.05 - (y + wave) / 44), side = Math.max(0, (Math.abs(x) - 25) / 17);
        const q = Math.min(1.32, Math.max(t * 1.35, side * 1.25)) * s * 0.52;
        if (q < 0.12) continue;
        c.fillStyle = (i + j * 2) % 9 === 0 ? k.accent : k.second; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill();
      }
    }],
    bolt: ["Lightning", (c, k, r) => {
      for (const m of [1, -1]) {
        c.save(); c.scale(m, 1); c.fillStyle = k.second;
        poly(c, [[50, 80], [22, 80], [26, 58], [19, 55], [25.5, 36], [17, 33], [23, 15], [14, 12], [18, -4], [50, -4]]);
        c.fillStyle = k.accent;
        poly(c, [[21, 80], [24.5, 59], [17.4, 56], [24, 37], [15.3, 34], [21.3, 16], [12, 13], [16, -4], [14, -4], [9.6, 14.6], [18.7, 17.4], [12.6, 35.6], [21.4, 38.6], [14.8, 57.6], [22, 60.4], [18.5, 80]]);
        c.globalAlpha = 0.35; c.fillStyle = k.base;
        for (let i = 0; i < 9; i++) { const x = 27 + r() * 14, y = r() * 60, h = 5 + r() * 9; poly(c, [[x, y + h], [x + 2.4, y + h * 0.45], [x + 1, y + h * 0.4], [x + 2, y], [x - 1, y + h * 0.55], [x + 0.5, y + h * 0.6]]); }
        c.restore();
      }
    }],
    sash: ["Sash", (c, k, r, back) => {
      c.save(); if (back) c.scale(-1, 1); c.translate(0, 38); c.rotate(-0.72);
      c.fillStyle = k.second; c.fillRect(-90, -9, 180, 15); c.fillStyle = k.accent; c.fillRect(-90, 7.3, 180, 2.2); c.fillRect(-90, -11.6, 180, 1.2);
      c.restore();
    }],
    hoops: ["Hoops", (c, k) => {
      for (let y = -3, i = 0; y < 74; y += 6.2, i++) { c.fillStyle = k.second; c.fillRect(-46, y, 92, 3.1); if (i % 3 === 1) { c.fillStyle = k.accent; c.fillRect(-46, y + 3.1, 92, 0.7); } }
    }],
    plain: ["Side panels", (c, k) => {
      for (const m of [1, -1]) {
        c.save(); c.scale(m, 1); c.fillStyle = k.second;
        c.beginPath(); c.moveTo(20, -3); c.quadraticCurveTo(15.5, 26, 27.5, 47); c.lineTo(48, 47); c.lineTo(48, -3); c.fill();
        c.strokeStyle = k.accent; c.lineWidth = 0.9; c.beginPath(); c.moveTo(19, -3); c.quadraticCurveTo(14.5, 26, 27, 48.5); c.stroke(); c.restore();
      }
    }],
  };

  const FONTS = { graduate: ["Varsity", "Graduate", 0.7], anton: ["Block", "Anton", 0.73], saira: ["Condensed", "Saira Extra Condensed", 0.71], racing: ["Speed", "Racing Sans One", 0.7], ops: ["Stencil", "Black Ops One", 0.7] };

  // Where the lettering colour is weak against the cloth, the outline carries it.
  function text(c, str, x, y, cap, maxW, d) {
    if (!str) return;
    const f = FONTS[d.font] || FONTS.graduate, size = cap / f[2];
    c.save(); c.translate(x, y); c.scale(1, -1);
    c.font = (f[1].startsWith("Saira") ? "800 " : "400 ") + size + "px '" + f[1] + "', Impact, sans-serif";
    c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round";
    const w = c.measureText(str).width; if (w > maxW) c.scale(maxW / w, 1);
    c.strokeStyle = d.outline; c.lineWidth = Math.max(0.5, cap * 0.17); if (d.outlined) c.strokeText(str, 0, 0);
    c.fillStyle = d.ink; c.fillText(str, 0, 0); c.restore();
  }

  function panel(c, d, back, g, crest) {
    const k = { base: d.base, second: d.second, accent: d.accent };
    c.fillStyle = d.base; c.fillRect(X0, Y0, PW, PH);
    c.save(); PATTERNS[d.pattern][1](c, k, rng(d.seed * 7 + (back ? 1 : 0)), back); c.restore();

    if (d.cut !== "tank") for (const m of [1, -1]) {
      // Sleeve cuff, then the stitched armhole seam.
      c.save(); c.scale(m, 1); c.lineCap = "butt";
      c.strokeStyle = d.trim; c.lineWidth = 4.4; c.beginPath(); c.moveTo(43, 55.7); c.lineTo(31, 38); c.stroke();
      c.strokeStyle = "rgba(0,0,0,.28)"; c.lineWidth = 0.16; c.beginPath(); c.moveTo(40.3, 55.6); c.lineTo(29, 38.9); c.stroke();
      c.strokeStyle = "rgba(0,0,0,.42)"; c.lineWidth = 0.22; c.beginPath(); c.moveTo(21.8, 68); c.quadraticCurveTo(18.4, 52, 27.6, 41); c.stroke();
      c.strokeStyle = "rgba(255,255,255,.2)"; c.lineWidth = 0.14; c.beginPath(); c.moveTo(22.1, 68); c.quadraticCurveTo(18.8, 52, 27.9, 41); c.stroke();
      c.restore();
    } else for (const m of [1, -1]) {
      c.save(); c.scale(m, 1); c.strokeStyle = d.trim; c.lineWidth = 3; c.beginPath(); c.moveTo(17.4, 70); c.quadraticCurveTo(16.3, 55, 20, 50); c.quadraticCurveTo(22, 47, 27, 45.4); c.stroke(); c.restore();
    }
    c.strokeStyle = "rgba(0,0,0,.28)"; c.lineWidth = 0.14;
    for (const o of [1.7, 2.1]) { c.beginPath(); c.moveTo(-28, 1.5 + o); c.quadraticCurveTo(0, -1.4 + o, 28, 1.5 + o); c.stroke(); }

    if (d.cut === "polo" && !back) {
      c.fillStyle = d.trim; c.fillRect(-1.7, 47, 3.4, 18);
      c.strokeStyle = "rgba(0,0,0,.35)"; c.lineWidth = 0.16; c.strokeRect(-1.7, 47, 3.4, 18); c.strokeRect(-1.35, 47.35, 2.7, 1.7);
      for (const y of [51.5, 56.2, 60.9]) {
        c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath(); c.arc(0.1, y - 0.12, 0.72, 0, 7); c.fill();
        c.fillStyle = mix(d.trim, lum(d.trim) > 0.4 ? "#000000" : "#ffffff", 0.35); c.beginPath(); c.arc(0, y, 0.62, 0, 7); c.fill();
      }
    }

    if (back) {
      text(c, d.name.toUpperCase(), 0, 55, 4.4, 34, d);
      text(c, d.number, 0, 27, 23.5, 32, d);
    } else {
      const polo = d.cut === "polo", top = d.cut === "tank" || d.cut === "vneck" ? 43 : 47.5;
      if (polo) {
        text(c, d.team.toUpperCase(), 0, 38.6, 5.4, 36, d);
        text(c, d.number, 0, 23.5, 11.5, 24, d);
      } else {
        text(c, d.team.toUpperCase(), 0, top - 3, 6, 36, d);
        text(c, d.number, 0, top - 20, 14, 28, d);
      }
      if (crest) {
        const s = 7.6, a = crest.width / crest.height, w = a > 1 ? s : s * a, h = a > 1 ? s / a : s;
        const x = d.cut === "tank" ? 10.6 : 11.5, y = d.cut === "tank" ? 54 : 55.8;
        c.save(); c.translate(x, y); c.scale(1, -1); c.imageSmoothingQuality = "high"; c.drawImage(crest, -w / 2, -h / 2, w, h); c.restore();
      }
    }
  }

  // Draws both panels side by side on a canvas twice as wide as one panel.
  function draw(canvas, d, crest) {
    const c = canvas.getContext("2d"), s = canvas.width / 2 / PW, sy = canvas.height / PH;
    for (let i = 0; i < 2; i++) {
      c.save(); c.beginPath(); c.rect((i * canvas.width) / 2, 0, canvas.width / 2, canvas.height); c.clip();
      // Seen from behind, the back panel's x runs the other way.
      c.setTransform(s, 0, 0, -sy, (i + 0.5) * canvas.width / 2, canvas.height + Y0 * sy);
      panel(c, d, i === 1, null, crest); c.restore();
    }
  }
  // Texture coordinates for a flat point (cm).
  const uv = (x, y, back) => [((back ? -x : x) - X0) / PW / 2 + (back ? 0.5 : 0), (y - Y0) / PH];

  window.Art = { draw, uv, PATTERNS, FONTS, mix, lum, contrast, PW, PH, X0, Y0 };
})();
