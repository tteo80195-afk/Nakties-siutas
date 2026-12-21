  /* ================= P: laiptai su pasukamomis pakopomis (Lw, Uw) – 3D modelis ir ėjimo kelias =================
     Išdėstymas – app/js/stairs.js N.stairWinder (tas pats planui, angai, normoms). Čia kabliukai į d-furn.js laiptų funkcijas (tas pats
     view3d.js uždarinys, kaip apdaila-3d3.js): buildStairs – pakopų daugiakampiai (išspaustos plokštės), pakopų priekiai, stovas vidiniame
     kampe ir turėklai pagal N.stairGeom(...).rail; stairLocalPath – ėjimo linija (N.stairWorldPath); stairProgress – pakopa, kurioje
     taškas (N.stairWinderT: aukštis pagal tikrą pakopą, ne pagal projekciją į liniją; tuščias L kampas – ne laiptai).
     Kiti laiptų tipai – nekeičiami (kviečiamas ankstesnis variantas). */
  const winderKind = (def) => def && (def.stairs === 'Lw' || def.stairs === 'Uw');
  (function () {
    if (typeof stairLocalPath === 'function') {
      const orig = stairLocalPath;
      stairLocalPath = function (def, w, d) {
        if (winderKind(def) && N.stairWinder) return N.stairWinder(def.stairs, w, d, 16).path.map((q) => q.slice());
        return orig.apply(this, arguments);
      };
    }
    if (typeof stairProgress === 'function') {
      const orig = stairProgress;
      stairProgress = function (it, pt) {
        const def = N.ITEMS[it.cat];
        if (winderKind(def) && N.stairWinderT) return N.stairWinderT(it, pt);
        return orig.apply(this, arguments);
      };
    }
    if (typeof buildStairs === 'function') {
      const orig = buildStairs;
      buildStairs = function (g, it, def, w, d, rise, col) {
        if (!winderKind(def) || !N.stairWinder) return orig.apply(this, arguments);
        return buildWinderStairs(g, it, def, w, d, rise, col);
      };
    }
  })();
  /** Sijelė / strypas iš P į Q (m, three koord.). */
  function wsBar(g, mat, P, Q, tw, th) {
    const dx = Q[0] - P[0], dy = Q[1] - P[1], dz = Q[2] - P[2], L = Math.hypot(dx, dy, dz);
    if (L < 1e-4) return null;
    const m = new T.Mesh(new T.BoxGeometry(L, th, tw), mat);
    m.position.set((P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2, (P[2] + Q[2]) / 2);
    m.rotation.order = 'YZX'; m.rotation.y = Math.atan2(-dz, dx); m.rotation.z = Math.atan2(dy, Math.hypot(dx, dz));
    g.add(m);
    return m;
  }
  function buildWinderStairs(g, it, def, w, d, rise, col) {
    const p = N.App && N.App.p;
    let sgm = null;
    try { sgm = p && N.stairGeom ? N.stairGeom(it, p) : null; } catch (e) { sgm = null; }
    const n = sgm && Math.abs(sgm.H - rise * 100) < 1 ? sgm.n : Math.max(3, Math.round(rise / 0.175));
    const r = rise / n, Wl = N.stairWinder(def.stairs, w * 100, d * 100, n);
    const isWood = col === '#c9a27a';
    const tm = isWood ? MATS.wood(col) : plain(col, { roughness: col === '#8f8c88' ? 0.9 : 0.5 });
    const sm = plain(col === '#f2f2ef' ? '#f2f2ef' : '#3b3f45', { roughness: 0.5 });
    const rail = MATS.metal('#3b3f45');
    const th = 0.045;
    // pakopos: daugiakampis (plano x, y cm → three x, z m), išspaustas th aukštyn; priekis (riser) – pakopos ribos linija
    Wl.treads.forEach((P, j) => {
      const s = new T.Shape();
      P.forEach((q, i) => (i ? s.lineTo(q[0] / 100, -q[1] / 100) : s.moveTo(q[0] / 100, -q[1] / 100)));
      const eg = new T.ExtrudeGeometry(s, { depth: th, bevelEnabled: false });
      eg.rotateX(-Math.PI / 2);
      const m = new T.Mesh(eg, tm);
      m.position.y = (j + 1) * r - th;
      g.add(m);
      const b = Wl.bnd[j], I = [b.I[0] / 100, b.I[1] / 100], O = [b.O[0] / 100, b.O[1] / 100];
      const hgt = r - th, y0 = j * r;
      if (hgt > 0.01) {
        const o = wsBar(g, sm, [I[0], y0 + hgt / 2, I[1]], [O[0], y0 + hgt / 2, O[1]], 0.02, hgt);
        if (o) o.userData.riser = j;
      }
    });
    // stovas (kolona) vidiniame kampe – ten susibėga pasukamų pakopų siaurieji galai
    const corners = Wl.inner.slice(1, -1);
    for (const c of corners) {
      const pm = new T.Mesh(new T.BoxGeometry(0.08, rise + 0.9, 0.08), sm);
      pm.position.set(c[0] / 100, (rise + 0.9) / 2, c[1] / 100);
      g.add(pm);
    }
    // turėklai: šonuose, kuriems N.stairGeom(...).rail.rails jų reikia (vidinis – atviras šonas, išorė – jei ne prie sienos arba „abiejose“)
    const RL = sgm && sgm.rail;
    if (!RL || !RL.rails.length || (!RL.need && RL.mode !== 'both')) return;
    const RH = (RL.h || 90) / 100;
    const tAt = (q) => { // aukštis (m) virš laiptų apačios plano taške q (vietinės cm): pakopos paviršius
      const j = Wl.treads.findIndex((P) => G.inPoly(q, P));
      return j < 0 ? null : (j + 1) * r;
    };
    const sides = [];
    if (RL.rails.includes('inner')) sides.push({ P: Wl.inner, sg: 1 });
    const outerIds = RL.rails.filter((id) => id !== 'inner');
    if (outerIds.length) sides.push({ P: Wl.outer, sg: -1 });
    for (const sd of sides) {
      const pts = [];
      const c = [0];
      for (let i = 1; i < sd.P.length; i++) c.push(c[i - 1] + G.dist(sd.P[i - 1], sd.P[i]));
      const tot = c[c.length - 1], k = Math.max(4, Math.ceil(tot / 12));
      for (let i = 0; i <= k; i++) {
        const s = (tot * i) / k;
        let q = null, nrm = null;
        for (let e = 1; e < sd.P.length; e++) if (s <= c[e] + 1e-6 || e === sd.P.length - 1) {
          const A = sd.P[e - 1], B = sd.P[e], L = c[e] - c[e - 1] || 1, f = Math.max(0, Math.min(1, (s - c[e - 1]) / L));
          q = [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f]; nrm = [-(B[1] - A[1]) / L, (B[0] - A[0]) / L]; break;
        }
        // 4 cm į laiptų vidų (vidinis kraštas: normalė į akį – atgal; išorinis – priešingai)
        const qi = [q[0] - nrm[0] * 4 * sd.sg, q[1] - nrm[1] * 4 * sd.sg], y = tAt(qi);
        if (y == null) continue;
        pts.push({ x: qi[0] / 100, z: qi[1] / 100, y });
      }
      if (pts.length < 2) continue;
      // rankena – tolygi kreivė per pakopų aukščius (slenkantis vidurkis), stovai – kas antras taškas
      const ys = pts.map((q, i) => { let a = 0, m = 0; for (let k2 = Math.max(0, i - 2); k2 <= Math.min(pts.length - 1, i + 2); k2++) { a += pts[k2].y; m++; } return a / m; });
      for (let i = 1; i < pts.length; i++) {
        const o = wsBar(g, rail, [pts[i - 1].x, ys[i - 1] + RH, pts[i - 1].z], [pts[i].x, ys[i] + RH, pts[i].z], 0.04, 0.04);
        if (o) o.userData.rail = sd.sg > 0 ? 'inner' : 'outer';
      }
      for (let i = 0; i < pts.length; i += 2) cy(g, rail, pts[i].x, pts[i].y, pts[i].z, 0.012, ys[i] + RH - pts[i].y, null, 6);
    }
  }
