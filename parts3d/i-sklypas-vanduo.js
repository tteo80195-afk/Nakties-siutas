/* ================= SKLYPAS: vanduo ir akmuo „GTA lygio“ (agentas L, grafikos kartelė) =================
 * Vandens šeideris: animuotos bangelės (normalės), Frenelio skaidrumas / atspindys, saulės žvilgsniai, vakare švytėjimas;
 * baseino dugnas ir sienos – plytelės su siūlėmis (PBR: spalva + normalė + šiurkštumas iš aukščio drobės), kaustikai (animuoti šviesos raštai) ant dugno;
 * apvado akmuo – PBR (a-core 'stone'); kopėtėlės su lenktu viršumi; kubilo garai (sprite'ai, tik Vid./Aukšta).
 * Laikas – N.GL.hooks (GRAFIKA-L kas-kadro kabliukas); Aukštame lygyje vanduo matomas → kadrai perpiešiami ~15 Hz. Išjungti: N.SKVANDUO_OFF = true. */
(function () {
  const N = window.N = window.N || {}, T = window.THREE;
  if (!N || !T || !N.SkDaiktai || N.SKVANDUO_OFF) return;
  const SK = N.SkDaiktai, { mat, B, CY, lighten } = SK.kit;
  const U = { uT: { value: 0 }, uDay: { value: 1 } }, WM = new Set(), TM = new Set();

  /* ---------- drobės ir žemėlapiai ---------- */
  const cvs = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
  const rnd = (i) => { const x = Math.sin(i * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); };
  /** Normalė ir šiurkštumas iš aukščio drobės (Sobelis) – PBR žemėlapiai be išorinių failų. */
  function maps(h, strength, rough0, roughK) {
    const w = h.width, hh = h.height, d = h.getContext('2d').getImageData(0, 0, w, hh).data, H = (x, y) => d[(((y + hh) % hh) * w + ((x + w) % w)) * 4] / 255;
    const nc = document.createElement('canvas'); nc.width = w; nc.height = hh; const ng = nc.getContext('2d'), nd = ng.createImageData(w, hh);
    const rc = document.createElement('canvas'); rc.width = w; rc.height = hh; const rg = rc.getContext('2d'), rd = rg.createImageData(w, hh);
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
      const dx = (H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x - 1, y) + H(x - 1, y + 1)), dy = (H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x, y - 1) + H(x + 1, y - 1));
      const nx = -dx * strength, ny = -dy * strength, nz = 1, l = Math.hypot(nx, ny, nz), i = (y * w + x) * 4;
      nd.data[i] = (nx / l * 0.5 + 0.5) * 255; nd.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; nd.data[i + 2] = (nz / l * 0.5 + 0.5) * 255; nd.data[i + 3] = 255;
      const r = Math.max(0, Math.min(1, rough0 + (1 - H(x, y)) * roughK)) * 255; rd.data[i] = rd.data[i + 1] = rd.data[i + 2] = r; rd.data[i + 3] = 255;
    }
    ng.putImageData(nd, 0, 0); rg.putImageData(rd, 0, 0);
    const tx = (c, cs) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = cs; t.anisotropy = 8; return t; };
    return { normalMap: tx(nc, T.NoColorSpace), roughnessMap: tx(rc, T.NoColorSpace) };
  }
  let _tile = null;
  /** Plytelės: 4 × 4 plytelės 512 px drobėje (viena plytelė 25 cm), siūlės, atspalvių skirtumai. */
  function tileTex() {
    if (_tile) return _tile;
    const S = 512, n = 4, t = S / n, g1 = (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); };
    const col = cvs(S, S, (g) => { g.fillStyle = '#cfd4d6'; g.fillRect(0, 0, S, S); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = 232 + Math.round((rnd(i * 7 + j * 13) - 0.5) * 16); g.fillStyle = `rgb(${v},${v + 2},${v + 3})`; g.fillRect(i * t + 5, j * t + 5, t - 10, t - 10); const gr = g.createLinearGradient(i * t, j * t, i * t + t, j * t + t); gr.addColorStop(0, 'rgba(255,255,255,0.16)'); gr.addColorStop(1, 'rgba(0,0,0,0.07)'); g.fillStyle = gr; g.fillRect(i * t + 5, j * t + 5, t - 10, t - 10); } });
    const hc = cvs(S, S, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.filter = 'blur(2px)'; g.fillStyle = '#fff'; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) g.fillRect(i * t + 7, j * t + 7, t - 14, t - 14); });
    const map = new T.CanvasTexture(col); map.wrapS = map.wrapT = T.RepeatWrapping; map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
    return (_tile = Object.assign({ map }, maps(hc, 3.2, 0.28, 0.55)));
  }
  let _plank = null;

  /* ---------- vandens medžiaga ---------- */
  const NOISE = `float wH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float wN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wH(i), wH(i + vec2(1.0, 0.0)), f.x), mix(wH(i + vec2(0.0, 1.0)), wH(i + vec2(1.0, 1.0)), f.x), f.y); }`;
  function waterMat(c, tier, depth) {
    const key = 'w|' + c + '|' + (tier || '') + (depth ? '|d' : '');
    if (waterMat.c[key]) return waterMat.c[key];
    const m = new T.MeshStandardMaterial({ color: new T.Color(c), roughness: 0.03, metalness: 0.0, transparent: true, opacity: 0.86, envMapIntensity: depth ? 0.12 : 1.5 });
    m.emissive = new T.Color(c); m.emissiveIntensity = 0.0; m.userData.cached = true; m.userData.skWater = true; if (tier) m.userData.glTier = tier;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uT = U.uT;
      sh.uniforms.uDay = U.uDay;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vWw; varying vec2 vUvD;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vWw = (modelMatrix * vec4(transformed, 1.0)).xyz; vUvD = uv;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n varying vec3 vWw; varying vec2 vUvD; uniform float uT; uniform float uDay;\n' + NOISE)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec2 wp = vWw.xz; float t = uT;
            vec2 o1 = vec2(wN(wp * 2.3 + vec2(t * 0.35, t * 0.21)) - 0.5, wN(wp * 2.3 + vec2(-t * 0.27, t * 0.33) + 7.3) - 0.5);
            vec2 o2 = vec2(wN(wp * 6.1 + vec2(-t * 0.6, t * 0.4) + 3.1) - 0.5, wN(wp * 6.1 + vec2(t * 0.5, -t * 0.55) + 11.7) - 0.5);
            vec2 o3 = vec2(sin(wp.x * 4.0 + t * 1.3 + sin(wp.y * 2.0 + t)), cos(wp.y * 4.4 - t * 1.1 + sin(wp.x * 2.3 - t * 0.8))) * 0.18;
            vec3 pw = vec3((o1.x + o2.x * 0.6 + o3.x) * 0.22, 0.0, (o1.y + o2.y * 0.6 + o3.y) * 0.22);
            normal = normalize(normal + mat3(viewMatrix) * pw); }
          float fr = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 3.0);
          ${depth ? 'float dF = clamp(vUvD.x, 0.0, 1.0); diffuseColor.rgb = mix(diffuseColor.rgb * 1.15, diffuseColor.rgb * 0.26, dF); diffuseColor.a = mix(mix(0.3, 0.9, dF), 0.98, fr);' : 'diffuseColor.a = mix(0.7, 0.97, fr);'}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { vec2 wp2 = vWw.xz; float sp = pow(max(0.0, sin(wp2.x * 37.0 + uT * 2.1 + wN(wp2 * 3.0) * 6.0) * sin(wp2.y * 41.0 - uT * 1.7 + wN(wp2 * 3.7) * 6.0)), 14.0); totalEmissiveRadiance += vec3(sp) * 0.09; }
          ${depth ? 'totalEmissiveRadiance += vec3(0.42, 0.62, 0.9) * pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 5.0) * 0.5 * uDay;' : ''}`);
    };
    m.customProgramCacheKey = () => 'skWater1' + (depth ? 'd' : '');
    waterMat.c[key] = m; WM.add(m);
    return m;
  }
  waterMat.c = {};
  SK.waterMat = waterMat; SK.uT = U.uT;

  /* ---------- plytelių medžiaga su kaustikais ---------- */
  function tileMat(tint, caustic, wl) {
    const key = 't|' + tint + '|' + (caustic ? 1 : 0) + '|' + (wl == null ? '' : wl.toFixed(3));
    if (tileMat.c[key]) return tileMat.c[key];
    const tx = tileTex(), m = new T.MeshStandardMaterial({ color: new T.Color(tint), map: tx.map, normalMap: tx.normalMap, roughnessMap: tx.roughnessMap, roughness: 1, metalness: 0 });
    m.normalScale.set(0.7, 0.7); m.userData.cached = true;
    if (caustic || wl != null) {
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uT = U.uT;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vWc; varying float vLy;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vWc = (modelMatrix * vec4(transformed, 1.0)).xyz; vLy = transformed.y;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n varying vec3 vWc; varying float vLy; uniform float uT;\n' + NOISE + `
          float caus(vec2 p, float t){ float a = wN(p * 1.7 + vec2(t * 0.25, t * 0.18)), b = wN(p * 1.7 * 1.9 - vec2(t * 0.3, -t * 0.22) + 5.0); float v = abs(a - b); return pow(1.0 - clamp(v * 3.2, 0.0, 1.0), 6.0); }`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
            ${caustic ? '{ float cs = caus(vWc.xz * 1.6, uT) + 0.6 * caus(vWc.xz * 2.6 + 9.0, uT * 1.3); totalEmissiveRadiance += vec3(0.55, 0.85, 1.0) * cs * 0.32 * ' + (wl != null ? 'smoothstep(0.02, -0.05, vLy - ' + wl.toFixed(3) + ')' : '1.0') + '; }' : ''}`)
        .replace('#include <map_fragment>', `#include <map_fragment>
            ${wl != null ? '{ float dy = vLy - ' + wl.toFixed(3) + '; float below = smoothstep(0.015, -0.015, dy); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.62, 0.86, 1.0), below * 0.75); float ln = smoothstep(0.014, 0.0, abs(dy + 0.006)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.5, 0.5), ln * 0.6); }' : ''}`);
      };
      m.customProgramCacheKey = () => 'skCaustic1' + (caustic ? 'c' : '') + (wl != null ? 'w' + wl.toFixed(3) : '');
    }
    tileMat.c[key] = m; TM.add(m);
    return m;
  }
  tileMat.c = {};
  SK.tileMat = tileMat; SK.maps = maps;

  /** Akmens PBR iš a-core (stone). */
  SK.stoneMat = (c, id) => { try { return N._matOf ? N._matOf({ tex: 'stone', color: c, id: 'sk-st-' + (id || '') + c }) : mat(c, { roughness: 0.85 }); } catch (e) { return mat(c, { roughness: 0.85 }); } };

  /** Plokštuma (4 viršūnės, išorinė normalė n) su UV metrais / 1 m. */
  function quad(g, m, a, b, c, d, n, uvs) {
    const geo = new T.BufferGeometry(), P = [a, b, c, d];
    geo.setAttribute('position', new T.Float32BufferAttribute(P.flat(), 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uvs || [0, 0, Math.hypot(b[0] - a[0], b[2] - a[2]) + Math.abs(b[1] - a[1]), 0, Math.hypot(c[0] - a[0], c[2] - a[2]) + Math.abs(c[1] - a[1]), Math.hypot(c[0] - b[0], c[2] - b[2]) + Math.abs(c[1] - b[1]), 0, Math.hypot(d[0] - a[0], d[2] - a[2]) + Math.abs(d[1] - a[1])], 2));
    geo.setAttribute('normal', new T.Float32BufferAttribute([...n, ...n, ...n, ...n], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
    const me = new T.Mesh(geo, m); me.receiveShadow = true; g.add(me); return me;
  }
  const wallQ = (g, m, x0, z0, x1, z1, y0, y1, n) => { // vertikali plokštuma tarp (x0,z0)-(x1,z1), UV: ilgis × aukštis (m)
    const L = Math.hypot(x1 - x0, z1 - z0), geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute([x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y1, z0], 3)); geo.setAttribute('uv', new T.Float32BufferAttribute([0, y0, L, y0, L, y1, 0, y1], 2));
    geo.setAttribute('normal', new T.Float32BufferAttribute([...n, ...n, ...n, ...n], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
    const me = new T.Mesh(geo, m); me.receiveShadow = true; g.add(me); return me;
  };
  SK.quad = quad; SK.wallQ = wallQ; SK.cvs = cvs; SK.U = U;
  /** Tuščiaviduris baseino korpusas: išorinės sienos, plytelių dugnas ir vidinės sienos, kopėčios. Grąžina vidinius matmenis. */
  SK.poolBody = function (g, w, d, H, rw, c, clMat) {
    const hw = w / 2, hd = d / 2, ix = hw - rw, iz = hd - rw, y0 = 0.05, yt = H - 0.1, tint = lighten(c, 0.38), tm = tileMat(tint, true), tmW = tileMat(lighten(c, 0.3), false);
    B(g, clMat, -hw, 0, -hd, hw, yt, -iz); B(g, clMat, -hw, 0, iz, hw, yt, hd); B(g, clMat, -hw, 0, -iz, -ix, yt, iz); B(g, clMat, ix, 0, -iz, hw, yt, iz); B(g, clMat, -ix, 0, -iz, ix, y0, iz);
    quad(g, tm, [-ix, y0 + 0.001, iz], [ix, y0 + 0.001, iz], [ix, y0 + 0.001, -iz], [-ix, y0 + 0.001, -iz], [0, 1, 0], [-ix, iz, ix, iz, ix, -iz, -ix, -iz]);
    wallQ(g, tmW, -ix, -iz, ix, -iz, y0, yt, [0, 0, 1]); wallQ(g, tmW, ix, iz, -ix, iz, y0, yt, [0, 0, -1]); wallQ(g, tmW, -ix, iz, -ix, -iz, y0, yt, [1, 0, 0]); wallQ(g, tmW, ix, -iz, ix, iz, y0, yt, [-1, 0, 0]);
    // kontrastinė plytelių juosta prie vandens linijos
    const band = mat(lighten(c, -0.25), { roughness: 0.3 }, 'med'); wallQ(g, band, -ix + 0.001, -iz + 0.002, ix - 0.001, -iz + 0.002, yt - 0.2, yt - 0.1, [0, 0, 1]); wallQ(g, band, ix - 0.001, iz - 0.002, -ix + 0.001, iz - 0.002, yt - 0.2, yt - 0.1, [0, 0, -1]);
    // laipteliai kampe (plytelės) ir chromuotos kopėčios
    const st = (k) => B(g, tmW, ix - 0.9 + k * 0.3 - 0.0, y0, iz - 0.9, ix - 0.0, y0 + 0.12 * (k + 1) * 1.6, iz); for (let k = 0; k < 3; k++) { const s = B(g, tmW, ix - 0.9 + k * 0.3, y0, iz - 1.0, ix, y0 + 0.14 * (k + 1) * 1.7, iz); s.castShadow = true; }
    const ch = mat('#d3d7db', { roughness: 0.18, metalness: 1 }, 'med');
    for (const sz of [-0.28, 0.28]) { const arc = new T.Mesh(new T.TorusGeometry(0.16, 0.017, 8, 14, Math.PI), ch); arc.rotation.set(0, Math.PI / 2, 0); arc.position.set(-ix + 0.05, yt + 0.05, sz); arc.castShadow = true; g.add(arc); CY(g, ch, -ix + 0.05, y0 + 0.4, sz, 0.017, yt - y0 - 0.4 + 0.05, 8); CY(g, ch, -ix + 0.21, y0 + 0.2, sz, 0.017, yt - y0 + 0.05 - 0.2, 8); }
    for (let k = 0; k < 3; k++) { const stp = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 0.56, 8), ch); stp.rotation.x = Math.PI / 2; stp.position.set(-ix + 0.13, y0 + 0.28 + k * 0.12, 0); g.add(stp); }
    return { ix, iz, y0, yt };
  };

  /* ---------- laikas ir animacija ---------- */
  const hook = (view, now) => { U.uT.value = now / 1000; };
  N.GL = N.GL || { hooks: [] }; N.GL.hooks = N.GL.hooks || []; N.GL.hooks.push(hook);
  // jei GL kabliukai nekviečiami (kitoks vaizdo kodas) – laiką stumia mūsų intervalas
  setInterval(() => { const v = N.App && N.App.v3; if (!v || !v.root) return; const tt = performance.now() / 1000; if (Math.abs(U.uT.value - tt) > 3) U.uT.value = tt; const hi = v.gfxLevel === 'high'; if (hi && v._skWater && v._skWater.length && !document.hidden) { const fr = v._skFrustum || (v._skFrustum = new T.Frustum()), mx = new T.Matrix4().multiplyMatrices(v.cam.projectionMatrix, v.cam.matrixWorldInverse); fr.setFromProjectionMatrix(mx); const sp = new T.Sphere(); if (v._skWater.some((o) => { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); sp.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); return fr.intersectsSphere(sp); })) { U.uT.value = tt; v.dirty = true; } } }, 66);
  // naktį vanduo šviečia (povandeniniai šviestuvai)
  { const V = N.View3D && N.View3D.prototype; if (V) { const nm = V._nightMats; if (nm) V._nightMats = function () { const r = nm.apply(this, arguments); const n = this._night || 0; U.uDay.value = 1 - n; WM.forEach((m) => { m.emissiveIntensity = 0.02 + 0.55 * n; }); TM.forEach((m) => { m.emissiveIntensity = 0.0; }); if (SK.NIGHTM) SK.NIGHTM.forEach((m) => { m.opacity = (m.userData.skNight || 0.5) * n; }); return r; };
    const rb = V.rebuild; V.rebuild = function () { const r = rb.apply(this, arguments); try { const list = []; this.root.traverse((o) => { if (o.isMesh && o.material && o.material.userData && o.material.userData.skWater) list.push(o); }); this._skWater = list; buildSteam(this); } catch (e) { console.error('vandens sluoksnis', e); } return r; }; } }

  /* ---------- kubilas: tuščiaviduris, su vandeniu ir apšvietimu ---------- */
  SK.woodMat = (c, id) => { try { return N._matOf ? N._matOf({ tex: 'woodfine', color: c, id: 'sk-wd-' + (id || '') + c }) : mat(c, { roughness: 0.65 }); } catch (e) { return mat(c, { roughness: 0.65 }); } };
  const mk = (geo, m, shadow) => { const o = new T.Mesh(geo, m); o.castShadow = !!shadow; o.receiveShadow = true; return o; };
  const lathe = (g, m, pts, seg) => { const o = mk(new T.LatheGeometry(pts.map((q) => new T.Vector2(q[0], q[1])), seg), m, true); g.add(o); return o; };
  function hotTub(g, w, d, h, c) {
    const v = SK.variantOf ? SK.variantOf('sk-kubilas', c) : [], st = v[3] || 0, c2 = v[2] || '#2b2b2b', wood = SK.woodMat(c, 'kub'), inner = SK.woodMat(lighten(c, 0.18), 'kubi'), metal = mat(c2, { roughness: 0.4, metalness: 0.7 });
    const wm = waterMat('#3f9fc2', 'med'), seg = 48, tub = st === 2, rimM = mat(lighten(c, 0.14), { roughness: 0.5 });
    if (st === 1) { // kvadratinis: dėžė su įgilinimu
      const hw = w / 2, hd = d / 2, t = 0.11, H = 0.9, y0 = 0.12;
      B(g, wood, -hw, 0, -hd, hw, H, -hd + t); B(g, wood, -hw, 0, hd - t, hw, H, hd); B(g, wood, -hw, 0, -hd + t, -hw + t, H, hd - t); B(g, wood, hw - t, 0, -hd + t, hw, H, hd - t); B(g, inner, -hw + t, 0, -hd + t, hw - t, y0, hd - t);
      wallQ(g, inner, -hw + t, -hd + t, hw - t, -hd + t, y0, H, [0, 0, 1]); wallQ(g, inner, hw - t, hd - t, -hw + t, hd - t, y0, H, [0, 0, -1]);
      wallQ(g, inner, -hw + t, hd - t, -hw + t, -hd + t, y0, H, [1, 0, 0]); wallQ(g, inner, hw - t, -hd + t, hw - t, hd - t, y0, H, [-1, 0, 0]);
      B(g, rimM, -hw - 0.02, H, -hd - 0.02, hw + 0.02, H + 0.04, -hd + t + 0.02); B(g, rimM, -hw - 0.02, H, hd - t - 0.02, hw + 0.02, H + 0.04, hd + 0.02);
      B(g, rimM, -hw - 0.02, H, -hd + t, -hw + t + 0.02, H + 0.04, hd - t); B(g, rimM, hw - t - 0.02, H, -hd + t, hw + 0.02, H + 0.04, hd - t);
      const wt = mk(new T.PlaneGeometry(w - 2 * t, d - 2 * t), wm); wt.rotation.x = -Math.PI / 2; wt.position.set(0, H - 0.1, 0); g.add(wt);
      B(g, inner, hw - t - 0.38, y0, -hd + t, hw - t, 0.42, hd - t);
      B(g, mat('#2b2d30', { roughness: 0.6 }, 'med'), -0.3, 0.1, hd, 0.3, 0.6, hd + 0.05); B(g, wood, -0.4, 0, hd + 0.05, 0.4, 0.3, hd + 0.45);
      B(g, mat('#f6f0de', { glow: '#7fd8ff' }, 'high'), -hw + t + 0.1, y0 + 0.01, -hd + t + 0.1, -hw + t + 0.4, y0 + 0.03, -hd + t + 0.4);
    } else { // apvalus (kubilas / ofuro)
      const r = Math.min(w, d) / 2 * (tub ? 0.78 : 1), H = tub ? 0.95 : 0.9, rt = 0.09, y0 = 0.12; // kubilo kraštas ~0,9 m virš žemės
      lathe(g, wood, [[r, 0], [r, H]], seg); lathe(g, inner, [[r - rt, H], [r - rt, y0]], seg);
      const fl = mk(new T.CircleGeometry(r - rt, seg), inner); fl.rotation.x = -Math.PI / 2; fl.position.y = y0; g.add(fl);
      const rim = mk(new T.RingGeometry(r - rt, r + 0.02, seg), rimM); rim.rotation.x = -Math.PI / 2; rim.position.y = H + 0.004; g.add(rim);
      for (let i = 0; i < 3; i++) lathe(g, metal, [[r + 0.012, 0.15 + i * (H - 0.25) / 2], [r + 0.012, 0.18 + i * (H - 0.25) / 2]], seg);
      const wt = mk(new T.CircleGeometry(r - rt, seg), wm); wt.rotation.x = -Math.PI / 2; wt.position.y = H - 0.1; g.add(wt);
      CY(g, inner, 0, y0, 0, r - rt, 0.4, seg, r - rt - 0.14);
      CY(g, mat('#f6f0de', { glow: '#7fd8ff' }, 'high'), 0, y0 + 0.01, 0, 0.18, 0.02, 20);
      if (!tub) { B(g, wood, -0.35, 0, r, 0.35, 0.3, r + 0.4); B(g, mat(c, { roughness: 0.65 }, 'med'), -0.35, 0.3, r, 0.35, 0.32, r + 0.28); B(g, mat('#2b2d30', { roughness: 0.6 }, 'med'), -0.25, 0.5, r - 0.02, 0.25, 0.9, r + 0.03); }
      else { B(g, wood, -0.3, 0, r, 0.3, 0.35, r + 0.35); CY(g, mat('#2b2d30', { roughness: 0.6 }, 'med'), r * 0.5, 0, r * 0.7, 0.1, 0.6, 10); }
    }
  }
  SK.hotTub = hotTub;
  N.FURN_EXT['sk-kubilas'] = SK.FX['sk-kubilas'] = hotTub;

  /* ---------- kubilo garai ---------- */
  let _puff = null;
  const puff = () => _puff || (_puff = (() => { const t = new T.CanvasTexture(cvs(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,0.85)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.32)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); })); t.colorSpace = T.SRGBColorSpace; return t; })());
  function buildSteam(view) {
    const p = view.p; if (!p) return; (view._skSteam || []).forEach((s) => { view.root.remove(s); if (s.material) s.material.dispose(); }); view._skSteam = [];
    (p.items || []).forEach((it) => {
      const def = N.ITEMS[it.cat]; if (!def || (SK.modelOf ? SK.modelOf(def) : def.model) !== 'sk-kubilas' || (it.level || 0) !== 0) return;
      const dm = N.itemDims(it), gy = N.Terrain.ground(p, it.x, it.y) / 100;
      for (let k = 0; k < 12; k++) { const sp = new T.Sprite(new T.SpriteMaterial({ map: puff(), transparent: true, opacity: 0.0, depthWrite: false, color: 0xffffff })); sp.userData = { stage: 'ground', part: 'steam', disposable: true, gl: 'med', k, x: it.x / 100, z: it.y / 100, y0: gy + dm.h / 100, r: dm.w / 200 }; sp.scale.set(0.9, 0.9, 1); sp.position.set(sp.userData.x, sp.userData.y0 + 0.2, sp.userData.z); view.root.add(sp); view._skSteam.push(sp); }
    });
    if (view.gfxLevel) SK.applyTier && SK.applyTier(view);
  }
  const steamStep = (view, now) => {
    const S = view._skSteam; if (!S || !S.length) return; const t = now / 1000, cold = 0.55 + 0.45 * (1 - (view._night || 0) * 0.2);
    S.forEach((sp) => { const u = sp.userData, ph = ((t * 0.14 + u.k / 12) % 1); sp.position.set(u.x + Math.sin(t * 0.6 + u.k * 2) * u.r * 0.4, u.y0 + 0.15 + ph * 1.5, u.z + Math.cos(t * 0.5 + u.k * 3) * u.r * 0.4); const s = 1.0 + ph * 1.6; sp.scale.set(s, s * 1.15, 1); sp.material.opacity = Math.sin(Math.min(1, ph * 1.15) * Math.PI) * 0.95 * cold; });
  };
  N.GL.hooks.push(steamStep);
  setInterval(() => { const v = N.App && N.App.v3; if (v && v._skSteam && v._skSteam.length && !document.hidden) { steamStep(v, performance.now()); if (v.gfxLevel === 'high') v.dirty = true; } }, 100);
})();
