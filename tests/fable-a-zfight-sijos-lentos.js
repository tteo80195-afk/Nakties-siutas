// FABLE-A: z-fighting (BAIGTA 10) – geometrija, ne polygonOffset:
//   (1) susikertančių sijų viršūs ne toje pačioje plokštumoje (g-2-1-2-2: shell/beam ↔ shell/beam, y = 2,804 m);
//   (2) fasado kampų lentų viršus ne sienos viršaus plokštumoje (cabin-40: shell/wall ↔ facade/facade, y = 3,100 m).
// Naudojimas: node tests/fable-a-zfight-sijos-lentos.js
const L = require('./kokybe/lib.js');
(async () => {
  const A = await L.open({});
  let bad = 0; const chk = (c, m, x) => { console.log((c ? '  ✓ ' : '  ✗ KLAIDA: ') + m + (c || !x ? '' : ' – ' + x)); if (!c) bad++; };
  await L.openTpl(A.pg, 'g-2-1-2-2'); await A.pg.waitForTimeout(800);
  const b = await A.pg.evaluate(() => {
    const bs = []; N.App.v3.root.traverse((m) => { if (m.isMesh && m.userData.part === 'beam') bs.push(new THREE.Box3().setFromObject(m)); });
    const hits = [];
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
      const p = bs[i], q = bs[j], ox = Math.min(p.max.x, q.max.x) - Math.max(p.min.x, q.min.x), oz = Math.min(p.max.z, q.max.z) - Math.max(p.min.z, q.min.z);
      if (ox > 0.02 && oz > 0.02 && Math.abs(p.max.y - q.max.y) < 0.002) hits.push([+p.max.y.toFixed(3), +(ox * oz).toFixed(3)]);
    }
    return { n: bs.length, hits };
  });
  chk(b.n >= 2, `g-2-1-2-2: sijų ${b.n}`);
  chk(!b.hits.length, `(1) susikertančių sijų viršūs skirtingose plokštumose (sutampa ${b.hits.length})`, JSON.stringify(b.hits.slice(0, 3)));
  await L.openTpl(A.pg, 'cabin-40'); await A.pg.waitForTimeout(800);
  const f = await A.pg.evaluate(() => {
    const v = N.App.v3; let wallTop = -Infinity; const fac = [];
    v.root.traverse((m) => { if (!m.isMesh) return; if (m.userData.part === 'wall' && String(m.userData.stage || '').startsWith('shell')) wallTop = Math.max(wallTop, new THREE.Box3().setFromObject(m).max.y); else if (m.userData.part === 'facade') fac.push(m); });
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
    let area = 0;
    fac.forEach((m) => { const pos = m.geometry.attributes.position, idx = m.geometry.index, nt = idx ? idx.count / 3 : pos.count / 3; m.updateWorldMatrix(true, false);
      for (let i = 0; i < nt; i++) { const g = (k) => (idx ? idx.getX(i * 3 + k) : i * 3 + k); a.fromBufferAttribute(pos, g(0)).applyMatrix4(m.matrixWorld); b.fromBufferAttribute(pos, g(1)).applyMatrix4(m.matrixWorld); c.fromBufferAttribute(pos, g(2)).applyMatrix4(m.matrixWorld);
        n.crossVectors(b.clone().sub(a), c.clone().sub(a)); const ar = n.length() / 2; if (ar < 1e-5) continue; n.normalize();
        if (n.y > 0.999 && Math.abs(a.y - wallTop) < 0.0015) area += ar; } });
    return { wallTop: +wallTop.toFixed(3), fac: fac.length, area: +area.toFixed(4) };
  });
  chk(f.fac > 0 && f.wallTop > 2, `cabin-40: sienos viršus ${f.wallTop} m, fasado tinklelių ${f.fac}`);
  chk(f.area < 0.002, `(2) fasado horizontalių plokštumų sienos viršaus aukštyje: ${f.area} m² (0)`);
  console.log(`FABLE-A Z-FIGHT SIJOS IR LENTOS: ${bad ? 'KLAIDA' : 'OK'}`);
  await A.close();
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
