// Pagrindinis naudotojo kelias
import test from 'node:test';
import assert from 'node:assert/strict';
import { aplinka } from './pagalba/aplinka.js';
const A = aplinka('kelias');

test('pagrindinis kelias pele: tipas → šablonas → parametras → atšaukti → planas → failas; projektas išlieka', async () => {
  const p = await A.puslapis({ plotis: 1280, aukstis: 800 });
  await p.locator('.tipas').first().click(); await p.locator('.sab').first().click(); await p.waitForSelector('.st canvas');
  const n = p.locator('.lk input[type=number]').first(), pr = await n.inputValue(), min = await n.getAttribute('min'), max = await n.getAttribute('max'), nauja = pr === max ? min : max;
  await n.fill(nauja); await n.press('Enter'); await p.waitForTimeout(100); assert.equal(await n.inputValue(), nauja);
  await p.getByLabel('Atšaukti').click(); assert.equal(await n.inputValue(), pr); await p.getByLabel('Grąžinti').click(); assert.equal(await n.inputValue(), nauja);
  await p.getByRole('button', { name: 'Planas', exact: true }).click(); assert.ok(await p.locator('.pln svg').isVisible());
  await p.waitForTimeout(700); await p.getByLabel('Grįžti į pastatų sąrašą').click(); assert.equal(await p.locator('.pj li').count(), 1);
  assert.deepEqual(p.klaidos, []); await p.close();
});
