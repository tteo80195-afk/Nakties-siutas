/* K: etapų trukmės pagal kiekius ir brigadų našumą (schedule.js prepare, data/schedule productivity) ir išlaidos pagal mėnesius (N.Schedule.monthly / cash). Be naršyklės. */
const { load, projects } = require('./kainos-load.js');
const { N, failed } = load();
let ok = 0, bad = 0; const chk = (c, m) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m); } };
chk(!failed.length, 'failai įsikelia ' + failed.join(' | '));
const S = N.Schedule, D = N.SCHEDULE_DATA, start = new Date(2027, 3, 1).getTime();
const P = Object.fromEntries(projects(N).map((x) => [x.id, x.p]));
const sim = (id, o) => { const e = N.estimate(P[id]); return { e, s: S.simulate(P[id], e, start, Object.assign({ events: false }, o)) }; };
chk(D.productivity && D.productivity.siteNorms.length >= 4 && D.stages.filter((s) => s.crew > 0).length >= 15, 'duomenyse yra našumo normos ir brigadų dydžiai (' + D.stages.filter((s) => s.crew > 0).length + ' etapų)');
// etalonas: ~130 m² namo trukmė artima tyrimo trukmei (kalibravimas)
const ref = sim('seimos-100'), ctx = S.prepare(P['seimos-100'], ref.e, {});
const near = ctx.stages.filter((s) => s.src.crew && s.byQty && !s.src.qtyGroup).every((s) => Math.abs(s.dur.mode / (s.src.durationWorkdays.mode * (s.src.scalesWithArea ? ctx.scale : 1)) - 1) < 0.15); // ±15 % (rinka +10 % trukmėms, 2026-12-20; M08 po P pakeitimų 1,13)
chk(near, 'etaloninio namo (seimos-100) etapų trukmė ≈ tyrimo trukmė (±15 %, įskaitant rinką +10 %)');
// kiekiai keičia trukmę: rūsys ilgina pamatus, šlaitas – sklypo paruošimą
const base = sim('seimos-100').s, rus = sim('su-rusiu').s, slope = sim('sklypas').s;
const d = (s, k) => (s.stages.find((x) => x.key === k) || {}).work;
chk(d(rus, 'M02') > d(base, 'M02') * 1.8, `rūsys pailgina pamatų etapą: M02 ${d(base, 'M02')} → ${d(rus, 'M02')} d. d.`);
const m01 = slope.stages.find((x) => x.key === 'M01');
chk(m01 && m01.siteRows && m01.siteRows.some((r) => r.code === 'PAM-08') && m01.work > d(base, 'M01') + 1.5, `šlaitas: sklypo paruošime atraminė sienutė ir kasimas (${m01 && m01.siteRows.map((r) => r.code + ' ' + r.days.toFixed(1) + ' d.').join(', ')}): M01 ${d(base, 'M01')} → ${m01 && m01.work} d. d.`);
// sklypo paruošimo kaina ir darbai – tame pačiame etape (PAM-08 kaina perkelta į M01)
const c01 = ctx.stages.find((s) => s.id === 'M01');
chk(c01.src.qtyGroup === 'site' && c01.est.includes('prep') && c01.src.estLines.includes('PAM-08'), 'M01: kaina ir trukmė – sklypo paruošimas (PAM-08 priskirta)');
// karkasas
const fr = JSON.parse(JSON.stringify(P['seimos-100'])); fr.exterior.structure = 'SIE-04';
const sf = S.simulate(fr, N.estimate(fr), start, { events: false });
chk(sf.stages[0].key === 'K01' && sf.stages.some((s) => s.key === 'K03' && s.byQty), 'karkasinis namas: K01 pirmas, K03 pagal kiekius');
// didesnis namas ilgiau, bet < tiesiškai
const big = sim('mansarda-130').s, sm = sim('_bandymas').s;
chk(big.total > base.total && sm.total < base.total, `trukmė auga su namu: ${sm.total} (73 m²) < ${base.total} (129 m²) < ${big.total} d. d. (203 m²)`);
// išlaidos pagal mėnesius
const mo = S.monthly(base.s || base);
const sum = mo.months.reduce((a, m) => a + m.cost, 0), stSum = base.stages.reduce((a, s) => a + s.cost, 0);
chk(Math.abs(sum - stSum) < 1 && Math.abs(mo.months[mo.months.length - 1].cum - stSum) < 1, `mėnesių suma ${Math.round(sum)} = etapų suma ${Math.round(stSum)}; kaupiamoji sutampa`);
chk(mo.months.length >= 8 && mo.months.every((m, i, a) => !i || m.k === a[i - 1].k + 1), `mėnesiai be spragų (${mo.months.length})`);
const cf = S.cash(base);
chk(cf.svg.includes('<svg') && cf.svg.includes('class="cc"') && cf.max === mo.max && cf.months.length === mo.months.length, 'cash(): stulpeliai + kaupiamoji linija, API išlaikytas');
// animacijų duomenų struktūra (E11)
const ap = S.animPlan(slope);
chk(ap.length === slope.stages.length && ap.every((a) => a.phases.length && a.workers > 0 && a.phases[0].t0 >= a.t0 - 1e-6 && Math.abs(a.phases[a.phases.length - 1].t1 - a.t1) < 0.05), `animPlan: ${ap.length} etapų, fazės užpildo etapo laiką`);
const a1 = ap.find((a) => a.key === 'M01');
chk(a1.phases.map((f) => f.id).join() === 'setout,dig,level,walls' && a1.machines.includes('ekskavatorius') && a1.phases[3].t1 - a1.phases[3].t0 > a1.phases[1].t1 - a1.phases[1].t0, 'sklypo paruošimas: fazės nužymėjimas → kasimas → lyginimas → atraminės sienutės (sienutės ilgesnės už kasimą šlaite)');
console.log(bad ? `TRUKMĖS: KLAIDA ${bad}` : `TRUKMĖS: OK ${ok}/${ok + bad}`);
process.exit(bad ? 1 : 0);
