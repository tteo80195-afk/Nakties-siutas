/* Kritiko testas: už virtuvės stalviršio, viryklės ir plautuvės yra prijuostė (plytelės, stiklas ar akmuo) – sąmatoje (NAM-PRI-01), ne tik virtuvės planuoklės modulių, bet ir kit-base.
   node tests/kritika-prijuoste.js [kas kelintas = 4] */
const L = require('./kokybe/lib.js');
(async () => {
  const R = L.checker('KRITIKA-PRIJUOSTE'), A = await L.open({}), st = +process.argv[2] || 4;
  const r = await A.pg.evaluate((st) => { const o = { virt: 0, d3: 0, sam: 0 };
    N.TplPlus.all().filter((t, i) => i % st === 0).forEach((t) => { let p; try { p = N.normalize(t.build()); if (N.MatPicker) N.MatPicker.ensure(p); } catch (e) { return; }
      const k = p.rooms.filter((q) => (p.items || []).some((i) => /^kit/.test(i.cat) && (i.level || 0) === q.level && N.G.inPoly([i.x, i.y], q.pts))); if (!k.length) return; o.virt++;
      if (k.some((q) => q.tile || (q.tileZones || []).length)) o.d3++; if ((N.Core.derive(p).cost.lines || []).some((l) => /prijuost|priešsien/i.test(l.name || ''))) o.sam++; }); return o; }, st);
  R.chk(r.virt > 10, 'virtuvių > 10', 'KOKYBĖ', String(r.virt));
  console.log('  plytelių zona kambaryje (tileZones): ' + r.d3 + ' (3D priešsienis dabar piešiamas prie spintelės modelio)');
  R.chk(r.sam === r.virt, 'virtuvės priešsienis – sąmatoje', 'KAINOS', `yra ${r.sam}`);
  await A.close(); R.summary();
})().catch((e) => { console.error(e); process.exit(1); });
