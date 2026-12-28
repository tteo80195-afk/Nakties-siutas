// Plano redagavimas tikra pele: siena, elementas, kampas, atšaukimas, mastelis
import test from 'node:test';
import assert from 'node:assert/strict';
import { aplinka } from './pagalba/aplinka.js';
const A = aplinka('redagavimas');
for (const [w, h] of [[1280, 800], [390, 844]]) test(`planas ${w} px: siena, kolona ir kontūro kampas tempiami, atšaukiama, konsolė švari`, async () => {
  const p = await A.puslapis({ plotis: w, aukstis: h }); await p.evaluate(() => PRAMONE.atidaryk('pavyzdys', 'vidutinis'));
  await p.getByRole('button', { name: 'Planas', exact: true }).click(); await p.getByRole('button', { name: 'Keisti planą' }).click();
  const ekr = (x, y) => p.evaluate(([x, y]) => { const m = document.querySelector('.pln svg').getScreenCTM(); return [m.a * x + m.e, m.d * y + m.f]; }, [x, y]);
  const tempk = async (a, b) => { const [x, y] = await ekr(...a), [q, r] = await ekr(...b); await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move((x + q) / 2, (y + r) / 2, { steps: 4 }); await p.mouse.move(q, r, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(60); };
  const plotas = () => p.evaluate(() => { const k = PRAMONE.modelis.zonos.find((z) => z.id === 'z1-a0').kontura; return (k[1][0] - k[0][0]) * (k[2][1] - k[1][1]); });
  const p0 = await plotas(); await tempk([5.06, 4], [8.06, 4]); const p1 = await plotas(); assert.ok(p1 > p0 + 40, `${p0} → ${p1}`);
  await tempk([12.06, 8], [14, 9.5]); assert.ok(await p.evaluate(() => PRAMONE.projektas.pastatai[0].vartotojo.naujiElementai.some((e) => e.id.startsWith('kol-a0'))), 'kolona perkelta');
  await tempk([30, 16], [34, 18]); assert.ok(await p.evaluate(() => PRAMONE.modelis.aukstai.every((a) => a.kontura.some((q) => q[0] > 33))), 'kampas visuose aukštuose');
  for (let i = 0; i < 3; i++) await p.getByLabel('Atšaukti').click(); assert.equal(await plotas(), p0); assert.ok(await p.getByLabel('Atšaukti').isDisabled());
  assert.deepEqual(p.klaidos, []); await p.close();
});
