/* ================= SKLYPAS, 7 dalis (agentas L, GRAFIKOS KARTELĖ): sodas =================
 * Japoniškas sodas su bonsai, dekoratyvinės žolės, gėlynai, fontanai, sodo šviestuvai. 12 variantų kiekvienam (4 formos × 3 paletės), 3 kainų lygiai, 3D (bazė / vid. / aukšta),
 * lapų kortelės (alpha), PBR akmuo/žvyras/mediena, naktį švietimo dėmės. Bendras augalų rinkinys – i-sklypas-daiktai6a-augalai.js (SK.plant). */
(function () {
  const N = window.N = window.N || {}, T = window.THREE;
  if (!N || !T || !N.SkDaiktai || !N.SkDaiktai.defineNew || !N.SkDaiktai.plant) return;
  const SK = N.SkDaiktai, P = SK.plant, { mat, B, CY, SPH, lighten } = SK.kit, rng = P.rng;
  const gmat = (c, id) => { try { return N._matOf ? N._matOf({ tex: 'grass', color: c, id: 'sk-gr-' + id + c }) : mat(c, { roughness: 1 }); } catch (e) { return mat(c, { roughness: 1 }); } };
  const ELLP = (g, m, rx, rz, y, x, z, seg) => { const me = new T.Mesh(new T.CircleGeometry(1, seg || 40), m); me.rotation.x = -Math.PI / 2; me.scale.set(rx, rz, 1); me.position.set(x || 0, y, z || 0); me.receiveShadow = true; g.add(me); return me; };
  const PLANE = (g, m, w, d, y, x, z) => { const me = new T.Mesh(new T.PlaneGeometry(w, d), m); me.rotation.x = -Math.PI / 2; me.position.set(x || 0, y, z || 0); me.receiveShadow = true; g.add(me); return me; };
  const lerp = (a, b, t) => a + (b - a) * t;
  /** Suplotos plokštumos (iš akmens) taškas: nuo kraštų – ribos akmenys. */
  const edgeStones = (g, m, x0, z0, x1, z1, n, seed, r0) => { const R = rng(seed); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; P.rock(g, m, lerp(x0, x1, t) + (R() - 0.5) * 0.05, 0, lerp(z0, z1, t) + (R() - 0.5) * 0.05, (r0 || 0.1) * (0.8 + R() * 0.5), seed * 31 + i, 0.55, R() * 6); } };
  /** Ratilai žvyre (aukščio žemėlapis): koncentriniai apie akmenis, kitur lygiagrečios linijos. */
  const rake = (rocks, w, d) => (g, S) => {
    g.lineCap = 'round'; const ex = S / w, ez = S / d, st = 0.05, ridge = '#b4b4b4', groove = '#747474';
    const wave = (y, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); for (let x = 0; x <= S; x += 8) { const yy = y + Math.sin(x / ex * 6 + y * 0.013) * 0.007 * ez; if (x) g.lineTo(x, yy); else g.moveTo(x, yy); } g.stroke(); };
    for (let y = 0.02 * ez; y < S; y += st * ez) { wave(y, ridge, 2); wave(y + 0.022 * ez, groove, 2); }
    for (const [rx, rz, rr] of rocks) { const cx = (rx + w / 2) * ex, cy = (0.5 + rz / d) * S; g.fillStyle = '#808080'; g.beginPath(); g.ellipse(cx, cy, (rr + 0.14) * ex, (rr + 0.14) * ez, 0, 0, 7); g.fill();
      for (let k = 0; k < 8; k++) { const r2 = rr + 0.18 + k * st; g.strokeStyle = ridge; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, cy, r2 * ex, r2 * ez, 0, 0, 7); g.stroke(); g.strokeStyle = groove; g.beginPath(); g.ellipse(cx, cy, (r2 + 0.022) * ex, (r2 + 0.022) * ez, 0, 0, 7); g.stroke(); } }
  };
  const gravel = (g, c, w, d, y, key, rocks, x, z) => { const m = P.gravelMat(c, key, rocks ? rake(rocks, w, d) : null); return PLANE(g, m, w, d, y, x, z); };
  const moss = () => P.moss();

  /** Gražiai suformuotas medis (niwaki / klevas): kamienas su lenkimu, 3–5 pliušai. */
  function niwaki(g, x, z, s, kind, col, seed) {
    const R = rng(seed), wd = P.wood('#4e3d2e', 'niw'), lean = (R() - 0.5) * 0.5 * s, H = 1.7 * s;
    P.taperTube(g, [[x, 0, z], [x + lean * 0.4, H * 0.3, z + 0.1 * s], [x - lean * 0.2, H * 0.6, z - 0.06 * s], [x + lean * 0.6, H, z]], 0.09 * s, 0.025 * s, wd, 10);
    const needle = kind === 0, fm = P.foliageMat(col, needle), pads = kind === 0 ? [[0.0, 1.0, 0, 0.5], [-0.55, 0.78, 0.1, 0.4], [0.5, 0.62, -0.1, 0.36], [-0.2, 0.46, 0.4, 0.28]] : [[0, 1.02, 0, 0.55], [-0.5, 0.8, 0.12, 0.38], [0.45, 0.7, -0.1, 0.34]];
    P.taperTube(g, [[x - lean * 0.2, H * 0.55, z], [x - 0.4 * s, H * 0.72, z + 0.12 * s], [x - 0.6 * s, H * 0.8, z + 0.1 * s]], 0.03 * s, 0.01 * s, wd, 7);
    pads.forEach((q, i) => P.cardCloud(g, x + lean * 0.6 + q[0] * s, H * q[1] + 0.05 * s, z + q[2] * s, q[3] * s * 1.2, q[3] * s * 0.5, q[3] * s * 1.1, 110, 0.27 * s, fm, seed * 5 + i));
    pads.forEach((q, i) => P.cardCloud(g, x + lean * 0.6 + q[0] * s, H * q[1] + 0.05 * s, z + q[2] * s, q[3] * s * 1.25, q[3] * s * 0.55, q[3] * s * 1.15, 80, 0.27 * s, P.cardMat(P.foliageTex(needle), lighten(col, 0.18), 'med', 'nf' + (needle ? 1 : 0)), seed * 9 + i));
  }
  /** Skaidri tiltelio pakopa (medinė arka). */
  function bridge(g, x, z, L, wd, y0) {
    const wood = P.wood('#8a5b3a', 'tilt'), dark = P.wood('#5f3f29', 'tiltd'), n = 11;
    for (let i = 0; i < n; i++) { const t = i / (n - 1), px = x + (t - 0.5) * L, h = 0.26 * Math.sin(t * Math.PI) + y0, slope = 0.26 * Math.PI * Math.cos(t * Math.PI) / L, pl = B(g, wood, -L / n * 0.46, -0.02, -wd / 2, L / n * 0.46, 0.02, wd / 2); pl.position.set(px, h, z); pl.rotation.z = Math.atan(slope); }
    for (const sz of [-1, 1]) { const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([x + (t - 0.5) * L, 0.26 * Math.sin(t * Math.PI) + y0 + 0.02, z + sz * (wd / 2 - 0.02)]); } P.taperTube(g, pts, 0.03, 0.03, dark, 8); for (let i = 0; i <= 4; i++) { const t = i / 4, px = x + (t - 0.5) * L, h = 0.26 * Math.sin(t * Math.PI) + y0; CY(g, dark, px, h, z + sz * (wd / 2 - 0.02), 0.025, 0.36, 8); }
      const pts2 = pts.map((p) => [p[0], p[1] + 0.36, p[2]]); P.taperTube(g, pts2, 0.022, 0.022, dark, 8); }
  }

  /* ================= 1) Japoniškas sodas ================= */
  SK.defineNew({
    cat: 'sk-japonu-sodas', id: 'aplinka-japonu-sodas', name: 'Japoniškas sodas su bonsai', w: 400, d: 300, h: 190, base: 'APL-44', eur: [1200, 4500, 16000], prefer: 'rear', kw: 'japonu sodas bonsai karesansui zen akmenys zibintas tiltelis arbata',
    forms: ['Sausas sodas (karesansui)', 'Tvenkinys su tilteliu', 'Arbatos kampelis', 'Bonsai ekspozicija'], pal: [['šviesus žvyras, žalia', '#dcd6c5', '#3f7a3a'], ['pilkas žvyras, raudonas klevas', '#aeb0ab', '#b2402c'], ['tamsus bazaltas, sodri žalia', '#6b6f6d', '#2f6a3a']],
    model(g, w, d, h, c, c2, form) {
      const hw = w / 2, hd = d / 2, R = rng(form * 17 + 5), st = P.stone('#868883', 'jp'), st2 = P.stone('#6e706c', 'jp2'), key = form + '|' + w.toFixed(1) + '|' + d.toFixed(1) + '|' + c;
      const lant = (x, z, s) => P.lantern(g, x, 0.02, z, s || 1.3, '#9a9c97', '#ffc878');
      const border = () => { edgeStones(g, st2, -hw + 0.1, -hd + 0.1, hw - 0.1, -hd + 0.1, 11, 3, 0.1); edgeStones(g, st2, -hw + 0.1, hd - 0.1, hw - 0.1, hd - 0.1, 11, 4, 0.1); edgeStones(g, st2, -hw + 0.1, -hd + 0.1, -hw + 0.1, hd - 0.1, 8, 5, 0.1); edgeStones(g, st2, hw - 0.1, -hd + 0.1, hw - 0.1, hd - 0.1, 8, 6, 0.1); };
      if (form !== 0) border();
      if (form === 0) { // sausas sodas
        const rocks = [[-hw * 0.35, hd * 0.1, 0.3], [-hw * 0.12, -hd * 0.12, 0.2], [-hw * 0.2, hd * 0.32, 0.15], [hw * 0.38, -hd * 0.25, 0.26], [hw * 0.55, -hd * 0.05, 0.16]];
        gravel(g, c, w - 0.2, d - 0.2, 0.012, key, rocks);
        rocks.forEach((q, i) => { P.rock(g, i % 2 ? st2 : st, q[0], 0, q[1], q[2], 20 + i, 0.8 + R() * 0.3, R() * 6); });
        edgeStones(g, st2, -hw + 0.1, -hd + 0.1, hw - 0.1, -hd + 0.1, 11, 3, 0.1); edgeStones(g, st2, -hw + 0.1, hd - 0.1, hw - 0.1, hd - 0.1, 11, 4, 0.1); edgeStones(g, st2, -hw + 0.1, -hd + 0.1, -hw + 0.1, hd - 0.1, 8, 5, 0.1); edgeStones(g, st2, hw - 0.1, -hd + 0.1, hw - 0.1, hd - 0.1, 8, 6, 0.1);
        niwaki(g, hw * 0.62, hd * 0.45, 0.9, 0, lighten(c2, -0.1), 31); lant(hw * 0.78, -hd * 0.62, 1.2);
        for (let i = 0; i < 6; i++) P.cardCloud(g, -hw + 0.3 + R() * 0.5, 0.1, -hd + 0.3 + i * 0.3, 0.16, 0.09, 0.16, 12, 0.09, P.foliageMat(lighten(c2, 0.12)), 70 + i);
      } else if (form === 1) { // tvenkinys su tilteliu
        const pr = 0.4 * w, pz = 0.3 * d; gravel(g, c, w - 0.2, d - 0.2, 0.01, key, null);
        ELLP(g, mat('#243229', { roughness: 0.9 }), pr, pz, 0.015, -0.2, -0.05, 44);
        const wm = SK.waterMat ? SK.waterMat('#3f8f93', 'med') : mat('#3f8f93', { roughness: 0.05, transparent: true, opacity: 0.85 }); ELLP(g, wm, pr * 0.98, pz * 0.98, 0.06, -0.2, -0.05, 44);
        for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, rx = Math.cos(a) * pr * (0.98 + R() * 0.06) - 0.2, rz = Math.sin(a) * pz * (0.98 + R() * 0.06) - 0.05; P.rock(g, i % 3 ? st : st2, rx, 0, rz, 0.1 + R() * 0.1, 80 + i, 0.55 + R() * 0.3, R() * 6); }
        bridge(g, -0.2, -0.05, pr * 1.9, 0.62, 0.08);
        niwaki(g, hw * 0.7, -hd * 0.55, 0.65, 1, c2, 41); lant(hw * 0.6, hd * 0.6, 1.2);
        for (let i = 0; i < 3; i++) { const lx = -0.2 + (R() - 0.5) * pr * 1.2, lz = -0.05 + (R() - 0.5) * pz * 1.1; const lil = new T.Mesh(new T.CircleGeometry(0.11, 12, 0.3, 5.6), mat('#3f7a3a', { roughness: 0.6, side: T.DoubleSide })); lil.rotation.x = -Math.PI / 2; lil.position.set(lx, 0.065, lz); g.add(lil); }
        const bl = []; for (let i = 0; i < 60; i++) { const a = R() * Math.PI * 2; bl.push({ x: -0.2 - pr * 0.85 + R() * 0.2, z: -0.05 + (R() - 0.5) * 0.9, h: 0.5 + R() * 0.5, w: 0.018, lean: (R() - 0.5) * 0.5, dir: a, bend: (R() - 0.5) * 0.6 }); } P.blades(g, bl, P.bladeMat('#5f8a3a'), 5);
        for (let i = 0; i < 3; i++) { const kf = SPH(g, mat(['#e8581c', '#f1ede4', '#e8a91c'][i], { roughness: 0.5 }, 'high'), -0.4 + R() * 0.5, 0.025, -0.1 + R() * 0.2, 0.07, 1.9, 0.5, 0.7); kf.rotation.y = R() * 6; }
      } else if (form === 2) { // arbatos kampelis
        gravel(g, c, w - 0.2, d - 0.2, 0.01, key, null);
        for (let i = 0; i < 7; i++) { const t = i / 6; P.rock(g, st, lerp(-hw * 0.6, hw * 0.1, t) + (R() - 0.5) * 0.08, 0, lerp(hd * 0.6, -hd * 0.1, t) + (R() - 0.5) * 0.08, 0.2 + R() * 0.05, 100 + i, 0.28, R() * 6); }
        // tsukubai
        P.rock(g, st2, hw * 0.35, 0, -hd * 0.1, 0.32, 120, 0.9, 1); const wmat = SK.waterMat ? SK.waterMat('#4a8a8d', 'med') : mat('#4a8a8d', { roughness: 0.05, transparent: true, opacity: 0.8 }); ELLP(g, wmat, 0.16, 0.16, 0.3, hw * 0.35, -hd * 0.1, 20);
        const bam = P.wood('#b5a468', 'bam'), spout = CY(g, bam, hw * 0.35 + 0.3, 0.35, -hd * 0.1, 0.022, 0.5, 10); spout.rotation.z = 1.2; spout.position.y = 0.45;
        // bambukinė tvora (kenninji)
        const bn = Math.round(w / 0.1) - 2; for (let i = 0; i < bn; i++) { const x = -hw + 0.1 + i * 0.1, hh = 1.35 + (R() - 0.5) * 0.04; CY(g, bam, x, 0, -hd + 0.12, 0.034, hh, 10); for (let k = 1; k < 4; k++) CY(g, P.wood('#8f7f4a', 'bamn'), x, k * 0.33, -hd + 0.12, 0.037, 0.018, 10); }
        for (const yy of [0.35, 0.95]) CY(g, P.wood('#6e5a38', 'bam2'), 0, yy, -hd + 0.16, 0.025, w - 0.2, 8).rotation.z = Math.PI / 2;
        lant(-hw * 0.7, -hd * 0.45, 1.5); niwaki(g, hw * 0.7, hd * 0.5, 0.8, 1, c2, 55);
        P.bonsai(g, -hw * 0.05, 0.4, hd * 0.55, 0.9, 0, lighten(c2, -0.1), '#6b4a3a', 5); B(g, P.wood('#7a5a3a', 'stand'), -hw * 0.05 - 0.2, 0, hd * 0.55 - 0.2, -hw * 0.05 + 0.2, 0.4, hd * 0.55 + 0.2);
      } else { // bonsai ekspozicija
        const rk3 = [[-hw * 0.55, hd * 0.55, 0.2], [hw * 0.1, hd * 0.62, 0.15], [hw * 0.55, hd * 0.45, 0.12]]; gravel(g, c, w - 0.2, d - 0.2, 0.01, key, rk3); rk3.forEach((q, i) => P.rock(g, i % 2 ? st : st2, q[0], 0, q[1], q[2], 160 + i, 1.0, R() * 6));
        const tw = Math.min(w - 0.6, 2.6), tz = -0.1, wd = P.wood('#7a5636', 'bt');
        B(g, wd, -tw / 2, 0.55, tz - 0.35, tw / 2, 0.6, tz + 0.35); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, wd, sx * (tw / 2 - 0.08) - 0.04, 0, tz + sz * 0.28 - 0.04, sx * (tw / 2 - 0.08) + 0.04, 0.55, tz + sz * 0.28 + 0.04);
        B(g, st, -tw / 2 + 0.02, 0.6, tz - 0.31, tw / 2 - 0.02, 0.63, tz + 0.31); // akmens plokštė
        const kinds = [[0, lighten(c2, -0.12), '#3a4a63'], [1, c2, '#7a3a2a'], [2, lighten(c2, -0.2), '#4a4f54'], [1, lighten(c2, 0.1), '#2f3a2f']];
        kinds.slice(0, tw > 2 ? 4 : 3).forEach((q, i, a) => P.bonsai(g, lerp(-tw / 2 + 0.4, tw / 2 - 0.4, i / (a.length - 1)), 0.63, tz, 0.95, q[0], q[1], q[2], 10 + i));
        for (let i = 0; i < 5; i++) P.rock(g, st2, lerp(-tw / 2, tw / 2, R()), 0, tz + 0.5 + R() * 0.3, 0.09 + R() * 0.05, 140 + i, 0.5, R() * 6);
        lant(hw * 0.75, hd * 0.55, 1.0); niwaki(g, -hw * 0.75, hd * 0.55, 0.7, 0, lighten(c2, -0.1), 61);
      }
    }
  });

  /* ================= 2) Dekoratyvinės žolės ================= */
  const clump = (g, x, z, h, r, n, col, seed, tier, blue) => {
    const R = rng(seed), specs = [[], [], []];
    for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, rr = Math.sqrt(R()) * r * 0.35; specs[i % 3].push({ x: x + Math.cos(a) * rr, z: z + Math.sin(a) * rr, h: h * (0.7 + R() * 0.45), w: 0.03 + R() * 0.02, lean: 0.25 + R() * 0.6, dir: a + (R() - 0.5) * 0.5, bend: 0.5 + R() * 1.1 }); }
    const cs = [col, lighten(col, 0.18), lighten(col, -0.14)]; specs.forEach((s, i) => P.blades(g, s, P.bladeMat(cs[i], tier), 6));
  };
  const plumes = (g, x, z, h, r, n, col, seed, tier) => {
    const R = rng(seed), stems = [], heads = []; const m = P.cardMat(P.plumeTex(), col, tier, 'plume');
    for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, rr = Math.sqrt(R()) * r * 0.3, lean = 0.12 + R() * 0.3, hh = h * (0.95 + R() * 0.35), sx = x + Math.cos(a) * rr, sz = z + Math.sin(a) * rr;
      stems.push({ x: sx, z: sz, h: hh, w: 0.012, lean, dir: a, bend: 0.3 }); const ex = sx + Math.cos(a) * Math.sin(lean + 0.3) * hh * 0.9, ez = sz + Math.sin(a) * Math.sin(lean + 0.3) * hh * 0.9, ey = hh * 0.92;
      for (let k = 0; k < 2; k++) { const q = new T.PlaneGeometry(0.1, 0.34); q.translate(0, 0.1, 0); q.rotateX(-0.45); q.rotateY(a + k * Math.PI / 2 + Math.PI / 2); q.translate(ex, ey, ez); heads.push(q); } }
    P.blades(g, stems, P.bladeMat(lighten(col, -0.3), tier), 5);
    if (heads.length) { const pos = [], uv = [], nor = [], idx = []; heads.forEach((q) => { const o = pos.length / 3, pa = q.attributes.position, ua = q.attributes.uv; for (let i = 0; i < pa.count; i++) { pos.push(pa.getX(i), pa.getY(i), pa.getZ(i)); uv.push(ua.getX(i), ua.getY(i)); nor.push(0, 1, 0); } q.index.array.forEach((v) => idx.push(v + o)); }); const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setIndex(idx); const me = new T.Mesh(geo, m); me.castShadow = true; g.add(me); }
  };
  SK.defineNew({
    cat: 'sk-zoles', id: 'aplinka-dekoratyvines-zoles', name: 'Dekoratyvinių žolių kompozicija', w: 300, d: 150, h: 130, base: 'APL-44', eur: [180, 700, 2600], prefer: 'rear', kw: 'zoles dekoratyvines miscanthus pennisetum kostre lysve augalai',
    forms: ['Miscanthus (aukšti kupstai)', 'Pennisetum (plunksnos)', 'Mišri juosta su akmenimis', 'Žolių lysvė su plieniniu apvadu'], pal: [['auksinė', '#b8a24c', '#ece0b4'], ['žalia', '#6e9c48', '#eae6d0'], ['bordo-rausva', '#8a4a3c', '#e8c8b8']],
    model(g, w, d, h, c, c2, form) {
      const hw = w / 2, hd = d / 2, R = rng(form * 13 + 3), mulch = P.gravelMat('#8c8678', 'mulch' + form + w.toFixed(1), null), st = P.stone('#868883', 'zl');
      PLANE(g, mulch, w - 0.1, d - 0.1, 0.01, 0, 0);
      const border = () => { edgeStones(g, st, -hw + 0.08, -hd + 0.08, hw - 0.08, -hd + 0.08, 12, 2, 0.1); edgeStones(g, st, -hw + 0.08, hd - 0.08, hw - 0.08, hd - 0.08, 12, 3, 0.1); edgeStones(g, st, -hw + 0.08, -hd + 0.08, -hw + 0.08, hd - 0.08, 6, 4, 0.1); edgeStones(g, st, hw - 0.08, -hd + 0.08, hw - 0.08, hd - 0.08, 6, 5, 0.1); };
      const steel = mat('#46403a', { roughness: 0.55, metalness: 0.8 });
      const frame = () => { for (const [x0, z0, x1, z1] of [[-hw, -hd, hw, -hd + 0.02], [-hw, hd - 0.02, hw, hd], [-hw, -hd, -hw + 0.02, hd], [hw - 0.02, -hd, hw, hd]]) B(g, steel, x0, 0, z0, x1, 0.2, z1); };
      const nx = Math.max(2, Math.round(w / 0.85));
      if (form === 0) { border(); for (let i = 0; i < nx; i++) for (let j = 0; j < 2; j++) { const x = lerp(-hw + 0.5, hw - 0.5, nx > 1 ? i / (nx - 1) : 0.5) + (j ? 0.35 : 0), z = j ? hd * 0.35 : -hd * 0.25; const sd = i * 5 + j; clump(g, x, z, 1.1 + R() * 0.3, 0.75, 34, c, sd, null); clump(g, x, z, 1.1, 0.75, 26, c, sd + 100, 'med'); clump(g, x, z, 1.1, 0.75, 30, c, sd + 200, 'high'); plumes(g, x, z, 1.1, 0.7, 6, c2, sd + 300, 'med'); } }
      else if (form === 1) { border(); for (let i = 0; i < nx + 1; i++) for (let j = 0; j < 2; j++) { const x = lerp(-hw + 0.45, hw - 0.45, i / nx) + (j ? 0.25 : 0), z = j ? hd * 0.3 : -hd * 0.3, sd = i * 7 + j; clump(g, x, z, 0.62 + R() * 0.12, 0.5, 30, c, sd, null); clump(g, x, z, 0.62, 0.5, 24, c, sd + 100, 'med'); clump(g, x, z, 0.62, 0.5, 30, c, sd + 200, 'high'); plumes(g, x, z, 0.62, 0.45, 12, c2, sd + 300, null); plumes(g, x, z, 0.62, 0.45, 10, c2, sd + 400, 'med'); } }
      else if (form === 2) { border(); [[-0.8, -0.3, 0.7], [0.1, 0.1, 0.55], [0.8, -0.35, 0.8], [-0.1, -0.4, 0.9]].forEach((q, i) => { clump(g, q[0] * hw / 1.2, q[1] * hd, q[2], 0.6, 30, c, 40 + i, null); clump(g, q[0] * hw / 1.2, q[1] * hd, q[2], 0.6, 24, c, 140 + i, 'med'); plumes(g, q[0] * hw / 1.2, q[1] * hd, q[2], 0.5, 8, c2, 240 + i, 'med'); });
        for (let i = 0; i < 5; i++) clump(g, lerp(-hw + 0.4, hw - 0.4, i / 4), hd * 0.55, 0.28, 0.35, 24, '#7f9fb0', 60 + i, null);
        P.rock(g, st, -hw * 0.3, 0, hd * 0.25, 0.26, 91, 0.7, 1); P.rock(g, st, hw * 0.45, 0, hd * 0.3, 0.2, 92, 0.65, 2); P.rock(g, P.stone('#6e706c', 'zl2'), hw * 0.1, 0, -hd * 0.05, 0.14, 93, 0.6, 3); }
      else { frame(); for (let i = 0; i < nx; i++) clump(g, lerp(-hw + 0.45, hw - 0.45, nx > 1 ? i / (nx - 1) : 0.5), -hd * 0.45, 1.0 + R() * 0.2, 0.6, 32, c, 70 + i, null), clump(g, lerp(-hw + 0.45, hw - 0.45, nx > 1 ? i / (nx - 1) : 0.5), -hd * 0.45, 1.0, 0.6, 24, c, 170 + i, 'med'), plumes(g, lerp(-hw + 0.45, hw - 0.45, nx > 1 ? i / (nx - 1) : 0.5), -hd * 0.45, 1.0, 0.55, 6, c2, 270 + i, 'med');
        for (let i = 0; i < nx * 2; i++) { const x = lerp(-hw + 0.3, hw - 0.3, i / (nx * 2 - 1)), z = hd * 0.2 + (i % 2) * 0.2; clump(g, x, z, 0.4, 0.4, 22, lighten(c, 0.1), 80 + i, null); clump(g, x, z, 0.4, 0.4, 18, lighten(c, 0.1), 180 + i, 'high'); }
        for (let i = 0; i < 3; i++) P.rock(g, st, lerp(-hw * 0.6, hw * 0.6, i / 2), 0, hd * 0.65, 0.09, 95 + i, 0.5, i); }
    }
  });

  /* ================= 3) Gėlynai ================= */
  /** Gėlių galvutės (alpha kortelės): list [x,y,z,s,tilt]; kind – petalTex tipas; vertikalios (levanda) – kryžminės. */
  const soft = (c) => { const o = new T.Color(c), h = {}; o.getHSL(h); o.setHSL(h.h, h.s * 0.62, Math.min(0.86, h.l * 0.95 + 0.1)); return '#' + o.getHexString(); };
  const heads = (g, list, kind, col, tier, seed) => {
    if (!list.length) return; const R = rng(seed), pos = [], uv = [], nor = [], idx = [], upr = kind === 3, m = P.cardMat(P.petalTex(kind), soft(col), tier, 'pt' + kind);
    list.forEach((q) => {
      const o = pos.length / 3, ph = R() * Math.PI * 2, tl = upr ? 0 : 0.35 + R() * 0.55, v = [[-1, 0], [1, 0], [1, 1], [-1, 1]];
      for (let k = 0; k < (upr ? 2 : 1); k++) { const ro = pos.length / 3; for (const [a, b] of v) { let x = a * q[3] / 2, y = 0, z = -b * q[3] / 2 + q[3] / 2 * 0; if (upr) { y = b * q[3]; z = 0; x = a * q[3] * 0.17; } // vertikali kortelė
          const ca = Math.cos(ph + k * Math.PI / 2), sa = Math.sin(ph + k * Math.PI / 2), tc = Math.cos(tl), ts = Math.sin(tl); let yy = y * tc - z * ts, zz = y * ts + z * tc; const xx = x * ca - zz * sa, zz2 = x * sa + zz * ca; pos.push(q[0] + xx, q[1] + yy, q[2] + zz2); uv.push((a + 1) / 2, upr ? b : (b + 1) / 2); nor.push(0, 1, 0); }
        idx.push(ro, ro + 1, ro + 2, ro, ro + 2, ro + 3); }
    });
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
    const me = new T.Mesh(geo, m); me.castShadow = true; me.receiveShadow = true; g.add(me);
  };
  const stemsAt = (g, list, col, tier) => P.blades(g, list.map((q) => ({ x: q[0], z: q[2], h: q[1], w: 0.011, lean: q[4] || 0.1, dir: q[5] || 0, bend: 0.1 })), P.bladeMat(col, tier), 3);
  SK.defineNew({
    cat: 'sk-gelynas', id: 'aplinka-gelynai', name: 'Gėlynas', w: 300, d: 120, h: 70, base: 'APL-44', eur: [200, 800, 3000], prefer: 'rear', kw: 'gelynas gelės rozės levanda pievele daugiametės lysvė',
    forms: ['Daugiametės gėlės', 'Rožynas', 'Levandų lysvė', 'Laukinių gėlių pievelė'], pal: [['rožinė', '#d85c8c', '#f4e0ea'], ['violetinė-mėlyna', '#7a5cc8', '#e6dcf6'], ['geltona-oranžinė', '#f2a82c', '#e8602a']],
    model(g, w, d, h, c, c2, form) {
      const hw = w / 2, hd = d / 2, R = rng(form * 11 + 1), soil = P.gravelMat('#6a4c36', 'soil' + form + w.toFixed(1), null), brick = mat('#8a4b36', { roughness: 0.85 });
      B(g, P.stone('#8a8680', 'gb'), -hw, 0, -hd, hw, 0.14, -hd + 0.1); B(g, P.stone('#8a8680', 'gb'), -hw, 0, hd - 0.1, hw, 0.14, hd); B(g, P.stone('#8a8680', 'gb'), -hw, 0, -hd + 0.1, -hw + 0.1, 0.14, hd - 0.1); B(g, P.stone('#8a8680', 'gb'), hw - 0.1, 0, -hd + 0.1, hw, 0.14, hd - 0.1);
      B(g, mat('#3b2c20', { roughness: 1 }), -hw + 0.1, 0, -hd + 0.1, hw - 0.1, 0.12, hd - 0.1); PLANE(g, soil, w - 0.2, d - 0.2, 0.121, 0, 0);
      const fol = P.foliageMat('#4d7a35'), fol2 = P.foliageMat('#5f8c3a'), area = [];
      for (let x = -hw + 0.25; x < hw - 0.2; x += 0.22) for (let z = -hd + 0.25; z < hd - 0.2; z += 0.22) area.push([x + (R() - 0.5) * 0.12, z + (R() - 0.5) * 0.12]);
      const L = [], L2 = [], stems = [];
      if (form === 0) { area.forEach((q, i) => { const front = (q[1] + hd) / d; P.cardCloud(g, q[0], 0.2, q[1], 0.13, 0.07, 0.13, 10, 0.12, fol, i); const hh = 0.42 + (1 - front) * 0.3 + R() * 0.1; (i % 2 ? L : L2).push([q[0], 0.14 + hh, q[1], 0.2 + R() * 0.05]); stems.push([q[0], hh, q[1], 0, 0.08, R() * 6]); }); stemsAt(g, stems, '#4d7a35'); heads(g, L, 0, c, null, 5); heads(g, L2, 0, c2, null, 6); }
      else if (form === 1) { for (let i = 0; i < 5; i++) { const x = lerp(-hw + 0.45, hw - 0.45, i / 4), z = (i % 2 ? 0.18 : -0.12) * d; P.cardCloud(g, x, 0.5, z, 0.32, 0.34, 0.32, 46, 0.16, P.foliageMat('#3f6a2f'), 10 + i); P.cardCloud(g, x, 0.5, z, 0.34, 0.34, 0.34, 30, 0.16, P.cardMat(P.foliageTex(), '#5f8c3a', 'med', 'rf'), 20 + i); const hs = []; for (let k = 0; k < 9; k++) { const a = R() * 6.28, rr = 0.2 + R() * 0.12; hs.push([x + Math.cos(a) * rr, 0.42 + R() * 0.4, z + Math.sin(a) * rr, 0.14 + R() * 0.04]); } heads(g, hs, 2, i % 2 ? c : c2, null, 30 + i); }
        area.filter((q, i) => i % 3 === 0).forEach((q, i) => P.cardCloud(g, q[0], 0.18, q[1], 0.12, 0.06, 0.12, 8, 0.1, fol2, 70 + i)); }
      else if (form === 2) { const pi = Math.max(0, SK.VAR['sk-gelynas'].findIndex((v) => v[1] === c)) % 3, vio = ['#8a74c9', '#6f86d6', '#a283cc'][pi], vio2 = ['#a897dc', '#93a6e4', '#c0a6dc'][pi], grey = P.foliageMat('#8da38c'), grey2 = P.cardMat(P.foliageTex(), '#a3b5a0', 'med', 'lv');
        for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const x = lerp(-hw + 0.35, hw - 0.35, i / 5) + (j ? 0.2 : 0), z = (j ? 0.22 : -0.2) * d; P.cardCloud(g, x, 0.27, z, 0.3, 0.16, 0.3, 46, 0.15, grey, 40 + i * 2 + j); P.cardCloud(g, x, 0.28, z, 0.32, 0.17, 0.32, 24, 0.15, grey2, 140 + i * 2 + j);
          const hs = [], hs2 = [], ss = []; for (let k = 0; k < 22; k++) { const a = R() * 6.28, rr = Math.sqrt(R()) * 0.27, hh = 0.3 + R() * 0.18; (k % 2 ? hs : hs2).push([x + Math.cos(a) * rr, 0.14 + hh, z + Math.sin(a) * rr, 0.24 + R() * 0.08]); ss.push([x + Math.cos(a) * rr, hh, z + Math.sin(a) * rr, 0, 0.05, a]); }
          stemsAt(g, ss, '#7f9a72'); heads(g, hs, 3, vio, null, 50 + i); heads(g, hs2, 3, vio2, 'med', 60 + i); }
        if (w > 2) { B(g, P.wood('#8a5b3a', 'bnc'), -0.3, 0.45, hd + 0.2, 0.3, 0.48, hd + 0.45); } }
      else { area.forEach((q, i) => { const kind = [0, 3, 4][i % 3], hh = 0.3 + R() * 0.35; P.cardCloud(g, q[0], 0.2, q[1], 0.14, 0.1, 0.14, 8, 0.12, fol, 90 + i); stems.push([q[0], hh, q[1], 0, 0.08, R() * 6]); (kind === 0 ? L : kind === 4 ? L2 : []).push([q[0], 0.14 + hh, q[1], 0.15 + R() * 0.05]); if (kind === 3) { stems.pop(); stems.push([q[0], hh, q[1], 0, 0.08, R() * 6]); } });
        stemsAt(g, stems, '#5f8c3a'); heads(g, L, 0, c, null, 80); heads(g, L2, 4, c2, null, 81); const sp = area.filter((q, i) => i % 3 === 1).map((q) => [q[0], 0.14 + 0.5, q[1], 0.36]); heads(g, sp, 3, lighten(c, 0.2), null, 82);
        const bl = []; for (let i = 0; i < 90; i++) bl.push({ x: (R() - 0.5) * (w - 0.3), z: (R() - 0.5) * (d - 0.3), h: 0.4 + R() * 0.5, w: 0.02, lean: R() * 0.5, dir: R() * 6.28, bend: R() * 0.8 }); P.blades(g, bl, P.bladeMat('#8fa24a'), 5); }
      // aukštesnė kokybė: papildomi žiedai
      if (form !== 1) { const x2 = []; area.forEach((q, i) => { if (i % 2) x2.push([q[0] + 0.05, 0.14 + 0.3 + R() * 0.3, q[1] + 0.04, 0.12]); }); heads(g, x2, form === 2 ? 3 : form === 3 ? 0 : 0, form === 2 ? lighten(c, 0.3) : c2, 'high', 99); }
    }
  });

  /* ================= 4) Fontanai ================= */
  const jet = (g, x, z, y0, hMax, reach, ang, m, r) => { const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new T.Vector3(x + Math.cos(ang) * reach * t, y0 + 4 * hMax * t * (1 - t), z + Math.sin(ang) * reach * t)); } const geo = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, r || 0.011, 6, false); const me = new T.Mesh(geo, m); me.castShadow = false; g.add(me); };
  SK.defineNew({
    cat: 'sk-fontanas', id: 'aplinka-fontanai', name: 'Sodo fontanas', w: 200, d: 200, h: 160, base: 'APL-44', eur: [900, 3500, 14000], prefer: 'rear', kw: 'fontanas vanduo sodas akmuo purkstukai',
    forms: ['Pakopinis fontanas', 'Modernus monolitas', 'Sieninis fontanas', 'Purkštukų baseinėlis'], pal: [['šviesus akmuo', '#cdc6b5'], ['tamsus akmuo', '#5a5f61'], ['corten plienas', '#8a4b2a']],
    model(g, w, d, h, c, c2, form) {
      const r = Math.min(w, d) / 2, R = rng(form * 7 + 2), stn = /8a4b2a/i.test(c) ? mat(c, { roughness: 0.55, metalness: 0.75 }) : P.stone(c, 'fo'), stn2 = /8a4b2a/i.test(c) ? mat(lighten(c, -0.2), { roughness: 0.6, metalness: 0.7 }) : P.stone(lighten(c, -0.12), 'fo2');
      const wm = SK.waterMat ? SK.waterMat('#62b8cf', 'med') : mat('#62b8cf', { roughness: 0.05, transparent: true, opacity: 0.85 }), jm = new T.MeshStandardMaterial({ color: '#e9f6fb', roughness: 0.05, transparent: true, opacity: 0.8, emissive: '#7fd8ff', emissiveIntensity: 0.0 });
      const lathe = (m, pts, seg, y) => { const me = new T.Mesh(new T.LatheGeometry(pts.map((q) => new T.Vector2(q[0], q[1])), seg || 40), m); me.position.y = y || 0; me.castShadow = me.receiveShadow = true; g.add(me); me.material.side = T.DoubleSide; return me; };
      const glow = mat('#e8f6ff', { glow: '#7fd8ff', roughness: 0.4 }, 'high');
      if (form === 0) { // pakopinis
        lathe(stn, [[0, 0], [r * 0.98, 0], [r, 0.04], [r, 0.42], [r * 0.93, 0.46], [r * 0.9, 0.44], [r * 0.9, 0.12], [0, 0.12]], 44);
        ELLP(g, wm, r * 0.88, r * 0.88, 0.37, 0, 0, 40);
        CY(g, stn, 0, 0.12, 0, r * 0.2, 0.55, 28, r * 0.15); lathe(stn, [[0, 0.65], [r * 0.52, 0.65], [r * 0.56, 0.7], [r * 0.58, 0.8], [r * 0.5, 0.84], [r * 0.48, 0.8], [r * 0.46, 0.73], [0, 0.73]], 36);
        ELLP(g, wm, r * 0.46, r * 0.46, 0.77, 0, 0, 32); CY(g, stn2, 0, 0.73, 0, r * 0.1, 0.45, 20, r * 0.07); lathe(stn, [[0, 1.12], [r * 0.26, 1.12], [r * 0.3, 1.2], [r * 0.2, 1.24], [r * 0.18, 1.2], [0, 1.16]], 28);
        for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; jet(g, Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, 0.78, 0.0, -r * 0.0, a, jm); jet(g, Math.cos(a) * r * 0.34, Math.sin(a) * r * 0.34, 0.78, 0.18, r * 0.52, a, jm, 0.008); }
        jet(g, 0, 0, 1.2, 0.5, 0.0, 0, jm); const col = new T.Mesh(new T.CylinderGeometry(0.014, 0.01, 0.4, 8), jm); col.position.set(0, 1.4, 0); g.add(col);
        for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; CY(g, glow, Math.cos(a) * r * 0.8, 0.36, Math.sin(a) * r * 0.8, 0.03, 0.01, 10); }
      } else if (form === 1) { // monolitas: kubas su vandens plėvele
        const s = r * 0.56, wt0 = 0.14; B(g, stn2, -r, 0, -r, r, 0.1, r); B(g, stn2, -r, 0.1, -r, r, 0.32, -r + wt0); B(g, stn2, -r, 0.1, r - wt0, r, 0.32, r); B(g, stn2, -r, 0.1, -r + wt0, -r + wt0, 0.32, r - wt0); B(g, stn2, r - wt0, 0.1, -r + wt0, r, 0.32, r - wt0); B(g, stn, -s / 2, 0.1, -s / 2, s / 2, 1.3, s / 2);
        PLANE(g, wm, r * 2 - 2 * wt0, r * 2 - 2 * wt0, 0.27, 0, 0); for (const [dx, dz, ry] of [[0, 1, 0], [0, -1, 0], [1, 0, 1], [-1, 0, 1]]) { const sh = new T.Mesh(new T.PlaneGeometry(s * 0.95, 1.0), jm); sh.position.set(dx * (s / 2 + 0.006), 0.8, dz * (s / 2 + 0.006)); sh.rotation.y = ry ? Math.PI / 2 : 0; if (dz < 0 || dx < 0) sh.rotation.y += Math.PI; g.add(sh); }
        B(g, glow, -s / 2 + 0.06, 0.28, -s / 2 - 0.02, s / 2 - 0.06, 0.31, -s / 2 + 0.02); for (let i = 0; i < 4; i++) { const sx = i % 2 ? 1 : -1, sz = i < 2 ? 1 : -1; CY(g, glow, sx * r * 0.8, 0.25, sz * r * 0.8, 0.04, 0.012, 12); }
      } else if (form === 2) { // sieninis
        const hw = w / 2, hd = d / 2; B(g, stn2, -hw, 0, -hd, hw, 1.4, -hd + 0.2); B(g, stn, -hw - 0.04, 1.4, -hd - 0.04, hw + 0.04, 1.48, -hd + 0.24);
        { const bs = lathe(stn, [[0, 0], [hw * 0.9, 0], [hw * 0.96, 0.04], [hw * 0.96, 0.5], [hw * 0.88, 0.54], [hw * 0.86, 0.5], [hw * 0.86, 0.1], [0, 0.1]], 44); bs.scale.set(1, 1, 0.55); bs.position.z = -hd + 0.2 + hd * 0.4; }
        ELLP(g, wm, hw * 0.84, hd * 0.55 * 0.86, 0.45, 0, -hd + 0.2 + hd * 0.4 - 0.0, 36); const sp = CY(g, mat('#c9a35a', { roughness: 0.3, metalness: 1 }), 0, 1.0, -hd + 0.24, 0.035, 0.22, 12); sp.rotation.x = Math.PI / 2; sp.position.z = -hd + 0.34;
        const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new T.Vector3(0, 1.0 - 0.55 * t * t * 1.0, -hd + 0.46 + 0.3 * t)); } g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 18, 0.014, 6, false), jm));
        for (const sx of [-1, 1]) { const m = P.cardCloud(g, sx * hw * 0.78, 0.28, -hd + 0.45, 0.22, 0.18, 0.22, 20, 0.16, P.foliageMat('#4d7a35'), 5 + sx); }
      } else { // purkštukų baseinėlis
        lathe(stn, [[0, 0], [r * 0.98, 0], [r, 0.04], [r, 0.3], [r * 0.9, 0.32], [r * 0.88, 0.3], [r * 0.88, 0.1], [0, 0.1]], 48);
        ELLP(g, wm, r * 0.87, r * 0.87, 0.26, 0, 0, 44);
        for (let i = 0; i < 7; i++) { const a = i ? ((i - 1) / 6) * Math.PI * 2 : 0, rr = i ? r * 0.5 : 0; jet(g, Math.cos(a) * rr, Math.sin(a) * rr, 0.27, i ? 0.5 + (i % 2) * 0.12 : 1.0, i ? 0.06 : 0.0, a, jm, 0.012); }
        for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; CY(g, glow, Math.cos(a) * r * 0.78, 0.25, Math.sin(a) * r * 0.78, 0.03, 0.01, 10); }
        for (let i = 0; i < 5; i++) P.rock(g, stn2, Math.cos(i * 1.3) * r * 0.45, 0.2, Math.sin(i * 1.3) * r * 0.45, 0.07, 30 + i, 0.5, i);
      }
      P.poolLight(g, 0, 0, r * 1.6, 0.025, '#7fd8ff', 0.55);
    }
  });

  /* ================= 5) Sodo šviestuvai ================= */
  SK.defineNew({
    cat: 'sk-sodo-sviestuvai', id: 'aplinka-sodo-sviestuvai', name: 'Sodo apšvietimas', w: 400, d: 120, h: 110, base: 'APL-44', eur: [220, 900, 3200], prefer: 'path', kw: 'sviestuvai apsvietimas sodas takas girlianda prozektorius zibintas',
    forms: ['Takų bolardai', 'Prožektoriai augalams', 'Šviečiančių lempučių girlianda', 'Žibintai ant stulpų'], pal: [['grafitas, šiltai balta', '#33373b', '#ffd9a0'], ['juoda, gintarinė', '#1f2022', '#ffbd58'], ['žalia bronza, balta', '#45594a', '#fff1d4']], box: false,
    model(g, w, d, h, c, c2, form) {
      const hw = w / 2, metal = mat(c, { roughness: 0.45, metalness: 0.75 }), gl = mat('#fff7e6', { glow: c2, roughness: 0.4 }), n = Math.max(3, Math.round(w / 0.85));
      if (form === 0) for (let i = 0; i < n; i++) { const x = lerp(-hw + 0.3, hw - 0.3, i / (n - 1)), z = (i % 2 ? 0.1 : -0.1) * d; CY(g, metal, x, 0, z, 0.055, 0.5, 18, 0.045); CY(g, gl, x, 0.5, z, 0.052, 0.08, 18); CY(g, metal, x, 0.58, z, 0.075, 0.025, 18, 0.06); CY(g, metal, x, 0.0, z, 0.075, 0.02, 18); P.poolLight(g, x, z, 0.8, 0.015, c2, 0.6) }
      else if (form === 1) for (let i = 0; i < 3; i++) { const x = lerp(-hw + 0.6, hw - 0.6, i / 2), z = 0; const spike = CY(g, metal, x, 0, z, 0.018, 0.3, 10, 0.012); const head = new T.Mesh(new T.CylinderGeometry(0.05, 0.065, 0.12, 18), metal); head.position.set(x, 0.33, z); head.rotation.z = 0.35; head.castShadow = true; g.add(head); const lens = new T.Mesh(new T.CircleGeometry(0.052, 16), gl); lens.position.set(x - 0.03, 0.31, z + 0.0); lens.rotation.y = -Math.PI / 2 + 0.0; lens.rotation.z = 0; head.add(lens); lens.position.set(0, -0.061, 0); lens.rotation.set(Math.PI / 2, 0, 0);
        P.cardCloud(g, x + 0.28, 0.45, z + 0.12, 0.28, 0.4, 0.28, 40, 0.18, P.foliageMat('#4d7a35'), 30 + i); P.cardCloud(g, x + 0.28, 0.45, z + 0.12, 0.3, 0.4, 0.3, 24, 0.18, P.cardMat(P.foliageTex(), '#6f9c46', 'med', 'sl'), 50 + i); P.poolLight(g, x + 0.2, z + 0.1, 1.1, 0.015, c2, 0.7); }
      else if (form === 2) { const hp = hw - 0.1, hh = 2.3, post = (x) => { CY(g, metal, x, 0, 0, 0.04, hh, 12, 0.035); CY(g, metal, x, 0, 0, 0.09, 0.03, 14); }; post(-hp); post(hp);
        const pts = []; for (let i = 0; i <= 28; i++) { const t = i / 28; pts.push(new T.Vector3(lerp(-hp, hp, t), hh - 0.08 - 0.5 * Math.sin(t * Math.PI), 0.0)); } const cv = new T.CatmullRomCurve3(pts); g.add(new T.Mesh(new T.TubeGeometry(cv, 40, 0.006, 5, false), mat('#222', { roughness: 0.6 })));
        for (let i = 1; i < 18; i++) { const p = cv.getPointAt(i / 18); SPH(g, gl, p.x, p.y - 0.045, p.z, 0.04, 1, 1.1, 1); } P.poolLight(g, 0, 0, hw * 0.55, 0.015, c2, 0.5); }
      else for (let i = 0; i < 3; i++) { const x = lerp(-hw + 0.5, hw - 0.5, i / 2), z = (i % 2 ? 0.12 : -0.1) * d, hh = 1.35; CY(g, metal, x, 0, z, 0.05, hh, 14, 0.032); CY(g, metal, x, 0, z, 0.08, 0.04, 14); CY(g, metal, x, hh, z, 0.1, 0.025, 14, 0.085); B(g, gl, x - 0.075, hh + 0.025, z - 0.075, x + 0.075, hh + 0.27, z + 0.075);
        for (const [dx, dz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) B(g, metal, x + dx * 0.078 - 0.007, hh + 0.025, z + dz * 0.078 - 0.007, x + dx * 0.078 + 0.007, hh + 0.27, z + dz * 0.078 + 0.007); const rf = CY(g, metal, x, hh + 0.27, z, 0.13, 0.1, 4, 0.0); rf.rotation.y = Math.PI / 4; SPH(g, metal, x, hh + 0.4, z, 0.02); P.poolLight(g, x, z, 1.3, 0.015, c2, 0.65); }
    }
  });
  SK.garden = { heads, stemsAt, clump, plumes, niwaki, soft };
})();
