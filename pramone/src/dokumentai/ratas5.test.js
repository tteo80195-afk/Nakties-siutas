import test from 'node:test'; import assert from 'node:assert/strict';
import { pakrauk } from '../branduolys/pakrauk.js'; import { skaiciuok } from '../statybininkas/index.js'; import { lapai } from './rinkinys.js'; import { laukas } from './lapas.js'; import { zymos, medzPav, tonos } from './breziniai.js'; import { matuok } from '../statybininkas/matas.js';
const R = await import('../tipai/registras.js'); await pakrauk();
const modelis = (t, id) => { const T = R.tipas(t), x = T.sablonai.find((q) => q.id === id); return T.sukurk({ ...Object.fromEntries(T.parametrai.map((q) => [q.id, q.numatyta])), ...x.param }); }, kiek = (S, k) => S.kiekiai.filter((q) => q.kodas === k).reduce((s, q) => s + q.kiekis, 0);
test('planai ir karkaso schemos užima bent 70 % lapo ilgesne kryptimi', () => {
  for (const [t, id] of [['pirtis', 'siaures-nameliai'], ['ateitis', 'sluoksniai'], ['ateitis', 'lasas'], ['bokstas', 'miesto-biurai'], ['hangaras', 'gamykla'], ['parkingas', 'miesto'], ['daugiabutis', 'l-namas']]) {
    const m = modelis(t, id); for (const l of lapai(m, null, { dalys: ['planai', 'karkasas'] }).filter((q) => q.aukstas && q.mastelis)) { const k = m.aukstai.find((a) => a.id === l.aukstas).kontura, dx = Math.max(...k.map((p) => p[0])) - Math.min(...k.map((p) => p[0])), dy = Math.max(...k.map((p) => p[1])) - Math.min(...k.map((p) => p[1])), F = laukas(l.w, l.h), q = 1000 / l.mastelis, u = Math.max(dx * q / (F.w - 124), dy * q / (F.h - 38)); assert.ok(u > 0.7, `${id} ${l.id} ${l.formatas} 1:${l.mastelis} – ${u.toFixed(2)}`); assert.ok(dx * q < F.w && dy * q < F.h, `${id} ${l.id} netelpa`); }
  }
});
test('surenkamos plokštės žiniaraštyje ir sąmatoje – tos pačios', () => { for (const id of ['plytu-sekcijinis', 'galerinis-medis']) { const m = modelis('daugiabutis', id), S = skaiciuok(m), z = zymos(m).sar.filter((q) => q.sur), A = z.reduce((s, q) => s + q.A, 0); assert.ok(A > 500, id); assert.ok(Math.abs(A - kiek(S, 'SUR-PER')) < 0.01 * A, `${id}: ${A} ir ${kiek(S, 'SUR-PER')}`); assert.equal(medzPav(z[0].medz, z[0].sur), 'surenkamos plokštės'); assert.ok(tonos(z[0]) < z[0].V * 2); assert.ok(S.konstrukcija.elementai.some((q) => /^Kiaurymėtoji/.test(q.pav)), `${id} patikroje`); } });
test('apvalūs skerspjūviai rašomi Ø, ne R; apvalios sienos storis – ne aukštis', () => { const m = modelis('ateitis', 'lasas'), s = zymos(m).sar.map((q) => String(q.sekcija)); assert.ok(s.some((q) => /^Ø\d{3}/.test(q))); assert.ok(!s.some((q) => /^R\d/.test(q))); assert.ok(!skaiciuok(m).konstrukcija.elementai.some((q) => /\bR\d{3,4}\b/.test(q.pav)));
  const p = modelis('parkingas', 'miesto'), z = zymos(p).sar.filter((q) => q.rusis === 'siena'); for (const q of z) assert.ok(+q.sekcija.replace(/\D/g, '') < 700, q.sekcija); const e = p.elementai.find((q) => q.meta?.dalis === 'sraigto šerdis'), v = matuok(e); assert.ok(v.A > 300 && v.A < 700, String(v.A)); });
test('kelių kilovatų poreikiui šilumos punktas nesiūlomas, didesniam – yra', () => { const S = skaiciuok(modelis('parkingas', 'miesto')); assert.equal(kiek(S, 'INZ-SIL-PUN'), 0); assert.equal(kiek(S, 'INZ-SIL-KON'), 0); assert.ok(kiek(skaiciuok(modelis('daugiabutis', 'l-namas')), 'INZ-SIL-PUN') > 50); });
test('eksplikacija: terasos nesumuojamos į patalpas, patalpų suma ne didesnė už aukšto plotą', async () => {
  const { svg } = await import('./rinkinys.js'), m = modelis('daugiabutis', 'plytu-sekcijinis'), S = skaiciuok(m); let n = 0;
  for (const l of lapai(m, null, { dalys: ['planai'] }).filter((q) => q.grupe === 'Planai')) { const t = String(svg(l)), a = S.ap.aukstai.find((q) => q.id === l.aukstas), vid = a.zonos.filter((z) => !['balkonas', 'tuscia'].includes(z.k)).reduce((s, z) => s + z.S, 0); assert.ok(vid <= a.S + 0.5, l.id); if (a.zonos.some((z) => z.k === 'balkonas')) { n++; assert.match(t, /be balkonų ir terasų/); assert.match(t, /Balkonai ir terasos/); } }
  assert.ok(n > 0);
});
test('plano lapas: bendri matmenys – pastato, ne terasų; pusaukščių lape pasakyta, kad tai pusė pastato', async () => {
  const { svg } = await import('./rinkinys.js'), sar = (t, id) => lapai(modelis(t, id), null, { dalys: ['planai'] }).filter((q) => q.grupe === 'Planai').map((l) => String(svg(l)));
  for (const t of sar('daugiabutis', 'taskinis-16')) { assert.match(t, />16600</); assert.doesNotMatch(t, />(21480|20180)</); }
  const P = sar('parkingas', 'pusaukstis'); assert.ok(P.length >= 3); for (const t of P) { assert.match(t, /viena pastato pusė; visas pastatas 57,10 × 35,56 m/); assert.doesNotMatch(t, /aukštai\. Tipinis/); }
  for (const id of ['miesto', 'kombinuotas']) for (const t of sar('parkingas', id)) assert.doesNotMatch(t, /viena pastato pusė/); for (const t of sar('daugiabutis', 'kvartalas-kiemas')) assert.doesNotMatch(t, /viena pastato pusė/);
});
