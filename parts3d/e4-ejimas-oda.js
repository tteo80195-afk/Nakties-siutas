
/* ================= ĖJIMAS 33: vientisa figūros oda (kritikas 31 / 4c9a: „matosi atskiros dalys kaip manekeno“) =================
 * e2-figura.js figūra – atskiros standžios dalys (kiekviena viršūnė vienam kaului). Čia ta pati figūra (tie patys 14 kaulų, eisena,
 * spalvos, aura) gauna vieną odą su skeletu:
 *  - liemuo – vienas ištisinis apvalkalas nuo tarpkojo iki kaklo (klubai, juosmuo, krūtinė, pečiai, kaklas), svoriai sklandžiai
 *    pereina dubuo → pilvas → krūtinė → galva;
 *  - kojos – vamzdis nuo klubo iki kulkšnies (šlaunis → kelias → blauzda), rankos – nuo peties iki riešo (žastas → alkūnė → dilbis),
 *    sąnariuose svoriai tarp dviejų kaulų (lenkiant – be tarpų ir lūžių), viršus įlenda į liemenį;
 *  - galva, plaštakos, pėdos – glotnūs elipsoidai su perėjimu į kaklą / riešą / kulkšnį.
 * Skeletas gauna tikrą ramybės pozą (kaulų atvirkštinės matricos), todėl viena viršūnė gali priklausyti keliems kaulams.
 * Geometrija viena (3 piešimo kvietimai kaip anksčiau: gylis, kūnas, aura), ~3–4 tūkst. trikampių. N.Ejimas.skin = false – senoji.
 * Proporcijos ir kaulų vietos – kaip e2-figura.js (ūgio dalimis). */
(function () {
  const N = (window.N = window.N || {});
  const T = window.THREE;
  if (!T || !N.View3D) return;
  const E = (N.Ejimas = N.Ejimas || {});

  // e2-figura.js proporcijos
  const HIP_Y = 0.53, HIP_W = 0.082, THIGH = 0.245, SHIN = 0.247, ABD_Y = 0.075, CHEST_Y = 0.085, SH_Y = 0.116, SH_W = 0.14, NECK_Y = 0.148, UARM = 0.175, FARM = 0.15;
  const B_PEL = 0, B_ABD = 1, B_CHEST = 2, B_HEAD = 3, B_UA = [4, 6], B_FA = [5, 7], B_TH = [8, 11], B_SH = [9, 12], B_FT = [10, 13];
  /** Ramybės poza: kaulų vietos kūno koordinatėmis (posūkis – nulinis: galūnės žemyn). */
  function restPos() {
    const P = [];
    const pel = [0, HIP_Y, 0], abd = [0, HIP_Y + ABD_Y, 0], ch = [0, HIP_Y + ABD_Y + CHEST_Y, 0];
    P[B_PEL] = pel; P[B_ABD] = abd; P[B_CHEST] = ch; P[B_HEAD] = [0, ch[1] + NECK_Y, 0];
    for (let s = 0; s < 2; s++) {
      const sd = s === 0 ? -1 : 1;
      P[B_UA[s]] = [0, ch[1] + SH_Y, sd * SH_W]; P[B_FA[s]] = [0, ch[1] + SH_Y - UARM, sd * SH_W];
      P[B_TH[s]] = [0, HIP_Y, sd * HIP_W]; P[B_SH[s]] = [0, HIP_Y - THIGH, sd * HIP_W]; P[B_FT[s]] = [0, HIP_Y - THIGH - SHIN, sd * HIP_W];
    }
    return P;
  }

  /* ---------- Statybiniai blokai ---------- */
  /** Žiedų vamzdis išilgai Y: rings = [{ y, rx (gylis x), rz (plotis z), cx, cz, w: [[kaulas, svoris], ...] }], seg – taškų žiede. */
  function tube(rings, seg, capBot, capTop) {
    const pos = [], wts = [], idx = [];
    for (const r of rings) {
      for (let k = 0; k < seg; k++) {
        const a = (k / seg) * Math.PI * 2;
        pos.push((r.cx || 0) + Math.cos(a) * r.rx, r.y, (r.cz || 0) + Math.sin(a) * r.rz);
        wts.push(r.w);
      }
    }
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < seg; k++) {
      const a = i * seg + k, b = i * seg + ((k + 1) % seg), c = (i + 1) * seg + k, d = (i + 1) * seg + ((k + 1) % seg);
      // apatinis žiedas pirmas – išorinė pusė (prieš laikrodžio rodyklę iš išorės)
      if (rings[i + 1].y >= rings[i].y) { idx.push(a, c, b, b, c, d); } else { idx.push(a, b, c, b, d, c); }
    }
    const cap = (ri, up) => {
      const r = rings[ri], ci = pos.length / 3;
      pos.push(r.cx || 0, r.y + (up ? 1 : -1) * Math.min(r.rx, r.rz) * 0.35, r.cz || 0); wts.push(r.w);
      for (let k = 0; k < seg; k++) { const a = ri * seg + k, b = ri * seg + ((k + 1) % seg); if (up) idx.push(a, ci, b); else idx.push(a, b, ci); }
    };
    if (capBot) cap(0, false);
    if (capTop) cap(rings.length - 1, true);
    return { pos, wts, idx };
  }
  function ellipsoid(cx, cy, cz, rx, ry, rz, w, ws, hs) {
    const g = new T.SphereGeometry(1, ws || 14, hs || 10);
    const p = g.attributes.position, pos = [], wts = [];
    for (let i = 0; i < p.count; i++) { pos.push(cx + p.getX(i) * rx, cy + p.getY(i) * ry, cz + p.getZ(i) * rz); wts.push(typeof w === 'function' ? w(p.getY(i)) : w); }
    const idx = Array.from(g.index.array);
    g.dispose();
    return { pos, wts, idx };
  }
  const lerpW = (a, b, t) => (t <= 0 ? [[a, 1]] : t >= 1 ? [[b, 1]] : [[a, 1 - t], [b, t]]);
  const sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

  /** Vientisos odos geometrija ramybės pozoje (kūno koordinatėmis, ūgio dalimis). */
  function skinGeometry() {
    const R = restPos(), parts = [];
    const yP = R[B_PEL][1], yA = R[B_ABD][1], yC = R[B_CHEST][1], yH = R[B_HEAD][1];
    // --- liemuo: [y, plotis (z), gylis (x), x poslinkis] ---
    const prof = [
      [0.47, 0.085, 0.07, 0.0], [0.49, 0.112, 0.083, 0.0], [0.52, 0.124, 0.09, -0.004], [0.56, 0.125, 0.088, -0.004], [0.6, 0.112, 0.079, 0.0],
      [0.635, 0.108, 0.078, 0.004], [0.67, 0.118, 0.084, 0.006], [0.71, 0.128, 0.09, 0.006], [0.75, 0.138, 0.088, 0.002], [0.78, 0.15, 0.08, -0.004],
      [0.8, 0.145, 0.07, -0.006], [0.815, 0.11, 0.058, -0.006], [0.83, 0.062, 0.05, -0.002], [0.845, 0.042, 0.042, 0.004], [0.865, 0.038, 0.04, 0.008],
    ];
    const torsoW = (y) => {
      if (y < yP + 0.03) return lerpW(B_PEL, B_ABD, sm((y - (yP + 0.0)) / 0.05));
      if (y < yA + 0.03) return lerpW(B_PEL, B_ABD, sm((y - (yP + 0.0)) / 0.06));
      if (y < yC + 0.02) return lerpW(B_ABD, B_CHEST, sm((y - (yA + 0.02)) / 0.06));
      if (y < 0.83) return [[B_CHEST, 1]];
      return lerpW(B_CHEST, B_HEAD, sm((y - 0.83) / 0.04));
    };
    parts.push(tube(prof.map(([y, w, d, x]) => ({ y, rz: w, rx: d, cx: x, w: torsoW(y) })), 18, true, true));
    // --- galva ---
    parts.push(ellipsoid(0.01, yH + 0.097, 0, 0.062, 0.07, 0.055, (yy) => (yy < -0.55 ? lerpW(B_CHEST, B_HEAD, 0.75) : [[B_HEAD, 1]]), 16, 12));
    for (let s = 0; s < 2; s++) {
      const sd = s === 0 ? -1 : 1;
      // --- koja: nuo klubo (įlenda į liemenį) iki kulkšnies ---
      const yT = R[B_TH[s]][1], yK = R[B_SH[s]][1], yF = R[B_FT[s]][1], z0 = sd * HIP_W;
      const legW = (y) => {
        if (y > yT - 0.03) return lerpW(B_TH[s], B_PEL, sm((y - (yT - 0.03)) / 0.06) * 0.6);
        if (y > yK + 0.03) return [[B_TH[s], 1]];
        if (y > yK - 0.03) return lerpW(B_SH[s], B_TH[s], sm((y - (yK - 0.03)) / 0.06));
        if (y > yF + 0.03) return [[B_SH[s], 1]];
        return lerpW(B_FT[s], B_SH[s], sm((y - (yF - 0.005)) / 0.035));
      };
      const leg = [[yT + 0.05, 0.05], [yT + 0.02, 0.06], [yT - 0.03, 0.06], [yT - 0.1, 0.055], [yT - 0.17, 0.048], [yK + 0.03, 0.042], [yK, 0.04], [yK - 0.04, 0.041],
        [yK - 0.09, 0.043], [yK - 0.14, 0.036], [yF + 0.05, 0.027], [yF + 0.015, 0.025], [yF - 0.008, 0.022]];
      parts.push(tube(leg.map(([y, r], i) => ({ y, rx: r * (i < 5 ? 1.05 : 1), rz: r * (i < 3 ? 0.95 : 0.92), cz: z0 + (i < 2 ? -sd * 0.008 : 0), w: legW(y) })).reverse(), 14, true, true));
      // --- pėda ---
      parts.push(ellipsoid(0.028, yF - 0.017, z0, 0.078, 0.023, 0.036, (yy) => (yy > 0.6 ? lerpW(B_FT[s], B_SH[s], 0.25) : [[B_FT[s], 1]]), 14, 8));
      // --- ranka: nuo peties (petys – liemens kampe) iki riešo ---
      const yS = R[B_UA[s]][1], yE = R[B_FA[s]][1], yW = yE - FARM, zA = sd * SH_W;
      const armW = (y) => {
        if (y > yS - 0.02) return lerpW(B_UA[s], B_CHEST, sm((y - (yS - 0.02)) / 0.05) * 0.55);
        if (y > yE + 0.025) return [[B_UA[s], 1]];
        if (y > yE - 0.025) return lerpW(B_FA[s], B_UA[s], sm((y - (yE - 0.025)) / 0.05));
        return [[B_FA[s], 1]];
      };
      const arm = [[yS + 0.035, 0.026], [yS + 0.015, 0.037], [yS - 0.02, 0.036], [yS - 0.08, 0.032], [yE + 0.03, 0.028], [yE, 0.027], [yE - 0.03, 0.027],
        [yE - 0.07, 0.025], [yW + 0.02, 0.019], [yW - 0.005, 0.017]];
      parts.push(tube(arm.map(([y, r]) => ({ y, rx: r, rz: r * 0.92, cz: zA, w: armW(y) })).reverse(), 12, true, true));
      // --- plaštaka ---
      parts.push(ellipsoid(0.004, yW - 0.042, zA, 0.024, 0.046, 0.014, (yy) => [[B_FA[s], 1]], 12, 8));
    }
    // --- sujungimas: position, normal (pagal dalį), skinIndex / skinWeight (≤ 2 kaulai) ---
    let nv = 0, ni = 0;
    for (const q of parts) { nv += q.pos.length / 3; ni += q.idx.length; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), idx = new Uint32Array(ni);
    let ov = 0, oi = 0;
    for (const q of parts) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(q.pos, 3));
      g.setIndex(q.idx);
      g.computeVertexNormals();
      const n = q.pos.length / 3;
      pos.set(q.pos, ov * 3); nor.set(g.attributes.normal.array, ov * 3);
      for (let i = 0; i < n; i++) {
        const w = q.wts[i];
        for (let k = 0; k < Math.min(4, w.length); k++) { si[(ov + i) * 4 + k] = w[k][0]; sw[(ov + i) * 4 + k] = w[k][1]; }
      }
      for (let i = 0; i < q.idx.length; i++) idx[oi + i] = q.idx[i] + ov;
      ov += n; oi += q.idx.length;
      g.dispose();
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
    geo.setAttribute('skinIndex', new T.BufferAttribute(si, 4));
    geo.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
    geo.setIndex(new T.BufferAttribute(idx, 1));
    return geo;
  }

  /** Figūrai (e2-figura.js buildFigure) – vientisa oda: nauja geometrija ir skeletas su ramybės poza. Grąžina, ar pavyko. */
  E.skinBody = function (fig) {
    const pr = fig && fig.userData.parts;
    if (!pr || !pr.bones || pr.bones.length !== 14) return false;
    const sk = [];
    pr.body.children.forEach((o) => { if (o.isSkinnedMesh) sk.push(o); });
    if (!sk.length) return false;
    const R = restPos(), inv = R.map((p) => new T.Matrix4().makeTranslation(p[0], p[1], p[2]).invert());
    const skel = new T.Skeleton(pr.bones, inv);
    const geo = skinGeometry(), old = sk[0].geometry, oldSkel = pr.skel;
    for (const s of sk) { const bb = s.boundingBox; s.geometry = geo; s.bind(skel, new T.Matrix4()); s.boundingBox = bb; }
    pr.skel = skel;
    if (old && old !== geo) old.dispose();
    if (oldSkel && oldSkel !== skel && oldSkel.dispose) oldSkel.dispose();
    pr.ejSkin = true;
    return true;
  };
  E._skinGeometry = skinGeometry;
})();
