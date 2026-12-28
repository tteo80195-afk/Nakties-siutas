// Vidaus įranga, šviesa, grindys ir pamatai. Gryna logika: baldai dedami palei patalpos vidurio liniją, vienodi viename aukšte – vienas elementas su `kartoti`.
import { KF } from './konstrukcija.js';
import { praplesk } from '../../aplinka/isdestymas.js';
import { plotas } from './formos.js';

/** Bendros atviros erdvės: skaičiuojamos kaip holai, o darbo vietos jose – pagal pavadinimą. */
export const BENDROS = 'holas';

// pirmas aukštas: priimamasis – prie įėjimo, toliau į abi puses – vis kita paskirtis; kai jos baigiasi, vardas kartojamas su numeriu
const PIRMAS = [['kavine', 'Kavinė', true], ['laukiamasis', 'Laukiamasis', true], ['paroda', 'Parodų erdvė', true], [BENDROS, 'Bendradarbystės erdvė', true, 'biurai'], ['posedziai', 'Konferencijų salė', false], [BENDROS, 'Skaitykla', true, 'skaitykla'], ['prekyba', 'Parduotuvė', true], ['sportas', 'Sporto salė', false], ['restoranas', 'Restoranas', true], ['posedziai', 'Mokymų salė', false], [BENDROS, 'Kūrybinė erdvė', true, 'paroda'], ['poilsis', 'Poilsio erdvė', true]];
/** Pirmo aukšto patalpų eilė: centrai – patalpų vidurio taškai, įėjimas – pietuose (didžiausias y). */
export function pirmasAukstas(centrai) {
  const n = centrai.length, cx = centrai.reduce((s, q) => s + q[0], 0) / n, v = (q) => q[1] - 0.3 * Math.abs(q[0] - cx); let e = 0; centrai.forEach((q, i) => { if (v(q) > v(centrai[e]) + 0.01) e = i; });
  const R = Array(n), kiek = new Map(); R[e] = ['vestibiulis', 'Priimamasis', true, 'laukiamasis']; for (let j = 1; j < n; j++) { const i = (e + (j % 2 ? 1 : -1) * Math.ceil(j / 2) + n * 2) % n, [p, pav, op, bl] = PIRMAS[(j - 1) % PIRMAS.length], k = (kiek.get(pav) || 0) + 1; kiek.set(pav, k); R[i] = [p, k > 1 ? `${pav} ${k}` : pav, op, bl]; } return R;
}
/** Patalpa i-toje vietoje: [paskirtis, vardas, atvira, baldai]. */
export const patalpa = (P, i, nr, pirm) => { if (pirm) return pirm[i % pirm.length]; const [p, v, op, bl] = P.patalpos[i % P.patalpos.length]; return [p, `${v} ${nr}`, op, bl]; };

const ap = (v) => Math.round(v * 1000) / 1000, DEG = 180 / Math.PI;
// modelis: [ilgis palei patalpą, gylis, aukštis], žingsnis, medžiaga; žmonių – vienas kas `zm` vietų
const RINK = {
  biurai: ['ateitis-stalai', 3.3, 3.0, 1.2, 4.5, 'balta', 3], posedziai: ['ateitis-posedis', 4.2, 2.6, 1.1, 5.6, 'medis-azuolas', 2], laboratorija: ['ateitis-laboratorija', 3.0, 2.4, 1.9, 4.2, 'balta', 3],
  poilsis: ['ateitis-sofos', 3.4, 2.8, 0.85, 5.2, 'audinys-pilkas', 2], laukiamasis: ['ateitis-sofos', 3.4, 2.8, 0.85, 6, 'audinys-melynas', 2], vestibiulis: ['ateitis-sofos', 3.4, 2.8, 0.85, 7.5, 'audinys-pilkas', 2], apzvalga: ['ateitis-sofos', 3.4, 2.8, 0.85, 6.4, 'audinys-melynas', 1],
  kavine: ['ateitis-staliukai', 3.6, 2.2, 0.9, 4.2, 'medis-azuolas', 2], 'kavine-lauko': ['ateitis-staliukai-lauko', 3.0, 2.2, 0.9, 4.2, 'medis-azuolas', 2], restoranas: ['ateitis-staliukai', 3.6, 2.2, 0.9, 4, 'medis-azuolas', 2], paroda: ['ateitis-eksponatas', 2.2, 2.2, 3, 5.5, 'balta', 1], skaitykla: ['ateitis-skaitykla', 3.4, 3.0, 1.45, 4.8, 'medis-azuolas', 2], prekyba: ['ateitis-prekes', 3.0, 2.6, 1.45, 4.4, 'medis-azuolas', 2], sportas: ['ateitis-sportas', 3.2, 2.3, 1.5, 4.2, 'juoda', 2], sodas: ['ateitis-lysve', 3, 1.4, 1.2, 4.6, 'lapija', 2], kambarys: ['ateitis-lova', 2.6, 3.0, 1.1, 99, 'audinys-pilkas', 0],
};
const viduj = ([x, y], k) => { let r = false; for (let i = 0, j = k.length - 1; i < k.length; j = i++) if (k[i][1] > y !== k[j][1] > y && x < (k[j][0] - k[i][0]) * (y - k[i][1]) / (k[j][1] - k[i][1]) + k[i][0]) r = !r; return r; };
const ilgiai = (k) => { const s = [0]; for (let i = 1; i < k.length; i++) s.push(s[i - 1] + Math.hypot(k[i][0] - k[i - 1][0], k[i][1] - k[i - 1][1])); return s; };
const ties = (k, s, u) => { const t = u * s.at(-1); let i = 1; while (i < s.length - 1 && s[i] < t) i++; const w = (t - s[i - 1]) / (s[i] - s[i - 1] || 1); return [k[i - 1][0] + (k[i][0] - k[i - 1][0]) * w, k[i - 1][1] + (k[i][1] - k[i - 1][1]) * w]; };

/** o – išorinė patalpos linija, v – vidinė, abi ta pačia kryptimi. Nesutelpantys baldai nededami. */
export function baldai(K, aukstas, paskirtis, o, v, z) {
  const r = RINK[paskirtis]; if (!r || o.length < 2 || v.length < 1) return 0; const [modelis, L, G, h, zing, medz, zm] = r, so = ilgiai(o), sv = v.length > 1 ? ilgiai(v) : [0], V = (u) => (v.length > 1 && sv.at(-1) > 0.01 ? ties(v, sv, u) : v[0]);
  const vid = (u) => { const a = ties(o, so, u), b = V(u); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1])]; }, tas = Array.from({ length: 9 }, (_, i) => vid(i / 8)), I = ilgiai(tas).at(-1); if (I < L + 0.7) return 0;
  const n = Math.max(1, Math.floor((I - 0.4) / zing)); let kiek = 0; K.vieta ||= new Map();
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, p = vid(u), a = vid(Math.max(0, u - 0.04)), b = vid(Math.min(1, u + 0.04)); if (p[2] < G + 0.75) continue; const kam = ap(Math.atan2(b[1] - a[1], b[0] - a[0]) * DEG), key = aukstas + '|' + modelis + '|' + medz; if (!K.vieta.has(key)) K.vieta.set(key, { aukstas, modelis, medz, d: [L, G, h], l: [] }); K.vieta.get(key).l.push([ap(p[0]), ap(p[1]), ap(z), kam, Math.max(0, (I / n - L) / 2 - 0.2), Math.max(0, (p[2] - G) / 2 - 0.3)]); /* laisva vieta palei ir skersai – pasislinkti nuo kolonos */ kiek++;
    if (zm && (i + Math.round(Math.abs(p[0]) + z)) % (zm * (K.zmoniu || 1)) === 0) { const c = Math.cos(kam / DEG), s = Math.sin(kam / DEG), dx = L / 2 + 0.45, dy = (i % 2 ? 1 : -1) * 0.5; if (I / n > L + 1.3) K.deze('zmogus', 'vidus', 'figuros', p[0] + c * dx - s * dy, p[1] + s * dx + c * dy, z, 0.5, 0.5, 1.75, { modelis: 'zmogus', kampas: ap(kam + 90 + i * 70), aukstas, meta: { vaizdui: { nr: (i * 5 + Math.round(z)) % 12 } } }); } }
  return kiek;
}
/** Surinktus baldus paverčia elementais: vienas elementas aukštui ir modeliui. */
export function baigtiBaldus(K) {
  // baldas ar žmogus kolonos vietoje nededamas
  const kol = []; for (const e of K.elementai) if (e.rusis === 'kolona' && e.kelias?.length > 1) { const r = (+(/\d+/.exec(e.profilis) || [500])[0]) / 2000; for (const d of e.kartoti || [[0, 0, 0]]) for (let i = 1; i < e.kelias.length; i++) { const a = e.kelias[i - 1], b = e.kelias[i]; kol.push([a[0] + d[0], a[1] + d[1], a[2] + d[2], b[0] + d[0], b[1] + d[1], b[2] + d[2], r]); } }
  // santvarų aukšte baldai nestovi po įstrižainėmis
  for (const e of K.elementai) if (e.meta?.radialine && Math.abs(e.kelias[0][2] - e.kelias[1][2]) > 1) { const [a, b] = e.kelias, n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.6)), z = Math.min(a[2], b[2]); for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, y = a[1] + (b[1] - a[1]) * i / n; if (a[2] + (b[2] - a[2]) * i / n - z < 2.3) kol.push([x, y, z, x, y, z + 3, 0.4]); } }
  const lent = new Map(), ties1 = (z) => { const r = ap(z); if (!lent.has(r)) lent.set(r, kol.filter((q) => q[2] <= z + 0.6 && q[5] > z + 0.6).map((q) => { const u = (z + 0.6 - q[2]) / (q[5] - q[2]); return [q[0] + (q[3] - q[0]) * u, q[1] + (q[4] - q[1]) * u, q[6]]; })); return lent.get(r); };
  const kliudo = (x, y, z, k, L, G) => { const c = Math.cos(k / DEG), s = Math.sin(k / DEG); return ties1(z).some(([a, b, r]) => { const dx = a - x, dy = b - y; return Math.max(Math.abs(dx * c + dy * s) - L / 2, Math.abs(-dx * s + dy * c) - G / 2) < r + 0.08; }); };
  // baldas, kliudantis koloną, pirmiausia pasislenka savo laisvoje vietoje; tik nerandant vietos – nededamas
  const PASL = []; for (const a of [0, 0.5, -0.5, 1, -1]) for (const b of [0, 0.5, -0.5, 1, -1]) PASL.push([a, b, Math.abs(a) + Math.abs(b)]); PASL.sort((m, q) => m[2] - q[2]);
  for (const v of (K.vieta || new Map()).values()) v.l = v.l.flatMap((q) => { const c = Math.cos(q[3] / DEG), s = Math.sin(q[3] / DEG); for (const [a, b] of PASL) { const dx = a * q[4], dy = b * q[5], x = ap(q[0] + dx * c - dy * s), y = ap(q[1] + dx * s + dy * c); if (!kliudo(x, y, q[2], q[3], v.d[0] - 0.5, v.d[1] - 0.4)) return [[x, y, q[2], q[3]]]; } return []; });
  // ir baldo viduje žmogus nestovi
  const bz = new Map(); for (const v of (K.vieta || new Map()).values()) for (const q of v.l) { const r = Math.round(q[2] * 10); if (!bz.has(r)) bz.set(r, []); bz.get(r).push([q[0], q[1], Math.cos(q[3] / DEG), Math.sin(q[3] / DEG), v.d[0] / 2, v.d[1] / 2]); }
  const ties2 = (e) => (bz.get(Math.round(e.pos[2] * 10)) || []).some(([a, b, c, s, L, G]) => { const dx = e.pos[0] - a, dy = e.pos[1] - b; return Math.abs(dx * c + dy * s) < L + 0.12 && Math.abs(-dx * s + dy * c) < G + 0.12; });
  K.elementai = K.elementai.filter((e) => e.rusis !== 'zmogus' || e.sluoksnis === 'aplinka' || (!kliudo(e.pos[0], e.pos[1], e.pos[2], 0, 0.4, 0.4) && !ties2(e)));
  for (const { aukstas, modelis, medz, d, l } of (K.vieta || new Map()).values()) { if (!l.length) continue; const [x, y, z, k] = l[0]; K.deze('baldas', 'vidus', medz, x, y, z, d[0], d[1], d[2], { modelis, kampas: k, aukstas, kartoti: l.map((q) => [ap(q[0] - x), ap(q[1] - y), ap(q[2] - z), ap(q[3] - k)]) }); }
  // greta stovintys žmonės rengiasi skirtingai (12 figūrų)
  const zm = new Map(); for (const e of K.elementai) { if (e.rusis !== 'zmogus' || !e.pos || e.meta?.vaizdui?.nr == null) continue; const r = Math.round(e.pos[2]); if (!zm.has(r)) zm.set(r, []); const l = zm.get(r), uz = new Set(l.filter((q) => Math.hypot(q[0] - e.pos[0], q[1] - e.pos[1]) < 14).map((q) => q[2])); let nr = ((e.meta.vaizdui.nr % 12) + 12) % 12; for (let i = 0; i < 12 && uz.has(nr); i++) nr = (nr + 5) % 12; e.meta.vaizdui.nr = nr; l.push([e.pos[0], e.pos[1], nr]); }
  lubuDetales(K); K.vieta = new Map();
}
const VIDURYS = {
  vestibiulis: [['laukiamasis', 'Vestibiulis'], ['kavine', 'Vestibiulis'], ['vestibiulis', 'Vestibiulis'], ['paroda', 'Vestibiulis']],
  biurai: [['biurai', 'Bendradarbystės erdvė'], ['poilsis', 'Kavos ir susitikimų zona'], ['biurai', 'Projektų erdvė'], ['skaitykla', 'Skaitykla']],
  laboratorijos: [['biurai', 'Duomenų analizės erdvė'], ['poilsis', 'Kavos ir susitikimų zona'], ['biurai', 'Tyrėjų darbo erdvė'], ['skaitykla', 'Skaitykla']],
  viesbutis: [['poilsis', 'Aukšto svetainė'], ['kavine', 'Pusryčių zona'], ['skaitykla', 'Skaitykla'], ['kavine', 'Arbatos zona']],
  apzvalga: [['sodas', 'Žiemos sodas'], ['poilsis', 'Svetainė'], ['sodas', 'Žiemos sodas'], ['skaitykla', 'Skaitykla']],
};
const KOR = 2.2;
/** Erdvė tarp fasado patalpų ir branduolio: 2,2 m koridorius aplink branduolį, likusi dalis – atviros darbo ir poilsio erdvės. Grąžina false, kai netelpa. */
export function vidurys(K, id, paskirtis, nr, kilpa, br, c, z, sektoriai) {
  const zn = VIDURYS[paskirtis], xs = br.map((q) => q[0]), ys = br.map((q) => q[1]), a0 = Math.min(...xs) - KOR, a1 = Math.max(...xs) + KOR, b0 = Math.min(...ys) - KOR, b1 = Math.max(...ys) + KOR;
  // koridoriaus kontūro kampai – ant tų pačių spindulių per branduolio kampus, kad sektoriai tiksliai sutaptų
  const kor = br.map(([x, y]) => { const dx = x - c[0], dy = y - c[1], m = Math.min(Math.abs((dx > 0 ? a1 - c[0] : c[0] - a0) / dx), Math.abs((dy > 0 ? b1 - c[1] : c[1] - b0) / dy)); return [ap(c[0] + dx * m), ap(c[1] + dy * m)]; });
  if (!zn || kor.some((q) => !viduj(q, kilpa))) return false; const nuo = (q) => { let d = 1e9; for (let i = 0; i < kilpa.length; i++) { const a = kilpa[i], b = kilpa[(i + 1) % kilpa.length], ex = b[0] - a[0], ey = b[1] - a[1], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * ex + (q[1] - a[1]) * ey) / (ex * ex + ey * ey || 1))); d = Math.min(d, Math.hypot(q[0] - a[0] - t * ex, q[1] - a[1] - t * ey)); } return d; };
  if (Math.min(...kor.map(nuo)) < 0.6) return false; let maks = 0; for (let i = 0; i < 4; i++) { const p = kor[i], q = kor[(i + 1) % 4]; maks = Math.max(maks, nuo([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2])); } if (maks < 2.6) return false;
  sektoriai(kor, br, c).forEach((s) => K.zona(id, 'koridorius', 'Koridorius', s, { atvira: true }));
  sektoriai(kilpa, kor, c).forEach((s, i) => { const [p, v] = zn[(i + nr) % 4]; /* tieZmones – erdvė to paties aukšto darbuotojams: evakuacijai skaičiuojama, liftams – ne */ K.zona(id, paskirtis === 'vestibiulis' ? 'vestibiulis' : BENDROS, paskirtis === 'vestibiulis' ? v : `${v} ${nr}`, s, { atvira: true, tieZmones: true });
    // baldai: išorinė linija – kilpos dalis, vidinė – koridoriaus kraštinė
    const g = kor.map((q) => s.findIndex((e) => Math.hypot(e[0] - q[0], e[1] - q[1]) < 0.01)).filter((j) => j >= 0); if (g.length !== 2) return; const n = s.length, j0 = (g[1] - g[0] + n) % n === 1 ? g[1] : g[0], sar = Array.from({ length: n - 2 }, (_, e) => s[(j0 + 1 + e) % n]), v0 = s[(j0 - 1 + n) % n], v1 = s[j0]; baldai(K, id, p, sar, [v1, v0], z); });
  return true;
}
/** Lubų šviesos linija palei uždarą ar atvirą liniją. */
export function lubuSviesa(K, linija, z, aukstas, medz = 'sviesa-balta', plotis = 0.12) { if (linija.length > 1) K.el('sviestuvas', 'iranga', medz, { kelias: linija.map((q) => [ap(q[0]), ap(q[1]), ap(z)]), dydis: [plotis, 0.05], aukstas }); }

/** Kabančios lubų detalės virš baldų: medinės plokštės virš sofų, sugėrikliai su šviesa virš stalų, šviesos žiedai aukštuose vestibiuliuose. */
const LUBOS = { 'ateitis-sofos': ['medis', 3.2, 2.5], 'ateitis-skaitykla': ['medis', 3.2, 2.5], 'ateitis-stalai': ['stalai', 3.1, 1.7], 'ateitis-posedis': ['stalai', 3.1, 1.2] };
function lubuDetales(K) {
  const auk = new Map(K.aukstai.map((a) => [a.id, a]));
  for (const e of K.elementai.filter((q) => q.rusis === 'baldas' && LUBOS[q.modelis])) { const a = auk.get(e.aukstas); if (!a?.h || a.paskirtis === 'terasa' || e.meta?.lauke) continue; /* po kupolu lubų nėra */ let [r, L, W] = LUBOS[e.modelis]; const auksta = a.h > 5; if (auksta && r === 'medis') { r = 'ziedas'; L = W = 2.7; }
    const z = auksta ? Math.min(4.2, a.h - 1.6) : 3.0, v = ap(a.h - 0.25 - z); if (v < 0.25) continue;
    K.deze('sviestuvas', 'iranga', r === 'medis' ? 'medis-azuolas' : 'sviesa-silta', e.pos[0], e.pos[1], e.pos[2] + z, L, W, v, { modelis: 'ateitis-lubos', kampas: e.kampas, aukstas: e.aukstas, kartoti: e.kartoti, meta: { vaizdui: { r } } }); }
}

const GRINDYS = { biurai: 'kilimas-smelio', viesbutis: 'kilimas-smelio', apzvalga: 'medis-azuolas', laboratorijos: 'terrazzo' };
/** Antro ir aukštesnių aukštų grindų danga: 20 mm, su angomis atriumui ir branduoliams; vienodi aukštai – vienas elementas. */
export function grindys(K) {
  const g = new Map(), T = (k) => (plotas(k) > 0 ? k : [...k].reverse());
  for (const a of K.aukstai) { if (a.nr < 2) continue; const kont = praplesk(T(a.kontura), -0.3).map((q) => q.map(ap)), sk = [...(a.skyles || []).map((s) => praplesk(T(s), 0.12).map((q) => q.map(ap))), ...K.branduoliai.filter((b) => viduj([(b.kontura[0][0] + b.kontura[2][0]) / 2, (b.kontura[0][1] + b.kontura[2][1]) / 2], a.kontura)).map((b) => T(b.kontura))], md = GRINDYS[a.paskirtis] || 'terrazzo', r = md + JSON.stringify([kont, sk]); if (!g.has(r)) g.set(r, { a, kont, sk, md, z: [] }); g.get(r).z.push(a.z); }
  for (const { a, kont, sk, md, z } of g.values()) K.el('perdanga', 'vidus', md, { kontura: kont, ...(sk.length ? { skyles: sk } : {}), pos: [kont[0][0], kont[0][1], z[0]], storis: 0.03, aukstas: a.id, kartoti: z.map((q) => [0, 0, ap(q - z[0])]), meta: { grindys: true } });
}

// zonų danga ant bendrų grindų: ąžuolas, kur geriama kava, kilimas, kur dirbama tyliai; ir ąžuolo lamelių lubos aukštame vestibiulyje
const DANGOS = [[/^Dangaus sodas|sodas$/, null], [/^(Kavinė|Restoranas|Parduotuvė|Kavos ir|Poilsio|Pusryčių|Arbatos|Aukšto svetainė|Bendradarbių svetainė)/, 'medis-azuolas'], [/^(Konferencijų|Mokymų|Pasitarimų|Seminarų|Sporto|Skaitykla)/, 'kilimas'], [/^(Bendradarbystės|Kūrybin)/, 'kilimas-smelio']];
export function zonuDangos(K) {
  const auk = new Map(K.aukstai.map((a) => [a.id, a])), maza = (k, d) => { const S = plotas(k), r = praplesk(k, -d).map((q) => q.map(ap)), s = plotas(r); return s > 0.3 * S && s > 6 ? r : null; };
  for (const z of K.zonos) { const a = auk.get(z.aukstas); if (!a) continue; const md = DANGOS.find(([re]) => re.test(z.pav))?.[1];
    if (md && md !== (a.nr > 1 ? GRINDYS[a.paskirtis] : 0)) { const k = maza(z.kontura, 0.12); if (k) K.el('danga', 'vidus', md, { kontura: k, pos: [k[0][0], k[0][1], ap(a.z + 0.03)], storis: 0.012, aukstas: a.id }); }
    if (a.h > 5.4 && z.pav === 'Vestibiulis') { const k = maza(z.kontura, 0.8), v = a.z + a.h, pl = K.elementai.find((e) => e.rusis === 'perdanga' && e.sluoksnis === 'konstrukcija' && e.storis && (e.kartoti || [[0, 0, 0]]).some((q) => Math.abs(e.pos[2] + q[2] + e.storis - v) < 0.06)); if (k && pl) K.el('danga', 'vidus', 'medis-lameles', { kontura: k, pos: [k[0][0], k[0][1], ap(v - pl.storis - 0.1)], storis: 0.09, aukstas: a.id }); } }
}

/** Pirmo aukšto grindys ant grunto, pamatų plokštė ir gręžtiniai poliai. apk – vidutinė skaičiuotinė apkrova aukštui, kN/m². */
export function pamatai(K, { apk = 20.5 } = {}) {
  const zemi = K.aukstai.filter((a) => a.nr === 1), viso = new Map(); for (const a of K.aukstai) { const S = Math.abs(plotas(a.kontura)) - (a.skyles || []).reduce((s, k) => s + Math.abs(plotas(k)), 0); viso.set('S', (viso.get('S') || 0) + S); }
  const S1 = zemi.reduce((s, a) => s + Math.abs(plotas(a.kontura)) - (a.skyles || []).reduce((q, k) => q + Math.abs(plotas(k)), 0), 0), aukstu = viso.get('S') / Math.max(1, S1), st = ap(Math.min(2.4, Math.max(0.6, Math.round((0.35 + aukstu * 0.055) * 10) / 10))), z0 = -0.3, D = aukstu > 22 ? 1.2 : aukstu > 9 ? 0.9 : 0.6, L = aukstu > 22 ? 28 : aukstu > 9 ? 20 : 12;
  for (const a of zemi) {
    const teig = plotas(a.kontura) > 0 ? a.kontura : [...a.kontura].reverse(), sk = (a.skyles || []).map((s) => (plotas(s) > 0 ? s : [...s].reverse())), A = Math.abs(plotas(teig)) - sk.reduce((s, k) => s + Math.abs(plotas(k)), 0), P = (k, t) => praplesk(k, t).map((q) => q.map(ap));
    K.el('perdanga', 'konstrukcija', 'gelzbetonis-C30', { kontura: teig, ...(sk.length ? { skyles: sk } : {}), pos: [teig[0][0], teig[0][1], -0.3], storis: 0.3, aukstas: a.id, meta: { grindys: true } });
    K.el('danga', 'vidus', 'terrazzo', { kontura: teig, ...(sk.length ? { skyles: sk } : {}), pos: [teig[0][0], teig[0][1], 0], storis: 0.03, aukstas: a.id });
    const kont = P(teig, 0.9 + KF.plokste), skP = sk.map((k) => P(k, -0.9)); K.el('pamatas', 'konstrukcija', 'gelzbetonis-C35', { kontura: kont, ...(sk.length ? { skyles: skP } : {}), pos: [kont[0][0], kont[0][1], ap(z0 - st)], storis: st, meta: { pamatuPlokste: true } });
    // poliai: tinklelis plokštės ribose. Rd – ta pati prielaida kaip STATYB patikroje (qb 2,5 MPa, qs 70 kPa)
    const Rd = (2500 * Math.PI * D * D / 4 + 70 * Math.PI * D * L) / 1.2, reikia = Math.max(8, Math.ceil(KF.polis * A * aukstu * apk * 0.93 / Rd)); let z = Math.sqrt(A / reikia), tsk = [];
    const vid = ([x, y], k) => { let r = false; for (let i = 0, j = k.length - 1; i < k.length; j = i++) if (k[i][1] > y !== k[j][1] > y && x < (k[j][0] - k[i][0]) * (y - k[i][1]) / (k[j][1] - k[i][1]) + k[i][0]) r = !r; return r; };
    const xs = teig.map((q) => q[0]), ys = teig.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    for (let b = 0; b < 8; b++) { tsk = []; const nx = Math.ceil((x1 - x0) / z), ny = Math.ceil((y1 - y0) / z); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const q = [ap(x0 + (i + 0.5) * (x1 - x0) / nx), ap(y0 + (j + 0.5) * (y1 - y0) / ny)]; if (vid(q, teig) && !sk.some((k) => vid(q, k))) tsk.push(q); } if (tsk.length >= reikia) break; z *= 0.94; }
    if (tsk.length) { const [x, y] = tsk[0], v = ap(z0 - st); K.el('polis', 'konstrukcija', 'gelzbetonis-C35', { kelias: [[x, y, ap(v - L)], [x, y, v]], profilis: `R${Math.round(D * 1000)}`, kartoti: tsk.map((q) => [ap(q[0] - x), ap(q[1] - y), 0]) }); }
  }
}
