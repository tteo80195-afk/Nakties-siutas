  /* ================= Interjero katalogo konstruktoriai (N.IK, app/js/interjeras-*.js) =================
     Parametriniai baldų, šviestuvų ir dekoracijų modeliai: tas pats konstruktorius – daug variantų (stilius, matmenys, spalva).
     Parametrai – def.ik.p (iš tipo stiliaus arba tikros prekės pavadinimo / medžiagos); matmenys w × d × h metrais, priekis +z, siena −z.
     Lubiniai šviestuvai: grupės viršus liečia lubas, apačia – žemiausias taškas. Šviečiančios dalys – MATS.glow / cached(emissive), todėl naktį jas ryškina e-view.js.
     Visas atsitiktinumas – rng(hashStr(id)); to paties ID modelis visada vienodas. */
  const ikHex = (c, k) => { const [r, g, b] = hexToRgb(c); const f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return '#' + [f(r), f(g), f(b)].map((v) => v.toString(16).padStart(2, '0')).join(''); };
  const ikMix = (a, b, t) => { const A = hexToRgb(a), B = hexToRgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  /** Spalvinė temperatūra (K) → šviesos spalva (hex), T. Helland aproksimacija. */
  function ikKelvin(K) {
    const t = Math.max(1000, Math.min(12000, K || 3000)) / 100, cl = (v) => Math.max(0, Math.min(255, Math.round(v)));
    const r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592);
    const g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492);
    const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
    return '#' + [cl(r), cl(g), cl(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
  }
  const ikLamp = (def) => (def && def.lamp) || {};
  /** Šviečianti medžiaga pagal K; difuzorius (pusiau permatomas) – švelnesnis. */
  const ikGlow = (def, soft) => { const col = ikMix(ikKelvin(ikLamp(def).K || 3000), '#ffffff', soft ? 0.35 : 0.15); return MATS.glow(col); };
  /** Audinio / popieriaus gaubtas, pro kurį prašviečia šviesa (spalva c). */
  const ikShadeMat = (c, def) => cached('ikshade|' + c + '|' + (ikLamp(def).K || 3000) + '|' + TIER, () => new T.MeshStandardMaterial({ color: c, roughness: TIER === 'prem' ? 0.7 : TIER === 'eco' ? 1 : 0.92, side: T.DoubleSide, emissive: ikMix(ikKelvin(ikLamp(def).K || 3000), c, 0.55), emissiveIntensity: 0.38 }));
  const ikOpal = (def) => cached('ikopal|' + (ikLamp(def).K || 3000) + '|' + TIER, () => new T.MeshStandardMaterial({ color: '#f6f1e6', roughness: TIER === 'prem' ? 0.08 : TIER === 'eco' ? 0.55 : 0.3, emissive: ikMix(ikKelvin(ikLamp(def).K || 3000), '#ffffff', 0.4), emissiveIntensity: 0.75 }));
  const ikNeutral = (c) => { const [r, g, b] = hexToRgb(c); return Math.max(r, g, b) - Math.min(r, g, b) < 28; };
  // kainos lygis (TIER): pigus – matinis dažytas, premium – poliruotas metalas (pilkos / juodos detalės lieka, šviesios neutralios – žalvaris)
  const ikBody = (c, o) => TIER === 'prem' ? plain(ikNeutral(c) && lum(c) > 0.35 ? '#bd9a52' : c, Object.assign({ roughness: 0.2, metalness: 1 }, o || {}))
    : TIER === 'eco' ? plain(c, Object.assign({ roughness: 0.68, metalness: 0.05 }, o || {}))
    : plain(c, Object.assign({ roughness: 0.38, metalness: lum(c) > 0.5 && lum(c) < 0.8 ? 0.55 : 0.25 }, o || {}));
  /** Sukamasis paviršius pagal profilį [[spindulys, y], …]; profilis cache'inamas pagal rakto tekstą. */
  function ikLathe(g, m, pts, x, y, z, seg) {
    const k = 'ikl|' + (seg || 40) + '|' + pts.map((p) => p[0].toFixed(3) + ',' + p[1].toFixed(3)).join(';');
    if (!GEO.has(k)) GEO.set(k, new T.LatheGeometry(pts.map(([r, yy]) => new T.Vector2(Math.max(r, 0.0005), yy)), seg || 40));
    const o = new T.Mesh(GEO.get(k), m); o.position.set(x || 0, y || 0, z || 0); g.add(o); return o;
  }
  function ikTube(g, m, pts, r, seg) { // vamzdis per taškus (glotni kreivė)
    const cv = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2])));
    const o = new T.Mesh(new T.TubeGeometry(cv, seg || 24, r, 8, false), m); g.add(o); return o;
  }
  function ikRod(g, m, a, b, r, seg) { // strypas tarp dviejų taškų
    const va = new T.Vector3(a[0], a[1], a[2]), vb = new T.Vector3(b[0], b[1], b[2]), len = va.distanceTo(vb);
    const o = new T.Mesh(cylGeo(r, r, Math.max(len, 1e-3), seg || 8), m); o.position.copy(va).add(vb).multiplyScalar(0.5);
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), vb.clone().sub(va).normalize()); g.add(o); return o;
  }
  function ikTorus(g, m, x, y, z, R, r, rotX) {
    const o = new T.Mesh(new T.TorusGeometry(R, r, 8, 40), m); o.position.set(x, y, z); o.rotation.x = rotX == null ? Math.PI / 2 : rotX; g.add(o); return o;
  }
  const ikP = (def, k, dv) => (def && def.ik && def.ik.p && def.ik.p[k] != null ? def.ik.p[k] : dv);

  /* ================= Kambariniai augalai lapų kortelėmis (vietoj briauniuotų burbulų) =================
     Kiekvienas lapas – lenkta kortelė su gyslų tekstūra (map + normalMap), lapai sujungiami į vieną tinklelį pagal spalvą.
     Rūšys: fikusas, kaučiukmedis, monstera, sansevjera, palmė, papartis, alyvmedis, orchidėja; vazonas su žeme ir lėkšte. */
  const LEAF_KINDS = ['ficus', 'rubber', 'monstera', 'snake', 'palm', 'fern', 'olive', 'orchid'];
  const leafGeoOf = (kind) => {
    const key = 'leafcard|' + kind;
    if (GEO.has(key)) return GEO.get(key);
    const S = { ficus: [8, (t) => Math.sin(Math.PI * Math.pow(t, 0.8)) * 0.95, 0.35, 0.5], rubber: [8, (t) => Math.sin(Math.PI * Math.pow(t, 0.65)), 0.3, 0.35], olive: [6, (t) => 0.8 * Math.sin(Math.PI * Math.pow(t, 0.9)), 0.25, 0.3],
      monstera: [14, null, 0.4, 0.55], snake: [8, (t) => (t < 0.88 ? 1 : (1 - t) / 0.12), 0.1, 0.05], palm: [4, (t) => Math.sin(Math.PI * Math.pow(t, 0.9)) * 0.9, 0.2, 0.4], fern: [4, (t) => Math.sin(Math.PI * Math.pow(t, 0.8)) * 0.9, 0.2, 0.3], orchid: [6, (t) => Math.pow(Math.sin(Math.PI * t), 0.55), 0.5, 0.3] }[kind];
    const rows = S[0], prof = S[1] || ((t) => { const b = Math.sin(Math.PI * Math.pow(t, 0.7)), i = Math.round(t * rows); return t > 0.12 && t < 0.97 && i % 2 ? b * 0.42 : b; }), fold = S[2], curl = S[3];
    const P = [], U = [], I = [];
    for (let i = 0; i <= rows; i++) { const t = i / rows, pw = prof(t) * 0.5; for (let j = -1; j <= 1; j++) { P.push(j * pw, t, fold * Math.abs(j) * pw - curl * t * t * 0.5); U.push((j + 1) / 2, t); } }
    for (let i = 0; i < rows; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j, b = a + 1, c = a + 3, d = a + 4; I.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    GEO.set(key, g); return g; // ilgis ir plotis – per mastelį (x = plotis, y = ilgis)
  };
  const leafMatOf = (kind, col) => cached('leafmat|' + kind + '|' + col, () => {
    const hc = furnCanvas(64, 128, (x, w, h) => { x.fillStyle = '#7f7f7f'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffffff'; x.lineWidth = 3; x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.stroke(); x.lineWidth = 1.4; x.strokeStyle = '#dcdcdc'; const nv = kind === 'snake' ? 0 : kind === 'palm' || kind === 'fern' ? 0 : 7; for (let i = 0; i < nv; i++) { const y = h * (0.12 + i * 0.12); for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(w / 2, y); x.quadraticCurveTo(w / 2 + sd * w * 0.25, y - h * 0.03, w / 2 + sd * w * 0.46, y - h * 0.1); x.stroke(); } } if (kind === 'snake') { x.strokeStyle = '#bbb'; x.lineWidth = 1; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(w * (0.15 + i * 0.14), 0); x.lineTo(w * (0.15 + i * 0.14) + 2, h); x.stroke(); } } });
    const cc = furnCanvas(64, 128, (x, w, h) => { const g1 = x.createLinearGradient(0, 0, w, 0); const mid = col, edge = kind === 'snake' ? '#c9c04a' : ikDark(col, 0.72); g1.addColorStop(0, edge); g1.addColorStop(kind === 'snake' ? 0.12 : 0.3, col); g1.addColorStop(0.5, kind === 'snake' ? col : ikMix(col, '#ffffff', 0.12)); g1.addColorStop(kind === 'snake' ? 0.88 : 0.7, col); g1.addColorStop(1, edge); x.fillStyle = g1; x.fillRect(0, 0, w, h); x.globalAlpha = 0.18; x.drawImage(hc, 0, 0); x.globalAlpha = 1; if (kind === 'snake') { x.fillStyle = 'rgba(20,40,20,0.22)'; for (let i = 0; i < 14; i++) x.fillRect(w * 0.18, h * (i / 14), w * 0.64, 3); } });
    const m = new T.MeshStandardMaterial({ color: '#ffffff', roughness: kind === 'ficus' || kind === 'rubber' ? 0.38 : 0.62, side: T.DoubleSide, map: furnTex(cc, true) });
    if (QL() !== 'low') { m.normalMap = furnTex(furnNormalCanvas(hc, 3.5), false); m.normalScale = new T.Vector2(0.55, 0.55); }
    return m;
  });
  const leafBatches = () => {
    const bs = new Map(), m = new T.Matrix4(), nm = new T.Matrix3(), v = new T.Vector3(), Y = new T.Vector3(0, 1, 0), q = new T.Quaternion(), qr = new T.Quaternion(), dv = new T.Vector3();
    return {
      /** Lapas: pagrindas, kryptis, ilgis, plotis, riedėjimas (apie ašį), spalva. */
      leaf(kind, col, base, dir, len, wid, roll) {
        const key = kind + '|' + col; let B = bs.get(key); if (!B) { B = { kind, col, P: [], N: [], U: [], I: [], off: 0 }; bs.set(key, B); }
        const geo = leafGeoOf(kind); dv.set(dir[0], dir[1], dir[2]).normalize(); q.setFromUnitVectors(Y, dv); qr.setFromAxisAngle(Y, roll || 0); q.multiply(qr);
        m.compose(new T.Vector3(base[0], base[1], base[2]), q, new T.Vector3(wid, len, len)); nm.getNormalMatrix(m);
        const pa = geo.attributes.position, na = geo.attributes.normal, ua = geo.attributes.uv;
        for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(m); B.P.push(v.x, v.y, v.z); v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); B.N.push(v.x, v.y, v.z); B.U.push(ua.getX(i), ua.getY(i)); }
        const ia = geo.index.array; for (let i = 0; i < ia.length; i++) B.I.push(ia[i] + B.off); B.off += pa.count;
      },
      flush(g) { for (const B of bs.values()) { if (!B.P.length) continue; const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(B.P, 3)); bg.setAttribute('normal', new T.Float32BufferAttribute(B.N, 3)); bg.setAttribute('uv', new T.Float32BufferAttribute(B.U, 2)); bg.setIndex(B.I); const o = new T.Mesh(bg, leafMatOf(B.kind, B.col)); o.castShadow = QL() !== 'low'; g.add(o); } },
    };
  };
  /** Vazonas su žeme, mulčiu ir lėkšte (pagal augalo dydį). Grąžina vazono aukštį. */
  const plantPot = (g, pr, ph, c, kind) => {
    const R = rng(hashStr('pot' + kind + c)), cer = kind === 'snake' || kind === 'olive' ? plain(c, { roughness: 0.55 }) : plain(c, { roughness: 0.28 });
    ikLathe(g, cer, [[pr * 0.66, 0.012], [pr * 0.98, ph * 0.22], [pr * 1.1, ph * 0.72], [pr * 1.12, ph * 0.96], [pr * 1.05, ph], [pr * 0.96, ph - 0.012]], 0, 0.014, 0, 40);
    cy(g, plain(ikDark(c, 0.8), { roughness: 0.5 }), 0, 0, 0, pr * 0.95, 0.016, pr * 0.95, 28); // lėkštė
    cy(g, MATS.soil(), 0, ph - 0.05, 0, pr * 0.97, 0.045, pr * 0.97, 28);
    if (QL() !== 'low') for (let i = 0; i < (QL() === 'high' ? 26 : 12); i++) { const a = R() * 6.28, r = pr * 0.85 * Math.sqrt(R()); sph(g, plain(['#8a7a68', '#6b5d4e', '#a09282'][i % 3], { roughness: 0.95 }), Math.cos(a) * r, ph - 0.004, Math.sin(a) * r, 0.012 + R() * 0.008); }
  };
  /** Augalo rūšis: lapų kortelės + stiebai. h – bendras aukštis (m), w – skersmuo. */
  const plantSpecies = (g, kind, w, h, c, seed) => {
    const R = rng(hashStr('pl' + kind + seed)), pr = Math.max(0.08, Math.min(w, 0.6) * 0.3), ph = Math.min(0.38, Math.max(0.16, h * 0.26)), B = leafBatches(), hq = QL() === 'high' ? 1 : QL() === 'medium' ? 0.7 : 0.45, stem = plain('#4a6a38', { roughness: 0.85 }), bark = plain('#5a4330', { roughness: 1 });
    plantPot(g, pr, ph, c, kind);
    const GR = ['#3e6b2c', '#4f7f35', '#5a8c3a', '#2f5a28'], top = h - ph, spread = Math.max(0.18, w * 0.5);
    const dirOut = (a, el) => [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)];
    if (kind === 'ficus' || kind === 'rubber') {
      const rub = kind === 'rubber', col = (i) => (rub ? ['#243d24', '#2f4a2c', '#4a2f2f'][i % 3] : GR[i % 4]), n = Math.round((rub ? 20 : 26) * hq) + 6;
      ikTube(g, bark, [[0, ph - 0.02, 0], [0.01, ph + top * 0.4, 0.0], [-0.01, ph + top * 0.75, 0.01]], rub ? 0.014 : 0.016, 10);
      for (let i = 0; i < n; i++) { const t = i / n, y = ph + top * (0.28 + 0.7 * t), a = i * 2.4 + R() * 0.5, L = (rub ? 0.24 : 0.26) * (0.8 + R() * 0.4) * Math.max(0.55, h / 1.3) * (1.15 - 0.45 * t); B.leaf(rub ? 'rubber' : 'ficus', col(i), [Math.cos(a) * 0.015, y, Math.sin(a) * 0.015], dirOut(a, 0.25 + R() * 0.6 - 0.35 * t), L, L * (rub ? 0.62 : 0.78), R() * 6.28); }
    } else if (kind === 'olive') {
      ikTube(g, plain('#6b5a47', { roughness: 1 }), [[0, ph - 0.02, 0], [0.03, ph + top * 0.35, -0.02], [-0.03, ph + top * 0.65, 0.03]], 0.018, 10);
      const n = Math.round(60 * hq) + 14; for (let i = 0; i < n; i++) { const t = R(), y = ph + top * (0.38 + 0.6 * t), rad = spread * Math.sqrt(R()) * (0.35 + 0.65 * Math.sin(t * Math.PI)), a = R() * 6.28; B.leaf('olive', ['#7d8f6b', '#8da079', '#6f8160'][i % 3], [Math.cos(a) * rad * 0.4, y, Math.sin(a) * rad * 0.4], dirOut(a, 0.2 + R() * 0.9), 0.11 + R() * 0.05, 0.022, R() * 6.28); }
    } else if (kind === 'monstera') {
      const n = Math.round(9 * hq) + 3; for (let i = 0; i < n; i++) { const a = i * 2.4 + R(), reach = spread * (0.3 + R() * 0.7), ty = ph + top * (0.35 + R() * 0.55), tip = [Math.cos(a) * reach, ty, Math.sin(a) * reach], L = 0.24 + R() * 0.12; ikTube(g, stem, [[Math.cos(a) * 0.02, ph - 0.02, Math.sin(a) * 0.02], [Math.cos(a) * reach * 0.35, ph + (ty - ph) * 0.6, Math.sin(a) * reach * 0.35], tip], 0.006, 6); B.leaf('monstera', GR[i % 4], tip, dirOut(a, 0.5 + R() * 0.5), L * Math.max(0.7, h / 1.1), L * 0.9 * Math.max(0.7, h / 1.1), R() * 1.2 - 0.6); }
    } else if (kind === 'snake') {
      const n = Math.round(10 * hq) + 4; for (let i = 0; i < n; i++) { const a = i * 2.4 + R(), r0 = pr * 0.45 * Math.sqrt(R()), hh = top * (0.55 + R() * 0.45); B.leaf('snake', i % 3 ? '#3d6b3a' : '#4d7a3c', [Math.cos(a) * r0, ph - 0.02, Math.sin(a) * r0], dirOut(a, 1.2 + R() * 0.35), hh, 0.09 + R() * 0.03, R() * 6.28); }
    } else if (kind === 'palm') {
      ikTube(g, plain('#6b5640', { roughness: 1 }), [[0, ph - 0.02, 0], [0.02, ph + top * 0.45, 0.01], [0.0, ph + top * 0.8, 0]], 0.018, 8);
      const nf = Math.round(7 * hq) + 3, np = Math.round(10 * hq) + 4; for (let i = 0; i < nf; i++) { const a = i * 2.4, L = Math.min(top * 0.55, spread * 1.5), base = [0, ph + top * 0.8, 0], col = GR[i % 4];
        const pts = []; for (let k = 0; k <= 6; k++) { const t = k / 6; pts.push([Math.cos(a) * L * t * 0.9, base[1] + Math.sin(t * 1.7) * L * 0.5 - t * t * L * 0.6, Math.sin(a) * L * t * 0.9]); } ikTube(g, stem, pts, 0.005, 6);
        for (let k = 2; k <= np; k++) { const t = k / (np + 1), q = pts[Math.min(6, Math.round(t * 6))], lenL = 0.16 * (1 - Math.abs(t - 0.5) * 0.9) * Math.max(0.7, h / 1.2); for (const sd of [-1, 1]) B.leaf('palm', col, q, [Math.cos(a + sd * 1.15), -0.25 - t * 0.2, Math.sin(a + sd * 1.15)], lenL, 0.035, 0); } }
    } else if (kind === 'fern') {
      const nf = Math.round(12 * hq) + 4; for (let i = 0; i < nf; i++) { const a = i * 2.4 + R() * 0.4, L = spread * (0.9 + R() * 0.5), col = ['#4f8a3c', '#5a9a44', '#3f7a32'][i % 3], pts = []; for (let k = 0; k <= 5; k++) { const t = k / 5; pts.push([Math.cos(a) * L * t, ph + top * 0.15 + Math.sin(t * 2.6) * L * 0.55 - t * t * L * 0.3, Math.sin(a) * L * t]); } ikTube(g, stem, pts, 0.003, 4);
        const np = Math.round(9 * hq) + 3; for (let k = 1; k <= np; k++) { const t = k / (np + 1), q = pts[Math.min(5, Math.round(t * 5))], ll = 0.07 * (1 - t * 0.55) * Math.max(0.8, h / 0.8); for (const sd of [-1, 1]) B.leaf('fern', col, q, [Math.cos(a + sd * 1.4), -0.1 - t * 0.2, Math.sin(a + sd * 1.4)], ll, 0.03, 0); } }
    } else if (kind === 'xmas') { // Kalėdų eglutė: kūgio pakopos, žaisliukai, girlianda, žvaigždė
      const tiers = Math.round(6 * hq) + 3, gm = plain('#2f5a28', { roughness: 0.95 }), colr = ['#c0282d', '#d9b26a', '#e9e6df', '#2f6bd8'];
      cy(g, bark, 0, ph, 0, 0.02, top, 0.02, 8);
      for (let i = 0; i < tiers; i++) { const t = i / tiers, r0 = spread * (1 - t * 0.9) * 1.02, hh = top / tiers * 1.5; const cone = new T.Mesh(new T.ConeGeometry(r0, hh, 18, 1), gm); cone.position.y = ph + top * (t * 0.88) + hh / 2; g.add(cone); const rim = new T.Mesh(new T.TorusGeometry(r0 * 0.92, 0.012, 5, 22), plain('#d9b26a', { roughness: 0.4, metalness: 0.8 })); rim.rotation.x = Math.PI / 2; rim.position.y = ph + top * (t * 0.88) + 0.03; if (i % 2 === 0) g.add(rim); const nb = 3 + Math.floor(R() * 3); for (let k = 0; k < nb; k++) { const a = R() * 6.28, rr = r0 * (0.55 + R() * 0.4); sph(g, plain(colr[Math.floor(R() * 4)], { roughness: 0.2, metalness: 0.5 }), Math.cos(a) * rr, ph + top * (t * 0.88) + hh * 0.22, Math.sin(a) * rr, 0.02 + R() * 0.012); } }
      const st = sph(g, MATS.glow('#ffd860'), 0, ph + top + 0.04, 0, 0.04, 1, 1, 0.3, 1); st.castShadow = false; for (let k = 0; k < 14; k++) { const a = k * 0.9, t = k / 14, rr = spread * (1 - t) * 0.8; sph(g, MATS.glow('#fff1c0'), Math.cos(a) * rr, ph + top * (0.15 + 0.7 * t), Math.sin(a) * rr, 0.008); }
      bx(g, plain('#c0282d', { roughness: 0.9 }), -0.1, ph - 0.04, -0.1, 0.1, ph + 0.05, 0.1);
    } else { // orchidėja
      const n = 5; B.leaf('orchid', '#3e6b2c', [0.02, ph - 0.02, 0], dirOut(0.3, 0.45), 0.2, 0.05, 0); B.leaf('orchid', '#4f7f35', [-0.02, ph - 0.02, 0], dirOut(3.4, 0.45), 0.19, 0.05, 0);
      ikTube(g, plain('#6b8a4a', { roughness: 0.9 }), [[0, ph - 0.01, 0], [0.03, ph + top * 0.5, 0.02], [0.08, ph + top * 0.9, 0.02], [0.16, ph + top * 0.96, 0.02]], 0.004, 6);
      for (let i = 0; i < n; i++) { const t = i / n, bp = [0.04 + t * 0.12, ph + top * (0.62 + 0.35 * t) + (i % 2) * 0.01, 0.02]; for (let k = 0; k < 5; k++) B.leaf('orchid', i % 2 ? '#f4e9f0' : '#e8a8c8', bp, dirOut((k / 5) * 6.28, 0.6 + (k % 2) * 0.25), 0.045, 0.035, 0); sph(g, plain('#f0d040', { roughness: 0.6 }), bp[0], bp[1] + 0.004, bp[2], 0.008); }
    }
    B.flush(g);
  };

  Object.assign(FURN, {
    /* ---------- LUBINIAI ---------- */
    ikCeilingLight: (g, w, d, h, c, def) => {
      const shape = ikP(def, 'shape', 'disc'), R = Math.max(0.05, Math.min(w, d) / 2), body = ikBody(c), gl = ikGlow(def, true), op = ikOpal(def);
      const H = Math.max(0.02, Math.min(h, 0.22));
      if (shape === 'disc') {
        cy(g, body, 0, H - 0.018, 0, R, 0.018, R, 48); // lubų plokštė
        cy(g, op, 0, H * 0.28, 0, R * 0.93, H * 0.72 - 0.018, R * 0.9, 48);
        cy(g, gl, 0, H * 0.28 - 0.003, 0, R * 0.86, 0.003, R * 0.86, 48);
        ikTorus(g, body, 0, H * 0.28, 0, R * 0.935, 0.007, Math.PI / 2);
      } else if (shape === 'square') {
        const s = R;
        rb(g, body, -s, H - 0.02, -s, s, H, s, 0.01);
        rb(g, op, -s * 0.95, H * 0.3, -s * 0.95, s * 0.95, H - 0.02, s * 0.95, 0.012);
        bx(g, gl, -s * 0.88, H * 0.3 - 0.003, -s * 0.88, s * 0.88, H * 0.3, s * 0.88);
      } else if (shape === 'drum') {
        const Hd = Math.max(H, 0.14);
        cy(g, body, 0, Hd - 0.015, 0, R * 0.55, 0.015, R * 0.55, 32);
        const sh = ikShadeMat(c === '#2b2b2c' ? '#f2eee4' : c, def);
        cy(g, sh, 0, 0.02, 0, R, Hd - 0.035, R, 56);
        cy(g, gl, 0, 0.017, 0, R * 0.95, 0.003, R * 0.95, 56);
        ikTorus(g, body, 0, 0.02, 0, R, 0.004); ikTorus(g, body, 0, Hd - 0.015, 0, R, 0.004);
      } else if (shape === 'dome') {
        const Hd = Math.max(H, R * 0.62);
        cy(g, body, 0, Hd - 0.012, 0, R * 0.5, 0.012, R * 0.5, 32);
        ikLathe(g, op, [[R, 0.0], [R * 0.97, Hd * 0.22], [R * 0.82, Hd * 0.55], [R * 0.48, Hd * 0.85], [0.012, Hd - 0.012]], 0, 0, 0, 56);
      } else if (shape === 'ring') {
        ikTorus(g, gl, 0, H * 0.4, 0, R * 0.78, Math.max(0.012, R * 0.07), Math.PI / 2);
        cy(g, body, 0, H - 0.012, 0, R * 0.2, 0.012, R * 0.2, 24);
        for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; bx(g, body, Math.cos(a) * R * 0.38 - 0.003, H * 0.4, Math.sin(a) * R * 0.38 - 0.003, Math.cos(a) * R * 0.38 + 0.003, H - 0.012, Math.sin(a) * R * 0.38 + 0.003); }
      } else if (shape === 'panel') {
        rb(g, body, -R, 0, -R * 0.7, R, 0.025, R * 0.7, 0.004);
        bx(g, gl, -R * 0.95, -0.002, -R * 0.65, R * 0.95, 0.002, R * 0.65);
      } else { // cluster – trys spotai ant plokštės
        const ph = 0.018;
        rb(g, body, -R, H - ph, -R * 0.35, R, H, R * 0.35, 0.008);
        for (let i = -1; i <= 1; i++) {
          const o = new T.Group(); o.position.set(i * R * 0.62, H - ph, 0); o.rotation.z = -i * 0.22; g.add(o);
          cy(o, body, 0, -0.07, 0, 0.026, 0.07, 0.022, 20); cy(o, gl, 0, -0.072, 0, 0.02, 0.003, 0.02, 20);
        }
      }
    },
    ikRecessed: (g, w, d, h, c, def) => {
      const shape = ikP(def, 'shape', 'round'), R = Math.max(0.025, Math.min(w, d) / 2), body = ikBody(c, { roughness: 0.3 }), gl = ikGlow(def, false), top = Math.max(0.012, Math.min(h, 0.06));
      if (shape === 'square') { rb(g, body, -R, top - 0.008, -R, R, top, R, 0.003); bx(g, MATS.black(), -R * 0.72, top - 0.011, -R * 0.72, R * 0.72, top - 0.008, R * 0.72); bx(g, gl, -R * 0.55, top - 0.014, -R * 0.55, R * 0.55, top - 0.011, R * 0.55); return; }
      if (shape === 'trimless') { cy(g, plain('#f2f2ef', { roughness: 0.8 }), 0, top - 0.004, 0, R * 1.0, 0.004, R * 1.0, 40); cy(g, gl, 0, top - 0.007, 0, R * 0.62, 0.003, R * 0.62, 32); return; }
      cy(g, body, 0, top - 0.008, 0, R, 0.008, R, 40);
      if (shape === 'deep') { cy(g, MATS.black(), 0, top - 0.03, 0, R * 0.72, 0.022, R * 0.78, 32); cy(g, gl, 0, top - 0.034, 0, R * 0.5, 0.003, R * 0.5, 28); return; }
      if (shape === 'gimbal') { const o = new T.Group(); o.position.set(0, top - 0.008, 0); o.rotation.set(0.26, 0, 0); g.add(o); cy(o, MATS.black(), 0, -0.03, 0, R * 0.66, 0.03, R * 0.66, 28); cy(o, gl, 0, -0.032, 0, R * 0.5, 0.003, R * 0.5, 24); return; }
      cy(g, MATS.black(), 0, top - 0.02, 0, R * 0.78, 0.012, R * 0.82, 32); cy(g, gl, 0, top - 0.024, 0, R * 0.58, 0.003, R * 0.58, 28);
    },
    ikTrack: (g, w, d, h, c, def) => {
      const n = ikP(def, 'n', 3), mix = ikP(def, 'mix', 0), body = ikBody(c, { roughness: 0.35 }), gl = ikGlow(def, false), H = Math.max(0.1, h), L = Math.max(0.4, w);
      bx(g, body, -L / 2, H - 0.022, -0.016, L / 2, H, 0.016); bx(g, MATS.black(), -L / 2 + 0.01, H - 0.024, -0.006, L / 2 - 0.01, H - 0.022, 0.006);
      for (let i = 0; i < n; i++) {
        const x = -L / 2 + (L * (i + 0.5)) / n, o = new T.Group(); o.position.set(x, H - 0.024, 0); o.rotation.set(0.35 + (i % 2) * 0.12, 0, (i - (n - 1) / 2) * 0.1); g.add(o);
        bx(o, body, -0.012, -0.03, -0.012, 0.012, 0, 0.012);
        if (mix && i % 2) { cy(o, body, 0, -0.14, 0, 0.032, 0.11, 0.032, 24); cy(o, gl, 0, -0.142, 0, 0.026, 0.003, 0.026, 20); }
        else { cy(o, body, 0, -0.1, 0, 0.034, 0.07, 0.02, 24); cy(o, gl, 0, -0.102, 0, 0.026, 0.003, 0.026, 20); }
      }
    },
    /* ---------- PAKABINAMI ---------- */
    ikPendant: (g, w, d, h, c, def) => {
      const shape = ikP(def, 'shape', 'dome'), R = Math.max(0.06, Math.min(w, d) / 2), H = Math.max(0.3, h), body = ikBody(c), gl = ikGlow(def, false), op = ikOpal(def), sh = ikShadeMat(c, def);
      const cord = plain('#171819', { roughness: 0.7 });
      const SH = shape === 'globe' ? R * 2 : shape === 'cylinder' ? R * 1.3 : shape === 'cone' ? R * 1.0 : shape === 'bell' ? R * 1.25 : shape === 'bowl' ? R * 0.5 : shape === 'basket' ? R * 1.15 : R * 0.85;
      cy(g, body, 0, H - 0.014, 0, 0.05, 0.014, 0.05, 28); // lubų taurelė
      if (shape === 'cluster') {
        const n = Math.max(2, ikP(def, 'n', 3)), RR = hashStr(def.id || 'pend');
        const rr = rng(RR);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + 0.3, rad = n > 1 ? R * 0.55 : 0, drop = H * (0.35 + 0.5 * (i / n) + rr() * 0.05), gr = Math.max(0.045, R * 0.34);
          const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
          cy(g, cord, x, drop + gr * 2, z, 0.003, H - 0.014 - drop - gr * 2, 0.003, 6);
          sph(g, op, x, drop + gr, z, gr);
          cy(g, body, x, drop + gr * 2 - 0.02, z, 0.014, 0.03, 0.01, 12);
        }
        return;
      }
      if (shape === 'linear') {
        const L = Math.max(0.5, w), y = Math.max(0.15, H * 0.35);
        for (const sx of [-1, 1]) cy(g, cord, sx * L * 0.38, y + 0.04, 0, 0.003, H - 0.014 - y - 0.04, 0.003, 6);
        rb(g, body, -L / 2, y, -0.025, L / 2, y + 0.05, 0.025, 0.006);
        bx(g, gl, -L / 2 + 0.02, y - 0.002, -0.017, L / 2 - 0.02, y + 0.001, 0.017);
        bx(g, op, -L / 2 + 0.02, y + 0.001, -0.017, L / 2 - 0.02, y + 0.008, 0.017);
        return;
      }
      if (shape === 'ringp') {
        const y = Math.max(0.2, H * 0.3);
        for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; ikRod(g, cord, [Math.cos(a) * R * 0.86, y, Math.sin(a) * R * 0.86], [0, H - 0.014, 0], 0.0028, 6); }
        ikTorus(g, body, 0, y, 0, R, Math.max(0.014, R * 0.07)); ikTorus(g, gl, 0, y - 0.004, 0, R, Math.max(0.008, R * 0.05));
        return;
      }
      const y0 = Math.max(0.02, H - SH - Math.min(0.9, H * 0.55)); // gaubto apačia (pakabos ilgis ne mažesnis nei ~ pusė bendro aukščio)
      const yT = y0 + SH;
      cy(g, cord, 0, yT, 0, 0.003, H - 0.014 - yT, 0.003, 6);
      if (shape === 'globe') { sph(g, op, 0, y0 + R, 0, R); cy(g, body, 0, y0 + R * 2 - 0.012, 0, R * 0.2, 0.03, R * 0.14, 20); }
      else if (shape === 'dome') {
        ikLathe(g, plain(c, { roughness: 0.4, metalness: 0.3, side: T.DoubleSide }), [[R, 0], [R * 0.985, SH * 0.25], [R * 0.86, SH * 0.58], [R * 0.55, SH * 0.88], [R * 0.12, SH]].map((p) => [p[0], p[1]]), 0, y0, 0, 48);
        cy(g, gl, 0, y0 + 0.004, 0, R * 0.8, 0.003, R * 0.8, 40); cy(g, body, 0, yT - 0.012, 0, R * 0.13, 0.03, R * 0.1, 16);
      } else if (shape === 'cone') {
        cy(g, plain(c, { roughness: 0.4, metalness: 0.3, side: T.DoubleSide }), 0, y0, 0, R, SH, R * 0.16, 48);
        cy(g, gl, 0, y0 + 0.004, 0, R * 0.84, 0.003, R * 0.84, 40);
        cy(g, body, 0, yT - 0.01, 0, R * 0.16, 0.026, R * 0.12, 16);
      } else if (shape === 'cylinder') {
        cy(g, sh, 0, y0, 0, R, SH, R, 56); cy(g, gl, 0, y0 + 0.003, 0, R * 0.96, 0.003, R * 0.96, 48); ikTorus(g, body, 0, y0, 0, R, 0.004); ikTorus(g, body, 0, y0 + SH, 0, R, 0.004);
        cy(g, body, 0, yT - 0.01, 0, R * 0.12, 0.03, R * 0.1, 16);
      } else if (shape === 'bowl') {
        ikLathe(g, plain(c, { roughness: 0.4, metalness: 0.2, side: T.DoubleSide }), [[R, SH], [R * 0.97, SH * 0.55], [R * 0.8, SH * 0.12], [R * 0.5, 0], [R * 0.1, 0]].map((p) => [p[0], p[1]]), 0, y0, 0, 48);
        cy(g, gl, 0, y0 + 0.01, 0, R * 0.62, 0.003, R * 0.62, 40); cy(g, body, 0, y0 + SH - 0.004, 0, R * 0.08, 0.03, R * 0.06, 12);
      } else if (shape === 'bell') {
        ikLathe(g, sh, [[R * 0.98, 0], [R * 0.92, SH * 0.2], [R * 0.7, SH * 0.55], [R * 0.4, SH * 0.82], [R * 0.12, SH]].map((p) => [p[0], p[1]]), 0, y0, 0, 48);
        cy(g, gl, 0, y0 + 0.004, 0, R * 0.9, 0.003, R * 0.9, 40); cy(g, body, 0, yT - 0.01, 0, R * 0.12, 0.03, R * 0.1, 16);
      } else { // basket – pintas gaubtas: apvalus rėmas ir daug siaurų lentelių
        const slat = plain('#b99a6b', { roughness: 0.9 }), n = 26;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2, rb0 = R, rt = R * 0.3;
          const o = new T.Mesh(boxGeo(0.006, SH * 1.03, 0.012), slat);
          o.position.set(Math.cos(a) * (rb0 + rt) / 2, y0 + SH / 2, Math.sin(a) * (rb0 + rt) / 2); o.rotation.set(0, -a, Math.atan2(rb0 - rt, SH)); g.add(o);
        }
        ikTorus(g, slat, 0, y0 + 0.004, 0, R, 0.005); ikTorus(g, slat, 0, y0 + SH * 0.5, 0, (R + R * 0.3) / 2, 0.004);
        sph(g, op, 0, y0 + SH * 0.4, 0, R * 0.28);
      }
    },
    /* ---------- SIENINIAI ---------- */
    ikWallLight: (g, w, d, h, c, def) => {
      const shape = ikP(def, 'shape', 'half'), body = ikBody(c), gl = ikGlow(def, false), op = ikOpal(def), sh = ikShadeMat(c === '#2b2b2c' ? '#f2eee4' : c, def);
      const R = Math.max(0.05, Math.min(w, h) / 2), D = Math.max(0.06, d), bz = -d / 2, ru = Math.max(0.04, Math.min(w, 0.3) / 2);
      const back = (r) => { cy(g, body, 0, h / 2 - 0.006, bz + 0.003, r, 0.012, r, 28).rotation.x = Math.PI / 2; };
      if (shape === 'half') { back(0.045); const rr = Math.min(R, D * 0.95); ikLathe(g, op, Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI / 2; return [Math.max(0.001, rr * Math.cos(a)), rr * Math.sin(a)]; }), 0, h / 2, bz + 0.008, 36).rotation.x = Math.PI / 2; }
      else if (shape === 'cyl') {
        const r = Math.max(0.035, Math.min(w, d) / 2 * 0.9), HH = Math.max(0.12, h);
        bx(g, body, -0.035, h / 2 - 0.09, bz, 0.035, h / 2 + 0.09, bz + 0.012); cy(g, body, 0, 0, bz + r + 0.012, r, HH, r, 28);
        cy(g, gl, 0, HH - 0.003, bz + r + 0.012, r * 0.82, 0.004, r * 0.82, 24); cy(g, gl, 0, -0.001, bz + r + 0.012, r * 0.82, 0.004, r * 0.82, 24);
      } else if (shape === 'arm') {
        back(0.05); const y = h * 0.55;
        ikTube(g, body, [[0, y, bz + 0.012], [0, y, bz + 0.12], [0.02, y + 0.06, bz + 0.2], [0.02, y + 0.07, bz + Math.max(0.22, D * 0.85)]], 0.008, 20);
        const o = new T.Group(); o.position.set(0.02, y + 0.02, bz + Math.max(0.22, D * 0.85)); o.rotation.x = 0.35; g.add(o);
        cy(o, body, 0, -0.06, 0, 0.07, 0.11, 0.035, 28); cy(o, gl, 0, -0.062, 0, 0.062, 0.003, 0.062, 24);
      } else if (shape === 'shade') {
        back(0.05); const y = h * 0.2; cy(g, body, 0, y, bz + 0.012, 0.012, 0.0, 0.012, 8);
        bx(g, body, -0.018, y + 0.02, bz, 0.018, y + 0.1, bz + 0.03);
        cy(g, sh, 0, y, bz + 0.03 + ru, ru, h * 0.65, ru * 0.8, 40); cy(g, gl, 0, y + 0.002, bz + 0.03 + ru, ru * 0.9, 0.003, ru * 0.9, 32);
      } else if (shape === 'bar') {
        const L = Math.max(0.3, w); bx(g, body, -L / 2, h / 2 - 0.02, bz, L / 2, h / 2 + 0.02, bz + 0.035); bx(g, gl, -L / 2 + 0.01, h / 2 - 0.016, bz + 0.035, L / 2 - 0.01, h / 2 + 0.016, bz + 0.037);
      } else if (shape === 'lantern') {
        const r = Math.max(0.05, Math.min(w, d) / 2 * 0.9), HH = Math.max(0.15, h * 0.8);
        bx(g, body, -0.04, h * 0.1, bz, 0.04, h * 0.1 + HH + 0.04, bz + 0.012); const y = h * 0.1 + 0.02;
        bx(g, body, -r, y, bz + 0.02, r, y + 0.015, bz + 0.02 + r * 2); bx(g, body, -r, y + HH - 0.015, bz + 0.02, r, y + HH, bz + 0.02 + r * 2);
        bx(g, MATS.glass(), -r * 0.92, y + 0.015, bz + 0.03, r * 0.92, y + HH - 0.015, bz + 0.02 + r * 2 - 0.01); bx(g, gl, -r * 0.3, y + HH * 0.35, bz + 0.05, r * 0.3, y + HH * 0.65, bz + 0.05 + r * 0.9);
        for (const sx of [-1, 1]) for (const sz of [0, 1]) bx(g, body, sx * r - 0.004, y, bz + 0.02 + sz * (r * 2 - 0.008), sx * r + 0.004, y + HH, bz + 0.02 + sz * (r * 2 - 0.008) + 0.008);
      } else { // wdome – kupolas, atvertas žemyn
        const r = Math.max(0.06, Math.min(w, 0.3) / 2), HH = Math.max(0.08, Math.min(h * 0.7, r * 1.1)), y = h * 0.28;
        back(0.045); bx(g, body, -0.014, y + HH * 0.5, bz, 0.014, y + HH * 0.5 + 0.1, bz + 0.03);
        ikLathe(g, plain(c, { roughness: 0.4, metalness: 0.3, side: T.DoubleSide }), [[r, 0], [r * 0.97, HH * 0.3], [r * 0.8, HH * 0.65], [r * 0.4, HH * 0.93], [0.012, HH]], 0, y, bz + 0.03 + r, 40);
        cy(g, gl, 0, y + 0.004, bz + 0.03 + r, r * 0.88, 0.003, r * 0.88, 32);
      }
    },
    ikStrip: (g, w, d, h, c, def) => {
      const L = Math.max(0.1, w), prof = ikP(def, 'profile', 0), t = Math.max(0.012, Math.min(0.03, Math.max(d, h)));
      if (prof) { bx(g, plain('#c9cbcf', { roughness: 0.35, metalness: 0.9 }), -L / 2, 0, -t / 2, L / 2, t, t / 2); bx(g, ikGlow(def, true), -L / 2 + 0.002, t - 0.004, -t / 2 + 0.004, L / 2 - 0.002, t, t / 2 - 0.004); }
      else { bx(g, plain('#e9e9e6', { roughness: 0.6 }), -L / 2, 0, -0.005, L / 2, 0.006, 0.005); bx(g, ikGlow(def, false), -L / 2, 0.006, -0.004, L / 2, 0.009, 0.004); }
    },
    /* ---------- TORŠERAI ---------- */
    ikFloorLamp: (g, w, d, h, c, def) => {
      const shape = ikP(def, 'shape', 'torch'), R = Math.max(0.06, Math.min(w, d) / 2), body = ikBody('#2b2b2c', { metalness: 0.5 }), metal = ikBody(c === '#f2eee4' || c === '#d9c9a8' ? '#d9b26a' : c, { metalness: 0.7, roughness: 0.3 }), sh = ikShadeMat(c, def), gl = ikGlow(def, false);
      if (shape === 'arc') {
        const bw = Math.min(w, 0.32); cy(g, plain('#d8d5ce', { roughness: 0.25 }), 0, 0, -w * 0.25, bw / 2, 0.06, bw / 2, 40);
        ikTube(g, metal, [[0, 0.06, -w * 0.25], [0, h * 0.55, -w * 0.25], [0, h * 0.97, -w * 0.1], [0, h * 0.97, w * 0.25], [0, h * 0.8, w * 0.42]], 0.011, 36);
        const o = new T.Group(); o.position.set(0, h * 0.8, w * 0.42); g.add(o); ikLathe(o, plain(c === '#2b2b2c' ? '#2b2b2c' : '#f2eee4', { roughness: 0.4, metalness: 0.4, side: T.DoubleSide }), [[0.2, -0.14], [0.19, -0.06], [0.1, 0], [0.02, 0.01]], 0, 0, 0, 40); cy(o, gl, 0, -0.139, 0, 0.18, 0.003, 0.18, 32);
      } else if (shape === 'tripod') {
        const top = h * 0.7;
        for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.4; ikRod(g, plain('#b88f5d', { roughness: 0.6 }), [Math.cos(a) * R * 0.85, 0, Math.sin(a) * R * 0.85], [0, top, 0], 0.014, 8); }
        const sr = Math.min(0.24, R * 1.0); cy(g, sh, 0, top - 0.02, 0, sr, h - top + 0.02, sr * 0.9, 48); cy(g, gl, 0, top - 0.018, 0, sr * 0.92, 0.003, sr * 0.92, 40);
      } else if (shape === 'reading') {
        cy(g, body, 0, 0, 0, R * 0.7, 0.03, R * 0.7, 36); cy(g, metal, 0, 0.03, 0, 0.011, h * 0.62, 0.011, 12);
        ikTube(g, metal, [[0, h * 0.64, 0], [0.05, h * 0.82, 0.06], [0.1, h * 0.93, 0.17]], 0.008, 16);
        const o = new T.Group(); o.position.set(0.1, h * 0.93, 0.17); o.rotation.x = 0.5; g.add(o); cy(o, plain(c, { roughness: 0.4, metalness: 0.3 }), 0, -0.1, 0, 0.09, 0.1, 0.03, 32); cy(o, gl, 0, -0.102, 0, 0.082, 0.003, 0.082, 28);
      } else if (shape === 'column') {
        cy(g, body, 0, 0, 0, R * 0.55, 0.025, R * 0.55, 32); const sr = Math.max(0.07, Math.min(w, d) / 2);
        cy(g, sh, 0, 0.05, 0, sr, h - 0.05, sr, 48); cy(g, gl, 0, h - 0.004, 0, sr * 0.9, 0.004, sr * 0.9, 40);
      } else { // torch – aukštyn šviečiantis
        cy(g, body, 0, 0, 0, R * 0.7, 0.025, R * 0.7, 36); cy(g, metal, 0, 0.025, 0, 0.012, h - 0.25, 0.012, 12);
        ikLathe(g, plain(c === '#2b2b2c' ? '#2b2b2c' : '#f2eee4', { roughness: 0.45, metalness: 0.3, side: T.DoubleSide }), [[0.02, 0], [0.06, 0.04], [0.15, 0.12], [0.2, 0.22]], 0, h - 0.24, 0, 40); cy(g, gl, 0, h - 0.019, 0, 0.19, 0.003, 0.19, 36);
      }
    },
    ikTableLamp: (g, w, d, h, c, def) => {
      const shape = ikP(def, 'shape', 'drum'), R = Math.max(0.05, Math.min(w, d) / 2), body = ikBody('#2b2b2c', { metalness: 0.45 }), sh = ikShadeMat(c, def), gl = ikGlow(def, false), metal = ikBody('#d9b26a', { metalness: 0.8, roughness: 0.3 }), op = ikOpal(def);
      if (shape === 'desk') {
        cy(g, body, 0, 0, 0, R * 0.6, 0.02, R * 0.6, 28); ikTube(g, body, [[0, 0.02, 0], [0, h * 0.5, -R * 0.2], [0, h * 0.78, R * 0.25]], 0.007, 16);
        const o = new T.Group(); o.position.set(0, h * 0.78, R * 0.25); o.rotation.x = 0.6; g.add(o); cy(o, plain(c, { roughness: 0.4, metalness: 0.3 }), 0, -0.09, 0, 0.06, 0.09, 0.025, 28); cy(o, gl, 0, -0.092, 0, 0.055, 0.003, 0.055, 24);
      } else if (shape === 'globe') {
        cy(g, metal, 0, 0, 0, R * 0.45, 0.012, R * 0.45, 28); cy(g, metal, 0, 0.012, 0, 0.01, h - 2 * R - 0.012, 0.01, 12); sph(g, op, 0, h - R, 0, R);
      } else if (shape === 'mushroom') {
        cy(g, body, 0, 0, 0, R * 0.5, 0.015, R * 0.5, 28); cy(g, plain(c, { roughness: 0.5 }), 0, 0.015, 0, R * 0.3, h * 0.45, R * 0.22, 24);
        ikLathe(g, ikOpal(def), [[0.001, h], [R * 0.5, h * 0.975], [R * 0.95, h * 0.89], [R, h * 0.79], [R * 0.9, h * 0.71]], 0, 0, 0, 44);
      } else if (shape === 'ceramic') {
        const bh = h * 0.55; ikLathe(g, plain('#e9e6df', { roughness: 0.18 }), [[0.001, 0], [R * 0.55, 0.004], [R * 0.7, bh * 0.35], [R * 0.6, bh * 0.75], [R * 0.2, bh]], 0, 0, 0, 36);
        cy(g, sh, 0, bh - 0.01, 0, R * 0.95, h - bh + 0.01, R * 0.75, 40); cy(g, gl, 0, bh - 0.008, 0, R * 0.85, 0.003, R * 0.85, 32);
      } else { // drum / cone
        const cone = shape === 'cone', bh = h * 0.42;
        cy(g, metal, 0, 0, 0, R * 0.5, 0.012, R * 0.5, 28); cy(g, metal, 0, 0.012, 0, 0.011, bh, 0.011, 12); sph(g, metal, 0, bh * 0.5, 0, 0.026);
        cy(g, sh, 0, bh * 0.8, 0, cone ? R * 1.0 : R * 0.9, h - bh * 0.8, cone ? R * 0.55 : R * 0.9, 44); cy(g, gl, 0, bh * 0.8 + 0.004, 0, (cone ? R * 0.9 : R * 0.85), 0.003, cone ? R * 0.9 : R * 0.85, 36);
      }
    },
    ikBollard: (g, w, d, h, c, def) => {
      const shape = ikP(def, 'shape', 'post'), R = Math.max(0.04, Math.min(w, d) / 2), body = ikBody(c, { metalness: 0.5, roughness: 0.45 }), gl = ikGlow(def, false);
      if (shape === 'mush') { cy(g, body, 0, 0, 0, R * 0.25, h * 0.7, R * 0.25, 20); ikLathe(g, body, [[0.001, h], [R * 0.95, h * 0.9], [R, h * 0.76], [R * 0.85, h * 0.72]], 0, 0, 0, 40); cy(g, gl, 0, h * 0.71, 0, R * 0.8, 0.004, R * 0.8, 32); return; }
      cy(g, body, 0, 0, 0, R * 0.9, 0.03, R * 0.9, 32); cy(g, body, 0, 0.03, 0, R * 0.7, h * 0.76, R * 0.7, 32);
      const y = h * 0.8; cy(g, gl, 0, y, 0, R * 0.62, h * 0.12, R * 0.62, 32); cy(g, body, 0, h - 0.025, 0, R * 0.8, 0.025, R * 0.8, 32);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; bx(g, body, Math.cos(a) * R * 0.62 - 0.003, y, Math.sin(a) * R * 0.62 - 0.003, Math.cos(a) * R * 0.62 + 0.003, y + h * 0.12, Math.sin(a) * R * 0.62 + 0.003); }
    },
  });

  /* ================= BALDAI ================= */
  const ikDark = (c, k) => ikHex(c, k == null ? 0.78 : k);
  const ikWoodLeg = () => MATS.wood('#8a6a46');
  const ikLeg = (g, kind, x, z, hgt, r, c) => { // viena koja: wood / metal
    // kainos lygis: pigus – plonos plastikinės kojelės, premium – žalvarinės kūgio formos su batelio galu
    if (TIER === 'prem') { const br = plain('#bd9a52', { roughness: 0.2, metalness: 1 }); cy(g, br, x, 0, z, r * 0.9, hgt, r * 0.5, 14); cy(g, br, x, 0, z, r * 0.7, 0.012, r * 0.7, 14); return; }
    if (TIER === 'eco') { cy(g, plain('#26272a', { roughness: 0.7 }), x, 0, z, r * 0.75, hgt, r * 0.6, 8); return; }
    const m = kind === 'metal' ? plain('#202123', { roughness: 0.35, metalness: 0.8 }) : ikWoodLeg();
    cy(g, m, x, 0, z, r, hgt, r * 0.62, kind === 'metal' ? 10 : 12);
  };
  Object.assign(FURN, {
    ikSofa: (g, w, d, h, c, def) => {
      const arm = ikP(def, 'arm', 'slim'), back = ikP(def, 'back', 'low'), legs = ikP(def, 'legs', 'wood'), corner = ikP(def, 'corner', 0) || (def.ik && def.ik.type === 'sofa-corner'), chaise = ikP(def, 'chaise', 0) || corner;
      const fab = MATS.fabric(c), fabD = MATS.fabric(ikDark(c, 0.9)), seatsP = ikP(def, 'seats', 0);
      const lh = legs === 'plinth' ? 0.045 : legs === 'sled' ? 0.06 : 0.15, seatTop = Math.max(0.36, Math.min(0.46, h * 0.52)), ct = 0.13, deck = seatTop - ct;
      const aw = arm === 'none' ? 0 : arm === 'slim' ? 0.09 : arm === 'wide' ? 0.2 : arm === 'roll' ? 0.17 : 0.1, bt = back === 'low' ? 0.17 : 0.21;
      const mainD = chaise ? Math.min(d, Math.max(0.85, Math.min(0.98, d * 0.55))) : d, W = w, x0 = -W / 2, x1 = W / 2, zb = -d / 2, zf = zb + mainD;
      if (arm === 'tub') { // apvalus fotelis
        const R = Math.min(w, d) / 2;
        cy(g, fab, 0, lh, 0, R, deck - lh, R, 40); cy(g, fabD, 0, deck, 0, R * 0.86, ct, R * 0.86, 40).scale.set(1, 1, 1);
        ikLathe(g, fab, [[R, deck], [R * 1.0, h * 0.7], [R * 0.96, h * 0.95], [R * 0.9, h]].map((p) => [p[0], p[1]]), 0, 0, 0, 40);
        for (const a of [0.7, 2.4, 3.9, 5.5]) ikLeg(g, legs === 'metal' ? 'metal' : 'wood', Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62, lh, 0.022);
        return;
      }
      // karkasas
      rb(g, fab, x0, lh, zb, x1, deck + 0.01, zf, 0.03);
      if (chaise) rb(g, fab, x1 - (corner ? 0.95 : 0.82), lh, zb, x1, deck + 0.01, d / 2, 0.03);
      // porankiai
      const armTop = Math.min(h * 0.86, seatTop + (arm === 'wide' ? 0.13 : 0.2));
      const doArm = (xa, xb, depthTo) => {
        if (arm === 'roll') { rb(g, fab, xa, lh, zb, xb, armTop - 0.07, depthTo, 0.03); const o = new T.Mesh(cylGeo(0.085, 0.085, depthTo - zb, 20), fab); o.rotation.x = Math.PI / 2; o.position.set((xa + xb) / 2, armTop - 0.05, (zb + depthTo) / 2); g.add(o); }
        else rb(g, fab, xa, lh, zb, xb, armTop, depthTo, arm === 'wide' ? 0.06 : 0.035);
      };
      if (aw > 0) { doArm(x0, x0 + aw, zf); if (!chaise) doArm(x1 - aw, x1, zf); else if (corner) doArm(x1 - 0.06, x1, d / 2); }
      // atlošas
      const bh = back === 'low' ? seatTop + 0.22 : back === 'tufted' ? h : h;
      const bxa = x0 + (arm === 'none' ? 0 : aw * 0.6), bxb = x1 - (arm === 'none' ? 0 : aw * 0.6);
      rb(g, fab, x0, deck, zb, x1, bh, zb + bt, 0.04);
      // sėdynių pagalvės
      const inner0 = x0 + aw, inner1 = (chaise ? x1 - (corner ? 0.95 : 0.82) : x1 - aw), span = inner1 - inner0;
      const n = seatsP || Math.max(1, Math.round(span / 0.64)), cw = span / n;
      for (let i = 0; i < n; i++) {
        const a = inner0 + i * cw + 0.003, b = inner0 + (i + 1) * cw - 0.003;
        rb(g, fabD, a, deck + 0.005, zb + bt - 0.01, b, seatTop, zf - 0.005, 0.045);
        if (TIER !== 'eco' && clutterK() > 0) { const pm = MATS.fabric(ikDark(c, 0.78)); const pr = new T.Mesh(cylGeo(0.0065, 0.0065, b - a - 0.04, 8), pm); pr.rotation.z = Math.PI / 2; pr.position.set((a + b) / 2, seatTop - 0.012, zf - 0.008); g.add(pr); }
        const bk = rb(g, fab, a + 0.005, seatTop - 0.02, zb + bt * 0.35, b - 0.005, Math.min(h * 0.97, bh + (back === 'low' ? 0.04 : 0.02)), zb + bt + 0.115, 0.06);
        bk.rotation.x = -0.1; bk.position.z -= 0.0; bk.position.y += 0.0;
        if (back === 'tufted' || TIER === 'prem') for (let k = 0; k < 3; k++) sph(g, MATS.fabric(ikDark(c, 0.7)), (a + b) / 2 - cw * 0.2 + k * cw * 0.2, (seatTop + bh) / 2 + 0.02, zb + bt + 0.115, 0.012);
      }
      if (chaise) { const a = x1 - (corner ? 0.95 : 0.82) + 0.003; rb(g, fabD, a, deck + 0.005, zf - 0.01, x1 - 0.003 - (corner ? 0 : aw * 0), seatTop, d / 2 - 0.005, 0.045); }
      if (back === 'wing') { rb(g, fab, x0 + aw, seatTop, zb, x0 + aw + 0.07, h * 0.97, zb + 0.3, 0.04); rb(g, fab, x1 - aw - 0.07, seatTop, zb, x1 - aw, h * 0.97, zb + 0.3, 0.04); }
      if (back === 'rattan') for (let i = 0; i < 9; i++) bx(g, plain('#b99a6b', { roughness: 0.9 }), x0 + aw + (i + 0.5) * ((span) / 9) - 0.004, seatTop + 0.08, zb + bt + 0.001, x0 + aw + (i + 0.5) * (span / 9) + 0.004, bh - 0.04, zb + bt + 0.006);
      // kojos
      if (legs === 'plinth') bx(g, MATS.black(), x0 + 0.04, 0, zb + 0.04, x1 - 0.04, lh, zf - 0.04);
      else if (legs === 'sled') for (const sx of [x0 + 0.1, x1 - 0.1]) bx(g, plain('#202123', { metalness: 0.8, roughness: 0.35 }), sx - 0.012, 0.015, zb + 0.05, sx + 0.012, 0.045, zf - 0.05);
      else for (const sx of [x0 + 0.1, x1 - 0.1]) for (const sz of [zb + 0.09, zf - 0.09]) ikLeg(g, legs, sx, sz, lh, 0.024);
      if (n >= 3 && legs !== 'plinth' && legs !== 'sled') ikLeg(g, legs, 0, zf - 0.09, lh, 0.024);
    },
    // —— buitinė technika ——
    ikFridge: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'single'), inox = lum(c) > 0.55 && lum(c) < 0.9 && c !== '#f2f2ef';
      const m = inox && TIER !== 'eco' ? cached('fridge-inox|' + QL() + c, () => withMaps(new T.MeshStandardMaterial({ color: c, roughness: 0.3, metalness: 0.75 }), grainMaps(true), 0.12)) : plain(c, { roughness: inox ? 0.3 : 0.22, metalness: inox ? 0.75 : 0.12 }), gm = plain('#1d1d1f'), hm = MATS.metal('#c8cbcf'), zf = d / 2;
      rb(g, m, -w / 2, 0.02, -d / 2, w / 2, h, zf - 0.03, 0.02);
      bx(g, gm, -w / 2 + 0.02, 0, -d / 2 + 0.03, w / 2 - 0.02, 0.03, zf - 0.08); // cokolis / ventiliacija
      const door = (x0, x1, y0, y1) => {
        rb(g, m, x0 + 0.002, y0 + 0.002, zf - 0.04, x1 - 0.002, y1 - 0.002, zf, 0.012);
        if (TIER !== 'eco' && QL() !== 'low') { const e = 0.0012, z = zf + 0.0003; bx(g, gm, x0 + 0.012, y0 + 0.012, z, x1 - 0.012, y0 + 0.012 + e, z + 0.0012); bx(g, gm, x0 + 0.012, y1 - 0.012 - e, z, x1 - 0.012, y1 - 0.012, z + 0.0012); bx(g, gm, x0 + 0.012, y0 + 0.012, z, x0 + 0.012 + e, y1 - 0.012, z + 0.0012); bx(g, gm, x1 - 0.012 - e, y0 + 0.012, z, x1 - 0.012, y1 - 0.012, z + 0.0012); // durų kontūras
          for (const yy of [y0 + 0.1, y1 - 0.1]) if (y1 - y0 > 0.5 && (x1 - x0) > 0.4) { const hg = new T.Mesh(cylGeo(0.006, 0.006, 0.05, 6), hm); hg.position.set(x0 + 0.004, yy, zf - 0.02); g.add(hg); } } // vyriai
      };
      const barV = (x, y0, y1) => bx(g, hm, x - 0.008, y0, zf, x + 0.008, y1, zf + 0.03);
      if (kind === 'mini') { door(-w / 2, w / 2, 0.03, h * 0.72); door(-w / 2, w / 2, h * 0.72, h); bx(g, hm, -w / 2 + 0.05, h * 0.72 - 0.12, zf, -w / 2 + 0.065, h * 0.72 - 0.02, zf + 0.025); bx(g, hm, -w / 2 + 0.05, h * 0.72 + 0.02, zf, -w / 2 + 0.065, h * 0.72 + 0.1, zf + 0.025); return; }
      if (kind === 'single') { door(-w / 2, w / 2, 0.03, h); barV(w / 2 - 0.05, h * 0.45, h * 0.8); return; }
      if (kind === 'bottom') { const ys = 0.03 + (h - 0.03) * 0.3; door(-w / 2, w / 2, ys, h); door(-w / 2, w / 2, 0.03, ys); barV(w / 2 - 0.05, ys + 0.2, h * 0.85); bx(g, hm, -w * 0.3, ys - 0.07, zf, w * 0.3, ys - 0.055, zf + 0.025); return; }
      if (kind === 'side') { door(-w / 2, 0.02, 0.03, h); door(0.02, w / 2, 0.03, h); barV(-0.04, h * 0.45, h * 0.8); barV(0.08, h * 0.45, h * 0.8);
        bx(g, plain('#0c0d10', { roughness: 0.15, metalness: 0.3 }), 0.1, h * 0.6, zf, w / 2 - 0.08, h * 0.74, zf + 0.004); return; } // dispenserio ekranas
      // french: dvi viršutinės durys + apatinis stalčius
      const ys = 0.03 + (h - 0.03) * 0.32; door(-w / 2, 0, ys, h); door(0, w / 2, ys, h); door(-w / 2, w / 2, 0.03, ys);
      barV(-0.04, h * 0.55, h * 0.88); barV(0.04, h * 0.55, h * 0.88); bx(g, hm, -w * 0.3, ys - 0.07, zf, w * 0.3, ys - 0.055, zf + 0.025);
    },
    ikTowel: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'ladder'), m = ikBody(c, { roughness: 0.25, metalness: lum(c) > 0.5 ? 0.9 : 0.5 }), n = kind === 'wide' ? 5 : kind === 'panel' ? 8 : kind === 'double' ? 11 : 9;
      const tube = (x0, x1, y, z, r) => { const o = new T.Mesh(cylGeo(r, r, x1 - x0, 12), m); o.rotation.z = Math.PI / 2; o.position.set((x0 + x1) / 2, y, z); g.add(o); };
      const vert = (x, r, z) => { const o = new T.Mesh(cylGeo(r, r, h - 0.1, 12), m); o.position.set(x, 0.05 + (h - 0.1) / 2, z || 0); g.add(o); };
      const zb = -d / 2 + 0.02;
      if (kind === 'panel') { rb(g, m, -w / 2, 0.05, zb - 0.01, w / 2, h - 0.05, zb + 0.025, 0.006); for (let i = 0; i < n; i++) { const y = 0.18 + ((h - 0.36) * i) / (n - 1); tube(-w / 2 + 0.03, w / 2 - 0.03, y, zb + 0.06, 0.011); } for (const sx of [-1, 1]) bx(g, m, sx * (w / 2 - 0.04) - 0.006, 0.05, zb, sx * (w / 2 - 0.04) + 0.006, h - 0.05, zb + 0.07); return; }
      const cols = kind === 'double' ? [-w / 2 + 0.03, -w / 6, w / 6, w / 2 - 0.03] : [-w / 2 + 0.03, w / 2 - 0.03];
      for (const x of cols) vert(x, 0.014, zb + 0.02);
      for (let i = 0; i < n; i++) {
        const y = 0.12 + ((h - 0.24) * i) / (n - 1), zz = kind === 'curved' ? zb + 0.02 + 0.045 * Math.sin((Math.PI * i) / (n - 1)) : zb + 0.04;
        for (let k = 0; k < cols.length - 1; k++) if (kind !== 'double' || k !== 1) tube(cols[k], cols[k + 1], y, zz, kind === 'wide' ? 0.016 : 0.012);
      }
      for (const x of [cols[0], cols[cols.length - 1]]) bx(g, m, x - 0.015, 0.0, zb - 0.02, x + 0.015, 0.05, zb + 0.03);
    },
    ikWasher: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'front');
      const body = plain(c, { roughness: 0.28, metalness: lum(c) > 0.7 && lum(c) < 0.9 ? 0.5 : 0.1 }), ch = MATS.chrome(), glass = plain('#14202b', { roughness: 0.05, metalness: 0.3 }), panel = plain('#2a2c30', { roughness: 0.3 });
      const drum = (cx, cy0, R, z) => { const ring = new T.Mesh(new T.TorusGeometry(R, R * 0.14, 10, 32), ch); ring.position.set(cx, cy0, z); g.add(ring); const gl = cy(g, glass, 0, 0, 0, R * 0.92, 0.012, R * 0.92, 32); gl.rotation.x = Math.PI / 2; gl.position.set(cx, cy0, z - 0.004); };
      if (kind === 'top') { // viršutinio įkrovimo: dangtis viršuje
        rb(g, body, -w / 2, 0, -d / 2, w / 2, h - 0.06, d / 2, 0.015);
        rb(g, body, -w / 2, h - 0.06, -d / 2, w / 2, h, d / 2 - 0.12, 0.012); rb(g, panel, -w / 2 + 0.02, h - 0.06, d / 2 - 0.12, w / 2 - 0.02, h, d / 2 - 0.005, 0.01);
        rb(g, glass, -w / 2 + 0.05, h, -d / 2 + 0.07, w / 2 - 0.05, h + 0.003, d / 2 - 0.2, 0.004);
        return;
      }
      const units = kind === 'tower' ? 2 : 1, uh = h / units;
      for (let u = 0; u < units; u++) {
        const y0 = u * uh;
        rb(g, body, -w / 2, y0 + (u ? 0.006 : 0), -d / 2, w / 2, y0 + uh - (u === 0 && units > 1 ? 0.006 : 0), d / 2, 0.018);
        const cyy = y0 + uh * 0.46, R = Math.min(0.17, w * 0.3) * (kind === 'combo' ? 1.18 : 1);
        drum(0, cyy, R, d / 2 + 0.006);
        bx(g, panel, -w / 2 + 0.03, y0 + uh - 0.13, d / 2 - 0.002, w / 2 - 0.03, y0 + uh - 0.03, d / 2 + 0.004);
        cy(g, ch, w / 2 - 0.08, y0 + uh - 0.08, d / 2 + 0.006, 0.022, 0.012, 0.022, 14).rotation.x = Math.PI / 2;
      }
    },
    ikFireplace: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'mantle'), blk = plain('#1d1e20', { roughness: 0.5, metalness: 0.4 }), fire = plain('#ff7a1a', { roughness: 0.6, emissive: '#ff6a10', emissiveIntensity: 1.3 });
      const stone = plain(c, { roughness: 0.85 }), glass = plain('#101214', { roughness: 0.05, metalness: 0.3 }), zb = -d / 2;
      if (kind === 'stove') { rb(g, blk, -w / 2, 0.25, zb, w / 2, 0.85, d / 2, 0.02); for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(g, blk, sx * (w / 2 - 0.05), 0, sz * (d / 2 - 0.05), 0.02, 0.25, 0.015, 8); rb(g, glass, -w * 0.3, 0.38, d / 2 - 0.005, w * 0.3, 0.72, d / 2 + 0.012, 0.01); bx(g, fire, -w * 0.22, 0.4, d / 2 - 0.02, w * 0.22, 0.46, d / 2); cy(g, blk, 0, 0.85, 0, 0.075, h - 0.85, 0.075, 16); return; }
      if (kind === 'bio') { cy(g, blk, 0, 0, 0, w / 2, 0.04, w / 2, 24); const tb = new T.Mesh(cylGeo(w * 0.22, w * 0.22, h * 0.8, 20, true), glass); tb.position.y = 0.04 + h * 0.4; g.add(tb); cy(g, fire, 0, 0.1, 0, w * 0.1, 0.06, w * 0.1, 14); cy(g, blk, 0, h * 0.84, 0, w * 0.25, 0.02, w * 0.25, 24); return; }
      if (kind === 'gas') { const gl2 = MATS.glass(); rb(g, plain(c === '#2b2b2c' ? '#3a3d41' : c, { roughness: 0.6 }), -w / 2, 0.0, zb, w / 2, h * 0.85, d / 2 - 0.02, 0.01); rb(g, gl2, -w / 2 + 0.1, 0.3, d / 2 - 0.002, w / 2 - 0.1, 0.8, d / 2 + 0.006, 0.004); for (let i = 0; i < 7; i++) bx(g, fire, -w / 2 + 0.16 + i * ((w - 0.32) / 7), 0.34, d / 2 - 0.024, -w / 2 + 0.2 + i * ((w - 0.32) / 7), 0.34 + 0.1 + (i % 3) * 0.04, d / 2 - 0.004); bx(g, plain('#4a4b4e', { roughness: 0.9 }), -w / 2 + 0.1, 0.3, zb + 0.05, w / 2 - 0.1, 0.34, d / 2 - 0.05); bx(g, plain('#2b2b2c', { roughness: 0.4 }), -w / 2 - 0.02, h * 0.85, zb - 0.02, w / 2 + 0.02, h * 0.88, d / 2 + 0.02); return; }
      if (kind === 'electric') { const gl2 = MATS.glass(); rb(g, blk, -w / 2, 0, zb, w / 2, h, d / 2 - 0.02, 0.01); rb(g, gl2, -w / 2 + 0.04, 0.05, d / 2 - 0.004, w / 2 - 0.04, h - 0.05, d / 2 + 0.004, 0.004); const f = plain('#ff7a1a', { roughness: 0.6, emissive: '#ff5a10', emissiveIntensity: 1.1 }); for (let i = 0; i < 9; i++) bx(g, f, -w / 2 + 0.08 + i * ((w - 0.16) / 9), 0.09, d / 2 - 0.024, -w / 2 + 0.12 + i * ((w - 0.16) / 9), 0.09 + 0.08 + (i % 3) * 0.05, d / 2 - 0.004); return; }
      if (kind === 'linear') { rb(g, blk, -w / 2, 0.55, zb, w / 2, 0.55 + 0.45, d / 2, 0.01); rb(g, glass, -w / 2 + 0.05, 0.62, d / 2 - 0.004, w / 2 - 0.05, 0.92, d / 2 + 0.006, 0.006); bx(g, fire, -w / 2 + 0.1, 0.64, d / 2 - 0.03, w / 2 - 0.1, 0.7, d / 2 - 0.006); return; }
      if (kind === 'brick') { const br = plain(ikMix('#8c4a32', c, 0.2), { roughness: 0.9 }); rb(g, br, -w / 2, 0, zb, w / 2, h - 0.12, d / 2, 0.01); for (let r = 1; r < 12; r++) bx(g, plain('#cfc8bb'), -w / 2, r * 0.095, d / 2 - 0.003, w / 2, r * 0.095 + 0.006, d / 2 + 0.002); bx(g, plain('#1a1210'), -w * 0.28, 0.1, d / 2 - 0.006, w * 0.28, 0.62, d / 2 + 0.002); bx(g, fire, -w * 0.2, 0.12, d / 2 - 0.03, w * 0.2, 0.2, d / 2 - 0.006); bx(g, MATS.wood('#5a4330'), -w / 2 - 0.03, h - 0.12, zb - 0.02, w / 2 + 0.03, h, d / 2 + 0.04); return; }
      if (kind === 'russian' || kind === 'bread' || kind === 'tile') {
        const pl = plain(kind === 'russian' ? '#efe9dc' : kind === 'bread' ? ikMix('#b0623f', c, 0.25) : c, { roughness: kind === 'tile' ? 0.25 : 0.95 }), line = plain(kind === 'tile' ? '#d9d4c6' : '#bdb4a4', { roughness: 0.9 }), soot = plain('#141516', { roughness: 1 });
        const arch = (cx, w2, y0, h2, zf, mat) => { bx(g, mat, cx - w2 / 2, y0, zf, cx + w2 / 2, y0 + h2 * 0.6, zf + 0.012); const a2 = cy(g, mat, cx, y0 + h2 * 0.6, zf + 0.006, w2 / 2, 0.012, w2 / 2, 20); a2.rotation.x = Math.PI / 2; a2.scale.y = 1; };
        if (kind === 'bread') {
          rb(g, pl, -w / 2, 0, zb, w / 2, h * 0.48, d / 2, 0.02); const dome = sph(g, pl, 0, h * 0.46, 0, Math.min(w, d) * 0.5, 1, 0.8, d / w, 1); dome.scale.set(w * 0.5, h * 0.3, d * 0.5); dome.position.y = h * 0.46;
          bx(g, pl, -w * 0.12, h * 0.55, zb + 0.04, w * 0.12, h * 0.95, zb + 0.2); // kaminas
          arch(0, w * 0.4, h * 0.12, h * 0.4, d / 2 - 0.006, soot); arch(0, w * 0.44, h * 0.1, h * 0.44, d / 2 - 0.02, plain('#8a6a45', { roughness: 0.9 })); bx(g, MATS.glow('#ff8a2a'), -w * 0.12, h * 0.13, d / 2 - 0.004, w * 0.12, h * 0.2, d / 2 + 0.002);
          for (let r = 1; r < 6; r++) bx(g, line, -w / 2, (h * 0.48 * r) / 6, d / 2 - 0.002, w / 2, (h * 0.48 * r) / 6 + 0.004, d / 2 + 0.001); bx(g, plain('#4a3a22', { roughness: 0.8 }), -w * 0.5, 0.0, d / 2, -w * 0.3, 0.02, d / 2 + 0.25); return;
        }
        rb(g, pl, -w / 2, 0, zb, w / 2, h * (kind === 'tile' ? 0.88 : 0.62), d / 2, 0.02);
        if (kind === 'russian') { rb(g, pl, -w / 2, h * 0.62, zb, w / 2, h * 0.7, d / 2, 0.01); rb(g, pl, -w * 0.3, h * 0.7, zb, w * 0.3, h * 0.97, zb + d * 0.5, 0.01); bx(g, pl, -w * 0.1, h * 0.97, zb + 0.1, w * 0.1, h, zb + 0.3);
          arch(-w * 0.2, w * 0.3, h * 0.05, h * 0.32, d / 2 - 0.006, soot); arch(w * 0.28, w * 0.2, h * 0.12, h * 0.2, d / 2 - 0.006, soot); bx(g, MATS.glow('#ff8a2a'), -w * 0.28, h * 0.06, d / 2 - 0.004, -w * 0.12, h * 0.1, d / 2 + 0.002);
          bx(g, plain('#2a2c30', { roughness: 0.6, metalness: 0.6 }), w * 0.28 - w * 0.07, h * 0.3, d / 2 - 0.002, w * 0.28 + w * 0.07, h * 0.4, d / 2 + 0.01); for (let i = 0; i < 4; i++) bx(g, plain('#2a2c30'), -w / 2 + 0.03 + i * 0.01, h * 0.45, d / 2 + 0.0, w / 2 - 0.03, h * 0.455, d / 2 + 0.004); }
        else { // kaklinė krosnis: glazūruotos plytelės
          for (let r = 1; r < 14; r++) bx(g, line, -w / 2, (h * 0.88 * r) / 14, d / 2 - 0.002, w / 2, (h * 0.88 * r) / 14 + 0.003, d / 2 + 0.002); for (let k = 1; k < 6; k++) bx(g, line, -w / 2 + (w * k) / 6, 0, d / 2 - 0.002, -w / 2 + (w * k) / 6 + 0.003, h * 0.88, d / 2 + 0.002);
          rb(g, plain(ikDark(c, 0.8), { roughness: 0.3 }), -w / 2 - 0.02, h * 0.88, zb - 0.02, w / 2 + 0.02, h * 0.92, d / 2 + 0.02, 0.01); bx(g, soot, -w * 0.2, h * 0.14, d / 2 - 0.004, w * 0.2, h * 0.38, d / 2 + 0.004); bx(g, MATS.glow('#ff8a2a'), -w * 0.16, h * 0.16, d / 2 + 0.002, w * 0.16, h * 0.3, d / 2 + 0.006); bx(g, MATS.metal('#c8a24a'), -w * 0.22, h * 0.13, d / 2 + 0.004, w * 0.22, h * 0.14, d / 2 + 0.012); bx(g, MATS.metal('#c8a24a'), -w * 0.22, h * 0.38, d / 2 + 0.004, w * 0.22, h * 0.39, d / 2 + 0.012); }
        return;
      }
      // 'mantle': klasikinė apdaila su angos
      rb(g, stone, -w / 2, 0, zb, -w * 0.32, h * 0.9, d / 2, 0.01); rb(g, stone, w * 0.32, 0, zb, w / 2, h * 0.9, d / 2, 0.01); rb(g, stone, -w / 2, h * 0.7, zb, w / 2, h * 0.9, d / 2, 0.01); bx(g, stone, -w / 2 - 0.04, h * 0.9, zb, w / 2 + 0.04, h, d / 2 + 0.05);
      bx(g, plain('#141516'), -w * 0.32, 0, zb, w * 0.32, h * 0.7, zb + 0.04); bx(g, plain('#1a1210'), -w * 0.32, 0, zb + 0.04, w * 0.32, 0.03, d / 2); bx(g, fire, -w * 0.18, 0.05, zb + 0.1, w * 0.18, 0.16, zb + 0.3);
    },
    ikLounger: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'slat'), wood = MATS.wood(lum(c) > 0.8 ? '#c9a27a' : c), cush = MATS.fabric(lum(c) > 0.6 ? '#f2f2ef' : '#d8d2c4'), met = plain('#2b2b2c', { roughness: 0.4, metalness: 0.6 });
      const L = d, back = Math.PI / 2 * 0.28;
      if (kind === 'daybed') { // dvivietė lova su pavėsine
        rb(g, wood, -w / 2, 0.1, -d / 2, w / 2, 0.32, d / 2, 0.02); rb(g, cush, -w / 2 + 0.03, 0.32, -d / 2 + 0.03, w / 2 - 0.03, 0.46, d / 2 - 0.03, 0.05);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(g, wood, sx * (w / 2 - 0.04), 0, sz * (d / 2 - 0.04), 0.03, h, 0.03, 10);
        rb(g, plain('#efe9dc', { roughness: 0.95, side: T.DoubleSide }), -w / 2 - 0.05, h - 0.03, -d / 2 - 0.05, w / 2 + 0.05, h, d / 2 + 0.05, 0.008); return;
      }
      if (kind === 'slat' || kind === 'folding') {
        const fm = kind === 'slat' ? wood : met, sl = kind === 'slat' ? wood : cush, ys = 0.26, z0 = -L * 0.08;
        for (const sx of [-1, 1]) { // šoniniai bėgeliai, kojos
          const x = sx * (w / 2 - 0.025);
          bx(g, fm, x - 0.02, ys - 0.05, z0, x + 0.02, ys, L / 2); for (const z of [z0 + 0.06, L / 2 - 0.08]) bx(g, fm, x - 0.02, 0, z - 0.02, x + 0.02, ys - 0.05, z + 0.02);
        }
        if (kind === 'slat') for (let i = 0; i < 9; i++) bx(g, sl, -w / 2, ys, z0 + i * ((L / 2 - z0) / 9) + 0.004, w / 2, ys + 0.025, z0 + (i + 1) * ((L / 2 - z0) / 9) - 0.008);
        else rb(g, sl, -w / 2 + 0.02, ys, z0, w / 2 - 0.02, ys + 0.05, L / 2, 0.02);
        const bk = new T.Group(); bk.position.set(0, ys, z0); bk.rotation.x = 0.9; g.add(bk); // atlošas
        for (const sx of [-1, 1]) bx(bk, fm, sx * (w / 2 - 0.025) - 0.02, 0, -L * 0.34, sx * (w / 2 - 0.025) + 0.02, 0.04, 0);
        if (kind === 'slat') for (let i = 0; i < 5; i++) bx(bk, sl, -w / 2, 0.02, -L * 0.34 + i * (L * 0.34 / 5) + 0.004, w / 2, 0.045, -L * 0.34 + (i + 1) * (L * 0.34 / 5) - 0.008);
        else rb(bk, sl, -w / 2 + 0.02, 0.03, -L * 0.34, w / 2 - 0.02, 0.08, 0, 0.02);
        return;
      }
      // 'padded': aliuminio rėmas ir storas čiužinys su pakeliamu atlošu
      bx(g, met, -w / 2, 0.14, -L / 2, w / 2, 0.19, L / 2); for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(g, met, sx * (w / 2 - 0.04), 0, sz * (L / 2 - 0.08), 0.02, 0.15, 0.02, 8);
      rb(g, cush, -w / 2 + 0.01, 0.19, -L * 0.05, w / 2 - 0.01, 0.31, L / 2, 0.04); const bg = new T.Group(); bg.position.set(0, 0.19, -L * 0.05); bg.rotation.x = 0.5; g.add(bg); rb(bg, cush, -w / 2 + 0.01, 0, -L * 0.42, w / 2 - 0.01, 0.12, 0, 0.04);
    },
    // —— vonios įranga: vonios ir dušai ——
    ikBathtub: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'rect');
      if (kind === 'rect') return FURN.bathtub(g, w, d, h, c);
      if (kind === 'corner') return FURN.bathCorner(g, w, d, h, c);
      if (kind === 'oval') return FURN.bathFree(g, w, d, h, c);
      const cer = MATS.ceramic();
      if (kind === 'soak') { // gili kvadratinė (japoniška) vonia: storos sienelės, vidinė pakopa
        const t = 0.09;
        rb(g, cer, -w / 2, 0, -d / 2, w / 2, h, -d / 2 + t, 0.02); rb(g, cer, -w / 2, 0, d / 2 - t, w / 2, h, d / 2, 0.02);
        rb(g, cer, -w / 2, 0, -d / 2 + t, -w / 2 + t, h, d / 2 - t, 0.02); rb(g, cer, w / 2 - t, 0, -d / 2 + t, w / 2, h, d / 2 - t, 0.02);
        bx(g, cer, -w / 2 + t, 0, -d / 2 + t, w / 2 - t, 0.12, d / 2 - t);
        bx(g, cer, -w / 2 + t, 0.12, -d / 2 + t, -w / 2 + t + 0.28, 0.34, d / 2 - t); // suoliukas
        cy(g, MATS.chrome(), w / 2 - 0.2, h, -d / 2 + 0.05, 0.016, 0.28, 0.012, 10);
        return;
      }
      if (kind === 'whirl') { // sūkurinė vonia: tuščiaviduris korpusas + vandens purkštukai ir valdymo skydelis
        FURN.bathtub(g, w, d, h, c);
        for (let i = 0; i < 4; i++) { const jx = -w / 2 + 0.35 + i * ((w - 0.7) / 3); cy(g, MATS.chrome(), jx, h * 0.5, d / 2 + 0.003, 0.022, 0.008, 0.022, 12).rotation.x = Math.PI / 2; }
        bx(g, plain('#1d1e20', { roughness: 0.3 }), w / 2 - 0.38, h - 0.01, -d / 2 + 0.03, w / 2 - 0.18, h + 0.012, -d / 2 + 0.1); bx(g, MATS.glow('#7fd0ff'), w / 2 - 0.33, h + 0.012, -d / 2 + 0.05, w / 2 - 0.23, h + 0.015, -d / 2 + 0.08);
        return;
      }
      // 'panel': stačiakampė su medine šonine apdaila
      const wd = MATS.wood(c && lum(c) < 0.9 && lum(c) > 0.1 ? c : '#b98a5a');
      rb(g, cer, -w / 2 + 0.02, 0.14, -d / 2 + 0.02, w / 2 - 0.02, h, d / 2 - 0.02, 0.05);
      rb(g, wd, -w / 2, 0, -d / 2, w / 2, 0.16, d / 2, 0.01); // cokolis
      bx(g, wd, -w / 2 + 0.0, 0.16, d / 2 - 0.025, w / 2, h - 0.06, d / 2); bx(g, wd, w / 2 - 0.025, 0.16, -d / 2, w / 2, h - 0.06, d / 2);
      for (let i = 0; i < 8; i++) bx(g, plain('#1d1e20'), -w / 2 + ((i + 0.5) * w) / 8 - 0.003, 0.17, d / 2 - 0.028, -w / 2 + ((i + 0.5) * w) / 8 + 0.003, h - 0.07, d / 2 - 0.024);
      cy(g, MATS.chrome(), -w / 2 + 0.12, h, -d / 2 + 0.07, 0.014, 0.22, 0.01, 10);
    },
    ikShower: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'walkin');
      if (kind === 'walkin') return FURN.shower(g, w, d, h, c);
      const cer = MATS.ceramic(), ch = MATS.chrome(), gm = MATS.glass(), tT = 0.008;
      const gl = (x0, y0, z0, x1, y1, z1) => { const o = bx(g, gm, x0, y0, z0, x1, y1, z1); o.castShadow = false; return o; };
      const frameM = kind === 'frame' ? plain('#1b1c1e', { roughness: 0.4, metalness: 0.5 }) : ch;
      const rain = (x, z) => { cy(g, ch, x, 0.05, z, 0.012, h - 0.12, 0.012, 10); cy(g, frameM, x, h - 0.08, z, 0.11, 0.012, 0.11, 24); };
      if (kind === 'quad') { // ketvirtinis apskritimas: padėklas + lenkta stiklo sienelė
        const R = Math.min(w, d);
        const tray = new T.Mesh(new T.CylinderGeometry(R, R, 0.05, 40, 1, false, 0, Math.PI / 2), cer); tray.position.set(-w / 2, 0.025, -d / 2); tray.rotation.y = -Math.PI / 2 + Math.PI / 2; g.add(tray);
        const arc = new T.Mesh(new T.CylinderGeometry(R - 0.02, R - 0.02, h - 0.07, 40, 1, true, 0, Math.PI / 2), gm); arc.position.set(-w / 2, 0.05 + (h - 0.07) / 2, -d / 2); arc.castShadow = false; g.add(arc);
        const rim = (y) => { const r = new T.Mesh(new T.TorusGeometry(R - 0.02, 0.008, 6, 40, Math.PI / 2), frameM); r.rotation.x = Math.PI / 2; r.position.set(-w / 2, y, -d / 2); g.add(r); };
        rim(0.06); rim(h - 0.02);
        rain(-w / 2 + 0.12, -d / 2 + 0.12);
        return;
      }
      rb(g, cer, -w / 2, 0, -d / 2, w / 2, 0.05, d / 2, 0.012);
      if (kind === 'sliding') { // šoninė sienelė + dvi stumdomos durys su bėgeliais
        gl(-w / 2, 0.05, -d / 2 + 0.02, -w / 2 + tT, h - 0.05, d / 2);
        gl(-w / 2 + 0.02, 0.07, d / 2 - 0.03, w * 0.02, h - 0.06, d / 2 - 0.03 + tT); gl(-w * 0.02, 0.07, d / 2 - 0.012, w / 2 - 0.02, h - 0.06, d / 2 - 0.012 + tT);
        bx(g, ch, -w / 2, h - 0.05, d / 2 - 0.04, w / 2 - 0.02, h - 0.03, d / 2); bx(g, ch, -w / 2, 0.05, d / 2 - 0.04, w / 2 - 0.02, 0.07, d / 2);
        bx(g, ch, -w / 2, 0.05, -d / 2 + 0.02, -w / 2 + 0.014, h - 0.03, -d / 2 + 0.034);
        for (const x of [w * 0.015, -w * 0.015]) cy(g, ch, x, 0.9, d / 2 + 0.012, 0.008, 0.25, 0.008, 8);
        rain(-w / 2 + 0.2, -d / 2 + 0.18); return;
      }
      if (kind === 'frame') { // walk-in su juodu langų tipo rėmu (3 × 2 langeliai)
        const pw = w * 0.7, z = d / 2 - tT;
        gl(-w / 2, 0.05, z, -w / 2 + pw, h - 0.05, d / 2);
        for (let i = 0; i <= 3; i++) { const x = -w / 2 + (pw * i) / 3; bx(g, frameM, x - 0.009, 0.05, z - 0.004, x + 0.009, h - 0.03, d / 2 + 0.004); }
        for (const y of [0.05, 0.05 + (h - 0.1) / 2, h - 0.04]) bx(g, frameM, -w / 2, y, z - 0.004, -w / 2 + pw, y + 0.018, d / 2 + 0.004);
        bx(g, frameM, -w / 2 + pw * 0.5 - 0.006, h - 0.04, -d / 2 + 0.02, -w / 2 + pw * 0.5 + 0.006, h - 0.028, z); // atrama prie sienos
        rain(w / 2 - 0.25, -d / 2 + 0.15); return;
      }
      // 'curtain': padėklas + lubų bėgelis ir audinio užuolaida
      const cur = MATS.fabric('#e8e6e0');
      bx(g, ch, -w / 2, h - 0.03, d / 2 - 0.02, w / 2, h - 0.015, d / 2 - 0.005); bx(g, ch, -w / 2, h - 0.03, -d / 2, -w / 2 + 0.015, h - 0.015, d / 2 - 0.005);
      for (let i = 0; i < 10; i++) { const x = -w / 2 + 0.05 + (i * (w * 0.72)) / 10; bx(g, cur, x, 0.12, d / 2 - 0.02 - (i % 2) * 0.012, x + w * 0.072, h - 0.06, d / 2 - 0.008 - (i % 2) * 0.012); }
      rain(w / 2 - 0.2, -d / 2 + 0.12);
    },
    ikPouf: (g, w, d, h, c, def) => {
      const shape = ikP(def, 'shape', 'round'), fab = MATS.fabric(c);
      if (shape === 'bench') {
        const woodTop = ikP(def, 'wood', 0), top = woodTop ? MATS.wood(c) : fab, tt = woodTop ? 0.04 : 0.09;
        rb(g, top, -w / 2, h - tt, -d / 2, w / 2, h, d / 2, woodTop ? 0.01 : 0.04);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) ikLeg(g, 'wood', sx * (w / 2 - 0.07), sz * (d / 2 - 0.06), h - tt, 0.024);
      } else if (shape === 'square') { rb(g, fab, -w / 2, 0.03, -d / 2, w / 2, h, d / 2, 0.07); cy(g, MATS.black(), 0, 0, 0, Math.min(w, d) * 0.4, 0.03, Math.min(w, d) * 0.35, 12); }
      else if (shape === 'cyl') { cy(g, fab, 0, 0.03, 0, Math.min(w, d) / 2, h - 0.08, Math.min(w, d) / 2, 36); rb(g, MATS.wood('#d8c8ae'), -w / 2 - 0.004, h - 0.05, -d / 2 - 0.004, w / 2 + 0.004, h, d / 2 + 0.004, 0.02).scale.set(1, 1, 1); }
      else { const R = Math.min(w, d) / 2; ikLathe(g, fab, [[0.001, 0.02], [R * 0.9, 0.03], [R, h * 0.4], [R * 0.97, h * 0.8], [R * 0.7, h * 0.99], [0.001, h]], 0, 0, 0, 40); }
    },
    ikTable: (g, w, d, h, c, def) => {
      const shape = ikP(def, 'shape', 'rect'), legs = ikP(def, 'legs', '4'), topK = ikP(def, 'top', 'wood'), shelf = ikP(def, 'shelf', 0), drawers = ikP(def, 'drawers', 0), nest = ikP(def, 'nest', 0);
      const type = def.ik && def.ik.type, desk = type === 'desk' || type === 'dressing';
      const wood = MATS.wood(c), top = topK === 'marble' ? plain('#ebe8e2', { roughness: 0.12 }) : topK === 'glass' ? MATS.glass() : topK === 'tray' ? ikBody('#d9b26a', { metalness: 0.7, roughness: 0.3 }) : wood;
      const tt = topK === 'glass' ? 0.012 : topK === 'marble' ? 0.03 : type === 'coffee' || type === 'side' ? 0.035 : 0.03;
      const legM = legs === 'metal4' || legs === 'hairpin' ? plain('#1d1e20', { roughness: 0.35, metalness: 0.8 }) : legs === 'pedestal' && topK === 'marble' ? plain('#1d1e20', { roughness: 0.4 }) : wood;
      const yT = h - tt;
      const mkTop = (W, D, yy, t) => {
        if (shape === 'round') cy(g, top, 0, yy, 0, Math.min(W, D) / 2, t, Math.min(W, D) / 2, 56);
        else if (shape === 'oval') { const o = cy(g, top, 0, yy, 0, D / 2, t, D / 2, 56); o.scale.x = W / D; }
        else rb(g, top, -W / 2, yy, -D / 2, W / 2, yy + t, D / 2, shape === 'square' ? 0.012 : 0.008);
      };
      mkTop(w, d, yT, tt);
      if (topK === 'glass') { if (shape === 'round') ikTorus(g, legM, 0, yT, 0, Math.min(w, d) / 2, 0.006); else { bx(g, legM, -w / 2, yT - 0.012, -d / 2, w / 2, yT, -d / 2 + 0.02); bx(g, legM, -w / 2, yT - 0.012, d / 2 - 0.02, w / 2, yT, d / 2); bx(g, legM, -w / 2, yT - 0.012, -d / 2, -w / 2 + 0.02, yT, d / 2); bx(g, legM, w / 2 - 0.02, yT - 0.012, -d / 2, w / 2, yT, d / 2); } }
      const ins = 0.07;
      if (legs === '4' || legs === 'metal4') { for (const sx of [-1, 1]) for (const sz of [-1, 1]) { if (legs === 'metal4') bx(g, legM, sx * (w / 2 - ins) - 0.014, 0, sz * (d / 2 - ins) - 0.014, sx * (w / 2 - ins) + 0.014, yT, sz * (d / 2 - ins) + 0.014); else cy(g, legM, sx * (w / 2 - ins), 0, sz * (d / 2 - ins), 0.028, yT, 0.019, 12); } }
      else if (legs === '3') { const R = Math.min(w, d) / 2 - ins * 0.8; for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + Math.PI / 6; ikRod(g, legM, [Math.cos(a) * R * 1.15, 0, Math.sin(a) * R * 1.15], [Math.cos(a) * R * 0.5, yT, Math.sin(a) * R * 0.5], 0.017, 10); } }
      else if (legs === 'hairpin') { // plonos išklaipytos metalinės kojos (vaikščiojimo „plaukų segtuko“ tipas)
        const pts = shape === 'round' || shape === 'oval' ? [0, 1, 2].map((i) => { const A = (i / 3) * Math.PI * 2 + Math.PI / 6, R = Math.min(w, d) / 2 - ins * 0.8; return [Math.cos(A) * R, Math.sin(A) * R]; }) : [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => [sx * (w / 2 - ins), sz * (d / 2 - ins)]);
        for (const [x, z] of pts) { ikRod(g, legM, [x * 1.12, 0, z * 1.12], [x * 0.9, yT, z * 0.9], 0.0075, 6); ikRod(g, legM, [x * 1.12 + (x > 0 ? 0.02 : -0.02), 0, z * 1.12], [x * 0.9 + (x > 0 ? 0.02 : -0.02), yT, z * 0.9], 0.0075, 6); }
      }
      else if (legs === 'pedestal') { const R = Math.min(w, d) / 2; cy(g, legM, 0, 0, 0, R * 0.42, 0.03, R * 0.42, 40); cy(g, legM, 0, 0.03, 0, R * 0.12, yT - 0.03, R * 0.12, 24); }
      else if (legs === 'trestle') { for (const sx of [-1, 1]) { const x = sx * (w / 2 - 0.12); bx(g, legM, x - 0.025, 0, -d / 2 * 0.55, x + 0.025, yT, d / 2 * 0.55); bx(g, legM, x - 0.025, 0, -d / 2 * 0.6, x + 0.025, 0.04, d / 2 * 0.6); } bx(g, legM, -w / 2 + 0.12, yT - 0.1, -0.02, w / 2 - 0.12, yT - 0.06, 0.02); }
      else if (legs === 'panel') { bx(g, wood, -w / 2 + 0.03, 0, -d / 2 + 0.04, -w / 2 + 0.05, yT, d / 2 - 0.04); if (!drawers) bx(g, wood, w / 2 - 0.05, 0, -d / 2 + 0.04, w / 2 - 0.03, yT, d / 2 - 0.04); }
      if (shelf) { const y = Math.max(0.1, yT * 0.3); if (shape === 'round') cy(g, wood, 0, y, 0, Math.min(w, d) / 2 - ins, 0.02, Math.min(w, d) / 2 - ins, 40); else rb(g, wood, -w / 2 + ins * 0.6, y, -d / 2 + ins * 0.6, w / 2 - ins * 0.6, y + 0.02, d / 2 - ins * 0.6, 0.006); }
      if (drawers) { const bw = legs === 'panel' ? w * 0.38 : w * 0.8, bxa = legs === 'panel' ? w / 2 - 0.04 - bw : -bw / 2, dh = Math.min(0.2, yT * 0.3); const n = Math.min(3, drawers); for (let i = 0; i < n; i++) { const y1 = yT - (i * (legs === 'panel' ? (yT - 0.05) / n : dh)), hh = legs === 'panel' ? (yT - 0.05) / n - 0.01 : dh - 0.01; rb(g, wood, bxa, y1 - hh, d / 2 - 0.06, bxa + bw, y1, d / 2 - 0.04, 0.004); cy(g, ikBody('#b8a58c'), bxa + bw / 2, y1 - hh / 2 - 0.01, d / 2 - 0.035, 0.012, 0.012, 0.012, 10).rotation.x = Math.PI / 2; } if (legs !== 'panel') bx(g, wood, bxa, yT - dh * 1, -d / 2 + 0.06, bxa + bw, yT, d / 2 - 0.06); }
      if (nest) { const w2 = w * 0.66, y2 = h * 0.72; if (shape === 'round') { cy(g, top, w * 0.78, 0, 0, w2 / 2, 0.03, w2 / 2, 40).position.y = y2 - 0.03 + 0.015; for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.8; ikRod(g, legM, [w * 0.78 + Math.cos(a) * w2 * 0.38, 0, Math.sin(a) * w2 * 0.38], [w * 0.78 + Math.cos(a) * w2 * 0.3, y2 - 0.03, Math.sin(a) * w2 * 0.3], 0.014, 8); } } }
    },
    ikChair: (g, w, d, h, c, def) => {
      const back = ikP(def, 'back', 'slat'), seatK = ikP(def, 'seat', 'wood'), legs = ikP(def, 'legs', 'tapered'), arms = ikP(def, 'arms', 0), bar = ikP(def, 'bar', 0);
      const sh = back === 'none' ? h : bar ? h * 0.68 : h * 0.54, wood = MATS.wood(c), fab = MATS.fabric(seatK === 'upholstered' ? (lum(c) > 0.7 ? '#cfc9bd' : ikDark(c, 1.15)) : c);
      const frame = legs === 'metal' ? plain('#202123', { roughness: 0.35, metalness: 0.8 }) : wood, hw = w / 2 - 0.025, hd = d / 2 - 0.03, st = seatK === 'upholstered' ? 0.07 : 0.035;
      rb(g, seatK === 'upholstered' ? fab : wood, -w / 2, sh - st, -d / 2, w / 2, sh, d / 2, seatK === 'upholstered' ? 0.03 : 0.012);
      if (seatK === 'upholstered') bx(g, frame, -hw, sh - st - 0.03, -hd, hw, sh - st, hd);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const top = [sx * hw, sh - st, sz * hd], bot = [sx * (hw + 0.025), 0, sz * (hd + 0.035)];
        if (sz < 0 && back !== 'none') ikRod(g, frame, bot, [sx * hw, h - 0.01, -hd - 0.005], legs === 'metal' ? 0.011 : 0.016, 10);
        else ikRod(g, frame, bot, top, legs === 'metal' ? 0.011 : 0.017, 10);
      }
      if (bar) for (const sz of [-1, 1]) ikRod(g, frame, [-hw - 0.02, sh * 0.3, sz * (hd + 0.02)], [hw + 0.02, sh * 0.3, sz * (hd + 0.02)], 0.008, 6);
      const bt = h - sh;
      if (back === 'slat') for (let i = 0; i < 3; i++) bx(g, wood, -hw, sh + bt * (0.45 + i * 0.18), -hd - 0.012, hw, sh + bt * (0.45 + i * 0.18) + 0.05, -hd + 0.006);
      else if (back === 'solid') rb(g, seatK === 'upholstered' ? fab : wood, -hw, sh + bt * 0.35, -hd - 0.02, hw, h, -hd + 0.02, 0.02);
      else if (back === 'bent') { const n = 6, sw = (2 * hw) / n; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n - 0.5, zc = -hd - 0.012 + 0.05 * (4 * t * t - 0.0); bx(g, wood, -hw + i * sw + 0.001, sh + bt * 0.38, zc - 0.011, -hw + (i + 1) * sw - 0.001, h, zc + 0.011); } }
      else if (back === 'rounded') { const o = new T.Mesh(new T.CylinderGeometry(hw * 1.0, hw * 1.0, bt * 0.55, 24, 1, true, Math.PI * 0.6, Math.PI * 0.8), seatK === 'upholstered' ? fab : frame); o.material = (o.material.clone && o.material); o.position.set(0, sh + bt * 0.68, -hd + hw * 0.55); o.rotation.y = 0; g.add(o); const mm = plain(ikDark(c, 1), { side: T.DoubleSide, roughness: 0.7 }); o.material = seatK === 'upholstered' ? new T.MeshStandardMaterial({ color: lum(c) > 0.7 ? '#cfc9bd' : c, roughness: 0.9, side: T.DoubleSide }) : mm; }
      else if (back === 'rattan') { const rt = plain('#b99a6b', { roughness: 0.9 }); bx(g, wood, -hw, sh + bt * 0.38, -hd - 0.012, hw, sh + bt * 0.38 + 0.03, -hd + 0.006); bx(g, wood, -hw, h - 0.03, -hd - 0.012, hw, h, -hd + 0.006); for (let i = 0; i < 6; i++) bx(g, rt, -hw + (i + 0.5) * (2 * hw / 6) - 0.006, sh + bt * 0.38 + 0.03, -hd - 0.008, -hw + (i + 0.5) * (2 * hw / 6) + 0.006, h - 0.03, -hd + 0.002); }
      if (arms) for (const sx of [-1, 1]) { bx(g, wood, sx * (hw + 0.02) - 0.02, sh + 0.17, -hd, sx * (hw + 0.02) + 0.02, sh + 0.2, hd * 0.7); ikRod(g, frame, [sx * (hw + 0.02), sh, hd * 0.65], [sx * (hw + 0.02), sh + 0.17, hd * 0.65], 0.012, 8); }
    },
    ikOfficeChair: (g, w, d, h, c, def) => {
      const back = ikP(def, 'back', 'mesh'), fab = MATS.fabric(lum(c) > 0.8 ? '#8c8f94' : c), blk = plain('#1d1e20', { roughness: 0.45 }), met = plain('#303236', { roughness: 0.35, metalness: 0.8 });
      const sh = Math.min(0.5, h * 0.48), R = Math.min(w, d) / 2;
      cy(g, met, 0, sh - 0.16, 0, 0.022, 0.14, 0.022, 12); cy(g, blk, 0, sh - 0.045, 0, 0.05, 0.025, 0.07, 16);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; ikRod(g, blk, [0, 0.06, 0], [Math.cos(a) * R * 0.95, 0.055, Math.sin(a) * R * 0.95], 0.016, 8); sph(g, blk, Math.cos(a) * R * 0.95, 0.03, Math.sin(a) * R * 0.95, 0.028); }
      cy(g, met, 0, 0.06, 0, 0.03, 0.04, 0.03, 12);
      rb(g, fab, -w * 0.4, sh - 0.075, -d * 0.4, w * 0.4, sh, d * 0.42, 0.035);
      const meshMat = back === 'mesh' ? plain('#2a2c30', { roughness: 0.95 }) : fab;
      const bh = back === 'high' ? h - sh - 0.02 : h - sh - 0.1, bz = -d * 0.4;
      rb(g, meshMat, -w * 0.38, sh + 0.08, bz - 0.04, w * 0.38, sh + 0.08 + bh, bz + 0.0, 0.03).rotation.x = -0.07;
      if (back === 'high') rb(g, fab, -w * 0.2, h - 0.2, bz - 0.06, w * 0.2, h - 0.02, bz - 0.02, 0.03);
      bx(g, blk, -0.02, sh - 0.01, bz + 0.02, 0.02, sh + 0.22, bz + 0.05);
      if (ikP(def, 'arms', 1)) for (const sx of [-1, 1]) { bx(g, blk, sx * w * 0.4 - 0.015, sh + 0.04, -d * 0.1, sx * w * 0.4 + 0.015, sh + 0.2, -d * 0.1 + 0.03); bx(g, blk, sx * w * 0.4 - 0.02, sh + 0.2, -d * 0.2, sx * w * 0.4 + 0.02, sh + 0.225, d * 0.15); }
      if (ikP(def, 'head', 0) && back !== 'high') rb(g, back === 'mesh' ? meshMat : fab, -w * 0.17, sh + 0.08 + bh + 0.01, bz - 0.055, w * 0.17, sh + 0.08 + bh + 0.14, bz - 0.02, 0.03);
    },
    ikBed: (g, w, d, h, c, def) => {
      const head = ikP(def, 'head', 'panel'), base = ikP(def, 'base', 'legs'), kids = ikP(def, 'kids', 0), bunk = ikP(def, 'bunk', 0);
      const wood = MATS.wood(lum(c) < 0.25 ? '#6e4a32' : '#c9a27a'), fab = MATS.fabric(c), linen = MATS.fabric('#efece6'), duvet = MATS.fabric(ikMix(c, '#ffffff', 0.55));
      const frameM = head === 'upholstered' || head === 'wing' ? fab : head === 'metal' ? plain('#26272a', { roughness: 0.4, metalness: 0.8 }) : wood;
      const lh = base === 'platform' ? 0.05 : base === 'storage' ? 0.04 : base === 'metal' ? 0.28 : 0.2, mt = base === 'metal' ? 0.2 : 0.22, W = w, zb = -d / 2, zf = d / 2, yM = lh + (base === 'storage' ? 0.28 : base === 'platform' ? 0.14 : 0.13);
      const bedFrame = (y0) => {
        const fw = W - 0.04;
        rb(g, base === 'storage' || base === 'platform' ? frameM : base === 'metal' ? frameM : wood, -fw / 2, y0 - (base === 'storage' ? 0.28 : base === 'platform' ? 0.14 : 0.13), zb + 0.03, fw / 2, y0, zf - 0.03, 0.012);
        if (base === 'legs' || base === 'metal') for (const sx of [-1, 1]) for (const sz of [-1, 1]) ikLeg(g, base === 'metal' ? 'metal' : 'wood', sx * (fw / 2 - 0.04), sz * (zf - 0.08), y0 - 0.13, base === 'metal' ? 0.016 : 0.032);
        rb(g, linen, -fw / 2 + 0.02, y0, zb + 0.07, fw / 2 - 0.02, y0 + mt, zf - 0.04, 0.05);
        rb(g, duvet, -fw / 2 + 0.005, y0 + mt - 0.02, zb + d * 0.32, fw / 2 - 0.005, y0 + mt + 0.045, zf - 0.02, 0.035);
        duvetFolds(g, duvet, -fw / 2 + 0.02, fw / 2 - 0.02, y0 + mt + 0.045, zb + d * 0.32, zf - 0.03);
        const np = W > 1.3 ? 2 : 1, pw = np === 2 ? (fw - 0.2) / 2 - 0.02 : Math.min(0.5, fw - 0.2);
        for (let i = 0; i < np; i++) { const cx = np === 2 ? (i ? 1 : -1) * ((pw + 0.04) / 2) : 0; rb(g, linen, cx - pw / 2, y0 + mt - 0.01, zb + 0.1, cx + pw / 2, y0 + mt + 0.1, zb + 0.5, 0.04).rotation.x = -0.08; }
      };
      bedFrame(yM);
      const hb = head === 'none' ? 0 : Math.max(0.4, Math.min(h, head === 'wing' || head === 'upholstered' ? 1.15 : 0.95));
      if (head === 'panel' || head === 'upholstered') rb(g, frameM, -W / 2, 0.05, zb - 0.0, W / 2, hb, zb + (head === 'upholstered' ? 0.09 : 0.04), head === 'upholstered' ? 0.04 : 0.012);
      else if (head === 'slat') { for (let i = 0; i < 9; i++) bx(g, wood, -W / 2 + 0.03 + i * ((W - 0.1) / 8), 0.12, zb, -W / 2 + 0.07 + i * ((W - 0.1) / 8), hb, zb + 0.035); bx(g, wood, -W / 2, hb - 0.05, zb, W / 2, hb, zb + 0.045); }
      else if (head === 'metal') { for (const sx of [-1, 1]) cy(g, frameM, sx * (W / 2 - 0.02), 0.0, zb + 0.02, 0.016, hb, 0.016, 10); for (let i = 1; i < 8; i++) cy(g, frameM, -W / 2 + 0.02 + i * ((W - 0.04) / 8), yM - 0.1, zb + 0.02, 0.008, hb - yM + 0.1, 0.008, 6); bx(g, frameM, -W / 2 + 0.02, hb - 0.03, zb + 0.005, W / 2 - 0.02, hb, zb + 0.035); }
      else if (head === 'wing') { rb(g, frameM, -W / 2 - 0.12, 0.05, zb, W / 2 + 0.12, hb, zb + 0.1, 0.05); for (const sx of [-1, 1]) rb(g, frameM, sx * (W / 2 + 0.05) - 0.06, 0.05, zb, sx * (W / 2 + 0.05) + 0.06, hb * 0.72, zb + 0.5, 0.04); }
      if (bunk || kids === 2) { const y2 = 1.3; bedFrame(y2); for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(g, wood, sx * (W / 2 - 0.03), 0, sz * (zf - 0.04), 0.025, y2 + 0.5, 0.025, 8); }
      else if (kids) { for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(g, wood, sx * (W / 2 - 0.02), 0, sz * (zf - 0.03), 0.02, 1.1, 0.02, 8); for (const sz of [-1, 1]) ikRod(g, wood, [-W / 2 + 0.02, 1.1, sz * (zf - 0.03)], [0, 1.28, sz * (zf - 0.03)], 0.018, 6), ikRod(g, wood, [W / 2 - 0.02, 1.1, sz * (zf - 0.03)], [0, 1.28, sz * (zf - 0.03)], 0.018, 6); }
    },
  });

  /* ---------- spintos, komodos, lentynos ---------- */
  const ikHandle = (g, kind, x, y, z, vertical) => {
    const m = plain('#b8a58c', { roughness: 0.3, metalness: 0.85 });
    if (kind === 'knob') { sph(g, m, x, y, z + 0.012, 0.011); return; }
    const L = 0.12; ikRod(g, m, vertical ? [x, y - L / 2, z + 0.02] : [x - L / 2, y, z + 0.02], vertical ? [x, y + L / 2, z + 0.02] : [x + L / 2, y, z + 0.02], 0.005, 6);
    ikRod(g, m, [x, y, z], [x, y, z + 0.02], 0.004, 6);
  };
  Object.assign(FURN, {
    ikCabinet: (g, w, d, h, c, def) => {
      const doors = ikP(def, 'doors', 0), drawers = ikP(def, 'drawers', 0), cols = ikP(def, 'cols', 1), doorK = ikP(def, 'door', 'flat'), legs = ikP(def, 'legs', 'legs'), open = ikP(def, 'open', 0), tall = ikP(def, 'tall', 0), vanity = def.ik && def.ik.type === 'vanity', basin = ikP(def, 'basin', 0), round = ikP(def, 'round', 0), low = ikP(def, 'low', 0), rail = ikP(def, 'rail', 0);
      const wood = MATS.wood(c), body = wood, dark = plain('#242527', { roughness: 0.5 });
      const lh = legs === 'legs' ? Math.min(0.16, h * 0.18) : legs === 'plinth' ? Math.min(0.08, h * 0.05) : 0, top = h, x0 = -w / 2, x1 = w / 2, zb = -d / 2, zf = d / 2, gap = 0.003, handleKind = tall || doors > 3 ? 'bar' : 'knob';
      if (round) { cy(g, wood, 0, lh, 0, Math.min(w, d) / 2, top - lh, Math.min(w, d) / 2, 40); for (const a of [0.8, 2.4, 4.0, 5.5]) ikLeg(g, 'wood', Math.cos(a) * w * 0.34, Math.sin(a) * w * 0.34, lh, 0.02); sph(g, plain('#b8a58c', { metalness: 0.8, roughness: 0.3 }), 0, top * 0.7, zf + 0.0, 0.015); return; }
      if (legs === 'legs') for (const sx of [-1, 1]) for (const sz of [-1, 1]) ikLeg(g, 'wood', sx * (w / 2 - 0.06), sz * (d / 2 - 0.06), lh, 0.026);
      if (legs === 'plinth') bx(g, dark, x0 + 0.02, 0, zb + 0.02, x1 - 0.02, lh, zf - 0.04);
      const yb = lh, bodyH = top - lh;
      if (open) { // atvira (lentynos)
        const sv = ikP(def, 'shelves', tall ? 5 : 2);
        bx(g, body, x0, yb, zb, x0 + 0.02, top, zf); bx(g, body, x1 - 0.02, yb, zb, x1, top, zf); bx(g, body, x0, yb, zb, x1, yb + 0.02, zf); bx(g, body, x0, top - 0.02, zb, x1, top, zf); bx(g, body, x0, yb, zb, x1, top, zb + 0.008);
        if (rail) { cy(g, plain('#aaa', { metalness: 0.9, roughness: 0.3 }), 0, top - 0.12, 0, 0.01, 0.0, 0.01, 8); const r = new T.Mesh(cylGeo(0.011, 0.011, w - 0.06, 8), plain('#9a9ca0', { metalness: 0.9, roughness: 0.3 })); r.rotation.z = Math.PI / 2; r.position.set(0, top - 0.1, 0); g.add(r); const R = rng(hashStr(def.id || 'rail')); for (let i = 0; i < 9; i++) bx(g, MATS.fabric(['#cfc9bd', '#8c8f94', '#3e4a5c', '#b0623f'][Math.floor(R() * 4)]), -w / 2 + 0.06 + i * ((w - 0.12) / 9), top - 0.95, -0.12, -w / 2 + 0.06 + i * ((w - 0.12) / 9) + 0.03, top - 0.1, 0.12); }
        for (let i = 1; i <= sv; i++) bx(g, body, x0, yb + (bodyH * i) / (sv + 1) - 0.01, zb, x1, yb + (bodyH * i) / (sv + 1) + 0.01, zf);
        return;
      }
      rb(g, body, x0, yb, zb, x1, top, zf - 0.02, 0.008); // korpusas
      const rich = TIER !== 'eco' && QL() !== 'low';
      if (rich && !vanity) bx(g, dark, x0 + 0.004, yb + 0.004, zf - 0.0205, x1 - 0.004, top - 0.004, zf - 0.0185); // tamsus fonas – siūlės tarp durelių ir stalčių
      if (vanity) { // stalviršis, praustuvas ir maišytuvas
        rb(g, plain('#ecebe7', { roughness: 0.15 }), x0 - 0.01, top - 0.03, zb - 0.01, x1 + 0.01, top + 0.01, zf + 0.012, 0.006);
        const nb = Math.max(1, basin || 1), bw = Math.min(0.5, (w - 0.1) / nb - 0.06);
        for (let i = 0; i < nb; i++) { const cx = nb === 1 ? 0 : (i ? 1 : -1) * w * 0.25; const o = cy(g, MATS.ceramic(), cx, top + 0.005, 0.0, bw / 2, 0.012, bw / 2 * 0.95, 32); o.scale.z = 0.8; cy(g, plain('#cfd2d4', { roughness: 0.1 }), cx, top + 0.017, 0, bw / 2 * 0.78, 0.001, bw / 2 * 0.78, 28).scale.z = 0.8; const ch = MATS.chrome(); cy(g, ch, cx, top + 0.01, zb + 0.06, 0.016, 0.16, 0.012, 12); ikRod(g, ch, [cx, top + 0.17, zb + 0.06], [cx, top + 0.15, zb + 0.14], 0.01, 8); }
      }
      const fy0 = yb + 0.006, fy1 = top - 0.006 - (vanity ? 0.03 : 0), fz = zf - 0.02;
      const doorsN = Math.max(0, doors), mixed = doorsN > 0 && drawers > 0 && cols >= 1;
      const drawerW = mixed ? w * 0.45 : drawers ? w : 0, doorW = w - drawerW;
      if (drawers) { // stalčių stulpeliai
        const cN = mixed ? 1 : Math.max(1, cols), cwid = drawerW / cN, rowsN = Math.max(1, drawers);
        for (let ci = 0; ci < cN; ci++) for (let ri = 0; ri < rowsN; ri++) {
          const fa = x0 + ci * cwid + gap, fb = x0 + (ci + 1) * cwid - gap, ya = fy0 + ((fy1 - fy0) * ri) / rowsN + gap, yb2 = fy0 + ((fy1 - fy0) * (ri + 1)) / rowsN - gap;
          rb(g, wood, fa, ya, fz, fb, yb2, fz + 0.02, 0.004); if (doorK === 'frame') { bx(g, ikBody(ikDark(c, 0.86), { roughness: 0.7 }), fa + 0.04, ya + 0.03, fz + 0.02, fb - 0.04, yb2 - 0.03, fz + 0.0215); }
          ikHandle(g, handleKind === 'bar' ? 'bar' : 'knob', (fa + fb) / 2, (ya + yb2) / 2 + (yb2 - ya) * 0.12, fz + 0.02, false);
        }
      }
      if (doorsN) {
        const xs = x0 + drawerW, dw = doorW / doorsN, sl = doorK === 'slide' || doorK === 'mirror';
        if (sl) { bx(g, dark, x0, top - 0.02, fz - 0.02, x1, top, fz + 0.03); bx(g, dark, x0, yb, fz - 0.02, x1, yb + 0.02, fz + 0.03); }
        for (let i = 0; i < doorsN; i++) {
          const fa = xs + i * dw + (sl ? -0.01 : gap), fb = xs + (i + 1) * dw - (sl ? -0.01 : gap), z0 = sl ? fz - 0.005 + (i % 2) * 0.022 : fz;
          const dm = doorK === 'mirror' ? cached('ikmirror', () => new T.MeshStandardMaterial({ color: '#dde5e9', metalness: 0.55, roughness: 0.06 })) : doorK === 'glass' ? MATS.glass() : wood, ya = fy0 + (sl ? 0.02 : 0), yb2 = fy1 - (sl ? 0.02 : 0);
          if (doorK === 'glass') { bx(g, wood, fa, ya, z0, fa + 0.03, yb2, z0 + 0.02); bx(g, wood, fb - 0.03, ya, z0, fb, yb2, z0 + 0.02); bx(g, wood, fa, ya, z0, fb, ya + 0.03, z0 + 0.02); bx(g, wood, fa, yb2 - 0.03, z0, fb, yb2, z0 + 0.02); bx(g, dm, fa + 0.03, ya + 0.03, z0 + 0.008, fb - 0.03, yb2 - 0.03, z0 + 0.012); }
          else if (doorK === 'slat') { rb(g, dark, fa, ya, z0, fb, yb2, z0 + 0.012, 0.003); const n = Math.max(4, Math.round((fb - fa) / 0.04)); for (let k = 0; k < n; k++) bx(g, wood, fa + k * ((fb - fa) / n) + 0.004, ya + 0.01, z0 + 0.012, fa + (k + 1) * ((fb - fa) / n) - 0.004, yb2 - 0.01, z0 + 0.03); }
          else if (doorK === 'frame') { rb(g, wood, fa, ya, z0, fb, yb2, z0 + 0.02, 0.004); bx(g, ikBody(ikDark(c, 0.88), { roughness: 0.7 }), fa + 0.05, ya + 0.05, z0 + 0.02, fb - 0.05, yb2 - 0.05, z0 + 0.0215); }
          else { rb(g, dm, fa, ya, z0, fb, yb2, z0 + 0.02, 0.004); if (rich && doorK === 'flat' && fb - fa > 0.22 && yb2 - ya > 0.3) { const gv = plain(ikDark(c, 0.7), { roughness: 0.8 }), e = 0.035, tz = z0 + 0.0202; bx(g, gv, fa + e, ya + e, z0 + 0.0195, fb - e, ya + e + 0.002, tz); bx(g, gv, fa + e, yb2 - e - 0.002, z0 + 0.0195, fb - e, yb2 - e, tz); bx(g, gv, fa + e, ya + e, z0 + 0.0195, fa + e + 0.002, yb2 - e, tz); bx(g, gv, fb - e - 0.002, ya + e, z0 + 0.0195, fb - e, yb2 - e, tz); } }
          if (!sl) ikHandle(g, handleKind, i % 2 ? fa + 0.04 : fb - 0.04, tall ? (ya + yb2) / 2 : yb2 - 0.1, z0 + 0.02, tall);
          else bx(g, plain('#2a2b2e', { metalness: 0.7 }), (i % 2 ? fa + 0.03 : fb - 0.03) - 0.004, (ya + yb2) / 2 - 0.12, z0 + 0.02, (i % 2 ? fa + 0.03 : fb - 0.03) + 0.004, (ya + yb2) / 2 + 0.12, z0 + 0.026);
        }
      }
      if (rich && !vanity) { // viršaus plokštė su iškyša, aukštoms spintoms – karnizas ir apatinė juostelė
        if (tall || h > 1.5) { bx(g, wood, x0 - 0.015, top - 0.01, zb - 0.01, x1 + 0.015, top + 0.04, zf + 0.012); bx(g, wood, x0 - 0.008, top - 0.045, zb - 0.005, x1 + 0.008, top - 0.01, zf + 0.006); }
        else bx(g, wood, x0 - 0.012, top - 0.004, zb - 0.006, x1 + 0.012, top + 0.02, zf + 0.012);
      }
    },
    ikShelf: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'grid'), wood = MATS.wood(c), n = Math.max(1, ikP(def, 'shelves', 4)), cols = Math.max(1, ikP(def, 'cols', 1)), t = 0.022, R = rng(hashStr(def.id || 'shelf')), x0 = -w / 2, x1 = w / 2, zb = -d / 2, zf = d / 2;
      const books = (xa, xb, y, dep, hmax) => { let x = xa + 0.01; const pal = ['#8c8f94', '#3e4a5c', '#b0623f', '#d8cbb6', '#6f7d5c', '#2d2e30', '#e9e6df', '#c9a27a']; while (x < xb - 0.03) { const bw = 0.02 + R() * 0.025, bh = Math.min(hmax - 0.03, 0.18 + R() * 0.14); if (R() < 0.12) { x += 0.05 + R() * 0.1; continue; } bx(g, plain(pal[Math.floor(R() * pal.length)], { roughness: 0.8 }), x, y, zb + 0.03, x + bw, y + bh, zb + 0.03 + Math.min(dep - 0.06, 0.14 + R() * 0.08)); x += bw + 0.002; } };
      if (kind === 'float') { const tk = ikP(def, 'thick', 0) ? 0.085 : 0.04; for (let i = 0; i < n; i++) bx(g, wood, x0, i * (h / n) - 0.0, zb, x1, i * (h / n) + tk, zf); return; }
      if (kind === 'bracket') { bx(g, wood, x0, 0.05, zb, x1, 0.075, zf); for (const sx of [-0.7, 0.7]) { const x = sx * w / 2 * 0.8; bx(g, ikBody('#202123'), x - 0.008, 0.0, zb, x + 0.008, 0.05, zb + 0.01); bx(g, ikBody('#202123'), x - 0.008, 0.045, zb, x + 0.008, 0.05, zf - 0.02); } return; }
      if (kind === 'hooks') { rb(g, wood, x0, 0, zb, x1, h, zb + 0.02, 0.006); const hk = Math.max(3, Math.round(w / 0.18)); for (let i = 0; i < hk; i++) { const x = x0 + (i + 0.5) * (w / hk); ikRod(g, ikBody('#202123', { metalness: 0.7 }), [x, h * 0.72, zb + 0.02], [x, h * 0.72, zb + 0.07], 0.007, 6); sph(g, ikBody('#202123'), x, h * 0.72, zb + 0.075, 0.013); } if (ikP(def, 'shelf', 0)) bx(g, wood, x0, h * 0.9, zb, x1, h * 0.9 + 0.025, zb + Math.max(0.12, d * 0.8)); return; }
      if (kind === 'ladder') {
        const lean = Math.min(0.28, d * 0.9);
        for (const sx of [-1, 1]) ikRod(g, wood, [sx * (w / 2 - 0.02), 0, zf - 0.02], [sx * (w / 2 - 0.02), h, zb + 0.02], 0.02, 8);
        for (let i = 0; i < n; i++) { const y = 0.2 + (h - 0.3) * (i / Math.max(1, n - 1)), k = 1 - y / h, dep = Math.max(0.06, (zf - zb) * k * 0.9 + 0.05); bx(g, wood, x0 + 0.01, y, zb + (1 - k) * (zf - zb) * 0 + 0.02 + (y / h) * 0, x1 - 0.01, y + 0.03, zb + 0.02 + Math.min(d, dep)); }
        return;
      }
      if (kind === 'metal') { const m = plain('#1d1e20', { roughness: 0.4, metalness: 0.8 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, m, sx * (w / 2 - 0.015) - 0.013, 0, sz * (d / 2 - 0.015) - 0.013, sx * (w / 2 - 0.015) + 0.013, h, sz * (d / 2 - 0.015) + 0.013); for (let i = 0; i <= n; i++) { const y = 0.05 + (h - 0.07) * (i / n); bx(g, wood, x0, y, zb, x1, y + 0.03, zf); if (i < n) books(x0, x1, y + 0.03, d, (h - 0.07) / n - 0.03); } for (const sz of [-1, 1]) bx(g, m, x0, 0.3, sz * (d / 2 - 0.015) - 0.004, x1, 0.32, sz * (d / 2 - 0.015) + 0.004); return; }
      // grid / book
      bx(g, wood, x0, 0, zb, x0 + t, h, zf); bx(g, wood, x1 - t, 0, zb, x1, h, zf); bx(g, wood, x0, 0.06, zb, x1, 0.06 + t, zf); bx(g, wood, x0, h - t, zb, x1, h, zf); bx(g, wood, x0, 0, zb, x1, h, zb + 0.008);
      bx(g, ikBody('#202123', { roughness: 0.6 }), x0 + t, 0, zb + 0.02, x1 - t, 0.06, zf - 0.04);
      for (let i = 1; i <= cols - 1; i++) bx(g, wood, x0 + (i * w) / cols - t / 2, 0.06, zb, x0 + (i * w) / cols + t / 2, h - t, zf);
      const hh = h - 0.06 - t;
      for (let i = 1; i < n; i++) bx(g, wood, x0 + t, 0.06 + t + (hh * i) / n - t / 2, zb, x1 - t, 0.06 + t + (hh * i) / n + t / 2, zf);
      const doorRows = ikP(def, 'doors', 0) ? 2 : 0;
      for (let i = 0; i < n && ikP(def, 'books', 1); i++) { const y = 0.06 + t + (hh * i) / n + (i ? t / 2 : 0); if (R() < 0.7 || kind === 'book') for (let ci = 0; ci < cols; ci++) if (R() < 0.75) books(x0 + t + (ci * (w - 2 * t)) / cols, x0 + t + ((ci + 1) * (w - 2 * t)) / cols, y, d, hh / n - 0.02); }
      if (doorRows) for (let ci = 0; ci < cols; ci++) { rb(g, wood, x0 + t + (ci * (w - 2 * t)) / cols + 0.003, 0.07, zf - 0.015, x0 + t + ((ci + 1) * (w - 2 * t)) / cols - 0.003, 0.06 + hh * 0.42, zf + 0.005, 0.004); sph(g, plain('#b8a58c', { metalness: 0.8, roughness: 0.3 }), x0 + t + ((ci + 0.5) * (w - 2 * t)) / cols, 0.06 + hh * 0.3, zf + 0.012, 0.011); }
    },
  });

  /* ================= DEKORACIJOS ================= */
  const IK_PAL = [['#d8cbb6', '#b0623f', '#3e4a5c', '#f2efe8', '#6f7d5c'], ['#2b2b2c', '#d9b26a', '#f2efe8', '#8c8f94', '#b0623f'], ['#cfd6d8', '#6e8c8a', '#f2efe8', '#3e4a5c', '#d8cbb6'], ['#e9d8c4', '#c58f6a', '#8a5a4a', '#f2efe8', '#6f7d5c'], ['#f2efe8', '#d9a6a0', '#8c8f94', '#2d2e30', '#d8cbb6'], ['#1f3a5f', '#d8b84a', '#f2efe8', '#6e8c8a', '#b0623f']];
  function ikArtTex(seed, motif, aspect) {
    return cached('ikart|' + seed + '|' + motif + '|' + aspect.toFixed(2), () => {
      const W = 256, Hh = Math.max(64, Math.round(256 / aspect)), cv = document.createElement('canvas'); cv.width = W; cv.height = Hh;
      const x = cv.getContext('2d'), R = rng(hashStr(seed + motif)), pal = IK_PAL[Math.floor(R() * IK_PAL.length)], pick = () => pal[Math.floor(R() * pal.length)];
      x.fillStyle = pal[3]; x.fillRect(0, 0, W, Hh);
      if (motif === 'blocks') { const cs = 3 + Math.floor(R() * 2); let xx = 0; for (let i = 0; i < cs; i++) { const ww = (W / cs) * (0.7 + R() * 0.6); let yy = 0; const rs = 2 + Math.floor(R() * 2); for (let j = 0; j < rs; j++) { const hh = (Hh / rs) * (0.7 + R() * 0.6); x.fillStyle = pick(); x.fillRect(xx, yy, ww, hh); yy += hh; } xx += ww; } }
      else if (motif === 'circles') { for (let i = 0; i < 5; i++) { x.fillStyle = pick(); x.globalAlpha = 0.55 + R() * 0.4; x.beginPath(); x.arc(W * (0.15 + R() * 0.7), Hh * (0.2 + R() * 0.6), Hh * (0.14 + R() * 0.28), 0, Math.PI * 2); x.fill(); } x.globalAlpha = 1; }
      else if (motif === 'lines') { x.lineWidth = 3 + R() * 3; for (let i = 0; i < 11; i++) { x.strokeStyle = pick(); x.beginPath(); const y0 = (i + 0.5) * (Hh / 11); x.moveTo(0, y0); for (let k = 0; k <= 8; k++) x.lineTo((k / 8) * W, y0 + Math.sin(k * 0.9 + i) * Hh * 0.05); x.stroke(); } }
      else if (motif === 'land') { const sky = x.createLinearGradient(0, 0, 0, Hh * 0.6); sky.addColorStop(0, pal[3]); sky.addColorStop(1, pal[0]); x.fillStyle = sky; x.fillRect(0, 0, W, Hh); x.fillStyle = pick(); x.globalAlpha = 0.9; x.beginPath(); x.arc(W * (0.3 + R() * 0.4), Hh * 0.42, Hh * 0.13, 0, Math.PI * 2); x.fill(); x.globalAlpha = 1; for (let i = 0; i < 4; i++) { x.fillStyle = pal[(i + 1) % 5]; x.beginPath(); x.moveTo(0, Hh); x.lineTo(0, Hh * (0.55 + i * 0.1)); for (let k = 1; k <= 6; k++) x.lineTo((k / 6) * W, Hh * (0.5 + i * 0.1) + Math.sin(k * 1.7 + i * 2) * Hh * 0.06); x.lineTo(W, Hh); x.closePath(); x.fill(); } }
      else if (motif === 'arches') { const n = 4; for (let i = 0; i < n; i++) { x.fillStyle = pick(); const aw = W / (n + 1) * 0.9, ax = (i + 0.6) * (W / (n + 0.4)); x.beginPath(); x.moveTo(ax - aw / 2, Hh * 0.95); x.lineTo(ax - aw / 2, Hh * 0.45); x.arc(ax, Hh * 0.45, aw / 2, Math.PI, 0); x.lineTo(ax + aw / 2, Hh * 0.95); x.closePath(); x.fill(); } }
      else if (motif === 'sun') { const g1 = x.createLinearGradient(0, 0, 0, Hh); g1.addColorStop(0, pal[3]); g1.addColorStop(1, pal[0]); x.fillStyle = g1; x.fillRect(0, 0, W, Hh); x.fillStyle = pal[1]; x.beginPath(); x.arc(W * 0.5, Hh * 0.58, Hh * 0.26, 0, Math.PI * 2); x.fill(); x.fillStyle = pal[2]; x.fillRect(0, Hh * 0.58, W, Hh * 0.42); x.fillStyle = pal[3]; for (let i = 0; i < 4; i++) x.fillRect(W * 0.2, Hh * (0.64 + i * 0.08), W * 0.6, Hh * 0.018); }
      else if (motif === 'dots') { const n = 6, m = 4; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { x.fillStyle = (i + j) % 3 === 0 ? pal[1] : (i + j) % 3 === 1 ? pal[0] : pal[4]; x.beginPath(); x.arc(W * (i + 0.5) / n, Hh * (j + 0.5) / m, Math.min(W / n, Hh / m) * (0.22 + 0.12 * R()), 0, Math.PI * 2); x.fill(); } }
      else if (motif === 'mountains') { const sky = x.createLinearGradient(0, 0, 0, Hh); sky.addColorStop(0, pal[3]); sky.addColorStop(1, pal[0]); x.fillStyle = sky; x.fillRect(0, 0, W, Hh); [[0.55, pal[4], 0.7], [0.7, pal[2], 0.9], [0.85, pal[1], 1.1]].forEach(([yb, col, a], k) => { x.fillStyle = col; x.globalAlpha = 0.9; x.beginPath(); x.moveTo(0, Hh); let px = -W * 0.1; x.lineTo(px, Hh * yb + 20); while (px < W * 1.1) { const pw = W * (0.2 + R() * 0.25); x.lineTo(px + pw / 2, Hh * (yb - 0.18 * a * (0.6 + R() * 0.6))); x.lineTo(px + pw, Hh * yb + 10); px += pw; } x.lineTo(W, Hh); x.fill(); }); x.globalAlpha = 1; }
      else if (motif === 'bars') { const n = 9; for (let i = 0; i < n; i++) { x.fillStyle = [pal[0], pal[1], pal[2], pal[4]][i % 4]; const bh = Hh * (0.35 + 0.55 * R()); x.fillRect(W * (i + 0.12) / n, Hh - bh - Hh * 0.05, W * 0.76 / n, bh); } }
      else if (motif === 'orbs') { const g1 = x.createLinearGradient(0, 0, W, Hh); g1.addColorStop(0, pal[0]); g1.addColorStop(1, pal[3]); x.fillStyle = g1; x.fillRect(0, 0, W, Hh); for (let i = 0; i < 4; i++) { x.fillStyle = pick(); x.globalAlpha = 0.45; x.beginPath(); x.arc(W * (0.2 + 0.2 * i), Hh * (0.35 + 0.3 * R()), Hh * (0.25 + 0.15 * R()), 0, Math.PI * 2); x.fill(); } x.globalAlpha = 1; }
      else if (motif === 'grid') { x.fillStyle = pal[3]; x.fillRect(0, 0, W, Hh); const xs = [0, W * 0.3, W * 0.62, W], ys = [0, Hh * 0.35, Hh * 0.72, Hh]; [[0, 0, pal[1]], [2, 1, pal[2]], [1, 2, pal[4]], [2, 2, pal[0]]].forEach(([i, j, col]) => { x.fillStyle = col; x.fillRect(xs[i], ys[j], xs[i + 1] - xs[i], ys[j + 1] - ys[j]); }); x.fillStyle = pal[3] === '#f2efe8' ? '#2d2e30' : '#2d2e30'; xs.slice(1, -1).forEach((v) => x.fillRect(v - 2, 0, 4, Hh)); ys.slice(1, -1).forEach((v) => x.fillRect(0, v - 2, W, 4)); }
      else if (motif === 'waves') { for (let r = 0; r < 7; r++) { x.fillStyle = [pal[0], pal[2], pal[4], pal[1]][r % 4]; x.beginPath(); x.moveTo(0, Hh); for (let k = 0; k <= 24; k++) x.lineTo(W * k / 24, Hh * (0.25 + r * 0.1) + Math.sin(k * 0.5 + r) * Hh * 0.05); x.lineTo(W, Hh); x.fill(); } }
      else if (motif === 'arcs') { x.fillStyle = pal[3]; x.fillRect(0, 0, W, Hh); for (let i = 5; i >= 1; i--) { x.fillStyle = [pal[0], pal[1], pal[4], pal[2], pal[0]][i - 1]; x.beginPath(); x.arc(W * 0.5, Hh * 1.0, Hh * 0.18 * i, Math.PI, 0); x.fill(); } }
      else { x.strokeStyle = pal[4]; x.lineWidth = 3; x.beginPath(); x.moveTo(W * 0.5, Hh); x.quadraticCurveTo(W * 0.45, Hh * 0.5, W * 0.5, Hh * 0.08); x.stroke(); for (let i = 0; i < 8; i++) { const yy = Hh * (0.9 - i * 0.1), sd = i % 2 ? 1 : -1; x.fillStyle = i % 3 ? pal[4] : pal[1]; x.beginPath(); x.ellipse(W * 0.5 + sd * W * 0.12, yy, W * 0.11, Hh * 0.04, sd * 0.5, 0, Math.PI * 2); x.fill(); } }
      const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const m = new T.MeshStandardMaterial({ map: t, roughness: 0.8 }); return m;
    });
  }
  Object.assign(FURN, {
    ikArt: (g, w, d, h, c, def, it) => {
      const motif = ikP(def, 'motif', 'blocks'), fm = c && lum(c) > 0.9 ? plain('#f2f2ef', { roughness: 0.5 }) : /^#d9b26a$/i.test(c) ? plain('#d9b26a', { roughness: 0.3, metalness: 0.85 }) : plain(c, { roughness: 0.45, metalness: lum(c) > 0.55 && lum(c) < 0.8 ? 0.6 : 0.1 });
      const fw = Math.max(0.018, Math.min(0.05, Math.min(w, h) * 0.06)), dz = Math.max(0.02, Math.min(d, 0.04)), z0 = -d / 2, mat = Math.min(0.05, Math.min(w, h) * 0.08);
      bx(g, fm, -w / 2, 0, z0, w / 2, fw, z0 + dz); bx(g, fm, -w / 2, h - fw, z0, w / 2, h, z0 + dz); bx(g, fm, -w / 2, fw, z0, -w / 2 + fw, h - fw, z0 + dz); bx(g, fm, w / 2 - fw, fw, z0, w / 2, h - fw, z0 + dz);
      bx(g, plain('#f5f3ee', { roughness: 0.9 }), -w / 2 + fw, fw, z0 + 0.003, w / 2 - fw, h - fw, z0 + 0.006);
      const iw = w - 2 * fw - 2 * mat, ih = h - 2 * fw - 2 * mat, tm = ikArtTex((def && def.id) || 'art', motif, iw / ih);
      const o = new T.Mesh(new T.PlaneGeometry(iw, ih), tm); o.position.set(0, h / 2, z0 + 0.0075); g.add(o);
    },
    /* ---------- SANTECHNIKA: praustuvai ir unitazai ---------- */
    ikBasin: (g, w, d, h, c, def) => {
      const st = ikP(def, 'style', 'pedestal'), cer = plain(c || '#f4f3ef', { roughness: 0.12 }), ch = MATS.chrome(), z0 = -d / 2;
      const tap = (x, y, z) => { cy(g, ch, x, y, z, 0.014, 0.12); ikTube(g, ch, [[x, y + 0.11, z], [x, y + 0.17, z + 0.02], [x, y + 0.17, z + 0.1], [x, y + 0.12, z + 0.14]], 0.011, 16); };
      if (st === 'pedestal') {
        const bw = w / 2, top = h;
        ikLathe(g, cer, [[0.001, 0.0], [0.06, 0.0], [0.065, 0.03], [0.045, 0.1], [0.04, top - 0.25], [0.06, top - 0.12], [0.1, top - 0.06]], 0, 0, z0 + 0.12, 28);
        const bowl = bx(g, cer, -bw, top - 0.14, z0, bw, top - 0.015, z0 + d * 0.98); bowl.scale.set(1, 1, 1);
        bx(g, plain('#dcdbd6', { roughness: 0.25 }), -bw + 0.04, top - 0.016, z0 + 0.1, bw - 0.04, top - 0.012, z0 + d * 0.92);
        bx(g, cer, -bw, top - 0.015, z0, bw, top + 0.045, z0 + 0.05);
        cy(g, ch, 0, top - 0.012, z0 + 0.12, 0.022, 0.004);
        tap(0, top + 0.045, z0 + 0.05);
      } else if (st === 'hung') {
        const bw = w / 2, y = h - 0.18;
        bx(g, cer, -bw, y, z0, bw, y + 0.16, z0 + d);
        bx(g, plain('#dcdbd6', { roughness: 0.25 }), -bw + 0.035, y + 0.158, z0 + 0.06, bw - 0.035, y + 0.162, z0 + d - 0.04);
        cy(g, cer, 0, y - 0.12, z0 + 0.07, 0.035, 0.12, 0.045, 14);
        ikTube(g, ch, [[0, y - 0.1, z0 + 0.07], [0, y - 0.18, z0 + 0.1], [0, y - 0.3, z0 + 0.08]], 0.014, 12);
        tap(0, y + 0.16, z0 + 0.04);
      } else if (st === 'vessel') {
        const top = h - 0.12, wood = MATS.wood('#a98763');
        bx(g, wood, -w / 2, top - 0.04, z0, w / 2, top, z0 + d);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => bx(g, plain('#1d1d1f', { roughness: 0.5 }), a * (w / 2 - 0.04) - 0.012, 0, z0 + (b < 0 ? 0.03 : d - 0.05), a * (w / 2 - 0.04) + 0.012, top - 0.04, z0 + (b < 0 ? 0.05 : d - 0.03)));
        ikLathe(g, cer, [[0.001, 0.0], [0.07, 0.0], [0.15, 0.04], [0.19, 0.1], [0.2, 0.14], [0.185, 0.145], [0.18, 0.11], [0.12, 0.05], [0.001, 0.03]], 0, top, z0 + d * 0.55, 32);
        tap(0, top, z0 + 0.06);
      } else { // 'counter' – siauras sieninis praustuvas su rankšluosčių strype
        const bw = w / 2, y = h - 0.2;
        bx(g, cer, -bw, y, z0, bw, y + 0.2, z0 + d);
        bx(g, plain('#dcdbd6', { roughness: 0.25 }), -bw + 0.04, y + 0.198, z0 + 0.1, bw - 0.04, y + 0.202, z0 + d - 0.04);
        ikRod(g, ch, [-bw + 0.02, y + 0.12, z0 + d + 0.04], [bw - 0.02, y + 0.12, z0 + d + 0.04], 0.008, 8);
        tap(0, y + 0.2, z0 + 0.05);
      }
    },
    ikToilet: (g, w, d, h, c, def) => {
      const st = ikP(def, 'style', 'floor'), cer = plain(c || '#f4f3ef', { roughness: 0.12 }), z0 = -d / 2, btn = plain('#c9ccce', { roughness: 0.2, metalness: 0.6 });
      const bowl = (y0, zc, len) => {
        const b = cy(g, cer, 0, y0 + 0.02, zc, 0.13, 0.36, 0.19, 28); b.scale.z = len / 0.38;
        const rim = cy(g, plain('#ededea', { roughness: 0.2 }), 0, y0 + 0.4 - 0.02, zc, 0.195, 0.03, 0.195, 28); rim.scale.z = len / 0.39;
        cy(g, plain('#e2e1dc', { roughness: 0.25 }), 0, y0 + 0.4 + 0.005, zc, 0.15, 0.004, 0.15, 24).scale.z = len / 0.31;
      };
      if (st === 'floor') { // pastatomas su bakeliu
        bowl(0, z0 + 0.35, 0.52);
        cy(g, cer, 0, 0, z0 + 0.38, 0.1, 0.05, 0.13, 18).scale.z = 1.4;
        bx(g, cer, -0.19, 0.4, z0 + 0.02, 0.19, 0.82, z0 + 0.2);
        bx(g, btn, -0.045, 0.82, z0 + 0.09, 0.045, 0.835, z0 + 0.13);
      } else if (st === 'wall') { // kabinamas su dengtu bakeliu
        bowl(0.18, z0 + 0.35, 0.52);
        bx(g, plain('#eceae5', { roughness: 0.7 }), -0.2, 0, z0, 0.2, 1.0, z0 + 0.14);
        bx(g, plain('#222', { roughness: 0.3 }), -0.1, 0.9, z0 + 0.14, 0.1, 0.98, z0 + 0.145);
      } else { // „back-to-wall“ – pastatomas, bakelis paslėptas
        bowl(0, z0 + 0.35, 0.54);
        bx(g, cer, -0.2, 0, z0 + 0.0, 0.2, 0.4, z0 + 0.5);
        bx(g, cer, -0.2, 0.4, z0, 0.2, 0.86, z0 + 0.16);
        bx(g, btn, -0.045, 0.86, z0 + 0.06, 0.045, 0.875, z0 + 0.12);
      }
    },
    ikMirror: (g, w, d, h, c, def) => {
      const shape = ikP(def, 'shape', 'rect'), fm = plain(c, { roughness: 0.4, metalness: lum(c) > 0.5 && lum(c) < 0.8 ? 0.7 : 0.15 }), mir = cached('ikmirror', () => new T.MeshStandardMaterial({ color: '#dde5e9', metalness: 0.55, roughness: 0.06 })), fw = 0.022, z0 = -d / 2, dz = Math.max(0.02, d);
      if (shape === 'round' || shape === 'oval') {
        const R = Math.min(w, h) / 2, sx = shape === 'oval' ? w / h : 1, hh = shape === 'oval' ? h / 2 : R;
        const m = new T.Mesh(cylGeo(hh, hh, 0.006, 48), mir); m.rotation.x = Math.PI / 2; m.position.set(0, h / 2, z0 + dz - 0.004); m.scale.x = shape === 'oval' ? w / h : 1; g.add(m);
        const r = new T.Mesh(new T.TorusGeometry(hh, fw / 2, 10, 56), fm); r.position.set(0, h / 2, z0 + dz - 0.01); r.scale.x = shape === 'oval' ? w / h : 1; g.add(r);
        bx(g, plain('#222', { roughness: 0.8 }), -0.001, 0, z0, 0.001, 0.001, z0 + 0.001);
        return;
      }
      const sh = new T.Shape(); const arch = shape === 'arch' || shape === 'floor';
      sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); if (arch) { sh.lineTo(w / 2, h - w / 2); sh.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); } else { sh.lineTo(w / 2, h); sh.lineTo(-w / 2, h); } sh.lineTo(-w / 2, 0);
      const hole = new T.Path(); const iw = w / 2 - fw; hole.moveTo(-iw, fw); hole.lineTo(-iw, arch ? h - w / 2 : h - fw); if (arch) hole.absarc(0, h - w / 2, iw, Math.PI, 0, true); else { hole.lineTo(iw, h - fw); } hole.lineTo(iw, fw); hole.lineTo(-iw, fw); sh.holes.push(hole);
      const fr = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.022, bevelEnabled: false }), fm); fr.position.z = z0 + dz - 0.022; g.add(fr);
      const ms = new T.Shape(); ms.moveTo(-iw, fw); ms.lineTo(iw, fw); if (arch) { ms.lineTo(iw, h - w / 2); ms.absarc(0, h - w / 2, iw, 0, Math.PI, false); } else { ms.lineTo(iw, h - fw); ms.lineTo(-iw, h - fw); } ms.lineTo(-iw, fw);
      const mm = new T.Mesh(new T.ShapeGeometry(ms), mir); mm.position.z = z0 + dz - 0.012; g.add(mm);
      if (shape === 'floor') { bx(g, fm, -w / 2 + 0.03, 0, z0 + dz - 0.03, -w / 2 + 0.05, 0.02, z0 + dz + 0.3); bx(g, fm, w / 2 - 0.05, 0, z0 + dz - 0.03, w / 2 - 0.03, 0.02, z0 + dz + 0.3); }
    },
    ikRug: (g, w, d, h, c, def) => {
      const pat = ikP(def, 'pattern', 'plain'), round = ikP(def, 'round', 0), th = (pat === 'shag' ? 0.03 : 0.014) * (TIER === 'prem' ? 1.7 : TIER === 'eco' ? 0.6 : 1), fab = TIER === 'eco' ? MATS.fabric(c) : rugPile(c, pat === 'shag'), dk = MATS.fabric(ikDark(c, 0.78)), lt = MATS.fabric(ikMix(c, '#ffffff', 0.45));
      if (round) { const R = Math.min(w, d) / 2; cy(g, fab, 0, 0, 0, R, th, R, 56); if (pat === 'border') { ikTorus(g, dk, 0, th, 0, R * 0.9, 0.012, Math.PI / 2); } else if (pat === 'stripe') for (let i = 1; i <= 4; i++) ikTorus(g, i % 2 ? dk : lt, 0, th, 0, R * (0.2 + i * 0.17), 0.01, Math.PI / 2); return; }
      rb(g, fab, -w / 2, 0, -d / 2, w / 2, th, d / 2, 0.004); if (pat !== 'shag' && TIER !== 'eco') rugFringe(g, w, d, c);
      if (pat === 'border') { const e = 0.07; bx(g, dk, -w / 2 + e, th, -d / 2 + e, w / 2 - e, th + 0.003, -d / 2 + e + 0.025); bx(g, dk, -w / 2 + e, th, d / 2 - e - 0.025, w / 2 - e, th + 0.003, d / 2 - e); bx(g, dk, -w / 2 + e, th, -d / 2 + e, -w / 2 + e + 0.025, th + 0.003, d / 2 - e); bx(g, dk, w / 2 - e - 0.025, th, -d / 2 + e, w / 2 - e, th + 0.003, d / 2 - e); }
      else if (pat === 'stripe') { const n = Math.max(5, Math.round(d / 0.22)); for (let i = 0; i < n; i += 2) bx(g, dk, -w / 2, th, -d / 2 + (i * d) / n, w / 2, th + 0.002, -d / 2 + ((i + 1) * d) / n); }
      else if (pat === 'shag') { const R = rng(hashStr(def.id || 'rug')); for (let i = 0; i < 90; i++) bx(g, lt, -w / 2 + R() * w * 0.96, th, -d / 2 + R() * d * 0.96, -w / 2 + R() * w * 0.96 + 0.05, th + 0.004, -d / 2 + R() * d * 0.96 + 0.05); }
    },
    ikCurtain: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'linen'), z0 = -d / 2, rod = ikBody('#2b2b2c', { metalness: 0.6 });
      const fm = kind === 'sheer' ? new T.MeshStandardMaterial({ color: c, roughness: 0.95, transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false }) : kind === 'blackout' ? new T.MeshStandardMaterial({ color: ikDark(c, 0.7), roughness: 0.98, side: T.DoubleSide }) : new T.MeshStandardMaterial({ color: c, roughness: 0.95, side: T.DoubleSide });
      const cm = cached('ikcurt|' + kind + '|' + c, () => fm);
      const rodL = (y, z, len, withRings, x0) => { const rl = new T.Mesh(cylGeo(0.011, 0.011, len, 10), rod); rl.rotation.z = Math.PI / 2; rl.position.set(x0 || 0, y, z); g.add(rl); sph(g, rod, (x0 || 0) - len / 2 - 0.02, y, z, 0.022); sph(g, rod, (x0 || 0) + len / 2 + 0.02, y, z, 0.022); };
      const ring = (x, y, z) => { const o = new T.Mesh(new T.TorusGeometry(0.02, 0.004, 6, 14), rod); o.rotation.y = Math.PI / 2; o.position.set(x, y, z); g.add(o); };
      const mat2 = (col, o) => new T.MeshStandardMaterial({ color: col, roughness: o.r == null ? 0.95 : o.r, metalness: o.m || 0, side: T.DoubleSide, transparent: o.a != null, opacity: o.a == null ? 1 : o.a, depthWrite: o.a == null });
      if (kind === 'eyelet' || kind === 'velvet' || kind === 'wave' || kind === 'double' || kind === 'tab') {
        const vel = kind === 'velvet', pw = w * (kind === 'double' ? 0.3 : vel ? 0.4 : 0.36), m1 = vel ? mat2(c, { r: 0.5, m: 0.05 }) : cm, amp = kind === 'wave' ? 0.03 : vel ? 0.05 : 0.038, fl = Math.max(3, Math.round(pw / (kind === 'wave' ? 0.075 : 0.11))), zz = z0 + 0.07;
        if (kind === 'wave') bx(g, rod, -w / 2 - 0.05, h - 0.06, z0 + 0.03, w / 2 + 0.05, h - 0.03, z0 + 0.06); else rodL(h - 0.04, z0 + 0.05, w + 0.12);
        if (kind === 'double') pleatPanel(g, mat2(c, { a: 0.5, r: 1 }), -w / 2, w / 2, 0.02, h - 0.07, z0 + 0.04, 0.02, Math.round(w / 0.12));
        for (const sd of [-1, 1]) { const xa = sd < 0 ? -w / 2 : w / 2 - pw; pleatPanel(g, kind === 'double' ? mat2(ikDark(c, 0.7), {}) : m1, xa, xa + pw, 0.02, h - 0.07, zz, amp, fl);
          if (kind === 'eyelet') for (let i = 0; i < fl; i++) ring(xa + (pw * (i + 0.5)) / fl, h - 0.04, z0 + 0.05);
          if (kind === 'tab') for (let i = 0; i < fl; i++) bx(g, m1, xa + (pw * (i + 0.5)) / fl - 0.015, h - 0.1, z0 + 0.045, xa + (pw * (i + 0.5)) / fl + 0.015, h - 0.03, z0 + 0.052);
          bx(g, plain(ikDark(c, 0.55), { roughness: 0.9 }), sd * (w / 2 - pw * 0.5) - 0.02, h * 0.42, z0 + 0.0, sd * (w / 2 - pw * 0.5) + 0.02, h * 0.42 + 0.035, z0 + 0.11); }
        return;
      }
      if (kind === 'japanese') { bx(g, rod, -w / 2, h - 0.05, z0 + 0.02, w / 2, h - 0.02, z0 + 0.1); const n = 4, pw = (w / n) * 1.25; for (let i = 0; i < n; i++) { const x0 = -w / 2 + (i * (w - pw)) / (n - 1); bx(g, mat2(c, { a: 0.92 }), x0, 0.03, z0 + 0.03 + (i % 2) * 0.025, x0 + pw, h - 0.06, z0 + 0.034 + (i % 2) * 0.025); bx(g, rod, x0, 0.03, z0 + 0.03 + (i % 2) * 0.025, x0 + pw, 0.05, z0 + 0.04 + (i % 2) * 0.025); } return; }
      if (kind === 'cafe') { const y1 = h * 0.74, y0 = h * 0.4; rodL(y1 + 0.03, z0 + 0.04, w + 0.1); pleatPanel(g, cm, -w / 2, w / 2, y0, y1, z0 + 0.05, 0.025, Math.round(w / 0.11)); bx(g, plain(ikDark(c, 0.8), { roughness: 0.95 }), -w / 2, y0 - 0.01, z0 + 0.04, w / 2, y0 + 0.03, z0 + 0.075); return; }
      if (kind === 'roman') { const nb = Math.max(4, Math.round(h / 0.28)), bh = (h * 0.92) / nb; for (let i = 0; i < nb; i++) { const y1 = h - 0.04 - i * bh; const o = bx(g, cm, -w / 2, y1 - bh, z0 + 0.03, w / 2, y1, z0 + 0.036); o.rotation.x = i % 2 ? 0.28 : -0.1; bx(g, mat2(ikDark(c, 0.78), {}), -w / 2 + 0.005, y1 - bh - 0.006, z0 + 0.026, w / 2 - 0.005, y1 - bh + 0.006, z0 + 0.06); } bx(g, rod, -w / 2, h - 0.05, z0 + 0.015, w / 2, h, z0 + 0.065); return; }
      if (kind === 'vertical') { const n = Math.max(8, Math.round(w / 0.09)), vh = h - 0.1; for (let i = 0; i < n; i++) { const x = -w / 2 + ((i + 0.5) * w) / n, o = bx(g, cm, -0.04, -vh / 2, -0.002, 0.04, vh / 2, 0.002); o.position.set(x, h * 0.04 + vh / 2, z0 + 0.04); o.rotation.y = 0.5; } bx(g, rod, -w / 2, h - 0.06, z0 + 0.015, w / 2, h, z0 + 0.075); return; }
      if (kind === 'zebra') { const nb = Math.round((h * 0.9) / 0.07); for (let i = 0; i < nb; i++) { const y1 = h - 0.06 - i * 0.07; bx(g, i % 2 ? mat2(c, { a: 0.3, r: 1 }) : cm, -w / 2, y1 - 0.07, z0 + 0.03, w / 2, y1, z0 + 0.033); } const r = new T.Mesh(cylGeo(0.024, 0.024, w, 16), plain('#e9e6df')); r.rotation.z = Math.PI / 2; r.position.set(0, h - 0.03, z0 + 0.03); g.add(r); bx(g, plain('#e9e6df'), -w / 2, h - 0.06 - nb * 0.07 - 0.015, z0 + 0.03, w / 2, h - 0.06 - nb * 0.07 + 0.005, z0 + 0.05); return; }
      if (kind === 'honeycomb') { const nb = Math.round((h * 0.88) / 0.04); for (let i = 0; i < nb; i++) { const y1 = h - 0.06 - i * 0.04; bx(g, cm, -w / 2, y1 - 0.034, z0 + 0.03, w / 2, y1, z0 + 0.05); } bx(g, plain('#dcdad3'), -w / 2, h - 0.07, z0 + 0.02, w / 2, h, z0 + 0.06); bx(g, plain('#dcdad3'), -w / 2, h - 0.06 - nb * 0.04 - 0.012, z0 + 0.025, w / 2, h - 0.06 - nb * 0.04 + 0.01, z0 + 0.055); return; }
      if (kind === 'shutter') { const wd = plain(c, { roughness: 0.55 }), fr = 0.045; bx(g, wd, -w / 2, 0, z0, -w / 2 + fr, h, z0 + 0.05); bx(g, wd, w / 2 - fr, 0, z0, w / 2, h, z0 + 0.05); bx(g, wd, -w / 2, 0, z0, w / 2, fr, z0 + 0.05); bx(g, wd, -w / 2, h - fr, z0, w / 2, h, z0 + 0.05); bx(g, wd, -0.02, 0, z0, 0.02, h, z0 + 0.055); const n = Math.round((h - 2 * fr) / 0.06); for (let i = 0; i < n; i++) for (const [x0, x1] of [[-w / 2 + fr, -0.02], [0.02, w / 2 - fr]]) { const o = bx(g, wd, x0, fr + i * 0.06, z0 + 0.015, x1, fr + i * 0.06 + 0.05, z0 + 0.024); o.rotation.x = 0.5; } return; }
      if (kind === 'bamboo') { const n = Math.round(w / 0.022), bm = plain(c, { roughness: 0.7 }); for (let i = 0; i < n; i++) cy(g, bm, -w / 2 + ((i + 0.5) * w) / n, h * 0.3, z0 + 0.035, 0.009, h * 0.7 - 0.05, 0.009, 6); for (const y of [h - 0.09, h * 0.6, h * 0.3 + 0.1]) bx(g, plain('#4a3a22', { roughness: 0.9 }), -w / 2, y, z0 + 0.044, w / 2, y + 0.008, z0 + 0.047); bx(g, plain('#4a3a22', { roughness: 0.7 }), -w / 2, h - 0.05, z0 + 0.02, w / 2, h, z0 + 0.06); return; }
      if (kind === 'roller') { cy(g, rod, 0, h - 0.04, z0 + 0.03, 0.022, 0.0, 0.022, 14); const r = new T.Mesh(cylGeo(0.022, 0.022, w, 16), plain('#e9e6df')); r.rotation.z = Math.PI / 2; r.position.set(0, h - 0.03, z0 + 0.03); g.add(r); bx(g, cm, -w / 2, h * 0.28, z0 + 0.04, w / 2, h - 0.04, z0 + 0.044); bx(g, plain('#e9e6df'), -w / 2, h * 0.28 - 0.015, z0 + 0.035, w / 2, h * 0.28 + 0.005, z0 + 0.05); return; }
      if (kind === 'venetian') { const n = Math.round(h / 0.03); for (let i = 0; i < n * 0.8; i++) { const o = bx(g, cm, -w / 2 + 0.01, h - 0.06 - i * 0.03, z0 + 0.02, w / 2 - 0.01, h - 0.06 - i * 0.03 + 0.024, z0 + 0.05); o.rotation.x = 0.35; } bx(g, rod, -w / 2, h - 0.05, z0 + 0.015, w / 2, h, z0 + 0.06); return; }
      if (kind === 'pleat') { const n = Math.round(h * 0.75 / 0.03); for (let i = 0; i < n; i++) { const y = h - 0.06 - i * 0.03; const o1 = bx(g, cm, -w / 2, y - 0.03, z0 + 0.03, w / 2, y, z0 + 0.033); o1.rotation.x = i % 2 ? 0.55 : -0.55; } bx(g, rod, -w / 2, h - 0.05, z0 + 0.015, w / 2, h, z0 + 0.06); return; }
      const rl = new T.Mesh(cylGeo(0.011, 0.011, w + 0.12, 10), rod); rl.rotation.z = Math.PI / 2; rl.position.set(0, h - 0.04, z0 + 0.05); g.add(rl); sph(g, rod, -w / 2 - 0.07, h - 0.04, z0 + 0.05, 0.022); sph(g, rod, w / 2 + 0.07, h - 0.04, z0 + 0.05, 0.022);
      const pw = w * 0.34, n = Math.max(8, Math.round(pw / 0.045));
      for (const sd of [-1, 1]) { const xa = sd < 0 ? -w / 2 : w / 2 - pw; pleatPanel(g, cm, xa, xa + pw, 0.02, h - 0.06, z0 + 0.06, kind === 'sheer' ? 0.025 : 0.035, Math.max(3, Math.round(pw / 0.1))); }
      if (kind !== 'sheer') for (const sd of [-1, 1]) bx(g, plain(ikDark(c, 0.55), { roughness: 0.9 }), sd * (w / 2 - pw * 0.5) - 0.02, h * 0.42, z0 + 0.0, sd * (w / 2 - pw * 0.5) + 0.02, h * 0.42 + 0.035, z0 + 0.11);
    },
    ikPlant: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'ficus');
      if (kind === 'cactus') { // kaktusas: lygus kūnas + šakos (be lapų)
        const pr = Math.max(0.08, Math.min(w, d) * 0.32), ph = Math.min(0.3, h * 0.3), lf = (col) => MATS.leaf(col), hh = h - ph; plantPot(g, pr, ph, c, 'cactus');
        const body = new T.Mesh(cylGeo(pr * 0.5, pr * 0.55, hh, 18), lf('#4a7a4a')); body.position.set(0, ph + hh / 2, 0); g.add(body); sph(g, lf('#4a7a4a'), 0, h, 0, pr * 0.5, 1, 0.6, 1, 1);
        for (let i = 0; i < 12; i++) bx(g, plain('#e9e0c0', { roughness: 1 }), -0.002, 0, -0.002, 0.002, 0.012, 0.002).position.set(Math.cos(i * 0.52) * pr * 0.52, ph + hh * (0.15 + 0.07 * i), Math.sin(i * 0.52) * pr * 0.52);
        for (const sd of [-1, 1]) { ikTube(g, lf('#4a7a4a'), [[sd * pr * 0.5, ph + hh * 0.35, 0], [sd * pr * 1.1, ph + hh * 0.38, 0], [sd * pr * 1.15, ph + hh * 0.7, 0]], pr * 0.22, 12); sph(g, lf('#4a7a4a'), sd * pr * 1.15, ph + hh * 0.7, 0, pr * 0.22); }
        return;
      }
      plantSpecies(g, /^(snake|palm|monstera|olive|fern|rubber|orchid|xmas)$/.test(kind) ? kind : 'ficus', Math.min(w, d), h, c, def.id || 'ik');
    },
    ikCushion: (g, w, d, h, c, def) => {
      const shape = ikP(def, 'shape', 'square'), fab = MATS.fabric(c);
      if (shape === 'round') { cy(g, fab, 0, 0, 0, Math.min(w, d) / 2, Math.max(h, 0.1), Math.min(w, d) / 2 * 0.96, 32).rotation.x = 0; return; }
      if (shape === 'bolster') { const R = Math.min(h, d) * 0.5 + 0.02, o = new T.Mesh(cylGeo(R, R, w, 28), fab); o.rotation.z = Math.PI / 2; o.position.set(0, R, 0); g.add(o); for (const sx of [-1, 1]) cy(g, MATS.fabric(ikDark(c, 0.8)), sx * (w / 2 - 0.003) - 0.004, R - 0.03, 0, 0.035, 0.006, 0.035, 12).rotation.z = Math.PI / 2; return; }
      const o = rb(g, fab, -w / 2, 0, -d * 0.2, w / 2, Math.max(h, 0.1), d * 0.2, Math.min(0.05, h * 0.45)); o.rotation.x = -0.2; o.position.y += 0.12;
      bx(g, MATS.fabric(ikDark(c, 0.8)), -w / 2 + 0.01, 0.1 + 0.12 * 0.5, -0.004, w / 2 - 0.01, 0.1 + 0.12 * 0.5 + 0.003, 0.004);
      if (shape === 'quilted') { const dk = MATS.fabric(ikDark(c, 0.75)); for (let i = 1; i < 4; i++) { const x = -w / 2 + (w * i) / 4; const l = bx(g, dk, x - 0.002, 0.12, -d * 0.2 - 0.001, x + 0.002, h + 0.12, d * 0.2 + 0.001); l.rotation.x = -0.2; } }
    },
    ikVase: (g, w, d, h, c, def) => {
      const shape = ikP(def, 'shape', 'bottle'), R = Math.min(w, d) / 2, cer = plain(c, { roughness: 0.18 });
      const prof = shape === 'tall' ? [[R * 0.4, 0], [R * 0.5, h * 0.15], [R * 0.34, h * 0.55], [R * 0.2, h * 0.88], [R * 0.3, h]] : shape === 'jar' ? [[R * 0.7, 0], [R * 0.95, h * 0.2], [R, h * 0.55], [R * 0.8, h * 0.78], [R * 0.5, h * 0.82], [R * 0.52, h]] : shape === 'bulb' ? [[R * 0.45, 0], [R * 0.9, h * 0.25], [R, h * 0.45], [R * 0.7, h * 0.7], [R * 0.3, h * 0.82], [R * 0.34, h]] : shape === 'cyl' ? [[R * 0.7, 0], [R * 0.78, h * 0.5], [R * 0.74, h]] : [[R * 0.6, 0], [R * 0.95, h * 0.25], [R * 0.7, h * 0.5], [R * 0.2, h * 0.75], [R * 0.2, h * 0.95], [R * 0.28, h]];
      ikLathe(g, cer, prof, 0, 0, 0, 32);
      const Rr = rng(hashStr(def.id || 'vase')); for (let i = 0; i < 5; i++) { const tip = [(Rr() - 0.5) * R * 1.6, h + 0.25 + Rr() * 0.25, (Rr() - 0.5) * R * 1.2]; ikRod(g, plain('#8a7a5a', { roughness: 1 }), [0, h - 0.02, 0], tip, 0.0035, 5); sph(g, MATS.leaf('#b8a584'), tip[0], tip[1], tip[2], 0.02, 1, 1.6, 1, 0); }
    },
  });
