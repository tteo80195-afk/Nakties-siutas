/* ================= Sklypo detalės 3D (agentas L): takų bortai, įvažiavimo bordiūras, cokolio žvyras, vejos / tvoros kraštai, terasos lentos,
 * lauko šviestuvai (vakare šviečia), šiukšlių konteineriai, vazonai prie durų =================
 * Atskiras failas po i-env.js (įrankiai – N.Env3D.kit). Kiekviena detalė turi kokybės lygį (userData.gl = 'med' | 'high'); „Žema“ – nieko iš šių detalių
 * (tik pagrindiniai paviršiai), „Vidutinė“ – bortai, žvyras, kraštai, konteineriai, vazonai, šviestuvų galvutės, „Aukšta“ – + terasos lentos ir papildomi vazonai (realias šviesas šviestuvams skiria P _assignLamps). Lygis keičiamas be perstatymo: objektai išjungiami kameros sluoksnyje (o.layers), ne o.visible (jį perrašo P _updateVisibility).
 * Visi plokšti sluoksniai – skirtingi aukščiai ir polygonOffset (registras N.Env3D.layers – tikrina testas). Išjungti: p.site.detail3d === false. */
(function () {
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D) return;
  const P = N.View3D.prototype, _rebuild = P.rebuild;
  const G = N.G, M = (cm) => cm / 100, LV = { low: 0, med: 1, high: 2 };
  const HIDDEN = 31;
  /** Plokščių sluoksnių registras (z-kovų patikrai): aukštis virš reljefo (cm) ir polygonOffset (factor, units). */
  const LAYERS = [
    { name: 'veja / reljefas', lift: 0, off: [0, 0] },
    { name: 'kraštų juosta (tvora)', lift: 1.4, off: [-1, -2] },
    { name: 'cokolio žvyras', lift: 1.8, off: [-1, -3] },
    { name: 'objektai: veja', lift: 2, off: [-1, -2] },
    { name: 'objektai: gėlynas / danga / takas', lift: 4, off: [-1, -4] },
    { name: 'automatinis takas', lift: 2.6, off: [-2, -4] },
    { name: 'terasos lentų tarpai', lift: 0.2, off: [-3, -8] }
  ];
  let K = null, GLOW = null;
  const FLOORM = new Map();
  const kit = () => K || (K = N.Env3D && N.Env3D.kit);
  const mats = {};
  const M_ = (k, mk) => mats[k] || (mats[k] = mk());
  const std = (col, o) => { const m = new T.MeshStandardMaterial(Object.assign({ color: new T.Color(col), roughness: 0.85, metalness: 0 }, o || {})); m.userData.cached = true; return m; };
  const glowMat = () => GLOW || (GLOW = (() => { const m = std('#f6f0de', { emissive: new T.Color('#ffc880'), emissiveIntensity: 0.03, roughness: 0.4 }); m.userData.nightGlow = true; return m; })());

  /** Kokybės lygis → sluoksniai: žemoje detalės išjungiamos (kameros sluoksnis 31 niekada nerodomas). */
  function applyLevel(view) {
    const lv = LV[view.gfxLevel] != null ? LV[view.gfxLevel] : 1;
    view.root.children.forEach((o) => {
      const g = o.userData && o.userData.gl;
      if (!g) return;
      const on = lv >= LV[g];
      if (on) o.layers.set(0); else o.layers.set(HIDDEN);
      o.traverse((c) => { if (c !== o) { if (on) c.layers.set(0); else c.layers.set(HIDDEN); } });
    });
    if (N.Env3D && N.Env3D.grassQ) N.Env3D.grassQ(lv);
    view.dirty = true;
  }

  const tagM = (m, gl, part) => { if (m) { Object.assign(m.userData, { disposable: true, stage: 'ground', part: part || 'det', gl }); } return m; };

  /** Pjūvis: šalia esantis bortas – dėžių juostos palei laužtę pusėje ±off, gabalais ~80 cm; praleidžia užblokuotus gabalus. */
  let KERB_M = 0, EDGE_M2 = 0;
  function kerbAlong(k, acc, p, pts, off, w, h, blocked, closed, skip) {
    const n = pts.length - (closed ? 0 : 1);
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], L = G.dist(a, b); if (L < 5) continue;
      const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nn = [-u[1], u[0]], k2 = Math.max(1, Math.ceil(L / 80));
      for (let j = 0; j < k2; j++) {
        const s0 = (L * j) / k2, s1 = (L * (j + 1)) / k2, mid = [a[0] + u[0] * (s0 + s1) / 2, a[1] + u[1] * (s0 + s1) / 2];
        if (skip && skip(mid)) continue;
        for (const sd of off) {
          const q = [mid[0] + nn[0] * sd, mid[1] + nn[1] * sd];
          if (blocked && blocked(q)) continue;
          const g = k.ground(p, mid[0] + nn[0] * sd, mid[1] + nn[1] * sd);
          k.obox(acc, [a[0] + nn[0] * sd, a[1] + nn[1] * sd], u, nn, s0 - 0.5, s1 + 0.5, -w / 2, w / 2, M(g) - 0.03, M(g) + h);
          KERB_M += (s1 - s0) / 100;
        }
      }
    }
  }
  const nearPoly = (pts, q, r) => { for (let i = 0; i < pts.length; i++) if (G.proj(pts[i], pts[(i + 1) % pts.length], q).d < r) return true; return false; };

  function build(view) {
    const p = view.p, k = kit(), env = view.env;
    KERB_M = 0; EDGE_M2 = 0;
    view.detail = { kerbs: 0, gravel: 0, edge: 0, boards: 0, lamps: 0, bins: 0, pots: 0, lights: { high: false } };
    if (!p || !k || !env || (p.site && p.site.detail3d === false)) return;
    const D = N.Core && N.Core.site ? N.Core.site.derive(p) : null, c = { p, D };
    const blocked = k.blockedTest(c), { Acc, obox } = k;
    const poly = N.sitePolygon(p), houses = N.levelPolys ? N.levelPolys(p, 0) : [];
    const add = (acc, mat, gl, part, cast) => { const m = tagM(acc.mesh(mat, {}), gl, part); if (m) { m.receiveShadow = true; m.castShadow = !!cast; view.root.add(m); } return m; };
    const kerbMat = M_('kerb', () => k.tm({ tex: 'concrete', color: '#aeaaa2', id: 'det-kerb' }, false, '#aeaaa2'));

    // 1) takų bortai: automatinis takas (durys → vartai) abipus, 6 cm aukščio
    const R = env.route;
    if (R && R.length >= 2) {
      const a = new Acc();
      kerbAlong(k, a, p, R, [-62, 62], 6, 0.06, blocked, false);
      view.detail.kerbs += a.idx.length / 6;
      add(a, kerbMat, 'med', 'det-kerb', false);
    }
    // 2) įvažiavimo bordiūras: įvažiavimo zonos kraštai (ne prie sklypo ribos ir ne prie namo)
    const drv = (p.rooms || []).find((r) => r.type === 'driveway' && (r.level || 0) === 0 && r.pts && r.pts.length >= 3);
    if (drv) {
      const a = new Acc();
      kerbAlong(k, a, p, drv.pts, [0], 8, 0.05, null, true, (m) => nearPoly(poly, m, 45) || houses.some((hp) => nearPoly(hp, m, 50)));
      view.detail.kerbs += a.idx.length / 6;
      add(a, M_('kerb2', () => k.tm({ tex: 'concrete', color: '#8f8b84', id: 'det-kerb2' }, false, '#8f8b84')), 'med', 'det-kerb', false);
    }
    // 3) cokolio žvyras: palei išorines pirmo aukšto sienas (ne prie durų, terasų, takų); įjungus nuogrindą (i-sklypas-realumas.js, p.site.details.blind) – nuogrinda ją pakeičia
    try {
      if (N.Core.site.detCfg && N.Core.site.detCfg(p).blind) throw new Error('nuogrinda');
      const g0 = N.levelGeom(p, 0), polys = houses, ent = N.Terrain.entranceInfo ? N.Terrain.entranceInfo(p) : null;
      const gv = new Acc(), inside = (q) => polys.some((pg) => G.inPoly(q, pg));
      ((g0 && g0.walls) || []).filter((w) => w.ext && G.dist(w.a, w.b) > 40).forEach((w) => {
        const L = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], t = w.t || 30;
        let nn = [-u[1], u[0]]; const mp = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
        if (inside([mp[0] + nn[0] * (t / 2 + 25), mp[1] + nn[1] * (t / 2 + 25)])) nn = [-nn[0], -nn[1]];
        if (inside([mp[0] + nn[0] * (t / 2 + 25), mp[1] + nn[1] * (t / 2 + 25)])) return;
        const k2 = Math.max(1, Math.ceil(L / 60));
        for (let j = 0; j < k2; j++) {
          const s0 = (L * j) / k2, s1 = (L * (j + 1)) / k2, sm = (s0 + s1) / 2, mid = [w.a[0] + u[0] * sm, w.a[1] + u[1] * sm];
          const out = [mid[0] + nn[0] * (t / 2 + 20), mid[1] + nn[1] * (t / 2 + 20)];
          if (blocked(out) || (ent && Math.hypot(mid[0] - ent.c[0], mid[1] - ent.c[1]) < 120)) continue;
          const V = (s, o) => { const q = [w.a[0] + u[0] * s + nn[0] * (t / 2 + o), w.a[1] + u[1] * s + nn[1] * (t / 2 + o)]; return [M(q[0]), M(k.ground(p, q[0], q[1]) + 1.8), M(q[1]), s / 100, o / 100]; };
          gv.quad(V(s0 - 1, 0.5), V(s1 + 1, 0.5), V(s1 + 1, 38), V(s0 - 1, 38), [0, 1, 0]);
        }
      });
      view.detail.gravel = gv.idx.length / 6;
      const mg = add(gv, M_('gravel', () => k.tm({ tex: 'gravel', color: '#b9b3a7', id: 'det-gravel' }, true, '#b9b3a7')), 'med', 'det-gravel', false);
      if (mg) mg.renderOrder = 1;
    } catch (e) { if (e.message !== 'nuogrinda') console.error('cokolio žvyras', e); }
    // 4) tvoros kraštų juosta (tamsi žemė 12 cm), be vartų tarpo ir takų
    try {
      const FN = k.fenceOf(p), GE = k.gateEdge(p, poly);
      if (FN && poly && poly.length >= 3) {
        const ed = new Acc();
        for (let i = 0; i < poly.length; i++) {
          const a = poly[i], b = poly[(i + 1) % poly.length], L = G.dist(a, b); if (L < 100) continue;
          const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], c0 = G.centroid(poly); let nn = [-u[1], u[0]];
          if (((a[0] + b[0]) / 2 - c0[0]) * nn[0] + ((a[1] + b[1]) / 2 - c0[1]) * nn[1] > 0) nn = [-nn[0], -nn[1]]; // į vidų
          const k2 = Math.ceil(L / 100);
          for (let j = 0; j < k2; j++) {
            const s0 = (L * j) / k2, s1 = (L * (j + 1)) / k2, sm = (s0 + s1) / 2;
            if (GE && GE.i === i && sm > GE.g0 - 30 && sm < GE.g1 + 30) continue;
            const mid = [a[0] + u[0] * sm + nn[0] * 16, a[1] + u[1] * sm + nn[1] * 16];
            if (blocked(mid)) continue;
            const V = (s, o) => { const q = [a[0] + u[0] * s + nn[0] * o, a[1] + u[1] * s + nn[1] * o]; return [M(q[0]), M(k.ground(p, q[0], q[1]) + 1.4), M(q[1]), s / 100, o / 100]; };
            ed.quad(V(s0 - 1, 10), V(s1 + 1, 10), V(s1 + 1, 24), V(s0 - 1, 24), [0, 1, 0]);
            EDGE_M2 += ((s1 - s0) / 100) * 0.14;
          }
        }
        view.detail.edge = ed.idx.length / 6;
        const me = add(ed, M_('soil', () => k.tm({ tex: 'gravel', color: '#6a5a46', id: 'det-soil' }, true, '#6a5a46')), 'med', 'det-edge', false);
        if (me) me.renderOrder = 1;
      }
    } catch (e) { console.error('tvoros kraštas', e); }
    // 5) terasos lentos: tamsūs tarpai tarp lentų (14 cm žingsnis), tik „Aukšta“
    try {
      const bd = new Acc(); let nb = 0;
      (p.rooms || []).forEach((r) => {
        if (!N.SiteDetail3D || !N.SiteDetail3D.BOARDS_GEOM || !N.isOutdoor(r) || (r.level || 0) !== 0 || r.type !== 'terrace' || !r.pts || r.pts.length < 3 || nb > 600) return; // kritikas 4c9a: plonos geometrinės linijos mirgėjo (moiré / z-kova) – išjungta, lentas rodo terasos tekstūra
        const bb = G.bbox(r.pts), alongX = bb.w >= bb.h, y = 0.012 + 0.002;
        const lo = alongX ? bb.y0 : bb.x0, hi = alongX ? bb.y1 : bb.x1;
        for (let v = lo + 7; v < hi && nb < 600; v += 14) {
          const xs = [];
          for (let i = 0; i < r.pts.length; i++) {
            const a = r.pts[i], b = r.pts[(i + 1) % r.pts.length], A = alongX ? a[1] : a[0], B = alongX ? b[1] : b[0];
            if ((A <= v && B > v) || (B <= v && A > v)) { const t = (v - A) / (B - A); xs.push(alongX ? a[0] + (b[0] - a[0]) * t : a[1] + (b[1] - a[1]) * t); }
          }
          xs.sort((m1, m2) => m1 - m2);
          for (let q = 0; q + 1 < xs.length; q += 2) {
            const P1 = alongX ? [xs[q], v] : [v, xs[q]], P2 = alongX ? [xs[q + 1], v] : [v, xs[q + 1]], w = 0.4;
            const d = alongX ? [0, w] : [w, 0];
            bd.quad([M(P1[0]), y, M(P1[1] - d[1]), 0, 0], [M(P2[0]), y, M(P2[1] - d[1]), 1, 0], [M(P2[0]), y, M(P2[1] + d[1]), 1, 1], [M(P1[0]), y, M(P1[1] + d[1]), 0, 1], [0, 1, 0]);
            nb++;
          }
        }
      });
      view.detail.boards = nb;
      const mb = add(bd, M_('board', () => { const m = std('#2d2219', { roughness: 0.9 }); m.polygonOffset = true; m.polygonOffsetFactor = -3; m.polygonOffsetUnits = -8; return m; }), 'high', 'det-boards', false);
      if (mb) mb.renderOrder = 2;
    } catch (e) { console.error('terasos lentos', e); }
    // 6) konteineriai prie vartų (vidinėje pusėje) ir vazonai prie durų
    try {
      const GE = k.gateEdge(p, poly), newBins = N.Core.site.detCfg && N.Core.site.detCfg(p).bins && N.Core.site.frontDetails && N.Core.site.frontDetails(p);
      if (GE && !newBins) {
        const binA = new Acc(), binB = new Acc(), lids = new Acc(), boxes = [];
        const wd = view.wd && view.wd.get(0);
        let placed = 0;
        [GE.gc + 330, GE.gc - 330, GE.gc + 420, GE.gc - 420].forEach((t) => {
          if (placed >= 2 || t < 80 || t > GE.L - 80) return;
          const q = [GE.a[0] + GE.u[0] * t - GE.n[0] * 55, GE.a[1] + GE.u[1] * t - GE.n[1] * 55];
          if (blocked(q) || houses.some((hp) => G.inPoly(q, hp))) return;
          const g = k.ground(p, q[0], q[1]), acc = placed === 0 ? binA : binB;
          obox(acc, [q[0], q[1]], GE.u, GE.n, -30, 30, -30, 30, M(g), M(g) + 0.95, true);
          obox(lids, [q[0], q[1]], GE.u, GE.n, -32, 32, -32, 32, M(g) + 0.95, M(g) + 1.01, true);
          boxes.push({ c: q, u: GE.u, hw: 32, hd: 32, id: 'bin' + placed });
          placed++;
        });
        view.detail.bins = placed;
        add(binA, M_('binA', () => std('#2f5d3a', { roughness: 0.6 })), 'med', 'det-bin', true);
        add(binB, M_('binB', () => std('#4a4e54', { roughness: 0.6 })), 'med', 'det-bin', true);
        add(lids, M_('lid', () => std('#25282c', { roughness: 0.5 })), 'med', 'det-bin', true);
        if (wd && boxes.length) { wd.boxes = wd.boxes || []; boxes.forEach((b) => wd.boxes.push(b)); }
      }
      const E = N.Terrain.entranceInfo ? N.Terrain.entranceInfo(p) : null;
      if (E && !(N.Core.site.detCfg && N.Core.site.detCfg(p).pots)) {
        const t = ((E.wall && E.wall.t) || 30) / 2, u = [-E.n[1], E.n[0]];
        const spots = [[1, 1], [-1, 1]].concat([[1, 2.6], [-1, 2.6]]); // pirmos dvi – „Vidutinė“, kitos – tik „Aukšta“
        spots.forEach(([sd, mult], i) => {
          const q = [E.c[0] + E.n[0] * (t + 32) + u[0] * sd * 105 * mult, E.c[1] + E.n[1] * (t + 32) + u[1] * sd * 105 * mult];
          if (houses.some((hp) => G.inPoly(q, hp)) || !poly || !G.inPoly(q, poly)) return;
          const outdoorRoom = (p.rooms || []).some((r) => N.isOutdoor(r) && r.type === 'driveway' && r.pts && G.inPoly(q, r.pts));
          if (outdoorRoom) return;
          const onTerr = (p.rooms || []).some((r) => N.isOutdoor(r) && (r.level || 0) === 0 && r.type !== 'lawn' && r.pts && r.pts.length >= 3 && G.inPoly(q, r.pts));
          const g = onTerr ? 1.2 : k.ground(p, q[0], q[1]), gl = i < 2 ? 'med' : 'high';
          const pot = new T.Mesh(new T.CylinderGeometry(0.2, 0.14, 0.4, 10), M_('pot', () => std('#a4583a', { roughness: 0.8 })));
          pot.position.set(M(q[0]), M(g) + 0.2, M(q[1]));
          const lf = new T.Mesh(i % 2 ? new T.ConeGeometry(0.26, 0.8, 7) : new T.IcosahedronGeometry(0.3, 0), M_('leaf', () => std('#4f7a3a', { roughness: 0.95 })));
          lf.position.set(M(q[0]), M(g) + (i % 2 ? 0.8 : 0.62), M(q[1]));
          pot.castShadow = lf.castShadow = true; pot.receiveShadow = lf.receiveShadow = true;
          [pot, lf].forEach((m) => { tagM(m, gl, 'det-pot'); view.root.add(m); });
          view.detail.pots++;
        });
      }
    } catch (e) { console.error('konteineriai / vazonai', e); }
    // 7) lauko šviestuvai: takų žemi stulpeliai su švytinčia galvute + gatvės šviestuvų galvutės; įtraukiami į view.lamps (realios šviesos – nakčiai)
    try {
      const lamps = [], pos = [];
      if (R && R.length >= 2) {
        let len = 0, next = 180, side = 1;
        for (let i = 0; i < R.length - 1; i++) {
          const a = R[i], b = R[i + 1], L = G.dist(a, b); if (L < 1) continue;
          const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nn = [-u[1], u[0]];
          while (next <= len + L) {
            const s = next - len, q = [a[0] + u[0] * s + nn[0] * side * 95, a[1] + u[1] * s + nn[1] * side * 95];
            if (!blocked(q) && poly && G.inPoly(q, poly) && !houses.some((hp) => G.inPoly(q, hp))) pos.push(q);
            next += 380; side = -side;
          }
          len += L;
        }
      }
      if (pos.length) {
        const pole = new T.CylinderGeometry(0.035, 0.045, 0.62, 8); pole.translate(0, 0.31, 0);
        const head = new T.CylinderGeometry(0.07, 0.07, 0.12, 10); head.translate(0, 0.68, 0);
        const imP = new T.InstancedMesh(pole, M_('pole', () => std('#3c4046', { roughness: 0.5, metalness: 0.6 })), pos.length);
        const imH = new T.InstancedMesh(head, glowMat(), pos.length), m4 = new T.Matrix4();
        pos.forEach((q, i) => { const g = k.ground(p, q[0], q[1]); m4.makeTranslation(M(q[0]), M(g), M(q[1])); imP.setMatrixAt(i, m4); imH.setMatrixAt(i, m4); lamps.push({ x: M(q[0]), y: M(g) + 0.7, z: M(q[1]), level: 0, kind: 'out', power: 0.9, color: '#ffd7a0' }); });
        [imP, imH].forEach((im) => { im.instanceMatrix.needsUpdate = true; im.castShadow = false; tagM(im, 'med', 'det-lamp'); view.root.add(im); });
      }
      const heads = env.lampHeads || [];
      if (heads.length) {
        const gm = new T.BoxGeometry(0.5, 0.06, 0.26), im = new T.InstancedMesh(gm, glowMat(), heads.length), m4 = new T.Matrix4(), F = N.Terrain.streetFrame(p);
        const q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), sc = new T.Vector3(1, 1, 1), ps = new T.Vector3();
        q.setFromAxisAngle(up, Math.atan2(-F.n[1], F.n[0]));
        heads.forEach((h, i) => { ps.set(h.x, h.y - 0.05, h.z); m4.compose(ps, q, sc); im.setMatrixAt(i, m4); });
        im.instanceMatrix.needsUpdate = true; im.castShadow = false; tagM(im, 'med', 'det-lamp'); view.root.add(im);
        heads.forEach((h) => lamps.push({ x: h.x, y: h.y - 0.1, z: h.z, level: 0, kind: 'out', power: 2.2, color: '#ffe0b0' }));
      }
      view.detail.lamps = lamps.length;
      if (lamps.length) {
        view.lamps = (view.lamps || []).concat(lamps);
        if (view._setNight) view._setNight(view._night || 0);
      }
    } catch (e) { console.error('lauko šviestuvai', e); }
    // lauko zonų (terasa, trinkelės, įvažiavimas) grindys: nedidelis polygonOffset prieš perdangos viršų (z-kova toli nuo kameros)
    try {
      const OUT = new Set((p.rooms || []).filter((r) => N.isOutdoor(r)).map((r) => r.id));
      view.root.children.forEach((o) => {
        const u = o.userData || {}, pk = u.pick;
        if (u.part !== 'zone' || !o.isMesh || !o.material || Array.isArray(o.material) || o.material.userData.skOff || !pk || !OUT.has(pk.id || pk)) return;
        const key = o.material.uuid; let m = FLOORM.get(key);
        if (!m) { m = o.material.clone(); m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; m.userData.cached = true; m.userData.skOff = true; FLOORM.set(key, m); }
        o.material = m;
      });
    } catch (e) { console.error('lauko grindų offset', e); }
    // sąmatai: ką nupiešėme (N.Core.site.detailLines skaito p._detailStats)
    try {
      const R2 = env.route; let rl = 0; if (R2 && R2.length >= 2) for (let i = 0; i < R2.length - 1; i++) rl += G.dist(R2[i], R2[i + 1]);
      const st = { rev: p._rev, pots: ((view.detail2 || {}).pots) || view.detail.pots || 0, lamps: view.detail.lamps || 0, routeLen: Math.round(rl) / 100, lampCable: Math.round(rl * 1.15) / 100, kerbs: Math.round(KERB_M * 10) / 10, edgeStrip: Math.round(EDGE_M2 * 10) / 10, edging: Math.round((((view.detail2 || {}).edgingM) || 0) * 10) / 10 };
      const prev = p._detailStats; p._detailStats = st;
      if (!prev || prev.rev !== st.rev || prev.lamps !== st.lamps || prev.kerbs !== st.kerbs || prev.edging !== st.edging) { if (N.Core && N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(p); }
    } catch (e) { console.error('sklypo detalių statistika', e); }
    applyLevel(view);
    if (view._nightMats) view._nightMats();
  }

  P.rebuild = function (...a) {
    const r = _rebuild.apply(this, a);
    try { build(this); applyLevel(this); this.dirty = true; } catch (e) { console.error('3D sklypo detalės', e); }
    return r;
  };
  // kokybės lygio pakeitimas – be perstatymo
  { const al = P._applyLevel; if (al) P._applyLevel = function () { const r = al.apply(this, arguments); try { applyLevel(this); } catch (e) { console.error(e); } return r; }; }
  // naktį šviečia šviestuvų galvutės
  { const nm = P._nightMats; if (nm) P._nightMats = function () { const r = nm.apply(this, arguments); if (GLOW) GLOW.emissiveIntensity = 0.03 + 4.5 * (this._night || 0); return r; }; }
  N.SiteDetail3D = { build, applyLevel, LAYERS, BOARDS_GEOM: false };
})();
