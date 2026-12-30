
  /* ================= Scenos surinkimas ================= */
  function safe(fn, what) { try { fn(); } catch (e) { console.error('3D: ' + what, e); } }
  function buildScene(p, root) {
    const ctx = { p, root, batch: new Batch(), pick: new Map(), glassPanels: [], roofDoors: [], ownMats: [] };
    const levels = p.levels.map((l) => l.idx).sort((a, b) => a - b);
    for (const li of levels) {
      safe(() => buildWalls(ctx, li), 'sienos ' + li);
      safe(() => buildFloors(ctx, li), 'grindys ' + li);
      safe(() => buildOpenings(ctx, li), 'angos ' + li);
      safe(() => buildLiftShafts(ctx, li), 'lifto šachta ' + li); // P: liftas per kelis aukštus (b-build.js, p-architektura-formos.js)
    }
    safe(() => buildSupports(ctx), 'sijos ir kolonos'); // V2-E5 (b2-struct.js)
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
    if (bl.length && !ctx.terrainCut) safe(() => {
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

  /** Mažiausias atstumas tarp atkarpų ab ir cd (plano cm). */
  function segDist(a, b, c, d) {
    const cr = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    const d1 = cr(c, d, a), d2 = cr(c, d, b), d3 = cr(a, b, c), d4 = cr(a, b, d);
    if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return 0;
    return Math.min(G.proj(c, d, a).d, G.proj(c, d, b).d, G.proj(a, b, c).d, G.proj(a, b, d).d);
  }
  /** V4: apskritimas (spindulys R) prieš pasuktą stačiakampį b – grąžina išstumtą tašką arba null. */
  function boxPush(b, x, y, R) {
    const dx = x - b.c[0], dy = y - b.c[1];
    const lx = dx * b.u[0] + dy * b.u[1], ly = -dx * b.u[1] + dy * b.u[0];
    if (Math.abs(lx) > b.hw + R || Math.abs(ly) > b.hd + R) return null;
    let qx = Math.max(-b.hw, Math.min(b.hw, lx)), qy = Math.max(-b.hd, Math.min(b.hd, ly));
    let ex = lx - qx, ey = ly - qy, d = Math.hypot(ex, ey);
    if (d >= R) return null;
    if (d < 1e-6) { // centras viduje – stumiama per artimiausią kraštą
      const px = b.hw - Math.abs(lx), py = b.hd - Math.abs(ly);
      if (px < py) { qx = Math.sign(lx || 1) * b.hw; qy = ly; ex = Math.sign(lx || 1); ey = 0; } else { qx = lx; qy = Math.sign(ly || 1) * b.hd; ex = 0; ey = Math.sign(ly || 1); }
      d = 1;
    }
    const nx = qx + (ex / d) * R, ny = qy + (ey / d) * R;
    return [b.c[0] + nx * b.u[0] - ny * b.u[1], b.c[1] + nx * b.u[1] + ny * b.u[0]];
  }
  /** Ar atkarpa a→c kerta stačiakampį b, išplėstą R (plano cm). */
  function boxHit(b, a, c, R) {
    const loc = (p) => { const dx = p[0] - b.c[0], dy = p[1] - b.c[1]; return [dx * b.u[0] + dy * b.u[1], -dx * b.u[1] + dy * b.u[0]]; };
    const p0 = loc(a), p1 = loc(c), hw = b.hw + R, hd = b.hd + R;
    // Liang–Barsky
    let t0 = 0, t1 = 1; const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
    for (const [pp, qq] of [[-dx, p0[0] + hw], [dx, hw - p0[0]], [-dy, p0[1] + hd], [dy, hd - p0[1]]]) {
      if (Math.abs(pp) < 1e-9) { if (qq < 0) return false; continue; }
      const r = qq / pp;
      if (pp < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
    }
    return t0 <= t1;
  }
  /** Vaikščiojimo duomenys: sienų atkarpos su durų tarpais, laiptai, kontūrai. */
  function walkData(p) {
    const W = new Map();
    for (const l of p.levels) {
      const li = l.idx;
      const g = N.levelGeom(p, li);
      const segs = [], doors = [], heads = [];
      const lz = N.levelZ(p, li);
      for (const w of g.walls) {
        const Lw = G.dist(w.a, w.b);
        if (Lw < 1) continue;
        const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw];
        const dz = g.openings.filter((at) => at.wall === w && at.o.kind === 'door');
        const gaps = dz.map((at) => [at.along - at.o.w / 2 + 1, at.along + at.o.w / 2 - 1]).sort((a, b) => a[0] - b[0]); // durų plotis (at.L – sienos ilgis!)
        // E2: durų taškai abipus sienos – maršrutui „spustelėk ir eik“ (pro duris, ne per sieną)
        for (const at of dz) { const c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along], n = [-u[1], u[0]], k = w.t / 2 + 45; doors.push({ c, hw: at.o.w / 2 - 1, p: [[c[0] + n[0] * k, c[1] + n[1] * k], [c[0] - n[0] * k, c[1] - n[1] * k]] }); }
        // J2: angos sąrama – trečio asmens kamera virš durų aukščio sienos nepereina (m, absoliutus aukštis)
        for (const at of dz) { const s0 = at.along - at.o.w / 2, s1 = at.along + at.o.w / 2; heads.push({ a: [w.a[0] + u[0] * s0, w.a[1] + u[1] * s0], b: [w.a[0] + u[0] * s1, w.a[1] + u[1] * s1], r: w.t / 2, z: M(lz + (at.o.sill || 0) + (at.o.h || 210)) }); }
        let s = -0;
        const push = (s0, s1) => { if (s1 - s0 > 1) segs.push({ a: [w.a[0] + u[0] * s0, w.a[1] + u[1] * s0], b: [w.a[0] + u[0] * s1, w.a[1] + u[1] * s1], r: w.t / 2 }); };
        // ĖJIMAS: storoje išorinėje sienoje (t 40) apvalus sienos galas (r = t/2) siaurino 90 cm duris iki 50 cm (< 2·28) – galas ties staktomis
        // patraukiamas iki min(r, 10) cm, kad praeitų ≥ 60 cm durys ir storose sienose (kampai lieka uždengti)
        const jb = w.ext ? Math.min(w.t / 2, 10) : 0; // tik išorinėms (vidaus durų maršrutai „spustelėk ir eik“ – kaip anksčiau)
        let ag = false;
        for (const gp of gaps) { push(ag ? s + jb : s, gp[0] - jb); s = Math.max(s, gp[1]); ag = true; }
        push(ag ? s + jb : s, Lw);
        // N2: slaptos durys (lentyna, plokštė, veidrodis) ir garažo vartai, kai N.GARAGE_GATE_BLOCK (ĖJIMAS; išjungta, kol Kokybės (2) testas neatidaro vartų E) – uždaryti nepraleidžia; atidarius (E) atkarpa išjungiama (_collide: this._openDoors)
        for (const at of dz) { const dt = N.DOOR_TYPES && (N.DOOR_TYPES[at.o.cat] || N.DOOR_TYPES[at.o.type]); if (!dt || !(dt.secret || (dt.style === 'garage' && N.GARAGE_GATE_BLOCK))) continue; const s0 = at.along - at.o.w / 2, s1 = at.along + at.o.w / 2; segs.push({ a: [w.a[0] + u[0] * s0, w.a[1] + u[1] * s0], b: [w.a[0] + u[0] * s1, w.a[1] + u[1] * s1], r: w.t / 2, door: at.o.id }); }
      }
      // V4: baldai – kliūtys (stačiakampiai pagal daikto matmenis ir posūkį): ne kilimai, ne laiptai, ne lubiniai / aukštai pakabinti, ne lauko
      const boxes = [];
      for (const it of p.items) {
        if (it.level !== li) continue;
        const def = N.ITEMS[it.cat];
        if (!def || def.stairs || def.ceiling || def.outdoor || it.cat === 'rug' || /rug|kilim|lamp-wall|mirror|picture|curtain/.test(it.cat)) continue;
        if ((def.z || 0) >= 60 || (it.z || 0) >= 60) continue;
        const dd = N.itemDims(it);
        if (dd.h < 25 || dd.w < 15 || dd.d < 15) continue;
        const a = ((it.rot || 0) * Math.PI) / 180;
        boxes.push({ c: [it.x, it.y], u: [Math.cos(a), Math.sin(a)], hw: dd.w / 2, hd: dd.d / 2, id: it.id, top: (it.z || dd.z || 0) + dd.h });
      }
      // Kokybė 5: kolonos (p.supports) – kliūtys; tiesių laiptų šonai (turėklai / sienelės) – sienos atkarpos (lipama tik nuo galo)
      for (const sp of p.supports || []) {
        if (sp.kind !== 'column' || sp.level !== li) continue;
        const cx = sp.x != null ? sp.x : sp.a && sp.a[0], cy = sp.y != null ? sp.y : sp.a && sp.a[1];
        if (isFinite(cx) && isFinite(cy)) boxes.push({ c: [cx, cy], u: [1, 0], hw: 9, hd: 9, id: sp.id, top: 9999 });
      }
      for (const it of p.items) if ((it.level === li || it.level === li - 1) && N.ITEMS[it.cat] && N.ITEMS[it.cat].stairs === 'spiral') boxes.push({ c: [it.x, it.y], u: [1, 0], hw: 4, hd: 4, id: it.id, top: 9999 }); // sraigtinių laiptų stulpas – per jį nepereinama
      for (const it of p.items) {
        if (it.level !== li || !N.ITEMS[it.cat] || N.ITEMS[it.cat].stairs !== 'straight') continue;
        const dd = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180, ux = Math.cos(a), uy = Math.sin(a);
        const P = (lx, ly) => [it.x + lx * ux - ly * uy, it.y + lx * uy + ly * ux];
        // e1228: ankštame hole (nuo pirmos pakopos iki sienos < 75 cm) ant pirmų dviejų pakopų užlipama iš šono – kliūtis prasideda nuo trečios
        const sw = N.stairWorldPath ? N.stairWorldPath(it) : null, s0 = sw && sw[0], sLo = s0 ? Math.sign((s0[0] - it.x) * -uy + (s0[1] - it.y) * ux) : 0;
        const c75 = [35, 55, 75].map((k) => P(0, sLo * (dd.d / 2 + k)));
        const tight = !!sLo && g.walls.some((w) => w.kind !== 'fence' && c75.some((q) => G.proj(w.a, w.b, q).d < (w.t || 12) / 2 + 5));
        const eN = tight && sLo < 0 ? 70 : 30, eP = tight && sLo > 0 ? 70 : 30;
        for (const sx of [-1, 1]) segs.push({ a: P((sx * dd.w) / 2, -dd.d / 2 + eN), b: P((sx * dd.w) / 2, dd.d / 2 - eP), r: 2, stairSide: true });
      }
      // Kokybė: į laiptų angą viršutiniame aukšte iš šono neįkrentama – angos kraštinės (išskyrus tą, prie kurios laiptai baigiasi) yra sienos
      for (const it of p.items) {
        if (it.level !== li - 1 || !N.ITEMS[it.cat] || !N.ITEMS[it.cat].stairs || N.ITEMS[it.cat].stairs === 'spiral') continue; // sraigtiniai – išėjimas angos viduje (ne prie krašto): angos kraštai jų neužtveria (regresija 79b4e92)
        // sukrauti laiptai (šio aukšto laiptai aukštyn stovi toje pačioje angoje) – kraštų nėra, kitaip užtveriama jų apačia (regresija miesto-3)
        { const d0 = N.itemDims(it), bx = G.bbox(G.itemPts(it, d0.w, d0.d)); if (p.items.some((q) => q !== it && q.level === li && N.ITEMS[q.cat] && N.ITEMS[q.cat].stairs && (() => { const dq = N.itemDims(q), bq = G.bbox(G.itemPts(q, dq.w, dq.d)); return Math.min(bx.x1, bq.x1) - Math.max(bx.x0, bq.x0) > 20 && Math.min(bx.y1, bq.y1) - Math.max(bx.y0, bq.y0) > 20; })())) continue; }
        const dd = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180, ux = Math.cos(a), uy = Math.sin(a);
        const P = (lx, ly) => [it.x + lx * ux - ly * uy, it.y + lx * uy + ly * ux];
        const cs = [P(-dd.w / 2, -dd.d / 2), P(dd.w / 2, -dd.d / 2), P(dd.w / 2, dd.d / 2), P(-dd.w / 2, dd.d / 2)];
        const sp = N.stairWorldPath ? N.stairWorldPath(it) : null, top = sp && sp[sp.length - 1];
        for (let k = 0; k < 4; k++) {
          const A = cs[k], B = cs[(k + 1) % 4];
          if (top && G.proj(A, B, top).d < Math.min(dd.w, dd.d) * 0.45) continue; // išėjimo kraštinė
          // paskutinės ~1,1 m prie viršaus – atvira (nulipama ir į šoną; laiptai prie sienos – kitaip išeiti negalima, regresija)
          if (!top) { segs.push({ a: A, b: B, r: 2, stairSide: true }); continue; }
          const L = G.dist(A, B), far = (t) => G.dist([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], top) > 110;
          let run = null;
          for (let i = 0; i <= 20; i++) { const t = i / 20, ok = far(t); if (ok && run == null) run = t; if ((!ok || i === 20) && run != null) { const t1 = ok ? t : (i - 1) / 20; if ((t1 - run) * L > 20) segs.push({ a: [A[0] + (B[0] - A[0]) * run, A[1] + (B[1] - A[1]) * run], b: [A[0] + (B[0] - A[0]) * t1, A[1] + (B[1] - A[1]) * t1], r: 2, stairSide: true }); run = null; } }
        }
      }
      // Kokybė: pro sklypo tvorą neišeinama (1 aukštas / žemė)
      if (li === 0 && p.site && p.site.w > 0 && p.site.d > 0) {
        const S = p.site;
        let c4 = null; try { c4 = N.Apsaugos && N.Apsaugos.sitePoly ? N.Apsaugos.sitePoly(p) : null; } catch (e) { c4 = null; } // tikras sklypo kontūras (kadastras), kitaip – stačiakampis
        if (!c4 || c4.length < 3) c4 = [[S.x, S.y], [S.x + S.w, S.y], [S.x + S.w, S.y + S.d], [S.x, S.y + S.d]];
        for (let k = 0; k < c4.length; k++) segs.push({ a: c4[k], b: c4[(k + 1) % c4.length], r: 5, fence: true });
      }
      // Kitų sričių kliūtys (Aplinka – tvoros, vartai; Vidus – turėklai): N.WALK_OBST.push((p, li) => ({ segs: [{ a:[x,y], b:[x,y], r }], boxes: [{ c, u, hw, hd }] }))
      //   segs – plonos kliūtys (r – pusė storio, cm); boxes – stačiakampės (centras, kryptis u, pusės pločio / gylio). Klaida vienoje – kitos veikia.
      for (const fn of N.WALK_OBST || []) {
        try { const o = fn(p, li) || {}; (o.segs || []).forEach((q) => q && q.a && q.b && segs.push({ a: q.a, b: q.b, r: q.r || 3, obst: true })); (o.boxes || []).forEach((q) => q && q.c && boxes.push({ c: q.c, u: q.u || [1, 0], hw: q.hw || 10, hd: q.hd || 10, id: q.id || null })); } catch (e) { console.warn('WALK_OBST', e); }
      }
      // V3: laiptai (šio aukšto ir kylantys iš apačios) – „spustelėk ir eik“ maršrutui kliūtis (į kitą aukštą – tik paspaudus kitą aukštą)
      const sboxes = p.items.filter((it) => (it.level === li || it.level === li - 1) && N.ITEMS[it.cat] && N.ITEMS[it.cat].stairs).map((it) => { const dd = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180; return { c: [it.x, it.y], u: [Math.cos(a), Math.sin(a)], hw: dd.w / 2, hd: dd.d / 2, id: it.id }; });
      W.set(li, { segs, doors, heads, boxes, sboxes, loops: g.loops, rooms: g.rooms, stairs: p.items.filter((it) => it.level === li && N.ITEMS[it.cat] && N.ITEMS[it.cat].stairs) });
    }
    return W;
  }

  /* ================= Dangus ================= */
  const SKY_TOP = new T.Color('#5d8fc9'), SKY_HOR = new T.Color('#dfe9f2'), SKY_GND = new T.Color('#a59a86');
  const SKY_GLSL = `
    uniform vec3 top; uniform vec3 hor; uniform vec3 gnd; uniform vec3 sunDir; uniform vec3 sunCol;
    uniform float sunDisc; uniform float glow; uniform float clouds; uniform float night;
    varying vec3 vP;
    float h21(vec2 p){ p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
    float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; } return s; }
    vec3 skyCol(vec3 d){
      float h = d.y;
      vec3 c = h > 0.0 ? mix(hor, top, pow(min(1.0, h * 2.4), 0.5)) : mix(hor, gnd, min(1.0, -h * 6.0));
      float sd = max(0.0, dot(d, sunDir));
      c += sunCol * glow * (0.22 * pow(sd, 8.0) + 0.5 * pow(sd, 64.0));
      if (h > 0.0 && clouds > 0.0) {
        // kamuoliniai debesys: iškreipta fbm forma, šviesesni iš saulės pusės, pilkšvi pagrindai (C1)
        vec2 q = d.xz / (h + 0.12) * 0.9;
        float wp = fbm(q * 0.5 + vec2(7.3, 2.9));
        vec2 qw = q + vec2(3.1, 1.7) + 1.5 * wp;
        float n = fbm(qw);
        float n2 = fbm(qw + sunDir.xz * 0.25);
        float cov = smoothstep(0.5 - 0.25 * clouds, 0.72, n) * smoothstep(0.0, 0.12, h);
        float lit = clamp((n - n2) * 4.0 + 0.55, 0.0, 1.0);
        vec3 base = mix(hor, vec3(1.0), 0.5);
        vec3 cc = mix(base * 0.72, vec3(1.08), lit) * mix(1.0, 0.12, night) + sunCol * glow * (0.12 + 0.3 * lit) * pow(sd, 4.0);
        c = mix(c, cc, cov * 0.95);
      }
      return c;
    }`;
  function skyMaterial() {
    return new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: {
        top: { value: SKY_TOP }, hor: { value: SKY_HOR }, gnd: { value: SKY_GND },
        sunDir: { value: new T.Vector3(0, 1, 0) }, sunCol: { value: new T.Color('#fff3e2') },
        sunDisc: { value: 0 }, glow: { value: 0 }, clouds: { value: 0 }, night: { value: 0 },
      },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: SKY_GLSL + `
      void main(){
        vec3 d = normalize(vP);
        vec3 c = skyCol(d);
        float sd = dot(d, sunDir);
        if (sunDisc > 0.0) c = mix(c, sunCol * sunDisc, smoothstep(0.99975, 0.99986, sd));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    });
  }
  /** Ta pati dangaus formulė JS'e (tiesinės spalvos) – kelių spindulių sekimo aplinkos žemėlapiui. */
  function h21(x, y) { x = (x * 233.34) % 1; y = (y * 851.73) % 1; if (x < 0) x += 1; if (y < 0) y += 1; const d = x * (x + 23.45) + y * (y + 23.45); x += d; y += d; const r = (x * y) % 1; return r < 0 ? r + 1 : r; }
  function vn(px, py) {
    const ix = Math.floor(px), iy = Math.floor(py);
    let fx = px - ix, fy = py - iy;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = h21(ix, iy), b = h21(ix + 1, iy), c = h21(ix, iy + 1), d = h21(ix + 1, iy + 1);
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
  }
  function fbm(x, y) { let a = 0.5, s = 0; for (let i = 0; i < 5; i++) { s += a * vn(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; a *= 0.5; } return s; }
  function skyColJS(d, U, out) {
    const h = d.y;
    const mixc = (a, b, t) => [a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t];
    let c = h > 0 ? mixc(U.hor, U.top, Math.pow(Math.min(1, h * 2.4), 0.5)) : mixc(U.hor, U.gnd, Math.min(1, -h * 6));
    const sd = Math.max(0, d.x * U.sunDir.x + d.y * U.sunDir.y + d.z * U.sunDir.z);
    const g = U.glow * (0.22 * Math.pow(sd, 8) + 0.5 * Math.pow(sd, 64));
    c = [c[0] + U.sunCol.r * g, c[1] + U.sunCol.g * g, c[2] + U.sunCol.b * g];
    if (h > 0 && U.clouds > 0) {
      // tas pats debesų modelis kaip SKY_GLSL
      const k = 0.9 / (h + 0.12), qx = d.x * k, qz = d.z * k;
      const wp = fbm(qx * 0.5 + 7.3, qz * 0.5 + 2.9);
      const wx = qx + 3.1 + 1.5 * wp, wz = qz + 1.7 + 1.5 * wp;
      const n = fbm(wx, wz), n2 = fbm(wx + U.sunDir.x * 0.25, wz + U.sunDir.z * 0.25);
      const ss = (a, b, x) => { const t = N.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
      const cov = ss(0.5 - 0.25 * U.clouds, 0.72, n) * ss(0, 0.12, h) * 0.95;
      const lit = N.clamp((n - n2) * 4 + 0.55, 0, 1);
      const dim = 1 + (0.12 - 1) * U.night, sg = U.glow * (0.12 + 0.3 * lit) * Math.pow(sd, 4);
      const cl = (hc) => ((hc + (1 - hc) * 0.5) * 0.72 * (1 - lit) + 1.08 * lit) * dim;
      const cc = [cl(U.hor.r) + U.sunCol.r * sg, cl(U.hor.g) + U.sunCol.g * sg, cl(U.hor.b) + U.sunCol.b * sg];
      c = [c[0] + (cc[0] - c[0]) * cov, c[1] + (cc[1] - c[1]) * cov, c[2] + (cc[2] - c[2]) * cov];
    }
    out[0] = c[0]; out[1] = c[1]; out[2] = c[2];
    return out;
  }

  /* ================= Saulė ir paros laikas ================= */
  const D2R = Math.PI / 180;
  const MID_DOY = [17, 47, 75, 105, 135, 162, 198, 228, 258, 288, 318, 344];
  /** Saulės padėtis Lietuvoje (55° š. pl., 24° r. ilg.) pagal laikrodžio valandą (vasaros laikas IV–X). */
  function solarPos(hour, month, lat = 55) {
    const m = N.clamp(Math.round(month) || 6, 1, 12);
    if (N.Sun) { const g = N.Sun.site(N.App && N.App.p); return N.Sun.pos(MID_DOY[m - 1], hour, g.lat, g.lon); } // tikslus (sun.js)
    const dec = 23.44 * Math.sin((2 * Math.PI * (284 + MID_DOY[m - 1])) / 365) * D2R;
    const solarHour = hour - (m >= 4 && m <= 10 ? 1.4 : 0.4);
    const H = (solarHour - 12) * 15 * D2R;
    const phi = lat * D2R;
    const alt = Math.asin(N.clamp(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H), -1, 1));
    const azS = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi));
    return { alt: alt / D2R, az: (azS / D2R + 540) % 360 };
  }
  N.solarPos = solarPos;
  const smooth = (a, b, x) => { const t = N.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const SKY_PAL = {
    day: { top: '#5d8fc9', hor: '#dfe9f2', gnd: '#a59a86', hemiS: '#e4efff', hemiG: '#8d806a', sun: '#fff3e2' },
    gold: { top: '#6a8cc6', hor: '#f6c69a', gnd: '#8f7a64', hemiS: '#ffd9b8', hemiG: '#7a6650', sun: '#ff9a4e' },
    night: { top: '#0a1528', hor: '#26375a', gnd: '#1a1b1d', hemiS: '#5b78b0', hemiG: '#24262a', sun: '#a9bcff' },
  };
  /** Apšvietimo būsena pagal saulės aukštį (laipsniais). */
  function lightState(alt) {
    const night = 1 - smooth(-9, 1, alt);
    const gold = (1 - smooth(3, 22, alt)) * (1 - night);
    const pick = (k) => new T.Color(SKY_PAL.day[k]).lerp(new T.Color(SKY_PAL.gold[k]), gold).lerp(new T.Color(SKY_PAL.night[k]), night);
    return {
      night, gold,
      top: pick('top'), hor: pick('hor'), gnd: pick('gnd'), hemiS: pick('hemiS'), hemiG: pick('hemiG'), sunC: pick('sun'),
      sunI: 2.8 * smooth(-1.5, 8, alt) * (0.75 + 0.25 * smooth(10, 40, alt)),
      hemiI: 0.35 * (1 - night) + 0.42 * night,
    };
  }
  const LAMP_MODELS = { ceilingLight: 'ceil', pendant: 'ceil', floorLamp: 'floor', gardenLamp: 'out' };
  const MAX_LAMPS = 10;
  N.PHOTO_PRESETS = {
    // auto: valanda parenkama taip, kad saulė apšviestų kameros matomą pusę (tikra šiaurės kryptis nekeičiama)
    diena: { name: 'Saulėta diena', auto: 'day', month: 6 },
    saulelydis: { name: 'Auksinė valanda', auto: 'golden', month: 7 },
    vakaras: { name: 'Vakaras', hour: 22.4, month: 10 },
  };
  function halton(i, b) { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }

  /* ================= Fotorealistinio vaizdo kaupimas ================= */
  const QUAD_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  // Kadras + aplinkos užtamsinimas (SSAO) + kaupimas. Kiekvienas kadras – kiti atsitiktiniai mėginiai, todėl triukšmas išsilygina.
  const ACC_FS = `
    uniform sampler2D tColor; uniform sampler2D tDepth; uniform sampler2D tPrev;
    uniform mat4 proj; uniform mat4 invProj; uniform vec2 res; uniform float weight; uniform float frame;
    uniform float radius; uniform float strength; uniform float aoOn; uniform float dbg;
    varying vec2 vUv;
    vec3 viewPos(vec2 uv){ float d = texture2D(tDepth, uv).x; vec4 v = invProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return v.xyz / v.w; }
    float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    void main(){
      vec3 col = texture2D(tColor, vUv).rgb;
      float d = texture2D(tDepth, vUv).x;
      float ao = 1.0;
      if (aoOn > 0.5 && d < 0.99999) {
        vec2 px = 1.0 / res;
        vec3 P = viewPos(vUv);
        vec3 pr = viewPos(vUv + vec2(px.x, 0.0)) - P, pl = P - viewPos(vUv - vec2(px.x, 0.0));
        vec3 pu = viewPos(vUv + vec2(0.0, px.y)) - P, pd = P - viewPos(vUv - vec2(0.0, px.y));
        vec3 dx = abs(pr.z) < abs(pl.z) ? pr : pl;
        vec3 dy = abs(pu.z) < abs(pd.z) ? pu : pd;
        vec3 Nn = normalize(cross(dx, dy));
        if (dot(Nn, P) > 0.0) Nn = -Nn;
        float seed = hash(vUv * res + vec2(frame * 7.13, frame * 3.71));
        vec3 t1 = normalize(abs(Nn.y) < 0.9 ? cross(Nn, vec3(0.0, 1.0, 0.0)) : cross(Nn, vec3(1.0, 0.0, 0.0)));
        vec3 t2 = cross(Nn, t1);
        vec3 Pb = P + Nn * (0.004 * abs(P.z));
        float occ = 0.0;
        for (int i = 0; i < 8; i++) {
          float fi = float(i);
          float r1 = fract(seed + fi * 0.618034);
          float r2 = fract(hash(vec2(seed * 17.0, fi + frame)) + fi * 0.381966);
          float ph = 6.2831853 * r2;
          float st = sqrt(r1), ct = sqrt(1.0 - r1);
          vec3 dir = t1 * cos(ph) * st + t2 * sin(ph) * st + Nn * ct;
          float s = fract(seed * 3.7 + fi * 0.137 + frame * 0.071);
          s = mix(0.1, 1.0, s * s);
          vec3 S = Pb + dir * radius * s;
          vec4 c = proj * vec4(S, 1.0);
          vec2 suv = c.xy / c.w * 0.5 + 0.5;
          if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) continue;
          float sz = viewPos(suv).z;
          float range = smoothstep(0.0, 1.0, radius / max(1e-4, abs(P.z - sz)));
          occ += (sz >= S.z + 0.012 + 0.004 * abs(P.z) ? 1.0 : 0.0) * range;
        }
        ao = mix(1.0, pow(clamp(1.0 - occ / 8.0, 0.0, 1.0), 1.8), strength);
      }
      vec3 prev = texture2D(tPrev, vUv).rgb;
      if (dbg > 0.5) col = vec3(1.0);
      gl_FragColor = vec4(mix(prev, col * ao, weight), 1.0);
    }`;
  const FINAL_FS = `
    uniform sampler2D tAcc; uniform float vig; uniform vec2 res; uniform float sharp;
    varying vec2 vUv;
    void main(){
      vec2 px = 1.0 / res;
      vec3 c = texture2D(tAcc, vUv).rgb;
      // švelnus ryškinimas – kaupimas šiek tiek suminkština kraštus
      vec3 bl = (texture2D(tAcc, vUv + vec2(px.x, 0.0)).rgb + texture2D(tAcc, vUv - vec2(px.x, 0.0)).rgb + texture2D(tAcc, vUv + vec2(0.0, px.y)).rgb + texture2D(tAcc, vUv - vec2(0.0, px.y)).rgb) * 0.25;
      c = max(vec3(0.0), c + (c - bl) * sharp);
      vec2 q = vUv - 0.5;
      c *= 1.0 - vig * pow(length(q) * 1.35, 2.6);
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  N._photoShaders = { QUAD_VS, ACC_FS, FINAL_FS }; // video kokybės režimui (g-video.js)
  const sleep0 = () => new Promise((r) => setTimeout(r, 0));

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
      pbrHookRenderer(r, true); // a-pbr.js: ne ciklo atvaizdavimas užbaigia fonines tekstūras
      r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      r.shadowMap.enabled = true; r.localClippingEnabled = true; // K13: langai apkerpami pagal šlaitą (b-build.js clipOpeningToRoof)
      r.shadowMap.type = T.PCFSoftShadowMap;
      r.toneMapping = toneModeOf(N.View3D.toneMode); // a-tone.js: numatytasis Khronos PBR Neutral (REN-02)
      r.toneMappingExposure = 1.0;
      r.outputColorSpace = T.SRGBColorSpace;
      r.domElement.style.display = 'block';
      r.domElement.style.width = '100%';
      r.domElement.style.height = '100%';
      r.domElement.style.outline = 'none';
      r.domElement.tabIndex = 0;
      container.appendChild(r.domElement);

      const sc = (this.scene = new T.Scene());
      sc.fog = new T.Fog(SKY_HOR.clone(), 90, 520); // grafikos ratas 2: švelni horizonto migla (tolimi kaimynai, miškas susilieja su dangumi)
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
      this.daylight = { hour: 14, month: 6, north: 0 };
      this.lamps = [];
      this.lampLights = [];
      this.headLamp = new T.PointLight('#fff1dc', 0, 9, 1.6);
      sc.add(this.headLamp);

      this.root = new T.Group();
      sc.add(this.root);
      this.selGroup = new T.Group();
      sc.add(this.selGroup);

      this.cam = new T.PerspectiveCamera(42, 1, 0.1, 2500);
      this.orbit = { target: new T.Vector3(0, 1.5, 0), theta: 0.6, phi: 1.05, radius: 30, vt: 0, vp: 0 };
      this.walk = { x: 0, y: 0, level: 0, yaw: -Math.PI / 2, pitch: 0, fy: 0, keys: new Set(), lastEmit: 0, placed: false, path: null };
      // E2 (KELIONE 7): kameros tipas – 'top' (iš viršaus, orbitinė), 'third' (trečiu asmeniu – už figūrėlės), 'first' (pirmu asmeniu)
      this.camType = 'top';
      this.third = { dist: 3.2, cur: 3.2 }; // trečio asmens kameros atstumas nuo galvos (m) ir dabartinis (po susidūrimų)
      this.figColor = 'yellow';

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
      const first = this.p !== p;
      this.p = p;
      // E2: kitas projektas – figūrėlė iš ankstesnio nerodoma (atšaukimas – tas pats projektas, figūrėlė lieka)
      if (first && p && this._pid !== p.id && this.mode !== 'walk') { this.walk.placed = false; this.walk.path = null; }
      // kitas projektas vaikštant – ankstesnio namo aukštis / vieta netinka (sukrautų laiptų paieška imdavo pasenusį aukštį): perstatoma po statybos
      if (first && p && this._pid && this._pid !== p.id && this.mode === 'walk') { this.walk.path = null; this.walk.fy = 0; this.walk.level = 0; this._lastFl = null; this._replace = true; }
      this._pid = p ? p.id : null;
      if (p) {
        const d = p.daylight || {};
        const north = (p.site && p.site.north) || 0;
        const cur = this.daylight;
        if (first || d.hour !== cur.hour || d.month !== cur.month || north !== cur.north) this.setDaylight({ hour: d.hour != null ? d.hour : 14, month: d.month || 6, north });
      }
      clearTimeout(this._deb); this._debT = null;
      // pirmas projektas: scena kuriama kitame žingsnyje, kad pirma būtų nupieštas 2D planas (a-pbr.js, greitis-sablonas)
      if (!this.ctx) { if (N.View3D.syncFirstBuild) { this.rebuild(); this.fitView(); } else this._poKadro(() => { this.rebuild(); this.fitView(); }); return; }
      if (first) this._poKadro(() => this.rebuild()); else this._deb = setTimeout(() => this.rebuild(), 120);
    }
    /** Statyti sceną, kai jau parodytas kadras su užrašu „Statomas namas…“ (app.js v3Busy): statant langas užimtas ~1 s ir užrašas pasirodytų tik po to.
        Fone (requestAnimationFrame neveikia) – po 400 ms. */
    _poKadro(fn) {
      const t = this._debT = {}, go = () => { if (this._debT === t) { this._debT = null; fn(); } };
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(go, 0))); this._deb = setTimeout(go, 400);
    }
    _clearRoot() {
      const ownMats = this.ctx ? this.ctx.ownMats : [];
      // Kokybė (2026-12-21): nutekėjimas – kas šablonų ratą +64 geometrijos ir tekstūros. Dabar atlaisvinamos VISOS scenos geometrijos
      // (talpyklose laikomos bus vėl įkeltos, kai prireiks – three.js tai daro pats), nekešuotos medžiagos ir jų drobės tekstūros (užrašai).
      const seenG = new Set(), seenM = new Set();
      this.root.traverse((o) => {
        if (o.geometry && !seenG.has(o.geometry)) { seenG.add(o.geometry); o.geometry.dispose(); }
        const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
        for (const m of ms) {
          if (!m || seenM.has(m) || (m.userData && m.userData.cached)) continue;
          seenM.add(m);
          if (m.map && m.map.isCanvasTexture) m.map.dispose();
          if (o.isLine || o.isLineSegments || o.isSprite || o.isPoints) m.dispose();
        }
      });
      ownMats.forEach((m) => m.dispose());
      if (this._fade) this._fade.on.clear();
      this.root.clear();
    }
    rebuild() {
      clearTimeout(this._deb); this._debT = null;
      if (!this.p) return;
      const t0 = performance.now();
      this._clearRoot();
      try { this.ctx = buildScene(this.p, this.root); } catch (e) { console.error('3D rebuild', e); this.ctx = { pick: new Map(), ownMats: [] }; }
      try { this.wd = walkData(this.p); } catch (e) { console.error(e); this.wd = new Map(); }
      if (this._replace && this.mode === 'walk') { this._replace = false; try { this.walkStart(); } catch (e) { console.warn('walkStart', e); } }
      if (ITEM_CACHE.size > 400) ITEM_CACHE.clear();
      this._fitSun();
      safe(() => this._collectLamps(), 'šviestuvai');
      this._nightMats();
      this._updateVisibility();
      this._updateSel();
      this.buildMs = performance.now() - t0;
      this.dirty = true;
      this._ftN = 0; this._ftBest = null; // kita scena – sparta matuojama iš naujo (pasyviai)
      pbrAfterBuild(this); // a-pbr.js: šešėliuoklės kompiliuojamos dalimis
      if (this.hq && typeof scanPBR === 'function') scanPBR().then(() => { this.dirty = true; }).catch(() => { /* PBR medžiagų paruošimas neprivalomas */ }); // naujoms medžiagoms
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
      if (this.cutaway && this.mode === 'orbit' && !this.orbit.look && this.orbit.phi > 0.9) { this.orbit.phi = 0.85; this._applyOrbit(); }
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
      const cut = this.cutaway && this.mode !== 'walk' && !(this.orbit && this.orbit.look); // A16: „Viduje“ akių lygyje lubos lieka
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
          else if (ud.pick && (ud.pick.kind === 'item' || ud.pick.kind === 'opening')) vis = (hashStr(String(ud.pick.id == null ? o.uuid : ud.pick.id)) % 1000) / 1000 < prog; // be id (pvz. statybų figūros) – pagal objektą
          else if (ud.part === 'slab' || ud.part === 'floor' || ud.part === 'finish' || ud.part === 'facade') vis = prog > 0.15;
        }
        o.visible = vis; ud.viewVis = vis; // baldų LOD (d-furn lodWrite) šito nepanaikina
        if (vis && o.isInstancedMesh && o.count === 0) o.visible = false;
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
      // GRK-13 (agentas B2): kelių elementų paryškinimas (sąmatos eilutės kiekių pagrindimas) – {kind: 'many', list: [{kind, id}], color}
      if (s.kind === 'many') { const col = new T.Color(s.color || '#e8590c'); (s.list || []).slice(0, 300).forEach((x) => this._selOne(x, g, col)); return; }
      this._selOne(s, g, new T.Color('#2d7ff9'));
    }
    _selOne(s, g, col) {
      if (s.kind === 'room') {
        const r = this.p.rooms.find((x) => x.id === s.id);
        if (!r) return;
        const y = N.isOutdoor(r) && r.level === 0 ? (r.type === 'terrace' ? M(terraceTopCm(this.p, r)) : GY(this.p, ...G.centroid(r.pts))) + 0.05 : M(N.levelZ(this.p, r.level)) + 0.03;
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
      this.walk.path = null;
      if (m === 'walk') {
        if (this.camType === 'top') this.camType = 'first';
        this._plAsked = false;
        this.cam.fov = this.camType === 'third' ? 58 : 70; this.cam.near = 0.1; // (a) z-fighting: artimas planas 0,1 m (G3: kamera prie sienos ne arčiau 0,3 m)
        this.headLamp.intensity = 0.0;
        this.renderer.domElement.focus();
      } else {
        if (document.pointerLockElement === this.renderer.domElement && document.exitPointerLock) document.exitPointerLock();
        this.camType = 'top';
        if (this.orbit.look) { this.orbit.look = false; this._updateVisibility(); } // kritikas 2 (7): „Viduje“ vaizdas baigtas
        this.cam.fov = 42; this.cam.near = 0.1;
        this.headLamp.intensity = 0;
        this._applyOrbit();
      }
      this._applyLight();
      this._nightMats();
      this.cam.updateProjectionMatrix();
      this._updateVisibility();
      this.dirty = true;
    }
    setUserHeight(cm) { if (cm > 50) this.userHeight = cm; this.dirty = true; }
    walkStart(x, y, level, rid) {
      const p = this.p;
      if (!p) return;
      if (level == null) level = this.focus;
      if (!N.getLevel(p, level)) level = 0;
      let yaw = -Math.PI / 2;
      if (x == null || y == null) {
        // kritikas 4 (6): rid – pažymėtas kambarys (pvz. garažas): startas jo viduje, žiūrint į jo centrą; kitaip – didžiausias aukšto kambarys
        const all = p.rooms.filter((r) => r.level === level && !N.isOutdoor(r) && r.pts.length >= 3), one = rid && all.filter((r) => r.id === rid);
        const rooms = one && one.length ? one : all;
        // V10: be pasirinkto kambario – pradžia prie lauko durų (~0,9 m viduje), žiūrint į kambarį (ne prie laiptų, ne į sieną)
        const ent = !rid && this._entrance(level, all);
        if (ent) { x = ent.x; y = ent.y; yaw = ent.yaw; rooms.length = 0; }
        let best = null;
        for (const r of rooms) { const a = Math.abs(G.area(r.pts)); if (!best || a > best.a) best = { r, a }; }
        if (ent) { /* V10: jau parinkta prie lauko durų */ } else if (best) {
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
          if (level !== 0 && b && isFinite(b.x0)) { x = (b.x0 + b.x1) / 2; y = (b.y0 + b.y1) / 2; yaw = -Math.PI / 2; this.walk.empty = true; } // kritikas 3 (2): tuščias rūsys / aukštas – namo pėdsako viduryje (ne žemėje už namo)
          else if (d) { x = d.x; y = d.y + 150; yaw = -Math.PI / 2; }
          else { x = (b.x0 + b.x1) / 2; y = b.y1 + 300; }
        }
      }
      else {
        // kritikas 3 (5): figūrėlė pastatyta prie sienos – pradinė kryptis į kambario vidų (į centrą), ne į sieną
        const rIn = p.rooms.find((r) => r.level === level && !N.isOutdoor(r) && r.pts && r.pts.length >= 3 && G.inPoly([x, y], r.pts));
        if (rIn) {
          let c = G.centroid(rIn.pts);
          if (!G.inPoly(c, rIn.pts)) { const b = G.bbox(rIn.pts); c = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]; }
          if (Math.hypot(c[0] - x, c[1] - y) > 40) yaw = Math.atan2(c[1] - y, c[0] - x);
        }
      }
      const w = this.walk;
      [x, y] = this._collide(x, y, level);
      w.x = x; w.y = y; w.level = level; w.yaw = yaw; w.pitch = -0.05;
      w.body = yaw; w.vx = w.vy = w.spd = 0; w.turn = null; if (this.third) this.third.piv = null;
      w.fy = this._floorAt(x, y, level).y; w.tfy = null;
      w.lastEmit = 0; w.placed = true; w.path = null;
      if (this.mode !== 'walk') this.setMode('walk');
      this._emitWalk(true);
      this.dirty = true;
    }
    /** V10: lauko durys aukšte → { x, y, yaw }: taškas ~0,9 m į vidų nuo durų, žvilgsnis į to kambario centrą. */
    _entrance(level, rooms) {
      try {
        const g = N.levelGeom(this.p, level);
        const doors = g.openings.filter((at) => at.o.kind === 'door' && at.wall && at.wall.ext);
        for (const at of doors) {
          const w = at.wall, L = G.dist(w.a, w.b) || 1, u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along];
          for (const sg of [1, -1]) {
            const q = [c[0] - u[1] * sg * 90, c[1] + u[0] * sg * 90];
            const r = rooms.find((rr) => G.inPoly(q, rr.pts));
            if (!r) continue;
            let cc = G.centroid(r.pts); if (!G.inPoly(cc, r.pts)) cc = q;
            const yaw = Math.hypot(cc[0] - q[0], cc[1] - q[1]) > 60 ? Math.atan2(cc[1] - q[1], cc[0] - q[0]) : Math.atan2(q[1] - c[1], q[0] - c[0]);
            return { x: q[0], y: q[1], yaw };
          }
        }
      } catch (e) { console.warn('entrance', e); }
      return null;
    }
    _emitWalk(force) {
      const now = performance.now(), w = this.walk;
      if (!force && now - w.lastEmit < 100) return;
      w.lastEmit = now;
      if (this.opts.onWalk) { try { this.opts.onWalk(w.x, w.y, w.level, w.yaw); } catch (e) { console.error(e); } }
    }
    /** Pėdos atramos aukštis (m) taške: kaip _floorAt, bet laiptuose – pakopos paviršius (laiptuotas, ne nuožulnus). Figūros pėdoms (J8). */
    treadY(x, y, level) {
      const p = this.p, ref = this.walk ? this.walk.fy : 0;
      let best = null;
      for (const li of [level, level - 1]) {
        const wd = this.wd && this.wd.get(li);
        if (!wd || !N.getLevel(p, li)) continue;
        for (const it of wd.stairs) {
          const t = stairProgress(it, [x, y]);
          if (t == null) continue;
          if (li !== level && N.stairPartial && N.stairPartial(it)) continue;
          const part = N.stairPartial && N.stairPartial(it), z = M(N.levelZ(p, li)) + (part ? M(+it.z0 || 0) : 0), up = N.getLevel(p, li + 1);
          const rise = part ? M(+it.rise) : up ? M(N.levelZ(p, li + 1)) - z : M(N.getLevel(p, li).height + N.getLevel(p, li).slab);
          const g = N.stairGeom ? N.stairGeom(it, p) : null;
          const n = g && g.n ? g.n : Math.max(3, Math.round(rise / 0.175));
          const yy = z + (t <= 0 ? 0 : Math.min(n, Math.floor(t * n) + 1)) * (rise / n); // 3D pakopa i – atkarpoje [i/n, (i+1)/n], aukštyje (i+1)·h
          if (best == null || Math.abs(yy - ref) < Math.abs(best - ref)) best = yy; // sukrauti laiptai – arčiausia dabartiniam aukščiui
        }
      }
      if (best != null) return best;
      return this._floorAt(x, y, level).y;
    }
    /** Grindų aukštis (m) ir galimas aukšto pasikeitimas taške. */
    _floorAt(x, y, level, ref) {
      const p = this.p;
      const z = M(N.levelZ(p, level));
      const wd = this.wd && this.wd.get(level);
      // Kokybė (miesto-3): sukrautuose laiptuose (U virš U) tame pačiame plane yra ir laiptai aukštyn iš šio aukšto, ir laiptai žemyn iš
      // apatinio – imamas tas, kurio pakopa arčiausiai dabartinio aukščio (ref = w.fy), ne pirmas pasitaikęs (anksčiau nulipti nepavykdavo)
      // ref nenurodytas (paieškos, testai, padėjimas) – kaip anksčiau: pirmiausia šio aukšto laiptai (regresija: sraigtiniai / U „įstrigdavo“ 1,94 m,
      // nes buvo imamas pasenęs figūros aukštis); judant (_walkStep / _walkTry) perduodamas ref = w.fy
      if (ref == null) ref = this.walk && this.walk.level === level ? this.walk.fy : z; // kaip 8958100 (Kokybė: U ir sraigtiniai žali); pasenusį aukštį pašalina setProject (figūra perstatoma)
      let best = null;
      const take = (c) => { if (!best || (ref != null && Math.abs(c.y - ref) < Math.abs(best.y - ref))) best = c; };
      if (wd) for (const it of wd.stairs) {
        const t = stairProgress(it, [x, y]);
        if (t == null) continue;
        if (N.stairPartial && N.stairPartial(it)) { take({ y: z + M(+it.z0 || 0) + t * M(+it.rise), level }); continue; } // pusaukščio laiptai – aukštas nesikeičia
        const up = N.getLevel(p, level + 1);
        const rise = up ? M(N.levelZ(p, level + 1)) - z : M(N.getLevel(p, level).height + N.getLevel(p, level).slab);
        take(t > 0.85 && up ? { y: z + t * rise, level: level + 1 } : { y: z + t * rise, level });
      }
      const wl = this.wd && this.wd.get(level - 1);
      if (wl) for (const it of wl.stairs) {
        const t = stairProgress(it, [x, y]);
        if (t == null || (N.stairPartial && N.stairPartial(it))) continue;
        const z1 = M(N.levelZ(p, level - 1)), rise = z - z1;
        take(t < 0.75 ? { y: z1 + t * rise, level: level - 1 } : { y: z1 + t * rise, level });
      }
      if (best) return best;
      if (level === 0 && wd) {
        const inside = wd.loops.some((lp) => G.inPoly([x, y], lp)) || wd.rooms.some((r) => G.inPoly([x, y], r.pts));
        // e1228: durų angoje (sienos storyje) – namo grindys, ne žemė: šlaite su išėjimu iš rūsio žemė po namu nuleista iki −3,2 m, ir figūra ant slenksčio
        // įkrisdavo į duobę; prieš duris – laipteliai (≤ 90 cm), jei iki žemės ≥ 55 cm (kitaip slenkstis neperžengiamas)
        let sill = null;
        if (!inside) for (const h of wd.heads || []) { const d = G.proj(h.a, h.b, [x, y]).d - h.r; if (d < 1) return { y: z, level }; if (d < 90 && (sill == null || d < sill)) sill = d; }
        if (!inside) {
          const zr = p.rooms.find((r) => r.level === 0 && N.isOutdoor(r) && G.inPoly([x, y], r.pts));
          if (zr && (zr.type === 'terrace')) return { y: M(terraceTopCm(p, zr)), level };
          const gy = GY(p, x, y);
          return { y: sill != null && z - gy >= 0.55 && z - gy < 1.5 ? z - (z - gy) * (sill / 90) : gy, level };
        }
      }
      if (N.Arch && N.Arch.floorAtCm) { const fo = N.Arch.floorAtCm(p, level, x, y); if (fo) return { y: z + M(fo), level }; } // pusės aukšto lygiai ir pakopos (p-architektura.js)
      return { y: z, level };
    }
    _collide(x, y, level) {
      const wd = this.wd && this.wd.get(level);
      if (!wd) return [x, y];
      const R = 28; // G3: akys / kamera ~0,3 m nuo sienos (28 cm – kad praeitų ir 60 cm durys)
      for (let k = 0; k < 3; k++) {
        for (const b of wd.boxes || []) { const q = boxPush(b, x, y, 20); if (q) { x = q[0]; y = q[1]; } }
        for (const s of wd.segs) {
          if (s.door && this._openDoors && this._openDoors.has(s.door)) continue;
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
    /** Ar judėjimo klavišas laikomas: paspaustas dabar arba trumpas paspaudimas (≤ 0,25 s) dar „tęsiasi“ – U6: trumpi paspaudimai irgi duoda žingsnį. */
    _key(code) { const w = this.walk; return w.keys.has(code) || (w.tap && w.tap[code] > 0); }
    /** (e) Judėjimas kaip GTA/RDR: greitis su inercija (pagreitis / stabdymas), trečiu asmeniu – kryptis pagal kamerą, kūnas sklandžiai
        sukasi į judėjimo kryptį; pirmu asmeniu – kūnas = žvilgsnis. w.vx, w.vy (cm/s), w.spd, w.body – figūrai (e2-figura.js). */
    _walkStep(dt) {
      const w = this.walk, K = (c) => this._key(c);
      let f = 0, s = 0;
      if (K('KeyW') || K('ArrowUp')) f += 1;
      if (K('KeyS') || K('ArrowDown')) f -= 1;
      if (K('KeyD')) s += 1;
      if (K('KeyA')) s -= 1;
      if (this._walkIn) { const g = this._walkIn(dt, f, s); f = g[0]; s = g[1]; } // ĖJIMAS: pultelis, apsisukimas vietoje (e4-ejimas-valdymas.js)
      if (K('ArrowLeft')) w.yaw -= 1.8 * dt;
      if (K('ArrowRight')) w.yaw += 1.8 * dt;
      let moved = K('ArrowLeft') || K('ArrowRight');
      const third = this.camType === 'third';
      if (w.vx == null) { w.vx = 0; w.vy = 0; w.spd = 0; }
      if (w.body == null) w.body = w.yaw;
      const lv0 = w.level, x0 = w.x, y0 = w.y;
      let intent = null; // norima kryptis (klavišai) – kūnas sukasi į ją, ne į nuslydimą palei sieną (kitaip kūnas → kamera → kryptis „nuplaukia“)
      if (f || s) {
        w.path = null; // klavišai nutraukia „spustelėk ir eik“
        const run = w.keys.has('ShiftLeft') || w.keys.has('ShiftRight');
        const L = Math.hypot(f, s), gt = this._walkGait ? this._walkGait(run, L) : null, vmax = gt ? gt.v : run ? 400 : 150; // ĖJIMAS: lėtas / ėjimas / risnojimas / bėgimas
        const fx = Math.cos(w.yaw), fy = Math.sin(w.yaw), rx = -fy, ry = fx; // dešinė (plano y žemyn)
        const tx = ((fx * f + rx * s) / L) * vmax, ty = ((fy * f + ry * s) / L) * vmax;
        // pagreitis: ~0,2 s iki ėjimo greičio, ~0,35 s iki bėgimo; staigus apsisukimas – greičiau (stabdymas + pagreitis)
        const acc = (gt ? gt.a : run ? 1100 : 800) * dt, dvx = tx - w.vx, dvy = ty - w.vy, dl = Math.hypot(dvx, dvy);
        if (dl <= acc) { w.vx = tx; w.vy = ty; } else { w.vx += (dvx / dl) * acc; w.vy += (dvy / dl) * acc; }
        w.lastIn = performance.now(); intent = Math.atan2(ty, tx);
      } else if (w.spd > 0.5) {
        const dec = (w.dec || 700) * dt, v = Math.hypot(w.vx, w.vy), k = v > dec ? (v - dec) / v : 0; // ~0,2 s sustojimas (nebe „įkalta“)
        w.vx *= k; w.vy *= k;
      } else { w.vx = 0; w.vy = 0; }
      if (Math.hypot(w.vx, w.vy) > 0.5) {
        const ex = w.x, ey = w.y;
        this._walkTry(w.x + w.vx * dt, w.y + w.vy * dt);
        // atsitrenkus į sieną greitis lieka tik palei sieną (nebūna „įsibėgėjimo į sieną“)
        if (dt > 0) { const gx = (w.x - ex) / dt, gy = (w.y - ey) / dt; if (Math.hypot(gx, gy) < Math.hypot(w.vx, w.vy) * 0.98) { w.vx = gx; w.vy = gy; } }
        moved = true;
      } else if (w.path) moved = this._pathStep(dt) || moved;
      w.spd = dt > 0 ? Math.hypot(w.x - x0, w.y - y0) / dt : 0;
      // kūno kryptis: trečiu asmeniu – į judėjimo kryptį (sklandžiai), pirmu – kaip žvilgsnis
      if (third) {
        if (w.spd > 15) {
          const mv = intent != null ? intent : Math.atan2(w.y - y0, w.x - x0);
          let da = mv - w.body; da = Math.atan2(Math.sin(da), Math.cos(da));
          w.body += da * (1 - Math.exp(-dt * (w.spd > 250 ? 7 : 10)));
          moved = true;
        }
      } else w.body = w.yaw;
      const tf = w.tfy != null ? w.tfy : this._floorAt(w.x, w.y, w.level, w.fy).y;
      if (Math.abs(tf - w.fy) > 0.001) { w.fy += (tf - w.fy) * Math.min(1, dt * 12); moved = true; }
      else w.fy = tf;
      if (w.level > lv0) { this._stairTop(false, !!(f || s)); w.topChk = 3; } // einant (klavišai) – nesukama dar laiptuose (kitaip įeinama į angos kraštą) // J5: užlipus – žvilgsnis į laisvą pusę, ne į sieną
      else if (w.topChk && !w.turn) { // J5: dar kartą – nulipus nuo paskutinės pakopos (iš tikros vietos), jei priekyje vis tiek siena
        w.topChk -= dt;
        if (w.topChk <= 0 || w.level !== lv0) w.topChk = 0;
        else if (!this._onStairs(w.x, w.y, w.level - 1)) { if (!w.path && (f || s || w.topAuto)) { w.topChk = 0; w.topAuto = false; this._stairTop(true); } } // sustojus pačiam – kamera nesukama
        else if (!(f || s) && !w.path && w.topO && Math.hypot(w.topO[0] - w.x, w.topO[1] - w.y) > 20) { w.path = [w.topO.slice()]; w.topAuto = true; } // sustota paskutinėse pakopose – užlipama iki aikštelės (ne stovima angoje)
      }
      if (w.turn) { // J5: švelnus pasukimas (≈ 0,6 s); pajudinus pelę – nutraukiamas
        let da = w.turn.to - w.yaw; da = Math.atan2(Math.sin(da), Math.cos(da));
        w.turn.left -= dt; // modelio laiku – ir lėtuose kadruose pasisuka iki galo
        if (Math.abs(da) < 0.01 || w.turn.left <= 0) { if (w.turn.left <= 0) w.yaw = w.turn.to; w.turn = null; }
        else { w.yaw += da * (1 - Math.exp(-dt * 6)); moved = true; }
      }
      // (e) trečiu asmeniu: einant kamera pamažu grįžta už nugaros (jei pele nesukta ~1,2 s ir einama ne link kameros)
      if (third && w.spd > 60 && performance.now() - (w.lookT || 0) > 1200) {
        let da = w.body - w.yaw; da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) < 2.2) { w.yaw += da * (1 - Math.exp(-dt * 1.3)); moved = true; }
      }
      if (w.tap) for (const k in w.tap) if (w.tap[k] > 0) w.tap[k] -= dt; // trumpo paspaudimo „likutis“ – modelio laiku (ir lėtuose kadruose)
      this._stuckCheck(dt, f || s);
      if (moved) this._emitWalk(false);
      return moved;
    }
    /** J5: laiptų viršuje – jei priekyje < 1,2 m laisvos vietos, žvilgsnis sklandžiai pasukamas į laisviausią kryptį (arčiausiai dabartinės). */
    _stairTop(here, dry) {
      const w = this.walk, R = 26;
      // vertinama nuo laiptų viršutinio galo (ne nuo vietos, kur pasikeitė aukštas – ji dar laiptuose)
      let o = [w.x, w.y];
      const wl = this.wd && this.wd.get(w.level - 1);
      const st = wl && wl.stairs.find((it) => stairProgress(it, [w.x, w.y]) != null);
      const sp = st && N.stairWorldPath ? N.stairWorldPath(st) : here ? w.topSp : null;
      if (!here) w.topSp = sp;
      if (sp && sp.length >= 2) {
        // ~0,5 m už paskutinės pakopos (aikštelėje), kad šoninės angos kraštinės netrukdytų vertinti krypčių
        const e = sp[sp.length - 1], q = sp[sp.length - 2], L = Math.hypot(e[0] - q[0], e[1] - q[1]) || 1, o2 = [e[0] + ((e[0] - q[0]) / L) * 50, e[1] + ((e[1] - q[1]) / L) * 50];
        o = this._clearPath(e, o2, w.level, 20) ? o2 : e;
      }
      if (here) o = [w.x, w.y]; else w.topO = o;
      const free = (a, d) => this._clearPath(o, [o[0] + Math.cos(a) * d, o[1] + Math.sin(a) * d], w.level, R);
      const reach = (a) => { let d = 0; while (d < 320 && free(a, d + 20)) d += 20; return d; };
      if (dry || reach(w.yaw) >= (here ? 280 : 200)) return; // nulipus – priekyje turi likti ≥ 2,8 m (einama toliau)
      // laisviausia kryptis (iki 3,2 m), mažesnis posūkis – geriau
      let best = null;
      // atgal laiptais žemyn nesukama (anga – ne laisva vieta)
      const back = sp && sp.length >= 2 ? Math.atan2(sp[sp.length - 2][1] - o[1], sp[sp.length - 2][0] - o[0]) : null;
      for (let i = -8; i < 8; i++) {
        const a = w.yaw + i * (Math.PI / 8);
        if (back != null && Math.cos(a - back) > 0.4) continue;
        const r = reach(a), sc = r - 25 * Math.abs(i);
        if (r >= 120 && (!best || sc > best.sc)) best = { a, sc };
      }
      if (best) w.turn = { to: best.a, left: 0.9 };
    }
    /** J3: įstrigimas – stovima sienoje, ore (aukštesnio aukšto ne grindyse) ar ilgai neina pirmyn nors spaudžiama → automatiškai ištraukiama. */
    _stuckCheck(dt, input) {
      const w = this.walk, now = performance.now();
      if (now - (w.chkT || 0) < 250) return;
      w.chkT = now;
      const bad = this.walkBad();
      if (input) {
        const m = w.st0 ? Math.hypot(w.x - w.st0[0], w.y - w.st0[1]) : 99;
        if (!w.st0 || m > 25) { w.st0 = [w.x, w.y]; w.stT = now; }
      } else { w.st0 = null; }
      const jammed = input && w.st0 && now - w.stT > 2500 && this._onStairs(w.x, w.y, w.level); // laiptuose tarp turėklų
      if (bad || jammed) { w.badN = (w.badN || 0) + 1; if (w.badN >= 3) { w.badN = 0; w.st0 = null; this.walkFree(true); } }
      else w.badN = 0;
    }
    /** J3: ar figūrėlė netinkamoje vietoje: sienoje, ore (aukšte ne virš grindų / laiptų / terasos) – grąžina priežastį arba ''. */
    walkBad() {
      const w = this.walk, p = this.p;
      if (!p || !w.placed) return '';
      const c = this._collide(w.x, w.y, w.level);
      if (Math.hypot(c[0] - w.x, c[1] - w.y) > 8) return 'wall';
      if (w.level !== 0 && !this._insideAt(w.x, w.y, w.level) && !this._onStairs(w.x, w.y, w.level)) {
        const out = p.rooms.some((r) => r.level === w.level && N.isOutdoor(r) && r.pts && G.inPoly([w.x, w.y], r.pts));
        const empty = !p.rooms.some((r) => r.level === w.level && !N.isOutdoor(r));
        if (!out && !empty) return 'air';
      }
      return '';
    }
    /** J3 „Ištrauk mane“: artimiausia laisva grindų vieta (ne sienoje, ne laiptuose), kryptis išlaikoma. auto – iš _stuckCheck. */
    walkFree(auto) {
      const w = this.walk, p = this.p;
      if (!p || !w.placed) return false;
      const R = 30, li = w.level;
      const ok = (x, y) => {
        const c = this._collide(x, y, li);
        if (Math.hypot(c[0] - x, c[1] - y) > 0.5) return false;
        if (this._onStairs(x, y, li)) return false;
        return li === 0 ? true : this._insideAt(x, y, li) || p.rooms.some((r) => r.level === li && N.isOutdoor(r) && r.pts && G.inPoly([x, y], r.pts));
      };
      let got = null;
      for (let r = R; r <= 1500 && !got; r += 15) {
        const n = Math.max(8, Math.round((2 * Math.PI * r) / 30));
        for (let i = 0; i < n; i++) { const a = w.yaw + Math.PI + (i * 2 * Math.PI) / n, x = w.x + Math.cos(a) * r, y = w.y + Math.sin(a) * r; if (ok(x, y)) { got = [x, y]; break; } }
      }
      if (!got) { this.walkStart(undefined, undefined, li); return true; }
      w.x = got[0]; w.y = got[1]; w.vx = w.vy = 0; w.path = null; w.tfy = null;
      w.fy = this._floorAt(w.x, w.y, li).y;
      if (this.third) this.third.piv = null;
      this._emitWalk(true);
      this.dirty = true;
      if (this.opts.onFreed) { try { this.opts.onFreed(!!auto); } catch (e) { console.error(e); } }
      return true;
    }
    /** Vienas žingsnis į (nx, ny): slysta palei sienas (_collide), per aukšto laiptelio (> 60 cm) neleidžia. Grąžina, ar pajudėjo. */
    _walkTry(nx, ny) {
      const w = this.walk;
      [nx, ny] = this._collide(nx, ny, w.level);
      // V1: joks stūmimas (pvz. iš baldo prie sienos) negali perkelti per sienos ašį
      const wd = this.wd && this.wd.get(w.level);
      if (wd && wd.segs.some((sg) => !(sg.door && this._openDoors && this._openDoors.has(sg.door)) && segDist([w.x, w.y], [nx, ny], sg.a, sg.b) < 0.5)) return false;
      const fl = this._floorAt(nx, ny, w.level, w.fy);
      if (fl.y - w.fy >= 0.6) return false;
      if (w.path && fl.level !== w.level) return false; // V3: maršrutu į kitą aukštą neužlipama netyčia
      const d = Math.hypot(nx - w.x, ny - w.y);
      w.x = nx; w.y = ny; w.level = fl.level; w.tfy = fl.y;
      return d > 0.05;
    }
    /** E2: „spustelėk ir eik“ – figūrėlė eina maršruto taškais (pro duris), sukasi eigos kryptimi; įstrigus – sustoja. */
    _pathStep(dt) {
      const w = this.walk, q = w.path[0];
      const dx = q[0] - w.x, dy = q[1] - w.y, d = Math.hypot(dx, dy);
      if (d < 6) { w.path.shift(); if (!w.path.length) w.path = null; return true; }
      let da = Math.atan2(dy, dx) - w.yaw;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      w.yaw += da * Math.min(1, dt * (this.camType === 'first' ? 4 : 7));
      const st = Math.min(d, 150 * dt), x0 = w.x, y0 = w.y;
      this._walkTry(w.x + (dx / d) * st, w.y + (dy / d) * st);
      const got = Math.hypot(w.x - x0, w.y - y0);
      w.stuck = got < st * 0.25 ? (w.stuck || 0) + dt : 0;
      if (w.stuck > 0.5) { w.path = null; w.stuck = 0; }
      return true;
    }
    /** Ar atkarpa a→b (cm) praeina pro sienas su atstumu R (durų tarpai – laisvi). */
    _clearPath(a, b, level, R) {
      const wd = this.wd && this.wd.get(level);
      if (!wd) return true;
      const x0 = Math.min(a[0], b[0]) - 80, x1 = Math.max(a[0], b[0]) + 80, y0 = Math.min(a[1], b[1]) - 80, y1 = Math.max(a[1], b[1]) + 80;
      for (const s of wd.segs) {
        if (Math.max(s.a[0], s.b[0]) < x0 || Math.min(s.a[0], s.b[0]) > x1 || Math.max(s.a[1], s.b[1]) < y0 || Math.min(s.a[1], s.b[1]) > y1) continue;
        if (s.door && this._openDoors && this._openDoors.has(s.door)) continue;
        if (segDist(a, b, s.a, s.b) < s.r + R) return false;
      }
      if (!this._noBox) for (const bx of wd.boxes || []) if (boxHit(bx, a, b, Math.min(R, 20) - 2)) return false;
      if (this._routing) for (const bx of wd.sboxes || []) if (boxHit(bx, a, b, 4)) return false;
      return true;
    }
    /** Maršrutas nuo figūrėlės iki taško (cm): tiesiai, o jei kelią pastoja siena – per durų taškus (Dijkstra). */
    _route(to) {
      const w = this.walk, li = w.level, R = 24;
      const from = [w.x, w.y];
      this._routing = !this._onStairs(w.x, w.y, li); // jau ant laiptų – laiptai ne kliūtis
      try { return this._routeIn(to, li, R, from); } finally { this._routing = false; }
    }
    _routeIn(to, li, R, from) {
      if (this._clearPath(from, to, li, R)) return [to];
      const wd = this.wd && this.wd.get(li);
      if (!wd || (!wd.doors.length && !(wd.boxes || []).length)) return [to];
      const nodes = [from, to], pair = [null, null];
      wd.doors.forEach((d, i) => { if (d.hw * 2 >= 2 * R + 8) d.p.forEach((q) => { nodes.push(q); pair.push(i); }); });
      // V4: baldų kampai (už kliūties ribos) – maršrutas aplenkia baldus
      for (const bx of wd.boxes || []) for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const lx = sx * (bx.hw + 26), ly = sy * (bx.hd + 26), q = [bx.c[0] + lx * bx.u[0] - ly * bx.u[1], bx.c[1] + lx * bx.u[1] + ly * bx.u[0]];
        const cq = this._collide(q[0], q[1], li);
        if (Math.hypot(cq[0] - q[0], cq[1] - q[1]) < 1) { nodes.push(q); pair.push(null); }
      }
      const n = nodes.length, dist = new Array(n).fill(Infinity), prev = new Array(n).fill(-1), done = new Array(n).fill(false);
      const edge = (i, j) => (pair[i] != null && pair[i] === pair[j]) || this._clearPath(nodes[i], nodes[j], li, R);
      dist[0] = 0;
      for (;;) {
        let u = -1;
        for (let i = 0; i < n; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
        if (u < 0 || u === 1) break;
        done[u] = true;
        for (let v = 0; v < n; v++) {
          if (done[v] || v === u) continue;
          const c = dist[u] + G.dist(nodes[u], nodes[v]);
          if (c < dist[v] && edge(u, v)) { dist[v] = c; prev[v] = u; }
        }
      }
      if (prev[1] < 0) return this._gridRoute(from, to, li, R) || [to];
      const out = [];
      for (let v = 1; v > 0; v = prev[v]) out.unshift(nodes[v]);
      return out;
    }
    /** Kokybė (5): kai durų / baldų kampų grafas kelio neranda (aplink sienos kampą be durų, laiptus, kelis baldus) – A* 15 cm tinkleliu
        per tą patį _clearPath (sienos, durų tarpai, baldai, laiptai), tada kelias ištiesinamas. Tikslas baldo viduje – artimiausias laisvas taškas. */
    _gridRoute(from, to, li, R) {
      const S = 15, rs = (this.p.rooms || []).filter((r) => r.level === li && r.pts && r.pts.length >= 3);
      if (!rs.length) return null;
      const bb = G.bbox(rs.flatMap((r) => r.pts).concat([from, to]));
      const x0 = bb.x0 - 150, y0 = bb.y0 - 150, nx = Math.ceil((bb.x1 + 150 - x0) / S) + 1, ny = Math.ceil((bb.y1 + 150 - y0) / S) + 1;
      if (nx * ny > 200000) return null;
      const memo = new Int8Array(nx * ny); // 0 – nežinoma, 1 – laisva, 2 – užimta
      const pt = (k) => [x0 + (k % nx) * S, y0 + Math.floor(k / nx) * S];
      const free = (k) => { if (!memo[k]) { const q = pt(k); memo[k] = this._clearPath(q, q, li, R) ? 1 : 2; } return memo[k] === 1; };
      const cell = (q) => N.clamp(Math.round((q[1] - y0) / S), 0, ny - 1) * nx + N.clamp(Math.round((q[0] - x0) / S), 0, nx - 1);
      const near = (q, maxR) => { // artimiausias laisvas langelis (žiedais)
        const c0 = cell(q), cx = c0 % nx, cy = Math.floor(c0 / nx);
        for (let r = 0; r <= maxR; r++) {
          let best = -1, bd = Infinity;
          for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
            const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= nx || y >= ny) continue;
            const k = y * nx + x, q2 = pt(k), d = Math.hypot(q2[0] - q[0], q2[1] - q[1]);
            if (d < bd && free(k)) { bd = d; best = k; }
          }
          if (best >= 0) return best;
        }
        return -1;
      };
      const s0 = near(from, 4), g0 = near(to, 12);
      if (s0 < 0 || g0 < 0) return null;
      const gp = pt(g0), H = (k) => { const q = pt(k); return Math.hypot(q[0] - gp[0], q[1] - gp[1]); };
      const gs = new Float32Array(nx * ny).fill(Infinity), par = new Int32Array(nx * ny).fill(-1), closed = new Uint8Array(nx * ny);
      const heap = []; // [f, k]
      const push = (f, k) => { heap.push([f, k]); let i = heap.length - 1; while (i > 0) { const pI = (i - 1) >> 1; if (heap[pI][0] <= heap[i][0]) break; [heap[pI], heap[i]] = [heap[i], heap[pI]]; i = pI; } };
      const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
      gs[s0] = 0; push(H(s0), s0);
      const NB = [[1, 0, S], [-1, 0, S], [0, 1, S], [0, -1, S], [1, 1, S * 1.414], [1, -1, S * 1.414], [-1, 1, S * 1.414], [-1, -1, S * 1.414]];
      let found = false, it = 0;
      while (heap.length && it++ < 120000) {
        const [, k] = pop();
        if (closed[k]) continue;
        if (k === g0) { found = true; break; }
        closed[k] = 1;
        const kx = k % nx, ky = Math.floor(k / nx);
        for (const [dx, dy, c] of NB) {
          const x = kx + dx, y = ky + dy; if (x < 0 || y < 0 || x >= nx || y >= ny) continue;
          const k2 = y * nx + x; if (closed[k2] || !free(k2)) continue;
          if (dx && dy && (!free(ky * nx + x) || !free(y * nx + kx))) continue; // įstrižai – ne per kampą
          const g2 = gs[k] + c; if (g2 < gs[k2]) { gs[k2] = g2; par[k2] = k; push(g2 + H(k2), k2); }
        }
      }
      if (!found) return null;
      const cells = []; for (let k = g0; k >= 0; k = par[k]) { cells.unshift(pt(k)); if (k === s0) break; }
      // ištiesinimas: nuo inkaro – kuo toliau matomu tašku
      const end = this._clearPath(gp, to, li, R) ? to : gp, raw = cells.concat([end]), out = [];
      let a = from, i = 0;
      while (i < raw.length - 1) {
        let j = raw.length - 1;
        while (j > i + 1 && !this._clearPath(a, raw[j], li, R - 2)) j--;
        out.push(raw[j]); a = raw[j]; i = j;
      }
      return out.length ? out : [end];
    }
    /** Eiti į plano tašką (cm) dabartiniame aukšte. */
    walkTo(x, y) {
      if (this.mode !== 'walk' || !this.p) return null;
      const w = this.walk;
      const to = this._collide(x, y, w.level);
      w.path = this._route(to);
      w.stuck = 0;
      this.dirty = true;
      return w.path.slice();
    }
    /** E2: pirmu ar trečiu asmeniu spustelėjus grindis (ar žemę) – figūrėlė nueina ten; spustelėjus sieną ar daiktą – sustoja priešais. */
    _walkClick(e) {
      const h = this._ray(e, true);
      if (!h) return;
      // N2: spustelėta slaptų durų maskuotė (lentyna ir pan.) arti – atidaroma / uždaroma
      for (let o = h.object; o && o !== this.root; o = o.parent) {
        const pv = o.userData && o.userData.doorPivot;
        if (pv && pv.secret && this.ctx && this.ctx._doors && h.distance < 3) { const d = this.ctx._doors.find((q) => q.o === o); if (d) { d.force = d.cur > 0.5 ? 0 : 1; this.dirty = true; return; } }
      }
      const p = h.point.clone();
      let up = 1;
      if (h.face) { const nn = h.face.normal.clone().transformDirection(h.object.matrixWorld); up = nn.y; }
      let x = p.x * 100, y = p.z * 100;
      if (up < 0.7) { // siena ar daikto šonas – sustojama ~45 cm prieš jį (kameros pusėje)
        const c = this.cam.position, dx = c.x * 100 - x, dy = c.z * 100 - y, L = Math.hypot(dx, dy) || 1;
        x += (dx / L) * 45; y += (dy / L) * 45;
      }
      this.walkTo(x, y);
    }
    /** Vaikštant – kameros padėtis. Trečiu asmeniu (J2, d): sekimo taškas (galva) seka su vėlavimu, kamera atsitraukia iki norimo atstumo,
        bet ne per sienas, durų sąramas, lubas ir stogą (susiduriant pritraukiama iškart, atsitraukiama pamažu); pirmu asmeniu – akys + lengvas
        žingsnio siūbavimas. Grąžina true, jei kamera dar juda link tikslo (reikia kito kadro). */
    _applyWalkCam() {
      const w = this.walk;
      const H = this.userHeight / 100;
      const dt = N.clamp(this._dt || 0.016, 0.001, 0.1);
      // lubos ribojamos tik stovint ant aukšto grindų (ne laiptuose – ten kylama į kitą aukštą)
      const flat = !this._onStairs(w.x, w.y, w.level);
      const inside = flat && this._insideAt(w.x, w.y, w.level);
      const L = N.getLevel(this.p, w.level) || { height: 280 };
      const ceil = inside ? M(N.levelZ(this.p, w.level) + L.height) : Infinity;
      const c = this.cam;
      let busy = false;
      if (this.camType === 'third') {
        const t3 = this.third;
        const head = new T.Vector3(M(w.x), Math.min(w.fy + H * 0.88, ceil - 0.15), M(w.y));
        // sekimo taškas: horizontaliai beveik iškart (figūra neišbėga iš kadro), vertikaliai lėčiau (laiptai – be trūkčiojimo)
        if (!t3.piv || t3.piv.distanceTo(head) > 3) { t3.piv = head.clone(); t3.yaw = w.yaw; } // perkelta – kamera iškart už nugaros
        const kh = 1 - Math.exp(-dt * 18), kv = 1 - Math.exp(-dt * 7);
        t3.piv.x += (head.x - t3.piv.x) * kh; t3.piv.z += (head.z - t3.piv.z) * kh; t3.piv.y += (head.y - t3.piv.y) * kv;
        if (t3.piv.distanceTo(head) > 0.004) busy = true;
        const piv = t3.piv;
        // kamera šiek tiek per petį (dešinėje), kad figūra neuždengtų vaizdo centro
        const el0 = N.clamp(0.3 - w.pitch, -0.15, 1.3);
        const want = t3.dist;
        // FABLE-A (K3): kameros posūkis seka veikėjo posūkį ribotu kampiniu greičiu (≤ 6 rad/s ir ≤ 30 cm lanko per kadrą) –
        // staigiai pasisukus (maršruto posūkis, 0,37 rad per kadrą) kamera nebešoka 0,6–0,9 m per kadrą
        if (t3.yaw == null || !Number.isFinite(t3.yaw)) t3.yaw = w.yaw;
        let yawDir = 0; const yaw0 = t3.yaw, off0 = t3.off ? { dy: t3.off.dy, de: t3.off.de } : null; // kadro pradžia (žr. „posūkis atšaukiamas“)
        { let dq = w.yaw - t3.yaw; dq -= Math.round(dq / (2 * Math.PI)) * 2 * Math.PI;
          yawDir = Math.abs(dq) > 0.03 ? Math.sign(dq) : 0;
          // einant maršrutu (spustelėk ir eik) – ≤ 6 rad/s ir ≤ 18 cm lanko per kadrą; valdant pačiam (pelė, klavišai) – iki 14 rad/s
          // P (ĖJIMAS, pasukami U): ir valdant pačiam – ≤ 35 cm lanko per kadrą (toli atitolusi kamera, 3,2 m, posūkis 90° / 180°
          // laiptų posūkyje ar perkėlus veikėją: 14 rad/s × 1/30 s = 1,5 m per kadrą); arti (≤ 1 m) – kaip anksčiau
          const mx = w.path ? Math.min(6 * dt, 0.18 / Math.max(t3.cur || 0, 0.5)) : Math.min(14 * dt, 0.35 / Math.max(t3.cur || 0, 0.5));
          t3.yaw = w.yaw - dq + N.clamp(dq * (1 - Math.exp(-dt * 20)), -mx, mx); if (Math.abs(dq) > 0.002) busy = true;
          // P (ĖJIMAS, pasukami U): sukantis į sieną (laiptinė) kamera pirma pritraukiama, paskui sukama – posūkis mažinamas, jei naujoje
          // kryptyje laisva < dabartinis atstumas − 0,3 m (kitaip vienu kadru: lankas + „jau sienoje“ pritraukimas 0,6–0,7 m)
          if (yawDir && (t3.cur || 0) > 0.6) {
            const y0 = w.yaw - dq, e = N.clamp(el0 + ((t3.off && t3.off.de) || 0), -0.15, 1.35), dyo = (t3.off && t3.off.dy) || 0;
            let step = t3.yaw - y0;
            for (let k = 0; k < 4 && Math.abs(step) > 0.005; k++) {
              const a = y0 + step + dyo, c0 = y0 + step, sh0 = t3.sh || 0, dv = new T.Vector3(-Math.cos(a) * Math.cos(e), Math.sin(e), -Math.sin(a) * Math.cos(e));
              let fr = this._thirdFree(piv, dv, t3.cur, w.level);
              if (Math.abs(sh0) > 0.01 && fr >= t3.cur - 0.3) fr = Math.min(fr, this._thirdFree(piv.clone().add(new T.Vector3(-Math.sin(c0) * sh0, 0, Math.cos(c0) * sh0)), dv, t3.cur, w.level)); // ir nuo peties taško
              if (fr >= t3.cur - 0.3) break;
              if (k === 3) { step = 0; t3.pull = true; } else step *= 0.5; // ir 1/8 posūkio – į sieną: šį kadrą tik pritraukiama
            }
            t3.yaw = y0 + step;
          } }
        let cy = t3.yaw;
        const mk = (dy, de) => { const e = N.clamp(el0 + de, -0.15, 1.35), a = cy + dy; return new T.Vector3(-Math.cos(a) * Math.cos(e), Math.sin(e), -Math.sin(a) * Math.cos(e)); };
        // (d) kaip GTA: jei už nugaros ankšta (< 1,2 m), kamera „nuslysta“ į šoną ar aukščiau, kur laisviau (sklandžiai, t3.off)
        let best = { dy: 0, de: 0, ok: this._thirdFree(piv, mk(0, 0), want, w.level) };
        if (best.ok < Math.min(1.2, want)) {
          for (const [dy, de] of [[0.4, 0], [-0.4, 0], [0, 0.45], [0.8, 0], [-0.8, 0], [0.45, 0.35], [-0.45, 0.35], [1.2, 0.2], [-1.2, 0.2]]) {
            const ok = this._thirdFree(piv, mk(dy, de), want, w.level), sc = ok - 0.35 * Math.abs(dy) - 0.2 * de;
            if (sc > best.ok - 0.35 * Math.abs(best.dy) - 0.2 * best.de + 0.15) best = { dy, de, ok };
          }
        }
        t3.off = t3.off || { dy: 0, de: 0 };
        const ko = 1 - Math.exp(-dt * 5);
        { const mo = 0.2 / Math.max(t3.cur || 0, 0.5); // FABLE-A (K3): ≤ 20 cm lanko per kadrą, kad ir koks kadro laikas
          t3.off.dy += N.clamp((best.dy - t3.off.dy) * ko, -mo, mo); t3.off.de += N.clamp((best.de - t3.off.de) * ko, -mo, mo); }
        if (Math.abs(best.dy - t3.off.dy) + Math.abs(best.de - t3.off.de) > 0.01) busy = true;
        let dir = mk(t3.off.dy, t3.off.de);
        // kritikas 31: laisvas atstumas – mažesnis iš dviejų: nuo galvos ir nuo peties taško (kamera per petį)
        // FABLE-A (K3): peties poslinkis iškart apribojamas laisva vieta šone – kitaip peties taškas atsidurdavo sienoje, laisvas atstumas
        // tapdavo 0 ir kamera per vieną kadrą šokdavo 2–3 m prie galvos (o po to atgal: 1 ↔ 3 persijungimai)
        const sh = w.shoulder || 1, rgt = new T.Vector3(-Math.sin(cy) * sh, 0, Math.cos(cy) * sh);
        const shFree = this._thirdFree(piv, rgt, 0.45, w.level), shMax = Math.max(0, Math.min(0.38, shFree - 0.08));
        if (t3.sh != null && Math.abs(t3.sh) > shMax) t3.sh = Math.sign(t3.sh) * shMax;
        let pivSh = null;
        const freeNow = () => { const s0 = t3.sh || 0; pivSh = Math.abs(s0) > 0.01 ? piv.clone().add(new T.Vector3(-Math.sin(cy) * s0, 0, Math.cos(cy) * s0)) : null; return Math.min(this._thirdFree(piv, dir, want, w.level), pivSh ? this._thirdFree(pivSh, dir, want, w.level) : Infinity); };
        let ok = freeNow();
        // e1228 (BAIGTA 18): pasisukus kampas staiga užstoja kamerą (laisva > 0,3 m mažiau nei dabartinis atstumas) – šio kadro posūkis atšaukiamas,
        // kamera pirma pritraukiama (t3.pull), sukama kitą kadrą; kitaip vienu kadru lankas + pritraukimas > 0,5 m
        if (yawDir && off0 && ok < t3.cur - 0.3) {
          const k1 = { cy, dir, ok, dy: t3.off.dy, de: t3.off.de, pivSh };
          cy = t3.yaw = yaw0; t3.off.dy = off0.dy; t3.off.de = off0.de; dir = mk(off0.dy, off0.de); ok = freeNow();
          if (ok > k1.ok + 0.1) t3.pull = busy = true;
          else { cy = t3.yaw = k1.cy; t3.off.dy = k1.dy; t3.off.de = k1.de; dir = k1.dir; ok = k1.ok; pivSh = k1.pivSh; } // kliūtis ne dėl posūkio
        }
        // kritikas 31 (kamera): kampas pastebimas iš anksto (kryptys ±0,2 rad) – pritraukiama ne greičiau kaip 10 m/s, atgal – lėtai (~0,6 s);
        // tik jei kamera jau būtų sienoje (daugiau nei 5 cm už laisvo atstumo) – iškart iki laisvo
        const pa = pivSh || piv, okA = Math.min(ok, this._thirdFree(pa, mk(t3.off.dy + 0.2, t3.off.de), want, w.level) + 0.15, this._thirdFree(pa, mk(t3.off.dy - 0.2, t3.off.de), want, w.level) + 0.15);
        // FABLE-A (K3): kliūtis pastebima ir pagal veikėjo judėjimą – laisvas atstumas ten, kur galva bus už 5–80 cm kelio
        // (praėjus duris sąrama staiga atsiduria tarp kameros ir galvos: laisvas atstumas 3,2 → 0,75 m per vieną kadrą).
        // Leidžiama atsarga 3 m kiekvienam kelio metrui (einant 1,5 m/s kamera spėja pritraukti 10 m/s) – pritraukiama tolygiai iš anksto.
        let okF = okA;
        // kamerai sukantis aplink veikėją – kliūtis sukimosi kryptimi pastebima anksčiau (0,45 ir 0,8 rad priekyje)
        if (yawDir) for (const [da, al] of [[0.45, 0.3], [0.8, 0.7]]) okF = Math.min(okF, this._thirdFree(pa, mk(t3.off.dy + yawDir * da, t3.off.de), want, w.level) + al);
        { const hp = t3.hp, mvx = hp ? head.x - hp[0] : 0, mvz = hp ? head.z - hp[1] : 0, ml = Math.hypot(mvx, mvz);
          t3.hp = [head.x, head.z];
          if (ml > 0.004 && ml < 0.5) for (const fd of [0.05, 0.1, 0.2, 0.35, 0.55, 0.8]) {
            if (3 * fd >= t3.cur) break; // toliau – atsarga didesnė už dabartinį atstumą (nieko nekeistų)
            for (const q of pivSh ? [piv, pivSh] : [piv]) { // ir nuo galvos, ir nuo peties taško (kaip tikrasis laisvas atstumas)
              const fut = q.clone(); fut.x += (mvx / ml) * fd; fut.z += (mvz / ml) * fd;
              okF = Math.min(okF, this._thirdFree(fut, dir, want, w.level, true) + 3 * fd); // tik sienos, sąramos ir aukšti baldai (be stogo spindulio – pigiau)
            }
          } }
        // pritraukiama ≤ 10 m/s ir ≤ 24 cm per kadrą, atgal ≤ 2 m/s ir ≤ 12 cm per kadrą (ribos – per kadrą, ne tik per sekundę)
        if (t3.pull) { okF = Math.min(okF, t3.cur - Math.min(10 * dt, 0.24)); t3.pull = false; }
        if (okF < t3.cur) { t3.cur = Math.max(okF, t3.cur - Math.min(10 * dt, 0.24)); if (t3.cur > ok + 0.05) t3.cur = Math.max(ok, t3.cur - 0.42); busy = true; } // P: „jau sienoje“ – ≤ 0,42 + 0,24 m per kadrą (ne iškart 0,6–0,8 m: galva prie sienos laiptų viršuje)
        else { t3.cur = Math.min(okF, t3.cur + Math.min(2 * dt, 0.12)); if (okF - t3.cur > 0.01) busy = true; } // atgal lėtai (~2 m/s)
        // ankštai – vaizdas iš viršaus (t3.fpk, 52f1bed logika: tolygiai pagal laisvą atstumą – be 1↔3 perjunginėjimo)
        t3.fpk = t3.fpk || 0;
        // FABLE-A (K3, kritikas 31): į ankštą vaizdą tik po 0,2 s ankštumo (iškart – kai vietos < 45 cm), atgal – tik po 0,4 s laisvės
        if (ok < 0.95) { t3.tT = (t3.tT || 0) + dt; t3.fT = 0; } else { t3.fT = (t3.fT || 0) + dt; t3.tT = 0; }
        if (!t3.tight && (t3.tT >= 0.2 || ok < 0.45)) t3.tight = true;
        else if (t3.tight && t3.fT >= 0.4) t3.tight = false;
        if (t3.tight && ok < 0.95) t3.fpHold = N.clamp((0.95 - ok) / 0.4, 0, 1);
        const fpWant = t3.tight ? (t3.fpHold || 0) : 0;
        { const mf = 0.16 / Math.max(t3.fpk > 0.02 ? t3.fpDist || 1 : Math.max(t3.fpDist || 1, t3.cur + 0.5), 0.16); // fpk = 0 – fpDist pasenęs (paskutinis ankštas vaizdas), imamas ne mažesnis už dabartinį atstumą
          // ≤ ~30 cm kameros kelio per kadrą pereinant į ankštą vaizdą ir atgal
          t3.fpk += N.clamp((fpWant - t3.fpk) * (1 - Math.exp(-dt * (fpWant > t3.fpk ? 16 : 5))), -mf, mf); }
        if (Math.abs(fpWant - t3.fpk) < 0.004) t3.fpk = fpWant; else busy = true;
        t3.fp = t3.fp ? t3.fpk > 0.3 : t3.fpk > 0.6; // histerezė – be 1↔3 blaškymosi
        // per petį: kamera ir taikinys pastumti į šoną (w.shoulder: 1 – dešinė, −1 – kairė; Q – sukeisti), ne per sieną
        t3.sh = t3.sh == null ? 0 : t3.sh;
        const shWant = shMax * N.clamp(t3.cur / 1.2, 0, 1) * sh;
        t3.sh += (shWant - t3.sh) * (1 - Math.exp(-dt * 6)); if (Math.abs(shWant - t3.sh) > 0.003) busy = true;
        const shV = new T.Vector3(-Math.sin(cy), 0, Math.cos(cy)).multiplyScalar(t3.sh);
        // kamera nuo pastumto (per petį) taško: jei taip atsitrenktų į sieną – priartinama (kitaip ji atsidurtų už sienos)
        let pivS = piv.clone().add(shV), okS = Math.abs(t3.sh) > 0.01 ? this._thirdFree(pivS, dir, t3.cur, w.level) : t3.cur;
        // FABLE-A (K3): jei nuo peties taško kelias užstotas, o nuo galvos laisvas – atsisakoma peties poslinkio (≤ 38 cm), o ne šokama 2–3 m prie galvos
        if (okS < t3.cur - 0.05 && Math.abs(t3.sh) > 0.01) { const o0 = this._thirdFree(piv, dir, t3.cur, w.level); if (o0 > okS) { t3.sh = 0; shV.set(0, 0, 0); pivS = piv.clone(); okS = o0; } }
        c.position.copy(pivS).addScaledVector(dir, Math.min(t3.cur, okS));
        // FABLE-A (K3): pritraukta visai prie galvos (< 42 cm) kamera kyla virš jos, o ne lenda į galvą – pereinant į ankštą vaizdą
        // (ir grįžtant) nebelieka trumpo „pirmo asmens“ kadro (1 ↔ 3 persijungimai)
        { const hd = Math.hypot(c.position.x - head.x, c.position.z - head.z); if (hd < 0.42) c.position.y = Math.max(c.position.y, head.y + Math.sqrt(0.42 * 0.42 - hd * hd)); }
        // vertikaliai: name – tarp grindų ir lubų, lauke – virš žemės
        const ci = flat && this._insideAt(c.position.x * 100, c.position.z * 100, w.level);
        const ceilC = M(N.levelZ(this.p, w.level) + L.height);
        if (ci) c.position.y = N.clamp(c.position.y, M(N.levelZ(this.p, w.level)) + 0.25, ceilC - 0.3);
        else if (w.level === 0) c.position.y = Math.max(c.position.y, GY(this.p, c.position.x * 100, c.position.z * 100) + 0.3);
        // labai arti (figūrėlė prie sienos) – žiūrima pro figūrėlę į priekį (ji tada permatoma, e2-figura.js)
        const near = N.clamp(1 - t3.cur / 0.6, 0, 1) * (1 - N.clamp(t3.fpk * 2, 0, 1));
        // pritraukta kamera (durys, siauras holas) – žiūrima žemiau (į krūtinę), kad kadre liktų visas veikėjas, ne tik galva
        let tgt = piv.clone().addScaledVector(shV, 0.6); tgt.y -= 0.5 * N.clamp(1 - t3.cur / 1.8, 0, 1);
        if (near > 0) tgt = tgt.add(new T.Vector3(Math.cos(w.yaw), -0.25, Math.sin(w.yaw)).multiplyScalar(near * 1.5 + 0.01));
        if (t3.fpk > 0) { // ankštai (BAIGTA 3: veikėjas visada matomas) – kamera sklandžiai pakyla virš galvos ir šiek tiek už nugaros, žiūri žemyn į veikėją
          const fx = Math.cos(w.yaw), fz = Math.sin(w.yaw);
          let bk = 0.25; if (!this._clearPath([w.x, w.y], [w.x - fx * 40, w.y - fz * 40], w.level, 12)) bk = 0.05;
          const top = Math.min(w.fy + H + 0.55, (Number.isFinite(ceil) ? ceil : w.fy + H + 0.8) - 0.12);
          const over = new T.Vector3(M(w.x) - fx * bk, top, M(w.y) - fz * bk);
          const look = new T.Vector3(M(w.x) + fx * 0.6, w.fy + 0.55, M(w.y) + fz * 0.6);
          const k = t3.fpk * t3.fpk * (3 - 2 * t3.fpk);
          t3.fpDist = c.position.distanceTo(over);
          c.position.lerp(over, k); tgt.lerp(look, k);
        }
        c.lookAt(tgt);
        // bėgant – platesnis matymo kampas (greičio pojūtis), sklandžiai
        const fovW = 58 + 8 * N.clamp(((w.spd || 0) - 160) / 200, 0, 1) * (1 - t3.fpk);
        if (Math.abs(c.fov - fovW) > 0.05) { c.fov += (fovW - c.fov) * (1 - Math.exp(-dt * 4)); c.updateProjectionMatrix(); busy = true; }
      } else {
        // žingsnio siūbavimas: tik einant, ~1,5 cm (nekelia supimo)
        const sp = N.clamp((w.spd || 0) / 150, 0, 1.6);
        w.bob = (w.bob || 0) + dt * (sp > 0.05 ? 2 * Math.PI * (1.7 + sp * 0.6) : 0);
        const bob = sp > 0.05 ? Math.sin(w.bob * 2) * 0.008 * Math.min(1, sp) : 0;
        const eye = Math.min(w.fy + H * 0.93 + bob, ceil - 0.12);
        c.position.set(M(w.x), eye, M(w.y));
        const cp = Math.cos(w.pitch);
        c.lookAt(c.position.x + Math.cos(w.yaw) * cp, eye + Math.sin(w.pitch), c.position.z + Math.sin(w.yaw) * cp);
      }
      this.headLamp.position.copy(c.position);
      return busy;
    }
    /** V8: durys ėjimo režime – atsidaro priėjus (≤ 1,3 m), užsidaro nuėjus; E – atidaryti / uždaryti artimiausias (laikoma, kol nuspręsta kitaip). */
    _doorsTick(dt) {
      const ctx = this.ctx;
      if (!ctx) return;
      if (!ctx._doors) {
        ctx._doors = [];
        this.root.traverse((o) => {
          // A (apdaila-3d2.js): sukama knygų lentyna – userData.secretLeaf, vaikas pv sukasi apie vyrių ašį (pv.userData.sign)
          if (o.userData.secretLeaf && o.children[0] && !o.children[0].userData.doorPivot) { const pv = o.children[0]; pv.userData.doorPivot = { base: pv.rotation.y, dir: pv.userData.sign || 1, secret: o.userData.secretLeaf.id }; }
        });
        this.root.traverse((o) => { if (o.userData.doorPivot) { o.updateMatrixWorld(true); const p = new T.Vector3(); o.getWorldPosition(p); ctx._doors.push({ o, p, cur: 0, force: null }); } });
      }
      const walk = this.mode === 'walk' && this.walk.placed, w = this.walk;
      let moved = false, nearSec = null;
      for (const d of ctx._doors) {
        const near = walk && Math.abs(d.p.y - w.fy) < 1.5 && Math.hypot(d.p.x * 100 - w.x, d.p.z * 100 - w.y) < 130;
        const sec = d.o.userData.doorPivot.secret;
        if (sec && near && d.cur < 0.5 && d.force !== 1) nearSec = sec;
        const want = !walk ? 0 : d.force != null ? d.force : near && !sec ? 1 : 0; // slaptos – tik E / „Atidaryti“
        if (sec) { this._openDoors = this._openDoors || new Set(); if (d.cur > 0.6) this._openDoors.add(sec); else this._openDoors.delete(sec); }
        if (Math.abs(want - d.cur) < 1e-3) continue;
        d.cur += Math.sign(want - d.cur) * Math.min(Math.abs(want - d.cur), dt * 2.2);
        const e = d.cur * d.cur * (3 - 2 * d.cur), pv = d.o.userData.doorPivot;
        d.o.rotation.y = pv.base + pv.dir * e * 1.45 * (1 - Math.min(1, Math.abs(pv.base) / 1.45));
        moved = true;
      }
      if (nearSec !== (this._nearSec || null)) { this._nearSec = nearSec; if (this.opts.onNear) { try { this.opts.onNear(nearSec ? 'secret' : null); } catch (e) { console.error(e); } } } // N2: „E – atidaryti“
      if (moved) this.dirty = true;
      else if (this._doorsMoved) this._shDirty = true; // judėjimas baigtas – šešėliai perpiešiami vieną kartą
      this._doorsMoved = moved;
    }
    /** Durų varčios vidurys plane (cm) – kad „į kurias žiūrima“ būtų pagal varčią, ne vyrius. */
    _doorMid(d) { if (!d.mid) { const c = new T.Box3().setFromObject(d.o).getCenter(new T.Vector3()); d.mid = [c.x * 100, c.z * 100]; } return d.mid; }
    doorToggle() {
      const ctx = this.ctx, w = this.walk;
      if (!ctx || !ctx._doors || this.mode !== 'walk') return false;
      // N2: pirmiausia – slaptos durys, kurių užuomina rodoma („E – atidaryti“), tada bet kurios slaptos šalia, tik tada artimiausios paprastos
      //   (vyrių taškas – ne varčios vidurys, todėl „artimiausios“ dažnai būdavo kitos durys)
      //   Sprintas A: tarp lygių – tos, į kurias žiūrima (varčios vidurio kryptis vs žvilgsnis; už nugaros – tik jei nieko priekyje)
      const rank = (d) => { const sec = d.o.userData.doorPivot && d.o.userData.doorPivot.secret; return sec && sec === this._nearSec ? 0 : 1; };
      const mid = (d) => this._doorMid(d);
      const score = (d) => { const m = mid(d), dx = m[0] - w.x, dy = m[1] - w.y, L = Math.hypot(dx, dy) || 1, cos = (dx * Math.cos(w.yaw) + dy * Math.sin(w.yaw)) / L; return L + 220 * (1 - cos); };
      let best = null;
      for (const d of ctx._doors) { const dd = Math.hypot(mid(d)[0] - w.x, mid(d)[1] - w.y), rk = rank(d), sc = score(d); if (Math.abs(d.p.y - w.fy) < 1.5 && dd < 220 && (!best || rk < best.rk || (rk === best.rk && sc < best.sc))) best = { d, dd, rk, sc }; }
      if (!best) return false;
      best.d.force = best.d.cur > 0.5 ? 0 : 1;
      this.dirty = true;
      return true;
    }
    /** (d) Trečiu asmeniu: kas ~0,1 s spinduliai kamera → galva / krūtinė. Užstojantis baldas (atskiras daiktas) tampa permatomas,
        užstojus sienai ar perdangai (sujungta geometrija) – _figOcc: figūros aura rodoma per sienas (e2-figura.js). */
    _occFade(now) {
      const fd = (this._fade = this._fade || { on: new Map(), mats: new Map(), t: 0 });
      const off = () => { for (const [o, m] of fd.on) o.material = m; fd.on.clear(); this._figOcc = false; };
      if (this.mode !== 'walk' || this.camType !== 'third' || !this.walk.placed) { if (fd.on.size || this._figOcc) { off(); this.dirty = true; } return; }
      if (now - fd.t < 100) return;
      fd.t = now;
      const w = this.walk, c = this.cam.position, rc = (this._rcO = this._rcO || new T.Raycaster());
      const H = this.userHeight / 100, want = new Set();
      let blocked = 0;
      for (const hh of [0.9, 0.55]) {
        const P = new T.Vector3(M(w.x), w.fy + H * hh, M(w.y)), d = P.clone().sub(c), L = d.length();
        if (L < 0.35) continue;
        rc.set(c, d.multiplyScalar(1 / L)); rc.far = L - 0.25;
        let hit = false;
        for (const h of rc.intersectObjects(this.root.children, true)) {
          let o = h.object, vis = true, item = null;
          while (o && o !== this.root) { if (!o.visible) { vis = false; break; } if (!item && ((o.userData.pick && o.userData.pick.kind === 'item') || (o.parent === this.root && o.userData.part === 'opening'))) item = o; o = o.parent; } // baldas ar durys / langas (atskiras objektas)
          if (!vis || h.object.isLine || h.object.isLineSegments || h.object.isPoints) continue;
          const m = h.object.material;
          if (m && m.transparent && m.opacity < 0.6 && !fd.on.has(h.object)) continue;
          if (item) { item.traverse((q) => { if (q.isMesh) want.add(q); }); continue; }
          hit = true; break;
        }
        if (hit) blocked++;
      }
      // N4 (Kokybė: 13 % – figūrą ankštose vietose dengia spintos): kamera pačiame balde (spindulys iš vidaus jo paviršių „nemato“) –
      // permatomas ir tas baldas (daikto ribos su 10 cm atsarga)
      if (!this._itemBoxes || this._itemBoxes.ctx !== this.ctx) {
        const list = [];
        for (const o of this.root.children) { const pk = o.userData && o.userData.pick; if (pk && (pk.kind === 'item' || (o.userData.part === 'opening'))) { const b = new T.Box3().setFromObject(o); if (!b.isEmpty()) list.push({ o, b: b.expandByScalar(0.1) }); } }
        this._itemBoxes = { ctx: this.ctx, list };
      }
      for (const it of this._itemBoxes.list) if (it.o.visible && it.b.containsPoint(c)) it.o.traverse((q) => { if (q.isMesh) want.add(q); });
      const occ = blocked > 0;
      let ch = occ !== !!this._figOcc;
      this._figOcc = occ;
      for (const [o, m] of fd.on) if (!want.has(o)) { o.material = m; fd.on.delete(o); ch = true; }
      for (const o of want) {
        if (fd.on.has(o) || Array.isArray(o.material) || !o.material) continue;
        const m0 = o.material;
        let fm = fd.mats.get(m0);
        if (!fm) { fm = m0.clone(); fm.transparent = true; fm.opacity = 0.22; fm.depthWrite = false; fm.userData.cached = true; fd.mats.set(m0, fm); }
        fd.on.set(o, m0); o.material = fm; ch = true;
      }
      if (ch) this.dirty = true;
    }
    /** Ar plano taškas (cm) – ant laiptų (šio aukšto ar iš apačios kylančių). */
    _onStairs(x, y, level) {
      for (const li of [level, level - 1]) {
        const wd = this.wd && this.wd.get(li);
        if (wd && wd.stairs.some((it) => stairProgress(it, [x, y]) != null)) return true;
      }
      return false;
    }
    /** Ar plano taškas (cm) – namo viduje (aukšto kontūre ar kambaryje). */
    _insideAt(x, y, level) {
      const wd = this.wd && this.wd.get(level);
      if (!wd) return false;
      return wd.loops.some((lp) => G.inPoly([x, y], lp)) || wd.rooms.some((r) => !N.isOutdoor(r) && G.inPoly([x, y], r.pts));
    }
    /** Trečio asmens kamera: kiek toli (m) nuo galvos kryptimi dir galima atsitraukti, nepereinant sienų (aukšto atkarpos) ir stogo. */
    _thirdFree(head, dir, want, level, noRoof) {
      const R = 22, steps = Math.max(4, Math.ceil(want / 0.05));
      const hx = head.x * 100, hz = head.z * 100;
      const L = Math.hypot(dir.x, dir.z);
      let best = want;
      if (L > 1e-4) {
        const end = [hx + dir.x * want * 100, hz + dir.z * want * 100];
        const wd = this.wd && this.wd.get(level);
        if (wd) {
          const x0 = Math.min(hx, end[0]) - 60, x1 = Math.max(hx, end[0]) + 60, y0 = Math.min(hz, end[1]) - 60, y1 = Math.max(hz, end[1]) + 60;
          const segs = wd.segs.filter((s) => !(Math.max(s.a[0], s.b[0]) < x0 || Math.min(s.a[0], s.b[0]) > x1 || Math.max(s.a[1], s.b[1]) < y0 || Math.min(s.a[1], s.b[1]) > y1));
          // žingsnis 5 cm < sienos storis + 2R – sienos „peršokti“ negalima
          const heads = (wd.heads || []).filter((s) => !(Math.max(s.a[0], s.b[0]) < x0 || Math.min(s.a[0], s.b[0]) > x1 || Math.max(s.a[1], s.b[1]) < y0 || Math.min(s.a[1], s.b[1]) > y1));
          const fl = M(N.levelZ(this.p, level)), tall = (wd.boxes || []).filter((bx) => bx.top > 120 && !(Math.max(bx.c[0] + bx.hw + bx.hd, 0) < x0 || bx.c[0] - bx.hw - bx.hd > x1 || bx.c[1] + bx.hw + bx.hd < y0 || bx.c[1] - bx.hw - bx.hd > y1));
          for (let i = 1; i <= steps && (segs.length || heads.length || tall.length); i++) {
            const t = (want * i) / steps, q = [hx + dir.x * t * 100, hz + dir.z * t * 100], qy = head.y + dir.y * t;
            // J2: pro duris – tik žemiau sąramos (su 0,25 m atsarga), aukščiau – siena virš durų
            if (segs.some((s) => G.proj(s.a, s.b, q).d < s.r + R) || heads.some((s) => qy > s.z - 0.25 && G.proj(s.a, s.b, q).d < s.r + R)) { best = (want * (i - 1)) / steps; break; }
            // aukšti baldai (spintos, dušo kabina): kamera į juos nelenda (taškas balde žemiau jo viršaus)
            if (tall.some((bx) => qy < fl + bx.top / 100 + 0.1 && boxHit(bx, q, q, 12))) { best = (want * (i - 1)) / steps; break; }
          }
        }
      }
      // stogas ir perdangos – spindulys nuo galvos iki kameros
      const roof = this._roofMeshes();
      if (!noRoof && roof.length && best > 0.3) {
        const rc = (this._rc3 = this._rc3 || new T.Raycaster());
        rc.set(head, dir.clone().normalize()); rc.far = best + 0.3;
        const h = rc.intersectObjects(roof, false).find((x) => x.object.visible !== false);
        if (h) best = Math.max(0, h.distance - 0.3);
      }
      return Math.max(0, best);
    }
    _roofMeshes() {
      if (this._roofM && this._roofM.ctx === this.ctx) return this._roofM.list;
      const list = [];
      for (const o of this.root.children) {
        const ud = o.userData;
        if (ud.stage === 'roof' || ud.part === 'roof' || ud.part === 'exproof' || ud.part === 'slab' || ud.part === 'ceil') o.traverse((m) => { if (m.isMesh) list.push(m); });
      }
      this._roofM = { ctx: this.ctx, list };
      return list;
    }

    /* ---------- E2: kameros tipai, sklandūs perėjimai, išsaugoti vaizdai ---------- */
    /** 'top' – iš viršaus (orbitinė), 'third' – trečiu asmeniu (už figūrėlės), 'first' – pirmu asmeniu. Veikia lauke ir viduje. */
    setCamType(t, o = {}) {
      if (!['top', 'third', 'first'].includes(t)) return this.camType;
      const w = this.walk;
      const same = t === this.camType && (t === 'top') === (this.mode !== 'walk');
      if (same && t === 'top' && this.orbit.look) { // kritikas 2 (7): iš „Viduje“ akių lygio – atgal į vaizdą iš viršaus
        if (o.tween !== false) this._twStart(o.dur || 0.6);
        this.fitView();
        if (this.opts.onCamType) { try { this.opts.onCamType(this.camType); } catch (e) { console.error(e); } }
        return t;
      }
      if (same) return t;
      if (o.tween !== false) this._twStart(o.dur || 0.6);
      if (t === 'top') {
        const wasWalk = this.mode === 'walk';
        this.setMode('orbit');
        if (wasWalk && w.placed && o.center !== false) {
          const ob = this.orbit;
          ob.target.set(M(w.x), w.fy + 1, M(w.y));
          ob.theta = Math.atan2(-Math.cos(w.yaw), -Math.sin(w.yaw)); // žiūrima ta pačia kryptimi kaip figūrėlė
          ob.phi = 0.78; ob.radius = N.clamp(ob.radius, 9, 30);
          this._applyOrbit();
        }
      } else {
        const prev = this.camType;
        this.camType = t;
        if (this.mode !== 'walk') {
          this.setMode('walk');
          if (!w.placed || o.fresh || w.level !== this.focus) this.walkStart(o.x, o.y, o.level != null ? o.level : this.focus);
          else { [w.x, w.y] = this._collide(w.x, w.y, w.level); w.tfy = null; this._emitWalk(true); }
        } else if (prev !== t) {
          this.cam.fov = t === 'third' ? 58 : 70;
          this.cam.updateProjectionMatrix();
        }
        if (t === 'third') { this.third.cur = this.third.dist; this.third.piv = null; w.body = w.yaw; }
        this._applyWalkCam();
      }
      this.dirty = true;
      if (this.opts.onCamType) { try { this.opts.onCamType(this.camType); } catch (e) { console.error(e); } }
      return this.camType;
    }
    /** Sklandus kameros perėjimas: nuo dabartinės padėties iki naujos per dur s (be šuolių). */
    _twStart(dur) {
      if (!this.cam) return;
      this._tw = { p: this.cam.position.clone(), q: this.cam.quaternion.clone(), fov: this.cam.fov, t0: performance.now(), dur: dur * 1000 };
    }
    _twApply(now) {
      const tw = this._tw, c = this.cam;
      if (tw.fov1 == null) tw.fov1 = c.fov;
      const k = N.clamp((now - tw.t0) / tw.dur, 0, 1);
      const e = k * k * (3 - 2 * k);
      c.fov = tw.fov + (tw.fov1 - tw.fov) * e;
      c.updateProjectionMatrix();
      if (k >= 1) { this._tw = null; this.dirty = true; return; } // N3: paskutinis perėjimo kadras nupiešiamas (lėtame kompiuteryje nelieka tarpinio vaizdo)
      const q = c.quaternion.clone();
      c.position.lerpVectors(tw.p, c.position.clone(), e);
      c.quaternion.slerpQuaternions(tw.q, q, e);
      this.dirty = true;
    }
    /** Dabartinis vaizdas projektui (p.views): { name, type, pos: [x, y, h], target: [x, y, h], level } – plano cm, h – aukštis cm. */
    viewState(name) {
      const c = this.cam, w = this.walk;
      const cm = (v) => Math.round(v * 100);
      let tg;
      if (this.mode !== 'walk') tg = this.orbit.target;
      else if (this.camType === 'third') tg = new T.Vector3(M(w.x), w.fy + (this.userHeight / 100) * 0.88, M(w.y));
      else { const cp = Math.cos(w.pitch); tg = c.position.clone().add(new T.Vector3(Math.cos(w.yaw) * cp, Math.sin(w.pitch), Math.sin(w.yaw) * cp)); }
      const v = { name: name || '', type: this.camType, pos: [cm(c.position.x), cm(c.position.z), cm(c.position.y)], target: [cm(tg.x), cm(tg.z), cm(tg.y)] };
      if (this.mode === 'walk') v.level = w.level;
      return v;
    }
    /** Grįžti į išsaugotą vaizdą (sklandžiai). */
    goView(v) {
      if (!v || !Array.isArray(v.pos) || !Array.isArray(v.target)) return false;
      const P = new T.Vector3(M(v.pos[0]), M(v.pos[2]), M(v.pos[1])), Tg = new T.Vector3(M(v.target[0]), M(v.target[2]), M(v.target[1]));
      const type = ['top', 'third', 'first'].includes(v.type) ? v.type : 'top';
      if (type === 'top') {
        this._twStart(0.8);
        if (this.mode === 'walk') this.setCamType('top', { tween: false, center: false });
        this._lookOff();
        const o = this.orbit, d = P.clone().sub(Tg), r = d.length() || 10;
        o.target.copy(Tg); o.radius = r; o.phi = Math.acos(N.clamp(d.y / r, -1, 1)); o.theta = Math.atan2(d.x, d.z);
        this._applyOrbit();
      } else {
        const w = this.walk;
        const lv = v.level != null && N.getLevel(this.p, v.level) ? v.level : 0;
        const fx = type === 'third' ? Tg.x : P.x, fz = type === 'third' ? Tg.z : P.z;
        this._twStart(0.8);
        this.camType = type;
        if (this.mode !== 'walk') this.setMode('walk');
        else { this.cam.fov = type === 'third' ? 58 : 70; this.cam.updateProjectionMatrix(); }
        const dx = Tg.x - P.x, dy = Tg.y - P.y, dz = Tg.z - P.z;
        [w.x, w.y] = this._collide(fx * 100, fz * 100, lv);
        w.level = lv; w.yaw = Math.atan2(dz, dx); w.path = null; w.placed = true;
        const hd = Math.hypot(dx, dz);
        if (type === 'third') { const d = Math.hypot(dx, dy, dz); w.pitch = 0.3 - Math.atan2(-dy, hd); this.third.dist = N.clamp(d, 1.2, 8); this.third.cur = this.third.dist; }
        else w.pitch = N.clamp(Math.atan2(dy, hd), -1.2, 1.2);
        w.fy = this._floorAt(w.x, w.y, lv).y; w.tfy = null;
        this._applyWalkCam();
        this._emitWalk(true);
      }
      this.dirty = true;
      if (this.opts.onCamType) { try { this.opts.onCamType(this.camType); } catch (e) { console.error(e); } }
      return true;
    }

    /* ---------- Orbitinė kamera ---------- */
    _applyOrbit() {
      const o = this.orbit;
      o.phi = N.clamp(o.phi, 0.08, 1.52);
      o.radius = N.clamp(o.radius, o.look ? 0.4 : 2, 400);
      const sp = Math.sin(o.phi);
      this.cam.position.set(o.target.x + o.radius * sp * Math.sin(o.theta), o.target.y + o.radius * Math.cos(o.phi), o.target.z + o.radius * sp * Math.cos(o.theta));
      this.cam.lookAt(o.target);
    }
    fitView() {
      if (this.mode === 'walk') return;
      this._lookOff();
      const p = this.p;
      // tuščias projektas – rodome visą sklypą 3/4 kampu iš viršaus
      if (p && p.site && !p.rooms.some((r) => !N.isOutdoor(r) && r.pts.length >= 3)) {
        const s = p.site;
        const o = this.orbit;
        o.target.set(M(s.x + s.w / 2), 0, M(s.y + s.d / 2));
        o.theta = 0.62; o.phi = 0.92;
        const R = Math.hypot(M(s.w), M(s.d)) / 2;
        const fov = (this.cam.fov * Math.PI) / 180;
        const asp = Math.max(0.5, this.cam.aspect);
        o.radius = (R / Math.sin(fov / 2)) * (asp < 1 ? 1 / asp : 1) * 0.82;
        this._applyOrbit();
        this.dirty = true;
        return;
      }
      const b = this._bbox();
      const top = p ? Math.max(0, ...p.levels.map((l) => l.idx)) : 0;
      const H = p ? M(N.levelZ(p, top) + (N.getLevel(p, top) || { height: 280 }).height) + 2.5 : 6;
      const cx = M((b.x0 + b.x1) / 2), cz = M((b.y0 + b.y1) / 2);
      const R = Math.max(4, Math.hypot(M(b.w), M(b.h), H) / 2);
      const o = this.orbit;
      o.target.set(cx, Math.min(H * 0.35, 3), cz);
      o.theta = 0.62; o.phi = 1.08;
      // kritikas 2 (16): atvertas 2D langelis – kadruojama pagal likusią matomą 3D dalį (setFrame)
      const fs = this._fsOn(), kh = fs ? N.clamp(fs.h / fs.H, 0.22, 1) : 1; // kritikas 4: namas telpa laisvoje dalyje ir žemame ekrane (anksčiau ≥ 0,5 – 2D langelis dengė namo kampą)
      const fov = 2 * Math.atan(Math.tan((this.cam.fov * Math.PI) / 360) * kh);
      const asp = Math.max(fs ? 0.25 : 0.5, fs ? fs.w / Math.max(1, fs.h) : this.cam.aspect);
      o.radius = (R / Math.sin(fov / 2)) * (asp < 1 ? 1 / asp : 1) * 0.95;
      this._applyOrbit();
      this._fitPose = this._pose(); // kritikas 4: pasikeitus 2D langeliui (setFrame) kamera perkadruojama, jei vartotojas jos nejudino
      this.dirty = true;
    }
    _pose() { const o = this.orbit; return o && o.target ? [o.target.x, o.target.y, o.target.z, o.theta, o.phi, o.radius].map((v) => +(+v).toFixed(3)).join(',') : ''; }
    /** Ekrano taškas → NDC be 2D langelio poslinkio (raycast'ai sutampa su tuo, kas matoma ekrane). */
    _ndc(cx, cy, r) {
      const v = new T.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
      const fs = this._fsOn();
      if (fs) { v.x -= (2 * fs.dx) / fs.W; v.y += (2 * fs.dy) / fs.H; }
      return v;
    }
    /** Kritikas 2 (16): laisva 3D dalis šalia 2D langelio – { dx, dy } (vaizdo centro poslinkis, px; + į dešinę / žemyn),
        { w, h } (laisvos dalies dydis), W, H – 3D drobės dydis (CSS px). null – be poslinkio. Taikoma tik orbitinei kamerai. */
    setFrame(f) {
      const ok = f && isFinite(f.dx) && isFinite(f.dy) && (Math.abs(f.dx) >= 1 || Math.abs(f.dy) >= 1);
      const nf = ok ? { dx: Math.round(f.dx), dy: Math.round(f.dy), w: Math.max(1, f.w), h: Math.max(1, f.h) } : null;
      const same = JSON.stringify(nf) === JSON.stringify(this._fs || null);
      this._fs = nf;
      if (!same) {
        this.dirty = true;
        // kritikas 4: 2D langelis atvertas / suskleistas / pakeistas, ekranas pakeistas – namas perkadruojamas, jei kamera tebėra „pritaikyta“
        if (this.mode === 'orbit' && !this.orbit.look && this._fitPose && this._fitPose === this._pose()) this.fitView();
      }
      return !same;
    }
    frame() { return this._fs ? Object.assign({}, this._fs) : null; }
    _fsOn() {
      const f = this._fs;
      if (!f || this.mode === 'walk' || this._busy) return null;
      const el = this.renderer && this.renderer.domElement, R = el && el.getBoundingClientRect();
      if (!R || !R.width || !R.height) return null;
      return { dx: f.dx, dy: f.dy, w: f.w, h: f.h, W: R.width, H: R.height };
    }
    /** Kritikas 2 (7): „Viduje“ – kamera kambaryje akių lygyje (orbitinė, tempiant – apsidairoma vietoje, ratukas – žengti pirmyn / atgal).
        r – kambarys, eye – akių aukštis virš grindų, cm (figūrėlės ūgis × 0,93). Grąžina true, jei kamera pastatyta. */
    insideView(r, eye) {
      const p = this.p;
      if (!p || !r || !r.pts || r.pts.length < 3) return false;
      if (this.mode === 'walk') this.setMode('orbit');
      const pts = r.pts;
      let c = N.labelPoint ? N.labelPoint(pts) : G.centroid(pts);
      if (!G.inPoly(c, pts)) c = G.centroid(pts);
      // kamera – kambario kampe (toliausia viršūnė, kurios link 0,7 / 0,55 / 0,4 kelio dar kambaryje), žvilgsnis – per kambarį
      const vs = pts.map((v) => [v, G.dist(v, c)]).sort((a, b) => b[1] - a[1]);
      let cam = null;
      for (const k of [0.7, 0.55, 0.4, 0.25]) {
        for (const [v] of vs) { const q = [c[0] + (v[0] - c[0]) * k, c[1] + (v[1] - c[1]) * k]; if (G.inPoly(q, pts)) { cam = q; break; } }
        if (cam) break;
      }
      if (!cam) cam = [c[0] + 1, c[1] + 1];
      this.orbit.look0 = { c, pts, k: 0.7, s: G.dist(cam, c) }; // apsidairant kamera laikosi priešingoje kambario pusėje (_lookBack)
      const fy = this._floorAt ? this._floorAt(c[0], c[1], r.level).y : M(N.levelZ(p, r.level));
      const L = N.getLevel(p, r.level) || { height: 270 };
      const ey = fy + Math.min(N.clamp(eye || 167, 90, 215) / 100, M(L.height) - 0.25);
      const o = this.orbit;
      this._twStart(0.6);
      o.look = true;
      this._updateVisibility();
      o.target.set(M(c[0]), Math.max(fy + 0.6, ey - 0.45), M(c[1]));
      const d = new T.Vector3(M(cam[0]) - o.target.x, ey - o.target.y, M(cam[1]) - o.target.z), rr = Math.max(0.45, d.length());
      o.radius = rr; o.phi = Math.acos(N.clamp(d.y / rr, -1, 1)); o.theta = Math.atan2(d.x, d.z);
      if (this.cam.fov !== 60) { this.cam.fov = 60; this.cam.updateProjectionMatrix(); }
      this._applyOrbit();
      this.dirty = true;
      return true;
    }
    /** Naujokas R10: „Viduje“ apsidairant kamera stovėjo kampe ir pasukta įsiremdavo į sieną (visas langas pilkas). Dabar ji slenka aplink kambario
        vidurį – visada už jo, priešingoje žvilgsniui pusėje, ≥ 0,75 m nuo sienos (mažame kambaryje – kiek telpa). Keičia c (kameros vietą). */
    _lookBack(c, theta) {
      const L = this.orbit.look0; if (!L) return;
      const d = [Math.sin(theta), Math.cos(theta)]; let D = Infinity;
      for (let i = 0; i < L.pts.length; i++) { // spindulys iš vidurio atgal iki kambario krašto
        const a = L.pts[i], b = L.pts[(i + 1) % L.pts.length], ex = b[0] - a[0], ey = b[1] - a[1], den = d[0] * ey - d[1] * ex;
        if (Math.abs(den) < 1e-9) continue;
        const ax = a[0] - L.c[0], ay = a[1] - L.c[1], t = (ax * ey - ay * ex) / den, u = (ax * d[1] - ay * d[0]) / den;
        if (t > 0 && u >= 0 && u <= 1) D = Math.min(D, t);
      }
      if (!Number.isFinite(D)) return;
      L.s += (Math.min(L.k * D, Math.max(D - 75, 25)) - L.s) * 0.35; // tolygiai
      c.x = M(L.c[0] + d[0] * Math.min(L.s, Math.max(D - 30, 5))); c.z = M(L.c[1] + d[1] * Math.min(L.s, Math.max(D - 30, 5)));
    }
    /** Išeinama iš „Viduje“ vaizdo: įprasta orbitinė kamera. */
    _lookOff() {
      const o = this.orbit;
      if (!o || !o.look) return;
      o.look = false;
      this._updateVisibility();
      if (this.mode !== 'walk' && this.cam.fov !== 42) { this.cam.fov = 42; this.cam.updateProjectionMatrix(); }
    }
    inside() { return !!(this.orbit && this.orbit.look); }

    /* ---------- Įvykiai ---------- */
    _bind() {
      const el = this.renderer.domElement;
      const st = { down: false, btn: 0, x: 0, y: 0, moved: 0 };
      this._h = {
        down: (e) => {
          el.focus();
          st.down = true; st.btn = e.button; st.x = e.clientX; st.y = e.clientY; st.moved = 0;
          st.pan = e.button === 2 || e.button === 1 || (e.button === 0 && (e.shiftKey || e.ctrlKey));
          try { el.setPointerCapture(e.pointerId); } catch (_) { /* rodyklės fiksavimas neprivalomas (pvz. jau atleista ar naršyklė nepalaiko) */ }
        },
        move: (e) => {
          if (!st.down) return;
          const dx = e.clientX - st.x, dy = e.clientY - st.y;
          st.x = e.clientX; st.y = e.clientY;
          st.moved += Math.abs(dx) + Math.abs(dy);
          if (this.mode === 'walk') {
            const w = this.walk;
            w.yaw += dx * 0.0045; w.pitch = N.clamp(w.pitch - dy * 0.0035, -1.2, 1.2);
            w.lookT = performance.now(); w.turn = null;
            this._emitWalk(false);
          } else if (st.pan) {
            const o = this.orbit;
            const s = (o.radius * 0.0016);
            const right = new T.Vector3().setFromMatrixColumn(this.cam.matrix, 0);
            const fwd = new T.Vector3(Math.sin(o.theta), 0, Math.cos(o.theta));
            o.target.addScaledVector(right, -dx * s).addScaledVector(fwd, -dy * s);
            this._applyOrbit();
          } else if (this.orbit.look) { // kritikas 2 (7): viduje – apsidairoma (kamera stovi, sukasi žvilgsnis)
            const o = this.orbit, c = this.cam.position.clone();
            o.theta -= dx * 0.0042; o.phi = N.clamp(o.phi - dy * 0.0035, 0.08, 1.52);
            this._lookBack(c, o.theta);
            const sp = Math.sin(o.phi);
            o.target.set(c.x - o.radius * sp * Math.sin(o.theta), c.y - o.radius * Math.cos(o.phi), c.z - o.radius * sp * Math.cos(o.theta));
            this._applyOrbit();
          } else {
            const o = this.orbit;
            o.theta -= dx * 0.0042; o.phi -= dy * 0.0035; // E1 (kritikas 19): ramesnis sukimas – 200 px ≈ 48° (buvo ≈ 69°)
            this._applyOrbit();
          }
          this.dirty = true;
        },
        up: (e) => {
          if (!st.down) return;
          st.down = false;
          try { el.releasePointerCapture(e.pointerId); } catch (_) { /* rodyklės fiksavimas neprivalomas (pvz. jau atleista ar naršyklė nepalaiko) */ }
          if (st.moved < 5 && e.button === 0) { if (this.mode === 'walk') this._walkClick(e); else this._pick(e); }
        },
        wheel: (e) => {
          if (this.mode === 'walk') {
            // E2: trečiu asmeniu ratukas – kameros atstumas nuo figūrėlės (1,2–8 m)
            if (this.camType !== 'third') return;
            e.preventDefault();
            const t3 = this.third;
            t3.dist = N.clamp(t3.dist * (e.deltaY > 0 ? 1.12 : 1 / 1.12), 1.2, 8);
            this.dirty = true;
            return;
          }
          e.preventDefault();
          const o = this.orbit;
          const f = Math.exp((e.deltaY > 0 ? 1 : -1) * Math.min(0.25, Math.abs(e.deltaY) * 0.0015 + 0.05));
          // priartinimas link žymeklio
          const hit = f < 1 ? this._ray(e, true) : null;
          if (hit) o.target.lerp(hit.point, 1 - f);
          o.radius *= f; o.look0 = null; // ratuku priartinta – kamera lieka ten, kur vartotojas nuėjo
          if (o.look && o.radius > 6) this._lookOff();
          this._applyOrbit();
          this.dirty = true;
        },
        dbl: (e) => {
          if (this.mode === 'walk') return;
          // E1.4 (KELIONE 6): dukart paspaudus daiktą – jis pažymimas, atsidaro jo skydelis ir jį galima judinti (N.MoveMode);
          // dukart paspaudus tuščią vietą ar žemę – kamera nukreipiama į tą tašką (kaip anksčiau)
          const pk = this.opts.onPick && N.MoveMode && !this._paint ? this._pickAt(e, true) : null;
          if (pk) { this.opts.onPick(pk); N.MoveMode.on(pk); return; }
          const hit = this._ray(e, true);
          if (hit) { this.orbit.target.copy(hit.point); this._applyOrbit(); this.dirty = true; }
        },
        ctx: (e) => e.preventDefault(),
        kd: (e) => {
          if (this.mode !== 'walk') return;
          const tg = e.target && e.target.tagName;
          if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT') return;
          if (e.code === 'KeyE') { if (this.doorToggle()) e.preventDefault(); return; } // V8: E – durys
          if (e.code === 'KeyQ' && this.camType === 'third') { this.walk.shoulder = -(this.walk.shoulder || 1); this.dirty = true; e.preventDefault(); return; } // per kurį petį žiūri kamera
          if (e.code === 'Escape' && (document.pointerLockElement === el || performance.now() - (this._plOff || 0) < 300)) return; // pirmas Esc – tik atlaisvina pelę
          if (e.code === 'Escape') {
            this.setCamType('top');
            if (this.opts.onExitWalk) this.opts.onExitWalk();
            return;
          }
          if (/^Key[WASD]$/.test(e.code) && e.isTrusted && !navigator.webdriver && this.mouseLook !== false && document.pointerLockElement !== el && el.requestPointerLock && !this._plAsked) { // automatiniuose testuose (webdriver) pelė neužrakinama
            this._plAsked = true; // vieną kartą per ėjimą (Esc atlaisvinus – vėl prašoma tik paspaudus kamerą)
            try { const r = el.requestPointerLock(); if (r && r.catch) r.catch(() => { /* naršyklė atsisakė užrakinti pelę – dairomasi tempiant */ }); } catch (_) { /* nepalaikoma – dairomasi tempiant */ }
          }
          if (/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code)) { const w = this.walk; if (!w.keys.has(e.code)) { w.tap = w.tap || {}; w.tap[e.code] = 0.25; } w.keys.add(e.code); e.preventDefault(); }
        },
        ku: (e) => this.walk.keys.delete(e.code),
        // V7: vaikštant pradėjus eiti klavišais – pelė valdo kamerą be mygtuko (rodyklės užrakinimas); Esc – atlaisvinti, antras Esc – baigti
        plMove: (e) => {
          if (this.mode !== 'walk' || document.pointerLockElement !== el) return;
          const w = this.walk;
          w.yaw += (e.movementX || 0) * 0.0025; w.pitch = N.clamp(w.pitch - (e.movementY || 0) * 0.002, -1.2, 1.2);
          w.lookT = performance.now(); w.turn = null;
          this.dirty = true; this._emitWalk(false);
        },
        blur: () => this.walk.keys.clear(),
      };
      el.addEventListener('pointerdown', this._h.down);
      el.addEventListener('pointermove', this._h.move);
      el.addEventListener('mousemove', this._h.plMove);
      el.addEventListener('pointerup', this._h.up);
      el.addEventListener('pointercancel', this._h.up);
      el.addEventListener('wheel', this._h.wheel, { passive: false });
      el.addEventListener('dblclick', this._h.dbl);
      el.addEventListener('contextmenu', this._h.ctx);
      window.addEventListener('keydown', this._h.kd);
      window.addEventListener('keyup', this._h.ku);
      window.addEventListener('blur', this._h.blur);
      document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== el) this._plOff = performance.now(); });
    }
    _ray(e, any) {
      const el = this.renderer.domElement;
      const r = el.getBoundingClientRect();
      const v = this._ndc(e.clientX, e.clientY, r);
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
    /** E1.4 (KELIONE 6, kritikas 8): vienas paspaudimas nieko nepažymi (pvz. lubinio šviestuvo) – daiktas pažymimas dukart paspaudus;
        paspaudus tuščią vietą (dangų, žemę) pažymėjimas nuimamas. Dažymo režime paspaudimas dažo (f-edit.js). */
    _pick(e) {
      if (this.opts.onPick && !this._pickAt(e) && N.App && N.App.sel) this.opts.onPick(null);
    }
    /** Kas po žymekliu: { kind, id } (baldas, kambarys, anga, sija…) arba null. exact – siena pažymima pati (savo aukšte), ne patalpa už jos. */
    _pickAt(e, exact) {
      const hits = (() => {
        const el = this.renderer.domElement;
        const r = el.getBoundingClientRect();
        const v = this._ndc(e.clientX, e.clientY, r);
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
        if (pk.kind === 'wallbatch') sel = exact ? this._wallSel(h, pk.level) : this._wallAt(h, pk.level);
        else if (h.object.isInstancedMesh && h.object.userData.instIds && h.instanceId != null) sel = { kind: 'item', id: h.object.userData.instIds[h.instanceId] };
        else if (pk.kind === 'roof' || pk.kind === 'facadeZone') sel = Object.assign({}, pk); // X: c-roof.js / fasado tinkleliai su userData.pick { kind: 'roof', id } arba { kind: 'facadeZone', key, role, level }
        else sel = { kind: pk.kind, id: pk.id };
        if (sel) break;
      }
      return sel;
    }
    /** Siena po žymekliu: { kind:'wall', key, wall, level } (iš patalpų kraštų) arba { kind:'fwall', id, level } (pertvara). */
    _wallSel(h, li) {
      const p = this.p, pt = [h.point.x * 100, h.point.z * 100];
      let best = null;
      for (const w of N.levelGeom(p, li).walls) { const pr = G.proj(w.a, w.b, pt); if (!best || pr.d < best.d) best = { d: pr.d, w }; }
      if (!best) return null;
      return best.w.derived ? { kind: 'wall', key: N.wallKey(best.w), wall: best.w, level: li } : { kind: 'fwall', id: best.w.id, level: li };
    }
    _wallAt(h, li) {
      const p = this.p;
      const pt = [h.point.x * 100, h.point.z * 100];
      const g = N.levelGeom(p, li);
      let best = null;
      for (const w of g.walls) { const pr = G.proj(w.a, w.b, pt); if (!best || pr.d < best.d) best = { d: pr.d, w }; }
      if (!best) return null;
      if (!best.w.derived) return { kind: 'fwall', id: best.w.id };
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
      if (this._busy) return;
      if (this.mode === 'walk') {
        // V9: judėjimas pastoviais žingsniais (≤ 50 ms) – ir lėtuose kadruose (iki 0,5 s) nueinama tiek pat, kiek realiu laiku
        const rdt = Math.min(1, (now - (this._tW || now)) / 1000 || dt);
        this._tW = now;
        this._dt = Math.min(0.1, rdt);
        let mv = false;
        for (let rem = rdt; rem > 1e-4; rem -= 0.05) mv = this._walkStep(Math.min(0.05, rem)) || mv;
        if (mv) this.dirty = true;
        if ((this.dirty || this._tw || this._camBusy) && this._applyWalkCam()) { this._camBusy = true; this.dirty = true; } else this._camBusy = false;
        this._occFade(now);
        this._doorsTick(this._dt || dt);
      } else { if (this._tw) this._applyOrbit(); if (this._fade && (this._fade.on.size || this._figOcc)) this._occFade(now); if (this.ctx && this.ctx._doors) this._doorsTick(dt); }
      if (this._tw) this._twApply(now);
      if (this._pbrV !== PBR_V) { this._pbrV = PBR_V; this.dirty = true; } // a-pbr.js: baigta foninė tekstūra
      if (this._ftSync) this._ftPoll();
      if (this._lampBusy) this.dirty = true; // šviestuvų stiprumas dar keičiasi
      if (this.dirty && this._compiling && this._draft && !this._hold && now - (this._draftAt || 0) > 60) { this.dirty = false; this._draft(); } // kol ruošiamos medžiagos, kamera sukama juodraščiu (a-pbr.js)
      if (!this.dirty || this._compiling || this._hold || this._debT) { this._idleT = (this._idleT || 0) + 1; return; } // _idleT – kadrai be piešimo (FPS matuoklei: pertrauka ≠ lėtas kadras); a-pbr.js: kol kompiliuojama – ankstesnis kadras; _hold – PDF vaizdų serija (tarpinių kadrų nereikia)
      this.dirty = false;
      if (this.lampLights.length && now - (this._lampT || 0) > 250) { this._lampT = now; this._assignLamps(); }
      if (this.lampLights.length && this._lampLerp(dt)) this._lampBusy = true; else this._lampBusy = false;
      this.sky.position.copy(this.cam.position);
      PBR_LOOP = true;
      const tf = performance.now();
      const fig = this._figPre ? this._figPre() : null; // E2: figūrėlė (e2-figura.js) – tik šiame kadre, ne nuotraukose ir video
      const fs = this._fsOn(); // kritikas 2 (16): atvertas 2D langelis – namas likusios 3D dalies centre (tik šiame kadre)
      if (fs) { const c = this.renderer.domElement; this.cam.setViewOffset(c.width, c.height, -fs.dx * c.width / fs.W, -fs.dy * c.height / fs.H, c.width, c.height); }
      try { if (this._renderMain) this._renderMain(); else this.renderer.render(this.scene, this.cam); } finally { PBR_LOOP = false; if (fig) this.scene.remove(fig); if (fs) this.cam.clearViewOffset(); }
      this._ftMark(tf);
    }
    /** Pasyvus spartos matas (nuotraukos trukmės įverčiui): įprasto kadro trukmė iki GPU pabaigos, matuojama WebGL2 „fence“
        žyme be laukimo – papildomų kadrų ir sustingimo nėra (anksčiau benchRasterAsync piešė 4 kadrus atidarius langą). */
    _ftMark(t0) {
      const gl = this.renderer.getContext();
      if (this._ftSync || typeof gl.fenceSync !== 'function' || (this._ftN || 0) >= 24) return;
      this._ftSync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      this._ftT0 = t0;
      gl.flush();
    }
    _ftPoll() {
      const gl = this.renderer.getContext(), st = gl.getSyncParameter(this._ftSync, gl.SYNC_STATUS);
      const ms = performance.now() - this._ftT0;
      if (st !== gl.SIGNALED && ms < 20000) return;
      gl.deleteSync(this._ftSync);
      this._ftSync = null;
      this._ftN = (this._ftN || 0) + 1;
      // pirmieji kadrai dar kompiliuoja šešėliuokles / įkelia tekstūras – imamas mažiausias iš vėlesnių
      if (this._ftN > 2 && st === gl.SIGNALED) {
        const c = this.renderer.domElement, k = Math.sqrt((640 * 360) / Math.max(1, c.width * c.height));
        this._ftBest = Math.min(this._ftBest || Infinity, ms * k);
      }
    }
    resize() {
      const w = Math.max(1, this.el.clientWidth), h = Math.max(1, this.el.clientHeight);
      this.renderer.setSize(w, h, false);
      this.cam.aspect = w / h;
      this.cam.updateProjectionMatrix();
      this.dirty = true;
      this._tick();
    }
    /** Miniatiūra w × h iš įprasto kadro (tas pats taikinys ir kokybė): snapshot() piešia tiesiai į ekraną, todėl „Vidutinėje“ ir „Aukštoje“ visos
        šešėliuoklės būdavo kompiliuojamos dar kartą – langas sustingdavo keletą sekundžių iškart atidarius šabloną (e1230). Grąžina drobę. */
    miniature(w, h) {
      const loop0 = PBR_LOOP, src = this.renderer.domElement;
      this.sky.position.copy(this.cam.position);
      try { PBR_LOOP = true; if (this._renderMain) this._renderMain(); else this.renderer.render(this.scene, this.cam); } finally { PBR_LOOP = loop0; }
      const c = document.createElement('canvas'), k = Math.min(src.width / w, src.height / h);
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(src, (src.width - w * k) / 2, (src.height - h * k) / 2, w * k, h * k, 0, 0, w, h);
      this.dirty = true;
      return c;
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
    /* ---------- Paros laikas ir naktinės šviesos ---------- */
    /** {hour 0–24, month 1–12, north – plano šiaurės kryptis, laipsniai pagal laikrodžio rodyklę nuo plano viršaus}. */
    setDaylight(o = {}) {
      const d = this.daylight;
      if (o.hour != null && isFinite(o.hour)) d.hour = N.clamp(+o.hour, 0, 24);
      if (o.month != null && isFinite(o.month)) d.month = N.clamp(Math.round(+o.month), 1, 12);
      if (o.north != null && isFinite(o.north)) d.north = ((+o.north % 360) + 360) % 360;
      const sp = (this.sunPos = solarPos(d.hour, d.month));
      const ls = (this.ls = lightState(sp.alt));
      // kryptis į saulę; kai saulė nusileido – silpna mėnulio šviesa iš kitos pusės
      const moon = sp.alt < -1.5;
      this._moon = moon;
      const alt = moon ? 38 : Math.max(sp.alt, 1.2), az = moon ? (sp.az + 180) % 360 : sp.az;
      const beta = (az + d.north) * D2R, a = alt * D2R;
      this.sunDir.set(Math.cos(a) * Math.sin(beta), Math.sin(a), -Math.cos(a) * Math.cos(beta)).normalize();
      this.sun.color.copy(ls.sunC);
      this.sun.intensity = moon ? 0.8 * ls.night : ls.sunI;
      const u = this.sky.material.uniforms;
      u.top.value = ls.top; u.hor.value = ls.hor; u.gnd.value = ls.gnd;
      u.sunDir.value.copy(this.sunDir);
      u.sunCol.value.copy(moon ? new T.Color('#dfe6ff') : ls.sunC);
      u.sunDisc.value = moon ? 2.5 * ls.night : 40 * smooth(-1.5, 1, sp.alt);
      u.glow.value = moon ? 0.12 : (0.55 + 1.6 * ls.gold) * (1 - ls.night);
      u.clouds.value = d.clouds != null ? d.clouds : 0.35; // grafikos ratas 2: ramesnis dangus (mažiau debesų triukšmo)
      u.night.value = ls.night;
      this.scene.fog.color.copy(ls.hor);
      this.scene.background.copy(ls.hor);
      this.hemi.color.copy(ls.hemiS);
      this.hemi.groundColor.copy(ls.hemiG);
      this._applyLight();
      this._envFor(ls);
      if (this.p) this._fitSun();
      this._setNight(ls.night);
      this.dirty = true;
      return { alt: sp.alt, az: sp.az, night: ls.night };
    }
    /** Kryptis į saulę (3D) duotam laikui, nekeičiant scenos. */
    sunVector(hour, month, north = this.daylight.north) {
      const sp = solarPos(hour, month);
      const beta = (sp.az + north) * D2R, a = sp.alt * D2R;
      return { alt: sp.alt, az: sp.az, v: new T.Vector3(Math.cos(a) * Math.sin(beta), Math.sin(a), -Math.cos(a) * Math.cos(beta)) };
    }
    /** Geriausia valanda nuotraukai: 'day' – saulė aukštai, 'golden' – žemai (rytas arba vakaras); saulė iš kameros pusės, ~40° kampu. */
    bestHour(kind, month) {
      const c = this.cam.position;
      const t = this.mode === 'walk' ? c.clone().add(new T.Vector3(0, 0, -1).applyQuaternion(this.cam.quaternion)) : this.orbit.target;
      const back = new T.Vector2(c.x - t.x, c.z - t.z);
      if (back.lengthSq() < 1e-6) back.set(0, 1);
      back.normalize();
      let best = null;
      for (let h = 4; h <= 23.5; h += 0.25) {
        const sv = this.sunVector(h, month);
        const ok = kind === 'golden' ? sv.alt > 5 && sv.alt < 15 : sv.alt > 28;
        if (!ok) continue;
        const sh = new T.Vector2(sv.v.x, sv.v.z).normalize();
        const ang = Math.acos(N.clamp(sh.dot(back), -1, 1));
        const score = Math.cos(Math.abs(ang - 40 * D2R)) + (kind === 'golden' ? -Math.abs(sv.alt - 9) * 0.01 : sv.alt * 0.002);
        if (!best || score > best.s) best = { s: score, h };
      }
      if (best) return best.h;
      return kind === 'golden' ? 19.5 : 13;
    }
    getDaylight() { return Object.assign({}, this.daylight, this.sunPos || {}, { night: this.ls ? this.ls.night : 0 }); }
    _applyLight() {
      const ls = this.ls || lightState(40);
      const walk = this.mode === 'walk';
      this.hemi.intensity = ls.hemiI * (walk ? 0.86 : 1);
      this.renderer.toneMappingExposure = (walk ? 0.85 + 0.35 * ls.night : 1.0 + 0.3 * ls.night) * this._toneK();
      this.dirty = true;
    }
    /** Tonų atvaizdavimo režimas ('neutral' | 'agx' | 'aces') ir ekspozicijos pataisa EV (REN-01, REN-02). */
    setTone(mode, ev) {
      if (mode != null) this.toneMode = N.TONE_MODES.includes(mode) ? mode : 'neutral';
      if (ev != null && isFinite(ev)) this.ev = N.clamp(+ev, -3, 3);
      this.renderer.toneMapping = toneModeOf(this.toneMode || N.View3D.toneMode);
      this._applyLight();
    }
    getTone() { return { mode: this.toneMode || N.View3D.toneMode || 'neutral', ev: this.ev || 0 }; }
    _toneK() { return toneBase(this.toneMode || N.View3D.toneMode || 'neutral') * Math.pow(2, this.ev || 0); }
    /** Paskutinio vaizdo tiesinė (HDR) kopija: tonų atvaizdavimas ir EV keičiami be perrenderinimo (retone). */
    _keepHdr(tex, W, H, u, exp) {
      const r = this.renderer;
      this.dropPhotoHdr();
      const rt = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, depthBuffer: false });
      const m = new T.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb, 1.0); }', uniforms: { t: { value: tex } }, depthTest: false, depthWrite: false });
      m.toneMapped = false;
      const q = new T.Mesh(new T.PlaneGeometry(2, 2), m), sc = new T.Scene();
      q.frustumCulled = false; sc.add(q);
      const prev = r.getRenderTarget();
      r.setRenderTarget(rt); r.render(sc, new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)); r.setRenderTarget(prev);
      m.dispose(); q.geometry.dispose();
      this._hdr = { rt, W, H, vig: u.vig.value, sharp: u.sharp.value, exp };
    }
    dropPhotoHdr() { if (this._hdr) { this._hdr.rt.dispose(); this._hdr = null; } }
    /** Tas pats paskutinis vaizdas kitu tonų režimu / EV – tik baigiamasis apdorojimas, be perrenderinimo (REN-02).
        o: {mode, ev, quality}. Grąžina JPEG dataURL arba null, jei vaizdo nėra. */
    retone(o = {}) {
      const h = this._hdr;
      if (!h || this._busy) return null;
      const r = this.renderer;
      const mode = N.TONE_MODES.includes(o.mode) ? o.mode : this.getTone().mode;
      const ev = o.ev != null && isFinite(o.ev) ? N.clamp(+o.ev, -3, 3) : this.getTone().ev;
      const oldSize = r.getSize(new T.Vector2()), oldPR = r.getPixelRatio(), tm0 = r.toneMapping, ex0 = r.toneMappingExposure;
      const m = new T.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: FINAL_FS, depthTest: false, depthWrite: false, uniforms: { tAcc: { value: h.rt.texture }, vig: { value: h.vig }, sharp: { value: h.sharp }, res: { value: new T.Vector2(h.W, h.H) } } });
      const q = new T.Mesh(new T.PlaneGeometry(2, 2), m), sc = new T.Scene();
      q.frustumCulled = false; sc.add(q);
      try {
        r.toneMapping = toneModeOf(mode);
        r.toneMappingExposure = h.exp * toneBase(mode) * Math.pow(2, ev);
        r.setPixelRatio(1); r.setSize(h.W, h.H, false); r.setRenderTarget(null);
        r.render(sc, new T.OrthographicCamera(-1, 1, 1, -1, 0, 1));
        return r.domElement.toDataURL('image/jpeg', o.quality || 0.93);
      } finally {
        r.toneMapping = tm0; r.toneMappingExposure = ex0;
        r.setPixelRatio(oldPR); r.setSize(oldSize.x, oldSize.y, false);
        m.dispose(); q.geometry.dispose();
        this.dirty = true;
      }
    }
    /** Aukšta 3D kokybė: skenuotos (nuotraukinės) PBR medžiagos ir 3D peržiūroje (įkeliamos tik įjungus, a-scan.js). */
    setHighQuality(on) {
      this.hq = !!on;
      if (this.hq && typeof scanPBR === 'function') return scanPBR().then((n) => { this.dirty = true; return n; });
      return Promise.resolve(0);
    }
    /** Aplinkos atspindžiai (stiklas, metalas) – iš to paties dangaus. */
    _envFor(ls) {
      const key = [ls.top, ls.hor, ls.gnd].map((c) => c.getHexString()).join('') + this.sunDir.toArray().map((v) => v.toFixed(2)).join();
      if (key === this._envKey) return;
      this._envKey = key;
      const gen = () => {
        this._envT = 0;
        try {
          const es = new T.Scene();
          const em = skyMaterial();
          const su = this.sky.material.uniforms;
          for (const k of ['sunDir', 'sunCol', 'sunDisc', 'glow', 'clouds', 'night']) em.uniforms[k].value = su[k].value.clone ? su[k].value.clone() : su[k].value;
          em.uniforms.top.value = ls.top.clone().lerp(new T.Color('#c4ccd4'), 0.35 * (1 - ls.night));
          em.uniforms.hor.value = ls.hor.clone();
          em.uniforms.gnd.value = ls.gnd.clone();
          const mesh = new T.Mesh(new T.SphereGeometry(50, 32, 16), em);
          es.add(mesh);
          this._pm = this._pm || new T.PMREMGenerator(this.renderer);
          const rt = this._pm.fromScene(es, 0.04);
          if (this.envRT) this.envRT.dispose();
          this.envRT = rt;
          this.scene.environment = rt.texture;
          mesh.geometry.dispose(); em.dispose();
          this.dirty = true;
        } catch (e) { console.warn('PMREM', e); }
      };
      clearTimeout(this._envT);
      if (this._busy || !this._envOnce) { this._envOnce = true; gen(); } else this._envT = setTimeout(gen, 90);
    }
    _collectLamps() {
      const p = this.p, out = [];
      if (!p) { this.lamps = out; return; }
      const lit = new Set();
      for (const it of p.items) {
        const def = N.ITEMS[it.cat];
        // interjero katalogo šviestuvai (ik* modeliai): def.lamp = { kind, lm, K, W, beam } – rūšis, galia ir spalva iš N.IK (interjeras.md)
        const kind = def && (LAMP_MODELS[def.model] || (def.lamp && N.IK && N.IK.LAMP_KIND && N.IK.LAMP_KIND[def.lamp.kind]));
        if (!kind) continue;
        const lo = def.lamp && N.IK && N.IK.lampOf ? N.IK.lampOf(it) : null;
        const L = N.getLevel(p, it.level);
        if (!L) continue;
        const z0 = M(N.levelZ(p, it.level));
        const h = M(it.h || def.h || 100);
        const y = kind === 'ceil' ? z0 + M(L.height) - 0.4 : kind === 'floor' ? z0 + h - 0.25 : GY(p, it.x, it.y) + h - 0.08;
        const room = p.rooms.find((r) => r.level === it.level && G.inPoly([it.x, it.y], r.pts));
        if (room && kind !== 'out') lit.add(room.id);
        out.push({ x: M(it.x), y, z: M(it.y), level: it.level, kind, power: def.lamp ? Math.max(0.6, def.lamp.lm / 300) : kind === 'out' ? 2.5 : kind === 'floor' ? 3 : 5, color: (lo && lo.color) || null });
      }
      // kambariai be šviestuvų – numanomas lubinis šviestuvas
      for (const r of p.rooms) {
        if (N.isOutdoor(r) || lit.has(r.id) || r.pts.length < 3) continue;
        const L = N.getLevel(p, r.level);
        if (!L) continue;
        let c = N.labelPoint ? N.labelPoint(r.pts) : G.centroid(r.pts);
        if (!G.inPoly(c, r.pts)) c = G.centroid(r.pts);
        const a = Math.abs(G.area(r.pts)) / 1e4;
        out.push({ x: M(c[0]), y: M(N.levelZ(p, r.level)) + M(L.height) - 0.35, z: M(c[1]), level: r.level, kind: 'virt', power: N.clamp(1.5 + a * 0.18, 2, 7) });
      }
      this.spills = [];
      try { this._extLamps(out); } catch (e) { console.warn('Lauko šviestuvai', e); }
      this.lamps = out;
      this._setNight(this._night || 0);
    }
    /** Sieniniai šviestuvai prie lauko durų ir šilta šviesa pro langus ant terasos (žemiausias antžeminis aukštas). */
    _extLamps(out) {
      const p = this.p;
      if (this._fixG) { this.scene.remove(this._fixG); this._fixG.traverse((o) => o.isMesh && o.geometry.dispose()); this._fixG = null; }
      const lvls = p.levels.filter((l) => l.idx >= 0).map((l) => l.idx).sort((a, b) => a - b);
      if (!lvls.length) return;
      const li = lvls[0];
      const rooms = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3);
      if (!rooms.length) return;
      const inside = (q) => rooms.some((r) => G.inPoly(q, r.pts));
      const g = N.levelGeom(p, li), z0 = N.levelZ(p, li);
      if (!this._fixMats) {
        this._fixMats = { body: new T.MeshStandardMaterial({ color: '#2b2d31', roughness: 0.5, metalness: 0.3 }), glow: new T.MeshStandardMaterial({ color: '#f3efe6', emissive: new T.Color('#ffd59e'), emissiveIntensity: 0, roughness: 0.4 }) };
      }
      const fg = new T.Group();
      fg.userData.part = 'extlamp';
      let doors = 0;
      for (const at of g.openings) {
        const o = at.o, w = at.wall;
        if (!o || !w) continue;
        const Lw = G.dist(w.a, w.b);
        if (Lw < 1) continue;
        const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = [-u[1], u[0]];
        const c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along];
        const off = w.t / 2 + 15;
        const ip = inside([c[0] + n[0] * off, c[1] + n[1] * off]), inn = inside([c[0] - n[0] * off, c[1] - n[1] * off]);
        if (ip === inn) continue;
        const s = ip ? -1 : 1; // n·s rodo į lauką
        const nx = n[0] * s, ny = n[1] * s;
        const face = w.t / 2;
        if (o.kind === 'door' && doors < 6) {
          // šviestuvas durų rankenos pusėje, ~2,1 m aukštyje (jei vietos nėra – kitoje pusėje)
          let side = o.w / 2 + 30;
          if (at.along + side > Lw - 15) side = -side;
          const lx = c[0] + u[0] * side, ly = c[1] + u[1] * side;
          const y = M(z0 + (o.sill || 0) + Math.min((o.h || 210) + 25, 240));
          const bx = new T.Mesh(new T.BoxGeometry(0.11, 0.22, 0.09), this._fixMats.body);
          const gl = new T.Mesh(new T.BoxGeometry(0.075, 0.15, 0.012), this._fixMats.glow);
          const yaw = Math.atan2(nx, ny);
          bx.position.set(M(lx + nx * (face + 4.5)), y, M(ly + ny * (face + 4.5)));
          gl.position.set(M(lx + nx * (face + 9.2)), y, M(ly + ny * (face + 9.2)));
          bx.rotation.y = gl.rotation.y = yaw;
          fg.add(bx, gl);
          out.push({ x: M(lx + nx * (face + 16)), y: y - 0.12, z: M(ly + ny * (face + 16)), level: li, kind: 'wall', power: 3.5 });
          doors++;
        }
        const glassy = o.kind === 'window' ? (o.h || 0) >= 90 : (o.w || 0) >= 120;
        if (glassy) {
          const y = M(z0 + (o.sill || 0) + (o.h || 120) * 0.62);
          this.spills.push({ x: M(c[0] + nx * (face + 6)), y, z: M(c[1] + ny * (face + 6)), nx, nz: ny, a: (o.w * o.h) / 1e4, door: o.kind === 'door' });
        }
      }
      if (fg.children.length) { this._fixG = fg; this.scene.add(fg); }
    }
    _setNight(n) {
      this._night = n;
      const need = n > 0.12 && this.lamps.length > 0;
      if (need && !this.lampLights.length) {
        for (let i = 0; i < MAX_LAMPS; i++) {
          const L = new T.PointLight('#ffcf98', 0, 9, 2);
          this.scene.add(L);
          this.lampLights.push(L);
        }
        // šviesa pro langus ant terasos ir žolės
        this.spillLights = [];
        for (let i = 0; i < 4; i++) {
          const S = new T.SpotLight('#ffbf82', 0, 8, 1.05, 0.85, 2);
          this.scene.add(S, S.target);
          this.spillLights.push(S);
        }
      } else if (!need && this.lampLights.length) {
        this.lampLights.forEach((L) => { this.scene.remove(L); L.dispose(); });
        this.lampLights = [];
        (this.spillLights || []).forEach((S) => { this.scene.remove(S, S.target); S.dispose(); });
        this.spillLights = [];
      }
      if (this.lampLights.length) this._assignLamps();
      this._nightMats();
    }
    /** Realias šviesas gauna arčiausiai kameros esantys šviestuvai (šviesų skaičius pastovus – nėra šeiderių perkompiliavimo). */
    /** Šviestuvų stiprumo perėjimas (~0,25 s) – grąžina, ar dar keičiasi. */
    _lampLerp(dt) {
      let ch = false;
      for (const L of this.lampLights) {
        const t = L.userData.tgt;
        if (t == null || Math.abs(L.intensity - t) < 1e-3) continue;
        L.intensity += (t - L.intensity) * Math.min(1, dt / 0.25);
        if (Math.abs(L.intensity - t) < 1e-3) L.intensity = t;
        ch = true;
      }
      return ch;
    }
    _assignLamps() {
      const n = this._night || 0;
      const c = this.cam.position;
      const cut = this.cutaway && this.mode !== 'walk';
      const st = this.stage;
      const furnOk = !st || (st.done && st.done.has('furniture'));
      const walkLv = this.mode === 'walk' ? this.walk.level : null;
      // iš lauko (be pjūvio) vidaus šviesos nesimato – jas atstoja šviečiantys langai; kitaip šviesa prasiskverbtų pro sienas
      const outside = this.mode !== 'walk' && !cut;
      const vis = this.lamps.filter((l) => (l.kind === 'wall' || furnOk) && (outside ? l.kind === 'out' || l.kind === 'wall' : !(cut && l.level > this.focus)));
      const d2 = (l) => (l.x - c.x) ** 2 + (l.y - c.y) ** 2 * 4 + (l.z - c.z) ** 2 + (walkLv != null && l.level !== walkLv && l.kind !== 'out' ? 400 : 0);
      vis.sort((a, b) => d2(a) - d2(b));
      this.lampLights.forEach((L, i) => {
        const l = vis[i];
        // I prašymas: šviesos nešokinėja – stiprumas keičiamas sklandžiai (_lampLerp), kitam šviestuvui slotas įsižiebia nuo 0
        if (!l) { L.userData.tgt = 0; return; }
        if (L.userData.lamp !== l) { if (L.userData.lamp) L.intensity = 0; L.userData.lamp = l; if (L.castShadow) L.shadow.needsUpdate = true; }
        L.position.set(l.x, l.y, l.z);
        L.userData.tgt = l.power * n;
        L.color.set(l.color || '#ffcf98');
        L.distance = l.kind === 'out' || l.kind === 'wall' ? 7 : 8;
      });
      // pro langus krintanti šviesa – tik žiūrint iš lauko (viduje ją atstoja tikri šviestuvai)
      const sp = outside && n > 0.05 && furnOk ? (this.spills || []).slice().sort((a, b) => ((a.x - c.x) ** 2 + (a.z - c.z) ** 2) / a.a - ((b.x - c.x) ** 2 + (b.z - c.z) ** 2) / b.a) : [];
      (this.spillLights || []).forEach((S, i) => {
        const w = sp[i];
        if (!w) { S.intensity = 0; return; }
        S.position.set(w.x, w.y, w.z);
        S.target.position.set(w.x + w.nx * 2.2, w.y - 2.2, w.z + w.nz * 2.2);
        S.target.updateMatrixWorld();
        S.intensity = N.clamp(w.a, 0.8, 4) * 3.2 * n;
      });
    }
    /** Naktį langai šviečia iš lauko, šviestuvų kaitinimo dalys ryškesnės. */
    _nightMats() {
      if (!this.ctx) return;
      const n = this._night || 0;
      const walk = this.mode === 'walk';
      const glass = MATS.glass();
      if (!this._litGlass) { this._litGlass = glass.clone(); this._litGlass.emissive = new T.Color('#ffbd70'); }
      const lg = this._litGlass;
      if (this._fixMats) this._fixMats.glow.emissiveIntensity = 0.02 + 5 * n;
      lg.emissiveIntensity = 0.75 * n;
      lg.opacity = 0.3 + 0.45 * n;
      const useLit = n > 0.05 && !walk;
      this.root.traverse((o) => {
        if (!o.isMesh) return;
        const m = o.material;
        if (m === glass || m === lg) {
          let q = o, inOpen = false;
          while (q && q !== this.root) { if (q.userData.part === 'opening') { inOpen = true; break; } q = q.parent; }
          if (inOpen) o.material = useLit ? lg : glass;
          return;
        }
        if (m && m.emissive && m.userData.cached && (m.userData.ei0 != null || m.emissiveIntensity > 0)) {
          if (m.userData.ei0 == null) m.userData.ei0 = m.emissiveIntensity;
          m.emissiveIntensity = m.userData.ei0 * (1 + 2.4 * n);
        }
      });
      this.dirty = true;
    }
    _shadowSize(s) {
      const sh = this.sun.shadow;
      if (sh.mapSize.x === s) return;
      sh.mapSize.set(s, s);
      if (sh.map) { sh.map.dispose(); sh.map = null; }
      sh.needsUpdate = true;
    }
    /** Greitas spartos matas: vidutinė vieno 640×360 kadro trukmė (ms) su dabartine scena, laukiant vaizdo plokštės. */
    benchRaster() {
      const r = this.renderer, W = 640, H = 360;
      const rt = new T.WebGLRenderTarget(W, H);
      const asp = this.cam.aspect, px = new Uint8Array(4);
      const loop0 = PBR_LOOP;
      try {
        // be tekstūrų užbaigimo (pbrFlush užtruktų sekundes) – spartai matuoti užtenka ir pakaitalų
        PBR_LOOP = true;
        this.cam.aspect = W / H; this.cam.updateProjectionMatrix();
        r.setRenderTarget(rt);
        r.render(this.scene, this.cam); r.readRenderTargetPixels(rt, 0, 0, 1, 1, px);
        // mažiausias iš 3 kadrų – pirmieji gali dar kompiliuoti šešėliuokles ar laukti kitų darbų
        let best = Infinity;
        for (let i = 0; i < 3; i++) { const t0 = performance.now(); r.render(this.scene, this.cam); r.readRenderTargetPixels(rt, 0, 0, 1, 1, px); best = Math.min(best, performance.now() - t0); }
        this._rasterMs = best * 0.55; // tie patys vienetai kaip benchRasterAsync (kadras ekrane ≈ 0,55 atskiro taikinio)
      } finally {
        PBR_LOOP = loop0;
        r.setRenderTarget(null); rt.dispose();
        this.cam.aspect = asp; this.cam.updateProjectionMatrix();
        this.dirty = true;
      }
      return this._rasterMs;
    }
    /** Tas pats matas dalimis: po vieną kadrą kas ~40 ms, kad langas nesustingtų (pirmas – „apšilimas“, tada 3 matuojami). */
    benchRasterAsync() {
      // jau išmatuota pasyviai (_ftMark) – papildomų kadrų nereikia
      if (this._ftBest) { this._rasterMs = this._ftBest; return Promise.resolve(this._rasterMs); }
      if (this._benchP) return this._benchP;
      // matuojamas įprastas 3D vaizdo kadras ekrane (atskiras taikinys perkompiliuotų visas šešėliuokles). Laukiama ne
      // blokuojančiu readPixels, o WebGL2 „fence“ žymės – langas nestingsta. Trukmė perskaičiuojama į 640×360 atitikmenį.
      const r = this.renderer, gl = r.getContext();
      const fenceOk = typeof gl.fenceSync === 'function';
      let best = Infinity, i = 0;
      this._benchP = new Promise((res) => {
        const done = () => {
          const c = r.domElement, k = Math.sqrt((640 * 360) / Math.max(1, c.width * c.height));
          this._rasterMs = (isFinite(best) ? best : 1000) * k;
          this._benchP = null;
          res(this._rasterMs);
        };
        const step = () => {
          // kol fone ruošiamos tekstūros / šešėliuoklės (a-pbr.js) – palaukti: pirmas kadras jas įkeltų ir užtruktų
          if (this._busy || this._compiling) return setTimeout(step, 250);
          const loop0 = PBR_LOOP;
          let t0, sync = null;
          try {
            PBR_LOOP = true;
            r.setRenderTarget(null);
            t0 = performance.now();
            r.render(this.scene, this.cam);
            if (fenceOk) { sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); }
          } finally { PBR_LOOP = loop0; this.dirty = true; }
          const fin = () => {
            const ms = performance.now() - t0;
            if (i > 0) best = Math.min(best, ms);
            i++;
            if (i < 4) setTimeout(step, 40); else done();
          };
          if (!sync) return fin();
          const poll = () => {
            const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (st === gl.SIGNALED || performance.now() - t0 > 20000) { gl.deleteSync(sync); fin(); } else setTimeout(poll, 15);
          };
          poll();
        };
        setTimeout(step, 40);
      });
      return this._benchP;
    }
    static perf() { try { return JSON.parse(localStorage.getItem('namas.v3perf') || '{}') || {}; } catch (e) { return {}; } }
    /** Laiko įvertis (s) nuotraukai šiame kompiuteryje. kind 'pt' | 'fast'; o: {w,h,spp|frames,budget,minS}. Be matavimų – pagal benchRaster ir kalibravimą (docs/reports/renderis.md). */
    estimatePhoto(kind, o) {
      // be sinchroninio benchRaster (sustingdytų langą): jei sparta dar nežinoma ir nėra ankstesnių matavimų – null
      const P = N.View3D.perf()[kind], rm = this._rasterMs || this._ftBest || (P && P.raster);
      if (!rm) return null;
      // kalibravimas iš šio kompiuterio matavimų (SwiftShader, seimos-100): pikselių·mėginių/s × rastro ms ir paruošimo ms / rastro ms
      // (2026-12-14, C1b: perkalibruota pasyviam kadro matui _ftMark – SwiftShader, apkrova ~10: greitas 960×540×24 – 23 s,
      // PT 480×270×24 – 161 s, kadras 226 ms; senos konstantos 2,4e7 / 2,6e6 rodė 5 ir 1,7 karto per ilgą laiką)
      const K = { pt: { k: 4.7e6, prep: 44 }, fast: { k: 1.4e8, prep: 4 } }[kind];
      const sc = P && P.raster ? rm / P.raster : 1;
      const pxps = P ? P.pxps / sc : K.k / rm;
      // paruošimas (BVH, scena) daugiausia CPU darbas – bent ~3 s spindulių sekimui
      const prep = (P && P.prepMs != null ? P.prepMs * sc : Math.max(kind === 'pt' ? 3000 : 300, K.prep * rm)) / 1000;
      const n = kind === 'pt' ? o.spp : o.frames;
      let t = (n * o.w * o.h) / pxps;
      if (kind === 'pt' && o.budget) t = Math.min(t, Math.max(o.budget, Math.min(3 * o.budget, ((o.minS || 0) * o.w * o.h) / pxps)));
      return { seconds: prep + t, measured: !!P, spp: kind === 'pt' ? Math.min(n, Math.floor((t * pxps) / (o.w * o.h))) : n };
    }
    /** Išmatuota sparta (pikselių·mėginių per sekundę) – saugoma naršyklėje, kad nuotraukos lange būtų tikras laiko įvertis. */
    _perfSave(kind, x) {
      try {
        const all = N.View3D.perf();
        all[kind] = Object.assign(x, { raster: this._rasterMs || null, at: Date.now() });
        localStorage.setItem('namas.v3perf', JSON.stringify(all));
      } catch (e) { /* localStorage nepasiekiamas ar pilnas – nuostata neprivaloma, programa dirba su numatytąja */ }
    }
    _fitSunAt(center, R) {
      const sun = this.sun, sc = sun.shadow.camera;
      sun.target.position.copy(center);
      sun.position.copy(center).addScaledVector(this.sunDir, R * 3);
      sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R;
      sc.near = 0.5; sc.far = R * 6;
      sc.updateProjectionMatrix();
      sun.shadow.needsUpdate = true;
    }

    /* ---------- Fotorealistinis vaizdas ---------- */
    /** Kaupiamasis atvaizdavimas iš dabartinės kameros. o: {w,h,frames,preset,ao,vignette,quality,onProgress,signal}. Grąžina JPEG dataURL. */
    async renderPhoto(o = {}) {
      if (this._busy) throw new Error('busy');
      if (o.scan !== false && typeof scanPBR === 'function') { try { await scanPBR(); } catch (e) { /* PBR medžiagų paruošimas neprivalomas – nuotrauka atvaizduojama su esamomis medžiagomis */ } }
      const r = this.renderer;
      const maxT = Math.min(r.capabilities.maxTextureSize || 4096, 8192);
      const W = Math.min(Math.round(o.w || 1920), maxT), H = Math.min(Math.round(o.h || 1080), maxT);
      const frames = Math.max(1, o.frames || (W * H > 4e6 ? 40 : 64));
      this._busy = true;
      const saved = Object.assign({}, this.daylight);
      const sun = this.sun;
      const oldMap = sun.shadow.mapSize.x;
      const rts = [];
      let quad = null, accMat = null, finMat = null;
      const oldSize = r.getSize(new T.Vector2()), oldPR = r.getPixelRatio();
      const t0 = performance.now();
      try {
        if (this.mode === 'walk') this._applyWalkCam(); else this._applyOrbit();
        if (o.preset && N.PHOTO_PRESETS[o.preset]) {
          const pr = N.PHOTO_PRESETS[o.preset];
          this.setDaylight({ hour: pr.auto ? this.bestHour(pr.auto, pr.month) : pr.hour, month: pr.month });
        }
        const cam = this.cam.clone();
        cam.aspect = W / H;
        cam.updateProjectionMatrix();
        // kitoks kraštinių santykis nei ekrane – išlaikome tą patį namo užpildymą
        if (this.mode !== 'walk') {
          const fA = (a) => (a < 1 ? 1 / a : 1);
          const k = fA(cam.aspect) / fA(Math.max(0.3, this.cam.aspect));
          if (Math.abs(k - 1) > 0.02) cam.position.sub(this.orbit.target).multiplyScalar(k).add(this.orbit.target);
        }
        if (this.lampLights.length) this._assignLamps();
        this._shadowSize(Math.min(o.shadow || 4096, maxT)); // o.shadow – mažesnis šešėlių žemėlapis laiko biudžetui (pdf-client.js)
        if (this.mode === 'walk') {
          const b = this._bbox();
          this._fitSunAt(new T.Vector3(M((b.x0 + b.x1) / 2), cam.position.y, M((b.y0 + b.y1) / 2)), Math.max(10, M(Math.max(b.w, b.h)) / 2 + 3));
        }
        const base = sun.position.clone().sub(sun.target.position);
        const dist = base.length();
        const dir0 = base.normalize();
        const uu = new T.Vector3().crossVectors(dir0, Math.abs(dir0.y) < 0.95 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0)).normalize();
        const vv = new T.Vector3().crossVectors(dir0, uu);
        const mk = (depth) => {
          const t = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, depthBuffer: depth, depthTexture: depth ? new T.DepthTexture(W, H) : null });
          rts.push(t);
          return t;
        };
        const fr = mk(true), acc = [mk(false), mk(false)];
        const qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        accMat = new T.ShaderMaterial({
          vertexShader: QUAD_VS, fragmentShader: ACC_FS, depthTest: false, depthWrite: false,
          uniforms: {
            tColor: { value: fr.texture }, tDepth: { value: fr.depthTexture }, tPrev: { value: acc[0].texture },
            proj: { value: cam.projectionMatrix }, invProj: { value: cam.projectionMatrixInverse }, res: { value: new T.Vector2(W, H) },
            weight: { value: 1 }, frame: { value: 0 }, radius: { value: this.mode === 'walk' ? 0.55 : 1.1 }, strength: { value: 0.95 }, aoOn: { value: o.ao === false ? 0 : 1 }, dbg: { value: o.debug === 'ao' ? 1 : 0 },
          },
        });
        quad = new T.Mesh(new T.PlaneGeometry(2, 2), accMat);
        quad.frustumCulled = false;
        qs.add(quad);
        const cone = Math.tan(1.3 * D2R);
        for (let i = 0; i < frames; i++) {
          if (o.signal && o.signal.aborted) throw new Error('abort');
          cam.setViewOffset(W, H, halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5, W, H);
          const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * cone;
          const d = dir0.clone().addScaledVector(uu, Math.cos(a) * rr).addScaledVector(vv, Math.sin(a) * rr).normalize();
          sun.position.copy(sun.target.position).addScaledVector(d, dist);
          sun.shadow.needsUpdate = true;
          this.sky.position.copy(cam.position);
          r.setRenderTarget(fr);
          r.render(this.scene, cam);
          accMat.uniforms.tPrev.value = acc[0].texture;
          accMat.uniforms.weight.value = 1 / (i + 1);
          accMat.uniforms.frame.value = i;
          r.setRenderTarget(acc[1]);
          r.render(qs, qc);
          acc.reverse();
          if (o.onProgress) o.onProgress((i + 1) / frames);
          await sleep0();
        }
        r.setRenderTarget(null);
        finMat = new T.ShaderMaterial({
          vertexShader: QUAD_VS, fragmentShader: FINAL_FS, depthTest: false, depthWrite: false,
          uniforms: { tAcc: { value: acc[0].texture }, vig: { value: o.vignette != null ? o.vignette : 0.2 }, sharp: { value: 0.35 }, res: { value: new T.Vector2(W, H) } },
        });
        quad.material = finMat;
        r.setPixelRatio(1);
        r.setSize(W, H, false);
        r.render(qs, qc);
        const url = r.domElement.toDataURL('image/jpeg', o.quality || 0.92);
        if (o.keepHdr !== false) this._keepHdr(acc[0].texture, W, H, finMat.uniforms, r.toneMappingExposure / this._toneK());
        this.lastRenderMs = performance.now() - t0;
        this._perfSave('fast', { pxps: (frames * W * H) / Math.max(0.05, this.lastRenderMs / 1000) });
        return url;
      } finally {
        r.setRenderTarget(null);
        rts.forEach((t) => t.dispose());
        if (quad) quad.geometry.dispose();
        if (accMat) accMat.dispose();
        if (finMat) finMat.dispose();
        r.setPixelRatio(oldPR);
        r.setSize(oldSize.x, oldSize.y, false);
        this._shadowSize(oldMap);
        this._busy = false;
        if (o.preset) this.setDaylight(saved);
        else this._fitSun();
        this.dirty = true;
      }
    }

    /* ---------- Kelių spindulių sekimas (path tracing) ---------- */
    canPathTrace() {
      const r = this.renderer;
      return !!(r.capabilities.isWebGL2 && r.extensions.has('EXT_color_buffer_float'));
    }
    /** Dangaus aplinkos žemėlapis su saulės disku: saulės energija normuota, kad apšvieta sutaptų su rasteriu. */
    _ptSky(PT, W = 1024, H = 512, noDisc = false) {
      const su = this.sky.material.uniforms;
      const U = { top: su.top.value, hor: su.hor.value, gnd: su.gnd.value, sunDir: su.sunDir.value, sunCol: su.sunCol.value, glow: su.glow.value, clouds: su.clouds.value, night: su.night.value };
      const tex = new PT.ProceduralEquirectTexture(W, H);
      const dir = new T.Vector3(), c = [0, 0, 0];
      tex.generationCallback = (polar, uv, coord, color) => {
        // tokia pati konvencija kaip bibliotekos equirectUvToDirection (x = sinφ·cosθ, z = sinφ·sinθ)
        const sp = Math.sin(polar.phi);
        dir.set(sp * Math.cos(polar.theta), Math.cos(polar.phi), sp * Math.sin(polar.theta));
        skyColJS(dir, U, c);
        color.setRGB(c[0], c[1], c[2]);
      };
      tex.update();
      // saulės (mėnulio) diskas – ~1,2° spindulio; šviesumas parenkamas pagal tikrąją saulės apšvietą
      const data = tex.image.data;
      const sunI = this.sun.intensity;
      const rad = 1.2 * D2R, cosR = Math.cos(rad);
      const sd = U.sunDir;
      if (sunI > 0.001 && !noDisc) {
        const cells = [];
        let solid = 0;
        for (let y = 0; y < H; y++) {
          const phi = (1 - (y + 0.5) / H) * Math.PI;
          const sinP = Math.sin(phi), cosP = Math.cos(phi);
          if (Math.abs(cosP - sd.y) > Math.sin(rad) + 0.02) continue;
          const dA = (2 * Math.PI / W) * (Math.PI / H) * sinP;
          for (let x = 0; x < W; x++) {
            const th = ((x + 0.5) / W - 0.5) * 2 * Math.PI;
            const dx = sinP * Math.cos(th), dz = sinP * Math.sin(th);
            if (dx * sd.x + cosP * sd.y + dz * sd.z >= cosR) { cells.push(y * W + x); solid += dA; }
          }
        }
        if (cells.length && solid > 0) {
          const L = sunI / solid;
          const col = this.sun.color;
          for (const i of cells) { data[i * 4] = col.r * L; data[i * 4 + 1] = col.g * L; data[i * 4 + 2] = col.b * L; }
        }
      }
      tex.needsUpdate = true;
      return tex;
    }
    /** Fotorealistinis vaizdas su netiesioginiu apšvietimu (GI). o: {w,h,maxSamples,maxSeconds,preset,onProgress({samples,max,preview}),signal,stopSignal}. */
    async renderPathTraced(o = {}) {
      if (this._busy) throw new Error('busy');
      if (!this.canPathTrace()) throw new Error('nopt');
      const PT = await N.View3D.loadPathTracer();
      // skenuotos PBR medžiagos (ambientCG) – įkeliamos tik dabar (a-scan.js)
      if (o.scan !== false && typeof scanPBR === 'function') { try { await scanPBR(); } catch (e) { /* PBR medžiagų paruošimas neprivalomas – nuotrauka atvaizduojama su esamomis medžiagomis */ } }
      const r = this.renderer;
      const W = Math.round(o.w || 1920), H = Math.round(o.h || 1080);
      const maxS = o.maxSamples || 400, maxT = (o.maxSeconds || 180) * 1000;
      this._busy = true;
      const saved = Object.assign({}, this.daylight);
      const restore = [];
      const temp = [];
      let pt = null, sky = null, qs = null, quad = null, finMat = null, aeRT = null, aeMat = null, dnz = null, curTex = null;
      const oldSize = r.getSize(new T.Vector2()), oldPR = r.getPixelRatio();
      const t0 = performance.now();
      const setTmp = (obj, key, val) => { restore.push([obj, key, obj[key]]); obj[key] = val; };
      try {
        if (this.mode === 'walk') this._applyWalkCam(); else this._applyOrbit();
        if (o.preset && N.PHOTO_PRESETS[o.preset]) {
          const pr = N.PHOTO_PRESETS[o.preset];
          this.setDaylight({ hour: pr.auto ? this.bestHour(pr.auto, pr.month) : pr.hour, month: pr.month });
        }
        const walk = this.mode === 'walk';
        const cam = this.cam.clone();
        cam.aspect = W / H;
        cam.updateProjectionMatrix();
        if (!walk) {
          const fA = (a) => (a < 1 ? 1 / a : 1);
          const k = fA(cam.aspect) / fA(Math.max(0.3, this.cam.aspect));
          if (Math.abs(k - 1) > 0.02) cam.position.sub(this.orbit.target).multiplyScalar(k).add(this.orbit.target);
        }
        cam.updateMatrixWorld();
        // scena kelių spindulių sekimui: be rasterio pagalbinių šviesų ir dangaus sferos
        setTmp(this.sky, 'visible', false);
        setTmp(this.selGroup, 'visible', false);
        // saulė – tolimas plokščias šviestuvas su ~0,6° kampiniu spinduliu: švelnūs šešėlių kraštai, mažai triukšmo
        // mėnulis – taip pat tikras šviestuvas (tiesioginis mėginių ėmimas): vejos triukšmas naktį ~5 dB mažesnis nei
        // su mėnuliu dangaus žemėlapyje (šviestuvai naktį parenkami pagal galią ÷ atstumą², todėl lempos neprarandamos)
        const sunLight = o.sunLight !== undefined ? o.sunLight : N.View3D.ptSunLight !== false;
        // fotografinis HDRI dangus (REN-03, e-pt.js): parenkamas pagal paros / metų laiką arba vartotojo pasirinkimą, įkeliamas
        // tik dabar; debesuotame danguje saulė silpnesnė (hdri.sunK)
        const hdriKey = o.hdri === false || !sunLight ? null : ptHdriPick(this, o.hdri || this.hdri || 'auto');
        const hdri = hdriKey && (await ptLoadHdri(hdriKey)) ? PT_HDRIS[hdriKey] : null;
        this.lastHdri = hdri ? hdriKey : null;
        setTmp(this.sun, 'visible', false);
        if (sunLight && this.sun.intensity > 0.001) {
          const D = 2000, ctr = this.orbit.target.clone();
          ctr.y = 0;
          const dirS = this.sky.material.uniforms.sunDir.value.clone().normalize();
          const SL = new PT.PhysicalSpotLight(this.sun.color.clone(), this.sun.intensity * (hdri ? hdri.sunK : 1) * D * D, 0, Math.atan(260 / D), 0, 2);
          SL.radius = D * Math.tan((o.sunSoft != null ? o.sunSoft : 0.6) * D2R);
          SL.position.copy(ctr).addScaledVector(dirS, D);
          SL.target.position.copy(ctr);
          this.scene.add(SL, SL.target); temp.push(SL, SL.target);
          SL.updateMatrixWorld(); SL.target.updateMatrixWorld();
        }
        setTmp(this.hemi, 'visible', false);
        setTmp(this.headLamp, 'visible', false);
        this.lampLights.forEach((L) => setTmp(L, 'visible', false));
        (this.spillLights || []).forEach((L) => setTmp(L, 'visible', false));
        // stiklas: plona praleidžianti plėvelė, nemeta šešėlio (saulė patenka į kambarius)
        const glass = MATS.glass();
        for (const g of [glass, this._litGlass].filter(Boolean)) {
          setTmp(g, 'transmission', 1); setTmp(g, 'ior', 1.5); setTmp(g, 'thickness', 0);
          setTmp(g, 'roughness', 0.0); setTmp(g, 'metalness', 0); setTmp(g, 'opacity', 1);
          setTmp(g, 'transparent', false); setTmp(g, 'castShadow', false); setTmp(g, 'emissiveIntensity', 0);
          setTmp(g, 'color', new T.Color('#f4f8fa'));
        }
        // naktį – visi šviestuvai tikri (sienos jų nepraleidžia, todėl ir iš lauko langai šviečia teisingai)
        // dieną viduje – įjungti kambario šviestuvai (kaip interjero fotografijose), kitaip kambarys būna per tamsus ir grūdėtas
        const n = this._night || 0;
        const dayIn = walk && n <= 0.05;
        // įjungtų šviestuvų gaubtai / lemputės – matomai švytintys paviršiai (emiteriai), ne tik nematomi taškiniai šaltiniai
        if (n > 0.05 || dayIn) for (const [key, m] of MAT_CACHE) if (key.startsWith("glow|") && m.emissive) setTmp(m, 'emissiveIntensity', dayIn ? 2.5 : 2.5 + 3 * n);
        if (n > 0.05 || dayIn) {
          const furnOk = !this.stage || (this.stage.done && this.stage.done.has('furniture'));
          const cut = this.cutaway && !walk;
          const cp = cam.position;
          const k = dayIn ? 0.45 : n * 1.15;
          // biblioteka šviestuvą kiekvienam mėginiui renkasi atsitiktinai – viduje paliekame tik šio kambario šviestuvus, lauke – artimiausius 12
          const camRoom = walk && this.p ? this.p.rooms.find((rm) => rm.level === this.walk.level && !N.isOutdoor(rm) && rm.pts.length >= 3 && G.inPoly([cp.x * 100, cp.z * 100], rm.pts)) : null;
          const inRoom = (l) => !camRoom || G.inPoly([l.x * 100, l.z * 100], camRoom.pts);
          this.lamps.filter((l) => (!walk || inRoom(l)) && (furnOk || l.kind === 'wall') && !(cut && l.level > this.focus) && (!dayIn || (l.level === this.walk.level && l.kind !== 'out' && l.kind !== 'wall')))
            .map((l) => ({ l, d: (l.x - cp.x) ** 2 + (l.y - cp.y) ** 2 + (l.z - cp.z) ** 2 + (walk && l.level !== this.walk.level ? 900 : 0) }))
            .sort((a, b) => a.d - b.d).slice(0, 12).map((e) => e.l).forEach((l) => {
            const L = new T.PointLight(dayIn ? '#fff3e4' : l.color || '#ffcf98', l.power * k, 0, 2);
            // šviesa po gaubtu, ne jo viduje – kitaip ji sklinda tik atspindžiais ir vaizdas grūdėtas
            L.position.set(l.x, l.y - (l.kind === 'ceil' ? 0.32 : l.kind === 'floor' ? 0.22 : l.kind === 'virt' ? 0.1 : 0), l.z);
            this.scene.add(L); temp.push(L);
          });
        }
        // biblioteka (0.0.23) neteisingai indeksuoja medžiagų masyvus – tokius tinklus išskaidome pagal grupes
        const multi = [];
        this.scene.traverseVisible((m) => { if (m.isMesh && Array.isArray(m.material)) multi.push(m); });
        for (const m of multi) {
          m.updateMatrixWorld();
          const g = m.geometry, idx = g.index;
          const groups = g.groups.length ? g.groups : [{ start: 0, count: idx ? idx.count : g.attributes.position.count, materialIndex: 0 }];
          for (const gr of groups) {
            const mat = m.material[gr.materialIndex];
            if (!mat || !mat.visible) continue;
            const total = idx ? idx.count : g.attributes.position.count;
            const end = Math.min(total, gr.start + gr.count);
            if (end <= gr.start) continue;
            const ids = [];
            for (let i = gr.start; i < end; i++) ids.push(idx ? idx.getX(i) : i);
            const sg = new T.BufferGeometry();
            for (const k in g.attributes) sg.setAttribute(k, g.attributes[k]);
            sg.setIndex(ids);
            const sm = new T.Mesh(sg, mat);
            sm.matrixAutoUpdate = false;
            sm.matrix.copy(m.matrixWorld);
            sm.matrixWorld.copy(m.matrixWorld);
            sm.userData.ptTemp = true;
            this.scene.add(sm); temp.push(sm);
          }
          setTmp(m, 'visible', false);
        }
        // biblioteka nepalaiko InstancedMesh (d-furn.js baldų kopijos) – laikinai išskleidžiame į paprastus tinklus,
        // geometrija bendra, scena neperstatoma
        const insts = [];
        this.scene.traverseVisible((m) => { if (m.isInstancedMesh && m.count > 0) insts.push(m); });
        const im4 = new T.Matrix4();
        for (const m of insts) {
          m.updateMatrixWorld();
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          if (Array.isArray(m.material)) continue; // tokių d-furn.js nekuria
          // žolės kuokštai (i-site.js, ~1000 mažų neindeksuotų kopijų) bibliotekos geometrijų sujungime lūžta („Invalid typed array length“,
          // ren-spalvos) – kelio sekimo vaizde jie tik paslepiami (smulki dekoracija)
          if (m.userData.part === 'tufts') { setTmp(m, 'visible', false); continue; }
          for (let i = 0; i < m.count; i++) {
            m.getMatrixAt(i, im4);
            const sm = new T.Mesh(m.geometry, mats[0]);
            sm.matrixAutoUpdate = false;
            sm.matrix.multiplyMatrices(m.matrixWorld, im4);
            sm.matrixWorld.copy(sm.matrix);
            sm.userData.ptTemp = true;
            sm.userData.ptShared = true;
            this.scene.add(sm); temp.push(sm);
          }
          setTmp(m, 'visible', false);
        }
        // r158 dar neturi šių laukų – bibliotekai pakanka nulinio pasukimo
        if (!('backgroundRotation' in T.Scene.prototype)) { T.Scene.prototype.backgroundRotation = new T.Euler(); T.Scene.prototype.environmentRotation = new T.Euler(); }
        // laukiantis aplinkos atnaujinimas turi įvykti dabar, o ne kelių spindulių sekimo metu
        if (this._envT) { clearTimeout(this._envT); this._envT = 0; this._envKey = null; this._envFor(this.ls || lightState(40)); }
        const oldBg = this.scene.background, oldEnv = this.scene.environment;
        restore.push([this.scene, 'background', oldBg], [this.scene, 'environment', oldEnv]);
        // dieną – fotografinis HDRI dangus (įkeliamas tik dabar), kitaip / jei nepavyko – procedūrinis
        sky = (hdri && ptHdriSky(this, PT, hdriKey, 2048, 1024)) || this._ptSky(PT, 1024, 512, sunLight);
        if (hdri && !sky.isHdri) this.lastHdri = null;
        this.scene.background = sky;
        this.scene.environment = sky;
        if (o.onProgress) o.onProgress({ samples: 0, max: maxS, phase: 'scene' });
        await sleep0();
        pt = new PT.WebGLPathTracer(r);
        pt.renderToCanvas = false;
        pt.synchronizeRenderSize = false;
        pt.rasterizeScene = false;
        // be raster pakaitalo kol kompiliuojama (jis piešdavo stiklą su „transmission“ – rastro šešėliuoklės klaida, be to, gaišo laiką)
        pt.dynamicLowRes = false;
        pt.rasterizeSceneCallback = () => {};
        pt.renderDelay = 0; pt.minSamples = 0; pt.fadeDuration = 0;
        // skenuotos tekstūros 1024 px – dideliam kadrui tokios ir PT tekstūrų atlase
        pt.textureSize.set(W * H >= 1e6 ? 1024 : 512, W * H >= 1e6 ? 1024 : 512);
        pt.bounces = walk ? 6 : 4;
        pt.transmissiveBounces = 6;
        pt.filterGlossyFactor = 0.4;
        pt.multipleImportanceSampling = true;
        // sluoksniuotas atsitiktinių skaičių sąrašas palieka nekintantį „labirinto“ raštą – naudojame PCG
        pt._pathTracer.material.setDefine('RANDOM_TYPE', o.randomType != null ? o.randomType : 0);
        // vieno mėginio spinduliuotės riba – pavieniai labai šviesūs taškai nebeatsiranda (e-pt.js)
        ptPatchClamp(pt, o.maxRadiance != null ? o.maxRadiance : walk || n > 0.3 ? 6 : 40);
        // naktį (daug lempų) – šaltinis parenkamas pagal galią ÷ atstumą²; dieną interjere tai mažina saulės mėginius, todėl ne
        if (o.lightPick != null ? o.lightPick : n > 0.3) ptPatchLightPick(pt);
        pt.tiles.set(W * H > 3e6 ? 3 : 2, W * H > 3e6 ? 3 : 2);
        pt._pathTracer.setSize(W, H);
        pt.setScene(this.scene, cam);
        pt._pathTracer.setSize(W, H);
        if (o.seed) pt._pathTracer.material.seed = o.seed; // nepriklausomas etalonas matavimams
        // kraštus išlaikantis triukšmo šalinimas (e-pt.js): albedo/normalių/gylio buferiai – vieną kartą
        if (o.denoise !== false) dnz = ptMakeDenoiser(this, r, cam, W, H);
        // galutinis apdorojimas: triukšmo mažinimas + tonai + vinjetė
        qs = new T.Scene();
        const qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        finMat = new T.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: FINAL_FS, depthTest: false, depthWrite: false, uniforms: { tAcc: { value: null }, vig: { value: o.vignette != null ? o.vignette : 0.18 }, sharp: { value: o.sharp != null ? o.sharp : 0.0 }, res: { value: new T.Vector2(W, H) } } });
        quad = new T.Mesh(new T.PlaneGeometry(2, 2), finMat);
        quad.frustumCulled = false;
        qs.add(quad);
        // automatinė ekspozicija viduje ir naktį (kaip fotoaparatas): vidutinis šviesumas → vidutinė pilka
        const autoExp = o.exposure ? false : o.autoExposure != null ? o.autoExposure : walk || n > 0.3 || !!(this.lastHdri && hdri.sunK < 0.5);
        const aeAt = [1, 4, 12, 40];
        const tk = this._toneK(); // režimo pagrindinė ekspozicija × 2^EV
        setTmp(r, 'toneMappingExposure', (o.exposure || 1) * tk);
        const measure = () => {
          if (!aeRT) { aeRT = new T.WebGLRenderTarget(64, 36, { type: T.FloatType, depthBuffer: false }); aeMat = new T.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb, 1.0); }', uniforms: { t: { value: null } }, depthTest: false, depthWrite: false }); aeMat.toneMapped = false; }
          aeMat.uniforms.t.value = curTex;
          quad.material = aeMat;
          r.setRenderTarget(aeRT);
          r.render(qs, qc);
          const px = new Float32Array(64 * 36 * 4);
          r.readRenderTargetPixels(aeRT, 0, 0, 64, 36, px);
          const L = [];
          for (let i = 0; i < 64 * 36; i++) L.push(0.2126 * px[i * 4] + 0.7152 * px[i * 4 + 1] + 0.0722 * px[i * 4 + 2]);
          L.sort((a, b) => a - b);
          let sl = 0, c = 0;
          for (let i = Math.floor(L.length * 0.05); i < Math.floor(L.length * 0.97); i++) { sl += Math.log(1e-4 + L[i]); c++; }
          const avg = Math.exp(sl / Math.max(1, c));
          // ribotas stiprinimas, kol mėginių mažai – kitaip ryškinamas ir grūdėtumas
          r.toneMappingExposure = N.clamp((walk ? 0.24 : 0.16) / avg, 1, walk ? Math.min(5, 2.5 + pt.samples / 16) : 4) * tk;
        };
        const post = (toCanvas, cw, ch) => {
          const s = pt.samples;
          curTex = dnz ? dnz.run(pt.target.texture, pt.samples) : pt.target.texture;
          finMat.uniforms.tAcc.value = curTex;
          if (autoExp && aeAt.length && s >= aeAt[0]) { while (aeAt.length && s >= aeAt[0]) aeAt.shift(); measure(); }
          quad.material = finMat;
          r.setRenderTarget(null);
          if (toCanvas) {
            // peržiūra 3D lange, išlaikant kraštinių santykį
            const k = Math.min(cw / W, ch / H), vw = Math.round(W * k), vh = Math.round(H * k);
            r.setScissorTest(false);
            r.setClearColor('#16181c', 1); r.clear();
            r.setViewport((cw - vw) / 2, (ch - vh) / 2, vw, vh);
            r.render(qs, qc);
            r.setViewport(0, 0, cw, ch);
          }
        };
        let last = 0;
        const canvasSize = r.getSize(new T.Vector2());
        const syncPx = new Float32Array(4);
        const captured = new Set();
        // minSamples: interjerui ne mažiau kaip 32 mėginiai (su triukšmo šalinimu tada nebelieka dėmių), net jei viršytas laiko biudžetas
        // (bet ne ilgiau kaip 3× biudžeto; „Baigti dabar“ sustabdo visada)
        const minS = Math.min(maxS, o.minSamples || 0);
        const tLoop = performance.now();
        while (pt.samples < maxS && (performance.now() - t0 < maxT || (pt.samples < minS && performance.now() - t0 < maxT * 3))) {
          if (o.signal && o.signal.aborted) throw new Error('abort');
          if (o.stopSignal && o.stopSignal.aborted && pt.samples >= 1) break;
          pt.renderSample();
          // sinchronizuojame su vaizdo plokšte – kitaip komandos kaupiasi eilėje, laikas ir mėginiai matuojami klaidingai
          try { r.readRenderTargetPixels(pt.target, 0, 0, 1, 1, syncPx); } catch (e) { /* sinchronizavimas su GPU tik laiko matavimui – vaizdui įtakos neturi */ }
          // matavimams: vaizdas be ir su triukšmo šalinimu nurodytais mėginių skaičiais
          if (o.captureAt && Number.isInteger(pt.samples) && o.captureAt.includes(pt.samples) && !captured.has(pt.samples)) {
            captured.add(pt.samples);
            const opr = r.getPixelRatio(), os = r.getSize(new T.Vector2());
            r.setPixelRatio(1); r.setSize(W, H, false);
            quad.material = finMat; r.setRenderTarget(null);
            const res = {};
            finMat.uniforms.tAcc.value = pt.target.texture; r.render(qs, qc); res.raw = r.domElement.toDataURL('image/png');
            if (dnz) { finMat.uniforms.tAcc.value = dnz.run(pt.target.texture, pt.samples); r.render(qs, qc); res.den = r.domElement.toDataURL('image/png'); }
            r.setPixelRatio(opr); r.setSize(os.x, os.y, false);
            if (o.onCapture) await o.onCapture(pt.samples, res);
          }
          const now = performance.now();
          if (now - last > 700) {
            last = now;
            if (pt.samples >= 1) post(true, canvasSize.x, canvasSize.y);
            if (o.onProgress) o.onProgress({ samples: Math.floor(pt.samples), samplesF: pt.samples, max: maxS, phase: pt.samples > 0 ? 'trace' : pt.isCompiling ? 'compile' : 'trace', seconds: (now - t0) / 1000 });
          }
          await sleep0();
        }
        // galutinis vaizdas
        r.setPixelRatio(1);
        r.setSize(W, H, false);
        post(true, W, H);
        const url = r.domElement.toDataURL('image/jpeg', o.quality || 0.93);
        // tiesinis (HDR) kadras – kad tonų režimą ir EV būtų galima keisti be perrenderinimo (REN-02, retone)
        if (o.keepHdr !== false) this._keepHdr(curTex, W, H, finMat.uniforms, r.toneMappingExposure / tk);
        this.lastRenderMs = performance.now() - t0;
        this.lastSamples = Math.floor(pt.samples);
        if (pt.samples >= 2) this._perfSave('pt', { pxps: (pt.samples * W * H) / Math.max(0.05, (performance.now() - tLoop) / 1000), prepMs: tLoop - t0 });
        this.lastExposure = r.toneMappingExposure / tk;
        return url;
      } finally {
        r.setRenderTarget(null);
        r.setPixelRatio(oldPR);
        r.setSize(oldSize.x, oldSize.y, false);
        for (let i = restore.length - 1; i >= 0; i--) { const [obj, key, val] = restore[i]; obj[key] = val; }
        temp.forEach((L) => { this.scene.remove(L); if (L.isMesh) { if (!L.userData.ptShared) L.geometry.dispose(); } else if (L.dispose) L.dispose(); });
        try { if (pt) { pt._pathTracer.dispose(); pt._lowResPathTracer.dispose(); pt._quad.dispose(); pt._quad.material.dispose(); } } catch (e) { /* atlaisvinimas ar sustabdymas – objektas jau gali būti uždarytas; skaičiavimų tai neveikia */ }
        if (sky) sky.dispose();
        if (dnz) dnz.dispose();
        if (aeRT) { aeRT.dispose(); aeMat.dispose(); }
        if (finMat) finMat.dispose();
        if (quad) quad.geometry.dispose();
        MATS.glass().needsUpdate = true;
        this._busy = false;
        if (o.preset) this.setDaylight(saved);
        this.dirty = true;
      }
    }

    /* ---------- Video apžiūra ---------- */
    canRecord() {
      return !!(window.MediaRecorder && this.renderer.domElement.captureStream && ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'].some((t) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)));
    }
    /** Įrašo skrydį aplink namą ('orbit') arba apžiūrą lauke ir viduje ('tour'). Grąžina Blob. */
    async recordVideo(o = {}) {
      if (!this.canRecord()) throw new Error('nosupport');
      if (this._busy) throw new Error('busy');
      const W = o.w || 1280, H = o.h || 720, fps = o.fps || 30;
      const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'].find((t) => MediaRecorder.isTypeSupported(t));
      const shots = this._tourShots(o.kind || 'tour', o.seconds, W / H);
      if (!shots.length) throw new Error('empty');
      const total = shots.reduce((s, x) => s + x.dur, 0);
      const r = this.renderer, el = r.domElement;
      this._busy = true;
      const oldSize = r.getSize(new T.Vector2()), oldPR = r.getPixelRatio();
      const keep = { mode: this.mode, cut: this.cutaway, fov: this.cam.fov, near: this.cam.near, asp: this.cam.aspect, pos: this.cam.position.clone(), q: this.cam.quaternion.clone() };
      let rec = null, stream = null;
      try {
        r.setPixelRatio(1);
        r.setSize(W, H, false);
        this.cam.aspect = W / H;
        this.cutaway = false;
        stream = el.captureStream(fps);
        rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: o.bitrate || (W >= 1900 ? 12e6 : 6e6) });
        const chunks = [];
        rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
        const stopped = new Promise((res) => (rec.onstop = res));
        rec.start(1000);
        const t0 = performance.now();
        let cur = null;
        await new Promise((res, rej) => {
          const step = () => {
            if (o.signal && o.signal.aborted) return rej(new Error('abort'));
            let t = (performance.now() - t0) / 1000;
            if (t >= total) return res();
            let k = 0;
            while (k < shots.length - 1 && t >= shots[k].dur) { t -= shots[k].dur; k++; }
            const sh = shots[k];
            if (cur !== sh) {
              cur = sh;
              this.mode = sh.walk ? 'walk' : 'orbit';
              if (sh.walk) this.walk.level = sh.level;
              this.cam.fov = sh.fov; this.cam.near = sh.walk ? 0.05 : 0.1;
              this._updateVisibility(); this._applyLight(); this._nightMats();
            }
            const f = sh.at(N.clamp(t / sh.dur, 0, 1));
            this.cam.position.copy(f.pos);
            this.cam.lookAt(f.look);
            this.cam.updateProjectionMatrix();
            if (this.lampLights.length) this._assignLamps();
            this.sky.position.copy(this.cam.position);
            r.render(this.scene, this.cam);
            if (o.onProgress) o.onProgress(Math.min(1, (performance.now() - t0) / 1000 / total));
            requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        });
        rec.stop();
        await stopped;
        return new Blob(chunks, { type: mime.split(';')[0] });
      } finally {
        if (rec && rec.state !== 'inactive') { try { rec.stop(); } catch (_) { /* atlaisvinimas ar sustabdymas – objektas jau gali būti uždarytas; skaičiavimų tai neveikia */ } }
        if (stream) stream.getTracks().forEach((t) => t.stop());
        r.setPixelRatio(oldPR);
        r.setSize(oldSize.x, oldSize.y, false);
        this.mode = keep.mode; this.cutaway = keep.cut;
        this.cam.fov = keep.fov; this.cam.near = keep.near; this.cam.aspect = keep.asp;
        this.cam.position.copy(keep.pos); this.cam.quaternion.copy(keep.q);
        this.cam.updateProjectionMatrix();
        this._busy = false;
        this._updateVisibility(); this._applyLight(); this._nightMats();
        this.dirty = true;
      }
    }
    _tourShots(kind, seconds, aspect) {
      const shots = [];
      if (kind === 'orbit') { shots.push(this._orbitShot(seconds || 16, false, aspect)); return shots; }
      const od = 9;
      shots.push(this._orbitShot(od, true, aspect));
      const w = this._walkShot(seconds ? Math.max(6, seconds - od) : 20);
      if (w) shots.push(w);
      return shots;
    }
    _orbitShot(dur, partial, aspect) {
      const p = this.p;
      const b = this._bbox();
      const top = p ? Math.max(0, ...p.levels.map((l) => l.idx)) : 0;
      const H = p ? M(N.levelZ(p, top) + (N.getLevel(p, top) || { height: 280 }).height) + 2.5 : 6;
      const target = new T.Vector3(M((b.x0 + b.x1) / 2), Math.min(H * 0.35, 3), M((b.y0 + b.y1) / 2));
      const R = Math.max(4, Math.hypot(M(b.w), M(b.h), H) / 2);
      const fov = 42;
      const asp = Math.max(0.5, aspect || this.cam.aspect);
      const rad0 = (R / Math.sin((fov * D2R) / 2)) * (asp < 1 ? 1 / asp : 1) * 0.92;
      const th0 = this.mode === 'orbit' ? this.orbit.theta : 0.62;
      const sweep = partial ? Math.PI * 0.85 : Math.PI * 2;
      return {
        dur, fov, walk: false,
        at: (t) => {
          const e = partial ? t * t * (3 - 2 * t) : t;
          const th = th0 + sweep * e;
          const ph = 1.1 - 0.14 * Math.sin(t * Math.PI);
          const rad = rad0 * (1.04 - 0.1 * t);
          const pos = new T.Vector3(target.x + rad * Math.sin(ph) * Math.sin(th), target.y + rad * Math.cos(ph), target.z + rad * Math.sin(ph) * Math.cos(th));
          return { pos, look: target };
        },
      };
    }
    /** Kelias per kambarius pro duris (pirmas aukštas): nuo įėjimo, aplankant didesnius kambarius. */
    _walkShot(maxDur, li0) {
      const p = this.p;
      if (!p) return null;
      const li = li0 != null ? li0 : N.getLevel(p, 0) ? 0 : this.focus;
      const g = N.levelGeom(p, li);
      const rooms = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3);
      if (!rooms.length) return null;
      const roomAt = (pt) => rooms.find((r) => G.inPoly(pt, r.pts));
      const area = (r) => Math.abs(G.area(r.pts));
      // taikinys kambaryje – laisviausia vieta (toliau nuo baldų ir sienų), ne centras, kur dažnai stovi lova ar stalas
      const freePoint = (r) => {
        let c0 = N.labelPoint ? N.labelPoint(r.pts) : G.centroid(r.pts);
        if (!G.inPoly(c0, r.pts)) c0 = G.centroid(r.pts);
        const its = p.items.filter((it) => {
          const def = N.ITEMS[it.cat];
          return it.level === li && def && !def.ceiling && it.cat !== 'rug' && G.inPoly([it.x, it.y], r.pts);
        });
        const b = G.bbox(r.pts);
        let best = null;
        for (let x = b.x0 + 35; x <= b.x1 - 35; x += 20) for (let y = b.y0 + 35; y <= b.y1 - 35; y += 20) {
          const q = [x, y];
          if (!G.inPoly(q, r.pts)) continue;
          let clr = 1e9;
          for (let i = 0; i < r.pts.length; i++) clr = Math.min(clr, G.proj(r.pts[i], r.pts[(i + 1) % r.pts.length], q).d);
          for (const it of its) {
            const def = N.ITEMS[it.cat];
            const w = it.w || def.w, d = it.d || def.d, a = -((it.rot || 0) * Math.PI) / 180;
            const dx0 = x - it.x, dy0 = y - it.y;
            const lx = dx0 * Math.cos(a) - dy0 * Math.sin(a), ly = dx0 * Math.sin(a) + dy0 * Math.cos(a);
            clr = Math.min(clr, Math.hypot(Math.max(0, Math.abs(lx) - w / 2), Math.max(0, Math.abs(ly) - d / 2)));
          }
          const score = Math.min(clr, 110) - 0.12 * G.dist(q, c0);
          if (!best || score > best.s) best = { s: score, q };
        }
        return best ? best.q : c0;
      };
      const cen = new Map(rooms.map((r) => [r.id, freePoint(r)]));
      const adj = new Map(rooms.map((r) => [r.id, []]));
      let entry = null;
      for (const at of g.openings) {
        if (!at.o || at.o.kind !== 'door' || !at.wall) continue;
        const w = at.wall, Lw = G.dist(w.a, w.b);
        if (Lw < 1) continue;
        const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = [-u[1], u[0]];
        const c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along];
        const off = w.t / 2 + 45;
        const q1 = [c[0] + n[0] * off, c[1] + n[1] * off], q2 = [c[0] - n[0] * off, c[1] - n[1] * off];
        const r1 = roomAt(q1), r2 = roomAt(q2);
        if (r1 && r2 && r1 !== r2) {
          adj.get(r1.id).push({ to: r2, pts: [q1, c, q2] });
          adj.get(r2.id).push({ to: r1, pts: [q2, c, q1] });
        } else if (!!r1 !== !!r2) {
          const rm = r1 || r2;
          if (!entry || /hall|entry/.test(rm.type)) entry = { room: rm, inPt: r1 ? q1 : q2 };
        }
      }
      const small = (r) => area(r) < 5e4 || ['wardrobe', 'storage', 'tech', 'wc', 'hall', 'corridor', 'laundry', 'garage'].includes(r.type);
      const PRI = { living: 3, kitchen: 2.4, dining: 2.2, bedroom: 1.3, kids: 1.2, office: 1.1 };
      const want = (r) => area(r) * (PRI[r.type] || 1);
      let cur = entry ? entry.room : rooms.reduce((a, b) => (area(b) > area(a) ? b : a));
      const route = [];
      if (entry) route.push(entry.inPt);
      route.push(cen.get(cur.id));
      const visited = new Set([cur.id]);
      rooms.forEach((r) => { if (small(r)) visited.add(r.id); });
      const maxLen = maxDur * 100;
      let len = 0;
      const add = (pts) => { for (const q of pts) { len += G.dist(route[route.length - 1], q); route.push(q); } };
      for (let guard = 0; guard < 30 && len < maxLen; guard++) {
        const prev = new Map([[cur.id, null]]);
        let layer = [cur], found = null;
        while (layer.length && !found) {
          const next = [], cands = [];
          for (const r of layer) for (const e of adj.get(r.id)) {
            if (prev.has(e.to.id)) continue;
            prev.set(e.to.id, { from: r, e });
            next.push(e.to);
            if (!visited.has(e.to.id)) cands.push(e.to);
          }
          if (cands.length) found = cands.reduce((a, b) => (want(b) > want(a) ? b : a));
          layer = next;
        }
        if (!found) break;
        const chain = [];
        for (let x = found; prev.get(x.id); x = prev.get(x.id).from) chain.unshift({ e: prev.get(x.id).e, to: x });
        for (const st of chain) { add(st.e.pts); add([cen.get(st.to.id)]); visited.add(st.to.id); }
        cur = found;
      }
      if (route.length < 2) {
        // vienas kambarys – lėtas posūkis jo centre
        const c = route[0];
        route.push([c[0] + 1, c[1]]);
      }
      // glotnus kelias (Catmull-Rom)
      const pts = [];
      for (let i = 0; i < route.length - 1; i++) {
        const p0 = route[Math.max(0, i - 1)], p1 = route[i], p2 = route[i + 1], p3 = route[Math.min(route.length - 1, i + 2)];
        const segL = G.dist(p1, p2);
        const nseg = Math.max(2, Math.ceil(segL / 15));
        for (let k = 0; k < nseg; k++) {
          const t = k / nseg, t2 = t * t, t3 = t2 * t;
          const f = (a, b, c2, d) => 0.5 * (2 * b + (-a + c2) * t + (2 * a - 5 * b + 4 * c2 - d) * t2 + (-a + 3 * b - 3 * c2 + d) * t3);
          pts.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
        }
      }
      pts.push(route[route.length - 1]);
      const S = [0];
      for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + G.dist(pts[i - 1], pts[i]));
      const Ltot = S[S.length - 1];
      const single = Ltot < 30;
      // kryptis – žvilgsnis ~1,3 m į priekį, išlyginta
      const yaw = [];
      let j = 0;
      for (let i = 0; i < pts.length; i++) {
        while (j < pts.length - 1 && S[j] - S[i] < 130) j++;
        const dx = pts[j][0] - pts[i][0], dy = pts[j][1] - pts[i][1];
        yaw.push(Math.hypot(dx, dy) > 1 ? Math.atan2(dy, dx) : i ? yaw[i - 1] : 0);
      }
      for (let i = 1; i < yaw.length; i++) { while (yaw[i] - yaw[i - 1] > Math.PI) yaw[i] -= 2 * Math.PI; while (yaw[i] - yaw[i - 1] < -Math.PI) yaw[i] += 2 * Math.PI; }
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 1; i < yaw.length; i++) yaw[i] = yaw[i - 1] + (yaw[i] - yaw[i - 1]) * 0.25;
        for (let i = yaw.length - 2; i >= 0; i--) yaw[i] = yaw[i + 1] + (yaw[i] - yaw[i + 1]) * 0.25;
      }
      // matomumas: jei žvilgsnis remiasi į sieną arčiau nei ~1,6 m, pasukame į laisvesnę kryptį (iki ±90°, po išlyginimo, tada dar kartą švelniai išlyginama), 2D spinduliai pro durų angas
      if (!single) {
        const gaps = new Map();
        for (const at of g.openings) if (at.wall && at.o && at.o.kind !== 'window') { const hw = (at.o.w || 90) / 2; (gaps.get(at.wall) || gaps.set(at.wall, []).get(at.wall)).push([at.along - hw, at.along + hw]); }
        const segs = g.walls.map((w) => ({ a: w.a, b: w.b, L: G.dist(w.a, w.b), t: w.t || 10, gp: gaps.get(w) || [] })).filter((s) => s.L > 1);
        const free = (q, a) => {
          const dx = Math.cos(a), dy = Math.sin(a);
          let best = 600;
          for (const s of segs) {
            const ex = s.b[0] - s.a[0], ey = s.b[1] - s.a[1];
            const den = dx * ey - dy * ex;
            if (Math.abs(den) < 1e-9) continue;
            const wx = s.a[0] - q[0], wy = s.a[1] - q[1];
            const tr = (wx * ey - wy * ex) / den, u = (wx * dy - wy * dx) / den;
            if (tr <= 0 || u < 0 || u > 1 || tr >= best) continue;
            const al = u * s.L;
            if (s.gp.some(([g0, g1]) => al > g0 + 5 && al < g1 - 5)) continue;
            best = Math.max(0, tr - s.t / 2);
          }
          return best;
        };
        let prev = null; // tęstinumas: nešokinėjame tarp kairės ir dešinės
        for (let i = 0; i < pts.length; i++) {
          const a0 = yaw[i];
          if (free(pts[i], a0) >= 160) { prev = null; continue; }
          let bestA = a0, bestS = -1e9;
          for (let k = -9; k <= 9; k++) {
            const a = a0 + (k * Math.PI) / 18; // 10° žingsnis, iki ±90°
            let dp = 0;
            if (prev != null) { dp = Math.abs(a - prev) % (2 * Math.PI); if (dp > Math.PI) dp = 2 * Math.PI - dp; }
            const sc = Math.min(free(pts[i], a), 400) / 100 - Math.abs(k) * 0.12 - dp * 1.5;
            if (sc > bestS) { bestS = sc; bestA = a; }
          }
          yaw[i] = prev = bestA;
        }
        for (let i = 1; i < yaw.length; i++) { while (yaw[i] - yaw[i - 1] > Math.PI) yaw[i] -= 2 * Math.PI; while (yaw[i] - yaw[i - 1] < -Math.PI) yaw[i] += 2 * Math.PI; }
        for (let i = 1; i < yaw.length; i++) yaw[i] = yaw[i - 1] + (yaw[i] - yaw[i - 1]) * 0.5;
        for (let i = yaw.length - 2; i >= 0; i--) yaw[i] = yaw[i + 1] + (yaw[i] - yaw[i + 1]) * 0.5;
        // sukimosi greičio riba ~180°/s didžiausiu ėjimo greičiu (pirmyn ir atgal – galioja visoms poroms)
        const vMax = (1.15 * Ltot) / N.clamp(Ltot / 100 / 0.95, 6, maxDur * 1.15);
        const lim = (i, k) => ((Math.PI) * G.dist(pts[i], pts[k])) / Math.max(1, vMax);
        for (let i = 1; i < yaw.length; i++) { const D = lim(i, i - 1); yaw[i] = yaw[i - 1] + N.clamp(yaw[i] - yaw[i - 1], -D, D); }
        for (let i = yaw.length - 2; i >= 0; i--) { const D = lim(i, i + 1); yaw[i] = yaw[i + 1] + N.clamp(yaw[i] - yaw[i + 1], -D, D); }
      }
      const eye = M(N.levelZ(p, li)) + 1.58;
      const dur = single ? Math.min(12, maxDur) : N.clamp(Ltot / 100 / 0.95, 6, maxDur * 1.15);
      return {
        dur, fov: 68, walk: true, level: li,
        at: (t) => {
          let s = Ltot * (0.7 * t + 0.3 * t * t * (3 - 2 * t));
          let i = 0;
          while (i < S.length - 2 && S[i + 1] < s) i++;
          const segL = S[i + 1] - S[i] || 1, f = N.clamp((s - S[i]) / segL, 0, 1);
          const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f;
          let a = yaw[i] + (yaw[i + 1] - yaw[i]) * f;
          if (single) a = yaw[0] + t * Math.PI * 1.6;
          const pos = new T.Vector3(M(x), eye, M(y));
          return { pos, look: new T.Vector3(pos.x + Math.cos(a), eye - 0.08, pos.z + Math.sin(a)) };
        },
      };
    }

    dispose() {
      cancelAnimationFrame(this._raf);
      clearTimeout(this._envT);
      this.lampLights.forEach((L) => { this.scene.remove(L); L.dispose(); });
      this.lampLights = [];
      (this.spillLights || []).forEach((S) => { this.scene.remove(S, S.target); S.dispose(); });
      this.spillLights = [];
      if (this._fixG) { this.scene.remove(this._fixG); this._fixG.traverse((o) => o.isMesh && o.geometry.dispose()); }
      if (this._fixMats) { this._fixMats.body.dispose(); this._fixMats.glow.dispose(); }
      if (this._litGlass) this._litGlass.dispose();
      if (this._pm) this._pm.dispose();
      clearTimeout(this._deb); this._debT = null;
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
  N.View3D.version = '1.1';
  N.View3D.toneMode = 'neutral';
  /** Kelių spindulių sekimo biblioteka kraunama tik prireikus (atidarius nuotraukos dialogą). */
  let PT_LOADING = null;
  N.View3D.loadPathTracer = () => {
    if (window.THREE_PT) return Promise.resolve(window.THREE_PT);
    if (!PT_LOADING) PT_LOADING = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'vendor/pathtracer.min.js';
      s.onload = () => (window.THREE_PT ? res(window.THREE_PT) : rej(new Error('pt-load')));
      s.onerror = () => { PT_LOADING = null; rej(new Error('pt-load')); };
      document.head.appendChild(s);
    });
    return PT_LOADING;
  };
})();
