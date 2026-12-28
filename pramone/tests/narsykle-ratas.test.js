// Koordinatoriaus rato reikalavimai: tikri vaizdai kortelėse, kadras pakeitus aukštus, riba prie laukelio, viena kaina, „Viduje“ prie durų
import test from 'node:test';
import assert from 'node:assert/strict';
import { aplinka } from './pagalba/aplinka.js';
const A = aplinka('ratas');

test('kiekviena tipo ir šablono kortelė turi tikrą vaizdą', async () => {
  const p = await A.puslapis({ plotis: 1280, aukstis: 800 });
  const tikrink = (sel) => p.evaluate(async (s) => { const blogi = []; for (const k of document.querySelectorAll(s)) { const i = k.querySelector('img'); if (i) await i.decode().catch(() => {}); if (!i || i.naturalWidth < 300) blogi.push(k.textContent.slice(0, 40)); } return [document.querySelectorAll(s).length, blogi]; }, sel);
  const [n, b] = await tikrink('.tipas'); assert.equal(n, 6); assert.deepEqual(b, []);
  for (let i = 0; i < n; i++) { await p.locator('.tipas').nth(i).click(); const [m, c] = await tikrink('.sab'); assert.ok(m >= 6); assert.deepEqual(c, []); await p.getByRole('button', { name: 'Visi pastatai' }).click(); }
  assert.deepEqual(p.klaidos, []); await p.close();
});

test('500 aukštų: prie laukelio paaiškinta riba, viršus lieka kadre; kaina vienoda ir su PVM; „Viduje“ – didžiausia patalpa', async () => {
  const p = await A.puslapis({ plotis: 1280, aukstis: 800 });
  await p.evaluate(() => PRAMONE.atidaryk('bokstas', 'miesto-biurai')); const n = p.getByLabel('Aukštai', { exact: true }).first();
  await n.fill('500'); await n.press('Enter'); assert.equal(await n.inputValue(), '80');
  const past = p.locator('.lk', { has: n }).locator('small'); assert.match(await past.textContent(), /500 negalima, naudojama 80\..*10.*80/); assert.ok(await past.isVisible());
  const y = await p.evaluate(() => { const V = PRAMONE.V; if (V.anim) V.anim.ms = 0; V.piesk(true); V.piesk(true); V.kam.updateMatrixWorld(); const b = V.dezute(), o = []; for (const x of [b.min.x, b.max.x]) for (const z of [b.min.z, b.max.z]) for (const h of [b.min.y, b.max.y]) { const q = V.kam.position.clone().set(x, h, z).project(V.kam); o.push(Math.max(Math.abs(q.x), Math.abs(q.y))); } return Math.max(...o); });
  assert.ok(y <= 1.0, `pastatas kyšo iš kadro: ${y.toFixed(2)}`);
  await n.fill('40'); await n.press('Enter'); assert.ok(!(await past.isVisible()), 'pastaba lieka, nors reikšmė tinkama');
  const ds = p.locator('.ds'), kaina = async () => (await ds.locator('.did').first().textContent()).replace(/\s/g, ' ');
  assert.match(await ds.textContent(), /Statybos kaina su PVM/); const a = await kaina(); assert.match(a, / 000 €$/);
  await ds.getByRole('tab', { name: 'Kaina' }).or(ds.locator('.tab button', { hasText: 'Kaina' })).first().click(); assert.match(await ds.textContent(), /Statybos kaina su PVM/); assert.equal(await kaina(), a);
  await p.getByRole('button', { name: 'Viduje', exact: true }).click(); const pt = p.getByLabel('Patalpa'); assert.match(await pt.evaluate((s) => s.options[s.selectedIndex].text), /Vestibiulis/);
  assert.deepEqual(p.klaidos, []); await p.close();
});

test('stiebas ir kupolas telpa į kadrą (matuojama pagal elementus, ne pagal dėžutę)', async () => {
  const p = await A.puslapis({ plotis: 1280, aukstis: 800 });
  for (const [t, s, m] of [['bokstas', 'super-80', 'smailes-dalis'], ['bokstas', 'pakopinis-klasikas', 'smailes-dalis'], ['pirtis', 'hamamas', 'p-kupolas']]) {
    const y = await p.evaluate(([t, s, md]) => { PRAMONE.atidaryk(t, s); const V = PRAMONE.V; if (V.anim) V.anim.ms = 0; V.piesk(true); V.piesk(true); V.kam.updateMatrixWorld();
      const e = V.akt.modelis.elementai.filter((q) => q.modelis === md); if (!e.length) return null; const v = (q) => (q.kelias ? q.kelias.reduce((a, b) => (b[2] > a[2] ? b : a)) : [q.pos[0], q.pos[1], q.pos[2] + (q.dydis?.[2] || 0)]);
      return Math.max(...e.map((q) => { const [a, b, c] = v(q); return V.kam.position.clone().set(a, c, b).project(V.kam).y; })); }, [t, s, m]);
    assert.ok(y != null, `${s}: nėra ${m}`); assert.ok(y <= 0.99, `${s}: viršus kyšo iš kadro (${y.toFixed(2)})`);
  }
  assert.deepEqual(p.klaidos, []); await p.close();
});
