/* ================= GRAFIKA-L 11: pigūs pagerinimai (kvietimų ~0, našumo ≤ 3 %) =================
 * 1) Stiklo atspindys iš lauko aplinkos (N.GL_STIKLAS_OFF): namo langams (a-pbr „fresnelGlass*“)
 *    kamerai esant lauke – savas PMREM: tas pats dangus + miško juosta horizonte + žemė (anksčiau stiklas atspindėjo tik dangų – pilkos plokštės).
 *    Viduje – scenos aplinka (kaip anksčiau). Ta pati PMREM rūšis (cubeUV) – keičiant nėra perkompiliavimo; perpiešiama tik pasikeitus paros laikui / orams.
 * 3) Žemoje (be šešėlių žemėlapio) – namo šešėlio „dėmė“ ant žemės (N.GL_NAMO_SESELIS_OFF): pamatų ir stogo taškų projekcija saulės kryptimi,
 *    iškilas apvalkalas, permatomas tamsus daugiakampis su minkštu kraštu (1 piešimo kvietimas, perskaičiuojama pakeitus saulę).
 * 2) Kontaktiniai šešėliai po lauko daiktais (N.GL_KONTAKTAI_OFF): kėdės, stalai, vazonai, kepsninė, batutas, sūpynės, automobiliai ir kt. –
 *    minkšta AO dėmė (N.GL.ao.spots, 1 piešimo kvietimas visiems). Ypač Žemoje (be šešėlių žemėlapio) ir apsiniaukus. */
(function () {
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D) return;
  const P = N.View3D.prototype;
  N.GL = N.GL || { hooks: [] };
  N.GL.hooks = N.GL.hooks || [];
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------- 1) stiklo atspindys ---------- */
  let TL = null;
  /** Miško juosta atspindžiui: tamsūs medžių siluetai (lapuočiai / eglės), apačioje – ištisai. */
  function treeline() {
    if (TL) return TL;
    const W = 1024, H = 128, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), r = rng(203);
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 120; i++) {
      const x = r() * W, h = H * (0.35 + r() * 0.55) * (pass ? 0.8 : 1), sh = 0.75 + r() * 0.35 - pass * 0.12, col = `rgb(${Math.round(70 * sh)},${Math.round(92 * sh)},${Math.round(66 * sh)})`;
      [x, x - W, x + W].forEach((xx) => {
        g.fillStyle = col;
        if (r() < 0.5) { g.beginPath(); g.moveTo(xx, H - h); g.lineTo(xx + h * 0.22, H); g.lineTo(xx - h * 0.22, H); g.closePath(); g.fill(); }
        else { g.beginPath(); g.ellipse(xx, H - h * 0.55, h * 0.3, h * 0.45, 0, 0, 6.283); g.fill(); g.fillRect(xx - h * 0.3, H - h * 0.55, h * 0.6, h * 0.55); }
      });
    }
    TL = new T.CanvasTexture(cv); TL.colorSpace = T.SRGBColorSpace; TL.wrapS = T.RepeatWrapping;
    return TL;
  }
  const GLASS = (m) => {
    if (!m || !(m.isMeshStandardMaterial || m.isMeshPhysicalMaterial)) return false;
    const k = m.customProgramCacheKey ? String(m.customProgramCacheKey()) : '';
    // tik namo langai (a-pbr „fresnelGlass*“, permatomi): kaimynų veidrodiniai langai su miško juosta atrodė per tamsūs – paliekami su dangumi
    return /^fresnelGlass/.test(k);
  };
  function envKey(view) { const ls = view.ls; if (!ls) return ''; return [ls.top, ls.hor, ls.gnd].map((c) => c.getHexString()).join('') + view.sunDir.toArray().map((v) => v.toFixed(2)).join() + '|' + (N.GL.weather && N.GL.weather.get ? JSON.stringify(N.GL.weather.get()) : ''); }
  function buildEnv(view) {
    const key = envKey(view);
    if (view._glGlassEnv && view._glGlassEnv.key === key) return view._glGlassEnv.tex;
    if (!view.sky || !view.sky.material || !view.renderer) return null;
    const ls = view.ls || { night: 0 }, es = new T.Scene(), day = 1 - 0.88 * (ls.night || 0);
    const sm = view.sky.material.clone(); sm.uniforms = view.sky.material.uniforms; sm.side = T.BackSide; sm.depthWrite = false;
    const sky = new T.Mesh(new T.SphereGeometry(50, 32, 16), sm); es.add(sky);
    // žemė: veja / laukai (tamsesni už dangų), toliau – link horizonto spalvos
    const gcol = new T.Color(0.3, 0.38, 0.22).multiplyScalar(day), hz = ls.hor ? ls.hor.clone() : new T.Color(0.7, 0.75, 0.8);
    const gm = new T.ShaderMaterial({ side: T.DoubleSide, depthWrite: true, uniforms: { gc: { value: gcol }, hz: { value: hz } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 gc; uniform vec3 hz; varying vec3 vP; void main(){ float d = length(vP.xy); gl_FragColor = vec4(mix(gc, hz * 0.55, smoothstep(12.0, 44.0, d)), 1.0); }' });
    const gd = new T.Mesh(new T.CircleGeometry(48, 48), gm); gd.rotation.x = -Math.PI / 2; gd.position.y = -1.6; es.add(gd);
    // miško juosta horizonte (atstumas ~40 m, aukštis iki ~4 m – siaura juosta virš horizonto) – šviesa pagal paros laiką
    const tm = new T.MeshBasicMaterial({ map: treeline(), alphaTest: 0.5, side: T.DoubleSide, color: new T.Color(0.78, 0.86, 0.72).multiplyScalar(day), fog: false });
    tm.map.repeat.set(5, 1);
    const cyl = new T.Mesh(new T.CylinderGeometry(40, 40, 5.5, 64, 1, true), tm); cyl.position.y = 1.1; es.add(cyl);
    let rt = null;
    try {
      view._glPm = view._glPm || new T.PMREMGenerator(view.renderer);
      rt = view._glPm.fromScene(es, 0.0, 0.1, 100);
    } catch (e) { rt = null; } finally { sky.geometry.dispose(); gd.geometry.dispose(); gm.dispose(); cyl.geometry.dispose(); tm.dispose(); sm.dispose(); }
    if (!rt) return null;
    if (view._glGlassEnv && view._glGlassEnv.rt) { const old = view._glGlassEnv.rt; setTimeout(() => old.dispose(), 0); }
    view._glGlassEnv = { key, rt, tex: rt.texture };
    return rt.texture;
  }
  function camInside(view) {
    if (view._glCine && view._gv) return view._gv.k > 0.5;
    if (view.mode === 'walk' && view.walk && view.walk.inside) return true;
    const c = view.cam.position, p = view.p; if (!p || !view._insideAt) return false;
    try { return (p.levels || [{ idx: 0 }]).some((l) => view._insideAt(c.x * 100, c.z * 100, l.idx)); } catch (e) { return false; }
  }
  function glassList(view) {
    if (view._glGlassList && view._glGlassRev === view._glRebuildN) return view._glGlassList;
    const set = new Set(); view.scene.traverse((o) => { if (!o.isMesh || !o.material) return; [].concat(o.material).forEach((m) => { if (GLASS(m)) set.add(m); }); });
    view._glGlassRev = view._glRebuildN; return (view._glGlassList = [...set]);
  }
  N.GL.hooks.push((view) => {
    if (N.GL_STIKLAS_OFF || !view.p) { if (view._glGlassOn) { (view._glGlassList || []).forEach((m) => { if (m.userData.glEnvSet) { m.envMap = null; delete m.userData.glEnvSet; } }); view._glGlassOn = false; } return; }
    const c = view.cam.position, ck = [c.x, c.y, c.z].map((v) => Math.round(v * 2)).join() + '|' + view.mode + '|' + (view._glRebuildN || 0) + '|' + envKey(view);
    if (ck === view._glGlassCk) return;
    view._glGlassCk = ck;
    const inside = camInside(view), tex = inside ? null : buildEnv(view);
    // tik kai scenos aplinka – ta pati rūšis (PMREM cubeUV): kitaip būtų perkompiliuojama
    const env = view.scene.environment, ok = tex && env && env.mapping === tex.mapping;
    glassList(view).forEach((m) => {
      if (ok) { if (m.envMap !== tex && (!m.envMap || m.userData.glEnvSet)) { m.envMap = tex; m.userData.glEnvSet = true; } }
      else if (m.userData.glEnvSet) { m.envMap = null; delete m.userData.glEnvSet; }
    });
    view._glGlassOn = !!ok;
  });
  { const rb = P.rebuild; if (typeof rb === 'function') P.rebuild = function () { const r = rb.apply(this, arguments); this._glRebuildN = (this._glRebuildN || 0) + 1; this._glGlassCk = null; try { contacts(this); houseShadow(this); interiorAo(this); fieldsPatch(this); } catch (e) { console.error('GRAFIKA-L kontaktai', e); } return r; }; }

  /* ---------- 2) kontaktiniai šešėliai po lauko daiktais ---------- */
  function contacts(view) {
    if (view._glContact) { view.root.remove(view._glContact); view._glContact.geometry && view._glContact.geometry.dispose(); view._glContact = null; }
    const p = view.p; if (N.GL_KONTAKTAI_OFF || !p || !p.items || !N.GL.ao || !N.GL.ao.spots) return;
    const DEF = (c) => (N.ITEMS && N.ITEMS[c]) || null, SY = N.GL.ao.surface ? N.GL.ao.surface(view) : null;
    const SKIP = /tree|birch|pine|conifer|hedge|bush|plant|lamp|light|path|paving|zone|lawn|grass|flower|pool|pond|water|rug|deck|terrace|fence|wall|gate/i;
    const list = [];
    p.items.forEach((it) => {
      const d = DEF(it.cat); if (!d || !d.outdoor || SKIP.test(it.cat) || SKIP.test(d.model || '') || SKIP.test(d.sym || '')) return;
      const w = (it.w || d.w || 60) / 100, dd = (it.d || d.d || 60) / 100; if (w > 8 || dd > 8) return;
      if (it.level) return; // balkonai / terasos aukšte – ne čia
      const gy = SY ? SY(it.x, it.y) : (N.Terrain && N.Terrain.ground ? (N.Terrain.ground(p, it.x, it.y) || 0) / 100 : 0);
      list.push({ x: it.x / 100, y: gy + 0.015, z: it.y / 100, r: Math.max(0.35, Math.max(w, dd) * 0.62) });
    });
    if (!list.length) return;
    const m = N.GL.ao.spots('radial', list);
    if (m) { Object.assign(m.userData, { part: 'gl-contact', stage: 'ground', glL: 1 }); view.root.add(m); view._glContact = m; }
  }

  /* ---------- 3) Žema: namo šešėlis ant žemės ---------- */
  function hull(pts) {
    const P0 = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    P0.forEach((q) => { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); });
    P0.slice().reverse().forEach((q) => { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); });
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  let SHM = null;
  function shadowMat() {
    if (SHM) return SHM;
    SHM = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { uOp: { value: 0.3 } },
      vertexShader: 'attribute float aE; varying float vE; void main(){ vE = aE; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uOp; varying float vE; void main(){ gl_FragColor = vec4(0.05, 0.07, 0.1, uOp * smoothstep(0.0, 1.0, vE)); }' });
    SHM.userData.cached = true; return SHM;
  }
  function houseShadow(view) {
    const old = view._glHouseSh; if (old) { view.root.remove(old); old.geometry.dispose(); view._glHouseSh = null; }
    const p = view.p, ls = view.ls, d = view.sunDir;
    if (N.GL_NAMO_SESELIS_OFF || view.gfxLevel !== 'low' || !p || !ls || view._moon || ls.night > 0.5 || !d || d.y < 0.05 || !N.levelPolys) return;
    const o = N.GL.weather && N.GL.weather.get ? ({ giedra: 0, debesuota: 0.85, lietus: 1 }[N.GL.weather.get().sky] || 0) : 0; if (o > 0.9) return;
    // namo aukštis – iš sienų / stogo tinklų
    const bb = new T.Box3(); view.root.updateMatrixWorld(true);
    view.root.children.forEach((c) => { const u = c.userData || {}; if (/roof|wall/.test(u.part || '') && !u.glL) bb.expandByObject(c); });
    if (bb.isEmpty()) return;
    const g0 = N.Terrain && N.Terrain.ground ? (N.Terrain.ground(p, ((bb.min.x + bb.max.x) / 2) * 100, ((bb.min.z + bb.max.z) / 2) * 100) || 0) / 100 : bb.min.y;
    const H = (bb.max.y - g0) * 0.82, k = H / Math.max(0.12, d.y), off = [-d.x * k, -d.z * k];
    const pts = []; (N.levelPolys(p, 0) || []).forEach((poly) => poly.forEach((q) => { const x = q[0] / 100, z = q[1] / 100; pts.push([x, z], [x + off[0], z + off[1]]); }));
    if (pts.length < 3) return;
    const h = hull(pts), c = h.reduce((a, q) => [a[0] + q[0] / h.length, a[1] + q[1] / h.length], [0, 0]), y = g0 + 0.04;
    // vidinis daugiakampis (sutrauktas 0,6 m link centro) – visas tamsumas; kraštas – nuo 1 iki 0 (minkštas)
    const pos = [], ae = [], idx = [], n = h.length, ins = (q) => { const dx = q[0] - c[0], dz = q[1] - c[1], L = Math.hypot(dx, dz) || 1, s2 = Math.max(0, L - 0.6) / L; return [c[0] + dx * s2, c[1] + dz * s2]; };
    // aukštis – matomas paviršius (veja, dangos) po kiekviena viršūne + 6 cm (vejos perdanga ir dangos – virš reljefo)
    const SY = N.GL.ao && N.GL.ao.surface ? N.GL.ao.surface(view) : null, yy = (x, z) => (SY ? Math.max(y, SY(x * 100, z * 100) + 0.15) : y + 0.15);
    h.forEach((q) => { const qi = ins(q); pos.push(qi[0], yy(qi[0], qi[1]), qi[1]); ae.push(1); });
    h.forEach((q) => { const dx = q[0] - c[0], dz = q[1] - c[1], L = Math.hypot(dx, dz) || 1, x = q[0] + dx / L * 0.5, z = q[1] + dz / L * 0.5; pos.push(x, yy(x, z), z); ae.push(0); });
    pos.push(c[0], yy(c[0], c[1]), c[1]); ae.push(1); const ci = 2 * n;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(ci, i, j, i, n + i, n + j, i, n + j, j); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aE', new T.Float32BufferAttribute(ae, 1)); g.setIndex(idx); g.computeBoundingSphere();
    const mt = shadowMat(); mt.uniforms.uOp.value = 0.32 * (1 - o) * Math.min(1, (d.y - 0.05) / 0.12);
    const m = new T.Mesh(g, mt); m.raycast = () => {}; m.renderOrder = 1; m.frustumCulled = false;
    Object.assign(m.userData, { part: 'gl-house-shadow', stage: 'ground', glL: 1, noPick: true });
    view.root.add(m); view._glHouseSh = m;
  }
  { const sd = P.setDaylight; P.setDaylight = function () { const r = sd.apply(this, arguments); try { if (this.root && this.p) houseShadow(this); } catch (e) { console.error('GRAFIKA-L namo šešėlis', e); } return r; }; }
  { const al = P._applyLevel; if (typeof al === 'function') P._applyLevel = function () { const r = al.apply(this, arguments); try { if (this.root && this.p) { houseShadow(this); interiorAo(this); } } catch (e) { /* */ } return r; }; }

  /* ---------- 4) Žema: vidaus kampų AO (be SSAO) – juostos grindų ir lubų sandūroje su sienomis ----------
   * Vienas tinklas visam namui, piešiamas tik kamerai esant viduje (lauke 0 kvietimų, viduje 1). Juostos prasideda nuo sienos paviršiaus
   * (spindulys nuo kambario vidaus į sieną), grindų / lubų aukštis – spindulys žemyn / aukštyn. Vidutinė / Aukšta – GV SSAO (nieko nedaroma).
   * N.GL_VIDAUS_AO_OFF – išjungti. */
  let IAT = null;
  function iaoMat() {
    if (IAT) return IAT;
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 64; const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 64);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.3, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 4, 64);
    IAT = new T.MeshBasicMaterial({ color: '#ffffff', map: new T.CanvasTexture(cv), transparent: true, opacity: 0.34, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
    IAT.forceSinglePass = true; IAT.userData.cached = true; return IAT; // dvipusė permatoma – vienu kvietimu
  }
  function interiorAo(view) {
    if (view._glIao) { view.root.remove(view._glIao); view._glIao.geometry.dispose(); view._glIao = null; }
    const p = view.p; if (N.GL_VIDAUS_AO_OFF || view.gfxLevel !== 'low' || !p || !p.rooms) return;
    const surf = []; view.root.updateMatrixWorld(true);
    view.root.traverse((o) => { const u = o.userData || {}; if (!o.isMesh || o.isInstancedMesh || !o.visible || u.glL || u.part === 'item' || u.stage === 'furniture' || u.part === 'opening') return; surf.push(o); });
    const rc = new T.Raycaster(), pos = [], uv = [], idx = [];
    const cast = (o, d, far) => { rc.set(o, d); rc.far = far; const h = rc.intersectObjects(surf, false)[0]; return h || null; };
    p.rooms.filter((r) => !N.isOutdoor(r) && r.pts && r.pts.length >= 3).forEach((r) => {
      const lz = (N.levelZ ? N.levelZ(p, r.level || 0) : 0) / 100, c = r.pts.reduce((a, q) => [a[0] + q[0] / r.pts.length, a[1] + q[1] / r.pts.length], [0, 0]);
      if (!N.G.inPoly(c, r.pts)) return;
      const hf = cast(new T.Vector3(c[0] / 100, lz + 1.2, c[1] / 100), new T.Vector3(0, -1, 0), 2.5), hc = cast(new T.Vector3(c[0] / 100, lz + 1.2, c[1] / 100), new T.Vector3(0, 1, 0), 3.5);
      for (let i = 0; i < r.pts.length; i++) {
        const a = r.pts[i], b = r.pts[(i + 1) % r.pts.length], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 40) continue;
        let nx = -dy / L, ny = dx / L; if (!N.G.inPoly([(a[0] + b[0]) / 2 + nx * 15, (a[1] + b[1]) / 2 + ny * 15], r.pts)) { nx = -nx; ny = -ny; }
        const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], hw = cast(new T.Vector3((mid[0] + nx * 80) / 100, lz + 1.0, (mid[1] + ny * 80) / 100), new T.Vector3(-nx, 0, -ny), 1.2);
        if (!hw) continue; // anga / nėra sienos
        const off = Math.max(0, 80 - hw.distance * 100) - 2, tx = dx / L, ty = dy / L;
        const strip = (y, w) => {
          const A0 = [a[0] + nx * off + tx * off, a[1] + ny * off + ty * off], B0 = [b[0] + nx * off - tx * off, b[1] + ny * off - ty * off];
          const q = [A0, B0, [B0[0] + nx * w, B0[1] + ny * w], [A0[0] + nx * w, A0[1] + ny * w]], o = pos.length / 3;
          q.forEach((cc, k) => { pos.push(cc[0] / 100, y, cc[1] / 100); uv.push(0, k < 2 ? 1 : 0); });
          idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
        };
        if (hf) strip(hf.point.y + 0.012, 40);
        if (hc) strip(hc.point.y - 0.012, 30);
      }
    });
    if (!idx.length) return;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere();
    const m = new T.Mesh(g, iaoMat()); m.raycast = () => {}; m.renderOrder = 1; m.castShadow = m.receiveShadow = false; m.visible = false;
    Object.assign(m.userData, { part: 'gl-iao', stage: 'interior', glL: 1, noPick: true });
    view.root.add(m); view._glIao = m;
  }
  N.GL.hooks.push((view) => { const m = view._glIao; if (!m) return; const on = view.mode === 'walk' || camInside(view); if (m.visible !== on) m.visible = on; });

  /* ---------- 5) Tolimų laukų spalvų įvairovė ir slenkantys debesų šešėliai (APLINKOS i-env „lGrass1“ žolei; N.GL_LAUKAI_OFF, N.GL_DEBESU_SESELIAI_OFF) ----------
   * Toliau nei ~6–40 m laukai buvo vienodai šviesiai žali: pridedamos didelės (~20–50 m) dėmės – tamsesnės pievos, gelsvi nušienauti / sausi plotai.
   * Vienas papildomas tos pačios žolės tekstūros ėmimas labai mažu dažniu (pigu), 0 kvietimų. Sklypo veją (gl-lawn) dengia mano perdanga – nekeičiama. */
  const FU = { value: 1 }, CW = { value: new T.Vector2() }, CS = { value: 0 };
  // debesų šešėliai laukuose: slenka su vėju; stiprumas – pagal debesuotumą ir dieną (apsiniaukus – išsklaidyta, šešėlių nėra)
  N.GL.hooks.push((view, now) => {
    FU.value = N.GL_LAUKAI_OFF ? 0 : 1;
    const t = (now || 0) / 1000; CW.value.set(t * 0.05, t * 0.022);
    const u = view.sky && view.sky.material && view.sky.material.uniforms, cl = u && u.clouds ? u.clouds.value : 0.35, nt = u && u.night ? u.night.value : 0, ov = u && u.uOvc ? u.uOvc.value : 0;
    CS.value = N.GL_DEBESU_SESELIAI_OFF ? 0 : Math.min(1, cl * 2.6) * (1 - nt) * (1 - ov) * (view._moon ? 0 : 1);
  });
  function fieldsPatch(view) {
    if (!view.root) return;
    const seen = new Set();
    view.root.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      [].concat(o.material).forEach((m) => {
        if (!m || seen.has(m) || m.userData.glFields || !m.customProgramCacheKey || m.customProgramCacheKey() !== 'lGrass1') return;
        seen.add(m); m.userData.glFields = true;
        const ob = m.onBeforeCompile;
        m.onBeforeCompile = function (sh, r) {
          if (ob) ob.call(this, sh, r);
          if (!sh.fragmentShader.includes('diffuseColor.rgb *= gc / 0.7;')) return;
          sh.uniforms.uGlF = FU; sh.uniforms.uGlCw = CW; sh.uniforms.uGlCs = CS; sh.fragmentShader = 'uniform float uGlF; uniform vec2 uGlCw; uniform float uGlCs;\nfloat glH(vec2 p){ p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }\nfloat glVn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(glH(i), glH(i + vec2(1.0, 0.0)), f.x), mix(glH(i + vec2(0.0, 1.0)), glH(i + vec2(1.0, 1.0)), f.x), f.y); }\n' + sh.fragmentShader;
          sh.fragmentShader = sh.fragmentShader.replace('diffuseColor.rgb *= gc / 0.7;', `diffuseColor.rgb *= gc / 0.7;
          { float glF = smoothstep(6.0, 40.0, dc) * uGlF; if (glF > 0.0) {
              float glK = glVn(wp * 0.022) * 2.0 - 1.0, glS = smoothstep(0.55, 0.78, glVn(wp * 0.055 + 5.3) * 0.7 + glVn(wp * 0.16 + 1.7) * 0.3);
              vec3 glT = mix(vec3(0.8, 0.9, 0.78), vec3(1.1, 1.06, 0.86), glK * 0.5 + 0.5);
              glT = mix(glT, vec3(1.16, 1.07, 0.76), glS * 0.5);
              diffuseColor.rgb *= mix(vec3(1.0), glT, glF * 0.8); }
            if (uGlCs > 0.01) { float glC = smoothstep(0.46, 0.7, glVn(wp * 0.011 + uGlCw) * 0.65 + glVn(wp * 0.033 + uGlCw * 1.7 + 3.0) * 0.35);
              diffuseColor.rgb *= 1.0 - 0.3 * glC * uGlCs * smoothstep(12.0, 35.0, dc); } }`);
        };
        const ck = m.customProgramCacheKey; m.customProgramCacheKey = () => ck() + '+glF';
        m.needsUpdate = true;
      });
    });
  }

  /* ---------- 6) Kritika S33 (kritika-2240): kubilo garas naktį – šviečiantis baltas kamuolys ----------
   * APLINKOS garų „sprite“ (i-sklypas-vanduo.js, `view._skSteam`) – neapšviesta balta medžiaga. Po jų žingsnio (tas pats kadras) spalva
   * imama iš aplinkos šviesos (dangus / hemisfera, saulė), naktį – tamsi ir blanki (garas šviesos neskleidžia). N.GL_GARAS_OFF – išjungti. */
  const STC = new T.Color();
  N.GL.hooks.push((view) => {
    const S = view._skSteam; if (!S || !S.length) return;
    const ls = view.ls || { night: 0 }, nt = N.GL_GARAS_OFF ? 0 : ls.night || 0, h = view.hemi;
    // šviesumas: dieną ~0,95 (hemisferos atspalvis), naktį ~0,14 (mėnulis / sklaida); apsiniaukus – pilkiau
    const ov = N.GL.weather && N.GL.weather.ovc ? N.GL.weather.ovc(view) : 0, k = (0.95 * (1 - nt) + 0.14 * nt) * (1 - 0.15 * ov);
    STC.setRGB(1, 1, 1); if (h && !N.GL_GARAS_OFF) STC.lerp(h.color, 0.35); STC.multiplyScalar(N.GL_GARAS_OFF ? 1 : k);
    S.forEach((sp) => { const m = sp.material; if (!m) return; m.color.copy(STC); if (!N.GL_GARAS_OFF) m.opacity *= 1 - 0.45 * nt; });
  });

  /* ---------- 7) Baseino „duobė“ (APLINKA i-sklypas-vanduo2.js: stencil kaukė baseino kontūre) – mano žemės sluoksniai jos neužkloja ----------
   * Veja (gl-lawn), tanki žolė (gl-grass), AO dėmės / juostos, dangų perdangos, kontaktiniai ir namo šešėliai – tas pats stencil testas
   * kaip reljefui (ref 1, NotEqual): baseine nebėra žolės (kritika-2240: „tuščias dubuo“ – iš tikro jį dengė veja). */
  const PIT_PARTS = new Set(['gl-lawn', 'gl-grass', 'gl-ao', 'gl-dangos', 'gl-contact', 'gl-house-shadow']);
  N.GL.hooks.push((view) => {
    const any = !!(view._skPits && view._skPits.length), key = any + '|' + (view._glRebuildN || 0) + '|' + (view.root ? view.root.children.length : 0);
    if (key === view._glPitKey) return; view._glPitKey = key;
    const seen = new Set();
    view.root.traverse((o) => {
      if (!o.isMesh || !o.userData || !PIT_PARTS.has(o.userData.part)) return;
      [].concat(o.material).forEach((m) => {
        if (!m || seen.has(m)) return; seen.add(m);
        if (any && !m.userData.glPit) { m.userData.glPit = true; m.stencilWrite = true; m.stencilRef = 1; m.stencilFunc = T.NotEqualStencilFunc; m.stencilFail = m.stencilZFail = m.stencilZPass = T.KeepStencilOp; m.needsUpdate = true; }
        else if (!any && m.userData.glPit) { m.userData.glPit = false; m.stencilWrite = false; m.stencilFunc = T.AlwaysStencilFunc; m.needsUpdate = true; }
      });
    });
  });

  /* Apdorojimo pase (Vid. / Aukšta; e3-grafika.js _postInit) scenos tikslas buvo be stencil buferio – APLINKOS baseino „duobė“ (stencil)
   * neveikė: baseine matėsi veja / reljefas (kritika-2240 „tuščias dubuo“). Tikslas perkuriamas su gylio + stencil tekstūra (DepthStencil). */
  { const pi = P._postInit; if (typeof pi === 'function') P._postInit = function (W, H) {
    const pp = pi.apply(this, arguments);
    try {
      if (pp && pp.rt && !pp.rt.stencilBuffer && !N.GL_STENCIL_OFF) {
        const dt = new T.DepthTexture(W, H); dt.format = T.DepthStencilFormat; dt.type = T.UnsignedInt248Type;
        const rt = new T.WebGLRenderTarget(W, H, { type: pp.rt.texture.type, depthTexture: dt, depthBuffer: true, stencilBuffer: true });
        pp.rt.dispose(); pp.rt = rt;
      }
    } catch (e) { console.warn('GRAFIKA-L stencil', e); }
    return pp;
  }; }
  N.GL.pigus = { buildEnv, contacts, camInside, houseShadow, interiorAo, fieldsPatch };
})();
