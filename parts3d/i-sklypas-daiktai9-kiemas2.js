/* ================= KIEMO MAKSIMUMAS 2 (agentas L): įrankių namelis, sodo tvenkinys, vaikų aikštelė, robotas su stotele, laistymo purkštukai + ŽIEMA =================
 * Turtingi 3D modeliai (PBR mediena / akmuo, lapų kortelės, vandens šeideris). Žiemos režimas: sniego kepurės ant mano daiktų (SK.snow), augalų spalvos išblukinamos,
 * vanduo – ledas. Žiemos vėliava: p.site.time.season === 'winter' arba view._snow > 0 / view.ls.snow (N.SkDaiktai.isWinter(view)) – GRAFIKA-L gali nustatyti savo. */
(function () {
  const N = window.N = window.N || {}, T = window.THREE;
  if (!N || !T || !N.SkDaiktai || !N.SkDaiktai.yard) return;
  const SK = N.SkDaiktai, P = SK.plant, Y = SK.yard, { mat, B, CY, SPH, lighten } = SK.kit, rng = P.rng, TAU = Math.PI * 2;
  const add = (g, geo, m, sh) => { const me = new T.Mesh(geo, m); me.castShadow = sh !== false; me.receiveShadow = true; g.add(me); return me; };
  const lerp = (a, b, t) => a + (b - a) * t, rb = (...a) => SK.rbox(...a), wood = (c, id) => P.wood(c, id), stone = (c, id) => P.stone(c, id);

  /* ================= 6) ĮRANKIŲ NAMELIS ================= */
  function shed(g, w, d, h, c, c2, form) {
    const hw = w / 2, hd = d / 2, wm = wood(c, 'shed'), wm2 = wood(lighten(c, -0.15), 'shed2'), trim = wood(lighten(c, 0.2), 'shedt'), flat = form === 1, wh = flat ? h - 0.18 : h * 0.68, rise = flat ? 0.18 : h - wh;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) rb(g, stone('#8a867e', 'blk'), 0.22, 0.14, 0.22, sx * (hw - 0.15), 0, sz * (hd - 0.15), 0, 0, 0.02);
    B(g, wm2, -hw, 0.14, -hd, hw, 0.2, hd); // grindų sija
    B(g, wm, -hw + 0.02, 0.2, -hd + 0.02, hw - 0.02, wh, hd - 0.02);
    // lentų – lentjuosčių apmušalas (vertikalios lentos ir juostos)
    const nb = Math.round(w / 0.17), nd = Math.round(d / 0.17);
    for (let i = 0; i < nb; i++) { const x = -hw + (w * (i + 0.5)) / nb; B(g, wm2, x - 0.02, 0.2, hd - 0.004, x + 0.02, wh, hd + 0.014); B(g, wm2, x - 0.02, 0.2, -hd - 0.014, x + 0.02, wh, -hd + 0.004); }
    for (let i = 0; i < nd; i++) { const z = -hd + (d * (i + 0.5)) / nd; B(g, wm2, hw - 0.004, 0.2, z - 0.02, hw + 0.014, wh, z + 0.02); B(g, wm2, -hw - 0.014, 0.2, z - 0.02, -hw + 0.004, wh, z + 0.02); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, trim, sx * hw - 0.035, 0.14, sz * hd - 0.035, sx * hw + 0.035, wh + 0.03, sz * hd + 0.035);
    // stogas
    const rm = mat(c2 && c2 !== c ? c2 : '#3c3f43', { roughness: 0.45, metalness: 0.75 }), ov = 0.22;
    if (flat) { rb(g, rm, w + 0.3, 0.07, d + 0.34, 0, wh, 0, 0, 0, 0.02).rotation.z = 0.04; B(g, trim, -hw - 0.15, wh - 0.04, hd + 0.17, hw + 0.15, wh + 0.03, hd + 0.2); }
    else { const L = Math.hypot(hd + ov, rise);
      for (const s of [-1, 1]) { const sl = B(g, rm, -w / 2 - 0.18, -0.025, -L / 2, w / 2 + 0.18, 0.025, L / 2); sl.position.set(0, wh + rise / 2 + 0.02, s * (hd + ov) / 2); sl.rotation.x = s * Math.atan2(rise, hd + ov); for (let i = 0; i < Math.round(w / 0.3); i++) { const rib = B(g, rm, -0.012, 0.02, -L / 2, 0.012, 0.04, L / 2); rib.position.set(-w / 2 + 0.1 + i * 0.3, wh + rise / 2 + 0.02, s * (hd + ov) / 2); rib.rotation.x = s * Math.atan2(rise, hd + ov); } }
      B(g, mat('#2a2c2e', { roughness: 0.4, metalness: 0.8 }), -w / 2 - 0.18, h - 0.005, -0.04, w / 2 + 0.18, h + 0.04, 0.04);
      // frontonas
      const gb = new T.BufferGeometry(); gb.setAttribute('position', new T.Float32BufferAttribute([-hd, 0, 0, hd, 0, 0, 0, rise, 0], 3)); gb.setIndex([0, 1, 2]); gb.computeVertexNormals();
      for (const sx of [-1, 1]) { const f = B(g, wm2, -0.01, 0, -hd, 0.01, rise, hd); f.geometry.dispose(); const tri = new T.Shape(); tri.moveTo(-hd, 0); tri.lineTo(hd, 0); tri.lineTo(0, rise); const eg = new T.ExtrudeGeometry(tri, { depth: 0.03, bevelEnabled: false }); eg.rotateY(Math.PI / 2); f.geometry = eg; f.position.set(sx * (hw - 0.015) - 0.015, wh, 0); } }
    // durys (+z): dvivėrės su Z įstrižainėmis
    const dw = Math.min(1.1, w * 0.5); B(g, trim, -dw / 2 - 0.04, 0.2, hd + 0.01, dw / 2 + 0.04, wh - 0.12, hd + 0.03);
    for (const s of [-1, 1]) { const x0 = s < 0 ? -dw / 2 : 0, x1 = s < 0 ? 0 : dw / 2; B(g, wm, x0 + 0.01, 0.22, hd + 0.02, x1 - 0.01, wh - 0.14, hd + 0.05); const dg = B(g, trim, -0.03, -0.5, 0, 0.03, 0.5, 0.012); dg.position.set((x0 + x1) / 2, (0.22 + wh - 0.14) / 2, hd + 0.056); dg.scale.set(1, 0.95, 1); dg.rotation.z = s * 0.95;
      B(g, trim, x0 + 0.02, 0.3, hd + 0.05, x1 - 0.02, 0.34, hd + 0.062); B(g, trim, x0 + 0.02, wh - 0.28, hd + 0.05, x1 - 0.02, wh - 0.24, hd + 0.062); }
    const hnd = add(g, new T.CylinderGeometry(0.012, 0.012, 0.18, 8), mat('#202224', { roughness: 0.4, metalness: 0.8 }), false); hnd.position.set(0.05, 1.0, hd + 0.08); B(g, mat('#c9a35a', { roughness: 0.3, metalness: 1 }), -0.04, 0.88, hd + 0.05, -0.0, 0.94, hd + 0.08);
    for (const y of [0.4, wh - 0.35]) for (const s of [-1, 1]) B(g, mat('#202224', { roughness: 0.5, metalness: 0.8 }), s * dw / 2 - 0.1 * s - 0.1, y, hd + 0.062, s * dw / 2 + 0.1 * (s > 0 ? 0 : 0), y + 0.04, hd + 0.075);
    // langas šone (-x) su užuolaidų žiedu ir gėlių dėže
    const wz = -0.1, wy = h * 0.35; B(g, trim, -hw - 0.025, wy, wz - 0.4, -hw - 0.005, wy + 0.5, wz + 0.4); add(g, new T.BoxGeometry(0.01, 0.42, 0.72), Y.glass(), false).position.set(-hw - 0.012, wy + 0.25, wz); B(g, trim, -hw - 0.03, wy + 0.24, wz - 0.4, -hw - 0.0, wy + 0.26, wz + 0.4); B(g, trim, -hw - 0.03, wy, wz - 0.01, -hw, wy + 0.5, wz + 0.01);
    rb(g, wood('#7a5636', 'wbox'), 0.18, 0.14, 0.8, -hw - 0.15, wy - 0.18, wz, 0, 0, 0.012); for (let i = 0; i < 4; i++) { P.cardCloud(g, -hw - 0.15, wy - 0.02, wz - 0.3 + i * 0.2, 0.1, 0.07, 0.1, 10, 0.1, P.foliageMat('#4d7f36'), 70 + i); SPH(g, mat(['#d8527a', '#f4f0e8', '#d8527a', '#f0a830'][i], { roughness: 0.6 }, 'med'), -hw - 0.15, wy + 0.04, wz - 0.3 + i * 0.2, 0.035, 1, 0.7, 1); }
    // malkinė (+x): atvira pastogė su rąstų krūva
    rb(g, wm, 0.5, 0.05, d * 0.85, hw + 0.3, 0.04, 0, 0, 0, 0.01); for (let r = 0; r < 4; r++) for (let k = 0; k < 8 - r; k++) { const lg = add(g, new T.CylinderGeometry(0.06, 0.06, d * 0.8, 8), wood('#8a6a46', 'fw'), true); lg.rotation.x = Math.PI / 2; lg.position.set(hw + 0.1 + 0.12 * (k + r * 0.5) * 0.9, 0.12 + r * 0.11, 0); }
    // įrankiai prie sienos ir kitas turinys priekyje
    const tl = (x, col) => { const st = CY(g, wood('#9a7a52', 'hand'), x, 0.3, hd + 0.06, 0.012, 1.1, 6); st.rotation.x = 0.02; B(g, mat(col, { roughness: 0.4, metalness: 0.8 }), x - 0.12, 1.28, hd + 0.04, x + 0.12, 1.31, hd + 0.07); };
    tl(-hw + 0.25, '#6f7478'); tl(-hw + 0.4, '#8a8d90');
    // samtis / karutis
    const wx = hw * 0.55, wzz = hd + 0.42, red = mat('#c4452a', { roughness: 0.5, metalness: 0.4 }, 'med');
    const tray = rb(g, red, 0.62, 0.2, 0.42, wx, 0.3, wzz, 0, 0, 0.05); tray.rotation.x = 0.0; tray.rotation.z = -0.08; const wl = add(g, new T.CylinderGeometry(0.17, 0.17, 0.05, 16), mat('#1d1e20', { roughness: 0.9 }, 'med'), true); wl.rotation.z = Math.PI / 2; wl.position.set(wx + 0.34, 0.17, wzz);
    for (const s of [-1, 1]) { const hdl = B(g, wood('#9a7a52', 'hand'), wx - 0.62, 0.34, wzz + s * 0.17 - 0.015, wx - 0.2, 0.37, wzz + s * 0.17 + 0.015); hdl.rotation.z = 0.12; CY(g, steelM(), wx - 0.2, 0, wzz + s * 0.17, 0.012, 0.3, 6); }
    const wc = add(g, new T.CylinderGeometry(0.07, 0.06, 0.16, 12), mat('#7f9aa3', { roughness: 0.35, metalness: 0.8 }, 'med'), true); wc.position.set(-hw * 0.5, 0.08, hd + 0.28);
    P.poolLight(g, 0, hd + 0.5, 1.2, 0.02, '#ffc874', 0.4); const lamp = mat('#fff4d6', { glow: '#ffd08a' }); SPH(g, lamp, 0, wh + 0.02, hd + 0.17, 0.05, 1, 1, 1);
  }
  Y.override('sk-sandeliukas', { 0: (g, w, d, h, c, c2) => shed(g, w, d, h, c, c2, 0), 1: (g, w, d, h, c, c2) => shed(g, w, d, h, c, c2, 1) });

  /* ================= 7) SODO TVENKINYS su vandens augalais ================= */
  function pond(g, w, d, h, c, c2, form) {
    const rx = w / 2 * 0.9, rz = d / 2 * 0.88, R = rng(form * 5 + 3), wob = (th) => 1 + 0.07 * Math.sin(2 * th + 0.5) + 0.05 * Math.sin(3 * th + 1.7), out = (th, k) => [Math.cos(th) * rx * wob(th) * (k || 1), Math.sin(th) * rz * wob(th) * (k || 1)];
    const bed = add(g, new T.CircleGeometry(1, 40), mat('#1d2a24', { roughness: 1 }), false); bed.rotation.x = -Math.PI / 2; bed.scale.set(rx, rz, 1); bed.position.y = 0.012;
    const wm = SK.waterMat(c || '#3f8f93', 'med', true), segs = 64, rings = 6, pos = [], uv = [], nor = [], idx = [];
    for (let r = 0; r <= rings; r++) for (let s = 0; s <= segs; s++) { const th = s / segs * TAU, q = out(th, r / rings); pos.push(q[0], 0.07, q[1]); uv.push(Math.min(1, (1 - r / rings) * 1.7), 0); nor.push(0, 1, 0); }
    for (let r = 0; r < rings; r++) for (let s = 0; s < segs; s++) { const a = r * (segs + 1) + s, b = a + segs + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setIndex(idx); const wmesh = add(g, geo, wm, false); wmesh.renderOrder = 2;
    // kranto akmenys
    const sm = stone('#7d7a73', 'pnd'); for (let i = 0; i < 34; i++) { const th = (i / 34) * TAU + (R() - 0.5) * 0.06, q = out(th, 1.0 + 0.03 + R() * 0.04); P.rock(g, sm, q[0], 0, q[1], 0.16 + R() * 0.16, 800 + i, 0.8 + R() * 0.5, R() * 6); }
    // lelijos: lapai (su įpjova) ir žiedai
    const padM = (() => { const k = 'pad'; if (!padM.m) { const m = new T.MeshStandardMaterial({ color: '#3f7a3a', roughness: 0.55, side: T.DoubleSide }); m.userData.cached = true; padM.m = m; } return padM.m; });
    for (let i = 0; i < 16; i++) { const th = R() * TAU, rr = Math.sqrt(R()) * 0.7, q = out(th, rr); const pad = add(g, new T.CircleGeometry(0.16 + R() * 0.12, 14, 0.3, 5.7), padM(), false); pad.rotation.x = -Math.PI / 2; pad.rotation.z = R() * 6; pad.position.set(q[0], 0.075, q[1]);
      if (i % 3 === 0) { const f = P.cardMat(P.petalTex(0), i % 2 ? '#f2b6cc' : '#f4f0e8', null, 'lotus'); const fl = add(g, new T.PlaneGeometry(0.2, 0.2), f, false); fl.rotation.x = -Math.PI / 2 + 0.2; fl.position.set(q[0], 0.1, q[1]); } }
    // nendrės ir švendrai (juostos) pakraštyje
    const bl = [], cat = []; for (let i = 0; i < 160; i++) { const th = Math.PI * (1.0 + R() * 0.9) + (form === 1 ? 0.5 : 0), q = out(th, 0.8 + R() * 0.22); bl.push({ x: q[0], z: q[1], h: 0.8 + R() * 0.9, w: 0.025, lean: (R() - 0.5) * 0.5, dir: R() * TAU, bend: 0.3 + R() * 0.5 }); if (i % 9 === 0) cat.push([q[0], q[1], 1.0 + R() * 0.5]); }
    P.blades(g, bl, P.bladeMat('#6f8f4a'), 6);
    cat.forEach(([x, z, hh], i) => { const st = CY(g, mat('#6f8a4a', { roughness: 0.7 }), x, 0.05, z, 0.008, hh, 5); const hd2 = add(g, new T.CylinderGeometry(0.025, 0.025, 0.16, 8), mat('#5a3a24', { roughness: 0.9 }), true); hd2.position.set(x, 0.05 + hh * 0.9, z); });
    // vilkdalgių (vandens lelijų lapų) žolė prie akmenų
    for (let i = 0; i < 7; i++) { const th = R() * TAU, q = out(th, 1.0); P.cardCloud(g, q[0], 0.16, q[1], 0.28, 0.14, 0.28, 18, 0.16, P.foliageMat('#4d8a3a'), 900 + i); }
    // krioklys: akmenų kupstas ir vandens juostos
    const wx = rx * 0.85, wz = -rz * 0.2; for (let i = 0; i < 6; i++) P.rock(g, sm, wx + (R() - 0.5) * 0.5, i * 0.12, wz + (R() - 0.5) * 0.4, 0.3 - i * 0.03, 950 + i, 1.0, R() * 6);
    const fm = new T.MeshStandardMaterial({ color: '#d7f1f7', roughness: 0.05, transparent: true, opacity: 0.55, emissive: '#7fd8ff', emissiveIntensity: 0.0 }); for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new T.Vector3(wx - 0.1 - t * 0.4 + k * 0.08, 0.7 - 0.62 * t * t, wz + (k - 1) * 0.1)); } add(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 14, 0.018, 5, false), fm, false); }
    if (form === 1) { // terasa / pontonas
      const dk = wood('#8a6a46', 'pdk'); for (let i = 0; i < 12; i++) rb(g, dk, 1.8, 0.04, 0.16, -rx * 0.9 - 0.1 + 0.9 * 0, 0.2, 0, 0, 0, 0.01).position.set(-rx * 0.8 - 0.2 + i * 0.2, 0.2, rz * 0.55); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) CY(g, dk, -rx * 0.8 + i * 0.6, 0.0, rz * 0.55 + s * 0.4, 0.04, 0.2, 6); }
    P.poolLight(g, 0, 0, Math.min(rx, rz) * 1.1, 0.02, '#7fd8ff', 0.28);
  }
  Y.override('sk-tvenkinys', { 0: (g, w, d, h, c, c2) => pond(g, w, d, h, '#3f8f93', c2, 0), 1: (g, w, d, h, c, c2) => pond(g, w, d, h, '#3f8f93', c2, 1) });

  /* ================= 8) VAIKŲ AIKŠTELĖ (smėlio dėžė, čiuožykla, namelis, sūpuoklės) ================= */
  function playground(g, w, d, h, c, c2, form) {
    const R = rng(17), hw = w / 2, hd = d / 2, wm = wood('#b98452', 'pg'), wm2 = wood('#8a5b3a', 'pg2'), col = mat(c, { roughness: 0.45 }), col2 = mat(lighten(c, -0.25), { roughness: 0.5 }), post = 0.09;
    const tx = -hw + 0.8, tz = -hd + 0.8, th = 1.2, tw = 1.2;
    const tower = form !== 2, slide = form === 0 || form === 1, sandbox = form !== 3, swing = form === 0 || form === 2;
    if (tower) {
    // bokštas (kairėje), platforma 1,2 m
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) rb(g, wm, post, 2.2, post, tx + sx * tw / 2, 0, tz + sz * tw / 2, 0, 0, 0.012);
    for (let i = 0; i < 7; i++) rb(g, wm2, tw - 0.02, 0.025, 0.15, tx, th - 0.025, tz - tw / 2 + 0.1 + i * 0.16, 0, 0, 0.006); // grindys
    for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) rb(g, wm, 0.025, 0.09, tw, tx + sx * tw / 2, th + 0.1 + i * 0.1, tz, 0, 0, 0.006);
    for (let i = 0; i < 5; i++) rb(g, wm, tw, 0.09, 0.025, tx, th + 0.1 + i * 0.1, tz - tw / 2, 0, 0, 0.006);
    // stogelis
    for (const s of [-1, 1]) { const r = rb(g, col, tw + 0.3, 0.03, 0.78, tx, 2.2, tz + s * 0.32, 0, 0, 0.012); r.rotation.x = s * 0.52; r.position.y = 2.17; } rb(g, col2, tw + 0.32, 0.05, 0.08, tx, 2.34, tz, 0, 0, 0.02);
    // kopėčios ir laipiojimo tinklas
    for (let i = 0; i < 5; i++) { const rg = add(g, new T.CylinderGeometry(0.014, 0.014, 0.5, 8), wm2, true); rg.rotation.z = Math.PI / 2; rg.position.set(tx, 0.2 + i * 0.22, tz + tw / 2 + 0.18 - i * 0.02); } for (const s of [-1, 1]) { const ra = CY(g, wm, tx + s * 0.28, 0, tz + tw / 2 + 0.2, 0.025, 1.3, 6); ra.rotation.x = -0.12; }
    }
    if (tower && slide) {
    // čiuožykla: lenktas kelias + šoniniai bortai
    const sp = [new T.Vector3(tx + tw / 2, th + 0.05, tz), new T.Vector3(tx + tw / 2 + 0.5, th - 0.05, tz), new T.Vector3(tx + tw / 2 + 1.2, th - 0.65, tz), new T.Vector3(tx + tw / 2 + 2.0, 0.1, tz)], cv = new T.CatmullRomCurve3(sp), nn = 24, pos = [], idx = [], uvs = [], nor = [];
    for (let i = 0; i <= nn; i++) { const p = cv.getPointAt(i / nn); for (const dz of [-0.26, 0.26]) { pos.push(p.x, p.y, p.z + dz); uvs.push(dz > 0 ? 1 : 0, i / nn); nor.push(0, 1, 0); } if (i < nn) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); sg.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2)); sg.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); sg.setIndex(idx); sg.computeVertexNormals(); const sl = add(g, sg, mat('#d7dde0', { roughness: 0.2, metalness: 0.3, side: T.DoubleSide }), true);
    for (const dz of [-0.27, 0.27]) { const pts = sp.map((q) => new T.Vector3(q.x, q.y + 0.06, q.z + dz)); add(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, 0.03, 6, false), col, true); }
    }
    if (sandbox) {
    // smėlio dėžė
    const sx0 = hw - 1.0, sz0 = -hd + 0.9, sb = 1.6; for (const [x, z, ww, dd] of [[sx0, sz0 - sb / 2, sb, 0.08], [sx0, sz0 + sb / 2, sb, 0.08], [sx0 - sb / 2, sz0, 0.08, sb], [sx0 + sb / 2, sz0, 0.08, sb]]) rb(g, wm, ww, 0.26, dd, x, 0, z, 0, 0, 0.012);
    const snd = P.noiseMat('#d9c692', 'sand', { seed: 41, blobs: 5, k: 1.6, r0: 0.95, rk: 0.05 }); const sd = new T.Mesh(new T.PlaneGeometry(sb - 0.1, sb - 0.1), snd); sd.rotation.x = -Math.PI / 2; sd.position.set(sx0, 0.2, sz0); sd.receiveShadow = true; g.add(sd); for (let i = 0; i < 6; i++) P.rock(g, snd, sx0 + (R(i) - 0.5) * 1.0, 0.18, sz0 + (R(i + 9) - 0.5) * 1.0, 0.08 + R(i + 3) * 0.1, 1100 + i, 0.5, 0);
    const bucket = add(g, new T.CylinderGeometry(0.08, 0.06, 0.12, 12), mat('#e4552a', { roughness: 0.5 }, 'med'), true); bucket.position.set(sx0 + 0.3, 0.27, sz0 + 0.2); const spd = B(g, mat('#2f6fb4', { roughness: 0.5 }, 'med'), sx0 - 0.4, 0.2, sz0 - 0.2, sx0 - 0.15, 0.215, sz0 - 0.1); spd.rotation.y = 0.5;
    }
    if (swing) {
    // sūpuoklės (dešinėje, priekyje)
    const bx = hw - 1.2, bz = hd - 0.7, sw = 1.9, bh = 2.1; for (const s of [-1, 1]) for (const z of [-1, 1]) { const lg = CY(g, wm, bx + s * (sw / 2 - 0.05), 0, bz + z * 0.5, 0.045, bh, 8); lg.rotation.z = s * 0.1; lg.rotation.x = -z * 0.1; lg.position.x += s * 0.0; }
    const bm = add(g, new T.CylinderGeometry(0.05, 0.05, sw + 0.3, 10), wm2, true); bm.rotation.z = Math.PI / 2; bm.position.set(bx, bh - 0.04, bz);
    for (let i = 0; i < 2; i++) { const x = bx - 0.45 + i * 0.9; for (const s of [-1, 1]) add(g, new T.CylinderGeometry(0.006, 0.006, bh - 0.55, 5), steelM(), false).position.set(x + s * 0.2, bh - 0.04 - (bh - 0.55) / 2, bz); rb(g, mat(i ? '#2f6fb4' : '#e4552a', { roughness: 0.6 }), 0.46, 0.04, 0.2, x, 0.44, bz, 0, 0, 0.015); }
    }
    if (tower && (form === 1 || form === 3)) { // laipiojimo siena su spalvotais griebtuvais (ant bokšto šono) ir kopėtėlėmis
      const wp = rb(g, wood('#c9a070', 'cw'), 0.04, 1.25, 1.1, tx - tw / 2 - 0.2, 0, tz, 0, 0, 0.01); wp.rotation.z = 0.16; wp.position.y = 0.0; for (let i = 0; i < 18; i++) { const hold = add(g, new T.SphereGeometry(0.035, 8, 6), mat(['#e4552a', '#2f6fb4', '#e8c42a', '#3fa35a', '#c44a8a'][i % 5], { roughness: 0.5 }, 'med'), false); hold.position.set(tx - tw / 2 - 0.2 - 0.1 - (0.0), 0.15 + (i % 6) * 0.19, tz - 0.45 + ((i * 5) % 7) * 0.15); hold.scale.set(1.4, 1, 1); }
      const rp = mat('#c9a35a', { roughness: 0.9 }); for (const dz of [-0.45, 0.45]) { const ro = add(g, new T.CylinderGeometry(0.014, 0.014, th + 0.9, 6), rp, false); ro.position.set(tx - tw / 2 - 0.05, (th + 0.9) / 2 - 0.0, tz + dz); }
    }
    if (form === 3) { // lynų tinklas + pusiausvyros rąstas
      const rp = mat('#c9a35a', { roughness: 0.9 }); for (let i = 0; i < 6; i++) { const a = add(g, new T.CylinderGeometry(0.012, 0.012, 1.2, 6), rp, false); a.position.set(tx + tw / 2 + 0.2 + i * 0.0, 0.6, tz - 0.55 + i * 0.22); a.rotation.z = -0.35; a.position.x = tx + tw / 2 + 0.55; } for (let j = 0; j < 5; j++) { const b2 = add(g, new T.CylinderGeometry(0.012, 0.012, 1.2, 6), rp, false); b2.rotation.x = Math.PI / 2; b2.position.set(tx + tw / 2 + 0.55 - j * 0.07, 0.2 + j * 0.22, tz); b2.rotation.z = 0; }
      for (let i = 0; i < 4; i++) { const lg = add(g, new T.CylinderGeometry(0.1, 0.1, 2.2, 12), wood('#8a6a46', 'bal'), true); lg.rotation.z = Math.PI / 2; lg.position.set(hw - 1.4, 0.12 + i * 0.0, hd - 0.7 - i * 0.4); }
    }
    if (form === 2) { // žaidimų namelis
      const hx = -hw + 1.0, hz = -hd + 1.0, W = 1.5, Dp = 1.2, Hh = 1.2, pm = wood('#b98452', 'ph'), pm2 = wood('#8a5b3a', 'ph2');
      for (let i = 0; i < 10; i++) { const x = hx - W / 2 + (W * (i + 0.5)) / 10; B(g, pm2, x - 0.075, 0.05, hz + Dp / 2 - 0.01, x + 0.075, Hh, hz + Dp / 2 + 0.02); B(g, pm2, x - 0.075, 0.05, hz - Dp / 2 - 0.02, x + 0.075, Hh, hz - Dp / 2 + 0.01); }
      for (let i = 0; i < 8; i++) { const z = hz - Dp / 2 + (Dp * (i + 0.5)) / 8; B(g, pm2, hx - W / 2 - 0.02, 0.05, z - 0.075, hx - W / 2 + 0.01, Hh, z + 0.075); B(g, pm2, hx + W / 2 - 0.01, 0.05, z - 0.075, hx + W / 2 + 0.02, Hh, z + 0.075); }
      for (const s of [-1, 1]) { const r = rb(g, mat(c, { roughness: 0.5 }), W + 0.3, 0.035, 0.85, hx, Hh + 0.22, hz + s * 0.33, 0, 0, 0.012); r.rotation.x = s * 0.55; } rb(g, mat(lighten(c, -0.25), { roughness: 0.5 }), W + 0.32, 0.05, 0.08, hx, Hh + 0.5, hz, 0, 0, 0.02);
      B(g, wood('#7a5636', 'phd'), hx - 0.2, 0.05, hz + Dp / 2 + 0.01, hx + 0.2, 0.95, hz + Dp / 2 + 0.04); add(g, new T.BoxGeometry(0.34, 0.3, 0.01), Y.glass(), false).position.set(hx + W / 2 + 0.025, 0.7, hz); rb(g, wood('#7a5636', 'phb'), 0.14, 0.1, 0.5, hx + W / 2 + 0.1, 0.5, hz, 0, 0, 0.01);
      P.cardCloud(g, hx + W / 2 + 0.1, 0.62, hz, 0.1, 0.07, 0.25, 10, 0.1, P.foliageMat('#4d7f36'), 1210); const bn = rb(g, wood('#8a5b3a', 'phbn'), 0.9, 0.05, 0.35, hx, 0.4, hz + Dp / 2 + 0.55, 0, 0, 0.01);
    }
    if (form === 0 || form === 1 || form === 3) {
    // augalai ir kamuolys
    P.cardCloud(g, -hw + 0.1, 0.3, hd - 0.3, 0.35, 0.3, 0.35, 40, 0.18, P.foliageMat('#4f8a3a'), 1200); SPH(g, mat('#e8c42a', { roughness: 0.5 }, 'med'), 0.6, 0.12, hd - 0.4, 0.12, 1, 1, 1);
    }
  }
  const steelM = () => mat('#8a8f94', { roughness: 0.35, metalness: 0.9 });
  Y.override('sk-aikstele', { 0: (g, w, d, h, c, c2) => playground(g, w, d, h, c, c2, 0), 1: (g, w, d, h, c, c2) => playground(g, w, d, h, c, c2, 1), 2: (g, w, d, h, c, c2) => playground(g, w, d, h, c, c2, 2), 3: (g, w, d, h, c, c2) => playground(g, w, d, h, c, c2, 3) });
  Y.shed = shed; Y.pond = pond; Y.playground = playground;

  /* ================= 9) ROBOTINĖ VEJAPJOVĖ su stotele ================= */
  function robot(g, w, d, h, c, c2) {
    const hw = w / 2, hd = d / 2, body = mat(c || '#e4e4e0', { roughness: 0.35, metalness: 0.1 }), dk = mat('#2a2c2e', { roughness: 0.5 }), ac = mat('#e8742a', { roughness: 0.4 });
    // stotelė: pagrindas + stogelis
    rb(g, mat('#3a3d42', { roughness: 0.7 }), 0.46, 0.02, 0.62, 0, 0, -hd + 0.31 + 0.0, 0, 0, 0.01); for (const s of [-1, 1]) rb(g, body, 0.03, 0.22, 0.34, s * 0.19, 0.02, -hd + 0.2, 0, 0, 0.01);
    const roof = rb(g, ac, 0.46, 0.025, 0.4, 0, 0.24, -hd + 0.2, 0, 0, 0.012); roof.rotation.x = 0.12; for (const s of [-1, 1]) B(g, mat('#c9a35a', { roughness: 0.3, metalness: 1 }), s * 0.04 - 0.012, 0.03, -hd + 0.34, s * 0.04 + 0.012, 0.05, -hd + 0.4);
    // robotas stotelėje: lenktas korpusas
    const bs = add(g, new T.SphereGeometry(0.2, 28, 14, 0, TAU, 0, Math.PI / 2), body, true); bs.scale.set(1, 0.55, 1.35); bs.position.set(0, 0.06, -hd + 0.5);
    for (const s of [-1, 1]) { const wl = add(g, new T.CylinderGeometry(0.07, 0.07, 0.05, 18), dk, true); wl.rotation.z = Math.PI / 2; wl.position.set(s * 0.18, 0.07, -hd + 0.58); const hb = add(g, new T.CylinderGeometry(0.035, 0.035, 0.052, 10), steelM(), false); hb.rotation.z = Math.PI / 2; hb.position.copy(wl.position); }
    const fw = add(g, new T.SphereGeometry(0.035, 10, 8), dk, false); fw.position.set(0, 0.04, -hd + 0.28);
    const st = add(g, new T.BoxGeometry(0.1, 0.01, 0.05), ac, false); st.position.set(0, 0.145, -hd + 0.46); const bt = add(g, new T.CylinderGeometry(0.03, 0.03, 0.012, 14), mat('#c8301c', { roughness: 0.4 }), false); bt.position.set(0, 0.155, -hd + 0.55);
    const led = add(g, new T.SphereGeometry(0.012, 8, 6), mat('#6dff8a', { glow: '#6dff8a' }), false); led.position.set(0.06, 0.147, -hd + 0.5); // šviesa
  }
  Y.override('sk-robotas', { 0: robot });

  /* ================= 10) LAISTYMO PURKŠTUKAI ================= */
  function sprinklers(g, w, d, h, c, c2) {
    const hw = w / 2, hd = d / 2, R = rng(9), cap = mat('#2f6f3a', { roughness: 0.5 }), grey = mat('#3a3d42', { roughness: 0.6 }), wm = new T.MeshStandardMaterial({ color: '#e8f6fb', roughness: 0.05, transparent: true, opacity: 0.4, emissive: '#7fd8ff', emissiveIntensity: 0.0 });
    // kampiniai ir centriniai iššokantys purkštukai
    const heads = [[-hw + 0.2, -hd + 0.2, 1], [hw - 0.2, -hd + 0.2, 2], [-hw + 0.2, hd - 0.2, 0], [hw - 0.2, hd - 0.2, 3], [0, 0, -1]];
    heads.forEach(([x, z, q], i) => { CY(g, grey, x, 0, z, 0.05, 0.02, 14); CY(g, cap, x, 0.02, z, 0.035, 0.12, 12); CY(g, steelM(), x, 0.14, z, 0.016, 0.08, 8);
      const arc = (a0, a1, rr, hh) => { for (let k = 0; k < 7; k++) { const a = lerp(a0, a1, k / 6), pts = []; for (let j = 0; j <= 10; j++) { const t = j / 10; pts.push(new T.Vector3(x + Math.cos(a) * rr * t, 0.2 + 4 * hh * t * (1 - t), z + Math.sin(a) * rr * t)); } add(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 12, 0.006, 4, false), wm, false); } };
      if (q === -1) arc(0, TAU * 0.86, 1.6, 0.35); else arc(q * Math.PI / 2 + 0.05, q * Math.PI / 2 + Math.PI / 2 - 0.05, 1.7, 0.3);
      const mist = P.cardMat(P.glowTex(), '#ffffff', 'med', 'mist'); const sp = add(g, new T.PlaneGeometry(0.9, 0.5), mist, false); sp.rotation.x = -Math.PI / 2; sp.position.set(x + (q === -1 ? 0.4 : (q === 1 || q === 3 ? -0.4 : 0.4)), 0.03, z + (q === 0 || q === 1 ? 0.4 : -0.4)); sp.material.opacity = 0.25; sp.material.transparent = true; });
    // vožtuvų dėžė + valdiklis ant stulpo + žarnos ritė
    rb(g, cap, 0.34, 0.1, 0.24, -hw + 0.55, 0, hd - 0.2, 0, 0, 0.012); B(g, grey, -hw + 0.55 - 0.1, 0.1, hd - 0.3, -hw + 0.55 + 0.1, 0.11, hd - 0.1);
    CY(g, steelM(), hw - 0.6, 0, hd - 0.15, 0.025, 1.1, 8); rb(g, mat('#e9e9e4', { roughness: 0.5 }), 0.22, 0.28, 0.1, hw - 0.6, 0.95, hd - 0.2, 0, 0, 0.02); B(g, mat('#3a4a5a', { roughness: 0.2, metalness: 0.2 }), hw - 0.68, 1.1, hd - 0.14, hw - 0.52, 1.2, hd - 0.138); SPH(g, mat('#6dff8a', { glow: '#6dff8a' }, 'med'), hw - 0.55, 1.03, hd - 0.14, 0.01, 1, 1, 1);
    const reel = add(g, new T.TorusGeometry(0.2, 0.035, 8, 22), mat('#2f6f3a', { roughness: 0.6 }, 'med'), true); reel.position.set(hw - 1.1, 0.25, hd - 0.18); const hose = add(g, new T.TorusGeometry(0.17, 0.02, 8, 22), mat('#2a5a3a', { roughness: 0.7 }, 'med'), true); hose.position.set(hw - 1.1, 0.25, hd - 0.18);
    for (let i = 0; i < 30; i++) { const a = R() * TAU; } P.cardCloud(g, hw - 0.3, 0.18, -hd + 0.3, 0.2, 0.15, 0.2, 14, 0.14, P.foliageMat('#4f8a3a'), 1300);
  }
  Y.override('sk-laistymas', { 0: sprinklers });

  /* ================= ŽIEMA: sniego kepurės, išblukę augalai, ledas ================= */
  SK.WINTER_FLAGS = SK.WINTER_FLAGS || [];
  SK.isWinter = (view) => { try { const p = view && view.p; if (p && p.site && p.site.time && p.site.time.season === 'winter') return true; if (view && (view._snow > 0 || (view.ls && view.ls.snow > 0))) return true; return SK.WINTER_FLAGS.some((f) => f(view)); } catch (e) { return false; } };
  const snowMat = () => SK.snowMat || (SK.snowMat = (() => { const m = P.noiseMat('#f4f7fb', 'snow', { seed: 53, blobs: 6, k: 1.4, r0: 0.85, rk: 0.1 }); m.emissive = new T.Color('#dbe8f6'); m.emissiveIntensity = 0.06; m.userData.cached = true; return m; })());
  /** Daikto sniego kepurių aprašas (vietinės koordinatės, m): [x, y_viršaus, z, plotis, gylis, storis, pasukimas_x] */
  const SNOW = {
    'sk-virtuve': (w, d, h) => [[0, h + 0.05, 0, w + 0.06, d + 0.06, 0.06], [0, h + 0.5, -d / 2 + 0.035, w, 0.07, 0.04]],
    'sk-pergola': (w, d, h) => { const o = []; const n = Math.max(8, Math.round(w / 0.28)); for (let i = 0; i <= n; i++) o.push([-w / 2 + 0.06 + ((w - 0.12) * i) / n, h + 0.1, 0, 0.07, d + 0.4, 0.05]); return o; },
    'sk-lauzaviete': (w, d, h) => [[0, h, 0, Math.min(w, d) * 0.55, Math.min(w, d) * 0.55, 0.05, 0, true]],
    'sk-siltnamis': (w, d, h) => [[-w / 4, h * 0.62 + (h * 0.38) / 2 + 0.02, 0, w / 2 + 0.2, d + 0.06, 0.05, 0, false, Math.atan2(h * 0.38, w / 2)], [w / 4, h * 0.62 + (h * 0.38) / 2 + 0.02, 0, w / 2 + 0.2, d + 0.06, 0.05, 0, false, -Math.atan2(h * 0.38, w / 2)]],
    'sk-lysves': (w, d, h) => [[0, 0.46, 0, w - 0.12, d - 0.12, 0.08]],
    'sk-sandeliukas': (w, d, h, form) => { if (form === 1) return [[0, h - 0.1, 0, w + 0.3, d + 0.34, 0.08]]; const wh = h * 0.68, rise = h - wh, ov = 0.22, L = Math.hypot(d / 2 + ov, rise); return [-1, 1].map((s) => [0, wh + rise / 2 + 0.05, s * (d / 2 + ov) / 2, w + 0.4, L, 0.08, 0, false, 0, null, s * Math.atan2(rise, d / 2 + ov)]); },
    'sk-aikstele': (w, d, h) => [[-w / 2 + 0.8, 2.2, -d / 2 + 0.8 - 0.3, 1.5, 0.8, 0.05, 0, false, 0, null, -0.52], [-w / 2 + 0.8, 2.2, -d / 2 + 0.8 + 0.3, 1.5, 0.8, 0.05, 0, false, 0, null, 0.52], [w / 2 - 1.0, 0.21, -d / 2 + 0.9, 1.5, 1.5, 0.06]],
    'sk-robotas': (w, d, h) => [[0, 0.27, -d / 2 + 0.2, 0.46, 0.4, 0.04]],
    'sk-tvenkinys': (w, d, h) => [[0, 0.075, 0, w * 0.8, d * 0.76, 0.02, 0, true, 0, '#cfe6f2']],
    'sk-kubilas': (w, d, h) => [[0, h + 0.04, 0, Math.min(w, d) * 0.9, Math.min(w, d) * 0.9, 0.04, 0, true]],
    'sk-baseinas': (w, d, h) => [[0, 0.03, 0, w * 0.96, d * 0.96, 0.03]],
    'sk-fontanas': (w, d, h) => [[0, 0.44, 0, Math.min(w, d) * 0.85, Math.min(w, d) * 0.85, 0.04, 0, true]],
  };
  SK.snowSpec = SNOW;
  function buildSnow(view) {
    (view._skSnow || []).forEach((s) => { view.root.remove(s); }); view._skSnow = [];
    const p = view.p; if (!p) return; const win = SK.isWinter(view);
    // augalų spalvos
    if (P.setWinter) P.setWinter(win);
    if (!win) return;
    (p.items || []).forEach((it) => {
      const def = N.ITEMS[it.cat]; if (!def) return; const mdl = SK.modelOf ? SK.modelOf(def) : def.model, spec = SNOW[mdl]; if (!spec || (it.level || 0) !== 0) return;
      const dm = N.itemDims(it), w = dm.w / 100, d = dm.d / 100, h = dm.h / 100, gr = new T.Group(), gy = N.Terrain.ground(p, it.x, it.y) / 100;
      const fv = SK.variantOf ? (SK.variantOf(mdl, it.color) || [])[3] : 0; spec(w, d, h, fv || 0).forEach((q) => { const [x, y, z, sw, sd, th, , round, tilt, col, tx] = q; let me; const m = col ? new T.MeshStandardMaterial({ color: col, roughness: 0.25, transparent: true, opacity: 0.85 }) : snowMat(); if (round) { me = new T.Mesh(new T.CylinderGeometry(sw / 2, sw / 2 * 1.04, th, 28), m); me.position.set(x, y + th / 2, z); } else { me = SK.rbox(gr, m, sw, th, sd, x, y, z, 0, 0, Math.min(0.05, th)); if (tilt) { me.rotation.z = tilt; } if (tx) me.rotation.x = tx; } if (round) gr.add(me); me.castShadow = false; me.receiveShadow = true; });
      gr.position.set(it.x / 100, gy, it.y / 100); gr.rotation.y = -((it.rot || 0) * Math.PI) / 180; gr.userData = { stage: 'ground', part: 'snow', disposable: true }; view.root.add(gr); view._skSnow.push(gr);
    });
    view.dirty = true;
  }
  SK.buildSnow = buildSnow;
  { const V = N.View3D && N.View3D.prototype; if (V && !V._skSnowWrapped) { V._skSnowWrapped = true; const rb0 = V.rebuild; V.rebuild = function () { const r = rb0.apply(this, arguments); try { buildSnow(this); } catch (e) { console.error('žiemos sluoksnis', e); } return r; }; } }
})();
