// 5 ratas: niekas neskaičiuojama du kartus – šlaitinis stogas, sienų apdaila, parkingų turėklai
import test from 'node:test'; import assert from 'node:assert/strict';
import { pakrauk } from '../branduolys/pakrauk.js'; import * as R from '../tipai/registras.js'; import { skaiciuok } from './skaiciuok.js'; import { matuok } from './matas.js'; import { vaidmuo, isorine } from './vaidmuo.js';
const { sveikai } = await import('./inzinerija.js');
await pakrauk();
const modelis = (t, id) => { const T = R.tipas(t), x = T.sablonai.find((q) => q.id === id); return T.sukurk({ ...Object.fromEntries(T.parametrai.map((q) => [q.id, q.numatyta])), ...x.param }); }, kiek = (S, r) => S.kiekiai.filter((q) => r.test(q.kodas) && q.vnt === 'm2').reduce((s, q) => s + q.kiekis, 0);
test('šlaitinio stogo danga – vieną kartą, stogo, ne fasado eilutėje', () => { const m = modelis('daugiabutis', 'galerinis-medis'), S = skaiciuok(m), sl = m.elementai.filter((e) => /šlaitas/.test(e.meta?.pav || '')).reduce((s, e) => s + matuok(e).A, 0); assert.ok(sl > 100); assert.ok(Math.abs(kiek(S, /^STO/) - sl) < 1); assert.ok(kiek(S, /^FAS-VED/) < 30); });
test('pirčių sienų apdaila neskaičiuojama antrą kartą iš fasado aprašo', () => { for (const x of R.tipas('pirtis').sablonai) { const m = modelis('pirtis', x.id), S = skaiciuok(m), sien = m.elementai.filter((e) => vaidmuo(e) === 'isorine' && isorine(e).fas).reduce((s, e) => s + matuok(e).A, 0), kont = S.ap.aukstai.filter((a) => a.nr >= 0).reduce((s, a) => s + a.P * a.h, 0), ap = kiek(S, /^FAS-(MED|KLI|VED|TIN|BET)/); assert.ok(ap <= Math.max(kont, sien) * 1.1, `${x.id}: apdaila ${ap.toFixed(0)}, kontūras ${kont.toFixed(0)}, sienos ${sien.toFixed(0)}`); } });
test('parkingo turėklai – kraštų ilgis × 1,1 m, ne visas aukšto aukštis', () => { for (const id of ['prekybos', 'oro-uosto']) { const S = skaiciuok(modelis('parkingas', id)), il = S.ap.aukstai.reduce((s, a) => s + a.P, 0), t = kiek(S, /^FAS-TUR/); assert.ok(t > il * 0.3 && t < il * 1.5, `${id}: ${t.toFixed(0)} m² prie ${il.toFixed(0)} m kraštų`); } });
test('liftų eilučių pastabose – sveiki liftai, kurių suma lygi kiekiui; maža galia – be transformatorinės, bet tai parašyta', () => {
  assert.deepEqual(sveikai([16.4, 14.3, 14.3]), [17, 14, 14]); assert.deepEqual(sveikai([2, 3]), [2, 3]);
  for (const [t, id] of [['ateitis', 'dangaus-tiltai'], ['ateitis', 'vartai'], ['bokstas', 'miesto-biurai']]) { const S = skaiciuok(modelis(t, id)); for (const q of S.kiekiai.filter((x) => /^LIF-(KEL|GRE)/.test(x.kodas))) { const e = JSON.stringify(q), n = [...e.matchAll(/(\d+(?:,\d+)?) × [\d,]+ m\/s/g)].map((x) => x[1]); assert.ok(n.length, `${id} ${q.kodas}`); assert.ok(n.every((x) => !x.includes(',')), `${id}: ${n}`); assert.equal(n.reduce((a, b) => a + +b, 0), q.kiekis, `${id} ${q.kodas}`); } }
  const S = skaiciuok(modelis('parkingas', 'ikrovimo')); assert.ok(!S.kiekiai.some((q) => q.kodas === 'ELE-TRA')); assert.ok(S.inzinerija.sistemos.find((s) => s.id === 'elektra').eilutes.some((e) => e.kodas === 'prijungimas-0-4'));
});
test('sienų apdailos ne daugiau, negu modelyje yra sienų paviršių; šlapios patalpos nemažinamos', () => {
  for (const [t, id] of [['ateitis', 'lasas'], ['ateitis', 'bustine'], ['ateitis', 'sluoksniai'], ['bokstas', 'lesis-prie-upes'], ['daugiabutis', 'l-namas']]) {
    const m = modelis(t, id), S = skaiciuok(m), sie = kiek(S, /^SIE/), pav = m.elementai.filter((e) => ['siena', 'pertvara'].includes(e.rusis) && !/stikl/.test(e.medz)).reduce((s, e) => s + 2 * matuok(e).A, 0) + S.ap.fas.filter((x) => !/STI|DVI|LAM|TUR/.test(x.kodas)).reduce((s, x) => s + x.S, 0);
    assert.ok(sie <= pav * 1.02, `${id}: apdaila ${sie.toFixed(0)}, sienų paviršiai ${pav.toFixed(0)}`); const san = S.ap.zKat.sanitarine; if (san) assert.ok(kiek(S, /^SIE-PLY/) >= san.sienos * 0.99, id);
  }
});
test('medinės kolonos ir sijos mazguose – be armatūros ir apkabų', async () => {
  const { mazguSarasas } = await import('../dokumentai/mazgai.js'); let medines = 0;
  for (const [t, id] of [['pirtis', 'rotonda'], ['pirtis', 'ezero-pirtis'], ['pirtis', 'siaures-nameliai'], ['hangaras', 'arka-mediena'], ['daugiabutis', 'galerinis-medis']]) { const m = modelis(t, id), S = skaiciuok(m); for (const z of mazguSarasas(m, S.ap, { sienos: 0.2, stogas: 0.15 })) { const Z = [], q = { R() {}, T() {}, Z: (x, y, s) => Z.push(s), m() {}, v() {}, X: (x) => x, Y: (y) => y, L: { apskritimas() {} } }; z.piesk(q); if (Z.some((s) => /^(Kolona|Sija) .*(medien|CLT)/i.test(s))) { medines++; assert.ok(!Z.some((s) => /armatūra|Apkabos/i.test(s)) || !/^(Medin|Sijos)/.test(z.pav), `${id}: ${z.pav} – ${Z.join('; ')}`); } } }
  assert.ok(medines >= 4, String(medines));
});
test('stogai: želdinys modelyje = apželdintas stogas sąmatoje, bendras stogo plotas nepadidėja; požemio plokštė po parku – su hidroizoliacija', () => {
  for (const id of ['ziedas', 'sluoksniai', 'lasas', 'bustine']) { const m = modelis('ateitis', id), S = skaiciuok(m), zel = m.elementai.filter((e) => e.rusis === 'iranga' && e.sluoksnis === 'konstrukcija' && e.medz === 'zole').reduce((s, e) => s + matuok(e).A, 0); assert.ok(zel > 100, id); assert.ok(Math.abs(kiek(S, /^STO-ZAL/) - zel) < zel * 0.02, `${id}: ${kiek(S, /^STO-ZAL/)} ≠ ${zel}`); assert.ok(kiek(S, /^STO-(ZAL|PLO|TER)/) <= S.ap.stogas * 1.02 + 1, id); }
  const m = modelis('parkingas', 'po-parku'), S = skaiciuok(m), a = S.ap.aukstai[0]; assert.ok(kiek(S, /^PAM-HID/) > S.ap.sienosPozem + a.Sb * 1.9, 'dugnas ir viršus');
});
test('mazguose – laikanti plokštė, o ne grindų danga; stogo mazgas pagal stogo rūšį', async () => {
  const { mazguSarasas, stogoRusis } = await import('../dokumentai/mazgai.js');
  for (const [t, id, rus] of [['pirtis', 'rotonda', 'zalias'], ['hangaras', 'arka-mediena', 'plokste'], ['daugiabutis', 'galerinis-medis', 'plokste'], ['ateitis', 'lasas', 'zalias'], ['bokstas', 'miesto-biurai', 'plokscias']]) { const m = modelis(t, id), S = skaiciuok(m), Z = []; assert.equal(stogoRusis(m), rus, id); const q = { R() {}, T() {}, Z: (x, y, s) => Z.push(s), m() {}, v() {}, X: (x) => x, Y: (y) => y, L: { apskritimas() {} } }; for (const z of mazguSarasas(m, S.ap, { sienos: 0.2, stogas: 0.15 })) z.piesk(q);
    for (const s of Z) { const n = /^(?:Perdanga|Stogo perdanga) (\d+) mm/.exec(s); if (n) assert.ok(+n[1] >= 100, `${id}: ${s}`); } assert.equal(Z.some((s) => /EPS/.test(s)), rus !== 'plokste', id); assert.equal(Z.some((s) => /Substratas/.test(s)), rus === 'zalias', id); }
});
test('šaltinių tekstuose klientui – be darbinių pastabų, bet abejonė lieka pažymėta', async () => {
  const { SALTINIAI } = await import('../kainos/saltiniai.js'), { NORMOS } = await import('../normos/saltiniai.js'), re = /ištrauko[sj]|ištrauktam|neskaityt|neradau|nerašau|neatidar|nepavyko|yahoo|matyt[ai]s? tik/i;
  for (const [k, q] of Object.entries(SALTINIAI)) assert.ok(!re.test(`${q.pav} ${q.trumpai}`), `${k}: ${q.trumpai}`); for (const [k, q] of Object.entries(NORMOS)) assert.ok(!re.test(`${q.t} ${q.s} ${q.past || ''} ${q.p}`), `${k}: ${q.t} ${q.past}`);
  assert.ok(Object.values(NORMOS).filter((q) => !q.ok).length > 0); assert.equal(SALTINIAI[Object.keys(SALTINIAI).find((k) => /Skelbiu\.lt skelbimas/.test(SALTINIAI[k].trumpai))].ok, 0);
});
test('viešbučio numeriai – su vėsinimu ir konvektoriais, butai – ne', () => {
  for (const [t, id] of [['bokstas', 'apvalus-viesbutis'], ['ateitis', 'pusmenulis']]) { const S = skaiciuok(modelis(t, id)), n = S.ap.zKat.butas.S; assert.ok(kiek(S, /^INZ-SIL-KON/) > n, id); assert.ok(kiek(S, /^INZ-SIL-GYV/) < 1, id); const kW = S.kiekiai.find((q) => q.kodas === 'INZ-SAL').kiekis; assert.ok(kW * 1000 / S.ap.bendras > 9, `${id}: ${kW} kW`); }
  const S = skaiciuok(modelis('daugiabutis', 'l-namas')); assert.ok(Math.abs(kiek(S, /^INZ-SIL-GYV/) - S.ap.zKat.butas.S) < 1);
});
