/* ================= KIEMO MAKSIMUMAS 3 (agentas L): likusios formos – L virtuvė, šiltnamio formos (pristatomas, kupolas, oranžerija), sandėliuko formos (veranda, rąstinis),
 * laužavietės (dujų stalas, čimineja), pavėsinė, tvenkinys su paplūdimiu. PBR / lapų kortelės / suapvalinti kraštai. Naudoja SK.yard (i-sklypas-daiktai8-kiemas.js). */
(function () {
  const N = window.N = window.N || {}, T = window.THREE;
  if (!N || !T || !N.SkDaiktai || !N.SkDaiktai.yard || !N.SkDaiktai.yard.greenhouse) return;
  const SK = N.SkDaiktai, P = SK.plant, Y = SK.yard, { mat, B, CY, SPH, lighten } = SK.kit, rng = P.rng, TAU = Math.PI * 2;
  const add = (g, geo, m, sh) => { const me = new T.Mesh(geo, m); me.castShadow = sh !== false; me.receiveShadow = true; g.add(me); return me; };
  const lerp = (a, b, t) => a + (b - a) * t, rb = (...a) => SK.rbox(...a), wood = (c, id) => P.wood(c, id), stone = (c, id) => P.stone(c, id);

  /* ---------- 1) L formos virtuvė: pagrindinė eilė + šoninis sparnas (išsikiša 0,9 m į priekį) ---------- */
  Y.override('sk-virtuve', Object.assign({}, {
    1(g, w, d, h, c, c2) {
      const K = Y.kitchenBase(g, w, d, h, c, c2, 1), { hw, hd } = K, L = 0.95;
      Y.grill(g, -w * 0.14, 0, h, Math.min(0.9, w * 0.3), d * 0.62); Y.backsplash(g, K, c, w, d, h, true);
      const wg = new T.Group(); g.add(wg); wg.position.set(hw - d / 2, 0, hd + L / 2 - 0.02); wg.rotation.y = -Math.PI / 2;
      Y.kitchenBase(wg, L, d, h, c, c2, 1); Y.sink(wg, 0, 0, h, c);
      for (let i = 0; i < 2; i++) { const sg = new T.Group(); g.add(sg); Y.stool(sg, hw - d - 0.35, hd + 0.3 + i * 0.5, ['#3a3d42', '#8a5b3a'][i]); }
      P.pot(g, hw - 0.2, h + 0.02, hd + L - 0.2, 0.08, 0.14, '#8a5a3a'); P.cardCloud(g, hw - 0.2, h + 0.2, hd + L - 0.2, 0.1, 0.1, 0.1, 12, 0.1, P.foliageMat('#4e8a3a'), 11);
    },
  }, {}));
  // kitos formos (0, 2, 3) iš 8 failo: override išsaugo ankstesnes per prev grandinę – čia tik papildome 1
  // (Y.override žemiau naudoja prev = jau perrašytas 8 faile)

  /* ---------- 2) ŠILTNAMIS: pristatomas, kupolas, oranžerija ---------- */
  const ghInterior = (g, w, d, y0, zc, seed) => {
    const R = rng(seed), tm = wood('#9a7a52', 'ghtab'); rb(g, tm, w * 0.8, 0.04, 0.5, 0, y0 + 0.8, zc, 0, 0, 0.01); for (const sx of [-1, 1]) B(g, tm, sx * (w * 0.4 - 0.05) - 0.02, y0, zc - 0.2, sx * (w * 0.4 - 0.05) + 0.02, y0 + 0.8, zc + 0.2);
    const n = Math.max(3, Math.round(w * 0.8 / 0.35)); for (let i = 0; i < n; i++) { const x = lerp(-w * 0.35, w * 0.35, i / (n - 1)); P.pot(g, x, y0 + 0.82, zc, 0.11, 0.14, ['#b4663c', '#8a5a3a', '#6f7478'][i % 3]); const tom = i % 2 === 0; P.cardCloud(g, x, y0 + 0.82 + (tom ? 0.4 : 0.2), zc, tom ? 0.15 : 0.18, tom ? 0.32 : 0.12, tom ? 0.15 : 0.18, tom ? 24 : 12, 0.13, P.foliageMat(tom ? '#4d7f36' : '#6a9a44'), 60 + i); if (tom) for (let k = 0; k < 3; k++) SPH(g, mat('#c8402c', { roughness: 0.4 }, 'med'), x + (k - 1) * 0.05, y0 + 0.82 + 0.26 + k * 0.08, zc + 0.08, 0.03, 1, 1, 1); }
  };
  Y.override('sk-siltnamis', {
    1(g, w, d, h, c, c2) { // pristatomas prie sienos: plytinis užpakalis, vienšlaitis stiklinis stogas
      const hw = w / 2, hd = d / 2, wh = h * 0.7, fr = mat(c, { roughness: 0.4, metalness: 0.75 }), gl = Y.glass(), pw = 0.035;
      rb(g, Y.conc('#8a867e', 'ghb'), w + 0.12, 0.14, d + 0.12, 0, 0, 0, 0, 0, 0.02); B(g, Y.brick('#a65a40'), -hw, 0.14, -hd, hw, h, -hd + 0.2);
      for (const sx of [-1, 1]) B(g, Y.brick('#a65a40'), sx < 0 ? -hw : hw - 0.2, 0.14, -hd, sx < 0 ? -hw + 0.2 : hw, 0.7, hd);
      const bays = Math.max(3, Math.round(w / 0.7)), nb = Math.max(2, Math.round(d / 0.7));
      for (let i = 0; i <= bays; i++) B(g, fr, -hw + (w * i) / bays - pw / 2, 0.7, hd - pw / 2, -hw + (w * i) / bays + pw / 2, wh, hd + pw / 2);
      for (const sx of [-1, 1]) for (let i = 0; i <= nb; i++) B(g, fr, sx * hw - pw / 2, 0.7, -hd + (d * i) / nb - pw / 2, sx * hw + pw / 2, wh - (wh - h * 0.0) * 0 - 0.0 - ((i / nb) * 0), -hd + (d * i) / nb + pw / 2);
      add(g, new T.BoxGeometry(w, wh - 0.7, 0.006), gl, false).position.set(0, 0.7 + (wh - 0.7) / 2, hd); for (const sx of [-1, 1]) add(g, new T.BoxGeometry(0.006, wh - 0.7, d - 0.2), gl, false).position.set(sx * hw, 0.7 + (wh - 0.7) / 2, 0);
      for (const y of [0.7, wh]) B(g, fr, -hw, y - 0.015, hd - 0.02, hw, y + 0.015, hd + 0.02);
      const rise = h - wh, L = Math.hypot(d, rise), rf = add(g, new T.BoxGeometry(w + 0.06, 0.006, L), gl, false); rf.position.set(0, wh + rise / 2, 0); rf.rotation.x = Math.atan2(rise, d);
      for (let i = 0; i <= bays; i++) { const r = B(g, fr, -0.015, -0.015, -L / 2, 0.015, 0.015, L / 2); r.position.set(-hw + (w * i) / bays, wh + rise / 2, 0); r.rotation.x = Math.atan2(rise, d); }
      B(g, fr, -0.3, 0.14, hd - 0.02, 0.3, 0.16, hd + 0.03); B(g, fr, -0.3, 0.14, hd - 0.02, -0.28, wh - 0.1, hd + 0.03); B(g, fr, 0.28, 0.14, hd - 0.02, 0.3, wh - 0.1, hd + 0.03);
      ghInterior(g, w, d, 0.14, -hd + 0.45, 3); ghInterior(g, w * 0.8, d, 0.14, hd * 0.3, 4); P.poolLight(g, 0, 0, Math.max(w, d) * 0.6, 0.16, '#ffe0a8', 0.4);
    },
    2(g, w, d, h, c, c2) { // kupolas (6 kampų ribos + stiklas)
      const r = Math.min(w, d) / 2 * 0.95, wall = 0.4, Hd = Math.max(1.4, h - wall), fr = mat(c, { roughness: 0.4, metalness: 0.75 }), gl = Y.glass();
      const bs = add(g, new T.CylinderGeometry(r + 0.04, r + 0.06, wall, 24), Y.conc('#8a867e', 'ghb'), true); bs.position.y = wall / 2;
      const dome = add(g, new T.SphereGeometry(r, 24, 10, 0, TAU, 0, Math.PI / 2), gl, false); dome.scale.set(1, Hd / r, 1); dome.position.y = wall;
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, pts = []; for (let k = 0; k <= 14; k++) { const t = (k / 14) * Math.PI / 2; pts.push(new T.Vector3(Math.cos(a) * Math.cos(t) * r, wall + Math.sin(t) * Hd, Math.sin(a) * Math.cos(t) * r)); } add(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 20, 0.014, 6, false), fr, true); }
      for (let k = 1; k <= 4; k++) { const t = (k / 5) * Math.PI / 2, rr = Math.cos(t) * r; const ring = add(g, new T.TorusGeometry(rr, 0.012, 6, 36), fr, true); ring.rotation.x = Math.PI / 2; ring.position.y = wall + Math.sin(t) * Hd; }
      CY(g, fr, 0, wall + Hd - 0.02, 0, 0.06, 0.08, 10); const dr = rb(g, mat(lighten(c, 0.1), { roughness: 0.5 }), 0.7, 1.6, 0.04, 0, wall, r - 0.02, 0, 0, 0.01); dr.visible = true;
      const R = rng(8); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3, x = Math.cos(a) * r * 0.55, z = Math.sin(a) * r * 0.55; rb(g, wood('#9a7a52', 'ghtab'), 0.5, 0.04, 0.35, x, wall + 0.4, z, -a, 0, 0.01); P.pot(g, x, wall + 0.44, z, 0.1, 0.12, ['#b4663c', '#8a5a3a'][i % 2]); P.cardCloud(g, x, wall + 0.44 + 0.3, z, 0.15, 0.28, 0.15, 22, 0.13, P.foliageMat(i % 2 ? '#4d7f36' : '#6a9a44'), 70 + i); }
      P.poolLight(g, 0, 0, r * 0.9, wall + 0.02, '#ffe0a8', 0.4);
    },
    3(g, w, d, h, c, c2) { // oranžerija: plytinė apačia, aukšti langai, stiklinis kupolinis stogas ir palmės
      const hw = w / 2, hd = d / 2, wh = h * 0.62, bm = Y.brick('#b0644a'), fr = wood('#f0efe8', 'orw'), gl = Y.glass();
      rb(g, Y.conc('#8a867e', 'ghb'), w + 0.2, 0.12, d + 0.2, 0, 0, 0, 0, 0, 0.02);
      for (const [x0, z0, x1, z1] of [[-hw, -hd, hw, -hd + 0.25], [-hw, hd - 0.25, hw, hd], [-hw, -hd + 0.25, -hw + 0.25, hd - 0.25], [hw - 0.25, -hd + 0.25, hw, hd - 0.25]]) B(g, bm, x0, 0.12, z0, x1, 0.9, z1);
      for (const [x, z] of [[-hw, -hd], [hw, -hd], [-hw, hd], [hw, hd]]) B(g, Y.brick('#9a5440'), x - 0.15, 0.12, z - 0.15, x + 0.15, wh, z + 0.15);
      const nx = Math.max(3, Math.round(w / 0.8)), nz = Math.max(3, Math.round(d / 0.8));
      for (let i = 0; i <= nx; i++) for (const sz of [-1, 1]) B(g, fr, -hw + (w * i) / nx - 0.025, 0.9, sz * (hd - 0.12) - 0.025, -hw + (w * i) / nx + 0.025, wh, sz * (hd - 0.12) + 0.025);
      for (let i = 0; i <= nz; i++) for (const sx of [-1, 1]) B(g, fr, sx * (hw - 0.12) - 0.025, 0.9, -hd + (d * i) / nz - 0.025, sx * (hw - 0.12) + 0.025, wh, -hd + (d * i) / nz + 0.025);
      for (const sz of [-1, 1]) add(g, new T.BoxGeometry(w - 0.3, wh - 0.9, 0.006), gl, false).position.set(0, 0.9 + (wh - 0.9) / 2, sz * (hd - 0.12)); for (const sx of [-1, 1]) add(g, new T.BoxGeometry(0.006, wh - 0.9, d - 0.3), gl, false).position.set(sx * (hw - 0.12), 0.9 + (wh - 0.9) / 2, 0);
      const cone = add(g, new T.ConeGeometry(0.5, h - wh, 4, 1, true), gl, false); cone.rotation.y = Math.PI / 4; cone.scale.set((w + 0.3) / 0.707, 1, (d + 0.3) / 0.707); cone.position.y = wh + (h - wh) / 2;
      for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const a = new T.Vector3(sx * (hw + 0.1), wh, sz * (hd + 0.1)), b = new T.Vector3(0, h, 0); add(g, new T.TubeGeometry(new T.LineCurve3(a, b), 2, 0.018, 6, false), fr, true); }
      SPH(g, mat('#c9a35a', { roughness: 0.3, metalness: 1 }), 0, h + 0.05, 0, 0.06, 1, 1, 1); CY(g, mat('#c9a35a', { roughness: 0.3, metalness: 1 }), 0, h, 0, 0.012, 0.12, 6);
      B(g, wood('#7a5636', 'ord'), -0.45, 0.12, hd - 0.15, 0.45, wh - 0.1, hd - 0.1);
      // palmės ir pintos kėdės
      for (let i = 0; i < 3; i++) { const x = lerp(-hw * 0.5, hw * 0.5, i / 2), z = -hd * 0.45; P.pot(g, x, 0.14, z, 0.22, 0.4, '#8a5a3a'); CY(g, wood('#6a5a3a', 'palm'), x, 0.5, z, 0.03, 0.9, 6); P.cardCloud(g, x, 1.65, z, 0.55, 0.5, 0.55, 36, 0.3, P.foliageMat('#3f7a3a'), 90 + i); }
      Y.table(g, 0, 0.12, hd * 0.2, 0.7, 0.7, mat('#e9e4d8', { roughness: 0.6 }, 'med'), mat('#222', { roughness: 0.5, metalness: 0.6 }, 'med'), true);
      for (const s of [-1, 1]) Y.chair(g, s * 0.6, 0.12, hd * 0.2, s > 0 ? -Math.PI / 2 : Math.PI / 2, '#b79a6a', '#3a3a3a');
      P.poolLight(g, 0, 0, Math.max(w, d) * 0.6, 0.14, '#ffe0a8', 0.45);
    },
  });

  /* ---------- 3) SANDĖLIUKAS: veranda, rąstinis ---------- */
  Y.override('sk-sandeliukas', {
    2(g, w, d, h, c, c2) { // su veranda priekyje (išsikiša 1 m)
      Y.shed(g, w, d, h, c, c2, 0); const hw = w / 2, hd = d / 2, dk = wood('#8a6a46', 'vdk'), px = hw * 0.9;
      for (let i = 0; i < 6; i++) rb(g, dk, w * 0.9, 0.035, 0.16, 0, 0.17, hd + 0.1 + i * 0.17, 0, 0, 0.006); B(g, wood('#7a5636', 'vbm'), -w * 0.45, 0.14, hd + 0.1, w * 0.45, 0.17, hd + 1.1);
      for (const s of [-1, 1]) { rb(g, wood('#b98452', 'vps'), 0.09, 2.0, 0.09, s * px, 0.17, hd + 1.05, 0, 0, 0.012); for (let i = 0; i < 8; i++) CY(g, wood('#b98452', 'vps'), s * px + (i - 3.5) * 0.0, 0.0, hd + 1.0 - i * 0.0, 0.0, 0.0, 3); }
      for (let i = 0; i < 6; i++) { rb(g, wood('#b98452', 'vps'), 0.04, 0.9, 0.04, lerp(-px, px, i / 5), 0.2, hd + 1.05, 0, 0, 0.006); } rb(g, wood('#b98452', 'vps'), w * 0.9, 0.05, 0.06, 0, 1.0, hd + 1.05, 0, 0, 0.01);
      const rm = mat(c2 && c2 !== c ? c2 : '#3c3f43', { roughness: 0.45, metalness: 0.75 }), rf = rb(g, rm, w + 0.36, 0.04, 1.3, 0, 2.06, hd + 0.55, 0, 0, 0.012); rf.rotation.x = 0.1;
      // supamoji kėdė ir vazonai
      const ch = new T.Group(); ch.position.set(hw * 0.35, 0.2, hd + 0.8); g.add(ch); const wd = wood('#7a5636', 'rock'); rb(ch, wd, 0.5, 0.04, 0.45, 0, 0.42, 0, 0, 0, 0.02); rb(ch, wd, 0.5, 0.5, 0.04, 0, 0.62, -0.22, 0, 0, 0.02).rotation.x = -0.15; for (const s of [-1, 1]) { const ar = rb(ch, wd, 0.04, 0.04, 0.45, s * 0.25, 0.65, 0, 0, 0, 0.01); const rk = add(ch, new T.TorusGeometry(0.4, 0.015, 6, 20, 1.2), wd, true); rk.rotation.y = Math.PI / 2; rk.rotation.z = -0.6; rk.position.set(s * 0.22, 0.3, 0.0); }
      P.pot(g, -hw * 0.6, 0.2, hd + 0.6, 0.15, 0.3, '#b4663c'); P.cardCloud(g, -hw * 0.6, 0.55, hd + 0.6, 0.25, 0.3, 0.25, 24, 0.16, P.foliageMat('#4d7f36'), 2100);
      Y.garland(g, [-px, 2.0, hd + 1.1], [px, 2.0, hd + 1.1], 0.2, 10);
    },
    3(g, w, d, h, c, c2) { // rąstinis namelis iš horizontalių rąstų
      const hw = w / 2, hd = d / 2, wh = h * 0.68, rise = h - wh, lm = wood(c, 'log'), lm2 = wood(lighten(c, -0.12), 'log2'), n = Math.round((wh - 0.15) / 0.16);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) rb(g, stone('#8a867e', 'blk'), 0.2, 0.14, 0.2, sx * (hw - 0.1), 0, sz * (hd - 0.1), 0, 0, 0.02);
      for (let i = 0; i < n; i++) { const y = 0.16 + i * 0.16 + 0.08, m = i % 2 ? lm : lm2;
        for (const sz of [-1, 1]) { const yy = y + (i % 2 ? 0.0 : 0.04), mk = (x0, x1) => { const lg = add(g, new T.CylinderGeometry(0.08, 0.08, x1 - x0, 12), m, true); lg.rotation.z = Math.PI / 2; lg.position.set((x0 + x1) / 2, yy, sz * hd); }; if (sz > 0 && y > 0.3 && y < wh - 0.5 && i > 1 && i < 6) { mk(-hw - 0.15, -0.5); mk(0.5, hw + 0.15); } else mk(-hw - 0.15, hw + 0.15); }
        for (const sx of [-1, 1]) { const lg = add(g, new T.CylinderGeometry(0.08, 0.08, d + 0.3, 12), m, true); lg.rotation.x = Math.PI / 2; lg.position.set(sx * hw, y + (i % 2 ? 0.04 : 0.0), 0); } }
      // durų anga (priekis +z): rėmas ir durys
      const dw = 0.9; B(g, wood('#5a4634', 'door'), -dw / 2, 0.16, hd - 0.1, dw / 2, wh - 0.5, hd + 0.0); for (let i = 0; i < 5; i++) B(g, wood('#7a5636', 'doorb'), -dw / 2 + i * dw / 5 + 0.01, 0.2, hd + 0.0, -dw / 2 + (i + 1) * dw / 5 - 0.01, wh - 0.55, hd + 0.04);
      B(g, mat('#202224', { roughness: 0.4, metalness: 0.8 }), 0.28, 1.0, hd + 0.04, 0.4, 1.04, hd + 0.07);
      add(g, new T.BoxGeometry(0.01, 0.5, 0.7), Y.glass(), false).position.set(-hw - 0.01, 1.2, 0); rb(g, wood('#5a4634', 'wf'), 0.05, 0.6, 0.8, -hw - 0.04, 0.9, 0, 0, 0, 0.01);
      // frontonai (ant galinių sienų x = ±hw) iš trumpėjančių rąstų
      const nk = Math.round(rise / 0.15); for (let k = 0; k < nk; k++) { const y = wh + 0.08 + k * 0.15, len = Math.max(0.2, (d + 0.3) * (1 - (k + 1) / (nk + 1))); for (const sx of [-1, 1]) { const lg = add(g, new T.CylinderGeometry(0.07, 0.07, len, 10), k % 2 ? lm : lm2, true); lg.rotation.x = Math.PI / 2; lg.position.set(sx * hw, y, 0); } }      // stogas: medinės šiferio lentos
      const L = Math.hypot(hd + 0.3, rise), rm = wood('#4a3a2a', 'shg'); for (const s of [-1, 1]) { const sl = rb(g, rm, w + 0.5, 0.05, L, 0, 0, 0, 0, 0, 0.01); sl.position.set(0, wh + rise / 2 + 0.05, s * (hd + 0.3) / 2); sl.rotation.x = s * Math.atan2(rise, hd + 0.3); for (let i = 0; i < 12; i++) { const rg = B(g, rm, -w / 2 - 0.25, 0.0, -0.01, w / 2 + 0.25, 0.03, 0.01); rg.position.set(0, wh + rise / 2 + 0.07, s * (hd + 0.3) / 2); rg.rotation.x = s * Math.atan2(rise, hd + 0.3); rg.translateZ(-L / 2 + (i + 0.5) * L / 12); } }
      B(g, wood('#3a2a1c', 'ridge'), -w / 2 - 0.25, h + 0.02, -0.05, w / 2 + 0.25, h + 0.09, 0.05); CY(g, mat('#3a3a3c', { roughness: 0.6, metalness: 0.6 }), hw * 0.55, h - 0.5, -hd * 0.4, 0.07, 0.8, 10);
      for (let r = 0; r < 3; r++) for (let k = 0; k < 3 - r; k++) { const lg = add(g, new T.CylinderGeometry(0.05, 0.05, 0.45, 8), wood('#8a6a46', 'fw'), true); lg.rotation.x = Math.PI / 2; lg.position.set(hw + 0.12 + r * 0.09, 0.15 + r * 0.09, -0.3 + k * 0.1 + r * 0.05); }
      P.poolLight(g, 0, hd + 0.5, 1.1, 0.02, '#ffc874', 0.4); SPH(g, mat('#fff4d6', { glow: '#ffd08a' }), 0.7, 1.7, hd + 0.18, 0.05, 1, 1, 1);
    },
  });

  /* ---------- 4) LAUŽAVIETĖ: dujų stalas, čimineja ---------- */
  Y.override('sk-lauzaviete', {
    1(g, w, d, h, c, c2) { // dujų ugnies stalas su stiklo karoliukais ir kėdėmis
      const sx = Math.min(w, 1.3) / 2, sz = Math.min(d, 0.85) / 2, cm = Y.conc(c, 'gas'), dk = mat('#23252a', { roughness: 0.5, metalness: 0.5 });
      rb(g, cm, sx * 2, 0.5, sz * 2, 0, 0, 0, 0, 0, 0.03); rb(g, cm, sx * 2 + 0.06, 0.05, sz * 2 + 0.06, 0, 0.5, 0, 0, 0, 0.03);
      B(g, dk, -sx + 0.12, 0.55, -sz + 0.12, sx - 0.12, 0.575, sz - 0.12); const bed = add(g, new T.BoxGeometry(sx * 2 - 0.4, 0.03, sz * 2 - 0.4), mat('#2a2f36', { roughness: 0.2, metalness: 0.2 }), false); bed.position.set(0, 0.585, 0);
      const R = rng(3); for (let i = 0; i < 38; i++) SPH(g, mat(['#2a5f7a', '#1f4a66', '#3a7f9a', '#12273a'][i % 4], { roughness: 0.1, transparent: true, opacity: 0.9 }, 'med'), (R() - 0.5) * (sx * 2 - 0.5), 0.6, (R() - 0.5) * (sz * 2 - 0.5), 0.04 + R() * 0.02, 1, 0.8, 1);
      for (let i = 0; i < 5; i++) P.flame(g, lerp(-sx + 0.35, sx - 0.35, i / 4), 0.59, 0, 0.45); P.poolLight(g, 0, 0, 1.8, 0.025, '#ff9a3c', 0.65);
      for (const s of [-1, 1]) { const ch = new T.Group(); ch.position.set(0, 0, s * (sz + 0.75)); ch.rotation.y = s > 0 ? Math.PI : 0; g.add(ch); const wd = wood('#6f6a60', 'adk'); rb(ch, wd, 0.6, 0.05, 0.55, 0, 0.38, 0.0, 0, 0, 0.02); const bk = rb(ch, wd, 0.6, 0.6, 0.05, 0, 0.4, -0.3, 0, 0, 0.02); bk.rotation.x = -0.35; for (const x of [-0.26, 0.26]) CY(ch, wd, x, 0, 0.18, 0.025, 0.38, 6), CY(ch, wd, x, 0, -0.22, 0.025, 0.5, 6); }
    },
    2(g, w, d, h, c, c2) { // čimineja
      const r = Math.min(w, d) * 0.33, cl = /8b4c2b|a85|b4|8a4b/i.test(c) ? mat(c, { roughness: 0.85 }) : mat(c, { roughness: 0.55, metalness: 0.6 });
      const body = add(g, new T.LatheGeometry([[0.0, 0.0], [r * 0.5, 0.01], [r * 0.9, 0.12], [r, 0.3], [r * 0.82, 0.5], [r * 0.45, 0.66], [r * 0.22, 0.78], [r * 0.22, 0.86]].map((q) => new T.Vector2(q[0], q[1])), 28), cl, true); body.material.side = T.DoubleSide; body.position.y = 0.45;
      CY(g, cl, 0, 1.28, 0, r * 0.24, 0.5, 14, r * 0.17); const cap = add(g, new T.ConeGeometry(r * 0.3, 0.14, 14), cl, true); cap.position.y = 1.85; CY(g, mat('#2a2a2c', { roughness: 0.7, metalness: 0.5 }), 0, 1.78, 0, r * 0.12, 0.06, 8);
      const mouth = add(g, new T.CircleGeometry(r * 0.38, 20), mat('#120f0d', { roughness: 1 }), false); mouth.position.set(0, 0.9, r * 0.82); mouth.rotation.x = -0.28; P.flame(g, 0, 0.7, r * 0.55, 0.7);
      for (const a of [0.5, 2.6, 4.7]) { const l = CY(g, mat('#2a2a2c', { roughness: 0.6, metalness: 0.7 }), Math.cos(a) * r * 0.6, 0, Math.sin(a) * r * 0.6, 0.025, 0.46, 6); }
      for (let i = 0; i < 5; i++) { const lg = add(g, new T.CylinderGeometry(0.045, 0.05, 0.4, 8), wood('#7a5636', 'fw'), true); lg.rotation.z = Math.PI / 2; lg.position.set(r + 0.5, 0.06 + (i % 2) * 0.1, (i - 2) * 0.09); }
      P.poolLight(g, 0, r * 0.8, 1.5, 0.025, '#ff9a3c', 0.55);
    },
  });

  /* ---------- 5) PAVĖSINĖ (šešiakampė) ---------- */
  Y.override('sk-pergola', {
    3(g, w, d, h, c, c2) {
      const r = Math.min(w, d) / 2 - 0.15, frame = wood(c, 'gaz'), hex = (i) => [Math.cos(i * TAU / 6) * r, Math.sin(i * TAU / 6) * r];
      const fl = add(g, new T.CylinderGeometry(r + 0.12, r + 0.12, 0.14, 6), wood('#9a7a52', 'gzf'), true); fl.position.y = 0.07; fl.rotation.y = Math.PI / 6;
      for (let i = 0; i < 6; i++) { const [x, z] = hex(i); rb(g, frame, 0.14, h - 0.5, 0.14, x, 0.14, z, 0, 0, 0.015); const [x2, z2] = hex(i + 1), L = Math.hypot(x2 - x, z2 - z);
        const bm = rb(g, frame, L, 0.16, 0.1, (x + x2) / 2, h - 0.55, (z + z2) / 2, -Math.atan2(z2 - z, x2 - x), 0, 0.01); const rail = rb(g, frame, L - 0.3, 0.05, 0.05, (x + x2) / 2, 0.95, (z + z2) / 2, -Math.atan2(z2 - z, x2 - x), 0, 0.008); if (i !== 0) for (let k = 1; k < 6; k++) CY(g, frame, x + (x2 - x) * k / 6, 0.45, z + (z2 - z) * k / 6, 0.018, 0.5, 6); }
      const roof = add(g, new T.ConeGeometry(r + 0.45, 1.1, 6, 1, true), wood('#5a4634', 'gzr'), true); roof.material.side = T.DoubleSide; roof.rotation.y = Math.PI / 6; roof.position.y = h - 0.5 + 0.55; for (let i = 0; i < 6; i++) { const a = (i + 0.5) * TAU / 6; const rg = B(g, frame, -0.025, 0, -0.5, 0.025, 0.05, 0.5); }
      SPH(g, mat('#c9a35a', { roughness: 0.3, metalness: 1 }), 0, h + 0.1, 0, 0.06, 1, 1.3, 1);
      for (let i = 1; i < 5; i++) { const [x, z] = hex(i), [x2, z2] = hex(i + 1); const bench = rb(g, wood('#8a6a46', 'gzb'), Math.hypot(x2 - x, z2 - z) - 0.4, 0.05, 0.42, (x + x2) / 2 * 0.86, 0.45, (z + z2) / 2 * 0.86, -Math.atan2(z2 - z, x2 - x), 0, 0.012); }
      for (let i = 1; i < 5; i++) { const [x, z] = hex(i); Y.vine(g, x, z, h - 0.45, 40 + i, '#b9a0e0'); }
      for (let i = 0; i < 6; i++) { const [x, z] = hex(i), [x2, z2] = hex(i + 1); Y.garland(g, [x, h - 0.6, z], [x2, h - 0.6, z2], 0.2, 8); }
      const lan = mat('#fff4d6', { glow: '#ffd08a' }); CY(g, mat('#222', { roughness: 0.5 }), 0, h - 0.35, 0, 0.006, 0.4, 5); SPH(g, lan, 0, h - 0.4, 0, 0.09, 1, 1.2, 1); P.poolLight(g, 0, 0, r * 1.2, 0.16, '#ffc874', 0.55);
    },
  });

  /* ---------- 6) TVENKINYS su paplūdimiu ---------- */
  Y.override('sk-tvenkinys', {
    2(g, w, d, h, c, c2) {
      Y.pond(g, w, d, h, '#3f8f93', c2, 0); const rx = w / 2 * 0.9, rz = d / 2 * 0.88, snd = P.noiseMat('#d9c692', 'sand', { seed: 41, blobs: 5, k: 1.6, r0: 0.95, rk: 0.05 });
      const bch = add(g, new T.CircleGeometry(1, 40, Math.PI * 0.62, Math.PI * 0.76), snd, false); bch.rotation.x = -Math.PI / 2; bch.scale.set(rx * 1.22, rz * 1.22, 1); bch.position.y = 0.02;
      const R = rng(12); for (let i = 0; i < 16; i++) { const th = Math.PI * (0.64 + 0.72 * R()), rr = 1.0 + 0.12 * R(); P.rock(g, stone('#b9b4a8', 'peb'), Math.cos(th) * rx * rr, 0, Math.sin(th) * rz * rr, 0.04 + R() * 0.05, 3100 + i, 0.6, R() * 6); }
      const lx = -rx * 1.1, lz = 0.0; const lg = new T.Group(); lg.position.set(lx, 0.02, lz); g.add(lg); const fm = mat('#2a2d31', { roughness: 0.4, metalness: 0.7 }), cm = mat('#e9e4d8', { roughness: 0.95 });
      for (const s of [-1, 1]) { rb(lg, cm, 1.0, 0.07, 0.5, 0.0, 0.3, s * 0.45, 0, 0, 0.08); const bk = rb(lg, cm, 0.7, 0.07, 0.5, -0.65, 0.45, s * 0.45, 0, 0, 0.08); bk.rotation.z = 0.6; for (const x of [-0.4, 0.4]) CY(lg, fm, x, 0, s * 0.45 - 0.2, 0.014, 0.3, 6), CY(lg, fm, x, 0, s * 0.45 + 0.2, 0.014, 0.3, 6); }
      CY(g, mat('#d8d2c2', { roughness: 0.4, metalness: 0.5 }), lx - 0.3, 0.02, 0, 0.02, 2.1, 8); const sp = add(g, new T.ConeGeometry(1.1, 0.35, 16, 1, true), mat('#e8c42a', { roughness: 0.9, side: T.DoubleSide }), true); sp.position.set(lx - 0.3, 2.1, 0);
    },
  });
})();
