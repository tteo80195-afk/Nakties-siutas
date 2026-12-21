/* ================= GRAFIKA-L 3: tanki žolė prie kameros (GRAFIKA LAUKAS) =================
 * Atskiras failas (savas IIFE). Žolės stiebeliai piešiami tik aplink kamerą: vienas tinklas (InstancedBufferGeometry, 1 piešimo kvietimas),
 * instancijos – fiksuotas langelių raštas aplink kameros langelį; padėtis, aukštis, posūkis, atspalvis skaičiuojami viršūnių šešėliuoklėje
 * (be darbo procesoriui kiekviename kadre). Žemės aukštis ir „čia žolės nėra“ kaukė – vienas Float tekstūros žemėlapis (0,5 m), sudaromas po
 * rebuild iš N.Terrain.ground ir tų pačių taisyklių kaip i-site.js kuokštai (namas +60 cm, dangos, takai, nuovažos, gatvė, kaimynai, statūs šlaitai).
 * Stiebeliai išnyksta su atstumu (mažėja iki 0), siūbuoja vėjyje, priima šešėlius; spalva – nuo tamsios šaknies iki šviesios viršūnės,
 * makro dėmės (sausesnės / sodresnės) – derinta su Aplinkos (i-env.js) prislopinta žole (#76885a).
 * Lygiai: Žema – spindulys 10 m, 3 stiebeliai kuokšte, be vėjo; Vidutinė – 14 m, 4; Aukšta – 18 m, 6. Kamera > 30 m virš žemės – nepiešiama.
 * Išjungti: p.site.grass3d === false (Aplinkos jungiklis) arba N.GL_ZOLE_OFF = true. */
(function () {
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D) return;
  const P = N.View3D.prototype, _rebuild = P.rebuild, G = N.G;
  const LVQ = { low: { R: 10, cell: 0.42, blades: 3, wind: 0 }, med: { R: 14, cell: 0.4, blades: 4, wind: 1 }, high: { R: 18, cell: 0.38, blades: 6, wind: 1 } };
  const ground = (p, x, y) => { try { const g = N.Terrain.ground(p, x, y); return isFinite(g) ? g : -45; } catch (e) { return -45; } };
  const edgeNear = (pts, x, y, d) => { for (let i = 0; i < pts.length; i++) { const pr = G.proj(pts[i], pts[(i + 1) % pts.length], [x, y]); if (pr.d < d) return true; } return false; };
  /** Tos pačios taisyklės kaip i-site.js noGrassTest (namas, dangos, takai, nuovažos, i-env keep – gatvė, kaimynai). */
  function noGrass(p, view) {
    const D = N.Core && N.Core.site ? (() => { try { return N.Core.site.derive(p); } catch (e) { return null; } })() : null;
    const polys = ((view.env && view.env.keep) || []).concat(view._glDriveKeep || []);
    p.levels.forEach((l) => { if (l.idx <= 0) N.levelPolys(p, l.idx).forEach((q) => polys.push({ pts: q, pad: 55 })); });
    p.rooms.forEach((r) => { if (N.isOutdoor && N.isOutdoor(r) && r.type !== 'lawn' && r.pts && r.pts.length >= 3) polys.push({ pts: r.pts, pad: 22 }); });
    ((D && D.objs) || []).forEach((o) => {
      if (['paving', 'deck', 'pool', 'pond', 'bed', 'wall'].includes(o.kind) && o.geom && o.geom.pts && o.geom.pts.length >= 3) polys.push({ pts: o.geom.pts, pad: 18 });
      else if ((o.kind === 'path' || o.kind === 'ramp') && o.geom && o.geom.pts && o.geom.pts.length >= 2) { try { polys.push({ pts: N.Core.site.stripPoly(o.geom.pts, ((o.cfg && o.cfg.w) || (o.kind === 'ramp' ? 300 : 100)) + 8), pad: 16 }); } catch (e) { /* */ } }
    });
    (p.ramps || []).forEach((r) => { try { const NV = N.Nuovaza, ax = r.pts && r.pts.length >= 2 ? r.pts : NV.path(r), h = (r.width || 300) / 2 + 30; polys.push({ pts: NV.offset(ax, h).concat(NV.offset(ax, -h).reverse()), pad: 30 }); } catch (e) { /* */ } });
    const boxes = polys.filter((q) => q.pts && q.pts.length >= 3).map((q) => ({ b: G.bbox(q.pts), q }));
    return (x, y) => boxes.some(({ b, q }) => x >= b.x0 - q.pad && x <= b.x1 + q.pad && y >= b.y0 - q.pad && y <= b.y1 + q.pad && (G.inPoly([x, y], q.pts) || edgeNear(q.pts, x, y, q.pad)));
  }
  /** Žemėlapis: R – žemės aukštis (m), G – žolė leidžiama (0..1). Plotas – sklypas + 22 m, žingsnis 50 cm (≤ 256 × 256). */
  function buildMap(view) {
    const p = view.p, S = N.Terrain.siteOf(p), mg = 2200;
    let step = 50; const W0 = S.w + 2 * mg, D0 = S.d + 2 * mg;
    while (W0 / step > 256 || D0 / step > 256) step += 10;
    const nx = Math.ceil(W0 / step) + 1, ny = Math.ceil(D0 / step) + 1, x0 = S.x - mg, y0 = S.y - mg;
    const bad = noGrass(p, view), data = new Float32Array(nx * ny * 4);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + i * step, y = y0 + j * step, z = ground(p, x, y), k = (j * nx + i) * 4;
      const sl = Math.abs(ground(p, x + 40, y) - z) + Math.abs(ground(p, x, y + 40) - z);
      const b = bad(x, y);
      data[k] = z / 100; data[k + 1] = sl > 55 || b ? 0 : 1; data[k + 2] = 1; data[k + 3] = b ? 1 : 0;
    }
    // B – aukščio daugiklis (kritikas 4c9a): nupjauta veja 3–5 cm prie namo, takų, terasos, įvažiavimo (≤ 3 m), sklype ~6–9 cm,
    // aukštesnė žolė tik palei sklypo ribą (≤ 1,5 m), kaimynų vejos irgi pjautos. Atstumas iki kliūties – dviejų praėjimų chamfer (langeliais).
    const INF = 1e9, dt = new Float32Array(nx * ny);
    for (let i = 0; i < nx * ny; i++) dt[i] = data[i * 4 + 3] ? 0 : INF;
    const rel = (i, j, di, dj, w) => { const a = j * nx + i, b2 = (j + dj) * nx + i + di; if (dt[b2] + w < dt[a]) dt[a] = dt[b2] + w; };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { if (i > 0) rel(i, j, -1, 0, 1); if (j > 0) { rel(i, j, 0, -1, 1); if (i > 0) rel(i, j, -1, -1, 1.414); if (i < nx - 1) rel(i, j, 1, -1, 1.414); } }
    for (let j = ny - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) { if (i < nx - 1) rel(i, j, 1, 0, 1); if (j < ny - 1) { rel(i, j, 0, 1, 1); if (i < nx - 1) rel(i, j, 1, 1, 1.414); if (i > 0) rel(i, j, -1, 1, 1.414); } }
    const poly = N.sitePolygon(p), sm = (a, b2, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b2 - a))); return t * t * (3 - 2 * t); };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + i * step, y = y0 + j * step, k = (j * nx + i) * 4, dObs = dt[j * nx + i] * step; // cm
      let dEdge = 1e9; for (let e = 0; e < poly.length; e++) { const pr = G.proj(poly[e], poly[(e + 1) % poly.length], [x, y]); if (pr.d < dEdge) dEdge = pr.d; }
      const inside = G.inPoly([x, y], poly);
      const lawn = 0.16 + 0.1 * sm(300, 700, dObs); // 0,16 → 2,4–6 cm (stiebelis 15–37 cm × daugiklis); toliau – iki ~9 cm
      data[k + 2] = lawn + (1 - lawn) * (1 - sm(40, 150, dEdge)) * sm(250, 450, dObs); // aukštesnė – tik palei sklypo ribą (abiem pusėm), kitur – pjauta veja (ir kaimynų)
    }
    const tex = new T.DataTexture(data, nx, ny, T.RGBAFormat, T.FloatType);
    tex.minFilter = tex.magFilter = T.NearestFilter; tex.needsUpdate = true;
    return { tex, rect: new T.Vector4(x0 / 100, y0 / 100, 1 / (nx * step / 100), 1 / (ny * step / 100)), size: new T.Vector2(nx, ny) };
  }
  /** Kuokštas: n susiaurėjančių stiebelių (2 segmentai + viršūnė), uv.y – aukščio dalis. */
  function clumpGeo(n, lv) {
    const pos = [], uv = [], col = [], idx = [], r = (() => { let a = 99; return () => (a = (a * 16807) % 2147483647) / 2147483647; })();
    const root = new T.Color('#46602f'), tip = new T.Color('#8a9f5c'), c = new T.Color();
    for (let b = 0; b < n; b++) {
      const a = r() * Math.PI * 2, ox = (r() - 0.5) * lv.cell * 0.9, oz = (r() - 0.5) * lv.cell * 0.9, h = 0.15 + r() * 0.22, w = 0.028 + r() * 0.016, lean = 0.06 + r() * 0.16;
      const ca = Math.cos(a), sa = Math.sin(a), base = pos.length / 3;
      [0, 0.45, 0.8, 1].forEach((t, k) => {
        const ww = k === 3 ? 0 : w * (1 - t * 0.7), y = h * t, bend = lean * t * t;
        const px = ox + sa * bend, pz = oz - ca * bend; // linksta statmenai plokštumai
        c.copy(root).lerp(tip, Math.pow(t, 0.8));
        if (k === 3) { pos.push(px, y, pz); uv.push(0.5, t); col.push(c.r, c.g, c.b); }
        else { pos.push(px - ca * ww, y, pz - sa * ww, px + ca * ww, y, pz + sa * ww); uv.push(0, t, 1, t); col.push(c.r, c.g, c.b, c.r, c.g, c.b); }
      });
      idx.push(base, base + 1, base + 3, base, base + 3, base + 2, base + 2, base + 3, base + 5, base + 2, base + 5, base + 4, base + 4, base + 5, base + 6);
    }
    const g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setIndex(idx);
    // instancijos: langeliai skritulyje (artimiausi pirmi)
    const R = lv.R, cs = lv.cell, m = Math.ceil(R / cs), off = [];
    for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) { const d = Math.hypot(i, j) * cs; if (d <= R + cs) off.push([d, i, j]); }
    off.sort((a, b) => a[0] - b[0]);
    g.setAttribute('aOff', new T.InstancedBufferAttribute(new Float32Array(off.flatMap((o) => [o[1], o[2]])), 2));
    g.instanceCount = off.length;
    g.boundingSphere = new T.Sphere(new T.Vector3(), 1e6);
    return g;
  }
  const UNI = { uTint: { value: new T.Color(1, 1, 1) }, uCam: { value: new T.Vector3() }, uCell: { value: 0.35 }, uR: { value: 16 }, uT: { value: 0 }, uWind: { value: 1 }, uMap: { value: null }, uRect: { value: new T.Vector4() }, uMapN: { value: new T.Vector2(1, 1) } };
  let MAT = null;
  function grassMat() {
    if (MAT) return MAT;
    const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.9, metalness: 0 });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, UNI);
      sh.vertexShader = `uniform vec3 uTint; uniform vec3 uCam; uniform float uCell; uniform float uR; uniform float uT; uniform float uWind; uniform sampler2D uMap; uniform vec4 uRect; uniform vec2 uMapN;
        attribute vec2 aOff; varying float vGl;
        float gh(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
        float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(gh(i), gh(i + vec2(1, 0)), f.x), mix(gh(i + vec2(0, 1)), gh(i + vec2(1, 1)), f.x), f.y); }
        vec4 gm(vec2 w){ vec2 t = (w - uRect.xy) * uRect.zw; if (t.x < 0.0 || t.y < 0.0 || t.x > 1.0 || t.y > 1.0) return vec4(0.0);
          vec2 tc = t * uMapN - 0.5; vec2 f = fract(tc); vec2 b = (floor(tc) + 0.5) / uMapN, d = 1.0 / uMapN;
          vec4 a = texture2D(uMap, b), bb = texture2D(uMap, b + vec2(d.x, 0.0)), c = texture2D(uMap, b + vec2(0.0, d.y)), e = texture2D(uMap, b + d);
          return mix(mix(a, bb, f.x), mix(c, e, f.x), f.y); }
        ` + sh.vertexShader
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);')
        .replace('#include <begin_vertex>', `
          vec2 cell = floor(uCam.xz / uCell) + aOff;
          float h1 = gh(cell), h2 = gh(cell + 31.7), h3 = gh(cell + 73.1), h4 = gh(cell + 11.9);
          vec2 wp = (cell + vec2(h1, h2)) * uCell;
          float dist = length(wp - uCam.xz);
          vec4 mp = gm(wp);
          float gpat = gn(wp * 0.11) * 0.7 + gn(wp * 0.37) * 0.3;
          float s = (1.0 - smoothstep(uR * 0.35, uR, dist)) * smoothstep(0.985, 1.0, mp.g) * (0.55 + 0.75 * h3) * (0.7 + 0.6 * gpat);
          float an = h4 * 6.2831, ca = cos(an), sa = sin(an);
          float hb = clamp(mp.b, 0.1, 1.0);
          vec3 lp = position * vec3(0.4 + 0.6 * hb, s * hb, 0.4 + 0.6 * hb); // trumpa veja – stiebeliai nelinksta ant takų
          // nupjauta veja: tikslus 3–5 cm aukštis (uv.y – stiebelio aukščio dalis), be didelio atsitiktinumo; pereina į aukštesnę toliau
          float fade = min(1.0, s / 0.55);
          float lawnY = uv.y * (0.03 + 0.02 * h3) * step(0.02, s) * fade;
          lp.y = mix(lawnY, lp.y, smoothstep(0.2, 0.55, hb));
          lp.xz *= step(0.02, s);
          lp = vec3(ca * lp.x - sa * lp.z, lp.y, sa * lp.x + ca * lp.z);
          float bend = uv.y * uv.y * s * hb;
          lp.x += uWind * (sin(uT * 1.7 + wp.x * 0.31 + wp.y * 0.17) * 0.6 + sin(uT * 3.3 + wp.x * 1.3) * 0.25) * 0.14 * bend;
          lp.z += uWind * (cos(uT * 1.3 + wp.y * 0.27) * 0.4) * 0.1 * bend;
          vec3 transformed = vec3(wp.x, mp.r - 0.01, wp.y) + lp;
          vGl = gpat;
          vColor.rgb *= mix(vec3(1.04, 1.0, 0.85), vec3(0.9, 1.02, 0.95), gpat) * (0.85 + 0.25 * h3) * uTint;`);
      sh.fragmentShader = 'varying float vGl;\n' + sh.fragmentShader;
    };
    m.customProgramCacheKey = () => 'gl-grass';
    m.userData.cached = true;
    return (MAT = m);
  }
  function build(view) {
    if (view._glGrass) { view.root.remove(view._glGrass); view._glGrass.geometry.dispose(); view._glGrass = null; }
    const p = view.p;
    if (N.GL_ZOLE_OFF || !p || !p.site || p.site.grass3d === false || !N.Terrain || !N.Terrain.siteOf) return;
    const lv = LVQ[view.gfxLevel] || LVQ.med;
    if (!view._glGrassMap) view._glGrassMap = buildMap(view);
    const M = view._glGrassMap;
    UNI.uMap.value = M.tex; UNI.uRect.value.copy(M.rect); UNI.uMapN.value.copy(M.size);
    UNI.uCell.value = lv.cell; UNI.uR.value = lv.R; UNI.uWind.value = lv.wind;
    const mesh = new T.Mesh(clumpGeo(lv.blades, lv), grassMat());
    mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
    Object.assign(mesh.userData, { stage: 'ground', part: 'gl-grass', noPick: true });
    mesh.raycast = () => {};
    view.root.add(mesh); view._glGrass = mesh;
    view._glGrassInfo = { inst: mesh.geometry.instanceCount, blades: lv.blades, R: lv.R, tris: mesh.geometry.instanceCount * lv.blades * 5 };
  }
  P.rebuild = function (...a) {
    const r = _rebuild.apply(this, a);
    try { if (this._glGrassMap) { this._glGrassMap.tex.dispose(); this._glGrassMap = null; } this._glGrass = null; build(this); season(this); } catch (e) { console.error('GRAFIKA-L žolė', e); }
    return r;
  };
  const al0 = P._applyLevel;
  if (al0) P._applyLevel = function (lv) {
    const prev = this.gfxLevel, r = al0.apply(this, arguments);
    try { if (prev && prev !== lv && this.root && this._glGrass) build(this); } catch (e) { console.error('GRAFIKA-L žolė', e); }
    return r;
  };
  N.GL = N.GL || { hooks: [] };
  N.GL.hooks = N.GL.hooks || [];
  N.GL.hooks.push((view, now) => {
    const g = view._glGrass; if (!g) return;
    const c = view.cam.position; UNI.uCam.value.copy(c); UNI.uT.value = now / 1000;
    // orbitoje iš viršaus žolės centras slenka link taikinio (namo), kad tanki žolė būtų matomoje vietoje, ne po kamera
    if (view.mode !== 'walk' && view.orbit) { const t = view.orbit.target, k = Math.min(0.75, Math.max(0, (c.y - t.y - 1.5) / 12)); UNI.uCam.value.x += (t.x - c.x) * k; UNI.uCam.value.z += (t.z - c.z) * k; }
    // aukštai virš žemės (orbita iš toli) – nepiešiama
    g.visible = !view._glPT && !view._glWinter && c.y < 30 && (view.cam.position.distanceTo(view.orbit && view.mode !== 'walk' ? view.orbit.target : c) < 60 || view.mode === 'walk');
  });
  // kelių spindulių sekimas (renderPathTraced) mato tik tikrą geometriją – šešėliuoklėje išdėstyta žolė tada paslepiama
  const pt0 = P.renderPathTraced;
  if (pt0) P.renderPathTraced = async function () {
    this._glPT = true; if (this._glGrass) this._glGrass.visible = false;
    try { return await pt0.apply(this, arguments); } finally { this._glPT = false; }
  };
  /** Sezonas (derinta su i-site.js TUFT_TINT): pavasaris – gaivesnė, ruduo – gelsva, žiemą tankios žolės nėra (kaip kuokštų). */
  const TINT = { spring: '#e8ffd0', summer: '#ffffff', autumn: '#e6b860', winter: '#f0f3f5' };
  function season(view) {
    const p = view.p, s = (N.Core && N.Core.site && N.Core.site.seasonOf) ? N.Core.site.seasonOf(p) : 'summer';
    UNI.uTint.value.set(TINT[s] || '#ffffff'); view._glWinter = s === 'winter';
    if (N.GL.trees && N.GL.trees.season) N.GL.trees.season(s);
    view.dirty = true;
  }
  if (N.Site3D && N.Site3D.setTime) { const st0 = N.Site3D.setTime; N.Site3D.setTime = function (view) { const r = st0.apply(this, arguments); try { season(view); } catch (e) { console.error('GRAFIKA-L sezonas', e); } return r; }; }
  N.GL.season = season;
  N.GL.grass = { build, LVQ, season };
})();
