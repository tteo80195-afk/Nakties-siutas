  /* ================= APDAILA (A) 2: sukamos slaptos knygų lentynos, laiptų apdaila 3D, antresolių / laiptinės aptvarai =================
     Prijungimas be kitų savininkų failų keitimo – funkcijų deklaracijų perrašymas (visi parts3d/a-core … e-view yra viename IIFE):
       buildSecretDoor (b4-slaptas.js, P) – knygų lentynai statinis tik staktos rėmas; pati lentyna – `ap3Leaf` (apsisukanti apie vyrių ašį, kampas o.open °, animuota);
       buildItems (d-furn.js, I) – po jo: laiptų dangos (it.finish → pakopos / dangos / turėklo medžiagos) ir aptvarai (`ap3Guards`).
     Pastabos: plano cm → three m per M(); sieninė vietinė sistema: x – išilgai sienos, z – normalė (+z = rp pusė), y – aukštyn. */
  const AP_SW = new Map(); // o.id → paskutinis nupieštas kampas (laipsniai) – animacijos pradžia po persikūrimo
  const AP_ANIM = new Set();
  function apHookTick() {
    const V = N.View3D;
    if (!V || !V.prototype || V.prototype._apTick) return;
    const t0 = V.prototype._tick;
    V.prototype._apTick = true;
    V.prototype._tick = function () {
      if (AP_ANIM.size) {
        const now = performance.now();
        for (const a of Array.from(AP_ANIM)) {
          if (!a.pv.parent) { AP_ANIM.delete(a); continue; }
          const k = Math.min(1, (now - a.t0) / a.ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          const ang = a.from + (a.to - a.from) * e;
          a.pv.rotation.y = a.sign * ang * Math.PI / 180;
          a.pv.userData.angle = ang;
          AP_SW.set(a.id, ang);
          if (k >= 1) AP_ANIM.delete(a);
        }
        this.dirty = true;
      }
      return t0.apply(this, arguments);
    };
  }

  /** Slaptos durys: ps – viešoji pusė (+1 → +z), ss – slaptoji. */
  function ap3SecretSides(rp, rn) { const ss = rp && rp.secret ? 1 : rn && rn.secret ? -1 : 1; return { ss, ps: -ss }; }

  /** Knygų lentynos durys: sukama lentyna (vyrių ašis prie krašto), angoje lieka tik staktos rėmas. */
  (function () {
    if (typeof buildSecretDoor !== 'function') return;
    const orig = buildSecretDoor;
    buildSecretDoor = function (grp, o, D, p, dt) {
      if (!dt || dt.secret !== 'bookcase') return orig.apply(this, arguments);
      const w = D.w, h = D.h, t = D.t, fr = ap3Mat('#3b2a1c', { roughness: 0.7 }), dk = ap3Dark();
      ap3Box(grp, fr, -w / 2, 0, -t / 2, -w / 2 + 0.03, h, t / 2); ap3Box(grp, fr, w / 2 - 0.03, 0, -t / 2, w / 2, h, t / 2);
      ap3Box(grp, fr, -w / 2, h - 0.03, -t / 2, w / 2, h, t / 2);
      ap3Box(grp, dk, -w / 2 + 0.03, 0, -t / 2, w / 2 - 0.03, 0.012, t / 2); // slenkstis
      return true;
    };
  })();

  /** Vienos slaptos knygų lentynos sukamoji dalis: grupė su userData.secretLeaf, vaikas pv sukasi apie vyrių ašį. */
  function ap3Leaf(ctx, li, at, z0) {
    const o = at.o, w = at.wall, p = ctx.p, g = ctx.ap3Geom && ctx.ap3Geom[li] ? ctx.ap3Geom[li] : ((ctx.ap3Geom = ctx.ap3Geom || {})[li] = N.levelGeom(p, li));
    const Lw = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = [-u[1], u[0]];
    const c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along], off = w.t / 2 + 15;
    const rp = roomAt(g.rooms, [c[0] + n[0] * off, c[1] + n[1] * off]), rn = roomAt(g.rooms, [c[0] - n[0] * off, c[1] - n[1] * off]);
    const { ps } = ap3SecretSides(rp, rn), W = M(o.w), Hh = M(o.h), t = M(w.t), dep = 0.3;
    const hingeL = (o.hinge || 'l') === 'l', hx = hingeL ? -W / 2 + 0.03 : W / 2 - 0.03;
    const body = new T.Group(), wood = MATS.wood('#7a5636'), back = ap3Mat('#6b4a2e', { roughness: 0.8 }), bt = 0.025;
    const f0 = ps * (t / 2), f1 = ps * (t / 2 + dep), zb = (a, b) => [Math.min(a, b), Math.max(a, b)];
    const box = (m, x0, y0, x1, y1, za, zc) => { const [z0_, z1_] = zb(za, zc); return ap3Box(body, m, x0, y0, z0_, x1, y1, z1_); };
    const iw = W - 0.06; // šiek tiek siauresnė už angą (tarpas vyriams)
    const xa = -W / 2 + 0.03, xb = W / 2 - 0.03;
    box(back, xa, 0.012, xb, Hh - 0.03, -ps * t / 2, f0 + ps * 0.01);
    box(wood, xa, 0.012, xa + bt, Hh - 0.03, f0, f1); box(wood, xb - bt, 0.012, xb, Hh - 0.03, f0, f1);
    box(wood, xa, Hh - 0.03 - bt, xb, Hh - 0.03, f0, f1); box(wood, xa, 0.012, xb, 0.08, f0, f1);
    const nS = Math.max(3, Math.round((Hh - 0.1) / 0.36)), y0 = 0.08, step = (Hh - 0.03 - bt - y0) / nS, rnd = ap3Rand(ap3Hash(o.id));
    const COLS = ['#8c2f2f', '#2f4f7a', '#3f6b45', '#c9a35a', '#5b3b6b', '#d8d2c4', '#1f2a33'].map((cc) => ap3Mat(cc, { roughness: 0.7 }));
    for (let k = 0; k < nS; k++) {
      const yb = y0 + k * step;
      if (k > 0) box(wood, xa + bt, yb - 0.011, xb - bt, yb + 0.011, f0, f1);
      const H = step - 0.03;
      for (let x = xa + bt + 0.01; x < xb - bt - 0.03;) {
        const bw = 0.018 + rnd() * 0.03, bh = Math.min(0.33, H) * (0.62 + rnd() * 0.33), bd = 0.15 + rnd() * 0.08;
        if (rnd() < 0.06) { x += bw * 2; continue; }
        if (x + bw > xb - bt - 0.005) break;
        box(COLS[Math.floor(rnd() * COLS.length)], x, yb + 0.011, x + bw, yb + 0.011 + bh, f0 + ps * 0.012, f0 + ps * (0.012 + bd));
        x += bw + 0.002;
      }
    }
    void iw;
    // sujungiame pagal medžiagą; kūnas pastumiamas, kad pv ašis būtų vyrių vietoje
    const parts = mergeByMaterial(body);
    body.traverse((m) => { if (m.isMesh) m.geometry.dispose(); });
    const inner = new T.Group();
    for (const pt of parts) { const m = new T.Mesh(pt.geo, pt.mat); m.castShadow = true; m.receiveShadow = true; m.userData.disposable = true; inner.add(m); }
    inner.position.set(-hx, 0, 0);
    const pv = new T.Group();
    pv.position.set(hx, 0, 0);
    pv.add(inner);
    const sign = ps * (hingeL ? 1 : -1), target = Math.max(0, Math.min(100, o.open != null ? +o.open : 0));
    const prev = AP_SW.has(o.id) ? AP_SW.get(o.id) : target;
    pv.rotation.y = sign * prev * Math.PI / 180;
    pv.userData.angle = prev; pv.userData.sign = sign;
    const leaf = new T.Group();
    leaf.add(pv);
    const og = ctx.pick && ctx.pick.get(o.id); // angos grupė (tos pačios transformacijos) – lentyna tampa jos vaiku, kad rinkimas / matomumas / testai matytų vieną grupę
    if (!og) { leaf.position.set(M(c[0]), M(z0), M(c[1])); leaf.rotation.y = Math.atan2(-u[1], u[0]); }
    Object.assign(leaf.userData, { stage: 'openings', level: li, part: 'secretleaf', disposable: true, secretLeaf: { id: o.id, target, hinge: hingeL ? 'l' : 'r' }, pick: { kind: 'opening', id: o.id } });
    (og || ctx.root).add(leaf);
    if (Math.abs(prev - target) > 0.5) {
      apHookTick();
      AP_ANIM.add({ pv, id: o.id, from: prev, to: target, sign, t0: performance.now(), ms: 900 });
    } else AP_SW.set(o.id, target);
  }
  function ap3Leaves(ctx, li, z0) {
    const g = ctx.ap3Geom && ctx.ap3Geom[li] ? ctx.ap3Geom[li] : ((ctx.ap3Geom = ctx.ap3Geom || {})[li] = N.levelGeom(ctx.p, li));
    for (const at of g.openings) {
      const dt = at.o && at.o.kind === 'door' && N.DOOR_TYPES && N.DOOR_TYPES[at.o.cat] || N.DOOR_TYPES && N.DOOR_TYPES[at.o.type];
      if (!at.wall || at.o.kind !== 'door' || !dt || dt.secret !== 'bookcase') continue;
      try { ap3Leaf(ctx, li, at, z0); } catch (e) { console.error('Slapta lentyna', e); }
    }
  }

  /* ---------- laiptų apdaila: it.finish { tread, riser, rail } → medžiagos ---------- */
  const AP_WOODS = [[/ąžuol|azuol/i, '#b08a5c'], [/pušis|pusis|pušies|pusies/i, '#d3b078'], [/uosi/i, '#c9a982'], [/riešut|riesut/i, '#6b4a2f'], [/bukas|buko/i, '#cfa874'], [/wenge|venge|tamsi/i, '#3d2a1e']];
  function ap3FinishMat(pr, kind) {
    const s = [pr.n, pr.mat, pr.col].join(' ');
    if (/stikl/i.test(s) && kind === 'rail') return MATS.glass ? MATS.glass() : ap3Mat('#cfe4ee', { roughness: 0.05 });
    if (/nerūd|nerud|inox|plien|aliumin|metal/i.test(s)) return /juod|antracit|grafit/i.test(s) ? plain('#2b2b2c', { roughness: 0.4, metalness: 0.8 }) : plain('#b5b8bb', { roughness: 0.3, metalness: 0.85 });
    for (const [re, hex] of AP_WOODS) if (re.test(s)) return MATS.wood(hex);
    if (/medien|mdf|fan[eė]r/i.test(s)) return MATS.wood('#b08a5c');
    if (/betoninė|betono|akmen|granit|marmur|keramik|plyt/i.test(s)) return plain(/juod|antracit|tamsi/i.test(s) ? '#3a3b3d' : '#b9b6ae', { roughness: 0.7 });
    if (/juod|antracit|grafit/i.test(s)) return plain('#2b2b2c', { roughness: 0.6 });
    if (/balt/i.test(s)) return plain('#f2f2ef', { roughness: 0.5 });
    return kind === 'rail' ? plain('#2f3338', { roughness: 0.4, metalness: 0.6 }) : MATS.wood('#b08a5c');
  }
  /** Ploto, nukreipto į viršų, suma geometrijoje (pakopų viršus = didžiausia). */
  function ap3UpArea(geo) {
    const pos = geo.attributes.position, ix = geo.index; let s = 0;
    const tri = (a, b, c) => { const ux = pos.getX(b) - pos.getX(a), uy = pos.getY(b) - pos.getY(a), uz = pos.getZ(b) - pos.getZ(a), vx = pos.getX(c) - pos.getX(a), vy = pos.getY(c) - pos.getY(a), vz = pos.getZ(c) - pos.getZ(a);
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.hypot(nx, ny, nz) || 1; if (ny / L > 0.9) s += L / 2; };
    if (ix) for (let i = 0; i < ix.count; i += 3) tri(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); else for (let i = 0; i < pos.count; i += 3) tri(i, i + 1, i + 2);
    return s;
  }
  let OAK_M = null; const AP_OAK = () => OAK_M || (OAK_M = plain('#a9825a', { roughness: 0.52 }));
  const AP_DEF_FIN = { tread: { n: 'Ąžuolo pakopa', mat: 'ąžuolas, lakuota' }, riser: { n: 'Pakopos priekis, balta', col: 'balta' } };
  function ap3StairFinish(ctx) {
    const p = ctx.p, ST = N.Apdaila && N.Apdaila.stairs;
    if (!ST) return;
    for (const it of p.items || []) {
      if (!ST.isStairs(it)) continue;
      const f = ST.of(it), noFin = !f.tread && !f.riser && !f.rail && !f.post && !f.baluster && !f.stringer;
      if (noFin && !AP_DEF_FIN) continue;
      if (noFin) { // S53: numatyta danga – tiesiogiai keičiama sujungtų (instancijuotų) pakopų partijos medžiaga (egzempliorių nekeliame – LOD perrašymas juos atgaivintų ir susidarytų z-fighting)
        let done = false;
        const wh = (mm) => mm && !mm.map && mm.color && mm.color.r > 0.62 && mm.color.g > 0.62 && mm.color.b > 0.6 && !(mm.metalness > 0.3);
        ctx.root.traverse((im) => {
          if (!im.isInstancedMesh || !im.userData.instIds || !im.userData.instIds.includes(it.id) || im.userData.apDefFin) return;
          if ([].concat(im.material).every(wh)) { im.material = AP_OAK(); im.userData.apDefFin = true; done = true; }
        });
        if (done) continue;
      }
      const grp = ctx.pick && ctx.pick.get(it.id);
      if (!grp) continue;
      const meshes = []; grp.traverse((m) => { if (m.isMesh && m.material && m.geometry && m.visible !== false) meshes.push(m); });
      if (!meshes.length) { // instancijuotas daiktas: išskiriame jo egzempliorių į atskirus tinklelius (kad medžiagos būtų jo)
        const alone = new T.Group();
        ctx.root.traverse((im) => {
          if (!im.isInstancedMesh || !im.userData.instIds) return;
          const k = im.userData.instIds.indexOf(it.id);
          if (k < 0) return;
          const mx = new T.Matrix4().fromArray(im.instanceMatrix.array, k * 16);
          const m = new T.Mesh(im.geometry, im.material);
          m.matrixAutoUpdate = false; m.matrix.copy(mx); m.castShadow = im.castShadow; m.receiveShadow = true;
          m.userData.shared = true; // geometrija bendra su kitais egzemplioriais – nenaikinti
          alone.add(m); meshes.push(m);
          const z = new T.Matrix4().makeScale(0, 0, 0); im.setMatrixAt(k, z); im.instanceMatrix.needsUpdate = true;
        });
        if (!meshes.length) continue;
        Object.assign(alone.userData, { stage: 'interior', level: it.level || 0, part: 'item', pick: { kind: 'item', id: it.id } });
        ctx.root.add(alone);
      }
      const ud = (m) => m.material.userData || {}, keep = (m) => !!ud(m).apKeep, isRail = (m) => (m.material.metalness || 0) >= 0.6 || !!ud(m).apRail;
      const solid = meshes.filter((m) => !keep(m) && !isRail(m)), metal = meshes.filter((m) => !keep(m) && isRail(m));
      let treadM = null, riserM = [];
      if (solid.length) {
        const by = new Map(); solid.forEach((m) => by.set(m.material, (by.get(m.material) || []).concat(m)));
        let best = null, bestA = -1;
        for (const [mat, ms] of by) { const a = ms.reduce((s, m) => s + ap3UpArea(m.geometry), 0); if (a > bestA) { bestA = a; best = mat; } }
        treadM = by.get(best); for (const [mat, ms] of by) if (mat !== best) riserM = riserM.concat(ms);
      }
      const apply = (list, id, kind) => { const pr = id && ST.product(id); if (!pr || !list || !list.length) return 0; const mat = ap3FinishMat(pr, kind); list.forEach((m) => { m.material = mat; m.userData.apFinish = kind; }); return list.length; };
      if (noFin) { // S53: laiptai be pasirinktos dangos – balta „dėžė“ ⇒ numatyta danga: ąžuolo pakopos, balti pakopų priekiai (tik jei medžiaga šviesi ir be tekstūros)
        const plainWhite = (ms) => ms && ms.length && ms.every((m) => { const mm = m.material; return mm && !mm.map && mm.color && mm.color.r > 0.62 && mm.color.g > 0.62 && mm.color.b > 0.6; });
        if (plainWhite(treadM)) { const mat = plain('#a9825a', { roughness: 0.52 }), rm = mat; treadM.forEach((m) => { m.material = mat; m.userData.apFinish = 'tread'; }); riserM.forEach((m) => { m.material = rm; m.userData.apFinish = 'riser'; }); } // lygi ąžuolo spalva (be tekstūros – sujungtos pakopos neturi tinkamų UV)
        continue;
      }
      apply(treadM, f.tread, 'tread'); apply(riserM, f.riser || f.stringer, 'riser'); apply(metal, f.rail || f.post || f.baluster, 'rail');
      if (f.rail && !metal.length) grp.userData.apRailNote = 'no-rail-meshes';
    }
  }

  /* ---------- aptvarai: laiptų angos ir atviri antresolės / galerijos kraštai viršutiniuose aukštuose ---------- */
  const AP_GH = 1.0;
  /** Aptvarų atkarpos figūros susidūrimams (plano cm): level → [{a, b, r, rail, kind}]. Pildoma kuriant 3D; walkData apvyniojimas (apdaila-3d3.js) prideda prie wd.segs. */
  const AP_SEGS = new Map();
  let AP_LV = 0;
  function ap3SegAdd(li, a, b, kind) {
    if (!(G.dist(a, b) > 4)) return;
    if (!AP_SEGS.has(li)) AP_SEGS.set(li, []);
    AP_SEGS.get(li).push({ a: [a[0], a[1]], b: [b[0], b[1]], r: 2, rail: true, kind });
  }
  function ap3RailStyle(p, it) {
    const ST = N.Apdaila && N.Apdaila.stairs, f = it && ST ? ST.of(it) : {}, pr = (f.rail || f.baluster) && ST.product(f.rail || f.baluster);
    const gs = (p.interior || {}).guard || (p.apdaila || {}).guard;
    const s = pr ? [pr.n, pr.mat, pr.col].join(' ') : gs || '';
    if (/stikl|glass/i.test(s)) return { kind: 'glass', mat: plain('#2b2b2c', { roughness: 0.4, metalness: 0.8 }), name: pr ? pr.n : 'glass' };
    if (/mediena|ąžuol|azuol|pušis|pusis|uosi|wood|medin/i.test(s)) return { kind: 'bars', mat: MATS.wood('#b08a5c'), name: pr ? pr.n : 'wood' };
    if (/nerūd|nerud|inox|aliumin/i.test(s)) return { kind: 'bars', mat: plain('#b5b8bb', { roughness: 0.3, metalness: 0.85 }), name: pr ? pr.n : 'inox' };
    if (/tros|cable/i.test(s)) return { kind: 'cable', mat: plain('#b5b8bb', { roughness: 0.3, metalness: 0.85 }), name: 'cable' };
    return { kind: 'bars', mat: plain('#2b2b2c', { roughness: 0.4, metalness: 0.8 }), name: pr ? pr.n : 'steel' };
  }
  /** Vienas aptvaro ruožas a→b (plano cm) ant grindų y0 (m). */
  function ap3GuardRun(g, st, a, b, y0) {
    const L = G.dist(a, b); if (L < 8) return 0;
    ap3SegAdd(AP_LV, a, b, 'guard');
    const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nn = [-u[1], u[0]], Ls = M(L);
    const nP = Math.max(1, Math.ceil(Ls / 1.1)), top = y0 + AP_GH;
    for (let i = 0; i <= nP; i++) { const s = (L * i) / nP; ap3Seg(g, st.mat, a, u, nn, Math.max(0, s - 2), Math.min(L, s + 2), -2, 2, y0, top); }
    ap3Seg(g, st.mat, a, u, nn, 0, L, -2.5, 2.5, top - 0.04, top);
    if (st.kind === 'glass') {
      const gm = MATS.glass ? MATS.glass() : ap3Mat('#cfe4ee', { roughness: 0.05 });
      ap3Seg(g, gm, a, u, nn, 3, L - 3, -0.6, 0.6, y0 + 0.1, top - 0.05);
      ap3Seg(g, st.mat, a, u, nn, 0, L, -2, 2, y0 + 0.07, y0 + 0.1);
    } else if (st.kind === 'cable') {
      for (let k = 1; k <= 6; k++) ap3Seg(g, st.mat, a, u, nn, 0, L, -0.3, 0.3, y0 + 0.1 + k * 0.13, y0 + 0.1 + k * 0.13 + 0.006);
    } else {
      const nB = Math.max(2, Math.floor(L / 11));
      for (let i = 1; i < nB; i++) { const s = (L * i) / nB; ap3Seg(g, st.mat, a, u, nn, s - 0.6, s + 0.6, -0.6, 0.6, y0 + 0.07, top - 0.04); }
      ap3Seg(g, st.mat, a, u, nn, 0, L, -1.5, 1.5, y0 + 0.05, y0 + 0.09);
    }
    return 1;
  }
  const ap3DistSeg = (q, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L2)); return Math.hypot(q[0] - (a[0] + dx * t), q[1] - (a[1] + dy * t)); };
  /** Kritimo aukštis (m) nuo viršutinio aukšto grindų iki laiptų pakopos po tašku q (plano cm): aptvaras angos krašte reikalingas, kai > 0,5 m. */
  function ap3StairDrop(p, it, li) {
    const path = N.stairWorldPath ? N.stairWorldPath(it) : null;
    if (!path || path.length < 2) return () => 9;
    let sg = null; try { sg = N.stairGeom(it, p); } catch (e) { sg = null; }
    const rise = M(zOf(p, li) - zOf(p, li - 1)), n = sg && sg.n ? sg.n : Math.max(3, Math.round(rise / 0.175)), r = rise / n;
    let tot = 0; const segs = [];
    for (let i = 0; i + 1 < path.length; i++) { const L = G.dist(path[i], path[i + 1]); segs.push({ a: path[i], b: path[i + 1], s0: tot, L }); tot += L; }
    const go = M(tot) / n;
    return (q) => {
      let best = null;
      for (const sg2 of segs) { const pr = G.proj(sg2.a, sg2.b, q); if (!best || pr.d < best.d) best = { d: pr.d, s: sg2.s0 + pr.tc * sg2.L }; }
      const s = M(best.s);
      return rise - Math.min(rise, r + (s * r) / go);
    };
  }
  /** Angos kontūro kraštai (foot, plano cm) → aptvaro ruožai: ne prie sienų ir tik ten, kur kritimas (drop(q), m) > 0,5; skip – kraštinė be aptvaro. */
  function ap3HoleEdges(g, st, foot, skip, drop, nearWall, y0) {
    let n = 0;
        for (let i = 0; i < foot.length; i++) {
          if (i === skip) continue;
          const a = foot[i], b = foot[(i + 1) % foot.length], L = G.dist(a, b), step = 10, k = Math.max(1, Math.ceil(L / step));
          let run = null;
          for (let j = 0; j <= k; j++) {
            const q = [a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k], free = !nearWall(q, 14) && drop(q) > 0.3;
            if (free && run == null) run = j; if ((!free || j === k) && run != null) { const j1 = free ? j : j - 1; if (j1 > run) { const fa = Math.max(0, run - 0.5) / k, /* galai – pusė žingsnio iki sienos / staktos */ fb = Math.min(k, j1 + 0.5) / k, qa = [a[0] + (b[0] - a[0]) * fa, a[1] + (b[1] - a[1]) * fa], qb = [a[0] + (b[0] - a[0]) * fb, a[1] + (b[1] - a[1]) * fb]; n += ap3GuardRun(g, st, qa, qb, y0); } run = null; }
          }
        }
    return n;
  }
  /** Laiptų angos kraštas (perdangos storis) – dažyta GK / tinkas, ne plikas betonas (kritika S11): vertikali juosta angos viduje, 4 mm nuo betono. */
  function ap3HoleLiner(g, foot, yBot, yTop) {
    if (!foot || foot.length < 3 || !(yTop > yBot)) return 0;
    const c = G.centroid(foot), mat = ap3LinerMat();
    for (let i = 0; i < foot.length; i++) {
      const a = foot[i], b = foot[(i + 1) % foot.length], L = G.dist(a, b); if (L < 5) continue;
      let nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L; if ((c[0] - a[0]) * nx + (c[1] - a[1]) * ny < 0) { nx = -nx; ny = -ny; }
      const P = (q, y) => [M(q[0] + nx * 0.4), y, M(q[1] + ny * 0.4)], v = [P(a, yBot), P(b, yBot), P(b, yTop), P(a, yTop)], geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(v.flat(), 3));
      geo.setAttribute('uv', new T.Float32BufferAttribute([0, 0, M(L), 0, M(L), yTop - yBot, 0, yTop - yBot], 2));
      geo.setAttribute('normal', new T.Float32BufferAttribute([nx, 0, ny, nx, 0, ny, nx, 0, ny, nx, 0, ny], 3));
      geo.setIndex([0, 1, 2, 0, 2, 3]);
      g.add(new T.Mesh(geo, mat));
    }
    return 1;
  }
  let LINER_MAT = null;
  const ap3LinerMat = () => LINER_MAT || (LINER_MAT = new T.MeshStandardMaterial({ color: '#efede7', roughness: 0.88, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  function ap3Guards(ctx) {
    const p = ctx.p, out = { holes: 0, edges: 0 };
    const top = N.topLevel ? N.topLevel(p) : 0;
    for (const lv of p.levels || []) {
      const li = lv.idx; AP_LV = li;
      if (!N.getLevel(p, li - 1)) continue; // aptvarai – tik aukštuose, po kuriais yra žemesnis aukštas (laiptų angos; antresolės kraštai – tik li ≥ 1)
      const geom = ctx.ap3Geom && ctx.ap3Geom[li] ? ctx.ap3Geom[li] : ((ctx.ap3Geom = ctx.ap3Geom || {})[li] = N.levelGeom(p, li));
      // durų angos: prie sienos esanti anga nėra siena – ten aptvaras reikalingas (figūra / žmogus įeina tiesiai į laiptų angą)
      const doorsAt = (geom.openings || []).filter((at) => at.o && at.o.kind === 'door' && !at.o.balcony && at.wall && at.wall.a && at.wall.b).map((at) => { const w = at.wall, L = G.dist(w.a, w.b) || 1; return { c: [w.a[0] + ((w.b[0] - w.a[0]) / L) * at.along, w.a[1] + ((w.b[1] - w.a[1]) / L) * at.along], hw: (at.o.w || 90) / 2 + 6 }; });
      const nearWall = (q, tol) => geom.walls.some((w) => w.kind !== 'fence' && w.a && w.b && ap3DistSeg(q, w.a, w.b) <= (w.t || 12) / 2 + (tol == null ? 8 : tol)) && !doorsAt.some((d) => G.dist(q, d.c) < d.hw);
      const rooms = (p.rooms || []).filter((r) => (r.level || 0) === li && r.pts && r.pts.length >= 3 && !(N.isOutdoor && N.isOutdoor(r)));
      const y0 = M(zOf(p, li)) + 0.012, g = new T.Group();
      let n = 0;
      // 1) laiptinės angos (laiptai žemesniame aukšte), be pakilimo pusės ir be ruožų prie sienų
      for (const it of stairsItems(p, li - 1)) {
        const drop = ap3StairDrop(p, it, li), foot = (N.stairHoleOutline && N.stairHoleOutline(it)) || itemFoot(it), st = ap3RailStyle(p, it), path = N.stairWorldPath ? N.stairWorldPath(it) : null, end = path && path.length ? path[path.length - 1] : null;
        const inR = (q) => rooms.some((r) => G.inPoly(q, r.pts));
        // e1228: kur virš angos eina šio aukšto laiptai (sukrauti ar paslinkti), aptvaro nėra (nei ties jų pirma pakopa, +6 cm) – jis stovėjo skersai pakopų ir užtvėrė lipimą (g-2-1-2-4, g-3-0-4-2)
        const over = (stairsItems(p, li) || []).filter((o) => o !== it).map((o) => { const dm = N.itemDims(o); return G.itemPts(o, Math.max(10, dm.w - 8), dm.d + 12); });
        const nearW = (q, tol) => nearWall(q, tol) || over.some((P) => G.inPoly(q, P));
        if (!inR(G.centroid(foot)) && !foot.some((a, i) => { const b = foot[(i + 1) % foot.length], L = G.dist(a, b) || 1, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; return inR([m[0] + n[0] * 30, m[1] + n[1] * 30]) || inR([m[0] - n[0] * 30, m[1] - n[1] * 30]); })) continue; // anga aukšte – centre arba šalia yra kambarys
        const skip = -1; // išėjimo pusė atpažįstama pagal kritimą (drop ≤ 0,3 m prie viršutinės pakopos) – U laiptų pradžios pusė išlieka aptverta
        n += ap3HoleEdges(g, st, foot, skip, drop, nearW, y0);
        { const lb = N.getLevel(p, li - 1); if (lb) n += ap3HoleLiner(g, foot, M(zOf(p, li) - (lb.slab || 30)), M(zOf(p, li))); }
        out.holes++;
      }
      // 1b) vidinių nuovažų angos (N.Nuovaza.holeOf): aptvaras kraštuose, kur iki nuovažos paviršiaus > 0,5 m
      for (const rp of p.ramps || []) {
        if (!rp.inside || rp.fromLevel !== li - 1 || !N.Nuovaza || !N.Nuovaza.holeOf) continue;
        const hole = N.Nuovaza.holeOf(p, rp), pr = N.Nuovaza.profile(p, rp);
        if (!hole || !(pr.L > 0) || !rooms.some((r2) => G.inPoly(G.centroid(hole), r2.pts))) continue;
        const A = pr.pts[0], B = pr.pts[pr.pts.length - 1], dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx * dx + dy * dy || 1;
        const drop = (q) => { const t = Math.max(0, Math.min(1, ((q[0] - A[0]) * dx + (q[1] - A[1]) * dy) / L2)); return M(pr.drop * (1 - t)); };
        n += ap3HoleEdges(g, ap3RailStyle(p, null), hole, -1, drop, nearWall, y0);
        out.holes++;
      }
      // 2) atviri kambario kraštai (antresolė, galerija): kraštas ne prie sienos ir už jo – ne kito vidaus kambario
      for (const r of rooms) {
        const sgn = ap3Area(r.pts) >= 0 ? 1 : -1, st = ap3RailStyle(p, null);
        for (let i = 0; i < r.pts.length; i++) {
          const a = r.pts[i], b = r.pts[(i + 1) % r.pts.length], L = G.dist(a, b); if (L < 60) continue;
          const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nOut = [u[1] * sgn, -u[0] * sgn], k = Math.max(2, Math.ceil(L / 25));
          let run = null;
          for (let j = 0; j <= k; j++) {
            const q = [a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k], po = [q[0] + nOut[0] * 25, q[1] + nOut[1] * 25];
            const free = !nearWall(q, 14) && !rooms.some((o) => o !== r && G.inPoly(po, o.pts)) && li >= 1;
            if (free && run == null) run = j;
            if ((!free || j === k) && run != null) {
              const j1 = free ? j : j - 1;
              if (j1 > run && (j1 - run) * L / k >= 50) { const qa = [a[0] + (b[0] - a[0]) * run / k, a[1] + (b[1] - a[1]) * run / k], qb = [a[0] + (b[0] - a[0]) * j1 / k, a[1] + (b[1] - a[1]) * j1 / k]; n += ap3GuardRun(g, st, qa, qb, y0); out.edges++; }
              run = null;
            }
          }
        }
      }
      if (n) { ap3Flush(ctx, g, li, 'guard'); (ctx.ap3Guards = ctx.ap3Guards || []).push({ li, runs: n }); }
    }
    void top;
    return out;
  }

  (function () {
    if (typeof buildItems !== 'function') return;
    const orig = buildItems;
    buildItems = function (ctx) {
      AP_SEGS.clear();
      // laiptų talpyklos nenaudojame: raktas neturi aukšto, apdailos, turėklų režimo ir sienų (sukrauti vienodi laiptai dalintųsi viena geometrija, o turėklai / kliūtys priklauso nuo aukšto)
      if (!ITEM_CACHE.__apStairs) { const og = ITEM_CACHE.get.bind(ITEM_CACHE); ITEM_CACHE.get = (k) => (/^stairs-/.test(k) ? undefined : og(k)); ITEM_CACHE.__apStairs = true; }
      const r = orig.apply(this, arguments);
      try { ap3StairFinish(ctx); } catch (e) { console.error('3D: laiptų apdaila', e); }
      try { ap3Guards(ctx); } catch (e) { console.error('3D: aptvarai', e); }
      try { ap3WinderSegs(ctx.p); } catch (e) { console.error('3D: pasukamų laiptų aptvarai', e); }
      try { ap3RoofSpirals(ctx); } catch (e) { console.error('3D: stogo laiptai', e); }
      return r;
    };
  })();

  /* ---------- stoglangių / frontonėlių angokraščiai ir šviesos šachta: spalva = r.rwLining (arba kambario sienos), ne fiksuota balta ---------- */
  function ap3RoofWinRoom(ctx, job, top) {
    const B = job.B, plan = job.hole.map(([u, v]) => { const Q = B.at(u, v); return [Q.x * 100, Q.z * 100]; });
    let x = 0, y = 0; plan.forEach((q) => { x += q[0]; y += q[1]; });
    const cen = [x / plan.length, y / plan.length], ce = (ctx.ceils || []).find((e) => e.level === top && G.inPoly(cen, e.room.pts));
    return ce ? ce.room : null;
  }
  function ap3LiningColour(r) {
    if (!r) return null;
    const id = r.rwLining || (typeof wallMatId === 'function' ? wallMatId(r) : null), m = id && N.MAT && N.MAT[id];
    return m && /^#[0-9a-f]{6}$/i.test(m.color || '') ? { hex: m.color, explicit: !!r.rwLining } : null;
  }
  (function () {
    for (const nm of ['buildSkylight', 'buildDormer']) {
      const orig = nm === 'buildSkylight' ? (typeof buildSkylight === 'function' ? buildSkylight : null) : (typeof buildDormer === 'function' ? buildDormer : null);
      if (!orig) continue;
      const wrapped = function (ctx, job, top) {
        let c = null;
        try { c = ap3LiningColour(ap3RoofWinRoom(ctx, job, top)); } catch (e) { c = null; }
        if (!c) return orig.apply(this, arguments);
        const op = plain, mat = op(c.hex, { roughness: 0.9 });
        plain = function (col) { return col === '#f3f2ee' ? mat : op.apply(this, arguments); };
        try { return orig.apply(this, arguments); } finally { plain = op; }
      };
      if (nm === 'buildSkylight') buildSkylight = wrapped; else buildDormer = wrapped;
    }
  })();

  /* ---------- lauko sraigtiniai laiptai į stogo terasą (def.toRoof): aukštis iki terasos, aikštelė viršuje ---------- */
  function ap3RoofRise(p, it) {
    const top = N.topLevel(p), Lt = LVL(p, top), z0 = zOf(p, it.level || 0);
    return M(roofBaseCm(p, top, Lt) - z0) + 0.25; // + stogo plokštės storis (terasos grindys)
  }
  (function () {
    if (typeof buildStairs !== 'function') return;
    const orig = buildStairs;
    buildStairs = function (g, it, def, w, d, rise, col) {
      if (def && def.toRoof && N.App && N.App.p) { try { rise = ap3RoofRise(N.App.p, it); } catch (e) { /* paliekame įprastą aukštį */ } }
      return orig.call(this, g, it, def, w, d, rise, col);
    };
  })();
  function ap3RoofSpirals(ctx) {
    const p = ctx.p;
    for (const it of p.items || []) {
      const def = N.ITEMS[it.cat];
      if (!def || !def.toRoof) continue;
      const grp = ctx.pick && ctx.pick.get(it.id);
      if (grp) grp.userData.stage = 'landscape';
      ctx.root.traverse((m) => { if (m.isInstancedMesh && m.userData.instIds && m.userData.instIds.length === 1 && m.userData.instIds[0] === it.id) m.userData.stage = 'landscape'; });
      // viršutinė aikštelė (grotelės) ir stulpelis terasos aukštyje
      const rise = ap3RoofRise(p, it), R = Math.min(M(N.itemDims(it).w), M(N.itemDims(it).d)) / 2, y = M(zOf(p, it.level || 0)) + rise;
      const g = new T.Group(), mt = plain('#3b3f45', { roughness: 0.5, metalness: 0.6 });
      const pl = new T.Mesh(new T.CylinderGeometry(R * 0.98, R * 0.98, 0.04, 28), mt); pl.position.set(M(it.x), y - 0.02, M(it.y)); g.add(pl);
      const post = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 1.0, 8), mt); post.position.set(M(it.x), y + 0.5, M(it.y)); g.add(post);
      g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.userData.disposable = true; } });
      Object.assign(g.userData, { stage: 'landscape', level: it.level || 0, part: 'roofspiral', disposable: true, pick: { kind: 'item', id: it.id } });
      ctx.root.add(g);
    }
  }
