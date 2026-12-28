import test from 'node:test';
import assert from 'node:assert/strict';
import { suParkingu } from './popastatu.js';
import bokstas from '../bokstas/index.js';

test('parkingas po bokštu: vietų daugiau, evakuacija telpa į ribą, bokštas nepaliestas', () => {
  const pritaikyta = [];
  for (const s of bokstas.sablonai) {
    const m = bokstas.sukurk(s.param), pries = JSON.stringify(m), n = suParkingu(m), r = n.rusioParkingas, z0 = (e, k) => e.pos[2] + k[2];
    assert.equal(JSON.stringify(m), pries, `${s.id}: pakeistas įvesties modelis`);
    const viet = (q) => q.elementai.filter((e) => e.rusis === 'vieta').flatMap((e) => (e.kartoti || [[0, 0, 0]]).filter((k) => z0(e, k) < -0.5)).length;
    assert.ok(viet(n) >= viet(m), `${s.id}: ${viet(n)} < ${viet(m)}`);
    if (!r.pritaikyta) { assert.equal(n.elementai, m.elementai, s.id); assert.ok(r.vietu < viet(m), s.id); assert.ok(r.radiniai.some((q) => q.kodas === 'R-PALIKTAS'), s.id); continue; }
    pritaikyta.push(s.id); assert.equal(viet(n), r.vietu, s.id);
    assert.ok(!r.radiniai.some((q) => q.lygis !== 'info'), `${s.id}: ${r.radiniai.map((q) => q.tekstas).join(' ')}`);
    const kiek = (q, rus) => q.elementai.filter((e) => e.rusis === rus && e.pos && !String(e.id).startsWith('rusio')).reduce((a, e) => a + (e.kartoti || [[0, 0, 0]]).filter((k) => z0(e, k) >= -0.5).length, 0);
    for (const rus of ['kolona', 'siena', 'perdanga', 'durys', 'laiptai']) assert.equal(kiek(n, rus), kiek(m, rus), `${s.id}: ${rus} virš žemės`);
    assert.equal(new Set(n.elementai.map((e) => e.id)).size, n.elementai.length, `${s.id}: kartojasi id`);
    assert.ok(!JSON.stringify(n.elementai).includes('null,null'), s.id);
  }
  // tikslus sąrašas vietoj „≥ 5“: super-80 (74×62 m) savame rūsyje telpa 712 vietų, perdėliojus būtų 624
  assert.deepEqual(pritaikyta, ['miesto-biurai', 'pakopinis-klasikas', 'apvalus-viesbutis', 'lesis-prie-upes']);
});
test('be rūsio modelis grąžinamas toks pats', () => { const m = bokstas.sukurk({ pozeminiai: 0 }); assert.equal(suParkingu(m), m); });
