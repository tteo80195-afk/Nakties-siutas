// „Viduje“ atsidaro didžiausioje įrengtoje antžeminėje patalpoje, o kamera stovi prie jos durų – visiems šablonams
import test from 'node:test';
import assert from 'node:assert/strict';
import { pakrauk } from '../src/branduolys/pakrauk.js';
import { visiTipai } from '../src/tipai/registras.js';
import { sukurkModeli, aukstoRaktas } from '../src/branduolys/modelis.js';
import { plotas, atstumasIkiKrasto } from '../src/branduolys/geom.js';
import { didziausiaPatalpa, geriausiosDurys } from '../src/branduolys/patalpos.js';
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
