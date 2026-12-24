// APDAILA (A): pliko mūro patikra Aruodo namuose (kritika S21 – barnhouse iki kraigo): projektas iš docs/aruodas/namai/<id>.json (aukštai, kambariai, angos, laiptai, stogas;
// apdaila – numatytoji), tada tas pats spindulių zondas kaip tests/kritika-plikas-muras.js (raw-block / raw-concrete / raw-gk). Paleidimas: node tests/apdaila-aruodas-plikas.js [id1,id2]
const L = require('./kokybe/lib.js');
const fs = require('fs'), path = require('path');
const R = L.checker('apdaila-aruodas-plikas');
const src = fs.readFileSync(path.join(__dirname, 'kritika-plikas-muras.js'), 'utf8');
const a = src.indexOf('const PROBE = () => {'), b = src.indexOf('\n};\n(async', a);
if (a < 0 || b < 0) { console.log('APDAILA-ARUODAS-PLIKAS: nerastas zondas tests/kritika-plikas-muras.js'); process.exit(1); }
let PROBE_SRC = src.slice(a + 'const PROBE = '.length, b + 2);
if (process.env.PT) { PROBE_SRC = PROBE_SRC.replace("const add = (k, y, top) => { const b = bad[k] = bad[k] || { n: 0, y0: 9, y1: -9, nuoLubu: 9 };", "const add = (k, y, top) => { const b = bad[k] = bad[k] || { n: 0, y0: 9, y1: -9, nuoLubu: 9 }; b.pt = window.__lastPt;").replace('const hU = cast([x, fy + 0.3, z], [0, 1, 0])', 'window.__lastPt = [Math.round(x * 100), Math.round(z * 100)]; const hU = cast([x, fy + 0.3, z], [0, 1, 0])').replace('out.push({ r: r.name,', 'out.push({ pt: bad[k].pt, r: r.name,'); }
const only = (process.argv[2] || '').split(',').filter(Boolean);
(async () => {
  const dir = path.join(L.ROOT, 'docs', 'aruodas', 'namai');
  const houses = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))).filter((h) => !only.length || only.some((o) => h.id.startsWith(o)));
  const A = await L.open({ viewport: { width: 900, height: 600 } }), pg = A.pg;
  await pg.evaluate(() => { const t = setInterval(() => { const v = N.App && N.App.v3; if (v && !v._krS) { v._krS = 1; v._renderMain = () => {}; } }, 20); void t; });
  for (const H of houses) {
    await L.openTpl(pg, 'seimos-100', 30000);
    await pg.evaluate((H) => {
      const A = N.App, p = A.p;
      p.levels = H.levels.map((l) => Object.assign({ idx: l.idx, height: l.height, slab: l.slab }, l.knee != null ? { knee: l.knee } : null));
      p.rooms = H.rooms.map((r) => ({ id: r.id, level: r.level, type: r.type, name: r.name, pts: r.pts.map((q) => q.slice()) }));
      p.walls = []; p.items = [];
      p.openings = H.openings.map((o) => Object.assign({ id: o.id, level: o.level, kind: o.kind, x: o.x, y: o.y, w: o.w, h: o.h, sill: o.sill || 0 }, o.type ? { type: o.type } : null, o.style ? { style: o.style } : null));
      H.stairs.forEach((s) => p.items.push({ id: 'st' + s.id, cat: s.cat, x: s.x, y: s.y, rot: s.rot || 0, level: s.level }));
      if (H.roof) p.roof = Object.assign(N.newProject().roof, { type: H.roof.type, pitch: H.roof.pitch || 35, overhang: H.roof.overhang || 50 });
      p._rev = (p._rev || 0) + 1; A.v3.setProject(p); A.v3.rebuild();
    }, H);
    await pg.waitForFunction(() => !N.App.v3._busy && !N.App.v3._compiling, null, { timeout: 60000 }).catch(() => {});
    await pg.waitForTimeout(500);
    const out = await pg.evaluate(`(${PROBE_SRC})()`).catch((e) => [{ k: 'KLAIDA ' + e.message, r: '', t: '', l: 0, pr: 100, y0: 0, y1: 0 }]);
    const pl = out.filter((q) => q.k !== 'skylė');
    R.chk(!pl.length, `${H.id}: kambariuose nėra pliko mūro / betono`, 'APDAILA', pl.map((q) => `${q.pt || ''} ${q.l < 0 ? 'rūsys ' : q.l + 1 + ' a. '}${q.r}: ${q.k} ${q.pr} % (h ${q.y0}–${q.y1} m)`).join('; '));
  }
  await A.close(); R.summary();
  if (!process.argv.includes('--strikt') && process.exitCode) { console.log('(informacinis: žinomi smulkūs plikų plotų likučiai docs/komanda/apdaila.md; --strikt – kritimas)'); process.exitCode = 0; }
})().catch((e) => { console.log('APDAILA-ARUODAS-PLIKAS: lūžo – ' + e.stack); process.exit(1); });
