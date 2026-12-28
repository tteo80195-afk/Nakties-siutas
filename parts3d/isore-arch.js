  /* ================= X / Išorė: architektūriniai priestatai 3D (core/isore-arch.js) =================
     Balkonas, prancūziškas balkonas, erkeris, prieangis, pergolė, stoginė, žiemos sodas, kampinis / panoraminis langas – procedūriškai pagal varianto parametrus.
     Smulkios detalės (sijelės, laikikliai, lentjuostės) pažymėtos userData.lod = 1 (isore-lod.js – 3 kokybės lygiai). Kaina ir variantai – N.IsoreArch. */
  (function isoreArch3d() {
    const N = window.N, T = window.THREE;
    if (!N || !T || !N.IsoreKit) return;
    const K = N.IsoreKit;
    K.hooks.push(buildArch);
    K.hooks.push(buildGarageRamps);
    K.hooks.push(buildShutters);
    K.hooks.push(buildSeams);
    K.hooks.push(buildRoofAccessories);
    K.hooks.push(buildHouseNumber);

    function buildArch(ctx) {
      const p = ctx.p, A = N.IsoreArch;
      if (!A) return;
      for (const a of A.list(p)) {
        const spec = A.types[a.type], v = spec && A.variantOf(a.type, a.variant);
        if (!v) continue;
        try { new Builder(ctx, a, v, spec).run(); } catch (e) { console.error('3D: architektūra ' + a.type, e); }
      }
    }


    /** Sniego užtvarai per visą karnizą (p.exterior.snowRoof) ir stogo lipynė (p.exterior.roofLadder). */
    function buildRoofAccessories(ctx) {
      const p = ctx.p, A = N.IsoreArch, ex = p.exterior || {};
      if (!A || (!(ex.snowRoof && ex.snowRoof.style) && !(ex.roofLadder && ex.roofLadder.style)) || !N.RoofGeo) return;
      const mR = N.RoofGeo.model(p), recOf = {}; mR.roofs.forEach((r) => { recOf[r.id] = r; });
      const top = N.topLevel(p), b = ctx.batch, V3 = (x, y, z) => new T.Vector3(K.M(x), K.M(z), K.M(y));
      const metaOf = (rec, tag) => ({ stage: rec.level < 0 ? 'found' : 'roof', level: rec.level, part: rec.level < top ? 'exproof' : 'roof', baseY: K.M(rec.yb), zone: tag });
      if (ex.snowRoof && ex.snowRoof.style) {
        const st = A.SNOW_STYLES[ex.snowRoof.style] || A.SNOW_STYLES.tube, rows = st[3], kind = ex.snowRoof.style, tube = K.plain('#2f3338', { metalness: 0.6, roughness: 0.4 }), brk = K.plain('#26282b', { metalness: 0.5, roughness: 0.5 });
        for (const ch of A.eaveChains(p)) {
          const rec = recOf[ch.roof]; if (!rec) continue;
          const meta = K.lodMeta(metaOf(rec, 'snowroof'), 1, 'snowroof'), n = ch.pts.length, ns = ch.closed && n > 2 ? n : n - 1;
          for (let i = 0; i < ns; i++) {
            const a = ch.pts[i], c = ch.pts[(i + 1) % n], dx = c[0] - a[0], dy = c[1] - a[1], L = Math.hypot(dx, dy); if (L < 40) continue;
            const u = [dx / L, dy / L]; let nn = [-u[1], u[0]];
            const zAt = (x, y) => N.RoofGeo.surfaceAt(mR, x, y), mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2, z1 = zAt(mx + nn[0] * 40, my + nn[1] * 40), z2 = zAt(mx - nn[0] * 40, my - nn[1] * 40);
            if ((z2 != null ? z2 : -1e9) > (z1 != null ? z1 : -1e9)) nn = [-nn[0], -nn[1]]; // nn – į stogo vidų (kylant)
            for (let row = 0; row < rows; row++) {
              const off = 50 + row * 90, p0 = [a[0] + nn[0] * off + u[0] * 15, a[1] + nn[1] * off + u[1] * 15], p1 = [c[0] + nn[0] * off - u[0] * 15, c[1] + nn[1] * off - u[1] * 15];
              const za = zAt(p0[0], p0[1]), zb = zAt(p1[0], p1[1]); if (za == null || zb == null) continue;
              const seg = kind === 'hooks' ? Math.max(1, Math.floor((L - 30) / 80)) : 1, y0 = 6;
              for (let k = 0; k < seg; k++) {
                const t0 = kind === 'hooks' ? k / seg + 0.1 / seg : 0, t1 = kind === 'hooks' ? (k + 1) / seg - 0.1 / seg : 1, q0 = [p0[0] + (p1[0] - p0[0]) * t0, p0[1] + (p1[1] - p0[1]) * t0], q1 = [p0[0] + (p1[0] - p0[0]) * t1, p0[1] + (p1[1] - p0[1]) * t1];
                const z0 = za + (zb - za) * t0 + y0, z1b = za + (zb - za) * t1 + y0;
                if (kind === 'grille') { const h0 = 12; for (const [dz, rr] of [[0, 1.0], [h0 / 2, 0.8], [h0, 1.0]]) K.pipeTube(b, meta, tube, V3(q0[0], q0[1], z0 + dz), V3(q1[0], q1[1], z1b + dz), K.M(rr)); }
                else if (kind === 'hooks') { K.pipeTube(b, meta, tube, V3(q0[0], q0[1], z0), V3(q1[0], q1[1], z1b), K.M(0.9)); }
                else K.pipeTube(b, meta, tube, V3(q0[0], q0[1], z0), V3(q1[0], q1[1], z1b), K.M(1.4));
              }
              const nb = Math.max(2, Math.floor(L / 60));
              for (let k = 0; k <= nb; k++) { const t = k / nb, q = [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t], zz = za + (zb - za) * t; K.pipeTube(b, meta, brk, V3(q[0], q[1], zz - 1), V3(q[0], q[1], zz + 6), K.M(1.2)); }
            }
          }
        }
      }
      if (ex.roofLadder && ex.roofLadder.style) {
        const lad = A.roofLadder(p), rec = lad && recOf[lad.roof];
        if (lad && rec) {
          const col = ex.roofLadder.style === 'black' ? '#1d1f22' : '#aeb3b8', rail = K.plain(col, { metalness: 0.7, roughness: 0.4 }), meta = K.lodMeta(metaOf(rec, 'roofladder'), 1, 'roofladder'), metaB = metaOf(rec, 'roofladder');
          const gx = lad.face.pl.a, gy = lad.face.pl.b, nz = Math.sqrt(1 + gx * gx + gy * gy), nrm = [-gx / nz, -gy / nz, 1 / nz];
          const lat = (s2) => [lad.a[0] + lad.u[0] * s2, lad.a[1] + lad.u[1] * s2], Zp = (q) => lad.face.pl.a * q[0] + lad.face.pl.b * q[1] + lad.face.pl.c;
          const L = lad.len * 100, dx = lad.b[0] - lad.a[0], dy = lad.b[1] - lad.a[1], dz = lad.b[2] - lad.a[2];
          for (const s2 of [-22, 22]) {
            const a2 = lat(s2), b2 = [a2[0] + dx, a2[1] + dy], za = Zp(a2) + 11 * nrm[2] + 0, zb = Zp(b2) + 11 * nrm[2];
            K.pipeTube(b, metaB, rail, V3(a2[0] + nrm[0] * 11, a2[1] + nrm[1] * 11, za), V3(b2[0] + nrm[0] * 11, b2[1] + nrm[1] * 11, zb), K.M(1.5));
          }
          const nr = Math.max(3, Math.floor(L / 33));
          for (let k = 0; k <= nr; k++) { const t = k / nr, q = [lad.a[0] + dx * t, lad.a[1] + dy * t], zq = lad.a[2] + dz * t, p0 = lat(-22), p1 = lat(22), o = [q[0] - lad.a[0], q[1] - lad.a[1]]; K.pipeTube(b, meta, rail, V3(p0[0] + o[0] + nrm[0] * 11, p0[1] + o[1] + nrm[1] * 11, zq + 11 * nrm[2]), V3(p1[0] + o[0] + nrm[0] * 11, p1[1] + o[1] + nrm[1] * 11, zq + 11 * nrm[2]), K.M(1.1)); }
          const nb = Math.max(2, Math.floor(L / 120));
          for (let k = 0; k <= nb; k++) for (const s2 of [-22, 22]) { const t = k / nb, a2 = lat(s2), q = [a2[0] + dx * t, a2[1] + dy * t], zq = lad.a[2] + dz * t; K.pipeTube(b, meta, rail, V3(q[0], q[1], zq - 0.5), V3(q[0] + nrm[0] * 11, q[1] + nrm[1] * 11, zq + 11 * nrm[2]), K.M(1.0)); }
        }
      }
    }
    /** Namo numeris (p.exterior.houseNumber = { text, style }): lentelė šalia įėjimo durų (kitoje pusėje nei pašto dėžutė), ~1,6 m aukštyje. */
    function buildHouseNumber(ctx) {
      const p = ctx.p, hn = p.exterior && p.exterior.houseNumber, G = N.G;
      if (!hn || !hn.text) return;
      const g0 = N.levelGeom(p, 0), at = g0.openings.find((a) => a.wall && a.wall.ext && a.o.kind === 'door' && !/garage/.test(a.o.type || '') && N.DOOR_TYPES && (N.DOOR_TYPES[a.o.cat || a.o.type] || {}).ext);
      if (!at) return;
      const w = at.wall, Lw = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], polys = N.levelPolys(p, 0), t = w.t || 40;
      let nn = [-u[1], u[0]];
      if (polys.some((pg) => G.inPoly([w.a[0] + u[0] * at.along + nn[0] * (t / 2 + 20), w.a[1] + u[1] * at.along + nn[1] * (t / 2 + 20)], pg))) nn = [-nn[0], -nn[1]];
      const free = (s) => s - 20 > 0 && s + 20 < Lw && !g0.openings.some((q) => q !== at && q.wall === w && Math.abs(q.along - s) < q.o.w / 2 + 35);
      const sL = at.along - at.o.w / 2 - 30, sR = at.along + at.o.w / 2 + 30, mb = !!(p.exterior || {}).mailbox;
      const s = free(mb ? sL : sR) ? (mb ? sL : sR) : free(mb ? sR : sL) ? (mb ? sR : sL) : null;
      if (s == null) return;
      const st = hn.style || 'plate', txt = String(hn.text).slice(0, 6), key = st + '|' + txt;
      NUM_TEX = NUM_TEX || new Map();
      let mat = NUM_TEX.get(key);
      if (!mat) {
        const cv = K.makeCanvas(256); cv.height = 160; const x = cv.getContext('2d');
        const bg = st === 'modern' ? '#1b1c1e' : st === 'steel' ? '#b9bdc2' : st === 'wood' ? '#8a6a46' : '#f4f3ee', fg = st === 'modern' ? '#f1f0ea' : st === 'steel' ? '#26282b' : st === 'wood' ? '#f1ead9' : '#1c1d1f';
        x.fillStyle = bg; x.fillRect(0, 0, 256, 160); x.strokeStyle = fg; x.lineWidth = 5; if (st === 'plate') x.strokeRect(8, 8, 240, 144);
        x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `bold ${txt.length > 3 ? 78 : txt.length > 2 ? 100 : 118}px sans-serif`; x.fillText(txt, 128, 86);
        const tx = new T.CanvasTexture(cv); tx.anisotropy = 4; tx.userData = { cached: true };
        mat = new T.MeshStandardMaterial({ map: tx, roughness: st === 'steel' ? 0.35 : 0.55, metalness: st === 'steel' ? 0.6 : 0 }); mat.userData.cached = true; NUM_TEX.set(key, mat);
      }
      const c = [w.a[0] + u[0] * s, w.a[1] + u[1] * s], A = [c[0] + nn[0] * (t / 2 - 1), c[1] + nn[1] * (t / 2 - 1)], z0 = K.zOf(p, 0), side = K.plain('#2f3338', { roughness: 0.6 });
      const meta = { stage: 'facade', level: 0, part: 'facade', baseY: 0, zone: 'housenumber' };
      const pw = st === 'modern' || st === 'steel' ? 20 : 22, ph = pw * 0.625;
      ctx.batch.obox(meta, A, u, nn, -pw / 2, pw / 2, 0, 1.6, K.M(z0 + 160 - ph / 2), K.M(z0 + 160 + ph / 2), { pn: side, end0: side, end1: side, top: side, bot: side });
      // priekinė plokštuma su skaičiais: UV metrais nuo kairio apatinio kampo (Batch.poly uvOrigin); tekstūra paskaičiuota 1 : 1 plokštės dydžiui
      const sg = nn[1] * u[0] - nn[0] * u[1] >= 0 ? 1 : -1, V = (ss, yy) => new T.Vector3(K.M(A[0] + u[0] * ss + nn[0] * 1.7), K.M(z0 + yy), K.M(A[1] + u[1] * ss + nn[1] * 1.7));
      const o0 = V(-sg * pw / 2, 160 - ph / 2);
      mat.map.wrapS = mat.map.wrapT = T.ClampToEdgeWrapping; mat.map.repeat.set(1 / K.M(pw), 1 / K.M(ph));
      ctx.batch.poly(meta, mat, [V(-pw / 2, 160 - ph / 2), V(pw / 2, 160 - ph / 2), V(pw / 2, 160 + ph / 2), V(-pw / 2, 160 + ph / 2)], new T.Vector3(nn[0], 0, nn[1]), o0);
    }
    let NUM_TEX = null;

    /** Langinės (p.exterior.shutters) ir lauko žaluzės / roletai (p.exterior.blinds): kiekvienam išoriniam langui (N.IsoreArch.extTargets). Smulkios detalės – lod 1. */
    /* ---------- Siūlės / apvadai tarp fasado medžiagų (p.exterior.seam; N.Core.facade.seams): aukštų sandūros juosta, cokolio juosta, vertikalūs kampų profiliai ---------- */
    function buildSeams(ctx) {
      const p = ctx.p, F = N.Core && N.Core.facade;
      if (!F || !F.seams || !(p.exterior && p.exterior.seam)) return;
      const S = F.seams(p); if (!S.on || !S.items.length) return;
      const st = F.SEAM_STYLES[S.style], proj = st[4], b = ctx.batch, metal = S.style === 'metal' || S.style === 'alu';
      const m = K.plain(st[2], { roughness: metal ? 0.38 : 0.62, metalness: metal ? 0.55 : 0 }), dk = K.plain(new T.Color(st[2]).multiplyScalar(0.55).getStyle(), { roughness: 0.7 });
      for (const it of S.items) {
        const meta = { stage: 'facade', level: it.li, part: 'facade', baseY: 0, zone: 'seam' };
        const mats = { pn: m, nn: m, end0: m, end1: m, top: m, bot: dk };
        if (it.type === 'corner') {
          const u = it.u, n = it.n, r = 2.2;
          b.obox(meta, it.pt, u, n, -r, r, -r, r + 0.2, K.M(it.z), K.M(it.z + it.h), mats);
          continue;
        }
        const Lw = Math.hypot(it.b[0] - it.a[0], it.b[1] - it.a[1]), u = [(it.b[0] - it.a[0]) / Lw, (it.b[1] - it.a[1]) / Lw], n = it.n, t2 = it.t / 2, hh = it.h;
        const z0 = it.type === 'plinth' ? it.z + 1 : it.z;
        // pagrindinė juosta + apatinė „lašo“ briauna
        b.obox(meta, it.a, u, n, it.s0 + 0.5, it.s1 - 0.5, t2 - 0.4, t2 + proj, K.M(z0 - hh / 2), K.M(z0 + hh / 2), mats);
        b.obox(meta, it.a, u, n, it.s0 + 0.5, it.s1 - 0.5, t2 + proj - 0.01, t2 + proj + 0.9, K.M(z0 - hh / 2), K.M(z0 - hh / 2 + 1.1), { pn: dk, nn: dk, end0: dk, end1: dk, top: dk, bot: dk });
      }
    }
    function buildShutters(ctx) {
      const p = ctx.p, A = N.IsoreArch, ex = p.exterior || {};
      if (!A || (!ex.shutters && !ex.blinds)) return;
      const b = ctx.batch, col = (c, d) => c || d;
      const ids = (cfg, kind) => new Set(cfg && cfg.style ? A.extTargets(p, cfg, kind).map((x) => x.o.id) : []), shIds = ids(ex.shutters, 'shutter'), blIds = ids(ex.blinds, 'blind');
      const run = (kind, cfg) => {
        let list = A.extTargets(p, cfg, kind);
        if (kind === 'blind' && ex.shutters && ex.shutters.closed) list = list.filter((x) => !shIds.has(x.o.id)); // uždarytos langinės uždengia žaliuzę
        if (!list.length) return;
        const base = col(cfg.color, kind === 'shutter' ? '#f1f0ea' : '#3a3d41'), mt = K.plain(base, { roughness: kind === 'shutter' ? 0.62 : 0.5, metalness: kind === 'blind' ? 0.25 : 0 });
        const dk = K.plain(new T.Color(base).multiplyScalar(0.72).getStyle(), { roughness: 0.7 }), seal = K.plain('#1a1b1d', { roughness: 0.9 });
        for (const x of list) {
          const o = x.o, z0 = K.zOf(p, x.li), w = o.w, h = o.h, sill = o.sill != null ? o.sill : 90, t = x.t;
          const Aa = [x.c[0] + x.n[0] * t / 2, x.c[1] + x.n[1] * t / 2], u = x.u, n = x.n;
          const meta = { stage: 'facade', level: x.li, part: 'facade', baseY: 0, zone: kind }, mD = K.lodMeta(meta, 1, kind + ':d');
          const ob = (m2, s0, s1, h0, h1, ya, yb, mats) => b.obox(m2, Aa, u, n, s0, s1, h0, h1, K.M(z0 + ya), K.M(z0 + yb), { pn: mats, nn: mats, end0: mats, end1: mats, top: mats, bot: mats });
          if (kind === 'shutter') {
            const lw = w / 2 + 2, ya = sill - 2, yb = sill + h + 2, closed = !!cfg.closed, h0 = closed ? 5 : 3.6, th = 3.4, st = cfg.style, bo = !closed && blIds.has(o.id) ? 10 : 0; // bo – kai langas turi ir žaliuzę, atidarytos langinės atitraukiamos į šalis
            const leaves = closed ? [[-w / 2 - 2, 0 - 0.4], [0.4, w / 2 + 2]] : [[-w / 2 - lw - 2 - bo, -w / 2 - 2 - bo], [w / 2 + 2 + bo, w / 2 + lw + 2 + bo]];
            const nb = N.Core.facade.extOpenings(p).filter((q) => q !== x && q.li === x.li && q.wall === x.wall).map((q) => { const d = (q.c[0] - x.c[0]) * u[0] + (q.c[1] - x.c[1]) * u[1]; return [d - (q.o.w || 90) / 2 - 8, d + (q.o.w || 90) / 2 + 8]; });
            for (const [s0, s1] of leaves) {
              if (nb.some(([n0, n1]) => s0 < n1 && s1 > n0)) continue; // kaimyninė anga – langinės varčia čia netelpa
              ob(meta, s0 + 0.5, s1 - 0.5, h0, h0 + 1, ya + 0.5, yb - 0.5, dk);                   // pagrindas (lod 0)
              const rail = 4.5, tail = (m2, a0, a1, y0, y1, mm) => ob(m2, a0, a1, h0 + 0.2, h0 + th, y0, y1, mm || mt);
              tail(meta, s0, s0 + rail, ya, yb); tail(meta, s1 - rail, s1, ya, yb); tail(meta, s0 + rail, s1 - rail, ya, ya + 6); tail(meta, s0 + rail, s1 - rail, yb - 6, yb);
              if (st === 'louvre') for (let y = ya + 8; y < yb - 10; y += 4.4) ob(mD, s0 + rail, s1 - rail, h0 + 0.5, h0 + th + 0.5, y, y + 3.2, mt);
              else if (st === 'panel') { const m1 = (ya + yb) / 2, ib = 0.4; for (const [y0, y1] of [[ya + 6, m1 - 3], [m1 + 3, yb - 6]]) { ob(mD, s0 + rail, s1 - rail, h0 + 1.2, h0 + th - 0.6, y0, y1, mt); ob(mD, s0 + rail + 3.5, s1 - rail - 3.5, h0 + th - 0.9, h0 + th + 0.4 + ib, y0 + 3, y1 - 3, dk); } tail(meta, s0 + rail, s1 - rail, m1 - 3, m1 + 3); }
              else if (st === 'batten') { const nb = Math.max(2, Math.round((s1 - s0 - 2 * rail) / 10)), bw = (s1 - s0 - 2 * rail) / nb; for (let i = 0; i < nb; i++) ob(mD, s0 + rail + i * bw + 0.5, s0 + rail + (i + 1) * bw - 0.5, h0 + 0.5, h0 + th - 0.3, ya + 6, yb - 6, mt); ob(mD, s0 + 0.5, s1 - 0.5, h0 + th - 0.4, h0 + th + 0.8, ya + (yb - ya) * 0.14, ya + (yb - ya) * 0.14 + 9, dk); ob(mD, s0 + 0.5, s1 - 0.5, h0 + th - 0.4, h0 + th + 0.8, yb - (yb - ya) * 0.14 - 9, yb - (yb - ya) * 0.14, dk); }
              else { ob(meta, s0 + rail, s1 - rail, h0 + 0.5, h0 + th - 0.6, ya + 6, yb - 6, mt); for (let y = ya + 25; y < yb - 10; y += 22) ob(mD, s0 + rail + 1, s1 - rail - 1, h0 + th - 0.7, h0 + th - 0.3, y, y + 0.8, dk); }
              for (const y of [ya + 14, yb - 22]) ob(mD, closed ? (s0 < 0 ? s0 : s1 - 1) : (s0 < 0 ? s1 - 1 : s0), closed ? (s0 < 0 ? s0 + 1 : s1) : (s0 < 0 ? s1 : s0 + 1), h0 - 0.8, h0 - 0.1, y, y + 8, seal); // vyriai
            }
          } else {
            const st = cfg.style, drop = Math.max(0.1, Math.min(1, cfg.drop != null ? cfg.drop : 0.35)), top = sill + h + 3, bw = st === 'roller' ? 8 : st === 'raffstore' ? 11 : 9, cw = w / 2 + 5;
            ob(meta, -cw, cw, 3, 3 + bw + 2, top, top + bw + 3, mt);                        // kasetė
            ob(mD, -cw - 0.5, cw + 0.5, 3.4, 3 + bw + 2.4, top + bw + 2.5, top + bw + 3.1, dk);
            for (const sg of [-1, 1]) ob(meta, sg < 0 ? -cw : cw - 3.5, sg < 0 ? -cw + 3.5 : cw, 3, 7, sill - 3, top, dk);   // kreiptuvai
            const cur = (h + 6) * drop, yb = top - cur;
            ob(meta, -cw + 3.5, cw - 3.5, 3.4, 5.2, yb, top, mt);                              // užuolaida (lod 0)
            ob(meta, -cw + 3.5, cw - 3.5, 3.1, 6.2, yb - 3, yb, dk);                           // apatinė juosta
            if (st !== 'roller') for (let y = yb + 3; y < top - 2; y += (st === 'zip' ? 6 : 4.6)) ob(mD, -cw + 3.9, cw - 3.9, 5.0, st === 'raffstore' ? 6.2 : 5.5, y, y + 0.8, dk);
          }
        }
      };
      try { if (ex.shutters && ex.shutters.style) run('shutter', ex.shutters); if (ex.blinds && ex.blinds.style) run('blind', ex.blinds); } catch (e) { console.error('3D: langinės / žaliuzės', e); }
    }

    /** Nuovažos prie garažo vartų (N.Core.facade.garageRamps) – betoninė pleištinė nuovaža nuo vartų slenksčio iki žemės. */
    function buildGarageRamps(ctx) {
      const F = N.Core && N.Core.facade;
      if (!F || !F.garageRamps) return;
      const m = K.matOf('out-paving-dark'), edge = K.plain('#9c9c97', { roughness: 0.9 }), b = ctx.batch;
      for (const r of F.garageRamps(ctx.p)) {
        const meta = { stage: 'landscape', level: 0, part: 'siteobj', baseY: 0, zone: 'ramp' };
        const P = (s, d, z) => new T.Vector3(K.M(r.a[0] + r.u[0] * s + r.n[0] * d), K.M(z), K.M(r.a[1] + r.u[1] * s + r.n[1] * d)), h = r.W / 2;
        const slope = new T.Vector3(-r.n[0] * (r.z0 - r.zEnd) / r.L, 1, -r.n[1] * (r.z0 - r.zEnd) / r.L).normalize();
        b.poly(meta, m, [P(-h, 0, r.z0), P(h, 0, r.z0), P(h, r.L, r.zEnd), P(-h, r.L, r.zEnd)], slope);
        b.poly(meta, edge, [P(-h, 0, r.z0), P(-h, r.L, r.zEnd), P(-h, 0, r.zEnd - 1)], new T.Vector3(-r.u[0], 0, -r.u[1]));
        b.poly(meta, edge, [P(h, 0, r.z0), P(h, 0, r.zEnd - 1), P(h, r.L, r.zEnd)], new T.Vector3(r.u[0], 0, r.u[1]));
      }
    }

    class Builder {
      constructor(ctx, a, v, spec) {
        this.ctx = ctx; this.a = a; this.v = v; this.pr = v.p; this.spec = spec; this.p = ctx.p; this.b = ctx.batch;
        this.z0 = K.zOf(this.p, a.level);
        this.meta = { stage: 'roof', level: a.level, part: a.level < N.topLevel(this.p) ? 'exproof' : 'roof', baseY: 0, zone: 'arch:' + a.type, pick: a.itemId ? { kind: 'item', id: a.itemId } : { kind: 'arch', id: a.id } };
        this.mD = K.lodMeta(this.meta, 1, 'arch:' + a.type + ':d');
        this.u = a.u; this.n = a.n; this.A = a.a;
        const ex = this.p.exterior || {};
        this.facM = K.matOf(a.level >= 1 && ex.upper ? ex.upper : ex.facade);
        const cov = N.MAT[(this.p.roof || {}).cover] && !N.MAT[this.p.roof.cover].flat ? N.MAT[this.p.roof.cover] : N.MAT['roof-seam-graphite'] || N.MAT['roof-concrete-graphite'];
        this.cov = cov; this.coverM = K.matOf(cov.id); K.regCover(this.coverM, cov);
        this.steel = K.plain(this.pr.rc || '#2f3338', { metalness: 0.55, roughness: 0.4 });
        this.dark = K.plain('#26282b', { roughness: 0.7 });
        this.fascia = K.plain('#3a3d41', { roughness: 0.6 });
        this.under = K.matOf('roof-under');
        this.wood = K.plain(this.pr.rc && /^#8|^#5/.test(this.pr.rc) ? this.pr.rc : '#8a6a46', { roughness: 0.75 });
        this.deck = K.matOf('out-deck-grey');
      }
      // vietinė sistema: s išilgai sienos (cm nuo kairio kampo), h į išorę (cm nuo sienos paviršiaus), y cm virš pirmo aukšto grindų
      V(s, h, y) { const A = this.A, u = this.u, n = this.n; return new T.Vector3(K.M(A[0] + u[0] * s + n[0] * h), K.M(this.z0 + y), K.M(A[1] + u[1] * s + n[1] * h)); }
      box(s0, s1, h0, h1, y0, y1, mat, m) { const mt = mat || this.steel; this.b.obox(m || this.meta, this.A, this.u, this.n, s0, s1, h0, h1, K.M(this.z0 + y0), K.M(this.z0 + y1), { pn: mt, nn: mt, end0: mt, end1: mt, top: mt, bot: mt }); }
      tube(s0, h0, y0, s1, h1, y1, r, mat) { K.pipeTube(this.b, this.mD, mat || this.steel, this.V(s0, h0, y0), this.V(s1, h1, y1), K.M(r)); }
      poly(mat, pts, want, m) { this.b.poly(m || this.meta, mat, pts, want || new T.Vector3(this.n[0], 0, this.n[1])); }
      slab(pts, thick, topM, botM, edgeM) { K.roofSlab(this.b, this.meta, pts, K.M(thick), topM, botM || this.under, edgeM || this.fascia); }
      rail(a, u, nn, s0, s1, h, y0, y1, style, color, noRail) { this.ctx.glassPanels.push({ a, u, nn, s0, s1, h, y0: K.M(this.z0 + y0), y1: K.M(this.z0 + y1), level: this.a.level, part: 'exproof', stage: 'roof', style, color, noRail }); }
      ground(s, h) { const A = this.A; try { const g = N.Terrain && N.Terrain.ground ? N.Terrain.ground(this.p, A[0] + this.u[0] * s + this.n[0] * h, A[1] + this.u[1] * s + this.n[1] * h) : -45; return isFinite(g) ? g : -45; } catch (e) { return -45; } }
      run() { this[this.a.type](); }

      /* ---------- bendri stogų dariniai (s0..s1 per sieną, h0..h1 į išorę) ---------- */
      roof(kind, s0, s1, h0, h1, yWall, yFree, o) {
        o = o || {};
        const th = o.thick || 9, ov = o.ov != null ? o.ov : 12, cm = this.coverM;
        const topM = o.mat || cm, S0 = s0 - ov, S1 = s1 + ov, H1 = h1 + ov, mid = (s0 + s1) / 2, hm = (h0 + h1) / 2;
        const metal = o.metal ? K.plain(o.metal, { metalness: 0.55, roughness: 0.4 }) : null, tm = metal || topM;
        if (kind === 'flat') {
          this.slab([this.V(S0, h0 - 4, yFree), this.V(S1, h0 - 4, yFree), this.V(S1, H1, yFree), this.V(S0, H1, yFree)], th, o.green ? K.matOf('roof-green') : tm, this.under, this.fascia);
        } else if (kind === 'shed') {
          this.slab([this.V(S0, h0 - 4, yWall), this.V(S1, h0 - 4, yWall), this.V(S1, H1, yFree), this.V(S0, H1, yFree)], th, tm, this.under, this.fascia);
        } else if (kind === 'gable') { // kraigas statmenas sienai (frontonas į fasadą)
          const yR = yWall + (o.rise || 55);
          this.slab([this.V(S0, h0 - 4, yWall), this.V(mid, h0 - 4, yR), this.V(mid, H1, yR), this.V(S0, H1, yWall)], th, tm, this.under, this.fascia);
          this.slab([this.V(S1, h0 - 4, yWall), this.V(mid, h0 - 4, yR), this.V(mid, H1, yR), this.V(S1, H1, yWall)], th, tm, this.under, this.fascia);
          this.poly(this.wood, [this.V(s0, h1, yWall), this.V(s1, h1, yWall), this.V(mid, h1, yR)], new T.Vector3(this.n[0], 0, this.n[1]));
        } else if (kind === 'hip') {
          const yR = yWall + (o.rise || 50), ra = Math.min((s1 - s0), (h1 - h0)) / 2, w2 = Math.max(0, (s1 - s0) / 2 - ra);
          const P = (s, h, y) => this.V(s, h, y);
          this.slab([P(S0, h0 - 4, yWall), P(S1, h0 - 4, yWall), P(mid + w2, hm, yR), P(mid - w2, hm, yR)], 7, tm, this.under, this.fascia);
          this.slab([P(S1, h0 - 4, yWall), P(S1, H1, yWall), P(mid + w2, hm, yR)], 7, tm, this.under, this.fascia);
          this.slab([P(S1, H1, yWall), P(S0, H1, yWall), P(mid - w2, hm, yR), P(mid + w2, hm, yR)], 7, tm, this.under, this.fascia);
          this.slab([P(S0, H1, yWall), P(S0, h0 - 4, yWall), P(mid - w2, hm, yR)], 7, tm, this.under, this.fascia);
        } else if (kind === 'arch') { // lenkta per sieną: segmentai
          const n = 7, rise = o.rise || 45, yy = (i) => yWall + rise * Math.sin((i / n) * Math.PI);
          for (let i = 0; i < n; i++) { const sa = S0 + ((S1 - S0) * i) / n, sb = S0 + ((S1 - S0) * (i + 1)) / n; this.slab([this.V(sa, h0 - 4, yy(i)), this.V(sb, h0 - 4, yy(i + 1)), this.V(sb, H1, yy(i + 1)), this.V(sa, H1, yy(i))], 6, tm, this.under, this.fascia); }
        } else if (kind === 'glass') {
          const q = [this.V(S0, h0 - 2, yWall), this.V(S1, h0 - 2, yWall), this.V(S1, H1, yFree), this.V(S0, H1, yFree)];
          const gm = { stage: 'roof', level: this.a.level, part: 'exproof', baseY: 0, shadow: false };
          const nn = new T.Vector3(0, 1, 0);
          this.b.poly(gm, K.MATS.glass(), q, nn); this.b.poly(gm, K.MATS.glass(), q.slice().reverse(), nn.clone().negate());
          const fr = metal || this.steel, nb = Math.max(2, Math.round((s1 - s0) / 90));
          this.box(S0, S0 + 3, h0 - 2, H1, Math.min(yWall, yFree) - 3, Math.max(yWall, yFree), fr, this.mD);
          this.box(S1 - 3, S1, h0 - 2, H1, Math.min(yWall, yFree) - 3, Math.max(yWall, yFree), fr, this.mD);
          for (let i = 1; i < nb; i++) { const s = S0 + ((S1 - S0) * i) / nb; this.tube(s, h0 - 2, yWall + 1, s, H1, yFree + 1, 1.6, fr); }
          this.box(S0, S1, H1 - 4, H1, yFree - 4, yFree + 1, fr, this.mD);
        }
      }
      /** Atramos: posts4 | columns | brackets | piers | posts (n stulpų ties priekine briauna) */
      supports(kind, s0, s1, h0, h1, yTop, o) {
        o = o || {}; const st = o.mat || this.steel, wd = this.pr.wood ? this.wood : null;
        const mk = (s, h, r, m) => { const gy = Math.min(this.z0 + 0, this.ground(s, h) + (this.a.level < 1 ? 0 : 0)); const bot = this.a.level < 1 ? this.ground(s, h) - this.z0 : -30; this.tube(s, h, bot, s, h, yTop, r, m); };
        if (kind === 'columns') { mk(s0 + 12, h1 - 12, 7, K.plain('#e8e6df', { roughness: 0.6 })); mk(s1 - 12, h1 - 12, 7, K.plain('#e8e6df', { roughness: 0.6 })); }
        else if (kind === 'posts4') { for (const [s, h] of [[s0 + 8, h1 - 8], [s1 - 8, h1 - 8], [s0 + 8, h0 + 8], [s1 - 8, h0 + 8]]) { const bot = this.a.level < 1 ? this.ground(s, h) - this.z0 : -30; this.box(s - 6, s + 6, h - 6, h + 6, bot, yTop, wd || st); } }
        else if (kind === 'piers') { for (const s of [s0 + 14, s1 - 14]) { const bot = this.a.level < 1 ? this.ground(s, h1 - 14) - this.z0 : -30; this.box(s - 18, s + 18, h1 - 32, h1 + 4, bot, yTop - 8, this.facM); this.box(s - 22, s + 22, h1 - 36, h1 + 8, yTop - 8, yTop - 2, K.plain('#9c9c97', { roughness: 0.85 })); } }
        else if (kind === 'brackets') { for (const s of [s0 + (s1 - s0) * 0.1, s1 - (s1 - s0) * 0.1]) { this.tube(s, 0, yTop - 70, s, h1 - 6, yTop - 6, 2.2, st); this.box(s - 2, s + 2, 0, 5, yTop - 78, yTop - 66, st, this.mD); } }
        else if (kind === 'posts') { const n = Math.max(2, Math.ceil((s1 - s0) / 250) + 1); for (let i = 0; i < n; i++) { const s = s0 + 10 + ((s1 - s0 - 20) * i) / (n - 1), bot = this.a.level < 1 ? this.ground(s, h1 - 8) - this.z0 : -30; this.box(s - 5, s + 5, h1 - 14, h1 - 4, bot, yTop, wd || st); } }
      }

      /* ---------- Balkonas ---------- */
      balcony() {
        const { a, pr } = this, w = a.w, d = a.d, y = a.y || 0, H = 105, A = this.A;
        const fascia = this.facM;
        if (pr.slab === 'timber') { this.box(0, w, 0, d, y - 12, y - 4, K.plain('#5a4a3a', { roughness: 0.8 })); this.box(0, w, 0, d, y - 4, y, K.matOf('out-deck')); }
        else if (pr.slab === 'steel') { this.box(0, w, 0, d, y - 10, y - 3, this.dark); this.box(0, w, 0, d, y - 3, y, K.plain('#4a4d52', { metalness: 0.5, roughness: 0.5 })); for (let s = 6; s < w; s += 12) this.box(s - 0.4, s + 0.4, 0, d, y - 3.2, y + 0.1, this.dark, this.mD); }
        else if (pr.slab === 'glassfloor') { this.box(0, w, 0, 6, y - 10, y, this.steel); this.box(0, w, d - 6, d, y - 10, y, this.steel); this.box(0, 6, 0, d, y - 10, y, this.steel); this.box(w - 6, w, 0, d, y - 10, y, this.steel); const gm = { stage: 'roof', level: a.level, part: 'exproof', baseY: 0, shadow: false }; this.b.poly(gm, K.MATS.glass(), [this.V(6, 6, y - 1), this.V(w - 6, 6, y - 1), this.V(w - 6, d - 6, y - 1), this.V(6, d - 6, y - 1)], new T.Vector3(0, 1, 0)); }
        else if (pr.slab === 'stone') { this.box(0, w, 0, d, y - 22, y - 8, fascia); this.box(0, w, 0, d, y - 8, y, K.matOf('fac-stone')); }
        else { this.box(0, w, 0, d, y - 22, y - 4, fascia, this.meta); this.box(0, w, 0, d, y - 4, y, this.deck); }
        this.supports(pr.sup === 'cantilever' ? 'none' : pr.sup, 0, w, 0, d, y - 4, { mat: this.steel });
        const rc = pr.rc || undefined;
        const g = (aa, uu, nn, s1, h) => this.rail(aa, uu, nn, 0, s1, h, y + 3, y + H, pr.rail === 'solid' ? 'glass' : pr.rail === 'glass' ? (pr.frameless ? 'glass' : null) : pr.rail, rc, pr.frameless || (pr.rail === 'glass' && !pr.handrail && !pr.rc));
        const R = pr.rail;
        if (R === 'solid') {
          for (const [s0, s1, h0, h1] of [[0, w, d - 8, d], [0, 8, 0, d], [w - 8, w, 0, d]]) this.box(s0, s1, h0, h1, y, y + 100, this.facM);
          this.box(-2, w + 2, d - 10, d + 2, y + 100, y + 106, K.plain('#9c9c97', { roughness: 0.8 })); this.box(-2, 10, -2, d + 2, y + 100, y + 106, K.plain('#9c9c97', { roughness: 0.8 })); this.box(w - 10, w + 2, -2, d + 2, y + 100, y + 106, K.plain('#9c9c97', { roughness: 0.8 }));
        } else {
          const gl = (R === 'glass'), style = gl ? 'glass' : R;
          const mk = (aa, uu, nn, s1, h) => this.ctx.glassPanels.push({ a: aa, u: uu, nn, s0: 0, s1, h, y0: K.M(this.z0 + y + 3), y1: K.M(this.z0 + y + H), level: a.level, part: 'exproof', stage: 'roof', style: gl && !pr.handrail && !pr.frameless ? undefined : style, color: rc, noRail: gl && pr.frameless });
          mk(A, this.u, this.n, w, d - 3); mk(A, this.n, this.u, d, 3); mk([A[0] + this.u[0] * w, A[1] + this.u[1] * w], this.n, this.u, d, -3);
        }
      }
      /* ---------- Prancūziškas balkonas ---------- */
      juliet() {
        const { a, pr } = this, w = a.w, d = Math.max(8, a.d), y = a.y || 0, H = a.h || 105, A = this.A, rc = pr.rc;
        const gl = pr.rail === 'glass', mk = (aa, uu, nn, s1, h) => this.ctx.glassPanels.push({ a: aa, u: uu, nn, s0: 0, s1, h, y0: K.M(this.z0 + y + 8), y1: K.M(this.z0 + y + H), level: a.level, part: 'exproof', stage: 'roof', style: gl ? 'glass' : pr.rail, color: rc, noRail: gl && pr.frameless });
        mk(A, this.u, this.n, w, d - 2); mk(A, this.n, this.u, d, 2); mk([A[0] + this.u[0] * w, A[1] + this.u[1] * w], this.n, this.u, d, -2);
        this.box(-2, w + 2, 0, d + 4, y, y + 4, K.plain('#9c9c97', { roughness: 0.8 }));            // slenkstis / apatinė juosta
        if (pr.scroll) for (let s = 12; s < w - 8; s += 28) this.tube(s, d, y + 20, s + 10, d + 2, y + 60, 1.2, this.steel);
        if (pr.planter) { this.box(0, w, d - 2, d + 22, y + 4, y + 26, K.plain('#3a3d41', { roughness: 0.6 })); this.box(2, w - 2, d, d + 20, y + 26, y + 30, K.plain('#3d5a2f', { roughness: 1 }), this.mD); }
      }
      /* ---------- Erkeris ---------- */
      bay() {
        const { a, pr } = this, w = a.w, d = a.d, y0 = a.y || 0, floors = a.floors || pr.floors || 1, roofT = a.roof || pr.roof, glassT = a.glass || pr.glass;
        let H = a.h || 250;
        // S28 (kritika 22:40): dviejų aukštų erkeris be aiškiai nurodyto aukščio (≤ 3 m) – visa aukštų suma, kad stogas nenusileistų ant 2 a. langų
        if (floors === 2 && H <= 300) { const L1 = N.getLevel(this.p, a.level || 0), L2 = N.getLevel(this.p, (a.level || 0) + 1); if (L1) H = (L1.height || 0) + (L1.slab || 0) + (L2 ? (L2.height || 0) + (L2.slab || 0) : (L1.height || 0) + (L1.slab || 0)) - 30; }
        const frame = K.plain(this.p.exterior.frame || '#2f3338', { roughness: 0.45 }), full = glassT === 'full', gm = { stage: 'roof', level: a.level, part: 'exproof', baseY: 0, shadow: false };
        const trap = a.trap != null ? Math.max(0, Math.min(w / 2 - 20, +a.trap)) : Math.min(70, w * 0.25);
        let poly;
        if (pr.shape === 'trap') poly = [[0, 0], [trap, d], [w - trap, d], [w, 0]];
        else if (pr.shape === 'round') { poly = []; const m = 7; for (let i = 0; i <= m; i++) { const th = Math.PI * (i / m); poly.push([w / 2 - Math.cos(th) * (w / 2), Math.sin(th) * d]); } }
        else poly = [[0, 0], [0, d], [w, d], [w, 0]];
        if (pr.shape === 'box') poly = [[0, 0], [0, d], [w, d], [w, 0]];
        const Hf = floors === 2 ? H / 2 : H, sill = a.sill != null ? +a.sill : full ? 12 : y0 > 0 ? 5 : 90, lintel = a.lintel != null ? Math.min(Hf - 3, +a.lintel) : Hf - 25, yb = y0;
        const tot = [], pcx = poly.reduce((q, r) => q + r[0], 0) / poly.length, pcy = poly.reduce((q, r) => q + r[1], 0) / poly.length;
        for (let f = 0; f < floors; f++) {
          const yo = yb + f * Hf, ys = yo + sill, yl = yo + lintel;
          // grindų / perdangos juosta
          this.slabPoly(poly, yo - 14 + (f ? 0 : 0), yo, this.facM);
          for (let i = 0; i < poly.length - 1; i++) {
            const A0 = poly[i], B0 = poly[i + 1], len = Math.hypot(B0[0] - A0[0], B0[1] - A0[1]);
            if (len < 5 || (A0[1] === 0 && B0[1] === 0)) continue;
            const e = [(B0[0] - A0[0]) / len, (B0[1] - A0[1]) / len], mx = (A0[0] + B0[0]) / 2, my = (A0[1] + B0[1]) / 2;
            const flip = (e[1] * (mx - pcx) - e[0] * (my - pcy)) >= 0 ? 1 : -1, nn = this.worldN(e[1] * flip, -e[0] * flip);
            const P = (t, yy) => this.V(A0[0] + e[0] * t, A0[1] + e[1] * t, yy);
            if (ys - yo > 8) this.b.poly(this.meta, this.facM, [P(0, yo), P(len, yo), P(len, ys), P(0, ys)], nn);
            if (yo + Hf - yl > 3) this.b.poly(this.meta, this.facM, [P(0, yl), P(len, yl), P(len, yo + Hf), P(0, yo + Hf)], nn);
            this.b.poly(gm, K.MATS.glass(), [P(2, ys), P(len - 2, ys), P(len - 2, yl), P(2, yl)], nn);
            const nm = Math.max(1, Math.round(len / (full ? 130 : 75)));
            for (let k = 0; k <= nm; k++) { const t0 = (len * k) / nm; this.tube2(A0, e, t0, ys, yl, 2.4, frame, flip); }
            this.hbar(A0, e, len, ys, 3, frame, flip); this.hbar(A0, e, len, yl - 3, 3, frame, flip);
          }
          tot.push(yo + Hf);
        }
        // stogas
        const yT = yb + Hf * floors, pts = (yy) => poly.map((q) => this.V(q[0], q[1], yy));
        const rcv = pr.rc ? K.plain(pr.rc, { metalness: 0.4, roughness: 0.5 }) : this.coverM;
        const cx = poly.reduce((s, q) => s + q[0], 0) / poly.length, cy = poly.reduce((s, q) => s + q[1], 0) / poly.length;
        if (roofT === 'flat' || !roofT) this.slab(poly.map((q, i) => this.V(q[0] + (q[0] > cx ? 8 : -8), q[1] + (q[1] > cy ? 8 : -2), yT + 10)), 10, this.coverM, this.under, this.fascia);
        else if (roofT === 'shed') this.slab([this.V(-8, -4, yT + 30), this.V(w + 8, -4, yT + 30), this.V(w + 8, d + 10, yT + 4), this.V(-8, d + 10, yT + 4)], 8, this.coverM, this.under, this.fascia);
        else if (roofT === 'gable') { const m = w / 2; this.slab([this.V(-8, -4, yT + 6), this.V(m, -4, yT + 60), this.V(m, d + 10, yT + 60), this.V(-8, d + 10, yT + 6)], 7, this.coverM, this.under, this.fascia); this.slab([this.V(w + 8, -4, yT + 6), this.V(m, -4, yT + 60), this.V(m, d + 10, yT + 60), this.V(w + 8, d + 10, yT + 6)], 7, this.coverM, this.under, this.fascia); this.poly(this.facM, [this.V(0, d + 4, yT), this.V(w, d + 4, yT), this.V(m, d + 4, yT + 56)], this.worldN(0, 1)); }
        else { // hip / dome: į viršūnę
          const rise = roofT === 'dome' ? 95 : 65, ap = this.V(cx, cy, yT + rise);
          const ring = poly.map((q) => this.V(cx + (q[0] - cx) * 1.1, cy + (q[1] - cy) * 1.1 + (q[1] > cy ? 4 : -2), yT + 6));
          const mid = roofT === 'dome' ? poly.map((q) => this.V(cx + (q[0] - cx) * 0.62, cy + (q[1] - cy) * 0.62, yT + rise * 0.72)) : null;
          for (let i = 0; i < poly.length; i++) {
            const j = (i + 1) % poly.length; if (i === poly.length - 1 && !(pr.shape === 'round')) { /* uždarymas per sieną */ }
            if (j === 0 && Math.abs(poly[i][1]) < 1 && Math.abs(poly[0][1]) < 1) continue;
            if (mid) { this.slab([ring[i], ring[j], mid[j], mid[i]], 6, rcv, this.under, this.fascia); this.slab([mid[i], mid[j], ap], 6, rcv, this.under, this.fascia); }
            else this.slab([ring[i], ring[j], ap], 6, rcv, this.under, this.fascia);
          }
        }
        // 1 aukšto erkeris ant žemės: cokolis
        if (a.level < 1 && y0 <= 0.5 && !pr.corbel) { const gy = this.ground(w / 2, d / 2) - this.z0; this.slabPoly(poly, gy, -2, this.facM, 2); }
        else if (pr.corbel) for (const s of [w * 0.2, w * 0.8]) this.tube(s, 0, yb - 60, s, d * 0.8, yb - 12, 3, this.steel);
      }
      worldN(nx, ny) { const u = this.u, n = this.n; return new T.Vector3(u[0] * nx + n[0] * ny, 0, u[1] * nx + n[1] * ny); }
      slabPoly(poly, y0, y1, mat, grow) { const g = grow || 0, cx = poly.reduce((s, q) => s + q[0], 0) / poly.length, cy = poly.reduce((s, q) => s + q[1], 0) / poly.length; const pts = poly.map((q) => this.V(q[0] + Math.sign(q[0] - cx) * g, q[1] + Math.sign(q[1] - cy) * g, y1)); const th = Math.abs(y1 - y0); K.roofSlab(this.b, this.meta, pts, K.M(th), mat, mat, mat); }
      tube2(A0, e, t0, y0, y1, w, mat, flip) { this.box2(A0, e, t0 - w / 2, t0 + w / 2, y0, y1, w * 0.9, mat, flip); }
      hbar(A0, e, len, y, hh, mat, flip) { this.box2(A0, e, 0, len, y, y + hh, 3, mat, flip); }
      /** Dėžė ant poligono briaunos (A0 + e·t), storis ± iš išorės pusės */
      box2(A0, e, t0, t1, y0, y1, th, mat, flip) {
        const no = [e[1] * flip, -e[0] * flip], P = (t, k, y) => this.V(A0[0] + e[0] * t + no[0] * k, A0[1] + e[1] * t + no[1] * k, y), m = this.mD;
        const c = [P(t0, 0, y0), P(t1, 0, y0), P(t1, th, y0), P(t0, th, y0), P(t0, 0, y1), P(t1, 0, y1), P(t1, th, y1), P(t0, th, y1)];
        const wn = this.worldN(no[0], no[1]);
        this.b.poly(m, mat, [c[3], c[2], c[6], c[7]], wn); this.b.poly(m, mat, [c[4], c[5], c[6], c[7]], new T.Vector3(0, 1, 0)); this.b.poly(m, mat, [c[0], c[1], c[5], c[4]], wn.clone().negate());
        this.b.poly(m, mat, [c[0], c[3], c[7], c[4]], this.worldN(-e[0], -e[1])); this.b.poly(m, mat, [c[1], c[2], c[6], c[5]], this.worldN(e[0], e[1]));
      }
      /* ---------- Prieangis ---------- */
      porch() {
        const { a, pr } = this, w = a.w, d = a.d, H = a.h || 260, y = 0, rc = pr.rc, stepM = K.plain('#b9b7b1', { roughness: 0.9 });
        this.box(0, w, 0, d, y - 14, y, stepM); this.box(w * 0.1, w * 0.9, d, d + 28, y - 28, y - 14, stepM, this.mD);
        const kind = pr.roof, yw = H, yf = H - (kind === 'flat' ? 0 : 28);
        const o = { metal: rc && !pr.wood ? rc : null, green: pr.green };
        this.supports(pr.sup === 'none' ? 'none' : pr.sup, 0, w, 0, d, H - 8, { mat: pr.rc ? K.plain(pr.rc, { metalness: 0.5, roughness: 0.4 }) : this.steel });
        if (kind === 'gable' || kind === 'hip') { o.rise = 45; this.roof(kind, 0, w, 0, d, H, H, o); }
        else if (kind === 'arch') this.roof('arch', 0, w, 0, d, H - 6, H, { rise: 38, metal: rc });
        else if (kind === 'glass') this.roof('glass', 0, w, 0, d, H, H - 26, { metal: rc || '#2f3338' });
        else if (kind === 'shed') this.roof('shed', 0, w, 0, d, H + 8, H - 24, o);
        else this.roof('flat', 0, w, 0, d, H, H, o);
        if (pr.slat) for (let s = 6; s < w; s += 14) this.box(s - 2.5, s + 2.5, 2, d, H - 14, H - 8, this.wood, this.mD);
        if (pr.wood) for (let k = 0; k < 7; k++) this.tube(w * (k / 6), d, H - 4, w * (k / 6), d + 14, H - 14, 2, this.wood);
        // šonai: du šviestuvai prie durų jau yra; sieninė šoninė apdaila nereikalinga
      }
      /* ---------- Pergolė ---------- */
      pergola() {
        const { a, pr } = this, w = a.w, d = a.d, H = a.h || 260, fm = pr.frame === 'wood' ? this.wood : K.plain(pr.rc || '#2f3338', { metalness: pr.frame === 'alu' ? 0.7 : 0.5, roughness: 0.4 }), top = pr.top;
        const bot = this.a.level < 1 ? 0 : 0;
        const posts = pr.posts || 2;
        const pl = [[w - 10, d - 10], [10, d - 10]]; if (posts >= 4) pl.push([w - 10, 10 + 0], [10, 10]);
        if (posts >= 4) { pl.length = 0; pl.push([10, d - 10], [w - 10, d - 10], [10, 10], [w - 10, 10]); }
        if (posts === 2) { pl.length = 0; pl.push([10, d - 10], [w - 10, d - 10]); }
        // ilga pergolė: tarpiniai stulpai, kad sijos tarpatramis būtų ≤ 4 m
        for (let i = 1, n = w > 650 ? Math.ceil((w - 20) / 400) : 1; i < n; i++) { const s = 10 + ((w - 20) * i) / n; pl.push([s, d - 10]); if (posts >= 4) pl.push([s, 10]); }
        for (const [s, h] of pl) this.box(s - 6, s + 6, h - 6, h + 6, this.ground(s, h) - this.z0, H, fm);
        // atrama prie sienos – sija
        this.box(0, w, 0, 10, H - 18, H - 2, fm);
        this.box(0, w, d - 14, d + 2, H - 18, H - 2, fm);
        if (posts >= 4) this.box(-2, 12, 0, d, H - 18, H - 2, fm, this.mD), this.box(w - 12, w + 2, 0, d, H - 18, H - 2, fm, this.mD);
        if (top === 'slats' || top === 'lattice') {
          const st = top === 'lattice' ? 9 : 24; for (let s = 4; s < w; s += st) this.box(s - 2.5, s + 2.5, -2, d + 4, H - 2, H + 5, fm, this.mD);
          if (top === 'lattice') for (let h = 6; h < d; h += 18) this.box(0, w, h - 1.2, h + 1.2, H + 5, H + 8, fm, this.mD);
        } else if (top === 'louvres') { const n = Math.floor(w / 17); for (let i = 0; i < n; i++) { const s = 6 + i * 17; this.poly(fm, [this.V(s, 4, H + 4), this.V(s + 14, 4, H + 12), this.V(s + 14, d, H + 12), this.V(s, d, H + 4)], new T.Vector3(0, 1, 0), this.mD); this.poly(fm, [this.V(s, 4, H + 3.5), this.V(s, d, H + 3.5), this.V(s + 14, d, H + 11.5), this.V(s + 14, 4, H + 11.5)], new T.Vector3(0, -1, 0), this.mD); } }
        else if (top === 'glass') { this.roof('glass', 0, w, 0, d, H + 4, H - 8, { metal: pr.rc || '#2f3338', ov: 0 }); if (pr.poly) { /* polikarbonatas – tas pats skaidrus paviršius */ } }
        else if (top === 'fabric') { this.slab([this.V(0, 0, H + 2), this.V(w, 0, H + 2), this.V(w, d, H - 10), this.V(0, d, H - 10)], 1.5, K.plain(pr.rc || '#e6dfd0', { roughness: 0.95 }), K.plain(pr.rc || '#e6dfd0', { roughness: 0.95 }), K.plain(pr.rc || '#e6dfd0', { roughness: 0.95 })); }
        if (pr.sideglass) { const gm = { stage: 'roof', level: a.level, part: 'exproof', baseY: 0, shadow: false }; this.b.poly(gm, K.MATS.glass(), [this.V(w, 6, 0), this.V(w, d - 6, 0), this.V(w, d - 6, H - 20), this.V(w, 6, H - 20)], this.worldN(1, 0)); this.b.poly(gm, K.MATS.glass(), [this.V(w, 6, 0), this.V(w, 6, H - 20), this.V(w, d - 6, H - 20), this.V(w, d - 6, 0)], this.worldN(-1, 0)); }
        // grindys – terasos lentos po pergole
        this.box(-10, w + 10, 0, d + 10, -3, 0.5, K.matOf('out-deck'), this.meta);
      }
      /* ---------- Stoginė ---------- */
      /* ---------- Kolonada (fasado ar prieangio kolonos): kolonos + sija / karnizas / frontonas ---------- */
      colonnade() {
        const { a, pr } = this, w = a.w, d = a.d, H = a.h || 290, n = Math.max(1, Math.min(14, Math.round(a.cols || pr.n || 3))), kind = pr.col, rc = pr.rc || '#f1f0ea', big = !!(pr.big || a.cols || a.cd), cdv = +a.cd > 0 ? +a.cd : (+pr.cd > 0 && big ? +pr.cd : 0), bal = !!(a.bal != null ? a.bal : pr.bal);
        const cm = kind === 'brick' ? K.matOf('fac-brick-red') : kind === 'steel' ? K.plain(rc, { metalness: 0.55, roughness: 0.4 }) : kind === 'timber' ? K.plain(rc, { roughness: 0.75 }) : K.plain(rc, { roughness: 0.85 });
        const bm = pr.beam === 'steel' ? cm : pr.beam === 'timber' ? cm : K.plain(rc, { roughness: 0.85 });
        const hc = kind === 'pilaster' ? d / 2 : d - Math.max(18, cdv ? cdv * 0.7 : 0), r = cdv ? cdv / 2 : kind === 'steel' ? 4.5 : kind === 'doric' ? 17 : 15, half = cdv ? cdv / 2 : kind === 'steel' ? 4.5 : kind === 'timber' ? 8 : kind === 'brick' ? 21 : kind === 'pilaster' ? 14 : 17;
        const round = kind === 'round' || kind === 'doric', beamH = big ? Math.max(28, Math.min(80, H * 0.1)) : 28, yTop = H - beamH;
        const xs = []; for (let i = 0; i < n; i++) { const xc = n === 1 ? w / 2 : big ? r + ((w - 2 * r) * i) / (n - 1) : 30 + ((w - 60) * i) / (n - 1); if (pr.twin) xs.push(xc - 20, xc + 20); else xs.push(xc); }
        for (const xc of xs) {
          const y0 = 0;
          if (kind === 'pilaster') { this.box(xc - half, xc + half, 0, d, 10, yTop - 6, cm); this.box(xc - half - 3, xc + half + 3, 0, d + 3, 0, 10, cm); this.box(xc - half - 3, xc + half + 3, 0, d + 3, yTop - 6, yTop, cm); continue; }
          this.box(xc - r * 1.35, xc + r * 1.35, hc - r * 1.35, hc + r * 1.35, y0, y0 + 12, cm); // pjedestalas
          if (round) {
            K.pipeTube(this.b, this.meta, cm, this.V(xc, hc, y0 + 12), this.V(xc, hc, yTop - 10), K.M(kind === 'doric' ? r : r * 0.95));
            if (kind === 'doric') for (let k = 0; k < 6; k++) { const an = (k / 6) * Math.PI * 2; this.box(xc + Math.cos(an) * r * 0.98 - 1, xc + Math.cos(an) * r * 0.98 + 1, hc + Math.sin(an) * r * 0.98 - 1, hc + Math.sin(an) * r * 0.98 + 1, y0 + 20, yTop - 20, K.plain(new T.Color(rc).multiplyScalar(0.86).getStyle(), { roughness: 0.9 }), this.mD); }
          } else this.box(xc - half, xc + half, hc - half, hc + half, y0 + 12, yTop - 10, cm);
          const c = (round ? r : half) * 1.4;
          this.box(xc - c, xc + c, hc - c, hc + c, yTop - 10, yTop, cm); // kapitelis
        }
        // sija / architravas
        this.box(-6, w + 6, 0, d + 2, yTop, H, bm);
        if (pr.beam === 'cornice' || pr.beam === 'pediment') this.box(-14, w + 14, 0, d + 10, H, H + 8, bm);
        if (bal) { // balkonas virš portiko: plokštė, išsikišusi į priekį, + turėklai (stulpeliai, porankis, strypai)
          const db = d + 30, rm = this.dark, rail = (x0, d0, x1, d1) => { const L = Math.hypot(x1 - x0, d1 - d0), k = Math.max(2, Math.round(L / 12)); for (let q = 0; q <= k; q++) { const xx = x0 + (x1 - x0) * q / k, dd = d0 + (d1 - d0) * q / k; this.box(xx - 1, xx + 1, dd - 1, dd + 1, H + 8, H + 98, rm); } this.box(Math.min(x0, x1) - 2.5, Math.max(x0, x1) + 2.5, Math.min(d0, d1) - 2.5, Math.max(d0, d1) + 2.5, H + 98, H + 104, rm); };
          this.box(-14, w + 14, 0, db, H + 8, H + 16, bm); rail(-12, db - 2, w + 12, db - 2); rail(-12, 2, -12, db - 2); rail(w + 12, 2, w + 12, db - 2);
        }
        if (pr.beam === 'pediment') {
          const rise = a.rise > 0 ? +a.rise : big ? Math.min(220, w * 0.14) : Math.min(80, w * 0.16), mid = w / 2, covM = this.coverM;
          this.slab([this.V(-15.5, 1, H + 8), this.V(-15.5, d + 11.5, H + 8), this.V(mid, d + 11.5, H + 8 + rise), this.V(mid, 1, H + 8 + rise)], 6, covM, this.under, this.fascia);
          this.slab([this.V(w + 15.5, d + 11.5, H + 8), this.V(w + 15.5, 1, H + 8), this.V(mid, 1, H + 8 + rise), this.V(mid, d + 11.5, H + 8 + rise)], 6, covM, this.under, this.fascia);
          this.poly(bm, [this.V(-12, d + 10.6, H + 8.5), this.V(w + 12, d + 10.6, H + 8.5), this.V(mid, d + 10.6, H + 8 + rise - 4)]);
        } else if (pr.beam === 'plain' || pr.beam === 'steel' || pr.beam === 'timber') this.box(-8, w + 8, 0, d + 6, H, H + 5, this.dark);
        // grindys po kolonada
        const g0 = Math.min(this.ground(0, d + 8), this.ground(w, d + 8), this.ground(w / 2, d + 8)) - this.z0 - 2; // podiumas iki žemės
        this.box(-8, w + 8, 0, d + 8, g0, -1, K.matOf('raw-concrete'), this.meta); this.box(-8, w + 8, 0, d + 8, -1, 0.5, K.matOf('out-deck-grey'), this.meta);
        if (a.steps != null ? +a.steps : pr.steps) { const sm = K.matOf('raw-concrete'); this.box(-20, w + 20, d + 8, d + 45, g0 * 0.5, -1, sm, this.meta); this.box(-30, w + 30, d + 45, d + 82, g0, g0 * 0.5, sm, this.meta); } // priekiniai laiptai (2 pakopos)
      }
      /* ---------- Arka / arkada: stulpai, lanko tarpai, sąramos ---------- */
      arcade() {
        const { a, pr } = this, w = a.w, d = a.d, H = a.h || 290, n = pr.n || 1, shape = pr.shape || 'round';
        const pm = pr.pier === 'brick' ? K.matOf('fac-brick-red') : pr.pier === 'timber' ? K.plain('#8a6a46', { roughness: 0.75 }) : pr.pier === 'stone' ? K.plain('#cfc9bd', { roughness: 0.9 }) : this.facM;
        const pw = pr.niche ? 18 : Math.max(26, Math.min(48, w / (n * 3.2))), ow = (w - pw * (n + 1)) / n, topY = H - 30, ys = Math.min(topY - ow * (shape === 'pointed' ? 0.62 : shape === 'segment' ? 0.28 : 0.5) - 6, H * 0.64);
        const rise = Math.max(8, topY - ys - 8), hf = d, hb = pr.niche ? d - 14 : 0.6; // 0,6 cm nuo sienos – užpakalinės plokštumos nesutampa su siena / pagrindu
        const curve = (x0, x1) => { // kampo taškai (s, y) iš kairės į dešinę
          const pts = [], N0 = 10, cx = (x0 + x1) / 2, rw = (x1 - x0) / 2;
          for (let i = 0; i <= N0; i++) {
            const t = i / N0, x = x0 + (x1 - x0) * t;
            let y;
            if (shape === 'pointed') { const k = Math.abs(t - 0.5) * 2; y = ys + rise * (1 - Math.pow(k, 1.6)); }
            else if (shape === 'segment') { y = ys + Math.min(rise, ow * 0.28) * (1 - Math.pow((x - cx) / rw, 2)); }
            else { const k = (x - cx) / rw; y = ys + Math.min(rise, rw) * Math.sqrt(Math.max(0, 1 - k * k)); }
            pts.push([x, y]);
          }
          return pts;
        };
        for (let i = 0; i <= n; i++) { const x = i * (ow + pw); this.box(x, x + pw, hb, hf, 0, ys, pm); }
        for (let i = 0; i < n; i++) {
          const x0 = pw + i * (ow + pw), x1 = x0 + ow, cv = curve(x0, x1), qs = [];
          for (let k = 0; k < cv.length - 1; k++) {
            const [sa, ya] = cv[k], [sb, yb] = cv[k + 1], ym = (ya + yb) / 2, sm = (sa + sb) / 2;
            // priekinis arkos „petys“ (tarp lanko ir sąramos)
            this.poly(pm, [this.V(sa, hf, ya), this.V(sb, hf, yb), this.V(sb, hf, topY), this.V(sa, hf, topY)], new T.Vector3(this.n[0], 0, this.n[1]));
            // lanko vidus (soffit) – normalė link angos centro
            const toC = new T.Vector3(this.u[0] * ((x0 + x1) / 2 - sm), ys - ym, this.u[1] * ((x0 + x1) / 2 - sm));
            this.poly(pm, [this.V(sa, hf, ya), this.V(sb, hf, yb), this.V(sb, hb, yb), this.V(sa, hb, ya)], toC);
          }
        }
        // sąrama / karnizas ir stogas
        this.box(-4, w + 4, hb, hf + 4, topY, H, pm);
        if (pr.roof) this.box(-10, w + 10, 0, hf + 12, H, H + 8, this.dark);
        else this.box(-6, w + 6, hb, hf + 8, H, H + 5, this.facM);
        if (!pr.niche) { const g0 = Math.min(this.ground(0, hf + 9), this.ground(w, hf + 9), this.ground(w / 2, hf + 9)) - this.z0 - 2; this.box(-6, w + 6, 0.3, hf + 9, g0, -1, K.matOf('raw-concrete'), this.meta); this.box(-6, w + 6, 0.3, hf + 9, -1, 0.5, K.matOf('out-deck-grey'), this.meta); }
      }
      /* ---------- Fasado šviestuvas: korpusas + švytinti dalis (naktį šviečia per view.lamps – def.lamp, e-view.js _collectLamps) ---------- */
      facelight() {
        const { a, pr } = this, kind = pr.kind, rc = pr.rc || '#1f2124', y = (a.h || 215) - 14, m = a.w / 2;
        const body = K.plain(rc, { metalness: kind === 'lantern' && /9a6b3a/.test(rc) ? 0.8 : 0.5, roughness: 0.4 });
        const glow = K.plain('#fff3d6', { roughness: 0.3, emissive: '#ffcf8a', emissiveIntensity: 1.2 }), M2 = this.meta;
        const bx = (s0, s1, h0, h1, y0, y1, mt) => this.box(m + s0, m + s1, h0, h1, y + y0, y + y1, mt || body, M2);
        const tb = (h0, y0, h1, y1, r, mt) => K.pipeTube(this.b, M2, mt || body, this.V(m, h0, y + y0), this.V(m, h1, y + y1), K.M(r));
        if (kind === 'cyl') { bx(-5, 5, 0, 1.6, -9, 9); tb(7, -11, 7, 11, 5.5); bx(-6.2, 6.2, 1.5, 12.5, 11, 12.2, glow); bx(-6.2, 6.2, 1.5, 12.5, -12.2, -11, glow); }
        else if (kind === 'lantern') { bx(-6, 6, 0, 1.6, -13, 13); bx(-6, 6, 1.6, 13, -12, -10.5); bx(-6, 6, 1.6, 13, 10.5, 12); bx(-4.8, 4.8, 3, 11.6, -10.5, 10.5, glow); bx(-7, 7, 0.5, 14.5, 12, 14); bx(-3, 3, 4, 10, 14, 17); for (const q of [-5.8, 5.8]) bx(q - 0.6, q + 0.6, 1.6, 13, -12, 12); }
        else if (kind === 'bulkhead') { tb(0, 0, 4, 0, 9.5); tb(4, 0, 10.5, 0, 8); bx(-7.5, 7.5, 3.5, 4.2, -7.5, 7.5, glow); }
        else if (kind === 'box') { bx(-5.5, 5.5, 0, 10, -11, 11); bx(-0.9, 0.9, 10.1, 10.6, -9, 9, glow); }
        else if (kind === 'bar') { bx(-1.8, 1.8, 0, 4.4, -30, 30); bx(-1, 1, 4.5, 4.9, -28, 28, glow); }
        else if (kind === 'barn') { bx(-1, 1, 0, 3, -3, 6); bx(-0.8, 0.8, 1, 21, 4.5, 6.5); tb(21, 5.5, 26, 5.5, 3); tb(21, 5.5, 30, 5.5, 11); tb(30.5, 5.5, 31.2, 5.5, 8, glow); }
        else if (kind === 'globe') { bx(-3, 3, 0, 3, -3, 3); tb(5, -6.5, 5, 6.5, 7.2, glow); tb(5, -8, 5, -6.5, 4.5); tb(5, 6.5, 5, 8, 4.5); }
        else if (kind === 'flood') { bx(-9, 9, 0, 3, -7, 7); bx(-8, 8, 3, 11, -6, 5); bx(-6.5, 6.5, 10.6, 11.4, -4.5, 3.5, glow); tb(5, 6, 8, 11.5, 3.2); }
        else if (kind === 'twin') { bx(-11, 11, 0, 2.4, -4, 4); for (const q of [-8, 8]) { tb(3, -2, 5, 5, 0.1); bx(q - 3.5, q + 3.5, 2.4, 11, -4.5, 3.5); bx(q - 2.6, q + 2.6, 11, 11.6, -3.6, 2.6, glow); } }
        else { bx(-3.5, 3.5, 0, 0.9, -3.5, 3.5); bx(-2.4, 2.4, 0.9, 1.3, -2.4, 2.4, glow); } // žymeklis
      }
      /* ---------- Elektromobilio įkroviklis (lauke): sieninis / stulpelis; kabelis, LED, laikiklis ---------- */
      evcharger() {
        const { a, pr } = this, m = a.w / 2, rc = pr.rc || '#f1f1ee', kind = pr.kind, y0 = 125;
        const body = K.plain(rc, { roughness: 0.35 }), dark = K.plain('#1b1c1e', { roughness: 0.5 }), led = K.plain('#57c26a', { roughness: 0.3, emissive: '#57c26a', emissiveIntensity: 1.0 }), cab = K.plain('#16171a', { roughness: 0.8 });
        const bx = (s0, s1, h0, h1, ya, yb, mt) => this.box(m + s0, m + s1, h0, h1, ya, yb, mt || body, this.meta);
        const tb = (h0, ya, h1, yb, r, mt) => K.pipeTube(this.b, this.meta, mt || cab, this.V(m, h0, ya), this.V(m, h1, yb), K.M(r));
        if (kind === 'post' || kind === 'post2') {
          const g = this.ground(m, a.d / 2) - this.z0, hh = (a.h || 140), two = kind === 'post2', wd = two ? 17 : 10;
          bx(-wd, wd, 3, a.d - 4, g, g + 6, K.plain('#8d8b86', { roughness: 0.9 }));
          bx(-wd + 2, wd - 2, 6, a.d - 7, g + 6, g + hh);
          for (const q of two ? [-8, 8] : [0]) { bx(q - 4, q + 4, a.d - 7, a.d - 6.2, g + hh * 0.66, g + hh * 0.9, dark); bx(q - 1.5, q + 1.5, a.d - 6.2, a.d - 5.8, g + hh * 0.86, g + hh * 0.88, led); tb(a.d - 6, g + hh * 0.5, a.d + 3, g + hh * 0.35, 1.6); }
        } else if (kind === 'mini') { bx(-9, 9, 0, 9, y0 - 14, y0 + 14); bx(-1.5, 1.5, 9, 9.4, y0 + 5, y0 + 9, led); bx(-6, 6, 9, 9.3, y0 - 8, y0 + 2, dark); }
        else if (kind === 'flush') { bx(-11, 11, 0, 2, y0 - 16, y0 + 16, dark); bx(-8, 8, 2, 3, y0 - 12, y0 + 12, body); bx(-2, 2, 3, 3.4, y0 + 7, y0 + 9, led); }
        else {
          bx(-11, 11, 0, 13, y0 - 20, y0 + 20); bx(-8, 8, 13, 13.5, y0 - 4, y0 + 15, dark); bx(-2.5, 2.5, 13.5, 14, y0 + 11, y0 + 13, led);
          bx(-4, 4, 12, 17, y0 - 17, y0 - 10, dark); tb(15, y0 - 14, 15, y0 - 24, 1.6); // jungtis ir kabelis
          if (kind === 'cable') { bx(-12, 12, 12.5, 15, y0 - 38, y0 - 24, dark); for (let i = 0; i < 5; i++) tb(15 + i * 0.2, y0 - 14 - i * 2, 13, y0 - 44, 1.7); }
          if (kind === 'canopy') bx(-16, 16, -0.5, 24, y0 + 20, y0 + 24, K.plain('#3a3d41', { roughness: 0.5, metalness: 0.4 }));
        }
      }
      /* ---------- Lauko elektros lizdas ---------- */
      outlet() {
        const { a, pr } = this, m = a.w / 2, kind = pr.kind, rc = pr.rc || '#8d9196', y0 = (a.h || 45), body = K.plain(rc, { roughness: 0.55 }), dark = K.plain('#1b1c1e', { roughness: 0.6 });
        const bx = (s0, s1, h0, h1, ya, yb, mt) => this.box(m + s0, m + s1, h0, h1, ya, yb, mt || body, this.meta);
        if (kind === 'post3') { const g = this.ground(m, a.d / 2) - this.z0; bx(-5, 5, 2, a.d - 2, g, g + (a.h || 75), K.plain('#2f3338', { roughness: 0.5, metalness: 0.4 })); for (const k of [-3.4, 0, 3.4]) bx(k - 1.4, k + 1.4, a.d - 2, a.d - 1.2, g + 50, g + 58, dark); }
        else if (kind === 'cee') { bx(-7, 7, 0, 7, y0 - 9, y0 + 9); bx(-4.5, 4.5, 7, 9.5, y0 - 5, y0 + 5, K.plain('#8f1a14', { roughness: 0.5 })); }
        else if (kind === 'double') { bx(-4, 4, 0, 4.2, y0 - 10, y0 + 10); for (const q of [-5, 5]) { bx(-2.2, 2.2, 4.2, 4.8, y0 + q - 2.2, y0 + q + 2.2, dark); } }
        else if (kind === 'cover') { bx(-4, 4, 0, 4, y0 - 5, y0 + 5); bx(-4.2, 4.2, 4, 5.6, y0 - 5.2, y0 + 5.4, body); bx(-2, 2, 5.6, 6.2, y0 + 3, y0 + 4.2, dark); }
        else if (kind === 'usb') { bx(-4, 4, 0, 4, y0 - 6, y0 + 6); bx(-2.2, 2.2, 4, 4.6, y0 - 1, y0 + 3, dark); bx(-2, 2, 4, 4.5, y0 - 5, y0 - 3.5, K.plain('#4aa3ff', { roughness: 0.4 })); }
        else { bx(-4, 4, 0, 4, y0 - 5, y0 + 5); bx(-2.2, 2.2, 4, 4.6, y0 - 2.2, y0 + 2.2, dark); }
      }
      carport() {
        const { a, pr } = this, w = a.w, d = a.d, H = a.h || 250, fm = pr.frame === 'wood' ? this.wood : K.plain(pr.frame === 'alu' ? '#9aa0a6' : '#2f3338', { metalness: pr.frame === 'wood' ? 0 : 0.55, roughness: 0.45 });
        const cap = pr.cap || 1, bayW = w / cap;
        const xs = []; for (let i = 0; i <= cap; i++) xs.push(i === 0 ? 8 : i === cap ? w - 8 : bayW * i);
        for (const s of xs) for (const h of [d - 8, Math.min(d - 8, 8 + (pr.sidewall ? 0 : 0))]) { if (h < 12 && pr.roof === 'shed') { /* prie sienos – atrama nebūtina */ } this.box(s - 6, s + 6, h - 6, h + 6, this.ground(s, h) - this.z0, H - 4, fm); }
        this.box(0, w, d - 14, d + 2, H - 24, H - 2, fm); this.box(0, w, 0, 8, H - 20, H - 2, fm, this.mD);
        for (const s of xs) this.box(s - 5, s + 5, 0, d, H - 22, H - 6, fm, this.mD);
        const k = pr.roof, o = { green: pr.green, metal: pr.poly || pr.solar ? null : null, ov: 20 };
        if (k === 'flat') this.roof('flat', 0, w, 0, d, H, H + 4 - 4, Object.assign(o, { thick: 12 }));
        else if (k === 'shed') this.roof('shed', 0, w, 0, d, H + 30, H - 6, Object.assign(o, { thick: 8 }));
        else if (k === 'gable') this.roof('gable', 0, w, 0, d, H, H, Object.assign(o, { rise: Math.min(90, w * 0.18), thick: 8 }));
        else if (k === 'arch') this.roof('arch', 0, w, 0, d, H, H, { rise: 40, metal: '#9aa0a6', ov: 12 });
        if (pr.poly) { this.roof('glass', 0, w, 0, d, H + 4, H + 2, { metal: '#9aa0a6', ov: 4 }); }
        if (pr.solar) { const m = K.plain('#10151c', { roughness: 0.2, metalness: 0.4 }); const n = Math.floor(w / 118); for (let i = 0; i < n; i++) this.poly(m, [this.V(6 + i * 118, 4, H + 32), this.V(6 + i * 118 + 114, 4, H + 32), this.V(6 + i * 118 + 114, d, H - 5), this.V(6 + i * 118, d, H - 5)], new T.Vector3(0, 1, 0)); }
        if (pr.storage) { this.box(w - 150, w, d - 240, d, 0 - 0, H - 8, this.wood); this.box(w - 148, w - 2, d - 240 - 2, d - 238, 0, H - 8, K.plain('#6a5238', { roughness: 0.8 }), this.mD); }
        if (pr.sidewall) for (let h = 10; h < d; h += 14) this.box(w - 2, w + 4, h - 5.5, h + 5.5, 0, H - 20, this.wood, this.mD);
        // pagrindas – trinkelių aikštelė
        this.box(0, w, -4, d + 6, -3, 0.5, K.plain('#8d8f92', { roughness: 0.95 }), this.meta);
      }
      /* ---------- Žiemos sodas ---------- */
      conservatory() {
        const { a, pr } = this, w = a.w, d = a.d, H = a.h || 280, fm = K.plain(pr.frame || '#3a3d41', { metalness: 0.4, roughness: 0.45 }), gm = { stage: 'roof', level: a.level, part: 'exproof', baseY: 0, shadow: false };
        const bH = pr.base === 'none' ? 0 : pr.baseH || 60, glow = Math.min(H - 20, 230);
        const wallH = glow + bH;
        const poly = pr.roof === 'polygon' ? [[0, 0], [0, d * 0.45], [w * 0.2, d], [w * 0.8, d], [w, d * 0.45], [w, 0]] : [[0, 0], [0, d], [w, d], [w, 0]];
        this.slabPoly([[0, 0], [0, d], [w, d], [w, 0]], -16, 0, K.plain('#b9b7b1', { roughness: 0.9 }), 4);
        for (let i = 0; i < poly.length - 1; i++) {
          const A0 = poly[i], B0 = poly[i + 1], len = Math.hypot(B0[0] - A0[0], B0[1] - A0[1]), e = [(B0[0] - A0[0]) / len, (B0[1] - A0[1]) / len], flip = 1, no = [e[1], -e[0]], nn = this.worldN(no[0] * (-1), no[1] * (-1)), P = (t, yy) => this.V(A0[0] + e[0] * t, A0[1] + e[1] * t, yy);
          const out = this.worldN(-no[0], -no[1]);
          if (bH > 0) this.b.poly(this.meta, this.facM, [P(0, 0), P(len, 0), P(len, bH), P(0, bH)], out);
          this.b.poly(gm, K.MATS.glass(), [P(1, bH), P(len - 1, bH), P(len - 1, wallH), P(1, wallH)], out);
          const nm = Math.max(1, Math.round(len / 85));
          for (let k = 0; k <= nm; k++) this.box2(A0, e, (len * k) / nm - 2, (len * k) / nm + 2, bH, wallH, 4, fm, -1);
          this.box2(A0, e, 0, len, wallH - 4, wallH + 2, 5, fm, -1); this.box2(A0, e, 0, len, bH - 1, bH + 3, 4, fm, -1);
        }
        // stogas
        const yT = wallH, r = pr.roof;
        const glz = (pts) => { this.b.poly(gm, K.MATS.glass(), pts, new T.Vector3(0, 1, 0)); this.b.poly(gm, K.MATS.glass(), pts.slice().reverse(), new T.Vector3(0, -1, 0)); };
        const rafters = (p0, p1, n) => { for (let i = 0; i <= n; i++) { const t = i / n; this.tube(p0[0] + (p1[0] - p0[0]) * t, p0[1], p0[2], p0[0] + (p1[0] - p0[0]) * t, p1[1], p1[2], 2, fm); } };
        if (r === 'lean') { const yH = Math.min(H + 40, wallH + 70); glz([this.V(-4, -2, yH), this.V(w + 4, -2, yH), this.V(w + 4, d + 6, yT + 6), this.V(-4, d + 6, yT + 6)]); rafters([0, 0, yH], [w, d + 6, yT + 6], Math.round(w / 70)); this.box(-4, w + 4, d + 2, d + 8, yT, yT + 8, fm); }
        else if (r === 'flat') { this.slab([this.V(-6, -4, yT + 14), this.V(w + 6, -4, yT + 14), this.V(w + 6, d + 10, yT + 14), this.V(-6, d + 10, yT + 14)], 14, this.coverM, this.under, this.fascia); }
        else if (r === 'gable') { const m = w / 2, yR = yT + Math.min(110, w * 0.22); glz([this.V(-4, -2, yT), this.V(m, -2, yR), this.V(m, d + 6, yR), this.V(-4, d + 6, yT)]); glz([this.V(w + 4, -2, yT), this.V(m, -2, yR), this.V(m, d + 6, yR), this.V(w + 4, d + 6, yT)]); this.tube(m, 0, yR, m, d + 6, yR, 3, fm); const gW = new T.Vector3(this.n[0], 0, this.n[1]); this.b.poly(gm, K.MATS.glass(), [this.V(0, d + 5, yT), this.V(w, d + 5, yT), this.V(m, d + 5, yR - 2)], gW); for (let k = 1; k < 4; k++) this.tube(w * k / 4, d + 5, yT, w * k / 4 + (m - w * k / 4) * 0, d + 5, yT + (yR - yT) * (1 - Math.abs(k - 2) / 2) * 0.9, 1.6, fm); if (pr.lantern) { this.box(m - 22, m + 22, d * 0.35, d * 0.65, yR, yR + 14, fm); } }
        else if (r === 'hip') { const yR = yT + Math.min(95, w * 0.2), m = w / 2, ra = d * 0.5, w2 = Math.max(0, m - ra); glz([this.V(-4, -2, yT), this.V(w + 4, -2, yT), this.V(m + w2, d / 2, yR), this.V(m - w2, d / 2, yR)]); glz([this.V(w + 4, -2, yT), this.V(w + 4, d + 6, yT), this.V(m + w2, d / 2, yR)]); glz([this.V(w + 4, d + 6, yT), this.V(-4, d + 6, yT), this.V(m - w2, d / 2, yR), this.V(m + w2, d / 2, yR)]); glz([this.V(-4, d + 6, yT), this.V(-4, -2, yT), this.V(m - w2, d / 2, yR)]); this.box(m - w2, m + w2, d / 2 - 3, d / 2 + 3, yR - 1, yR + 4, fm); }
        else if (r === 'polygon') { const cx = w / 2, cy = d * 0.55, yR = yT + 100, ring = poly.map((q) => this.V(q[0], q[1], yT)); const ap = this.V(cx, cy, yR); for (let i = 0; i < poly.length; i++) { const j = (i + 1) % poly.length; if (i === poly.length - 1) { glz([ring[i], ring[j], ap]); continue; } glz([ring[i], ring[j], ap]); } for (const q of poly) this.tube(q[0], q[1], yT, cx, cy, yR, 2, fm); this.tube(cx, cy, yR, cx, cy, yR + 18, 2.5, fm); }
        else if (r === 'curved') { const n = 8, rise = 70, yy = (i) => yT + 14 + rise * Math.sin((i / n) * Math.PI); for (let i = 0; i < n; i++) { const hs = (d + 10) * (i / n) - 2, he = (d + 10) * ((i + 1) / n) - 2; glz([this.V(-4, hs, yy(i)), this.V(w + 4, hs, yy(i)), this.V(w + 4, he, yy(i + 1)), this.V(-4, he, yy(i + 1))]); } for (let k = 0; k <= Math.round(w / 90); k++) { const s = (w * k) / Math.round(w / 90); for (let i = 0; i < n; i++) this.tube(s, (d + 10) * (i / n) - 2, yy(i), s, (d + 10) * ((i + 1) / n) - 2, yy(i + 1), 1.8, fm); } }
      }
      /* ---------- Kampinis / panoraminis langas ---------- */
      cornerwin() {
        const { a, pr } = this, w = a.w, y0 = a.y != null ? a.y : 90, H = a.h || 220, fm = K.plain(pr.frame || '#2f3338', { roughness: 0.4, metalness: 0.2 }), gm = { stage: 'roof', level: a.level, part: 'exproof', baseY: 0, shadow: false };
        const sk = 5; // stiklo oda išsikiša 5 cm nuo sienos (angos apvadas)
        const wall = (A0, u, n, len, joint) => {
          const P = (s, h, yy) => new T.Vector3(K.M(A0[0] + u[0] * s + n[0] * h), K.M(this.z0 + yy), K.M(A0[1] + u[1] * s + n[1] * h)), W = new T.Vector3(n[0], 0, n[1]);
          this.b.poly(gm, K.MATS.glass(), [P(0, sk, y0), P(len, sk, y0), P(len, sk, y0 + H), P(0, sk, y0 + H)], W);
          const bx = (s0, s1, h0, h1, ya, yb, mat, m) => { const c = [P(s0, h0, ya), P(s1, h0, ya), P(s1, h1, ya), P(s0, h1, ya), P(s0, h0, yb), P(s1, h0, yb), P(s1, h1, yb), P(s0, h1, yb)]; const mm = m || this.mD; this.b.poly(mm, mat, [c[3], c[2], c[6], c[7]], W); this.b.poly(mm, mat, [c[4], c[5], c[6], c[7]], new T.Vector3(0, 1, 0)); this.b.poly(mm, mat, [c[0], c[1], c[5], c[4]], W.clone().negate()); this.b.poly(mm, mat, [c[0], c[3], c[7], c[4]], new T.Vector3(-1, 0, 0).multiplyScalar(0).add(new T.Vector3(u[0] * -1, 0, u[1] * -1))); this.b.poly(mm, mat, [c[1], c[2], c[6], c[5]], new T.Vector3(u[0], 0, u[1])); };
          bx(0, len, 0, sk + 3, y0 - 5, y0, fm, this.meta); bx(0, len, 0, sk + 3, y0 + H, y0 + H + 5, fm, this.meta);               // viršutinė / apatinė juosta
          bx(len - 3, len, 0, sk + 3, y0 - 5, y0 + H + 5, fm, this.meta); bx(0, 3, 0, sk + 3, y0 - 5, y0 + H + 5, fm, this.meta);    // kraštai
          const panels = pr.panels || (pr.single ? Math.max(2, Math.round(len / 150)) : Math.max(1, Math.round(len / 130)));
          for (let k = 1; k < panels; k++) { const s = (len * k) / panels; bx(s - 2.5, s + 2.5, 0, sk + 2, y0, y0 + H, fm); }
          // palangė
          bx(-4, len + 4, 0, sk + 7, y0 - 9, y0 - 5, K.plain('#9c9c97', { roughness: 0.8 }), this.meta);
        };
        if (a.corner) { wall(this.A, this.u, this.n, w, pr.joint); wall(this.A, a.u2, a.n2, w, pr.joint); if (pr.joint === 'mullion') { const c = this.A; this.box(-2, 6, -2, 8, y0 - 5, y0 + H + 5, fm); } }
        else wall(this.A, this.u, this.n, w, pr.joint);
      }
    }
  })();
