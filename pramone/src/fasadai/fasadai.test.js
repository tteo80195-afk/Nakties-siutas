import test from 'node:test';
import assert from 'node:assert/strict';
import { SISTEMOS, fasadoDalys } from './sistemos.js';
import { MEDZIAGOS } from '../medziagos/duomenys.js';

const ILGIAI = [0.1, 0.9, 1.7, 3, 7.3, 24, 36], AUKSCIAI = [2.7, 3.6, 4.5, 9];
const visi = function* () { for (const id of Object.keys(SISTEMOS)) for (const ilgis of ILGIAI) for (const h of AUKSCIAI) yield { id, ilgis, h, dalys: fasadoDalys(id, { ilgis, h, i: 0 }, {}) }; };
const dezes = (dalys) => dalys.filter((q) => !q.geomId).map((q) => ({ medz: q.medz, a: [q.pos[0] - q.dydis[0] / 2, q.pos[1], q.pos[2] - q.dydis[2] / 2], b: [q.pos[0] + q.dydis[0] / 2, q.pos[1] + q.dydis[1], q.pos[2] + q.dydis[2] / 2] }));

test('visos prašytos sistemos yra, su pavadinimu, kaina ir medžiagomis', () => {
  for (const id of ['stiklo-siena', 'vientisas-stiklas', 'juostiniai-langai', 'betono-plokstes', 'keramikos-plokstes', 'daugiasluoksnes-plokstes', 'medis', 'zalia-siena', 'dviguba-oda', 'sviesos-linijos']) assert.ok(SISTEMOS[id], id);
  for (const [id, x] of Object.entries(SISTEMOS)) { assert.ok(x.pav && x.kaina && x.medz.length, id); for (const q of x.medz) assert.ok(MEDZIAGOS[q.v], id + ' ' + q.v); assert.ok(MEDZIAGOS[x.numMedz], id); }
});

test('dalys: jokio NaN, teigiami dydžiai, medžiaga registre, telpa į aukštą', () => {
  for (const { id, ilgis, h, dalys } of visi()) {
    assert.ok(dalys.length, `${id} ${ilgis}×${h}`);
    for (const q of dalys) {
      assert.ok([...q.dydis, ...q.pos].every(Number.isFinite) && q.dydis.every((v) => v > 0), `${id} ${ilgis}×${h} ${JSON.stringify(q)}`);
      assert.ok(MEDZIAGOS[q.medz], `${id}: nėra medžiagos ${q.medz}`);
      if (!q.geomId) assert.ok(q.pos[1] > -1e-6 && q.pos[1] + q.dydis[1] < h + 1e-6, `${id} ${ilgis}×${h}: išlenda ${JSON.stringify(q)}`);
    }
  }
});

test('be mirgėjimo: skirtingų medžiagų paviršiai iš lauko nesutampa (≥ 1,5 cm)', () => {
  const bl = new Map();
  for (const { id, ilgis, h, dalys } of visi()) {
    if (ilgis < 1 || ilgis > 8) continue; const D = dezes(dalys);
    for (let i = 0; i < D.length; i++) for (let j = i + 1; j < D.length; j++) {
      const p = D[i], q = D[j]; if (p.medz === q.medz) continue;
      const dx = Math.min(p.b[0], q.b[0]) - Math.max(p.a[0], q.a[0]), dy = Math.min(p.b[1], q.b[1]) - Math.max(p.a[1], q.a[1]);
      if (dx > 0.004 && dy > 0.004 && Math.abs(p.b[2] - q.b[2]) < 0.015) bl.set(id + ' ' + p.medz + '|' + q.medz, [ilgis, h, +(p.b[2] - q.b[2]).toFixed(3)]);
    }
  }
  assert.deepEqual([...bl], []);
});

test('uždara siena dengia visą plotą (nešildomos atitvaros – ne)', () => {
  for (const { id, ilgis, h, dalys } of visi()) {
    if (SISTEMOS[id].U == null || ilgis < 1) continue; const D = dezes(dalys);
    for (let k = 0; k < 60; k++) { /* paskutinius 4 cm dengia kito krašto kampo statramstis */ const x = ((k * 0.6180339) % 1) * (ilgis - 0.04), y = ((k * 0.7548776) % 1) * h; assert.ok(D.some((b) => x >= b.a[0] - 0.011 && x <= b.b[0] + 0.011 && y >= b.a[1] - 0.011 && y <= b.b[1] + 0.011), `${id} ${ilgis}×${h}: skylė ties ${x.toFixed(2)}, ${y.toFixed(2)}`); }
  }
});

test('kiekis: 36×3,6 m kraštas ≤ 700 dalių, tie patys duomenys – tas pats rezultatas', () => {
  for (const id of Object.keys(SISTEMOS)) { const f = () => fasadoDalys(id, { ilgis: 36, h: 3.6, i: 0 }, {}); assert.ok(f().length <= 700, `${id}: ${f().length}`); assert.deepEqual(f(), f()); }
});
