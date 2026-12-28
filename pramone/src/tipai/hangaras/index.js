// Hangarai, sandėliai, gamyklos: modelis iš parametrų. Gryna logika, sutartis – docs/SANDARA.md.
import { rema, profilis, parinkSija, aukstisTies, EILES, kranoMase, SNIEGAS, vejoSlegis, VEJAS } from '../../bendra/santvaros.js';
import { MASINOS, maisa } from '../../bendra/masinos.js';
import { tiesiosIlgis } from '../../bendra/rampos.js';
import { Statyklis, staciakampis, kartok, pagalAprasa, apv, plotas } from './statyklis.js';
import { parametrai, sablonai } from './parametrai.js';
import { priestatas } from './priestatas.js';
import { interjeras } from './interjeras.js';
import { tikrink } from './tikrink.js';

const AUKSTAS_BIURO = 3.4;
const KRANO_TARPAS = { 5: 1.25, 10: 1.5, 20: 1.9, 32: 2.2 };          // m nuo bėgio viršaus iki konstrukcijos – prielaida, tikslinama pagal gamintoją
export const kranoTarpas = (t) => KRANO_TARPAS[t] || 0;

/** Parametrai → artimiausias įmanomas derinys su paaiškinimais. */
export function sutvarkyk(param) {
  const past = [], p = pagalAprasa(parametrai, param, past);
  const keisk = (k, v, kodel) => { if (p[k] === v) return; past.push({ param: k, buvo: p[k], tapo: v, kodel }); p[k] = v; };
  if (p.dokai > 0 && !['sandelis', 'gamykla'].includes(p.paskirtis)) keisk('dokai', 0, 'Krovimo dokai – tik sandėliui ir gamyklai');
  if (p.paskirtis === 'angaras' && p.tarpatramis >= 14 && (p.vartai !== 'lektuvu' || p.vartuPlotis < 10)) {   // lėktuvas pro sekcinius vartus neįvažiuoja
    keisk('vartuPlotis', Math.min(80, Math.floor((p.tarpatramis - 2) * 2) / 2), 'Lėktuvo sparnams reikia vartų per visą tarpatramį'); keisk('vartai', 'lektuvu', 'Lėktuvų angarui reikia plačių daugialapių vartų');
    keisk('vartuPuse', 'galas', 'Lėktuvų vartams reikia viso tarpatramio – galinė siena'); keisk('vartuSkaicius', p.karkasas === 'arkinis' ? 1 : p.navos, 'Po vienus vartus kiekvienam tarpatramiui'); keisk('vartuAukstis', Math.min(20, Math.max(5, Math.floor((p.aukstis - 0.5) * 4) / 4)), 'Lėktuvo uodegai reikia aukštų vartų');
  }
  if (p.karkasas === 'reminis' && p.tarpatramis > 48) keisk('karkasas', 'santvarinis', 'Virš 48 m rėminis karkasas neekonomiškas – parinkta santvara');
  const arka = p.karkasas === 'arkinis';
  if (arka) {
    keisk('navos', 1, 'Arkinis pastatas – vieno tarpatramio'); keisk('kranas', '0', 'Prie arkų tiltinio krano pakabinti negalima'); keisk('dokai', 0, 'Arka leidžiasi iki žemės – krovimo dokų šone būti negali');
    keisk('priestatoVieta', 'galas', 'Prie arkos šono priestatas nesiglaudžia'); if (p.vartuPuse === 'sonas') keisk('vartuPuse', 'galas', 'Arkos šone vartų nėra');
    if (p.medziaga === 'klijuota' && p.tarpatramis > 60) keisk('medziaga', 'plienas', 'Klijuotos medienos arkoms čia riba 60 m');
    keisk('aukstis', Math.min(p.tarpatramis / 2, Math.max(Math.ceil(p.tarpatramis / 6 * 2) / 2, p.aukstis)), 'Arkos aukštis turi būti nuo 1/6 iki 1/2 tarpatramio');
  } else {
    if (p.medziaga === 'klijuota') p.medziaga = 'plienas';
    const riba = Math.max(1, Math.floor(180 / p.tarpatramis)); if (p.navos > riba) keisk('navos', riba, 'Bendras plotis ribojamas iki 180 m');
    if (p.paskirtis === 'sportas' && p.ilgis > 100) { const k = Math.max(1, Math.floor(100 / p.tarpatramis)); if (p.navos > k) keisk('navos', k, 'Žiūrovų salės viduryje kelias iki išėjimo viršytų 55 m'); }
    if (p.stogas === 'vienslaitis' && (p.karkasas !== 'reminis' || p.navos > 1 || p.tarpatramis > 36)) { if (p.karkasas === 'reminis') keisk('stogas', 'dvislaitis', 'Vienšlaitis stogas – tik vienam rėmui iki 36 m'); else p.stogas = 'dvislaitis'; }
    if (p.stogas === 'vienslaitis' && p.nuolydis > 10) keisk('nuolydis', 10, 'Vienšlaičio stogo nuolydis iki 10 %');
    if (p.karkasas === 'santvarinis' && p.nuolydis > 12) keisk('nuolydis', 12, 'Santvaros viršutinės juostos nuolydis iki 12 %');
  }
  if (p.paskirtis === 'sportas') keisk('kranas', '0', 'Virš žiūrovų ir žaidėjų tiltinis kranas nestatomas');
  if (p.kranas !== '0') {
    if (p.tarpatramis > 40) keisk('kranas', '0', 'Tiltiniam kranui tarpatramis iki 40 m');
    else { const m = kranoTarpas(p.kranas) + 4.5; if (p.aukstis < m) keisk('aukstis', Math.ceil(m * 2) / 2, `${p.kranas} t kranui reikia aukštesnės salės`); }
  }
  if (p.dokai > 0) { if (p.ilgis < 24) keisk('dokai', 0, 'Krovimo dokams pastatas per trumpas'); else if (p.aukstis < 4.5) keisk('aukstis', 4.5, 'Dokų vartams reikia bent 4,5 m aukščio'); }
  const B = p.tarpatramis * p.navos, n = Math.max(3, Math.round(p.ilgis / p.zingsnis)), st = p.ilgis / n;
  // priestatas
  if (p.priestatas > 0) {
    const L = p.priestatoVieta === 'galas' ? B : p.ilgis, telpa = Math.floor(L);
    if (p.priestatoVieta === 'galas' && p.vartuPuse === 'abu') keisk('vartuPuse', 'galas', 'Kitame gale stovi biurų priestatas');
    if (arka && telpa * 0.7 < 15) keisk('priestatas', 0, 'Arkos gale priestatas netelpa');
    else { const mx = arka ? Math.floor(telpa * 0.7) : telpa; if (p.priestatoIlgis > mx) { if (mx < 15) keisk('priestatas', 0, 'Priestatas netelpa prie sienos'); else keisk('priestatoIlgis', mx, 'Priestatas negali būti ilgesnis už sieną'); }
      if (p.priestatas > 1 && p.priestatoIlgis < 18) { if (mx >= 18) keisk('priestatoIlgis', 18, 'Kelių aukštų priestatui reikia dviejų laiptinių'); else keisk('priestatas', 1, 'Dvi laiptinės prie šios sienos netelpa, todėl priestatas vieno aukšto'); } }
    const kar = arka ? aukstisTies(rema({ karkasas: 'arkinis', medziaga: p.medziaga, tarpatramis: p.tarpatramis, navos: 1, aukstis: p.aukstis, zingsnis: st, sniegas: p.sniegas, vejas: p.vejas }).asis, p.priestatoIlgis / 2 + 0.5) : p.aukstis + 0.6;
    const ra = Math.max(arka ? 0 : 1, Math.floor((kar - 0.3) / AUKSTAS_BIURO));
    if (p.priestatas > ra) keisk('priestatas', ra, 'Priestatas neturi būti aukštesnis už salės karnizą');
    if (p.priestatas > 2 && p.priestatoGylis < 9.5) keisk('priestatoGylis', 9.5, 'Trijų ir daugiau aukštų priestatui reikia lifto, o siauresniame jis netelpa');
  }
  // vartai
  if (p.vartai !== 'nera') {
    const maxP = { sekciniai: 8, slankus: 14, lektuvu: 80 }[p.vartai], minP = p.vartai === 'lektuvu' ? 10 : 3;
    if (p.vartai === 'lektuvu' && p.vartuPuse === 'sonas') keisk('vartuPuse', 'galas', 'Lėktuvų vartams reikia viso tarpatramio – galinė siena');
    const telpa = p.vartuPuse === 'sonas' ? st - 1 : arka ? p.tarpatramis * 0.72 : p.tarpatramis - 1.8;
    let w = Math.min(Math.max(p.vartuPlotis, minP), maxP, Math.floor(telpa * 2) / 2);
    if (p.vartai === 'lektuvu' && telpa < 10) { keisk('vartai', 'slankus', 'Lėktuvų vartams tarpatramis per mažas'); w = Math.min(p.vartuPlotis, 14, Math.floor(telpa * 2) / 2); }
    keisk('vartuPlotis', w, p.vartuPuse === 'sonas' ? 'Vartai turi tilpti tarp kolonų' : 'Vartų plotis pagal vartų rūšį ir tarpatramį');
    let ha = p.aukstis - 0.2;
    if (arka) { const R = (p.tarpatramis ** 2 / 4 + p.aukstis ** 2) / (2 * p.aukstis), x = p.vartuPlotis / 2 + 0.6; ha = p.aukstis - R + Math.sqrt(Math.max(0, R * R - x * x)) - 1; if (ha < 3) { const w2 = Math.max(3, Math.floor(p.tarpatramis * 0.35)); keisk('vartuPlotis', Math.min(p.vartuPlotis, w2), 'Kad vartai tilptų po arka'); const x2 = p.vartuPlotis / 2 + 0.6; ha = p.aukstis - R + Math.sqrt(R * R - x2 * x2) - 1; } }
    if (p.vartai === 'sekciniai') ha = Math.min(ha, 7);
    if (ha < 3) keisk('vartai', 'nera', 'Po šia konstrukcija vartai netelpa');
    else if (p.vartuAukstis > ha) keisk('vartuAukstis', Math.floor(ha * 4) / 4, 'Vartai turi tilpti po konstrukcija');
    const nv = p.vartuPuse === 'sonas' ? Math.max(0, sonoPolangos(p, n).length) : (arka ? 1 : Math.max(1, Math.floor((p.tarpatramis - 0.6) / (p.vartuPlotis * (p.vartai === 'slankus' ? 1.5 : 1) + 1.2)))) * p.navos * (p.vartuPuse === 'abu' ? 2 : 1);
    if (nv < 1) keisk('vartuPuse', 'galas', 'Šoninėje sienoje vartams vietos neliko');
    const nv2 = nv < 1 ? 1 : nv;
    if (p.vartai !== 'nera' && p.vartuSkaicius > nv2) keisk('vartuSkaicius', nv2, 'Tiek vartų netelpa pasirinktoje sienoje');
  }
  if (p.dokai > 0) { const d = dokuVietos(p, n).length; if (p.dokai > d) keisk('dokai', d, 'Tiek dokų netelpa tarp kolonų ir ryšių'); }
  if (p.paskirtis !== 'sandelis') p.stelazai = 'nera';
  return { p, pataisyta: past, B, n, st };
}
/** Ryšių tarpsniai: antras nuo galų ir viduryje kas ≤ 8 tarpsnius. */
export function rysiuTarpsniai(n) { if (n <= 4) return [0]; const r = [1, n - 2]; const d = n - 3; if (d > 8) { const k = Math.ceil(d / 8); for (let i = 1; i < k; i++) r.push(1 + Math.round(i * d / k)); } return [...new Set(r)].sort((a, b) => a - b); }
function dokuVietos(p, n) {                               // u – y koordinatė nuo pastato vidurio
  const st = p.ilgis / n, rys = rysiuTarpsniai(n), per = Math.max(1, Math.floor((st - 0.5) / 4)), v = [];
  if (st < 4.4) return v;
  for (let i = 0; i < n; i++) if (!rys.includes(i)) for (let k = 0; k < per; k++) v.push(-p.ilgis / 2 + (i + (k + 0.5) / per) * st);
  return v;
}
// Pusės: dokai – V (x−, į ją žiūri numatytoji kamera); šoniniai vartai – V, o kai ten dokai – R; priestatas – laisvoji pusė
const vartuSonas = (p) => (p.dokai > 0 ? 'R' : 'V'), priestatoSonas = (p) => (p.dokai > 0 || (p.vartai !== 'nera' && p.vartuPuse === 'sonas') ? 'R' : 'V');
function sonoPolangos(p, n) {
  const st = p.ilgis / n, rys = rysiuTarpsniai(n), v = [], puse = vartuSonas(p), uzimta = puse === priestatoSonas(p) && p.priestatas > 0 && p.priestatoVieta === 'sonas' ? p.ilgis / 2 - p.priestatoIlgis : Infinity;
  for (let i = 0; i < n; i++) { const y = -p.ilgis / 2 + (i + 0.5) * st; if (!rys.includes(i) && y + st / 2 < uzimta - 0.5) v.push(y); }
  return v;
}
const viduryje = (v, k) => { if (k >= v.length) return v.slice(); const r = []; for (let i = 0; i < k; i++) r.push(v[Math.floor((i + 0.5) * v.length / k)]); return [...new Set(r)]; };
const grupele = (v, k) => { const s = Math.max(0, Math.floor((v.length - k) / 2)); return v.slice(s, s + k); };

export function sukurk(param, gylis) {
  let galutinis = false;
  const { p, pataisyta, B, n, st } = sutvarkyk(param);
  if (gylis === undefined) for (const g0 of [1, 1.35, 1.7]) { if (g0 > 1 && p.karkasas !== 'santvarinis') break; const m = sukurk(param, g0); if (m) return m; }
  if (gylis === undefined) {                               // per silpnas karkasas: tankesnis žingsnis, paskui – kitas karkasas
    const kitas = p.zingsnis > 4.5 ? { zingsnis: Math.max(4.5, p.zingsnis - 1.5) } : p.karkasas === 'reminis' ? { karkasas: 'santvarinis' } : p.sniegas === 'II' && p.navos > 1 ? { navos: p.navos - 1 } : null;
    if (kitas) { const k = Object.keys(kitas)[0], m = sukurk({ ...p, ...kitas }); m.pataisyta = [...pataisyta, { param: k, buvo: p[k], tapo: m.param[k], kodel: k === 'zingsnis' ? 'Didžiausių profilių neužteko – rėmai sutankinti' : k === 'karkasas' ? 'Rėminiam karkasui apkrova per didelė – parinkta santvara' : 'Karkasas neatlaikė – sumažintas tarpatramių skaičius' }, ...m.pataisyta.filter((q) => q.param !== k)]; m.pataisyta = sutrauk(m.pataisyta); return m; }
    gylis = 1.7; galutinis = true;
  }
  const S = new Statyklis('a1'), arka = p.karkasas === 'arkinis', Lg = p.ilgis, X = B / 2, Y = Lg / 2;
  const g = p.dokai > 0 ? 1.2 : 0.15;                     // grindų viršus virš žemės: dokams – 1,2 m
  const sildomas = p.siena !== 'skarda', ts = sildomas ? p.sienosStoris / 1000 : 0.045, tst = sildomas ? Math.max(0.1, ts) : 0.05;
  const kr = p.kranas !== '0' ? { keliamoji: +p.kranas, zBegio: p.aukstis - kranoTarpas(p.kranas) } : null;
  const rp = { karkasas: p.karkasas, forma: p.santvara, stogas: p.stogas, medziaga: p.medziaga, tarpatramis: p.tarpatramis, navos: p.navos, aukstis: p.aukstis, nuolydis: p.nuolydis, zingsnis: st, sniegas: p.sniegas, vejas: p.vejas, grindys: g, nuolatine: sildomas ? 0.45 : 0.3, gylis, kranas: kr, vidinisSlegis: p.vartai === 'lektuvu' ? 0.6 : 0.2 };
  let F = rema(rp);
  // antras ėjimas: tikrasis rygelio (juostos) aukštis, kad laisvas aukštis liktų po konstrukcija
  const zemiausias = (f) => profilis(f.profiliai.rygelis || f.profiliai.arka || f.profiliai.apatine).h;
  for (let i = 0, h = 0; i < 3 && zemiausias(F) > h; i++) { h = zemiausias(F); F = rema({ ...rp, rygelioH: h, nuo: F.indeksai }); }
  if (!F.tinka && !(gylis === 1.7 && galutinis)) return null;
  const laisvas = p.karkasas === 'reminis' ? F.zKolonos - zemiausias(F) * 1.5 : arka ? F.arka.zc + F.arka.R - F.arka.h / 2 - zemiausias(F) / 2 : F.zKolonos - zemiausias(F) / 2;
  const ys = Array.from({ length: n + 1 }, (_, i) => -Y + i * st), kartY = ys.map((y) => [0, y - ys[0], 0]), y0 = ys[0];
  const rys = rysiuTarpsniai(n), PF = (k) => profilis(F.profiliai[k]);
  const hc = arka ? 0 : PF('kolona').h, virsP = PF(arka ? (F.arka.gr ? 'virsutine' : 'arka') : p.karkasas === 'santvarinis' ? 'virsutine' : 'rygelis');
  const mPl = p.medziaga === 'klijuota' ? 'klijuota-mediena' : 'plienas-dazytas';

  /* ── Karkasas ── */
  const id0 = karkasas(S, { p, F, g, X, ys, kartY, y0, hc, mPl, arka });
  /* ── Ilginiai ── */
  const s = F.apkrovos.sniegas, qIl = (z) => (1.35 * (rp.nuolatine + 0.08) + 1.5 * s) * z;
  const taskIl = ilginiuTaskai(p, F), zIl = Math.min(2.6, Math.max(...taskIl.map((t) => t.zona)));
  const il = parinkSija(EILES.ilginis, st, qIl(zIl), s * zIl, { riba: 200 }), hi = profilis(il.profilis).h;
  const dz = virsP.h / 2 + hi;                             // nuo rygelio ašies iki stogo plokštės apačios (statmenai)
  const bf = Math.max(virsP.b, arka ? 0 : PF('kolona').b), qv = vejoSlegis(F.virsusMax + g, VEJAS[p.vejas]) * 6.5;
  const fach = parinkSija(['HEA160', 'HEA180', 'HEA200', 'HEA220', 'HEA240', 'HEA260', 'HEA280', 'HEA300', 'HEA340', 'HEA400', 'HEA500', 'HEA600', 'HEA800', 'HEA900', 'HEA1000', 'HEB1000'], F.virsusMax, 1.5 * qv, qv, { riba: 200, Lz: 2.5 });
  const hp = profilis(fach.profilis).h, dG = bf / 2 + hp + 0.03;    // galinės sienos vidinė plokštuma nuo galinio rėmo ašies
  for (const t of taskIl) S.strypas('sija', il.profilis, [t.x + t.nx * (virsP.h / 2 + hi / 2), -Y - dG, g + t.z + t.nz * (virsP.h / 2 + hi / 2)], [t.x + t.nx * (virsP.h / 2 + hi / 2), Y + dG, g + t.z + t.nz * (virsP.h / 2 + hi / 2)], { medz: 'plienas-cinkuotas', prie: id0.virsus, meta: { dalis: 'ilginis', eta: il.eta } });

  /* ── Sienos plokštumos ── */
  const zRail = 0.12, dX = arka ? 0 : hc / 2 + zRail;       // šoninės sienos vidinė plokštuma
  const stogoZ = (x) => arka ? stogoArka(F, x, dz) : aukstisTies(F.asis, Math.max(-X, Math.min(X, x))) + (Math.abs(x) > X ? -(Math.abs(x) - X) * krastoNuol(F, x) : 0) + dz * Math.hypot(1, slaitas(F, x));
  const sn = {
    P: { r: 'P', kampas: 0, ilgis: B + 2 * dX, t: (u, o, z) => [u, Y + dG + o, z] }, S: { r: 'S', kampas: 180, ilgis: B + 2 * dX, t: (u, o, z) => [-u, -Y - dG - o, z] },
    R: { r: 'R', kampas: -90, ilgis: Lg + 2 * dG, t: (u, o, z) => [X + dX + o, -u, z] }, V: { r: 'V', kampas: 90, ilgis: Lg + 2 * dG, t: (u, o, z) => [-X - dX - o, u, z] },
  };
  for (const w of Object.values(sn)) w.angos = [];
  const C = { bf, fach, laisvas: apv(laisvas, 2), pokranine: null, p, F, S, g, X, Y, B, Lg, ys, st, n, rys, sn, dX, dG, ts, tst, stogoZ, hc, hi, dz, hp, arka, sildomas, kr, zonos: [], aukstai: [], virsP, isejimai: [], AUKSTAS_BIURO, dokai: [], vartai: [], uzimta: [], vietos: [], ivaziavimai: [] };
  // priestato užimta sienos dalis
  if (p.priestatas > 0) {
    const w = sn[p.priestatoVieta === 'galas' ? 'S' : priestatoSonas(p)], pl = p.priestatoIlgis;
    C.pr = p.priestatoVieta === 'galas' ? { w, u0: -pl / 2, u1: pl / 2 } : w.r === 'V' ? { w, u0: Y + dG - pl, u1: Y + dG } : { w, u0: -Y - dG, u1: -Y - dG + pl };
    C.pr.H = p.priestatas * AUKSTAS_BIURO + 0.5;
  }
  /* ── Angos ── */
  dokuAngos(C); vartuAngos(C); duruAngos(C);
  C.vidus = { x0: -X + (arka ? 0 : hc / 2), x1: X - (arka ? 0 : hc / 2), y0: -Y - dG, y1: Y + dG };
  rysiaiIrFachverkas(C, id0);
  sienos(C); stogas(C); langaiSienose(C);
  if (kr) kranai(C);
  pamataiGrindys(C);
  lauke(C);
  const hv = Math.min(p.aukstis, F.zKolonos || p.aukstis);
  if (p.priestatas > 0) priestatas(C);
  const sale = arka ? staciakampis(-X, -Y - dG, X, Y + dG) : staciakampis(-X - dX - ts, -Y - dG - ts, X + dX + ts, Y + dG + ts);
  C.aukstai.unshift({ id: 'a1', nr: 1, pav: 'Salė', z: g, h: apv(F.virsusMax), paskirtis: p.paskirtis, kontura: (C.pr ? sujungtasKontura(sale, C.pr1) : sale).map(([x, y]) => [apv(x), apv(y)]), skyles: [], pasukta: 0 });
  interjeras(C);

  const kX = [-X, X], v = 2 * X <= 32 ? 9 : 14, pl0 = Math.max(p.dokai ? p.aikstele + 6 : 0, 10);
  const prV = priestatoSonas(p) === 'V'; const prx = p.priestatas && p.priestatoVieta === 'sonas' ? p.priestatoGylis + 2 : 0, pry = p.priestatas && p.priestatoVieta === 'galas' ? p.priestatoGylis + 2 : 0;
  const sklypas = { kontura: staciakampis(-X - v - (prV ? prx : 0) - (p.dokai || (p.vartuPuse === 'sonas' && p.vartai !== 'nera') ? pl0 : 0), -Y - v - pry, X + v + (prV ? 0 : prx), Y + v + Math.max(12, C.priekis || 0)), ivaziavimai: C.ivaziavimai.length ? C.ivaziavimai : [[X / 2, Y + v]] };
  void kX; void hv;
  return {
    v: 1, tipas: 'hangaras', param: p, ...(p.paskirtis === 'angaras' ? { pjuvis: { y: 0.95 } } : {}), // pradinė pjūvio vieta – prieš orlaivių nosis
    pav: ({ sandelis: 'Sandėlis', gamykla: 'Gamykla', angaras: 'Lėktuvų angaras', servisas: 'Sunkvežimių servisas', sportas: 'Sporto salė', ukis: 'Technikos pastogė' })[p.paskirtis], pataisyta,
    sklypas, asys: { x: F.xs.map((x) => apv(x)), y: ys.map((y) => apv(y)) }, aukstai: C.aukstai, branduoliai: C.branduoliai || [], zonos: C.zonos, elementai: S.elementai, fasadai: [],
    stogas: { rusis: arka ? 'arkinis' : p.karkasas === 'santvarinis' && p.santvara === 'lenkta' ? 'lenktas' : p.stogas, nuolydis: arka ? 0 : p.nuolydis, medz: sildomas ? 'daugiasluoksne-plokste' : 'skarda-profiliuota', param: { stoglangiai: p.stoglangiai, plotas: C.stogoPlotas } }, vartotojo: {}, rodikliai: rodikliai(C),
    isvestis: isvestis(C, il),
  };
}

/** Tas pats parametras taisytas kelis kartus – rodomas vienas įrašas: pradinė ir galutinė reikšmė. */
function sutrauk(v) { const r = new Map(); for (const q of v) { const a = r.get(q.param); if (a) { a.tapo = q.tapo; a.kodel = q.kodel; } else r.set(q.param, { ...q }); } return [...r.values()].filter((q) => q.buvo !== q.tapo); }
function sujungtasKontura(sale, k) {                       // salė + priestatas prie V arba S sienos
  const [a, b, c, d] = sale, xs = k.map((q) => q[0]), ys = k.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  if (y1 <= a[1] + 0.02) return [a, [x0, a[1]], [x0, y0], [x1, y0], [x1, a[1]], b, c, d].filter((q, i, m) => i === 0 || Math.hypot(q[0] - m[i - 1][0], q[1] - m[i - 1][1]) > 0.01);
  if (x0 >= b[0] - 0.02) return [a, b, [b[0], y0], [x1, y0], [x1, y1], [b[0], y1], c, d].filter((q, i, m) => i === 0 || Math.hypot(q[0] - m[i - 1][0], q[1] - m[i - 1][1]) > 0.01);
  return [a, b, c, d, [d[0], y1], [x0, y1], [x0, y0], [d[0], y0]].filter((q, i, m) => i === 0 || Math.hypot(q[0] - m[i - 1][0], q[1] - m[i - 1][1]) > 0.01);
}
const slaitas = (F, x) => { const a = F.asis; for (let i = 1; i < a.length; i++) if (x <= a[i][0] + 1e-9) return (a[i][1] - a[i - 1][1]) / Math.max(1e-6, a[i][0] - a[i - 1][0]); return 0; };
const krastoNuol = (F, x) => { const a = F.asis; return x < 0 ? slaitas(F, a[0][0] + 1e-4) : -slaitas(F, a[a.length - 1][0]); };
const stogoArka = (F, x, dz) => { const R = F.arka.R + (F.arka.h || 0) / 2 + dz; return F.arka.zc + Math.sqrt(Math.max(0, R * R - x * x)); };

/* ───────────── Karkaso strypai ir mazgai ───────────── */
function karkasas(S, { p, F, g, ys, kartY, y0, mPl, arka }) {
  const m = F.mazgai, P = F.profiliai, t = (i) => [m[i].x, y0, g + m[i].z], kart = { kartoti: kartY, medz: mPl }, id0 = { kolonos: [], virsus: null };
  const meta = (k) => ({ grupe: k, eta: F.panaudojimas[k], N: F.irazos[k]?.N, M: F.irazos[k]?.M });
  if (!arka) F.xs.forEach((x, i) => {
    const kr = i === 0 || i === F.xs.length - 1, k = kr ? 'kolona' : 'vidine', pr = profilis(P[k] || P.kolona), zv = p.karkasas === 'santvarinis' ? F.karnizoZ + 0.1 : (p.stogas === 'vienslaitis' && i ? F.virsusMax : F.zKolonos) - (p.karkasas === 'reminis' ? 0.02 : 0);
    const e = S.strypas('kolona', pr.id, [x, y0, g], [x, y0, g + zv], { ...kart, prie: 'zeme', meta: meta(k) }); id0.kolonos.push(e.id);
    S.deze('mazgas', 'konstrukcija', [x, y0, g], [pr.h + 0.16, pr.b + 0.12, 0.03], { ...kart, modelis: 'kolonos-baze', prie: 'zeme', meta: { vaizdui: { h: pr.h, b: pr.b }, dalis: 'Kolonos bazė: plokštė 30 mm, 4 inkariniai varžtai M24' } });
  });
  if (p.karkasas === 'reminis') {
    const pr = profilis(P.rygelis), zk = F.zKolonos;
    for (let k = 0; k < p.navos; k++) {
      const x0 = F.xs[k], x1 = F.xs[k + 1], xm = (x0 + x1) / 2, vien = p.stogas === 'vienslaitis', hk = profilis(P.kolona).h / 2, i = p.nuolydis / 100;
      const zi = (x) => aukstisTies(F.asis, x), atk = vien ? [[x0 + hk, x1 - hk]] : [[x0 + hk, xm], [xm, x1 - hk]];
      for (const [a, b] of atk) { const e = S.strypas('sija', pr.id, [a, y0, g + zi(a)], [b, y0, g + zi(b)], { ...kart, prie: id0.kolonos[k], meta: { ...meta('rygelis'), dalis: 'rygelis' } }); id0.virsus ||= e.id; }
      // vutai ties kolonomis ir kraigo mazgas – galinės plokštės su varžtais
      const Lv = F.vutoL;
      for (const [x, d, zz] of [[x0 + hk, 1, zi(x0 + hk)], [x1 - hk, -1, zi(x1 - hk)]]) {
        const nu = vien ? i * d : i;
        S.deze('mazgas', 'konstrukcija', [x + d * Lv / 2, y0, g + zz - pr.h * 1.5], [Lv, pr.b, pr.h * 1.5], { ...kart, modelis: 'vutas', kampas: d > 0 ? 0 : 180, prie: id0.virsus, meta: { vaizdui: { L: apv(Lv), h: pr.h, b: pr.b, tw: pr.tw, tf: pr.tf, nuol: apv(nu, 4) }, dalis: `Vutas ${pr.id}, ${apv(Lv, 1)} m, galinė plokštė 25 mm, varžtai M24 10.9` } });
      }
      if (!vien) S.deze('mazgas', 'konstrukcija', [xm, y0, g + zi(xm) - pr.h / 2 - 0.08], [0.05, pr.b + 0.06, pr.h + 0.14], { ...kart, modelis: 'galine-plokste', prie: id0.virsus, meta: { vaizdui: { eiles: Math.max(3, Math.round(pr.h / 0.13)) }, dalis: 'Kraigo mazgas: 2 galinės plokštės 25 mm, varžtai M24 10.9' } });
    }
  } else {
    // juostos – ištisi strypai per vienodo nuolydžio ruožus, tinklelis – atskiri strypai
    const juosta = (idx, k) => {
      let a = 0; const kr = (i) => Math.atan2(m[idx[i]].z - m[idx[i - 1]].z, m[idx[i]].x - m[idx[i - 1]].x);
      for (let i = 1; i < idx.length; i++) if (i === idx.length - 1 || Math.abs(kr(i + 1) - kr(i)) > 1e-4) { const e = S.strypas('santvara', P[k], t(idx[a]), t(idx[i]), { ...kart, prie: id0.kolonos[0] || 'zeme', meta: { ...meta(k), dalis: 'juosta' } }); if (k !== 'apatine') id0.virsus ||= e.id; a = i; }
    };
    if (arka && !F.arka.gr) {
      const e = S.deti('santvara', 'konstrukcija', { profilis: P.arka, kelias: F.arka.V.map(t), ...kart, prie: 'zeme', meta: { ...meta('arka'), dalis: 'arka' } }); id0.virsus = e.id;
    } else {
      for (const sv of F.santvaros || [F.arka]) { juosta(sv.V, 'virsutine'); juosta(sv.A, 'apatine'); }
      const storis = 0.012, mazguota = new Map();
      F.strypai.forEach((e) => {
        if (e.grupe !== 'spyris' && e.grupe !== 'statramstis') return;
        const a = t(e.a), b = t(e.b), L = Math.hypot(b[0] - a[0], b[2] - a[2]), ux = (b[0] - a[0]) / L, uz = (b[2] - a[2]) / L, ap = 0.08;
        S.strypas('santvara', P[e.grupe], [a[0] + ux * ap, y0, a[2] + uz * ap], [b[0] - ux * ap, y0, b[2] - uz * ap], { ...kart, prie: id0.virsus, meta: { ...meta(e.grupe), dalis: 'tinklelis' } });
        for (const [i, q] of [[e.a, 1], [e.b, -1]]) { const o = mazguota.get(i) || []; o.push([ux * q, uz * q]); mazguota.set(i, o); }
      });
      const tsk = [...mazguota.keys()].flatMap((i) => ys.map((y) => [m[i].x, y, g + m[i].z - 0.18]));
      if (tsk.length) S.deze('mazgas', 'konstrukcija', tsk[0], [0.42, storis, 0.36], { modelis: 'mazgo-plokste', kartoti: kartok(tsk), prie: id0.virsus, medz: mPl, meta: { dalis: 'Mazgo plokštė 12 mm, privirinta prie juostos' } });
    }
    if (arka) for (const x of F.xs) S.deze('mazgas', 'konstrukcija', [x, y0, g - 0.05], [0.7, 0.5, 0.35], { ...kart, modelis: 'arkos-lankstas', prie: 'zeme', medz: 'plienas-dazytas', kampas: x < 0 ? 0 : 180, meta: { vaizdui: { fi: apv(F.arka.fi0, 3) }, dalis: 'Atraminis lankstas: ašis, ausys ir bazinė plokštė' } });
  }
  return id0;
}
function ilginiuTaskai(p, F) {                              // ilginių vietos ant viršutinės ašies su normale
  const r = [], a = F.asis, zmax = p.karkasas === 'santvarinis' || p.karkasas === 'arkinis' ? 3.2 : 1.9;
  const L = a.slice(1).map((q, i) => Math.hypot(q[0] - a[i][0], q[1] - a[i][1]));
  // ruožai tarp lūžių (kraigas, sąlaja) – vienodas žingsnis kiekviename
  const ruozai = []; let pr = 0;
  const kryp = (i) => Math.atan2(a[i + 1][1] - a[i][1], a[i + 1][0] - a[i][0]);
  const lenkta = p.karkasas === 'arkinis' || (p.karkasas === 'santvarinis' && p.santvara === 'lenkta');
  for (let i = 0; i < L.length; i++) if (i === L.length - 1 || (!lenkta && Math.abs(kryp(i + 1) - kryp(i)) > 1e-3) || (lenkta && a[i + 1][1] < a[i][1] && a[i + 1][1] < (a[i + 2]?.[1] ?? -1))) { ruozai.push([pr, i + 1]); pr = i + 1; }
  for (const [i0, i1] of ruozai) {
    const viso = L.slice(i0, i1).reduce((q, v) => q + v, 0), k = Math.max(2, Math.ceil(viso / zmax)), z = (viso - 0.3) / k;
    for (let j = 0; j <= k; j++) {
      let s = 0.15 + j * z, i = i0; while (i < i1 - 1 && s > L[i]) { s -= L[i]; i++; }
      const t = s / L[i], nx = -(a[i + 1][1] - a[i][1]) / L[i], nz = (a[i + 1][0] - a[i][0]) / L[i], zz = a[i][1] + (a[i + 1][1] - a[i][1]) * t;
      if (p.karkasas === 'arkinis' && zz < 0.5) continue;
      r.push({ x: a[i][0] + (a[i + 1][0] - a[i][0]) * t, z: zz, nx, nz, zona: z });
    }
  }
  return r;
}

/* ───────────── Angos sienose ───────────── */
function dokuAngos(C) {
  const { p, g, sn, n } = C; if (!p.dokai) return;
  const v = dokuVietos(p, n); let k = v; if (p.dokai < v.length) k = grupele(v, p.dokai);
  for (const y of k) { const u = y; C.dokai.push({ y, u }); sn.V.angos.push({ u0: u - 1.4, u1: u + 1.4, v0: g, v1: g + 3.0, rusis: 'dokas' }); }
}
function vartuAngos(C) {
  const { p, g, sn, n, F, dX } = C; if (p.vartai === 'nera') return;
  const w = p.vartuPlotis, h = p.vartuAukstis, deti = (r, u, nava) => { sn[r].angos.push({ u0: u - w / 2, u1: u + w / 2, v0: g, v1: g + h, rusis: 'vartai' }); C.vartai.push({ r, u, w, h, nava }); };
  void dX;
  if (p.vartuPuse === 'sonas') { const r = vartuSonas(p), v = grupele(sonoPolangos(p, n), p.vartuSkaicius); for (const y of v) deti(r, r === 'V' ? y : -y, 0); return; }
  const galai = p.vartuPuse === 'abu' ? ['P', 'S'] : ['P'], sk = {};
  for (let i = 0; i < p.vartuSkaicius; i++) { const k = `${galai[i % galai.length]}:${Math.floor(i / galai.length) % p.navos}`; sk[k] = (sk[k] || 0) + 1; }
  for (const [k, m] of Object.entries(sk)) { const [r, nv] = k.split(':'), x0 = F.xs[+nv], L = p.tarpatramis; for (let i = 0; i < m; i++) { const x = x0 + L * (i + 0.5) / m; deti(r, r === 'P' ? x : -x, +nv); } }
}
const laisva = (w, u, pl, H, tarpas = 0.35) => w.angos.every((a) => a.u1 + tarpas <= u - pl / 2 || a.u0 - tarpas >= u + pl / 2) && H > 2.4;
export const EVAK_ZINGSNIS = 36;                             // m tarp evakuacinių durų išilgai sienos (projektinis pasirinkimas)
function duruAngos(C) {
  const { p, g, sn, Lg, st, n, F, X, B, arka, stogoZ } = C, w = 1.2, h = 2.1;   // 1,2 m – kai pro duris eina ≥ 51 žmogus
  const deti = (r, u) => { sn[r].angos.push({ u0: u - w / 2, u1: u + w / 2, v0: g, v1: g + h, rusis: 'durys' }); C.isejimai.push({ r, u, t: sn[r].t(u, 0, g) }); return true; };
  const tinka = (r, u) => laisva(sn[r], u, w, 9) && !(C.pr && C.pr.w.r === r && u + w > C.pr.u0 - 0.4 && u - w < C.pr.u1 + 0.4);
  if (!arka) for (const r of ['R', 'V']) {
    const k = Math.max(2, Math.ceil(Lg / EVAK_ZINGSNIS) + 1);
    for (let i = 0; i < k; i++) {
      const y = -Lg / 2 + 1.6 + (Lg - 3.2) * i / (k - 1); let ok = false;
      for (let d = 0; d < Math.max(st * 2, 10) && !ok; d += 0.25) for (const z of d ? [1, -1] : [1]) { const yy = y + z * d; if (Math.abs(yy) > Lg / 2 - 1) continue; const f = ((yy + Lg / 2) / st) % 1 * st; if (f < 0.95 || f > st - 0.95) continue; const u = r === 'V' ? yy : -yy; if (tinka(r, u)) { ok = deti(r, u); break; } }
    }
  } else { // arkos šonuose – durys su stogeliu (portalu) ten, kur arka jau ≥ 2,6 m
    C.portalai = []; const k = Math.max(0, Math.ceil(Lg / EVAK_ZINGSNIS) - 1);
    let xp = X; while (xp > 0 && stogoZ(xp) < 2.9) xp -= 0.1;
    for (let i = 1; i <= k; i++) for (const z of [-1, 1]) { const i0 = Math.min(n - 1, Math.max(0, Math.round(n * i / (k + 1) - 0.5))), y = -Lg / 2 + (i0 + 0.5) * st; C.portalai.push({ x: z * X, xv: z * xp, y, z }); C.isejimai.push({ r: z > 0 ? 'R' : 'V', portalas: true, u: y, t: [z * (X + 0.4), y, g] }); }
  }
  // galinės sienos: tolygiai kas ≤ 36 m, prie vartų pasislenkama
  let xr = X - 1.6; if (arka) while (xr > 1 && stogoZ(xr + 0.6) < 2.9) xr -= 0.1;
  const kg = B < 20 && !arka ? 1 : Math.max(2, Math.ceil(B / EVAK_ZINGSNIS) + (B > 60 ? 1 : 0));
  for (const r of ['P', 'S']) for (let i = 0; i < kg; i++) {
    const x0 = kg === 1 ? -xr * 0.75 : -xr + 2 * xr * i / (kg - 1); let ok = false;
    for (let d = 0; d < Math.max(8, B / kg) && !ok; d += 0.25) for (const z of d ? [1, -1] : [1]) {
      const x = x0 + z * d; if (Math.abs(x) > xr || F.xs.some((q) => Math.abs(q - x) < 1)) continue;
      const u = r === 'P' ? x : -x; if (tinka(r, u)) { ok = deti(r, u); break; }
    }
  }
}

/* ───────────── Ryšiai, spyriai, galinių sienų statramsčiai ───────────── */
function rysiaiIrFachverkas(C, id0) {
  const { S, p, F, g, X, Y, ys, st, rys, sn, hp, arka, stogoZ, hc, dz } = C, r24 = 'D24', cink = 'plienas-cinkuotas';
  const kartR = rys.map((i) => [0, ys[i] - ys[rys[0]], 0]), a0 = ys[rys[0]], b0 = a0 + st;
  // stogo plokštumos X ryšiai
  const a = F.asis, taskai = []; const viso = a[a.length - 1][0] - a[0][0], k = Math.max(2, 2 * Math.round(viso / 2 / Math.max(5, st)));
  const luz = new Set(a.map((q) => q[0])), zr = (x) => (arka ? stogoArka(F, x, dz) - dz : aukstisTies(a, x)) - 0.05;
  const xsR = []; if (arka) { for (let j = 0; j <= k; j++) { const fi = -F.arka.fi0 + 2 * F.arka.fi0 * j / k; xsR.push(F.arka.R * Math.sin(fi)); } } else for (let nv = 0; nv < p.navos; nv++) { const kk = 2 * Math.max(1, Math.round(p.tarpatramis / 2 / Math.max(5, st))); for (let j = nv ? 1 : 0; j <= kk; j++) xsR.push(F.xs[nv] + p.tarpatramis * j / kk); }
  void luz; void taskai;
  const zt = (x) => arka ? g + Math.max(0.05, F.arka.zc + Math.sqrt(Math.max(0, F.arka.R ** 2 - x * x))) : g + zr(x);
  for (let j = 1; j < xsR.length; j++) {
    const x0 = xsR[j - 1], x1 = xsR[j];
    if (arka && F.arka.fi0 > Math.PI / 2) { /* sferinė dalis žemiau skersmens – praleidžiama */ }
    for (const [q, w] of [[a0, b0], [b0, a0]]) S.strypas('rysys', r24, [x0, q, zt(x0)], [x1, w, zt(x1)], { kartoti: kartR, medz: cink, prie: id0.virsus, meta: { dalis: 'stogo ryšys' } });
  }
  // išilginės spyrių eilės (karnizas, kraigas, santvarų apatinė juosta)
  const spyr = [];
  if (!arka) { for (const x of F.xs) spyr.push([x, g + F.karnizoZ - 0.1]); if (p.karkasas === 'santvarinis') for (let nv = 0; nv < p.navos; nv++) for (const f of p.tarpatramis > 45 ? [0.25, 0.5, 0.75] : [0.5]) { const x = F.xs[nv] + p.tarpatramis * f; spyr.push([x, g + F.zKolonos + (p.santvara === 'lygiagreti' ? (0.5 - Math.abs(f - 0.5)) * p.tarpatramis * p.nuolydis / 100 : 0)]); } }
  for (const [x, z] of spyr) S.strypas('rysys', 'CHS114x5', [x, -Y, z], [x, Y, z], { medz: 'plienas-dazytas', prie: id0.kolonos[0], meta: { dalis: 'išilginis spyris' } });
  // šoninių sienų X ryšiai
  if (!arka) for (const x of F.xs) {
    const krast = Math.abs(Math.abs(x) - X) < 0.01, zv = F.karnizoZ - 0.15, dal = zv > st * 1.4 ? 2 : 1, viet = krast ? rys : [];
    if (!viet.length) continue;
    const kk = viet.map((i) => [0, ys[i] - ys[viet[0]], 0]);
    for (let d = 0; d < dal; d++) { const z0 = g + 0.15 + (zv - 0.15) * d / dal, z1 = g + 0.15 + (zv - 0.15) * (d + 1) / dal; for (const [q, w] of [[a0, b0], [b0, a0]]) S.strypas('rysys', 'SHS80x4', [x, q, z0], [x, w, z1], { kartoti: kk, prie: id0.kolonos[0], meta: { dalis: 'sienos ryšys' } }); if (d) S.strypas('rysys', 'SHS100x5', [x, a0, z0], [x, b0, z0], { kartoti: kk, prie: id0.kolonos[0], meta: { dalis: 'sienos ryšio spyris' } }); }
  }
  // galinių sienų statramsčiai prieš rėmo plokštumą
  C.statramsciai = {}; const { bf, fach } = C, yF = Y + bf / 2 + 0.01 + hp / 2;
  for (const r of ['P', 'S']) {
    const w = sn[r], z = r === 'P' ? 1 : -1, ang = w.angos.filter((o) => o.rusis === 'vartai').map((o) => r === 'P' ? [o.u0, o.u1, o.v1] : [-o.u1, -o.u0, o.v1]), xs = [];
    for (let nv = 0; nv < p.navos; nv++) { const kk = Math.ceil(p.tarpatramis / 6.5); for (let j = nv ? 1 : 0; j <= kk; j++) xs.push(F.xs[nv] + p.tarpatramis * j / kk); }
    let v = xs.filter((x) => ang.every(([a1, b1]) => x < a1 - 0.9 || x > b1 + 0.9)); const zymos = [];
    for (const [a1, b1] of ang) for (const x of [a1 - 0.14, b1 + 0.14]) { v.push(x); zymos.push(x); }
    v = v.filter((x) => w.angos.every((o) => { const [u0, u1] = r === 'P' ? [o.u0, o.u1] : [-o.u1, -o.u0]; return o.rusis !== 'durys' || x < u0 - 0.12 || x > u1 + 0.12; }));
    if (arka) v = v.filter((x) => Math.abs(x) < X - 1 && stogoZ(x) > 1.5);
    v = [...new Set(v.map((x) => apv(x)))].sort((x, y) => x - y); C.statramsciai[r] = v;
    (C.statrVietos ||= []).push(...v.map((x) => [x, z * yF]));
    for (const x of v) S.strypas('kolona', fach.profilis, [x, z * yF, g], [x, z * yF, g + stogoZ(x) - 0.12], { kampas: 90, prie: 'zeme', meta: { dalis: 'galinės sienos statramstis', eta: fach.eta } });
    for (const [a1, b1, zv] of ang) if (b1 - a1 > 1) {        // sąrama virš vartų
      const plati = b1 - a1 > 12;
      if (!plati) S.strypas('sija', 'HEA200', [a1 - 0.24, z * yF, zv + 0.1], [b1 + 0.24, z * yF, zv + 0.1], { prie: 'zeme', meta: { dalis: 'vartų sąrama' } });
      else {                                                  // didelė anga: horizontali vėjo santvara prie galinio rėmo
        const yy = z * yF, yv = z * (Y - Math.min(st * 0.5, 3)), kk = 2 * Math.ceil((b1 - a1) / 8), zz = zv + 0.12;
        S.strypas('sija', 'HEA200', [a1 - 0.24, yy, zz], [b1 + 0.24, yy, zz], { prie: 'zeme', meta: { dalis: 'vartų viršaus vėjo santvara' } });
        S.strypas('sija', 'SHS150x8', [a1 - 0.24, yv, zz], [b1 + 0.24, yv, zz], { prie: 'zeme', meta: { dalis: 'vartų viršaus vėjo santvara' } });
        for (let j = 0; j < kk; j++) { const x0 = a1 + (b1 - a1) * j / kk, x1 = a1 + (b1 - a1) * (j + 1) / kk; S.strypas('rysys', 'SHS100x5', [x0, j % 2 ? yv : yy, zz], [x1, j % 2 ? yy : yv, zz], { prie: 'zeme', meta: { dalis: 'vartų viršaus vėjo santvara' } }); }
        const pak = Array.from({ length: Math.max(1, Math.round((b1 - a1) / 8)) }, (_, j, m2 = Math.max(1, Math.round((b1 - a1) / 8))) => a1 + (b1 - a1) * (j + 0.5) / m2);
        for (const x of pak) { S.strypas('kolona', 'HEA160', [x, yy, zz], [x, yy, g + stogoZ(x) - 0.12], { kampas: 90, prie: id0.virsus, meta: { dalis: 'pakabinamas statramstis virš vartų' } }); }
      }
    }
  }
  // šoninių sienų rygeliai (kai plokštės vertikalios, skarda arba žingsnis > 6 m)
  if (!arka) for (const r of ['R', 'V']) {
    const w = sn[r], zmx = F.karnizoZ + (r === 'R' && p.stogas === 'vienslaitis' ? F.virsusMax - F.karnizoZ : 0), eil = [];
    for (let z = 1.2; z < zmx - 0.4; z += 2.2) eil.push(z);
    for (const z of eil) for (const [u0, u1] of ruozai(w, g + z)) if (u1 - u0 > 0.5) S.strypas('sija', 'SHS100x5', w.t(u0, -0.06, g + z), w.t(u1, -0.06, g + z), { medz: cink, prie: id0.kolonos[0], meta: { dalis: 'sienos rygelis' } });
  }
  void hc;
}
/** Sienos ruožai aukštyje z, neperkirsti angų. */
function ruozai(w, z) { let r = [[-w.ilgis / 2, w.ilgis / 2]]; for (const a of w.angos) if (z > a.v0 - 0.05 && z < a.v1 + 0.05) r = r.flatMap(([p, q]) => a.u1 <= p || a.u0 >= q ? [[p, q]] : [[p, a.u0 - 0.02], [a.u1 + 0.02, q]].filter(([x, y]) => y > x)); return r; }

/* ───────────── Sienos, stogas, langai ───────────── */
export const SIENU_MEDZ = { balta: 'plokste-balta', sviesi: 'plokste-sviesiai-pilka', antracitas: 'plokste-antracitas', melyna: 'plokste-melyna', zalia: 'plokste-zalia', raudona: 'plokste-raudona' };
function sienos(C) {
  const { S, p, g, sn, ts, stogoZ, F, X, dX, arka } = C, medz = SIENU_MEDZ[p.spalva], tipas = p.siena === 'skarda' ? 'banguota' : p.kryptis;
  const parapetas = 0;
  for (const w of Object.values(sn)) {
    if (arka && (w.r === 'R' || w.r === 'V')) continue;
    const gal = w.r === 'P' || w.r === 'S', l = w.ilgis / 2 + (gal ? ts : 0); let virs;
    if (gal) {
      const xs = new Set([-l, l, ...F.asis.map((q) => q[0])]); if (arka || (p.karkasas === 'santvarinis' && p.santvara === 'lenkta')) for (let i = 1; i < 48; i++) xs.add(-l + 2 * l * i / 48);
      virs = [...xs].filter((x) => x >= -l - 1e-6 && x <= l + 1e-6).sort((a, b) => a - b).map((x) => [w.r === 'P' ? x : -x, g + Math.max(0.02, stogoZ(x)) + parapetas]); if (w.r === 'S') virs.reverse();
      if (arka) virs = virs.filter(([u]) => Math.abs(u) <= X + 0.6);
    } else { const z = g + stogoZ(w.r === 'R' ? X + dX : -X - dX); virs = [[-l, z], [l, z]]; }
    virs = virs.map(([u, z]) => [apv(u), apv(z)]);
    const v0 = g - 0.02, kont = [[virs[0][0], v0], [virs[virs.length - 1][0], v0], ...virs.reverse()], skyles = w.angos.map((a) => staciakampis(a.u0, Math.max(v0, a.v0), a.u1, a.v1));
    w.langai = C.p.langai; w.virsus = virs;
    w.skyles = skyles; w.kontura = kont; w.v0 = v0;
  }
  void medz; void tipas;
}
/** Langų juostos įrašomos į angas, tada siena išleidžiama kaip viena plokštuma su skylėmis. */
function langaiSienose(C) {
  const { S, p, g, sn, ts, F, arka, st, Lg, ys, sildomas } = C, medz = SIENU_MEDZ[p.spalva], tipas = p.siena === 'skarda' ? 'banguota' : p.kryptis;
  if (!arka && p.langai !== 'nera') for (const r of ['R', 'V']) {
    const w = sn[r], H = Math.min(...w.virsus.map((q) => q[1])) - g, poli = p.langai === 'polikarbonatas', h = poli ? Math.min(3, Math.max(1.2, H * 0.28)) : 1.2, z1 = g + H - 0.7, z0 = z1 - h;
    const kl = w.angos.every((a) => a.v1 < z0 - 0.15) && z0 > g + 2.4; if (!kl) continue;
    const u0 = -Lg / 2 + 0.6, u1 = Lg / 2 - 0.6, dal = C.pr && C.pr.w === w && g + C.pr.H > z0 - 0.1 ? [[u0, C.pr.u0 - 0.3], [C.pr.u1 + 0.3, u1]] : [[u0, u1]];
    for (const [a, b] of dal) if (b - a > 2) {
      w.skyles.push(staciakampis(a, z0, b, z1)); const c = (a + b) / 2;
      S.deze('langas', 'iranga', w.t(c, ts / 2, z0), [b - a, poli ? 0.06 : 0.09, h], { kampas: w.kampas, modelis: poli ? 'polikarbonato-siena' : 'langu-juosta', medz: poli ? 'polikarbonatas' : 'stiklas-hangaro', prie: 'siena-' + r, meta: { vaizdui: { modulis: poli ? 1 : Math.max(1.2, st / Math.round(st / 1.5)) }, plotas: apv((b - a) * h, 1) } });
      C.langoPlotas = (C.langoPlotas || 0) + (b - a) * h;
    }
  }
  for (const w of Object.values(sn)) {
    if (!w.kontura) continue;
    const us = w.kontura.map((q) => q[0]), vs = w.kontura.map((q) => q[1]), u0 = Math.min(...us), u1 = Math.max(...us), v1 = Math.max(...vs), c = (u0 + u1) / 2;
    const neto = plotas(w.kontura) - w.skyles.reduce((q, k) => q + plotas(k), 0); C.sienuPlotas = (C.sienuPlotas || 0) + neto;
    S.deti('siena', 'iranga', { id: 'siena-' + w.r, pos: w.t(c, ts / 2, w.v0), dydis: [u1 - u0, ts, v1 - w.v0], kampas: w.kampas, modelis: 'siena-plokste', medz, prie: 'zeme',
      meta: { plotas: apv(neto, 1), kiekis: { kodas: 'FAS-DAU', kiekis: apv(neto, 1), vnt: 'm2' }, storis: ts, plokste: p.siena, vaizdui: { tipas, modulis: 1, kontura: w.kontura.map(([u, v]) => [apv(u - c), apv(v - w.v0)]), skyles: w.skyles.map((k) => k.map(([u, v]) => [apv(u - c), apv(v - w.v0)])) } } });
    // cokolis iki žemės
    for (const [a, b] of ruozai({ ilgis: u1 - u0, angos: [] }, 0)) S.deze('siena', 'iranga', w.t(c + (a + b) / 2, ts / 2 - 0.01, -0.3), [b - a, ts + 0.06, g + 0.3 - 0.02], { kampas: w.kampas, medz: 'betonas', prie: 'zeme', meta: { dalis: 'cokolis' } });
  }
  void ys; void sildomas; void F;
}
function stogas(C) {
  const { S, p, F, g, X, Y, dX, dG, ts, tst, stogoZ, arka, dz, st, ys, n, rys } = C, y1 = Y + dG + ts + 0.12, medz = p.siena === 'skarda' ? 'skarda-profiliuota' : 'stogo-plokste';
  // skerspjūvio linija (stogo plokštės apačia): x, z
  let lin;
  if (arka) { const R = F.arka.R + F.arka.h / 2 + dz, k = 48; lin = []; let f1 = Math.acos(Math.max(-1, Math.min(1, (0.0 - F.arka.zc) / R))); for (let i = 0; i <= k; i++) { const f = -f1 + 2 * f1 * i / k; lin.push([R * Math.sin(f), Math.max(0, F.arka.zc + R * Math.cos(f))]); } } else {
    const xe = X + dX + ts + 0.18, xs = [-xe, ...F.asis.map((q) => q[0]).slice(1, -1), xe]; lin = xs.map((x) => [x, stogoZ(x)]);
    if (p.navos > 1) lin = lin.map(([x, z]) => [x, z]);
  }
  const L = lin.slice(1).map((q, i) => Math.hypot(q[0] - lin[i][0], q[1] - lin[i][1])), viso = L.reduce((a, b) => a + b, 0), plyta = viso * 2 * y1;
  const zm = Math.min(...lin.map((q) => q[1])), zM = Math.max(...lin.map((q) => q[1])), xM = Math.max(...lin.map((q) => q[0]));
  const vd = (juostos, plokste, st0) => ({ asis: lin.map(([x, z]) => [apv(x), apv(z - zm)]), y0: apv(-y1), y1: apv(y1), storis: st0, plokste, juostos });
  // stoglangiai kaip išpjovos [y0,y1,s0,s1] – s išilgai skerspjūvio linijos
  const isp = [], kup = [];
  const slaitai = []; if (arka || F.asis.length > 2 * p.navos + 1) { let a = 0; for (let nv = 0; nv < (arka ? 1 : p.navos); nv++) { const x1 = arka ? xM : F.xs[nv + 1]; let sL = 0, i = 0, s0 = -1, s1 = 0; for (; i < L.length; i++) { if (lin[i][0] >= (arka ? -xM : F.xs[nv]) - 0.6 && s0 < 0) s0 = sL; sL += L[i]; if (lin[i + 1][0] <= x1 + 0.6) s1 = sL; } slaitai.push([s0, s1, true]); a = s1; } void a; } else { let sL = 0; L.forEach((l) => { slaitai.push([sL, sL + l, false]); sL += l; }); }
  if (p.stoglangiai === 'juostos') for (let i = 0; i < n; i++) { if (rys.includes(i) || i % 2 === (rys[0] % 2)) continue; const yc = (ys[i] + ys[i + 1]) / 2; for (const [s0, s1, lk] of slaitai) { const l = s1 - s0, a = s0 + l * (lk ? 0.22 : 0.16), b = s1 - l * (lk ? 0.22 : 0.16); isp.push([yc - 0.75, yc + 0.75, a, b]); } }
  const ties = (s) => { let i = 0; while (i < L.length - 1 && s > L[i]) { s -= L[i]; i++; } const t = s / L[i], a = lin[i], b = lin[i + 1]; return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, f: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI }; };
  if (p.stoglangiai === 'kupolai') { const reikia = Math.max(2, Math.round(2 * X * p.ilgis * 0.03 / 2.25)), eiliu = slaitai.map(([a, b]) => Math.max(1, Math.round((b - a) / 9))), viso1 = eiliu.reduce((a, b) => a + b, 0), kasY = Math.max(1, Math.round(n * viso1 / reikia)); slaitai.forEach(([a, b], j) => { for (let e = 0; e < eiliu[j]; e++) { const s = a + (b - a) * (e + 0.5) / eiliu[j]; const t = ties(s), tk = []; for (let i = 0; i < n; i += kasY) { const yc = (ys[i] + ys[i + 1]) / 2; isp.push([yc - 0.75, yc + 0.75, s - 0.75, s + 0.75]); tk.push([t.x, yc, g + t.z + tst * 0.9]); } kup.push([t, tk]); } }); }
  if (p.stoglangiai === 'kraigas') { const y = Y - st * 0.6; if (arka) isp.push([-y, y, viso / 2 - 1.5, viso / 2 + 1.5]); else for (let nv = 0; nv < p.navos; nv++) { const xk = p.stogas === 'vienslaitis' ? F.xs[nv] + p.tarpatramis * 0.5 : F.xs[nv] + p.tarpatramis / 2; let s = 0, i = 0; while (i < L.length && lin[i + 1][0] < xk - 1e-6) s += L[i++]; s += (xk - lin[i][0]) / Math.max(1e-6, lin[i + 1][0] - lin[i][0]) * L[i]; isp.push([-y, y, s - 1.2, s + 1.2]); } }
  const isp1 = isp.map((q) => q.map((v) => apv(v)));
  S.deti('stogas', 'iranga', { id: 'stogas-1', pos: [0, 0, g + zm], dydis: [2 * xM, 2 * y1, zM - zm + tst], modelis: 'stogo-danga', medz, prie: 'zeme', meta: { plotas: apv(plyta - isp.reduce((a, q) => a + (q[1] - q[0]) * (q[3] - q[2]), 0), 1), kiekis: { kodas: 'STO-DAU', kiekis: apv(plyta - isp.reduce((a, q) => a + (q[1] - q[0]) * (q[3] - q[2]), 0), 1), vnt: 'm2' }, storis: tst, vaizdui: { ...vd(isp1, p.siena === 'skarda' ? 'banguota' : 'plokste', tst) } } });
  C.stogoPlotas = apv(plyta, 1); C.stoglangiuPlotas = isp.reduce((a, q) => a + (q[1] - q[0]) * (q[3] - q[2]), 0);
  if (isp.length && p.stoglangiai !== 'kupolai') S.deti('stogas', 'iranga', { id: 'stoglangis-1', pos: [0, 0, g + zm], dydis: [2 * xM, 2 * y1, zM - zm + tst + 0.1], modelis: 'stogo-sviesa', medz: 'polikarbonatas', prie: 'stogas-1', meta: { plotas: apv(C.stoglangiuPlotas, 1), kiekis: { kodas: 'FAS-LAN', kiekis: apv(C.stoglangiuPlotas, 1), vnt: 'm2' }, dalis: 'stoglangiai', vaizdui: { ...vd(isp1, 'sviesa', tst), kraigas: p.stoglangiai === 'kraigas' } } });
  for (const [t, tk] of kup) S.deze('stogas', 'iranga', tk[0], [1.7, 1.7, 0.6], { modelis: 'stoglangio-kupolas', medz: 'polikarbonatas', kartoti: kartok(tk), prie: 'stogas-1', meta: { dalis: 'stoglangis su dūmų šalinimo pavara', kiekis: { kodas: 'FAS-LAN', kiekis: apv(tk.length * 1.7 * 1.7, 1), vnt: 'm2' }, vaizdui: { posvyris: apv(t.f, 1) } } });
  // latakai ir lietvamzdžiai
  if (!arka) for (const z of p.stogas === 'vienslaitis' ? [-1] : [-1, 1]) {
    const x = z * (X + dX + ts + 0.26), zz = g + stogoZ(X + dX + ts + 0.18) - 0.06; const zl = z < 0 ? g + stogoZ(-X - dX - ts - 0.18) - 0.06 : zz;
    S.deti('vamzdis', 'iranga', { kelias: [[x, -y1, zl], [x, y1, zl]], dydis: [0.18, 0.12], medz: 'skarda-pilka', prie: 'stogas-1', meta: { dalis: 'latakas' } });
    const w = C.sn[z > 0 ? 'R' : 'V'], tk = []; for (let i = 0; i <= n; i += 3) { const y = Math.max(-Y + 0.3, Math.min(Y - 0.3, ys[i])), u = z > 0 ? -y : y; if (w.angos.every((a) => u < a.u0 - 0.5 || u > a.u1 + 0.5) && !(C.pr && C.pr.w === w && u > C.pr.u0 - 0.2 && u < C.pr.u1 + 0.2)) tk.push([z * (X + dX + ts + 0.08), y, 0]); }
    if (tk.length) S.deti('vamzdis', 'iranga', { profilis: 'CHS110x3', kelias: [[tk[0][0], tk[0][1], 0.1], [tk[0][0], tk[0][1], zl]], kartoti: kartok(tk), medz: 'skarda-pilka', prie: 'siena-' + w.r, meta: { dalis: 'lietvamzdis' } });
  }
}
/* ───────────── Kranai ───────────── */
function kranai(C) {
  const { S, p, F, g, ys, st, Y, hc, kr } = C, L = p.tarpatramis, e = hc / 2 + 0.32, Q = kr.keliamoji;
  const R = 1.2 * (kranoMase(Q, L) / 2 + Q * 0.9) * 9.81 / 2, sj = parinkSija(EILES.pokranine, st, 4, 1, { sutelkta: 1.35 * R * 1.5, riba: 600, Lz: st / 2 }), pr = profilis(sj.profilis), zs = g + kr.zBegio - 0.07;
  C.pokranine = sj; C.kranai = [];
  for (let nv = 0; nv < p.navos; nv++) {
    const x0 = F.xs[nv] + e, x1 = F.xs[nv + 1] - e, sp = x1 - x0;
    for (const [x, z] of [[x0, 1], [x1, -1]]) {
      S.strypas('sija', sj.profilis, [x, -Y, zs - pr.h / 2], [x, Y, zs - pr.h / 2], { prie: 'kolona-1', meta: { dalis: 'pokraninė sija', eta: sj.eta } });
      S.deze('sija', 'iranga', [x, 0, zs], [0.07, 2 * Y, 0.07], { medz: 'plienas-begis', prie: 'kolona-1', meta: { dalis: 'krano bėgis' } });
      S.deze('mazgas', 'konstrukcija', [x - z * 0.1, ys[0], zs - pr.h - 0.34], [0.72, 0.26, 0.34], { kartoti: ys.map((y) => [0, y - ys[0], 0]), modelis: 'krano-konsole', kampas: z > 0 ? 0 : 180, prie: 'kolona-1', meta: { dalis: 'Pokraninės sijos konsolė' } });
    }
    const y = Y * (nv % 2 ? 0.35 : -0.3), hg = Math.max(0.7, sp / 18), kabl = kr.zBegio - 2.2; C.kranai.push({ nava: nv, L: sp, y, zBegio: kr.zBegio, kablys: kr.zBegio - 0.6 });
    S.deze('kranas', 'iranga', [(x0 + x1) / 2, y, g + kr.zBegio], [sp, 3.6, Math.min(kranoTarpas(Q) - 0.15, hg + 0.35)], { modelis: 'tiltinis-kranas', medz: 'dazai-geltoni', kabo: true, prie: 'kolona-1', meta: { keliamoji: Q, pav: `Tiltinis kranas ${Q} t`, mase: apv(kranoMase(Q, L), 1), vaizdui: { Q, hg: apv(Math.min(hg, kranoTarpas(Q) - 0.3)), kablys: apv(Math.min(kabl, 4)), vezimelis: nv % 2 ? 0.3 : -0.18 } } });
  }
}
/* ───────────── Pamatai ir grindys ───────────── */
function pamataiGrindys(C) {
  const { S, p, F, g, X, Y, ys, dX, dG, ts, arka } = C, sg = p.gruntas;    // kPa, grunto atsparumas – prielaida, tikslina geologija
  C.pamatai = [];
  F.xs.forEach((x) => {
    const r = F.reakcijos.find((q) => Math.abs(q.x - x) < 0.05) || { Fz: 100, Fx: 0, kelia: 0, eksploat: 100 }, stab = r.kelia / 0.9 / 25 / 0.6;
    const a = Math.max(p.aukstis > 0.7 * p.tarpatramis * p.navos ? 1.7 : 1, Math.ceil(Math.max(Math.sqrt(Math.max(r.eksploat, r.Fz) / (sg - 25)), Math.sqrt(stab)) * 10) / 10), b = apv(a * (arka || p.karkasas === 'reminis' ? 1.3 : 1), 1);
    C.pamatai.push({ x, a, b, N: Math.round(r.Fz), H: Math.round(r.Fx) });
    const kart = { kartoti: ys.map((y) => [0, y - ys[0], 0]), medz: 'gelzbetonis-C30', prie: 'zeme' };
    S.deze('pamatas', 'konstrukcija', [x, ys[0], -1.6], [b, a, 0.6], { ...kart, meta: { dalis: 'padas', N: Math.round(r.Fz) } });
    S.deze('pamatas', 'konstrukcija', [x, ys[0], -1.0], [0.8, 0.6, 1.0 + g - 0.01], { ...kart, meta: { dalis: 'pamato kolona' } });
  });
  // galinių sienų statramsčių padai (kur jų nedengia rėmo padas)
  const pd = (C.statrVietos || []).filter(([x, y]) => !C.pamatai.some((q) => Math.abs(q.x - x) < q.b / 2 + 0.6 && Math.min(Math.abs(ys[0] - y), Math.abs(ys[ys.length - 1] - y)) < q.a / 2 + 0.6));
  if (pd.length) for (const [d, z0, h, dalis] of [[1.2, -1.5, 0.5, 'statramsčio padas'], [0.6, -1.0, 1.0 + g - 0.01, 'statramsčio pamato kolona']]) S.deze('pamatas', 'konstrukcija', [pd[0][0], pd[0][1], z0], [d, d, h], { kartoti: kartok(pd), medz: 'gelzbetonis-C30', prie: 'zeme', meta: { dalis } });
  for (const w of Object.values(C.sn)) { const l = w.ilgis + (w.r === 'P' || w.r === 'S' ? 2 * ts : 0); S.deze('pamatas', 'konstrukcija', w.t(0, ts / 2, -1.2), [l, 0.3, 0.9], { kampas: w.kampas, medz: 'gelzbetonis-C30', prie: 'zeme', meta: { dalis: 'rostverkas' } }); }
  const kx = arka ? X : X + dX, k = staciakampis(-kx, -Y - dG, kx, Y + dG);
  S.deti('perdanga', 'konstrukcija', { id: 'grindys-1', kontura: k, storis: 0.2, pos: [0, 0, g - 0.2], medz: 'grindys-betonas', prie: 'zeme', meta: { dalis: 'pramoninės grindys C30/37, 200 mm', grindys: true, plotas: apv(plotas(k), 1), kiekis: { kodas: 'BET-GRI', kiekis: apv(plotas(k) * 0.2, 1), vnt: 'm3' } } });
  if (g > 0.5) S.deti('uzpilas', 'konstrukcija', { kontura: k, storis: g - 0.2, pos: [0, 0, 0], medz: 'gruntas', prie: 'zeme', meta: { dalis: 'sutankintas pagrindas po grindimis', kiekis: { kodas: 'ZEM-UZP', kiekis: apv(plotas(k) * (g - 0.2), 1), vnt: 'm3' } } });
}
/* ───────────── Vartai, durys, dokai ir aikštė ───────────── */
function lauke(C) {
  const { S, p, g, sn, ts, Y, X, dX, dG, Lg, arka } = C;
  C.priekis = 0;
  C.vartai.forEach((v, i) => {
    const w = sn[v.r], lek = p.vartai === 'lektuvu', zemi = !lek && !(p.paskirtis === 'servisas'), atid = lek ? 0.62 : zemi && maisa(i, 3) < 0.5 ? 0 : maisa(i, 4) < 0.5 ? 1 : 0.35;
    const o = { kampas: w.kampas, prie: 'siena-' + v.r };
    if (p.vartai === 'sekciniai') S.deze('vartai', 'iranga', w.t(v.u, 0.02, g), [v.w, 0.1, v.h], { ...o, modelis: 'sekciniai-vartai', medz: 'vartai-pilka', meta: { pav: 'Sekciniai vartai', vaizdui: { atidaryta: atid } } });
    else if (p.vartai === 'slankus') S.deze('vartai', 'iranga', w.t(v.u, ts + 0.1, g), [v.w, 0.14, v.h], { ...o, modelis: 'slankus-vartai', medz: SIENU_MEDZ[p.spalva], meta: { pav: 'Slankūs vartai', vaizdui: { atidaryta: atid ? 0.55 : 0 } } });
    else S.deze('vartai', 'iranga', w.t(v.u, ts / 2, g), [v.w, 0.9, v.h], { ...o, modelis: 'lektuvu-vartai', medz: SIENU_MEDZ[p.spalva], meta: { pav: 'Daugialapiai angaro vartai', lapai: lektuvuLapai(v.w), vaizdui: { lapai: lektuvuLapai(v.w), atidaryta: atid } } });
    // rampa iš kiemo lygio
    const Lr = Math.max(0.6, tiesiosIlgis(g, g > 0.5 ? 10 : 8)), a = w.t(v.u, ts + 0.02, g), b = w.t(v.u, ts + Lr, 0.02);
    S.deti('rampa', 'aplinka', { kelias: [a, b], dydis: [v.w + 0.6, 0.18], medz: 'betonas', prie: 'zeme', meta: { dalis: 'įvažiavimo rampa', nuolydis: apv(g / Lr * 100, 1) } });
    if (g > 0.5) for (const z of [-1, 1]) { const u = v.u + z * (v.w / 2 + 0.4); S.deze('siena', 'aplinka', w.t(u, ts + Lr / 2, -0.3), [0.18, Lr, 0.3 + g * 0.45], { kampas: w.kampas, medz: 'betonas', prie: 'zeme', meta: { dalis: 'rampos atraminė sienelė' } }); }
    if (v.r === 'P') C.priekis = Math.max(C.priekis, Lr + (lek ? 45 : 14));
    for (const z of [-1, 1]) if (!lek) S.deze('iranga', 'aplinka', w.t(v.u + z * (v.w / 2 + 0.55), ts + 0.45, 0), [0.22, 0.22, g + 1.05], { modelis: 'stulpelis', medz: 'dazai-geltoni', prie: 'zeme', meta: { dalis: 'apsauginis stulpelis' } });
  });
  // evakuacinės durys su aikštele
  for (const d of C.isejimai) {
    if (d.portalas) continue; const w = sn[d.r], laipt = g > 0.4;
    S.deze('durys', 'iranga', w.t(d.u, ts / 2, g), [1.2, 0.12, 2.1], { kampas: w.kampas, modelis: 'evakuacines-durys', medz: 'durys-pilka', prie: 'siena-' + d.r, meta: { pav: 'Evakuacinės durys 1,2 × 2,1 m', evakuacine: true } });
    if (laipt) S.deze('laiptai', 'aplinka', w.t(d.u + 1.1, ts + 0.75, 0), [3.7, 1.4, g], { kampas: w.kampas, modelis: 'lauko-laiptai', medz: 'plienas-cinkuotas', prie: 'zeme', meta: { vaizdui: { g } } });
    else S.deze('danga', 'aplinka', w.t(d.u, ts + 0.6, 0), [1.6, 1.2, g - 0.02], { kampas: w.kampas, medz: 'betonas', prie: 'zeme' });
  }
  for (const q of C.portalai || []) S.deze('durys', 'iranga', [(q.x + q.z * 0.5 + q.xv) / 2, q.y, g], [Math.abs(q.x + q.z * 0.5 - q.xv), 1.7, 2.5], { modelis: 'arkos-portalas', medz: SIENU_MEDZ[p.spalva], kampas: q.z > 0 ? 0 : 180, prie: 'zeme', meta: { pav: 'Evakuacinis išėjimas arkos šone', evakuacine: true } });
  // prožektoriai ant fasado virš vartų, dokų ir durų
  for (const r of ['P', 'S', 'R', 'V']) {
    const w = C.sn[r], vv = [...(w.virsus || [[0, C.g + p.aukstis]])].sort((q, e) => q[0] - e[0]), virs = (u) => { for (let i = 1; i < vv.length; i++) if (u <= vv[i][0]) { const [x0, y0] = vv[i - 1], [x1, y1] = vv[i]; return y0 + (y1 - y0) * (x1 > x0 ? (u - x0) / (x1 - x0) : 0); } return vv[vv.length - 1][1]; }, H = Math.min(...vv.map((q) => q[1])), Hu = (u) => (C.arka ? Math.min(virs(u - 0.6), virs(u + 0.6)) : H), t = []; for (const a of w.angos) { const c = (a.u0 + a.u1) / 2, z = Math.min(Hu(c) - 0.5, Math.max(a.v1 + 1.2, a.rusis === 'durys' ? 0 : g + 5)), k = a.rusis === 'vartai' ? Math.max(1, Math.round((a.u1 - a.u0) / 8)) : 1; if (z < a.v1 + 0.3) continue; for (let i = 0; i < k; i++) { const u = k > 1 ? a.u0 + (a.u1 - a.u0) * (i + 0.5) / k : c; if (t.every((q) => Math.abs(q[0] - u) > 6)) t.push([u, z]); } }
    // apšvietimas ir ten, kur angų nėra (kas ~12 m): kitaip tamsus fasadas vakare išnyksta
    if (w.kontura && w.virsus) { const us = w.kontura.map((q) => q[0]), a = Math.min(...us), b = Math.max(...us), n = Math.max(1, Math.round((b - a) / 12));
      for (let i = 0; i < n; i++) { const u = a + (b - a) * (i + 0.5) / n; let z = Math.min(Hu(u) - 0.5, g + 5); if (C.pr && C.pr.w === w && u > C.pr.u0 - 1 && u < C.pr.u1 + 1) continue; for (const k of w.skyles) { const ku = k.map((q) => q[0]), kz = k.map((q) => q[1]); if (u > Math.min(...ku) - 0.4 && u < Math.max(...ku) + 0.4 && z > Math.min(...kz) - 0.4 && z < Math.max(...kz) + 0.4) z = Math.min(...kz) - 0.4; } if (z < g + 2.4 || virs(u) < z + 0.4 || t.some((q) => Math.abs(q[0] - u) < 6)) continue; t.push([u, z]); } }
    const kr = w.kontura ? [Math.min(...w.kontura.map((q) => q[0])), Math.max(...w.kontura.map((q) => q[0]))] : [-99, 99], gr = {}; for (const [u, z] of t) { const pl = [u - kr[0], kr[1] - u].map((q) => Math.max(0.3, Math.min(4.5, Math.floor(q * 2) / 2))); (gr[z.toFixed(2) + pl] ||= Object.assign([], { pl })).push(w.t(u, ts + 0.02, z)); } for (const v of Object.values(gr)) S.deze('sviestuvas', 'iranga', v[0], [0.5, 0.5, 0.35], { kampas: w.kampas, kartoti: kartok(v), modelis: 'fasado-prozektorius', medz: 'sviestuvas-led', prie: 'siena-' + r, meta: { pav: 'Fasado prožektorius', vaizdui: { h: apv(v[0][2], 2), pl: v.pl } } });
  }
  // dokai
  const x0 = -(X + dX + ts);
  if (C.dokai.length) {
    const tk = C.dokai.map((d) => [x0, d.y, 0]);
    S.deze('vartai', 'iranga', [x0 + ts / 2, tk[0][1], g], [2.8, ts + 0.02, 3.0], { kampas: 90, kartoti: kartok(tk), modelis: 'doko-vartai', medz: 'vartai-pilka', prie: 'siena-V', meta: { pav: 'Doko sekciniai vartai 2,8 × 3,0 m' } });
    S.deze('iranga', 'konstrukcija', [x0 - 0.3, tk[0][1], 0], [3.5, 0.6, g + 3.6], { kampas: 90, kartoti: kartok(tk), modelis: 'doko-antvartis', medz: 'guma-juoda', prie: 'siena-V', meta: { pav: 'Doko krovos rampa: sandariklis, buferiai ir išlyginimo tiltelis', vaizdui: { g } } });
    const fr = MASINOS.vilkikas.d, tr = C.dokai.filter((_, i) => maisa(i, 11) < 0.62);
    if (tr.length) { for (const [sp, d] of [['balta', 0], ['pilka', 1], ['melyna', 2]]) { const t = tr.filter((_, i) => i % 3 === d).map((q) => [x0 - 0.65 - fr[0] / 2, q.y, 0.03]); if (t.length) S.deze('automobilis', 'aplinka', t[0], fr, { kampas: 180, kartoti: kartok(t), modelis: 'vilkikas', medz: 'auto-' + sp, prie: 'zeme', meta: { pav: MASINOS.vilkikas.pav, vaizdui: { spalva: sp } } }); } }
    const yA = -Y - dG - 6, yB = Y + dG + 6, xa = x0 - p.aikstele;
    S.deti('danga', 'aplinka', { kontura: staciakampis(xa, yA, x0 - 0.02, yB), storis: 0.05, pos: [0, 0, -0.03], medz: 'asfaltas', prie: 'zeme', meta: { dalis: 'sunkvežimių aikštė', plotas: apv(p.aikstele * (yB - yA), 0) } });
    const ln = C.dokai.flatMap((d) => [-1.75, 1.75].map((q) => [x0 - 9, d.y + q, 0.021])); S.deze('zenklas', 'aplinka', ln[0], [17.5, 0.12, 0.004], { kartoti: kartok(ln), medz: 'dazai-kelio', prie: 'zeme', meta: { dalis: 'doko juostos' } });
    S.deze('zenklas', 'aplinka', [x0 - 19, 0, 0.021], [0.12, Lg * 0.9, 0.004], { medz: 'dazai-geltoni', prie: 'zeme' });
    C.aikstele = { x0: xa, x1: x0, y0: yA, y1: yB }; C.ivaziavimai.push([xa + 6, yB]);
  }
  // privažiavimas prie vartų
  if (C.vartai.some((v) => v.r === 'P')) { const sk = p.vartai === 'lektuvu', yv = Y + dG + ts; S.deti('danga', 'aplinka', { kontura: staciakampis(-X - (arka ? 2 : 0) - dX, yv + 0.02, X + dX + ts, yv + C.priekis), storis: 0.05, pos: [0, 0, -0.03], medz: sk ? 'betonas' : 'asfaltas', prie: 'zeme', meta: { dalis: sk ? 'peronas' : 'privažiavimas' } }); C.ivaziavimai.push([0, yv + C.priekis]); }
  if (C.vartai.some((v) => v.r === 'S')) { const yv = -Y - dG - ts; S.deti('danga', 'aplinka', { kontura: staciakampis(-X - dX, yv - 14, X + dX + ts, yv - 0.02), storis: 0.05, pos: [0, 0, -0.03], medz: 'asfaltas', prie: 'zeme' }); }
  for (const r of ['R', 'V']) if (C.vartai.some((v) => v.r === r)) { const z = r === 'R' ? 1 : -1, x = z * (X + dX + ts); S.deti('danga', 'aplinka', { kontura: staciakampis(Math.min(x + z * 0.02, x + z * 20), -Y - dG, Math.max(x + z * 0.02, x + z * 20), Y + dG), storis: 0.05, pos: [0, 0, -0.03], medz: 'asfaltas', prie: 'zeme', meta: { dalis: 'privažiavimas' } }); C.ivaziavimai.push([x + z * 14, Y]); }
}
export const lektuvuLapai = (w) => Math.max(4, 2 * Math.ceil(w / 2 / 6.5));

/* ───────────── Išvestinės reikšmės ───────────── */
/** Tipo eilutės Santraukoje: kiek vartų, dokų, vietų kroviniui. */
function rodikliai(C) {
  const { p } = C, sk = (v) => String(v).replace('.', ','), r = [['Krovimo dokai', C.dokai.length ? String(C.dokai.length) : 'nėra']], v = C.vartai || [];
  r.push(['Vartai', v.length ? `${v.length} (${sk(apv(p.vartuPlotis, 1))} × ${sk(apv(p.vartuAukstis, 1))} m)` : 'nėra'], ['Laisvas aukštis', `${sk(apv(C.laisvas, 1))} m`], ['Tarpatramis', `${p.navos > 1 && p.karkasas !== 'arkinis' ? p.navos + ' × ' : ''}${sk(p.tarpatramis)} m`]);
  if (C.paletes) r.push(['Paletės stelažuose', C.paletes.toLocaleString('lt-LT')]); if (C.lektuvai?.length) r.push(['Orlaiviai', String(C.lektuvai.length)]); if (C.kranai?.length) r.push(['Tiltiniai kranai', String(C.kranai.length)]);
  return r;
}
function isvestis(C, il) {
  const { S, p, F, n, st, g } = C; let kg = 0;
  for (const e of S.elementai) if (e.profilis && e.kelias) { let L = 0; for (let i = 1; i < e.kelias.length; i++) L += Math.hypot(...e.kelias[i].map((v, k) => v - e.kelias[i - 1][k])); e.meta.ilgis = apv(L * (e.kartoti?.length || 1), 2); e.meta.mase = apv(e.meta.ilgis * profilis(e.profilis).mase, 0); if (!/mediena/.test(e.medz)) kg += e.meta.mase; }
  const dn = Math.min(1, ((C.stoglangiuPlotas || 0) + (C.langoPlotas || 0) * 0.4) / (C.B * C.Lg));
  return { karkasas: { profiliai: { ...F.profiliai, ilginis: il.profilis, ...(C.pokranine ? { pokranine: C.pokranine.profilis } : {}) }, panaudojimas: F.panaudojimas, irazos: F.irazos, reakcijos: F.reakcijos, tinka: F.tinka, ilinkis: F.ilinkis, ilinkioRiba: F.ilinkioRiba, poslinkis: F.poslinkis, poslinkioRiba: F.poslinkioRiba, apkrovos: F.apkrovos, remu: n + 1, zingsnis: apv(st, 2), snigas: SNIEGAS[p.sniegas] },
    plienas: { mase: Math.round(kg), kgM2: apv(kg / (C.B * C.Lg), 1) }, pamatai: C.pamatai, laisvasAukstis: C.laisvas, dokai: C.dokai.map((d) => d.y), vartai: C.vartai, isejimai: C.isejimai.map((d) => ({ t: d.t.map((v) => apv(v)), siena: d.r, ...(d.biuro ? { biuras: true } : {}) })), paletes: C.paletes || 0, sienuPlotas: apv(C.sienuPlotas || 0, 1), stogoPlotas: C.stogoPlotas, stoglangiuPlotas: apv(C.stoglangiuPlotas || 0, 1), naturaliSviesa: apv(dn * 100, 1), kliutys: C.kliutys || [], lektuvai: C.lektuvai || [], kranai: C.kranai || [], grindys: g, vidus: C.vidus, posvyris: 0, aikstele: C.aikstele || null };
}
export default { id: 'hangaras', pav: 'Hangaras, sandėlis, gamykla', aprasymas: 'Pramoniniai pastatai 12–90 m tarpatramio: rėmai, santvaros arba arkos, vartai, krovimo dokai, kranai, stelažai ir biurų priestatas.', parametrai, sablonai, sukurk, tikrink };
