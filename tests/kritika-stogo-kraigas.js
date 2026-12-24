/* Kritiko testas: BAIGTOS kopijos pagrindinio stogo ilgiausias kraigas eina ta kryptimi, kuri aprašyta (matuojama pabaigoje, ne iškart po paspaudimo).
   node tests/kritika-stogo-kraigas.js <projektas.json,…> [kryptis]  – failo vardas = docs/aruodas/namai/<vardas>; kryptis (auto|along|across) – pabandyti kitą nustatymą */
const L = require('./kokybe/lib.js'), fs = require('fs'), path = require('path');
(async () => {
  const R = L.checker('KRITIKA-STOGO-KRAIGAS'), A = await L.open({}); let n = 0;
  for (const f of (process.argv[2] || '').split(',').filter(Boolean)) {
    const id = path.basename(f), sf = path.join(__dirname, '../docs/aruodas/namai', id); if (!fs.existsSync(sf)) continue;
    const s = JSON.parse(fs.readFileSync(sf)); if (!s.roof || !/gable|hip|barn/.test(s.roof.type) || !s.roof.ridge) continue; n++;
    const r = await A.pg.evaluate(([j, dir]) => { if (dir) { if (dir === 'auto') delete j.roof.ridge; else j.roof.ridge = dir; } const p = N.normalize(j), m = N.RoofGeo.model(p), q = m.roofs.find((x) => x.id === 'main') || m.roofs[0];
      const all = ((q.lines || {}).ridge || []).map((k) => ({ dx: Math.abs(k.b[0] - k.a[0]), dy: Math.abs(k.b[1] - k.a[1]), z: k.a[2] })).map((k) => ({ L: Math.hypot(k.dx, k.dy), d: k.dx >= k.dy ? 'x' : 'y', z: k.z })).filter((k) => k.L > 100).sort((a, b) => b.z - a.z);
      return { d: all[0] ? all[0].d : '-', z: all[0] ? Math.round(all[0].z) : 0, n: all.length, set: p.roof.ridge || 'auto' }; }, [JSON.parse(fs.readFileSync(f)), process.argv[3]]);
    R.chk(r.d === s.roof.ridge, `${id.replace('.json', '')}: aukščiausias kraigas ${s.roof.ridge}`, 'IŠORĖ', `yra ${r.d}, z ${r.z} cm, kraigų ${r.n}, nustatyta ${r.set}`);
  }
  R.chk(n > 0, 'namų patikrinta', 'KOKYBĖ', String(n)); await A.close(); R.summary();
})().catch((e) => { console.error(e); process.exit(1); });
