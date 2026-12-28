import test from 'node:test';
import assert from 'node:assert/strict';
import { pakrauk } from '../src/branduolys/pakrauk.js';
import { sukurkModeli } from '../src/branduolys/modelis.js';
import { tikrinkModeli } from '../src/branduolys/tikrink.js';
import { isvesk } from '../src/branduolys/isvesk.js';
import { plotas } from '../src/branduolys/geom.js';
import * as R from '../src/branduolys/redagavimas.js';
await pakrauk();
const baze = sukurkModeli('pavyzdys', {}), su = (v, p = {}) => sukurkModeli('pavyzdys', p, JSON.parse(JSON.stringify(v)));
const kl = (m) => tikrinkModeli(m).map((r) => r.kodas + r.vieta);

test('sienos stūmimas: abi patalpos, pertvaros ir durys juda kartu, bendras plotas nesikeičia', () => {
  const v = {}, m = su(v), f = m.aukstai[1], z = m.zonos.find((q) => q.id === 'z1-a1'), pl = (x) => x.zonos.filter((q) => q.aukstas === 'a1').reduce((s, q) => s + plotas(q.kontura), 0);
  assert.ok(R.stumkSiena(v, m, baze, f, z.id, 1, -1.5)); const n = su(v), p = (id) => plotas(n.zonos.find((q) => q.id === id).kontura);
  assert.ok(p('z1-a1') > plotas(z.kontura) + 20); assert.ok(Math.abs(pl(n) - pl(m)) < 0.01, 'suma'); assert.deepEqual(kl(n), []);
  const d = n.elementai.find((e) => e.id.startsWith('dur-a1')); assert.ok(Math.abs(d.pos[0] - (5.06 + 1.5)) < 1e-6); assert.equal(n.elementai.filter((e) => e.id.startsWith('pert-a1')).length, 2);
  assert.equal(n.zonos.find((q) => q.id === 'z1-a0').kontura[1][0], 5, 'kitas aukštas nepaliestas');
  assert.equal(R.stumkSiena({}, m, baze, f, z.id, 1, 30), false, 'patalpos nesuspaudžiamos į nieką');
});
test('padalijimas: nauja patalpa su pertvara ir durimis, be klaidų; per maža nedalijama', () => {
  const v = {}, m = su(v), f = m.aukstai[0]; assert.equal(R.padalyk(v, m, baze, f, m.zonos.find((q) => q.id === 'z2-a0'), 'x'), null); const n = su(v);
  assert.equal(n.zonos.length, m.zonos.length + 1); assert.deepEqual(kl(n), []); assert.ok(!isvesk(n).radiniai.some((r) => r.kodas === 'patalpa-be-duru'));
  assert.match(R.padalyk({}, m, baze, f, { id: 'q', kontura: [[0, 0], [1, 0], [1, 1], [0, 1]] }, 'x'), /maža/);
});
test('kontūras: plotas ir perdanga seka, susikertantis atmetamas', () => {
  const v = {}, f = baze.aukstai[2], k = R.stumkKrasta(f.kontura, 1, -4), n0 = plotas(f.kontura); assert.ok(R.keiskKontura(v, baze, ['a2'], k)); const n = su(v);
  assert.ok(Math.abs(plotas(n.aukstai[2].kontura) - n0) > 60); assert.equal(n.elementai.find((e) => e.id === 'perd-a2').kontura.length, 4); assert.equal(plotas(n.elementai.find((e) => e.id === 'perd-a2').kontura), plotas(k));
  assert.equal(R.keiskKontura({}, baze, ['a2'], [[0, 0], [9, 9], [9, 0], [0, 9]]), false);
});
test('elementas: viena kopija atskiriama, perkeliama, šalinama', () => {
  const v = {}, m = su(v), f = m.aukstai[0], x = R.atskirk(v, m, baze, f, 'kol-a0', 4), pr = [x.kelias[0][0], x.kelias[0][1]]; R.pastumk(x, 1, 0.5); const n = su(v);
  assert.equal(n.elementai.find((e) => e.id === 'kol-a0').kartoti.length, m.elementai.find((e) => e.id === 'kol-a0').kartoti.length - 1); assert.deepEqual(n.elementai.at(-1).kelias[0].slice(0, 2).map((q) => +q.toFixed(3)), [+(pr[0] + 1).toFixed(3), +(pr[1] + 0.5).toFixed(3)]);
  R.salinkElementa(v, n, baze, f, x.id, 0); assert.ok(!su(v).elementai.some((e) => e.id === x.id)); const w = su(v); R.salinkElementa(v, w, baze, f, 'kol-a0', 0); assert.equal(su(v).elementai.find((e) => e.id === 'kol-a0').kartoti.length, m.elementai.find((e) => e.id === 'kol-a0').kartoti.length - 2);
});
test('pakeitus matmenis seni rankiniai pakeitimai netaikomi ir pranešama; grąžinus – vėl galioja; atstatymas', () => {
  const v = {}, m = su(v); R.stumkSiena(v, m, baze, m.aukstai[1], 'z1-a1', 1, -1); const kitas = su(v, { ilgis: 42 });
  assert.deepEqual(kitas.netinkaRankiniai, ['a1']); assert.deepEqual(kl(kitas), []); assert.ok(isvesk(kitas).radiniai.some((r) => r.kodas === 'rankiniai-netinka')); assert.ok(su(v).zonos.some((z) => z.rankinis));
  assert.ok(R.yraPakeitimu(v, 'a1') && !R.yraPakeitimu(v, 'a0')); R.atstatykAuksta(v, 'a1'); assert.ok(!R.yraPakeitimu(v, 'a1')); assert.ok(!su(v).zonos.some((z) => z.rankinis));
});
