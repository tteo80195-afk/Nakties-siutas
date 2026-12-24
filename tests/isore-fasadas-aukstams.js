// X / Išorė: fasado medžiaga kiekvienam aukštui atskirai (nauji namai 37: 2 a. termomediena, antstatas tinkas): zona „level:N“, core/facade.js levelMat, 3D, medžiagų suvestinė.
const L = require('./kokybe/lib.js');
const R = L.checker('isore-fasadas-aukstams');
(async () => {
  const A = await L.open({ viewport: { width: 800, height: 500 } }); const pg = A.pg; await L.openTpl(pg, 'seimos-100'); await pg.evaluate(() => N.Isore.load());
  const r = await pg.evaluate(async () => {
    const p = N.App.p, F = N.Core.facade, I = N.Isore; delete p.template; p.rooms = []; p.openings = []; p.items = []; p.roofs = []; p.walls = [];
    p.levels = [{ idx: 0, height: 280, slab: 30 }, { idx: 1, height: 270, slab: 30 }, { idx: 2, height: 270, slab: 30 }];
    [[0, 0, 1000, 800], [0, 0, 1000, 800], [200, 100, 800, 700]].forEach((q, i) => p.rooms.push({ id: 'r' + i, type: i === 0 ? 'living' : 'bedroom', level: i, pts: [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]] }));
    p.exterior.facade = 'fac-plaster-white'; delete p.exterior.upper; p._rev++;
    const base = [0, 1, 2].map((l) => F.levelMat(p, l));
    const ids = Object.keys(N.MAT).filter((k) => N.MAT[k].tex && /^fac-/.test(k)); const wood = ids.find((k) => /thermowood|wood-honey/.test(k)) || ids[1];
    const res = I.facade.setZone(p, 'level:1', wood); N.App.commit();
    const after = [0, 1, 2].map((l) => F.levelMat(p, l));
    const sum = (F.materialSummary ? F.materialSummary(p) : null);
    return { base, after, wood, ok: res.ok, ex: p.exterior.levels, sum: !!sum };
  });
  R.chk(r.ok && r.base[0] === r.base[1] && r.base[1] === r.base[2], 'be pasirinkimo visi aukštai ta pati medžiaga ' + r.base.join(), 'X');
  R.chk(r.after[0] === r.base[0] && r.after[1] === r.wood && r.after[2] === r.base[2], `2 a. – ${r.wood}, 1 a. ir 3 a. nepakito (${r.after.join()})`, 'X');
  // frontonų stiklinimas atskirai pagal šalį + savaiminių langelių jungiklis
  const g = await pg.evaluate(() => { const p = N.App.p, F = N.Core.facade; p.levels = [{ idx: 0, height: 280, slab: 30 }]; p.rooms = [{ id: 'r0', type: 'living', level: 0, pts: [[0, 0], [1200, 0], [1200, 700], [0, 700]] }]; p.roof.type = 'gable'; p.roof.pitch = 40; delete p.roof.ridge; delete p.exterior.levels; p._rev++;
    p.exterior.gableGlass = true; const all = F.gableGlazing(p).length; p._rev++; p.exterior.gableGlass = { E: 1 }; const one = F.gableGlazing(p).length, dirs = F.gableGlazing(p).map((e) => (Math.abs(e.o[0]) > Math.abs(e.o[1]) ? (e.o[0] > 0 ? 'E' : 'W') : (e.o[1] > 0 ? 'S' : 'N'))); p._rev++; delete p.exterior.gableGlass;
    const gw0 = F.gableWindows(p).length; p.exterior.gableWin = 'none'; p._rev++; const gw1 = F.gableWindows(p).length; return { all, one, dirs, gw0, gw1 }; });
  R.chk(g.all === 2 && g.one === 1 && g.dirs.join() === 'E', `stiklinti frontonai pagal šalį: visi ${g.all}, tik rytų ${g.one} (${g.dirs})`, 'X');
  R.chk(g.gw0 > 0 && g.gw1 === 0, `savaiminiai frontono langeliai ${g.gw0} → su jungikliu „be langelių“ ${g.gw1}`, 'X');
  const e = A.log.err.filter((x) => !/favicon/.test(x)); R.chk(!e.length, 'be konsolės klaidų' + (e.length ? ': ' + e[0].slice(0, 160) : ''), 'X');
  R.summary(); await A.close();
})();
