
  /* ================= Stogas ================= */
  function roofSlab(batch, meta, pts, thick, topM, botM, edgeM) {
    // pts – viršutinis daugiakampis (Vector3); apačia – vertikaliai žemiau per thick
    const bot = pts.map((q) => new T.Vector3(q.x, q.y - thick, q.z));
    const e1 = new T.Vector3().subVectors(pts[1], pts[0]), e2 = new T.Vector3().subVectors(pts[2], pts[0]);
    const n = new T.Vector3().crossVectors(e1, e2).normalize();
    if (n.y < 0) n.negate();
    batch.poly(meta, topM, pts, n);
    batch.poly(meta, botM, bot, n.clone().negate());
    const c = pts.reduce((s, q) => s.add(q), new T.Vector3()).multiplyScalar(1 / pts.length);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], a2 = bot[i], b2 = bot[(i + 1) % pts.length];
      const mid = new T.Vector3().addVectors(a, b).multiplyScalar(0.5);
      const out = new T.Vector3(mid.x - c.x, 0, mid.z - c.z);
      batch.poly(meta, edgeM, [a, b, b2, a2], out);
    }
  }

  function buildRoof(ctx) {
    const { p, batch } = ctx;
    const top = N.topLevel(p);
    const polys = N.levelPolys(p, top);
    if (!polys.length) return;
    const Lt = LVL(p, top);
    const ybCm = zOf(p, top) + Lt.height + Lt.slab;
    const yb = M(ybCm);
    const R = p.roof || {};
    const type = N.ROOF_TYPES[R.type] ? R.type : 'gable';
    const def = N.ROOF_TYPES[type];
    const ext = p.settings.extWall;
    let cover = N.MAT[R.cover] || N.MAT['roof-concrete-graphite'];
    const facId = top >= 1 && p.exterior.upper ? p.exterior.upper : p.exterior.facade;
    const facM = matOf(facId);
    const under = matOf('roof-under');
    const fascia = plain('#3a3d41', { roughness: 0.6 });
    const meta = { stage: 'roof', level: top, part: 'roof', baseY: yb };
    const rects = N.coverRects(polys);
    const inside = (pt) => polys.some((q) => G.inPoly(pt, q));

    if (def.flat) {
      if (!cover.flat || type === 'green') cover = N.MAT[type === 'green' ? 'roof-green' : 'roof-bitumen'];
      const topM = matOf(type === 'terrace' ? 'out-deck-grey' : cover.id);
      const slabTop = yb + 0.25;
      for (const r of rects) {
        const pts = G.rectPts(r[0] - ext / 2, r[1] - ext / 2, r[2] - r[0] + ext, r[3] - r[1] + ext);
        const P = pts.map((q) => new T.Vector3(M(q[0]), slabTop, M(q[1])));
        roofSlab(batch, meta, P, 0.25, topM, matOf('raw-slab'), facM);
      }
      // parapetas / turėklai išilgai išorės kontūro
      const loops = N.levelGeom(p, top).loops;
      for (const loop of loops) {
        const n = loop.length;
        for (let i = 0; i < n; i++) {
          const a = loop[i], b = loop[(i + 1) % n];
          const Lw = G.dist(a, b); if (Lw < 1) continue;
          const u = [(b[0] - a[0]) / Lw, (b[1] - a[1]) / Lw], nn = [-u[1], u[0]];
          if (type === 'terrace') {
            const inn = inside([a[0] + u[0] * Lw / 2 + nn[0] * 30, a[1] + u[1] * Lw / 2 + nn[1] * 30]) ? 1 : -1;
            batch.obox(meta, a, u, nn, -ext / 2, Lw + ext / 2, -ext / 2, ext / 2, slabTop, slabTop + 0.15, { pn: facM, nn: facM, top: plain('#5b5f66', { metalness: 0.5, roughness: 0.4 }), end0: facM, end1: facM });
            // stiklas + porankis
            const gh = inn * (ext / 2 - 6);
            ctx.glassPanels.push({ a, u, nn, s0: -ext / 2 + 5, s1: Lw + ext / 2 - 5, h: gh, y0: slabTop + 0.15, y1: slabTop + 1.1, level: top, part: 'roof', stage: 'roof' });
          } else {
            batch.obox(meta, a, u, nn, -ext / 2, Lw + ext / 2, -ext / 2, ext / 2, yb, slabTop + 0.45, { pn: facM, nn: facM, top: plain('#5b5f66', { metalness: 0.5, roughness: 0.4 }), end0: facM, end1: facM });
          }
        }
      }
      // išėjimas į stogą virš laiptų
      if (type === 'terrace') {
        for (const it of stairsItems(p, top)) {
          const bb = G.bbox(itemFoot(it));
          const pts = G.rectPts(bb.x0 - 25, bb.y0 - 25, bb.w + 50, bb.h + 50);
          const y0 = slabTop, y1 = slabTop + 2.5;
          for (let i = 0; i < 4; i++) {
            const a = pts[i], b = pts[(i + 1) % 4];
            const Lw = G.dist(a, b), u = [(b[0] - a[0]) / Lw, (b[1] - a[1]) / Lw], nn = [-u[1], u[0]];
            batch.obox(meta, a, u, nn, -10, Lw + 10, -10, 10, y0, y1, { pn: facM, nn: facM, end0: facM, end1: facM });
          }
          roofSlab(batch, meta, G.rectPts(bb.x0 - 45, bb.y0 - 45, bb.w + 90, bb.h + 90).map((q) => new T.Vector3(M(q[0]), y1 + 0.15, M(q[1]))), 0.15, matOf('roof-bitumen'), under, fascia);
          ctx.roofDoors.push({ pts, y0, level: top });
        }
      }
      return;
    }

    if (cover.flat) cover = N.MAT['roof-concrete-graphite'];
    const coverM = matOf(cover.id);
    let pitch = Math.max(5, Math.min(60, +R.pitch || 35));
    if (type === 'barn') pitch = Math.max(pitch, 40);
    if (type === 'shed') pitch = Math.min(pitch, 22);
    if (type === 'butterfly') pitch = Math.min(pitch, 15);
    const ov = type === 'barn' ? 5 : Math.max(0, +R.overhang || 0);
    const tan = Math.tan((pitch * Math.PI) / 180);
    const thick = type === 'barn' ? 0.1 : 0.18;

    const ybOuter = yb;
    for (const r of rects) {
      const cosP = Math.cos((pitch * Math.PI) / 180);
      const yb = type === 'mansard' ? ybOuter : ybOuter + thick / cosP;
      const [x0, y0, x1, y1] = r;
      // vidinės kraštinės
      const edgeIn = (side) => {
        const s = [];
        for (const f of [0.2, 0.5, 0.8]) {
          if (side === 'x0') s.push([x0 - 20, y0 + (y1 - y0) * f]);
          if (side === 'x1') s.push([x1 + 20, y0 + (y1 - y0) * f]);
          if (side === 'y0') s.push([x0 + (x1 - x0) * f, y0 - 20]);
          if (side === 'y1') s.push([x0 + (x1 - x0) * f, y1 + 20]);
        }
        return s.filter(inside).length >= 2;
      };
      const inn = { x0: edgeIn('x0'), x1: edgeIn('x1'), y0: edgeIn('y0'), y1: edgeIn('y1') };
      let axis;
      if ((inn.x0 || inn.x1) && !(inn.y0 || inn.y1)) axis = 'x';
      else if ((inn.y0 || inn.y1) && !(inn.x0 || inn.x1)) axis = 'y';
      else axis = x1 - x0 >= y1 - y0 ? 'x' : 'y';
      // vietinės koordinatės: al – išilgai kraigo, ac – skersai
      const A = axis === 'x' ? { al0: x0, al1: x1, ac0: y0, ac1: y1, e0: inn.x0, e1: inn.x1, s0: inn.y0, s1: inn.y1 } : { al0: y0, al1: y1, ac0: x0, ac1: x1, e0: inn.y0, e1: inn.y1, s0: inn.x0, s1: inn.x1 };
      const W0 = A.ac1 - A.ac0;
      const depthBeyond = (dir) => {
        let d = 0;
        while (d < 3000) {
          const al = dir < 0 ? A.al0 - d - 10 : A.al1 + d + 10;
          const ac = (A.ac0 + A.ac1) / 2;
          const pt = axis === 'x' ? [al, ac] : [ac, al];
          if (!inside(pt)) break;
          d += 10;
        }
        return d;
      };
      // sienų stačiakampis
      const wr = {
        al0: A.e0 ? A.al0 - Math.min(depthBeyond(-1), W0 / 2 + ext) : A.al0 - ext / 2,
        al1: A.e1 ? A.al1 + Math.min(depthBeyond(1), W0 / 2 + ext) : A.al1 + ext / 2,
        ac0: A.ac0 - ext / 2, ac1: A.ac1 + ext / 2,
      };
      const rr = {
        al0: A.e0 ? wr.al0 : wr.al0 - ov, al1: A.e1 ? wr.al1 : wr.al1 + ov,
        ac0: A.s0 ? wr.ac0 : wr.ac0 - ov, ac1: A.s1 ? wr.ac1 : wr.ac1 + ov,
      };
      const V = (al, ac, y) => (axis === 'x' ? new T.Vector3(M(al), y, M(ac)) : new T.Vector3(M(ac), y, M(al)));
      const W = wr.ac1 - wr.ac0, mid = (wr.ac0 + wr.ac1) / 2;
      const slope = (d) => M(d) * tan; // aukščio prieaugis nuo atstumo (cm)
      const yEave0 = yb - slope(wr.ac0 - rr.ac0), yEave1 = yb - slope(rr.ac1 - wr.ac1);
      const yR = yb + slope(W / 2);
      const gab = (al, pts) => batch.poly(meta, facM, pts, null);

      if (type === 'gable' || type === 'barn') {
        roofSlab(batch, meta, [V(rr.al0, rr.ac0, yEave0), V(rr.al1, rr.ac0, yEave0), V(rr.al1, mid, yR), V(rr.al0, mid, yR)], thick, coverM, type === 'barn' ? fascia : under, fascia);
        roofSlab(batch, meta, [V(rr.al1, rr.ac1, yEave1), V(rr.al0, rr.ac1, yEave1), V(rr.al0, mid, yR), V(rr.al1, mid, yR)], thick, coverM, type === 'barn' ? fascia : under, fascia);
        if (!A.e0) gab(wr.al0, [V(wr.al0, wr.ac0, ybOuter), V(wr.al0, wr.ac1, ybOuter), V(wr.al0, mid, yR - thick / cosP)]);
        if (!A.e1) gab(wr.al1, [V(wr.al1, wr.ac1, ybOuter), V(wr.al1, wr.ac0, ybOuter), V(wr.al1, mid, yR - thick / cosP)]);
        // kraigo kepurė
        roofSlab(batch, meta, [V(rr.al0, mid - 12, yR + 0.02), V(rr.al1, mid - 12, yR + 0.02), V(rr.al1, mid + 12, yR + 0.02), V(rr.al0, mid + 12, yR + 0.02)], 0.06, fascia, fascia, fascia);
      } else if (type === 'hip') {
        const Wr = rr.ac1 - rr.ac0;
        let r0 = A.e0 ? rr.al0 : rr.al0 + Wr / 2, r1 = A.e1 ? rr.al1 : rr.al1 - Wr / 2;
        if (r1 < r0) { const m = (r0 + r1) / 2; r0 = r1 = m; }
        const yRr = yEave0 + slope(Wr / 2);
        const sl = (pts) => roofSlab(batch, meta, pts, thick, coverM, under, fascia);
        if (r1 - r0 > 1) {
          sl([V(rr.al0, rr.ac0, yEave0), V(rr.al1, rr.ac0, yEave0), V(r1, mid, yRr), V(r0, mid, yRr)]);
          sl([V(rr.al1, rr.ac1, yEave1), V(rr.al0, rr.ac1, yEave1), V(r0, mid, yRr), V(r1, mid, yRr)]);
        } else {
          sl([V(rr.al0, rr.ac0, yEave0), V(rr.al1, rr.ac0, yEave0), V(r0, mid, yRr)]);
          sl([V(rr.al1, rr.ac1, yEave1), V(rr.al0, rr.ac1, yEave1), V(r0, mid, yRr)]);
        }
        if (!A.e0) sl([V(rr.al0, rr.ac1, yEave1), V(rr.al0, rr.ac0, yEave0), V(r0, mid, yRr)]);
        if (!A.e1) sl([V(rr.al1, rr.ac0, yEave0), V(rr.al1, rr.ac1, yEave1), V(r1, mid, yRr)]);
      } else if (type === 'shed') {
        const yHiW = yb + slope(W);
        roofSlab(batch, meta, [V(rr.al0, rr.ac0, yb - slope(wr.ac0 - rr.ac0)), V(rr.al1, rr.ac0, yb - slope(wr.ac0 - rr.ac0)), V(rr.al1, rr.ac1, yb + slope(rr.ac1 - wr.ac0)), V(rr.al0, rr.ac1, yb + slope(rr.ac1 - wr.ac0))], thick, coverM, under, fascia);
        if (!A.e0) gab(0, [V(wr.al0, wr.ac0, ybOuter), V(wr.al0, wr.ac1, ybOuter), V(wr.al0, wr.ac1, yHiW - thick / cosP)]);
        if (!A.e1) gab(0, [V(wr.al1, wr.ac1, ybOuter), V(wr.al1, wr.ac0, ybOuter), V(wr.al1, wr.ac1, yHiW - thick / cosP)]);
        if (!A.s1) batch.poly(meta, facM, [V(wr.al0, wr.ac1, ybOuter), V(wr.al1, wr.ac1, ybOuter), V(wr.al1, wr.ac1, yHiW - thick / cosP), V(wr.al0, wr.ac1, yHiW - thick / cosP)], null);
      } else if (type === 'butterfly') {
        const yHiW = yb + slope(W / 2);
        roofSlab(batch, meta, [V(rr.al0, rr.ac0, yb + slope(mid - rr.ac0)), V(rr.al1, rr.ac0, yb + slope(mid - rr.ac0)), V(rr.al1, mid, yb), V(rr.al0, mid, yb)], thick, coverM, under, fascia);
        roofSlab(batch, meta, [V(rr.al1, rr.ac1, yb + slope(rr.ac1 - mid)), V(rr.al0, rr.ac1, yb + slope(rr.ac1 - mid)), V(rr.al0, mid, yb), V(rr.al1, mid, yb)], thick, coverM, under, fascia);
        for (const [al, e] of [[wr.al0, A.e0], [wr.al1, A.e1]]) {
          if (e) continue;
          gab(0, [V(al, wr.ac0, ybOuter), V(al, mid, ybOuter), V(al, wr.ac0, yHiW - thick / cosP)]);
          gab(0, [V(al, mid, ybOuter), V(al, wr.ac1, ybOuter), V(al, wr.ac1, yHiW - thick / cosP)]);
        }
        if (!A.s0) batch.poly(meta, facM, [V(wr.al0, wr.ac0, ybOuter), V(wr.al1, wr.ac0, ybOuter), V(wr.al1, wr.ac0, yHiW - thick / cosP), V(wr.al0, wr.ac0, yHiW - thick / cosP)], null);
        if (!A.s1) batch.poly(meta, facM, [V(wr.al0, wr.ac1, ybOuter), V(wr.al1, wr.ac1, ybOuter), V(wr.al1, wr.ac1, yHiW - thick / cosP), V(wr.al0, wr.ac1, yHiW - thick / cosP)], null);
      } else if (type === 'mansard') {
        const steep = Math.tan((72 * Math.PI) / 180);
        const h1 = Math.min(1.7, M(W / 2) * steep * 0.6);
        const ins = (h1 / steep) * 100; // cm
        const lo = { al0: wr.al0 - (A.e0 ? 0 : 15), al1: wr.al1 + (A.e1 ? 0 : 15), ac0: wr.ac0 - (A.s0 ? 0 : 15), ac1: wr.ac1 + (A.s1 ? 0 : 15) };
        const hi = { al0: A.e0 ? lo.al0 : lo.al0 + ins + 15, al1: A.e1 ? lo.al1 : lo.al1 - ins - 15, ac0: A.s0 ? lo.ac0 : lo.ac0 + ins + 15, ac1: A.s1 ? lo.ac1 : lo.ac1 - ins - 15 };
        const ylo = yb - 0.05, yhi = yb + h1;
        const sl = (pts) => roofSlab(batch, meta, pts, 0.12, coverM, under, fascia);
        if (!A.s0) sl([V(lo.al0, lo.ac0, ylo), V(lo.al1, lo.ac0, ylo), V(hi.al1, hi.ac0, yhi), V(hi.al0, hi.ac0, yhi)]);
        if (!A.s1) sl([V(lo.al1, lo.ac1, ylo), V(lo.al0, lo.ac1, ylo), V(hi.al0, hi.ac1, yhi), V(hi.al1, hi.ac1, yhi)]);
        if (!A.e0) sl([V(lo.al0, lo.ac1, ylo), V(lo.al0, lo.ac0, ylo), V(hi.al0, hi.ac0, yhi), V(hi.al0, hi.ac1, yhi)]);
        if (!A.e1) sl([V(lo.al1, lo.ac0, ylo), V(lo.al1, lo.ac1, ylo), V(hi.al1, hi.ac1, yhi), V(hi.al1, hi.ac0, yhi)]);
        // viršutinis žemas keturšlaitis
        const t2 = Math.tan((18 * Math.PI) / 180);
        const Wh = hi.ac1 - hi.ac0, mh = (hi.ac0 + hi.ac1) / 2;
        const ov2 = 20;
        const u0 = hi.al0 - (A.e0 ? 0 : ov2), u1 = hi.al1 + (A.e1 ? 0 : ov2), v0 = hi.ac0 - ov2, v1 = hi.ac1 + ov2;
        const ye = yhi - M(ov2) * t2, yr = yhi + M(Wh / 2) * t2;
        let r0 = A.e0 ? u0 : u0 + (v1 - v0) / 2, r1 = A.e1 ? u1 : u1 - (v1 - v0) / 2;
        if (r1 < r0) { const m = (r0 + r1) / 2; r0 = r1 = m; }
        const s2 = (pts) => roofSlab(batch, meta, pts, 0.12, coverM, under, fascia);
        s2([V(u0, v0, ye), V(u1, v0, ye), V(r1, mh, yr), V(r0, mh, yr)]);
        s2([V(u1, v1, ye), V(u0, v1, ye), V(r0, mh, yr), V(r1, mh, yr)]);
        if (!A.e0) s2([V(u0, v1, ye), V(u0, v0, ye), V(r0, mh, yr)]);
        if (!A.e1) s2([V(u1, v0, ye), V(u1, v1, ye), V(r1, mh, yr)]);
        // vidinis užpildas po viršutine dalimi
        batch.poly(meta, under, [V(hi.al0, hi.ac0, yhi - 0.12), V(hi.al1, hi.ac0, yhi - 0.12), V(hi.al1, hi.ac1, yhi - 0.12), V(hi.al0, hi.ac1, yhi - 0.12)], DOWN);
      }
    }
  }

  /** Plokšti stogai / terasos virš žemesnių aukštų dalių, neuždengtų aukštesniu aukštu. */
  function buildExposed(ctx) {
    const { p, batch } = ctx;
    const ids = p.levels.map((l) => l.idx).sort((a, b) => a - b);
    const top = N.topLevel(p);
    const terr = p.roof && p.roof.exposed === 'terrace';
    const ext = p.settings.extWall;
    for (const L of ids) {
      if (L >= top) continue;
      const polysL = N.levelPolys(p, L);
      if (!polysL.length) continue;
      const polysU = N.levelPolys(p, L + 1);
      if (!polysU.length) continue;
      const rects = N.coverRects(polysL, polysU);
      if (!rects.length) continue;
      const yb = M(zOf(p, L + 1));
      const Lv = LVL(p, L);
      const meta = { stage: L < 0 ? 'found' : 'roof', level: L, part: 'exproof', baseY: yb };
      const facM = matOf(L >= 1 && p.exterior.upper ? p.exterior.upper : p.exterior.facade);
      const ground = L < 0;
      const topM = matOf(ground ? 'out-paving' : terr ? 'out-deck' : 'roof-bitumen');
      const inL = (pt) => polysL.some((q) => G.inPoly(pt, q));
      for (const r of rects) {
        const P = G.rectPts(r[0], r[1], r[2] - r[0], r[3] - r[1]);
        // išplečiame ties išorinėmis kraštinėmis
        const ex = [0, 0, 0, 0]; // x0,y0,x1,y1
        const mx = (r[0] + r[2]) / 2, my = (r[1] + r[3]) / 2;
        if (!inL([r[0] - 20, my])) ex[0] = ext / 2;
        if (!inL([mx, r[1] - 20])) ex[1] = ext / 2;
        if (!inL([r[2] + 20, my])) ex[2] = ext / 2;
        if (!inL([mx, r[3] + 20])) ex[3] = ext / 2;
        const pts = G.rectPts(r[0] - ex[0], r[1] - ex[1], r[2] - r[0] + ex[0] + ex[2], r[3] - r[1] + ex[1] + ex[3]);
        const ytop = yb + (terr && !ground ? 0.06 : 0.02);
        roofSlab(batch, meta, pts.map((q) => new T.Vector3(M(q[0]), ytop, M(q[1]))), M(Lv.slab || 30) + (ytop - yb), topM, matOf('raw-slab'), facM);
        if (ground) continue;
        // parapetai / turėklai ties išorinėmis kraštinėmis
        for (let i = 0; i < 4; i++) {
          const a = P[i], b = P[(i + 1) % 4];
          const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          const Lw = G.dist(a, b), u = [(b[0] - a[0]) / Lw, (b[1] - a[1]) / Lw], nn = [-u[1], u[0]];
          const outSide = !inL([m[0] + nn[0] * 25, m[1] + nn[1] * 25]) ? 1 : !inL([m[0] - nn[0] * 25, m[1] - nn[1] * 25]) ? -1 : 0;
          if (!outSide) continue;
          if (polysU.some((q) => G.inPoly([m[0] - nn[0] * outSide * 25, m[1] - nn[1] * outSide * 25], q))) continue;
          if (terr) {
            batch.obox(meta, a, u, nn, -ext / 2, Lw + ext / 2, -ext / 2, ext / 2, yb, ytop + 0.12, { pn: facM, nn: facM, top: plain('#5b5f66', { metalness: 0.5, roughness: 0.4 }), end0: facM, end1: facM });
            ctx.glassPanels.push({ a, u, nn, s0: -ext / 2 + 5, s1: Lw + ext / 2 - 5, h: 0, y0: ytop + 0.12, y1: ytop + 1.1, level: L, part: 'exproof', stage: 'roof' });
          } else {
            batch.obox(meta, a, u, nn, -ext / 2, Lw + ext / 2, -ext / 2, ext / 2, yb, ytop + 0.35, { pn: facM, nn: facM, top: plain('#5b5f66', { metalness: 0.5, roughness: 0.4 }), end0: facM, end1: facM });
          }
        }
      }
    }
  }

  /** Stikliniai turėklai (atskiri, nes permatomi). */
  function buildGlassPanels(ctx) {
    const { root } = ctx;
    if (!ctx.glassPanels.length) return;
    const byKey = new Map();
    for (const gp of ctx.glassPanels) {
      const k = gp.level + '|' + gp.part;
      if (!byKey.has(k)) byKey.set(k, { b: new Batch(), gp });
      const { b } = byKey.get(k);
      const meta = { stage: gp.stage, level: gp.level, part: gp.part, shadow: false };
      b.obox(meta, gp.a, gp.u, gp.nn, gp.s0, gp.s1, gp.h - 0.6, gp.h + 0.6, gp.y0, gp.y1, { pn: MATS.glass(), nn: MATS.glass() });
      const rail = MATS.metal('#5b5f66');
      const meta2 = { stage: gp.stage, level: gp.level, part: gp.part };
      b.obox(meta2, gp.a, gp.u, gp.nn, gp.s0, gp.s1, gp.h - 2.5, gp.h + 2.5, gp.y1, gp.y1 + 0.05, { pn: rail, nn: rail, top: rail, bot: rail, end0: rail, end1: rail });
    }
    for (const { b } of byKey.values()) b.build(root);
  }

  /* ================= Sklypas, žemė, tvora ================= */
  function fenceTex(style, color) {
    const key = 'fence|' + style + color;
    if (TEX_CACHE.has(key)) return TEX_CACHE.get(key);
    const S = 256, c = makeCanvas(S), x = c.getContext('2d');
    x.clearRect(0, 0, S, S);
    x.fillStyle = color;
    if (style === 'panel') {
      for (let i = 0; i <= 16; i++) x.fillRect((i * S) / 16 - 1.5, 0, 3, S);
      for (let j = 0; j <= 6; j++) x.fillRect(0, (j * S) / 6 - 2, S, 4);
    } else if (style === 'wood') {
      for (let i = 0; i < 8; i++) { x.fillStyle = shade(color, (i % 3 - 1) * 0.08); x.fillRect((i * S) / 8 + 3, 0, S / 8 - 6, S); }
    } else if (style === 'slat') {
      for (let j = 0; j < 12; j++) x.fillRect(0, (j * S) / 12 + 3, S, S / 12 - 7);
    }
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.colorSpace = T.SRGBColorSpace;
    TEX_CACHE.set(key, t);
    return t;
  }

  function buildSite(ctx) {
    const { p, root } = ctx;
    const s = p.site || {};
    const sx = s.x != null ? s.x : -900, sy = s.y != null ? s.y : -700, sw = s.w || 3000, sd = s.d || 2400;
    const plot = G.rectPts(sx, sy, sw, sd);
    const big = 40000;
    const outer = G.rectPts(sx + sw / 2 - big / 2, sy + sd / 2 - big / 2, big, big);
    const terrM = matOf('terrain-grass');
    const ter = new T.Mesh(flatGeo(outer, TERRAIN_Y, [plot]), terrM);
    ter.receiveShadow = true;
    Object.assign(ter.userData, { stage: 'ground', part: 'terrain', disposable: true });
    root.add(ter);
    ctx.terrain = ter;
    const pl = new T.Mesh(flatGeo(plot, TERRAIN_Y), matOf('site-grass'));
    pl.receiveShadow = true;
    Object.assign(pl.userData, { stage: 'ground', part: 'terrain', disposable: true });
    root.add(pl);
    ctx.terrainPlot = pl;

    // tvora
    const F = N.FENCES[s.fence] || null;
    if (!F || !F.style) return;
    // vartų vieta
    let gate = null;
    const drv = p.rooms.find((r) => r.type === 'driveway');
    if (drv) gate = G.centroid(drv.pts);
    else {
      const g0 = N.levelGeom(p, 0);
      const ed = g0.openings.find((at) => at.wall && at.o.kind === 'door' && N.DOOR_TYPES[at.o.cat] && N.DOOR_TYPES[at.o.cat].ext);
      if (ed) gate = [ed.o.x, ed.o.y];
      else { const bb = N.houseBBox(p); gate = [(bb.x0 + bb.x1) / 2, bb.y1]; }
    }
    // artimiausia kraštinė
    let best = null;
    for (let i = 0; i < 4; i++) {
      const a = plot[i], b = plot[(i + 1) % 4];
      const pr = G.proj(a, b, gate);
      if (!best || pr.d < best.d) best = { i, pr, d: pr.d };
    }
    const fh = s.fenceH ? M(s.fenceH) : 1.5;
    const b = new Batch();
    const meta = { stage: 'landscape', level: 0, part: 'fence' };
    const postM = plain(F.color, { roughness: 0.5, metalness: F.style === 'wood' ? 0 : 0.4 });
    const panels = [];
    for (let i = 0; i < 4; i++) {
      const a = plot[i], c = plot[(i + 1) % 4];
      const Lw = G.dist(a, c), u = [(c[0] - a[0]) / Lw, (c[1] - a[1]) / Lw], nn = [-u[1], u[0]];
      const spans = [];
      if (best && best.i === i) {
        const gc = best.pr.tc * Lw;
        const g0 = Math.max(0, gc - 220), g1 = Math.min(Lw, gc + 220);
        if (g0 > 1) spans.push([0, g0]);
        if (g1 < Lw - 1) spans.push([g1, Lw]);
        // vartų stulpai
        for (const gs of [g0, g1]) b.obox(meta, a, u, nn, gs - 8, gs + 8, -8, 8, TERRAIN_Y, TERRAIN_Y + fh + 0.15, { pn: postM, nn: postM, end0: postM, end1: postM, top: postM });
      } else spans.push([0, Lw]);
      for (const [s0, s1] of spans) {
        if (F.style === 'hedge') {
          b.obox({ stage: 'landscape', level: 0, part: 'fence' }, a, u, nn, s0, s1, -35, 35, TERRAIN_Y, TERRAIN_Y + fh, { pn: MATS.leaf('#4f7a3a'), nn: MATS.leaf('#4f7a3a'), top: MATS.leaf('#5a8742'), end0: MATS.leaf('#4f7a3a'), end1: MATS.leaf('#4f7a3a') });
          continue;
        }
        const n = Math.max(1, Math.round((s1 - s0) / 250));
        for (let k = 0; k <= n; k++) {
          const ps = s0 + ((s1 - s0) * k) / n;
          b.obox(meta, a, u, nn, ps - 4, ps + 4, -4, 4, TERRAIN_Y, TERRAIN_Y + fh + 0.05, { pn: postM, nn: postM, end0: postM, end1: postM, top: postM });
        }
        panels.push({ a, u, s0, s1 });
      }
    }
    b.build(root);
    if (panels.length && F.style !== 'hedge') {
      const tex = fenceTex(F.style, F.color).clone();
      tex.needsUpdate = true;
      tex.repeat.set(1 / 2.5, 1 / fh);
      const pm = new T.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.6, metalness: F.style === 'wood' ? 0 : 0.3 });
      const pb = new Batch();
      for (const pn of panels) {
        const P = (s, y) => new T.Vector3(M(pn.a[0] + pn.u[0] * s), y, M(pn.a[1] + pn.u[1] * s));
        pb.poly(meta, pm, [P(pn.s0, TERRAIN_Y + 0.05), P(pn.s1, TERRAIN_Y + 0.05), P(pn.s1, TERRAIN_Y + fh), P(pn.s0, TERRAIN_Y + fh)], null, new T.Vector3(0, TERRAIN_Y + 0.05, 0));
      }
      pb.build(root);
      ctx.ownMats.push(pm);
    }
  }

  /** Statybų pradžios žymėjimas (tik simuliacijoje prieš pamatus). */
  function buildPrep(ctx) {
    const { p, root } = ctx;
    const loops = N.levelGeom(p, 0).loops;
    if (!loops.length) return;
    const pts = [];
    const b = new Batch();
    const meta = { stage: 'prep', level: 0, part: 'prep' };
    const stake = plain('#c8a06a');
    for (const loop of loops) {
      for (let i = 0; i < loop.length; i++) {
        const a = loop[i], c = loop[(i + 1) % loop.length];
        pts.push(new T.Vector3(M(a[0]), TERRAIN_Y + 0.35, M(a[1])), new T.Vector3(M(c[0]), TERRAIN_Y + 0.35, M(c[1])));
        b.obox(meta, a, [1, 0], [0, 1], -3, 3, -3, 3, TERRAIN_Y, TERRAIN_Y + 0.45, { pn: stake, nn: stake, end0: stake, end1: stake, top: stake });
      }
      const pp = loop.map((q) => [q[0], q[1]]);
      const dirt = new T.Mesh(flatGeo(pp.map((q, i) => q), TERRAIN_Y + 0.01), plain('#7a6448', { roughness: 1 }));
      Object.assign(dirt.userData, meta, { disposable: true });
      dirt.receiveShadow = true;
      root.add(dirt);
    }
    b.build(root);
    const lg = new T.BufferGeometry().setFromPoints(pts);
    const line = new T.LineSegments(lg, new T.LineBasicMaterial({ color: '#ff5a1f' }));
    Object.assign(line.userData, meta, { disposable: true });
    root.add(line);
  }
