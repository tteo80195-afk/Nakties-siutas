#!/usr/bin/env node
/* KRITIKA → KOKYBĖ: ar kuriame nors kambaryje matosi NEAPDAILINTAS mūras / betonas / GK (raw-block, raw-concrete, raw-gk)
   arba skylė (spindulys nieko neliečia). „Juodąja dėže“: iš taško 30 cm nuo sienos – spindulys į sieną kas ~50 cm ilgio ir kas 12 cm aukščio
   nuo kambario grindų iki lubų; pirmas matomas ne baldų paviršius turi turėti apdailos medžiagą. Taip pat spindulys į lubas ir grindis.
   node tests/kritika-plikas-muras.js [šablonai kableliais | skaičius=8]   (KRENTA, jei yra plikų vietų) */
const L = require('./kokybe/lib.js');
const PROBE = () => {
  const v = N.App.v3, T = THREE, p = N.App.p, D = N.Core.derive(p), G = N.G, rc = new T.Raycaster(); v.root.updateMatrixWorld(true);
  const RAW = new Map(['raw-block', 'raw-concrete', 'raw-gk'].map((k) => [N._matOf(k), k]));
  const vis = (o) => { for (let q = o; q; q = q.parent) if (q.visible === false) return false; return true; };
  const skip = (o) => { for (let q = o; q; q = q.parent) { const u = q.userData || {}; if (/furniture|landscape|ground|prep|mep/.test(u.stage || '') || (u.pick && u.pick.kind === 'item')) return true; } return false; };
  const objs = []; v.root.traverse((o) => { if (o.isMesh && vis(o) && !skip(o)) objs.push(o); });
  const cast = (o, d) => { rc.set(new T.Vector3(...o), new T.Vector3(...d)); rc.near = 0; rc.far = 30; const h = rc.intersectObjects(objs, false).find((q) => q.face); if (!h) return null; const m = Array.isArray(h.object.material) ? h.object.material[h.face.materialIndex] : h.object.material; return { m, d: h.distance, u: h.object.userData }; };
  const out = [];
  for (const r of Object.values(D.rooms)) {
    const P = r.netPts, n = P.length, R0 = p.rooms.find((q) => q.id === r.id), c = G.centroid ? G.centroid(P) : P[0];
    if (N.isOutdoor && N.isOutdoor(R0)) continue;
    const f = v._floorAt(c[0], c[1], r.level), fy = f && f.y != null ? f.y : 0, up = cast([c[0] / 100, fy + 1, c[1] / 100], [0, 1, 0]);
    let tot = 0; const bad = {};
    const add = (k, y, top) => { const b = bad[k] = bad[k] || { n: 0, y0: 9, y1: -9, nuoLubu: 9 }; b.n++; b.y0 = Math.min(b.y0, +(y - fy).toFixed(2)); b.y1 = Math.max(b.y1, +(y - fy).toFixed(2)); if (top != null) b.nuoLubu = Math.min(b.nuoLubu, +(top - y).toFixed(2)); };
    if (up && RAW.has(up.m)) add('lubos ' + RAW.get(up.m), fy + 1 + up.d, null);
    for (let k = 0; k < n; k++) {
      const a = P[k], b = P[(k + 1) % n], Lw = Math.hypot(b[0] - a[0], b[1] - a[1]); if (Lw < 40) continue;
      const u = [(b[0] - a[0]) / Lw, (b[1] - a[1]) / Lw]; let nr = [-u[1], u[0]]; const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (!G.inPoly([mid[0] + nr[0] * 4, mid[1] + nr[1] * 4], P)) nr = [-nr[0], -nr[1]];
      const m = Math.max(2, Math.min(8, Math.round(Lw / 60)));
      for (let j = 0; j < m; j++) {
        const s = Lw * (j + 0.5) / m, x = (a[0] + u[0] * s + nr[0] * 30) / 100, z = (a[1] + u[1] * s + nr[1] * 30) / 100;
        const hU = cast([x, fy + 0.3, z], [0, 1, 0]), top = hU ? fy + 0.3 + hU.d : fy + 2.6;
        for (let y = fy + 0.05; y < top - 0.02; y += 0.12) for (const yy of [y]) {
          const h = cast([x, yy, z], [-nr[0], 0, -nr[1]]); tot++;
          if (!h) { add('skylė', yy, top); continue; }
          if (h.d > 0.75) continue; // anga / kitas kambarys
          if (RAW.has(h.m)) add(RAW.get(h.m) + ((h.u.part && '/' + h.u.part) || ''), yy, top);
        }
        const h = cast([x, top - 0.03, z], [-nr[0], 0, -nr[1]]); tot++; if (h && h.d < 0.75 && RAW.has(h.m)) add(RAW.get(h.m) + ((h.u.part && '/' + h.u.part) || ''), top - 0.03, top);
      }
    }
    for (const k in bad) out.push({ r: r.name, t: r.type, l: r.level, k, pr: +(100 * bad[k].n / Math.max(1, tot)).toFixed(1), y0: bad[k].y0, y1: bad[k].y1, nuoLubu: bad[k].nuoLubu });
  }
  return out;
};
(async () => {
  const R = L.checker('kritika-plikas-muras'), A = await L.open({ viewport: { width: 900, height: 600 } }), pg = A.pg, a = process.argv[2] || '8';
  const ids = /^\d+$/.test(a) ? await pg.evaluate((n) => { const q = N.TplPlus.all().map((t) => t.id); return Array.from({ length: n }, (_, i) => q[Math.floor(i * q.length / n)]); }, +a) : a.split(',');
  await pg.evaluate(() => { const t = setInterval(() => { const v = N.App && N.App.v3; if (v && !v._krS) { v._krS = 1; v._renderMain = () => {}; } }, 20); void t; });
  const suma = {};
  for (const id of ids) {
    await L.openTpl(pg, id, 25000); const o = await pg.evaluate(PROBE);
    o.forEach((q) => { const k = q.k + ' (' + q.t + ')'; suma[k] = (suma[k] || 0) + 1; });
    const sk = o.filter((q) => q.k === 'skylė'), pl = o.filter((q) => q.k !== 'skylė'); if (sk.length) console.log(`  pastaba ${id}: spindulys nieko nepalietė (dažniausiai lango / stoglangio stiklas – tikrinti kadru): ` + sk.map((q) => q.r + ' ' + q.pr + ' %').join(', '));
    R.chk(!pl.length, `${id}: kambariuose nėra pliko mūro / betono`, 'P', pl.map((q) => `${q.l < 0 ? 'rūsys ' : q.l + 1 + ' a. '}${q.r}: ${q.k} ${q.pr} % (h ${q.y0}–${q.y1} m)`).join('; '));
  }
  console.log('Pagal rūšį:', JSON.stringify(suma)); await A.close(); R.summary();
})().catch((e) => { console.log('lūžo ' + e.stack); process.exit(1); });
