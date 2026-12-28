// Modelio kūrimas: parametrų tvarkymas, tipo `sukurk`, rankiniai pakeitimai. Gryna logika.
import { tipas } from '../tipai/registras.js';
import { plotas, centras, dezute } from './geom.js';

export const reiksme = (v) => (typeof v === 'object' && v ? v.v : v);

export function numatytieji(t) {
  const p = {};
  for (const a of t.parametrai) p[a.id] = a.numatyta ?? (a.rusis === 'jungiklis' ? false : a.rusis === 'pasirinkimas' ? reiksme(a.pasirinkimai[0]) : a.min ?? 0);
  return p;
}

// Rėžiai ir žingsnis iš aprašo; nežinomi laukai paliekami (tipas gali turėti vidinių)
export function sutvarkykParam(t, param) {
  const p = { ...numatytieji(t), ...(param || {}) }, pataisyta = [];
  for (const a of t.parametrai) {
    const buvo = p[a.id];
    if (a.rusis === 'skaicius') {
      let v = Number(buvo);
      if (!Number.isFinite(v)) v = Number(a.numatyta ?? a.min ?? 0);
      if (a.min != null && v < a.min) v = a.min;
      if (a.max != null && v > a.max) v = a.max;
      if (v !== buvo) { p[a.id] = v; pataisyta.push({ param: a.id, buvo, tapo: v, kodel: `Leidžiama ${a.min ?? '…'}–${a.max ?? '…'} ${a.vienetas || ''}`.trim() }); }
    } else if (a.rusis === 'pasirinkimas') {
      const g = a.pasirinkimai.map(reiksme);
      if (!g.includes(buvo)) {
        const v = g.find((x) => String(x) === String(buvo)) ?? a.numatyta ?? g[0];
        p[a.id] = v; pataisyta.push({ param: a.id, buvo, tapo: v, kodel: 'Tokio pasirinkimo nėra' });
      }
    } else if (a.rusis === 'jungiklis') p[a.id] = !!buvo;
  }
  return { param: p, pataisyta };
}

export function sukurkModeli(tipoId, param, vartotojo) {
  const t = tipas(tipoId);
  if (!t) throw new Error(`Nežinomas pastato tipas „${tipoId}“`);
  const s = sutvarkykParam(t, param);
  const m = t.sukurk(s.param);
  m.v ??= 1; m.tipas ??= tipoId; m.param ??= s.param; m.pav ??= t.pav;
  for (const k of ['aukstai', 'branduoliai', 'zonos', 'elementai', 'fasadai']) m[k] ??= [];
  m.asys ??= { x: [], y: [] };
  if (s.pataisyta.length) m.pataisyta = [...s.pataisyta, ...(m.pataisyta || [])];
  m.vartotojo = vartotojo || {};
  return vartotojo ? pritaikykVartotojo(m, vartotojo) : m;
}

export const aukstoRaktas = (m, r) => m.aukstai.find((a) => a.id === r) || m.aukstai.find((a) => a.nr === r);

// Rankiniai pakeitimai. Kiekvienas įrašas turi `a` (aukšto id) ir `is` (aukšto parašą, kai buvo pakeista): jei pakeitus
// parametrus aukštas tapo kitoks, įrašas netaikomas ir apie tai pranešama – o grąžinus parametrus vėl galioja.
// { aukstai:{id:{is,kontura}}, zonos:{id:{a,is,kontura,pav,paskirtis,salinti}}, elementai:{id:{a,is,poslinkis,kampas,medz,salinti,be:[kopijų nr]}},
//   naujosZonos:[{…zona,a,is}], naujiElementai:[{…elementas,a,is}] }
export const aukstoParasas = (f) => `${f.z.toFixed(2)}|${f.kontura.map((p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(' ')}`;
export function pritaikykVartotojo(m, v) {
  const par = new Map(m.aukstai.map((f) => [f.id, aukstoParasas(f)])), netinka = new Set();
  const gal = (x, id = x.a) => { if (id == null || x.is == null) return true; if (par.get(id) === x.is) return true; netinka.add(id); return false; };
  const rink = (o, savasId) => Object.fromEntries(Object.entries(o || {}).filter(([k, x]) => gal(x, savasId ? k : x.a)));
  const a = rink(v.aukstai, true), z = rink(v.zonos), e = rink(v.elementai), nz = (v.naujosZonos || []).filter((x) => gal(x)), ne = (v.naujiElementai || []).filter((x) => gal(x));
  if (Object.keys(a).length) {
    const seni = new Map();
    m.aukstai = m.aukstai.map((f) => {
      if (!a[f.id]?.kontura) return f;
      seni.set(f.id, f); if (f.nr != null) seni.set(f.nr, f);
      return { ...f, kontura: a[f.id].kontura, rankinis: true };
    });
    // perdangos, kurios sutapo su aukšto kontūru, seka paskui jį
    m.elementai = m.elementai.map((el) => {
      const f = seni.get(el.aukstas);
      if (!f || !el.kontura || el.kartoti) return el;
      return Math.abs(plotas(el.kontura) - plotas(f.kontura)) < 0.02 * plotas(f.kontura) ? { ...el, kontura: a[f.id].kontura } : el;
    });
  }
  const be = ({ a: x, is: y, ...k }) => k;
  if (Object.keys(z).length) m.zonos = m.zonos.filter((q) => !z[q.id]?.salinti).map((q) => (z[q.id] ? { ...q, ...be(z[q.id]), rankinis: true } : q));
  if (nz.length) m.zonos = m.zonos.concat(nz.map((q) => ({ ...be(q), rankinis: true })));
  if (Object.keys(e).length) m.elementai = m.elementai.filter((q) => !e[q.id]?.salinti).map((q) => (e[q.id] ? perkelk(q, e[q.id]) : q)).filter((q) => !q.kartoti || q.kartoti.length);
  if (ne.length) m.elementai = m.elementai.concat(ne.map((q) => ({ ...be(q), rankinis: true })));
  if (netinka.size) m.netinkaRankiniai = [...netinka];
  return m;
}
function perkelk(el, k) {
  const [dx, dy, dz] = [...(k.poslinkis || [0, 0, 0]), 0, 0, 0].slice(0, 3), n = { ...el, rankinis: true };
  if (k.medz) n.medz = k.medz;
  if (k.be && el.kartoti) n.kartoti = el.kartoti.filter((_, i) => !k.be.includes(i));
  if (el.pos) n.pos = [el.pos[0] + dx, el.pos[1] + dy, el.pos[2] + dz];
  if (el.kelias) n.kelias = el.kelias.map((p) => [p[0] + dx, p[1] + dy, p[2] + dz]);
  if (el.plokstuma) n.plokstuma = el.plokstuma.map((p) => [p[0] + dx, p[1] + dy, p[2] + dz]);
  if (el.kontura) n.kontura = el.kontura.map((p) => [p[0] + dx, p[1] + dy]);
  if (el.skyles) n.skyles = el.skyles.map((s) => s.map((p) => [p[0] + dx, p[1] + dy]));
  if (k.kampas) n.kampas = (el.kampas || 0) + k.kampas;
  return n;
}
export const elementoCentras = (el) => {
  if (el.kontura) return [...centras(el.kontura), el.pos?.[2] ?? 0];
  if (el.plokstuma) return [0, 1, 2].map((q) => el.plokstuma.reduce((s, p) => s + p[q], 0) / el.plokstuma.length);
  if (el.kelias) { const a = el.kelias[0], b = el.kelias[el.kelias.length - 1]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; }
  return el.pos || [0, 0, 0];
};

// Kurios elemento kopijos stovi šiame aukšte (tipiniai aukštai dažnai kartojami per dz) → [[nr, [dx,dy,dz,kampas]]…]
export function kopijosAukste(m, el, f) {
  const k = el.kartoti;
  if (el.aukstas != null && (!k || !k.some((q) => q[2]))) return aukstoRaktas(m, el.aukstas) === f ? (k || [[0, 0, 0, 0]]).map((q, i) => [i, q]) : [];
  const z = el.kelias ? Math.min(...el.kelias.map((p) => p[2])) : el.pos?.[2] ?? 0, out = [];
  const kk = k || [[0, 0, 0, 0]]; // be `aukstas` – pagal aukštį z
  for (let i = 0; i < kk.length; i++) { const zz = z + (kk[i][2] || 0); if (zz >= f.z - 0.4 && zz < f.z + f.h - 0.4) out.push([i, kk[i]]); }
  return out;
}
/** Pastato gretasienis: aukštai ir viskas, kas kyla virš jų (stogas, kupolas, stiebas). */
const elementoVirsus = (e) => { let k = 0; for (const q of e.kartoti || []) k = Math.max(k, q[2] || 0); return k + (e.kelias ? Math.max(...e.kelias.map((p) => p[2] || 0)) : (e.pos?.[2] || 0) + (e.dydis?.[2] || 0)); };
export function modelioDezute(m) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const a of m.aukstai) { const d = dezute(a.kontura); x0 = Math.min(x0, d.x0); y0 = Math.min(y0, d.y0); x1 = Math.max(x1, d.x1); y1 = Math.max(y1, d.y1); z0 = Math.min(z0, a.z); z1 = Math.max(z1, a.z + a.h); }
  // stiebai, kupolai ir stogo įranga kyla virš paskutinio aukšto
  for (const e of m.elementai) if (e.sluoksnis !== 'aplinka' && e.rusis !== 'medis' && e.rusis !== 'zmogus') z1 = Math.max(z1, elementoVirsus(e));
  return { x0, y0, x1, y1, z0, z1 };
}
