import test from 'node:test'; import assert from 'node:assert/strict';
import { pakrauk } from '../branduolys/pakrauk.js'; import { tipas } from '../tipai/registras.js';
import { skaiciuok } from './skaiciuok.js'; import { irangosVieta } from './iranga.js'; import { apimtys } from './apimtys.js'; import { evakuacijosLaikas } from '../bendra/liftai-laiptai.js';
await pakrauk();
const TIPAI = ['bokstas', 'daugiabutis', 'parkingas', 'hangaras', 'pirtis', 'ateitis'];
const kurk = (t, param) => { const T = tipas(t); return T.sukurk({ ...Object.fromEntries(T.parametrai.map((q) => [q.id, q.numatyta])), ...param }); };
const VISI = TIPAI.flatMap((t) => tipas(t).sablonai.map((s) => { const m = kurk(t, s.param); return { t, id: s.id, m, D: skaiciuok(m) }; })), rask = (id) => VISI.find((x) => x.id === id);

test('naudotojas nemato modelio kodų (iranga/unitazas, v-wc-zn) nei sąmatoje, nei pastabose, nei normose', () => {
  const KODAS = /\b(iranga|sviestuvas|siena|stogas|langas|vartai|durys|pertvara)\/|\b[vp]-[a-z]{2,}|\bateitis-[a-z]+|\b[a-z]+_[a-z_]+\b/;
  const RAKTAI = new Set(['is', 'id', 'kodas', 'raktas', 'url', 'saltinis', 'vieta', 'e', 'medz', 'rusis', 'saltinisId']);
  for (const { t, id, D } of VISI) { const eik = (x, k) => { if (typeof x === 'string') { if (!RAKTAI.has(k) && !/^https?:/.test(x)) assert.doesNotMatch(x, KODAS, `${t}/${id} ${k}`); } else if (Array.isArray(x)) x.forEach((q) => eik(q, k)); else if (x && typeof x === 'object' && !(x instanceof Map)) for (const [a, b] of Object.entries(x)) if (!RAKTAI.has(a)) eik(b, a); };
    for (const k of ['kiekiai', 'radiniai']) eik(D[k], k); eik(D.kaina.eilutes, 'kaina'); eik(D.normos, 'normos'); eik(Object.values(D.inzinerija.sistemos), 'inzinerija'); }
});
test('nežinomos įrangos kodas nerodomas: imamas pavadinimas arba „kita įranga“', () => { assert.equal(irangosVieta({ modelis: 'v-nauja-dalis' }).pav, 'kita įranga'); assert.equal(irangosVieta({ modelis: 'x', meta: { pav: 'v-kodas-1' } }).pav, 'kita įranga'); assert.equal(irangosVieta({ modelis: 'x', meta: { pav: 'Rentgeno aparatas' } }).pav, 'rentgeno aparatas'); });
test('santechnika sąmatoje ne mažesnė, nei sudėta modelyje', () => { for (const { t, id, m, D } of VISI) { const n = m.elementai.filter((e) => /^(unitazas|praustuvas|vonia|dusas|v-wc|v-praustuvas|v-dusas)$/.test(e.modelis || '')).reduce((s, e) => s + (e.kartoti?.length || 1), 0), q = D.kiekiai.find((k) => k.kodas === 'VAN-PRI')?.kiekis || 0; assert.ok(q >= n, `${t}/${id}: ${q} < ${n}`); } });

test('liftai: bokšte rodomas tas pats skaičius ir intervalas, kurį rodo tipas, be prieštaraujančio radinio', () => {
  for (const { t, id, m, D } of VISI.filter((x) => x.t === 'bokstas')) { const G = m.skaiciavimai.liftai, E = (k) => D.inzinerija.liftai.eilutes.find((e) => e.kodas === k);
    assert.equal(E('liftu-poreikis').reiksme, G.reduce((s, g) => s + g.liftu, 0), id); assert.equal(E('liftu-intervalas').reiksme, Math.max(...G.map((g) => g.intervalas)), id);
    assert.ok(!D.radiniai.some((r) => /^liftu-/.test(r.kodas)), `${t}/${id}`); assert.equal(D.kiekiai.filter((q) => /^LIF-(GRE|KEL)$/.test(q.kodas)).reduce((s, q) => s + q.kiekis, 0), m.branduoliai.reduce((s, b) => s + b.liftai, 0), id); }
});
test('liftai: jei reikia daugiau, nei yra modelyje, naudotojas mato kodėl', () => { for (const { t, id, D } of VISI) { const n = D.inzinerija.liftai?.eilutes.find((e) => e.kodas === 'liftu-poreikis')?.reiksme || 0; if (n > D.inzinerija.rodikliai.liftai) assert.ok(D.radiniai.some((r) => /^liftu-/.test(r.kodas)), `${t}/${id}: reikia ${n}`); } });

test('evakuacija: plotis imamas iš branduolio, žmonės – iš aukšto virš žemės, 80 aukštų laikas sutampa su tipo', () => {
  const { D, m } = rask('super-80'), N = Object.values(D.normos).flat().filter((x) => x?.pav), p = N.find((x) => x.pav === 'Laiptų plotis pagal žmonių skaičių'), l = N.find((x) => x.kodas === 'evakuacijos_laikas_viso' || x.pav === 'Viso pastato išėjimo laiptais laikas');
  assert.equal(p.reiksme, m.branduoliai[0].laiptuPlotis); assert.ok(!/aukštas 1\)/.test(JSON.stringify(p.dydziai))); assert.equal(l.reiksme, m.skaiciavimai.evakuacijaMin); assert.equal(l.bukle, 'reikalavimas'); assert.equal(l.dydziai.at(-1).join(' '), `t ${m.skaiciavimai.evakuacijaMin} min`); assert.match(l.pastaba, /etapinė evakuacija/);
  assert.ok(evakuacijosLaikas({ zmones: 9950, laiptines: 2, plotis: 1.2, aukstis: 330 }) > 60);
});
test('vidinio kiemo oda ir kupolas patenka į fasado kiekį, stogas po kupolu neskaičiuojamas', () => {
  const oda = (m) => m.elementai.filter((e) => e.rusis === 'iranga' && e.meta?.sistema && e.meta.plotas > 0).reduce((s, e) => s + e.meta.plotas, 0), sti = (D) => D.kiekiai.filter((q) => q.kodas === 'FAS-STI').reduce((s, q) => s + q.kiekis, 0);
  for (const id of ['ziedas', 'biosfera', 'lasas']) { const x = rask(id); assert.ok(oda(x.m) > 1000); assert.ok(Math.abs(sti(x.D) - oda(x.m)) < 2, id); } assert.ok(!rask('biosfera').D.kiekiai.some((q) => /^STO-(PLO|TER)$/.test(q.kodas) && q.kiekis > 0));
});
test('atviras kiemas: nei stogo kiekis, nei stogo apkrova', () => {
  const m = (atv) => { const st = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]], K = st(0, 0, 24, 24), H = st(6, 6, 18, 18), P = { id: 'p', rusis: 'perdanga', sluoksnis: 'konstrukcija', medz: 'betonas-c30', pos: [0, 0, 3.4], storis: 0.2, kontura: K, ...(atv ? { skyles: [H] } : {}) }, el = [P]; let i = 0;
    for (const [x, y] of [[0, 0], [12, 0], [24, 0], [0, 12], [24, 12], [0, 24], [12, 24], [24, 24], [6, 6], [18, 6], [6, 18], [18, 18]]) el.push({ id: 'k' + i++, rusis: 'kolona', sluoksnis: 'konstrukcija', medz: 'betonas-c30', pos: [x, y, 0], dydis: [0.4, 0.4, 3.4] });
    return { v: 1, tipas: 'pirtis', pav: 't', param: {}, sklypas: { kontura: st(-9, -9, 40, 40) }, asys: { x: [], y: [] }, aukstai: [{ id: 'a1', nr: 1, z: 0, h: 3.6, paskirtis: 'pirtis', kontura: K, skyles: atv ? [H] : [] }], branduoliai: [], zonos: [], fasadai: [], elementai: el, stogas: { rusis: 'plokscias' } }; };
  const a = m(true), b = m(false); assert.equal(Math.round(apimtys(a).stogas), 24 * 24 - 144); assert.equal(Math.round(apimtys(b).stogas), 576);
  const N = (x) => skaiciuok(x).konstrukcija.elementai.find((e) => /^Kolona/.test(e.pav)).isnaudojimas; assert.ok(N(a) < N(b) * 0.95, `${N(a)} ir ${N(b)}`);
});
test('pusaukščių parkingas: gretimo pusaukščio plokštė ir laiptinė nelaikoma stogu ar atrama', () => {
  const m = kurk('parkingas', { rampa: 'pusaukstis', ilgis: 99, moduliai: 2, antzeminiai: 4, vietosIlgis: 5.4, pravaziavimas: 6.5, karkasas: 'plokste' }), D = skaiciuok(m), K = D.konstrukcija;
  for (const e of K.elementai) assert.ok(!(e.isnaudojimas > 1), `${e.pav} ${e.isnaudojimas}`); assert.ok(!K.ispejimai.some((i) => /neturi atramos/.test(i.tekstas)));
  assert.ok(Object.values(D.normos).flat().find((e) => /pravažiavimo aukštis/.test(e?.pav || '')).reiksme > 2.2);
});
test('sraigtinės rampos įskaičiuotos', () => { const D = skaiciuok(kurk('parkingas', { rampa: 'sraigtas', antzeminiai: 5, moduliai: 3 })), e = Object.values(D.normos).flat().find((x) => x?.kodas === 'parkingas_rampu_skaicius'); assert.ok(e && +e.dydziai.find((d) => d[0] === 'rampų elementų')[1] > 0); });
test('vėjas į salę su antresole: spaudžiamas visas salės aukštis; apvirtimui įskaitomas pamatų svoris', () => {
  const m = kurk('hangaras', { paskirtis: 'angaras', tarpatramis: 89, navos: 2, ilgis: 29, vejas: 'II' }), e = skaiciuok(m).konstrukcija.elementai.find((x) => /^Apvirtimas/.test(x.pav)), v = (k) => +e.dydziai.find((d) => d[0] === k)[1].replace(/[^\d,]/g, '').replace(',', '.');
  assert.ok(v('Mvėjo') > 8000, `${v('Mvėjo')}`); assert.ok(v('Gpam') > 0); assert.ok(e.isnaudojimas < 1);
});
test('žmonių skaičius sutampa su tipo skaičiumi (bokštas – visi, daugiabutis – gyventojai)', () => { for (const { t, id, m, D } of VISI) { const r = D.inzinerija.rodikliai, z = m.skaiciavimai?.zmones; if (t === 'bokstas') assert.ok(Math.abs(r.zmones - z) < 1, `${id} ${r.zmones} ${z}`); if (t === 'daugiabutis') assert.ok(Math.abs(r.gyventojai - z) < 1, `${id} ${r.gyventojai} ${z}`); } });
test('salės stogas šalia antro aukšto: sija neša stogą su sniegu, ne aukšto grindis', () => { for (const id of ['termos', 'viesbucio-spa']) { const K = rask(id).D.konstrukcija, sij = K.elementai.filter((e) => /medienos sija/.test(e.pav)); assert.ok(sij.length, id); for (const e of sij) if (!/perdanga virš/.test(e.vieta)) assert.ok(e.isnaudojimas <= 1, `${id} ${e.pav} ${e.isnaudojimas}`); assert.ok(sij.some((e) => /stogas/.test(e.vieta)), id); } });
