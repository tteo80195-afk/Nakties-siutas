/* ================= GRAFIKA-L 9: orai ir paros laikas (GRAFIKA LAUKAS) =================
 * Atskiras failas (savas IIFE). API (pasirinkimas sąsajoje – → EKRANAS):
 *   N.GL.weather.set({ sky: 'giedra' | 'debesuota' | 'lietus', snow: true | false })  – išsaugoma localStorage 'nk-gl-orai'
 *   N.GL.weather.sunset()  – saulėlydis šiam mėnesiui (saulė ~4° virš horizonto: oranžinis horizontas, ilgi šešėliai)
 *   N.GL.weather.get(), N.GL.weather.OPTIONS – pavadinimai sąsajai.
 * Apsiniaukę / lietus: pilkas dangus su ištisiniais debesimis (dangaus šeiderio uOvc), saulė silpnesnė (minkšti, beveik nematomi šešėliai),
 * daugiau išsklaidytos šviesos, tirštesnė pilka migla. Lietus ir sniegas – žr. žemiau (dalelės, šlapi paviršiai, sniegas).
 * Žema: tik apšvietimas ir dangus (be dalelių ir perdangų). Taikoma po P / GRAFIKA VIDUS setDaylight ir _applyLight. */
(function () {
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D) return;
  const P = N.View3D.prototype;
  const KEY = 'nk-gl-orai';
  const load = () => { try { return Object.assign({ sky: 'giedra', snow: false }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return { sky: 'giedra', snow: false }; } };
  const OVC = { giedra: 0, debesuota: 0.85, lietus: 1 };
  const GREY = new T.Color('#c3c8cf');
  function wx(view) { return view._glWx || (view._glWx = load()); }
  /** Po setDaylight: dangus, migla (saulės ir hemisferos stiprumas – lightMods). */
  function applySky(view) {
    const w = wx(view), o = N.GL_ORAI_OFF ? 0 : OVC[w.sky] || 0;
    const u = view.sky && view.sky.material && view.sky.material.uniforms;
    if (u && u.uOvc) { u.uOvc.value = o; if (u.clouds) u.clouds.value = Math.max(u.clouds.value, 0.35 + 0.6 * o); }
    const f = view.scene && view.scene.fog;
    if (f && o > 0) { f.color.lerp(GREY.clone().multiplyScalar(view.ls ? 1 - 0.85 * view.ls.night : 1), 0.6 * o); if (f.isFogExp2) f.density *= 1 + 1.6 * o; else { f.near *= 1 - 0.4 * o; f.far *= 1 - 0.45 * o; } if (view.scene.background && view.scene.background.isColor) view.scene.background.copy(f.color); }
    view.dirty = true;
  }
  /* ---------- Auksinė valanda: žema saulė – ilgi, aiškiai matomi šešėliai ----------
   * Šešėlių kameros ribos sklypą apima (tikrinta: šešėlių žemėlapyje namas yra ir 9° kampu, ribų išplėtimas vaizdo nekeičia);
   * šešėlių nesimatė dėl kontrasto: dangaus IBL (PMREM) lieka dienos stiprumo, o saulė ant horizontalios vejos žemu kampu
   * duoda tik sin(alt) dalį (20° – 0,34). Todėl žemai saulei: IBL ir hemisfera silpnesnės, šešėlis vėsesnis (melsva hemisfera),
   * saulė stipresnė. Vidus (GV k → 1) nekeičiamas; debesuota / lietus – nėra (saulės nėra). */
  const COOL = new T.Color('#9fb5da');
  function goldK(view) {
    const ls = view.ls, sp = view.sunPos;
    if (N.GL_GOLD_OFF || !ls || !sp || view._moon || ls.night > 0.5) return 0;
    const o = N.GL_ORAI_OFF ? 0 : OVC[wx(view).sky] || 0, x = N.clamp((40 - sp.alt) / 28, 0, 1);
    const inK = view._gv ? view._gv.k || 0 : 0;
    return x * x * (3 - 2 * x) * (1 - o) * (1 - inK) * (1 - ls.night);
  }
  /** Saulės ir išsklaidytos šviesos daugikliai (orai + auksinė valanda). Taikoma ant P / GV bazės – kiekvieną kartą iš naujo. */
  function lightMods(view) {
    const o = N.GL_ORAI_OFF ? 0 : OVC[wx(view).sky] || 0, gk = goldK(view);
    // mėnulio GV neatstato – stiprumas iš P formulės (0,8 · naktis), kad kartojant nesikauptų
    if (view.sun) { if (view._moon) view.sun.intensity = 0.8 * (view.ls ? view.ls.night : 1) * (1 - 0.8 * o); else view.sun.intensity *= (1 - 0.8 * o) * (1 + 0.9 * gk); }
    if (gk > 0 && view.renderer && GVA && view._gv && view._gv.base) view.renderer.toneMappingExposure *= 1 + 0.2 * gk; // GV ekspoziciją atstato iš bazės
    if (view.hemi) {
      if (o > 0) { view.hemi.intensity *= 1 + 0.75 * o; view.hemi.color.lerp(GREY, 0.5 * o); view.hemi.groundColor.lerp(new T.Color('#6e6a62'), 0.3 * o); }
      if (gk > 0) { view.hemi.intensity *= 1 - 0.6 * gk; view.hemi.color.lerp(COOL, 0.35 * gk); }
    }
    view._glGold = gk;
  }
  // GV _gvApply kiekvieną kartą atstato saulę / hemisferą iš savo bazės – daugikliai dedami po jo (kitaip po perstatymo dingtų)
  const GVA = typeof P._gvApply === 'function';
  if (GVA) {
    const ga0 = P._gvApply;
    P._gvApply = function () {
      const g = this._gv;
      if (g && Math.abs((this._glGoldEnv || 0) - goldK(this)) > 0.01) g.envStale = true; // IBL daugiklis pasikeitė
      const r = ga0.apply(this, arguments);
      if (g && g.base && this.hemi && this.sun) { try { lightMods(this); } catch (e) { console.error('GRAFIKA-L orai', e); } }
      return r;
    };
    const es0 = P._gvEnvScale;
    if (typeof es0 === 'function') P._gvEnvScale = function (k) {
      const gk = goldK(this); this._glGoldEnv = gk;
      const r = es0.call(this, k * (1 - 0.72 * gk));
      this._gvEnvK = k; // GV lygina su savo daugikliu – auksinės valandos daugiklis jam nematomas
      return r;
    };
  }
  /* Žema saulė lauke: šešėlių kamera apima visą sklypą (P priglaudžia ją prie namo – dideliame sklype ilgi medžių / tvoros šešėliai
   * kraštuose dingtų). Kvadratas ne didesnis kaip ±45 m (2048 žemėlapis – ~4 cm tekselis, PCFSoft kraštai minkšti). */
  { const fs0 = P._fitSun; if (typeof fs0 === 'function') P._fitSun = function () {
    const r = fs0.apply(this, arguments);
    const gk = goldK(this), s = this.p && this.p.site, sun = this.sun;
    if (!(gk > 0.05 && s && sun && sun.shadow) || (this._gv && this._gv.k > 0.5)) return r;
    const M = (v) => v / 100;
    const cx = M(s.x + s.w / 2), cz = M(s.y + s.d / 2), half = Math.hypot(M(s.w), M(s.d)) / 2 + 3;
    const sc = sun.shadow.camera, b = this._bbox();
    const hx = M((b.x0 + b.x1) / 2), hz = M((b.y0 + b.y1) / 2);
    const RR = Math.min(45, Math.max(sc.right, half + Math.hypot(cx - hx, cz - hz)));
    if (RR <= sc.right + 0.01) return r;
    sc.left = -RR; sc.right = RR; sc.top = RR; sc.bottom = -RR; sc.far = Math.max(sc.far, RR * 4); sc.updateProjectionMatrix();
    sun.shadow.needsUpdate = true;
    return r;
  }; }
  /* Nuotraukos „Auksinė valanda“ (P bestHour('golden')): P renkasi saulę ~40° nuo kameros nugaros – ilgi šešėliai krenta už namo ir nesimato.
   * Čia – saulė iš šono (~75° nuo kameros nugaros): šešėliai driekiasi per veją skersai kadro, fasadas vis tiek apšviestas. */
  { const bh0 = P.bestHour; if (typeof bh0 === 'function') P.bestHour = function (kind, month) {
    if (kind !== 'golden' || N.GL_GOLD_OFF || !this.cam || !this.sunVector) return bh0.apply(this, arguments);
    const c = this.cam.position, t = this.mode === 'walk' ? c.clone().add(new T.Vector3(0, 0, -1).applyQuaternion(this.cam.quaternion)) : this.orbit.target;
    const back = new T.Vector2(c.x - t.x, c.z - t.z); if (back.lengthSq() < 1e-6) back.set(0, 1); back.normalize();
    let best = null;
    for (let h = 4; h <= 23.5; h += 0.25) {
      const sv = this.sunVector(h, month); if (!(sv.alt > 5 && sv.alt < 16)) continue;
      const sh = new T.Vector2(sv.v.x, sv.v.z).normalize(), ang = Math.acos(N.clamp(sh.dot(back), -1, 1));
      const sc = Math.cos(Math.abs(ang - 75 * Math.PI / 180)) - Math.abs(sv.alt - 10) * 0.01;
      if (!best || sc > best.s) best = { s: sc, h };
    }
    return best ? best.h : bh0.apply(this, arguments);
  }; }
  const sd0 = P.setDaylight;
  P.setDaylight = function () { const r = sd0.apply(this, arguments); try { applySky(this); if (!GVA || !(this._gv && this._gv.base)) lightMods(this); } catch (e) { console.error('GRAFIKA-L orai', e); } return r; };
  // be GV: P _applyLight vienas (be setDaylight) daugiklių nepritaiko – GV yra visuose rinkiniuose
  const lv0 = P._applyLevel;
  if (lv0) P._applyLevel = function () { const r = lv0.apply(this, arguments); try { const f = this.scene && this.scene.fog, o = OVC[wx(this).sky] || 0; if (f && f.isFogExp2 && o > 0) f.density *= 1 + 1.6 * o; } catch (e) { /* */ } return r; };
  function view() { return N.App && N.App.v3; }
  function set(o) {
    const v = view(); if (!v) return null;
    const w = Object.assign(wx(v), o || {});
    try { localStorage.setItem(KEY, JSON.stringify({ sky: w.sky, snow: !!w.snow })); } catch (e) { /* */ }
    v.setDaylight(Object.assign({}, v.daylight || {}));
    (N.GL.weatherHooks || []).forEach((f) => { try { f(v, w); } catch (e) { console.error('GRAFIKA-L orai', e); } });
    v.dirty = true;
    return w;
  }
  /** Saulėlydis: valanda, kai saulė ~4° virš horizonto (vakare) šį mėnesį. */
  function sunset() {
    const v = view(); if (!v || !N.solarPos) return null;
    const d = v.daylight || {}, m = d.month || 6;
    let best = 20, bd = 1e9;
    for (let h = 14; h <= 23.5; h += 0.05) { const a = N.solarPos(h, m).alt; if (Math.abs(a - 4) < bd && a > 0) { bd = Math.abs(a - 4); best = h; } }
    v.setDaylight({ hour: best, month: m });
    return best;
  }
  /* ---------- krituliai: lietaus brūkšniai / snaigės aplink kamerą (1 piešimo kvietimas, judėjimas šeideryje), Žema – nėra ---------- */
  const PU = { uT: { value: 0 }, uCam: { value: new T.Vector3() }, uBox: { value: new T.Vector3(34, 16, 34) }, uSnowP: { value: 0 }, uCol: { value: new T.Color(0.75, 0.8, 0.86) }, uOp: { value: 0.35 } };
  function precipMesh(n) {
    const pos = new Float32Array(n * 2 * 3), seed = new Float32Array(n * 2 * 3), end = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const a = Math.random(), b = Math.random(), c = Math.random(); for (let k = 0; k < 2; k++) { seed.set([a, b, c], (i * 2 + k) * 3); end[i * 2 + k] = k; } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new T.BufferAttribute(seed, 3)); g.setAttribute('aEnd', new T.BufferAttribute(end, 1));
    g.boundingSphere = new T.Sphere(new T.Vector3(), 1e6);
    const m = new T.ShaderMaterial({
      uniforms: PU, transparent: true, depthWrite: false,
      vertexShader: `uniform float uT; uniform vec3 uCam; uniform vec3 uBox; uniform float uSnowP; attribute vec3 aSeed; attribute float aEnd; varying float vA;
        void main(){
          float sp = mix(9.0, 1.1, uSnowP), H = uBox.y;
          vec3 p; p.x = uCam.x + (fract(aSeed.x - uCam.x / uBox.x) - 0.5) * uBox.x; p.z = uCam.z + (fract(aSeed.z - uCam.z / uBox.z) - 0.5) * uBox.z;
          p.y = uCam.y - 4.0 + H - fract(aSeed.y + uT * sp / H) * H;
          p.x += uSnowP * sin(uT * 0.8 + aSeed.z * 30.0) * 0.4 + (1.0 - uSnowP) * 0.12 * (p.y - uCam.y) * 0.1;
          p.z += uSnowP * cos(uT * 0.6 + aSeed.x * 30.0) * 0.4;
          p.y -= aEnd * mix(0.55, 0.035, uSnowP); p.x += aEnd * mix(0.05, 0.03, uSnowP);
          vA = 1.0 - smoothstep(6.0, 17.0, length(p.xz - uCam.xz));
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: 'uniform vec3 uCol; uniform float uOp; varying float vA; void main(){ gl_FragColor = vec4(uCol, uOp * vA); }',
    });
    const L = new T.LineSegments(g, m); L.frustumCulled = false; L.raycast = () => {}; L.renderOrder = 6;
    Object.assign(L.userData, { stage: 'ground', part: 'gl-precip', glL: 1, noPick: true });
    return L;
  }
  /* ---------- langai iš vidaus: lašai (lietus) / šerkšnas (žiema) ---------- */
  let WT = {};
  function winTex(kind) {
    if (WT[kind]) return WT[kind];
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
    if (kind === 'rain') {
      for (let i = 0; i < 260; i++) { const x = Math.random() * 256, y = Math.random() * 256, r = 1.2 + Math.random() * 3.2; const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.85)'); gr.addColorStop(0.6, 'rgba(200,215,230,0.35)'); gr.addColorStop(1, 'rgba(40,50,60,0.5)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); }
      g.strokeStyle = 'rgba(210,225,240,0.35)'; for (let i = 0; i < 18; i++) { const x = Math.random() * 256; g.lineWidth = 1 + Math.random() * 1.5; g.beginPath(); g.moveTo(x, Math.random() * 120); let y = 0, xx = x; for (let k = 0; k < 12; k++) { xx += (Math.random() - 0.5) * 4; y += 12; g.lineTo(xx, y + 60); } g.stroke(); }
    } else {
      for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const e = Math.min(x, y, 255 - x, 255 - y) / 128, n = Math.random(); const a = Math.max(0, (1 - e * 2.2)) * (0.55 + 0.45 * n) + (n > 0.985 ? 0.4 : 0); if (a > 0.01) { g.fillStyle = `rgba(235,242,250,${Math.min(0.9, a)})`; g.fillRect(x, y, 1, 1); } }
      g.strokeStyle = 'rgba(245,250,255,0.55)'; for (let i = 0; i < 40; i++) { const cx = Math.random() < 0.5 ? Math.random() * 40 : 216 + Math.random() * 40, cy = Math.random() * 256; for (let k = 0; k < 6; k++) { const a = k * 1.047 + Math.random() * 0.3, L = 6 + Math.random() * 16; g.lineWidth = 0.8; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L); g.stroke(); } }
    }
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping;
    return (WT[kind] = t);
  }
  const WU = { uT: { value: 0 } };
  function winMesh(view, kind) {
    const W = N.GL.lamps && N.GL.lamps.windows ? N.GL.lamps.windows(view) : []; if (!W.length) return null;
    const pos = [], uv = [], idx = [], M = (c) => c / 100;
    W.forEach((w) => {
      const off = -3, cx = w.x + w.n[0] * off, cy = w.y + w.n[1] * off, y0 = w.fy + M(w.sill), y1 = y0 + M(w.h), hw = w.w / 2 - 4, o = pos.length / 3, s2 = w.w / 120;
      [[-hw, y0, 0, 0], [hw, y0, s2, 0], [hw, y1, s2, w.h / 120], [-hw, y1, 0, w.h / 120]].forEach(([d, yy, uu, vv]) => { pos.push(M(cx + w.u[0] * d), yy, M(cy + w.u[1] * d)); uv.push(uu + (w.x % 7) * 0.13, vv); });
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere();
    const m = new T.MeshBasicMaterial({ map: winTex(kind), transparent: true, depthWrite: false, side: T.DoubleSide, opacity: kind === 'rain' ? 0.75 : 0.85 });
    if (kind === 'rain') { m.onBeforeCompile = (sh) => { sh.uniforms.uT = WU.uT; sh.fragmentShader = 'uniform float uT;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\n vec4 sampledDiffuseColor = texture2D(map, vMapUv + vec2(0.0, uT * 0.04)) * 0.6 + texture2D(map, vMapUv * 1.7 + vec2(0.31, uT * 0.11)) * 0.5; diffuseColor *= sampledDiffuseColor;\n#endif'); }; m.customProgramCacheKey = () => 'gl-win-rain'; }
    const mesh = new T.Mesh(g, m); mesh.renderOrder = 7; mesh.raycast = () => {};
    Object.assign(mesh.userData, { stage: 'ground', part: 'gl-win-wx', glL: 1, noPick: true });
    return mesh;
  }
  /* ---------- sniegas: stogai (P namas + kaimynai) ir žemė už vejos – du iš anksto sujungti tinklai (2 kvietimai visuose lygiuose) ---------- */
  const SNM = {};
  function snowMat(kind) {
    if (SNM[kind]) return SNM[kind];
    const m = new T.MeshLambertMaterial({ color: '#ffffff', emissive: new T.Color('#8f99a8'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }); // emisija – sniegas šviesus ir apsiniaukus
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = 'varying vec3 vSw; varying float vSn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSw = (modelMatrix * vec4(transformed, 1.0)).xyz; vSn = normalize(mat3(modelMatrix) * objectNormal).y;');
      sh.fragmentShader = 'varying vec3 vSw; varying float vSn;\n float sh2(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }\n float sn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(sh2(i), sh2(i + vec2(1, 0)), f.x), mix(sh2(i + vec2(0, 1)), sh2(i + vec2(1, 1)), f.x), f.y); }\n'
        + sh.fragmentShader.replace('#include <opaque_fragment>', kind === 'roof'
          ? 'float thin = smoothstep(0.64, 0.86, sn2(vSw.xz * 0.9) * 0.7 + sn2(vSw.xz * 3.1) * 0.3); float row = step(0.2, fract(vSw.y * 4.4)); float cv = smoothstep(0.28, 0.5, vSn) * mix(1.0, 0.3 + 0.7 * row, thin * 0.85); gl_FragColor = vec4(outgoingLight * (0.93 + 0.1 * sn2(vSw.xz * 7.0)), cv);'
          : kind === 'path' ? 'float fl0 = step(0.985, vSn); float cv = mix(0.97, smoothstep(0.55, 0.75, sn2(vSw.xz * 0.9) * 0.6 + sn2(vSw.xz * 4.0) * 0.4) * 0.75, fl0) * smoothstep(0.5, 0.7, vSn); gl_FragColor = vec4(outgoingLight, cv);'
          : kind === 'hard' ? 'float cv = (0.82 + 0.18 * sn2(vSw.xz * 2.3)) * smoothstep(0.55, 0.8, vSn); gl_FragColor = vec4(outgoingLight * (0.95 + 0.07 * sn2(vSw.xz * 9.0)), cv);'
          : 'float cv = smoothstep(0.2, 0.42, sn2(vSw.xz * 0.35) * 0.55 + sn2(vSw.xz * 1.6) * 0.3 + sn2(vSw.xz * 6.0) * 0.15 + 0.22) * smoothstep(0.5, 0.8, vSn); gl_FragColor = vec4(outgoingLight, cv * 0.97);');
    };
    m.customProgramCacheKey = () => 'gl-snow-' + kind;
    m.userData.cached = true;
    return (SNM[kind] = m);
  }
  function bakeSnow(view, kind) {
    const src = []; view.root.updateMatrixWorld(true);
    view.root.children.forEach((top) => {
      const u = top.userData || {};
      const isRoof = kind === 'roof' && (u.part === 'roof' || u.part === 'exproof' || u.glRoof);
      const isGround = kind === 'ground' && (u.part === 'terrain' || u.part === 'env-horizon');
      const isPath = kind === 'path' && u.part === 'env-path';
      // kietos dangos ir sklypo daiktai: terasa, laiptai, trinkelės, tvorų / sienelių viršūs, šaligatviai (ne vanduo, ne stiklas)
      const isHard = kind === 'hard' && !u.glL && !u.glRoof && ['ground', 'landscape', 'prep', 'found'].includes(u.stage) && !['terrain', 'env-horizon', 'env-path', 'tufts', 'contours', 'prep', 'pad'].includes(u.part) && !/^det-lamp/.test(u.part || '');
      if (!isRoof && !isGround && !isPath && !isHard) return;
      top.traverse((o) => {
        if (!(o.isMesh && o.geometry && o.geometry.attributes.position && o.visible !== false)) return;
        const mt = Array.isArray(o.material) ? o.material[0] : o.material;
        if (mt && ((mt.userData && mt.userData.skWater) || mt.transparent)) return;
        if (o.isInstancedMesh && (o.count < 1 || o.count > 60)) return;
        src.push(o);
      });
    });
    const pos = [], nor = [], a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3(), n = new T.Vector3();
    const minY = kind === 'roof' ? 0.25 : 0.5, lift = kind === 'roof' ? 0.03 : 0.012;
    const eaves = [];
    const tri = (o, M) => {
      const g = o.geometry, P0 = g.attributes.position, I = g.index, cnt = I ? I.count : P0.count;
      for (let i = 0; i + 2 < cnt; i += 3) {
        const ia = I ? I.getX(i) : i, ib = I ? I.getX(i + 1) : i + 1, ic = I ? I.getX(i + 2) : i + 2;
        a.fromBufferAttribute(P0, ia).applyMatrix4(M); b.fromBufferAttribute(P0, ib).applyMatrix4(M); c.fromBufferAttribute(P0, ic).applyMatrix4(M);
        n.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a)); const L = n.length(); if (L < 1e-8) continue; n.divideScalar(L);
        if (n.y < 0) n.negate();
        if (n.y < minY) continue;
        [a, b, c].forEach((v) => { pos.push(v.x + n.x * lift, v.y + n.y * lift, v.z + n.z * lift); nor.push(n.x, n.y, n.z); });
        if (kind === 'roof' || kind === 'path') eaves.push([a.clone(), b.clone(), c.clone()]);
      }
    };
    src.forEach((o) => {
      if (o.isInstancedMesh) { const im = new T.Matrix4(), M = new T.Matrix4(); for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, im); M.multiplyMatrices(o.matrixWorld, im); tri(o, M); } }
      else tri(o, o.matrixWorld);
    });
    // stogų kraštai (karnizas – sniego volas, varvekliai): kraštinės, priklausančios tik vienam trikampiui, beveik horizontalios, žemiau trikampio centro
    if (kind === 'roof' && eaves.length) {
      const key = (v) => Math.round(v.x * 50) + ',' + Math.round(v.y * 50) + ',' + Math.round(v.z * 50), ek = (p1, p2) => { const k1 = key(p1), k2 = key(p2); return k1 < k2 ? k1 + '|' + k2 : k2 + '|' + k1; };
      const cntE = new Map(); eaves.forEach((t) => [[0, 1], [1, 2], [2, 0]].forEach(([i, j]) => { const k = ek(t[i], t[j]); cntE.set(k, (cntE.get(k) || 0) + 1); }));
      const ed = [];
      eaves.forEach((t) => {
        const cy = (t[0].y + t[1].y + t[2].y) / 3, cx = (t[0].x + t[1].x + t[2].x) / 3, cz = (t[0].z + t[1].z + t[2].z) / 3;
        [[0, 1], [1, 2], [2, 0]].forEach(([i, j]) => {
          const p1 = t[i], p2 = t[j]; if (cntE.get(ek(p1, p2)) !== 1) return;
          const L = Math.hypot(p2.x - p1.x, p2.z - p1.z); if (L < 0.3 || Math.abs(p2.y - p1.y) > 0.04 * L + 0.02) return;
          const my = (p1.y + p2.y) / 2; if (my > cy - 0.05) return;
          let ox = (p1.x + p2.x) / 2 - cx, oz = (p1.z + p2.z) / 2 - cz; const ol = Math.hypot(ox, oz) || 1; ox /= ol; oz /= ol;
          ed.push([p1, p2, ox, oz]);
          // sniego volas: viršus + išorinis šonas (apvalinta)
          const q = (A, B, Cc, D, nx, ny, nz) => { [A, B, Cc, A, Cc, D].forEach((v) => { pos.push(v[0], v[1], v[2]); nor.push(nx, ny, nz); }); };
          const P = (v, out, up) => [v.x + ox * out, v.y + up, v.z + oz * out];
          q(P(p1, -0.12, 0.07), P(p2, -0.12, 0.07), P(p2, 0.04, 0.08), P(p1, 0.04, 0.08), ox * 0.3, 0.95, oz * 0.3);
          q(P(p1, 0.04, 0.08), P(p2, 0.04, 0.08), P(p2, 0.07, 0.0), P(p1, 0.07, 0.0), ox * 0.8, 0.6, oz * 0.8);
        });
      });
      bakeSnow.eaves = ed;
    }
    // nuvalytas takas: pusnys palei šonus (išorinės tako kraštinės → apvalintas sniego volas ~25 cm aukščio, ~45 cm pločio)
    if (kind === 'path' && eaves.length) {
      const key = (v) => Math.round(v.x * 50) + ',' + Math.round(v.z * 50), ek = (p1, p2) => { const k1 = key(p1), k2 = key(p2); return k1 < k2 ? k1 + '|' + k2 : k2 + '|' + k1; };
      const cntE = new Map(); eaves.forEach((t) => [[0, 1], [1, 2], [2, 0]].forEach(([i, j]) => { const k = ek(t[i], t[j]); cntE.set(k, (cntE.get(k) || 0) + 1); }));
      const rr = (() => { let a = 29; return () => (a = (a * 16807) % 2147483647) / 2147483647; })();
      const sgn = (px, pz, a1, b1) => (px - b1.x) * (a1.z - b1.z) - (a1.x - b1.x) * (pz - b1.z);
      const inPath = (px, pz) => eaves.some((t) => { const d1 = sgn(px, pz, t[0], t[1]), d2 = sgn(px, pz, t[1], t[2]), d3 = sgn(px, pz, t[2], t[0]); return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)); });
      eaves.forEach((t) => {
        const cx = (t[0].x + t[1].x + t[2].x) / 3, cz = (t[0].z + t[1].z + t[2].z) / 3;
        [[0, 1], [1, 2], [2, 0]].forEach(([i, j]) => {
          const p1 = t[i], p2 = t[j]; if (cntE.get(ek(p1, p2)) !== 1) return;
          const L = Math.hypot(p2.x - p1.x, p2.z - p1.z); if (L < 0.2) return;
          // išorinė normalė statmenai kraštinei (į priešingą pusę nuo trikampio centro)
          let ox = -(p2.z - p1.z) / L, oz = (p2.x - p1.x) / L; const mx = (p1.x + p2.x) / 2, mz = (p1.z + p2.z) / 2; if ((mx - cx) * ox + (mz - cz) * oz < 0) { ox = -ox; oz = -oz; }
          if (inPath(mx + ox * 0.08, mz + oz * 0.08)) return; // tarpinė atkarpų siūlė – ne kraštas
          const h1 = 0.18 + rr() * 0.12, h2 = 0.18 + rr() * 0.12;
          const P = (v, out, up) => [v.x + ox * out, v.y + up, v.z + oz * out];
          const q = (A, B, C, D, nx, ny, nz) => { [A, B, C, A, C, D].forEach((v) => { pos.push(v[0], v[1], v[2]); nor.push(nx, ny, nz); }); };
          q(P(p1, 0.0, 0.03), P(p2, 0.0, 0.03), P(p2, 0.12, h2), P(p1, 0.12, h1), -ox * 0.7, 0.7, -oz * 0.7); // vidinis šlaitas
          q(P(p1, 0.12, h1), P(p2, 0.12, h2), P(p2, 0.3, h2 * 0.85), P(p1, 0.3, h1 * 0.85), ox * 0.25, 1, oz * 0.25); // viršus (šiek tiek pasviręs – pilnas sniegas)
          q(P(p1, 0.3, h1 * 0.85), P(p2, 0.3, h2 * 0.85), P(p2, 0.48, 0.0), P(p1, 0.48, 0.0), ox * 0.6, 0.8, oz * 0.6); // išorinis šlaitas
        });
      });
    }
    if (!pos.length) return null;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.computeBoundingSphere();
    const m = new T.Mesh(g, snowMat(kind)); m.receiveShadow = kind === 'roof'; m.castShadow = false; m.renderOrder = 2; m.raycast = () => {};
    Object.assign(m.userData, { stage: 'ground', part: 'gl-snow', glL: 1, noPick: true });
    return m;
  }
  /** Varvekliai po stogų kraštais (vienas InstancedMesh; Vid. / Aukšta). */
  let ICE = null;
  function icicles(view, eaves) {
    if (!eaves || !eaves.length || view.gfxLevel === 'low') return null;
    const pts = [], r = (() => { let a = 17; return () => (a = (a * 16807) % 2147483647) / 2147483647; })();
    eaves.forEach(([p1, p2, ox, oz]) => {
      const L = Math.hypot(p2.x - p1.x, p2.z - p1.z);
      for (let d = 0.15 + r() * 0.3; d < L - 0.1 && pts.length < 900; d += 0.18 + r() * 0.55) {
        const f = d / L, len = r() < 0.15 ? 0.25 + r() * 0.3 : 0.05 + r() * 0.16;
        pts.push([p1.x + (p2.x - p1.x) * f + ox * 0.05, p1.y + (p2.y - p1.y) * f - 0.02, p1.z + (p2.z - p1.z) * f + oz * 0.05, len, 0.6 + r() * 0.8]);
      }
    });
    if (!pts.length) return null;
    const g = new T.ConeGeometry(0.022, 1, 6, 1, true); g.rotateX(Math.PI); g.translate(0, -0.5, 0);
    ICE = ICE || Object.assign(new T.MeshStandardMaterial({ color: '#e4f1fb', roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.82, envMapIntensity: 1.8, emissive: new T.Color('#3a4450') }), { userData: { cached: true } });
    const im = new T.InstancedMesh(g, ICE, pts.length), m4 = new T.Matrix4();
    pts.forEach(([x, y, z, len, w], i) => { m4.makeScale(w, len, w); m4.setPosition(x, y, z); im.setMatrixAt(i, m4); });
    im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; im.castShadow = false; im.raycast = () => {};
    Object.assign(im.userData, { stage: 'ground', part: 'gl-snow', glL: 1, noPick: true });
    return im;
  }
  function clearWx(view) { (view._glWxM || []).forEach((o) => { view.root.remove(o); o.geometry.dispose(); if (o.material && !o.material.userData.cached) o.material.dispose(); }); view._glWxM = []; }
  function buildWx(view) {
    clearWx(view);
    const w = wx(view), low = view.gfxLevel === 'low', rain = w.sky === 'lietus' && !N.GL_ORAI_OFF, snow = !!w.snow && !N.GL_ORAI_OFF;
    const add = (o) => { if (o) { view.root.add(o); view._glWxM.push(o); } };
    if (!low && (rain || snow)) add(precipMesh(view.gfxLevel === 'high' ? 5000 : 2500));
    PU.uSnowP.value = snow && !rain ? 1 : 0; PU.uOp.value = snow && !rain ? 0.9 : 0.5; PU.uCol.value.set(snow && !rain ? '#ffffff' : '#b9c3cf');
    if (!low && rain) add(winMesh(view, 'rain')); else if (!low && snow) add(winMesh(view, 'frost'));
    // šlapumas: veja, dangos (balos), gatvė
    const wet = rain ? 1 : 0;
    if (N.GL.grass && N.GL.grass.UNI) N.GL.grass.UNI.uWet.value = wet;
    if (N.GL.dangos && N.GL.dangos.U && N.GL.dangos.U.uWet.value !== wet) { N.GL.dangos.U.uWet.value = wet; try { N.GL.dangos.build(view); } catch (e) { /* */ } }
    // žiema: stogai ir žemė (iškepti), veja balta su pralopymais, tanki žolė paslepiama, medžiai – žiema + sniegas ant viršutinių kortelių
    view._glSnow = snow;
    view.root.children.forEach((o) => { if (o.userData && o.userData.part === 'tufts') { if (snow) { if (o.userData.glSnowL == null) { o.userData.glSnowL = o.layers.mask; o.layers.set(30); } } else if (o.userData.glSnowL != null) { o.layers.mask = o.userData.glSnowL; delete o.userData.glSnowL; } } }); // kuokštai po sniegu
    if (snow) { bakeSnow.eaves = null; add(bakeSnow(view, 'roof')); add(icicles(view, bakeSnow.eaves)); add(bakeSnow(view, 'ground')); add(bakeSnow(view, 'hard')); add(bakeSnow(view, 'path')); }
    if (N.GL.grass && N.GL.grass.UNI) N.GL.grass.UNI.uSnow.value = snow ? 1 : 0;
    if (N.GL.trees && N.GL.trees.SUN) N.GL.trees.SUN.uSnow.value = snow ? 1 : 0;
    if (snow && N.GL.trees && N.GL.trees.season) N.GL.trees.season('winter'); else if (view._glWasSnow && N.GL.season) N.GL.season(view);
    view._glWasSnow = snow;
    view._glWxInfo = { rain, snow, meshes: view._glWxM.length };
  }
  { const rb0 = P.rebuild; P.rebuild = function (...a) { const r = rb0.apply(this, a); try { this._glWxM = []; buildWx(this); } catch (e) { console.error('GRAFIKA-L krituliai', e); } return r; }; }
  { const lv1 = P._applyLevel; if (lv1) P._applyLevel = function () { const r = lv1.apply(this, arguments); try { if (this.root) buildWx(this); } catch (e) { /* */ } return r; }; }
  N.GL = N.GL || { hooks: [] };
  N.GL.hooks = N.GL.hooks || [];
  N.GL.hooks.push((view, now) => {
    PU.uT.value = now / 1000; WU.uT.value = now / 1000; PU.uCam.value.copy(view.cam.position);
    const nt = view.ls ? view.ls.night : 0; Object.values(SNM).forEach((m) => m.emissive.setRGB(0.34, 0.36, 0.4).multiplyScalar(1 - 0.85 * nt));
    // lašai ant langų – tik žiūrint iš vidaus; lauke – paslepiami
    const c = view.cam.position, inside = !!view.p && N.levelPolys && (view.p.levels || []).some((l) => (N.levelPolys(view.p, l.idx) || []).some((pts) => N.G.inPoly([c.x * 100, c.z * 100], pts)));
    (view._glWxM || []).forEach((o) => { if (o.userData.part === 'gl-win-wx') o.visible = inside; else if (o.userData.part === 'gl-precip') o.visible = !inside; }); // viduje – tik lašai ant langų
  });
  N.GL.weatherHooks = N.GL.weatherHooks || [];
  N.GL.weatherHooks.push((v) => buildWx(v));
  N.GL.weather = {
    set, sunset, get: () => { const v = view(); return v ? Object.assign({}, wx(v)) : load(); },
    OPTIONS: { sky: [['giedra', 'Giedra'], ['debesuota', 'Apsiniaukę'], ['lietus', 'Lietus']], snow: 'Sniegas (žiema)', sunset: 'Saulėlydis' },
    ovc: (v) => OVC[wx(v).sky] || 0, wx,
  };
  // APLINKA (i-sklypas*): žiemos režimas – kai GRAFIKA-L orai su sniegu (sniego kepurės ant sklypo daiktų, ledas tvenkinyje)
  try { if (N.SkDaiktai && Array.isArray(N.SkDaiktai.WINTER_FLAGS)) N.SkDaiktai.WINTER_FLAGS.push((v) => !!(v && wx(v).snow)); } catch (e) { /* APLINKA nėra */ }
  // APDAILA (apdaila-3d5.js) skaito N.GL.weather.type / intensity / rain / wet / snow: laukai skaičiuojami iš dabartinės būsenos
  { const cur = () => { const v = view(); return v ? wx(v) : load(); };
    Object.defineProperties(N.GL.weather, {
      type: { get: () => { const w = cur(); return w.snow ? 'snow' : w.sky === 'lietus' ? 'rain' : 'clear'; } },
      intensity: { get: () => { const w = cur(); return w.snow || w.sky === 'lietus' ? 1 : 0; } },
      rain: { get: () => (cur().sky === 'lietus' ? 1 : 0) },
      wet: { get: () => (cur().sky === 'lietus' ? 1 : 0) },
      snow: { get: () => (cur().snow ? 1 : 0) },
    }); }
})();
