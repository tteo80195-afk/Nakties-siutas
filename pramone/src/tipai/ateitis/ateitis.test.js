// Futuristinio tipo savybės, kurių bendra patikra nemato: skirtingumas, konstrukcijos, vidus, grindys, pamatai.
import test from 'node:test';
import assert from 'node:assert/strict';
import T, { pritaikyk } from './index.js';
import { ribos, liftuKiekis } from './kunai.js';
import { planas, plotas } from './formos.js';
import { perdangosStoris } from './konstrukcija.js';
import { MEDZIAGOS } from '../../medziagos/duomenys.js';
import { apimtys } from '../../statybininkas/apimtys.js';
import { santvaruStrypai } from './strypai.js';
import { matuok } from '../../statybininkas/matas.js';
import { konstrukcija } from '../../statybininkas/konstrukcija.js';
import { medziaga } from '../../statybininkas/matas.js';

const M = T.sablonai.map((s) => [s.id, T.sukurk(s.param)]), viduj = ([x, y], k) => { let r = false; for (let i = 0, j = k.length - 1; i < k.length; j = i++) if (k[i][1] > y !== k[j][1] > y && x < (k[j][0] - k[i][0]) * (y - k[i][1]) / (k[j][1] - k[i][1]) + k[i][0]) r = !r; return r; };

test('šablonai: bent 8 ir iš tikrųjų skirtingi – forma, oda arba aukštis', () => {
  assert.ok(M.length >= 8); const r = M.map(([, m]) => [m.param.forma, m.param.planas, m.param.oda, m.param.santvara, Math.round(m.aukstai.length / 6), Math.round(m.param.ilgis / 20)].join()); assert.equal(new Set(r).size, M.length);
  assert.ok(new Set(M.map(([, m]) => m.param.forma)).size >= 7, 'bent 7 skirtingos tūrio formos');
});
test('kiekvienas šablonas stovi: jokių neatremtų kolonų, visos laikančios dalys iki 100 %', () => {
  for (const [id, m] of M) { const K = konstrukcija(m, apimtys(m)); for (const e of K.elementai) assert.ok(!(e.isnaudojimas > 1.0005), `${id}: ${e.pav} ${Math.round(e.isnaudojimas * 100)} %`); assert.deepEqual(K.ispejimai.filter((q) => ['apkrovos-kelias', 'atrama-be-pamato'].includes(q.kodas)).map((q) => q.tekstas), [], id); }
});
test('konsolių blokai stovi su bet kokiu poslinkiu, o santvarų aukšte technika – tik prie branduolio, be darbo stalų po įstrižainėmis', () => {
  const q = T.sablonai.find((s) => s.id === 'sluoksniai').param; for (const konsole of [0, 5, 8, 12]) { const m = T.sukurk({ ...q, konsole }), K = konstrukcija(m, apimtys(m)); assert.deepEqual(K.ispejimai.filter((e) => e.kodas === 'apkrovos-kelias').map((e) => e.tekstas), [], `konsolė ${konsole}`);
    const id = (z) => Math.min(...z.map((e) => e[2])), sv = m.elementai.filter((e) => e.meta?.radialine && Math.abs(e.kelias[0][2] - e.kelias[1][2]) > 1 && Math.hypot(e.kelias[0][0] - e.kelias[1][0], e.kelias[0][1] - e.kelias[1][1]) > 1), t = m.aukstai.filter((a) => sv.some((e) => Math.abs(id(e.kelias) - a.z) < 1)); assert.ok(t.length >= 1);
    for (const e of m.elementai) if (e.rusis === 'baldas' && t.some((a) => a.id === e.aukstas)) { assert.notEqual(e.modelis, 'ateitis-stalai'); for (const k of e.kartoti || [[0, 0]]) for (const s of sv.filter((w) => Math.abs(id(w.kelias) - e.pos[2]) < 1)) { const [a, b] = s.kelias, x = e.pos[0] + k[0], y = e.pos[1] + k[1], L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, u = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / L2)); if (a[2] + (b[2] - a[2]) * u - id(s.kelias) < 1.9) assert.ok(Math.hypot(a[0] + (b[0] - a[0]) * u - x, a[1] + (b[1] - a[1]) * u - y) > 0.4, `${e.id} po santvara`); } }
    const S = (f) => m.zonos.filter(f).reduce((s, z) => s + Math.abs(plotas(z.kontura)), 0); assert.ok(S((z) => z.paskirtis === 'technine') < 0.07 * S(() => true), 'techninis plotas iki 7 %'); }
});
for (const dalis of [0, 1, 2]) test(`parametrų ribos: kiekviena forma stovi ir su mažiausiomis, ir su didžiausiomis reikšmėmis (${dalis + 1}/3)`, () => {
  const kr = [{}, { aukstai: 3 }, { aukstai: 60 }, { ilgis: 26 }, { ilgis: 180 }, { plotis: 14 }, { plotis: 90 }, { aukstai: 60, ilgis: 180, plotis: 90 }, { aukstai: 60, plotis: 14 }];
  ['bokstas', 'dvyniai', 'atriumas', 'konsoles', 'vartai', 'kupolas', 'ziedas', 'lankas', 'banga'].filter((_, i) => i % 3 === dalis).forEach((forma) => { for (const q of kr) { const m = T.sukurk({ forma, ...q }), K = konstrukcija(m, apimtys(m)), kas = `${forma} ${JSON.stringify(q)}`; for (const e of K.elementai) assert.ok(!(e.isnaudojimas > 1.0005), `${kas}: ${e.pav} ${Math.round(e.isnaudojimas * 100)} %`); assert.deepEqual(K.ispejimai.filter((w) => ['apkrovos-kelias', 'atrama-be-pamato'].includes(w.kodas)).map((w) => w.tekstas), [], kas); } });
});
test('liftai: visuose šablonuose laukiama ne ilgiau, nei siekiama, o grupių suma lygi branduolių liftams', () => {
  for (const [id, m] of M) { if (m.param.forma === 'kupolas') continue; const G = m.skaiciavimai.liftai; assert.equal(G.reduce((s, g) => s + g.liftu, 0), m.branduoliai.reduce((s, b) => s + (b.liftai || 0), 0), id); for (const g of G) assert.ok(g.pakanka && g.intervalas <= g.tikslas.intervalas, `${id} ${g.id}: ${g.intervalas} s`); }
});
test('liftų šablonuose pakanka rytiniam pikui, o „Būstinės“ atriumas neviršija 26,5 m ribos', () => {
  for (const [id, m] of M) { const S = m.aukstai.reduce((s, a) => s + Math.abs(plotas(a.kontura)) - (a.skyles || []).reduce((q, k) => q + Math.abs(plotas(k)), 0), 0), l = m.branduoliai.reduce((s, b) => s + (b.liftai || 0), 0); assert.ok(l >= 2, id); if (m.aukstai.length > 8) assert.ok(S / l < 4200, `${id}: vienam liftui ${Math.round(S / l)} m²`); }
  const b = M.find(([i]) => i === 'bustine')[1]; assert.ok(Math.max(...b.aukstai.map((a) => a.z)) <= 26.5);
});
test('lenktų pastatų branduoliuose nupiešta tiek liftų ir durų, kiek skaičiuojama', () => {
  for (const id of ['ziedas', 'tyrimu-centras', 'pusmenulis']) { const m = M.find(([i]) => i === id)[1], n = m.branduoliai.reduce((s, b) => s + b.liftai, 0); assert.equal(m.elementai.filter((e) => e.rusis === 'liftas').reduce((s, e) => s + (e.kartoti?.length || 1), 0), n, id); assert.equal(m.elementai.filter((e) => e.rusis === 'durys' && e.meta?.liftas).length, n * m.param.aukstai, id); }
});
test('visos elementų medžiagos yra registre', () => { for (const [id, m] of M) for (const e of m.elementai) assert.ok(!e.medz || MEDZIAGOS[e.medz], `${id}: ${e.medz}`); });
test('kiekvienas antžeminis aukštas turi grindų dangą, baldų ir branduolį', () => {
  for (const [id, m] of M) { if (id === 'biosfera') continue; const gr = m.elementai.filter((e) => e.meta?.grindys), z = new Set(gr.flatMap((e) => (e.kartoti || [[0, 0, 0]]).map((k) => Math.round((e.pos[2] + k[2]) * 100)))); for (const a of m.aukstai) if (a.nr > 1) assert.ok(z.has(Math.round(a.z * 100)), `${id}: ${a.id} be grindų`);
    const b = m.elementai.filter((e) => e.rusis === 'baldas').reduce((s, e) => s + (e.kartoti?.length || 1), 0); assert.ok(b > m.aukstai.length * 3, `${id}: baldų ${b}`); }
});
test('baldai yra savo aukšto kontūre ir ne kolonose', () => {
  for (const [id, m] of M) { const A = new Map(m.aukstai.map((a) => [a.id, a])); for (const e of m.elementai) if (e.rusis === 'baldas' && A.has(e.aukstas)) for (const k of e.kartoti || [[0, 0, 0]]) { const q = [e.pos[0] + k[0], e.pos[1] + k[1]], a = A.get(e.aukstas); if (!e.meta?.lauke) { assert.ok(viduj(q, a.kontura), `${id}: ${e.id} lauke`); continue; }
    // lauko baldas: visi keturi kampai ant apatinio aukšto stogo ir už viršutinio aukšto sienos
    const z = m.aukstai.find((x) => x.nr === a.nr - 1), f = (e.kampas || 0) * Math.PI / 180, c = Math.cos(f), s = Math.sin(f); for (const u of [-1, 1]) for (const v of [-1, 1]) { const x = u * e.dydis[0] / 2, y = v * e.dydis[1] / 2, w = [q[0] + x * c - y * s, q[1] + x * s + y * c]; assert.ok(viduj(w, z.kontura) && !viduj(w, a.kontura), `${id}: ${e.id} ne ant terasos`); } } }
});
test('perdangos nekyšo pro suktą fasadą', () => {
  const m = M.find(([i]) => i === 'suktas-bokstas')[1], A = m.aukstai; for (const e of m.elementai) if (e.rusis === 'perdanga' && e.sluoksnis === 'konstrukcija' && e.kontura?.length > 20 && !e.meta?.grindys) { const v = e.pos[2] + e.storis, a = A.find((q) => Math.abs(q.z - v) < 0.02); if (a) for (const p of e.kontura) assert.ok(viduj(p, a.kontura), `${e.id} ${a.id}`); }
});
test('pamatai: plokštė ir poliai po kiekvienu pastatu, išskyrus kupolo žiedą', () => { for (const [id, m] of M) assert.ok(m.elementai.some((e) => e.rusis === 'polis') && m.elementai.some((e) => e.rusis === 'pamatas' && e.meta?.pamatuPlokste), id); });
test('patalpų ribos: kampuose vidinė siena ne trumpesnė kaip 1,8 m', () => {
  const pl = planas('keturkampis', 30, 20, 96, 6), r = ribos(96, 16, pl.ofs, 7.4); assert.equal(r[0], 0); assert.equal(r.at(-1), 96);
  for (let i = 1; i < r.length; i++) { let s = 0; for (let j = r[i - 1]; j < r[i]; j++) { const a = pl.ofs(j, 7.4), b = pl.ofs(j + 1, 7.4); s += Math.hypot(a[0] - b[0], a[1] - b[1]); } assert.ok(s >= 1.79, `${i}: ${s}`); }
});
test('liftų daugėja su plotu, perdanga storėja su tarpatramiu ir lieka 0,22–0,5 m', () => {
  assert.ok(liftuKiekis(60000, 40) > liftuKiekis(20000, 40)); assert.ok(liftuKiekis(500, 3) >= 2); assert.equal(perdangosStoris(1), 0.22); assert.ok(perdangosStoris(10) > perdangosStoris(6)); assert.equal(perdangosStoris(40), 0.5);
});
test('pritaikyk: neįmanomas derinys pakeičiamas ir paaiškinamas, tinkamas – nekeičiamas', () => {
  const a = pritaikyk({ forma: 'bokstas', planas: 'keturkampis', aukstai: 60, ilgis: 26, plotis: 14, sukimas: 180 }); assert.ok(a.pataisyta.length >= 2); assert.ok(a.pataisyta.every((q) => q.kodel && q.kodel.length > 10));
  for (const s of T.sablonai) assert.deepEqual(pritaikyk(s.param).pataisyta, [], s.id); void plotas;
});

test('baseinuose nestovi kolonos, daiktai ar žmonės, o plane jie apvalūs', () => {
  for (const [id, dydziai] of [['biosfera', [50, 78, 110]], ['ziedas', [110, 130, 160]]]) for (const ilgis of dydziai) {
    const m = T.sukurk({ ...T.sablonai.find((s) => s.id === id).param, ilgis }), b = m.elementai.find((e) => e.rusis === 'baseinas'); assert.ok(b.kontura.length >= 24, `${id}: baseino kontūras`);
    const viduje = (x, y) => Math.hypot((x - b.pos[0]) / (b.dydis[0] / 2), (y - b.pos[1]) / (b.dydis[1] / 2)) < 1.02;
    for (const e of m.elementai) { if (e === b || !['kolona', 'baldas', 'suolas', 'zmogus', 'augalas', 'medis'].includes(e.rusis)) continue; const p = e.kelias?.[0] || e.pos; if (!p) continue; for (const q of e.kartoti || [[0, 0, 0]]) if (p[2] + (q[2] || 0) < 1) assert.ok(!viduje(p[0] + q[0], p[1] + q[1]), `${id} ${ilgis}: ${e.rusis} ${e.modelis || ''} baseine`); }
  }
});
test('stogo plotas: žiedas be kiemo, trys bokštai – trys stogai', () => {
  const z = T.sukurk(T.sablonai.find((s) => s.id === 'ziedas').param), p = z.param, S = Math.PI * ((p.ilgis / 2) ** 2 - (p.ilgis / 2 - p.plotis) ** 2); assert.ok(Math.abs(z.stogas.param.plotas / S - 1) < 0.03, `${z.stogas.param.plotas} ≠ ${S}`);
  const d = T.sukurk(T.sablonai.find((s) => s.id === 'dangaus-tiltai').param); assert.ok(d.stogas.param.plotas > 3000, String(d.stogas.param.plotas));
});
test('pirmame aukšte – vienas priimamasis, patalpų vardai nesikartoja, „Galerijos“ nebėra', () => {
  for (const [id, m] of M) { assert.ok(!m.zonos.some((z) => z.paskirtis === 'galerija' || z.pav === 'Galerija'), id); if (m.param.forma === 'kupolas') continue;
    for (const a of m.aukstai.filter((q) => q.nr === 1)) { const V = m.zonos.filter((z) => z.aukstas === a.id).map((z) => z.pav), be = V.filter((v) => !/^(Vestibiulis|Vidinė gatvė|Koridorius|Liftų|Viršutinių|Laiptinė|Sanitar|Inžin|Skydin|Atriumas)/.test(v)); assert.equal(V.filter((v) => v === 'Priimamasis').length, 1, `${id} ${a.id}: ${V}`); assert.equal(new Set(be).size, be.length, `${id} ${a.id}: ${be}`); assert.ok(be.length >= 6, id); } }
});
test('priimamasis – prie pagrindinio įėjimo', () => { const m = M.find(([i]) => i === 'bustine')[1], cy = (z) => z.kontura.reduce((s, q) => s + q[1], 0) / z.kontura.length, z = m.zonos.find((q) => q.pav === 'Priimamasis'); assert.ok(cy(z) >= Math.max(...m.zonos.filter((q) => q.aukstas === z.aukstas).map(cy)) - 1); });
test('atriumas – tik kol viršutinio aukšto grindys iki 26,5 m, ir tai paaiškinama', () => {
  for (const [aukstis, aukstis1] of [[4.1, 6], [3.6, 4.5], [5.4, 9]]) { const m = T.sukurk({ forma: 'atriumas', aukstai: 40, aukstis, aukstis1 }); assert.ok(Math.max(...m.aukstai.map((a) => a.z)) <= 26.5); assert.ok(m.pataisyta.some((q) => q.param === 'aukstai' && /26,5/.test(q.kodel))); }
});
test('Santraukoje – visų bokštų liftai', () => { for (const [id, m] of M) if (m.param.forma !== 'kupolas') assert.equal(+m.rodikliai.find((r) => r[0] === 'Liftai')[1], m.branduoliai.reduce((s, b) => s + (b.liftai || 0), 0), id); });
test('lubų detalės kabo virš galvos ir neišlenda pro perdangą, zonų danga – visuose šablonuose', () => {
  for (const [id, m] of M) { if (m.param.forma === 'kupolas') continue; const auk = new Map(m.aukstai.map((a) => [a.id, a])), l = m.elementai.filter((e) => e.modelis === 'ateitis-lubos'); assert.ok(l.length, id); for (const e of l) { const a = auk.get(e.aukstas); assert.ok(e.pos[2] - a.z >= 2.6 && e.pos[2] + e.dydis[2] <= a.z + a.h - 0.1, id); } assert.ok(m.elementai.some((e) => e.rusis === 'danga' && e.sluoksnis === 'vidus'), id); }
});
test('santvarų strypai parinkti po vieną: visi laiko, o plieno „Sluoksniuose“ – iki 80 kg/m²', () => {
  for (const [id, riba] of [['sluoksniai', 80], ['vartai', 30]]) { const m = M.find(([i]) => i === id)[1], a = apimtys(m), E = santvaruStrypai(m); assert.ok(new Set(E.map((e) => e.profilis)).size >= 5, `${id}: skirtingi profiliai`);
    const kg = m.elementai.filter((e) => e.sluoksnis === 'konstrukcija' && /^plienas/.test(e.medz)).reduce((s, e) => s + (matuok(e).kg || 0), 0) / a.bendras; assert.ok(kg > 1 && kg <= riba, `${id}: ${kg.toFixed(0)} kg/m²`);
    const K = konstrukcija(m, a); for (const e of K.elementai) assert.ok(!(e.isnaudojimas > 1), `${id} ${e.pav}: ${e.isnaudojimas}`); }
});

test('Kiekvienas šablonas turi 4 gražiausius žiūrėjimo taškus: laisva vieta stovėti, atviras vaizdas, niekas neužstoja akių', () => {
  const nuoAtk = ([x, y], a, b) => { const ex = b[0] - a[0], ey = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1))); return Math.hypot(x - a[0] - t * ex, y - a[1] - t * ey); };
  for (const s of T.sablonai) {
    const m = T.sukurk(s.param); assert.equal(m.vaizdoTaskai.length, 4, `${s.id}: ${m.vaizdoTaskai.map((q) => q.pav)}`); assert.equal(new Set(m.vaizdoTaskai.map((q) => q.zona)).size, 4);
    for (const q of m.vaizdoTaskai) {
      const z = m.zonos.find((w) => w.id === q.zona), a = m.aukstai.find((w) => w.id === q.aukstas), k = z?.kamera; assert.ok(k && z.aukstas === q.aukstas, `${s.id}: ${q.pav} be kameros`);
      const L = Math.hypot(k.i[0] - k.is[0], k.i[1] - k.is[1]), t = [k.is[0] + (k.i[0] - k.is[0]) * 3 / L, k.is[1] + (k.i[1] - k.is[1]) * 3 / L]; assert.ok(L > 3, `${s.id}: ${q.pav} žiūri į tašką po kojomis`);
      for (const e of m.elementai) {
        if (e.rusis === 'kolona' && e.kelias) { const [p, r] = [e.kelias[0], e.kelias.at(-1)]; if (Math.min(p[2], r[2]) > a.z + 1.6 || Math.max(p[2], r[2]) < a.z + 1.6) continue; const u = (a.z + 1.6 - p[2]) / (r[2] - p[2]), c = [p[0] + (r[0] - p[0]) * u, p[1] + (r[1] - p[1]) * u]; assert.ok(nuoAtk(c, k.is, t) > 0.45, `${s.id}: ${q.pav} – kolona prieš akis`); }
        if (e.rusis === 'zmogus' && !e.kartoti && Math.abs(e.pos[2] - a.z) < 0.5) assert.ok(nuoAtk(e.pos, k.is, t) > 0.45, `${s.id}: ${q.pav} – žmogus prieš akis`);
      }
    }
  }
});

test('laikančios dalys – iš tikrų konstrukcinių medžiagų su klase: ne „balta“, ne „teracas“', () => {
  for (const [id, m] of M) for (const e of m.elementai) { if (e.sluoksnis !== 'konstrukcija' || !['perdanga', 'siena', 'kolona', 'sija', 'pamatas', 'polis'].includes(e.rusis) || (e.rusis === 'siena' && e.medz === 'kompozitas-baltas') /* parapeto apkala */) continue; const q = medziaga(e.medz); assert.ok(q.rusis === 'plienas' || (q.rusis === 'betonas' && q.klase), `${id}: ${e.rusis} iš „${e.medz}“`); }
});

test('mažas suktas bokštas (3–5 aukštai): patalpų kontūrai nekerta patys savęs', async () => {
  const { tikrinkModeli } = await import('../../branduolys/tikrink.js'), s = T.sablonai.find((q) => q.id === 'suktas-bokstas'); for (const aukstai of [3, 4, 5]) assert.deepEqual(tikrinkModeli(T.sukurk({ ...s.param, aukstai })).filter((q) => q.lygis === 'klaida').map((q) => q.tekstas), []);
});

test('žmonės greta (iki 6 m) niekada nevilki tais pačiais drabužiais, o kupolo terasose yra baldų', () => {
  for (const [id, m] of M) { const Z = m.elementai.filter((e) => e.rusis === 'zmogus' && e.meta?.vaizdui?.nr != null); for (let i = 0; i < Z.length; i++) for (let j = 0; j < i; j++) { const a = Z[i], b = Z[j]; if (a.meta.vaizdui.nr === b.meta.vaizdui.nr && Math.abs(a.pos[2] - b.pos[2]) < 1) assert.ok(Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1]) > 6, `${id}: du vienodi žmonės ties ${a.pos}`); } }
  const b = M.find(([i]) => i === 'biosfera')[1]; for (const a of b.aukstai.filter((q) => q.nr > 1)) assert.ok(b.elementai.filter((e) => e.rusis === 'baldas' && e.aukstas === a.id).reduce((s, e) => s + (e.kartoti?.length || 1), 0) >= 8, `${a.pav} tuščia`);
});
test('beveik visos patalpos prie fasado turi baldų: kolona baldą pastumia, o ne panaikina', () => {
  for (const [id, m] of M) { const B = m.elementai.filter((e) => e.rusis === 'baldas').flatMap((e) => (e.kartoti || [[0, 0, 0]]).map((q) => [e.pos[0] + q[0], e.pos[1] + q[1], Math.round((e.pos[2] + (q[2] || 0)) * 10)])), a = m.aukstai.reduce((g, q) => (q.nr > g.nr ? q : g)), Z = m.zonos.filter((z) => z.aukstas === a.id && / \d+\.\d+$/.test(z.pav)); if (Z.length < 4) continue; const su = Z.filter((z) => B.some((q) => q[2] === Math.round(a.z * 10) && viduj(q, z.kontura))).length; assert.ok(su >= Z.length * 0.7, `${id}: ${su} iš ${Z.length} viršutinio aukšto patalpų su baldais`); }
});
test('„Sluoksnių“ terasoje – lauko baldai ant medinės dangos, virš jų nėra lubų šviestuvų', () => {
  const m = M.find(([i]) => i === 'sluoksniai')[1], L = m.elementai.filter((e) => e.rusis === 'baldas' && e.meta?.lauke); assert.ok(L.length >= 4, `baldų ${L.length}`);
  for (const b of L) for (const e of m.elementai) if (e.rusis === 'sviestuvas') { const t = e.kelias?.[0] || e.pos; if (!t || t[2] < b.pos[2] || t[2] > b.pos[2] + 4) continue; assert.ok(Math.hypot(t[0] - b.pos[0], t[1] - b.pos[1]) > 1.8, `šviestuvas virš lauko baldo ties ${b.pos}`); }
});
test('kiekviena laiptinė kiekviename aukšte turi priešgaisrines duris, visos jos – sąmatoje', async () => {
  const { pakrauk } = await import('../../branduolys/pakrauk.js'), { isvesk } = await import('../../branduolys/isvesk.js'); await pakrauk();
  for (const [id, m] of M) { const ug = m.elementai.filter((e) => e.rusis === 'durys' && e.meta?.ugnis), kiek = ug.reduce((s, e) => s + (e.kartoti?.length || 1), 0), virs = m.aukstai.reduce((g, a) => (a.nr > g.nr ? a : g));
    for (const a of m.aukstai) { const L = m.zonos.filter((z) => z.aukstas === a.id && z.paskirtis === 'laiptine').length, d = ug.filter((e) => e.aukstas === a.id).length; assert.ok(d >= L, `${id} ${a.id}: laiptinių ${L}, priešgaisrinių durų ${d}`); }
    assert.ok(kiek >= 2, id); assert.ok(m.elementai.some((e) => e.rusis === 'durys' && (e.kartoti || [[0, 0, 0]]).some((q) => Math.abs(e.pos[2] + q[2] - virs.z) < 0.05)), `${id}: viršuje nėra durų`);
    const D = isvesk(m), v = []; const rek = (o) => { if (Array.isArray(o)) o.forEach(rek); else if (o && typeof o === 'object') { if (o.kodas && o.kiekis != null) v.push(o); else Object.values(o).forEach(rek); } }; rek(D.kiekiai);
    const k = (r) => v.filter((q) => r.test(q.kodas)).reduce((s, q) => s + q.kiekis, 0); assert.equal(k(/^DUR-GAI$/), kiek, `${id}: DUR-GAI`);
    const lf = m.branduoliai.reduce((s, b) => s + b.liftai, 0); assert.equal(k(/^LIF-(KEL|GRE)$/), lf, `${id}: liftai sąmatoje`); assert.equal(D.inzinerija.rodikliai.liftai, lf, `${id}: liftai inžinerijoje`); }
});
