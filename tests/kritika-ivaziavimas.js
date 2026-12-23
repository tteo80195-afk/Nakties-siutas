/* Kritiko testas: nuo garažo vartų iki gatvės galima įvažiuoti kieta danga (ne per veją).
   Tikrinama plane: kiek vejos nuo antžeminio garažo vartų iki dangos (leidžiama ≤ 60 cm – nuogrinda). node tests/kritika-ivaziavimas.js – visi šablonai */
const L = require('./kokybe/lib.js');
(async () => {
  const R = L.checker('KRITIKA-IVAZIAVIMAS'), A = await L.open({});
  const r = await A.pg.evaluate(() => {
    const T = N.TplPlus, G = N.G, o = { vartu: 0, tarpas: [], be: [], visi: [] };
    T.all().forEach((t) => { let p; try { p = T.slopeFor(N.normalize(t.build()), t); } catch (e) { return; }
      const inn = p.rooms.filter((q) => (q.level || 0) === 0 && !N.isOutdoor(q)), hard = p.rooms.filter((q) => (q.level || 0) === 0 && N.isOutdoor(q) && /driveway|patio|terrace|gravel/.test(q.type));
      p.openings.filter((w) => (w.level || 0) === 0 && w.kind === 'door' && w.w >= 220 && inn.some((q) => q.type === 'garage' && q.pts.some((a, i) => { const b = q.pts[(i + 1) % q.pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return Math.abs((w.x - a[0]) * (b[1] - a[1]) - (w.y - a[1]) * (b[0] - a[0])) / l < 40 && G.inPoly([(w.x + q.pts.reduce((s, v) => s + v[0], 0) / q.pts.length) / 2, (w.y + q.pts.reduce((s, v) => s + v[1], 0) / q.pts.length) / 2], q.pts); }))).forEach((w) => {
        const dir = [[1, 0], [-1, 0], [0, 1], [0, -1]].find((d) => !inn.some((q) => G.inPoly([w.x + d[0] * 60, w.y + d[1] * 60], q.pts)) && inn.some((q) => q.type === 'garage' && G.inPoly([w.x - d[0] * 60, w.y - d[1] * 60], q.pts)));
        if (!dir) return; o.vartu++; if (!hard.some((q) => q.type === 'driveway')) { o.be.push(t.id); return; }
        let g = 0; while (g < 3000 && !hard.some((q) => G.inPoly([w.x + dir[0] * (g + 5), w.y + dir[1] * (g + 5)], q.pts))) g += 10;
        o.visi.push(g); if (g > 60) o.tarpas.push(t.id + ' ' + (g >= 3000 ? 'nesusiduria' : g + ' cm')); }); });
    return o; });
  R.chk(r.vartu > 40, 'antžeminių garažo vartų > 40', 'KOKYBĖ', String(r.vartu));
  R.chk(!r.tarpas.length, `įvažiavimas siekia vartus (${r.vartu} vartai)`, 'APLINKA', `per veją ${r.tarpas.length}: ${r.tarpas.slice(0, 8).join('; ')}`);
  R.chk(!r.be.length, 'prie garažo yra įvažiavimas', 'APLINKA', `be įvažiavimo ${r.be.length}: ${r.be.slice(0, 8).join(', ')}`);
  const v = r.visi.sort((a, b) => a - b); console.log('  tarpas cm: min ' + v[0] + ', mediana ' + v[v.length >> 1] + ', maks ' + v[v.length - 1]);
  await A.close(); R.summary();
})().catch((e) => { console.error(e); process.exit(1); });
