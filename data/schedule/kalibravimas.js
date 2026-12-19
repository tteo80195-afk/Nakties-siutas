#!/usr/bin/env node
/* K: brigadų dydžių kalibravimas (data/schedule/lt-vienbutis.json → stage.crew). Etaloninis namas ~130 m²: mūras – tests/golden/projects/seimos-100.json,
   karkasas – tas pats projektas su sienomis SIE-04 (kainyno valandos skirtingos). crew = darbo valandos ÷ (8 × našumas × augimas × tyrimo trukmė).
   Naudojimas: node data/schedule/kalibravimas.js [--write]   (po to: node tools/schedule-data.js). Be --write tik parodo. */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const { load, projects } = require(path.join(root, 'tests', 'kainos-load.js'));
const f = path.join(__dirname, 'lt-vienbutis.json');
const D = JSON.parse(fs.readFileSync(f, 'utf8'));
D.productivity.__calib = true;
const { N, sb } = load();
sb.N.SCHEDULE_DATA = JSON.parse(JSON.stringify(D)); // be crew – tik valandos
sb.N.SCHEDULE_DATA.stages.forEach((s) => { delete s.crew; });
const base = projects(N).find((x) => x.id === 'seimos-100').p;
const out = {};
for (const system of ['masonry', 'frame']) {
  const p = JSON.parse(JSON.stringify(base));
  p.exterior = Object.assign({}, p.exterior, { structure: system === 'frame' ? 'SIE-04' : 'SIE-01' });
  N.Core.derive && N.Core.derive.invalidate && N.Core.derive.invalidate(p);
  const est = N.estimate(p);
  const ctx = N.Schedule.prepare(p, est, { system });
  const P = D.productivity, grow = Math.pow(ctx.area / D.area.baseM2.value, P.crewGrowth.value);
  ctx.stages.forEach((s) => {
    const sc = D.stages.find((x) => x.id === s.id), dw = sc.durationWorkdays;
    if (sc.durationUnit === 'calendar' || !(s.hrs > 0)) return;
    const k = sc.scalesWithArea ? ctx.scale : 1;
    const target = dw.mode * k - (sc.qtyGroup ? (sc.fixedDays || 0) * (sc.scalesWithArea ? ctx.scale : 1) + (s.siteDays || 0) / P.efficiency.value : 0);
    if (!(target > 0.2)) return; // visa trukmė – sklypo normos / pastovi dalis
    out[s.id] = { crew: +(s.hrs / (P.hoursPerDay * P.efficiency.value * grow * target)).toFixed(1), hrs: Math.round(s.hrs), days: +target.toFixed(1), area: +ctx.area.toFixed(0) };
  });
}
console.log(Object.entries(out).map(([k, v]) => `${k}: brigada ${v.crew} (valandos ${v.hrs}, tikslas ${v.days} d.)`).join('\n'));
if (process.argv.includes('--write')) {
  D.stages.forEach((s) => { if (out[s.id]) { s.crew = out[s.id].crew; s.crewSource = `kalibruota etaloniniam ${out[s.id].area} m² namui (${s.system === 'frame' ? 'karkasas' : 'mūras'}): ${out[s.id].hrs} val. ÷ tyrimo trukmė ${out[s.id].days} d. – prielaida, tikslinama`; } });
  delete D.productivity.__calib;
  fs.writeFileSync(f, JSON.stringify(D, null, 2));
  console.log('Įrašyta', path.relative(root, f));
}
