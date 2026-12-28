// Parkingas: antžeminis, požeminis, mišrus; tiesi, sraigtinė ar pusaukščių rampa. Logika be 3D.
// Koordinatės – docs/SANDARA.md v1.1. Gatvė – +y pusėje (P), juostos eina x kryptimi.
import { Statyklis, staciakampis, plotas, viduje, pagalAprasa, apv } from '../hangaras/statyklis.js';
import { centras } from '../../branduolys/geom.js';
import { profilis, parinkSija } from '../../bendra/santvaros.js';
import { tiesiosIlgis, reikiamasPravaziavimas, RIBOS } from '../../bendra/rampos.js';
import { MASINOS, AUTO_SPALVOS, AUTO_RUSYS, maisa } from '../../bendra/masinos.js';
import { parametrai, sablonai } from './parametrai.js';
import { R, kertasi, tarpsniai, eiles, pakuok, vietosR, priesVieta, pasiekiama, suSkylemis } from './isdestymas.js';
import { branduolys, branduolioDuomenys } from './branduolys.js';
import { tikrink, evakuacija, kelioRiba, neigaliujuReikia, NORMOS, salt } from './tikrink.js';
export { rusioParkingas } from './rusys.js';

export const T = 0.5, SKERS = 6, GRUPE = 3, RAMPA = 6.8, JUOSTA_KRASTE = 8, PRIEANGIS = 1.5, PLOKSTE = { plokste: 0.3, plienas: 0.14, surenkamas: 0.12 }, DANGTIS = 0.8;
const SIJOS = ['IPE360', 'IPE400', 'IPE450', 'IPE500', 'IPE550', 'IPE600', 'HEA550', 'HEA600', 'HEA650', 'HEA700', 'HEA800'];
/** Perdangos aukštis po grindimis (plokštė + sijos), m. */
export function perdangosAukstis(kons, w, a, L, storis = 0) {
  if (kons === 'plokste') { const n = GRUPE * w + T, b = 2 * L + a, t0 = n > 8.7 && b > 17.4 ? 0.34 : n > 8.7 && b > 16.8 ? 0.33 : n > 8.1 || b > 16.25 ? 0.32 : 0.3, t = Math.max(t0, storis / 1000); return { viso: t, plokste: t }; }   // didesnis kolonų žingsnis – storesnė plokštė
  const tarpatramis = 2 * L + a, zingsnis = (GRUPE * w + T) / 3, g = PLOKSTE[kons] * 25 + 1, q = (1.35 * g + 1.3 * 2.5) * zingsnis;
  if (kons === 'plienas') { const s = parinkSija(SIJOS, tarpatramis, q, 2.5 * zingsnis, { riba: 250, Lz: 0.1 }); return { viso: 0.14 + profilis(s.profilis).h, plokste: 0.14, sija: s.profilis, eta: s.eta, zingsnis, tarpatramis }; }
  const h = Math.ceil(tarpatramis / 25.5 * 20) / 20; return { viso: h, plokste: 0.12, briauna: h - 0.12, zingsnis, tarpatramis };
}
export function sutvarkyk(param) {
  const pataisyta = [], p = pagalAprasa(parametrai, param, pataisyta), keisk = (k, v, kodel) => { if (p[k] === v) return; pataisyta.push({ param: k, buvo: p[k], tapo: v, kodel }); p[k] = v; };
  if (p.antzeminiai + p.pozeminiai < 1) keisk('antzeminiai', 1, 'Reikia bent vieno lygio');
  if (p.antzeminiai + p.pozeminiai > 8) keisk('pozeminiai', 8 - p.antzeminiai, 'Iš viso – ne daugiau kaip 8 lygiai');
  const viso = p.antzeminiai + p.pozeminiai, daug = viso > 1 || p.antzeminiai === 0;
  if (p.rampa === 'pusaukstis' && p.antzeminiai === 0) keisk('rampa', 'tiesi', 'Pusaukščiai po žeme be antžeminės dalies netelpa po lygiu paviršiumi');
  if (p.rampa === 'pusaukstis' && p.moduliai < 2 && viso > 1) keisk('moduliai', 2, 'Pusaukščiams reikia bent dviejų juostų – po vieną kiekvienai pusei');
  if (p.rampa === 'tiesi' && p.moduliai < 2 && viso > 1) keisk('rampa', 'isorine', 'Rampai viduryje reikia dviejų juostų, todėl ji perkelta prie krašto');
  if (p.forma === 'l' && (p.moduliai < 2 || p.rampa === 'pusaukstis')) keisk('forma', 'staciakampis', 'L formai reikia bent dviejų juostų ir ištisinių lygių');
  if (p.rampa === 'isorine' && p.pozeminiai > 0 && p.moduliai > 1) keisk('rampa', 'tiesi', 'Prie krašto einanti rampa užstotų laiptinių išėjimus iš požemio, todėl ji perkelta į vidurį');
  const mxM = p.pozeminiai > 0 && p.antzeminiai > 0 ? (p.rampa === 'pusaukstis' ? 4 : 3) : 5; if (p.moduliai > mxM) keisk('moduliai', mxM, 'Platesniame plane iš požemio iki laiptinės prie lauko sienos būtų daugiau kaip 40 m');
  const atvVirsus = p.antzeminiai > 0 && ['vietos', 'saule'].includes(p.virsus), sraig = p.rampa.startsWith('sraigt'), lyja = sraig || (p.rampa === 'isorine' && p.fasadas !== 'uzdaras' && p.antzeminiai > 0) || (p.rampa === 'pusaukstis' && atvVirsus);
  if (daug && lyja && p.nuolydis > NORMOS.nuolydis.neuzdengta) keisk('nuolydis', NORMOS.nuolydis.neuzdengta, `Nuo lietaus neuždengta rampa – ne statesnė kaip 10 % (${salt('parkingas_rampos_nuolydis')})`);
  const ap = Math.ceil((reikiamasPravaziavimas(p.vietosPlotis) + 0.35) * 4) / 4; if (p.pravaziavimas < ap) keisk('pravaziavimas', ap, 'Į tokio pločio vietą iš siauresnio pravažiavimo neįsukama');
  const pr = perdangosAukstis(p.karkasas, p.vietosPlotis, p.pravaziavimas, p.vietosIlgis, p.plokstesStoris), reikia = Math.ceil((pr.viso + 2.2 + (p.karkasas === 'plokste' ? 0.12 : 0.05)) * 20) / 20;
  if ((viso > 1 || !['vietos', 'saule'].includes(p.virsus) || p.antzeminiai === 0) && p.aukstis < reikia) keisk('aukstis', Math.min(3.4, reikia), 'Po perdanga turi likti 2,2 m laisvo aukščio');
  const gylis = () => p.pozeminiai * p.aukstis + (p.antzeminiai ? 0 : DANGTIS); if (gylis() > NORMOS.gylis) { let k = p.pozeminiai; while (k > 1 && k * p.aukstis + (p.antzeminiai ? 0 : DANGTIS) > NORMOS.gylis) k--; keisk('pozeminiai', k, `Požeminio parkingo grindys – ne giliau kaip ${NORMOS.gylis} m (${salt('parkingas_pozeminis_gylis')})`); }
  // rampos ilgis tarpsniais ir mažiausias pastato ilgis
  const g = GRUPE * p.vietosPlotis + T, Lr = tiesiosIlgis(p.aukstis, p.nuolydis), kR = Math.ceil((Lr + PRIEANGIS - T) / g), tiesi = viso > 1 && ['tiesi', 'isorine'].includes(p.rampa);
  let G = Math.max(2, Math.round((p.ilgis - 2 * SKERS - 3 * T) / g)); const Gmin = tiesi ? kR + (p.forma === 'l' ? 2 : 1) : p.forma === 'l' ? 4 : 2;
  if (G < Gmin) { G = Gmin; keisk('ilgis', Math.min(150, Math.ceil(2 * SKERS + 3 * T + G * g)), tiesi ? `Tiesi ${apv(Lr, 1).toString().replace('.', ',')} m rampa ir pravažiavimai trumpesniame pastate netelpa` : 'Trumpesniame plane netelpa pravažiavimai galuose'); }
  return { p, pataisyta, viso, G, kR, Lr, pr };
}
const krastas = (k, sar) => { const o = []; k.forEach((a, i) => { const b = k[(i + 1) % k.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; o.push(a); const t = []; for (const [x, y] of sar) { const s = (x - a[0]) * u[0] + (y - a[1]) * u[1], d = Math.abs((x - a[0]) * u[1] - (y - a[1]) * u[0]); if (d < 1e-3 && s > 0.02 && s < L - 0.02) t.push(s); } t.sort((x, y) => x - y).forEach((s, j) => { if (!j || s - t[j - 1] > 0.02) o.push([apv(a[0] + u[0] * s), apv(a[1] + u[1] * s)]); }); }); return o; };
/** Iškirpti iš kontūro stačiakampį, kurio viena kraštinė guli ant kontūro. */
export function iskirpk(k, r) {
  const kk = krastas(k, [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]]), c = [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]], yra = (p) => c.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.02);
  for (let i = 0; i < kk.length; i++) { const j = (i + 1) % kk.length, a = yra(kk[i]), b = yra(kk[j]); if (a < 0 || b < 0 || a === b) continue; const s = (b - a + 4) % 4; if (s === 2) continue; const vid = s === 1 ? [c[(a + 3) % 4], c[(b + 1) % 4]] : [c[(a + 1) % 4], c[(b + 3) % 4]]; return [...kk.slice(0, i + 1), ...vid, ...(j ? kk.slice(j) : [])].filter((q, u, v) => { const w = v[(u + 1) % v.length]; return Math.hypot(q[0] - w[0], q[1] - w[1]) > 0.02; }); }
  return k;
}
/** Renka vienodus elementus į vieną su `kartoti` (per visus lygius). */
class Rinkiklis {
  constructor(S) { this.S = S; this.m = new Map(); }
  d(rusis, sluoksnis, pos, dydis, o = {}) { const { kampas = 0, aukstas, ...l } = o, r = JSON.stringify([rusis, sluoksnis, dydis.map((v) => apv(v)), l, rusis === 'durys' ? aukstas : 0]); let e = this.m.get(r); if (!e) this.m.set(r, (e = { rusis, sluoksnis, dydis, l, aukstas, v: [] })); e.v.push([...pos, kampas]); }
  strypas(rusis, prof, a, b, o = {}) { const { aukstas, ...l } = o, r = JSON.stringify([rusis, prof, b.map((v, i) => apv(v - a[i])), l]); let e = this.m.get(r); if (!e) this.m.set(r, (e = { rusis, sluoksnis: 'konstrukcija', prof, b: b.map((v, i) => v - a[i]), l, aukstas, v: [] })); e.v.push([...a, 0]); }
  baik() { for (const e of this.m.values()) { const a = e.v[0]; if (e.prof) { this.S.strypas(e.rusis, e.prof, a.slice(0, 3), e.b.map((v, i) => a[i] + v), { ...(e.aukstas ? { aukstas: e.aukstas } : {}), ...e.l, kartoti: e.v.map((q) => [q[0] - a[0], q[1] - a[1], q[2] - a[2]]) }); continue; } this.S.deze(e.rusis, e.sluoksnis, a.slice(0, 3), e.dydis, { ...(e.aukstas ? { aukstas: e.aukstas } : {}), kampas: a[3], ...e.l, ...(e.v.length > 1 ? { kartoti: e.v.map((q) => [q[0] - a[0], q[1] - a[1], q[2] - a[2], ...(q[3] !== a[3] ? [q[3] - a[3]] : [])]) } : {}) }); } this.m.clear(); }
}
export { Rinkiklis };

/** Laiptinių vietos parenkamos pagal įvertį; jei tikrasis kelias (aplink rampas ir sienas) ilgesnis už ribą – laiptinių dedama daugiau, o kai ir to negana – mažinamas plotis. */
export function sukurk(param) {
  const nori = param?.pagalVietas === true ? pagalAprasa(parametrai, param, []).norimaVietu : 0;
  return nori ? pagalVietas(param, nori) : sukurkPagal(param);
}
/** Iš norimo vietų skaičiaus – ilgis ir juostos (lygių skaičius lieka žmogaus; pridedamas tik kai kitaip netelpa). Vietos skaičiuojamos tuo pačiu išdėstymu, tik be elementų. */
function pagalVietas(param, nori) {
  const v0 = sutvarkyk(param).p, sk = new Map(), kiek = (d) => { const k = `${d.moduliai}|${d.ilgis}|${d.antzeminiai}|${d.pozeminiai}`; if (!sk.has(k)) sk.set(k, kurk({ ...param, ...d }, 5, false, true)); return sk.get(k); };
  const zing = GRUPE * v0.vietosPlotis + T, ilgiai = []; for (let G = 2; ; G++) { const l = Math.ceil(2 * SKERS + 3 * T + G * zing); if (l > 150) break; if (l >= 30) ilgiai.push(l); }
  const ieskok = (lyg, mx) => { const kand = [];
    for (let moduliai = 1; moduliai <= mx; moduliai++) { let a = 0, b = ilgiai.length - 1; const f = (i) => kiek({ ...lyg, moduliai, ilgis: ilgiai[i] });
      if (f(b).vietu < nori) { kand.push({ ...f(b), ilgis: ilgiai[b], moduliai }); continue; } while (a < b) { const c = (a + b) >> 1; if (f(c).vietu >= nori) b = c; else a = c + 1; } for (const i of [a, a - 1]) if (i >= 0) kand.push({ ...f(i), ilgis: ilgiai[i], moduliai }); }
    const bauda = (k) => { const n = (k.vietu - nori) / nori, r = k.plotis > 0 ? Math.log(k.ilgisT / k.plotis / 1.7) : 0; return (n < 0 ? 0.25 - n * 8 : n * 3) + 0.2 * r * r; }; return kand.filter((k) => k.vietu > 0).sort((x, y) => bauda(x) - bauda(y)); };
  let lyg = { antzeminiai: v0.antzeminiai, pozeminiai: v0.pozeminiai }, mx = 5, m = null, ger = null;
  const daugiau = () => { const kitas = v0.antzeminiai ? { ...lyg, antzeminiai: lyg.antzeminiai + 1 } : { ...lyg, pozeminiai: lyg.pozeminiai + 1 }, q = sutvarkyk({ ...param, ...kitas }).p; if (q.antzeminiai !== kitas.antzeminiai || q.pozeminiai !== kitas.pozeminiai) return false; lyg = kitas; mx = 5; return true; };
  for (let b = 0; b < 14; b++) {
    const kd = ieskok(lyg, mx), k = kd[0], telpa = kd.some((q) => q.vietu >= nori); if (!telpa && daugiau()) continue;   // lygiai pridedami dar nekuriant modelio
    m = sukurkPagal({ ...param, ...lyg, ilgis: k.ilgis, moduliai: k.moduliai }); if (!ger || Math.abs(m.isvestis.vietu - nori) < Math.abs(ger.isvestis.vietu - nori)) ger = m;
    if (m.isvestis.vietu >= Math.min(k.vietu, nori) * 0.95) break; if (m.param.moduliai < k.moduliai) mx = m.param.moduliai; else if (!daugiau()) break;   // evakuacija leido siauresnį planą
  }
  const yra = ger.isvestis.vietu, pat = ger.pataisyta.filter((q) => !['ilgis', 'moduliai'].includes(q.param));
  for (const k of ['antzeminiai', 'pozeminiai']) if (ger.param[k] > v0[k]) pat.push({ param: k, buvo: v0[k], tapo: ger.param[k], kodel: `Norimoms ${nori} vietoms mažiau lygių neužtenka` });
  if (Math.abs(yra - nori) > nori * 0.1) pat.push({ param: 'norimaVietu', buvo: nori, tapo: yra, kodel: yra < nori ? 'Daugiau vietų su šiais lygiais, rampa ir evakuacijos keliais netelpa' : 'Mažesnis planas su šiais lygiais ir rampa neįmanomas – sumažinkite lygių skaičių' });
  ger.pataisyta = pat; ger.param = { ...ger.param, norimaVietu: nori }; ger.rodikliai.splice(1, 0, ['Norėta vietų', String(nori)]);
  return ger;
}
function sukurkPagal(param) {
  let p = param, m = null, dvi = false; { const q = sutvarkyk(param).p; dvi = q.rampa === 'sraigtai2' && q.moduliai * 2 * (q.ilgis - 15) / q.vietosPlotis * 0.8 * (q.antzeminiai + q.pozeminiai - 1) > 1000; } const papild = [], pridek = (param, buvo, tapo, kodel) => { const a = papild.find((q) => q.param === param); if (a) a.tapo = tapo; else papild.push({ param, buvo, tapo, kodel }); };
  for (let k = 0; k < 7; k++) {
    let gerai = false; for (const ats of [5, 13, 21]) { m = kurk(p, ats, dvi); if (!m.branduoliai.length || !evakuacija(m).some((e) => e.max > kelioRiba(e.aukstas.z, m.isvestis.atviras))) { gerai = true; break; } }
    if (gerai) { // daugiau kaip 1000 vietų ne žemės lygyje – dvi dvipusės rampos
      if (m.isvestis.neZemeje > 1000 && !dvi) { dvi = true; if (m.param.rampa !== 'sraigtai2') pridek('rampa', m.param.rampa, 'sraigtai2', `Daugiau kaip 1000 vietų – reikia dviejų dvipusių rampų (${salt('parkingas_rampu_skaicius')})`); p = { ...m.param, rampa: 'sraigtai2' }; continue; }
      break;
    }
    const b = m.param.moduliai; if (b < 2 || (b === 2 && ['pusaukstis', 'tiesi'].includes(m.param.rampa))) break;
    pridek('moduliai', b, b - 1, 'Platesniame plane kelias iki laiptinės viršytų evakuacijos ribą'); p = { ...m.param, moduliai: b - 1 };
  }
  if (papild.length) { m.pataisyta = [...sutvarkyk(param).pataisyta.filter((q) => !papild.some((a) => a.param === q.param)), ...papild]; }
  return m;
}
function kurk(param, atsarga, dvi = false, tikVietos = false) {
  const { p, pataisyta, viso, G, kR, Lr, pr } = sutvarkyk(param), w = p.vietosPlotis, L = p.vietosIlgis, a = p.pravaziavimas, h = p.aukstis, n = p.moduliai;
  const split = p.rampa === 'pusaukstis' && viso > 1, kraste = p.rampa === 'isorine' && viso > 1, viduj = p.rampa === 'tiesi' && viso > 1, sraigtu = viso > 1 || p.antzeminiai === 0 ? { sraigtas: 1, sraigtai2: 2 }[p.rampa] || 0 : 0, atvBokstas = p.antzeminiai === 0;
  const dO = Math.max(L + 0.4, 5.4, atvBokstas ? 5.75 : 0), cr = split ? 7.8 : SKERS, nA = Math.ceil(n / 2), rs = split ? tiesiosIlgis(h / 2, p.nuolydis) : 0, tarpas = split ? Math.max(0.6, rs - 2 * dO) : 0;
  const tr = tarpsniai({ G, gr: GRUPE, w, cr, t: T }), X = tr.W / 2, B = tr.tarpsniai, Z = tr.zonos;
  const e0 = eiles({ n, L, a, kr: dO, y0: kraste ? JUOSTA_KRASTE : 0, skilimas: split ? nA : -1, tarpas, platus: p.forma === 'l' ? Math.ceil(n / 2) - 1 : -1 }), Y = e0.y1 / 2; for (const q of [...e0.eiles, ...e0.juostos]) { q.y0 -= Y; q.y1 -= Y; }
  const E = e0.eiles, J = e0.juostos, eil = (m, u) => E.find((q) => q.m === m && q.puse === u);
  // L forma: viršutiniai moduliai trumpesni
  const m1 = p.forma === 'l' ? Math.ceil(n / 2) : n, gc = p.forma === 'l' ? Math.max(viduj ? kR + 1 : 2, Math.round((G + 1) * 0.5)) : G + 1, yra = (m, b) => m < m1 || b <= gc, pask = (m) => (m < m1 ? G + 1 : gc);
  const xL = Z[gc + 1][1], yL = p.forma === 'l' ? E.find((q) => q.m === m1 && q.puse === 'a').y0 : Y;
  const pilnas = p.forma === 'l' && gc < G + 1 ? [[-X, -Y], [X, -Y], [X, yL], [xL, yL], [xL, Y], [-X, Y]] : staciakampis(-X, -Y, X, Y);
  /* ── Lygiai ── */
  const plk = [], dangtis = atvBokstas ? DANGTIS : 0, stogoVietos = p.antzeminiai > 0 && ['vietos', 'saule'].includes(p.virsus);
  for (let k = -p.pozeminiai; k < p.antzeminiai; k++) for (const pusė of split ? ['A', 'B'] : [null]) {
    const z = k * h - dangtis + (pusė === 'B' ? h / 2 : 0), atviras = stogoVietos && k === p.antzeminiai - 1;
    plk.push({ k, puse: pusė, z: apv(z), h: atviras ? 1.3 : h, atviras });
  }
  plk.sort((x, y) => x.z - y.z); const neig = plk.filter((q) => q.z < -0.01).length;
  plk.forEach((q, i) => { q.i = i; q.nr = i < neig ? i - neig : i - neig + 1; q.id = 'a' + q.nr; q.pav = split ? `${q.k < 0 ? '−' + -q.k : q.k + 1}${q.puse} lygis` : q.nr < 0 ? `−${-q.nr} lygis` : q.atviras && viso > 1 ? `${q.nr} lygis – stogo aikštelė` : `${q.nr} lygis`; q.zemeje = Math.abs(q.z) < 0.01; });
  const eilL = (q) => E.filter((e) => !split || (e.m < nA) === (q.puse === 'A')), juoL = (q) => J.filter((e) => !split || (e.m < nA) === (q.puse === 'A'));
  const zVirs = plk[plk.length - 1].z + (plk[plk.length - 1].atviras ? 0 : h), S = new Statyklis(plk[0].id), K = new Rinkiklis(S);
  const C = { dvi, p, S, K, X, Y, B, Z, E, J, plk, h, w, L, a, n, G, kR, Lr, pr, dO, cr, split, kraste, viduj, sraigtu, zVirs, viso, nA, tarpas, rs, dangtis, atvBokstas, pilnas, yra, pask, gc, zonos: [], rampos: [], ivaziavimai: [], pradzios: [], angosFasade: {}, anga: {}, branduoliai: [], isejimai: [], z0: plk[0].z };
  /* ── Kas kur: skersiniai, rampos, įvažiavimai ── */
  const blk = { bendri: [], pagal: new Map(plk.map((q) => [q.id, []])) }, skers = [];   // blokuoti stačiakampiai eilėse
  for (let m = 0; m + 1 < n; m++) { if (split && m === nA - 1) continue; const l = Math.min(pask(m), pask(m + 1)), y0 = eil(m, 'v').y0, y1 = eil(m + 1, 'a').y1; for (const b of new Set([0, l])) skers.push(R(B[b].x0, y0, B[b].x1, y1)); }
  if (kraste) for (const b of [0, G + 1]) skers.push(R(B[b].x0, eil(0, 'a').y0, B[b].x1, eil(0, 'a').y1));
  rampos(C, blk, skers, eil);
  blk.bendri.push(...skers);
  // įvažiavimai per P pusės eilę ant žemės
  const zeme = plk.find((q) => q.zemeje);
  if (zeme) { const e = eil(split && zeme.puse === 'A' ? 0 : n - 1, split && zeme.puse === 'A' ? 'a' : 'v'), apacia = e.puse === 'a'; const l = [0, ...(p.ivaziavimai > 1 && pask(n - 1) > 2 ? [apacia ? G + 1 : pask(n - 1)] : [])];
    for (const b of l) { const r = R(B[b].x0, e.y0, B[b].x1, e.y1), x = (r.x0 + r.x1) / 2, ys = apacia ? e.y0 : e.y1; blk.pagal.get(zeme.id).push(r); C.ivaziavimai.push({ x, y: ys, kr: apacia ? -1 : 1, r, tarp: b }); C.pradzios.push({ aukstas: zeme.id, t: [x, ys + (apacia ? 1.6 : -1.6)] }); } }
  /* ── Laiptinės su liftais ── */
  C.ats = atsarga; C.apsaugotas = viso === 1 && p.antzeminiai === 1; if (!C.apsaugotas) branduoliuVietos(C, blk, eil);
  /* ── Vietos ── */
  const kop = new Map();
  for (const q of plk) {
    const bl = [...blk.bendri, ...blk.pagal.get(q.id)], v = [];
    for (const e of eilL(q)) for (let b = 0; b < B.length; b++) {
      if (!yra(e.m, b)) continue; const g = B[b].galas || (p.forma === 'l' && b === gc && false), er = bl.filter((r) => kertasi(r, { x0: B[b].x0, x1: B[b].x1, y0: e.y0, y1: e.y1 }));
      const laisva = (r) => { for (const o of er) if (kertasi(r, o)) return o.x1; return true; }, ww = g ? cr / 2 > 3.4 ? w + 0.2 : cr / 2 : w, s = pakuok(e, B[b].x0, B[b].x1, ww, L, laisva);
      s.forEach((x) => { x.m = e.m; x.puse = e.puse; x.b = b; x.krastas = e.puse === 'a' ? e.m === 0 : e.m === n - 1; x.gylis = e.y1 - e.y0; if (g) x.tipas = 'plati'; }); v.push(...s);
    }
    q.vietos = v; void kop;
  }
  /* ── Vietų rūšys ── */
  if (tikVietos) return { vietu: plk.reduce((s, q) => s + q.vietos.length, 0), ilgisT: 2 * X, plotis: 2 * Y };
  rusys(C);
  /* ── Konstrukcija, laiptinės, rampos, fasadas, įranga ── */
  konstrukcija(C); for (const b of C.branduoliai) branduolys(C, b); rampuElementai(C); vidus(C); virsus(C); lauke(C); K.baik();
  const aukstai = plk.map((q) => ({ id: q.id, nr: q.nr, pav: q.pav, z: q.z, h: q.h, paskirtis: 'parkingas', kontura: C.kontura(q), skyles: C.skyles(q), pasukta: 0 }));
  // laiptinės ir lifto angos perdangoje – ne patalpų plotas (kitaip patalpos išeina didesnės už bendrą plotą)
  for (const z of C.zonos) { if (z.paskirtis === 'parkingas') continue; const an = aukstai.find((q) => q.id === z.aukstas).skyles.filter((s) => { const c = centras(s); return viduje(c[0], c[1], z.kontura) && plotas(s) < plotas(z.kontura) - 0.05; }); if (an.length) z.kontura = suSkylemis(z.kontura, an).map((t) => t.map((v) => apv(v))); }
  const visos = plk.flatMap((q) => q.vietos), kiek = {}; for (const v of visos) kiek[v.tipas] = (kiek[v.tipas] || 0) + 1;
  const bendras = aukstai.reduce((s, q) => s + plotas(q.kontura) - q.skyles.reduce((x, y) => x + plotas(y), 0), 0), v0 = 12;
  const dsk = C.dezute || { x0: -X, x1: X, y0: -Y, y1: Y };
  return {
    v: 1, tipas: 'parkingas', param: p, pav: `Parkingas, ${visos.length} ${zodis(visos.length)}`, pataisyta,
    sklypas: { kontura: staciakampis(dsk.x0 - v0, dsk.y0 - v0, dsk.x1 + v0, dsk.y1 + v0 + 4), ivaziavimai: C.ivaziavimai.map((i) => [i.x, i.kr > 0 ? dsk.y1 + v0 + 4 : dsk.y0 - v0]) },
    asys: { x: Z.map((z) => apv((z[0] + z[1]) / 2)), y: [...new Set(E.map((e) => apv(e.puse === 'a' ? e.y0 : e.y1)))] }, aukstai, branduoliai: C.branduoliai.map((b) => ({ id: b.id, kontura: staciakampis(b.r.x0, b.r.y0, b.r.x1, b.r.y1), nuo: b.nuo, iki: b.iki, liftai: b.liftas ? 1 : 0, laiptines: 1 })),
    zonos: C.zonos, elementai: S.elementai, fasadai: C.fasadai || [], stogas: { rusis: atvBokstas ? 'zalias' : p.virsus === 'zalias' ? 'zalias' : stogoVietos ? 'aikstele' : 'plokscias', nuolydis: 2, medz: stogoVietos && p.virsus !== 'zalias' && !atvBokstas ? 'parkingo-danga' : 'bitumas', param: {} }, vartotojo: {}, rodikliai: [['Vietos', String(visos.length)], ['Matmenys', `${Math.round(dsk.x1 - dsk.x0)} × ${Math.round(dsk.y1 - dsk.y0)} m`], ...(p.pozeminiai > 0 && p.antzeminiai > 0 ? [['Gylis', `${String(apv(-plk[0].z, 1)).replace('.', ',')} m`]] : []), ['Neįgaliųjų vietos', String(kiek.neigaliuju || 0)], ['Įkrovimo vietos', String(kiek.ev || 0)], ['Plotas vienai vietai', `${String(apv(bendras / Math.max(1, visos.length), 1)).replace('.', ',')} m²`], ['Laisvas aukštis', `${String(apv(h - pr.viso - (p.karkasas === 'plokste' ? 0.1 : 0.03), 2)).replace('.', ',')} m`]],
    isvestis: { vietu: visos.length, neZemeje: plk.filter((q) => Math.abs(q.z) > 0.01).reduce((s, q) => s + q.vietos.length, 0), vietos: kiek, plotasVietai: apv(bendras / Math.max(1, visos.length), 1), lygiai: viso, laisvasAukstis: apv(h - pr.viso - (p.karkasas === 'plokste' ? 0.1 : 0.03), 2), perdanga: pr, rampos: C.rampos, pradzios: C.pradzios, isejimai: C.isejimai, pravaziavimas: a, vieta: [w, L], atviras: arAtviras(C), gylis: apv(Math.max(0, -plk[0].z), 2), atstumuRiba: C.riba, kolona: C.kolona, dumai: C.dumai, kontura: pilnas.map((q) => q.map((v) => apv(v))) },
  };
}
export const zodis = (k) => (k % 10 === 1 && k % 100 !== 11 ? 'vieta' : k % 10 === 0 || (k % 100 > 10 && k % 100 < 20) ? 'vietų' : 'vietos');
const arAtviras = (C) => C.plk.some((q) => q.nr > 0) && C.p.fasadas !== 'uzdaras';

/* ───────────── Rampos ───────────── */
function rampos(C, blk, skers, eil) {
  const { p, B, plk, X, Y, h, Lr, kR, n, G, nA } = C, prideti = (nuo, iki, o) => C.rampos.push({ nuo: nuo.id, iki: iki.id, dz: apv(iki.z - nuo.z), z: nuo.z, ...o });
  if (C.viduj || C.kraste) {
    const m = Math.floor(n / 2) - 1, x0 = B[1].x0 + PRIEANGIS, x1 = x0 + Lr, y = C.kraste ? -Y + 0.55 + RAMPA / 2 : (eil(m, 'v').y0 + eil(m + 1, 'a').y1) / 2, r = R(x0, y - RAMPA / 2, x1, y + RAMPA / 2);
    if (C.viduj) { blk.bendri.push(R(B[1].x0 - T, eil(m, 'v').y0, B[kR].x1 + T, eil(m + 1, 'a').y1)); skers.push(R(B[Math.min(kR + 1, C.pask(m + 1))].x0 - T, eil(m, 'v').y0, B[Math.min(kR + 1, C.pask(m + 1))].x1, eil(m + 1, 'a').y1)); }
    for (let i = 0; i + 1 < plk.length; i++) prideti(plk[i], plk[i + 1], { tipas: 'tiesi', r, kelias: rampKelias(x0, y, plk[i].z, plk[i + 1].z - plk[i].z, p.nuolydis), a: [x0 - 1.6, y], b: [x1 + 1.4, y], plotis: RAMPA - 0.3, ziotis: C.viduj ? L2(C) / 2 - 0.9 : JUOSTA_KRASTE / 2 });
    C.rampR = r;
  }
  if (C.split) {
    const ya = eil(nA - 1, 'v').y1, yb = eil(nA, 'a').y0, yc = (ya + yb) / 2, y0 = yc - C.rs / 2, y1 = yc + C.rs / 2; C.puseY = [ya, yb]; C.tarpR = [];
    for (let i = 0; i + 1 < plk.length; i++) { const A = plk[i], D = plk[i + 1], galas = A.puse === 'A' ? G + 1 : 0, b = B[galas], x = (b.x0 + b.x1) / 2, kr = A.puse === 'A' ? 1 : -1, s = kr > 0 ? y0 : y1, r = R(b.x0, y0, b.x1, y1);
      const k0 = tiesiosTaskai(D.z - A.z, p.nuolydis).map(([u, z]) => [apv(x), apv(s + kr * u), apv(A.z + z)]); prideti(A, D, { tipas: 'tiesi', r, kelias: k0, a: [x, s - kr * 1.6], b: [x, s + kr * (C.rs + 1.6)], plotis: C.cr - 0.4, ziotis: C.cr / 2 });
      for (const q of [A, D]) { const e = q.puse === 'A' ? eil(nA - 1, 'v') : eil(nA, 'a'); blk.pagal.get(q.id).push(R(b.x0, e.y0, b.x1, e.y1)); (C.anga[q.id] ||= []).push(q.puse === 'A' ? R(b.x0, y0, b.x1, ya) : R(b.x0, yb, b.x1, y1)); } }
  }
  const dv = C.atvBokstas;                                  // požeminiam reikia išvažiavimo į paviršių
  for (let s = 0; s < C.sraigtu; s++) {
    const juostos = C.sraigtu === 2 && !C.dvi ? 1 : 2, pl = juostos === 2 ? RIBOS.juostaSraigte : 4.2, lyg = [...plk.map((q) => q.z), ...(dv ? [0] : [])], dzM = Math.max(...lyg.slice(1).map((z, i) => z - lyg[i])); let r0 = juostos === 2 ? 6 : 6.5, Rr, fi;
    for (let i = 0; i < 80; i++) { Rr = r0 + juostos * pl + (juostos - 1) * 0.25; fi = Math.asin(4.4 / (Rr + 0.2)); if (dzM / ((2 * Math.PI - 2 * fi) * (r0 + pl / 2)) * 100 <= p.nuolydis) break; r0 += 0.2; }
    const puse = s === 0 ? -1 : 1, jn = C.J.filter((q) => C.pask(q.m) === G + 1 || puse < 0), cy = n % 2 === 0 && puse < 0 ? (eil(n / 2 - 1, 'v').y0 + eil(n / 2, 'a').y1) / 2 : jn.map((q) => (q.y0 + q.y1) / 2).sort((x, y) => Math.abs(x) - Math.abs(y))[0], cx = puse * (X + Rr + 0.9), th = puse < 0 ? 0 : Math.PI, kryptis = s === 0 ? 1 : -1, rv = (r0 + Rr) / 2;
    const kel = (z0, z1) => { const o = [], T0 = th, pilnas = 2 * Math.PI, N = 60, ta = (f, z) => o.push([apv(cx + rv * Math.cos(T0 + kryptis * f)), apv(cy + rv * Math.sin(T0 + kryptis * f)), apv(z)]); ta(0, z0); ta(fi * 0.55, z0); ta(fi, z0); for (let i = 1; i < N; i++) { const f = fi + (pilnas - 2 * fi) * i / N; ta(f, z0 + (z1 - z0) * i / N); } ta(pilnas - fi, z1); ta(pilnas - fi * 0.55, z1); ta(pilnas, z1); return o; };
    const sr = { c: [cx, cy], r0, R: Rr, fi, puse, th, kryptis, pl, juostos, z0: lyg[0], z1: lyg[lyg.length - 1], nuolydis: apv(dzM / ((2 * Math.PI - 2 * fi) * (r0 + pl / 2)) * 100, 1) }; (C.sraigtai ||= []).push(sr);
    const a = [puse * (X - 1.4), cy];
    for (let i = 0; i + 1 < lyg.length; i++) { const A = plk[i], D = plk[i + 1]; if (D) prideti(A, D, { tipas: 'sraigtas', nr: s, kelias: kel(lyg[i], lyg[i + 1]), a, b: a, plotis: Rr - r0, nuolydis: sr.nuolydis }); else { C.rampos.push({ nuo: A.id, iki: null, dz: apv(lyg[i + 1] - lyg[i]), z: A.z, tipas: 'sraigtas', nr: s, kelias: kel(lyg[i], lyg[i + 1]), a, b: a, plotis: Rr - r0, nuolydis: sr.nuolydis }); C.pradzios.push({ aukstas: A.id, t: a }); } }
    (C.jungtys ||= []).push(R(puse * (X - 0.01), cy - 4.4, puse * (X + 0.9 + Rr * (1 - Math.cos(fi)) + 0.4), cy + 4.4));
  }
  if (dv && !C.sraigtu) {                                   // tranšėja iš viršutinio požeminio lygio į paviršių
    const q = plk[plk.length - 1], j = C.J[n - 1], y = (j.y0 + j.y1) / 2, nu = Math.min(10, p.nuolydis), l = tiesiosIlgis(-q.z, nu), kelias = rampKelias(-X, y, q.z, -q.z, nu, -1), r = R(-X - l, y - RAMPA / 2, -X, y + RAMPA / 2);
    C.rampos.push({ nuo: q.id, iki: null, dz: apv(-q.z), z: q.z, tipas: 'transeja', r, kelias, a: [-X + 1.4, y], b: [-X - l - 1, y], plotis: RAMPA - 0.3 }); C.transeja = { r, q, l, y }; C.pradzios.push({ aukstas: q.id, t: [-X + 1.4, y] }); C.ivaziavimai.push({ x: -X - l - 3, y, kr: 1, transeja: true });
  }
  for (const r of C.rampos) { let m = 0; for (let i = 1; i < r.kelias.length; i++) { const q = r.kelias[i - 1], s = r.kelias[i], l = Math.hypot(s[0] - q[0], s[1] - q[1]); if (l > 1e-6) m = Math.max(m, Math.abs(s[2] - q[2]) / l); } r.nuolydis ??= apv(m * 100, 1); }
  // paskutinė rampa kyla į atvirą viršų: statesnė nei 10 % – su stogeliu, kad nelytų
  { const virsuje = plk[plk.length - 1]; if (virsuje.atviras) for (const r of C.rampos) if (r.tipas === 'tiesi' && plk.find((q) => q.id === r.iki)?.atviras) { if (C.rampR && r.nuolydis > NORMOS.nuolydis.neuzdengta + 0.1) C.stogelis = virsuje; else r.neuzdengta = true; } if (C.kraste && p.fasadas !== 'uzdaras' && p.antzeminiai) for (const r of C.rampos) r.neuzdengta = true; }
  C.dezute = { x0: -X, x1: X, y0: -Y, y1: Y }; for (const s of C.sraigtai || []) { C.dezute.x0 = Math.min(C.dezute.x0, s.c[0] - s.R - 0.6); C.dezute.x1 = Math.max(C.dezute.x1, s.c[0] + s.R + 0.6); C.dezute.y0 = Math.min(C.dezute.y0, s.c[1] - s.R - 0.6); C.dezute.y1 = Math.max(C.dezute.y1, s.c[1] + s.R + 0.6); } if (C.transeja) C.dezute.x0 = C.transeja.r.x0 - 8;
}
const L2 = (C) => 2 * C.L;
const tiesiosTaskai = (dz, nu, per = RIBOS.perejimas) => { const l = tiesiosIlgis(dz, nu), i = nu / 100; return i > 0.1 ? [[0, 0], [per, per * i / 2], [l - per, dz - per * i / 2], [l, dz]] : [[0, 0], [l, dz]]; };
const rampKelias = (x, y, z, dz, nu, kr = 1) => tiesiosTaskai(dz, nu).map(([u, v]) => [apv(x + kr * u), apv(y), apv(z + v)]);

/* ───────────── Laiptinės: kur ───────────── */
function branduoliuVietos(C, blk, eil) {
  const { B, plk, n, J, p } = C, pusės = C.split ? ['A', 'B'] : [null], poz = plk.some((q) => q.nr < 0), riba = (C.riba = Math.min(...plk.map((q) => kelioRiba(q.z, arAtviras(C)))));
  for (const pu of pusės) {
    const kand = [], uzimta = (r) => [...blk.bendri, ...[...blk.pagal.values()].flat()].some((q) => kertasi(q, r));
    for (const [m, u] of pu === 'A' ? [[0, 'a']] : pu === 'B' ? [[n - 1, 'v']] : [[n - 1, 'v'], [0, 'a']]) { const e = eil(m, u); for (let b = 1; b < B.length - 1; b++) { if (!C.yra(m, b) || b >= C.pask(m) || (C.kraste && u === 'a' && b <= C.kR + 1)) continue; const r = R(B[b].x0, e.y0, B[b].x1, e.y1); if (!uzimta(r)) kand.push({ e, b, r, d: [B[b].x0 + 6.2, u === 'v' ? e.y0 : e.y1] }); } }
    // po parku laiptinė gali stovėti ir plano viduje (galva – paviljonas parke): užima eilės galą ir dalį priešingos eilės
    if (C.atvBokstas) for (let m = 0; m + 1 < n; m++) { const e = eil(m, 'v'), f = eil(m + 1, 'a'); for (let b = 2; b < Math.min(C.pask(m), C.pask(m + 1)) - 1; b++) { const vis = R(B[b].x0, e.y0, B[b].x1, f.y1); if (!uzimta(vis)) kand.push({ e, b, r: R(B[b].x0, e.y0, B[b].x1, e.y0 + C.dO), vis, d: [B[b].x0 + 6.2, e.y0] }); } }
    if (C.atvBokstas && p.forma === 'l') for (let m = 0; m + 1 < n; m++) { const e = eil(m, 'v'); for (let b = 1; b < B.length - 1; b++) if (C.yra(m, b) && !C.yra(m + 1, b) && b < C.pask(m) && e.y1 - e.y0 >= C.dO - 1e-6) { const r = R(B[b].x0, e.y0, B[b].x1, e.y1); if (!uzimta(r)) kand.push({ e, b, r, d: [B[b].x0 + 6.2, e.y0] }); } }
    const tsk = J.filter((j) => !pu || (j.m < C.nA) === (pu === 'A')).flatMap((j) => B.map((b, i) => (C.yra(j.m, i) ? [[(b.x0 + b.x1) / 2, j.y0 - 3], [(b.x0 + b.x1) / 2, j.y1 + 3]] : []))).flat(), D = kand.map((k) => tsk.map((t) => { const x = Math.abs(t[0] - k.d[0]), y = Math.abs(t[1] - k.d[1]); return (Math.max(x, y) + 0.414 * Math.min(x, y)) * 1.05; }));
    if (kand.length < 1) continue; let sp = [0, Math.min(1, kand.length - 1)], ge = Infinity;
    const per = 1.5 * Math.sqrt(2 * (C.X * 2 + C.Y * 2)) * 0.9;
    for (let i = 0; i < kand.length; i++) for (let j = i + 1; j < kand.length; j++) { const Di = D[i], Dj = D[j], at = Math.hypot(kand[i].d[0] - kand[j].d[0], kand[i].d[1] - kand[j].d[1]), prid = Math.max(0, per - at) * 3; let mx = 0; if (prid < ge) for (let t = 0; t < Di.length; t++) { const g = Di[t] < Dj[t] ? Di[t] : Dj[t]; if (g > mx) { mx = g; if (mx + prid >= ge) break; } } const v = mx + prid; if (v < ge - 1e-9) { ge = v; sp = [i, j]; } }
    // kiek laiptinių reikia: 2, 3, … ; vietos gerinamos po vieną, kol toliausias taškas telpa į ribą
    const blogis = (im) => { let v = 0, su = 0; for (let t = 0; t < tsk.length; t++) { let g = Infinity; for (const i of im) if (D[i][t] < g) g = D[i][t]; if (g > v) v = g; if (g > riba - C.ats) su += g - riba + C.ats; } return su > 0 ? 1000 + su : v; };
    // tas pats įvertis, kai prie jau suskaičiuotų atstumų pridedama viena laiptinė (daug greičiau nei kaskart iš naujo)
    const arti = (im) => { const g = new Float64Array(tsk.length).fill(Infinity); for (const i of im) { const d = D[i]; for (let t = 0; t < g.length; t++) if (d[t] < g[t]) g[t] = d[t]; } return g; }, suViena = (g0, i) => { const d = D[i], L0 = riba - C.ats; let v = 0, su = 0; for (let t = 0; t < g0.length; t++) { const g = d[t] < g0[t] ? d[t] : g0[t]; if (g > v) v = g; if (g > L0) su += g - riba + C.ats; } return su > 0 ? 1000 + su : v; };
    let im = [...new Set(sp)]; while (blogis(im) > riba - C.ats && im.length < Math.min(10, kand.length)) {
      let gi = -1, gv = Infinity; const g1 = arti(im); for (let i = 0; i < kand.length; i++) if (!im.includes(i)) { const v = suViena(g1, i); if (v < gv - 0.01) { gv = v; gi = i; } } if (gi < 0 || (im.length > 1 && gv > 1000 && gv - 1000 > (blogis(im) - 1000) * 0.93)) break; im.push(gi);
      for (let ra = 0; ra < 3; ra++) for (let q = 0; q < im.length; q++) { let gb = blogis(im), gk = im[q]; const g1 = arti(im.filter((_, w) => w !== q)); for (let i = 0; i < kand.length; i++) if (!im.includes(i)) { const v = suViena(g1, i); if (v < gb - 0.05) { gb = v; gk = i; } } im[q] = gk; }
    }
    im.forEach((i, nr) => { const k = kand[i], pp = plk.filter((q) => !pu || q.puse === pu); blk.bendri.push(k.vis || k.r); C.branduoliai.push({ id: `laiptine-${C.branduoliai.length + 1}`, nr: C.branduoliai.length + 1, r: k.r, e: k.e, b: k.b, plk: pp, nuo: pp[0].nr, iki: pp[pp.length - 1].nr, liftas: !C.split || nr === 0, ...branduolioDuomenys(k.r, k.e.puse === 'v' ? 1 : -1) }); });
  }
  // pėsčiųjų takas per vidurines eiles ties kiekviena laiptine
  C.takai = [];
  for (const b of C.branduoliai) { const x = b.T(6.2, 0)[0], r0 = [x - 0.85, x + 0.85]; for (let m = 0; m < n; m++) { if (C.split && (m < C.nA) !== (b.plk[0].puse === 'A')) continue; if (!C.yra(m, b.b)) continue; const j = J[m]; C.takai.push({ x, y0: j.y0, y1: j.y1, zebras: true, plk: b.plk }); for (const u of ['a', 'v']) { const e = eil(m, u); if (e === b.e || (u === 'a' && m === 0) || (u === 'v' && m === n - 1) || (C.split && ((u === 'v' && m === C.nA - 1) || (u === 'a' && m === C.nA)))) continue; const r = R(r0[0], e.y0, r0[1], e.y1); if (C.yra(u === 'a' ? m - 1 : m + 1, b.b) && !blk.bendri.some((q) => kertasi(q, r))) { blk.bendri.push(r); C.takai.push({ x, y0: e.y0, y1: e.y1, zebras: false, plk: b.plk }); } } } }
}

/* ───────────── Vietų rūšys: negalios, šeimų, įkrovimo ───────────── */
function rusys(C) {
  const { p, plk } = C, visos = plk.flatMap((q) => q.vietos.map((v) => ({ v, q }))), N = visos.length, iej = C.branduoliai.length ? null : C.ivaziavimai[0];
  const durys = (q) => (iej ? [[iej.x, iej.y]] : C.branduoliai.filter((b) => b.plk.includes(q) && (b.liftas || !C.branduoliai.some((c) => c.liftas && c.plk.includes(q)))).map((b) => b.T(6.2, 0))), at = (o) => { const t = priesVieta(o.v); return Math.min(...durys(o.q).map((d) => Math.abs(d[0] - t[0]) + Math.abs(d[1] - t[1]))); };
  // žmonėms su negalia: 3,9 m pločio vieta (2,4 + 1,5 m) kraštinėje eilėje prie lifto – trys įprastos vietos virsta viena tokia ir viena šeimų vieta
  const reikia = Math.max(neigaliujuReikia(N), Math.ceil(N * p.neigaliuju / 100)); let yra = 0, seimu = 0;
  const gr = new Map(); for (const o of visos) if (o.v.gylis >= 5.2 - 1e-6 && !C.B[o.v.b].galas) { const k = o.q.id + '|' + o.v.m + o.v.puse + o.v.b; if (!gr.has(k)) gr.set(k, []); gr.get(k).push(o); }
  const gg = [...gr.values()].filter((g) => g.length === GRUPE).map((g) => ({ g, d: at(g[1]) + (g[0].q.nr > 0 ? g[0].q.nr - 1 : -g[0].q.nr) * 0.8 })).sort((x, y) => x.d - y.d);
  for (const { g } of gg) {
    if (yra >= reikia) break; const q = g[0].q, x0 = g[0].v.x - g[0].v.w / 2, plotis = GRUPE * C.w, wn = 3.9, liko = plotis - wn, v0 = g[0].v, Ln = Math.max(5.2, C.L), y = v0.kr > 0 ? v0.y + C.L / 2 - Ln / 2 : v0.y - C.L / 2 + Ln / 2;
    q.vietos = q.vietos.filter((v) => !g.some((o) => o.v === v)); const prie = durys(q)[0] || [0, 0], kaire = Math.abs(prie[0] - x0) < Math.abs(prie[0] - x0 - plotis), xn = kaire ? x0 + wn / 2 : x0 + plotis - wn / 2, xl = kaire ? x0 + wn + liko / 2 : x0 + liko / 2;
    q.vietos.push({ ...v0, x: xn, w: wn, L: Ln, y, tipas: 'neigaliuju' }, { ...v0, x: xl, w: liko, tipas: 'seimos' }); yra++; seimu++;
  }
  const likusios = plk.flatMap((q) => q.vietos.filter((v) => v.tipas === 'iprasta' || v.tipas === 'plati').map((v) => ({ v, q }))), eile = likusios.map((o) => ({ ...o, d: at(o) + Math.abs(o.q.i - Math.max(0, plk.findIndex((q) => q.zemeje))) * 6 })).sort((x, y) => (x.v.tipas === 'plati' ? 0 : 1) - (y.v.tipas === 'plati' ? 0 : 1) || x.d - y.d);
  const Nv = plk.reduce((s, q) => s + q.vietos.length, 0), rs = Math.round(Nv * p.seimos / 100); for (const o of eile) { if (seimu >= rs) break; o.v.tipas = 'seimos'; seimu++; }
  // įkrovimas: ištisomis eilėmis, pirmiausia kraštinėse eilėse arčiau įvažiavimo
  const re = Math.max(Math.ceil(Nv * p.ev / 100), Nv < 5 ? 0 : Nv <= 100 ? Math.ceil(Nv * 0.1) : 10);   // STR 2.06.04:2014, 107³ p.
  let ev = 0; const kand = plk.flatMap((q) => q.vietos.filter((v) => ['iprasta', 'plati'].includes(v.tipas)).map((v) => ({ v, q }))).sort((x, y) => Math.abs(x.q.i - neig0(plk)) - Math.abs(y.q.i - neig0(plk)) || (y.v.krastas ? 1 : 0) - (x.v.krastas ? 1 : 0) || x.v.m - y.v.m || (x.v.puse < y.v.puse ? -1 : 1) || x.v.x - y.v.x);
  for (const o of kand) { if (ev >= re) break; o.v.tipas = 'ev'; ev++; } if (ev < re) for (const o of plk.flatMap((q) => q.vietos).filter((v) => v.tipas !== 'ev')) { if (ev >= re) break; o.ikrova = true; ev++; } for (const v of plk.flatMap((q) => q.vietos)) if (v.tipas === 'ev') v.ikrova = true;
  C.reikiaNeigaliuju = reikia;
}
const neig0 = (plk) => Math.max(0, plk.findIndex((q) => q.zemeje));

/* ───────────── Konstrukcija ───────────── */
function konstrukcija(C) {
  const { p, S, K, X, Y, Z, E, plk, h, w, a, L, pr, dO, n, nA, pilnas } = C, kons = p.karkasas, betonas = 'gelzbetonis-C35', xc = Z.map((z) => (z[0] + z[1]) / 2);
  // kontūrai: pusaukščiams – pusės, prie rampų su išpjovomis
  const puse = (q) => (!C.split ? pilnas : q.puse === 'A' ? staciakampis(-X, -Y, X, C.puseY[0]) : staciakampis(-X, C.puseY[1], X, Y));
  const sritis = (q) => { let k = puse(q); for (const r of C.anga[q.id] || []) k = iskirpk(k, r); return k; };
  const skR = (q) => (C.rampR && C.rampos.some((r) => r.iki === q.id) ? [staciakampis(C.rampR.x0, C.rampR.y0, C.rampR.x1, C.rampR.y1)] : []);
  C.kontura = (q) => sritis(q).map((t) => t.map((v) => apv(v))); C.skyles = (q) => [...skR(q), ...C.branduoliai.filter((b) => b.plk.includes(q) && q !== b.plk[0]).flatMap((b) => b.sachtos)].map((k) => k.map((t) => t.map((v) => apv(v))));
  // kolonų vietos plane
  const virsLygiu = (q) => plk.filter((s) => s.z >= q.z - 0.01 && (!C.split || s.puse === q.puse)).length, sluoksniai = C.split ? C.viso : plk.length, N1 = (kons === 'plokste' ? Math.max(8 * 8.2, (GRUPE * w + T) * (a + 2 * L) / 2) : 8 * (a + 2 * L) * 0.9) * (1.35 * ((kons === 'plokste' ? 0.3 : 0.2) * 25 + 1) + 1.3 * 2.5), Nk = N1 * (sluoksniai - (plk[plk.length - 1].atviras ? 1 : 0)) + (p.virsus === 'zalias' || C.atvBokstas ? N1 * (C.atvBokstas ? 1.6 : 0.4) : 0);
  const HEsar =  ['HEB260', 'HEB300', 'HEB360', 'HEB450', 'HEB550', 'HEB650', 'HEB800', 'HEB1000'], tinka = kons === 'plienas' ? HEsar.find((s) => profilis(s).A * 1e4 * 0.1 * 355 * 0.48 >= Nk) : null, plienas = !!tinka, pk = tinka || null,   // per didelei apkrovai – gelžbetonio kolonos su plieno sijomis
     dy = plienas ? profilis(pk).h : Math.min(1, Math.max(0.4, Math.ceil(Nk / (0.4 * 13500) * 20) / 20)), dx = plienas ? profilis(pk).b : 0.4;
  C.kolona = { dx, dy, profilis: pk, N: Math.round(Nk) }; const sq = dy / 2, vt = [];
  const priek = (e) => (e.puse === 'a' ? e.y1 - 0.5 - sq : e.y0 + 0.5 + sq), gal = (e) => (e.puse === 'a' ? e.y0 + 0.2 + sq : e.y1 - 0.2 - sq);
  for (const e of E) for (let i = 0; i < Z.length; i++) {
    const kair = i > 0, y = [], bv = C.yra(e.m, Math.max(0, i - 1)); if (!bv || (e.m >= C.gc && false)) continue; void kair;
    const poros = E.find((q) => q !== e && Math.abs((e.puse === 'a' ? q.y1 : q.y0) - (e.puse === 'a' ? e.y0 : e.y1)) < 1e-6), porojeYra = poros && C.yra(poros.m, Math.max(0, i - 1)), prieRampos = C.rampR && C.viduj && i >= 1 && i <= C.kR + 1 && C.rampR.y1 > e.y0 && C.rampR.y0 < e.y1;
    if (kons === 'plokste') { y.push(priek(e)); if (!porojeYra) y.push(gal(e)); } else if (porojeYra && prieRampos) y.push(priek(e)); else if (porojeYra) { if (e.puse === 'v') y.push(e.y1); } else y.push(gal(e));
    for (const v of y) vt.push({ x: xc[i], y: v, m: e.m, zi: i });
  }
  if (C.kraste) for (const x of xc) { const y = -Y + 0.2 + Math.min(sq, 0.2), j = vt.length; vt.push({ x, y, m: 0, zi: -1, krastine: true }); void j; }
  const uzimta = C.branduoliai.map((b) => R(b.r.x0 + 0.02, b.r.y0, b.r.x1 - 0.02, b.r.y1)), kol = vt.filter((v) => !uzimta.some((r) => v.x > r.x0 && v.x < r.x1 && v.y > r.y0 && v.y < r.y1)); C.kolonos = kol;
  const sm = (q) => !C.split || true, turi = (q, v) => !C.split || (v.m < nA) === (q.puse === 'A'); void sm;
  const gylisL = (q) => { const y = plk.filter((s) => s.z > q.z + 0.01 && (!C.split || s.puse === q.puse)).sort((x, s) => x.z - s.z)[0]; return y ? y.z - q.z : q.atviras ? 0 : h; };
  for (const q of plk) {
    const dz = gylisL(q), kont = sritis(q), sky = C.skyles(q), apatine = q.z <= Math.min(...plk.filter((s) => s.puse === q.puse).map((s) => s.z)) + 0.01; q.apatine = apatine;
    if (apatine) S.deti('perdanga', 'konstrukcija', { aukstas: q.id, kontura: kont, storis: 0.2, pos: [0, 0, q.z - 0.2], medz: 'gelzbetonis-parkingas', prie: 'zeme', meta: { dalis: q.nr < 0 ? 'požemio grindys' : 'grindys ant grunto', grindys: true } });
    else S.deti('perdanga', 'konstrukcija', { aukstas: q.id, kontura: kont, skyles: sky, storis: pr.plokste, pos: [0, 0, q.z - pr.plokste], medz: 'gelzbetonis-parkingas', meta: { dalis: kons === 'plokste' ? 'monolitinė plokštė C35/45' : kons === 'plienas' ? 'plienbetonio plokštė' : 'TT plokščių viršus' } });
    if (dz > 0) { const hk = dz - (plienas ? 0.14 : pr.viso); for (const v of kol) if (turi(q, v)) { if (plienas) K.strypas('kolona', pk, [v.x, v.y, q.z], [v.x, v.y, q.z + hk], { kampas: 90, medz: 'plienas-S355', aukstas: q.id }); else K.d('kolona', 'konstrukcija', [v.x, v.y, q.z], [dx, v.krastine ? Math.min(dy, 0.4) : dy, hk], { medz: 'gelzbetonis-C45', aukstas: q.id, modelis: 'parkingo-kolona' }); } }
    if (kons !== 'plokste' && dz > 0) sijos(C, q, q.z + dz, kol.filter((v) => turi(q, v)), kont);
    // pamatai; ilgame pastate laiptinės ir rampos perima mažesnę svorio dalį, todėl kolonoms tenka daugiau
    if (apatine) { const sN = Nk / 1.35 * (1 + Math.max(0, X - 60) / 150), sg = 149 * p.gruntas / 250, b = Math.max(1.2, Math.ceil(Math.sqrt(sN / sg) * 10) / 10); C.pamatas = b; q.plokste = b > 4.4 || q.z < -h * 1.5 - 0.1; if (q.plokste) S.deti('pamatas', 'konstrukcija', { kontura: kont, storis: Math.max(0.4, Math.min(0.9, 0.25 + 0.07 * sluoksniai)), pos: [0, 0, q.z - 0.2 - Math.max(0.4, Math.min(0.9, 0.25 + 0.07 * sluoksniai))], medz: 'gelzbetonis-C30', prie: 'zeme', meta: { dalis: 'pamatinė plokštė' } }); else if (dz > 0) for (const v of kol) if (turi(q, v)) K.d('pamatas', 'konstrukcija', [v.x, v.y, q.z - (b > 3 ? 1 : 0.8)], [b, b, b > 3 ? 0.8 : 0.6], { medz: 'gelzbetonis-C30', prie: 'zeme', aukstas: q.id }); }
  }
  const nB = Math.max(1, C.branduoliai.length), reikA = 1.42 * (4 * X * Y) * sluoksniai / (C.split ? 2 : 1) / nB / (235 * Math.max(80, p.gruntas) / 250);   // laiptinės plokštei tenka dalis perdangų svorio – ji platėja kartu su aukšto plotu, lygiais ir gruntu
  const isk = C.branduoliai[0] ? ((w, d) => Math.min(3, Math.max(0.5, Math.ceil((-(w + d) + Math.sqrt((w + d) ** 2 - 4 * (w * d - reikA))) / 4 * 10) / 10 || 0)))(C.branduoliai[0].r.x1 - C.branduoliai[0].r.x0, C.branduoliai[0].r.y1 - C.branduoliai[0].r.y0) : 0.5;
  for (const b of C.branduoliai) S.deti('pamatas', 'konstrukcija', { aukstas: b.plk[0].id, kontura: staciakampis(b.r.x0 - isk, b.r.y0 - isk, b.r.x1 + isk, b.r.y1 + isk), storis: 0.5, pos: [0, 0, b.plk[0].z - 0.7], medz: 'gelzbetonis-C30', prie: 'zeme', meta: { dalis: 'laiptinės pamatinė plokštė' } });
  // viršutinė perdanga
  const pask = C.split ? [plk[plk.length - 2], plk[plk.length - 1]] : [plk[plk.length - 1]], tV = pr.plokste + (p.virsus === 'zalias' && kons === 'plokste' ? 0.04 : 0);   // žalias stogas sunkesnis
  for (const q of pask) if (!q.atviras) S.deti('perdanga', 'konstrukcija', { aukstas: q.id, id: 'virsus-' + q.id, kontura: puse(q), storis: C.atvBokstas ? 0.35 : tV, pos: [0, 0, q.z + h - (C.atvBokstas ? 0 : tV)], medz: 'gelzbetonis-C35', meta: { dalis: 'viršutinė perdanga' }, ...(C.atvBokstas ? { pos: [0, 0, q.z + h - pr.plokste], storis: pr.plokste } : {}) });
  // požeminės sienos
  const juostinis = (x, y, z, l, kampas, q) => S.deze('pamatas', 'konstrukcija', [x, y, z - 0.4], [l, 1.3, 0.4], { aukstas: q.id, kampas, medz: 'gelzbetonis-C30', prie: 'zeme', meta: { dalis: 'juostinis sienos pamatas' } });
  const kontSienos = (kont, z0, z1, q) => kont.forEach((t, i) => { const s = kont[(i + 1) % kont.length], l = Math.hypot(s[0] - t[0], s[1] - t[1]); if (l < 0.3) return; const vx = (s[0] - t[0]) / l, vy = (s[1] - t[1]) / l, mx = (t[0] + s[0]) / 2, my = (t[1] + s[1]) / 2; const nr = [vy, -vx]; if ((C.jungtys || []).some((r) => Math.abs(mx) > X - 0.05 && my > r.y0 - 0.01 && my < r.y1 + 0.01) || (C.transeja && q === C.transeja.q && Math.abs(mx + X) < 0.05 && my > C.transeja.r.y0 && my < C.transeja.r.y1)) return;
    S.deze('siena', 'konstrukcija', [mx + nr[0] * 0.15, my + nr[1] * 0.15, z0], [l + 0.3, 0.3, z1 - z0], { aukstas: q.id, kampas: Math.atan2(vy, vx) * 180 / Math.PI, medz: betonas, prie: 'zeme', meta: { dalis: 'požemio siena' } }); if (q.apatine && !q.plokste) juostinis(mx + nr[0] * 0.15, my + nr[1] * 0.15, z0, l + 0.3, Math.atan2(vy, vx) * 180 / Math.PI, q); });
  for (const q of plk) if (q.z < -0.01) { const z1 = C.atvBokstas ? q.z + h : Math.min(0, q.z + h), k0 = puse(q), skelti = [...(C.jungtys || []).flatMap((r) => [[r.x0 < 0 ? -X : X, r.y0], [r.x0 < 0 ? -X : X, r.y1]]), ...(C.transeja && q === C.transeja.q ? [[-X, C.transeja.r.y0], [-X, C.transeja.r.y1]] : [])]; kontSienos(krastas(k0, skelti), q.z - 0.2, z1, q); }
}
function sijos(C, q, z, kol, kont) {
  const { p, S, K, E, Z, pr, B, a } = C, vid = (r) => !(C.rampR && C.rampos.some((s) => Math.abs(s.z + s.dz - z) < 0.01) && kertasi(r, C.rampR)), plien = p.karkasas === 'plienas', zp = z - pr.plokste, aug = p.karkasas === 'plienas' ? profilis(pr.sija).h : pr.briauna;
  // atraminės linijos: kolonų y eilės
  const ys = [...new Set(kol.map((v) => apv(v.y)))].sort((s, t) => s - t), pagalX = new Map(); for (const v of kol) { const k = apv(v.x); if (!pagalX.has(k)) pagalX.set(k, []); pagalX.get(k).push(v.y); } void ys;
  const atr = (m) => { const e1 = E.find((e) => e.m === m && e.puse === 'a'), e2 = E.find((e) => e.m === m && e.puse === 'v'); return [e1, e2]; };
  for (const j of C.J) {
    if (C.split && (j.m < C.nA) !== (q.puse === 'A')) continue; const [e1, e2] = atr(j.m);
    for (let b = 0; b < B.length; b++) {
      if (!C.yra(j.m, b)) continue; const x0 = (Z[b][0] + Z[b][1]) / 2, x1 = (Z[b + 1][0] + Z[b + 1][1]) / 2, k = Math.max(2, Math.round((x1 - x0) / pr.zingsnis)), arti = (x, r) => { const s = (pagalX.get(apv(x)) || []).filter((y) => y >= r[0] - 0.3 && y <= r[1] + 0.3); return s.length ? s : null; };
      const a0 = arti(x0, [e1.y0, e1.y1]), a1 = arti(x0, [e2.y0, e2.y1]), y0 = a0 ? Math.min(...a0) : e1.y0 + 0.4, y1 = a1 ? Math.max(...a1) : e2.y1 - 0.4;
      // pagrindinės sijos x kryptimi
      for (const [y, e] of [[y0, e1], [y1, e2]]) { if (e === e2 && E.some((s) => s.m === j.m + 1 && s.puse === 'a' && Math.abs(s.y0 - e2.y1) < 1e-6) && C.yra(j.m + 1, b) && Math.abs(y - e2.y1) < 0.02) continue; const r = R(x0, y - 0.2, x1, y + 0.2); if (!vid(r)) continue; if (plien) K.strypas('sija', 'HEB550', [x0 + 0.02, y, zp - 0.275], [x1 - 0.02, y, zp - 0.275], { medz: 'plienas-S355', aukstas: q.id, meta: { dalis: 'pagrindinė sija' } }); else K.d('sija', 'konstrukcija', [(x0 + x1) / 2, y, zp - aug], [x1 - x0 - 0.02, 0.6, aug], { medz: 'gelzbetonis-C45', aukstas: q.id, meta: { dalis: 'atraminė sija' } }); }
      for (let i = 0; i <= k; i++) { if (i === k && b < B.length - 1 && C.yra(j.m, b + 1)) continue; const x = x0 + (x1 - x0) * i / k, r = R(x - 0.1, y0, x + 0.1, y1); if (!vid(r)) continue; const l = y1 - y0 - 0.32; if (plien) K.strypas('sija', pr.sija, [x, y0 + 0.02, zp - aug / 2], [x, y1 - 0.02, zp - aug / 2], { medz: 'plienas-S355', aukstas: q.id, meta: { dalis: 'plienbetonio sija', eta: pr.eta } }); else for (const s of i === 0 && b === 0 ? [0.35] : i === k ? [-0.35] : [-0.6, 0.6]) K.d('sija', 'konstrukcija', [x + s, (y0 + y1) / 2, zp - aug], [0.2, l - 0.12, aug], { medz: 'gelzbetonis-C45', aukstas: q.id, meta: { dalis: 'TT plokštės briauna' } }); }
    }
  }
  void a; void S; void kont;
}
/* ───────────── Rampų plokštės, bortai, sraigto kolonos ───────────── */
const poslinkis = (k, d) => k.map((q, i) => { const a = k[Math.max(0, i - 1)], b = k[Math.min(k.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [apv(q[0] - (b[1] - a[1]) / l * d), apv(q[1] + (b[0] - a[0]) / l * d), q[2]]; });
function rampuElementai(C) {
  const { S, K, p, h, plk, X } = C, bet = 'gelzbetonis-C35';
  for (const [i, r] of C.rampos.entries()) {
    const auk = r.nuo, W = r.plotis, st = 0.25, id = `rampa-${i + 1}`;
    S.deti('rampa', 'konstrukcija', { id, aukstas: auk, kelias: r.kelias, dydis: [apv(W + (r.tipas === 'sraigtas' ? 0.5 : 0.3)), st], medz: 'gelzbetonis-rampa', prie: Math.abs(r.z - C.z0) < 0.01 ? 'zeme' : undefined, meta: { dalis: r.tipas === 'sraigtas' ? 'sraigtinė rampa' : 'rampa', nuolydis: r.nuolydis } });
    if (r.tipas === 'sraigtas') continue;
    for (const s of [-1, 1]) S.deti('pertvara', 'konstrukcija', { aukstas: auk, kelias: poslinkis(r.kelias, s * (W / 2 + 0.075)).map((q) => [q[0], q[1], apv(q[2] + 0.95)]), dydis: [0.15, 0.95], medz: bet, prie: id, meta: { dalis: 'rampos bortas' } });
    // eismo krypčių linija ir rodyklės
    S.deti('zenklas', 'iranga', { aukstas: auk, kelias: r.kelias.map((q) => [q[0], q[1], apv(q[2] + 0.012)]), dydis: [0.12, 0.01], medz: 'dazai-kelio', prie: id });
  }
  // bortai aplink rampos angą ir pusaukščių kraštus
  if (C.rampR) for (const q of plk) { const yra = C.rampos.some((r) => r.iki === q.id), aukstyn = C.rampos.some((r) => r.nuo === q.id); if (!yra) continue; for (const y of [C.rampR.y0 - 0.1, C.rampR.y1 + 0.1]) K.d('pertvara', 'iranga', [(C.rampR.x0 + C.rampR.x1) / 2, y, q.z], [C.rampR.x1 - C.rampR.x0, 0.12, 1.05], { aukstas: q.id, medz: 'plienas-cinkuotas', modelis: 'turekle-parkingo', meta: { dalis: 'aptvaras' } }); if (!aukstyn) K.d('pertvara', 'konstrukcija', [C.rampR.x0 - 0.1, (C.rampR.y0 + C.rampR.y1) / 2, q.z], [0.15, C.rampR.y1 - C.rampR.y0, 1.05], { aukstas: q.id, medz: bet, meta: { dalis: 'bortas' } }); }
  if (C.stogelis) { const r = C.rampR, q = C.stogelis; S.deze('iranga', 'iranga', [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2, q.z], [r.x1 - r.x0 + 1, r.y1 - r.y0 + 0.7, 2.8], { aukstas: q.id, medz: 'plienas-cinkuotas', modelis: 'rampos-stogelis', prie: `rampa-${C.rampos.length}`, meta: { pav: 'Rampos stogelis' } }); }
  if (C.split) for (const q of plk) { const y = q.puse === 'A' ? C.puseY[0] - 0.08 : C.puseY[1] + 0.08, an = (C.anga[q.id] || []).slice().sort((a, b) => a.x0 - b.x0); let x0 = -X, x1 = X; for (const r of an) if (r.x0 < 0) x0 = r.x1; else x1 = r.x0; K.d('pertvara', 'konstrukcija', [(x0 + x1) / 2, y, q.z], [x1 - x0, 0.15, 1.05], { aukstas: q.id, medz: bet, meta: { dalis: 'bortas prie pusaukščio' } });
    // ištisa plokštė ten, kur rampos nėra – bortas iki pat krašto jau įtrauktas (x0, x1)
    for (const r of an) for (const x of [r.x0 > 0 ? r.x0 : r.x1]) K.d('pertvara', 'konstrukcija', [x + (x > 0 ? -0.08 : 0.08), (r.y0 + r.y1) / 2, q.z], [0.15, r.y1 - r.y0, 1.05], { aukstas: q.id, medz: bet, meta: { dalis: 'bortas prie rampos' } }); }
  for (const [s, v] of (C.sraigtai || []).entries()) {
    const { c, r0, R: Rr, fi, th } = v, zb = v.z0 - 0.3, ztop = v.z1 + 1.05, out = Rr + 0.45, inn = r0 - 0.45, sr = C.rampos.filter((r) => r.tipas === 'sraigtas' && r.nr === s);
    const Hk = v.z1 - zb; S.deti('pamatas', 'konstrukcija', { kontura: Array.from({ length: 40 }, (_, i) => [c[0] + (out + 0.6) * Math.cos(i * Math.PI / 20), c[1] + (out + 0.6) * Math.sin(i * Math.PI / 20)]), storis: 0.5, pos: [c[0], c[1], v.z0 - 0.85], medz: 'gelzbetonis-C30', prie: 'zeme', meta: { dalis: 'sraigto pamatas' } });
    const kt = []; const nK = Math.max(8, Math.round(2 * Math.PI * out / 7)); for (let i = 0; i < nK; i++) { const f = th + (i + 0.5) * 2 * Math.PI / nK, d = Math.abs(((f - th + Math.PI) % (2 * Math.PI)) - Math.PI); if (Math.sin(Math.min(d, Math.PI / 2)) * out < 4.6 && d < Math.PI / 2) continue; kt.push([c[0] + out * Math.cos(f), c[1] + out * Math.sin(f)]); }
    for (const [x, y] of kt) S.deti('kolona', 'konstrukcija', { profilis: 'R450', kelias: [[x, y, zb], [x, y, zb + Hk]], medz: 'gelzbetonis-C45', prie: 'zeme', aukstas: plk[0].id });
    S.deti('siena', 'konstrukcija', { aukstas: plk[0].id, kontura: Array.from({ length: 36 }, (_, i) => [c[0] + inn * Math.cos(i * Math.PI / 18), c[1] + inn * Math.sin(i * Math.PI / 18)]), skyles: [Array.from({ length: 36 }, (_, i) => [c[0] + (inn - 0.25) * Math.cos(i * Math.PI / 18), c[1] + (inn - 0.25) * Math.sin(i * Math.PI / 18)])], storis: apv(ztop - zb), dydis: [2 * inn, 0.25, apv(ztop - zb)], pos: [c[0], c[1], zb], medz: bet, prie: 'zeme', meta: { dalis: 'sraigto šerdis' } });
    for (const [i, r] of sr.entries()) {
      const k = r.kelias, isor = poslinkis(k, -v.kryptis * (r.plotis / 2 + 0.33)), vid = isor.filter((_, j) => { const f = j / 62; void f; const d = Math.hypot(isor[j][0] - (c[0] + out * Math.cos(th)), isor[j][1] - (c[1] + out * Math.sin(th))); return d > 4.7 || Math.abs(isor[j][1] - c[1]) > 4.45; });
      if (vid.length > 3) S.deti('pertvara', 'konstrukcija', { aukstas: r.nuo, kelias: vid.map((q) => [q[0], q[1], apv(q[2] + 0.95)]), dydis: [0.15, 1.2], medz: 'betonas-sviesus', prie: `rampa-${C.rampos.indexOf(r) + 1}`, meta: { dalis: 'sraigto bortas' } });
      S.deti('zenklas', 'iranga', { aukstas: r.nuo, kelias: k.map((q) => [q[0], q[1], apv(q[2] + 0.012)]), dydis: [0.12, 0.01], medz: 'dazai-kelio', prie: `rampa-${C.rampos.indexOf(r) + 1}` }); void i;
    }
    // jungtis su lygiais
    const j = C.jungtys[s], lanku = Array.from({ length: 9 }, (_, i) => { const f = th - fi + 2 * fi * i / 8; return [c[0] + (Rr + 0.2) * Math.cos(f), c[1] + (Rr + 0.2) * Math.sin(f)]; }), xb = v.puse * X; const kont = [[xb, lanku[0][1]], ...lanku, [xb, lanku[8][1]]];
    for (const q of [...plk, ...(C.atvBokstas ? [{ id: plk[plk.length - 1].id, z: 0 }] : [])]) { S.deti('perdanga', 'konstrukcija', { aukstas: q.id, kontura: kont, storis: 0.25, pos: [0, 0, q.z - 0.25], medz: 'gelzbetonis-rampa', prie: q.z <= C.z0 + 0.01 || (C.atvBokstas && !q.z) ? 'zeme' : undefined, meta: { dalis: 'jungtis su sraigtu' } }); if (q.z !== 0 || !C.atvBokstas) for (const y of [j.y0 + 0.08, j.y1 - 0.08]) K.d('pertvara', 'konstrukcija', [(xb + c[0] - v.puse * Math.sqrt((Rr + 0.3) ** 2 - 4.32 ** 2)) / 2, y, q.z], [Math.abs(c[0] - v.puse * Math.sqrt((Rr + 0.3) ** 2 - 4.32 ** 2) - xb), 0.15, 0.95], { aukstas: q.id, medz: bet, meta: { dalis: 'jungties bortas' } }); }
    if (v.z0 < -0.1) S.deti('siena', 'konstrukcija', { aukstas: plk[0].id, kontura: Array.from({ length: 40 }, (_, i) => [c[0] + (out + 0.6) * Math.cos(i * Math.PI / 20), c[1] + (out + 0.6) * Math.sin(i * Math.PI / 20)]), skyles: [Array.from({ length: 40 }, (_, i) => [c[0] + (out + 0.3) * Math.cos(i * Math.PI / 20), c[1] + (out + 0.3) * Math.sin(i * Math.PI / 20)])], storis: apv(-v.z0 - 0.35), dydis: [2 * out, 0.3, apv(-v.z0 - 0.35)], pos: [c[0], c[1], v.z0 - 0.35], medz: bet, prie: 'zeme', meta: { dalis: 'sraigto požemio siena' } });
  }
  if (C.transeja) { const { r, q } = C.transeja; for (const y of [r.y0 - 0.15, r.y1 + 0.15]) S.deze('siena', 'konstrukcija', [(r.x0 + r.x1) / 2, y, q.z - 0.3], [r.x1 - r.x0, 0.3, -q.z + 0.3 + 1.0], { aukstas: q.id, medz: 'betonas-sviesus', prie: 'zeme', meta: { dalis: 'įvažiavimo tranšėjos siena' } }); S.deze('pamatas', 'konstrukcija', [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2, q.z - 0.7], [r.x1 - r.x0, r.y1 - r.y0 + 1.6, 0.4], { aukstas: q.id, medz: 'gelzbetonis-C30', prie: 'zeme', meta: { dalis: 'įvažiavimo tranšėjos dugnas' } }); }
  void p; void h;
}

/* ───────────── Vietos, ženklinimas, automobiliai, šviestuvai, vėdinimas ───────────── */
function vidus(C) {
  const { K, S, plk, J, B, p, X, Y } = C, daug = plk.reduce((s, q) => s + q.vietos.length, 0) > 400; let nr = 0;
  const medzV = { iprasta: 'dazai-kelio', plati: 'dazai-kelio', neigaliuju: 'dazai-melyni-kelio', seimos: 'dazai-rozine', ev: 'dazai-zali-kelio' };
  for (const q of plk) {
    const an = C.rampR ? [staciakampis(C.rampR.x0, C.rampR.y0, C.rampR.x1, C.rampR.y1)] : []; let kont = C.kontura(q); for (const b of C.branduoliai) if (b.plk.includes(q)) { const k = iskirpk(kont, b.r); if (k === kont) an.push(staciakampis(b.r.x0, b.r.y0, b.r.x1, b.r.y1)); else kont = k; }
    C.zonos.push({ id: `${q.id}-parkingas`, aukstas: q.id, paskirtis: 'parkingas', pav: `Stovėjimo aikštelė, ${q.vietos.length} viet.`, kontura: suSkylemis(kont, an).map((t) => t.map((v) => apv(v))), ...(q.atviras ? { lauke: true } : {}), atvira: true, z: apv(q.z - 0.08) }); // paviršius – betono danga su žymėjimu, ne zonos spalva
    // ties „Viduje“ kameros vieta mašinų nestatome (kamera – 72 % kelio nuo centro iki tolimiausio kampo)
    const kz = C.zonos[C.zonos.length - 1].kontura, kc = centras(kz), kt = kz.reduce((a, b) => (Math.hypot(b[0] - kc[0], b[1] - kc[1]) > Math.hypot(a[0] - kc[0], a[1] - kc[1]) ? b : a)), kam3 = [kc[0] + (kt[0] - kc[0]) * 0.72, kc[1] + (kt[1] - kc[1]) * 0.72];
    for (const v of q.vietos) {
      const i = nr++, kam = v.kr > 0 ? 0 : 180, g = -v.kr;   // g – link vietos galo
      K.d('vieta', 'iranga', [v.x, v.y, q.z + 0.004], [v.w, v.L, 0.008], { aukstas: q.id, kampas: kam, medz: medzV[v.tipas], modelis: 'stovejimo-vieta', meta: { tipas: v.tipas, ev: v.tipas === 'ev' || !!v.ikrova } });
      const galas = v.y + g * v.L / 2; if (v.ikrova) K.d('iranga', 'iranga', [v.x + v.w / 2 - 0.22, galas - g * 0.22, q.z], [0.28, 0.24, 1.35], { aukstas: q.id, kampas: kam, medz: 'irenginys-baltas', modelis: 'ikroviklis', meta: { pav: 'Įkrovimo stotelė 11–22 kW' } });
      if (v.tipas === 'neigaliuju') K.d('zenklas', 'iranga', [v.x, galas - g * 0.12, q.z], [0.5, 0.08, 1.9], { aukstas: q.id, kampas: kam, medz: 'zenklas-melynas', modelis: 'zenklas-neigaliuju', meta: { pav: 'Vieta žmonėms su negalia' } });
      if (Math.hypot(v.x - kam3[0], v.y - kam3[1]) > 5 && maisa(i, 5) * 100 < p.uzimtumas * (v.tipas === 'neigaliuju' ? 0.5 : 1)) { const rs = AUTO_RUSYS[Math.floor(maisa(i, 7) * AUTO_RUSYS.length)], d = MASINOS[rs].d, atb = maisa(i, 11) < 0.2, xn = v.tipas === 'neigaliuju' ? 0.6 * (v.kr > 0 ? -1 : 1) : 0; K.d('automobilis', 'iranga', [v.x + xn + (maisa(i, 13) - 0.5) * 0.16, v.y + g * (v.L - d[0]) / 2 * 0.55, q.z + 0.005], d, { aukstas: q.id, kampas: (g > 0 ? 90 : -90) + (atb ? 180 : 0), medz: AUTO_SPALVOS[Math.floor(maisa(i, 17) * AUTO_SPALVOS.length)], modelis: daug && Math.hypot(v.x - kam3[0], v.y - kam3[1]) > 14 ? rs + '-l' : rs }); }
    }
    // juostos: rodyklės ir šviestuvai
    const juo = J.filter((j) => !C.split || (j.m < C.nA) === (q.puse === 'A')), auk = q.atviras ? 0 : q.h - C.pr.viso;
    for (const j of juo) {
      const xa = -X, xb = C.yra(j.m, C.G + 1) ? X : C.Z[C.gc + 1][1], y = (j.y0 + j.y1) / 2, kr = p.eismas === 'vienkryptis' ? (j.m % 2 ? [-1] : [1]) : [1, -1], n = Math.max(1, Math.round((xb - xa - 12) / 16));
      for (let i = 0; i < n; i++) for (const s of kr) { const x = xa + 6 + (xb - xa - 12) * (i + 0.5) / n; K.d('zenklas', 'iranga', [x, y + (kr.length > 1 ? s * C.a / 4 : 0), q.z + 0.004], [2.6, 0.8, 0.008], { aukstas: q.id, kampas: s > 0 ? 0 : 180, medz: 'dazai-kelio', modelis: 'eismo-rodykle' }); }
      if (kr.length > 1) for (let x = xa + 7.5; x < xb - 7; x += 4) K.d('zenklas', 'iranga', [x, y, q.z + 0.004], [1.5, 0.1, 0.006], { aukstas: q.id, medz: 'dazai-kelio' });
      if (!q.atviras) { const ns = Math.max(2, Math.round((xb - xa) / 5)); for (const s of [-1, 1]) for (let i = 0; i < ns; i++) if (!C.split || Math.abs(xa + (xb - xa) * (i + 0.5) / ns) < X - C.cr - 1.5 || Math.abs(y + s * C.a * 0.28) > C.rs / 2 + 0.3) K.d('sviestuvas', 'iranga', [xa + (xb - xa) * (i + 0.5) / ns, y + s * C.a * 0.28, q.z + auk - (p.karkasas === 'plokste' ? 0.09 : 0.03)], [1.5, 0.12, 0.08], { aukstas: q.id, medz: 'sviestuvas-led', modelis: 'led-sviestuvas', kabo: true, prie: 'lubos', meta: { vaizdui: { h: apv(auk - (p.karkasas === 'plokste' ? 0.09 : 0.03) - 0.02, 3), lubos: p.karkasas === 'plokste' ? 0 : apv(C.pr.viso - (C.pr.t || 0.1) - 0.06, 3) } } }); }
    }
    for (const t of C.takai || []) if (t.plk.includes(q)) { if (t.zebras) { const n = Math.floor((t.y1 - t.y0) / 1); for (let i = 0; i < n; i++) K.d('zenklas', 'iranga', [t.x, t.y0 + 0.5 + i, q.z + 0.006], [1.7, 0.5, 0.008], { aukstas: q.id, medz: 'dazai-kelio' }); } else K.d('zenklas', 'iranga', [t.x, (t.y0 + t.y1) / 2, q.z + 0.005], [1.6, t.y1 - t.y0, 0.008], { aukstas: q.id, medz: 'dazai-zali-kelio' }); }
    // gesintuvai prie laiptinių
    for (const b of C.branduoliai) if (b.plk.includes(q)) K.d('iranga', 'iranga', [...b.T(5.2, -0.12), q.z + 0.5], [0.6, 0.2, 1.0], { aukstas: q.id, kampas: b.kr > 0 ? 180 : 0, medz: 'dazai-raudoni', modelis: 'gaisrinis-skydas', prie: b.id, meta: { pav: 'Gesintuvas ir gaisrinis čiaupas' } });
    // vėdinimas ir dūmų šalinimas
    const uzdaras = q.nr < 0 || (p.fasadas === 'uzdaras' && !q.atviras);
    if (uzdaras) { const jj = juo; for (const j of jj) { const xa = -X + 8, xb = (C.yra(j.m, C.G + 1) ? X : C.Z[C.gc + 1][1]) - 8, n = Math.max(1, Math.round((xb - xa) / 26)); for (let i = 0; i < n; i++) K.d('iranga', 'inzinerija', [xa + (xb - xa) * (i + 0.5) / n, (j.y0 + j.y1) / 2, q.z + auk - 0.42], [2.2, 0.42, 0.42], { aukstas: q.id, kampas: j.m % 2 ? 180 : 0, medz: 'plienas-cinkuotas', modelis: 'srautinis-ventiliatorius', kabo: true, meta: { pav: 'Srautinis ventiliatorius (vėdinimas ir dūmų šalinimas)' } }); } C.dumai = { rusis: 'mechaninis', ventiliatoriai: ((C.dumai?.ventiliatoriai || 0) + jj.length) }; for (const j of jj) for (const s of [-1, 1]) K.d('vamzdis', 'inzinerija', [(-X + (C.yra(j.m, C.G + 1) ? X : C.Z[C.gc + 1][1])) / 2, (j.y0 + j.y1) / 2 + s * (C.a / 2 + 1.2), q.z + auk - 0.1], [(C.yra(j.m, C.G + 1) ? X : C.Z[C.gc + 1][1]) + X - 2, 0.08, 0.08], { aukstas: q.id, medz: 'dazai-raudoni', kabo: true, meta: { pav: 'Sprinklerių magistralė' } }); }
  }
  C.dumai ||= { rusis: 'natūralus', angos: true }; void S; void Y; void B;
}

/* ───────────── Fasadas ir stogas ───────────── */
/** Klostytos skylėtos skardos juostos prieš fasadą: tarp jų – oras ir šviesa, atspalviai ir aukščiai keičiasi, todėl ilgas fasadas turi ritmą. 1 aukštas atviras. */
function klostytasFasadas(C, grupes) {
  const { S, plk, h } = C, gr = new Map(), TONAI = ['skarda-sviesi', 'skarda-vidutine', 'skarda-varis'];
  for (const e of grupes) {
    const pl = plk.filter((q) => q.nr >= e.nuo && q.nr <= e.iki && q.z > 0.5 && !q.atviras); if (!pl.length) continue;
    const kt = JSON.parse(e.r)[0], virsuje = !plk.some((q) => q.z > pl[pl.length - 1].z + 0.1 && !q.atviras), z0 = pl[0].z - (pl[0].nr <= 2 ? 0.35 : 0), z1 = pl[pl.length - 1].z + h;
    for (const i of e.kr) {
      const a = kt[i], b = kt[(i + 1) % kt.length], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (l < 2) continue; const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [u[1], -u[0]], kam = apv(Math.atan2(u[1], u[0]) * 180 / Math.PI, 1), m = Math.max(1, Math.round(l / 2.3)), w = apv(l / m - 0.55, 2);
      for (let j = 0; j < m; j++) {
        const s = (j + 0.5) * l / m, x = a[0] + u[0] * s, y = a[1] + u[1] * s, k = Math.round(x * 3 + y * 7), f = Math.sin((x + y) / 11), nuo = z0 + (pl[0].nr <= 2 ? [0, 0.5, 1][Math.floor(maisa(k, 41) * 3)] : 0) * h * 0.5, iki = z1 + (virsuje ? 0.5 + [0, 0.45, 0.9][Math.floor(maisa(k, 43) * 3)] : 0);
        const t = maisa(k, 47) < 0.1 + 0.12 * (1 + f) ? 2 : maisa(k, 53) < 0.5 + 0.35 * f ? 0 : 1, d = [w, 0.42, apv(iki - nuo, 2)], r = `${d}|${t}|${kam}|${pl[0].id}`; if (!gr.has(r)) gr.set(r, { d, t, kam, id: pl[0].id, v: [] }); gr.get(r).v.push([x + n[0] * 0.3, y + n[1] * 0.3, nuo]);
      }
    }
  }
  for (const g of gr.values()) S.deze('siena', 'iranga', g.v[0], g.d, { aukstas: g.id, prie: (S.elementai.find((e) => e.rusis === 'perdanga' && e.aukstas === g.id) || {}).id || 'zeme', kampas: g.kam, kartoti: g.v.map((q) => [q[0] - g.v[0][0], q[1] - g.v[0][1], q[2] - g.v[0][2]]), medz: TONAI[g.t], modelis: 'klostyta-skarda', meta: { dalis: 'klostyto fasado juosta', kiekis: { kodas: 'FAS-LAM', kiekis: apv(g.v.length * g.d[0] * g.d[2], 1), vnt: 'm2' } } });
}
/** Laiptinės bokštas, matomas iš gatvės: du pilonai per visą aukštį, viršus su raide P. */
function laiptiniuBokstai(C) {
  const { S, plk, h } = C, q = plk[plk.length - 1]; if (C.viso < 3 || C.atvBokstas) return; const zv = q.z + (q.atviras ? 2.9 : h) + 2.4;
  for (const b of C.branduoliai) { const kam = b.kr > 0 ? 0 : 180, st = b.T(b.W / 2, b.D + 0.35);
    for (const u of [-0.25, b.W + 0.25]) S.deze('siena', 'iranga', [...b.T(u, b.D + 0.1), 0], [0.4, 1.5, zv], { aukstas: plk.find((o) => Math.abs(o.z) < 0.01)?.id, kampas: kam, medz: 'plokste-antracitas', prie: 'zeme', meta: { dalis: 'laiptinės bokšto pilonas', kiekis: { kodas: 'FAS-VED', kiekis: apv(zv * 3.8, 1), vnt: 'm2' } } });
    S.deze('zenklas', 'iranga', [...st, zv - 2.4], [b.W + 0.9, 0.9, 2.4], { aukstas: q.id, kampas: kam, medz: 'plokste-antracitas', modelis: 'bokstelio-iskaba', prie: 'zeme', meta: { dalis: 'laiptinės bokšto iškaba' } }); }
}
function virsus(C) {
  const { S, K, p, plk, X, Y, B, h } = C, q1 = plk[plk.length - 1], kontV = C.split ? null : C.pilnas; C.fasadai = [];
  const SIS = { atviras: ['turekla', null], lameles: ['lameles', 'aliuminis'], medis: ['lameles', 'medis-maumedis'], tinklas: ['metalo-tinklas', 'tinklas-metalinis'], zalias: ['zalia-siena', 'lapija'], uzdaras: ['betono-plokstes', 'betonas-sviesus'] }[p.fasadas];
  // kraštai: fasadas – tik išoriniuose, be laiptinių, įvažiavimų ir jungčių su sraigtu
  const isAngos = (q) => [...C.branduoliai.filter((b) => b.plk.includes(q)).map((b) => b.r), ...(q.zemeje || q.z < 0.01 ? C.ivaziavimai.filter((i) => i.r && Math.abs(q.z) < 0.01).map((i) => i.r) : []), ...(C.jungtys || []).map((r) => R(r.x0 < 0 ? -X - 0.1 : X - 0.1, r.y0, r.x0 < 0 ? -X + 0.1 : X + 0.1, r.y1))];
  const k0 = C.kontura;
  C.kontura = (q) => krastas(k0(q), isAngos(q).flatMap((r) => [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1], ...[-X, X].flatMap((x) => (x >= r.x0 && x <= r.x1 ? [[x, r.y0], [x, r.y1]] : []))]));
  const vienodi = new Map();
  for (const q of plk) {
    if (q.nr < 0 && q.z + q.h < 0.6) continue; if (C.viso === 1 && q.atviras) continue; const kt = C.kontura(q), an = isAngos(q), kr = [];
    kt.forEach((a, i) => { const b = kt[(i + 1) % kt.length], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (l < 0.25) return; if (C.split && (q.puse === 'A' ? m[1] > C.puseY[0] - C.dO - 0.3 && Math.abs(Math.abs(m[0]) - X) > 0.05 : m[1] < C.puseY[1] + C.dO + 0.3 && Math.abs(Math.abs(m[0]) - X) > 0.05)) return; if (C.split && Math.abs(m[1] - (q.puse === 'A' ? C.puseY[0] : C.puseY[1])) < 0.05) return; if (an.some((r) => m[0] > r.x0 - 0.02 && m[0] < r.x1 + 0.02 && m[1] > r.y0 - 0.02 && m[1] < r.y1 + 0.02)) return; kr.push(i); });
    const r = JSON.stringify([kt, kr]), e = [...vienodi.values()].find((s) => s.r === r && s.iki === q.nr - 1 && !C.split); if (e) { e.iki = q.nr; } else vienodi.set(q.id, { r, nuo: q.nr, iki: q.nr, kr });
    // bortas už fasado: automobilio smūgiui – ne paprastas fasadas
    if (p.fasadas !== 'uzdaras') for (const i of kr) { const a = kt[i], b = kt[(i + 1) % kt.length], l = Math.hypot(a[0] - b[0], a[1] - b[1]), nv = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], c = [(a[0] + b[0]) / 2 + nv[0] * 0.1, (a[1] + b[1]) / 2 + nv[1] * 0.1]; if (l > 0.5) K.d('pertvara', 'konstrukcija', [c[0], c[1], q.z], [l - 0.02, 0.15, 0.9], { aukstas: q.id, kampas: apv(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, 1) % 180, medz: 'gelzbetonis-C30', meta: { dalis: 'apsauginis bortas' } });
      if (l > 0.5 && p.fasadas === 'zalias') K.d('siena', 'iranga', [(a[0] + b[0]) / 2 + nv[0] * 0.02, (a[1] + b[1]) / 2 + nv[1] * 0.02, q.z + 0.9], [l - 0.02, 0.03, apv((q.atviras ? 1.1 : C.h - (C.pr.t || 0.1)) - 0.92)], { aukstas: q.id, kampas: apv(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, 1) % 180, medz: 'plokste-balta', meta: { dalis: 'žalios sienos vidaus plokštė', danga: true } }); } // iš vidaus šviesi; kaina – fasado sistemoje
  }
  const klostes = p.fasadas === 'tinklas' && p.antzeminiai >= 3; if (klostes) klostytasFasadas(C, [...vienodi.values()]);
  let nr = 0; for (const e of vienodi.values()) if (e.kr.length) C.fasadai.push({ id: `fasadas-${++nr}`, nuo: e.nuo, iki: e.iki, krastas: e.kr, sistema: klostes ? 'turekla' : SIS[0], modulis: p.fasadas === 'uzdaras' ? [3.6, 0] : p.fasadas === 'medis' ? [0.6, 0] : p.fasadas === 'lameles' ? [0.6, 0] : [2.4, 0], ...(SIS[1] && !klostes ? { medz: SIS[1] } : {}), param: { ...(p.fasadas === 'uzdaras' ? { langai: 0.12, dalis: 0.12, siule: 0, stiklas: 'stiklas-hangaro' } : p.fasadas === 'zalias' ? { langai: 0 } : ['medis', 'lameles'].includes(p.fasadas) ? { zingsnis: 0.6 } : {}) } });
  laiptiniuBokstai(C);
  // stogas
  const zr = q1.z + h;
  if (!q1.atviras && !C.atvBokstas) { const kt = kontV || staciakampis(-X, C.puseY[1], X, Y), sr = C.split ? [[kt, zr], [staciakampis(-X, -Y, X, C.puseY[0]), plk[plk.length - 2].z + h]] : [[kt, zr]]; C.stogoR = sr;
    for (const [k, z] of sr) { S.deti('stogas', 'iranga', { aukstas: q1.id, kontura: k, storis: p.virsus === 'zalias' ? 0.22 : 0.12, pos: [0, 0, z], medz: p.virsus === 'zalias' ? 'sedumas' : 'bitumas', meta: { dalis: p.virsus === 'zalias' ? 'žalias stogas' : 'stogo danga', plotas: apv(plotas(k), 1) } });
      k.forEach((a, i) => { const b = k[(i + 1) % k.length], l = Math.hypot(a[0] - b[0], a[1] - b[1]); S.deze('pertvara', 'iranga', [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z], [l + 0.2, 0.2, 0.7], { aukstas: q1.id, kampas: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, medz: 'betonas-sviesus', meta: { dalis: 'parapetas' } }); }); } }
  // saulės elektrinė virš viršutinės aikštelės – stoginės per eilių porą
  if (q1.atviras && p.virsus === 'saule') {
    const eil = C.E, grup = []; for (const e of eil) { const pora = grup.find((g) => Math.abs(g.y1 - e.y0) < 1e-6 && g.puse === 'v' && e.puse === 'a'); if (pora) { pora.y1 = e.y1; pora.dvi = true; } else grup.push({ y0: e.y0, y1: e.y1, puse: e.puse, m: e.m }); }
    C.saule = 0; for (const g of grup) { if (g.y1 - g.y0 < 4) continue;
      const xm = C.yra(g.m, C.G + 1) ? X : C.Z[C.gc + 1][1]; let a = null; const ruoz = []; for (let b = 0; b < B.length; b++) { const uz = !C.yra(g.m, b) || C.branduoliai.some((k) => kertasi(k.r, R(B[b].x0, g.y0, B[b].x1, g.y1))) || (C.rampR && kertasi(C.rampR, R(B[b].x0, g.y0, B[b].x1, g.y1))) || (g.dvi && (b === 0 || B[b].x1 > xm - 1)); if (!uz) { a ??= B[b].x0; if (b === B.length - 1) ruoz.push([a, B[b].x1]); } else if (a !== null) { ruoz.push([a, B[b - 1].x1]); a = null; } }
      const st = g.dvi ? (g.y0 + g.y1) / 2 : g.puse === 'a' ? g.y0 + 0.5 : g.y1 - 0.5, pl = g.y1 - g.y0 + (g.dvi ? 0 : 0.3), yc = (g.y0 + g.y1) / 2;
      for (const [x0, x1] of ruoz) { const n = Math.max(1, Math.round((x1 - x0) / (3 * C.w + 0.5))), l = (x1 - x0) / n; for (let i = 0; i < n; i++) K.d('iranga', 'iranga', [x0 + (i + 0.5) * l, yc, q1.z], [apv(l), apv(pl), 3.4], { aukstas: q1.id, kampas: g.dvi || g.puse === 'a' ? 0 : 180, medz: 'plienas-cinkuotas', modelis: 'saules-stogine', meta: { pav: 'Saulės elektrinės stoginė', virsuje: true, kW: apv(l * pl * 0.2, 1), vaizdui: { dvi: !!g.dvi, st: apv(Math.abs(st - yc), 2) } } }); C.saule += (x1 - x0) * pl * 0.2;
        const ns = Math.max(1, Math.round((x1 - x0) / 7)); for (const y of g.dvi ? [g.y0 + 0.8, g.y1 - 0.8] : g.puse === 'a' ? [g.y1 - 0.5] : [g.y0 + 0.5]) for (let i = 0; i < ns; i++) K.d('sviestuvas', 'iranga', [x0 + (x1 - x0) * (i + 0.5) / ns, y, q1.z + 2.98], [1.5, 0.12, 0.08], { aukstas: q1.id, medz: 'sviestuvas-led', modelis: 'led-sviestuvas', kabo: true, prie: 'lubos', meta: { vaizdui: { h: 2.96, deme: 9 } } }); } } } // vakare viršutinė aikštelė apšviesta iš po stoginių
  if (p.virsus === 'vietos' && C.viso > 0) for (const q of C.plk.filter((o) => o.atviras)) for (const j of C.J) { if (C.split && (j.m < C.nA) !== (q.puse === 'A')) continue; const xb = C.yra(j.m, C.G + 1) ? X : C.Z[C.gc + 1][1], n = Math.max(2, Math.round((xb + X) / 24)); for (let i = 0; i < n; i++) { const b = B.findIndex((t) => t.x1 >= -X + (xb + X) * (i + 0.5) / n), x = (C.Z[b][0] + C.Z[b][1]) / 2, e = C.E.find((s) => s.m === j.m && s.puse === 'v') || C.E[0]; K.d('sviestuvas', 'iranga', [x, e.y0 + 0.9, q.z], [0.3, 2.4, 5], { aukstas: q.id, kampas: 0, medz: 'plokste-antracitas', modelis: 'aiksteles-zibintas' }); } }
}

/* ───────────── Aplinka: įvažiavimai, užkardos, parkas virš požemio ───────────── */
function lauke(C) {
  const { S, K, p, X, Y, plk } = C, d = C.dezute, y1 = d.y1 + 16;
  for (const i of C.ivaziavimai) {
    if (i.transeja) { S.deti('danga', 'aplinka', { kontura: staciakampis(C.transeja.r.x0 - 7.5, i.y - 3.4, C.transeja.r.x0, i.y + 3.4), storis: 0.05, pos: [0, 0, -0.03], medz: 'asfaltas', prie: 'zeme' }); S.deti('danga', 'aplinka', { kontura: staciakampis(C.transeja.r.x0 - 7.5, i.y - 3.4, C.transeja.r.x0 - 0.7, y1), storis: 0.05, pos: [0, 0, -0.035], medz: 'asfaltas', prie: 'zeme' }); i.x = C.transeja.r.x0 - 4; continue; }
    const yk = i.kr > 0 ? y1 : d.y0 - 12, r = staciakampis(i.x - 3.6, Math.min(i.y, yk), i.x + 3.6, Math.max(i.y, yk)); S.deti('danga', 'aplinka', { kontura: r, storis: 0.05, pos: [0, 0, -0.03], medz: 'asfaltas', prie: 'zeme', meta: { dalis: 'įvažiavimas' } });
    const auk = plk.find((q) => q.zemeje); if (C.viso > 1 || !auk.atviras) K.d('zenklas', 'aplinka', [i.x, i.y + i.kr * 1.2, 0], [6.4, 0.5, 3.1], { aukstas: auk.id, kampas: i.kr > 0 ? 0 : 180, medz: 'plokste-antracitas', modelis: 'aukscio-portalas', prie: 'zeme', meta: { pav: 'Aukščio ribotuvas', vaizdui: { h: '2,1 m' } } });
    if (p.uzkardos) for (const s of [-1, 1]) K.d('iranga', 'aplinka', [i.x + s * 1.5, i.y + i.kr * 4.2, 0], [2.9, 1.0, 1.1], { aukstas: auk.id, kampas: s * i.kr > 0 ? 0 : 180, medz: 'dazai-geltoni', modelis: 'uzkarda', prie: 'zeme', meta: { pav: 'Užkarda su bilietų automatu' } });
  }
  if (C.transeja) { const { r } = C.transeja; K.d('zenklas', 'aplinka', [r.x1 - 1.0, (r.y0 + r.y1) / 2, -0.2], [RAMPA + 0.6, 0.5, 1.2], { kampas: 90, aukstas: plk[plk.length - 1].id, medz: 'plokste-antracitas', modelis: 'parkingo-iskaba', prie: 'zeme', meta: { vaizdui: { t: 'P  PARKINGAS' } } }); if (p.uzkardos) for (const s of [-1, 1]) K.d('iranga', 'aplinka', [r.x0 - 1.6, (r.y0 + r.y1) / 2 + s * 1.5, 0], [2.9, 1.0, 1.1], { aukstas: plk[0].id, kampas: s > 0 ? 90 : -90, medz: 'dazai-geltoni', modelis: 'uzkarda', prie: 'zeme', meta: { pav: 'Užkarda su bilietų automatu' } }); }
  if (C.atvBokstas) {
    // gruntas ir parkas virš perdangos: takai, veja, medžiai, suolai, dūmų šachtos
    const ap = C.branduoliai.map((b) => b.r), id = plk[plk.length - 1].id, sky = ap.map((r) => staciakampis(r.x0 - 0.02, r.y0 - 0.02, r.x1 + 0.02, r.y1 + 0.02)), kt = ap.reduce((k, r) => iskirpk(k, r), C.pilnas); void sky;
    S.deti('uzpilas', 'aplinka', { aukstas: id, kontura: kt, storis: DANGTIS - 0.03, pos: [0, 0, -DANGTIS], medz: 'gruntas', prie: 'zeme', meta: { dalis: 'augalinis sluoksnis' } });
    S.deti('danga', 'aplinka', { aukstas: id, kontura: kt, storis: 0.05, pos: [0, 0, -0.03], medz: 'zole', prie: 'zeme', meta: { dalis: 'veja' } });
    const y0 = 0; S.deti('danga', 'aplinka', { kontura: staciakampis(-X, y0 - 1.5, X, y0 + 1.5), storis: 0.04, pos: [0, 0, 0], medz: 'trinkeles', prie: 'zeme' }); for (const b of C.branduoliai) { const x = b.T(b.W / 2, 0)[0], yb = b.T(0, 0)[1]; S.deti('danga', 'aplinka', { kontura: staciakampis(x - 1.2, Math.min(yb, y0), x + 1.2, Math.max(yb, y0)), storis: 0.045, pos: [0, 0, 0], medz: 'trinkeles', prie: 'zeme' }); }
    const med = [[], []], kr = []; for (let i = 0; i < 70; i++) { const x = -X + 3 + maisa(i, 21) * (2 * X - 6), y = -Y + 3 + maisa(i, 23) * (2 * Y - 6), t = [x, y]; if (Math.abs(y - y0) < 3.4 || !viduje(x, y, C.pilnas) || ap.some((r) => x > r.x0 - 3.5 && x < r.x1 + 3.5 && y > r.y0 - 3.5 && y < r.y1 + 3.5) || C.branduoliai.some((b) => Math.abs(b.T(b.W / 2, 0)[0] - x) < 3) || [...med.flat(), ...kr].some((m) => Math.hypot(m[0] - x, m[1] - y) < 5.2)) continue; (i % 3 === 2 ? kr : med[i % 2]).push(t); }
    med.forEach((m, i) => m.length && K && m.forEach(([x, y], j) => K.d('medis', 'aplinka', [x, y, 0], i ? [4.6, 4.6, 7.5] : [3.8, 3.8, 5.8], { aukstas: id, kampas: Math.round(maisa(j, 31) * 360), modelis: 'medis', medz: 'lapija', prie: 'zeme' })));
    for (const [x, y] of kr) K.d('iranga', 'aplinka', [x, y, 0], [2.4, 1.6, 1.1], { aukstas: id, medz: 'plokste-antracitas', modelis: 'dumu-sachta', prie: 'zeme', meta: { pav: 'Vėdinimo ir dūmų šachtos galva' } });
    for (let x = -X + 8; x < X - 6; x += 12) K.d('baldas', 'aplinka', [x, y0 - 1.9, 0], [2, 0.6, 0.85], { aukstas: id, medz: 'baldas-medis', modelis: 'suolas-lauko', prie: 'zeme' });
  } else { const b0 = C.branduoliai.filter((b) => b.kr > 0); for (const b of b0) { const x = b.T(4.2, 0)[0]; S.deti('danga', 'aplinka', { kontura: staciakampis(x - 1.6, b.r.y1, x + 1.6, y1), storis: 0.04, pos: [0, 0, -0.02], medz: 'trinkeles', prie: 'zeme' }); } }
}
export default { id: 'parkingas', pav: 'Parkingas', aprasymas: 'Antžeminiai ir požeminiai parkingai: rampos, vietos, eismas, evakuacija', parametrai, sablonai, sukurk, tikrink };
