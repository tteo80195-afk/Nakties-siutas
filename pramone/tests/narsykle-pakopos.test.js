// Pastatas 3D atsiranda iškart paprastomis spalvomis, o tikros medžiagos įjungiamos dalimis (src/vaizdas/pakopos.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { aplinka } from './pagalba/aplinka.js';
const A = aplinka('pakopos');
const baigta = (p) => p.waitForFunction(() => { const q = PRAMONE.V?.pakopos; return q && !q.t && !q.laukia.size && !q.kompiliuojama.length && !PRAMONE.V.raf && !PRAMONE.V.anim; }, null, { timeout: 60000 });
test('pirmas kadras – prieš kompiliuojant medžiagas; paskui vaizdas toks pat kaip be pakopų, visuose režimuose', async () => {
  const p = await A.puslapis({ plotis: 900, aukstis: 640, dpr: 0.5, be: '&be-sesiu&pakopos' });
  await p.locator('.tipas', { hasText: 'Pirtis' }).first().click(); await p.locator('.sabl .sab').first().click();
  const pirmas = await p.evaluate(() => { const V = PRAMONE.V; if (!V.kvietimai || V.pastatai.size === 0) V.piesk(true); return { laukia: V.pakopos.laukia.size + V.pakopos.kompiliuojama.length, gatavos: V.pakopos.gatavos.size, kvietimai: V.kvietimai, tri: V.trikampiai }; });
  assert.ok(pirmas.kvietimai > 20 && pirmas.tri > 1e5, `pirmame kadre nėra pastato: ${JSON.stringify(pirmas)}`); assert.ok(pirmas.laukia > 10, `medžiagos sukompiliuotos prieš pirmą kadrą: ${JSON.stringify(pirmas)}`);
  for (const [rez, laikas] of [['is-lauko', 'diena'], ['pjuvis', 'diena'], ['vidus', 'diena'], ['is-lauko', 'vakaras']]) {
    await p.evaluate(([rez, laikas]) => { if (PRAMONE.projektas.laikas !== laikas) document.querySelector(laikas === 'vakaras' ? '[aria-label="Rodyti vakarą"]' : '[aria-label="Rodyti dieną"]').click(); PRAMONE.rodyk({ vaizdas: rez }); }, [rez, laikas]); await baigta(p);
    const y = await p.evaluate(() => {
      const V = PRAMONE.V, gl = V.r.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, im = () => { const d = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); return d; };
      const paprastos = new Set(V.pakopos.paprastos.values()); let liko = 0; V.s.traverse((o) => { if (o.isMesh && paprastos.has(o.material)) liko++; });
      V.piesk(true); const a = im(); const pk = V.pakopos; V.pakopos = null; V.piesk(true); const b = im(); V.pakopos = pk; let sk = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) sk++; return { liko, sk: sk / (w * h) };
    });
    assert.equal(y.liko, 0, `${rez}: liko paprastų medžiagų`); assert.ok(y.sk < 0.003, `${rez} ${laikas}: skiriasi ${(y.sk * 100).toFixed(2)} % taškų`);
  }
  assert.deepEqual(p.klaidos, []); await p.close();
});
