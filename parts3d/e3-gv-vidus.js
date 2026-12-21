
/* ================= GRAFIKA-V: vidaus apšvietimas (saulė pro langus, atšokusi šviesa, paros laikas) =================
 * Naujas failas (GRAFIKA VIDUS); P failų (e-view.js, e3-grafika.js) nekeičia – tik apgaubia jų metodus.
 * Vidaus režimas – kai einama (pirmu / trečiu asmeniu) ir kamera yra namo kambaryje. Tada (sklandžiai per ~0,4 s):
 *  – dangaus aplinkos šviesa (IBL) ir hemisferinė šviesa silpnesnės – kambarys tamsesnis, o pro langus krentanti saulė
 *    ryški (saulės dėmės ant grindų ir sienų su aiškiais baldų / rėmų šešėliais), ekspozicija pakeliama kaip akiai;
 *  – atšokusi šviesa: hemisferinės šviesos „žemės“ spalva – šilta grindų atšvaitų spalva (apšviečia lubas ir apatines
 *    paviršių puses), stiprumas pagal saulės aukštį ir stiprumą (naktį – šviestuvų šviesa);
 *  – Žemoje kokybėje saulės šešėlių kamera priglaudžiama prie namo (be sklypo) – 1024 žemėlapis viduje tampa aštrus;
 *  – paros laikas: kai viduje, parenkama valanda, kai saulė šviečia pro kambario langus (P walkSunHour) – visuose lygiuose,
 *    nebent vartotojas laiką nustatė pats (slankiklis „Paros laikas“ grafikos langelyje).
 */
(function () {
  const N = (window.N = window.N || {});
  const T = window.THREE;
  if (!T || !N.View3D) return;
  const P = N.View3D.prototype;
  const M = (v) => v / 100;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // vidaus parametrai pagal kokybės lygį (Žemoje nėra SSAO – aplinkos šviesa kiek stipresnė, kad kampai nebūtų juodi)
  const IN = {
    // env – dangaus IBL daugiklis; probe – kai aplinka jau vidaus zondas (P, Vidutinė / Aukšta): jis pats tamsesnis, todėl beveik nemažinamas
    low: { env: 0.45, probe: 1, hemi: 0.6, sun: 1.4, exp: 1.2, bounce: 0.6 },
    med: { env: 0.45, probe: 0.62, hemi: 0.6, sun: 1.45, exp: 1.38, bounce: 0.7 },
    high: { env: 0.45, probe: 0.6, hemi: 0.6, sun: 1.5, exp: 1.4, bounce: 0.75 },
  };
  N.GV_INTERIOR = IN;
  const BOUNCE = new T.Color('#e8c9a2'); // šilta atšvaitų spalva (medinės grindys, saulė)
  const CEIL_DIM = new T.Color('#c9d3df');

  P._gvInside = function () {
    const w = this.walk;
    if (this.mode !== 'walk' || !w || !w.placed || !this.p || !this._insideAt) return false;
    try { return !!this._insideAt(w.x, w.y, w.level); } catch (e) { return false; }
  };
  /** Medžiagų aplinkos šviesos daugiklis (vienkartinis perėjimas per sceną; bazinė reikšmė įsimenama, kitų pakeitimai gerbiami). */
  P._gvEnvScale = function (k) {
    const seen = new Set();
    this.scene.traverse((o) => {
      if (!o.material) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) {
        if (!m || seen.has(m) || m.envMapIntensity === undefined) continue;
        seen.add(m);
        const u = m.userData || (m.userData = {});
        if (u.gvE == null || Math.abs(m.envMapIntensity - u.gvEs) > 1e-6) u.gvE = m.envMapIntensity; // kas nors pakeitė – nauja bazė
        const v = u.gvE * k;
        if (m.envMapIntensity !== v) m.envMapIntensity = v;
        u.gvEs = v;
      }
    });
    this._gvEnvK = k;
  };
  /** Vidaus režimo taikymas pagal this._gv.k (0 – lauke, 1 – viduje). Kviečiamas po P _applyLight / setDaylight. */
  P._gvApply = function () {
    const g = this._gv;
    if (!g || !this.hemi || !this.sun) return;
    const k = g.k, q = IN[this.gfxLevel] || IN.med, ls = this.ls;
    const day = ls ? 1 - ls.night : 1;
    // bazinės P reikšmės (įrašomos po kiekvieno P perskaičiavimo)
    const b = g.base;
    if (!b) return;
    this.hemi.intensity = b.hemiI * (1 + (q.hemi - 1) * k);
    // atšokusi šviesa: lubos ir apatinės pusės gauna šiltą atšvaitą proporcingai saulei; viršutinės – blankesnę kambario šviesą
    const sunK = clamp(b.sunI / 2.8, 0, 1) * day;
    const gC = b.hemiG.clone().lerp(BOUNCE.clone().multiplyScalar(0.55 + 0.9 * sunK * q.bounce), k);
    const sC = b.hemiS.clone().lerp(CEIL_DIM.clone().multiplyScalar(0.75 + 0.25 * day), k * 0.8);
    this.hemi.color.copy(sC); this.hemi.groundColor.copy(gC);
    if (!this._moon) this.sun.intensity = b.sunI * (1 + (q.sun - 1) * k * day);
    const expK = 1 + (q.exp - 1) * k * (0.35 + 0.65 * day);
    this.renderer.toneMappingExposure = b.exp * expK;
    const sky = this.envRT && this.scene.environment === this.envRT.texture;
    g.sky = sky;
    const envK = 1 + ((sky ? q.env : q.probe) - 1) * k * (0.5 + 0.5 * day);
    if (Math.abs((this._gvEnvK || 1) - envK) > 1e-3 || g.envStale) { g.envStale = false; this._gvEnvScale(envK); }
    this.dirty = true;
  };
  // all – po setDaylight (saulė, spalvos); kitaip – tik tai, ką keičia P _applyLight (hemisferos stiprumas, ekspozicija)
  const snapBase = (v, all) => {
    const g = v._gv || (v._gv = { k: 0, t: 0 });
    const b = g.base && !all ? g.base : (g.base = { hemiS: v.hemi.color.clone(), hemiG: v.hemi.groundColor.clone(), sunI: v.sun.intensity });
    b.hemiI = v.hemi.intensity; b.exp = v.renderer.toneMappingExposure;
  };
  // P perskaičiuoja šviesas – įsimenama nauja bazė ir vėl pritaikomas vidaus režimas
  ['_applyLight', 'setDaylight'].forEach((fn) => {
    const o = P[fn];
    if (typeof o !== 'function') return;
    P[fn] = function () {
      const g = this._gv || (this._gv = { k: 0, t: 0 });
      // P setDaylight kviečia _applyLight viduje – bazė užfiksuojama tik išoriniame kvietime
      if (g.depth) return o.apply(this, arguments);
      g.depth = 1;
      let r;
      try { r = o.apply(this, arguments); } finally { g.depth = 0; }
      if (this.hemi && this.sun) { snapBase(this, fn === 'setDaylight' || !g.base); this._gvApply(); }
      return r;
    };
  });

  /* ---------- Saulės šešėliai viduje: Žemoje kokybėje kamera priglaudžiama prie namo ---------- */
  { const fit0 = P._fitSun; if (typeof fit0 === 'function') P._fitSun = function () {
    const r = fit0.apply(this, arguments);
    const g = this._gv;
    if (!(g && g.k > 0.5 && this.gfxLevel === 'low' && this.p)) return r;
    const b = this._bbox();
    if (!b || !isFinite(b.x0)) return r;
    const sun = this.sun, sc = sun.shadow.camera;
    const c = new T.Vector3(M((b.x0 + b.x1) / 2), M(N.levelZ ? N.levelZ(this.p, this.walk.level || 0) : 0) + 1.2, M((b.y0 + b.y1) / 2));
    const R = M(Math.hypot(b.x1 - b.x0, b.y1 - b.y0)) / 2 + 1.5;
    sun.position.copy(c).addScaledVector(this.sunDir, 60);
    sun.target.position.copy(c);
    sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 120;
    sc.updateProjectionMatrix();
    sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
    sun.shadow.needsUpdate = true;
    return r;
  }; }

  /* ---------- Kiekvienas kadras: vidaus režimo perėjimas, saulės valanda ---------- */
  { const rm0 = P._renderMain; P._renderMain = function () {
    try { this._gvTick(); } catch (e) { console.warn('GRAFIKA-V', e); }
    return rm0.apply(this, arguments);
  }; }
  P._gvTick = function () {
    const g = this._gv || (this._gv = { k: 0, t: 0 });
    if (!g.base && this.hemi && this.sun) snapBase(this, true);
    const now = performance.now(), dt = Math.min(0.1, (now - (g.t || now)) / 1000); g.t = now;
    const inside = this._gvInside();
    // saulė pro langus: pirmą kartą įėjus į kambarį ėjimo režime parenkama valanda (P walkSunHour), jei vartotojas laiko nekeitė
    if (this.mode === 'walk') {
      if (inside && !g.hourDone && !this._dl0 && !g.userHour && !(this.p && this.p.settings && this.p.settings.sunLock) && this.walkSunHour) {
        g.hourDone = true;
        const h = this.walkSunHour();
        if (h != null && Math.abs(h - this.daylight.hour) > 0.2) { this._dl0 = Object.assign({}, this.daylight); this.setDaylight({ hour: h }); }
      }
    } else g.hourDone = false;
    const tgt = inside ? 1 : 0;
    if (g.k !== tgt) {
      const was = g.k > 0.5;
      g.k = dt > 0 ? (Math.abs(tgt - g.k) < 0.02 ? tgt : g.k + (tgt - g.k) * Math.min(1, dt / 0.15)) : tgt;
      this._gvApply();
      if ((g.k > 0.5) !== was) this._fitSun();
      this.dirty = true;
    }
    // naujai įkeltos medžiagos (baldai, PBR tekstūros) – kas 1 s
    const sky = this.envRT && this.scene.environment === this.envRT.texture;
    if (g.k > 0 && (now - (g.envT || 0) > 1000 || sky !== g.sky)) { g.envT = now; g.envStale = true; this._gvApply(); }
  };
  // perstačius sceną – medžiagos naujos
  { const rb = P.rebuild; if (typeof rb === 'function') P.rebuild = function () { const r = rb.apply(this, arguments); if (this._gv) { this._gv.envStale = true; this._gvApply(); } return r; }; }
  // pakeitus kokybės lygį – kiti vidaus parametrai
  { const al = P._applyLevel; if (typeof al === 'function') P._applyLevel = function () { const r = al.apply(this, arguments); if (this._gv && this._gv.base) { this._gvApply(); this._fitSun(); } return r; }; }

  /* ---------- Paros laikas (vartotojo) ---------- */
  /** Vartotojo nustatyta valanda (slankiklis) – automatinė „saulė pro langus“ valanda nebetaikoma, išėjus nebeatstatoma. */
  P.setUserHour = function (h) {
    const g = this._gv || (this._gv = { k: 0, t: 0 });
    g.userHour = true; this._dl0 = null;
    return this.setDaylight({ hour: h });
  };
})();
