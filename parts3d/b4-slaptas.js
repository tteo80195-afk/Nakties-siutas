  /* ================= E3.3 (P): slapto kambario maskuotės 3D (app/js/ui-slaptas.js, N.DOOR_TYPES[k].secret) =================
     Durys su dt.secret: 'bookcase' – lentyna su knygomis viešojoje pusėje; 'mirror' – veidrodinis paviršius sienoje;
     'wall' (ir 'hatch' sienoje) – plokštė su tokia pat apdaila kaip kambario siena ir plonu šešėliniu tarpu.
     Viešoji pusė – ne slapto kambario pusė (D.rp / D.rn – kambariai +z / −z pusėje, b-build.js buildOpenings).
     Grindų liukas (r.hatch): dangtis aukšto virš kambario grindyse (ta pati grindų danga), lubose – liuko rėmas, kambaryje – kopėčios. */
  function buildSecretDoor(grp0, o, D, p, dt) {
    const kind = dt.secret;
    if (!kind) return false;
    const w = D.w, h = D.h, t = D.t;
    // N2: maskuotė – ant vyrių (ties −x kraštu), kad ėjimo režime atsidarytų (E arba „Atidaryti“) – e-view.js _doorsTick
    const pv = new T.Group(), grp = new T.Group();
    pv.position.set(-w / 2, 0, 0); grp.position.set(w / 2, 0, 0); pv.add(grp); grp0.add(pv);
    const ss = D.rp && D.rp.secret ? 1 : D.rn && D.rn.secret ? -1 : 1, ps = -ss; // slapta / viešoji pusė (+z = plano n)
    pv.userData.doorPivot = { base: 0, dir: ps, secret: o.id };
    const pub = ps > 0 ? D.rp : D.rn, sec = ps > 0 ? D.rn : D.rp;
    const pubM = pub ? matOf(wallMatId(pub)) : matOf('paint-white'), secM = sec ? matOf(wallMatId(sec)) : plain('#e8e6e0');
    const zb = (a, b) => [Math.min(a, b), Math.max(a, b)];
    const box = (m, x0, y0, x1, y1, za, zc) => { const [z0, z1] = zb(za, zc); return bxLocal(grp, m, x0, y0, z0, x1, y1, z1); };
    const gap = plain('#2f2f30', { roughness: 0.8 });
    if (kind === 'bookcase') {
      const wood = MATS.wood('#7a5636'), back = plain('#6b4a2e', { roughness: 0.8 });
      const f0 = ps * (t / 2), dep = 0.3, f1 = ps * (t / 2 + dep), bt = 0.025;
      box(back, -w / 2, 0, w / 2, h, -ps * t / 2, f0 + ps * 0.01); // nugara užpildo angą
      box(wood, -w / 2, 0, -w / 2 + bt, h, f0, f1); box(wood, w / 2 - bt, 0, w / 2, h, f0, f1);
      box(wood, -w / 2, h - bt, w / 2, h, f0, f1); box(wood, -w / 2, 0, w / 2, 0.08, f0, f1);
      const nS = Math.max(3, Math.round((h - 0.1) / 0.36)), y0 = 0.08, step = (h - bt - y0) / nS;
      const rnd = (() => { let s = hashStr(String(o.id)) || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917)) >>> 0) / 4294967296; })();
      const COLS = ['#8c2f2f', '#2f4f7a', '#3f6b45', '#c9a35a', '#5b3b6b', '#d8d2c4', '#1f2a33'].map((c) => plain(c, { roughness: 0.7 }));
      for (let k = 0; k < nS; k++) {
        const yb = y0 + k * step;
        if (k > 0) box(wood, -w / 2 + bt, yb - 0.011, w / 2 - bt, yb + 0.011, f0, f1);
        const H = step - 0.03;
        for (let x = -w / 2 + bt + 0.01; x < w / 2 - bt - 0.03;) {
          const bw = 0.018 + rnd() * 0.03, bh = Math.min(0.33, H) * (0.62 + rnd() * 0.33), bd = 0.15 + rnd() * 0.08;
          if (rnd() < 0.06) { x += bw * 2; continue; } // tarpas
          if (x + bw > w / 2 - bt - 0.005) break;
          box(COLS[Math.floor(rnd() * COLS.length)], x, yb + 0.011, x + bw, yb + 0.011 + bh, f0 + ps * 0.012, f0 + ps * (0.012 + bd));
          x += bw + 0.002;
        }
      }
      return true;
    }
    // plokštė angoje: viešoji pusė – kaip viešojo kambario siena, slaptoji – kaip slaptojo
    box(pubM, -w / 2, 0, w / 2, h, 0, ps * (t / 2));
    box(secM, -w / 2, 0, w / 2, h, 0, -ps * (t / 2));
    const fz = ps * (t / 2), gz = ps * (t / 2 + 0.0015);
    if (kind === 'mirror') {
      const mir = plain('#dfe6ea', { roughness: 0.03, metalness: 1 }), fr = plain('#26282b', { roughness: 0.4, metalness: 0.4 });
      const x0 = -w / 2 + 0.06, x1 = w / 2 - 0.06, yA = 0.22, yB = h - 0.1;
      box(mir, x0, yA, x1, yB, fz, fz + ps * 0.006);
      box(fr, x0 - 0.015, yA - 0.015, x0, yB + 0.015, fz, fz + ps * 0.009); box(fr, x1, yA - 0.015, x1 + 0.015, yB + 0.015, fz, fz + ps * 0.009);
      box(fr, x0, yA - 0.015, x1, yA, fz, fz + ps * 0.009); box(fr, x0, yB, x1, yB + 0.015, fz, fz + ps * 0.009);
    }
    // šešėlinis tarpas aplink plokštę (vos matomas)
    box(gap, -w / 2, 0, -w / 2 + 0.004, h, fz, gz); box(gap, w / 2 - 0.004, 0, w / 2, h, fz, gz); box(gap, -w / 2, h - 0.004, w / 2, h, fz, gz);
    return true;
  }
  function buildSecretHatches(ctx) {
    const { p, root } = ctx;
    let n = 0;
    for (const r of p.rooms) {
      if (!r.secret || !r.hatch || !r.pts || r.pts.length < 3) continue;
      const li = r.level, H = r.hatch, hw = M(H.w || 80), hd = M(H.d || 80), cx = M(H.x), cz = M(H.y);
      const zTop = zOf(p, li) + LVL(p, li).height, above = N.getLevel(p, li + 1);
      const fA = above ? zOf(p, li + 1) : zTop + (LVL(p, li).slab || 30);
      const rA = above ? roomAt(N.levelGeom(p, li + 1).rooms, [H.x, H.y]) : null;
      const lidM = rA ? matOf(floorMatId(rA)) : matOf('raw-slab'), dark = plain('#2a2a2a', { roughness: 0.8 }), metal = plain('#b9bdc2', { roughness: 0.35, metalness: 0.7 });
      const add = (g, m, x0, y0, z0, x1, y1, z1) => { const b = new T.Mesh(new T.BoxGeometry(Math.max(1e-3, x1 - x0), Math.max(1e-3, y1 - y0), Math.max(1e-3, z1 - z0)), m); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); b.castShadow = true; b.receiveShadow = true; b.userData.disposable = true; g.add(b); return b; };
      // dangtis aukšto virš kambario grindyse
      const lid = new T.Group(), y = M(fA);
      add(lid, lidM, cx - hw / 2, y + 0.001, cz - hd / 2, cx + hw / 2, y + 0.012, cz + hd / 2);
      add(lid, dark, cx - hw / 2 - 0.005, y + 0.001, cz - hd / 2 - 0.005, cx + hw / 2 + 0.005, y + 0.0125, cz - hd / 2);
      add(lid, dark, cx - hw / 2 - 0.005, y + 0.001, cz + hd / 2, cx + hw / 2 + 0.005, y + 0.0125, cz + hd / 2 + 0.005);
      add(lid, dark, cx - hw / 2 - 0.005, y + 0.001, cz - hd / 2, cx - hw / 2, y + 0.0125, cz + hd / 2);
      add(lid, dark, cx + hw / 2, y + 0.001, cz - hd / 2, cx + hw / 2 + 0.005, y + 0.0125, cz + hd / 2);
      add(lid, metal, cx - 0.05, y + 0.012, cz + hd / 2 - 0.07, cx + 0.05, y + 0.016, cz + hd / 2 - 0.05);
      Object.assign(lid.userData, { stage: 'interior', level: above ? li + 1 : li, part: 'hatch', pick: { kind: 'room', id: r.id } });
      root.add(lid);
      // lubose – liuko apačia ir rėmas
      const ceil = new T.Group(), yc = M(zTop);
      add(ceil, plain('#d9d3c4', { roughness: 0.7 }), cx - hw / 2, yc - 0.012, cz - hd / 2, cx + hw / 2, yc - 0.002, cz + hd / 2);
      add(ceil, dark, cx - hw / 2 - 0.02, yc - 0.014, cz - hd / 2 - 0.02, cx + hw / 2 + 0.02, yc - 0.0125, cz + hd / 2 + 0.02);
      Object.assign(ceil.userData, { stage: 'interior', level: li, part: 'ceil', pick: { kind: 'room', id: r.id } });
      root.add(ceil);
      // kopėčios: nuo grindų (0,45 m nuo liuko) iki liuko krašto
      const lad = new T.Group(), y0 = M(zOf(p, li)), zA = cz + hd / 2 + 0.45, zB = cz + hd / 2 - 0.05;
      const len = Math.hypot(yc - y0, zA - zB), ang = Math.atan2(zB - zA, yc - y0);
      for (const sx of [-0.21, 0.21]) {
        const m = new T.Mesh(new T.BoxGeometry(0.035, len, 0.06), metal);
        m.position.set(cx + sx, (y0 + yc) / 2, (zA + zB) / 2); m.rotation.x = ang; m.castShadow = true; m.userData.disposable = true; lad.add(m);
      }
      const nR = Math.floor((yc - y0) / 0.28);
      for (let k = 1; k <= nR; k++) {
        const f = (k * 0.28) / (yc - y0); if (f >= 0.98) break;
        const m = new T.Mesh(new T.BoxGeometry(0.42, 0.025, 0.04), metal);
        m.position.set(cx, y0 + (yc - y0) * f, zA + (zB - zA) * f); m.castShadow = true; m.userData.disposable = true; lad.add(m);
      }
      Object.assign(lad.userData, { stage: 'interior', level: li, part: 'ladder', pick: { kind: 'room', id: r.id } });
      root.add(lad);
      n++;
    }
    return n;
  }
