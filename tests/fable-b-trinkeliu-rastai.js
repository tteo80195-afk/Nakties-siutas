// FABLE-B, Aruodo testas (kritikas 31, 10): trinkelių raštai – „pusė plytos“ (esamas) ir „eglutė“ (naujas, 3 spalvos).
// Pasirenkama lauko zonos dangoje (plane), 3D – kita tekstūra nei „pusė plytos“, kaina – ta pati trinkelių eilutė (APL-03).
// Paleidimas: node tests/fable-b-trinkeliu-rastai.js
require('./fable-b/_narsykle')(async ({ pg, chk, wait, blank }) => {
  await blank();
  const s = await pg.evaluate(() => {
    const A = N.App, p = A.p, R = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
    A.roomType = 'living'; A.addRoom(R(0, 0, 800, 600), false);
    A.zoneType = 'patio'; A.addRoom(R(0, 600, 400, 400), true); A.addRoom(R(400, 600, 400, 400), true);
    const z = p.rooms.filter((r) => r.type === 'patio');
    const ids = ['out-paving-herring', 'out-paving-herring-dark', 'out-paving-herring-red'];
    const inList = (N.matsOf ? N.matsOf('out') : Object.values(N.MAT).filter((m) => m.group === 'out')).map((m) => m.id);
    const c0 = N.Core.derive(p).cost.total;
    z[1].floor = 'out-paving-herring'; A.commit();
    const D = N.Core.derive(p);
    return { mats: ids.map((id) => N.MAT[id] && N.MAT[id].pat === 'herring' && N.MAT[id].tex === 'paving' && N.MAT[id].price), noPav: (() => { const q = N.clone(p); q.rooms = q.rooms.filter((r) => r.type !== 'patio'); q._rev = (q._rev || 0) + 1; q.id = 'x' + q.id; return N.Core.derive(q).cost.total; })(), listed: ids.every((id) => inList.includes(id)), c0, c1: D.cost.total,  a: z[0].id, b: z[1].id, floorB: z[1].floor };
  });
  chk(s.mats.every((m) => m === 'APL-03' || m === 'DNG-01'), 'kataloge 3 „eglutės“ trinkelių dangos (šviesi, tamsi, rausva) su trinkelių kainos kodu', s.mats);
  chk(s.listed, 'jos yra lauko dangų sąraše (pasirenkamos zonos skydelyje)');
  chk(s.floorB === 'out-paving-herring', 'zonai parinkta „eglutė“');
  chk(Math.abs(s.c1 - s.c0) < 1 && s.c0 > 0, `kaina: „eglutė“ įkainota kaip trinkelės (DNG-01), suma nepakito (${Math.round(s.c0)} → ${Math.round(s.c1)} €; rašto priedas netikslintas)`);
  chk(s.noPav < s.c1 - 100, `trinkelės įeina į kainą (be jų ${Math.round(s.noPav)} €)`);
  await pg.evaluate(() => { N.App.sel = null; N.App.select && N.App.select(null); });
  await wait(6000);
  const d3 = await pg.evaluate(([a, b]) => {
    const info = (id) => { let o = null; N.App.v3.scene.traverse((m) => { const k = m.userData && m.userData.pick; if (m.userData && m.userData.part === 'zone' && k && k.id === id) o = m; }); if (!o) return null; let mesh = o; if (!mesh.material) o.traverse((m) => { if (m.material && !mesh.material) mesh = m; }); const map = mesh.material && mesh.material.map; return { map: map ? map.uuid : null, img: map ? map.image : null, src: map && map.source ? map.source.uuid : null }; };
    const A2 = info(a), B2 = info(b);
    return { a: !!A2, b: !!B2, sameMap: A2 && B2 && A2.map === B2.map, sameImg: A2 && B2 && (A2.img === B2.img || (A2.src && A2.src === B2.src)), hasImg: !!(B2 && B2.img) };
  }, [s.a, s.b]);
  chk(d3.a && d3.b && !d3.sameMap, '3D: „eglutės“ zona turi kitą tekstūrą nei „pusės plytos“ zona', d3);
  chk(d3.hasImg && !d3.sameImg, '3D: tekstūros paveikslas atskiras (ne tas pats kaip „pusės plytos“)', d3);
  await pg.screenshot({ path: process.env.FB_SHOT || '/dev/null' }).catch(() => {});
}, 'FABLE-B TRINKELIŲ RAŠTAI');
