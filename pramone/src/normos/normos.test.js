import test from 'node:test'; import assert from 'node:assert/strict';
import { VISI } from '../statybininkas/pavyzdziai.js'; import { skaiciuok } from '../statybininkas/skaiciuok.js'; import { BUKLES, normuRadiniai } from './taisykles.js'; import { NORMOS, AKTAI } from './saltiniai.js';
const rez = Object.fromEntries(Object.entries(VISI).map(([k, f]) => [k, skaiciuok(f())])), rask = (t, k) => rez[t].normos.find((x) => x.kodas === k || x.pav === k);
test('kiekviena norma turi formulę, dydžius, būseną ir akto punktą', () => { for (const [t, r] of Object.entries(rez)) { assert.ok(r.normos.length >= 9, t); for (const x of r.normos) { assert.ok(BUKLES[x.bukle], x.bukle); assert.ok(x.formule && x.dydziai.length, x.pav); assert.ok(x.saltinis.length > 12, `${t} ${x.pav}`); assert.ok(!/undefined|NaN|null/.test(JSON.stringify([x.dydziai, x.saltinis, x.pastaba])), JSON.stringify(x)); } } });
test('nesutikrintas šaltinis niekada nerodomas kaip „atitinka“', () => { for (const r of Object.values(rez)) for (const x of r.normos) if (!x.sutikrinta) assert.notEqual(x.bukle, 'atitinka', x.pav); });
test('gaisrinis skyrius: Fg = Fs·G·cos(90°·H/Habs)', () => { const x = rask('daugiabutis', 'skyrius_daugiabutis'), Fg = 5000 * Math.cos(Math.PI / 2 * 18 / 56); assert.equal(x.reiksme, Math.ceil(5760 / Fg)); });
test('labai aukštam bokštui reikia ugniagesių lifto ir N1 laiptinių', () => { assert.ok(rask('bokstas', 'ugniagesiu_liftas')); assert.ok(rask('bokstas', 'vis_n1_laiptines')); assert.ok(!rask('daugiabutis', 'ugniagesiu_liftas')); });
test('parkingas: 384 vietos → 12 vietų žmonėms su negalia (3 %), 10 įkrovimo', () => { assert.equal(rask('parkingas', 'neigaliuju_vietu_skaicius').riba, 12); assert.equal(rask('parkingas', 'ev_saugykla_virs_100').riba, 10); });
test('neatitikimai tampa radiniais su šaltiniu', () => { const L = normuRadiniai(rez.ateitis.normos); assert.ok(L.length); for (const q of L) assert.match(q.tekstas, /\(.+\)$/); });
test('normų šaltinių bazė pilna', () => { for (const [k, n] of Object.entries(NORMOS)) { assert.ok(AKTAI[n.a], k); assert.ok(n.p || !n.ok, k); } });
test('viešbučio numeriai – pagal viešbučio, ne daugiabučio normas: 1 vieta 2 numeriams, be žaidimų aikštelės', async () => {
  const { pakrauk } = await import('../branduolys/pakrauk.js'), R = await import('../tipai/registras.js'), { skaiciuok } = await import('../statybininkas/skaiciuok.js'); await pakrauk();
  const S = (t, id) => { const T = R.tipas(t), x = T.sablonai.find((q) => q.id === id); return skaiciuok(T.sukurk({ ...Object.fromEntries(T.parametrai.map((q) => [q.id, q.numatyta])), ...x.param })); }, eil = (s) => s.normos.eilutes || s.normos, viet = (s) => Object.fromEntries(eil(s).find((q) => q.pav === 'Stovėjimo vietų poreikis').dydziai);
  const a = S('bokstas', 'apvalus-viesbutis'), va = viet(a); assert.match(va['viešbutis'], /440 numeriai \/ 2 = 220/); assert.equal(va.butai, undefined); assert.ok(+va.reikia > 390 && +va.reikia < 410, va.reikia); assert.ok(!eil(a).some((q) => /žaidimo aikštelė|Mažiausias butas/.test(q.pav)));
  const p = S('ateitis', 'pusmenulis'); assert.equal(eil(p).find((q) => /^Kelio iki laiptinės/.test(q.pav)).bukle, 'nepatikrinta'); assert.match(eil(p).find((q) => /^Gaisrinio skyriaus/.test(q.pav)).pastaba, /viešbučio eilutė nepatikrinta/);
  const b = viet(S('bokstas', 'super-80')); assert.match(b['viešbutis'], /= 357/); assert.match(b.butai, /= 342/);
  const c = S('daugiabutis', 'taskinis-16'); assert.equal(viet(c)['viešbutis'], undefined); assert.ok(eil(c).some((q) => /žaidimo aikštelė/.test(q.pav)));
});
