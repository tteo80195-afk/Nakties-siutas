/* ================= VISKAS NAMUOSE – SKLYPAS (agentas L): lauko daiktų 3D, variantai, kolizija =================
 * Naujos katalogo (N.ITEMS, grupė „Aplinka“) pozicijos pagal FABLE sąrašą (docs/VISKAS-NAMUOSE.md, šaka darbas/fable, katalogo ids kaip `fable` lauke):
 * baseinas, kubilas, lauko virtuvė su kepsnine, pergola, laužavietė, šiltnamis, vaikų aikštelė, EV stotelė, robotas vejapjovė + terasinės lentos (N.MAT out-deck-*).
 * 3D – procedūrinis, per N.FURN_EXT; trys detalumo lygiai: bazė (visada) + „med“ + „high“ dalys žymimos medžiagos userData.glTier (taiko applyTier – kameros sluoksnis).
 * Variantų spalvos – iš FABLE šaltinio (FABLE.*.v: [pavadinimas, spalva, antra spalva]); kainas daro KAINOS (price – artimiausias esamas kodas, kol K susies FABLE kodus).
 * Kolizija: N.SkDaiktai.colliders(view) → view.wd.get(0).boxes (kaip baldai). Išdėstymas laisvoje vietoje: N.SkDaiktai.add(app, tipas, variantas). */
(function () {
  const N = window.N = window.N || {}, T = window.THREE;
  if (!T) return;
  const G = N.G, SK_ = {};
  // FABLE šaltinis (4838f1b): k – kainos (ekon./vid./prem. €), v – variantai [pavadinimas, spalva, spalva2], m – matmenys m
  const FABLE = {"grindys-terasine-lenta":{"n":"Terasinės lentos (WPC ar mediena)","k":[45,80,140],"v":[["Maumedis","#B98452",null],["Termo uosis","#6E4526",null],["WPC pilka","#7B7D80",null],["WPC ruda","#6B4A34",null],["WPC antracitas","#3A3C3F",null],["Tikmedis","#A8733F",null]],"m":null,"u":"m2"},"kubilas-lauko":{"n":"Lauko kubilas","k":[1500,3000,5500],"v":[["Eglė","#D9B98A","#2B2B2B"],["Termo mediena","#7A4E2E","#2B2B2B"],["Maumedis","#B98452","#2B2B2B"],["Juoda WPC","#232426","#B9BDC2"],["Pilka WPC","#77797C","#F1F1EE"],["Raudonasis kedras","#A65A36","#2B2B2B"]],"m":[2,2,1.1],"u":"vnt"},"baseinas-lauko":{"n":"Lauko baseinas","k":[15000,30000,60000],"v":[["Žydra danga","#4FB3D9",null],["Balta danga","#DDF1F5",null],["Smėlio danga","#9FD3C7",null],["Pilka danga","#6F9FAE",null],["Tamsiai mėlyna mozaika","#1F5F99",null],["Juoda (veidrodinis)","#1D3B45",null]],"m":[8,4,1.5],"u":"vnt"},"lauko-virtuve":{"n":"Lauko virtuvė su kepsnine","k":[1500,4500,12000],"v":[["Betonas ir nerūdijantis plienas","#A3A39F","#B9BDC2"],["Juodas plienas ir medis","#1F2022","#A8733F"],["Baltas tinkas ir akmuo","#EFEDE8","#8C8579"],["Klinkerio plytos","#9C4A35","#3A3D41"],["Antracitas ir granitas","#3A3D41","#55585C"],["Smėlio akmuo","#C7A77D","#6B4A34"]],"m":[3,0.75,0.95],"u":"vnt"},"pergola":{"n":"Pergola / pavėsinė","k":[1500,4000,10000],"v":[["Antracito aliuminis","#3A3D41",null],["Baltas aliuminis","#F2F2EF",null],["Maumedis","#B98452",null],["Termo mediena","#6E4526",null],["Juoda","#1C1D1F",null],["Pilka","#8B8E92",null]],"m":[4,3,2.6],"u":"vnt"},"lauzaviete":{"n":"Laužavietė","k":[150,600,2000],"v":[["Corten plienas","#8A4B2A",null],["Juodas plienas","#1F2022",null],["Betonas","#A3A39F",null],["Lauko akmuo","#8C8579",null],["Klinkeris","#9C4A35",null],["Nerūdijantis plienas","#B9BDC2",null]],"m":[1.2,1.2,0.45],"u":"vnt"},"siltnamis":{"n":"Šiltnamis / oranžerija","k":[500,2000,6000],"v":[["Sidabro aliuminis","#B9BDC2",null],["Antracitas","#3A3D41",null],["Juodas","#1C1D1F",null],["Baltas","#F2F2EF",null],["Žalias","#2F5B41",null],["Medinis karkasas","#B98452",null]],"m":[3,4,2.4],"u":"vnt"},"zaidimu-aikstele":{"n":"Vaikų žaidimų aikštelė","k":[400,1500,5000],"v":[["Natūralus medis, žalia","#C89F6A","#4E9A55"],["Natūralus medis, mėlyna","#C89F6A","#3B7FC4"],["Natūralus medis, raudona","#C89F6A","#C4443B"],["Natūralus medis, geltona","#C89F6A","#E2B93B"],["Pilkas medis, mėtinė","#8E877C","#8FCFB8"],["Baltas medis, rožinė","#EFEDE8","#E3A3B0"]],"m":[4,3,2.8],"u":"vnt"},"ev-ikrovimo-stotele":{"n":"Elektromobilio įkrovimo stotelė","k":[600,1100,2200],"v":[["Balta","#F2F2EF",null],["Juoda","#1C1D1F",null],["Antracitas","#3A3D41",null],["Sidabrinė","#B9BDC2",null],["Grafitas","#55595E",null],["Smėlio","#CDBFA6",null]],"m":[0.25,0.15,0.4],"u":"vnt"},"robotas-vejapjove":{"n":"Robotas vejapjovė su stotele","k":[600,1200,2500],"v":[["Pilka","#6E7074",null],["Juoda","#1C1D1F",null],["Oranžinė","#E0752B",null],["Žalia","#3E8A4A",null],["Balta","#F2F2EF",null],["Raudona","#B8322C",null]],"m":[0.6,0.45,0.28],"u":"vnt"}};
  const TYPES = [
    { cat: 'sk-baseinas', fable: 'baseinas-lauko', name: 'Lauko baseinas', w: 900, d: 520, h: 45, price: 'APL-11', prefer: 'rear' },
    { cat: 'sk-pergola', fable: 'pergola', name: 'Pergola / pavėsinė', w: 400, d: 300, h: 260, price: 'APL-47', prefer: 'house' },
    { cat: 'sk-virtuve', fable: 'lauko-virtuve', name: 'Lauko virtuvė su kepsnine', w: 300, d: 75, h: 95, price: 'APL-54', prefer: 'house' },
    { cat: 'sk-ev', fable: 'ev-ikrovimo-stotele', name: 'EV įkrovimo stotelė', w: 25, d: 20, h: 135, price: 'ELE-22', prefer: 'gate' },
    { cat: 'sk-kubilas', fable: 'kubilas-lauko', name: 'Lauko kubilas', w: 200, d: 200, h: 90, price: 'APL-41', prefer: 'house' },
    { cat: 'sk-lauzaviete', fable: 'lauzaviete', name: 'Laužavietė', w: 120, d: 120, h: 45, price: 'APL-48', prefer: 'rear' },
    { cat: 'sk-siltnamis', fable: 'siltnamis', name: 'Šiltnamis / oranžerija', w: 300, d: 400, h: 240, price: 'APL-42', perM2: true, prefer: 'rear' },
    { cat: 'sk-aikstele', fable: 'zaidimu-aikstele', name: 'Vaikų žaidimų aikštelė', w: 400, d: 300, h: 280, price: 'APL-43', prefer: 'rear' },
    { cat: 'sk-robotas', fable: 'robotas-vejapjove', name: 'Robotas vejapjovė su stotele', w: 60, d: 45, h: 28, price: null, prefer: 'house' }
  ];
  const up = (s) => String(s || '').toUpperCase();
  const colsOf = (fb) => ((FABLE[fb] || {}).v || []).map((v) => [v[1].toLowerCase(), v[0]]);
  /** Antra spalva pagal pirmą (FABLE variantas). */
  const col2 = (fb, c) => {
    const t = TYPES.find((x) => x.fable === fb), SKD = N.SkDaiktai;
    if (t && SKD && SKD.variantOf) { const v = SKD.variantOf(t.cat, c); if (v && v[2]) return v[2]; }
    const v2 = ((FABLE[fb] || {}).v || []).find((x) => up(x[1]) === up(c)); return (v2 && v2[2]) || null;
  };
  const fableOf = (cat) => (TYPES.find((t) => t.cat === cat) || {}).fable;

  /* ---------- medžiagos (talpykla; glTier – detalumo lygis) ---------- */
  const MC = new Map(), GLOWS = new Set();
  const mat = (c, o, tier) => {
    const k = c + '|' + JSON.stringify(o || {}) + '|' + (tier || '');
    if (!MC.has(k)) {
      const oo = Object.assign({}, o || {}), glow = oo.glow; delete oo.glow;
      const m = new T.MeshStandardMaterial(Object.assign({ color: new T.Color(c), roughness: 0.7, metalness: 0 }, oo));
      if (glow) { m.emissive = new T.Color(glow); m.emissiveIntensity = 0.05; GLOWS.add(m); m.userData.skGlow = true; }
      m.userData.cached = true; if (tier) m.userData.glTier = tier;
      MC.set(k, m);
    }
    return MC.get(k);
  };
  const WATER = (c, tier) => (N.SkDaiktai && N.SkDaiktai.waterMat ? N.SkDaiktai.waterMat(c, tier) : mat(c, { roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.82 }, tier));
  const B = (g, m, x0, y0, z0, x1, y1, z1) => { const me = new T.Mesh(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); me.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); me.castShadow = me.receiveShadow = true; g.add(me); return me; };
  const CY = (g, m, x, y, z, r, h, seg, r2) => { const me = new T.Mesh(new T.CylinderGeometry(r2 == null ? r : r2, r, h, seg || 24), m); me.position.set(x, y + h / 2, z); me.castShadow = me.receiveShadow = true; g.add(me); return me; };
  const SPH = (g, m, x, y, z, r, sx, sy, sz) => { const me = new T.Mesh(new T.SphereGeometry(r, 16, 12), m); me.position.set(x, y, z); me.scale.set(sx || 1, sy || 1, sz || 1); me.castShadow = true; g.add(me); return me; };
  const lighten = (c, k) => { const o = new T.Color(c); o.lerp(new T.Color(k > 0 ? '#ffffff' : '#000000'), Math.abs(k)); return '#' + o.getHexString(); };

  /* ---------- modeliai (w, d, h – metrai; g centras ant žemės, y aukštyn) ---------- */
  const FX = {};
  FX['sk-baseinas'] = (g, w, d, h, c) => {
    const c2 = col2('baseinas-lauko', c) || lighten(c, -0.4), rim = N.SkDaiktai.stoneMat ? N.SkDaiktai.stoneMat('#d8d4cb', 'rim') : mat('#d8d4cb', { roughness: 0.85 }), cl = mat('#a9a69f', { roughness: 0.9 });
    const rw = 0.32, H = Math.max(h, 0.5), hw = w / 2, hd = d / 2, iw = w - 2 * rw, id = d - 2 * rw;
    if (N.SkDaiktai.poolBody) N.SkDaiktai.poolBody(g, w, d, H, rw, c, cl);
    else { B(g, cl, -hw, 0, -hd, hw, H - 0.1, hd); B(g, mat(c2, { roughness: 0.5 }), -iw / 2, H - 0.12, -id / 2, iw / 2, H - 0.1, id / 2); }
    B(g, rim, -hw - 0.02, H - 0.1, -hd - 0.02, hw + 0.02, H, -hd + rw); B(g, rim, -hw - 0.02, H - 0.1, hd - rw, hw + 0.02, H, hd + 0.02);
    B(g, rim, -hw - 0.02, H - 0.1, -hd + rw, -hw + rw, H, hd - rw); B(g, rim, hw - rw, H - 0.1, -hd + rw, hw + 0.02, H, hd - rw);
    for (let i = 0; i < 6; i++) B(g, mat('#cfc9bd', { roughness: 0.9 }, 'high'), -hw - 0.025, H - 0.1, -hd + 0.4 + i * (d - 0.8) / 5 - 0.01, -hw + 0.0, H + 0.002, -hd + 0.4 + i * (d - 0.8) / 5 + 0.01); // siūlės tarp apvado plokščių
    const wp = new T.Mesh(new T.PlaneGeometry(iw, id), WATER(c)); wp.rotation.x = -Math.PI / 2; wp.position.y = H - 0.07; g.add(wp);
    B(g, mat('#2c2f33', { roughness: 0.6 }, 'med'), -0.4, H, -hd + 0.04, 0.4, H + 0.01, -hd + 0.2); // skimerio dangtis
    for (const sx of [-1, 0, 1]) { const lm = CY(g, mat('#f6f0de', { glow: '#9fe3ff', roughness: 0.3 }, 'high'), sx * iw * 0.3, H - 0.38, id / 2 - 0.02, 0.07, 0.015, 14); lm.rotation.x = Math.PI / 2; }
  };
  FX['sk-pergola'] = (g, w, d, h, c) => {
    const m = mat(c, { roughness: 0.5, metalness: /^#(3A3D41|F2F2EF|1C1D1F|8B8E92)$/i.test(c) ? 0.35 : 0 });
    const hw = w / 2, hd = d / 2, p = 0.065;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, m, sx * (hw - 0.07) - p, 0, sz * (hd - 0.07) - p, sx * (hw - 0.07) + p, h, sz * (hd - 0.07) + p);
    for (const sz of [-1, 1]) B(g, m, -hw, h - 0.22, sz * (hd - 0.07) - 0.045, hw, h, sz * (hd - 0.07) + 0.045); // sijos
    const n = Math.max(5, Math.round(w / 0.32)); // spyriai
    for (let i = 0; i <= n; i++) { const x = -hw + 0.06 + ((w - 0.12) * i) / n; B(g, m, x - 0.025, h - 0.17, -hd - 0.12, x + 0.025, h - 0.02, hd + 0.12); }
    // med: kampų įstrižainės, LED juosta po sija
    const mm = mat(c, { roughness: 0.5 }, 'med'), led = mat('#fff4dc', { glow: '#ffd9a0', roughness: 0.4 }, 'med');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const br = B(g, mm, -0.03, 0, -0.03, 0.03, 0.55, 0.03); br.position.set(sx * (hw - 0.07 - 0.2), h - 0.45, sz * (hd - 0.07)); br.rotation.z = sx * 0.78; }
    for (const sz of [-1, 1]) B(g, led, -hw + 0.3, h - 0.235, sz * (hd - 0.07) - 0.01, hw - 0.3, h - 0.22, sz * (hd - 0.07) + 0.01);
    // high: tankesni spyriai + augalas ant vienos sijos + kabantys vazonai
    for (let i = 0; i < n; i++) { const x = -hw + 0.06 + ((w - 0.12) * (i + 0.5)) / n; B(g, mat(c, { roughness: 0.5 }, 'high'), x - 0.012, h - 0.12, -hd - 0.1, x + 0.012, h - 0.04, hd + 0.1); }
    for (let i = 0; i < 6; i++) SPH(g, mat('#4f7a3a', { roughness: 0.95 }, 'high'), -hw * 0.6 + i * 0.35, h - 0.3, hd - 0.07, 0.17, 1.2, 0.8, 1);
  };
  FX['sk-virtuve'] = (g, w, d, h, c) => {
    const c2 = col2('lauko-virtuve', c) || '#b9bdc2', body = mat(c, { roughness: 0.75 }), top = mat(c2, { roughness: 0.35, metalness: /#b9bdc2/i.test(c2) ? 0.8 : 0.1 });
    const hw = w / 2, hd = d / 2, bh = h - 0.05, dk = mat('#26282b', { roughness: 0.5, metalness: 0.4 });
    B(g, body, -hw, 0.08, -hd, hw, bh, hd); B(g, mat('#2b2d30', {}), -hw + 0.02, 0, -hd + 0.03, hw - 0.02, 0.08, hd - 0.03); // cokolis
    B(g, top, -hw - 0.02, bh, -hd - 0.03, hw + 0.02, h, hd + 0.03); // stalviršis
    const gx0 = -0.1, gx1 = 0.8; // kepsninė (įleista)
    B(g, dk, gx0, h, -hd + 0.06, gx1, h + 0.03, hd - 0.06); // groteles
    B(g, dk, gx0 - 0.02, h, -hd + 0.04, gx1 + 0.02, h + 0.2, -hd + 0.07); // gaubto užpakalinė dalis
    // kriauklė
    B(g, mat('#8d9195', { roughness: 0.25, metalness: 0.9 }), -hw + 0.3, h - 0.002, -0.2 * d, -hw + 0.9, h + 0.002, 0.2 * d);
    // durelių linijos
    const n = Math.max(3, Math.round(w / 0.55));
    for (let i = 1; i < n; i++) { const x = -hw + (w * i) / n; B(g, mat('#202225', {}), x - 0.004, 0.1, hd - 0.002, x + 0.004, bh - 0.02, hd + 0.003); }
    // med: rankenos, čiaupas, degikliai, valdymo rankenėlės
    const ch = mat('#c7cbd0', { roughness: 0.25, metalness: 0.9 }, 'med');
    for (let i = 0; i < n; i++) { const x = -hw + (w * (i + 0.5)) / n; B(g, ch, x - 0.1, bh - 0.12, hd, x + 0.1, bh - 0.105, hd + 0.025); }
    CY(g, ch, -hw + 0.6, h, -0.12 * d, 0.012, 0.25, 8); B(g, ch, -hw + 0.6, h + 0.22, -0.12 * d, -hw + 0.6 + 0.12, h + 0.235, -0.12 * d + 0.012);
    for (let i = 0; i < 4; i++) CY(g, mat('#111214', { roughness: 0.4 }, 'med'), gx1 + 0.35 + i * 0.12, h, hd - 0.1, 0.02, 0.03, 10);
    // high: nugarinė sienelė su lentyna, įrankiai, kepsninės dangtis ir žarijų švytėjimas
    B(g, body, -hw, h, -hd - 0.12, hw, h + 0.55, -hd - 0.06);
    B(g, mat(c2, { roughness: 0.4 }, 'high'), -hw + 0.2, h + 0.32, -hd - 0.06, hw - 0.2, h + 0.35, -hd + 0.16);
    for (let i = 0; i < 4; i++) B(g, mat('#c7cbd0', { metalness: 0.9, roughness: 0.3 }, 'high'), -hw + 0.4 + i * 0.18, h + 0.36, -hd - 0.02, -hw + 0.43 + i * 0.18, h + 0.5, -hd + 0.01);
    B(g, mat('#ff7a2a', { glow: '#ff6a1a', roughness: 0.9 }, 'high'), gx0 + 0.08, h + 0.005, -hd + 0.1, gx1 - 0.08, h + 0.02, hd - 0.12);
  };
  FX['sk-ev'] = (g, w, d, h, c) => {
    const body = mat(c, { roughness: 0.4, metalness: 0.2 }), dark = mat('#17191c', { roughness: 0.2, metalness: 0.5 });
    B(g, mat('#555a60', { roughness: 0.8 }), -0.2, 0, -0.17, 0.2, 0.04, 0.17); // pagrindo plokštė
    B(g, body, -w / 2, 0.04, -d / 2, w / 2, h - 0.35, d / 2); // stovas
    B(g, body, -0.14, h - 0.35, -0.07, 0.14, h, 0.07); // galva
    B(g, dark, -0.1, h - 0.3, 0.068, 0.1, h - 0.06, 0.075); // ekranas
    CY(g, mat('#e8e8e8', { glow: '#5dff8a', roughness: 0.5 }), 0, h - 0.085, 0.078, 0.012, 0.006, 10).rotation.x = Math.PI / 2;
    // med: kabelis ir rankena, logotipo juosta
    const cab = mat('#1a1b1d', { roughness: 0.6 }, 'med');
    const cv = new T.CatmullRomCurve3([new T.Vector3(0.1, h - 0.45, 0.07), new T.Vector3(0.22, h - 0.55, 0.16), new T.Vector3(0.18, h - 0.95, 0.2), new T.Vector3(0.05, h - 1.05, 0.12)]);
    const tube = new T.Mesh(new T.TubeGeometry(cv, 24, 0.014, 6, false), cab); tube.castShadow = true; g.add(tube);
    B(g, dark, 0.02, h - 1.15, 0.1, 0.09, h - 1.02, 0.15); B(g, mat('#2fbf71', { glow: '#2fbf71' }, 'med'), -w / 2 - 0.001, h - 0.5, -0.05, -w / 2 + 0.002, h - 0.46, 0.05);
    // high: įžeminimo apsaugos stulpelis iš abiejų pusių
    for (const sx of [-1, 1]) CY(g, mat('#f2c200', { roughness: 0.6 }, 'high'), sx * 0.45, 0, 0.0, 0.05, 0.85, 12);
  };
  FX['sk-kubilas'] = (g, w, d, h, c) => {
    const c2 = col2('kubilas-lauko', c) || '#2b2b2b', r = Math.min(w, d) / 2, wood = mat(c, { roughness: 0.65 });
    CY(g, wood, 0, 0, 0, r, h, 36);
    for (let i = 0; i < 3; i++) CY(g, mat(c2, { roughness: 0.4, metalness: 0.6 }), 0, 0.2 + i * 0.35, 0, r + 0.008, 0.03, 36); // lankai
    CY(g, mat('#4fb3d9', { roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.85 }), 0, h - 0.13, 0, r - 0.07, 0.02, 32);
    CY(g, mat(lighten(c, 0.12), { roughness: 0.6 }), 0, h - 0.05, 0, r + 0.02, 0.05, 36, r - 0.06); // kraštas
    // med: laipteliai ir plastikinis dangtis šone
    B(g, wood, -0.35, 0, r + 0.02, 0.35, 0.3, r + 0.42); B(g, mat(c, { roughness: 0.65 }, 'med'), -0.35, 0.3, r + 0.02, 0.35, 0.32, r + 0.3);
    B(g, mat('#2b2d30', { roughness: 0.6 }, 'med'), -0.25, 0.5, r - 0.02, 0.25, 0.9, r + 0.03);
    // high: dugno šviestuvas ir sėdimos vietos (kontūrai)
    CY(g, mat('#f6f0de', { glow: '#ffd7a0' }, 'high'), 0, h - 0.17, 0, r - 0.2, 0.01, 24);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; CY(g, mat(lighten(c, -0.25), { roughness: 0.7 }, 'high'), Math.cos(a) * (r - 0.25), h - 0.55, Math.sin(a) * (r - 0.25), 0.18, 0.04, 14); }
  };
  FX['sk-lauzaviete'] = (g, w, d, h, c) => {
    const r = Math.min(w, d) / 2 * 0.82, m = mat(c, { roughness: /8A4B2A/i.test(c) ? 0.85 : 0.5, metalness: /1F2022|B9BDC2|8A4B2A/i.test(c) ? 0.55 : 0 });
    CY(g, m, 0, 0, 0, r, h, 28, r * 0.92);
    CY(g, mat('#141414', { roughness: 0.95 }), 0, h - 0.06, 0, r * 0.88, 0.05, 24);
    for (let i = 0; i < 4; i++) { const o = B(g, mat('#4a3626', { roughness: 0.9 }), -0.2, 0, -0.04, 0.2, 0.08, 0.04); o.position.set(0, h + 0.0, 0); o.rotation.y = i * 0.8; }
    if (N.SkDaiktai && N.SkDaiktai.plant) N.SkDaiktai.plant.flame(g, 0, h - 0.02, 0, 1.4); else { SPH(g, mat('#ff8a2c', { glow: '#ff7a1a', roughness: 0.8 }), 0, h + 0.09, 0, 0.13, 1, 1.5, 1); SPH(g, mat('#ffd24a', { glow: '#ffc040', roughness: 0.8 }, 'med'), 0, h + 0.14, 0, 0.07, 1, 1.7, 1); }
    // high: pakraščio akmenys + trys suoliukai
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; SPH(g, mat('#7b7a74', { roughness: 0.95 }, 'high'), Math.cos(a) * (r + 0.18), 0.1, Math.sin(a) * (r + 0.18), 0.17, 1, 0.6, 1); }
  };
  FX['sk-siltnamis'] = (g, w, d, h, c) => {
    const fr = mat(c, { roughness: 0.45, metalness: /B9BDC2|3A3D41|1C1D1F|F2F2EF/i.test(c) ? 0.5 : 0 }), gl = mat('#cfe8ee', { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.28 });
    const hw = w / 2, hd = d / 2, wh = h * 0.62;
    B(g, mat('#8a8780', { roughness: 0.95 }), -hw, 0, -hd, hw, 0.12, hd); // pamatų juosta
    for (const sx of [-1, 1]) { B(g, gl, sx * hw - 0.004, 0.12, -hd, sx * hw + 0.004, wh, hd); }
    B(g, gl, -hw, 0.12, -hd - 0.004, hw, wh, -hd + 0.004);
    B(g, gl, -hw, 0.12, hd - 0.004, -0.45, wh, hd + 0.004); B(g, gl, 0.45, 0.12, hd - 0.004, hw, wh, hd + 0.004); // priekis su durų anga
    for (const sx of [-1, 1]) { const r = B(g, gl, -hw * 0.5, -0.004, -hd, hw * 0.5, 0.004, hd); r.position.set(sx * hw / 2, wh + (h - wh) / 2, 0); r.rotation.z = -sx * Math.atan2(h - wh, hw); r.scale.x = 1.04; }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, fr, sx * hw - 0.025, 0, sz * hd - 0.025, sx * hw + 0.025, wh, sz * hd + 0.025);
    B(g, fr, -0.03, h - 0.03, -hd, 0.03, h, hd); B(g, fr, -0.45, 0.12, hd - 0.03, -0.42, wh, hd + 0.03); B(g, fr, 0.42, 0.12, hd - 0.03, 0.45, wh, hd + 0.03); B(g, fr, -0.45, wh - 0.03, hd - 0.03, 0.45, wh, hd + 0.03);
    // med: stoglangis, durų stumdomoji varčia (atidaryta pusiau), lentynos ir lysvės
    const n = Math.max(2, Math.round(d / 0.7));
    for (let i = 0; i <= n; i++) { const z = -hd + (d * i) / n; for (const sx of [-1, 1]) B(g, mat(c, { roughness: 0.45 }, 'med'), sx * hw - 0.015, 0.12, z - 0.015, sx * hw + 0.015, wh, z + 0.015); }
    B(g, mat('#6b4a2b', { roughness: 0.85 }, 'med'), -hw + 0.1, 0.12, -hd + 0.15, -0.35, 0.3, hd - 0.7); B(g, mat('#6b4a2b', { roughness: 0.85 }, 'med'), 0.35, 0.12, -hd + 0.15, hw - 0.1, 0.3, hd - 0.7);
    B(g, mat('#3a2a1c', { roughness: 1 }, 'med'), -hw + 0.12, 0.3, -hd + 0.17, -0.37, 0.33, hd - 0.72); B(g, mat('#3a2a1c', { roughness: 1 }, 'med'), 0.37, 0.3, -hd + 0.17, hw - 0.12, 0.33, hd - 0.72);
    // high: augalai lysvėse, laistymo žarna, termometras
    for (let i = 0; i < 12; i++) { const sx = i % 2 ? 1 : -1, z = -hd + 0.4 + Math.floor(i / 2) * (d - 1.3) / 5; SPH(g, mat('#5f9a3c', { roughness: 0.95 }, 'high'), sx * (hw * 0.55), 0.48, z, 0.16, 1, 1.15, 1); }
  };
  FX['sk-aikstele'] = (g, w, d, h, c) => {
    const c2 = col2('zaidimu-aikstele', c) || '#4E9A55', wood = mat(c, { roughness: 0.75 }), acc = mat(c2, { roughness: 0.5 });
    const hw = w / 2, hd = d / 2;
    // sūpynių rėmas (dešinėje pusėje)
    const sx0 = hw - 1.1;
    for (const sz of [-1, 1]) for (const dx of [-0.35, 0.35]) { const l = B(g, wood, -0.05, 0, -0.05, 0.05, h, 0.05); l.position.set(sx0 + dx * 1.2, h / 2, sz * 0.75); l.rotation.z = -dx * 0.5; }
    B(g, wood, sx0 - 0.9, h - 0.05, -0.8, sx0 + 0.9, h + 0.05, 0.8); // viršutinė sija (išilgai z)
    for (const dz of [-0.35, 0.35]) { const rp = B(g, mat('#2b2d30'), -0.005, 0, -0.005, 0.005, 1.5, 0.005); rp.position.set(sx0, h - 0.8, dz); B(g, acc, sx0 - 0.2, 0.55, dz - 0.1, sx0 + 0.2, 0.6, dz + 0.1); }
    // namelis su čiuožykla (kairėje)
    const hx = -hw + 0.7, plat = 1.2;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, wood, hx + sx * 0.6 - 0.05, 0, sz * 0.6 - 0.05, hx + sx * 0.6 + 0.05, plat + 0.9, sz * 0.6 + 0.05);
    B(g, wood, hx - 0.65, plat - 0.04, -0.65, hx + 0.65, plat, 0.65);
    for (const [a, b2] of [[-0.65, 0.65]]) { const roof = B(g, acc, hx - 0.8, 0, -0.75, hx + 0.8, 0.04, 0.75); roof.position.set(hx, plat + 1.0, 0); }
    B(g, acc, hx - 0.8, plat + 0.9, -0.75, hx + 0.8, plat + 0.95, 0.75);
    { const L = Math.hypot(1.7, plat), sl = B(g, acc, -L / 2, -0.025, -0.25, L / 2, 0.025, 0.25); sl.position.set(hx + 0.65 + 0.85, plat / 2, 0); sl.rotation.z = -Math.atan2(plat, 1.7); B(g, acc, hx + 0.65, plat - 0.02, -0.28, hx + 2.35, plat + 0.1, -0.25).visible = false; }
    // med: kopėčios, turėklai, smėlio dėžė
    const wm = mat(c, { roughness: 0.75 }, 'med');
    for (let i = 0; i < 5; i++) B(g, wm, hx - 0.8 - 0.28, 0.2 + i * 0.22, -0.3, hx - 0.65, 0.23 + i * 0.22, 0.3);
    for (const sz of [-1, 1]) B(g, wm, hx - 0.65, plat, sz * 0.62 - 0.02, hx + 0.65, plat + 0.55, sz * 0.62 + 0.02);
    B(g, mat('#d8c28a', { roughness: 1 }, 'med'), -0.4, 0.02, hd - 1.1, 0.9, 0.18, hd - 0.1);
    for (const [ax, az, bx2, bz2] of [[-0.4, hd - 1.1, 0.9, hd - 1.08], [-0.4, hd - 0.12, 0.9, hd - 0.1]]) B(g, wm, ax, 0, az, bx2, 0.22, bz2);
    // high: vėliavėlė ir kibirėlis, guma po sūpynėmis
    B(g, mat('#2f2f33', { roughness: 0.95 }, 'high'), sx0 - 0.8, 0.003, -0.6, sx0 + 0.8, 0.013, 0.6);
    CY(g, mat(c2, { roughness: 0.5 }, 'high'), 0.5, 0.18, hd - 0.4, 0.09, 0.14, 12, 0.07);
  };
  FX['sk-robotas'] = (g, w, d, h, c) => {
    // w, d, h – stotelės matmenys (m): robotas stovi stotelėje
    const body = mat(c, { roughness: 0.4 }), dk = mat('#1b1c1e', { roughness: 0.5 });
    const hull = SPH(g, body, 0, 0.12, 0, 1); hull.scale.set(w * 0.46, 0.09, d * 0.5);
    for (const sx of [-1, 1]) CY(g, dk, sx * w * 0.36, 0, -d * 0.18, 0.06, 0.07, 14);
    B(g, mat('#e9e9e9', { roughness: 0.6 }), -0.05, 0.19, -0.04, 0.05, 0.215, 0.04);
    // stotelė (už roboto): stogelis su kontaktais
    B(g, mat('#2d3033', { roughness: 0.6 }), -w * 0.4, 0, d * 0.55, w * 0.4, 0.015, d * 0.9); B(g, mat('#2d3033', { roughness: 0.6 }), -w * 0.3, 0.015, d * 0.56, w * 0.3, 0.17, d * 0.86);
    B(g, mat(c, { roughness: 0.5 }), -w * 0.34, 0.17, d * 0.54, w * 0.34, 0.19, d * 0.9);
    B(g, mat('#b8b8b8', { metalness: 0.9, roughness: 0.3 }, 'med'), -0.03, 0.04, d * 0.54, 0.03, 0.07, d * 0.56);
    B(g, mat('#34d37a', { glow: '#34d37a' }, 'med'), 0.2, 0.19, 0.0, 0.24, 0.2, 0.04);
    B(g, mat('#1a1a1a', { roughness: 0.7 }, 'high'), -w * 0.5, 0.0, -d * 0.55, w * 0.5, 0.003, -d * 0.5);
  };
  // modelio funkcijų išorinė registracija (d-furn.js: N.FURN_EXT[def.model])
  N.FURN_EXT = N.FURN_EXT || {};
  Object.keys(FX).forEach((k) => { N.FURN_EXT[k] = (g, w, d, h, col, def, it) => FX[k](g, w, d, h, col || (def.colors && def.colors[0][0]) || '#999999'); });

  /* ---------- katalogo pozicijos (N.ITEMS) ---------- */
  function register() {
    if (!N.ITEMS) return false;
    TYPES.forEach((t) => {
      if (N.ITEMS[t.cat]) return;
      const f = FABLE[t.fable] || { v: [] };
      N.ITEMS[t.cat] = { id: t.cat, name: t.name, grp: 'Aplinka', w: t.w, d: t.d, h: t.h, model: t.cat, sym: 'rect', outdoor: true, mult: 1, sockets: 0, fable: t.fable, price: t.price || undefined, perM2: !!t.perM2, colors: colsOf(t.fable), kw: t.name.toLowerCase() + ' ' + t.fable.replace(/-/g, ' '), fableKainos: f.k };
      if (t.cat === 'sk-ev') N.ITEMS[t.cat].z = 0;
    });
    // terasinės lentos: N.MAT out-deck-* (FABLE grindys-terasine-lenta)
    const f = FABLE['grindys-terasine-lenta'];
    const DECK_EXTRA = [['Termo pušis', '#8a5a34', 1.35], ['Termo uosis tamsus', '#5a3920', 1.45], ['Bambukas', '#c9a56a', 1.1], ['Garapa', '#9c6b3b', 1.5], ['Ipė', '#5b3c26', 1.8], ['WPC smėlio', '#c3ad8a', 1.25], ['WPC šviesiai pilka', '#a2a4a7', 1.25], ['WPC juoda', '#2a2b2d', 1.3], ['Akacija', '#b08a4e', 1.2], ['Senintas tikmedis', '#8f8374', 1.7]];
    if (f && N.MAT) f.v.concat(DECK_EXTRA.map((e) => [e[0], e[1], null, e[2]])).forEach((v, i) => { const id = 'out-deck-fb' + (i + 1); if (!N.MAT[id]) Object.defineProperty(N.MAT, id, { enumerable: false, writable: true, configurable: true, value: { id, group: 'out', name: 'Terasinė lenta – ' + v[0], short: v[0], tex: 'deck', color: v[1].toLowerCase(), price: 'APL-06', mult: v[3] || (/WPC/.test(v[0]) ? 1.25 : /Tik|Termo/.test(v[0]) ? 1.4 : 1), fable: 'grindys-terasine-lenta' } }); });
    return true;
  }
  register();
  window.addEventListener && window.addEventListener('DOMContentLoaded', register);

  /* ---------- išdėstymas laisvoje vietoje ---------- */
  function spotFor(p, t, env) {
    const poly = N.sitePolygon(p), houses = N.levelPolys ? N.levelPolys(p, 0) : [];
    const hb = houses.length ? G.bbox([].concat(...houses)) : null, hc = hb ? [(hb.x0 + hb.x1) / 2, (hb.y0 + hb.y1) / 2] : G.centroid(poly);
    const F = N.Terrain.streetFrame ? N.Terrain.streetFrame(p) : null;
    const items = (p.items || []).filter((i) => N.ITEMS[i.cat] && N.ITEMS[i.cat].outdoor).map((i) => ({ c: [i.x, i.y], r: Math.max(N.itemDims(i).w, N.itemDims(i).d) / 2 }));
    const outs = (p.rooms || []).filter((r) => N.isOutdoor(r) && r.pts && r.pts.length >= 3);
    const near = (pts, q, r) => { for (let i = 0; i < pts.length; i++) if (G.proj(pts[i], pts[(i + 1) % pts.length], q).d < r) return true; return false; };
    const gate = N.Core && N.Core.site ? N.Core.site.gatePoint(p) : hc;
    // EV: prie garažo / įvažiavimo – artimiausia įvažiavimo zona (jei yra), kitaip vartai
    const drv = (p.rooms || []).find((r) => r.type === 'driveway' && (r.level || 0) === 0 && r.pts && r.pts.length >= 3);
    const dDrv = (q) => { if (!drv) return Math.hypot(q[0] - gate[0], q[1] - gate[1]); if (G.inPoly(q, drv.pts)) return 1e4; let m = 1e9; for (let i = 0; i < drv.pts.length; i++) m = Math.min(m, G.proj(drv.pts[i], drv.pts[(i + 1) % drv.pts.length], q).d); return m; };
    const route = env && env.route && env.route.length >= 2 ? env.route : null, ent = N.Terrain.entranceInfo ? N.Terrain.entranceInfo(p) : null;
    const onRoute = (q) => (route && near(route, q, 130)) || (ent && Math.hypot(q[0] - ent.c[0], q[1] - ent.c[1]) < 280);
    const hr = Math.hypot(t.w, t.d) / 2 + 30, best = { sc: -1e18, q: null, rot: 0 }, bb = G.bbox(poly);
    for (const rot of [0, 90]) for (let x = bb.x0 + 100; x < bb.x1 - 100; x += 50) for (let y = bb.y0 + 100; y < bb.y1 - 100; y += 50) {
      const q = [x, y], hw = (rot ? t.d : t.w) / 2 + 40, hd = (rot ? t.w : t.d) / 2 + 40;
      const pts = []; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 2; j++) pts.push([x - hw + (2 * hw * i) / 4, y - hd + (2 * hd * j) / 2]);
      if (!pts.every((c) => G.inPoly(c, poly) && !near(poly, c, 60))) continue;
      if (houses.some((hp) => pts.some((c) => G.inPoly(c, hp) || near(hp, c, 120)))) continue;
      if (outs.some((r) => pts.some((c) => G.inPoly(c, r.pts)))) continue;
      if (pts.some(onRoute)) continue;
      if (items.some((o) => Math.hypot(o.c[0] - x, o.c[1] - y) < o.r + hr)) continue;
      const dh = Math.hypot(x - hc[0], y - hc[1]), dg = Math.hypot(x - gate[0], y - gate[1]);
      const ds = F ? (x - F.o[0]) * F.n[0] + (y - F.o[1]) * F.n[1] : 0; // < 0 – sklype; mažesnė reikšmė = toliau nuo gatvės
      const sc = t.prefer === 'rear' ? -ds - 0.2 * dh : t.prefer === 'gate' ? -dDrv(q) : -dh;
      if (sc > best.sc) { best.sc = sc; best.q = q; best.rot = rot; }
    }
    return best.q ? { x: best.q[0], y: best.q[1], rot: best.rot } : null;
  }
  const FRONT = { 'sk-virtuve': 1, 'sk-sandeliukas': 1, 'sk-siltnamis': 1, 'sk-robotas': 1, 'sk-sodo-namelis': 1, 'sk-pirtis-statine': 1, 'sk-spa': 1, 'sk-saltas-kubilas': 1, 'sk-dusas': 1 };
  function addNew(app, cat, variant) {
    const t = TYPES.find((x) => x.cat === cat.replace(/-[ep]$/, '')), def = N.ITEMS[cat];
    if (!t || !def) return { err: 'nežinomas tipas' };
    let s = null, sc = 1;
    for (sc of [1, 0.85, 0.75, 0.66]) { s = spotFor(app.p, sc === 1 ? t : Object.assign({}, t, { w: Math.round(t.w * sc), d: Math.round(t.d * sc) }), app.v3 && app.v3.env); if (s) break; } // mažame sklype – mažesnis numatytasis dydis
    if (!s) return { err: 'Sklype nėra laisvos vietos – sumažinkite kitus objektus arba pasirinkite mažesnį.' };
    const col = def.colors && def.colors[variant | 0] ? def.colors[variant | 0][0] : undefined, o = { cat, x: s.x, y: s.y, rot: s.rot, color: col };
    if (FRONT[t.cat]) { // priekis (+z) – nuo namo: iš dviejų priešingų pasukimų renkamasi tas, kurio priekis žiūri toliau nuo namo
      try { const hs = N.levelPolys ? N.levelPolys(app.p, 0) : [], hb = hs.length ? G.bbox([].concat(...hs)) : null; if (hb) { const u = [s.x - (hb.x0 + hb.x1) / 2, s.y - (hb.y0 + hb.y1) / 2], L = Math.hypot(u[0], u[1]) || 1, fr = (r) => { const a = (r * Math.PI) / 180; return -Math.sin(a) * u[0] / L + Math.cos(a) * u[1] / L; }; o.rot = fr(s.rot) >= fr(s.rot + 180) ? s.rot : (s.rot + 180) % 360; } } catch (e) { /* palikti numatytą */ } }
    app.addItem(o, true);
    if (sc < 1) { const it2 = app.p.items[app.p.items.length - 1]; if (it2 && it2.cat === cat) { it2.w = Math.round(t.w * sc); it2.d = Math.round(t.d * sc); o.w = it2.w; o.d = it2.d; app.commit(); } }
    return { ok: true, x: s.x, y: s.y, w: o.w, d: o.d, scale: sc };
  }

  /* ---------- kolizija: lauko daiktai (kliūtys figūrai) ---------- */
  const BOXY = { 'sk-baseinas': 1, 'sk-virtuve': 1, 'sk-ev': 1, 'sk-kubilas': 1, 'sk-lauzaviete': 1, 'sk-aikstele': 1, 'sk-siltnamis': 1, hotTub: 1, kitchenLow: 1, grill: 1, firepit: 1, playground: 1, sandbox: 1, greenhouse: 1 };
  function colliders(view) {
    const p = view.p, wd = view.wd && view.wd.get(0); if (!p || !wd) return 0;
    wd.boxes = wd.boxes || [];
    let n = 0;
    (p.items || []).forEach((it) => {
      const def = N.ITEMS[it.cat]; if (!def || !def.outdoor || (it.level || 0) !== 0) return;
      const dm = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180, u = [Math.cos(a), Math.sin(a)], mdl = (N.SkDaiktai && N.SkDaiktai.modelOf) ? N.SkDaiktai.modelOf(def) : def.model;
      if (mdl === 'sk-pergola' || mdl === 'pergola') {
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const lx = sx * (dm.w / 2 - 7), ly = sz * (dm.d / 2 - 7); wd.boxes.push({ c: [it.x + lx * u[0] - ly * u[1], it.y + lx * u[1] + ly * u[0]], u, hw: 8, hd: 8, id: it.id + 'p' }); n++; }
      } else if ((BOXY[mdl] || (N.SkDaiktai.EXTRA_BOXY && N.SkDaiktai.EXTRA_BOXY[mdl])) && dm.w >= 20) { wd.boxes.push({ c: [it.x, it.y], u, hw: dm.w / 2, hd: dm.d / 2, id: it.id }); n++; }
    });
    wd.skBoxes = n;
    return n;
  }
  /* ---------- detalumo lygiai: medžiagos glTier → kameros sluoksnis ---------- */
  const LV = { low: 0, med: 1, high: 2 };
  function applyTier(view) {
    const lv = LV[view.gfxLevel] != null ? LV[view.gfxLevel] : 1;
    view.root.traverse((o) => {
      if (!o.isMesh) return;
      const t = o.material && o.material.userData && o.material.userData.glTier;
      if (!t) return;
      if (lv >= LV[t]) o.layers.set(0); else o.layers.set(31);
    });
  }
  // naktį šviečia (lempos, žarijos, ekranėliai)
  { const V = N.View3D && N.View3D.prototype; if (V) {
    const nm = V._nightMats; if (nm) V._nightMats = function () { const r = nm.apply(this, arguments); GLOWS.forEach((m) => { m.emissiveIntensity = 0.06 + 3.2 * (this._night || 0); }); return r; };
    const al = V._applyLevel; if (al) V._applyLevel = function () { const r = al.apply(this, arguments); try { applyTier(this); } catch (e) { console.error(e); } return r; };
    const rb = V.rebuild; V.rebuild = function () { const r = rb.apply(this, arguments); try { colliders(this); applyTier(this); this.dirty = true; } catch (e) { console.error('sklypo daiktai', e); } return r; };
  } }
  N.SkDaiktai = { TYPES, FABLE, FX, add: addNew, spotFor, colliders, applyTier, register, BOXY, kit: { mat, B, CY, SPH, lighten, up, GLOWS, WATER, col2 } };
})();
