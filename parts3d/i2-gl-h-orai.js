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
  /** Po setDaylight: saulė, dangus, migla. */
  function applySky(view) {
    const w = wx(view), o = N.GL_ORAI_OFF ? 0 : OVC[w.sky] || 0;
    const u = view.sky && view.sky.material && view.sky.material.uniforms;
    if (u && u.uOvc) { u.uOvc.value = o; if (u.clouds) u.clouds.value = Math.max(u.clouds.value, 0.35 + 0.6 * o); }
    if (view.sun && o > 0) view.sun.intensity *= 1 - 0.8 * o;
    const f = view.scene && view.scene.fog;
    if (f && o > 0) { f.color.lerp(GREY.clone().multiplyScalar(view.ls ? 1 - 0.85 * view.ls.night : 1), 0.6 * o); if (f.isFogExp2) f.density *= 1 + 1.6 * o; else { f.near *= 1 - 0.4 * o; f.far *= 1 - 0.45 * o; } if (view.scene.background && view.scene.background.isColor) view.scene.background.copy(f.color); }
    view.dirty = true;
  }
  /** Po _applyLight: išsklaidyta šviesa (hemisfera) stipresnė ir pilkesnė. */
  function applyAmb(view) {
    const w = wx(view), o = N.GL_ORAI_OFF ? 0 : OVC[w.sky] || 0;
    if (view.hemi && o > 0) { view.hemi.intensity *= 1 + 0.75 * o; view.hemi.color.lerp(GREY, 0.5 * o); view.hemi.groundColor.lerp(new T.Color('#6e6a62'), 0.3 * o); }
  }
  const sd0 = P.setDaylight;
  P.setDaylight = function () { const r = sd0.apply(this, arguments); try { applySky(this); } catch (e) { console.error('GRAFIKA-L orai', e); } return r; };
  const al0 = P._applyLight;
  if (al0) P._applyLight = function () { const r = al0.apply(this, arguments); try { applyAmb(this); } catch (e) { console.error('GRAFIKA-L orai', e); } return r; };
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
    const m = new T.MeshLambertMaterial({ color: '#f2f6fb', emissive: new T.Color('#7d8796'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }); // emisija – sniegas šviesus ir apsiniaukus
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = 'varying vec3 vSw; varying float vSn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSw = (modelMatrix * vec4(transformed, 1.0)).xyz; vSn = normalize(mat3(modelMatrix) * objectNormal).y;');
      sh.fragmentShader = 'varying vec3 vSw; varying float vSn;\n float sh2(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }\n float sn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(sh2(i), sh2(i + vec2(1, 0)), f.x), mix(sh2(i + vec2(0, 1)), sh2(i + vec2(1, 1)), f.x), f.y); }\n'
        + sh.fragmentShader.replace('#include <opaque_fragment>', kind === 'roof'
          ? 'float cv = smoothstep(0.28, 0.5, vSn) * (0.82 + 0.18 * sn2(vSw.xz * 3.0)); diffuseColor.a = cv; gl_FragColor = vec4(outgoingLight, cv);'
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
      if (!isRoof && !isGround) return;
      top.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.geometry && o.geometry.attributes.position && o.visible !== false) src.push(o); });
    });
    const pos = [], nor = [], a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3(), n = new T.Vector3();
    const minY = kind === 'roof' ? 0.25 : 0.5, lift = kind === 'roof' ? 0.03 : 0.012;
    src.forEach((o) => {
      const g = o.geometry, P0 = g.attributes.position, I = g.index, cnt = I ? I.count : P0.count, M = o.matrixWorld;
      for (let i = 0; i + 2 < cnt; i += 3) {
        const ia = I ? I.getX(i) : i, ib = I ? I.getX(i + 1) : i + 1, ic = I ? I.getX(i + 2) : i + 2;
        a.fromBufferAttribute(P0, ia).applyMatrix4(M); b.fromBufferAttribute(P0, ib).applyMatrix4(M); c.fromBufferAttribute(P0, ic).applyMatrix4(M);
        n.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a)); const L = n.length(); if (L < 1e-8) continue; n.divideScalar(L);
        if (n.y < 0) n.negate();
        if (n.y < minY) continue;
        [a, b, c].forEach((v) => { pos.push(v.x + n.x * lift, v.y + n.y * lift, v.z + n.z * lift); nor.push(n.x, n.y, n.z); });
      }
    });
    if (!pos.length) return null;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.computeBoundingSphere();
    const m = new T.Mesh(g, snowMat(kind)); m.receiveShadow = kind === 'roof'; m.castShadow = false; m.renderOrder = 2; m.raycast = () => {};
    Object.assign(m.userData, { stage: 'ground', part: 'gl-snow', glL: 1, noPick: true });
    return m;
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
    if (snow) { add(bakeSnow(view, 'roof')); add(bakeSnow(view, 'ground')); }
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
    const nt = view.ls ? view.ls.night : 0; Object.values(SNM).forEach((m) => m.emissive.setRGB(0.21, 0.24, 0.29).multiplyScalar(1 - 0.85 * nt));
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
})();
