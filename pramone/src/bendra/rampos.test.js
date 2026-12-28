import test from 'node:test';
import assert from 'node:assert/strict';
import { tiesiRampa, maxNuolydis, sraigtineRampa, posukisTelpa, vidinisSpindulys, reikiamasPravaziavimas } from './rampos.js';
test('tiesi rampa pakyla tiksliai dz ir neviršija nuolydžio', () => {
  for (const dz of [1.2, 1.5, 2.8, 3.2, 4]) for (const i of [8, 10, 12, 15]) {
    const r = tiesiRampa([1, 2, -3], 90, dz, i), k = r.kelias, g = k[k.length - 1];
    assert.ok(Math.abs(g[2] + 3 - dz) < 1e-9); assert.ok(maxNuolydis(k) <= i + 1e-6, `${maxNuolydis(k)} > ${i}`);
    assert.ok(Math.abs(g[1] - 2 - r.ilgis) < 1e-9 && Math.abs(g[0] - 1) < 1e-9);
    for (let j = 1; j < k.length; j++) assert.ok(k[j][1] >= k[j - 1][1] - 1e-9, 'ruožai eina pirmyn');
  }
});
test('sraigtinė: apsuka = lygis, statumas ribose arba spindulys padidinamas', () => {
  const r = sraigtineRampa({ centras: [0, 0], h: 3, lygiai: 4 });
  assert.ok(Math.abs(r.kelias.at(-1)[2] - 12) < 1e-6); assert.ok(r.nuolydis <= 12.001); assert.ok(r.nuolydisIsorej < r.nuolydis);
  const s = sraigtineRampa({ centras: [0, 0], h: 6, lygiai: 1 }); assert.ok(s.vidinis > 6 && s.nuolydis <= 12.001);
});
test('posūkis: 6 × 6 m telpa, 3 × 3 m – ne', () => { assert.ok(vidinisSpindulys() > 2); assert.ok(posukisTelpa(6, 6)); assert.ok(!posukisTelpa(3, 3)); });
test('platesnė vieta – siauresnis reikiamas pravažiavimas', () => { const a = reikiamasPravaziavimas(2.3), b = reikiamasPravaziavimas(2.5), c = reikiamasPravaziavimas(2.9); assert.ok(a >= b && b >= c && a < 7, [a, b, c].join()); console.log(a, b, c); });
