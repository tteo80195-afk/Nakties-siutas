import test from 'node:test';
import assert from 'node:assert/strict';
import { pakrauk } from '../src/branduolys/pakrauk.js';
const { klaidos } = await pakrauk();
test('visos dalys įkeliamos be klaidų', () => assert.deepEqual(klaidos.map((k) => `${k.failas}: ${k.klaida.message}`), []));
