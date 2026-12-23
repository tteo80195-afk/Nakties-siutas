/* FABLE-B (perimta iš P, KRITIKA 23:20 – K26): tiksliai nukopijuotas namas neturi rodyti raudonų normų klaidų dėl programos.
   S39 – pusaukščio laiptai jungia to paties aukšto patalpas skirtinguose lygiuose (nebėra „Nepasiekiama patalpa“);
   S40 – stiklinės lauko durys (ext-glass) skaičiuojamos kaip natūrali šviesa ir išėjimas (nebėra „Nėra lango“ / „Nėra evakuacinio lango“).
   node tests/fable-b-normos-kopijos.js */
require('./fable-b/_narsykle')(async ({ pg, chk, wait, blank }) => {
  const R = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const errs = () => pg.evaluate(() => N.Core.derive(N.App.p).norms.list.filter((n) => n.severity === 'klaida').map((n) => n.code + ':' + (n.roomId || '') + ':' + n.title));
  // --- S39: split-level – 2 a. patalpos 0 ir −170 cm, tarp jų pusaukščio laiptai ---
  await blank(); await wait(300);
  await pg.evaluate(([RA, RB, RC, R0]) => {
    const A = N.App, p = A.p; p.rooms = []; p.openings = []; p.items = []; p.levels = [{ idx: 0, height: 280, slab: 30 }, { idx: 1, height: 260, slab: 30 }];
    p.rooms.push({ id: 'a0', level: 0, type: 'living', pts: R0 }, { id: 'a1', level: 1, type: 'hall', pts: RA }, { id: 'b1', level: 1, type: 'corridor', pts: RB, floorOff: -170 }, { id: 'c1', level: 1, type: 'bedroom', pts: RC, floorOff: -170 });
    p.openings.push({ id: 'e0', level: 0, kind: 'door', type: 'ext-classic', x: 250, y: 600, w: 100, h: 210 }, { id: 'w0', level: 0, kind: 'window', style: 'triple', x: 600, y: 0, w: 300, h: 150, sill: 85 }, { id: 'w0b', level: 0, kind: 'window', style: 'triple', x: 600, y: 600, w: 300, h: 150, sill: 85 },
      { id: 'd1', level: 1, kind: 'door', type: 'int-flat', x: 850, y: 300, w: 80, h: 210 }, { id: 'w1', level: 1, kind: 'window', style: 'double', x: 1025, y: 0, w: 150, h: 150, sill: 85 }, { id: 'w1b', level: 1, kind: 'window', style: 'double', x: 1200, y: 300, w: 150, h: 150, sill: 85 });
    p.items.push({ id: 's0', level: 0, cat: 'stairs-straight', x: 150, y: 250, rot: 0 }, { id: 's1', level: 1, cat: 'stairs-straight', x: 440, y: 300, rot: 0 });
    p._rev = (p._rev || 0) + 1; A.setLevel(1); A.commit();
  }, [R(0, 0, 500, 600), R(500, 0, 350, 600), R(850, 0, 350, 600), R(0, 0, 1200, 600)]);
  await wait(500);
  const st = await pg.evaluate(() => ({ levels: N.App.p.levels.length, stairs: N.App.p.items.length, half: N.Arch.halfLevelRooms ? N.Arch.halfLevelRooms(N.App.p, N.App.p.items.find((i) => i.id === 's1')).map((r) => r.id) : null }));
  chk(st.levels === 2 && st.stairs === 2, 'S39 paruošta: 2 aukštai, dveji laiptai (1 a. → 2 a. ir pusaukščio)', st);
  chk(st.half && st.half.join() === 'a1,b1', 'S39: N.Arch.halfLevelRooms – laiptų patalpa ir gretimas pusaukštis', st.half);
  const e1 = await errs();
  chk(!e1.some((x) => /^(reach|door):(b1|c1)/.test(x)), 'S39: pusaukščio koridorius ir miegamasis pasiekiami (buvo „Nepasiekiama patalpa“ ×2)', e1);
  // kontrolė: be pusaukščio laiptų jie nepasiekiami – klaida turi likti
  await pg.evaluate(() => { const A = N.App; A.p.items = A.p.items.filter((i) => i.id !== 's1'); A.p._rev++; A.commit(); }); await wait(300);
  const e1b = await errs();
  chk(e1b.some((x) => /^(reach|door):(b1|c1)/.test(x)), 'kontrolė: pašalinus pusaukščio laiptus – „nepasiekiama“ lieka', e1b);

  // --- S40: 2 a. miegamasis tik su stiklinėmis balkono durimis 120 × 230 ---
  await blank(); await wait(300);
  const mk = (type) => pg.evaluate(([R0, RA, RB, type]) => {
    const A = N.App, p = A.p; p.rooms = []; p.openings = []; p.items = []; p.levels = [{ idx: 0, height: 280, slab: 30 }, { idx: 1, height: 260, slab: 30 }];
    p.rooms.push({ id: 'a0', level: 0, type: 'living', pts: R0 }, { id: 'h1', level: 1, type: 'hall', pts: RA }, { id: 'm1', level: 1, type: 'bedroom', pts: RB });
    p.openings.push({ id: 'e0', level: 0, kind: 'door', type: 'ext-classic', x: 250, y: 600, w: 100, h: 210 }, { id: 'w0', level: 0, kind: 'window', style: 'triple', x: 500, y: 0, w: 300, h: 150, sill: 85 }, { id: 'w0b', level: 0, kind: 'window', style: 'triple', x: 500, y: 600, w: 300, h: 150, sill: 85 },
      { id: 'd1', level: 1, kind: 'door', type: 'int-flat', x: 500, y: 200, w: 80, h: 210 });
    if (type) p.openings.push({ id: 'g1', level: 1, kind: 'door', type, x: 650, y: 0, w: 120, h: 230 });
    p.items.push({ id: 's0', level: 0, cat: 'stairs-straight', x: 150, y: 250, rot: 0 });
    p._rev = (p._rev || 0) + 1; A.setLevel(1); A.commit();
  }, [R(0, 0, 1000, 600), R(0, 0, 500, 600), R(500, 0, 300, 400), type]); // miegamasis 12 m², durų stiklas 0,7 × 1,2 × 2,3 = 1,93 m² (1:6)
  await mk('ext-glass'); await wait(400);
  const e2 = await errs();
  chk(!e2.some((x) => /^light:m1/.test(x)), 'S40: miegamasis su stiklinėmis balkono durimis – be „Nėra lango“ (buvo klaida)', e2);
  chk(!e2.some((x) => /^escape:m1/.test(x)), 'S40: miegamasis su stiklinėmis balkono durimis – be „Nėra evakuacinio lango“ (buvo klaida)', e2);
  await mk('ext-classic'); await wait(400);
  const e3 = await errs();
  chk(e3.some((x) => /^light:m1/.test(x)) && e3.some((x) => /^escape:m1/.test(x)), 'kontrolė: su aklinomis lauko durimis abi klaidos lieka', e3);
  await mk(null); await wait(400);
  const e4 = await errs();
  chk(e4.some((x) => /^light:m1/.test(x)), 'kontrolė: be jokios angos išorėje – „Nėra lango“ lieka', e4);
}, 'FABLE-B-NORMOS-KOPIJOS');
