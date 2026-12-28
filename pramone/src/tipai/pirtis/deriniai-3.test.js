import test from 'node:test'; import assert from 'node:assert/strict'; import { serija } from './bandymai.js';
test('atsitiktiniai deriniai 121–180', () => assert.deepEqual(serija(121, 180), []));
