
  /* ================= Virtuvės planuotojo moduliai (app/js/kitchen.js, kategorijos km-…) =================
     Kiekvienas modulis – atskiras daiktas: apatinės (durelės / stalčiai), plautuvės, indaplovės, kaitlentės,
     kampinė (L), aukštos (šaldytuvas / orkaitė / sandėliavimas), viršutinės, gartraukiai, užpildai ir ištisinis
     stalviršis su išpjovomis (it.poly, it.cut – cm, vietinės koordinatės, rot 0). Matmenys m, priekis +z, siena −z. */
  const KM = (() => {
    const gapM = () => plain('#1d1d1f');
    const hdl = () => MATS.metal('#9aa0a6');
    const body = (c) => plain(c, { roughness: 0.42 });
    // korpusas su cokoliu; grąžina fasado plokštumos z
    const carcass = (g, w, d, h, c, plinth = 0.1) => {
      const m = body(c), zf = d / 2 - 0.02;
      bx(g, gapM(), -w / 2 + 0.004, 0, -d / 2, w / 2 - 0.004, plinth, zf - 0.05);
      bx(g, m, -w / 2 + 0.002, plinth, -d / 2, w / 2 - 0.002, h, zf);
      return zf;
    };
    // durelių / stalčių fasadai: rows – aukščių dalys iš apačios (pvz. [1] – vienos durelės, [0.4,0.3,0.3] – stalčiai)
    const fronts = (g, x0, x1, y0, y1, zf, c, cols, rows, handleTop) => {
      const m = body(c), gm = gapM(), hm = hdl();
      const W = x1 - x0, H = y1 - y0;
      let y = y0;
      rows.forEach((fr, ri) => {
        const ya = y, yb = y + H * fr; y = yb;
        for (let i = 0; i < cols; i++) {
          const xa = x0 + (W * i) / cols, xb = xa + W / cols;
          const fsn = KFS;
          if (fsn === 'shaker') { // rėmelinis: plona vidinė plokštė + 4 rėmo juostos
            const fw = Math.min(0.07, (xb - xa) * 0.18, (yb - ya) * 0.18);
            rb(g, m, xa + 0.002, ya + 0.002, zf, xb - 0.002, yb - 0.002, zf + 0.012, 0.003);
            bx(g, m, xa + 0.002, ya + 0.002, zf + 0.012, xb - 0.002, ya + 0.002 + fw, zf + 0.022); bx(g, m, xa + 0.002, yb - 0.002 - fw, zf + 0.012, xb - 0.002, yb - 0.002, zf + 0.022);
            bx(g, m, xa + 0.002, ya + 0.002 + fw, zf + 0.012, xa + 0.002 + fw, yb - 0.002 - fw, zf + 0.022); bx(g, m, xb - 0.002 - fw, ya + 0.002 + fw, zf + 0.012, xb - 0.002, yb - 0.002 - fw, zf + 0.022);
            const kx = cols > 1 ? (i % 2 ? xa + 0.06 : xb - 0.06) : xb - 0.06;
            cy(g, hm, kx, (rows.length > 1 ? yb - 0.1 : yb - 0.14), zf + 0.022, 0.014, 0.025, 0.011, 12).rotation.x = Math.PI / 2;
            continue;
          }
          rb(g, m, xa + 0.002, ya + 0.002, zf, xb - 0.002, yb - 0.002, zf + 0.018, 0.004);
          if (fsn === 'handleless') { bx(g, gm, xa + 0.002, yb - 0.028, zf + 0.0185, xb - 0.002, yb - 0.012, zf + 0.0195); continue; } // J profilio griovelis viršuje
          if (fsn === 'groove') { const nG = Math.max(2, Math.round((xb - xa) / 0.07)); for (let q = 1; q < nG; q++) { const gx = xa + ((xb - xa) * q) / nG; bx(g, gm, gx - 0.0015, ya + 0.01, zf + 0.0185, gx + 0.0015, yb - 0.01, zf + 0.0195); } }
          if (rows.length > 1 || handleTop) bx(g, hm, (xa + xb) / 2 - Math.min(0.08, (xb - xa) * 0.3), yb - 0.05, zf + 0.018, (xa + xb) / 2 + Math.min(0.08, (xb - xa) * 0.3), yb - 0.04, zf + 0.04);
          else { const hx = cols > 1 ? (i % 2 ? xa + 0.04 : xb - 0.04) : xb - 0.04; bx(g, hm, hx - 0.006, yb - 0.2, zf + 0.018, hx + 0.006, yb - 0.06, zf + 0.04); }
        }
        if (ri < rows.length - 1) bx(g, gm, x0 + 0.004, yb - 0.002, zf, x1 - 0.004, yb + 0.002, zf + 0.004);
      });
    };
    const cols = (w) => (w > 0.65 ? 2 : 1);
    return { carcass, fronts, cols, gapM, hdl, body };
  })();
  Object.assign(FURN, {
    kmBase: (g, w, d, h, c) => { const zf = KM.carcass(g, w, d, h, c); KM.fronts(g, -w / 2, w / 2, 0.1, h, zf, c, KM.cols(w), [1]); },
    kmDrawer: (g, w, d, h, c) => { const zf = KM.carcass(g, w, d, h, c); KM.fronts(g, -w / 2, w / 2, 0.1, h, zf, c, 1, [0.42, 0.32, 0.26]); },
    kmSink: (g, w, d, h, c) => { const zf = KM.carcass(g, w, d, h, c); KM.fronts(g, -w / 2, w / 2, 0.1, h, zf, c, KM.cols(w) > 1 || w > 0.55 ? 2 : 1, [1], true); },
    kmDish: (g, w, d, h, c) => {
      const zf = KM.carcass(g, w, d, h, c);
      KM.fronts(g, -w / 2, w / 2, 0.1, h, zf, c, 1, [1], true);
      bx(g, MATS.screen(), -w / 2 + 0.01, h - 0.012, zf - 0.02, w / 2 - 0.01, h, zf); // valdymo juosta po stalviršiu
    },
    kmHob: (g, w, d, h, c, def) => {
      const zf = KM.carcass(g, w, d, h, c);
      if (def && def.sub === 'oven') {
        KM.fronts(g, -w / 2, w / 2, h - 0.14, h, zf, c, 1, [1], true);
        const ov = MATS.metal('#b8babc');
        bx(g, ov, -w / 2 + 0.01, 0.12, zf - 0.01, w / 2 - 0.01, h - 0.15, zf + 0.012);
        bx(g, MATS.screen(), -w / 2 + 0.04, 0.16, zf + 0.012, w / 2 - 0.04, h - 0.3, zf + 0.016);
        bx(g, plain('#1b1c1e', { roughness: 0.3 }), -w / 2 + 0.04, h - 0.27, zf + 0.012, w / 2 - 0.04, h - 0.18, zf + 0.016);
        const hb = new T.Mesh(cylGeo(0.008, 0.008, w * 0.7, 10), MATS.chrome()); hb.rotation.z = Math.PI / 2; hb.position.set(0, h - 0.33, zf + 0.04); g.add(hb);
      } else KM.fronts(g, -w / 2, w / 2, 0.1, h, zf, c, 1, [0.42, 0.32, 0.26]);
    },
    // Kampinė L spintelė: galinė siena −z, antroji siena +x (fx 'cR') arba −x ('cL'); pečių gylis 0,6 m
    kmCorner: (g, w, d, h, c, def, it) => {
      const s = it && it.fx === 'cL' ? -1 : 1, k = 0.6;
      const m = KM.body(c), gm = KM.gapM();
      const xs = s * (w / 2), xi = s * (w / 2 - k), zi = -d / 2 + k;
      const X = (a, b) => [Math.min(a, b), Math.max(a, b)];
      let [a0, a1] = X(-s * w / 2, xs);
      bx(g, gm, a0 + 0.004, 0, -d / 2, a1 - 0.004, 0.1, zi - 0.05);
      bx(g, m, a0, 0.1, -d / 2, a1, h, zi - 0.02);
      [a0, a1] = X(xi + s * 0.05, xs);
      bx(g, gm, a0, 0, zi - 0.05, a1, 0.1, d / 2 - 0.004);
      [a0, a1] = X(xi + s * 0.02, xs);
      bx(g, m, a0, 0.1, zi - 0.02, a1, h, d / 2);
      // fasadai: priekinis petys (z = zi) ir šoninis (x = xi)
      [a0, a1] = X(-s * w / 2, xi);
      KM.fronts(g, a0, a1, 0.1, h, zi - 0.02, c, 1, [1], true);
      const sf = new T.Group(); KM.fronts(sf, -(d - k) / 2, (d - k) / 2, 0.1, h, 0, c, 1, [1], true);
      sf.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; sf.position.set(xi + s * 0.02, 0, (zi + d / 2) / 2); g.add(sf);
    },
    kmTall: (g, w, d, h, c, def) => {
      const zf = KM.carcass(g, w, d, h, c);
      const sub = def && def.sub;
      if (sub === 'oven') {
        KM.fronts(g, -w / 2, w / 2, 0.1, 0.8, zf, c, 1, [0.5, 0.5]);
        const ov = MATS.metal('#b8babc');
        bx(g, ov, -w / 2 + 0.01, 0.82, zf - 0.01, w / 2 - 0.01, 1.42, zf + 0.012);
        bx(g, MATS.screen(), -w / 2 + 0.04, 0.86, zf + 0.012, w / 2 - 0.04, 1.3, zf + 0.016);
        bx(g, ov, -w / 2 + 0.01, 1.44, zf - 0.01, w / 2 - 0.01, 1.83, zf + 0.012);
        bx(g, MATS.screen(), -w / 2 + 0.04, 1.48, zf + 0.012, w / 2 - 0.12, 1.79, zf + 0.016);
        KM.fronts(g, -w / 2, w / 2, 1.85, h, zf, c, 1, [1], true);
      } else if (sub === 'fridge') {
        KM.fronts(g, -w / 2, w / 2, 0.1, 0.9, zf, c, 1, [1]);
        KM.fronts(g, -w / 2, w / 2, 0.9, 1.85, zf, c, 1, [1]);
        KM.fronts(g, -w / 2, w / 2, 1.85, h, zf, c, 1, [1], true);
      } else {
        KM.fronts(g, -w / 2, w / 2, 0.1, 1.2, zf, c, KM.cols(w), [1]);
        KM.fronts(g, -w / 2, w / 2, 1.2, h, zf, c, KM.cols(w), [1]);
      }
    },
    kmUpper: (g, w, d, h, c) => {
      const m = KM.body(c), zf = d / 2 - 0.02;
      bx(g, m, -w / 2 + 0.002, 0, -d / 2, w / 2 - 0.002, h, zf);
      KM.fronts(g, -w / 2, w / 2, 0, h, zf, c, KM.cols(w), [1]);
      bx(g, MATS.glow('#fff4dc'), -w / 2 + 0.02, -0.004, -d / 2 + 0.04, w / 2 - 0.02, 0, -d / 2 + 0.1);
    },
    kmHood: (g, w, d, h, c, def) => {
      const st = MATS.metal('#b8babc');
      if (def && def.sub === 'built') { // įmontuojamas po spintele
        bx(g, st, -w / 2 + 0.01, 0, -d / 2, w / 2 - 0.01, 0.18, d / 2 - 0.02);
        bx(g, plain('#2a2c30', { roughness: 0.5 }), -w / 2 + 0.03, -0.002, -d / 2 + 0.03, w / 2 - 0.03, 0, d / 2 - 0.05);
        const m = KM.body(c), zf = d / 2 - 0.02;
        bx(g, m, -w / 2 + 0.002, 0.18, -d / 2, w / 2 - 0.002, h, zf);
        KM.fronts(g, -w / 2, w / 2, 0.18, h, zf, c, KM.cols(w), [1]);
        return;
      }
      const isl = def && def.sub === 'island';
      const cw = isl ? 0.3 : 0.26, cz = isl ? 0 : -d / 2 + cw / 2;
      // gaubtas (nupjauta piramidė) ir kaminas iki lubų
      const geo = new T.CylinderGeometry(Math.SQRT1_2, 1, 1, 4, 1, false, Math.PI / 4);
      const cap = new T.Mesh(geo, st); cap.scale.set(w * 0.72, 0.16, d * 0.72); cap.position.set(0, 0.11, isl ? 0 : 0); g.add(cap);
      bx(g, st, -w / 2, 0, -d / 2, w / 2, 0.03, d / 2);
      bx(g, st, -cw / 2, 0.19, cz - cw / 2, cw / 2, Math.max(0.3, h), cz + cw / 2);
    },
    kmFiller: (g, w, d, h, c) => { const m = KM.body(c); bx(g, m, -w / 2, 0.1, -d / 2, w / 2, h, d / 2); bx(g, KM.gapM(), -w / 2, 0, -d / 2, w / 2, 0.1, d / 2 - 0.05); },
    // Ištisinis stalviršis: it.poly (cm, vietinės), it.cut = [[tipas, cx, cy, w, d, rot]] – 'sink' / 'hob'
    kmTop: (g, w, d, h, c, def, it) => {
      const pts = it && it.poly;
      const topM = topMat(c, it && it.tmat, def && def.topColor); // ne it.top – kitaip sąmata stalviršį skaičiuotų dukart
      if (!pts || pts.length < 3) { bx(g, topM, -w / 2, 0, -d / 2, w / 2, h, d / 2); return; }
      const sh = new T.Shape(pts.map((q) => new T.Vector2(q[0] / 100, -q[1] / 100)));
      const cuts = (it.cut || []).map(([t, cx, cy0, cw, cd, rot]) => {
        const a = ((rot || 0) * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
        const loc = [[-cw / 2, -cd / 2], [cw / 2, -cd / 2], [cw / 2, cd / 2], [-cw / 2, cd / 2]].map(([x, y]) => [cx + x * ca - y * sa, cy0 + x * sa + y * ca]);
        return { t, cx: cx / 100, cy: cy0 / 100, w: cw / 100, d: cd / 100, a, loc };
      });
      cuts.forEach((q) => sh.holes.push(new T.Path(q.loc.map((v) => new T.Vector2(v[0] / 100, -v[1] / 100)))));
      const geo = new T.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      g.add(new T.Mesh(geo, topM));
      cuts.forEach((q) => {
        const f = new T.Group();
        f.position.set(q.cx, 0, q.cy); f.rotation.y = -q.a;
        if (q.t === 'sink') {
          const st = MATS.metal('#c7cacc');
          bx(f, st, -q.w / 2, -0.18, -q.d / 2, q.w / 2, -0.17, q.d / 2);
          bx(f, st, -q.w / 2, -0.18, -q.d / 2, -q.w / 2 + 0.008, h, q.d / 2);
          bx(f, st, q.w / 2 - 0.008, -0.18, -q.d / 2, q.w / 2, h, q.d / 2);
          bx(f, st, -q.w / 2, -0.18, -q.d / 2, q.w / 2, h, -q.d / 2 + 0.008);
          bx(f, st, -q.w / 2, -0.18, q.d / 2 - 0.008, q.w / 2, h, q.d / 2);
          cy(f, plain('#5a5d61', { roughness: 0.4 }), 0, -0.169, 0, 0.03, 0.002, null, 20);
          // maišytuvas už dubens
          const ch = MATS.chrome(), tz = -q.d / 2 - 0.045;
          cy(f, ch, 0, h, tz, 0.022, 0.06);
          cy(f, ch, 0, h + 0.06, tz, 0.012, 0.24);
          bx(f, ch, -0.011, h + 0.28, tz, 0.011, h + 0.3, tz + 0.2);
          bx(f, ch, -0.011, h + 0.24, tz + 0.185, 0.011, h + 0.3, tz + 0.205);
        } else if (q.t === 'hob') {
          const glass = plain('#111214', { roughness: 0.08, metalness: 0.25 });
          bx(f, glass, -q.w / 2 - 0.01, h - 0.004, -q.d / 2 - 0.01, q.w / 2 + 0.01, h + 0.006, q.d / 2 + 0.01);
          const ring = plain('#3a3c40', { roughness: 0.3 });
          const zz = q.w > 0.7 ? [[-0.24, -0.1, 0.1], [-0.24, 0.12, 0.08], [0.02, 0, 0.12], [0.26, -0.08, 0.09]] : [[-0.14, -0.1, 0.09], [-0.14, 0.12, 0.07], [0.14, -0.1, 0.08], [0.14, 0.12, 0.09]];
          for (const [x, z, r] of zz) cy(f, ring, x, h + 0.006, z, r, 0.001, r, 28);
        }
        g.add(f);
      });
    },
  });
