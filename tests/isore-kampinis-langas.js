/* X (kritika 15:00 #8): kampinis / panoraminis langas – sienoje išpjaunama anga kiekvienai stiklo kojai (anksčiau stiklas ant aklinos sienos).
   node tests/isore-kampinis-langas.js */
const L = require('./kokybe/lib.js');
(async () => {
  const R = L.checker('ISORE-KAMPINIS-LANGAS'), A = await L.open({});
  await L.openTpl(A.pg, 'seimos-100'); await A.pg.evaluate(() => N.Isore.load());
  const r = await A.pg.evaluate(async () => {
    const p = N.App.p, out = {}; delete p.template;
    p.rooms = [{ id: 'a', type: 'living', level: 0, pts: [[0, 0], [800, 0], [800, 600], [0, 600]] }]; p.openings = []; p.items = []; p.roofs = []; p.walls = []; p.levels = [{ idx: 0, height: 280, slab: 30 }]; p.exterior = p.exterior || {}; p.exterior.arch = [];
    p._rev++; N.App.commit();
    const q = N.IsoreArch.add(p, { type: 'cornerwin', variant: 'bekraste-jungtis', corner: 'SW' }); N.App.commit(); await new Promise((r) => setTimeout(r, 1200));
    out.ok = !!(q && q.ok !== false); const cw = (p.openings || []).filter((o) => o.auto === 'cornerwin'); out.n = cw.length; out.ops = cw.map((o) => [o.x, o.y, o.w, o.h, o.sill]);
    const id = ((p.exterior.arch || [])[0] || {}).id; p.exterior.arch = []; p._rev++; N.App.commit(); out.after = (p.openings || []).filter((o) => o.auto === 'cornerwin').length; out.id = !!id; return out; });
  R.chk(r.ok && r.n === 2, `kampinis langas: sienoje angų ${r.n} (po vieną kiekvienai kojai)`, 'X', JSON.stringify(r.ops));
  R.chk(r.after === 0, `pašalinus kampinį langą angos išnyksta (${r.after})`, 'X');
  R.chk(A.log.err.length === 0, 'konsolėje klaidų nėra', 'X', A.log.err.slice(0, 2).join(' | '));
  await A.close(); R.summary();
})().catch((e) => { console.error(e); process.exit(1); });
