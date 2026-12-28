// „Viduje“ atsidaro didžiausioje įrengtoje antžeminėje patalpoje, o kamera stovi prie jos durų – visiems šablonams
import test from 'node:test';
import assert from 'node:assert/strict';
import { pakrauk } from '../src/branduolys/pakrauk.js';
import { visiTipai } from '../src/tipai/registras.js';
import { sukurkModeli, aukstoRaktas } from '../src/branduolys/modelis.js';
import { plotas, dezute, atstumasIkiKrasto } from '../src/branduolys/geom.js';
import { didziausiaPatalpa, geriausiosDurys, pjuvioVieta } from '../src/branduolys/patalpos.js';
import { plotai } from '../src/branduolys/isvesk.js';
await pakrauk();
test('didžiausia patalpa ir durys visuose šablonuose', (t) => {
  const beDuru = [];
  for (const tp of visiTipai()) for (const s of tp.sablonai) {
    const m = sukurkModeli(tp.id, s.param || {}), v = `${tp.id}/${s.id}`, z = didziausiaPatalpa(m); assert.ok(z, `${v}: patalpa nerasta`);
    const a = aukstoRaktas(m, z.aukstas), virs = m.zonos.some((q) => !q.lauke && aukstoRaktas(m, q.aukstas)?.nr >= 0 && plotas(q.kontura) > 30);
    if (virs) assert.ok(a.nr >= 0, `${v}: atsidaro po žeme (${z.pav || z.paskirtis})`);
    assert.doesNotMatch(String(z.paskirtis), /^(wc|laiptin|lift|sacht|korid|technin)/, `${v}: ${z.paskirtis}`);
    const d = geriausiosDurys(m, a, z.kontura); if (d) assert.ok(atstumasIkiKrasto(d, z.kontura) < 0.45); else beDuru.push(`${v}: ${z.pav || z.paskirtis}`);
    t.diagnostic(`${v}: ${z.pav || z.paskirtis} ${Math.round(plotas(z.kontura))} m²`);
  }
  t.diagnostic(`be durų: ${beDuru.join('; ') || 'nėra'}`);
});
test('pjūvis pradedamas per pastatą, ne per tarpą tarp bokštų', () => {
  for (const tp of visiTipai()) for (const s of tp.sablonai) for (const asis of ['x', 'y']) {
    const m = sukurkModeli(tp.id, s.param || {}), d = m.aukstai.map((a) => [a, dezute(a.kontura)]), r = asis === 'x' ? ['x0', 'x1'] : ['y0', 'y1'];
    const n = Math.min(...d.map(([, q]) => q[r[0]])), x = Math.max(...d.map(([, q]) => q[r[1]])), v = n + (x - n) * pjuvioVieta(m, asis);
    const virs = d.filter(([a]) => a.nr >= 0 && !a.stogas), K = virs.length ? virs : d; // požeminis parkingas antžeminių aukštų neturi
    const kerta = K.filter(([, q]) => q[r[0]] < v && q[r[1]] > v), did = Math.max(...K.map(([a]) => plotas(a.kontura)));
    assert.ok(kerta.length >= K.length / 2 || kerta.some(([a]) => plotas(a.kontura) >= did - 1), `${tp.id}/${s.id} ${asis}: pjūvis ${v.toFixed(1)} m nieko nekerta`);
  }
});
test('užstatymas: kiemas atimamas, keli bokštai sudedami', () => {
  const P = (id) => plotai(sukurkModeli('ateitis', visiTipai().find((t) => t.id === 'ateitis').sablonai.find((s) => s.id === id).param || {}));
  const z = P('ziedas'); assert.ok(z.uzstatymas > 6000 && z.uzstatymas < 8500, `žiedo užstatymas ${z.uzstatymas.toFixed(0)} m²`);
  const m = sukurkModeli('ateitis', visiTipai().find((t) => t.id === 'ateitis').sablonai.find((s) => s.id === 'dangaus-tiltai').param || {}), did = Math.max(...m.aukstai.filter((a) => a.nr >= 0).map((a) => plotas(a.kontura)));
  assert.ok(plotai(m).uzstatymas > did * 2, 'trijų bokštų užstatymas turi būti didesnis už vieno');
});
