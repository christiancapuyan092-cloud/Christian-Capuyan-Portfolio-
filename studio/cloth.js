// Cloth simulation for the Jersey Studio.
// A garment is two flat panels (front, back) sewn along matching edge points and
// draped over an invisible body. Units are centimetres and seconds.
// Runs in the browser (window.Cloth) and in Node (used once to bake the draped shapes).
(function (root) {
  "use strict";

  // ---------- The invisible body, as a signed distance field ----------
  const smin = (a, b, k) => {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
  };
  // Tapered capsule from a to b with radii ra and rb.
  function cone(x, y, z, a, b, ra, rb) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    let t = ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - (ra + (rb - ra) * t);
  }
  // Half-length and radius of the torso slab at each height.
  const TORSO = [[-10, 6.6, 9.6], [6, 6.6, 9.6], [18, 5.6, 9], [30, 5.6, 9.2], [40, 7, 10.5], [50, 7.8, 11.3], [58, 7.6, 10]];
  function body(x, y, z) {
    x = Math.abs(x);
    const yy = Math.min(Math.max(y, -10), 58);
    let i = 0;
    while (i < TORSO.length - 2 && yy > TORSO[i + 1][0]) i++;
    const p = TORSO[i], q = TORSO[i + 1];
    let t = (yy - p[0]) / (q[0] - p[0]);
    t = t * t * (3 - 2 * t);
    const a = p[1] + (q[1] - p[1]) * t, r = p[2] + (q[2] - p[2]) * t;
    const chest = z > 0 && y > 38 ? Math.exp(-((y - 50) ** 2) / 60) * 0.8 : 0;
    let d = Math.hypot(Math.max(x - a, 0), Math.max(y - 58, 0) * 1.1, z) - r - chest;
    d = smin(d, cone(x, y, z, [4, 66.5, -1.5], [17.5, 62.2, -0.6], 5.2, 5.9), 7);
    d = smin(d, cone(x, y, z, [17.5, 62, -0.6], [48, 41, 0.6], 6, 4.4), 4);
    return smin(d, cone(x, y, z, [0, 62, -1.5], [0, 84, 0.6], 6.2, 5.8), 3.5);
  }

  // Sampled once into a grid so each lookup is a cheap interpolation.
  const G = { nx: 60, ny: 62, nz: 34, h: 1.8, ox: -53.1, oy: -20, oz: -29.7 };
  let grid;
  function makeGrid() {
    grid = new Float32Array(G.nx * G.ny * G.nz);
    let n = 0;
    for (let k = 0; k < G.nz; k++) for (let j = 0; j < G.ny; j++) for (let i = 0; i < G.nx; i++)
      grid[n++] = body(G.ox + i * G.h, G.oy + j * G.h, G.oz + k * G.h);
  }
  const hit = new Float64Array(4); // distance, gradient
  function sample(x, y, z) {
    const fx = (x - G.ox) / G.h, fy = (y - G.oy) / G.h, fz = (z - G.oz) / G.h;
    const i = fx | 0, j = fy | 0, k = fz | 0;
    if (fx < 0 || fy < 0 || fz < 0 || i > G.nx - 2 || j > G.ny - 2 || k > G.nz - 2) { hit[0] = 99; return; }
    const u = fx - i, v = fy - j, w = fz - k, sy = G.nx, sz = G.nx * G.ny, o = i + j * sy + k * sz;
    const a = grid[o], b = grid[o + 1], c = grid[o + sy], d = grid[o + sy + 1];
    const e = grid[o + sz], f = grid[o + sz + 1], g = grid[o + sz + sy], h = grid[o + sz + sy + 1];
    const ab = a + (b - a) * u, cd = c + (d - c) * u, ef = e + (f - e) * u, gh = g + (h - g) * u;
    const near = ab + (cd - ab) * v, far = ef + (gh - ef) * v;
    hit[0] = near + (far - near) * w;
    hit[1] = ((b - a) * (1 - v) + (d - c) * v) * (1 - w) + ((f - e) * (1 - v) + (h - g) * v) * w;
    hit[2] = (cd - ab) * (1 - w) + (gh - ef) * w;
    hit[3] = far - near;
    const l = Math.hypot(hit[1], hit[2], hit[3]) || 1;
    hit[1] /= l; hit[2] /= l; hit[3] /= l;
  }

  // ---------- Solver ----------
  class Sim {
    // g: { flat: Float32Array xy per point, nf: points in the front panel, tris, seams: [front, back, ...] }
    constructor(g) {
      if (!grid) makeGrid();
      const n = (this.n = g.flat.length / 2);
      this.g = g;
      this.p = new Float32Array(n * 3);
      this.q = new Float32Array(n * 3);
      this.v = new Float32Array(n * 3);
      this.wind = 0; this.time = 0; this.grab = null; this.sewing = 1;

      // Stretch springs on edges; bend springs across each pair of triangles.
      const edge = new Map(), T = g.tris, E = [];
      for (let t = 0; t < T.length; t += 3) for (let e = 0; e < 3; e++) {
        const a = T[t + e], b = T[t + (e + 1) % 3], c = T[t + (e + 2) % 3];
        const key = a < b ? a * n + b : b * n + a, o = edge.get(key);
        if (o === undefined) { edge.set(key, c); E.push([a, b, 0]); } else E.push([o, c, 1]);
      }
      // Shuffle so the solve order has no direction (a fixed hash keeps it repeatable).
      E.sort((a, b) => ((a[0] * 7919 + a[1] * 104729) % 10007) - ((b[0] * 7919 + b[1] * 104729) % 10007));
      this.c = new Uint32Array(E.length * 2);
      this.rest = new Float32Array(E.length);
      this.soft = new Uint8Array(E.length);
      const F = g.flat;
      E.forEach(([a, b, s], i) => {
        this.c[i * 2] = a; this.c[i * 2 + 1] = b; this.soft[i] = s;
        this.rest[i] = Math.hypot(F[a * 2] - F[b * 2], F[a * 2 + 1] - F[b * 2 + 1]);
      });
      this.lay();
    }

    // Panels flat, one in front of the body and one behind, not sewn yet.
    lay() {
      const { flat, nf } = this.g;
      for (let i = 0; i < this.n; i++) {
        this.p[i * 3] = flat[i * 2]; this.p[i * 3 + 1] = flat[i * 2 + 1] + 1.5; this.p[i * 3 + 2] = i < nf ? 17 : -17;
      }
      this.v.fill(0); this.time = 0; this.sewing = 0;
    }
    set(pos) { this.p.set(pos); this.v.fill(0); this.sewing = 1; }

    step(dt, subs = 8) {
      const h = dt / subs, { p, q, v, n, c, rest, soft } = this, S = this.g.seams;
      const bend = 0.0012 / (h * h), damp = Math.exp(-(this.sewing < 1 ? 5 : 2.2) * h);
      for (let s = 0; s < subs; s++) {
        this.time += h;
        const tm = this.time, wind = this.wind;
        if (this.sewing < 1) this.sewing = Math.min(1, this.sewing + h / 1.7);
        // No weight until the shoulders are nearly joined, or the panels would slide off.
        const g = -700 * Math.max(0, (this.sewing - 0.8) * 5);
        for (let i = 0, k = 0; i < n; i++, k += 3) {
          let ax = 0, az = 0;
          if (wind) {
            // Gusts that travel across the cloth.
            const w = Math.sin(tm * 2.3 + p[k + 1] * 0.09 + p[k] * 0.05) + 0.6 * Math.sin(tm * 5.1 - p[k] * 0.16 + p[k + 1] * 0.05);
            ax = wind * (260 + 330 * w); az = wind * 260 * Math.sin(tm * 3.7 + p[k] * 0.12 + p[k + 1] * 0.11);
          }
          v[k] = (v[k] + ax * h) * damp; v[k + 1] = (v[k + 1] + g * h) * damp; v[k + 2] = (v[k + 2] + az * h) * damp;
          q[k] = p[k]; q[k + 1] = p[k + 1]; q[k + 2] = p[k + 2];
          p[k] += v[k] * h; p[k + 1] += v[k + 1] * h; p[k + 2] += v[k + 2] * h;
        }
        for (let i = 0, m = rest.length; i < m; i++) {
          const a = c[i * 2] * 3, b = c[i * 2 + 1] * 3;
          const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2];
          const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
          const f = (l - rest[i]) / l / (2 + (soft[i] ? bend : 0));
          p[a] += dx * f; p[a + 1] += dy * f; p[a + 2] += dz * f;
          p[b] -= dx * f; p[b + 1] -= dy * f; p[b + 2] -= dz * f;
        }
        // While sewing, hold the panels near their pattern so sleeves don't snag.
        if (this.sewing < 1) {
          const F = this.g.flat, hold = 0.12 * (1 - this.sewing);
          for (let i = 0; i < n; i++) { p[i * 3] += (F[i * 2] * 0.97 - p[i * 3]) * hold; p[i * 3 + 1] += (F[i * 2 + 1] + 0.5 - p[i * 3 + 1]) * hold; }
        }
        // Seams: the gap closes while sewing, then stays shut.
        const pull = this.sewing < 1 ? 0.002 + 0.5 * this.sewing ** 5 : 0.5;
        for (let i = 0; i < S.length; i += 2) {
          const a = S[i] * 3, b = S[i + 1] * 3;
          for (let d = 0; d < 3; d++) { const f = (p[b + d] - p[a + d]) * pull; p[a + d] += f; p[b + d] -= f; }
        }
        if (this.grab) for (const [i, w, ox, oy, oz] of this.grab.pts) {
          const k = i * 3, G = this.grab, f = w * 0.25;
          p[k] += (G.x + ox - p[k]) * f; p[k + 1] += (G.y + oy - p[k + 1]) * f; p[k + 2] += (G.z + oz - p[k + 2]) * f;
        }
        for (let k = 0; k < n * 3; k += 3) {
          sample(p[k], p[k + 1], p[k + 2]);
          const d = 0.35 - hit[0];
          if (d > 0) {
            p[k] += hit[1] * d; p[k + 1] += hit[2] * d; p[k + 2] += hit[3] * d;
            // Friction: take back part of the sideways slide.
            const mx = p[k] - q[k], my = p[k + 1] - q[k + 1], mz = p[k + 2] - q[k + 2];
            const mn = mx * hit[1] + my * hit[2] + mz * hit[3], fr = 0.32;
            p[k] -= (mx - mn * hit[1]) * fr; p[k + 1] -= (my - mn * hit[2]) * fr; p[k + 2] -= (mz - mn * hit[3]) * fr;
          }
        }
        for (let k = 0; k < n * 3; k++) {
          const w = (p[k] - q[k]) / h;
          v[k] = w > 400 ? 400 : w < -400 ? -400 : w;
        }
      }
    }
  }

  const api = { Sim, body };
  if (typeof module !== "undefined") module.exports = api; else root.Cloth = api;
})(typeof self !== "undefined" ? self : this);
