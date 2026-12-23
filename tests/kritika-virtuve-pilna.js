/* Kritiko testas: virtuvėje yra kaitlentė ir kriauklė (langui perpjovus spintelių eilę jos nedingsta), o rozetės ir jungikliai nekabo ant lango ar durų angos.
   node tests/kritika-virtuve-pilna.js [kas kelintas šablonas = 1] – tik skaičiavimas */
const L = require('./kokybe/lib.js');
(async () => {
  const R = L.checker('KRITIKA-VIRTUVE-PILNA'), A = await L.open({}), st = +process.argv[2] || 1;
  const r = await A.pg.evaluate((st) => { const o = { n: 0, hob: [], sink: [], roz: 0, rozBad: 0, rozH: [], err: 0 };
    N.TplPlus.all().filter((t, i) => i % st === 0).forEach((t) => { let p; try { p = N.TplPlus.slopeFor(N.normalize(t.build()), t); N.furnCheckFix(p, { any: true }); N.TplPlus.afterFurn(p, t.id); if (N.kitchenWindowFix) N.kitchenWindowFix(p); } catch (e) { return; }
      const K = (p.items || []).filter((i) => /^(kit-base|kit-base-low|kit-corner|kit-corner-unit|kit-corner-unit-low|kit-island|island|kitchen|kitchenL|kitchenCorner|hob|stove|sink-kitchen)/.test(i.cat)); if (!K.length) return; o.n++;
      const w = (i) => N.itemDims(i).w, run = K.filter((i) => /^kit-base/.test(i.cat)), oth = K.filter((i) => !/^kit-base/.test(i.cat));
      if (!run.some((i) => i.fx === 'hob' || (!i.fx && w(i) > 120)) && !oth.length) o.hob.push(t.id);
      if (!run.some((i) => i.fx === 'sink' || !i.fx) && !oth.length) o.sink.push(t.id);
      let pts = []; try { pts = N.Rozetes.points(p); } catch (e) { o.err++; } let b = 0;
      pts.forEach((q) => { o.roz++; const z = q.z || 30; if (p.openings.some((a) => { if ((a.level || 0) !== (q.level || 0)) return false; const s = a.sill || 0; return Math.hypot(a.x - q.x, a.y - q.y) < a.w / 2 - 4 && z > s + 3 && z < s + a.h - 3 && (a.kind === 'window' || a.kind === 'door'); })) b++; });
      if (b) { o.rozBad += b; o.rozH.push(t.id + ' ' + b); } }); return o; }, st);
  R.chk(r.n > 20 && !r.err, 'virtuvių > 20, rozetės perskaitytos', 'KOKYBĖ', r.n + ', klaidų ' + r.err);
  R.chk(!r.hob.length, `virtuvėje yra kaitlentė (${r.n})`, 'INTERJERAS', `nėra ${r.hob.length}: ${r.hob.slice(0, 8).join(', ')}`);
  R.chk(!r.sink.length, `virtuvėje yra kriauklė (${r.n})`, 'INTERJERAS', `nėra ${r.sink.length}: ${r.sink.slice(0, 8).join(', ')}`);
  R.chk(!r.rozBad, `rozetės ir jungikliai ne lango / durų angoje (${r.roz})`, 'INTERJERAS', `${r.rozBad} taškų, ${r.rozH.length} namų: ${r.rozH.slice(0, 8).join(', ')}`);
  await A.close(); R.summary();
})().catch((e) => { console.error(e); process.exit(1); });
