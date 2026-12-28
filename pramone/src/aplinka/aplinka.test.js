import test from 'node:test';
import assert from 'node:assert/strict';
import { isdestyk, RUSYS, viduj, atstumas, modelioKliutys, duobes } from './isdestymas.js';
import hangaras from '../tipai/hangaras/index.js';
import pirtis from '../tipai/pirtis/index.js';

const PAST = [[[0, 0], [30, 0], [30, 20], [0, 20]], [[0, 0], [120, 0], [120, 70], [0, 70]], Array.from({ length: 48 }, (_, i) => [55 * Math.cos(i * 0.1309), 55 * Math.sin(i * 0.1309)])];
const visi = function* () { for (const r of Object.keys(RUSYS)) for (const k of PAST) for (const sk of [null, { kontura: [[-25, -25], [150, -25], [150, 100], [-25, 100]], ivaziavimai: [[60, 100]] }]) for (let s = 1; s < 5; s++) yield { r, k, sk, D: isdestyk(r, sk, k, s) }; };

test('medžiai, žmonės, suolai ir kaimynai – ne pastate', () => {
  for (const { r, k, D } of visi()) { for (const q of ['medziai', 'zmones', 'suolai', 'zibintai']) for (const p of D[q]) assert.ok(!viduj([p.x, p.y], k), `${r} ${q}`); for (const m of D.medziai) assert.ok(atstumas([m.x, m.y], k) >= 3.2);
    for (const n of D.kaimynai) assert.ok(n.x + n.w / 2 < D.sklypas[0] || n.x - n.w / 2 > D.sklypas[2] || n.y + n.g / 2 < D.sklypas[1] || n.y - n.g / 2 > D.sklypas[3], r); }
});
test('automobiliai gatvėje, ne ant šaligatvio ir ne vienas kitame', () => {
  for (const { r, D } of visi()) { const Q = D.kvartalas; for (const a of D.auto) assert.ok(a.x < Q[0] || a.x > Q[2] || a.y < Q[1] || a.y > Q[3], r); D.auto.forEach((a, i) => D.auto.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 6.2))); }
});
test('mastelio ženklų pakanka, skaičiai baigtiniai, kartojasi vienodai', () => {
  for (const { r, D } of visi()) { assert.ok(D.medziai.length >= 12 && D.zmones.length >= 6 && D.auto.length >= 4 && D.kaimynai.length > 10, `${r} ${D.medziai.length} ${D.zmones.length} ${D.auto.length}`); for (const q of [...D.medziai, ...D.zmones, ...D.auto, ...D.kaimynai]) assert.ok(Number.isFinite(q.x + q.y)); }
  assert.deepEqual(isdestyk('miestas', null, PAST[0]), isdestyk('miestas', null, PAST[0]));
});

test('medžiai, žmonės ir suolai ne ant kiemo dangų, terasų ir pastatytų vilkikų (visi angarų ir pirčių šablonai)', () => {
  for (const T of [hangaras, pirtis]) for (const s of T.sablonai) { const m = T.sukurk(s.param), kl = modelioKliutys(m), k = m.aukstai.find((a) => a.nr >= 0).kontura; if (T === hangaras) assert.ok(kl.length > 0, s.id);
    for (const r of Object.keys(RUSYS)) { const D = isdestyk(r, m.sklypas, k, 1, kl); assert.ok(D.medziai.length > 10, s.id); for (const q of ['medziai', 'zmones', 'suolai']) for (const p of D[q]) assert.ok(!kl.some((u) => viduj([p.x, p.y], u)), `${s.id} ${r} ${q} ${p.x.toFixed(1)},${p.y.toFixed(1)}`); } }
});
test('sklypo plokštėse yra anga kiekvienam baseinui po pastatu, angos nesikerta', () => {
  let n = 0; for (const s of pirtis.sablonai) { const m = pirtis.sukurk(s.param), a = duobes(m), k = m.aukstai.find((x) => x.nr >= 0).kontura;
    for (const d of m.sklypas.duobes) { const c = [(d[0][0] + d[2][0]) / 2, (d[0][1] + d[2][1]) / 2]; if (!viduj(c, k)) continue; n++; assert.ok(a.some((q) => viduj(c, q)), `${s.id}: baseinas uždengtas`); }
    a.forEach((q, i) => a.slice(i + 1).forEach((u) => { for (const p of q) assert.ok(!viduj(p, u), s.id); for (const p of u) assert.ok(!viduj(p, q), s.id); })); }
  assert.ok(n >= 5, `patikrinta baseinų ${n}`);
});
