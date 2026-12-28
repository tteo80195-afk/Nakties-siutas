import test from 'node:test'; import assert from 'node:assert/strict'; import { serija } from './bandymai.js';
test('atsitiktiniai deriniai 181–240', () => assert.deepEqual(serija(181, 240), []));
