// Modelio kūrimas: parametrų tvarkymas, tipo `sukurk`, rankiniai pakeitimai. Gryna logika.
import { tipas } from '../tipai/registras.js';
import { plotas, centras } from './geom.js';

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

// Rankiniai pakeitimai: { aukstai:{id:{kontura,h…}}, zonos:{id:{…, salinti}}, elementai:{id:{poslinkis,kampas,medz,salinti}},
//                        naujosZonos:[…], naujiElementai:[…] }
export function pritaikykVartotojo(m, v) {
  const a = v.aukstai || {}, z = v.zonos || {}, e = v.elementai || {};
  if (Object.keys(a).length) {
    const seni = new Map();
    m.aukstai = m.aukstai.map((f) => {
      if (!a[f.id]) return f;
      seni.set(f.id, f); if (f.nr != null) seni.set(f.nr, f);
      return { ...f, ...a[f.id], rankinis: true };
    });
    // perdangos, kurios sutapo su aukšto kontūru, seka paskui jį
    m.elementai = m.elementai.map((el) => {
      const f = seni.get(el.aukstas);
      if (!f || !el.kontura || !a[f.id].kontura || el.kartoti) return el;
      return Math.abs(plotas(el.kontura) - plotas(f.kontura)) < 0.02 * plotas(f.kontura) ? { ...el, kontura: a[f.id].kontura } : el;
    });
  }
  if (Object.keys(z).length) m.zonos = m.zonos.filter((q) => !z[q.id]?.salinti).map((q) => (z[q.id] ? { ...q, ...z[q.id], rankinis: true } : q));
  if (v.naujosZonos?.length) m.zonos = m.zonos.concat(v.naujosZonos.map((q) => ({ ...q, rankinis: true })));
  if (Object.keys(e).length) m.elementai = m.elementai.filter((q) => !e[q.id]?.salinti).map((q) => (e[q.id] ? perkelk(q, e[q.id]) : q));
  if (v.naujiElementai?.length) m.elementai = m.elementai.concat(v.naujiElementai.map((q) => ({ ...q, rankinis: true })));
  return m;
}
function perkelk(el, k) {
  const [dx, dy, dz] = [...(k.poslinkis || [0, 0, 0]), 0, 0, 0].slice(0, 3), n = { ...el, rankinis: true };
  if (k.medz) n.medz = k.medz;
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
