// Pjūvio kadras: likusi pastato pusė užpildo vaizdą, telpa visa ir jos nedengia apatinė juosta
import test from 'node:test';
import assert from 'node:assert/strict';
import { aplinka } from './pagalba/aplinka.js';
const A = aplinka('pjuvis');
for (const [plotis, aukstis] of [[1280, 800], [390, 844]]) test(`pjūvis užpildo kadrą, ${plotis} px`, async () => {
  const p = await A.puslapis({ plotis, aukstis });
  for (const [t, s] of [['pirtis', 'ezero-pirtis'], ['hangaras', 'logistika'], ['daugiabutis', 'plytu-sekcijinis'], ['bokstas', 'super-80']]) {
    const r = await p.evaluate(([t, s]) => {
      PRAMONE.atidaryk(t, s); [...document.querySelectorAll('.st .seg button')].find((b) => b.textContent === 'Pjūvis').click(); const V = PRAMONE.V; if (V.anim) V.anim.ms = 0; V.piesk(true); V.piesk(true); V.kam.updateMatrixWorld();
      const b = V.dezute(), k = V.param.vieta ?? 0.5; if (V.param.asis === 'x') b.max.x = b.min.x + (b.max.x - b.min.x) * k; else b.max.z = b.min.z + (b.max.z - b.min.z) * k;
      const P = []; for (let i = 0; i < 8; i++) P.push(b.min.clone().set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(V.kam)); const c = V.r.domElement.getBoundingClientRect(), X = P.map((q) => (q.x + 1) / 2), Y = P.map((q) => (1 - q.y) / 2 * c.height + c.top);
      return { x0: Math.min(...X), x1: Math.max(...X), y0: Math.min(...Y) - c.top, y1: Math.max(...Y), h: c.height, juosta: document.querySelector('.st .seg.rez, .st .rez, .st .apacia')?.getBoundingClientRect().top ?? Math.min(...[...document.querySelectorAll('.st .seg')].map((q) => q.getBoundingClientRect().top).filter((y) => y > c.top + c.height / 2)) };
    }, [t, s]);
    const w = r.x1 - r.x0, h = (r.y1 - r.y0) / r.h; assert.ok(r.x0 >= 0 && r.x1 <= 1 && r.y0 >= 0, `${s}: netelpa ${JSON.stringify(r)}`); assert.ok(w > 0.8 || h > 0.55, `${s}: per mažas – plotis ${w.toFixed(2)}, aukštis ${h.toFixed(2)}`); assert.ok(r.y1 <= r.juosta + 1, `${s}: apačią dengia juosta ${JSON.stringify(r)}`);
  }
  assert.deepEqual(p.klaidos, []); await p.close();
});
test('„Aukštas“: visas aukšto kontūras matomas ir ne po juosta', async () => {
  const p = await A.puslapis({ plotis: 1280, aukstis: 800 });
  for (const [t, s] of [['pirtis', 'plaukimo-baseinas'], ['daugiabutis', 'kvartalas-kiemas'], ['hangaras', 'logistika']]) {
    const r = await p.evaluate(([t, s]) => {
      PRAMONE.atidaryk(t, s, { laikas: 'vakaras' }); [...document.querySelectorAll('.st .seg button')].find((b) => b.textContent === 'Aukštas').click(); const V = PRAMONE.V; if (V.anim) V.anim.ms = 0; V.piesk(true); V.piesk(true); V.kam.updateMatrixWorld();
      const x = V.akt, a = x.modelis.aukstai.find((q) => q.id === V.param.aukstas), c = V.r.domElement.getBoundingClientRect(), v = V.kam.position.clone(), P = a.kontura.map((q) => v.set(q[0], a.z, q[1]).applyMatrix4(x.g.matrixWorld).clone().project(V.kam)), Y = P.map((q) => (1 - q.y) / 2 * c.height + c.top), X = P.map((q) => (q.x + 1) / 2);
      return { x0: Math.min(...X), x1: Math.max(...X), y0: Math.min(...Y) - c.top, y1: Math.max(...Y), juosta: Math.min(...[...document.querySelectorAll('.st .seg')].map((q) => q.getBoundingClientRect().top).filter((y) => y > c.top + c.height / 2)) };
    }, [t, s]);
    assert.ok(r.x0 >= 0 && r.x1 <= 1 && r.y0 >= 0, `${s}: netelpa ${JSON.stringify(r)}`); assert.ok(r.y1 <= r.juosta + 1, `${s}: apačią dengia juosta ${JSON.stringify(r)}`);
  }
  assert.deepEqual(p.klaidos, []); await p.close();
});
