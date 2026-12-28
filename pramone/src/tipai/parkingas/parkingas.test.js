import test from 'node:test';
import assert from 'node:assert/strict';
import T from './index.js';
import { surink, pasiekiamumas } from './tikrink.js';
import { maisa } from '../../bendra/masinos.js';
import { plotas } from '../hangaras/statyklis.js';
import { skaiciuok as skaiciuokKonstr } from '../../statybininkas/index.js';

export const atsitiktinis = (i) => { const p = {}; T.parametrai.forEach((a, j) => { const r = maisa(i * 97 + 13, j + 100); p[a.id] = a.rusis === 'skaicius' ? Math.round((a.min + r * (a.max - a.min)) / a.zingsnis) * a.zingsnis : a.rusis === 'jungiklis' ? r < 0.5 : a.pasirinkimai[Math.floor(r * a.pasirinkimai.length)].v; }); return p; };
const skaiciai = (o, k = '') => { if (typeof o === 'number') { if (!Number.isFinite(o)) throw new Error('NaN/Infinity: ' + k); } else if (Array.isArray(o)) o.forEach((v, i) => skaiciai(v, `${k}[${i}]`)); else if (o && typeof o === 'object') for (const [a, v] of Object.entries(o)) skaiciai(v, k + '.' + a); };
const kodai = (m) => T.tikrink(m).filter((q) => q.lygis === 'klaida').map((q) => q.kodas);
const kopija = (p) => { const m = T.sukurk(p); m.elementai = structuredClone(m.elementai); return m; };
export function patikrink(p, vardas) {
  const m = T.sukurk(p), sako = (t) => `${vardas}: ${t}\n${JSON.stringify(p)}`; skaiciai({ e: m.elementai, z: m.zonos, a: m.aukstai }, vardas);
  const kl = T.tikrink(m).filter((q) => q.lygis === 'klaida'); assert.equal(kl.length, 0, sako(kl.map((q) => q.tekstas).join(' | ')));
  assert.equal(new Set(m.elementai.map((e) => e.id)).size, m.elementai.length, sako('pasikartojantys id'));
  for (const e of m.elementai) if (e.dydis) assert.ok(e.dydis.every((v) => v > 0), sako(`${e.id} dydis ${e.dydis}`));
  for (const z of m.zonos) assert.ok(plotas(z.kontura) > 0.8, sako('per maža zona ' + z.pav));
  // kiekviena nurodyta vieta tikrai nupiešta
  assert.equal(m.elementai.filter((e) => e.rusis === 'vieta').reduce((s, e) => s + (e.kartoti?.length ?? 1), 0), m.isvestis.vietu, sako('vietų skaičius'));
  return m;
}
test('šablonai: be klaidų, be pataisymų, tikrai skirtingi', () => {
  assert.ok(T.sablonai.length >= 6); const zyme = new Set();
  for (const s of T.sablonai) { const m = patikrink(s.param, s.id); assert.deepEqual(m.pataisyta, [], s.id); zyme.add([m.param.rampa, m.param.antzeminiai, m.param.pozeminiai, m.param.fasadas, m.param.karkasas, m.param.virsus, m.param.forma].join()); }
  assert.equal(zyme.size, T.sablonai.length);
});
test('tas pats įėjimas – tas pats modelis', () => { const p = T.sablonai[0].param; assert.equal(JSON.stringify(T.sukurk(p)), JSON.stringify(T.sukurk({ ...p }))); });
test('300 atsitiktinių derinių be klaidų', () => { let t = 0; for (let i = 0; i < 300; i++) { const p = atsitiktinis(i), a = performance.now(); T.sukurk(p); t = Math.max(t, performance.now() - a); patikrink(p, '#' + i); } console.log('ilgiausias kūrimas', t.toFixed(0), 'ms'); });
test('blogi įėjimai nemeta klaidos', () => { for (const p of [undefined, {}, { ilgis: NaN, antzeminiai: 'abc' }, { ilgis: 1e9, moduliai: -5, antzeminiai: 0, pozeminiai: 0, rampa: 'x', fasadas: null }]) patikrink(p, 'blogas'); });
test('patikra pastebi užtvertą rampą', () => { const m = kopija(T.sablonai[0].param); assert.equal(pasiekiamumas(m).ne.length, 0); const a = m.aukstai.find((q) => q.nr === 2), xs = a.kontura.map((q) => q[0]), ys = a.kontura.map((q) => q[1]); m.elementai.push({ id: 'uztvara', rusis: 'siena', aukstas: a.id, sluoksnis: 'konstrukcija', pos: [Math.min(...xs) + 16, (Math.min(...ys) + Math.max(...ys)) / 2, a.z], dydis: [0.3, Math.max(...ys) - Math.min(...ys), 2.5], medz: 'gelzbetonis-C30' }); assert.ok(kodai(m).includes('P-PASIEKIAMUMAS')); });
test('patikra pastebi koloną vietoje, žemą lubą ir stačią rampą', () => {
  const m = kopija(T.sablonai[0].param), v = surink(m)[1].vietos[5], a = m.aukstai[1]; m.elementai.push({ id: 'k-bloga', rusis: 'kolona', aukstas: a.id, sluoksnis: 'konstrukcija', pos: [(v.x0 + v.x1) / 2, (v.y0 + v.y1) / 2, a.z], dydis: [0.4, 0.4, 2.5], medz: 'gelzbetonis-C30' }); assert.ok(kodai(m).some((k) => /KOLON/.test(k)), kodai(m).join());
  const r = kopija(T.sablonai[0].param); r.isvestis = { ...r.isvestis, rampos: r.isvestis.rampos.map((q) => ({ ...q, nuolydis: 25 })) }; assert.ok(kodai(r).some((k) => /RAMP|NUOLYD/.test(k)), kodai(r).join());
});

test('monolitinė perdanga neperkraunama jokiam vietų ir juostos pločiui', async () => {
  const { skaiciuok } = await import('../../statybininkas/index.js');
  for (const vietosPlotis of [2.5, 2.65, 2.8]) for (const [pravaziavimas, vietosIlgis] of [[6, 5.5], [6.25, 5.5], [6.75, 5.25], [7.25, 5.5]]) {
    const m = T.sukurk({ antzeminiai: 3, moduliai: 2, ilgis: 60, karkasas: 'plokste', rampa: 'sraigtas', virsus: 'saule', plokstesStoris: 300, vietosPlotis, pravaziavimas, vietosIlgis });
    for (const e of skaiciuok(m).konstrukcija.elementai) assert.ok(!(e.isnaudojimas > 1.005), `${e.pav}: ${Math.round(e.isnaudojimas * 100)} % (${vietosPlotis} / ${pravaziavimas} / ${vietosIlgis})`);
  }
});

test('norimas vietų skaičius parenka matmenis arba pasako, kodėl netelpa', () => {
  for (const s of T.sablonai) for (const n of [100, 300, 800]) {
    const m = T.sukurk({ ...s.param, pagalVietas: true, norimaVietu: n }), v = m.isvestis.vietu, p = m.pataisyta.find((q) => q.param === 'norimaVietu');
    assert.ok(Math.abs(v - n) <= n * 0.1 || (p && p.tapo === v && p.kodel), `${s.id}: norėta ${n}, išėjo ${v}`);
    assert.equal(m.param.norimaVietu, n); assert.equal(T.tikrink(m).filter((q) => q.lygis === 'klaida').length, 0, `${s.id} ${n}`);
  }
});
test('patalpų plotas ne didesnis už bendrą', async () => {
  const { plotai } = await import('../../branduolys/isvesk.js');
  for (const p of [...T.sablonai.map((s) => s.param), ...Array.from({ length: 60 }, (_, i) => atsitiktinis(i + 900))]) { const m = T.sukurk(p), P = plotai(m); assert.ok(P.naudingas <= P.bendras + 1, `${Math.round(P.naudingas)} > ${Math.round(P.bendras)} ${JSON.stringify(m.param)}`); }
});

test('kraštinis ilgis ar modulių skaičius neperkrauna pamatų ir TT plokščių', () => {
  const S = (id) => T.sablonai.find((s) => s.id === id).param;
  for (const [id, P] of [['miesto', { moduliai: 5 }], ['miesto', { ilgis: 150 }], ['prekybos', { moduliai: 5 }], ['prekybos', { ilgis: 150 }], ['persedimo', { ilgis: 150 }], ['persedimo', { ilgis: 150, gruntas: 180 }], ['miesto', { antzeminiai: 3, ilgis: 147, moduliai: 5, aukstis: 3.25, rampa: 'pusaukstis', nuolydis: 10, vietosPlotis: 2.8, vietosIlgis: 5.2, pravaziavimas: 7.25, karkasas: 'plokste' }]]) {
    const blogi = skaiciuokKonstr(T.sukurk({ ...S(id), ...P })).konstrukcija.elementai.filter((e) => e.isnaudojimas > 1);
    assert.deepEqual(blogi.map((e) => e.pav), [], `${id} ${JSON.stringify(P)}`);
  }
});
