#!/usr/bin/env node
/* KRITIKA → P: ar žiūrint iš 1 a. į rūsio laiptų angą nesimato žemės paviršiaus (žolės). Spindulys iš 1 a. patalpų žemyn kas 25 cm:
   jei pirmas matomas paviršius – žemė (stage 'ground'), žolė matoma namo viduje. (Rūsyje vaikštant programa žemę slepia, todėl ten netikrinama.)
   node tests/kritika-zole-rusyje.js <projektas.json|šablonas>[,…] */
const L = require('./kokybe/lib.js'), fs = require('fs'), path = require('path');
const PROBE = () => {
  const v = N.App.v3, T = THREE, p = N.App.p, G = N.G, rc = new T.Raycaster(); v.root.updateMatrixWorld(true);
  const vis = (o) => { for (let q = o; q; q = q.parent) if (q.visible === false) return false; return true; }, objs = [];
  v.scene.traverse((o) => { if (o.isMesh && vis(o)) objs.push(o); });
  const out = [];
  for (const r of p.rooms) {
    if (r.level !== 0 || N.isOutdoor(r)) continue;
    const b = G.bbox(r.pts); let n = 0, g = 0, ex = null;
    for (let x = b.x0 + 30; x < b.x1 - 25; x += 25) for (let y = b.y0 + 30; y < b.y1 - 25; y += 25) {
      if (!G.inPoly([x, y], r.pts)) continue; n++;
      rc.set(new T.Vector3(x / 100, 0.6, y / 100), new T.Vector3(0, -1, 0)); rc.far = 6;
      const h = rc.intersectObjects(objs, false)[0];
      if (h && (h.object.userData || {}).stage === 'ground') { g++; ex = ex || +h.point.y.toFixed(2); }
    }
    if (g) out.push(`1 a. ${r.name}: ${g} iš ${n} taškų (žemė ties ${ex} m)`);
  }
  return out;
};
(async () => {
  const R = L.checker('KRITIKA-ZOLE-RUSYJE'), A = await L.open({ viewport: { width: 800, height: 500 } }), pg = A.pg;
  for (const f of (process.argv[2] || '').split(',').filter(Boolean)) {
    if (/json$/.test(f)) { await pg.evaluate((j) => { N.App.showStart && N.App.showStart(false); N.App.setProject(N.normalize(j)); }, JSON.parse(fs.readFileSync(f, 'utf8'))); await pg.waitForTimeout(3000); } else await L.openTpl(pg, f, 25000);
    const o = await pg.evaluate(PROBE); R.chk(!o.length, `${path.basename(f, '.json')}: žemės (žolės) namo viduje nėra`, 'P', o.join('; '));
  }
  await A.close(); R.summary();
})().catch((e) => { console.error(e); process.exit(1); });
