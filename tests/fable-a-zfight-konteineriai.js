// FABLE-A: z-fighting „ground/det-bin ↔ ground/gl-street“ (BAIGTA 10) – prie vartų nebėra dviejų konteinerių toje pačioje vietoje
// (sklypo detalių i-sklypas.js ir gatvės i2-gl-d-kaimynai.js): jokio mažo gatvės tinklelio, kurio gabaritai kertasi su sklypo konteineriais.
// Naudojimas: node tests/fable-a-zfight-konteineriai.js
const L = require('./kokybe/lib.js');
(async () => {
  const A = await L.open({});
  let bad = 0; const chk = (c, m, x) => { console.log((c ? '  ✓ ' : '  ✗ KLAIDA: ') + m + (c || !x ? '' : ' – ' + x)); if (!c) bad++; };
  for (const tpl of ['cabin-40', 'seimos-100']) {
    await L.openTpl(A.pg, tpl);
    await A.pg.waitForTimeout(1500);
    const r = await A.pg.evaluate(() => {
      const v = N.App.v3, bins = [], street = [];
      v.root.traverse((o) => { if (!o.isMesh || !o.userData) return; if (o.userData.part === 'det-bin') bins.push(o); else if (o.userData.part === 'gl-street') street.push(o); });
      const box = (o) => new THREE.Box3().setFromObject(o);
      const bb = bins.map(box), hits = [];
      street.forEach((s) => { const b = box(s), sz = b.getSize(new THREE.Vector3()); if (Math.max(sz.x, sz.z) > 3) return; // tik maži daiktai (konteineriai, dėžutės), ne visos gatvės tinkleliai
        bb.forEach((q) => { const i = b.clone().intersect(q); if (!i.isEmpty()) { const d = i.getSize(new THREE.Vector3()); if (d.x > 0.02 && d.y > 0.02 && d.z > 0.02) hits.push([+d.x.toFixed(2), +d.y.toFixed(2), +d.z.toFixed(2)]); } }); });
      return { bins: bins.length, street: street.length, hits };
    });
    chk(r.street > 0, `${tpl}: gatvės detalės pastatytos (${r.street} tinkl.), sklypo konteinerių tinklelių ${r.bins}`);
    chk(!r.hits.length, `${tpl}: gatvės daiktai nesikerta su sklypo konteineriais (${r.hits.length})`, JSON.stringify(r.hits.slice(0, 3)));
  }
  console.log(`FABLE-A Z-FIGHT KONTEINERIAI: ${bad ? 'KLAIDA' : 'OK'}`);
  await A.close();
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
