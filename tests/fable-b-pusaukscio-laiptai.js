/* FABLE-B (perimta iš P, KRITIKA 22:40): K20 – pusaukščio laiptai (split-level) nekuria neprašyto aukšto; K21 – pusaukščio juosta („splitband“) nedengia langų ir vartų.
   node tests/fable-b-pusaukscio-laiptai.js */
require('./fable-b/_narsykle')(async ({ pg, chk, wait, blank }) => {
  const R = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const build = (foB, opts) => pg.evaluate(([foB, opts, RA, RB, R0, RG]) => {
    const A = N.App, p = A.p; p.rooms = []; p.openings = []; p.items = []; p.levels = [{ idx: 0, height: 280, slab: 30 }];
    if (opts.two) p.levels.push({ idx: 1, height: 260, slab: 30 });
    p.rooms.push({ id: 'a0', level: 0, type: 'living', pts: R0 });
    if (opts.garage) p.rooms.push({ id: 'g0', level: 0, type: 'garage', pts: RG, floorOff: -43 });
    if (opts.two) { p.rooms.push({ id: 'a1', level: 1, type: 'bedroom', pts: RA }); p.rooms.push({ id: 'b1', level: 1, type: 'corridor', pts: RB, floorOff: foB }); }
    if (opts.ops) { p.openings.push({ id: 'w0', level: 0, kind: 'window', style: 'single', x: 650, y: 0, w: 60, h: 60, sill: 150 }); p.openings.push({ id: 'd0', level: 0, kind: 'door', type: 'garage', x: 1000, y: 0, w: 250, h: 210 }); }
    p._rev = (p._rev || 0) + 1; A.setLevel(opts.two ? 1 : 0); A.commit();
    return p.rooms.map((r) => r.id + ':' + N.Arch.floorOff(p, r)).join(' ');
  }, [foB, opts, R(0, 0, 500, 600), R(500, 0, 700, 600), R(0, 0, 1200, 600), R(1200, 0, 500, 600)]);
  const addStairs = (x, y, lv) => pg.evaluate(([x, y, lv]) => { const A = N.App; A.setLevel(lv); A.addItem({ cat: 'stairs-straight', x, y, rot: 0 }, true); return { levels: A.p.levels.map((l) => l.idx + ':' + A.p.rooms.filter((r) => r.level === l.idx).length).join(' '), stairs: A.p.items.filter((i) => (N.ITEMS[i.cat] || {}).stairs).length }; }, [x, y, lv]);

  // --- K20: 2 a. patalpos skirtinguose lygiuose (0 ir −170) – laiptai tarp jų naujo aukšto nekuria ir lieka ---
  await blank(); await wait(400);
  const fo = await build(-170, { two: true });
  chk(/b1:-170/.test(fo), 'paruošta: 2 a. koridoriaus grindys −170 cm (pusaukštis)', fo);
  const s1 = await addStairs(440, 300, 1); await wait(600);
  chk(s1.levels === '0:1 1:2', 'K20: padėjus pusaukščio laiptus viršutiniame aukšte naujas aukštas NEKURIAMAS (buvo „0:1 1:2 2:1“)', s1.levels);
  chk(s1.stairs === 1, 'K20: pusaukščio laiptai lieka (nepašalinami kaip „vedantys į niekur“)', s1);
  const half = await pg.evaluate(() => (N.Arch.halfLevelStair ? N.Arch.halfLevelStair(N.App.p, N.App.p.items.find((i) => (N.ITEMS[i.cat] || {}).stairs)) : 'funkcijos nėra'));
  chk(half === true, 'K20: N.Arch.halfLevelStair atpažįsta pusaukščio laiptus');

  // --- kontrolė: be pusaukščių įprastas elgesys išlieka (laiptai viršutiniame aukšte sukuria aukštą) ---
  await blank(); await wait(300); await build(0, { two: true });
  const s2 = await addStairs(440, 300, 1); await wait(600);
  chk(/ 2:1$/.test(s2.levels) && s2.stairs === 1, 'kontrolė: lygiame 2 aukšte laiptai kaip ir anksčiau sukuria 3 aukštą', s2.levels);
  // --- kontrolė: garažo 43 cm nuleidimas – ne pusaukštis (vieno aukšto name laiptai prie garažo sukuria 2 aukštą) ---
  await blank(); await wait(300); await build(0, { garage: true });
  const s3 = await addStairs(1130, 300, 0); await wait(600);
  chk(/^0:2 1:1$/.test(s3.levels) && s3.stairs === 1, 'kontrolė: laiptai prie 43 cm nuleisto garažo sukuria 2 aukštą (riba 60 cm)', s3.levels);

  // --- K21: nuleistos 2 a. patalpos juosta leidžiasi į 1 a. sienos viršų – ties langu ir vartais ji iškirpta ---
  await blank(); await wait(300); await build(-170, { two: true, ops: true }); await wait(2500);
  const hit = await pg.evaluate(() => {
    const A = N.App, p = A.p, v = A.v3, T = THREE; if (v.rebuild) v.rebuild(); v.root.updateMatrixWorld(true);
    const bands = []; v.root.traverse((o) => { if (o.isMesh && o.userData && o.userData.part === 'splitband') bands.push(new T.Box3().setFromObject(o)); });
    const z0 = N.levelZ(p, 0) / 100, out = { bands: bands.length };
    for (const o of p.openings) { // angos tūris sienoje (pasaulio koordinatės, m): X – išilgai sienos, Y – aukštis, Z – sienos storis
      const b = new T.Box3(new T.Vector3((o.x - o.w / 2 + 3) / 100, z0 + ((o.sill || 0) + 3) / 100, (o.y - 5) / 100), new T.Vector3((o.x + o.w / 2 - 3) / 100, z0 + ((o.sill || 0) + o.h - 3) / 100, (o.y + 5) / 100));
      out[o.id] = bands.filter((q) => q.intersectsBox(b)).length;
    }
    // juosta virš lango turi likti (iškirpta tik anga, ne visas stulpas): taškas 30 cm virš lango viršaus
    const pt = new T.Vector3(650 / 100, z0 + (150 + 60 + 30) / 100, 0); out.above = bands.filter((q) => q.containsPoint(pt)).length;
    return out;
  });
  chk(hit.bands > 0, 'K21: pusaukščio juosta nupiešta', hit);
  chk(hit.w0 === 0, 'K21: juosta nedengia 1 a. lango 60 × 60 (buvo uždengtas visas)', hit);
  chk(hit.d0 === 0, 'K21: juosta nedengia garažo vartų viršaus (buvo uždengta ~33 %)', hit);
  chk(hit.above > 0, 'K21: virš lango juosta lieka (iškirpta tik anga)', hit);
}, 'FABLE-B-PUSAUKSCIO-LAIPTAI');
