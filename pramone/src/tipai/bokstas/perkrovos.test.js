// Nė vienas šablonas negali rodyti perkrauto laikančio elemento: skaičiuoja bendra statybininko skaičiuoklė, taisomas pastatas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pakrauk } from '../../branduolys/pakrauk.js';
import { tipas } from '../registras.js';
import { sukurkModeli } from '../../branduolys/modelis.js';
import { isvesk } from '../../branduolys/isvesk.js';

await pakrauk();
for (const id of ['bokstas', 'daugiabutis']) for (const s of tipas(id).sablonai) test(`${id}/${s.id}: išnaudojimas ≤ 100 %, visos atramos turi tęsinį`, () => {
  const r = isvesk(sukurkModeli(id, s.param)).radiniai.filter((q) => q.lygis !== 'info' && (/^konstrukcija/.test(q.kodas) || ['apkrovos-kelias', 'stabilumas', 'poliai'].includes(q.kodas)));
  assert.deepEqual(r.map((q) => q.tekstas), []);
});
