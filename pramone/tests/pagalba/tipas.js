// Vieno tipo loginis testas; kiekvienas tipas – savas failas, kad node --test juos leistų lygiagrečiai
import test from 'node:test';
import assert from 'node:assert/strict';
import { pakrauk } from '../../src/branduolys/pakrauk.js';
import { tipas } from '../../src/tipai/registras.js';
import { tikrinkTipa } from '../../scripts/patikra.mjs';
export async function tikrink(id, kiek = 200) {
  await pakrauk(); const t = tipas(id);
  test(`${id}: ≥ 6 šablonai ir ${kiek} atsitiktinių derinių be klaidų`, { skip: t ? false : 'tipas dar neprijungtas' }, () => {
    if (!t.pavyzdys) assert.ok(t.sablonai.length >= 6, `šablonų ${t.sablonai.length} < 6`);
    const s = tikrinkTipa(id, kiek); assert.equal(s.blogi, 0, [...s.klaidos].map(([k, q]) => `${k} ×${q.n}: ${q.pvz} ← ${q.param.slice(0, 300)}`).join('\n'));
  });
}
