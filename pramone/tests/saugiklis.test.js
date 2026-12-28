// Užtrukęs modelis nesustabdo puslapio: ciklai nutraukiami, lieka ankstesnis pastatas; kiekvieną šabloną galima atidaryti ir grįžti
import test from 'node:test';
import assert from 'node:assert/strict';
import { iterpkTik, tik, suRiba, PerIlgai } from '../src/branduolys/laikas.js';
import { aplinka } from './pagalba/aplinka.js';
const vyk = (kodas) => new Function('__tik', iterpkTik(kodas)).bind(null, tik);
test('tik() įterpiamas į visų rūšių ciklus, rezultatas nesikeičia', () => {
  const k = `let s = 0; for (let i = 0, a = [1, 2]; i < 5; i++) s += a[i % 2]; for (;;) { if (s > 20) break; s++; } let j = 0; while (j < 3) j++; do { j++; } while (j < 6); for (const x of [1, 2, 3]) s += x; for (const q in { a: 1 }) s += q.length; [4, 5].forEach((x) => { s += x; }); return [s, j];`;
  assert.deepEqual(vyk(k)(), new Function(k)()); assert.equal((iterpkTik(k).match(/__tik/g) || []).length, 5);
});
test('begaliniai ciklai nutraukiami ties riba, po to viskas veikia toliau', () => {
  for (const k of ['while (true) {}', 'for (;;) {}', 'for (let i = 0; i >= 0; i++) i = 0;', 'for (;;) [1].map((x) => { return x; });']) { const t = performance.now(); assert.throws(() => suRiba(60, vyk(k)), PerIlgai); assert.ok(performance.now() - t < 1000, k); }
  assert.equal(suRiba(1000, () => 7), 7); for (let i = 0; i < 2000; i++) tik();
});
const A = aplinka('saugiklis');
test('per ilgai kuriamas pastatas: lieka ankstesnis, laukelis grįžta, paaiškinta, puslapis veikia', async () => {
  const p = await A.puslapis({ plotis: 1280, aukstis: 800 }); await p.evaluate(() => PRAMONE.bePiesimo()); await p.evaluate(() => PRAMONE.atidaryk('bokstas', 'miesto-biurai'));
  const n = p.getByLabel('Aukštai', { exact: true }).first(), buvo = await n.inputValue(), auk = () => p.evaluate(() => PRAMONE.modelis.param.aukstai);
  await p.evaluate(() => PRAMONE.laikoRiba(1)); await n.fill('61'); await n.press('Enter');
  assert.match(await p.locator('.pran').textContent(), /apskaičiuoti nepavyko, todėl liko ankstesnis/); assert.equal(String(await auk()), buvo); assert.equal(await n.inputValue(), buvo); assert.ok(await p.getByRole('button', { name: /Atšaukti/ }).isDisabled(), 'nepavykęs žingsnis liko istorijoje');
  await p.evaluate(() => PRAMONE.laikoRiba(3000)); await n.fill('62'); await n.press('Enter'); assert.equal(await auk(), 62); assert.deepEqual(p.klaidos, []); await p.close();
});
test('kiekvienas šablonas atsidaro ir grįžta į sąrašą', async () => {
  const p = await A.puslapis({ plotis: 1280, aukstis: 800 }); await p.evaluate(() => PRAMONE.bePiesimo());
  const r = await p.evaluate(async () => { const o = []; for (const t of PRAMONE.tipai()) for (const s of t.sablonai) { PRAMONE.atidaryk(t.id, s); const v = !!document.querySelector('.rd') && document.querySelector('.did')?.textContent; document.querySelector('.grz').click(); o.push([`${t.id}/${s}`, v, document.querySelectorAll('.tipas').length]); await new Promise((q) => setTimeout(q)); } return o; });
  assert.ok(r.length >= 48); assert.deepEqual(r.filter(([, v, n]) => !/€/.test(v) || n !== 6), []); assert.deepEqual(p.klaidos, []); await p.close();
});
