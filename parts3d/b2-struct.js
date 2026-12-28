  /* ---------- V2-E5 (agentas S1): sijos ir kolonos (p.supports, N.Core.Structure) ---------- */
  /** Sija – po perdanga virš savo aukšto (apačia = lubos − profilio aukštis), kolona – nuo aukšto grindų iki sijos apačios.
   *  Matmenys – iš lentelės (beam.rows / column.rows: bMm, hMm); medžiaga: plienas – tamsiai pilkas metalas, GL24h – mediena.
   *  Kiekviena atrama – atskiras tinklelis su userData.pick {kind: 'support', id} (pasirenkama pele; ctx.pick – pažymėjimo rėmeliui). */
  /** T77: viršutinio aukšto lubos medinėmis sijomis (aukšto ceil: 'timber') – C24 50×200 kas 60 cm virš lubų, trumpesne kryptimi. */
  function buildTimberCeil(ctx) {
    const { p, root } = ctx, S = N.Core && N.Core.Structure;
    if (!S || !S.ceilTimber || (N.ROOF_TYPES[(p.roof || {}).type] || {}).flat) return 0;
    const top = N.topLevel(p);
    if (!S.ceilTimber(p, top)) return 0;
    const wood = plain('#c99a62', { roughness: 0.75 }), y0 = M(zOf(p, top) + LVL(p, top).height) + 0.002, h = 0.2, w = 0.05;
    let n = 0;
    N.coverRects(N.levelPolys(p, top)).forEach((r) => {
      const W = r[2] - r[0], D = r[3] - r[1], alongX = W <= D; // sija eina trumpesne kryptimi
      const L = alongX ? W : D, cnt = Math.max(1, Math.floor((alongX ? D : W) / 60));
      for (let k = 0; k <= cnt; k++) {
        const off = Math.min((alongX ? D : W) - 3, k * 60 + 3);
        const m = new T.Mesh(new T.BoxGeometry(alongX ? M(L) : w, h, alongX ? w : M(L)), wood);
        m.position.set(alongX ? M(r[0] + W / 2) : M(r[0] + off), y0 + h / 2, alongX ? M(r[1] + off) : M(r[1] + D / 2));
        m.castShadow = true; m.receiveShadow = true;
        Object.assign(m.userData, { stage: 'shell', level: top, part: 'ceiljoist', disposable: true });
        root.add(m); n++;
      }
    });
    return n;
  }
  function buildSupports(ctx) {
    const { p, root } = ctx, S = N.Core && N.Core.Structure;
    if (S) S.lastJoists3d = buildTimberCeil(ctx);
    if (!S || !(p.supports || []).length) { if (S) S.last3d = { beams: 0, cols: 0 }; return; }
    const lv = new Set(p.levels.map((l) => l.idx).filter((i) => N.levelPolys(p, i).length));
    const steel = plain('#5d636b', { metalness: 0.6, roughness: 0.45 }), wood = plain('#c99a62', { roughness: 0.7 }), gkClad = plain('#eeece6', { roughness: 0.9 });
    const top = (li) => zOf(p, li) + LVL(p, li).height; // cm – lubų (perdangos apačios) aukštis
    const add = (geo, mat, x, y, z, rotY, ud) => {
      const m = new T.Mesh(geo, mat);
      m.position.set(x, y, z); m.rotation.y = rotY || 0;
      m.castShadow = true; m.receiveShadow = true;
      Object.assign(m.userData, ud, { disposable: true });
      root.add(m); if (!ctx.pick.has(ud.pick.id)) ctx.pick.set(ud.pick.id, m);
      return m;
    };
    let nb = 0, nc = 0;
    const placed = [];
    /** Mažiausias atstumas tarp dviejų atkarpų plane (cm); 0 – kertasi. */
    const segGap = (a, b, c, d) => {
      const o = (p1, p2, p3) => (p2[0] - p1[0]) * (p3[1] - p1[1]) - (p2[1] - p1[1]) * (p3[0] - p1[0]);
      if (o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0) return 0;
      return Math.min(G.proj(a, b, c).d, G.proj(a, b, d).d, G.proj(c, d, a).d, G.proj(c, d, b).d);
    };
    S.allBeams(p).forEach((b) => {
      if (!lv.has(b.level)) return;
      const R = S.beamRow(b), L = G.dist(b.a, b.b);
      if (L < 1) return;
      const u = [(b.b[0] - b.a[0]) / L, (b.b[1] - b.a[1]) / L], h = M((R.hMm || 200) / 10), w = M((R.bMm || 200) / 10);
      // Kokybė 10: sijos viršus 4 mm perdangoje (ne ties lubų plokštuma – kitaip z-fighting); matoma dalis po lubomis ta pati
      // FABLE-A (BAIGTA 10, shell/beam ↔ shell/beam): susikertančių sijų viršūs buvo toje pačioje plokštumoje – kiekviena sija, kertanti
      // anksčiau pastatytą to paties aukšto siją, įleidžiama į perdangą 4 mm giliau (apačia ir matoma dalis nesikeičia)
      const wc = (R.bMm || 200) / 10, rank = placed.filter((q) => q.level === b.level && segGap(q.a, q.b, b.a, b.b) < (q.w + wc) / 2 + 1).length;
      placed.push({ level: b.level, a: b.a, b: b.b, w: wc });
      const ex = 0.008 + rank * 0.004, y1 = M(top(b.level)) + 0.004 + rank * 0.004;
      // APDAILA (kritika S36): plieninė sija po lubomis – aptaisyta GK (2 × 12,5 mm) ir nudažyta (balta), ne plika plieninė; klijuota mediena lieka matoma
      const clad = R.mat !== 'glulam', cx = clad ? 0.05 : 0;
      add(new T.BoxGeometry(M(L) - 0.006, h + ex + cx, w + cx), R.mat === 'glulam' ? wood : gkClad, M((b.a[0] + b.b[0]) / 2), y1 - (h + ex + cx) / 2 + (clad ? 0.004 : 0), M((b.a[1] + b.b[1]) / 2), Math.atan2(-u[1], u[0]),
        { stage: 'shell', level: b.level, part: 'beam', clad, pick: { kind: 'support', id: b.id } });
      nb++;
    });
    S.allCols(p).forEach((c) => {
      if (!lv.has(c.level)) return;
      const R = S.colRow(c), w = M((R.bMm || 100) / 10);
      const bm = S.allBeams(p).find((b) => b.id === c.beam);
      const zt = top(c.level) - (bm && bm.level === c.level ? (S.beamRow(bm).hMm || 200) / 10 : 0), z0 = zOf(p, c.level), h = M(zt - z0);
      add(new T.BoxGeometry(w, h, w), steel, M(c.x), M(z0) + h / 2, M(c.y), 0, { stage: 'shell', level: c.level, part: 'column', pick: { kind: 'support', id: c.id } });
      nc++;
    });
    // padiniai pamatai po apatinėmis kolonomis (matosi pakėlus žemę / rūsyje)
    const conc = matOf('raw-concrete');
    let np = 0;
    (S.pads ? S.pads(p) : []).forEach((q) => {
      const s = M(q.size), h = M(q.z1 - q.z0);
      add(new T.BoxGeometry(s, h, s), conc, M(q.x), M(q.z0) + h / 2, M(q.y), 0, { stage: 'found', level: q.level, part: 'pad', pick: { kind: 'support', id: q.col.id } }); // spustelėjus padą – pažymima kolona
      np++;
    });
    S.last3d = { beams: nb, cols: nc, pads: np };
  }

