  /* ---------- V2-E5 (agentas S1): sijos ir kolonos (p.supports, N.Core.Structure) ---------- */
  /** Sija – po perdanga virš savo aukšto (apačia = lubos − profilio aukštis), kolona – nuo aukšto grindų iki sijos apačios.
   *  Matmenys – iš lentelės (beam.rows / column.rows: bMm, hMm); medžiaga: plienas – tamsiai pilkas metalas, GL24h – mediena. */
  function buildSupports(ctx) {
    const { p, batch } = ctx, S = N.Core && N.Core.Structure;
    if (!S || !(p.supports || []).length) { if (S) S.last3d = { beams: 0, cols: 0 }; return; }
    const lv = new Set(p.levels.map((l) => l.idx).filter((i) => N.levelPolys(p, i).length));
    const steel = plain('#5d636b', { metalness: 0.6, roughness: 0.45 }), wood = plain('#c99a62', { roughness: 0.7 });
    const top = (li) => zOf(p, li) + LVL(p, li).height; // cm – lubų (perdangos apačios) aukštis
    let nb = 0, nc = 0;
    S.allBeams(p).forEach((b) => {
      if (!lv.has(b.level)) return;
      const R = S.beamRow(b), L = G.dist(b.a, b.b);
      if (L < 1) return;
      const u = [(b.b[0] - b.a[0]) / L, (b.b[1] - b.a[1]) / L], n = [-u[1], u[0]], hw = (R.bMm || 200) / 20;
      const y1 = M(top(b.level)) - 0.004, y0 = M(top(b.level) - (R.hMm || 200) / 10);
      const m = R.mat === 'glulam' ? wood : steel, mats = { pn: m, nn: m, end0: m, end1: m, bot: m };
      batch.obox({ stage: 'shell', level: b.level, part: 'beam' }, b.a, u, n, 0, L, -hw, hw, y0, y1, mats);
      nb++;
    });
    S.allCols(p).forEach((c) => {
      if (!lv.has(c.level)) return;
      const R = S.colRow(c), hw = (R.bMm || 100) / 20;
      const bm = S.allBeams(p).find((b) => b.id === c.beam);
      const zt = top(c.level) - (bm && bm.level === c.level ? (S.beamRow(bm).hMm || 200) / 10 : 0);
      const mats = { pn: steel, nn: steel, end0: steel, end1: steel, top: steel };
      batch.obox({ stage: 'shell', level: c.level, part: 'column' }, [c.x, c.y], [1, 0], [0, 1], -hw, hw, -hw, hw, M(zOf(p, c.level)), M(zt), mats);
      nc++;
    });
    S.last3d = { beams: nb, cols: nc };
  }

