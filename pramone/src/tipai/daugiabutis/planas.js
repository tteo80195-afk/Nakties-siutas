// Daugiabučio aukšto planas: korpusai iš sekcijų, vietinėse koordinatėse (u – išilgai, v – nuo kiemo iki gatvės), po to perkelti į sklypą.
import { isdestykButa, PLOCIAI, taskas, konturasRemu, irangosKampas, BUTU_PAV } from '../../bendra/butai.js';
import { namoLaiptine } from '../../bendra/liftai-laiptai.js';
import { r3, plotas } from '../bokstas/geom.js';

export const LAIPT_G = 6.0, AIKST = 1.7, KIEMO = LAIPT_G + AIKST, KOR = 1.8, GALERIJA = 1.7, LIFTO_W = 2.0, LIFTO_G = 2.8;
export const SUDETIS = { mazi: [1, 2, 1, 2, 3], misri: [2, 3, 1, 4, 2, 3], seimos: [3, 4, 2, 5, 3, 4] };

/** Parenka butų eilę ruožui L (m): kambarių skaičiai ir pločiai; suma lygiai L. */
export function uzpildyk(L, seka, rusis = 'vienpusis') {
  const P = PLOCIAI[rusis], mn = (n) => P[n][0], nr = (n) => P[n][1], ks = Object.keys(P).map(Number), k0 = ks[0], k1 = ks.at(-1);
  let S = [], i = 0; const suma = (f) => S.reduce((a, n) => a + f(n), 0);
  if (L < mn(k0)) return [];
  while (i < 60) { const n = Math.min(k1, Math.max(k0, seka[i % seka.length])); i++; if (suma(mn) + mn(n) > L) { const t = ks.filter((q) => suma(mn) + mn(q) <= L).at(-1); if (t) S.push(t); break; } S.push(n); }
  if (!S.length) S = [k0];
  for (let g = 0; g < 40 && L > suma(nr) * 1.06; g++) {            // per platu – didinamas mažiausias butas arba pridedamas naujas
    const m = S.indexOf(Math.min(...S)); if (S[m] < k1 && suma(mn) - mn(S[m]) + mn(S[m] + 1) <= L) S[m]++; else break;
  }
  const a = suma(mn), b = suma(nr), w = S.map((n) => (L <= a ? mn(n) * (L / a) : L <= b ? mn(n) + (nr(n) - mn(n)) * ((L - a) / (b - a)) : nr(n) * (L / b)));
  let u = 0; return S.map((n, j) => { const q = { n, u0: r3(u), u1: j === S.length - 1 ? r3(L) : r3(u + w[j]) }; u += w[j]; return q; });
}

/** Surenka vieno aukšto patalpas. rem – korpuso rėmas; pas – 'butai' | 'komercija' | 'rusys'. */
export function rinkinys() {
  const R = { patalpos: [], durys: [], langai: [], iranga: [], butai: [], laiptai: [], liftai: [], balkonai: [], nesancios: [], langeliai: [] };
  const S = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  R.S = S;
  R.zona = (rem, id, paskirtis, pav, k, kt = {}) => { R.patalpos.push({ id, paskirtis, pav, k: konturasRemu(rem, k), ...kt }); return id; };
  R.duris = (rem, a, b, is, i, h = 2.1, kt = {}) => R.durys.push({ a: taskas(rem, a), b: taskas(rem, b), is, i, h, ...kt });
  R.anga = (is, i) => R.durys.push({ a: [0, 0], b: [0, 0], is, i, h: 0, atvira: true });
  R.siena = (rem, a, b) => R.nesancios.push([taskas(rem, a), taskas(rem, b)]);
  R.langas = (rem, a, b, kt) => R.langai.push({ a: taskas(rem, a), b: taskas(rem, b), ...kt });
  /** Butas rėme rb (jo u,v), id – unikalus aukšte, holas – iš kurios bendros patalpos įeinama. */
  R.butas = (rb, id, holas, o) => {
    const b = isdestykButa(o), ie = b.durys.find((d) => d.iejimo);
    for (const k of b.kambariai) R.patalpos.push({ id: `${id}-${k.id}`, paskirtis: k.paskirtis, pav: k.pav, k: konturasRemu(rb, k.k), butas: id, ...(k.slapia ? { slapia: true } : {}) });
    for (const d of b.durys) R.durys.push({ a: taskas(rb, d.a), b: taskas(rb, d.b), h: d.h, is: d.is === 'BENDRAS' ? holas : `${id}-${d.is}`, i: `${id}-${d.i}`, iejimo: d.iejimo });
    for (const l of b.langai) R.langai.push({ a: taskas(rb, l.a), b: taskas(rb, l.b), w: l.w, h: l.h, sill: l.sill, zona: `${id}-${l.kambarys}`, butas: id, balkonas: l.balkonas });
    for (const e of b.iranga) R.iranga.push({ modelis: e.modelis, zona: `${id}-${e.kamb}`, c: taskas(rb, [e.u, e.v]), dydis: [e.du, e.dv, e.h], kampas: irangosKampas(rb, e.puse), ...(e.z ? { z: e.z } : {}) });
    for (const q of b.nes || []) R.siena(rb, q[0], q[1]);
    R.butai.push({ id, n: b.n, pav: BUTU_PAV[b.n], plotas: r3(plotas(S(0, 0, o.w, o.g))), stovai: b.stovai.map((s) => taskas(rb, s)), iejimas: [taskas(rb, ie.a), taskas(rb, ie.b)], rusis: o.rusis });
    return b;
  };
  return R;
}
const remas = (r, du, dv, uz = 1, vz = 1) => ({ o: taskas(r, [du, dv]), u: r.u.map((x) => x * uz), v: r.v.map((x) => x * vz) });

/** Laiptinės ruožas kiemo pusėje: laiptai [0..sw], liftas, praėjimas (1 aukšte – įėjimas). Grąžina holo id. */
function laiptinesLangas(R, rem, id, u0, ws, o) {
  const sw = namoLaiptine(o.h, o.marsas).dydis[0] + 0.25, lw = o.liftas ? LIFTO_W : 0, S = R.S, hol = `${id}-hol`, p0 = u0 + sw + lw, p1 = u0 + ws;
  R.zona(rem, `${id}-laipt`, 'laiptine', `Laiptinė ${o.nr}`, S(u0, 0, u0 + sw, LAIPT_G)); R.laiptai.push({ nr: o.nr, c: taskas(rem, [u0 + sw / 2, LAIPT_G - 0.12 - namoLaiptine(o.h, o.marsas).dydis[1] / 2]), kampas: kamp(rem, 180), zona: `${id}-laipt` });
  R.duris(rem, [u0 + sw / 2 - 0.55, LAIPT_G], [u0 + sw / 2 + 0.55, LAIPT_G], hol, `${id}-laipt`, 2.1, { gaisr: true });
  R.zona(rem, hol, o.nr0 ? 'vestibiulis' : 'koridorius', o.nr0 ? 'Laiptinės vestibiulis' : 'Aukšto aikštelė', S(u0, LAIPT_G, p1, KIEMO));
  if (o.liftas) { R.zona(rem, `${id}-lift`, 'liftu-sachta', 'Liftas', S(u0 + sw, LAIPT_G - LIFTO_G, p0, LAIPT_G), { atvira: true }); R.liftai.push({ c: taskas(rem, [u0 + sw + lw / 2, LAIPT_G - 0.12 - 1.3]), front: taskas(rem, [u0 + sw + lw / 2, LAIPT_G + 0.02]), kampas: kamp(rem, 180), nr: o.nr });
    R.zona(rem, `${id}-sk`, 'technine', o.nr0 ? 'Elektros skydinė ir pašto dėžutės' : 'Ryšių ir skaitiklių niša', S(u0 + sw, 0, p0, LAIPT_G - LIFTO_G)); }
  const pav = o.nr0 ? 'Įėjimas iš kiemo' : o.pas === 'rusys' ? 'Valytojos patalpa' : 'Vežimėlių ir dviračių patalpa';
  R.zona(rem, `${id}-pr`, o.nr0 ? 'vestibiulis' : 'pagalbine', pav, S(p0, 0, p1, LAIPT_G)); const c = (p0 + p1) / 2;
  if (o.nr0) { R.duris(rem, [c - 0.6, LAIPT_G], [c + 0.6, LAIPT_G], hol, `${id}-pr`, 2.3); R.duris(rem, [c - 0.65, 0], [c + 0.65, 0], `${id}-pr`, 'LAUKAS', 2.4, { lauko: true, stogelis: true }); }
  else { R.duris(rem, [c - 0.5, LAIPT_G], [c + 0.5, LAIPT_G], hol, `${id}-pr`); if (o.pas !== 'rusys') R.langas(rem, [c - 0.5, 0], [c + 0.5, 0], { w: 1, h: 1.5, sill: 0.9, zona: `${id}-pr`, bendras: true }); }
  if (o.liftas) R.duris(rem, [u0 + sw + 0.35, LAIPT_G - LIFTO_G], [u0 + sw + 1.15, LAIPT_G - LIFTO_G], `${id}-pr`, `${id}-sk`, 2.1, { sonas: true }), pataisykSk(R, rem, id, u0 + sw, p0);
  if (o.pas !== 'rusys') R.langas(rem, [u0 + sw / 2 - 0.6, 0], [u0 + sw / 2 + 0.6, 0], { w: 1.2, h: 1.6, sill: 1.0, zona: `${id}-laipt`, bendras: true });
  R.siena(rem, [u0, 0], [u0, KIEMO]); R.siena(rem, [u0 + sw, 0], [u0 + sw, LAIPT_G]); R.siena(rem, [p1, 0], [p1, KIEMO]); R.siena(rem, [u0, LAIPT_G], [p1, LAIPT_G]); if (o.liftas) R.siena(rem, [p0, 0], [p0, LAIPT_G]);
  return hol;
}
// skydinės durys – iš praėjimo pusės (šoninė siena)
function pataisykSk(R, rem, id, a, b) { const d = R.durys.at(-1); d.a = taskas(rem, [b, 0.9]); d.b = taskas(rem, [b, 1.75]); void a; }
export function kamp(rem, prid = 0) { return (Math.round((Math.atan2(rem.u[1], rem.u[0]) * 180) / Math.PI) + (rem.u[0] * rem.v[1] - rem.u[1] * rem.v[0] < 0 ? prid + 180 : prid) + 720) % 360; }

export const kiaurPlotis = (n) => PLOCIAI.kiaurinis[n][1];
export const LANGO_W = 7.2;

/** Kiaurinė sekcija: butas – laiptinė su mažu butu gatvės pusėje – butas. */
export function sekcija(R, rem, id, u0, wa, wb, na, nb, o) {
  const D = o.D, ws = LANGO_W, u1 = u0 + wa, u2 = u1 + ws, hol = laiptinesLangas(R, rem, id, u1, ws, o), g = D - KIEMO, S = R.S;
  if (o.pas === 'komercija') {
    parduotuve(R, rem, `${id}-PA`, u0, u1, D, hol); parduotuve(R, rem, `${id}-PB`, u2, u2 + wb, D, hol);
    R.zona(rem, `${id}-PC`, 'prekyba', 'Paslaugų patalpa', S(u1, KIEMO, u2, D)); R.duris(rem, [(u1 + u2) / 2 - 0.9, D], [(u1 + u2) / 2 + 0.9, D], `${id}-PC`, 'LAUKAS', 2.4, { lauko: true }); vitrina(R, rem, u1, u2, D, `${id}-PC`, 0.9); wcMazas(R, rem, id + '-PC', u1, KIEMO);
  } else {
    R.butas(remas(rem, u1, 0, -1), `${id}A`, hol, { rusis: 'kiaurinis', w: wa, g: D, kambariai: na, iejimoV: KIEMO - AIKST / 2, sonas: o.galasK, balkonas: true });
    R.butas(remas(rem, u2, 0, 1), `${id}B`, hol, { rusis: 'kiaurinis', w: wb, g: D, kambariai: nb, iejimoV: KIEMO - AIKST / 2, sonas: o.galasD, balkonas: true });
    R.butas(remas(rem, u1, KIEMO, 1), `${id}C`, hol, { rusis: 'vienpusis', w: ws, g, kambariai: 2, balkonas: true });
  }
  R.siena(rem, [u0, 0], [u0, D]); R.siena(rem, [u1, KIEMO], [u1, D]); R.siena(rem, [u2, KIEMO], [u2, D]); R.siena(rem, [u2 + wb, 0], [u2 + wb, D]);
}
function wcMazas(R, rem, id, u, v) { void R; void rem; void id; void u; void v; }
function vitrina(R, rem, a, b, v, zona, vid) { const c = (a + b) / 2, L = (b - a) / 2 - vid - 0.9; if (L > 0.9) for (const [x0, x1] of [[a + 0.55, c - vid - 0.6], [c + vid + 0.6, b - 0.55]]) { const n = Math.max(1, Math.ceil((x1 - x0 + 0.5) / 3.1)), w = (x1 - x0 - 0.5 * (n - 1)) / n; for (let i = 0; i < n; i++) { const a0 = x0 + i * (w + 0.5); R.langas(rem, [a0, v], [a0 + w, v], { w: r3(w), h: 2.5, sill: 0.3, zona, vitrina: true }); } } }
function parduotuve(R, rem, id, u0, u1, D, hol) {
  R.zona(rem, id, 'prekyba', 'Parduotuvė arba kavinė', R.S(u0, 0, u1, D)); const c = (u0 + u1) / 2; void hol;
  R.duris(rem, [c - 0.9, D], [c + 0.9, D], id, 'LAUKAS', 2.4, { lauko: true }); vitrina(R, rem, u0, u1, D, id, 0.9); R.langas(rem, [c - 0.9, 0], [c + 0.9, 0], { w: 1.8, h: 1.2, sill: 1.4, zona: id });
}

/** Kampinė sekcija D×D: korpusai jungiasi prie u=0 ir v=0, fasadai u=D ir v=D. */
export function kampas(R, rem, id, o) {
  const D = o.D, s = 6.9, hol = `${id}-hol`, S = R.S, sw = namoLaiptine(o.h, o.marsas).dydis[0] + 0.25, lw = o.liftas ? LIFTO_W : 0;
  R.zona(rem, `${id}-laipt`, 'laiptine', `Laiptinė ${o.nr}`, S(0, 0, sw, LAIPT_G)); R.laiptai.push({ nr: o.nr, c: taskas(rem, [sw / 2, LAIPT_G - 0.12 - namoLaiptine(o.h, o.marsas).dydis[1] / 2]), kampas: kamp(rem, 180), zona: `${id}-laipt` });
  R.duris(rem, [sw / 2 - 0.55, LAIPT_G], [sw / 2 + 0.55, LAIPT_G], hol, `${id}-laipt`, 2.1, { gaisr: true });
  R.zona(rem, hol, o.nr0 ? 'vestibiulis' : 'koridorius', o.nr0 ? 'Įėjimo vestibiulis' : 'Aukšto aikštelė', S(0, LAIPT_G, o.nr0 && o.pas !== 'rusys' ? D : s, KIEMO));
  if (o.liftas) { R.zona(rem, `${id}-lift`, 'liftu-sachta', 'Liftas', S(sw, LAIPT_G - LIFTO_G, sw + lw, LAIPT_G), { atvira: true }); R.liftai.push({ c: taskas(rem, [sw + lw / 2, LAIPT_G - 0.12 - 1.3]), front: taskas(rem, [sw + lw / 2, LAIPT_G + 0.02]), kampas: kamp(rem, 180), nr: o.nr }); R.zona(rem, `${id}-sk`, 'technine', 'Skydinė ir ryšiai', S(sw, 0, sw + lw, LAIPT_G - LIFTO_G)); R.duris(rem, [sw + lw, 0.9], [sw + lw, 1.75], `${id}-pr`, `${id}-sk`); }
  R.zona(rem, `${id}-pr`, 'pagalbine', 'Vežimėlių ir dviračių patalpa', S(sw + lw, 0, s, LAIPT_G)); const c = (sw + lw + s) / 2; R.duris(rem, [c - 0.5, LAIPT_G], [c + 0.5, LAIPT_G], hol, `${id}-pr`);
  if (o.nr0 && o.pas !== 'rusys') { const vv = LAIPT_G + AIKST / 2; R.duris(rem, [D, vv - 0.65], [D, vv + 0.65], hol, 'LAUKAS', 2.4, { lauko: true, stogelis: true }); }
  if (o.pas === 'komercija') {
    R.zona(rem, `${id}-PX`, 'prekyba', 'Kampinė kavinė', S(0, KIEMO, D, D)); R.duris(rem, [D / 2 - 0.9, D], [D / 2 + 0.9, D], `${id}-PX`, 'LAUKAS', 2.4, { lauko: true }); vitrina(R, rem, 0, D, D, `${id}-PX`, 0.9);
    R.zona(rem, `${id}-PY`, 'prekyba', 'Paslaugų patalpa', S(s, 0, D, LAIPT_G)); R.duris(rem, [D, LAIPT_G / 2 - 0.6], [D, LAIPT_G / 2 + 0.6], `${id}-PY`, 'LAUKAS', 2.4, { lauko: true });
  } else if (o.pas === 'butai') {
    R.butas(remas(rem, D, KIEMO, -1), `${id}X`, hol, { rusis: 'vienpusis', w: D, g: D - KIEMO, kambariai: 4, sonas: true, balkonas: true });
    const wy = o.nr0 ? LAIPT_G : KIEMO; R.butas({ o: taskas(rem, [s, 0]), u: rem.v, v: rem.u }, `${id}Y`, o.nr0 ? `${id}-hol2` : hol, { rusis: 'vienpusis', w: wy, g: D - s, kambariai: o.nr0 ? 1 : 2, balkonas: true, ...(o.nr0 ? { veidrodis: true } : {}) });
    if (o.nr0) {                                                 // pirmo aukšto mažas butas: durys į vežimėlių patalpos pusę perkeliamos į vestibiulį
      const d = R.durys.find((q) => q.iejimo && q.i.startsWith(`${id}Y`)); d.is = hol; d.a = taskas(rem, [s + 0.35, LAIPT_G]); d.b = taskas(rem, [s + 1.3, LAIPT_G]);
    }
  }
  R.siena(rem, [0, 0], [0, D]); R.siena(rem, [0, 0], [D, 0]); R.siena(rem, [0, KIEMO], [D, KIEMO]); R.siena(rem, [s, 0], [s, KIEMO]); R.siena(rem, [sw, 0], [sw, LAIPT_G]); R.siena(rem, [0, LAIPT_G], [s, LAIPT_G]); if (o.liftas) R.siena(rem, [sw + lw, 0], [sw + lw, LAIPT_G]);
}

/** Koridorinis korpusas: butai abiejose koridoriaus pusėse, laiptinės kiemo (v=0) eilėje. langeliai – laiptinių vietos [u0…]. */
export function koridorinis(R, rem, id, L, o) {
  const g = o.g, S = R.S, D = 2 * g + KOR, sw = namoLaiptine(o.h, o.marsas).dydis[0] + 0.25, lw = LIFTO_W * o.liftu, pw = 1.9, ws = sw + lw + pw, kor = `${id}-kor`;
  R.zona(rem, kor, o.nr0 && o.pas !== 'rusys' ? 'vestibiulis' : 'koridorius', 'Koridorius', S(0, g, L, g + KOR));
  if (o.pas !== 'rusys') for (const u of [0, L]) R.langas(rem, [u, g + 0.35], [u, g + KOR - 0.35], { w: 1.1, h: 1.5, sill: 0.85, zona: kor, bendras: true });
  const ruozai = []; let u = 0; const vieta = o.vietos;
  vieta.forEach((s, i) => {
    if (s - u > 0.5) ruozai.push([u, s]); const nr = i + 1, q = `${id}-L${nr}`, tz = g - LAIPT_G;
    R.zona(rem, `${q}-laipt`, 'laiptine', `Laiptinė ${nr}`, S(s, 0, s + sw, LAIPT_G)); R.laiptai.push({ nr, c: taskas(rem, [s + sw / 2, LAIPT_G - 0.12 - namoLaiptine(o.h, o.marsas).dydis[1] / 2]), kampas: kamp(rem, 180), zona: `${q}-laipt` });
    R.zona(rem, `${q}-t`, 'tamburas', 'Priešdūminis tambūras', S(s, LAIPT_G, s + sw, g)); void tz;
    R.duris(rem, [s + sw / 2 - 0.55, LAIPT_G], [s + sw / 2 + 0.55, LAIPT_G], `${q}-t`, `${q}-laipt`, 2.1, { gaisr: true }); R.duris(rem, [s + sw / 2 - 0.55, g], [s + sw / 2 + 0.55, g], kor, `${q}-t`, 2.1, { gaisr: true });
    if (lw) { R.zona(rem, `${q}-lift`, 'liftu-sachta', 'Liftai', S(s + sw, g - LIFTO_G, s + sw + lw, g), { atvira: true }); for (let j = 0; j < o.liftu; j++) R.liftai.push({ c: taskas(rem, [s + sw + LIFTO_W * (j + 0.5), g - 0.12 - 1.3]), front: taskas(rem, [s + sw + LIFTO_W * (j + 0.5), g + 0.02]), kampas: kamp(rem, 180), nr });
      R.zona(rem, `${q}-sk`, 'technine', 'Skydinė ir skaitikliai', S(s + sw, 0, s + sw + lw, g - LIFTO_G)); R.duris(rem, [s + sw + lw, 1.2], [s + sw + lw, 2.05], `${q}-pr`, `${q}-sk`); }
    const p0 = s + sw + lw, c = p0 + pw / 2; R.zona(rem, `${q}-pr`, o.nr0 ? 'vestibiulis' : 'pagalbine', o.nr0 ? 'Įėjimas iš kiemo' : 'Vežimėlių ir dviračių patalpa', S(p0, 0, p0 + pw, g));
    R.duris(rem, [c - 0.55, g], [c + 0.55, g], kor, `${q}-pr`, 2.3); if (o.nr0) R.duris(rem, [c - 0.65, 0], [c + 0.65, 0], `${q}-pr`, 'LAUKAS', 2.4, { lauko: true, stogelis: true }); else if (o.pas !== 'rusys') R.langas(rem, [c - 0.5, 0], [c + 0.5, 0], { w: 1, h: 1.5, sill: 0.9, zona: `${q}-pr`, bendras: true });
    if (o.pas !== 'rusys') R.langas(rem, [s + sw / 2 - 0.6, 0], [s + sw / 2 + 0.6, 0], { w: 1.2, h: 1.6, sill: 1, zona: `${q}-laipt`, bendras: true });
    for (const x of [s, s + sw, p0, p0 + pw]) R.siena(rem, [x, 0], [x, g]); u = s + ws;
  });
  if (L - u > 0.5) ruozai.push([u, L]);
  R.siena(rem, [0, g], [L, g]); R.siena(rem, [0, g + KOR], [L, g + KOR]);
  const eile = (a, b, siaure, k) => {
    const rb = (x0, uz) => (siaure ? remas(rem, x0, g, uz, -1) : remas(rem, x0, g + KOR, uz, 1));
    if (o.pas === 'komercija' && !siaure) { const m = Math.max(1, Math.round((b - a) / 9)); for (let i = 0; i < m; i++) { const x0 = a + ((b - a) * i) / m, x1 = a + ((b - a) * (i + 1)) / m, z = `${id}-P${i + 1}`; R.zona(rem, z, 'prekyba', 'Parduotuvė arba kavinė', S(x0, g + KOR, x1, D)); R.duris(rem, [(x0 + x1) / 2 - 0.9, D], [(x0 + x1) / 2 + 0.9, D], z, 'LAUKAS', 2.4, { lauko: true }); vitrina(R, rem, x0, x1, D, z, 0.9); R.siena(rem, [x1, g + KOR], [x1, D]); } R.siena(rem, [a, g + KOR], [a, D]); return; }
    const e = uzpildyk(b - a, o.seka.slice(k).concat(o.seka.slice(0, k)));
    e.forEach((q, i) => {
      const x0 = a + q.u0, x1 = a + q.u1, kr = x0 < 0.05, ds = x1 > L - 0.05, veid = ds && !kr, bid = `${id}-${siaure ? 'K' : 'G'}${k + 1}${String.fromCharCode(65 + i)}`;
      R.butas(veid ? rb(x1, -1) : rb(x0, 1), bid, kor, { rusis: 'vienpusis', w: r3(x1 - x0), g, kambariai: q.n, sonas: kr || ds, balkonas: true });
      const [v0, v1] = siaure ? [0, g] : [g + KOR, D]; R.siena(rem, [x0, v0], [x0, v1]); R.siena(rem, [x1, v0], [x1, v1]);
    });
  };
  if (o.pas !== 'rusys') { eile(0, L, false, 0); ruozai.forEach(([a, b], i) => eile(a, b, true, i + 1)); }
  return { D, ws };
}

/** Galerinis korpusas: butai iš lauko galerijos (v<0), laiptinės su liftu galuose. */
export function galerinis(R, rem, id, L, o) {
  const g = o.g, S = R.S, lp = namoLaiptine(o.h, o.marsas).dydis, sw = lp[0] + 0.25, lw = o.liftas ? LIFTO_W : 0, gal = `${id}-gal`, ws = sw + lw;
  R.zona(rem, gal, 'galerija', 'Atvira galerija', S(0, -GALERIJA, L, 0), { lauke: true });
  const lang = [[0, true], ...(o.dvi ? [[L - ws, false]] : [])];
  lang.forEach(([s], i) => {
    const q = `${id}-L${i + 1}`, a = i ? s + lw : s; R.zona(rem, `${q}-laipt`, 'laiptine', `Laiptinė ${i + 1}`, S(a, 0, a + sw, LAIPT_G)); R.laiptai.push({ nr: i + 1, c: taskas(rem, [a + sw / 2, 0.12 + lp[1] / 2]), kampas: kamp(rem, 0), zona: `${q}-laipt` });
    R.duris(rem, [a + sw / 2 - 0.55, 0], [a + sw / 2 + 0.55, 0], gal, `${q}-laipt`, 2.1, { gaisr: true, lauko: true });
    const b = i ? s : s + sw; if (lw) { R.zona(rem, `${q}-lift`, 'liftu-sachta', 'Liftas', S(b, 0, b + lw, LIFTO_G), { atvira: true }); R.liftai.push({ c: taskas(rem, [b + lw / 2, 0.12 + 1.3]), front: taskas(rem, [b + lw / 2, -0.02]), kampas: kamp(rem, 0), nr: i + 1 }); R.zona(rem, `${q}-sk`, 'technine', 'Skydinė ir skaitikliai', S(b, LIFTO_G, b + lw, LAIPT_G)); R.duris(rem, [i ? b + lw : b, 3.6], [i ? b + lw : b, 4.45], `${q}-laipt`, `${q}-sk`); }
    R.zona(rem, `${q}-pr`, 'pagalbine', 'Vežimėlių ir dviračių patalpa', S(s, LAIPT_G, s + ws, g)); R.duris(rem, [a + sw / 2 - 0.45, LAIPT_G], [a + sw / 2 + 0.45, LAIPT_G], `${q}-laipt`, `${q}-pr`);
    for (const x of [s, s + ws]) R.siena(rem, [x, 0], [x, g]); R.siena(rem, [s, LAIPT_G], [s + ws, LAIPT_G]);
  });
  if (o.nr0) R.durys.push({ a: [0, 0], b: [0, 0], is: gal, i: 'LAUKAS', h: 0, atvira: true });
  const a = ws, b = o.dvi ? L - ws : L;
  uzpildyk(b - a, o.seka).forEach((q, i) => { const x0 = a + q.u0, x1 = a + q.u1, ds = x1 > L - 0.05; R.butas(ds ? remas(rem, x1, 0, -1) : remas(rem, x0, 0, 1), `${id}-G${String.fromCharCode(65 + i)}`, gal, { rusis: 'vienpusis', w: r3(x1 - x0), g, kambariai: q.n, sonas: ds, balkonas: true }); R.siena(rem, [x0, 0], [x0, g]); R.siena(rem, [x1, 0], [x1, g]); });
  return { D: g, ws };
}

/** Dalija ruožą [a,b] ties laikančių sienų vietomis; per siauri galai nepaliekami. */
export const dalyk = (a, b, lin, v0, v1, mn = 1.1) => { const o = [a]; for (const u of [...new Set(lin.filter((q) => Math.min(q.v1, v1) - Math.max(q.v0, v0) > 0.6).map((q) => q.u))].sort((x, y) => x - y)) if (u - o.at(-1) >= mn && b - u >= mn) o.push(u); o.push(b); return o.slice(1).map((x, i) => [o[i], x]); };
/** Rūsys: koridorius per visą korpusą, sandėliukai ir techninės patalpos – tarp viršutinių aukštų laikančių sienų (lin: [{u,v0,v1}]). */
export function rusioJuosta(R, rem, id, L, D, k0, k1, holai, laisva, prefix, lin = []) {
  const S = R.S, kor = `${id}-rk`; R.zona(rem, kor, 'koridorius', 'Rūsio koridorius', S(0, k0, L, k1)); let nr = prefix, ti = 0;
  const pav = ['Šilumos punktas', 'Vandens įvadas ir siurblinė', 'Dviračių saugykla', 'Vėdinimo įranga', 'Elektros įvadas'];
  for (const [a, b] of laisva) if (b - a > 0.8) for (const [x0, x1] of dalyk(a, b, lin, 0, k0, 1.3)) {      // kiemo pusė – techninės patalpos
    const z = `${id}-T${r3(x0)}`; R.zona(rem, z, 'technine', pav[ti++ % 5], S(x0, 0, x1, k0)); R.duris(rem, [(x0 + x1) / 2 - 0.45, k0], [(x0 + x1) / 2 + 0.45, k0], kor, z); if (x0 > a) R.siena(rem, [x0, 0], [x0, k0]);
  }
  const eile = (v0, v1, a, b, kv, kid) => { for (const [s0, s1] of dalyk(a, b, lin, v0, v1)) { if (s0 > a) R.siena(rem, [s0, v0], [s0, v1]); const m = Math.max(1, Math.floor((s1 - s0) / 1.55)); for (let i = 0; i < m; i++) { const x0 = s0 + ((s1 - s0) * i) / m, x1 = s0 + ((s1 - s0) * (i + 1)) / m; nr++; R.zona(rem, `${id}-S${nr}`, 'sandeliukas', `Sandėliukas ${nr}`, S(x0, v0, x1, v1)); R.duris(rem, [(x0 + x1) / 2 - 0.42, kv], [(x0 + x1) / 2 + 0.42, kv], kid, `${id}-S${nr}`); } } };
  for (const v of [k0, k1]) R.siena(rem, [0, v], [L, v]);
  const g = D - k1, us = [...new Set(lin.filter((q) => q.v1 > k1 + 1).map((q) => q.u))].sort((a, b) => a - b), sk = Math.floor(L / 26) + 1;
  if (g > 6.4) {
    const k2 = `${id}-rk2`, v = k1 + (D - 1.7 - k1) / 2; R.zona(rem, k2, 'koridorius', 'Sandėliukų koridorius', S(0, D - 1.7, L, D));
    // praėjimai tarp koridorių – prie laikančios sienos, kad jos nekirstų
    const tinka = [0, ...us].filter((u) => u + 2.7 <= L && !us.some((q) => q > u + 0.01 && q < u + 2.7)), pr = []; for (let i = 0; i < sk; i++) { const c = ((i + 0.5) * L) / sk, u = (tinka.length ? tinka : [Math.max(0, L / 2 - 0.8)]).slice().sort((a, b) => Math.abs(a - c) - Math.abs(b - c))[0]; if (!pr.includes(u)) pr.push(u); }
    pr.sort((a, b) => a - b); let nuo = 0; for (const [i, u] of [...pr, L].entries()) { if (u - nuo > 0.8) { eile(k1, v, nuo, u, k1, kor); eile(v, D - 1.7, nuo, u, D - 1.7, k2); } if (u < L) { const p = `${id}-rp${i}`; R.zona(rem, p, 'koridorius', 'Praėjimas', S(u, k1, u + 1.6, D - 1.7), { atvira: true }); R.anga(kor, p); R.anga(p, k2); if (u > 0.1) R.siena(rem, [u, k1], [u, D - 1.7]); nuo = u + 1.6; } }
  } else eile(k1, D, 0, L, k1, kor);
  for (const h of holai) R.anga(kor, h);
  return nr;
}
