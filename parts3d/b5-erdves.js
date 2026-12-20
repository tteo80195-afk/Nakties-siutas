  /* ================= E13b (P): tuštuma (antresolė) ir neįrengta pastogė 3D (app/js/p-erdves.js) =================
     Tuštuma: grindų ir perdangos nėra – lieka tik jos lubos (aukšto lubos ar nuožulnios pastogėje); apatinio aukšto patalpa po ja –
     be lubų toje vietoje (voidCeilOf: visa po tuštuma – lubų nėra, tuštuma patalpos viduje – anga lubose, dalinis persidengimas – iškilios
     tuštumos sankirta). Turėklas (stiklas + porankis, 1 m) – tuštumos kraštuose prie atvirų tos pačios aukšto patalpų (N.levelGeom rails). */
  function voidInset(pts, d) {
    const c = G.centroid(pts);
    return pts.map((v) => { const dx = c[0] - v[0], dy = c[1] - v[1], L = Math.hypot(dx, dy) || 1; return [v[0] + (dx / L) * d, v[1] + (dy / L) * d]; });
  }
  function voidConvex(q) {
    const s0 = G.area(q) > 0 ? 1 : -1;
    return q.every((v, i) => { const a = q[(i + q.length - 1) % q.length], c = q[(i + 1) % q.length]; return ((v[0] - a[0]) * (c[1] - v[1]) - (v[1] - a[1]) * (c[0] - v[0])) * s0 >= -1e-6; });
  }
  function voidClip(subj, clip) { // Sutherland–Hodgman: subj ∩ iškilus clip
    const s0 = G.area(clip) > 0 ? 1 : -1;
    let out = subj;
    for (let i = 0; i < clip.length && out.length; i++) {
      const A = clip[i], B = clip[(i + 1) % clip.length], inp = out;
      const side = (q) => s0 * ((B[0] - A[0]) * (q[1] - A[1]) - (B[1] - A[1]) * (q[0] - A[0]));
      out = [];
      for (let k = 0; k < inp.length; k++) {
        const P = inp[k], Q = inp[(k + 1) % inp.length], sp = side(P), sq = side(Q);
        if (sp >= 0) out.push(P);
        if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); }
      }
    }
    return out;
  }
  /** Patalpos r lubos po aukšto r.level + 1 tuštumomis: { skip – lubų visai nėra, holes – angos lubose }. */
  function voidCeilOf(p, r) {
    const res = { skip: false, holes: [] };
    if (!N.isVoid) return res;
    const vs = p.rooms.filter((q) => q.level === r.level + 1 && N.isVoid(q) && q.pts.length >= 3);
    if (!vs.length) return res;
    const ri = voidInset(r.pts, 3);
    for (const v of vs) {
      if (ri.every((q) => G.inPoly(q, v.pts))) { res.skip = true; return res; }
      const vi = voidInset(v.pts, 3);
      if (vi.every((q) => G.inPoly(q, r.pts))) { res.holes.push(v.pts); continue; }
      if (!ri.some((q) => G.inPoly(q, v.pts)) && !vi.some((q) => G.inPoly(q, r.pts))) continue;
      const c = voidConvex(v.pts) ? voidClip(r.pts, v.pts) : voidConvex(r.pts) ? voidClip(v.pts, r.pts) : [];
      if (c.length >= 3 && G.absArea(c) > 100) {
        if (G.absArea(c) >= G.absArea(r.pts) * 0.98) { res.skip = true; return res; }
        res.holes.push(voidInset(c, 0.5));
      }
    }
    return res;
  }
  /** Tuštumos lubos (pati tuštuma grindų neturi): aukšto lubos arba nuožulnios pastogėje; spustelėjus – parenkama tuštuma. */
  function buildVoidCeil(ctx, li, r, L, z0, pick) {
    const { root } = ctx;
    const cm = matOf(r.ceil || 'ceil-gk-white', { side: T.BackSide });
    const ce = new T.Mesh(flatGeo(r.pts, M(z0 + L.height) - 0.003, []), cm);
    (ctx.ceils || (ctx.ceils = [])).push({ mesh: ce, room: r, level: li, y: M(z0 + L.height) - 0.003, holes: [] });
    atticCeil(ctx, li, r, ce);
    ce.receiveShadow = true;
    Object.assign(ce.userData, { stage: 'interior', level: li, part: 'ceil', pick, disposable: true });
    root.add(ce); ctx.pick.set(r.id, ce);
  }
  /** Antresolės turėklai: grūdinto stiklo plokštė ir porankis, aukštis 1 m nuo grindų (STR – ≥ 0,9 m). */
  function buildVoidRails(ctx) {
    const { p, root } = ctx;
    if (!N.voidRails) return;
    const glass = plain('#cfe3ee', { roughness: 0.1, metalness: 0, transparent: true, opacity: 0.35 }), steel = MATS.metal('#9aa0a6');
    p.levels.forEach((l) => {
      const rs = N.voidRails(p, l.idx);
      if (!rs.length) return;
      const y0 = M(N.levelZ(p, l.idx));
      rs.forEach((q) => {
        const L = G.dist(q.a, q.b);
        if (L < 5) return;
        const u = [(q.b[0] - q.a[0]) / L, (q.b[1] - q.a[1]) / L], rot = Math.atan2(-u[1], u[0]);
        const cx = M((q.a[0] + q.b[0]) / 2), cz = M((q.a[1] + q.b[1]) / 2);
        const add = (geo, mat, y) => {
          const m = new T.Mesh(geo, mat);
          m.position.set(cx, y, cz); m.rotation.y = rot;
          m.castShadow = !mat.transparent; m.receiveShadow = true;
          Object.assign(m.userData, { stage: 'interior', level: l.idx, part: 'rail', disposable: true });
          root.add(m);
        };
        add(new T.BoxGeometry(M(L), 0.9, 0.012), glass, y0 + 0.05 + 0.45);
        add(new T.BoxGeometry(M(L), 0.05, 0.05), steel, y0 + 0.975);
      });
    });
  }
