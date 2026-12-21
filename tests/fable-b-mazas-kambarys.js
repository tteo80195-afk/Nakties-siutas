// FABLE-B, Aruodo testas (kritikas 31, 4): mažiausias kambarys – techninė patalpa, sandėliukas, drabužinė, WC, skalbykla nuo 1 m²
// (katilinės niša, sandėliukas po laiptais); kiti kambariai – nuo 2 m². Plane sukuriama, matosi 3D, įeina į kainą.
// Paleidimas: node tests/fable-b-mazas-kambarys.js
require('./fable-b/_narsykle')(async ({ pg, chk, wait, blank }) => {
  await blank();
  const R = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const add = (pts, type) => pg.evaluate(([pts, type]) => {
    const A = N.App, n0 = A.p.rooms.length; A.roomType = type; A.addRoom(pts, false);
    const r = A.p.rooms.length > n0 ? A.p.rooms[A.p.rooms.length - 1] : null;
    const t = document.querySelector('#toast, .toast'); return { made: !!r, type: r && r.type, id: r && r.id, toast: t ? t.textContent : '' };
  }, [pts, type]);
  await add(R(0, 0, 600, 500), 'living');
  const c0 = await pg.evaluate(() => N.Core.derive(N.App.p).cost.total);
  const tech = await add(R(600, 0, 100, 120), 'tech'); // 1,2 m² katilinės niša
  chk(tech.made && tech.type === 'tech', 'techninė patalpa 1,2 m² sukuriama', tech);
  const st = await add(R(600, 120, 100, 100), 'storage'); // lygiai 1 m²
  chk(st.made && st.type === 'storage', 'sandėliukas 1,0 m² sukuriamas', st);
  const auto = await add(R(600, 220, 120, 130), 'auto'); // 1,56 m² „Auto“ → sandėliukas
  chk(auto.made && auto.type === 'storage', '„Auto“ tipo 1,6 m² patalpa tampa sandėliuku', auto);
  const bed = await add(R(600, 350, 120, 130), 'bedroom');
  chk(!bed.made && /per mažas/.test(bed.toast) && /2 m²/.test(bed.toast), 'miegamasis 1,6 m² nesukuriamas, pranešime – 2 m²', bed);
  const tiny = await add(R(-200, 0, 90, 100), 'storage');
  chk(!tiny.made && /per mažas/.test(tiny.toast) && /1 m²/.test(tiny.toast), 'sandėliukas 0,9 m² nesukuriamas, pranešime – 1 m²', tiny);
  await wait(300);
  const iss = await pg.evaluate(() => N.Apsaugos.check(N.App.p).filter((i) => i.code === 'small').map((i) => i.msg));
  chk(!iss.length, 'apsaugos: 1–2 m² techninės patalpos be „labai mažas“ pranešimo', iss);
  const ch = await pg.evaluate((id) => { const r = N.App.p.rooms.find((x) => x.id === id); r.type = 'bedroom'; N.App.p._rev++; const m = N.Apsaugos.check(N.App.p).filter((i) => i.code === 'small' && i.id === id).map((i) => i.msg); r.type = 'tech'; N.App.p._rev++; return m; }, tech.id);
  chk(ch.length === 1 && /2 m²/.test(ch[0]), 'pakeitus 1,2 m² patalpos tipą į miegamąjį – įspėjimas (mažiausias 2 m²)', ch);
  const c1 = await pg.evaluate(() => N.Core.derive(N.App.p).cost.total);
  chk(c1 > c0, `mažos patalpos įeina į kainą (${Math.round(c0)} → ${Math.round(c1)} €)`);
  // 3D: techninės patalpos grindys ir sienos pastatytos
  await wait(2500);
  const d3 = await pg.evaluate((id) => { let n = 0; const sc = N.App.v3 && N.App.v3.scene; if (sc) sc.traverse((o) => { const u = o.userData || {}; if (u.part === 'floor' && u.pick && u.pick.id === id) n++; }); return { has: !!sc, n }; }, tech.id);
  chk(d3.has && d3.n > 0, '3D: techninė patalpa 1,2 m² turi grindis', d3);
}, 'FABLE-B MAŽAS KAMBARYS');
