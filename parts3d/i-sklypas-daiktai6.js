/* ================= VISKAS NAMUOSE – SKLYPAS, 6 dalis (agentas L): ūkiniai pastatai (kritika 31 d) =================
 * Tvartas, atskiras garažas, daržinė, malkinė (+ šiltnamis jau yra: sk-siltnamis). 12 variantų (formos × paletė), 3 kainų lygiai, 3D (bazė / med / high),
 * kolizija, sklypo skydelis. Sienos ir stogai – PBR medžiagos iš a-core (N._matOf: lentos / čerpės / skarda, normalės + šiurkštumas). */
(function () {
  const N = window.N = window.N || {}, T = window.THREE;
  if (!N || !T || !N.SkDaiktai || !N.SkDaiktai.defineNew) return;
  const SK = N.SkDaiktai, { mat, B, CY, SPH, lighten } = SK.kit;
  const TX = (tex, col, id) => { try { return N._matOf ? N._matOf({ tex, color: col, id: 'skt-' + id + col }) : mat(col); } catch (e) { return mat(col); } };
  const WALL = (c, kind) => (kind === 'plaster' ? TX('plaster', c, 'pl') : kind === 'brick' ? TX('brick', c, 'br') : kind === 'metal' ? TX('seam', c, 'se') : TX('sidingV', c, 'sv'));
  const ROOF = (c, kind) => (kind === 'metal' ? TX('seam', c, 'rs') : TX('rooftile', c, 'rt'));
  const dark = (c) => lighten(c, -0.35);
  function gable(g, rm, x0, x1, z0, z1, y0, rise, ov) { // dvišlaitis stogas išilgai x
    const hd = (z1 - z0) / 2, zc = (z0 + z1) / 2, L = Math.hypot(hd + ov, rise);
    for (const sz of [-1, 1]) { const rf = B(g, rm, x0 - ov, -0.03, 0, x1 + ov, 0.03, L); rf.position.set(0, y0 + rise / 2, zc + sz * (hd + ov) / 2); rf.rotation.x = sz * Math.atan2(rise, hd + ov); }
  }
  function gableEnds(g, wm, x0, x1, z0, z1, y0, rise) { // frontonai
    for (const sx of [x0, x1]) { const tri = new T.Mesh(new T.BufferGeometry(), wm); const zc = (z0 + z1) / 2, a = [sx, y0, z0], b = [sx, y0, z1], c = [sx, y0 + rise, zc]; tri.geometry.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...b], 3)); tri.geometry.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1, 0, 0, 0.5, 1, 1, 0], 2)); tri.geometry.computeVertexNormals(); tri.castShadow = true; g.add(tri); }
  }
  const win = (g, x, y, z, ww, hh, axis) => { const gl = mat('#cfe8ee', { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.4 }, 'med'), fr = mat('#2f3236', { roughness: 0.6 }, 'med'); if (axis === 'z') { B(g, gl, x - ww / 2, y, z, x + ww / 2, y + hh, z + 0.012); B(g, fr, x - ww / 2 - 0.03, y - 0.03, z - 0.005, x + ww / 2 + 0.03, y, z + 0.03); B(g, fr, x - ww / 2 - 0.03, y + hh, z - 0.005, x + ww / 2 + 0.03, y + hh + 0.03, z + 0.03); } else { B(g, gl, x, y, z - ww / 2, x + 0.012, y + hh, z + ww / 2); } };

  /* ---------- tvartas ---------- */
  SK.defineNew({
    cat: 'sk-tvartas', id: 'aplinka-tvartas', name: 'Tvartas', w: 800, d: 500, h: 450, base: 'APL-44', eur: [9000, 22000, 58000], prefer: 'rear', kw: 'tvartas ukinis pastatas gyvuliai arkliai sodyba',
    forms: ['Medinis su pastoge', 'Plytų su mansarda', 'Modernus juodas', 'Su aptvaru'], pal: [['raudonas', '#8a3a2c', '#4a4d52'], ['natūralus medis', '#b98452', '#5b3a2a'], ['pilkas', '#8b8e92', '#2f3236']],
    model(g, w, d, h, c, c2, form) {
      const hw = w / 2, hd = d / 2, wh = h * 0.62, rise = h - wh, kind = form === 1 ? 'brick' : form === 2 ? 'metal' : 'wood', wm = WALL(form === 2 ? '#2d3033' : c, kind), rm = ROOF(form === 2 ? '#26282b' : c2 || '#4a4d52', form === 2 ? 'metal' : 'tile');
      B(g, mat('#74726c', { roughness: 0.95 }), -hw - 0.05, 0, -hd - 0.05, hw + 0.05, 0.12, hd + 0.05); B(g, wm, -hw, 0.12, -hd, hw, wh, hd); gableEnds(g, wm, -hw, hw, -hd, hd, wh, rise); gable(g, rm, -hw, hw, -hd, hd, wh, rise, 0.4);
      const dc = mat(dark(c), { roughness: 0.8 }); for (const sx of [-1, 0, 1]) B(g, dc, sx * hw * 0.5 - 0.8, 0.12, hd, sx * hw * 0.5 + 0.8, 2.6, hd + 0.05); // ratiniai vartai (3)
      for (const sx of [-1, 1]) B(g, mat('#2b2d30', { metalness: 0.7 }, 'med'), sx * hw * 0.5 - 0.8, 1.2, hd + 0.05, sx * hw * 0.5 + 0.8, 1.26, hd + 0.07);
      B(g, dc, -0.7, wh + 0.2, hd - 0.02, 0.7, wh + 1.5, hd + 0.04); // šieno liukas
      for (let i = 0; i < 4; i++) win(g, -hw + 1.0 + i * (w - 2.0) / 3, 1.6, -hd - 0.012, 0.6, 0.5, 'z');
      if (form === 1) { for (const sx of [-1, 1]) { const dr = B(g, wm, -0.6, wh, -0.02, 0.6, wh + rise * 0.7, 0.02); dr.position.set(sx * hw * 0.55, 0, hd - 0.03); dr.visible = true; B(g, mat('#cfe8ee', { roughness: 0.05, transparent: true, opacity: 0.4 }, 'med'), sx * hw * 0.55 - 0.3, wh + 0.2, hd + 0.02, sx * hw * 0.55 + 0.3, wh + 0.9, hd + 0.03); } }
      if (form === 3) { const px = hw + 0.1; for (let i = 0; i <= 8; i++) B(g, mat('#8a5a35', { roughness: 0.9 }), px + i * 0.9 - 0.04, 0, -hd, px + i * 0.9 + 0.04, 1.4, -hd + 0.08); B(g, mat('#8a5a35', { roughness: 0.9 }), px, 0.5, -hd, px + 7.2, 0.6, -hd + 0.06); B(g, mat('#8a5a35', { roughness: 0.9 }), px, 1.1, -hd, px + 7.2, 1.2, -hd + 0.06); B(g, mat('#c9b27a', { roughness: 1 }), px, 0, -hd, px + 7.2, 0.02, hd); }
      for (let i = 0; i < 6; i++) B(g, mat('#c9b27a', { roughness: 1 }, 'high'), -hw + 0.6 + (i % 3) * 0.55, wh + 0.3 + Math.floor(i / 3) * 0.3, 0.2 + rnd(i) * 0.2, -hw + 1.0 + (i % 3) * 0.55, wh + 0.55 + Math.floor(i / 3) * 0.3, 0.45 + rnd(i) * 0.2); // šieno ryšuliai viršuje (matosi pro liuką – dekoratyviai)
    }
  });
  const rnd = (i) => { const x = Math.sin(i * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); };

  /* ---------- atskiras garažas ---------- */
  SK.defineNew({
    cat: 'sk-garazas', id: 'aplinka-atskiras-garazas', name: 'Atskiras garažas', w: 600, d: 600, h: 330, base: 'APL-44', eur: [8500, 19000, 48000], prefer: 'gate', kw: 'garazas atskiras automobilis pastatas',
    forms: ['Vienvietis', 'Dvivietis', 'Su dirbtuve', 'Plokščiu stogu'], pal: [['balta', '#e8e4da', '#7a3f31'], ['pilka', '#8b8e92', '#3a3d41'], ['juoda', '#2d3033', '#26282b']],
    model(g, w, d, h, c, c2, form) {
      const bw = form === 0 ? Math.min(w, 3.6) : w, hw = bw / 2, hd = d / 2, flat = form === 3, wh = flat ? h : h * 0.72, rise = h - wh;
      const wm = WALL(c, 'plaster'), rm = ROOF(c2 || '#4a4d52', flat ? 'metal' : 'tile');
      B(g, mat('#74726c', { roughness: 0.95 }), -hw - 0.05, 0, -hd - 0.05, hw + 0.05, 0.1, hd + 0.05); B(g, wm, -hw, 0.1, -hd, hw, wh, hd);
      if (flat) { const rf = B(g, rm, -hw - 0.2, wh, -hd - 0.3, hw + 0.2, wh + 0.12, hd + 0.3); rf.rotation.x = 0.03; B(g, mat('#2b2d30', { roughness: 0.6 }), -hw - 0.2, wh - 0.1, hd - 0.02, hw + 0.2, wh, hd + 0.28); } else { gableEnds(g, wm, -hw, hw, -hd, hd, wh, rise); gable(g, rm, -hw, hw, -hd, hd, wh, rise, 0.35); }
      const gate = TX('seam', form === 2 ? lighten(c, -0.1) : '#d9d9d6', 'gd'), n = form === 1 ? 2 : 1, gw = (form === 1 ? bw : bw) / (form === 2 ? 1.6 : 1) / n - 0.3;
      for (let k = 0; k < n; k++) { const cx = (n === 1 ? (form === 2 ? -hw * 0.3 : 0) : (k ? 1 : -1) * hw * 0.5); B(g, gate, cx - gw / 2, 0.1, hd, cx + gw / 2, 2.25, hd + 0.06); for (let i = 1; i < 5; i++) B(g, mat('#a8a8a4', { roughness: 0.5, metalness: 0.4 }, 'med'), cx - gw / 2, 0.1 + i * 0.43, hd + 0.06, cx + gw / 2, 0.12 + i * 0.43, hd + 0.075); B(g, mat('#2f3236', { roughness: 0.6 }), cx - gw / 2 - 0.05, 0.1, hd, cx - gw / 2, 2.3, hd + 0.07); B(g, mat('#2f3236', { roughness: 0.6 }), cx + gw / 2, 0.1, hd, cx + gw / 2 + 0.05, 2.3, hd + 0.07); B(g, mat('#2f3236', { roughness: 0.6 }), cx - gw / 2 - 0.05, 2.25, hd, cx + gw / 2 + 0.05, 2.32, hd + 0.07); }
      if (form === 2) { B(g, mat(dark(c), { roughness: 0.8 }), hw * 0.55 - 0.5, 0.1, hd, hw * 0.55 + 0.5, 2.05, hd + 0.05); win(g, hw * 0.55, 1.2, hd + 0.05, 0.7, 0.6, 'z'); win(g, hw - 0.01, 1.2, 0.0, 1.0, 0.6, 'x'); }
      win(g, -hw - 0.012, 1.3, 0.0, 1.0, 0.6, 'x'); B(g, mat('#2b2d30', { roughness: 0.5 }, 'med'), -0.4, wh - 0.4, hd + 0.02, 0.4, wh - 0.1, hd + 0.08); B(g, mat('#fff4dc', { glow: '#ffd9a0' }, 'high'), -0.3, wh - 0.35, hd + 0.08, 0.3, wh - 0.3, hd + 0.1);
    }
  });

  /* ---------- daržinė ---------- */
  SK.defineNew({
    cat: 'sk-darzine', id: 'aplinka-darzine', name: 'Daržinė', w: 1000, d: 600, h: 600, base: 'APL-44', eur: [12000, 28000, 72000], prefer: 'rear', kw: 'darzine siena ukinis pastatas sodyba',
    forms: ['Klasikinė (laužtas stogas)', 'Atvira šieno pastogė', 'Metalinė', 'Su antru aukštu'], pal: [['tamsiai ruda', '#5a3a2a', '#4a4d52'], ['pilka', '#8b8e92', '#2f3236'], ['raudona', '#8a3a2c', '#3a3d41']],
    model(g, w, d, h, c, c2, form) {
      const hw = w / 2, hd = d / 2, wh = h * 0.5, kind = form === 2 ? 'metal' : 'wood', wm = WALL(c, kind), rm = ROOF(form === 2 ? '#4a4d52' : c2 || '#4a4d52', form === 2 ? 'metal' : 'tile');
      B(g, mat('#74726c', { roughness: 0.95 }), -hw - 0.05, 0, -hd - 0.05, hw + 0.05, 0.12, hd + 0.05);
      if (form === 1) { // atvira pastogė: stulpai + stogas
        for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) B(g, mat('#6b4a2b', { roughness: 0.9 }), sx * (hw - 0.2) - 0.1, 0.12, sz * (hd - 0.2) - 0.1, sx * (hw - 0.2) + 0.1, wh + 0.6, sz * (hd - 0.2) + 0.1);
        B(g, wm, -hw, 0.12, -hd, hw, wh + 0.2, -hd + 0.06); gable(g, rm, -hw, hw, -hd, hd, wh + 0.6, h - wh - 0.6, 0.5); for (let i = 0; i < 12; i++) B(g, mat('#c9b27a', { roughness: 1 }, 'med'), -hw + 0.6 + (i % 6) * 1.4, 0.12 + Math.floor(i / 6) * 0.9, -hd + 0.5 + (i % 2) * 0.6, -hw + 1.6 + (i % 6) * 1.4, 0.9 + Math.floor(i / 6) * 0.9, -hd + 1.2 + (i % 2) * 0.6);
        return;
      }
      B(g, wm, -hw, 0.12, -hd, hw, wh, hd);
      // laužtas (gambrel) stogas
      const r1 = (h - wh) * 0.55, r2 = (h - wh) * 0.45, h1 = hd * 0.55, h2 = hd * 0.45;
      for (const sz of [-1, 1]) { const L1 = Math.hypot(h1, r1), a = B(g, rm, -hw - 0.4, -0.03, 0, hw + 0.4, 0.03, L1); a.position.set(0, wh + r1 / 2, sz * (hd - h1 / 2)); a.rotation.x = sz * Math.atan2(r1, h1); const L2 = Math.hypot(h2, r2), b2 = B(g, rm, -hw - 0.4, -0.03, 0, hw + 0.4, 0.03, L2); b2.position.set(0, wh + r1 + r2 / 2, sz * (h2 / 2)); b2.rotation.x = sz * Math.atan2(r2, h2); }
      const gs = mat(c, { roughness: 0.85 }); for (const sx of [-hw, hw]) { const tri = new T.Mesh(new T.BufferGeometry(), wm), P = (z, y) => [sx, y, z]; const pts = [P(-hd, wh), P(hd, wh), P(hd - h1, wh + r1), P(h2, wh + r1 + r2), P(-h2, wh + r1 + r2), P(-hd + h1, wh + r1)]; const idx = [[0, 1, 2], [0, 2, 5], [5, 2, 3], [5, 3, 4]]; const arr = []; idx.forEach((t) => t.forEach((k) => arr.push(...pts[k]))); tri.geometry.setAttribute('position', new T.Float32BufferAttribute(arr, 3)); tri.geometry.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(arr.length / 3 * 2), 2)); tri.geometry.computeVertexNormals(); tri.material = new T.MeshStandardMaterial({ color: c, roughness: 0.85, side: T.DoubleSide }); tri.material.userData.cached = true; g.add(tri); }
      const dc = mat(dark(c), { roughness: 0.8 }); B(g, dc, -1.4, 0.12, hd, 1.4, 3.3, hd + 0.06); B(g, mat('#2b2d30', { metalness: 0.7 }, 'med'), -1.4, 1.6, hd + 0.06, 1.4, 1.66, hd + 0.08); B(g, dc, -0.6, wh + 0.4, hd - 0.02, 0.6, wh + 1.7, hd + 0.04);
      if (form === 3) for (let i = 0; i < 5; i++) win(g, -hw + 1.2 + i * (w - 2.4) / 4, wh - 0.9, -hd - 0.012, 0.6, 0.5, 'z');
      B(g, mat('#c9b27a', { roughness: 1 }, 'high'), hw - 1.8, 0.12, -hd + 0.3, hw - 0.3, 1.2, hd - 0.3);
    }
  });

  /* ---------- malkinė ---------- */
  SK.defineNew({
    cat: 'sk-malkine', id: 'aplinka-malkine-pastogė', name: 'Malkinė', w: 300, d: 150, h: 230, base: 'APL-44', eur: [450, 1600, 5200], prefer: 'house', kw: 'malkine malkos pastoge ukis',
    forms: ['Atvira pastogė', 'Su durimis', 'Prie sienos (šlaitinė)', 'Modernus lentjuosčių'], pal: [['natūrali', '#b98452', '#4a4d52'], ['pilka', '#8b8e92', '#2f3236'], ['juoda', '#2d3033', '#6e4526']],
    model(g, w, d, h, c, c2, form) {
      const hw = w / 2, hd = d / 2, wm = WALL(c, 'wood'), rm = ROOF(c2 || '#4a4d52', 'metal'), post = mat('#6b4a2b', { roughness: 0.9 });
      B(g, mat('#74726c', { roughness: 0.95 }), -hw, 0, -hd, hw, 0.08, hd);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, post, sx * (hw - 0.08) - 0.05, 0.08, sz * (hd - 0.08) - 0.05, sx * (hw - 0.08) + 0.05, h - (sz > 0 ? 0.35 : 0), sz * (hd - 0.08) + 0.05);
      const rf = B(g, rm, -hw - 0.15, -0.025, -hd - 0.15, hw + 0.15, 0.025, hd + 0.2); rf.position.y = h - 0.15; rf.rotation.x = form === 2 ? 0.28 : 0.18; B(g, wm, -hw, 0.08, -hd, hw, h - 0.3, -hd + 0.05);
      for (const sx of [-1, 1]) B(g, wm, sx * hw - 0.025, 0.08, -hd, sx * hw + 0.025, h - 0.4, hd * 0.0 + 0.3);
      for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) CY(g, mat(i % 3 ? '#a4784a' : '#8a5a35', { roughness: 0.95 }, 'med'), -hw + 0.2 + i * (w - 0.4) / 11, 0.1 + r * 0.22, -hd + 0.2 + (r % 2) * 0.12, 0.09, 0.28, 8).rotation.x = Math.PI / 2;
      if (form === 1) { B(g, mat(dark(c), { roughness: 0.8 }), -hw * 0.45, 0.08, hd - 0.02, hw * 0.45, h - 0.5, hd + 0.03); B(g, mat('#2b2d30', { metalness: 0.7 }, 'med'), -0.05, 1.0, hd + 0.03, 0.05, 1.2, hd + 0.06); }
      if (form === 3) for (let i = 0; i < 14; i++) B(g, mat(dark(c), { roughness: 0.8 }), -hw + 0.1 + i * (w - 0.2) / 14, 0.08, hd - 0.03, -hw + 0.1 + i * (w - 0.2) / 14 + 0.12, h - 0.45, hd);
      CY(g, mat('#c9c6bd', { roughness: 0.7 }, 'high'), hw + 0.35, 0.0, 0.2, 0.09, 0.45, 10); B(g, mat('#2b2d30', {}, 'high'), hw + 0.2, 0.0, -0.4, hw + 0.5, 0.35, -0.1);
    }
  });
})();
