// Fasado dalys iš tos pačios geometrijos, kurią rodo 3D: langų plotas kiekiams ir angos brėžiniams.
import { fasadoDalys } from '../fasadai/sistemos.js';
import { raktas } from './matas.js';
import { ikiAtkarpos, staciakampis } from './geom.js';
const kes = new Map(), stiklas = (m) => /^stikl/.test(raktas(m)) && !/emal/.test(raktas(m));
/** Krašto dalys: [{ x0, x1, y0, y1, z, medz, rusis }], rusis: stiklas | emalis | kita. null – sistema be gryno aprašo. */
export function krastoDalys(f, { ilgis, h, i }) {
  const p = f.param || {}, k = `${f.sistema}|${f.medz}|${f.modulis}|${JSON.stringify(p.angos ? 0 : p)}|${ilgis.toFixed(3)}|${h.toFixed(3)}` + (p.angos ? `|${f.id}|${i}|${JSON.stringify(p.angos[i] || 0)}` : ''); if (kes.has(k)) return kes.get(k);
  let r = null;
  if (Array.isArray(p.angos)) { r = [{ x0: 0, x1: ilgis, y0: 0, y1: h, z: 0.2, medz: f.medz, rusis: 'kita' }]; for (const a of p.angos[i] || []) { if (a.x < -0.01 || a.x + a.w > ilgis + 0.01) continue; const y0 = a.sill || 0; r.push({ x0: a.x, x1: a.x + a.w, y0, y1: y0 + a.h, z: 0.25, medz: a.rusis === 'durys' ? 'durys' : 'stiklas', rusis: a.rusis === 'durys' ? 'durys' : 'stiklas' }); const n = a.rusis === 'durys' ? 1 : a.rusis === 'vitrina' ? Math.max(1, Math.round(a.w / 1.5)) : a.rusis === 'balkono' ? (a.w > 2.4 ? 3 : 2) : a.w > 1.7 ? 2 : 1; for (let j = 1; j < n; j++) r.push({ x0: a.x + a.w * j / n - 0.027, x1: a.x + a.w * j / n + 0.027, y0, y1: y0 + a.h, z: 0.26, medz: p.remas, rusis: 'kita' }); } }
  else { const d = fasadoDalys(f.sistema, { ilgis, h, i }, f); if (d.length) r = d.filter((q) => !q.geomId && !q.kampas).map((q) => ({ x0: q.pos[0] - q.dydis[0] / 2, x1: q.pos[0] + q.dydis[0] / 2, y0: q.pos[1], y1: q.pos[1] + q.dydis[1], z: q.pos[2] + q.dydis[2] / 2, medz: q.medz, rusis: stiklas(q.medz) ? 'stiklas' : /emal/.test(raktas(q.medz)) ? 'emalis' : 'kita' })).sort((a, b) => a.z - b.z); }
  if (kes.size > 3000) kes.clear(); kes.set(k, r); return r;
}
/** Langų ir vitrinų plotas krašte su rėmu (po 5 cm iš kiekvienos stiklo pusės), m². null – nežinoma. */
export function langaiKraste(f, kr) { const d = krastoDalys(f, kr); if (!d) return null; const p = f.param?.angos ? 0 : 0.1; return Math.min(kr.ilgis * kr.h, d.filter((q) => q.rusis === 'stiklas').reduce((s, q) => s + (q.x1 - q.x0 + p) * (q.y1 - q.y0 + p), 0)); }
const sienos = new WeakMap();
function sienuSarasas(m) {
  if (sienos.has(m)) return sienos.get(m); const S = []; for (const e of m.elementai || []) { if ((e.rusis !== 'siena' && e.rusis !== 'pertvara') || e.sluoksnis === 'aplinka' || /stikl/.test(raktas(e.medz))) continue; for (const [dx = 0, dy = 0, dz = 0, kk = 0] of e.kartoti || [[0, 0, 0]]) { if (e.kelias) { const h = e.dydis?.[1] || 3; for (let i = 1; i < e.kelias.length; i++) S.push([[e.kelias[i - 1][0] + dx, e.kelias[i - 1][1] + dy], [e.kelias[i][0] + dx, e.kelias[i][1] + dy], (e.kelias[0][2] || 0) + dz, (e.kelias[0][2] || 0) + dz + h]); } else if (e.pos && e.dydis) { const q = staciakampis(e.pos[0] + dx, e.pos[1] + dy, e.dydis[0], e.dydis[1], (e.kampas || 0) + kk), v = (a, b) => [(q[a][0] + q[b][0]) / 2, (q[a][1] + q[b][1]) / 2], il = e.dydis[0] >= e.dydis[1]; S.push([il ? v(0, 3) : v(0, 1), il ? v(1, 2) : v(3, 2), e.pos[2] + dz, e.pos[2] + dz + e.dydis[2]]); } } }
  sienos.set(m, S); return S;
}
/** Kiek fasado krašto (0…1) už apdailos jau turi sieną modelyje. Tikrinama kas ~1 m ketvirtyje ir viduryje aukšto. */
export function sienosUzFasado(m, aukstai) {
  const S = sienuSarasas(m);
  let yra = 0, viso = 0; for (const a of aukstai) { const k = a.kontura || []; for (const t of [0.25, 0.5]) { const z = a.z + a.h * t, C = S.filter((s) => s[2] < z && s[3] > z); for (let i = 0; i < k.length; i++) { const p = k[i], q = k[(i + 1) % k.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L)); for (let j = 0; j < n; j++) { const u = (j + 0.5) / n, c = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; viso += L / n; if (C.some((s) => ikiAtkarpos(c, s[0], s[1]) < 0.45 && Math.abs((q[0] - p[0]) * (s[1][0] - s[0][0]) + (q[1] - p[1]) * (s[1][1] - s[0][1])) > 0.9 * L * Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]))) yra += L / n; } } } } return viso ? yra / viso : 0;
}
