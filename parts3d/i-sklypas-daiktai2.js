/* ================= VISKAS NAMUOSE – SKLYPAS, 2 dalis (agentas L): ≥ 10 variantų kiekvienam tipui, 3 kainos lygiai, stiliai, FABLE modelių delegavimas =================
 * Variantas = [pavadinimas, spalva, antra spalva, stilius]; pirmi 6 – FABLE (docs/VISKAS-NAMUOSE.md), toliau – papildomi (kitokia forma: apvalus / begalybės kraštas,
 * bioklimatinė / stiklinė pergola, L formos / sala, kupolinis šiltnamis …). Spalvos unikalios – stilius atpažįstamas pagal spalvą (it.color).
 * Kainos lygiai: N.ITEMS[cat] (optimalus), cat+'-e' (ekonominis), cat+'-p' (premium) – kainyno kodai NAM-…-E/O/P iš N.FableData (kai įkelta). */
(function () {
  const N = window.N = window.N || {}, T = window.THREE;
  if (!N || !T || !N.SkDaiktai) return;
  const SK = N.SkDaiktai, { mat, B, CY, SPH, lighten, WATER, col2 } = SK.kit, FX = SK.FX, G = N.G, BASE = Object.assign({}, SK.FX);
  const LATHE = (g, m, pts, seg) => { const me = new T.Mesh(new T.LatheGeometry(pts.map((q) => new T.Vector2(q[0], q[1])), seg || 40), m); me.castShadow = me.receiveShadow = true; g.add(me); return me; };
  const DISC = (g, m, r, y, seg) => { const me = new T.Mesh(new T.CircleGeometry(r, seg || 40), m); me.rotation.x = -Math.PI / 2; me.position.y = y; me.receiveShadow = true; g.add(me); return me; };
  const ROT = (me, x, y, z) => { me.rotation.set(x || 0, y || 0, z || 0); return me; };

  /* ---------- papildomi variantai ---------- */
  const EXTRA = {
    'sk-baseinas': [['Apvalus, žydras', '#4fb3d8', null, 1], ['Apvalus, baltas', '#e3f4f8', null, 1], ['Begalybės kraštas, žydras', '#4db5dc', null, 2], ['Begalybės kraštas, juodas', '#1e3d48', null, 2], ['Natūralus akmuo, smėlio', '#a9d4c6', '#6b6258', 3], ['Natūralus akmuo, pilkas', '#76a3b0', '#4d4f52', 3]],
    'sk-pergola': [['Bioklimatinė, antracitas', '#3b3e42', null, 1], ['Bioklimatinė, balta', '#f3f3f0', null, 1], ['Stiklinis stogas, juoda', '#1d1e20', null, 2], ['Stiklinis stogas, medis', '#b98553', null, 2], ['Pavėsinė, termo mediena', '#6e4627', null, 3], ['Pavėsinė, balta', '#f1f1ee', null, 3]],
    'sk-virtuve': [['L formos, betonas', '#a4a4a0', '#b9bdc2', 1], ['L formos, juoda su medžiu', '#202123', '#a8733f', 1], ['Sala su baro kėdėmis, balta', '#eeece7', '#8c8579', 2], ['Sala su baro kėdėmis, antracitas', '#34383c', '#b9bdc2', 2], ['Su pica krosnimi, klinkeris', '#9d4b36', '#3a3d41', 3], ['Su pica krosnimi, akmuo', '#8d867a', '#b9bdc2', 3]],
    'sk-ev': [['Sieninė, balta', '#f3f3f0', null, 1], ['Sieninė, juoda', '#1d1d1f', null, 1], ['Dviguba, antracitas', '#3b3e42', null, 2], ['Dviguba, balta', '#f1f1ee', null, 2], ['Su stogeliu, juoda', '#1c1c1e', null, 3], ['Su stogeliu, sidabrinė', '#babec3', null, 3]],
    'sk-kubilas': [['Kvadratinis, termo mediena', '#7b4f2f', '#2b2b2b', 1], ['Kvadratinis, juodas WPC', '#242527', '#b9bdc2', 1], ['Kvadratinis, pilkas WPC', '#787a7d', '#f1f1ee', 1], ['Ofuro, kedras', '#a85c37', '#2b2b2b', 2], ['Ofuro, eglė', '#dabb8b', '#2b2b2b', 2], ['Ofuro, juodas', '#212224', '#b9bdc2', 2]],
    'sk-lauzaviete': [['Dujų stalas, betonas', '#a4a4a0', null, 1], ['Dujų stalas, juodas', '#202123', null, 1], ['Čimineja, corten', '#8b4c2b', null, 2], ['Čimineja, juoda', '#1e1f21', null, 2], ['Žiedas su suoliukais, akmuo', '#8d867a', null, 3], ['Žiedas su suoliukais, klinkeris', '#9d4b36', null, 3]],
    'sk-siltnamis': [['Pristatomas, aliuminis', '#bbbfc4', null, 1], ['Pristatomas, juodas', '#1d1e20', null, 1], ['Kupolas, baltas', '#f3f3f0', null, 2], ['Kupolas, žalias', '#305c42', null, 2], ['Oranžerija, plyta', '#9d4b36', null, 3], ['Oranžerija, balta', '#f1efe9', null, 3]],
    'sk-aikstele': [['Bokštas su siena, žalia', '#c9a06b', '#4f9b56', 1], ['Bokštas su siena, mėlyna', '#c9a06b', '#3c80c5', 1], ['Smėlio dėžė su sūpuokle, raudona', '#c9a06b', '#c5453b', 2], ['Smėlio dėžė su sūpuokle, geltona', '#c9a06b', '#e3ba3c', 2], ['Lipimo siena, mėtinė', '#9ba4a0', '#76cdb4', 3], ['Lipimo siena, oranžinė', '#c9a06b', '#e8892f', 3]],
    'sk-robotas': [['Su garažėliu, pilka', '#7a7c80', '#b98452', 1], ['Su garažėliu, juoda', '#1d1d1f', '#6e4526', 1], ['Mėlyna', '#2f6db1', null, 0], ['Geltona', '#e6b82c', null, 0], ['Sidabrinė', '#b7bbc0', null, 0], ['Rožinė', '#d9658b', null, 0]]
  };
  const VAR = {};
  SK.TYPES.forEach((t) => { VAR[t.cat] = ((SK.FABLE[t.fable] || {}).v || []).map((v) => [v[0], v[1].toLowerCase(), v[2] ? v[2].toLowerCase() : null, 0]).concat((EXTRA[t.cat] || []).map((v) => [v[0], v[1], v[2], v[3]])); });
  // spalvos unikalios (stilius / antra spalva atpažįstami pagal it.color): pasikartojanti spalva pastumiama per 1 žingsnį
  Object.keys(VAR).forEach((cat) => { const seen = new Set(); VAR[cat].forEach((v) => { let h = v[1], k = 0; while (seen.has(h)) { k++; const n = parseInt(v[1].slice(1), 16) + k; h = '#' + (n & 0xffffff).toString(16).padStart(6, '0'); } v[1] = h; seen.add(h); }); });
  const variantOf = (cat, c) => (VAR[cat] || []).find((v) => v[1] === String(c).toLowerCase()) || [null, c, null, 0];

  /* ---------- stiliuoti modeliai ---------- */
  const ST = {};
  ST['sk-baseinas'] = (g, w, d, h, c, v) => {
    const st = v[3], c2 = v[2] || lighten(c, -0.4), hw = w / 2, hd = d / 2, H = h, cl = mat('#a9a69f', { roughness: 0.9 }), rim = mat(st === 3 ? (v[2] || '#6b6258') : '#d8d4cb', { roughness: 0.85 });
    if (st === 1) { // apvalus
      const r = Math.min(w, d) / 2;
      CY(g, cl, 0, 0, 0, r, H - 0.1, 44);
      LATHE(g, rim, [[r - 0.32, H - 0.1], [r - 0.32, H], [r + 0.02, H], [r + 0.02, H - 0.1]], 44);
      DISC(g, mat(lighten(c, -0.35), { roughness: 0.5 }), r - 0.32, H - 0.098, 44); DISC(g, WATER(c), r - 0.32, H - 0.07, 44);
      const ch = mat('#c7cbd0', { roughness: 0.2, metalness: 0.9 }, 'med'); for (const sz of [-0.2, 0.2]) CY(g, ch, r - 0.15, H, sz, 0.018, 0.5, 8);
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; CY(g, mat('#f6f0de', { glow: '#9fe3ff' }, 'high'), Math.cos(a) * (r - 0.4), H - 0.11, Math.sin(a) * (r - 0.4), 0.07, 0.015, 14); }
    } else if (st === 2) { // begalybės kraštas: priekyje (+z) apvado nėra, žemesnis latakas
      const rw = 0.32;
      B(g, cl, -hw, 0, -hd, hw, H - 0.1, hd); B(g, rim, -hw - 0.02, H - 0.1, -hd - 0.02, hw + 0.02, H, -hd + rw); B(g, rim, -hw - 0.02, H - 0.1, -hd + rw, -hw + rw, H, hd); B(g, rim, hw - rw, H - 0.1, -hd + rw, hw + 0.02, H, hd);
      const iw = w - 2 * rw;
      B(g, mat(lighten(c, -0.35), { roughness: 0.5 }), -iw / 2, H - 0.12, -hd + rw, iw / 2, H - 0.1, hd);
      const wp = new T.Mesh(new T.PlaneGeometry(iw, d - rw - 0.05), WATER(c)); wp.rotation.x = -Math.PI / 2; wp.position.set(0, H - 0.07, (-hd + rw + hd - 0.05) / 2 - 0.0); g.add(wp);
      B(g, mat('#2c2f33', { roughness: 0.6 }), -iw / 2, H - 0.34, hd, iw / 2, H - 0.3, hd + 0.35); // latakas
      B(g, mat('#2c2f33', { roughness: 0.6 }), -iw / 2, H - 0.34, hd + 0.31, iw / 2, H - 0.12, hd + 0.35);
      B(g, mat('#e6e4de', { roughness: 0.7 }, 'med'), -hw - 0.02, H - 0.1, hd - 0.02, hw + 0.02, H - 0.02, hd + 0.04);
      for (const sx of [-1, 0, 1]) CY(g, mat('#f6f0de', { glow: '#9fe3ff' }, 'high'), sx * iw * 0.3, H - 0.11, -hd + rw + 0.05, 0.07, 0.015, 14);
    } else { // natūralus akmuo: tamsus apvadas, plati laiptų zona, krioklys
      const rw = 0.42, iw = w - 2 * rw, id = d - 2 * rw;
      B(g, cl, -hw, 0, -hd, hw, H - 0.1, hd);
      B(g, rim, -hw - 0.03, H - 0.1, -hd - 0.03, hw + 0.03, H, -hd + rw); B(g, rim, -hw - 0.03, H - 0.1, hd - rw, hw + 0.03, H, hd + 0.03); B(g, rim, -hw - 0.03, H - 0.1, -hd + rw, -hw + rw, H, hd - rw); B(g, rim, hw - rw, H - 0.1, -hd + rw, hw + 0.03, H, hd - rw);
      B(g, mat(c2, { roughness: 0.7 }), -iw / 2, H - 0.12, -id / 2, iw / 2, H - 0.1, id / 2);
      const wp = new T.Mesh(new T.PlaneGeometry(iw, id), WATER(c)); wp.rotation.x = -Math.PI / 2; wp.position.y = H - 0.07; g.add(wp);
      B(g, rim, -iw / 2, H - 0.12, id / 2 - 1.0, -iw / 2 + 1.2, H - 0.05, id / 2); // platūs laiptai
      B(g, rim, iw / 2 - 1.0, H, -id / 2 - 0.1, iw / 2 - 0.2, H + 0.35, -id / 2 + 0.3, 'med'); // krioklio sienelė
      B(g, WATER(c, 'med'), iw / 2 - 0.9, H + 0.3, -id / 2 + 0.3, iw / 2 - 0.3, H + 0.34, -id / 2 + 0.34);
      for (let i = 0; i < 9; i++) SPH(g, mat('#6f6a60', { roughness: 0.95 }, 'high'), -hw + 0.6 + i * (w - 1.2) / 8, H + 0.04, hd - 0.14, 0.17, 1.3, 0.6, 0.8);
    }
  };
  ST['sk-pergola'] = (g, w, d, h, c, v) => {
    const st = v[3], hw = w / 2, hd = d / 2, m = mat(c, { roughness: 0.5, metalness: 0.3 }), p = 0.07;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, m, sx * (hw - 0.08) - p, 0, sz * (hd - 0.08) - p, sx * (hw - 0.08) + p, h, sz * (hd - 0.08) + p);
    for (const sz of [-1, 1]) B(g, m, -hw, h - 0.24, sz * (hd - 0.08) - 0.05, hw, h, sz * (hd - 0.08) + 0.05);
    for (const sx of [-1, 1]) B(g, m, sx * (hw - 0.08) - 0.05, h - 0.2, -hd, sx * (hw - 0.08) + 0.05, h - 0.02, hd);
    if (st === 1) { // bioklimatinė: pasukamos lamelės
      const n = Math.max(8, Math.round(d / 0.2));
      for (let i = 0; i < n; i++) { const z = -hd + 0.1 + ((d - 0.2) * i) / (n - 1), bl = B(g, mat(lighten(c, 0.05), { roughness: 0.4, metalness: 0.4 }), -hw + 0.08, -0.01, -0.085, hw - 0.08, 0.01, 0.085); bl.position.set(0, h - 0.1, z); bl.rotation.x = 0.55; }
      B(g, mat('#fff4dc', { glow: '#ffd9a0' }, 'med'), -hw + 0.4, h - 0.26, hd - 0.1, hw - 0.4, h - 0.245, hd - 0.08);
    } else if (st === 2) { // stiklinis stogas
      const gl = mat('#cfe8ee', { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.32 });
      B(g, gl, -hw + 0.05, h - 0.12, -hd + 0.05, hw - 0.05, h - 0.1, hd - 0.05);
      const n = Math.max(3, Math.round(w / 0.9)); for (let i = 0; i <= n; i++) { const x = -hw + 0.05 + ((w - 0.1) * i) / n; B(g, m, x - 0.02, h - 0.14, -hd + 0.05, x + 0.02, h - 0.08, hd - 0.05); }
      B(g, mat('#fff4dc', { glow: '#ffd9a0' }, 'med'), -hw + 0.4, h - 0.26, -hd + 0.1, hw - 0.4, h - 0.245, -hd + 0.12);
    } else { // pavėsinė su dvišlaičiu stogu
      const rise = 0.7, ang = Math.atan2(rise, hd);
      for (const sz of [-1, 1]) { const rf = B(g, mat(lighten(c, -0.15), { roughness: 0.75 }), -hw - 0.2, -0.025, 0, hw + 0.2, 0.025, Math.hypot(hd + 0.2, rise)); rf.position.set(0, h + rise / 2 - 0.05, sz * (hd / 2 + 0.05)); rf.rotation.x = sz * ang; }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const br = B(g, m, -0.03, 0, -0.03, 0.03, 0.5, 0.03); br.position.set(sx * (hw - 0.08 - 0.22), h - 0.4, sz * (hd - 0.08)); br.rotation.z = sx * 0.75; }
      B(g, mat(c, { roughness: 0.6 }), -0.04, h, -hd, 0.04, h + rise - 0.03, hd);
      B(g, mat('#6b4a2b', { roughness: 0.8 }, 'med'), -hw + 0.25, 0.42, -hd + 0.15, hw - 0.25, 0.46, -hd + 0.55); // suolas
      B(g, mat('#6b4a2b', { roughness: 0.8 }, 'med'), -hw + 0.25, 0, -hd + 0.2, -hw + 0.3, 0.42, -hd + 0.5); B(g, mat('#6b4a2b', { roughness: 0.8 }, 'med'), hw - 0.3, 0, -hd + 0.2, hw - 0.25, 0.42, -hd + 0.5);
    }
  };
  ST['sk-virtuve'] = (g, w, d, h, c, v) => {
    const st = v[3], c2 = v[2] || '#b9bdc2', body = mat(c, { roughness: 0.75 }), top = mat(c2, { roughness: 0.35, metalness: 0.4 }), dk = mat('#26282b', { roughness: 0.5, metalness: 0.4 });
    const hw = w / 2, hd = d / 2, bh = h - 0.05, ch = mat('#c7cbd0', { roughness: 0.25, metalness: 0.9 }, 'med');
    if (st === 1) { // L forma: pagrindinė linija + šoninis sparnas
      B(g, body, -hw, 0.08, -hd, hw, bh, hd); B(g, top, -hw - 0.02, bh, -hd - 0.03, hw + 0.02, h, hd + 0.03);
      const lw = 0.75, lz = 1.4; B(g, body, hw - lw, 0.08, hd, hw, bh, hd + lz); B(g, top, hw - lw - 0.02, bh, hd - 0.03, hw + 0.03, h, hd + lz + 0.03);
      B(g, dk, -0.3, h, -hd + 0.06, 0.5, h + 0.03, hd - 0.06); B(g, mat('#8d9195', { roughness: 0.25, metalness: 0.9 }), hw - lw + 0.12, h - 0.002, hd + 0.3, hw - 0.12, h + 0.002, hd + 1.1);
      CY(g, ch, hw - lw / 2, h, hd + 0.2, 0.012, 0.25, 8);
      B(g, mat('#ff7a2a', { glow: '#ff6a1a' }, 'high'), -0.2, h + 0.005, -hd + 0.1, 0.4, h + 0.02, hd - 0.12);
    } else if (st === 2) { // sala su baro kėdėmis
      const iw = Math.min(w, 2.2), id = 0.95; B(g, body, -iw / 2, 0.08, -id / 2, iw / 2, bh, id / 2); B(g, top, -iw / 2 - 0.05, bh, -id / 2 - 0.1, iw / 2 + 0.05, h, id / 2 + 0.25);
      B(g, dk, -0.45, h, -id / 2 + 0.1, 0.45, h + 0.03, id / 2 - 0.12);
      for (let i = 0; i < 3; i++) { const x = -0.6 + i * 0.6; CY(g, ch, x, 0, id / 2 + 0.55, 0.015, 0.65, 8); CY(g, mat('#2b2d30', { roughness: 0.6 }, 'med'), x, 0.65, id / 2 + 0.55, 0.19, 0.06, 16); CY(g, ch, x, 0, id / 2 + 0.55, 0.18, 0.015, 16); }
      B(g, mat('#2b2d30', { roughness: 0.5 }), -iw / 2, 0, -id / 2, iw / 2, 0.08, id / 2);
      B(g, mat(c2, { roughness: 0.4, metalness: 0.4 }, 'high'), -0.5, h + 0.5, -id / 2 + 0.02, 0.5, h + 0.56, -id / 2 + 0.3); // gartraukio plokštė
    } else { // pica krosnis (kupolas) ir kepsninė
      B(g, body, -hw, 0.08, -hd, hw * 0.1, bh, hd); B(g, top, -hw - 0.02, bh, -hd - 0.03, hw * 0.1 + 0.02, h, hd + 0.03);
      const ox = hw * 0.55; B(g, body, ox - 0.65, 0, -hd, ox + 0.65, 0.95, hd); B(g, top, ox - 0.7, 0.95, -hd - 0.03, ox + 0.7, 1.0, hd + 0.03);
      const dome = SPH(g, mat(c, { roughness: 0.85 }), ox, 1.0, 0, 0.55, 1, 0.75, 0.8); dome.scale.set(1.15, 0.8, 0.9);
      B(g, dk, ox - 0.2, 1.1, hd * 0.55, ox + 0.2, 1.42, hd * 0.55 + 0.03);
      CY(g, mat('#3a3d41', { roughness: 0.7 }), ox, 1.45, -hd * 0.2, 0.09, 0.7, 12);
      B(g, dk, -0.8, h, -hd + 0.06, -0.1, h + 0.03, hd - 0.06);
      B(g, mat('#ff7a2a', { glow: '#ff6a1a' }, 'high'), ox - 0.15, 1.12, hd * 0.55 - 0.02, ox + 0.15, 1.3, hd * 0.55 + 0.01);
    }
  };
  ST['sk-ev'] = (g, w, d, h, c, v) => {
    const st = v[3], body = mat(c, { roughness: 0.4, metalness: 0.2 }), dark = mat('#17191c', { roughness: 0.2, metalness: 0.5 });
    if (st === 1) { // sieninė dėžutė ant lentos
      B(g, mat('#6b4a2b', { roughness: 0.85 }), -0.2, 0.2, -0.04, 0.2, 1.2, 0.0); B(g, body, -0.14, 0.5, 0, 0.14, 0.95, 0.12); B(g, dark, -0.1, 0.72, 0.118, 0.1, 0.9, 0.124);
      CY(g, mat('#e8e8e8', { glow: '#5dff8a' }), 0, 0.93, 0.125, 0.012, 0.005, 10).rotation.x = Math.PI / 2; CY(g, mat('#1a1b1d', { roughness: 0.6 }, 'med'), 0.17, 0.4, 0.04, 0.014, 0.35, 8);
    } else if (st === 2) { // dviguba kolonėlė
      B(g, mat('#555a60', { roughness: 0.8 }), -0.4, 0, -0.2, 0.4, 0.04, 0.2); B(g, body, -0.3, 0.04, -0.08, 0.3, 1.25, 0.08); B(g, dark, -0.26, 0.85, 0.078, -0.04, 1.15, 0.084); B(g, dark, 0.04, 0.85, 0.078, 0.26, 1.15, 0.084);
      for (const sx of [-1, 1]) CY(g, mat('#e8e8e8', { glow: '#5dff8a' }), sx * 0.15, 1.18, 0.085, 0.012, 0.005, 10).rotation.x = Math.PI / 2;
      for (const sx of [-1, 1]) CY(g, mat('#1a1b1d', { roughness: 0.6 }, 'med'), sx * 0.32, 0.3, 0.04, 0.014, 0.5, 8);
    } else { // su stogeliu (saulės): stogelis ant dviejų stulpų
      B(g, mat('#555a60', { roughness: 0.8 }), -0.2, 0, -0.17, 0.2, 0.04, 0.17); B(g, body, -0.125, 0.04, -0.075, 0.125, 1.0, 0.075); B(g, dark, -0.1, 0.62, 0.073, 0.1, 0.9, 0.078);
      B(g, mat('#1c2630', { roughness: 0.2, metalness: 0.6 }), -0.7, 1.95, -0.7, 0.7, 1.99, 0.7); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, mat('#33373b', { roughness: 0.6 }), sx * 0.66 - 0.025, 0, sz * 0.66 - 0.025, sx * 0.66 + 0.025, 1.95, sz * 0.66 + 0.025);
      CY(g, mat('#e8e8e8', { glow: '#5dff8a' }), 0, 0.93, 0.08, 0.012, 0.005, 10).rotation.x = Math.PI / 2;
    }
  };
  ST['sk-kubilas'] = (g, w, d, h, c, v) => {
    const st = v[3], c2 = v[2] || '#2b2b2b', wood = mat(c, { roughness: 0.65 }), water = mat('#4fb3d9', { roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.85 });
    if (st === 1) { // kvadratinis
      const hw = w / 2, hd = d / 2;
      B(g, wood, -hw, 0, -hd, hw, h, hd); B(g, mat(lighten(c, 0.12), { roughness: 0.6 }), -hw - 0.02, h - 0.06, -hd - 0.02, hw + 0.02, h, hd + 0.02);
      B(g, water, -hw + 0.12, h - 0.1, -hd + 0.12, hw - 0.12, h - 0.06, hd - 0.12);
      B(g, mat('#2b2d30', { roughness: 0.6 }, 'med'), -0.3, 0.1, hd - 0.02, 0.3, 0.6, hd + 0.03); B(g, mat(c, { roughness: 0.65 }, 'med'), -0.4, 0, hd, 0.4, 0.3, hd + 0.4);
      B(g, mat('#f6f0de', { glow: '#ffd7a0' }, 'high'), -0.3, h - 0.16, -0.3, 0.3, h - 0.15, 0.3);
    } else { // ofuro: aukštas siauras apvalus
      const r = Math.min(w, d) / 2 * 0.78, H = h * 1.05;
      CY(g, wood, 0, 0, 0, r, H, 32); for (let i = 0; i < 3; i++) CY(g, mat(c2, { roughness: 0.4, metalness: 0.6 }), 0, 0.15 + i * 0.35, 0, r + 0.008, 0.03, 32);
      CY(g, water, 0, H - 0.12, 0, r - 0.06, 0.02, 28); CY(g, mat(lighten(c, 0.12), { roughness: 0.6 }), 0, H - 0.05, 0, r + 0.02, 0.05, 32, r - 0.05);
      B(g, wood, -0.3, 0, r + 0.0, 0.3, 0.35, r + 0.35); B(g, wood, -0.3, 0.35, r + 0.0, 0.3, 0.7, r + 0.0 + 0.03, 'med');
      CY(g, mat('#2b2d30', { roughness: 0.6 }, 'med'), r * 0.5, 0, r * 0.7, 0.1, 0.6, 10); // krosnelė
      CY(g, mat('#f6f0de', { glow: '#ffd7a0' }, 'high'), 0, H - 0.16, 0, r - 0.2, 0.01, 20);
    }
  };
  ST['sk-lauzaviete'] = (g, w, d, h, c, v) => {
    const st = v[3], hw = w / 2, hd = d / 2;
    if (st === 1) { // dujų ugnies stalas
      const m = mat(c, { roughness: 0.7 }), sx = Math.min(w, 1.2) / 2, sz = Math.min(d, 0.8) / 2;
      B(g, m, -sx, 0, -sz, sx, 0.55, sz); B(g, mat('#2b2d30', { roughness: 0.6 }), -sx + 0.08, 0.55, -sz + 0.08, sx - 0.08, 0.58, sz - 0.08);
      B(g, mat('#6f6a60', { roughness: 0.95 }), -sx + 0.12, 0.58, -sz + 0.12, sx - 0.12, 0.62, sz - 0.12);
      B(g, mat('#ff8a2c', { glow: '#ff7a1a' }), -sx + 0.15, 0.62, -0.03, sx - 0.15, 0.7, 0.03); B(g, mat('#ffd24a', { glow: '#ffc040' }, 'med'), -sx + 0.3, 0.62, -0.015, sx - 0.3, 0.76, 0.015);
      for (const px of [-1, 1]) B(g, mat('#2b2d30', { roughness: 0.6 }, 'high'), px * (sx + 0.15) - 0.15, 0, -0.2, px * (sx + 0.15) + 0.15, 0.4, 0.2);
    } else if (st === 2) { // čimineja
      const m = mat(c, { roughness: /8b4c2b/i.test(c) ? 0.85 : 0.5, metalness: 0.5 });
      SPH(g, m, 0, 0.55, 0, 0.42, 1, 1.1, 1); CY(g, m, 0, 0.9, 0, 0.12, 0.8, 16, 0.09); B(g, mat('#141414', {}), -0.17, 0.4, 0.34, 0.17, 0.6, 0.4);
      for (const sx of [-1, 1]) B(g, m, sx * 0.22 - 0.03, 0, -0.03, sx * 0.22 + 0.03, 0.2, 0.03).rotation.z = sx * 0.3;
      if (N.SkDaiktai.plant) N.SkDaiktai.plant.flame(g, 0, 0.36, 0.32, 0.55); else SPH(g, mat('#ff8a2c', { glow: '#ff7a1a' }), 0, 0.5, 0.32, 0.1, 1, 1.4, 0.5);
      CY(g, mat('#4a3626', { roughness: 0.9 }, 'med'), 0.5, 0, 0.4, 0.08, 0.3, 8);
    } else { // žiedas su suoliukais
      const r = Math.min(w, d) / 2 * 0.55, m = mat(c, { roughness: 0.9 });
      LATHE(g, m, [[r - 0.12, 0], [r - 0.12, 0.38], [r + 0.1, 0.38], [r + 0.1, 0]], 28); CY(g, mat('#141414', {}), 0, 0.33, 0, r - 0.13, 0.04, 22);
      if (N.SkDaiktai.plant) N.SkDaiktai.plant.flame(g, 0, 0.36, 0, 1.0); else { SPH(g, mat('#ff8a2c', { glow: '#ff7a1a' }), 0, 0.5, 0, 0.14, 1, 1.5, 1); SPH(g, mat('#ffd24a', { glow: '#ffc040' }, 'med'), 0, 0.56, 0, 0.07, 1, 1.7, 1); }
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.7, bx = Math.cos(a) * (r + 0.85), bz = Math.sin(a) * (r + 0.85); const bn = B(g, mat('#a77a50', { roughness: 0.8 }, 'med'), -0.55, 0.4, -0.15, 0.55, 0.45, 0.15); bn.position.set(bx, 0.425, bz); bn.rotation.y = -a + Math.PI / 2; for (const sx of [-1, 1]) { const lg = B(g, mat(c, { roughness: 0.9 }, 'med'), -0.05, 0, -0.12, 0.05, 0.4, 0.12); lg.position.set(bx + Math.cos(a + Math.PI / 2) * sx * 0.4, 0.2, bz + Math.sin(a + Math.PI / 2) * sx * 0.4); lg.rotation.y = -a + Math.PI / 2; } }
    }
  };
  ST['sk-siltnamis'] = (g, w, d, h, c, v) => {
    const st = v[3], hw = w / 2, hd = d / 2, fr = mat(c, { roughness: 0.5, metalness: 0.3 }), gl = mat('#cfe8ee', { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.28 });
    if (st === 1) { // pristatomas prie sienos (užpakalinė siena – už)
      const hb = h, lo = h * 0.55;
      B(g, mat('#8a8780', { roughness: 0.95 }), -hw, 0, -hd, hw, 0.12, hd);
      B(g, gl, -hw, 0.12, hd - 0.004, hw, lo, hd + 0.004); B(g, gl, -hw - 0.004, 0.12, -hd, -hw + 0.004, lo + (hb - lo) / 2, hd); B(g, gl, hw - 0.004, 0.12, -hd, hw + 0.004, lo + (hb - lo) / 2, hd);
      const slope = B(g, gl, -hw, -0.005, 0, hw, 0.005, Math.hypot(d, hb - lo)); slope.position.set(0, (hb + lo) / 2, 0); slope.rotation.x = Math.atan2(hb - lo, d) * -1 * -1 * -1;
      B(g, fr, -hw, 0.12, -hd, hw, hb, -hd + 0.04); // atrama į sieną
      for (const sx of [-1, 1]) B(g, fr, sx * hw - 0.025, 0.12, hd - 0.025, sx * hw + 0.025, lo, hd + 0.025);
      B(g, mat('#6b4a2b', { roughness: 0.85 }, 'med'), -hw + 0.1, 0.12, -hd + 0.2, hw - 0.1, 0.3, -hd + 0.7); B(g, mat('#3a2a1c', { roughness: 1 }, 'med'), -hw + 0.12, 0.3, -hd + 0.22, hw - 0.12, 0.33, -hd + 0.68);
      for (let i = 0; i < 6; i++) SPH(g, mat('#5f9a3c', { roughness: 0.95 }, 'high'), -hw + 0.4 + i * (w - 0.8) / 5, 0.5, -hd + 0.45, 0.16, 1, 1.15, 1);
    } else if (st === 2) { // kupolas
      const r = Math.min(w, d) / 2;
      B(g, mat('#8a8780', { roughness: 0.95 }), -r, 0, -r, r, 0.12, r);
      const dome = new T.Mesh(new T.SphereGeometry(r, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), gl); dome.position.y = 0.12; dome.scale.y = h / r * 0.9; g.add(dome);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI; const rib = new T.Mesh(new T.TorusGeometry(r, 0.012, 6, 24, Math.PI), fr); rib.rotation.set(0, a, 0); rib.position.y = 0.12; rib.scale.y = h / r * 0.9; g.add(rib); }
      CY(g, fr, 0, 0.12, 0, r * 0.99, 0.02, 24); B(g, mat('#6b4a2b', { roughness: 0.85 }, 'med'), -r * 0.6, 0.12, -r * 0.2, r * 0.6, 0.35, r * 0.2);
      for (let i = 0; i < 5; i++) SPH(g, mat('#5f9a3c', { roughness: 0.95 }, 'high'), -r * 0.5 + i * r * 0.25, 0.5, 0, 0.15, 1, 1.15, 1);
    } else { // oranžerija su plytų pamatu ir stogeliu
      const bw = 0.55;
      B(g, mat(c, { roughness: 0.9 }), -hw, 0, -hd, hw, bw, hd);
      B(g, gl, -hw + 0.02, bw, -hd + 0.02, hw - 0.02, h * 0.68, hd - 0.02);
      for (const sx of [-1, 1]) { const rf = B(g, gl, -0.01, -Math.hypot(hw, h * 0.32) / 2, -hd, 0.01, Math.hypot(hw, h * 0.32) / 2, hd); rf.position.set(sx * hw / 2, h * 0.68 + h * 0.16, 0); rf.rotation.z = sx * Math.atan2(hw, h * 0.32); }
      B(g, mat('#f1efe9', { roughness: 0.5 }), -hw, h * 0.68 - 0.02, -hd, hw, h * 0.68 + 0.02, hd);
      for (let i = 0; i <= 4; i++) { const z = -hd + (d * i) / 4; B(g, mat('#f1efe9', { roughness: 0.5 }, 'med'), -hw, bw, z - 0.02, hw, h * 0.68, z + 0.02); }
      B(g, mat('#6b4a2b', { roughness: 0.85 }, 'med'), -hw + 0.1, bw, -hd + 0.2, hw - 0.1, bw + 0.08, -hd + 0.7);
    }
  };
  ST['sk-aikstele'] = (g, w, d, h, c, v) => {
    const st = v[3], c2 = v[2] || '#4E9A55', wood = mat(c, { roughness: 0.75 }), acc = mat(c2, { roughness: 0.5 }), hw = w / 2, hd = d / 2;
    if (st === 1) { // bokštas su čiuožykla ir lipimo siena
      const tx = -hw + 0.8, th = 1.5;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, wood, tx + sx * 0.7 - 0.05, 0, sz * 0.7 - 0.05, tx + sx * 0.7 + 0.05, th + 1.0, sz * 0.7 + 0.05);
      B(g, wood, tx - 0.75, th - 0.04, -0.75, tx + 0.75, th, 0.75); B(g, acc, tx - 0.9, th + 1.0, -0.9, tx + 0.9, th + 1.05, 0.9);
      const L = Math.hypot(2.0, th), sl = B(g, acc, -L / 2, -0.025, -0.28, L / 2, 0.025, 0.28); sl.position.set(tx + 0.75 + 1.0, th / 2, 0); sl.rotation.z = -Math.atan2(th, 2.0);
      for (let i = 0; i < 5; i++) B(g, mat('#e8892f', { roughness: 0.6 }, 'med'), tx - 0.78 - 0.07, 0.2 + i * 0.27, -0.3 + (i % 2) * 0.35, tx - 0.7, 0.3 + i * 0.27, -0.12 + (i % 2) * 0.35);
      const ladder = B(g, wood, -0.4, -0.03, -0.35, 0.4, 0.03, 0.35); ladder.position.set(tx - 0.78 - 0.5, th / 2, 0); ladder.rotation.z = Math.atan2(th, 1.0);
      B(g, mat('#2f2f33', { roughness: 0.95 }, 'high'), tx - 1.6, 0.003, -1.3, tx + 3.4, 0.013, 1.3);
    } else if (st === 2) { // smėlio dėžė + supamieji žirgeliai + sūpuoklė
      B(g, mat('#d8c28a', { roughness: 1 }), -hw + 0.2, 0.02, -0.9, -hw + 2.2, 0.18, 0.9); for (const [x0, z0, x1, z1] of [[-hw + 0.2, -0.92, -hw + 2.2, -0.9], [-hw + 0.2, 0.9, -hw + 2.2, 0.92]]) B(g, wood, x0, 0, z0, x1, 0.22, z1); for (const x of [-hw + 0.18, -hw + 2.2]) B(g, wood, x, 0, -0.92, x + 0.02, 0.22, 0.92);
      for (let i = 0; i < 2; i++) { const px = 0.2 + i * 0.8; B(g, mat('#2b2d30', { roughness: 0.6 }), px - 0.01, 0, -0.31, px + 0.01, 0.35, -0.29); const ho = B(g, acc, -0.3, 0.38, -0.08, 0.3, 0.7, 0.08); ho.position.set(px, 0, -0.3 + 0.3); B(g, mat('#cfcfcf', { metalness: 0.9, roughness: 0.3 }), px - 0.15, 0.05, -0.15, px + 0.15, 0.08, 0.5); }
      const sx0 = hw - 1.2; for (const sz of [-1, 1]) for (const dx of [-0.4, 0.4]) { const l = B(g, wood, -0.05, 0, -0.05, 0.05, h * 0.85, 0.05); l.position.set(sx0 + dx * 1.2, h * 0.425, sz * 0.8); l.rotation.z = -dx * 0.5; }
      B(g, wood, sx0 - 1.0, h * 0.85 - 0.05, -0.85, sx0 + 1.0, h * 0.85 + 0.05, 0.85); for (const dz of [-0.35, 0.35]) { B(g, mat('#2b2d30'), sx0 - 0.005, 0.75, dz - 0.005, sx0 + 0.005, h * 0.85, dz + 0.005); B(g, acc, sx0 - 0.2, 0.6, dz - 0.1, sx0 + 0.2, 0.65, dz + 0.1); }
      CY(g, mat(c2, { roughness: 0.5 }, 'high'), -hw + 1.2, 0.18, 0, 0.09, 0.14, 12, 0.07);
    } else { // lipimo siena ir tinklas
      const wx = -hw + 0.3, wh = 2.3;
      B(g, wood, wx - 0.05, 0, -1.3, wx + 0.05, wh, 1.3); B(g, wood, wx - 0.05, wh - 0.05, -1.3, wx + 1.4, wh + 0.05, -1.2); B(g, wood, wx - 0.05, wh - 0.05, 1.2, wx + 1.4, wh + 0.05, 1.3);
      B(g, mat(c, { roughness: 0.9 }), wx + 0.05, 0.1, -1.2, wx + 0.12, wh - 0.05, 1.2);
      for (let i = 0; i < 28; i++) { const q = B(g, acc, 0, 0, 0, 0.1, 0.07, 0.12); q.position.set(wx + 0.17, 0.3 + (i % 7) * 0.3, -1.0 + Math.floor(i / 7) * 0.62 + ((i * 37) % 7) * 0.05); }
      const rp = B(g, mat('#c9a06b', { roughness: 0.9 }, 'med'), 0, 0, 0, 0.05, wh - 0.1, 0.05); rp.position.set(wx + 1.0, (wh - 0.1) / 2, 0.2);
      for (let i = 0; i < 5; i++) B(g, mat('#c9a06b', { roughness: 0.9 }, 'med'), wx + 0.97, 0.3 + i * 0.4, 0.15, wx + 1.03, 0.34 + i * 0.4, 0.25);
      B(g, mat('#2f2f33', { roughness: 0.95 }, 'high'), wx - 0.5, 0.003, -1.7, wx + 3.0, 0.013, 1.7);
      B(g, mat('#e8892f', { roughness: 0.6 }, 'high'), wx + 1.4, 0.8, -0.8, wx + 1.7, 0.9, 0.8);
    }
  };
  ST['sk-robotas'] = (g, w, d, h, c, v) => {
    // garažėlis (stogelis) virš stotelės ir roboto
    const wood = mat(v[2] || '#b98452', { roughness: 0.8 }), hw = Math.max(w, 0.5) / 2 + 0.12, hd = d / 2 + 0.22;
    BASE['sk-robotas'](g, w, d, h, c);
    B(g, wood, -hw, 0, -hd - 0.1, -hw + 0.03, 0.34, hd + 0.2); B(g, wood, hw - 0.03, 0, -hd - 0.1, hw, 0.34, hd + 0.2); B(g, wood, -hw, 0.32, -hd - 0.1, hw, 0.36, hd + 0.22);
    const rf = B(g, wood, -hw - 0.05, 0.36, -hd - 0.12, hw + 0.05, 0.4, hd + 0.26); rf.rotation.x = 0.06;
    B(g, mat('#dfe9c8', { roughness: 0.9 }, 'high'), -hw + 0.03, 0.4, -hd, hw - 0.03, 0.43, hd);
  };

  /* ---------- registracija: stiliai, variantai, kainos lygiai, FABLE delegavimas ---------- */
  SK.VAR = VAR; SK.variantOf = variantOf;
  Object.keys(ST).forEach((cat) => {
    const base = BASE[cat];
    N.FURN_EXT[cat] = FX[cat] = (g, w, d, h, c, def, it) => { const v = variantOf(cat, c); return v[3] && ST[cat] ? ST[cat](g, w, d, h, c, v) : base(g, w, d, h, c, def, it); };
  });
  const LV = [['', 0], ['-e', 1], ['-p', 2]];
  function fableData(fb) { return N.FableData && N.FableData.daiktai ? N.FableData.daiktai.find((e) => e.id === fb) : null; }
  SK.HERO = SK.HERO || { 'sk-baseinas': 1, 'sk-tvenkinys': 1, 'sk-pergola': 1, 'sk-siltnamis': 1, 'sk-aikstele': 1, 'sk-sandeliukas': 1, 'sk-virtuve': 1, 'sk-kubilas': 1 };
  SK.SYM = SK.SYM || { 'sk-virtuve': 'kitchen', 'sk-pergola': 'pergola', 'sk-lauzaviete': 'firepit', 'sk-siltnamis': 'greenhouse', 'sk-tvenkinys': 'pond', 'sk-kubilas': 'hottub' };
  function registerTiers() {
    SK.TYPES.forEach((t) => {
      const base = N.ITEMS[t.cat]; if (!base) return;
      base.colors = VAR[t.cat].map((v) => [v[1], v[0]]);
      const fd = fableData(t.fable);
      LV.forEach(([suf, li]) => {
        const id = t.cat + suf, it = N.ITEMS[id] || (li ? (N.ITEMS[id] = Object.assign({}, base, { id, hidden: true })) : base);
        if (fd) { it.price = fd.kodai[li === 0 ? 1 : li === 1 ? 0 : 2]; it.mult = fd.koef[li === 0 ? 1 : li === 1 ? 0 : 2]; }
        it.colors = base.colors; it.skTier = li; it.model = t.cat; it.fable = t.fable; if (SK.SYM[t.cat]) it.sym = SK.SYM[t.cat]; if (SK.HERO && SK.HERO[t.cat]) it.noFarMerge = true; // plano simbolis (plan2d.js sym); dideli „herojai“: tolimas LOD (mergeFar) nenaudojamas
        if (li) it.name = t.name + (li === 1 ? ' (ekonominis)' : ' (premium)');
        if (fd) it.fableKainos = fd.eur;
      });
    });
    return !!N.FableData;
  }
  registerTiers();
  { let n = 0; const iv = setInterval(() => { n++; if (registerTiers() || n > 80) clearInterval(iv); }, 250); }
  window.addEventListener && window.addEventListener('DOMContentLoaded', registerTiers);
  // FABLE katalogo daiktai (model 'fable', def.fable.tipas) mano tipams piešiami mano modeliais
  const FAB2SK = {}; SK.TYPES.forEach((t) => { FAB2SK[t.fable] = t.cat; });
  SK.modelOf = (def) => (def && def.model === 'fable' && def.fable && FAB2SK[def.fable.tipas]) || (def && def.model);
  SK.EXTRA_BOXY = {};
  { const E = N.FURN_EXT; let orig = E.fable;
    const wrap = (g, w, d, h, col, def, it) => { const sk = def && def.fable && FAB2SK[def.fable.tipas]; if (sk && FX[sk]) { const c2 = def.fable.c2 && def.fable.c2[String(col).toLowerCase()]; return FX[sk](g, w, d, h, col, def, it); } return orig ? orig(g, w, d, h, col, def, it) : undefined; };
    Object.defineProperty(E, 'fable', { configurable: true, enumerable: true, get() { return wrap; }, set(fn) { orig = fn; } }); }
})();
