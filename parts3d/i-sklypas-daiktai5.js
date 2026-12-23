/* ================= VISKAS NAMUOSE – SKLYPAS, 5 dalis (agentas L): vanduo ir inžinerija sklype =================
 * Vandens gręžinys, nuotekų valymo įrenginys, lietaus vandens talpa, laistymo sistema, šildoma lauko danga (docs/VISKAS-NAMUOSE.md „Dar nėra“, APLINKA).
 * Mechanizmas – SK.defineNew (i-sklypas-daiktai3.js); 12 variantų, 3 kainų lygiai, 3D (bazė / med / high). */
(function () {
  const N = window.N = window.N || {}, T = window.THREE;
  if (!N || !T || !N.SkDaiktai || !N.SkDaiktai.defineNew) return;
  const SK = N.SkDaiktai, { mat, B, CY, SPH, lighten, WATER } = SK.kit;
  const rnd = (i) => { const x = Math.sin(i * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); };
  const LID = (g, c, x, z, r, tier) => { CY(g, mat('#6f6c66', { roughness: 0.95 }), x, 0, z, r + 0.05, 0.04, 20); CY(g, mat(c, { roughness: 0.6 }, tier), x, 0.04, z, r, 0.06, 20); CY(g, mat('#2b2d30', { roughness: 0.5 }, 'med'), x, 0.1, z, 0.05, 0.02, 10); };

  /* ---------- vandens gręžinys ---------- */
  SK.defineNew({
    cat: 'sk-greznys', id: 'aplinka-vandens-greznys', name: 'Vandens gręžinys', w: 100, d: 100, h: 120, base: 'APL-44', eur: [3800, 6500, 12500], prefer: 'house', kw: 'greznys vanduo siurblys sulinys',
    forms: ['Gręžinio galvutė', 'Šulinio namelis', 'Kesonas su siurbline', 'Dekoratyvinis šulinys'], pal: [['pilka', '#7d8185', '#3b4044'], ['natūrali', '#b98452', '#7a3f31'], ['juoda', '#26282b', '#8b8e92']],
    model(g, w, d, h, c, c2, form) {
      const m = mat(c, { roughness: 0.6, metalness: form === 0 ? 0.5 : 0 }), acc = mat(c2 || '#3b4044', { roughness: 0.7 });
      if (form === 0) { CY(g, mat('#6f6c66', { roughness: 0.95 }), 0, 0, 0, 0.35, 0.06, 20); CY(g, m, 0, 0.06, 0, 0.1, 0.5, 14); CY(g, acc, 0, 0.56, 0, 0.13, 0.06, 14); CY(g, m, 0.0, 0.2, 0.12, 0.03, 0.3, 8).rotation.x = Math.PI / 2; B(g, mat('#2b2d30', { roughness: 0.5 }, 'med'), -0.12, 0.2, 0.2, 0.12, 0.32, 0.3); B(g, mat('#1b6ec2', { roughness: 0.6 }, 'high'), -0.04, 0.25, 0.3, 0.04, 0.29, 0.32); }
      else if (form === 1) { B(g, mat('#74726c', { roughness: 0.95 }), -0.5, 0, -0.5, 0.5, 0.08, 0.5); B(g, m, -0.42, 0.08, -0.42, 0.42, 0.85, 0.42); for (const sz of [-1, 1]) { const rf = B(g, acc, -0.5, -0.025, 0, 0.5, 0.025, 0.55); rf.position.set(0, 1.0, sz * 0.25); rf.rotation.x = sz * 0.55; } B(g, mat(lighten(c, -0.25), { roughness: 0.8 }), -0.2, 0.08, 0.42, 0.2, 0.75, 0.45); B(g, mat('#2b2d30', { metalness: 0.8 }, 'med'), 0.14, 0.4, 0.45, 0.18, 0.5, 0.47); }
      else if (form === 2) { CY(g, mat('#6f6c66', { roughness: 0.95 }), 0, 0, 0, 0.55, 0.1, 22); CY(g, m, 0, 0.1, 0, 0.45, 0.12, 22); B(g, mat('#2b2d30', { roughness: 0.5, metalness: 0.5 }, 'med'), -0.1, 0.22, -0.1, 0.1, 0.5, 0.1); CY(g, acc, 0.25, 0.22, 0, 0.04, 0.3, 8, 0.04); B(g, mat('#c8c8c8', { metalness: 0.9, roughness: 0.3 }, 'high'), -0.3, 0.22, -0.02, -0.15, 0.25, 0.02); }
      else { CY(g, mat('#8d867a', { roughness: 0.95 }), 0, 0, 0, 0.48, 0.62, 18, 0.42); CY(g, mat('#2f4a56', { roughness: 0.1 }), 0, 0.6, 0, 0.35, 0.02, 16); for (const sx of [-1, 1]) B(g, m, sx * 0.45 - 0.04, 0.6, -0.04, sx * 0.45 + 0.04, 1.25, 0.04); B(g, m, -0.5, 1.25, -0.05, 0.5, 1.3, 0.05); const rf = B(g, acc, -0.6, -0.025, 0, 0.6, 0.025, 0.5); rf.position.set(0, 1.4, 0.1); rf.rotation.x = 0.5; const rf2 = B(g, acc, -0.6, -0.025, 0, 0.6, 0.025, 0.5); rf2.position.set(0, 1.4, -0.1); rf2.rotation.x = -0.5; CY(g, mat('#6b4a2b', { roughness: 0.9 }, 'med'), 0, 0.95, 0, 0.03, 0.3, 8).rotation.z = Math.PI / 2; B(g, mat('#a4583a', { roughness: 0.8 }, 'high'), -0.1, 0.62, 0.1, 0.1, 0.95, 0.3); }
    }
  });

  /* ---------- nuotekų valymo įrenginys ---------- */
  SK.defineNew({
    cat: 'sk-valymas', id: 'aplinka-nuoteku-valymas', name: 'Nuotekų valymo įrenginys', w: 220, d: 140, h: 40, base: 'APL-44', eur: [3200, 6800, 15000], prefer: 'rear', kw: 'nuotekos valymas septikas biologinis',
    forms: ['Septikas', 'Biologinis valymo įrenginys', 'Su infiltracijos lauku', 'Su kontrolės šuliniu'], pal: [['žalias dangtis', '#3f6b4a', '#8d867a'], ['juodas dangtis', '#26282b', '#8d867a'], ['pilkas dangtis', '#7d8185', '#b9a47e']],
    box: false,
    model(g, w, d, h, c, c2, form) {
      const hw = w / 2, hd = d / 2, gr = mat('#6a8a4a', { roughness: 1 });
      if (form === 0) { LID(g, c, -hw * 0.45, 0, 0.32); LID(g, c, hw * 0.35, 0, 0.32); CY(g, mat('#c9c6bd', { roughness: 0.8 }, 'med'), hw * 0.8, 0.0, -hd * 0.5, 0.05, 0.4, 8); }
      else if (form === 1) { B(g, mat('#6f6c66', { roughness: 0.95 }), -0.55, 0, -0.35, 0.55, 0.05, 0.35); B(g, mat(c, { roughness: 0.6 }), -0.5, 0.05, -0.3, 0.5, 0.14, 0.3); CY(g, mat('#2b2d30', { roughness: 0.5 }, 'med'), 0.3, 0.14, 0.0, 0.07, 0.04, 10); CY(g, mat('#c9c6bd', { roughness: 0.8 }), -0.3, 0.0, 0.0, 0.05, 0.7, 8); CY(g, mat('#c9c6bd', { roughness: 0.8 }, 'med'), -0.3, 0.7, 0.0, 0.08, 0.03, 8, 0.1); B(g, mat('#e2a33a', { roughness: 0.6 }, 'high'), 0.1, 0.14, -0.2, 0.2, 0.3, -0.1); }
      else if (form === 2) { LID(g, c, -hw * 0.6, 0, 0.3); B(g, mat(c2 || '#b9a47e', { roughness: 1 }), -hw * 0.2, 0, -hd * 0.7, hw, 0.02, hd * 0.7); for (let i = 0; i < 5; i++) B(g, mat('#2b2d30', { roughness: 0.7 }, 'med'), -hw * 0.15, 0.02, -hd * 0.6 + i * (hd * 1.2 / 4), hw * 0.95, 0.045, -hd * 0.6 + i * (hd * 1.2 / 4) + 0.06); for (let i = 0; i < 4; i++) CY(g, mat('#c9c6bd', { roughness: 0.8 }, 'high'), hw * 0.9, 0, -hd * 0.5 + i * hd * 0.33, 0.04, 0.25, 8); }
      else { LID(g, c, -hw * 0.5, 0, 0.32); LID(g, c, 0, 0, 0.32); CY(g, mat('#6f6c66', { roughness: 0.95 }), hw * 0.55, 0, 0, 0.32, 0.06, 18); CY(g, mat(c, { roughness: 0.6 }), hw * 0.55, 0.06, 0, 0.3, 0.1, 18); CY(g, mat('#c9c6bd', { roughness: 0.8 }, 'med'), hw * 0.55, 0.16, 0, 0.04, 0.04, 8); for (let i = 0; i < 3; i++) B(g, mat('#c9c6bd', { roughness: 0.8 }, 'high'), -hw * 0.5 + i * hw * 0.5 - 0.02, 0.05, 0.33, -hw * 0.5 + i * hw * 0.5 + 0.02, 0.45, 0.37); }
    }
  });

  /* ---------- lietaus vandens talpa ---------- */
  SK.defineNew({
    cat: 'sk-lietaus-talpa', id: 'aplinka-lietaus-talpa', name: 'Lietaus vandens talpa', w: 150, d: 150, h: 150, base: 'APL-44', eur: [250, 900, 3600], prefer: 'house', kw: 'lietaus vanduo surinkimas talpa statine',
    forms: ['Statinė', 'Dviguba statinė', 'Požeminė talpa', 'Amfora'], pal: [['žalia', '#3f6b4a', '#b98452'], ['antracitas', '#34383c', '#c7cbd0'], ['terakota', '#a4583a', '#6e4526'], ['mediena', '#b98452', '#34383c']],
    model(g, w, d, h, c, c2, form) {
      const m = mat(c, { roughness: 0.55 }), acc = mat(c2 || '#34383c', { roughness: 0.5, metalness: 0.5 });
      const tank = (x, z, r, hh) => { CY(g, mat('#6f6c66', { roughness: 0.95 }), x, 0, z, r * 1.12, 0.05, 24); CY(g, m, x, 0.05, z, r, hh, 24); CY(g, acc, x, hh, z, r * 1.02, 0.05, 24); CY(g, mat('#2b2d30', { roughness: 0.5 }), x, hh + 0.05, z, r * 0.9, 0.02, 20, r * 0.3); CY(g, acc, x + r * 0.7, 0.3, z, 0.025, 0.18, 8).rotation.x = Math.PI / 2; CY(g, mat('#e8892f', { roughness: 0.6 }, 'med'), x + r * 0.8, 0.25, z, 0.03, 0.12, 8); for (let i = 0; i < 2; i++) CY(g, acc, x, 0.05 + hh * (0.3 + i * 0.4), z, r * 1.015, 0.03, 24); };
      if (form === 0) tank(0, 0, 0.5, 1.1);
      else if (form === 1) { tank(-0.45, 0, 0.42, 1.0); tank(0.45, 0, 0.42, 1.0); CY(g, acc, 0, 0.35, 0, 0.025, 0.9, 8).rotation.z = Math.PI / 2; }
      else if (form === 2) { CY(g, mat('#6f6c66', { roughness: 0.95 }), 0, 0, 0, 0.5, 0.05, 22); CY(g, mat(c, { roughness: 0.6 }), 0, 0.05, 0, 0.4, 0.2, 22); CY(g, acc, 0, 0.25, 0, 0.32, 0.04, 22); CY(g, mat('#2b2d30', { roughness: 0.5 }, 'med'), 0, 0.29, 0, 0.1, 0.02, 12); CY(g, mat('#c9c6bd', { roughness: 0.8 }, 'high'), 0.6, 0.0, 0.0, 0.05, 0.35, 8); B(g, mat('#1b6ec2', { roughness: 0.6 }, 'high'), 0.55, 0.3, -0.03, 0.65, 0.35, 0.03); }
      else { const prof = [[0.12, 0], [0.4, 0.1], [0.5, 0.45], [0.42, 0.85], [0.2, 1.1], [0.16, 1.35], [0.28, 1.5], [0.3, 1.55]]; const me = new T.Mesh(new T.LatheGeometry(prof.map((q) => new T.Vector2(q[0], q[1])), 22), m); me.castShadow = true; g.add(me); CY(g, acc, 0, 0.0, 0.0, 0.14, 0.05, 14); B(g, mat('#2b2d30', { roughness: 0.5 }, 'med'), -0.04, 0.2, 0.45, 0.04, 0.26, 0.52); }
    }
  });

  /* ---------- laistymo sistema ---------- */
  SK.defineNew({
    cat: 'sk-laistymas', id: 'aplinka-laistymo-sistema', name: 'Laistymo sistema', w: 400, d: 400, h: 30, base: 'APL-44', eur: [400, 1100, 3200], prefer: 'rear', kw: 'laistymas purkstuvai automatika vejos',
    forms: ['Purkštuvai', 'Lašelinis laistymas', 'Valdiklis su žarnos rite'], pal: [['juoda', '#26282b', '#2f7fc4'], ['žalia', '#3f6b4a', '#8bd3ff'], ['pilka', '#7d8185', '#5aa6c4'], ['mėlyna', '#2f7fc4', '#bfe6ff']],
    box: false,
    model(g, w, d, h, c, c2, form) {
      const hw = w / 2, hd = d / 2, m = mat(c, { roughness: 0.6 }), spray = mat(c2 || '#8bd3ff', { roughness: 0.1, transparent: true, opacity: 0.35, glow: '#9fe3ff' }, 'high');
      if (form === 0) { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = -hw * 0.5 + i * hw, z = -hd * 0.5 + j * hd; CY(g, m, x, 0, z, 0.04, 0.12, 10); CY(g, mat('#2b2d30', {}), x, 0.12, z, 0.02, 0.05, 8); const jet = new T.Mesh(new T.ConeGeometry(1.4, 0.8, 12, 1, true, 0, Math.PI), spray); jet.position.set(x, 0.5, z); jet.rotation.y = i * Math.PI / 2 + j * Math.PI; g.add(jet); } for (let i = 0; i < 2; i++) B(g, mat('#17191b', { roughness: 0.8 }, 'med'), -hw * 0.5 + i * hw - 0.01, 0.003, -hd * 0.5, -hw * 0.5 + i * hw + 0.01, 0.008, hd * 0.5); }
      else if (form === 1) { for (let i = 0; i < 6; i++) { const z = -hd + 0.3 + (i * (d - 0.6)) / 5; B(g, mat('#17191b', { roughness: 0.8 }), -hw + 0.2, 0.004, z - 0.008, hw - 0.2, 0.014, z + 0.008); for (let k = 0; k < 12; k++) CY(g, mat('#2f7fc4', { roughness: 0.6 }, 'med'), -hw + 0.4 + k * ((w - 0.8) / 11), 0.01, z, 0.012, 0.012, 6); } B(g, mat('#17191b', { roughness: 0.8 }), -hw + 0.2, 0.004, -hd + 0.2, -hw + 0.22, 0.014, hd - 0.2); B(g, m, -hw - 0.2, 0, -0.2, -hw + 0.1, 0.35, 0.2); B(g, mat('#2f7fc4', { roughness: 0.6 }, 'med'), -hw - 0.18, 0.2, 0.2, -hw + 0.08, 0.3, 0.205); }
      else { B(g, m, -0.25, 0, -0.15, 0.25, 0.45, 0.15); B(g, mat('#e8f1ea', { roughness: 0.4 }, 'med'), -0.2, 0.3, 0.15, 0.2, 0.4, 0.155); const rl = new T.Mesh(new T.TorusGeometry(0.28, 0.07, 8, 22), mat('#3f6b4a', { roughness: 0.7 })); rl.position.set(0.9, 0.38, 0); rl.rotation.y = Math.PI / 2; g.add(rl); CY(g, mat('#2b2d30', {}), 0.9, 0, 0, 0.05, 0.1, 8); B(g, mat('#3f6b4a', { roughness: 0.7 }, 'high'), 0.85, 0.0, 0.0, 2.4, 0.03, 0.05); for (let i = 0; i < 3; i++) { const x = 1.4 + i * 0.9; CY(g, mat('#2b2d30', {}, 'high'), x, 0, 0.4, 0.04, 0.15, 8); } }
    }
  });

  /* ---------- šildoma lauko danga / sniego tirpdymas ---------- */
  SK.defineNew({
    cat: 'sk-sildoma-danga', id: 'aplinka-sildoma-lauko-danga', name: 'Šildoma lauko danga (sniego tirpdymas)', w: 300, d: 500, h: 4, base: 'APL-44', eur: [1800, 4200, 9500], prefer: 'house', kw: 'sildoma danga sniego tirpdymas ledas',
    forms: ['Trinkelės', 'Betoninės plokštės', 'Granito plokštės'], pal: [['pilka', '#8b8d90', '#e8892f'], ['grafitas', '#4b4f54', '#e8892f'], ['smėlio', '#b9aa8a', '#d84a3a'], ['raudona', '#9a5a48', '#e8892f']],
    box: false,
    model(g, w, d, h, c, c2, form) {
      const hw = w / 2, hd = d / 2, y = 0.04;
      B(g, mat(c, { roughness: form === 2 ? 0.35 : 0.85 }), -hw, 0.0, -hd, hw, y, hd);
      const n = form === 0 ? 14 : form === 1 ? 5 : 4, joint = mat(lighten(c, -0.35), { roughness: 0.9 }, 'med');
      for (let i = 1; i < Math.round(n * d / w); i++) B(g, joint, -hw, y, -hd + (d * i) / Math.round(n * d / w) - 0.006, hw, y + 0.002, -hd + (d * i) / Math.round(n * d / w) + 0.006);
      for (let i = 1; i < n; i++) B(g, joint, -hw + (w * i) / n - 0.006, y, -hd, -hw + (w * i) / n + 0.006, y + 0.002, hd);
      B(g, mat('#3b3e42', { roughness: 0.6, metalness: 0.5 }, 'med'), -hw, 0.0, hd, hw, y + 0.004, hd + 0.12); for (let i = 0; i < 20; i++) B(g, mat('#17191b', {}, 'med'), -hw + 0.1 + i * (w - 0.2) / 19, y + 0.004, hd + 0.02, -hw + 0.13 + i * (w - 0.2) / 19, y + 0.006, hd + 0.1);
      const tb = mat(c2 || '#e8892f', { roughness: 0.4, transparent: true, opacity: 0.55, glow: '#ff9a40' }, 'high'); for (let i = 0; i < 9; i++) B(g, tb, -hw + 0.15, y + 0.003, -hd + 0.2 + i * (d - 0.4) / 8, hw - 0.15, y + 0.005, -hd + 0.2 + i * (d - 0.4) / 8 + 0.03);
      B(g, mat('#2b2d30', { roughness: 0.5 }, 'med'), hw + 0.1, 0.0, -hd, hw + 0.3, 0.9, -hd + 0.15); B(g, mat('#34d37a', { glow: '#34d37a' }, 'high'), hw + 0.12, 0.7, -hd + 0.15, hw + 0.2, 0.74, -hd + 0.16);
    }
  });
})();
