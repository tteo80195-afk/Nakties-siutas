// FABLE-B, Aruodo testas (kritikas 31, 1): garažo grindys žemės lygyje, o ne ant ~45 cm cokolio kaip namo – vartai nebekabo virš žemės.
// Naujas (ar garažu paverstas) 1 a. garažas: r.floorOff = −40 cm; 3D – grindys, vartai ir automobilis nuleisti, po vartais cokolio nėra,
// į namą – pakopos; sąmatoje – nuleisto lygio grindys; šlaite – aiškus įspėjimas su „Pataisyti“ (grindys pagal žemę prie vartų).
// Paleidimas: node tests/fable-b-garazo-grindys.js
require('./fable-b/_narsykle')(async ({ pg, chk, wait, blank }) => {
  await blank();
  const st = await pg.evaluate(() => {
    const A = N.App, R = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
    A.roomType = 'living'; A.addRoom(R(0, 0, 800, 600), false);
    A.roomType = 'garage'; A.addRoom(R(800, 0, 400, 600), false);
    const p = A.p, g = p.rooms.find((r) => r.type === 'garage'), dt = (N.DOOR_TYPES && N.DOOR_TYPES.garage) || { w: 250, h: 210 };
    p.openings.push({ id: 'gv', level: 0, kind: 'door', type: 'garage', x: 1000, y: 0, w: dt.w, h: dt.h, sill: 0, hinge: 'l', flip: false });
    p.openings.push({ id: 'vd', level: 0, kind: 'door', type: 'int', x: 800, y: 300, w: 90, h: 210, sill: 0, hinge: 'l', flip: false });
    const car = Object.keys(N.ITEMS).find((c) => /^car/.test(c) && !N.ITEMS[c].outdoor) || Object.keys(N.ITEMS).find((c) => /car|auto/.test(c));
    { const dm = N.itemDims({ cat: car }); p.items.push({ id: 'car1', cat: car, level: 0, x: 1000, y: 300, rot: dm.w > dm.d ? 90 : 0 }); }
    A.commit();
    return { off: N.Arch.floorOff(p, g), raw: g.floorOff, id: g.id, living: p.rooms[0].floorOff, car, outdoorCar: !!(N.ITEMS[car] || {}).outdoor, flights: N.Arch.flights(p, 0).map((f) => [f.o, f.steps]), gaps: N.Apsaugos.check(p).filter((i) => i.kind === 'garage').length };
  });
  chk(st.off === -43 && st.raw === undefined && st.living === undefined, 'naujo 1 a. garažo grindys nuleistos 43 cm (2 cm virš žemės), namo – ne', st);
  chk(st.flights.length === 1 && st.flights[0][0] === 'vd' && st.flights[0][1] >= 2, 'pakopos tik prie durų į namą, prie vartų – ne', st.flights);
  chk(st.gaps === 0, 'lygiame sklype įspėjimo dėl vartų nėra');
  const rampFlat = await pg.evaluate(() => N.Core.facade.garageRamps(N.App.p).length);
  chk(rampFlat === 0, 'lygiame sklype prie nuleisto garažo vartų pleištinės nuovažos nebereikia (Išorės N.Core.facade.garageRamps)', rampFlat);
  await wait(4500);
  const d3 = await pg.evaluate((id) => {
    const sc = N.App.v3.scene, THREE = window.THREE, out = { floorY: null, doorY: null, doorH: null, carY: null };
    const B = (o) => { const C = o.geometry ? null : null; let lo = 1e9, hi = -1e9; o.updateWorldMatrix(true, true); o.traverse((m) => { if (!m.geometry) return; m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld); lo = Math.min(lo, bb.min.y); hi = Math.max(hi, bb.max.y); }); return [lo, hi]; };
    sc.traverse((o) => {
      const u = o.userData || {}, k = u.pick;
      if (u.part === 'floor' && k && k.id === id) out.floorY = B(o)[1];
      if (u.part === 'opening' && k && k.id === 'gv' && out.doorY === null) { const b = B(o); out.doorY = b[0]; out.doorH = b[1] - b[0]; }
      if (o.isInstancedMesh && u.instIds && u.instIds.includes('car1') && out.carY === null) { const m = new THREE.Matrix4(); o.getMatrixAt(u.instIds.indexOf('car1'), m); out.carY = m.elements[13]; } // baldai piešiami InstancedMesh – daikto matrica
    });
    // spindulys iš lauko į vartų apačią (20 cm žemiau namo grindų): pirmas kliuvinys – vartai, ne cokolis
    let hit = null;
    if (THREE) { const rc = new THREE.Raycaster(new THREE.Vector3(10, -0.2, -3), new THREE.Vector3(0, 0, 1), 0, 6); const hs = rc.intersectObjects(sc.children, true).filter((h) => h.object.visible !== false && !(h.object.userData && h.object.userData.part === 'terrain')); const f = hs[0]; if (f) { let o = f.object; while (o && !(o.userData && o.userData.part)) o = o.parent; hit = { part: o && o.userData.part, zone: o && o.userData.zone, z: +f.point.z.toFixed(2) }; } }
    return Object.assign(out, { hit });
  }, st.id);
  chk(d3.floorY !== null && Math.abs(d3.floorY + 0.45) <= 0.05, `3D: garažo grindys ${d3.floorY && d3.floorY.toFixed(2)} m (žemė −0,45 m)`, d3);
  chk(d3.doorY !== null && Math.abs(d3.doorY + 0.45) <= 0.05 && d3.doorH > 2.4, `3D: vartų apačia ${d3.doorY && d3.doorY.toFixed(2)} m, aukštis ${d3.doorH && d3.doorH.toFixed(2)} m (ne ant cokolio)`, d3);
  chk(st.outdoorCar || (d3.carY !== null && Math.abs(d3.carY + 0.43) < 0.04), `3D: automobilis stovi ant nuleistų grindų (${d3.carY && d3.carY.toFixed(2)} m)`, d3);
  if (d3.hit) chk(d3.hit.part !== 'plinth', '3D: po vartais cokolio nėra (spindulys iš lauko pataiko į vartus)', d3.hit);
  const cost = await pg.evaluate(() => { const D = N.Core.derive(N.App.p); return D.takeoff.lines.filter((l) => /Nuleisto lygio grindys|Pakopos tarp lygių/.test(l.name || '')).map((l) => [l.name, l.qty]); });
  chk(cost.length === 1 && /Pakopos/.test(cost[0][0]), 'sąmata: pakopos į namą (garažo plokštė žemės lygyje – be priedo)', cost);
  // tipo keitimas: garažas → sandėliukas grąžina grindis, miegamasis → garažas nuleidžia
  const tp = await pg.evaluate((id) => { const A = N.App, g = A.p.rooms.find((r) => r.id === id), l = A.p.rooms[0]; const F = () => N.Arch.floorOff(A.p, g); g.type = 'storage'; A.commit(); const a = F(); g.type = 'garage'; A.commit(); const b = F(); g.floorOff = -10; g.type = 'storage'; A.commit(); const c = F(); g.type = 'garage'; A.commit(); return { a, b, c, d: F(), l: l.floorOff }; }, st.id);
  chk(tp.a === 0 && tp.b === -43 && tp.c === -10 && tp.d === -10 && tp.l === undefined, 'tipo keitimas: į sandėliuką – grindys grįžta, į garažą – nuleidžiamos; vartotojo įrašytas lygis paliekamas', tp);
  // šablonų garažai – taip pat žemės lygyje (pagal nutylėjimą, be įrašo projekte), įspėjimų nėra
  const tpl = await pg.evaluate(() => { const ids = (N.TEMPLATES || []).map((t) => t.id); let n = 0, g = 0; ids.forEach((id) => { N.App.newFromTemplate(id); N.App.commit(); N.App.p.rooms.forEach((r) => { if (r.type === 'garage' && r.level === 0) { g++; if (N.Arch.floorOff(N.App.p, r) !== -43) n++; } }); }); return { n, g, iss: N.Apsaugos.check(N.App.p).filter((i) => i.kind === 'garage').length }; });
  chk(tpl.n === 0 && tpl.iss === 0, `šablonų 1 a. garažai (${tpl.g}) – grindys žemės lygyje, įspėjimų nėra`, tpl);
  // status šlaitas: žemė prie vartų > 1,5 m žemiau namo grindų – nuovažos (≤ 12 %, iki 7 m) nebepakanka – įspėjimas; „Pataisyti“ nuleidžia grindis pagal žemę
  await blank();
  const sl = await pg.evaluate(() => {
    const A = N.App, R = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], p = A.p;
    A.roomType = 'living'; A.addRoom(R(0, 0, 800, 600), false); A.roomType = 'garage'; A.addRoom(R(800, 0, 400, 600), false);
    p.openings.push({ id: 'gv', level: 0, kind: 'door', type: 'garage', x: 1000, y: 0, w: 250, h: 210, sill: 0, hinge: 'l', flip: false }); A.commit();
    const s = p.site, g = p.rooms.find((r) => r.type === 'garage'); let gr = 0, dz = 0;
    for (dz of [1200, 2000, 3000, 4000]) { s.slope = 'slope'; delete s.grid; s.relief = { key: 'slope', dz, dir: 0 }; s.points = N.Terrain.presetPoints(p, 'slope', s.relief); p._rev++; gr = N.Terrain.ground(p, 1000, -80); if (gr < -150) break; }
    const ramp0 = N.Core.facade.garageRamps(p).length;
    const i0 = N.Apsaugos.check(p).filter((i) => i.kind === 'garage');
    const fixed = i0[0] ? N.Apsaugos.fix(p, i0[0]) : null; p._rev++;
    return { gr, dz, ramp0, msg: i0.map((i) => i.msg), fixed, off: g.floorOff, left: N.Apsaugos.check(p).filter((i) => i.kind === 'garage').map((i) => i.msg) };
  });
  chk(sl.msg.length === 1 && /Garažo vartai \d+ cm (virš|žemiau) žemės/.test(sl.msg[0]), `šlaitas (žemė prie vartų ${Math.round(sl.gr)} cm): aiškus įspėjimas`, sl);
  chk(sl.fixed === true && sl.off !== -43 && (Math.abs(sl.off - (sl.gr + 5)) <= 8 || sl.off === -150), '„Pataisyti“: garažo grindys pagal žemę prie vartų (arba iki leistinos ribos su likusiu įspėjimu)', sl);
}, 'FABLE-B GARAŽO GRINDYS');
