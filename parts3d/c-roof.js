
  /* ================= Stogo langai ================= */
  // Aktyvus tik statant pagrindinį stogą: roofSlab išpjauna angas ir užregistruoja langų statybos darbus.
  let RWIN = null;
  function planeBasis(pts, n) {
    const O = pts[0].clone();
    const h = Math.hypot(n.x, n.z);
    let E, D, dH = null, tan = 0;
    if (h < 0.02) { E = new T.Vector3(1, 0, 0); D = new T.Vector3(0, 0, 1); }
    else { dH = new T.Vector3(n.x / h, 0, n.z / h); E = new T.Vector3(-dH.z, 0, dH.x); tan = h / n.y; D = new T.Vector3(dH.x, -tan, dH.z).normalize(); }
    const a = Math.atan(tan);
    return {
      O, E, D, dH, tan, n, sin: Math.sin(a), cos: Math.cos(a),
      uv: (Q) => { const d = Q.clone().sub(O); return [d.dot(E), d.dot(D)]; },
      at: (u, v) => O.clone().addScaledVector(E, u).addScaledVector(D, v),
      yAt: (X, Z) => O.y - ((X - O.x) * n.x + (Z - O.z) * n.z) / n.y,
    };
  }
  function polyCentroid2(poly) { let x = 0, y = 0; poly.forEach((q) => { x += q[0]; y += q[1]; }); return [x / poly.length, y / poly.length]; }
  function fitRect(B, poly2, uc, vc, W, H, m) {
    const cen = polyCentroid2(poly2);
    for (let it = 0; it < 80; it++) {
      const cs = [[uc - W / 2 - m, vc - H / 2 - m], [uc + W / 2 + m, vc - H / 2 - m], [uc + W / 2 + m, vc + H / 2 + m], [uc - W / 2 - m, vc + H / 2 + m]];
      if (cs.every((q) => G.inPoly(q, poly2))) {
        const hole = [[uc - W / 2, vc - H / 2], [uc + W / 2, vc - H / 2], [uc + W / 2, vc + H / 2], [uc - W / 2, vc + H / 2]];
        return { uc, vc, W, H, hole, foot: hole.map(([u, v]) => B.at(u, v)) };
      }
      const dx = cen[0] - uc, dy = cen[1] - vc, L = Math.hypot(dx, dy) || 1;
      uc += (dx / L) * 0.05; vc += (dy / L) * 0.05;
    }
    return null;
  }
  function fitDormer(B, poly2, uc, vc, win, def, pts) {
    // skaičiais nurodytas priekinės sienelės aukštis (win.hf) – pirmiausia ieškoma vieta, kur jis telpa (kukulė stumiama žemyn šlaitu); nepavykus – minkštas variantas (aukštis sumažinamas)
    return (+win.hf > 0 && fitDormerImpl(B, poly2, uc, vc, win, def, pts, true)) || fitDormerImpl(B, poly2, uc, vc, win, def, pts, false);
  }
  function fitDormerImpl(B, poly2, uc, vc, win, def, pts, strict) {
    const W = M(N.clamp(+win.w || def.w || 200, 100, 500));
    const box = def.style === 'box'; // „bakselis“: stačiakampė kukulė su plokščiu stogeliu
    const shed = def.style === 'shed';
    const hip = def.style === 'hip'; // „vilkiukas“: dvišlaitis stogelis su nusklembtu priekiu
    const tanP = B.tan, sinP = B.sin, cosP = B.cos;
    if (!B.dH || tanP < 0.27) return null; // per plokščias stogas frontonėliui
    const tan2 = Math.tan((12 * Math.PI) / 180);
    if (shed && tanP < tan2 + 0.12) return null;
    const ymax = Math.max(...pts.map((q) => q.y));
    const cen = polyCentroid2(poly2);
    const steep = tanP > 2; // mansardos apatinis šlaitas: frontonėlis prasideda nuo pat karnizo ir siekia lūžį
    const minF = steep ? 0.04 : 0.3, topM = steep ? 0.02 : 0.3;
    for (let it = 0; it < 120; it++) {
      const yf0 = B.at(uc, vc).y;
      if (yf0 < RWIN.yb + minF) { vc -= (RWIN.yb + minF - yf0) / sinP + 0.01; continue; }
      let hf = +win.hf > 0 ? N.clamp(M(+win.hf), 0.9, 2.6) : box ? 1.6 : 1.45, rise = shed || box ? 0 : (W / 2) * (+win.dp > 0 ? Math.tan((N.clamp(+win.dp, 15, 70) * Math.PI) / 180) : 1);
      const room = ymax - topM - yf0;
      if (strict && !shed && ((box && hf > room) || (!box && hf + rise > room))) { vc += 0.08; if (B.at(uc, vc).y < RWIN.yb + minF) return null; continue; }
      if (shed) { const need = hf * tanP / (tanP - tan2); if (need > room) hf = room * (tanP - tan2) / tanP; }
      else if (box) { if (hf > room) hf = room; }
      else if (hf + rise > room) { hf = Math.max(1.0, room - rise); if (hf + rise > room) rise = Math.max(W * 0.22, room - hf); }
      const ok = hf >= 0.95 && (shed || box || hf + rise <= room + 1e-3);
      if (!ok) { vc += 0.08; if (B.at(uc, vc).y < RWIN.yb + minF) return null; continue; }
      const sBack = shed ? hf / (tanP - tan2) : hf / tanP;
      const sR = shed || box ? sBack : (hf + rise) / tanP;
      const vBack = vc - sBack / cosP, vR = vc - sR / cosP;
      const m = 0.14;
      const mb = steep ? -0.005 : 0.05; // status šlaitas: stogelis gali siekti pat lūžį
      const test = [[uc - W / 2 - m, vBack - mb], [uc + W / 2 + m, vBack - mb], [uc + W / 2 + m, vc + 0.05], [uc - W / 2 - m, vc + 0.05], [uc, vR - mb]];
      if (test.every((q) => G.inPoly(q, poly2))) {
        const hole = [[uc - W / 2, vBack], [uc + W / 2, vBack], [uc + W / 2, vc], [uc - W / 2, vc]];
        const foot = shed || box ? hole.map(([u, v]) => B.at(u, v)) : [[uc - W / 2, vc], [uc + W / 2, vc], [uc + W / 2, vBack], [uc, vR], [uc - W / 2, vBack]].map(([u, v]) => B.at(u, v));
        return { uc, vc, W, hf, rise, shed, box, hip, tan2, sBack, sR, yf0, hole, foot, ww0: +win.ww > 0 ? M(+win.ww) : null, wh0: +win.wh > 0 ? M(+win.wh) : null, wsill: +win.wsill >= 0 && win.wsill != null && win.wsill !== '' ? M(+win.wsill) : null };
      }
      const dx = cen[0] - uc, L = Math.abs(dx) || 1;
      uc += (dx / L) * Math.min(0.05, Math.abs(dx));
      if (Math.abs(dx) < 0.05) vc += 0.05;
    }
    return null;
  }
  /** Užregistruoja šiai plokštumai priklausančius stogo langus ir grąžina angų kontūrus (u, v). */
  function claimRoofWins(pts, n, thick, meta, topM, botM, edgeM) {
    const B = planeBasis(pts, n);
    const plan = pts.map((q) => [q.x * 100, q.z * 100]);
    const sloped = !!B.dH && B.tan > 0.05;
    RWIN.planes.push({ poly: plan, dir: B.dH ? [B.dH.x, B.dH.z] : null, z: pts.map((q) => q.y * 100) }); // z – stogo viršaus aukštis cm (šešėliams plane)
    const poly2 = pts.map(B.uv);
    const holes = [], boxes = [];
    for (const w of RWIN.list) {
      if (RWIN.done.has(w.id) || !G.inPoly([w.x, w.y], plan)) continue;
      const def = N.ROOF_WIN[w.preset] || {};
      const kind = def.kind || w.kind || 'skylight';
      RWIN.done.add(w.id);
      if ((kind === 'flat-dome') === sloped) { RWIN.skipped.push(w.id); continue; }
      const X = M(w.x), Z = M(w.y);
      const [uc, vc] = B.uv(new T.Vector3(X, B.yAt(X, Z), Z));
      const job = kind === 'dormer' ? fitDormer(B, poly2, uc, vc, w, def, pts) : fitRect(B, poly2, uc, vc, M(+w.w || def.w || 78), M(+w.h || def.h || 118), 0.09);
      if (!job) { RWIN.skipped.push(w.id); continue; }
      const bb = job.hole.reduce((b, q) => ({ u0: Math.min(b.u0, q[0]), u1: Math.max(b.u1, q[0]), v0: Math.min(b.v0, q[1]), v1: Math.max(b.v1, q[1]) }), { u0: 1e9, u1: -1e9, v0: 1e9, v1: -1e9 });
      if (boxes.some((o) => bb.u0 < o.u1 + 0.1 && bb.u1 > o.u0 - 0.1 && bb.v0 < o.v1 + 0.1 && bb.v1 > o.v0 - 0.1)) { RWIN.skipped.push(w.id); continue; }
      boxes.push(bb);
      Object.assign(job, { win: w, def, kind, B, thick, meta, topM, botM, edgeM });
      RWIN.jobs.push(job);
      holes.push(job.hole);
      RWIN.fits[w.id] = { foot: job.foot.map((Q) => [Q.x * 100, Q.z * 100]), dir: B.dH ? [B.dH.x, B.dH.z] : null, kind };
    }
    if (holes.length) RWIN.holedPlanes.set(pts, B);
    return holes;
  }
  function holedFaces(batch, meta, pts, n, thick, holes, topM, botM, B) {
    const ctr = pts.map((q) => { const [u, v] = B.uv(q); return new T.Vector2(u, v); });
    const hs = holes.map((h) => h.map(([u, v]) => new T.Vector2(u, v)));
    const faces = T.ShapeUtils.triangulateShape(ctr.slice(), hs.map((h) => h.slice()));
    const all = ctr.concat(...hs).map((v2) => B.at(v2.x, v2.y));
    const down = (Q) => new T.Vector3(Q.x, Q.y - thick, Q.z);
    const nn = n.clone().negate();
    for (const f of faces) {
      const t = f.map((i) => all[i]);
      batch.poly(meta, topM, t, n);
      batch.poly(meta, botM, t.map(down), nn);
    }
    // angų briaunos
    for (const h of holes) {
      const c = h.reduce((a, q) => [a[0] + q[0] / h.length, a[1] + q[1] / h.length], [0, 0]);
      const C = B.at(c[0], c[1]);
      for (let i = 0; i < h.length; i++) {
        const A = B.at(...h[i]), Bq = B.at(...h[(i + 1) % h.length]);
        const mid = A.clone().add(Bq).multiplyScalar(0.5);
        batch.poly(meta, botM, [A, Bq, down(Bq), down(A)], C.clone().sub(mid));
      }
    }
  }
  /** Dėžė stogo plokštumos koordinatėse: u (išilgai), v (žemyn šlaitu), h (statmenai plokštumai), m. */
  function pbox(batch, meta, B, u0, u1, v0, v1, h0, h1, mat) {
    const P = (u, v, h) => B.at(u, v).addScaledVector(B.n, h);
    const c = [P(u0, v0, h0), P(u1, v0, h0), P(u1, v1, h0), P(u0, v1, h0), P(u0, v0, h1), P(u1, v0, h1), P(u1, v1, h1), P(u0, v1, h1)];
    const nE = B.E.clone(), nD = B.D.clone(), nN = B.n.clone();
    batch.poly(meta, mat, [c[4], c[5], c[6], c[7]], nN);
    batch.poly(meta, mat, [c[0], c[1], c[5], c[4]], nD.clone().negate());
    batch.poly(meta, mat, [c[3], c[2], c[6], c[7]], nD);
    batch.poly(meta, mat, [c[0], c[3], c[7], c[4]], nE.clone().negate());
    batch.poly(meta, mat, [c[1], c[2], c[6], c[5]], nE);
  }
  /** Šviesos šachta nuo stogo angos iki viršutinio aukšto lubų + anga lubose. */
  function lightWell(ctx, job, top) {
    const B = job.B;
    const foot = job.hole.map(([u, v]) => { const Q = B.at(u, v); return new T.Vector3(Q.x, Q.y - job.thick, Q.z); });
    const plan = foot.map((Q) => [Q.x * 100, Q.z * 100]);
    const cen = polyCentroid2(plan);
    const ce = (ctx.ceils || []).find((e) => e.level === top && G.inPoly(cen, e.room.pts));
    if (!ce) return;
    const yc = ce.y;
    const wm = plain('#f3f2ee', { roughness: 0.9 });
    const meta = { stage: 'interior', level: top, part: 'finish', shadow: false };
    const C = new T.Vector3(cen[0] / 100, yc, cen[1] / 100);
    for (let i = 0; i < 4; i++) {
      const A = foot[i], Bq = foot[(i + 1) % 4];
      const ya = ce.yAt ? ce.yAt(A.x, A.z) : yc, yq = ce.yAt ? ce.yAt(Bq.x, Bq.z) : yc; // pastogė: nuožulnios lubos
      if (Math.min(A.y - ya, Bq.y - yq) <= 0.01) continue;
      const a0 = new T.Vector3(A.x, ya, A.z), b0 = new T.Vector3(Bq.x, yq, Bq.z);
      const mid = a0.clone().add(b0).multiplyScalar(0.5);
      if (ce.yAt) {
        // status nuožulnus lubų ruožas (mansarda) beveik lygiagretus šachtos sienelei – sienelės nereikia (mirgėtų)
        const gx = (ce.yAt(mid.x + 0.05, mid.z) - ce.yAt(mid.x - 0.05, mid.z)) / 0.1, gz = (ce.yAt(mid.x, mid.z + 0.05) - ce.yAt(mid.x, mid.z - 0.05)) / 0.1;
        const dx = Bq.x - A.x, dz = Bq.z - A.z, dl = Math.hypot(dx, dz) || 1;
        if (Math.abs((dz * gx - dx * gz) / dl) / Math.hypot(gx, 1, gz) > 0.8) continue;
      }
      ctx.batch.poly(meta, wm, [a0, b0, Bq, A], C.clone().sub(mid).setY(0));
    }
    if (plan.every((q) => G.inPoly(q, ce.room.pts))) { ce.holes = (ce.holes || []).concat([plan]); ce.dirty = true; }
  }
  function buildSkylight(ctx, job, top) {
    const { B } = job;
    const [[u0, v0], , [u1, v1]] = job.hole;
    const b = ctx.batch;
    const meta = { stage: 'roof', level: top, part: 'roofwin', pick: { kind: 'roofwin', id: job.win && job.win.id } }; // pick – stogo lango id (plano įrankis „Stoglangis“, testas kokybe-architektura)
    const fr = plain('#3b3f45', { roughness: 0.45, metalness: 0.4 });
    const t = 0.07;
    if (job.kind === 'flat-dome') {
      const curb = plain('#c9ccd0', { roughness: 0.7 });
      pbox(b, meta, B, u0 - 0.1, u1 + 0.1, v0 - 0.1, v0, 0, 0.2, curb);
      pbox(b, meta, B, u0 - 0.1, u1 + 0.1, v1, v1 + 0.1, 0, 0.2, curb);
      pbox(b, meta, B, u0 - 0.1, u0, v0, v1, 0, 0.2, curb);
      pbox(b, meta, B, u1, u1 + 0.1, v0, v1, 0, 0.2, curb);
      const g = MATS.glass();
      const P = (u, v, h) => B.at(u, v).addScaledVector(B.n, h);
      const k = 0.28 * Math.min(u1 - u0, v1 - v0), hh = 0.2 + 0.32 * Math.min(1, (u1 - u0) / 1.2);
      const lo = [P(u0 - 0.04, v0 - 0.04, 0.2), P(u1 + 0.04, v0 - 0.04, 0.2), P(u1 + 0.04, v1 + 0.04, 0.2), P(u0 - 0.04, v1 + 0.04, 0.2)];
      const hi = [P(u0 + k, v0 + k, hh), P(u1 - k, v0 + k, hh), P(u1 - k, v1 - k, hh), P(u0 + k, v1 - k, hh)];
      const gm = { stage: 'roof', level: top, part: 'roofwin', shadow: false, pick: meta.pick };
      const C = P((u0 + u1) / 2, (v0 + v1) / 2, 0.2);
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; const mid = lo[i].clone().add(lo[j]).multiplyScalar(0.5); b.poly(gm, g, [lo[i], lo[j], hi[j], hi[i]], mid.sub(C).add(B.n.clone().multiplyScalar(0.3))); }
      b.poly(gm, g, hi, B.n);
    } else {
      pbox(b, meta, B, u0 - t, u1 + t, v0 - t, v0, 0, 0.12, fr);
      pbox(b, meta, B, u0 - t, u1 + t, v1, v1 + t, 0, 0.1, fr);
      pbox(b, meta, B, u0 - t, u0, v0, v1, 0, 0.11, fr);
      pbox(b, meta, B, u1, u1 + t, v0, v1, 0, 0.11, fr);
      const P = (u, v) => B.at(u, v).addScaledVector(B.n, 0.085);
      b.poly({ stage: 'roof', level: top, part: 'roofwin', shadow: false, pick: meta.pick }, MATS.glass(), [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], B.n);
    }
    lightWell(ctx, job, top);
  }
  function buildDormer(ctx, job, top, facM) {
    const { B, W, hf, rise, shed, box, hip, tan2, sBack, sR } = job;
    const tanP = B.tan;
    const F0 = B.at(job.uc, job.vc);
    const yf0 = F0.y, yf1 = yf0 + hf, yr = yf1 + rise;
    const E = B.E, dH = B.dH;
    const wpt = (e, s, y) => new T.Vector3(F0.x + E.x * e - dH.x * s, y, F0.z + E.z * e - dH.z * s);
    const b = ctx.batch;
    const meta = { stage: 'roof', level: top, part: 'roofwin', pick: { kind: 'roofwin', id: job.win && job.win.id } }; // pick – stogo lango id (plano įrankis „Stoglangis“, testas kokybe-architektura)
    const out = new T.Vector3(dH.x, 0, dH.z);
    const p = ctx.p;
    // priekinė siena su langu
    const wy0 = yf0 + (job.wsill != null ? Math.max(0.05, Math.min(job.wsill, hf - 0.4)) : 0.3), ww = Math.min(W - 0.5, job.ww0 || 1.5), wh = Math.min(job.wh0 || 1.15, yf1 - wy0 - 0.15), wy1 = wy0 + wh;
    const face = (e0, e1, y0, y1) => { if (e1 - e0 > 0.005 && y1 - y0 > 0.005) b.poly(meta, facM, [wpt(e0, 0, y0), wpt(e1, 0, y0), wpt(e1, 0, y1), wpt(e0, 0, y1)], out); };
    face(-W / 2, W / 2, yf0, wy0);
    face(-W / 2, W / 2, wy1, yf1);
    face(-W / 2, -ww / 2, wy0, wy1);
    face(ww / 2, W / 2, wy0, wy1);
    if (!shed && !box && !hip) b.poly(meta, facM, [wpt(-W / 2, 0, yf1), wpt(W / 2, 0, yf1), wpt(0, 0, yr)], out);
    // angokraščiai, rėmas, stiklas
    const rv = matOf('reveal');
    const inn = out.clone().negate();
    b.poly(meta, rv, [wpt(-ww / 2, 0, wy0), wpt(ww / 2, 0, wy0), wpt(ww / 2, 0.14, wy0), wpt(-ww / 2, 0.14, wy0)], new T.Vector3(0, 1, 0));
    b.poly(meta, rv, [wpt(-ww / 2, 0, wy1), wpt(ww / 2, 0, wy1), wpt(ww / 2, 0.14, wy1), wpt(-ww / 2, 0.14, wy1)], new T.Vector3(0, -1, 0));
    b.poly(meta, rv, [wpt(-ww / 2, 0, wy0), wpt(-ww / 2, 0.14, wy0), wpt(-ww / 2, 0.14, wy1), wpt(-ww / 2, 0, wy1)], E);
    b.poly(meta, rv, [wpt(ww / 2, 0, wy0), wpt(ww / 2, 0.14, wy0), wpt(ww / 2, 0.14, wy1), wpt(ww / 2, 0, wy1)], E.clone().negate());
    const frM = plain(p.exterior.frame || '#2f3338', { roughness: 0.45 });
    const ft = 0.06, fs = 0.05, fe = 0.11;
    const fbox = (e0, e1, y0, y1) => {
      const c = [wpt(e0, fs, y0), wpt(e1, fs, y0), wpt(e1, fs, y1), wpt(e0, fs, y1), wpt(e0, fe, y0), wpt(e1, fe, y0), wpt(e1, fe, y1), wpt(e0, fe, y1)];
      b.poly(meta, frM, [c[0], c[1], c[2], c[3]], out);
      b.poly(meta, frM, [c[4], c[5], c[6], c[7]], inn);
      b.poly(meta, frM, [c[0], c[1], c[5], c[4]], new T.Vector3(0, -1, 0));
      b.poly(meta, frM, [c[3], c[2], c[6], c[7]], new T.Vector3(0, 1, 0));
    };
    fbox(-ww / 2, ww / 2, wy0, wy0 + ft); fbox(-ww / 2, ww / 2, wy1 - ft, wy1);
    fbox(-ww / 2, -ww / 2 + ft, wy0, wy1); fbox(ww / 2 - ft, ww / 2, wy0, wy1);
    if (ww > 1.0) fbox(-ft / 2, ft / 2, wy0, wy1);
    b.poly({ stage: 'roof', level: top, part: 'roofwin', shadow: false, pick: meta.pick }, MATS.glass(), [wpt(-ww / 2, 0.08, wy0), wpt(ww / 2, 0.08, wy0), wpt(ww / 2, 0.08, wy1), wpt(-ww / 2, 0.08, wy1)], out);
    // šoninės sienelės
    for (const sg of [-1, 1]) {
      const e = (sg * W) / 2;
      const tri = shed ? [wpt(e, 0, yf0), wpt(e, 0, yf1), wpt(e, sBack, yf0 + sBack * tanP)] : [wpt(e, 0, yf0), wpt(e, 0, yf1), wpt(e, sBack, yf1)];
      b.poly(meta, facM, tri, E.clone().multiplyScalar(sg));
      b.poly(meta, matOf('roof-under'), tri, E.clone().multiplyScalar(-sg));
    }
    // stogelis
    const coverM = job.topM, under = job.botM, fascia = job.edgeM;
    const ov = 0.1;
    if (box) {
      const yt = yf1 + 0.05, roofM = matOf('roof-bitumen');
      roofSlab(b, meta, [wpt(-W / 2 - ov, -0.2, yt), wpt(W / 2 + ov, -0.2, yt), wpt(W / 2 + ov, sBack, yt), wpt(-W / 2 - ov, sBack, yt)], 0.1, roofM, under, fascia);
    } else if (shed) {
      const ym = yf0 + sBack * tanP;
      roofSlab(b, meta, [wpt(-W / 2 - ov, -0.15, yf1 - 0.15 * tan2), wpt(W / 2 + ov, -0.15, yf1 - 0.15 * tan2), wpt(W / 2 + ov, sBack, ym), wpt(-W / 2 - ov, sBack, ym)], 0.08, coverM, under, fascia);
    } else {
      const k = rise / (W / 2);
      const ye = yf1 - ov * k;
      const sE = (hf - ov * k) / tanP;
      if (hip) { // „vilkiukas“: priekis nusklembtas – kraigas prasideda už priekinio ruožo
        const sF = Math.max(0.3, Math.min(W / 2, sR - 0.35));
        roofSlab(b, meta, [wpt(-W / 2 - ov, -0.15, ye), wpt(0, sF, yr), wpt(0, sR, yr), wpt(-W / 2 - ov, sE, ye)], 0.08, coverM, under, fascia);
        roofSlab(b, meta, [wpt(W / 2 + ov, -0.15, ye), wpt(0, sF, yr), wpt(0, sR, yr), wpt(W / 2 + ov, sE, ye)], 0.08, coverM, under, fascia);
        roofSlab(b, meta, [wpt(-W / 2 - ov, -0.15, ye), wpt(W / 2 + ov, -0.15, ye), wpt(0, sF, yr)], 0.08, coverM, under, fascia);
      } else {
        roofSlab(b, meta, [wpt(-W / 2 - ov, -0.15, ye), wpt(0, -0.15, yr), wpt(0, sR, yr), wpt(-W / 2 - ov, sE, ye)], 0.08, coverM, under, fascia);
        roofSlab(b, meta, [wpt(W / 2 + ov, -0.15, ye), wpt(0, -0.15, yr), wpt(0, sR, yr), wpt(W / 2 + ov, sE, ye)], 0.08, coverM, under, fascia);
      }
    }
    // vidus: priekinės sienos vidinė pusė ir šviesos šachta iki kambario lubų
    const wi = plain('#f3f2ee', { roughness: 0.9 });
    const im = { stage: 'interior', level: top, part: 'finish', shadow: false };
    const d = 0.143; // e1228: 3 mm prieš mūro sienos vidinę plokštumą – nemirga
    const iface = (e0, e1, y0, y1) => { if (e1 - e0 > 0.005 && y1 - y0 > 0.005) b.poly(im, wi, [wpt(e1, d, y0), wpt(e0, d, y0), wpt(e0, d, y1), wpt(e1, d, y1)], inn); };
    const yIn = yf0 - job.thick;
    iface(-W / 2, W / 2, yIn, wy0);
    iface(-W / 2, W / 2, wy1, yf1);
    iface(-W / 2, -ww / 2, wy0, wy1);
    iface(ww / 2, W / 2, wy0, wy1);
    if (!shed && !box && !hip) b.poly(im, wi, [wpt(W / 2, d, yf1), wpt(-W / 2, d, yf1), wpt(0, d, yr - 0.08)], inn);
    lightWell(ctx, job, top);
  }

  /* ================= Stogas ================= */
  /* ---------- Sluoksniai ant paviršių (G4): polygonOffset, kad apdaila / juostos / frontonai nemirgėtų (z-fighting) iš jokio atstumo ---------- */
  /** Stačiakampio daugiakampio (cm) kraštai 0,3 cm į vidų – plokštės šonai nesutampa su sienos plokštuma (G4). */
  function shrinkRect(pts, d) {
    d = d == null ? 0.3 : d;
    let cx = 0, cy = 0; pts.forEach((q) => { cx += q[0]; cy += q[1]; }); cx /= pts.length; cy /= pts.length;
    return pts.map((q) => [q[0] - Math.sign(q[0] - cx) * d, q[1] - Math.sign(q[1] - cy) * d].concat(q.slice(2)));
  }
  /* ---------- Fasado akmens apdaila (G1): fac-stone / fac-stone-light be rašto neturėjo PBR – netaisyklingi akmenų ruožai su siūlėmis ----------
     a-pbr.js generatorių lentelė (PBR_GEN) papildoma čia: 'stoneCladding' – eilės skirtingo aukščio, kiekvienoje 3–6 akmenys, užapvalinti
     kraštai, duobėtas paviršius, kiekvienas akmuo kitokio atspalvio; tekstūra 512 px, ~1,6 m. */
  if (typeof PBR_GEN !== 'undefined' && !PBR_GEN.stoneCladding) {
    PBR_GEN.stoneCladding = function (spec) {
      const seed = spec.seed, R = 9, hs0 = [], rows = [];
      let acc = 0;
      for (let i = 0; i < R; i++) { const h = 0.5 + 1.0 * ph2(i, 1, seed); hs0.push(h); acc += h; }
      let y0 = 0;
      for (let i = 0; i < R; i++) {
        const h = hs0[i] / acc, n = 3 + Math.floor(ph2(i, 2, seed) * 4), cuts = [], w = [];
        let ws = 0; for (let k = 0; k < n; k++) { const q = 0.6 + 0.8 * ph2(i * 17 + k, 3, seed); w.push(q); ws += q; }
        const off = ph2(i, 4, seed); let c = off; for (let k = 0; k < n; k++) { cuts.push(c); c += w[k] / ws; }
        rows.push({ y0, h, cuts, w: w.map((q) => q / ws), n });
        y0 += h;
      }
      return (u0, v0, o, S) => {
        // siūlės banguojančios: koordinatės šiek tiek iškreipiamos žemo dažnio triukšmu (besiūlis – dažnis sveikas)
        const u = u0 + (pf(u0, v0, 5, 5, 2, seed + 21) - 0.5) * 0.018, v = ((v0 + (pf(u0, v0, 4, 4, 2, seed + 23) - 0.5) * 0.014) % 1 + 1) % 1;
        let ri = 0; while (ri < R - 1 && v >= rows[ri].y0 + rows[ri].h) ri++;
        const row = rows[ri], lv = (v - row.y0) / row.h;
        let uu = u - row.cuts[0]; uu -= Math.floor(uu);
        let k = 0, acc2 = 0; while (k < row.n - 1 && uu >= acc2 + row.w[k]) { acc2 += row.w[k]; k++; }
        const lu = (uu - acc2) / row.w[k];
        const dpx = Math.min(lu * row.w[k] * S, (1 - lu) * row.w[k] * S, lv * row.h * S, (1 - lv) * row.h * S);
        const body = sstep(1.5, 3.5, dpx), sid = ph2(ri * 31 + k, 5, seed), sid2 = ph2(ri * 13 + k, 6, seed);
        const pit = pf(u0, v0, 40, 40, 3, seed + 7), cl = pf(u0, v0, 6, 6, 2, seed + 9);
        o.m = (1 + (sid - 0.5) * 0.3 + (cl - 0.5) * 0.12) * (0.55 + 0.45 * body) * (0.9 + 0.1 * sstep(1.5, 12, dpx));
        o.hs = (sid2 - 0.5) * 1.1;
        o.h = body * (0.55 + 0.45 * sstep(1.5, 9, dpx)) + body * ((pit - 0.5) * 0.7 + (sid - 0.5) * 0.25);
        o.k = 1 - body;
        o.r = (1 - body) * 0.06 + (pit - 0.5) * 0.12;
      };
    };
    const specBase = pbrSpec;
    pbrSpec = function (mat) {
      const sp = specBase(mat);
      if (!sp && mat && mat.tex === 'stone' && /^fac-/.test(mat.id || '')) return { gen: 'stoneCladding', world: 1.6, S: 512, depth: 9, rough: 0.88 };
      if (sp && sp.gen === 'rooftile') return Object.assign({}, sp, { depth: sp.depth * 1.45 }); // ryškesnis čerpių reljefas (normal map)
      return sp;
    };
  }
  /** LOD žyma (G5, isore-lod.js): smulkios detalės (dangos eilės, siūlės, juostos, apvadai) paslepiamos toli. Meta kopija kešuojama. */
  const LOD_META = new WeakMap();
  function lodMeta(meta, k, zone) {
    let m = LOD_META.get(meta);
    if (!m) { m = {}; LOD_META.set(meta, m); }
    const key = k + (zone || '');
    return m[key] || (m[key] = Object.assign({}, meta, { lod: k }, zone ? { zone } : {}));
  }
  const OVL_CACHE = new Map();
  /** Medžiagos kopija su polygonOffset (f = 1…4: kuo didesnis, tuo labiau „ant viršaus“); tos pačios tekstūros. */
  function ovl(m, f) {
    f = f || 2;
    const k = m.uuid + '|' + f;
    let c = OVL_CACHE.get(k);
    if (!c) { c = m.clone(); c.polygonOffset = true; c.polygonOffsetFactor = -f; c.polygonOffsetUnits = -2 * f; c.userData = Object.assign({}, m.userData, { cached: true, ovl: f }); if (m.userData.isoWeatherKind) { c.userData.isoWeather = false; isoWeatherize(c, m.userData.isoWeatherKind); } OVL_CACHE.set(k, c); }
    return c;
  }
  function roofSlab(batch, meta, pts, thick, topM, botM, edgeM) {
    // pts – viršutinis daugiakampis (Vector3); apačia – vertikaliai žemiau per thick
    const bot = pts.map((q) => new T.Vector3(q.x, q.y - thick, q.z));
    const e1 = new T.Vector3().subVectors(pts[1], pts[0]), e2 = new T.Vector3().subVectors(pts[2], pts[0]);
    const n = new T.Vector3().crossVectors(e1, e2).normalize();
    if (n.y < 0) n.negate();
    const holes = RWIN && thick >= 0.09 ? claimRoofWins(pts, n, thick, meta, topM, botM, edgeM) : null;
    if (holes && holes.length) holedFaces(batch, meta, pts, n, thick, holes, topM, botM, RWIN.holedPlanes.get(pts));
    else {
      batch.poly(meta, topM, pts, n);
      batch.poly(meta, botM, bot, n.clone().negate());
    }
    const crs = COURSE_OF.get(topM);
    if (crs && thick >= 0.07 && n.y > 0.2 && n.y < 0.985) {
      let hb = null;
      if (holes && holes.length) { const B = RWIN.holedPlanes.get(pts); hb = holes.map((h) => { const P = h.map(([u, v]) => B.at(u, v)); return [Math.min(...P.map((q) => q.x)) - 0.08, Math.min(...P.map((q) => q.z)) - 0.08, Math.max(...P.map((q) => q.x)) + 0.08, Math.max(...P.map((q) => q.z)) + 0.08]; }); }
      try { coursesV(batch, meta, pts, n, crs, hb); } catch (e) { console.error('3D: dangos eilės', e); }
    }
    const c = pts.reduce((s, q) => s.add(q), new T.Vector3()).multiplyScalar(1 / pts.length);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], a2 = bot[i], b2 = bot[(i + 1) % pts.length];
      const mid = new T.Vector3().addVectors(a, b).multiplyScalar(0.5);
      const out = new T.Vector3(mid.x - c.x, 0, mid.z - c.z);
      batch.poly(meta, edgeM, [a, b, b2, a2], out);
    }
  }

  /** Stogo pagrindo aukštis (cm) ties išoriniu sienos paviršiumi; pastogės aukšte – nuleistas iki pastogės sienelės (N.Attic). */
  function roofBaseCm(p, top, Lt) {
    const I = N.Attic && N.Attic.info(p);
    return I && I.li === top ? zOf(p, top) + I.base : zOf(p, top) + Lt.height + Lt.slab;
  }
  function buildRoof(ctx) {
    const p = ctx.p;
    const top = N.topLevel(p);
    let list = N.roofWindows ? N.roofWindows(p) : [];
    if ((p.roof || {}).type === 'mansard') {
      // mansardos status šlaitas plane siauras: frontonėlį pritraukiame prie artimiausios sienos linijos
      const tp = [];
      N.levelPolys(p, top).forEach((q) => q.forEach((v) => tp.push(v)));
      if (tp.length) {
        const bb = G.bbox(tp);
        list = list.map((w) => {
          const d = N.ROOF_WIN[w.preset] || {};
          if ((d.kind || w.kind) !== 'dormer') return w;
          const ds = [[Math.abs(w.x - bb.x0), 'x', bb.x0], [Math.abs(w.x - bb.x1), 'x', bb.x1], [Math.abs(w.y - bb.y0), 'y', bb.y0], [Math.abs(w.y - bb.y1), 'y', bb.y1]].sort((a, b) => a[0] - b[0]);
          return Object.assign({}, w, { [ds[0][1]]: ds[0][2] });
        });
      }
    }
    const Lt = LVL(p, top);
    const facId = top >= 1 && p.exterior.upper ? p.exterior.upper : p.exterior.facade;
    RWIN = { ctx, list, jobs: [], planes: [], fits: {}, skipped: [], done: new Set(), holedPlanes: new Map(), yb: M(roofBaseCm(p, top, Lt)) };
    try { buildRoofMain(ctx); buildRoofParts(ctx); } finally {
      const R = RWIN;
      RWIN = null;
      const facM = matOf(facId);
      for (const job of R.jobs) {
        try { if (job.kind === 'dormer') buildDormer(ctx, job, top, facM); else buildSkylight(ctx, job, top); }
        catch (e) { console.error('3D: stogo langas', e); }
      }
      try { buildGutters(ctx); } catch (e) { console.error('3D: latakai', e); }
      try { buildChimneys(ctx); } catch (e) { console.error('3D: kaminai', e); }
      for (const h of (N.IsoreKit && N.IsoreKit.hooks) || []) { try { h(ctx); } catch (e) { console.error('3D: architektūra', e); } }
      try { buildEquip(ctx); } catch (e) { console.error('3D: įrenginiai', e); }
      try { buildSolar(ctx); } catch (e) { console.error('3D: saulės elektrinė', e); }
      try { buildRoofVents(ctx); } catch (e) { console.error('3D: stovo išvadai per stogą', e); }
      try { buildGableWinAndBoards(ctx); } catch (e) { console.error('3D: frontono langelis / kampų lentos', e); }
      try { buildMailbox(ctx); } catch (e) { console.error('3D: pašto dėžutė', e); }
      try { buildCornice(ctx); } catch (e) { console.error('3D: karnizas', e); }
      try { buildSnowGuards(ctx); } catch (e) { console.error('3D: sniego užtvaros', e); }
      try { buildAttach(ctx); } catch (e) { console.error('3D: priestatai', e); }
      try { buildTrims(ctx); } catch (e) { console.error('3D: apvadai', e); }
      for (const ce of ctx.ceils || []) if (ce.dirty) { ce.mesh.geometry.dispose(); ce.mesh.geometry = ce.geo ? ce.geo(ce.holes) : flatGeo(ce.room.pts, ce.y, ce.holes); ce.dirty = false; }
      if (N.setRoofPlanes) N.setRoofPlanes(p, { planes: R.planes, fits: R.fits, skipped: R.skipped });
    }
  }

  /* ---------- Dangos eilės: čerpių / skardos rievių linijos tikru žingsniu (X / Išorė) ----------
     'c' – eilės lygiagrečios karnizui kas ≈ [žingsnis] cm šlaitu; 'r' – rievės / falcai šlaito kryptimi kas [žingsnis] cm. */
  const COVER_PAT = { concrete: ['c', 33, 1.1, 0.62], ceramic: ['c', 33, 1.1, 0.62], 'metal-tile': ['c', 35, 1.1, 0.66], 'bitumen-shingle': ['c', 14.5, 0.7, 0.72], 'fibre-cement': ['c', 30, 0.9, 0.7], 'standing-seam': ['r', 46, 2.4, 1.16], profile: ['r', 20, 1.6, 0.8] };
  function coverKind(cover) {
    const row = cover.iso && N.Isore && N.Isore.products ? N.Isore.products.get(cover.iso) : null;
    if (row && row.kind) return row.kind;
    const id = cover.id || '';
    return /seam|zinc/.test(id) ? 'standing-seam' : /profile/.test(id) ? 'profile' : /steeltile/.test(id) ? 'metal-tile' : /shingle/.test(id) ? 'bitumen-shingle' : /slate/.test(id) ? 'fibre-cement' : /ceramic/.test(id) ? 'ceramic' : /concrete/.test(id) ? 'concrete' : null;
  }
  const shadeHex = (hex, k) => { const c = new T.Color(hex || '#555555'); c.multiplyScalar(k); return '#' + c.getHexString(); };
  /** Iškilo daugiakampio (plane) ir tiesės coord(q)=c susikirtimas → [[x,y],[x,y]] arba null. */
  function clipLine(poly, coord, c) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], da = coord(a) - c, db = coord(b) - c;
      if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
      else if (da === 0 && db !== 0) out.push(a);
    }
    return out.length >= 2 ? [out[0], out[out.length - 1]] : null;
  }
  const COURSE_OF = new WeakMap();
  /** Užregistruoja dangos medžiagą, kad roofSlab ant jos nubrėžtų eiles / falcus. */
  function regCover(coverM, cover) {
    const kind = coverKind(cover), pat = kind && COVER_PAT[kind];
    if (pat && !COURSE_OF.has(coverM)) COURSE_OF.set(coverM, { pat, mat: ovl(plain(shadeHex(cover.color, pat[3]), { roughness: 0.8 }), 1) });
  }
  /** Eilės ant šlaito (pts – Vector3 m, n – aukštyn nukreipta normalė); ties angomis (holes – [u,v] daugiakampiai su B.at) linijos nutraukiamos. */
  function coursesV(batch, meta, pts, n, C, holeBoxes) {
    const [mode, step, wd] = C.pat, hl = Math.hypot(n.x, n.z);
    if (hl < 1e-3 || n.y < 0.2) return;
    const d = [n.x / hl, n.z / hl], poly = pts.map((q) => [q.x, q.z]);
    const pd = (q) => q[0] * d[0] + q[1] * d[1], pp = (q) => -q[0] * d[1] + q[1] * d[0];
    const Y = (x, z) => pts[0].y - (n.x * (x - pts[0].x) + n.z * (z - pts[0].z)) / n.y + 0.005;
    const V = (x, z) => new T.Vector3(x, Y(x, z), z);
    const crd = mode === 'c' ? pd : pp, vals = poly.map(crd), lo = Math.min(...vals), hi = Math.max(...vals);
    const sp = mode === 'c' ? (step / 100) * n.y : step / 100, w = wd / 100;
    let cnt = 0;
    for (let c = lo + sp * 0.5; c < hi - 0.03 && cnt < 500; c += sp, cnt++) {
      const seg = clipLine(poly, crd, c);
      if (!seg) continue;
      let pieces = [[0, 1]];
      (holeBoxes || []).forEach((bb) => {
        const [A, B] = seg; let t0 = 0, t1 = 1;
        for (const k of [0, 1]) { const lo2 = bb[k], hi2 = bb[k + 2], a = A[k], dd = B[k] - A[k]; if (Math.abs(dd) < 1e-9) { if (a < lo2 || a > hi2) { t0 = 1; t1 = 0; } } else { let ta = (lo2 - a) / dd, tb = (hi2 - a) / dd; if (ta > tb) [ta, tb] = [tb, ta]; t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); } }
        if (t0 < t1) pieces = pieces.flatMap(([a0, a1]) => (t1 <= a0 || t0 >= a1 ? [[a0, a1]] : [[a0, Math.min(a1, t0)], [Math.max(a0, t1), a1]].filter((q) => q[1] - q[0] > 1e-4)));
      });
      for (const [t0, t1] of pieces) {
        const A = [seg[0][0] + (seg[1][0] - seg[0][0]) * t0, seg[0][1] + (seg[1][1] - seg[0][1]) * t0], B = [seg[0][0] + (seg[1][0] - seg[0][0]) * t1, seg[0][1] + (seg[1][1] - seg[0][1]) * t1];
        if (Math.hypot(B[0] - A[0], B[1] - A[1]) < 0.08) continue;
        if (mode === 'c') { const o = [d[0] * w * n.y, d[1] * w * n.y]; batch.poly(lodMeta(meta, 1), C.mat, [V(A[0], A[1]), V(B[0], B[1]), V(B[0] + o[0], B[1] + o[1]), V(A[0] + o[0], A[1] + o[1])], n); }
        else { const hx = (-d[1] * w) / 2, hy = (d[0] * w) / 2; batch.poly(lodMeta(meta, 1), C.mat, [V(A[0] - hx, A[1] - hy), V(B[0] - hx, B[1] - hy), V(B[0] + hx, B[1] + hy), V(A[0] + hx, A[1] + hy)], n); }
      }
    }
  }

  /* Stogas iš N.RoofGeo modelio (roofgeo.js): šlaitai, frontonai, kepurės, apskardos, parapetai, įlajos. */
  function renderRoofRec(ctx, r) {
    const { p, batch } = ctx;
    const top = N.topLevel(p);
    const meta = { stage: r.level < 0 ? 'found' : 'roof', level: r.level, part: r.level < top ? 'exproof' : 'roof', baseY: M(r.yb), zone: 'roof:' + r.id, pick: { kind: 'roof', id: r.id } }; // pick – 3D paspaudimas pažymi stogą (e-view.js _pickAt); zone atskiria tinklelius pagal stogą
    const facM = matOf(N.Core && N.Core.facade && N.Core.facade.levelMat && r.level >= 0 ? N.Core.facade.levelMat(p, r.level) : r.level >= 1 && p.exterior.upper ? p.exterior.upper : p.exterior.facade); // kritika/nauji namai C: parapetas ir frontonai – to aukšto medžiaga
    const under = matOf((p.exterior || {}).soffit && N.MAT[p.exterior.soffit] ? p.exterior.soffit : 'roof-under'); // pakalės (X / Išorė)
    const fascia = plain((p.exterior || {}).fasciaColor || '#3a3d41', { roughness: 0.6 });
    const metal = isoMetal('#5b5f66');
    const V3 = (q) => new T.Vector3(M(q[0]), M(q[2]), M(q[1]));
    const metalO = ovl(metal, 2);
    const strip = (L, z0, z1) => {
      const o = L.o, A = [L.a[0] + o[0] * 1.5, L.a[1] + o[1] * 1.5], B = [L.b[0] + o[0] * 1.5, L.b[1] + o[1] * 1.5];
      batch.poly(lodMeta(meta, 1), metalO, [[A[0], A[1], L.a[2] + z0], [B[0], B[1], L.b[2] + z0], [B[0], B[1], L.b[2] + z1], [A[0], A[1], L.a[2] + z1]].map(V3), new T.Vector3(o[0], 0, o[1]));
    };
    if (r.pitched) {
      let cover = N.MAT[r.cover] || N.MAT['roof-concrete-graphite'];
      if (cover.flat) cover = N.MAT['roof-concrete-graphite'];
      const coverM = matOf(cover.id); regCover(coverM, cover);
      for (const f of r.faces) roofSlab(batch, meta, f.pts.map(V3), M(f.thick), coverM, r.type === 'barn' ? fascia : under, fascia);
      // Modulis C: frontono zona (N.Core.facade.gableMat – akcentas ant frontonų; tas pats brėžiniuose ir sąmatoje)
      const gz = N.Core && N.Core.facade ? N.Core.facade.gableMat(p, r.level) : null;
      const gM = gz ? matOf(gz.mat) : facM, gMeta = Object.assign({}, meta, { zone: 'gable', pick: { kind: 'facadeZone', key: 'gable', role: 'gable', level: meta.level } });
      const gMo = ovl(gM, 3); // G4: frontonas 0,8 cm į išorę + polygonOffset – nemirga su siena / apdaila
      // K12 (kritika 21:55): frontono plokštuma neuždengia langų ir durų – anga iškerpama (po ja – sienos anga su rėmu); kai anga kerta šlaitą (K13) – iškerpama tik frontono dalis
      for (const w of r.walls) for (const pc of gablePieces(p, w)) batch.poly(gMeta, gMo, pc.map((q) => V3([q[0] + w.o[0] * 0.8, q[1] + w.o[1] * 0.8, q[2]])), new T.Vector3(w.o[0], 0, w.o[1]));
      // X (Aruodas): stiklinti frontonai (p.exterior.gableGlass) – frontono plokštuma iškerpama (gablePieces), stiklas ir rėmas – jos plokštumoje, matomi ir iš vidaus (b-build.js iškerpa ir aukšto sieną)
      if ((p.exterior || {}).gableGlass && (r.type === 'gable' || r.type === 'barn' || r.type === 'hip')) {
        const glM = plain('#33505f', { roughness: 0.12, metalness: 0.35 }).clone(), frM = plain((p.exterior || {}).frame || '#2f3338', { roughness: 0.45 }), gmeta = { stage: 'roof', level: r.level, part: 'roof', baseY: M(r.yb), shadow: false, zone: 'gablewin' };
        glM.side = T.DoubleSide; glM.transparent = true; glM.opacity = 0.62; glM.userData = Object.assign({}, glM.userData, { shared: false });
        const GGl = N.Core && N.Core.facade && N.Core.facade.gableGlazing ? N.Core.facade.gableGlazing(p).filter((e) => e.roof === r.id) : [];
        for (const e of GGl) {
          const [s0, s1, z0, z1] = e.rect, A0 = e.a, u = e.u, nn = new T.Vector3(e.o[0], 0, e.o[1]);
          let gp = e.poly; gp = clipHalf(gp, 1, 0, -s0); gp = clipHalf(gp, -1, 0, s1); gp = clipHalf(gp, 0, 1, -z0); if (gp.length < 3) continue;
          const P3 = (q, inset) => V3([A0[0] + u[0] * q[0] + e.o[0] * (inset || 0), A0[1] + u[1] * q[0] + e.o[1] * (inset || 0), q[1]]);
          batch.poly(gmeta, glM, gp.map((q) => P3(q, 0.2)), nn);
          // rėmas: apvadas (5 cm) aplink stiklą, vertikalūs statramščiai kas ~1,3 m ir skersinis ties viduriu
          const cg = [gp.reduce((a, q) => a + q[0], 0) / gp.length, gp.reduce((a, q) => a + q[1], 0) / gp.length], ins = (q, d) => { const dx = cg[0] - q[0], dz = cg[1] - q[1], l = Math.hypot(dx, dz) || 1; return [q[0] + dx / l * d, q[1] + dz / l * d]; };
          const fa = gp, fb = gp.map((q) => ins(q, 5));
          for (let i = 0; i < fa.length; i++) { const j = (i + 1) % fa.length; batch.poly(gmeta, frM, [P3(fa[i], 0.5), P3(fa[j], 0.5), P3(fb[j], 0.5), P3(fb[i], 0.5)], nn); }
          const nP = Math.max(1, Math.round((s1 - s0) / 130) - 1);
          for (let k = 1; k <= nP; k++) {
            const sx = s0 + (s1 - s0) * k / (nP + 1), seg = []; for (let i = 0; i < gp.length; i++) { const a = gp[i], b = gp[(i + 1) % gp.length]; if ((a[0] - sx) * (b[0] - sx) <= 0 && a[0] !== b[0]) seg.push(a[1] + (b[1] - a[1]) * (sx - a[0]) / (b[0] - a[0])); }
            if (seg.length >= 2) { const zl = Math.min(...seg), zh = Math.max(...seg); batch.poly(gmeta, frM, [P3([sx - 2.5, zl], 0.5), P3([sx + 2.5, zl], 0.5), P3([sx + 2.5, zh], 0.5), P3([sx - 2.5, zh], 0.5)], nn); }
          }
        }
      }
      const capM = ovl(plain(shadeHex(cover.color, 0.8), { roughness: 0.7 }), 2); // kraigo / kampų dangtelių spalva – kaip dangos
      const hipSet = new Set(r.lines.hip);
      for (const L0 of r.lines.ridge.concat(r.lines.hip)) {
        let L = L0;
        const d0 = [L.b[0] - L.a[0], L.b[1] - L.a[1]], l0 = Math.hypot(d0[0], d0[1]);
        if (l0 < 5) continue;
        if (hipSet.has(L0)) {
          // kampinio kraigo kepurė ties karnizu nupjaunama: 12 cm pločio juosta neturi išsikišti už karnizo kampo
          const u = [d0[0] / l0, d0[1] / l0], ax = Math.abs(u[0]), ay = Math.abs(u[1]);
          const cut = Math.min(30, 12 * Math.max(ax > 0.05 ? ay / ax : 0, ay > 0.05 ? ax / ay : 0), l0 / 3);
          const lowA = L.a[2] <= L.b[2], lo = lowA ? L.a : L.b, hi = lowA ? L.b : L.a, k = cut / l0;
          const lo2 = [lo[0] + (hi[0] - lo[0]) * k, lo[1] + (hi[1] - lo[1]) * k, lo[2] + (hi[2] - lo[2]) * k];
          L = lowA ? { a: lo2, b: hi } : { a: hi, b: lo2 };
        }
        const d = [L.b[0] - L.a[0], L.b[1] - L.a[1]], l = Math.hypot(d[0], d[1]);
        const n = [(-d[1] / l) * 12, (d[0] / l) * 12];
        // kraigo / kampo čerpė: apvalus (4 nuožulnių juostų) profilis su gale uždaromuoju galiuku + skersinės siūlės kas ~40 cm
        const CP = [[12, 1], [9.9, 3.1], [6.7, 5.0], [3.3, 6.3], [0, 6.8]]; // [atstumas nuo ašies cm, aukštis cm virš šlaito]
        const at = (q, sg, k) => [q[0] + (n[0] * sg * CP[k][0]) / 12, q[1] + (n[1] * sg * CP[k][0]) / 12, q[2] + CP[k][1]];
        for (let k = 0; k < CP.length - 1; k++) {
          roofSlab(batch, lodMeta(meta, 1), [at(L.a, 1, k), at(L.b, 1, k), at(L.b, 1, k + 1), at(L.a, 1, k + 1)].map(V3), 0.04, capM, capM, capM);
          roofSlab(batch, lodMeta(meta, 1), [at(L.a, -1, k + 1), at(L.b, -1, k + 1), at(L.b, -1, k), at(L.a, -1, k)].map(V3), 0.04, capM, capM, capM);
        }
        if (!hipSet.has(L0)) { // kraigo galų dangteliai (be skylės frontono pusėje)
          for (const [q, sd] of [[L.a, -1], [L.b, 1]]) {
            const w = new T.Vector3(((L.b[0] - L.a[0]) / l) * sd, 0, ((L.b[1] - L.a[1]) / l) * sd), e = [(L.b[0] - L.a[0]) / l * 0.6 * sd, (L.b[1] - L.a[1]) / l * 0.6 * sd];
            const prof = [-1, 1].flatMap((sg) => (sg > 0 ? [0, 1, 2, 3, 4] : [3, 2, 1, 0]).map((k) => at(q, sg, k))).map((a) => [a[0] + e[0], a[1] + e[1], a[2]]);
            batch.poly(lodMeta(meta, 1), capM, prof.map(V3), w);
          }
        }
        const nj = Math.min(60, Math.floor(l / 40)), jm = ovl(plain(shadeHex(cover.color, 0.55), { roughness: 0.8 }), 3);
        for (let j = 1; j <= nj; j++) {
          const t = j / (nj + 1), ux = d[0] / l, uy = d[1] / l, sh = (q, k) => [q[0] + d[0] * t, q[1] + d[1] * t, q[2] + (L.b[2] - L.a[2]) * t];
          for (const sg of [1, -1]) for (let k = 0; k < CP.length - 1; k++) {
            const A = at(sh(L.a), sg, k), B = at(sh(L.a), sg, k + 1);
            batch.poly(lodMeta(meta, 1), jm, [[A[0] - ux, A[1] - uy, A[2] + 0.35], [A[0] + ux, A[1] + uy, A[2] + 0.35], [B[0] + ux, B[1] + uy, B[2] + 0.35], [B[0] - ux, B[1] - uy, B[2] + 0.35]].map(V3), new T.Vector3(sg * n[0] / 12, 1.5, sg * n[1] / 12));
          }
        }
      }
      // slėniai: plokščias cinko apvadas (slėnio latakas) – 2 × 14 cm
      const valM = ovl(isoMetal('#9ba1a7'), 2);
      for (const L of r.lines.valley || []) {
        const d = [L.b[0] - L.a[0], L.b[1] - L.a[1]], l = Math.hypot(d[0], d[1]);
        if (l < 8) continue;
        const n = [(-d[1] / l) * 14, (d[0] / l) * 14];
        roofSlab(batch, meta, [[L.a[0] + n[0], L.a[1] + n[1], L.a[2] + 1], [L.b[0] + n[0], L.b[1] + n[1], L.b[2] + 1], [L.b[0] - n[0], L.b[1] - n[1], L.b[2] + 1], [L.a[0] - n[0], L.a[1] - n[1], L.a[2] + 1]].map(V3), 0.03, valM, valM, valM);
      }
      // vėjalentės (S2): lenta ant frontono šlaito kraštų – išsikiša 2,5 cm į išorę ir 1,5 cm virš dangos, nusileidžia žemiau plokštės
      const bargeM = plain((p.exterior || {}).fasciaColor || '#3a3d41', { roughness: 0.55 });
      const inFaces = (x, y) => r.faces.some((f) => f.P2 && G.inPoly([x, y], f.P2));
      for (const L of r.lines.rake || []) {
        const dx = L.b[0] - L.a[0], dy = L.b[1] - L.a[1], l = Math.hypot(dx, dy);
        if (l < 20) continue;
        let nx = -dy / l, ny = dx / l;
        const mx = (L.a[0] + L.b[0]) / 2, my = (L.a[1] + L.b[1]) / 2;
        if (inFaces(mx + nx * 8, my + ny * 8) && !inFaces(mx - nx * 8, my - ny * 8)) { nx = -nx; ny = -ny; } else if (inFaces(mx + nx * 8, my + ny * 8)) continue;
        const P = (q, k, z) => V3([q[0] + nx * k, q[1] + ny * k, q[2] + z]), top = 1.5, bot = -23, th = 2.5;
        const bm = lodMeta(meta, 2, 'barge');
        batch.poly(bm, bargeM, [P(L.a, th, top), P(L.b, th, top), P(L.b, th, bot), P(L.a, th, bot)], new T.Vector3(nx, 0, ny));
        batch.poly(bm, bargeM, [P(L.a, 0, top), P(L.b, 0, top), P(L.b, th, top), P(L.a, th, top)], new T.Vector3(0, 1, 0));
        batch.poly(bm, bargeM, [P(L.a, 0, bot), P(L.a, th, bot), P(L.b, th, bot), P(L.b, 0, bot)], new T.Vector3(0, -1, 0));
        // kraštinė čerpė (verge): dangos spalvos juosta ant vėjalentės viršaus – 3 cm virš šlaito, išsikiša 0,8 cm už vėjalentės
        const vm = lodMeta(meta, 1, 'barge'), v0 = -4, v1 = th + 0.8, vt = top + 2.4, vb = top - 3.5;
        batch.poly(vm, capM, [P(L.a, v0, vt), P(L.b, v0, vt), P(L.b, v1, vt), P(L.a, v1, vt)], new T.Vector3(0, 1, 0));
        batch.poly(vm, capM, [P(L.a, v1, vt), P(L.b, v1, vt), P(L.b, v1, vb), P(L.a, v1, vb)], new T.Vector3(nx, 0, ny));
        batch.poly(vm, capM, [P(L.a, v0, vb), P(L.b, v0, vb), P(L.b, v0, vt), P(L.a, v0, vt)], new T.Vector3(-nx, 0, -ny));
      }
      for (const L of r.lines.flash) strip(L, -2, 16);
      return;
    }
    if (!r.flat) return;
    const topM = matOf(r.finish === 'terrace' ? 'out-deck-grey' : r.finish === 'green' ? 'roof-green' : 'roof-bitumen');
    // FABLE-B: s.poly – tikslaus kontūro trikampiai (roofgeo.js flat), nesitraukia; stačiakampės plokštės traukiamos 0,3 cm tik išorinėse pusėse –
    // bendroje dviejų plokščių kraštinėje nebelieka 0,6 cm plyšio per visą stogą (L / T / kryžiaus formos plokšti stogai)
    const bbS = (s) => { const xs = s.pts.map((q) => q[0]), ys = s.pts.map((q) => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
    const SB = r.slabs.map((s) => (s.poly ? null : bbS(s)));
    const joined = (i, k) => { const A = SB[i]; return SB.some((B, j) => B && j !== i && (k % 2 === 0 ? Math.abs((k === 0 ? B[2] : B[0]) - A[k]) < 0.7 && B[1] < A[3] - 1 && B[3] > A[1] + 1 : Math.abs((k === 1 ? B[3] : B[1]) - A[k]) < 0.7 && B[0] < A[2] - 1 && B[2] > A[0] + 1)); };
    r.slabs.forEach((s, i) => {
      let pts = s.pts;
      if (!s.poly) { const A = SB[i], d = 0.3, J = [0, 1, 2, 3].map((k) => joined(i, k)); pts = s.pts.map((q) => [Math.abs(q[0] - A[0]) < 0.01 ? (J[0] ? q[0] : q[0] + d) : J[2] ? q[0] : q[0] - d, Math.abs(q[1] - A[1]) < 0.01 ? (J[1] ? q[1] : q[1] + d) : J[3] ? q[1] : q[1] - d].concat(q.slice(2))); }
      roofSlab(batch, meta, pts.map((q) => V3([q[0], q[1], s.z])), M(s.thick), topM, matOf('raw-slab'), facM);
    });
    const copM = plain('#6f747b', { roughness: 0.38, metalness: 0.65 });
    for (const s of r.parapets) {
      const u = [(s.b[0] - s.a[0]) / s.L, (s.b[1] - s.a[1]) / s.L], nn = [-u[1], u[0]], e2 = s.t / 2;
      batch.obox(meta, s.a, u, nn, -e2 + 0.6, s.L + e2 - 0.6, -e2 + 0.3, e2 - 0.3, M(s.z0), M(s.z1), { pn: facM, nn: facM, end0: facM, end1: facM }); // G4: 0,3 cm į vidų – nesutampa su sienos plokštuma
      // parapeto skarda
      batch.obox(meta, s.a, u, nn, -e2 - 3, s.L + e2 + 3, -e2 - 4, e2 + 4, M(s.z1), M(s.z1 + 4), { pn: copM, nn: copM, end0: copM, end1: copM, top: copM, bot: copM }); // kosmetika (kritika): lygi skarda be „akmenukų“ rašto
    }
    for (const s of r.rails) {
      const u = [(s.b[0] - s.a[0]) / s.L, (s.b[1] - s.a[1]) / s.L], nn = [-u[1], u[0]], e2 = (p.settings.extWall || 40) / 2;
      const inn = nn[0] * -s.o[0] + nn[1] * -s.o[1] > 0 ? 1 : -1;
      ctx.glassPanels.push({ a: s.a, u, nn, s0: -e2 + 5, s1: s.L + e2 - 5, h: inn * (e2 - 6), y0: M(s.z0 + 4), y1: M(s.z1), level: r.level, part: meta.part, stage: 'roof' });
    }
    if (r.deck) {
      // terasos aikštelė ant žalio / membraninio stogo: lentų danga + turėklai atvirose pusėse
      const [dx0, dy0, dx1, dy1] = r.deck.rect, dz = r.deck.z, deckM = matOf(r.deck.mat && N.MAT[r.deck.mat] ? r.deck.mat : 'out-deck-grey');
      roofSlab(batch, meta, [[dx0, dy0], [dx1, dy0], [dx1, dy1], [dx0, dy1]].map((q) => V3([q[0], q[1], dz + 6])), M(6), deckM, matOf('raw-slab'), facM);
      for (const s of r.deck.rails) {
        const u = [(s.b[0] - s.a[0]) / s.L, (s.b[1] - s.a[1]) / s.L], nn = [-u[1], u[0]];
        ctx.glassPanels.push({ a: s.a, u, nn, s0: 0, s1: s.L, h: 0, y0: M(dz + 10), y1: M(dz + 110), level: r.level, part: meta.part, stage: 'roof', style: r.deck.rail === 'frameless' ? 'glass' : r.deck.rail && r.deck.rail !== 'glass' ? r.deck.rail : undefined, noRail: r.deck.rail === 'frameless' });
      }
    }
    for (const L of r.lines.flash) strip(L, 0, 18);
    // įlajos
    const dark = plain('#26292d', { roughness: 0.8 });
    for (const d of r.drains) {
      const ring = (rad, z) => Array.from({ length: 14 }, (_, i) => V3([d[0] + Math.cos((i / 14) * 2 * Math.PI) * rad, d[1] + Math.sin((i / 14) * 2 * Math.PI) * rad, z]));
      batch.poly(meta, dark, ring(16, d[2] + 0.6), UP);
      batch.poly(meta, metal, ring(9, d[2] + 1.2), UP);
    }
  }
  /* ---------- Latakai ir lietvamzdžiai (X / Išorė): tie patys karnizai ir lietvamzdžių taškai kaip sąmatoje (N.Core.facade.gutters, R-GUT-DOWNPIPE) ---------- */
  const GUT = { s0: 1.5, R: 6.5, drop: 3, pipeR: 4, pipeOff: 5 };
  /** Išgaubto daugiakampio (s, z) nupjovimas pusplokštume: keep(q) = a·s + b·z + c ≥ 0 (Sutherland–Hodgman). */
  function clipHalf(poly, a, b, c) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const P = poly[i], Q = poly[(i + 1) % poly.length], dp = a * P[0] + b * P[1] + c, dq = a * Q[0] + b * Q[1] + c;
      if (dp >= 0) out.push(P);
      if ((dp >= 0) !== (dq >= 0)) { const t = dp / (dp - dq); out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); }
    }
    return out;
  }
  const polyArea2 = (q) => { let a = 0; for (let i = 0; i < q.length; i++) { const j = (i + 1) % q.length; a += q[i][0] * q[j][1] - q[j][0] * q[i][1]; } return Math.abs(a) / 2; };
  /** Frontono sienos plokštumos dalys be langų / durų angų (cm; 3D taškai): išgaubtas daugiakampis supjaustomas juostomis pagal angų aukščius. */
  function gablePieces(p, w) {
    const pts = w.pts; if (!pts || pts.length < 3) return [pts];
    const GG = (N.Core && N.Core.facade && N.Core.facade.gableGlazing ? N.Core.facade.gableGlazing(p) : []).filter((e) => Math.hypot(e.a[0] - pts[0][0], e.a[1] - pts[0][1]) < 0.5 && e.o[0] === w.o[0] && e.o[1] === w.o[1]);
    if ((!p.openings || !p.openings.length) && !GG.length) return [pts];
    const n = w.o, u = [-n[1], n[0]], A0 = pts[0], t = (p.settings && p.settings.extWall) || 40;
    const S = (q) => (q[0] - A0[0]) * u[0] + (q[1] - A0[1]) * u[1], D = (x, y) => (x - A0[0]) * n[0] + (y - A0[1]) * n[1];
    const poly = pts.map((q) => [S(q), q[2]]), smin = Math.min(...poly.map((q) => q[0])), smax = Math.max(...poly.map((q) => q[0])), zmin = Math.min(...poly.map((q) => q[1])), zmax = Math.max(...poly.map((q) => q[1]));
    const holes = [];
    for (const e of GG) holes.push([e.rect[0], e.rect[1], e.rect[2], e.rect[3]]);
    for (const o of p.openings || []) {
      if (o.kind !== 'window' && o.kind !== 'door') continue;
      const dn = D(o.x, o.y); if (dn > 12 || dn < -(t + 12)) continue;
      const sc = S([o.x, o.y]), z0 = N.levelZ(p, o.level || 0) + (o.sill || 0), z1 = z0 + (o.h || 0);
      if (sc + o.w / 2 <= smin + 1 || sc - o.w / 2 >= smax - 1 || z1 <= zmin + 1 || z0 >= zmax - 1) continue;
      holes.push([sc - o.w / 2, sc + o.w / 2, z0, z1]);
    }
    if (!holes.length) return [pts];
    const zs = [...new Set([zmin, zmax, ...holes.flatMap((h) => [h[2], h[3]]).filter((z) => z > zmin && z < zmax)])].sort((a, b) => a - b), out = [];
    for (let i = 0; i + 1 < zs.length; i++) {
      const za = zs[i], zb = zs[i + 1]; if (zb - za < 0.05) continue;
      let band = clipHalf(clipHalf(poly, 0, 1, -za), 0, -1, zb); if (band.length < 3 || polyArea2(band) < 0.5) continue;
      const iv = holes.filter((h) => h[2] <= za + 0.05 && h[3] >= zb - 0.05).map((h) => [h[0], h[1]]).sort((a, b) => a[0] - b[0]);
      const bs = band.map((q) => q[0]), b0 = Math.min(...bs), b1 = Math.max(...bs); let cur = b0; const segs = [];
      for (const [a, b] of iv) { if (a > cur + 0.05) segs.push([cur, Math.min(a, b1)]); cur = Math.max(cur, b); }
      if (cur < b1 - 0.05) segs.push([cur, b1]);
      for (const [a, b] of segs) {
        const pc = clipHalf(clipHalf(band, 1, 0, -a), -1, 0, b); if (pc.length < 3 || polyArea2(pc) < 0.5) continue;
        out.push(pc.map(([s2, z]) => [A0[0] + u[0] * s2, A0[1] + u[1] * s2, z]));
      }
    }
    return out.length ? out : [];
  }
  /** 8 kampų prizmė (vamzdis) tarp dviejų 3D taškų (m); apvalus skerspjūvis r (m). */
  function pipeTube(batch, meta, mat, A, B, r) {
    const ax = new T.Vector3().subVectors(B, A), len = ax.length();
    if (len < 1e-4) return;
    ax.normalize();
    const ref = Math.abs(ax.y) > 0.9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0);
    const e1 = new T.Vector3().crossVectors(ax, ref).normalize(), e2 = new T.Vector3().crossVectors(ax, e1).normalize();
    const NS = 8, ring = (P, i) => { const a = (i / NS) * 2 * Math.PI; return P.clone().addScaledVector(e1, Math.cos(a) * r).addScaledVector(e2, Math.sin(a) * r); };
    for (let i = 0; i < NS; i++) {
      const am = ((i + 0.5) / NS) * 2 * Math.PI, nrm = e1.clone().multiplyScalar(Math.cos(am)).addScaledVector(e2, Math.sin(am));
      batch.poly(meta, mat, [ring(A, i), ring(A, i + 1), ring(B, i + 1), ring(B, i)], nrm);
    }
    batch.poly(meta, mat, Array.from({ length: NS }, (_, i) => ring(B, i)), ax);
  }
  function buildGutters(ctx) {
    const p = ctx.p, F = N.Core && N.Core.facade;
    if (!F || !F.gutters || !N.RoofGeo) return;
    const g = F.gutters(p);
    if (!g || g.legacy || !g.runs.length) return;
    const m = N.RoofGeo.model(p), top = N.topLevel(p), e2 = ((p.settings && p.settings.extWall) || 40) / 2;
    const recs = {}; m.roofs.forEach((r) => { if (r.pitched) recs[r.id] = r; });
    const faces = [];
    Object.keys(recs).forEach((id) => recs[id].faces.forEach((f) => faces.push({ id, xy: f.pts.map((q) => [q[0], q[1]]), pl: f.pl })));
    const inRoof = (id, x, y) => faces.some((f) => f.id === id && G.inPoly([x, y], f.xy));
    const metal = ovl(isoMetal((p.exterior || {}).fasciaColor || '#3d4146'), 2); // G4: latakas prie karnizo juostos – polygonOffset
    const V3 = (x, y, z) => new T.Vector3(M(x), M(z), M(y));
    const segs = [];
    const R = GUT.R, NA = 8;
    const prof = (rad) => Array.from({ length: NA + 1 }, (_, j) => { const th = Math.PI + (j / NA) * Math.PI; return { s: GUT.s0 + R + rad * Math.cos(th), h: -GUT.drop + rad * Math.sin(th), c: Math.cos(th), sn: Math.sin(th) }; });
    const outer = prof(R), inner = prof(R - 0.5), outer2 = prof(R + 0.45), strapM = ovl(isoMetal('#2c2f33', { rough: 1.1, metal: 0.8 }), 3);
    for (const run of g.runs) {
      const rec = recs[run.roof];
      if (!rec) continue;
      const meta = { stage: rec.level < 0 ? 'found' : 'roof', level: rec.level, part: rec.level < top ? 'exproof' : 'roof', baseY: M(rec.yb) };
      for (const ch of run.parts || [run]) {
        let P = ch.pts.map((q) => [q[0], q[1], q[2] || 0]);
        let closed = !!ch.closed;
        if (closed && Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]) < 5) P.pop();
        else closed = false;
        const n = P.length;
        if (n < 2) continue;
        const ns = closed ? n : n - 1, dirs = [];
        for (let i = 0; i < ns; i++) {
          const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          dirs.push({ u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], l });
        }
        // išorinė pusė: viena visai grandinei – pagal ilgiausią atkarpą (taškas už stogo šlaitų)
        let bi = 0; dirs.forEach((d, i) => { if (d.l > dirs[bi].l) bi = i; });
        const A0 = P[bi], B0 = P[(bi + 1) % n], mid = [(A0[0] + B0[0]) / 2, (A0[1] + B0[1]) / 2], u0 = dirs[bi].u;
        let sgn = inRoof(run.roof, mid[0] + u0[1] * 12, mid[1] - u0[0] * 12) ? -1 : 1;
        if (inRoof(run.roof, mid[0] + sgn * u0[1] * 12, mid[1] - sgn * u0[0] * 12)) continue; // abi pusės po stogu – neaišku, praleidžiame
        const nor = dirs.map((d) => [sgn * d.u[1], -sgn * d.u[0]]);
        // viršūnių išorinės normalės (įstrižos kampuose; atviri galai – atkarpos normalė)
        const vn = P.map((q, i) => {
          const n1 = nor[closed ? (i - 1 + ns) % ns : Math.min(i, ns - 1)], n2 = nor[closed ? i % ns : Math.min(i, ns - 1)];
          if (!closed && (i === 0 || i === n - 1)) return { n: i === 0 ? n2 : n1, k: 1 };
          const sx = n1[0] + n2[0], sy = n1[1] + n2[1], sl = Math.hypot(sx, sy);
          if (sl < 1e-6) return { n: n1, k: 1 };
          const mn = [sx / sl, sy / sl];
          return { n: mn, k: Math.min(2.2, 1 / Math.max(0.3, mn[0] * n1[0] + mn[1] * n1[1])) };
        });
        // atkarpa nededama, jei už karnizo (išorėje) yra to paties ar kito stogo šlaitas, ne žemesnis už karnizą (sandūros su aukštesniu stogu) arba jei viduje stogo nėra
        const zAt = (f, x, y) => f.pl.a * x + f.pl.b * y + f.pl.c;
        const okSeg = nor.map((nr, i) => {
          const a = P[i], b = P[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, ze = Math.min(a[2], b[2]);
          if (!inRoof(run.roof, mx - nr[0] * 12, my - nr[1] * 12)) return false;
          return !faces.some((f) => G.inPoly([mx + nr[0] * 12, my + nr[1] * 12], f.xy) && zAt(f, mx + nr[0] * 12, my + nr[1] * 12) > ze - 60);
        });
        const pt = (i, pr, kk) => { const v = vn[i % n], s = pr.s * v.k; return V3(P[i % n][0] + v.n[0] * s, P[i % n][1] + v.n[1] * s, P[i % n][2] + pr.h); };
        for (let i = 0; i < ns; i++) {
          if (!okSeg[i]) continue;
          const j = (i + 1) % n, nrm = nor[i];
          for (let k = 0; k < NA; k++) {
            const wo = new T.Vector3(nrm[0] * (outer[k].c + outer[k + 1].c) / 2, (outer[k].sn + outer[k + 1].sn) / 2, nrm[1] * (outer[k].c + outer[k + 1].c) / 2);
            ctx.batch.poly(meta, metal, [pt(i, outer[k]), pt(j, outer[k]), pt(j, outer[k + 1]), pt(i, outer[k + 1])], wo);
            ctx.batch.poly(meta, metal, [pt(i, inner[k]), pt(j, inner[k]), pt(j, inner[k + 1]), pt(i, inner[k + 1])], wo.clone().negate());
          }
          segs.push({ a: P[i], b: P[j], n: nrm, u: dirs[i].u, roof: run.roof, meta });
          // latako kabliai (juostelės apie latako profilį kas ~60 cm)
          const nst = Math.floor(dirs[i].l / 60);
          for (let q = 0; q < nst; q++) {
            const tc = (q + 0.5) / nst, hw = 0.9 / dirs[i].l; // ±0,9 cm išilgai
            const lp = (pr, tt) => pt(i, pr).lerp(pt(j, pr), tt);
            for (let k = 0; k < NA; k++) {
              const wo = new T.Vector3(nrm[0] * (outer2[k].c + outer2[k + 1].c) / 2, (outer2[k].sn + outer2[k + 1].sn) / 2, nrm[1] * (outer2[k].c + outer2[k + 1].c) / 2);
              ctx.batch.poly(lodMeta(meta, 1), strapM, [lp(outer2[k], tc - hw), lp(outer2[k], tc + hw), lp(outer2[k + 1], tc + hw), lp(outer2[k + 1], tc - hw)], wo);
            }
          }
        }
        if (!closed) { // galų dangteliai
          [[0, -1], [n - 1, 1]].forEach(([i, sd]) => {
            if (!okSeg[i === 0 ? 0 : ns - 1]) return;
            const ud = dirs[i === 0 ? 0 : ns - 1].u, w = new T.Vector3(ud[0] * sd, 0, ud[1] * sd);
            ctx.batch.poly(meta, metal, outer.map((pr) => pt(i, pr)), w);
          });
        }
      }
    }
    // lietvamzdžiai: nuo latako angos – įstrižas atlenkimas prie sienos – statmenai žemyn iki žemės / žemesnio stogo
    const zg = zOf(p, 0) - 8;
    for (const q of g.points) {
      if (q.kind !== 'pipe' || q.legacy) continue;
      let best = null, bd = 1e9;
      segs.filter((s) => s.roof === q.roof).forEach((s) => {
        const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], L2 = dx * dx + dy * dy || 1;
        const t = Math.max(0, Math.min(1, ((q.x - s.a[0]) * dx + (q.y - s.a[1]) * dy) / L2));
        const d = Math.hypot(s.a[0] + dx * t - q.x, s.a[1] + dy * t - q.y);
        if (d < bd) { bd = d; best = { s, t }; }
      });
      if (!best || bd > 30) continue;
      const { s, t } = best, nrm = s.n, zE = s.a[2] + (s.b[2] - s.a[2]) * t;
      const ex0 = s.a[0] + (s.b[0] - s.a[0]) * t, ey0 = s.a[1] + (s.b[1] - s.a[1]) * t;
      const rec = recs[q.roof];
      // atstumas nuo karnizo iki sienos išorinio paviršiaus (pasvirimas į vidų, kol pasiekiamas aukšto kontūras + pusė sienos storio)
      const polys = N.levelPolys(p, rec.level);
      const near = (x, y) => polys.some((Pp) => G.inPoly([x, y], Pp) || Pp.some((v, i) => G.proj(v, Pp[(i + 1) % Pp.length], [x, y]).d <= e2 + 1));
      let dw = 0, ex = ex0, ey = ey0;
      const wallDist = (x, y) => { let d = 0; while (d < 200 && !near(x - nrm[0] * d, y - nrm[1] * d)) d += 5; return d; };
      dw = wallDist(ex, ey);
      if (dw >= 200) { // karnizo galas už sienos kampo (frontono iškyša) – lietvamzdis stumiamas atkarpa į vidų, kol atsiranda siena
        const mx = (s.a[0] + s.b[0]) / 2 - ex0, my = (s.a[1] + s.b[1]) / 2 - ey0, ml = Math.hypot(mx, my) || 1;
        for (let sh = 10; sh <= 160 && dw >= 200; sh += 10) { const x = ex0 + (mx / ml) * sh, y = ey0 + (my / ml) * sh, d2 = wallDist(x, y); if (d2 < 200) { ex = x; ey = y; dw = d2; } }
      }
      let sw = dw >= 200 ? GUT.s0 + R : -dw + GUT.pipeOff + GUT.pipeR;    // vamzdžio ašis nuo karnizo linijos (išorėn +)
      const pxy = (sOff) => [ex + nrm[0] * sOff, ey + nrm[1] * sOff];
      // S9 (kritikas): vamzdis neturi lįsti į sieną – žemesnių aukštų sienos / priestatai gali išsikišti toliau už viršutinio aukšto kontūrą: ašis stumiama išorėn, kol 3–4 cm laisvo tarpo iki bet kurio aukšto sienos
      const lowPolys = [];
      (p.levels || []).forEach((Lv) => { if (Lv.idx >= 0 && Lv.idx <= rec.level) N.levelPolys(p, Lv.idx).forEach((Pp) => lowPolys.push(Pp)); });
      const hitsWall = (x, y, pad) => lowPolys.some((Pp) => G.inPoly([x, y], Pp) || Pp.some((v, i) => G.proj(v, Pp[(i + 1) % Pp.length], [x, y]).d <= e2 + pad));
      if (dw < 200) for (let k = 0; k < 40 && hitsWall(...pxy(sw), GUT.pipeR + 3); k++) sw += 2;
      const [gx, gy] = pxy(GUT.s0 + R), [wx, wy] = pxy(sw);
      const zTop = zE - GUT.drop - R, zKnee = zTop - 12, zWall = zKnee - Math.max(0, (GUT.s0 + R - sw) * 0.7);
      // apačia: žemė arba žemesnio stogo paviršius po vamzdžiu
      let zb = zg;
      faces.forEach((f) => { if (f.id !== q.roof && G.inPoly([wx, wy], f.xy)) { const zz = f.pl.a * wx + f.pl.b * wy + f.pl.c; if (zz < zWall - 20 && zz > zb) zb = zz + 1; } });
      // kritika 13:30 (#2): vamzdis niekada ne patalpoje ir nekabo ore – virš žemesnio aukšto jo plano (terasa / plokščias stogas) baigiasi ant jo perdangos viršaus; po konsole (nieko žemiau) – po konsolės perdanga
      if (rec.level >= 1) {
        const inLow = (x, y, pad) => (p.levels || []).filter((Lv) => Lv.idx >= 0 && Lv.idx < rec.level).sort((a, c) => c.idx - a.idx).find((Lv) => N.levelPolys(p, Lv.idx).some((Pp) => G.inPoly([x, y], Pp) || Pp.some((v, i) => G.proj(v, Pp[(i + 1) % Pp.length], [x, y]).d <= e2 + pad)));
        const sup = inLow(wx, wy, GUT.pipeR + 3);
        if (sup && zb <= zg + 1) { const zt = zOf(p, sup.idx + 1) + 1; if (zt < zWall - 15) zb = Math.max(zb, zt); }
        else if (!sup && zb <= zg + 1 && !inLow(wx, wy, 60)) { const Lc = N.getLevel(p, rec.level) || {}, zu = zOf(p, rec.level) - (Lc.slab || 30) - 1; if (zu < zWall - 15) zb = Math.max(zb, zu); }
      }
      if (zb > zWall - 15) continue;
      const pr = M(GUT.pipeR), b = ctx.batch;
      pipeTube(b, recMeta(rec, top), metal, V3(gx, gy, zTop), V3(gx, gy, zKnee), pr);
      if (zWall < zKnee - 1) pipeTube(b, recMeta(rec, top), metal, V3(gx, gy, zKnee), V3(wx, wy, zWall), pr);
      pipeTube(b, recMeta(rec, top), metal, V3(wx, wy, zWall), V3(wx, wy, zb), pr);
      // lietvamzdžio apkabos kas ~1,2 m + latako išleidimo piltuvas ir apačios alkūnė
      const lm = lodMeta(recMeta(rec, top), 1), clampM = ovl(isoMetal('#2c2f33', { rough: 1.1, metal: 0.8 }), 3);
      for (let zc = zWall - 30; zc > zb + 25; zc -= 120) {
        pipeTube(b, lm, clampM, V3(wx, wy, zc + 1.5), V3(wx, wy, zc - 1.5), pr * 1.3);
        if (dw < 200) pipeTube(b, lm, clampM, V3(wx - nrm[0] * (GUT.pipeR + 3.2), wy - nrm[1] * (GUT.pipeR + 3.2), zc), V3(wx, wy, zc), pr * 0.4); // laikiklis nuo sienos iki apkabos
      }
      pipeTube(b, lm, clampM, V3(gx, gy, zTop + 1), V3(gx, gy, zTop - 4), pr * 1.55);
      if (zb < zg + 5) { const ox = nrm[0] * 5, oy = nrm[1] * 5; pipeTube(b, lm, metal, V3(wx, wy, zb + 8), V3(wx + ox, wy + oy, zb), pr); }
    }
  }
  const recMeta = (rec, top) => ({ stage: rec.level < 0 ? 'found' : 'roof', level: rec.level, part: rec.level < top ? 'exproof' : 'roof', baseY: M(rec.yb) });
  /* ---------- Saulės elektrinė (S5): N.Core.facade.solarModel(p) – moduliai ant šlaito plokštumos / 12° stovų ant plokščio stogo; 3D procedūrinis (rėmas + elementų tinklelis) ---------- */
  const SOLAR_TEX = new Map();
  function solarTex(v) {
    const k = v.id;
    if (SOLAR_TEX.has(k)) return SOLAR_TEX.get(k);
    const W = 128, H = 192, c = makeCanvas(W), x = c.getContext('2d');
    c.height = H;
    x.fillStyle = v.c; x.fillRect(0, 0, W, H);
    const col = new T.Color(v.c), light = '#' + col.clone().lerp(new T.Color('#ffffff'), 0.16).getHexString(), dark = '#' + col.clone().multiplyScalar(0.7).getHexString();
    const cw = W / 6, ch = H / 9;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) { x.fillStyle = (i + j * 3) % 5 === 0 ? dark : (i * 7 + j) % 4 === 0 ? light : v.c; x.globalAlpha = 0.5; x.fillRect(i * cw + 1.5, j * ch + 1.5, cw - 3, ch - 3); }
    x.globalAlpha = 1; x.strokeStyle = light; x.lineWidth = 1;
    for (let i = 0; i <= 6; i++) { x.beginPath(); x.moveTo(i * cw, 0); x.lineTo(i * cw, H); x.stroke(); }
    for (let j = 0; j <= 9; j++) { x.beginPath(); x.moveTo(0, j * ch); x.lineTo(W, j * ch); x.stroke(); }
    x.strokeStyle = v.f === v.c ? light : '#aab0b8'; x.globalAlpha = 0.55;
    for (let i = 0; i < 6; i++) for (const o of [0.33, 0.66]) { x.beginPath(); x.moveTo(i * cw + o * cw, 0); x.lineTo(i * cw + o * cw, H); x.stroke(); } // šynelės
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(1 / 1.13, 1 / 1.72);
    const m = new T.MeshStandardMaterial({ map: t, roughness: 0.22, metalness: 0.35, envMapIntensity: 1.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    m.userData.cached = true;
    SOLAR_TEX.set(k, m);
    return m;
  }
  /** S2 (kritikas): nuotekų stovo vėdinimo išvadai per stogą (sąmatos INZ-66) – Ø110 vamzdis ~45 cm virš šlaito su skardos apykakle; vieta – viršutinio aukšto stovas (N.Eng). */
  function buildRoofVents(ctx) {
    const p = ctx.p, Eng = N.Eng, RG = N.RoofGeo;
    if (!Eng || !Eng.view || !RG || !RG.surfaceAt || !RG.model) return;
    let d = null; try { d = Eng.view(p); } catch (e) { return; }
    const top = N.topLevel(p), st = ((d && d.plumb) || []).filter((q) => q.t === 'stack' && q.x != null && q.level === top), seen = [];
    if (!st.length) return;
    const m = RG.model(p), pipe = plain('#3b3e42', { roughness: 0.6 }), flash = plain('#2b2e33', { roughness: 0.5, metalness: 0.5 }), cap = plain('#2a2c30', { roughness: 0.7 }), b = ctx.batch;
    st.forEach((q) => {
      if (seen.some((s) => Math.hypot(s[0] - q.x, s[1] - q.y) < 30)) return; seen.push([q.x, q.y]);
      const z = RG.surfaceAt(m, q.x, q.y); if (z == null) return;
      const meta = { stage: 'roof', level: top, part: 'roof', baseY: 0, zone: 'vent' }, A = new T.Vector3(M(q.x), M(z - 3), M(q.y)), Bt = new T.Vector3(M(q.x), M(z + 45), M(q.y));
      pipeTube(b, meta, pipe, A, Bt, 0.055);
      pipeTube(b, meta, flash, new T.Vector3(M(q.x), M(z - 2), M(q.y)), new T.Vector3(M(q.x), M(z + 7), M(q.y)), 0.09); // skardos apykaklė (kojelė)
      pipeTube(b, meta, cap, new T.Vector3(M(q.x), M(z + 45), M(q.y)), new T.Vector3(M(q.x), M(z + 50), M(q.y)), 0.065); // gaubtelis
    });
  }
  function buildSolar(ctx) {
    const p = ctx.p, F = N.Core && N.Core.facade;
    if (!F || !F.solarModel) return;
    const S = F.solarModel(p); // S2 (kritikas): ir kai galia tik p.utilities.solar (šablonai, sąmata) – moduliai matomi ant stogo
    if (!S.on || !S.n) return;
    const FB = (N.IsoreFable || {}).solar, V = (FB && FB.variants.find((q) => q.id === S.variant)) || (FB ? FB.variants[0] : { id: 'fb', c: '#0E1116', f: '#0E1116' });
    const cellM = solarTex(V), frameM = plain(V.f, { roughness: 0.4, metalness: 0.7 }), back = plain('#1a1c1f', { roughness: 0.8 }), b = ctx.batch, top = N.topLevel(p);
    const off = V.inroof ? 0.8 : 5, H = 3.5, D = 2.4;
    for (const m of S.modules) {
      const meta = { stage: 'roof', level: m.level, part: m.level < top ? 'exproof' : 'roof', baseY: 0, zone: 'solar' };
      const nn = new T.Vector3(m.n[0], m.n[2], m.n[1]).normalize(), N3 = (q, k) => new T.Vector3(M(q[0]) + nn.x * M(k), M(q[2]) + nn.y * M(k), M(q[1]) + nn.z * M(k));
      const P = m.pts, up = (k) => P.map((q) => N3(q, k)), base = m.rack ? P.map((q) => new T.Vector3(M(q[0]), M(m.zb), M(q[1]))) : up(0.2);
      const lo = up(off), hi = up(off + H);
      b.poly(meta, frameM, hi, nn);
      // elementų plokštė – įtraukta nuo rėmo briaunų
      const e1 = [P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]], e3 = [P[3][0] - P[0][0], P[3][1] - P[0][1], P[3][2] - P[0][2]];
      const l1 = Math.hypot(...e1), l3 = Math.hypot(...e3), f1 = D / l1, f3 = D / l3;
      const inner = [[f1, f3], [1 - f1, f3], [1 - f1, 1 - f3], [f1, 1 - f3]].map(([a, c]) => N3([P[0][0] + e1[0] * a + e3[0] * c, P[0][1] + e1[1] * a + e3[1] * c, P[0][2] + e1[2] * a + e3[2] * c], off + H + 0.25));
      b.poly(meta, cellM, inner, nn, new T.Vector3(M(P[0][0]), M(P[0][2]), M(P[0][1])));
      for (let i = 0; i < 4; i++) { // šonai nuo stogo / stovo iki rėmo viršaus (ant stovų – tik šoniniai, apačia atvira)
        if (m.rack && (i === 0 || i === 2)) continue;
        const j = (i + 1) % 4, a = base[i], c = base[j], d = hi[j], e = hi[i];
        const mid = new T.Vector3().addVectors(a, c).multiplyScalar(0.5), cen = new T.Vector3().addVectors(base[0], base[2]).multiplyScalar(0.5);
        b.poly(lodMeta(meta, 1), !m.rack ? frameM : back, [a, c, d, e], new T.Vector3().subVectors(mid, cen).setY(0).normalize());
      }
    }
  }
  /* ---------- Įrenginiai ant fasado (S5): šilumos siurblio / kondicionieriaus lauko blokai, vaizdo kameros, sirena (N.Core.facade.equip; FABLE: silumos-siurblys, kondicionierius, apsauga-kameros) ---------- */
  function buildEquip(ctx) {
    const p = ctx.p, F = N.Core && N.Core.facade, list = F && F.equip ? F.equip.list(p) : [];
    if (!list.length) return;
    const EV = (N.IsoreFable || {}).equip, b = ctx.batch;
    const dark = plain('#15171a', { roughness: 0.7 }), steel = MATS.metal('#8b9096'), lens = plain('#0b0c0e', { roughness: 0.15, metalness: 0.3 }), red = plain('#c23a2b', { roughness: 0.4 });
    for (const q of list) {
      const v = (EV && EV.variants.find((x) => x.id === q.var)) || { c: '#F2F2EF' }, body = plain(v.c, { roughness: 0.5, metalness: 0.15 });
      const K = F.equip.kinds()[q.kind], [W, Dp, Hh] = K.size, u = q.u, n = q.n;
      let zg = zOf(p, q.level);
      if (q.ground) { try { const g = N.Terrain && N.Terrain.ground ? N.Terrain.ground(p, q.a[0] + n[0] * 30, q.a[1] + n[1] * 30) : -45; if (isFinite(g)) zg = g; } catch (e) { /* be reljefo */ } }
      const z0 = zg + (q.z || 0), meta = { stage: 'facade', level: q.level, part: 'facade', baseY: 0, zone: 'equip' }, mD = lodMeta(meta, 1, 'equip');
      const A = [q.a[0] - u[0] * W / 2, q.a[1] - u[1] * W / 2], gap = q.kind === 'heatpump' ? 12 : q.kind === 'ac' ? 8 : 0;
      const box = (m, s0, s1, h0, h1, y0, y1, mt) => b.obox(m, A, u, n, s0, s1, h0, h1, M(y0), M(y1), { pn: mt, nn: mt, end0: mt, end1: mt, top: mt, bot: mt });
      const fan = (cx, cz, r, h) => { // ventiliatoriaus grotelės: tamsus diskas + 3 žiedai + mentės
        const pt = (a, rr) => new T.Vector3(M(A[0] + u[0] * (cx + Math.cos(a) * rr) + n[0] * h), M(cz + Math.sin(a) * rr), M(A[1] + u[1] * (cx + Math.cos(a) * rr) + n[1] * h));
        const N3 = new T.Vector3(n[0], 0, n[1]), ring = (rr) => Array.from({ length: 20 }, (_, i) => pt((i / 20) * Math.PI * 2, rr));
        b.poly(mD, dark, ring(r), N3);
        for (const f of [0.35, 0.65, 0.92]) { const a = ring(r * f), c = ring(r * f * 0.94); for (let i = 0; i < 20; i++) { const j = (i + 1) % 20; b.poly(mD, steel, [a[i], a[j], c[j], c[i]], N3); } }
        for (let k = 0; k < 3; k++) { const a0 = (k / 3) * Math.PI * 2; b.poly(mD, steel, [pt(a0, 0), pt(a0 + 0.35, r * 0.9), pt(a0 + 0.55, r * 0.9), pt(a0 + 0.2, 0)], N3); }
      };
      if (q.kind === 'heatpump') {
        box(meta, 0, W, gap, gap + Dp, z0, z0 + Hh, body);
        box(mD, 6, 14, gap - 2, gap + Dp - 6, z0 - 2, z0 + 3, dark); box(mD, W - 14, W - 6, gap - 2, gap + Dp - 6, z0 - 2, z0 + 3, dark); // atramos
        fan(W * 0.36, z0 + Hh * 0.55, Hh * 0.36, gap + Dp + 0.3);
        for (let k = 0; k < 9; k++) box(mD, W * 0.76, W - 4, gap + Dp, gap + Dp + 0.6, z0 + 10 + k * 9, z0 + 12.5 + k * 9, dark); // grotelės
        box(mD, 3, 12, 0, gap, z0 + Hh * 0.2, z0 + Hh * 0.2 + 3, dark); box(mD, 3, 12, 0, gap, z0 + Hh * 0.2 + 6, z0 + Hh * 0.2 + 9, steel); // vamzdžiai į sieną
      } else if (q.kind === 'ac') {
        box(meta, 0, W, gap, gap + Dp, z0, z0 + Hh, body);
        box(mD, 6, 14, 0, gap, z0 + 6, z0 + 10, steel); box(mD, W - 14, W - 6, 0, gap, z0 + 6, z0 + 10, steel); box(mD, 6, 14, 0, gap, z0 + Hh - 14, z0 + Hh - 10, steel); box(mD, W - 14, W - 6, 0, gap, z0 + Hh - 14, z0 + Hh - 10, steel); // kronšteinai
        fan(W * 0.35, z0 + Hh * 0.5, Hh * 0.38, gap + Dp + 0.3);
        for (let k = 0; k < 7; k++) box(mD, W * 0.72, W - 3, gap + Dp, gap + Dp + 0.5, z0 + 6 + k * 6.5, z0 + 8 + k * 6.5, dark);
      } else if (q.kind === 'camera') {
        const cx = W / 2;
        box(mD, cx - 2.5, cx + 2.5, 0, 3, z0 - 2, z0 + 12, steel);                              // plokštė
        box(mD, cx - 1.5, cx + 1.5, 3, 12, z0 + 8, z0 + 11, steel);                             // kronšteinas
        const C = (h, y) => new T.Vector3(M(A[0] + u[0] * cx + n[0] * h), M(y), M(A[1] + u[1] * cx + n[1] * h));
        pipeTube(b, mD, body, C(8, z0 + 4), C(26, z0 + 4), M(4.2)); pipeTube(b, mD, lens, C(26, z0 + 4), C(26.6, z0 + 4), M(3.2)); // korpusas + objektyvas
        box(mD, cx - 4.6, cx + 4.6, 8, 27, z0 + 7.4, z0 + 9, body);                              // saulės gaubtas
      } else if (q.kind === 'siren') {
        box(meta, 0, W, 0, Dp, z0, z0 + Hh, body);
        box(mD, 3, W - 3, Dp, Dp + 3, z0 + 3, z0 + 9, dark); box(mD, 4, W - 4, Dp, Dp + 3.4, z0 + 11, z0 + Hh - 3, red);   // garsiakalbis + stroboskopas
      }
    }
  }
  /* ---------- Rinkinys architektūriniams priestatams (parts3d/isore-arch.js – atskiras failas, bendro scope neturi) ---------- */
  N.IsoreKit = N.IsoreKit || { hooks: [] };
  Object.assign(N.IsoreKit, { plain, matOf, MATS, zOf, roofSlab, pipeTube, ovl, lodMeta, M, G, T, regCover, roofBaseCm, LVL, makeCanvas, shade });
  /* ---------- Frontono langelis palėpei + baltos kampų lentos (X, kritikas 31; N.Core.facade.gableWindows / cornerBoards) ---------- */
  function buildGableWinAndBoards(ctx) {
    const p = ctx.p, F = N.Core && N.Core.facade, b = ctx.batch;
    if (!F) return;
    const white = matOf('fac-paint-white'), fr = plain((p.exterior || {}).frame || '#2f3338', { roughness: 0.45 }), gm = (lv) => ({ stage: 'roof', level: lv, part: 'roof', baseY: 0, shadow: false });
    for (const g of F.gableWindows ? F.gableWindows(p) : []) {
      const top = N.topLevel(p), meta = lodMeta({ stage: 'roof', level: top, part: 'roof', baseY: 0, zone: 'gablewin' }, 2, 'gablewin'), S = g.size, h2 = S / 2;
      const A = g.c, u = g.t, n = g.o, z = g.z, off = 1.6;
      const box = (s0, s1, h0, h1, y0, y1, mat) => b.obox(meta, [A[0] + n[0] * off, A[1] + n[1] * off], u, n, s0, s1, h0, h1, M(y0), M(y1), { pn: mat, nn: mat, end0: mat, end1: mat, top: mat, bot: mat });
      const t0 = 5;
      if (g.round) {
        const R = h2, N3 = new T.Vector3(n[0], 0, n[1]), P = (a, rr, hh) => new T.Vector3(M(A[0] + n[0] * (off + hh) + u[0] * Math.cos(a) * rr), M(z + Math.sin(a) * rr), M(A[1] + n[1] * (off + hh) + u[1] * Math.cos(a) * rr));
        const ring = (rr, hh) => Array.from({ length: 20 }, (_, i) => P((i / 20) * Math.PI * 2, rr, hh));
        b.poly(gm(top), MATS.glass(), ring(R - 4, 1.2), N3);
        const o1 = ring(R, 2.4), o2 = ring(R - 4, 2.4);
        for (let i = 0; i < 20; i++) { const j = (i + 1) % 20; b.poly(meta, white, [o1[i], o1[j], o2[j], o2[i]], N3); }
        const o3 = ring(R, 0), o4 = ring(R, 2.4);
        for (let i = 0; i < 20; i++) { const j = (i + 1) % 20; b.poly(meta, white, [o3[i], o3[j], o4[j], o4[i]], new T.Vector3(Math.cos(((i + 0.5) / 20) * Math.PI * 2) * u[0], 0, Math.cos(((i + 0.5) / 20) * Math.PI * 2) * u[1])); }
        box(-0.8, 0.8, 1, 2.6, z - R + 5, z + R - 5, fr); box(-R + 5, R - 5, 1, 2.6, z - 0.8, z + 0.8, fr);
      } else {
        const hw = (g.sw || S) / 2, hv = (g.sh || S) / 2;
        const w = new T.Vector3(n[0], 0, n[1]), Q = (a, hh, yy) => new T.Vector3(M(A[0] + n[0] * (off + hh) + u[0] * a), M(yy), M(A[1] + n[1] * (off + hh) + u[1] * a));
        b.poly(gm(top), MATS.glass(), [Q(-hw + t0, 1.2, z - hv + t0), Q(hw - t0, 1.2, z - hv + t0), Q(hw - t0, 1.2, z + hv - t0), Q(-hw + t0, 1.2, z + hv - t0)], w);
        box(-hw, hw, 0, 3, z + hv - t0, z + hv, white); box(-hw, hw, 0, 3, z - hv, z - hv + t0, white); box(-hw, -hw + t0, 0, 3, z - hv, z + hv, white); box(hw - t0, hw, 0, 3, z - hv, z + hv, white);
        box(-0.8, 0.8, 1, 2.8, z - hv + t0, z + hv - t0, fr); box(-hw + t0, hw - t0, 1, 2.8, z - 0.8, z + 0.8, fr);
        box(-hw - 3, hw + 3, 0, 5, z - hv - 4, z - hv - 1, white);       // palangė
      }
    }
    for (const c of F.cornerBoards ? F.cornerBoards(p) : []) {
      const meta = { stage: 'facade', level: c.li, part: 'facade', baseY: 0, zone: 'cornerboard' }, tb = 3.2, wd = 14, ee = ((p.settings && p.settings.extWall) || 40) / 2;
      // dvi lentos: viena ant pirmos sienos (išilgai u1, į išorę n1), kita ant antros; kampe persidengia
      const sh = (v) => [c.a[0] + v[0] * 0, c.a[1] + v[1] * 0];
      // FABLE-A (BAIGTA 10, shell/wall ↔ facade/facade): lentų viršus – 4 ir 6 mm virš sienos viršaus (buvo toje pačioje plokštumoje)
      b.obox(meta, [c.a[0] - c.n1[0] * (ee > 0 ? 0 : 0), c.a[1]], c.u1, c.n1, -2.6, wd, -1, 2.6, M(c.y0), M(c.y1) + 0.004, { pn: white, nn: white, end0: white, end1: white, top: white, bot: white });
      b.obox(meta, c.a, c.u2, c.n2, -2.6, wd, -1, 2.6, M(c.y0), M(c.y1) + 0.006, { pn: white, nn: white, end0: white, end1: white, top: white, bot: white });
    }
  }
  /* ---------- Dekoratyvinis karnizas (S1): p.exterior.cornice – pakopinis profilis po stogo karnizu aplink viršutinio aukšto sienas (N.Core.facade.corniceOf) ---------- */
  function buildCornice(ctx) {
    const p = ctx.p, F = N.Core && N.Core.facade;
    const C = F && F.corniceOf ? F.corniceOf(p) : null;
    if (!C || !C.m) return;
    const top = N.topLevel(p), Lt = LVL(p, top), yb = M(roofBaseCm(p, top, Lt)), e2 = ((p.settings && p.settings.extWall) || 40) / 2;
    const m = matOf(C.mat), meta = { stage: 'facade', level: top, part: 'facade', baseY: 0, zone: 'cornice' }, b = ctx.batch;
    const polys = N.levelPolys(p, top), inside = (q) => polys.some((pg) => G.inPoly(q, pg));
    // profilis: [išsikišimas cm, nuo aukščio dalis, iki aukščio dalis] (apačia → viršus)
    const prof = C.style === 'classic' ? [[0.45, 0, 0.3], [0.8, 0.3, 0.6], [1, 0.6, 1]] : [[1, 0, 1]];
    for (const loop of N.levelGeom(p, top).loops) {
      const n = loop.length;
      for (let i = 0; i < n; i++) {
        const a = loop[i], c = loop[(i + 1) % n], Lw = G.dist(a, c);
        if (Lw < 5) continue;
        const u = [(c[0] - a[0]) / Lw, (c[1] - a[1]) / Lw];
        let nn = [-u[1], u[0]];
        if (inside([a[0] + u[0] * Lw / 2 + nn[0] * (e2 + 8), a[1] + u[1] * Lw / 2 + nn[1] * (e2 + 8)])) nn = [-nn[0], -nn[1]];
        for (const [pj, f0, f1] of prof) {
          const y0 = yb - C.h / 100 * (1 - f0), y1 = yb - C.h / 100 * (1 - f1) - (f1 === 1 ? 0.002 : 0);
          b.obox(meta, a, u, nn, -e2 + 0.6, Lw + e2 - 0.6, e2 - 1, e2 + C.proj * pj, y0, y1, { pn: m, end0: m, end1: m, top: m, bot: m });
        }
      }
    }
  }
  /* ---------- Pašto dėžutė prie įėjimo (S1): p.exterior.mailbox = true – plieninė dėžutė ant sienos šalia lauko durų (be kainos – kaip katalogo „Pašto dėžutė“) ---------- */
  function buildMailbox(ctx) {
    const p = ctx.p;
    if (!(p.exterior && p.exterior.mailbox)) return;
    const g0 = N.levelGeom(p, 0), at = g0.openings.find((a) => a.wall && a.wall.ext && a.o.kind === 'door' && N.DOOR_TYPES && N.DOOR_TYPES[a.o.cat || a.o.type] && N.DOOR_TYPES[a.o.cat || a.o.type].ext);
    if (!at) return;
    const w = at.wall, Lw = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], polys = N.levelPolys(p, 0);
    let nn = [-u[1], u[0]];
    const c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along], t = w.t || 40;
    if (polys.some((pg) => G.inPoly([c[0] + nn[0] * (t / 2 + 20), c[1] + nn[1] * (t / 2 + 20)], pg))) nn = [-nn[0], -nn[1]];
    const free = (s) => s - 25 > 0 && s + 25 < Lw && !g0.openings.some((q) => q !== at && q.wall === w && Math.abs(q.along - s) < q.o.w / 2 + 40);
    const sR = at.along + at.o.w / 2 + 38, sL = at.along - at.o.w / 2 - 38;
    const s = free(sR) ? sR : free(sL) ? sL : null;
    if (s == null) return;
    const A = [w.a[0] + u[0] * s + nn[0] * (t / 2 - 1), w.a[1] + u[1] * s + nn[1] * (t / 2 - 1)], z0 = zOf(p, 0);
    const m = plain('#2f3338', { metalness: 0.5, roughness: 0.4 }), sl = plain('#0d0e10', { roughness: 0.9 }), meta = { stage: 'facade', level: 0, part: 'facade', baseY: 0, zone: 'mailbox' };
    ctx.batch.obox(meta, A, u, nn, -17, 17, 0, 12, M(z0 + 108), M(z0 + 138), { pn: m, end0: m, end1: m, top: m, bot: m });
    ctx.batch.obox(meta, A, u, nn, -11, 11, 11.9, 12.3, M(z0 + 128), M(z0 + 130), { pn: sl });   // laiškų anga
  }
  /* ---------- Sniego užtvaros (S2): p.exterior.snowGuards – juosta virš įėjimo / garažo vartų ant karnizo (N.Core.facade.snowGuards: eave linija, ilgis) ---------- */
  function buildSnowGuards(ctx) {
    const p = ctx.p, F = N.Core && N.Core.facade;
    if (!F || !F.snowGuards || !N.RoofGeo || !N.RoofGeo.surfaceAt) return;
    const sgd = F.snowGuards(p);
    if (!sgd || !sgd.on) return;
    const b = ctx.batch, mR = N.RoofGeo.model(p), top = N.topLevel(p);
    const m = plain('#2f3338', { metalness: 0.5, roughness: 0.45 });
    for (const g of sgd.list) {
      if (!g.guard || !g.line) continue;
      const a = g.line.a, e = g.line.b, dx = e[0] - a[0], dy = e[1] - a[1], L = Math.hypot(dx, dy);
      if (L < 30) continue;
      const u = [dx / L, dy / L];
      let n = [-u[1], u[0]];
      // į stogo pusę (žemyn nuo karnizo aukštyn šlaitu): kryptis, kurioje paviršius aukštėja
      const zAt = (s, h) => N.RoofGeo.surfaceAt(mR, a[0] + u[0] * s + n[0] * h, a[1] + u[1] * s + n[1] * h);
      const sc = (g.c[0] - a[0]) * u[0] + (g.c[1] - a[1]) * u[1];
      const z1 = zAt(sc, 35), z2 = zAt(sc, -35);
      if (z1 == null && z2 == null) continue;
      if ((z2 != null ? z2 : -1e9) > (z1 != null ? z1 : -1e9)) n = [-n[0], -n[1]];
      const h = 35, s0 = Math.max(0, sc - g.len * 50), s1 = Math.min(L, sc + g.len * 50);
      const zr = zAt((s0 + s1) / 2, h);
      if (zr == null || s1 - s0 < 40) continue;
      const A = [a[0] + n[0] * h, a[1] + n[1] * h], mt = { stage: 'roof', level: top, part: 'roof', baseY: 0, lod: 1, zone: 'snow' };
      const M5 = { pn: m, nn: m, end0: m, end1: m, top: m, bot: m };
      b.obox(mt, A, u, n, s0, s1, -1.1, 1.1, M(zr + 6.5), M(zr + 8.7), M5);                     // vamzdis
      for (let s = s0 + 5; s <= s1 - 4; s += Math.max(30, Math.min(60, (s1 - s0) / 3))) b.obox(mt, A, u, n, s - 1.5, s + 1.5, -1.5, 1.5, M(zr), M(zr + 8.7), M5); // laikikliai
    }
  }
  /* ---------- Kaminai: p.roof.chimneys = [{id, x, y, w, d, kind: 'brick'|'steel'|'vent', mat?, top?}] (cm; viršaus aukštis – N.RoofGeo.chimneyTop) ---------- */
  function buildChimneys(ctx) {
    const p = ctx.p, list = (p.roof && p.roof.chimneys) || [];
    if (!list.length || !N.RoofGeo || !N.RoofGeo.chimneyTop) return;
    const b = ctx.batch, mR = N.RoofGeo.model(p), main = mR.roofs.find((r) => r.id === 'main') || mR.roofs[0];
    if (!main) return;
    const metal = plain('#7a7e84', { metalness: 0.55, roughness: 0.4 }), cap = plain('#9c9c97', { roughness: 0.85 }), pot = plain('#8c4b35', { roughness: 0.8 });
    const dark = plain('#2a2c2f', { roughness: 0.9 });
    for (const c of list) {
      const w = c.w || 51, d = c.d || w, kind = c.kind || 'brick';
      const t = N.RoofGeo.chimneyTop(p, c.x, c.y);
      if (!t) continue;
      const zTop = c.top != null ? c.top : t.top;
      const cs = [[c.x - w / 2, c.y - d / 2], [c.x + w / 2, c.y - d / 2], [c.x + w / 2, c.y + d / 2], [c.x - w / 2, c.y + d / 2]];
      const zs = cs.map((q) => N.RoofGeo.surfaceAt(mR, q[0], q[1])).filter((v) => v != null).concat([t.z0]);
      const zLo = Math.min.apply(null, zs) - 25, zHi = Math.max.apply(null, zs);
      const meta = { stage: 'roof', level: main.level, part: main.level < N.topLevel(p) ? 'exproof' : 'roof', baseY: M(main.yb) };
      const A = [c.x - w / 2, c.y - d / 2], u = [1, 0], n = [0, 1];
      if (kind === 'steel-sq') { // nerūdijančio plieno kvadratinis: dvisienė dėžė su lietaus gaubtu (stogelis) ir apskarda
        const ss = plain('#c9ccd0', { metalness: 0.85, roughness: 0.28 }), sx = { pn: ss, nn: ss, end0: ss, end1: ss, top: ss };
        b.obox(meta, A, u, n, 0, w, 0, d, M(zLo), M(zTop), sx);
        b.obox(meta, A, u, n, -3, w + 3, -3, d + 3, M(zHi - 2), M(zHi + 10), sx);
        b.obox(meta, A, u, n, -4, w + 4, -4, d + 4, M(zTop), M(zTop + 3), { pn: ss, nn: ss, end0: ss, end1: ss, top: ss, bot: ss });
        for (const [x0, x1] of [[2, w * 0.3], [w * 0.7, w - 2]]) b.obox(meta, A, u, n, x0, x1, 2, d - 2, M(zTop - 8), M(zTop), { pn: ss, nn: ss, end0: ss, end1: ss, top: ss });
        continue;
      }
      if (kind === 'steel' || kind === 'steel-black') {
        const r = M(w / 2), C = (z) => new T.Vector3(M(c.x), M(z), M(c.y)), mt = kind === 'steel-black' ? plain('#1d1f22', { metalness: 0.5, roughness: 0.5 }) : metal;
        pipeTube(b, meta, mt, C(zLo), C(zTop), r);
        pipeTube(b, meta, mt, C(zTop), C(zTop + 8), r * 1.25);
        pipeTube(b, meta, mt, C(zHi - 2), C(zHi + 14), r * 1.35);
        continue;
      }
      const sm = kind === 'vent' ? plain('#d8d8d4', { roughness: 0.8 }) : matOf(c.mat || (kind === 'clinker' ? 'fac-brick-red' : kind === 'stone' ? 'fac-stone' : 'fac-plaster-white'));
      const shaft = { pn: sm, nn: sm, end0: sm, end1: sm };
      b.obox(meta, A, u, n, 0, w, 0, d, M(zLo), M(zTop), shaft);
      b.obox(meta, A, u, n, -3, w + 3, -3, d + 3, M(zHi - 2), M(zHi + 9), { pn: metal, nn: metal, end0: metal, end1: metal, top: metal }); // apskarda prie stogo
      if (kind === 'vent') { b.obox(meta, A, u, n, -4, w + 4, -4, d + 4, M(zTop - 2), M(zTop + 4), { pn: cap, nn: cap, end0: cap, end1: cap, top: cap }); continue; }
      b.obox(meta, A, u, n, -5, w + 5, -5, d + 5, M(zTop - 3), M(zTop + 5), { pn: cap, nn: cap, end0: cap, end1: cap, top: cap, bot: cap }); // viršutinė plokštė
      const C = (z) => new T.Vector3(M(c.x), M(z), M(c.y));
      pipeTube(b, meta, pot, C(zTop + 5), C(zTop + 32), M(Math.min(w, d) * 0.22));
      pipeTube(b, meta, dark, C(zTop + 32), C(zTop + 33), M(Math.min(w, d) * 0.17));
    }
  }
  /* ---------- FABLE „Viskas namuose“ – ant namo (S5): katalogo id ir variantai (docs/VISKAS-NAMUOSE.md, darbas/fable); 3D procedūrinis, kainas daro KAINOS ---------- */
  N.IsoreFable = N.IsoreFable || {
    garage: { fable: 'garazo-vartai', variants: [
      { id: 'antracitas', n: 'Antracitas', c: '#3A3D41' }, { id: 'balti', n: 'Balti', c: '#F2F2EF' }, { id: 'sidabriniai', n: 'Sidabriniai', c: '#B9BDC2' },
      { id: 'auksinis-azuolas', n: 'Auksinis ąžuolas', c: '#B07A3F', wood: 1 }, { id: 'riesutas', n: 'Riešutas', c: '#5F3F28', wood: 1 }, { id: 'juodi', n: 'Juodi', c: '#1C1D1F' }] },
    solar: { fable: 'saules-elektrine', kWPerModule: 0.45, module: [172, 113, 3.5], variants: [
      { id: 'full-black', n: 'Juodi moduliai (full black)', c: '#0E1116', f: '#0E1116' }, { id: 'juodi-sidabro-remas', n: 'Juodi, sidabro rėmas', c: '#10151C', f: '#B9BDC2' },
      { id: 'melyni', n: 'Mėlyni polikristaliniai', c: '#1E3F7A', f: '#B9BDC2' }, { id: 'stiklas-stiklas', n: 'Stiklas–stiklas (dvipusiai)', c: '#151B24', f: '#2A2D31' },
      { id: 'integruoti', n: 'Integruoti į stogą', c: '#17191C', f: '#17191C', inroof: 1 }, { id: 'terakota', n: 'Terakotos spalvos', c: '#8E4A32', f: '#8E4A32' }] },
    equip: { heatpump: { fable: 'silumos-siurblys', size: [110, 45, 100] }, ac: { fable: 'kondicionierius', size: [85, 20, 30] }, camera: { fable: 'apsauga-kameros', size: [10, 25, 10] }, siren: { fable: 'apsauga-kameros', size: [28, 10, 20] },
      variants: [{ id: 'balta', n: 'Balta', c: '#F2F2EF' }, { id: 'juoda', n: 'Juoda', c: '#1C1D1F' }, { id: 'antracitas', n: 'Antracitas', c: '#3A3D41' }, { id: 'sidabrine', n: 'Sidabrinė', c: '#B9BDC2' }, { id: 'grafitas', n: 'Grafitas', c: '#55595E' }, { id: 'smelio', n: 'Smėlio', c: '#CDBFA6' }] },
  };
  /* ---------- Garažo vartai (X / Išorė): segmentiniai vartai su rievėmis, sandarikliais, kreiptuvais ir antbriauniu; kviečiama iš b-build.js buildDoor (style 'garage').
     o.gpanel: 'ribbed' (numatytoji, M rievės) | 'flat' | 'cassette' | 'lribbed'; o.gwin: 0 | 1 (stiklo juosta antroje nuo viršaus plokštėje) */
  function isoGarageDoor(grp, o, D, col, zc) {
    const w = D.w, h = D.h, z = zc;
    const gm = o.gwood || o.type === 'garage-wood' || o.type === 'garage-swing' && o.gwood ? MATS.wood(o.type === 'garage-wood' && !o.gwood ? '#a9783f' : col) : plain(col, { roughness: 0.55, metalness: 0.15 }), gd = plain(new T.Color(col).multiplyScalar(0.55).getStyle(), { roughness: 0.6 }); // o.gwood – medžio imitacija (FABLE: Auksinis ąžuolas, Riešutas)
    const dark = plain('#26282b', { roughness: 0.6 }), seal = plain('#111214', { roughness: 0.95 });
    const bx = (mat, x0, y0, z0, x1, y1, z1) => { const m = new T.Mesh(new T.BoxGeometry(Math.max(1e-3, x1 - x0), Math.max(1e-3, y1 - y0), Math.max(1e-3, z1 - z0)), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); grp.add(m); return m; };
    const ty = o.type || 'garage', gwinN = ty === 'garage-win' ? 2 : o.gwin;
    if (ty === 'garage-roller') { // ritininiai vartai: horizontalios aliuminio lamelės, ritinio dėžė virš angos, šoniniai kreiptuvai
      const nl = Math.max(8, Math.round(h / 0.058)), sl = h / nl;
      for (let i = 0; i < nl; i++) { bx(gm, -w / 2 + 0.03, i * sl, z - 0.012, w / 2 - 0.03, (i + 1) * sl - 0.004, z + 0.012); if (i % 7 === 3) bx(MATS.glass(), -w / 2 + 0.2, i * sl + 0.012, z + 0.011, -w / 2 + 0.22, (i + 1) * sl - 0.012, z + 0.013); }
      bx(gd, -w / 2 - 0.06, 0, z - 0.06, -w / 2 + 0.03, h + 0.26, z + 0.06); bx(gd, w / 2 - 0.03, 0, z - 0.06, w / 2 + 0.06, h + 0.26, z + 0.06);
      bx(gd, -w / 2 - 0.06, h, z - 0.2, w / 2 + 0.06, h + 0.27, z + 0.08);                   // ritinio dėžė
      bx(seal, -w / 2 + 0.03, 0, z - 0.02, w / 2 - 0.03, 0.03, z + 0.02);
      bx(MATS.chrome(), -0.05, 0.2, z + 0.013, 0.05, 0.215, z + 0.026);
      return true;
    }
    if (ty === 'garage-swing') { // dvivėriai varstomi: dvi lentų (arba plokščių) varčios, vyriai, kvadratinės rankenos
      const fw = 0.07, lw = (w - 0.06) / 2, nb = Math.max(4, Math.round(lw / 0.12)), bw = (lw - 2 * fw) / nb;
      for (let k = 0; k < 2; k++) {
        const x0 = -w / 2 + 0.03 + k * lw, x1 = x0 + lw;
        bx(gd, x0, 0.02, z - 0.03, x1, 0.02 + fw, z + 0.03); bx(gd, x0, h - fw, z - 0.03, x1, h, z + 0.03); bx(gd, x0, 0.02, z - 0.03, x0 + fw, h, z + 0.03); bx(gd, x1 - fw, 0.02, z - 0.03, x1, h, z + 0.03);
        for (let i = 0; i < nb; i++) bx(gm, x0 + fw + i * bw + 0.004, 0.02 + fw, z - 0.012, x0 + fw + (i + 1) * bw - 0.004, h - fw, z + 0.016);
        bx(gd, x0 + fw, 0.02 + fw + (h - 2 * fw) * 0.45, z + 0.014, x1 - fw, 0.02 + fw + (h - 2 * fw) * 0.45 + 0.05, z + 0.024); // skersinė
        for (const yy of [0.35, h - 0.35]) bx(MATS.metal('#2b2d30'), k ? x1 - 0.02 : x0 - 0.0, yy, z + 0.03, k ? x1 + 0.0 : x0 + 0.02, yy + 0.12, z + 0.045); // vyriai
      }
      bx(dark, -w / 2 - 0.04, 0, z - 0.05, -w / 2 + 0.03, h + 0.06, z + 0.05); bx(dark, w / 2 - 0.03, 0, z - 0.05, w / 2 + 0.04, h + 0.06, z + 0.05); bx(dark, -w / 2 - 0.04, h, z - 0.05, w / 2 + 0.04, h + 0.06, z + 0.05);
      bx(MATS.chrome(), -0.1, 0.95, z + 0.03, -0.07, 1.15, z + 0.045); bx(MATS.chrome(), 0.07, 0.95, z + 0.03, 0.1, 1.15, z + 0.045);
      return true;
    }
    const style = o.gpanel || (ty === 'garage-wood' ? 'lribbed' : 'ribbed'), n = Math.max(3, Math.round((h - 0.1) / 0.5)), hp = (h - 0.022) / n, y00 = 0.02, tk = 0.042; // S27: viršutinė plokštė siekia angos viršų (anksčiau ~11 cm plyšys su dangumi)
    for (let i = 0; i < n; i++) {
      const y0 = y00 + hp * i, y1 = y00 + hp * (i + 1) - 0.008;
      if (gwinN === 2 && i === n - 1) { // langeliai: viršutinėje plokštėje – atskiri stikliniai langeliai su rėmeliais
        bx(gm, -w / 2 + 0.03, y0, z - tk / 2, w / 2 - 0.03, y0 + 0.07, z + tk / 2); bx(gm, -w / 2 + 0.03, y1 - 0.07, z - tk / 2, w / 2 - 0.03, y1, z + tk / 2);
        const nw = Math.max(3, Math.round(w / 0.55)), gw = (w - 0.06) / nw;
        for (let k = 0; k <= nw; k++) bx(gm, -w / 2 + 0.03 + k * gw - 0.035, y0 + 0.07, z - tk / 2, -w / 2 + 0.03 + k * gw + 0.035, y1 - 0.07, z + tk / 2);
        for (let k = 0; k < nw; k++) { const gl = bx(MATS.glass(), -w / 2 + 0.03 + k * gw + 0.035, y0 + 0.07, z - 0.006, -w / 2 + 0.03 + (k + 1) * gw - 0.035, y1 - 0.07, z + 0.006); gl.castShadow = false; }
        continue;
      }
      if (o.gwin === 1 && i === n - 2) {
        // stiklo juosta: rėmas + 4 stiklai
        bx(gm, -w / 2 + 0.03, y0, z - tk / 2, w / 2 - 0.03, y0 + 0.05, z + tk / 2);
        bx(gm, -w / 2 + 0.03, y1 - 0.05, z - tk / 2, w / 2 - 0.03, y1, z + tk / 2);
        const nw = Math.max(2, Math.round(w / 0.62)), gw = (w - 0.06) / nw;
        for (let k = 0; k <= nw; k++) bx(gm, -w / 2 + 0.03 + k * gw - 0.02, y0, z - tk / 2, -w / 2 + 0.03 + k * gw + 0.02, y1, z + tk / 2);
        for (let k = 0; k < nw; k++) { const gl = bx(MATS.glass(), -w / 2 + 0.03 + k * gw + 0.02, y0 + 0.05, z - 0.006, -w / 2 + 0.03 + (k + 1) * gw - 0.02, y1 - 0.05, z + 0.006); gl.castShadow = false; }
        continue;
      }
      bx(gm, -w / 2 + 0.03, y0, z - tk / 2, w / 2 - 0.03, y1, z + tk / 2);
      const gz = z + tk / 2;
      if (style === 'ribbed') { bx(gd, -w / 2 + 0.03, y0 + (y1 - y0) * 0.33, gz, w / 2 - 0.03, y0 + (y1 - y0) * 0.33 + 0.01, gz + 0.003); bx(gd, -w / 2 + 0.03, y0 + (y1 - y0) * 0.66, gz, w / 2 - 0.03, y0 + (y1 - y0) * 0.66 + 0.01, gz + 0.003); }
      else if (style === 'lribbed') bx(gd, -w / 2 + 0.03, y0 + (y1 - y0) * 0.5, gz, w / 2 - 0.03, y0 + (y1 - y0) * 0.5 + 0.012, gz + 0.003);
      else if (style === 'cassette') {
        const nc = Math.max(2, Math.round(w / 0.62)), cw = (w - 0.06) / nc;
        for (let k = 0; k < nc; k++) { const x0 = -w / 2 + 0.03 + k * cw + 0.06, x1 = -w / 2 + 0.03 + (k + 1) * cw - 0.06; bx(gd, x0, y0 + 0.05, gz, x1, y0 + 0.058, gz + 0.003); bx(gd, x0, y1 - 0.058, gz, x1, y1 - 0.05, gz + 0.003); bx(gd, x0, y0 + 0.05, gz, x0 + 0.008, y1 - 0.05, gz + 0.003); bx(gd, x1 - 0.008, y0 + 0.05, gz, x1, y1 - 0.05, gz + 0.003); }
      }
      bx(seal, -w / 2 + 0.03, y1, z - tk / 2, w / 2 - 0.03, y1 + 0.008, z + tk / 2 - 0.004); // siūlė tarp plokščių
    }
    bx(seal, -w / 2 + 0.03, 0, z - tk / 2, w / 2 - 0.03, 0.02, z + tk / 2);                       // apatinis sandariklis
    bx(dark, -w / 2 - 0.05, 0, z - 0.05, -w / 2 + 0.03, h + 0.1, z + 0.05);                        // kreiptuvai
    bx(dark, w / 2 - 0.03, 0, z - 0.05, w / 2 + 0.05, h + 0.1, z + 0.05);
    bx(dark, -w / 2 - 0.05, h, z - 0.06, w / 2 + 0.05, h + 0.1, z + 0.06);                          // antbriaunis (sandarinimas viršuje)
    const hm = MATS.chrome();
    bx(hm, -0.06, 0.95, z + tk / 2, 0.06, 0.99, z + tk / 2 + 0.012);                                // rankenėlė
    return true;
  }
  /* ---------- Priestatai: balkonas, veranda, stogelis, carport, pavėsinė (p.exterior.attach, core/facade.js attach) ---------- */
  function buildAttach(ctx) {
    const p = ctx.p, list = (p.exterior && p.exterior.attach) || [];
    if (!list.length || !(N.Core && N.Core.facade && N.Core.facade.attach)) return;
    const b = ctx.batch, ATT = N.Core.facade.attach.kinds();
    const timber = plain('#8a6a46', { roughness: 0.75 }), steel = MATS.metal('#2f3338'), conc = plain('#b9b7b1', { roughness: 0.9 });
    const deckM = matOf('out-deck-grey'), under = matOf('roof-under'), fascia = plain('#3a3d41', { roughness: 0.6 });
    const cov = N.MAT[(p.roof || {}).cover] && !N.MAT[p.roof.cover].flat ? N.MAT[p.roof.cover] : N.MAT['roof-seam-graphite'] || N.MAT['roof-concrete-graphite'];
    const coverM = matOf(cov.id); regCover(coverM, cov);
    const facM = matOf(p.exterior.facade);
    for (const a of list) {
      const K = ATT[a.kind];
      if (!K) continue;
      const z0 = zOf(p, a.level), A = a.a, u = a.u, n = a.n, w = a.w, d = a.d, H = a.h || K.h || 250;
      const meta = { stage: 'roof', level: a.level, part: 'exproof', baseY: M(z0) };
      const V = (s, h, z) => new T.Vector3(M(A[0] + u[0] * s + n[0] * h), M(z), M(A[1] + u[1] * s + n[1] * h));
      const box = (s0, s1, h0, h1, za, zb, mat, top) => b.obox(meta, A, u, n, s0, s1, h0, h1, M(za), M(zb), { pn: mat, nn: mat, end0: mat, end1: mat, top: top || mat, bot: mat });
      const rail = (a.rail || (p.exterior || {}).railing) ? null : null;
      const panels = (hRail) => {
        const g = (aa, uu, nn, s1, h) => ctx.glassPanels.push({ a: aa, u: uu, nn, s0: 0, s1, h, y0: M(z0 + 3), y1: M(z0 + hRail), level: a.level, part: 'exproof', stage: 'roof' });
        g(A, u, n, w, d - 3);
        g(A, n, u, d, 3);
        g([A[0] + u[0] * w, A[1] + u[1] * w], n, u, d, -3);
      };
      const posts = (s0, cnt, sz, mat) => { for (let i = 0; i < cnt; i++) { const s = cnt === 1 ? w / 2 : s0 + (i * (w - 2 * s0)) / (cnt - 1); box(s - sz, s + sz, d - 2 * sz, d, z0 - 2, z0 + H, mat); } };
      const slope = (zw, ze, hOut) => [V(-20, 0, zw), V(w + 20, 0, zw), V(w + 20, d + hOut, ze), V(-20, d + hOut, ze)];
      if (a.kind === 'balcony') {
        box(0, w, 0, d, z0 - 22, z0 - 4, facM, deckM);
        box(0, w, 0, d, z0 - 4, z0, deckM);
        panels(105);
        if (a.raised || a.level < 1) {
          // balkonas 1 aukšte virš šlaito: plieniniai stulpai nuo reljefo iki plokštės apačios ir išilginė sija
          const np = Math.max(2, Math.ceil(w / 250) + 1), steelP = plain('#3a3d41', { metalness: 0.5, roughness: 0.5 });
          for (let i = 0; i < np; i++) {
            const s = np === 1 ? w / 2 : 8 + (i * (w - 16)) / (np - 1), gx = A[0] + u[0] * s + n[0] * (d - 8), gy = A[1] + u[1] * s + n[1] * (d - 8);
            let zg = -45; try { const v = N.Terrain && N.Terrain.ground ? N.Terrain.ground(p, gx, gy) : -45; if (isFinite(v)) zg = v; } catch (e) { /* be reljefo */ }
            box(s - 6, s + 6, d - 14, d - 2, Math.min(zg, z0 - 30), z0 - 22, steelP);
          }
          box(0, w, d - 14, d - 2, z0 - 34, z0 - 22, steelP);
        }
      } else if (a.kind === 'veranda' || a.kind === 'canopy') {
        const tan = Math.tan((8 * Math.PI) / 180), zw = z0 + H + d * tan, ze = z0 + H - 25 * tan;
        if (a.kind === 'veranda') { box(0, w, 0, d, z0 - 14, z0 - 4, conc, deckM); box(0, w, 0, d, z0 - 4, z0, deckM); posts(8, Math.max(2, Math.ceil(w / 250) + 1), 5, timber); }
        else { box(w * 0.02, w * 0.02 + 6, d - 8, d - 2, z0 + 20, z0 + H, steel); box(w * 0.98 - 6, w * 0.98, d - 8, d - 2, z0 + 20, z0 + H, steel); }
        if (a.style === 'glass') {
          const q = slope(zw, ze, 25), gm = { stage: 'roof', level: a.level, part: 'exproof', baseY: M(z0), shadow: false };
          b.poly(gm, MATS.glass(), q, new T.Vector3(0, 1, 0));
          b.poly(gm, MATS.glass(), q.slice().reverse(), new T.Vector3(0, -1, 0));
          box(-20, w + 20, d + 20, d + 25, z0 + H - 25 * tan - 4, z0 + H - 25 * tan + 1, steel);
          box(-20, -16, 0, d + 25, z0 + H - 25 * tan * (0) - 2, z0 + H + d * tan, steel);
          box(w + 16, w + 20, 0, d + 25, z0 + H - 2, z0 + H + d * tan, steel);
        } else roofSlab(b, meta, slope(zw, ze, 25), 0.12, coverM, under, fascia);
      } else if (a.kind === 'carport') {
        const tan = Math.tan((3 * Math.PI) / 180);
        [[0, 0], [w - 12, 0], [0, d - 12], [w - 12, d - 12]].forEach(([s, h]) => box(s, s + 12, h, h + 12, z0, z0 + H, steel));
        box(-10, w + 10, 0, 12, z0 + H - 22, z0 + H, timber); box(-10, w + 10, d - 12, d, z0 + H - 22, z0 + H, timber);
        const zw = z0 + H + 8, ze = zw - d * tan;
        roofSlab(b, meta, [V(-25, -25, zw + 25 * tan), V(w + 25, -25, zw + 25 * tan), V(w + 25, d + 25, ze - 25 * tan), V(-25, d + 25, ze - 25 * tan)], 0.1, coverM, under, fascia);
      } else if (a.kind === 'pergola') {
        [[0, 0], [w - 12, 0], [0, d - 12], [w - 12, d - 12]].forEach(([s, h]) => box(s, s + 12, h, h + 12, z0, z0 + H, timber));
        box(-10, w + 10, -2, 10, z0 + H, z0 + H + 16, timber); box(-10, w + 10, d - 10, d + 2, z0 + H, z0 + H + 16, timber);
        for (let s = 0; s <= w; s += 25) box(s - 3, s + 3, -10, d + 10, z0 + H + 16, z0 + H + 22, timber);
      }
    }
  }
  /* ---------- Langų apvadai (p.exterior.winTrim, core/facade.js extOpenings) ---------- */
  function buildTrims(ctx) {
    const p = ctx.p, T0 = N.Core && N.Core.facade && N.Core.facade.trimOf ? N.Core.facade.trimOf(p) : (p.exterior || {}).winTrim;
    if (!T0 || !T0.style || T0.style === 'none' || !(N.Core && N.Core.facade && N.Core.facade.extOpenings)) return;
    const tw = T0.w || 12, m = matOf(T0.mat || 'fac-paint-white'), b = ctx.batch, proj = 2.1; // z-fighting: kampinės lentos išorė 2,6 cm – apvadas 5 mm giliau
    for (const x of N.Core.facade.extOpenings(p)) {
      const o = x.o;
      if (o.kind !== 'window') continue;
      const z0 = zOf(p, x.li), A = [x.c[0] + x.n[0] * x.t / 2, x.c[1] + x.n[1] * x.t / 2], hw = o.w / 2, y0 = z0 + (o.sill || 0), y1 = y0 + o.h;
      const meta = lodMeta({ stage: 'facade', level: x.li, part: 'facade', baseY: M(z0) }, 2, 'trim');
      const bx = (s0, s1, ya, yb) => b.obox(meta, A, x.u, x.n, s0, s1, 0, proj, M(ya), M(yb), { pn: m, nn: m, end0: m, end1: m, top: m, bot: m });
      // K13: kai langas kerta šlaitą (frontonas, mansarda) – apvadas apkerpamas pagal stogą (nekyšo virš jo)
      const RGm = N.RoofGeo && N.RoofGeo.surfaceAt ? N.RoofGeo.model(p) : null, zr = (sOff) => { if (!RGm) return null; const q = [x.c[0] + x.u[0] * sOff - x.n[0] * 30, x.c[1] + x.u[1] * sOff - x.n[1] * 30]; return N.RoofGeo.surfaceAt(RGm, q[0], q[1]); };
      const zC = zr(0), zL = zr(-hw - tw / 2), zR = zr(hw + tw / 2), yL = zL != null ? Math.min(y1, zL) : y1, yR = zR != null ? Math.min(y1, zR) : y1, lo = y0 - ((o.sill || 0) > 5 ? 0 : tw);
      if (!(zC != null && y1 + tw > zC - 1)) bx(-hw - tw, hw + tw, y1, y1 + tw);                 // viršus
      if (yL > lo + 3) bx(-hw - tw, -hw, lo, yL);   // kairė
      if (yR > lo + 3) bx(hw, hw + tw, lo, yR);     // dešinė
      if (!((o.sill || 0) > 5)) bx(-hw - tw, hw + tw, y0 - tw, y0);   // apačia, jei nėra palangės
    }
  }
  function buildRoofParts(ctx) {
    if (!N.RoofGeo) return;
    for (const r of N.RoofGeo.model(ctx.p).roofs) {
      if (!r.part) continue;
      try { renderRoofRec(ctx, r); } catch (e) { console.error('3D: atskiras stogas', e); }
    }
  }

  function buildRoofMain(ctx) {
    const { p, batch } = ctx;
    const top = N.topLevel(p);
    const RG = N.RoofGeo;
    const polys = RG ? RG.mainPolys(p) : N.levelPolys(p, top);
    if (!polys.length) return;
    const RM = RG && RG.model(p).main;
    const modelDone = !!(RM && !RM.legacy);
    if (modelDone) renderRoofRec(ctx, RM);
    const Lt = LVL(p, top);
    const ybCm = roofBaseCm(p, top, Lt);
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
    const meta = { stage: 'roof', level: top, part: 'roof', baseY: yb, zone: 'roof:main', pick: { kind: 'roof', id: 'main' } };
    const rects = N.coverRects(polys);
    const inside = (pt) => polys.some((q) => G.inPoly(pt, q));

    if (def.flat) {
      if (!cover.flat || type === 'green') cover = N.MAT[type === 'green' ? 'roof-green' : 'roof-bitumen'];
      const topM = matOf(type === 'terrace' ? 'out-deck-grey' : cover.id);
      const slabTop = yb + 0.25;
      if (!modelDone) for (const r of rects) {
        const pts = G.rectPts(r[0] - ext / 2, r[1] - ext / 2, r[2] - r[0] + ext, r[3] - r[1] + ext);
        const P = pts.map((q) => new T.Vector3(M(q[0]), slabTop, M(q[1])));
        roofSlab(batch, meta, P, 0.25, topM, matOf('raw-slab'), facM);
      }
      // parapetas / turėklai išilgai išorės kontūro
      const loops = modelDone ? [] : N.levelGeom(p, top).loops;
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
            batch.obox(meta, a, u, nn, -ext / 2 + 0.6, Lw + ext / 2 - 0.6, -ext / 2 + 0.3, ext / 2 - 0.3, yb, slabTop + 0.45, { pn: facM, nn: facM, top: plain('#5b5f66', { metalness: 0.5, roughness: 0.4 }), end0: facM, end1: facM });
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
    if (modelDone) return;

    if (cover.flat) cover = N.MAT['roof-concrete-graphite'];
    const coverM = matOf(cover.id); regCover(coverM, cover);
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
      if (N.RoofGeo && N.RoofGeo.ridgeAxis) axis = N.RoofGeo.ridgeAxis((p.roof || {}).ridge, r, axis); // kraigo kryptis (kritikas 31)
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
      const gz = (type === 'gable' || type === 'barn') && N.Core && N.Core.facade ? N.Core.facade.gableMat(p, top) : null; // Modulis C: frontonų zona
      const gM = gz ? matOf(gz.mat) : facM, gMeta = Object.assign({}, meta, { zone: 'gable', pick: { kind: 'facadeZone', key: 'gable', role: 'gable', level: meta.level } });
      const gab = (al, pts) => batch.poly(gMeta, gM, pts, null);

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
        const MS = R.mansard || {}, steep = Math.tan((Math.max(55, Math.min(82, +MS.low || 72)) * Math.PI) / 180);
        const h1 = +MS.h1 > 0 ? +MS.h1 : (N.Attic && N.Attic.info(p) && N.Attic.mansardH1(p, W)) || Math.min(1.7, M(W / 2) * steep * 0.6);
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
        const t2 = Math.tan((Math.max(8, Math.min(40, +MS.up || 18)) * Math.PI) / 180);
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

  /** Plokšti stogai / terasos virš žemesnių aukštų dalių, neuždengtų aukštesniu aukštu.
   *  V2-E9: geometrija – N.RoofGeo.exposed(p) (tas pats įrašas, iš kurio sąmata ir stogo dengimo patikra). */
  function buildExposed(ctx) {
    const { p, batch } = ctx;
    if (!N.RoofGeo || !N.RoofGeo.exposed) return;
    const terr = p.roof && p.roof.exposed === 'terrace';
    const ext = p.settings.extWall;
    for (const E of N.RoofGeo.exposed(p)) {
      const L = E.level;
      const yb = M(E.z);
      const meta = { stage: L < 0 ? 'found' : 'roof', level: L, part: 'exproof', baseY: yb, zone: 'roof:' + E.id, pick: { kind: 'roof', id: E.id } };
      const facM = matOf(L >= 1 && p.exterior.upper ? p.exterior.upper : p.exterior.facade);
      const ground = E.ground;
      const topM = matOf(ground ? 'out-paving' : terr ? 'out-deck' : 'roof-bitumen');
      for (const X of E.rects) {
        const ytop = yb + (terr && !ground ? 0.06 : 0.02);
        roofSlab(batch, meta, shrinkRect(X.pts).map((q) => new T.Vector3(M(q[0]), ytop, M(q[1]))), M(E.slab) + (ytop - yb), topM, matOf('raw-slab'), facM);
        if (ground) continue;
        // parapetai / turėklai ties išorinėmis kraštinėmis
        for (const ed of X.edges) {
          const { a, u, nn } = ed, Lw = ed.L;
          if (terr) {
            batch.obox(meta, a, u, nn, -ext / 2 + 0.6, Lw + ext / 2 - 0.6, -ext / 2 + 0.3, ext / 2 - 0.3, yb, ytop + 0.12, { pn: facM, nn: facM, top: plain('#5b5f66', { metalness: 0.5, roughness: 0.4 }), end0: facM, end1: facM });
            ctx.glassPanels.push({ a, u, nn, s0: -ext / 2 + 5, s1: Lw + ext / 2 - 5, h: 0, y0: ytop + 0.12, y1: ytop + 1.1, level: L, part: 'exproof', stage: 'roof' });
          } else {
            batch.obox(meta, a, u, nn, -ext / 2 + 0.6, Lw + ext / 2 - 0.6, -ext / 2 + 0.3, ext / 2 - 0.3, yb, ytop + 0.35, { pn: facM, nn: facM, top: plain('#5b5f66', { metalness: 0.5, roughness: 0.4 }), end0: facM, end1: facM });
          }
        }
      }
    }
  }

  /** Stikliniai turėklai (atskiri, nes permatomi). */
  /* ---------- Turėklų stiliai (X / Išorė): p.exterior.railing = 'glass' (numatytasis) | 'steel' | 'wood' | 'cable'; p.exterior.railColor – hex ---------- */
  const RAIL_COL = { steel: '#2f3338', wood: '#8b6a45', cable: '#aeb3b8' };
  function drawRailStyle(b, meta, gp, style, color) {
    const col = color || RAIL_COL[style] || '#2f3338', wood = style === 'wood';
    const mat = wood ? plain(col, { roughness: 0.72 }) : MATS.metal(col), M5 = { pn: mat, nn: mat, end0: mat, end1: mat, top: mat, bot: mat };
    const len = gp.s1 - gp.s0, nseg = Math.max(1, Math.ceil(len / 120)), step = len / nseg, ps = wood ? 3.5 : 2.5;
    const topH = wood ? 4.5 : 3, yb = gp.y0, yt = gp.y1, yTop = yt + (wood ? 0.045 : 0.03);
    for (let i = 0; i <= nseg; i++) {
      const s = gp.s0 + i * step;
      b.obox(meta, gp.a, gp.u, gp.nn, s - ps, s + ps, gp.h - ps, gp.h + ps, yb, yTop, M5);
    }
    b.obox(meta, gp.a, gp.u, gp.nn, gp.s0, gp.s1, gp.h - (wood ? 4.5 : 3), gp.h + (wood ? 4.5 : 3), yt, yTop, M5);           // rankena
    if (style === 'cable') {
      for (let y = yb + 0.12; y < yt - 0.04; y += 0.09) b.obox(meta, gp.a, gp.u, gp.nn, gp.s0, gp.s1, gp.h - 0.3, gp.h + 0.3, y, y + 0.006, M5);
      return;
    }
    b.obox(meta, gp.a, gp.u, gp.nn, gp.s0, gp.s1, gp.h - 1.5, gp.h + 1.5, yb + 0.05, yb + 0.09, M5);                         // apatinė juosta
    const bw = wood ? 2.2 : 0.7, bd = wood ? 1.4 : 0.7, nb = Math.max(1, Math.ceil(len / 11.5)), bs = len / nb;
    for (let i = 1; i < nb; i++) {
      const s = gp.s0 + i * bs;
      if (Math.abs(((s - gp.s0) % step)) < bw + 1 || Math.abs(step - ((s - gp.s0) % step)) < bw + 1) continue;               // ne ant stulpo
      b.obox(meta, gp.a, gp.u, gp.nn, s - bw, s + bw, gp.h - bd, gp.h + bd, yb + 0.09, yt, M5);
    }
  }
  function buildGlassPanels(ctx) {
    const { root } = ctx;
    if (!ctx.glassPanels.length) return;
    const byKey = new Map();
    for (const gp of ctx.glassPanels) {
      const k = gp.level + '|' + gp.part;
      if (!byKey.has(k)) byKey.set(k, { b: new Batch(), gp });
      const { b } = byKey.get(k);
      const meta = { stage: gp.stage, level: gp.level, part: gp.part, shadow: false };
      const rs = gp.style || (ctx.p.exterior || {}).railing;
      if (rs && rs !== 'glass') { drawRailStyle(b, { stage: gp.stage, level: gp.level, part: gp.part }, gp, rs, gp.color || (ctx.p.exterior || {}).railColor); continue; }
      if (gp.style === 'glass' && gp.noRail) { b.obox(meta, gp.a, gp.u, gp.nn, gp.s0, gp.s1, gp.h - 0.6, gp.h + 0.6, gp.y0, gp.y1, { pn: MATS.glass(), nn: MATS.glass() }); continue; }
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
    } else if (style === 'louver') { // žaliuzinė: horizontalios lamelės su šešėliu
      for (let j = 0; j < 8; j++) { const g = x.createLinearGradient(0, (j * S) / 8, 0, (j * S) / 8 + S / 8 - 6); g.addColorStop(0, shade(color, 0.12)); g.addColorStop(1, shade(color, -0.18)); x.fillStyle = g; x.fillRect(0, (j * S) / 8 + 2, S, S / 8 - 7); }
    } else if (style === 'mesh') { // tinklinė: plonas suvirintas tinklas
      for (let i = 0; i <= 20; i++) x.fillRect((i * S) / 20 - 1, 0, 2, S);
      for (let j = 0; j <= 10; j++) x.fillRect(0, (j * S) / 10 - 1, S, 2);
    }
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.colorSpace = T.SRGBColorSpace;
    TEX_CACHE.set(key, t);
    return t;
  }

  /* ---------- Reljefo tinklelis ---------- */
  function terrainTicks(a0, a1, step, extra) {
    const n = Math.max(2, Math.round((a1 - a0) / step));
    const t = [];
    for (let i = 0; i <= n; i++) t.push(a0 + ((a1 - a0) * i) / n);
    (extra || []).forEach((v) => { if (v > a0 + 1 && v < a1 - 1) t.push(v); });
    t.sort((x, y) => x - y);
    return t.filter((v, i) => i === 0 || v - t[i - 1] > 0.5);
  }
  function outerTicks(lo, hi, plot) {
    const out = [];
    let d = 300;
    for (let v = lo - d; v > lo - 20000; v -= d, d *= 1.6) out.unshift(v);
    out.unshift(lo - 20000);
    const right = [];
    d = 300;
    for (let v = hi + d; v < hi + 20000; v += d, d *= 1.6) right.push(v);
    right.push(hi + 20000);
    return out.concat(plot, right);
  }
  function buildTerrain(ctx, S) {
    const { p, root } = ctx;
    const TR = N.Terrain;
    const r = TR ? TR.houseRect(p) : null;
    const flat = !TR || TR.isFlat(p);
    const step = Math.max(50, Math.max(S.w, S.d) / 140);
    const PR = r && TR.padRect(p);
    const ZS = (TR && TR.info(p).zones) || [];
    const zt = (k) => { const o = []; ZS.forEach((Z) => Z.pts.forEach((v) => o.push(v[k] - 1.5, v[k], v[k] + 1.5))); return o; };
    const ex = (lo, hi, plo, phi, k) => (r ? [plo - 1.5, plo, lo, hi, phi, phi + 1.5] : []).concat(zt(k));
    const polyPlot = N.siteIsPoly && N.siteIsPoly(p);
    const fine = flat && !polyPlot;
    const px = fine ? [S.x, S.x + S.w] : terrainTicks(S.x, S.x + S.w, polyPlot && flat ? Math.max(40, Math.max(S.w, S.d) / 160) : step, (r || ZS.length) && ex(r && r.x0, r && r.x1, PR && PR.x0, PR && PR.x1, 0));
    const py = fine ? [S.y, S.y + S.d] : terrainTicks(S.y, S.y + S.d, polyPlot && flat ? Math.max(40, Math.max(S.w, S.d) / 160) : step, (r || ZS.length) && ex(r && r.y0, r && r.y1, PR && PR.y0, PR && PR.y1, 1));
    const xs = outerTicks(S.x, S.x + S.w, px), ys = outerTicks(S.y, S.y + S.d, py);
    const nx = xs.length, ny = ys.length;
    const posA = [], uvA = [];
    const addV = (x, y, zf) => {
      const k = posA.length / 3;
      posA.push(M(x), flat ? TERRAIN_Y : M(zf ? zf([x, y]) : TR.ground(p, x, y)), M(y));
      uvA.push(M(x), -M(y));
      return k;
    };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) addV(xs[i], ys[j]);
    const SP = N.siteIsPoly && N.siteIsPoly(p) ? N.sitePolygon(p) : null;
    const inPlot = (i, j) => xs[i] >= S.x - 0.1 && xs[i + 1] <= S.x + S.w + 0.1 && ys[j] >= S.y - 0.1 && ys[j + 1] <= S.y + S.d + 0.1 &&
      (!SP || G.inPoly([(xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2], SP));
    // įstrižos sklypo ribos: langelį perkerta viena kraštinė → dalijame tiesiai per ribą (be „laiptelių“)
    const SPE = SP ? SP.map((a2, k) => {
      const b2 = SP[(k + 1) % SP.length], L = G.dist(a2, b2) || 1, n = [-(b2[1] - a2[1]) / L, (b2[0] - a2[0]) / L];
      const m = [(a2[0] + b2[0]) / 2, (a2[1] + b2[1]) / 2], s2 = G.inPoly([m[0] + n[0], m[1] + n[1]], SP) ? 1 : -1;
      return { a: a2, b: b2, f: (q) => s2 * ((q[0] - a2[0]) * n[0] + (q[1] - a2[1]) * n[1]), x0: Math.min(a2[0], b2[0]), x1: Math.max(a2[0], b2[0]), y0: Math.min(a2[1], b2[1]), y1: Math.max(a2[1], b2[1]) };
    }) : [];
    // lygintų zonų kraštai (CED-02): langelį perkerta viena kraštinė → dalijame, kraštinėje – laiptas (atraminė sienelė)
    const ZE = [];
    ZS.forEach((Z) => Z.pts.forEach((a2, k) => {
      const b2 = Z.pts[(k + 1) % Z.pts.length], L = G.dist(a2, b2) || 1, n = [-(b2[1] - a2[1]) / L, (b2[0] - a2[0]) / L];
      if (Math.abs(n[0]) < 1e-6 || Math.abs(n[1]) < 1e-6) return; // ašinės kraštinės sutampa su tinkleliu
      const m = [(a2[0] + b2[0]) / 2, (a2[1] + b2[1]) / 2], s2 = G.inPoly([m[0] + n[0], m[1] + n[1]], Z.pts) ? 1 : -1;
      const f = (q) => s2 * ((q[0] - a2[0]) * n[0] + (q[1] - a2[1]) * n[1]);
      ZE.push({ Z, f, no: [-s2 * n[0], -s2 * n[1]], x0: Math.min(a2[0], b2[0]), x1: Math.max(a2[0], b2[0]), y0: Math.min(a2[1], b2[1]), y1: Math.max(a2[1], b2[1]) });
    }));
    const segHitsRect = (e, x0, y0, x1, y1) => {
      if (e.x1 < x0 || e.x0 > x1 || e.y1 < y0 || e.y0 > y1) return false;
      const c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(e.f);
      return Math.min(...c) < -0.01 && Math.max(...c) > 0.01;
    };
    const clipF = (P0, f) => {
      const o = [];
      for (let k = 0; k < P0.length; k++) {
        const A0 = P0[k], B0 = P0[(k + 1) % P0.length], fa = f(A0.q), fb = f(B0.q);
        if (fa >= 0) o.push(A0);
        if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb), q = [A0.q[0] + (B0.q[0] - A0.q[0]) * t, A0.q[1] + (B0.q[1] - A0.q[1]) * t]; o.push({ q, k: -1 }); }
      }
      return o;
    };
    const fan = (P0, out, zf) => {
      if (P0.length < 3) return;
      const ids = P0.map((v) => (v.k >= 0 ? v.k : addV(v.q[0], v.q[1], zf)));
      const cr = P0.reduce((m, v, k) => { const w = P0[(k + 1) % P0.length].q; return m + v.q[0] * w[1] - w[0] * v.q[1]; }, 0); // visas plotas – pirmi 3 taškai po kirpimo gali būti vienoje tiesėje
      for (let k = 1; k < P0.length - 1; k++) out.push(...(cr < 0 ? [ids[0], ids[k], ids[k + 1]] : [ids[0], ids[k + 1], ids[k]]));
    };
    const cut = r ? { x0: r.x0 - 60, x1: r.x1 + 60, y0: r.y0 - 60, y1: r.y1 + 60 } : null;
    const iPlot = [], iOut = [], iCut = [], iAll = [];
    // kritika 1630 K1, K1(a): patalpose, kurių grindys žemiau žemės (rūsys; nuleistas garažas, vonia), žemės paviršiaus nėra – iškerpama tiksliai
    // pagal patalpos kontūrą (sienų ašis), langelis dalijamas (lygiame sklype visas sklypas – vienas langelis, todėl praleisti jo negalima)
    const HOLE = [];
    p.rooms.forEach((q) => {
      if (N.isOutdoor(q) || !q.pts || q.pts.length < 3) return;
      const zf = N.levelZ(p, q.level) + (N.Arch && N.Arch.floorOff ? N.Arch.floorOff(p, q) : 0);
      if (q.level >= 0 && !q.pts.concat([G.centroid(q.pts)]).some((v) => zf < (flat ? TERRAIN_Y * 100 : TR.ground(p, v[0], v[1])) - 1)) return;
      const n = q.pts.length, sg = q.pts.map((v, k) => { const u = q.pts[(k + 1) % n], w = q.pts[(k + 2) % n]; return (u[0] - v[0]) * (w[1] - u[1]) - (u[1] - v[1]) * (w[0] - u[0]); });
      const convex = n === 4 && (sg.every((c) => c >= 0) || sg.every((c) => c <= 0));
      (convex ? [q.pts] : T.ShapeUtils.triangulateShape(q.pts.map((v) => new T.Vector2(v[0], v[1])), []).map((t) => t.map((k) => q.pts[k]))).forEach((C) => {
        const ar = C.reduce((m, v, k) => m + v[0] * C[(k + 1) % C.length][1] - C[(k + 1) % C.length][0] * v[1], 0);
        if (Math.abs(ar) < 1) return;
        const b = G.bbox(C), s2 = ar > 0 ? 1 : -1;
        const fs = C.map((v, k) => { const u = C[(k + 1) % C.length], L = G.dist(v, u); return L < 1e-6 ? null : (q2) => (s2 * ((u[0] - v[0]) * (q2[1] - v[1]) - (u[1] - v[1]) * (q2[0] - v[0]))) / L; }).filter(Boolean);
        HOLE.push({ fs, x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1 });
      });
    });
    /** Iš iškilų gabalų atima iškilą duobę: kiekviena kraštinė nukerpa lauko dalį, likutis viduje išmetamas. */
    const minusHole = (pcs, H) => pcs.flatMap((P0) => {
      if (!P0.some((v) => v.q[0] > H.x0) || !P0.some((v) => v.q[0] < H.x1) || !P0.some((v) => v.q[1] > H.y0) || !P0.some((v) => v.q[1] < H.y1)) return [P0];
      const o = [];
      let rest = P0;
      for (const f of H.fs) {
        if (rest.every((v) => f(v.q) <= 1e-6)) return [P0]; // visas gabalas už kraštinės – nesikerta
        if (rest.some((v) => f(v.q) < -1e-6)) o.push(clipF(rest, (q2) => -f(q2)));
        rest = clipF(rest, f);
        if (rest.length < 3) return [P0];
      }
      return o.filter((c) => c.length >= 3);
    });
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2;
      const inCut = cut && cx > cut.x0 && cx < cut.x1 && cy > cut.y0 && cy < cut.y1;
      const cell = [{ q: [xs[i], ys[j]], k: a }, { q: [xs[i + 1], ys[j]], k: b }, { q: [xs[i + 1], ys[j + 1]], k: d }, { q: [xs[i], ys[j + 1]], k: c }];
      const hs = HOLE.filter((h) => h.x1 > xs[i] && h.x0 < xs[i + 1] && h.y1 > ys[j] && h.y0 < ys[j + 1]);
      const pcs = hs.length ? hs.reduce(minusHole, [cell]) : [cell];
      if (ZE.length) {
        const zh = ZE.filter((e) => segHitsRect(e, xs[i], ys[j], xs[i + 1], ys[j + 1]));
        if (zh.length === 1 && !(SP && SPE.some((e) => segHitsRect(e, xs[i], ys[j], xs[i + 1], ys[j + 1])))) {
          const e = zh[0];
          const tq = [];
          pcs.forEach((pc) => {
            fan(clipF(pc, e.f), tq, () => e.Z.z);
            fan(clipF(pc, (qq) => -e.f(qq)), tq, (qq) => TR.ground(p, qq[0] + e.no[0] * 2, qq[1] + e.no[1] * 2));
          });
          iAll.push(...tq);
          if (inPlot(i, j)) { iPlot.push(...tq); if (!inCut) iCut.push(...tq); } else iOut.push(...tq);
          continue;
        }
      }
      if (SP && xs[i] >= S.x - 0.1 && xs[i + 1] <= S.x + S.w + 0.1 && ys[j] >= S.y - 0.1 && ys[j + 1] <= S.y + S.d + 0.1) {
        const hits = SPE.filter((e) => segHitsRect(e, xs[i], ys[j], xs[i + 1], ys[j + 1]));
        if (hits.length === 1) {
          const tIn = [], tOut = [];
          pcs.forEach((pc) => { fan(clipF(pc, hits[0].f), tIn); fan(clipF(pc, (qq) => -hits[0].f(qq)), tOut); });
          iAll.push(...tIn, ...tOut);
          iPlot.push(...tIn); iOut.push(...tOut);
          if (!inCut) iCut.push(...tIn);
          continue;
        }
      }
      let q = [a, c, b, b, c, d];
      if (hs.length) { q = []; pcs.forEach((pc) => fan(pc, q)); }
      iAll.push(...q);
      if (inPlot(i, j)) {
        iPlot.push(...q);
        if (!inCut) iCut.push(...q);
      } else iOut.push(...q);
    }
    const P = new T.BufferAttribute(new Float32Array(posA), 3), UV = new T.BufferAttribute(new Float32Array(uvA), 2);
    const full = new T.BufferGeometry();
    full.setAttribute('position', P); full.setIndex(iAll); full.computeVertexNormals();
    const NOR = full.getAttribute('normal');
    full.dispose();
    const mk = (idx, mat, part) => {
      const g = new T.BufferGeometry();
      g.setAttribute('position', P); g.setAttribute('normal', NOR); g.setAttribute('uv', UV); g.setIndex(idx);
      g.computeBoundingSphere();
      const m = new T.Mesh(g, mat);
      m.receiveShadow = true;
      Object.assign(m.userData, { stage: 'ground', part, disposable: true });
      root.add(m);
      return m;
    };
    ctx.terrain = mk(iOut, matOf('terrain-grass'), 'terrain');
    ctx.terrainPlot = mk(iPlot, matOf('site-grass'), 'terrain');
    const hasBase = p.levels.some((l) => l.idx < 0 && N.levelPolys(p, l.idx).length);
    if (hasBase && cut) {
      ctx.terrainCut = mk(iCut, matOf('site-grass'), 'terraincut');
      ctx.terrainCut.visible = false;
    }
  }

  /** Tik žemės tinklelis (be visos scenos) – tests/p-zeme-rusys.js. Grąžina { terrain, terrainPlot, terrainCut }. */
  N.terrainMeshes = (p) => { const ctx = { p, root: new T.Group() }; buildTerrain(ctx, N.Terrain.siteOf(p)); return ctx; };
  function buildSite(ctx) {
    const { p, root } = ctx;
    const s = p.site || {};
    const S = N.Terrain ? N.Terrain.siteOf(p) : { x: s.x != null ? s.x : -900, y: s.y != null ? s.y : -700, w: s.w || 3000, d: s.d || 2400 };
    const plot = N.sitePolygon ? N.sitePolygon(p) : G.rectPts(S.x, S.y, S.w, S.d);
    buildTerrain(ctx, S);
    const gy = (x, y) => GY(p, x, y);

    // atraminės sienutės
    if (N.Terrain) {
      const rw = N.Terrain.retainingWalls(p);
      if (rw.length) {
        const b = new Batch();
        const meta = { stage: 'landscape', level: 0, part: 'retain' };
        const cm = matOf('raw-concrete');
        for (const w of rw) {
          const L = G.dist(w.a, w.b); if (L < 1) continue;
          const u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]];
          // išorė – toliau nuo namo
          // storis – aukštesnėje (laikomo grunto) pusėje
          const sg = w.n ? (w.n[0] * n[0] + w.n[1] * n[1] > 0 ? 1 : -1) : 1;
          b.obox(meta, w.a, u, n, -1, L + 1, sg > 0 ? 0 : -22, sg > 0 ? 22 : 0, M(Math.min(...w.bot)) - 0.1, M(Math.max(...w.top)) + 0.08, { pn: cm, nn: cm, top: cm, end0: cm, end1: cm });
        }
        b.build(root);
      }
    }
    buildStreet(ctx, S);
    buildNeighbors(ctx, S);

    // tvora
    const F = N.FENCES[s.fence] || null;
    if (!F || !F.style) return;
    // vartų vieta
    let gate = null;
    const drv = p.rooms.find((r) => r.type === 'driveway');
    if (N.Core && N.Core.site) gate = N.Core.site.gatePoint(p); // V2-E8: ta pati vartų vieta kaip sąmatos tvoros stulpams (core/site.js)
    else if (drv) gate = G.centroid(drv.pts);
    else {
      const g0 = N.levelGeom(p, 0);
      const ed = g0.openings.find((at) => at.wall && at.o.kind === 'door' && N.DOOR_TYPES[at.o.cat] && N.DOOR_TYPES[at.o.cat].ext);
      if (ed) gate = [ed.o.x, ed.o.y];
      else { const bb = N.houseBBox(p); gate = [(bb.x0 + bb.x1) / 2, bb.y1]; }
    }
    // artimiausia kraštinė
    let best = null;
    for (let i = 0; i < plot.length; i++) {
      const a = plot[i], b = plot[(i + 1) % plot.length];
      const pr = G.proj(a, b, gate);
      if (!best || pr.d < best.d) best = { i, pr, d: pr.d };
    }
    const fh = s.fenceH ? M(s.fenceH) : 1.5;
    const b = new Batch();
    const meta = { stage: 'landscape', level: 0, part: 'fence' };
    const postM = plain(F.color, { roughness: 0.5, metalness: F.style === 'wood' ? 0 : 0.4 });
    const panels = [];
    for (let i = 0; i < plot.length; i++) {
      const a = plot[i], c = plot[(i + 1) % plot.length];
      if (G.dist(a, c) < 5) continue;
      const Lw = G.dist(a, c), u = [(c[0] - a[0]) / Lw, (c[1] - a[1]) / Lw], nn = [-u[1], u[0]];
      const at = (sx2) => [a[0] + u[0] * sx2, a[1] + u[1] * sx2];
      const spans = [];
      if (best && best.i === i) {
        const gc = best.pr.tc * Lw;
        const gh = ((p.site && p.site.gateW) || 440) / 2, g0 = Math.max(0, gc - gh), g1 = Math.min(Lw, gc + gh); /* [APLINKA] vartų plotis iš p.site.gateW (kiemas skaičiais) */
        if (g0 > 1) spans.push([0, g0]);
        if (g1 < Lw - 1) spans.push([g1, Lw]);
        for (const gs of [g0, g1]) { const q = at(gs), y0 = gy(q[0], q[1]); b.obox(meta, a, u, nn, gs - 8, gs + 8, -8, 8, y0 - 0.1, y0 + fh + 0.15, { pn: postM, nn: postM, end0: postM, end1: postM, top: postM }); }
      } else spans.push([0, Lw]);
      for (const [s0, s1] of spans) {
        const n = Math.max(1, Math.round((s1 - s0) / 250));
        const st = [];
        for (let k = 0; k <= n; k++) { const ps = s0 + ((s1 - s0) * k) / n; const q = at(ps); st.push([ps, gy(q[0], q[1])]); }
        if (F.style === 'hedge') {
          const lm = MATS.leaf('#4f7a3a'), lt = MATS.leaf('#5a8742');
          for (let k = 0; k < n; k++) {
            const y0 = Math.min(st[k][1], st[k + 1][1]) - 0.15, y1 = Math.max(st[k][1], st[k + 1][1]) + fh;
            b.obox(meta, a, u, nn, st[k][0] - 2, st[k + 1][0] + 2, -35, 35, y0, y1, { pn: lm, nn: lm, top: lt, end0: lm, end1: lm });
          }
          continue;
        }
        if (F.style === 'brick') { // mūrinė tvora: 25 cm siena su dangteliu, tarp 38 cm stulpų (klinkeris, PBR)
          const bmat = matOf('fac-brick-red'), cap = plain('#a9a7a1', { roughness: 0.9 });
          for (const [ps, y0] of st) { b.obox(meta, a, u, nn, ps - 19, ps + 19, -19, 19, y0 - 0.1, y0 + fh + 0.1, { pn: bmat, nn: bmat, end0: bmat, end1: bmat }); b.obox(meta, a, u, nn, ps - 23, ps + 23, -23, 23, y0 + fh + 0.1, y0 + fh + 0.17, { pn: cap, nn: cap, end0: cap, end1: cap, top: cap, bot: cap }); }
          for (let k = 0; k < n; k++) { const y0 = Math.min(st[k][1], st[k + 1][1]), y1 = Math.max(st[k][1], st[k + 1][1]); b.obox(meta, a, u, nn, st[k][0] + 19, st[k + 1][0] - 19, -12.5, 12.5, y0 - 0.1, y1 + fh - 0.12, { pn: bmat, nn: bmat }); b.obox(meta, a, u, nn, st[k][0] + 19, st[k + 1][0] - 19, -15, 15, y1 + fh - 0.12, y1 + fh - 0.05, { pn: cap, nn: cap, top: cap, bot: cap, end0: cap, end1: cap }); }
          continue;
        }
        for (const [ps, y0] of st) b.obox(meta, a, u, nn, ps - 4, ps + 4, -4, 4, y0 - 0.1, y0 + fh + 0.05, { pn: postM, nn: postM, end0: postM, end1: postM, top: postM });
        for (let k = 0; k < n; k++) panels.push({ a, u, s0: st[k][0], s1: st[k + 1][0], y0: st[k][1], y1: st[k + 1][1] });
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
        const P = (s2, y) => new T.Vector3(M(pn.a[0] + pn.u[0] * s2), y, M(pn.a[1] + pn.u[1] * s2));
        const lo = Math.min(pn.y0, pn.y1);
        pb.poly(meta, pm, [P(pn.s0, pn.y0 + 0.05), P(pn.s1, pn.y1 + 0.05), P(pn.s1, pn.y1 + fh), P(pn.s0, pn.y0 + fh)], null, new T.Vector3(0, lo + 0.05, 0));
      }
      pb.build(root);
      ctx.ownMats.push(pm);
    }
  }

  /** Gatvė su šaligatviu už sklypo ribos. */
  function buildStreet(ctx, S) {
    const { p, root } = ctx;
    const side = p.site && p.site.street;
    if (!side) return;
    const b = new Batch();
    const meta = { stage: 'ground', level: 0, part: 'street', shadow: false };
    const asph = plain('#45484c', { roughness: 0.95 });
    const walk = matOf('out-slabs');
    const curb = plain('#b9b6ae', { roughness: 0.8 });
    // kraštinė ir kryptis į išorę
    let E = { S: [[S.x, S.y + S.d], [1, 0], [0, 1], S.w], N: [[S.x, S.y], [1, 0], [0, -1], S.w], W: [[S.x, S.y], [0, 1], [-1, 0], S.d], E: [[S.x + S.w, S.y], [0, 1], [1, 0], S.d] }[side];
    // įkeltos sklypo ribos (daugiakampis): gatvė – palei kraštą, atsuktą į gatvės pusę (kaip plane, siteui.js)
    if (N.siteIsPoly && N.siteIsPoly(p)) {
      const poly = N.sitePolygon(p), want = E[2];
      const c = poly.reduce((m, q) => [m[0] + q[0] / poly.length, m[1] + q[1] / poly.length], [0, 0]);
      let best = null;
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], q = poly[(i + 1) % poly.length], L = Math.hypot(q[0] - a[0], q[1] - a[1]);
        if (L < 100) continue;
        const u = [(q[0] - a[0]) / L, (q[1] - a[1]) / L];
        let n = [-u[1], u[0]];
        if (((a[0] + q[0]) / 2 - c[0]) * n[0] + ((a[1] + q[1]) / 2 - c[1]) * n[1] < 0) n = [-n[0], -n[1]];
        const sc = n[0] * want[0] + n[1] * want[1] + L / 1e6;
        if (!best || sc > best[4]) best = [a, u, n, L, sc];
      }
      if (best && best[4] > 0.3) E = best;
    }
    const [o, u, n, L] = E;
    const ext = 3000;
    const gyE = (t) => GY(p, o[0] + u[0] * N.clamp(t, 0, L), o[1] + u[1] * N.clamp(t, 0, L));
    const strip = (d0, d1, lift, mat) => {
      const st = 200;
      for (let t = -ext; t < L + ext; t += st) {
        const t1 = Math.min(L + ext, t + st);
        const Pq = (tt, d) => new T.Vector3(M(o[0] + u[0] * tt + n[0] * d), gyE(tt) + lift, M(o[1] + u[1] * tt + n[1] * d));
        b.poly(meta, mat, [Pq(t, d0), Pq(t1, d0), Pq(t1, d1), Pq(t, d1)], UP);
      }
    };
    strip(10, 210, 0.1, walk);
    strip(210, 225, 0.12, curb);
    strip(225, 925, 0.025, asph);
    // juostos ženklinimas
    const lineM = plain('#f2f0e8', { roughness: 0.6 });
    for (let t = -ext; t < L + ext; t += 600) {
      const Pq = (tt, d) => new T.Vector3(M(o[0] + u[0] * tt + n[0] * d), gyE(tt) + 0.032, M(o[1] + u[1] * tt + n[1] * d));
      b.poly(meta, lineM, [Pq(t, 569), Pq(t + 300, 569), Pq(t + 300, 581), Pq(t, 581)], UP);
    }
    b.build(root);
  }

  /** Kaimyninių namų tūriai kontekstui. */
  function buildNeighbors(ctx, S) {
    const { p, root } = ctx;
    if (!p.site || !p.site.neighbors) return;
    const side = p.site.street || 'S';
    const b = new Batch();
    const meta = { stage: 'ground', level: 0, part: 'neighbors' };
    const wallM = plain('#c9c6bf', { roughness: 0.9 }), roofM = plain('#7c7f84', { roughness: 0.8 });
    const spots = [];
    const cx = S.x + S.w / 2, cy = S.y + S.d / 2;
    if (side === 'S' || side === 'N') {
      spots.push([S.x - 1100, cy, 'y'], [S.x + S.w + 1100, cy, 'y'], [cx, side === 'S' ? S.y - 1100 : S.y + S.d + 1100, 'x']);
    } else spots.push([cx, S.y - 1100, 'x'], [cx, S.y + S.d + 1100, 'x'], [side === 'E' ? S.x - 1100 : S.x + S.w + 1100, cy, 'y']);
    for (const [x, y, ax] of spots) {
      const w = ax === 'x' ? 1200 : 900, d = ax === 'x' ? 900 : 1200;
      const y0 = GY(p, x, y) - 0.2, y1 = y0 + 3.2;
      const pts = G.rectPts(x - w / 2, y - d / 2, w, d);
      for (let i = 0; i < 4; i++) {
        const a = pts[i], c = pts[(i + 1) % 4];
        const L = G.dist(a, c), u = [(c[0] - a[0]) / L, (c[1] - a[1]) / L], nn = [-u[1], u[0]];
        b.obox(meta, a, u, nn, 0, L, -1, 1, y0, y1, { pn: wallM, nn: wallM });
      }
      // dvišlaitis stogas išilgai ilgesnės ašies
      const yr = y1 + 2.4, o = 40;
      const V = (px, py, yy) => new T.Vector3(M(px), yy, M(py));
      if (w >= d) {
        b.poly(meta, roofM, [V(x - w / 2 - o, y - d / 2 - o, y1 - 0.2), V(x + w / 2 + o, y - d / 2 - o, y1 - 0.2), V(x + w / 2 + o, y, yr), V(x - w / 2 - o, y, yr)], UP);
        b.poly(meta, roofM, [V(x - w / 2 - o, y + d / 2 + o, y1 - 0.2), V(x + w / 2 + o, y + d / 2 + o, y1 - 0.2), V(x + w / 2 + o, y, yr), V(x - w / 2 - o, y, yr)], UP);
        b.poly(meta, wallM, [V(x - w / 2, y - d / 2, y1), V(x - w / 2, y + d / 2, y1), V(x - w / 2, y, yr - 0.15)], null);
        b.poly(meta, wallM, [V(x + w / 2, y - d / 2, y1), V(x + w / 2, y + d / 2, y1), V(x + w / 2, y, yr - 0.15)], null);
      } else {
        b.poly(meta, roofM, [V(x - w / 2 - o, y - d / 2 - o, y1 - 0.2), V(x - w / 2 - o, y + d / 2 + o, y1 - 0.2), V(x, y + d / 2 + o, yr), V(x, y - d / 2 - o, yr)], UP);
        b.poly(meta, roofM, [V(x + w / 2 + o, y - d / 2 - o, y1 - 0.2), V(x + w / 2 + o, y + d / 2 + o, y1 - 0.2), V(x, y + d / 2 + o, yr), V(x, y - d / 2 - o, yr)], UP);
        b.poly(meta, wallM, [V(x - w / 2, y - d / 2, y1), V(x + w / 2, y - d / 2, y1), V(x, y - d / 2, yr - 0.15)], null);
        b.poly(meta, wallM, [V(x - w / 2, y + d / 2, y1), V(x + w / 2, y + d / 2, y1), V(x, y + d / 2, yr - 0.15)], null);
      }
    }
    b.build(root);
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
