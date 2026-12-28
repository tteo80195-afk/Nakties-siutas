import test from 'node:test';
import assert from 'node:assert/strict';
import { profilis, skaiciuokRema, rema, EILES, parinkSija, vejoSlegis } from './santvaros.js';

test('profilių masė iš geometrijos sutampa su nominalia (±1,5 %)', () => {
  for (const id of [...EILES.ilginis, ...EILES.kolona, ...EILES.juosta]) {
    const p = profilis(id); if (!p.nominali) continue;
    assert.ok(Math.abs(p.mase - p.nominali) / p.nominali < 0.015, `${id}: ${p.mase.toFixed(1)} vs ${p.nominali}`);
  }
});
test('skaičiuoklė: dviatramė sija qL²/8, įlinkis 5qL⁴/384EI, pusiausvyra', () => {
  const P = profilis('IPE400'), m = Array.from({ length: 9 }, (_, i) => ({ x: i, z: 0 }));
  m[0].ux = m[0].uz = m[8].uz = true;
  const s = Array.from({ length: 8 }, (_, i) => ({ a: i, b: i + 1, A: P.A, I: P.Iy }));
  const [r] = skaiciuokRema(m, s, [{ strypu: s.map((_, i) => ({ s: i, qz: 20 })) }]);
  assert.ok(Math.abs(Math.abs(r.Mb[3]) - 20 * 64 / 8) < 0.2, 'M=' + r.Mb[3]);
  assert.ok(Math.abs(-r.u[4][1] - 5 * 20 * 8 ** 4 / (384 * 210e6 * P.Iy)) < 1e-5);
  assert.ok(Math.abs(r.reakcijos.reduce((q, v) => q + v.Fz, 0) - 160) < 0.1);
});
test('skaičiuoklė: gembė ir tarpinis momentas', () => {
  const [r] = skaiciuokRema([{ x: 0, z: 0, ux: 1, uz: 1, fi: 1 }, { x: 3, z: 0 }], [{ a: 0, b: 1, A: 0.01, I: 1e-4 }], [{ mazgu: [{ n: 1, Fz: -10 }] }, { strypu: [{ s: 0, qz: 8 }] }]);
  assert.ok(Math.abs(Math.abs(r.Ma[0]) - 30) < 0.01); assert.ok(Math.abs(r.Mb[0]) < 0.01);
});
test('skaičiuoklė: gembė, tolygi apkrova – momentas viduryje qL²/8', () => {
  const r = skaiciuokRema([{ x: 0, z: 0, ux: 1, uz: 1, fi: 1 }, { x: 4, z: 0 }], [{ a: 0, b: 1, A: 0.01, I: 1e-4 }], [{ strypu: [{ s: 0, qz: 10 }] }])[0];
  assert.ok(Math.abs(Math.abs(r.Ma[0]) - 80) < 0.01, 'Ma ' + r.Ma[0]); assert.ok(Math.abs(Math.abs(r.Mv[0]) - 20) < 0.01, 'Mv ' + r.Mv[0]);
});
test('vėjo slėgis 10 m aukštyje, 24 m/s – apie 0,85 kN/m²', () => { const q = vejoSlegis(10, 24); assert.ok(q > 0.78 && q < 0.92, String(q)); });
test('karkasai 12–90 m: skaičiuojama, sunkėja su tarpatramiu, atramos lygios apkrovai', () => {
  for (const karkasas of ['reminis', 'santvarinis', 'arkinis']) {
    let pr = 0;
    for (const L of [12, 18, 24, 30, 36, 48, 60, 75, 90]) {
      if (karkasas === 'reminis' && L > 48) continue;
      const r = rema({ karkasas, tarpatramis: L, navos: 1, aukstis: karkasas === 'arkinis' ? Math.max(5, L / 4) : 7, nuolydis: 8, zingsnis: 6, sniegas: 'II', vejas: 'I' });
      const kg = r.mase / (L * 6);
      console.log(karkasas, L, JSON.stringify(r.profiliai), JSON.stringify(r.panaudojimas), kg.toFixed(1) + ' kg/m²', 'įl', (r.ilinkis * 1000).toFixed(0) + '/' + (r.ilinkioRiba * 1000).toFixed(0), 'posl', (r.poslinkis * 1000).toFixed(0) + '/' + (r.poslinkioRiba * 1000).toFixed(0), r.tinka, r.kart);
      assert.ok(r.tinka, `${karkasas} ${L} netinka`);
      assert.ok(kg > 5 && kg < 130); assert.ok(r.mase > pr * 0.95); pr = r.mase;
      const apk = (r.apkrovos.nuolatine + r.apkrovos.sniegas) * 6 * L;
      assert.ok(r.apkrovos.suma > apk * 0.7, `${r.apkrovos.suma} < ${apk}`);
    }
  }
});
test('kelios navos, klijuota arka, kranas', () => {
  const a = rema({ karkasas: 'santvarinis', tarpatramis: 24, navos: 4, aukstis: 10, nuolydis: 4, zingsnis: 6, sniegas: 'II', vejas: 'I' }); assert.ok(a.tinka);
  const b = rema({ karkasas: 'arkinis', medziaga: 'klijuota', tarpatramis: 40, navos: 1, aukstis: 10, zingsnis: 6, sniegas: 'II', vejas: 'I' }); assert.ok(b.tinka, JSON.stringify(b.panaudojimas));
  const o = { karkasas: 'reminis', tarpatramis: 24, navos: 2, aukstis: 9, nuolydis: 6, zingsnis: 6, sniegas: 'II', vejas: 'I' };
  const c = rema(o), d = rema({ ...o, kranas: { keliamoji: 20, zBegio: 7 } });
  assert.ok(c.tinka && d.tinka); assert.ok(d.mase > c.mase, 'su kranu karkasas sunkesnis');
});
test('ilginis', () => { const s = parinkSija(EILES.ilginis, 6, 5, 3); assert.ok(!s.netinka && /^IPE1[2-9]0$|^IPE200$/.test(s.profilis), s.profilis); });
