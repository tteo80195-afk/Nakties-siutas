import test from 'node:test';
import assert from 'node:assert/strict';
import T from './index.js';
import { evakuacija } from './tikrink.js';
import { plotas, viduje } from './statyklis.js';
import { maisa } from '../../bendra/masinos.js';
import { skaiciuok as skaiciuokKonstr } from '../../statybininkas/index.js';

const atsitiktinis = (i) => { const p = {}; T.parametrai.forEach((a, j) => { const r = maisa(i * 97 + 13, j + 100); p[a.id] = a.rusis === 'skaicius' ? Math.round((a.min + r * (a.max - a.min)) / a.zingsnis) * a.zingsnis : a.rusis === 'jungiklis' ? r < 0.5 : a.pasirinkimai[Math.floor(r * a.pasirinkimai.length)].v; }); return p; };
const skaiciai = (o, kelias = '') => { if (typeof o === 'number') { if (!Number.isFinite(o)) throw new Error('NaN/Infinity: ' + kelias); } else if (Array.isArray(o)) o.forEach((v, i) => skaiciai(v, kelias + '[' + i + ']')); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) skaiciai(v, kelias + '.' + k); };
/** Dviejų iškilų kontūrų bendras plotas (Sutherland–Hodgman). */
export function sankirta(a, b) { const s = (k) => { let q = 0; k.forEach((p, i) => { const n = k[(i + 1) % k.length]; q += p[0] * n[1] - n[0] * p[1]; }); return q; }; if (s(b) < 0) b = [...b].reverse(); let r = a; for (let i = 0; i < b.length && r.length; i++) { const p = b[i], q = b[(i + 1) % b.length], d = (v) => (q[0] - p[0]) * (v[1] - p[1]) - (q[1] - p[1]) * (v[0] - p[0]), n = []; r.forEach((v, j) => { const w = r[(j + 1) % r.length], x = d(v), y = d(w); if (x >= 0) n.push(v); if ((x > 0 && y < 0) || (x < 0 && y > 0)) { const t = x / (x - y); n.push([v[0] + (w[0] - v[0]) * t, v[1] + (w[1] - v[1]) * t]); } }); r = n; } return r.length > 2 ? plotas(r) : 0; }
function patikrink(p, vardas) {
  const m = T.sukurk(p), r = T.tikrink(m), sako = (t) => `${vardas}: ${t}\n${JSON.stringify(p)}`;
  skaiciai({ e: m.elementai, z: m.zonos, a: m.aukstai, i: { ...m.isvestis } }, vardas);
  const kl = r.filter((q) => q.lygis === 'klaida'); assert.equal(kl.length, 0, sako(kl.map((q) => q.tekstas).join(' | ')));
  assert.equal(new Set(m.elementai.map((e) => e.id)).size, m.elementai.length, sako('pasikartojantys id'));
  for (const e of m.elementai) if (e.dydis) assert.ok(e.dydis.every((v) => v > 0), sako(`${e.id} dydis ${e.dydis}`));
  for (let i = 0; i < m.zonos.length; i++) { assert.ok(plotas(m.zonos[i].kontura) > 0.8, sako('per maža patalpa ' + m.zonos[i].pav)); for (let j = i + 1; j < m.zonos.length; j++) if (m.zonos[i].aukstas === m.zonos[j].aukstas) { const s = sankirta(m.zonos[i].kontura, m.zonos[j].kontura); assert.ok(s < 0.05, sako(`persidengia ${m.zonos[i].pav} ir ${m.zonos[j].pav}: ${s.toFixed(2)}`)); } }
  // vartai, durys ir dokai vienoje sienoje nepersidengia
  const an = m.elementai.filter((e) => ['vartai', 'durys', 'langas'].includes(e.rusis) && e.sluoksnis === 'iranga' && /^siena/.test(e.prie || '')).flatMap((e) => (e.kartoti || [[0, 0, 0]]).map((k) => ({ s: e.prie, u: /[RV]$/.test(e.prie) ? e.pos[1] + k[1] : e.pos[0] + k[0], l: e.dydis[0], z0: e.pos[2] + k[2], z1: e.pos[2] + k[2] + e.dydis[2], id: e.id })));
  for (let i = 0; i < an.length; i++) for (let j = i + 1; j < an.length; j++) if (an[i].s === an[j].s && an[i].z1 > an[j].z0 + 0.01 && an[j].z1 > an[i].z0 + 0.01) assert.ok(Math.abs(an[i].u - an[j].u) >= (an[i].l + an[j].l) / 2 - 0.01, sako(`angos kertasi ${an[i].id} ${an[j].id}`));
  assert.ok(m.isvestis.isejimai.length >= 2, sako('išėjimai'));
  return m;
}
test('šablonai: be klaidų, be pataisymų, tikrai skirtingi', () => {
  assert.ok(T.sablonai.length >= 6); const zyme = new Set();
  for (const s of T.sablonai) { const m = patikrink(s.param, s.id); assert.deepEqual(m.pataisyta, [], s.id); zyme.add([m.param.karkasas, m.param.medziaga, m.param.santvara, m.param.navos, m.param.paskirtis, m.param.vartai].join()); }
  assert.equal(zyme.size, T.sablonai.length);
});
test('tas pats įėjimas – tas pats modelis', () => { const p = T.sablonai[0].param; assert.equal(JSON.stringify(T.sukurk(p)), JSON.stringify(T.sukurk({ ...p }))); });
test('300 atsitiktinių derinių be klaidų', () => { let t = 0; for (let i = 0; i < 300; i++) { const a = performance.now(); patikrink(atsitiktinis(i), '#' + i); t = Math.max(t, performance.now() - a); } console.log('lėčiausias su patikra', t.toFixed(0), 'ms'); });
test('blogi įėjimai nemeta klaidos', () => { for (const p of [undefined, {}, { tarpatramis: NaN, ilgis: 'abc' }, { tarpatramis: 1e9, navos: -5, kranas: 20, vartai: 'x' }]) patikrink(p, 'blogas'); });
test('patikra pastebi užtvertą salę', () => { const m = T.sukurk(T.sablonai[0].param), V = m.isvestis.vidus; assert.ok(evakuacija(m).uzdaryta < 1.5); m.isvestis.kliutys = [{ x0: V.x0, x1: V.x1, y0: -8, y1: -6 }, { x0: V.x0, x1: V.x1, y0: 6, y1: 8 }]; m.isvestis.isejimai = m.isvestis.isejimai.filter((e) => Math.abs(e.t[1]) > 10); assert.ok(evakuacija(m).uzdaryta > 100); assert.ok(T.tikrink(m).some((r) => r.kodas === 'H-UZDARYTA' && r.lygis === 'klaida')); });
void viduje;

test('paskirties keitimas: angare nelieka krovimo dokų, atsiranda lėktuvų vartai', () => {
  for (const s of T.sablonai) for (const pask of ['angaras', 'servisas', 'sportas', 'ukis']) {
    const m = T.sukurk({ ...s.param, paskirtis: pask }); assert.equal(m.param.dokai, 0, `${s.id} → ${pask}`);
    if (pask === 'angaras') { assert.equal(m.param.vartai, 'lektuvu', s.id); assert.ok(m.param.vartuPlotis >= 10, `${s.id}: vartai ${m.param.vartuPlotis} m`); }
    assert.equal(T.tikrink(m).filter((q) => q.lygis === 'klaida').length, 0, `${s.id} → ${pask}`);
  }
});

test('„Viduje“ žiūrėjimo taškas – salėje ir ne kliūtyje', () => {
  let n = 0; const blogi = [];
  const tirk = (param, pav) => { const m = T.sukurk(param); for (const z of m.zonos) { if (!z.kamera) continue; n++; const [x, y] = z.kamera.is;
    if (!m.zonos.some((q) => q.aukstas === z.aukstas && viduje(x, y, q.kontura))) blogi.push(`${pav}: (${x}; ${y}) ne patalpoje`);
    for (const k of m.isvestis.kliutys) if (!k.z && x > k.x0 - 0.2 && x < k.x1 + 0.2 && y > k.y0 - 0.2 && y < k.y1 + 0.2) { blogi.push(`${pav}: (${x}; ${y}) kliūtyje`); break; } } };
  for (const s of T.sablonai) tirk(s.param, s.id); for (let i = 0; i < 80; i++) tirk(atsitiktinis(i), '#' + i);
  assert.ok(n > 30, `taškų ${n}`); assert.deepEqual(blogi, []);
});

test('pamatų padai: skaičiuotinė apkrova telpa į grunto atsparumą', () => {
  for (const p of [...T.sablonai.map((s) => s.param), ...Array.from({ length: 80 }, (_, i) => atsitiktinis(i)), { paskirtis: 'ukis', tarpatramis: 71, navos: 2, ilgis: 20, aukstis: 9, karkasas: 'santvarinis', zingsnis: 5, sniegas: 'II', gruntas: 230 }]) {
    const m = T.sukurk(p); for (const e of m.elementai) if (e.meta?.dalis === 'padas') { const sl = e.meta.N / (e.dydis[0] * e.dydis[1]) + 15; assert.ok(sl <= m.param.gruntas + 0.5, `${m.param.paskirtis} ${m.param.tarpatramis} m: ${sl.toFixed(0)} kPa > ${m.param.gruntas}`); }
  }
});

test('kelių aukštų priestatas – visada dvi laiptinės; plati sporto salė susiaurinama', () => {
  for (const p of [{ priestatas: 3, priestatoIlgis: 15, aukstis: 14, tarpatramis: 24, navos: 1, ilgis: 60 }, { priestatas: 2, priestatoIlgis: 15, aukstis: 11, tarpatramis: 22, navos: 1, ilgis: 71, karkasas: 'arkinis', priestatoVieta: 'galas' }, ...Array.from({ length: 120 }, (_, i) => atsitiktinis(i))]) {
    const m = T.sukurk(p); if (m.param.priestatas > 1) assert.ok(m.branduoliai.filter((b) => b.laiptines).length >= 2, JSON.stringify(m.param));
  }
  const m = T.sukurk({ paskirtis: 'sportas', karkasas: 'santvarinis', tarpatramis: 56, navos: 3, ilgis: 210, aukstis: 13.5 }); assert.equal(m.param.navos, 1); assert.ok(m.pataisyta.some((q) => q.param === 'navos'));
});

test('aukščiausia gamykla: rėmo poslinkis telpa į ribą', () => {
  const m = T.sukurk({ ...T.sablonai.find((s) => s.id === 'gamykla').param, aukstis: 24 }), k = m.isvestis.karkasas;
  assert.ok(k.poslinkis <= k.poslinkioRiba, `${k.poslinkis} > ${k.poslinkioRiba}`);
  assert.deepEqual(skaiciuokKonstr(m).konstrukcija.elementai.filter((e) => e.isnaudojimas > 1).map((e) => e.pav), []);
});
test('sporto salė turi žiūrėjimo vietą prie aikštės', () => {
  const m = T.sukurk(T.sablonai.find((s) => s.id === 'arka-mediena').param), z = m.zonos.find((q) => q.paskirtis === 'sportas');
  assert.ok(z.kamera && Math.abs(z.kamera.is[0]) < 22 && Math.abs(z.kamera.is[1]) < 33);
});
test('priestato liftai: sporte nuo 3 aukštų du, siauras 3+ aukštų priestatas gilinamas, kad liftas tilptų', () => {
  const b = { ...T.sablonai.find((s) => s.id === 'gamykla').param, aukstis: 16, priestatoIlgis: 30, priestatoGylis: 10 }, n = (P) => { const m = T.sukurk({ ...b, ...P }); return [m.param.priestatas, m.elementai.filter((e) => e.modelis === 'lifto-sachta-stiklas').length]; };
  assert.deepEqual([n({ paskirtis: 'sportas', priestatas: 3 }), n({ paskirtis: 'sportas', priestatas: 4 }), n({ priestatas: 3 }), n({ priestatas: 1 })], [[3, 2], [4, 2], [3, 1], [1, 0]]);
  const m = T.sukurk({ ...b, priestatas: 4, priestatoGylis: 8 }); assert.equal(m.param.priestatoGylis, 9.5); assert.ok(m.elementai.some((e) => e.modelis === 'lifto-sachta-stiklas'));
});
test('sporto pastate aikštė – kiekviename tarpatramyje', () => {
  const b = T.sablonai.find((s) => s.id === 'gamykla').param;
  for (const navos of [1, 2, 3]) { const m = T.sukurk({ ...b, paskirtis: 'sportas', navos }); assert.equal(m.elementai.filter((e) => e.modelis === 'aiksteles-linijos').length, m.param.navos); assert.equal(m.param.kranas, '0'); assert.deepEqual(T.tikrink(m).filter((r) => r.lygis === 'klaida'), []); }
});
