// Išdėstymas: nieko už krašto, tekstas ≥ 13 px, niekas neuždengta
import test from 'node:test';
import assert from 'node:assert/strict';
import { aplinka } from './pagalba/aplinka.js';
const A = aplinka('telefonas');

for (const [w, h] of [[390, 844], [1280, 800]]) test(`išdėstymas ${w} px: nieko už krašto, tekstas ≥ 13 px, valdikliai neuždengti`, async () => {
  const p = await A.puslapis({ plotis: w, aukstis: h }), rasti = [];
  for (const [t, v] of A.T.flatMap((t) => [[t, 'paprasta'], [t, 'statybininkams']])) {
    await p.evaluate(([t, v]) => { PRAMONE.atidaryk(t.id, t.sablonai[0], { versija: v }); PRAMONE.rodyk({ vaizdas: 'aukstas' }); }, [t, v]);
    const n = await p.locator('.ds .tab button').count(), kn = await p.locator('.kr .tab button').count(), mob = w < 861;
    for (let i = 0; i < n + kn; i++) {
      await (mob ? p.locator('.mobt button').nth(i) : i < kn ? p.locator('.kr .tab button').nth(i) : p.locator('.ds .tab button').nth(i - kn)).click();
      rasti.push(...(await p.evaluate(([v]) => {
        const r = [], W = innerWidth; if (document.documentElement.scrollWidth > W + 1) r.push('puslapis platesnis už ekraną');
        for (const e of document.querySelectorAll('#app *')) { const q = e.getBoundingClientRect(); if (!q.width || !q.height) continue; const tx = [...e.childNodes].some((x) => x.nodeType === 3 && x.data.trim()); if (tx && !e.closest('svg') && parseFloat(getComputedStyle(e).fontSize) < 13) r.push(`smulkus tekstas „${e.textContent.trim().slice(0, 30)}“ ${getComputedStyle(e).fontSize}`); const s = e.closest('.sk'); if (s && !e.closest('table, .tab, [data-slenka]') && q.right > s.getBoundingClientRect().right + 1) r.push(`išlenda „${(e.textContent || e.tagName).trim().slice(0, 30)}“`); }
        for (const s of document.querySelectorAll('.sk')) if (s.offsetParent && s.scrollWidth > s.clientWidth + 1) r.push(`skydelis slenka į šoną (${document.querySelector('.ds [aria-selected=true]')?.textContent})`);
        for (const e of document.querySelectorAll('.st .mg, .st .seg button, .vir button')) { const q = e.getBoundingClientRect(); if (!q.width || q.right > W || q.left < 0) continue; const t = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); if (t && !e.contains(t) && !t.contains(e)) r.push(`uždengtas „${e.textContent || e.getAttribute('aria-label')}“`); }
        return r.map((x) => `${v}: ${x}`);
      }, [`${t.id} ${v} ${i}`])));
    }
  }
  assert.deepEqual([...new Set(rasti)].slice(0, 12), []); assert.deepEqual(p.klaidos, []); await p.close();
});
