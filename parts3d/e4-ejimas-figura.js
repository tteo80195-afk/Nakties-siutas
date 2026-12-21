
/* ================= ĖJIMAS 33: figūros eisenos būsenos, ranka prie durų rankenos, kokybės lygiai, žingsnių įvykiai =================
 * Atskiras failas (savas IIFE), apgaubia e2-figura.js P._figAnim (pagrindinė eisena, skeletas, pėdų IK lieka ten) ir prideda:
 *  - eisenos būsenų mašiną S.gait: idle (kvėpavimas) · slow · walk · jog · run · turn (apsisukimas vietoje) · start / stop
 *    (įsibėgėjimas / sustojimas su inercija) · stairsUp / stairsDown (lipimas – pėdos ant pakopų, e2-figura.js snapFoot + IK);
 *    perėjimų žurnalas (paskutiniai 40) – testams ir derinimui;
 *  - ranką prie durų rankenos: kai durys pradeda atsidaryti / užsidaryti (priėjus arba E) ir rankena ≤ 1,4 m priekyje –
 *    artimesnė ranka dviejų kaulų IK siekia rankenos (susiliejimas 0,2 s į, 0,35 s atgal), galva pasisuka į ją;
 *  - sluoksnius: apsisukant galva veda posūkį, lipant žemyn galva nulenkta į pakopas, aukštyn – šiek tiek;
 *  - kokybės lygius (pagal e3-grafika.js gfxLevel): Žema – tik kojų IK (pėdos ant pakopų lieka – pigu, o kiaurai pakopų matytųsi),
 *    be rankos IK ir galvos sluoksnių, be gylio paruošimo piešimo (2 piešimo kvietimai vietoj 3); Vidutinė – visa IK, ranka, galva;
 *    Aukšta – dar kvėpavimo smulkmenos (pečiai);
 *  - žingsnio įvykį: pėdai nusileidus kviečiama N.EjimasGarsai.step(dangą, stiprumą) (e4-ejimas-garsai.js).
 * Viskas be naujų objektų per kadrą. */
(function () {
  const N = (window.N = window.N || {});
  const T = window.THREE;
  if (!T || !N.View3D) return;
  const P = N.View3D.prototype;
  const E = (N.Ejimas = N.Ejimas || {});
  const M = (v) => v / 100;
  // proporcijos – kaip e2-figura.js (ūgio dalimis)
  const UARM = 0.175, FARM = 0.15, HAND = 0.04, B_HEAD = 3, B_UA = [4, 6], B_FA = [5, 7];
  const THIGH = 0.245, SHIN = 0.247, BALL_X = 0.058, ANKLE_Y = 0.04, B_TH = [8, 11], B_SH = [9, 12], B_FT = [10, 13];
  const FOOT_MAX = 0.15; // pėdos posūkio riba vienam kadrui pasaulio koordinatėmis (rad, ~8,6°; kritiko riba – 15°)
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const _DOWN = new T.Vector3(0, -1, 0), _t = new T.Vector3(), _u = new T.Vector3(), _pole = new T.Vector3(), _el = new T.Vector3(), _v = new T.Vector3();
  const _q = new T.Quaternion(), _q2 = new T.Quaternion(), _qy = new T.Quaternion(), _Y = new T.Vector3(0, 1, 0), _Z = new T.Vector3(0, 0, 1), _X = new T.Vector3(1, 0, 0);
  const _box = new T.Box3(), _c = new T.Vector3();

  /** Kokybės lygis figūrai: 'low' | 'med' | 'high' (e3-grafika.js gfxLevel; N.Ejimas.quality – priverstinis, testams). */
  P._ejQ = function () { const q = E.quality || this.gfxLevel || 'med'; return q === 'low' || q === 'high' ? q : 'med'; };

  /* ---------- Pėdos atrama laiptuose ---------- */
  // e2-figura.js _figTread ima artimiausią laiptų atkarpą plane – sraigtiniuose (ir sukrautuose) laiptuose plane persidengia kelios vijos,
  // todėl pėda „kabodavo“ viršutinėje vijoje (iki 3 m). e-view.js treadY renkasi pakopą arčiausiai dabartinio aukščio (w.fy).
  const _ftr = P._figTread;
  if (_ftr) P._figTread = function (x, y, level) {
    if (this.treadY) { const t = this.treadY(x, y, level); if (t != null && Number.isFinite(t)) return t; }
    return _ftr.call(this, x, y, level);
  };

  /* ---------- Durų rankena ---------- */
  /** Rankenos taškas (pasaulio m) durims d iš e-view.js ctx._doors: vyrių ašis d.p, varčia – d.o (apskaičiuojama uždarytai). */
  function handleOf(d) {
    if (d._ejH) return d._ejH;
    if (d.cur > 0.05) return null; // atidarytų nebematuojama – palaukiama, kol užsidarys
    _box.setFromObject(d.o);
    if (_box.isEmpty()) return null;
    _box.getCenter(_c);
    const hx = d.p.x + (_c.x - d.p.x) * 1.8, hz = d.p.z + (_c.z - d.p.z) * 1.8;
    d._ejH = { x: hx, z: hz, y0: _box.min.y };
    return d._ejH;
  }
  /** Artimiausios judančios durų rankenos taikinys (cm plane + aukštis m) arba null. */
  P._ejDoorTarget = function (S) {
    const ctx = this.ctx, w = this.walk;
    if (!ctx || !ctx._doors || !ctx._doors.length) return null;
    let best = null, bd = 1e9;
    const cb = Math.cos(S.body), sb = Math.sin(S.body);
    for (let i = 0; i < ctx._doors.length; i++) {
      const d = ctx._doors[i];
      const prev = d._ejPrev == null ? d.cur : d._ejPrev;
      const mov = Math.abs(d.cur - prev) > 1e-4;
      d._ejPrev = d.cur;
      if (mov) d._ejMov = 0.45; else if (d._ejMov > 0) d._ejMov -= this._dt || 1 / 60;
      if (!(d._ejMov > 0) && !(d.cur > 0.002 && d.cur < 0.5)) continue;
      if (Math.abs(d.p.y - w.fy) > 1.5) continue;
      const h = handleOf(d);
      if (!h) continue;
      const dx = h.x * 100 - w.x, dy = h.z * 100 - w.y, dist = Math.hypot(dx, dy);
      if (dist > 140 || dist < 15) continue;
      if ((dx * cb + dy * sb) / dist < 0.15) continue; // tik priekyje
      if (dist < bd) { bd = dist; best = d; }
    }
    if (!best) {
      // spintos / šaldytuvo durelės (e4-ejimas-saveikos.js): trumpai siekiama rankenos
      const r = this._ejReach;
      if (r && performance.now() < r.until) { const dx = r.x - w.x, dy = r.y - w.y, dist = Math.hypot(dx, dy); if (dist < 140 && dist > 10 && (dx * cb + dy * sb) / dist > 0.1) return { x: r.x, y: r.y, h: r.h, dist, door: null }; }
      return null;
    }
    const h = best._ejH;
    return { x: h.x * 100, y: h.z * 100, h: 1.0, dist: bd, door: best };
  };

  /** Dviejų kaulų rankos IK į tašką tl (kūno koordinatės, ūgio dalimis), sumaišoma su esama poza svoriu k. */
  function armIK(bones, i, tl, k) {
    const ua = bones[B_UA[i]], fa = bones[B_FA[i]], side = i === 0 ? -1 : 1;
    const sh = ua.position, F2 = FARM + HAND;
    _u.subVectors(tl, sh);
    let L = _u.length();
    if (L < 1e-5) return;
    _u.divideScalar(L);
    L = clamp(L, 0.3 * (UARM + F2), (UARM + F2) * 0.985);
    const xk = (UARM * UARM - F2 * F2 + L * L) / (2 * L), hk = Math.sqrt(Math.max(0, UARM * UARM - xk * xk));
    _pole.set(-0.35, -1, side * 0.55); // alkūnė žemyn, atgal ir į šoną
    _pole.addScaledVector(_u, -_pole.dot(_u));
    if (_pole.lengthSq() < 1e-8) _pole.set(0, -1, 0); else _pole.normalize();
    _el.copy(sh).addScaledVector(_u, xk).addScaledVector(_pole, hk);
    _t.copy(sh).addScaledVector(_u, L);
    _q.setFromUnitVectors(_DOWN, _v.subVectors(_el, sh).normalize());
    ua.quaternion.slerp(_q, k);
    _v.copy(_DOWN).applyQuaternion(ua.quaternion);
    fa.position.copy(sh).addScaledVector(_v, UARM);
    _q2.setFromUnitVectors(_DOWN, _v.subVectors(_t, _el).normalize());
    fa.quaternion.slerp(_q2, k);
  }

  /** Pėdos posūkio išlyginimas (kritikas 31: atsispyrimo gale pėda pasisukdavo ~45° per kadrą). e2-figura.js pėdos pakilimą (pa) ir
   *  kryptį (ly) skaičiuoja kiekvienam kadrui iš naujo – pradedant žingsnį pa šokteli iš −0,85 į 0. Čia abu ribojami ≤ 12°/kadrą;
   *  atramos taškas (pado pagalvėlė) lieka vietoje, kulkšnis perskaičiuojama, koja – dviejų kaulų IK iki naujos kulkšnies. */
  const _ball = new T.Vector3(), _A = new T.Vector3(), _hp = new T.Vector3(), _kn = new T.Vector3(), _e2 = new T.Euler();
  function footSmooth(S, bones, dt) {
    const mx = FOOT_MAX; // per kadrą (ir lėtuose kadruose – sklandu, tik lėčiau)
    if (!S.ejFoot) S.ejFoot = [null, null];
    for (let i = 0; i < 2; i++) {
      // ribojama pasaulio koordinatėmis: pėdos kryptis pasaulyje = kūnas − ly (kūno posūkis įskaitomas)
      const f = S.feet[i], prev = S.ejFoot[i], wy = S.body - f.ly;
      if (!prev) { S.ejFoot[i] = [f.pa, wy]; continue; }
      const pa = f.pa, ly = f.ly;
      let dl = wy - prev[1]; dl -= Math.round(dl / (2 * Math.PI)) * 2 * Math.PI;
      const dp = pa - prev[0];
      const dd = Math.hypot(dp, dl);
      if (dd <= mx) { prev[0] = pa; prev[1] = wy; continue; }
      const npa = prev[0] + (dp * mx) / dd, nwy = prev[1] + (dl * mx) / dd; // bendras posūkis ≤ mx
      const nly = S.body - nwy;
      prev[0] = npa; prev[1] = nwy;
      // pagalvėlė pagal e2 pozą: kulkšnis − pasuktas poslinkis (−BALL_X, ANKLE_Y)
      const ft = bones[B_FT[i]], th = bones[B_TH[i]], sh = bones[B_SH[i]];
      const off = (p, l, out) => { const c = Math.cos(p), s2 = Math.sin(p), ox = -BALL_X * c - ANKLE_Y * s2, oy = -BALL_X * s2 + ANKLE_Y * c; return out.set(Math.cos(l) * ox, oy, -Math.sin(l) * ox); };
      _ball.copy(ft.position).sub(off(pa, ly, _v));
      _A.copy(_ball).add(off(npa, nly, _v));
      // koja iki naujos kulkšnies (kaip e2: kelias – pėdos kryptimi)
      _hp.copy(th.position);
      _u.subVectors(_A, _hp);
      let L = _u.length();
      if (L < 1e-5) continue;
      _u.divideScalar(L);
      L = clamp(L, 0.25 * (THIGH + SHIN), (THIGH + SHIN) * 0.9995);
      _A.copy(_hp).addScaledVector(_u, L);
      const xk = (THIGH * THIGH - SHIN * SHIN + L * L) / (2 * L), hk = Math.sqrt(Math.max(0, THIGH * THIGH - xk * xk));
      _pole.set(Math.cos(nly), 0.05, -Math.sin(nly) + (i === 0 ? -0.08 : 0.08));
      _pole.addScaledVector(_u, -_pole.dot(_u));
      if (_pole.lengthSq() < 1e-8) _pole.set(1, 0, 0); else _pole.normalize();
      _kn.copy(_hp).addScaledVector(_u, xk).addScaledVector(_pole, hk);
      th.quaternion.setFromUnitVectors(_DOWN, _v.subVectors(_kn, _hp).normalize());
      sh.position.copy(_kn); sh.quaternion.setFromUnitVectors(_DOWN, _v.subVectors(_A, _kn).normalize());
      ft.position.copy(_A); _e2.set(0, nly, npa, 'YZX'); ft.quaternion.setFromEuler(_e2);
    }
  }

  /* ---------- Vientisas kūnas (kritikas 4c9a: „manekenas – matosi atskiros dalys“) ---------- */
  // Į e2-figura.js geometriją (ta pati, 3 piešimo kvietimai) pridedamos sąnarių sferos / elipsoidai, centruoti sąnariuose (kaulo pradžioje),
  // todėl sukantis kaulams jos lieka vientisos ir užpildo tarpus (klubai, keliai, kulkšnys, pečiai, alkūnės, riešai, kaklas, juosmuo).
  // Aura – vienas švytintis kontūras: išpūsto apvalkalo galinės sienelės su gylio testu (vidinės dalių ribos nebešviečia).
  const JOINTS = [ // [kaulas, x, y, z, rx, ry, rz] – kaulo koordinatėmis, ūgio dalimis
    [1, 0, -0.005, 0, 0.068, 0.04, 0.088], [2, 0, 0, 0, 0.064, 0.035, 0.094], // dubuo–pilvas, pilvas–krūtinė
    [3, 0, 0.012, 0, 0.04, 0.035, 0.04], // kaklas
    [4, 0, 0, 0, 0.036, 0.036, 0.036], [6, 0, 0, 0, 0.036, 0.036, 0.036], // pečiai
    [5, 0, 0, 0, 0.027, 0.027, 0.027], [7, 0, 0, 0, 0.027, 0.027, 0.027], // alkūnės
    [5, 0, -0.15, 0, 0.02, 0.022, 0.017], [7, 0, -0.15, 0, 0.02, 0.022, 0.017], // riešai
    [8, 0, 0, 0, 0.056, 0.056, 0.056], [11, 0, 0, 0, 0.056, 0.056, 0.056], // klubai
    [9, 0, 0, 0, 0.039, 0.039, 0.039], [12, 0, 0, 0, 0.039, 0.039, 0.039], // keliai
    [10, 0, 0, 0, 0.025, 0.027, 0.025], [13, 0, 0, 0, 0.025, 0.027, 0.025], // kulkšnys
  ];
  function smoothBody(fig) {
    const pr = fig.userData.parts;
    if (!pr || pr.ejSmooth) return;
    pr.ejSmooth = true;
    if (E.skin === 'old') return; // kadrams „prieš“: e2-figura.js dalys be pakeitimų
    // vientisa oda (e4-ejimas-oda.js); jei nėra – sąnarių sferos
    if (E.skin !== false && E.skinBody && E.skinBody(fig)) {
      if (pr.mAura) { pr.mAura.side = T.BackSide; if (pr.mAura.uniforms && pr.mAura.uniforms.grow) pr.mAura.uniforms.grow.value = 0.016; pr.mAura.needsUpdate = true; }
      return;
    }
    const sk = [];
    pr.body.children.forEach((o) => { if (o.isSkinnedMesh) sk.push(o); });
    if (!sk.length) return;
    const g0 = sk[0].geometry;
    const parts = [g0];
    for (const j of JOINTS) {
      const g = new T.SphereGeometry(1, 12, 8);
      g.scale(j[4], j[5], j[6]); g.translate(j[1], j[2], j[3]);
      const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { si[i * 4] = j[0]; sw[i * 4] = 1; }
      g.setAttribute('skinIndex', new T.BufferAttribute(si, 4));
      g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
      g.deleteAttribute('uv');
      parts.push(g);
    }
    // sujungiama ranka (be BufferGeometryUtils): position, normal, skinIndex, skinWeight, index
    let nv = 0, ni = 0;
    for (const g of parts) { nv += g.attributes.position.count; ni += g.index.count; }
    const out = new T.BufferGeometry(), A = {};
    for (const [k, sz, C] of [['position', 3, Float32Array], ['normal', 3, Float32Array], ['skinIndex', 4, Uint16Array], ['skinWeight', 4, Float32Array]]) A[k] = new C(nv * sz);
    const idx = new Uint32Array(ni);
    let ov = 0, oi = 0;
    for (const g of parts) {
      for (const k in A) A[k].set(g.attributes[k].array, ov * g.attributes[k].itemSize);
      const ix = g.index.array;
      for (let i = 0; i < ix.length; i++) idx[oi + i] = ix[i] + ov;
      ov += g.attributes.position.count; oi += ix.length;
      if (g !== g0) g.dispose();
    }
    out.setAttribute('position', new T.BufferAttribute(A.position, 3));
    out.setAttribute('normal', new T.BufferAttribute(A.normal, 3));
    out.setAttribute('skinIndex', new T.BufferAttribute(A.skinIndex, 4));
    out.setAttribute('skinWeight', new T.BufferAttribute(A.skinWeight, 4));
    out.setIndex(new T.BufferAttribute(idx, 1));
    sk.forEach((o) => { o.geometry = out; });
    g0.dispose();
    // aura – vienas kontūras aplink visą siluetą
    if (pr.mAura) { pr.mAura.side = T.BackSide; if (pr.mAura.uniforms && pr.mAura.uniforms.grow) pr.mAura.uniforms.grow.value = 0.016; pr.mAura.needsUpdate = true; }
  }

  /* ---------- Būsenų mašina + sluoksniai ---------- */
  const _fa = P._figAnim;
  if (_fa) P._figAnim = function (dt) {
    const S0 = this._figS, w = this.walk;
    // perkelta (teleportas, „Ištrauk mane“, testai) – pėdos statomos iš naujo ant pakopų / grindų, ne paliekamos senoje vietoje
    const now = performance.now();
    if (S0 && S0.init) {
      // riba – pagal tikrai praėjusį laiką (lėti kadrai, pvz. programinis GPU ~1 k/s, nėra teleportas)
      const mv = Math.hypot(w.x - S0.x, w.y - S0.y), v = Math.max(Math.hypot(w.vx || 0, w.vy || 0), 450 * (w.path && w.path.length ? 1 : 0));
      const el = Math.max(dt, 1 / 60, S0.ejT ? Math.min(2, (now - S0.ejT) / 1000) : 0);
      const lim = v < 5 ? 15 : Math.max(15, (v + 60) * el * 2.5); // be greičio ir maršruto pasislinkus – perkelta
      if (mv > lim || Math.abs(w.level - S0.level) > 1) S0.init = false;
    }
    const sw0 = S0 && S0.init ? S0.feet[0].sw : false, sw1 = S0 && S0.init ? S0.feet[1].sw : false;
    if (S0 && S0.init && S0.ejHold) this._ejHoldPre(S0);
    // apsisukimas vietoje: kūnui sukantis, pėdos žengia mažais žingsneliais pakaitomis (ne tik pasisuka vietoje)
    if (!E.noPivotSteps && S0 && S0.init && this._ej && this._ej.pivot && !S0.feet[0].sw && !S0.feet[1].sw) {
      const d0 = Math.abs(Math.atan2(Math.sin(S0.feet[0].yaw - S0.body), Math.cos(S0.feet[0].yaw - S0.body)));
      const d1 = Math.abs(Math.atan2(Math.sin(S0.feet[1].yaw - S0.body), Math.cos(S0.feet[1].yaw - S0.body)));
      const f = d0 >= d1 ? S0.feet[0] : S0.feet[1];
      // arti laiptų (≤ 80 cm) – be žingsnelių (pėdų fazė lieka tinkama lipimui; e2 pakopų žingsniai)
      let nearSt = false;
      if (this._onStairs) for (let k = 0; k < 8 && !nearSt; k++) { const a = (k * Math.PI) / 4, x = w.x + Math.cos(a) * 80, y = w.y + Math.sin(a) * 80; nearSt = this._onStairs(x, y, w.level) || this._onStairs(x, y, w.level - 1); }
      if (!nearSt && Math.max(d0, d1) > 0.35) {
        f.sw = true; f.t = 0; f.dur = 0.16; f.lock = false;
        f.fx = f.x; f.fz = f.z; f.fy = f.y; f.fyaw = f.yaw; f.tx = f.x; f.tz = f.z; f.ty = f.y; f.tyaw = f.yaw; f.rx = f.rz = 1e9;
      }
    }
    const fresh = !S0 || !S0.init;
    // pastatyta laiptuose – kūnas atsuka į laiptų kryptį (aukštyn ar žemyn, kas arčiau): pėdos tada vienoje pakopoje, ne skersai per dvi
    if (fresh && this._figStair && this.treadY && this._figStair(w.x, w.y, w.level)) {
      let best = null, bh = 0.05;
      const h0 = this.treadY(w.x, w.y, w.level);
      for (let k = 0; k < 16; k++) {
        const a = (k * Math.PI) / 8, h = this.treadY(w.x + Math.cos(a) * 35, w.y + Math.sin(a) * 35, w.level) - h0;
        if (h > bh) { bh = h; best = a; }
      }
      if (best != null) {
        const b0 = w.body != null ? w.body : w.yaw, d = Math.cos(best - b0) >= 0 ? best : best + Math.PI;
        w.body = Math.atan2(Math.sin(d), Math.cos(d));
      }
    }
    // „spustelėk ir eik“ (maršrutas) – e-view.js w.vx nenaudoja (0), figūra slysdavo be žingsnių: greitis – iš poslinkio
    let vx0 = null, vy0 = null;
    if (S0 && S0.init && dt > 0 && w.path && w.path.length && Math.hypot(w.vx || 0, w.vy || 0) < 1) {
      const ddx = w.x - S0.x, ddy = w.y - S0.y;
      if (Math.hypot(ddx, ddy) > 0.3) { vx0 = w.vx; vy0 = w.vy; w.vx = ddx / dt; w.vy = ddy / dt; }
    }
    // figūra buvo paslėpta (kamera prie jos), bet eisena tęsta (žr. _figPre žemiau) – e2 neatstato iš naujo (!_figOn), tęsia
    if (S0 && S0.init && this._ejHidAnim && !this._figOn) this._figOn = true;
    let r;
    try { r = _fa.call(this, dt); } finally { if (vx0 !== null || vy0 !== null) { w.vx = vx0; w.vy = vy0; } }
    const S = this._figS;
    if (S) S.ejT = now;
    if (!S || !S.init) return r;
    // ką tik pastatyta laiptuose – abi pėdos ant tos pakopos, kuri po kūno centru (ne ant žemesnės, jei centras prie pakopos krašto)
    if (fresh && S.stair && this.treadY) { this._ejPlant(S); if (this._ejHoldPre(S)) _fa.call(this, 0); } // poza – su pastatytomis pėdomis
    try { if (!fresh) footSmooth(S, this._fig.userData.parts.bones, dt); else S.ejFoot = null; this._ejGround(S); this._ejPost(S, dt, [sw0, sw1]); } catch (e) { if (!this._ejErr) { this._ejErr = true; console.warn('ėjimo sluoksniai', e); } }
    return r || S.reach > 0.01;
  };

  /** Žemė po figūra: šaknis (w.fy) laiptuose – nuožulni (kamerai), o pėdos – ant pakopų. Žiedas po kojomis – ant pakopos po centru
   *  (treadY), ribų dėžė (SkinnedMesh.boundingBox) – nuo žemiausios pėdos, kad niekas nebūtų „po pakopa“. */
  P._ejGround = function (S) {
    const w = this.walk, pr = this._fig.userData.parts, H = N.clamp(this.userHeight || 175, 100, 230) / 100;
    const ty = this.treadY ? this.treadY(w.x, w.y, w.level) : w.fy;
    const lo = Math.min(S.out[0], S.out[1]);
    let gy = ty;
    // žiedas – ne žemiau už žemiausią pėdą ir ne aukščiau už aukščiausią (pakopos krašte)
    gy = Math.max(Math.min(gy, Math.max(S.out[0], S.out[1])), lo);
    pr.marks.position.y = gy - w.fy + 0.02;
    const by = (Math.min(lo, gy) - w.fy) / H;
    pr.body.children.forEach((o) => { if (o.isSkinnedMesh && o.boundingBox) o.boundingBox.min.y = by; });
    S.ground = gy;
  };

  /** Stovėsena laiptuose (ką tik pastatyta): jei ±20 cm aplink centrą yra žemesnė pakopa – galinė pėda ant jos, kita – ant pakopos po
   *  centru (kaip žmogus, stovintis ant laiptų); kitaip abi ant pakopos po centru. Visa pėda (kulnas–pagalvėlė) – vienoje pakopoje.
   *  Pastatytos pėdos „laikomos“ (S.ejHold), kol figūra nepajuda – e2-figura.js ramybės žingsneliai jų nebeperstato. */
  P._ejPlant = function (S) {
    const w = this.walk, H = N.clamp(this.userHeight || 175, 100, 230) / 100, tyC = this.treadY(w.x, w.y, w.level);
    let tyL = tyC;
    for (const d of [[20, 0], [-20, 0], [0, 20], [0, -20]]) { const t = this.treadY(w.x + d[0], w.y + d[1], w.level); if (t != null && t < tyL) tyL = t; }
    const dx = Math.cos(S.body), dz = Math.sin(S.body), a = -0.06 * H, b = 0.035 * H;
    const tr = (x, z) => this._figTread(x * 100, z * 100, w.level);
    const fits = (x, z, ty) => Math.abs(tr(x, z) - ty) < 0.02 && Math.abs(tr(x + dx * a, z + dz * a) - ty) < 0.02 && Math.abs(tr(x + dx * b, z + dz * b) - ty) < 0.02;
    // galinė pėda (mažesnė projekcija į kūno kryptį) – ant žemesnės pakopos
    const X = w.x / 100, Z = w.y / 100, pr = S.feet.map((f) => (f.x - X) * dx + (f.z - Z) * dz);
    const rear = pr[0] <= pr[1] ? 0 : 1;
    const want = [tyC, tyC];
    if (tyL < tyC - 0.02) want[rear] = tyL;
    S.ejHold = [null, null];
    let moved = false;
    for (let i = 0; i < 2; i++) {
      const f = S.feet[i], ty = want[i];
      if (f.sw) continue;
      if (Math.abs(f.y - ty) < 0.02 && fits(f.x, f.z, ty)) { S.ejHold[i] = [f.x, f.z, f.y]; continue; }
      let hit = false;
      for (let k = 1; k <= 12 && !hit; k++) for (let sg = 1; sg >= -1 && !hit; sg -= 2) for (let ax = 0; ax < 2 && !hit; ax++) {
        if (ax && k > 5) continue; // į šoną – ne toliau 15 cm
        const o = sg * k * 0.03, x = f.x + (ax ? -dz : dx) * o, z = f.z + (ax ? dx : dz) * o;
        if (fits(x, z, ty)) { f.x = x; f.z = z; f.y = ty; hit = moved = true; S.ejHold[i] = [x, z, ty]; }
      }
    }
    S.ejHoldAt = [w.x, w.y, w.level];
    return moved;
  };
  /** Laikomos pėdos (prieš e2-figura.js kadrą): jei figūra nepajudėjo – kiekviena laikoma pėda „nusileidžia“ savo vietoje (užbaigtas
   *  žingsnis, f.lock – taikinys nekeičiamas), todėl e2 ramybės žingsneliai jos neperstato, o dubuo nuleidžiamas, kad ją pasiektų. */
  P._ejHoldPre = function (S) {
    const w = this.walk, h = S.ejHold, at = S.ejHoldAt;
    if (!h) return false;
    if (S.loco || !at || at[2] !== w.level || Math.hypot(w.x - at[0], w.y - at[1]) > 3 || Math.hypot(w.vx || 0, w.vy || 0) > 5) { S.ejHold = null; return false; }
    for (let i = 0; i < 2; i++) {
      const f = S.feet[i], q = h[i];
      if (!q) continue;
      f.sw = true; f.t = 1; f.dur = 1; f.lock = true;
      f.fx = f.tx = f.x = q[0]; f.fz = f.tz = f.z = q[1]; f.fy = f.ty = f.y = q[2]; f.fyaw = f.tyaw = f.yaw = S.body;
    }
    return true;
  };

  P._ejPost = function (S, dt, sw) {
    const w = this.walk, q = this._ejQ(), ej = this._ej || {}, bones = this._fig.userData.parts.bones;
    const H = N.clamp(this.userHeight || 175, 100, 230) / 100;
    if (S.reach == null) { S.reach = 0; S.gait = 'idle'; S.log = []; S.ejVy = 0; S.fy0 = w.fy; S.surface = null; S.lead = 0; S.gaitT = 0; }
    // --- vertikalus greitis (laiptai aukštyn / žemyn) ---
    const vy = dt > 0 ? (w.fy - S.fy0) / dt : 0;
    S.fy0 = w.fy;
    S.ejVy += (vy - S.ejVy) * Math.min(1, dt * 8);
    // --- eisenos būsena ---
    const inN = w.inN || 0, input = inN !== S.inN0 || !!(w.path && w.path.length) || !!ej.pivot;
    S.inN0 = inN;
    const spd = S.spd;
    const tgt = w.gait && E.GAIT && E.GAIT[w.gait] ? E.GAIT[w.gait].v : 150;
    let g;
    if (ej.pivot || (spd < 25 && Math.abs(S.turn) > 1.4)) g = 'turn';
    else if (spd < 12 && !S.loco) g = 'idle';
    else if (S.stair && S.ejVy > 0.04) g = 'stairsUp';
    else if (S.stair && S.ejVy < -0.04) g = 'stairsDown';
    else if (!input && spd > 12) g = 'stop';
    else if (input && spd < tgt * 0.85 && (S.gait === 'idle' || S.gait === 'start' || S.gait === 'turn' || S.gait === 'stop')) g = 'start';
    else g = w.gait === 'sneak' && spd < 110 ? 'sneak' : E.gaitOf ? E.gaitOf(spd) : spd < 205 ? 'walk' : 'run';
    if (g !== S.gait) { S.log.push([g, Math.round(S.time * 1000) / 1000]); if (S.log.length > 40) S.log.shift(); S.gait = g; S.gaitT = 0; } else S.gaitT += dt;
    // --- žingsnių įvykiai (pėda nusileido) ---
    for (let i = 0; i < 2; i++) {
      if (sw[i] && !S.feet[i].sw) {
        const f = S.feet[i];
        let sf = N.EjimasGarsai ? N.EjimasGarsai.surface(this, f.x * 100, f.z * 100, w.level, !!S.stair) : null;
        if (E.stepFx && sf && !this._ejHidden) sf = E.stepFx(this, f.x * 100, f.z * 100, w.level, f.yaw, sf, spd) || sf; // orai: sniegas / balos (e4-ejimas-orai.js)
        S.surface = sf;
        S.steps = (S.steps || 0) + 1;
        if ((this._ejAct && this._ejAct.tub) || this._ejWT) { /* įlipant į kubilą / baseiną – ne žingsniai (pliūkštelėjimas jau groja) */ }
        else if (this._ejWater) { if (N.EjimasGarsai && N.EjimasGarsai.splash && !this._ejHidden && this._ejWmode !== 'swim') N.EjimasGarsai.splash(0.12); } // brendant – pliūkštelėjimai, ne žingsniai
        else if (N.EjimasGarsai && sf && !this._ejHidden) N.EjimasGarsai.step(sf, clamp(0.25 + spd / 420, 0.2, 1.25), i ? 0.25 : -0.25, N.EjimasGarsai.reverbAt ? N.EjimasGarsai.reverbAt(this, f.x * 100, f.z * 100, w.level) : 0);
      }
    }
    // --- kvėpavimas: bėgant / risnojant – kas antrą žingsnį (įkvėpimas / iškvėpimas pakaitomis), sustojus po bėgimo – sunkiai alsuoja ---
    const G2 = N.EjimasGarsai;
    const runL = spd > 300 ? 1 : spd > 205 ? 0.55 : 0;
    S.ejTired = clamp((S.ejTired || 0) + (runL ? dt * 0.3 * runL : -dt * 0.12), 0, 1); // ~3 s bėgimo – uždusęs, ~7 s – atsigauna
    if (G2 && G2.breath && !this._ejHidden && !this._ejWater) {
      if (runL && S.steps !== S.ejBrStep && S.steps % 2 === 0) { S.ejBrStep = S.steps; S.ejBrIn = !S.ejBrIn; G2.breath(0.12 + 0.25 * runL + 0.2 * S.ejTired, S.ejBrIn); }
      else if (!runL && S.ejTired > 0.08) {
        S.ejBrT = (S.ejBrT || 0) - dt;
        if (S.ejBrT <= 0) { S.ejBrIn = !S.ejBrIn; S.ejBrT = S.ejBrIn ? 0.45 : 0.55 + (1 - S.ejTired) * 0.8; G2.breath(0.1 + 0.4 * S.ejTired, S.ejBrIn); }
      }
    }
    // --- gylio paruošimas (Žema – be jo) ---
    const pr = this._fig.userData.parts;
    const dp = q !== 'low';
    this._fig.traverse((o) => { if (o.material === pr.mDepth && o.visible !== dp) o.visible = dp; });
    // --- bėgimo / risnojimo rankos (kaip GTA / RDR): žastas mojuoja priešingai to paties šono kojai, alkūnė sulenkta ~90° ---
    const kr = clamp((S.run - 0.2) / 0.6, 0, 1) * 0.9;
    if (kr > 0.01) {
      const pel = bones[0].position.x, half = Math.max(0.08, (0.5 * (S.stepLen || 0.7 * H)) / H);
      for (let i = 0; i < 2; i++) {
        if ((q !== 'low' && S.reach > 0.05 && S.rS === i) || (q !== 'low' && S.hrail > 0.05 && S.hrS === i)) continue;
        const side = i === 0 ? -1 : 1, ua = bones[B_UA[i]], fa = bones[B_FA[i]];
        const fl = clamp((bones[B_FT[i]].position.x - pel) / half, -1, 1);
        const sw = -fl * 0.85 + 0.05, el = 1.55, ab = 0.12 * -side;
        _v.set(Math.sin(sw), -Math.cos(sw) * Math.cos(ab), -Math.cos(sw) * Math.sin(ab));
        _q.setFromUnitVectors(_DOWN, _v); ua.quaternion.slerp(_q, kr);
        _v.copy(_DOWN).applyQuaternion(ua.quaternion);
        fa.position.copy(ua.position).addScaledVector(_v, UARM);
        _v.set(Math.sin(sw + el), -Math.cos(sw + el) * Math.cos(ab), -Math.cos(sw + el) * Math.sin(ab));
        _q2.setFromUnitVectors(_DOWN, _v); fa.quaternion.slerp(_q2, kr);
      }
    }
    // --- liemens pasvirimas bėgant (kaip GTA, iki ~12°): krūtinė, galva ir rankos pasukami apie juosmenį (sąnariai lieka sujungti) ---
    // + įsibėgėjant – dar į priekį, stabdant (sustojimas su inercija) – trumpam atgal
    const sp = S.spd || 0, a0 = dt > 0 && S.ejSp0 != null ? (sp - S.ejSp0) / dt : 0;
    S.ejSp0 = sp; S.ejAcc = (S.ejAcc || 0) + (a0 - (S.ejAcc || 0)) * Math.min(1, dt * 15);
    const ac = S.ejAcc;
    const lw = 0.22 * clamp((sp - 200) / 180, 0, 1) + 0.07 * clamp(ac / 1500, 0, 1) - 0.13 * clamp(-ac / 1000, 0, 1) * clamp(sp / 100, 0, 1)
      + (g === 'stairsUp' ? 0.09 : g === 'stairsDown' ? -0.04 : 0) // lipant aukštyn – į priekį, žemyn – kiek atsilošia
      + (this._ej && this._ej.sneak ? 0.32 : 0); // sėlinant – palinkęs
    S.ejLean = (S.ejLean || 0) + (lw - (S.ejLean || 0)) * Math.min(1, dt * 8);
    // pasvirimas į posūkį (bėgant / einant lanku): apie išilginę ašį, kaip e2 dubens leanR
    const bank = clamp(((S.turn || 0) * sp) / 100 * 0.05, -0.16, 0.16);
    S.ejBank = (S.ejBank || 0) + (bank - (S.ejBank || 0)) * Math.min(1, dt * 6);
    if (Math.abs(S.ejLean) > 0.003 || Math.abs(S.ejBank) > 0.003) {
      const piv = bones[1].position;
      _q.setFromAxisAngle(_Z, -S.ejLean);
      if (Math.abs(S.ejBank) > 0.003) { _q2.setFromAxisAngle(_X, S.ejBank); _q.premultiply(_q2); }
      for (const bi of [2, 3, 4, 5, 6, 7]) {
        const bn = bones[bi];
        bn.position.sub(piv).applyQuaternion(_q).add(piv);
        bn.quaternion.premultiply(_q);
      }
    }
    // sąveikos (e4-ejimas-saveikos.js): sėdėti, atsiremti į turėklą – poza viršija eiseną
    if (this._ejAct && this._ejActPose) { this._ejActPose(S, bones, H, dt, armIK); S.reach = 0; S.hrail = 0; return; }
    if (q === 'low') { S.reach = 0; return; }
    // --- ranka prie rankenos ---
    const dtg = this._ejDoorTarget(S);
    let want = 0;
    if (dtg) {
      const cb = Math.cos(S.body), sb = Math.sin(S.body), X = M(w.x), Z = M(w.y);
      const dx = M(dtg.x) - X, dz = M(dtg.y) - Z;
      const lx = (dx * cb + dz * sb) / H, lz = (-dx * sb + dz * cb) / H, ly = clamp((dtg.h) / H, 0.35, 0.7);
      const i = lz < 0 ? 0 : 1;
      // nepasiekiama (> 1,4 rankos ilgio nuo peties) – ranka tik kyla link jos
      S.rS = i; S.rT = S.rT || new T.Vector3();
      S.rT.set(lx, ly, lz);
      want = dtg.dist < 110 ? 1 : 0.6;
      S.rDoor = dtg.door;
    }
    const rate = want > S.reach ? dt / 0.2 : dt / 0.35;
    S.reach = want > S.reach ? Math.min(want, S.reach + rate) : Math.max(want, S.reach - rate);
    if (S.reach > 0.001 && S.rT) {
      const k = S.reach * S.reach * (3 - 2 * S.reach);
      armIK(bones, S.rS, S.rT, k);
      // galva – į rankeną
      const hb = bones[B_HEAD];
      const ya = Math.atan2(-S.rT.z, S.rT.x) * 0.5 * k;
      _qy.setFromAxisAngle(_Y, clamp(ya, -0.6, 0.6)); hb.quaternion.premultiply(_qy);
      _q.setFromAxisAngle(_Z, -0.2 * k); hb.quaternion.multiply(_q);
    }
    // --- ranka ant turėklo (laiptuose; jei durų rankena nesiekiama) ---
    const rt = S.reach < 0.05 ? this._ejRailTarget(S, H) : null;
    let rw = 0;
    if (rt) {
      const cb = Math.cos(S.body), sb = Math.sin(S.body), dx = rt[0] / 100 - M(w.x), dz = rt[1] / 100 - M(w.y);
      const lz = (-dx * sb + dz * cb) / H, i = lz < 0 ? 0 : 1;
      S.hrS = i; S.hrT = S.hrT || new T.Vector3();
      S.hrT.set((dx * cb + dz * sb) / H, (rt[2] - w.fy) / H, lz);
      // pasiekiama: nuo peties ≤ rankos ilgio
      const sh = bones[B_UA[i]].position, reachL = UARM + FARM + HAND;
      rw = _v.subVectors(S.hrT, sh).length() < reachL * 1.02 ? 1 : 0;
      if (S.hrSide != null && S.hrSide !== i && S.hrail > 0.05) rw = 0; // ranka keičiama tik nuleidus kitą
    }
    S.hrail = S.hrail || 0;
    S.hrail = rw > S.hrail ? Math.min(rw, S.hrail + dt / 0.25) : Math.max(rw, S.hrail - dt / 0.3);
    if (S.hrail > 0.05 || rw) S.hrSide = S.hrS; else if (S.hrail <= 0.001) S.hrSide = null;
    if (S.hrail > 0.001 && S.hrT) armIK(bones, S.hrS, S.hrT, S.hrail * S.hrail * (3 - 2 * S.hrail));
    // --- galva: apsisukant veda posūkį, laiptais žemyn – žiūri į pakopas ---
    const hb = bones[B_HEAD];
    const lead = g === 'turn' ? clamp(S.turn * 0.12, -0.35, 0.35) : 0;
    S.lead += (lead - S.lead) * Math.min(1, dt * 10);
    if (Math.abs(S.lead) > 0.002) { _qy.setFromAxisAngle(_Y, -S.lead); hb.quaternion.premultiply(_qy); }
    // stovint ilgiau (> 3 s) – lėtai apsidairo (kaip žaidimuose), sėlinant – galva pakelta (kompensuoja palinkimą)
    const look = g === 'idle' && S.still > 3 ? 0.45 * Math.sin((Math.PI * 2 * (S.still - 3)) / 9) * clamp((S.still - 3) / 1.5, 0, 1) : 0;
    S.ejLook = (S.ejLook || 0) + (look - (S.ejLook || 0)) * Math.min(1, dt * 3);
    if (Math.abs(S.ejLook) > 0.002) { _qy.setFromAxisAngle(_Y, S.ejLook); hb.quaternion.premultiply(_qy); }
    const pitch = g === 'stairsDown' ? -0.3 : g === 'stairsUp' ? -0.12 : this._ej && this._ej.sneak ? 0.22 : 0;
    S.hp = (S.hp || 0) + (pitch - (S.hp || 0)) * Math.min(1, dt * 5);
    if (Math.abs(S.hp) > 0.002) { _q.setFromAxisAngle(_Z, S.hp); hb.quaternion.multiply(_q); }
    // --- ramybės animacijos (kaip GTA): po ~10 s stovėjimo kas ~7 s – pasitempia (rankos virš galvos), rankos ant klubų, žvilgsnis į laikrodį ---
    if (g === 'idle' && S.still > 10 && !this._ejAct) {
      const cyc = 7, k0 = S.still - 10, n = Math.floor(k0 / cyc), tt = k0 - n * cyc, D = 2.8;
      const kind = ['stretch', 'hips', 'watch'][n % 3];
      const wgt = tt < D ? Math.min(1, tt / 0.5, (D - tt) / 0.6) : 0;
      S.ejFid = wgt > 0 ? kind : null; S.ejFidW = wgt;
      if (wgt > 0.001) {
        const k = wgt * wgt * (3 - 2 * wgt);
        for (let i = 0; i < 2; i++) {
          const sd = i === 0 ? -1 : 1;
          if (kind === 'stretch') armIK(bones, i, _t.set(0.03, 1.12, sd * 0.09), k);
          else if (kind === 'hips') armIK(bones, i, _t.set(0.02, 0.56, sd * 0.155), k);
          else if (i === 0) armIK(bones, 0, _t.set(0.2, 0.7, -0.02), k); // kairė ranka priešais krūtinę – žiūri į laikrodį
        }
        if (kind === 'stretch') { _q.setFromAxisAngle(_Z, 0.18 * k); bones[B_HEAD].quaternion.multiply(_q); }
        if (kind === 'watch') { _q.setFromAxisAngle(_Z, -0.35 * k); bones[B_HEAD].quaternion.multiply(_q); _qy.setFromAxisAngle(_Y, 0.25 * k); bones[B_HEAD].quaternion.premultiply(_qy); }
      }
    } else { S.ejFid = null; S.ejFidW = 0; }
    // Aukšta: smulkus kvėpavimo pečių kilimas stovint
    if (q === 'high' && g === 'idle') {
      const br = Math.sin((Math.PI * 2 * S.time) / 3.8) * 0.004;
      for (let i = 0; i < 2; i++) { if (S.reach > 0.01 && S.rS === i) continue; bones[B_UA[i]].position.y += br; bones[B_FA[i]].position.y += br; }
    }
  };

  /* ---------- Turėklas ---------- */
  // Laiptų daiktas po figūra (e2 aprašo centras = daikto x, y) ir jo turėklai (N.stairGeom(...).rail: rails, h). Tiesūs: 'left' / 'right'
  // – x = ∓(w/2 − 4 cm) daikto koordinatėmis (kaip d-furn.js buildStairs); L / U – vidinė pusė; sraigtiniai: 'outer' – spindulys min(w, d)/2 − 4 cm.
  // Grąžina [x, y (cm plane), aukštis (m)] – turėklo viršus figūros eigos vietoje (truputį priekyje) arba null.
  const RAILC = new WeakMap();
  P._ejRailTarget = function (S, H) {
    const d = S.stair, w = this.walk, p = this.p;
    if (!d || !p || !N.stairGeom) return null;
    let it = null;
    for (let li = w.level; li >= w.level - 1 && !it; li--) { const wl = this.wd && this.wd.get(li); if (wl) it = wl.stairs.find((q) => q.x === d.cx && q.y === d.cy) || null; }
    if (!it) return null;
    let rc = RAILC.get(it);
    if (!rc || rc.rev !== p._rev) {
      let g = null; try { g = N.stairGeom(it, p); } catch (e) { g = null; }
      const def = N.ITEMS[it.cat], dm = N.itemDims(it);
      rc = { rev: p._rev, rails: (g && g.rail && g.rail.rails) || [], h: g && g.rail && g.rail.h ? g.rail.h / 100 : 0.9, kind: def && def.stairs, w: dm.w, d: dm.d };
      RAILC.set(it, rc);
    }
    if (!rc.rails.length) return null;
    const a = ((it.rot || 0) * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
    const fx = Math.cos(S.body) * 12, fy = Math.sin(S.body) * 12; // 12 cm priekyje
    let x, y;
    if (rc.kind === 'straight') {
      // figūros vieta daikto koordinatėmis; turėklas – arčiau esantis iš turimų šonų
      const lx0 = (w.x + fx - it.x) * ca + (w.y + fy - it.y) * sa, ly0 = -(w.x + fx - it.x) * sa + (w.y + fy - it.y) * ca;
      const sides = [];
      if (rc.rails.includes('left')) sides.push(-1);
      if (rc.rails.includes('right')) sides.push(1);
      if (!sides.length) return null;
      const sx = sides.reduce((b2, s2) => (Math.abs(s2 * (rc.w / 2 - 4) - lx0) < Math.abs(b2 * (rc.w / 2 - 4) - lx0) ? s2 : b2), sides[0]);
      const lx = sx * (rc.w / 2 - 4);
      x = it.x + lx * ca - ly0 * sa; y = it.y + lx * sa + ly0 * ca;
    } else if (rc.kind === 'spiral' && rc.rails.includes('outer')) {
      const R = Math.min(rc.w, rc.d) / 2 - 4, vx = w.x + fx - it.x, vy = w.y + fy - it.y, L = Math.hypot(vx, vy) || 1;
      x = it.x + (vx / L) * R; y = it.y + (vy / L) * R;
    } else if (rc.kind === 'L' || rc.kind === 'U' || rc.kind === 'Lw' || rc.kind === 'Uw') {
      // kaip d-furn.js buildStairs: L ir U turėklo stovai – vidinėje (atviroje) pusėje, ėjimo linija ± (pakopos plotis / 2 − 4 cm)
      const pa = rc.path || (rc.path = N.stairWorldPath ? N.stairWorldPath(it) : null);
      if (!pa || pa.length < 2) return null;
      const qx = w.x + fx, qy = w.y + fy;
      let best = null;
      for (let i = 0; i < pa.length - 1; i++) {
        const ax = pa[i][0], ay = pa[i][1], bx = pa[i + 1][0] - ax, by = pa[i + 1][1] - ay, L2 = bx * bx + by * by;
        if (L2 < 1e-6) continue;
        const t = clamp(((qx - ax) * bx + (qy - ay) * by) / L2, 0, 1), px = ax + bx * t, py = ay + by * t, dd = Math.hypot(qx - px, qy - py);
        if (!best || dd < best.dd) { const L = Math.sqrt(L2); best = { dd, px, py, dx: bx / L, dy: by / L }; }
      }
      const U = rc.kind[0] === 'U', side = U ? -1 : 1, fw = U ? (rc.w - 10) / 2 : Math.min(110, rc.w / 2), off = fw / 2 - 4; // pasukamos (Lw / Uw) – kaip L / U
      x = best.px - best.dy * side * off; y = best.py + best.dx * side * off;
    } else return null;
    // aukštis: pakopų linija (nuožulni) toje vietoje + turėklo aukštis
    const z = this._floorAt(x, y, w.level, w.fy);
    if (!z || !Number.isFinite(z.y) || Math.abs(z.y - w.fy) > 0.6) return null;
    return [x, y, z.y + rc.h + 0.02];
  };

  // ramybės animacijos – kadrai prašomi ir po 15 s (e2 _figBusy kvėpavimą tada sustabdo), ~15 k/s
  const _fb = P._figBusy;
  if (_fb) P._figBusy = function () {
    const r = _fb.apply(this, arguments);
    const S = this._figS;
    if (r || !S || !this._figOn || this.mode !== 'walk' || !(S.still > 9.5)) return r;
    const now = performance.now();
    if (now - (this._ejFidT || 0) < 66) return false;
    this._ejFidT = now;
    return true;
  };

  /* ---------- Paslėpta figūra (kamera prie pat jos, trečiu asmeniu) – eisena tęsiama ---------- */
  // e2-figura.js _figPre nepiešia figūros, kai kamera prispausta prie sienos; skeletas ir būsenos vis tiek atnaujinami, kad
  // vėl pasirodžius pėdos būtų vietoje, o būsena / žingsniai nesustotų (žingsnių garsai tada – pagal atstumą, e4-ejimas-garsai.js).
  const _fp = P._figPre;
  if (_fp) P._figPre = function (dtSim) {
    if (this._fig && !this._fig.userData.parts.ejSmooth) { try { smoothBody(this._fig); } catch (e) { console.warn('ėjimo sluoksniai', e); } }
    // ankštai (P kamera: t3.fpk) figūra neslepiama – lieka matoma ir permatoma pagal kameros atstumą iki galvos (žr. žemiau),
    // todėl nereikia perjungti į pirmą asmenį (Kokybė K3: 1↔3 persijungimai). N.Ejimas.nearFade = false – kaip e2.
    const t3 = this.mode === 'walk' && this.camType === 'third' ? this.third : null;
    let fk = null;
    if (E.nearFade !== false && t3 && t3.fpk > 0) { fk = t3.fpk; t3.fpk = 0; }
    let f;
    try { f = _fp.call(this, dtSim); } finally { if (fk != null) t3.fpk = fk; }
    if (f && t3 && E.nearFade !== false) {
      const pr = f.userData.parts, H = N.clamp(this.userHeight || 175, 100, 230) / 100, c = this.cam.position, w = this.walk;
      const dh = Math.hypot(c.x - M(w.x), c.y - (w.fy + H * 0.9), c.z - M(w.y));
      const k = clamp((dh - 0.22) / 0.5, 0.08, 1); // ≤ 0,22 m (kamera galvoje) – beveik nematoma, ≥ 0,72 m – įprasta
      if (k < 1) { pr.mBody.opacity = Math.min(pr.mBody.opacity, 0.92 * k); pr.mRing.opacity *= k; if (pr.mAura.uniforms) pr.mAura.uniforms.k.value *= Math.max(0.3, k); }
      this._ejNear = +k.toFixed(2);
    }
    // vientisa oda – mažiau permatoma (0,82 → 0,92), kad persidengimai nesimatytų; aura lieka (e2-figura.js nustato kiekvienam kadrui)
    if (f && f.userData.parts.ejSkin && f.userData.parts.mBody.opacity <= 0.821 && !(this._ejNear < 1)) f.userData.parts.mBody.opacity *= 0.92 / 0.82;
    if (f && !f.userData.parts.ejSmooth) { try { smoothBody(f); } catch (e) { console.warn('ėjimo sluoksniai', e); } }
    if (!f && this._fig && this.mode === 'walk' && this.camType === 'third' && this.walk && this.walk.placed && this.p) {
      const now = performance.now();
      const dt = dtSim > 0 ? Math.min(0.1, dtSim) : this._figT ? Math.min(0.1, Math.max(0, (now - this._figT) / 1000)) : 1 / 60;
      this._figT = now;
      this._ejHidden = true; this._figOn = true;
      try { this._figAnim(dt); } catch (e) { /* kaip e2-figura.js – vienas įspėjimas */ }
      this._ejHidden = false; this._figOn = false; this._ejHidAnim = true;
      // grupės vieta ir posūkis – kaip e2 _figPre (kad pasirodžius ir matuojant nebūtų šuolio)
      const S = this._figS, fg = this._fig, w = this.walk, H = N.clamp(this.userHeight || 175, 100, 230) / 100;
      if (S && S.init) { fg.position.set(M(w.x), w.fy, M(w.y)); fg.rotation.y = -S.body; fg.userData.parts.body.scale.setScalar(H); }
    }
    if (f) this._ejHidAnim = false;
    return f;
  };

  // kadras nepiešiamas (dar kompiliuojamos medžiagos, nieko nepasikeitė) – figūros eisena vis tiek atnaujinama kiekvieną tiką
  const _tick = P._tick;
  if (_tick) P._tick = function () {
    const t0 = this._figT;
    const r = _tick.apply(this, arguments);
    if (this.mode === 'walk' && this.camType === 'third' && this.walk && this.walk.placed && this.p && this._figT === t0 && this._figPre && !this._busy) {
      try { const f = this._figPre(); if (f) this.scene.remove(f); } catch (e) { /* nepiešta – nesvarbu */ }
    }
    return r;
  };

  /* ---------- Testams ir sąsajai ---------- */
  const _fs = P.figState;
  if (_fs) P.figState = function () {
    const o = _fs.call(this), S = this._figS;
    o.gait = S && S.gait ? S.gait : 'idle';
    o.gaitName = (E.NAMES && E.NAMES[o.gait]) || o.gait;
    o.reach = S && S.reach ? Math.round(S.reach * 1000) / 1000 : 0;
    o.rail = S && S.hrail ? Math.round(S.hrail * 1000) / 1000 : 0;
    o.act = this._ejAct ? { kind: this._ejAct.kind, phase: this._ejAct.phase, k: Math.round(this._ejAct.k * 1000) / 1000 } : null;
    o.hint = this._ejHintTxt || '';
    o.fidget = S && S.ejFid ? S.ejFid : null;
    o.tired = S && S.ejTired ? Math.round(S.ejTired * 100) / 100 : 0;
    o.surface = (S && S.surface) || null;
    o.steps = (S && S.steps) || 0;
    o.quality = this._ejQ();
    o.log = S && S.log ? S.log.slice() : [];
    o.vy = S && S.ejVy ? Math.round(S.ejVy * 1000) / 1000 : 0;
    o.wgait = this.walk.gait || 'walk';
    if (S && S.reach > 0.01 && this._fig) {
      // plaštakos galas (pasaulio m) – testams: ar ranka pasiekė rankeną
      const fa = this._fig.userData.parts.bones[B_FA[S.rS]];
      _v.copy(_DOWN).applyQuaternion(fa.quaternion).multiplyScalar(FARM + HAND).add(fa.position);
      this._fig.userData.parts.body.updateMatrixWorld(true);
      _v.applyMatrix4(this._fig.userData.parts.body.matrixWorld);
      o.hand = [Math.round(_v.x * 100), Math.round(_v.z * 100), Math.round(_v.y * 100) / 100];
      const h = S.rDoor ? S.rDoor._ejH : null;
      if (h) o.handle = [Math.round(h.x * 100), Math.round(h.z * 100), Math.round((this.walk.fy + 1.0) * 100) / 100];
    }
    return o;
  };
})();
