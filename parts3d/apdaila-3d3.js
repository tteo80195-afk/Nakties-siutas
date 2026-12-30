  /* ================= APDAILA (A): laiptų turėklai – tik atvirose kritimo pusėse =================
     d-furn.js piešia paprastus turėklus (tiesiems – stovai + rankena, L / U / sraigtiniams – tik stovai ir dažnai prie sienos).
     Čia jie išjungiami (N.stairGeom(...).rail.rails laikinai tuščias) ir pieš­iami iš naujo visų tipų laiptams
     (tiesūs, L, U, sraigtiniai, lauko sraigtiniai į stogą):
       • atvira pusė (ne prie sienos) – stovai + balustrai (arba stiklas / trosai) + rankena; stovai baigiasi ties rankena,
         rankena – ties paskutiniu stovu (pradžioje ir pabaigoje – galiniai stulpai), niekas nekybo ore;
       • pusė prie sienos – aptvaro nėra; tik rankena ant sienos laikiklių (kai tai leidžia it.rail.sides: 'both' –
         visose sienos pusėse, 'open' – tik jei laiptai neturi nė vienos atviros pusės, tada vienoje; 'none' – nieko);
       • stilius ir medžiaga – pagal laiptų apdailos gaminį (it.finish.rail / baluster), kaip ir aptvarams. */

  function ap3Bar(g, mat, P, Q, tw, th) { // sijelė iš P į Q (m): ilgis x, storis (vertikalus) th, plotis tw
    const dx = Q[0] - P[0], dy = Q[1] - P[1], dz = Q[2] - P[2], L = Math.hypot(dx, dy, dz);
    if (L < 1e-4) return;
    const m = new T.Mesh(new T.BoxGeometry(L, th, tw), mat);
    m.position.set((P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2, (P[2] + Q[2]) / 2);
    m.rotation.order = 'YZX'; m.rotation.y = Math.atan2(-dz, dx); m.rotation.z = Math.atan2(dy, Math.hypot(dx, dz));
    g.add(m);
  }
  function ap3Post(g, mat, x, z, y0, y1, tw) { // vertikalus stulpas / balustras
    if (y1 - y0 < 0.01) return;
    const m = new T.Mesh(new T.BoxGeometry(tw, y1 - y0, tw), mat);
    m.position.set(x, (y0 + y1) / 2, z); g.add(m);
  }
  function ap3RailMats(p, it) {
    const st = ap3RailStyle(p, it), mk = (m, keep) => { const c = m.clone(); c.userData = Object.assign({}, m.userData, keep ? { apKeep: true } : { apRail: true }); return c; };
    const out = { kind: st.kind, mat: mk(st.mat) };
    if (st.kind === 'glass') out.glass = mk(MATS.glass ? MATS.glass() : plain('#cfe4ee', { roughness: 0.05, transparent: true, opacity: 0.3 }), true);
    out.wood = st.kind === 'bars' && /mediena|ąžuol|azuol|pušis|pusis|uosi|wood|medin/i.test(st.name || '') || (st.mat.metalness || 0) < 0.3;
    return out;
  }
  const ap3W = (it, q, nOut) => { const a = ((it.rot || 0) * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), x = q[0] * 100 + (nOut ? nOut[0] * 6 : 0), y = q[1] * 100 + (nOut ? nOut[1] * 6 : 0); return [it.x + x * ca - y * sa, it.y + x * sa + y * ca]; };

  /** Pasukamų laiptų (Lw / Uw) turėklus piešia b3 – čia tik jų atkarpos susidūrimams (tos pačios pusės, kaip b3 buildWinderStairs). */
  function ap3WinderSegs(p) {
    for (const it of p.items || []) {
      const def = N.ITEMS[it.cat]; if (!def || (def.stairs !== 'Lw' && def.stairs !== 'Uw') || !N.stairWinder) continue;
      let sg = null; try { sg = N.stairGeom(it, p); } catch (e) { sg = null; }
      const RL = sg && sg.rail; if (!RL || !RL.rails || !RL.rails.length || (!RL.need && RL.mode !== 'both')) continue;
      const dm = N.itemDims(it), Wl = N.stairWinder(def.stairs, dm.w, dm.d, sg.n), W = (q) => ap3W(it, [q[0] / 100, q[1] / 100]);
      const lines = [];
      if (RL.rails.includes('inner')) lines.push({ P: Wl.inner, id: () => 'inner' });
      lines.push({ P: Wl.outer, id: (e, n) => (e === 1 ? 'left' : e === n - 1 && def.stairs === 'Uw' ? 'right' : 'back') });
      for (const ln of lines) for (let e = 1; e < ln.P.length; e++) if (RL.rails.includes(ln.id(e, ln.P.length))) ap3SegAdd(it.level || 0, W(ln.P[e - 1]), W(ln.P[e]), 'stair');
    }
  }
  /** Eilutė aptvaro (stovai, balustrai / stiklas / trosai, rankena) pagal taškus pts [{x,z,s,vtx}] ir aukščio funkcijas. */
  function ap3GuardPoly(g, S, pts, F) {
    if (pts.length < 2) return;
    const hy = (q) => F.yl(q.s) + F.RH, wood = S.wood, tw = wood ? 0.05 : 0.035;
    // stovai: pradžia, pabaiga, kampai ir kas ~0,95 m
    let acc = 0; const post = new Set([0, pts.length - 1]);
    for (let i = 1; i < pts.length; i++) { acc += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); if (pts[i].vtx && i < pts.length - 1) { post.add(i); acc = 0; } else if (acc >= 0.95) { post.add(i); acc = 0; } }
    post.forEach((i) => { const q = pts[i], end = i === 0 || i === pts.length - 1; ap3Post(g, S.mat, q.x, q.z, F.yt(q.s) - 0.02, hy(q), end ? tw * 1.3 : tw); });
    // rankena: nuo stovo iki stovo (sklandžiai per visus taškus)
    for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1]; ap3Bar(g, S.mat, [a.x, hy(a) - 0.02, a.z], [b.x, hy(b) - 0.02, b.z], wood ? 0.06 : 0.045, 0.04); if (F.seg) F.seg(a, b); }
    const bal = { carry: 0.055 };
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z);
      if (L < 0.02) continue;
      if (S.kind === 'glass') {
        const h = F.RH - 0.2, ya = F.yl(a.s) + 0.09 + h / 2, yb = F.yl(b.s) + 0.09 + h / 2;
        ap3Bar(g, S.glass, [a.x, ya, a.z], [b.x, yb, b.z], 0.012, h);
        ap3Bar(g, S.mat, [a.x, F.yl(a.s) + 0.06, a.z], [b.x, F.yl(b.s) + 0.06, b.z], 0.03, 0.04); // apatinis profilis
      } else if (S.kind === 'cable') {
        for (let k = 1; k <= 5; k++) { const f = 0.09 + k * (F.RH - 0.22) / 5; ap3Bar(g, S.mat, [a.x, F.yl(a.s) + f, a.z], [b.x, F.yl(b.s) + f, b.z], 0.008, 0.008); }
      } else {
        // balustrai kas ~11 cm pagal kelią (atkarpos gali būti trumpesnės nei 11 cm)
        let t = bal.carry;
        while (t < L) { const f = t / L, s = a.s + (b.s - a.s) * f; ap3Post(g, S.mat, a.x + (b.x - a.x) * f, a.z + (b.z - a.z) * f, F.yt(s), F.yl(s) + F.RH - 0.04, wood ? 0.026 : 0.014); t += 0.11; }
        bal.carry = t - L;
      }
    }
  }
  /** Rankena ant sienos laikiklių: rankena + laikikliai į sieną (nOut – į sieną žiūrinti kryptis). */
  function ap3WallRail(g, S, pts, F, nOut) {
    if (pts.length < 2) return;
    const hy = (q) => F.yl(q.s) + F.RH, wood = S.wood;
    for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1]; ap3Bar(g, S.mat, [a.x, hy(a) - 0.02, a.z], [b.x, hy(b) - 0.02, b.z], wood ? 0.055 : 0.04, 0.04); }
    let acc = 1e9; const br = new Set([0, pts.length - 1]);
    for (let i = 1; i < pts.length; i++) { acc += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); if (acc >= 1.2) { br.add(i); acc = 0; } }
    br.forEach((i) => { const q = pts[i], n = Array.isArray(nOut) ? nOut : nOut(q); ap3Bar(g, S.mat, [q.x, hy(q) - 0.03, q.z], [q.x + n[0] * 0.07, hy(q) - 0.03, q.z + n[1] * 0.07], 0.025, 0.025); });
  }

  /** Šoninės linijos (metrais, vietinės laiptų koordinatės) su išorės normale kiekvienam segmentui. */
  function ap3FlightSides(def, w, d) {
    const k = def.stairs, path = stairLocalPath(def, w * 100, d * 100).map((q) => [q[0] / 100, q[1] / 100]);
    let hw;
    if (k === 'L') { const fw = Math.min(1.1, w / 2); hw = [fw / 2, fw / 2]; }
    else if (k === 'U') { const fw = (w - 0.1) / 2, ld = Math.min(1.0, d * 0.35); hw = [fw / 2, ld / 2, fw / 2]; }
    else hw = [w / 2];
    const nSeg = path.length - 1, u = [], len = [], cum = [0];
    for (let i = 0; i < nSeg; i++) { const L = Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]) || 1e-6; u.push([(path[i + 1][0] - path[i][0]) / L, (path[i + 1][1] - path[i][1]) / L]); len.push(L); cum.push(cum[i] + L); }
    const sides = [];
    for (const sgn of [1, -1]) {
      const nrm = u.map((v) => [-v[1] * sgn, v[0] * sgn]), V = [];
      const off = (i, P) => [P[0] + nrm[i][0] * hw[i], P[1] + nrm[i][1] * hw[i]];
      V.push({ p: off(0, path[0]), s: 0 });
      for (let i = 1; i < nSeg; i++) {
        const A = off(i - 1, path[i]), B = off(i, path[i]), cr = u[i - 1][0] * u[i][1] - u[i - 1][1] * u[i][0];
        let q;
        if (Math.abs(cr) < 1e-6) q = B; else { const t = ((B[0] - A[0]) * u[i][1] - (B[1] - A[1]) * u[i][0]) / cr; q = [A[0] + u[i - 1][0] * t, A[1] + u[i - 1][1] * t]; }
        V.push({ p: q, s: cum[i] });
      }
      V.push({ p: off(nSeg - 1, path[nSeg]), s: cum[nSeg] });
      sides.push({ sgn, V, nrm });
    }
    return { sides, tot: cum[nSeg] };
  }

  function ap3StairRails(g, it, def, w, d, rise, sgm, p) {
    const R = sgm && sgm.rail; if (!R) return 0;
    const stat = (N.Apdaila = N.Apdaila || {}).railStats = (N.Apdaila.railStats || {}); // testams: it.id → {open, wall}
    stat[it.id] = { open: 0, wall: 0, mode: R.mode, h: R.h };
    if (R.mode === 'none') return 0;
    if (!R.need && R.mode !== 'both') return 0;
    const RH = (R.h || 90) / 100, n = sgm && Math.abs(sgm.H - rise * 100) < 1 ? sgm.n : Math.max(3, Math.round(rise / 0.175)), r = rise / n;
    const S = ap3RailMats(p, it);
    const walls = (N.levelGeom(p, it.level || 0).walls || []).filter((wl) => wl.kind !== 'fence' && wl.a && wl.b);
    const atWall = (q, nOut) => { const W = ap3W(it, q, nOut); return walls.some((wl) => G.proj(wl.a, wl.b, W).d < (wl.t || 20) / 2 + 15); };
    let cnt = 0;
    const segFn = def.stairs === 'straight' ? null : (a, b) => ap3SegAdd(it.level || 0, ap3W(it, [a.x, a.z]), ap3W(it, [b.x, b.z]), 'stair'); // tiesių laiptų šonus jau sudeda P (stairSide)
    if (def.stairs === 'spiral') {
      const Rr = Math.min(w, d) / 2 - 0.04, tot = Math.PI * 2 * 0.85, pts = [];
      const F = { RH, seg: segFn, yl: (t) => Math.min(rise, (t + 1) * r), yt: (t) => Math.min(rise, (Math.floor(t + 1e-6) + 1) * r) }; // s = pakopos numeris (trupmeninis)
      for (let i = 0; i < n; i++) { const a = Math.PI / 2 + ((i + 0.5) / n) * tot, q = [Math.cos(a) * Rr, Math.sin(a) * Rr]; pts.push({ x: q[0], z: q[1], s: i, vtx: false, open: !atWall(q, [Math.cos(a), Math.sin(a)]) }); }
      // rankena: tarp gretimų pakopų; stovai – kas 4 pakopa; balustras kiekvienai pakopai
      let run = [];
      const flush = () => { if (run.length >= 2) { ap3GuardPoly(g, S, run.map((q, j) => ({ x: q.x, z: q.z, s: q.s, vtx: false })), F); cnt++; stat[it.id].open++; } run = []; };
      for (const q of pts) { if (q.open) run.push(q); else flush(); }
      flush();
      return cnt;
    }
    const FS = ap3FlightSides(def, w, d), go = FS.tot / n;
    const F = { RH, seg: segFn, yl: (s) => Math.min(rise, r + (s * r) / go), yt: (s) => Math.min(rise, (Math.floor(Math.max(0, s) / go + 1e-6) + 1) * r) };
    // mėginiai kiekvienoje pusėje: atvira / prie sienos
    const info = FS.sides.map((sd) => {
      const samples = [];
      for (let k = 0; k + 1 < sd.V.length; k++) {
        const a = sd.V[k], b = sd.V[k + 1], L = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]), m = Math.max(1, Math.ceil(L / 0.1));
        for (let j = k === 0 ? 0 : 1; j <= m; j++) {
          const f = j / m, q = [a.p[0] + (b.p[0] - a.p[0]) * f, a.p[1] + (b.p[1] - a.p[1]) * f], nOut = sd.nrm[k];
          samples.push({ x: q[0] - nOut[0] * 0.03, z: q[1] - nOut[1] * 0.03, s: a.s + (b.s - a.s) * f, vtx: j === m && k + 1 < sd.V.length - 1 || (j === 0 && k === 0), open: !atWall(q, nOut), seg: k, nOut });
        }
      }
      const len = (open) => { let t = 0; for (let i = 1; i < samples.length; i++) if (samples[i].open === open && samples[i - 1].open === open) t += Math.hypot(samples[i].x - samples[i - 1].x, samples[i].z - samples[i - 1].z); return t; };
      return { sd, samples, open: len(true), wall: len(false) };
    });
    stat[it.id].sides = info.map((q) => [+q.open.toFixed(1), +q.wall.toFixed(1)]); // m atvirų / prie sienos – diagnostikai
    const anyOpen = info.some((q) => q.open > 0.3);
    // sienos rankenai: 'both' – visos sienos pusės; 'open' – tik jei atvirų pusių nėra, ir tik viena (ilgesnė sienos pusė)
    let wallSide = -1;
    if (R.mode === 'both') wallSide = -2; else if (!anyOpen) wallSide = info.reduce((bi, q, i) => (q.wall > (bi < 0 ? -1 : info[bi].wall) ? i : bi), -1);
    info.forEach((q, si) => {
      let run = [];
      const flush = (open) => {
        if (run.length >= 2 && run.reduce((t, q2, j) => t + (j ? Math.hypot(q2.x - run[j - 1].x, q2.z - run[j - 1].z) : 0), 0) > 0.2) { // ilgis pagal kelią (U „akis“ sugrįžta į pradžią)
          if (open) { ap3GuardPoly(g, S, run, F); cnt++; stat[it.id].open++; }
          else if (wallSide === -2 || wallSide === si) { ap3WallRail(g, S, run.map((s0) => Object.assign({}, s0, { x: s0.x - s0.nOut[0] * 0.04, z: s0.z - s0.nOut[1] * 0.04 })), F, (s0) => run[0].nOut); cnt++; stat[it.id].wall++; }
        }
        run = [];
      };
      let cur = null;
      for (const s0 of q.samples) {
        if (cur !== null && s0.open !== cur) { const last = run[run.length - 1]; flush(cur); if (last) run.push(Object.assign({}, last)); }
        cur = s0.open; run.push(s0);
      }
      if (cur !== null) flush(cur);
    });
    return cnt;
  }

  (function () {
    if (typeof buildStairs !== 'function') return;
    const orig = buildStairs;
    buildStairs = function (g, it, def, w, d, rise, col) {
      const p = N.App && N.App.p, sg0 = N.stairGeom;
      if (!p || !sg0) return orig.apply(this, arguments);
      let sgm = null;
      try { sgm = sg0(it, p); } catch (e) { sgm = null; }
      let r = rise;
      if (def && def.toRoof) { try { r = ap3RoofRise(p, it); } catch (e) { r = rise; } }
      // d-furn turėklų nepiešia (rails = [])
      N.stairGeom = function () { const o = sg0.apply(this, arguments); return o && o.rail ? Object.assign({}, o, { rail: Object.assign({}, o.rail, { rails: [] }) }) : o; };
      try { orig.apply(this, arguments); } finally { N.stairGeom = sg0; }
      try { ap3StairRails(g, it, def, w, d, r, sgm, p); } catch (e) { console.error('3D: laiptų turėklai', e); }
    };
  })();

  /* ---------- vidinė nuovaža (tarp aukštų): aptvarai abiejuose plokštės šonuose, kur paviršius > 0,5 m virš apatinių grindų ---------- */
  function ap3RampRails(ctx) {
    const p = ctx.p, R = N.Nuovaza;
    if (!R || !Array.isArray(p.ramps)) return 0;
    let cnt = 0;
    for (const r of p.ramps) {
      if (!r.inside) continue;
      const pr = R.profile(p, r);
      if (!(pr.L > 0) || !(pr.drop > 0.5 * 100)) continue;
      const hole = R.holeOf ? R.holeOf(p, r) : null;
      if (hole && !(p.rooms || []).some((q) => (q.level || 0) === r.toLevel && !(N.isOutdoor && N.isOutdoor(q)) && G.inPoly(G.centroid(hole), q.pts))) continue; // tik pastato viduje (garaže)
      const S = ap3RailMats(p, null), g = new T.Group(), h = r.width / 2 - 3;
      const F = { RH: 1.0, yl: (s) => M(pr.zBot + (pr.drop * s * 100) / pr.L), yt: (s) => M(pr.zBot + (pr.drop * s * 100) / pr.L) };
      const A = pr.pts[0], B = pr.pts[pr.pts.length - 1], dx = B[0] - A[0], dy = B[1] - A[1], Lm = Math.hypot(dx, dy) || 1, nn = [-dy / Lm, dx / Lm];
      for (const sgn of [1, -1]) {
        const k = Math.max(1, Math.ceil(pr.L / 25)), pts = [];
        for (let j = 0; j <= k; j++) {
          const f = j / k, s = (pr.L * f) / 100, zRel = (pr.drop * f) / 100; // m virš apatinių grindų
          if (zRel < 0.5 && j < k) continue;
          if (!pts.length && j > 0 && zRel > 0.5) { // pradžia – ten, kur kritimas pasiekia 0,5 m (tiksliai)
            const f0 = 0.5 / (pr.drop / 100), s0 = (pr.L * f0) / 100;
            pts.push({ x: M(A[0] + dx * f0 + nn[0] * h * sgn), z: M(A[1] + dy * f0 + nn[1] * h * sgn), s: s0, vtx: false });
          }
          pts.push({ x: M(A[0] + dx * f + nn[0] * h * sgn), z: M(A[1] + dy * f + nn[1] * h * sgn), s, vtx: false });
        }
        if (pts.length >= 2) { ap3GuardPoly(g, S, pts, F); cnt++; }
      }
      if (g.children.length) ap3Flush(ctx, g, r.fromLevel, 'guard');
    }
    return cnt;
  }
  (function () {
    if (typeof buildItems !== 'function') return;
    const orig = buildItems;
    buildItems = function (ctx) {
      const r = orig.apply(this, arguments);
      try { ap3RampRails(ctx); } catch (e) { console.error('3D: nuovažos aptvarai', e); }
      return r;
    };
  })();

  /* ---------- aptvarai kaip kliūtys figūrai: walkData apvyniojimas + API ----------
     N.Apdaila.railSegs(p, li) → [{a, b, r, rail, kind}] (plano cm) – aptvarų atkarpos aukšte li (angų kraštai, atviri kraštai, L / U / sraigtinių laiptų šonai).
     Atkarpos sudaromos kuriant 3D (po rebuild), todėl atitinka matomus turėklus; P walkData jas prideda prie wd.segs (_collide: r + 28 cm). */
  (N.Apdaila = N.Apdaila || {}).railSegs = (p, li) => (AP_SEGS.get(li) || []).slice();
  (function () {
    if (typeof walkData !== 'function') return;
    const orig = walkData;
    walkData = function (p) {
      const W = orig.apply(this, arguments);
      try { for (const [li, wd] of W) { const add = AP_SEGS.get(li); if (add && add.length) add.forEach((q) => wd.segs.push(q)); } } catch (e) { console.error('3D: aptvarų kliūtys', e); }
      return W;
    };
  })();
