  /* ================= VISKAS NAMUOSE / Architektūra (P): pusės aukšto lygiai 3D (app/js/p-architektura.js) =================
     Kviečiama iš buildFloors (b-build.js), kai projekte yra patalpų su r.floorOff. Pakeltai patalpai – podiumas (konstrukcija po grindimis,
     aukšto grindys → patalpos grindys), nuleistai – sienų juosta žemyn (kad tarp grindų ir sienų nebūtų plyšio). Durys tarp skirtingų lygių –
     pakopos žemesnėje patalpoje (N.Arch.flights) ir slenkstis sienos storyje aukštesnio lygio aukštyje. */
  function buildSplit(ctx, li) {
    const { p, root } = ctx, A = N.Arch, z0 = zOf(p, li);
    const tag = (m, part, pick) => { m.castShadow = true; m.receiveShadow = true; Object.assign(m.userData, { stage: 'interior', level: li, part, pick, disposable: true }); root.add(m); return m; };
    const box = (c, u, w, h, d, y0, mat, pick) => {
      const m = new T.Mesh(new T.BoxGeometry(M(w), M(h), M(d)), mat);
      m.position.set(M(c[0]), M(z0 + y0 + h / 2), M(c[1]));
      m.rotation.y = Math.atan2(-u[1], u[0]);
      return tag(m, 'steps', pick);
    };
    p.rooms.filter((r) => r.level === li && r.pts.length >= 3).forEach((r) => {
      const fo = A.floorOff(p, r);
      if (!fo) return;
      const pick = { kind: 'room', id: r.id };
      if (fo > 0) tag(new T.Mesh(slabGeo(r.pts, M(z0), M(z0 + fo)), matOf('raw-slab')), 'podium', pick);
      else {
        const T0 = N.ROOM_TYPES[r.type] || {}, wm = matOf(r.wall || T0.wall || 'paint-white');
        r.pts.forEach((a, i) => {
          const b = r.pts[(i + 1) % r.pts.length], L = G.dist(a, b);
          if (L < 2) return;
          const ux = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
          // FABLE-B (Aruodo 1): nuleisto garažo vartų vietoje juostos nėra (vartai siekia garažo grindis)
          const gaps = (N.ROOM_TYPES[r.type] || {}).garage ? p.openings.filter((o) => o.level === li && A.isGarageDoor(o) && G.proj(a, b, [o.x, o.y]).d < 30).map((o) => { const s = (o.x - a[0]) * ux[0] + (o.y - a[1]) * ux[1]; return [s - o.w / 2 - 2, s + o.w / 2 + 2]; }).sort((x, y) => x[0] - y[0]) : [];
          // FABLE-B (K21, Aruodas 01 – perimta iš P): juosta iškerpama ties VISOMIS angomis, kurių aukščio ruožas kertasi su juosta – šio aukšto ir aukšto žemiau
          // (nuleistos 2 a. patalpos juosta leidžiasi į 1 a. sienos viršų ir dengė garažo vartų viršų bei 60 × 60 langą). Virš ir po anga juosta lieka.
          const lvz = (l) => (N.levelZ ? N.levelZ(p, l) : 0), zli = lvz(li);
          const cols = gaps.map((g) => ({ s0: g[0], s1: g[1], ob: fo, ot: 0 })).concat(p.openings.filter((o) => (o.level === li || o.level === li - 1) && !(o.level === li && (N.ROOM_TYPES[r.type] || {}).garage && A.isGarageDoor(o)) && G.proj(a, b, [o.x, o.y]).d < 30).map((o) => {
            const s = (o.x - a[0]) * ux[0] + (o.y - a[1]) * ux[1];
            if (s < -o.w / 2 || s > L + o.w / 2) return null;
            const ob = lvz(o.level) - zli + (o.sill || 0), ot = ob + (o.h || 0);
            if (ot <= fo + 1 || ob >= -1) return null; // anga visa virš juostos arba visa po ja
            return { s0: s - o.w / 2 - 2, s1: s + o.w / 2 + 2, ob: Math.max(fo, ob), ot: Math.min(0, ot) };
          }).filter(Boolean)).sort((x, y) => x.s0 - y.s0);
          // e1228 (BAIGTA 10): juostos viršus ir apačia 6–10 mm žemiau grindų ir pakopų (grindų storyje), galai 3 mm trumpesni už gretimos juostos šoną – niekas nemirga toje pačioje plokštumoje
          const dT = 0.6 + (i % 3) * 0.2, eL = L + 9.7;
          let s0 = -9.7;
          const piece = (e0, e1, y0, y1) => { if (e1 - e0 > 2 && y1 - y0 > 2) box([a[0] + ux[0] * (e0 + e1) / 2, a[1] + ux[1] * (e0 + e1) / 2], ux, e1 - e0, y1 - y0 - (y1 === 0 ? dT : 0) + (y0 === fo ? dT : 0), 20, y0 - (y0 === fo ? dT : 0), wm, pick).userData.part = 'splitband'; };
          cols.forEach((c) => { const c0 = Math.max(c.s0, s0), c1 = Math.min(c.s1, eL); piece(s0, Math.min(c0, eL), fo, 0); if (c1 > c0) { piece(c0, c1, fo, c.ob); piece(c0, c1, c.ot, 0); } s0 = Math.max(s0, c1); });
          piece(s0, eL, fo, 0);
        });
      }
    });
    A.flights(p, li).forEach((f) => {
      const hr = f.hiRoom || f.loRoom, mat = matOf(hr ? floorMatId(hr) : 'fl-oak-natural'), pick = f.loRoom ? { kind: 'room', id: f.loRoom.id } : null;
      const at = (ac) => [f.c[0] + f.n[0] * ac, f.c[1] + f.n[1] * ac];
      box(at(0), f.u, f.w, f.hi - f.lo - 0.3, f.t, f.lo, mat, pick); // slenkstis sienos storyje (3 mm žemiau aukštesnio lygio grindų – nemirga)
      for (let k = 0; k < f.steps; k++) {
        const top = f.hi - k * f.rise;
        box(at(f.t / 2 + (k + 0.5) * f.tread), f.u, f.w, top - f.lo, f.tread, f.lo, mat, pick);
      }
    });
  }
