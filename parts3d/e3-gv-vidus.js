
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
    // env – dangaus IBL daugiklis; probe – kai aplinka jau kambario zondas (jis užfiksuotas jau patamsintame kambaryje, todėl beveik nemažinamas)
    // ACES (Vidutinė / Aukšta, apdorojimo pase) šviesias dėmes suspaudžia švelniai – saulę galima kelti nepersišviečiant
    low: { env: 0.34, probe: 1, hemi: 0.5, sun: 3.1, exp: 1.12, bounce: 0.7, nb: 0.7, glare: 0.35, aoR: 1 },
    med: { env: 0.38, probe: 0.5, hemi: 0.38, sun: 2.8, exp: 1.12, bounce: 0.8, nb: 0.8, glare: 0.45, aoR: 1.4, aoPow: 1.4 },
    high: { env: 0.38, probe: 0.45, hemi: 0.36, sun: 2.9, exp: 1.08, bounce: 0.85, nb: 0.8, glare: 0.5, aoR: 1.7, aoPow: 1.8 },
  };
  N.GV_INTERIOR = IN;
  const BOUNCE = new T.Color('#e4ded6'); // beveik neutrali: hemisferos „žemė“ dažo lubas – šilta spalva jas rudino (kritikas 4c9a) // šilta atšvaitų spalva (medinės grindys, saulė)
  const CEIL_DIM = new T.Color('#d6d3cc'); // be melsvo atspalvio (kritika R3: šiltas, neutralus vidus)

  P._gvInside = function () {
    const w = this.walk;
    if (this.mode !== 'walk' || !w || !w.placed || !this.p || !this._insideAt) return false;
    try { return !!this._insideAt(w.x, w.y, w.level); } catch (e) { return false; }
  };
  /** Medžiagų aplinkos šviesos daugiklis (vienkartinis perėjimas per sceną; bazinė reikšmė įsimenama, kitų pakeitimai gerbiami). */
  P._gvEnvScale = function (k) {
    const seen = new Set(), glass = new Set();
    this.scene.traverse((o) => {
      if (!o.material) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      const ceil = o.userData && o.userData.part === 'ceil';
      for (const m of ms) {
        if (ceil && m && m.userData && !m.userData.gvCeil) m.userData.gvCeil = true;
        if (m && m.transparent && m.customProgramCacheKey && m.emissive && m.customProgramCacheKey() === 'fresnelGlass') glass.add(m);
        if (m && !m.userData.gvBox && this._gvGlossy(o, m)) gvBoxPatch(m);
        if (m && m.userData.gvDet === undefined) { const d = this._gvDetKind(o, m); m.userData.gvDet = d; if (d) gvDetPatch(m, d); }
        if (!m || seen.has(m) || m.envMapIntensity === undefined) continue;
        seen.add(m);
        const u = m.userData || (m.userData = {});
        if (u.gvE == null || Math.abs(m.envMapIntensity - u.gvEs) > 1e-6) u.gvE = m.envMapIntensity; // kas nors pakeitė – nauja bazė
        // lubos: viduje dieną – neutrali kambario aplinka (zonde ir dangaus apačioje matyti grindys / žemė – lubos rudėtų)
        if (m.userData.gvCeil) {
          const ls = this.ls, neu = k < 1 && (!ls || ls.night < 0.3) ? this._gvNeutralEnv() : null;
          if (neu) { if (!('gvEnv0' in u)) u.gvEnv0 = m.envMap; if (m.envMap !== neu.texture) m.envMap = neu.texture; }
          else if ('gvEnv0' in u) { m.envMap = u.gvEnv0; delete u.gvEnv0; }
        }
        const v = u.gvE * k * (m.userData.gvCeil && k < 1 ? (this.gfxLevel === 'low' ? 1.2 : 0.9) : 1); // lubos (žiūri žemyn): neutralios aplinkos daugiau – atšvaitas nuo grindų, lubos šviesios
        if (m.envMapIntensity !== v) m.envMapIntensity = v;
        u.gvEs = v;
      }
    });
    this._gvEnvK = k;
    this._gvGlass = glass;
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
    // rk – kambario langingumas (0,6–1): kambarys be langų (rūsys, WC, sandėliukas) netamsinamas tiek, kiek šviesus su langais
    const rk = g.rk == null ? 1 : g.rk;
    // lauke auksinę valandą – saulė stipresnė, išsklaidyta šviesa silpnesnė: ilgi, aiškūs (PCF Soft – minkštų kraštų) šešėliai per veją
    const gold = ls ? ls.gold * (1 - ls.night) : 0, gk = gold * (1 - k);
    const nk = ls ? ls.night * k : 0; // naktį viduje – aplinkos šviesa silpnesnė, šviestuvų dėmės ryškesnės
    this.hemi.intensity = b.hemiI * (1 + (q.hemi - 1) * k * rk) * (1 - 0.5 * gk) * (1 - 0.35 * nk);
    // atšokusi šviesa: lubos ir apatinės pusės gauna šiltą atšvaitą proporcingai saulei; viršutinės – blankesnę kambario šviesą
    const sunK = clamp(b.sunI / 2.8, 0, 1) * day;
    // atšokusi šviesa – kambario grindų spalvos atspalvis (≤ 30 %, kad lubos neparuduotų), stiprumas pagal saulę
    const bc = g.floorC ? BOUNCE.clone().lerp(g.floorC, 0.15) : BOUNCE; // 0,3 → 0,15: balta santechnika iš apačios nebe smėlio spalvos (kritika 2125 S7)
    const gC = b.hemiG.clone().lerp(bc.clone().multiplyScalar(0.55 + 0.9 * sunK * q.bounce), k);
    const sC = b.hemiS.clone().lerp(CEIL_DIM.clone().multiplyScalar(0.75 + 0.25 * day), k * 0.8);
    this.hemi.color.copy(sC); this.hemi.groundColor.copy(gC);
    if (!this._moon) this.sun.intensity = b.sunI * (1 + (q.sun - 1) * k * day) * (1 + 1.3 * gk);
    const expK = (1 + (q.exp - 1) * k * (0.35 + 0.65 * day)) * (1 - 0.22 * k * (1 - day)) * (1 - 0.45 * (1 - rk) * k * day); // kambarys be langų dieną – tamsesnis (ne „balta dėžė“) // naktį viduje šviečia lempos – P nakties ekspozicijos pakėlimas viduje švelninamas
    this.renderer.toneMappingExposure = b.exp * expK;
    const sky = (this.envRT && this.scene.environment === this.envRT.texture) || (this._gvNeu && this.scene.environment === this._gvNeu.texture);
    if (g.sky !== sky) g.envStale = true; // lubų daugiklis priklauso nuo aplinkos rūšies
    g.sky = sky;
    // kambario zondas jau su lempomis / saule – mažinamas visada; lauke auksinę valandą – dangaus aplinkos šviesa silpnesnė (ilgi šešėliai kontrastingesni)
    const envK = (1 + ((sky ? q.env : q.probe) - 1) * k * (sky ? 0.5 + 0.5 * day : 1) * rk) * (1 - 0.45 * gk) * (1 - 0.35 * nk);
    if (Math.abs((this._gvEnvK || 1) - envK) > 1e-3 || g.envStale) { g.envStale = false; this._gvEnvScale(envK); }
    // langai iš vidaus dieną – šviesūs (akinimas): stiklas šiek tiek šviečia, ACES / bloom jį išplečia kaip persišvietusį vaizdą lauke
    const glare = k * day * clamp((b.sunI || 0) / 2.8, 0, 1) * (q.glare || 0);
    (this._gvGlass || []).forEach((m) => {
      if (m.userData.gvEm0 === undefined) m.userData.gvEm0 = { c: m.emissive.getHex(), i: m.emissiveIntensity };
      if (glare > 0.01) { m.emissive.set('#fff6ea'); m.emissiveIntensity = glare; }
      else { m.emissive.setHex(m.userData.gvEm0.c); m.emissiveIntensity = m.userData.gvEm0.i; }
    });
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
    if (!(g && g.k > 0.5 && this.gfxLevel === 'low' && this.p)) { if (g && g.fitIn) { g.fitIn = false; this.sun.shadow.normalBias = 0.03; this.sun.shadow.bias = -0.0004; } return r; }
    const b = this._bbox();
    if (!b || !isFinite(b.x0)) return r;
    const sun = this.sun, sc = sun.shadow.camera;
    const c = new T.Vector3(M((b.x0 + b.x1) / 2), M(N.levelZ ? N.levelZ(this.p, this.walk.level || 0) : 0) + 1.2, M((b.y0 + b.y1) / 2));
    const R = M(Math.hypot(b.x1 - b.x0, b.y1 - b.y0)) / 2 + 1.5;
    sun.position.copy(c).addScaledVector(this.sunDir, 60);
    sun.target.position.copy(c);
    sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 120;
    sc.updateProjectionMatrix();
    // bias pagal tekselio dydį: aštrus kraštas be „šešėlių spuogų“ (normalBias ~1,6 tekselio)
    const tx = (2 * R) / sun.shadow.mapSize.x;
    sun.shadow.normalBias = Math.min(0.03, tx * IN.low.nb); sun.shadow.bias = -0.0006;
    g.fitIn = true;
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
        const h = this._gvSunHour();
        if (h != null && Math.abs(h - this.daylight.hour) > 0.2) { this._dl0 = Object.assign({}, this.daylight); this.setDaylight({ hour: h }); g.probeHold = 3; }
      }
    } else g.hourDone = false;
    // kambario langingumas – perskaičiuojamas tik pasikeitus kambariui
    if (inside) {
      const rm = this._gvRoom();
      if (rm !== g.room) {
        g.room = rm;
        const fm = rm && N.MAT && N.MAT[rm.floor];
        try { g.floorC = fm && fm.color ? new T.Color(fm.color) : null; } catch (e) { g.floorC = null; }
        g.rk = this._gvRoomK(rm); this._gvApply();
      }
    }
    const tgt = inside ? 1 : 0;
    if (g.k !== tgt) {
      const was = g.k > 0.5;
      g.k = dt > 0 ? (Math.abs(tgt - g.k) < 0.02 ? tgt : g.k + (tgt - g.k) * Math.min(1, dt / 0.15)) : tgt;
      this._gvApply();
      if ((g.k > 0.5) !== was) { this._gvShadowSide(g.k > 0.5); this._fitSun(); this._shC = null; g.probeHold = Math.max(g.probeHold || 0, 2); }
      this.dirty = true;
    }
    // naujai įkeltos medžiagos (baldai, PBR tekstūros) – kas 1 s
    const sky = (this.envRT && this.scene.environment === this.envRT.texture) || (this._gvNeu && this.scene.environment === this._gvNeu.texture);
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
    // projekto paros laikas (P setProject jį taiko po kiekvieno pakeitimo – kitaip vartotojo valanda dingtų)
    if (this.p) { if (!this.p.daylight || typeof this.p.daylight !== 'object') this.p.daylight = {}; this.p.daylight.hour = N.clamp(+h, 0, 24); }
    return this.setDaylight({ hour: h });
  };

  /* ---------- Vakaras: šviestuvų šešėliai (Žema / Vidutinė – artimiausias, Aukšta – 2 artimiausi; 256 px – minkštos ribos) ----------
   * P (e3-grafika.js) šešėlį įjungia tik keičiant lygį, o šviestuvų šviesos sukuriamos vėliau (_setNight) – todėl naktį šešėlių nebūdavo.
   * Įjungiama iškart sukūrus šviesas (tas pats šeiderių perkompiliavimas, kaip naujoms šviesoms), žemėlapis 512, perpiešiamas tik
   * pasikeitus šviestuvui ar scenai. */
  const LAMP_SH = { low: 1, med: 1, high: 1 }; /* Aukštoje 2 → 1 (FPS naktį ≤ 10 %) */ const LAMP_MAP = { low: 256, med: 256, high: 256 }; // 256 + PCF Soft – minkštos šešėlių ribos (ir pigiau)
  P._gvLampShadows = function () {
    const n = LAMP_SH[this.gfxLevel] || 0, Ls = this.lampLights || [];
    let ch = false;
    Ls.forEach((L, i) => {
      const on = i < n;
      if (L.castShadow === on) return;
      L.castShadow = on; ch = true;
      if (on) { const ms = LAMP_MAP[this.gfxLevel] || 512; L.shadow.mapSize.set(ms, ms); if (L.shadow.map) { L.shadow.map.dispose(); L.shadow.map = null; } L.shadow.bias = -0.002; L.shadow.normalBias = 0.02; L.shadow.camera.near = 0.45; /* šviestuvo gaubtas šešėlio nemeta */ L.shadow.autoUpdate = false; L.shadow.needsUpdate = true; }
    });
    if (ch && this._recompile) this._recompile();
    return ch;
  };
  { const sn = P._setNight; if (typeof sn === 'function') P._setNight = function () { const had = !!(this.lampLights && this.lampLights.length); const r = sn.apply(this, arguments); if (!had && this.lampLights && this.lampLights.length) this._gvLampShadows(); return r; }; }
  { const al = P._applyLevel; if (typeof al === 'function') P._applyLevel = function () { const r = al.apply(this, arguments); if (this.lampLights && this.lampLights.length) this._gvLampShadows(); return r; }; }
  { const rb = P.rebuild; if (typeof rb === 'function') P.rebuild = function () { const r = rb.apply(this, arguments); (this.lampLights || []).forEach((L) => { if (L.castShadow) L.shadow.needsUpdate = true; }); return r; }; }

  /* ---------- Paros laiko slankiklis grafikos langelyje (#v3pop, P ui-shell.js – tik apgaubiamas renderPop3) ---------- */
  const fmtH = (h) => { const m = Math.round(h * 60) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  function hookShell() {
    const S = N.Shell;
    if (!S || typeof S.renderPop3 !== 'function' || S._gvPop) return;
    S._gvPop = true;
    const r0 = S.renderPop3;
    S.renderPop3 = function () {
      const ae = document.activeElement;
      if (ae && ae.id === 'v3hour') return; // tempiant slankiklį langelis neperpiešiamas
      const res = r0.apply(this, arguments);
      try {
        const A = this.app, v = A && A.v3, pop = document.getElementById('v3pop');
        if (!v || !v.setUserHour || !pop || pop.querySelector('#v3hour')) return res;
        const tt = (x) => (N.t ? N.t(x) : x);
        const q = pop.querySelector('#v3q');
        const host = q ? q.closest('label') : null;
        const h = v.daylight ? v.daylight.hour : 14;
        const wrap = document.createElement('label');
        wrap.className = 'f';
        wrap.innerHTML = `${tt('Paros laikas')} <output id="v3hourv">${fmtH(h)}</output><input id="v3hour" type="range" min="5" max="23.5" step="0.25" value="${h}" aria-label="${tt('Paros laikas (saulė, vakaras su šviestuvais)')}">`;
        if (host && host.parentNode) host.parentNode.insertBefore(wrap, host.nextSibling); else pop.appendChild(wrap);
        const inp = wrap.querySelector('input'), out = wrap.querySelector('output');
        inp.addEventListener('input', () => { const x = +inp.value; out.textContent = fmtH(x); v.setUserHour(x); });
      } catch (e) { console.warn('GRAFIKA-V laikas', e); }
      return res;
    };
  }
  if (document.readyState === 'complete') setTimeout(hookShell, 0); else window.addEventListener('load', hookShell);
  { const sp = P.setProject; if (typeof sp === 'function') P.setProject = function () { hookShell(); return sp.apply(this, arguments); }; }

  /* ---------- Aštresni šešėliai viduje (Vidutinė / Aukšta): artima kaskada mažesnė (5 / 6 m), bias pagal tekselį ---------- */
  const NEAR_IN = { med: { near: 5, nearMap: 2048 }, high: { near: 6, nearMap: 2048 } };
  { const sn0 = P._shadowNear; if (typeof sn0 === 'function') P._shadowNear = function () {
    const g = this._gv, q = N.GFX_LEVELS && N.GFX_LEVELS[this.gfxLevel], o = NEAR_IN[this.gfxLevel];
    if (!(g && g.k > 0.5 && q && o && q.near)) return sn0.apply(this, arguments);
    const s0 = { near: q.near, nearMap: q.nearMap };
    q.near = o.near; q.nearMap = o.nearMap;
    try { return sn0.apply(this, arguments); } finally {
      q.near = s0.near; q.nearMap = s0.nearMap;
      const L = this.sunNear;
      if (L && L.castShadow) { const tx = (2 * o.near) / L.shadow.mapSize.x, nb = tx * (IN[this.gfxLevel] || IN.med).nb; if (Math.abs(L.shadow.normalBias - nb) > 1e-5) { L.shadow.normalBias = nb; L.shadow.bias = -0.0005; L.shadow.needsUpdate = true; } }
    }
  }; }

  /* ---------- ACES viduje (apdorojimo pase, Vidutinė / Aukšta) ----------
   * Numatytasis Neutral (REN-02, katalogo spalvos) lieka lauke ir Žemoje; viduje, kai vartotojas tonų nekeitė, sudėjimo pasas
   * naudoja ACES Filmic – saulės dėmės ir lempos suspaudžiamos švelniai (be perdegimo), šešėliai sodresni. Ekspozicija
   * perskaičiuojama pagal a-tone.js bazes (Neutral 1,3 → ACES 1,0; viduje ÷1,0), scenos medžiagos neperkompiliuojamos. */
  { const po = P._post; if (typeof po === 'function') P._post = function () {
    const g = this._gv, tn = this.getTone ? this.getTone() : null, q = arguments[0];
    try { this._gvGradeSet(); this._gvFxSet(q); } catch (e) { /* korekcija – neprivaloma */ }
    if (q && q.bloom > 0 && !q._gvB) { // bloom: vakare / viduje šiek tiek stipresnis (lempos, saulės dėmės, šviečiantys langai)
      const ls = this.ls, n = ls ? ls.night : 0, kk = g ? g.k : 0, b0 = q.bloom;
      q._gvB = true; q.bloom = b0 * (1 + 0.9 * n + 0.35 * kk) * (1 + 1.2 * FX.nkFog.value.w); // rūke – aureolės aplink šviestuvus
      try { return this._gvPostAo(po, arguments, tn, g, q); } finally { q.bloom = b0; delete q._gvB; }
    }
    return this._gvPostAo(po, arguments, tn, g, q);
  };
  P._gvPostAo = function (po, args, tn, g, q) {
    AOPL.value = N.GV && N.GV.aoPlane === false ? 0 : 1;
    { const pp = this._pp, u = pp && pp.aoP && pp.aoP.u && pp.aoP.u.nkRadK; if (u) u.value = g && g.k > 0.5 ? ((IN[this.gfxLevel] || IN.med).aoR || 1) : 1;
      const w = pp && pp.compP && pp.compP.u && pp.compP.u.nkAoPow; if (w) w.value = g && g.k > 0.5 ? ((IN[this.gfxLevel] || IN.med).aoPow || 1) : 1; }
    // SSAO kampuose viduje stipresnis (aplinkos šviesa silpnesnė, todėl kampų tamsinimas turi būti aiškesnis)
    if (g && g.k > 0.5 && q && q.ao > 0) { const ao0 = q.ao; q.ao = Math.min(0.95, ao0 + 0.2); try { return this._gvPostTone(po, args, tn); } finally { q.ao = ao0; } }
    return this._gvPostTone(po, args, tn);
  };
  P._gvPostTone = function (po, args, tn) {
    const g = this._gv;
    // ACES Filmic apdorojimo pase visur (Vidutinė / Aukšta), kai vartotojas tonų nekeitė: šviesios vietos (langai, saulė, lempos)
    // suspaudžiamos švelniai, nedega baltai; medžiagų šeideriai (Neutral, REN-02) ir nuotraukų kelias nekeičiami
    if (!(g && tn && tn.mode === 'neutral' && !this.toneMode && !this._gvNoAces)) {
      const r = this.renderer, ex0 = r.toneMappingExposure; r.toneMappingExposure = ex0 * this._gvAeK();
      try { return po.apply(this, args); } finally { r.toneMappingExposure = ex0; try { this._gvAeMeasure(); } catch (e) { /* */ } }
    }
    const r = this.renderer, ex0 = r.toneMappingExposure, gt = this.getTone;
    this.getTone = () => ({ mode: 'aces', ev: tn.ev });
    r.toneMappingExposure = ex0 / (1.12 - 0.12 * (g.k || 0)) * this._gvAeK(); // ACES bazė 1,0 vs Neutral 1,3: lauke ÷1,12, viduje ÷1,0 (tamsūs kampai lieka)
    try { return po.apply(this, args); } finally { r.toneMappingExposure = ex0; delete this.getTone; if (this.getTone !== gt) this.getTone = gt; try { this._gvAeMeasure(); } catch (e) { /* matavimas – neprivalomas */ } }
  };
  }

  /* ---------- Akies adaptacija viduje (Vidutinė / Aukšta, tik apdorojimo pase) ----------
   * Maži kambariai (vonia, virtuvė, miegamasis) dieną buvo tamsesni nei vakare su lempomis ir tamsesni nei Žemoje: kambario zondas
   * jau užfiksuotas patamsintame kambaryje, o ekspozicija – viena visam namui. Kaip akis / kamera: kadro šviesumas (HDR, prieš tonų
   * suspaudimą, centras svarbesnis) matuojamas 16×9 tekstūroje (16 imčių / tašką), nuskaitomas ASINCHRONIŠKAI (WebGL2 PBO + fence –
   * be GPU sustabdymo, jokio trūkčiojimo), kas ~250 ms. Ekspozicija artėja per ~0,7 s (šviesėja) / ~0,4 s (tamsėja), ribos ×0,85–1,8
   * (kambarys be langų lieka tamsesnis – kritikos „ne balta dėžė“). Raktas – balta siena dieną ≈ RGB 215–230 (kritika 2125 S7);
   * taip pat išlygina šuolį „dangaus aplinka → kambario zondas“ pirmą sekundę. Lauke / Žemoje – ×1. Išjungti: N.GV.ae = false. */
  const AE_FS = `
uniform sampler2D t; varying vec2 vUv;
void main() {
  vec2 c = vUv, px = vec2(1.0 / 16.0, 1.0 / 9.0); float s = 0.0;
  for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) {
    vec2 uv = c + (vec2(float(i), float(j)) - 1.5) * px * 0.25;
    vec3 col = texture2D(t, uv).rgb;
    s += log2(max(dot(col, vec3(0.2126, 0.7152, 0.0722)), 1e-4));
  }
  float w = 1.0 - 0.6 * clamp(length((c - 0.5) * vec2(1.6, 1.4)), 0.0, 1.0); // centras svarbesnis (kaip kameros matavimas)
  gl_FragColor = vec4(clamp((s / 16.0 + 12.0) / 16.0, 0.0, 1.0), w, 0.0, 1.0);
}`;
  const AE_VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const AE_KEY = { med: 0.21, high: 0.21 }; // vidutinis log šviesumas × ekspozicija: balta siena dieną ≈ RGB 215–230 (kritika 2125 S7)
  // vartai / kadrų skriptai (automatizuota naršyklė) – be adaptacijos (kadrai deterministiniai, bisekcija: vartai 32, S8); įjungti – N.GV.ae = true
  const aeOn = () => { const v = (N.GV || {}).ae; return v === true || (v !== false && !(typeof navigator !== 'undefined' && navigator.webdriver)); };
  P._gvAeK = function () {
    const g = this._gv, a = g && g.ae;
    if (!a || !aeOn() || this._gvNoAe) return 1;
    return a.k || 1;
  };
  P._gvAeMeasure = function () {
    const g = this._gv, r = this.renderer, pp = this._pp;
    if (!g || !pp || !pp.rt || !aeOn() || this._gvNoAe) return;
    const gl = r.getContext(), a = g.ae || (g.ae = { k: 1, tgt: 1, t: 0 });
    const now = performance.now(), dt = Math.min(0.25, (now - (a.t || now)) / 1000); a.t = now;
    const on = g.k > 0.5 && !!AE_KEY[this.gfxLevel] && typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
    if (!on) { a.tgt = 1; a.stable = 0; }
    else {
      // 1) nuskaitymas, jei ankstesnis baigtas (be laukimo)
      if (a.sync) {
        const st = gl.getSyncParameter(a.sync, gl.SYNC_STATUS);
        if (st === gl.SIGNALED) {
          gl.deleteSync(a.sync); a.sync = null;
          gl.bindBuffer(gl.PIXEL_PACK_BUFFER, a.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, a.buf); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
          let sw = 0, sl = 0; for (let i = 0; i < a.buf.length; i += 4) { const w = a.buf[i + 1] / 255; sw += w; sl += w * (a.buf[i] / 255 * 16 - 12); }
          const lum = Math.pow(2, sl / Math.max(1e-3, sw)) * r.toneMappingExposure; // kadras matuotas prieš ekspoziciją → vertinama esama bazė
          const ls = this.ls, n = ls ? ls.night : 0, key = AE_KEY[this.gfxLevel] * (1 - 0.3 * n); // vakare – tamsesnis, jaukesnis
          const t2 = Math.min(1.8, Math.max(0.85 + 0.1 * (1 - n), key / Math.max(1e-4, lum))); // dieną netamsinama žemiau ×0,95 (balta – balta)
          a.stable = Math.abs(t2 - a.tgt) < 0.01 ? (a.stable || 0) + 1 : 0; a.tgt = t2; a.lum = lum;
        }
      }
      // 2) naujas matavimas kas ~250 ms
      if (!a.sync && now - (a.mt || 0) > 250) {
        a.mt = now;
        if (!a.rt) {
          a.rt = new T.WebGLRenderTarget(16, 9, { depthBuffer: false });
          a.mat = new T.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: AE_VS, fragmentShader: AE_FS, depthTest: false, depthWrite: false });
          a.sc = new T.Scene(); const q = new T.Mesh(new T.PlaneGeometry(2, 2), a.mat); q.frustumCulled = false; a.sc.add(q);
          a.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
          a.buf = new Uint8Array(16 * 9 * 4); a.pbo = gl.createBuffer();
          gl.bindBuffer(gl.PIXEL_PACK_BUFFER, a.pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, a.buf.byteLength, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        }
        const prev = r.getRenderTarget(), tm = r.toneMapping;
        a.mat.uniforms.t.value = pp.rt.texture; r.toneMapping = T.NoToneMapping;
        r.setRenderTarget(a.rt); r.render(a.sc, a.cam);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, a.pbo); gl.readPixels(0, 0, 16, 9, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        a.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        r.setRenderTarget(prev); r.toneMapping = tm;
      }
    }
    // 3) sklandus artėjimas (eksponentinis; šviesėja lėčiau – kaip akis išėjus iš šviesios vietos)
    const tau = a.tgt > a.k ? 0.7 : 0.4, k0 = a.k;
    a.k = dt > 0 ? a.k + (a.tgt - a.k) * Math.min(1, dt / tau) : a.k;
    if (Math.abs(a.tgt - a.k) < 0.004) a.k = a.tgt;
    if (a.k !== k0 || (a.sync && (a.stable || 0) < 2)) this.dirty = true; // kol adaptuojasi / matavimas dar nenusistovėjo – piešiama (paskui – tik pajudėjus)
  };
  { const d0 = P.dispose; P.dispose = function () { const a = this._gv && this._gv.ae; if (a && a.rt) { a.rt.dispose(); a.mat.dispose(); try { const gl = this.renderer.getContext(); if (a.sync) gl.deleteSync(a.sync); gl.deleteBuffer(a.pbo); } catch (e) { /* */ } a.rt = null; } return d0 ? d0.apply(this, arguments) : undefined; }; }

  /* ---------- Valanda „saulė pro langus“ (kaip P walkSunHour, bet dėmės ryškumas svarbiau) ----------
   * Balas = Σ lango plotas × saulės kryptis į langą × sin(aukštis) (grindų apšvieta) × gylio daugiklis; saulė 18–50°, pirmenybė ~32°.
   * P walkSunHour rinkdavosi ~7 val. (saulė 15°) – dėmė ilga, bet blanki (apšvieta ∝ sin 15° = 0,26). */
  const wsh0 = P.walkSunHour;
  P._gvSunHour = function () {
    const p = this.p, w = this.walk;
    if (!p || !w || !w.placed) return null;
    const G = N.G;
    const r = p.rooms.find((q) => q.level === w.level && !N.isOutdoor(q) && q.pts && q.pts.length >= 3 && G.inPoly([w.x, w.y], q.pts));
    if (!r) return null;
    let g; try { g = N.levelGeom(p, w.level); } catch (e) { return null; }
    const wins = [];
    for (const at of g.openings) {
      if (!at.wall || !at.wall.ext || (at.o.kind !== 'window' && !/glass|alu|slid|terr/.test(String(at.o.type || at.o.style || '')))) continue;
      const wl = at.wall, L = G.dist(wl.a, wl.b), u = [(wl.b[0] - wl.a[0]) / L, (wl.b[1] - wl.a[1]) / L], c = [wl.a[0] + u[0] * at.along, wl.a[1] + u[1] * at.along];
      let n = [-u[1], u[0]];
      const inside = [c[0] - n[0] * 40, c[1] - n[1] * 40], outside = [c[0] + n[0] * 40, c[1] + n[1] * 40];
      if (G.inPoly(outside, r.pts)) n = [-n[0], -n[1]]; else if (!G.inPoly(inside, r.pts)) continue;
      wins.push({ n, a: (at.o.w || 100) * (at.o.h || 120) });
    }
    if (!wins.length) return null;
    const month = (this.daylight && this.daylight.month) || 6;
    let best = null;
    for (let h = 7; h <= 19.5; h += 0.25) {
      const sv = this.sunVector(h, month);
      if (sv.alt < 18 || sv.alt > 50) continue;
      const sh = [sv.v.x, sv.v.z], L = Math.hypot(sh[0], sh[1]) || 1;
      let sc = 0;
      for (const q of wins) sc += q.a * Math.max(0, (sh[0] * q.n[0] + sh[1] * q.n[1]) / L);
      sc *= Math.sin((sv.alt * Math.PI) / 180) * (1 - Math.abs(sv.alt - 32) / 45);
      if (sc > 0 && (!best || sc > best.s)) best = { s: sc, h };
    }
    return best ? best.h : wsh0 ? wsh0.call(this) : null;
  };
  // P setMode('walk') parenka valandą per walkSunHour – naudojama ši (ryškesnė dėmė)
  P.walkSunHour = function () { return this._gv && this._gv.userHour ? null : this._gvSunHour(); }; // vartotojo valanda (slankiklis) – neperrašoma

  /* ---------- Atspindžiai viduje: kambario zondas (plytelės, stiklas, chromas atspindi kambarį, ne dangų) ----------
   * P zondas (e3-grafika.js) – vienas aukštui, namo centre, Vidutinė / Aukšta. Aukštoje: zondas kambario centre (perkuriamas įėjus
   * į kitą kambarį – 6 × 128 px piešimai, vienąkart). Žemoje zondo nėra (silpnam kompiuteriui – be trūkčiojimo įeinant). */
  P._gvRoom = function () {
    const p = this.p, w = this.walk;
    if (!p || !w || !w.placed) return null;
    return p.rooms.find((q) => q.level === w.level && !N.isOutdoor(q) && q.pts && q.pts.length >= 3 && N.G.inPoly([w.x, w.y], q.pts)) || null;
  };
  { const pe = P._probeEnv; if (typeof pe === 'function') P._probeEnv = function () {
    const g = this._gv, Q = N.GFX_LEVELS, q = Q && Q[this.gfxLevel];
    this._gvProbeRoom = null;
    if (!(g && g.k > 0.5 && q && (this.gfxLevel === 'high' || this.gfxLevel === 'med'))) return pe.apply(this, arguments);
    const rm = this._gvRoom(), k0 = this._envKey;
    this._gvProbeRoom = rm;
    // be strigimo: įėjus / pakeitus valandą zondas daromas po kelių kadrų (ne tame pačiame kadre kaip šešėliai ir dangaus PMREM)
    const nowT = performance.now();
    if (!this._lampBusy) g.lbT = 0; else if (!g.lbT) g.lbT = nowT;
    const lampWait = this._lampBusy && nowT - g.lbT < 1200; // naktį – kol lempos įsižiebia (≤ 1,2 s; P _lampBusy gali likti true ilgai)
    // pakeitus paros laiką zondas buvo fiksuojamas pereinamoje būsenoje (vonia dieną po vakaro 80 vs 139 vid. šviesumo, kol nepersikurdavo scena):
    // ≥ 0,7 s palaukiama, o padarytas per 2,5 s po pakeitimo zondas po ~0,9 s perfiksuojamas vieną kartą
    const dlAge = nowT - (g.dlT || -1e9);
    { const cur = this.scene.environment, pr = this._probes; if (pr && cur && cur.userData && cur.userData.gvRedo && nowT > cur.userData.gvRedo) { cur.userData.gvRedo = 0; for (const [kk, t] of pr) if (t === cur) { pr.delete(kk); g.redoT = cur; } } }
    if (g.probeHold > 0 || lampWait || dlAge < 700) { if (g.probeHold > 0) g.probeHold--; const b0 = this._probeBusy; this._probeBusy = true; try { return pe.apply(this, arguments); } finally { this._probeBusy = b0; } }
    this._envKey = (k0 || '') + '#' + (rm ? rm.id || this.p.rooms.indexOf(rm) : '');
    const t0 = this.scene.environment;
    try { return pe.apply(this, arguments); } finally {
      this._envKey = k0;
      const t1 = this.scene.environment;
      if (t1 !== t0 && g.redoT && t0 === g.redoT) { const old = g.redoT; g.redoT = null; setTimeout(() => { try { old.dispose(); } catch (e) { /* */ } }, 0); }
      if (t1 && t1 !== t0 && t1.userData && t1.userData.gvRoom && t1.userData.gvT == null) { t1.userData.gvT = nowT; if (dlAge < 2500) { t1.userData.gvRedo = nowT + 900; setTimeout(() => { this.dirty = true; }, 950); } }
    }
  }; }
  // kambario zondas (savas – P zondas visada 128 px namo centre): kambario centroidas, 1,5 m virš grindų; Aukšta 256 px, Vidutinė 128 px
  const PROBE_PX = { med: 128, high: 256 };
  const AOPL = { value: 1 }; // K7 pataisa (palyginimui: N.GV.aoPlane = false)
  { const pm = P._probeMake; if (typeof pm === 'function') P._probeMake = function (li, key) {
    const rm = this._gvProbeRoom;
    if (!rm || !this.p) return pm.apply(this, arguments);
    const b = N.G.bbox(rm.pts);
    if (!b || !isFinite(b.x0)) return pm.apply(this, arguments);
    let cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
    if (!N.G.inPoly([cx, cy], rm.pts)) { cx = this.walk.x; cy = this.walk.y; } // L formos kambarys – figūrėlės vieta
    const pos = new T.Vector3(M(cx), M(N.levelZ(this.p, rm.level)) + 1.5, M(cy));
    this._probeBusy = true;
    const r = this.renderer;
    try {
      const crt = new T.WebGLCubeRenderTarget(PROBE_PX[this.gfxLevel] || 128, { type: T.HalfFloatType });
      const cc = new T.CubeCamera(0.1, 80, crt);
      cc.position.copy(pos);
      const env0 = this.scene.environment, prevT = r.getRenderTarget(), fig = this._fig, fv = fig && fig.visible;
      this.scene.environment = this.envRT ? this.envRT.texture : null;
      if (fig) fig.visible = false; // figūrėlė zonde neatsispindi
      // S44 (kritika 2320): zondas pro langus (ir žaliuzių tarpus) matydavo veją / mišką – dušo stiklas, veidrodis viduje atspindėdavo lauką.
      // Fiksuojant kambario zondą lauko objektai paslepiami, fonas – neutrali dienos šviesa (langas atspindyje – šviesus, be vaizdo); zondas ir pigesnis.
      const outH = [], bg0 = this.scene.background, ls = this.ls, day = ls ? 1 - ls.night : 1;
      this.scene.traverse((o) => { if (o === this.scene || !o.visible) return; const u = o.userData || {};
        if (u.glL || /^(ground|site|env|outdoor|garden)/.test(u.stage || '') || /^(env-|gl-|terrain|tufts|siteobj|sky|tree|neigh)/.test(u.part || '') || /^(gl|sky|dangus)/i.test(o.name || '')) { o.visible = false; outH.push(o); } });
      this.scene.background = new T.Color('#c9cfd6').multiplyScalar(0.15 + 0.85 * day);
      try { cc.update(r, this.scene); } finally { if (fig) fig.visible = fv; this.scene.environment = env0; r.setRenderTarget(prevT); outH.forEach((o) => { o.visible = true; }); this.scene.background = bg0; }
      this._pm = this._pm || new T.PMREMGenerator(r);
      const t = this._pm.fromCubemap(crt.texture);
      crt.dispose();
      for (const [k, v] of this._probes) if (k.endsWith('|' + li)) { v.dispose(); this._probes.delete(k); } // senas to aukšto zondas
      this._probes.set(key, t);
      t.userData = Object.assign(t.userData || {}, { gvRoom: rm, gvPos: pos });
      return t;
    } catch (e) { console.warn('GRAFIKA-V zondas', e); return null; } finally { this._probeBusy = false; }
  }; }

  /* ---------- SSAO tik aplinkos šviesai (apytiksliai) ----------
   * P sudėjimo pasas (e3-grafika.js COMP_FS) AO daugina visą spalvą – saulės dėmė kampe irgi patamsėja. Čia (vieną kartą, sukūrus
   * pasus) AO silpninamas šviesiose vietose (tiesioginė šviesa): kampai ir tarpai po baldais tamsūs, dėmė lieka ryški. */
  { const pi = P._postInit; if (typeof pi === 'function') P._postInit = function () {
    const pp = pi.apply(this, arguments);
    // kraštų glotninimas: FXAA (P) visada; Aukštoje su diskrečia vaizdo plokšte – dar MSAA 2× scenos tekstūrai (turėklai, baldų kraštai).
    // Programiniame / integruotame GL MSAA kainuoja ~15 % (matuota) – ten neįjungiama. Rankiniu būdu: N.GV.msaa = 0 | 2 | 4.
    const gq = this.getQuality ? this.getQuality() : {}, want = N.GV && N.GV.msaa != null ? N.GV.msaa : this._gvMsaa != null ? this._gvMsaa : gq.gpu === 'gpu' ? 2 : 0;
    const ns = this.gfxLevel === 'high' && !this._gvNoMsaa ? want : 0;
    if (pp && pp.rt && (pp.rt.samples || 0) !== ns) { pp.rt.dispose(); pp.rt.samples = ns; }
    // SSAO spindulio daugiklis (viduje kampams – platesnis, švelnesnis tamsinimas)
    const am = pp && pp.aoP && pp.aoP.m;
    if (am && !am.userData.gvR) {
      am.userData.gvR = true;
      if (am.fragmentShader.includes('vec3 S = Pb + dir * radius * s;')) {
        am.uniforms.nkRadK = pp.aoP.u.nkRadK = { value: 1 };
        am.fragmentShader = am.fragmentShader.replace('uniform float radius;', 'uniform float radius; uniform float nkRadK;').replace('vec3 S = Pb + dir * radius * s;', 'vec3 S = Pb + dir * radius * nkRadK * s;').replace('float range = smoothstep(0.0, 1.0, radius / max(1e-4, abs(Pp.z - sz)));', 'float range = smoothstep(0.0, 1.0, radius * nkRadK / max(1e-4, abs(Pp.z - sz)));');
        am.needsUpdate = true;
      }
      // K7 (kritika 2125): vertikalios juostos ant lygių sienų. Priežastis – žiūrint kampu tos pačios sienos gylio taškai (24 bitų gylis,
      // pusės raiškos ėmimas) atsiduria „prieš“ ėmimo tašką ir siena užstoja pati save; Bayer 4×4 triukšmas tada nebeišsilygina (žr. glotninimą).
      // Užstojimas skaičiuojamas tik nuo taškų, esančių VIRŠ paviršiaus liestinės plokštumos (kaip horizonto / Alchemy AO): lygi plokštuma – 0.
      const o0 = 'float sz = viewPos(suv).z;', o1 = 'occ += (sz >= S.z + 0.01 + 0.003 * abs(Pp.z) ? 1.0 : 0.0) * range;';
      // TIKROJI priežastis (normalių kadras): AO – pusės raiškos, jo taško centras krenta ant 4 pilnos raiškos gylio taškų sandūros, gylis imamas
      // „artimiausio“ filtru – tai iš vieno, tai iš kito taško (apvalinimas), o x,y lieka centre. Įstrižoje sienoje padėtis šoka ½ taško gylio
      // nuolydžiu → normalė juostomis (vertikaliomis, nes vertikalioje sienoje gylis kinta tik horizontaliai). Koordinatė pritraukiama prie gylio taško centro.
      const v0 = 'vec3 viewPos(vec2 uv){ float d = texture2D(tDepth, uv).x;';
      if (am.fragmentShader.includes(v0)) am.fragmentShader = am.fragmentShader.replace(v0, 'vec3 viewPos(vec2 uv){ if (nkAoPl > 0.5) { vec2 ts = vec2(textureSize(tDepth, 0)); uv = (floor(uv * ts) + 0.5) / ts; } float d = texture2D(tDepth, uv).x;');
      if (am.fragmentShader.includes(o0) && am.fragmentShader.includes(o1)) {
        am.uniforms.nkAoPl = pp.aoP.u.nkAoPl = AOPL;
        am.fragmentShader = am.fragmentShader.replace('uniform float radius;', 'uniform float radius; uniform float nkAoPl;').replace(o0, 'vec3 Q = viewPos(suv); float sz = Q.z;')
          .replace(o1, 'float hq = dot(Q - Pp, Nn); occ += (sz >= S.z + 0.01 + 0.003 * abs(Pp.z) && (hq > 0.025 + 0.004 * abs(Pp.z) || nkAoPl < 0.5) ? 1.0 : 0.0) * range;');
        am.needsUpdate = true;
      }
    }
    // K7: gylį gerbiantis glotninimas lygino tik vienodo gylio kaimynus – kampu matomoje sienoje gylis horizontaliai kinta, todėl
    // horizontalus glotninimas „atsijungdavo“ (lieka vertikalūs dryžiai). Lyginama su plokštumos tęsiniu (gylio nuolydžiu), ne su centru.
    const bm = pp && pp.blurP && pp.blurP.m;
    if (bm && !bm.userData.gvSl) {
      bm.userData.gvSl = true;
      const b0 = 'float z0 = lin(texture2D(tDepth, vUv).x), sum = 0.0, wsum = 0.0;', b1 = 'float w = exp(-abs(z - z0) / (0.04 * z0 + 0.02))';
      if (bm.fragmentShader.includes(b0) && bm.fragmentShader.includes(b1)) {
        bm.uniforms.nkAoPl = pp.blurP.u.nkAoPl = AOPL;
        bm.fragmentShader = bm.fragmentShader.replace('uniform float far;', 'uniform float far; uniform float nkAoPl;').replace(b0, b0 + ' float zp1 = lin(texture2D(tDepth, vUv + dir / res).x), zm1 = lin(texture2D(tDepth, vUv - dir / res).x); float sl = abs(zp1 - z0) < abs(z0 - zm1) ? zp1 - z0 : z0 - zm1; sl = clamp(sl, -0.25 * z0, 0.25 * z0) * nkAoPl;')
          .replace(b1, 'float w = exp(-abs(z - z0 - sl * float(i)) / (0.04 * z0 + 0.02))');
        bm.needsUpdate = true;
      }
    }
    const m = pp && pp.compP && pp.compP.m;
    // rūkas paklonėse (lauke, rytą / vakare) ir judesio suliejimas (pirmu asmeniu bėgant) – iš gylio tekstūros, prieš tonus (HDR)
    if (m && !m.userData.gvFog) {
      m.userData.gvFog = true;
      const l0 = 'vec3 c = texture2D(tColor, vUv).rgb;', l1 = 'if (bloomK > 0.0) c += texture2D(tBloom, vUv).rgb * bloomK;';
      if (m.fragmentShader.includes(l0) && m.fragmentShader.includes(l1)) {
        Object.assign(m.uniforms, FX, SH); Object.assign(pp.compP.u, FX, SH);
        m.fragmentShader = m.fragmentShader.replace('uniform float aoK;', `uniform float aoK; uniform sampler2D nkShaft; uniform float nkShOn; uniform sampler2D nkDepth; uniform mat4 nkInvVP; uniform mat4 nkPrevVP; uniform float nkMB; uniform vec4 nkFog; uniform vec3 nkFogCol; uniform vec3 nkCam;
          vec3 nkWorld(vec2 uv, float d){ vec4 p = nkInvVP * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return p.xyz / p.w; }`)
          .replace(l0, `vec3 c = texture2D(tColor, vUv).rgb; float nkD = 1.0; vec3 nkP = nkCam; if (nkMB > 0.0 || nkFog.w > 0.0) { nkD = texture2D(nkDepth, vUv).x; nkP = nkWorld(vUv, min(nkD, 0.99999)); }
            if (nkMB > 0.0) { vec4 nkPc = nkPrevVP * vec4(nkP, 1.0); vec2 nkVel = (vUv - (nkPc.xy / nkPc.w * 0.5 + 0.5)) * nkMB; float nkL = length(nkVel);
              if (nkL > 0.0008) { nkVel *= min(1.0, 0.012 / nkL); vec3 nkA = c; for (int i = 1; i < 6; i++) nkA += texture2D(tColor, vUv - nkVel * float(i) / 5.0).rgb; c = nkA / 6.0; } }`)
          .replace(l1, l1 + `
            if (nkShOn > 0.5) c += texture2D(nkShaft, vUv).rgb;
            if (nkFog.w > 0.0) { vec3 nkR = nkP - nkCam; float nkDist = length(nkR); if (nkD >= 0.99999) { nkR = normalize(nkR) * 400.0; nkDist = 400.0; }
              float nkY0 = nkCam.y - nkFog.y, nkY1 = nkCam.y + nkR.y - nkFog.y, nkK = nkFog.z, nkDy = nkY1 - nkY0;
              float nkI = abs(nkDy) > 0.01 ? (exp(-nkK * max(nkY0, 0.0)) - exp(-nkK * max(nkY1, 0.0))) / (nkK * nkDy) * nkDist : exp(-nkK * max(nkY0, 0.0)) * nkDist;
              float nkF = (1.0 - exp(-nkFog.x * max(nkI, 0.0))) * nkFog.w; c = mix(c, nkFogCol, clamp(nkF, 0.0, 0.7)); }`);
        m.needsUpdate = true;
      }
    }
    // spalvų korekcija po tonų: sodrumas, kontrastas (apie 18 % pilką), šešėlių / šviesių vietų atspalviai (split toning)
    if (m && !m.userData.gvGrade) {
      m.userData.gvGrade = true;
      const tl = 'c = tm < 0.5 ? NamasNeutral(c) : tm < 1.5 ? NamasAgX(c) : ACESFilmicToneMapping(c);';
      if (m.fragmentShader.includes(tl)) {
        Object.assign(m.uniforms, GRADE); Object.assign(pp.compP.u, GRADE);
        m.fragmentShader = m.fragmentShader.replace('uniform float aoK;', 'uniform float aoK; uniform float nkSat; uniform float nkCon; uniform vec3 nkSh; uniform vec3 nkHi; uniform vec2 nkGreen;')
          .replace(tl, tl + ` { float nkGr = max(0.0, c.g - max(c.r, c.b)); c.r += nkGr * nkGreen.x; c.g -= nkGr * nkGreen.y; float nkL = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(nkL), c, nkSat); c = 0.18 * pow(max(c, vec3(0.0)) / 0.18, vec3(nkCon)); float nkW = smoothstep(0.02, 0.5, nkL); c *= mix(nkSh, nkHi, nkW); }`);
        m.needsUpdate = true;
      }
    }
    if (m && !m.userData.gvAo) {
      m.userData.gvAo = true;
      const a = 'if (aoK > 0.0) { float a = texture2D(tAo, vUv).r; c *= mix(1.0, a, aoK); }';
      if (m.fragmentShader.includes(a)) {
        m.fragmentShader = m.fragmentShader.replace(a, 'if (aoK > 0.0) { float a = texture2D(tAo, vUv).r; float lu = dot(c, vec3(0.2126, 0.7152, 0.0722)) * toneMappingExposure; a = pow(a, nkAoPow); c *= mix(1.0, a, aoK * (1.0 - 0.8 * smoothstep(1.8, 4.5, lu))); }');
        m.uniforms.nkAoPow = pp.compP.u.nkAoPow = { value: 1 };
        m.fragmentShader = m.fragmentShader.replace('uniform float aoK;', 'uniform float aoK; uniform float nkAoPow;');
        m.needsUpdate = true;
      }
    }
    return pp;
  }; }

  /** Langų (stiklo) plotas / grindų plotas → 0,6–1 (≥ 1/8 grindų ploto, kaip normose – 1). */
  P._gvRoomK = function (rm) {
    if (!rm || !this.p) return 1;
    try {
      const G = N.G, g = N.levelGeom(this.p, rm.level);
      let wa = 0;
      for (const at of g.openings) {
        if (!at.wall || !at.wall.ext || (at.o.kind !== 'window' && !/glass|alu|slid|terr/.test(String(at.o.type || at.o.style || '')))) continue;
        const wl = at.wall, L = G.dist(wl.a, wl.b), u = [(wl.b[0] - wl.a[0]) / L, (wl.b[1] - wl.a[1]) / L], c = [wl.a[0] + u[0] * at.along, wl.a[1] + u[1] * at.along], n = [-u[1], u[0]];
        if (G.inPoly([c[0] + n[0] * 40, c[1] + n[1] * 40], rm.pts) || G.inPoly([c[0] - n[0] * 40, c[1] - n[1] * 40], rm.pts)) wa += (at.o.w || 100) * (at.o.h || 120);
      }
      let A = 0; const P2 = rm.pts; for (let i = 0; i < P2.length; i++) { const a = P2[i], b = P2[(i + 1) % P2.length]; A += a[0] * b[1] - b[0] * a[1]; }
      A = Math.abs(A) / 2;
      return A > 0 ? clamp((wa / A) * 8, 0.6, 1) : 1;
    } catch (e) { return 1; }
  };

  /* ---------- Šviesos plyšiai (kritikas 4c9a) ----------
   * three.js šešėlių žemėlapį pagal nutylėjimą piešia galinėmis sienelėmis (shadowSide = BackSide). Viduje sienos vidaus paviršius,
   * angų šlaitai ir sandūros tada turi tą patį gylį kaip šešėlio žemėlapis – ties kampais ir virš langų prasisunkia baltos šviesos
   * linijos. Vidaus režime nepermatomi šešėlį metantys paviršiai piešiami abiem pusėmis (DoubleSide) – artimiausias saulei
   * paviršius uždengia viską už jo. Tai tik šešėlių paso būsena (šeideriai neperkompiliuojami); išėjus – grąžinama. */
  P._gvShadowSide = function (on) {
    const seen = new Set();
    this.scene.traverse((o) => {
      if (!o.isMesh || !o.castShadow || !o.material) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!m || seen.has(m) || m.transparent) continue;
        seen.add(m);
        const u = m.userData || (m.userData = {});
        if (on) { if (!u.gvSS) { u.gvSS = { v: m.shadowSide }; m.shadowSide = T.DoubleSide; } }
        else if (u.gvSS) { m.shadowSide = u.gvSS.v; delete u.gvSS; }
      }
    });
    if (this.sun) this.sun.shadow.needsUpdate = true;
    if (this.sunNear) this.sunNear.shadow.needsUpdate = true;
    (this.lampLights || []).forEach((L) => { if (L.castShadow) L.shadow.needsUpdate = true; });
  };
  // perstačius sceną viduje – naujoms medžiagoms irgi
  { const rb = P.rebuild; if (typeof rb === 'function') P.rebuild = function () { const r = rb.apply(this, arguments); if (this._gv && this._gv.k > 0.5) this._gvShadowSide(true); return r; }; }

  /* ---------- Baltos lubos (kritikas 4c9a) ----------
   * Lubos žiūri žemyn, todėl aplinkos šviesą (IBL) ima iš apatinės dangaus pusės – ji ruda (žemė, #8f8676), ir lubos atrodo rudos.
   * Viduje dieną, kai aplinka – dangus (Žema / Vidutinė be zondo), naudojama neutrali „kambario“ aplinka: šviesios sienos ir lubos,
   * šiek tiek šiltesnės grindys. Sukuriama vieną kartą (PMREM, kaip P dangaus aplinka). Naktį – dangaus (tamsi) aplinka. */
  P._gvNeutralEnv = function () {
    if (this._gvNeu !== undefined) return this._gvNeu;
    try {
      const es = new T.Scene();
      const m = new T.ShaderMaterial({
        side: T.BackSide, depthWrite: false,
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec3 vP; void main(){ float y = vP.y; vec3 top = vec3(0.86, 0.85, 0.83), mid = vec3(0.80, 0.79, 0.77), flo = vec3(0.62, 0.56, 0.50); vec3 c = y > 0.0 ? mix(mid, top, smoothstep(0.0, 0.7, y)) : mix(mid, flo, smoothstep(0.0, 0.5, -y)); gl_FragColor = vec4(c, 1.0); }',
      });
      es.add(new T.Mesh(new T.SphereGeometry(50, 32, 16), m));
      this._pm = this._pm || new T.PMREMGenerator(this.renderer);
      this._gvNeu = this._pm.fromScene(es, 0.04);
      m.dispose();
    } catch (e) { console.warn('GRAFIKA-V aplinka', e); this._gvNeu = null; }
    return this._gvNeu;
  };
  { const pe = P._probeEnv; if (typeof pe === 'function') P._probeEnv = function () {
    const r = pe.apply(this, arguments);
    const g = this._gv, ls = this.ls;
    if (g && g.k > 0.5 && this.envRT && this.scene.environment === this.envRT.texture && (!ls || ls.night < 0.3)) {
      const n = this._gvNeutralEnv();
      if (n) this.scene.environment = n.texture;
    } else if (this._gvNeu && this.scene.environment === this._gvNeu.texture && !(g && g.k > 0.5)) this.scene.environment = this.envRT ? this.envRT.texture : null;
    return r;
  }; }
  { const d0 = P.dispose; P.dispose = function () { if (this._gvNeu) { this._gvNeu.dispose(); this._gvNeu = null; } return d0 ? d0.apply(this, arguments) : undefined; }; }

  /* ---------- Matomas paros laiko slankiklis 3D vaizde (savininko prašymas) ----------
   * Maža kortelė 3D vaizdo apačioje dešinėje: saulė / mėnulis, valanda, slankiklis 5:00–23:30. Telefone (≤ 700 px) nerodoma
   * (ten – grafikos langelyje). Valanda sinchronizuojama su setDaylight (pvz. „saulė pro langus“ įėjus į kambarį). */
  P._gvClockUI = function () {
    if (this._gvClk !== undefined) return this._gvClk;
    const host = document.getElementById('v3') || (this.renderer && this.renderer.domElement.parentElement);
    if (!host || !this.setUserHour) return (this._gvClk = null);
    const tt = (x) => (N.t ? N.t(x) : x);
    const el = document.createElement('div');
    el.id = 'v3clock';
    el.className = 'gv-clock';
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', tt('Paros laikas'));
    el.style.cssText = 'position:absolute;right:10px;bottom:10px;z-index:4;display:flex;align-items:center;gap:6px;padding:4px 8px;border-radius:8px;background:rgba(255,255,255,.86);box-shadow:0 1px 4px rgba(0,0,0,.18);font:12px/1.2 system-ui,sans-serif;color:#222;pointer-events:auto';
    el.innerHTML = `<span class="gv-ic" aria-hidden="true">☀</span><output class="gv-h" style="min-width:36px;font-variant-numeric:tabular-nums">14:00</output><input type="range" min="5" max="23.5" step="0.25" aria-label="${tt('Paros laikas (saulė, vakaras su šviestuvais)')}" title="${tt('Paros laikas: saulė pro langus, vakare – šviestuvai')}" style="width:120px">`;
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.appendChild(el);
    const inp = el.querySelector('input');
    inp.addEventListener('input', () => { this.setUserHour(+inp.value); });
    ['pointerdown', 'wheel', 'keydown', 'click'].forEach((ev) => el.addEventListener(ev, (e) => e.stopPropagation()));
    this._gvClk = el;
    this._gvClockSync();
    return el;
  };
  P._gvClockSync = function () {
    const el = this._gvClk;
    if (!el) return;
    const d = this.daylight || { hour: 14 }, night = this.ls ? this.ls.night : 0;
    el.hidden = (window.innerWidth || 1000) <= 700;
    el.querySelector('.gv-h').textContent = fmtH(d.hour);
    el.querySelector('.gv-ic').textContent = night > 0.5 ? '☾' : '☀';
    const inp = el.querySelector('input');
    if (document.activeElement !== inp) inp.value = d.hour;
  };
  { const sd = P.setDaylight; P.setDaylight = function () { if (this._gv) this._gv.dlT = performance.now(); const r = sd.apply(this, arguments); try { this._gvClockSync(); } catch (e) { /* UI dar nėra */ } return r; }; }
  { const sp = P.setProject; if (typeof sp === 'function') P.setProject = function () { const r = sp.apply(this, arguments); try { this._gvClockUI(); this._gvClockSync(); } catch (e) { console.warn('GRAFIKA-V laikrodis', e); } return r; }; }
  { const d0 = P.dispose; P.dispose = function () { if (this._gvClk) { this._gvClk.remove(); this._gvClk = undefined; } return d0 ? d0.apply(this, arguments) : undefined; }; }

  /* ---------- Atspindžių sistema: kambario zondas su dėžės projekcija (blizgios / epoksidinės grindys, plytelės, stiklas, chromas) ----------
   * Vidutinė / Aukšta: zondas (kubinė kamera 128 px → PMREM) kambario centre, 1,5 m virš grindų, perkuriamas įėjus į kitą kambarį.
   * Blizgioms medžiagoms atspindžio kryptis pataisoma pagal kambario dėžę (parallax-corrected cubemap): atspindys „prisega“ prie
   * tikrų sienų, langų ir baldų, o ne plaukioja begalybėje. Žemoje – neutrali kambario aplinka (be zondo, be dėžės).
   * API (→ A / I): medžiaga su `material.userData.atspindys = true` (arba `N.GV.atspindys(material)`) – įtraukiama; automatiškai –
   * stiklas, grindys iš plytelių / marmuro / akmens / epoksido (N.MAT[r.floor]), daiktai su roughness ≤ 0,15. Medžiagos blizgumą
   * (roughness / roughnessMap) nustato medžiagos savininkas – sistema tik duoda teisingą atspindį. Vienkartinis perkompiliavimas
   * užregistruotai medžiagai; kadro kaina – keli ALU veiksmai atspindžio skaičiavime. */
  const BOX = { nkBoxMin: { value: new T.Vector3() }, nkBoxMax: { value: new T.Vector3() }, nkProbe: { value: new T.Vector3() }, nkBoxOn: { value: 0 } };
  const BOX_LINE = 'reflectVec = inverseTransformDirection( reflectVec, viewMatrix );';
  const BOX_GLSL = BOX_LINE + `
			if ( nkBoxOn > 0.5 ) {
				vec3 nkW = cameraPosition + ( vec4( - vViewPosition, 0.0 ) * viewMatrix ).xyz;
				vec3 nkR = reflectVec + vec3( 1e-5 );
				vec3 nkF = max( ( nkBoxMax - nkW ) / nkR, ( nkBoxMin - nkW ) / nkR );
				float nkT = min( min( nkF.x, nkF.y ), nkF.z );
				if ( nkT > 0.0 ) reflectVec = normalize( nkW + reflectVec * nkT - nkProbe );
			}`;
  function gvBoxPatch(m) {
    m.userData.gvBox = true;
    const chunk = T.ShaderChunk.envmap_physical_pars_fragment;
    if (!chunk || !chunk.includes(BOX_LINE)) return;
    const ob0 = m.onBeforeCompile, ck0 = m.customProgramCacheKey;
    m.onBeforeCompile = function (sh, r) {
      if (ob0) ob0.call(this, sh, r);
      Object.assign(sh.uniforms, BOX);
      sh.fragmentShader = sh.fragmentShader.replace('#include <envmap_physical_pars_fragment>',
        'uniform vec3 nkBoxMin; uniform vec3 nkBoxMax; uniform vec3 nkProbe; uniform float nkBoxOn;\n' + chunk.replace(BOX_LINE, BOX_GLSL));
    };
    m.customProgramCacheKey = function () { return (ck0 ? ck0.call(this) : '') + '|gvBox'; };
    m.needsUpdate = true;
  }
  const GLOSS_TEX = { tile: 1, marble: 1, stone: 1 };
  P._gvGlossy = function (o, m) {
    if (!m.isMeshStandardMaterial) return false;
    const u = m.userData || {};
    if (u.atspindys) return true;
    if (m.customProgramCacheKey && m.customProgramCacheKey() === 'fresnelGlass') return true;
    if (m.isMeshPhysicalMaterial && m.clearcoat > 0) return true; // A: epoksidas, lakuotas parketas, teracas (skaidrus lakas)
    const ud = o.userData || {}, part = ud.part || (o.parent && o.parent.userData && o.parent.userData.part) || '';
    if (/^(env-|gl-|det-|terrain|tufts|siteobj|roof|exproof|facade)/.test(part)) return false;
    if (part === 'floor' && ud.pick && this.p) {
      const r = this.p.rooms.find((q) => q.id === ud.pick.id), fm = r && N.MAT && N.MAT[r.floor];
      return !!(fm && (GLOSS_TEX[fm.tex] || /epox|epoks|poliruot|blizg|gloss/i.test(fm.id + ' ' + (fm.name || ''))));
    }
    return part === 'item' && m.roughness <= 0.15 && !m.roughnessMap;
  };
  N.GV = Object.assign(N.GV || {}, { box: BOX, atspindys: (m) => { if (m) { m.userData.atspindys = true; if (!m.userData.gvBox) gvBoxPatch(m); } return m; } });
  // dėžė ir zondo vieta – kai aplinka yra šio kambario zondas
  { const pe = P._probeEnv; if (typeof pe === 'function') P._probeEnv = function () {
    const r = pe.apply(this, arguments);
    const env = this.scene.environment, ud = env && this._probes ? [...this._probes.values()].find((t) => t.texture === env) : null;
    const rm = ud && ud.userData && ud.userData.gvRoom;
    if (rm && this.p && this._gv && this._gv.k > 0.5) {
      if (BOX.nkBoxOn.value !== 1 || this._gvBoxRoom !== rm) {
        const b = N.G.bbox(rm.pts), z0 = M(N.levelZ(this.p, rm.level));
        let h = 2.8; try { const z1 = N.levelZ(this.p, rm.level + 1); if (isFinite(z1) && z1 > N.levelZ(this.p, rm.level)) h = Math.min(4, M(z1) - z0 - 0.25); } catch (e) { /* aukšto nėra */ }
        BOX.nkBoxMin.value.set(M(b.x0), z0, M(b.y0)); BOX.nkBoxMax.value.set(M(b.x1), z0 + h, M(b.y1));
        BOX.nkProbe.value.copy(ud.userData.gvPos); BOX.nkBoxOn.value = 1; this._gvBoxRoom = rm;
      }
    } else if (BOX.nkBoxOn.value) { BOX.nkBoxOn.value = 0; this._gvBoxRoom = null; }
    return r;
  }; }

  /* ---------- Mikro paviršius: audinio pynė ir tinko nelygumai (procedūrinė normalė, be tekstūrų) ----------
   * Sofos, kilimai, lovos (matiniai daiktai be normal map) – pynė (~1,2 cm) ir ~4 cm netolygumas, sienos ir lubos be normal map – labai subtilus tinkas.
   * Tik Vidutinė / Aukšta viduje (DET.on); toli – išnyksta (pagal fwidth, be mirgėjimo). Medžiagų spalvos / tekstūros nekeičiamos –
   * tik šviesos kryptis paviršiuje; tikras medžiagas (normal map) daro jų savininkai (I / A). */
  const DET = { nkDetOn: { value: 0 } };
  const DET_GLSL = `
	#ifdef NK_DET
	if ( nkDetOn > 0.5 ) {
		vec3 nkW = cameraPosition + ( vec4( - vViewPosition, 0.0 ) * viewMatrix ).xyz;
		vec3 nkWN = abs( inverseTransformDirection( normal, viewMatrix ) );
		int nkAx = nkWN.x > nkWN.y && nkWN.x > nkWN.z ? 0 : ( nkWN.y > nkWN.z ? 1 : 2 );
		vec2 nkU = nkAx == 0 ? nkW.zy : ( nkAx == 1 ? nkW.xz : nkW.xy );
		vec2 nkG;
		#if NK_DET == 1
			float nkF = 520.0; // pynė ~1,2 cm
			vec2 nkA = nkU * nkF;
			nkG = vec2( cos( nkA.x ) * sin( nkA.y ), sin( nkA.x ) * cos( nkA.y ) ) * 0.3;
			nkG += vec2( sin( nkU.y * 140.0 + sin( nkU.x * 97.0 ) * 2.0 ), cos( nkU.x * 151.0 + sin( nkU.y * 89.0 ) * 2.0 ) ) * 0.09; // ~4 cm netolygumas
		#else
			float nkF = 160.0; // tinkas ~4 cm ir ~1 cm
			nkG = vec2( sin( nkU.x * 61.0 + sin( nkU.y * 47.0 ) * 2.0 ), cos( nkU.y * 53.0 + sin( nkU.x * 39.0 ) * 2.0 ) ) * 0.025
				+ vec2( sin( nkU.x * nkF + cos( nkU.y * 131.0 ) * 3.0 ), cos( nkU.y * nkF + sin( nkU.x * 117.0 ) * 3.0 ) ) * 0.018;
		#endif
		float nkFade = clamp( 1.0 - length( fwidth( nkU ) ) * nkF * 0.2, 0.0, 1.0 );
		vec3 nkGW = nkAx == 0 ? vec3( 0.0, nkG.y, nkG.x ) : ( nkAx == 1 ? vec3( nkG.x, 0.0, nkG.y ) : vec3( nkG.x, nkG.y, 0.0 ) );
		vec3 nkGV = ( viewMatrix * vec4( nkGW, 0.0 ) ).xyz;
		normal = normalize( normal - ( nkGV - normal * dot( nkGV, normal ) ) * nkFade );
	}
	#endif`;
  // audinio / tinko albedo ir šiurkštumo raštas (aplinkos šviesoje normalė beveik nematoma – pynę rodo spalvos ir blizgumo kaita)
  const DET_ALB = `
	#ifdef NK_DET
	if ( nkDetOn > 0.5 ) {
		vec3 nkW2 = cameraPosition + ( vec4( - vViewPosition, 0.0 ) * viewMatrix ).xyz;
		vec3 nkN2 = abs( inverseTransformDirection( normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) ), viewMatrix ) );
		vec2 nkU2 = nkN2.x > nkN2.y && nkN2.x > nkN2.z ? nkW2.zy : ( nkN2.y > nkN2.z ? nkW2.xz : nkW2.xy );
		#if NK_DET == 1
			vec2 nkA2 = nkU2 * 520.0;
			float nkH = sin( nkA2.x ) * sin( nkA2.y );
			float nkM = sin( nkU2.x * 97.0 + sin( nkU2.y * 71.0 ) * 2.0 ) * cos( nkU2.y * 83.0 + sin( nkU2.x * 59.0 ) * 2.0 );
			float nkFa = clamp( 1.0 - length( fwidth( nkU2 ) ) * 520.0 * 0.2, 0.0, 1.0 );
			diffuseColor.rgb *= 1.0 + ( 0.14 * nkH * nkFa + 0.06 * nkM );
			roughnessFactor = clamp( roughnessFactor + 0.06 * nkH * nkFa, 0.0, 1.0 );
		#else
			float nkM = sin( nkU2.x * 61.0 + sin( nkU2.y * 47.0 ) * 2.0 ) * cos( nkU2.y * 53.0 + sin( nkU2.x * 39.0 ) * 2.0 );
			diffuseColor.rgb *= 1.0 + 0.02 * nkM;
		#endif
	}
	#endif`;
  function gvDetPatch(m, kind) {
    const ob0 = m.onBeforeCompile, ck0 = m.customProgramCacheKey;
    m.defines = Object.assign(m.defines || {}, { NK_DET: kind });
    m.onBeforeCompile = function (sh, r) {
      if (ob0) ob0.call(this, sh, r);
      Object.assign(sh.uniforms, DET);
      sh.fragmentShader = 'uniform float nkDetOn;\n' + sh.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + DET_ALB).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + DET_GLSL);
    };
    m.customProgramCacheKey = function () { return (ck0 ? ck0.call(this) : '') + '|gvDet' + kind; };
    m.needsUpdate = true;
  }
  /** 1 – audinys, 2 – tinkas, 0 – nieko. */
  P._gvDetKind = function (o, m) {
    if (!m.isMeshStandardMaterial || m.normalMap || m.transparent || m.isMeshPhysicalMaterial && m.transmission > 0) return 0;
    if (this.gfxLevel === 'low') return 0; // Žemoje nepatcinama (pasikeitus lygiui – patikrinama iš naujo)
    const ud = o.userData || {}, part = ud.part || (o.parent && o.parent.userData && o.parent.userData.part) || '';
    if (part === 'item' && m.roughness >= 0.75 && m.metalness < 0.1) return 1;
    if (part === 'wall' || part === 'finish' || part === 'ceil') return 2;
    return 0;
  };
  { const al = P._applyLevel; if (typeof al === 'function') P._applyLevel = function () { const r = al.apply(this, arguments); this.scene && this.scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => { if (m && m.userData && m.userData.gvDet === 0) delete m.userData.gvDet; }); }); if (this._gv) this._gv.envStale = true; return r; }; }

  /* ---------- Atšokusi šviesa nuo saulės dėmės (pigi: viena taškinė šviesa be šešėlio) ----------
   * Šviesa sukuriama prieš pirmą scenos statybą (kaip P kokybės nustatymas) – kitaip visos medžiagos persikompiliuotų.
   * Viduje dieną padedama ties saulės dėmės centru, 6 cm po grindų paviršiumi (spindulys iš kambario langų pagal saulės kryptį), spalva – grindų ×
   * saulės, stiprumas pagal dėmės plotą ir saulę; lauke ir naktį – 0. */
  P._gvBounceLight = function () {
    if (this._gvBL || !this.scene) return this._gvBL;
    const L = (this._gvBL = new T.PointLight('#ffd9b0', 0, 4.5, 2));
    L.name = 'gv-atsoka';
    this.scene.add(L);
    return L;
  };
  { const sp = P.setProject; if (typeof sp === 'function') P.setProject = function () { this._gvBounceLight(); return sp.apply(this, arguments); }; }
  P._gvBounceUpdate = function () {
    const L = this._gvBL, g = this._gv;
    if (!L || !g) return;
    const ls = this.ls, day = ls ? 1 - ls.night : 1;
    const rm = g.room, key = rm && g.k > 0.5 && day > 0.3 && !this._moon ? (rm.id || '') + '|' + this.sunDir.toArray().map((v) => v.toFixed(3)).join() : '';
    if (key === g.bKey) return;
    g.bKey = key;
    if (!key) { if (L.intensity) { L.intensity = 0; this.dirty = true; } return; }
    // dėmės centras: langų centrai + saulės spindulys žemyn iki grindų (vidurkis pagal plotą)
    const p = this.p, G = N.G, z0 = M(N.levelZ(p, rm.level)), d = this.sunDir;
    let sx = 0, sz = 0, sa = 0;
    try {
      const geo = N.levelGeom(p, rm.level);
      for (const at of geo.openings) {
        if (!at.wall || !at.wall.ext || at.o.kind !== 'window') continue;
        const wl = at.wall, Lw = G.dist(wl.a, wl.b), u = [(wl.b[0] - wl.a[0]) / Lw, (wl.b[1] - wl.a[1]) / Lw], c = [wl.a[0] + u[0] * at.along, wl.a[1] + u[1] * at.along];
        const n = [-u[1], u[0]], ins = G.inPoly([c[0] - n[0] * 40, c[1] - n[1] * 40], rm.pts) ? [-n[0], -n[1]] : G.inPoly([c[0] + n[0] * 40, c[1] + n[1] * 40], rm.pts) ? n : null;
        if (!ins) continue;
        const facing = -(d.x * ins[0] + d.z * ins[1]); // saulė šviečia į kambarį
        if (facing <= 0.05 || d.y <= 0.05) continue;
        const hy = M((at.o.sill || 90) + (at.o.h || 120) / 2), t = hy / d.y; // nuo lango centro iki grindų
        const fx = M(c[0]) - d.x * t, fz = M(c[1]) - d.z * t;
        if (!G.inPoly([fx * 100, fz * 100], rm.pts)) continue;
        const a = M(at.o.w || 100) * M(at.o.h || 120) * facing;
        sx += fx * a; sz += fz * a; sa += a;
      }
    } catch (e) { sa = 0; }
    if (sa <= 0) { L.intensity = 0; this.dirty = true; return; }
    L.position.set(sx / sa, z0 - 0.06, sz / sa); // po grindų paviršiumi: grindų neapšviečia (jokio karšto taško), tik sienas, baldus, lubas iš apačios
    const fc = g.floorC || new T.Color('#c9a27a');
    L.color.copy(fc).lerp(new T.Color('#ffffff'), 0.55).multiply(this.sun.color); // šiltas, bet ne smėlio (S7)
    L.intensity = Math.min(6, 2.2 * sa) * clamp(this.sun.intensity / 6, 0, 1.4) * day;
    this.dirty = true;
  };
  { const rm0 = P._renderMain; P._renderMain = function () { try { const g = this._gv; DET.nkDetOn.value = g && g.k > 0.5 && this.gfxLevel !== 'low' && !this._gvNoDet ? 1 : 0; /* _gvNoDet – palyginimo kadrams */ this._gvBounceUpdate(); } catch (e) { /* tik kosmetika */ } return rm0.apply(this, arguments); }; }

  /* ---------- Vakaro šviesos kambariuose: nakties lempelės ir LED po virtuvės spintelėmis ----------
   * P šviestuvų sąrašas (_collectLamps) atpažįsta lubinius, pakabinamus, toršerus ir lauko šviestuvus. Papildomai (ta pati P šviesų
   * kaupykla – artimiausi kamerai gauna tikras šviesas ir šešėlius, stiprumas pagal nakties dalį):
   *  – naktinio staliuko lempelė (I modelyje `nightstand` – lampSmall) ir stalo / naktinės lempos – šilta, silpna (~180 lm);
   *  – LED juosta po viršutinėmis virtuvės spintelėmis (`kit-upper`, švytinti juostelė jau I modelyje) – šviesa į stalviršį. */
  const NIGHT_LAMP = /^(nightstand|bedside|lamp-table|table-lamp|desk-lamp|lamp-desk|lamp-bed)/;
  { const cl = P._collectLamps; if (typeof cl === 'function') P._collectLamps = function () {
    const r = cl.apply(this, arguments);
    try {
      const p = this.p, out = this.lamps || [];
      if (p && p.items) {
        let add = 0;
        for (const it of p.items) {
          const def = N.ITEMS && N.ITEMS[it.cat];
          if (!def) continue;
          const z0 = M(N.levelZ(p, it.level));
          if (NIGHT_LAMP.test(it.cat)) {
            const h = M(it.h || def.h || 55);
            out.push({ x: M(it.x), y: z0 + h + 0.2, z: M(it.y), level: it.level, kind: 'floor', power: 1.1, color: '#ffc27a', gv: 'naktine' }); add++;
          } else if (it.cat === 'kit-upper') {
            const zb = M(it.z != null ? it.z : def.z != null ? def.z : 145);
            const w = M(it.w || def.w || 180);
            out.push({ x: M(it.x), y: z0 + zb - 0.03, z: M(it.y), level: it.level, kind: 'floor', power: N.clamp(0.8 + w * 0.7, 1, 3), color: '#ffe9cc', gv: 'led' }); add++;
          }
        }
        if (add) { this.lamps = out; if (this.lampLights && this.lampLights.length) this._assignLamps(); }
      }
    } catch (e) { console.warn('GRAFIKA-V šviestuvai', e); }
    return r;
  }; }

  /* ---------- Šviesa nepereina pro sienas: šviestuvų atranka pagal kambarį ----------
   * P skiria 10 tikrų šviesų artimiausiems kamerai šviestuvams – ir gretimų kambarių, ir lauko: jos be šešėlių šviečia kiaurai sienas.
   * Ėjimo režime kambaryje: tikras šviesas gauna tik šio kambario šviestuvai (artimiausi 10, kiti – tik švytintys gaubtai,
   * P _nightMats) ir kambarių, sujungtų durimis ar anga, šviestuvai 50 % galios (šviesa „pro duris“). Lauko – ne. */
  P._gvDoorRooms = function (rm) {
    const key = rm && (this.ctx || 0) + '|' + (rm.id || this.p.rooms.indexOf(rm));
    if (!rm) return [];
    if (this._gvDR && this._gvDR.key === key) return this._gvDR.list;
    const G = N.G, out = [];
    try {
      const geo = N.levelGeom(this.p, rm.level);
      const others = this.p.rooms.filter((q) => q !== rm && q.level === rm.level && !N.isOutdoor(q) && q.pts && q.pts.length >= 3);
      for (const at of geo.openings) {
        if (!at.wall || (at.o.kind !== 'door' && at.o.kind !== 'opening' && at.o.kind !== 'arch')) continue;
        const wl = at.wall, Lw = G.dist(wl.a, wl.b), u = [(wl.b[0] - wl.a[0]) / Lw, (wl.b[1] - wl.a[1]) / Lw], c = [wl.a[0] + u[0] * at.along, wl.a[1] + u[1] * at.along], n = [-u[1], u[0]];
        const pa = [c[0] + n[0] * 40, c[1] + n[1] * 40], pb = [c[0] - n[0] * 40, c[1] - n[1] * 40];
        const inA = G.inPoly(pa, rm.pts), inB = G.inPoly(pb, rm.pts);
        if (inA === inB) continue;
        const q = others.find((r2) => G.inPoly(inA ? pb : pa, r2.pts));
        if (q && !out.includes(q)) out.push(q);
      }
    } catch (e) { /* geometrija – ne šiam kadrui */ }
    this._gvDR = { key, list: out };
    return out;
  };
  { const as0 = P._assignLamps; if (typeof as0 === 'function') P._assignLamps = function () {
    const rm = this.mode === 'walk' && this._gvInside && this._gvInside() ? this._gvRoom() : null;
    const all = this.lamps;
    if (!rm || !Array.isArray(all) || !all.length) return as0.apply(this, arguments);
    const G = N.G, nb = this._gvDoorRooms(rm);
    if (this._gvLampSrc !== all) { this._gvLampSrc = all; this._gvHalf = new Map(); }
    const half = (l) => { let c = this._gvHalf.get(l); if (!c) { c = Object.assign({}, l, { power: l.power * 0.5 }); this._gvHalf.set(l, c); } return c; };
    const sel = [];
    for (const l of all) {
      if (l.kind === 'out' || l.kind === 'wall' || l.level !== rm.level) continue;
      const pt = [l.x * 100, l.z * 100];
      if (G.inPoly(pt, rm.pts)) sel.push(l);
      else if (nb.some((q) => G.inPoly(pt, q.pts))) sel.push(half(l));
    }
    this.lamps = sel;
    try { return as0.apply(this, arguments); } finally { this.lamps = all; }
  }; }

  /* ---------- Vidus iš lauko: pro langus nematomi baldai nepiešiami ----------
   * Kamera lauke (orbita / iš viršaus be „Be stogo“, ne „Viduje“): vidaus daiktai, esantys toliau nei 3,5 m nuo savo kambario
   * išorinio lango / stiklinių durų, kuris atsuktas į kamerą (ar kambaryje be langų), šiame kadre nepiešiami (kaip P LOD – po kadro grąžinama).
   * Kambariai prie langų lieka; vidaus šviestuvų šviesas lauke P jau išjungia, langai vakare švyti (P _nightMats). Nuotraukos, video,
   * PDF vaizdai piešiami savais keliais – visa detalė. */
  const OUT_KEEP = 350; // cm nuo lango
  P._gvOutList = function () {
    const ctx = this.ctx, p = this.p;
    if (this._gvOut && this._gvOut.ctx === ctx) return this._gvOut;
    const G = N.G, list = [], W = [];
    try {
      const wins = new Map(); // aukštas → [lango indeksas W]
      for (const L of p.levels || []) {
        let geo; try { geo = N.levelGeom(p, L.idx); } catch (e) { continue; }
        const arr = [];
        for (const at of geo.openings) {
          if (!at.wall || !at.wall.ext) continue;
          const glassy = at.o.kind === 'window' || /glass|alu|slid|terr|stikl/.test(String(at.o.type || at.o.style || ''));
          if (!glassy) continue;
          const wl = at.wall, Lw = G.dist(wl.a, wl.b), u = [(wl.b[0] - wl.a[0]) / Lw, (wl.b[1] - wl.a[1]) / Lw], c = [wl.a[0] + u[0] * at.along, wl.a[1] + u[1] * at.along];
          let n = [-u[1], u[0]];
          const rooms = p.rooms.filter((q) => q.level === L.idx && !N.isOutdoor(q) && q.pts);
          let rm = rooms.find((q) => G.inPoly([c[0] - n[0] * 40, c[1] - n[1] * 40], q.pts));
          if (!rm) { rm = rooms.find((q) => G.inPoly([c[0] + n[0] * 40, c[1] + n[1] * 40], q.pts)); n = [-n[0], -n[1]]; } // n – į lauką
          W.push({ c, n, rm, half: (at.o.w || 100) / 2, y: M(N.levelZ(p, L.idx)) + 1.2 });
          arr.push(W.length - 1);
        }
        wins.set(L.idx, arr);
      }
      const byId = new Map(p.items.map((it) => [it.id, it]));
      // null – visada matomas (lauke / ne kambaryje); [] – niekada (toli nuo langų); [i…] – matomas, jei bent vienas langas i atsuktas į kamerą
      const near = (it) => {
        if (!it) return null;
        const rm = p.rooms.find((q) => q.level === it.level && q.pts && G.inPoly([it.x, it.y], q.pts));
        if (!rm || N.isOutdoor(rm)) return null;
        const def = N.ITEMS && N.ITEMS[it.cat];
        if (def && def.outdoor) return null;
        return (wins.get(it.level) || []).filter((i) => W[i].rm === rm && G.dist(W[i].c, [it.x, it.y]) < OUT_KEEP + W[i].half);
      };
      for (const o of this.root.children) {
        const ud = o.userData || {}, pk = ud.pick;
        if (!(pk && pk.kind === 'item') && ud.part !== 'item') continue;
        let ws;
        if (o.isInstancedMesh || (ud.instIds && ud.instIds.length)) {
          if (!ud.instIds) continue;
          const all = ud.instIds.map((id) => near(byId.get(id)));
          if (all.some((x) => x === null)) continue;
          ws = [...new Set([].concat(...all))];
        } else if (pk && pk.id) { ws = near(byId.get(pk.id)); if (ws === null) continue; } else continue;
        list.push({ o, ws });
      }
    } catch (e) { console.warn('GRAFIKA-V vidus iš lauko', e); }
    this._gvOut = { ctx, list, W };
    return this._gvOut;
  };
  { const rm1 = P._renderMain; P._renderMain = function () {
    // GRAFIKA LAUKAS (i2-gl-g-nasumas.js) daro tą patį griežčiau (≤ 1,6 m nuo lango, + angos) – tada šis neveikia (nedubliuojama)
    const glCull = N.GL && N.GL.nasumas && !N.GL_NASUMAS_OFF;
    const out = this.p && this.mode !== 'walk' && !this.cutaway && !(this.orbit && this.orbit.look) && !this._noOutCull && !glCull;
    if (!out) return rm1.apply(this, arguments);
    const hid = [], ol = this._gvOutList(), cp = this.cam.position;
    // langai, atsukti į kamerą (iš kitų pusių pro langus nieko nematyti)
    const face = ol.W.map((w) => (cp.x - M(w.c[0])) * w.n[0] + (cp.z - M(w.c[1])) * w.n[1] > 0.2);
    for (const e of ol.list) if (e.o.visible && !e.ws.some((i) => face[i])) { e.o.visible = false; hid.push(e.o); }
    try { return rm1.apply(this, arguments); } finally { for (const o of hid) o.visible = true; }
  }; }

  /* ---------- Spalvų korekcija pagal paros laiką ir orus (apdorojimo pase, Vidutinė / Aukšta) ----------
   * Diena – šiek tiek sodriau, vėsesni šešėliai, šiltesnės šviesios vietos; auksinė valanda – šilta; naktis – melsvi šešėliai, šiltos
   * lempos; apsiniaukę / lietus (N.GL.weather – GRAFIKA LAUKAS) – blankiau, neutraliau; sniegas – vėsiau. Lauke žaluma mažiau sodri ir
   * gelsvesnė (auksinę valandą – labiau). */
  const GRADE = { nkSat: { value: 1 }, nkCon: { value: 1 }, nkSh: { value: new T.Vector3(1, 1, 1) }, nkHi: { value: new T.Vector3(1, 1, 1) }, nkGreen: { value: new T.Vector2(0, 0) } };
  N.GV = Object.assign(N.GV || {}, { grade: GRADE });
  P._gvGradeSet = function () {
    const ls = this.ls || { night: 0, gold: 0 }, g = this._gv, kk = g ? g.k : 0;
    // orai – GRAFIKA LAUKAS N.GL.weather (giedra / debesuota / lietus, sniegas); jei nėra – dangaus debesuotumas
    const W = N.GL && N.GL.weather, wx = W && W.get ? W.get() : {}, cl = clamp(this.daylight && this.daylight.clouds != null ? this.daylight.clouds : 0.35, 0, 1);
    const ov = clamp(W && W.ovc ? W.ovc(this) : (cl - 0.5) * 2, 0, 1) * (1 - 0.6 * ls.night) + (wx.sky === 'lietus' ? 0.15 : 0); // apsiniaukimas 0..1
    const snow = !!wx.snow;
    const n = ls.night, gd = ls.gold, d = 1 - Math.max(n, gd);
    const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    // [diena, auksinė, naktis] → pagal svorius
    let sh = [0.985 * d + 1.0 * gd + 0.93 * n, 1.0 * d + 0.98 * gd + 0.97 * n, 1.025 * d + 0.95 * gd + 1.08 * n];
    let hi = [1.02 * d + 1.08 * gd + 1.06 * n, 1.0 * d + 1.0 * gd + 1.0 * n, 0.975 * d + 0.88 * gd + 0.9 * n];
    let sat = (1.0 + 0.06 * kk) * d + 1.05 * gd + 0.95 * n, con = 1.05 * d + 1.06 * gd + 1.04 * n; // lauke – nesodrinama (veja)
    const sw = d + gd + n || 1; sh = sh.map((x) => x / sw); hi = hi.map((x) => x / sw); sat /= sw; con /= sw;
    sh = lerp3(sh, [1, 1, 1.01], ov); hi = lerp3(hi, [1, 1, 1], ov); sat += (0.9 - sat) * ov; con += (0.97 - con) * ov;
    if (kk > 0) hi = lerp3(hi, [hi[0] * 1.015, hi[1], hi[2] * 0.985], kk); // viduje – kiek šilčiau
    if (snow) { sh = lerp3(sh, [0.97, 1.0, 1.05], 0.7); hi = lerp3(hi, [0.99, 1.0, 1.03], 0.6); sat *= 0.92; } // sniegas – vėsu, blankiau
    // žaluma (veja, medžiai) lauke: mažiau sodri ir kiek gelsvesnė; auksinę valandą – gelsviau
    const out = 1 - kk;
    GRADE.nkGreen.value.set((0.1 * d + 0.32 * gd) / sw * out * (1 - 0.5 * ov), (0.16 * d + 0.2 * gd + 0.1 * n) / sw * out);
    GRADE.nkSat.value = sat; GRADE.nkCon.value = con; GRADE.nkSh.value.set(sh[0], sh[1], sh[2]); GRADE.nkHi.value.set(hi[0], hi[1], hi[2]);
  };

  /* ---------- Tūrinė šviesa: saulės spinduliai pro langus su dulkėmis (tik Aukšta, viduje, diena) ----------
   * Kiekvienam kambario langui, į kurį šviečia saulė, – permatomas adityvus tūris (lango stačiakampis ištemptas palei saulės kryptį
   * iki grindų). Šviesumas: silpsta tolstant nuo lango ir link kraštų (žiūrėjimo kampas), dulkės – 3D triukšmas (lėtai juda).
   * Stipriausia rytą ir auksinę valandą (žema saulė), vidurdienį – silpnai. Keli piešimo kvietimai, šešėlių nemeta. N.GV.shafts = false – išjungti. */
  // tūris – vienetinis kubas [0,1]³, modelio matrica: a – lango plotis, b – aukštis, t – saulės kryptis (affininė)
  const SHAFT_VS = `
    varying vec3 vW;
    void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const SHAFT_FS = `
    uniform vec3 uCol; uniform float uK; uniform float uTime; uniform mat4 uInv; uniform float uLen; uniform float uFlip; uniform sampler2D uDepth; uniform vec2 uRes; uniform mat4 uInvProj;
    varying vec3 vW;
    float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
    void main(){
      vec3 o = (uInv * vec4(cameraPosition, 1.0)).xyz, e = (uInv * vec4(vW, 1.0)).xyz, d = e - o;
      bool inside = all(greaterThan(o, vec3(0.0))) && all(lessThan(o, vec3(1.0)));
      float s0, s1;
      vec3 id = 1.0 / (d + sign(d) * 1e-6 + vec3(1e-7));
      vec3 ta = (vec3(0.0) - o) * id, tb = (vec3(1.0) - o) * id;
      float tin = max(max(min(ta.x, tb.x), min(ta.y, tb.y)), min(ta.z, tb.z)), tout = min(min(max(ta.x, tb.x), max(ta.y, tb.y)), max(ta.z, tb.z));
      bool ff = gl_FrontFacing; // three.js pats apverčia sieneles, kai matricos determinantas neigiamas
      if (ff) { if (inside) discard; s0 = 1.0; s1 = tout; } // įėjimas – šis taškas, išėjimas – slab
      else { if (!inside) discard; s0 = 0.0; s1 = 1.0; }                // kamera tūrio viduje – nuo kameros iki šio taško
      // S14 (kritika 2125): atskiras pusės raiškos pasas skaito scenos gylį – žygiuojama tik iki pirmo paviršiaus (baldas stulpe nebe „rūke“)
      { vec2 suv = gl_FragCoord.xy / uRes; float dz = texture2D(uDepth, suv).x;
        if (dz < 0.99999) { vec4 vp = uInvProj * vec4(suv * 2.0 - 1.0, dz * 2.0 - 1.0, 1.0); float ds = length(vp.xyz / vp.w); s1 = min(s1, ds / max(1e-4, length(vW - cameraPosition))); } }
      if (s1 <= s0) discard;
      float seg = (s1 - s0) * length(vW - cameraPosition) / max(1e-4, 1.0) ;
      float sum = 0.0;
      // pigiau (FPS ≤ 3 %): 6 žingsniai, dulkių triukšmas – vieną kartą taškui (spindulio vidury), ne kiekviename žingsnyje
      for (int k = 0; k < 6; k++) {
        float s = s0 + (s1 - s0) * (float(k) + 0.5) / 6.0;
        vec3 q = o + d * s;
        float soft = smoothstep(0.0, 0.18, q.x) * smoothstep(1.0, 0.82, q.x) * smoothstep(0.0, 0.18, q.y) * smoothstep(1.0, 0.82, q.y);
        float along = pow(1.0 - clamp(q.z, 0.0, 1.0), 1.6) * smoothstep(0.0, 0.04, q.z);
        sum += soft * along;
      }
      vec3 wpm = cameraPosition + (vW - cameraPosition) * (0.5 * (s0 + s1));
      float dust = 0.6 + 0.4 * n3(wpm * 9.0 + vec3(0.0, uTime * 0.05, uTime * 0.03)) + 0.4 * pow(n3(wpm * 31.0 + uTime * 0.08), 6.0);
      float a = uK * sum * dust / 6.0 * min(seg, 6.0);
      gl_FragColor = vec4(uCol * a, 1.0);
    }`;
  P._gvShaftsUpdate = function () {
    const g = this._gv, ls = this.ls, on = g && g.k > 0.5 && this.gfxLevel === 'high' && !(N.GV && N.GV.shafts === false) && ls && ls.night < 0.3 && !this._moon && this.sunDir.y > 0.02;
    const grp = this._gvSh;
    if (!on) { if (grp && grp.visible) { grp.visible = false; this.dirty = true; } return; }
    const rm = g.room, key = rm ? (rm.id || '') + '|' + this.sunDir.toArray().map((v) => v.toFixed(3)).join() + '|' + this.ctx : '';
    if (grp && grp.userData.key === key) { if (!grp.visible) { grp.visible = true; this.dirty = true; } grp.userData.u.uTime.value = performance.now() / 1000; return; }
    // perstatyti
    let G0 = grp;
    if (!G0) {
      const u = { uCol: { value: new T.Color() }, uK: { value: 0 }, uTime: { value: 0 }, uInv: { value: new T.Matrix4() }, uLen: { value: 1 }, uFlip: { value: 0 }, uDepth: { value: null }, uRes: { value: new T.Vector2(1, 1) }, uInvProj: { value: new T.Matrix4() } };
      const m = new T.ShaderMaterial({ vertexShader: SHAFT_VS, fragmentShader: SHAFT_FS, uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, depthTest: false });
      m.toneMapped = false;
      G0 = this._gvSh = new T.Group(); G0.name = 'gv-spinduliai'; G0.userData.u = u; G0.userData.m = m;
      this._gvShScene = new T.Scene(); this._gvShScene.add(G0); // ne pagrindinėje scenoje – piešiama atskirai (žr. _stat), į zondą / nuotraukas nepatenka
    }
    G0.children.slice().forEach((c) => { G0.remove(c); if (c.material !== G0.userData.m) c.material.dispose(); });
    G0.userData.key = key;
    const u = G0.userData.u, d = this.sunDir, sd = new T.Vector3(-d.x, -d.y, -d.z); // spindulio kryptis (į kambarį, žemyn)
    const alt = this.sunPos ? this.sunPos.alt : 30;
    u.uK.value = 0.25 * N.clamp(1.25 - alt / 45, 0.3, 1.1) * N.clamp(this.sun.intensity / 4, 0.4, 1.5);
    u.uCol.value.copy(this.sun.color);
    if (!rm) { G0.visible = false; return; }
    try {
      const p = this.p, Gm = N.G, geo = N.levelGeom(p, rm.level), z0 = M(N.levelZ(p, rm.level));
      for (const at of geo.openings) {
        if (!at.wall || !at.wall.ext) continue;
        const glassy = at.o.kind === 'window' || /glass|alu|slid|terr|stikl/.test(String(at.o.type || at.o.style || ''));
        if (!glassy) continue;
        const wl = at.wall, Lw = Gm.dist(wl.a, wl.b), ux = (wl.b[0] - wl.a[0]) / Lw, uy = (wl.b[1] - wl.a[1]) / Lw, c = [wl.a[0] + ux * at.along, wl.a[1] + uy * at.along];
        let n = [-uy, ux];
        if (Gm.inPoly([c[0] + n[0] * 40, c[1] + n[1] * 40], rm.pts)) n = [-n[0], -n[1]]; else if (!Gm.inPoly([c[0] - n[0] * 40, c[1] - n[1] * 40], rm.pts)) continue; // n – į lauką
        const into = sd.x * -n[0] + sd.z * -n[1];
        if (into <= 0.08) continue;
        const w = M(at.o.w || 100), hh = M(at.o.h || 120), sill = M(at.o.sill != null ? at.o.sill : 90), th = M(wl.th || wl.t || 30) / 2;
        const cx = M(c[0]) - n[0] * th, cz = M(c[1]) - n[1] * th; // vidinė sienos plokštuma
        const y0 = z0 + sill, y1 = z0 + sill + hh;
        const L = Math.min(9, (y1 - z0) / Math.max(0.05, -sd.y) );
        const tx = ux, tz = uy;
        // affininė matrica: vienetinis kubas → lango plotis (e1), aukštis (aukštyn), saulės spindulys (sd · L)
        const o0 = new T.Vector3(cx - tx * w / 2, y0, cz - tz * w / 2);
        const Mloc = new T.Matrix4().makeBasis(new T.Vector3(tx * w, 0, tz * w), new T.Vector3(0, hh, 0), sd.clone().multiplyScalar(L)).setPosition(o0);
        if (!this._gvShGeo) { this._gvShGeo = new T.BoxGeometry(1, 1, 1); this._gvShGeo.translate(0.5, 0.5, 0.5); }
        const mat = G0.userData.m.clone();
        mat.uniforms = { uCol: u.uCol, uK: u.uK, uTime: u.uTime, uLen: { value: L }, uInv: { value: Mloc.clone().invert() }, uFlip: { value: 0 }, uDepth: u.uDepth, uRes: u.uRes, uInvProj: u.uInvProj };
        const mesh = new T.Mesh(this._gvShGeo, mat);
        mesh.matrixAutoUpdate = false; mesh.matrix.copy(Mloc); mesh.matrixWorldNeedsUpdate = true;
        mesh.renderOrder = 5; mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false;
        mesh.userData.gvShaft = true;
        G0.add(mesh);
      }
    } catch (e) { console.warn('GRAFIKA-V spinduliai', e); }
    G0.visible = G0.children.length > 0;
    this.dirty = true;
  };
  // ketvirtadalio raiškos pasas iškart po scenos piešimo (P _post kviečia _stat): spinduliai su scenos gyliu → sudėjimo pase pridedami prieš tonus
  const SH = { nkShaft: { value: null }, nkShOn: { value: 0 } };
  { const st0 = P._stat; if (typeof st0 === 'function') P._stat = function () {
    const r0 = st0.apply(this, arguments);
    SH.nkShOn.value = 0;
    try {
      const grp = this._gvSh, pp = this._pp, r = this.renderer;
      if (grp && grp.visible && grp.children.length && pp && pp.rt && pp.rt.depthTexture && r.getRenderTarget() === pp.rt && this._gvShScene) {
        const W = Math.max(2, pp.rt.width >> 2), H = Math.max(2, pp.rt.height >> 2); // ketvirtadalio raiška – rūkas minkštas, tiesinis didinimas (FPS)
        let rt = this._gvShRT; if (!rt || rt.width !== W || rt.height !== H) { if (rt) rt.dispose(); rt = this._gvShRT = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, depthBuffer: false }); }
        const u = grp.userData.u; u.uDepth.value = pp.rt.depthTexture; u.uRes.value.set(W, H); u.uInvProj.value.copy(this.cam.projectionMatrixInverse);
        const prev = r.getRenderTarget(), cc = r.getClearColor(new T.Color()), ca = r.getClearAlpha(), tm = r.toneMapping, au = r.autoClear;
        r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear(true, false, false); r.toneMapping = T.NoToneMapping; r.autoClear = false;
        try { r.render(this._gvShScene, this.cam); } finally { r.setRenderTarget(prev); r.setClearColor(cc, ca); r.toneMapping = tm; r.autoClear = au; }
        SH.nkShaft.value = rt.texture; SH.nkShOn.value = 1;
      }
    } catch (e) { SH.nkShOn.value = 0; }
    return r0;
  }; }
  { const d0 = P.dispose; P.dispose = function () { if (this._gvShRT) { this._gvShRT.dispose(); this._gvShRT = null; } return d0 ? d0.apply(this, arguments) : undefined; }; }
  { const rm2 = P._renderMain; P._renderMain = function () { try { this._gvShaftsUpdate(); } catch (e) { /* kosmetika */ } return rm2.apply(this, arguments); }; }
  // spinduliai nepatenka į kambario zondą, nuotraukas ir šešėlius
  { const pm2 = P._probeMake; if (typeof pm2 === 'function') P._probeMake = function () { const s0 = this._gvSh && this._gvSh.visible; if (this._gvSh) this._gvSh.visible = false; try { return pm2.apply(this, arguments); } finally { if (this._gvSh) this._gvSh.visible = s0; } }; }
  { const rp = P.renderPhoto; if (typeof rp === 'function') P.renderPhoto = function () { const s0 = this._gvSh && this._gvSh.visible; if (this._gvSh) this._gvSh.visible = false; const r = rp.apply(this, arguments); const back = () => { if (this._gvSh) this._gvSh.visible = s0; }; if (r && r.then) r.then(back, back); else back(); return r; }; }

  /* ---------- Rūkas paklonėse ir judesio suliejimas (Aukšta) ----------
   * Rūkas: tik Aukšta, tik rytą lauke, kai saulė žema (iki ~15°) – tankus prie žemės (aukščio eksponentė, ~1,5 m), horizonto
   * spalvos; rūke stipresnis bloom. Išjungti: N.GV.fog = false.
   * Judesio suliejimas: tik pirmu asmeniu bėgant (> 2,5 m/s), labai lengvas (≤ 1,2 % ekrano), kameros judesio reprojekcija.
   * Išjungti: N.GV.motionBlur = false. */
  const FX = { nkDepth: { value: null }, nkInvVP: { value: new T.Matrix4() }, nkPrevVP: { value: new T.Matrix4() }, nkMB: { value: 0 }, nkFog: { value: new T.Vector4(0, 0, 1, 0) }, nkFogCol: { value: new T.Vector3() }, nkCam: { value: new T.Vector3() } };
  N.GV = Object.assign(N.GV || {}, { fx: FX });
  P._gvFxSet = function (q) {
    const pp = this._pp, cam = this.cam, hi = this.gfxLevel === 'high';
    FX.nkDepth.value = pp && pp.rt ? pp.rt.depthTexture : null;
    const vp = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    FX.nkInvVP.value.copy(vp).invert();
    FX.nkPrevVP.value.copy(this._gvPrevVP || vp);
    this._gvPrevVP = (this._gvPrevVP || new T.Matrix4()).copy(vp);
    FX.nkCam.value.copy(cam.position);
    // judesio suliejimas
    const w = this.walk, sp = w ? Math.hypot(w.vx || 0, w.vy || 0) : 0;
    FX.nkMB.value = hi && this.mode === 'walk' && this.camType === 'first' && !(N.GV && N.GV.motionBlur === false) ? N.clamp((sp - 250) / 200, 0, 1) * 0.35 : 0;
    // rūkas
    const g = this._gv, ls = this.ls, out = !(g && g.k > 0.5) && this.mode !== 'walk' || (g && g.k < 0.5 && this.mode === 'walk');
    let f = 0;
    if (hi && out && ls && !(N.GV && N.GV.fog === false)) {
      const alt = this.sunPos ? this.sunPos.alt : 30, h = this.daylight ? this.daylight.hour : 12;
      const low = N.clamp(1 - (alt - 2) / 14, 0, 1) * (1 - ls.night * 0.4); // žema saulė / prieblanda
      f = h < 12 && ls.night < 0.6 ? low : 0; // tik rytą (koordinatorius: vakare / naktį – be rūko, FPS atsarga)
    }
    const z0 = this.p && N.levelZ ? M(N.levelZ(this.p, 0)) : 0;
    FX.nkFog.value.set(0.035, z0 - 0.2, 0.75, f);
    const hc = ls ? ls.hor : new T.Color('#dfe9f2'), sc = this.sun ? this.sun.color : new T.Color('#fff');
    const lum = ls ? 0.35 + 0.9 * (1 - ls.night) : 1;
    FX.nkFogCol.value.set(hc.r * 0.8 + sc.r * 0.2, hc.g * 0.8 + sc.g * 0.2, hc.b * 0.8 + sc.b * 0.2).multiplyScalar(lum * 1.15);
    if (f > 0 || FX.nkMB.value > 0) this.dirty = this.dirty || FX.nkMB.value > 0;
  };

  /* ---------- Vakaro interjeras: šviestuvų tipai (atspalvis 2700–3000 K ir šviesos dėmės dydis) ----------
   * P šviesų kaupykla šviestuvams duoda vienodą spalvą ir nuotolį. Čia pagal tipą: lubinis – 3000 K, platus; pakabinamas – 2700 K,
   * ryški dėmė po juo (4 m); toršeras – 2700 K (4,5 m); LED juosta – 3000 K (2,5 m, ant stalviršio); naktinė lempa – 2700 K (3 m).
   * Tipas atpažįstamas iš daikto katalogo (N.ITEMS[cat].model) pagal šviestuvo vietą. */
  const LAMP_T = {
    lubinis: { c: '#ffd3a6', d: 5.5, k: 0.85 }, pakabinamas: { c: '#ffc489', d: 4, k: 1.4 }, torseras: { c: '#ffbf82', d: 4.5, k: 1.2 },
    led: { c: '#ffd8ae', d: 2.5, k: 1 }, naktine: { c: '#ffb878', d: 3, k: 1.1 }, virt: { c: '#ffd3a6', d: 6, k: 0.9 },
  };
  N.GV = Object.assign(N.GV || {}, { lampTypes: LAMP_T });
  { const cl2 = P._collectLamps; if (typeof cl2 === 'function') P._collectLamps = function () {
    const r = cl2.apply(this, arguments);
    try {
      const p = this.p, out = this.lamps || [];
      for (const l of out) {
        if (l.gvType) continue;
        if (l.gv === 'led') { l.gvType = 'led'; continue; }
        if (l.gv === 'naktine') { l.gvType = 'naktine'; continue; }
        if (l.kind === 'virt') { l.gvType = 'virt'; continue; }
        if (l.kind === 'out' || l.kind === 'wall') continue;
        const isLamp = (q) => { const d = N.ITEMS && N.ITEMS[q.cat]; return !!(d && (d.lamp || /light|lamp|pendant|sviest/i.test(String(d.model || '') + q.cat))); };
        const it = (p.items || []).find((q) => q.level === l.level && Math.abs(M(q.x) - l.x) < 0.02 && Math.abs(M(q.y) - l.z) < 0.02 && isLamp(q)); // toje pačioje vietoje gali būti ir sala
        const md = it && N.ITEMS && N.ITEMS[it.cat] ? String(N.ITEMS[it.cat].model || it.cat) : '';
        l.gvType = /pendant|kaban/i.test(md + (it ? it.cat : '')) ? 'pakabinamas' : /floor/i.test(md) ? 'torseras' : /table|desk|stal/i.test(md) ? 'naktine' : 'lubinis';
      }
    } catch (e) { /* tipai – kosmetika */ }
    return r;
  }; }
  { const as1 = P._assignLamps; if (typeof as1 === 'function') P._assignLamps = function () {
    const r = as1.apply(this, arguments);
    for (const L of this.lampLights || []) {
      const l = L.userData.lamp, t = l && LAMP_T[l.gvType];
      if (!t) continue;
      L.color.set(t.c); L.distance = t.d;
      if (L.userData.tgt > 0 && L.userData.gvK !== L.userData.tgt) { L.userData.tgt *= t.k; L.userData.gvK = L.userData.tgt; } // galia pagal tipą (vieną kartą tikslui)
    }
    return r;
  }; }
})();
