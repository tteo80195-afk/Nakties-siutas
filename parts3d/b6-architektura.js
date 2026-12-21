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
          const gaps = (N.ROOM_TYPES[r.type] || {}).garage ? p.openings.filter((o) => o.level === li && o.kind === 'door' && o.type === 'garage' && G.proj(a, b, [o.x, o.y]).d < 30).map((o) => { const s = (o.x - a[0]) * ux[0] + (o.y - a[1]) * ux[1]; return [s - o.w / 2 - 2, s + o.w / 2 + 2]; }).sort((x, y) => x[0] - y[0]) : [];
          let s0 = -10;
          const seg = (e0, e1) => { if (e1 - e0 > 2) box([a[0] + ux[0] * (e0 + e1) / 2, a[1] + ux[1] * (e0 + e1) / 2], ux, e1 - e0, -fo, 20, fo, wm, pick).userData.part = 'splitband'; };
          gaps.forEach((g) => { seg(s0, Math.min(g[0], L + 10)); s0 = Math.max(s0, g[1]); });
          seg(s0, L + 10);
        });
      }
    });
    A.flights(p, li).forEach((f) => {
      const hr = f.hiRoom || f.loRoom, mat = matOf(hr ? floorMatId(hr) : 'fl-oak-natural'), pick = f.loRoom ? { kind: 'room', id: f.loRoom.id } : null;
      const at = (ac) => [f.c[0] + f.n[0] * ac, f.c[1] + f.n[1] * ac];
      box(at(0), f.u, f.w, f.hi - f.lo, f.t, f.lo, mat, pick); // slenkstis sienos storyje
      for (let k = 0; k < f.steps; k++) {
        const top = f.hi - k * f.rise;
        box(at(f.t / 2 + (k + 0.5) * f.tread), f.u, f.w, top - f.lo, f.tread, f.lo, mat, pick);
      }
    });
  }
