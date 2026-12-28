import test from 'node:test'; import assert from 'node:assert/strict'; import { tonos } from './breziniai.js';
test('žiniaraščio masė: betonui – tūris × 2,5 t/m³, plienui – iš profilio', () => { assert.equal(tonos({ medz: 'betonas-c50', V: 10 }), 25); assert.equal(tonos({ medz: 'plienas-s355', V: 1, kg: 1234 }), 1.234); });
