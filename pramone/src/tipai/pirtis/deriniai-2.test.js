import test from 'node:test'; import assert from 'node:assert/strict'; import { serija } from './bandymai.js';
test('atsitiktiniai deriniai 61–120', () => assert.deepEqual(serija(61, 120), []));
