// Bendri pagalbininkai modeliui surinkti: elementų grupavimas į kartoti, patalpos su grynu plotu, sienos, durys.
import { hyp, r3, ividu, pjauk, plotas, plotasZ, remai, valyk, sienosIsPatalpu, sienosDalys, atstumasIkiAtkarpos } from './geom.js';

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
    /** Vienodo aukšto baldų rinkinys: grupės sudaromos kartą, kituose aukštuose keičiasi tik z. sar – [{ el, c:[x,y], dz, kampas }]. */
    dekRinkini(sar, z) {
      const G = (sar.grupes ||= (() => { const g = new Map(); for (const q of sar) { const k = [q.el.rusis, q.el.modelis, q.el.medz, q.el.dydis.map((v) => Math.round(v * 1000)).join('x'), q.el.sluoksnis, q.el.meta?.vaizdui ? JSON.stringify(q.el.meta.vaizdui) : '', ''].join('|'); (g.get(k) || g.set(k, { k, el: q.el, T: [] }).get(k)).T.push(q); } return [...g.values()]; })());
      for (const g of G) {
        let e = m.get(g.k); if (!e) { const q = g.T[0]; e = { id: `${pre}${++nr}`, ...g.el, pos: [r3(q.c[0]), r3(q.c[1]), r3(z + q.dz)], kampas: q.kampas, kartoti: [] }; m.set(g.k, e); }
        if (g.e !== e) { g.e = e; g.R = g.T.map((q) => [r3(q.c[0] - e.pos[0]), r3(q.c[1] - e.pos[1]), q.dz, r3(q.kampas - e.kampas)]); }
        for (const q of g.R) e.kartoti.push([q[0], q[1], r3(z + q[2] - e.pos[2]), q[3]]);
      }
    },
    /** Kontūrinė plokštė, kartojama per aukštus. */
    plokste(el, z, gr) { const k = `P|${el.rusis}|${el.medz}|${el.storis}|${gr}`; let e = m.get(k); if (!e) { e = { id: `${pre}${++nr}`, ...el, pos: [0, 0, r3(z)], kampas: 0, kartoti: [] }; m.set(k, e); } e.kartoti.push([0, 0, r3(z - e.pos[2])]); return e; },
    /** Strypas `kelias`: vienodo krypties vektoriaus ir profilio strypai – vienas elementas. */
    strypas(el) { const [A, B] = el.kelias, k = ['S', el.profilis, el.medz, el.meta?.pav, ...[0, 1, 2].map((i) => Math.round((B[i] - A[i]) * 100))].join('|'); let e = m.get(k); if (!e) { e = { id: `${pre}${++nr}`, kampas: 0, ...el, kartoti: [] }; m.set(k, e); } e.kartoti.push([0, 1, 2].map((i) => r3(A[i] - e.kelias[0][i])).concat(0)); return e; },
    vienas(el) { const e = { id: `${pre}${++nr}`, kampas: 0, ...el }; m.set('V' + nr, e); return e; },
    visi: () => [...m.values()],
  };
}
/** Atkarpa kaip gretasienis: pos centras, kampas laipsniais. */
export function atkarpa(a, b, storis, h, z) { const l = hyp(b[0] - a[0], b[1] - a[1]); let k = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI; if (k < -1e-6) k += 180; if (k >= 180 - 1e-6) k = 0; return { dydis: [r3(l), storis, r3(h)], pos: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z], kampas: r3(k) }; }

const ant = (p, a, b) => atstumasIkiAtkarpos(p[0], p[1], a, b) < 0.02;
export const antKonturo = (k, a, b) => k.some((p, i) => { const q = k[(i + 1) % k.length]; return ant(a, p, q) && ant(b, p, q); });

/** Grynas patalpos kontūras: ašinis, sumažintas puse sienos storio. */
export function grynas(k0, storis) {
  const k = plotasZ(k0) < 0 ? [...k0].reverse() : k0, n = k.length, iskilas = k.every((p, i) => { const a = k[(i + n - 1) % n], b = k[(i + 1) % n]; return (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]) > -1e-6; });
  let v;
  if (iskilas) {                                                 // pusplokštumėmis – trumpos lanko kraštinės nesusikerta
    v = k; for (let i = 0; i < n && v.length > 2; i++) { const a = k[i], b = k[(i + 1) % n], l = hyp(b[0] - a[0], b[1] - a[1]); if (l < 1e-6) continue; const nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, t = typeof storis === 'function' ? storis(i, a, b) : storis; v = pjauk(v, nx, ny, nx * a[0] + ny * a[1] - t); }
  } else v = valyk(ividu(k, storis));
  v = v.map((p) => [r3(p[0]), r3(p[1])]); return v.length > 2 && plotas(v) > 0.3 ? v : k;
}

/** Pertvarų dalys vienam aukštui: [{a,b,z0,z1,storis}]. */
export function pertvaruDalys(patalpos, durys, h, praleisk, storis) {
  const o = []; for (const s of sienosIsPatalpu(patalpos, durys.filter((d) => !d.atvira), praleisk)) for (const d of sienosDalys(s, h)) o.push({ ...d, storis: typeof storis === 'function' ? storis(d.a, d.b) : storis });
  return o;
}
export { remai };
