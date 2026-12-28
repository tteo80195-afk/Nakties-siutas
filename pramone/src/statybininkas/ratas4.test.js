// 4 ratas: apvalūs poliai, apdailos briaunos ne laikančios, stovai aukštame pastate, pirties sijos neša savo plokštę
import test from 'node:test'; import assert from 'node:assert/strict';
import { pakrauk } from '../branduolys/pakrauk.js'; import * as R from '../tipai/registras.js'; import { skaiciuok } from './skaiciuok.js'; import { matuok } from './matas.js'; import { laikantis } from './vaidmuo.js'; import { elementuCsv } from '../dokumentai/csv.js'; import { branduolioStandumas, sujungimoDaugiklis } from './sarysai.js'; import { liftuSuvestine } from './liftai.js';
const { kategorija } = await import('./paskirtys.js');
const { durys } = await import('./vaidmuo.js');
await pakrauk();
const model = (tipas, id, kita = {}) => { const t = R.tipas(tipas), s = t.sablonai.find((q) => q.id === id); return t.sukurk({ ...Object.fromEntries(t.parametrai.map((q) => [q.id, q.numatyta])), ...(s?.param || {}), ...kita }); };
const kiek = (r, k) => r.kiekiai.filter((q) => q.kodas === k).reduce((s, q) => s + q.kiekis, 0);
test('polis be profilio – skritulys, ne kvadratas; su profiliu antrą kartą nemažinamas', () => {
  const P = { rusis: 'polis', medz: 'gelzbetonis-C30', pos: [0, 0, -20], dydis: [1.2, 1.2, 32], kartoti: [[0, 0, 0], [5, 0, 0]] }, V = 2 * Math.PI * 0.36 * 32;
  assert.ok(Math.abs(matuok(P).V - V) < 1e-6); assert.ok(Math.abs(matuok({ ...P, profilis: 'R1200' }).V - V) < V * 0.002); assert.ok(Math.abs(matuok({ ...P, rusis: 'kolona' }).V - 2 * 1.44 * 32) < 1e-6);
  const m = model('bokstas', 'miesto-biurai'), r = skaiciuok(m), tik = m.elementai.filter((e) => e.rusis === 'polis').reduce((s, e) => s + Math.PI / 4 * e.dydis[0] ** 2 * e.dydis[2] * (e.kartoti?.length || 1), 0); assert.ok(Math.abs(kiek(r, 'POL-GRE') - tik) < 1, `${kiek(r, 'POL-GRE')} ir ${tik}`);
  const c = elementuCsv(m, 'x'); assert.match(c, /polis;Ø1200/i);
});
test('karūnos briaunos iš aliuminio – ne laikančios kolonos ir žiniaraštyje jų nėra', () => {
  const m = model('bokstas', 'miesto-biurai'), al = m.elementai.filter((e) => e.rusis === 'kolona' && /aliumin/.test(e.medz)); assert.ok(al.every((e) => !laikantis(e))); assert.doesNotMatch(elementuCsv(m, 'x'), /kolona;[^\n]*aliuminis/);
  assert.equal(laikantis({ rusis: 'kolona', medz: 'aliuminis-baltas', pos: [0, 0, 0], dydis: [0.35, 0.35, 4] }), false);
});
test('vandentiekis: biurų bokšte stovai per visus aukštus, name jie butų įkainyje', () => {
  const b = skaiciuok(model('bokstas', 'miesto-biurai')), d = skaiciuok(model('daugiabutis', 'l-namas')); assert.ok(kiek(b, 'VAN-MAG') > b.ap.bendras * 0.5); assert.equal(kiek(d, 'VAN-MAG'), 0);
});
test('elektra: instaliuota galia apima visus imtuvus, skaičiuojamoji visada mažesnė', () => {
  for (const [t, id] of [['bokstas', 'miesto-biurai'], ['pirtis', 'ezero-pirtis'], ['parkingas', 'miesto'], ['hangaras', 'logistika']]) { const E = skaiciuok(model(t, id)).inzinerija.elektra.eilutes, g = (k) => E.find((e) => e.kodas === k).reiksme; assert.ok(g('skaiciuojamoji-galia') < g('instaliuota-galia'), id); assert.ok(g('instaliuota-galia') >= g('patalpu-galia'), id); }
});
test('pirtis: ribinės salės be perkrovų, nes sija neša savo stogo plokštę', () => {
  for (const kita of [{ lankytojai: 400 }, { rusiskos: 3 }, { hamamai: 2 }, { plaukimo: 12 }, { plaukimo: 25 }]) { const K = skaiciuok(model('pirtis', null, kita)).konstrukcija, bl = K.elementai.filter((e) => e.isnaudojimas > 1.0001); assert.equal(bl.length, 0, JSON.stringify(kita) + ' ' + bl.map((e) => `${e.pav} ${e.isnaudojimas}`).join('; ')); }
});
test('pakreipto stogo gegnės pirtyje įkainotos ir pažymėtos prielaida', () => {
  const m = model('pirtis', 'ezero-pirtis'), medis = (r) => kiek(r, 'MED-KLI'), yra = (e) => /gegn|ilgin/.test(`${e.id} ${e.meta?.dalis || ''}`); const be = { ...m, elementai: m.elementai.filter((e) => !yra(e)) }, r = skaiciuok(be); assert.ok(r.radiniai.some((q) => q.kodas === 'gegnes-prielaida'));
  // tikros gegnės modelyje – prielaida nebepridedama, mediena neskaičiuojama du kartus
  const su = skaiciuok({ ...be, elementai: [...be.elementai, { id: 'gegne-t', rusis: 'sija', aukstas: 'a1', sluoksnis: 'konstrukcija', kelias: [[0, 0, 4], [0, 4, 4]], dydis: [0.1, 0.3, 0.3], profilis: '100x300', medz: 'klijuota-mediena', meta: { dalis: 'gegnes' } }] }); assert.ok(!su.radiniai.some((q) => q.kodas === 'gegnes-prielaida')); assert.ok(medis(su) < medis(r), `${medis(su)} < ${medis(r)}`); assert.match(r.kiekiai.find((q) => q.kodas === 'MED-KLI').prielaida, /gegnių/);
});
test('atviras parkingo stogas su vietomis – važiuojama danga, ne šiltintas stogas', () => {
  const r = skaiciuok(model('parkingas', 'miesto')); assert.ok(kiek(r, 'STO-PAR') > 0); assert.equal(kiek(r, 'STO-PLO'), 0);
});
test('liftai: „Vartų“ bokštai greta aptarnauja 2–18 a. (18 stotelių), ne 30 – ir iš tipo grupių, ir skaičiuojant čia', () => {
  const m = model('ateitis', 'vartai'); for (const M of [m, { ...m, skaiciavimai: null }]) { const r = skaiciuok(M), g = liftuSuvestine(M, r.ap, r.inzinerija.rodikliai.liftai).grupes.at(-1); assert.match(g.pav, /–18 a\./); assert.equal(g.stoteles, 18); }
});
test('branduolio standumas nepriklauso nuo to, ar vestibiulio vidurys aukščiau durų sąramų', () => {
  const s = (h) => skaiciuok(model('bokstas', null, { vestibiulioH: h })).konstrukcija.elementai.filter((e) => e.vieta === 'branduolys').map((e) => [e.pav, e.isnaudojimas]).sort(), a = s(4.5), b = s(5); assert.equal(a.length, 4); a.forEach(([p, u], i) => { assert.equal(p, b[i][0]); assert.ok(Math.abs(u / b[i][1] - 1) < 0.05, `${p}: ${u} ir ${b[i][1]}`); });
});
test('sujungtos sienos: be sąramų – atskiros, standžios sąramos – artėja prie vientiso', () => {
  assert.equal(sujungimoDaugiklis(1.2, 0), 1); assert.ok(Math.abs(sujungimoDaugiklis(1.2, 1000) - (1 - 1 / 1.2)) < 1e-4); assert.ok(sujungimoDaugiklis(1.2, 0.2) > 0.98);
  const w = (x) => ({ P1: [x, 0], P2: [x + 4, 0], L: 4, t: 0.3 }), S = [w(0), w(5.5)], L = (d) => [{ P1: [4, 0], P2: [5.5, 0], L: 1.5, t: 0.3, d }];
  const mz = branduolioStandumas(S, L(0.2), 3.5, 60), dd = branduolioStandumas(S, L(1.6), 3.5, 60), r2 = 2 * 0.3 * 64 / 12, vi = r2 + 2 * 1.2 * 2.75 ** 2; assert.ok(Math.abs(mz.atskiru[0] - r2) < 1e-9 && Math.abs(mz.vientiso[0] - vi) < 1e-9); assert.ok(mz.I[0] > r2 && mz.I[0] < dd.I[0] && dd.I[0] < vi);
});
test('žolė sklype – veja, o nupieštos aikštelės antrą kartą 45 % nepridedamos', () => {
  const m = model('parkingas', 'po-parku'), r = skaiciuok(m), zole = m.elementai.filter((e) => e.rusis === 'danga' && /zole/.test(e.medz)), kiet = m.elementai.filter((e) => e.rusis === 'danga' && !/zole/.test(e.medz)).reduce((s, e) => s + matuok(e).A, 0); assert.ok(zole.length); assert.ok(Math.abs(kiek(r, 'APL-DAN') - kiet) < 1, `${kiek(r, 'APL-DAN')} ir ${kiet}`);
  for (const [t, id] of [['parkingas', 'po-parku'], ['hangaras', 'miesto-sandelis'], ['bokstas', 'miesto-biurai'], ['pirtis', 'termos']]) { const q = skaiciuok(model(t, id)); assert.ok(kiek(q, 'APL-DAN') + kiek(q, 'APL-VEJ') <= q.ap.sklypas * 1.0001, `${id}: dangos ${kiek(q, 'APL-DAN') + kiek(q, 'APL-VEJ')} > sklypas ${q.ap.sklypas}`); }
});
test('rūsys po dalimi pastato: grindys ant grunto rūsio sienų neapkrauna, pastato svoris nepadidėja', () => {
  const be = skaiciuok(model('pirtis', null, { rusys: false })).konstrukcija.kelias, su = skaiciuok(model('pirtis', null, { rusys: true })), k = su.konstrukcija.kelias; assert.ok(su.ap.nPoz === 1);
  const rus = su.ap.aukstai.find((a) => a.pozeminis).Sb; assert.ok(k.svoris - be.svoris < rus * 40, `${be.svoris} → ${k.svoris}, rūsys ${rus} m²`); assert.ok(k.svoris >= be.svoris * 0.98);
  assert.ok(su.konstrukcija.elementai.filter((e) => e.rusis === 'pamatas').every((e) => e.isnaudojimas <= 1.0001));
});
test('salės stogas šalia antro aukšto neša sniegą: naudojimo apkrova ne mažesnė už visų stogų sniegą ir antro aukšto grindis', () => {
  const r = skaiciuok(model('pirtis', 'viesbucio-spa')), k = r.konstrukcija.kelias; assert.ok(k.naudojimo > r.ap.stogas * 1.28 * 0.97 + (r.ap.aukstai.find((a) => a.nr === 2)?.S || 0) * 1.5, `${k.naudojimo}`);
});
test('palyginimas: aukštybiniams bent 3 patikrinti objektai, požeminis parkingas nelyginamas su antžeminiu', () => {
  const b = skaiciuok(model('bokstas', 'miesto-biurai')).kaina.etalonas; assert.ok(b.eilutes.filter((e) => e.ribose).length >= 3); assert.doesNotMatch(b.isvada, /tik vienas/);
  const p = skaiciuok(model('parkingas', 'po-parku')).kaina.etalonas; assert.equal(p.tipas, 'pozeminis'); assert.ok(p.eilutes.filter((e) => e.ribose).every((e) => /požem/.test(e.pav)));
  for (const e of [...b.eilutes, ...p.eilutes]) assert.match(e.url, /^https?:/);
});
test('sąmatos PDF: kiekviena eilutė vieną kartą, pamato storis žiniaraštyje', async () => {
  const { samatosCsv } = await import('../dokumentai/csv.js'); for (const [t, id] of [['bokstas', 'miesto-biurai'], ['parkingas', 'miesto'], ['pirtis', 'termos']]) { const m = model(t, id), r = skaiciuok(m), c = samatosCsv(r.kaina, 'x').split('\n'); const n = c.filter((l) => /;BAL;/.test(l)).length; assert.equal(n, r.kaina.eilutes.filter((q) => q.kodas === 'BAL').length, id); }
  assert.match(elementuCsv(model('bokstas', 'miesto-biurai'), 'x'), /pamatas;\d+×\d+, h = \d+/);
});
test('planų antraštėse aukštai nesikartoja, padai suglausti ir nė vienas perkrautas nepaslėptas', async () => {
  const { planuGrupes } = await import('../dokumentai/rinkinys.js'); const v = planuGrupes(skaiciuok(model('ateitis', 'vartai')).ap).map((q) => q.pav);
  for (const p of v) { const n = (p.split('aukšt')[0].match(/\d+/g) || []); assert.equal(new Set(n).size, n.length, p); }
  const k = skaiciuok(model('pirtis', 'termos')).konstrukcija, p = k.elementai.filter((e) => e.rusis === 'pamatas'); assert.ok(p.length <= 8, String(p.length)); assert.ok(p.some((e) => /^Kiti pamatai/.test(e.pav)));
  const di = Math.max(...p.map((e) => e.isnaudojimas)); assert.equal(p[0].isnaudojimas, di);
});

/* Brėžiniai: ko plane ir fasade negali trūkti. */
const { planoLapas, fasadoLapas } = await import('../dokumentai/breziniai.js');
const kopija = (l) => { const o = []; l.piesk(new Proxy({}, { get: (_, k) => (k === 'iskirpk' ? (x, y, w, h, fn) => fn() : k === 'kelias' ? (p, q) => o.push([p, q]) : () => 0) })); return o; };
const modelis = (tipas, id) => { const t = R.tipas(tipas), s = t.sablonai.find((q) => q.id === id); return t.sukurk({ ...Object.fromEntries(t.parametrai.map((q) => [q.id, q.numatyta])), ...s.param }); };
test('parkingo plane nubraižyta tiek vietų, kiek parašyta', () => { for (const id of ['po-parku', 'miesto', 'ikrovimo']) { const m = modelis('parkingas', id), S = skaiciuok(m); for (const a of S.ap.aukstai) { const n = a.zonos.reduce((s, z) => s + (+/(\d+) viet/.exec(z.pav)?.[1] || 0), 0); if (!n) continue; const k = kopija(planoLapas(m, S.ap, a)).filter(([, q]) => q.spalva === '#66727a').length; assert.equal(k, n, `${id} ${a.id}`); } } });
test('angaro fasaduose langų ir vartų neuždažo siena', () => { const m = modelis('hangaras', 'gamykla'), S = skaiciuok(m), rb = (p) => [0, 1].flatMap((j) => [Math.min(...p.map((q) => q[j])), Math.max(...p.map((q) => q[j]))]); const matomi = (kr, spalva) => { const K = kopija(fasadoLapas(m, S.ap, kr)); return K.filter(([p, q], i) => { if (q.pild !== spalva) return false; const a = rb(p); return a[1] - a[0] > 3 && !K.slice(i + 1).some(([p2, q2]) => { const b = rb(p2); return q2.pild === '#c9d0d4' && b[0] <= a[0] && b[1] >= a[1] && b[2] <= a[2] && b[3] >= a[3]; }); }).length; };
  assert.deepEqual([0, 1].map((k) => matomi(k, '#b7c0c6')), [2, 2], 'vartai'); for (const k of [0, 1, 2, 3]) assert.ok(matomi(k, '#a9c9d6') >= 1, `langai, fasadas ${k}`); });
test('laiptinėje plane matomi laiptai ir viršutiniame aukšte', () => { for (const [t, id] of [['pirtis', 'termos'], ['daugiabutis', 'l-namas'], ['hangaras', 'gamykla']]) { const m = modelis(t, id), S = skaiciuok(m), a = S.ap.aukstai[S.ap.aukstai.length - 1]; assert.ok(a.zonos.some((z) => z.k === 'laiptine'), id); const laiptai = kopija(planoLapas(m, S.ap, a)).filter(([p, q]) => p.length === 4 && q.pild === '#ffffff' && q.storis === 0.13).length; assert.ok(laiptai >= 1, `${id}: laiptų nėra`); } });
test('sandėliukas – ne sanitarinė patalpa', () => { for (const [p, k] of [['sandeliukas', 'sandeliukai'], ['sandėliukas', 'sandeliukai'], ['sandelis', 'sandelis'], ['sanitarinis', 'sanitarine'], ['san-mazgas', 'sanitarine'], ['wc-zn', 'sanitarine'], ['dusai', 'sanitarine'], ['vonia', 'sanitarine']]) assert.equal(kategorija(p), k, p);
  const S = skaiciuok(modelis('daugiabutis', 'kvartalas-kiemas')), n = S.ap.aukstai.flatMap((a) => a.zonos).filter((z) => /sandėliukas/i.test(z.pav)); assert.ok(n.length > 200); assert.ok(n.every((z) => z.k === 'sandeliukai')); });
test('žemo priestato patalpos: aukštis iki savo lubų, ne iki angaro stogo', () => { for (const id of ['lektuvu', 'gamykla', 'arka-mediena', 'miesto-sandelis']) { const S = skaiciuok(modelis('hangaras', id)), b = S.ap.zonos.filter((z) => ['biuras', 'koridorius', 'sanitarine'].includes(z.k)); assert.ok(b.length > 3, id); for (const z of b) assert.ok(z.h > 2.2 && z.h < 4.5, `${id} ${z.pav} ${z.h}`); const sale = S.ap.zonos.find((z) => ['hangaras', 'gamyba', 'sportas', 'sandelis'].includes(z.k)); assert.ok(sale.h > 6, `${id} salė ${sale.h}`); } });
test('durys: lifto durys – stotelės kainoje, kabinetų ir priešgaisrinės – ne lauko', () => {
  const d = (e) => durys({ rusis: 'durys', ...e }); assert.equal(d({ sluoksnis: 'iranga', meta: { liftas: true } }), null); assert.equal(d({ sluoksnis: 'vidus', modelis: 'lifto-durys' }), null); assert.equal(d({ sluoksnis: 'iranga', meta: { patalpa: true } }), 'DUR-VID'); assert.equal(d({ sluoksnis: 'iranga', meta: { evakuacija: true, ugnis: true } }), 'DUR-GAI'); assert.equal(d({ sluoksnis: 'vidus', meta: { gaisr: true, evakuacine: true } }), 'DUR-GAI');
  assert.equal(d({ sluoksnis: 'iranga', meta: { iejimas: true } }), 'DUR-LAU'); assert.equal(d({ sluoksnis: 'vidus', modelis: 'durys-lauko' }), 'DUR-LAU'); assert.equal(d({ sluoksnis: 'konstrukcija', meta: { tipas: 'terasa', a: 'sale', b: 'kiemas' } }), 'DUR-LAU'); assert.equal(d({ sluoksnis: 'iranga', modelis: 'evakuacines-durys', meta: { evakuacine: true } }), 'DUR-LAU'); assert.equal(d({ sluoksnis: 'vidus', modelis: 'vidaus-durys' }), 'DUR-VID');
  for (const s of R.tipas('ateitis').sablonai) { const r = skaiciuok(modelis('ateitis', s.id)); assert.ok(kiek(r, 'DUR-LAU') < 40, `${s.id}: ${kiek(r, 'DUR-LAU')} lauko durų`); }
});
test('balkonų turėklai – ne stiklinės ir ne gipso kartono pertvaros', () => { for (const [t, id] of [['daugiabutis', 'l-namas'], ['bokstas', 'butu-bokstas']]) { const m = modelis(t, id), S = skaiciuok(m), el = new Map(m.elementai.map((e) => [e.id, e])); assert.ok(kiek(S, 'FAS-TUR') > 50, id); for (const q of S.kiekiai.filter((x) => /^PER-(STI|GKP)/.test(x.kodas))) for (const i of q.is || []) assert.ok(!/turekl/i.test(el.get(i)?.modelis || ''), `${id} ${i}`); } });
