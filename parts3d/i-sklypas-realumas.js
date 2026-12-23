/* ================= SKLYPAS, realumas (agentas L, GRAFIKOS KARTELĖ): kiemas kaip tikro sklypo =================
 * Nuogrinda aplink namą (60 cm, nuolydis nuo sienos, kraštas, plėtimosi siūlės), pašto dėžutės + domofono stulpelis, šiukšlių konteinerių aikštelė (aptvaras, 3 ratukiniai
 * konteineriai), vartų įranga (fotoelementai, signalinė lempa, bėgis), tvoros stulpų apykaklės, lietvamzdžių smėlio gaudyklės ir sugerties šuliniai, sieniniai šviestuvai prie durų,
 * vejos kraštai prie terasų ir takų. Kiekviena detalė – kokybės lygis (userData.gl med/high), sujungta pagal medžiagą (vienas piešimo kvietimas medžiagai).
 * Geometrija ir kiekiai – iš N.Core.site (blindSegs, frontDetails, detCfg): sąmata (detailLines) skaičiuoja tą patį. Išjungti: p.site.details.<dalis> = false. */
(function () {
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D || !N.SkDaiktai || !N.SkDaiktai.kit) return;
  const P = N.View3D.prototype, _rebuild = P.rebuild, SK = N.SkDaiktai, { mat, lighten } = SK.kit;
  const G = N.G, M = (cm) => cm / 100, LV = { low: 0, med: 1, high: 2 }, HIDDEN = 31;
  const K = () => N.Env3D && N.Env3D.kit;
  const MC = {};
  const std = (col, o) => { const key = col + JSON.stringify(o || {}); return MC[key] || (MC[key] = Object.assign(new T.MeshStandardMaterial(Object.assign({ color: new T.Color(col), roughness: 0.8, metalness: 0 }, o || {})), { userData: { cached: true, vcColor: col } })); };
  const tex = (def, fb) => { const key = 'tx' + def.id; if (MC[key]) return MC[key]; let m; try { m = N._matOf ? N._matOf(def, { overlay: false }) : std(fb); } catch (e) { m = std(fb); } return (MC[key] = m); };
  let GLOWM = null;
  const glow = () => GLOWM || (GLOWM = Object.assign(new T.MeshStandardMaterial({ color: '#f6f0de', emissive: new T.Color('#ffc880'), emissiveIntensity: 0.03, roughness: 0.4 }), { userData: { cached: true, nightGlow: true } }));
  const glowRedX = () => MC.gr || (MC.gr = Object.assign(new T.MeshStandardMaterial({ color: '#ff5a3c', emissive: new T.Color('#ff3b20'), emissiveIntensity: 0.4, roughness: 0.3 }), { userData: { cached: true } }));
  const glowAmbX = () => MC.ga || (MC.ga = Object.assign(new T.MeshStandardMaterial({ color: '#ffb347', emissive: new T.Color('#ff9a1a'), emissiveIntensity: 0.3, roughness: 0.3 }), { userData: { cached: true, nightAmber: true } }));

  const vcMat = () => MC.vc || (MC.vc = Object.assign(new T.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.65, metalness: 0.15 }), { userData: { cached: true } }));
  /** Grupė → sujungta pagal medžiagą (pasaulio matricos įkeptos): vienas tinklas medžiagai. */
  function bake(grp, view, gl, part, castShadow) {
    grp.updateMatrixWorld(true);
    const by = new Map();
    const VC = vcMat();
    grp.traverse((o) => { if (!o.isMesh || !o.geometry) return; const m = o.material.userData && o.material.userData.vcColor ? VC : o.material; (by.get(m) || by.set(m, []).get(m)).push(o); });
    by.forEach((list, m) => {
      const pos = [], nor = [], uv = [], col = [], isVC = m === VC, cc = new T.Color();
      list.forEach((o) => {
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld);
        const pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv;
        if (isVC) cc.set(o.material.userData.vcColor);
        for (let i = 0; i < pa.count; i++) { pos.push(pa.getX(i), pa.getY(i), pa.getZ(i)); if (na) nor.push(na.getX(i), na.getY(i), na.getZ(i)); else nor.push(0, 1, 0); if (ua) uv.push(ua.getX(i), ua.getY(i)); else uv.push(0, 0); if (isVC) col.push(cc.r, cc.g, cc.b); }
        g.dispose();
      });
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); if (isVC) geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      geo.computeBoundingSphere();
      const me = new T.Mesh(geo, m); me.castShadow = !!castShadow && !(m.transparent); me.receiveShadow = true;
      Object.assign(me.userData, { disposable: true, stage: 'ground', part: part || 'det-real', gl, level: 0 });
      view.root.add(me);
    });
  }
  const box = (g, m, cx, cy, cz, sx, sy, sz, ry) => { const me = new T.Mesh(new T.BoxGeometry(sx, sy, sz), m); me.position.set(cx, cy, cz); if (ry) me.rotation.y = ry; g.add(me); return me; };
  const cyl = (g, m, x, y, z, r, h, seg, r2) => { const me = new T.Mesh(new T.CylinderGeometry(r2 == null ? r : r2, r, h, seg || 12), m); me.position.set(x, y + h / 2, z); g.add(me); return me; };
  /** Vietinė sistema (x – dešinėn palei u, z – į išorę n, y – aukštyn) → pasaulis: grupė su pasukimu. */
  const frame = (view, x, y, nOut, gy) => { const g = new T.Group(); g.position.set(M(x), M(gy), M(y)); g.rotation.y = Math.atan2(nOut[0], nOut[1]); return g; };

  const nearPoly2 = (pts, q, r) => { for (let i = 0; i < pts.length; i++) if (G.proj(pts[i], pts[(i + 1) % pts.length], q).d < r) return true; return false; };
  function build(view) {
    const p = view.p, k = K(), S = N.Core && N.Core.site;
    view.detail2 = { blind: 0, pillar: 0, bins: 0, gateHW: 0, collars: 0, gullies: 0, pits: 0, wallLamps: 0, edging: 0 };
    if (!p || !k || !S || !view.env || (p.site && p.site.detail3d === false)) return;
    const c = S.detCfg(p), ground = (x, y) => k.ground(p, x, y), D = S.derive(p), env = view.env;
    const poly = N.sitePolygon(p), houses = N.levelPolys ? N.levelPolys(p, 0) : [];
    if (!houses.length) return; // be namo – detalių nėra (sąmatoje taip pat tik kai namas pastatytas)
    const wd = view.wd && view.wd.get(0), boxes = [];
    const concM = () => std('#b3b0a8', { roughness: 0.9 }), concD = () => std('#8c8982', { roughness: 0.9 });
    const ALL = new T.Group();
    const pavM = () => tex({ tex: 'paving', color: '#a9a49a', id: 'rl-pav' }, '#a9a49a'), gravM = () => tex({ tex: 'gravel', color: '#b9b3a7', id: 'rl-grav' }, '#b9b3a7');
    const steel = () => std('#4d5258', { roughness: 0.35, metalness: 0.8 }), dark = () => std('#2a2c30', { roughness: 0.55, metalness: 0.2 });
    const wood = () => std('#7a5232', { roughness: 0.8 });

    /* 1) NUOGRINDA: juosta palei išorines sienas, nuolydis nuo sienos 2 %, kraštas, plėtimosi siūlės kas 2 m */
    try {
      if (c.blind) {
        const segs = S.blindSegs(p, c.blind.w), w = c.blind.w, A = new k.Acc(), E = new k.Acc(), J = new k.Acc();
        segs.forEach((s) => {
          const V = (t, o, lift) => { const q = [s.a[0] + s.u[0] * t + s.nn[0] * o, s.a[1] + s.u[1] * t + s.nn[1] * o]; return [M(q[0]), M(ground(q[0], q[1]) + lift), M(q[1]), t / 100, o / 100]; };
          const L = s.L; // [-1, L+1] – persidengimas, kad nebūtų plyšių
          A.quad(V(-1, 0, 4.2), V(L + 1, 0, 4.2), V(L + 1, w, 2.6), V(-1, w, 2.6), [0, 1, 0]);
          if (c.edging !== false) { k.obox(E, s.a.map((v, i) => v + s.nn[i] * (w - 2.5)), s.u, s.nn, -1, L + 1, -3, 3, M(ground(s.a[0] + s.nn[0] * w, s.a[1] + s.nn[1] * w)) - 0.01, M(ground(s.a[0] + s.nn[0] * w, s.a[1] + s.nn[1] * w)) + 0.05, true); }
        });
        // plėtimosi siūlės (betonui) – skersinės tamsios linijos kas ~2 m
        if (c.blind.type === 'concrete') {
          let acc = 0;
          segs.forEach((s) => { acc += s.L; if (acc < 200) return; acc = 0; const V = (t, o) => { const q = [s.a[0] + s.u[0] * t + s.nn[0] * o, s.a[1] + s.u[1] * t + s.nn[1] * o]; return [M(q[0]), M(ground(q[0], q[1]) + 3.0), M(q[1]), 0, 0]; };
            J.quad(V(s.L - 1.5, 0.5), V(s.L + 0.5, 0.5), V(s.L + 0.5, w), V(s.L - 1.5, w), [0, 1, 0]); });
        }
        const tp = c.blind.type, mm = tp === 'gravel' ? gravM() : tp === 'paving' ? pavM() : concM();
        const grp = new T.Group();
        { const me = A.mesh(mm, {}); if (me) { me.receiveShadow = true; me.renderOrder = 1; Object.assign(me.userData, { disposable: true, stage: 'ground', part: 'det-blind', gl: 'med' }); view.root.add(me); } }
        [[E, concD()], [J, std('#4a4843', { roughness: 0.9 })]].forEach(([acc, m]) => { const me = acc.mesh(m, {}); if (me) ALL.add(me); });
        void grp; view.detail2.blind = segs.length;
      }
    } catch (e) { console.error('nuogrinda', e); }

    const fd = S.frontDetails(p);
    /* 2) PAŠTO DĖŽUTĖS + DOMOFONO STULPELIS */
    try {
      if (c.mailbox && fd) {
        const pl = fd.pillar, gy = ground(pl.at[0], pl.at[1]), g = frame(view, pl.at[0], pl.at[1], fd.F.n, gy), brickM = tex({ tex: 'brick', color: '#8a4f3a', id: 'rl-brick' }, '#8a4f3a');
        box(g, concD(), 0, 0.04, 0, 0.5, 0.08, 0.5); // pamatas
        box(g, brickM, 0, 0.8, 0, 0.36, 1.5, 0.36);
        box(g, concM(), 0, 1.58, 0, 0.46, 0.06, 0.46); // dangtelis
        // pašto dėžutė (į gatvę): ant stulpelio priekio
        box(g, steel(), 0, 1.12, 0.215, 0.34, 0.2, 0.07); box(g, dark(), 0, 1.12, 0.252, 0.26, 0.018, 0.004); // anga
        box(g, std('#2a2c30', { roughness: 0.4 }), 0, 1.3, 0.21, 0.3, 0.03, 0.06);
        // domofonas
        box(g, dark(), 0, 0.88, 0.2, 0.2, 0.32, 0.04); cyl(g, std('#101114', { roughness: 0.2, metalness: 0.6 }), 0, 1.01, 0.225, 0.02, 0.012, 14).rotation.x = Math.PI / 2;
        box(g, glow(), 0.0, 0.84, 0.222, 0.07, 0.025, 0.004);
        // namo numeris
        box(g, std('#e6e2d6', { roughness: 0.5 }), 0, 0.64, 0.19, 0.16, 0.1, 0.02);
        // šviestuvas viršuje
        box(g, dark(), 0, 1.68, 0.0, 0.16, 0.14, 0.16); box(g, glow(), 0, 1.68, 0.082, 0.1, 0.08, 0.004);
        ALL.add(g);
        view.detail2.pillar = 1;
        boxes.push({ c: pl.at, u: fd.F.r, hw: 25, hd: 25, id: 'pillar' });
        if (view.lamps) view.lamps.push({ x: M(pl.at[0]), y: M(gy) + 1.68, z: M(pl.at[1]), level: 0, kind: 'out', power: 1.4, color: '#ffe0b0' });
      }
    } catch (e) { console.error('pašto stulpelis', e); }

    /* 3) ŠIUKŠLIŲ KONTEINERIŲ AIKŠTELĖ: trinkelių pagrindas, lentelių aptvaras, ratukiniai konteineriai */
    try {
      if (c.bins && fd) {
        const b = fd.bins, F = fd.F, mid = b.at, gy = ground(mid[0], mid[1]), g = frame(view, mid[0], mid[1], F.n, gy), Lw = (b.s1 - b.s0), Dp = (b.t1 - b.t0), n = Math.max(1, Math.round(+c.bins || 3));
        // frame: z – į gatvę (išorę); t didėja į vidų ⇒ z = −(t − tc)
        box(g, pavM(), 0, 0.012, 0, Lw, 0.024, Dp); // pagrindas (trinkelės)
        box(g, concD(), 0, 0.02, -Dp / 2 - 0.03, Lw + 0.1, 0.04, 0.06); // kraštas vidinėje pusėje
        const wm = wood(), slat = (x0, z0, sx, sz) => { for (let i = 0; i < 7; i++) box(g, wm, x0, 0.18 + i * 0.16, z0, sx, 0.12, sz); };
        slat(0, Dp / 2 - 0.03, Lw, 0.03); // galinė (į gatvę)
        slat(-Lw / 2 + 0.015, 0, 0.03, Dp); slat(Lw / 2 - 0.015, 0, 0.03, Dp);
        for (const sx of [-1, 1]) box(g, wm, sx * (Lw / 2 - 0.015), 0.6, Dp / 2 - 0.03, 0.07, 1.2, 0.07);
        const cols = ['#2f5d3a', '#4a4e54', '#2f4f8a', '#7a6a2a'];
        for (let i = 0; i < n; i++) {
          const x = -Lw / 2 + 0.2 + (Lw - 0.4) * (n === 1 ? 0.5 : i / (n - 1)), bg = new T.Group(); bg.position.set(x, 0.024, 0.04);
          const bm = std(cols[i % cols.length], { roughness: 0.55 }), bgeo = new T.BoxGeometry(0.58, 0.98, 0.7, 1, 1, 1); { const pa = bgeo.attributes.position; for (let q = 0; q < pa.count; q++) { const f = 0.88 + 0.12 * ((pa.getY(q) + 0.49) / 0.98); pa.setX(q, pa.getX(q) * f); pa.setZ(q, pa.getZ(q) * (0.8 + 0.2 * ((pa.getY(q) + 0.49) / 0.98))); } bgeo.computeVertexNormals(); }
          const body = new T.Mesh(bgeo, bm); body.position.y = 0.52; bg.add(body);
          box(bg, std(lighten(cols[i % cols.length], -0.25), { roughness: 0.6 }), 0, 0.55, 0.0, 0.62, 0.03, 0.74); // juosta
          box(bg, std('#25282c', { roughness: 0.45 }), 0, 1.04, -0.01, 0.62, 0.05, 0.68); // dangtis
          box(bg, std('#25282c', { roughness: 0.45 }), 0, 0.99, -0.36, 0.5, 0.03, 0.04); // rankena
          for (const sx of [-1, 1]) { const wh = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.05, 12), std('#1c1d20', { roughness: 0.7 })); wh.rotation.z = Math.PI / 2; wh.position.set(sx * 0.24, 0.1, 0.3); bg.add(wh); }
          g.add(bg);
        }
        ALL.add(g);
        view.detail2.bins = n;
        boxes.push({ c: mid, u: F.r, hw: Lw * 50, hd: Dp * 50, id: 'binpad' });
      }
    } catch (e) { console.error('konteinerių aikštelė', e); }

    /* 4) VARTŲ ĮRANGA: fotoelementai ant vartų staktų, signalinė lempa, bėgis, pavaros dėžė */
    try {
      const GE = k.gateEdge(p, poly), s = p.site || {};
      if (c.gateHW && GE && s.fenceGate !== 'swing') {
        const at = (t, o) => [GE.a[0] + GE.u[0] * t + GE.n[0] * o, GE.a[1] + GE.u[1] * t + GE.n[1] * o], g = new T.Group();
        for (const [t, sd] of [[GE.g0 - 14, 1], [GE.g1 + 14, -1]]) { // fotoelementai (vidinėje pusėje, 55 cm aukštyje)
          const q = at(t, -18), gy = ground(q[0], q[1]), pg = new T.Group(); pg.position.set(M(q[0]), M(gy), M(q[1])); pg.rotation.y = Math.atan2(-GE.n[0], -GE.n[1]);
          box(pg, dark(), 0, 0.3, 0, 0.07, 0.6, 0.07); box(pg, glow(), sd * 0.0, 0.55, 0.04, 0.035, 0.035, 0.01); g.add(pg);
          if (sd > 0) { box(pg, dark(), 0, 0.64, 0, 0.12, 0.1, 0.12); box(pg, glow(), 0, 0.66, 0.062, 0.07, 0.05, 0.004); } // signalinė lempa ant vieno stulpelio
        }
        // pavaros dėžė už vartų skydo galo (vidinė pusė, g0 pusėje)
        const mq = at(GE.g0 - 40, -35), my = ground(mq[0], mq[1]), mg = new T.Group(); mg.position.set(M(mq[0]), M(my), M(mq[1])); mg.rotation.y = Math.atan2(-GE.n[0], -GE.n[1]);
        box(mg, std('#6b7076', { roughness: 0.4, metalness: 0.7 }), 0, 0.2, 0, 0.5, 0.4, 0.28); box(mg, dark(), 0, 0.41, 0, 0.52, 0.02, 0.3); g.add(mg);
        // slenkamų vartų bėgis: žemas plieninis profilis per visą angą
        const r0 = at(GE.g0 - 2, 0), r1 = at(GE.g1 + 2, 0), L = Math.hypot(r1[0] - r0[0], r1[1] - r0[1]), rm = [(r0[0] + r1[0]) / 2, (r0[1] + r1[1]) / 2], rg = ground(rm[0], rm[1]);
        const rail = new T.Mesh(new T.BoxGeometry(M(L), 0.03, 0.06), steel()); rail.position.set(M(rm[0]), M(rg) + 0.04, M(rm[1])); rail.rotation.y = -Math.atan2(GE.u[1], GE.u[0]); g.add(rail);
        if (c.rainGround) { // latakas su grotelėmis per vartų angą (vandens nuo įvažiavimo į gatvę nepaleidžia į kiemą)
          const c0 = at(GE.g0 + 2, -22), c1 = at(GE.g1 - 2, -22), Lc = Math.hypot(c1[0] - c0[0], c1[1] - c0[1]), cm = [(c0[0] + c1[0]) / 2, (c0[1] + c1[1]) / 2], cg = ground(cm[0], cm[1]);
          const cg2 = new T.Group(); cg2.position.set(M(cm[0]), M(cg) + 0.02, M(cm[1])); cg2.rotation.y = -Math.atan2(GE.u[1], GE.u[0]);
          box(cg2, std('#3a3d42', { roughness: 0.4, metalness: 0.8 }), 0, 0, 0, M(Lc), 0.03, 0.22); for (let i = 0; i < Math.floor(Lc / 8); i++) box(cg2, dark(), -M(Lc) / 2 + 0.08 + i * 0.08, 0.017, 0, 0.012, 0.004, 0.18);
          g.add(cg2); view.detail2.channel = M(Lc);
        }
        ALL.add(g);
        view.detail2.gateHW = 1;
      }
    } catch (e) { console.error('vartų įranga', e); }

    /* 4a) LATAKAS PRIEŠ GARAŽO VARTUS (kritika S10) */
    try {
      if (c.rainGround) {
        const g = new T.Group();
        S.garageDoors(p).forEach((d) => {
          const q = [d.c[0] + d.n[0] * 28, d.c[1] + d.n[1] * 28], gy = ground(q[0], q[1]), cg = new T.Group(); cg.position.set(M(q[0]), M(gy) + 0.02, M(q[1])); cg.rotation.y = -Math.atan2(d.u[1], d.u[0]);
          const Lc = d.W - 10; box(cg, std('#3a3d42', { roughness: 0.4, metalness: 0.8 }), 0, 0, 0, M(Lc), 0.03, 0.2); for (let i = 0; i < Math.floor(Lc / 8); i++) box(cg, dark(), -M(Lc) / 2 + 0.08 + i * 0.08, 0.017, 0, 0.012, 0.004, 0.16);
          g.add(cg); view.detail2.garageChannel = (view.detail2.garageChannel || 0) + 1;
        });
        if (g.children.length) ALL.add(g);
      }
    } catch (e) { console.error('garažo latakas', e); }

    /* 4b) VARTELIAI (p.site.wicket): rėmas su stulpeliais, varčia, rankena, spyna, pašto angos pusėje – piešiama prieš tvorą (anga perimetro tvoroje – X / c-roof) */
    try {
      const wk = p.site && p.site.wicket;
      if (wk && fd && c.gateHW !== undefined) {
        const F = fd.F, fh = (p.site.fenceH || 150) / 100, w = (wk.w || 100) / 100, gy = ground(wk.x, wk.y), g = frame(view, wk.x, wk.y, F.n, gy), fr = dark();
        for (const sx of [-1, 1]) box(g, fr, sx * (w / 2 + 0.05), fh / 2, 0.06, 0.1, fh + 0.05, 0.1);
        box(g, fr, 0, fh - 0.03, 0.06, w + 0.2, 0.08, 0.08);
        for (let i = 0; i < Math.round(w / 0.1); i++) box(g, fr, -w / 2 + 0.05 + i * 0.1, (fh - 0.12) / 2 + 0.05, 0.09, 0.025, fh - 0.2, 0.02); // lentjuostės
        box(g, fr, 0, 0.2, 0.09, w, 0.04, 0.025); box(g, fr, 0, fh - 0.25, 0.09, w, 0.04, 0.025);
        box(g, steel(), w / 2 - 0.12, 1.0, 0.11, 0.05, 0.14, 0.03); box(g, steel(), w / 2 - 0.12, 1.1, 0.13, 0.02, 0.1, 0.02); // spyna, rankena
        for (const hy of [0.35, fh - 0.4]) box(g, steel(), -w / 2 + 0.03, hy, 0.1, 0.04, 0.08, 0.04); // vyriai
        ALL.add(g); view.detail2.wicket = 1;
      }
    } catch (e) { console.error('varteliai', e); }

    /* 5) TVOROS STULPŲ APYKAKLĖS (betoninis pamatas virš žemės) */
    try {
      const fo = D.objs.find((o) => o.kind === 'fence' && o.ref === 'fence');
      if (fo && fo.q && fo.q.postsAt && k.fenceOf(p) && (p.site.fenceH == null || p.site.fenceH >= 60)) {
        const grp = new T.Group(), cm = concD(), pts = fo.q.postsAt.slice(0, 220);
        pts.forEach((q) => { const pp = Array.isArray(q) ? q : [q.x, q.y]; const gy = ground(pp[0], pp[1]); box(grp, cm, M(pp[0]), M(gy) + 0.03, M(pp[1]), 0.16, 0.08, 0.16); });
        ALL.add(grp);
        view.detail2.collars = pts.length;
      }
    } catch (e) { console.error('stulpų apykaklės', e); }

    /* 5b) TVOROS BETONINIS PAMATĖLIS (p.site.fencePlinth): 20 cm aukščio juosta po tvora, be vartų / vartelių angų */
    try {
      const fo2 = D.objs.find((o) => o.kind === 'fence' && o.ref === 'fence');
      if (fo2 && fo2.q && fo2.q.runs && p.site && p.site.fencePlinth && k.fenceOf(p)) {
        const pts = poly, A = new k.Acc(), runs = fo2.q.runs; let nPl = 0;
        runs.forEach(([s0, s1]) => { const L = s1 - s0, n = Math.max(1, Math.ceil(L / 80));
          for (let j = 0; j < n; j++) { const a0 = s0 + (L * j) / n, a1 = s0 + (L * (j + 1)) / n, pa = S.pointAt(pts, true, a0), pb = S.pointAt(pts, true, a1); if (!pa || !pb) continue; const d = G.dist(pa, pb); if (d < 1) continue;
            const u = [(pb[0] - pa[0]) / d, (pb[1] - pa[1]) / d], nn = [-u[1], u[0]], gq = ground((pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2); k.obox(A, pa, u, nn, -0.5, d + 0.5, -5, 5, M(gq) - 0.02, M(gq) + 0.2, true); nPl++; } });
        const me = A.mesh(concD(), {}); if (me) ALL.add(me); view.detail2.plinth = nPl;
      }
    } catch (e) { console.error('tvoros pamatėlis', e); }

    /* 6) LIETAUS NUVEDIMAS: lietvamzdžių smėlio gaudyklės su grotelėmis + sugerties šuliniai su dangčiais */
    try {
      if (c.rainGround && N.Core.facade && N.Core.facade.downpipes) {
        const dps = N.Core.facade.downpipes(p).filter((q) => q.x != null), grp = new T.Group(), gr = std('#3a3d42', { roughness: 0.4, metalness: 0.8 });
        const nearEdge = (q) => { let best = null; houses.forEach((pg) => { for (let i = 0; i < pg.length; i++) { const pr = G.proj(pg[i], pg[(i + 1) % pg.length], [q.x, q.y]); if (!best || pr.d < best.d) best = { d: pr.d, q: pr.q, a: pg[i], b: pg[(i + 1) % pg.length] }; } }); return best; };
        const sums = [];
        dps.forEach((q) => {
          const e = nearEdge(q); if (!e) return; const dx = q.x - e.q[0], dy = q.y - e.q[1], L = Math.hypot(dx, dy) || 1, nn = e.d < 3 ? (() => { const eu = [(e.b[0] - e.a[0]), (e.b[1] - e.a[1])], el = Math.hypot(eu[0], eu[1]) || 1; let nv = [-eu[1] / el, eu[0] / el]; const m2 = [(e.a[0] + e.b[0]) / 2 + nv[0] * 30, (e.a[1] + e.b[1]) / 2 + nv[1] * 30]; if (houses.some((pg) => G.inPoly(m2, pg))) nv = [-nv[0], -nv[1]]; return nv; })() : [dx / L, dy / L];
          const gx = e.q[0] + nn[0] * 20, gy2 = e.q[1] + nn[1] * 20, gy = ground(gx, gy2), ro = Math.atan2(nn[0], nn[1]);
          const zones = (p.rooms || []).some((r) => N.isOutdoor(r) && r.type !== 'lawn' && (r.level || 0) === 0 && r.pts && G.inPoly([gx, gy2], r.pts));
          void zones;
          const gg = new T.Group(); gg.position.set(M(gx), M(gy) + 0.03, M(gy2)); gg.rotation.y = ro;
          box(gg, concD(), 0, 0, 0, 0.3, 0.05, 0.3); box(gg, gr, 0, 0.03, 0, 0.24, 0.012, 0.24);
          for (let i = -2; i <= 2; i++) box(gg, dark(), i * 0.042, 0.037, 0, 0.012, 0.006, 0.22);
          grp.add(gg); view.detail2.gullies++; sums.push([e.q[0] + nn[0] * 550, e.q[1] + nn[1] * 550]);
        });
        // šuliniai: grupuojami po 4 lietvamzdžius
        const pits = Math.max(0, Math.ceil(sums.length / 4));
        for (let i = 0; i < pits && i < 6; i++) {
          const pt0 = sums[Math.min(sums.length - 1, Math.floor(i * sums.length / pits))], zn = (p.rooms || []).filter((r) => N.isOutdoor(r) && r.type !== 'lawn' && (r.level || 0) === 0 && r.pts && r.pts.length >= 3);
          let cx = pt0[0], cy = pt0[1], found = false;
          for (const [ox, oy] of [[0, 0], [250, 0], [-250, 0], [0, 250], [0, -250], [500, 0], [-500, 0], [0, 500], [0, -500], [400, 400], [-400, -400], [400, -400], [-400, 400]]) { const qx = pt0[0] + ox, qy = pt0[1] + oy; if (poly && G.inPoly([qx, qy], poly) && !houses.some((pg) => G.inPoly([qx, qy], pg)) && !zn.some((r) => G.inPoly([qx, qy], r.pts)) && !(poly.some((_, ii) => G.proj(poly[ii], poly[(ii + 1) % poly.length], [qx, qy]).d < 120))) { cx = qx; cy = qy; found = true; break; } }
          if (!found) continue;
          const gy = ground(cx, cy);
          cyl(grp, concM(), M(cx), M(gy) + 0.0, M(cy), 0.34, 0.05, 18); cyl(grp, std('#3a3d42', { roughness: 0.5, metalness: 0.7 }), M(cx), M(gy) + 0.05, M(cy), 0.28, 0.02, 18);
          view.detail2.pits++;
        }
        if (grp.children.length) ALL.add(grp);
      }
    } catch (e) { console.error('lietaus nuvedimas', e); }

    /* 7) SIENINIAI ŠVIESTUVAI prie lauko durų */
    try {
      if (c.wallLamps) {
        const g0 = N.levelGeom(p, 0), doors = (p.openings || []).filter((o) => o.kind === 'door' && (o.level || 0) === 0 && N.DOOR_TYPES && N.DOOR_TYPES[o.type || o.cat] && N.DOOR_TYPES[o.type || o.cat].ext), grp = new T.Group();
        doors.slice(0, 4).forEach((o) => {
          let best = null; ((g0 && g0.walls) || []).filter((w) => w.ext).forEach((w) => { const pr = G.proj(w.a, w.b, [o.x, o.y]); if (!best || pr.d < best.d) best = { d: pr.d, w }; }); if (!best) return;
          const w = best.w, L = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L]; let nn = [-u[1], u[0]]; const t = w.t || 30, mp = [o.x + nn[0] * (t / 2 + 25), o.y + nn[1] * (t / 2 + 25)];
          if (houses.some((pg) => G.inPoly(mp, pg))) nn = [-nn[0], -nn[1]];
          const sd = ((o.w || 90) / 2 + 28), q = [o.x + u[0] * sd + nn[0] * (t / 2 + 1), o.y + u[1] * sd + nn[1] * (t / 2 + 1)], gy = ground(o.x, o.y);
          const lg = new T.Group(); lg.position.set(M(q[0]), M(gy) + 2.1, M(q[1])); lg.rotation.y = Math.atan2(nn[0], nn[1]);
          box(lg, dark(), 0, 0, 0.04, 0.09, 0.22, 0.08); box(lg, glow(), 0, 0, 0.085, 0.05, 0.16, 0.006); grp.add(lg);
          if (view.lamps) view.lamps.push({ x: M(q[0]), y: M(gy) + 2.1, z: M(q[1]), level: 0, kind: 'out', power: 1.6, color: '#ffe0b0' });
          view.detail2.wallLamps++;
        });
        if (grp.children.length) ALL.add(grp);
      }
    } catch (e) { console.error('sieniniai šviestuvai', e); }

    /* 8) VEJOS KRAŠTAI prie terasų / takų / aikštelių: plonas plieninis apvadas (kur trinkelės ribojasi su veja) */
    try {
      if (c.edging) {
        const E = new k.Acc(), zs = (p.rooms || []).filter((r) => N.isOutdoor(r) && (r.level || 0) === 0 && /^(patio|terrace)$/.test(r.type) && r.pts && r.pts.length >= 3);
        const all = (p.rooms || []).filter((r) => N.isOutdoor(r) && (r.level || 0) === 0 && r.type !== 'lawn' && r.pts && r.pts.length >= 3).map((r) => r.pts);
        let len = 0;
        zs.forEach((r) => {
          const pts = r.pts;
          for (let i = 0; i < pts.length; i++) {
            const a = pts[i], b = pts[(i + 1) % pts.length], L = G.dist(a, b); if (L < 30) continue;
            const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], area = G.area ? G.area(pts) : 1; let nn = [-u[1], u[0]]; const mp = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
            if (G.inPoly([mp[0] + nn[0] * 12, mp[1] + nn[1] * 12], pts)) nn = [-nn[0], -nn[1]]; void area;
            const k2 = Math.max(1, Math.ceil(L / 100));
            for (let j = 0; j < k2; j++) {
              const s0 = (L * j) / k2, s1 = (L * (j + 1)) / k2, mid = [a[0] + u[0] * (s0 + s1) / 2 + nn[0] * 12, a[1] + u[1] * (s0 + s1) / 2 + nn[1] * 12];
              if (houses.some((hp) => G.inPoly(mid, hp) || nearPoly2(hp, mid, 45)) || (poly && (!G.inPoly(mid, poly) || nearPoly2(poly, mid, 40))) || all.some((pg) => pg !== pts && G.inPoly(mid, pg))) continue;
              const gq = ground(mid[0], mid[1]);
              k.obox(E, [a[0] + nn[0] * 1, a[1] + nn[1] * 1], u, nn, s0 - 0.5, s1 + 0.5, -0.4, 0.4, M(gq) - 0.01, M(gq) + 0.045, true);
              len += (s1 - s0) / 100;
            }
          }
        });
        const me = E.mesh(steel(), {}); if (me) ALL.add(me);
        view.detail2.edgingM = len;
      }
    } catch (e) { console.error('vejos kraštai', e); }
    /* 9) VAZONAI prie lauko durų su tikrais augalais (kūginė tuja / levandų kupstas) – vietoj senų „rutuliukų“ (i-sklypas.js) */
    try {
      const E0 = N.Terrain.entranceInfo ? N.Terrain.entranceInfo(p) : null, SKP = SK.plant, GA = SK.garden;
      if (c.pots && E0 && SKP && GA) {
        const t0 = ((E0.wall && E0.wall.t) || 30) / 2, uu = [-E0.n[1], E0.n[0]], ALLH = new T.Group();
        [[1, 1], [-1, 1], [1, 2.6], [-1, 2.6]].forEach(([sd, mult], i) => {
          const q = [E0.c[0] + E0.n[0] * (t0 + 32) + uu[0] * sd * 105 * mult, E0.c[1] + E0.n[1] * (t0 + 32) + uu[1] * sd * 105 * mult];
          if (houses.some((hp) => G.inPoly(q, hp)) || !poly || !G.inPoly(q, poly)) return;
          const onTerr = (p.rooms || []).some((r) => N.isOutdoor(r) && (r.level || 0) === 0 && r.type !== 'lawn' && r.pts && r.pts.length >= 3 && G.inPoly(q, r.pts));
          if ((p.rooms || []).some((r) => N.isOutdoor(r) && r.type === 'driveway' && r.pts && G.inPoly(q, r.pts))) return;
          const gy = onTerr ? 1.2 : ground(q[0], q[1]), g = new T.Group(); g.position.set(M(q[0]), M(gy), M(q[1]));
          const r0 = i % 2 ? 0.2 : 0.23, ph = 0.42, pc = i % 2 ? '#4a4f54' : '#a4583a', pm = std(pc, { roughness: 0.5 }), sm = std('#3b2f24', { roughness: 1 });
          const lat = new T.Mesh(new T.LatheGeometry([[r0 * 0.62, 0], [r0 * 0.7, 0.01], [r0 * 0.9, ph * 0.12], [r0, ph * 0.9], [r0 * 1.04, ph * 0.96], [r0, ph], [r0 * 0.88, ph], [r0 * 0.86, ph * 0.86], [r0 * 0.6, ph * 0.8]].map((q2) => new T.Vector2(q2[0], q2[1])), 18), pm); g.add(lat);
          const soil = new T.Mesh(new T.CircleGeometry(r0 * 0.88, 14), sm); soil.rotation.x = -Math.PI / 2; soil.position.y = ph * 0.84; g.add(soil);
          SKP.cardCloud(g, 0, ph * 0.84 + (i % 2 ? 0.42 : 0.34), 0, i % 2 ? 0.2 : 0.17, i % 2 ? 0.42 : 0.34, i % 2 ? 0.2 : 0.17, 80, 0.17, SKP.foliageMat(i % 2 ? '#3f7a46' : '#35703c', true), 700 + i);
          (i < 2 ? ALL : ALLH).add(g); view.detail2.pots = (view.detail2.pots || 0) + 1;
        });
        if (ALLH.children.length) bake(ALLH, view, 'high', 'det-pots', true);
      }
    } catch (e) { console.error('vazonai', e); }
    try { bake(ALL, view, 'med', 'det-real', true); } catch (e) { console.error('sklypo realumo sujungimas', e); }
    if (wd && boxes.length) { wd.boxes = wd.boxes || []; boxes.forEach((b) => wd.boxes.push(b)); }
    if (view._setNight) view._setNight(view._night || 0);
    if (view._nightMats) view._nightMats();
  }

  P.rebuild = function (...a) {
    const r = _rebuild.apply(this, a);
    try { build(this); this.dirty = true; } catch (e) { console.error('3D sklypo realumas', e); }
    return r;
  };
  // naktį šviečia sieniniai šviestuvai / stulpelis
  { const nm = P._nightMats; if (nm) P._nightMats = function () { const r = nm.apply(this, arguments); const n = this._night || 0; if (GLOWM) GLOWM.emissiveIntensity = 0.03 + 4.5 * n; if (MC.ga) MC.ga.emissiveIntensity = 0.3 + 1.2 * n; return r; }; }
  N.SiteReal3D = { build };
})();
