// FABLE-B, kritikas 31 („stogas dengia visą kontūrą“, p.md L1 / R7; vartų k31 (T)): 8 namo formos (trikampis, penkiakampis, L, T, U, kryžius, Z,
// nupjautas kampas + priestatas) × visi stogo tipai – iš viršaus paleistas spindulys kas 40 cm virš kiekvieno kambario turi pataikyti į stogą.
// Buvo (0c2fa102): 321 taškas be stogo iš 38 592 – trikampio plokščias stogas iš 39 laiptuotų juostų (50 / 240 × 3 tipai), nupjauto kampo 4,5 m² skylė
// (15 / 684 × 4 šlaitiniai tipai, 26 / 684 × 3 plokšti), 0,6 cm plyšys tarp plokščių (kryžius 11 / 624 × 3). Dabar – 0.
// Paleidimas: node tests/fable-b-stogo-dengimas.js   (~3 min)
require('./fable-b/_narsykle')(async ({ pg, chk }) => {
  const R = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const shapes = {
    trikampis: [[[0, 0], [1000, 800], [0, 800]]],
    penkiakampis: [[[0, 0], [800, 0], [1100, 400], [800, 800], [0, 800]]],
    L: [R(0, 0, 1200, 500), R(0, 500, 500, 500)],
    T: [R(0, 0, 1400, 500), R(450, 500, 500, 600)],
    U: [R(0, 0, 400, 1000), R(400, 600, 600, 400), R(1000, 0, 400, 1000)],
    kryzius: [R(400, 0, 500, 400), R(0, 400, 1300, 500), R(400, 900, 500, 400)],
    Z: [R(0, 0, 800, 400), R(400, 400, 500, 400), R(500, 800, 800, 400)],
    'nupjautas kampas': [[[0, 0], [900, 0], [1200, 300], [1200, 800], [0, 800]], R(0, 800, 500, 400)],
  };
  const types = await pg.evaluate(() => Object.keys(N.ROOF_TYPES || {}));
  chk(types.length >= 9, `stogo tipų: ${types.length}`);
  let total = 0, missAll = 0;
  for (const [name, rooms] of Object.entries(shapes)) {
    const bad = [];
    for (const t of types) {
      const r = await pg.evaluate(async ([rooms, t]) => {
        const A = N.App; A.setProject(N.newProject(), true); A.showStart(false); Object.assign(A.p.site, { x: -1500, y: -1500, w: 6000, d: 6000 }); delete A.p.site.poly; A.setLevel(0); A.commit();
        rooms.forEach((pts, i) => { A.roomType = i ? 'bedroom' : 'living'; A.addRoom(pts, false); });
        A.p.roof.type = t; A.commit();
        await new Promise((r) => setTimeout(r, 300));
        for (let k = 0; k < 80 && (!A.v3 || A.v3._busy); k++) await new Promise((r) => setTimeout(r, 100));
        await new Promise((r) => setTimeout(r, 500));
        const v = A.v3, G = N.G, p = A.p, roofM = []; v.root.children.forEach((o) => { if (o.userData.stage === 'roof' && o.visible !== false) o.traverse((m) => { if (m.isMesh) roofM.push(m); }); });
        const rc = new THREE.Raycaster(); let n = 0, miss = 0;
        p.rooms.filter((q) => !N.isOutdoor(q)).forEach((q) => { const b = G.bbox(q.pts); for (let x = b.x0 + 20; x < b.x1; x += 40) for (let y = b.y0 + 20; y < b.y1; y += 40) { if (!G.inPoly([x, y], q.pts)) continue; let e = 1e9; q.pts.forEach((a, i) => { e = Math.min(e, G.proj(a, q.pts[(i + 1) % q.pts.length], [x, y]).d); }); if (e < 15) continue; n++; rc.set(new THREE.Vector3(x / 100, 60, y / 100), new THREE.Vector3(0, -1, 0)); rc.far = 80; if (!rc.intersectObjects(roofM, false).length) miss++; } });
        const c = N.RoofGeo.coverage(p);
        return { n, miss, rooms: p.rooms.length, type: p.roof.type, over: +c.overshoot.toFixed(3) };
      }, [rooms, t]);
      total += r.n; missAll += r.miss;
      if (r.miss || r.rooms !== rooms.length || r.over > 0.2) bad.push(`${t}${r.type !== t ? '→' + r.type : ''}: be stogo ${r.miss}/${r.n}${r.over > 0.2 ? ', stogas už kontūro ' + r.over : ''}`);
    }
    chk(!bad.length, `${name}: stogas dengia visą kontūrą su visais ${types.length} stogo tipais`, bad.join('; '));
  }
  console.log(`     taškų ${total}, be stogo ${missAll}`);
}, 'FABLE-B STOGO DENGIMAS');
