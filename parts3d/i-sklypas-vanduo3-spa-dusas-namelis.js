/* ================= SKLYPAS, 9d dalis (agentas L, GRAFIKOS KARTELĖ): SPA / šalto vandens kubilas / pirtis-statinė / lauko dušas / sodo namelis =================
 * „Variantų“ katalogas (kiemas-variantai.json): Kubilas / SPA (hot-tub grafito/pilkas/medis, barrel-sauna, cold-plunge), Lauko dušas (6 spalvos × 3 lygiai).
 * Kiekvienas tipas: SK.defineNew – variantai = formos × paletės, 3 kainų lygiai (-e / optimalus / -p), 3D bazė/med/high, kolizija, sklypo skydelis.
 * Kainos – prielaida (→ K: tikslinti kodus APL-45…49). Vanduo – SK.waterMat (garai vakare – bendras vandens sluoksnis). */
(function () {
  const N = window.N = window.N || {}, T = window.THREE;
  if (!N || !T || !N.SkDaiktai || !N.SkDaiktai.defineNew || !N.SkDaiktai.plant || !N.SkDaiktai.waterMat) return;
  const SK = N.SkDaiktai, P = SK.plant, { mat, B, CY, SPH, lighten } = SK.kit, rng = P.rng, Y = SK.yard || {}, TAU = Math.PI * 2;
  const add = (g, geo, m, sh) => { const me = new T.Mesh(geo, m); me.castShadow = sh !== false; me.receiveShadow = true; g.add(me); return me; };
  const rb = (...a) => SK.rbox(...a);
  const wood = (c, id) => P.wood(c, id || 'sd');
  const steel = (c, r) => mat(c || '#b9bdc2', { roughness: r == null ? 0.3 : r, metalness: 0.9 });
  const glassM = () => mat('#d7ecf2', { roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.26, side: T.DoubleSide, envMapIntensity: 1.6 });
  const GLOW = (c) => mat('#f6f0de', { glow: c || '#7fd8ff' }, 'high');
  const lathe = (g, m, pts, seg) => add(g, new T.LatheGeometry(pts.map((q) => new T.Vector2(q[0], q[1])), seg), m, true);
  const disc = (g, m, r, y, seg, x, z) => { const me = add(g, new T.CircleGeometry(r, seg || 32), m, false); me.rotation.x = -Math.PI / 2; me.position.set(x || 0, y, z || 0); return me; };
  /** Tuščiaviduris stačiakampis (4 sienos). */
  const hollow = (g, m, x0, y0, z0, x1, y1, z1, t) => { B(g, m, x0, y0, z0, x1, y1, z0 + t); B(g, m, x0, y0, z1 - t, x1, y1, z1); B(g, m, x0, y0, z0 + t, x0 + t, y1, z1 - t); B(g, m, x1 - t, y0, z0 + t, x1, y1, z1 - t); };
  const waterRect = (g, w, d, y) => { const me = add(g, new T.PlaneGeometry(w, d), SK.waterMat('#3f9fc2', 'med'), false); me.rotation.x = -Math.PI / 2; me.position.y = y; return me; };
  const waterDisc = (g, r, y, seg) => { const me = add(g, new T.CircleGeometry(r, seg || 40), SK.waterMat('#3f9fc2', 'med'), false); me.rotation.x = -Math.PI / 2; me.position.y = y; return me; };
  /** Dvišlaitis stogas: ketera išilgai z. w – plotis, d – ilgis, y – karnizo aukštis. */
  const gableRoof = (g, mr, mw, w, d, y, rise, over, ridgeCap) => {
    const hw = w / 2 + over, L = Math.hypot(hw, rise), a = Math.atan2(rise, hw);
    for (const s of [-1, 1]) { const sl = B(g, mr, -L / 2, 0, -(d / 2 + over), L / 2, 0.07, d / 2 + over); sl.position.set(s * hw / 2, y + rise / 2 - over * rise / (w / 2) / 2 + 0.03, 0); sl.rotation.z = -s * a; }
    if (ridgeCap) B(g, ridgeCap, -0.08, y + rise - 0.01, -(d / 2 + over), 0.08, y + rise + 0.05, d / 2 + over);
    for (const s of [-1, 1]) { const tri = new T.Shape(); tri.moveTo(-w / 2, 0); tri.lineTo(w / 2, 0); tri.lineTo(0, rise); const me = add(g, new T.ExtrudeGeometry(tri, { depth: 0.04, bevelEnabled: false }), mw, true); me.position.set(0, y, s * (d / 2) - (s > 0 ? 0.04 : 0)); }
  };
  const tile = (c) => { try { return N._matOf({ tex: 'roof', color: c, id: 'sd-roof' + c }); } catch (e) { return mat(c, { roughness: 0.8 }); } };
  const plast = (c) => { try { return N._matOf({ tex: 'plaster', color: c, id: 'sd-pl' + c }); } catch (e) { return mat(c, { roughness: 0.9 }); } };
  const step = (g, m, x, z, w, d, h) => B(g, m, x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2);

  /* ================= 1) SPA kubilas (akrilinis) ================= */
  /** SPA korpusas: stačiakampis su apdaila (spalva c – korpusas, c2 – akrilas). Grąžina vidinius matmenis. */
  function spaRect(g, w, d, c, c2, opt) {
    opt = opt || {}; const H = 0.88, t = 0.1, y0 = 0.1, cab = wood(c, 'spa'), shell = mat(c2, { roughness: 0.22, metalness: 0.05 }), liner = mat(lighten(c2, 0.35), { roughness: 0.16 });
    const hw = w / 2, hd = d / 2, dark = mat('#1d1f22', { roughness: 0.6 });
    hollow(g, cab, -hw, 0, -hd, hw, H, hd, t); B(g, dark, -hw + 0.02, 0, -hd + 0.02, hw - 0.02, 0.08, hd - 0.02); // šešėlinė pamatinė juosta
    for (let i = 1; i < 6; i++) B(g, mat(lighten(c, -0.35), { roughness: 0.8 }), -hw - 0.004, i * H / 6 - 0.01, -hd + 0.04, hw + 0.004, i * H / 6 + 0.01, -hd + 0.045); // lentjuostės
    for (const s of [-1, 1]) { rb(g, shell, w + 0.04, 0.07, 0.17, 0, H, s * (hd - 0.065), 0, 0, 0.06); rb(g, shell, 0.17, 0.07, d - 0.26, s * (hw - 0.065), H, 0, 0, 0, 0.04); }
    // vidinis korpusas: dugnas + sienos + suolai
    B(g, liner, -hw + t, y0, -hd + t, hw - t, y0 + 0.04, hd - t);
    hollow(g, liner, -hw + t, y0, -hd + t, hw - t, H + 0.02, hd - t, 0.05);
    B(g, liner, hw - t - 0.55, y0, -hd + t, hw - t, 0.5, hd - t); B(g, liner, -hw + t, y0, -hd + t, hw - t - 0.55, 0.48, -hd + t + 0.45);
    waterRect(g, w - 2 * t - 0.1, d - 2 * t - 0.1, H - 0.1);
    // čiurkšlės (plieniniai žiedai) ir galvos atramos
    const jm = steel('#d0d4d8', 0.25);
    for (let i = 0; i < 6; i++) { const j = CY(g, jm, 0, 0, 0, 0.035, 0.012, 14); j.rotation.x = Math.PI / 2; j.position.set(hw - t - 0.58 + 0.01 * (i % 2), 0.3 + (i % 3) * 0.12, -hd + t + 0.2 + i * (d - 2 * t - 0.4) / 5); j.rotation.z = Math.PI / 2; j.rotation.x = 0; j.position.x = hw - t - 0.55; }
    for (let i = 0; i < 5; i++) { const j = CY(g, jm, 0, 0, 0, 0.035, 0.012, 14); j.rotation.x = Math.PI / 2; j.position.set(-hw + t + 0.3 + i * (w - 2 * t - 0.9) / 4, 0.3 + (i % 2) * 0.1, -hd + t + 0.455); }
    for (let i = 0; i < 2; i++) rb(g, mat('#2a2c30', { roughness: 0.7 }), 0.5, 0.12, 0.22, -hw * 0.3 + i * hw * 0.65, H + 0.07, -hd + 0.11, 0, 0, 0.05);
    B(g, GLOW('#7fd8ff'), -hw + t + 0.2, y0 + 0.045, -hd + t + 0.5, -hw + t + 0.6, y0 + 0.055, -hd + t + 0.54);
    // valdymo skydelis + laiptelis
    rb(g, mat('#202225', { roughness: 0.4 }), 0.24, 0.05, 0.14, hw - 0.4, H + 0.08, hd - 0.09, 0, 0, 0.03); B(g, mat('#46e0a0', { glow: '#46e0a0' }, 'high'), hw - 0.46, H + 0.125, hd - 0.14, hw - 0.34, H + 0.13, hd - 0.12);
    step(g, wood('#8a6a46', 'spast'), -0.2, hd + 0.22, 0.9, 0.42, 0.26); step(g, wood('#8a6a46', 'spast'), -0.2, hd + 0.5, 0.9, 0.2, 0.14);
    if (opt.cover) { // atremtas standus dangtis
      const pv = new T.Group(); pv.position.set(0, H + 0.1, -hd - 0.05); const cv = rb(pv, mat('#d8d9d6', { roughness: 0.55 }), w * 0.97, 0.11, d * 0.5, 0, 0, d * 0.25, 0, 0, 0.06); pv.rotation.x = -1.55; g.add(pv); B(g, wood(c, 'spa'), -0.3, 0, -hd - 0.15, 0.3, 0.3, -hd - 0.02); cv.castShadow = true;
    }
    return { H };
  }
  /** Aštuonkampis / apvalus SPA. */
  function spaRound(g, w, d, c, c2, seg, extra) {
    const r = Math.min(w, d) / 2, H = 0.88, t = 0.1, y0 = 0.1, cab = wood(c, 'spar'), shell = mat(c2, { roughness: 0.22 }), liner = mat(lighten(c2, 0.35), { roughness: 0.16 });
    lathe(g, cab, [[r, 0], [r, H]], seg).rotation.y = Math.PI / seg; lathe(g, shell, [[r + 0.02, H], [r + 0.02, H + 0.07], [r - 0.14, H + 0.07], [r - 0.14, H]], seg).rotation.y = Math.PI / seg;
    lathe(g, liner, [[r - 0.14, H], [r - 0.14, y0 + 0.5], [r - 0.45, y0]], seg).rotation.y = Math.PI / seg; disc(g, liner, r - 0.4, y0, seg);
    waterDisc(g, r - 0.16, H - 0.1, seg); lathe(g, mat(lighten(c, -0.3), { roughness: 0.8 }), [[r + 0.004, 0.25], [r + 0.004, 0.28], [r + 0.004, 0.55], [r + 0.004, 0.58]], seg).rotation.y = Math.PI / seg;
    const jm = steel('#d0d4d8', 0.25);
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, j = CY(g, jm, 0, 0, 0, 0.035, 0.012, 14); j.position.set(Math.cos(a) * (r - 0.3), 0.32 + (i % 2) * 0.1, Math.sin(a) * (r - 0.3)); j.rotation.set(0, -a, Math.PI / 2); j.rotation.order = 'YZX'; }
    for (let i = 0; i < 3; i++) { const a = -0.6 + i * 0.6 - Math.PI / 2; rb(g, mat('#2a2c30', { roughness: 0.7 }), 0.4, 0.12, 0.2, Math.cos(a) * (r - 0.12), H + 0.07, Math.sin(a) * (r - 0.12), -a - Math.PI / 2, 0, 0.05); }
    CY(g, GLOW('#7fd8ff'), 0, y0 + 0.01, 0, 0.16, 0.02, 20);
    step(g, wood('#8a6a46', 'spast'), 0, r + 0.2, 0.9, 0.4, 0.28); step(g, wood('#8a6a46', 'spast'), 0, r + 0.5, 0.9, 0.2, 0.14);
    if (extra) extra(r, H);
  }
  /** Pripučiamas SPA. */
  function spaInflatable(g, w, d, c, c2) {
    const r = Math.min(w, d) / 2 * 0.86, rub = mat(c, { roughness: 0.75 }), inn = mat(lighten(c2, 0.2), { roughness: 0.6 });
    disc(g, mat('#3a3d40', { roughness: 0.9 }), r + 0.3, 0.012, 40);
    lathe(g, rub, [[r * 0.98, 0.02], [r * 1.0, 0.08], [r * 1.07, 0.2], [r * 1.08, 0.36], [r * 1.05, 0.5], [r * 0.98, 0.58], [r * 0.9, 0.6]], 40);
    lathe(g, inn, [[r * 0.88, 0.58], [r * 0.86, 0.3], [r * 0.84, 0.08]], 40); disc(g, inn, r * 0.84, 0.08, 40); waterDisc(g, r * 0.86, 0.45, 40);
    for (let i = 0; i < 6; i++) lathe(g, mat(lighten(c, -0.18), { roughness: 0.8 }), [[r * (1.075 + 0.0), 0.12 + i * 0.075], [r * 1.08, 0.125 + i * 0.075]], 40); // siūlės
    B(g, mat('#2a2c30', { roughness: 0.6 }), r + 0.1, 0, -0.2, r + 0.45, 0.32, 0.2); CY(g, mat('#202225', { roughness: 0.6 }), r + 0.28, 0.32, 0, 0.06, 0.04, 12); // siurblys
    const hose = new T.Mesh(new T.TorusGeometry(0.25, 0.018, 8, 20, Math.PI), mat('#2a2c30', { roughness: 0.6 })); hose.position.set(r + 0.1, 0.34, 0); hose.rotation.set(0, 0, Math.PI * 0.5); g.add(hose);
    disc(g, mat('#d8d9d6', { roughness: 0.6 }), r * 0.8, 0.46, 30, 0, 0).visible = false;
  }
  SK.defineNew({
    cat: 'sk-spa', id: 'aplinka-spa', name: 'SPA kubilas', w: 230, d: 210, h: 90, base: 'APL-45', eur: [2400, 7800, 19000], prefer: 'house', kw: 'spa kubilas hot tub akrilas jacuzzi masažas čiurkšlės atostogos', box: true,
    forms: ['Akrilinis SPA su dangčiu', 'Aštuonkampis SPA', 'Pripučiamas SPA', 'SPA po pavėsine'], pal: [['grafito', '#3a3c40', '#4f5560'], ['pilkas', '#8b8e92', '#c9cbcd'], ['medis', '#8a5b36', '#d9d9d4']],
    model(g, w, d, h, c, c2, form) {
      if (form === 0) spaRect(g, w - 0.1, d - 0.1, c, c2 || '#4f5560', { cover: true });
      else if (form === 1) spaRound(g, w, d, c, c2 || '#4f5560', 8, null);
      else if (form === 2) spaInflatable(g, w, d, c, c2 || '#4f5560');
      else { // pavėsinė
        const hw = w / 2, hd = d / 2, pm = wood(lighten(c, -0.1), 'sp3');
        spaRect(g, w - 0.7, d - 0.5, c, c2 || '#4f5560', {}); const sl = wood('#6e4526', 'slat');
        for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B(g, pm, x * (hw - 0.06) - 0.06, 0, z * (hd - 0.06) - 0.06, x * (hw - 0.06) + 0.06, 2.35, z * (hd - 0.06) + 0.06);
        for (const z of [-1, 1]) B(g, pm, -hw, 2.3, z * (hd - 0.06) - 0.07, hw, 2.42, z * (hd - 0.06) + 0.07); for (const x of [-1, 1]) B(g, pm, x * (hw - 0.06) - 0.07, 2.3, -hd, x * (hw - 0.06) + 0.07, 2.42, hd);
        for (let i = 0; i < 9; i++) B(g, sl, -hw + 0.1 + i * (w - 0.2) / 8 - 0.04, 2.42, -hd - 0.1, -hw + 0.1 + i * (w - 0.2) / 8 + 0.04, 2.5, hd + 0.1);
        for (let i = 0; i < 12; i++) { B(g, sl, -hw + 0.08, 0.2 + i * 0.17, -hd + 0.02, -hw + 0.12, 0.3 + i * 0.17, hd - 0.02); } // šoninis ekranas (lentos)
        for (let i = 0; i < 12; i++) B(g, sl, -hw + 0.02, 0.2 + i * 0.17, -hd + 0.07, hw - 0.02, 0.3 + i * 0.17, -hd + 0.11);
        Y.garland && Y.garland(g, [-hw + 0.1, 2.25, hd - 0.1], [hw - 0.1, 2.25, hd - 0.1], 0.18, 9, '#ffd9a0');
      }
    },
  });

  /* ================= 2) Šalto vandens kubilas ================= */
  function plungeRound(g, w, d, c, c2, H) {
    const r = Math.min(w, d) / 2 * 0.78, wd = wood(c, 'cp'), inn = wood(lighten(c, 0.2), 'cpi');
    lathe(g, wd, [[r, 0], [r, H]], 36); lathe(g, inn, [[r - 0.06, H], [r - 0.06, 0.08]], 36); disc(g, inn, r - 0.06, 0.08, 36); lathe(g, wood(lighten(c, 0.08), 'cp'), [[r + 0.02, H], [r + 0.02, H + 0.04], [r - 0.07, H + 0.04]], 36);
    for (let i = 0; i < 3; i++) lathe(g, steel(c2, 0.4), [[r + 0.012, 0.12 + i * H / 3.2], [r + 0.012, 0.15 + i * H / 3.2]], 36);
    const ws = add(g, new T.CircleGeometry(r - 0.07, 36), mat('#7fd6e6', { roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.8 }), false); ws.rotation.x = -Math.PI / 2; ws.position.y = H - 0.08;
    for (const [x, y, z, s] of [[0.1, 0.0, 0.05, 0.1], [-0.15, 0.0, -0.1, 0.09], [0.2, 0.0, -0.18, 0.08]]) { const ic = B(g, mat('#e6f6fb', { roughness: 0.1, transparent: true, opacity: 0.62 }), -s, 0, -s, s, s * 1.3, s); ic.position.set(x, H - 0.1 + s * 0.2, z); ic.rotation.y = x * 4; }
    step(g, wd, 0, r + 0.22, 0.6, 0.4, 0.45); step(g, wd, 0, r + 0.5, 0.6, 0.2, 0.22);
    const th = CY(g, steel('#c0c4c8', 0.3), r - 0.12, H + 0.04, 0.0, 0.012, 0.14, 8); void th;
  }
  SK.defineNew({
    cat: 'sk-saltas-kubilas', id: 'aplinka-saltas-kubilas', name: 'Šalto vandens kubilas', w: 130, d: 130, h: 85, base: 'APL-46', eur: [600, 1900, 6200], prefer: 'house', kw: 'saltas kubilas cold plunge ledo vonia grūdinimasis pirtis', box: true,
    forms: ['Apvalus medinis', 'Kompozitinė vonia su šaldikliu', 'Ledo vonia (pailga)', 'Įleistas į terasą'], pal: [['natūralus', '#b98a5a', '#2b2b2b'], ['juodas', '#26272a', '#b9bdc2'], ['termo mediena', '#6e4526', '#2b2b2b']],
    model(g, w, d, h, c, c2, form) {
      c2 = c2 || '#2b2b2b';
      if (form === 0) plungeRound(g, w, d, c, c2, 0.85);
      else if (form === 1) { // stačiakampė kompozitinė su šaldikliu
        const hw = Math.min(w / 2, 0.9) - 0.2, hd = Math.min(d / 2, 0.65) - 0.1, H = 0.78, body = mat(c, { roughness: 0.5 });
        rb(g, body, hw * 2 + 0.2, H, hd * 2 + 0.2, 0, 0, 0, 0, 0, 0.14); rb(g, mat(lighten(c, 0.12), { roughness: 0.5 }), hw * 2 + 0.24, 0.05, hd * 2 + 0.24, 0, H, 0, 0, 0, 0.14);
        const ws = add(g, new T.PlaneGeometry(hw * 2 - 0.2, hd * 2 - 0.2), mat('#7fd6e6', { roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.82 }), false); ws.rotation.x = -Math.PI / 2; ws.position.y = H - 0.07;
        const lid = rb(g, mat('#d8d9d6', { roughness: 0.55 }), hw * 2 + 0.2, 0.06, hd + 0.05, 0, H + 0.05, -hd * 0.5, 0, 0, 0.04); lid.position.y = H + 0.05;
        B(g, mat('#2a2c2e', { roughness: 0.6 }), hw + 0.25, 0, -0.15, hw + 0.55, 0.32, 0.15); B(g, mat('#6ad0e8', { glow: '#6ad0e8' }, 'high'), hw + 0.3, 0.2, 0.15, hw + 0.5, 0.23, 0.153); // šaldiklis
        for (let i = 1; i < 4; i++) B(g, mat(lighten(c, -0.35), { roughness: 0.7 }), -hw - 0.1 - 0.004, i * H / 4 - 0.008, -hd - 0.1 - 0.004, hw + 0.1 + 0.004, i * H / 4 + 0.008, hd + 0.1 + 0.004);
        for (const sx of [-1, 1]) B(g, mat('#2a2c2e', { roughness: 0.5 }), sx * 0.22 - 0.12, H - 0.16, hd + 0.1, sx * 0.22 + 0.12, H - 0.12, hd + 0.13); // rankenos
        const pp = new T.Mesh(new T.TorusGeometry(0.14, 0.014, 6, 16, Math.PI), steel('#2a2c2e', 0.6)); pp.position.set(hw + 0.1, 0.32, 0.0); pp.rotation.y = Math.PI / 2; g.add(pp);
        step(g, mat(c, { roughness: 0.5 }), 0, hd + 0.4, 0.8, 0.4, 0.3);
      } else if (form === 2) { // ledo vonia
        const L = Math.min(w, 1.7) / 2, W2 = Math.min(d, 0.85) / 2 + 0.05, H = 0.62, shell = mat('#d7dade', { roughness: 0.35 });
        hollow(g, mat(c, { roughness: 0.5 }), -L, 0, -W2, L, H, W2, 0.09); B(g, mat(c, { roughness: 0.5 }), -L, 0, -W2, L, 0.1, W2); rb(g, shell, L * 2 + 0.04, 0.05, W2 * 2 + 0.04, 0, H, 0, 0, 0, 0.1);
        const ws = add(g, new T.PlaneGeometry(L * 2 - 0.2, W2 * 2 - 0.2), mat('#a8e4ef', { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.8 }), false); ws.rotation.x = -Math.PI / 2; ws.position.y = H - 0.1;
        for (let i = 0; i < 9; i++) { const R = rng(i + 3), s = 0.07 + R() * 0.05, ic = B(g, mat('#eaf8fc', { roughness: 0.08, transparent: true, opacity: 0.7 }), -s, 0, -s, s, s * 1.4, s); ic.position.set((R() - 0.5) * (L * 1.6), H - 0.1 + s * 0.3, (R() - 0.5) * (W2 * 1.3)); ic.rotation.y = R() * 3; }
        for (const sx of [-1, 1]) step(g, wood('#8a6a46', 'cps'), sx * (L + 0.25), 0, 0.5, 0.6, 0.3);
      } else { // įleistas į terasą
        const r = Math.min(w, d) / 2 * 0.72, deck = wood(c, 'cpd'), ws = add(g, new T.CircleGeometry(r - 0.06, 36), mat('#7fd6e6', { roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.86 }), false);
        const rim = add(g, new T.RingGeometry(r - 0.06, r + 0.45, 36), deck, false); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.02;
        lathe(g, steel(c2, 0.4), [[r + 0.0, 0.025], [r + 0.0, 0.075]], 36); ws.rotation.x = -Math.PI / 2; ws.position.y = 0.0; ws.visible = true; ws.position.y = -0.0;
        CY(g, mat('#2a2c2e', { roughness: 0.6 }), r * 0.55, 0.0, -r * 0.8, 0.14, 0.5, 12); step(g, deck, 0, r + 0.1, 0.8, 0.5, 0.06);
        CY(g, steel('#c0c4c8', 0.3), -r - 0.2, 0, 0, 0.012, 0.8, 8);
      }
    },
  });

  /* ================= 3) Pirtis-statinė / kubas ================= */
  function barrel(g, L, r, c, c2) {
    const wd = wood(c, 'bsn'), seg = 28, ym = r + 0.28;
    for (const z of [-L * 0.28, L * 0.28]) { rb(g, wood(lighten(c, -0.2), 'bsc'), r * 1.5, 0.28, 0.16, 0, 0, z, 0, 0, 0.03); }
    const cyl = add(g, new T.CylinderGeometry(r, r, L, seg), wd, true); cyl.rotation.x = Math.PI / 2; cyl.position.y = ym;
    const hoop = steel('#2a2c2e', 0.5);
    for (let i = 0; i < 5; i++) { const z = -L / 2 + 0.3 + i * (L - 0.6) / 4, tr = new T.Mesh(new T.TorusGeometry(r + 0.008, 0.018, 6, 36), hoop); tr.position.set(0, ym, z); g.add(tr); }
    for (const s of [-1, 1]) { const cap = add(g, new T.CircleGeometry(r, seg), wood(lighten(c, -0.08), 'bsn'), false); cap.position.set(0, ym, s * L / 2 + (s > 0 ? 0.001 : -0.001)); cap.rotation.y = s > 0 ? 0 : Math.PI; }
    // priekis (z+): durys ir langas
    const fz = L / 2 + 0.01;
    B(g, mat('#2a2c2e', { roughness: 0.5 }), -0.37, ym - r * 0.72, fz, 0.37, ym + r * 0.55, fz + 0.04); B(g, glassM(), -0.33, ym - r * 0.68, fz + 0.04, 0.33, ym + r * 0.5, fz + 0.05); B(g, steel('#c0c4c8', 0.3), 0.26, ym - 0.05, fz + 0.05, 0.29, ym + 0.35, fz + 0.09);
    B(g, mat('#f6f0de', { glow: '#ffbf80' }, 'high'), -0.3, ym - r * 0.64, fz + 0.045, 0.3, ym - r * 0.64 + 0.03, fz + 0.055);
    // kaminas
    CY(g, hoop, 0, ym + r - 0.05, -L * 0.3, 0.07, 0.75, 14); CY(g, hoop, 0, ym + r + 0.7, -L * 0.3, 0.09, 0.05, 14);
    return { ym, fz };
  }
  SK.defineNew({
    cat: 'sk-pirtis-statine', id: 'aplinka-pirtis-statine', name: 'Pirtis-statinė', w: 230, d: 420, h: 250, base: 'APL-47', eur: [3800, 9200, 21000], prefer: 'rear', kw: 'pirtis statine barrel sauna sauna kubas garas medine', box: true,
    forms: ['Statinė su prieangiu', 'Mini statinė su laipteliais', 'Statinė su panoraminiu langu', 'Kubo formos pirtis'], pal: [['maumedis', '#b98452', '#2a2c2e'], ['termo mediena', '#6e4526', '#2a2c2e'], ['juodai deginta', '#2a2522', '#b98452']],
    model(g, w, d, h, c, c2, form) {
      const r = Math.min(w, 2.4) / 2, hw = w / 2, hd = d / 2;
      if (form === 3) { // kubas
        const bw = hw - 0.1, bd = Math.min(hd, 1.7), cl = wood(c, 'bsk'), dk = mat(c2 || '#2a2c2e', { roughness: 0.55 });
        B(g, mat('#555a5e', { roughness: 0.9 }), -hw, 0, -bd - 0.1, hw, 0.12, hd); // pamatas
        B(g, cl, -bw, 0.12, -bd, bw, 2.5, bd);
        for (let i = 0; i < 20; i++) B(g, mat(lighten(c, -0.25), { roughness: 0.8 }), -bw - 0.004, 0.2 + i * 0.115, -bd - 0.004, bw + 0.004, 0.213 + i * 0.115, bd + 0.004);
        B(g, dk, -bw - 0.08, 2.5, -bd - 0.08, bw + 0.08, 2.58, bd + 0.08); // stogas
        B(g, glassM(), -bw + 0.3, 0.3, bd + 0.01, bw - 0.9, 2.3, bd + 0.03); B(g, dk, -bw + 0.26, 0.26, bd + 0.01, -bw + 0.3, 2.34, bd + 0.05); B(g, dk, bw - 0.94, 0.26, bd + 0.01, bw - 0.9, 2.34, bd + 0.05);
        B(g, dk, bw - 0.8, 0.2, bd + 0.01, bw - 0.2, 2.2, bd + 0.05); B(g, steel('#c0c4c8', 0.3), bw - 0.72, 1.0, bd + 0.05, bw - 0.69, 1.35, bd + 0.09);
        B(g, mat('#f6f0de', { glow: '#ffbf80' }, 'high'), -bw + 0.3, 2.4, bd + 0.03, bw - 0.9, 2.43, bd + 0.06);
        CY(g, steel('#2a2c2e', 0.5), -bw + 0.4, 2.58, -bd + 0.4, 0.07, 0.8, 14);
        B(g, wood('#8a6a46', 'bsd'), -hw, 0.12, bd + 0.02, hw, 0.18, hd); step(g, wood('#8a6a46', 'bsd'), 0, hd + 0.1, w * 0.7, 0.25, 0.1);
        return;
      }
      const L = form === 1 ? Math.min(d - 0.6, 2.6) : form === 0 ? d - 1.0 : d - 0.7, zc = form === 0 ? -0.35 : form === 1 ? 0.15 : 0, ng = new T.Group(); ng.position.z = zc; g.add(ng);
      const b = barrel(ng, L, r, c, c2);
      if (form === 2) { // panoraminis langas gale (stiklas vietoje durų viršaus)
        B(ng, glassM(), -r * 0.6, b.ym - r * 0.2, -L / 2 - 0.03, r * 0.6, b.ym + r * 0.55, -L / 2 - 0.01); B(ng, mat('#2a2c2e', { roughness: 0.5 }), -r * 0.62, b.ym - r * 0.22, -L / 2 - 0.02, -r * 0.58, b.ym + r * 0.57, -L / 2 - 0.0);
      }
      if (form === 0) { // prieangis (stogelis ant stulpų + denginys)
        const pz = L / 2 + zc + 0.05, pm = wood(lighten(c, -0.1), 'bsp');
        B(g, wood('#8a6a46', 'bsd'), -r, 0.0, pz - 0.05, r, 0.12, pz + 1.0); for (const s of [-1, 1]) B(g, pm, s * (r - 0.08) - 0.05, 0.12, pz + 0.85, s * (r - 0.08) + 0.05, 2.1, pz + 0.95);
        const ro = B(g, mat('#2a2c2e', { roughness: 0.6 }), -r - 0.1, 2.1, pz - 0.2, r + 0.1, 2.18, pz + 1.08); ro.rotation.x = 0.05;
        B(g, mat('#f6f0de', { glow: '#ffbf80' }, 'high'), -0.15, 2.07, pz + 0.7, 0.15, 2.1, pz + 0.74);
        step(g, wood('#8a6a46', 'bsd'), 0, pz + 1.2, r * 1.2, 0.3, 0.07);
      } else if (form === 1) step(g, wood('#8a6a46', 'bsd'), 0, L / 2 + zc + 0.3, 0.9, 0.4, 0.2);
      else step(g, wood('#8a6a46', 'bsd'), 0, L / 2 + zc + 0.3, 0.9, 0.4, 0.18);
    },
  });

  /* ================= 4) Lauko dušas ================= */
  function showerColumn(g, x, z, c, h, big) {
    const m = steel(c, 0.28), pipeR = 0.017;
    CY(g, m, x, 0, z, 0.05, 0.03, 16); CY(g, m, x, 0.03, z, pipeR, h - 0.35, 12);
    const arm = CY(g, m, 0, 0, 0, pipeR * 0.8, 0.4, 10); arm.rotation.z = Math.PI / 2; arm.position.set(x + 0.2, h - 0.12, z);
    const hd = add(g, new T.CylinderGeometry(big ? 0.17 : 0.1, big ? 0.17 : 0.1, 0.015, 28), m, true); hd.position.set(x + 0.4, h - 0.13, z);
    CY(g, mat('#bfd8e0', { roughness: 0.2, transparent: true, opacity: 0.55 }), x + 0.4, h - 0.145, z, big ? 0.15 : 0.085, 0.002, 28);
    const bx = B(g, m, x - 0.045, 1.0, z - 0.045, x + 0.045, 1.12, z + 0.045), hh = CY(g, m, 0, 0, 0, 0.012, 0.16, 8); hh.rotation.z = Math.PI / 2; hh.position.set(x + 0.1, 1.07, z); void bx;
    const ft = CY(g, m, x, 0.12, z + 0.04, 0.012, 0.16, 8); ft.rotation.x = Math.PI / 2; ft.position.set(x, 0.18, z + 0.1); // kojų čiaupas
  }
  SK.defineNew({
    cat: 'sk-dusas', id: 'aplinka-lauko-dusas', name: 'Lauko dušas', w: 100, d: 100, h: 230, base: 'APL-48', eur: [180, 680, 2600], prefer: 'house', kw: 'dusas lauko dusas lietaus dusas baseinas kojų plovimas saules dusas', box: true,
    forms: ['Laisvai stovintis lietaus dušas', 'Dušas su apsauginiu ekranu', 'Dušo kabina iš lentų'], pal: [['baltas', '#f1f1ee', '#b98452'], ['žalvaris', '#b8903c', '#b98452'], ['antracitas', '#3a3d40', '#b98452'], ['nerūdijantis plienas', '#b9bdc2', '#b98452'], ['juodas', '#1e1f21', '#8a6a46'], ['varis', '#b2673c', '#b98452']],
    model(g, w, d, h, c, c2, form) {
      const hw = Math.min(w, 1.2) / 2, hd = Math.min(d, 1.2) / 2, dk = wood(c2 || '#b98452', 'dd'), drain = mat('#2a2c2e', { roughness: 0.4, metalness: 0.7 });
      // platforma: lentų grindys su nuotekų groteliu
      const nb = 7; for (let i = 0; i < nb; i++) B(g, dk, -hw + i * (2 * hw) / nb + 0.006, 0, -hd, -hw + (i + 1) * (2 * hw) / nb - 0.006, 0.07, hd);
      B(g, drain, -0.1, 0.07, -0.1 + 0.0, 0.1, 0.078, 0.1);
      if (form === 0) { showerColumn(g, -hw + 0.18, -hd + 0.18, c, h, true); const b = new T.Mesh(new T.CylinderGeometry(0.17, 0.17, 0.01, 20), steel(c, 0.28)); b.visible = false; }
      else if (form === 1) { // ekranas (lentų/stiklo)
        const sl = wood('#6e4526', 'dsl'), fr = steel(c, 0.4);
        B(g, glassM(), -hw, 0.1, -hd - 0.02, hw, 2.05, -hd + 0.0); for (let i = 0; i < 9; i++) B(g, sl, -hw + i * (2 * hw) / 9 + 0.02, 0.1, -hd - 0.06, -hw + (i + 1) * (2 * hw) / 9 - 0.02, 2.1, -hd - 0.02);
        B(g, fr, -hw - 0.03, 0.07, -hd - 0.07, -hw, 2.15, -hd + 0.02); B(g, fr, hw, 0.07, -hd - 0.07, hw + 0.03, 2.15, -hd + 0.02);
        showerColumn(g, -hw * 0.3, -hd + 0.1, c, h * 0.96, true);
        const hs = CY(g, steel(c, 0.28), hw * 0.6, 1.0, -hd + 0.12, 0.012, 0.2, 8); hs.rotation.z = 0.1;
      } else { // aptvaras
        const sl = wood(c2 || '#b98452', 'dsl'); const n = 12;
        for (let i = 0; i < n; i++) { const y0 = 0.1 + i * 0.185; B(g, sl, -hw, y0, -hd, hw, y0 + 0.16, -hd + 0.04); B(g, sl, -hw, y0, -hd, -hw + 0.04, y0 + 0.16, hd * 0.55); if (i % 2) B(g, sl, hw - 0.04, y0, -hd, hw, y0 + 0.16, hd * 0.3); }
        for (const x of [-hw, hw - 0.06]) B(g, wood('#4e3d2e', 'dsp'), x, 0.07, -hd - 0.02, x + 0.06, 2.3, -hd + 0.04);
        showerColumn(g, 0.1, -hd + 0.2, c, h * 0.95, false);
        B(g, wood('#4e3d2e', 'dsp'), -hw - 0.04, 2.2, -hd - 0.03, hw + 0.04, 2.3, -hd + 0.05);
        const hk = [[-hw + 0.1, 1.5], [-hw + 0.1, 1.7]]; hk.forEach(([x, y]) => CY(g, steel(c, 0.4), x + 0.06, y, -hd + 0.08, 0.012, 0.06, 6));
        B(g, mat('#e8e4d8', { roughness: 0.95 }), -hw + 0.04, 1.2, hd * 0.52 - 0.02, -hw + 0.09, 1.95, hd * 0.52 + 0.1); // rankšluostis
      }
      if (form !== 2) P.lantern && P.lantern(g, hw + 0.0, 0.0, hd * 0.8, 0.9, '#3a3d40', '#ffc878');
    },
  });

  /* ================= 5) Sodo namelis ================= */
  function door(g, x, y0, z, w, h, m, frame, sx) {
    B(g, frame, x - w / 2 - 0.04, y0, z, x + w / 2 + 0.04, y0 + h + 0.04, z + 0.05); B(g, m, x - w / 2, y0, z + 0.03, x + w / 2, y0 + h, z + 0.06);
    B(g, steel('#c0c4c8', 0.3), x + (sx || 1) * (w / 2 - 0.1), y0 + h * 0.45, z + 0.06, x + (sx || 1) * (w / 2 - 0.08), y0 + h * 0.45 + 0.28, z + 0.1);
  }
  function win(g, x, y0, z, w, h, frame) {
    B(g, frame, x - w / 2 - 0.05, y0 - 0.05, z, x + w / 2 + 0.05, y0 + h + 0.05, z + 0.05); B(g, glassM(), x - w / 2, y0, z + 0.02, x + w / 2, y0 + h, z + 0.04);
    B(g, frame, x - 0.015, y0, z + 0.03, x + 0.015, y0 + h, z + 0.06); B(g, frame, x - w / 2, y0 + h * 0.5 - 0.015, z + 0.03, x + w / 2, y0 + h * 0.5 + 0.015, z + 0.06);
    B(g, mat('#e7e1d2', { roughness: 0.9 }, 'med'), x - w / 2 + 0.05, y0 + 0.1, z - 0.2, x + w / 2 - 0.05, y0 + h - 0.05, z - 0.19); // užuolaida/interjeras
  }
  SK.defineNew({
    cat: 'sk-sodo-namelis', id: 'aplinka-sodo-namelis', name: 'Sodo namelis', w: 380, d: 300, h: 290, base: 'APL-49', eur: [5200, 13500, 31000], prefer: 'rear', kw: 'sodo namelis namelis biuras svečių namelis tiny house a formos veranda pamoka darbo kabinetas', box: true,
    forms: ['Modernus namelis (plokščias stogas)', 'Kaimiškas namelis su veranda', 'A formos namelis', 'Mažas namas (vienšlaitis)'], pal: [['pilkas', '#7d7f82', '#2b2d30'], ['baltas su mediena', '#ebe8e0', '#b98452'], ['juodas su maumedžiu', '#26272a', '#b98452'], ['žalias', '#5b7a5a', '#ebe8e0']],
    model(g, w, d, h, c, c2, form) {
      const hw = w / 2, hd = d / 2, acc = c2 || '#2b2d30', dkM = mat('#2b2d30', { roughness: 0.55 }), wallM = plast(c), accM = wood(acc, 'snd'), found = mat('#6a6d70', { roughness: 0.95 });
      B(g, found, -hw, 0, -hd, hw, 0.22, hd);
      const cladd = (x0, x1, z0, z1, y0, y1, col, n) => { const m = wood(col, 'snc'); for (let i = 0; i < n; i++) { const y = y0 + i * (y1 - y0) / n; B(g, i % 2 ? m : wood(lighten(col, -0.08), 'snc2'), x0, y, z0, x1, y + (y1 - y0) / n - 0.01, z1); } };
      if (form === 0) { // modernus: dėžė su stiklo siena + terasa + plokščias stogas su iškyša
        const bw = hw - 0.1, bh = 2.65;
        B(g, wallM, -bw, 0.22, -hd, bw, 0.22 + bh, hd - 0.9); cladd(-bw * 0.2, bw, hd - 0.9, hd - 0.9 + 0.01, 0.22, 0.22 + bh, acc, 12);
        B(g, glassM(), -bw, 0.3, hd - 0.9, -bw * 0.2, 0.22 + bh - 0.1, hd - 0.88); for (let i = 0; i <= 3; i++) B(g, dkM, -bw + i * (bw * 0.8) / 3 - 0.02, 0.22, hd - 0.9, -bw + i * (bw * 0.8) / 3 + 0.02, 0.22 + bh, hd - 0.86);
        B(g, wallM, -bw, 0.22, hd - 0.9, -bw * 0.2, 0.9, hd - 0.88);
        B(g, wallM, bw - 0.0, 0.22, hd - 0.9, bw, 0.22 + bh, hd); B(g, dkM, -bw - 0.3, 0.22 + bh, -hd - 0.3, bw + 0.3, 0.22 + bh + 0.14, hd + 0.5);
        for (const s of [-1, 1]) B(g, dkM, s * (bw + 0.25) - 0.04, 0.22, hd + 0.4, s * (bw + 0.25) + 0.04, 0.22 + bh, hd + 0.44);
        B(g, wood('#8a6a46', 'snd'), -bw - 0.2, 0.22, hd - 0.9, bw + 0.2, 0.3, hd + 0.5); // terasa
        door(g, bw - 0.6, 0.3, hd - 0.9 + 0.0, 0.9, 2.1, dkM, dkM, -1);
        win(g, -bw * 0.2 - 0.1, 1.0, -hd, 0.0, 0.0, dkM); B(g, mat('#f6f0de', { glow: '#ffd090' }, 'high'), -bw * 0.6, 0.22 + bh - 0.08, hd - 0.7, bw * 0.4, 0.22 + bh - 0.05, hd - 0.66);
      } else if (form === 1) { // kaimiškas
        const bw = hw - 0.5, bd = hd - 0.1, wallH = 2.3, rise = 1.2;
        B(g, wallM, -bw, 0.22, -bd, bw, 0.22 + wallH, bd); cladd(-bw - 0.01, bw + 0.01, bd - 0.0, bd + 0.01, 0.22, 0.22 + wallH, acc, 0);
        gableRoof(g, tile('#6b4a3a'), wallM, 2 * bw + 0.0, 2 * bd, 0.22 + wallH, rise, 0.35, wood('#4e3d2e', 'snr'));
        const fr = wood('#f0ece2', 'snf'); door(g, -0.4, 0.22, bd, 0.95, 2.05, wood(acc, 'snd2'), fr, 1); win(g, 0.9, 1.0, bd, 0.8, 0.9, fr); win(g, -bw + 0.6, 1.0, bd, 0.8, 0.9, fr);
        for (const sx of [-1, 1]) B(g, wood(acc, 'snsh'), sx * (bw - 0.3) + (sx > 0 ? -0.0 : 0), 1.0, bd + 0.04, sx * (bw - 0.3) + sx * 0.0 + (sx > 0 ? -0.32 : 0.32), 1.9, bd + 0.07);
        win(g, bw + 0.0, 1.0, 0, 0, 0, fr); // (užpildas)
        // veranda
        const vz = bd + 0.01; B(g, wood('#8a6a46', 'snd'), -bw - 0.2, 0.0, vz, bw + 0.2, 0.22, vz + 1.1); for (const s of [-1, 1]) B(g, fr, s * (bw + 0.1) - 0.05, 0.22, vz + 1.0, s * (bw + 0.1) + 0.05, 2.4, vz + 1.1);
        B(g, fr, -bw - 0.2, 2.4, vz + 0.95, bw + 0.2, 2.5, vz + 1.15); for (let i = 0; i < 11; i++) B(g, fr, -bw - 0.1 + i * (2 * bw + 0.2) / 10 - 0.015, 0.22, vz + 1.05, -bw - 0.1 + i * (2 * bw + 0.2) / 10 + 0.015, 0.8, vz + 1.09);
        step(g, wood('#8a6a46', 'snd'), -0.4, vz + 1.35, 1.0, 0.3, 0.1);
        CY(g, mat('#6a6560', { roughness: 0.9 }), bw - 0.5, 0.22 + wallH + 0.7, -bd + 0.6, 0.14, 0.9, 12); B(g, mat('#6a6560', { roughness: 0.9 }), bw - 0.66, 0.22 + wallH + 1.6, -bd + 0.44, bw - 0.34, 0.22 + wallH + 1.66, -bd + 0.76);
        P.pot && P.pot(g, -bw + 0.2, 0.22, vz + 0.7, 0.14, 0.26, '#a85c37', 'snp');
      } else if (form === 2) { // A formos
        const aw = hw - 0.2, ah = 3.3, ad = hd - 0.1;
        for (const s of [-1, 1]) { const L = Math.hypot(aw, ah), an = Math.atan2(ah, aw), sl = B(g, mat(c, { roughness: 0.7 }), -L / 2, 0, -ad, L / 2, 0.14, ad); sl.position.set(s * aw / 2, ah / 2 + 0.22, 0); sl.rotation.z = -s * an + (s > 0 ? 0 : 0); }
        for (const s of [-1, 1]) { const tri = new T.Shape(); tri.moveTo(-aw, 0); tri.lineTo(aw, 0); tri.lineTo(0, ah); const gl = add(g, new T.ExtrudeGeometry(tri, { depth: 0.04, bevelEnabled: false }), s > 0 ? glassM() : wood(acc, 'sna'), false); gl.position.set(0, 0.22, s * ad); }
        for (let i = -3; i <= 3; i++) B(g, dkM, i * aw / 3.2 - 0.02, 0.22, ad - 0.02, i * aw / 3.2 + 0.02, 0.22 + ah * (1 - Math.abs(i) / 3.4), ad + 0.07);
        door(g, 0, 0.22, ad + 0.01, 0.9, 2.05, glassM(), dkM, 1);
        B(g, wood('#8a6a46', 'snd'), -aw - 0.2, 0.0, ad + 0.0, aw + 0.2, 0.22, ad + 1.0); step(g, wood('#8a6a46', 'snd'), 0, ad + 1.25, 1.0, 0.3, 0.1);
        B(g, mat('#f6f0de', { glow: '#ffd090' }, 'high'), -0.4, 2.6, ad + 0.05, 0.4, 2.63, ad + 0.08);
      } else { // vienšlaitis tiny house
        const bw = hw - 0.1, bd = hd - 0.1, hLow = 2.5, hHi = 3.1;
        B(g, wallM, -bw, 0.22, -bd, bw, 0.22 + hHi, -bd + 0.1); B(g, wallM, -bw, 0.22, bd - 0.1, bw, 0.22 + hLow, bd); B(g, wallM, -bw, 0.22, -bd, -bw + 0.1, 0.22 + hHi, bd);
        const sh = new T.Shape(); sh.moveTo(-bd, 0); sh.lineTo(bd, 0); sh.lineTo(bd, hLow); sh.lineTo(-bd, hHi); for (const s of [-1, 1]) { const gm = add(g, new T.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: false }), s > 0 ? wallM : wood(acc, 'snt'), true); gm.rotation.y = Math.PI / 2; gm.position.set(s * bw - (s > 0 ? 0.1 : 0), 0.22, 0); }
        B(g, wood(acc, 'snt'), -bw, 0.22, bd - 0.1, bw, 0.22 + hLow, bd - 0.05); cladd(-bw, bw, bd - 0.05, bd - 0.04, 0.22, 0.22 + hLow, acc, 10);
        const rf = B(g, dkM, -bw - 0.3, -0.04, -bd - 0.3, bw + 0.3, 0.1, bd + 0.35); rf.position.set(0, 0.22 + (hLow + hHi) / 2 + 0.05, 0); rf.rotation.x = Math.atan2(hHi - hLow, 2 * bd) * 1.0; rf.rotation.x = -rf.rotation.x; rf.rotation.x = Math.atan2(hLow - hHi, 2 * bd) * -1;
        win(g, -bw * 0.45, 1.0, bd - 0.05, 1.5, 1.3, dkM); door(g, bw * 0.55, 0.22, bd - 0.05, 0.9, 2.05, wood(acc, 'snd2'), dkM, -1);
        B(g, wood('#8a6a46', 'snd'), -bw, 0, bd + 0.0, bw, 0.22, bd + 1.0); step(g, wood('#8a6a46', 'snd'), bw * 0.55, bd + 1.25, 1.1, 0.3, 0.1);
        B(g, mat('#f6f0de', { glow: '#ffd090' }, 'high'), -bw * 0.5, 0.22 + hLow - 0.06, bd + 0.2, bw * 0.5, 0.22 + hLow - 0.03, bd + 0.24);
        const pm = P.pot; pm && pm(g, -bw + 0.2, 0.22, bd + 0.6, 0.15, 0.3, '#3a3d40', 'snp2');
      }
    },
  });

  /* ---- plano simboliai, HERO (be tolimo LOD), grupė ---- */
  const SYMS = { 'sk-spa': 'hottub', 'sk-saltas-kubilas': 'hottub', 'sk-pirtis-statine': 'rect', 'sk-dusas': 'rect', 'sk-sodo-namelis': 'rect' };
  const fix = () => { Object.keys(SYMS).forEach((cat) => ['', '-e', '-p'].forEach((s) => { const it = N.ITEMS[cat + s]; if (it) { it.sym = SYMS[cat]; if (cat !== 'sk-dusas') it.noFarMerge = true; } })); };
  fix(); window.addEventListener && window.addEventListener('DOMContentLoaded', fix);
  SK.HERO = SK.HERO || {}; ['sk-spa', 'sk-saltas-kubilas', 'sk-pirtis-statine', 'sk-sodo-namelis'].forEach((c) => { SK.HERO[c] = 1; });
})();
