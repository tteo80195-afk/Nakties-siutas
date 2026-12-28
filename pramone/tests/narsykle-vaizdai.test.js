// „Viduje“: gražiausi vaizdai sąrašo viršuje; kitų aukštų baldai nepiešiami, o spustelėjus parenkamas teisingas daiktas
import test from 'node:test';
import assert from 'node:assert/strict';
import { aplinka } from './pagalba/aplinka.js';
const A = aplinka('vaizdai');
const atidaryk = (p, t, s) => p.evaluate(([t, s]) => { const T = PRAMONE.tipai().find((q) => q.id === t); PRAMONE.atidaryk(t, s || T.sablonai[0]); PRAMONE.rodyk({ vaizdas: 'vidus' }); }, [t, s]);
test('„Gražiausi vaizdai“ sąraše: pasirinkus pereinama į tą aukštą ir patalpą', async () => {
  const p = await A.puslapis({ plotis: 1280, aukstis: 720, dpr: 0.5, be: '&be-sesiu' });
  for (const [t, s] of [['ateitis', 'dangaus-tiltai'], ['bokstas', 'miesto-biurai'], ['pirtis', 'miesto-pirtis']]) {
    await atidaryk(p, t, s); const sar = p.getByLabel('Patalpa', { exact: true }), g = sar.locator('optgroup').first(); assert.equal(await g.getAttribute('label'), 'Gražiausi vaizdai'); const n = await g.locator('option').count(); assert.ok(n >= 3, `${s}: ${n}`);
    const buvo = await p.evaluate(() => PRAMONE.V.kam.position.toArray());
    for (let i = 1; i < n; i++) {
      const pav = await g.locator('option').nth(i).textContent(); await sar.selectOption({ index: i });
      const y = await p.evaluate(() => { const V = PRAMONE.V, m = PRAMONE.modelis, z = m.zonos.find((q) => q.id === V.zonaId), a = m.aukstai.find((q) => q.id === z.aukstas || q.nr === z.aukstas); if (V.anim) V.anim.ms = 0; V.piesk(true); return { z: a.z, y: V.kam.position.y, zona: z.pav, poz: V.kam.position.toArray(), auk: document.querySelector('[aria-label="Aukštas"]').selectedOptions[0].textContent, pat: document.querySelector('[aria-label="Patalpa"]').selectedOptions[0].textContent }; });
      assert.ok(Math.abs(y.y - y.z - 1.62) < 0.05, `${s} „${pav}“: akys ${y.y}, grindys ${y.z}`); assert.notDeepEqual(y.poz, buvo, pav); assert.equal(y.pat, y.zona, `${s} „${pav}“`);
    }
  }
  assert.deepEqual(p.klaidos, []); await p.close();
});
test('kitų aukštų baldai „Viduje“ ir „Aukštas“ vaizde nepiešiami, išėjus visi grįžta, o daiktas po pele – tas, kurį matome', async () => {
  const p = await A.puslapis({ plotis: 390, aukstis: 844, dpr: 0.5, be: '&be-sesiu' });
  for (const [t, s] of [['ateitis', 'suktas-bokstas'], ['bokstas', 'super-80']]) {
    await p.evaluate(([t, s]) => PRAMONE.atidaryk(t, s), [t, s]);
    const y = await p.evaluate(() => {
      const V = PRAMONE.V, im = () => { const L = []; for (const x of V.pastatai.values()) for (const o of x.g.children) if (o.isInstancedMesh) { let q = 0; for (let i = 0; i < o.count * 16; i++) q = (q * 31 + Math.round(o.instanceMatrix.array[i] * 100)) | 0; L.push([o.count, q, o.userData.elementai.length]); } return JSON.stringify(L); };
      const a = im(), f = PRAMONE.modelis, n = () => [...V.pastatai.values()][0].g.children.filter((o) => o.isInstancedMesh && o.userData.sluoksnis === 'vidus').reduce((q, o) => q + o.count, 0), visi = n(); PRAMONE.rodyk({ vaizdas: 'aukstas' }); V.piesk(true); const aukTri = V.trikampiai; PRAMONE.rodyk({ vaizdas: 'vidus' }); V.piesk(true); const vid = n(), tri = V.trikampiai; let blogai = 0, tikrinta = 0;
      for (const x of V.pastatai.values()) for (const o of x.g.children) if (o.isInstancedMesh && o.userData.sluoksnis === 'vidus') { if (o.userData.elementai.length !== o.count) blogai++; for (let i = 0; i < o.count; i++) { const e = o.userData.elementai[i], y = o.instanceMatrix.array[i * 16 + 13]; if (!e?.pos) continue; tikrinta++; const K = e.kartoti || [[0, 0, 0]], h = (e.dydis?.[2] || 3) + 1; if (!K.some((k) => Math.abs(e.pos[2] + (k[2] || 0) - y) < h)) blogai++; } }
      PRAMONE.rodyk({ vaizdas: 'is-lauko' }); return { sutampa: a === im(), visi, vid, tri, aukTri, blogai, tikrinta, auk: f.aukstai.length };
    });
    assert.ok(y.sutampa, `${s}: grįžus į lauką daiktai nesutampa`); assert.ok(y.vid > 5 && y.vid < y.visi / 4, `${s}: viduje ${y.vid} iš ${y.visi}`); assert.ok(y.tikrinta > 5 && y.blogai === 0, `${s}: ${JSON.stringify(y)}`); assert.ok(y.tri < 1.6e6 && y.aukTri < 1.6e6, `${s}: viduje ${(y.tri / 1e6).toFixed(2)}, aukšte ${(y.aukTri / 1e6).toFixed(2)} mln. trikampių`); // 80 aukštų buvo 15,8 mln.
  }
  assert.deepEqual(p.klaidos, []); await p.close();
});
