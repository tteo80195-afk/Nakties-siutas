// claude.ai puslapyje <a download> blokuojamas: visi failai turi eiti per puslapio „downloads“ galimybę, o jos neturint – aiškiai pasakoma
import test from 'node:test';
import assert from 'node:assert/strict';
import { aplinka } from './pagalba/aplinka.js';
const A = aplinka('artefaktas');
const ruosk = async (yra) => {
  const p = await A.puslapis({ plotis: 1280, aukstis: 800 }); await p.evaluate((yra) => {
    PRAMONE.bePiesimo(); window.issaugota = []; window.nuorodos = 0; HTMLAnchorElement.prototype.click = function () { if (this.download) window.nuorodos++; };
    window.claude = { use: async (v) => (v === 'downloads' && yra ? { save: async ({ filename, data }) => { const b = new Uint8Array(await data.arrayBuffer()); window.issaugota.push({ filename, dydis: b.length, pradzia: String.fromCharCode(...b.slice(0, 5)), tipas: data.type }); } } : null) };
    PRAMONE.atidaryk('pirtis', 'ezero-pirtis', { versija: 'statybininkams' });
  }, yra); return p;
};
test('claude.ai lange PDF, CSV, JSON ir vaizdas išsaugomi per „downloads“', async () => {
  const p = await ruosk(true), laukiu = (n) => p.waitForFunction((k) => window.issaugota.length >= k, n, { timeout: 60000 });
  await p.locator('.ds').getByRole('tab', { name: 'Dokumentai', exact: true }).click(); const csv = p.locator('.ds button', { hasText: /kiekiai|sąmata|žiniarašt|elementai/i }); let n = 0;
  for (const b of await p.locator('.ds .mg').all()) { const t = await b.textContent(); if (/peržiūr|atverti|spausdinti/i.test(t)) continue; await b.click(); await laukiu(++n).catch(() => { throw new Error(`mygtukas „${t}“ failo neišsaugojo`); }); }
  await p.getByRole('button', { name: 'Projekto meniu' }).click(); await p.getByRole('button', { name: /Išsaugoti į failą/ }).click(); await laukiu(++n);
  const f = await p.evaluate(() => window.issaugota); assert.equal(await p.evaluate(() => window.nuorodos), 0, 'liko įprastas atsisiuntimas');
  const pdf = f.filter((q) => q.filename.endsWith('.pdf')), c = f.filter((q) => q.filename.endsWith('.csv')); assert.ok(pdf.length >= 1 && pdf.every((q) => q.pradzia === '%PDF-' && q.dydis > 20000), JSON.stringify(pdf)); assert.ok(c.length >= 3 && c.every((q) => q.dydis > 200), JSON.stringify(c)); assert.ok(f.some((q) => q.filename.endsWith('.json')));
  assert.deepEqual(p.klaidos, []); await p.close();
});
test('kai „downloads“ neleidžiama – pasakoma, ne tyli', async () => {
  const p = await ruosk(false); await p.getByRole('button', { name: 'Projekto meniu' }).click(); await p.getByRole('button', { name: /Išsaugoti į failą/ }).click();
  await p.waitForSelector('.pran'); assert.match(await p.locator('.pran').textContent(), /neleidžiama/); await p.close();
});
test('puslapis nesikreipia į internetą: vienas failas, jokių išorinių užklausų ir išteklių', async () => {
  const p = await A.puslapis({ plotis: 1280, aukstis: 720, dpr: 0.5, be: '&be-sesiu' }), U = []; p.on('request', (r) => U.push(r.url())); await p.reload(); await p.waitForFunction(() => window.PRAMONE);
  for (const [t, s] of [['bokstas', 'miesto-biurai'], ['ateitis', 'bustine'], ['pirtis', 'miesto-pirtis']]) { await p.evaluate(([t, s]) => { PRAMONE.atidaryk(t, s, { laikas: 'vakaras', versija: 'statybininkams' }); PRAMONE.rodyk({ vaizdas: 'planas' }); }, [t, s]); for (const k of ['Dokumentai', 'Kaina']) await p.locator('[role=tab]', { hasText: k }).first().click(); }
  const T = await p.evaluate(() => ({ isor: [...document.querySelectorAll('script[src],link[href],img[src],iframe,source[src]')].map((e) => e.src || e.href || e.tagName).filter((u) => !/^(data|blob):/.test(u)), ist: performance.getEntriesByType('resource').map((r) => r.name).filter((u) => !/^(data|blob):/.test(u)) }));
  assert.deepEqual(U.filter((u) => !/^(file|data|blob):/.test(u)), []); assert.deepEqual(T.isor, []); assert.deepEqual(T.ist, []); assert.deepEqual(p.klaidos, []); await p.close();
});
test('santraukos skaičiai sutampa su dokumentų skaičiais – visi šablonai', async () => {
  const { pakrauk } = await import('../src/branduolys/pakrauk.js'); await pakrauk(); const { sukurkModeli } = await import('../src/branduolys/modelis.js'), { apimtys } = await import('../src/statybininkas/apimtys.js');
  const p = await A.puslapis({ plotis: 1280, aukstis: 720, dpr: 0.5, be: '&be-sesiu' }); await p.evaluate(() => PRAMONE.bePiesimo()); let n = 0;
  for (const t of A.T.filter((q) => q.id !== 'pavyzdys')) for (const s of t.sablonai) {
    const y = await p.evaluate(([t, s]) => { PRAMONE.atidaryk(t, s); const e = Object.fromEntries([...document.querySelectorAll('.lent.eil tr')].map((r) => [r.cells[0].textContent, r.cells[1].textContent])); return { e, param: PRAMONE.projektas.pastatai[0].param }; }, [t.id, s]);
    const a = apimtys(sukurkModeli(t.id, y.param)), sk = (v) => parseFloat(v.replace(/[^\d,−-]/g, '').replace(',', '.')); assert.ok(Math.abs(sk(y.e['Tūris'].replace('m³', '')) - a.turis) <= 1, `${s}: tūris ${y.e['Tūris']} / ${a.turis}`);
    if (y.e['Aukštis']) assert.ok(Math.abs(sk(y.e['Aukštis']) - a.virsus) < 0.06, `${s}: aukštis ${y.e['Aukštis']} / ${a.virsus}`); else assert.ok(y.e['Gylis'], s); assert.ok(Math.abs(sk(y.e['Bendras plotas'].replace('m²', '')) - a.bendras) <= 1, `${s}: plotas`); n++;
  }
  assert.equal(n, 48); assert.deepEqual(p.klaidos, []); await p.close();
});
test('telefone puslapis nelenda po Claude programėlės viršutine juosta', async () => {
  const p = await A.puslapis({ plotis: 390, aukstis: 844, dpr: 0.5, be: '&be-sesiu' }), v = await p.evaluate(() => document.querySelector('meta[name=viewport]').content); assert.match(v, /width=device-width/); assert.doesNotMatch(v, /viewport-fit=cover/); await p.close();
});
test('ekrane nėra programos šiukšlių ir darbinių pastabų: visi tipai, visi Statybininkams skirtukai, viskas išskleista', async () => {
  const p = await A.puslapis({ plotis: 1280, aukstis: 720, dpr: 0.5, be: '&be-sesiu' }), blogai = new Set(); await p.evaluate(() => PRAMONE.bePiesimo());
  for (const t of A.T.filter((q) => q.id !== 'pavyzdys')) {
    await p.evaluate(([t, s]) => PRAMONE.atidaryk(t, s, { versija: 'statybininkams' }), [t.id, t.sablonai[0]]); const T = await p.locator('.ds [role=tab]').allTextContents(); assert.ok(T.length >= 8);
    for (const k of T) { await p.locator('.ds [role=tab]', { hasText: k }).first().click(); const x = await p.evaluate(() => { document.querySelectorAll('details').forEach((d) => { d.open = true; }); return document.querySelector('.ds').textContent; }); for (const m of x.matchAll(/.{0,50}(undefined|NaN|\[object|TODO|neskaityt|paieškos ištrauk|yahoo).{0,50}/g)) blogai.add(`${t.id}/${k}: ${m[0]}`); }
  }
  assert.deepEqual([...blogai], []); await p.close();
});
