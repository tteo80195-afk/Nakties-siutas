import test from 'node:test'; import assert from 'node:assert/strict';
import { irenk, PASKIRTYS, kiekis, rusis } from './irenk.js'; import { Deliotojas } from './deliotojas.js'; import { kampai, dengiasi, suk, viduje, atstKrasto } from './geom.js';

const kopijos = (e) => (e.kartoti || [[0, 0, 0, 0]]).map((k) => ({ x: e.pos[0] + k[0], y: e.pos[1] + k[1], z: e.pos[2] + k[2], w: e.dydis[0], d: e.dydis[1], h: e.dydis[2], k: e.kampas + (k[3] || 0), e }));
const st = (w, d) => [[0, 0], [w, 0], [w, d], [0, d]], pas = (p, k) => p.map((q) => suk(q, k));
const L = [[0, 0], [12, 0], [12, 5], [5, 5], [5, 11], [0, 11]], ziedas = [...Array.from({ length: 7 }, (_, i) => suk([14, 0], i * 8)), ...Array.from({ length: 7 }, (_, i) => suk([8, 0], 48 - i * 8))];
const FORMOS = { maza: [st(3, 3.4), [[1.5, 0]]], vidutine: [st(6, 8), [[2, 0], [6, 6]]], didele: [st(16, 22), [[8, 0], [0, 18], [16, 11]]], ilga: [st(3.2, 14), [[1.6, 0], [1.6, 14]]], pasukta: [pas(st(7, 9), 27), [suk([3, 0], 27)]], L: [L, [[6, 0], [2.5, 11]]], ziedas: [ziedas, [suk([14, 0], 24)]] };
function patikra(el, kont, durys) {
  const b = [], K = el.flatMap(kopijos);
  for (const a of K) { if (!kampai(a).every((q) => viduje(q, kont) || atstKrasto(q, kont) < 0.02)) b.push(`${a.e.modelis} už sienos`); if (![a.x, a.y, a.z, a.w, a.d, a.h].every(Number.isFinite) || !(a.w > 0 && a.d > 0 && a.h > 0)) b.push('NaN'); }
  for (const d of durys) { let g = null, m = 0; for (let k = 0; k < 360; k += 15) { const q = suk([0.5, 0], k), t = [d.pos[0] + q[0], d.pos[1] + q[1]]; if (viduje(t, kont) && atstKrasto(t, kont) > m + 1e-6) { m = atstKrasto(t, kont); g = { x: t[0], y: t[1], w: 0.8, d: 0.8, k }; } } if (g) for (const a of K) if (a.z < 2 && dengiasi(a, g, 0.03)) b.push(`${a.e.modelis} užstoja duris`); }
  for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) if (Math.min(K[i].z + K[i].h, K[j].z + K[j].h) - Math.max(K[i].z, K[j].z) > 0.02 && !/kede/.test(K[i].e.modelis + K[j].e.modelis) && dengiasi(K[i], K[j], 0.02)) b.push(`${K[i].e.modelis} × ${K[j].e.modelis}`);
  return [...new Set(b)];
}
for (const [f, [kontura, dur]] of Object.entries(FORMOS)) test(`visos paskirtys: ${f}`, () => { const bl = []; for (const paskirtis of PASKIRTYS) for (const s of ['sviesus', 'tamsus']) { const durys = dur.map((pos) => ({ pos, plotis: 1 })), k = patikra(irenk({ id: 'z', aukstas: 'a1', paskirtis, pav: paskirtis, kontura, durys }, s), kontura, durys); if (k.length) bl.push(`${paskirtis}: ${k.slice(0, 3)}`); } assert.deepEqual(bl, []); });
test('kliūtys (kolonos) ir skylės (atriumas) lieka laisvos', () => { const kontura = st(18, 16), kliutys = [[6, 5], [12, 5], [6, 11], [12, 11]].map(([x, y]) => ({ x, y, w: 0.5, d: 0.5, k: 0 })), skyles = [[[8, 7], [10, 7], [10, 9], [8, 9]]]; const el = irenk({ id: 'z', aukstas: 'a1', paskirtis: 'biuras', kontura, skyles, kliutys, durys: [{ pos: [9, 0], plotis: 1.2 }] }); assert.ok(kiekis(el, 'v-stalas') >= 8); for (const a of el.flatMap(kopijos)) { for (const c of [...kliutys, { x: 9, y: 8, w: 2, d: 2, k: 0 }]) assert.ok(!dengiasi(a, c, 0.01), a.e.modelis); } });
test('kai durys nežinomos, prie sienų nieko nėra', () => { for (const paskirtis of PASKIRTYS) { const k = st(12, 10); for (const a of irenk({ id: 'z', paskirtis, kontura: k }).flatMap(kopijos)) for (const q of kampai(a)) assert.ok(atstKrasto(q, k) > 0.6, `${paskirtis} ${a.e.modelis}`); } });
test('praėjimas: daiktas, kuris atskirtų duris, atmetamas', () => { const D = new Deliotojas({ id: 'z', kontura: st(3, 8), durys: [{ pos: [1.5, 0], plotis: 1 }, { pos: [1.5, 8], plotis: 1 }] }); assert.equal(D.dek({ w: 2.4, d: 0.5, h: 1, priekis: 0.5 }, 0, 0, 0), null); assert.ok(D.pasiekiama()); });
test('WC blokas turi neįgaliųjų kabiną; spintelių tiek, kiek prašyta', () => { const w = irenk({ id: 'z', paskirtis: 'wc', kontura: st(5, 6), durys: [{ pos: [2.5, 0], plotis: 1 }] }); assert.equal(kiekis(w, 'v-wc-kabina-zn'), 1); assert.ok(kiekis(w, 'v-wc-kabina') >= 2); const p = irenk({ id: 'z', paskirtis: 'persirengimo', kontura: st(9, 8), durys: [{ pos: [4, 0], plotis: 1 }] }, 'medis', { vnt: 60 }); assert.ok(kiekis(p, 'v-spintele') * 2 >= 60); });
test('paskirtys atpažįstamos iš pavadinimo', () => { for (const [a, b] of [['Moterų WC', 'wc'], ['Biurai', 'biuras'], ['Posėdžių kambarys', 'posedziai'], ['Butas 12', 'butas'], ['Gamyklos buitinės', 'persirengimo-gamyklos'], ['Vestibiulis', 'vestibiulis']]) assert.equal(rusis({ pav: a }), b); });
test('tipinis aukštas skaičiuojamas vieną kartą, id – pagal zoną', () => { const z = (id, a) => ({ id, aukstas: a, paskirtis: 'biuras', kontura: st(30, 30), durys: [{ pos: [15, 0], plotis: 2 }] }); const a = irenk(z('x', 'a1'), 'sviesus', { z: 0 }), t = performance.now(); for (let i = 0; i < 80; i++) irenk(z(`y${i}`, `a${i}`), 'sviesus', { z: i * 4 }); assert.ok(performance.now() - t < 400); const b = irenk(z('y3', 'a3'), 'sviesus', { z: 12 }); assert.equal(b[0].zona, 'y3'); assert.equal(b[0].aukstas, 'a3'); assert.equal(b[0].pos[2], a[0].pos[2] + 12); });

test('svetainė su virtuve: yra ir virtuvė, ir sofa, ir stalas – pagal tikrus daugiabučio dydžius', () => {
  for (const [w, d] of [[3.6, 6.9], [3.8, 7], [4.4, 8.7], [5.4, 8.6], [6.4, 8.7], [7.9, 3.9], [8.6, 5.4]]) for (const pav of ['svetaine-virtuve', 'Svetainė su virtuve']) {
    const z = { id: 'z', aukstas: 'a1', paskirtis: pav, pav, kontura: [[0, 0], [w, 0], [w, d], [0, d]], durys: [{ pos: [w / 2, 0], plotis: 1 }] }, m = irenk(z).map((e) => e.modelis);
    for (const b of ['v-virtuve', 'v-sofa', 'v-stalas']) assert.ok(m.includes(b), `${w}×${d} ${pav}: nėra ${b} (${m})`);
  }
});

test('vidaus kamera: stovi patalpoje, ne daikte, ir mato bent trečdalį to, kas joje yra', async () => {
  const { vidausKamera } = await import('./kamera.js'), pirtis = (await import('../tipai/pirtis/index.js')).default, P = (await import('../tipai/daugiabutis/index.js')).default;
  const tikr = (m, re) => { let n = 0; for (const z of m.zonos) { if (z.lauke || !re.test(z.paskirtis)) continue; const t0 = performance.now(), k = vidausKamera(m, z), ms = performance.now() - t0; assert.ok(k, `${z.id}: nėra kadro`); n++; assert.ok(viduje(k.taskas, z.kontura) && viduje(k.i, z.kontura), `${z.id}: kamera už patalpos`); assert.ok(k.matosi >= 0.33, `${z.id}: matosi ${k.matosi}`); assert.ok(ms < 600, `${z.id}: ${ms} ms`); assert.deepEqual(vidausKamera(m, z), k); if (n >= 40) break; } return n; };
  for (const s of pirtis.sablonai.slice(0, 4)) assert.ok(tikr(pirtis.sukurk(s.param), /sauna|garine|rusiska|hamamas|poilsis|kavine|sale|vestibiulis|persirengimo/) >= 6, s.id);
  assert.ok(tikr(P.sukurk(P.sablonai[0].param), /svetaine|miegamasis/) >= 20);
  assert.equal(vidausKamera({ zonos: [], elementai: [], aukstai: [{ id: 'a', nr: 0, z: 0, h: 3, kontura: [[0, 0], [4, 0], [4, 4]] }] }, { id: 'x', aukstas: 0, kontura: [[0, 0], [4, 0], [4, 4]] }), null);
});
