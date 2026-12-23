/* ================= SKLYPAS: augalų ir sodo detalių bendras rinkinys (agentas L, grafikos kartelė) =================
 * Lapų kortelės su alpha (be „burbulų“), lenktos žolių juostos, gėlių kortelės, bonsai kamienai (siaurėjantys vamzdžiai), akmenys su sklandžia normale (ne briaunoti),
 * PBR akmuo/žvyras/mediena, lempų šviesos dėmės (naktį), animuota liepsna (ShaderMaterial, laikas – SK.uT).
 * Naudoja: i-sklypas-daiktai7.js (sodai, gėlynai, fontanai, šviestuvai). Vartotojui matomų lapų/žolės kortelių tekstūros – drobės (canvas), be išorinių failų. */
(function () {
  const N = window.N = window.N || {}, T = window.THREE;
  if (!N || !T || !N.SkDaiktai) return;
  const SK = N.SkDaiktai, { mat, B, CY, SPH, lighten } = SK.kit;
  const P = SK.plant = {};
  const cvs = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
  const rng = (seed) => { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
  P.rng = rng;
  const memo = {}; const cached = (k, f) => memo[k] || (memo[k] = f());
  const texOf = (c, srgb) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.colorSpace = srgb === false ? T.NoColorSpace : T.SRGBColorSpace; return t; };

  /* ---------- tekstūros ---------- */
  /** Lapų pliušas (alpha): daug smulkių lapelių, šviesesni viršuje; spygliams – plonos adatos. */
  P.foliageTex = (needle) => cached('fol' + (needle ? 'n' : ''), () => {
    const S = 256, R = rng(needle ? 5 : 3);
    return texOf(cvs(S, S, (g) => {
      for (let i = 0; i < (needle ? 260 : 120); i++) {
        const cx = S * (0.1 + R() * 0.8), cy = S * (0.1 + R() * 0.8), a = R() * Math.PI * 2, v = Math.round(150 + R() * 105);
        g.save(); g.translate(cx, cy); g.rotate(a); g.fillStyle = `rgb(${v},${Math.round(v * 0.98)},${Math.round(v * 0.9)})`;
        if (needle) { const L = S * (0.12 + R() * 0.07); g.fillRect(0, -1.6, L, 3.2); g.strokeStyle = 'rgba(0,0,0,0.12)'; g.strokeRect(0, -1.2, L, 2.4); }
        else { const L = S * (0.07 + R() * 0.05); g.beginPath(); g.moveTo(-L, 0); g.quadraticCurveTo(0, -L * 0.8, L, 0); g.quadraticCurveTo(0, L * 0.8, -L, 0); g.fill(); g.strokeStyle = 'rgba(0,40,0,0.22)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-L * 0.9, 0); g.lineTo(L * 0.9, 0); g.stroke(); }
        g.restore();
      }
    }));
  });
  /** Žolės ašmenų gradientas (v: pagrindas → galiukas). */
  P.bladeTex = () => cached('blade', () => texOf(cvs(8, 64, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#5a5a52'); gr.addColorStop(0.35, '#b8b8ac'); gr.addColorStop(1, '#ffffff'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(w / 2 - 0.5, 0, 1, h); })));
  /** Gėlės galvutė (alpha): kind 0 – ramunė, 1 – taurė (tulpė), 2 – rožė, 3 – smaigalys (levanda), 4 – rutulys (žalvaris/česnakas). Spalva – medžiagos spalva, centras tamsesnis. */
  P.petalTex = (kind) => cached('pet' + kind, () => {
    const S = 128, c = S / 2;
    return texOf(cvs(S, S, (g) => {
      if (kind === 0) { for (let i = 0; i < 13; i++) { g.save(); g.translate(c, c); g.rotate((i / 13) * Math.PI * 2); g.fillStyle = i % 2 ? '#f2f2f2' : '#fff'; g.beginPath(); g.ellipse(0, -S * 0.27, S * 0.075, S * 0.21, 0, 0, Math.PI * 2); g.fill(); g.restore(); } g.fillStyle = '#8c7a2a'; g.beginPath(); g.arc(c, c, S * 0.1, 0, 7); g.fill(); }
      else if (kind === 1) { for (const a of [-0.5, 0.5, 0]) { g.save(); g.translate(c, S * 0.92); g.rotate(a); g.fillStyle = a ? '#e6e6e6' : '#fff'; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-S * 0.26, -S * 0.3, -S * 0.14, -S * 0.78, 0, -S * 0.86); g.bezierCurveTo(S * 0.14, -S * 0.78, S * 0.26, -S * 0.3, 0, 0); g.fill(); g.restore(); } }
      else if (kind === 2) { for (let r = 0; r < 4; r++) for (let i = 0; i < 5 + r; i++) { const a = (i / (5 + r)) * Math.PI * 2 + r * 0.7, rr = S * (0.34 - r * 0.075); g.fillStyle = `rgb(${255 - r * 22},${255 - r * 22},${255 - r * 22})`; g.beginPath(); g.arc(c + Math.cos(a) * rr * 0.55, c + Math.sin(a) * rr * 0.55, S * (0.17 - r * 0.02), 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.16)'; g.stroke(); } }
      else if (kind === 3) { const R = rng(9); for (let i = 0; i < 34; i++) { const y = S * 0.95 - i * (S * 0.88 / 34), w = S * 0.085 * (1 - i / 60); for (const sx of [-1, 1]) { g.fillStyle = `rgb(${190 + Math.round(R() * 65)},${190 + Math.round(R() * 65)},255)`; g.beginPath(); g.ellipse(c + sx * w * 0.9 + (R() - 0.5) * 3, y, w, S * 0.032, 0, 0, 7); g.fill(); } } g.strokeStyle = '#7a8a60'; g.lineWidth = 2; g.beginPath(); g.moveTo(c, S); g.lineTo(c, S * 0.2); g.stroke(); }
      else { const R = rng(4); for (let i = 0; i < 70; i++) { const a = R() * Math.PI * 2, r = Math.sqrt(R()) * S * 0.4; g.fillStyle = `rgb(${200 + Math.round(R() * 55)},${200 + Math.round(R() * 55)},${200 + Math.round(R() * 55)})`; g.beginPath(); g.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, S * 0.05, 0, 7); g.fill(); } }
    }));
  });
  /** Plunksna (dekoratyvinių žolių šluotelė): pūkuotas, siaurėjantis smaigalys. */
  P.plumeTex = () => cached('plume', () => texOf(cvs(64, 128, (g, w, h) => { const R = rng(2); for (let i = 0; i < 160; i++) { const t = R(), y = h * (0.97 - t * 0.9), half = w * 0.42 * Math.sin(Math.min(1, t * 1.1 + 0.08) * Math.PI * 0.8) * (1 - t * 0.5), x = w / 2 + (R() - 0.5) * 2 * half, v = 170 + Math.round(R() * 85); g.strokeStyle = `rgba(${v},${v},${v - 20},0.85)`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(w / 2, y + 7); g.quadraticCurveTo(x, y, x + (x - w / 2) * 0.25, y - 6); g.stroke(); } g.strokeStyle = '#9a9578'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, h * 0.08); g.stroke(); })));
  /** Spindulinė šviesos dėmė. */
  P.glowTex = () => cached('glow', () => texOf(cvs(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); })));

  /* ---------- medžiagos ---------- */
  P.MATS = P.MATS || [];
  const reg = (m, kind) => { m.userData.winterKind = kind; m.userData.baseHex = m.color.getHex(); P.MATS.push({ m, base: m.color.clone() }); return m; };
  /** Žiema: augalų medžiagos išblunka (lapai → rudai pilki, žiedai → išdžiūvę), vasarą – grąžinamos. */
  P.setWinter = (on) => { const lf = new T.Color('#8c7b58'), fl = new T.Color('#6b6156'); P.MATS.forEach(({ m, base }) => { m.color.copy(base); if (on) m.color.lerp(m.userData.winterKind === 'flower' ? fl : lf, m.userData.winterKind === 'flower' ? 0.8 : 0.72); m.needsUpdate = false; }); };
  P.foliageMat = (c, needle) => cached('fm|' + c + (needle ? 'n' : ''), () => { const m = new T.MeshStandardMaterial({ color: c, map: P.foliageTex(needle), alphaTest: 0.5, side: T.DoubleSide, roughness: 0.82 }); m.userData.cached = true; return reg(m, 'leaf'); });
  P.cardMat = (tex, c, tier, tag) => cached('cm|' + tag + c + (tier || ''), () => { const m = new T.MeshStandardMaterial({ color: c, map: tex, alphaTest: 0.45, side: T.DoubleSide, roughness: 0.7 }); m.userData.cached = true; if (tier) m.userData.glTier = tier; return reg(m, /^(pt|hang|lotus|plume)/.test(tag || '') ? 'flower' : 'leaf'); });
  P.bladeMat = (c, tier) => cached('bm|' + c + (tier || ''), () => { const m = new T.MeshStandardMaterial({ color: c, map: P.bladeTex(), side: T.DoubleSide, roughness: 0.72 }); m.userData.cached = true; if (tier) m.userData.glTier = tier; return reg(m, 'leaf'); });
  P.gravelMat = (c, key, build) => cached('gv|' + c + key, () => {
    const S = build ? 1024 : 512, h = cvs(S, S, (g) => { g.fillStyle = '#808080'; g.fillRect(0, 0, S, S); build && build(g, S); const R = rng(11); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${R() > 0.5 ? 255 : 0},${R() > 0.5 ? 255 : 0},${R() > 0.5 ? 255 : 0},0.1)`; g.fillRect(R() * S, R() * S, 2 + R() * 2, 2 + R() * 2); } });
    const m = SK.maps ? SK.maps(h, build ? 1.5 : 1.8, 0.8, 0.15) : {}, col = cvs(S, S, (g) => { const R = rng(21); g.fillStyle = c; g.fillRect(0, 0, S, S); for (let i = 0; i < (build ? 20000 : 5000); i++) { g.fillStyle = `rgba(${R() > 0.5 ? 255 : 40},${R() > 0.5 ? 255 : 40},${R() > 0.5 ? 255 : 40},0.12)`; g.fillRect(R() * S, R() * S, 1.5 + R() * 2, 1.5 + R() * 2); } });
    const ct = texOf(col); ct.wrapS = ct.wrapT = T.ClampToEdgeWrapping; if (m.normalMap) m.normalMap.wrapS = m.normalMap.wrapT = T.ClampToEdgeWrapping; if (m.roughnessMap) m.roughnessMap.wrapS = m.roughnessMap.wrapT = T.ClampToEdgeWrapping;
    const mm = new T.MeshStandardMaterial({ color: '#c9c9c9', map: ct, normalMap: m.normalMap, roughnessMap: m.roughnessMap, roughness: 1, metalness: 0 }); mm.userData.cached = true; return mm;
  });
  /** Akmens / samanų PBR iš fraktalinio triukšmo (dėmės) – normalė + šiurkštumas (SK.maps iš i-sklypas-vanduo.js). */
  const noiseCanvas = (seed, blobs, S) => cvs(S, S, (g) => {
    const R = rng(seed); g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
    for (let o = 0; o < 5; o++) { const n = blobs * Math.pow(3, o), rr = S / (3 + 2.4 * Math.pow(1.9, o)); for (let i = 0; i < n; i++) { const x = R() * S, y = R() * S, c = R() > 0.5 ? 255 : 0; for (const [dx, dy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rr); gr.addColorStop(0, `rgba(${c},${c},${c},${0.18 / (1 + o * 0.5)})`); gr.addColorStop(1, `rgba(${c},${c},${c},0)`); g.fillStyle = gr; g.fillRect(x + dx - rr, y + dy - rr, rr * 2, rr * 2); } } }
  });
  P.noiseMat = (c, key, o) => cached('nm|' + key + c, () => {
    const S = 256, h = noiseCanvas(o.seed || 1, o.blobs || 3, S), mp = SK.maps ? SK.maps(h, o.k || 3.0, o.r0 || 0.75, o.rk || 0.25) : {};
    const col = cvs(S, S, (g) => { g.fillStyle = '#ececec'; g.fillRect(0, 0, S, S); g.globalAlpha = 0.4; g.drawImage(h, 0, 0); g.globalAlpha = 1; });
    const m = new T.MeshStandardMaterial({ color: c, map: texOf(col), normalMap: mp.normalMap, roughnessMap: mp.roughnessMap, roughness: 1, metalness: 0 }); m.userData.cached = true; return m;
  });
  P.stone = (c, id) => P.noiseMat(c, 'stone' + (id || ''), { seed: 7, blobs: 3, k: 3.4 });
  P.moss = () => P.noiseMat('#33491f', 'moss', { seed: 19, blobs: 5, k: 2.2, r0: 0.95, rk: 0.05 });
  P.wood = (c, id) => (SK.woodMat ? SK.woodMat(c, id) : mat(c, { roughness: 0.7 }));

  /* ---------- geometrija ---------- */
  const addGeo = (g, geo, m, shadow) => { const me = new T.Mesh(geo, m); me.castShadow = shadow !== false; me.receiveShadow = true; g.add(me); return me; };
  /** Lenktos žolių juostos (viena geometrija): specs [{x,z,h,w,lean,dir,bend}] – siaurėjančios, 6 segmentai, UV.v = ilgis. */
  P.blades = (g, specs, m, seg) => {
    seg = seg || 6; const pos = [], uv = [], idx = [], nor = [];
    for (const s of specs) {
      const o = pos.length / 3, dx = Math.cos(s.dir), dz = Math.sin(s.dir), px = -dz, pz = dx;
      for (let i = 0; i <= seg; i++) {
        const t = i / seg, a = s.lean * t + s.bend * t * t, off = (Math.sin(a) * s.h * t) * 0.9, hh = s.h * (Math.cos(a * 0.55) * t) * (1 - 0.18 * t * t), w = s.w * (1 - t * t * 0.95) * 0.5;
        const cx = s.x + dx * off, cz = s.z + dz * off;
        pos.push(cx - px * w, hh, cz - pz * w, cx + px * w, hh, cz + pz * w); uv.push(0, t, 1, t); nor.push(-dz * 0.2 + dx * 0.0, 0.8, dx * 0.2, -dz * 0.2, 0.8, dx * 0.2);
        if (i < seg) { const k = o + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      }
    }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const nn = geo.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setY(i, Math.abs(nn.getY(i)) * 0.4 + 0.6); // minkštas apšvietimas (kaip pievos)
    return addGeo(g, geo, m, true);
  };
  /** Kortelių debesis (alpha): n kortelių elipsoido viduje ir paviršiuje; normalės – nuo centro. */
  P.cardCloud = (g, cx, cy, cz, rx, ry, rz, n, size, m, seed) => {
    const R = rng(seed || 1), pos = [], nor = [], uv = [], idx = [], v = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), nn = new T.Vector3();
    for (let i = 0; i < n; i++) {
      const u = R() * 2 - 1, ph = R() * Math.PI * 2, rr = Math.sqrt(1 - u * u), k = 0.55 + 0.45 * Math.cbrt(R()); nn.set(Math.cos(ph) * rr, u, Math.sin(ph) * rr);
      v.set(cx + nn.x * rx * k, cy + nn.y * ry * k, cz + nn.z * rz * k); nn.set(nn.x / Math.max(rx, 0.01), nn.y / Math.max(ry, 0.01), nn.z / Math.max(rz, 0.01)).normalize(); nn.y = nn.y * 0.8 + 0.25; nn.normalize();
      a.set(R() - 0.5, R() - 0.5, R() - 0.5).cross(nn).normalize(); b.copy(nn).cross(a).normalize();
      const s = size * (0.75 + R() * 0.5), o = pos.length / 3;
      for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(v.x + (a.x * p + b.x * q) * s * 0.5, v.y + (a.y * p + b.y * q) * s * 0.5, v.z + (a.z * p + b.z * q) * s * 0.5); nor.push(nn.x, nn.y, nn.z); uv.push((p + 1) / 2, (q + 1) / 2); }
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
    return addGeo(g, geo, m, true);
  };
  /** Siaurėjantis vamzdis išilgai taškų (kamienas, šaka). */
  P.taperTube = (g, pts, r0, r1, m, seg, rings) => {
    const cv = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2]))), N1 = rings || 24, S = seg || 10, pos = [], uv = [], idx = [], fr = cv.computeFrenetFrames(N1, false);
    for (let i = 0; i <= N1; i++) { const t = i / N1, c = cv.getPointAt(t), r = r0 + (r1 - r0) * Math.pow(t, 0.8) + Math.sin(t * 17) * 0.002;
      for (let j = 0; j <= S; j++) { const a = (j / S) * Math.PI * 2, n = fr.normals[i], bn = fr.binormals[i]; pos.push(c.x + (n.x * Math.cos(a) + bn.x * Math.sin(a)) * r, c.y + (n.y * Math.cos(a) + bn.y * Math.sin(a)) * r, c.z + (n.z * Math.cos(a) + bn.z * Math.sin(a)) * r); uv.push(j / S * 2, t * 3); } }
    for (let i = 0; i < N1; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + S + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    return addGeo(g, geo, m, true);
  };
  /** Akmuo su sklandžia (analitine) normale: sferos paviršius × triukšmas, suplotas. Grąžina meshą. */
  P.rock = (g, m, x, y, z, r, seed, flat, ry) => {
    const R = rng(seed || 1), ph1 = R() * 6, ph2 = R() * 6, ph3 = R() * 6, k1 = 2 + R() * 2, k2 = 3 + R() * 3, sx = 0.85 + R() * 0.5, sz = 0.85 + R() * 0.5, fl = flat == null ? 0.62 : (flat <= 0.3 ? flat : 0.75 + flat * 0.5);
    const F = (d) => 1 + 0.2 * Math.sin(d.x * k1 * 2 + ph1) * Math.cos(d.z * k1 * 2 + ph2) + 0.1 * Math.sin(d.y * k2 * 3 + d.x * 4 + ph3) + 0.05 * Math.sin((d.x + d.z) * 9 + ph1);
    const P3 = (d) => { const f = F(d); return new T.Vector3(d.x * f * sx, Math.max(d.y, -0.15) * f * fl, d.z * f * sz); };
    const geo = new T.SphereGeometry(r, 28, 20), pa = geo.attributes.position, na = geo.attributes.normal, ua = geo.attributes.uv, d = new T.Vector3(), t1 = new T.Vector3(), t2 = new T.Vector3();
    for (let i = 0; i < pa.count; i++) {
      d.set(pa.getX(i), pa.getY(i), pa.getZ(i)).divideScalar(r); const e = 0.02;
      t1.set(-d.z, 0, d.x); if (t1.lengthSq() < 1e-4) t1.set(1, 0, 0); t1.normalize(); t2.copy(d).cross(t1).normalize();
      const p0 = P3(d), pa1 = P3(d.clone().addScaledVector(t1, e).normalize()), pb = P3(d.clone().addScaledVector(t2, e).normalize()); const nrm = pa1.sub(p0).cross(pb.sub(p0)).normalize(); if (nrm.dot(d) < 0) nrm.negate();
      pa.setXYZ(i, p0.x * r, p0.y * r, p0.z * r); na.setXYZ(i, nrm.x, nrm.y, nrm.z); ua.setXY(i, ua.getX(i) * 1.4, ua.getY(i) * 1.4);
    }
    const me = addGeo(g, geo, m, true); me.position.set(x, y + r * 0.1 * fl, z); if (ry) me.rotation.y = ry;
    if (flat != null && flat > 0.3 && r >= 0.08 && m !== P.moss()) P.rock(g, P.moss(), x, y - 0.004, z, r * 1.07, (seed || 1) + 91, 0.22, ry); // samanų „sijonas“ apačioje
    return me;
  };
  /** Šviesos dėmė ant žemės (naktį), registruojama N.SkDaiktai.NIGHTM (opacity ← naktis). */
  P.poolLight = (g, x, z, r, y, color, k) => {
    const m = cached('pl|' + color, () => { const mm = new T.MeshBasicMaterial({ color, map: P.glowTex(), transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); mm.userData.cached = true; mm.userData.skNight = k || 0.55; (SK.NIGHTM = SK.NIGHTM || new Set()).add(mm); return mm; });
    const me = new T.Mesh(new T.CircleGeometry(r, 28), m); me.rotation.x = -Math.PI / 2; me.position.set(x, y == null ? 0.02 : y, z); me.castShadow = false; g.add(me); return me;
  };
  /** Animuota liepsna (ShaderMaterial, aditiškai), n kryžminių kortelių. */
  P.flame = (g, x, y, z, s, col) => {
    const m = cached('fl|' + (col || ''), () => {
      const mm = new T.ShaderMaterial({ uniforms: { uT: SK.uT || { value: 0 } },
        vertexShader: '#include <common>\nvarying vec2 vUv; uniform float uT; void main(){ vUv = uv; vec3 transformed = position; float h = uv.y; transformed.x += sin(uT*7.0 + position.y*9.0 + position.z*5.0)*0.1*h*h; transformed.z += cos(uT*6.0 + position.y*8.0 + position.x*4.0)*0.1*h*h;\n#include <project_vertex>\n}',
        fragmentShader: 'varying vec2 vUv; uniform float uT; float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); } float nn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); } void main(){ float v = vUv.y, u = abs(vUv.x - 0.5) * 2.0; float n = nn(vec2(vUv.x*3.0, v*4.0 - uT*3.2)) * 0.6 + nn(vec2(vUv.x*7.0 + 3.0, v*9.0 - uT*5.5)) * 0.4; float wd = (1.0 - v) * (0.75 + 0.55*n) * 1.05; float m = (1.0 - smoothstep(wd*0.45, wd, u)) * (1.0 - smoothstep(0.55, 1.0, v + (n-0.5)*0.3)); vec3 c = mix(vec3(1.0,0.93,0.55), mix(vec3(1.0,0.5,0.1), vec3(0.75,0.12,0.03), smoothstep(0.35,1.0,v)), smoothstep(0.0,0.45,v)); gl_FragColor = vec4(c * (1.2 - v*0.3), m * 0.92); }',
        transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
      mm.userData.cached = true; mm.userData.skWater = true; return mm;
    });
    for (let i = 0; i < 4; i++) {
      const geo = new T.PlaneGeometry(0.34 * s * (i > 1 ? 0.7 : 1), 0.55 * s * (i > 1 ? 0.8 : 1), 1, 6); geo.translate(0, 0.275 * s * (i > 1 ? 0.8 : 1), 0);
      const me = new T.Mesh(geo, m); me.position.set(x, y, z); me.rotation.y = (i % 2) * Math.PI / 2 + (i > 1 ? 0.78 : 0); me.castShadow = false; g.add(me);
    }
    P.poolLight(g, x, z, 1.6 * s, 0.02, '#ff9a3c', 0.9);
  };
  /** Akmeninis žibintas (ishidoro): pagrindas, kolona, lizdas su švytėjimu, stogelis, kaištis. */
  P.lantern = (g, x, y, z, s, c, glow) => {
    const st = P.stone(c || '#8d8f8a', 'ish'), gl = mat('#fff3d2', { glow: glow || '#ffcf80', roughness: 0.5 });
    const L = (pts) => { const me = new T.Mesh(new T.LatheGeometry(pts.map((q) => new T.Vector2(q[0] * s, q[1] * s)), 24), st); me.position.set(x, y, z); me.castShadow = me.receiveShadow = true; g.add(me); };
    L([[0, 0], [0.16, 0], [0.17, 0.03], [0.12, 0.06], [0.07, 0.1], [0.075, 0.38], [0.14, 0.42], [0.2, 0.44], [0.2, 0.47], [0, 0.47]]);
    const bx = B(g, gl, -0.085 * s, 0.47 * s, -0.085 * s, 0.085 * s, 0.63 * s, 0.085 * s); bx.position.x += x; bx.position.y += y; bx.position.z += z;
    for (const [dx, dz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const p = B(g, st, -0.012 * s, 0.47 * s, -0.012 * s, 0.012 * s, 0.63 * s, 0.012 * s); p.position.set(x + dx * 0.095 * s, y + 0.55 * s, z + dz * 0.095 * s); }
    L([[0, 0.63], [0.2, 0.63], [0.22, 0.66], [0.13, 0.72], [0.05, 0.78], [0.028, 0.82], [0.045, 0.86], [0, 0.9]]);
    P.poolLight(g, x, z, 1.0 * s, 0.02, '#ffc874', 0.5);
  };
  /** Vazonas (glazūruotas, užapvalintu kraštu): lathe. */
  P.pot = (g, x, y, z, r, h, c, id) => {
    const gm = cached('pot|' + c, () => { const m = new T.MeshPhysicalMaterial({ color: c, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.2 }); m.userData.cached = true; return m; });
    const pts = [[r * 0.62, 0], [r * 0.7, 0.01], [r * 0.9, h * 0.12], [r, h * 0.9], [r * 1.04, h * 0.96], [r * 1.0, h], [r * 0.88, h], [r * 0.86, h * 0.86], [r * 0.6, h * 0.8]];
    const me = new T.Mesh(new T.LatheGeometry(pts.map((q) => new T.Vector2(q[0], q[1])), 28), gm); me.position.set(x, y, z); me.castShadow = me.receiveShadow = true; g.add(me); me.material.side = T.DoubleSide;
    const soil = new T.Mesh(new T.CircleGeometry(r * 0.88, 20), mat('#3b2f24', { roughness: 1 })); soil.rotation.x = -Math.PI / 2; soil.position.set(x, y + h * 0.84, z); g.add(soil);
    return h * 0.84;
  };
  /** Bonsai: vazonas + siaurėjantis kamienas + lapų pliušai. kind: 0 pušis, 1 klevas/lapuotis, 2 kadagys. */
  P.bonsai = (g, x, y, z, s, kind, col, potCol, seed) => {
    const R = rng(seed || 3), top = P.pot(g, x, y, z, 0.17 * s, 0.1 * s, potCol || '#3a4a63'), wd = P.wood('#5a4634', 'bons');
    const lean = (R() - 0.5) * 0.18 * s, h = (0.3 + R() * 0.08) * s, base = y + top;
    const trunk = [[x, base, z], [x + lean * 0.8, base + h * 0.3, z + 0.03 * s], [x - lean * 0.5, base + h * 0.6, z - 0.02 * s], [x + lean, base + h, z]];
    P.taperTube(g, trunk, 0.032 * s, 0.01 * s, wd, 9);
    P.taperTube(g, [[x - lean * 0.5, base + h * 0.55, z], [x - 0.12 * s, base + h * 0.7, z + 0.04 * s], [x - 0.2 * s, base + h * 0.78, z + 0.02 * s]], 0.014 * s, 0.006 * s, wd, 7);
    const fm = P.foliageMat(col || '#3f7a3a', kind === 0 || kind === 2), pads = kind === 0 ? [[0.0, 1.0, 0, 0.16], [-0.2, 0.8, 0.02, 0.12], [0.18, 0.74, -0.03, 0.11]] : kind === 2 ? [[0, 0.95, 0, 0.14], [-0.16, 0.8, 0.05, 0.12], [0.15, 0.7, -0.04, 0.1], [0.02, 0.6, 0.1, 0.08]] : [[0.02, 1.02, 0, 0.18], [-0.17, 0.82, 0.03, 0.12]];
    pads.forEach((q, i) => P.cardCloud(g, x + lean + q[0] * s, base + h * q[1] + 0.04 * s, z + q[2] * s, q[3] * s * 1.25, q[3] * s * 0.55, q[3] * s * 1.15, 26, 0.09 * s, fm, (seed || 3) * 7 + i));
    const mo = new T.Mesh(new T.SphereGeometry(0.15 * s, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), P.moss()); mo.scale.set(1, 0.28, 1); mo.position.set(x, base - 0.004, z); mo.receiveShadow = true; g.add(mo);
    for (let i = 0; i < 7; i++) { const a = R() * 6.28, rr = (0.06 + R() * 0.07) * s; P.rock(g, P.stone('#b9b4a8', 'peb'), x + Math.cos(a) * rr, base + 0.004, z + Math.sin(a) * rr, 0.012 * s * (0.7 + R()), 700 + i, 0.55, a); }
  };
  P.tex = { cached, cvs, texOf };
})();
