import test from 'node:test';
import assert from 'node:assert/strict';
import { isdestykButa, PLOCIAI } from './butai.js';
import { plotas, sankirta, viduje, ikiKonturo, remai } from '../tipai/bokstas/geom.js';

export function tikrinkButa(b, w, g, zyma) {
  let s = 0; const ids = new Set(b.kambariai.map((k) => k.id));
  for (const k of b.kambariai) { const a = plotas(k.k); assert.ok(a > 1, `${zyma}: ${k.id} ${a} m²`); s += a; const r = remai(k.k); assert.ok(r.x0 > -1e-3 && r.y0 > -1e-3 && r.x1 < w + 1e-3 && r.y1 < g + 1e-3, `${zyma}: ${k.id} išlenda`); }
  assert.ok(Math.abs(s - w * g) < 0.05, `${zyma}: kambarių suma ${s} ≠ ${w * g}`);
  for (let i = 0; i < b.kambariai.length; i++) for (let j = i + 1; j < b.kambariai.length; j++) assert.ok(sankirta(b.kambariai[i].k, b.kambariai[j].k) < 0.01, `${zyma}: ${b.kambariai[i].id} ir ${b.kambariai[j].id} persidengia`);
  const rysiai = { BENDRAS: [] }; ids.forEach((i) => { rysiai[i] = []; });
  for (const d of b.durys) {
    const m = [(d.a[0] + d.b[0]) / 2, (d.a[1] + d.b[1]) / 2];
    for (const z of [d.is, d.i]) if (z !== 'BENDRAS') { const k = b.kambariai.find((q) => q.id === z).k; for (const p of [d.a, d.b, m]) assert.ok(ikiKonturo(k, p[0], p[1]) < 0.02, `${zyma}: durys ${d.is}→${d.i} ne ant ${z} sienos`); }
    assert.ok(Math.hypot(d.a[0] - d.b[0], d.a[1] - d.b[1]) > 0.7, `${zyma}: siauros durys ${d.is}→${d.i}`);
    rysiai[d.is].push(d.i); rysiai[d.i].push(d.is);
  }
  const m = new Set(['BENDRAS']), e = ['BENDRAS']; while (e.length) for (const q of rysiai[e.pop()]) if (!m.has(q)) { m.add(q); e.push(q); }
  for (const i of ids) assert.ok(m.has(i), `${zyma}: į ${i} nepatenkama`);
  for (const k of b.kambariai) if (['miegamasis', 'svetaine-virtuve'].includes(k.paskirtis)) assert.ok(b.langai.some((l) => l.kambarys === k.id), `${zyma}: ${k.id} be lango`);
  for (const i of b.iranga) { const k = b.kambariai.find((q) => q.id === i.kamb).k, [a, c] = i.puse === 'g' || i.puse === 'f' ? [i.dv, i.du] : [i.du, i.dv]; void a; void c; for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) assert.ok(viduje(k, i.u + (p * i.du) / 2, i.v + (q * i.dv) / 2, 0.03), `${zyma}: ${i.modelis} netelpa ${i.kamb}`); }
}
test('butai 1–5 kambarių: užpildo plotą, nepersidengia, visur patenkama, kambariai su langais', () => {
  let n = 0;
  for (const rusis of ['vienpusis', 'kiaurinis']) for (const [k, [a, b]] of Object.entries(PLOCIAI[rusis])) for (const w of [a, (a + b) / 2, b, b + 0.8]) for (const g of rusis === 'vienpusis' ? [6.8, 7.4, 8.2, 9.2] : [11.8, 12.6, 13.4]) for (const veidrodis of [false, true]) for (const sonas of [false, true]) {
    const o = { w, g, kambariai: +k, rusis, veidrodis, sonas, iejimoV: 6.6 };
    tikrinkButa(isdestykButa(o), w, g, `${rusis} ${k}k ${w.toFixed(1)}×${g}${veidrodis ? ' v' : ''}${sonas ? ' š' : ''}`); n++;
  }
  assert.ok(n > 250);
});
