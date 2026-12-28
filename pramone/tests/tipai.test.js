// Visi prijungti tipai: šablonai ir atsitiktiniai deriniai be klaidų. Išsamesnė ataskaita – scripts/patikra.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { pakrauk } from '../src/branduolys/pakrauk.js';
import { visiTipai } from '../src/tipai/registras.js';
import { tikrinkTipa } from '../scripts/patikra.mjs';
const { klaidos } = await pakrauk();
test('visos dalys įkeliamos', () => assert.deepEqual(klaidos.map((k) => `${k.failas}: ${k.klaida.message}`), []));
for (const t of visiTipai({ suPavyzdziu: true })) test(`${t.id}: šablonai ir 200 atsitiktinių derinių`, () => {
  if (!t.pavyzdys) assert.ok(t.sablonai.length >= 6, `šablonų ${t.sablonai.length} < 6`);
  const s = tikrinkTipa(t.id, 200); assert.equal(s.blogi, 0, [...s.klaidos].map(([k, q]) => `${k} ×${q.n}: ${q.pvz} ← ${q.param.slice(0, 300)}`).join('\n'));
});
