
  /* ================= Scenos surinkimas ================= */
  function safe(fn, what) { try { fn(); } catch (e) { console.error('3D: ' + what, e); } }
  function buildScene(p, root) {
    const ctx = { p, root, batch: new Batch(), pick: new Map(), glassPanels: [], roofDoors: [], ownMats: [] };
    const levels = p.levels.map((l) => l.idx).sort((a, b) => a - b);
    for (const li of levels) {
      safe(() => buildWalls(ctx, li), 'sienos ' + li);
      safe(() => buildFloors(ctx, li), 'grindys ' + li);
      safe(() => buildOpenings(ctx, li), 'angos ' + li);
    }
    safe(() => buildOutdoor(ctx), 'lauko zonos');
    safe(() => buildItems(ctx), 'baldai');
    safe(() => buildRoof(ctx), 'stogas');
    safe(() => buildExposed(ctx), 'atviri stogai');
    safe(() => buildGlassPanels(ctx), 'turėklai');
    safe(() => buildRoofDoors(ctx), 'stogo durys');
    safe(() => buildSite(ctx), 'sklypas');
    safe(() => buildPrep(ctx), 'paruošimas');
    ctx.batch.build(root);
    // sklypas su iškasa – rodomas, kai žiūrima į rūsį
    const bl = p.levels.filter((l) => l.idx < 0).map((l) => l.idx);
    if (bl.length) safe(() => {
      const pts = [];
      bl.forEach((li) => N.levelPolys(p, li).forEach((q) => q.forEach((v) => pts.push(v))));
      if (!pts.length) return;
      const b = G.bbox(pts);
      const s = p.site || {};
      const sx = s.x != null ? s.x : -900, sy = s.y != null ? s.y : -700, sw = s.w || 3000, sd = s.d || 2400;
      const hole = G.rectPts(Math.max(sx + 5, b.x0 - 80), Math.max(sy + 5, b.y0 - 80), Math.min(sw - 10, b.w + 160), Math.min(sd - 10, b.h + 160));
      const m = new T.Mesh(flatGeo(G.rectPts(sx, sy, sw, sd), TERRAIN_Y, [hole]), matOf('site-grass'));
      m.receiveShadow = true;
      Object.assign(m.userData, { stage: 'ground', part: 'terraincut', disposable: true });
      m.visible = false;
      root.add(m);
      ctx.terrainCut = m;
    }, 'iškasa');
    return ctx;
  }

  /** Vaikščiojimo duomenys: sienų atkarpos su durų tarpais, laiptai, kontūrai. */
  function walkData(p) {
    const W = new Map();
    for (const l of p.levels) {
      const li = l.idx;
      const g = N.levelGeom(p, li);
      const segs = [];
      for (const w of g.walls) {
        const Lw = G.dist(w.a, w.b);
        if (Lw < 1) continue;
        const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw];
        const gaps = g.openings.filter((at) => at.wall === w && at.o.kind === 'door').map((at) => [at.along - at.L / 2 + 4, at.along + at.L / 2 - 4]).sort((a, b) => a[0] - b[0]);
        let s = -0;
        const push = (s0, s1) => { if (s1 - s0 > 1) segs.push({ a: [w.a[0] + u[0] * s0, w.a[1] + u[1] * s0], b: [w.a[0] + u[0] * s1, w.a[1] + u[1] * s1], r: w.t / 2 }); };
        for (const gp of gaps) { push(s, gp[0]); s = Math.max(s, gp[1]); }
        push(s, Lw);
      }
      W.set(li, { segs, loops: g.loops, rooms: g.rooms, stairs: p.items.filter((it) => it.level === li && N.ITEMS[it.cat] && N.ITEMS[it.cat].stairs) });
    }
    return W;
  }

  /* ================= Dangus ================= */
  const SKY_TOP = new T.Color('#5d8fc9'), SKY_HOR = new T.Color('#dfe9f2'), SKY_GND = new T.Color('#a59a86');
  function skyMaterial() {
    return new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: SKY_TOP }, hor: { value: SKY_HOR }, gnd: { value: SKY_GND } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 gnd; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(hor, top, pow(min(1.0, h * 1.6), 0.7)) : mix(hor, gnd, min(1.0, -h * 6.0)); gl_FragColor = vec4(c, 1.0); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    });
  }

  /* ================= N.View3D ================= */
  N.View3D = class {
    constructor(container, opts = {}) {
      this.el = container;
      this.opts = opts;
      this.p = null;
      this.focus = 0;
      this.cutaway = false;
      this.mode = 'orbit';
      this.stage = null;
      this.sel = null;
      this.userHeight = 175;
      this.dirty = true;
      this.ctx = null;

      const r = (this.renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: false }));
      r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      r.shadowMap.enabled = true;
      r.shadowMap.type = T.PCFSoftShadowMap;
      r.toneMapping = T.ACESFilmicToneMapping;
      r.toneMappingExposure = 1.0;
      r.outputColorSpace = T.SRGBColorSpace;
      r.domElement.style.display = 'block';
      r.domElement.style.width = '100%';
      r.domElement.style.height = '100%';
      r.domElement.style.outline = 'none';
      r.domElement.tabIndex = 0;
      container.appendChild(r.domElement);

      const sc = (this.scene = new T.Scene());
      sc.fog = new T.Fog(SKY_HOR.clone(), 120, 600);
      sc.background = SKY_HOR.clone();
      this.sky = new T.Mesh(new T.SphereGeometry(900, 32, 16), skyMaterial());
      this.sky.renderOrder = -1;
      this.sky.frustumCulled = false;
      sc.add(this.sky);
      // aplinkos šviesa (IBL) iš dangaus
      try {
        const es = new T.Scene();
        const em = skyMaterial(); em.uniforms.top.value = new T.Color('#b9c8d8'); em.uniforms.hor.value = new T.Color('#e8e6e0'); em.uniforms.gnd.value = new T.Color('#8f8676');
        es.add(new T.Mesh(new T.SphereGeometry(50, 32, 16), em));
        const pm = new T.PMREMGenerator(r);
        this.envRT = pm.fromScene(es, 0.04);
        sc.environment = this.envRT.texture;
        pm.dispose();
      } catch (e) { console.warn('PMREM', e); }

      this.hemi = new T.HemisphereLight('#e4efff', '#8d806a', 0.35);
      sc.add(this.hemi);
      const sun = (this.sun = new T.DirectionalLight('#fff3e2', 2.6));
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.bias = -0.0004;
      sun.shadow.normalBias = 0.03;
      sc.add(sun, sun.target);
      this.sunDir = new T.Vector3(-0.55, 0.78, 0.45).normalize();
      this.headLamp = new T.PointLight('#fff1dc', 0, 9, 1.6);
      sc.add(this.headLamp);

      this.root = new T.Group();
      sc.add(this.root);
      this.selGroup = new T.Group();
      sc.add(this.selGroup);

      this.cam = new T.PerspectiveCamera(42, 1, 0.1, 2500);
      this.orbit = { target: new T.Vector3(0, 1.5, 0), theta: 0.6, phi: 1.05, radius: 30, vt: 0, vp: 0 };
      this.walk = { x: 0, y: 0, level: 0, yaw: -Math.PI / 2, pitch: 0, fy: 0, keys: new Set(), lastEmit: 0 };

      this._bind();
      this.ro = new ResizeObserver(() => this.resize());
      this.ro.observe(container);
      this.resize();
      this._t = performance.now();
      const loop = () => { this._raf = requestAnimationFrame(loop); this._tick(); };
      this._raf = requestAnimationFrame(loop);
    }

    /* ---------- Projektas ---------- */
    setProject(p) {
      this.p = p;
      clearTimeout(this._deb);
      if (!this.ctx) { this.rebuild(); this.fitView(); return; }
      this._deb = setTimeout(() => this.rebuild(), 120);
    }
    _clearRoot() {
      const ownMats = this.ctx ? this.ctx.ownMats : [];
      this.root.traverse((o) => {
        if (o.userData.disposable && o.geometry) o.geometry.dispose();
        if ((o.isLine || o.isLineSegments) && o.material && !o.material.userData.cached) o.material.dispose();
      });
      ownMats.forEach((m) => m.dispose());
      this.root.clear();
    }
    rebuild() {
      clearTimeout(this._deb);
      if (!this.p) return;
      const t0 = performance.now();
      this._clearRoot();
      try { this.ctx = buildScene(this.p, this.root); } catch (e) { console.error('3D rebuild', e); this.ctx = { pick: new Map(), ownMats: [] }; }
      try { this.wd = walkData(this.p); } catch (e) { console.error(e); this.wd = new Map(); }
      if (ITEM_CACHE.size > 400) ITEM_CACHE.clear();
      this._fitSun();
      this._updateVisibility();
      this._updateSel();
      this.buildMs = performance.now() - t0;
      this.dirty = true;
    }
    _bbox() {
      const p = this.p;
      if (!p) return { x0: -500, y0: -500, x1: 500, y1: 500, w: 1000, h: 1000 };
      const pts = [];
      p.rooms.filter((r) => !N.isOutdoor(r)).forEach((r) => r.pts.forEach((v) => pts.push(v)));
      if (!pts.length) p.rooms.forEach((r) => r.pts.forEach((v) => pts.push(v)));
      if (!pts.length) return N.houseBBox(p);
      return G.bbox(pts);
    }
    _fitSun() {
      const b = this._bbox();
      const s = this.p && this.p.site;
      const x0 = Math.min(b.x0, s ? s.x : b.x0), y0 = Math.min(b.y0, s ? s.y : b.y0);
      const x1 = Math.max(b.x1, s ? s.x + s.w : b.x1), y1 = Math.max(b.y1, s ? s.y + s.d : b.y1);
      const c = new T.Vector3(M((x0 + x1) / 2), 2, M((y0 + y1) / 2));
      const R = Math.max(10, M(Math.hypot(x1 - x0, y1 - y0)) / 2 + 4);
      const sun = this.sun;
      sun.position.copy(c).addScaledVector(this.sunDir, R * 2);
      sun.target.position.copy(c);
      const sc = sun.shadow.camera;
      // aplink namą tankesni šešėliai
      const hb = M(Math.max(b.w, b.h)) / 2 + 8;
      const RR = Math.min(R, Math.max(hb * 1.6, 16));
      sc.left = -RR; sc.right = RR; sc.top = RR; sc.bottom = -RR;
      sc.near = 0.5; sc.far = R * 4;
      sc.updateProjectionMatrix();
      const hc = new T.Vector3(M((b.x0 + b.x1) / 2), 2, M((b.y0 + b.y1) / 2));
      sun.position.copy(hc).addScaledVector(this.sunDir, R * 2);
      sun.target.position.copy(hc);
      sun.shadow.needsUpdate = true;
    }

    /* ---------- Matomumas ---------- */
    setFocusLevel(idx) { this.focus = idx; this._updateVisibility(); }
    setCutaway(b) {
      this.cutaway = !!b;
      // iš per žemo kampo sienos uždengia vidų – šiek tiek pakeliame kamerą
      if (this.cutaway && this.mode === 'orbit' && this.orbit.phi > 0.9) { this.orbit.phi = 0.85; this._applyOrbit(); }
      this._updateVisibility();
    }
    setStage(st) { this.stage = st || null; this._updateVisibility(); }
    _stageVis(ud) {
      const st = this.stage;
      const key = ud.stage;
      if (!key || key === 'ground') return 1;
      if (!st) return key === 'prep' ? 0 : 1;
      const done = st.done || new Set();
      const cur = st.cur;
      if (key === 'prep') {
        if (done.has('found')) return 0;
        return done.has('prep') || (cur && (cur.key === 'prep' || cur.key === 'found')) ? 1 : 0;
      }
      if (done.has(key)) return 1;
      if (cur && cur.key === key) return Math.max(0.001, N.clamp(cur.progress || 0, 0, 1)) + 1; // >1 – auga
      return 0;
    }
    _updateVisibility() {
      const cut = this.cutaway && this.mode !== 'walk';
      const f = this.focus;
      for (const o of this.root.children) {
        const ud = o.userData;
        let v = this._stageVis(ud);
        let vis = v > 0;
        if (vis && cut && ud.stage !== 'ground') {
          if (ud.level != null && ud.level > f) vis = false;
          if (ud.part === 'roof') vis = false;
          if (ud.part === 'exproof' && ud.level >= f) vis = false;
          if (ud.part === 'ceil' && ud.level === f) vis = false;
          if (ud.ceilingItem && ud.level === f) vis = false;
          // žemesnių aukštų lauko zonos ir tvora lieka
        }
        // augimas
        o.scale.y = 1;
        if (vis && v > 1) {
          const prog = v - 1;
          if (ud.part === 'wall' || ud.part === 'plinth') o.scale.y = Math.max(0.02, prog);
          else if (ud.pick && (ud.pick.kind === 'item' || ud.pick.kind === 'opening')) vis = (hashStr(ud.pick.id) % 1000) / 1000 < prog;
          else if (ud.part === 'slab' || ud.part === 'floor' || ud.part === 'finish' || ud.part === 'facade') vis = prog > 0.15;
        }
        o.visible = vis;
      }
      // reljefas permatomas, kai žiūrima į rūsį
      const ctx = this.ctx;
      if (ctx && ctx.terrainCut) {
        const under = cut && f < 0;
        ctx.terrainCut.visible = under;
        if (ctx.terrainPlot) ctx.terrainPlot.visible = !under;
      }
      this.dirty = true;
    }

    /* ---------- Pasirinkimas ---------- */
    select(sel) { this.sel = sel || null; this._updateSel(); }
    _updateSel() {
      const g = this.selGroup;
      g.children.forEach((c) => { if (c.geometry && c.userData.own) c.geometry.dispose(); if (c.material && c.userData.ownMat) c.material.dispose(); });
      g.clear();
      this.dirty = true;
      const s = this.sel;
      if (!s || !this.ctx || !this.p) return;
      const col = new T.Color('#2d7ff9');
      if (s.kind === 'room') {
        const r = this.p.rooms.find((x) => x.id === s.id);
        if (!r) return;
        const y = N.isOutdoor(r) && r.level === 0 ? TERRAIN_Y + 0.2 : M(N.levelZ(this.p, r.level)) + 0.03;
        const m = new T.Mesh(flatGeo(r.pts, y), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.22, depthWrite: false }));
        m.userData.own = m.userData.ownMat = true;
        g.add(m);
        const pts = r.pts.map((q) => new T.Vector3(M(q[0]), y + 0.005, M(q[1])));
        pts.push(pts[0].clone());
        const ln = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: col }));
        ln.userData.own = ln.userData.ownMat = true;
        g.add(ln);
        return;
      }
      if (s.kind === 'wall') {
        for (const l of this.p.levels) {
          const w = N.levelGeom(this.p, l.idx).walls.find((x) => x.id === s.id);
          if (!w) continue;
          const Lw = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw];
          const z0 = M(N.levelZ(this.p, l.idx)), h = M(l.height);
          const geo = new T.BoxGeometry(M(Lw), h + 0.04, M(w.t) + 0.04);
          const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.25, depthWrite: false }));
          m.position.set(M((w.a[0] + w.b[0]) / 2), z0 + h / 2, M((w.a[1] + w.b[1]) / 2));
          m.rotation.y = Math.atan2(-u[1], u[0]);
          m.userData.own = m.userData.ownMat = true;
          g.add(m);
          return;
        }
        return;
      }
      const obj = this.ctx.pick.get(s.id);
      if (!obj) return;
      obj.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(obj);
      if (box.isEmpty()) return;
      box.expandByScalar(0.03);
      const h = new T.Box3Helper(box, col);
      h.userData.own = h.userData.ownMat = true;
      g.add(h);
    }

    /* ---------- Režimai ---------- */
    setMode(m) {
      m = m === 'walk' ? 'walk' : 'orbit';
      if (m === this.mode) return;
      this.mode = m;
      this.walk.keys.clear();
      if (m === 'walk') {
        this.cam.fov = 70; this.cam.near = 0.05;
        this.headLamp.intensity = 0.0;
        this.hemi.intensity = 0.3;
        this.renderer.toneMappingExposure = 0.85;
        this.renderer.domElement.focus();
      } else {
        this.cam.fov = 42; this.cam.near = 0.1;
        this.headLamp.intensity = 0;
        this.hemi.intensity = 0.35;
        this.renderer.toneMappingExposure = 1.0;
        this._applyOrbit();
      }
      this.cam.updateProjectionMatrix();
      this._updateVisibility();
      this.dirty = true;
    }
    setUserHeight(cm) { if (cm > 50) this.userHeight = cm; this.dirty = true; }
    walkStart(x, y, level) {
      const p = this.p;
      if (!p) return;
      if (level == null) level = this.focus;
      if (!N.getLevel(p, level)) level = 0;
      let yaw = -Math.PI / 2;
      if (x == null || y == null) {
        const rooms = p.rooms.filter((r) => r.level === level && !N.isOutdoor(r) && r.pts.length >= 3);
        let best = null;
        for (const r of rooms) { const a = Math.abs(G.area(r.pts)); if (!best || a > best.a) best = { r, a }; }
        if (best) {
          let c = G.centroid(best.r.pts);
          if (!G.inPoly(c, best.r.pts)) { const b = G.bbox(best.r.pts); c = [b.x0 + 60, b.y0 + 60]; }
          // pasitraukiame nuo baldų centro į tuščią vietą
          const bb = G.bbox(best.r.pts);
          x = c[0]; y = c[1];
          yaw = bb.w > bb.h ? 0 : -Math.PI / 2;
          // atsitraukiame link kambario krašto, kad matytųsi daugiau
          const back = yaw === 0 ? [-1, 0] : [0, 1];
          const span = (yaw === 0 ? bb.w : bb.h) * 0.3;
          const cand = [x + back[0] * span, y + back[1] * span];
          if (G.inPoly(cand, best.r.pts)) { x = cand[0]; y = cand[1]; }
        } else {
          const d = p.openings.find((o) => o.kind === 'door' && o.level === level) || p.openings.find((o) => o.kind === 'door');
          const b = this._bbox();
          if (d) { x = d.x; y = d.y + 150; yaw = -Math.PI / 2; }
          else { x = (b.x0 + b.x1) / 2; y = b.y1 + 300; }
        }
      }
      const w = this.walk;
      w.x = x; w.y = y; w.level = level; w.yaw = yaw; w.pitch = -0.05;
      w.fy = this._floorAt(x, y, level).y;
      w.lastEmit = 0;
      if (this.mode !== 'walk') this.setMode('walk');
      this._emitWalk(true);
      this.dirty = true;
    }
    _emitWalk(force) {
      const now = performance.now(), w = this.walk;
      if (!force && now - w.lastEmit < 100) return;
      w.lastEmit = now;
      if (this.opts.onWalk) { try { this.opts.onWalk(w.x, w.y, w.level, w.yaw); } catch (e) { console.error(e); } }
    }
    /** Grindų aukštis (m) ir galimas aukšto pasikeitimas taške. */
    _floorAt(x, y, level) {
      const p = this.p;
      const z = M(N.levelZ(p, level));
      const wd = this.wd && this.wd.get(level);
      // laiptai aukštyn iš šio aukšto
      if (wd) for (const it of wd.stairs) {
        const t = stairProgress(it, [x, y]);
        if (t == null) continue;
        const up = N.getLevel(p, level + 1);
        const rise = up ? M(N.levelZ(p, level + 1)) - z : M(N.getLevel(p, level).height + N.getLevel(p, level).slab);
        if (t > 0.85 && up) return { y: z + t * rise, level: level + 1 };
        return { y: z + t * rise, level };
      }
      // laiptai žemyn (esame viršutiniame aukšte virš angos)
      const wl = this.wd && this.wd.get(level - 1);
      if (wl) for (const it of wl.stairs) {
        const t = stairProgress(it, [x, y]);
        if (t == null) continue;
        const z1 = M(N.levelZ(p, level - 1));
        const rise = z - z1;
        if (t < 0.75) return { y: z1 + t * rise, level: level - 1 };
        return { y: z1 + t * rise, level };
      }
      if (level === 0 && wd) {
        const inside = wd.loops.some((lp) => G.inPoly([x, y], lp)) || wd.rooms.some((r) => G.inPoly([x, y], r.pts));
        if (!inside) {
          const z = p.rooms.find((r) => r.level === 0 && N.isOutdoor(r) && G.inPoly([x, y], r.pts));
          if (z && (z.type === 'terrace')) return { y: TERRAIN_Y + 0.16, level };
          return { y: TERRAIN_Y, level };
        }
      }
      return { y: z, level };
    }
    _collide(x, y, level) {
      const wd = this.wd && this.wd.get(level);
      if (!wd) return [x, y];
      const R = 25;
      for (let k = 0; k < 3; k++) {
        for (const s of wd.segs) {
          const pr = G.proj(s.a, s.b, [x, y]);
          const lim = s.r + R;
          if (pr.d < lim) {
            const q = pr.q;
            let dx = x - q[0], dy = y - q[1];
            let L = Math.hypot(dx, dy);
            if (L < 1e-6) { dx = -(s.b[1] - s.a[1]); dy = s.b[0] - s.a[0]; L = Math.hypot(dx, dy) || 1; }
            x = q[0] + (dx / L) * lim; y = q[1] + (dy / L) * lim;
          }
        }
      }
      return [x, y];
    }
    _walkStep(dt) {
      const w = this.walk, k = w.keys;
      let f = 0, s = 0;
      if (k.has('KeyW') || k.has('ArrowUp')) f += 1;
      if (k.has('KeyS') || k.has('ArrowDown')) f -= 1;
      if (k.has('KeyD')) s += 1;
      if (k.has('KeyA')) s -= 1;
      if (k.has('ArrowLeft')) w.yaw -= 1.8 * dt;
      if (k.has('ArrowRight')) w.yaw += 1.8 * dt;
      let moved = k.has('ArrowLeft') || k.has('ArrowRight');
      if (f || s) {
        const sp = (k.has('ShiftLeft') || k.has('ShiftRight') ? 350 : 140) * dt;
        const L = Math.hypot(f, s);
        const fx = Math.cos(w.yaw), fy = Math.sin(w.yaw);
        const rx = -fy, ry = fx; // dešinė (plano y žemyn)
        let nx = w.x + ((fx * f + rx * s) / L) * sp, ny = w.y + ((fy * f + ry * s) / L) * sp;
        [nx, ny] = this._collide(nx, ny, w.level);
        const fl = this._floorAt(nx, ny, w.level);
        // per aukštas laiptelis – neleidžiame
        if (fl.y - w.fy < 0.6) { w.x = nx; w.y = ny; w.level = fl.level; w.tfy = fl.y; }
        moved = true;
      }
      const tf = w.tfy != null ? w.tfy : this._floorAt(w.x, w.y, w.level).y;
      if (Math.abs(tf - w.fy) > 0.001) { w.fy += (tf - w.fy) * Math.min(1, dt * 12); moved = true; }
      else w.fy = tf;
      if (moved) this._emitWalk(false);
      return moved;
    }
    _applyWalkCam() {
      const w = this.walk;
      const eye = w.fy + (this.userHeight * 0.93) / 100;
      const c = this.cam;
      c.position.set(M(w.x), eye, M(w.y));
      const cp = Math.cos(w.pitch);
      c.lookAt(c.position.x + Math.cos(w.yaw) * cp, eye + Math.sin(w.pitch), c.position.z + Math.sin(w.yaw) * cp);
      this.headLamp.position.copy(c.position);
    }

    /* ---------- Orbitinė kamera ---------- */
    _applyOrbit() {
      const o = this.orbit;
      o.phi = N.clamp(o.phi, 0.08, 1.52);
      o.radius = N.clamp(o.radius, 2, 400);
      const sp = Math.sin(o.phi);
      this.cam.position.set(o.target.x + o.radius * sp * Math.sin(o.theta), o.target.y + o.radius * Math.cos(o.phi), o.target.z + o.radius * sp * Math.cos(o.theta));
      this.cam.lookAt(o.target);
    }
    fitView() {
      if (this.mode === 'walk') return;
      const b = this._bbox();
      const p = this.p;
      const top = p ? Math.max(0, ...p.levels.map((l) => l.idx)) : 0;
      const H = p ? M(N.levelZ(p, top) + (N.getLevel(p, top) || { height: 280 }).height) + 2.5 : 6;
      const cx = M((b.x0 + b.x1) / 2), cz = M((b.y0 + b.y1) / 2);
      const R = Math.max(4, Math.hypot(M(b.w), M(b.h), H) / 2);
      const o = this.orbit;
      o.target.set(cx, Math.min(H * 0.35, 3), cz);
      o.theta = 0.62; o.phi = 1.08;
      const fov = (this.cam.fov * Math.PI) / 180;
      const asp = Math.max(0.5, this.cam.aspect);
      o.radius = (R / Math.sin(fov / 2)) * (asp < 1 ? 1 / asp : 1) * 0.95;
      this._applyOrbit();
      this.dirty = true;
    }

    /* ---------- Įvykiai ---------- */
    _bind() {
      const el = this.renderer.domElement;
      const st = { down: false, btn: 0, x: 0, y: 0, moved: 0 };
      this._h = {
        down: (e) => {
          el.focus();
          st.down = true; st.btn = e.button; st.x = e.clientX; st.y = e.clientY; st.moved = 0;
          st.pan = e.button === 2 || e.button === 1 || (e.button === 0 && (e.shiftKey || e.ctrlKey));
          try { el.setPointerCapture(e.pointerId); } catch (_) {}
        },
        move: (e) => {
          if (!st.down) return;
          const dx = e.clientX - st.x, dy = e.clientY - st.y;
          st.x = e.clientX; st.y = e.clientY;
          st.moved += Math.abs(dx) + Math.abs(dy);
          if (this.mode === 'walk') {
            const w = this.walk;
            w.yaw += dx * 0.0045; w.pitch = N.clamp(w.pitch - dy * 0.0035, -1.2, 1.2);
            this._emitWalk(false);
          } else if (st.pan) {
            const o = this.orbit;
            const s = (o.radius * 0.0016);
            const right = new T.Vector3().setFromMatrixColumn(this.cam.matrix, 0);
            const fwd = new T.Vector3(Math.sin(o.theta), 0, Math.cos(o.theta));
            o.target.addScaledVector(right, -dx * s).addScaledVector(fwd, -dy * s);
            this._applyOrbit();
          } else {
            const o = this.orbit;
            o.theta -= dx * 0.006; o.phi -= dy * 0.005;
            this._applyOrbit();
          }
          this.dirty = true;
        },
        up: (e) => {
          if (!st.down) return;
          st.down = false;
          try { el.releasePointerCapture(e.pointerId); } catch (_) {}
          if (st.moved < 5 && e.button === 0) this._pick(e);
        },
        wheel: (e) => {
          if (this.mode === 'walk') return;
          e.preventDefault();
          const o = this.orbit;
          const f = Math.exp((e.deltaY > 0 ? 1 : -1) * Math.min(0.25, Math.abs(e.deltaY) * 0.0015 + 0.05));
          // priartinimas link žymeklio
          const hit = f < 1 ? this._ray(e, true) : null;
          if (hit) o.target.lerp(hit.point, 1 - f);
          o.radius *= f;
          this._applyOrbit();
          this.dirty = true;
        },
        dbl: (e) => {
          if (this.mode === 'walk') return;
          const hit = this._ray(e, true);
          if (hit) { this.orbit.target.copy(hit.point); this._applyOrbit(); this.dirty = true; }
        },
        ctx: (e) => e.preventDefault(),
        kd: (e) => {
          if (this.mode !== 'walk') return;
          const tg = e.target && e.target.tagName;
          if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT') return;
          if (e.code === 'Escape') {
            this.setMode('orbit');
            if (this.opts.onExitWalk) this.opts.onExitWalk();
            return;
          }
          if (/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code)) { this.walk.keys.add(e.code); e.preventDefault(); }
        },
        ku: (e) => this.walk.keys.delete(e.code),
        blur: () => this.walk.keys.clear(),
      };
      el.addEventListener('pointerdown', this._h.down);
      el.addEventListener('pointermove', this._h.move);
      el.addEventListener('pointerup', this._h.up);
      el.addEventListener('pointercancel', this._h.up);
      el.addEventListener('wheel', this._h.wheel, { passive: false });
      el.addEventListener('dblclick', this._h.dbl);
      el.addEventListener('contextmenu', this._h.ctx);
      window.addEventListener('keydown', this._h.kd);
      window.addEventListener('keyup', this._h.ku);
      window.addEventListener('blur', this._h.blur);
    }
    _ray(e, any) {
      const el = this.renderer.domElement;
      const r = el.getBoundingClientRect();
      const v = new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      const rc = (this._rc = this._rc || new T.Raycaster());
      rc.setFromCamera(v, this.cam);
      const objs = this.root.children.filter((o) => o.visible);
      const hits = rc.intersectObjects(objs, true);
      for (const h of hits) {
        let o = h.object, vis = true;
        while (o && o !== this.root) { if (!o.visible) { vis = false; break; } o = o.parent; }
        if (!vis) continue;
        if (h.object.material && h.object.material.transparent && h.object.material.opacity < 0.5 && !any) continue;
        return h;
      }
      return null;
    }
    _pick(e) {
      const hits = (() => {
        const el = this.renderer.domElement;
        const r = el.getBoundingClientRect();
        const v = new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        const rc = (this._rc = this._rc || new T.Raycaster());
        rc.setFromCamera(v, this.cam);
        return rc.intersectObjects(this.root.children.filter((o) => o.visible), true);
      })();
      let sel = null;
      for (const h of hits) {
        let o = h.object, pk = null, vis = true;
        while (o && o !== this.root) { if (!o.visible) vis = false; if (!pk && o.userData.pick) pk = o.userData.pick; o = o.parent; }
        if (!vis) continue;
        const mat = h.object.material;
        if (mat && mat.transparent && mat.opacity < 0.35 && !pk) continue;
        if (!pk) { if (h.object.userData.stage === 'ground') { sel = null; break; } continue; }
        if (pk.kind === 'wallbatch') sel = this._wallAt(h, pk.level);
        else sel = { kind: pk.kind, id: pk.id };
        if (sel) break;
      }
      if (this.opts.onPick) this.opts.onPick(sel);
    }
    _wallAt(h, li) {
      const p = this.p;
      const pt = [h.point.x * 100, h.point.z * 100];
      const g = N.levelGeom(p, li);
      let best = null;
      for (const w of g.walls) { const pr = G.proj(w.a, w.b, pt); if (!best || pr.d < best.d) best = { d: pr.d, w }; }
      if (!best) return null;
      if (!best.w.derived) return { kind: 'wall', id: best.w.id };
      // atvaizduojamos sienos (iš patalpų) – grąžiname patalpą, į kurią žiūri kamera
      const cam = [this.cam.position.x * 100, this.cam.position.z * 100];
      const dx = cam[0] - pt[0], dy = cam[1] - pt[1], L = Math.hypot(dx, dy) || 1;
      const q = [pt[0] + (dx / L) * (best.w.t / 2 + 20), pt[1] + (dy / L) * (best.w.t / 2 + 20)];
      const r = p.rooms.find((r) => r.level === li && G.inPoly(q, r.pts));
      return r ? { kind: 'room', id: r.id } : null;
    }

    /* ---------- Atvaizdavimas ---------- */
    _tick() {
      const now = performance.now();
      const dt = Math.min(0.1, (now - this._t) / 1000);
      this._t = now;
      if (this.mode === 'walk') {
        if (this._walkStep(dt)) this.dirty = true;
        if (this.dirty) this._applyWalkCam();
      }
      if (!this.dirty) return;
      this.dirty = false;
      this.sky.position.copy(this.cam.position);
      this.renderer.render(this.scene, this.cam);
    }
    resize() {
      const w = Math.max(1, this.el.clientWidth), h = Math.max(1, this.el.clientHeight);
      this.renderer.setSize(w, h, false);
      this.cam.aspect = w / h;
      this.cam.updateProjectionMatrix();
      this.dirty = true;
      this._tick();
    }
    snapshot(w, h) {
      const r = this.renderer;
      const old = new T.Vector2();
      r.getSize(old);
      const pr = r.getPixelRatio();
      const asp = this.cam.aspect;
      if (w && h) { r.setPixelRatio(1); r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
      if (this.mode === 'walk') this._applyWalkCam();
      this.sky.position.copy(this.cam.position);
      r.render(this.scene, this.cam);
      const url = r.domElement.toDataURL('image/png');
      if (w && h) { r.setPixelRatio(pr); r.setSize(old.x, old.y, false); this.cam.aspect = asp; this.cam.updateProjectionMatrix(); }
      this.dirty = true;
      return url;
    }
    dispose() {
      cancelAnimationFrame(this._raf);
      clearTimeout(this._deb);
      this.ro.disconnect();
      const el = this.renderer.domElement;
      el.removeEventListener('pointerdown', this._h.down);
      el.removeEventListener('pointermove', this._h.move);
      el.removeEventListener('pointerup', this._h.up);
      el.removeEventListener('pointercancel', this._h.up);
      el.removeEventListener('wheel', this._h.wheel);
      el.removeEventListener('dblclick', this._h.dbl);
      el.removeEventListener('contextmenu', this._h.ctx);
      window.removeEventListener('keydown', this._h.kd);
      window.removeEventListener('keyup', this._h.ku);
      window.removeEventListener('blur', this._h.blur);
      this.sel = null; this._updateSel();
      this._clearRoot();
      if (this.envRT) this.envRT.dispose();
      this.sky.geometry.dispose(); this.sky.material.dispose();
      this.renderer.dispose();
      if (el.parentNode) el.parentNode.removeChild(el);
    }
  };
  N.View3D.version = '1.0';
})();
