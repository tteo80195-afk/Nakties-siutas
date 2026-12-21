  /* ================= E3.4 (P): nuovažos 3D (app/js/nuovaza.js, p.ramps) =================
     Nuovažos plokštė (nuolydis pagal ašies ilgį), atraminės sienutės iki žemės + 10 cm, turėklai gilioje dalyje, latakas ir
     vartų sienelė apačioje. Žemė (reljefo tinklelis) nuovažos neiškerpa, todėl „angai“ žemėje – trafareto kaukė: kaukė žemės
     lygyje pažymi matomą angą (stencil = 1), antras tinklelis ten išvalo gylį, tada piešiama nuovaža (renderOrder 10 → 11 → 12). */
  let rampMaskMats = null;
  function rampMasks() {
    if (rampMaskMats) return rampMaskMats;
    const mark = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: true, stencilWrite: true, stencilRef: 1, stencilFunc: T.AlwaysStencilFunc, stencilZPass: T.ReplaceStencilOp, stencilFail: T.KeepStencilOp, stencilZFail: T.KeepStencilOp, side: T.DoubleSide });
    const clear = new T.ShaderMaterial({
      vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'void main(){ gl_FragColor = vec4(0.0); gl_FragDepth = 1.0; }',
      colorWrite: false, depthWrite: true, depthTest: true, depthFunc: T.AlwaysDepth, side: T.DoubleSide,
      stencilWrite: true, stencilRef: 1, stencilFunc: T.EqualStencilFunc, stencilZPass: T.KeepStencilOp, stencilFail: T.KeepStencilOp, stencilZFail: T.KeepStencilOp,
    });
    clear.extensions = { fragDepth: true };
    rampMaskMats = { mark, clear };
    return rampMaskMats;
  }
  function buildRamps(ctx) {
    const { p, root } = ctx, R = N.Nuovaza;
    if (!R || !Array.isArray(p.ramps) || !p.ramps.length) return 0;
    let n = 0;
    for (const r of p.ramps) {
      const pr = R.profile(p, r), pts = pr.pts;
      if (pts.length < 2 || !(pr.L > 0)) continue;
      const zs = R.zAlong(pr), h = (r.width || 300) / 2, WT = R.WALL;
      const gz = pts.map((v, i) => Math.max(zs[i], R.groundZ(p, v[0], v[1])));
      const top = gz.map((z) => z + 10);
      const L1 = R.offset(pts, h), R1 = R.offset(pts, -h), L2 = R.offset(pts, h + WT), R2 = R.offset(pts, -h - WT);
      const V = (q, zcm) => new T.Vector3(M(q[0]), M(zcm), M(q[1]));
      const meta = { stage: 'found', level: r.fromLevel, part: 'ramp' };
      const b = new Batch();
      if (r.inside) { // vidinė nuovaža: nuožulni plokštė su šonais iki apatinių grindų (be sienučių, kaukės ir vartų)
        const sl = matOf('raw-slab'), cc = matOf('raw-concrete');
        for (let i = 0; i < pts.length - 1; i++) {
          const j = i + 1, nL = new T.Vector3(L1[i][0] - R1[i][0], 0, L1[i][1] - R1[i][1]).normalize();
          b.poly(meta, sl, [V(L1[i], zs[i]), V(R1[i], zs[i]), V(R1[j], zs[j]), V(L1[j], zs[j])], UP);
          b.poly(meta, cc, [V(L1[i], pr.zBot), V(L1[j], pr.zBot), V(L1[j], zs[j]), V(L1[i], zs[i])], nL);
          b.poly(meta, cc, [V(R1[i], pr.zBot), V(R1[j], pr.zBot), V(R1[j], zs[j]), V(R1[i], zs[i])], nL.clone().negate());
        }
        const e = pts.length - 1, tE = new T.Vector3(pts[e][0] - pts[e - 1][0], 0, pts[e][1] - pts[e - 1][1]).normalize();
        b.poly(meta, cc, [V(L1[e], pr.zBot), V(R1[e], pr.zBot), V(R1[e], zs[e]), V(L1[e], zs[e])], tE);
        const grp = new T.Group();
        b.build(grp);
        grp.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
        Object.assign(grp.userData, meta, { pick: { kind: 'ramp', id: r.id, level: r.toLevel }, ramp: r.id });
        root.add(grp); ctx.pick.set(r.id, grp);
        n++;
        continue;
      }
      const conc = matOf('raw-concrete'), slab = matOf('raw-slab'), metal = plain('#3d4146', { roughness: 0.4, metalness: 0.6 });
      const H3 = (a, c) => { const d = [c[0] - a[0], c[1] - a[1]], L = Math.hypot(d[0], d[1]) || 1; return new T.Vector3(d[0] / L, 0, d[1] / L); };
      for (let i = 0; i < pts.length - 1; i++) {
        const j = i + 1;
        b.poly(meta, slab, [V(L1[i], zs[i]), V(R1[i], zs[i]), V(R1[j], zs[j]), V(L1[j], zs[j])], UP);
        b.poly(meta, conc, [V(L1[i], zs[i]), V(L1[j], zs[j]), V(L1[j], top[j]), V(L1[i], top[i])], H3(L1[i], R1[i]));
        b.poly(meta, conc, [V(R1[i], zs[i]), V(R1[j], zs[j]), V(R1[j], top[j]), V(R1[i], top[i])], H3(R1[i], L1[i]));
        b.poly(meta, conc, [V(L1[i], top[i]), V(L2[i], top[i]), V(L2[j], top[j]), V(L1[j], top[j])], UP);
        b.poly(meta, conc, [V(R1[i], top[i]), V(R2[i], top[i]), V(R2[j], top[j]), V(R1[j], top[j])], UP);
        b.poly(meta, conc, [V(L2[i], gz[i]), V(L2[j], gz[j]), V(L2[j], top[j]), V(L2[i], top[i])], H3(L1[i], L2[i]));
        b.poly(meta, conc, [V(R2[i], gz[i]), V(R2[j], gz[j]), V(R2[j], top[j]), V(R2[i], top[i])], H3(R1[i], R2[i]));
        // turėklai, kur nuovaža gilesnė nei 0,5 m
        if (gz[i] - zs[i] > 50 || gz[j] - zs[j] > 50) for (const [A0, B0] of [[L1, L2], [R1, R2]]) {
          const a = [(A0[i][0] + B0[i][0]) / 2, (A0[i][1] + B0[i][1]) / 2], c = [(A0[j][0] + B0[j][0]) / 2, (A0[j][1] + B0[j][1]) / 2];
          const Ls = G.dist(a, c); if (Ls < 5) continue;
          const u = [(c[0] - a[0]) / Ls, (c[1] - a[1]) / Ls], nn = [-u[1], u[0]], y0 = M(Math.max(top[i], top[j]));
          b.obox(meta, a, u, nn, 0, Ls, -2, 2, y0 + 0.96, y0 + 1.0, { pn: metal, nn: metal, top: metal, bot: metal, end0: metal, end1: metal });
          for (let s = 0; s <= Ls; s += Math.max(80, Ls / Math.ceil(Ls / 150))) b.obox(meta, a, u, nn, s - 1.5, s + 1.5, -1.5, 1.5, y0, y0 + 0.97, { pn: metal, nn: metal, end0: metal, end1: metal });
        }
      }
      // apačia: vartų sienelė (2 cm nuo sienos) ir latakas
      const t0 = H3(pts[0], pts[1]), tt = [t0.x, t0.z], nrm = [-tt[1], tt[0]], B0 = pts[0];
      const z0 = zs[0], gTop = top[0];
      b.obox(meta, B0, nrm, tt, -h, h, 0, 2, M(z0), M(gTop), { pn: conc });
      const door = (N.levelGeom(p, r.fromLevel).openings || []).find((x) => x.o.kind === 'door' && G.dist([x.o.x, x.o.y], B0) < Math.max(150, h + 40));
      if (door) {
        const dw = Math.min(door.o.w, 2 * h - 10), dh = Math.min(door.o.h || 210, gTop - z0 - 5), gm = plain('#4a4e54', { roughness: 0.5, metalness: 0.3 }), gl = plain('#2a2c30');
        b.obox(meta, B0, nrm, tt, -dw / 2, dw / 2, 2, 3, M(z0), M(z0 + dh), { pn: gm });
        for (let k = 1; k < 5; k++) b.obox(meta, B0, nrm, tt, -dw / 2, dw / 2, 3, 3.4, M(z0 + (dh * k) / 5) - 0.006, M(z0 + (dh * k) / 5) + 0.006, { pn: gl, top: gl });
      }
      const dz = (pr.drop * 40) / pr.L;
      b.obox(meta, B0, nrm, tt, -h, h, 25, 40, M(z0 + dz * 0.6), M(z0 + dz * 0.6) + 0.006, { top: plain('#2b2d30', { roughness: 0.35, metalness: 0.7 }) });
      const grp = new T.Group();
      b.build(grp);
      // anga žemėje: kaukė (stencil), gylio išvalymas
      const outline = L2.concat(R2.slice().reverse()), yM = M(Math.max(...gz)) + 0.03;
      const mk = rampMasks();
      const m1 = new T.Mesh(flatGeo(outline, yM), mk.mark), m2 = new T.Mesh(flatGeo(outline, yM), mk.clear);
      m1.renderOrder = 10; m2.renderOrder = 11;
      [m1, m2].forEach((m) => { m.castShadow = false; m.receiveShadow = false; m.userData.disposable = true; m.userData.rampMask = true; grp.add(m); });
      grp.traverse((m) => { if (m.isMesh && !m.userData.rampMask) { m.renderOrder = 12; m.castShadow = true; m.receiveShadow = true; } });
      Object.assign(grp.userData, meta, { pick: { kind: 'ramp', id: r.id, level: r.toLevel }, ramp: r.id });
      root.add(grp); ctx.pick.set(r.id, grp);
      n++;
    }
    return n;
  }
