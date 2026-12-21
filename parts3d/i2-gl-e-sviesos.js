/* ================= GRAFIKA-L 6: sodo šviestuvų šviesa vakare (GRAFIKA LAUKAS) =================
 * Atskiras failas (savas IIFE). Aplinkos sodo šviestuvai (i-sklypas.js „det-lamp“ – stulpeliai su gaubtais) vakare:
 *  – šiltos šviesos dėmė ant žemės / tako po kiekvienu (additive, r ≈ 2,6 m, visi lygiai, 1 piešimo kvietimas);
 *  – Vidutinė / Aukšta: iki 3 tikrų taškinių šviesų (be šešėlių) prie arčiausiai namo esančių šviestuvų – apšviečia taką, augalus, tvorą.
 *    Šviesų skaičius pastovus (dieną intensyvumas 0), todėl dienos ↔ nakties perjungimas medžiagų neperkompiliuoja.
 * Intensyvumas – pagal view.ls.night (kaip gatvės šviestuvų). Išjungti: N.GL_SVIESOS_OFF = true. */
(function () {
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D) return;
  const P = N.View3D.prototype, _rebuild = P.rebuild;
  let PM = null;
  function poolMat() {
    if (PM) return PM;
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,205,140,1)'); gr.addColorStop(0.3, 'rgba(255,190,120,0.6)'); gr.addColorStop(0.7, 'rgba(255,170,100,0.15)'); gr.addColorStop(1, 'rgba(255,160,90,0)');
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
    (view._glSv || []).forEach((o) => { view.root.remove(o); if (o.geometry) o.geometry.dispose(); });
    view._glSv = [];
  }
  function build(view) {
    clear(view);
    if (N.GL_SVIESOS_OFF || !view.p) return;
    const L = lampsOf(view); if (!L.length) return;
    // dėmės
    const g = new T.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2);
    const im = new T.InstancedMesh(g, poolMat(), L.length), m4 = new T.Matrix4(), R = 2.6;
    L.forEach((l, i) => { m4.makeScale(R, 1, R); m4.setPosition(l.x, l.y + 0.04, l.z); im.setMatrixAt(i, m4); });
    im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; im.castShadow = im.receiveShadow = false; im.renderOrder = 3; im.raycast = () => {};
    Object.assign(im.userData, { stage: 'ground', part: 'gl-lamplight', glL: 1, noPick: true });
    view.root.add(im); view._glSv.push(im);
    // tikros šviesos (Vid. / Aukšta): arčiausiai namo esantys šviestuvai
    if (view.gfxLevel !== 'low') {
      const S = N.Terrain.siteOf(view.p), cx = (S.x + S.w / 2) / 100, cz = (S.y + S.d / 2) / 100;
      L.slice().sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz)).slice(0, 3).forEach((l) => {
        const pl = new T.PointLight(0xffc98a, 0, 7, 2); pl.position.set(l.x, l.y + l.h * 0.9, l.z); pl.castShadow = false;
        Object.assign(pl.userData, { stage: 'ground', part: 'gl-lamplight', glL: 1 });
        view.root.add(pl); view._glSv.push(pl);
      });
    }
    view._glSvInfo = { lamps: L.length, lights: view._glSv.filter((o) => o.isPointLight).length };
  }
  P.rebuild = function (...a) { const r = _rebuild.apply(this, a); try { this._glSv = []; build(this); } catch (e) { console.error('GRAFIKA-L sodo šviesos', e); } return r; };
  const al0 = P._applyLevel;
  if (al0) P._applyLevel = function (lv) { const prev = this.gfxLevel, r = al0.apply(this, arguments); try { if (prev && prev !== lv && this.root && this.p) build(this); } catch (e) { console.error('GRAFIKA-L sodo šviesos', e); } return r; };
  N.GL = N.GL || { hooks: [] };
  N.GL.hooks = N.GL.hooks || [];
  N.GL.hooks.push((view) => {
    const nt = view.ls ? view.ls.night : 0, k = Math.max(0, (nt - 0.25) / 0.75);
    if (PM) { PM.opacity = 0.75 * k; PM.visible = k > 0.01; }
    (view._glSv || []).forEach((o) => { if (o.isPointLight) o.intensity = 3.2 * k; });
  });
  N.GL.lamps = { build };
})();
