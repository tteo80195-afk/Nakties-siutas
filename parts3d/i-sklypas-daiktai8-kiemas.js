/* ================= KIEMO MAKSIMUMAS 1 (agentas L, grafikos kartelė): lauko virtuvė, pergolė, laužavietė, šiltnamis, pakelti daržo lysvės =================
 * Pakeičia „dėžučių“ modelius turtingais: PBR medžiagos (betonas / akmuo / mediena iš triukšmo normalių žemėlapių), suapvalinti kraštai, lapų kortelės, vijokliai,
 * šviesos girliandos (naktį), vazonai, įranga. Perrašomos pagrindinės formos (SK.variantOf stilius 0 ir nurodytos), likusios – senos (ST) išlieka.
 * Žiemą (sniego režimas) – sniego kepurės (i-sklypas-daiktai9-kiemas2.js SK.snow). Bendri statybiniai blokai: SK.yard. */
(function () {
  const N = window.N = window.N || {}, T = window.THREE;
  if (!N || !T || !N.SkDaiktai || !N.SkDaiktai.plant) return;
  const SK = N.SkDaiktai, P = SK.plant, { mat, B, CY, SPH, lighten } = SK.kit, rng = P.rng, TAU = Math.PI * 2;
  const Y = SK.yard = SK.yard || {};
  const add = (g, geo, m, sh) => { const me = new T.Mesh(geo, m); me.castShadow = sh !== false; me.receiveShadow = true; g.add(me); return me; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const lum = (c) => { const o = new T.Color(c); return 0.2126 * o.r + 0.7152 * o.g + 0.0722 * o.b; };

  /* ---------- medžiagos ---------- */
  const conc = (c, id) => { try { return N._matOf({ tex: 'concrete', color: c, id: 'ky-c' + (id || '') + c }); } catch (e) { return mat(c, { roughness: 0.9 }); } };
  const brick = (c) => { try { return N._matOf({ tex: 'brick', color: c, id: 'ky-b' + c }); } catch (e) { return mat(c, { roughness: 0.9 }); } };
  const steel = (c, r) => mat(c || '#b9bdc2', { roughness: r == null ? 0.3 : r, metalness: 0.9 });
  const glassM = () => mat('#d7ecf2', { roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.26, side: T.DoubleSide, envMapIntensity: 1.6 });
  const wood = (c, id) => P.wood(c, id), stone = (c, id) => P.stone(c, id);
  const rb = (...a) => SK.rbox(...a);
  Y.conc = conc; Y.brick = brick; Y.steel = steel; Y.glass = glassM;

  /* ---------- bendri blokai ---------- */
  /** Šviesų girlianda tarp dviejų taškų (kabanti kreivė, kaitrinės lemputės, naktį švyti). */
  Y.garland = (g, a, b, sag, n, glow) => {
    const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push(new T.Vector3(lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t))); }
    const cv = new T.CatmullRomCurve3(pts); add(g, new T.TubeGeometry(cv, 30, 0.004, 4, false), mat('#222426', { roughness: 0.7 }), false);
    const gm = mat('#fff4d6', { glow: glow || '#ffd08a', roughness: 0.4 });
    for (let i = 1; i < n; i++) { const p = cv.getPointAt(i / n); const s = add(g, new T.SphereGeometry(0.022, 10, 8), gm, false); s.position.set(p.x, p.y - 0.03, p.z); }
  };
  /** Vijoklis: lapų debesėliai į viršų ant stulpo (x,z) + kabantys žiedų kekių lapai (wisteria) iš sijos. */
  Y.vine = (g, x, z, h, seed, flowers) => {
    const R = rng(seed), fm = P.foliageMat('#4a7a35'), fm2 = P.cardMat(P.foliageTex(), '#6c9a46', 'med', 'vn');
    for (let i = 0; i < 9; i++) { const y = 0.2 + (h - 0.35) * (i / 8); P.cardCloud(g, x + (R() - 0.5) * 0.06, y, z + (R() - 0.5) * 0.06, 0.17, 0.24, 0.17, 30, 0.16, fm, seed * 7 + i); }
    P.cardCloud(g, x, h - 0.1, z, 0.45, 0.16, 0.45, 50, 0.17, fm2, seed * 5); P.cardCloud(g, x, h - 0.12, z, 0.4, 0.14, 0.4, 40, 0.17, fm, seed * 6);
    if (flowers) { const m = P.cardMat(P.petalTex(3), flowers, 'med', 'hang'); const geoOf = () => { const q = new T.PlaneGeometry(0.11, 0.42); q.translate(0, -0.21, 0); const uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); return q; };
      for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) { const q = geoOf(); q.rotateY(k * Math.PI / 2 + R()); const me = add(g, q, m, false); me.position.set(x + (R() - 0.5) * 0.5, h - 0.06 - R() * 0.06, z + (R() - 0.5) * 0.5); } }
  };
  /** Vaikščiojimo „kėdė“ (lauko valgomasis): rėmas + suapvalinta sėdynė. */
  Y.chair = (g, x, y, z, ry, col, fr) => {
    const gr = new T.Group(); gr.position.set(x, y, z); gr.rotation.y = ry; g.add(gr); const fm = mat(fr || '#2a2c2e', { roughness: 0.5, metalness: 0.6 }), cm = mat(col, { roughness: 0.9 });
    for (const sx of [-0.19, 0.19]) for (const sz of [-0.19, 0.19]) CY(gr, fm, sx, 0, sz, 0.014, 0.44, 6);
    rb(gr, cm, 0.44, 0.05, 0.44, 0, 0.44, 0, 0, 0, 0.06); rb(gr, cm, 0.42, 0.34, 0.04, 0, 0.5, -0.21, 0, 0, 0.05);
    for (const sx of [-0.19, 0.19]) CY(gr, fm, sx, 0.44, -0.21, 0.012, 0.4, 6);
  };
  /** Stalas: suapvalinta viršutinė plokštė + koja(-os). */
  Y.table = (g, x, y, z, w, d, m1, m2, round) => {
    if (round) { const t = add(g, new T.CylinderGeometry(w / 2, w / 2, 0.04, 28), m1, true); t.position.set(x, y + 0.74, z); CY(g, m2, x, y, z, 0.04, 0.72, 10); CY(g, m2, x, y, z, 0.22, 0.02, 16); }
    else { rb(g, m1, w, 0.045, d, x, y + 0.73, z, 0, 0, 0.03); for (const sx of [-1, 1]) for (const sz of [-1, 1]) CY(g, m2, x + sx * (w / 2 - 0.08), y, z + sz * (d / 2 - 0.08), 0.03, 0.73, 6); }
  };
  /** Dviejų lygių kupolinis stogelis (kepsninės dūdai): hemisfera. */
  Y.dome = (g, m, x, y, z, r, ry) => { const me = add(g, new T.SphereGeometry(r, 28, 12, 0, TAU, 0, Math.PI / 2), m, true); me.position.set(x, y, z); me.scale.set(1, ry || 0.8, 1); return me; };
  /** Daržovių rozetė (salotos/kopūstas): pliušas iš kortelių. */
  Y.rosette = (g, x, y, z, r, col, seed) => P.cardCloud(g, x, y + r * 0.45, z, r, r * 0.5, r, 12, r * 1.2, P.foliageMat(col), seed);

  const override = (cat, forms) => {
    const prev = SK.FX[cat];
    const fn = (g, w, d, h, c, def, it) => { const v = SK.variantOf(cat, c) || [], st = v[3] || 0; const f = forms[st]; if (f) return f(g, w, d, h, c, v[2], v); return prev(g, w, d, h, c, def, it); };
    N.FURN_EXT[cat] = SK.FX[cat] = fn;
  };
  Y.override = override;

  /* ================= 1) LAUKO VIRTUVĖ ================= */
  function kitchenBase(g, w, d, h, c, c2, f) {
    const hw = w / 2, hd = d / 2, bh = h - 0.05, dark = lum(c) < 0.25, body = conc(c, 'kit'), topM = stone(c2 && c2 !== c ? c2 : lighten(c, 0.35), 'kt'), ch = steel('#c9cdd1', 0.25), dk = mat('#23252a', { roughness: 0.55, metalness: 0.4 }), R = rng(7);
    B(g, dk, -hw + 0.02, 0, -hd + 0.04, hw - 0.02, 0.1, hd - 0.04); // cokolis
    B(g, body, -hw, 0.1, -hd, hw, bh, hd - 0.02);
    const n = Math.max(3, Math.round(w / 0.5)), pw = w / n;
    for (let i = 0; i < n; i++) { const x = -hw + pw * (i + 0.5), drawer = i % 3 === 1; rb(g, mat(lighten(c, dark ? 0.08 : -0.05), { roughness: 0.55 }), pw - 0.03, bh - 0.16, 0.03, x, 0.13, hd - 0.03, 0, 0, 0.012);
      if (drawer) { B(g, dk, x - pw / 2 + 0.03, 0.12 + (bh - 0.16) * 0.52, hd - 0.004, x + pw / 2 - 0.03, 0.12 + (bh - 0.16) * 0.52 + 0.012, hd + 0.01); }
      const hy = drawer ? bh - 0.12 : bh - 0.2; const hb = add(g, new T.CylinderGeometry(0.008, 0.008, 0.16, 6), ch, false); hb.rotation.z = Math.PI / 2; hb.position.set(x, hy, hd + 0.03); }
    rb(g, topM, w + 0.06, 0.05, d + 0.06, 0, bh, 0, 0, 0, 0.02);
    return { hw, hd, bh, topM, body, ch, dk, R, n };
  }
  const grill = (g, x, z, y, gw, gd) => {
    const ss = steel('#b3b7bb', 0.28), dk = mat('#1b1c1e', { roughness: 0.5, metalness: 0.5 });
    rb(g, ss, gw, 0.1, gd, x, y, z, 0, 0, 0.02); // korpusas
    for (let i = 0; i < 18; i++) B(g, dk, x - gw / 2 + 0.04 + i * (gw - 0.08) / 17 - 0.004, y + 0.1, z - gd / 2 + 0.05, x - gw / 2 + 0.04 + i * (gw - 0.08) / 17 + 0.004, y + 0.115, z + gd / 2 - 0.05);
    const lid = rb(g, ss, gw, 0.14, gd * 0.55, x, y + 0.1, z - gd * 0.12, 0, 0, 0.05); lid.rotation.x = -0.75; lid.position.z = z - gd * 0.3; lid.position.y = y + 0.18;
    const hnd = add(g, new T.CylinderGeometry(0.012, 0.012, gw * 0.6, 6), mat('#202224', { roughness: 0.4 }), false); hnd.rotation.z = Math.PI / 2; hnd.position.set(x, y + 0.3, z - gd * 0.08); hnd.rotation.x = 0;
    const th = add(g, new T.CylinderGeometry(0.03, 0.03, 0.02, 14), mat('#e8e8e8', { roughness: 0.3 }), false); th.rotation.x = Math.PI / 2; th.position.set(x - gw * 0.3, y + 0.2, z + 0.1);
  };
  const sink = (g, x, z, y, c) => { const m = steel('#a9adb1', 0.22); B(g, mat('#1b1d20', { roughness: 0.4 }), x - 0.28, y - 0.0, z - 0.2, x + 0.28, y + 0.004, z + 0.2); B(g, m, x - 0.3, y - 0.001, z - 0.22, x + 0.3, y + 0.002, z - 0.2); B(g, m, x - 0.3, y - 0.001, z + 0.2, x + 0.3, y + 0.002, z + 0.22);
    const pts = [new T.Vector3(x, y, z - 0.26), new T.Vector3(x, y + 0.22, z - 0.26), new T.Vector3(x, y + 0.34, z - 0.2), new T.Vector3(x, y + 0.3, z - 0.08)]; add(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 16, 0.013, 8, false), steel('#d3d7db', 0.15), true); };
  const backsplash = (g, K, c, w, d, h, shelf) => { const { hw, hd, bh } = K; const ws = conc(lighten(c, 0.1), 'bk'); B(g, ws, -hw, h, -hd, hw, h + 0.5, -hd + 0.07);
    rb(g, wood('#8a5b3a', 'kshelf'), w * 0.7, 0.04, 0.18, w * 0.05, h + 0.32, -hd + 0.16, 0, 0, 0.01);
    for (let i = 0; i < 4; i++) { const b = CY(g, mat(['#2f6b3a', '#6b3a2a', '#d8c28a', '#2a4f6b'][i], { roughness: 0.2, transparent: true, opacity: 0.9 }, 'med'), w * 0.05 - w * 0.2 + i * 0.1, h + 0.34, -hd + 0.16, 0.025, 0.2, 10); }
    P.pot(g, hw - 0.3, h + 0.34, -hd + 0.16, 0.09, 0.14, '#8a5a3a'); P.cardCloud(g, hw - 0.3, h + 0.34 + 0.2, -hd + 0.16, 0.12, 0.1, 0.12, 14, 0.1, P.foliageMat('#4e8a3a'), 11); };
  const stool = (g, x, z, c) => { const m = mat(c, { roughness: 0.8 }), fm = steel('#222', 0.4); const s = add(g, new T.CylinderGeometry(0.17, 0.17, 0.06, 20), m, true); s.position.set(x, 0.74, z); for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + 0.78; const l = CY(g, fm, x + Math.cos(a) * 0.12, 0, z + Math.sin(a) * 0.12, 0.012, 0.72, 6); l.rotation.z = Math.cos(a) * 0.06; l.rotation.x = -Math.sin(a) * 0.06; } add(g, new T.TorusGeometry(0.13, 0.008, 6, 16), fm, false).position.set(x, 0.28, z); };
  override('sk-virtuve', {
    0(g, w, d, h, c, c2, v) { const K = kitchenBase(g, w, d, h, c, c2, 0), { hw, hd, bh } = K; grill(g, -w * 0.12, 0, h, Math.min(0.9, w * 0.32), d * 0.62); sink(g, -hw + 0.55, 0, h, c); backsplash(g, K, c, w, d, h, true);
      B(g, mat('#c9cdd1', { roughness: 0.3, metalness: 0.9 }, 'med'), w * 0.2, h, -0.12, w * 0.2 + 0.28, h + 0.025, 0.14); for (let i = 0; i < 2; i++) CY(g, mat('#1b1c1e', { roughness: 0.4 }, 'med'), w * 0.26 + i * 0.12, h + 0.025, 0.0, 0.03, 0.012, 10); // šoninis degiklis
      rb(g, wood('#8a5b3a', 'cutb'), 0.38, 0.025, 0.28, w * 0.38, h + 0.026, 0.05, 0.2, 0, 0.01); },
    2(g, w, d, h, c, c2, v) { const K = kitchenBase(g, w, d * 0.7, h, c, c2, 2), hd = d / 2; g.children.forEach((o) => { o.position.z -= d * 0.15; }); grill(g, -w * 0.18, -d * 0.15, h, Math.min(0.9, w * 0.3), d * 0.46); sink(g, w * 0.28, -d * 0.15, h, c);
      const topM = stone(c2 && c2 !== c ? c2 : lighten(c, 0.35), 'kt'); rb(g, topM, w * 0.96, 0.05, 0.3, 0, h - 0.0, d * 0.5 - 0.1, 0, 0, 0.02); for (const sx of [-1, 1]) B(g, mat(c, { roughness: 0.8 }), sx * w * 0.46 - 0.04, 0, d * 0.5 - 0.22, sx * w * 0.46 + 0.04, h, d * 0.5 - 0.02);
      for (let i = 0; i < 4; i++) stool(g, lerp(-w * 0.34, w * 0.34, i / 3), d * 0.5 + 0.12, ['#3a3d42', '#8a5b3a', '#3a3d42', '#8a5b3a'][i]); },
    3(g, w, d, h, c, c2, v) { const K = kitchenBase(g, w, d, h, c, c2, 3), { hw, hd, bh } = K; const bm = brick(/E7D|aa|d/i.test(c) ? '#b0644a' : '#9a5a44'); const ox = -w * 0.18;
      B(g, bm, ox - 0.5, h, -hd, ox + 0.5, h + 0.12, hd - 0.04); Y.dome(g, bm, ox, h + 0.12, -0.02, 0.46, 0.85); // kupolas
      B(g, mat('#181716', { roughness: 0.95 }), ox - 0.17, h + 0.14, hd - 0.12, ox + 0.17, h + 0.36, hd - 0.03); B(g, mat('#ff9a3a', { glow: '#ff7a1a' }), ox - 0.14, h + 0.14, hd - 0.1, ox + 0.14, h + 0.3, hd - 0.09);
      CY(g, mat('#3a3a3c', { roughness: 0.6, metalness: 0.6 }), ox, h + 0.55, -0.1, 0.07, 0.4, 14); CY(g, mat('#2a2a2c', { roughness: 0.6, metalness: 0.6 }), ox, h + 0.95, -0.1, 0.09, 0.05, 14);
      for (let i = 0; i < 5; i++) { const lg = add(g, new T.CylinderGeometry(0.05, 0.05, 0.36, 8), wood('#7a5636', 'log'), true); lg.rotation.z = Math.PI / 2; lg.position.set(w * 0.3, 0.2 + (i % 2) * 0.1, 0.05 + (i - 2) * 0.01); }
      sink(g, w * 0.36, 0, h, c); },
  });

  /* ================= 2) PERGOLĖ su vijokliais, girlandomis ir valgomuoju ================= */
  const pergolaBody = (g, w, d, h, c, form) => {
    const hw = w / 2, hd = d / 2, frame = lum(c) > 0.5 || /B98452|6E4526|8A5A3A/i.test(c) ? wood(c, 'perg') : mat(c, { roughness: 0.4, metalness: 0.7 }), p = 0.075;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const px = sx * (hw - 0.1), pz = sz * (hd - 0.1); rb(g, frame, p * 2, h, p * 2, px, 0, pz, 0, 0, 0.012); B(g, mat('#2a2c2e', { roughness: 0.5, metalness: 0.7 }), px - 0.1, 0, pz - 0.1, px + 0.1, 0.02, pz + 0.1); // pagrindo plokštė
      for (const [dx, dz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) CY(g, steel('#7a7d80', 0.4), px + dx * 0.07, 0.02, pz + dz * 0.07, 0.01, 0.02, 6); }
    for (const sz of [-1, 1]) rb(g, frame, w - 0.1, 0.22, 0.09, 0, h - 0.22, sz * (hd - 0.1), 0, 0, 0.01);
    for (const sx of [-1, 1]) { rb(g, frame, 0.09, 0.2, d - 0.1, sx * (hw - 0.1), h - 0.4, 0, 0, 0, 0.01); } // skersinės apačioje
    if (form === 0 || form === 3) { const n = Math.max(8, Math.round(w / 0.28)); for (let i = 0; i <= n; i++) { const x = -hw + 0.06 + ((w - 0.12) * i) / n; rb(g, frame, 0.04, 0.1, d + 0.4, x, h - 0.02, 0, 0, 0, 0.008); } }
    else if (form === 1) { const n = Math.max(9, Math.round(w / 0.2)); const lm = mat(lighten(c, 0.05), { roughness: 0.35, metalness: 0.6 }); for (let i = 0; i < n; i++) { const x = -hw + 0.12 + ((w - 0.24) * (i + 0.5)) / n, s = rb(g, lm, (w - 0.24) / n - 0.025, 0.02, d - 0.15, x, h - 0.1, 0, 0, 0, 0.008); s.rotation.x = 0.0; s.rotation.z = 0.5; } }
    else if (form === 2) { add(g, new T.BoxGeometry(w - 0.1, 0.012, d - 0.1), glassM(), false).position.set(0, h - 0.02, 0); for (let i = 0; i <= 4; i++) B(g, frame, -hw + 0.05 + (w - 0.1) * i / 4 - 0.02, h - 0.03, -hd + 0.05, -hw + 0.05 + (w - 0.1) * i / 4 + 0.02, h - 0.01, hd - 0.05); }
    return { hw, hd, frame };
  };
  const pergolaDecor = (g, w, d, h, vinec) => {
    const hw = w / 2, hd = d / 2, R = rng(5);
    // vijokliai ant dviejų stulpų + kabantys žiedai ant sijos
    Y.vine(g, -(hw - 0.1), hd - 0.1, h, 3, vinec); Y.vine(g, hw - 0.1, hd - 0.1, h, 4, vinec); Y.vine(g, -(hw - 0.1), -(hd - 0.1), h, 5, vinec); Y.vine(g, hw - 0.1, -(hd - 0.1), h, 6, vinec);
    for (let k = 0; k < 3; k++) P.cardCloud(g, lerp(-hw * 0.5, hw * 0.5, k / 2), h + 0.03, lerp(-hd * 0.4, hd * 0.4, (k % 2)), w * 0.2, 0.08, d * 0.22, 60, 0.18, P.foliageMat('#4f8238'), 21 + k);
    for (let k = 0; k < 5; k++) { const m = P.cardMat(P.petalTex(3), vinec, 'med', 'hang'); const q = new T.PlaneGeometry(0.11, 0.45); q.translate(0, -0.225, 0); const uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); for (let j = 0; j < 2; j++) { const qq = q.clone(); qq.rotateY(j * Math.PI / 2); const me = add(g, qq, m, false); me.position.set(lerp(-hw * 0.6, hw * 0.6, k / 4), h - 0.1, -hd + 0.1); } }
    // girliandos tarp sijų
    Y.garland(g, [-hw + 0.1, h - 0.2, hd - 0.1], [hw - 0.1, h - 0.2, hd - 0.1], 0.22, 14); Y.garland(g, [-hw + 0.1, h - 0.2, -hd + 0.1], [hw - 0.1, h - 0.2, -hd + 0.1], 0.22, 14);
    Y.garland(g, [-hw + 0.1, h - 0.2, 0], [hw - 0.1, h - 0.2, 0], 0.3, 14); P.poolLight(g, 0, 0, Math.min(w, d) * 0.7, 0.02, '#ffc874', 0.5);
    // valgomasis po stogu: stalas ir kėdės (vid./aukšta)
    const dg = new T.Group(); g.add(dg); const tm = wood('#8a5b3a', 'ptab'), lg = mat('#2a2c2e', { roughness: 0.5, metalness: 0.6 }); Y.table(dg, 0, 0, 0, Math.min(1.8, w * 0.5), 0.9, tm, lg, false);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) Y.chair(dg, lerp(-0.6, 0.6, i / 2) * Math.min(1, w / 3.6), 0, s * 0.62, s > 0 ? Math.PI : 0, '#8a8d90');
    rb(dg, mat('#e9e4d8', { roughness: 0.95 }), 0.5, 0.01, 0.22, 0, 0.775, 0, 0, 0, 0.01); P.pot(dg, 0.2, 0.775, 0, 0.07, 0.1, '#a89572'); P.cardCloud(dg, 0.2, 0.775 + 0.2, 0, 0.1, 0.1, 0.1, 12, 0.09, P.foliageMat('#4e8a3a'), 31);
    toTier(dg, 'med');
  };
  const tierCache = new Map();
  const toTier = (grp, tier) => grp.traverse((o) => { if (!o.isMesh || !o.material || (o.material.userData && o.material.userData.glTier)) return; const k = o.material.uuid + tier; let m = tierCache.get(k); if (!m) { m = o.material.clone(); m.userData = Object.assign({}, o.material.userData, { glTier: tier, cached: true }); if (m.userData.winterKind && P.MATS) P.MATS.push({ m, base: new T.Color(m.userData.baseHex) }); tierCache.set(k, m); } o.material = m; });
  Y.toTier = toTier;
  const PERG = (form) => (g, w, d, h, c, c2, v) => { const vc = /bal|white|F2F2|e9/i.test(c) ? '#c8b8f0' : '#a88ad4'; pergolaBody(g, w, d, h, c, form); pergolaDecor(g, w, d, h, vc); };
  override('sk-pergola', { 0: PERG(0), 1: PERG(1), 2: PERG(2) });

  /* ================= 3) LAUŽAVIETĖ su suoliukais ================= */
  const logBench = (g, x, z, ry, L, c) => { const gr = new T.Group(); gr.position.set(x, 0, z); gr.rotation.y = ry; g.add(gr); const wm = wood(c || '#7a5636', 'lb');
    const lg = add(gr, new T.CylinderGeometry(0.16, 0.17, L, 14), wm, true); lg.rotation.z = Math.PI / 2; lg.position.y = 0.34; // rąstas suolas
    for (const sx of [-1, 1]) CY(gr, stone('#7d7f7b', 'lbs'), sx * (L / 2 - 0.2), 0, 0, 0.1, 0.2, 10, 0.12);
    const cut = add(gr, new T.CircleGeometry(0.15, 14), wood('#c9a070', 'lbc'), false); cut.rotation.y = Math.PI / 2; cut.position.set(L / 2 + 0.001, 0.34, 0); };
  Y.fireRing = (g, r, c) => { const sm = stone(c || '#7b7a74', 'fr'); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; P.rock(g, sm, Math.cos(a) * r, 0, Math.sin(a) * r, 0.1, 400 + i, 1.0, a); } };
  override('sk-lauzaviete', {
    0(g, w, d, h, c, c2, v) { const r = Math.min(w, d) / 2 * 0.55; const m = /8A4B2A|B9BDC2|1F2022/i.test(c) ? mat(c, { roughness: 0.6, metalness: 0.7 }) : conc(c, 'fp');
      const bowl = add(g, new T.LatheGeometry([[0, 0.12], [r * 0.8, 0.14], [r, 0.3], [r * 1.04, h - 0.1], [r, h], [r * 0.9, h], [r * 0.9, h - 0.12], [r * 0.7, 0.2], [0, 0.18]].map((q) => new T.Vector2(q[0], q[1])), 36), m, true); bowl.material.side = T.DoubleSide;
      for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.4; B(g, m, -0.03, 0, -0.03, 0.03, 0.14, 0.03).position.set(Math.cos(a) * r * 0.7, 0.07, Math.sin(a) * r * 0.7); }
      for (let i = 0; i < 6; i++) { const lg = add(g, new T.CylinderGeometry(0.04, 0.045, 0.5, 8), wood('#4a3626', 'flog'), true); lg.position.set(Math.cos(i * 1.05) * 0.07, h - 0.02, Math.sin(i * 1.05) * 0.07); lg.rotation.set(Math.cos(i * 1.05) * 0.7, 0, -Math.sin(i * 1.05) * 0.7); lg.rotation.order = 'XZY'; }
      P.flame(g, 0, h - 0.04, 0, 1.4); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.78; logBench(g, Math.cos(a) * (r + 1.0), Math.sin(a) * (r + 1.0), -a + Math.PI / 2, 1.2); } Y.fireRing(g, r + 0.35, '#8a867e'); },
    3(g, w, d, h, c, c2, v) { const r = Math.min(w, d) / 2 * 0.45; Y.fireRing(g, r, '#7b7a74'); const ash = add(g, new T.CircleGeometry(r - 0.1, 24), mat('#1d1b19', { roughness: 1 }), false); ash.rotation.x = -Math.PI / 2; ash.position.y = 0.03;
      for (let i = 0; i < 5; i++) { const lg = add(g, new T.CylinderGeometry(0.04, 0.045, 0.5, 8), wood('#4a3626', 'flog'), true); lg.position.set(Math.cos(i * 1.26) * 0.08, 0.14, Math.sin(i * 1.26) * 0.08); lg.rotation.set(Math.cos(i * 1.26) * 0.9, 0, -Math.sin(i * 1.26) * 0.9); lg.rotation.order = 'XZY'; }
      P.flame(g, 0, 0.08, 0, 1.5); const nb = 3; for (let i = 0; i < nb; i++) { const a = i * TAU / nb + 0.5; logBench(g, Math.cos(a) * (r + 0.95), Math.sin(a) * (r + 0.95), -a + Math.PI / 2, 1.4, '#8a6a46'); } P.poolLight(g, 0, 0, r * 3.2, 0.025, '#ff9a3c', 0.8); },
  });

  /* ================= 4) ŠILTNAMIS ================= */
  function greenhouse(g, w, d, h, c, c2, form) {
    const hw = w / 2, hd = d / 2, wh = h * 0.62, fr = /medin/i.test('') ? wood(c, 'gh') : mat(c, { roughness: 0.4, metalness: 0.75 }), gl = glassM(), pw = 0.035;
    rb(g, conc('#8a867e', 'ghb'), w + 0.12, 0.14, d + 0.12, 0, 0, 0, 0, 0, 0.02); // pamatai
    // sienų stiklas, stulpeliai
    const bays = Math.max(3, Math.round(d / 0.7)), bw = Math.max(2, Math.round(w / 0.7));
    for (let i = 0; i <= bays; i++) for (const sx of [-1, 1]) B(g, fr, sx * hw - pw / 2, 0.14, -hd + (d * i) / bays - pw / 2, sx * hw + pw / 2, wh, -hd + (d * i) / bays + pw / 2);
    for (let i = 0; i <= bw; i++) for (const sz of [-1, 1]) B(g, fr, -hw + (w * i) / bw - pw / 2, 0.14, sz * hd - pw / 2, -hw + (w * i) / bw + pw / 2, wh, sz * hd + pw / 2);
    for (const sx of [-1, 1]) add(g, new T.BoxGeometry(0.006, wh - 0.14, d), gl, false).position.set(sx * hw, 0.14 + (wh - 0.14) / 2, 0);
    for (const sz of [-1, 1]) add(g, new T.BoxGeometry(w, wh - 0.14, 0.006), gl, false).position.set(0, 0.14 + (wh - 0.14) / 2, sz * hd);
    for (const y of [0.14, wh * 0.5, wh]) { for (const sx of [-1, 1]) B(g, fr, sx * hw - 0.02, y - 0.015, -hd, sx * hw + 0.02, y + 0.015, hd); for (const sz of [-1, 1]) B(g, fr, -hw, y - 0.015, sz * hd - 0.02, hw, y + 0.015, sz * hd + 0.02); }
    // dvišlaitis stogas
    const rise = h - wh, slopeLen = Math.hypot(hw + 0.05, rise);
    for (const s of [-1, 1]) { const gp = add(g, new T.BoxGeometry(slopeLen, 0.006, d + 0.06), gl, false); gp.position.set(s * hw / 2, wh + rise / 2, 0); gp.rotation.z = -s * Math.atan2(rise, hw); }
    for (let i = 0; i <= bays; i++) { const z = -hd + (d * i) / bays; for (const s of [-1, 1]) { const r = B(g, fr, -slopeLen / 2, -0.015, -0.015, slopeLen / 2, 0.015, 0.015); r.position.set(s * hw / 2, wh + rise / 2, z); r.rotation.z = -s * Math.atan2(rise, hw); } }
    B(g, fr, -0.03, h - 0.02, -hd - 0.03, 0.03, h + 0.03, hd + 0.03); /* ventiliacija – ant stogo pusės */ 
    // durys (priekis +z)
    B(g, fr, -0.3, 0.14, hd - 0.02, 0.3, 0.16, hd + 0.03); B(g, fr, -0.3, 0.14, hd - 0.02, -0.28, wh - 0.1, hd + 0.03); B(g, fr, 0.28, 0.14, hd - 0.02, 0.3, wh - 0.1, hd + 0.03); const hn = add(g, new T.CylinderGeometry(0.008, 0.008, 0.2, 6), steel('#ddd', 0.2), false); hn.position.set(0.2, 0.9, hd + 0.04);
    // viduje: stalai ir augalai
    const tm = wood('#9a7a52', 'ghtab'), zon = [-hw * 0.5, hw * 0.5];
    for (const zx of zon) { rb(g, tm, 0.6, 0.04, d * 0.8, zx, 0.8, -0.05, 0, 0, 0.01); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, tm, zx + sx * 0.26 - 0.02, 0.14, -0.05 + sz * d * 0.37 - 0.02, zx + sx * 0.26 + 0.02, 0.8, -0.05 + sz * d * 0.37 + 0.02);
      const n = Math.max(3, Math.round(d * 0.8 / 0.35)); for (let i = 0; i < n; i++) { const z = lerp(-d * 0.35, d * 0.35, i / (n - 1)) - 0.05; P.pot(g, zx, 0.82, z, 0.12, 0.14, ['#b4663c', '#8a5a3a', '#6f7478'][i % 3]); const tom = i % 2 === 0; P.cardCloud(g, zx, 0.82 + (tom ? 0.42 : 0.22), z, tom ? 0.16 : 0.2, tom ? 0.34 : 0.14, tom ? 0.16 : 0.2, tom ? 26 : 14, 0.13, P.foliageMat(tom ? '#4d7f36' : '#6a9a44'), 60 + i); if (tom) { for (let k = 0; k < 4; k++) SPH(g, mat('#c8402c', { roughness: 0.4 }, 'med'), zx + (k % 2 - 0.5) * 0.15, 0.82 + 0.28 + k * 0.08, z + (k > 1 ? 0.1 : -0.08), 0.032, 1, 1, 1); CY(g, wood('#9a7a52', 'stake'), zx, 0.82, z, 0.01, 0.7, 5); } } }
    CY(g, mat('#5a8a3a', { roughness: 0.6 }, 'med'), 0, 0.14, 0.0, 0.0, 0.0, 4); P.poolLight(g, 0, 0, Math.max(w, d) * 0.65, 0.16, '#ffe0a8', 0.45);
    // lietaus bakas ir laistytuvas lauke
    const bar = add(g, new T.CylinderGeometry(0.22, 0.2, 0.7, 16), mat('#2f5f48', { roughness: 0.6 }), true); bar.position.set(hw + 0.28, 0.35, -hd + 0.3); const wc = add(g, new T.CylinderGeometry(0.07, 0.06, 0.16, 12), steel('#8aa0a8', 0.4), true); wc.position.set(hw + 0.3, 0.08, -hd + 0.7);
  }
  override('sk-siltnamis', { 0: (g, w, d, h, c, c2, v) => greenhouse(g, w, d, h, c, c2, 0) });
  Y.greenhouse = greenhouse; Y.kitchenBase = kitchenBase; Y.sink = sink; Y.grill = grill; Y.backsplash = backsplash; Y.stool = stool; Y.pergolaDecor = pergolaDecor; Y.logBench = logBench; Y.beds = beds;

  /* ================= 5) PAKELTOS DARŽO LYSVĖS ================= */
  function beds(g, w, d, h, c, c2, form) {
    const hw = w / 2, hd = d / 2, R = rng(13), n = form === 3 ? 3 : 1, bw = form === 3 ? (w - 0.3) / 3 : w, steelM = /corten|8A4B2A|b4663c/i.test(c);
    const frameM = form === 1 ? mat('#8a4b2a', { roughness: 0.65, metalness: 0.7 }) : wood(c, 'bed'), soil = P.gravelMat('#4a3526', 'bsoil' + form, null);
    for (let b = 0; b < n; b++) { const cx = n === 1 ? 0 : -hw + 0.1 + bw / 2 + b * (bw + 0.15), x0 = cx - bw / 2, x1 = cx + bw / 2, bh = form === 2 ? 0.8 : 0.42;
      // lentos
      const lay = Math.round(bh / 0.14); for (let k = 0; k < lay; k++) { const y = k * (bh / lay); rb(g, frameM, bw, bh / lay - 0.006, 0.04, cx, y, -hd + 0.02, 0, 0, 0.006); rb(g, frameM, bw, bh / lay - 0.006, 0.04, cx, y, hd - 0.02, 0, 0, 0.006); rb(g, frameM, 0.04, bh / lay - 0.006, d - 0.08, x0 + 0.02, y, 0, 0, 0, 0.006); rb(g, frameM, 0.04, bh / lay - 0.006, d - 0.08, x1 - 0.02, y, 0, 0, 0, 0.006); }
      for (const sx of [x0, x1]) for (const sz of [-hd, hd]) rb(g, frameM, 0.07, bh + 0.04, 0.07, sx + (sx === x0 ? 0.035 : -0.035), 0, sz + (sz < 0 ? 0.035 : -0.035), 0, 0, 0.008);
      B(g, mat('#2a1d14', { roughness: 1 }), x0 + 0.04, 0.02, -hd + 0.04, x1 - 0.04, bh - 0.04, hd - 0.04);
      const sy = bh - 0.04; const sm = new T.Mesh(new T.PlaneGeometry(bw - 0.08, d - 0.08), soil); sm.rotation.x = -Math.PI / 2; sm.position.set(cx, sy + 0.005, 0); sm.receiveShadow = true; g.add(sm);
      // augalai: eilės
      const rows = Math.max(2, Math.round((d - 0.2) / 0.28)), cols = Math.max(3, Math.round((bw - 0.2) / 0.3));
      for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const x = lerp(x0 + 0.15, x1 - 0.15, cols > 1 ? j / (cols - 1) : 0.5), z = lerp(-hd + 0.14, hd - 0.14, rows > 1 ? i / (rows - 1) : 0.5), kind = (i + b) % 3;
        if (kind === 0) Y.rosette(g, x, sy, z, 0.11, ['#6fa84a', '#8cc05a', '#9c4a52'][j % 3], 100 + i * 9 + j);
        else if (kind === 1) { P.cardCloud(g, x, sy + 0.22, z, 0.13, 0.22, 0.13, 20, 0.12, P.foliageMat('#4d7f36'), 200 + i * 9 + j); CY(g, wood('#9a7a52', 'stake'), x, sy, z, 0.008, 0.5, 5); for (let k = 0; k < 3; k++) SPH(g, mat('#cf4a30', { roughness: 0.4 }, 'med'), x + (k - 1) * 0.04, sy + 0.12 + k * 0.08, z + 0.07, 0.03, 1, 1, 1); }
        else P.cardCloud(g, x, sy + 0.1, z, 0.1, 0.08, 0.1, 10, 0.11, P.foliageMat('#7aa84a'), 300 + i * 9 + j); }
      // lašelinė laistymo žarna
      const pts = []; for (let i = 0; i <= 10; i++) pts.push(new T.Vector3(cx - bw / 2 + 0.1 + (bw - 0.2) * i / 10, sy + 0.02, -hd + 0.2 + Math.sin(i * 0.9) * 0.04)); add(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 20, 0.007, 5, false), mat('#202224', { roughness: 0.6 }, 'med'), false);
    }
    // lentelės su pavadinimais
    for (let i = 0; i < 2; i++) { const st = CY(g, wood('#9a7a52', 'stake'), -hw + 0.35 + i * 0.8, 0.4, hd - 0.1, 0.008, 0.22, 4); rb(g, wood('#e8e0cc', 'lab'), 0.12, 0.08, 0.008, -hw + 0.35 + i * 0.8, 0.58, hd - 0.1, 0, 0, 0.004); }
    CY(g, steel('#8aa0a8', 0.4), hw + 0.2, 0, -hd + 0.1, 0.08, 0.14, 12);
  }
  override('sk-lysves', { 0: (g, w, d, h, c, c2, v) => beds(g, w, d, h, c, c2, 0), 1: (g, w, d, h, c, c2, v) => beds(g, w, d, h, c, c2, 1), 2: (g, w, d, h, c, c2, v) => beds(g, w, d, h, c, c2, 2), 3: (g, w, d, h, c, c2, v) => beds(g, w, d, h, c, c2, 3) });
})();
