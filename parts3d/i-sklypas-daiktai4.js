/* ================= VISKAS NAMUOSE – SKLYPAS, 4 dalis (agentas L): gyvūnai ir vanduo =================
 * Vištidė, voljeras, bičių aviliai; maudymosi tvenkinys, upelis, krioklys (docs/VISKAS-NAMUOSE.md „Dar nėra“, APLINKA). Mechanizmas – SK.defineNew (i-sklypas-daiktai3.js). */
(function () {
  const N = window.N = window.N || {}, T = window.THREE;
  if (!N || !T || !N.SkDaiktai || !N.SkDaiktai.defineNew) return;
  const SK = N.SkDaiktai, { mat, B, CY, SPH, lighten, WATER } = SK.kit;
  const rnd = (i) => { const x = Math.sin(i * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); };
  const ELL = (g, m, rx, rz, y, x, z, seg) => { const me = new T.Mesh(new T.CircleGeometry(1, seg || 40), m); me.rotation.x = -Math.PI / 2; me.scale.set(rx, rz, 1); me.position.set(x || 0, y, z || 0); me.receiveShadow = true; g.add(me); return me; };
  const ROCK = (g, c, x, y, z, r, i) => SPH(g, mat(c, { roughness: 0.95 }), x, y, z, r, 1 + rnd(i) * 0.5, 0.55 + rnd(i + 3) * 0.3, 0.8 + rnd(i + 7) * 0.4);
  const MESH = (c) => mat(c || '#8a8f94', { roughness: 0.6, metalness: 0.3, transparent: true, opacity: 0.35 }, 'med');

  /* ---------- vištidė ---------- */
  SK.defineNew({
    cat: 'sk-vistide', id: 'aplinka-vistide', name: 'Vištidė', w: 200, d: 150, h: 170, base: 'APL-44', eur: [350, 1200, 4200], prefer: 'rear', kw: 'vistide gyvuliai ukis',
    forms: ['Su aptvaru', 'Modernus', 'Mobili', 'Kaimiška didelė'], pal: [['natūrali', '#b98452', '#7a3f31'], ['pilka', '#8b8e92', '#2f3236'], ['žalia', '#4f7a5a', '#5a4632']],
    model(g, w, d, h, c, c2, form) {
      const hw = w / 2, hd = d / 2, wall = mat(c, { roughness: 0.85 }), roof = mat(c2 || '#4a4d52', { roughness: 0.7 }), cw = form === 3 ? w * 0.62 : form === 1 ? w * 0.5 : w * 0.45, ch = form === 3 ? h * 0.8 : h * 0.55, legs = form === 2 ? 0.25 : 0.45;
      const x0 = -hw, x1 = x0 + cw, rise = form === 1 ? 0.18 : 0.38;
      for (const sx of [x0 + 0.08, x1 - 0.08]) for (const sz of [-hd + 0.1, hd - 0.1]) B(g, wall, sx - 0.04, 0, sz - 0.04, sx + 0.04, legs, sz + 0.04);
      B(g, wall, x0, legs, -hd, x1, legs + ch * 0.8, hd); B(g, mat(lighten(c, -0.2), { roughness: 0.8 }), x0 + 0.1, legs + 0.35, hd, x0 + 0.4, legs + 0.75, hd + 0.03);
      const rf = B(g, roof, x0 - 0.1, 0, -hd - 0.12, x1 + 0.1, 0.05, hd + 0.12); rf.position.y = legs + ch * 0.8 + (form === 1 ? 0.05 : 0.2); rf.rotation.z = form === 1 ? 0.08 : 0.28;
      if (form === 2) for (const sz of [-1, 1]) { CY(g, mat('#2b2d30', { roughness: 0.6 }), x0 + 0.3, 0.0, sz * (hd - 0.04), 0.14, 0.05, 14).rotation.x = Math.PI / 2; B(g, mat('#2b2d30', {}), x1 - 0.32, 0.12, sz * (hd - 0.04) - 0.02, x1 - 0.2, 0.2, sz * (hd - 0.04) + 0.02); }
      const ramp = B(g, mat(lighten(c, 0.1), { roughness: 0.85 }), -0.2, -0.015, -0.15, 0.2 + legs * 1.1, 0.015, 0.15); ramp.position.set(x1 + 0.2, legs / 2, -hd * 0.4); ramp.rotation.z = Math.atan2(legs, 0.55) * -1 * -1; ramp.rotation.z = -Math.atan2(legs, 0.55);
      // aptvaras (tinklelis)
      const rw = w - cw - 0.1, rx0 = x1 + 0.05, rx1 = hw, post = mat('#5a4632', { roughness: 0.9 });
      if (rw > 0.5) { const mh = 1.2; for (const [px, pz] of [[rx0, -hd], [rx1, -hd], [rx0, hd], [rx1, hd]]) B(g, post, px - 0.03, 0, pz - 0.03, px + 0.03, mh, pz + 0.03); B(g, MESH('#8a8f94'), rx0, 0.05, -hd - 0.005, rx1, mh, -hd + 0.005); B(g, MESH('#8a8f94'), rx0, 0.05, hd - 0.005, rx1, mh, hd + 0.005); B(g, MESH('#8a8f94'), rx1 - 0.005, 0.05, -hd, rx1 + 0.005, mh, hd); if (form !== 2) B(g, MESH('#8a8f94'), rx0, mh, -hd, rx1, mh + 0.01, hd); B(g, mat('#c9b27a', { roughness: 1 }), rx0, 0.0, -hd, rx1, 0.025, hd); }
      for (let i = 0; i < 4; i++) { const hx = rx0 + 0.3 + rnd(i) * Math.max(0.2, rw - 0.6), hz = -hd + 0.3 + rnd(i + 9) * (d - 0.6); SPH(g, mat(i % 2 ? '#f1ede4' : '#a4583a', { roughness: 0.95 }, 'med'), hx, 0.18, hz, 0.11, 1.1, 1, 0.85); SPH(g, mat(i % 2 ? '#f1ede4' : '#a4583a', { roughness: 0.95 }, 'med'), hx + 0.1, 0.3, hz, 0.055, 1, 1, 1); B(g, mat('#d84a3a', {}, 'high'), hx + 0.135, 0.34, hz - 0.015, hx + 0.155, 0.37, hz + 0.015); }
      B(g, mat('#c9c6bd', { roughness: 0.7 }, 'high'), rx0 + 0.1, 0, hd - 0.4, rx0 + 0.45, 0.12, hd - 0.1);
    }
  });

  /* ---------- voljeras ---------- */
  SK.defineNew({
    cat: 'sk-voljeras', id: 'aplinka-voljeras', name: 'Voljeras', w: 300, d: 200, h: 220, base: 'APL-44', eur: [600, 2200, 7500], prefer: 'rear', kw: 'voljeras paukstis gyvuliai tinklas',
    forms: ['Tinklinis', 'Su stogu ir inkilais', 'Mažas su pastoge'], pal: [['pilkas', '#7d8185', '#8b4c2b'], ['juodas', '#26282b', '#6e4526'], ['žalias', '#3f6b4a', '#7a3f31'], ['medinis', '#b98452', '#4a4d52']],
    model(g, w, d, h, c, c2, form) {
      const hw = w / 2, hd = d / 2, m = mat(c, { roughness: 0.6, metalness: form === 3 ? 0 : 0.5 }), mesh = MESH(form === 1 ? '#6c7176' : '#8a8f94');
      const px = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd], [0, -hd], [0, hd]];
      for (const [x, z] of px) B(g, m, x - 0.04, 0, z - 0.04, x + 0.04, h, z + 0.04);
      B(g, mesh, -hw, 0.1, -hd - 0.005, hw, h, -hd + 0.005); B(g, mesh, -hw, 0.1, hd - 0.005, hw, h, hd + 0.005); B(g, mesh, -hw - 0.005, 0.1, -hd, -hw + 0.005, h, hd); B(g, mesh, hw - 0.005, 0.1, -hd, hw + 0.005, h, hd); B(g, mesh, -hw, h, -hd, hw, h + 0.01, hd);
      B(g, m, -hw, h - 0.04, -hd, hw, h, -hd + 0.04); B(g, m, -hw, h - 0.04, hd - 0.04, hw, h, hd); B(g, m, -hw, 0, -hd, hw, 0.12, -hd + 0.04); B(g, mat('#c9b27a', { roughness: 1 }), -hw, 0, -hd, hw, 0.02, hd);
      B(g, mat(lighten(c, -0.2), { roughness: 0.7 }), hw - 0.5, 0.1, hd - 0.02, hw - 0.5 + 0.9, 1.9, hd + 0.03); // durys
      const sh = form === 2 ? 1.1 : 0.9; const rf = B(g, mat(c2 || '#4a4d52', { roughness: 0.7 }), -hw - 0.1, 0, -hd - 0.1, -hw + sh * 1.5, 0.05, hd + 0.1); rf.position.y = h * 0.62; rf.rotation.z = 0.3; rf.position.x += 0.0;
      B(g, mat('#6b4a2b', { roughness: 0.85 }, 'med'), -hw + 0.15, 0.5, -hd + 0.15, -hw + 0.9, 0.55, -hd + 0.5);
      for (let i = 0; i < 3; i++) B(g, mat('#8a5a35', { roughness: 0.9 }, 'med'), -hw + 0.3 + i * 0.3, h * 0.55 + i * 0.2, hd - 0.45, -hw + 0.55 + i * 0.3, h * 0.55 + 0.35 + i * 0.2, hd - 0.2); // inkilai
      for (let i = 0; i < 3; i++) { const pr = B(g, mat('#6b4a2b', { roughness: 0.9 }, 'high'), -0.04, 0, -0.5, 0.04, 0.05, 0.5); pr.position.set(-0.4 + i * 0.5, 0.8 + i * 0.4, -0.2); }
      SPH(g, mat('#3f7fc4', { roughness: 0.9 }, 'high'), 0.4, 1.35, -0.2, 0.09, 1, 1.1, 1); SPH(g, mat('#e8c33a', { roughness: 0.9 }, 'high'), -0.4, 0.88, -0.2, 0.08, 1, 1.1, 1);
    }
  });

  /* ---------- bičių aviliai ---------- */
  SK.defineNew({
    cat: 'sk-aviliai', id: 'aplinka-bicių-aviliai', name: 'Bičių aviliai', w: 140, d: 100, h: 120, base: 'APL-45', eur: [180, 700, 2400], prefer: 'rear', kw: 'bites aviliai medus bitynas',
    forms: ['Du aviliai', 'Trys ant stovo', 'Viršutinių rėmelių', 'Iš rąsto'], pal: [['balta ir mėlyna', '#f1f1ee', '#3f7fc4'], ['natūrali', '#b98452', '#7a3f31'], ['geltona', '#e6c23a', '#4a4d52']],
    model(g, w, d, h, c, c2, form) {
      const body = mat(c, { roughness: 0.8 }), acc = mat(c2 || '#3f7fc4', { roughness: 0.7 }), roofm = mat('#8b8e92', { roughness: 0.5, metalness: 0.6 });
      const hive = (x, z, tiers, base) => { B(g, mat('#6b4a2b', { roughness: 0.9 }), x - 0.28, 0, z - 0.22, x + 0.28, base, z + 0.22); for (let i = 0; i < tiers; i++) B(g, i % 2 ? acc : body, x - 0.26, base + i * 0.24, z - 0.21, x + 0.26, base + (i + 1) * 0.24 - 0.01, z + 0.21); B(g, roofm, x - 0.3, base + tiers * 0.24, z - 0.25, x + 0.3, base + tiers * 0.24 + 0.04, z + 0.25); B(g, mat('#17191b', {}, 'med'), x - 0.1, base + 0.0, z + 0.21, x + 0.1, base + 0.03, z + 0.215); };
      if (form === 0) { hive(-0.35, 0, 3, 0.35); hive(0.35, 0, 2, 0.35); for (const x of [-0.35, 0.35]) B(g, mat('#6b4a2b', { roughness: 0.9 }), x - 0.3, 0, -0.2, x + 0.3, 0.35, -0.16); }
      else if (form === 1) { B(g, mat('#6b4a2b', { roughness: 0.9 }), -0.8, 0.28, -0.25, 0.8, 0.32, 0.25); for (const x of [-0.7, 0.7]) B(g, mat('#6b4a2b', {}), x - 0.04, 0, -0.2, x + 0.04, 0.28, 0.2); for (let k = -1; k <= 1; k++) hive(k * 0.52, 0, 3, 0.32); }
      else if (form === 2) { for (const k of [-0.5, 0.5]) { B(g, body, k - 0.5, 0.35, -0.2, k + 0.5, 0.65, 0.2); const rf = B(g, roofm, k - 0.55, 0.65, -0.25, k + 0.55, 0.69, 0.25); rf.rotation.x = 0.12; for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, mat('#6b4a2b', {}), k + sx * 0.45 - 0.03, 0, sz * 0.15 - 0.03, k + sx * 0.45 + 0.03, 0.35, sz * 0.15 + 0.03); B(g, mat('#17191b', {}, 'med'), k - 0.4, 0.5, 0.2, k - 0.3, 0.53, 0.205); } }
      else { for (const k of [-0.4, 0.4]) { const lg = new T.Mesh(new T.CylinderGeometry(0.28, 0.3, 1.0, 14), mat(c, { roughness: 0.95 })); lg.position.set(k, 0.6, 0); g.add(lg); B(g, mat('#17191b', {}, 'med'), k - 0.06, 0.3, 0.27, k + 0.06, 0.36, 0.3); B(g, mat('#6b4a2b', {}), k - 0.3, 0.0, -0.05, k + 0.3, 0.1, 0.05); const cap = new T.Mesh(new T.ConeGeometry(0.38, 0.2, 14), roofm); cap.position.set(k, 1.2, 0); g.add(cap); } }
      for (let i = 0; i < 6; i++) SPH(g, mat('#f2c230', { roughness: 0.6 }, 'high'), -0.4 + rnd(i) * 0.9, 0.75 + rnd(i + 5) * 0.4, 0.3 + rnd(i + 11) * 0.2, 0.012, 1.4, 1, 1);
    }
  });

  /* ---------- maudymosi tvenkinys ---------- */
  SK.defineNew({
    cat: 'sk-tvenkinys', id: 'aplinka-maudymosi-tvenkinys', name: 'Maudymosi tvenkinys', w: 800, d: 500, h: 20, base: 'APL-11', eur: [8000, 19000, 52000], prefer: 'rear', kw: 'tvenkinys maudymosi vanduo natūralus',
    forms: ['Ovalus', 'Su terasa', 'Su paplūdimiu'], pal: [['žalsvas vanduo', '#5c8f7a', '#8d867a'], ['skaidrus vanduo', '#4fa6c4', '#a79e8d'], ['tamsus vanduo', '#2f5f66', '#6f6a60'], ['mėlynas vanduo', '#3b7fb0', '#bdb4a0']],
    model(g, w, d, h, c, c2, form) {
      const rx = w / 2 - 0.05, rz = d / 2 - 0.05, st = c2 || '#8d867a';
      ELL(g, mat(lighten(c, -0.45), { roughness: 0.9 }), rx, rz, 0.012); ELL(g, WATER(c), rx - 0.35, rz - 0.35, h - 0.06);
      for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, k = 1 + rnd(i) * 0.06; ROCK(g, st, Math.cos(a) * (rx - 0.1) * k, 0.1, Math.sin(a) * (rz - 0.1) * k, 0.28 + rnd(i + 2) * 0.2, i); }
      if (form === 1) { B(g, mat('#a07850', { roughness: 0.8 }), -rx * 0.2, 0.0, rz * 0.55, rx * 0.55, 0.16, rz * 1.05); for (let i = 0; i < 6; i++) B(g, mat('#7a5a3a', {}, 'med'), -rx * 0.2 + i * (rx * 0.75 / 6), 0.161, rz * 0.55, -rx * 0.2 + i * (rx * 0.75 / 6) + 0.01, 0.165, rz * 1.05); for (const sx of [-1, 1]) CY(g, mat('#6b4a2b', {}), -rx * 0.2 + (sx > 0 ? rx * 0.75 : 0), 0, rz * 1.0, 0.05, 0.9, 8); }
      if (form === 2) { ELL(g, mat('#d8c8a0', { roughness: 1 }), rx * 0.55, rz * 0.3, 0.02, -rx * 0.55, rz * 0.6); ELL(g, mat('#e2d4ad', { roughness: 1 }, 'med'), rx * 0.4, rz * 0.2, 0.021, -rx * 0.6, rz * 0.65); }
      for (let i = 0; i < 8; i++) { const a = rnd(i + 20) * Math.PI * 2, rr = 0.2 + rnd(i + 30) * 0.5; const lp = new T.Mesh(new T.CircleGeometry(0.28, 12), mat('#4f8a45', { roughness: 0.9 }, 'med')); lp.rotation.x = -Math.PI / 2; lp.position.set(Math.cos(a) * (rx - 0.7) * rr, h - 0.055, Math.sin(a) * (rz - 0.7) * rr); g.add(lp); }
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; CY(g, mat('#5c7a3a', { roughness: 1 }, 'high'), Math.cos(a) * (rx - 0.45), 0.05, Math.sin(a) * (rz - 0.45), 0.015, 0.9, 5); SPH(g, mat('#6b4a2b', { roughness: 1 }, 'high'), Math.cos(a) * (rx - 0.45), 0.95, Math.sin(a) * (rz - 0.45), 0.04, 1, 2.6, 1); }
      B(g, mat('#2b2d30', { roughness: 0.7 }, 'med'), rx - 0.6, 0.0, -0.1, rx - 0.25, 0.3, 0.1); // filtro dangtis
    },
    box: true
  });

  /* ---------- upelis ---------- */
  SK.defineNew({
    cat: 'sk-upelis', id: 'aplinka-sodo-upelis', name: 'Sodo upelis', w: 800, d: 120, h: 30, base: 'APL-11', eur: [1800, 5200, 15000], prefer: 'rear', kw: 'upelis vanduo sodas srovė',
    forms: ['Akmenuotas', 'Su tiltu', 'Plokščių latakas'], pal: [['pilkas akmuo', '#7f7c75', '#5a95ad'], ['smiltainis', '#b9a47e', '#4f98a6'], ['bazaltas', '#3f4043', '#3e7f9a'], ['balkšvas akmuo', '#cfcac0', '#6aa8bd']],
    model(g, w, d, h, c, c2, form) {
      const hw = w / 2, hd = d / 2, wat = WATER(c2 || '#5a95ad');
      B(g, mat(lighten(c, -0.4), { roughness: 1 }), -hw, 0.0, -hd * 0.55, hw, 0.05, hd * 0.55);
      if (form === 2) { for (let i = 0; i < 4; i++) { const x0 = -hw + (w * i) / 4; B(g, mat(c, { roughness: 0.6 }), x0, 0.1 + 0.1 * (3 - i), -hd * 0.45, x0 + w / 4 - 0.02, 0.2 + 0.1 * (3 - i), hd * 0.45); B(g, wat, x0 + 0.04, 0.2 + 0.1 * (3 - i), -hd * 0.3, x0 + w / 4 - 0.06, 0.205 + 0.1 * (3 - i), hd * 0.3); } }
      else { const n = 40; for (let i = 0; i < n; i++) { const x = -hw + (w * i) / n, ww = hd * (0.35 + 0.1 * Math.sin(i * 0.7)), zc = Math.sin(i * 0.35) * hd * 0.25; B(g, wat, x, 0.03, zc - ww / 2, x + w / n + 0.02, 0.06, zc + ww / 2); ROCK(g, c, x, 0.07, zc - ww / 2 - 0.05, 0.1 + rnd(i) * 0.12, i); ROCK(g, c, x + 0.1, 0.07, zc + ww / 2 + 0.05, 0.1 + rnd(i + 5) * 0.12, i + 40); } }
      if (form === 1) { const bx = 0.5; B(g, mat('#a07850', { roughness: 0.8 }), bx - 0.6, 0.32, -hd - 0.2, bx + 0.6, 0.38, hd + 0.2); for (const sz of [-1, 1]) { B(g, mat('#6b4a2b', {}), bx - 0.6, 0.38, sz * (hd + 0.18) - 0.02, bx + 0.6, 0.85, sz * (hd + 0.18) + 0.02); for (let k = 0; k < 5; k++) B(g, mat('#6b4a2b', {}, 'med'), bx - 0.6 + k * 0.3 - 0.02, 0.0, sz * (hd + 0.18) - 0.03, bx - 0.6 + k * 0.3 + 0.02, 0.85, sz * (hd + 0.18) + 0.03); } for (const sx of [-1, 1]) B(g, mat('#6f6a60', { roughness: 0.95 }), bx + sx * 0.55 - 0.15, 0, -hd - 0.2, bx + sx * 0.55 + 0.15, 0.34, hd + 0.2); }
      for (let i = 0; i < 10; i++) SPH(g, mat('#5c7a3a', { roughness: 1 }, 'high'), -hw + rnd(i + 50) * w, 0.14, (rnd(i + 60) - 0.5) * hd * 1.4, 0.09, 0.6, 1.8, 0.6);
    }
  });

  /* ---------- krioklys ---------- */
  SK.defineNew({
    cat: 'sk-krioklys', id: 'aplinka-krioklys', name: 'Sodo krioklys', w: 250, d: 180, h: 160, base: 'APL-48', eur: [1200, 3800, 12000], prefer: 'rear', kw: 'krioklys fontanas vanduo kaskada',
    forms: ['Uolų krioklys', 'Sienelė su kaskada', 'Dubuo su čiurkšle'], pal: [['pilkas akmuo', '#7f7c75', '#5aa6c4'], ['smiltainis', '#b9a47e', '#4f98a6'], ['bazaltas', '#3f4043', '#5a95ad'], ['corten', '#8b4c2b', '#6aa8bd']],
    model(g, w, d, h, c, c2, form) {
      const hw = w / 2, hd = d / 2, wat = WATER(c2 || '#5aa6c4'), flow = mat(c2 || '#5aa6c4', { roughness: 0.1, transparent: true, opacity: 0.6, glow: '#9fe3ff' }, 'med');
      ELL(g, mat(lighten(c, -0.45), { roughness: 0.9 }), hw * 0.95, hd * 0.95, 0.01); ELL(g, wat, hw * 0.85, hd * 0.85, 0.2);
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; ROCK(g, c, Math.cos(a) * hw * 0.92, 0.12, Math.sin(a) * hd * 0.92, 0.22 + rnd(i) * 0.15, i); }
      if (form === 0) { for (let i = 0; i < 7; i++) ROCK(g, c, -hw * 0.3 + rnd(i) * 0.6, 0.3 + i * 0.2, -hd * 0.45 + rnd(i + 3) * 0.3, 0.5 - i * 0.04, i + 9); B(g, flow, -0.25, 0.3, -hd * 0.4 + 0.1, 0.25, h - 0.1, -hd * 0.4 + 0.13); B(g, flow, -0.2, 0.2, -hd * 0.4 + 0.1, 0.2, 0.9, -hd * 0.1); }
      else if (form === 1) { const wl = mat(c, { roughness: form === 3 ? 0.4 : 0.7 }); B(g, wl, -hw * 0.6, 0, -hd * 0.8, hw * 0.6, h * 0.85, -hd * 0.55); for (let i = 0; i < 3; i++) { B(g, wl, -hw * 0.6, h * (0.25 + 0.2 * i), -hd * 0.55, hw * 0.6, h * (0.28 + 0.2 * i), -hd * (0.1 + 0.15 * i)); B(g, flow, -hw * 0.35, h * (0.28 + 0.2 * i), -hd * (0.1 + 0.15 * i) - 0.02, hw * 0.35, h * (0.3 + 0.2 * i), -hd * (0.1 + 0.15 * i)); } }
      else { CY(g, mat(c, { roughness: 0.8 }), 0, 0.0, -hd * 0.1, 0.55, 0.5, 20, 0.4); CY(g, wat, 0, 0.5, -hd * 0.1, 0.5, 0.01, 20); CY(g, mat(c, { roughness: 0.8 }), 0, 0.0, -hd * 0.1, 0.18, h * 0.55, 14, 0.14); B(g, flow, -0.01, 0.55, -hd * 0.1, 0.01, h * 0.55, -hd * 0.1 + 0.2); CY(g, flow, 0, 0.5, -hd * 0.1, 0.5, 0.01, 20, 0.2); }
      B(g, mat('#f6f0de', { glow: '#9fe3ff', roughness: 0.4 }, 'high'), -0.15, 0.22, hd * 0.2, 0.15, 0.24, hd * 0.2 + 0.1);
      for (let i = 0; i < 5; i++) SPH(g, mat('#4f7a3a', { roughness: 0.95 }, 'high'), -hw * 0.8 + i * hw * 0.4, 0.2, hd * 0.8, 0.14, 1.2, 1, 1);
    }
  });
})();
