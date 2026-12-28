import test from 'node:test'; import assert from 'node:assert/strict'; import { serija } from './bandymai.js';
test('atsitiktiniai deriniai 1–60', () => assert.deepEqual(serija(1, 60), []));
