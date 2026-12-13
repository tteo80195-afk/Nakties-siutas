  /* ================= Kainų katalogo (KAT-…) parametriniai modeliai =================
     Daiktai, kuriems nėra artimo esamo modelio: kaitlentė, orkaitė, gartraukis, plautuvė, maišytuvas,
     čiužinys, dušo padėklas ir latakas, dušo sistema, pisuaras, praustuvas, veidrodinė spintelė,
     stiklinė sienelė, LED juosta ir paprasta dėžė. Matmenys – iš katalogo (m), priekis – +z, siena – −z. */
  Object.assign(FURN, {
    katKitLow: (g, w, d, h, c, def, it) => FURN.kitchenLow(g, w, d, h, c, def, Object.assign({}, it || {}, { fx: (it && it.fx) || def.fx || 'none' })),
    katHob: (g, w, d, h, c, def) => {
      const glass = plain('#111214', { roughness: 0.08, metalness: 0.25 });
      rb(g, glass, -w / 2, 0, -d / 2, w / 2, 0.008, d / 2, 0.004);
      const ring = plain('#3a3c40', { roughness: 0.3 });
      const zones = w > 0.7 ? [[-0.24, -0.1, 0.1], [-0.24, 0.12, 0.08], [0.02, 0, 0.12], [0.26, -0.08, 0.09]] : [[-0.15, -0.1, 0.09], [-0.15, 0.12, 0.07], [0.15, -0.1, 0.08], [0.15, 0.12, 0.09]];
      for (const [x, z, r] of zones) { const o = cy(g, ring, x * (w / 0.6 > 1.3 ? 1 : w / 0.6), 0.008, z * (d / 0.52), r, 0.001, r, 28); o.scale.z = 1; }
      if (def.hood) bx(g, plain('#2a2c30', { roughness: 0.5 }), -w * 0.12, 0.008, -d / 2 + 0.04, w * 0.12, 0.012, d / 2 - 0.04);
    },
    katOven: (g, w, d, h, c) => {
      const body = MATS.metal(c);
      bx(g, body, -w / 2, 0, -d / 2, w / 2, h, d / 2 - 0.02);
      bx(g, MATS.screen(), -w / 2 + 0.02, 0.02, d / 2 - 0.02, w / 2 - 0.02, h * 0.78, d / 2);
      bx(g, plain('#1b1c1e', { roughness: 0.3 }), -w / 2 + 0.02, h * 0.82, d / 2 - 0.02, w / 2 - 0.02, h - 0.02, d / 2);
      const hb = new T.Mesh(cylGeo(0.008, 0.008, w * 0.7, 10), MATS.chrome()); hb.rotation.z = Math.PI / 2; hb.position.set(0, h * 0.74, d / 2 + 0.03); g.add(hb);
    },
    katHood: (g, w, d, h, c, def) => {
      const m = MATS.metal(c);
      if (def.hood === 'built') { bx(g, m, -w / 2, 0, -d / 2, w / 2, h, d / 2); bx(g, MATS.black(), -w / 2 + 0.02, -0.002, -d / 2 + 0.02, w / 2 - 0.02, 0, d / 2 - 0.08); return; }
      const ch = Math.min(0.3, w * 0.3), canopy = Math.min(0.12, h * 0.25);
      bx(g, m, -w / 2, 0, -d / 2, w / 2, canopy, d / 2);
      bx(g, MATS.black(), -w / 2 + 0.03, -0.002, -d / 2 + 0.03, w / 2 - 0.03, 0, d / 2 - 0.03);
      const cz = def.hood === 'island' ? 0 : -d / 2 + ch / 2 + 0.02;
      bx(g, m, -ch / 2, canopy, cz - ch / 2 + 0.02, ch / 2, h, cz + ch / 2 - 0.02);
    },
    katSink: (g, w, d, h, c) => {
      const rim = plain(c, { roughness: 0.35 });
      bx(g, rim, -w / 2, 0, -d / 2, w / 2, 0.012, d / 2);
      const n = w > 0.7 ? 2 : 1, iw = (w - 0.08 - (n - 1) * 0.04) / n;
      for (let i = 0; i < n; i++) {
        const x0 = -w / 2 + 0.04 + i * (iw + 0.04), wi = i === 1 ? iw * 0.6 : iw;
        bx(g, plain(darkOf(c), { roughness: 0.5 }), x0, 0.012, -d / 2 + 0.05, x0 + wi, 0.014, d / 2 - 0.05);
      }
    },
    katTap: (g, w, d, h, c) => {
      const m = isLight(c) ? MATS.chrome() : plain(c, { roughness: 0.35, metalness: 0.6 });
      cy(g, m, 0, 0, -d / 2 + 0.03, 0.022, 0.06);
      cy(g, m, 0, 0.06, -d / 2 + 0.03, 0.012, h - 0.08);
      const sp2 = new T.Mesh(cylGeo(0.01, 0.01, Math.max(0.08, w * 0.6), 10), m); sp2.rotation.x = Math.PI / 2; sp2.position.set(0, h - 0.02, -d / 2 + 0.03 + Math.max(0.04, w * 0.3)); g.add(sp2);
    },
    katMattress: (g, w, d, h, c) => {
      rb(g, MATS.fabric(c), -w / 2, 0, -d / 2, w / 2, h, d / 2, Math.min(0.05, h * 0.3));
    },
    katTray: (g, w, d, h, c) => {
      rb(g, MATS.ceramic(), -w / 2, 0, -d / 2, w / 2, Math.max(0.02, h), d / 2, 0.01);
      cy(g, MATS.chrome(), 0, Math.max(0.02, h), 0, 0.05, 0.002, 0.05, 20);
    },
    katDrain: (g, w, d, h) => {
      bx(g, plain('#cfd2d4', { roughness: 0.25, metalness: 0.8 }), -w / 2, 0, -d / 2, w / 2, 0.006, d / 2);
      for (let i = 0; i < 12; i++) bx(g, MATS.black(), -w / 2 + 0.03 + (i * (w - 0.06)) / 12, 0.006, -d / 4, -w / 2 + 0.03 + (i * (w - 0.06)) / 12 + (w - 0.06) / 24, 0.0065, d / 4);
    },
    katShower: (g, w, d, h, c, def) => {
      const m = isLight(c) ? MATS.chrome() : plain(c, { roughness: 0.35, metalness: 0.6 });
      const wz = -d / 2 + 0.02;
      if (def.conceal) {
        bx(g, m, -0.08, 1.0, wz - 0.01, 0.08, 1.16, wz + 0.005);
        cy(g, m, 0, 0.98 + 0.08, wz + 0.04, 0.025, 0.06);
        const head = cy(g, m, 0, 2.08, wz + 0.25, Math.min(0.15, w / 2), 0.01, null, 28); head.scale.z = 1;
        const arm = new T.Mesh(cylGeo(0.01, 0.01, 0.25, 8), m); arm.rotation.x = Math.PI / 2; arm.position.set(0, 2.1, wz + 0.125); g.add(arm);
        return;
      }
      cy(g, m, 0, 0.9, wz + 0.03, 0.012, h);
      bx(g, m, -0.15, 0.95, wz, 0.15, 1.02, wz + 0.06);
      const arm = new T.Mesh(cylGeo(0.01, 0.01, Math.min(0.4, d * 0.8), 8), m); arm.rotation.x = Math.PI / 2; arm.position.set(0, 0.9 + h, wz + Math.min(0.2, d * 0.4)); g.add(arm);
      cy(g, m, 0, 0.9 + h - 0.015, wz + Math.min(0.38, d * 0.8), Math.min(0.15, w / 2), 0.012, null, 28);
    },
    katUrinal: (g, w, d, h) => {
      const cer = MATS.ceramic();
      rb(g, cer, -w / 2, 0, -d / 2, w / 2, h, d / 2 - 0.05, 0.08);
      rb(g, cer, -w / 2 + 0.03, 0.05, d / 2 - 0.12, w / 2 - 0.03, h * 0.55, d / 2, 0.06);
    },
    katBasin: (g, w, d, h, c) => {
      const cer = plain(c || '#ffffff', { roughness: 0.12 });
      rb(g, cer, -w / 2, 0, -d / 2, w / 2, h, d / 2, 0.03);
      const n = w >= 1.1 ? 2 : 1, iw = (w - 0.1) / n;
      for (let i = 0; i < n; i++) bx(g, plain('#e6e6e3', { roughness: 0.2 }), -w / 2 + 0.05 + i * iw + 0.03, h - 0.001, -d / 2 + 0.12, -w / 2 + 0.05 + (i + 1) * iw - 0.03, h + 0.001, d / 2 - 0.05);
      for (let i = 0; i < n; i++) cy(g, MATS.chrome(), -w / 2 + 0.05 + (i + 0.5) * iw, h, -d / 2 + 0.06, 0.012, 0.16);
    },
    katMirrorCab: (g, w, d, h, c) => {
      bx(g, plain(c, { roughness: 0.4 }), -w / 2, 0, -d / 2, w / 2, h, d / 2 - 0.01);
      const n = w > 0.7 ? 2 : 1;
      for (let i = 0; i < n; i++) bx(g, MATS.mirror(), -w / 2 + 0.005 + (i * w) / n, 0.005, d / 2 - 0.01, -w / 2 + ((i + 1) * w) / n - 0.005, h - 0.005, d / 2);
      bx(g, MATS.glow('#fff8e8'), -w / 2 + 0.02, -0.01, -d / 2 + 0.02, w / 2 - 0.02, 0, d / 2 - 0.04);
    },
    katGlass: (g, w, d, h) => {
      bx(g, MATS.glass(), -w / 2, 0, -Math.max(0.004, d / 2), w / 2, h, Math.max(0.004, d / 2));
      bx(g, MATS.chrome(), -w / 2, h - 0.02, -0.008, w / 2, h, 0.008);
      bx(g, MATS.chrome(), -w / 2, 0, -0.008, -w / 2 + 0.02, h, 0.008);
    },
    katStrip: (g, w, d, h, c) => {
      bx(g, plain(c, { roughness: 0.5 }), -w / 2, 0, -d / 2, w / 2, Math.max(0.004, h), d / 2);
      bx(g, MATS.glow('#fff4dc'), -w / 2 + 0.01, -0.002, -d / 2 + 0.002, w / 2 - 0.01, 0, d / 2 - 0.002);
    },
    katBox: (g, w, d, h, c, def) => {
      if (def.kshape === 'panel') { bx(g, plain('#d9d9d6', { roughness: 0.6 }), -w / 2, 0, -d / 2, w / 2, h, d / 2); bx(g, MATS.chrome(), -0.11, h * 0.85, d / 2, 0.11, h * 0.85 + 0.15, d / 2 + 0.01); return; }
      const m = plain(c, { roughness: 0.8 });
      const n = Math.max(3, Math.round(h / 0.12));
      for (let i = 0; i < n; i++) {
        const y0 = (i * h) / n + 0.01, y1 = ((i + 1) * h) / n - 0.01;
        bx(g, m, -w / 2, y0, -d / 2, w / 2, y1, -d / 2 + 0.03); bx(g, m, -w / 2, y0, d / 2 - 0.03, w / 2, y1, d / 2);
        bx(g, m, -w / 2, y0, -d / 2, -w / 2 + 0.03, y1, d / 2); bx(g, m, w / 2 - 0.03, y0, -d / 2, w / 2, y1, d / 2);
      }
      bx(g, plain(darkOf(c), { roughness: 0.9 }), -w / 2 + 0.03, h * 0.6, -d / 2 + 0.03, w / 2 - 0.03, h * 0.62, d / 2 - 0.03);
    },
  });

