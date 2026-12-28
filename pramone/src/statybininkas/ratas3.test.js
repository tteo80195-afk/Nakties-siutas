// 3 ratas: trukmė pagal pastato dydį, plieno sparta su šaltiniu, aukštų skaičius keliems bokštams greta
import test from 'node:test'; import assert from 'node:assert/strict';
import { pakrauk } from '../branduolys/pakrauk.js'; import * as R from '../tipai/registras.js'; import { skaiciuok } from './skaiciuok.js'; import { trukme } from '../kainos/trukme.js'; import { apimtys } from './apimtys.js';
await pakrauk();
const rask = (tipas, id) => { const t = R.tipas(tipas), s = t.sablonai.find((q) => q.id === id); return skaiciuok(t.sukurk({ ...Object.fromEntries(t.parametrai.map((q) => [q.id, q.numatyta])), ...s.param })); };
test('trukmė: 12 aukštų „Sluoksniai“ trumpesni už 32 aukštų bokštą, kuris tris kartus didesnis', () => {
  const s = rask('ateitis', 'sluoksniai'), b = rask('bokstas', 'miesto-biurai'); assert.ok(s.trukme.men < b.trukme.men, `${s.trukme.men} ir ${b.trukme.men}`);
  const k = s.trukme.etapai.find((e) => e.id === 'karkasas'); assert.match(JSON.stringify(k.dydziai), /P-EP35/); assert.ok(s.trukme.palyginimas.some((e) => /Lõõtsa/.test(e.pav) && Math.abs(e.men - s.trukme.men) < 8)); assert.deepEqual(rask('pirtis', 'ezero-pirtis').trukme.palyginimas, []); assert.equal(rask('hangaras', 'gamykla').trukme.etapai.find((e) => e.id === 'karkasas').dydziai.at(-1)[1], 'plieno montavimas'); /* „Sluoksnių“ plieną ATEITIS sumažino 3,3 karto – ten lemia perdangos, todėl taisyklė tikrinama gamykloje */
});
test('trukmė: visų tipų visi šablonai turi baigtinę trukmę ir etapus', () => {
  for (const tipas of R.TVARKA) for (const s of R.tipas(tipas).sablonai) { const T = rask(tipas, s.id).trukme; assert.ok(Number.isFinite(T.men) && T.men > 1 && T.men < 90, `${tipas}/${s.id} ${T.men}`); for (const e of T.etapai) assert.ok(Number.isFinite(e.dienos) && e.dienos > 0, `${s.id} ${e.id}`); }
});
test('trukmė: plieno daugiau – karkasas ne trumpesnis, didesnis aukštas gauna daugiau kranų', () => {
  const ap = (A) => ({ bendras: A * 10, pozeminis: 0, virsZemes: A * 10, nVirs: 10, nPoz: 0, plokVirs: 10, uzstatymas: A, zKat: {}, visasFas: 5000, stogas: A }), k = (A, t) => trukme([{ kodas: 'PLI-KON', kiekis: t }], ap(A)).etapai.find((e) => e.id === 'karkasas').dienos;
  assert.equal(k(900, 1100), 100); assert.equal(k(900, 2200), 200); assert.equal(k(1900, 2200), 100); assert.equal(k(900, 10), 40);
});
test('aukštai: bokštai greta nesumuojami', () => {
  const kv = (x) => [[x, 0], [x + 20, 0], [x + 20, 20], [x, 20]], A = []; for (const x of [0, 50]) for (let i = 0; i < 12; i++) A.push({ id: `${x}-${i}`, nr: i, z: i * 3.5, h: 3.5, kontura: kv(x) });
  const ap = apimtys({ aukstai: A, zonos: [], elementai: [] }); assert.equal(ap.nVirs, 12); assert.equal(ap.plokVirs, 24);
  assert.ok(rask('ateitis', 'dangaus-tiltai').ap.nVirs < 40);
});
test('€/m² palyginimas: ribose tik panašūs patikrinti objektai, išvada parašyta žodžiais', () => {
  const nam = {}; for (const [t, id] of [['bokstas', 'miesto-biurai'], ['daugiabutis', 'l-namas'], ['parkingas', 'oro-uosto'], ['hangaras', 'logistika'], ['pirtis', 'termos'], ['ateitis', 'sluoksniai']]) { const E = rask(t, id).kaina.etalonas; nam[t] = E.tipas; assert.ok(E.eilutes.length >= 3 && E.eilutes.every((e) => e.url && e.pav), id); assert.ok(E.isvada.length > 20, id); for (const e of E.eilutes) if (e.ribose) { assert.ok(e.sutikrinta); assert.doesNotMatch(e.pastaba, /karkasas|sklyp/); } }
  assert.deepEqual(nam, { bokstas: 'aukstybinis', daugiabutis: 'butai', parkingas: 'parkingas', hangaras: 'pramone', pirtis: 'pirtis', ateitis: 'ateitis' });
  assert.match(rask('parkingas', 'po-parku').kaina.etalonas.isvada, /tik vienas.*prielaida/);
});
test('užstatymas: „Žiedo“ atviras kiemas neįskaitomas, „Vartų“ – abu korpusai', () => {
  const z = rask('ateitis', 'ziedas').ap, v = rask('ateitis', 'vartai').ap; assert.ok(Math.abs(z.uzstatymas - 7190) < 30, String(z.uzstatymas)); assert.ok(z.turis < 170000, String(z.turis)); assert.ok(v.uzstatymas > 2 * 1400, String(v.uzstatymas));
});
