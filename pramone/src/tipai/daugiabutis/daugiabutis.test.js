import test from 'node:test';
import assert from 'node:assert/strict';
import t from './index.js';
import { tikrink, kreiviStovai, mazosPatalpos, beSaules } from './tikrink.js';
import { znVietu } from '../../bendra/liftai-laiptai.js';
import { nepasiekiamos } from '../bokstas/tikrink.js';
import { krastai, sekla } from '../../branduolys/geom.js';
import { plotas, viduje } from '../bokstas/geom.js';
import { daugiabucioLiftai, liftoReikia } from '../../bendra/liftai-laiptai.js';

const M = t.sablonai.map((s) => [s, t.sukurk(s.param)]);
const atsitiktiniai = (n, seed) => { const r = sekla(seed); return Array.from({ length: n }, () => Object.fromEntries(t.parametrai.map((p) => [p.id, p.rusis === 'skaicius' ? p.min + Math.round((r() * (p.max - p.min)) / p.zingsnis) * p.zingsnis : p.rusis === 'pasirinkimas' ? p.pasirinkimai[Math.floor(r() * p.pasirinkimai.length)].v : r() > 0.5]))); };

test('bent 6 tikrai skirtingi šablonai: skiriasi planas, konstrukcija arba fasadas, be klaidų', () => {
  assert.ok(M.length >= 6); assert.ok(new Set(M.map(([s]) => s.param.planas)).size >= 6); assert.equal(new Set(M.map(([s]) => s.param.fasadas)).size, M.length);
  for (const [s, m] of M) { const kl = tikrink(m).filter((r) => r.lygis === 'klaida'); assert.deepEqual(kl, [], s.id); assert.equal(m.pataisyta, undefined, `${s.id}: šablono parametrai keičiami automatiškai`); }
});
test('šablonų butai: patalpų matmenys, insoliacija ir evakuacijos kelias atitinka patikrintas normas', () => {
  for (const [s, m] of M) { assert.deepEqual(mazosPatalpos(m), [], s.id); assert.equal(beSaules(m.butai).length, 0, `${s.id}: saulė`); assert.ok(Math.max(...m.butai.map((b) => b.kelias.vid + b.kelias.kor)) <= 30, `${s.id}: kelias`); }
});
test('200 atsitiktinių namų: visur patenkama, stovai vertikalūs, liftas ir vietos pagal normą', () => {
  const butu = new Set();
  for (const p of atsitiktiniai(200, 11)) {
    const m = t.sukurk(p), z = JSON.stringify(p); assert.deepEqual(nepasiekiamos(m).map((q) => q.pav), [], z); assert.equal(kreiviStovai(m).length, 0, z);
    if (liftoReikia(m.param.aukstai)) { const e = m.elementai.filter((q) => q.modelis === 'lifto-kabina').reduce((a, q) => a + q.kartoti.length, 0); assert.ok(e >= m.skaiciavimai.laiptines.skaicius * daugiabucioLiftai(m.param.aukstai).liftu, `liftai: ${z}`); }
    assert.ok(m.skaiciavimai.kiemas.zn >= znVietu(m.skaiciavimai.vietu), z);
    for (const b of m.butai) { butu.add(b.kambariai); const l = m.zonos.filter((q) => q.butas === b.id).map((q) => q.paskirtis); assert.ok(l.includes('vonia') && l.some((q) => /virtuve/.test(q)) && l.includes('prieskambaris'), `${b.id}: ${z}`); }
  }
  assert.deepEqual([...butu].sort(), [1, 2, 3, 4, 5]);
});
test('fasado langai sutampa su laikančios sienos angomis ir plano langais', () => {
  for (const [s, m] of M) for (const f of m.fasadai.slice(0, 2)) {
    const a = m.aukstai.find((q) => q.nr === f.nuo); let langu = 0;
    for (const k of krastai(a.kontura)) for (const o of f.param.angos[k.i]) {
      const c = [(k.a[0] * (k.ilgis - o.x - o.w / 2) + k.b[0] * (o.x + o.w / 2)) / k.ilgis, (k.a[1] * (k.ilgis - o.x - o.w / 2) + k.b[1] * (o.x + o.w / 2)) / k.ilgis], z = a.z + o.sill + 0.5, p = [c[0] - k.isorine[0] * 0.12, c[1] - k.isorine[1] * 0.12]; langu++;
      const kliuva = m.elementai.filter((e) => e.rusis === 'siena' && e.meta?.isorine && e.aukstas === a.id).some((e) => e.kartoti.some((q) => { const g = (((e.kampas || 0) + (q[3] || 0)) * Math.PI) / 180, dx = p[0] - e.pos[0] - q[0], dy = p[1] - e.pos[1] - q[1], u = Math.abs(dx * Math.cos(g) + dy * Math.sin(g)), v = Math.abs(-dx * Math.sin(g) + dy * Math.cos(g)); return u < e.dydis[0] / 2 - 0.02 && v < e.dydis[1] / 2 && z > e.pos[2] + q[2] + 0.02 && z < e.pos[2] + q[2] + e.dydis[2] - 0.02; }));
      assert.ok(!kliuva, `${s.id} ${a.id}: langas už sienos ties ${p.map((v) => v.toFixed(2))}`);
    }
    assert.ok(langu > 8);
  }
});
test('viršutinių aukštų laikančios sienos turi atramą rūsyje', () => {
  for (const [s, m] of M.filter(([q]) => q.param.rusys !== false && q.param.pirmas !== 'komercija')) {
    const sien = (id) => m.elementai.filter((e) => ['siena', 'sija'].includes(e.rusis) && e.sluoksnis === 'konstrukcija' && e.aukstas === id && !e.meta?.isorine).flatMap((e) => e.kartoti.map((q) => ({ x: e.pos[0] + q[0], y: e.pos[1] + q[1], L: e.dydis[0], k: (((e.kampas || 0) + (q[3] || 0)) * Math.PI) / 180 })));
    const zem = sien('a-1'), be = sien('a2').filter((v) => v.L > 1 && !zem.some((w) => { const dx = v.x - w.x, dy = v.y - w.y, u = Math.abs(dx * Math.cos(w.k) + dy * Math.sin(w.k)), n = Math.abs(-dx * Math.sin(w.k) + dy * Math.cos(w.k)); return n < 0.35 && u < w.L / 2 + 1.6; }));
    assert.equal(be.length, 0, `${s.id}: ${be.slice(0, 3).map((q) => `${q.x.toFixed(1)};${q.y.toFixed(1)}`)}`);
  }
});
test('kiemas: vietos, žaidimų aikštelė ir vejos sklype ir ne po namu', () => {
  for (const [s, m] of M) { const k = m.aukstai.find((a) => a.nr === 1).kontura; for (const e of m.elementai.filter((q) => ['vieta', 'zenklas', 'medis'].includes(q.rusis) && q.pos[2] < 1)) for (const q of e.kartoti || [[0, 0, 0]]) { const p = [e.pos[0] + q[0], e.pos[1] + q[1]]; assert.ok(!viduje(k, p[0], p[1], 0), `${s.id}: ${e.rusis} po namu`); if (e.rusis === 'medis') assert.ok(!m.sklypas.uzimta.some((u) => viduje(u, p[0], p[1], 0)), `${s.id}: medis ant važiuojamosios dalies`); assert.ok(viduje(m.sklypas.kontura, p[0], p[1], 0.01), `${s.id}: ${e.rusis} už sklypo`); } }
});
test('pakeistas parametras keičia modelį; blogos reikšmės pataisomos su paaiškinimu', () => {
  const a = t.sukurk({ aukstai: 5 }), b = t.sukurk({ aukstai: 7 }); assert.ok(b.butai.length > a.butai.length && plotas(a.aukstai[1].kontura) > 100);
  const c = t.sukurk({ planas: 'galerinis', aukstai: 99, liftas: false }); assert.equal(c.param.aukstai, 6); assert.equal(c.param.liftas, true); assert.ok(c.pataisyta.every((q) => q.kodel));
});

test('pirmo aukšto parduotuvės ir kavinės: kiekvienoje yra baldų, jie nelenda į kolonas', () => {
  const viduje = (k, x, y) => k.reduce((c, a, i) => { const b = k[(i + 1) % k.length]; return (a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0] ? !c : c; }, false);
  let salonu = 0;
  for (const s of t.sablonai) {
    const m = t.sukurk(s.param), vis = (f) => m.elementai.filter(f).flatMap((e) => (e.kartoti || [[0, 0, 0, 0]]).map((p) => ({ x: e.pos[0] + p[0], y: e.pos[1] + p[1], z: e.pos[2] + p[2], d: e.dydis, k: ((e.kampas || 0) + (p[3] || 0)) % 180 })));
    const baldai = vis((e) => ['kavines-baras', 'kavines-stalas', 'prekiu-lentyna', 'kasa', 'saldymo-vitrina', 'prekystalis', 'vitrinos-ekspozicija'].includes(e.modelis)), kol = vis((e) => e.rusis === 'kolona');
    for (const z of m.zonos.filter((q) => q.paskirtis === 'prekyba' && q.aukstas === 'a1')) { salonu++; assert.ok(baldai.some((b) => viduje(z.kontura, b.x, b.y)), `${s.id} ${z.id}: tuščia patalpa`); }
    for (const b of baldai) { const w = b.k === 90 ? b.d[1] : b.d[0], g = b.k === 90 ? b.d[0] : b.d[1]; assert.ok(!kol.some((c) => Math.abs(c.z - b.z) < 0.5 && Math.abs(c.x - b.x) < (w + c.d[0]) / 2 && Math.abs(c.y - b.y) < (g + c.d[1]) / 2), `${s.id}: baldas kolonoje ${JSON.stringify(b)}`); }
  }
  assert.ok(salonu > 20, `salonų ${salonu}`);
});

test('butų numeriai: visi skirtingi, iš eilės pagal laiptines, žyma plane – savo buto viduje', () => {
  for (const s of t.sablonai) {
    const m = t.sukurk(s.param), n = m.butai.map((b) => +b.numeris); assert.deepEqual([...n].sort((a, b) => a - b), n.map((_, i) => i + 1), s.id);
    for (const b of m.butai) assert.ok(b.vieta && m.zonos.some((z) => z.butas === b.id && !z.lauke && viduje(z.kontura, ...b.vieta)), `${s.id}: butas ${b.numeris} be žymos`);
  }
});

test('svetainė su virtuve niekada nebūna tuščia: virtuvė, stalas, šviestuvas, sofa; žiūrėjimo taškas – patalpoje, ne baldo viduje', async () => {
  const { default: D } = await import('./index.js'), { viduje } = await import('../bokstas/geom.js');
  for (const s of D.sablonai) {
    const m = D.sukurk(s.param), a = m.aukstai.find((q) => q.nr === 2), b = [];
    for (const e of m.elementai) if (e.sluoksnis === 'vidus') for (const k of e.kartoti || [[0, 0, 0]]) { const z = e.pos[2] + k[2]; if (z > a.z - 0.1 && z < a.z + a.h - 0.1) b.push({ n: e.modelis, x: e.pos[0] + k[0], y: e.pos[1] + k[1], d: e.dydis }); }
    for (const z of m.zonos.filter((q) => q.aukstas === a.id && q.paskirtis === 'svetaine-virtuve')) {
      const yra = b.filter((e) => viduje(z.kontura, e.x, e.y)), v = new Set(yra.map((e) => e.n));
      for (const n of ['virtuves-spinteles', 'valgomojo-stalas', 'pakabinamas-sviestuvas']) assert.ok(v.has(n), `${s.id} ${z.id}: nėra ${n}`); assert.ok(v.has('sofa') || v.has('sofa-lova'), z.id);
      const c = z.kamera; assert.ok(c && viduje(z.kontura, ...c.is), `${z.id}: žiūrėjimo taškas`);
      for (const e of yra.filter((q) => q.d[2] > 0.6 && !/svies|paveik|uzuol/.test(q.n))) assert.ok(Math.hypot(e.x - c.is[0], e.y - c.is[1]) > Math.min(e.d[0], e.d[1]) / 2 + 0.2, `${z.id}: akys daikte ${e.n}`);
    }
  }
});
test('aukštas namas su parduotuvėmis ir stiprus gruntas: perkeliamosios sijos, sienos ir poliai neperkrauti', async () => {
  const { skaiciuok } = await import('../../statybininkas/skaiciuok.js'), { default: D } = await import('./index.js');
  for (const [id, x] of [['taskinis-16', { pirmas: 'komercija' }], ['taskinis-16', { gruntas: 'stiprus' }], ['nuomos-koridorinis', { aukstai: 16 }], ['kvartalas-kiemas', { aukstai: 16 }]]) { const K = skaiciuok(D.sukurk({ ...D.sablonai.find((q) => q.id === id).param, ...x })).konstrukcija;
    for (const e of K.elementai) assert.ok(!(e.isnaudojimas > 1), `${id}: ${e.pav} ${Math.round(e.isnaudojimas * 100)} %`); assert.ok(!K.ispejimai.some((q) => q.kodas === 'apkrovos-kelias'), id); }
});
test('balkonų turėklai – ne pertvaros; plytų namo laikančios sienos – mūras', async () => {
  const { skaiciuok } = await import('../../statybininkas/skaiciuok.js'), { default: D } = await import('./index.js'), { default: B } = await import('../bokstas/index.js');
  for (const [T, id] of [[D, 'plytu-sekcijinis'], [D, 'taskinis-16'], [B, 'butu-bokstas']]) { const m = T.sukurk(T.sablonai.find((q) => q.id === id).param), K = skaiciuok(m).kiekiai, tur = new Set(m.elementai.filter((e) => /urėklas/.test(e.meta?.pav)).map((e) => e.id)), kiek = (k) => K.filter((q) => q.kodas === k).reduce((s, q) => s + q.kiekis, 0); assert.ok(tur.size && !K.some((q) => q.kodas === 'PER-STI' && q.is.some((i) => tur.has(i))), id); assert.ok(kiek('FAS-TUR') > 100, id); if (id === 'plytu-sekcijinis') assert.ok(kiek('MUR-LAI') > 1000); }
});

test('kvartalo parduotuvė: kasa, šaldymo vitrina, prekystalis ir lentynos toje pačioje patalpoje, kamera žiūri į prekes', () => {
  const m = t.sukurk(t.sablonai.find((s) => s.id === 'kvartalas-kiemas').param), yra = (z, md) => m.elementai.some((e) => e.modelis === md && (e.kartoti || [[0, 0, 0]]).some((p) => viduje(z.kontura, e.pos[0] + p[0], e.pos[1] + p[1])));
  const Z = m.zonos.filter((z) => z.paskirtis === 'prekyba'), P = Z.filter((z) => z.pav === 'Parduotuvė'), K = Z.filter((z) => /avinė$/.test(z.pav)); assert.equal(P.length + K.length, Z.length); assert.ok(P.length >= 10 && K.length >= 10, `${P.length} ${K.length}`);
  for (const z of Z) assert.ok(z.kamera?.is && z.kamera?.i, `${z.id}: be žiūrėjimo taško`);
  for (const z of P) assert.ok(yra(z, 'kasa') && (yra(z, 'saldymo-vitrina') || yra(z, 'prekystalis')), `${z.id}: be kasos ar prekių`);
  for (const z of K) assert.ok(yra(z, 'kavines-baras') && yra(z, 'kavines-stalas') && !yra(z, 'prekystalis'), `${z.id}: kavinė be baro ar staliukų`);
  assert.ok(P.filter((z) => yra(z, 'vitrinos-ekspozicija')).length >= 6, 'platesnių parduotuvių vitrinos tuščios');
});

test('laiptų plotis perduodamas normų patikrai: „plotis nenurodytas“ nebelieka', async () => {
  const { isvesk } = await import('../../branduolys/isvesk.js');
  for (const [s, m] of M) { assert.ok(m.branduoliai.length && m.branduoliai.every((b) => b.laiptuPlotis >= 1.05), s.id); assert.ok(!JSON.stringify(isvesk(m)).includes('plotis nenurodytas'), s.id); }
});
