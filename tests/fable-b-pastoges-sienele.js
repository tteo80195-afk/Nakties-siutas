// FABLE-B, Aruodo testas (kritikas 31, 5): pastogės sienelė nuo 0 cm (buvo ne žemesnė kaip 60 cm) – stogas remiasi tiesiai į perdangą.
// Įvedama aukšto skydelyje, matosi 3D (stogo apačia nusileidžia), keičia kainą ir naudingą plotą, išlieka išsaugojus.
// Paleidimas: node tests/fable-b-pastoges-sienele.js
require('./fable-b/_narsykle')(async ({ pg, chk, wait }) => {
  const set = (v) => pg.evaluate((v) => {
    const A = N.App, p = A.p, top = N.topLevel(p), L = N.getLevel(p, top);
    if (v !== null) N.Attic.ui.input(A, { id: 'f-knee', value: String(v) }, false);
    const I = N.Attic.info(p), D = N.Core.derive(p);
    let low = 0; p.rooms.filter((r) => r.level === top && !N.isOutdoor(r)).forEach((r) => { low += N.Norms.lowPart(p, r).area; });
    return { knee: L.knee, knee0: !!L.knee0, of: N.Attic.kneeOf(p, top), base: I && I.base, cost: D.cost.total, low, html: N.Attic.ui.levelBlock(A, L), iss: N.Apsaugos.check(p).length };
  }, v);
  const roofY = () => pg.evaluate(() => { let y = -1e9; N.App.v3.scene.traverse((o) => { const u = o.userData || {}; if (o.geometry && o.visible !== false && (u.stage === 'roof' || u.part === 'roof')) { o.updateWorldMatrix(true, false); o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); y = Math.max(y, bb.max.y); } }); return y; }); // kraigo aukštis
  await pg.evaluate(() => { N.App.newFromTemplate('klasika-mansarda'); N.App.showStart && N.App.showStart(false); N.App.setLevel(N.topLevel(N.App.p)); });
  const a60 = await set(60); await wait(3500); const y60 = await roofY();
  chk(a60.knee === 60 && a60.of === 60, 'sienelė 60 cm – kaip anksčiau', a60);
  const a30 = await set(30);
  chk(a30.knee === 30 && a30.of === 30 && !a30.knee0, 'sienelė 30 cm priimama (anksčiau – ne mažiau kaip 60)', a30);
  const a0 = await set(0); await wait(3500); const y0 = await roofY();
  chk(a0.knee === 0 && a0.knee0 && a0.of > 0 && a0.of <= 1, 'sienelė 0 cm priimama, pastogė lieka įjungta', { knee: a0.knee, knee0: a0.knee0, of: a0.of });
  chk(/id="f-knee"[^>]*min="0"[^>]*value="0"/.test(a0.html) && /checked/.test(a0.html) && /tiesiai į perdangą/.test(a0.html), 'skydelis: laukas rodo 0, pastogė pažymėta, paaiškinimas „remiasi tiesiai į perdangą“', a0.html.slice(0, 400));
  chk(a0.base < a30.base && a30.base < a60.base, `stogo apačia leidžiasi: ${a60.base.toFixed(0)} → ${a30.base.toFixed(0)} → ${a0.base.toFixed(0)} cm`);
  chk(y60 > 3 && y0 < y60 - 0.4, `3D: stogas (kraigas) nusileido (${y60.toFixed(2)} → ${y0.toFixed(2)} m)`);
  chk(a0.cost < a60.cost, `kaina mažesnė (mažiau sienų): ${Math.round(a60.cost)} → ${Math.round(a0.cost)} €`);
  chk(a0.low > a60.low, `žemesnė nei 1,6 m grindų dalis didesnė: ${a60.low.toFixed(1)} → ${a0.low.toFixed(1)} m²`);
  chk(a0.iss === 0, 'apsaugos – be pranešimų', a0.iss);
  const rt = await pg.evaluate(() => { const q = N.normalize(JSON.parse(JSON.stringify(N.App.p))); if (N.Core.migrate) N.Core.migrate(q); if (N.Apsaugos) N.Apsaugos.sanitize(q); const top = N.topLevel(q), L = N.getLevel(q, top); return { knee0: !!L.knee0, of: N.Attic.kneeOf(q, top) }; });
  chk(rt.knee0 && rt.of > 0, 'išsaugojus ir įkėlus 0 cm sienelė išlieka', rt);
  const off = await pg.evaluate(() => { const A = N.App, top = N.topLevel(A.p), L = N.getLevel(A.p, top); N.Attic.ui.input(A, { id: 'f-knee-on', checked: false }, false); return { knee: L.knee, knee0: L.knee0, of: N.Attic.kneeOf(A.p, top) }; });
  chk(off.knee === undefined && off.knee0 === undefined && off.of === 0, 'išjungus pastogę – pilnas aukštas', off);
}, 'FABLE-B PASTOGĖS SIENELĖ');
