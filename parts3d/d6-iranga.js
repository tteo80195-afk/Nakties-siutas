  /* ================= Įranga namuose (VISKAS NAMUOSE): sauna, baseinas, namų kinas, sporto salė, biliardas, vyno spinta,
     kondicionierius, centrinis dulkių siurblys, vandens filtrai, išmanusis pultas, židinių papildomi tipai. =================
     Procedūriniai modeliai su kainos lygiais (TIER medžiagos) ir kokybės lygiais (clutterK / LOW). Matmenys w × d × h metrais, priekis +z. */
  const d6Wood = (c, dark) => (TIER === 'eco' ? plain(dark ? '#8a6a45' : '#d9b98a', { roughness: 0.7 }) : MATS.wood(dark ? '#8a6a45' : c || '#d9bf98'));
  /** Lentų juostos (horizontalios linijos) ant vertikalaus paviršiaus – pirties apdailos išvaizda. */
  const d6Boards = (g, m, x0, x1, y0, y1, z, face, n) => { for (let i = 1; i < n; i++) { const y = y0 + ((y1 - y0) * i) / n; bx(g, m, x0, y - 0.0015, face > 0 ? z : z - 0.002, x1, y + 0.0015, face > 0 ? z + 0.002 : z); } };
  const d6Bottle = (g, m, x, y, z, ax) => { const o = new T.Mesh(cylGeo(0.0375, 0.0375, 0.3, 8), m); if (ax === 'z') o.rotation.x = Math.PI / 2; o.position.set(x, y, z); g.add(o); };
  Object.assign(FURN, {
    ikSauna: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'finnish'), t = 0.07;
      const wood = d6Wood(c), dark = d6Wood(c, true), glass = MATS.glass(), blk = plain('#1d1e20', { roughness: 0.4, metalness: 0.5 });
      const tile = kind === 'steam', shell = tile ? plain('#e9e6df', { roughness: 0.2 }) : wood;
      rb(g, plain('#cfc7b8', { roughness: 0.9 }), -w / 2, 0, -d / 2, w / 2, 0.06, d / 2, 0.01); // pagrindas
      bx(g, shell, -w / 2, 0.06, -d / 2, w / 2, h, -d / 2 + t);                 // galinė siena
      bx(g, shell, -w / 2, 0.06, -d / 2 + t, -w / 2 + t, h, d / 2);             // kairė
      bx(g, shell, w / 2 - t, 0.06, -d / 2 + t, w / 2, h, d / 2);               // dešinė
      bx(g, shell, -w / 2, h - 0.08, -d / 2, w / 2, h, d / 2);                  // lubos
      if (!tile) { for (let i = 1; i < 14; i++) { const y = 0.06 + ((h - 0.14) * i) / 14; bx(g, dark, -w / 2 + t, y, -d / 2 + t, w / 2 - t, y + 0.003, -d / 2 + t + 0.002); } for (const sx of [-1, 1]) for (let i = 1; i < 14; i++) { const y = 0.06 + ((h - 0.14) * i) / 14; bx(g, dark, sx * (w / 2 - t) - (sx > 0 ? 0.002 : 0), y, -d / 2 + t, sx * (w / 2 - t) + (sx > 0 ? 0 : 0.002), y + 0.003, d / 2); } }
      else for (let i = 1; i < 12; i++) bx(g, plain('#bdb8ab'), -w / 2 + t, 0.06 + ((h - 0.14) * i) / 12, -d / 2 + t, w / 2 - t, 0.063 + ((h - 0.14) * i) / 12, -d / 2 + t + 0.002);
      // priekis: stiklo durys + šoninis stiklas
      const fz = d / 2, dw = Math.min(0.75, w * 0.45);
      const fr = (x0, x1, y0, y1) => bx(g, blk, x0, y0, fz - 0.03, x1, y1, fz);
      const gl = (x0, x1, y0, y1) => { const o = bx(g, glass, x0, y0, fz - 0.018, x1, y1, fz - 0.012); o.castShadow = false; };
      if (kind === 'ir' || tile) { gl(-w / 2 + t, w / 2 - t, 0.06, h - 0.08); fr(-w / 2, w / 2, h - 0.12, h - 0.08); bx(g, MATS.chrome(), w / 2 - 0.12, 0.9, fz, w / 2 - 0.1, 1.3, fz + 0.04); }
      else { bx(g, wood, -w / 2, 0.06, fz - 0.05, w / 2, h, fz - 0.03); gl(w / 2 - 0.1 - dw, w / 2 - 0.1, 0.1, 1.95); fr(w / 2 - 0.12 - dw, w / 2 - 0.1 - dw, 0.1, 1.97); bx(g, wood, w / 2 - 0.1, 0.06, fz - 0.05, w / 2, h, fz); bx(g, MATS.chrome(), w / 2 - 0.16, 0.9, fz - 0.01, w / 2 - 0.14, 1.3, fz + 0.03); gl(-w / 2 + 0.12, -w / 2 + 0.12 + Math.min(0.6, w * 0.28), 0.9, 1.7); }
      // suolai: dviejų pakopų
      const bd = kind === 'ir' || tile ? 0.5 : 0.6;
      const bm = tile ? plain('#d8d3c6', { roughness: 0.3 }) : dark;
      rb(g, bm, -w / 2 + t, 0.42, -d / 2 + t, w / 2 - t - (kind === 'wood' || kind === 'finnish' ? 0.55 : 0), 0.47, -d / 2 + t + bd, 0.006);
      if (!tile && kind !== 'ir') rb(g, bm, -w / 2 + t, 0.78, -d / 2 + t, w / 2 - t - 0.55, 0.83, -d / 2 + t + bd * 0.75, 0.006);
      rb(g, bm, -w / 2 + t, 0.42, -d / 2 + t + bd - 0.02, w / 2 - t - 0.55 * (kind === 'finnish' || kind === 'wood' ? 1 : 0), 0.46, -d / 2 + t + bd + 0.3 > d / 2 - 0.4 ? d / 2 - 0.4 : -d / 2 + t + bd + 0.3, 0.006);
      if (kind === 'ir') for (const x of [-0.3, 0.3]) bx(g, plain('#3a1f1a', { roughness: 0.5 }), x - 0.22, 0.6, -d / 2 + t, x + 0.22, 1.6, -d / 2 + t + 0.03); // IR spinduliuotės plokštės
      if (kind === 'finnish' || kind === 'wood') { // krosnelė su akmenimis kampe
        const sx0 = w / 2 - t - 0.5, sz0 = -d / 2 + t + 0.05;
        const st = kind === 'wood' ? plain('#1d1e20', { roughness: 0.5, metalness: 0.4 }) : plain('#2b2d30', { roughness: 0.3, metalness: 0.7 });
        rb(g, st, sx0, 0.06, sz0, sx0 + 0.42, 0.7, sz0 + 0.42, 0.02);
        const R = rng(hashStr('sauna' + w)); for (let i = 0; i < 14; i++) sp(g, plain('#4a4b4e', { roughness: 0.9 }), sx0 + 0.06 + R() * 0.3, 0.7 + R() * 0.05, sz0 + 0.06 + R() * 0.3, 0.04, 1, 0.8, 1, 0);
        if (kind === 'wood') cy(g, st, sx0 + 0.21, 0.7, sz0 + 0.21, 0.06, h - 0.78, 0.06, 12);
        else bx(g, plain('#aaa', { roughness: 0.4 }), sx0 + 0.3, 0.3, sz0 + 0.42, sx0 + 0.38, 0.38, sz0 + 0.45);
      }
      if (tile) { rb(g, MATS.metal('#c7cacc'), -w / 2 + t + 0.02, 0.06, d / 2 - 0.55, -w / 2 + t + 0.4, 0.4, d / 2 - 0.2, 0.01); cy(g, MATS.chrome(), w / 2 - 0.2, 1.8, -d / 2 + t + 0.03, 0.04, 0.04, 0.04, 12); } // garo generatorius ir purkštukas
      bx(g, MATS.glow('#ffd9a0'), -0.12, h - 0.12, -d / 2 + t + 0.02, 0.12, h - 0.1, -d / 2 + t + 0.06); // šviestuvas
    },
    ikPool: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'rect'), tile = plain(c, { roughness: 0.18 }), cop = plain('#e9e6df', { roughness: 0.3 });
      const water = cached('d6water', () => { const m = new T.MeshStandardMaterial({ color: '#4fb6d6', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.62, depthWrite: false, emissive: '#1b6f8c', emissiveIntensity: 0.25 }); return m; });
      const wy = h - 0.1;
      if (kind === 'round' || kind === 'plunge') {
        const R = Math.min(w, d) / 2, sk = kind === 'round' ? plain('#9a7a55', { roughness: 0.8 }) : MATS.metal('#9aa0a6');
        const skd = sk.clone(); skd.side = T.DoubleSide; skd.userData.cached = true;
        const wl = new T.Mesh(cylGeo(R, R, h, 40, true), skd); wl.position.y = h / 2; g.add(wl);
        cy(g, tile, 0, 0, 0, R - 0.005, 0.05, R - 0.005, 40);
        const rim = new T.Mesh(new T.TorusGeometry(R - 0.04, 0.045, 10, 48), cop); rim.rotation.x = Math.PI / 2; rim.position.y = h - 0.03; g.add(rim);
        const wt = cy(g, water, 0, wy - 0.01, 0, R - 0.06, 0.012, R - 0.06, 40); wt.castShadow = false;
        if (kind === 'round') for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; cy(g, MATS.chrome(), Math.cos(a) * (R - 0.1), h * 0.55, Math.sin(a) * (R - 0.1), 0.018, 0.01, 0.018, 8).rotation.x = Math.PI / 2; }
        return;
      }
      const t = 0.18;
      rb(g, tile, -w / 2, 0, -d / 2, w / 2, h, -d / 2 + t, 0.01); rb(g, tile, -w / 2, 0, d / 2 - t, w / 2, h, d / 2, 0.01);
      rb(g, tile, -w / 2, 0, -d / 2 + t, -w / 2 + t, h, d / 2 - t, 0.01); rb(g, tile, w / 2 - t, 0, -d / 2 + t, w / 2, h, d / 2 - t, 0.01);
      bx(g, tile, -w / 2 + t, 0, -d / 2 + t, w / 2 - t, 0.05, d / 2 - t);
      bx(g, cop, -w / 2 - 0.02, h - 0.03, -d / 2 - 0.02, w / 2 + 0.02, h + 0.012, -d / 2 + t); bx(g, cop, -w / 2 - 0.02, h - 0.03, d / 2 - t, w / 2 + 0.02, h + 0.012, d / 2 + 0.02);
      bx(g, cop, -w / 2 - 0.02, h - 0.03, -d / 2 + t, -w / 2 + t, h + 0.012, d / 2 - t); bx(g, cop, w / 2 - t, h - 0.03, -d / 2 + t, w / 2 + 0.02, h + 0.012, d / 2 - t);
      const wt = bx(g, water, -w / 2 + t, wy - 0.01, -d / 2 + t, w / 2 - t, wy, d / 2 - t); wt.castShadow = false;
      for (let i = 0; i < 3; i++) bx(g, tile, w / 2 - t - 0.3 - i * 0.28, 0.05, d / 2 - t - 0.7, w / 2 - t - i * 0.28 - 0.02, 0.2 + (2 - i) * 0.15, d / 2 - t); // laipteliai
      if (kind === 'swimspa') { for (const sz of [-0.4, 0, 0.4]) cy(g, MATS.chrome(), -w / 2 + t + 0.005, h * 0.5, sz * (d / 2 - t), 0.03, 0.01, 0.03, 10).rotation.z = Math.PI / 2; bx(g, plain('#2b2b2c', { roughness: 0.7 }), -w / 2, 0, -d / 2, w / 2, 0.12, d / 2); } // srovės purkštukai + cokolis
    },
    ikCinema: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'four'), fab = MATS.fabric(c), dark = plain('#1d1e20', { roughness: 0.5 }), seatsN = kind === 'two' ? 2 : kind === 'six' ? 3 : kind === 'projector' ? 3 : 4, rows = kind === 'six' ? 2 : 1;
      // podiumas (kilimas) ir ekranas ant sienos
      const rz = [d / 2 - 0.55, d / 2 - 1.55];
      bx(g, plain('#2a2c33', { roughness: 0.95 }), -w / 2, 0, -d / 2 + 0.05, w / 2, 0.02, d / 2);
      const sw = Math.min(w - 0.3, 2.6), sh = sw * 0.5625;
      bx(g, dark, -sw / 2 - 0.04, 0.35, -d / 2, sw / 2 + 0.04, 0.35 + sh + 0.08, -d / 2 + 0.05);
      bx(g, kind === 'projector' ? plain('#f4f4f2', { roughness: 0.6 }) : MATS.screen(), -sw / 2, 0.39, -d / 2 + 0.05, sw / 2, 0.39 + sh, -d / 2 + 0.056);
      for (const sx of [-1, 1]) { rb(g, plain('#26272a', { roughness: 0.5 }), sx * (sw / 2 + 0.25) - 0.1, 0, -d / 2 + 0.05, sx * (sw / 2 + 0.25) + 0.1, 1.0, -d / 2 + 0.3, 0.02); cy(g, plain('#111', { roughness: 0.6 }), sx * (sw / 2 + 0.25), 0.75, -d / 2 + 0.3, 0.07, 0.01, 0.07, 14).rotation.x = Math.PI / 2; }
      rb(g, plain('#26272a', { roughness: 0.5 }), -0.3, 0, -d / 2 + 0.05, 0.3, 0.3, -d / 2 + 0.4, 0.02); // žemų dažnių kolonėlė
      if (kind === 'projector') bx(g, plain('#e9e6df', { roughness: 0.4 }), -0.2, h - 0.3, 0.2, 0.2, h - 0.15, 0.6); // projektorius ant stovo
      for (let r = 0; r < rows; r++) {
        const z = rz[r], y0 = r ? 0.3 : 0.02;
        if (r) bx(g, plain('#2a2c33', { roughness: 0.95 }), -w / 2, 0.02, z - 0.55, w / 2, y0, d / 2); // pakyla
        const sw2 = Math.min(0.78, (w - 0.2) / seatsN);
        for (let i = 0; i < seatsN; i++) {
          const x = (i - (seatsN - 1) / 2) * (sw2 + 0.02);
          rb(g, fab, x - sw2 / 2, y0 + 0.1, z - 0.4, x + sw2 / 2, y0 + 0.48, z + 0.38, 0.06);                       // sėdynė
          const bk = rb(g, fab, x - sw2 / 2 + 0.04, y0 + 0.3, z + 0.2, x + sw2 / 2 - 0.04, y0 + 1.1, z + 0.4, 0.07); bk.rotation.x = 0.22; // atlošas
          rb(g, fab, x - sw2 / 2, y0 + 0.4, z - 0.38, x - sw2 / 2 + 0.1, y0 + 0.65, z + 0.3, 0.04); rb(g, fab, x + sw2 / 2 - 0.1, y0 + 0.4, z - 0.38, x + sw2 / 2, y0 + 0.65, z + 0.3, 0.04); // porankiai
          bx(g, dark, x - sw2 / 2 + 0.1, y0, z - 0.35, x + sw2 / 2 - 0.1, y0 + 0.1, z + 0.3);
        }
      }
    },
    ikGym: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'cardio'), blk = plain('#1d1e20', { roughness: 0.45, metalness: 0.4 }), st = MATS.metal('#9aa0a6'), rub = plain('#4a4d52', { roughness: 0.95 }), red = plain('#b0301f', { roughness: 0.5 });
      bx(g, rub, -w / 2, 0, -d / 2, w / 2, 0.015, d / 2); // guminė danga
      const plates = (x, y, z, r, n) => { for (let i = 0; i < n; i++) cy(g, blk, x, y, z + i * 0.045, r, 0.04, r, 18).rotation.x = Math.PI / 2; };
      if (kind === 'cardio') { // bėgimo takelis + dviratis
        const tw = 0.9, td = 1.9, x = -w / 2 + tw / 2 + 0.15;
        rb(g, blk, x - tw / 2, 0.1, -td / 2, x + tw / 2, 0.26, td / 2 - 0.2, 0.03); bx(g, plain('#3a3d41', { roughness: 0.8 }), x - tw / 2 + 0.1, 0.26, -td / 2 + 0.05, x + tw / 2 - 0.1, 0.275, td / 2 - 0.25);
        for (const sx of [-1, 1]) { bx(g, st, x + sx * (tw / 2 - 0.03) - 0.015, 0.26, td / 2 - 0.3, x + sx * (tw / 2 - 0.03) + 0.015, 1.1, td / 2 - 0.28); }
        bx(g, blk, x - tw / 2 + 0.03, 1.0, td / 2 - 0.35, x + tw / 2 - 0.03, 1.2, td / 2 - 0.2); bx(g, MATS.screen(), x - 0.2, 1.05, td / 2 - 0.2, x + 0.2, 1.17, td / 2 - 0.195);
        const bx0 = w / 2 - 0.5; // stacionarus dviratis
        rb(g, blk, bx0 - 0.25, 0.03, -0.5, bx0 + 0.25, 0.08, 0.5, 0.02); bx(g, st, bx0 - 0.02, 0.08, -0.35, bx0 + 0.02, 1.0, -0.3); bx(g, blk, bx0 - 0.15, 0.7, 0.0, bx0 + 0.15, 0.75, 0.35); bx(g, blk, bx0 - 0.15, 1.0, -0.45, bx0 + 0.15, 1.05, -0.1); cy(g, red, bx0, 0.38, -0.45, 0.28, 0.05, 0.28, 24).rotation.z = Math.PI / 2;
      } else if (kind === 'strength') { // jėgos stovas, suoliukas, svarmenys
        const rw = 1.3; for (const sx of [-1, 1]) for (const sz of [-1, 0.2]) bx(g, st, sx * rw / 2 - 0.03, 0, -0.1 + sz * 0.4 - 0.03, sx * rw / 2 + 0.03, 2.1, -0.1 + sz * 0.4 + 0.03);
        for (const y of [0.4, 0.9, 1.9, 2.1]) bx(g, st, -rw / 2, y, -0.5 - 0.03, rw / 2, y + 0.03, -0.5 + 0.03);
        const bar = new T.Mesh(cylGeo(0.014, 0.014, 2.2, 10), MATS.chrome()); bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.3, -0.3); g.add(bar); plates(-0.85, 1.3, -0.33, 0.22, 2); plates(0.85, 1.3, -0.33, 0.22, 2);
        rb(g, blk, -0.25, 0.4, 0.5, 0.25, 0.5, 1.5, 0.03); for (const sz of [0.6, 1.4]) bx(g, st, -0.2, 0, sz, 0.2, 0.4, sz + 0.04);
        const rk = w / 2 - 0.35; bx(g, st, rk - 0.3, 0.45, 0.2, rk + 0.3, 0.5, 0.7); bx(g, st, rk - 0.3, 0.85, 0.2, rk + 0.3, 0.9, 0.7); bx(g, st, rk - 0.3, 0, 0.2, rk - 0.27, 0.9, 0.7); bx(g, st, rk + 0.27, 0, 0.2, rk + 0.3, 0.9, 0.7);
        for (let i = 0; i < 6; i++) { cy(g, blk, rk - 0.22 + i * 0.09, 0.5, 0.45, 0.04, 0.12, 0.04, 10); cy(g, blk, rk - 0.22 + i * 0.09, 0.9, 0.45, 0.045, 0.14, 0.045, 10); }
      } else if (kind === 'functional') { // veidrodžiai, kilimėliai, svarmenys, skersinis
        bx(g, MATS.mirror(), -w / 2 + 0.2, 0.2, -d / 2 + 0.01, w / 2 - 0.2, 2.0, -d / 2 + 0.03); bx(g, st, -w / 2 + 0.1, 2.05, -d / 2 + 0.05, w / 2 - 0.1, 2.1, -d / 2 + 0.08);
        for (const x of [-0.5, 0.2]) rb(g, plain(x < 0 ? '#3e5a7c' : '#6f7d5c', { roughness: 0.9 }), x, 0.015, -0.2, x + 0.6, 0.04, 1.5, 0.01);
        const R = rng(hashStr('func' + w)); for (let i = 0; i < 5; i++) { sph(g, blk, w / 2 - 0.35 + (i % 3) * 0.2, 0.18, -d / 2 + 0.3 + Math.floor(i / 3) * 0.25, 0.1 + R() * 0.03, 1, 1, 1); cy(g, blk, w / 2 - 0.35 + (i % 3) * 0.2, 0.26, -d / 2 + 0.3 + Math.floor(i / 3) * 0.25, 0.02, 0.06, 0.02, 8); }
        bx(g, st, -w / 2 + 0.25, 0, d / 2 - 0.5, -w / 2 + 0.3, 2.2, d / 2 - 0.45); bx(g, st, w / 2 - 0.3, 0, d / 2 - 0.5, w / 2 - 0.25, 2.2, d / 2 - 0.45); bx(g, st, -w / 2 + 0.25, 2.15, d / 2 - 0.5, w / 2 - 0.25, 2.2, d / 2 - 0.45);
      } else { // multi: daugiafunkcis treniruoklis su svorių kolone
        bx(g, blk, -w / 2 + 0.1, 0.03, -d / 2 + 0.2, w / 2 - 0.1, 0.1, d / 2 - 0.2); for (const sx of [-1, 1]) bx(g, st, sx * 0.55 - 0.04, 0.1, -0.1, sx * 0.55 + 0.04, 2.1, 0.0); bx(g, st, -0.55, 2.05, -0.1, 0.55, 2.1, 0.0);
        for (let i = 0; i < 12; i++) bx(g, blk, -0.2, 0.15 + i * 0.065, -0.4, 0.2, 0.19 + i * 0.065, -0.1); bx(g, st, -0.015, 0.1, -0.4, 0.015, 2.0, -0.1);
        rb(g, blk, -0.25, 0.4, 0.4, 0.25, 0.5, 0.9, 0.03); bx(g, blk, -0.25, 0.5, 0.85, 0.25, 1.1, 0.9);
        const bar = new T.Mesh(cylGeo(0.015, 0.015, 1.2, 8), MATS.chrome()); bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.95, -0.05); g.add(bar);
      }
    },
    ikBilliard: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'pool8'), wood = d6Wood(c, true), cloth = plain(kind === 'snooker' ? '#1f6a3a' : '#2a7d4a', { roughness: 0.98 }), dk = plain('#1d1e20', { roughness: 0.5 });
      const ph = h - 0.12; // žaidimo paviršiaus aukštis
      rb(g, wood, -w / 2, ph - 0.12, -d / 2, w / 2, ph, d / 2, 0.01); // korpusas
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) rb(g, wood, sx * (w / 2 - 0.2) - 0.1, 0, sz * (d / 2 - 0.15) - 0.1, sx * (w / 2 - 0.2) + 0.1, ph - 0.12, sz * (d / 2 - 0.15) + 0.1, 0.01); // kojos
      bx(g, wood, -w / 2 + 0.25, 0.25, -0.05, w / 2 - 0.25, 0.3, 0.05); // skersinė
      const rl = 0.1;
      bx(g, cloth, -w / 2 + rl, ph, -d / 2 + rl, w / 2 - rl, ph + 0.004, d / 2 - rl); // veltinis
      rb(g, wood, -w / 2, ph, -d / 2, w / 2, ph + 0.05, -d / 2 + rl, 0.012); rb(g, wood, -w / 2, ph, d / 2 - rl, w / 2, ph + 0.05, d / 2, 0.012);
      rb(g, wood, -w / 2, ph, -d / 2 + rl, -w / 2 + rl, ph + 0.05, d / 2 - rl, 0.012); rb(g, wood, w / 2 - rl, ph, -d / 2 + rl, w / 2, ph + 0.05, d / 2 - rl, 0.012);
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1]]) cy(g, dk, x * (w / 2 - rl * 0.6), ph + 0.001, z * (d / 2 - rl * 0.6), 0.04, 0.006, 0.04, 14); // kišenės
      if (kind === 'dining') { bx(g, wood, -w / 2, ph + 0.004, -d / 2, w / 2, ph + 0.05, d / 2); bx(g, plain('#b98a5a', { roughness: 0.5 }), -w / 2 + 0.02, ph + 0.05, -d / 2 + 0.02, w / 2 - 0.02, ph + 0.065, d / 2 - 0.02); return; } // dangtis – valgomojo stalas
      const R = rng(hashStr('bil' + w)), cols = ['#f2d21b', '#1f4fb0', '#c0271f', '#4b2d8a', '#e87a1e', '#1f7a3f', '#7a1f1f', '#111'];
      let n = 0; for (let row = 0; row < 5; row++) for (let i = 0; i <= row; i++) { sph(g, plain(cols[(n++) % 8], { roughness: 0.2 }), w * 0.2 + row * 0.058, ph + 0.032, (i - row / 2) * 0.058, 0.0285); }
      sph(g, plain('#f4f4f0', { roughness: 0.2 }), -w * 0.22, ph + 0.032, 0.0, 0.0285);
      for (let i = 0; i < 2; i++) { const cue = new T.Mesh(cylGeo(0.006, 0.0125, 1.45, 8), MATS.wood('#c9a27a')); cue.rotation.z = Math.PI / 2; cue.position.set(0, ph + 0.5 + i * 0.03, -d / 2 - 0.0 + (i ? 0.3 : 0.2)); cue.visible = true; if (kind !== 'snooker') g.add(cue); }
    },
    ikWine: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'cabinet'), body = plain(lum(c) > 0.7 ? '#e9e6df' : '#2b2b2c', { roughness: 0.3 }), glass = cached('winegl', () => new T.MeshStandardMaterial({ color: '#2a2f33', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.28, depthWrite: false }));
      const bot = plain('#1f3a2a', { roughness: 0.2 }), bot2 = plain('#4a1f2a', { roughness: 0.2 }), wd = MATS.wood(lum(c) < 0.6 ? c : '#8b6a4a');
      if (kind === 'wall') { // vyno kambario siena: atviros lentynos su buteliais + stiklinė siena
        bx(g, wd, -w / 2, 0, -d / 2, w / 2, 0.05, d / 2); bx(g, wd, -w / 2, h - 0.06, -d / 2, w / 2, h, d / 2); bx(g, wd, -w / 2, 0, -d / 2, w / 2, h, -d / 2 + 0.02);
        const cols = Math.max(3, Math.round(w / 0.5)), rows = Math.round((h - 0.2) / 0.3);
        for (let i = 0; i <= cols; i++) bx(g, wd, -w / 2 + (w * i) / cols - 0.01, 0.05, -d / 2, -w / 2 + (w * i) / cols + 0.01, h - 0.06, d / 2);
        for (let j = 1; j < rows; j++) bx(g, wd, -w / 2, 0.05 + ((h - 0.11) * j) / rows - 0.008, -d / 2, w / 2, 0.05 + ((h - 0.11) * j) / rows + 0.008, d / 2);
        if (clutterK() > 0) for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if ((i * 7 + j * 3) % 5 !== 0) d6Bottle(g, (i + j) % 2 ? bot : bot2, -w / 2 + (w * (i + 0.5)) / cols, 0.05 + ((h - 0.11) * (j + 0.5)) / rows - 0.06, 0, 'z');
        const gl = bx(g, glass, -w / 2 + 0.02, 0.06, d / 2 - 0.01, w / 2 - 0.02, h - 0.07, d / 2); gl.castShadow = false; return;
      }
      { const yb = kind === 'under' ? 0.06 : 0.04, t = 0.03, zf = d / 2 - 0.03; bx(g, body, -w / 2, yb, -d / 2, w / 2, h, -d / 2 + t); bx(g, body, -w / 2, yb, -d / 2, -w / 2 + t, h, zf); bx(g, body, w / 2 - t, yb, -d / 2, w / 2, h, zf); bx(g, body, -w / 2, h - t, -d / 2, w / 2, h, zf); bx(g, body, -w / 2, yb, -d / 2, w / 2, yb + t, zf); bx(g, plain('#4a3a2a', { roughness: 0.7 }), -w / 2 + t, yb + t, -d / 2 + t, w / 2 - t, h - t, -d / 2 + t + 0.004); } // tuščiaviduris korpusas – matosi lentynos ir buteliai
      bx(g, plain('#1d1d1f'), -w / 2 + 0.02, 0, -d / 2 + 0.03, w / 2 - 0.02, 0.05, d / 2 - 0.08);
      const z1 = d / 2, nd = kind === 'dual' ? 2 : 1, dh = (h - 0.1) / nd;
      bx(g, MATS.glow('#ffd9a0'), -w / 2 + 0.05, h - 0.06, -d / 2 + 0.04, w / 2 - 0.05, h - 0.05, z1 - 0.06).castShadow = false; // LED juosta viduje
      for (let i = 0; i < nd; i++) {
        const y0 = 0.06 + i * dh, fx = 0.045; { const x0 = -w / 2 + 0.01, x1 = w / 2 - 0.01, y1 = y0 + dh - 0.01; bx(g, body, x0, y0, z1 - 0.045, x0 + fx, y1, z1); bx(g, body, x1 - fx, y0, z1 - 0.045, x1, y1, z1); bx(g, body, x0, y0, z1 - 0.045, x1, y0 + 0.04, z1); bx(g, body, x0, y1 - 0.04, z1 - 0.045, x1, y1, z1); }
        const gl = bx(g, glass, -w / 2 + 0.05, y0 + 0.04, z1 - 0.01, w / 2 - 0.05, y0 + dh - 0.05, z1 + 0.004); gl.castShadow = false;
        bx(g, MATS.metal('#c8cbcf'), w / 2 - 0.06, y0 + 0.1, z1, w / 2 - 0.045, y0 + dh * 0.7, z1 + 0.03);
        const ns = kind === 'under' ? 3 : 5; for (let s = 1; s <= ns; s++) { const yy = y0 + 0.04 + ((dh - 0.1) * s) / (ns + 0.5); bx(g, wd, -w / 2 + 0.05, yy, -d / 2 + 0.05, w / 2 - 0.05, yy + 0.012, z1 - 0.06); if (clutterK() > 0) for (let b = 0; b < Math.floor((w - 0.12) / 0.085); b++) d6Bottle(g, (b + s) % 3 ? bot : bot2, -w / 2 + 0.08 + b * 0.085, yy + 0.047, -0.0, 'z'); }
      }
    },
    ikAC: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'split'), wh = plain(lum(c) > 0.6 ? c : '#f4f4f1', { roughness: 0.3 }), dk = plain('#2a2c30', { roughness: 0.5 });
      if (kind === 'split') { // sieninis blokas: apvalinta viršutinė dalis, išgaubtas priekis, oro išleidimo anga su reguliuojama sklende, LED ekranėlis
        rb(g, wh, -w / 2, h * 0.22, -d / 2, w / 2, h, d / 2 - 0.012, Math.min(0.05, h * 0.3)); rb(g, wh, -w / 2 + 0.006, 0.0, -d / 2, w / 2 - 0.006, h * 0.4, d / 2 - 0.035, 0.03);
        for (let k = 0; k < 18; k++) bx(g, plain(ikDark(lum(c) > 0.6 ? '#f4f4f1' : c, 0.82), { roughness: 0.5 }), -w / 2 + 0.05 + k * ((w - 0.1) / 17), h - 0.004, -d / 2 + 0.04, -w / 2 + 0.054 + k * ((w - 0.1) / 17), h + 0.002, d / 2 - 0.05); // viršutinė grotelė
        bx(g, dk, -w / 2 + 0.035, 0.012, -d / 2 + 0.03, w / 2 - 0.035, 0.05, d / 2 - 0.04); const fl = bx(g, wh, -w / 2 + 0.04, -0.012, -0.012, w / 2 - 0.04, 0.012, 0.012); fl.position.set(0, 0.034, d / 2 - 0.045); fl.rotation.x = -0.55; // sklendė
        bx(g, plain('#cfd2d4', { roughness: 0.5 }), -w / 2 + 0.03, h * 0.33, d / 2 - 0.0125, w / 2 - 0.03, h * 0.335, d / 2 - 0.008); // siūlė tarp dalių
        bx(g, plain('#0c1824', { roughness: 0.1, emissive: '#1b4f7a', emissiveIntensity: 0.5 }), w / 2 - 0.13, h * 0.55, d / 2 - 0.013, w / 2 - 0.05, h * 0.68, d / 2 - 0.009); sph(g, MATS.glow('#7fe0a0'), w / 2 - 0.07, h * 0.5, d / 2 - 0.012, 0.004); }
      else if (kind === 'floor') { rb(g, wh, -w / 2, 0, -d / 2, w / 2, h, d / 2, 0.03); bx(g, dk, -w / 2 + 0.05, h * 0.62, d / 2 - 0.01, w / 2 - 0.05, h * 0.9, d / 2 + 0.004); for (let i = 0; i < 12; i++) bx(g, plain('#d8dadc'), -w / 2 + 0.06, 0.12 + i * 0.025, d / 2 - 0.004, w / 2 - 0.06, 0.125 + i * 0.025, d / 2 + 0.003); }
      else if (kind === 'cassette') { rb(g, wh, -w / 2, 0, -d / 2, w / 2, h, d / 2, 0.01); bx(g, dk, -w / 2 + 0.1, -0.001, -d / 2 + 0.1, w / 2 - 0.1, 0.002, d / 2 - 0.1); for (const [sx, sz] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) bx(g, plain('#d8dadc'), sx ? sx * (w / 2 - 0.06) - 0.012 : -w / 2 + 0.12, -0.003, sz ? sz * (d / 2 - 0.06) - 0.012 : -d / 2 + 0.12, sx ? sx * (w / 2 - 0.06) + 0.012 : w / 2 - 0.12, 0.002, sz ? sz * (d / 2 - 0.06) + 0.012 : d / 2 - 0.12); }
      else { rb(g, wh, -w / 2, 0.06, -d / 2, w / 2, h - 0.04, d / 2, 0.04); bx(g, dk, -w / 2 + 0.05, h * 0.7, d / 2 - 0.01, w / 2 - 0.05, h * 0.85, d / 2 + 0.003); for (const sx of [-1, 1]) cy(g, dk, sx * (w / 2 - 0.05), 0, 0, 0.03, 0.06, 0.03, 10); const hz = new T.Mesh(cylGeo(0.04, 0.04, 0.6, 10), plain('#d8dadc', { roughness: 0.8 })); hz.rotation.z = Math.PI / 2; hz.position.set(0, h * 0.5, -d / 2 - 0.3); g.add(hz); }
    },
    ikVacuum: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'unit'), wh = plain(lum(c) > 0.6 ? c : '#e9e9e7', { roughness: 0.3 }), steel = MATS.metal('#c7cacc'), dk = plain('#2a2c30', { roughness: 0.5 });
      if (kind === 'inlet') { rb(g, plain('#f4f4f1', { roughness: 0.4 }), -w / 2, 0, -d / 2, w / 2, h, d / 2, 0.01); bx(g, dk, -w * 0.3, h * 0.3, d / 2, w * 0.3, h * 0.7, d / 2 + 0.004); return; }
      const R = Math.min(w, d) / 2;
      bx(g, plain('#bdbfc2', { roughness: 0.6 }), -R, h * 0.2, -d / 2, R, h * 0.8, -d / 2 + 0.01); // sienos laikiklis
      cy(g, kind === 'unitl' ? steel : wh, 0, h * 0.12, -d / 2 + R + 0.02, R * 0.92, h * 0.66, R * 0.92, 28); cy(g, steel, 0, h * 0.78, -d / 2 + R + 0.02, R * 0.96, 0.05, R * 0.96, 28); cy(g, dk, 0, 0.0, -d / 2 + R + 0.02, R * 0.85, h * 0.12, R * 0.9, 24);
      cy(g, dk, R * 0.4, h * 0.83, -d / 2 + R + 0.02, 0.03, 0.12, 0.03, 10); bx(g, MATS.glow('#7fe0a0'), -R * 0.2, h * 0.5, -d / 2 + R * 1.9 - 0.005, R * 0.2, h * 0.52, -d / 2 + R * 1.9 + 0.003);
      if (kind === 'kit') { const hose = new T.Mesh(new T.TorusGeometry(0.17, 0.018, 8, 32), plain('#3a3d41', { roughness: 0.6 })); hose.position.set(R + 0.2, h * 0.45, -d / 2 + 0.2); g.add(hose); }
    },
    ikFilter: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'tank'), tank = plain('#d8e2ea', { roughness: 0.35 }), blue = plain('#2d6f9a', { roughness: 0.4 }), steel = MATS.metal('#c7cacc'), pl = plain('#2a2c30', { roughness: 0.5 });
      const tk = (x, z, r, hh, m) => { cy(g, m || tank, x, 0.03, z, r, hh - 0.03, r, 24); const dome = sph(g, m || tank, x, hh, z, r); dome.scale.set(r, r * 0.35, r); cy(g, blue, x, hh + r * 0.3, z, r * 0.55, 0.03, r * 0.55, 16); cy(g, steel, x, hh + 0.07, z, 0.02, 0.1, 0.02, 8); bx(g, pl, x - r, 0, z - r, x + r, 0.03, z + r); };
      if (kind === 'tank') { tk(0, 0, 0.14, h - 0.2); bx(g, steel, -0.02, h * 0.35, 0.13, 0.02, h * 0.4, 0.2); bx(g, pl, -0.05, h * 0.5, 0.14, 0.05, h * 0.62, 0.17); }
      else if (kind === 'softener') { tk(-w / 2 + 0.14, -0.05, 0.13, h - 0.25); tk(-w / 2 + 0.42, -0.05, 0.13, h - 0.25); rb(g, plain('#e9e6df', { roughness: 0.5 }), w / 2 - 0.22, 0, -d / 2 + 0.04, w / 2, 0.75, d / 2 - 0.04, 0.02); bx(g, pl, w / 2 - 0.2, 0.7, -0.1, w / 2 - 0.02, 0.76, 0.1); bx(g, steel, -w / 2 + 0.1, 0.9, 0.05, w / 2 - 0.1, 0.92, 0.12); }
      else if (kind === 'ro') { rb(g, plain('#e9e9e7', { roughness: 0.5 }), -w / 2, 0.03, -d / 2, w / 2, h - 0.12, d / 2, 0.02); for (let i = 0; i < 3; i++) cy(g, i === 2 ? blue : tank, -w / 2 + 0.07 + i * 0.1, h - 0.14, -d / 2 + 0.1, 0.035, 0.2, 0.035, 14); cy(g, MATS.chrome(), w / 2 - 0.05, h - 0.1, d / 2 - 0.05, 0.012, 0.18, 0.012, 8); sph(g, blue, w / 2 - 0.1, 0.12, -0.05, 0.1, 1, 1.2, 1); }
      else { bx(g, MATS.wood('#c9a27a'), -w / 2, 0, -d / 2, w / 2, h, -d / 2 + 0.02); for (let i = 0; i < 3; i++) { cy(g, tank, -w / 2 + 0.1 + i * 0.12, 0.35, -d / 2 + 0.06, 0.045, 0.3, 0.045, 14); cy(g, blue, -w / 2 + 0.1 + i * 0.12, 0.65, -d / 2 + 0.06, 0.05, 0.03, 0.05, 14); } cy(g, steel, w / 2 - 0.1, 0.1, -d / 2 + 0.06, 0.04, 0.6, 0.04, 16); bx(g, MATS.glow('#9fd8ff'), w / 2 - 0.115, 0.4, -d / 2 + 0.1, w / 2 - 0.085, 0.58, -d / 2 + 0.1 + 0.004); }
    },
    ikSmart: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'panel'), blk = plain('#1d1e20', { roughness: 0.3, metalness: 0.3 }), scr = plain('#0c1824', { roughness: 0.08, metalness: 0.3, emissive: '#1b4f7a', emissiveIntensity: 0.55 });
      if (kind === 'panel') { rb(g, plain(lum(c) > 0.7 ? '#e9e9e7' : '#1d1e20', { roughness: 0.4 }), -w / 2, 0, -d / 2, w / 2, h, d / 2, 0.006); bx(g, scr, -w / 2 + 0.012, 0.012, d / 2 - 0.002, w / 2 - 0.012, h - 0.012, d / 2 + 0.002); for (let i = 0; i < 4; i++) bx(g, MATS.glow('#7fd0ff'), -w / 2 + 0.03 + i * 0.05, h * 0.55, d / 2, -w / 2 + 0.06 + i * 0.05, h * 0.75, d / 2 + 0.003); }
      else if (kind === 'hub') { rb(g, plain('#e9e9e7', { roughness: 0.5 }), -w / 2, 0, -d / 2, w / 2, h, d / 2, 0.01); bx(g, plain('#cfd2d4', { roughness: 0.5 }), -w / 2 + 0.02, 0.02, d / 2 - 0.004, w / 2 - 0.02, h - 0.02, d / 2); for (let r = 0; r < 5; r++) { bx(g, blk, -w / 2 + 0.04, 0.06 + r * 0.1, d / 2, w / 2 - 0.04, 0.12 + r * 0.1, d / 2 + 0.012); for (let i = 0; i < 6; i++) bx(g, MATS.glow(i % 3 ? '#7fe0a0' : '#ffb86a'), -w / 2 + 0.06 + i * 0.05, 0.085 + r * 0.1, d / 2 + 0.012, -w / 2 + 0.07 + i * 0.05, 0.095 + r * 0.1, d / 2 + 0.014); } }
      else if (kind === 'keypad') { rb(g, blk, -w / 2, 0, -d / 2, w / 2, h, d / 2, 0.004); for (let r = 0; r < 3; r++) for (let i = 0; i < 2; i++) bx(g, plain('#3a3d41', { roughness: 0.5 }), -w / 2 + 0.008 + i * 0.033, 0.012 + r * 0.035, d / 2, -w / 2 + 0.036 + i * 0.033, 0.04 + r * 0.035, d / 2 + 0.002); }
      else { cy(g, plain('#3a3d41', { roughness: 0.9 }), 0, 0, 0, w * 0.48, h * 0.85, w * 0.5, 24); cy(g, blk, 0, h * 0.85, 0, w * 0.5, 0.01, w * 0.5, 24); const ring = new T.Mesh(new T.TorusGeometry(w * 0.28, 0.004, 6, 24), MATS.glow('#7fd0ff')); ring.rotation.x = Math.PI / 2; ring.position.y = h * 0.86; g.add(ring); }
    },
    // —— virtuvės technika, plautuvės, maišytuvai, dušai, išmanus klozetas, radiatoriai ——
    ikOven: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'single'), inox = lum(c) > 0.55 && c !== '#f2f2ef', body = plain(c, { roughness: inox ? 0.3 : 0.25, metalness: inox ? 0.7 : 0.1 }), glass = plain('#101214', { roughness: 0.06, metalness: 0.3 }), hm = MATS.metal('#c8cbcf');
      const door = (y0, y1, zf, x0 = -w / 2, x1 = w / 2) => { // durys: inox rėmas, giliai įleistas stiklas su vidaus šviesa, strypo rankena su atramomis
        rb(g, body, x0 + 0.004, y0, zf - 0.04, x1 - 0.004, y1, zf, 0.012); const gx = Math.max(0.045, (x1 - x0) * 0.1), gy = Math.max(0.05, (y1 - y0) * 0.14);
        bx(g, plain('#0e1013', { roughness: 0.05, metalness: 0.45, emissive: '#1a2431', emissiveIntensity: 0.35 }), x0 + gx, y0 + gy * 0.9, zf - 0.002, x1 - gx, y1 - gy * 1.3, zf + 0.003);
        const hy = y1 - gy * 0.55; cy(g, hm, (x0 + x1) / 2, hy, zf + 0.04, 0.009, 0.0, 0.009, 10); const hb = new T.Mesh(cylGeo(0.009, 0.009, x1 - x0 - 0.12, 10), hm); hb.rotation.z = Math.PI / 2; hb.position.set((x0 + x1) / 2, hy, zf + 0.038); g.add(hb); for (const sx of [-1, 1]) bx(g, hm, (x0 + x1) / 2 + sx * (x1 - x0 - 0.14) / 2 - 0.006, hy - 0.006, zf, (x0 + x1) / 2 + sx * (x1 - x0 - 0.14) / 2 + 0.006, hy + 0.006, zf + 0.038);
      };
      if (kind === 'range' || kind === 'retro') {
        rb(g, body, -w / 2, 0.05, -d / 2, w / 2, h - 0.03, d / 2 - 0.03, 0.02); bx(g, plain('#1d1d1f'), -w / 2 + 0.02, 0, -d / 2 + 0.03, w / 2 - 0.02, 0.05, d / 2 - 0.08);
        door(0.1, h * 0.62, d / 2); bx(g, glass, -w / 2 + 0.01, h - 0.03, -d / 2, w / 2 - 0.01, h, d / 2 - 0.03);
        const zz = kind === 'range' ? 5 : 4; for (let i = 0; i < zz; i++) { const a = (i / zz) * Math.PI * 2, rx = i === 0 && kind === 'range' ? 0 : Math.cos(a) * w * 0.26, rz = i === 0 && kind === 'range' ? 0 : Math.sin(a) * d * 0.22; cy(g, plain('#2a2c30', { roughness: 0.4 }), rx, h, rz, 0.075 + (i === 0 ? 0.02 : 0), 0.012, 0.075 + (i === 0 ? 0.02 : 0), 20); }
        for (let i = 0; i < 5; i++) cy(g, kind === 'retro' ? MATS.chrome() : plain('#1d1d1f', { roughness: 0.3 }), -w / 2 + 0.08 + i * ((w - 0.16) / 4), h * 0.8, d / 2 - 0.03, 0.022, 0.025, 0.022, 12).rotation.x = Math.PI / 2;
        if (kind === 'retro') { bx(g, MATS.chrome(), -w / 2 + 0.02, h * 0.58, d / 2, w / 2 - 0.02, h * 0.6, d / 2 + 0.05); }
        return;
      }
      rb(g, body, -w / 2, 0, -d / 2, w / 2, h, d / 2 - 0.02, 0.01);
      const ph = Math.min(0.1, h * 0.17), top = h - ph - 0.005; // valdymo skydelis viršuje
      bx(g, plain('#14171a', { roughness: 0.08, metalness: 0.3 }), -w / 2 + 0.008, h - ph, d / 2 - 0.006, w / 2 - 0.008, h - 0.008, d / 2 + 0.002);
      bx(g, plain('#0c1824', { roughness: 0.1, emissive: '#1b4f7a', emissiveIntensity: 0.7 }), -0.05, h - ph * 0.72, d / 2 + 0.002, 0.05, h - ph * 0.3, d / 2 + 0.004);
      if (kind === 'double' || kind === 'combo') { door(0.02, top * 0.5 - 0.005, d / 2); door(top * 0.5 + 0.005, top, d / 2); }
      else { door(0.02, top, d / 2); }
      if (kind === 'steam') bx(g, plain('#7fb8d8', { roughness: 0.3, emissive: '#1b6f8c', emissiveIntensity: 0.4 }), w / 2 - 0.12, h - 0.1, d / 2 - 0.004, w / 2 - 0.04, h - 0.06, d / 2 + 0.004);
      for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) { const kx = sx * (w * 0.2 + i * w * 0.14); const kb = cy(g, hm, kx, h - ph * 0.5, d / 2 + 0.008, 0.016, 0.022, 0.016, 14); kb.rotation.x = Math.PI / 2; cy(g, plain('#1d1d1f', { roughness: 0.3 }), kx, h - ph * 0.5, d / 2 + 0.02, 0.012, 0.01, 0.012, 12).rotation.x = Math.PI / 2; }
    },
    ikHob: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'ind4'), gl = plain('#111214', { roughness: 0.08, metalness: 0.25 }), ring = plain('#3a3c40', { roughness: 0.3 }), steel = MATS.metal('#c7cacc');
      if (/^gas|wok/.test(kind)) {
        bx(g, kind === 'gas4' || kind === 'wok' ? steel : gl, -w / 2, 0, -d / 2, w / 2, h * 0.5, d / 2);
        const pos = kind === 'wok' ? [[-0.25, -0.1, 0.045], [-0.25, 0.1, 0.045], [0.0, -0.1, 0.045], [0.0, 0.1, 0.045], [0.25, 0, 0.075]] : [[-0.15, -0.1, 0.05], [-0.15, 0.1, 0.04], [0.15, -0.1, 0.04], [0.15, 0.1, 0.05]];
        for (const [x, z, r] of pos) { cy(g, plain('#1d1d1f', { roughness: 0.5, metalness: 0.5 }), x * (w / 0.6), h * 0.5, z, r, 0.015, r, 18); cy(g, plain('#555', { roughness: 0.4, metalness: 0.8 }), x * (w / 0.6), h * 0.5 + 0.015, z, r * 0.5, 0.01, r * 0.5, 14); }
        for (let i = 0; i < 4; i++) bx(g, plain('#1d1d1f', { roughness: 0.5, metalness: 0.5 }), -w / 2 + 0.01 + i * 0.01, h * 0.5 + 0.02, -d / 2 + 0.01 + (i % 2) * 0.17, w / 2 - 0.01, h * 0.5 + 0.026, -d / 2 + 0.03 + (i % 2) * 0.17); // grotelės
        return;
      }
      bx(g, gl, -w / 2, 0, -d / 2, w / 2, h, d / 2);
      const rz = kind === 'ind5' ? [[-0.28, -0.1, 0.1], [-0.28, 0.12, 0.08], [0, 0, 0.12], [0.28, -0.1, 0.09], [0.28, 0.12, 0.09]] : kind === 'domino' ? [[0, -0.1, 0.08], [0, 0.12, 0.07]] : kind === 'flex' ? [[-0.28, -0.1, 0.09], [-0.28, 0.12, 0.09], [0.15, 0.01, 0.16], [0.35, 0.01, 0.1]] : [[-0.14, -0.1, 0.09], [-0.14, 0.12, 0.07], [0.14, -0.1, 0.08], [0.14, 0.12, 0.09]];
      for (const [x, z, r] of rz) cy(g, ring, x * (kind === 'domino' ? 1 : w / 0.6), h, z, r, 0.001, r, 28);
      if (kind === 'flex') bx(g, ring, 0.0 - 0.0, h, -0.17, 0.4, h + 0.001, 0.19);
      if (kind === 'downdraft') bx(g, steel, -0.08, h, -0.02, 0.08, h + 0.01, 0.02);
      bx(g, plain('#3a3d41', { roughness: 0.4 }), -w * 0.2, h, d / 2 - 0.05, w * 0.2, h + 0.001, d / 2 - 0.02);
    },
    ikHood: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'chimney'), st = plain(c, { roughness: 0.3, metalness: lum(c) > 0.5 ? 0.7 : 0.2 }), gl = MATS.glass(), dk = plain('#1d1d1f');
      if (kind === 'chimney') { bx(g, st, -w / 2, 0, -d / 2, w / 2, 0.22, d / 2); bx(g, st, -0.15, 0.22, -d / 2, 0.15, h, -d / 2 + 0.3); bx(g, dk, -w / 2 + 0.03, -0.001, -d / 2 + 0.05, w / 2 - 0.03, 0.002, d / 2 - 0.05); }
      else if (kind === 'canopy') { bx(g, st, -w / 2, 0, -d / 2, w / 2, h, d / 2 - 0.02); bx(g, dk, -w / 2 + 0.04, -0.001, -d / 2 + 0.05, w / 2 - 0.04, 0.002, d / 2 - 0.06); }
      else if (kind === 'telescopic') { bx(g, st, -w / 2, 0, -d / 2, w / 2, h, d / 2 - 0.1); bx(g, st, -w / 2 + 0.02, -0.002, d / 2 - 0.12, w / 2 - 0.02, 0.008, d / 2); }
      else if (kind === 'island') { cy(g, st, 0, h * 0.5, 0, 0.1, h * 0.5, 0.1, 4); bx(g, st, -w / 2, 0, -d / 2, w / 2, 0.2, d / 2); bx(g, dk, -w / 2 + 0.04, -0.001, -d / 2 + 0.04, w / 2 - 0.04, 0.002, d / 2 - 0.04); for (const sx of [-0.2, 0.2]) cy(g, plain('#aaa', { metalness: 0.8, roughness: 0.3 }), sx, 0.2 + (h - 0.2) * 0.5, 0, 0.004, h - 0.2, 0.004, 6); }
      else if (kind === 'inclined' || kind === 'curved') { const a = new T.Mesh(boxGeo(w, 0.06, d * 1.15), gl); a.rotation.x = kind === 'inclined' ? -0.62 : -0.8; a.position.set(0, h * 0.55, -d / 2 + 0.2); g.add(a); bx(g, st, -w / 2, 0, -d / 2, w / 2, 0.08, d / 2); bx(g, st, -w / 2, 0, -d / 2, w / 2, h * 0.4, -d / 2 + 0.06); bx(g, dk, -w / 2 + 0.03, -0.001, -d / 2 + 0.1, w / 2 - 0.03, 0.002, d / 2 - 0.05); }
      else { rb(g, st, -w / 2, 0, -d / 2, w / 2, h, d / 2, 0.01); bx(g, dk, -w / 2 + 0.08, -0.002, -d / 2 + 0.08, w / 2 - 0.08, 0.002, d / 2 - 0.08); for (let i = 0; i < 8; i++) bx(g, plain('#bbb'), -w / 2 + 0.1 + i * ((w - 0.2) / 8), -0.004, -d / 2 + 0.09, -w / 2 + 0.11 + i * ((w - 0.2) / 8), 0.0, d / 2 - 0.09); }
    },
    ikDish: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'free'), body = plain(c, { roughness: lum(c) > 0.55 && c !== '#f2f2ef' ? 0.3 : 0.25, metalness: lum(c) > 0.55 && c !== '#f2f2ef' ? 0.7 : 0.1 }), hm = MATS.metal('#c8cbcf'), zf = d / 2;
      if (kind === 'compact') { rb(g, body, -w / 2, 0, -d / 2, w / 2, h, d / 2, 0.015); bx(g, plain('#16191c', { roughness: 0.1 }), -w / 2 + 0.04, 0.05, d / 2 - 0.004, w / 2 - 0.04, h - 0.1, d / 2 + 0.003); bx(g, plain('#2a2c30'), -w / 2 + 0.04, h - 0.08, d / 2, w / 2 - 0.04, h - 0.02, d / 2 + 0.004); const hb2 = new T.Mesh(cylGeo(0.007, 0.007, w - 0.14, 8), hm); hb2.rotation.z = Math.PI / 2; hb2.position.set(0, h - 0.075, d / 2 + 0.03); g.add(hb2); bx(g, MATS.glow('#7fd0ff'), w * 0.2, h - 0.04, d / 2 + 0.002, w * 0.2 + 0.05, h - 0.034, d / 2 + 0.004); return; }
      rb(g, body, -w / 2, 0.08, -d / 2, w / 2, h, zf - 0.02, 0.01); bx(g, plain('#1d1d1f'), -w / 2 + 0.02, 0, -d / 2 + 0.03, w / 2 - 0.02, 0.08, zf - 0.08);
      if (kind === 'drawer') { for (const y of [0.1, 0.5]) { rb(g, body, -w / 2 + 0.005, y, zf - 0.04, w / 2 - 0.005, y + 0.37, zf, 0.01); bx(g, hm, -w / 2 + 0.05, y + 0.3, zf, w / 2 - 0.05, y + 0.315, zf + 0.025); } return; }
      rb(g, body, -w / 2 + 0.005, 0.09, zf - 0.04, w / 2 - 0.005, h - 0.1, zf, 0.012);                     // durys
      bx(g, plain('#16191c', { roughness: 0.9 }), -w / 2 + 0.008, h - 0.103, zf - 0.002, w / 2 - 0.008, h - 0.098, zf + 0.001);  // ssandariklio tarpas
      const hb = new T.Mesh(cylGeo(0.0085, 0.0085, w - (kind === 'built' ? 0.18 : 0.1), 10), hm); hb.rotation.z = Math.PI / 2; hb.position.set(0, h - 0.165, zf + 0.04); g.add(hb); // strypo rankena
      for (const sx of [-1, 1]) bx(g, hm, sx * (w / 2 - (kind === 'built' ? 0.09 : 0.05)) - 0.007, h - 0.172, zf, sx * (w / 2 - (kind === 'built' ? 0.09 : 0.05)) + 0.007, h - 0.158, zf + 0.04);
      bx(g, plain('#14171a', { roughness: 0.08, metalness: 0.3 }), -w / 2 + 0.02, h - 0.095, zf - 0.006, w / 2 - 0.02, h - 0.012, zf + 0.002); // valdymo juosta
      bx(g, plain('#0c1824', { roughness: 0.1, emissive: '#1b4f7a', emissiveIntensity: 0.8 }), -w * 0.12, h - 0.08, zf + 0.002, w * 0.12, h - 0.045, zf + 0.0035);
      for (let k = 0; k < 4; k++) cy(g, k === 3 ? hm : plain('#cfd2d4', { roughness: 0.4 }), -w * 0.4 + k * 0.035 + (k === 3 ? w * 0.74 : 0), h - 0.053, zf + 0.004, k === 3 ? 0.014 : 0.007, 0.006, k === 3 ? 0.014 : 0.007, 12).rotation.x = Math.PI / 2;
      if (kind !== 'built') for (let i = 0; i < 3; i++) bx(g, MATS.glow('#7fd0ff'), w * 0.2 + i * 0.03, h - 0.032, zf + 0.002, w * 0.2 + i * 0.03 + 0.012, h - 0.026, zf + 0.0035);
    },
    ikCoffee: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'built'), body = plain(c, { roughness: 0.3, metalness: lum(c) > 0.55 && c !== '#f2f2ef' ? 0.6 : 0.1 }), blk = plain('#1d1e20', { roughness: 0.4 }), scr = plain('#0c1824', { roughness: 0.1, emissive: '#1b4f7a', emissiveIntensity: 0.5 });
      if (kind === 'built') { rb(g, body, -w / 2, 0, -d / 2, w / 2, h, d / 2 - 0.02, 0.01); bx(g, blk, -w / 2 + 0.03, 0.04, d / 2 - 0.022, w / 2 - 0.03, h - 0.04, d / 2 - 0.016); bx(g, scr, w / 2 - 0.22, h - 0.12, d / 2 - 0.016, w / 2 - 0.05, h - 0.06, d / 2 - 0.012); bx(g, MATS.chrome(), -0.06, 0.18, d / 2 - 0.02, 0.06, 0.27, d / 2 + 0.02); cy(g, plain('#e9e6df', { roughness: 0.3 }), 0, 0.04, d / 2 - 0.04, 0.04, 0.07, 0.035, 14); if (ikP(def, 'steam', 0)) cy(g, MATS.chrome(), w / 2 - 0.12, 0.1, d / 2 + 0.01, 0.005, 0.12, 0.005, 6); return; }
      if (kind === 'capsule') { rb(g, body, -w / 2, 0, -d / 2, w / 2, h, d / 2, 0.02); bx(g, blk, -w / 2 + 0.02, h * 0.5, -d / 2 + 0.01, w / 2 - 0.02, h - 0.01, d / 2 - 0.02); cy(g, plain('#e9e6df', { roughness: 0.4 }), 0, 0, d / 2 - 0.06, 0.03, 0.06, 0.03, 10); return; }
      if (kind === 'drip') { rb(g, body, -w / 2, 0, -d / 2, w / 2, 0.04, d / 2, 0.01); bx(g, body, -w / 2, 0.04, -d / 2, -w / 2 + 0.04, h, -d / 2 + 0.06); bx(g, body, -w / 2, h - 0.08, -d / 2, w / 2, h, d / 2 - 0.05); const jug = cy(g, MATS.glass(), 0, 0.04, 0.03, 0.055, 0.17, 0.065, 16); jug.castShadow = false; return; }
      rb(g, body, -w / 2, 0.04, -d / 2, w / 2, h, d / 2, 0.03); bx(g, blk, -w / 2, 0, -d / 2, w / 2, 0.04, d / 2); bx(g, blk, -w * 0.3, 0.06, d / 2 - 0.12, w * 0.3, 0.075, d / 2 - 0.02);
      cy(g, MATS.chrome(), 0, h * 0.45, d / 2 - 0.15, 0.02, 0.07, 0.02, 10); bx(g, scr, -w * 0.25, h * 0.7, d / 2 - 0.003, w * 0.25, h * 0.85, d / 2 + 0.002);
      if (kind === 'espresso') { cy(g, MATS.chrome(), -w * 0.3, h, 0, 0.07, 0.04, 0.09, 14); sph(g, blk, -w * 0.3, h + 0.07, 0, 0.065); }
    },
    ikSink: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'single'), st = kind === 'granite' ? plain('#26272a', { roughness: 0.55 }) : kind === 'apron' ? plain('#f4f2ec', { roughness: 0.15 }) : MATS.metal('#c7cacc'), dim = plain('#5a5d61', { roughness: 0.4 });
      const bowl = (x0, x1, z0, z1) => { bx(g, st, x0, 0, z0, x1, 0.01, z1); bx(g, st, x0, 0, z0, x0 + 0.008, h, z1); bx(g, st, x1 - 0.008, 0, z0, x1, h, z1); bx(g, st, x0, 0, z0, x1, h, z0 + 0.008); bx(g, st, x0, 0, z1 - 0.008, x1, h, z1); cy(g, dim, (x0 + x1) / 2, 0.011, (z0 + z1) / 2, 0.025, 0.002, 0.025, 14); };
      const rim = (x0, x1, z0, z1) => { bx(g, st, x0 - 0.02, h - 0.005, z0 - 0.02, x1 + 0.02, h + 0.008, z0); bx(g, st, x0 - 0.02, h - 0.005, z1, x1 + 0.02, h + 0.008, z1 + 0.02); bx(g, st, x0 - 0.02, h - 0.005, z0, x0, h + 0.008, z1); bx(g, st, x1, h - 0.005, z0, x1 + 0.02, h + 0.008, z1); };
      if (kind === 'single' || kind === 'granite' || kind === 'apron') { bowl(-w / 2 + 0.03, w / 2 - 0.03, -d / 2 + 0.05, d / 2 - 0.05); rim(-w / 2 + 0.03, w / 2 - 0.03, -d / 2 + 0.05, d / 2 - 0.05); if (kind === 'apron') bx(g, st, -w / 2 + 0.03, -0.04, d / 2 - 0.05, w / 2 - 0.03, h + 0.008, d / 2 - 0.02); }
      else if (kind === 'double') { const m = 0; bowl(-w / 2 + 0.03, -0.01, -d / 2 + 0.05, d / 2 - 0.05); bowl(0.01, w / 2 - 0.03, -d / 2 + 0.05, d / 2 - 0.05); rim(-w / 2 + 0.03, w / 2 - 0.03, -d / 2 + 0.05, d / 2 - 0.05); }
      else if (kind === 'drainer') { bowl(-w / 2 + 0.03, w / 2 - 0.3, -d / 2 + 0.05, d / 2 - 0.05); bx(g, st, w / 2 - 0.3, h - 0.01, -d / 2 + 0.05, w / 2 - 0.03, h + 0.004, d / 2 - 0.05); for (let i = 0; i < 6; i++) bx(g, dim, w / 2 - 0.26 + 0, h + 0.004, -d / 2 + 0.08 + i * 0.06, w / 2 - 0.06, h + 0.007, -d / 2 + 0.09 + i * 0.06); }
      else if (kind === 'round') { cy(g, st, 0, 0, 0, w * 0.46, h, w * 0.4, 28); cy(g, dim, 0, h - 0.002, 0, w * 0.4, 0.004, w * 0.4, 28); cy(g, st, 0, h - 0.004, 0, w * 0.5, 0.01, w * 0.5, 28); }
      else { bowl(-w / 2 + 0.03, 0.1, -d / 2 + 0.03, d / 2 - 0.35); bowl(-w / 2 + 0.03, w / 2 - 0.03, d / 2 - 0.35, d / 2 - 0.03); rim(-w / 2 + 0.03, w / 2 - 0.03, -d / 2 + 0.03, d / 2 - 0.03); } // corner
    },
    ikFaucet: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'kitchen'), m = MATS.metal(c), mk = (pts, r) => { const cv = new T.CatmullRomCurve3(pts.map((q) => new T.Vector3(q[0], q[1], q[2]))); const o = new T.Mesh(new T.TubeGeometry(cv, 18, r, 10, false), m); g.add(o); return o; };
      if (kind === 'kitchen' || kind === 'pulldown') { cy(g, m, 0, 0, 0, 0.025, 0.06, 0.025, 14); mk([[0, 0.06, 0], [0, h * 0.8, 0], [0, h, d * 0.2], [0, h * 0.92, d * 0.45], [0, h * 0.8, d * 0.5]], 0.0125); cy(g, m, 0.04, 0.06, 0.0, 0.007, 0.1, 0.007, 8).rotation.z = -0.6; if (kind === 'pulldown') cy(g, m, 0, h * 0.78, d * 0.5, 0.017, 0.07, 0.013, 10); }
      else if (kind === 'basin') { cy(g, m, 0, 0, 0, 0.022, h * 0.9, 0.022, 14); mk([[0, h * 0.85, 0], [0, h, 0.01], [0, h * 0.97, d * 0.5], [0, h * 0.9, d * 0.55]], 0.011); bx(g, m, 0.03, h * 0.5, -0.008, 0.075, h * 0.54, 0.008); }
      else if (kind === 'wall') { bx(g, m, -0.03, 0, -d / 2, 0.03, 0.06, -d / 2 + 0.02); mk([[0, 0.03, -d / 2 + 0.02], [0, 0.04, 0], [0, 0.03, d / 2 - 0.02]], 0.011); cy(g, m, 0.07, 0.02, -d / 2 + 0.03, 0.02, 0.03, 0.02, 10).rotation.x = Math.PI / 2; cy(g, m, -0.07, 0.02, -d / 2 + 0.03, 0.02, 0.03, 0.02, 10).rotation.x = Math.PI / 2; }
      else if (kind === 'waterfall') { cy(g, m, 0, 0, 0, 0.03, h - 0.02, 0.03, 4); bx(g, m, -0.04, h - 0.03, -0.005, 0.04, h - 0.015, d / 2); bx(g, m, -0.04, 0, 0.0, 0.04, h - 0.03, 0.01); }
      else if (kind === 'bridge') { for (const sx of [-1, 1]) { cy(g, m, sx * w * 0.35, 0, 0, 0.022, h * 0.55, 0.018, 12); cy(g, plain('#e9e6df', { roughness: 0.3 }), sx * w * 0.35, h * 0.55, 0, 0.022, 0.02, 0.022, 12); } mk([[-w * 0.35, h * 0.58, 0], [-w * 0.35, h * 0.85, 0], [0, h * 0.9, 0], [w * 0.35, h * 0.85, 0], [w * 0.35, h * 0.6, 0]], 0.008); mk([[0, h * 0.9, 0], [0, h * 1.0, d * 0.2], [0, h * 0.9, d * 0.5]], 0.011); }
      else if (kind === 'shower') { bx(g, m, -w / 2, 0, -d / 2, w / 2, 0.015, d / 2); cy(g, m, -0.05, 0.015, 0.0, 0.025, 0.04, 0.025, 12).rotation.x = Math.PI / 2; cy(g, m, 0.05, 0.015, 0.0, 0.025, 0.04, 0.025, 12).rotation.x = Math.PI / 2; bx(g, m, -0.015, -0.1, d / 2 - 0.02, 0.015, 0.0, d / 2); }
      else { cy(g, m, 0, 0, 0, 0.026, h * 0.75, 0.024, 14); mk([[0, h * 0.7, 0], [0, h, 0.02], [0, h * 0.94, d * 0.5]], 0.012); bx(g, MATS.glow('#7fd0ff'), -0.006, h * 0.4, 0.02, 0.006, h * 0.44, 0.026); }
    },
    ikRain: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'round'), m = MATS.metal(c), pl = (r) => cy(g, m, 0, 0, 0, r, 0.012, r, 28);
      const arm = (len) => { const o = new T.Mesh(cylGeo(0.012, 0.012, len, 10), m); o.rotation.x = Math.PI / 2; o.position.set(0, 0, len / 2); g.add(o); };
      if (kind === 'ceiling') { cy(g, m, 0, 0, 0, w * 0.5, 0.02, w * 0.5, 36); cy(g, plain('#cfd2d4', { roughness: 0.3, metalness: 0.5 }), 0, -0.001, 0, w * 0.46, 0.004, w * 0.46, 36); return; }
      if (kind === 'rail') { cy(g, m, 0, 0, 0, 0.012, h, 0.012, 10); cy(g, m, 0, 0, 0, 0.04, 0.03, 0.04, 14); const hh = new T.Mesh(cylGeo(0.02, 0.016, 0.2, 12), m); hh.position.set(0.03, h * 0.62, 0.03); hh.rotation.z = -0.15; g.add(hh); return; }
      const top = h; bx(g, m, -0.02, 0, -d / 2, 0.02, 0.07, -d / 2 + 0.02); cy(g, m, 0, 0.03, -d / 2 + 0.01, 0.012, top - 0.03, 0.012, 10);
      const arm0 = new T.Group(); arm0.position.set(0, top, -d / 2 + 0.01); g.add(arm0); const ao = new T.Mesh(cylGeo(0.012, 0.012, d * 0.7, 10), m); ao.rotation.x = Math.PI / 2; ao.position.set(0, 0, d * 0.35); arm0.add(ao);
      const R = Math.min(w, d) * 0.5; if (kind === 'square') bx(arm0, m, -R * 0.5, -0.012, d * 0.7 - R, R * 0.5, 0.004, d * 0.7); else if (kind === 'slim') bx(arm0, m, -w / 2, -0.008, d * 0.2, w / 2, 0.002, d * 0.62); else { const dsk = new T.Mesh(cylGeo(R * 0.55, R * 0.55, 0.014, 28), m); dsk.position.set(0, -0.004, d * 0.7 - R * 0.45); arm0.add(dsk); }
      cy(g, m, 0.1, 0.0, -d / 2 + 0.02, 0.02, 0.05, 0.02, 10); const hand = new T.Mesh(cylGeo(0.018, 0.014, 0.2, 10), m); hand.position.set(0.1, h * 0.45, -d / 2 + 0.06); hand.rotation.z = -0.1; g.add(hand);
      if (kind === 'waterfall') { bx(g, m, -0.1, top * 0.55, -d / 2 + 0.02, 0.1, top * 0.55 + 0.02, -d / 2 + 0.12); for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) cy(g, m, sx * 0.16, 0.4 + i * 0.25, -d / 2 + 0.02, 0.012, 0.01, 0.012, 8).rotation.x = Math.PI / 2; }
    },
    ikSmartWC: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'floor'), cer = MATS.ceramic(), blk = plain('#1d1e20', { roughness: 0.3 }), seatY = 0.42;
      if (kind === 'seat') { rb(g, cer, -w / 2, 0, -d / 2 + 0.05, w / 2, 0.05, d / 2 - 0.05, 0.03); rb(g, plain('#f4f2ec', { roughness: 0.2 }), -w / 2 + 0.02, 0.05, -d / 2 + 0.05, w / 2 - 0.02, 0.09, d / 2 - 0.1, 0.04); bx(g, blk, w / 2 - 0.02, 0.05, -d / 2 + 0.05, w / 2 + 0.06, 0.1, -d / 2 + 0.2); return; }
      const wall = kind === 'wall';
      if (!wall) { rb(g, cer, -w / 2 + 0.02, 0, -d / 2 + 0.1, w / 2 - 0.02, seatY - 0.06, d / 2 - 0.15, 0.04); } else { rb(g, cer, -w / 2 + 0.02, 0.2, -d / 2 + 0.1, w / 2 - 0.02, seatY - 0.04, d / 2 - 0.1, 0.05); bx(g, plain('#cfd2d4', { roughness: 0.5 }), -w / 2, 0.1, -d / 2, w / 2, h - 0.1, -d / 2 + 0.12); }
      rb(g, plain('#f4f2ec', { roughness: 0.18 }), -w / 2 + 0.02, seatY - 0.06, -d / 2 + 0.12, w / 2 - 0.02, seatY + 0.02, d / 2 - 0.1, 0.05); // elektroninė sėdynė
      rb(g, cer, -w / 2 + 0.02, seatY + 0.02, -d / 2 + 0.05, w / 2 - 0.02, seatY + 0.44, -d / 2 + 0.2, 0.04); // atlošas / bakelis
      if (kind === 'tankless') { rb(g, cer, -w / 2 + 0.02, seatY + 0.02, -d / 2 + 0.05, w / 2 - 0.02, seatY + 0.25, -d / 2 + 0.28, 0.06); }
      bx(g, blk, w / 2 - 0.02, seatY - 0.04, -d / 2 + 0.2, w / 2 + 0.05, seatY + 0.03, -d / 2 + 0.45); bx(g, MATS.glow('#7fd0ff'), w / 2 + 0.02, seatY + 0.03, -d / 2 + 0.28, w / 2 + 0.045, seatY + 0.034, -d / 2 + 0.36);
      if (kind === 'remote') { bx(g, blk, w / 2 + 0.08, 0.0, -d / 2 + 0.1, w / 2 + 0.14, 0.015, -d / 2 + 0.22); }
    },
    ikRadiator: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'panel'), m = plain(c, { roughness: 0.4, metalness: lum(c) < 0.5 ? 0.3 : 0.05 }), pipe = MATS.metal('#c7cacc');
      if (kind === 'panel') { for (let k = 0; k < 2; k++) rb(g, m, -w / 2, 0.03, -d / 2 + k * 0.05, w / 2, h - 0.03, -d / 2 + 0.04 + k * 0.05, 0.006); for (let i = 1; i < 14; i++) bx(g, m, -w / 2 + (w * i) / 14 - 0.004, h - 0.03, -d / 2 + 0.02, -w / 2 + (w * i) / 14 + 0.004, h, d / 2 - 0.02); bx(g, m, -w / 2, h - 0.01, -d / 2, w / 2, h, d / 2); }
      else if (kind === 'column') { const n = Math.max(6, Math.round(w / 0.065)); for (let i = 0; i < n; i++) { const x = -w / 2 + 0.03 + (i * (w - 0.06)) / (n - 1); cy(g, m, x, 0.06, -d / 2 + 0.06, 0.02, h - 0.1, 0.02, 10); cy(g, m, x, 0.06, -d / 2 + 0.1, 0.02, h - 0.1, 0.02, 10); } bx(g, m, -w / 2, 0.02, -d / 2 + 0.03, w / 2, 0.07, -d / 2 + 0.14); bx(g, m, -w / 2, h - 0.04, -d / 2 + 0.03, w / 2, h, -d / 2 + 0.14); }
      else if (kind === 'vertical') { const n = 6; for (let i = 0; i < n; i++) rb(g, m, -w / 2 + (i * w) / n + 0.003, 0.05, -d / 2, -w / 2 + ((i + 1) * w) / n - 0.003, h - 0.05, d / 2, 0.01); }
      else if (kind === 'glass') { rb(g, plain(lum(c) > 0.7 ? '#e9e6df' : '#2b2b2c', { roughness: 0.05, metalness: 0.4 }), -w / 2, 0.03, -d / 2, w / 2, h - 0.03, d / 2, 0.006); bx(g, pipe, -w / 2 + 0.04, 0, -d / 2, -w / 2 + 0.06, 0.03, -d / 2 + 0.03); bx(g, pipe, w / 2 - 0.06, 0, -d / 2, w / 2 - 0.04, 0.03, -d / 2 + 0.03); }
      else if (kind === 'trench') { bx(g, plain('#2b2b2c', { roughness: 0.5 }), -w / 2, 0, -d / 2, w / 2, h, d / 2); for (let i = 0; i < Math.round(w / 0.018); i++) bx(g, MATS.metal('#9aa0a6'), -w / 2 + 0.02 + i * 0.018, h, -d / 2 + 0.02, -w / 2 + 0.028 + i * 0.018, h + 0.004, d / 2 - 0.02); }
      else if (kind === 'skirting') { rb(g, m, -w / 2, 0, -d / 2, w / 2, h, d / 2, 0.003); for (let i = 1; i < 14; i++) bx(g, plain('#1d1e20'), -w / 2 + (w * i) / 14, h * 0.3, d / 2 - 0.002, -w / 2 + (w * i) / 14 + 0.004, h * 0.8, d / 2); }
      else { rb(g, plain(c, { roughness: 0.6 }), -w / 2, 0, -d / 2, w / 2, h, d / 2, 0.004); for (let i = 1; i < 5; i++) bx(g, plain('#1d1e20'), -w / 2 + 0.02, (h * i) / 5, d / 2 - 0.001, w / 2 - 0.02, (h * i) / 5 + 0.002, d / 2); }
      if (kind === 'panel' || kind === 'column' || kind === 'vertical') for (const sx of [-1, 1]) cy(g, pipe, sx * (w / 2 - 0.04), 0, -d / 2 + 0.02, 0.012, 0.06, 0.012, 8);
      if (kind === 'panel' && TIER !== 'eco') { // priekinės plokštės vagelės ir termostatinis vožtuvas
        const dk = plain(ikDark(c, 0.8), { roughness: 0.5 }); for (let i = 1; i < Math.round(w / 0.06); i++) bx(g, dk, -w / 2 + i * 0.06 - 0.0015, 0.08, -d / 2 + 0.0905, -w / 2 + i * 0.06 + 0.0015, h - 0.1, -d / 2 + 0.0915);
        cy(g, pipe, w / 2 - 0.05, 0.0, -d / 2 + 0.03, 0.014, 0.05, 0.014, 10); cy(g, plain('#f2f2ef', { roughness: 0.4 }), w / 2 - 0.05, 0.05, -d / 2 + 0.03, 0.022, 0.05, 0.022, 14); const th = cy(g, plain('#f2f2ef', { roughness: 0.4 }), w / 2 - 0.09, 0.075, -d / 2 + 0.03, 0.018, 0.04, 0.018, 12); th.rotation.z = Math.PI / 2;
      }
    },
  });
