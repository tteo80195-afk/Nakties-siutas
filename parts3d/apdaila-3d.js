
  /* ================= APDAILA (A): grindjuostės, karnizai, vidaus / išorės palangės, lubų šablonai, slaptų durų dekoras =================
     Kviečiama iš buildScene (e-view.js: safe(() => buildApdaila(ctx, li), 'apdaila ' + li)) po buildFloors / buildOpenings.
     Duomenys: r.skirting / r.cornice (N.Apdaila.trims), o.sillMat (N.APDAILA.sills), lubų medžiagos m.tpl + r.ceilP (N.Apdaila.ceilTpl),
     durų tipo `secret` (N.DOOR_TYPES). Visa geometrija – paprastos dėžės (sujungiamos pagal medžiagą), be išorinių išteklių. cm → m per M(). */
  const ap3Hash = (s) => { let h = 2166136261; for (let i = 0; i < String(s).length; i++) { h ^= String(s).charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
  const ap3Rand = (seed) => { let a = Math.floor(seed * 4294967296) || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  /** Spalva iš pavadinimo žodžių (prielaida – tikslinama): balta pagal nutylėjimą. */
  function ap3Col(name, def) {
    const s = String(name || '').toLowerCase();
    if (/baltic brown/.test(s)) return '#6e4a38';
    if (/nero|assoluto/.test(s)) return '#1e1f20';
    if (/carrara|calacatta|marmur/.test(s)) return '#e9e7e2';
    if (/travertin|kalkakmen/.test(s)) return '#d9cbb0';
    if (/g603|granit|star galaxy/.test(s)) return '#8d8f91';
    if (/8017|ruda skarda|ruda 1/.test(s)) return '#45322e';
    if (/7016/.test(s)) return '#383e42';
    if (/cinkuot/.test(s)) return '#b7babc';
    if (/juod|antracit|grafit/.test(s)) return '#2b2b2c';
    if (/pilk|sidabr|inox|nerūd|nerud|aliuminio/.test(s)) return '#a4a6a8';
    if (/riešut|riesut|tamsus|wenge|venge/.test(s)) return '#5b3d28';
    if (/ąžuol|azuol|medžio|medzio|ruda|riešut|uosio|medin|masyv|bukas|pušies|pusies/.test(s)) return '#b08a5c';
    if (/bež|bez|kremin|smėl|smel/.test(s)) return '#e3d8c3';
    return def || '#f3f3ef';
  }
  const ap3Mat = (hex, o) => plain(hex, Object.assign({ roughness: 0.55 }, o || {}));
  const ap3Led = () => cached('ap3led', () => new T.MeshBasicMaterial({ color: '#fff1cf' }));
  const ap3Dark = () => plain('#1c1d1f', { roughness: 0.9 });
  function ap3Box(g, mat, x0, y0, z0, x1, y1, z1) {
    const m = new T.Mesh(new T.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)), mat);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    g.add(m);
    return m;
  }
  /** Gabalas išilgai kraštinės a→b (plano cm): s0..s1 (cm nuo a), nuo sienos į vidų d0..d1 (cm), aukštis y0..y1 (m). */
  function ap3Seg(g, mat, a, u, nIn, s0, s1, d0, d1, y0, y1) {
    const len = M(s1 - s0), th = M(d1 - d0);
    if (len <= 0.002 || th <= 0.0005) return;
    const hy = y1 - y0, geo = new T.BoxGeometry(len, hy, th), uv = geo.attributes.uv, jit = (ap3Hash(Math.round(a[0] * 7 + s0) + '|' + Math.round(a[1] * 5 + y0 * 100)) % 997) / 100;
    // UV metrais (kad medienos / dažų tekstūra neišsitemptų): ±x sienelės – gylis × aukštis, ±y – ilgis × gylis, ±z – ilgis × aukštis
    for (let f = 0; f < 6; f++) { const su = f < 2 ? th : len, sv = f < 2 ? hy : f < 4 ? th : hy; for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * su + jit, uv.getY(i) * sv); } }
    const m = new T.Mesh(geo, mat);
    const mid = (s0 + s1) / 2, dm = (d0 + d1) / 2;
    m.position.set(M(a[0] + u[0] * mid + nIn[0] * dm), (y0 + y1) / 2, M(a[1] + u[1] * mid + nIn[1] * dm));
    m.rotation.y = Math.atan2(-u[1], u[0]);
    g.add(m);
  }
  function ap3Flush(ctx, g, li, part) {
    if (!g.children.length) return;
    try {
      const parts = mergeByMaterial(g);
      g.traverse((m) => { if (m.isMesh) m.geometry.dispose(); });
      g.clear();
      for (const pt of parts) g.add(new T.Mesh(pt.geo, pt.mat));
    } catch (e) { console.error('Apdailos sujungimas', e); }
    g.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = true; m.userData.disposable = true; } });
    Object.assign(g.userData, { stage: 'interior', level: li, part, disposable: true });
    ctx.root.add(g);
  }
  const ap3Area = (pts) => { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };

  /** Pusė sienos storio prie kambario kraštinės i (kambario daugiakampis eina sienos ašimi – apdaila turi būti sienos paviršiuje). */
  function ap3Half(ctx, li, r, i) {
    const g = ctx.ap3Geom && ctx.ap3Geom[li] ? ctx.ap3Geom[li] : ((ctx.ap3Geom = ctx.ap3Geom || {})[li] = N.levelGeom(ctx.p, li));
    const a = r.pts[i], b = r.pts[(i + 1) % r.pts.length], d = (pt, w) => { const dx = w.b[0] - w.a[0], dy = w.b[1] - w.a[1], L = Math.hypot(dx, dy) || 1; return Math.abs((pt[0] - w.a[0]) * dy - (pt[1] - w.a[1]) * dx) / L; };
    let t = 0;
    for (const w of g.walls) if (w.t && d(a, w) < 3 && d(b, w) < 3) t = Math.max(t, w.t);
    return (t || 12) / 2;
  }

  /* ---------- grindjuostės ir karnizai ---------- */
  /** Grindjuostės / karnizo medžiaga: mediena (nedažyta) – smulkių rievių PBR (woodfine + normalės); dažyta MDF / PVC – lygi pusiau blizgi. */
  function ap3TrimMat(pr) {
    const txt = (pr.n || '') + ' ' + (pr.mat || '') + ' ' + (pr.col || ''), hex = ap3Col(txt, '#f3f3ef');
    const wood = /pušis|pusis|ąžuol|azuol|uosis|uosi|medien|riešut|bukas|beržas|maumedis|wood|oak|pine/i.test(txt) && !/balt|(?<!ne)dažyt|white|MDF|PVC|MPP|CPL/i.test(txt);
    if (wood && typeof matOf === 'function') { try { return matOf({ id: 'ap3tw|' + hex, tex: 'woodfine', color: hex }); } catch (e) { /* paprasta medžiaga */ } }
    return ap3Mat(hex, { roughness: 0.42 });
  }
  function ap3Trims(ctx, li, rooms, z0, H) {
    const p = ctx.p, TR = N.Apdaila && N.Apdaila.trims;
    if (!TR) return;
    const g = new T.Group();
    for (const r of rooms) for (const kind of ['skirting', 'cornice']) {
      const c = TR.of(r, kind);
      if (!c) continue;
      const pr = c.pr, big = Math.max(pr.w || 60, pr.h || 20) / 10, small = Math.min(pr.w || 60, pr.h || 20) / 10;
      const hh = c.h && c.h !== pr.h ? c.h / 10 : big, th = kind === 'skirting' ? Math.max(1, small) : Math.max(2, Math.min(hh, 12));
      const col = ap3TrimMat(pr);
      const sgn = ap3Area(r.pts) >= 0 ? 1 : -1;
      const gaps = kind === 'skirting' ? TR.doorGaps(p, r) : [];
      const fo = N.Arch && N.Arch.floorOff ? Math.min(0, N.Arch.floorOff(p, r) || 0) : 0; // nuleistos grindys (garažas) – grindjuostė ant tikrų grindų (kritika S26)
      const yb = kind === 'skirting' ? M(z0 + fo) + 0.012 : M(z0 + H) - M(hh) - 0.004, hm = M(hh);
      // profilis laiptais (nuo pagrindo): grindjuostė – storas pagrindas, siaurėjantis viršus; karnizas – siaurėja žemyn nuo lubų
      const steps = kind === 'skirting' ? [[0, 0.07, 0.55], [0.07, 0.72, 1], [0.72, 0.9, 0.78], [0.9, 1, 0.5]] : [[0, 0.34, 0.34], [0.34, 0.67, 0.67], [0.67, 1, 1]];
      for (let i = 0; i < r.pts.length; i++) {
        const a = r.pts[i], b = r.pts[(i + 1) % r.pts.length], L = G.dist(a, b);
        if (L < 5) continue;
        const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nIn = [-u[1] * sgn, u[0] * sgn];
        const hw = ap3Half(ctx, li, r, i), cuts = gaps.filter((q) => q.edge === i).map((q) => { const s = (q.o.x - a[0]) * u[0] + (q.o.y - a[1]) * u[1]; return [s - q.w / 2, s + q.w / 2]; }).sort((m, n) => m[0] - n[0]);
        let s = 0;
        for (const [c0, c1] of cuts.concat([[L, L]])) { if (c0 > s) for (const [f0, f1, dp] of steps) ap3Seg(g, col, a, u, nIn, s, Math.min(c0, L), hw, hw + th * dp, yb + hm * f0, yb + hm * f1); s = Math.max(s, c1); }
      }
    }
    ap3Flush(ctx, g, li, 'trim');
  }


  /* ---------- sienų plytelių zonos (r.tileZones): prijuostė, dušas, vonios sienos – su listeliais; angos išpjautos ---------- */
  function ap3Quad(u0, u1, y0, y1, a, u, nIn, off, flip) { // plokštuma sienoje: u0..u1 (cm išilgai), y0..y1 (cm aukštyje), UV – metrai
    const P = (s, y) => [M(a[0] + u[0] * s + nIn[0] * off), M(y), M(a[1] + u[1] * s + nIn[1] * off)];
    const v = [P(u0, y0), P(u1, y0), P(u1, y1), P(u0, y1)], uv = [[M(u0), M(y0)], [M(u1), M(y0)], [M(u1), M(y1)], [M(u0), M(y1)]];
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(v.flat(), 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv.flat(), 2));
    g.setAttribute('normal', new T.Float32BufferAttribute([nIn[0], 0, nIn[1], nIn[0], 0, nIn[1], nIn[0], 0, nIn[1], nIn[0], 0, nIn[1]], 3));
    g.setIndex(flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]);
    return g;
  }
  function ap3Zones(ctx, li, rooms, z0) {
    const p = ctx.p, Z = N.Apdaila && N.Apdaila.zones;
    if (!Z) return;
    const g = new T.Group();
    for (const r of rooms) {
      if (!r.tileZones || !r.tileZones.length) continue;
      const sgn = ap3Area(r.pts) >= 0 ? 1 : -1;
      for (const z of r.tileZones) {
        if (!N.MAT[z.mat] || z.edge == null || !r.pts[z.edge]) continue;
        const a = r.pts[z.edge], b = r.pts[(z.edge + 1) % r.pts.length], L = G.dist(a, b);
        if (L < 5) continue;
        const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nIn = [-u[1] * sgn, u[0] * sgn], mat = finMat(z.mat), hw = ap3Half(ctx, li, r, z.edge);
        for (const q of Z.rects(p, r, z)) {
          const geo = ap3Quad(q.s0, q.s1, z0 + q.y0 + 1.2, z0 + q.y1, a, u, nIn, hw + 0.6, sgn < 0);
          g.add(new T.Mesh(geo, mat));
        }
        if (z.border && z.border.col) {
          const bm = ap3Mat(z.border.col, { roughness: 0.2, metalness: z.border.col === '#c9a227' || z.border.col === '#8f9296' ? 0.6 : 0 });
          const b0 = z.border.y, b1 = z.border.y + (z.border.h || 6);
          for (const q of Z.rects(p, r, Object.assign({}, z, { y0: b0, y1: b1 }))) ap3Seg(g, bm, a, u, nIn, q.s0, q.s1, hw + 0.6, hw + 1.5, M(z0) + M(q.y0), M(z0) + M(q.y1));
        }
      }
    }
    ap3Flush(ctx, g, li, 'tilezone');
  }

  /* ---------- palangės ---------- */
  function ap3Sills(ctx, li, z0) {
    const p = ctx.p, g = N.levelGeom(p, li), G3 = new T.Group();
    const SL = (N.APDAILA && N.APDAILA.sills) || [];
    for (const at of g.openings) {
      const o = at.o, w = at.wall;
      if (!w || o.kind !== 'window' || !o.sillMat) continue;
      const sm = typeof o.sillMat === 'string' ? { in: o.sillMat, out: null } : o.sillMat;
      const Lw = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = [-u[1], u[0]];
      const c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along];
      const off = w.t / 2 + 15, rp = roomAt(g.rooms, [c[0] + n[0] * off, c[1] + n[1] * off]), rn = roomAt(g.rooms, [c[0] - n[0] * off, c[1] - n[1] * off]);
      const ext = !rp && rn ? 1 : !rn && rp ? -1 : 0, sIn = ext ? -ext : 1;
      const grp = new T.Group();
      const yb = M(z0 + (o.sill || 0));
      const prod = (id) => SL.find((x) => x.id === id) || null;
      // vidaus palangė – į kambarį (sIn pusėje), išorės – priešingoje pusėje
      if (sm.in) { const pr = prod(sm.in), d = pr && pr.d ? pr.d / 10 : 20, th = 3, col = ap3Mat(ap3Col(pr ? pr.n + ' ' + (pr.col || '') + ' ' + (pr.mat || '') : sm.in, '#f3f3ef'), { roughness: 0.4 });
        const mm = new T.Mesh(new T.BoxGeometry(M(o.w + 8), M(th), M(d)), col); mm.position.set(0, M(th) / 2 + 0.003, M(sIn * (w.t / 2 + d / 2 - 5))); grp.add(mm); }
      if (sm.out) { const pr = prod(sm.out), d = pr && pr.d ? pr.d / 10 : 10, th = 1.5, col = ap3Mat(ap3Col(pr ? pr.n + ' ' + (pr.col || '') + ' ' + (pr.mat || '') : sm.out, '#8f9296'), { roughness: 0.35, metalness: pr && /akmen|granit|marmur|kalkakmen|travert/i.test(pr.mat + pr.n) ? 0 : 0.5 });
        const mm = new T.Mesh(new T.BoxGeometry(M(o.w + 6), M(th), M(d)), col); mm.position.set(0, -M(th) / 2 - 0.003, M(-sIn * (w.t / 2 + d / 2 - 3))); grp.add(mm); }
      grp.position.set(M(c[0]), yb, M(c[1]));
      grp.rotation.y = Math.atan2(-u[1], u[0]);
      grp.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.userData.disposable = true; } });
      Object.assign(grp.userData, { stage: 'openings', level: li, part: 'sill', disposable: true, pick: { kind: 'opening', id: o.id } });
      ctx.root.add(grp);
    }
  }

  /* ---------- slaptos durys: knygų lentyna, veidrodis ---------- */
  /* ---------- lubų šablonai ---------- */
  function ap3ClipAxis(poly, ax, lo, hi) {
    const clip = (pts, keep, v) => {
      const out = [];
      for (let i = 0; i < pts.length; i++) {
        const A = pts[i], B = pts[(i + 1) % pts.length], ia = keep(A[ax]), ib = keep(B[ax]);
        if (ia) out.push(A);
        if (ia !== ib) { const k = (v - A[ax]) / (B[ax] - A[ax]), q = [0, 0]; q[ax] = v; q[1 - ax] = A[1 - ax] + (B[1 - ax] - A[1 - ax]) * k; out.push(q); }
      }
      return out;
    };
    let r = clip(poly, (v) => v >= lo - 1e-6, lo);
    if (r.length >= 3) r = clip(r, (v) => v <= hi + 1e-6, hi);
    return r.length >= 3 ? r : null;
  }
  /** Nuožulni / dviejų nuolydžių / skliautinė lubų plokštuma: lubų tinklelis perkuriamas dalimis, aukštis kinta išilgai trumpesnės ašies. */
  function ap3SlopeCeil(ce, r, tpl, yTop) {
    const bb = G.bbox(r.pts), ax = bb.w >= bb.h ? 1 : 0; // kinta išilgai trumpesnės ašies (ax = kintanti koordinatė: 1 → y)
    const lo = ax === 1 ? bb.y0 : bb.x0, span = ax === 1 ? bb.h : bb.w, rise = M(tpl.rise || 40);
    const f = (t) => (tpl.kind === 'slope1' ? t : tpl.kind === 'slope2' ? 1 - Math.abs(2 * t - 1) : 1 - Math.pow(2 * t - 1, 2)); // 0..1 → kiek pakilusi
    const drop = (t) => rise * (1 - f(t)); // kiek žemiau yTop
    const n = tpl.kind === 'slope1' ? 1 : tpl.kind === 'slope2' ? 2 : 14, pos = [], uv = [], idx = [];
    for (let i = 0; i < n; i++) {
      const piece = ap3ClipAxis(r.pts, ax, lo + (span * i) / n, lo + (span * (i + 1)) / n);
      if (!piece) continue;
      const gg = flatGeo(piece, 0, []), pa = gg.attributes.position, ua = gg.attributes.uv, ix = gg.index ? Array.from(gg.index.array) : null, base = pos.length / 3;
      for (let k = 0; k < pa.count; k++) {
        const x = pa.getX(k), z = pa.getZ(k), plan = ax === 1 ? z * 100 : x * 100, t = Math.min(1, Math.max(0, (plan - lo) / span));
        pos.push(x, yTop - drop(t), z); uv.push(ua ? ua.getX(k) : 0, ua ? ua.getY(k) : 0);
      }
      if (ix) ix.forEach((v) => idx.push(base + v)); else for (let k = 0; k < pa.count; k++) idx.push(base + k);
      gg.dispose();
    }
    if (!pos.length) return false;
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    ce.geometry.dispose(); ce.geometry = geo;
    return true;
  }
  function ap3CeilTpl(ctx, li, rooms, z0, H) {
    const C = N.Apdaila && N.Apdaila.ceilTpl;
    if (!C) return;
    const yTop = M(z0 + H) - 0.003, ceils = ctx.ceils || [];
    const g = new T.Group();
    for (const r of rooms) {
      const tpl = C.of(r);
      if (!tpl) continue;
      const bb0 = G.bbox(r.pts), hw = Math.max(...r.pts.map((_, i) => ap3Half(ctx, li, r, i))), bb = { x0: bb0.x0 + hw, y0: bb0.y0 + hw, w: bb0.w - 2 * hw, h: bb0.h - 2 * hw }, ent = ceils.find((e) => e.room === r && e.level === li);
      if (ent && ent.yAt) continue; // mansarda: lubos eina stogo nuolydžiu – šablono dėžių / nišų nededame (lieka tik lubų medžiaga)
      const wh = ap3Mat('#efede8', { roughness: 0.9 }), wood = ap3Mat('#b98f5e', { roughness: 0.6 }), led = ap3Led();
      const cx = bb.x0 + bb.w / 2, cy = bb.y0 + bb.h / 2, long = bb.w >= bb.h;
      const inside = (x0, y0, x1, y1) => [[x0 + 1, y0 + 1], [x1 - 1, y0 + 1], [x1 - 1, y1 - 1], [x0 + 1, y1 - 1]].every((q) => G.inPoly(q, r.pts));
      const ring = (ins, wd, drop, ledOn) => { // dėžių žiedas: išorė = bbox sutraukta ins, plotis wd
        const x0 = bb.x0 + ins, y0 = bb.y0 + ins, x1 = bb.x0 + bb.w - ins, y1 = bb.y0 + bb.h - ins;
        if (x1 - x0 < 2 * wd + 20 || y1 - y0 < 2 * wd + 20 || !inside(x0, y0, x1, y1)) return;
        const yb = yTop - M(drop), P = (a, b, c, d) => ap3Box(g, wh, M(a), yb, M(b), M(c), yTop, M(d));
        P(x0, y0, x1, y0 + wd); P(x0, y1 - wd, x1, y1); P(x0, y0 + wd, x0 + wd, y1 - wd); P(x1 - wd, y0 + wd, x1, y1 - wd);
        if (ledOn) { const e = 0.004, yl = yb - 0.002, Q = (a, b, c, d) => ap3Box(g, led, M(a), yl - e, M(b), M(c), yl, M(d));
          Q(x0 + wd, y0 + wd - 3, x1 - wd, y0 + wd); Q(x0 + wd, y1 - wd, x1 - wd, y1 - wd + 3); Q(x0 + wd - 3, y0 + wd, x0 + wd, y1 - wd); Q(x1 - wd, y0 + wd, x1 - wd + 3, y1 - wd); }
      };
      const ok = (x0, y0, x1, y1) => x1 > x0 && y1 > y0 && inside(x0, y0, x1, y1);
      switch (tpl.kind) {
        case 'slope1': case 'slope2': case 'vault': if (ent && !ent.geo && !(ent.holes && ent.holes.length)) ap3SlopeCeil(ent.mesh, r, tpl, yTop); break;
        case 'ledPerim': ring(0, tpl.inset || 25, tpl.drop || 12, true); break;
        case 'border': ring(0, tpl.w || 30, tpl.drop || 8, false); break;
        case 'tray1': ring(0, tpl.inset || 45, tpl.drop || 10, false); break;
        case 'tray2': ring(0, tpl.inset || 40, (tpl.drop || 10) * 2, false); ring(tpl.inset || 40, 35, tpl.drop || 10, true); break;
        case 'cove': ring(0, tpl.inset || 20, tpl.drop || 22, true); break;
        case 'floating': { const gp = tpl.gap || 3, d = tpl.drop || 4, x0 = bb.x0 + 15, y0 = bb.y0 + 15, x1 = bb.x0 + bb.w - 15, y1 = bb.y0 + bb.h - 15;
          if (ok(x0, y0, x1, y1)) { ap3Box(g, ap3Dark(), M(x0 - gp), yTop - 0.004, M(y0 - gp), M(x1 + gp), yTop - 0.002, M(y1 + gp)); ap3Box(g, wh, M(x0), yTop - M(d), M(y0), M(x1), yTop - 0.004, M(y1)); } break; }
        case 'ledCentre': { const wd = tpl.w || 18, len = (long ? bb.w : bb.h) * (tpl.len || 0.6);
          const a = long ? [cx - len / 2, cy - wd / 2, cx + len / 2, cy + wd / 2] : [cx - wd / 2, cy - len / 2, cx + wd / 2, cy + len / 2];
          if (ok(...a)) { ap3Box(g, ap3Dark(), M(a[0] - 3), yTop - 0.012, M(a[1] - 3), M(a[2] + 3), yTop - 0.004, M(a[3] + 3)); ap3Box(g, led, M(a[0]), yTop - 0.015, M(a[1]), M(a[2]), yTop - 0.012, M(a[3])); } break; }
        case 'ledParallel': { const wd = tpl.w || 14, gp = (tpl.gap || 90) / 2, len = (long ? bb.w : bb.h) * 0.7;
          for (const sgn of [-1, 1]) { const a = long ? [cx - len / 2, cy + sgn * gp - wd / 2, cx + len / 2, cy + sgn * gp + wd / 2] : [cx + sgn * gp - wd / 2, cy - len / 2, cx + sgn * gp + wd / 2, cy + len / 2];
            if (ok(...a)) { ap3Box(g, ap3Dark(), M(a[0] - 3), yTop - 0.012, M(a[1] - 3), M(a[2] + 3), yTop - 0.004, M(a[3] + 3)); ap3Box(g, led, M(a[0]), yTop - 0.015, M(a[1]), M(a[2]), yTop - 0.012, M(a[3])); } } break; }
        case 'coffer': { const nn = tpl.n || 3, rb = tpl.rib || 12, d = tpl.drop || 10, x0 = bb.x0 + 10, y0 = bb.y0 + 10, x1 = bb.x0 + bb.w - 10, y1 = bb.y0 + bb.h - 10;
          if (!ok(x0, y0, x1, y1)) break;
          for (let i = 0; i <= nn; i++) { const x = x0 + ((x1 - x0 - rb) * i) / nn, y = y0 + ((y1 - y0 - rb) * i) / nn;
            ap3Box(g, wh, M(x), yTop - M(d), M(y0), M(x + rb), yTop, M(y1)); ap3Box(g, wh, M(x0), yTop - M(d), M(y), M(x1), yTop, M(y + rb)); } break; }
        case 'beams': { const bw = tpl.w || 12, bh = tpl.h || 15, st = tpl.step || 80, span = long ? bb.h : bb.w, nn = Math.max(1, Math.floor(span / st));
          for (let i = 1; i <= nn; i++) { const q = (long ? bb.y0 : bb.x0) + (span * i) / (nn + 1); const a = long ? [bb.x0 + 5, q - bw / 2, bb.x0 + bb.w - 5, q + bw / 2] : [q - bw / 2, bb.y0 + 5, q + bw / 2, bb.y0 + bb.h - 5];
            if (ok(...a)) ap3Box(g, wood, M(a[0]), yTop - M(bh), M(a[1]), M(a[2]), yTop, M(a[3])); } break; }
        case 'slats': { const sw = tpl.w || 4, gp = tpl.gap || 3, h = tpl.h || 3, span = long ? bb.h - 20 : bb.w - 20, nn = Math.min(120, Math.floor(span / (sw + gp)));
          for (let i = 0; i < nn; i++) { const q = (long ? bb.y0 : bb.x0) + 10 + i * (sw + gp); const a = long ? [bb.x0 + 10, q, bb.x0 + bb.w - 10, q + sw] : [q, bb.y0 + 10, q + sw, bb.y0 + bb.h - 10];
            if (ok(...a)) ap3Box(g, wood, M(a[0]), yTop - M(h), M(a[1]), M(a[2]), yTop, M(a[3])); } break; }
        case 'roundNiche': { const rr = M(tpl.r || 60), d = M(tpl.drop || 10);
          if (!G.inPoly([cx + (tpl.r || 60), cy], r.pts) || !G.inPoly([cx - (tpl.r || 60), cy], r.pts)) break;
          const cyl = new T.Mesh(new T.CylinderGeometry(rr + 0.08, rr + 0.08, d, 40, 1, true), wh); cyl.position.set(M(cx), yTop - d / 2, M(cy)); g.add(cyl);
          const ds = new T.Mesh(new T.CylinderGeometry(rr + 0.08, rr + 0.08, 0.004, 40), wh); ds.position.set(M(cx), yTop - d, M(cy)); g.add(ds);
          const tr = new T.Mesh(new T.TorusGeometry(rr + 0.07, 0.008, 6, 48), led); tr.rotation.x = Math.PI / 2; tr.position.set(M(cx), yTop - d - 0.004, M(cy)); g.add(tr); break; }
        default: break;
      }
    }
    if (!g.children.length) return;
    // dėžės jau pasuktos į pasaulio ašis; sujungiame pagal medžiagą
    ap3Flush(ctx, g, li, 'ceil');
  }

  /* ---------- plytelių viršaus apvadas (dalinis aukštis) ir minkšti kampų šešėliai (AO) ---------- */
  /** Anga, kertanti sienos kraštinę i: [s0, s1] (cm išilgai) – tik tos, kurios užima aukštį yTop (durys visada; langai, jei palangė ≤ yTop ≤ viršus). */
  function ap3OpenCuts(p, li, a, u, L, yTop) {
    const out = [];
    for (const o of p.openings || []) {
      if ((o.level || 0) !== li || o.x == null) continue;
      const dx = o.x - a[0], dy = o.y - a[1], s = dx * u[0] + dy * u[1], d = Math.abs(dx * u[1] - dy * u[0]);
      if (d > 16 || s < -o.w / 2 || s > L + o.w / 2) continue;
      if (o.kind === 'window' && !((o.sill || 0) <= yTop + 2 && (o.sill || 0) + (o.h || 100) >= yTop - 2)) continue;
      out.push([s - o.w / 2 - 0.5, s + o.w / 2 + 0.5]);
    }
    return out.sort((m, n) => m[0] - n[0]);
  }
  function ap3TileEdge(ctx, li, rooms, z0, H) {
    const p = ctx.p, g = new T.Group();
    for (const r of rooms) {
      const T0 = N.ROOM_TYPES[r.type];
      if (!T0 || !T0.wet || !r.tile || r.tile.h === 'full' || !(+r.tile.h > 20) || +r.tile.h > H - 12) continue;
      const th = tileTopH(r.tile, H), sgn = ap3Area(r.pts) >= 0 ? 1 : -1, col = ap3Mat('#d9dcdd', { roughness: 0.28, metalness: 0.55 });
      for (let i = 0; i < r.pts.length; i++) {
        const a = r.pts[i], b = r.pts[(i + 1) % r.pts.length], L = G.dist(a, b);
        if (L < 12) continue;
        const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nIn = [-u[1] * sgn, u[0] * sgn], hw = ap3Half(ctx, li, r, i);
        let s = 0;
        for (const [c0, c1] of ap3OpenCuts(p, li, a, u, L, th).concat([[L, L]])) { if (c0 > s) ap3Seg(g, col, a, u, nIn, s, Math.min(c0, L), hw, hw + 1.1, M(z0 + th), M(z0 + th) + 0.009); s = Math.max(s, c1); }
      }
    }
    ap3Flush(ctx, g, li, 'tiletrim');
  }
  let AO_TEX = null;
  // flipY: canvas viršus = uv.y 1; didžiausias nepermatomumas ties sandūra (t = 0), ≈ 16 %
  function ap3AoTex() {
    if (AO_TEX || typeof document === 'undefined') return AO_TEX;
    const c = document.createElement('canvas'); c.width = 2; c.height = 64; const x = c.getContext('2d'), im = x.createImageData(2, 64);
    for (let y = 0; y < 64; y++) { const t = 1 - y / 63, a = Math.pow(1 - t, 2.2) * 40; for (let k = 0; k < 2; k++) { const i = (y * 2 + k) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 0; im.data[i + 3] = a; } }
    x.putImageData(im, 0, 0); AO_TEX = new T.CanvasTexture(c); AO_TEX.colorSpace = T.SRGBColorSpace; AO_TEX.wrapS = AO_TEX.wrapT = T.ClampToEdgeWrapping;
    return AO_TEX;
  }
  /** Gradiento juosta sienoje: s0..s1 (cm išilgai), y0..y1 (m), t=0 ties sandūra (tamsiausia) → 1 (skaidru). dir: 'v' (vertikali, t kinta išilgai) / 'h' (horizontali, t kinta aukštyje). */
  function ap3AoQuad(a, u, nIn, off, s0, s1, y0, y1, dir, flip) {
    const P = (s, y) => [M(a[0] + u[0] * s + nIn[0] * off), y, M(a[1] + u[1] * s + nIn[1] * off)];
    const v = [P(s0, y0), P(s1, y0), P(s1, y1), P(s0, y1)];
    const uv = dir === 'h' ? [[0.5, flip ? 1 : 0], [0.5, flip ? 1 : 0], [0.5, flip ? 0 : 1], [0.5, flip ? 0 : 1]] : [[0.5, flip ? 1 : 0], [0.5, flip ? 0 : 1], [0.5, flip ? 0 : 1], [0.5, flip ? 1 : 0]];
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(v.flat(), 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv.flat(), 2));
    g.setAttribute('normal', new T.Float32BufferAttribute([nIn[0], 0, nIn[1], nIn[0], 0, nIn[1], nIn[0], 0, nIn[1], nIn[0], 0, nIn[1]], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    return g;
  }
  function ap3CornerAO(ctx, li, rooms, z0, H) {
    const p = ctx.p, TR = N.Apdaila && N.Apdaila.trims, tex = ap3AoTex();
    if (!tex || N.AP_AO_OFF) return;
    const mat = (N._apMatCache = N._apMatCache || {}).apAo || (N._apMatCache.apAo = new T.MeshBasicMaterial({ map: tex, color: 0xffffff, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: T.DoubleSide, opacity: 1, toneMapped: false }));
    const g = new T.Group(), y1 = M(z0 + H);
    for (const r of rooms) {
      const y0 = M(z0 + (N.Arch && N.Arch.floorOff ? Math.min(0, N.Arch.floorOff(p, r) || 0) : 0));
      const sgn = ap3Area(r.pts) >= 0 ? 1 : -1, n = r.pts.length, gaps = TR && TR.doorGaps ? TR.doorGaps(p, r) : [];
      for (let i = 0; i < n; i++) {
        const a = r.pts[i], b = r.pts[(i + 1) % n], c = r.pts[(i + 2) % n], pv = r.pts[(i + n - 1) % n], L = G.dist(a, b);
        if (L < 40) continue;
        const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nIn = [-u[1] * sgn, u[0] * sgn], off = ap3Half(ctx, li, r, i) + 0.12, W = 16;
        const cuts = gaps.filter((q) => q.edge === i).map((q) => { const s = (q.o.x - a[0]) * u[0] + (q.o.y - a[1]) * u[1]; return [s - q.w / 2, s + q.w / 2]; }).sort((m, k) => m[0] - k[0]);
        // lubų sandūra (viršuje) ir grindų sandūra (apačioje, be durų)
        g.add(new T.Mesh(ap3AoQuad(a, u, nIn, off, 0, L, y1, y1 - M(14), 'h', false), mat));
        let s = 0; for (const [c0, c1] of cuts.concat([[L, L]])) { if (c0 > s + 2) g.add(new T.Mesh(ap3AoQuad(a, u, nIn, off, s, Math.min(c0, L), y0, y0 + M(9), 'h', false), mat)); s = Math.max(s, c1); }
        // vidiniai kampai (išgaubti kambario viršūnės): vertikalios juostos abiejose sienose
        const cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
        if (cr * sgn > 0) g.add(new T.Mesh(ap3AoQuad(a, u, nIn, off, L, L - W, y0, y1, 'v', false), mat));
        const crp = (a[0] - pv[0]) * (b[1] - a[1]) - (a[1] - pv[1]) * (b[0] - a[0]);
        if (crp * sgn > 0) g.add(new T.Mesh(ap3AoQuad(a, u, nIn, off, 0, W, y0, y1, 'v', false), mat));
      }
    }
    ap3Flush(ctx, g, li, 'aoCorner');
  }

  function buildApdaila(ctx, li) {
    const p = ctx.p, L = LVL(p, li), z0 = zOf(p, li), rooms = (p.rooms || []).filter((r) => (r.level || 0) === li && r.pts && r.pts.length >= 3 && !(N.isOutdoor && N.isOutdoor(r)));
    if (!rooms.length) return;
    ap3Trims(ctx, li, rooms, z0, L.height);
    ap3Zones(ctx, li, rooms, z0);
    ap3TileEdge(ctx, li, rooms, z0, L.height);
    ap3CornerAO(ctx, li, rooms, z0, L.height);
    ap3CeilTpl(ctx, li, rooms, z0, L.height);
    ap3Sills(ctx, li, z0);
    ap3Leaves(ctx, li, z0);
  }

  /* Prijungimas be P failo keitimo: buildOpenings apvyniojamas (function deklaracija – perrašoma nestriktiniame IIFE). Jei P pridės tiesioginį kvietimą
     buildScene, `ctx.ap3Done` apsaugo nuo dubliavimo. */
  (function () {
    const orig = buildOpenings;
    buildOpenings = function (ctx, li) {
      orig.apply(this, arguments);
      const k = (ctx.ap3Done = ctx.ap3Done || {});
      if (k[li]) return;
      k[li] = true;
      try { buildApdaila(ctx, li); } catch (e) { console.error('3D: apdaila ' + li, e); }
    };
  })();
