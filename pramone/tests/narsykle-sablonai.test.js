// Kiekvienas šablonas naršyklėje: konsolė, piešimo kvietimai, sukūrimo laikas
import test from 'node:test';
import assert from 'node:assert/strict';
import { aplinka } from './pagalba/aplinka.js';
const A = aplinka('sablonai');

test('kiekvienas šablonas: konsolė be klaidų, ≤ 300 kvietimų, sukūrimas ≤ 1500 ms', async () => {
  const eile = A.T.flatMap((t) => t.sablonai.map((s) => [t.id, s])), blogi = [];
  const darb = async () => { const p = await A.puslapis({ plotis: 1280, aukstis: 720 });
    for (let x; (x = eile.shift());) {
      p.klaidos.length = 0;
      const m = await p.evaluate(([t, s]) => { const a = PRAMONE.atidaryk(t, s); PRAMONE.V.anim = null; for (const r of ['aukstas', 'pjuvis', 'vidus', 'konstrukcija']) PRAMONE.rodyk({ vaizdas: r }); return a; }, x);
      const v = x.join('/'); if (m.kvietimai > 300) blogi.push(`${v}: kvietimų ${m.kvietimai}`); if (m.ms + m.ms3d > 1500) blogi.push(`${v}: sukūrimas ${Math.round(m.ms + m.ms3d)} ms`);
      if (p.klaidos.length) blogi.push(`${v}: ${p.klaidos[0].slice(0, 300)}`);
    } await p.close(); };
  await Promise.all([darb(), darb()]); assert.deepEqual(blogi, []);
});
