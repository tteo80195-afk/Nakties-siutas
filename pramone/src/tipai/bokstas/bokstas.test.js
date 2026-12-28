import test from 'node:test';
import assert from 'node:assert/strict';
import T from './index.js';
import { nepasiekiamos, kolonosBeAtramos } from './tikrink.js';
import { znVietu, parinkLiftus, liftuGrupe, laiptine, KABINOS, GREICIAI } from '../../bendra/liftai-laiptai.js';
import { qp, poslinkis, poliai } from './konstrukcija.js';
import { tikrinkModeli } from '../../branduolys/tikrink.js';
import { sankirta, plotas, viduje, ikiKonturo } from './geom.js';
import { sekla } from '../../branduolys/geom.js';
import { atsitiktinis } from '../../../scripts/patikra.mjs';

const kl = (m) => [...tikrinkModeli(m), ...T.tikrink(m)].filter((r) => r.lygis === 'klaida');
test('šablonai: ≥ 6, be klaidų, be pataisymų, visur patenkama, kolonos remiasi', () => {
  assert.ok(T.sablonai.length >= 6);
  for (const k of ['forma', 'fasadas']) assert.ok(new Set(T.sablonai.map((s) => s.param[k])).size >= 5, `per vienodi: ${k}`);
  for (const s of T.sablonai) { const m = T.sukurk(s.param); assert.deepEqual(kl(m), [], s.id); assert.equal(m.pataisyta, undefined, `${s.id}: ${JSON.stringify(m.pataisyta)}`); assert.equal(m.pav, s.pav); assert.equal(m.aukstai.filter((a) => a.nr > 0).length, s.param.aukstai); }
});
test('200 atsitiktinių derinių: visur patenkama, kolonos turi atramą, skaičiai tvarkingi', () => {
  const r = sekla(77); let max = 0;
  for (let i = 0; i < 200; i++) {
    const p = atsitiktinis(T, r); let t = performance.now(); const m = T.sukurk(p); let tr = performance.now() - t;
    for (const e of m.elementai) assert.ok([...(e.pos || []), ...(e.dydis || []), ...(e.kartoti || []).flat()].every(Number.isFinite), `${e.rusis} ${e.meta?.pav || ''}: neskaičius ${JSON.stringify(p)}`);
    if (tr > 1000) for (let k = 0; k < 2; k++) { t = performance.now(); T.sukurk(p); tr = Math.min(tr, performance.now() - t); }   // užimtas procesorius – tikrai lėtas derinys bus lėtas ir pakartotas
    max = Math.max(max, tr);
    assert.equal(nepasiekiamos(m).length, 0, `nepasiekiama ${nepasiekiamos(m)[0]?.id}: ${JSON.stringify(p)}`);
    assert.equal(kolonosBeAtramos(m).length, 0, `kolona be atramos ${JSON.stringify(kolonosBeAtramos(m)[0])}: ${JSON.stringify(p)}`);
    for (const g of m.skaiciavimai.liftai) assert.ok(Number.isFinite(g.intervalas) && g.liftu >= 2);
  }
  assert.ok(max < 1500, `ilgiausiai ${max} ms`);
});
test('80 aukštų: ≤ 1,5 s, elementų grupių ≤ 700', () => {
  const t = performance.now(), m = T.sukurk({ aukstai: 80, plotis: 66, gylis: 64, paskirtis: 'misrus' }); assert.ok(performance.now() - t < 1500); assert.ok(m.elementai.length <= 700, `${m.elementai.length}`);
});
test('neįmanomas derinys pataisomas su paaiškinimu', () => {
  const m = T.sukurk({ aukstai: 80, plotis: 28, gylis: 24, pakopos: 4, pakoposGylis: 8, siaurejimas: 30, paskirtis: 'biurai' });
  assert.ok(m.pataisyta.length >= 2 && m.pataisyta.every((q) => q.kodel && q.buvo !== q.tapo)); assert.ok(m.param.plotis > 28);
});
test('vėjas: silpna sistema aukštam bokštui pakeičiama stipresne su paaiškinimu, riba H/500 laikoma', () => {
  const m = T.sukurk({ aukstai: 75, plotis: 48, gylis: 40, sistema: 'branduolys', vejas: 32, vietove: 'I', paskirtis: 'viesbutis', podiumas: 0 }), v = m.skaiciavimai.vejas;
  assert.ok(m.pataisyta.some((q) => q.param === 'sistema' && /Vėjo/.test(q.kodel))); assert.notEqual(m.param.sistema, 'branduolys'); assert.ok(v.poslinkis <= v.riba * 1.02);
  const z = T.sukurk({ aukstai: 20, plotis: 45, gylis: 42, sistema: 'branduolys' }); assert.equal(z.param.sistema, 'branduolys');
});
test('skaičiavimai ranka: liftai, qp, gembė, laiptai, poliai', () => {
  // N=10, P=10,4 (13 vietų): S = 10(1−0,9^10,4) = 6,66
  const g = liftuGrupe({ aukstai: 10, h: 3.6, zmones: 500, liftu: 4, kabina: KABINOS[1], greitis: 1.6 }); assert.ok(Math.abs(g.S - 6.7) < 0.05); assert.ok(g.H > 9 && g.H < 10);
  assert.ok(Math.abs(qp(10, 24, 'II') - 0.36 * 2.35) < 0.02, String(qp(10, 24, 'II')));   // qb = 0,36 kPa, ce(10) ≈ 2,35
  const n = 100, a = Array.from({ length: n }, (_, i) => ({ z: i, h: 1 })), d = poslinkis(a, a.map(() => 10), () => 1e7).virsuje; assert.ok(Math.abs(d / ((10 * 100 ** 4) / (8 * 1e7)) - 1) < 0.02, String(d));
  const l = laiptine(3.9); assert.ok(l.pakopa <= 0.17 && l.zingsnis >= 0.59 && l.zingsnis <= 0.65);
  const p = poliai(100000, { x0: 0, y0: 0, x1: 30, y1: 30 }, 'vidutinis'); assert.ok(p.skaicius * p.R >= 100000);
  assert.ok(parinkLiftus([{ paskirtis: 'biurai', aukstai: Array.from({ length: 60 }, (_, i) => ({ nr: i + 2, z: 5 + i * 4, h: 4, zmones: 100 })) }]).grupes.length >= 3); assert.ok(GREICIAI.length);
});

test('saugykla: laiptinės pakraščiuose, vietos žmonėms su negalia pagal lentelę; salės su baldais, daiktai nelenda į kolonas', () => {
  for (const s of T.sablonai) {
    const m = T.sukurk(s.param), k = m.skaiciavimai; if (m.param.pozeminiai) { assert.ok(k.vietosSuNegalia >= znVietu(k.parkavimas), s.id); assert.ok(k.saugyklosLaiptines >= 1, s.id); }
    const L = m.aukstai.find((a) => a.nr === -1); if (L) { const T2 = m.zonos.filter((z) => z.aukstas === 'a-1' && z.paskirtis === 'laiptine').map((z) => z.kontura.reduce((q, p) => [q[0] + p[0] / z.kontura.length, q[1] + p[1] / z.kontura.length], [0, 0]));
      for (const p of L.kontura) assert.ok(Math.min(...T2.map((t) => Math.hypot(t[0] - p[0], t[1] - p[1]))) * 1.25 <= 40.5, `${s.id}: iš kampo ${p} per toli iki laiptinės`); }
    for (const md of ['registratura', 'turniketai', 'kavines-baras', 'v-sofa']) assert.ok(m.elementai.some((e) => e.modelis === md), `${s.id}: nėra ${md}`);
    const kol = m.elementai.filter((e) => e.rusis === 'kolona' && e.dydis).flatMap((e) => (e.kartoti || [[0, 0, 0]]).map((q) => [e.pos[0] + q[0], e.pos[1] + q[1], e.pos[2] + q[2], e.dydis]));
    for (const e of m.elementai.filter((x) => ['registratura', 'turniketai', 'v-sofa', 'kavines-stalas', 'kavines-baras', 'vedinimo-kamera', 'v-stalas'].includes(x.modelis))) for (const q of e.kartoti || [[0, 0, 0, 0]]) {
      const x = e.pos[0] + q[0], y = e.pos[1] + q[1], z = e.pos[2] + q[2], st = Math.round(((e.kampas || 0) + (q[3] || 0)) / 90) % 2 !== 0, hx = (st ? e.dydis[1] : e.dydis[0]) / 2, hy = (st ? e.dydis[0] : e.dydis[1]) / 2;
      const b = kol.find((c) => Math.abs(c[2] - z) < 0.1 && Math.abs(c[0] - x) < hx + c[3][0] / 2 - 0.02 && Math.abs(c[1] - y) < hy + c[3][1] / 2 - 0.02); assert.ok(!b, `${s.id}: ${e.modelis} (${x}; ${y}; ${z}) kolonoje`);
    }
  }
});

test('viešbučio numeriai: kiekvienas turi vonią ir lovą', () => {
  for (const s of T.sablonai) {
    const m = T.sukurk(s.param), numeriai = m.zonos.filter((z) => z.paskirtis === 'viesbucio-kambarys'); if (!numeriai.length) continue;
    const vonios = new Set(m.zonos.filter((z) => z.paskirtis === 'vonia').map((z) => z.id)), be = numeriai.filter((z) => !vonios.has(`${z.id}-v`));
    assert.equal(be.length, 0, `${s.id}: ${be.length} numerių be vonios, pvz. ${be[0]?.id}`);
    const viduje = (k, x, y) => k.reduce((c, a, i) => { const b = k[(i + 1) % k.length]; return (a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0] ? !c : c; }, false);
    const lovos = m.elementai.filter((e) => e.modelis === 'lova').flatMap((e) => e.kartoti.map((p) => [0, 1, 2].map((i) => e.pos[i] + p[i])));   // kartoti – poslinkiai nuo pos
    const beLovos = numeriai.filter((z) => { const a = m.aukstai.find((q) => q.id === z.aukstas); return !lovos.some((p) => Math.abs(p[2] - a.z) < 0.5 && viduje(z.kontura, p[0], p[1])); });
    assert.equal(beLovos.length, 0, `${s.id}: ${beLovos.length} numerių be lovos, pvz. ${beLovos[0]?.id}`);
  }
});

test('sankirta: beveik sutampantys taškai nepaslepia ploto', () => {
  const q = [[-3.74125, 21.7193], [-6.709, 21.155], [-7.483, 20.848], [-7.483, 10.219999999999999], [-3.74125, 10.219999999999995]], v = [[-6.183, 10.22], [-3.741, 10.22], [-3.741, 12.47], [-6.183, 12.47]];
  assert.ok(Math.abs(sankirta(v, q) - plotas(v)) < 0.01, `${sankirta(v, q)} vietoj ${plotas(v)}`);
});

test('kraštutiniai deriniai: vietos žmonėms su negalia ir poliai pataisomi su paaiškinimu', () => {
  const b = { aukstai: 75, forma: 'staciakampis', plotis: 40, gylis: 35, pakopos: 4, pakoposGylis: 4, siaurejimas: 26, podiumas: 3, podiumoIssikisimas: 4, paskirtis: 'butai', aukstoH: 3.6, vestibiulioH: 8, pozeminiai: 1, medziaga: 'plienas', sistema: 'vamzdis', zingsnis: 3, gruntas: 'silpnas', vejas: 33 };
  for (const p of [b, { ...b, aukstai: 10, plotis: 45, gylis: 52, pakopos: 2, siaurejimas: 29, podiumas: 2, podiumoIssikisimas: 12, paskirtis: 'biurai', aukstoH: 4, pozeminiai: 3, sistema: 'autrigeriai', zingsnis: 9.5, gruntas: 'vidutinis', vejas: 23 },
    { aukstai: 75, forma: 'lesis', plotis: 51, gylis: 72, pakopos: 2, podiumas: 4, podiumoIssikisimas: 12, paskirtis: 'biurai', aukstoH: 4.5, vestibiulioH: 9.5, pozeminiai: 5, sistema: 'autrigeriai', zingsnis: 11.5, gruntas: 'silpnas', vejas: 28 }]) {
    const m = T.sukurk(p), s = m.skaiciavimai; assert.deepEqual(kl(m), []);
    assert.ok(s.poliai.pakanka); assert.ok(!m.param.pozeminiai || s.vietosSuNegalia >= znVietu(s.parkavimas));
    if (m.param.aukstai !== p.aukstai || m.param.pozeminiai !== p.pozeminiai) assert.ok(m.pataisyta.some((q) => ['aukstai', 'pozeminiai'].includes(q.param) && q.kodel.length > 20));
  }
});

test('butų bokšto balkonai: kiekvienas butas turi balkoną, zonos už fasado, turėklas ir plokštė kiekviename aukšte', () => {
  for (const balkonai of ['istisiniai', 'pakaitomis']) for (const forma of ['staciakampis', 'superelipse', 'elipse']) {
    const m = T.sukurk({ ...T.sablonai.find((s) => s.id === 'butu-bokstas').param, aukstai: 20, plotis: 44, gylis: 40, balkonai, forma }), b = m.zonos.filter((z) => z.paskirtis === 'balkonas'), a = m.aukstai.find((x) => x.id === 'a5'), B5 = m.butai.filter((x) => x.aukstas === 'a5');
    assert.ok(B5.length && B5.every((x) => b.some((z) => z.butas === x.id)), `${forma}: butas be balkono`);
    for (const z of b.filter((x) => x.aukstas === 'a5')) { assert.ok(z.kontura.every((q) => !viduje(a.kontura, ...q) || ikiKonturo(a.kontura, ...q) < 0.02), `${forma}: balkonas pastato viduje`); assert.ok(m.rysiai.a5.some((r) => r.includes(z.id))); }
  }
});

test('butų bokštas: numeriai skirtingi, prasideda aukštu, žyma plane – savo buto viduje', () => {
  const m = T.sukurk(T.sablonai.find((s) => s.id === 'butu-bokstas').param), N = m.butai.map((b) => b.numeris);
  assert.equal(new Set(N).size, N.length);
  for (const b of m.butai) { assert.ok(b.numeris.startsWith(String(+b.aukstas.slice(1))), b.numeris); assert.ok(b.vieta && m.zonos.some((z) => z.butas === b.id && !z.lauke && viduje(z.kontura, ...b.vieta)), `butas ${b.numeris}`); }
});

test('vėjo poslinkis: antros eilės poveikis ≥ 1, tikėtinos ribos H/500–H/5000', () => {
  for (const s of T.sablonai) { const v = T.sukurk(s.param).skaiciavimai.vejas; assert.ok(v.k2 >= 1 && v.k2 < 1.35, `${s.id}: k2 ${v.k2}`); assert.ok(v.santykis >= 500 && v.santykis <= 5000, `${s.id}: H/${v.santykis}`); }
});

test('papėdė: prekybos aukštų žmonės išeina – 1 m laiptų ne daugiau žmonių nei 1-14 6 lentelėje, laiptinės iki lauko, durys ≥ 0,8 m', () => {
  for (const s of T.sablonai) {
    const m = T.sukurk(s.param), pl = m.branduoliai[0].laiptuPlotis;
    for (const a of m.aukstai.filter((x) => x.paskirtis === 'prekyba')) {
      const n = m.zonos.filter((z) => z.aukstas === a.id && z.paskirtis === 'laiptine').length, zm = m.zonos.filter((z) => z.aukstas === a.id && z.paskirtis === 'prekyba').reduce((q, z) => q + plotas(z.kontura) / 5, 0);
      assert.ok(n >= 4, `${s.id} ${a.id}: ${n} laiptinės`); assert.ok(zm / (n * pl) <= 165, `${s.id} ${a.id}: ${Math.round(zm / (n * pl))} žm./m`);
    }
    if (m.aukstai.some((x) => x.paskirtis === 'prekyba')) for (const id of ['laiptineP1', 'laiptineP2']) assert.ok(m.rysiai.a1.some(([x, y]) => x === 'a1-ev' && y === `a1-${id}`), `${s.id}: ${id} neišveda į lauką`);
    assert.ok(!m.elementai.some((e) => e.rusis === 'durys' && e.modelis !== 'lifto-durys' && Math.max(e.dydis[0], e.dydis[1]) < 0.8), `${s.id}: siauros durys`);
    // laiptinėse nėra kolonų
    for (const z of m.zonos.filter((q) => /laiptineP/.test(q.id))) { const h = m.aukstai.find((x) => x.id === z.aukstas).z; for (const e of m.elementai) if (e.rusis === 'kolona') for (const k of e.kartoti || [[0, 0, 0]]) if (Math.abs(e.pos[2] + k[2] - h) < 0.1) assert.ok(!viduje(z.kontura, e.pos[0] + k[0], e.pos[1] + k[1]), `${s.id} ${z.id}: kolona laiptinėje`); }
  }
});

test('rūsys ne giliau −9 m, o kai stovėjimo vietų per mažai – parašomas konkretus sprendimas su tais pačiais skaičiais kaip normų patikroje', async () => {
  const { parkavimoSprendimas } = await import('./tikrink.js'), { skaiciuok } = await import('../../statybininkas/skaiciuok.js'); let su = 0;
  for (const p of [...T.sablonai.map((s) => s.param), { aukstai: 30, pozeminiai: 5 }]) {
    const m = T.sukurk(p), z = Math.min(0, ...m.aukstai.map((a) => a.z)); assert.ok(z >= -9.001, `rūsys ${z} m`);
    if (p.pozeminiai > 3) assert.ok(m.pataisyta.some((q) => q.param === 'pozeminiai' && /−9 m/.test(q.kodel)));
    const q = skaiciuok(m).normos.find((x) => /^parkavimas_/.test(x.kodas)), r = parkavimoSprendimas(m); assert.equal(r.length, q && q.reiksme < q.riba ? 1 : 0);
    if (r.length) { su++; const t = r[0].tekstas.replace(/(\d) (?=\d)/g, '$1'); for (const v of [q.reiksme, q.riba, Math.ceil(q.riba * 0.25)]) assert.ok(t.includes(String(v)), `${v}: ${t}`); }
  }
  assert.ok(su >= 4);
});

test('kraštinės parametrų reikšmės: rygeliai ir branduolio sienos nepersikrauna', async () => {
  const { skaiciuok } = await import('../../statybininkas/skaiciuok.js');
  for (const p of [{ plotis: 84 }, { gylis: 72 }, { pakopos: 4 }, { aukstoH: 4.5 }, { zingsnis: 12 }, { vestibiulioH: 4.5 }, { gruntas: 'stiprus' }, { medziaga: 'plienas' }, { podiumas: 0 }, { aukstai: 10 }]) for (const e of skaiciuok(T.sukurk(p)).konstrukcija.elementai) assert.ok(!(e.isnaudojimas > 1), `${JSON.stringify(p)}: ${e.pav} ${Math.round(e.isnaudojimas * 100)} %`);
});

test('puošyba – ne kolonos: aliuminio lamelės ir viršūnės stiebai nepatenka į laikančių elementų sąrašą, bet įkainoti', () => {
  for (const v of ['karuna', 'smaile', 'pakopine']) { const m = T.sukurk({ ...T.sablonai.find((s) => s.id === 'super-80').param, aukstai: 62, virsune: v });
    for (const e of m.elementai) if (e.rusis === 'kolona') assert.ok(/betonis|S355/.test(e.medz), `${v}: kolona iš ${e.medz}`);
    const p = m.elementai.filter((e) => e.modelis === 'smailes-dalis' || e.meta?.puosyba); assert.ok(p.length && p.every((e) => e.rusis === 'iranga' && e.meta.pav && e.meta.kiekis.kiekis > 0), v); }
});
test('stiprus gruntas neperkrauna polių: jų ne mažiau, nei reikia su atsargiomis prielaidomis', () => {
  for (const id of ['miesto-biurai', 'apvalus-viesbutis', 'istrizas-tinklas']) for (const [k, x] of [['gruntas', 'stiprus'], ['aukstai', 10]]) { const s = T.sukurk({ ...T.sablonai.find((q) => q.id === id).param, [k]: x }).skaiciavimai, q = s.poliai, R = ((Math.PI * q.D ** 2) / 4 * 2500 + Math.PI * q.D * q.L * 70) / 1.2;
    assert.ok(q.skaicius * R >= s.konstrukcija.NEd * 0.7, `${id} ${k}=${x}: ${q.skaicius} polių po ${Math.round(R)} kN, reikia ${s.konstrukcija.NEd}`); }
});
test('žmonės aplink pastatą – ne būriu: arčiau kaip per 2,5 m stovi ne daugiau kaip du', () => {
  for (const s of T.sablonai) { const m = T.sukurk(s.param), Z = m.elementai.filter((e) => e.rusis === 'zmogus' && e.sluoksnis === 'aplinka').flatMap((e) => e.kartoti.map((q) => [e.pos[0] + q[0], e.pos[1] + q[1]]));
    assert.ok(Z.length >= 6, s.id); for (const a of Z) assert.ok(Z.filter((b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 2.5).length <= 2, `${s.id}: būrys ties ${a}`); }
});
test('šablonai kraštinėse reikšmėse: niekas neperkrauta, aukštų nemažinama', async () => {
  const { skaiciuok } = await import('../../statybininkas/skaiciuok.js');
  for (const [id, x] of [['super-80', { paskirtis: 'butai' }], ['super-80', { gylis: 24 }], ['pakopinis-klasikas', { podiumoIssikisimas: 20 }], ['pakopinis-klasikas', { paskirtis: 'butai' }], ['apvalus-viesbutis', { zingsnis: 12 }], ['istrizas-tinklas', { gylis: 24 }], ['lesis-prie-upes', { aukstai: 10 }]]) {
    const p = { ...T.sablonai.find((q) => q.id === id).param, ...x }, m = T.sukurk(p); assert.equal(m.param.aukstai, p.aukstai, id); assert.ok(!('_gilinti' in m.param));
    for (const e of skaiciuok(m).konstrukcija.elementai) assert.ok(!(e.isnaudojimas > 1), `${id} ${JSON.stringify(x)}: ${e.pav} ${Math.round(e.isnaudojimas * 100)} %`); }
});

test('biurai niekada nelieka tušti: kolona prie lifto durų baldų neatima', async () => {
  const { viduje: vid, plotas: pl } = await import('./geom.js');
  for (const [id, aukstai] of [['miesto-biurai', 34], ['miesto-biurai', 10], ['lesis-prie-upes', 37], ['lesis-prie-upes', 25], ['super-80', 78]]) {
    const m = T.sukurk({ ...T.sablonai.find((s) => s.id === id).param, aukstai }), V = m.elementai.filter((e) => e.rusis === 'baldas').flatMap((e) => (e.kartoti || [[0, 0, 0]]).map((p) => [e.pos[0] + p[0], e.pos[1] + p[1], e.pos[2] + p[2]])), A = new Map(m.aukstai.map((a) => [a.id, a.z]));
    const Z = m.zonos.filter((z) => z.paskirtis === 'biuras' && Math.abs(pl(z.kontura)) > 40), tusti = Z.filter((z) => !V.some((p) => Math.abs(p[2] - A.get(z.aukstas)) < 0.6 && vid(z.kontura, p[0], p[1])));
    assert.ok(Z.length > 5, id); assert.deepEqual(tusti.map((z) => `${id} ${aukstai} a.: ${z.aukstas} ${z.pav}`), []);
  }
});

test('ašys eina per visą pastatą, ne tik per vieną jo pusę (pakopos gali trauktis iš vienos pusės)', () => {
  for (const s of T.sablonai) { const m = T.sukurk(s.param); // lyginama su bokštu: papėdės (stilobato) kolonos ašių negauna
    for (const [k, dydis] of [['x', m.param.plotis], ['y', m.param.gylis]]) { const A = m.asys[k]; assert.ok(dydis > 10, s.id);
      assert.ok(A[0] + dydis / 2 < 4 && dydis / 2 - A.at(-1) < 4, `${s.id} ${k}: ašys ${A[0]}…${A.at(-1)}, bokštas ±${dydis / 2}`); assert.ok(A.every((v, j) => !j || v - A[j - 1] > 2.8), `${s.id} ${k}: per tankios`); } }
});
