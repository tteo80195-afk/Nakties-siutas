/* IŠORĖ R36: kiemo baseino aprašas žada „aikštelė su gultais“ – gultai turi matytis kiekviename kokybės lygyje
   (programinis / silpnas vaizdas gauna „low“). Matuojama: kameros matomi gultų pagalvių trikampiai, atsiradę pridėjus baseiną (tinkleliai sujungiami, todėl skaičiuojami ne jie). */
const L = require('./kokybe/lib.js');
const R = L.checker('isore-baseinas-gultai');

(async () => {
  const A = await L.open({ viewport: { width: 900, height: 620 } }), pg = A.pg;
  await L.openTpl(pg, 'g-1-0-3-1', 800);
  const count = () => pg.evaluate(() => {
    const v = N.App.v3, cam = v.cam || v.camera, col = { e9e4d8: 1, c9d6dc: 1, d9cdb4: 1 }, out = {};
    for (const q of ['low', 'med', 'high']) {
      v.setQuality(q); v.rebuild();
      let n = 0;
      v.scene.traverseVisible((o) => { if (o.isMesh && o.material && o.material.color && col[o.material.color.getHexString()] && o.layers.test(cam.layers)) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
      out[q] = n;
    }
    v.setQuality('auto');
    return out;
  });
  const before = await count();
  await pg.evaluate(() => N.Kiemas.open('pools'));
  await pg.click('[data-kadd="pool-comp"]');
  await pg.waitForTimeout(1500);
  const after = await count();
  const d = {}; for (const q of ['low', 'med', 'high']) d[q] = after[q] - before[q];
  console.log('pagalvių trikampiai', JSON.stringify(d));
  for (const q of ['low', 'med', 'high']) R.chk(d[q] > 0 && d[q] >= d.high * 0.6, `${q}: matomos gultų pagalvės – ${d[q]} trikampių (aukštoje ${d.high})`, 'gultai');
  R.chk(!A.log.err.length, 'konsolės klaidų nėra ' + JSON.stringify(A.log.err).slice(0, 200), 'konsolė');
  await A.close();
  R.summary();
})();
