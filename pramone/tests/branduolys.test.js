import test from 'node:test';
import assert from 'node:assert/strict';
import { pakrauk } from '../src/branduolys/pakrauk.js';
import { sukurkModeli } from '../src/branduolys/modelis.js';
import { tikrinkModeli, kabanciosDalys } from '../src/branduolys/tikrink.js';
import { isvesk } from '../src/branduolys/isvesk.js';
import { istorija } from '../src/branduolys/istorija.js';
import { naujasProjektas, iJson, isJson, saugykla } from '../src/branduolys/projektas.js';
import * as G from '../src/branduolys/geom.js';
import { profilis } from '../src/branduolys/profiliai.js';
import { planas } from '../src/vaizdas/planas.js';

await pakrauk();
const kodai = (m) => tikrinkModeli(m).map((r) => r.kodas);
const naujas = (p) => sukurkModeli('pavyzdys', p);

test('geometrija: plotas, sankirta, savęs kirtimas, kraštų kryptis', () => {
  const a = G.staciakampis(0, 0, 10, 5);
  assert.equal(G.plotas(a), 50); assert.equal(G.sankirtosPlotas(a, G.staciakampis(8, 0, 20, 5)), 10);
  assert.ok(G.kertaSave([[0, 0], [4, 4], [4, 0], [0, 4]])); assert.ok(!G.kertaSave(a));
  const L = [[0, 0], [6, 0], [6, 2], [2, 2], [2, 6], [0, 6]], L2 = L.map(([x, y]) => [x + 1, y + 1]);
  assert.ok(Math.abs(G.sankirtosPlotas(L, L2) - 9) < 1e-6, 'L ir pastumta L'); // (1..6×1..2)=5 + (1..2×2..6)=4
  for (const k of [a, a.slice().reverse()]) for (const q of G.krastai(k)) { // išorinė normalė rodo į lauką, i – pradinio kontūro kraštas
    const v = [(q.a[0] + q.b[0]) / 2 + q.isorine[0] * 0.1, (q.a[1] + q.b[1]) / 2 + q.isorine[1] * 0.1]; assert.ok(!G.viduje(v, k));
    const p = [k[q.i], k[(q.i + 1) % 4]].map(String).sort(); assert.deepEqual([q.a, q.b].map(String).sort(), p);
  }
});
test('pavyzdys be klaidų, o sugadintas modelis pagaunamas', () => {
  const m = naujas({}); assert.deepEqual(tikrinkModeli(m), []);
  const g = (fn) => { const k = JSON.parse(JSON.stringify(m)); fn(k); return kodai(k); };
  assert.ok(g((k) => { k.elementai[0].pos[0] = NaN; }).length); // JSON NaN → null
  const n = naujas({}); n.elementai[0].pos[0] = NaN; assert.deepEqual(kodai(n), ['nan']);
  assert.ok(g((k) => k.zonos.push({ ...k.zonos[0], id: 'dublis' })).includes('zonos-persidengia'));
  assert.ok(g((k) => { k.zonos[0].kontura[0][0] = -3; }).includes('zona-uz-auksto'));
  assert.ok(g((k) => k.elementai.push({ id: 'ore', rusis: 'sija', aukstas: 'a0', sluoksnis: 'konstrukcija', pos: [5, 5, 30], dydis: [1, 1, 1], medz: 'plienas' })).includes('kabo-ore'));
  assert.ok(g((k) => { k.elementai = k.elementai.filter((e) => !e.id.startsWith('kol-a1')); k.fasadai = []; k.elementai = k.elementai.filter((e) => e.sluoksnis === 'konstrukcija'); }).includes('kabo-ore'), 'be antro aukšto kolonų viršus kabo');
  assert.ok(g((k) => { k.elementai[1].id = k.elementai[0].id; }).includes('kartojasi-id'));
});
test('kabantis elementas: po perdanga gerai, šalia pastato – klaida', () => {
  for (const [x, blogai] of [[10, false], [60, true]]) { const m = naujas({}); m.elementai.push({ id: 'orts', rusis: 'ortakis', aukstas: 'a0', sluoksnis: 'inzinerija', pos: [x, 4, 2.5], dydis: [2, 0.4, 0.3], medz: 'plienas', kabo: true }); assert.equal(kodai(m).includes('kabo-ore'), blogai); }
});
test('kabančios dalys: 60 000 gabalų per < 2 s', () => {
  const kart = []; for (let i = 0; i < 60000; i++) kart.push([(i % 200) * 1.0, Math.floor(i / 200) % 100, Math.floor(i / 20000) * 1.0]);
  const t = performance.now(), r = kabanciosDalys({ elementai: [{ id: 'x', rusis: 'siena', sluoksnis: 'konstrukcija', pos: [0, 0, 0], dydis: [1, 1, 1], kartoti: kart }] });
  assert.equal(r.length, 0); assert.ok(performance.now() - t < 2000);
});
test('parametrai: rėžiai pataisomi ir paaiškinami', () => {
  const m = naujas({ aukstai: 99, medz: 'auksas' }); assert.equal(m.aukstai.length, 5);
  assert.deepEqual(m.pataisyta.map((p) => p.param), ['aukstai', 'medz']); assert.ok(isvesk(m).radiniai.some((r) => r.kodas === 'pataisyta'));
});
test('D: plotai sutampa su rankiniu skaičiavimu', () => {
  const D = isvesk(naujas({ ilgis: 30, plotis: 16, aukstai: 3 })); assert.equal(Math.round(D.plotai.bendras), 1440); assert.equal(D.plotai.uzstatymas, 480);
  assert.ok(D.plotai.naudingas < D.plotai.bendras && D.plotai.naudingas > 0.9 * D.plotai.bendras);
});
test('istorija: atšaukti, grąžinti, tempimas – vienas žingsnis', () => {
  let t = 0; const i = istorija({ a: 1 }, { dabar: () => t });
  i.irasyk({ a: 2 }, 'x'); t = 100; i.irasyk({ a: 3 }, 'x'); t = 5000; i.irasyk({ a: 4 }, 'x');
  assert.deepEqual(i.atsaukti(), { a: 3 }); assert.deepEqual(i.atsaukti(), { a: 1 }); assert.equal(i.atsaukti(), null);
  assert.deepEqual(i.grazinti(), { a: 3 }); i.irasyk({ a: 9 }); assert.equal(i.grazinti(), null);
});
test('projektas: JSON pirmyn ir atgal, blogi failai atmetami, saugykla be localStorage', () => {
  const p = naujasProjektas('pavyzdys', 'mazas'); assert.deepEqual(isJson(iJson(p)), JSON.parse(iJson(p)));
  for (const b of ['', '{}', '{"formatas":"pramone-projektas","pastatai":[{"tipas":"nera"}]}']) assert.throws(() => isJson(b));
  const s = saugykla({ getItem() { throw 1; }, setItem() { throw 1; } }); s.saugok(p); assert.equal(s.veikia, false); assert.equal(s.gauk(p.id).pav, p.pav);
});
test('rankiniai pakeitimai: elementas, zona ir aukšto kontūras', () => {
  const k = G.staciakampis(0, 0, 34, 16), m = sukurkModeli('pavyzdys', {}, { aukstai: { a1: { kontura: k } }, zonos: { 'z1-a0': { pav: 'Holas' } }, elementai: { 'dur-a0': { poslinkis: [0, 2, 0] }, 'pert-a1': { salinti: true } } });
  assert.equal(m.elementai.find((e) => e.id === 'perd-a1').kontura, k); assert.equal(m.zonos[0].pav, 'Holas'); assert.equal(m.elementai.find((e) => e.id === 'dur-a0').pos[1], 10); assert.ok(!m.elementai.some((e) => e.id === 'pert-a1'));
});
test('profiliai: skerspjūvio plotas artimas lentelėms (±6 %)', () => {
  for (const [p, cm2] of [['HEB300', 149.1], ['IPE400', 84.5], ['HEA200', 53.8], ['SHS200x10', 74.9]]) assert.ok(Math.abs(profilis(p).plotas * 1e4 / cm2 - 1) < 0.06, p);
  assert.equal(profilis('nesamone'), null); assert.equal(profilis('400x600').b, 0.4);
});
test('planas: SVG be NaN, su plotais ir ašimis', () => { const s = planas(naujas({}), 'a0'); assert.ok(!/NaN|undefined/.test(s)); assert.match(s, /Vestibiulis/); assert.match(s, /30,00 m/); });
