// Butų išdėstymas: 1–5 kambarių butas stačiakampyje. Be DOM ir three.
// Vietinės koordinatės: u – palei fasadą 0…w, v – nuo bendro koridoriaus (0) iki fasado (g).
// „vienpusis“ – langai priekyje (ir šone, jei kampinis); „kiaurinis“ – langai abiejuose fasaduose (v=0 ir v=g), įėjimas iš šono u=0.
import { r3, plotas, plotasZ, pjaukStac, riba, remai, viduje, ikiKonturo } from '../tipai/bokstas/geom.js';

const S = (u0, v0, u1, v1) => [[r3(u0), r3(v0)], [r3(u1), r3(v0)], [r3(u1), r3(v1)], [r3(u0), r3(v1)]];
export const BUTU_PAV = { 1: '1 kambario butas', 2: '2 kambarių butas', 3: '3 kambarių butas', 4: '4 kambarių butas', 5: '5 kambarių butas' };
/** Mažiausias ir įprastas buto plotis pagal kambarių skaičių (m). */
export const PLOCIAI = { vienpusis: { 1: [5, 5.6], 2: [7.2, 7.6], 3: [9.5, 10.2], 4: [12.2, 13], 5: [15, 16] }, kiaurinis: { 2: [5.2, 5.6], 3: [6, 6.6], 4: [7.8, 8.4], 5: [10, 10.6] } };
/** Kiek kambarių telpa į plotį. */
export function kambariuPagalPloti(w, rusis = 'vienpusis', noras = 5) {
  const P = PLOCIAI[rusis]; let n = 0;
  for (const k of Object.keys(P).map(Number)) if (w >= P[k][0] - 1e-6 && k <= noras) n = k;
  return n || Math.min(...Object.keys(P).map(Number));
}

/**
 * @returns {{kambariai:[{id,paskirtis,pav,k,slapia?}], durys:[{a,b,h,is,i,iejimo?}], langai:[{a,b,w,h,sill,kambarys,balkonas?}], stovai:[[u,v]], iranga:[{modelis,rusis,u,v,du,dv,h,z?,puse}], n, plotas}}
 */
export function isdestykButa(o) {
  const r = o.rusis === 'kiaurinis' ? kiaurinis(o) : vienpusis(o);
  if (o.veidrodis) {
    const M = (p) => [r3(o.w - p[0]), p[1]];
    r.kambariai.forEach((k) => { k.k = k.k.map(M).reverse(); });
    for (const d of [...r.durys, ...r.langai]) { const a = M(d.a), b = M(d.b); d.a = b; d.b = a; }
    r.stovai = r.stovai.map(M); r.nes = r.nes?.map((q) => q.map(M)); r.iranga.forEach((i) => { i.u = r3(o.w - i.u); if (i.puse === 'k') i.puse = 'd'; else if (i.puse === 'd') i.puse = 'k'; });
  }
  r.n = o.kambariai; r.plotas = r3(r.kambariai.reduce((s, k) => s + plotas(k.k), 0));
  return r;
}
const D = (a, b, is, i, h = 2.1, kt = {}) => ({ a: a.map(r3), b: b.map(r3), h, is, i, ...kt });

function sanitarija(R, id, u0, u1, v0, v1, stovas, pilna = true) {
  // prietaisai palei sieną u = stovas (viena vertikalė)
  const kr = Math.abs(stovas - u0) < Math.abs(stovas - u1) ? 'k' : 'd', s = kr === 'k' ? 1 : -1, g = v1 - v0;
  const c = (d) => r3(stovas + s * (0.08 + d / 2));
  R.iranga.push({ modelis: 'unitazas', u: c(0.65), v: r3(v0 + 0.5), du: 0.65, dv: 0.38, h: 0.82, puse: kr, kamb: id });
  R.iranga.push({ modelis: 'praustuvas', u: c(0.46), v: r3(v0 + 0.5 + Math.min(0.85, g - 1)), du: 0.46, dv: 0.6, h: 0.86, puse: kr, kamb: id });
  if (pilna) {
    const pl = u1 - u0;
    if (pl >= 1.95 && g >= 1.9) { const u = kr === 'k' ? u1 - 0.43 : u0 + 0.43; R.iranga.push({ modelis: 'vonia', u: r3(u), v: r3(v1 - 0.9), du: 0.72, dv: 1.65, h: 0.56, puse: kr === 'k' ? 'd' : 'k', kamb: id }); }
    else R.iranga.push({ modelis: 'dusas', u: r3((u0 + u1) / 2 - s * 0.35), v: r3(v1 - 0.5), du: 0.85, dv: 0.85, h: 2, puse: kr, kamb: id });
  }
}
function virtuve(R, u, v0, v1, kr, id) {                          // palei sieną u: tolimajame gale šaldytuvas, toliau spintelės – iš kambario matyti visa virtuvė
  const s = kr === 'k' ? 1 : -1, L = Math.max(1.8, v1 - v0);
  R.iranga.push({ modelis: 'saldytuvas', u: r3(u + s * 0.4), v: r3(v0 + 0.32), du: 0.64, dv: 0.6, h: 1.95, puse: kr, kamb: id }, { modelis: 'virtuves-spinteles', u: r3(u + s * 0.38), v: r3(v0 + 0.64 + L / 2), du: 0.62, dv: r3(L), h: 0.9, puse: kr, kamb: id });
}
function lova(R, id, u0, u1, v0, v1, dvigule = true) {
  const pl = u1 - u0; if (pl < 2.2) return; const w = dvigule && pl >= 2.75 ? 1.6 : 0.9;
  R.iranga.push({ modelis: 'lova', u: r3(u1 - 1.08), v: r3((v0 + v1) / 2), du: 2.02, dv: w, h: 0.5, puse: 'd', kamb: id });
}
/** Svetainė. salaV – ilgame kambaryje: virtuvė palei u1 nuo v0 iki salaV, stalas priešais ją, sofa toliau prie lango. */
function svetaine(R, id, u0, u1, v0, v1, salaV = 0) {
  const pl = u1 - u0, dv = Math.min(2.2, v1 - v0 - 1.4), c = salaV ? Math.max((v0 + v1) / 2 + 0.2, salaV + 0.95) : (v0 + v1) / 2 + 0.2, i = (modelis, u, v, du, dvv, h, puse = 'k') => R.iranga.push({ modelis, u: r3(u), v: r3(v), du: r3(du), dv: r3(dvv), h, puse, kamb: id });
  i('sofa', u0 + 0.55, c, 0.92, dv, 0.8);
  if (salaV) { i('valgomojo-stalas', u1 - 2.2, v0 + 1.75, 0.8, 1.6, 0.75, 'd'); if (pl >= 4.6) i('knygu-lentyna', u0 + 0.2, v0 + 1.5, 0.32, 2, 2); R.iranga.push({ modelis: 'paveikslas', u: r3(u1 - 2.6), v: r3(v0 + 0.05), du: 0.04, dv: 1.3, h: 0.8, z: 1.25, puse: 'g', kamb: id }); }
  else if (pl > 3.3) i('valgomojo-stalas', u1 - 1.15, v0 + 0.75, 0.8, 1.3, 0.75, 'd');
  poilsis(i, u0, u1, c, 1, v1, dv);
}
/** Poilsio vieta priešais sofą: kilimas, staliukas, televizorius prie priešingos sienos, toršeras; platesniame kambaryje – fotelis ir augalas prie lango. s = 1 – sofa prie u0, −1 – prie u1. */
function poilsis(i, u0, u1, c, s, v1, dv) {
  const pl = u1 - u0, nuo = s > 0 ? u0 : u1, pr = s > 0 ? 'k' : 'd', ki = s > 0 ? 'd' : 'k', U = (d) => nuo + s * d;
  if (pl < 3.2) return; const p = pl >= 4.2;
  i('kilimas', U(p ? 1.9 : 1.6), c, p ? 2 : 1.5, 2.6, 0.02, pr); i('staliukas', U(1.65), c, 0.55, 1.1, 0.38, pr); i('televizorius', U(pl - 0.3), c, 0.4, 1.6, 1.3, ki);
  if (v1 - c - dv / 2 > 0.75) i('torseras', U(0.4), c + dv / 2 + 0.35, 0.4, 0.4, 1.6, pr);
  if (pl >= 5 && v1 - c > 2.2) i('fotelis', U(2.6), c + 1.45, 0.8, 0.8, 0.8, 'f');
  if (pl >= 4.2) i('gele', U(pl - 0.4), v1 - 0.4, 0.5, 0.5, 1.5, ki);
}

function vienpusis({ w, g, kambariai: n, sonas = false, balkonas = true, hLango = 1.5 }) {
  const R = { kambariai: [], durys: [], langai: [], stovai: [], iranga: [] };
  const dv = riba(g * 0.31, 1.95, 2.5), hs = 1.25, vf = dv + hs;
  const K = (id, paskirtis, pav, k, slapia) => R.kambariai.push({ id, paskirtis, pav, k, ...(slapia ? { slapia: true } : {}) });
  const langas = (id, u0, u1, balk) => { const L = u1 - u0, pl = balk ? Math.min(3, L - 0.7) : riba(L - 1.3, 1.2, 2.1), c = (u0 + u1) / 2; R.langai.push({ a: [r3(c - pl / 2), g], b: [r3(c + pl / 2), g], w: r3(pl), h: balk ? 2.35 : hLango, sill: balk ? 0.05 : 0.85, kambarys: id, balkonas: balk || undefined }); };
  if (n === 1) {
    const h1 = 1.55, b1 = h1 + riba(w * 0.4, Math.max(1.95, 4.15 / (dv - 0.16) + 0.2), 2.4);           // prieškambaris | vonia | virtuvės niša + kambarys
    K('priesk', 'prieskambaris', 'Prieškambaris', S(0, 0, h1, dv)); K('vonia', 'vonia', 'Vonios kambarys', S(h1, 0, b1, dv), true);
    const nisa = w - b1 >= 1.15;
    K('svet', 'svetaine-virtuve', 'Kambarys su virtuvės niša', nisa ? [[0, dv], [b1, dv], [b1, 0], [w, 0], [w, g], [0, g]].map((p) => p.map(r3)) : S(0, dv, w, g));
    if (!nisa) { R.kambariai[1].k = S(h1, 0, w, dv); }
    const bu = nisa ? b1 : w;
    R.durys.push(D([0.3, 0], [1.25, 0], 'BENDRAS', 'priesk', 2.1, { iejimo: true }), D([0.3, dv], [1.2, dv], 'priesk', 'svet'), D([h1, dv - 0.95], [h1, dv - 0.12], 'priesk', 'vonia'));
    R.stovai.push([bu - 0.15, 0.15]); sanitarija(R, 'vonia', h1, bu, 0, dv - 0.05, bu, true);
    if (nisa) virtuve(R, bu, 0.08, dv - 0.2, 'k', 'svet'); else virtuve(R, w, dv + 0.1, dv + 2, 'd', 'svet');
    R.iranga.push({ modelis: 'sofa-lova', u: r3(w - 0.6), v: r3(g - 1.35), du: 0.95, dv: 2, h: 0.8, puse: 'd', kamb: 'svet' }); langas('svet', 0, w, balkonas);
    { const i = (modelis, u, v, du, dvv, h, puse) => R.iranga.push({ modelis, u: r3(u), v: r3(v), du, dv: dvv, h, puse, kamb: 'svet' }); if (g - dv > 4.4) { i('valgomojo-stalas', 2.35, dv + 1, 0.8, 1.3, 0.75, 'k'); poilsis(i, 0, w, g - 1.35, -1, g, 2); } }
    if (sonas) R.langai.push({ a: [0, r3(dv + 0.9)], b: [0, r3(dv + 2.1)], w: 1.2, h: hLango, sill: 0.85, kambarys: 'svet', sonas: true });
    return R;
  }
  // svetainė su virtuve – u ∈ [0, wl] per visą gylį; miegamieji – dešinėje; šoninis langas (jei kampinis) – svetainėje
  const dal = { 2: 0.53, 3: 0.4, 4: 0.33, 5: 0.29 }[n], wl = riba(w * dal, 3.55, Math.max(3.55, Math.min(6.6, w - (n === 2 ? 3.62 : (n - 1) * 2.84)))), wr = w - wl;
  K('svet', 'svetaine-virtuve', 'Svetainė su virtuve', S(0, 0, wl, g));
  // miegamieji
  const sv = Array.from({ length: n - 1 }, (_, i) => (i === n - 2 && n > 2 && wr / (n - 0.88) > 2.84 ? 1.12 : 1)), suma = sv.reduce((a, b) => a + b, 0); let u = wl;
  sv.forEach((s, i) => { const u1 = i === n - 2 ? w : u + (wr * s) / suma, id = 'mieg' + (i + 1); const tev = i === n - 2;
    K(id, 'miegamasis', tev ? 'Tėvų miegamasis' : n > 2 ? `Vaikų kambarys${n > 3 ? ' ' + (i + 1) : ''}` : 'Miegamasis', S(u, vf, u1, g)); langas(id, u, u1, false);
    const c = riba((u + u1) / 2, u + 0.6, u1 - 0.6); R.durys.push(D([c - 0.43, vf], [c + 0.43, vf], 'hol', id)); lova(R, id, u, u1, vf, g, tev || n === 2); u = u1; });
  // galinė juosta: vonia prie svetainės (bendras stovas su virtuve), WC, prieškambario įėjimas, likutis
  const wb = n === 2 ? riba(wr - 1.4, 1.75, Math.max(2.2, 4.2 / (dv - 0.16) + 0.2)) : 2.35, st = 1.4; let x = wl;
  K('vonia', 'vonia', 'Vonios kambarys', S(x, 0, x + wb, dv), true); sanitarija(R, 'vonia', x, x + wb, 0, dv - 0.05, x, true); R.durys.push(D([x + wb - 0.95, dv], [x + wb - 0.12, dv], 'hol', 'vonia')); x += wb;
  if (n >= 3) { K('wc', 'wc', 'Tualetas', S(x, 0, x + 1.5, dv), true); R.iranga.push({ modelis: 'unitazas', u: r3(x + 0.95), v: 0.42, du: 0.38, dv: 0.65, h: 0.82, puse: 'g', kamb: 'wc' }, { modelis: 'praustuvas', u: r3(x + 0.25), v: 1.25, du: 0.3, dv: 0.42, h: 0.86, puse: 'k', kamb: 'wc' }); R.durys.push(D([x + 0.12, dv], [x + 0.93, dv], 'hol', 'wc')); x += 1.5; }
  const lik = w - x - st; let s1 = x + st;
  if (lik < 0.97) s1 = w;                                        // siauresnei drabužinei netilptų 0,8 m durys – vieta lieka prieškambariui
  const hx0 = x; R.durys.push(D([x + 0.22, 0], [x + 1.17, 0], 'BENDRAS', 'hol', 2.1, { iejimo: true }));
  K('hol', 'prieskambaris', 'Prieškambaris ir holas', [[wl, dv], [hx0, dv], [hx0, 0], [s1, 0], [s1, dv], ...(s1 < w - 1e-6 ? [[w, dv]] : []), [w, vf], [wl, vf]].filter((p, i, a) => { const q = a[(i + 1) % a.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; }).map((p) => p.map(r3)));
  if (s1 < w - 1e-6) {
    if (n >= 4 && w - s1 >= 3.4) {
      const b2 = s1 + 2.1; K('vonia2', 'vonia', 'Antra vonia', S(s1, 0, b2, dv), true); sanitarija(R, 'vonia2', s1, b2, 0, dv - 0.05, b2, false); R.iranga.push({ modelis: 'dusas', u: r3(s1 + 0.55), v: r3(dv - 0.55), du: 0.85, dv: 0.85, h: 2, puse: 'k', kamb: 'vonia2' }); R.stovai.push([b2 - 0.15, 0.15]);
      R.durys.push(D([s1 + 1.15, dv], [s1 + 1.98, dv], 'hol', 'vonia2')); K('garderobas', 'garderobas', 'Drabužinė', S(b2, 0, w, dv)); R.durys.push(D([b2 + 0.2, dv], [b2 + 1.0, dv], 'hol', 'garderobas'));
    } else { K('garderobas', 'garderobas', 'Drabužinė', S(s1, 0, w, dv)); const c = (s1 + w) / 2, q = Math.min(0.4, (w - s1) / 2 - 0.08); R.durys.push(D([c - q, dv], [c + q, dv], 'hol', 'garderobas')); }
  }
  if (w > 7.8) { R.nes = [[[wl, 0], [wl, g]]]; if (wr > 7.6) { const q = R.kambariai.filter((k) => k.paskirtis === 'miegamasis').map((k) => k.k[1][0]).slice(0, -1), c = wl + wr / 2, m = q.sort((a, b) => Math.abs(a - c) - Math.abs(b - c))[0]; if (m) R.nes.push([[m, vf], [m, g]]); } }
  R.durys.push(D([wl, dv + 0.17], [wl, dv + 1.07], 'hol', 'svet')); R.stovai.push([wl + 0.15, 0.15]);
  virtuve(R, wl, 0.08, Math.min(dv - 0.65, 2), 'd', 'svet'); svetaine(R, 'svet', 0, wl, vf, g); langas('svet', 0, wl, balkonas);
  if (sonas) { R.langai.push({ a: [0, r3(vf + 0.6)], b: [0, r3(vf + 2.1)], w: 1.5, h: hLango, sill: 0.85, kambarys: 'svet', sonas: true }); R.langai.push({ a: [0, 0.6], b: [0, 1.8], w: 1.2, h: 1.2, sill: 1.1, kambarys: 'svet', sonas: true }); }
  return R;
}

function kiaurinis({ w, g, kambariai: n, sonas = false, balkonas = true, hLango = 1.5, iejimoV }) {
  const R = { kambariai: [], durys: [], langai: [], stovai: [], iranga: [] };
  const hs = 1.4, dw = 2.15, vh = iejimoV - hs / 2, vn = vh - dw, vs = vh + hs;     // šiaurės juosta 0…vn, šlapia vn…vh, holas vh…vs, pietūs vs…g
  const K = (id, paskirtis, pav, k, slapia) => R.kambariai.push({ id, paskirtis, pav, k, ...(slapia ? { slapia: true } : {}) });
  const langas = (id, v, u0, u1, balk) => { const L = u1 - u0, pl = balk ? Math.min(3, L - 0.7) : riba(L - 1.3, 1.2, 2.1), c = (u0 + u1) / 2; R.langai.push({ a: [r3(c - pl / 2), v], b: [r3(c + pl / 2), v], w: r3(pl), h: balk ? 2.35 : hLango, sill: balk ? 0.05 : 0.85, kambarys: id, balkonas: balk || undefined, galinis: v === 0 || undefined }); };
  const nisa = 1.3, wl = n <= 3 ? w : n === 4 ? riba(w * 0.6, 4.2, w - 2.8) : riba(w * 0.44, 4.2, w - 5.6);
  // pietūs: svetainė tolimajame gale (u iki w), miegamieji – prie laiptinės
  const pm = n <= 3 ? 0 : n === 4 ? 1 : 2, u0s = w - wl;
  K('svet', 'svetaine-virtuve', 'Svetainė su virtuve', [[u0s, vs], [w - nisa, vs], [w - nisa, vh], [w, vh], [w, g], [u0s, g]].map((p) => p.map(r3))); langas('svet', g, u0s, w, balkonas);
  R.durys.push(D([w - nisa, vh + 0.2], [w - nisa, vh + 1.1], 'hol', 'svet'));
  const ilga = g - vs >= 6.2;   // virtuvė svetainėje, o ne įėjimo nišoje: praėjimas lieka laisvas
  svetaine(R, 'svet', u0s, w, vs, g, ilga ? vs + 3.3 : 0);
  let nr = 0;
  for (let i = 0; i < pm; i++) { const a = (u0s * i) / pm, b = (u0s * (i + 1)) / pm, id = 'mieg' + ++nr; K(id, 'miegamasis', `Vaikų kambarys${pm > 1 ? ' ' + nr : ''}`, S(a, vs, b, g)); langas(id, g, a, b, false); const c = riba((a + b) / 2, 0.6, w - nisa - 0.55); R.durys.push(D([c - 0.43, vs], [c + 0.43, vs], 'hol', id)); lova(R, id, a, b, vs, g, false); }
  // vidurys: praėjimas į šiaurinius kambarius ties jų riba; dešinėje – vonia (bendras stovas su virtuvės niša), kairėje – WC ir drabužinė
  const m = n === 2 ? 0 : r3(w / 2), p0 = n === 2 ? 0 : r3(m - 0.98), p1 = n === 2 ? 1.4 : r3(m + 0.98), kt = (k) => k.filter((p, i) => { const q = k[(i + 1) % k.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; }).map((p) => p.map(r3));
  K('hol', 'prieskambaris', 'Prieškambaris ir holas', kt([[p0, vn], [p1, vn], [p1, vh], [w - nisa, vh], [w - nisa, vs], [0, vs], [0, vh], [p0, vh]]));
  R.durys.push(D([0, iejimoV - 0.475], [0, iejimoV + 0.475], 'BENDRAS', 'hol', 2.1, { iejimo: true }));
  if (n === 2) { K('mieg', 'miegamasis', 'Miegamasis', S(0, 0, w, vn)); langas('mieg', 0, 0, w, false); R.durys.push(D([0.22, vn], [1.08, vn], 'hol', 'mieg')); lova(R, 'mieg', 0, w, 0, vn); }
  else {
    const a = 'mieg' + ++nr, b = 'mieg' + ++nr; K(a, 'miegamasis', n > 3 ? 'Darbo kambarys' : 'Vaikų kambarys', S(0, 0, m, vn)); K(b, 'miegamasis', 'Tėvų miegamasis', S(m, 0, w, vn));
    langas(a, 0, 0, m, false); langas(b, 0, m, w, false); lova(R, a, 0, m, 0, vn, false); lova(R, b, m, w, 0, vn);
    R.durys.push(D([m - 0.93, vn], [m - 0.08, vn], 'hol', a), D([m + 0.08, vn], [m + 0.93, vn], 'hol', b));
    const wc = p0 > 2.6 ? 1.5 : p0;
    K('wc', 'wc', 'Tualetas ir skalbykla', S(0, vn, wc, vh), true); R.durys.push(D([wc / 2 - 0.4, vh], [wc / 2 + 0.4, vh], 'hol', 'wc')); R.iranga.push({ modelis: 'unitazas', u: r3(wc / 2), v: r3(vn + 0.42), du: 0.38, dv: 0.65, h: 0.82, puse: 'g', kamb: 'wc' }); R.stovai.push([r3(wc / 2), r3(vn + 0.15)]);
    if (wc < p0) { K('garderobas', 'garderobas', 'Drabužinė', S(wc, vn, p0, vh)); R.durys.push(D([(wc + p0) / 2 - 0.4, vh], [(wc + p0) / 2 + 0.4, vh], 'hol', 'garderobas')); }
  }
  if (n >= 4) R.nes = [[[u0s, vs], [u0s, g]], [[m, 0], [m, vn]]];                                        // platus butas: vidinės laikančios sienos
  K('vonia', 'vonia', 'Vonios kambarys', S(p1, vn, w, vh), true); sanitarija(R, 'vonia', p1, w, vn, vh - 0.05, w, true); R.durys.push(D([p1, vh - 1.0], [p1, vh - 0.15], 'hol', 'vonia'));
  R.stovai.push([w - 0.15, vh - 0.15]);
  if (ilga) virtuve(R, w, vs + 0.04, vs + 2.64, 'd', 'svet'); else virtuve(R, w, vh + 0.1, vh + 2.8, 'd', 'svet');
  if (sonas) { R.langai.push({ a: [w, r3(g - 1.9)], b: [w, r3(g - 0.7)], w: 1.2, h: hLango, sill: 0.85, kambarys: 'svet', sonas: true }); R.langai.push({ a: [w, r3(vn / 2 - 0.6)], b: [w, r3(vn / 2 + 0.6)], w: 1.2, h: hLango, sill: 0.85, kambarys: n === 2 ? 'mieg' : R.kambariai.filter((k) => k.paskirtis === 'miegamasis').at(-1).id, sonas: true }); }
  return R;
}

/** Perkelia buto taškus į pastatą. remas = { o:[x,y], u:[ux,uy], v:[vx,vy] }. */
export const taskas = (r, p) => [r3(r.o[0] + r.u[0] * p[0] + r.v[0] * p[1]), r3(r.o[1] + r.u[1] * p[0] + r.v[1] * p[1])];
export function konturasRemu(r, k) { const o = k.map((p) => taskas(r, p)); return plotasZ(o) < 0 ? o.reverse() : o; }
/** Įrangos pasukimas: „puse“ – prie kurios sienos nugara (k: u mažas, d: u didelis, g: v mažas, f: fasadas). */
export function irangosKampas(r, puse) {
  // modelio nugara žiūri į −x vietinėje sistemoje, dydis: x – gylis nuo sienos (du), y – plotis (dv)
  const d = puse === 'k' ? [-r.u[0], -r.u[1]] : puse === 'd' ? r.u : puse === 'g' ? [-r.v[0], -r.v[1]] : r.v;
  return (Math.round((Math.atan2(-d[1], -d[0]) * 180) / Math.PI) + 360) % 360;
}
export { pjaukStac };

/**
 * Butų numeriai ir žymos vieta plane. `pagalAuksta` (bokštas): aukštas + eilės numeris, pvz. 1203; kitaip – iš eilės pagal laiptines, kaip daugiabučiuose įprasta.
 * Prideda butai[].numeris ir butai[].vieta [x, y] – prieškambaryje (ar holo, svetainės) viduryje.
 */
export function numeruokButus(butai, zonos, { pagalAuksta = false } = {}) {
  const Z = new Map(); for (const z of zonos) if (z.butas && !z.lauke) (Z.get(z.butas) || Z.set(z.butas, []).get(z.butas)).push(z);
  const auk = (b) => +String(b.aukstas).slice(1), lapt = (b) => (String(b.id).match(/^a-?\d+-(k\d+s\d+|k\d+)/) || [0, ''])[1];
  const eil = pagalAuksta ? butai : [...butai].sort((a, b) => lapt(a).localeCompare(lapt(b), 'lt', { numeric: true }) || auk(a) - auk(b)), sk = new Map();
  eil.forEach((b, i) => {
    const n = (sk.get(b.aukstas) || 0) + 1; sk.set(b.aukstas, n); b.numeris = pagalAuksta ? `${auk(b)}${String(n).padStart(2, '0')}` : String(i + 1);
    const zz = Z.get(b.id) || [], z = zz.find((q) => q.paskirtis === 'prieskambaris') || zz.find((q) => /^svetaine/.test(q.paskirtis)) || zz[0]; if (!z) return;
    const r = remai(z.kontura); let c = null, m = 0; for (let i2 = 1; i2 < 8; i2++) for (let j = 1; j < 8; j++) { const t = [r.x0 + (r.w * i2) / 8, r.y0 + (r.g * j) / 8]; if (!viduje(z.kontura, ...t)) continue; const d = ikiKonturo(z.kontura, ...t); if (d > m) { m = d; c = t; } }
    if (c) b.vieta = c.map(r3);
  });
  return butai;
}
