  /* ================= X / Išorė (G5): LOD – toli supaprastintas fasadas / stogas =================
     c-roof.js smulkias detales (stogo dangos eilės ir siūlės, kraigo kepurių juostos, apskardos, langų apvadai) pažymi userData.lod = 1 | 2.
     Prieš kiekvieną perpiešiamą kadrą (View3D._tick) detalė, kurios artimiausia dalis toliau nei riba, išjungiama kameros sluoksnyje 0
     (o.layers) – ne o.visible, todėl nesikerta su P statybos etapais / pjūviu; išjungta detalė nepiešiama ir šešėlių perėjime.
     Ribos (m, nuo kameros iki artimiausios detalės dalies) pagal kokybės lygį (N.View3D.isoreLod.setQuality('low'|'medium'|'high')): aukšta 55 / 90 / 40, vidutinė 32 / 60 / 24, žema 18 / 35 / 12 (1 – dangos eilės, siūlės; 2 – apvadai, vėjalentės; 3 – smulkios langų dalys). Išjungti: N.View3D.isoreLod.enabled = false. */
  (function isoreLod() {
    const N = window.N, T = window.THREE;
    if (!N || !T || !N.View3D || N.View3D.prototype._isoreLodOn) return;
    const LEVELS = { low: { 1: 18, 2: 35, 3: 12 }, medium: { 1: 32, 2: 60, 3: 24 }, high: { 1: 55, 2: 90, 3: 40 } }; // 3 kokybės lygiai (m)
    const LOD = N.View3D.isoreLod = { enabled: true, quality: 'high', levels: LEVELS, limit: Object.assign({}, LEVELS.high), hidden: 0, total: 0 };
    /** Kokybės lygis: 'low' | 'medium' | 'high' (arba 0 / 1 / 2). GRAFIKA gali nustatyti čia, nes ribos perskaičiuojamos prieš kiekvieną kadrą. */
    LOD.setQuality = (q) => {
      const k = typeof q === 'number' ? ['low', 'medium', 'high'][Math.max(0, Math.min(2, q))] : String(q || 'high').toLowerCase();
      LOD.quality = LEVELS[k] ? k : 'high'; LOD.limit = Object.assign({}, LEVELS[LOD.quality]);
      const v = N.App && N.App.v3; if (v) v.dirty = true;
      return LOD.quality;
    };
    const C = new T.Vector3();
    function inOpening(o) { for (let q = o.parent; q; q = q.parent) { if (q.userData && q.userData.part === 'opening') return true; } return false; }
    /** Surenka LOD detales: c-roof.js žymėtos (userData.lod) + smulkios langų / durų dalys (rankenėlės, vyriai – spindulys < 7 cm; riba 3). */
    function collect(v) {
      const a = [];
      v.root.traverse((o) => {
        if (!o.isMesh || !o.geometry || !o.userData) return;
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        if (o.userData.lod) a.push(o);
        else if (o.geometry.boundingSphere.radius < 0.07 && inOpening(o)) { o.userData.lod = 3; a.push(o); }
      });
      return a;
    }
    function apply(v) {
      const now = performance.now();
      if (!v._isoreLodList || v._isoreLodN !== v.root.children.length || now - (v._isoreLodT || 0) > 2500) { v._isoreLodList = collect(v); v._isoreLodN = v.root.children.length; v._isoreLodT = now; }
      const cp = v.cam.position, lim = LOD.limit, off = LOD.enabled === false || v.mode === 'walk';
      let hid = 0;
      for (const o of v._isoreLodList) {
        let hide = false;
        if (!off) {
          const bs = o.geometry.boundingSphere;
          C.copy(bs.center).applyMatrix4(o.matrixWorld);
          hide = cp.distanceTo(C) - bs.radius > (lim[o.userData.lod] || 60);
        }
        if (hide) hid++;
        if (hide === !!o.userData._lodOff) continue;
        o.userData._lodOff = hide;
        if (hide) o.layers.disable(0); else o.layers.enable(0);
      }
      LOD.hidden = hid; LOD.total = v._isoreLodList.length;
    }
    const tick = N.View3D.prototype._tick;
    N.View3D.prototype._tick = function () {
      if (this.dirty && !this._busy && this.root && this.cam) { try { apply(this); } catch (e) { /* LOD neprivalomas */ } }
      return tick.apply(this, arguments);
    };
    N.View3D.prototype._isoreLodOn = true;
    LOD.apply = apply;
  })();
