// FABLE-B, Aruodo testas (kritikas 31, 10): dvi terasos viena ant kitos – aiškus įspėjimas (plotas ir kaina būtų skaičiuojami du kartus),
// „Pataisyti“ perstumia šalia; terasa ant vejos ar šalia kitos terasos – be įspėjimo; šablonai – be įspėjimų.
// Paleidimas: node tests/fable-b-terasos.js
require('./fable-b/_narsykle')(async ({ pg, chk, wait, blank }) => {
  await blank();
  const r = await pg.evaluate(() => {
    const A = N.App, p = A.p, R = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
    const st = () => N.Apsaugos.check(p).filter((i) => i.code === 'stack');
    const cost = () => { p._rev++; return N.Core.derive(p).cost.total; };
    A.roomType = 'living'; A.addRoom(R(0, 0, 800, 600), false);
    A.zoneType = 'lawn'; A.addRoom(R(0, 600, 1200, 800), true);
    A.zoneType = 'terrace'; A.addRoom(R(0, 600, 400, 300), true);
    const c1 = cost(), s1 = st().length;
    A.addRoom(R(400, 600, 300, 300), true); // šalia – liečiasi kraštu
    const s2 = st().length;
    A.addRoom(R(100, 650, 300, 200), true); // ant pirmos terasos
    const c3 = cost(), s3 = st(), t3 = p.rooms[p.rooms.length - 1];
    const fixed = s3[0] ? N.Apsaugos.fix(p, s3[0]) : null; p._rev++;
    const s4m = st().map((i) => i.msg + JSON.stringify(t3.pts)), s4 = s4m.length, inSite = N.Apsaugos.inSite(p, t3.pts);
    return { s4m, s1, s2, s3: s3.map((i) => i.msg), id3: s3[0] && s3[0].id === t3.id, fixed, s4, inSite, c1, c3, n: p.rooms.filter((q) => q.type === 'terrace').length };
  });
  chk(r.n === 3, 'trys terasos sukurtos plane', r.n);
  chk(r.s1 === 0, 'terasa ant vejos – be įspėjimo');
  chk(r.s2 === 0, 'dvi terasos šalia (liečiasi kraštu) – be įspėjimo');
  chk(r.s3.length === 1 && r.id3 && /uždėta ant/.test(r.s3[0]) && / 6(,0)? m²/.test(r.s3[0]) && /du kartus/.test(r.s3[0]), 'terasa ant terasos – įspėjimas su persidengimo plotu (6,0 m²)', r.s3);
  chk(r.c3 > r.c1, `persidengusi terasa įeina į kainą (${Math.round(r.c1)} → ${Math.round(r.c3)} €) – todėl įspėjama`);
  chk(r.fixed === true && r.s4 === 0 && r.inSite, '„Pataisyti“ perstumia terasą šalia (sklype), įspėjimas dingsta', r);
  const tp = await pg.evaluate(() => { const bad = []; (N.TEMPLATES || []).forEach((t) => { N.App.newFromTemplate(t.id); const n = N.Apsaugos.check(N.App.p).filter((i) => i.code === 'stack').length; if (n) bad.push(t.id); }); (N.TplPlus ? N.TplPlus.all() : []).forEach((t, i) => { if (i % 4) return; try { const p = N.normalize(t.build()); if (N.Apsaugos.check(p).some((x) => x.code === 'stack')) bad.push(t.id); } catch (e) {} }); return bad; });
  chk(!tp.length, 'šablonai (visi baziniai ir kas 4-as papildomas) – be šio įspėjimo', tp);
  await wait(200);
}, 'FABLE-B TERASOS');
