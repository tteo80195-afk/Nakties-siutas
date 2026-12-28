import test from 'node:test'; import assert from 'node:assert/strict';
import { VISI, bokstas, hangaras, ateitis } from './pavyzdziai.js'; import { skaiciuok } from './skaiciuok.js'; import { betonoGniuzdymas, plienoKlupdymas, vejoSlegis } from './konstrukcija.js'; import { profilis } from './profiliai.js';
const art = (a, b, t, p = '') => assert.ok(Math.abs(a / b - 1) <= t, `${p}: ${a} ≠ ${b}`), rask = (K, re) => K.elementai.find((e) => re.test(e.pav));
test('klupdymas ir vėjo slėgis sutampa su ranka suskaičiuotais pavyzdžiais', () => {
  const k = plienoKlupdymas(profilis('HEB300'), 6, 355); art(k.lam, (6000 / 75.8) / 76.4, 0.01, 'λ'); art(k.chi, 0.505, 0.03, 'χ c kreivė');
  art(vejoSlegis(10, 24, 0.05, 2), 0.36 * 2.35, 0.02, 'II vietovė z=10: ce ≈ 2,35'); const b = betonoGniuzdymas(5000, 0.25, 0.5, 3, 30); art(b.Fi, 0.92, 0.001, 'Φ = min(1,14·0,92 − 0,02·6; 0,92)');
});
test('visa apkrova pasiekia pamatą: atramų suma = apkrovų suma', () => {
  for (const id of ['bokstas', 'daugiabutis', 'parkingas']) { const r = skaiciuok(VISI[id]()), K = r.konstrukcija; assert.equal(K.kelias.suPamatu, K.kelias.atramu, id); assert.equal(K.kelias.neperduota, 0, id); }
  const r = skaiciuok(bokstas()), sl = 41 * (42 * 42 - 6) * (7.5 + 1.5 + 0.8) ; art(r.konstrukcija.kelias.svoris, sl, 0.35, 'G eilė'); });
test('dangoraižio kolona: NEd artima ranka suskaičiuotai', () => { const K = skaiciuok(bokstas()).konstrukcija, k = rask(K, /^Kolona/); const N = +k.N; const A = 8.4 * 8.4; assert.ok(N > A * 0.6 * 40 * 12 && N < A * 1.2 * 42 * 18, 'N ' + N); });
test('pašalinus koloną apačioje, patikra tai parodo', () => { const m = ateitis(); m.elementai.find((e) => e.id === 'kol-3').kartoti = m.elementai.find((e) => e.id === 'kol-3').kartoti.slice(1); const K = skaiciuok(m).konstrukcija; assert.ok(K.ispejimai.some((x) => x.kodas === 'apkrovos-kelias'), 'nerasta'); });
test('pašalinus pamatus, patikra tai parodo', () => { const m = hangaras(); m.elementai = m.elementai.filter((e) => e.rusis !== 'pamatas'); assert.ok(skaiciuok(m).konstrukcija.ispejimai.some((x) => x.kodas === 'atrama-be-pamato')); });
test('susilpnintas profilis nepakanka', () => { const m = hangaras(); for (const e of m.elementai) if (e.rusis === 'santvara') e.profilis = 'SHS60x4'; const e = rask(skaiciuok(m).konstrukcija, /^Santvara/); assert.equal(e.bukle, 'nepakanka'); assert.ok(e.siulymas); });
test('vėjas ir standumas: nuo 25 aukštų patikra privaloma, plonesnis branduolys – didesnis poslinkis', () => { const K = skaiciuok(bokstas()).konstrukcija, d = rask(K, /poslinkis/); assert.ok(d && d.isnaudojimas > 0.2 && d.isnaudojimas < 2); const m = bokstas(); for (const e of m.elementai) if (e.id.startsWith('br-')) { const i = e.dydis[0] < e.dydis[1] ? 0 : 1; e.dydis[i] = 0.2; } assert.ok(rask(skaiciuok(m).konstrukcija, /poslinkis/).isnaudojimas > d.isnaudojimas * 1.4); });
test('kiekviena eilutė turi formulę, dydžius ir pagrindą; nėra NaN', () => { for (const [id, fn] of Object.entries(VISI)) for (const e of skaiciuok(fn()).konstrukcija.elementai) { assert.ok(e.formule && e.pagrindas && e.dydziai.length, id + e.pav); assert.ok(e.isnaudojimas == null || Number.isFinite(e.isnaudojimas), id + e.pav); assert.ok(!/NaN|undefined|Infinity/.test(JSON.stringify(e)), id + JSON.stringify(e)); } });
test('plienbetonio sija sutampa su skaičiavimu ranka (IPE550, plokštė 140 mm, beff 3,25 m, C35)', async () => {
  const { plienbetonis } = await import('./konstrukcija.js'), k = plienbetonis(profilis('IPE550'), 3.25, 0.14, 355, 35);
  art(k.M, 13440 * 0.355 * (0.275 + 0.14 - 0.074 / 2), 0.01, 'MRd'); assert.equal(k.eta, 1); assert.ok(k.I > 2 * 671e-6 && k.I < 3.2 * 671e-6);
});
