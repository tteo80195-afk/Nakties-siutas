/* ================= GRAFIKA-L 7: kietų dangų perdanga – siūlių AO, nešvarumai (GRAFIKA LAUKAS) =================
 * Atskiras failas (savas IIFE). Trinkelių / takų / terasų medžiagos – bendros (A / GRAFIKA VIDUS PBR, normal + roughness), jų nekeičiame.
 * Po rebuild virš tų pačių tinklų (ta pati geometrija ir transformacija, savas tinklas) piešiama permatoma tamsinanti perdanga:
 *  – siūlių AO: iš tos pačios spalvų tekstūros – pikselis tamsesnis už vietinį vidurkį (aukštesnis mipmap) → siūlė → tamsinama;
 *  – nešvarumai: pasaulio koordinačių triukšmo dėmės, šiek tiek tamsesnis bendras tonas („per šviesios“);
 *  – kraštai: juosta ~30 cm į vidų nuo aikštelių / takų kontūrų (D.objs paving / path / deck) – nešvaresni kraštai.
 * Taikoma: Aplinkos sklypo dangos (siteobj, zone, env-path, env-gate). Vienas papildomas piešimo kvietimas kiekvienam tinklui.
 * Lygiai: Žema – tik bendras tonas ir kraštai (be siūlių), Vidutinė / Aukšta – viskas. Išjungti: N.GL_DANGOS_OFF = true. */
(function () {
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D) return;
  const P = N.View3D.prototype, _rebuild = P.rebuild;
  const PARTS = new Set(['siteobj', 'zone', 'env-path', 'env-gate']), WETP = new Set(['env-street']); // gatvė – tik lyjant
  const MATS = new Map(), U = { uSeam: { value: 1 }, uWet: { value: 0 }, uT: { value: 0 }, uSkyH: { value: new T.Color(0.8, 0.85, 0.9) }, uSkyT: { value: new T.Color(0.4, 0.55, 0.8) } };
  function overlayMat(src) {
    const key = src.uuid;
    if (MATS.has(key)) return MATS.get(key);
    const m = new T.MeshBasicMaterial({ color: 0x000000, map: src.map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3, fog: true });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = 'varying vec3 vWp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'uniform float uSeam; uniform float uWet; uniform float uT; uniform vec3 uSkyH; uniform vec3 uSkyT; varying vec3 vWp;\n float dh(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }\n float dn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dh(i), dh(i + vec2(1, 0)), f.x), mix(dh(i + vec2(0, 1)), dh(i + vec2(1, 1)), f.x), f.y); }\n'
        + sh.fragmentShader.replace('#include <map_fragment>', `
          float a = 0.1;
          #ifdef USE_MAP
            vec3 tc = texture2D(map, vMapUv).rgb; vec3 tm = texture2D(map, vMapUv, 4.5).rgb;
            float l = dot(tc, vec3(0.3, 0.59, 0.11)), lm = dot(tm, vec3(0.3, 0.59, 0.11));
            a += uSeam * clamp((lm - l) * 5.0, 0.0, 1.0) * 0.55;                 // siūlės
          #endif
          float gn = dn(vWp.xz * 0.9) * 0.6 + dn(vWp.xz * 3.7) * 0.4;
          a += smoothstep(0.55, 0.9, gn) * 0.16;                                     // nešvarumų dėmės
          // lietus: šlapia (tamsiau) + balos su dangaus atspindžiu ir ratilais
          vec3 col = vec3(0.06, 0.055, 0.045);
          if (uWet > 0.0) {
            a += uWet * 0.22;
            float pm = smoothstep(0.62, 0.7, dn(vWp.xz * 0.35 + 3.1) * 0.7 + dn(vWp.xz * 1.3) * 0.3) * uWet;
            vec3 V = normalize(vWp - cameraPosition); float fr = 0.35 + 0.65 * pow(1.0 - abs(V.y), 3.0);
            float rip = 0.5 + 0.5 * sin(length(fract(vWp.xz * 1.7 + floor(uT * 1.3) * 0.37) - 0.5) * 40.0 - uT * 9.0);
            vec3 sky = mix(uSkyH, uSkyT, clamp(-V.y * 1.5, 0.0, 1.0)) * (0.85 + 0.15 * rip);
            col = mix(col, sky, pm); a = mix(a, 0.8 * fr, pm);
          }
          diffuseColor = vec4(col, clamp(a, 0.0, 0.85));`);
    };
    m.customProgramCacheKey = () => 'gl-dangos';
    m.userData.cached = true;
    MATS.set(key, m);
    return m;
  }
  function clear(view) { (view._glDg || []).forEach((o) => { if (o.parent) o.parent.remove(o); if (o.userData.ownGeo && o.geometry) o.geometry.dispose(); }); view._glDg = []; }
  function build(view) {
    clear(view);
    // Žema: perdangų nėra (nei siūlių, nei šlapumo) – kitaip lyjant +6 kvietimai (Kokybė, BAIGTA 33); lauke jos vis tiek buvo slepiamos
    if (N.GL_DANGOS_OFF || !view.p || view.gfxLevel === 'low') return;
    U.uSeam.value = 1;
    const src = [];
    view.root.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.userData && (PARTS.has(o.userData.part) || (U.uWet.value > 0 && WETP.has(o.userData.part))) && !o.userData.glL && o.visible) { const m = Array.isArray(o.material) ? null : o.material; if (m && m.map && m.isMeshStandardMaterial && o.geometry && o.geometry.attributes.uv) src.push(o); } });
    src.forEach((o) => {
      const ov = new T.Mesh(o.geometry, overlayMat(o.material));
      ov.matrixAutoUpdate = false; o.updateMatrixWorld(true); ov.matrix.copy(o.matrixWorld); // root – be transformacijos
      ov.castShadow = ov.receiveShadow = false; ov.renderOrder = 1; ov.raycast = () => {};
      Object.assign(ov.userData, { stage: 'ground', part: 'gl-dangos', glL: 1, noPick: true, sharedGeo: true });
      view.root.add(ov); view._glDg.push(ov);
    });
    // nešvarūs kraštai: juosta į vidų nuo dangų kontūrų
    if (N.GL.ao && N.Core && N.Core.site) {
      let D = null; try { D = N.Core.site.derive(view.p); } catch (e) { D = null; }
      const polys = ((D && D.objs) || []).filter((o) => ['paving', 'deck'].includes(o.kind) && o.geom && o.geom.pts && o.geom.pts.length >= 3).map((o) => o.geom.pts);
      const em = polys.length ? N.GL.ao.stripMesh(view.p, polys, -32, 3.5, view) : null;
      if (em) { em.userData.part = 'gl-dangos'; em.userData.ownGeo = true; view.root.add(em); view._glDg.push(em); }
    }
    view._glDgInfo = { overlays: src.length };
  }
  P.rebuild = function (...a) { const r = _rebuild.apply(this, a); try { this._glDg = []; this._glDgLv = this.gfxLevel; build(this); } catch (e) { console.error('GRAFIKA-L dangos', e); } return r; };
  const al0 = P._applyLevel;
  if (al0) P._applyLevel = function () { const prev = this._glDgLv, r = al0.apply(this, arguments); try { if (this.root && this.p && prev !== this.gfxLevel) { this._glDgLv = this.gfxLevel; build(this); } } catch (e) { /* */ } return r; };
  N.GL = N.GL || { hooks: [] };
  N.GL.hooks = N.GL.hooks || [];
  N.GL.hooks.push((view, now) => { U.uT.value = now / 1000; const su = view.sky && view.sky.material && view.sky.material.uniforms; if (su && su.hor) { U.uSkyH.value.copy(su.hor.value); U.uSkyT.value.copy(su.top.value); } });
  N.GL.dangos = { build, U };
})();
