// The 3D stage: lights, the cloth mesh, the collar, and turning or pulling the shirt.
(function () {
  "use strict";
  const T = window.THREE, { Sim } = window.Cloth, V = T.Vector3;
  const un = (s, A) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new A(u.buffer); };
  const cm = (s) => Float32Array.from(un(s, Int16Array), (v) => v / 400);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  function knit() {
    // A tileable normal map of the small holes in sports mesh.
    const n = 64, h = new Float32Array(n * n), c = document.createElement("canvas"); c.width = c.height = n;
    const at = (x, y) => h[((y + n) % n) * n + ((x + n) % n)];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const d = (a, b) => Math.hypot(((x - a + 96) % 64) - 32, ((y - b + 96) % 64) - 32);
      h[y * n + x] = -Math.exp(-(Math.min(d(16, 16), d(48, 48)) ** 2) / 50) + 0.12 * Math.sin((x * Math.PI) / 4);
    }
    const g = c.getContext("2d"), im = g.createImageData(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * 2.2, dy = (at(x, y + 1) - at(x, y - 1)) * 2.2, l = Math.hypot(dx, dy, 1), o = (y * n + x) * 4;
      im.data.set([128 + (dx / l) * 127, 128 + (dy / l) * 127, 128 + 127 / l, 255], o);
    }
    g.putImageData(im, 0, 0);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(184, 78); t.anisotropy = 4; return t;
  }

  class Stage {
    constructor(canvas, sheet) {
      const r = (this.r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }));
      r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
      this.canvas = canvas; this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(24, 1, 20, 600);
      this.turn = new T.Group(); this.scene.add(this.turn);
      this.yaw = -0.42; this.toYaw = -0.42; this.pitch = 0.05; this.zoom = 1; this.mode = "turn"; this.breeze = false;

      // Softboxes for reflections, plus one key light that casts the folds' shadows.
      const room = new T.Scene(), box = (x, y, z, w, h, d, p) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(p, p, p) })); m.position.set(x, y, z); room.add(m); };
      const shell = new T.Mesh(new T.SphereGeometry(50), new T.MeshBasicMaterial({ color: new T.Color(0.42, 0.43, 0.45), side: T.BackSide })); room.add(shell);
      box(-22, 14, 14, 3, 26, 18, 4); box(24, 8, 4, 3, 24, 12, 2.2); box(0, 28, 0, 26, 2, 20, 2.4); box(0, -28, 0, 60, 2, 60, 0.12);
      const pm = new T.PMREMGenerator(r); this.scene.environment = pm.fromScene(room, 0.03).texture; pm.dispose();
      const key = new T.DirectionalLight(0xffffff, 1.75); key.position.set(-75, 95, 105); key.target.position.set(0, 36, 0); key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52, near: 40, far: 280 });
      key.shadow.bias = -0.0012; key.shadow.normalBias = 0.5; key.shadow.radius = 5;
      const rim = new T.DirectionalLight(0xffffff, 0.9); rim.position.set(80, 50, -70); rim.target.position.set(0, 36, 0);
      this.scene.add(key, key.target, rim, rim.target);

      this.map = new T.CanvasTexture(sheet); this.map.colorSpace = T.SRGBColorSpace; this.map.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy());
      const nm = knit(), cloth = { map: this.map, normalMap: nm, normalScale: new T.Vector2(0.28, 0.28), roughness: 0.72, envMapIntensity: 0.55, sheen: 0.08, sheenRoughness: 0.5 };
      this.outer = new T.MeshPhysicalMaterial({ ...cloth, side: T.FrontSide, shadowSide: T.DoubleSide });
      this.inner = new T.MeshStandardMaterial({ map: this.map, color: 0x8a8a8a, roughness: 0.95, envMapIntensity: 0.3, side: T.BackSide });
      this.trim = new T.MeshStandardMaterial({ roughness: 0.8, envMapIntensity: 0.6, side: T.DoubleSide, shadowSide: T.DoubleSide });
      this.sims = {}; this.bind(); this.last = 0; this.acc = 0; this.sleep = 0;
      new ResizeObserver(() => this.size()).observe(canvas); this.size();
      r.setAnimationLoop((t) => this.frame(t));
    }

    size() {
      const w = this.canvas.clientWidth || 1, h = this.canvas.clientHeight || 1;
      this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); this.r.setSize(w, h, false); this.aim(this.cam, w / h); this.dirty = true;
    }
    aim(cam, asp, zoom = this.zoom) {
      // Fit an 82 x 88 cm window, whichever way the stage is shaped.
      const small = cam === this.cam && this.canvas.clientHeight < 560;
      const f = Math.tan((cam.fov * Math.PI) / 360), dist = Math.max((small ? 50 : 45) / f, 45 / (f * asp)) / zoom;
      // On screen, sit a little high so the toolbar stays clear of the hem.
      const mid = cam === this.cam && !small ? 33.5 : 36;
      cam.aspect = asp; cam.position.set(0, mid + Math.sin(this.pitch) * dist, Math.cos(this.pitch) * dist); cam.lookAt(0, mid, 0); cam.updateProjectionMatrix();
    }

    cut(name) {
      if (!this.sims[name]) this.sims[name] = this.make(name);
      for (const k in this.sims) this.sims[k].group.visible = k === name;
      this.now = this.sims[name]; this.refresh();
    }
    make(name) {
      const s = window.GARMENTS[name], g = { nf: s.nf, flat: cm(s.flat), tris: un(s.tris, Uint16Array), seams: un(s.seams, Uint16Array) };
      const sim = new Sim(g), rest = cm(s.pos), n = sim.n; sim.set(rest);
      const geo = new T.BufferGeometry(), uv = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) uv.set(window.Art.uv(g.flat[i * 2], g.flat[i * 2 + 1], i >= g.nf), i * 2);
      geo.setAttribute("position", new T.BufferAttribute(sim.p, 3)); geo.setAttribute("normal", new T.BufferAttribute(new Float32Array(n * 3), 3));
      geo.setAttribute("uv", new T.BufferAttribute(uv, 2)); geo.setIndex(new T.BufferAttribute(g.tris, 1)); geo.boundingSphere = new T.Sphere(new V(0, 36, 0), 90);
      const group = new T.Group(), out = new T.Mesh(geo, this.outer), ins = new T.Mesh(geo, this.inner);
      out.castShadow = out.receiveShadow = ins.receiveShadow = true; group.add(out, ins); this.turn.add(group);

      // Neckline: the loop of edge points and the cloth points beside each one.
      const neck = un(s.neck, Uint16Array), near = Array.from(neck, () => new Set()), on = new Map(Array.from(neck, (v, i) => [v, i])), twin = new Map();
      for (let i = 0; i < g.seams.length; i += 2) { twin.set(g.seams[i], g.seams[i + 1]); twin.set(g.seams[i + 1], g.seams[i]); }
      for (let t = 0; t < g.tris.length; t += 3) for (let e = 0; e < 3; e++) { const i = on.get(g.tris[t + e]); if (i !== undefined) for (let f = 0; f < 3; f++) if (!on.has(g.tris[t + f]) && !twin.has(g.tris[t + f])) near[i].add(g.tris[t + f]); }
      const polo = name === "polo", start = (s.nfn - 1) / 2, segs = neck.length * 4 + 1, rows = polo ? 10 : 8;
      const cg = new T.BufferGeometry(), cp = new Float32Array(segs * rows * 3), ix = [];
      for (let i = 0; i < segs - 1; i++) for (let j = 0; j < rows - 1; j++) { const a = i * rows + j, b = a + rows; ix.push(a, b, a + 1, b, b + 1, a + 1); }
      cg.setAttribute("position", new T.BufferAttribute(cp, 3)); cg.setIndex(ix); cg.boundingSphere = geo.boundingSphere;
      const cm2 = new T.Mesh(cg, this.trim); cm2.castShadow = cm2.receiveShadow = true; group.add(cm2);
      return { sim, geo, group, out, rest, g, cg, collar: { neck, near: near.map((x) => [...x]), polo, start, segs, rows } };
    }

    refresh() {
      const { sim, geo, g, cg, collar: K } = this.now;
      geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
      const N = geo.attributes.normal.array, S = g.seams, p = sim.p;
      if (sim.sewing > 0.7) for (let i = 0; i < S.length; i += 2) {
        const a = S[i] * 3, b = S[i + 1] * 3; let x = N[a] + N[b], y = N[a + 1] + N[b + 1], z = N[a + 2] + N[b + 2]; const l = Math.hypot(x, y, z) || 1;
        N[a] = N[b] = x / l; N[a + 1] = N[b + 1] = y / l; N[a + 2] = N[b + 2] = z / l;
      }
      geo.attributes.normal.needsUpdate = true;

      // Collar: sweep a profile around the neckline, following the cloth.
      const m = K.neck.length, P = [], D = [], M = [], get = (A, i) => new V(A[i * 3], A[i * 3 + 1], A[i * 3 + 2]), w = (i) => (i + m * 2) % m;
      for (let i = 0; i < m; i++) P.push(get(p, K.neck[i]));
      const Q = P.map((v, i) => v.clone().multiplyScalar(2).add(P[w(i - 1)]).add(P[w(i + 1)]).multiplyScalar(0.25));
      for (let i = 0; i < m; i++) {
        const t = P[w(i + 1)].clone().sub(P[w(i - 1)]).normalize(), inn = new V(); let c = 0;
        for (const j of K.near[i]) { inn.add(get(p, j)); c++; }
        const d = c ? P[i].clone().sub(inn.multiplyScalar(1 / c)) : new V(0, 1, 0); d.addScaledVector(t, -d.dot(t)).normalize();
        D.push(d); M.push(get(N, K.neck[i]));
      }
      const soft = (A) => { let B = A; for (let r = 0; r < 2; r++) B = B.map((v, i) => v.clone().multiplyScalar(2).add(B[w(i - 1)]).add(B[w(i + 1)]).normalize()); return B; };
      const D2 = soft(D), M2 = soft(M), out = cg.attributes.position.array;
      const cr = (A, x) => { const i = Math.floor(x), t = x - i, a = A[w(i - 1)], b = A[w(i)], c = A[w(i + 1)], d = A[w(i + 2)], f = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); return new V(f("x"), f("y"), f("z")); };
      const RIB = [[-0.5, 0.05], [-0.3, 0.3], [0.5, 0.38], [1.3, 0.3], [1.75, 0.08], [1.6, -0.12], [0.6, -0.12], [-0.3, -0.1]], up = new V(0, 1, 0);
      let o = 0;
      for (let s = 0; s < K.segs; s++) {
        const x = K.start + s / 4, b = cr(K.polo ? Q : P, x), d = cr(D2, x).normalize(), n = cr(M2, x).normalize();
        const put = (v) => { out[o++] = v.x; out[o++] = v.y; out[o++] = v.z; };
        if (!K.polo) { for (const [a, h] of RIB) put(b.clone().addScaledVector(d, a).addScaledVector(n, h)); continue; }
        // Polo: a stand that rises, folds over, and a leaf that lies on the cloth.
        const u = Math.min(s, K.segs - 1 - s) / ((K.segs - 1) / 2), front = Math.exp(-u * u * 26), side = s < K.segs / 2 ? 1 : -1;
        const t = cr(P, x + 0.4).sub(cr(P, x - 0.4)).normalize(), U = d.clone().multiplyScalar(0.55).addScaledVector(up, 0.75).normalize();
        const leaf = d.clone().multiplyScalar(-1).addScaledVector(t, side * 0.55 * front).normalize(), len = 5 + 2.4 * front, H = 2.7 - 0.9 * front;
        const at = (h, l, k) => b.clone().addScaledVector(U, h).addScaledVector(leaf, l).addScaledVector(n, k);
        put(at(-0.3, 0, -0.05)); put(at(H * 0.5, 0, 0)); put(at(H * 0.92, 0, 0.05)); put(at(H, 0.1, 0.4)); put(at(H * 0.85, 0.3, 0.85));
        for (const f of [0.2, 0.42, 0.65, 0.85, 1]) { const v = at(H * 0.62 * (1 - f) ** 1.5, len * f, 1.05 - 0.25 * f); v.y -= (1 - front) * f * f * 0.9; put(v); }
      }
      cg.attributes.position.needsUpdate = true; cg.computeVertexNormals();
      const c = K.segs, cn = cg.attributes.normal.array, r = K.rows;
      if (!K.polo) for (let j = 0; j < r; j++) for (let a = 0; a < 3; a++) { const i = j * 3 + a, k = ((c - 1) * r + j) * 3 + a; cn[i] = cn[k] = (cn[i] + cn[k]) / 2; }
      // The collar only makes sense once the shoulders are joined.
      this.now.group.children[2].visible = sim.sewing > 0.93; this.dirty = true;
    }

    wake() { this.sleep = 0; }
    sew() { this.now.sim.lay(); this.now.sim.grab = null; this.toYaw = this.yaw = -0.42 + Math.round((this.yaw + 0.42) / 6.2832) * 6.2832; this.wake(); }
    sewn() { this.now.sim.set(this.now.rest); this.refresh(); }

    frame(t) {
      const dt = Math.min(0.05, (t - this.last) / 1000 || 0.016); this.last = t;
      const y = this.yaw; this.yaw += (this.toYaw - this.yaw) * (calm.matches ? 1 : 1 - Math.exp(-dt * 7));
      const spin = Math.abs(this.yaw - y); if (spin > 1e-5) this.dirty = true;
      const sim = this.now && this.now.sim; if (!sim) return;
      sim.wind += ((this.breeze ? 1 : 0) - sim.wind) * Math.min(1, dt * 3); if (!this.breeze && sim.wind < 0.02) sim.wind = 0;
      if (this.breeze || sim.grab || sim.wind) this.sleep = 0;
      if (this.sleep < 100) {
        this.acc = Math.min(this.acc + dt, 1 / 30); let ran = false;
        while (this.acc >= 1 / 60) { sim.step(1 / 60); this.acc -= 1 / 60; this.sleep++; ran = true; }
        if (sim.sewing < 1) this.sleep = 0;
        if (ran) this.refresh();
      }
      if (this.dirty) { this.turn.rotation.y = this.yaw; this.r.render(this.scene, this.cam); this.dirty = false; }
    }

    // A still of the shirt at one angle, on a clear background.
    still(w, h, yaw) {
      const r = this.r, cam = this.cam.clone(), p = this.pitch, pr = r.getPixelRatio(), sz = r.getSize(new T.Vector2());
      this.pitch = 0.05; this.aim(cam, w / h, 1); this.pitch = p; r.setPixelRatio(1); r.setSize(w, h, false);
      this.turn.rotation.y = yaw; r.render(this.scene, cam);
      const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(this.canvas, 0, 0);
      r.setPixelRatio(pr); r.setSize(sz.x, sz.y, false); this.dirty = true; return c;
    }

    bind() {
      const el = this.canvas, ray = new T.Raycaster(), pts = new Map(), plane = new T.Plane(); let gap = 0;
      const cast = (e) => { const b = el.getBoundingClientRect(); ray.setFromCamera(new T.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), this.cam); };
      el.addEventListener("pointerdown", (e) => {
        el.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (pts.size === 1 && this.mode === "pull") {
          this.turn.updateMatrixWorld(); cast(e); const h = ray.intersectObject(this.now.out)[0];
          if (h) {
            plane.setFromNormalAndCoplanarPoint(this.cam.getWorldDirection(new V()), h.point);
            const q = this.turn.worldToLocal(h.point.clone()), p = this.now.sim.p, near = [];
            for (let i = 0; i < p.length / 3; i++) { const x = p[i * 3] - q.x, y = p[i * 3 + 1] - q.y, z = p[i * 3 + 2] - q.z, d = Math.hypot(x, y, z); if (d < 4.5) near.push([i, 1 - d / 4.5, x, y, z]); }
            this.now.sim.grab = { x: q.x, y: q.y, z: q.z, from: q.clone(), pts: near }; this.wake();
          }
        }
      });
      el.addEventListener("pointermove", (e) => {
        const o = pts.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (pts.size === 2) { const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) this.scale(g / gap); gap = g; return; }
        const G = this.now.sim.grab;
        if (G) {
          cast(e); const v = ray.ray.intersectPlane(plane, new V());
          if (v) { this.turn.worldToLocal(v).sub(G.from).clampLength(0, 26).add(G.from); G.x = v.x; G.y = v.y; G.z = v.z; }
        } else { this.toYaw += dx * 0.009; this.pitch = Math.max(-0.35, Math.min(0.75, this.pitch + dy * 0.004)); this.aim(this.cam, this.cam.aspect); this.dirty = true; if (this.onturn) this.onturn(); }
      });
      const up = (e) => { pts.delete(e.pointerId); gap = 0; if (this.now.sim.grab) { this.now.sim.grab = null; this.wake(); } };
      el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
      el.addEventListener("wheel", (e) => { e.preventDefault(); this.scale(Math.exp(-e.deltaY * 0.0012)); }, { passive: false });
      el.addEventListener("keydown", (e) => { const s = { ArrowLeft: -0.35, ArrowRight: 0.35 }[e.key]; if (s) { e.preventDefault(); this.toYaw += s; this.onturn && this.onturn(); } });
    }
    scale(f) { this.zoom = Math.max(0.8, Math.min(3.2, this.zoom * f)); this.aim(this.cam, this.cam.aspect); this.dirty = true; }
    get showsBack() { return Math.cos(this.toYaw) < 0; }
    face(back) { const k = Math.round(this.toYaw / 6.2832) * 6.2832; this.toYaw = k + (back ? Math.PI - 0.42 : -0.42); }
  }
  window.Stage = Stage;
})();
