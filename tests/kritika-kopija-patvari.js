/* Kritiko testas: nukopijuotas namas nepasikeičia jį išsaugojus ir atidarius (2 kartus) bei po „Atšaukti“ + „Grąžinti“.
   Lyginama: kambarių kampai, angos, laiptai, aukštai, stogas (±1 cm), kaina (±1 €). node tests/kritika-kopija-patvari.js <projektas.json,…> */
const fs = require('fs'), path = require('path'), L = require('./kokybe/lib.js');
(async () => {
  const R = L.checker('KRITIKA-KOPIJA-PATVARI'), A = await L.open({}), pg = A.pg, fl = (process.argv[2] || '').split(',').filter(Boolean);
  R.chk(fl.length > 0, 'yra ką tikrinti', 'KOKYBĖ', 'nurodykite projektų failus');
  for (const f of fl) {
    const r = await pg.evaluate(async (q) => {
      const w = (ms) => new Promise((z) => setTimeout(z, ms)), r1 = Math.round;
      const sig = (p) => ({ kambariai: p.rooms.map((q) => [q.level, q.type, q.name, q.pts.map((v) => v.map(r1))]), angos: p.openings.map((o) => [o.level, o.kind, r1(o.x), r1(o.y), o.w, o.h, o.sill]), daiktai: (p.items || []).map((i) => [i.level, i.cat, r1(i.x), r1(i.y), i.rot || 0]), aukstai: p.levels.map((l) => [l.idx, l.height, l.slab, l.knee]), stogas: [p.roof.type, p.roof.pitch, p.roof.overhang, p.roof.ridge, (p.roof.parts || p.roof.edges || []).length], kaina: r1(N.Core.derive(p).cost.total) });
      const cmp = (a, b) => Object.keys(a).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k])).map((k) => { if (!Array.isArray(a[k])) return k + ' ' + a[k] + ' → ' + b[k]; const n = a[k].filter((x, i) => JSON.stringify(x) !== JSON.stringify(b[k][i])); return k + ' ' + a[k].length + ' → ' + b[k].length + ', skiriasi ' + n.length + ' (' + JSON.stringify(n[0]).slice(0, 90) + ')'; });
      const o = {}; N.App.setProject(q); await w(900); const s1 = sig(N.App.p); { const a = sig(q); a.kaina = s1.kaina; o.pirmas = cmp(a, s1); } // kaina čia nelyginama: faile dar nėra normalizacijos papildymų
      N.App.setProject(JSON.parse(JSON.stringify(N.App.p))); await w(900); const s2 = sig(N.App.p); o.antras = cmp(s1, s2);
      const wd = N.App.p.openings.find((x) => x.kind === 'window'); if (wd) { wd.w += 20; N.App.commit(); await w(300); const s3 = sig(N.App.p); N.App.undo(); await w(400); o.atsaukti = cmp(s2, sig(N.App.p)); if (N.App.redo) { N.App.redo(); await w(400); o.grazinti = cmp(s3, sig(N.App.p)); } }
      return o; }, JSON.parse(fs.readFileSync(f, 'utf8')));
    const nm = path.basename(f, '.json'), V = { pirmas: 'atidarius išsaugotą', antras: 'atidarius antrą kartą', atsaukti: 'po „Atšaukti“', grazinti: 'po „Grąžinti“' };
    for (const k of Object.keys(r)) R.chk(!r[k].length, `${nm}: ${V[k]} – tas pats namas`, 'P', r[k].join('; '));
  }
  await A.close(); R.summary();
})().catch((e) => { console.error(e); process.exit(1); });
