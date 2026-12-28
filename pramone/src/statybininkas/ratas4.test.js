// 4 ratas: apvalūs poliai, apdailos briaunos ne laikančios, stovai aukštame pastate, pirties sijos neša savo plokštę
import test from 'node:test'; import assert from 'node:assert/strict';
import { pakrauk } from '../branduolys/pakrauk.js'; import * as R from '../tipai/registras.js'; import { skaiciuok } from './skaiciuok.js'; import { matuok } from './matas.js'; import { laikantis } from './vaidmuo.js'; import { elementuCsv } from '../dokumentai/csv.js'; import { liftuSuvestine } from './liftai.js';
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
  const r = skaiciuok(model('pirtis', 'ezero-pirtis')); assert.ok(r.radiniai.some((q) => q.kodas === 'gegnes-prielaida')); assert.match(r.kiekiai.find((q) => q.kodas === 'MED-KLI').prielaida, /gegnių/);
});
test('atviras parkingo stogas su vietomis – važiuojama danga, ne šiltintas stogas', () => {
  const r = skaiciuok(model('parkingas', 'miesto')); assert.ok(kiek(r, 'STO-PAR') > 0); assert.equal(kiek(r, 'STO-PLO'), 0);
});
test('liftai: „Vartų“ bokštai greta turi 17 sustojimų virš žemės, ne 30', () => {
  const m = model('ateitis', 'vartai'), r = skaiciuok(m), n = r.inzinerija.rodikliai.liftai, L = liftuSuvestine({ ...m, skaiciavimai: {} }, r.ap, n); assert.match(L.grupes.at(-1).pav, /–17 a\./);
  // tipas pateikia tikras grupes: viršutinis sustojimas – viršutinis pastato aukštas, ne abiejų bokštų aukštų suma
  const T = liftuSuvestine(m, r.ap, n), virs = Math.max(...m.aukstai.map((a) => a.nr)); assert.equal(T.saltinis, 'modelis'); assert.equal(virs, 18); assert.equal(Math.max(...m.skaiciavimai.liftai.map((g) => g.iki)), virs); assert.ok(T.grupes.every((g) => g.stoteles <= virs));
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
