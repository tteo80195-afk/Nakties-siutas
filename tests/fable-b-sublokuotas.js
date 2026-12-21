// FABLE-B, Aruodo testas (kritikas 31, 6): sublokuotas namas – bendra siena su kaimynu. Pažymima sienos skydelyje („Bendra siena su kaimynu“);
// bendra siena – be langų, durų ir fasado apdailos, 3D – kaimyno tūris šalia; fasado plotas ir kaina mažėja; išlieka išsaugojus; atžymima.
// Paleidimas: node tests/fable-b-sublokuotas.js
require('./fable-b/_narsykle')(async ({ pg, chk, wait, blank }) => {
  await blank();
  const s0 = await pg.evaluate(() => {
    const A = N.App, p = A.p, R = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
    A.roomType = 'living'; A.addRoom(R(0, 0, 700, 900), false);
    p.openings.push({ id: 'w1', level: 0, kind: 'window', x: 700, y: 300, w: 120, h: 140, sill: 90, style: 'std', frame: 'pvc' }, { id: 'w2', level: 0, kind: 'window', x: 0, y: 300, w: 120, h: 140, sill: 90, style: 'std', frame: 'pvc' });
    A.commit();
    const w = N.levelGeom(p, 0).walls.find((q) => q.ext && Math.abs(q.a[0] - 700) < 25 && Math.abs(q.b[0] - 700) < 25);
    A.select({ kind: 'wall', key: w.key, wall: w, level: 0 });
    const html = A.panelHTML ? A.panelHTML() : document.querySelector('#panel, .panel').innerHTML;
    const D = N.Core.derive(p), Z = N.Core.facade.zones(p);
    return { hasWall: !!w, ui: /data-party="1"/.test(html) && /Bendra siena su kaimynu/.test(html), cost: D.cost.total, fac: Z.walls.reduce((s, x) => s + x.net, 0), nW: Z.walls.length, ops: p.openings.length };
  });
  chk(s0.hasWall && s0.ui, 'pažymėjus išorinę sieną skydelyje yra „Bendra siena su kaimynu“', s0);
  // pažymima per sąsajos jungiklį
  await wait(300);
  const clicked = await pg.evaluate(() => { const el = document.querySelector('input[data-party]'); if (!el) return false; el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); return true; });
  const s1 = await pg.evaluate((clicked) => {
    const A = N.App, p = A.p;
    if (!clicked) { const w = N.levelGeom(p, 0).walls.find((q) => q.ext && Math.abs(q.a[0] - 700) < 25 && Math.abs(q.b[0] - 700) < 25); N.Party.setWall(A, w, true); }
    const D = N.Core.derive(p), Z = N.Core.facade.zones(p), t = document.querySelector('#toast, .toast');
    return { party: (p.exterior.party || []).length, area: N.Party.area(p), cost: D.cost.total, fac: Z.walls.reduce((s, x) => s + x.net, 0), nW: Z.walls.length, ops: p.openings.map((o) => o.id), toast: t ? t.textContent : '', nb: N.Party.neighbors(p).map((n) => [Math.round(n.len), Math.round(n.depth), n.n]) };
  }, clicked);
  chk(clicked, 'jungiklis skydelyje veikia (change įvykis)');
  chk(s1.party === 1 && s1.area > 20, `siena pažymėta bendra, plotas ${s1.area.toFixed(1)} m²`, s1);
  chk(s1.ops.length === 1 && s1.ops[0] === 'w2' && /pašalinta langų ir durų: 1/.test(s1.toast), 'bendros sienos langas pašalintas su paaiškinimu, kitos sienos langas liko', s1);
  chk(s1.nW === s0.nW - 1 && s1.fac < s0.fac - 15, `fasado apdaila be bendros sienos: ${s0.fac.toFixed(1)} → ${s1.fac.toFixed(1)} m²`);
  chk(Math.abs(s1.cost - s0.cost) > 100, `kaina pasikeitė: ${Math.round(s0.cost)} → ${Math.round(s1.cost)} €`);
  chk(s1.nb.length === 1 && s1.nb[0][2][0] > 0.9, 'kaimyno tūris – už bendros sienos (į lauko pusę, +x)', s1.nb);
  await wait(4500);
  const d3 = await pg.evaluate(() => { let n = 0, bb = null; N.App.v3.scene.traverse((o) => { if (o.userData && o.userData.part === 'partyNeighbor') { n++; o.updateWorldMatrix(true, true); bb = new THREE.Box3().setFromObject(o); } }); return { n, x0: bb && bb.min.x, x1: bb && bb.max.x, h: bb && bb.max.y - bb.min.y }; });
  chk(d3.n === 1 && d3.x0 >= 7.0 && d3.x0 < 7.6 && d3.x1 > 12 && d3.h > 2.5, `3D: kaimyno tūris šalia bendros sienos (x ${d3.x0 && d3.x0.toFixed(2)}–${d3.x1 && d3.x1.toFixed(2)} m, aukštis ${d3.h && d3.h.toFixed(2)} m)`, d3);
  // naujas langas bendroje sienoje nepadedamas
  const nw = await pg.evaluate(() => { const A = N.App, p = A.p; p.openings.push({ id: 'w3', level: 0, kind: 'window', x: 700, y: 600, w: 120, h: 140, sill: 90, style: 'std', frame: 'pvc' }); A.commit(); const t = document.querySelector('#toast, .toast'); return { has: p.openings.some((o) => o.id === 'w3'), toast: t ? t.textContent : '' }; });
  chk(!nw.has && /langų ir durų būti negali/.test(nw.toast), 'naujas langas bendroje sienoje nepadedamas, paaiškinta', nw);
  const rt = await pg.evaluate(() => { const q = N.normalize(JSON.parse(JSON.stringify(N.App.p))); if (N.Core.migrate) N.Core.migrate(q); N.Apsaugos.sanitize(q); return N.Party.walls(q).length; });
  chk(rt === 1, 'išsaugojus ir įkėlus bendra siena išlieka', rt);
  // antras aukštas: bendra siena galioja ir jam
  const off = await pg.evaluate(() => { const A = N.App, p = A.p, w = N.levelGeom(p, 0).walls.find((q) => N.Party.is(p, q)); N.Party.setWall(A, w, false); return { party: (p.exterior.party || []).length, nW: N.Core.facade.zones(p).walls.length }; });
  chk(off.party === 0 && off.nW === s0.nW, 'atžymėjus – vėl paprasta išorinė siena su fasado apdaila', off);
  const tp = await pg.evaluate(() => { let n = 0; (N.TEMPLATES || []).slice(0, 8).forEach((t) => { N.App.newFromTemplate(t.id); if (N.Party.has(N.App.p)) n++; }); return n; });
  chk(tp === 0, 'šablonai nepakeisti (bendrų sienų nėra)');
}, 'FABLE-B SUBLOKUOTAS');
