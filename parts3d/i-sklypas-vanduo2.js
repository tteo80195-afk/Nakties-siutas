/* ================= LAUKO BASEINAS – „GTA lygio“ 2 dalis (agentas L, grafikos kartelė) =================
 * Keturios formos (SK.variantOf stilius): 0 stačiakampis, 1 apvalus, 2 begalybės kraštas (perpildymas + surinkimo latakas), 3 natūralus (akmenys, laisva forma).
 * Vanduo: gylio gradientas (seklu – skaidru, giliau – tamsiau), Frenelis su dangaus atspindžiu, judančios bangos, kaustikai dugne, vandens linija ant sienų.
 * Apvadas (coping) – akmens PBR plokštės su siūlėmis ir apvalintu kraštu. Aplink – aikštelė (trinkelės / keramika / terasinė lenta – pagal variantą), gultai, skėtis,
 * šildymo siurblys, gyvatvorė, vazonai (vid./aukšta lygis). Išjungti: N.SKBASEINAS_OFF = true. */
(function () {
  const N = window.N = window.N || {}, T = window.THREE;
  if (!N || !T || !N.SkDaiktai || !N.SkDaiktai.waterMat || !N.SkDaiktai.quad || N.SKBASEINAS_OFF) return;
  const SK = N.SkDaiktai, P = SK.plant, { mat, B, CY, lighten } = SK.kit, { quad, wallQ, cvs } = SK;
  const TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const memo = {}, cached = (k, f) => memo[k] || (memo[k] = f());
  const add = (g, geo, m, sh) => { const me = new T.Mesh(geo, m); me.castShadow = !!sh; me.receiveShadow = true; g.add(me); return me; };

  /** Visas grupės medžiagas perkelia į kokybės lygį (kopijos su glTier) – Žemoje kokybėje lieka tik baseino korpusas (kvietimų biudžetas, → GRAFIKA-L). */
  const tierCache = new Map();
  const toTier = (grp, tier) => grp.traverse((o) => { if (!o.isMesh || !o.material || (o.material.userData && o.material.userData.glTier)) return; const k = o.material.uuid + tier; let m = tierCache.get(k); if (!m) { m = o.material.clone(); m.userData = Object.assign({}, o.material.userData, { glTier: tier, cached: true }); if (m.userData.winterKind && P.MATS) P.MATS.push({ m, base: new T.Color(m.userData.baseHex) }); tierCache.set(k, m); } o.material = m; });
  /* ---------- medžiagos ---------- */
  const stoneM = (c, id) => (P ? P.stone(c, 'pc' + id) : mat(c, { roughness: 0.85 }));
  const darkM = () => mat('#2a2c2e', { roughness: 0.85 });
  const whiteM = () => mat('#ececea', { roughness: 0.6 });
  const dkM = () => mat('#2a2c2e', { roughness: 0.55, metalness: 0.3 });
  const gapM = () => mat('#3b3a37', { roughness: 0.95 });
  /** Aikštelės danga: 0 trinkelės, 1 keramika (60 × 60 su siūlėmis), 2 terasinė lenta. UV – metrais. */
  function apronMat(type, tone) {
    return cached('ap|' + type + tone, () => {
      if (type === 0) { try { return N._matOf({ tex: 'paving', color: tone || '#a39d92', id: 'pool-pave' + tone }); } catch (e) { return mat(tone || '#a39d92', { roughness: 0.9 }); } }
      if (type === 2) { try { return N._matOf({ tex: 'deck', color: tone || '#9c7a55', id: 'pool-deck' + tone }); } catch (e) { return mat(tone || '#9c7a55', { roughness: 0.7 }); } }
      const S = 512, h = cvs(S, S, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); g.fillStyle = '#000'; for (let i = 0; i < 2; i++) { g.fillRect(i * S / 2 - 3, 0, 6, S); g.fillRect(0, i * S / 2 - 3, S, 6); } g.filter = 'blur(1.5px)'; g.fillRect(0, 0, S, 0); });
      const R = P ? P.rng(5) : Math.random, col = cvs(S, S, (g) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const v = 205 + Math.round(R() * 30); g.fillStyle = `rgb(${v},${v - 2},${v - 6})`; g.fillRect(i * S / 2, j * S / 2, S / 2, S / 2); g.strokeStyle = 'rgba(120,110,100,0.18)'; g.lineWidth = 2; g.beginPath(); const x = i * S / 2 + R() * S / 2, y = j * S / 2; g.moveTo(x, y); g.bezierCurveTo(x + 40, y + 60, x - 50, y + 150, x + 20, y + S / 2); g.stroke(); } g.fillStyle = '#6d6a64'; for (let i = 0; i < 2; i++) { g.fillRect(i * S / 2 - 3, 0, 6, S); g.fillRect(0, i * S / 2 - 3, S, 6); } });
      const mp = SK.maps(h, 3.0, 0.3, 0.45), tx = (c, cs) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 1.2, 1 / 1.2); t.colorSpace = cs; t.anisotropy = 8; return t; };
      const map = tx(col, T.SRGBColorSpace); mp.normalMap.repeat.set(1 / 1.2, 1 / 1.2); mp.roughnessMap.repeat.set(1 / 1.2, 1 / 1.2);
      const m = new T.MeshStandardMaterial({ color: tone || '#e8e2d6', map, normalMap: mp.normalMap, roughnessMap: mp.roughnessMap, roughness: 1 }); m.userData.cached = true; return m;
    });
  }
  const claddM = () => stoneM('#8f8a80', 'clad');

  /* ---------- paprasti baldai ---------- */
  function rbox(g, m, w, h, d, x, y, z, ry, rz, r) {
    const key = 'rb|' + w.toFixed(3) + h.toFixed(3) + d.toFixed(3);
    const geo = cached(key, () => { const rr = r || 0.05, sh = new T.Shape(), a = w / 2 - rr, b = d / 2 - rr; sh.moveTo(-a, -d / 2); sh.lineTo(a, -d / 2); sh.quadraticCurveTo(w / 2, -d / 2, w / 2, -b); sh.lineTo(w / 2, b); sh.quadraticCurveTo(w / 2, d / 2, a, d / 2); sh.lineTo(-a, d / 2); sh.quadraticCurveTo(-w / 2, d / 2, -w / 2, b); sh.lineTo(-w / 2, -b); sh.quadraticCurveTo(-w / 2, -d / 2, -a, -d / 2);
      const e = new T.ExtrudeGeometry(sh, { depth: Math.max(0.005, h - 0.03), bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 5 }); e.rotateX(-Math.PI / 2); e.translate(0, 0.015, 0); return e; });
    const me = add(g, geo, m, true); me.position.set(x, y, z); me.rotation.set(0, ry || 0, rz || 0); return me;
  }
  SK.rbox = (...a) => rbox(...a);
  function lounger(g, x, y, z, ry, s, frameC, cushC, tier) {
    const gr = new T.Group(); gr.position.set(x, y, z); gr.rotation.y = ry; gr.scale.setScalar(s); g.add(gr);
    const fm = mat(frameC, { roughness: 0.4, metalness: 0.7 }), cm = cached('cu|' + cushC, () => { const m = new T.MeshStandardMaterial({ color: cushC, roughness: 0.95 }); m.userData.cached = true; return m; });
    for (const sx of [-0.85, 0.3]) for (const sz of [-0.3, 0.3]) { const l = add(gr, new T.CylinderGeometry(0.02, 0.02, 0.28, 8), fm, true); l.position.set(sx, 0.14, sz); }
    for (const sz of [-0.31, 0.31]) B(gr, fm, -1.0, 0.27, sz - 0.015, 0.12, 0.29, sz + 0.015);
    rbox(gr, cm, 1.1, 0.08, 0.62, -0.44, 0.3, 0, 0, 0, 0.07);
    const bg = new T.Group(); bg.position.set(0.12, 0.3, 0); bg.rotation.z = 0.62; gr.add(bg); rbox(bg, cm, 0.95, 0.08, 0.62, 0.475, 0, 0, 0, 0, 0.07);
    for (const sz of [-0.31, 0.31]) B(bg, fm, 0.0, -0.02, sz - 0.015, 0.95, 0.0, sz + 0.015);
    if (tier !== 'low') { const tw = whiteM(); rbox(gr, tw, 0.5, 0.025, 0.58, -0.35, 0.385, 0, 0, 0, 0.02); const pl = add(bg, new T.CapsuleGeometry(0.1, 0.4, 4, 10), cm, true); pl.rotation.x = Math.PI / 2; pl.position.set(0.85, 0.12, 0); pl.scale.set(1, 1, 0.7); }
    return gr;
  }
  function umbrella(g, x, y, z, r, c1, c2) {
    const pole = dkM(); CY(g, pole, x, y, z, 0.022, 2.35, 10);
    const tx = cached('umb|' + c1 + c2, () => { const t = new T.CanvasTexture(cvs(256, 8, (g2, w, h) => { for (let i = 0; i < 12; i++) { g2.fillStyle = i % 2 ? c2 : c1; g2.fillRect(i * w / 12, 0, w / 12, h); } })); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; return t; });
    const fab = cached('umbm|' + c1 + c2, () => { const m = new T.MeshStandardMaterial({ map: tx, roughness: 0.9, side: T.DoubleSide }); m.userData.cached = true; return m; });
    const cone = add(g, new T.ConeGeometry(r, 0.42, 48, 1, true), fab, true); cone.position.set(x, y + 2.35 + 0.02, z);
    const fin = add(g, new T.SphereGeometry(0.035, 12, 8), pole, false); fin.position.set(x, y + 2.8, z);
    const bs = add(g, new T.CylinderGeometry(0.28, 0.32, 0.06, 28), dkM(), true); bs.position.set(x, y + 0.03, z);
  }
  function heatPump(g, x, y, z, ry) {
    const gr = new T.Group(); gr.position.set(x, y, z); gr.rotation.y = ry; g.add(gr);
    const body = whiteM(), dark = dkM();
    rbox(gr, body, 0.95, 0.72, 0.38, 0, 0.06, 0, 0, 0, 0.04); for (const sx of [-0.4, 0.4]) B(gr, dark, sx - 0.04, 0, -0.14, sx + 0.04, 0.06, 0.14);
    const ring = add(gr, new T.TorusGeometry(0.27, 0.02, 8, 28), dark, true); ring.position.set(-0.12, 0.45, 0.2); const hub = add(gr, new T.CylinderGeometry(0.05, 0.05, 0.04, 14), dark, false); hub.rotation.x = Math.PI / 2; hub.position.set(-0.12, 0.45, 0.2);
    for (let i = 0; i < 5; i++) { const bl = B(gr, dark, -0.015, 0.03, 0.0, 0.015, 0.25, 0.01); bl.position.set(-0.12, 0.45, 0.19); bl.rotation.z = (i / 5) * TAU; bl.geometry.translate(0, 0.0, 0); }
    for (let i = -4; i <= 4; i++) { const bar = B(gr, dark, -0.4, 0.0, 0.0, 0.16, 0.012, 0.012); bar.position.set(-0.12, 0.45 + i * 0.06, 0.2); }
    B(gr, dark, 0.3, 0.7, 0.19, 0.4, 0.73, 0.2);
    const pipe = dark; const pp = add(gr, new T.CylinderGeometry(0.03, 0.03, 0.9, 10), pipe, true); pp.rotation.x = Math.PI / 2; pp.position.set(0.3, 0.12, 0.6);
  }
  function planterHedge(g, x0, x1, z, y, h) {
    const tr = mat('#5b4a3d', { roughness: 0.7, metalness: 0.2 }, 'med'); B(g, tr, x0, y, z - 0.22, x1, y + 0.45, z + 0.22);
    if (!P) return; const fm = P.foliageMat('#3b6b2c'), n = Math.max(2, Math.round((x1 - x0) / 0.6));
    for (let i = 0; i < n; i++) { const cx = lerp(x0, x1, (i + 0.5) / n); P.cardCloud(g, cx, y + 0.45 + h * 0.5, z, 0.46, h * 0.55, 0.28, 90, 0.2, fm, 300 + i); P.cardCloud(g, cx, y + 0.45 + h * 0.5, z, 0.48, h * 0.55, 0.3, 50, 0.2, P.cardMat(P.foliageTex(), '#5f9440', 'high', 'hedge'), 400 + i); }
  }

  /* ---------- koping plokštės su siūlėmis ---------- */
  const copeStrips = (g, outerRect) => { /* paliktas stačiakampiui žemiau */ };

  /* ---------- vandens plokštuma su gylio UV ---------- */
  function waterGrid(g, wm, x0, x1, z0, z1, y, depthF, nx, nz) {
    const pos = [], uv = [], nor = [], idx = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx), z = lerp(z0, z1, j / nz); pos.push(x, y, z); uv.push(depthF(x, z), 0); nor.push(0, 1, 0); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
    const me = add(g, geo, wm, false); me.renderOrder = 2; return me;
  }
  /** Polinė tinklelio plokštuma (žvaigždės formos kontūrui): out(θ)→[x,z], rings × segs; spalvos UV – depthF(ρ). */
  function waterPolar(g, wm, out, y, depthF, rings, segs) {
    const pos = [], uv = [], nor = [], idx = [];
    for (let r = 0; r <= rings; r++) for (let s = 0; s <= segs; s++) { const th = (s / segs) * TAU, [ox, oz] = out(th), rho = r / rings; pos.push(ox * rho, y, oz * rho); uv.push(depthF(rho, ox, oz), 0); nor.push(0, 1, 0); }
    for (let r = 0; r < rings; r++) for (let s = 0; s < segs; s++) { const a = r * (segs + 1) + s, b = a + segs + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
    const me = add(g, geo, wm, false); me.renderOrder = 2; return me;
  }
  /** Žiedas tarp dviejų kontūrų (f0, f1: θ→[x,z]) horizontalus, y, UV metrais. */
  function ringFlat(g, m, f0, f1, y, segs, scale) {
    const pos = [], uv = [], nor = [], idx = [];
    for (let s = 0; s <= segs; s++) { const th = (s / segs) * TAU, a = f0(th), b = f1(th); pos.push(a[0], y, a[1], b[0], y, b[1]); uv.push(a[0] * (scale || 1), a[1] * (scale || 1), b[0] * (scale || 1), b[1] * (scale || 1)); nor.push(0, 1, 0, 0, 1, 0); }
    for (let s = 0; s < segs; s++) { const k = s * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
    return add(g, geo, m, false);
  }
  /** Vertikali juosta išilgai kontūro f (θ→[x,z]), nuo y0 iki y1; inward – normalė į centrą (vidinė siena) arba į išorę. UV: lanko ilgis × y (m). */
  function ribbonV(g, m, f, y0, y1, segs, inward) {
    const pos = [], uv = [], nor = [], idx = []; let L = 0, prev = f(0);
    for (let s = 0; s <= segs; s++) { const th = (s / segs) * TAU, p = f(th), q = f(th + 0.001), tx = q[0] - p[0], tz = q[1] - p[1], l = Math.hypot(tx, tz) || 1; let nx = tz / l, nz = -tx / l; // išorinė (CCW: normalė į dešinę nuo judėjimo)
      if (inward) { nx = -nx; nz = -nz; } if (s) L += Math.hypot(p[0] - prev[0], p[1] - prev[1]); prev = p; pos.push(p[0], y0, p[1], p[0], y1, p[1]); uv.push(L, y0, L, y1); nor.push(nx, 0, nz, nx, 0, nz); }
    for (let s = 0; s < segs; s++) { const k = s * 2; if (inward) idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); else idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
    const me = add(g, geo, m, true); me.material.side === T.DoubleSide || 0; return me;
  }

  /* ---------- pagrindinis modelis ---------- */
  function pool(g, w, d, h, c, def, it) {
    const v = SK.variantOf ? SK.variantOf('sk-baseinas', c) : [], st = v[3] || 0, vi = SK.VAR && SK.VAR['sk-baseinas'] ? SK.VAR['sk-baseinas'].indexOf(v) : 0; let apT = Math.max(0, vi) % 3;
    const apI = it && it.apron != null ? SK.APRONS.findIndex((a) => a.id === it.apron) : -1; if (apI >= 0) apT = apI;
    const hw = w / 2, hd = d / 2, A = Math.max(0.5, Math.min(1.0, 0.14 * Math.min(w, d))), cw = 0.3, H = Math.max(h, 0.45), ys = H - 0.07, y0 = 0.05, yt = H - 0.06;
    const tone = ['#a39d92', '#ece6da', '#a07c55'][apT], apM = apronMat(apT, tone), clad = claddM(), cope = stoneM('#d9d5cb', 'cp'), copeD = cope;
    const wm = SK.waterMat(lighten(c, -0.05), 'med', true), tFloor = SK.tileMat(lighten(c, 0.38), true, ys), tWall = SK.tileMat(lighten(c, 0.3), false, ys);
    const R = P ? P.rng(7) : () => 0.5, ix = hw - A - cw, iz = hd - A - cw;
    let frontY = H - 0.02; // pagrindinė aikštelės altitudė
    const chrome = mat('#d3d7db', { roughness: 0.18, metalness: 1 }, 'med');
    const lightM = mat('#f6f0de', { glow: '#9fe3ff', roughness: 0.3 }, 'high');
    /* ===== apvalus / natūralus: poliniai kontūrai ===== */
    if (st === 1 || st === 3) {
      const rI = Math.min(ix, iz) + (st === 1 ? 0 : 0), wob = (th) => (st === 3 ? 1 + 0.1 * Math.sin(2 * th + 0.7) + 0.07 * Math.sin(3 * th + 2) + 0.04 * Math.sin(5 * th) : 1);
      const ax = st === 1 ? rI : ix, az = st === 1 ? rI : iz, inner = (th, off) => { const f = wob(th); return [(ax * f + (off || 0)) * Math.cos(th), (az * f + (off || 0)) * Math.sin(th)]; };
      const segs = 72, yw = st === 3 ? ys - 0.03 : ys; const polyDepth = (rho) => sm(0.0, 0.55, 1 - rho + 0.04) * 0.0 + sm(0.0, 1.0, (1 - rho) * Math.min(ax, az) / 1.5);
      // dugnas (plytelės) – polinis ventiliatorius
      { const rings = 4, pos = [], uvs = [], nor = [], idx = []; for (let r = 0; r <= rings; r++) for (let s = 0; s <= segs; s++) { const th = (s / segs) * TAU, [ox, oz] = inner(th, 0), rho = r / rings; pos.push(ox * rho, y0, oz * rho); uvs.push(ox * rho, oz * rho); nor.push(0, 1, 0); }
        for (let r = 0; r < rings; r++) for (let s = 0; s < segs; s++) { const a = r * (segs + 1) + s, b = a + segs + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
        const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setIndex(idx); add(g, geo, tFloor, false); }
      ribbonV(g, tWall, (th) => inner(th, 0), y0, yt, segs, true);
      waterPolar(g, wm, (th) => inner(th, 0), yw, (rho) => polyDepth(rho), 6, segs);
      // išorinė siena (apdaila) ir apvadas
      const outerW = (th) => inner(th, cw); ribbonV(g, st === 3 ? clad : clad, outerW, 0, H - 0.02, segs, false);
      ringFlat(g, cope, (th) => inner(th, 0), outerW, H, segs, 1);
      // siūlės (radialiniai tarpai) ir apvalintas kraštas
      const nGap = st === 1 ? 20 : 24; for (let i = 0; i < nGap; i++) { const th = (i / nGap) * TAU, a = inner(th, 0), b = inner(th, cw), l = Math.hypot(b[0] - a[0], b[1] - a[1]); const gp = B(g, gapM(), -l / 2, 0, -0.006, l / 2, 0.003, 0.006); gp.position.set((a[0] + b[0]) / 2, H + 0.0015, (a[1] + b[1]) / 2); gp.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); gp.castShadow = false; }
      { const pts = []; for (let i = 0; i < 90; i++) { const q = inner((i / 90) * TAU, 0.005); pts.push(new T.Vector3(q[0], H + 0.012, q[1])); } add(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 120, 0.024, 8, true), cope, true); }
      // aikštelė (plokščia, žemės lygyje)
      quad(g, apM, [-hw, 0.028, hd], [hw, 0.028, hd], [hw, 0.028, -hd], [-hw, 0.028, -hd], [0, 1, 0], [-hw, hd, hw, hd, hw, -hd, -hw, -hd]);
      // natūralus: akmenys apie kraštą
      if (st === 3 && P) { const stR = stoneM('#7d7a73', 'nat'); for (let i = 0; i < 46; i++) { const th = (i / 46) * TAU + (R() - 0.5) * 0.05, q = inner(th, cw + 0.12 + R() * 0.12); P.rock(g, stR, q[0], 0, q[1], 0.18 + R() * 0.12, 500 + i, 0.55 + R() * 0.3, R() * 6); } }
      // kopėčios ir šviestuvai
            for (let i = 0; i < 3; i++) { const th = i * TAU / 3 + 0.4, q = inner(th, -0.03), lm = CY(g, lightM, 0, 0, 0, 0.07, 0.015, 14); lm.rotation.order = 'YXZ'; lm.rotation.z = Math.PI / 2; lm.rotation.y = -th; lm.position.set(q[0], y0 + 0.28, q[1]); }
      const q0 = inner(Math.PI * 0.5, 0); for (const sx of [-0.25, 0.25]) { const a = add(g, new T.TorusGeometry(0.16, 0.017, 8, 14, Math.PI), chrome, true); a.rotation.set(0, 0, 0); a.position.set(q0[0] + sx, H + 0.06, q0[1] - 0.02); a.rotation.y = 0; CY(g, chrome, q0[0] + sx, y0 + 0.2, q0[1] - 0.2, 0.016, H - y0 - 0.1, 8); }
      for (let k = 0; k < 3; k++) { const sp = add(g, new T.CylinderGeometry(0.014, 0.014, 0.5, 8), chrome, false); sp.rotation.z = Math.PI / 2; sp.position.set(q0[0], y0 + 0.28 + k * 0.1, q0[1] - 0.12); }
      furniture(g, w, d, hw, hd, A, cw, H, apT, R, st === 1 ? Math.hypot(ax, az) : ax, 0.028);
      return;
    }
    /* ===== stačiakampis ir begalybės ===== */
    const inf = st === 2, ex = ix + cw, ez = iz + cw, wl = ys;
    // vandens gylio funkcija: seklu prie kraštų, gilu centre; begalybės pusėje – seklu (plėvelė)
    const depth = (x, z) => sm(0.0, 1.0, Math.min(ix - Math.abs(x), iz - Math.abs(z)) / 1.5);
    // dugnas ir sienos
    quad(g, tFloor, [-ix, y0 + 0.001, iz], [ix, y0 + 0.001, iz], [ix, y0 + 0.001, -iz], [-ix, y0 + 0.001, -iz], [0, 1, 0], [-ix, iz, ix, iz, ix, -iz, -ix, -iz]);
    wallQ(g, tWall, -ix, -iz, ix, -iz, y0, yt, [0, 0, 1]); wallQ(g, tWall, -ix, iz, -ix, -iz, y0, yt, [1, 0, 0]); wallQ(g, tWall, ix, -iz, ix, iz, y0, yt, [-1, 0, 0]);
    if (!inf) wallQ(g, tWall, ix, iz, -ix, iz, y0, yt, [0, 0, -1]); else wallQ(g, tWall, ix, iz, -ix, iz, y0, ys - 0.004, [0, 0, -1]);
    waterGrid(g, wm, -ix, ix, -iz, iz, ys, depth, 40, 16);
    // kontrastinė juosta
    const band = mat(lighten(c, -0.25), { roughness: 0.3 }, 'med'); wallQ(g, band, -ix + 0.001, -iz + 0.002, ix - 0.001, -iz + 0.002, yt - 0.18, yt - 0.1, [0, 0, 1]); wallQ(g, band, -ix + 0.002, iz - 0.001, -ix + 0.002, -iz + 0.001, yt - 0.18, yt - 0.1, [1, 0, 0]); wallQ(g, band, ix - 0.002, -iz + 0.001, ix - 0.002, iz - 0.001, yt - 0.18, yt - 0.1, [-1, 0, 0]);
    // laipteliai (kampas -x,+z; begalybės – -z)
    { const sz = inf ? -1 : 1; for (let k = 0; k < 3; k++) { const x0s = -ix + k * 0.3, x1s = -ix + 1.1, hg = 0.1 * (k + 1); const s = B(g, tWall, x0s, y0, sz > 0 ? iz - 0.9 : -iz, x1s, y0 + hg, sz > 0 ? iz : -iz + 0.9); s.castShadow = true; } }
    // išorinė apdaila (podiumas) – žiedinės dėžės
    const podium = (x0, z0, x1, z1, top) => { if (x1 - x0 < 0.001 || z1 - z0 < 0.001) return; B(g, clad, x0, 0, z0, x1, top - 0.03, z1); };
    podium(-hw, -hd, hw, -ez, frontY); podium(-hw, -ez, -ex, ez, frontY); podium(ex, -ez, hw, ez, frontY);
    // aikštelė
    const apQ = (x0, z0, x1, z1, y) => { if (x1 - x0 < 0.001 || z1 - z0 < 0.001) return; quad(g, apM, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], [x0, z1, x1, z1, x1, z0, x0, z0]); };
    apQ(-hw, -hd, hw, -ez, frontY); apQ(-hw, -ez, -ex, ez, frontY); apQ(ex, -ez, hw, ez, frontY);
    // koping: plokštės su siūlėmis
    const slab = (x0, z0, x1, z1, i) => { B(g, i % 2 ? copeD : cope, x0, H - 0.06, z0, x1, H, z1); };
    { const nS = Math.max(4, Math.round((2 * ex) / 0.62)); for (let i = 0; i < nS; i++) { const a = lerp(-ex, ex, i / nS) + 0.006, b = lerp(-ex, ex, (i + 1) / nS) - 0.006; slab(a, -ez, b, -iz, i); if (!inf) slab(a, iz, b, ez, i + 1); } const nL = Math.max(2, Math.round((2 * iz) / 0.62)); for (let i = 0; i < nL; i++) { const a = lerp(-iz, iz, i / nL) + 0.006, b = lerp(-iz, iz, (i + 1) / nL) - 0.006; slab(-ex, a, -ix, b, i); slab(ix, a, ex, b, i + 1); } }
    // apvalintas apvado kraštas
    for (const [x0, z0, x1, z1] of [[-ix, -iz, ix, -iz], [-ix, -iz, -ix, iz], [ix, -iz, ix, iz]].concat(inf ? [] : [[-ix, iz, ix, iz]])) { const L = Math.hypot(x1 - x0, z1 - z0), bn = add(g, new T.CylinderGeometry(0.022, 0.022, L, 10), cope, true); bn.rotation.set(0, 0, 0); bn.position.set((x0 + x1) / 2, H - 0.002, (z0 + z1) / 2); if (Math.abs(z1 - z0) < 1e-6) bn.rotation.z = Math.PI / 2; else bn.rotation.x = Math.PI / 2; }
    if (inf) {
      // perpildymo kraštas (+z): vanduo be sienelės, žemiau – surinkimo latakas, tolėliau – žemesnė terasa
      const tr = 0.32, floorY = ys - 0.32, lip = ys - 0.1, zT = iz + tr, lowY = lip;
      const dk = SK.tileMat('#2f3a40', false, null); const tmDark = mat('#252b2f', { roughness: 0.4 });
      quad(g, tmDark, [-ix, floorY, zT], [ix, floorY, zT], [ix, floorY, iz], [-ix, floorY, iz], [0, 1, 0]); // dugnas
      wallQ(g, dk, -ix, iz, ix, iz, floorY, ys - 0.004, [0, 0, 1]); // sienelė po vandens riba (iš lovelio pusės)
      B(g, cope, -ex, lip - 0.06, zT, ex, lip, zT + 0.1); // išorinė lūpa
      for (const sx of [-ix, ix]) B(g, copeD, sx - 0.0, floorY - 0.02, iz, sx + (sx < 0 ? -0.0 : 0.0) + 0.0, lip, zT + 0.1); // (šoniniai atspindžiai – nereikalingi)
      // grotelės
      for (let i = 0; i < 28; i++) { const gx = lerp(-ix + 0.04, ix - 0.04, i / 27); B(g, mat('#8a8f94', { roughness: 0.4, metalness: 0.8 }, 'med'), gx - 0.006, floorY + 0.03, iz + 0.04, gx + 0.006, floorY + 0.05, zT - 0.04); }
      // vandens plėvelė ant sienelės
      const film = cached('film', () => { const m = new T.MeshStandardMaterial({ color: '#cfeaf5', roughness: 0.05, transparent: true, opacity: 0.32, depthWrite: false }); m.userData.cached = true; return m; });
      const fl = add(g, new T.PlaneGeometry(2 * ix, 0.32), film, false); fl.position.set(0, ys - 0.16, iz + 0.002);
      // žemesnė terasa
      podium(-hw, zT + 0.1, hw, hd, lowY + 0.03);
      apQ(-hw, zT + 0.1, hw, hd, lowY + 0.0);
      // šoninės apdailos užpildas tarp aikštelės ir lovelio
      B(g, clad, -hw, 0, ez - 0.0, -ex, frontY - 0.03, zT + 0.1); B(g, clad, ex, 0, ez - 0.0, hw, frontY - 0.03, zT + 0.1); apQ(-hw, ez, -ex, zT + 0.1, frontY); apQ(ex, ez, hw, zT + 0.1, frontY);
      B(g, cope, -ex, lip - 0.0, iz + 0.0, -ix, H, zT + 0.1); B(g, cope, ix, lip - 0.0, iz + 0.0, ex, H, zT + 0.1);
    } else {
      podium(-hw, ez, hw, hd, frontY); apQ(-hw, ez, hw, hd, frontY);
      // žemas laiptelis priekyje (kraštas)
    }
    // kopėčios
    for (const s of [-0.28, 0.28]) { const a = add(g, new T.TorusGeometry(0.16, 0.017, 8, 14, Math.PI), chrome, true); a.rotation.set(0, Math.PI / 2, 0); a.position.set(ix - 0.05, H + 0.05, s); CY(g, chrome, ix - 0.05 - 0.16, y0 + 0.2, s, 0.016, H - y0 - 0.1, 8); a.position.x = ix - 0.0; }
    for (let k = 0; k < 3; k++) { const sp = add(g, new T.CylinderGeometry(0.014, 0.014, 0.56, 8), chrome, false); sp.rotation.x = Math.PI / 2; sp.position.set(ix - 0.13, y0 + 0.28 + k * 0.12, 0); }
    // povandeniniai šviestuvai
    for (const sx of [-1, 0, 1]) { const lm = CY(g, lightM, sx * ix * 0.55, y0 + 0.2, -iz + 0.012, 0.07, 0.015, 14); lm.rotation.x = Math.PI / 2; }
    // skimeris
    B(g, mat('#2c2f33', { roughness: 0.6 }, 'med'), -0.4, H, -ez + 0.02, 0.4, H + 0.008, -iz - 0.02);
    furniture(g, w, d, hw, hd, A, cw, H, apT, R, ix, frontY, inf);
  }
  /** Baldai ir įranga ant aikštelės. */
  function furniture(g0, w, d, hw, hd, A, cw, H, apT, R, rIn, yA, inf) {
    const g = new T.Group(); g0.add(g);
    const free = A + (inf ? 0 : 0), s = Math.max(0.55, Math.min(1, (free - 0.1) / 0.72));
    const frame = ['#2a2d31', '#d9dcdf', '#4b3e34'][apT], cush = ['#e9e4d8', '#c9d6dc', '#d9cdb4'][apT], zf = hd - 0.1 - 0.36 * s, zb = -zf;
    const side = inf ? -1 : 1; // begalybės: gultai ant nugarinės pusės
    const zL = side > 0 ? zf : zb;
    lounger(g, -hw * 0.5, yA, zL, 0, s, frame, cush, 'low'); lounger(g, -hw * 0.5 + 0.95 * s + 0.45, yA, zL, 0, s, frame, cush, 'med');
    // staliukas
    umbrella(g, hw * 0.4, yA, zL, 1.35, ['#e8e1d0', '#e9eef0', '#f2e2c4'][apT], ['#2f5f73', '#35607a', '#b5553c'][apT]);
    const tt = add(g, new T.CylinderGeometry(0.28, 0.28, 0.03, 24), whiteM(), true); tt.position.set(hw * 0.4 - 0.9, yA + 0.42, zL); CY(g, dkM(), hw * 0.4 - 0.9, yA, zL, 0.02, 0.42, 8);
    heatPump(g, -hw + 0.85, yA, -hd + 0.4, 0);
    if (P) { if (!inf) planterHedge(g, hw * 0.45, hw - 0.25, -hd + 0.28, yA, 0.55); for (const sx of [-1, 1]) { const px = sx * (hw - 0.4), pz = side > 0 ? hd - 0.4 : -hd + 0.4; const top = P.pot(g, px, yA, pz, 0.28, 0.5, ['#4a4f54', '#cfc7b8', '#7a5a40'][apT]); P.cardCloud(g, px, yA + top + 0.3, pz, 0.34, 0.4, 0.34, 40, 0.18, P.foliageMat('#6b8f45'), 600 + sx); } }
    toTier(g, 'med');
  }

  /** Aikštelės dangos pasirinkimas (ID → UI, K → kainos): SK.setApron(app, itemId, 'pave'|'ceramic'|'deck') nustato item.apron ir item.fx (3D perstatomas; nenurodžius – pagal variantą). Kaina: NAM-BAS-APR-* (€/m²), plotas ≈ w·d − baseino vanduo. */
  SK.APRONS = [{ id: 'pave', name: 'Trinkelės', price: 'NAM-BAS-APR-T' }, { id: 'ceramic', name: 'Keramikos plytelės 60×60', price: 'NAM-BAS-APR-K' }, { id: 'deck', name: 'Terasinė lenta', price: 'NAM-BAS-APR-L' }];
  SK.apronOf = (it) => { const v = SK.variantOf ? SK.variantOf('sk-baseinas', it.color) : null, vi = v && SK.VAR ? Math.max(0, SK.VAR['sk-baseinas'].indexOf(v)) : 0; return it.apron || SK.APRONS[vi % 3].id; };
  SK.setApron = (app, itemId, id) => { const it = app.p.items.find((i) => i.id === itemId); if (!it || !SK.APRONS.some((a) => a.id === id)) return false; it.apron = id; it.fx = id; app.commit(); return true; };
  N.FURN_EXT['sk-baseinas'] = SK.FX['sk-baseinas'] = pool;
  SK.pool = pool;
})();
