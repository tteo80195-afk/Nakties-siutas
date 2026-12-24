#!/usr/bin/env node
/* KRITIKA → KOKYBĖ: ar kiekvienas projekto kambarys baigtas – sienos be pliko mūro, grindys viename lygyje ir su danga, lubos vienos medžiagos.
   Spinduliai iš kambario kas 45 cm žemyn ir aukštyn, sienos – kaip kritika-plikas-muras.js. Laiptų angos neskaičiuojamos.
   [V=1] node tests/kritika-vidus-baigtas.js <projektas.json | šablonas>[,…] */
const L = require('./kokybe/lib.js'), fs = require('fs'), path = require('path');
const PROBE = () => {
  const v = N.App.v3, T = THREE, p = N.App.p, D = N.Core.derive(p), G = N.G, rc = new T.Raycaster(); v.root.updateMatrixWorld(true);
  const RAW = new Map(['raw-block', 'raw-concrete', 'raw-gk', 'raw-slab', 'raw-screed'].filter((k) => { try { return N._matOf(k); } catch (e) { return 0; } }).map((k) => [N._matOf(k), k]));
  const vis = (o) => { for (let q = o; q; q = q.parent) if (q.visible === false) return false; return true; };
  const skip = (o) => { for (let q = o; q; q = q.parent) { const u = q.userData || {}; if (/furniture|landscape|ground|prep|mep/.test(u.stage || '') || (u.pick && u.pick.kind === 'item')) return true; } return false; };
  const objs = []; v.root.traverse((o) => { if (o.isMesh && vis(o) && !skip(o)) objs.push(o); });
  const cast = (o, d) => { rc.set(new T.Vector3(...o), new T.Vector3(...d)); rc.near = 0; rc.far = 30; const h = rc.intersectObjects(objs, false).find((q) => q.face); if (!h) return null; const m = Array.isArray(h.object.material) ? h.object.material[h.face.materialIndex] : h.object.material; return { m, d: h.distance, u: h.object.userData }; };
  const out = [];
  for (const r of Object.values(D.rooms)) {
    const P = r.netPts, n = P.length, R0 = p.rooms.find((q) => q.id === r.id), c = G.centroid ? G.centroid(P) : P[0];
    if (N.isOutdoor && N.isOutdoor(R0)) continue;
    cnt = {}; { const X = P.map((q) => q[0]), Y = P.map((q) => q[1]); for (let i = 1; i < 12; i++) for (let j = 1; j < 12; j++) { const x = Math.min(...X) + (Math.max(...X) - Math.min(...X)) * i / 12, y = Math.min(...Y) + (Math.max(...Y) - Math.min(...Y)) * j / 12; if (G.inPoly([x, y], P)) { const q = v._floorAt(x, y, r.level); if (q && q.y != null) { const k = q.y.toFixed(3); cnt[k] = (cnt[k] || 0) + 1; } } } }
    const fy = +((Object.entries(cnt).sort((q, w) => w[1] - q[1])[0] || ['0'])[0]), // dažniausias grindų lygis (ne laiptai)
       up = cast([c[0] / 100, fy + 1, c[1] / 100], [0, 1, 0]);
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
    const xs = P.map((q) => q[0]), ys = P.map((q) => q[1]), C = {}, F = {}; let fl = [9, -9], cl = [9, -9], ng = 0;
    const nm = (h) => (RAW.get(h.m) || ((h.u.part || '?') + ' #' + (h.m.color ? h.m.color.getHexString() : '') + (h.m.map ? ' t' + h.m.map.uuid.slice(0, 4) : '')));
    for (let x = Math.min(...xs) + 25; x < Math.max(...xs); x += 45) for (let y = Math.min(...ys) + 25; y < Math.max(...ys); y += 45) {
      if (!G.inPoly([x, y], P) || P.some((q, i) => { const w = P[(i + 1) % n], L2 = Math.hypot(w[0] - q[0], w[1] - q[1]) || 1; return Math.abs((w[0] - q[0]) * (q[1] - y) - (q[0] - x) * (w[1] - q[1])) / L2 < 14 && (x - q[0]) * (x - w[0]) + (y - q[1]) * (y - w[1]) < 0; })) continue;
      ng++; const h0 = cast([x / 100, fy + 1.2, y / 100], [0, -1, 0]), h1 = cast([x / 100, fy + 1.2, y / 100], [0, 1, 0]);
      if (h0) { const yy = fy + 1.2 - h0.d; F[nm(h0) + (yy < fy - 0.5 ? ' ANGA' : '')] = (F[nm(h0) + (yy < fy - 0.5 ? ' ANGA' : '')] || 0) + 1; if (yy > fy - 0.5) fl = [Math.min(fl[0], yy - fy), Math.max(fl[1], yy - fy)]; }
      if (h1) { const yy = 1.2 + h1.d; C[nm(h1) + (yy > 3.6 ? ' AUKSTAI' : '')] = (C[nm(h1) + (yy > 3.6 ? ' AUKSTAI' : '')] || 0) + 1; if (yy < 3.6) cl = [Math.min(cl[0], yy), Math.max(cl[1], yy)]; } else C['DANGUS'] = (C['DANGUS'] || 0) + 1;
    }
    out.push({ r: r.name, t: r.type, l: r.level, info: 1, n: ng, C, F, fl: fl.map((q) => +q.toFixed(3)), cl: cl.map((q) => +q.toFixed(3)), stairs: (p.stairs || []).some((q) => q.level === r.level || q.level === r.level - 1) });
    for (const k in bad) out.push({ r: r.name, t: r.type, l: r.level, k, pr: +(100 * bad[k].n / Math.max(1, tot)).toFixed(1), y0: bad[k].y0, y1: bad[k].y1, nuoLubu: bad[k].nuoLubu });
  }
  return out;
};
(async () => {
  const R = L.checker('KRITIKA-VIDUS-BAIGTAS'), A = await L.open({ viewport: { width: 900, height: 600 } }), pg = A.pg, V = process.env.V;
  await pg.evaluate(() => { setInterval(() => { const v = N.App && N.App.v3; if (v && !v._krS) { v._krS = 1; v._renderMain = () => {}; } }, 20); });
  for (const f of (process.argv[2] || '').split(',').filter(Boolean)) {
    const id = path.basename(f, '.json'); if (/json$/.test(f)) { await pg.evaluate((q) => { N.App.showStart(false); N.App.setProject(N.normalize(q.project || q)); }, JSON.parse(fs.readFileSync(f, 'utf8'))); await pg.waitForFunction(() => !N.App.v3._busy && !N.App.v3._compiling, null, { timeout: 25000 }).catch(() => {}); await pg.waitForTimeout(2500); } else await L.openTpl(pg, f, 25000);
    const o = await pg.evaluate(PROBE), I = o.filter((q) => q.info), pl = o.filter((q) => !q.info && q.k !== 'skylė'), W = (q) => (q.l < 0 ? 'rūsys ' : q.l + 1 + ' a. ') + q.r;
    if (V) I.forEach((q) => console.log('  ', W(q), 'grindys', q.fl.join('…'), JSON.stringify(q.F), 'lubos', q.cl.join('…'), JSON.stringify(q.C)));
    R.chk(!pl.length, `${id}: sienos ir lubos be pliko mūro (${I.length} kamb.)`, 'P', pl.map((q) => `${W(q)}: ${q.k} ${q.pr} % (h ${q.y0}–${q.y1} m)`).join('; '));
    const g = I.filter((q) => q.fl[1] - q.fl[0] > 0.03); R.chk(!g.length, `${id}: grindys kambaryje viename lygyje`, 'P', g.map((q) => `${W(q)} ${Math.round((q.fl[1] - q.fl[0]) * 100)} cm`).join('; '));
    const rg = I.filter((q) => Object.keys(q.F).some((k) => /^raw/.test(k) && !/ANGA/.test(k))); R.chk(!rg.length, `${id}: grindys su danga`, 'P', rg.map((q) => W(q) + ' ' + JSON.stringify(q.F)).join('; '));
    const lb = I.filter((q) => { const k = Object.entries(q.C).filter(([a, n]) => !/AUKSTAI|DANGUS/.test(a) && n / q.n > 0.04); return k.length > 1; }); R.chk(!lb.length, `${id}: lubos kambaryje vienos medžiagos`, 'P', lb.map((q) => W(q) + ' ' + JSON.stringify(q.C)).join('; '));
  }
  await A.close(); R.summary();
})().catch((e) => { console.log('lūžo ' + e.stack); process.exit(1); });
