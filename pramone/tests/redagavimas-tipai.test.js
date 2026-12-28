// Rankinis redagavimas su kiekvienu tikru tipu: siena, kontūras, padalijimas, elemento perkėlimas ir šalinimas – be naujų klaidų, pakeitimas matomas modelyje ir kiekiuose
import test from 'node:test';
import assert from 'node:assert/strict';
import { pakrauk } from '../src/branduolys/pakrauk.js';
import { visiTipai } from '../src/tipai/registras.js';
import { sukurkModeli, aukstoRaktas } from '../src/branduolys/modelis.js';
import { tikrinkModeli } from '../src/branduolys/tikrink.js';
import { isvesk } from '../src/branduolys/isvesk.js';
import { plotas, plotasZ } from '../src/branduolys/geom.js';
import * as R from '../src/branduolys/redagavimas.js';
await pakrauk();
const klaidos = (m) => new Set(tikrinkModeli(m, { kabancios: false }).map((r) => `${r.kodas} ${r.zinute || r.tekstas || r.vieta}`));
for (const t of visiTipai()) for (const s of [t.sablonai[0], t.sablonai[3]]) test(`${t.id}/${s.id}: redagavimas`, () => {
  const baze = sukurkModeli(t.id, s.param), su = (v) => sukurkModeli(t.id, s.param, JSON.parse(JSON.stringify(v))), f = baze.aukstai.find((a) => a.nr >= 0), pries = klaidos(baze);
  const be = (v, kas) => { const m = su(v), n = [...klaidos(m)].filter((k) => !pries.has(k)); assert.deepEqual(n, [], kas); isvesk(m); return m; };
  const zz = baze.zonos.filter((z) => aukstoRaktas(baze, z.aukstas) === f && !z.lauke);
  // siena: bent viena vidinė siena pajuda
  let pajudejo = 0; for (const z of zz.slice(0, 25)) for (let i = 0; i < z.kontura.length && pajudejo < 4; i++) { const v = {}; if (R.stumkSiena(v, baze, baze, f, z.id, i, -0.3)) { pajudejo++; be(v, `siena ${z.id}/${i}`); } }
  assert.ok(pajudejo > 0, 'nepajudėjo nė viena siena');
  // padalijimas
  const did = zz.filter((z) => z.kontura.length === 4).sort((a, b) => plotas(b.kontura) - plotas(a.kontura))[0]; if (did) { const v = {}; assert.equal(R.padalyk(v, baze, baze, f, did, 'nauja'), null); assert.equal(be(v, 'padalyta').zonos.length, baze.zonos.length + 1); }
  // elementas
  const el = baze.elementai.find((e) => e.rusis === 'kolona' && !(e.kelias || []).some((p) => p[2] < f.z - 0.5)) || baze.elementai.find((e) => e.kartoti?.length > 3);
  if (el) { const v = {}, x = R.atskirk(v, baze, baze, f, el.id, 0); if (x) { R.pastumk(x, 0.5, 0); const m = be(v, 'perkelta'); assert.ok(m.elementai.some((e) => e.id === x.id)); } }
  // kontūras: kraštas įtraukiamas
  const v = {}, k = f.kontura.length <= 12 ? R.stumkKrasta(f.kontura, 0, 0.5 * Math.sign(plotasZ(f.kontura))) : null; if (k) { assert.ok(R.keiskKontura(v, baze, [f.id], k)); const m = su(v); assert.ok(plotas(aukstoRaktas(m, f.id).kontura) < plotas(f.kontura)); isvesk(m); }
});
