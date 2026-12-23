#!/usr/bin/env node
/* KRITIKA: ar kiekvienas kambarys sąmatoje turi pilną apdailą (be 3D). Eina per šablonus (kas N-tąjį) ir 20 Aruodo namų neatidaro.
   node tests/kritika-samata.js [imtis=60]. Tik skaito; išvestis – trūkumų suvestinė. */
const L = require('./kokybe/lib.js');
(async () => {
  const A = await L.open({}), pg = A.pg, n = +process.argv[2] || 60;
  const ids = await pg.evaluate((n) => { const a = N.TplPlus.all().map((t) => t.id), s = Math.max(1, a.length / n), o = []; for (let i = 0; i < a.length; i += s) o.push(a[Math.floor(i)]); return o; }, n);
  const R = await pg.evaluate((ids) => {
    const miss = {}, ex = {}, put = (k, t, r) => { miss[k] = (miss[k] || 0) + 1; (ex[k] = ex[k] || []).length < 4 && ex[k].push(t + ':' + r); };
    let rooms = 0, bad = []; const stat = { angokr: 0, palVid: 0, palLauk: 0, durApv: 0, vent: 0, gaud: 0, n: 0 };
    ids.forEach((id) => {
      try {
        const t = N.TplPlus.all().find((q) => q.id === id), p = t.build ? t.build() : N.TplPlus.build(id), D = N.Core.derive(p), Ls = D.takeoff.lines;
        stat.n++; const has = (re) => D.cost.lines.some((l) => re.test(l.name || '')); // pavadinimai – tik sąmatoje (takeoff eilutėse jų gali nebūti)
        if (has(/angokrašč/i)) stat.angokr++; if (has(/vidaus palang|palangė.*vid/i)) stat.palVid++; if (has(/palang/i)) stat.palLauk++; if (has(/apvad/i)) stat.durApv++; if (has(/ventiliacijos kaminėl|alsuokl/i)) stat.vent++; if (has(/sniego/i)) stat.gaud++;
        p.rooms.forEach((r) => {
          const T = N.ROOM_TYPES[r.type] || {}; if (T.outdoor || r.type === 'terrace' || r.type === 'balcony') return; rooms++;
          const m = Ls.filter((l) => (l.el || []).some((e) => e.k === 'room' && e.id === r.id) || (l.basis && (l.basis.el || []).some((e) => e.k === 'room' && e.id === r.id)));
          const c = (re) => m.some((l) => re.test(l.code || l.id || '')) , nmx = (re) => m.some((l) => re.test(l.name || ''));
          const tag = r.type + (r.level < 0 ? '(rūsys)' : '');
          const fm = N.MAT[r.floor || T.floor], wm = N.MAT[r.wall || T.wall], cm = N.MAT[r.ceil || 'ceil-gk-white'];
          if (!m.length) return put('0 eilučių: ' + tag, id, r.name);
          if (!(fm && fm.price)) put('grindų danga be kainos: ' + (r.floor || T.floor) + ' / ' + tag, id, r.name);
          if (!(wm && wm.price)) put('sienų apdaila be kainos: ' + (r.wall || T.wall) + ' / ' + tag, id, r.name);
          if (!m.some((l) => /lubos|lubų/i.test(l.name || '') || /^LUB/.test(l.code || ''))) put('lubų eilutės nėra: ' + tag, id, r.name);
          if (T.wet && !nmx(/plytel/i)) put('drėgna patalpa be plytelių: ' + tag, id, r.name);
          if (!nmx(/grindjuost/i)) put('be grindjuosčių: ' + tag + ' [' + (fm && fm.tex) + ']', id, r.name);
          if (!nmx(/tinkavim/i) && !nmx(/glaist/i)) put('nei tinko, nei glaisto pavadinime: ' + tag, id, r.name);
        });
      } catch (e) { bad.push(id + ' ' + e.message); }
    });
    // vieno namo pilnos eilutės
    const p = N.TplPlus.all().find((q) => q.id === 'dviaukstis-180'); const D = p && N.Core.derive(p.build());
    return { rooms, miss, ex, stat, bad: bad.slice(0, 5), lines: D && D.cost.lines.map((l) => [l.stage, l.id, l.name, l.qty, l.unit, Math.round(l.t)].join(' | ')) };
  }, ids);
  console.log('šablonų', ids.length, 'kambarių', R.rooms, JSON.stringify(R.stat), R.bad);
  Object.entries(R.miss).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => console.log(v, k, '–', R.ex[k].join('; ')));
  if (process.argv.includes('--eilutes')) console.log((R.lines || []).join('\n'));
  await A.close();
})();
