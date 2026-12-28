/* ================= Statybų animacija (E11, K) =================
 * Atskiras failas (savas IIFE), išplečia N.View3D.prototype. Kviečia simui.js: v3.setBuildAnim({ plan, day, speed }) – plan = N.Schedule.animPlan(sim)
 * (etapai su fazėmis ir technika), day – dabartinė darbo diena, speed – darbo dienų per sekundę (0 – sustabdyta; tarpas tarp kadrų užpildomas čia).
 * Kas rodoma (rami grafika: išblukusios spalvos, lėti judesiai, jokių mirgesių ir dalelių):
 *   prieš statybas: nužymėjimas (kuoliukai – buildPrep), kasimas ir lyginimas – ekskavatorius, savivartis, grunto krūvos;
 *   pamatai: klojiniai, betonavimas – pamatai „iškyla“ (horizontali kirpimo plokštuma), betono maišyklė;
 *   sienos ir perdangos: kyla eilėmis (kirpimas kas 25 cm), kranas, dirbantieji, palečių krūvos;
 *   stogas: pirma kyla šviesus karkasas (blyški „šmėkla“), po to ant jo dengiama danga eilėmis nuo karnizo iki kraigo;
 *   langai, fasadas (pastoliai, apdaila kyla aukštyn), vidaus darbai, baldai, aplinka – pagal etapo eigą (_stageVis).
 * Be setBuildAnim viskas veikia kaip anksčiau (setStage). Pašalinus animaciją medžiagos grąžinamos, pagalbiniai objektai pašalinami.
 */
(() => {
  'use strict';
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D) return;
  const P = N.View3D.prototype;
  const M = (cm) => cm / 100;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const COL = { soil: '#8b7a5e', ochre: '#b5a272', steel: '#6d7882', dark: '#454b52', concrete: '#bdb9b0', timber: '#c8a46b', vest: '#c99a72', blue: '#5f7f9a', pale: '#d8d2c4', scaff: '#9ba3aa', ghost: '#e2c48f', glass: '#9fb6c4' };
  const MATS = {};
  const mat = (c, o) => MATS[c + (o ? JSON.stringify(o) : '')] || (MATS[c + (o ? JSON.stringify(o) : '')] = new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.92, metalness: 0.05 }, o || {})));
  const BOX = new T.BoxGeometry(1, 1, 1), CYL = new T.CylinderGeometry(1, 1, 1, 14), SPH = new T.SphereGeometry(1, 12, 8), CONE = new T.ConeGeometry(1, 1, 12);
  /** Dėžė su matmenimis (m) ir centru; shadow – meta šešėlį. */
  const box = (g, w, h, d, x, y, z, m) => { const o = new T.Mesh(BOX, m); o.scale.set(w, h, d); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  const cyl = (g, r, h, x, y, z, m, rotZ) => { const o = new T.Mesh(CYL, m); o.scale.set(r, h, r); o.position.set(x, y, z); if (rotZ) o.rotation.z = Math.PI / 2; o.castShadow = true; g.add(o); return o; };

  /* ---------- Kokie 3D raktai kurią etapo fazę rodo (per etapo rūšį anim.kind) ---------- */
  const RISE = { shell: 1, roof: 1, facade: 1, found: 1 }; // šie raktai „kyla“ (kirpimas); kiti – senoji _stageVis logika
  const KEYPH = {
    found: { found: ['pour'] },
    frame: { shell: ['walls', 'slab'], roof: ['roof'] },
    walls: { shell: ['walls', 'lintels'] },
    roof: { roof: ['truss', 'cover'] },
    facade: { facade: ['insul', 'finish'] },
    interior: { interior: ['gk', 'paint', 'floor'], furniture: ['doors'] },
    openings: { openings: ['windows', 'doors'] },
    landscape: { landscape: ['drain', 'paths', 'green'] },
  };
  /** Technika → kuriomis fazėmis rodoma (nėra sąraše – visą etapą). */
  const ACTIVE = { ekskavatorius: ['dig', 'level'], 'betono maišyklė': ['pour'], 'betono siurblys': ['pour'], savivartis: ['dig', 'level', 'drain', 'paths'], volelis: ['paths', 'level', 'green'], 'maišyklė-siurblys': ['screed'] };
  const groupOf = (key) => (/^(shell|slab):/.test(key) ? 'shell' : key);

  /* ---------- Pagalbinės skaičiavimo funkcijos ---------- */
  const ground = (p, x, z) => { try { const g = N.Terrain && N.Terrain.ground ? N.Terrain.ground(p, x * 100, z * 100) : -45; return isFinite(g) ? M(g) : -0.45; } catch (e) { return -0.45; } };
  /** Namo ribos metrais: plano kontūras ir karnizo aukštis. */
  P._bHouse = function () {
    if (this._bH) return this._bH;
    const p = this.p;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    try { N.levelGeom(p, 0).loops.forEach((l) => l.forEach((q) => { x0 = Math.min(x0, M(q[0])); x1 = Math.max(x1, M(q[0])); z0 = Math.min(z0, M(q[1])); z1 = Math.max(z1, M(q[1])); })); } catch (e) { /* be kontūro */ }
    if (!isFinite(x0)) { x0 = -5; x1 = 5; z0 = -4; z1 = 4; }
    const sh = new T.Box3();
    for (const o of this.root.children) if (o.userData && groupOf(o.userData.stage || '') === 'shell') sh.expandByObject(o);
    const base = ground(p, (x0 + x1) / 2, (z0 + z1) / 2);
    const top = sh.isEmpty() ? base + 5.5 : sh.max.y;
    return (this._bH = { x0, x1, z0, z1, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, base, top });
  };
  P._bGroupBox = function (g) {
    const c = this._bGB || (this._bGB = {});
    if (c[g]) return c[g];
    const b = new T.Box3();
    for (const o of this.root.children) if (o.userData && o.userData.stage && groupOf(o.userData.stage) === g) b.expandByObject(o);
    return (c[g] = b);
  };

  /* ---------- Kirpimas: objektas „iškyla“ iki plokštumos; medžiagos klonuojamos vieną kartą ---------- */
  const meshesOf = (o) => { const a = []; o.traverse((m) => { if (m.isMesh && !m.userData.ghost && !m.userData.bprop) a.push(m); }); return a; };
  function clipOn(m, plane) {
    if (!m.userData._bOrig) { m.userData._bOrig = m.material; m.userData._bClone = Array.isArray(m.material) ? m.material.map((x) => x.clone()) : m.material.clone(); }
    m.material = m.userData._bClone;
    (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => { x.clippingPlanes = [plane]; x.clipShadows = true; });
  }
  function clipOff(o) {
    o.traverse((m) => {
      if (m.isMesh && m.userData._bOrig) { m.material = m.userData._bOrig; }
      if (m.isMesh && m.userData._bGhost) { m.remove(m.userData._bGhost); m.userData._bGhost = null; }
    });
  }
  const GHOST = () => mat(COL.ghost, { transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });
  function ghostOn(m, plane) {
    if (!m.userData._bGhost) {
      const gm = new T.Mesh(m.geometry, GHOST().clone());
      gm.userData.ghost = true; gm.castShadow = false; gm.receiveShadow = false;
      m.add(gm); m.userData._bGhost = gm;
    }
    const gm = m.userData._bGhost;
    gm.material.clippingPlanes = [plane];
    gm.visible = true;
  }

  /** Kadras iš plano: kurie etapai baigti, kurie auga ir kokia faze (pagal darbo dieną). */
  P._bFrame = function (day) {
    const a = this.bAnim, p = this.p, done = new Set(), rises = [], act = [];
    let cur = null;
    for (const s of a.plan) {
      const views = s.view || [];
      const keysOf = (vk) => N.stageKeys(p, vk);
      if (day >= s.t1 - 1e-9) { views.forEach((vk) => keysOf(vk).forEach((k) => done.add(k))); continue; }
      if (day < s.t0) continue;
      const phases = s.phases || [];
      const ph = phases.find((f) => day >= f.t0 && day < f.t1) || phases[phases.length - 1] || null;
      act.push({ s, ph, t: ph ? clamp((day - ph.t0) / Math.max(1e-6, ph.t1 - ph.t0), 0, 1) : 0 });
      const tab = KEYPH[s.kind] || {};
      views.forEach((vk, i) => {
        const ids = tab[vk];
        const pf = ids ? phases.filter((f) => ids.includes(f.id)) : [];
        let k0, k1;
        if (pf.length) { k0 = Math.min(...pf.map((f) => f.t0)); k1 = Math.max(...pf.map((f) => f.t1)); } else { const len = (s.t1 - s.t0) / views.length; k0 = s.t0 + i * len; k1 = k0 + len; }
        const ks = keysOf(vk);
        if (day >= k1 - 1e-9) { ks.forEach((k) => done.add(k)); return; }
        if (day < k0) return;
        const pr = clamp((day - k0) / Math.max(1e-6, k1 - k0), 0, 1);
        if (RISE[vk]) {
          ks.forEach((k) => done.add(k));
          const r = { g: vk, pr, f: pr, ghost: 0, cover: pr, kind: s.kind };
          if (vk === 'roof') {
            const tr = phases.find((f) => f.id === 'truss'), cv = phases.find((f) => f.id === 'cover');
            if (tr && cv) { r.ghost = ease((day - tr.t0) / Math.max(1e-6, tr.t1 - tr.t0)); r.cover = ease((day - cv.t0) / Math.max(1e-6, cv.t1 - cv.t0)); } else { r.ghost = ease(pr / 0.5); r.cover = ease((pr - 0.35) / 0.65); }
            r.f = r.cover;
          } else r.f = pr;
          rises.push(r);
        } else {
          const n = ks.length, k = Math.min(n - 1, Math.floor(pr * n));
          ks.slice(0, k).forEach((x) => done.add(x));
          if (!cur) cur = { key: ks[k], progress: pr * n - k };
        }
      });
    }
    return { done, cur, rises, act };
  };

  /** Dabartinė animacijos diena: pagrindas + realus laikas × greitis (tarp simuliacijos atnaujinimų – sklandus judėjimas). */
  P._bDay = function () {
    const a = this.bAnim;
    if (!a) return 0;
    return clamp(a.day + ((performance.now() - a.t0) / 1000) * (a.speed || 0), 0, a.total);
  };

  P.setBuildAnim = function (a) {
    if (!a || !a.plan || !a.plan.length) { this._bOff(); return; }
    const first = !this.bAnim;
    this.bAnim = { plan: a.plan, day: a.day || 0, speed: a.speed || 0, total: a.total || Math.max(...a.plan.map((s) => s.t1)), t0: performance.now() };
    if (first) { this.renderer.localClippingEnabled = true; this._bGB = null; this._bH = null; this._bFit(); }
    this._bStep(true);
  };
  /** Sklypo paruošimo žymėjimas (išžemintas plotas, kuoliukai) lieka, kol pamatai kyla – rūsio / požeminiai pamatai kitaip būtų nematomi. */
  const stageVis0 = P._stageVis;
  P._stageVis = function (ud) {
    if (this.bAnim && ud && ud.stage === 'prep' && this._bF) {
      const F = this._bF;
      if (F.rises.some((r) => r.g === 'found' && r.f < 0.999)) return 1;
    }
    if (this.bAnim && ud && ud.part === 'det-pots' && !(this.stage && this.stage.done && this.stage.done.has('landscape'))) return 0; // vazonai – tik sutvarkius aplinką
    return stageVis0.call(this, ud);
  };
  /** Pirmą kartą paleidus statybas – namas ir sklypas 3/4 kampu iš viršaus; platesniame lange namas pastumiamas į kairę (dešinėje atsidaro „Statybos“ skydelis). */
  P._bFit = function () {
    try {
      if (this.mode === 'walk' || !this.fitView) return;
      this.fitView();
      const o = this.orbit, cv = this.renderer.domElement, cr = cv.getBoundingClientRect();
      const pn = document.getElementById('panel'), pr = pn && pn.getBoundingClientRect();
      const ov = pr && pr.width > 0 && pr.left > cr.left + 80 ? Math.max(0, cr.right - pr.left) : 0; // skydelis uždengia dešinę drobės dalį
      // 2026-12-20: tikslus kadravimas – namo gabaritinės dėžės (pėdsakas × aukštis) kampai projektuojami į kamerą; radiusas – mažiausias, su kuriuo dėžė telpa
      // į matomą (be skydelio) dalį su paraštėmis; taikinys perstumiamas, kad namas būtų matomos dalies viduryje (ilgi / dideli namai nebelieka smulkūs)
      const p = this.p, b = this._bbox && this._bbox();
      if (p && b && cr.width > 300 && cr.height > 200) {
        const top = Math.max(0, ...p.levels.map((l) => l.idx));
        const H = (N.levelZ(p, top) + (N.getLevel(p, top) || { height: 280 }).height) / 100 + 1.5;
        const cs = [];
        [b.x0, b.x1].forEach((x) => [b.y0, b.y1].forEach((z) => [0, H].forEach((y) => cs.push(new T.Vector3(x / 100, y, z / 100)))));
        const vis = Math.max(0.3, (cr.width - ov) / cr.width), availX = 2 * vis * 0.86, availY = 2 * 0.8;
        const ext = (r) => {
          o.radius = r; this._applyOrbit(); this.cam.updateMatrixWorld(true);
          let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
          cs.forEach((c) => { const v = c.clone().project(this.cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); });
          return { w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2 };
        };
        let lo = 3, hi = Math.max(10, o.radius * 1.3);
        for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2, e = ext(m); if (e.w <= availX && e.h <= availY) hi = m; else lo = m; }
        const e = ext(hi), wh = 2 * hi * Math.tan((this.cam.fov * Math.PI) / 360) * this.cam.aspect;
        const sh = ((e.cx - -(1 - vis)) / 2) * wh; // matomos dalies vidurys NDC x = −(1 − vis)
        o.target.x += Math.cos(o.theta) * sh; o.target.z -= Math.sin(o.theta) * sh;
      }
      this._applyOrbit();
      this.dirty = true;
    } catch (e) { /* kadravimas neprivalomas */ }
  };
  P._bOff = function () {
    if (!this.bAnim && !this._bGroup) return;
    this.bAnim = null;
    if (this._bCut) { const pv = this._bCut.prev; this._bCut = null; if (this.cutaway !== pv) this.setCutaway(pv); }
    for (const o of this.root.children) clipOff(o);
    if (this._bGroup) { this.scene.remove(this._bGroup); this._bGroup = null; this._bItems = null; }
    this._bGB = null;
    this._bSig = null;
    this.dirty = true;
  };

  /** Vienas animacijos žingsnis: kadras → matomumas → kirpimas → technika. */
  P._bStep = function (force) {
    const a = this.bAnim;
    if (!a || !this.p) return;
    const now = performance.now();
    const day = this._bDay();
    if (!force && now - (this._bLast || 0) < 60) { this._bMove(day, now); return; }
    this._bLast = now;
    const F = this._bFrame(day);
    this._bF = F;
    const sig = [...F.done].length + '|' + (F.cur ? F.cur.key + Math.round(F.cur.progress * 20) : '') + '|' + F.rises.map((r) => r.g + Math.round(r.f * 120) + Math.round(r.ghost * 120)).join(',');
    if (force || sig !== this._bSig) { this._bSig = sig; this.stage = { done: F.done, cur: F.cur, rise: F.rises }; this._updateVisibility(); }
    // vidaus darbų etape automatiškai rodomas pjūvis (be stogo) – kitaip vidaus nesimato; baigus grąžinama ankstesnė vartotojo būsena
    const inside = F.act.some((x) => x.s.kind === 'interior' || x.s.kind === 'screed');
    if (inside && !this._bCut) { this._bCut = { prev: !!this.cutaway }; if (!this.cutaway) this.setCutaway(true); } else if (!inside && this._bCut) { const pv = this._bCut.prev; this._bCut = null; if (this.cutaway !== pv) this.setCutaway(pv); }
    this._bProps(F);
    this._bMove(day, now);
    if (a.speed > 0) this.dirty = true;
  };

  /* ---------- Kirpimo taikymas po originalaus _updateVisibility ---------- */
  const uv0 = P._updateVisibility;
  P._updateVisibility = function () {
    uv0.call(this);
    if (!this.bAnim) return;
    const rises = (this.stage && this.stage.rise) || [];
    const by = {};
    rises.forEach((r) => { by[r.g] = r; });
    const planes = this._bPlanes || (this._bPlanes = {});
    for (const o of this.root.children) {
      const key = o.userData && o.userData.stage;
      const r = key ? by[groupOf(key)] : null;
      if (!r) { if (o.userData && o.userData._bClipped) { clipOff(o); o.userData._bClipped = false; } continue; }
      if (!o.visible) continue;
      const bb = this._bGroupBox(r.g);
      if (bb.isEmpty()) continue;
      const y0 = bb.min.y - 0.05, H = bb.max.y - y0;
      const pl = planes[r.g] || (planes[r.g] = new T.Plane(new T.Vector3(0, -1, 0), 0));
      let yc = y0 + r.f * H;
      if (r.g === 'shell') yc = y0 + Math.ceil((r.f * H) / 0.25) * 0.25; // eilėmis, kas ~25 cm
      pl.constant = yc;
      if (r.g === 'roof') {
        const gp = planes.roofGhost || (planes.roofGhost = new T.Plane(new T.Vector3(0, -1, 0), 0));
        gp.constant = y0 + r.ghost * H;
        meshesOf(o).forEach((m) => { clipOn(m, pl); if (r.cover < 1) { if (r.ghost > 0) ghostOn(m, gp); else if (m.userData._bGhost) m.userData._bGhost.visible = false; } else if (m.userData._bGhost) m.userData._bGhost.visible = false; });
        if (r.cover <= 0.001) o.visible = r.ghost > 0 ? true : false;
      } else meshesOf(o).forEach((m) => clipOn(m, pl));
      o.userData._bClipped = true;
    }
    // objektai, kurių grupė jau nebekyla – originalios medžiagos
    this.dirty = true;
  };

  /* ---------- G4: gyva statyba – aura figūros, dalelės (dulkės, žiežirbos, purslai), technikos judesiai ----------
     Lengva: bendros geometrijos ir medžiagos, vienas Points objektas kiekvienai dalelių rūšiai (≤ 70 dalelių), judesys – analitinis (be fizikos). */
  const AURA_VS = 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }';
  const AURA_FS = 'uniform vec3 col; uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2); gl_FragColor = vec4(col * f * k, f * k); }';
  const AURA = new T.ShaderMaterial({ uniforms: { col: { value: new T.Color('#ffe680') }, k: { value: 0.8 } }, vertexShader: AURA_VS, fragmentShader: AURA_FS, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  const WBODY = new T.LatheGeometry([[0.001, 0], [0.1, 0.02], [0.15, 0.3], [0.12, 0.62], [0.17, 0.95], [0.18, 1.15], [0.12, 1.32], [0.001, 1.4]].map((q) => new T.Vector2(q[0], q[1])), 14);
  WBODY.computeVertexNormals();
  const WMAT = {};
  const wmat = (c) => WMAT[c] || (WMAT[c] = new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.35, roughness: 0.55, transparent: true, opacity: 0.88 }));
  const ROLE_COL = { mason: '#ffd23f', hammer: '#ffb347', carry: '#ffe680', weld: '#ff9f5a', paint: '#f4f6fa', plaster: '#f4f6fa', screed: '#ffd23f', walk: '#ffe680' };
  /** Darbo rūšis pagal etapo rūšį (anim.kind): dirbantieji paeiliui gauna rūšis iš sąrašo. */
  const ROLES = { prep: ['walk', 'carry'], found: ['hammer', 'carry'], frame: ['hammer', 'mason', 'carry'], walls: ['mason', 'carry'], ring: ['hammer', 'carry'], roof: ['hammer', 'weld'], openings: ['carry', 'hammer'], mep: ['weld', 'carry'], plaster: ['plaster'], screed: ['screed', 'carry'], facade: ['plaster', 'mason'], interior: ['paint', 'carry'], landscape: ['carry', 'walk'], final: ['walk'], test: ['walk', 'carry'] };
  /** Rankų poza: rotation.z > 0 – ranka pirmyn (kūnas žiūri +x). */
  function workerPose(body, arms, role, t, ph) {
    const w = t + ph * 1.7, L = arms[0], R = arms[1], sn = Math.sin;
    body.rotation.z = 0; body.position.y = 0;
    switch (role) {
      case 'mason': { const a = Math.abs(sn(w * 1.6)); R.rotation.z = 0.3 + 1.0 * a; L.rotation.z = 0.9 - 0.8 * a; body.rotation.z = 0.14 * sn(w * 1.6); break; }
      case 'hammer': R.rotation.z = 1.1 + 0.9 * sn(w * 6); L.rotation.z = 0.8; break;
      case 'carry': L.rotation.z = R.rotation.z = 1.3; body.position.y = Math.abs(sn(w * 3)) * 0.03; break;
      case 'weld': R.rotation.z = 1.0 + 0.04 * sn(w * 20); L.rotation.z = 0.6; body.rotation.z = 0.2; break;
      case 'paint': R.rotation.z = 1.7 + 0.5 * sn(w * 2.2); L.rotation.z = 0.4; break;
      case 'plaster': R.rotation.z = 1.5 + 0.6 * sn(w * 1.8); L.rotation.z = 0.5; break;
      case 'screed': R.rotation.z = 1.0 + 0.5 * sn(w * 2); L.rotation.z = 1.0 - 0.5 * sn(w * 2); body.rotation.z = 0.25; break;
      default: L.rotation.z = sn(w * 4) * 0.5; R.rotation.z = -sn(w * 4) * 0.5; // eina
    }
  }
  /** 3 kokybės lygiai (0 – maža, 1 – vidutinė, 2 – aukšta): dalelių dalis, daugiausia dirbančiųjų etape, aura švytėjimas. Numatytasis – 2; saugoma naršyklėje. */
  const QL = { fx: [0.3, 0.65, 1], workers: [2, 4, 6], aura: [false, true, true] };
  P.setBuildQuality = function (q) { q = clamp(Math.round(+q), 0, 2); this._bQ = q; try { if (N.LS) N.LS.set('nk-bq', q); } catch (e) { /* be saugyklos */ } this._bPSig = null; if (this.bAnim) this._bStep(true); return q; };
  P._bQuality = function () { if (this._bQ == null) { let q = 2; try { const v = N.LS && N.LS.get('nk-bq'); if (v != null) q = clamp(+v, 0, 2); } catch (e) { /* numatytasis */ } this._bQ = q; } return this._bQ; };
  const FXK = {
    dust: { n: 70, life: [1.3, 2.4], size: 1.5, grow: 2.2, col: '#b9ab8e', add: false, a: 0.5, vel: (v, r) => v.set((r() - 0.5) * 0.7, 0.3 + r() * 0.6, (r() - 0.5) * 0.7), g: 0 },
    puff: { n: 40, life: [0.8, 1.5], size: 0.5, grow: 1.6, col: '#cfc6b4', add: false, a: 0.45, vel: (v, r) => v.set((r() - 0.5) * 0.5, 0.2 + r() * 0.4, (r() - 0.5) * 0.5), g: 0 },
    spark: { n: 50, life: [0.3, 0.7], size: 0.16, grow: 0, col: '#ffb040', add: true, a: 1, vel: (v, r) => v.set((r() - 0.5) * 3, 1 + r() * 2.5, (r() - 0.5) * 3), g: -7 },
    splash: { n: 60, life: [0.5, 0.95], size: 0.3, grow: 0.7, col: '#c9c5bb', add: false, a: 0.85, vel: (v, r) => v.set((r() - 0.5) * 0.8, -0.4 - r() * 0.9, (r() - 0.5) * 0.8), g: -2 },
    water: { n: 60, life: [0.8, 1.3], size: 0.2, grow: 0, col: '#a9d0f0', add: false, a: 0.7, vel: (v, r) => v.set(1.2 + r() * 0.8, 2.2 + r() * 1.2, (r() - 0.5) * 0.6), g: -5 },
  };
  const FX_VS = 'attribute float ag; uniform float size; uniform float grow; uniform float scale; varying float vA; void main(){ vA = ag; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = ag >= 1.0 ? 0.0 : size * (1.0 + grow * ag) * scale / max(0.1, -mv.z); }';
  const FX_FS = 'uniform vec3 col; uniform float a; varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c) * 2.0; if (d > 1.0 || vA >= 1.0) discard; float al = (1.0 - d * d) * (1.0 - vA) * a; gl_FragColor = vec4(col, al); }';
  P._bFxInit = function () {
    if (this._bFxS) return;
    this._bFxS = {};
    Object.keys(FXK).forEach((k) => {
      const c = FXK[k], n = c.n, geo = new T.BufferGeometry(), pos = new Float32Array(n * 3), ag = new Float32Array(n).fill(1);
      geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('ag', new T.BufferAttribute(ag, 1));
      const m = new T.ShaderMaterial({ uniforms: { col: { value: new T.Color(c.col) }, a: { value: c.a }, size: { value: c.size }, grow: { value: c.grow }, scale: { value: 800 } }, vertexShader: FX_VS, fragmentShader: FX_FS, transparent: true, depthWrite: false, blending: c.add ? T.AdditiveBlending : T.NormalBlending });
      const pts = new T.Points(geo, m); pts.frustumCulled = false; pts.userData.bprop = true; pts.renderOrder = 4;
      this._bGroup.add(pts);
      this._bFxS[k] = { c, pts, geo, pos, ag, n, age: new Float32Array(n).fill(9), life: new Float32Array(n).fill(1), vel: new Float32Array(n * 3), src: [] };
    });
  };
  P._bFxAdd = function (f, it) { const S = this._bFxS && this._bFxS[f.k]; if (S) S.src.push({ it, o: f.o || it.m, off: f.off, on: f.on || (() => true) }); };
  P._bFxUpdate = function (t) {
    if (!this._bFxS) return;
    const dt = this._bFxT ? Math.min(0.1, t - this._bFxT) : 0.016; this._bFxT = t;
    const sc = this.renderer.domElement.height / (2 * Math.tan(((this.cam && this.cam.fov) || 45) * Math.PI / 360)), v = new T.Vector3(), q = new T.Vector3();
    Object.keys(this._bFxS).forEach((k) => {
      const S = this._bFxS[k], c = S.c;
      S.pts.material.uniforms.scale.value = sc;
      if (!S.src.length && !S.live) return;
      let live = false;
      const nAct = Math.max(1, Math.round(S.n * QL.fx[this._bQuality()]));
      for (let i = 0; i < S.n; i++) {
        if (i >= nAct) { S.ag[i] = 1; S.age[i] = 9; continue; }
        let age = S.age[i];
        if (age >= S.life[i]) { // spawn
          const src = S.src.length ? S.src[i % S.src.length] : null;
          if (src && Math.random() < (dt * 1.6) / ((c.life[0] + c.life[1]) / 2) && src.on(t, src.it)) {
            src.o.updateWorldMatrix(true, false);
            v.setFromMatrixPosition(src.o.matrixWorld);
            if (src.off) { q.set(src.off[0], src.off[1], src.off[2]).applyMatrix4(src.o.matrixWorld); v.copy(q); }
            S.pos[i * 3] = v.x + (Math.random() - 0.5) * 0.3; S.pos[i * 3 + 1] = v.y; S.pos[i * 3 + 2] = v.z + (Math.random() - 0.5) * 0.3;
            c.vel(q, Math.random); S.vel[i * 3] = q.x; S.vel[i * 3 + 1] = q.y; S.vel[i * 3 + 2] = q.z;
            S.age[i] = age = 0; S.life[i] = c.life[0] + Math.random() * (c.life[1] - c.life[0]);
          } else { S.ag[i] = 1; continue; }
        } else { age += dt; S.age[i] = age; }
        S.vel[i * 3 + 1] += c.g * dt;
        S.pos[i * 3] += S.vel[i * 3] * dt; S.pos[i * 3 + 1] += S.vel[i * 3 + 1] * dt; S.pos[i * 3 + 2] += S.vel[i * 3 + 2] * dt;
        S.ag[i] = Math.min(1, age / S.life[i]); live = true;
      }
      S.live = live;
      S.geo.attributes.position.needsUpdate = true; S.geo.attributes.ag.needsUpdate = true;
    });
    this.dirty = true;
  };
  P._bFxClear = function () { if (this._bFxS) Object.keys(this._bFxS).forEach((k) => { this._bFxS[k].src = []; }); };

  /* ---------- Technika ir dirbantieji ---------- */
  const MODEL = {
    ekskavatorius() {
      const g = new T.Group(), body = new T.Group();
      box(g, 3.0, 0.55, 1.0, 0, 0.3, 0.55, mat(COL.dark)); box(g, 3.0, 0.55, 1.0, 0, 0.3, -0.55, mat(COL.dark));
      g.add(body);
      box(body, 2.2, 0.8, 1.7, 0, 0.95, 0, mat(COL.ochre)); box(body, 1.0, 1.0, 1.1, -0.3, 1.75, 0.2, mat(COL.glass, { roughness: 0.4 }));
      const boom = new T.Group(); boom.position.set(0.9, 1.1, 0); body.add(boom);
      box(boom, 3.0, 0.32, 0.32, 1.5, 0, 0, mat(COL.ochre));
      const stick = new T.Group(); stick.position.set(3.0, 0, 0); boom.add(stick);
      box(stick, 0.28, 2.0, 0.28, 0, -1.0, 0, mat(COL.ochre));
      const bucket = new T.Group(); bucket.position.set(0, -2.0, 0); stick.add(bucket);
      box(bucket, 0.8, 0.5, 0.9, 0.25, -0.15, 0, mat(COL.steel)); box(bucket, 0.1, 0.12, 0.9, 0.62, -0.38, 0, mat(COL.dark));
      const soil = new T.Mesh(CONE, mat(COL.soil)); soil.scale.set(0.35, 0.3, 0.35); soil.position.set(0.25, 0.2, 0); bucket.add(soil); // G4: kaušas su gruntu
      const tip = new T.Object3D(); tip.position.set(0.15, -2.3, 0); stick.add(tip);
      g.userData.fx = [{ k: 'dust', o: tip, on: (t) => Math.sin(t * 0.7) < -0.1 }];
      g.userData.upd = (t) => { bucket.rotation.z = Math.sin(t * 0.7 + 2.2) * 0.7; soil.visible = Math.sin(t * 0.7) > -0.1; body.rotation.y = Math.sin(t * 0.35) * 0.9; boom.rotation.z = -0.45 + Math.sin(t * 0.7) * 0.28; stick.rotation.z = 0.35 + Math.sin(t * 0.7 + 1.1) * 0.4; };
      return g;
    },
    savivartis() {
      const g = new T.Group();
      box(g, 6.2, 0.4, 2.3, 0, 0.9, 0, mat(COL.dark)); box(g, 1.8, 1.5, 2.2, 2.2, 1.9, 0, mat(COL.blue));
      const bed = new T.Group(); bed.position.set(-2.7, 1.1, 0); g.add(bed); box(bed, 4.0, 1.2, 2.3, 2.0, 0.6, 0, mat(COL.steel)); g.userData.bed = bed; // G4: kėbulas verčiasi iškraunant
      g.userData.fx = [{ k: 'dust', off: [-2.2, 0.3, 1.2], on: (t, it) => it.u > 0.03 && it.u < 0.97 }, { k: 'dust', off: [-3.0, 0.5, 0], on: (t, it) => it.u > 0.93 }];
      [[-2.2, 1.2], [-2.2, -1.2], [-0.6, 1.2], [-0.6, -1.2], [2.4, 1.2], [2.4, -1.2]].forEach(([x, z]) => cyl(g, 0.55, 0.4, x, 0.55, z, mat('#2c3036'), false).rotation.x = Math.PI / 2);
      return g;
    },
    'betono maišyklė'() {
      const g = MODEL.savivartis();
      g.userData.bed.visible = false;
      const outlet = new T.Object3D(); outlet.position.set(-3.3, 1.3, 0); g.add(outlet);
      g.userData.fx = [{ k: 'splash', o: outlet, on: (t, it) => !it.path || it.u > 0.9 }, { k: 'dust', off: [-2.2, 0.3, 1.2], on: (t, it) => !!it.path && it.u > 0.03 && it.u < 0.97 }];
      const drum = new T.Group(); drum.position.set(-0.8, 2.2, 0); g.add(drum);
      const d = cyl(drum, 1.0, 3.6, 0, 0, 0, mat(COL.concrete), true); d.rotation.z = Math.PI / 2 - 0.3;
      g.userData.upd = (t) => { d.rotation.y = t * 0.8; };
      return g;
    },
    kranas(h, kind) {
      const g = new T.Group();
      box(g, 0.6, h, 0.6, 0, h / 2, 0, mat(COL.ochre)); box(g, 3, 0.5, 3, 0, 0.25, 0, mat(COL.concrete));
      const sl = new T.Group(); sl.position.y = h; g.add(sl);
      box(sl, 12, 0.4, 0.45, 4.5, 0.4, 0, mat(COL.ochre)); box(sl, 4, 0.5, 0.6, -2.3, 0.4, 0, mat(COL.ochre)); box(sl, 1.2, 1.3, 1.0, -3.6, 0.2, 0, mat(COL.concrete)); box(sl, 1.2, 1.4, 1.2, 0, 1.0, 0, mat(COL.ochre));
      const hook = new T.Group(); hook.position.set(8, 0, 0); sl.add(hook);
      const rope = box(hook, 0.04, 1, 0.04, 0, -3, 0, mat(COL.dark)), blk = box(hook, 0.4, 0.3, 0.4, 0, -6.1, 0, mat(COL.steel)), load = new T.Group();
      hook.add(load);
      if (kind === 'roof') { box(load, 6.5, 0.18, 0.18, 0, 0, 0, mat(COL.timber)); box(load, 6.0, 0.14, 0.14, 0, 0.9, 0, mat(COL.timber)); [-2, 0, 2].forEach((x) => box(load, 0.12, 0.9, 0.12, x, 0.45, 0, mat(COL.timber))); } // stogo santvara
      else { for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) box(load, 0.55, 0.4, 0.4, (i - 1) * 0.6, 0.2 + j * 0.42, 0, mat(COL.pale)); } // blokų paketas
      g.userData.upd = (t, base) => {
        sl.rotation.y = (base || 0) + Math.sin(t * 0.13) * 1.1; hook.position.x = 6 + Math.sin(t * 0.21) * 2.4;
        const len = Math.min(h - 1.5, 3 + 3.2 * (0.5 + 0.5 * Math.sin(t * 0.5))); // G4: krovinys kyla ir leidžiasi
        rope.scale.y = len; rope.position.y = -len / 2; blk.position.y = -len - 0.15; load.position.y = -len - 0.75;
      };
      return g;
    },
    volelis() {
      const g = new T.Group();
      cyl(g, 0.55, 1.5, 0.9, 0.55, 0, mat(COL.steel), false).rotation.x = Math.PI / 2; cyl(g, 0.45, 1.5, -0.9, 0.45, 0, mat(COL.dark), false).rotation.x = Math.PI / 2;
      box(g, 2.4, 0.9, 1.1, 0, 1.1, 0, mat(COL.ochre));
      return g;
    },
    mixerPump() { const g = MODEL['betono maišyklė'](); return g; },
    pallet() {
      const g = new T.Group();
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) box(g, 1.1, 0.9, 1.1, i * 1.2, 0.5, j * 1.2, mat(COL.pale));
      return g;
    },
    mound() { const o = new T.Mesh(CONE, mat(COL.soil)); o.scale.set(2.0, 1.1, 2.0); o.position.y = 0.55; o.castShadow = true; const g = new T.Group(); g.add(o); return g; },
    worker(role, q) { // G4: „aura“ stiliaus figūra (kaip E2 veikėjas) su rankomis ir įrankiu; poza pagal darbo rūšį
      role = role || 'walk';
      const g = new T.Group(), col = wmat(ROLE_COL[role] || '#ffd23f'), body = new T.Group();
      g.add(body);
      body.add(new T.Mesh(WBODY, col));
      const au = q == null || QL.aura[q];
      if (au) { const ab = new T.Mesh(WBODY, AURA); ab.scale.set(1.18, 1.02, 1.18); body.add(ab); }
      const h = new T.Mesh(SPH, col); h.scale.setScalar(0.14); h.position.y = 1.55; body.add(h);
      if (au) { const ah = new T.Mesh(SPH, AURA); ah.scale.setScalar(0.18); ah.position.y = 1.55; body.add(ah); }
      const hat = new T.Mesh(SPH, mat('#e3d35a')); hat.scale.set(0.16, 0.09, 0.16); hat.position.y = 1.67; body.add(hat);
      const arms = [-1, 1].map((sg) => { const a = new T.Group(); a.position.set(0, 1.2, sg * 0.2); body.add(a); cyl(a, 0.05, 0.55, 0, -0.27, 0, col); return a; });
      const tool = new T.Group(); tool.position.set(0, -0.55, 0); arms[1].add(tool);
      if (role === 'mason' || role === 'carry') box(tool, 0.22, 0.1, 0.12, 0.08, 0, 0, mat('#b5532e')); // plyta / blokas
      else if (role === 'hammer') { box(tool, 0.05, 0.3, 0.05, 0, 0.1, 0, mat(COL.timber)); box(tool, 0.2, 0.08, 0.08, 0.05, 0.27, 0, mat(COL.steel)); }
      else if (role === 'paint') cyl(tool, 0.05, 0.22, 0.06, 0.05, 0, mat('#e8e8e8'), true);
      else if (role === 'plaster' || role === 'screed') box(tool, 0.34, 0.03, 0.1, 0.12, 0, 0, mat(COL.steel));
      else if (role === 'weld') box(tool, 0.04, 0.04, 0.3, 0, 0, 0, mat(COL.dark));
      if (role === 'mason') g.userData.fx = [{ k: 'puff', o: tool, on: (t, it) => Math.sin(t * 1.6 + (it.wk || 0) * 1.7) > 0.8 }]; // G4: plytų pjovimo / klojimo dulkelės
      if (role === 'weld') g.userData.fx = [{ k: 'spark', o: tool, on: (t, it) => Math.sin(t * 2.3 + (it.wk || 0)) > -0.4 }];
      g.userData.upd = (t, ph) => workerPose(body, arms, role, t, ph || 0);
      return g;
    },
    pane() { // langas, kuriuo juda aukštyn prie sienos
      const g = new T.Group();
      box(g, 1.2, 1.4, 0.07, 0, 0.9, 0, mat('#e9eef2')); box(g, 1.04, 1.24, 0.08, 0, 0.9, 0, mat(COL.glass, { roughness: 0.2, transparent: true, opacity: 0.6 }));
      return g;
    },
    drum() { // kabelio būgnas
      const g = new T.Group(), sp = new T.Group(); sp.position.y = 0.6; g.add(sp);
      cyl(sp, 0.6, 0.08, 0, 0, 0.4, mat(COL.timber)).rotation.x = Math.PI / 2; cyl(sp, 0.6, 0.08, 0, 0, -0.4, mat(COL.timber)).rotation.x = Math.PI / 2; cyl(sp, 0.4, 0.7, 0, 0, 0, mat('#2c3036')).rotation.x = Math.PI / 2;
      g.userData.upd = (t) => { sp.rotation.z = t * 1.2; };
      return g;
    },
    theodolite() { // tachimetras ant trikojo (sukasi)
      const g = new T.Group();
      [[0.5, 0.3], [-0.5, 0.3], [0, -0.55]].forEach(([x, z]) => { const l = cyl(g, 0.025, 1.4, x * 0.55, 0.7, z * 0.55, mat(COL.timber)); l.rotation.z = x * 0.35; l.rotation.x = z * 0.35; });
      const head = new T.Group(); head.position.y = 1.45; g.add(head); box(head, 0.28, 0.3, 0.22, 0, 0, 0, mat(COL.ochre)); cyl(head, 0.05, 0.3, 0.2, 0.05, 0, mat(COL.dark), true);
      g.userData.upd = (t) => { head.rotation.y = Math.sin(t * 0.5) * 1.3; };
      return g;
    },
    fan() { // sandarumo bandymo ventiliatorius (blower door) – sukasi
      const g = new T.Group(), bl = new T.Group(); bl.position.y = 1.1; g.add(bl);
      cyl(g, 0.5, 0.25, 0, 1.1, 0, mat(COL.dark)).rotation.x = Math.PI / 2; box(g, 1.1, 2.0, 0.06, 0, 1.0, -0.2, mat('#6b8799'));
      for (let i = 0; i < 3; i++) { const b = box(bl, 0.12, 0.8, 0.02, 0, 0, 0.14, mat(COL.steel)); b.rotation.z = (i * Math.PI * 2) / 3; b.position.set(-Math.sin((i * Math.PI * 2) / 3) * 0.4, Math.cos((i * Math.PI * 2) / 3) * 0.4, 0.14); }
      g.userData.upd = (t) => { bl.rotation.z = t * 14; };
      return g;
    },
    siurblys() { // autobetonsiurblys su lankstine strėle
      const g = MODEL.savivartis(); g.userData.bed.visible = false;
      const piv = new T.Group(); piv.position.set(-0.5, 2.0, 0); g.add(piv);
      const s1 = new T.Group(); s1.rotation.z = 0.95; piv.add(s1); box(s1, 4.5, 0.3, 0.3, 2.25, 0, 0, mat(COL.ochre));
      const s2 = new T.Group(); s2.position.set(4.5, 0, 0); s2.rotation.z = -1.05; s1.add(s2); box(s2, 4.0, 0.25, 0.25, 2.0, 0, 0, mat(COL.ochre));
      const s3 = new T.Group(); s3.position.set(4.0, 0, 0); s3.rotation.z = -1.47; s2.add(s3); box(s3, 2.2, 0.12, 0.12, 1.1, 0, 0, mat(COL.dark));
      const tip = new T.Object3D(); tip.position.set(2.2, 0, 0); s3.add(tip);
      g.userData.fx = [{ k: 'splash', o: tip, on: () => true }];
      g.userData.upd = (t) => { s2.rotation.z = -1.05 + Math.sin(t * 0.6) * 0.05; s3.rotation.z = -1.47 + Math.sin(t * 0.9) * 0.08; };
      return g;
    },
    tinkas() { // tinko mašina su žarna
      const g = new T.Group();
      box(g, 2.6, 0.5, 1.4, 0, 0.55, 0, mat(COL.dark)); box(g, 1.6, 0.9, 1.1, 0.2, 1.2, 0, mat(COL.blue)); const hop = new T.Mesh(CONE, mat(COL.pale)); hop.scale.set(0.7, 0.6, 0.7); hop.position.set(-0.7, 1.85, 0); hop.rotation.x = Math.PI; g.add(hop);
      const hose = box(g, 7, 0.1, 0.1, 3.6, 1.0, 0.5, mat('#2c3036')); hose.rotation.z = 0.1;
      const out = new T.Object3D(); out.position.set(7.0, 1.2, 0.5); g.add(out);
      g.userData.fx = [{ k: 'splash', o: out, on: (t) => Math.sin(t * 1.3) > -0.2 }];
      g.userData.upd = (t) => { hose.rotation.z = 0.1 + Math.sin(t * 2.4) * 0.012; };
      return g;
    },
    scaffold(H, w, d) {
      const g = new T.Group(), steel = mat(COL.scaff), px = w / 2 + 0.9, pz = d / 2 + 0.9, lv = Math.max(2, Math.ceil(H / 2));
      const side = (x0, z0, x1, z1) => {
        const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.5)), ang = Math.atan2(z1 - z0, x1 - x0);
        for (let i = 0; i <= n; i++) box(g, 0.07, H + 1, 0.07, x0 + ((x1 - x0) * i) / n, (H + 1) / 2, z0 + ((z1 - z0) * i) / n, steel);
        for (let k = 1; k <= lv; k++) {
          const r = box(g, L, 0.05, 0.05, (x0 + x1) / 2, k * 2 - 0.1, (z0 + z1) / 2, steel); r.rotation.y = -ang;
          if (k % 2) { const dk = box(g, L, 0.05, 0.7, (x0 + x1) / 2, k * 2 - 1.95, (z0 + z1) / 2, mat(COL.timber)); dk.rotation.y = -ang; }
        }
      };
      side(-px, -pz, px, -pz); side(px, -pz, px, pz); side(px, pz, -px, pz); side(-px, pz, -px, -pz);
      return g;
    },
    stakes(h) { const g = new T.Group(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => box(g, 0.08, 1.2, 0.08, a * (h.hx + 2.5), 0.6, b * (h.hz + 2.5), mat('#e6a85a'))); return g; },
    forms(h) {
      const g = new T.Group(), pl = mat(COL.timber), ex = 0.35, xs = h.hx + ex, zs = h.hz + ex;
      box(g, 2 * xs, 0.5, 0.05, 0, 0.25, -zs, pl); box(g, 2 * xs, 0.5, 0.05, 0, 0.25, zs, pl); box(g, 0.05, 0.5, 2 * zs, -xs, 0.25, 0, pl); box(g, 0.05, 0.5, 2 * zs, xs, 0.25, 0, pl);
      return g;
    },
  };

  /** Etapo technika → modelių sąrašas su vietomis (pagal namo ribas). */
  function layout(name, H, k) {
    const out = Math.max(H.hx, H.hz) + 6;
    switch (name) {
      case 'ekskavatorius': return { m: MODEL.ekskavatorius(), x: H.cx + H.hx * 0.35, z: H.cz, rot: 0, ground: true };
      case 'savivartis': return { m: MODEL.savivartis(), path: [[H.cx - out * 1.8, H.cz + H.hz + 5], [H.cx - H.hx - 4, H.cz + H.hz + 5]], ground: true };
      case 'betono maišyklė': case 'maišyklė-siurblys': return { m: MODEL['betono maišyklė'](), path: [[H.cx + out * 1.6, H.cz - H.hz - 5], [H.cx + H.hx + 4, H.cz - H.hz - 5]], ground: true, rotY: Math.PI };
      case 'betono siurblys': return { m: MODEL.siurblys(), x: H.cx + H.hx + 5.5, z: H.cz, rot: Math.PI, ground: true, static: true };
      case 'tinko mašina': return { m: MODEL.tinkas(), x: H.cx - H.hx - 7.5, z: H.cz + H.hz * 0.3, rot: 0, ground: true, static: true };
      case 'kranas': return { m: MODEL.kranas(H.top - H.base + 4, k), x: H.cx + H.hx + 5, z: H.cz - H.hz - 5, ground: true, crane: true };
      case 'volelis': return { m: MODEL.volelis(), x: H.cx - H.hx, z: H.cz + H.hz + 3, ground: true, roll: true };
      case 'pastoliai': return { m: MODEL.scaffold(H.top - H.base, 2 * H.hx, 2 * H.hz), x: H.cx, z: H.cz, ground: true, scaff: true };
      default: return null;
    }
  }

  /** Aktyvių etapų technika / dirbantieji: kuriama tik pasikeitus etapui ar fazei. */
  P._bProps = function (F) {
    if (!this._bGroup) { this._bGroup = new T.Group(); this._bGroup.name = 'build-anim'; this.scene.add(this._bGroup); this._bItems = []; }
    if (!this._bGroup.parent) this.scene.add(this._bGroup);
    const sig = this._bQuality() + '#' + F.act.map((x) => x.s.key + ':' + (x.ph ? x.ph.id : '')).join('|');
    if (sig === this._bPSig) return;
    this._bPSig = sig;
    this._bItems.forEach((it) => this._bGroup.remove(it.m));
    this._bItems = [];
    this._bFxInit(); this._bFxClear();
    this._bGB = null; this._bH = null;
    const H = this._bHouse(), p = this.p;
    const add = (it) => { it.m.traverse((c) => { if (c.isMesh) c.userData.bprop = true; }); this._bGroup.add(it.m); this._bItems.push(it); (it.m.userData.fx || []).forEach((f) => this._bFxAdd(f, it)); };
    const seen = new Set();
    F.act.forEach(({ s, ph }) => {
      (s.machines || []).forEach((name) => {
        const only = ACTIVE[name];
        if (only && ph && !only.includes(ph.id)) return;
        if (seen.has(name)) return;
        seen.add(name);
        const it = layout(name, H, s.kind);
        if (it) { it.name = name; add(it); }
      });
      const id = ph ? ph.id : '';
      if (s.kind === 'prep' && id === 'setout') add({ m: MODEL.stakes(H), static: true });
      if (s.kind === 'prep' && (id === 'dig' || id === 'level')) { [[-1, -1.2], [1.1, -1.5]].forEach(([a, b], i) => add({ m: MODEL.mound(), x: H.cx + a * (H.hx + 3.5), z: H.cz + b * (H.hz + 2.6), ground: true, static: true })); }
      if (s.kind === 'found' && id === 'form') add({ m: MODEL.forms(H), x: H.cx, z: H.cz, ground: true, static: true });
      if ((s.kind === 'frame' || s.kind === 'walls') && (id === 'walls' || id === 'slab' || id === 'lintels')) add({ m: MODEL.pallet(), x: H.cx - H.hx - 4, z: H.cz + H.hz + 2.5, ground: true, static: true });
      if (s.kind === 'openings') add({ m: MODEL.pane(), pane: true, ground: true });
      if (s.kind === 'mep') add({ m: MODEL.drum(), x: H.cx + H.hx + 3, z: H.cz + H.hz + 2.5, ground: true, static: true });
      if ((s.kind === 'prep' && id === 'setout') || s.kind === 'final') add({ m: MODEL.theodolite(), x: H.cx - H.hx - 3.5, z: H.cz + H.hz + 3, ground: true, static: true });
      if (s.kind === 'final' || s.kind === 'test') add({ m: MODEL.fan(), x: H.cx, z: H.cz + H.hz + 0.2, ground: true, static: true });
      if (s.kind === 'found' && id === 'cure') { const hs = new T.Object3D(); hs.position.set(H.cx - H.hx - 1.6, 0.8, H.cz + H.hz + 0.6); hs.rotation.y = 0; this._bGroup.add(hs); add({ m: hs, static: true, fx: true }); this._bFxAdd({ k: 'water', o: hs }, { m: hs }); } // betono laistymas
      const roles = ROLES[s.kind] || ['walk'], n = clamp(Math.round(s.workers || 0), 0, QL.workers[this._bQuality()]);
      for (let i = 0; i < n; i++) add({ m: MODEL.worker(roles[i % roles.length], this._bQuality()), role: roles[i % roles.length], wk: i, n, ring: s.kind === 'facade' || s.kind === 'frame' || s.kind === 'walls' || s.kind === 'roof', inside: s.kind === 'interior' || s.kind === 'screed', ground: true });
    });
    // pastoliai fasado etape stovi ir prieš tai, kai jau pradėti darbai prie sienų – tik fasado fazėje (aukščiau)
    this._bGroup.visible = true;
  };

  /** Judesys: kiekvienas kadras (pagal realų laiką). */
  /** Labai lėtas kameros dreifas aplink namą statybų metu (tik kol eina laikas ir vartotojas kameros nejudina) – kad matytųsi visos pusės; sklandus, be šuolių. */
  P._bDrift = function (now) {
    const a = this.bAnim;
    if (!a || !(a.speed > 0) || this.mode === 'walk') { this._bDT = 0; return; }
    if (!this._bUserHook) {
      this._bUserHook = true;
      const stamp = () => { this._bUser = performance.now(); };
      ['pointerdown', 'wheel', 'touchstart', 'keydown'].forEach((ev) => this.renderer.domElement.addEventListener(ev, stamp, { passive: true }));
    }
    const dt = this._bDT ? Math.min(0.1, (now - this._bDT) / 1000) : 0;
    this._bDT = now;
    if (!dt || now - (this._bUser || 0) < 6000 || this.orbitTween) return;
    this.orbit.theta += dt * 0.022; // ≈ 1,3 °/s
    this._applyOrbit();
    this.dirty = true;
  };
  P._bMove = function (day, now) {
    this._bDrift(now);
    const t = now / 1000;
    this._bFxUpdate(t);
    if (!this._bItems || !this._bItems.length) return;
    const H = this._bH || this._bHouse(), p = this.p;
    const F = this._bF, rise = F && F.rises.find((r) => r.g === 'shell' || r.g === 'roof' || r.g === 'facade');
    this._bItems.forEach((it) => {
      const m = it.m;
      if (it.path) { // važinėja pirmyn atgal: atvažiuoja, stovi, išvažiuoja
        const [a, b] = it.path, c = (Math.sin(t * 0.18 + (it.name === 'savivartis' ? 0 : 2)) + 1) / 2, u = ease(clamp(c * 1.4 - 0.2, 0, 1));
        m.position.x = a[0] + (b[0] - a[0]) * u; m.position.z = a[1] + (b[1] - a[1]) * u;
        m.rotation.y = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
        m.position.y = ground(p, m.position.x, m.position.z);
        it.u = u; if (m.userData.bed && m.userData.bed.visible) m.userData.bed.rotation.z = (u > 0.9 ? ease((u - 0.9) / 0.1) : 0) * 0.65; // G4: kėbulas verčiasi
      } else if (it.pane) { // G4: langas kyla prie sienos
        const u = ease((Math.sin(t * 0.35) + 1) / 2);
        m.position.x = H.cx - H.hx - 4.5 + (H.hx * 0.5 + 4.5) * u; m.position.z = H.cz - H.hz - 3 + 2.65 * u; m.position.y = ground(p, m.position.x, m.position.z) + 0.2 + u * 2.2;
      } else if (it.wk != null) { // dirbantys lėtai vaikšto aplink namą
        const sp = 0.05 + it.wk * 0.011, ph = (it.wk / Math.max(1, it.n)) * Math.PI * 2 + (it.role && it.role !== 'walk' && it.role !== 'carry' ? Math.sin(t * 0.07 + it.wk) * 0.35 : t * sp);
        const rx = it.inside ? H.hx * 0.55 : H.hx + (it.ring ? 1.4 : 5), rz = it.inside ? H.hz * 0.5 : H.hz + (it.ring ? 1.4 : 4.5);
        const x = H.cx + Math.cos(ph) * rx, z = H.cz + Math.sin(ph) * rz;
        m.position.set(x, ground(p, x, z) + (it.inside ? 0.35 : 0) + Math.abs(Math.sin(t * 2.2 + it.wk)) * 0.04, z);
        m.rotation.y = -ph - Math.PI / 2;
        if (it.ring && rise && rise.g !== 'facade') m.position.y = Math.max(m.position.y, H.base + 0.0 + (rise.f || 0) * (H.top - H.base) * (rise.g === 'shell' ? 1 : 0.8));
      } else if (it.roll) { m.position.x = it.x + Math.sin(t * 0.3) * 4; m.position.z = it.z; m.position.y = ground(p, m.position.x, m.position.z); m.rotation.y = Math.cos(t * 0.3) > 0 ? 0 : Math.PI; } else if (it.x != null && !it.placed) { m.position.set(it.x, it.ground ? ground(p, it.x, it.z) : 0, it.z); if (it.static) it.placed = true; m.rotation.y = it.rot || 0; }
      if (it.scaff) m.position.y = H.base;
      if (m.userData.upd) m.userData.upd(t, it.crane ? Math.atan2(H.cz - m.position.z, H.cx - m.position.x) : (it.wk || 0));
    });
  };

  // kol animacija valdo etapus, senas setStage (simui / app.js kas 250 ms) jų nekeičia
  const ss0 = P.setStage;
  P.setStage = function (st) { if (this.bAnim) return; return ss0.call(this, st); };

  // jei vaizdas perkuriamas (rebuild) – talpyklos nebegalioja, o animacija tęsiasi
  const rb0 = P.rebuild;
  if (rb0) {
    P.rebuild = function (...a) {
      const r = rb0.apply(this, a);
      this._bGB = null; this._bH = null; this._bPSig = null; this._bPlanes = null;
      if (this.bAnim) this._bStep(true);
      return r;
    };
  }
  const tick0 = P._tick;
  P._tick = function () {
    if (this.bAnim) { try { this._bStep(false); } catch (e) { if (!this._bErr) { this._bErr = 1; console.warn('statybų animacija: ' + e.message); } this.bAnim = null; } }
    return tick0.call(this);
  };
})();
