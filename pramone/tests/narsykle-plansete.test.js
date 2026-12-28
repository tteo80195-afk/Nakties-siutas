// Pagrindinis naudotojo kelias
import test from 'node:test';
import assert from 'node:assert/strict';
import { aplinka } from './pagalba/aplinka.js';
const A = aplinka('plansete');

test('planšetės plotis: „Viduje“ valdikliai telpa scenoje ir vienas kito neuždengia', async () => {
  for (const w of [870, 900, 1000, 1100, 1180]) {
    const p = await A.puslapis({ plotis: w, aukstis: 820, dpr: 0.5, be: '&be-sesiu' }); await p.evaluate(() => { PRAMONE.atidaryk('ateitis', 'dangaus-tiltai'); PRAMONE.rodyk({ vaizdas: 'vidus' }); });
    const y = await p.evaluate(() => { const st = document.querySelector('.st').getBoundingClientRect(), E = [...document.querySelectorAll('.st select, .st button')].map((e) => [e.getBoundingClientRect(), e]).filter(([q]) => q.width), v = (e) => e.getAttribute('aria-label') || e.textContent;
      return { n: E.length, uz: E.filter(([q]) => q.left < st.left - 1 || q.right > st.right + 1 || q.bottom > st.bottom + 1).map(([, e]) => v(e)), deng: E.flatMap(([a, e], i) => E.slice(i + 1).filter(([b]) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1).map(([, f]) => `${v(e)} × ${v(f)}`)) }; });
    assert.ok(y.n >= 12, `${w}: ${y.n}`); assert.deepEqual(y.uz, [], `${w} px: už krašto`); assert.deepEqual(y.deng, [], `${w} px: uždengta`); await p.close();
  }
});
