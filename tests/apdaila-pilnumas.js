// APDAILA (A): APDAILOS PILNUMAS – kiekvienas vidaus kambarys visuose šablonuose ir Aruodo namuose turi grindis, sienas, lubas, grindjuostes (3D ir sąmatoje).
// Šablonai: N.TplPlus.all() (visi; GREITAI – kas n-tas); Aruodo namai: docs/aruodas/namai/*.json (projektas iš specifikacijos, kambarių apdaila – numatytoji pagal tipą).
// Be „plikų“ sienų / grindų: fl-concrete (be dangos) vidaus kambariuose draudžiamas; wet patalpose plytelės; ataskaita – docs/reports/apdailos-pilnumas.md.
// Paleidimas: node tests/apdaila-pilnumas.js [--greitai]  (paskutinė eilutė „APDAILA PILNUMAS: OK n/n“)
const L = require('./kokybe/lib.js');
const fs = require('fs'), path = require('path');
const R = L.checker('apdaila-pilnumas');
const quick = process.argv.includes('--greitai');
(async () => {
  const A = await L.open({ viewport: { width: 800, height: 500 } });
  const ids = await A.pg.evaluate(() => N.TplPlus.all().map((t) => t.id));
  const use = quick ? ids.filter((_, i) => i % 6 === 0) : ids;
  const gaps = {}; let rooms = 0, bad = 0;
  const rep = [];
  for (const id of use) {
    const g = await A.pg.evaluate((id) => { N.App.newFromTemplate(id); const p = N.App.p; return { n: p.rooms.length, gaps: N.Apdaila.completeness(p) }; }, id);
    rooms += g.n; if (g.gaps.length) { bad++; g.gaps.forEach((x) => x.gaps.forEach((k) => { gaps[x.type + ': ' + k] = (gaps[x.type + ': ' + k] || 0) + 1; })); rep.push(id + ': ' + g.gaps.map((x) => x.name + ' (' + x.gaps.join(', ') + ')').join('; ')); }
  }
  R.chk(bad === 0, `šablonai: visi ${use.length} šablonų (${rooms} kambarių) su pilna apdaila`, 'APDAILA', Object.assign({ blogi: bad }, gaps));
  // Aruodo namai
  const dir = path.join(L.ROOT, 'docs', 'aruodas', 'namai');
  const houses = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))) : [];
  const use2 = quick ? houses.filter((_, i) => i % 4 === 0) : houses; let abad = 0, arooms = 0; const agaps = {};
  for (const H of use2) {
    const g = await A.pg.evaluate((H) => {
      N.App.newFromTemplate('seimos-100'); const p = N.App.p;
      p.levels = H.levels.map((l) => Object.assign({ idx: l.idx, height: l.height, slab: l.slab }, l.knee != null ? { knee: l.knee } : null));
      p.rooms = H.rooms.map((r) => ({ id: r.id, level: r.level, type: r.type, name: r.name, pts: r.pts.map((q) => q.slice()) })); // apdaila – numatytoji pagal tipą
      p.walls = []; p.items = []; p.openings = H.openings.map((o) => Object.assign({ id: o.id, level: o.level, kind: o.kind, x: o.x, y: o.y, w: o.w, h: o.h, sill: o.sill || 0 }, o.type ? { type: o.type } : null, o.style ? { style: o.style } : null));
      p._rev = (p._rev || 0) + 1;
      try { return { n: p.rooms.length, gaps: N.Apdaila.completeness(p) }; } catch (e) { return { n: 0, gaps: [], err: String(e.message).slice(0, 120) }; }
    }, H);
    arooms += g.n; if (g.err) { R.chk(false, 'Aruodo namas ' + H.id + ': klaida', 'APDAILA', g.err); continue; }
    if (g.gaps.length) { abad++; g.gaps.forEach((x) => x.gaps.forEach((k) => { agaps[x.type + ': ' + k] = (agaps[x.type + ': ' + k] || 0) + 1; })); rep.push('Aruodas ' + H.id + ': ' + g.gaps.map((x) => x.name + ' (' + x.gaps.join(', ') + ')').join('; ')); }
  }
  R.chk(abad === 0, `Aruodo namai: visi ${use2.length} namų (${arooms} kambarių) su pilna apdaila`, 'APDAILA', Object.assign({ blogi: abad }, agaps));
  if (!quick) { fs.mkdirSync(path.join(L.ROOT, 'docs', 'reports'), { recursive: true }); fs.writeFileSync(path.join(L.ROOT, 'docs', 'reports', 'apdailos-pilnumas.md'), `# Apdailos pilnumas (tests/apdaila-pilnumas.js)\n\nŠablonai: ${use.length}, kambarių ${rooms}, su spragomis ${bad}. Aruodo namai: ${use2.length}, kambarių ${arooms}, su spragomis ${abad}.\n\n` + (rep.length ? rep.map((x) => '- ' + x).join('\n') : 'Spragų nėra.') + '\n'); }
  // „be apdailos“ kambarys: 3D tinkuotas / betoninis paviršius, sąmatoje be apdailos darbų (danga, dažai, lubos, grindjuostė), bet grindų pagrindas ir tinkas – yra
  const ub = await A.pg.evaluate(() => {
    N.App.newFromTemplate('dviaukstis-180'); const p = N.App.p, r = p.rooms.find((q) => q.type === 'living'); const nm = r.name || N.ROOM_TYPES[r.type].name;
    const lines = (x) => N.Core.derive(x).takeoff.lines.filter((l) => String(l.name).endsWith('– ' + nm)).map((l) => l.code);
    const before = lines(p); N.Apdaila.unfinished(r); p._rev = (p._rev || 0) + 1; const after = lines(p), gaps = N.Apdaila.completeness(p).filter((g) => g.room === r.id).length;
    N.Apdaila.finished(r); p._rev++; const back = lines(p);
    return { before, after, gaps, back: back.length === before.length, raw: [r.floor, r.finish] };
  });
  R.chk(ub.after.includes('GRI-01') && ub.after.includes('SAP-01') && !ub.after.some((c) => /^(GRI-0[5-9]|GRI-1|SAP-02|LUB|KAT)/.test(c)) && ub.gaps === 0 && ub.back, '„be apdailos“ kambarys: sąmatoje tik pagrindas + tinkas (be dangos / dažų / lubų / grindjuostės), grįžtama atgal', 'APDAILA', ub);
  // plieninės sijos po lubomis – aptaisytos GK ir nudažytos (kritika S36)
  const bm = await A.pg.evaluate(async () => { N.App.newFromTemplate('inf-1a-0r-2m-03'); await new Promise((r) => setTimeout(r, 1500)); const v = N.App.v3; let steel = 0, clad = 0; v.root.traverse((m) => { if (m.isMesh && m.userData && m.userData.part === 'beam') { const c = [].concat(m.material)[0]; if (m.userData.clad && c && c.color && c.color.getHexString() === 'eeece6') clad++; else if ((c.metalness || 0) > 0.3) steel++; } }); return { steel, clad }; });
  R.chk(bm.clad > 0 && bm.steel === 0, 'plieninės sijos aptaisytos GK ir nudažytos (nėra plikų plieninių)', 'APDAILA', bm);
  R.chk(!A.log.err.length, 'be konsolės klaidų', 'APDAILA', A.log.err.slice(0, 2));
  await A.close(); R.summary();
})().catch((e) => { console.log('APDAILA-PILNUMAS: KRENTA – ' + e.message); process.exit(1); });
