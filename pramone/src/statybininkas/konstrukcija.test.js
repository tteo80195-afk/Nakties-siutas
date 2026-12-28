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
test('perdavimo santvara: jėga tarp dviejų atramų pasidalija, įstrižainės jėga = V/sinθ', async () => {
  const { perdavimas } = await import('./perdavimas.js'); const e = (a, b, rusis = 'santvara') => ({ id: 's' + a + b, rusis, medz: 'plienas-S355', profilis: 'SHS300x15', kelias: [a, b] });
  // 3 m aukščio santvara, tarpatramis 8 m, viduryje kolona 1000 kN; tinklelis: iš viduriu apačios į viršutinius galų mazgus
  const el = [e([0, 0, 0], [4, 0, 0]), e([4, 0, 0], [8, 0, 0]), e([0, 0, 3], [4, 0, 3]), e([4, 0, 3], [8, 0, 3]), e([0, 0, 3], [4, 0, 0]), e([8, 0, 3], [4, 0, 0])], st = (x) => ({ a: [x, 0, -3], b: [x, 0, 3], bx: 0.4, by: 0.4, mt: 'betonas' }), P = perdavimas(el, [st(0), st(8), { ...st(4), a: [4, 0, 0] }]);
  const V = [{ rus: 'k', x: 0, y: 0 }, { rus: 'k', x: 8, y: 0 }], t = P.kelias([4, 0], 0, V); assert.ok(t); assert.equal(t.r.length, 2); for (const [, d] of t.r) assert.ok(Math.abs(d - 0.5) < 0.01, String(d));
  P.pridek(t, 1000); const N = Math.max(...P.grupes()[0].sch.S.filter((s) => s.s && Math.abs(s.c[2]) > 0.1).map((s) => Math.abs(s.N))); assert.ok(Math.abs(N - 500 / (3 / 5)) < 15, String(N));
  // santvara, kuri remiasi tik viena linija, o eina per visą perimetrą, nelaikoma atrama
  assert.equal(perdavimas([...el, e([8, 0, 0], [8, 12, 0]), e([8, 12, 0], [0, 12, 0])], []).kelias([8, 12], 0, V), null);
});
test('perkeliamoji sija nelaiko, jei prie vieno galo nėra atramos', async () => {
  const { perdavimas } = await import('./perdavimas.js'), el = [{ id: 'b', rusis: 'sija', medz: 'gelzbetonis-C35', pos: [3, 0, 2.4], dydis: [6, 0.4, 0.6] }], a = { rus: 'k', x: 0.1, y: 0 }, b = { rus: 'k', x: 5.9, y: 0 };
  assert.equal(perdavimas(el).kelias([2, 0], 3, [a]), null); const t = perdavimas(el).kelias([2, 0], 3, [a, b]); assert.ok(Math.abs(t.r[0][1] - 2 / 3) < 1e-9);
});
test('fasado įstrižinis tinklas: EI ir GA pagal rankinį skaičiavimą', async () => {
  const { apvalkalas } = await import('./apvalkalas.js'); const k = [[0, 0], [20, 0], [20, 20], [0, 20]], el = []; for (const [x0, y0, x1, y1] of [[0, 0, 10, 0], [20, 0, 10, 0], [0, 20, 10, 20], [20, 20, 10, 20], [0, 0, 0, 10], [0, 20, 0, 10], [20, 0, 20, 10], [20, 20, 20, 10]]) el.push({ id: 'd' + x0 + y0 + x1 + y1, rusis: 'rysys', medz: 'plienas-S355', profilis: 'CHS508x20', meta: { santvarineOda: true }, kelias: [[x0, y0, 0], [x1, y1, 10]] });
  const r = apvalkalas(el, { z: 0, h: 10 }, [k], () => 30), A = Math.PI * (0.508 ** 2 - 0.468 ** 2) / 4; assert.equal(r.rusis, 'tinklas'); const s = Math.SQRT1_2; assert.ok(Math.abs(r.EI[0] / (210e6 * A * s ** 3 * (4 * 100 + 4 * 25)) - 1) < 0.01); assert.ok(Math.abs(r.GA[0] / (210e6 * A * s ** 3 * 4) - 1) < 0.01);
});
test('sijos juosta ir tarpatramis imami iš jos vietos, ne iš ašių tinklo (pasuktos sijos)', async () => {
  const { sijuVieta, asys } = await import('./sijos.js'); const ks = [[[0, 0], [30, 0], [30, 10], [0, 10]]], S = (id, x, y, L, h, kampas, kartoti) => ({ id, rusis: 'sija', medz: 'plienas-S355', pos: [x, y, 3 - h], dydis: [L, 0.2, h], kampas, kartoti });
  // antrinės 10 m sijos kas 3 m, pasuktos 90°
  const a = S('a', 3, 5, 10, 0.36, 90, [0, 3, 6, 9, 12, 15, 18, 21, 24].map((x) => [x, 0, 0])), v = sijuVieta([a]), vid = v(asys(a)[4], [], ks); art(vid.L, 10, 0.001, 'L'); art(vid.s, 3, 0.12, 'juosta');
  // kolona sijos viduryje perpus sutrumpina tarpatramį
  art(v(asys(a)[4], [{ rus: 'k', x: 15, y: 5, c: { bx: 0.3, by: 0.3 } }], ks).L, 4.6, 0.06, 'L su kolona');
  // pagrindinė sija y = 5: į ją iš abiejų pusių remiasi 5 m sijos kas 2 m → juosta 5 m (2,5 + 2,5), tarpatramis 10 m
  const g = S('g', 15, 5, 10, 0.6, 0), b = S('b', 11, 2.5, 5, 0.3, 90, [0, 2, 4, 6, 8].flatMap((x) => [[x, 0, 0], [x, 5, 0]])), r = sijuVieta([g, b])(asys(g)[0], [], ks); art(r.L, 10, 0.001, 'L g'); art(r.s, 5, 0.15, 'juosta g');
  // arka – ne sija, dvišlaitė sija – sija
  assert.equal(asys({ rusis: 'sija', kelias: [[0, 0, 0], [5, 0, 4], [10, 0, 0]] }), null); assert.equal(asys({ rusis: 'sija', kelias: [[0, 0, 3], [5, 0, 3.5], [10, 0, 3]] })[0].L, 10);
});
test('perdangos svoris imamas iš pakartotos plokštės, medis nesveriamas kaip betonas', () => {
  const N = (keisk) => { const m = bokstas(); for (const e of m.elementai) if (e.rusis === 'perdanga' && e.kontura) keisk(e); return +rask(skaiciuok(m).konstrukcija, /^Kolona/).N; }, N0 = N(() => {});
  assert.ok(N((e) => { e.storis += 0.1; }) > N0 * 1.12, 'storesnė plokštė'); assert.ok(N((e) => { e.medz = 'klijuota-mediena'; }) < N0 * 0.85, 'medis');
});
