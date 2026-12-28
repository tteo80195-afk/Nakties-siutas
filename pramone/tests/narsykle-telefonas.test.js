import { isdestymas } from './pagalba/isdestymas.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { aplinka } from './pagalba/aplinka.js';
isdestymas('telefonas', 390, 844);
const A = aplinka('telefonas2');
test('telefonas: kaina visada matoma, „Viduje“ telpa ir palieka vaizdą, priartinto plano užrašai nedidėja', async () => {
  const p = await A.puslapis({ plotis: 390, aukstis: 844 }); await p.evaluate(() => PRAMONE.bePiesimo());
  await p.evaluate(() => PRAMONE.atidaryk('pirtis', 'termos')); const kz = p.locator('.knk'); assert.match(await kz.textContent(), /000\s€su PVM/);
  await p.getByRole('button', { name: 'Viduje', exact: true }).click();
  // suskleista: vienas mygtukas su patalpos vardu, visa kita – vaizdas
  const skl = p.locator('.skl'); assert.ok(await skl.isVisible()); assert.match(await skl.textContent(), /Baseinų salė/); assert.ok(!(await p.locator('.eit').isVisible())); assert.ok(!(await p.locator('.st .kort').isVisible()));
  const l0 = await p.evaluate(() => { const q = (s) => document.querySelector(s).getBoundingClientRect(); return (q('.skl').top - q('.knk').bottom) / q('.st').height; }); assert.ok(l0 > 0.65, `laisvo vaizdo ${Math.round(l0 * 100)} %`); await skl.click();
  const r = await p.evaluate(() => { const q = (s) => document.querySelector(s).getBoundingClientRect(), st = q('.st'), k = q('.st .kort'); return { st: st.height, laisva: Math.min(k.top, q('.eit').top) - st.top, sar: [...document.querySelectorAll('.st .kort select')].map((e) => { const b = e.getBoundingClientRect(); return [b.left, b.right, b.width]; }), mg: [...document.querySelectorAll('.st .kort button,.eit button')].map((e) => Math.min(e.getBoundingClientRect().width, e.getBoundingClientRect().height)) }; });
  assert.equal(r.sar.length, 2); for (const [k, d, w] of r.sar) assert.ok(k >= 0 && d <= 390 && w >= 90, `sąrašas ${k}–${d}`);
  assert.ok(Math.min(...r.mg) >= 38, `mygtukas ${Math.min(...r.mg)} px`); assert.ok(r.laisva / r.st > 0.62, `laisvo vaizdo ${Math.round((r.laisva / r.st) * 100)} %`);
  await p.getByRole('button', { name: 'Planas', exact: true }).click(); const dydis = () => p.evaluate(() => { const t = [...document.querySelectorAll('.pln svg text')].find((e) => e.textContent === 'Vidinis kiemas'); return t && t.getBoundingClientRect().height; });
  const a = await dydis(), w0 = await p.evaluate(() => document.querySelector('.pln svg').viewBox.baseVal.width); assert.ok(a > 5); await p.mouse.move(195, 330); for (let i = 0; i < 4; i++) await p.mouse.wheel(0, -200); await p.waitForTimeout(500); const b = await dydis(), kart = await p.evaluate((w) => w / document.querySelector('.pln svg').viewBox.baseVal.width, w0); assert.ok(kart > 2.5, `priartinta tik ${kart.toFixed(1)} karto`); assert.ok(b <= 18, `užrašas ${a.toFixed(1)} → ${b.toFixed(1)} px`);
  await kz.click(); assert.equal(await p.locator('.mobt [aria-selected=true]').textContent(), 'Kaina'); assert.deepEqual(p.klaidos, []); await p.close();
});
