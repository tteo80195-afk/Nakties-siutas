// Bendri pagalbininkai modeliui surinkti: elementų grupavimas į kartoti, patalpos su grynu plotu, sienos, durys.
import { r3, ividu, plotas, plotasZ, remai, valyk, sienosIsPatalpu, sienosDalys, atstumasIkiAtkarpos } from './geom.js';

/** Renka vienodas dalis į vieną elementą su `kartoti` (visas sąrašas, pirmas [0,0,0]). */
export function rinkejas(pre) {
  const m = new Map(); let nr = 0;
  return {
    /** el – be pos; raktas sudaromas iš rūšies, dydžio, medžiagos, modelio, meta.vaizdui ir žymos `gr`. */
    dek(el, pos, kampas = 0, gr = '') {
      const k = [el.rusis, el.modelis || '', el.medz || '', (el.dydis || []).map((v) => Math.round(v * 1000)).join('x'), el.sluoksnis, el.meta?.vaizdui ? JSON.stringify(el.meta.vaizdui) : '', gr].join('|');
      let e = m.get(k);
      if (!e) { e = { id: `${pre}${++nr}`, ...el, pos: pos.map(r3), kampas, kartoti: [] }; m.set(k, e); }
      e.kartoti.push([r3(pos[0] - e.pos[0]), r3(pos[1] - e.pos[1]), r3(pos[2] - e.pos[2]), r3(kampas - e.kampas)]); return e;
    },
    /** Kontūrinė plokštė, kartojama per aukštus. */
    plokste(el, z, gr) { const k = `P|${el.rusis}|${el.medz}|${el.storis}|${gr}`; let e = m.get(k); if (!e) { e = { id: `${pre}${++nr}`, ...el, pos: [0, 0, r3(z)], kampas: 0, kartoti: [] }; m.set(k, e); } e.kartoti.push([0, 0, r3(z - e.pos[2])]); return e; },
    vienas(el) { const e = { id: `${pre}${++nr}`, kampas: 0, ...el }; m.set('V' + nr, e); return e; },
    visi: () => [...m.values()],
  };
}
/** Atkarpa kaip gretasienis: pos centras, kampas laipsniais. */
export function atkarpa(a, b, storis, h, z) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); let k = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI; if (k < -1e-6) k += 180; if (k >= 180 - 1e-6) k = 0; return { dydis: [r3(l), storis, r3(h)], pos: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z], kampas: r3(k) }; }

const ant = (p, a, b) => atstumasIkiAtkarpos(p[0], p[1], a, b) < 0.02;
export const antKonturo = (k, a, b) => k.some((p, i) => { const q = k[(i + 1) % k.length]; return ant(a, p, q) && ant(b, p, q); });

/** Grynas patalpos kontūras: ašinis, sumažintas puse sienos storio. */
export function grynas(k, storis) { const o = ividu(plotasZ(k) < 0 ? [...k].reverse() : k, storis).map((p) => [r3(p[0]), r3(p[1])]); const v = valyk(o); return v.length > 2 && plotas(v) > 0.3 ? v : k; }

/** Pertvarų dalys vienam aukštui: [{a,b,z0,z1,storis}]. */
export function pertvaruDalys(patalpos, durys, h, praleisk, storis) {
  const o = []; for (const s of sienosIsPatalpu(patalpos, durys.filter((d) => !d.atvira), praleisk)) for (const d of sienosDalys(s, h)) o.push({ ...d, storis: typeof storis === 'function' ? storis(d.a, d.b) : storis });
  return o;
}
export { remai };
