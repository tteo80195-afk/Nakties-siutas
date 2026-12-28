import test from 'node:test'; import assert from 'node:assert/strict';
import { profilis } from './profiliai.js'; import { matuok, medziaga } from './matas.js';
test('profilių masė iš geometrijos sutampa su sortimento lentelėmis (±0,5 %)', () => {
  const T = { IPE100: 8.1, IPE200: 22.4, IPE300: 42.2, IPE400: 66.3, IPE600: 122, HEA100: 16.7, HEA200: 42.3, HEA300: 88.3, HEA600: 178, HEB200: 61.3, HEB300: 117, HEB500: 187, HEB1000: 314, UPE200: 22.8, UPE300: 44.4 };
  for (const [p, kg] of Object.entries(T)) assert.ok(Math.abs(profilis(p).kgM / kg - 1) < 0.006, `${p}: ${profilis(p).kgM.toFixed(2)} vs ${kg}`);
});
test('profilių inercija ir plastinis atsparumo momentas (cm⁴, cm³)', () => {
  for (const [p, Iy, Wpl, Iz] of [['IPE300', 8356, 628.4, 603.8], ['HEB300', 25170, 1869, 8563], ['HEA200', 3692, 429.5, 1336]]) { const g = profilis(p); assert.ok(Math.abs(g.Iy / 1e4 / Iy - 1) < 0.005, p + ' Iy ' + g.Iy / 1e4); assert.ok(Math.abs(g.Wpl / 1e3 / Wpl - 1) < 0.005, p + ' Wpl ' + g.Wpl / 1e3); assert.ok(Math.abs(g.Iz / 1e4 / Iz - 1) < 0.005, p + ' Iz ' + g.Iz / 1e4); }
});
test('elemento matavimas: pakartojimai, plokštė su anga, strypas, plienas be profilio', () => {
  assert.equal(matuok({ rusis: 'kolona', dydis: [0.5, 0.5, 4], medz: 'gelzbetonis-C40', kartoti: [[0, 0, 0], [8, 0, 0], [16, 0, 0]] }).V, 3);
  const p = matuok({ rusis: 'perdanga', kontura: [[0, 0], [10, 0], [10, 10], [0, 10]], skyles: [[[1, 1], [3, 1], [3, 3], [1, 3]]], storis: 0.25, medz: 'gelzbetonis-C30' }); assert.equal(p.A, 96); assert.equal(p.V, 24);
  const s = matuok({ rusis: 'sija', profilis: 'IPE300', kelias: [[0, 0, 5], [10, 0, 5]], medz: 'plienas-S355' }); assert.ok(Math.abs(s.kg - 422) < 3);
  const d = matuok({ rusis: 'kolona', dydis: [0.3, 0.3, 5], medz: 'plienas' }); assert.ok(d.prielaida && d.kg > 300 && d.kg < 700, 'kg ' + d.kg);
  assert.deepEqual(medziaga('gelžbetonis-C30'), { rusis: 'betonas', klase: 'C30' });
});
