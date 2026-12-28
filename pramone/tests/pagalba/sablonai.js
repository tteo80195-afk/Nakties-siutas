// Kiekvienas vieno tipo šablonas naršyklėje: konsolė, piešimo kvietimai, sukūrimo laikas. Kiekvienas tipas – savas testų failas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { aplinka } from './aplinka.js';
export function sablonai(tipas) { const A = aplinka(`sablonai-${tipas}`); test(`${tipas}: kiekvienas šablonas – konsolė be klaidų, ≤ 300 kvietimų, sukūrimas ≤ 1500 ms`, async (t0) => {
  if (!A.T.some((t) => t.id === tipas)) return t0.skip('tipas dar neprijungtas');
  const eile = A.T.filter((t) => t.id === tipas).flatMap((t) => t.sablonai.map((s) => [t.id, s])), blogi = [], leti = [];
  const darb = async () => { const p = await A.puslapis({ plotis: 1280, aukstis: 720, dpr: 0.5, be: '&be-sesiu' });
    for (let x; (x = eile.shift());) {
      p.klaidos.length = 0;
      const m = await p.evaluate(([t, s]) => { const a = PRAMONE.atidaryk(t, s); PRAMONE.V.anim = null; for (const r of ['aukstas', 'pjuvis', 'vidus', 'konstrukcija']) PRAMONE.rodyk({ vaizdas: r }); return a; }, x);
      const v = x.join('/'); if (m.kvietimai > 300) blogi.push(`${v}: kvietimų ${m.kvietimai}`); if (m.ms + m.ms3d > 1500) leti.push(x);
      if (p.klaidos.length) blogi.push(`${v}: ${p.klaidos[0].slice(0, 300)}`);
    } await p.close(); };
  await Promise.all([darb(), darb()]);
  // viršijusieji ribą matuojami dar kartą po vieną (pirmą kartą lygiagrečiai veikė keli puslapiai); riba ta pati
  if (leti.length) { const p = await A.puslapis({ plotis: 1280, aukstis: 720, dpr: 0.5, be: '&be-sesiu' }); for (const x of leti) { const m = await p.evaluate(([t, s]) => PRAMONE.atidaryk(t, s), x); if (m.ms + m.ms3d > 1500) blogi.push(`${x.join('/')}: sukūrimas ${Math.round(m.ms + m.ms3d)} ms`); } await p.close(); }
  assert.deepEqual(blogi, []);
});
}
