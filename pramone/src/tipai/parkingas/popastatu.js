// Parkingas po jau sukurtu pastatu: iš modelio pasiima rūsio kontūrą, kolonas, branduolį ir duris, senas vietas pakeičia `rusioParkingas()` rezultatu.
//   import { suParkingu } from '../parkingas/popastatu.js';
//   const m = suParkingu(modelis);            // požeminiai aukštai lieka tie patys, keičiasi jų turinys
// Jei tarp kolonų normalus parkingas netelpa, modelis arba pastate vietų jau daugiau, modelis grąžinamas nepakeistas (`rusioParkingas.pritaikyta === false`), o `m.rusioParkingas.radiniai` paaiškina kodėl.
import { R, kertasi } from './isdestymas.js';
import { rusioParkingas } from './rusys.js';
import { staciakampis } from '../hangaras/statyklis.js';

const dezeEl = (e, k) => { const f = ((e.kampas || 0) + (k[3] || 0)) * Math.PI / 180, c = Math.abs(Math.cos(f)), s = Math.abs(Math.sin(f)), w = (e.dydis[0] * c + e.dydis[1] * s) / 2, h = (e.dydis[0] * s + e.dydis[1] * c) / 2; return R(e.pos[0] + k[0] - w, e.pos[1] + k[1] - h, e.pos[0] + k[0] + w, e.pos[1] + k[1] + h); };
const kart = (e) => e.kartoti || [[0, 0, 0]];
const nuoKrasto = (x, y, k) => { let d = Infinity; k.forEach((a, i) => { const b = k[(i + 1) % k.length], u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v || 1))); d = Math.min(d, Math.hypot(x - a[0] - t * u, y - a[1] - t * v)); }); return d; };

/** Kliūtys rūsyje iš modelio: kolonos [x, y, b, h] ir sienų grupės (branduoliai) kaip stačiakampiai. */
export function rusioKliutys(m, a) {
  const kolonos = [], s = [], durys = [];
  for (const e of m.elementai) { if (!e.pos || !e.dydis || e.kelias) continue; for (const k of kart(e)) { const z = e.pos[2] + k[2]; if (z > a.z + 1.6 || z + e.dydis[2] < a.z + 0.3 || z < a.z - 0.6) continue; const r = dezeEl(e, k), x = (r.x0 + r.x1) / 2, y = (r.y0 + r.y1) / 2;
    if (e.rusis === 'kolona') kolonos.push([x, y, r.x1 - r.x0, r.y1 - r.y0]); else if (e.rusis === 'durys') durys.push([x, y]); else if (['siena', 'pertvara', 'liftas', 'laiptai'].includes(e.rusis) && nuoKrasto(x, y, a.kontura) > 0.7) s.push(r); } }
  for (const b of m.branduoliai || []) if (b.kontura && (b.nuo ?? 0) <= a.nr) s.push(dezeK(b.kontura));
  const iskysos = [];   // laiptinės iškyšose už rūsio sienos – atskiros, nesujungiamos su gretimomis sienomis
  for (const q of m.zonos || []) if (q.aukstas === a.id && ['laiptine', 'tamburas'].includes(q.paskirtis)) { const d = dezeK(q.kontura), pc = [(d.x0 + d.x1) / 2, (d.y0 + d.y1) / 2]; if (nuoKrasto(...pc, a.kontura) < 2 && !(m.branduoliai || []).some((b) => b.kontura && kertasi(dezeK(b.kontura), d, 0.1))) iskysos.push(d); else s.push(d); }
  const gr = []; for (const r0 of s.filter((q) => !iskysos.some((g) => kertasi(g, q, -0.35)))) { let r = { ...r0 }; for (let vis = true; vis;) { vis = false; for (let i = gr.length - 1; i >= 0; i--) if (kertasi(gr[i], r, -0.35)) { const g = gr.splice(i, 1)[0]; r = R(Math.min(r.x0, g.x0), Math.min(r.y0, g.y0), Math.max(r.x1, g.x1), Math.max(r.y1, g.y1)); vis = true; } } gr.push(r); }
  gr.push(...iskysos);
  return { kolonos: kolonos.filter(([x, y]) => !gr.some((g) => x > g.x0 && x < g.x1 && y > g.y0 && y < g.y1)), branduoliai: gr, durys };
}

export function suParkingu(m, param = {}) {
  const A = m.aukstai.filter((a) => a.z < -0.5).sort((x, y) => x.z - y.z); if (!A.length) return m;
  const a = A[A.length - 1], pirmas = m.aukstai.filter((q) => q.z > -0.5).sort((x, y) => x.z - y.z)[0], { kolonos, branduoliai, durys } = rusioKliutys(m, A[0]);
  const isor = durys.map(([x, y]) => { const b = branduoliai.find((g) => x > g.x0 - 0.9 && x < g.x1 + 0.9 && y > g.y0 - 0.9 && y < g.y1 + 0.9); if (!b) return null; const d = [[x - b.x0, -1, 0], [b.x1 - x, 1, 0], [y - b.y0, 0, -1], [b.y1 - y, 0, 1]].sort((p, q) => p[0] - q[0])[0]; return d[0] < 0.5 ? [x + d[1] * 0.9, y + d[2] * 0.9] : null; }).filter(Boolean);
  const ids = new Map(A.map((q) => [q.nr, q.id])), r = rusioParkingas(a.kontura, { lygiai: A.length, z: pirmas ? pirmas.z : 0, aukstis: a.h, kolonos, branduoliai: branduoliai.map((g) => staciakampis(g.x0, g.y0, g.x1, g.y1)), durys: isor.length ? isor : null, sklypas: m.sklypas?.kontura, uzstatyta: pirmas?.kontura, laiptines: 'auto', juosta: true, pamatas: false, perdangos: false, id: (nr) => ids.get(nr) || `a${nr}`, ...param });
  if (!r.vietu) return { ...m, rusioParkingas: { ...r, pritaikyta: false } };
  // pastato rūsyje jau telpa daugiau – jis paliekamas
  const buvo = m.elementai.filter((e) => e.rusis === 'vieta' && e.pos).reduce((n, e) => n + kart(e).filter((k) => e.pos[2] + k[2] < (pirmas ? pirmas.z : 0) - 0.5).length, 0);
  if (r.vietu < buvo && !param.visada) return { ...m, rusioParkingas: { ...r, pritaikyta: false, radiniai: [...r.radiniai, { lygis: 'info', kodas: 'R-PALIKTAS', tekstas: `Paliktas pastato rūsio išdėstymas: jame ${buvo} vietos, perdėliojus būtų ${r.vietu}.`, vieta: null }] } };
  // seno rūsio turinys: vietos, automobiliai, rampos, perimetro sienos – po vieną `kartoti` egzempliorių
  const zr = A[0].z - 1, virs = pirmas ? pirmas.z : 0, SEN = ['vieta', 'automobilis', 'zenklas'], el = [], ribos = r.kontura.map((q) => q[0]), rY = r.kontura.map((q) => q[1]), dz0 = R(Math.min(...ribos), Math.min(...rY), Math.max(...ribos), Math.max(...rY));
  const e = r.isvaziavimas, sk = m.sklypas?.kontura, krY = sk ? Math.max(...sk.map((q) => q[1])) : dz0.y1, kelY = Math.abs(e.kryptis[1]) > 0.5 && e.kryptis[1] > 0, juosta = kelY ? R(e.taskas[0] - r.rampa.plotis / 2 - 0.6, e.taskas[1] - r.rampa.ilgis - 0.6, e.taskas[0] + r.rampa.plotis / 2 + 0.6, krY + 2) : null;
  const lauke = [juosta, dezeK(r.anga), ...r.laiptines.map((l) => { const d = dezeK(l.kontura); return R(d.x0 - 0.5, d.y0 - 0.5, d.x1 + 0.5, d.y1 + 0.5); })].filter(Boolean), palik = (o, f) => { const k = kart(o).filter(f); if (k.length === kart(o).length) el.push(o); else if (k.length) el.push(ziedas(o, k)); };
  for (const o of m.elementai) {
    if (o.rusis === 'rampa' && o.kelias && Math.min(...o.kelias.map((q) => q[2])) < virs - 0.5) continue;
    if (!o.pos) { el.push(o); continue; } const z = (k) => o.pos[2] + k[2], rusy = (k) => z(k) > zr && z(k) < virs - 0.5;
    if (SEN.includes(o.rusis)) palik(o, (k) => !rusy(k) && !(o.sluoksnis === 'aplinka' && lauke.some((q) => kertasi(q, dezeEl(o, k)))));
    else if (o.rusis === 'siena' && o.sluoksnis === 'konstrukcija' && o.dydis) palik(o, (k) => { if (!rusy(k)) return true; const d = dezeEl(o, k); return nuoKrasto((d.x0 + d.x1) / 2, (d.y0 + d.y1) / 2, a.kontura) > 0.7; });
    else if (o.rusis === 'sviestuvas' && o.dydis) palik(o, (k) => !rusy(k) || branduoliai.some((g) => kertasi(g, dezeEl(o, k), -0.1)));
    else if (o.rusis === 'perdanga' && o.kontura && r.skylesPerdangoms.length) { const t = (k) => z(k) + (o.storis || 0), pj = kart(o).filter((k) => t(k) > A[0].z + 0.5 && t(k) < virs + 0.6); if (pj.length) { const kiti = kart(o).filter((k) => !pj.includes(k)), telpaSk = r.skylesPerdangoms.filter((q) => q.every((t2) => nuoKrasto(t2[0], t2[1], o.kontura) < 0.01 || tasV(t2, o.kontura))); if (kiti.length) el.push(ziedas(o, kiti)); el.push({ ...ziedas(o, pj), id: o.id + '-r', skyles: [...(o.skyles || []), ...telpaSk] }); } else el.push(o); }
    else if (o.sluoksnis === 'aplinka' && o.dydis) palik(o, (k) => !lauke.some((q) => kertasi(q, dezeEl(o, k))));
    else el.push(o);
  }
  const rus = new Set(A.map((q) => q.id)), nauji = new Map(r.aukstai.map((q) => [q.id, q]));
  return { ...m, rusioParkingas: { ...r, pritaikyta: true }, elementai: [...el, ...r.elementai], zonos: [...m.zonos.filter((q) => !(rus.has(q.aukstas) && q.paskirtis === 'parkingas')), ...r.zonos],
    aukstai: m.aukstai.map((q) => { const n = nauji.get(q.id); return n ? { ...q, kontura: n.kontura, skyles: [...(q.skyles || []), ...n.skyles] } : q; }),
    sklypas: m.sklypas && { ...m.sklypas, ivaziavimai: kelY ? [[e.taskas[0], krY]] : m.sklypas.ivaziavimai, uzimta: [...(m.sklypas.uzimta || []), ...lauke.map((q) => staciakampis(q.x0, q.y0, q.x1, q.y1))] },
    ...(m.rysiai ? { rysiai: rysiai(m, r, rus) } : {}),
    ...(m.rodikliai ? { rodikliai: m.rodikliai.map((q) => (q[0] === 'Vietos po žeme' ? [q[0], String(r.vietu)] : q)) } : {}) };
}
const dezeK = (k) => R(Math.min(...k.map((q) => q[0])), Math.min(...k.map((q) => q[1])), Math.max(...k.map((q) => q[0])), Math.max(...k.map((q) => q[1])));
const tasV = (t, k) => { let v = false; for (let i = 0, j = k.length - 1; i < k.length; j = i++) if ((k[i][1] > t[1]) !== (k[j][1] > t[1]) && t[0] < (k[j][0] - k[i][0]) * (t[1] - k[i][1]) / (k[j][1] - k[i][1]) + k[i][0]) v = !v; return v; };
/** Tas pats elementas su kitu kartojimų sąrašu: pirmas kartojimas – [0,0,0]. */
const ziedas = (o, k) => { const [x, y, z, g = 0] = k[0]; return { ...o, pos: [o.pos[0] + x, o.pos[1] + y, o.pos[2] + z], kampas: (o.kampas || 0) + g, kartoti: k.map((q) => [q[0] - x, q[1] - y, q[2] - z, (q[3] || 0) - g]) }; };
/** Patalpų ryšiai: vietoj senų saugyklos zonų – nauja, prie jos – laiptinės ir laukas (−1 lygyje – per rampą). */
function rysiai(m, r, rus) {
  const o = { ...m.rysiai }, senos = new Set(m.zonos.filter((q) => rus.has(q.aukstas) && q.paskirtis === 'parkingas').map((q) => q.id));
  r.aukstai.forEach((a, i) => { const zn = r.zonos.filter((q) => q.aukstas === a.id), p = zn.find((q) => q.paskirtis === 'parkingas').id, v = (q) => (senos.has(q) ? p : q), pr = (m.rysiai[a.id] || []).map((q) => q.map(v)).filter(([x, y]) => x !== y); o[a.id] = [...pr, ...zn.filter((q) => q.id !== p).map((q) => [p, q.id]), ...(i === r.aukstai.length - 1 ? [['LAUKAS', p], ...zn.filter((q) => q.id !== p).map((q) => ['LAUKAS', q.id])] : [])]; });
  return o;
}
