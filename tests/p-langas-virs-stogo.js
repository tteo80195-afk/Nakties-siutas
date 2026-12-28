/* e1228: viršutinio aukšto langas virš žemesnio priestato šlaitinio stogo turi likti 3D (Aruodo 06: buvo 0 viršūnių).
   Priežastis buvo clipOpeningToRoof (parts3d/b-build.js) – langą kirpo bet kurio, taip pat žemesnio aukšto, stogo plokštuma.
   Paleisti: node tests/p-langas-virs-stogo.js  (APP_ROOT – kita programos kopija). */
const L = require('./kokybe/lib.js');
(async () => {
  const A = await L.open(), pg = A.pg;
  let blogai = 0;
  const tikrink = async (vardas, stogas) => {
    await pg.evaluate((stogas) => {
      const p = N.newProject('Testas'), R = (name, type, level, x0, y0, x1, y1) => ({ id: N.uid('r'), name, type, level, pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] });
      p.rooms = [R('Svetainė', 'living', 0, 0, 0, 800, 900), R('Garažas', 'garage', 0, 800, 600, 1200, 1300), R('Miegamasis', 'bedroom', 1, 0, 0, 800, 900)];
      p.levels = [{ idx: 0, height: 300, slab: 30 }, { idx: 1, height: 290, slab: 30 }];
      p.openings = [{ id: 'langas', level: 1, kind: 'window', x: 800, y: 525, w: 150, h: 150, sill: 85, style: 'double', frame: 'pvc' }];
      p.roof = Object.assign(p.roof || {}, { type: 'flat' });
      p.roofs = [Object.assign({ id: 'gar', rooms: [p.rooms[1].id], pitch: 35, overhang: 30, cover: 'roof-concrete-graphite' }, stogas)];
      N.App.setProject(N.normalize(p), true);
    }, stogas);
    await pg.waitForFunction(() => N.App.v3 && !N.App.v3._busy && !N.App.v3._compiling);
    await pg.waitForTimeout(800);
    const r = await pg.evaluate(() => {
      const n = []; N.App.v3.root.traverse((o) => { if (o.userData.pick && o.userData.pick.id === 'langas') o.traverse((c) => { if (c.isMesh) n.push(c.geometry.attributes.position.count); }); });
      return { n, stogai: N.RoofGeo.model(N.App.p).roofs.map((q) => `${q.type} ${q.level}`) };
    });
    const ok = r.n.length > 0 && r.n.every((k) => k > 0);
    if (!ok) blogai++;
    console.log(`${ok ? '✓' : '✗'} ${vardas}: lango dalių viršūnės [${r.n.join(', ')}]; stogai ${r.stogai.join(', ')}`);
  };
  await tikrink('garažas dvišlaičiu stogu', { type: 'gable' });
  await tikrink('garažas vienšlaičiu stogu', { type: 'shed', pitch: 15 });
  await tikrink('garažas plokščiu stogu', { type: 'flat' });
  console.log(blogai ? `P-LANGAS-VIRS-STOGO: KLAIDŲ ${blogai}` : 'P-LANGAS-VIRS-STOGO: OK 3/3');
  process.exit(blogai ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
