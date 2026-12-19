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
  const ikShadeMat = (c, def) => cached('ikshade|' + c + '|' + (ikLamp(def).K || 3000), () => new T.MeshStandardMaterial({ color: c, roughness: 0.92, side: T.DoubleSide, emissive: ikMix(ikKelvin(ikLamp(def).K || 3000), c, 0.55), emissiveIntensity: 0.38 }));
  const ikOpal = (def) => cached('ikopal|' + (ikLamp(def).K || 3000), () => new T.MeshStandardMaterial({ color: '#f6f1e6', roughness: 0.3, emissive: ikMix(ikKelvin(ikLamp(def).K || 3000), '#ffffff', 0.4), emissiveIntensity: 0.75 }));
  const ikBody = (c, o) => plain(c, Object.assign({ roughness: 0.38, metalness: lum(c) > 0.5 && lum(c) < 0.8 ? 0.55 : 0.25 }, o || {}));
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
