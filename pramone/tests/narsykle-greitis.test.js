// Greitis keičiant parametrą 
import test from 'node:test';
import assert from 'node:assert/strict';
import { aplinka } from './pagalba/aplinka.js';
const A = aplinka('greitis');

test('parametro pakeitimas ≤ 300 ms (modelis ir 3D)', async () => {
  const p = await A.puslapis({ plotis: 1280, aukstis: 720, dpr: 0.5, be: '&be-sesiu' }), blogi = [];
  for (const t of A.T) { const x = await p.evaluate((t) => { PRAMONE.atidaryk(t.id, t.sablonai[0]); const a = PRAMONE.projektas.pastatai[0].param, k = Object.keys(a).find((q) => typeof a[q] === 'number'), L = []; for (const d of [1, -1, 1]) { PRAMONE.keisk({ [k]: a[k] + d }); const m = PRAMONE.matavimai(); L.push(m.ms + m.ms3d); } return L.sort((q, w) => q - w)[1]; }, t); if (x > 300) blogi.push(`${t.id}: ${Math.round(x)} ms`); }
  await p.close(); assert.deepEqual(blogi, []);
});
