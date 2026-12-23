/* ================= GRAFIKA-L 6: sodo šviestuvų šviesa vakare (GRAFIKA LAUKAS) =================
 * Atskiras failas (savas IIFE). Aplinkos sodo šviestuvai (i-sklypas.js „det-lamp“ – stulpeliai su gaubtais) vakare:
 *  – šiltos šviesos dėmė ant žemės / tako po kiekvienu (additive, r ≈ 2,6 m, visi lygiai, 1 piešimo kvietimas);
 *  – Vidutinė / Aukšta: iki 3 tikrų taškinių šviesų (be šešėlių) prie arčiausiai namo esančių šviestuvų – apšviečia taką, augalus, tvorą.
 *    Šviesų skaičius pastovus (dieną intensyvumas 0), todėl dienos ↔ nakties perjungimas medžiagų neperkompiliuoja.
 * Namo langai vakare (koordinatorius): šiltas švytėjimas prieš stiklą ir šviesos trapecija ant terasos / trinkelių / žolės prie 1 a. langų ir lauko durų
 * (pagal p.openings ir namo kontūrą; ~65 % 2 a. langų „šviečia“). Vidaus lempas daro GRAFIKA VIDUS – čia tik išorės pusė.
 * Intensyvumas – pagal view.ls.night (kaip gatvės šviestuvų). Išjungti: N.GL_SVIESOS_OFF = true. */
(function () {
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D) return;
  const P = N.View3D.prototype, _rebuild = P.rebuild;
  let PM = null;
  function poolMat() {
    if (PM) return PM;
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,205,140,1)'); gr.addColorStop(0.35, 'rgba(255,190,120,0.62)'); gr.addColorStop(0.72, 'rgba(255,170,100,0.2)'); gr.addColorStop(1, 'rgba(255,160,90,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace;
    PM = new T.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12, fog: false });
    PM.userData.cached = true;
    return PM;
  }
  function lampsOf(view) {
    const out = [], m = new T.Matrix4(), ps = new T.Vector3();
    const im = view.root.children.find((o) => o.isInstancedMesh && o.userData && o.userData.part === 'det-lamp');
    if (im) { if (!im.geometry.boundingBox) im.geometry.computeBoundingBox(); const hy = im.geometry.boundingBox.max.y; for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m); ps.setFromMatrixPosition(m); out.push({ x: ps.x, y: ps.y, z: ps.z, h: Math.max(0.5, hy) }); } }
    return out;
  }
  function clear(view) {
    (view._glSv || []).forEach((o) => { view.root.remove(o); if (o.geometry && !o.userData.sharedGeo) o.geometry.dispose(); });
    view._glSv = [];
  }
  function build(view) {
    clear(view);
    if (N.GL_SVIESOS_OFF || !view.p) return;
    try { buildWindows(view); } catch (e) { console.error('GRAFIKA-L langų šviesa', e); }
    const L = lampsOf(view);
    try { buildWater(view, L, windows(view).filter((w) => w.lit)); } catch (e) { console.error('GRAFIKA-L vandens atspindžiai', e); }
    if (!L.length) return;
    // dėmės
    const g = new T.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2);
    const im = new T.InstancedMesh(g, poolMat(), L.length), m4 = new T.Matrix4(), R = 3.6; // kritika-2240: kiemo šviestuvai kiemą apšviečia (buvo 2,6 m)
    L.forEach((l, i) => { m4.makeScale(R, 1, R); m4.setPosition(l.x, l.y + 0.04, l.z); im.setMatrixAt(i, m4); });
    im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; im.castShadow = im.receiveShadow = false; im.renderOrder = 3; im.raycast = () => {};
    Object.assign(im.userData, { stage: 'ground', part: 'gl-lamplight', glL: 1, noPick: true });
    view.root.add(im); view._glSv.push(im);
    // tikros šviesos (Vid. / Aukšta): arčiausiai namo esantys šviestuvai
    if (view.gfxLevel !== 'low') {
      const S = N.Terrain.siteOf(view.p), cx = (S.x + S.w / 2) / 100, cz = (S.y + S.d / 2) / 100;
      L.slice().sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz)).slice(0, 3).forEach((l) => {
        const pl = new T.PointLight(0xffc98a, 0, 9.5, 2); pl.position.set(l.x, l.y + l.h * 0.9, l.z); pl.castShadow = false;
        Object.assign(pl.userData, { stage: 'ground', part: 'gl-lamplight', glL: 1 });
        view.root.add(pl); view._glSv.push(pl);
      });
    }
    view._glSvInfo = { lamps: L.length, lights: view._glSv.filter((o) => o.isPointLight).length };
  }
  /* ---------- namo langai vakare: šiltas švytėjimas ir šviesa ant terasos / trinkelių ---------- */
  let WG = null, WP = null;
  function gradTex(kind) {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const g = cv.getContext('2d');
    if (kind === 'glow') { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,200,130,0.55)'); gr.addColorStop(1, 'rgba(255,215,150,0.9)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 128); g.fillStyle = 'rgba(0,0,0,0)'; }
    else {
      for (let y = 0; y < 128; y++) { const t = y / 127, a = Math.pow(1 - t, 1.6); for (let x = 0; x < 64; x++) { const s2 = Math.abs(x - 31.5) / 32, e = 1 - Math.pow(Math.max(0, (s2 - 0.55) / 0.45), 2); g.fillStyle = `rgba(255,${Math.round(196 + 20 * (1 - t))},${Math.round(130 + 30 * (1 - t))},${Math.max(0, a * e)})`; g.fillRect(x, y, 1, 1); } }
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(30, 0, 4, 128); // rėmo skaidymo šešėlis
    }
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t;
  }
  const addMat = (tex, fac) => { const m = new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: fac, polygonOffsetUnits: fac * 2, fog: true, side: T.DoubleSide }); m.userData.cached = true; return m; };
  function windows(view) {
    const p = view.p, out = [];
    if (!p || !p.openings || !N.levelPolys) return out;
    const polys = {}; (p.levels || []).forEach((l) => { polys[l.idx] = N.levelPolys(p, l.idx) || []; });
    p.openings.forEach((o) => {
      if (!(o.kind === 'window' || (o.kind === 'door' && /glass|stikl|slide|terr|french/.test(o.type || '')))) return; // aklinos / garažo durys nešviečia
      let best = null;
      (polys[o.level] || []).forEach((pts) => {
        let A = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; A += a[0] * b[1] - b[0] * a[1]; }
        const sg = A > 0 ? 1 : -1;
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length], pr = N.G.proj(a, b, [o.x, o.y]);
          if (!best || pr.d < best.d) { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; best = { d: pr.d, n: [dy / L * sg, -dx / L * sg], u: [dx / L, dy / L] }; }
        }
      });
      if (!best || best.d > 45) return; // tik išorinės sienos (iki 45 cm nuo kontūro – sienos storis)
      const f = view._floorAt ? view._floorAt(o.x - best.n[0] * 60, o.y - best.n[1] * 60, o.level) : { y: 0 };
      const hs = (o.x * 0.013 + o.y * 0.029) % 1;
      out.push({ x: o.x, y: o.y, w: o.w, h: o.h, sill: o.sill || 0, lvl: o.level, n: best.n, u: best.u, fy: (f && f.y) || 0, door: o.kind === 'door', lit: o.level === 0 || Math.abs(hs) < 0.65 });
    });
    return out;
  }
  function buildWindows(view) {
    const W = windows(view).filter((w) => w.lit); if (!W.length) return;
    WG = WG || addMat(gradTex('glow'), -2); WP = WP || addMat(gradTex('pool'), -5);
    const surf = N.GL.ao && N.GL.ao.surface ? N.GL.ao.surface(view) : (x, y) => (N.Terrain.ground(view.p, x, y) || 0) / 100;
    const gp = [], gu = [], gi = [], pp = [], pu = [], pi = [];
    const M = (c) => c / 100;
    W.forEach((w) => {
      // švytėjimas: 3 cm prieš fasado plokštumą (sienos storis ~ 40 cm – nuo angos ašies 24 cm į išorę)
      const off = 24, cx = w.x + w.n[0] * off, cy = w.y + w.n[1] * off, y0 = w.fy + M(w.sill), y1 = y0 + M(w.h), hw = w.w / 2 - 6;
      const o = gp.length / 3;
      [[-hw, y0, 0, 0], [hw, y0, 1, 0], [hw, y1, 1, 1], [-hw, y1, 0, 1]].forEach(([s2, yy, uu, vv]) => { gp.push(M(cx + w.u[0] * s2), yy, M(cy + w.u[1] * s2)); gu.push(uu, vv); });
      gi.push(o, o + 1, o + 2, o, o + 2, o + 3);
      // šviesa ant žemės (tik 1 a.; ilgis pagal palangės aukštį)
      if (w.lvl !== 0) return;
      const L = (w.door || w.sill < 60 ? 320 : 220) * (w.h / 150), near = 30, b0 = w.w / 2 + 10, b1 = w.w / 2 + 70;
      const q = [[-b0, near], [b0, near], [b1, near + L], [-b1, near + L]].map(([s2, d]) => [w.x + w.u[0] * s2 + w.n[0] * d, w.y + w.u[1] * s2 + w.n[1] * d]);
      const op = pp.length / 3;
      q.forEach((c, k) => { pp.push(M(c[0]), surf(c[0], c[1]) + 0.025, M(c[1])); pu.push(k === 1 || k === 2 ? 1 : 0, k >= 2 ? 0 : 1); });
      pi.push(op, op + 1, op + 2, op, op + 2, op + 3);
    });
    const mk = (pos, uv, idx, mat, part) => {
      if (!idx.length) return;
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere();
      const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = false; m.renderOrder = 3; m.raycast = () => {};
      Object.assign(m.userData, { stage: 'ground', part, glL: 1, noPick: true }); view.root.add(m); view._glSv.push(m);
    };
    mk(gp, gu, gi, WG, 'gl-window-glow'); mk(pp, pu, pi, WP, 'gl-window-light');
    view._glWin = { windows: W.length, pools: pi.length / 6 };
  }
  /* ---------- baseino vanduo vakare: šviestuvų ir langų atspindžiai (perdanga ant Aplinkos vandens, jų failai nekeičiami) ---------- */
  const NL = 16, WU = { uL: { value: Array.from({ length: NL }, () => new T.Vector4()) }, uLc: { value: Array.from({ length: NL }, () => new T.Color()) }, uN: { value: 0 }, uT: { value: 0 }, uNight: { value: 0 } };
  let WM = null;
  function reflMat() {
    if (WM) return WM;
    const m = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, fog: false });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, WU);
      sh.vertexShader = 'varying vec3 vWr;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWr = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = `uniform vec4 uL[${NL}]; uniform vec3 uLc[${NL}]; uniform int uN; uniform float uT; uniform float uNight; varying vec3 vWr;
        float rh(vec2 q){ return sin(q.x * 5.3 + uT * 1.6) * 0.45 + sin(q.y * 6.7 - uT * 1.25) * 0.4 + sin((q.x + q.y) * 11.0 + uT * 2.3) * 0.15; }\n` + sh.fragmentShader.replace('#include <map_fragment>', `
          vec2 q = vWr.xz; float e = 0.04, amp = 0.07;
          vec3 Nn = normalize(vec3(-(rh(q + vec2(e, 0.0)) - rh(q - vec2(e, 0.0))) / (2.0 * e) * amp, 1.0, -(rh(q + vec2(0.0, e)) - rh(q - vec2(0.0, e))) / (2.0 * e) * amp));
          vec3 V = normalize(vWr - cameraPosition), R = reflect(V, Nn);
          float F = 0.25 + 0.75 * pow(1.0 - abs(V.y), 4.0);
          vec3 col = vec3(0.0);
          for (int i = 0; i < ${NL}; i++) { if (i >= uN) break; vec3 d = uL[i].xyz - vWr; d = normalize(d); float s = max(dot(R, d), 0.0); col += uLc[i] * uL[i].w * (pow(s, 380.0) * 5.0 + pow(s, 40.0) * 0.8); }
          diffuseColor = vec4(col * F * uNight, 1.0);`);
    };
    m.customProgramCacheKey = () => 'gl-water-refl';
    m.userData.cached = true;
    return (WM = m);
  }
  function buildWater(view, lamps, wins) {
    const water = []; view.root.updateMatrixWorld(true);
    view.root.traverse((o) => { if (o.isMesh && o.material && !Array.isArray(o.material) && o.material.userData && o.material.userData.skWater && o.visible) water.push(o); });
    if (!water.length) return;
    // šviesos: sodo šviestuvai, gatvės šviestuvai, šviečiantys langai (centras + 2 kraštai – „plotas“) – artimiausi vandeniui
    const c0 = new T.Vector3(); water[0].getWorldPosition(c0);
    const src = [];
    lamps.forEach((l) => src.push([l.x, l.y + l.h * 0.92, l.z, 1.6, 0xffd49a]));
    (view._glStreetLamps || []).forEach((l) => src.push([l[0], l[1], l[2], 2.2, 0xffcf8a]));
    wins.forEach((w) => { const M = (cm) => cm / 100, cx = w.x + w.n[0] * 24, cy = w.y + w.n[1] * 24, ym = w.fy + M(w.sill + w.h / 2); (w.w > 140 ? [-0.38, -0.19, 0, 0.19, 0.38] : [-0.25, 0, 0.25]).forEach((f) => src.push([M(cx + w.u[0] * w.w * f), ym, M(cy + w.u[1] * w.w * f), 2.0, 0xffc27a])); });
    src.sort((a, b) => Math.hypot(a[0] - c0.x, a[2] - c0.z) - Math.hypot(b[0] - c0.x, b[2] - c0.z));
    const n = Math.min(NL, src.length); WU.uN.value = n;
    for (let i = 0; i < n; i++) { WU.uL.value[i].set(src[i][0], src[i][1], src[i][2], src[i][3]); WU.uLc.value[i].set(src[i][4]); }
    water.forEach((w) => {
      const ov = new T.Mesh(w.geometry, reflMat()); ov.matrixAutoUpdate = false; ov.matrix.copy(w.matrixWorld); ov.renderOrder = 5; ov.castShadow = ov.receiveShadow = false; ov.raycast = () => {};
      Object.assign(ov.userData, { stage: 'ground', part: 'gl-water-refl', glL: 1, noPick: true, sharedGeo: true });
      view.root.add(ov); view._glSv.push(ov);
    });
    view._glWater = { meshes: water.length, lights: n };
    N.GL.waterLights = { pos: WU.uL.value, col: WU.uLc.value, n }; // → APLINKA: gali naudoti savo vandens šeideryje (pasaulio m, w – stiprumas)
  }
  P.rebuild = function (...a) { const r = _rebuild.apply(this, a); try { this._glSv = []; build(this); } catch (e) { console.error('GRAFIKA-L sodo šviesos', e); } return r; };
  const al0 = P._applyLevel;
  if (al0) P._applyLevel = function (lv) { const prev = this.gfxLevel, r = al0.apply(this, arguments); try { if (prev && prev !== lv && this.root && this.p) build(this); } catch (e) { console.error('GRAFIKA-L sodo šviesos', e); } return r; };
  N.GL = N.GL || { hooks: [] };
  N.GL.hooks = N.GL.hooks || [];
  N.GL.hooks.push((view) => {
    const nt = view.ls ? view.ls.night : 0, k = Math.max(0, (nt - 0.25) / 0.75);
    if (PM) { PM.opacity = 0.95 * k; PM.visible = k > 0.01; }
    WU.uT.value = performance.now() / 1000; WU.uNight.value = k; if (WM) WM.visible = k > 0.01;
    if (WG) { WG.opacity = 0.55 * k; WG.visible = k > 0.01; } if (WP) { WP.opacity = 0.6 * k; WP.visible = k > 0.01; }
    (view._glSv || []).forEach((o) => { if (o.isPointLight) o.intensity = 5.2 * k; });
  });
  N.GL.lamps = { build, windows };
})();
