// Rankinio plano redagavimo veiksmai: gryna logika (modelis, vartotojo įrašas) → pakeistas vartotojo įrašas.
import { aukstoRaktas, aukstoParasas, kopijosAukste } from './modelis.js';
import { plotas, plotasZ, dezute, kertaSave, atstumasIkiAtkarpos, atstumasIkiKrasto, sankirtosPlotas, vidujeArKraste } from './geom.js';

export const TINKLELIS = 0.1;
export const apv = (v, z = TINKLELIS) => +(Math.round(v / z) * z).toFixed(3);
const LIESTI = 0.35; // tiek m nuo linijos – ta pati siena
// Parašas imamas iš NEREDAGUOTO modelio (bazės), todėl veiksmai gauna ir ją
const zyma = (baze, f) => ({ a: f.id, is: aukstoParasas(aukstoRaktas(baze, f.id)) });
const eilute = (o, k) => (o[k] ||= {});

export function keiskKontura(v, baze, aukstai, kontura) {
  if (kontura.length < 3 || plotas(kontura) < 4 || kertaSave(kontura)) return false;
  for (const id of aukstai) eilute(v, 'aukstai')[id] = { is: aukstoParasas(aukstoRaktas(baze, id)), kontura: kontura.map((p) => p.slice()) };
  return true;
}
export const vienodiAukstai = (m, f) => m.aukstai.filter((q) => JSON.stringify(q.kontura) === JSON.stringify(f.kontura)).map((q) => q.id);

// Krašto stūmimas statmenai: grąžina naują kontūrą
export function stumkKrasta(k, i, d) {
  const n = k.length, a = k[i], b = k[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
  return k.map((p, q) => (q === i || q === (i + 1) % n ? [+(p[0] + nx * d).toFixed(3), +(p[1] + ny * d).toFixed(3)] : p));
}
const naujas = (v, sar, baze, f, o) => { const l = (v[sar] ||= []); l.push({ ...o, ...zyma(baze, f) }); };

function keiskZona(v, baze, f, z, k) {
  const n = (v.naujosZonos || []).find((q) => q.id === z.id);
  if (n) Object.assign(n, k); else eilute(v, 'zonos')[z.id] = { ...(v.zonos?.[z.id] || {}), ...k, ...zyma(baze, f) };
}
export const zonosDuomenys = (v, baze, f, z, k) => keiskZona(v, baze, f, z, k);
export function salinkZona(v, baze, f, z) {
  if ((v.naujosZonos || []).some((q) => q.id === z.id)) v.naujosZonos = v.naujosZonos.filter((q) => q.id !== z.id); else keiskZona(v, baze, f, z, { salinti: true });
}

// Elementas (ar viena jo kopija) atskiriamas į savarankišką įrašą ir tada laisvai keičiamas
export function atskirk(v, m, baze, f, id, nr) {
  const n = (v.naujiElementai || []).find((q) => q.id === id); if (n) return n;
  const el = m.elementai.find((q) => q.id === id); if (!el) return null;
  const [dx = 0, dy = 0, dz = 0, dk = 0] = el.kartoti?.[nr] || [], s = (p) => [p[0] + dx, p[1] + dy, ...(p.length > 2 ? [p[2] + dz] : [])], { kartoti, rankinis, ...x } = JSON.parse(JSON.stringify(el));
  if (x.pos) x.pos = s(x.pos); if (x.kelias) x.kelias = x.kelias.map(s); if (x.kontura) x.kontura = x.kontura.map(s); if (x.skyles) x.skyles = x.skyles.map((q) => q.map(s)); if (x.plokstuma) x.plokstuma = x.plokstuma.map(s);
  if (dk) x.kampas = (x.kampas || 0) + dk; x.aukstas = f.id;
  let nid = `${id}~${nr}`; while (m.elementai.some((q) => q.id === nid) || (v.naujiElementai || []).some((q) => q.id === nid)) nid += '*'; x.id = nid;
  const e = eilute(v, 'elementai');
  if (kartoti && kartoti.length > 1) {
    // kopijų numeriai saugomi pagal pradinį (bazės) sąrašą
    const bz = baze.elementai.find((q) => q.id === id)?.kartoti || kartoti, pn = bz.findIndex((q) => (q[0] || 0) === dx && (q[1] || 0) === dy && (q[2] || 0) === dz && (q[3] || 0) === dk);
    e[id] = { ...(e[id] || {}), ...zyma(baze, f), be: [...(e[id]?.be || []), pn] };
  } else e[id] = { ...zyma(baze, f), salinti: true };
  naujas(v, 'naujiElementai', baze, f, x);
  return v.naujiElementai[v.naujiElementai.length - 1];
}
export function pastumk(el, dx, dy) {
  const s = (p) => { p[0] = +(p[0] + dx).toFixed(3); p[1] = +(p[1] + dy).toFixed(3); };
  if (el.pos) s(el.pos); for (const k of ['kelias', 'kontura', 'plokstuma']) if (el[k]) el[k].forEach(s); if (el.skyles) el.skyles.forEach((q) => q.forEach(s));
}
export function salinkElementa(v, m, baze, f, id, nr) { const n = atskirk(v, m, baze, f, id, nr); if (n) v.naujiElementai = v.naujiElementai.filter((q) => q !== n); }

// Patalpos sienos stūmimas: kartu juda gretimų patalpų kraštai, pertvaros ir durys ant tos pačios linijos, o statmenos pertvaros pailgėja
export function stumkSiena(v, m, baze, f, zonaId, i, d) {
  const zz = m.zonos.filter((z) => aukstoRaktas(m, z.aukstas) === f), Z = zz.find((z) => z.id === zonaId); if (!Z || !d) return false;
  const n = Z.kontura.length, a = Z.kontura[i], b = Z.kontura[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.2) return false;
  const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nr = [-u[1], u[0]], nuo = (p) => (p[0] - a[0]) * nr[0] + (p[1] - a[1]) * nr[1], isilg = (p) => (p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1];
  // gretimi kraštai ant tos pačios linijos; ruožas plečiamas, kol apima visus susijungusius (kad neliktų dantų)
  let r0 = 0, r1 = L; const kr = new Map([[Z.id, new Set([i])]]);
  for (let pak = true, s = 0; pak && s < 20; s++) { pak = false;
    for (const z of zz) z.kontura.forEach((p, j) => { const q = z.kontura[(j + 1) % z.kontura.length]; if (kr.get(z.id)?.has(j) || Math.abs(nuo(p)) > LIESTI || Math.abs(nuo(q)) > LIESTI) return; const x0 = Math.min(isilg(p), isilg(q)), x1 = Math.max(isilg(p), isilg(q)); if (x1 - x0 < 0.05 || x1 < r0 + 0.05 || x0 > r1 - 0.05) return; if (!kr.has(z.id)) kr.set(z.id, new Set()); kr.get(z.id).add(j); r0 = Math.min(r0, x0); r1 = Math.max(r1, x1); pak = true; });
  }
  const nauji = [];
  for (const [id, ks] of kr) { const z = zz.find((q) => q.id === id), t = new Set([...ks].flatMap((j) => [j, (j + 1) % z.kontura.length])), k = z.kontura.map((p, j) => (t.has(j) ? [+(p[0] + nr[0] * d).toFixed(3), +(p[1] + nr[1] * d).toFixed(3)] : p)); if (plotas(k) < 0.5 || kertaSave(k) || Math.sign(plotasZ(k)) !== Math.sign(plotasZ(z.kontura)) || dezute(k).w < 0.6 || dezute(k).h < 0.6) return false; nauji.push([z, k]); }
  // išorinė siena keičiama aukšto kontūru, ne patalpa: niekas neišlenda už pastato, neužlipa ant kaimynų ir nepalieka tuščio tarpo
  const vid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (kr.size === 1 && !Z.lauke && atstumasIkiKrasto(vid, f.kontura) < 0.6) return false;
  for (const [z, k] of nauji) {
    if (!z.lauke && k.some((p, j) => p !== z.kontura[j] && !vidujeArKraste(p, f.kontura, 0.05) && vidujeArKraste(z.kontura[j], f.kontura, 0.05))) return false;
    for (const q of zz) { const qk = nauji.find(([w]) => w === q)?.[1] || q.kontura; if (q !== z && sankirtosPlotas(k, qk) > sankirtosPlotas(z.kontura, q.kontura) + 0.05) return false; }
  }
  for (const [z, k] of nauji) keiskZona(v, baze, f, z, { kontura: k });
  const judina = [];
  for (const e of m.elementai) if (['pertvara', 'siena', 'durys', 'langas'].includes(e.rusis) && e.sluoksnis === 'vidus' && e.pos && e.dydis) for (const [kn, [dx = 0, dy = 0, , dk = 0]] of kopijosAukste(m, e, f)) {
    const c = [e.pos[0] + dx, e.pos[1] + dy], kp = (((e.kampas || 0) + dk) * Math.PI) / 180, il = e.dydis[0] >= e.dydis[1], as = il ? [Math.cos(kp), Math.sin(kp)] : [-Math.sin(kp), Math.cos(kp)], pl = Math.max(e.dydis[0], e.dydis[1]) / 2, lyg = Math.abs(as[0] * u[0] + as[1] * u[1]);
    const s = isilg(c); if (s < r0 - 0.4 || s > r1 + 0.4) continue;
    if (lyg > 0.9 ? Math.abs(nuo(c)) <= LIESTI : e.rusis === 'durys' && Math.abs(nuo(c)) <= LIESTI) judina.push([e, kn, 'stumti']);
    else if (lyg < 0.1 && e.rusis !== 'durys') { const g1 = nuo(c) + pl, g0 = nuo(c) - pl; if (Math.abs(g1) <= LIESTI || Math.abs(g0) <= LIESTI) judina.push([e, kn, Math.abs(g1) <= LIESTI ? 1 : -1, il]); }
  }
  for (const [e, kn, kas, il] of judina) { const x = atskirk(v, m, baze, f, e.id, kn); if (kas === 'stumti') pastumk(x, nr[0] * d, nr[1] * d); else { const g = x.dydis[il ? 0 : 1] + kas * d; if (g > 0.15) { x.dydis[il ? 0 : 1] = +g.toFixed(3); pastumk(x, (nr[0] * d) / 2, (nr[1] * d) / 2); } } }
  return true;
}
// Patalpa padalijama pusiau: nauja patalpa, pertvara ir durys
export function padalyk(v, m, baze, f, z, id) {
  const d = dezute(z.kontura), t = 0.12; if (z.kontura.length !== 4 || Math.abs(plotas(z.kontura) - d.w * d.h) > 0.02 * d.w * d.h) return 'Padalyti galima tik stačiakampę patalpą';
  const X = d.w >= d.h, il = X ? d.w : d.h, sk = X ? d.h : d.w; if (il < 2.6 || sk < 1.2) return 'Patalpa per maža dalyti';
  const c = X ? d.cx : d.cy, st = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  keiskZona(v, baze, f, z, { kontura: X ? st(d.x0, d.y0, c - t / 2, d.y1) : st(d.x0, d.y0, d.x1, c - t / 2) });
  const { rankinis, ...zz } = z; naujas(v, 'naujosZonos', baze, f, { ...zz, aukstas: f.id, id: `${z.id}+${id}`, pav: `${z.pav || z.paskirtis} 2`, kontura: X ? st(c + t / 2, d.y0, d.x1, d.y1) : st(d.x0, c + t / 2, d.x1, d.y1) });
  const h = Math.max(2, f.h - 0.35), du = 0.9, a0 = X ? d.y0 : d.x0, liko = sk - du - 0.3, el = (r, s0, s1, dz, hh, md, g) => { const q = (s0 + s1) / 2, w = s1 - s0; naujas(v, 'naujiElementai', baze, f, { id: `${z.id}+${id}-${r}`, rusis: r.startsWith('d') ? 'durys' : 'pertvara', aukstas: f.id, sluoksnis: 'vidus', pos: X ? [c, q, f.z + dz] : [q, c, f.z + dz], dydis: X ? [g, w, hh] : [w, g, hh], medz: md, meta: {} }); };
  el('p1', a0, a0 + liko, 0, h, 'gipsas-baltas', t); el('p2', a0 + liko + du, a0 + sk, 0, h, 'gipsas-baltas', t); el('p3', a0 + liko, a0 + liko + du, 2.1, h - 2.1, 'gipsas-baltas', t); el('d', a0 + liko, a0 + liko + du, 0, 2.1, 'medis-azuolas', 0.05);
  return null;
}
export function atstatykAuksta(v, id) {
  if (v.aukstai) delete v.aukstai[id]; for (const k of ['zonos', 'elementai']) for (const q of Object.keys(v[k] || {})) if (v[k][q].a === id) delete v[k][q]; for (const k of ['naujosZonos', 'naujiElementai']) if (v[k]) v[k] = v[k].filter((q) => q.a !== id);
}
export const yraPakeitimu = (v, id) => !!v && (!!v.aukstai?.[id] || ['zonos', 'elementai'].some((k) => Object.values(v[k] || {}).some((q) => q.a === id)) || ['naujosZonos', 'naujiElementai'].some((k) => (v[k] || []).some((q) => q.a === id)));
export { atstumasIkiAtkarpos };
