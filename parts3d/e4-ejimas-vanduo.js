
/* ================= ĖJIMAS 33: baseinas – figūra vandeniu neina kaip grindimis =================
 * Baseinai: lauko zonos `type: 'pool'` (b-build.js) ir sklypo objektai `pool` / `pond` (p.site.objs, i-site.js).
 *  - kraštas – ėjimo kliūtis (P API N.WALK_OBST): einant link baseino figūra sustoja prie krašto (iš vidaus – neišeina);
 *  - prie krašto (≤ 75 cm, veidu į vandenį) – užuomina „E – įlipti į baseiną“, E: per 0,7 s įlipama (pliūkštelėjimas); jei baseinas turi
 *    laiptus (`stairs: { a, b, d }` – laukiama iš APLINKOS) – įlipama / išlipama tik jais, palaipsniui nusileidžiant;
 *  - vandenyje: prie krašto (< 80 cm) – brenda (iki juosmens, lėtai), toliau – plaukia: kūnas gulsčias ant vandens, rankos kraulu,
 *    kojos plasnoja, kiekvienas mostas – tylus pliūkštelėjimas; greitis 80 cm/s (Shift – 140);
 *  - prie krašto iš vidaus – „E – išlipti iš baseino“. Būsena: figState().water ('wade' | 'swim' | null). */
(function () {
  const N = (window.N = window.N || {});
  const T = window.THREE;
  if (!T || !N.View3D) return;
  const P = N.View3D.prototype;
  const E = (N.Ejimas = N.Ejimas || {});
  const M = (v) => v / 100;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const UARM = 0.175, THIGH = 0.245, SHIN = 0.247, B_UA = [4, 6], B_FA = [5, 7], B_TH = [8, 11], B_SH = [9, 12], B_FT = [10, 13], B_HEAD = 3;

  function inPoly(x, y, pts) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1] || 1e-9) + a[0]) c = !c; } return c; }
  /** Baseinų daugiakampiai aukšte li (cm plane). */
  function pools(p, li) {
    const out = [];
    if (!p) return out;
    // baseino laiptai (→ APLINKA: formatas) – zonos `stairs` arba sklypo objekto `cfg.stairs`: { a: [x, y], b: [x, y] – viršutinė
    // pakopa ant krašto (cm), d – laiptų ilgis į baseiną (cm, numatyta 120) }; kai yra – įlipama / išlipama tik jais, nusileidžiant palaipsniui
    const st = (q) => (q && q.a && q.b ? { a: q.a, b: q.b, d: q.d || 120 } : null);
    for (const r of p.rooms || []) if (r.type === 'pool' && (r.level || 0) === li && r.pts && r.pts.length >= 3) out.push({ pts: r.pts, id: 'r:' + r.id, stairs: st(r.stairs) });
    if (li === 0) for (const o of (p.site && (p.site.objs || p.site.objects)) || []) if ((o.kind === 'pool' || o.kind === 'pond') && o.geom && o.geom.pts && o.geom.pts.length >= 3) out.push({ pts: o.geom.pts, id: 's:' + (o.id || out.length), stairs: st(o.cfg && o.cfg.stairs) });
    return out;
  }
  E.pools = pools;
  /** Artimiausias kraštas: { d, qx, qy, nx, ny (išorinė normalė nuo taško į kraštą) }. */
  function edgeNear(pts, x, y) {
    let b = null;
    for (let i = 0; i < pts.length; i++) {
      const A = pts[i], B = pts[(i + 1) % pts.length], vx = B[0] - A[0], vy = B[1] - A[1], L2 = vx * vx + vy * vy || 1;
      const t = clamp(((x - A[0]) * vx + (y - A[1]) * vy) / L2, 0, 1), qx = A[0] + vx * t, qy = A[1] + vy * t, d = Math.hypot(qx - x, qy - y);
      if (!b || d < b.d) b = { d, qx, qy, nx: (qx - x) / (d || 1), ny: (qy - y) / (d || 1) };
    }
    return b;
  }

  // kraštas – ėjimo kliūtis (e-view.js walkData)
  N.WALK_OBST = N.WALK_OBST || [];
  N.WALK_OBST.push((p, li) => {
    const segs = [];
    for (const pl of pools(p, li)) for (let i = 0; i < pl.pts.length; i++) segs.push({ a: pl.pts[i], b: pl.pts[(i + 1) % pl.pts.length], r: 4 });
    return { segs };
  });

  /* ---------- Sąveika (e4-ejimas-saveikos.js _ejFind / _ejDo) ---------- */
  P._ejWaterFind = function () {
    const w = this.walk, fx = Math.cos(w.body != null ? w.body : w.yaw), fy = Math.sin(w.body != null ? w.body : w.yaw);
    if (this._ejWT) return null;
    for (const pl of pools(this.p, w.level)) {
      const inside = inPoly(w.x, w.y, pl.pts);
      if (pl.stairs) { // su laiptais – tik prie jų
        const S = pl.stairs, mx = (S.a[0] + S.b[0]) / 2, my = (S.a[1] + S.b[1]) / 2, c = N.G ? N.G.centroid(pl.pts) : [mx, my];
        let nx = c[0] - mx, ny = c[1] - my; const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L; // į baseiną
        const ex = edgeNear([S.a, S.b], w.x, w.y);
        if (!inside && ex && ex.d < 80 && nx * fx + ny * fy > 0.3) return { kind: 'water', d: ex.d + 15, enter: true, pool: pl, x1: mx + nx * (S.d + 20), y1: my + ny * (S.d + 20), T: 0.7 + S.d / 200, text: 'įlipti į baseiną laiptais' };
        if (inside && Math.hypot(w.x - mx, w.y - my) < S.d + 70 && -(nx * fx + ny * fy) > 0.3) return { kind: 'water', d: 30, enter: false, pool: pl, x1: mx - nx * 45, y1: my - ny * 45, T: 0.7 + S.d / 200, text: 'išlipti laiptais' };
        continue;
      }
      const e = edgeNear(pl.pts, w.x, w.y);
      if (!e || e.d > 75) continue;
      if (!inside) {
        // iš lauko: žiūrima į kraštą (link vandens)
        if (e.nx * fx + e.ny * fy < 0.3) continue;
        return { kind: 'water', d: e.d + 15, enter: true, pool: pl, x1: e.qx + e.nx * 55, y1: e.qy + e.ny * 55, text: 'įlipti į baseiną' };
      }
      if (e.nx * fx + e.ny * fy < 0.3) continue; // iš vidaus – žiūrima į kraštą
      return { kind: 'water', d: e.d + 15, enter: false, pool: pl, x1: e.qx + e.nx * 55, y1: e.qy + e.ny * 55, text: 'išlipti iš baseino' };
    }
    return null;
  };
  P._ejWaterDo = function (c) {
    const w = this.walk;
    this._ejWT = { t: 0, x0: w.x, y0: w.y, x1: c.x1, y1: c.y1, enter: c.enter, pool: c.pool, T: c.T || 0.7 };
    w.vx = w.vy = 0; w.path = null;
    if (N.EjimasGarsai && N.EjimasGarsai.splash) N.EjimasGarsai.splash(c.enter ? 0.9 : 0.5);
    this.dirty = true;
    return true;
  };
  // perėjimo metu nejudama
  const _ai = P._ejActIn;
  if (_ai) P._ejActIn = function (dt, f, s) { if (this._ejWT) return [0, 0]; return _ai.call(this, dt, f, s); };
  const _ws = P._walkStep;
  if (_ws) P._walkStep = function (dt) {
    const r = _ws.call(this, dt);
    const T2 = this._ejWT, w = this.walk;
    if (T2 && this.mode === 'walk') {
      T2.t += dt;
      const u = clamp(T2.t / T2.T, 0, 1), e = u * u * (3 - 2 * u);
      w.x = T2.x0 + (T2.x1 - T2.x0) * e; w.y = T2.y0 + (T2.y1 - T2.y0) * e;
      w.body = Math.atan2(T2.y1 - T2.y0, T2.x1 - T2.x0); w.vx = w.vy = 0;
      if (u >= 1) { this._ejWater = T2.enter ? T2.pool : null; this._ejWT = null; }
      this.dirty = true;
      return true;
    }
    // vandenyje: jei kažkaip atsidurta už baseino ribų (perkelta) – būsena nuimama
    if (this._ejWater && !inPoly(w.x, w.y, this._ejWater.pts)) this._ejWater = null;
    return r || !!this._ejWater;
  };
  // vandenyje – lėčiau
  const _wg = P._walkGait;
  if (_wg) P._walkGait = function (run, L) {
    const g = _wg.call(this, run, L);
    if (this._ejWater) { g.v = run ? 140 : 80; g.a = g.v / 0.45; this.walk.dec = g.v / 0.6; this.walk.gait = 'swim'; }
    return g;
  };
  // sąveikų kandidatai ir E – iš e4-ejimas-saveikos.js
  const _ff = P._ejFind;
  if (_ff) P._ejFind = function () {
    const a = _ff.call(this), b = this.mode === 'walk' && this.walk && this.walk.placed ? this._ejWaterFind() : null;
    if (this._ejWater && !this._ejWT) return b && !b.enter ? b : null; // vandenyje – tik išlipti
    return b && (!a || b.d < a.d) ? b : a;
  };
  const _do = P._ejDo;
  if (_do) P._ejDo = function () {
    const c = this._ejCurrent && this._ejCurrent();
    if (c && c.kind === 'water') { this._ejCand = null; return this._ejWaterDo(c); }
    return _do.call(this);
  };

  /* ---------- Figūra vandenyje ---------- */
  const _q = new T.Quaternion(), _v = new T.Vector3(), _DOWN = new T.Vector3(0, -1, 0), _Z = new T.Vector3(0, 0, 1), _X1 = new T.Vector3(1, 0, 0), _NY = new T.Vector3(0, -1, 0);
  const _fp = P._figPre;
  if (_fp) P._figPre = function (dtSim) {
    const f = _fp.call(this, dtSim);
    const fig = f || this._fig;
    if (!fig) return f;
    const pr = fig.userData.parts, w = this.walk, wat = this._ejWater;
    const H = N.clamp(this.userHeight || 175, 100, 230) / 100;
    const now = performance.now(), dt = dtSim > 0 ? dtSim : Math.min(0.1, Math.max(0, (now - (this._ejWtT || now)) / 1000));
    this._ejWtT = now;
    // brendimas (prie krašto) ↔ plaukimas: sklandus perėjimas sw 0…1
    let wantSw = 0, inW = 0;
    if (wat) { const e = edgeNear(wat.pts, w.x, w.y); wantSw = e && e.d < 80 ? 0 : 1; inW = 1; }
    else if (this._ejWT) inW = this._ejWT.enter ? clamp(this._ejWT.t / this._ejWT.T, 0, 1) : 1 - clamp(this._ejWT.t / this._ejWT.T, 0, 1);
    this._ejSw = (this._ejSw || 0) + (wantSw - (this._ejSw || 0)) * Math.min(1, dt * 3);
    this._ejIn = inW;
    const sw = this._ejSw * (wat ? 1 : 0);
    if (inW < 0.001 && sw < 0.001) { if (pr.ejWet) { pr.body.rotation.z = 0; pr.body.position.set(0, 0, 0); pr.ejWet = false; fig.updateMatrixWorld(true); } this._ejWmode = null; return f; }
    pr.ejWet = true;
    this._ejWmode = wat ? (sw > 0.5 ? 'swim' : 'wade') : null;
    // brendant – iki juosmens (figūra nuleidžiama), plaukiant – gulsčiai ant vandens
    const sink = 0.55 * H * inW * (1 - sw);
    pr.body.rotation.z = -1.38 * sw;
    pr.body.position.set(-0.48 * H * sw, -sink - 0.1 * H * sw, 0);
    if (sw > 0.02) {
      // kraulas: rankos sukasi (≈ 1,4 s mostas), kojos plasnoja; poza pagal e2 dubenį / pečius
      const bones = pr.bones, t = (this._ejSwT = (this._ejSwT || 0) + dt * (0.6 + Math.min(1, Math.hypot(w.vx || 0, w.vy || 0) / 80)));
      for (let i = 0; i < 2; i++) {
        const sd = i === 0 ? -1 : 1, th = (2 * Math.PI * t) / 1.4 + i * Math.PI;
        const ua = bones[B_UA[i]], fa = bones[B_FA[i]];
        _v.set(Math.sin(th), Math.cos(th), sd * 0.14).normalize();
        _q.setFromUnitVectors(_DOWN, _v); ua.quaternion.slerp(_q, sw);
        _v.copy(_DOWN).applyQuaternion(ua.quaternion);
        fa.position.copy(ua.position).addScaledVector(_v, UARM);
        _v.set(Math.sin(th + 0.35), Math.cos(th + 0.35), sd * 0.1).normalize();
        _q.setFromUnitVectors(_DOWN, _v); fa.quaternion.slerp(_q, sw);
        const ph = 2 * Math.PI * t * 2.4 + i * Math.PI, hip = bones[B_TH[i]].position;
        const td = new T.Vector3(Math.sin(ph) * 0.2, -1, sd * 0.05).normalize(), sdv = new T.Vector3(Math.sin(ph - 0.6) * 0.28, -1, sd * 0.05).normalize();
        _q.setFromUnitVectors(_DOWN, td); bones[B_TH[i]].quaternion.slerp(_q, sw);
        const kn = hip.clone().addScaledVector(td, THIGH);
        bones[B_SH[i]].position.lerp(kn, sw);
        _q.setFromUnitVectors(_DOWN, sdv); bones[B_SH[i]].quaternion.slerp(_q, sw);
        bones[B_FT[i]].position.lerp(kn.clone().addScaledVector(sdv, SHIN), sw);
        _q.setFromUnitVectors(_X1, _NY); bones[B_FT[i]].quaternion.slerp(_q, sw); // pėdos ištiestos
      }
      // galva – pakelta (žiūri į priekį, ne į dugną)
      _q.setFromAxisAngle(_Z, 0.85 * sw); bones[B_HEAD].quaternion.multiply(_q);
      // mostas – tylus pliūkštelėjimas (kai ranka įeina į vandenį)
      const st = Math.floor((t / 1.4) * 2);
      if (st !== this._ejStroke) { if (this._ejStroke != null && N.EjimasGarsai && N.EjimasGarsai.splash && Math.hypot(w.vx || 0, w.vy || 0) > 20) N.EjimasGarsai.splash(0.18); this._ejStroke = st; }
    }
    fig.updateMatrixWorld(true);
    return f;
  };
  const _fs = P.figState;
  if (_fs) P.figState = function () { const o = _fs.call(this); o.water = this._ejWater ? this._ejWmode || 'wade' : null; return o; };
  E.edgeNear = edgeNear;
})();
