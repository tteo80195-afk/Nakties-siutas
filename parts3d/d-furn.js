
  /* ================= Baldai (procedūriniai modeliai) =================
     Vietinė sistema: plotis w išilgai x (−w/2..w/2), gylis d išilgai z (−d/2 – nugara, +d/2 – priekis),
     aukštis nuo y=0. Matmenys metrais. Plano rot=0: nugara viršuje (−y), priekis žemyn (+y). */
  const GEO = new Map();
  /** BoxGeometry UV – metrais (kaip pastatų paviršiai: tekstūros `repeat` = 1/pasaulio dydis), kad medienos/audinio raštas visur turėtų tikrą mastelį. */
  function uvMetres(g, w, h, d, sx, sy, sz) {
    const uv = g.attributes.uv;
    const faces = [[(sz + 1) * (sy + 1), d, h], [(sz + 1) * (sy + 1), d, h], [(sx + 1) * (sz + 1), w, d], [(sx + 1) * (sz + 1), w, d], [(sx + 1) * (sy + 1), w, h], [(sx + 1) * (sy + 1), w, h]];
    let o = 0;
    // rašto kryptis – išilgai ilgesnės paviršiaus kraštinės (durų plokštės – vertikaliai, stalviršiai – išilgai)
    for (const [n, fu, fv] of faces) { const sw = fv > fu * 1.02; for (let i = o; i < o + n; i++) { const a = uv.getX(i), b = uv.getY(i); if (sw) uv.setXY(i, b * fv, a * fu); else uv.setXY(i, a * fu, b * fv); } o += n; }
    return g;
  }
  // Mažos detalės lygis (LOD): statant „paprastą“ modelio variantą (toli nuo kameros) – be nuožulnų, rečiau suskaidyti apvalumai
  let LOW = false;
  /** Kokybės lygis (N.View3D.quality: 'low' | 'medium' | 'high'; numatyta 'high'): low – be nuožulnų, smulkmenų, kontaktinių šešėlių, LOD 6 m; medium – nuožulnos, pusė smulkmenų, LOD 11 m; high – viskas, LOD 16 m. Pakeitus – N.App.v3.rebuild(). */
  const QL = () => (N.View3D && N.View3D.quality) || 'high';
  const LOD_RADIUS = { low: 6, medium: 11, high: 16 };
  /** Perjungia baldų kokybę ('low' | 'medium' | 'high') ir perstato sceną. */
  const setQuality = (q) => { if (!N.View3D) return; N.View3D.quality = LOD_RADIUS[q] ? q : 'high'; const v = N.App && N.App.v3; if (v && v.rebuild) v.rebuild(); };
  setTimeout(() => { if (N.View3D && !N.View3D.setFurnQuality) N.View3D.setFurnQuality = setQuality; }, 0);
  const clutterK = () => (LOW ? 0 : { low: 0, medium: 0.5, high: 1 }[QL()] || 0); // smulkmenų tankis (knygos, vazos, augalai lentynose)
  let TIER = null;
  let KFS = null; // virtuvės fasado stilius (it.fs): shaker | handleless | groove // kainos lygis statomam daiktui: 'eco' | 'mid' | 'prem' | null
  /** Dėžė su nuožulniomis (apvaliomis) briaunomis: paviršiaus tinklelis su sustojimais briaunos juostoje, viršūnės projektuojamos
      ant „vidinės dėžės + r spindulio“; normalės analitinės (švelnus atspindys briaunoje). m – segmentų skaičius ketvirtyje (1 arba 2). */
  function rboxGeo(w, h, d, r, m) {
    r = Math.max(0.001, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
    m = LOW || QL() === 'low' ? 1 : m || (r >= 0.012 ? 2 : 1);
    const k = 'rb|' + w.toFixed(3) + '|' + h.toFixed(3) + '|' + d.toFixed(3) + '|' + r.toFixed(3) + '|' + m;
    if (GEO.has(k)) return GEO.get(k);
    // sustojimai nuo briaunos: 0 (45°), kampų tan, r (0°) – ašyje [−L/2, ..., +L/2]
    const offs = m === 2 ? [0, r * (1 - Math.tan(Math.PI / 8)), r] : [0, r];
    const stops = (L) => { const a = offs.map((o) => -L / 2 + o), b = offs.slice().reverse().map((o) => L / 2 - o); return a.concat(b); };
    const g = new T.BoxGeometry(w, h, d, offs.length * 2 - 1, offs.length * 2 - 1, offs.length * 2 - 1);
    const pos = g.attributes.position, nor = g.attributes.normal;
    const sx = stops(w), sy = stops(h), sz = stops(d), nn = offs.length * 2;
    // BoxGeometry viršūnės sugeneruotos tolygiai – žemiau pagal vietą perskaičiuojame į sustojimus
    const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
    const snap = (v, arr, L) => { const f = (v + L / 2) / L * (nn - 1); const i = Math.round(f); return arr[Math.max(0, Math.min(nn - 1, i))]; };
    const v = new T.Vector3(), inner = new T.Vector3(), dir = new T.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const fx = Math.abs(Math.abs(v.x) - w / 2) < 1e-6, fy = Math.abs(Math.abs(v.y) - h / 2) < 1e-6, fz = Math.abs(Math.abs(v.z) - d / 2) < 1e-6;
      // koordinatės kitose ašyse (ne paviršiaus) – priskiriamos sustojimui; paviršiaus ašis lieka ant dėžės sienelės
      if (!fx) v.x = snap(v.x, sx, w);
      if (!fy) v.y = snap(v.y, sy, h);
      if (!fz) v.z = snap(v.z, sz, d);
      inner.set(Math.max(-hx, Math.min(hx, v.x)), Math.max(-hy, Math.min(hy, v.y)), Math.max(-hz, Math.min(hz, v.z)));
      dir.copy(v).sub(inner);
      if (dir.lengthSq() > 1e-12) { dir.normalize(); v.copy(inner).addScaledVector(dir, r); nor.setXYZ(i, dir.x, dir.y, dir.z); }
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    uvMetres(g, w, h, d, offs.length * 2 - 1, offs.length * 2 - 1, offs.length * 2 - 1);
    GEO.set(k, g);
    return g;
  }
  /** Automatinė nuožula bx() dėžėms: ≥2 cm storio, ≥8 cm ilgio; spindulys ~3,5 mm (ne daugiau kaip 22 % mažiausio matmens). */
  const bevGeo = (w, h, d) => {
    const mn = Math.min(w, h, d), mx = Math.max(w, h, d);
    if (LOW || mn < 0.02 || mx < 0.08 || TIER === 'eco' || QL() === 'low') return null; // pigūs gaminiai – aštrios briaunos
    return TIER === 'prem' ? rboxGeo(w, h, d, Math.min(0.009, mn * 0.3), QL() === 'high' ? 2 : 1) : rboxGeo(w, h, d, Math.min(0.0035, mn * 0.22), QL() === 'high' && mn >= 0.05 ? 2 : 1); // aukšta kokybė – apvalesnės briaunos (4 segmentai ketvirtyje) // premium – minkštos, apvalios briaunos
  };
  function boxGeo(w, h, d) {
    const k = 'b|' + w.toFixed(3) + '|' + h.toFixed(3) + '|' + d.toFixed(3);
    if (!GEO.has(k)) GEO.set(k, uvMetres(new T.BoxGeometry(Math.max(w, 1e-3), Math.max(h, 1e-3), Math.max(d, 1e-3)), Math.max(w, 1e-3), Math.max(h, 1e-3), Math.max(d, 1e-3), 1, 1, 1));
    return GEO.get(k);
  }
  function cylGeo(rt, rb, h, seg = 16, open = false) {
    if (LOW) seg = Math.max(6, seg >> 1);
    const k = 'c|' + rt.toFixed(3) + '|' + rb.toFixed(3) + '|' + h.toFixed(3) + '|' + seg + open;
    if (!GEO.has(k)) GEO.set(k, new T.CylinderGeometry(rt, rb, h, seg, 1, open));
    return GEO.get(k);
  }
  // pagalbininkai: dėžė pagal kampus
  const bx = (g, m, x0, y0, z0, x1, y1, z1) => { const o = new T.Mesh(bevGeo(x1 - x0, y1 - y0, z1 - z0) || boxGeo(x1 - x0, y1 - y0, z1 - z0), m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.add(o); return o; };
  const rb = (g, m, x0, y0, z0, x1, y1, z1, r) => { const o = new T.Mesh(rboxGeo(x1 - x0, y1 - y0, z1 - z0, r), m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.add(o); return o; };
  const cy = (g, m, x, y0, z, r, h, rt, seg) => { const o = new T.Mesh(cylGeo(rt != null ? rt : r, r, h, seg || 16), m); o.position.set(x, y0 + h / 2, z); g.add(o); return o; };
  const sp = (g, m, x, y, z, r, sx = 1, sy = 1, sz = 1, det = 1) => {
    if (LOW && det > 0) det = det - 1;
    const k = 'ico|' + det;
    if (!GEO.has(k)) GEO.set(k, new T.IcosahedronGeometry(1, det));
    const o = new T.Mesh(GEO.get(k), m); o.position.set(x, y, z); o.scale.set(r * sx, r * sy, r * sz); g.add(o); return o;
  };
  const sph = (g, m, x, y, z, r, sx = 1, sy = 1, sz = 1) => {
    const sk = LOW ? 'sphL' : 'sph';
    if (!GEO.has(sk)) GEO.set(sk, LOW ? new T.SphereGeometry(1, 10, 7) : new T.SphereGeometry(1, 20, 14));
    const o = new T.Mesh(GEO.get(sk), m); o.position.set(x, y, z); o.scale.set(r * sx, r * sy, r * sz); g.add(o); return o;
  };
  /** Smulkmenos lentynoje (viena sekcija x0..x1, ant lentynos y, laisvas aukštis hmax): vaza su šakelėmis, augalas vazone, rėmelis, horizontalių knygų kaupas, dubuo. */
  function shelfDecor(g, R, x0, x1, y, hmax, z0, z1) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, wd = x1 - x0, k = Math.floor(R() * 5);
    const cer = plain(['#e9e6df', '#b0623f', '#3d5446', '#2b2b2c', '#d9b26a'][Math.floor(R() * 5)], { roughness: 0.25 });
    if (k === 0) { const vh = Math.min(hmax * 0.7, 0.26); cy(g, cer, cx, y, cz, 0.04, vh, 0.06, 16); for (let i = 0; i < 3; i++) cy(g, plain('#8a7a5a', { roughness: 0.9 }), cx + (R() - 0.5) * 0.04, y + vh, cz + (R() - 0.5) * 0.03, 0.003, Math.min(hmax - vh, 0.14 + R() * 0.06), 0.003, 5); }
    else if (k === 1) { const pg = new T.Group(); pg.position.set(cx, y, cz); g.add(pg); plantSpecies(pg, ['fern', 'snake', 'olive', 'orchid'][Math.floor(R() * 4)], 0.16, Math.min(0.34, Math.max(0.22, hmax * 0.8)), ['#e9e6df', '#b0623f', '#d8cbb6'][Math.floor(R() * 3)], 'sd' + Math.floor(R() * 99)); }
    else if (k === 2) { const fw = Math.min(wd * 0.6, 0.2), fh = Math.min(hmax * 0.6, 0.24), fr = bx(g, MATS.wood('#8b6a4a'), cx - fw / 2, y, cz - 0.01, cx + fw / 2, y + fh, cz + 0.008); fr.rotation.x = -0.12; bx(g, plain(['#c9a27a', '#6f7d5c', '#3e4a5c'][Math.floor(R() * 3)], { roughness: 0.85 }), cx - fw / 2 + 0.015, y + 0.015, cz + 0.008, cx + fw / 2 - 0.015, y + fh - 0.015, cz + 0.011).rotation.x = -0.12; }
    else if (k === 3) { let yy = y; const cols = ['#7a2a22', '#1f3a5f', '#d9b26a', '#e9e6df']; for (let i = 0; i < 3 && yy < y + hmax - 0.05; i++) { const bw = Math.min(wd * 0.9, 0.2 + R() * 0.06); bx(g, plain(cols[Math.floor(R() * cols.length)], { roughness: 0.8 }), cx - bw / 2 + (R() - 0.5) * 0.02, yy, cz - 0.08, cx + bw / 2 + (R() - 0.5) * 0.02, yy + 0.035, cz + 0.08); yy += 0.035; } }
    else { const o = new T.Mesh(new T.SphereGeometry(0.075, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), cer); o.position.set(cx, y + 0.07, cz); o.scale.set(1, 0.6, 1); g.add(o); }
  }
  /** Antklodės klostės: pagalvių pusėje užlenktas kraštas ir 2 minkštos klostės skersai lovos (tik kai smulkmenos įjungtos). x0..x1 – antklodės plotis, yTop – viršus, z0..z1 – nuo galvūgalio iki kojūgalio. */
  function duvetFolds(g, mat, x0, x1, yTop, z0, z1) {
    if (clutterK() <= 0) return;
    const len = x1 - x0, mk = (r, y, z, sc) => { const o = new T.Mesh(cylGeo(r, r, len, 14), mat); o.rotation.z = Math.PI / 2; o.position.set((x0 + x1) / 2, y, z); o.scale.set(1, 1, sc || 1); g.add(o); };
    mk(0.042, yTop, z0 + 0.03, 1.1); // užlenktas kraštas
    mk(0.026, yTop + 0.004, z0 + (z1 - z0) * 0.38, 1.6); mk(0.022, yTop + 0.003, z0 + (z1 - z0) * 0.7, 1.8);
  }
  /** Smulkmenos ant stalviršio (yTop – stalviršio aukštis; x0..x1, z0..z1 – laisvas plotas): kavos staliukui – knygos, vaza, žvakė; valgomajam – takelis, vaza, dubuo; komodai – rėmelis, vaza. */
  function topDecor(g, kind, x0, x1, z0, z1, yTop, seed) {
    if (clutterK() <= 0) return;
    const R = rng(hashStr('td' + seed)), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, wd = x1 - x0, dp = z1 - z0;
    const cer = plain(['#e9e6df', '#b0623f', '#3d5446', '#d9b26a', '#2b2b2c'][Math.floor(R() * 5)], { roughness: 0.25 });
    const vase = (x, z, vh) => { cy(g, cer, x, yTop, z, 0.045, vh, 0.07, 16); for (let i = 0; i < 3; i++) cy(g, plain('#8a7a5a', { roughness: 0.9 }), x + (R() - 0.5) * 0.04, yTop + vh, z + (R() - 0.5) * 0.04, 0.003, 0.16 + R() * 0.08, 0.003, 5); };
    const books = (x, z, n) => { let y = yTop; const cols = ['#7a2a22', '#1f3a5f', '#d9b26a', '#e9e6df', '#3d5446']; for (let i = 0; i < n; i++) { const bw = 0.2 + R() * 0.06, bd = 0.15 + R() * 0.04, th = 0.025 + R() * 0.015; bx(g, plain(cols[Math.floor(R() * cols.length)], { roughness: 0.8 }), x - bw / 2 + (R() - 0.5) * 0.02, y, z - bd / 2, x + bw / 2 + (R() - 0.5) * 0.02, y + th, z + bd / 2); y += th; } return y; };
    // papildomos smulkmenos (aukšta / vidutinė kokybė): puodelis, žvakė, nuotolinio valdymo pultas, padėkliukas, vaisių dubuo
    if (clutterK() >= 0.5 && wd > 0.35 && dp > 0.2) {
      const nx = 1 + Math.floor(R() * 2), spots = [[0.2, 0.25], [0.78, 0.7], [0.6, 0.2], [0.35, 0.78]];
      for (let q = 0; q < nx; q++) {
        const sp0 = spots[(Math.floor(R() * 4) + q) % 4], x = x0 + 0.08 + sp0[0] * (wd - 0.16), z = z0 + 0.07 + sp0[1] * (dp - 0.14), t = Math.floor(R() * 5);
        if (t === 0) { cy(g, plain('#2b2b2c', { roughness: 0.4 }), x, yTop, z, 0.045, 0.004, 0.045, 14); cy(g, plain(['#e9e6df', '#3d5446', '#b0623f'][Math.floor(R() * 3)], { roughness: 0.25 }), x, yTop + 0.004, z, 0.036, 0.085, 0.03, 16); const hd = new T.Mesh(new T.TorusGeometry(0.02, 0.005, 6, 12, Math.PI), plain('#e9e6df', { roughness: 0.25 })); hd.position.set(x + 0.034, yTop + 0.05, z); hd.rotation.z = -Math.PI / 2; g.add(hd); }
        else if (t === 1) { cy(g, plain('#d9d2c0', { roughness: 0.35 }), x, yTop, z, 0.04, 0.075, 0.04, 14); cy(g, plain('#f2e8c8', { roughness: 0.8 }), x, yTop + 0.07, z, 0.034, 0.004, 0.034, 14); cy(g, MATS.glow('#ffb85a'), x, yTop + 0.074, z, 0.004, 0.012, 0.0, 6); }
        else if (t === 2) { const r = bx(g, plain('#1d1e20', { roughness: 0.4 }), x - 0.02, yTop, z - 0.085, x + 0.02, yTop + 0.014, z + 0.085); r.rotation.y = R() * 0.8 - 0.4; }
        else if (t === 3) { for (let k = 0; k < 3; k++) cy(g, plain(['#b0623f', '#3d5446', '#d9b26a'][k], { roughness: 0.8 }), x + k * 0.002, yTop + k * 0.005, z, 0.048, 0.005, 0.048, 14); }
        else { const o = new T.Mesh(new T.SphereGeometry(0.1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), plain('#c9a27a', { roughness: 0.7 })); o.scale.set(1, 0.45, 1); o.rotation.x = Math.PI; o.position.set(x, yTop + 0.045, z); g.add(o); for (let k = 0; k < 4; k++) sph(g, plain(['#d94a2a', '#e9c040', '#7ab04a', '#d9722a'][k], { roughness: 0.5 }), x + (k % 2 - 0.5) * 0.06, yTop + 0.065 + (k > 1 ? 0.03 : 0), z + (k > 1 ? 0.02 : -0.02), 0.032); }
      }
    }
    if (kind === 'coffee') { const y = books(cx - wd * 0.22, cz, 2 + Math.floor(R() * 2)); cy(g, plain('#e9e6df', { roughness: 0.3 }), cx - wd * 0.22, y, cz, 0.05, 0.06, 0.05, 16); vase(cx + wd * 0.25, cz - dp * 0.1, 0.16); cy(g, plain('#d9d2c0', { roughness: 0.5 }), cx + wd * 0.05, yTop, cz + dp * 0.18, 0.03, 0.07, 0.03, 12); }
    else if (kind === 'dining') {
      if (clutterK() >= 0.5 && wd > 1.1 && dp > 0.6) { // stalo serviravimas: lėkštės, įrankiai, taurės – po vieną vietą kas ~0,55 m abiejose pusėse
        const ns = Math.max(2, Math.min(4, Math.floor((wd - 0.4) / 0.55)));
        for (const sz of [-1, 1]) for (let q = 0; q < ns; q++) { const px = x0 + 0.3 + ((wd - 0.6) * (q + 0.5)) / ns, pz = cz + sz * (dp * 0.5 - 0.2);
          cy(g, plain('#f2f2ef', { roughness: 0.2 }), px, yTop, pz, 0.1, 0.012, 0.1, 22); cy(g, plain('#e4e1da', { roughness: 0.3 }), px, yTop + 0.012, pz, 0.065, 0.004, 0.065, 20);
          bx(g, MATS.metal('#c7cacc'), px - 0.145, yTop, pz - 0.09, px - 0.135, yTop + 0.003, pz + 0.09); bx(g, MATS.metal('#c7cacc'), px + 0.135, yTop, pz - 0.09, px + 0.145, yTop + 0.003, pz + 0.09);
          cy(g, plain('#dfe9ee', { transparent: true, opacity: 0.45, roughness: 0.04 }), px + 0.1, yTop, pz - sz * 0.13, 0.03, 0.11, 0.028, 12); } } bx(g, plain('#c9bba0', { roughness: 0.95 }), cx - wd * 0.3, yTop, cz - 0.1, cx + wd * 0.3, yTop + 0.004, cz + 0.1); vase(cx - wd * 0.08, cz, 0.18); const o = new T.Mesh(new T.SphereGeometry(0.1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), plain('#b0623f', { roughness: 0.3 })); o.scale.set(1, 0.55, 1); o.position.set(cx + wd * 0.18, yTop + 0.055, cz); g.add(o); }
    else if (kind === 'round') { vase(cx, cz, 0.2); }
    else { const fw = 0.22, fr = bx(g, MATS.wood('#8b6a4a'), x0 + 0.12, yTop, cz - 0.02, x0 + 0.12 + fw, yTop + 0.28, cz + 0.01); fr.rotation.x = -0.1; bx(g, plain('#c9a27a', { roughness: 0.85 }), x0 + 0.135, yTop + 0.02, cz + 0.011, x0 + 0.12 + fw - 0.015, yTop + 0.265, cz + 0.014).rotation.x = -0.1; vase(x1 - 0.14, cz, 0.15); }
  }
  /** Klostuota užuolaidos plokštė (x: x0→x1, y: y0→y1): z = amp·sin(…) – tikros klostės vietoj stačiakampių; abipusė, su šešėliais klostėse. */
  function pleatPanel(g, mat, x0, x1, y0, y1, z0, amp, folds) {
    const nx = Math.max(8, Math.round((x1 - x0) / 0.02)), ny = 2, pos = [], nor = [], uv = [], idx = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const t = i / nx, ph = t * folds * Math.PI * 2, y = y0 + (y1 - y0) * (j / ny), tap = 1 - 0.25 * (j / ny); // apačioje klostės platesnės
      pos.push(x0 + (x1 - x0) * t, y, z0 + amp * tap * Math.sin(ph));
      const dz = amp * tap * Math.cos(ph) * folds * Math.PI * 2 / (x1 - x0), L = Math.hypot(dz, 1);
      nor.push(-dz / L, 0, 1 / L); uv.push((x1 - x0) * t, (y1 - y0) * (j / ny));
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d2 = c + 1; idx.push(a, b, c, b, d2, c); }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
    const m = new T.Mesh(geo, mat.clone ? DS(mat) : mat); g.add(m); return m;
  }
  const DS_CACHE = new Map();
  const DS = (mat) => { let m = DS_CACHE.get(mat); if (!m) { m = mat.clone(); m.side = T.DoubleSide; m.userData.cached = true; DS_CACHE.set(mat, m); } return m; };
  const legs4 = (g, m, w, d, h, inset = 0.05, r = 0.018) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(g, m, sx * (w / 2 - inset), 0, sz * (d / 2 - inset), r, h, r * 0.8, 8);
  };
  const isLight = (c) => lum(c) > 0.6;
  const darkOf = (c) => '#' + hexToRgb(c).map((v) => Math.round(v * 0.75).toString(16).padStart(2, '0')).join('');

  /** Minkštų baldų blokas: sėdimoji dalis su atlošais ir porankiais. */
  /* ================= Procedūrinės baldų tekstūros (canvas): audinio pynimas, kilimo pluoštas, lapų gyslos =================
     Normal + roughness žemėlapiai gaunami iš aukščio kanalo; kokybė „low“ – be žemėlapių (pigiau). */
  const furnTexMemo = new Map();
  const furnTexOnce = (key, make) => { if (!furnTexMemo.has(key)) furnTexMemo.set(key, make()); return furnTexMemo.get(key); };
  const furnCanvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d', { willReadFrequently: true }), w, h); return c; };
  /** Aukščio (R kanalo) paveikslas → normal žemėlapio canvas (apsiaučiantis kraštuose). */
  const furnNormalCanvas = (src, k) => {
    const w = src.width, h = src.height, d = src.getContext('2d').getImageData(0, 0, w, h).data, out = document.createElement('canvas'); out.width = w; out.height = h;
    const o = out.getContext('2d'), im = o.createImageData(w, h), H = (x, y) => d[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const nx = -(H(x + 1, y) - H(x - 1, y)) * k, ny = (H(x, y + 1) - H(x, y - 1)) * k, l = Math.hypot(nx, ny, 1), i = (y * w + x) * 4;
      im.data[i] = (nx / l * 0.5 + 0.5) * 255; im.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; im.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[i + 3] = 255;
    }
    o.putImageData(im, 0, 0); return out;
  };
  const furnTex = (cnv, srgb, rep) => { const t = new T.CanvasTexture(cnv); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; if (rep) t.repeat.set(rep, rep); t.anisotropy = 4; return t; };
  /** Audinio pynimas (metmenys + ataudai): normal + roughness; fibra – tankesnis raštas aksomui / pliušui. */
  const weaveMaps = (kind) => furnTexOnce('weave|' + kind, () => {
    const n = 128, th = kind === 'velvet' ? 8 : kind === 'boucle' ? 4 : 16, rnd = rng(hashStr('weave' + kind));
    const hc = furnCanvas(n, n, (x, w) => {
      const im = x.createImageData(w, w);
      for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
        const tx = i % th, ty = j % th, cell = ((Math.floor(i / th) + Math.floor(j / th)) & 1), s = Math.sin(Math.PI * (cell ? tx : ty) / th);
        const v = kind === 'boucle' ? 0.5 + 0.5 * Math.sin(i * 1.7 + Math.sin(j * 0.9) * 3) * Math.sin(j * 1.3 + Math.sin(i * 0.7) * 2) : 0.35 + 0.55 * s * (0.8 + 0.2 * rnd());
        const o4 = (j * w + i) * 4; im.data[o4] = im.data[o4 + 1] = im.data[o4 + 2] = Math.max(0, Math.min(255, v * 255)); im.data[o4 + 3] = 255;
      }
      x.putImageData(im, 0, 0);
    });
    const hd = hc.getContext('2d').getImageData(0, 0, n, n).data;
    const rc = furnCanvas(n, n, (x, w) => { const im = x.createImageData(w, w); for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const v = (kind === 'velvet' ? 205 : 232) - 40 * (hd[(j * w + i) * 4] / 255) + (rnd() - 0.5) * 18, o4 = (j * w + i) * 4; im.data[o4] = im.data[o4 + 1] = im.data[o4 + 2] = v; im.data[o4 + 3] = 255; } x.putImageData(im, 0, 0); });
    const rep = kind === 'boucle' ? 26 : 18;
    return { normal: furnTex(furnNormalCanvas(hc, kind === 'velvet' ? 1.2 : 2.4), false, rep), rough: furnTex(rc, false, rep) };
  });
  /** Kilimo pluošto žemėlapis: smulkūs kuokšteliai (normal + roughness), ilgas „shag“ – stambesni. */
  const pileMaps = (long) => furnTexOnce('pile|' + (long ? 1 : 0), () => {
    const n = 128, rnd = rng(long ? 91 : 17);
    const hc = furnCanvas(n, n, (x, w) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, w); const cnt = long ? 900 : 2600; for (let i = 0; i < cnt; i++) { const px = rnd() * w, py = rnd() * w, l = long ? 7 + rnd() * 9 : 2 + rnd() * 4, a = rnd() * Math.PI * 2, v = 120 + rnd() * 135; x.strokeStyle = `rgb(${v},${v},${v})`; x.lineWidth = long ? 1.6 : 1; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); x.beginPath(); x.moveTo(px - w, py); x.lineTo(px - w + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); x.beginPath(); x.moveTo(px + w, py); x.lineTo(px + w + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); } });
    const rc = furnCanvas(n, n, (x, w) => { x.drawImage(hc, 0, 0); const im = x.getImageData(0, 0, w, w); for (let i = 0; i < im.data.length; i += 4) { const v = 245 - (im.data[i] - 128) * 0.35; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; } x.putImageData(im, 0, 0); });
    const rep = long ? 16 : 26;
    return { normal: furnTex(furnNormalCanvas(hc, long ? 2.2 : 1.6), false, rep), rough: furnTex(rc, false, rep) };
  });
  /** Medienos rievės (išilginės juostos) – normal + roughness; šepetėlio vaizdas metalui (vertikalūs brūkšniai). */
  const grainMaps = (brushed) => furnTexOnce('grain|' + (brushed ? 'b' : 'w'), () => {
    const n = 128, rnd = rng(brushed ? 5 : 11), base = []; for (let i = 0; i < n; i++) base.push(rnd());
    const hc = furnCanvas(n, n, (x, w) => { const im = x.createImageData(w, w); for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const lo = base[(brushed ? i : j) % n], ring = brushed ? 0 : 0.5 + 0.5 * Math.sin((j + Math.sin(i * 0.05) * 6) * 0.55 + lo * 6), v = brushed ? 0.35 + 0.65 * lo * (0.7 + 0.3 * rnd()) : 0.3 * lo + 0.5 * ring + 0.2 * rnd(), o4 = (j * w + i) * 4; im.data[o4] = im.data[o4 + 1] = im.data[o4 + 2] = v * 255; im.data[o4 + 3] = 255; } x.putImageData(im, 0, 0); });
    const hd = hc.getContext('2d').getImageData(0, 0, n, n).data;
    const rc = furnCanvas(n, n, (x, w) => { const im = x.createImageData(w, w); for (let i = 0; i < w * w; i++) { const v = (brushed ? 110 : 170) + hd[i * 4] * (brushed ? 90 : 60); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); });
    const rep = brushed ? 4 : 3;
    return { normal: furnTex(furnNormalCanvas(hc, brushed ? 1.2 : 1.8), false, rep), rough: furnTex(rc, false, rep) };
  });
  /** Virtuvės priešsienis (S12): metro plytelės su siūlėmis (normal + šiurkštumas); metrinės UV (1 m = 1 tekstūra). */
  const splashMat = () => cached('splashMat', () => {
    if (QL() === 'low') return plain('#e6e9e8', { roughness: 0.25 });
    const mp = furnTexOnce('splash', () => {
      const S = 256, rows = 8, th = S / rows, tw = S / 4, rnd = rng(23);
      const alb = furnCanvas(S, S, (x) => { x.fillStyle = '#b9bebd'; x.fillRect(0, 0, S, S); for (let r = 0; r < rows; r++) for (let c = -1; c < 5; c++) { const o = (r % 2) * tw / 2, v = 232 + Math.floor(rnd() * 14); x.fillStyle = `rgb(${v},${v + 2},${v + 1})`; x.fillRect(c * tw + o + 1.5, r * th + 1.5, tw - 3, th - 3); } });
      const hc = furnCanvas(S, S, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.fillStyle = '#fff'; for (let r = 0; r < rows; r++) for (let c = -1; c < 5; c++) { const o = (r % 2) * tw / 2; x.fillRect(c * tw + o + 2, r * th + 2, tw - 4, th - 4); } });
      return { map: furnTex(alb, true), normal: furnTex(furnNormalCanvas(hc, 1.6), false) };
    });
    const m = plain('#ffffff', { roughness: 0.22 }); m.map = mp.map; m.normalMap = mp.normal; m.normalScale = new T.Vector2(0.8, 0.8); m.needsUpdate = true; return m;
  });
  const seamMat = (m) => plain('#' + new T.Color(m && m.color ? m.color : '#888888').multiplyScalar(0.6).getHexString(), { roughness: 1 });
  const withMaps = (m, mp, ns) => { if (QL() === 'low' || !mp) return m; m.normalMap = mp.normal; m.roughnessMap = mp.rough; m.normalScale = new T.Vector2(ns || 0.7, ns || 0.7); m.needsUpdate = true; return m; };

  /** Kilimo kutai (abiejuose galuose) – plokštuma su alfa žemėlapiu. */
  function rugFringe(g, w, d, c) {
    if (w >= 1.0 && QL() !== 'low') { const fr = furnTexOnce('fringe', () => { const cv = furnCanvas(128, 32, (x, W, H) => { x.strokeStyle = '#fff'; x.lineWidth = 2.4; for (let i = 0; i < 64; i++) { x.beginPath(); x.moveTo(i * 2 + 1, 0); x.lineTo(i * 2 + 1 + (i % 3 - 1) * 0.8, H); x.stroke(); } }); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t; }); const fm = cached('fringe|' + c, () => new T.MeshStandardMaterial({ color: lighten(c, 0.25), roughness: 1, alphaMap: fr, alphaTest: 0.5, side: T.DoubleSide })); for (const sz of [-1, 1]) { const o = new T.Mesh(new T.PlaneGeometry(w - 0.06, 0.06), fm); o.rotation.x = -Math.PI / 2; o.position.set(0, 0.0045, sz * (d / 2 + 0.028)); g.add(o); } }
  }
  const rugPile = (c, long) => cached('pile|' + (long ? 'L' : 'S') + QL() + c, () => withMaps(new T.MeshStandardMaterial({ color: c, roughness: 1 }), pileMaps(long), long ? 1.5 : 1.1));
  /** Apvadas (siūlė su pyplyste) išilgai x ašies – pagalvėlės krašte. */
  function weltX(g, m, x0, x1, y, z) { if (clutterK() <= 0 || x1 - x0 < 0.08) return; const o = new T.Mesh(cylGeo(0.0065, 0.0065, x1 - x0, 6), m); o.rotation.z = Math.PI / 2; o.position.set((x0 + x1) / 2, y, z); g.add(o); }
  /** Dirbtinės siūlės: stačiakampio kontūras (viršuje – horizontalus, face≠0 – ant atlošo pagalvėlės priekinės sienelės) iš plonų juostelių. */
  function stitchRect(g, m, x0, x1, z0, z1, y, f) {
    if (clutterK() <= 0 || x1 - x0 < 0.05) return;
    const t = 0.0022;
    if (f) { bx(g, m, x0, f.y0, f.z - 0.0005, x1, f.y0 + t, f.z + 0.0012); bx(g, m, x0, f.y1 - t, f.z - 0.0005, x1, f.y1, f.z + 0.0012); bx(g, m, x0, f.y0, f.z - 0.0005, x0 + t, f.y1, f.z + 0.0012); bx(g, m, x1 - t, f.y0, f.z - 0.0005, x1, f.y1, f.z + 0.0012); return; }
    if (z1 - z0 < 0.05) return;
    bx(g, m, x0, y, z0, x1, y + 0.0012, z0 + t); bx(g, m, x0, y, z1 - t, x1, y + 0.0012, z1); bx(g, m, x0, y, z0, x0 + t, y + 0.0012, z1); bx(g, m, x1 - t, y, z0, x1, y + 0.0012, z1);
  }
  function seatBlock(g, fab, x0, x1, z0, z1, o) {
    const leg = MATS.black();
    const baseTop = 0.24, seatH = 0.44, H = o.h || 0.85, armH = 0.62, at = 0.17, bt = 0.2;
    rb(g, fab, x0, 0.07, z0, x1, baseTop + 0.04, z1, 0.03);
    let sx0 = x0, sx1 = x1, sz0 = z0, sz1 = z1;
    for (const e of o.backs || []) {
      if (e === '-z') { rb(g, fab, x0, 0.2, z0, x1, H, z0 + bt, 0.06); sz0 = z0 + bt; }
      if (e === '+z') { rb(g, fab, x0, 0.2, z1 - bt, x1, H, z1, 0.06); sz1 = z1 - bt; }
      if (e === '-x') { rb(g, fab, x0, 0.2, z0, x0 + bt, H, z1, 0.06); sx0 = x0 + bt; }
      if (e === '+x') { rb(g, fab, x1 - bt, 0.2, z0, x1, H, z1, 0.06); sx1 = x1 - bt; }
    }
    for (const e of o.arms || []) {
      if (e === '-x') { rb(g, fab, x0, 0.07, z0, x0 + at, armH, z1, 0.06); sx0 = Math.max(sx0, x0 + at); }
      if (e === '+x') { rb(g, fab, x1 - at, 0.07, z0, x1, armH, z1, 0.06); sx1 = Math.min(sx1, x1 - at); }
      if (e === '+z') { rb(g, fab, x0, 0.07, z1 - at, x1, armH, z1, 0.06); sz1 = Math.min(sz1, z1 - at); }
      if (e === '-z') { rb(g, fab, x0, 0.07, z0, x1, armH, z0 + at, 0.06); sz0 = Math.max(sz0, z0 + at); }
    }
    const seam = plain('#' + new T.Color(fab.color || '#888888').multiplyScalar(0.6).getHexString(), { roughness: 1 });
    const alongX = sx1 - sx0 >= sz1 - sz0;
    const len = alongX ? sx1 - sx0 : sz1 - sz0;
    const n = Math.max(1, Math.round(len / 0.65));
    for (let i = 0; i < n; i++) {
      if (alongX) { const a = sx0 + (len * i) / n, b = sx0 + (len * (i + 1)) / n; rb(g, fab, a + 0.005, baseTop, sz0, b - 0.005, seatH, sz1 - 0.01, 0.07); weltX(g, seam, a + 0.03, b - 0.03, seatH - 0.0205, sz1 - 0.01 - 0.0205); stitchRect(g, seam, a + 0.005 + 0.085, b - 0.005 - 0.085, sz0 + 0.085, sz1 - 0.01 - 0.085, seatH + 0.0004); }
      else { const a = sz0 + (len * i) / n, b = sz0 + (len * (i + 1)) / n; rb(g, fab, sx0, baseTop, a + 0.005, sx1 - 0.01, seatH, b - 0.005, 0.07); stitchRect(g, seam, sx0 + 0.085, sx1 - 0.01 - 0.085, a + 0.005 + 0.085, b - 0.005 - 0.085, seatH + 0.0004); }
    }
    // atlošo pagalvėlės
    for (const e of o.backs || []) {
      if (e === '-z' || e === '+z') {
        const m = Math.max(1, Math.round((sx1 - sx0) / 0.65));
        for (let i = 0; i < m; i++) {
          const a = sx0 + ((sx1 - sx0) * i) / m, b = sx0 + ((sx1 - sx0) * (i + 1)) / m;
          const zz = e === '-z' ? [sz0, sz0 + 0.17] : [sz1 - 0.17, sz1];
          rb(g, fab, a + 0.01, seatH, zz[0], b - 0.01, H - 0.04, zz[1], 0.07);
          if (clutterK() > 0) weltX(g, seam, a + 0.04, b - 0.04, H - 0.04 - 0.0205, e === '-z' ? (zz[0] + zz[1]) / 2 : (zz[0] + zz[1]) / 2);
          if (clutterK() > 0) { const yy = (seatH + H - 0.04) / 2, zf = e === '-z' ? zz[1] + 0.0004 : zz[0] - 0.0004; stitchRect(g, seam, a + 0.01 + 0.085, b - 0.01 - 0.085, 0, 0, 0, { face: e === '-z' ? 1 : -1, y0: seatH + 0.085, y1: H - 0.04 - 0.085, z: zf }); sph(g, seam, (a + b) / 2, yy, zf + (e === '-z' ? 0.003 : -0.003), 0.011, 1, 1, 0.55, 1); }
        }
      } else {
        const m = Math.max(1, Math.round((sz1 - sz0) / 0.65));
        for (let i = 0; i < m; i++) {
          const a = sz0 + ((sz1 - sz0) * i) / m, b = sz0 + ((sz1 - sz0) * (i + 1)) / m;
          const xx = e === '-x' ? [sx0, sx0 + 0.17] : [sx1 - 0.17, sx1];
          rb(g, fab, xx[0], seatH, a + 0.01, xx[1], H - 0.04, b - 0.01, 0.07);
        }
      }
    }
    const legW = QL() === 'low' ? leg : MATS.wood('#5a4330');
    for (const [lx, lz] of [[x0 + 0.06, z0 + 0.06], [x1 - 0.06, z0 + 0.06], [x0 + 0.06, z1 - 0.06], [x1 - 0.06, z1 - 0.06]]) { const lg = cy(g, legW, lx, 0, lz, 0.026, 0.075, 0.014, 8); lg.rotation.set((lz > (z0 + z1) / 2 ? 1 : -1) * 0.08, 0, (lx > (x0 + x1) / 2 ? -1 : 1) * 0.08); } // sąkibos kojelės
  }

  function chairInto(g, m, x, z, ry, seatM) {
    const c = new T.Group();
    const s = seatM || m;
    rb(c, s, -0.22, 0.43, -0.22, 0.22, 0.48, 0.22, 0.02);
    rb(c, s, -0.21, 0.5, -0.24, 0.21, 0.88, -0.2, 0.02);
    if (clutterK() > 0 && seatM !== undefined) { const sm = seamMat(s); stitchRect(c, sm, -0.17, 0.17, -0.17, 0.17, 0.4805); stitchRect(c, sm, -0.15, 0.15, 0, 0, 0, { face: 1, y0: 0.56, y1: 0.82, z: -0.2 + 0.0004 }); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(c, m, sx * 0.19, 0, sz * 0.19, 0.016, 0.43, 0.013, 8);
    if (QL() !== 'low') { for (const sx of [-1, 1]) bx(c, m, sx * 0.205 - 0.014, 0.43, -0.245, sx * 0.205 + 0.014, 0.9, -0.2); bx(c, m, -0.205, 0.86, -0.25, 0.205, 0.905, -0.19); for (const z of [-0.19, 0.19]) bx(c, m, -0.19, 0.17, z - 0.007, 0.19, 0.19, z + 0.007); } // galinės kojos iki viršaus, viršutinė juosta, skersiniai
    c.position.set(x, 0, z); c.rotation.y = ry;
    g.add(c);
  }
  /** Darbastalis: storas medinis stalviršis, masyvios kojos, apatinė lentyna su įrankių dėže, spaustuvai, kablių plokštė su įrankiais. */
  function workbenchInto(g, w, d, h, c) {
    const m = MATS.wood(c), dark = MATS.wood('#6b4a2e'), st = MATS.metal('#8b9096'), bk = MATS.black();
    rb(g, m, -w / 2, h - 0.05, -d / 2, w / 2, h, d / 2, 0.006);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, dark, sx * (w / 2 - 0.07) - 0.035, 0, sz * (d / 2 - 0.07) - 0.035, sx * (w / 2 - 0.07) + 0.035, h - 0.05, sz * (d / 2 - 0.07) + 0.035);
    bx(g, dark, -w / 2 + 0.06, h - 0.13, d / 2 - 0.1, w / 2 - 0.06, h - 0.05, d / 2 - 0.08);
    bx(g, dark, -w / 2 + 0.06, h - 0.13, -d / 2 + 0.08, w / 2 - 0.06, h - 0.05, -d / 2 + 0.1);
    bx(g, dark, -w / 2 + 0.05, 0.2, -d / 2 + 0.05, w / 2 - 0.05, 0.235, d / 2 - 0.05); // apatinė lentyna
    rb(g, plain('#c0392b', { roughness: 0.5 }), -w / 2 + 0.18, 0.235, -0.12, -w / 2 + 0.58, 0.37, 0.12, 0.01); // įrankių dėžė
    bx(g, bk, -w / 2 + 0.34, 0.33, 0.115, -w / 2 + 0.42, 0.345, 0.125);
    rb(g, st, w / 2 - 0.16, h, d / 2 - 0.12, w / 2 - 0.04, h + 0.09, d / 2, 0.01); bx(g, st, w / 2 - 0.1, h + 0.02, d / 2, w / 2 - 0.07, h + 0.07, d / 2 + 0.06); // spaustuvai
    cy(g, st, w / 2 - 0.13, h + 0.04, d / 2 + 0.075, 0.006, 0.12, null, 8).rotation.x = Math.PI / 2;
    bx(g, plain('#c9a66b', { roughness: 0.8 }), -w / 2, h + 0.1, -d / 2 + 0.002, w / 2, h + 0.7, -d / 2 + 0.014); // kablių plokštė
    for (let i = 0; i < 5; i++) { const x = -w / 2 + 0.15 + i * (w - 0.3) / 4; bx(g, i % 2 ? st : bk, x - 0.008, h + 0.2 + (i % 3) * 0.06, -d / 2 + 0.014, x + 0.008, h + 0.55 - (i % 2) * 0.1, -d / 2 + 0.03); }
  }
  function officeChair(g, x, z, ry, col) {
    const c = new T.Group();
    const bk = MATS.black(), fab = MATS.fabric(col || '#3a3d42');
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const leg = bx(c, bk, -0.015, 0.05, 0, 0.015, 0.08, 0.3);
      const pv = new T.Group(); pv.add(leg); pv.rotation.y = a; c.add(pv);
      sph(c, bk, Math.sin(a) * 0.3, 0.03, Math.cos(a) * 0.3, 0.03);
    }
    cy(c, MATS.chrome(), 0, 0.08, 0, 0.025, 0.36);
    rb(c, fab, -0.25, 0.44, -0.24, 0.25, 0.52, 0.24, 0.04);
    rb(c, fab, -0.23, 0.58, -0.3, 0.23, 1.08, -0.24, 0.05);
    bx(c, bk, -0.02, 0.5, -0.27, 0.02, 0.6, -0.22);
    for (const sx of [-1, 1]) { bx(c, bk, sx * 0.26 - 0.015, 0.52, -0.05, sx * 0.26 + 0.015, 0.68, 0.0); rb(c, bk, sx * 0.26 - 0.03, 0.68, -0.15, sx * 0.26 + 0.03, 0.71, 0.08, 0.01); }
    c.position.set(x, 0, z); c.rotation.y = ry; g.add(c);
  }
  function lampSmall(g, x, y, z) {
    cy(g, MATS.metal('#c9a35a'), x, y, z, 0.06, 0.02);
    cy(g, MATS.metal('#c9a35a'), x, y + 0.02, z, 0.008, 0.25);
    cy(g, MATS.glow('#fff1d0'), x, y + 0.22, z, 0.12, 0.16, 0.08, 18);
  }
  /** Spintelių durelės. fm – durelių medžiaga: tada kiekvienos durelės – atskira užapvalinta plokštė su siūle; be fm – tik siūlės ir rankenos (senas būdas). */
  function cabinetFronts(g, x0, x1, y0, y1, zf, n, handleM, gapM, vertical = true, fm = null) {
    const th = fm ? 0.018 : 0, hz = zf + th;
    for (let i = 1; i < n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      bx(g, gapM, x - 0.002, y0 + 0.01, zf, x + 0.002, y1 - 0.01, zf + 0.004);
    }
    const dw = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const cx = x0 + ((x1 - x0) * (i + 0.5)) / n;
      if (fm) rb(g, fm, x0 + dw * i + 0.0015, y0 + 0.0015, zf, x0 + dw * (i + 1) - 0.0015, y1 - 0.0015, zf + th, 0.004);
      if (fm && QL() !== 'low' && dw > 0.25 && y1 - y0 > 0.4) { const gv = plain('#' + (fm.color ? fm.color.clone().multiplyScalar(0.78).getHexString() : '3a2a1c'), { roughness: 0.8 }), e = Math.min(0.04, dw * 0.12), xa = x0 + dw * i + e, xb = x0 + dw * (i + 1) - e, ya = y0 + e, yb = y1 - e, tz = zf + th; // frezuoti fasadų rėmeliai
        bx(g, gv, xa, ya, tz, xb, ya + 0.0025, tz + 0.002); bx(g, gv, xa, yb - 0.0025, tz, xb, yb, tz + 0.002); bx(g, gv, xa, ya, tz, xa + 0.0025, yb, tz + 0.002); bx(g, gv, xb - 0.0025, ya, tz, xb, yb, tz + 0.002); }
      if (vertical) bx(g, handleM, cx + (i % 2 ? -1 : 1) * (dw / 2 - 0.05) - 0.006, y0 + (y1 - y0) * 0.35, hz, cx + (i % 2 ? -1 : 1) * (dw / 2 - 0.05) + 0.006, y0 + (y1 - y0) * 0.65, hz + 0.025);
      else bx(g, handleM, cx - 0.08, y1 - 0.05, hz, cx + 0.08, y1 - 0.04, hz + 0.025);
    }
  }

  const FURN = {
    sofa: (g, w, d, h, c, def, it) => { seatBlock(g, MATS.fabric(c), -w / 2, w / 2, -d / 2, d / 2, { backs: ['-z'], arms: ['-x', '+x'], h }); if (it && it.pillows) pillows(g, w, d, it.pillows, c); },
    sofaL: (g, w, d, h, c) => {
      const f = MATS.fabric(c), dd = Math.min(0.95, d / 2);
      seatBlock(g, f, -w / 2, w / 2, -d / 2, -d / 2 + dd, { backs: ['-z', '+x'], arms: ['-x'], h });
      seatBlock(g, f, w / 2 - dd, w / 2, -d / 2 + dd, d / 2, { backs: ['+x'], arms: ['+z'], h });
    },
    sofaU: (g, w, d, h, c) => {
      const f = MATS.fabric(c), dd = Math.min(0.95, d / 2);
      seatBlock(g, f, -w / 2, w / 2, -d / 2, -d / 2 + dd, { backs: ['-z', '-x', '+x'], h });
      seatBlock(g, f, -w / 2, -w / 2 + dd, -d / 2 + dd, d / 2, { backs: ['-x'], arms: ['+z'], h });
      seatBlock(g, f, w / 2 - dd, w / 2, -d / 2 + dd, d / 2, { backs: ['+x'], arms: ['+z'], h });
    },
    armchair: (g, w, d, h, c) => seatBlock(g, MATS.fabric(c), -w / 2, w / 2, -d / 2, d / 2, { backs: ['-z'], arms: ['-x', '+x'], h }),
    table: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      rb(g, m, -w / 2, h - 0.04, -d / 2, w / 2, h, d / 2, 0.01);
      bx(g, m, -w / 2 + 0.04, 0.06, -d / 2 + 0.04, w / 2 - 0.04, 0.08, d / 2 - 0.04);
      legs4(g, MATS.black(), w, d, h - 0.04, 0.06, 0.015);
      if (h < 0.6 && w >= 0.7) topDecor(g, 'coffee', -w / 2 + 0.1, w / 2 - 0.1, -d / 2 + 0.1, d / 2 - 0.1, h, 'c' + w + d);
    },
    roundTable: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      const t = cy(g, m, 0, h - 0.035, 0, w / 2, 0.035, w / 2, 40); t.scale.z = d / w;
      cy(g, MATS.black(), 0, 0, 0, 0.04, h - 0.035);
      cy(g, MATS.black(), 0, 0, 0, Math.min(w, d) * 0.3, 0.02, null, 30);
      if (w >= 0.6) topDecor(g, 'round', -w / 4, w / 4, -d / 4, d / 4, h, 'r' + w);
    },
    tvUnit: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      bx(g, m, -w / 2, 0.08, -d / 2, w / 2, h, d / 2);
      cabinetFronts(g, -w / 2, w / 2, 0.08, h, d / 2, Math.max(2, Math.round(w / 0.6)), MATS.black(), plain('#1d1d1f'), false);
      legs4(g, MATS.black(), w, d, 0.08, 0.06, 0.012);
      const tw = Math.min(1.45, w * 0.75), th = tw * 0.575;
      bx(g, MATS.black(), -0.15, h, -0.08, 0.15, h + 0.015, 0.06);
      bx(g, MATS.black(), -0.03, h, -0.03, 0.03, h + 0.1, 0.0);
      bx(g, MATS.black(), -tw / 2, h + 0.08, -0.04, tw / 2, h + 0.08 + th, -0.01);
      bx(g, MATS.screen(), -tw / 2 + 0.01, h + 0.09, -0.01, tw / 2 - 0.01, h + 0.07 + th, -0.005);
      if (w > tw + 0.4) topDecor(g, 'dresser', -w / 2 + 0.02, -tw / 2 - 0.02, -d / 2, d / 2, h, 'tv' + w);
    },
    shelf: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      bx(g, m, -w / 2, 0, -d / 2, -w / 2 + 0.025, h, d / 2);
      bx(g, m, w / 2 - 0.025, 0, -d / 2, w / 2, h, d / 2);
      bx(g, m, -w / 2, 0, -d / 2, w / 2, h, -d / 2 + 0.01);
      const n = Math.max(h > 0.55 && h <= 0.9 ? 2 : 3, Math.round(h / 0.38));
      const R = rng(hashStr('books' + w + h));
      const cols = ['#7a2a22', '#1f3a5f', '#d9b26a', '#3d5446', '#e9e6df', '#2b2b2c', '#b0623f', '#8c8f94'];
      for (let i = 0; i <= n; i++) {
        const y = (h * i) / n;
        bx(g, m, -w / 2, Math.max(0, y - 0.025), -d / 2, w / 2, Math.max(0.025, y), d / 2);
        if (i < n && h > 0.55) {
          let x = -w / 2 + 0.04;
          const ck = clutterK(), cz = ck && R() < 0.35 + 0.5 * ck ? w * (0.16 + 0.14 * R()) : 0, xEnd = w / 2 - 0.1 - cz;
          if (cz) shelfDecor(g, R, xEnd + 0.04, w / 2 - 0.05, y, (h / n) * 0.8, -d / 2 + 0.03, d / 2 - 0.04);
          while (x < xEnd) {
            const bw = 0.02 + R() * 0.035, bh = (h / n) * (0.55 + R() * 0.3);
            if (R() > 0.15) bx(g, plain(cols[Math.floor(R() * cols.length)], { roughness: 0.8 }), x, y, -d / 2 + 0.03, x + bw, y + bh, d / 2 - 0.04);
            x += bw + 0.003;
            if (R() > 0.85) x += 0.12;
          }
        }
      }
    },
    fireplace: (g, w, d, h, c) => {
      const m = plain(c, { roughness: 0.9 });
      bx(g, m, -w / 2, 0, -d / 2, w / 2, h, d / 2);
      bx(g, MATS.black(), -w * 0.32, 0.2, d / 2 - 0.25, w * 0.32, h * 0.62, d / 2 + 0.005);
      bx(g, MATS.glow('#ff9a3c'), -w * 0.22, 0.24, d / 2 - 0.2, w * 0.22, 0.34, d / 2 - 0.1);
      bx(g, MATS.glass(), -w * 0.32, 0.2, d / 2 + 0.006, w * 0.32, h * 0.62, d / 2 + 0.01);
      bx(g, MATS.wood('#6e4a32'), -w / 2 - 0.04, h, -d / 2, w / 2 + 0.04, h + 0.06, d / 2 + 0.04);
      bx(g, m, -w * 0.3, h + 0.06, -d / 2, w * 0.3, 2.7, d / 2 - 0.15);
    },
    piano: (g, w, d, h, c) => {
      const m = plain(c, { roughness: 0.15 });
      bx(g, m, -w / 2, 0, -d / 2, w / 2, h, -d / 2 + 0.3);
      bx(g, m, -w / 2, 0.62, -d / 2, w / 2, 0.75, d / 2 - 0.05);
      bx(g, plain('#f6f5f0', { roughness: 0.3 }), -w / 2 + 0.06, 0.75, -d / 2 + 0.32, w / 2 - 0.06, 0.77, d / 2 - 0.08);
      for (let i = 0; i < 36; i++) { if ([1, 4, 8].includes(i % 7) || i % 7 === 3 || i % 7 === 6) continue; const x = -w / 2 + 0.07 + (i * (w - 0.14)) / 36; bx(g, MATS.black(), x, 0.77, -d / 2 + 0.32, x + 0.012, 0.785, -d / 2 + 0.42); }
      for (const sx of [-1, 1]) bx(g, m, sx * (w / 2 - 0.03) - 0.03, 0, -d / 2, sx * (w / 2 - 0.03) + 0.03, 0.62, d / 2 - 0.05);
      bx(g, m, -0.35, 0, d / 2 + 0.15, 0.35, 0.48, d / 2 + 0.5);
    },
    rug: (g, w, d, h, c) => {
      // Kilimas stovi ant grindų apdailos (buildItems pakelia +1,3 cm); storis 1–1,5 cm, viršutinių plokštumų aukščiai skiriasi ≥2 mm
      const bind = withMaps(new T.MeshStandardMaterial({ color: darkOf(c), roughness: 1 }), weaveMaps('plain'), 0.9), pile = rugPile(c, false);
      rb(g, bind, -w / 2, 0, -d / 2, w / 2, 0.011, d / 2, 0.003);
      rb(g, pile, -w / 2 + 0.03, 0.002, -d / 2 + 0.03, w / 2 - 0.03, 0.014, d / 2 - 0.03, 0.004);   // pluoštas
      bx(g, plain(darkOf(darkOf(c)), { roughness: 1 }), -w / 2 + 0.03, 0.0135, -d / 2 + 0.03, w / 2 - 0.03, 0.0148, -d / 2 + 0.034); bx(g, plain(darkOf(darkOf(c)), { roughness: 1 }), -w / 2 + 0.03, 0.0135, d / 2 - 0.034, w / 2 - 0.03, 0.0148, d / 2 - 0.03); // apvadas
      bx(g, plain(darkOf(darkOf(c)), { roughness: 1 }), -w / 2 + 0.03, 0.0135, -d / 2 + 0.03, -w / 2 + 0.034, 0.0148, d / 2 - 0.03); bx(g, plain(darkOf(darkOf(c)), { roughness: 1 }), w / 2 - 0.034, 0.0135, -d / 2 + 0.03, w / 2 - 0.03, 0.0148, d / 2 - 0.03);
      rugFringe(g, w, d, c);
    },
    plant: (g, w, d, h, c, def, it) => {
      // rūšis ir vazono spalva – pagal daikto id (≥ 5 rūšių: fikusas, kaučiukmedis, monstera, sansevjera, palmė, papartis, alyvmedis, orchidėja)
      const seed = (it && it.id) || 'p' + w + h, hh = hashStr('pl|' + seed), kind = LEAF_KINDS[hh % LEAF_KINDS.length], pot = ['#e9e6df', '#b0623f', '#8c8f94', '#2b2b2c', '#d8cbb6', '#6f7d5c'][(hh >> 3) % 6];
      const hk = kind === 'orchid' ? 0.55 : kind === 'fern' ? 0.6 : kind === 'snake' ? 0.8 : kind === 'olive' ? 1.05 : 1;
      plantSpecies(g, kind, Math.min(w, 0.6), Math.max(0.35, h * hk), pot, seed);
    },
    floorLamp: (g, w, d, h, c) => {
      const m = MATS.metal(c);
      cy(g, m, 0, 0, 0, w * 0.4, 0.025, null, 24);
      cy(g, m, 0, 0.025, 0, 0.012, h - 0.3);
      cy(g, MATS.glow('#fff1d6'), 0, h - 0.32, 0, w * 0.5, 0.32, w * 0.3, 24);
    },
    dining: (g, w, d, h, c, def) => {
      const m = MATS.wood(c);
      rb(g, m, -w / 2, h - 0.04, -d / 2, w / 2, h, d / 2, 0.012);
      legs4(g, m, w, d, h - 0.04, 0.08, 0.03);
      if (QL() !== 'low') { const ap = 0.07, ai = 0.09; bx(g, m, -w / 2 + ai, h - 0.04 - ap, -d / 2 + ai, w / 2 - ai, h - 0.04, -d / 2 + ai + 0.02); bx(g, m, -w / 2 + ai, h - 0.04 - ap, d / 2 - ai - 0.02, w / 2 - ai, h - 0.04, d / 2 - ai); bx(g, m, -w / 2 + ai, h - 0.04 - ap, -d / 2 + ai, -w / 2 + ai + 0.02, h - 0.04, d / 2 - ai); bx(g, m, w / 2 - ai - 0.02, h - 0.04 - ap, -d / 2 + ai, w / 2 - ai, h - 0.04, d / 2 - ai); } // sijonas po stalviršiu
      topDecor(g, 'dining', -w / 2, w / 2, -d / 2, d / 2, h, 'dn' + w + d);
      const seats = def.seats || 6;
      const per = Math.max(1, Math.floor(seats / 2));
      const ends = seats - per * 2;
      const seatM = MATS.fabric('#d8d0c4');
      for (let i = 0; i < per; i++) {
        const x = -w / 2 + (w * (i + 0.5)) / per;
        chairInto(g, m, x, -d / 2 - 0.12, 0, seatM);
        chairInto(g, m, x, d / 2 + 0.12, Math.PI, seatM);
      }
      if (ends > 0) chairInto(g, m, -w / 2 - 0.12, 0, Math.PI / 2, seatM);
      if (ends > 1) chairInto(g, m, w / 2 + 0.12, 0, -Math.PI / 2, seatM);
    },
    diningRound: (g, w, d, h, c, def) => {
      const m = MATS.wood(c);
      const R = Math.min(w, d) / 2;
      const tr = def.outdoor ? R * 0.6 : R * 0.8;
      cy(g, m, 0, h - 0.04, 0, tr, 0.04, tr, 40);
      cy(g, m, 0, 0, 0, 0.05, h - 0.04);
      cy(g, m, 0, 0, 0, tr * 0.45, 0.03, null, 30);
      const n = def.seats || 4;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const rr = tr + 0.15;
        chairInto(g, m, Math.sin(a) * rr, Math.cos(a) * rr, a + Math.PI, def.outdoor ? MATS.fabric('#e9e6df') : MATS.fabric('#d8d0c4'));
      }
    },
    chair: (g, w, d, h, c) => chairInto(g, MATS.wood(c), 0, 0, Math.PI, MATS.fabric('#d8d0c4')),
    kitchen: (g, w, d, h, c, def, it) => kitchenRun(g, w, d, h, c, true, it && it.top, false, it && it.fx),
    kitchenLow: (g, w, d, h, c, def, it) => kitchenRun(g, w, d, h, c, false, it && it.top, false, it && it.fx, it && it.win),
    kitchenCorner: (g, w, d, h, c, def, it) => kitchenCorner(g, w, d, h, c, true, it && it.top),
    kitchenCornerLow: (g, w, d, h, c, def, it) => kitchenCorner(g, w, d, h, c, false, it && it.top),
    kitchenTall: (g, w, d, h, c) => {
      const m = plain(c, { roughness: 0.4 });
      const z0 = -d / 2, z1 = -d / 2 + Math.min(0.6, d);
      bx(g, m, -w / 2, 0.1, z0, w / 2, h, z1);
      bx(g, plain('#1d1d1f'), -w / 2 + 0.02, 0, z0, w / 2 - 0.02, 0.1, z1 - 0.05);
      const n = Math.max(1, Math.round(w / 0.6));
      const hm = MATS.metal('#9aa0a6');
      cabinetFronts(g, -w / 2, w / 2, 0.1, h, z1, n, hm, plain('#1d1d1f'), true, m);
      const mw = w / n;
      bx(g, MATS.screen(), -w / 2 + 0.04, 0.85, z1, -w / 2 + mw - 0.04, 1.45, z1 + 0.01);
      bx(g, MATS.metal('#c0c4c8'), -w / 2 + 0.06, 1.38, z1 + 0.01, -w / 2 + mw - 0.06, 1.41, z1 + 0.03);
      bx(g, MATS.screen(), -w / 2 + 0.04, 1.5, z1, -w / 2 + mw - 0.04, 1.88, z1 + 0.01);
    },
    island: (g, w, d, h, c, def, it) => {
      const m = plain(c, { roughness: 0.4 });
      const topM = topMat(c, it && it.top, isLight(c) ? '#3a3b3d' : '#ece9e2');
      bx(g, m, -w / 2 + 0.05, 0.1, -d / 2 + 0.05, w / 2 - 0.05, h - 0.04, d / 2 - 0.25);
      bx(g, plain('#1d1d1f'), -w / 2 + 0.08, 0, -d / 2 + 0.08, w / 2 - 0.08, 0.1, d / 2 - 0.3);
      cabinetFronts(g, -w / 2 + 0.05, w / 2 - 0.05, 0.1, h - 0.04, -d / 2 + 0.05 - 0.004, Math.max(2, Math.round(w / 0.6)), MATS.metal('#9aa0a6'), plain('#1d1d1f'), false);
      bx(g, topM, -w / 2, h - 0.04, -d / 2, w / 2, h, d / 2);
      bx(g, MATS.screen(), -0.35, h, -d / 2 + 0.12, 0.35, h + 0.005, -d / 2 + 0.6);
      for (let i = 0; i < Math.max(1, Math.floor(w / 0.6)); i++) {
        const x = -w / 2 + (w * (i + 0.5)) / Math.max(1, Math.floor(w / 0.6));
        cy(g, MATS.wood('#c9a27a'), x, 0.62, d / 2 + 0.18, 0.17, 0.05, 0.17, 20);
        for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2 + Math.PI / 4; cy(g, MATS.black(), x + Math.sin(a) * 0.12, 0, d / 2 + 0.18 + Math.cos(a) * 0.12, 0.012, 0.62); }
      }
    },
    fridge: (g, w, d, h, c, def) => {
      const wine = def && def.id === 'wine-cooler', two = !wine;
      const m = plain(c, { roughness: 0.22, metalness: lum(c) > 0.7 && c !== '#f2f2ef' ? 0.7 : 0.15 });
      rb(g, m, -w / 2, 0, -d / 2, w / 2, h, d / 2 - 0.02, 0.022);
      const dm = wine ? cached('winegl', () => new T.MeshStandardMaterial({ color: '#16191c', roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.88 })) : m;
      rb(g, dm, -w / 2 + 0.004, 0.02, d / 2 - 0.045, w / 2 - 0.004, h - 0.01, d / 2, 0.018);
      if (wine) { for (let i = 0; i < 5; i++) bx(g, MATS.wood('#8b6a4a'), -w / 2 + 0.05, 0.12 + i * (h - 0.22) / 5, -d / 2 + 0.06, w / 2 - 0.05, 0.13 + i * (h - 0.22) / 5, d / 2 - 0.12); bx(g, MATS.chrome(), w / 2 - 0.05, h * 0.25, d / 2, w / 2 - 0.038, h * 0.75, d / 2 + 0.03); return; }
      bx(g, plain('#1d1d1f'), -w / 2 + 0.01, h * 0.6, d / 2 - 0.012, w / 2 - 0.01, h * 0.607, d / 2 + 0.002);
      bx(g, MATS.chrome(), w / 2 - 0.075, h * 0.64, d / 2, w / 2 - 0.062, h * 0.88, d / 2 + 0.035);
      bx(g, MATS.chrome(), w / 2 - 0.075, h * 0.33, d / 2, w / 2 - 0.062, h * 0.56, d / 2 + 0.035);
      bx(g, plain('#3a3f45', { roughness: 0.2 }), -w * 0.12, h * 0.74, d / 2, w * 0.12, h * 0.78, d / 2 + 0.003); // ekranėlis
      if (w > 0.8) bx(g, plain('#1d1d1f'), -0.004, 0.02, d / 2 - 0.012, 0.004, h - 0.01, d / 2 + 0.002); // dvidurio šaldytuvo siūlė
    },
    stool: (g, w, d, h, c) => {
      cy(g, MATS.wood(c), 0, h - 0.05, 0, w / 2, 0.05, w / 2, 20);
      for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2 + Math.PI / 4; cy(g, MATS.black(), Math.sin(a) * w * 0.32, 0, Math.cos(a) * w * 0.32, 0.012, h - 0.05); }
      const ring = new T.Mesh(new T.TorusGeometry(w * 0.3, 0.008, 6, 20), MATS.black());
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.3; g.add(ring);
    },
    bed: (g, w, d, h, c) => {
      const f = MATS.fabric(c);
      const white = MATS.fabric('#f4f2ee'), duv = MATS.fabric('#ebe7df');
      rb(g, f, -w / 2, 0.08, -d / 2 + 0.06, w / 2, 0.36, d / 2, 0.03);
      rb(g, f, -w / 2, 0.08, -d / 2, w / 2, Math.max(0.9, h), -d / 2 + 0.09, 0.04);
      rb(g, white, -w / 2 + 0.04, 0.34, -d / 2 + 0.1, w / 2 - 0.04, 0.57, d / 2 - 0.04, 0.06);
      rb(g, duv, -w / 2 + 0.02, 0.45, -d / 2 + 0.6, w / 2 - 0.02, 0.62, d / 2 - 0.01, 0.06);
      duvetFolds(g, duv, -w / 2 + 0.03, w / 2 - 0.03, 0.62, -d / 2 + 0.6, d / 2 - 0.02);
      rb(g, MATS.fabric(darkOf(c)), -w / 2 + 0.01, 0.55, d / 2 - 0.55, w / 2 - 0.01, 0.64, d / 2 - 0.25, 0.04);
      const np = w > 1.3 ? 2 : 1;
      for (let i = 0; i < np; i++) {
        const x0 = -w / 2 + 0.1 + ((w - 0.2) * i) / np, x1 = -w / 2 + 0.1 + ((w - 0.2) * (i + 1)) / np - 0.06;
        rb(g, white, x0, 0.55, -d / 2 + 0.12, x1, 0.7, -d / 2 + 0.45, 0.07);
      }
      if (QL() !== 'low' && clutterK() > 0) { const sm = seamMat(f), hh = Math.max(0.9, h); for (let i = 1; i < 4; i++) bx(g, sm, -w / 2 + (w * i) / 4 - 0.0015, 0.62, -d / 2 + 0.088, -w / 2 + (w * i) / 4 + 0.0015, hh - 0.08, -d / 2 + 0.092); for (let i = 1; i < 4; i++) for (let k = 0; k < 2; k++) sph(g, sm, -w / 2 + (w * i) / 4, 0.7 + k * (hh - 0.95) / 2 + 0.1 * k, -d / 2 + 0.092, 0.013, 1, 1, 0.5, 1); } // galvūgalio klostės ir sagos
      legs4(g, MATS.wood('#6e4a32'), w, d, 0.08, 0.08, 0.022);
    },
    bunk: (g, w, d, h, c) => {
      const m = MATS.wood(c), white = MATS.fabric('#f4f2ee'), duv = MATS.fabric('#9cc3e6');
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, m, sx * w / 2 - (sx > 0 ? 0.06 : 0), 0, sz * d / 2 - (sz > 0 ? 0.06 : 0), sx * w / 2 + (sx < 0 ? 0.06 : 0), h, sz * d / 2 + (sz < 0 ? 0.06 : 0));
      for (const y of [0.25, 1.15]) {
        bx(g, m, -w / 2, y, -d / 2, w / 2, y + 0.06, d / 2);
        rb(g, white, -w / 2 + 0.05, y + 0.06, -d / 2 + 0.05, w / 2 - 0.05, y + 0.22, d / 2 - 0.05, 0.05);
        rb(g, duv, -w / 2 + 0.04, y + 0.18, -d / 2 + 0.6, w / 2 - 0.04, y + 0.26, d / 2 - 0.04, 0.04);
        rb(g, white, -w / 2 + 0.1, y + 0.2, -d / 2 + 0.08, w / 2 - 0.1, y + 0.32, -d / 2 + 0.4, 0.05);
      }
      bx(g, m, -w / 2, 1.45, -d / 2, w / 2, 1.5, d / 2);
      for (let k = 0; k < 5; k++) bx(g, m, w / 2 - 0.04, 0.3 + k * 0.22, d / 2 - 0.45, w / 2 + 0.02, 0.33 + k * 0.22, d / 2 - 0.1);
    },
    crib: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      bx(g, m, -w / 2, 0.25, -d / 2, w / 2, 0.29, d / 2);
      rb(g, MATS.fabric('#f4f2ee'), -w / 2 + 0.03, 0.29, -d / 2 + 0.03, w / 2 - 0.03, 0.4, d / 2 - 0.03, 0.03);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, m, sx * w / 2 - 0.025, 0, sz * d / 2 - 0.025, sx * w / 2 + 0.025, h, sz * d / 2 + 0.025);
      for (const sz of [-1, 1]) { bx(g, m, -w / 2, h - 0.04, sz * d / 2 - 0.015, w / 2, h, sz * d / 2 + 0.015); for (let x = -w / 2 + 0.06; x < w / 2 - 0.03; x += 0.07) bx(g, m, x - 0.01, 0.29, sz * d / 2 - 0.01, x + 0.01, h - 0.04, sz * d / 2 + 0.01); }
      for (const sx of [-1, 1]) { bx(g, m, sx * w / 2 - 0.015, h - 0.04, -d / 2, sx * w / 2 + 0.015, h, d / 2); for (let z = -d / 2 + 0.06; z < d / 2 - 0.03; z += 0.07) bx(g, m, sx * w / 2 - 0.01, 0.29, z - 0.01, sx * w / 2 + 0.01, h - 0.04, z + 0.01); }
    },
    nightstand: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      bx(g, m, -w / 2, 0.08, -d / 2, w / 2, h, d / 2);
      bx(g, plain('#1d1d1f'), -w / 2 + 0.01, h * 0.55, d / 2, w / 2 - 0.01, h * 0.55 + 0.004, d / 2 + 0.003);
      bx(g, MATS.metal('#c9a35a'), -0.05, h * 0.72, d / 2, 0.05, h * 0.74, d / 2 + 0.02);
      legs4(g, m, w, d, 0.08, 0.03, 0.012);
      lampSmall(g, 0, h, -0.02);
    },
    wardrobe: (g, w, d, h, c) => {
      const [cr, cg, cb] = hexToRgb(c), woody = cr > cg && cg > cb && (cr - cb) / Math.max(1, cr) > 0.22 && lum(c) < 0.8; // medienos atspalvis – su tekstūra (grūdėtumas), kitos spalvos – dažyti fasadai
      const m = woody ? MATS.wood(c) : plain(c, { roughness: 0.55 });
      rb(g, m, -w / 2, 0, -d / 2, w / 2, h, d / 2 - 0.0, 0.008);
      bx(g, plain('#1d1d1f'), -w / 2 + 0.02, 0, d / 2 - 0.05, w / 2 - 0.02, 0.02, d / 2);
      cabinetFronts(g, -w / 2, w / 2, 0.02, h - 0.02, d / 2, Math.max(2, Math.round(w / 0.5)), MATS.metal('#9aa0a6'), plain('#1d1d1f'), true, m);
      if (QL() !== 'low') { bx(g, m, -w / 2 - 0.012, h - 0.005, -d / 2 - 0.008, w / 2 + 0.012, h + 0.035, d / 2 + 0.012); bx(g, m, -w / 2 - 0.006, h - 0.045, -d / 2 - 0.004, w / 2 + 0.006, h - 0.005, d / 2 + 0.006); } // karnizas
    },
    dresser: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      bx(g, m, -w / 2, 0.1, -d / 2, w / 2, h, d / 2);
      legs4(g, m, w, d, 0.1, 0.04, 0.015);
      const gap = plain('#1d1d1f');
      for (let r = 1; r < 3; r++) bx(g, gap, -w / 2 + 0.01, 0.1 + ((h - 0.1) * r) / 3, d / 2, w / 2 - 0.01, 0.1 + ((h - 0.1) * r) / 3 + 0.004, d / 2 + 0.003);
      bx(g, gap, -0.002, 0.11, d / 2, 0.002, h - 0.01, d / 2 + 0.003);
      for (let r = 0; r < 3; r++) for (const sx of [-1, 1]) sph(g, MATS.metal('#c9a35a'), sx * w / 4, 0.1 + ((h - 0.1) * (r + 0.5)) / 3, d / 2 + 0.015, 0.015);
      if (w >= 0.7) topDecor(g, 'dresser', -w / 2 + 0.05, w / 2 - 0.05, -d / 2, d / 2, h, 'd' + w);
    },
    desk: (g, w, d, h, c, def) => {
      if (def && def.id === 'workbench') return workbenchInto(g, w, d, h, c); // darbastalis (garažas / dirbtuvės) – be monitoriaus ir biuro kėdės
      const m = MATS.wood(c), bk = MATS.black();
      bx(g, m, -w / 2, h - 0.03, -d / 2, w / 2, h, d / 2);
      for (const sx of [-1, 1]) { bx(g, bk, sx * (w / 2 - 0.05) - 0.02, 0, -d / 2 + 0.05, sx * (w / 2 - 0.05) + 0.02, h - 0.03, -d / 2 + 0.09); bx(g, bk, sx * (w / 2 - 0.05) - 0.02, 0, d / 2 - 0.09, sx * (w / 2 - 0.05) + 0.02, h - 0.03, d / 2 - 0.05); bx(g, bk, sx * (w / 2 - 0.05) - 0.02, 0, -d / 2 + 0.05, sx * (w / 2 - 0.05) + 0.02, 0.03, d / 2 - 0.05); }
      bx(g, bk, -0.12, h, -d / 2 + 0.1, 0.12, h + 0.01, -d / 2 + 0.25);
      bx(g, bk, -0.02, h, -d / 2 + 0.15, 0.02, h + 0.15, -d / 2 + 0.18);
      bx(g, bk, -0.3, h + 0.12, -d / 2 + 0.12, 0.3, h + 0.47, -d / 2 + 0.14);
      bx(g, MATS.screen(), -0.29, h + 0.13, -d / 2 + 0.141, 0.29, h + 0.46, -d / 2 + 0.143);
      bx(g, plain('#2b2c2e'), -0.22, h, 0.0, 0.22, h + 0.015, 0.14);
      officeChair(g, 0, d / 2 + 0.2, Math.PI);
    },
    deskCorner: (g, w, d, h, c) => {
      const m = MATS.wood(c), bk = MATS.black();
      bx(g, m, -w / 2, h - 0.03, -d / 2, w / 2, h, -d / 2 + 0.7);
      bx(g, m, -w / 2, h - 0.03, -d / 2 + 0.7, -w / 2 + 0.7, h, d / 2);
      for (const [x, z] of [[w / 2 - 0.05, -d / 2 + 0.05], [w / 2 - 0.05, -d / 2 + 0.65], [-w / 2 + 0.05, d / 2 - 0.05], [-w / 2 + 0.65, d / 2 - 0.05], [-w / 2 + 0.05, -d / 2 + 0.05]]) cy(g, bk, x, 0, z, 0.02, h - 0.03);
      bx(g, bk, -0.3, h + 0.12, -d / 2 + 0.1, 0.3, h + 0.47, -d / 2 + 0.12);
      bx(g, MATS.screen(), -0.29, h + 0.13, -d / 2 + 0.121, 0.29, h + 0.46, -d / 2 + 0.123);
      bx(g, bk, -0.02, h, -d / 2 + 0.12, 0.02, h + 0.15, -d / 2 + 0.15);
      officeChair(g, -0.1, -d / 2 + 0.95, Math.PI + 0.5);
    },
    officeChair: (g, w, d, h, c) => officeChair(g, 0, 0, Math.PI, '#3a3d42'),
    toilet: (g, w, d, h, c) => {
      const cer = plain(c || '#ffffff', { roughness: 0.1 }), ch = MATS.chrome(), z0 = -d / 2;
      rb(g, plain('#f1f0ec', { roughness: 0.6 }), -0.3, 0, z0, 0.3, 1.1, z0 + 0.14, 0.012); // sienos įleidžiamas rėmas
      rb(g, plain('#fafaf8', { roughness: 0.15 }), -0.12, 0.9, z0 + 0.14, 0.12, 1.06, z0 + 0.153, 0.012); // nuleidimo plokštė
      for (const sx of [-0.04, 0.04]) cy(g, ch, sx, 0.97, z0 + 0.158, 0.02, 0.006, 0.02, 20).rotation.x = Math.PI / 2; // du mygtukai (pilnas / ekonomiškas)
      const bowl = cy(g, cer, 0, 0.22, z0 + 0.36, 0.19, 0.2, 0.2, 28); bowl.scale.z = 1.35;
      const b2 = cy(g, cer, 0, 0.12, z0 + 0.32, 0.12, 0.1, 0.19, 28); b2.scale.z = 1.3;
      bx(g, cer, -0.15, 0.1, z0 + 0.14, 0.15, 0.42, z0 + 0.22);
      if (QL() !== 'low') {
        const seat = cy(g, plain('#f4f4f1', { roughness: 0.25 }), 0, 0.425, z0 + 0.37, 0.2, 0.022, 0.2, 28); seat.scale.z = 1.38; // sėdynė
        const lid = cy(g, plain('#f8f8f6', { roughness: 0.2 }), 0, 0.449, z0 + 0.37, 0.188, 0.014, 0.188, 28); lid.scale.z = 1.3; // dangtis
        for (const sx of [-0.1, 0.1]) cy(g, ch, sx, 0.43, z0 + 0.165, 0.011, 0.03, null, 10).rotation.z = Math.PI / 2; // vyriai
        const inner = cy(g, plain('#c9ccce', { roughness: 0.05 }), 0, 0.395, z0 + 0.37, 0.12, 0.004, 0.12, 24); inner.scale.z = 1.5; // vandens veidrodis
      }
    },
    vanity: (g, w, d, h, c, def) => {
      const m = MATS.wood(c), hl = MATS.metal('#9aa0a6'), ch = MATS.chrome();
      rb(g, m, -w / 2, 0.35, -d / 2, w / 2, 0.73, d / 2 - 0.02, 0.01);
      for (const dy of [0.35 + 0.19]) bx(g, plain('#1d1d1f'), -w / 2 + 0.01, dy, d / 2 - 0.02, w / 2 - 0.01, dy + 0.004, d / 2 - 0.016); // stalčių tarpas
      for (const yy of [0.62, 0.43]) bx(g, hl, -w / 2 + w * 0.3, yy, d / 2 - 0.018, w / 2 - w * 0.3, yy + 0.012, d / 2 - 0.004); // ilgos rankenos
      rb(g, MATS.ceramic(), -w / 2 - 0.005, 0.73, -d / 2 - 0.005, w / 2 + 0.005, 0.85, d / 2 + 0.005, 0.012); // stalviršis
      const n = def.id === 'sink2' ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + (w * (i + 0.5)) / n;
        rb(g, plain('#eef0f0', { roughness: 0.08 }), x - 0.22, 0.8, -d / 2 + 0.1, x + 0.22, 0.851, d / 2 - 0.06, 0.03);
        if (QL() !== 'low') { cy(g, plain('#6b6f75', { roughness: 0.3, metalness: 0.7 }), x, 0.8505, 0.02, 0.022, 0.002, 0.022, 16); bx(g, plain('#d4d8da', { roughness: 0.1 }), x - 0.05, 0.851, d / 2 - 0.075, x + 0.05, 0.8525, d / 2 - 0.068); }
        cy(g, ch, x, 0.85, -d / 2 + 0.05, 0.015, 0.2);
        bx(g, ch, x - 0.012, 1.02, -d / 2 + 0.05, x + 0.012, 1.04, -d / 2 + 0.17);
        if (QL() !== 'low') cy(g, ch, x, 1.04, -d / 2 + 0.17, 0.012, 0.03, null, 10); // snapelio galas
      }
    },
    shower: (g0, w, d, h, c) => {
      const g = new T.Group(); // modelis ~2,1 m (kolonėlė su lietaus galva) – sumažinamas pagal daikto aukštį (pastogėje – ne aukščiau stogo)
      const cer = MATS.ceramic(), ch = MATS.chrome(), cabin = w <= d * 1.15; // kabina su durimis arba walk-in sienelė
      rb(g, cer, -w / 2, 0, -d / 2, w / 2, 0.05, d / 2, 0.012);
      const dr = bx(g, plain('#6b6f75', { roughness: 0.3, metalness: 0.6 }), -0.07, 0.05, -0.012 + (d / 2 - 0.3) * 0.4, 0.07, 0.052, 0.012 + (d / 2 - 0.3) * 0.4);
      const gm = MATS.glass(), fr = (x0, x1, z0, z1) => { const o = bx(g, gm, x0, 0.05, z0, x1, 2.0, z1); o.castShadow = false; return o; };
      const t = 0.008;
      if (cabin) { // dvi stiklo sienelės + durys su rankenėle
        fr(-w / 2, -w / 2 + t, -d / 2 + 0.02, d / 2); // šoninė
        fr(-w / 2, w / 2 - 0.02, d / 2 - t, d / 2);   // priekinė (durys)
        bx(g, ch, -w / 2, 1.99, d / 2 - 0.014, w / 2 - 0.02, 2.01, d / 2 + 0.002); bx(g, ch, -w / 2, 0.05, d / 2 - 0.014, w / 2 - 0.02, 0.07, d / 2 + 0.002);
        bx(g, ch, -w / 2, 0.05, -d / 2 + 0.02, -w / 2 + 0.014, 2.01, -d / 2 + 0.034);
        bx(g, ch, w / 2 - 0.03, 0.05, d / 2 - 0.014, w / 2 - 0.016, 2.01, d / 2 + 0.002);
        cy(g, ch, w * 0.12, 0.9, d / 2 + 0.03, 0.01, 0.3);
      } else {
        fr(-w / 2, -w / 2 + w * 0.68, d / 2 - t, d / 2);
        bx(g, ch, -w / 2, 1.99, d / 2 - 0.014, -w / 2 + w * 0.68, 2.01, d / 2 + 0.002);
        bx(g, ch, -w / 2 + w * 0.68 - 0.016, 0.05, d / 2 - 0.014, -w / 2 + w * 0.68, 2.01, d / 2 + 0.002);
        { const st = new T.Mesh(cylGeo(0.008, 0.008, d * 0.55, 8), ch); st.rotation.x = Math.PI / 2; st.position.set(-w / 2 + w * 0.34, 1.9, d / 2 - d * 0.275); g.add(st); }
      }
      // dušo kolonėlė: termostatas, lietaus galva, rankinis dušas ant bėgelio
      const zc = -d / 2 + 0.03, xc = w * 0.5 - (cabin ? 0.18 : 0.3);
      bx(g, ch, xc - 0.005, 0.2, zc - 0.01, xc + 0.005, 2.1, zc + 0.002);
      bx(g, plain('#e9e9e7', { roughness: 0.15, metalness: 0.7 }), xc - 0.1, 1.0, zc, xc + 0.1, 1.14, zc + 0.045);
      cy(g, ch, xc - 0.055, 1.14, zc + 0.045, 0.02, 0.03); cy(g, ch, xc + 0.055, 1.14, zc + 0.045, 0.02, 0.03);
      bx(g, ch, xc - 0.008, 2.08, zc, xc + 0.008, 2.1, zc + 0.26);
      cy(g, ch, xc, 2.065, zc + 0.26, 0.13, 0.025, 0.13, 28);
      cy(g, plain('#cfd2d4', { roughness: 0.25, metalness: 0.6 }), xc, 2.062, zc + 0.26, 0.12, 0.004, 0.12, 28);
      bx(g, ch, xc - 0.075, 1.45, zc + 0.002, xc - 0.07, 1.8, zc + 0.03);
      cy(g, plain('#d8dadb', { roughness: 0.2, metalness: 0.7 }), xc - 0.0725, 1.55, zc + 0.045, 0.014, 0.17);
      g.scale.y = Math.min(1, h / 2.1);
      g0.add(g);
    },
    bathtub: (g, w, d, h, c) => {
      const cer = MATS.ceramic(), ch = MATS.chrome(), wall = 0.055, r = Math.min(0.12, d / 3.5);
      const k = 'tub|' + w.toFixed(2) + '|' + d.toFixed(2) + '|' + h.toFixed(2);
      if (!GEO.has(k)) {
        const rr = (sh, x0, z0, x1, z1, rad) => { sh.moveTo(x0 + rad, z0); sh.lineTo(x1 - rad, z0); sh.absarc(x1 - rad, z0 + rad, rad, -Math.PI / 2, 0, false); sh.lineTo(x1, z1 - rad); sh.absarc(x1 - rad, z1 - rad, rad, 0, Math.PI / 2, false); sh.lineTo(x0 + rad, z1); sh.absarc(x0 + rad, z1 - rad, rad, Math.PI / 2, Math.PI, false); sh.lineTo(x0, z0 + rad); sh.absarc(x0 + rad, z0 + rad, rad, Math.PI, Math.PI * 1.5, false); return sh; };
        const sh = rr(new T.Shape(), -w / 2, -d / 2, w / 2, d / 2, r), hole = rr(new T.Path(), -w / 2 + wall, -d / 2 + wall, w / 2 - wall, d / 2 - wall, Math.max(0.04, r - wall * 0.5));
        sh.holes.push(hole);
        const geo = new T.ExtrudeGeometry(sh, { depth: h - 0.1, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 10 });
        geo.rotateX(-Math.PI / 2); geo.translate(0, 0.1, 0); GEO.set(k, geo);
      }
      const shell = new T.Mesh(GEO.get(k), cer); g.add(shell);
      rb(g, cer, -w / 2 + 0.01, 0, -d / 2 + 0.01, w / 2 - 0.01, 0.11, d / 2 - 0.01, 0.04);
      bx(g, plain('#e4eaec', { roughness: 0.08 }), -w / 2 + wall, 0.108, -d / 2 + wall, w / 2 - wall, 0.112, d / 2 - wall);
      cy(g, ch, -w / 2 + 0.14, 0.111, 0, 0.022, 0.004);
      cy(g, ch, 0, h - 0.04, -d / 2 + 0.03, 0.012, 0.004);
      // bortinis maišytuvas (pastatomas ant krašto) ir snapelis
      cy(g, ch, w / 2 - 0.09, h, -d / 2 + wall / 2, 0.014, 0.16);
      bx(g, ch, w / 2 - 0.098, h + 0.15, -d / 2 + wall / 2, w / 2 - 0.082, h + 0.17, -d / 2 + wall / 2 + 0.12);
      bx(g, ch, w / 2 - 0.15, h + 0.04, -d / 2 + wall / 2 - 0.012, w / 2 - 0.03, h + 0.06, -d / 2 + wall / 2 + 0.012);
    },
    bathFree: (g, w, d, h, c) => {
      const pts = [new T.Vector2(0, 0.0), new T.Vector2(0.3, 0.0), new T.Vector2(0.38, 0.15), new T.Vector2(0.4, h), new T.Vector2(0.36, h), new T.Vector2(0.34, 0.15), new T.Vector2(0.28, 0.07), new T.Vector2(0, 0.07)];
      const k = 'lathe|' + h.toFixed(2);
      if (!GEO.has(k)) GEO.set(k, new T.LatheGeometry(pts, 40));
      const o = new T.Mesh(GEO.get(k), cached('tubm', () => new T.MeshStandardMaterial({ color: '#fbfbfa', roughness: 0.12, side: T.DoubleSide })));
      o.scale.set(w / 0.8, 1, d / 0.8); g.add(o);
      cy(g, MATS.chrome(), w / 2 + 0.12, 0, 0, 0.02, 0.95);
      bx(g, MATS.chrome(), w / 2 - 0.08, 0.93, -0.012, w / 2 + 0.12, 0.95, 0.012);
    },
    towel: (g, w, d, h, c) => {
      // sieninis vonios radiatorius: vertikalūs vamzdžiai, 9 skersiniai, laikikliai prie sienos ir pakabintas rankšluostis
      const ch = c && /^#(f|e)[0-9a-f]{5}$/i.test(c) ? plain(c, { roughness: 0.35, metalness: 0.1 }) : MATS.chrome();
      const z = -d / 2 + 0.035, y0 = 0.3;
      for (const sx of [-1, 1]) {
        const x = sx * (w / 2 - 0.02);
        cy(g, ch, x, y0, z, 0.014, h, null, 14);
        sph(g, ch, x, y0, z, 0.014); sph(g, ch, x, y0 + h, z, 0.014);
        for (const yy of [y0 + 0.05, y0 + h - 0.06]) bx(g, ch, x - 0.012, yy, -d / 2, x + 0.012, yy + 0.02, z);
      }
      const n = 9;
      for (let i = 0; i < n; i++) { const y = y0 + 0.07 + (h - 0.14) * (i / (n - 1)); const r = new T.Mesh(cylGeo(0.01, 0.01, w - 0.04, 12), ch); r.rotation.z = Math.PI / 2; r.position.set(0, y, z); g.add(r); }
      const ty = y0 + 0.07 + (h - 0.14) * (5 / (n - 1));
      rb(g, MATS.fabric('#e9e4da'), -w / 2 + 0.05, ty - 0.2, z - 0.022, w / 2 - 0.05, ty + 0.06, z + 0.022, 0.012);
    },
    washer: (g, w, d, h, c) => {
      rb(g, plain('#f6f6f4', { roughness: 0.3 }), -w / 2, 0, -d / 2, w / 2, h, d / 2, 0.02);
      bx(g, plain('#d9dadb'), -w / 2 + 0.03, h - 0.12, d / 2 - 0.002, w / 2 - 0.03, h - 0.02, d / 2 + 0.004);
      const ring = new T.Mesh(new T.TorusGeometry(0.17, 0.025, 10, 30), MATS.chrome());
      ring.position.set(0, h * 0.45, d / 2 + 0.01); g.add(ring);
      const dr = cy(g, plain('#2a3540', { roughness: 0.05, metalness: 0.3 }), 0, 0, 0, 0.16, 0.01, 0.16, 30);
      dr.rotation.x = Math.PI / 2; dr.position.set(0, h * 0.45, d / 2 + 0.005);
    },
    mirror: (g, w, d, h, c, def) => {
      const y0 = def && def.z != null ? 0 : 1.1; // jau pakeltas daiktas (def.z) – be papildomo pakėlimo (prieškambario veidrodis buvo iki 3 m)
      bx(g, MATS.glow('#fff8e8'), -w / 2 - 0.01, y0 - 0.01, -d / 2, w / 2 + 0.01, y0 + h + 0.01, -d / 2 + 0.01);
      bx(g, MATS.mirror(), -w / 2, y0, -d / 2 + 0.01, w / 2, y0 + h, -d / 2 + 0.025);
    },
    art: (g, w, d, h, c) => {
      bx(g, MATS.black(), -w / 2, 0, -d / 2, w / 2, h, d / 2);
      bx(g, plain('#f4f2ee', { roughness: 0.8 }), -w / 2 + 0.02, 0.02, d / 2 - 0.004, w / 2 - 0.02, h - 0.02, d / 2 + 0.002);
      const R = rng(hashStr('art' + w + h + c));
      const iw = w - 0.12, ih = h - 0.12;
      for (let i = 0; i < 4; i++) {
        const x0 = -iw / 2 + R() * iw * 0.5, y0 = 0.06 + R() * ih * 0.5;
        bx(g, plain(i % 2 ? c : darkOf(c), { roughness: 0.85 }), x0, y0, d / 2 + 0.002, Math.min(iw / 2, x0 + iw * (0.25 + R() * 0.4)), Math.min(0.06 + ih, y0 + ih * (0.25 + R() * 0.4)), d / 2 + 0.0045 + i * 0.002);
      }
    },
    artSet: (g, w, d, h, c) => {
      const fr = [[-0.5, 0.1, 0.3, 0.9], [-0.18, 0.35, 0.28, 0.65], [-0.18, 0.0, 0.28, 0.3], [0.14, 0.15, 0.36, 0.8]];
      fr.forEach(([fx, fy, fw, fh], i) => {
        const x0 = fx * w, x1 = x0 + fw * w, y0 = fy * h, y1 = fh * h + (fy > 0.3 ? 0 : 0);
        bx(g, i % 2 ? MATS.wood('#c9a27a') : MATS.black(), x0, y0, -d / 2, x1, Math.max(y0 + 0.12, y1), d / 2);
        bx(g, plain(i === 1 ? c : i === 3 ? darkOf(c) : '#e9e4da', { roughness: 0.85 }), x0 + 0.02, y0 + 0.02, d / 2, x1 - 0.02, Math.max(y0 + 0.1, y1 - 0.02), d / 2 + 0.002);
      });
    },
    curtain: (g, w, d, h, c) => {
      const f = MATS.fabric(c), rod = MATS.metal('#2b2b2c');
      bx(g, rod, -w / 2, h - 0.04, -0.012, w / 2, h - 0.02, 0.012);
      for (const sx of [-0.5, 0.5]) sph(g, rod, sx * (w + 0.04), h - 0.03, 0, 0.022);
      const pw = Math.min(0.55, w * 0.26), folds = Math.max(3, Math.round(pw / 0.11));
      for (const sx of [-1, 1]) {
        const x0 = sx < 0 ? -w / 2 + 0.02 : w / 2 - 0.02 - pw;
        pleatPanel(g, f, x0, x0 + pw, 0.01, h - 0.05, 0, LOW ? 0.0 : 0.03, folds);
        if (LOW) bx(g, f, x0, 0.01, -0.01, x0 + pw, h - 0.05, 0.01);
        // surišimas
        bx(g, plain('#2b2b2c', { roughness: 0.8 }), x0 + pw * (sx < 0 ? 0.75 : 0.25) - 0.02, h * 0.45, -0.045, x0 + pw * (sx < 0 ? 0.75 : 0.25) + 0.02, h * 0.45 + 0.03, 0.045);
      }
    },
    mirrorFloor: (g, w, d, h, c) => {
      const piv = new T.Group(); piv.position.set(0, 0, d / 2 - 0.04); piv.rotation.x = -Math.atan2(d - 0.08, h); g.add(piv);
      const fm = c === '#c9a27a' ? MATS.wood(c) : plain(c, { roughness: 0.35, metalness: c === '#d9b26a' ? 0.8 : 0 });
      bx(piv, fm, -w / 2, 0, -0.035, w / 2, h, 0);
      bx(piv, MATS.mirror(), -w / 2 + 0.03, 0.03, -0.001, w / 2 - 0.03, h - 0.03, 0.004);
    },
    shelfDeco: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      bx(g, m, -w / 2, 0, -d / 2, w / 2, 0.03, d / 2);
      const R = rng(hashStr('sd' + w));
      const cols = ['#7a2a22', '#1f3a5f', '#d9b26a', '#3d5446', '#e9e6df', '#2b2b2c', '#b0623f'];
      let x = -w / 2 + 0.04;
      while (x < -0.05) { const bw = 0.025 + R() * 0.03, bh = 0.18 + R() * 0.1; bx(g, plain(cols[Math.floor(R() * cols.length)], { roughness: 0.8 }), x, 0.03, -d / 2 + 0.02, x + bw, 0.03 + bh, d / 2 - 0.03); x += bw + 0.004; }
      cy(g, plain('#e9e6df', { roughness: 0.5 }), w * 0.18, 0.03, 0, 0.05, 0.16, 0.04, 16);
      const lf = MATS.leaf('#4f7f35');
      for (let i = 0; i < 4; i++) sp(g, lf, w * 0.32 + (R() - 0.5) * 0.06, 0.1 + R() * 0.06, (R() - 0.5) * 0.06, 0.05, 1, 0.7, 1, 0);
      bx(g, MATS.metal('#c9a35a'), w / 2 - 0.12, 0.03, -0.04, w / 2 - 0.04, 0.07, 0.04);
    },
    saunaBench: (g, w, d, h, c) => {
      const m = MATS.wood('#d9bf98');
      for (const [y, z0, z1] of [[0.45, -d / 2, d / 2], [0.95, -d / 2, -d / 2 + d * 0.5]]) {
        for (let z = z0; z < z1 - 0.05; z += 0.1) bx(g, m, -w / 2, y - 0.03, z + 0.01, w / 2, y, z + 0.09);
        for (let x = -w / 2 + 0.1; x <= w / 2 - 0.05; x += Math.max(0.5, (w - 0.2) / 3)) bx(g, m, x - 0.025, 0, z0 + 0.05, x + 0.025, y - 0.03, z0 + 0.1), bx(g, m, x - 0.025, 0, z1 - 0.1, x + 0.025, y - 0.03, z1 - 0.05);
      }
    },
    saunaStove: (g, w, d, h, c) => {
      bx(g, MATS.metal('#2a2b2d'), -w / 2, 0.1, -d / 2, w / 2, h * 0.75, d / 2);
      legs4(g, MATS.black(), w, d, 0.1, 0.04, 0.015);
      const R = rng(7);
      for (let i = 0; i < 22; i++) { const st = sp(g, plain('#7d7a76', { roughness: 1, flatShading: true }), (R() - 0.5) * w * 0.8, h * 0.75 + R() * h * 0.25, (R() - 0.5) * d * 0.8, 0.05 + R() * 0.03, 1, 0.8, 1, 0); st.rotation.set(R() * 3, R() * 3, 0); }
      for (const sx of [-1, 1]) bx(g, MATS.metal('#3a3b3d'), sx * w / 2 - 0.01, h * 0.75, -d / 2, sx * w / 2 + 0.01, h, d / 2);
    },
    boiler: (g, w, d, h, c) => {
      rb(g, plain('#f4f4f2', { roughness: 0.4 }), -w / 2, 0.05, -d / 2, w / 2, h, d / 2, 0.02);
      bx(g, MATS.screen(), -0.1, h - 0.3, d / 2, 0.1, h - 0.18, d / 2 + 0.005);
      for (let i = 0; i < 3; i++) cy(g, MATS.metal('#b87333'), -w / 4 + (i * w) / 4, 0, -d / 4, 0.02, 0.06);
    },
    car: (g, w, d, h, c) => {
      const body = plain(c, { roughness: 0.25, metalness: 0.6 });
      const gl = plain('#1c2530', { roughness: 0.05, metalness: 0.5 });
      rb(g, body, -w / 2 + 0.02, 0.28, -d / 2, w / 2 - 0.02, 0.9, d / 2, 0.15);
      rb(g, gl, -w / 2 + 0.12, 0.85, -d * 0.28, w / 2 - 0.12, h, d * 0.18, 0.16);
      rb(g, body, -w / 2 + 0.14, h - 0.06, -d * 0.24, w / 2 - 0.14, h + 0.01, d * 0.14, 0.05);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const wh = new T.Mesh(cylGeo(0.33, 0.33, 0.24, 24), plain('#18191b', { roughness: 0.9 }));
        wh.rotation.z = Math.PI / 2; wh.position.set(sx * (w / 2 - 0.12), 0.33, sz * (d / 2 - 0.75)); g.add(wh);
        const hub = new T.Mesh(cylGeo(0.2, 0.2, 0.25, 16), MATS.chrome());
        hub.rotation.z = Math.PI / 2; hub.position.copy(wh.position); g.add(hub);
      }
      for (const sx of [-1, 1]) {
        bx(g, MATS.glow('#ffffff'), sx * (w / 2 - 0.25) - 0.15, 0.65, d / 2 - 0.02, sx * (w / 2 - 0.25) + 0.15, 0.72, d / 2 + 0.005);
        bx(g, MATS.glow('#e0251b'), sx * (w / 2 - 0.25) - 0.15, 0.7, -d / 2 - 0.005, sx * (w / 2 - 0.25) + 0.15, 0.78, -d / 2 + 0.02);
      }
    },
    socket: (g, w, d, h, c, def) => {
      bx(g, plain('#fbfbf9', { roughness: 0.4 }), -0.04, 0, -d / 2, 0.04, 0.08, -d / 2 + 0.012);
      if (def.id === 'switch') bx(g, plain('#e9e9e6'), -0.025, 0.015, -d / 2 + 0.012, 0.025, 0.065, -d / 2 + 0.018);
      else for (const sx of [-1, 1]) bx(g, MATS.black(), sx * 0.012 - 0.004, 0.036, -d / 2 + 0.012, sx * 0.012 + 0.004, 0.044, -d / 2 + 0.014);
    },
    ceilingLight: (g, w, d, h, c) => {
      cy(g, plain(c, { roughness: 0.4 }), 0, h - 0.07, 0, w / 2, 0.07, w / 2 * 0.95, 30);
      cy(g, MATS.glow('#fff6e2'), 0, h - 0.072, 0, w / 2 * 0.85, 0.004, null, 30);
    },
    pendant: (g, w, d, h, c) => {
      cy(g, MATS.black(), 0, 0.3, 0, 0.004, h - 0.3, null, 6);
      cy(g, plain(c, { roughness: 0.4, side: T.DoubleSide }), 0, 0.05, 0, w / 2, 0.28, 0.05, 30);
      sph(g, MATS.glow('#fff1d0'), 0, 0.12, 0, 0.06);
      cy(g, plain(c), 0, h - 0.02, 0, 0.05, 0.02);
    },
    tree: (g, w, d, h, c, def, it) => {
      // lapuotis: kamienas su šakomis ir sluoksniuoti netaisyklingi lapų kuokštai (viršus šviesesnis) – C1
      const R = rng(hashStr(it.id || 'tree'));
      const tr = Math.max(0.06, w * 0.035);
      cy(g, MATS.bark(), 0, 0, 0, tr, h * 0.56, Math.max(0.04, w * 0.022), 10);
      const crownY = h * 0.66, crR = w * 0.42, crH = h * 0.34;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + R() * 0.8, L = crR * (0.55 + R() * 0.3);
        const b = new T.Mesh(cylGeo(tr * 0.32, tr * 0.55, L, 6), MATS.bark());
        b.position.set(Math.cos(a) * L * 0.32, h * (0.44 + R() * 0.12) + L * 0.38, Math.sin(a) * L * 0.32);
        b.rotation.set(Math.sin(a) * 0.85, 0, -Math.cos(a) * 0.85);
        g.add(b);
      }
      const shades = ['#3f6b28', '#4a7a30', '#557f34', '#5f8c3a', '#6b9842'];
      const n = 16;
      for (let i = 0; i < n; i++) {
        // taškai elipsoido paviršiuje ir šiek tiek viduje; apačia – rečiau
        const u = R() * 2 - 1, a = R() * Math.PI * 2;
        const yN = u * 0.8 + 0.12, rr = Math.sqrt(Math.max(0, 1 - yN * yN));
        const k = 0.55 + R() * 0.4;
        const x = Math.cos(a) * rr * crR * k, y = crownY + yN * crH * 0.7 * k, z = Math.sin(a) * rr * crR * k;
        const top = N.clamp((yN + 1) / 2, 0, 1);
        const col = shades[Math.min(shades.length - 1, Math.floor(top * shades.length * 0.85 + R() * 1.4))];
        const s = w * (0.11 + R() * 0.07);
        const vk = 'leafclump|' + Math.floor(R() * 4);
        if (!GEO.has(vk)) {
          const gg = new T.IcosahedronGeometry(1, 2), pa = gg.attributes.position, seed = hashStr(vk);
          for (let j = 0; j < pa.count; j++) {
            const vx = pa.getX(j), vy = pa.getY(j), vz = pa.getZ(j);
            const nz = Math.sin(vx * 5.1 + seed % 7) * Math.cos(vy * 4.3 + seed % 5) * Math.sin(vz * 4.7 + seed % 3);
            const f = 1 + 0.22 * nz + 0.08 * Math.sin((vx + vz) * 11 + vy * 7);
            pa.setXYZ(j, vx * f, vy * f * 0.82, vz * f);
          }
          // minkštos (sferinės) normalės – briaunų nesimato
          const nr = gg.attributes.normal;
          for (let j = 0; j < pa.count; j++) { const l = Math.hypot(pa.getX(j), pa.getY(j) / 0.82, pa.getZ(j)) || 1; nr.setXYZ(j, pa.getX(j) / l, pa.getY(j) / 0.82 / l, pa.getZ(j) / l); }
          GEO.set(vk, gg);
        }
        const o = new T.Mesh(GEO.get(vk), leafSmooth(col));
        o.position.set(x, y, z);
        o.scale.setScalar(s);
        o.rotation.set(R() * 3, R() * 3, R() * 3);
        o.castShadow = true;
        g.add(o);
      }
      // išorinis lapų sluoksnis – permatomos (alpha) lapų kortelės, kad lajos kraštas būtų lapuotas, o ne briaunotas
      g.add(leafCards(R, 0, crownY, 0, crR * 1.05, crH * 0.82, w * 0.26, 150, '#5a8a38'));
    },
    conifer: (g, w, d, h, c) => {
      cy(g, MATS.bark(), 0, 0, 0, Math.max(0.05, w * 0.04), h * 0.2, null, 8);
      const m = leafSmooth('#26482a');
      for (let i = 0; i < 4; i++) {
        const y0 = h * (0.12 + i * 0.2), r = (w / 2) * (1 - i * 0.2) * 0.86;
        const k = 'cone|' + r.toFixed(2) + '|' + (h * 0.38).toFixed(2);
        if (!GEO.has(k)) GEO.set(k, new T.ConeGeometry(r, h * 0.38, 12));
        const o = new T.Mesh(GEO.get(k), m); o.position.y = y0 + h * 0.19; o.castShadow = true; g.add(o);
      }
      // spyglių šakelių sluoksnis – kontūras netaisyklingas, ne lygus kūgis (C1)
      g.add(coneCards(rng(hashStr('cf' + w.toFixed(2) + h.toFixed(2))), h * 0.12, h * 0.98, w / 2 * 0.92, w * 0.22, 210, '#3a6a36'));
    },
    thuja: (g, w, d, h, c) => {
      cy(g, MATS.bark(), 0, 0, 0, 0.04, 0.3);
      sp(g, leafSmooth('#26482a'), 0, h * 0.52, 0, w / 2 * 0.82, 1, (h * 0.5) / (w / 2), 1, 1);
      // žvynuotų šakelių sluoksnis (C1)
      g.add(leafCards(rng(hashStr('th' + w.toFixed(2) + h.toFixed(2))), 0, h * 0.52, 0, w / 2 * 0.86, h * 0.45, w * 0.24, 230, '#355f30', true));
    },
    bush: (g, w, d, h, c, def, it) => {
      const R = rng(hashStr(it.id || 'bush'));
      for (let i = 0; i < 3; i++) sp(g, leafSmooth(i % 2 ? '#456f2f' : '#4f7f35'), (R() - 0.5) * w * 0.4, h * 0.45, (R() - 0.5) * d * 0.4, Math.min(w, d) * 0.34, 1, h / Math.min(w, d) * 1.1, 1, 1);
      g.add(leafCards(R, 0, h * 0.48, 0, Math.min(w, d) * 0.5, h * 0.46, Math.min(w, d) * 0.3, 70, '#5a8a38'));
    },
    hedge: (g, w, d, h, c) => rb(g, MATS.leaf('#4a7a36'), -w / 2, 0, -d / 2, w / 2, h, d / 2, 0.12),
    flowerbed: (g, w, d, h, c, def, it) => {
      bx(g, MATS.wood('#7a5a40'), -w / 2, 0, -d / 2, w / 2, 0.2, d / 2);
      bx(g, MATS.soil(), -w / 2 + 0.03, 0.2, -d / 2 + 0.03, w / 2 - 0.03, 0.21, d / 2 - 0.03);
      const R = rng(hashStr(it.id || 'fb'));
      const fc = ['#e0435a', '#f2c230', '#f5a6c8', '#ffffff', '#9a6bd1'];
      for (let i = 0; i < Math.round(w * d * 30); i++) {
        const x = (R() - 0.5) * (w - 0.1), z = (R() - 0.5) * (d - 0.1);
        sp(g, MATS.leaf('#4f7f35'), x, 0.26, z, 0.07, 1, 0.8, 1, 0);
        sp(g, plain(fc[Math.floor(R() * fc.length)], { roughness: 0.8 }), x, 0.34, z, 0.035, 1, 1, 1, 0);
      }
    },
    lounger: (g, w, d, h, c) => {
      const m = plain(c, { roughness: 0.5 });
      bx(g, m, -w / 2, 0.1, -d / 2, w / 2, 0.15, d / 2);
      legs4(g, m, w, d, 0.1, 0.05, 0.015);
      rb(g, MATS.fabric('#e9e6df'), -w / 2 + 0.03, 0.15, -d / 2 + 0.6, w / 2 - 0.03, 0.22, d / 2 - 0.02, 0.03);
      const bk = rb(g, MATS.fabric('#e9e6df'), -w / 2 + 0.03, 0.15, -0.3, w / 2 - 0.03, 0.22, 0.3, 0.03);
      bk.position.set(0, 0.35, -d / 2 + 0.32); bk.rotation.x = 0.9;
    },
    bench: (g, w, d, h, c) => {
      const m = MATS.wood('#a77a50'), bk = MATS.black();
      for (let i = 0; i < 3; i++) bx(g, m, -w / 2, 0.42, -d / 2 + 0.03 + i * 0.14, w / 2, 0.45, -d / 2 + 0.15 + i * 0.14);
      for (let i = 0; i < 2; i++) { const o = bx(g, m, -w / 2, 0, -0.06, w / 2, 0.1, -0.03); o.position.set(0, 0.6 + i * 0.13, -d / 2 + 0.02); o.rotation.x = -0.15; }
      for (const sx of [-1, 1]) { bx(g, bk, sx * (w / 2 - 0.1) - 0.02, 0, -d / 2 + 0.03, sx * (w / 2 - 0.1) + 0.02, 0.42, d / 2 - 0.05); bx(g, bk, sx * (w / 2 - 0.1) - 0.02, 0.42, -d / 2, sx * (w / 2 - 0.1) + 0.02, h, -d / 2 + 0.04); }
    },
    grill: (g, w, d, h, c) => {
      const m = MATS.metal('#2a2b2d');
      bx(g, m, -w * 0.3, 0.1, -d / 2, w * 0.3, 0.85, d / 2);
      rb(g, m, -w * 0.3, 0.85, -d / 2, w * 0.3, h, d / 2, 0.12);
      for (const sx of [-1, 1]) bx(g, MATS.metal('#9aa0a6'), sx * w * 0.3, 0.83, -d / 2 + 0.05, sx * w / 2, 0.86, d / 2 - 0.05);
      legs4(g, m, w * 0.6, d, 0.1, 0.03, 0.02);
      bx(g, MATS.chrome(), -0.2, h - 0.08, d / 2 + 0.02, 0.2, h - 0.06, d / 2 + 0.05);
    },
    gazebo: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      bx(g, MATS.wood('#a77a50'), -w / 2, 0, -d / 2, w / 2, 0.12, d / 2);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, m, sx * (w / 2 - 0.1) - 0.06, 0.12, sz * (d / 2 - 0.1) - 0.06, sx * (w / 2 - 0.1) + 0.06, h - 0.3, sz * (d / 2 - 0.1) + 0.06);
      for (const sz of [-1, 1]) bx(g, m, -w / 2, h - 0.45, sz * (d / 2 - 0.1) - 0.05, w / 2, h - 0.3, sz * (d / 2 - 0.1) + 0.05);
      for (const sx of [-1, 1]) bx(g, m, sx * (w / 2 - 0.1) - 0.05, h - 0.45, -d / 2, sx * (w / 2 - 0.1) + 0.05, h - 0.3, d / 2);
      const k = 'gzr|' + w.toFixed(2);
      if (!GEO.has(k)) GEO.set(k, new T.ConeGeometry(w * 0.78, 1.1, 4, 1));
      const roof = new T.Mesh(GEO.get(k), plain('#3b3f45', { roughness: 0.7, flatShading: true }));
      roof.rotation.y = Math.PI / 4; roof.scale.z = d / w; roof.position.y = h - 0.3 + 0.55; g.add(roof);
    },
    trampoline: (g, w, d, h, c) => {
      const r = Math.min(w, d) / 2;
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; cy(g, MATS.metal('#9aa0a6'), Math.sin(a) * r * 0.95, 0, Math.cos(a) * r * 0.95, 0.025, h); }
      const ring = new T.Mesh(new T.TorusGeometry(r * 0.95, 0.12, 8, 40), plain('#2f6db5'));
      ring.rotation.x = Math.PI / 2; ring.position.y = h; g.add(ring);
      cy(g, MATS.black(), 0, h - 0.02, 0, r * 0.85, 0.01, null, 40);
    },
    swing: (g, w, d, h, c) => {
      const m = MATS.wood('#a77a50');
      bx(g, m, -w / 2, h - 0.12, -0.06, w / 2, h, 0.06);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const o = bx(g, m, -0.05, 0, -0.05, 0.05, h * 1.02, 0.05); o.position.set(sx * (w / 2 - 0.1), h / 2, sz * d * 0.25); o.rotation.x = -sz * 0.33; }
      for (const sx of [-0.25, 0.25]) {
        for (const dx of [-0.2, 0.2]) cy(g, plain('#5a5a5a'), sx * w + dx, 0.45, 0, 0.006, h - 0.57, null, 5);
        bx(g, plain('#c43d2e'), sx * w - 0.24, 0.42, -0.1, sx * w + 0.24, 0.46, 0.1);
      }
    },
    carport: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      const nz = Math.max(2, Math.round(d / 3) + 1);
      for (const sx of [-1, 1]) for (let i = 0; i < nz; i++) { const z = -d / 2 + 0.1 + ((d - 0.2) * i) / (nz - 1); bx(g, m, sx * (w / 2 - 0.1) - 0.07, 0, z - 0.07, sx * (w / 2 - 0.1) + 0.07, h - 0.2, z + 0.07); }
      bx(g, m, -w / 2, h - 0.3, -d / 2, w / 2, h - 0.2, d / 2);
      bx(g, plain('#3b3f45', { roughness: 0.6 }), -w / 2 - 0.1, h - 0.2, -d / 2 - 0.1, w / 2 + 0.1, h, d / 2 + 0.1);
    },
    shed: (g, w, d, h, c) => {
      const wallH = h * 0.7;
      bx(g, plain(c, { roughness: 0.8 }), -w / 2, 0, -d / 2, w / 2, wallH, d / 2);
      const k = 'shedroof|' + w.toFixed(2) + '|' + d.toFixed(2) + '|' + (h - wallH).toFixed(2);
      if (!GEO.has(k)) {
        const s = new T.Shape([new T.Vector2(-d / 2 - 0.15, 0), new T.Vector2(d / 2 + 0.15, 0), new T.Vector2(0, h - wallH)]);
        const eg = new T.ExtrudeGeometry(s, { depth: w + 0.3, bevelEnabled: false });
        eg.translate(0, 0, -(w + 0.3) / 2); eg.rotateY(Math.PI / 2);
        GEO.set(k, eg);
      }
      const roof = new T.Mesh(GEO.get(k), plain('#33363a', { roughness: 0.6 }));
      roof.position.y = wallH; g.add(roof);
      bx(g, plain(darkOf(c)), -0.45, 0, d / 2, 0.45, 1.95, d / 2 + 0.02);
    },
    gardenLamp: (g, w, d, h, c) => { cy(g, MATS.black(), 0, 0, 0, 0.04, h - 0.12); bx(g, MATS.glow('#fff1d0'), -0.07, h - 0.14, -0.07, 0.07, h, 0.07); bx(g, MATS.black(), -0.09, h, -0.09, 0.09, h + 0.02, 0.09); },
    acUnit: (g, w, d, h, c) => {
      rb(g, plain('#e9eaec', { roughness: 0.4 }), -w / 2, 0.1, -d / 2, w / 2, h, d / 2, 0.02);
      const f = cy(g, plain('#2a2b2d'), 0, 0, 0, Math.min(w, h) * 0.3, 0.01, null, 30); f.rotation.x = Math.PI / 2; f.position.set(-w * 0.12, h * 0.55, d / 2 + 0.005);
      bx(g, MATS.black(), -w / 2, 0, -d / 2 + 0.05, -w / 2 + 0.05, 0.1, d / 2 - 0.05); bx(g, MATS.black(), w / 2 - 0.05, 0, -d / 2 + 0.05, w / 2, 0.1, d / 2 - 0.05);
    },
    mailbox: (g, w, d, h, c) => { cy(g, MATS.black(), 0, 0, 0, 0.03, h - 0.3); rb(g, plain('#2f3338', { roughness: 0.4 }), -w / 2, h - 0.32, -d / 2, w / 2, h, d / 2, 0.05); },
    /* ---- Katalogo išplėtimas (agentas D) ---- */
    pouf: (g, w, d, h, c) => {
      if (QL() === 'low') { const o = cy(g, MATS.fabric(c), 0, 0, 0, w / 2, h, w / 2 * 0.95, 28); o.scale.z = d / w; return; }
      const r = w / 2, k = 'pouf|' + w.toFixed(2) + '|' + h.toFixed(2), fy = 0.05;
      if (!GEO.has(k)) { // pagalvėlė su suapvalintais kraštais ir įdubusiu viršumi (tekinimo profilis)
        const pts = [[0, fy], [r * 0.9, fy], [r * 0.98, fy + 0.02], [r, fy + 0.06], [r, h - 0.08], [r * 0.97, h - 0.03], [r * 0.88, h - 0.006], [r * 0.7, h], [r * 0.35, h - 0.012], [0.02, h - 0.03], [0, h - 0.032]].map(([x, y]) => new T.Vector2(x, y));
        GEO.set(k, new T.LatheGeometry(pts, 36));
      }
      const body = new T.Mesh(GEO.get(k), MATS.fabric(c)); body.scale.z = d / w; g.add(body);
      const sm = seamMat(MATS.fabric(c)), tor = new T.Mesh(new T.TorusGeometry(r * 0.985, 0.004, 5, 36), sm); tor.rotation.x = Math.PI / 2; tor.position.y = h - 0.075; tor.scale.y = d / w; g.add(tor); // siūlė
      sph(g, sm, 0, h - 0.028, 0, 0.012, 1, 0.6, 1); // sagutė viršuje
      const lg = MATS.wood('#6e4a32');
      for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.4; cy(g, lg, Math.cos(a) * r * 0.62, 0, Math.sin(a) * r * 0.62 * (d / w), 0.016, fy + 0.01, 0.011, 8); }
    },
    tvWall: (g, w, d, h, c) => {
      const m = MATS.wood(c), dk = plain('#2a2b2d', { roughness: 0.5 });
      bx(g, m, -w / 2, 0.15, -d / 2, w / 2, 0.6, d / 2);
      cabinetFronts(g, -w / 2, w / 2, 0.15, 0.6, d / 2, Math.max(2, Math.round(w / 0.6)), MATS.black(), plain('#1d1d1f'), false);
      bx(g, dk, -w * 0.3, 0.6, -d / 2, w * 0.3, h, -d / 2 + 0.03);
      const tw = Math.min(1.65, w * 0.5), th = tw * 0.575;
      bx(g, MATS.black(), -tw / 2, 1.05, -d / 2 + 0.03, tw / 2, 1.05 + th, -d / 2 + 0.06);
      bx(g, MATS.screen(), -tw / 2 + 0.01, 1.06, -d / 2 + 0.06, tw / 2 - 0.01, 1.04 + th, -d / 2 + 0.065);
      for (const sx of [-1, 1]) {
        const x0 = sx > 0 ? w * 0.3 : -w / 2, x1 = sx > 0 ? w / 2 : -w * 0.3;
        bx(g, m, x0, 0.6, -d / 2, x1, h, -d / 2 + 0.02);
        for (let i = 0; i < 4; i++) bx(g, m, x0, 0.95 + i * 0.4, -d / 2, x1, 0.975 + i * 0.4, d / 2 - 0.05);
        for (let i = 0; i < 3; i++) { const R = rng(hashStr('tvw' + i + sx)); bx(g, plain(['#7a2a22', '#1f3a5f', '#d9b26a', '#e9e6df'][Math.floor(R() * 4)], { roughness: 0.8 }), x0 + 0.08, 0.975 + i * 0.4, -d / 2 + 0.04, x0 + 0.08 + 0.2 + R() * 0.15, 0.975 + i * 0.4 + 0.24, d / 2 - 0.1); }
      }
      bx(g, MATS.glow('#fff1d6'), -w * 0.3, h - 0.02, -d / 2 + 0.03, w * 0.3, h, -d / 2 + 0.08);
    },
    fireplaceModern: (g, w, d, h, c) => {
      const m = plain(c, { roughness: 0.85 });
      bx(g, m, -w / 2, 0, -d / 2, w / 2, h, d / 2);
      bx(g, MATS.black(), -w * 0.42, 0.45, d / 2 - 0.3, w * 0.42, 1.0, d / 2 + 0.005);
      bx(g, MATS.glow('#ff9a3c'), -w * 0.35, 0.5, d / 2 - 0.22, w * 0.35, 0.6, d / 2 - 0.12);
      for (let i = 0; i < 5; i++) bx(g, MATS.glow('#ffb35c'), -w * 0.3 + i * w * 0.15, 0.6, d / 2 - 0.18, -w * 0.3 + i * w * 0.15 + 0.06, 0.72 + (i % 2) * 0.08, d / 2 - 0.16);
      bx(g, MATS.glass(), -w * 0.42, 0.45, d / 2 + 0.006, w * 0.42, 1.0, d / 2 + 0.012);
      bx(g, MATS.wood('#3e3530'), -w / 2, 0, d / 2, w / 2 + 0.8, 0.42, d / 2 + 0.35);
    },
    stoveFire: (g, w, d, h, c) => {
      const m = plain(c, { roughness: 0.5, metalness: 0.3 });
      cy(g, MATS.black(), 0, 0, 0, w * 0.35, 0.03, null, 24);
      rb(g, m, -w / 2, 0.03, -d / 2, w / 2, h, d / 2, 0.04);
      bx(g, MATS.black(), -w * 0.35, 0.25, d / 2, w * 0.35, 0.75, d / 2 + 0.01);
      bx(g, MATS.glow('#ff9a3c'), -w * 0.25, 0.3, d / 2 - 0.02, w * 0.25, 0.45, d / 2 + 0.012);
      cy(g, MATS.black(), 0, h, -d * 0.1, 0.075, 2.7 - h, null, 16);
    },
    radiator: (g, w, d, h, c) => {
      const m = plain(c, { roughness: 0.4 });
      const n = Math.max(4, Math.round(w / 0.05));
      for (let i = 0; i < n; i++) { const x = -w / 2 + (w * (i + 0.5)) / n; bx(g, m, x - w / n * 0.38, 0, -d / 2, x + w / n * 0.38, h, d / 2); }
      bx(g, m, -w / 2, h - 0.03, -d / 2, w / 2, h, d / 2);
      cy(g, MATS.chrome(), w / 2 + 0.03, 0, 0, 0.012, h * 0.5);
    },
    tableLamp: (g, w, d, h, c) => {
      const m = plain(c, { roughness: 0.5 });
      sph(g, m, 0, h * 0.25, 0, w * 0.32, 1, 0.9, 1);
      cy(g, MATS.metal('#9aa0a6'), 0, h * 0.45, 0, 0.008, h * 0.2);
      cy(g, MATS.glow('#fff1d6'), 0, h * 0.62, 0, w * 0.38, h * 0.36, w * 0.5, 24);
    },
    loungeChair: (g, w, d, h, c) => {
      const f = MATS.fabric(c), wd = MATS.wood('#6e4a32');
      const ch = new T.Group();
      rb(ch, f, -w / 2 + 0.06, 0.38, -0.35, w / 2 - 0.06, 0.48, 0.25, 0.04);
      const bk = rb(ch, f, -w / 2 + 0.06, 0.4, -0.45, w / 2 - 0.06, 1.0, -0.33, 0.05); bk.rotation.x = -0.25;
      for (const sx of [-1, 1]) bx(ch, wd, sx * (w / 2 - 0.03) - 0.03, 0.2, -0.4, sx * (w / 2 - 0.03) + 0.03, 0.6, 0.25);
      ch.position.z = -d / 2 + 0.45; g.add(ch);
      rb(g, f, -0.25, 0.25, d / 2 - 0.45, 0.25, 0.38, d / 2 - 0.05, 0.04);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(g, wd, sx * 0.2, 0, d / 2 - 0.25 + sz * 0.15, 0.015, 0.25, 0.012, 8);
    },
    diningBench: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      rb(g, m, -w / 2, h - 0.04, -d / 2, w / 2, h, d / 2, 0.01);
      for (const sx of [-1, 1]) bx(g, m, sx * (w / 2 - 0.1) - 0.03, 0, -d / 2 + 0.05, sx * (w / 2 - 0.1) + 0.03, h - 0.04, d / 2 - 0.05);
    },
    glassCabinet: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      bx(g, m, -w / 2, 0.08, -d / 2, w / 2, 0.85, d / 2);
      cabinetFronts(g, -w / 2, w / 2, 0.08, 0.85, d / 2, 2, MATS.metal('#d9b26a'), plain('#1d1d1f'), true);
      bx(g, m, -w / 2, 0.85, -d / 2, w / 2, h, -d / 2 + 0.02);
      for (const sx of [-1, 1]) bx(g, m, sx * w / 2 - (sx > 0 ? 0.02 : 0), 0.85, -d / 2, sx * w / 2 + (sx > 0 ? 0 : 0.02), h, d / 2);
      bx(g, m, -w / 2, h - 0.03, -d / 2, w / 2, h, d / 2);
      for (let i = 1; i < 3; i++) bx(g, MATS.glass(), -w / 2 + 0.02, 0.85 + i * (h - 0.85) / 3, -d / 2, w / 2 - 0.02, 0.86 + i * (h - 0.85) / 3, d / 2 - 0.03);
      bx(g, MATS.glass(), -w / 2 + 0.02, 0.86, d / 2 - 0.02, w / 2 - 0.02, h - 0.03, d / 2 - 0.01);
      for (let i = 0; i < 6; i++) cy(g, MATS.ceramic(), -w / 2 + 0.15 + (i % 3) * (w - 0.3) / 2, 0.86 + Math.floor(i / 3) * (h - 0.85) / 3, -0.02, 0.06, 0.02, 0.07, 16);
      legs4(g, MATS.black(), w, d, 0.08, 0.05, 0.012);
    },
    islandSeat: (g, w, d, h, c, def, it) => {
      FURN.island(g, w, d * 0.75, h, c, def, it);
      g.children.forEach((o) => { o.position.z -= d * 0.125; });
      const tm = topMat(c, it && it.top);
      bx(g, tm, -w / 2, h - 0.04, d / 2 - d * 0.25 - 0.02, w / 2, h, d / 2);
    },
    kitchenL: (g, w, d, h, c, def, it) => {
      const top = it && it.top;
      const a = new T.Group(); kitchenRun(a, w, 0.62, h, c, true, top); a.position.z = -d / 2 + 0.31; g.add(a);
      const b = new T.Group(); kitchenRun(b, d - 0.62, 0.62, h, c, true, top, true); b.rotation.y = -Math.PI / 2; b.position.set(w / 2 - 0.31, 0, (0.62) / 2); g.add(b);
    },
    kitchenUpper: (g, w, d, h, c) => {
      const m = plain(c, { roughness: 0.4 });
      bx(g, m, -w / 2, 0, -d / 2, w / 2, h, d / 2);
      cabinetFronts(g, -w / 2, w / 2, 0, h, d / 2, Math.max(1, Math.round(w / 0.6)), MATS.metal('#9aa0a6'), plain('#1d1d1f'), false, m);
      bx(g, MATS.glow('#fff4dc'), -w / 2 + 0.02, -0.005, -d / 2 + 0.05, w / 2 - 0.02, 0, d / 2 - 0.05);
    },
    bedCont: (g, w, d, h, c) => {
      const f = MATS.fabric(c), bl = MATS.fabric(darkOf(c));
      rb(g, f, -w / 2, 0.06, -d / 2 + 0.1, w / 2, 0.42, d / 2, 0.03);
      rb(g, plain('#f3f1ec', { roughness: 0.9 }), -w / 2 + 0.02, 0.42, -d / 2 + 0.12, w / 2 - 0.02, 0.65, d / 2 - 0.02, 0.05);
      rb(g, bl, -w / 2 + 0.02, 0.6, -d / 2 + 0.6, w / 2 - 0.02, 0.68, d / 2 - 0.01, 0.04);
      rb(g, f, -w / 2 - 0.02, 0.06, -d / 2, w / 2 + 0.02, h, -d / 2 + 0.1, 0.03);
      for (const sx of [-1, 1]) rb(g, plain('#f6f5f0', { roughness: 0.9 }), sx * w / 4 - w * 0.2, 0.65, -d / 2 + 0.14, sx * w / 4 + w * 0.2, 0.8, -d / 2 + 0.5, 0.06);
      legs4(g, MATS.black(), w, d - 0.1, 0.06, 0.08, 0.02);
    },
    bedCanopy: (g, w, d, h, c) => {
      FURN.bed(g, w, d, 1.0, c);
      const m = MATS.wood(c);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, m, sx * w / 2 - 0.025, 0, sz * d / 2 - 0.025, sx * w / 2 + 0.025, h, sz * d / 2 + 0.025);
      for (const sz of [-1, 1]) bx(g, m, -w / 2, h - 0.05, sz * d / 2 - 0.025, w / 2, h, sz * d / 2 + 0.025);
      for (const sx of [-1, 1]) bx(g, m, sx * w / 2 - 0.025, h - 0.05, -d / 2, sx * w / 2 + 0.025, h, d / 2);
    },
    dressingTable: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      rb(g, m, -w / 2, 0.72, -d / 2, w / 2, 0.76, d / 2, 0.01);
      bx(g, m, -w / 2, 0.58, -d / 2, w / 2, 0.72, d / 2 - 0.02);
      legs4(g, m, w, d, 0.58, 0.04, 0.018);
      const mr = cy(g, MATS.mirror(), 0, 0.85, -d / 2 + 0.03, 0.3, 0.01, null, 32); mr.rotation.x = Math.PI / 2; mr.position.set(0, 1.12, -d / 2 + 0.03);
      const fr = cy(g, MATS.metal('#d9b26a'), 0, 0, 0, 0.32, 0.008, null, 32); fr.rotation.x = Math.PI / 2; fr.position.set(0, 1.12, -d / 2 + 0.02);
      chairInto(g, m, 0, d / 2 + 0.15, Math.PI, MATS.fabric('#e5cfc7'));
    },
    wardrobeL: (g, w, d, h, c) => {
      const a = new T.Group(); FURN.wardrobe(a, w, 0.6, h, c); a.position.z = -d / 2 + 0.3; g.add(a);
      const b = new T.Group(); FURN.wardrobe(b, d - 0.6, 0.6, h, c); b.rotation.y = -Math.PI / 2; b.position.set(w / 2 - 0.3, 0, 0.3); g.add(b);
    },
    closetSystem: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      const n = Math.max(2, Math.round(w / 0.8));
      for (let i = 0; i <= n; i++) { const x = -w / 2 + (w * i) / n; bx(g, m, x - 0.01, 0, -d / 2, x + 0.01, h, d / 2); }
      bx(g, m, -w / 2, h - 0.02, -d / 2, w / 2, h, d / 2);
      const cols = ['#e9e6df', '#3e4a5c', '#8c8f94', '#d8d0c4', '#2d2e30', '#b0623f'];
      for (let i = 0; i < n; i++) {
        const x0 = -w / 2 + (w * i) / n + 0.02, x1 = -w / 2 + (w * (i + 1)) / n - 0.02;
        if (i % 2 === 0) {
          cy(g, MATS.chrome(), 0, 0, 0, 0.01, x1 - x0, null, 8).rotation.z = Math.PI / 2;
          g.children[g.children.length - 1].position.set((x0 + x1) / 2, 1.9, 0);
          const R = rng(hashStr('cl' + i));
          for (let k = 0; k < 7; k++) { const x = x0 + 0.05 + ((x1 - x0 - 0.1) * k) / 6; bx(g, plain(cols[Math.floor(R() * cols.length)], { roughness: 0.95 }), x - 0.012, 1.0 + R() * 0.2, -d / 2 + 0.08, x + 0.012, 1.88, d / 2 - 0.06); }
        } else {
          for (let k = 0; k < 6; k++) bx(g, m, x0, 0.1 + k * 0.35, -d / 2, x1, 0.12 + k * 0.35, d / 2);
          for (let k = 0; k < 5; k++) bx(g, plain(cols[k % cols.length], { roughness: 0.95 }), x0 + 0.05, 0.12 + k * 0.35, -d / 2 + 0.05, x1 - 0.05, 0.22 + k * 0.35, d / 2 - 0.05);
        }
      }
    },
    coatRack: (g, w, d, h, c) => {
      const m = c === '#c9a27a' ? MATS.wood(c) : MATS.metal(c);
      cy(g, m, 0, 0, 0, w * 0.4, 0.02, null, 24);
      cy(g, m, 0, 0.02, 0, 0.015, h - 0.02);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const k = bx(g, m, -0.008, -0.008, 0, 0.008, 0.008, 0.14); const pv = new T.Group(); pv.add(k); pv.position.y = h - 0.12 - (i % 2) * 0.1; pv.rotation.set(-0.5, a, 0); g.add(pv); }
      const R = rng(hashStr('coat'));
      for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.3; rb(g, MATS.fabric(['#3e4a5c', '#b0623f', '#8c8f94'][i]), Math.sin(a) * 0.12 - 0.12, h - 0.95, Math.cos(a) * 0.12 - 0.05, Math.sin(a) * 0.12 + 0.12, h - 0.15 - R() * 0.1, Math.cos(a) * 0.12 + 0.05, 0.04); }
    },
    wallShelf: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      bx(g, m, -w / 2, h - 0.03, -d / 2, w / 2, h, d / 2);
      for (let i = 0; i < Math.max(2, Math.round(w / 0.2)); i++) { const x = -w / 2 + 0.08 + i * 0.2; if (x > w / 2 - 0.05) break; cy(g, MATS.black(), x, 0.0, -d / 2 + 0.03, 0.008, 0.08).rotation.x = 0.6; }
    },
    bedHouse: (g, w, d, h, c) => {
      FURN.bed(g, w, d, 0.5, '#e9e6df');
      const m = MATS.wood(c);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, m, sx * w / 2 - 0.025, 0, sz * d / 2 - 0.025, sx * w / 2 + 0.025, h * 0.65, sz * d / 2 + 0.025);
      for (const sz of [-1, 1]) for (const sx of [-1, 1]) { const r = bx(g, m, -0.025, 0, -0.025, 0.025, w * 0.62, 0.025); r.position.set(sx * w / 4, h * 0.65 + w * 0.18, sz * d / 2); r.rotation.z = sx * 0.95; }
      bx(g, m, -0.03, h - 0.05, -d / 2, 0.03, h, d / 2);
    },
    loftBed: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, m, sx * w / 2 - 0.03, 0, sz * d / 2 - 0.03, sx * w / 2 + 0.03, h, sz * d / 2 + 0.03);
      bx(g, m, -w / 2, h - 0.5, -d / 2, w / 2, h - 0.42, d / 2);
      rb(g, plain('#f3f1ec', { roughness: 0.9 }), -w / 2 + 0.03, h - 0.42, -d / 2 + 0.03, w / 2 - 0.03, h - 0.28, d / 2 - 0.03, 0.04);
      for (const sx of [-1, 1]) bx(g, m, sx * w / 2 - 0.02, h - 0.28, -d / 2, sx * w / 2 + 0.02, h - 0.1, d / 2);
      rb(g, m, -w / 2 + 0.04, 0.72, -d / 2 + 0.05, w / 2 - 0.04, 0.75, d / 2 - 0.5, 0.01);
      for (let i = 0; i < 5; i++) bx(g, m, w / 2 - 0.02, 0.3 + i * (h - 0.6) / 5, d / 2 - 0.45, w / 2 + 0.06, 0.33 + i * (h - 0.6) / 5, d / 2 - 0.05);
      chairInto(g, m, 0, -d / 2 + 0.8, 0, MATS.fabric('#9cc3e6'));
    },
    tent: (g, w, d, h, c) => {
      const k = 'tent|' + w.toFixed(2) + '|' + h.toFixed(2);
      if (!GEO.has(k)) GEO.set(k, new T.ConeGeometry(w / 2, h, 4, 1, true));
      const o = new T.Mesh(GEO.get(k), plain(c, { roughness: 0.95, side: T.DoubleSide })); o.rotation.y = Math.PI / 4; o.position.y = h / 2; o.scale.z = d / w; g.add(o);
      cy(g, MATS.fabric('#e9e6df'), 0, 0, 0, w * 0.4, 0.04, null, 24);
    },
    bathCorner: (g, w, d, h, c) => {
      const s = new T.Shape(), q = 0.06;
      s.moveTo(-w / 2, -d / 2); s.lineTo(w / 2, -d / 2); s.lineTo(w / 2, -d / 2 + 0.5); s.quadraticCurveTo(w / 2 - 0.1, d / 2 - 0.1, -w / 2 + 0.5, d / 2); s.lineTo(-w / 2, d / 2); s.lineTo(-w / 2, -d / 2);
      const hole = new T.Path();
      hole.moveTo(-w / 2 + q, -d / 2 + q); hole.lineTo(w / 2 - q, -d / 2 + q); hole.lineTo(w / 2 - q, -d / 2 + 0.5); hole.quadraticCurveTo(w / 2 - 0.14, d / 2 - 0.14, -w / 2 + 0.5, d / 2 - q); hole.lineTo(-w / 2 + q, d / 2 - q); hole.lineTo(-w / 2 + q, -d / 2 + q);
      s.holes.push(hole);
      const k = 'bc2|' + w.toFixed(2) + '|' + d.toFixed(2) + '|' + h.toFixed(2);
      if (!GEO.has(k)) { const eg = new T.ExtrudeGeometry(s, { depth: h - 0.1, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 20 }); eg.rotateX(-Math.PI / 2); eg.translate(0, 0.1, 0); GEO.set(k, eg); }
      const o = new T.Mesh(GEO.get(k), MATS.ceramic()); o.scale.z = -1; g.add(o);
      const fl = new T.Shape(); fl.moveTo(-w / 2 + 0.01, -d / 2 + 0.01); fl.lineTo(w / 2 - 0.01, -d / 2 + 0.01); fl.lineTo(w / 2 - 0.01, -d / 2 + 0.5); fl.quadraticCurveTo(w / 2 - 0.1, d / 2 - 0.1, -w / 2 + 0.5, d / 2 - 0.01); fl.lineTo(-w / 2 + 0.01, d / 2 - 0.01); fl.lineTo(-w / 2 + 0.01, -d / 2 + 0.01);
      const k2 = 'bc2f|' + w.toFixed(2) + '|' + d.toFixed(2);
      if (!GEO.has(k2)) { const eg = new T.ExtrudeGeometry(fl, { depth: 0.1, bevelEnabled: false, curveSegments: 20 }); eg.rotateX(-Math.PI / 2); GEO.set(k2, eg); }
      const f = new T.Mesh(GEO.get(k2), MATS.ceramic()); f.scale.z = -1; g.add(f);
      cy(g, MATS.chrome(), -w / 2 + 0.25, h, -d / 2 + 0.03, 0.014, 0.16);
      bx(g, MATS.chrome(), -w / 2 + 0.2, h + 0.15, -d / 2 + 0.02, -w / 2 + 0.34, h + 0.17, -d / 2 + 0.05);
    },
    washerColumn: (g, w, d, h, c) => {
      const a = new T.Group(); FURN.washer(a, w - 0.04, d - 0.04, 0.85, c); a.position.y = 0.05; g.add(a);
      const b = new T.Group(); FURN.washer(b, w - 0.04, d - 0.04, 0.85, c); b.position.y = 0.95; g.add(b);
      bx(g, plain('#ecebe7', { roughness: 0.4 }), -w / 2, 0.9, -d / 2, w / 2, 0.95, d / 2);
      for (const sx of [-1, 1]) bx(g, plain('#ecebe7', { roughness: 0.4 }), sx * w / 2 - 0.02, 0, -d / 2, sx * w / 2, h, d / 2);
    },
    saunaBenchL: (g, w, d, h, c) => {
      const a = new T.Group(); FURN.saunaBench(a, w, Math.min(1.2, d / 2), h, c); a.position.z = -d / 2 + Math.min(1.2, d / 2) / 2; g.add(a);
      const b = new T.Group(); FURN.saunaBench(b, d - Math.min(1.2, d / 2), 0.6, 0.45, c); b.rotation.y = -Math.PI / 2; b.position.set(w / 2 - 0.3, 0, Math.min(1.2, d / 2) / 2); g.add(b);
    },
    irCabin: (g, w, d, h, c) => {
      const m = MATS.wood('#d9bf98');
      bx(g, m, -w / 2, 0, -d / 2, w / 2, h, -d / 2 + 0.05);
      for (const sx of [-1, 1]) bx(g, m, sx * w / 2 - (sx > 0 ? 0.05 : 0), 0, -d / 2, sx * w / 2 + (sx > 0 ? 0 : 0.05), h, d / 2);
      bx(g, m, -w / 2, h - 0.05, -d / 2, w / 2, h, d / 2);
      bx(g, MATS.glass(), -w / 2 + 0.05, 0.05, d / 2 - 0.02, w / 2 - 0.05, h - 0.05, d / 2);
      bx(g, m, -w / 2 + 0.05, 0.42, -d / 2 + 0.05, w / 2 - 0.05, 0.46, -d / 2 + 0.5);
      bx(g, MATS.glow('#ff7a4a'), -w / 2 + 0.1, 0.8, -d / 2 + 0.051, w / 2 - 0.1, 1.6, -d / 2 + 0.06);
    },
    treadmill: (g, w, d, h, c) => {
      const bk = MATS.black();
      rb(g, bk, -w / 2 + 0.05, 0.03, -d / 2 + 0.25, w / 2 - 0.05, 0.2, d / 2, 0.03);
      bx(g, plain('#2a2b2d', { roughness: 0.9 }), -w / 2 + 0.12, 0.2, -d / 2 + 0.3, w / 2 - 0.12, 0.21, d / 2 - 0.05);
      for (const sx of [-1, 1]) { const o = bx(g, MATS.metal('#9aa0a6'), -0.025, 0, -0.025, 0.025, h, 0.025); o.position.set(sx * (w / 2 - 0.06), h / 2, -d / 2 + 0.28); o.rotation.x = -0.12; }
      rb(g, bk, -w / 2 + 0.04, h - 0.18, -d / 2 + 0.05, w / 2 - 0.04, h, -d / 2 + 0.3, 0.03);
      bx(g, MATS.screen(), -0.15, h - 0.05, -d / 2 + 0.1, 0.15, h + 0.005, -d / 2 + 0.25);
    },
    exBike: (g, w, d, h, c) => {
      const bk = MATS.black(), mt = MATS.metal('#9aa0a6');
      bx(g, bk, -w / 2, 0, -d / 2 + 0.05, w / 2, 0.05, -d / 2 + 0.12); bx(g, bk, -w / 2, 0, d / 2 - 0.12, w / 2, 0.05, d / 2 - 0.05);
      const fr = bx(g, mt, -0.03, 0, -0.03, 0.03, 1.0, 0.03); fr.position.set(0, 0.55, 0); fr.rotation.x = 0.45;
      const wh = cy(g, bk, 0, 0, 0, 0.25, 0.06, null, 28); wh.rotation.z = Math.PI / 2; wh.position.set(0, 0.35, -d / 2 + 0.25);
      rb(g, bk, -0.12, 0.85, d / 2 - 0.35, 0.12, 0.9, d / 2 - 0.1, 0.03);
      bx(g, mt, -0.25, h - 0.05, -d / 2 + 0.15, 0.25, h, -d / 2 + 0.2);
    },
    weightRack: (g, w, d, h, c) => {
      const mt = MATS.black(), ch = MATS.chrome();
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, mt, sx * (w / 2 - 0.05) - 0.03, 0, sz * (d / 2 - 0.05) - 0.03, sx * (w / 2 - 0.05) + 0.03, h, sz * (d / 2 - 0.05) + 0.03);
      for (const sz of [-1, 1]) bx(g, mt, -w / 2, h - 0.05, sz * (d / 2 - 0.05) - 0.03, w / 2, h, sz * (d / 2 - 0.05) + 0.03);
      const bar = cy(g, ch, 0, 0, 0, 0.015, w + 0.4, null, 10); bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.4, -d / 2 + 0.1);
      for (const sx of [-1, 1]) { const pl = cy(g, mt, 0, 0, 0, 0.22, 0.05, null, 28); pl.rotation.z = Math.PI / 2; pl.position.set(sx * (w / 2 + 0.12), 1.4, -d / 2 + 0.1); }
      bx(g, MATS.fabric('#2d2e30'), -0.15, 0.4, -0.5, 0.15, 0.48, 0.6);
    },
    rowing: (g, w, d, h, c) => {
      const bk = MATS.black();
      bx(g, MATS.metal('#9aa0a6'), -0.04, 0.2, -d / 2 + 0.4, 0.04, 0.26, d / 2);
      cy(g, bk, 0, 0, -d / 2 + 0.25, 0.25, 0.5, 0.25, 24).rotation.x = 0;
      rb(g, bk, -0.15, 0.27, 0, 0.15, 0.33, 0.3, 0.03);
      bx(g, bk, -0.12, 0.05, d / 2 - 0.1, 0.12, 0.2, d / 2);
    },
    boilerWall: (g, w, d, h, c) => {
      rb(g, plain('#f4f4f2', { roughness: 0.35 }), -w / 2, 0, -d / 2, w / 2, h, d / 2, 0.02);
      bx(g, MATS.screen(), -0.08, h * 0.25, d / 2, 0.08, h * 0.25 + 0.06, d / 2 + 0.003);
      for (let i = 0; i < 4; i++) cy(g, MATS.metal('#b87333'), -w / 2 + 0.08 + i * 0.09, -0.4, 0, 0.012, 0.4);
      cy(g, plain('#d9dadb'), 0, h, 0, 0.05, 0.3);
    },
    waterHeater: (g, w, d, h, c) => {
      const r = Math.min(w, d) / 2;
      cy(g, plain('#f4f4f2', { roughness: 0.35 }), 0, 0.06, 0, r, h - 0.06, r, 28);
      sph(g, plain('#f4f4f2', { roughness: 0.35 }), 0, h, 0, r, 1, 0.25, 1);
      for (const a of [0, 2.1, 4.2]) cy(g, MATS.black(), Math.sin(a) * r * 0.7, 0, Math.cos(a) * r * 0.7, 0.02, 0.06);
      cy(g, MATS.metal('#b87333'), 0, h + 0.05, 0, 0.012, 0.3);
    },
    waterFilter: (g, w, d, h, c) => {
      for (let i = 0; i < 3; i++) { const x = -w / 2 + 0.13 + i * (w - 0.26) / 2; cy(g, plain(i === 2 ? '#3e6fa8' : '#e9eaec', { roughness: 0.3 }), x, 0.1, 0, 0.1, h - 0.4, 0.1, 20); cy(g, MATS.black(), x, h - 0.3, 0, 0.11, 0.06, null, 20); }
      cy(g, MATS.metal('#9aa0a6'), 0, h - 0.18, 0, 0.015, w, null, 8).rotation.z = Math.PI / 2;
    },
    panelBox: (g, w, d, h, c) => {
      bx(g, plain('#ecebe7', { roughness: 0.4 }), -w / 2, 0, -d / 2, w / 2, h, d / 2);
      bx(g, plain('#d9d9d6', { roughness: 0.4 }), -w / 2 + 0.02, 0.02, d / 2, w / 2 - 0.02, h - 0.02, d / 2 + 0.005);
      bx(g, MATS.black(), w / 2 - 0.06, h / 2 - 0.03, d / 2 + 0.005, w / 2 - 0.04, h / 2 + 0.03, d / 2 + 0.02);
    },
    metalShelf: (g, w, d, h, c) => {
      const m = MATS.metal('#7d8288');
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, m, sx * w / 2 - (sx > 0 ? 0.03 : 0), 0, sz * d / 2 - (sz > 0 ? 0.03 : 0), sx * w / 2 + (sx > 0 ? 0 : 0.03), h, sz * d / 2 + (sz > 0 ? 0 : 0.03));
      const n = 5, R = rng(hashStr('ms' + w));
      for (let i = 0; i < n; i++) {
        const y = 0.1 + i * (h - 0.15) / (n - 1);
        bx(g, plain('#9aa0a6', { roughness: 0.5 }), -w / 2, y, -d / 2, w / 2, y + 0.02, d / 2);
        if (i < n - 1) for (let k = 0; k < 3; k++) if (R() > 0.3) { const x = -w / 2 + 0.05 + k * (w - 0.1) / 3; bx(g, plain(['#c8b48f', '#3e6fa8', '#d9d9d6', '#b0623f'][Math.floor(R() * 4)], { roughness: 0.9 }), x, y + 0.02, -d / 2 + 0.05, x + (w - 0.1) / 3 - 0.04, y + 0.02 + 0.15 + R() * 0.15, d / 2 - 0.05); }
      }
    },
    toolWall: (g, w, d, h, c) => {
      bx(g, plain('#7d8288', { roughness: 0.6 }), -w / 2, 0, -d / 2, w / 2, h, -d / 2 + 0.02);
      const R = rng(hashStr('tw'));
      for (let i = 0; i < 14; i++) { const x = -w / 2 + 0.1 + R() * (w - 0.2), y = 0.1 + R() * (h - 0.3); bx(g, plain(['#c43d2e', '#1d1e20', '#d9b26a', '#2f6db5'][i % 4], { roughness: 0.5 }), x - 0.015, y, -d / 2 + 0.02, x + 0.015, y + 0.15 + R() * 0.15, -d / 2 + 0.05); }
    },
    evCharger: (g, w, d, h, c) => {
      rb(g, plain('#f4f4f2', { roughness: 0.35 }), -w / 2, 0, -d / 2, w / 2, h, d / 2, 0.03);
      bx(g, MATS.glow('#57c26a'), -w * 0.3, h * 0.7, d / 2, w * 0.3, h * 0.75, d / 2 + 0.005);
      cy(g, MATS.black(), w / 2 + 0.03, -0.6, 0, 0.012, 0.8);
    },
    bikes: (g, w, d, h, c) => {
      const fr = plain(c, { roughness: 0.4, metalness: 0.4 }), bk = MATS.black();
      const one = (x) => {
        for (const z of [-d / 2 + 0.33, d / 2 - 0.33]) { const t = new T.Mesh(new T.TorusGeometry(0.32, 0.025, 6, 24), bk); t.rotation.y = Math.PI / 2; t.position.set(x, 0.34, z); g.add(t); }
        const a = bx(g, fr, -0.015, -0.015, -0.4, 0.015, 0.015, 0.4); a.position.set(x, 0.6, 0); a.rotation.x = 0.15;
        const b2 = bx(g, fr, -0.015, -0.3, -0.015, 0.015, 0.3, 0.015); b2.position.set(x, 0.55, -d / 2 + 0.45); b2.rotation.x = 0.3;
        rb(g, bk, x - 0.06, h - 0.1, 0.25, x + 0.06, h - 0.06, 0.45, 0.02);
        bx(g, bk, x - 0.25, h - 0.05, -d / 2 + 0.35, x + 0.25, h - 0.03, -d / 2 + 0.38);
      };
      if (w > 0.6) { one(-w / 4); one(w / 4); } else one(0);
    },
    spot: (g, w, d, h, c) => { cy(g, MATS.chrome(), 0, h - 0.01, 0, w / 2, 0.01, null, 20); cy(g, MATS.glow('#fff4dc'), 0, h - 0.012, 0, w * 0.35, 0.004, null, 20); },
    wallLight: (g, w, d, h, c) => {
      const m = plain(c, { roughness: 0.4 });
      bx(g, m, -0.05, h * 0.3, -d / 2, 0.05, h * 0.7, -d / 2 + 0.02);
      cy(g, MATS.glow('#fff1d6'), 0, h * 0.2, -d / 2 + 0.07, w * 0.35, h * 0.6, w * 0.45, 20);
    },
    trackLight: (g, w, d, h, c) => {
      const m = plain(c, { roughness: 0.4 });
      bx(g, m, -w / 2, h - 0.03, -d / 2, w / 2, h, d / 2);
      const n = Math.max(2, Math.round(w / 0.5));
      for (let i = 0; i < n; i++) { const x = -w / 2 + (w * (i + 0.5)) / n; cy(g, m, x, 0.0, 0, 0.035, h - 0.04, 0.03, 16); cy(g, MATS.glow('#fff4dc'), x, -0.002, 0, 0.025, 0.004); }
    },
    smoke: (g, w, d, h, c) => { cy(g, plain('#f4f4f2', { roughness: 0.3 }), 0, 0, 0, w / 2, h, w / 2.2, 20); cy(g, MATS.glow('#e04040'), w * 0.2, -0.002, 0, 0.004, 0.003, null, 8); },
    chandelier: (g, w, d, h, c) => {
      const m = MATS.metal(c);
      cy(g, m, 0, h - 0.02, 0, 0.06, 0.02);
      cy(g, m, 0, h * 0.4, 0, 0.008, h * 0.6);
      const ring = new T.Mesh(new T.TorusGeometry(w * 0.4, 0.012, 6, 32), m); ring.rotation.x = Math.PI / 2; ring.position.y = h * 0.4; g.add(ring);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; sph(g, MATS.glow('#fff1d6'), Math.cos(a) * w * 0.4, h * 0.4 + 0.06, Math.sin(a) * w * 0.4, 0.045); }
    },
    hotTub: (g, w, d, h, c) => {
      const round = Math.abs(w - d) < 0.05 && w < 2.1;
      const m = c === '#6e4a32' ? MATS.wood(c) : plain(c, { roughness: 0.6 });
      if (round) {
        cy(g, m, 0, 0, 0, w / 2, h, w / 2, 32);
        cy(g, plain('#4fb3d9', { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.85 }), 0, h - 0.12, 0, w / 2 - 0.08, 0.03, null, 32);
      } else {
        rb(g, m, -w / 2, 0, -d / 2, w / 2, h, d / 2, 0.06);
        bx(g, plain('#4fb3d9', { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.85 }), -w / 2 + 0.1, h - 0.12, -d / 2 + 0.1, w / 2 - 0.1, h - 0.09, d / 2 - 0.1);
      }
      bx(g, m, -0.3, 0, d / 2, 0.3, 0.3, d / 2 + 0.35);
    },
    greenhouse: (g, w, d, h, c) => {
      const fr = MATS.metal('#e9eaec'), gl = MATS.glass();
      const wallH = h * 0.6;
      bx(g, gl, -w / 2, 0.1, -d / 2, w / 2, wallH, -d / 2 + 0.01); bx(g, gl, -w / 2, 0.1, d / 2 - 0.01, w / 2, wallH, d / 2);
      for (const sx of [-1, 1]) bx(g, gl, sx * w / 2 - 0.005, 0.1, -d / 2, sx * w / 2 + 0.005, wallH, d / 2);
      for (const sx of [-1, 1]) { const r = bx(g, gl, -w * 0.29, -0.005, -d / 2, w * 0.29, 0.005, d / 2); r.position.set(sx * w / 4, wallH + (h - wallH) / 2, 0); r.rotation.z = -sx * Math.atan2(h - wallH, w / 2); }
      const n = Math.max(2, Math.round(d / 0.6));
      for (let i = 0; i <= n; i++) { const z = -d / 2 + (d * i) / n; for (const sx of [-1, 1]) bx(g, fr, sx * w / 2 - 0.02, 0, z - 0.02, sx * w / 2 + 0.02, wallH, z + 0.02); }
      bx(g, fr, -0.02, h - 0.02, -d / 2, 0.02, h, d / 2);
      bx(g, MATS.soil(), -w / 2 + 0.1, 0, -d / 2 + 0.1, -0.3, 0.25, d / 2 - 0.1); bx(g, MATS.soil(), 0.3, 0, -d / 2 + 0.1, w / 2 - 0.1, 0.25, d / 2 - 0.1);
      for (let i = 0; i < 10; i++) sp(g, MATS.leaf('#5f9a3c'), (i % 2 ? 1 : -1) * w * 0.3, 0.4, -d / 2 + 0.3 + Math.floor(i / 2) * (d - 0.6) / 4, 0.14, 1, 1.2, 1, 0);
    },
    playground: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      const tw = 1.4;
      for (const sx of [0, 1]) for (const sz of [-1, 1]) bx(g, m, -w / 2 + sx * tw - 0.05, 0, sz * tw / 2 - 0.05, -w / 2 + sx * tw + 0.05, h - 0.6, sz * tw / 2 + 0.05);
      bx(g, m, -w / 2, 1.3, -tw / 2, -w / 2 + tw, 1.38, tw / 2);
      const k = 'pgr|' + tw;
      if (!GEO.has(k)) GEO.set(k, new T.ConeGeometry(tw * 0.78, 0.7, 4, 1));
      const rf = new T.Mesh(GEO.get(k), plain('#3d6b3a', { flatShading: true })); rf.rotation.y = Math.PI / 4; rf.position.set(-w / 2 + tw / 2, h - 0.25, 0); g.add(rf);
      const sl = bx(g, plain('#2f6db5', { roughness: 0.4 }), 0, -0.02, -0.25, 2.2, 0.02, 0.25); sl.position.set(-w / 2 + tw + 0.05, 1.32, 0); sl.rotation.z = -0.55;
      const sw = new T.Group(); const sww = Math.max(1.2, Math.min(2.4, w - tw - 0.4)); FURN.swing(sw, sww, Math.min(1.5, d), 2.2, c); sw.position.set(-w / 2 + tw + 0.3 + sww / 2, 0, -d / 2 + 0.8); g.add(sw);
    },
    sandbox: (g, w, d, h, c) => {
      const m = MATS.wood('#c9a27a');
      for (const sz of [-1, 1]) bx(g, m, -w / 2, 0, sz * d / 2 - 0.05, w / 2, h, sz * d / 2 + 0.05);
      for (const sx of [-1, 1]) bx(g, m, sx * w / 2 - 0.05, 0, -d / 2, sx * w / 2 + 0.05, h, d / 2);
      bx(g, plain('#e6d3a3', { roughness: 1 }), -w / 2 + 0.05, 0, -d / 2 + 0.05, w / 2 - 0.05, h - 0.08, d / 2 - 0.05);
    },
    bikeShelter: (g, w, d, h, c) => {
      const m = c === '#c9a27a' ? MATS.wood(c) : plain(c, { roughness: 0.5 });
      for (const sx of [-1, 1]) bx(g, m, sx * w / 2 - 0.04, 0, -d / 2, sx * w / 2 + 0.04, h, -d / 2 + 0.08);
      bx(g, m, -w / 2, 0, -d / 2, w / 2, h, -d / 2 + 0.03);
      const rf = bx(g, plain('#cfe4f2', { roughness: 0.1, transparent: true, opacity: 0.5 }), -w / 2 - 0.05, -0.01, -d / 2, w / 2 + 0.05, 0.01, d / 2 + 0.1); rf.position.y = h; rf.rotation.x = 0.12;
      const bk = new T.Group(); FURN.bikes(bk, 0.7, 1.8, 1.05, '#2f6db5'); bk.rotation.y = Math.PI / 2; bk.position.z = 0.1; g.add(bk);
    },
    raisedBed: (g, w, d, h, c) => {
      const m = MATS.wood('#a77a50');
      for (const sz of [-1, 1]) bx(g, m, -w / 2, 0, sz * d / 2 - 0.03, w / 2, h, sz * d / 2 + 0.03);
      for (const sx of [-1, 1]) bx(g, m, sx * w / 2 - 0.03, 0, -d / 2, sx * w / 2 + 0.03, h, d / 2);
      bx(g, MATS.soil(), -w / 2 + 0.03, 0, -d / 2 + 0.03, w / 2 - 0.03, h - 0.04, d / 2 - 0.03);
      const R = rng(hashStr('rb' + w));
      for (let i = 0; i < 8; i++) sp(g, MATS.leaf(R() > 0.5 ? '#5f9a3c' : '#7aa84a'), -w / 2 + 0.15 + (i % 4) * (w - 0.3) / 3, h + 0.08, (i < 4 ? -1 : 1) * d * 0.22, 0.1 + R() * 0.05, 1, 0.8, 1, 0);
    },
    boulder: (g, w, d, h, c, def, it) => {
      const R = rng(hashStr('bd' + (it ? it.id : '') + w));
      const o = sp(g, plain('#8f8b84', { roughness: 0.95, flatShading: true }), 0, h * 0.35, 0, 1, w / 2, h * 0.65, d / 2, 1);
      o.rotation.y = R() * 6;
      sp(g, plain('#7c7872', { roughness: 0.95, flatShading: true }), w * 0.35, h * 0.15, d * 0.2, 1, w * 0.18, h * 0.25, d * 0.18, 0);
    },
    birch: (g, w, d, h, c, def, it) => {
      const R = rng(hashStr('br' + (it ? it.id : '')));
      cy(g, plain('#ece9e2', { roughness: 0.8 }), 0, 0, 0, 0.12, h * 0.75, 0.07, 10);
      for (let i = 0; i < 6; i++) bx(g, MATS.black(), -0.125, 0.4 + R() * h * 0.6, -0.02, -0.11, 0.45 + R() * h * 0.6, 0.02);
      for (let i = 0; i < 6; i++) { const a = R() * 6.28, rr = R() * w * 0.2; sp(g, leafSmooth(R() > 0.5 ? '#6a9a3e' : '#5f8c38'), Math.cos(a) * rr, h * (0.55 + R() * 0.35), Math.sin(a) * rr, w * (0.15 + R() * 0.07), 1, 1.3, 1, 1); }
      g.add(leafCards(R, 0, h * 0.72, 0, w * 0.36, h * 0.24, w * 0.16, 110, '#7aa84a'));
    },
    pine: (g, w, d, h, c, def, it) => {
      const R = rng(hashStr('pn' + (it ? it.id : '')));
      cy(g, plain('#8a5a3a', { roughness: 1 }), 0, 0, 0, 0.2, h * 0.8, 0.1, 10);
      for (let i = 0; i < 5; i++) { const a = R() * 6.28, rr = R() * w * 0.15; sp(g, leafSmooth('#26482a'), Math.cos(a) * rr, h * (0.7 + R() * 0.25), Math.sin(a) * rr, w * (0.18 + R() * 0.07), 1, 0.55, 1, 1); }
      g.add(leafCards(R, 0, h * 0.82, 0, w * 0.34, h * 0.14, w * 0.18, 110, '#355f30', true));
    },
    pergola: (g, w, d, h, c) => {
      const m = c === '#c9a27a' ? MATS.wood(c) : plain(c, { roughness: 0.5 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, m, sx * (w / 2 - 0.06) - 0.06, 0, sz * (d / 2 - 0.06) - 0.06, sx * (w / 2 - 0.06) + 0.06, h, sz * (d / 2 - 0.06) + 0.06);
      for (const sz of [-1, 1]) bx(g, m, -w / 2, h - 0.2, sz * (d / 2 - 0.06) - 0.04, w / 2, h, sz * (d / 2 - 0.06) + 0.04);
      const n = Math.max(4, Math.round(w / 0.25));
      for (let i = 0; i <= n; i++) { const x = -w / 2 + 0.05 + ((w - 0.1) * i) / n; bx(g, m, x - 0.02, h - 0.15, -d / 2, x + 0.02, h, d / 2); }
    },
    firepit: (g, w, d, h, c) => {
      const r = Math.min(w, d) / 2;
      cy(g, plain('#6b6e72', { roughness: 0.95 }), 0, 0, 0, r, h, r, 20);
      cy(g, MATS.black(), 0, h - 0.05, 0, r - 0.12, 0.06, null, 20);
      for (let i = 0; i < 4; i++) { const o = bx(g, MATS.bark(), -0.25, -0.04, -0.04, 0.25, 0.04, 0.04); o.position.y = h + 0.03; o.rotation.y = i * 0.8; }
      sp(g, MATS.glow('#ff8a2c'), 0, h + 0.12, 0, 0.12, 1, 1.6, 1, 0);
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; const b = new T.Group(); FURN.bench(b, 1.2, 0.45, 0.45, '#a77a50'); b.position.set(Math.cos(a) * (r + 0.9), 0, Math.sin(a) * (r + 0.9)); b.rotation.y = -a - Math.PI / 2; g.add(b); }
    },
    parasol: (g, w, d, h, c) => {
      cy(g, MATS.black(), 0, 0, 0, 0.25, 0.08, null, 20);
      cy(g, MATS.metal('#9aa0a6'), 0, 0, 0, 0.02, h);
      const k = 'para|' + w.toFixed(2);
      if (!GEO.has(k)) GEO.set(k, new T.ConeGeometry(w / 2, 0.45, 8, 1, true));
      const o = new T.Mesh(GEO.get(k), plain(c, { roughness: 0.95, side: T.DoubleSide })); o.position.y = h - 0.15; g.add(o);
    },
    rainTank: (g, w, d, h, c) => { rb(g, plain('#3e6fa8', { roughness: 0.6 }), -0.3, 0, -0.3, 0.3, 0.12, 0.3, 0.03); cy(g, MATS.black(), 0, 0.12, 0, 0.25, 0.02, null, 20); },
    bins: (g, w, d, h, c) => {
      const m = MATS.wood('#8e8a83');
      bx(g, m, -w / 2, 0, -d / 2, w / 2, h, -d / 2 + 0.03);
      for (const sx of [-1, 1]) bx(g, m, sx * w / 2 - 0.02, 0, -d / 2, sx * w / 2 + 0.02, h, d / 2);
      bx(g, plain('#3b3f45'), -w / 2, h, -d / 2, w / 2, h + 0.03, d / 2);
      ['#2f6db5', '#5f9a3c', '#3b3f45'].forEach((col, i) => { const x = -w / 2 + 0.12 + i * (w - 0.24) / 3 + 0.27; rb(g, plain(col, { roughness: 0.6 }), x - 0.28, 0, -d / 2 + 0.08, x + 0.28, h - 0.15, d / 2 - 0.05, 0.03); });
    },
    pond: (g, w, d, h, c) => {
      const o = cy(g, plain('#9a948a', { roughness: 0.95 }), 0, 0, 0, w / 2, 0.06, w / 2, 32); o.scale.z = d / w;
      const wt = cy(g, plain('#3f8db5', { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.9 }), 0, 0.03, 0, w / 2 - 0.2, 0.04, w / 2 - 0.2, 32); wt.scale.z = (d - 0.4) / (w - 0.4);
      for (let i = 0; i < 3; i++) { const lp = cy(g, MATS.leaf('#5f9a3c'), -w * 0.2 + i * 0.3, 0.075, d * 0.1 - i * 0.2, 0.12, 0.005, null, 12); lp.scale.z = 0.9; }
    },
    doghouse: (g, w, d, h, c) => {
      const m = c === '#b88a5a' ? MATS.wood(c) : plain(c, { roughness: 0.8 });
      const wh = h * 0.6;
      bx(g, m, -w / 2, 0.05, -d / 2, w / 2, wh, d / 2);
      for (const sx of [-1, 1]) { const r = bx(g, plain('#3b3f45', { roughness: 0.7 }), -w * 0.36, -0.015, -d / 2 - 0.05, w * 0.36, 0.015, d / 2 + 0.05); r.position.set(sx * w / 4, wh + (h - wh) / 2, 0); r.rotation.z = -sx * 0.7; }
      bx(g, MATS.black(), -0.15, 0.05, d / 2, 0.15, 0.4, d / 2 + 0.005);
    },
    hammock: (g, w, d, h, c) => {
      const m = MATS.wood('#a77a50');
      bx(g, m, -0.05, 0, -d / 2, 0.05, 0.08, d / 2);
      for (const sz of [-1, 1]) { const o = bx(g, m, -0.04, 0, -0.04, 0.04, h + 0.1, 0.04); o.position.set(0, h / 2, sz * (d / 2 - 0.25)); o.rotation.x = sz * 0.35; }
      const k = 'ham|' + d.toFixed(2);
      if (!GEO.has(k)) { const c2 = new T.QuadraticBezierCurve3(new T.Vector3(0, h, -d / 2 + 0.3), new T.Vector3(0, 0.1, 0), new T.Vector3(0, h, d / 2 - 0.3)); GEO.set(k, new T.TubeGeometry(c2, 20, 0.35, 8, false)); }
      const o = new T.Mesh(GEO.get(k), plain('#e9d8b8', { roughness: 1, side: T.DoubleSide })); o.scale.set(1, 1, 1); g.add(o);
    },
    barrelSauna: (g, w, d, h, c) => {
      const m = MATS.wood('#b88a5a');
      const k = 'brl|' + w.toFixed(2) + '|' + d.toFixed(2);
      if (!GEO.has(k)) { const cg = new T.CylinderGeometry(w / 2, w / 2, d, 24, 1, false); cg.rotateX(Math.PI / 2); GEO.set(k, cg); }
      const o = new T.Mesh(GEO.get(k), m); o.position.y = w / 2 + 0.1; g.add(o);
      for (const z of [-d / 2 + 0.3, d / 2 - 0.3]) { const t = new T.Mesh(new T.TorusGeometry(w / 2 + 0.01, 0.02, 6, 28), MATS.black()); t.position.set(0, w / 2 + 0.1, z); g.add(t); }
      bx(g, MATS.glass(), -0.3, 0.2, d / 2 + 0.005, 0.3, 1.8, d / 2 + 0.01);
      cy(g, MATS.black(), w * 0.2, w + 0.05, -d / 4, 0.07, 0.6);
      for (const z of [-d / 2 + 0.5, d / 2 - 0.5]) bx(g, m, -w / 2 + 0.1, 0, z - 0.06, w / 2 - 0.1, 0.25, z + 0.06);
    },
  };
  /** Stalviršio medžiaga: pasirinkta (it.top) arba parinkta pagal fasadų spalvą. */
  function topMat(c, topId, fallback) {
    const tm = topId && N.MAT[topId];
    if (tm) return tm.tex === 'wood' ? MATS.wood(tm.color) : tm.tex === 'seam' ? MATS.metal(tm.color) : plain(tm.color, { roughness: tm.tex === 'marble' || tm.tex === 'stone' ? 0.18 : 0.3 });
    return plain(fallback || (isLight(c) ? (c === '#f2f2ef' ? '#c9a27a' : '#3a3b3d') : '#ece9e2'), { roughness: 0.25 });
  }
  function kitchenRun(g, w, d, h, c, upper, topId, bare, fx, noSplash) {
    if (fx === 'none') bare = true;
    const m = plain(c, { roughness: 0.4 });
    const topM = topMat(c, topId);
    const z0 = -d / 2, zb = -d / 2 + Math.min(0.6, d - 0.02);
    const gap = plain('#1d1d1f'), hm = MATS.metal('#9aa0a6');
    bx(g, m, -w / 2, 0.1, z0, w / 2, 0.86, zb);
    bx(g, gap, -w / 2 + 0.01, 0, z0, w / 2 - 0.01, 0.1, zb - 0.05);
    const n = Math.max(1, Math.round(w / 0.6));
    cabinetFronts(g, -w / 2, w / 2, 0.1, 0.86, zb, n, hm, gap, false, m);
    bx(g, topM, -w / 2, 0.86, z0, w / 2, 0.9, zb + 0.02);
    if (!upper && !noSplash) bx(g, splashMat(), -w / 2, 0.9, z0, w / 2, 1.35, z0 + 0.012); // priešsienis ir be viršutinių spintelių (nebent po langu – it.win)
    // kriauklė ir kaitlentė
    const sx = fx === 'sink' ? 0 : w > 1.2 ? w / 2 - 0.45 : 0;
    const noSink = fx === 'hob';
    if (!bare && !noSink) bx(g, MATS.metal('#c7cacc'), sx - 0.25, 0.885, z0 + 0.12, sx + 0.25, 0.901, z0 + 0.5);
    if (!bare && !noSink) cy(g, MATS.chrome(), sx, 0.9, z0 + 0.07, 0.015, 0.28);
    if (!bare && !noSink) bx(g, MATS.chrome(), sx - 0.012, 1.15, z0 + 0.07, sx + 0.012, 1.17, z0 + 0.25);
    if ((w > 1.2 || fx === 'hob') && !bare && fx !== 'sink') {
      const hx = fx === 'hob' ? 0 : -w / 2 + 0.6;
      bx(g, MATS.screen(), hx - 0.3, 0.9, z0 + 0.06, hx + 0.3, 0.905, z0 + 0.56);
      for (const [ox, oz, r] of [[-0.15, 0.17, 0.1], [0.15, 0.17, 0.08], [-0.15, 0.42, 0.08], [0.15, 0.42, 0.1]]) cy(g, plain('#3a3c40', { roughness: 0.3 }), hx + ox, 0.905, z0 + oz, r, 0.001, null, 24);
      if (upper) { bx(g, MATS.metal('#c7cacc'), hx - 0.3, 1.55, z0, hx + 0.3, 1.65, z0 + 0.5); }
    }
    // smulkmenos ant stalviršio laisvoje dalyje: pjaustymo lenta, virdulys, žolelių vazonėlis
    if (!bare && w > 1.0 && clutterK() > 0) {
      const taken = [];
      if (fx !== 'hob') taken.push([sx - 0.32, sx + 0.32]);
      if ((w > 1.2 || fx === 'hob') && fx !== 'sink') { const hx2 = fx === 'hob' ? 0 : -w / 2 + 0.6; taken.push([hx2 - 0.35, hx2 + 0.35]); }
      let best = null, cur = -w / 2 + 0.05;
      for (const [a0, a1] of taken.slice().sort((p1, p2) => p1[0] - p2[0]).concat([[w / 2 - 0.05, w / 2]])) { if (a0 - cur > (best ? best[1] - best[0] : 0)) best = [cur, a0]; cur = Math.max(cur, a1); }
      if (best && best[1] - best[0] >= 0.4) {
        const cx = (best[0] + best[1]) / 2, R = rng(hashStr('kt' + w)), zc = z0 + 0.3;
        bx(g, MATS.wood('#c9a27a'), cx - 0.2, 0.9, zc - 0.12, cx + 0.2, 0.92, zc + 0.12);
        cy(g, MATS.metal('#c7cacc'), cx + 0.3 > best[1] ? cx - 0.28 : cx + 0.28, 0.9, z0 + 0.15, 0.07, 0.2, 0.09, 16);
        cy(g, plain('#e9e6df', { roughness: 0.5 }), cx + (R() > 0.5 ? 0.12 : -0.12), 0.92, zc, 0.035, 0.07, 0.04, 12);
        for (let i = 0; i < 3; i++) sp(g, MATS.leaf('#4f7f35'), cx + (R() > 0.5 ? 0.12 : -0.12) + (R() - 0.5) * 0.03, 1.0 + R() * 0.03, zc + (R() - 0.5) * 0.03, 0.035, 1, 0.9, 1, 0);
      }
    }
    if (upper && h > 1.6) {
      bx(g, splashMat(), -w / 2, 0.9, z0, w / 2, 1.45, z0 + 0.012);
      const hood = !bare && fx !== 'sink' && (w > 1.2 || fx === 'hob');
      const hc = fx === 'hob' ? 0 : -w / 2 + 0.6;
      const ux0 = hood ? hc - 0.3 : -w / 2, ux1 = hood ? hc + 0.3 : w / 2;
      if (hood) { bx(g, m, -w / 2, 1.75, z0, w / 2, h, z0 + 0.35); }
      for (const [a0, a1] of hood ? [[-w / 2, ux0], [ux1, w / 2]] : [[-w / 2, w / 2]]) {
        if (a1 - a0 < 0.05) continue;
        bx(g, m, a0, 1.45, z0, a1, h, z0 + 0.35);
        cabinetFronts(g, a0, a1, 1.45, h, z0 + 0.35, Math.max(1, Math.round((a1 - a0) / 0.6)), hm, gap, false, m);
      }
      bx(g, MATS.glow('#fff4dc'), -w / 2 + 0.02, 1.44, z0 + 0.05, w / 2 - 0.02, 1.445, z0 + 0.3);
    }
  }

  /** Kampinė spintelė: sienos vietinėse -z ir +x pusėse; vidinis kampas (-x,+z) – durelės. */
  function kitchenCorner(g, w, d, h, c, upper, topId) {
    const m = plain(c, { roughness: 0.4 }), topM = topMat(c, topId), gap = plain('#1d1d1f'), hm = MATS.metal('#9aa0a6');
    const x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2, k = 0.62;
    const xi = x1 - k, zi = z0 + k; // vidinio kampo taškas
    bx(g, m, x0, 0.1, z0, x1, 0.86, zi);
    bx(g, m, xi, 0.1, zi, x1, 0.86, z1);
    bx(g, gap, x0 + 0.01, 0, z0, x1 - 0.01, 0.1, zi - 0.05);
    bx(g, gap, xi + 0.05, 0, zi - 0.06, x1 - 0.01, 0.1, z1 - 0.01);
    bx(g, gap, (x0 + xi) / 2 - 0.002, 0.11, zi, (x0 + xi) / 2 + 0.002, 0.85, zi + 0.004);
    bx(g, hm, xi - 0.1, 0.78, zi, xi - 0.02, 0.79, zi + 0.025);
    bx(g, gap, xi - 0.004, 0.1, zi, xi, 0.86, z1 - 0.01);
    bx(g, topM, x0, 0.86, z0, x1, 0.9, zi + 0.02);
    bx(g, topM, xi - 0.02, 0.86, zi, x1, 0.9, z1);
    if (upper && h > 1.6) {
      bx(g, splashMat(), x0, 0.9, z0, x1, 1.45, z0 + 0.012);
      bx(g, plain('#ecebe7', { roughness: 0.3 }), x1 - 0.01, 0.9, z0, x1, 1.45, z1);
      const u = 0.35;
      bx(g, m, x0, 1.45, z0, x1, h, z0 + u);
      bx(g, m, x1 - u, 1.45, z0 + u, x1, h, z1);
      bx(g, gap, (x0 + x1 - u) / 2 - 0.002, 1.46, z0 + u, (x0 + x1 - u) / 2 + 0.002, h - 0.01, z0 + u + 0.004);
      bx(g, hm, x1 - u - 0.1, 1.5, z0 + u, x1 - u - 0.02, 1.51, z0 + u + 0.025);
      bx(g, MATS.glow('#fff4dc'), x0 + 0.02, 1.44, z0 + 0.05, x1 - 0.02, 1.445, z0 + 0.3);
    }
  }
  /** Dekoratyvinės pagalvėlės ant sofos atlošo. */
  function pillows(g, w, d, n, c) {
    const pal = ['#d9b26a', '#e9e4da', '#3e4a5c', '#b0623f', '#6f7d5c'];
    const cols = pal.filter((x) => x !== c);
    const seatW = w - 0.34, z = -d / 2 + 0.2 + 0.07;
    for (let i = 0; i < n; i++) {
      const x = -seatW / 2 + (seatW * (i + 0.5)) / n * (n > 2 ? 1 : 0.8) + (n > 2 ? 0 : seatW * 0.1);
      const pv = new T.Group(); pv.position.set(x, 0.62, z); pv.rotation.set(-0.25, (i - (n - 1) / 2) * 0.12, (i % 2 ? 0.08 : -0.06)); g.add(pv);
      rb(pv, MATS.fabric(cols[i % cols.length]), -0.21, -0.19, -0.06, 0.21, 0.19, 0.06, 0.05);
      if (clutterK() > 0) { const sm = seamMat(MATS.fabric(cols[i % cols.length])); bx(pv, sm, -0.21, 0.185, -0.004, 0.21, 0.195, 0.004); bx(pv, sm, -0.21, -0.195, -0.004, 0.21, -0.185, 0.004); bx(pv, sm, -0.215, -0.19, -0.004, -0.205, 0.19, 0.004); bx(pv, sm, 0.205, -0.19, -0.004, 0.215, 0.19, 0.004); sph(pv, sm, 0, 0, 0.061, 0.011, 1, 1, 0.5, 1); }
    }
  }

  /* ================= Laiptai ================= */
  /** Laiptų centrinė linija vietinėmis koordinatėmis (cm), nuo apačios iki viršaus. */
  function stairLocalPath(def, w, d) {
    const k = def.stairs;
    if (k === 'L') { const fw = Math.min(110, w / 2); return [[-w / 2 + fw / 2, d / 2], [-w / 2 + fw / 2, -d / 2 + fw / 2], [w / 2, -d / 2 + fw / 2]]; }
    if (k === 'U') { const fw = (w - 10) / 2, ld = Math.min(100, d * 0.35); return [[-w / 2 + fw / 2, d / 2], [-w / 2 + fw / 2, -d / 2 + ld / 2], [w / 2 - fw / 2, -d / 2 + ld / 2], [w / 2 - fw / 2, d / 2]]; }
    if (k === 'spiral') {
      const R = Math.min(w, d) / 2 * 0.6, pts = [];
      for (let i = 0; i <= 16; i++) { const a = Math.PI / 2 + (i / 16) * Math.PI * 2 * 0.85; pts.push([Math.cos(a) * R, Math.sin(a) * R]); }
      return pts;
    }
    return [[0, d / 2], [0, -d / 2]];
  }
  N.stairWorldPath = (it) => {
    const def = N.ITEMS[it.cat]; if (!def || !def.stairs) return null;
    const dd = N.itemDims(it);
    const a = ((it.rot || 0) * Math.PI) / 180;
    return stairLocalPath(def, dd.w, dd.d).map((q) => { const r = G.rot(q, a); return [r[0] + it.x, r[1] + it.y]; });
  };
  /** Pažanga 0..1 laiptais, jei taškas jų plote; kitaip null. */
  function stairProgress(it, pt) {
    const def = N.ITEMS[it.cat]; const dd = N.itemDims(it);
    const a = ((it.rot || 0) * Math.PI) / 180;
    const l = G.rot([pt[0] - it.x, pt[1] - it.y], -a);
    if (def.stairs === 'spiral') { if (Math.hypot(l[0], l[1]) > Math.min(dd.w, dd.d) / 2 + 5) return null; }
    else if (Math.abs(l[0]) > dd.w / 2 + 5 || Math.abs(l[1]) > dd.d / 2 + 5) return null;
    const path = stairLocalPath(def, dd.w, dd.d);
    let tot = 0; const segs = [];
    for (let i = 0; i < path.length - 1; i++) { const L = G.dist(path[i], path[i + 1]); segs.push({ a: path[i], b: path[i + 1], s: tot, L }); tot += L; }
    let best = null;
    for (const s of segs) { const pr = G.proj(s.a, s.b, l); if (!best || pr.d < best.d) best = { d: pr.d, t: (s.s + pr.tc * s.L) / tot }; }
    if (def.stairs === 'L' || def.stairs === 'U') {
      // už laiptų juostos (pvz. tuščias kampas) – ne laiptai
      if (best.d > Math.min(dd.w, dd.d) * 0.4) return null;
    }
    return best ? N.clamp(best.t, 0, 1) : null;
  }

  function buildStairs(g, it, def, w, d, rise, col) {
    const isWood = col === '#c9a27a';
    const tm = isWood ? MATS.wood(col) : plain(col, { roughness: col === '#8f8c88' ? 0.9 : 0.5 });
    const sm = plain(col === '#f2f2ef' ? '#f2f2ef' : '#3b3f45', { roughness: 0.5 });
    const rail = MATS.metal('#3b3f45');
    const sgm = N.stairGeom && N.App && N.App.p ? N.stairGeom(it, N.App.p) : null;
    const n = sgm && Math.abs(sgm.H - rise * 100) < 1 ? sgm.n : Math.max(3, Math.round(rise / 0.175));
    const r = rise / n;
    // turėklai pagal N.stairGeom(...).rail: kuriuose šonuose ir kokio aukščio (stairs.js)
    const RL = sgm && sgm.rail, RH = RL ? RL.h / 100 : 0.9;
    const railOn = (id) => (RL ? RL.rails.includes(id) : id === 'right' || id === 'outer' || id === 'inner');
    const path = stairLocalPath(def, w * 100, d * 100).map((q) => [q[0] / 100, q[1] / 100]);
    if (def.stairs === 'spiral') {
      const R = Math.min(w, d) / 2;
      cy(g, sm, 0, 0, 0, 0.06, rise + 0.9);
      const tot = Math.PI * 2 * 0.85;
      for (let i = 0; i < n; i++) {
        const a = Math.PI / 2 + ((i + 0.5) / n) * tot;
        const tg = new T.Group();
        const k = 'wedge|' + R.toFixed(2) + '|' + n;
        if (!GEO.has(k)) {
          const s = new T.Shape(); const da = tot / n * 0.55;
          s.moveTo(0, 0); s.lineTo(Math.cos(-da) * R, Math.sin(-da) * R); s.lineTo(Math.cos(da) * R, Math.sin(da) * R); s.lineTo(0, 0);
          const eg = new T.ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: false }); eg.rotateX(-Math.PI / 2);
          GEO.set(k, eg);
        }
        const tr = new T.Mesh(GEO.get(k), tm);
        tr.position.y = (i + 1) * r - 0.045;
        // plano kampas a (y žemyn) → three sukimas apie Y: −a
        tr.rotation.y = -a;
        g.add(tr);
        const px = Math.cos(a) * (R - 0.04), pz = Math.sin(a) * (R - 0.04);
        if (railOn('outer')) cy(g, rail, px, (i + 1) * r, pz, 0.01, RH, null, 6);
      }
      return;
    }
    // laiptelių išdėstymas pagal kelią
    let tot = 0; const segs = [];
    for (let i = 0; i < path.length - 1; i++) { const L = G.dist(path[i], path[i + 1]); segs.push({ a: path[i], b: path[i + 1], L }); tot += L; }
    const fw = def.stairs === 'L' ? Math.min(1.1, w / 2) : def.stairs === 'U' ? (w - 0.1) / 2 : w;
    const at = (s) => { // taškas ir kryptis kelio atstume s
      for (const sg of segs) { if (s <= sg.L + 1e-6) { const f = s / sg.L; return { p: [sg.a[0] + (sg.b[0] - sg.a[0]) * f, sg.a[1] + (sg.b[1] - sg.a[1]) * f], dir: [(sg.b[0] - sg.a[0]) / sg.L, (sg.b[1] - sg.a[1]) / sg.L] }; } s -= sg.L; }
      const sg = segs[segs.length - 1]; return { p: sg.b, dir: [(sg.b[0] - sg.a[0]) / sg.L, (sg.b[1] - sg.a[1]) / sg.L] };
    };
    const go = tot / n;
    for (let i = 0; i < n; i++) {
      const s0 = i * go, s1 = (i + 1) * go;
      const A0 = at(s0 + 0.001), A1 = at(s1 - 0.001);
      const mid = at((s0 + s1) / 2);
      const turn = Math.abs(A0.dir[0] * A1.dir[0] + A0.dir[1] * A1.dir[1]) < 0.5;
      const dir = mid.dir;
      const y = (i + 1) * r;
      const tg = new T.Group();
      const len = turn ? fw : go + 0.03;
      const tw = def.stairs === 'straight' || def.stairs === 'U' ? fw / 2 - 0.006 : fw / 2; // e1228: tiesių laiptų pakopos galas 3 mm už šoninės sijos, sija 3 mm už angos krašto – plokštumos nesutampa
      bx(tg, tm, -tw, -0.045, -len / 2, tw, 0, len / 2);
      if (!turn) bx(tg, sm, -fw / 2 + 0.01, -r, len / 2 - 0.03, fw / 2 - 0.01, -0.045, len / 2 - 0.01);
      tg.position.set(turn ? (A0.p[0] + A1.p[0]) / 2 + (A0.dir[0] - A1.dir[0]) * 0 : mid.p[0], y, turn ? (A0.p[1] + A1.p[1]) / 2 : mid.p[1]);
      if (turn) { const c = segs.find((sg, k) => k > 0 && Math.abs(G.dist(sg.a, mid.p)) < fw); tg.position.set(c ? c.a[0] : mid.p[0], y, c ? c.a[1] : mid.p[1]); }
      // kryptis: vietinis −z žiūri į kelio kryptį
      tg.rotation.y = Math.atan2(dir[0], dir[1]) + Math.PI;
      g.add(tg);
      // turėklų stovai: tiesiems – pasirinktuose šonuose, L ir U – vidinėje (atviroje) pusėje
      if (i % 2 === 0) {
        if (def.stairs === 'straight') {
          for (const [id, sx] of [['left', -1], ['right', 1]]) if (railOn(id)) cy(g, rail, sx * (fw / 2 - 0.04), y, mid.p[1], 0.012, RH, null, 6);
        } else if (railOn('inner') || (RL && RL.rails.length)) {
          const side = def.stairs === 'U' ? -1 : 1;
          const nx = -dir[1] * side, nz = dir[0] * side;
          cy(g, rail, mid.p[0] + nx * (fw / 2 - 0.04), y, mid.p[1] + nz * (fw / 2 - 0.04), 0.012, RH, null, 6);
        }
      }
    }
    // šoninės sijos tiesiems laiptams
    if (def.stairs === 'straight') {
      const Lr = Math.hypot(d, rise);
      for (const sx of [-1, 1]) {
        const o = bx(g, sm, -0.025, -0.15, -Lr / 2, 0.025, 0.05, Lr / 2);
        o.position.set(sx * (w / 2 - 0.028), rise / 2, 0);
        o.rotation.x = Math.atan2(rise, d);
      }
      for (const [id, sx] of [['left', -1], ['right', 1]]) {
        if (!railOn(id)) continue;
        const hr = bx(g, rail, -0.02, -0.02, -Lr / 2, 0.02, 0.02, Lr / 2);
        hr.position.set(sx * (w / 2 - 0.04), rise / 2 + RH, 0); hr.rotation.x = Math.atan2(rise, d);
        hr.userData.rail = id;
      }
    }
  }

  /** Sujungia grupės tinklelius pagal medžiagą (mažiau piešimo kvietimų). */
  function mergeByMaterial(group) {
    group.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(group.matrixWorld).invert();
    const buckets = new Map();
    group.traverse((m) => {
      if (!m.isMesh) return;
      let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      if (!g.attributes.uv) g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      if (!g.attributes.normal) g.computeVertexNormals();
      const mx = new T.Matrix4().multiplyMatrices(inv, m.matrixWorld);
      g.applyMatrix4(mx);
      const k = m.material.uuid;
      if (!buckets.has(k)) buckets.set(k, { mat: m.material, geos: [] });
      buckets.get(k).geos.push(g);
    });
    const out = [];
    for (const { mat, geos } of buckets.values()) {
      let n = 0; geos.forEach((g) => (n += g.attributes.position.count));
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
      let o = 0;
      for (const g of geos) {
        pos.set(g.attributes.position.array, o * 3);
        nor.set(g.attributes.normal.array, o * 3);
        uv.set(g.attributes.uv.array.subarray(0, g.attributes.position.count * 2), o * 2);
        o += g.attributes.position.count;
        g.dispose();
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
      geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
      geo.computeBoundingSphere();
      out.push({ geo, mat });
    }
    return out;
  }

  // —— kainos lygiai (pigus / vidutinis / premium): medžiagų pakeitimas statant daiktą su ik.p.tier ——
  const tierOf = (def) => (def && def.ik && def.ik.p && def.ik.p.tier) || (def && def.ik && def.ik.real && N.IK && N.IK.realTier ? N.IK.realTier(def) : null) || null;
  const lighten = (c, k) => '#' + hexToRgb(c).map((v) => Math.round(v + (255 - v) * k).toString(16).padStart(2, '0')).join('');
  (() => {
    const o = { fabric: MATS.fabric, wood: MATS.wood, metal: MATS.metal };
    // audinys: pigus – lygus sintetinis, premium – aksomas (sheen)
    MATS.fabric = (c) => TIER === 'prem' ? cached('t-vel|' + QL() + c, () => withMaps(new T.MeshPhysicalMaterial({ color: c, roughness: 0.92, sheen: 1, sheenRoughness: 0.45, sheenColor: new T.Color(lighten(c, 0.5)) }), weaveMaps('velvet'), 0.8))
      : TIER === 'eco' ? cached('t-efab|' + c, () => new T.MeshStandardMaterial({ color: c, roughness: 1 })) : cached('fabw|' + QL() + c, () => withMaps(new T.MeshStandardMaterial({ color: c, roughness: 0.95 }), weaveMaps('plain'), 0.95));
    // mediena: pigus – dažytas MDF be rašto, premium – masyvas su lako sluoksniu
    MATS.wood = (c) => TIER === 'prem' ? cached('t-wd|' + c, () => new T.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.4, clearcoat: 0.45, clearcoatRoughness: 0.28, map: getTexture({ tex: 'woodfine', color: c, id: 'woodfine' + c }) }))
      : TIER === 'eco' ? cached('t-ewd|' + c, () => new T.MeshStandardMaterial({ color: c, roughness: 0.62 })) : cached('wdg|' + QL() + c, () => withMaps(new T.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.55, clearcoat: QL() === 'low' ? 0 : 0.22, clearcoatRoughness: 0.4, map: getTexture({ tex: 'woodfine', color: c, id: 'woodfine' + c }) }), grainMaps(false), 0.5));
    // metalas: pigus – dažytas, premium – šlifuotas / poliruotas
    const neutral = (c) => { const [r, g, b] = hexToRgb(c); return Math.max(r, g, b) - Math.min(r, g, b) < 28 && lum(c) > 0.35 && lum(c) < 0.85; };
    const blkO = MATS.black; MATS.black = () => (TIER === 'eco' ? blkO() : cached('blkm|' + QL(), () => withMaps(new T.MeshStandardMaterial({ color: '#1b1c1e', roughness: 0.38, metalness: 0.6 }), grainMaps(true), 0.35)));
    MATS.metal = (c) => TIER === 'prem' ? cached('t-met|' + c, () => new T.MeshStandardMaterial({ color: neutral(c) ? '#bd9a52' : c, roughness: 0.2, metalness: 1 })) // pilkos furnitūros vietoje – žalvaris
      : TIER === 'eco' ? cached('t-emet|' + c, () => new T.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0.25 })) : o.metal(c);
  })();
  // vienspalvės medžiagos pagal kainos lygį: premium – blizgesnės (glazūra, lakas), pigus – matinės, plastikinės (kai TIER nenustatytas – nieko nekeičia)
  {
    const plain0 = plain;
    plain = (c, o = {}) => {
      if (!TIER || TIER === 'mid' || o.transparent) return plain0(c, o);
      const r = o.roughness != null ? o.roughness : 0.7, m = o.metalness != null ? o.metalness : 0;
      return TIER === 'prem' ? plain0(c, Object.assign({}, o, { roughness: Math.max(0.06, r * 0.6) })) : plain0(c, Object.assign({}, o, { roughness: Math.min(1, r * 0.5 + 0.5), metalness: m * 0.4 }));
    };
  }
  /** Vieno baldo modelio statymas su kainos lygio medžiagomis. */
  function runModel(def, g, w, d, h, col, d2, it) {
    const prev = TIER, pk = KFS; TIER = tierOf(def); KFS = (it !== undefined ? it : d2) && (it !== undefined ? it : d2).fs || null;
    try { (FURN[def.model] || (N.FURN_EXT && N.FURN_EXT[def.model]) || FURN.table)(g, w, d, h, col, def, it === undefined ? d2 : it); } finally { TIER = prev; KFS = pk; }
  }
  const ITEM_CACHE = new Map();
  /** Daikto geometrija (sulieta pagal medžiagą). low=true – „paprastas“ variantas toliems daiktams (LOD): be nuožulnų, rečiau suskaidyti apvalumai. */
  function buildParts(def, it, w, d, h, col, rise, low) {
    const tmp = new T.Group();
    LOW = !!low;
    try {
      if (def.stairs) buildStairs(tmp, it, def, w, d, rise, col);
      else runModel(def, tmp, w, d, h, col, def, it);
    } catch (e) { console.error('Baldas', it.cat, e); }
    finally { LOW = false; }
    return mergeByMaterial(tmp);
  }
  /** Pagrindas po stovinčiu baldu: minkšta kontaktinė pustamsė (viena sulieta geometrija; kraštai – skaidrumas viršūnėse). */
  const SHADOW_MAT = new T.MeshBasicMaterial({ color: '#000000', vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false });
  SHADOW_MAT.userData.cached = true;
  function contactShadowMesh(list, li) {
    if (!list.length) return null;
    const pos = [], col = [], idx = [];
    for (const b of list) {
      const c = Math.cos(b.rot), sn = Math.sin(b.rot);
      const a0 = Math.max(0.05, b.w / 2 - 0.02), b0 = Math.max(0.05, b.d / 2 - 0.02), a1 = b.w / 2 + 0.085, b1 = b.d / 2 + 0.085;
      const base = pos.length / 3;
      const pt = (x, z, al) => { pos.push(b.x + x * c + z * sn, b.y, b.z - x * sn + z * c); col.push(0, 0, 0, al); };
      const A = b.alpha;
      pt(-a0, -b0, A); pt(a0, -b0, A); pt(a0, b0, A); pt(-a0, b0, A);
      pt(-a1, -b1, 0); pt(a1, -b1, 0); pt(a1, b1, 0); pt(-a1, b1, 0);
      idx.push(base, base + 2, base + 1, base, base + 3, base + 2); // vidus
      for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; idx.push(base + k, base + k2, base + 4 + k2, base + k, base + 4 + k2, base + 4 + k); }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(col, 4));
    g.setIndex(idx);
    // trikampių apsukimas: normalė į viršų (+y) – pasukame jei reikia
    const m = new T.Mesh(g, SHADOW_MAT);
    m.renderOrder = 2; m.castShadow = false; m.receiveShadow = false;
    Object.assign(m.userData, { stage: 'furniture', level: li, part: 'contactShadow', disposable: true });
    m.frustumCulled = false; m.raycast = () => {}; // pelės paspaudimas „praeina“ pro pustamsę
    return m;
  }
  function buildItems(ctx) {
    const { p, root } = ctx;
    // InstancedMesh: išjungiama kelių spindulių renderiui (N.View3D.noInstancing = true)
    const inst = N.View3D && N.View3D.noInstancing ? null : new Map();
    const blobs = [], halos = [];
    const indoorR = p.rooms.filter((r) => r.pts && r.pts.length >= 3 && !(N.isOutdoor && N.isOutdoor(r)));
    ctx.root.userData.indoor = indoorR.map((r) => r.pts.map((q) => [q[0], q[1]])); // cm
    // langai ir stiklinės durys su išorine normale (cm): normalė statmena artimiausiam kambario kraštui, nukreipta į pusę be kambario
    const glaz = (p.openings || []).filter((o) => o.kind === 'window' || (o.kind === 'door' && /glass|slid|stikl/i.test(o.type || ''))).map((o) => {
      let best = null;
      for (const r of indoorR) { if (r.level !== o.level) continue; for (let i = 0; i < r.pts.length; i++) { const a = r.pts[i], b2 = r.pts[(i + 1) % r.pts.length], dx = b2[0] - a[0], dy = b2[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((o.x - a[0]) * dx + (o.y - a[1]) * dy) / L)) : 0, dd = Math.hypot(o.x - a[0] - t * dx, o.y - a[1] - t * dy); if (!best || dd < best.dd) best = { dd, nx: -dy / Math.sqrt(L || 1), ny: dx / Math.sqrt(L || 1) }; } }
      if (!best) return { level: o.level, x: o.x, y: o.y, w: o.w, nx: 0, ny: 0, any: true };
      const inside = (x, y) => indoorR.some((r) => r.level === o.level && G.inPoly([x, y], r.pts));
      if (inside(o.x + best.nx * 40, o.y + best.ny * 40)) { best.nx = -best.nx; best.ny = -best.ny; }
      return { level: o.level, x: o.x, y: o.y, w: o.w, nx: best.nx, ny: best.ny };
    });
    for (const it of p.items) {
      const def = N.ITEMS[it.cat];
      if (!def) continue;
      const li = it.level || 0;
      const L = LVL(p, li);
      const z0 = zOf(p, li);
      const dims = N.itemDims(it);
      const w = M(dims.w), d = M(dims.d), h = M(dims.h);
      const col = it.color || (def.colors && def.colors[0][0]) || '#cccccc';
      let base = z0;
      let rise = 0;
      const foIt = !def.stairs && !def.ceiling && !def.outdoor && N.Arch && N.Arch.offAt ? N.Arch.offAt(p, li, it.x, it.y) : 0; // FABLE-B (Aruodo 1): nuleistas garažas / pusės aukšto lygis – daiktas ant patalpos grindų
      const flatRug = def.model === 'rug' || def.model === 'ikRug'; // grindų danga: pakeliama virš grindų apdailos (z0+1,2 cm), kad nesutaptų plokštumos
      if (def.stairs) {
        const up = N.getLevel(p, li + 1);
        rise = M(+it.rise > 0 ? +it.rise : up ? zOf(p, li + 1) - z0 : L.height + L.slab); // P: pusaukščio laiptai (it.rise)
      } else if (def.ceiling) base = z0 + L.height - dims.h;
      else if (it.z != null) base = z0 + it.z;
      else if (def.z != null) base = z0 + def.z;
      else if (flatRug && !def.outdoor) base = z0 + 1.3; // cm
      else if (def.outdoor) {
        const inRoom = p.rooms.find((r) => r.level === li && G.inPoly([it.x, it.y], r.pts));
        if (li === 0 && (!inRoom || N.isOutdoor(inRoom))) base = inRoom && inRoom.type === 'terrace' ? terraceTopCm(p, inRoom) : groundCm(p, it.x, it.y);
      }
      if (foIt) base += foIt;
      if (def.stairs) base += (+it.rise > 0 ? +it.z0 || 0 : 0) - 0.1; // pusaukščio laiptai prasideda it.z0 nuo aukšto grindų // 1 mm žemiau: viršutinė pakopa nesutampa su viršutinio aukšto grindų apdailos plokštuma
      const key = [it.cat, w.toFixed(3), d.toFixed(3), h.toFixed(3), col, rise.toFixed(3), (def.outdoor && /tree|bush|flowerbed|birch|pine|boulder/.test(def.model)) || def.model === 'plant' ? it.id : '', it.top || '', it.fx || '', it.pillows || '', it.fs || '', QL(), def.um && N.UserModels && N.UserModels.parsed.has(def.um) ? 'um' : ''].join('|');
      let parts = ITEM_CACHE.get(key);
      if (!parts) {
        parts = buildParts(def, it, w, d, h, col, rise, false);
        ITEM_CACHE.set(key, parts);
      }
      const grp = new T.Group();
      const stage = def.stairs ? 'interior' : def.outdoor ? 'landscape' : 'furniture';
      const cast = !def.z && !flatRug;
      grp.position.set(M(it.x), M(base), M(it.y));
      grp.rotation.y = -((it.rot || 0) * Math.PI) / 180;
      Object.assign(grp.userData, { stage, level: li, part: 'item', ceilingItem: !!def.ceiling, pick: { kind: 'item', id: it.id } });
      // kontaktinė pustamsė po stovinčiu baldu (tik patalpose, ne ant sienos / lubų / laukuose)
      if (inst && QL() !== 'low' && shadowOk(def, it, w, d, h, flatRug)) {
        const dm = { x: M(it.x), z: M(it.y), y: M(base) + 0.0145, w: Math.max(w, 0.2), d: Math.max(d, 0.2), rot: ((it.rot || 0) * Math.PI) / 180, alpha: h > 0.6 ? 0.5 : 0.4, li, x_: it.x, y_: it.y, base };
        blobs.push(dm);
      }
      // „Vidaus daiktas“: toliau kaip 4,8 m nuo bet kurio lango / stiklinių durų – iš lauko jo nematyti (kai kamera lauke, nepiešiamas)
      const nearG = stage === 'furniture' && !def.outdoor ? glaz.filter((o) => o.level === li && Math.hypot(it.x - o.x, it.y - o.y) - (o.w || 100) / 2 < (def.ceiling ? 600 : 480)) : null;
      const innerOnly = !!nearG && glaz.length > 0 && nearG.length === 0;
      if (inst) {
        // vienodos dalys piešiamos vienu kvietimu (InstancedMesh); grupė lieka pažymėjimo rėmeliui.
        // Du detalumo lygiai (LOD): arti – su nuožulnomis, toli – paprastas variantas (žr. lodUpdate)
        grp.updateMatrix();
        const indoorLod = stage === 'furniture' && !def.outdoor, lo = lodParts(key, def, it, w, d, h, col, rise, parts, indoorLod);
        parts.forEach((pt, pi) => {
          const lp = lo.length < parts.length && pi >= lo.length ? { geo: null, mat: null } : lo[pi] || pt; // dalys be paprastos versijos (sujungtos į pirmąją) toli nepiešiamos
          const tall = N.isTallItem && N.isTallItem(it);
          const k = pt.geo.uuid + '|' + pt.mat.uuid + '|' + stage + '|' + li + '|' + (def.ceiling ? 1 : 0) + '|' + (cast ? 1 : 0) + '|' + (lp.geo ? lp.geo.uuid : 'x') + '|' + (lp.mat ? lp.mat.uuid : 'x') + '|' + (tall ? 1 : 0);
          let b = inst.get(k);
          if (!b) inst.set(k, (b = { geo: pt.geo, mat: pt.mat, geoL: lp.geo, matL: lp.mat, ud: { stage, level: li, part: 'item', ceilingItem: !!def.ceiling, tall: !!tall }, cast, mats: [], ids: [], pos: [], inn: [], ng: [], indoor: indoorLod }));
          b.mats.push(grp.matrix.clone()); b.ids.push(it.id); b.pos.push([grp.position.x, grp.position.y, grp.position.z]); b.ng.push(nearG && nearG.length && !nearG.some((o) => o.any) ? nearG : null); b.inn.push((innerOnly ? 1 : 0) | (stage === 'furniture' && !def.outdoor && Math.max(w, d, h) < 0.7 ? 2 : 0));
          const proxy = new T.Mesh(pt.geo); proxy.visible = false; grp.add(proxy);
        });
        ctx.pick.set(it.id, grp);
      } else {
        for (const pt of parts) {
          const m = new T.Mesh(pt.geo, pt.mat);
          m.castShadow = cast; m.receiveShadow = true;
          grp.add(m);
        }
        root.add(grp);
        ctx.pick.set(it.id, grp);
      }
      // šviestuvo švytėjimas (minkštas halo – matomas naktį)
      const hl = inst ? haloOf(def, it, base, h, w, d) : null;
      if (hl) halos.push(hl);
    }
    if (inst) {
      const batches = [];
      for (const b of inst.values()) {
        const n = b.mats.length, split = b.geoL !== b.geo;
        const mk = (geo, mat, cnt) => {
          const m = new T.InstancedMesh(geo, mat, n);
          m.count = cnt;
          m.castShadow = b.cast; m.receiveShadow = true;
          Object.assign(m.userData, b.ud);
          return m;
        };
        b.hi = mk(b.geo, b.mat, n);
        b.lo = split && b.geoL ? mk(b.geoL, b.matL, 0) : null; b.dropFar = split && !b.geoL;
        b.far = new Uint8Array(n); b.hid = new Uint8Array(n); b.anyInn = b.inn.some(Boolean);
        lodWrite(b);
        root.add(b.hi); if (b.lo) root.add(b.lo);
        if (split || b.anyInn) batches.push(b);
      }
      if (batches.length) root.add(lodProbe(batches, root.userData.indoor, halos));
    }
    // kontaktinės pustamsės pagal aukštą (kilimas po baldu – ant kilimo)
    if (blobs.length) {
      const rugs = p.items.filter((q) => { const dq = N.ITEMS[q.cat]; return dq && (dq.model === 'rug' || dq.model === 'ikRug'); }).map((q) => { const dm = N.itemDims(q); return { x: q.x, y: q.y, hw: dm.w / 2, hd: dm.d / 2, a: ((q.rot || 0) * Math.PI) / 180, li: q.level || 0, top: M(zOf(p, q.level || 0)) + 0.013 + 0.015 }; });
      const lv = new Map();
      for (const b of blobs) {
        let y = b.y;
        for (const r of rugs) {
          if (r.li !== b.li) continue;
          const dx = b.x_ - r.x, dy = b.y_ - r.y, c = Math.cos(r.a), sn = Math.sin(r.a);
          if (Math.abs(dx * c + dy * sn) <= r.hw && Math.abs(-dx * sn + dy * c) <= r.hd) { y = Math.max(y, r.top + 0.004); }
        }
        b.y = y;
        if (!lv.has(b.li)) lv.set(b.li, []);
        lv.get(b.li).push(b);
      }
      for (const [li, arr] of lv) { const m = contactShadowMesh(arr, li); if (m) root.add(m); }
    }
    for (const hl of halos) root.add(hl);
  }
  // —— LOD ——
  const lodR = () => LOD_RADIUS[QL()] || 11; // m: toliau – paprastas variantas
  /** Toli / iš lauko: visos modelio dalys sujungiamos į VIENĄ tinklą su viršūnių spalvomis (1 piešimo kvietimas vietoj 4–8); permatomos dalys (stiklas) praleidžiamos. */
  const FAR_MAT = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.05 });
  function mergeFar(parts) {
    const P = [], Nn = [], C = [], I = []; let off = 0;
    for (const pt of parts) {
      const m = pt.mat, g = pt.geo, pa = g && g.attributes.position; if (!m || !pa || (m.transparent && m.opacity < 0.6)) continue;
      const na = g.attributes.normal, glow = m.emissive && m.emissiveIntensity > 0.3 && m.emissive.r + m.emissive.g + m.emissive.b > 0.3, cc = glow ? m.emissive : m.color || { r: 0.5, g: 0.5, b: 0.5 };
      for (let k = 0; k < pa.count; k++) { P.push(pa.getX(k), pa.getY(k), pa.getZ(k)); if (na) Nn.push(na.getX(k), na.getY(k), na.getZ(k)); else Nn.push(0, 1, 0); C.push(cc.r, cc.g, cc.b); }
      if (g.index) for (let k = 0; k < g.index.count; k++) I.push(g.index.getX(k) + off); else for (let k = 0; k < pa.count; k++) I.push(k + off);
      off += pa.count;
    }
    if (!P.length) return null;
    const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); bg.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); bg.setAttribute('color', new T.Float32BufferAttribute(C, 3)); bg.setIndex(I);
    return { geo: bg, mat: FAR_MAT };
  }
  function lodParts(key, def, it, w, d, h, col, rise, hi, indoor) {
    const lk = key + '|lo';
    let lo = ITEM_CACHE.get(lk);
    if (!lo) {
      const low = buildParts(def, it, w, d, h, col, rise, true), mg = indoor && hi.length > 1 && !def.noFarMerge && !hi.some((q) => q.mat && q.mat.transparent) ? mergeFar(low) : null; // sujungiama tik vidaus baldai be permatomų dalių (I) ir ne APLINKOS „herojai“ (def.noFarMerge)
      if (mg) lo = [mg]; // vienas tinklas; likusios dalys toli nepiešiamos (žr. lodWrite: dropFar)
      else if (low.length !== hi.length) lo = hi;
      else lo = low.map((q, i) => (q.geo.attributes.position.count >= hi[i].geo.attributes.position.count ? hi[i] : q));
      ITEM_CACHE.set(lk, lo);
    }
    return lo;
  }
  function lodWrite(b) {
    const idsH = [], idsL = [];
    let kh = 0, kl = 0;
    for (let i = 0; i < b.mats.length; i++) {
      if (b.hid && b.hid[i]) continue; // iš lauko nematomas vidaus daiktas
      if (b.far[i] && b.dropFar) continue;
      if (b.far[i] && b.lo) { b.lo.setMatrixAt(kl++, b.mats[i]); idsL.push(b.ids[i]); }
      else { b.hi.setMatrixAt(kh++, b.mats[i]); idsH.push(b.ids[i]); }
    }
    const fin = (m, ids, k) => {
      if (!m) return;
      m.count = k; m.visible = k > 0 && m.userData.viewVis !== false; // P: rodinio slėpimas („Be stogo“ aukštesni aukštai) nepanaikinamas LOD perrašymu
      m.userData.instIds = ids; m.userData.pick = { kind: 'item', id: ids[0] };
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    };
    fin(b.hi, idsH, kh); fin(b.lo, idsL, kl);
  }
  let OUTSIDE = false; // kamera už namo ribų (be „Be stogo“ pjūvio): vidaus daiktai toli nuo langų nepiešiami
  function lodUpdate(batches, c, force) {
    const LR = lodR(), R2 = LR * LR, H2 = (LR * 1.15) * (LR * 1.15);
    for (const b of batches) {
      let ch = !!force;
      if (b.anyInn) for (let i = 0; i < b.inn.length; i++) {
        // iš lauko: daiktai toli nuo langų – nepiešiami; smulkmenos (< 0,7 m) – toliau kaip 8 m; viskas – toliau kaip 30 m
        const q = b.pos[i], dx = q[0] - c.x, dz = q[2] - c.z, dd = dx * dx + dz * dz, f = b.inn[i];
        let hid = OUTSIDE && ((f & 1) || ((f & 2) && dd > 64) || dd > 900) ? 1 : 0;
        if (OUTSIDE && !hid && b.ng[i]) { let see = false; for (const g2 of b.ng[i]) if ((c.x * 100 - g2.x) * g2.nx + (c.z * 100 - g2.y) * g2.ny > 0) { see = true; break; } if (!see) hid = 1; } // langas žiūri į kitą pusę – daikto nematyti
        if (hid !== b.hid[i]) { b.hid[i] = hid; ch = true; }
      }
      if (b.geoL !== b.geo) for (let i = 0; i < b.pos.length; i++) {
        const q = b.pos[i], dx = q[0] - c.x, dy = (q[1] - c.y) * 1.5, dz = q[2] - c.z, d2 = dx * dx + dy * dy + dz * dz;
        const far = (OUTSIDE && b.indoor) || (b.far[i] ? d2 > R2 : d2 > H2); // iš lauko – visada paprastas (pigus) variantas
        if (far !== !!b.far[i]) { b.far[i] = far ? 1 : 0; ch = true; }
      }
      if (ch) lodWrite(b);
    }
  }
  /** Nematoma „zondinė“ plokštuma: kiekvieno kadro metu gauna kamerą ir pakoreguoja LOD bei šviestuvų halo (kai kamera pasislenka > 0,4 m). */
  /** Ar kamera (m) už visų vidaus patalpų (cm daugiakampiai) su 0,6 m atsarga. */
  function camOutside(c, indoor) {
    const x = c.x * 100, y = c.z * 100;
    for (const poly of indoor) {
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const a = poly[i], b2 = poly[j];
        if ((a[1] > y) !== (b2[1] > y) && x < ((b2[0] - a[0]) * (y - a[1])) / (b2[1] - a[1]) + a[0]) inside = !inside;
        const dx = b2[0] - a[0], dy = b2[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L)) : 0;
        if (Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy) < 60) return false;
      }
      if (inside) return false;
    }
    return true;
  }
  function lodProbe(batches, indoor, haloList) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3));
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; m.raycast = () => {};
    Object.assign(m.userData, { stage: 'furniture', part: 'lodProbe', disposable: true });
    const last = new T.Vector3(1e9, 1e9, 1e9); let lastStamp = '';
    m.onBeforeRender = (r, sc, cam) => {
      if (!cam || !cam.isPerspectiveCamera || cam.userData.noLod) return;
      const V = N.App && N.App.v3, cut = !!(V && V.cutaway && V.mode !== 'walk'), stamp = cut + '|' + (V && V.mode);
      if (haloList) { const on = ((V && V._night) || 0) > 0.03; for (const h2 of haloList) if (h2.visible !== on) h2.visible = on; } // dieną švytėjimo (halo) neįjungiame – sutaupomas piešimo kvietimas
      if (cam.position.distanceToSquared(last) < 0.16 && stamp === lastStamp) return;
      last.copy(cam.position); lastStamp = stamp;
      OUTSIDE = !cut && !!indoor && indoor.length > 0 && camOutside(cam.position, indoor);
      lodUpdate(batches, cam.position, false);
    };
    return m;
  }
  // —— kontaktinė pustamsė ir šviestuvų halo ——
  function shadowOk(def, it, w, d, h, flatRug) {
    if (flatRug || def.stairs || def.ceiling || def.outdoor || def.wall || it.z != null || def.z != null) return false;
    if (def.sym === 'thin' || h < 0.12 || w * d < 0.06) return false;
    return true;
  }
  let HALO_MAT = null;
  function haloMat() {
    if (HALO_MAT) return HALO_MAT;
    const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S;
    const x = cv.getContext('2d'), gr = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    gr.addColorStop(0, 'rgba(255,236,200,1)'); gr.addColorStop(0.18, 'rgba(255,214,150,0.55)'); gr.addColorStop(0.5, 'rgba(255,190,110,0.14)'); gr.addColorStop(1, 'rgba(255,170,90,0)');
    x.fillStyle = gr; x.fillRect(0, 0, S, S);
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    HALO_MAT = new T.SpriteMaterial({ map: tex, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
    HALO_MAT.userData.cached = true;
    return HALO_MAT;
  }
  /** Šviečiantys šviestuvas (stalinis / grindinis / pakabinamas / lubų) – švelnus švytėjimas aplink šviesos dalį; ryškumas – pagal naktį. */
  function haloOf(def, it, base, h, w, d) {
    const lk = def.lamp && def.lamp.kind, mdl = def.model || '';
    let k = null, yy = 0.5, sz = 0.5;
    if (/^(ceilingLight|pendant|ikPendant)$/.test(mdl) || lk === 'ceil') { k = 'ceil'; yy = 0.12; sz = Math.max(0.4, Math.min(0.9, Math.max(w, d) * 1.25)); }
    else if (/^(floorLamp|ikFloorLamp)$/.test(mdl) || lk === 'floor') { k = 'floor'; yy = 0.86; sz = 0.8; }
    else if (lk === 'table' || /lamp-table|tableLamp|ikTableLamp/i.test(mdl)) { k = 'table'; yy = 0.68; sz = 0.55; }
    else if (lk === 'wall') { k = 'wall'; yy = 0.5; sz = 0.5; }
    if (!k) return null;
    const hm = haloMat().clone(); hm.userData.cached = true;
    const sp = new T.Sprite(hm);
    sp.position.set(M(it.x), M(base) + (def.ceiling ? 0 : 0) + h * yy, M(it.y));
    sp.scale.set(sz * 1.25, sz * 1.25, 1);
    sp.renderOrder = 5;
    Object.assign(sp.userData, { stage: 'furniture', level: it.level || 0, part: 'lampHalo', haloK: k });
    sp.raycast = () => {}; // nepaimamas pelės
    sp.onBeforeRender = (r, sc, cam) => {
      const V = N.App && N.App.v3, n = (V && V._night) || 0, walk = V && V.mode === 'walk';
      const dd = cam && cam.position ? cam.position.distanceTo(sp.position) : 5;
      hm.opacity = Math.min(0.85, n * (walk ? 0.95 : 0.7)) * Math.max(0, Math.min(1, (dd - 0.4) / 1.2)); // arti kameros – blėsta (neapakina)
    };
    return sp;
  }

  /** Vieno daikto 3D modelis (be instancijavimo) – vilkimo 3D vaizde „vaiduokliui“. Kilmė – daikto centras ant grindų. */
  N.item3D = (it) => {
    const def = N.ITEMS[it.cat];
    if (!def || def.stairs) return null;
    const dims = N.itemDims(it);
    const w = M(dims.w), d = M(dims.d), h = M(dims.h);
    const col = it.color || (def.colors && def.colors[0][0]) || '#cccccc';
    const key = [it.cat, w.toFixed(3), d.toFixed(3), h.toFixed(3), col, '0.000', '', it.top || '', it.fx || '', it.pillows || '', it.fs || '', QL(), ''].join('|');
    let parts = ITEM_CACHE.get(key);
    if (!parts) {
      const tmp = new T.Group();
      try { runModel(def, tmp, w, d, h, col, def, it); } catch (e) { console.error('Baldas', it.cat, e); }
      parts = mergeByMaterial(tmp);
      ITEM_CACHE.set(key, parts);
    }
    const g = new T.Group();
    for (const pt of parts) g.add(new T.Mesh(pt.geo, pt.mat));
    g.userData.liftCm = def.ceiling ? null : it.z != null ? it.z : def.z || 0;
    return g;
  };

  /** Katalogo miniatiūra: daikto 3D modelis, nupieštas atskirame mažame WebGL kontekste (rezultatas laikomas atmintyje). */
  const THUMBS = new Map();
  let thumbR = null, thumbS = null, thumbC = null;
  N.itemThumb = (cat, color, px = 112) => {
    const def = N.ITEMS[cat];
    if (!def || def.stairs) return null;
    const col = color || (def.colors && def.colors[0][0]) || '#cccccc';
    const key = cat + '|' + col + '|' + px;
    if (THUMBS.has(key)) return THUMBS.get(key);
    let url = null;
    try {
      if (!thumbR) {
        const cv = document.createElement('canvas');
        thumbR = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
        thumbR.setPixelRatio(1);
        pbrHookRenderer(thumbR); // a-pbr.js: miniatiūros – su pilnomis tekstūromis
        thumbS = new T.Scene();
        thumbS.add(new T.HemisphereLight(0xffffff, 0x8a8478, 1.15));
        const dl = new T.DirectionalLight(0xffffff, 1.3); dl.position.set(3, 6, 4); thumbS.add(dl);
        thumbC = new T.PerspectiveCamera(30, 1, 0.01, 200);
      }
      thumbR.setSize(px, px, false);
      const w = M(def.w || 50), d = M(def.d || 50), h = M(def.h || 50);
      const g = new T.Group();
      runModel(def, g, w, d, h, col, def, { cat, color: col, fs: N.View3D && N.View3D.thumbFs });
      thumbS.add(g);
      const bb = new T.Box3().setFromObject(g);
      const ctr = bb.getCenter(new T.Vector3()), sz = bb.getSize(new T.Vector3());
      const r = Math.max(sz.x, sz.y, sz.z, 0.1);
      thumbC.position.set(ctr.x + r * 1.35, ctr.y + r * 1.05, ctr.z + r * 1.9);
      thumbC.lookAt(ctr);
      thumbR.render(thumbS, thumbC);
      url = thumbR.domElement.toDataURL('image/png');
      thumbS.remove(g);
      const shared = new Set(GEO.values());
      g.traverse((m) => { if (m.isMesh && m.geometry && !shared.has(m.geometry)) m.geometry.dispose(); });
    } catch (e) { url = null; }
    THUMBS.set(key, url);
    return url;
  };

  /** Modulis A: gyva konfigūratoriaus peržiūra – daiktas su SAVO matmenimis ir spalva (N.itemDims), tas pats modelis kaip plane ir 3D.
      Nekešuojama (parametrai keičiasi); grąžina PNG data URL arba null. */
  N.itemPreview = (it, px = 220) => {
    const def = it && N.ITEMS[it.cat];
    if (!def || def.stairs) return null;
    if (!N.itemThumb(it.cat, it.color, 16)) return null; // paruošia bendrą mažą WebGL kontekstą
    try {
      const col = it.color || (def.colors && def.colors[0][0]) || '#cccccc';
      const dm = N.itemDims(it);
      thumbR.setSize(px, Math.round(px * 0.7), false);
      thumbC.aspect = 1 / 0.7; thumbC.updateProjectionMatrix();
      const g = new T.Group();
      runModel(def, g, M(dm.w), M(dm.d), M(dm.h), col, def, it);
      thumbS.add(g);
      const bb = new T.Box3().setFromObject(g);
      const ctr = bb.getCenter(new T.Vector3()), sz = bb.getSize(new T.Vector3());
      const r = Math.max(sz.x * 0.8, sz.y, sz.z, 0.1);
      thumbC.position.set(ctr.x + r * 0.9, ctr.y + r * 0.75, ctr.z + r * 1.9);
      thumbC.lookAt(ctr);
      thumbR.render(thumbS, thumbC);
      const url = thumbR.domElement.toDataURL('image/png');
      thumbS.remove(g);
      thumbC.aspect = 1; thumbC.updateProjectionMatrix();
      const shared = new Set(GEO.values());
      g.traverse((m) => { if (m.isMesh && m.geometry && !shared.has(m.geometry)) m.geometry.dispose(); });
      return url;
    } catch (e) { console.warn('itemPreview', e); return null; }
  };

  /** Modulis A: konfigūratoriaus gyva 3D peržiūra, sukama pele (orbit). Vienas bendras WebGL kontekstas visam skydeliui:
      mount(host, it) – parodo daiktą (ankstesnio geometrija atlaisvinama), close() – atlaisvina viską (renderer.dispose, kontekstas).
      Piešiama tik pasikeitus vaizdui (be nuolatinio ciklo). state() – testams (geometrijų skaičius, ar aktyvus). */
  const VW = { R: null, S: null, C: null, G: null, host: null, yaw: 0.65, pitch: 0.32, dist: 1, drag: null };
  const vwDispose = (g) => { const shared = new Set(GEO.values()); g.traverse((m) => { if (m.isMesh && m.geometry && !shared.has(m.geometry)) m.geometry.dispose(); }); };
  function vwRender() {
    if (!VW.R || !VW.G) return;
    const bb = new T.Box3().setFromObject(VW.G);
    const ctr = bb.getCenter(new T.Vector3()), sz = bb.getSize(new T.Vector3());
    const R = Math.max(sz.x, sz.y, sz.z, 0.1) * 1.9 * VW.dist;
    VW.C.position.set(ctr.x + R * Math.sin(VW.yaw) * Math.cos(VW.pitch), ctr.y + R * Math.sin(VW.pitch), ctr.z + R * Math.cos(VW.yaw) * Math.cos(VW.pitch));
    VW.C.lookAt(ctr);
    VW.R.render(VW.S, VW.C);
  }
  N.itemViewer = {
    mount(host, it, px = 260) {
      const def = it && N.ITEMS[it.cat];
      if (!host || !def || def.stairs) return false;
      try {
        if (!VW.R) {
          const cv = document.createElement('canvas');
          cv.className = 'ma-viewer-cv';
          cv.style.cssText = 'display:block;width:100%;cursor:grab;touch-action:none;border-radius:8px';
          VW.R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
          VW.R.setPixelRatio(1);
          pbrHookRenderer(VW.R);
          VW.S = new T.Scene();
          VW.S.add(new T.HemisphereLight(0xffffff, 0x8a8478, 1.15));
          const dl = new T.DirectionalLight(0xffffff, 1.3); dl.position.set(3, 6, 4); VW.S.add(dl);
          VW.C = new T.PerspectiveCamera(30, 1 / 0.7, 0.01, 200);
          cv.addEventListener('pointerdown', (e) => { VW.drag = [e.clientX, e.clientY]; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* pointer capture nepalaikomas – sukimas veikia ir be jo */ } cv.style.cursor = 'grabbing'; });
          cv.addEventListener('pointermove', (e) => { if (!VW.drag) return; N.itemViewer.rotate(e.clientX - VW.drag[0], e.clientY - VW.drag[1]); VW.drag = [e.clientX, e.clientY]; });
          const up = () => { VW.drag = null; cv.style.cursor = 'grab'; };
          cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
          cv.addEventListener('wheel', (e) => { e.preventDefault(); VW.dist = Math.max(0.5, Math.min(2.5, VW.dist * (e.deltaY > 0 ? 1.1 : 0.9))); vwRender(); }, { passive: false });
        }
        if (VW.G) { VW.S.remove(VW.G); vwDispose(VW.G); VW.G = null; }
        const col = it.color || (def.colors && def.colors[0][0]) || '#cccccc';
        const dm = N.itemDims(it);
        const g = new T.Group();
        runModel(def, g, M(dm.w), M(dm.d), M(dm.h), col, def, it);
        VW.S.add(g); VW.G = g;
        VW.R.setSize(px, Math.round(px * 0.7), false);
        if (VW.R.domElement.parentNode !== host) host.appendChild(VW.R.domElement);
        VW.host = host;
        vwRender();
        return true;
      } catch (e) { console.warn('itemViewer', e); return false; }
    },
    rotate(dx, dy) { VW.yaw -= dx * 0.01; VW.pitch = Math.max(-0.05, Math.min(1.35, VW.pitch + dy * 0.01)); vwRender(); },
    close() {
      if (VW.G) { VW.S.remove(VW.G); vwDispose(VW.G); VW.G = null; }
      if (VW.R) { const cv = VW.R.domElement; VW.R.dispose(); if (VW.R.forceContextLoss) VW.R.forceContextLoss(); if (cv.parentNode) cv.parentNode.removeChild(cv); VW.R = null; VW.S = null; VW.C = null; }
      VW.host = null;
    },
    state: () => ({ active: !!VW.R, hasItem: !!VW.G, yaw: VW.yaw, pitch: VW.pitch, geometries: VW.R ? VW.R.info.memory.geometries : 0 }),
  };

  /** Durys stogo išėjimo paviljone. */
  function buildRoofDoors(ctx) {
    for (const rd of ctx.roofDoors) {
      const a = rd.pts[2], b = rd.pts[3];
      const grp = new T.Group();
      const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      grp.position.set(M(c[0]), rd.y0, M(c[1]) + 0.11);
      bxLocal(grp, plain('#2f3338'), -0.45, 0, -0.03, 0.45, 2.1, 0.03);
      bxLocal(grp, MATS.glass(), -0.35, 0.3, 0.031, 0.35, 1.9, 0.035);
      Object.assign(grp.userData, { stage: 'roof', level: rd.level, part: 'roof' });
      grp.traverse((m) => { if (m.isMesh) m.userData.disposable = true; });
      ctx.root.add(grp);
    }
  }

  /* ---- lapų kortelės (alpha lapai) medžiams – C1 ---- */
  function leafTex() {
    return cached('leafTex', () => {
      const S = 256, cv = document.createElement('canvas');
      cv.width = cv.height = S;
      const x = cv.getContext('2d'), R = rng(7);
      for (let i = 0; i < 46; i++) {
        const rr = Math.sqrt(R()) * 0.4, aa = R() * Math.PI * 2;
        const cx = S * (0.5 + Math.cos(aa) * rr), cy = S * (0.5 + Math.sin(aa) * rr), L = S * (0.07 + R() * 0.05), a = R() * Math.PI * 2;
        const v = Math.round(170 + R() * 85);
        x.save(); x.translate(cx, cy); x.rotate(a);
        x.fillStyle = `rgb(${v},${v},${Math.round(v * 0.92)})`;
        x.beginPath(); x.moveTo(-L, 0); x.quadraticCurveTo(0, -L * 0.75, L, 0); x.quadraticCurveTo(0, L * 0.75, -L, 0); x.fill();
        x.strokeStyle = `rgba(0,0,0,0.18)`; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-L * 0.9, 0); x.lineTo(L * 0.9, 0); x.stroke();
        x.restore();
      }
      const t = new T.CanvasTexture(cv);
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    });
  }
  function leafSmooth(c) {
    return cached('leafS|' + c, () => new T.MeshStandardMaterial({ color: c, roughness: 0.85 }));
  }
  function leafCardMat(c, needle) {
    return cached('leafCard|' + c + (needle ? '|n' : ''), () => new T.MeshStandardMaterial({ color: c, map: needle ? needleTex() : leafTex(), alphaTest: 0.5, side: T.DoubleSide, roughness: 0.8 }));
  }
  /** n kortelių elipsoido (rx, ry) paviršiuje aplink (cx, cy, cz); viena geometrija – pigu piešti. */
  function leafCards(R, cx, cy, cz, rx, ry, size, n, col, needle) {
    return leafCardsAt(R, n, size, col, needle, (v, nn) => {
      const u = R() * 2 - 1, ph = R() * Math.PI * 2, yN = u * 0.85 + 0.1, rr = Math.sqrt(Math.max(0, 1 - yN * yN));
      // netaisyklingas (gumbuotas) lajos kontūras
      const k = (0.9 + R() * 0.24) * (1 + 0.16 * Math.sin(ph * 3 + rx * 7) * Math.cos(yN * 4 + ry * 5) + 0.08 * Math.sin(ph * 5 + yN * 3));
      nn.set(Math.cos(ph) * rr, yN, Math.sin(ph) * rr).normalize();
      v.set(cx + nn.x * rx * k, cy + nn.y * ry * k, cz + nn.z * rx * k);
    });
  }
  /** Kūgio (spygliuočio) paviršiuje: pagrindo spindulys r0 aukštyje y0, viršūnė aukštyje y1. */
  function coneCards(R, y0, y1, r0, size, n, col) {
    return leafCardsAt(R, n, size, col, true, (v, nn) => {
      const t = Math.pow(R(), 0.8), ph = R() * Math.PI * 2, y = y0 + (y1 - y0) * t;
      const rr = r0 * (1 - t) * (0.85 + R() * 0.3) * (1 + 0.12 * Math.sin(ph * 4 + t * 9));
      nn.set(Math.cos(ph), r0 / (y1 - y0), Math.sin(ph)).normalize();
      v.set(Math.cos(ph) * rr, y, Math.sin(ph) * rr);
    });
  }
  function leafCardsAt(R, n, size, col, needle, place) {
    const pos = [], nor = [], uv = [], idx = [];
    const v = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), nn = new T.Vector3();
    for (let i = 0; i < n; i++) {
      place(v, nn);
      // kortelė pasukta atsitiktinai, bet maždaug statmenai paviršiaus normalei
      a.set(R() - 0.5, R() - 0.5, R() - 0.5).cross(nn).normalize();
      b.copy(nn).cross(a).normalize();
      const s = size * (0.75 + R() * 0.5), o = pos.length / 3;
      for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        pos.push(v.x + (a.x * p + b.x * q) * s * 0.5, v.y + (a.y * p + b.y * q) * s * 0.5, v.z + (a.z * p + b.z * q) * s * 0.5);
        // normalė – į išorę nuo lajos centro (minkštas apšvietimas kaip tikros lajos)
        nor.push(nn.x, nn.y, nn.z);
        uv.push((p + 1) / 2, (q + 1) / 2);
      }
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    const gg = new T.BufferGeometry();
    gg.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    gg.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    gg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    gg.setIndex(idx);
    const m = new T.Mesh(gg, leafCardMat(col, needle));
    m.castShadow = true;
    return m;
  }
  function needleTex() {
    return cached('needleTex', () => {
      const S = 256, cv = document.createElement('canvas');
      cv.width = cv.height = S;
      const x = cv.getContext('2d'), R = rng(11);
      x.lineCap = 'round';
      // šakelės su trumpais spygliais / žvynais
      for (let i = 0; i < 26; i++) {
        const cx = S * (0.18 + R() * 0.64), cy = S * (0.18 + R() * 0.64), a = R() * Math.PI * 2, L = S * (0.2 + R() * 0.16);
        const dx = Math.cos(a), dy = Math.sin(a);
        const v = Math.round(160 + R() * 95);
        x.strokeStyle = `rgb(${v},${v},${Math.round(v * 0.9)})`;
        x.lineWidth = 3.2; x.beginPath(); x.moveTo(cx - dx * L / 2, cy - dy * L / 2); x.lineTo(cx + dx * L / 2, cy + dy * L / 2); x.stroke();
        x.lineWidth = 2.6;
        for (let k = 0; k < 26; k++) {
          const t = k / 21 - 0.5, px = cx + dx * L * t, py = cy + dy * L * t, sd = k % 2 ? 1 : -1, nl = S * (0.045 + R() * 0.035) * (1.1 - Math.abs(t));
          x.beginPath(); x.moveTo(px, py); x.lineTo(px + (-dy * sd + dx * 0.5) * nl, py + (dx * sd + dy * 0.5) * nl); x.stroke();
        }
      }
      const t = new T.CanvasTexture(cv);
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    });
  }
