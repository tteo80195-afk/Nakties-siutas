// Elementų rinkiklis pagal docs/SANDARA.md (v1.1): pos – plano centras ir apačia, kampai laipsniais.
export const apv = (v, n = 3) => { const k = 10 ** n, r = Math.round(v * k) / k; return r === 0 ? 0 : r; };
const apt = (a) => a.map((v) => (typeof v === 'number' ? apv(v) : v));
export class Statyklis {
  constructor(aukstas = 'a1') { this.elementai = []; this.sk = {}; this.aukstas = aukstas; }
  id(r) { this.sk[r] = (this.sk[r] || 0) + 1; return `${r}-${this.sk[r]}`; }
  deti(rusis, sluoksnis, o) {
    const e = { id: this.id(rusis), rusis, aukstas: o.aukstas || this.aukstas, sluoksnis, pos: [0, 0, 0], kampas: 0, medz: 'plienas-dazytas', meta: {}, ...o };
    e.pos = apt(e.pos); if (e.dydis) e.dydis = apt(e.dydis); e.kampas = apv(e.kampas, 2);
    if (e.kelias) e.kelias = e.kelias.map(apt); if (e.kontura) e.kontura = e.kontura.map(apt); if (e.kartoti) e.kartoti = e.kartoti.map(apt);
    if (e.kartoti && !e.kartoti.length) return null;
    this.elementai.push(e); return e;
  }
  /** Strypas a→b su profiliu; posukis – apie savo ašį, laipsniais (0 = siena vertikali; kolonai – siena x kryptimi). */
  strypas(rusis, profilis, a, b, o = {}) { return this.deti(rusis, 'konstrukcija', { profilis, kelias: [a, b], ...o }); }
  deze(rusis, sluoksnis, pos, dydis, o = {}) { return this.deti(rusis, sluoksnis, { pos, dydis, ...o }); }
}
/** Stačiakampis kontūras. */
export const staciakampis = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
export const plotas = (k) => { let s = 0; for (let i = 0; i < k.length; i++) { const a = k[i], b = k[(i + 1) % k.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
export const viduje = (x, y, k) => { let t = false; for (let i = 0, j = k.length - 1; i < k.length; j = i++) { const [xi, yi] = k[i], [xj, yj] = k[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) t = !t; } return t; };
/** Kartojimo sąrašas iš taškų, kai pats elementas aprašytas pirmame taške. */
export const kartok = (tsk) => tsk.map((t) => [t[0] - tsk[0][0], t[1] - tsk[0][1], (t[2] || 0) - (tsk[0][2] || 0), ...(t[3] ? [t[3]] : [])]);
/** Parametrų sutvarkymas pagal aprašą: NaN, ribos, žingsnis, nežinomi pasirinkimai. */
export function pagalAprasa(aprasas, param, pataisyta) {
  const p = {};
  for (const a of aprasas) {
    let v = param?.[a.id]; const buvo = v;
    if (v === undefined || v === null) { p[a.id] = a.numatyta; continue; }
    if (a.rusis === 'skaicius') { v = Number(v); if (!Number.isFinite(v)) v = a.numatyta; v = Math.min(a.max, Math.max(a.min, v)); const k = a.zingsnis || 1; v = apv(a.min + Math.round((v - a.min) / k) * k); v = Math.min(a.max, v); } else if (a.rusis === 'pasirinkimas') { const q0 = a.pasirinkimai.find((q) => String(q.v) === String(v)); v = q0 ? q0.v : a.numatyta; if (q0) { p[a.id] = v; continue; } } else v = !!v;
    p[a.id] = v;
    if (v !== buvo) pataisyta.push({ param: a.id, buvo, tapo: v, kodel: 'Reikšmė už leistinų ribų' });
  }
  return p;
}
