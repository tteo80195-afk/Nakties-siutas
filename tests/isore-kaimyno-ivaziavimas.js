/* IŠORĖ: kaimynų namų detalės (įvažiavimas, automobilis) neina per mūsų sklypą – anksčiau įvažiavimas kirto namą (Aruodo 01).
   node tests/isore-kaimyno-ivaziavimas.js */
const L = require('./kokybe/lib'), path = require('path'), fs = require('fs');
const R = L.checker('isore-kaimyno-ivaziavimas');
(async () => {
  const A = await L.open(), pg = A.pg;
  const pj = JSON.parse(fs.readFileSync(path.join(__dirname, 'isore-fixtures', '01-split-level.json'), 'utf8'));
  await pg.evaluate((j) => { N.App.showStart && N.App.showStart(false); N.App.setProject(N.normalize(j)); }, pj); await pg.waitForTimeout(3000);
  const r = await pg.evaluate(() => {
    const v = N.App.v3, T = THREE, p = N.App.p, site = N.sitePolygon(p); let n = 0, all = 0;
    v.root.updateMatrixWorld(true);
    v.root.traverse((m) => {
      if (!m.isMesh || !m.userData || m.userData.part !== 'env-neighbors') return;
      const pos = m.geometry.attributes.position, idx = m.geometry.index, nt = (idx ? idx.count : pos.count) / 3;
      for (let i = 0; i < nt; i++) {
        const q = [0, 1, 2].map((k) => new T.Vector3().fromBufferAttribute(pos, idx ? idx.getX(i * 3 + k) : i * 3 + k).applyMatrix4(m.matrixWorld));
        all++;
        if (q.some((a) => a.y > 0.2)) continue; // tik prie žemės (dangos)
        const c = [(q[0].x + q[1].x + q[2].x) * 100 / 3, (q[0].z + q[1].z + q[2].z) * 100 / 3];
        if (N.G.inPoly(c, site)) n++;
      }
    });
    return { n, all };
  });
  R.chk(r.all > 0 && r.n === 0, `kaimynų dangos trikampių mūsų sklype: ${r.n} (iš viso kaimynų trikampių ${r.all})`, 'IŠORĖ');
  await A.close();
  R.summary();
})().catch((e) => { console.error(e); process.exit(1); });
