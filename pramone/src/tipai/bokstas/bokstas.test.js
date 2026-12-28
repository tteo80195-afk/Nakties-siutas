import test from 'node:test';
import assert from 'node:assert/strict';
import T from './index.js';
import { nepasiekiamos, kolonosBeAtramos } from './tikrink.js';
import { parinkLiftus, liftuGrupe, laiptine, KABINOS, GREICIAI } from '../../bendra/liftai-laiptai.js';
import { qp, poslinkis, poliai } from './konstrukcija.js';
import { tikrinkModeli } from '../../branduolys/tikrink.js';
import { sekla } from '../../branduolys/geom.js';
import { atsitiktinis } from '../../../scripts/patikra.mjs';

const kl = (m) => [...tikrinkModeli(m), ...T.tikrink(m)].filter((r) => r.lygis === 'klaida');
test('šablonai: ≥ 6, be klaidų, be pataisymų, visur patenkama, kolonos remiasi', () => {
  assert.ok(T.sablonai.length >= 6);
  for (const k of ['forma', 'fasadas']) assert.ok(new Set(T.sablonai.map((s) => s.param[k])).size >= 5, `per vienodi: ${k}`);
  for (const s of T.sablonai) { const m = T.sukurk(s.param); assert.deepEqual(kl(m), [], s.id); assert.equal(m.pataisyta, undefined, `${s.id}: ${JSON.stringify(m.pataisyta)}`); assert.equal(m.pav, s.pav); assert.equal(m.aukstai.filter((a) => a.nr > 0).length, s.param.aukstai); }
});
test('200 atsitiktinių derinių: visur patenkama, kolonos turi atramą, skaičiai tvarkingi', () => {
  const r = sekla(77); let max = 0;
  for (let i = 0; i < 200; i++) {
    const p = atsitiktinis(T, r), t = performance.now(), m = T.sukurk(p); max = Math.max(max, performance.now() - t);
    assert.equal(nepasiekiamos(m).length, 0, `nepasiekiama ${nepasiekiamos(m)[0]?.id}: ${JSON.stringify(p)}`);
    assert.equal(kolonosBeAtramos(m).length, 0, `kolona be atramos ${JSON.stringify(kolonosBeAtramos(m)[0])}: ${JSON.stringify(p)}`);
    for (const g of m.skaiciavimai.liftai) assert.ok(Number.isFinite(g.intervalas) && g.liftu >= 2);
  }
  assert.ok(max < 1500, `ilgiausiai ${max} ms`);
});
test('80 aukštų: ≤ 1,5 s, elementų grupių ≤ 700', () => {
  const t = performance.now(), m = T.sukurk({ aukstai: 80, plotis: 66, gylis: 64, paskirtis: 'misrus' }); assert.ok(performance.now() - t < 1500); assert.ok(m.elementai.length <= 700, `${m.elementai.length}`);
});
test('neįmanomas derinys pataisomas su paaiškinimu', () => {
  const m = T.sukurk({ aukstai: 80, plotis: 28, gylis: 24, pakopos: 4, pakoposGylis: 8, siaurejimas: 30, paskirtis: 'biurai' });
  assert.ok(m.pataisyta.length >= 2 && m.pataisyta.every((q) => q.kodel && q.buvo !== q.tapo)); assert.ok(m.param.plotis > 28);
});
test('vėjas: silpna sistema aukštam bokštui pakeičiama stipresne su paaiškinimu, riba H/500 laikoma', () => {
  const m = T.sukurk({ aukstai: 75, plotis: 48, gylis: 40, sistema: 'branduolys', vejas: 32, vietove: 'I', paskirtis: 'viesbutis', podiumas: 0 }), v = m.skaiciavimai.vejas;
  assert.ok(m.pataisyta.some((q) => q.param === 'sistema' && /Vėjo/.test(q.kodel))); assert.notEqual(m.param.sistema, 'branduolys'); assert.ok(v.poslinkis <= v.riba * 1.02);
  const z = T.sukurk({ aukstai: 20, plotis: 45, gylis: 42, sistema: 'branduolys' }); assert.equal(z.param.sistema, 'branduolys');
});
test('skaičiavimai ranka: liftai, qp, gembė, laiptai, poliai', () => {
  // N=10, P=10,4 (13 vietų): S = 10(1−0,9^10,4) = 6,66
  const g = liftuGrupe({ aukstai: 10, h: 3.6, zmones: 500, liftu: 4, kabina: KABINOS[1], greitis: 1.6 }); assert.ok(Math.abs(g.S - 6.7) < 0.05); assert.ok(g.H > 9 && g.H < 10);
  assert.ok(Math.abs(qp(10, 24, 'II') - 0.36 * 2.35) < 0.02, String(qp(10, 24, 'II')));   // qb = 0,36 kPa, ce(10) ≈ 2,35
  const n = 100, a = Array.from({ length: n }, (_, i) => ({ z: i, h: 1 })), d = poslinkis(a, a.map(() => 10), () => 1e7).virsuje; assert.ok(Math.abs(d / ((10 * 100 ** 4) / (8 * 1e7)) - 1) < 0.02, String(d));
  const l = laiptine(3.9); assert.ok(l.pakopa <= 0.17 && l.zingsnis >= 0.59 && l.zingsnis <= 0.65);
  const p = poliai(100000, { x0: 0, y0: 0, x1: 30, y1: 30 }, 'vidutinis'); assert.ok(p.skaicius * p.R >= 100000);
  assert.ok(parinkLiftus([{ paskirtis: 'biurai', aukstai: Array.from({ length: 60 }, (_, i) => ({ nr: i + 2, z: 5 + i * 4, h: 4, zmones: 100 })) }]).grupes.length >= 3); assert.ok(GREICIAI.length);
});
