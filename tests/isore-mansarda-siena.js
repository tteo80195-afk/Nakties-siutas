// X / Išorė (nauji namai 39 / 14): mansarda su sienele 0 cm – vidinės / išorinės sienos nekyšo pro stogą. Stogas ir pastogės sienos naudoja tą patį lūžio aukštį / nuolydžius (R.mansard low, up, h1).
// Spinduliai iš viršaus kas 40 cm per viršutinio aukšto kontūrą: pirmas paliestas paviršius turi būti stogas, ne siena. Naudojimas: node tests/isore-mansarda-siena.js
const L = require('./kokybe/lib.js');
const R = L.checker('isore-mansarda-siena');
(async () => {
  const A = await L.open({ viewport: { width: 800, height: 500 } }); const pg = A.pg;
  await pg.evaluate(() => { const t = setInterval(() => { const v = N.App && N.App.v3; if (v && !v._krS) { v._krS = 1; v._renderMain = () => {}; } }, 20); void t; });
  const run = async (ms) => {
    await L.openTpl(pg, 'seimos-100'); await pg.evaluate(() => N.Isore.load());
    await pg.evaluate((ms) => { const p = N.App.p; delete p.template; p.rooms = []; p.openings = []; p.items = []; p.roofs = []; p.walls = []; p.stairs = []; p.levels = [{ idx: 0, height: 280, slab: 30 }, { idx: 1, height: 260, slab: 30, knee: 0, knee0: true }];
      [[0, 0, 900, 700], [900, 0, 1400, 700]].forEach((q, i) => { p.rooms.push({ id: 'a' + i, type: 'living', level: 0, pts: [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]] }); p.rooms.push({ id: 'b' + i, type: 'bedroom', level: 1, pts: [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]] }); });
      p.roof = Object.assign({}, p.roof, { type: 'mansard', overhang: 40, mansard: ms }); delete p.roof.windows; p.roof.windows = []; p._rev++; N.App.commit(); }, ms);
    await pg.waitForTimeout(2500); await pg.evaluate(async () => { for (let k = 0; k < 120 && (N.App.v3._busy || N.App.v3._compiling); k++) await new Promise((r) => setTimeout(r, 100)); await new Promise((r) => setTimeout(r, 600)); });
    return pg.evaluate(() => { const v = N.App.v3, T = THREE, p = N.App.p, rc = new T.Raycaster(), objs = []; v.root.updateMatrixWorld(true); v.root.traverse((o) => { if (o.isMesh) { let vis = true; for (let q = o; q; q = q.parent) if (q.visible === false) vis = false; if (vis) objs.push(o); } });
      let n = 0, bad = 0; const polys = N.levelPolys(p, 1);
      for (let x = 20; x < 1400; x += 40) for (let y = 20; y < 700; y += 40) { if (!polys.some((q) => N.G.inPoly([x, y], q))) continue; n++; rc.set(new T.Vector3(x / 100, 20, y / 100), new T.Vector3(0, -1, 0)); const h = rc.intersectObjects(objs, false).find((q) => q.face); if (!h) continue; const u = h.object.userData || {}; if (u.part === 'wall' || /shell|wall/.test(String(u.stage) + String(u.part))) bad++; }
      return { n, bad }; });
  };
  const a = await run({ low: 70, up: 25 }); R.chk(a.bad === 0, `mansarda 70° / 25°: sienų taškų virš stogo ${a.bad} iš ${a.n}`, 'X');
  const b = await run({ low: 75, up: 25, h1: 2 }); R.chk(b.bad === 0, `mansarda 75° / 25° / h1 2 m: sienų taškų virš stogo ${b.bad} iš ${b.n}`, 'X');
  const c = await run({}); R.chk(c.bad === 0, `mansarda numatyta (72° / 18°): sienų taškų virš stogo ${c.bad} iš ${c.n}`, 'X');
  const e = A.log.err.filter((x) => !/favicon/.test(x)); R.chk(!e.length, 'be konsolės klaidų' + (e.length ? ': ' + e[0].slice(0, 160) : ''), 'X');
  R.summary(); await A.close();
})();
