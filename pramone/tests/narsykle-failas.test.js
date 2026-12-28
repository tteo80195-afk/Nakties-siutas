// (praeivių figūrėlės nelyginamos – jos parenkamos atsitiktinai)
// Projekto failas: išsaugoti mygtuku → atidaryti kitoje, tuščioje naršyklėje → tas pats pastatas (visi tipai)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { aplinka } from './pagalba/aplinka.js';
const A = aplinka('failas');
const bukle = (p) => p.evaluate(() => {
  const P = PRAMONE.projektas, S = PRAMONE.V.pastatai; let el = 0, kop = 0, sum = 0, tri = 0;
  for (const x of S.values()) { for (const e of x.modelis.elementai) { el++; kop += e.kartoti?.length || 1; for (const v of [...(e.pos || []), ...(e.dydis || [])]) sum += v; } x.g.traverse((o) => { if (o.isMesh && o.material.name !== 'figuros') tri += (o.geometry.index?.count || o.geometry.attributes.position.count) / 3 * (o.count || 1); }); }
  return { pav: P.pav, pastatai: P.pastatai.map((q) => ({ tipas: q.tipas, param: q.param, pos: q.pos, kampas: q.kampas, pakeitimai: q.pakeitimai })), el, kop, sum: Math.round(sum * 100) / 100, tri, kaina: document.querySelector('.knk')?.textContent || [...document.querySelectorAll('.ds')].map((q) => q.textContent.match(/[\d\s\u00a0]+€/)?.[0]).join() };
});
for (const dalis of [0, 1]) test(`išsaugotas failas atkuria tą patį pastatą su pakeistu matmeniu (${dalis + 1} dalis iš 2)`, { concurrency: true }, async () => {
  const p = await A.puslapis({ plotis: 1280, aukstis: 720, dpr: 0.5, be: '&be-sesiu' }); const T = A.T.filter((t) => t.id !== 'pavyzdys'); assert.equal(T.length, 6);
  for (const [i, t] of T.entries()) { if (i % 2 !== dalis) continue;
    await p.evaluate(([t, i]) => {
      PRAMONE.atidaryk(t.id, t.sablonai[t.sablonai.length > 1 ? 1 : 0]); const a = PRAMONE.projektas.pastatai[0].param, k = Object.keys(a).find((q) => typeof a[q] === 'number'); PRAMONE.keisk({ [k]: a[k] + 1 });
    }, [t, i]);
    const pries = await bukle(p); assert.ok(pries.el > 20 && pries.tri > 1000, t.id);
    await p.getByRole('button', { name: 'Projekto meniu' }).click(); const [f] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: /Išsaugoti į failą/ }).click()]);
    assert.match(f.suggestedFilename(), /\.json$/); const kelias = await f.path(), tekstas = await readFile(kelias, 'utf8'); JSON.parse(tekstas); assert.doesNotMatch(tekstas, /NaN|undefined/);
    const q = await A.puslapis({ plotis: 1280, aukstis: 720, dpr: 0.5, be: '&be-sesiu' }); await q.evaluate(() => localStorage.clear()); await q.reload(); const [r] = await Promise.all([q.waitForEvent('filechooser'), q.getByRole('button', { name: 'Atidaryti projekto failą' }).click()]);
    await r.setFiles({ name: f.suggestedFilename(), mimeType: 'application/json', buffer: Buffer.from(tekstas) }); await q.waitForFunction(() => window.PRAMONE?.projektas?.pastatai?.length && PRAMONE.V?.pastatai.size, null, { timeout: 20000 });
    assert.deepEqual(await bukle(q), pries, t.id); assert.deepEqual(q.klaidos, [], t.id); await q.close();
  }
  assert.deepEqual(p.klaidos, []); await p.close();
});
test('sugadintas ar svetimas failas: pasakoma lietuviškai, dabartinis pastatas lieka', async () => {
  const p = await A.puslapis({ plotis: 1280, aukstis: 720, dpr: 0.5, be: '&be-sesiu' }); await p.evaluate((t) => PRAMONE.atidaryk(t.id, t.sablonai[0]), A.T[0]); const pries = await bukle(p);
  for (const buf of ['ne json', '{"a":1}', '[]', '{"versija":1,"pastatai":[{"tipas":"nera-tokio","param":{}}]}']) {
    await p.getByRole('button', { name: 'Projekto meniu' }).click(); const [r] = await Promise.all([p.waitForEvent('filechooser'), p.getByRole('button', { name: 'Atidaryti failą' }).click()]); await r.setFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(buf) });
    await p.waitForSelector('.pran', { timeout: 5000 }); const z = await p.locator('.pran').last().textContent(); assert.doesNotMatch(z, /Unexpected|undefined|null|JSON\.parse|Cannot/, `„${buf}“ → ${z}`); assert.match(z, /[a-ząčęėįšųūž]{4,}/i); assert.deepEqual(await bukle(p), pries, buf);
  }
  await p.close();
});
