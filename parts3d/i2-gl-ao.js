/* ================= GRAFIKA-L 5: kontaktinis AO (GRAFIKA LAUKAS) =================
 * Atskiras failas (savas IIFE). Minkšti tamsūs „decal“ ant žemės objektų pagrinde – kontaktinis užtamsinimas, kurio SSAO nepagauna
 * (ir „Žema“, kur SSAO išjungtas): juosta aplink namo 1 a. kontūrą (≈ 0,8 m, tamsiausia prie sienos), juostos aplink kaimynų namus,
 * dėmės po medžiais / krūmais ir po automobiliais (naudoja i2-gl-b / i2-gl-d per N.GL.ao). Vienas tinklas kiekvienai rūšiai, be šešėlių
 * žemėlapio, depthWrite=false, polygonOffset. Stiprumas pagal lygį: Žema 0,5, Vidutinė 0,42, Aukšta 0,36 (ten dar veikia SSAO).
 * Išjungti: N.GL_AO_OFF = true. */
(function () {
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D) return;
  const P = N.View3D.prototype, _rebuild = P.rebuild, M = (cm) => cm / 100;
  const ground = (p, x, y) => { try { const g = N.Terrain.ground(p, x, y); return isFinite(g) ? g : -45; } catch (e) { return -45; } };
  const TX = {};
  function tex(kind) {
    if (TX[kind]) return TX[kind];
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d');
    let gr;
    if (kind === 'radial') { gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
    else if (kind === 'box') { for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const dx = Math.max(0, Math.abs(x - 31.5) - 18) / 14, dy = Math.max(0, Math.abs(y - 31.5) - 10) / 22, d = Math.min(1, Math.hypot(dx, dy)); g.fillStyle = `rgba(0,0,0,${(1 - d) * (1 - d)})`; g.fillRect(x, y, 1, 1); } }
    else { gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.35, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
    const t = new T.CanvasTexture(cv); t.wrapS = T.ClampToEdgeWrapping; t.wrapT = T.ClampToEdgeWrapping;
    return (TX[kind] = t);
  }
  const MAT = {}, STR = { low: 0.72, med: 0.66, high: 0.6 };
  function mat(kind) {
    if (MAT[kind]) return MAT[kind];
    const m = new T.MeshBasicMaterial({ color: '#0d1208', map: tex(kind), transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, fog: true });
    m.userData.cached = true; m.userData.glAo = true; m.userData.k = kind === 'radial' ? 1.25 : 1; m.opacity = LASTO * m.userData.k;
    return (MAT[kind] = m);
  }
  let LASTO = 0.66;
  function level(view) { const o = (LASTO = N.GL_AO_OFF ? 0 : STR[view.gfxLevel] != null ? STR[view.gfxLevel] : 0.66); Object.values(MAT).forEach((m) => { m.opacity = o * (m.userData.k || 1); m.visible = o > 0; }); }
  /** Tikras paviršiaus aukštis (m): spindulys žemyn nuo reljefo + 0,8 m į žemės tinklus (reljefas, sklypo paruošimas, dangos); kitaip N.Terrain.ground. */
  const RC = new T.Raycaster(), DN = new T.Vector3(0, -1, 0), O = new T.Vector3();
  let SURF = null;
  function surfY(p, x, y) {
    const g = ground(p, x, y) / 100;
    if (!SURF || !SURF.length) return g;
    O.set(x / 100, g + 0.7, y / 100); RC.set(O, DN); RC.far = 1.5;
    const h = RC.intersectObjects(SURF, false).find((q) => !q.face || q.face.normal.y > 0.3 || q.object.isInstancedMesh); // ne sienų šonai
    return h ? Math.max(g, h.point.y) : g;
  }
  /** Juostos aplink daugiakampius (plano cm): kiekvienai kraštinei – keturkampis nuo sienos (v = 0) į išorę w cm. */
  function strips(p, polys, w, lift) {
    const pos = [], uv = [], idx = [];
    polys.forEach((pts) => {
      if (!pts || pts.length < 3) return;
      let A = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; A += a[0] * b[1] - b[0] * a[1]; }
      const sg = A > 0 ? 1 : -1;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 5) continue;
        const dir = w < 0 ? -1 : 1, aw = Math.abs(w), nx = (dy / L) * sg * dir, ny = (-dx / L) * sg * dir, ex = (dx / L) * aw * 0.5 * dir, ey = (dy / L) * aw * 0.5 * dir; // w < 0 – į vidų // išorinė normalė; galai šiek tiek ištęsti (kampai)
        const q = [[a[0] - ex, a[1] - ey], [b[0] + ex, b[1] + ey], [b[0] + ex + nx * aw, b[1] + ey + ny * aw], [a[0] - ex + nx * aw, a[1] - ey + ny * aw]];
        const o = pos.length / 3;
        q.forEach((c, k) => { pos.push(M(c[0]), surfY(p, c[0], c[1]) + lift / 100, M(c[1])); uv.push(k === 1 || k === 2 ? 1 : 0, k >= 2 ? 0 : 1); });
        idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
      }
    });
    if (!idx.length) return null;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    g.computeBoundingSphere();
    return g;
  }
  /** Instancijų dėmės (medžiai, automobiliai): list – { x, y, z (m), r (m) arba sx, sz, rot }. */
  function spots(kind, list) {
    if (!list.length) return null;
    const g = new T.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2);
    const im = new T.InstancedMesh(g, mat(kind), list.length), m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), sc = new T.Vector3(), ps = new T.Vector3();
    list.forEach((t, i) => { q.setFromAxisAngle(up, t.rot || 0); sc.set(t.sx || t.r, 1, t.sz || t.r); ps.set(t.x, t.y + 0.03, t.z); m4.compose(ps, q, sc); im.setMatrixAt(i, m4); });
    im.instanceMatrix.needsUpdate = true; im.castShadow = false; im.receiveShadow = false; im.frustumCulled = false; im.renderOrder = 1;
    Object.assign(im.userData, { stage: 'ground', part: 'gl-ao', glL: 1, noPick: true }); im.raycast = () => {};
    return im;
  }
  function stripMesh(p, polys, w, lift, view) {
    if (view) { SURF = []; view.root.updateMatrixWorld(true); view.root.traverse((o) => { const u = o.userData || {}; if ((o.isMesh || o.isInstancedMesh) && o.visible && !u.glL && u.part !== 'contours' && u.part !== 'tufts' && u.stage !== 'items' && u.part !== 'item' && o.geometry && o.geometry.attributes.position) SURF.push(o); }); }
    const g = strips(p, polys, w, lift); SURF = null; if (!g) return null;
    const m = new T.Mesh(g, mat('linear')); m.castShadow = m.receiveShadow = false; m.renderOrder = 1; m.raycast = () => {};
    Object.assign(m.userData, { disposable: true, stage: 'ground', part: 'gl-ao', glL: 1, noPick: true });
    return m;
  }
  function build(view) {
    if (view._glAo) { view.root.remove(view._glAo); view._glAo.geometry.dispose(); view._glAo = null; }
    const p = view.p; if (N.GL_AO_OFF || !p || !p.levels || !N.levelPolys || !N.Terrain) return;
    const polys = []; p.levels.forEach((l) => { if (l.idx === 0) N.levelPolys(p, 0).forEach((q) => polys.push(q)); });
    const m = stripMesh(p, polys, 90, 2, view); if (m) { view.root.add(m); view._glAo = m; }
    level(view);
  }
  P.rebuild = function (...a) { const r = _rebuild.apply(this, a); try { this._glAo = null; build(this); } catch (e) { console.error('GRAFIKA-L AO', e); } return r; };
  const al0 = P._applyLevel;
  if (al0) P._applyLevel = function () { const r = al0.apply(this, arguments); try { level(this); } catch (e) { console.error('GRAFIKA-L AO', e); } return r; };
  N.GL = N.GL || { hooks: [] };
  /** Paviršiaus aukščio funkcija (m) kitiems GRAFIKA-L failams: (x, y plano cm) → y (matomas paviršius po spinduliu). */
  function surface(view) {
    const list = []; view.root.updateMatrixWorld(true);
    view.root.traverse((o) => { const u = o.userData || {}; if ((o.isMesh || o.isInstancedMesh) && o.visible && !u.glL && u.part !== 'contours' && u.part !== 'tufts' && u.stage !== 'items' && u.part !== 'item' && o.geometry && o.geometry.attributes.position) list.push(o); });
    return (x, y) => { SURF = list; const r = surfY(view.p, x, y); SURF = null; return r; };
  }
  N.GL.ao = { build, spots, stripMesh, level, mat, surface };
})();
