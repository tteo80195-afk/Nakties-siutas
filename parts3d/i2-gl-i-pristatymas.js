/* ================= GRAFIKA-L 10: „Perspektyva“ – kino skrydis aplink namą (scenos ir apšvietimo dalis) =================
 * API (mygtukas, Esc, sąsaja – EKRANAS / FABLE-A; čia – kelias pagal sceną, apšvietimas, pasiruošimas ir atstatymas):
 *   N.GL.cine.path(view)                 → { keys:[{t,pos,look,fov}], dur, win, room } – kelias pagal namą: tolis → kiemas → terasa → pro langą į svetainę
 *   N.GL.cine.at(view, t)                → { pos, look, fov } – kamera laiku t (s): centripetinis Catmull-Rom, laikas → lanko ilgis monotoniniu kubiniu (greitis tolydus, pradžia / pabaiga lėtėja)
 *   N.GL.cine.play(view, { mood:'auksine'|'esamas', speed, esc, onEnd }) → { stop() } – grojimas (rAF), Esc praleidžia, pabaigoje kamera grąžinama
 *   N.GL.cine.stills(view, { mood, w:1920, h:1080 }) → Promise<[{ name, url, t }]> – 3 kadrai pristatymui (tolis, terasa, svetainė)
 *   N.GL.cine.active(view) – ar groja.
 * Apšvietimas skrydžio metu: 'auksine' – giedra, saulė 6–16° virš horizonto iš lauko į svetainės langą (~35° kampu: ilgi šešėliai ant terasos,
 * saulė krenta į kambarį); 'esamas' – dabartinis paros laikas ir orai. Artimų šešėlių kaskada seka žiūrėjimo tašką; GV vidaus režimas (ekspozicija,
 * IBL) įsijungia kamerai perėjus pro langą (vietoj ėjimo režimo – kameros padėtis). Medžiagos sukompiliuojamos prieš skrydį (be strigčių). */
(function () {
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D) return;
  const P = N.View3D.prototype, M = (v) => v / 100;
  N.GL = N.GL || { hooks: [] };

  /* ---------- scenos analizė: svetainė, didžiausias jos lauko langas, terasa ---------- */
  function area(pts) { let A = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; A += a[0] * b[1] - b[0] * a[1]; } return A / 2; }
  function cen(pts) { let x = 0, y = 0; pts.forEach((q) => { x += q[0]; y += q[1]; }); return [x / pts.length, y / pts.length]; }
  function segD(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); }
  function inPoly(p, pts) { return N.G && N.G.inPoly ? N.G.inPoly(p, pts) : false; }
  function analyse(view) {
    const p = view.p; if (!p || !p.rooms) return null;
    const rooms = p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r) && r.pts && r.pts.length >= 3);
    if (!rooms.length) return null;
    const living = rooms.find((r) => r.type === 'living') || rooms.slice().sort((a, b) => Math.abs(area(b.pts)) - Math.abs(area(a.pts)))[0];
    const outer = (N.levelPolys && N.levelPolys(p, 0)) || [];
    const terr = p.rooms.filter((r) => r.level === 0 && N.isOutdoor(r) && r.type === 'terrace' && r.pts && r.pts.length >= 3);
    let best = null;
    (p.openings || []).filter((o) => o.level === 0).forEach((o) => {
      const glass = o.kind === 'window' || /glass|slide|hst|terr/i.test((o.type || '') + (o.style || ''));
      if (!glass) return;
      // svetainės sienoje (≤ 40 cm nuo jos krašto)
      let dl = 1e9; for (let i = 0; i < living.pts.length; i++) dl = Math.min(dl, segD([o.x, o.y], living.pts[i], living.pts[(i + 1) % living.pts.length]));
      if (dl > 40) return;
      // išorinė siena ir normalė į lauką
      let ext = null;
      outer.forEach((pts) => {
        const sg = area(pts) > 0 ? 1 : -1;
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length], d = segD([o.x, o.y], a, b);
          if (!ext || d < ext.d) { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; ext = { d, n: [dy / L * sg, -dx / L * sg] }; }
        }
      });
      if (!ext || ext.d > 45) return;
      // normalė turi rodyti iš svetainės (taškas už lango – ne kambaryje)
      if (inPoly([o.x + ext.n[0] * 60, o.y + ext.n[1] * 60], living.pts)) ext.n = [-ext.n[0], -ext.n[1]];
      const w = o.w || 100, h = o.h || 120, sill = o.sill != null ? o.sill : o.kind === 'door' ? 0 : 90;
      const out = [o.x + ext.n[0] * 350, o.y + ext.n[1] * 350];
      const tb = terr.some((r) => inPoly(out, r.pts)) ? 2.5 : terr.length ? 1 / (1 + Math.min(...terr.map((r) => Math.hypot(cen(r.pts)[0] - out[0], cen(r.pts)[1] - out[1]))) / 500) : 1;
      const sc = w * Math.min(h, 240) * tb * (sill < 40 ? 1.4 : 1);
      if (!best || sc > best.sc) best = { sc, o, n: ext.n, w, h, sill };
    });
    if (!best) return null;
    const hb = view._bbox ? view._bbox() : N.houseBBox(p);
    return { living, win: best, terr, hb, levels: (p.levels || []).length || 1 };
  }

  /** Pagrindinis fasadas: išorės sienų kraštinės (visi aukštai) – langų / durų plotas, įėjimo durys +6 m²; grupuojama pagal normalės kryptį (±15°). */
  function mainFacade(p) {
    if (!N.levelPolys || !p.openings) return null;
    const acc = [];
    (p.levels || [{ idx: 0 }]).forEach((l) => (N.levelPolys(p, l.idx) || []).forEach((pts) => {
      const sg = area(pts) > 0 ? 1 : -1;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 50) continue;
        let nn = [dy / L * sg, -dx / L * sg]; const mp = [(a[0] + b[0]) / 2 + nn[0] * 80, (a[1] + b[1]) / 2 + nn[1] * 80]; if (inPoly(mp, pts)) nn = [-nn[0], -nn[1]]; let w = 0;
        p.openings.forEach((o) => { if (o.level !== l.idx || segD([o.x, o.y], a, b) > 45) return; w += ((o.w || 100) * (o.h || 120)) / 1e4 + (o.kind === 'door' && /^ext/.test(o.type || '') ? 6 : 0); });
        if (!w) continue;
        const ang = Math.atan2(nn[1], nn[0]), g = acc.find((q) => Math.abs(Math.atan2(Math.sin(q.a - ang), Math.cos(q.a - ang))) < 0.26);
        if (g) g.w += w; else acc.push({ a: ang, w, n: nn });
      }
    }));
    if (!acc.length) return null;
    return acc.sort((x, y) => y.w - x.w)[0].n;
  }
  /* ---------- kelias ---------- */
  const V = (x, y, z) => new T.Vector3(x, y, z);
  function path(view) {
    const A = analyse(view); if (!A) return null;
    const p = view.p, w = A.win, n = w.n, o = w.o;
    const gr = (x, z) => (N.Terrain && N.Terrain.ground ? N.Terrain.ground(p, x * 100, z * 100) || 0 : 0) / 100;
    const fz = M(N.levelZ ? N.levelZ(p, 0) : 0);
    const hc = [M((A.hb.x0 + A.hb.x1) / 2), M((A.hb.y0 + A.hb.y1) / 2)];
    const W = [M(o.x), M(o.y)], s0 = [-n[1], n[0]];
    // šonas: į tą pusę, kur nuo lango daugiau sklypo (arba nuo namo centro)
    const toC = (W[0] - hc[0]) * s0[0] + (W[1] - hc[1]) * s0[1];
    // kiemo taškas: pirmiausia ta pusė, kur nuo namo centro; jei vaizdą į langą užstoja namo sparnas / medis – kita pusė
    const wy0 = fz + 1.5, from = V(M(o.x) + n[0] * 0.9, wy0, M(o.y) + n[1] * 0.9);
    const free = (sd) => { const K0 = V(M(o.x) + n[0] * 12 + sd[0] * 7, wy0 + 3, M(o.y) + n[1] * 12 + sd[1] * 7), d = K0.clone().sub(from), L = d.length();
      try { const rc = new T.Raycaster(from, d.normalize(), 0, L), h = rc.intersectObjects(view.root ? view.root.children : [], true).find((x) => x.object.visible && !(x.object.material && x.object.material.transparent)); return h ? h.distance / L : 1; } catch (e) { return 1; } };
    const sA = toC >= 0 ? s0 : [-s0[0], -s0[1]], sB = [-sA[0], -sA[1]], fA = free(sA), fB = fA < 0.97 ? free(sB) : 0;
    const s = fA >= 0.97 || fA >= fB ? sA : sB;
    const rot = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
    const sgn = s[0] * s0[0] + s[1] * s0[1] > 0 ? 1 : -1;
    const H = A.levels * 3 + 3;
    const wy = fz + N.clamp(M(w.sill) + M(Math.min(w.h, 240)) * 0.5, 1.2, 1.55);
    // kambario gylis: kiek galima įskristi (taškas lieka svetainėje)
    let depth = 1.2; for (let d = 1.2; d <= 4.5; d += 0.2) { if (inPoly([o.x - n[0] * d * 100, o.y - n[1] * d * 100], A.living.pts)) depth = d; else break; }
    const lc = cen(A.living.pts), LC = [M(lc[0]), M(lc[1])];
    const at = (b, dn, ds) => [b[0] + n[0] * dn + s[0] * ds, b[1] + n[1] * dn + s[1] * ds];
    const k = [];
    const key = (t, xz, y, lxz, ly, fov) => k.push({ t, pos: V(xz[0], y, xz[1]), look: V(lxz[0], ly, lxz[1]), fov });
    const far = Math.max(42, Math.hypot(A.hb.w, A.hb.h) / 100 * 2.2), mid = far * 0.62, g0 = gr(hc[0], hc[1]);
    // pradžia – pagrindinis fasadas 3/4 kampu (daugiausia langų ploto + įėjimas), tada lanku link svetainės lango
    const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), aW = Math.atan2(n[1], n[0]), F0 = mainFacade(p) || n, aF = Math.atan2(F0[1], F0[0]);
    let dl = wrap(aW - aF); const sg2 = Math.abs(dl) < 0.05 ? -sgn : Math.sign(dl);
    const a0 = aF - sg2 * 0.72, a1 = aF + sg2 * 0.2, dir = (a) => [Math.cos(a), Math.sin(a)];
    const d0 = dir(a0), d1 = dir(a1);
    key(0, [hc[0] + d0[0] * far, hc[1] + d0[1] * far], g0 + H + 15, hc, g0 + H * 0.35, 40);
    key(3.8, [hc[0] + d1[0] * mid, hc[1] + d1[1] * mid], g0 + H + 6, hc, g0 + H * 0.3, 42);
    dl = wrap(aW - a1);
    if (Math.abs(dl) > 1.2) { const d2 = dir(a1 + dl * 0.55); key(6.3, [hc[0] + d2[0] * mid * 0.8, hc[1] + d2[1] * mid * 0.8], g0 + H + 3.5, [hc[0] * 0.5 + W[0] * 0.5, hc[1] * 0.5 + W[1] * 0.5], g0 + H * 0.25, 44); }
    const K = at(W, 12, 7); key(8.5, K, gr(K[0], K[1]) + 4.6, at(W, 0, 1.2), fz + 1.6, 46);
    const Tt = at(W, 4.8, 1.6); key(12, Tt, Math.max(gr(Tt[0], Tt[1]) + 1.7, fz + 1.55), W, wy, 50);
    const W1 = at(W, 0.7, 0); key(14.6, W1, wy, at(W, -3, 0), wy - 0.1, 54);
    const I1 = at(W, -Math.min(2.2, depth), 0); key(16.6, I1, wy - 0.05, [LC[0] * 0.5 + at(W, -6, 1.5)[0] * 0.5, LC[1] * 0.5 + at(W, -6, 1.5)[1] * 0.5], fz + 1.15, 60);
    // pabaiga: kambario gilumoje pasisukama 3/4 į lango sieną – šone matyti vakarinis sodas pro langą, kitoje pusėje – kambarys
    const I2 = at(W, -depth, 1.0); key(19, I2, wy - 0.1, at(W, -depth * 0.45, -4.5), fz + 1.05, 62);
    return { keys: k, dur: k[k.length - 1].t, win: o, room: A.living, n, s };
  }

  /** Centripetinis Catmull-Rom tarp p1 ir p2 (u 0..1). */
  function cr(p0, p1, p2, p3, u) {
    const a = 0.5, tj = (pa, pb, ti) => ti + Math.pow(Math.max(1e-4, pa.distanceTo(pb)), a);
    const t0 = 0, t1 = tj(p0, p1, t0), t2 = tj(p1, p2, t1), t3 = tj(p2, p3, t2), t = t1 + (t2 - t1) * u;
    const L = (pa, pb, ta, tb) => pa.clone().multiplyScalar((tb - t) / (tb - ta)).add(pb.clone().multiplyScalar((t - ta) / (tb - ta)));
    const A1 = L(p0, p1, t0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3), B1 = L(A1, A2, t0, t2), B2 = L(A2, A3, t1, t3);
    return L(B1, B2, t1, t2);
  }
  /** Laikas → kreivės parametras per lanko ilgį: s(t) – monotoninis kubinis per (t_i, s_i) (greitis tolydus ir per mazgus), u(s) – iš lentelės. */
  function arcTable(P0) {
    if (P0.arc) return P0.arc;
    const k = P0.keys, n = k.length, U = [], S = [], st = 0.02;
    let prev = null, acc = 0;
    for (let u = 0; u <= n - 1 + 1e-9; u += st) { const q = rawPos(P0, Math.min(u, n - 1)); if (prev) acc += q.distanceTo(prev); prev = q; U.push(Math.min(u, n - 1)); S.push(acc); }
    const knots = k.map((q, i) => ({ t: q.t, s: S[Math.round(i / st)] }));
    return (P0.arc = { U, S, knots });
  }
  function rawPos(P0, u) {
    const k = P0.keys, n = k.length, i = Math.min(n - 2, Math.floor(u)), f = u - i;
    const ext = (j) => (j < 0 ? k[0].pos.clone().multiplyScalar(2).sub(k[1].pos) : j > n - 1 ? k[n - 1].pos.clone().multiplyScalar(2).sub(k[n - 2].pos) : k[j].pos);
    return cr(ext(i - 1), k[i].pos, k[i + 1].pos, ext(i + 2), f);
  }
  function uAt(P0, t) {
    const A = arcTable(P0), kn = A.knots, n = kn.length;
    if (t <= 0) return 0; if (t >= kn[n - 1].t) return n - 1;
    // monotoninis kubinis s(t), galuose greitis 0
    const d = []; for (let i = 0; i < n - 1; i++) d.push((kn[i + 1].s - kn[i].s) / (kn[i + 1].t - kn[i].t));
    const m = [0]; for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i])); m.push(0);
    let i = 0; while (i < n - 2 && t > kn[i + 1].t) i++;
    const h = kn[i + 1].t - kn[i].t, x = (t - kn[i].t) / h, x2 = x * x, x3 = x2 * x;
    const sv = (2 * x3 - 3 * x2 + 1) * kn[i].s + (x3 - 2 * x2 + x) * h * m[i] + (-2 * x3 + 3 * x2) * kn[i + 1].s + (x3 - x2) * h * m[i + 1];
    let lo = 0, hi = A.S.length - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (A.S[mid] < sv) lo = mid; else hi = mid; }
    const ds = A.S[hi] - A.S[lo] || 1; return A.U[lo] + (A.U[hi] - A.U[lo]) * N.clamp((sv - A.S[lo]) / ds, 0, 1);
  }
  function sample(P0, t) {
    const k = P0.keys, n = k.length, u = N.clamp(uAt(P0, t), 0, n - 1), i = Math.min(n - 2, Math.floor(u)), f = u - i;
    const g = (j, f2) => k[N.clamp(j, 0, n - 1)][f2];
    const ext = (j, f2) => (j < 0 ? k[0][f2].clone().multiplyScalar(2).sub(k[1][f2]) : j > n - 1 ? k[n - 1][f2].clone().multiplyScalar(2).sub(k[n - 2][f2]) : g(j, f2));
    const pos = cr(ext(i - 1, 'pos'), g(i, 'pos'), g(i + 1, 'pos'), ext(i + 2, 'pos'), f);
    const look = cr(ext(i - 1, 'look'), g(i, 'look'), g(i + 1, 'look'), ext(i + 2, 'look'), f);
    const fe = f * f * (3 - 2 * f), fov = g(i, 'fov') + (g(i + 1, 'fov') - g(i, 'fov')) * fe;
    return { pos, look, fov };
  }
  function at(view, t) { const P0 = view._glCinePath || (view._glCinePath = path(view)); return P0 ? sample(P0, t) : null; }

  /* ---------- apšvietimas ---------- */
  /** Auksinė valanda pristatymui: saulė 6–16° iš lauko į svetainės langą, ~35° kampu nuo lango normalės. */
  function goldenHour(view, P0, month) {
    if (!view.sunVector) return null;
    let best = null;
    for (let h = 4; h <= 23.5; h += 0.1) {
      const sv = view.sunVector(h, month); if (!(sv.alt > 6 && sv.alt < 16)) continue;
      const L = Math.hypot(sv.v.x, sv.v.z) || 1, c = (sv.v.x * P0.n[0] + sv.v.z * P0.n[1]) / L, ang = Math.acos(N.clamp(c, -1, 1));
      const sc = Math.cos(Math.abs(ang - 0.6)) - Math.abs(sv.alt - 10) * 0.01;
      if (!best || sc > best.s) best = { s: sc, h };
    }
    return best && best.s > 0.2 ? best.h : view.bestHour ? view.bestHour('golden', month) : 19.5;
  }
  function prepare(view, o) {
    const P0 = (view._glCinePath = path(view));
    if (!P0) return null;
    const S = {
      mode: view.mode, camType: view.camType, daylight: Object.assign({}, view.daylight || {}), cutaway: view.cutaway,
      orbit: { t: view.orbit.target.clone(), th: view.orbit.theta, ph: view.orbit.phi, r: view.orbit.radius, look: view.orbit.look },
      fov: view.cam.fov, wx: N.GL.weather && N.GL.weather.get ? Object.assign({}, N.GL.weather.get()) : null,
    };
    if (view.mode === 'walk') { if (N.App && N.App.v3 === view && N.App.setCamType) N.App.setCamType('top'); else if (view.setCamType) view.setCamType('top', { tween: false }); }
    if (view.cutaway && view.setCutaway) view.setCutaway(false);
    if ((o.mood || 'auksine') === 'auksine') {
      const m0 = (view.daylight && view.daylight.month) || 7, month = m0 >= 4 && m0 <= 9 ? m0 : 7;
      if (N.GL.weather && S.wx && (S.wx.sky !== 'giedra' || S.wx.snow) && month !== 12) N.GL.weather.set({ sky: 'giedra', snow: false });
      view.setDaylight({ hour: goldenHour(view, P0, month), month });
    }
    view._glCine = { S, P: P0, t0: 0 };
    // tuščia svetainė – laikinai apstatomas visas namas (INTERJERAS N.furnishHouse); po skrydžio / Esc daiktai grąžinami, išsaugojimas – be laikinų baldų
    const p = view.p;
    if (o.furnish !== false && p && N.furnishHouse && N.roomItems && P0.room && !N.roomItems(p, P0.room).length) {
      try {
        S.items = JSON.parse(JSON.stringify(p.items || []));
        N.furnishHouse(p, { decor: true });
        if (N.Store && N.Store.save && !N.Store._glCineSave) {
          const sv = N.Store.save; S.save = sv;
          N.Store.save = function (pp) { const C2 = view._glCine; return sv.call(this, C2 && C2.S.items && pp === p ? Object.assign({}, pp, { items: C2.S.items }) : pp, ...[].slice.call(arguments, 1)); };
          N.Store._glCineSave = true;
        }
        view.rebuild();
        S.furnished = p.items.length - S.items.length;
      } catch (e) { console.warn('GRAFIKA-L pristatymas: apstatymas', e); if (S.items) { p.items = S.items; S.items = null; } }
    }
    // medžiagos – iš anksto (vidus ir lauko perdangos), kad įskrendant pro langą nebūtų kompiliavimo strigčių
    try { const c = view.cam.clone(), q = sample(P0, P0.dur); c.position.copy(q.pos); c.lookAt(q.look); view.renderer.compile(view.scene, c); } catch (e) { /* neprivaloma */ }
    return view._glCine;
  }
  function restore(view) {
    const C = view._glCine; if (!C) return;
    const S = C.S;
    if (S.items && view.p) { view.p.items = S.items; try { view.rebuild(); } catch (e) { console.error(e); } }
    if (S.save && N.Store) { N.Store.save = S.save; N.Store._glCineSave = false; }
    if (S.noOut !== undefined) view._noOutCull = S.noOut;
    view._glCine = null;
    view.cam.fov = S.fov; view.cam.updateProjectionMatrix();
    if (S.wx && N.GL.weather) N.GL.weather.set(S.wx);
    view.setDaylight(S.daylight);
    if (S.cutaway && view.setCutaway) view.setCutaway(true);
    const ob = view.orbit; ob.target.copy(S.orbit.t); ob.theta = S.orbit.th; ob.phi = S.orbit.ph; ob.radius = S.orbit.r; ob.look = S.orbit.look;
    if (view._twStart) view._twStart(0.9);
    view._applyOrbit();
    if (S.mode === 'walk' && N.App && N.App.v3 === view && N.App.setCamType) N.App.setCamType(S.camType || 'first');
    view._shC = null; view.dirty = true;
  }
  /** Kamera laiku t: pozicija, žiūrėjimas, matymo kampas; artimų šešėlių kaskada – aplink žiūrėjimo tašką. */
  function apply(view, q) {
    const c = view.cam;
    if (view._tw) view._tw = null; // P perėjimo animacija nebeperrašo kameros
    c.position.copy(q.pos); c.up.set(0, 1, 0); c.lookAt(q.look);
    if (Math.abs(c.fov - q.fov) > 0.01) { c.fov = q.fov; c.updateProjectionMatrix(); }
    c.updateMatrixWorld();
    const ob = view.orbit; ob.target.copy(q.look); ob.radius = Math.max(2, q.pos.distanceTo(q.look));
    // GV orbitos režime vidaus daiktus „iš lauko“ slepia (ne ėjimo režimas) – kamerai name išjungiama (jo vėliavėlė _noOutCull)
    let inn = false; try { inn = !!(view._insideAt && view._insideAt(q.pos.x * 100, q.pos.z * 100, 0)); } catch (e) { inn = false; }
    const wo = view._glCine && view._glCine.P && view._glCine.P.win; if (wo && Math.hypot(q.pos.x - wo.x / 100, q.pos.z - wo.y / 100) < 9) inn = true; // artėjant prie lango – kambarys pro stiklą jau apstatytas
    if (view._glCine) { if (view._glCine.S.noOut === undefined) view._glCine.S.noOut = !!view._noOutCull; view._noOutCull = inn || view._glCine.S.noOut; }
    view.dirty = true;
  }
  // GV vidaus režimas: skrydžio metu „viduje“ – pagal kameros padėtį (ne ėjimo režimą)
  { const gi = P._gvInside; if (typeof gi === 'function') P._gvInside = function () {
    if (!this._glCine || !this._insideAt) return gi.apply(this, arguments);
    const c = this.cam.position; try { return !!this._insideAt(c.x * 100, c.z * 100, 0); } catch (e) { return false; }
  }; }
  { const gr0 = P._gvRoom; if (typeof gr0 === 'function') P._gvRoom = function () {
    if (!this._glCine || !this.p) return gr0.apply(this, arguments);
    const c = this.cam.position, x = c.x * 100, y = c.z * 100;
    return this.p.rooms.find((q) => q.level === 0 && !N.isOutdoor(q) && q.pts && q.pts.length >= 3 && N.G.inPoly([x, y], q.pts)) || null;
  }; }
  // P orbitos kamera skrydžio metu kamerai netaikoma (pelė / ratukas nepertraukia skrydžio)
  { const ao = P._applyOrbit; if (typeof ao === 'function') P._applyOrbit = function () { if (this._glCine && this._glCine.playing) return; return ao.apply(this, arguments); }; }

  /* ---------- grojimas ---------- */
  function play(view, o = {}) {
    if (!view || view._glCine) return null;
    const C = prepare(view, o); if (!C) return null;
    const speed = o.speed || 1;
    let raf = 0, done = false, t0 = performance.now();
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); stop(true); } };
    const stop = (skipped) => {
      if (done) return; done = true; cancelAnimationFrame(raf);
      if (o.esc !== false) window.removeEventListener('keydown', onKey, true);
      C.playing = false; restore(view);
      if (o.onEnd) try { o.onEnd({ skipped: !!skipped }); } catch (e) { console.error(e); }
    };
    if (o.esc !== false) window.addEventListener('keydown', onKey, true);
    C.playing = true;
    const step = () => {
      if (done) return;
      const t = ((performance.now() - t0) / 1000) * speed;
      C.t = t;
      apply(view, sample(C.P, Math.min(t, C.P.dur)));
      if (t > C.P.dur + 0.8) { stop(false); return; }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return { stop: () => stop(true), dur: C.P.dur, get t() { return C.t || 0; } };
  }
  /** 3 kadrai pristatymui 1920 × 1080 (su GV apdorojimu, kaip ekrane). */
  async function stills(view, o = {}) {
    if (!view || view._glCine) return [];
    const C = prepare(view, o); if (!C) return [];
    const W = o.w || 1920, H = o.h || 1080, R = view.renderer, out = [], raf = () => new Promise((r) => requestAnimationFrame(r));
    const shots = [['tolis', 2.2], ['terasa', 11], ['svetaine', C.P.dur]];
    const old = R.getSize(new T.Vector2()), pr = R.getPixelRatio(), asp = view.cam.aspect;
    try {
      C.playing = true;
      for (const [name, t] of shots) {
        apply(view, sample(C.P, t));
        for (let i = 0; i < 4; i++) { view.dirty = true; await raf(); apply(view, sample(C.P, t)); } // GV vidaus perėjimas, šešėlių kaskada
        R.setPixelRatio(1); R.setSize(W, H, false); view.cam.aspect = W / H; view.cam.updateProjectionMatrix();
        try {
          view.sky.position.copy(view.cam.position);
          for (let i = 0; i < 2; i++) { if (view._renderMain) view._renderMain(); else R.render(view.scene, view.cam); }
          const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(R.domElement, 0, 0);
          out.push({ name, t, url: c.toDataURL(o.type || 'image/jpeg', o.quality || 0.9) });
        } finally { R.setPixelRatio(pr); R.setSize(old.x, old.y, false); view.cam.aspect = asp; view.cam.updateProjectionMatrix(); }
      }
    } finally { C.playing = false; restore(view); }
    return out;
  }
  // perstačius sceną – kelias iš naujo
  { const rb = P.rebuild; if (typeof rb === 'function') P.rebuild = function () { this._glCinePath = null; return rb.apply(this, arguments); }; }
  N.GL.cine = { path, at, play, mainFacade, stills, prepare, restore, apply, sample, active: (v) => !!(v && v._glCine), NAMES: { tolis: 'Iš toli', terasa: 'Terasa', svetaine: 'Svetainė' } };
})();
