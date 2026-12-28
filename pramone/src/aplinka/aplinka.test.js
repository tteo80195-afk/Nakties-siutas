import test from 'node:test';
import assert from 'node:assert/strict';
import { isdestyk, RUSYS, viduj, atstumas, modelioKliutys, duobes, pedsakas } from './isdestymas.js';
import hangaras from '../tipai/hangaras/index.js';
import ateitis from '../tipai/ateitis/index.js';
import pirtis from '../tipai/pirtis/index.js';
import parkingas from '../tipai/parkingas/index.js';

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

test('vejos salos: aikštė ne vien plytelės, bet jos nelenda ant pastato, kiemo dangų ir viena ant kitos', () => {
  for (const T of [ateitis, hangaras, pirtis]) for (const s of T.sablonai) { const m = T.sukurk(s.param), kl = modelioKliutys(m), k = m.aukstai.find((a) => a.nr >= 0).kontura, D = isdestyk('miestas', m.sklypas, k, 1, kl); if (T === ateitis) assert.ok(D.vejos.length >= 6, `${s.id}: vejų ${D.vejos.length}`);
    D.vejos.forEach((v, i) => { for (const p of [[v[0], v[1]], [v[2], v[1]], [v[2], v[3]], [v[0], v[3]], [(v[0] + v[2]) / 2, (v[1] + v[3]) / 2]]) assert.ok(!viduj(p, k) && !kl.some((u) => viduj(p, u)), `${s.id}: veja ant ${p}`); D.vejos.slice(i + 1).forEach((u) => assert.ok(v[0] >= u[2] || u[0] >= v[2] || v[1] >= u[3] || u[1] >= v[3], s.id)); for (const q of D.suolai) assert.ok(!(q.x > v[0] && q.x < v[2] && q.y > v[1] && q.y < v[3]), `${s.id}: suolas vejoje`); }); }
});

test('sklypo danga matoma: iš viršaus sklype – jo danga, veja ar takas, o ne šaligatvio trinkelės', async () => {
  const T = await import('three'), { default: init } = await import('./vaizdas.js'), reg = {}; init({ T, THREE: T, registruokAplinka: (id, a) => { reg[id] = a; }, registruokModeli() {} });
  const medz = new Map(), M = (id) => { if (!medz.has(id)) medz.set(id, Object.assign(new T.MeshBasicMaterial({ side: T.DoubleSide }), { name: id })); return medz.get(id); }, m = ateitis.sukurk(ateitis.sablonai[0].param), k = m.aukstai[0].kontura, sk = m.sklypas.kontura;
  for (const [id, laukiama] of [['parkas', 'zole'], ['miestas', 'plokstes-lauko']]) {
    const g = reg[id].sukurk(m.sklypas, { kontura: k, laikas: 'diena' }, M); g.updateMatrixWorld(true); const rasta = {}, tik = []; g.traverse((o) => { if (o.isMesh && ['trinkeles', 'zole', 'plokstes-lauko', 'bortas'].includes(o.material?.name)) { o.computeBoundingSphere?.(); tik.push(o); } });
    for (let i = 1; i < 12; i++) for (let j = 1; j < 9; j++) { const x = sk[0][0] + (sk[2][0] - sk[0][0]) * i / 12, y = sk[0][1] + (sk[2][1] - sk[0][1]) * j / 9; if (viduj([x, y], k)) continue; const h = new T.Raycaster(new T.Vector3(x, 60, y), new T.Vector3(0, -1, 0)).intersectObjects(tik, false)[0]; const n = h?.object.material.name; rasta[n] = (rasta[n] || 0) + 1; }
    assert.ok(!rasta.trinkeles && rasta[laukiama] > 5 && rasta.zole > 5, `${id}: ${JSON.stringify(rasta)}`);
  }
});
test('pusaukščių parkingas: pėdsakas apima abi puses, o žemė neuždengia nė vieno rūsio lygio', () => {
  const T = parkingas, m = T.sukurk(T.sablonai.find((s) => s.id === 'pusaukstis').param), k = pedsakas(m), a = duobes(m);
  const vid = (q) => q.reduce((s, p) => [s[0] + p[0] / q.length, s[1] + p[1] / q.length], [0, 0]);
  for (const b of m.aukstai) assert.ok(b.kontura.every((p) => viduj(p, k) || atstumas(p, k) < 0.6), `${b.id} už pėdsako`);
  const r = m.aukstai.filter((b) => b.nr < 0); assert.ok(r.length >= 2); for (const b of r) assert.ok(a.some((q) => viduj(vid(b.kontura), q)), `${b.id} uždengtas žeme`);
});

test('telefone tolimas medis perpus lengvesnis, bet laja lieka tokio pat dydžio', async () => {
  const THREE = await import('three'), { medzioGeometrija } = await import('./augalai.js'), kiek = (toli) => ['liepa', 'berzas', 'pusis'].map((r) => { const g = medzioGeometrija(THREE, r, 1, toli).laja; g.computeBoundingBox(); const d = g.boundingBox.getSize(new THREE.Vector3()); return { t: g.attributes.position.count / 3, d }; });
  const plat = kiek(true), w = globalThis.innerWidth, h = globalThis.innerHeight; let tel, arti; try { globalThis.innerWidth = 390; globalThis.innerHeight = 844; tel = kiek(true); arti = kiek(false); } finally { globalThis.innerWidth = w; globalThis.innerHeight = h; }
  tel.forEach((q, i) => { assert.ok(q.t <= plat[i].t * 0.62, `${q.t} iš ${plat[i].t}`); for (const a of ['x', 'y', 'z']) assert.ok(Math.abs(q.d[a] / plat[i].d[a] - 1) < 0.25, `laja ${a}: ${q.d[a]} vietoj ${plat[i].d[a]}`); assert.ok(arti[i].t > plat[i].t * 2, 'artimi medžiai lieka tankūs'); });
});

test('telefone žmogus ≤ 0,65 trikampių, bet tokio pat ūgio, pločio ir tų pačių spalvų', async () => {
  const THREE = await import('three'), { zmogausGeometrija } = await import('./figuros.js'), M = (g) => { g.computeBoundingBox(); return [g.attributes.position.count / 3, g.boundingBox.getSize(new THREE.Vector3()), new Set(Array.from({ length: g.attributes.uv.count }, (_, i) => g.attributes.uv.getX(i).toFixed(3) + '|' + g.attributes.uv.getY(i).toFixed(3)))]; };
  for (let n = 0; n < 12; n++) { const p = n >= 8 ? 'stovi' : 'eina', [t0, d0, s0] = M(zmogausGeometrija(THREE, n, p)), [t1, d1, s1] = M(zmogausGeometrija(THREE, n, p, true)); assert.ok(t1 <= t0 * 0.65, `${n}: ${t1} iš ${t0}`); assert.ok(Math.abs(d1.y - d0.y) < 0.05 && Math.abs(d1.x - d0.x) < 0.08 && Math.abs(d1.z - d0.z) < 0.08, `${n}: ${d1.toArray()} vietoj ${d0.toArray()}`); assert.deepEqual([...s1].sort(), [...s0].sort()); }
});
