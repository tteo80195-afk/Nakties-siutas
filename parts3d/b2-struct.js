  /* ---------- V2-E5 (agentas S1): sijos ir kolonos (p.supports, N.Core.Structure) ---------- */
  /** Sija – po perdanga virš savo aukšto (apačia = lubos − profilio aukštis), kolona – nuo aukšto grindų iki sijos apačios.
   *  Matmenys – iš lentelės (beam.rows / column.rows: bMm, hMm); medžiaga: plienas – tamsiai pilkas metalas, GL24h – mediena.
   *  Kiekviena atrama – atskiras tinklelis su userData.pick {kind: 'support', id} (pasirenkama pele; ctx.pick – pažymėjimo rėmeliui). */
  function buildSupports(ctx) {
    const { p, root } = ctx, S = N.Core && N.Core.Structure;
    if (!S || !(p.supports || []).length) { if (S) S.last3d = { beams: 0, cols: 0 }; return; }
    const lv = new Set(p.levels.map((l) => l.idx).filter((i) => N.levelPolys(p, i).length));
    const steel = plain('#5d636b', { metalness: 0.6, roughness: 0.45 }), wood = plain('#c99a62', { roughness: 0.7 });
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
    S.allBeams(p).forEach((b) => {
      if (!lv.has(b.level)) return;
      const R = S.beamRow(b), L = G.dist(b.a, b.b);
      if (L < 1) return;
      const u = [(b.b[0] - b.a[0]) / L, (b.b[1] - b.a[1]) / L], h = M((R.hMm || 200) / 10), w = M((R.bMm || 200) / 10);
      const y1 = M(top(b.level)) - 0.004;
      add(new T.BoxGeometry(M(L), h, w), R.mat === 'glulam' ? wood : steel, M((b.a[0] + b.b[0]) / 2), y1 - h / 2, M((b.a[1] + b.b[1]) / 2), Math.atan2(-u[1], u[0]),
        { stage: 'shell', level: b.level, part: 'beam', pick: { kind: 'support', id: b.id } });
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

