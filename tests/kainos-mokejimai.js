/* K, 2026-12-21: mokėjimų grafikas (N.Schedule.payments, duomenys data/orders/mokejimai.json → N.PAY_TERMS): avansas + etapų mokėjimai po akto + sulaikyta dalis = visa sutarties kaina;
   mėnesių srautas, rangovo finansavimo spraga (mažiau avanso → didesnė spraga), tipinė praktika su šaltiniais ir pastaba „ne teisinis patarimas“. Be naršyklės. */
const { load } = require('./kainos-load.js');
const { N, failed } = load();
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x).slice(0, 300)); } };
const S = N.Schedule, start = new Date(2027, 3, 1).getTime(), T = N.PAY_TERMS;
chk(T && T.terms && T.presets && /ne teisinis patarimas/.test(T.disclaimer), 'duomenys: tipinė praktika su pastaba „ne teisinis patarimas“');
['advance', 'stagePayment', 'retention', 'loan'].forEach((k) => chk(T.terms[k].sources && T.terms[k].sources.length && T.terms[k].sources.every((s) => /^https?:\/\//.test(s.url) && /\d{4}-\d{2}-\d{2}/.test(s.date)), `${k}: šaltiniai su nuoroda ir data`));
chk(T.terms.advance.min <= T.terms.advance.typical && T.terms.advance.typical <= T.terms.advance.max && T.terms.retention.typical === 0.05, 'avansas 10–15–30 %, sulaikymas 5 %');
const run = (id, o) => { const p = N.normalize(N.TEMPLATES.find((t) => t.id === id).build()); if (N.Core.migrate) N.Core.migrate(p); const e = N.estimate(p), ctx = S.prepare(p, e, {}), plan = S.simulate(p, e, start, { ctx, events: false }); return { plan, pay: S.payments(plan, o) }; };
['seimos-100', 'vila-220', 'cabin-40'].forEach((id) => {
  const { plan, pay } = run(id), sum = pay.events.reduce((a, e) => a + e.amount, 0), tot = plan.stages.reduce((a, s) => a + (s.cost || 0), 0);
  chk(Math.abs(sum - tot) < 2 && Math.abs(pay.total - tot) < 2, `${id}: avansas + etapai + sulaikyta dalis = sąmata (${Math.round(sum)} ≈ ${Math.round(tot)} €)`, [sum, tot]);
  chk(pay.events[0].kind === 'advance' && Math.abs(pay.events[0].amount - 0.15 * tot) < 2 && pay.events[pay.events.length - 1].kind === 'retention', `${id}: pirmas mokėjimas – avansas 15 %, paskutinis – sulaikyta dalis`);
  chk(pay.events.every((e, i, a) => i === 0 || a[i - 1].wd <= e.wd), `${id}: įvykiai chronologiški (${pay.events.length})`);
  chk(pay.months.length >= 6 && Math.abs(pay.months.reduce((a, m) => a + m.pay, 0) - tot) < 2, `${id}: mėnesių srautas ${pay.months.length} mėn., suma = sąmata`);
  chk(pay.peakGap >= 0, `${id}: rangovo didžiausia finansavimo spraga ${Math.round(pay.peakGap)} €`);
});
const a = run('seimos-100', { preset: 'saugus' }).pay, b = run('seimos-100', { preset: 'rangovui' }).pay;
chk(a.peakGap > b.peakGap && a.advance < b.advance, `mažesnis avansas → didesnė rangovo spraga (${Math.round(a.peakGap)} > ${Math.round(b.peakGap)} €)`);
const c = run('seimos-100', { advance: 0.2, retention: 0, scale: 1.15 }).pay; chk(Math.abs(c.advance - 0.2 * c.total) < 1 && c.retention === 0 && c.events.every((e) => e.kind !== 'retention'), 'savi procentai ir antkainis (scale 1,15) veikia');
chk(failed.length === 0, 'failai įsikelia', failed);
console.log(`KAINOS MOKĖJIMAI: ${bad ? 'KRENTA' : 'OK'} ${ok}/${ok + bad}`);
process.exit(bad ? 1 : 0);
