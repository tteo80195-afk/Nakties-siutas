// Pirtys, SPA ir baseinai: nuo kaimo pirtelės iki didelių termų. Gryna logika – be DOM ir three.
import { apv, plotas, ribos } from '../../vidus/geom.js';
import { planuok, H, H_RUSIO, PIRTYS } from './planas.js';
import { atkarpos, durys, langai, sulyginkTarpulangius, vidiniaiStiklai, APD, sienuElementai, centrasT, isorine, kraigoVietos } from './sienos.js';
import { irenkPirti } from './iranga.js';
import { baseinoSkyle, konstrukcija, KONSTR } from './konstrukcija.js';
import { anguKolonos, fasadoKolonos, kolonuPlotai, kolonuVietos, piliastrai } from './kolonos.js';
import { lankytojoKelias } from './kelias.js';
import { MIKRO, N } from './normos.js';
import { tikrink } from './tikrinimas.js';
import { sablonai } from './sablonai.js';

const sk = (id, pav, grupe, min, max, numatyta, vienetas = '', kt = {}) => ({ id, pav, grupe, rusis: 'skaicius', min, max, zingsnis: 1, numatyta, vienetas, ...kt });
const jun = (id, pav, grupe, numatyta, kt = {}) => ({ id, pav, grupe, rusis: 'jungiklis', numatyta, ...kt });
const pas = (id, pav, grupe, numatyta, pasirinkimai, kt = {}) => ({ id, pav, grupe, rusis: 'pasirinkimas', numatyta, pasirinkimai: pasirinkimai.map(([v, p]) => ({ v, pav: p })), ...kt });
const T = 'Tūris', P = 'Pirtys', B = 'Baseinai', L = 'Lankytojai', K = 'Konstrukcija ir apdaila';
const didele = (p) => p.kompozicija !== 'juosta', salej = (p) => ['sale', 'elka', 'kiemas'].includes(p.kompozicija);
export const parametrai = [
  pas('kompozicija', 'Forma', T, 'sale', [['juosta', 'Vienas namas dvišlaičiu stogu'], ['sale', 'Baseinų salė viduryje'], ['kupolai', 'Kupolinė (hamamo)'], ['elka', 'L formos su kiemu'], ['kiemas', 'Aplink vidinį kiemą'], ['paviljonai', 'Atskiri pirčių nameliai'], ['rotonda', 'Apvali rotonda']]),
  sk('salesH', 'Salės aukštis', T, 4, 9, 5, 'm', { zingsnis: 0.5, rodyti: didele }),
  jun('antras', 'Antras aukštas (procedūros, treniruokliai)', T, false, { rodyti: didele }), jun('rusys', 'Rūsys su technika', T, false, { rodyti: didele }),
  sk('lankytojai', 'Lankytojų vienu metu', L, 8, 400, 60, 'žm.', { zingsnis: 2 }),
  pas('persirengimas', 'Persirengimo kambariai', L, 'atskiri', [['atskiri', 'Vyrų ir moterų'], ['bendras', 'Vienas bendras (grupėms)']]), jun('seimos', 'Šeimos persirengimo', L, true, { rodyti: (p) => p.persirengimas === 'atskiri' }),
  jun('poilsis', 'Poilsio kambarys', L, true), jun('baras', 'Baras prie salės', L, true, { rodyti: didele }), jun('kavine', 'Kavinė prie vestibiulio', L, false, { rodyti: didele }), jun('terasa', 'Terasa', L, true),
  sk('sausos', 'Sausos saunos', P, 0, 4, 1), sk('garines', 'Garinės', P, 0, 3, 1), sk('rusiskos', 'Rusiškos pirtys', P, 0, 3, 0), sk('hamamai', 'Hamamai', P, 0, 2, 0), sk('infra', 'Infraraudonųjų kabinos', P, 0, 3, 0),
  pas('plaukimo', 'Plaukimo baseinas', B, 'nera', [['nera', 'Nėra'], ['12', '12,5 m'], ['25', '25 m']], { rodyti: salej }), sk('takeliai', 'Plaukimo takeliai', B, 2, 8, 3, '', { rodyti: (p) => salej(p) && p.plaukimo !== 'nera' }),
  jun('siltas', 'Šiltas baseinas', B, true, { rodyti: (p) => p.kompozicija !== 'paviljonai' }), jun('saltas', 'Šaltas baseinas', B, true), jun('vaiku', 'Vaikų baseinas', B, false, { rodyti: salej }), jun('laukoBaseinas', 'Lauko šiltas baseinas', B, false, { rodyti: (p) => p.terasa || p.kompozicija === 'kiemas' }), sk('kubilai', 'Kubilai terasoje', B, 0, 6, 0, '', { rodyti: (p) => p.terasa }), jun('tvenkinys', 'Tvenkinys su lieptu', B, false, { rodyti: (p) => p.terasa }),
  pas('konstrukcija', 'Konstrukcija', K, 'gelzbetonis', Object.entries(KONSTR).map(([v, q]) => [v, q.pav])),
  pas('fasadas', 'Fasado apdaila', K, 'medis', [['rastai', 'Rąstai'], ['medis', 'Vertikalios termo lentos'], ['degintas', 'Deginta mediena'], ['plyta', 'Raudona plyta'], ['akmuo', 'Klintis'], ['skalda', 'Tamsus akmuo'], ['tinkas', 'Baltas tinkas'], ['varis', 'Vario lakštai']]),
  pas('stogas', 'Salės stogas', K, 'plokscias', [['plokscias', 'Plokščias'], ['dvislaitis', 'Dvišlaitis'], ['arkinis', 'Arkinis'], ['sedlinis', 'Šėdinis su šviesa iš šiaurės']], { rodyti: salej }), jun('zalias', 'Želdintas stogas', K, false, { rodyti: didele }),
  sk('stiklas', 'Įstiklinimas', K, 10, 100, 60, '%', { zingsnis: 5 }), pas('suolai', 'Pirčių mediena', K, 'drebule', [['drebule', 'Drebulė'], ['termo', 'Termo drebulė'], ['kedras', 'Kedras']]), pas('stilius', 'Vidaus stilius', K, 'sviesus', [['sviesus', 'Šviesus'], ['medis', 'Medis'], ['tamsus', 'Tamsus']]),
];
export const numatyti = Object.fromEntries(parametrai.map((q) => [q.id, q.numatyta]));

// Parametrų ribos ir nesuderinami deriniai – su paaiškinimu
export function normalizuok(param = {}) {
  const p = { ...numatyti, ...param }, pataisyta = [], keisk = (k, v, kodel) => { if (p[k] !== v) { pataisyta.push({ param: k, buvo: p[k], tapo: v, kodel }); p[k] = v; } };
  for (const q of parametrai) {
    if (q.rusis === 'skaicius') { let v = Number(p[q.id]); if (!Number.isFinite(v)) v = q.numatyta; v = Math.min(q.max, Math.max(q.min, v)); v = apv(q.min + Math.round((v - q.min) / q.zingsnis) * q.zingsnis); keisk(q.id, Math.min(q.max, v), `leidžiama ${q.min}–${q.max}${q.vienetas ? ' ' + q.vienetas : ''}`); }
    else if (q.rusis === 'jungiklis') keisk(q.id, !!p[q.id], 'taip arba ne'); else if (!q.pasirinkimai.some((s) => s.v === p[q.id])) keisk(q.id, q.numatyta, 'tokio pasirinkimo nėra');
  }
  const k = p.kompozicija;
  if (k === 'juosta') { if (p.lankytojai > 40) keisk('lankytojai', 40, 'vieno namo forma skirta iki 40 lankytojų; didesnei rinkitės salę ar kiemą'); for (const q of ['antras', 'rusys', 'kavine', 'baras', 'zalias']) keisk(q, false, 'vieno aukšto name dvišlaičiu stogu šios dalies nėra'); }
  if (k === 'kupolai' && p.lankytojai > 160) keisk('lankytojai', 160, 'kupolinė forma skirta iki 160 lankytojų');
  if (k === 'paviljonai' && p.lankytojai > 90) keisk('lankytojai', 90, 'atskirų namelių pirtis skirta iki 90 lankytojų');
  if (k === 'rotonda' && p.lankytojai > 180) keisk('lankytojai', 180, 'rotondos žiede daugiau pirčių vietų netelpa');
  if (!salej(p)) { keisk('plaukimo', 'nera', 'plaukimo baseinui reikia stačiakampės salės'); keisk('vaiku', false, 'vaikų baseinas dedamas tik stačiakampėje salėje'); keisk('stogas', 'plokscias', 'šios formos stogas savas'); }
  if (k === 'paviljonai') keisk('siltas', false, 'nameliams tinka kubilai ir lauko baseinas');
  if (p.persirengimas === 'bendras') { keisk('seimos', false, 'kai persirengimo kambarys bendras, šeimos kambario nereikia'); if (p.lankytojai > 30) keisk('persirengimas', 'atskiri', 'daugiau nei 30 lankytojų reikia atskirų persirengimo kambarių'); }
  if (!p.terasa) { keisk('kubilai', 0, 'kubilai stovi terasoje'); keisk('tvenkinys', false, 'lieptas į tvenkinį eina iš terasos'); if (k !== 'kiemas' && k !== 'elka') keisk('laukoBaseinas', false, 'lauko baseinui reikia terasos ar kiemo'); }
  if (p.terasa && k === 'juosta' && p.kubilai > 3) keisk('kubilai', 3, 'mažos pirties terasoje telpa iki 3 kubilų');
  const viso = Object.values(PIRTYS).reduce((s, [q]) => s + p[q], 0);
  if (!viso) keisk('sausos', 1, 'pirtyje turi būti bent viena pirtis');
  if (viso > 9) { let r = viso - 9; for (const q of ['infra', 'garines', 'sausos', 'rusiskos']) { const m = Math.min(r, Math.max(0, p[q] - 1)); if (m) keisk(q, p[q] - m, 'daugiausia 9 pirtys viename pastate'); r -= m; } }
  if (k === 'juosta' && viso > 4) { let r = viso - 4; for (const q of ['infra', 'hamamai', 'garines', 'rusiskos', 'sausos']) { const m = Math.min(r, p[q]); if (m) keisk(q, p[q] - m, 'vieno namo formoje telpa iki 4 pirčių'); r -= m; } }
  if (p.plaukimo === 'nera') p.takeliai = numatyti.takeliai;
  if (p.plaukimo === '25' && p.salesH < 5) keisk('salesH', 5, '25 m baseino salei reikia bent 5 m aukščio');
  return { p, pataisyta };
}

const FAS = { rastai: 'p-rastai', medis: 'p-lentos-rudos', degintas: 'p-degintas', plyta: 'p-plyta', akmuo: 'p-klintis', skalda: 'p-akmuo-tamsus', tinkas: 'p-tinkas', varis: 'p-varis' };
// Medžiagos pavadinime – ir fasadas, ir laikanti konstrukcija: taip sąmata sieną skaičiuoja teisingai
const LAIKO = { rastai: 'mediena', klt: 'klt', plienas: 'klt', muras: 'muras', gelzbetonis: 'gelzbetonis' };
const SISTEMA = { rastai: 'pirtis-medis', medis: 'pirtis-medis', degintas: 'pirtis-medis-degintas', plyta: 'pirtis-klinkeris', akmuo: 'pirtis-akmens', skalda: 'pirtis-akmens-skalda', tinkas: 'pirtis-tinkas', varis: 'pirtis-skarda-varis' };
const AID = (nr) => (nr < 0 ? 'r1' : `a${nr + 1}`);

// tikMatavimui – greitas variantas parinkti patalpų dydį: tik persirengimo, dušų ir WC įranga, be konstrukcijos
function statyk(p, kf, tikMatavimui = false) {
  const pl = planuok(p, kf), K0 = KONSTR[p.konstrukcija], f1 = FAS[p.fasadas];
  // Antras fasado akcentas: salė – kita medžiaga, kad tūriai skirtųsi
  const f2 = { rastai: 'p-lentos-rudos', medis: 'p-tinkas', degintas: 'p-lentos-rudos', plyta: 'p-klintis', akmuo: 'p-klintis', skalda: 'p-lentos-rudos', tinkas: 'p-lentos-rudos', varis: 'p-akmuo-tamsus' }[p.fasadas];
  const K = { ...K0, pertvara: 'p-dazai', pirtis: `p-sienos-${p.suolai === 'termo' ? 'kedras' : p.suolai === 'kedras' ? 'drebule' : 'drebule'}`, fasadas: (s) => (['sale', 'galerija'].includes(s.a.r) && p.kompozicija !== 'kupolai' && p.kompozicija !== 'juosta' && !(s.a.r === 'galerija' && p.kompozicija !== 'kiemas') ? f2 : f1) + `-${LAIKO[p.konstrukcija]}`, salesPlytele: `p-sales-plytele-${{ tamsus: 'melyna', pramone: 'molio' }[p.stilius] || 'zalia'}`, vsiena: p.konstrukcija === 'muras' ? 'p-dazytas-gelzbetonis' : null, tuscias: LAIKO[p.konstrukcija] === 'klt' ? apv(1 - 0.14 / K0.ts, 2) : 0, durys: (g) => ({ sauna: 'v-stiklas-pilkas', iejimas: 'v-stiklas', terasa: 'v-stiklas', stikl: 'v-stiklas', tarnyb: 'v-antracitas', avarinis: 'v-antracitas', gaisr: 'v-antracitas' })[g.tipas] || 'v-azuolas' };
  const turH = Object.fromEntries(pl.turiai.map((t) => [t.id, t.h])), hS = (r) => (r.aukstas < 0 ? H_RUSIO : turH[r.turis] || H);
  const viso = [], truksta = [];
  for (const nr of [-1, 0, 1]) {
    const pat = pl.patalpos.filter((r) => r.aukstas === nr); if (!pat.length) continue; const ids = new Set(pat.map((r) => r.id)), at = atkarpos(pat); const namas = pl.turiai.find((t) => t.id === 'namas'); if (namas) kraigoVietos(at, namas.st);
    truksta.push(...durys(at, pl.jungtys.filter(([a]) => ids.has(a)))); vidiniaiStiklai(at); langai(at, { stiklas: p.stiklas / 100, hT: hS }); viso.push(...at);
  }
  sulyginkTarpulangius(viso);
  // Laiptinių geometrija: aikštelė prie koridoriaus (mažesnis y), laiptai ir liftas gilyn
  for (const r of pl.patalpos) if (r.r === 'laiptine') { const [x0, , x1, y1] = r.st, kr = Math.abs(x0) > Math.abs(x1) ? 1 : -1, xl = kr > 0 ? x0 + 1.4 : x1 - 1.4; r.lx = { x: apv(xl), y: apv(y1 - 2.25), sg: kr, lx: apv(kr > 0 ? x0 + 3.55 : x1 - 3.55), ly: apv(y1 - 3.4) }; r.skyle = [xl - 1.25, y1 - 4.35, xl + 1.25, y1 - 0.15].map((v) => apv(v)); }
  K.aukstu = (r) => pl.turiai.find((t) => t.id === r.turis)?.aukstu || 1;                     // po antro aukšto išorine siena – laikanti siena
  const el = sienuElementai(viso, K, { hS, z0: (r) => (r.aukstas < 0 ? -H_RUSIO : r.aukstas * H), ts: K.ts, tp: K.tp });
  const zonos = pl.patalpos.map((r) => {
    const m = MIKRO[r.r], z = { id: r.id, aukstas: AID(r.aukstas), nr0: r.aukstas, z: r.aukstas < 0 ? -H_RUSIO : r.aukstas * H, paskirtis: r.r, pav: r.pav, kontura: r.poly, h: r.lauke ? 0 : hS(r) };
    if (r.lauke) z.lauke = true; const A = plotas(r.poly); z.plotas = apv(A, 2);
    z.zona = r.lauke ? 'laukas' : m.zona; if (z.zona === 'slapia') z.slapia = true;
    z.mikro = m && !r.lauke ? { t: m.t, rh: m.rh, oras: Math.round(m.oras * A), hidro: m.hidro, slid: m.slid } : { t: null, rh: null, oras: 0, hidro: '', slid: 'B' };
    z.durys = viso.filter((s) => s.a.id === r.id || s.b?.id === r.id).flatMap((s) => s.angos.filter((o) => o.rusis !== 'langas').map((o) => ({ pos: centrasT(s, o.t), plotis: apv(o.w), tipas: o.tipas, i: s.a.id === r.id ? s.b?.id || 'lauke' : s.a.id })));
    if (r.id === 'terasa') for (const s of viso) if (!s.b) for (const o of s.angos) if (o.tipas === 'terasa' && Math.abs(centrasT(s, o.t)[1] - ribos(r.poly).y1) < 0.9) z.durys.push({ pos: centrasT(s, o.t), plotis: apv(o.w), tipas: o.tipas, i: s.a.id });
    const tk = pl.patalpos.find((q) => q.id === 'takas'); if (tk && ['takas', 'terasa'].includes(r.id) && pl.ter) z.durys.push({ pos: [apv((tk.st[0] + tk.st[2]) / 2), tk.st[1]], plotis: 2.4, tipas: 'atvira', i: r.id === 'takas' ? 'terasa' : 'takas' });
    if (r.pleistas) { const c = pl.pr.rotonda.c, fs = r.poly.map((q) => Math.atan2(q[1] - c[1], q[0] - c[0])), f0 = Math.atan2(...[1, 0].map((i) => r.poly.reduce((s, q) => s + (q[i] - c[i]) / Math.hypot(q[0] - c[0], q[1] - c[1]), 0))); z.apvalus = { c, Rh: pl.pr.rotonda.Rh, zd: pl.pr.rotonda.zd, f: f0, pus: Math.max(...fs.map((f) => Math.abs(Math.atan2(Math.sin(f - f0), Math.cos(f - f0))))) }; }
    return z;
  });
  for (const b of pl.baseinai) { b.plotas = apv(b.forma === 'apvalus' ? (Math.PI * b.w * b.w) / 4 : b.w * b.d, 1); b.turis = apv((b.plotas * (b.gyliai[0] + b.gyliai[1])) / 2, 1); }
  for (const b of pl.baseinai) { const z = zonos.find((q) => q.id === b.r); (z.skyles ||= []).push(baseinoSkyle(b).map((q) => q.map((v) => apv(v)))); }
  pl.pr.turis = pl.baseinai.reduce((s, b) => s + b.turis, 0);
  // Vidinis stačiakampis įrangai: kontūras be tikro sienų storio ir apdailos
  for (const z of zonos) { const r = pl.patalpos.find((q) => q.id === z.id); if (!r.st || r.lauke || z.kontura.length !== 4) continue; const g = ribos(z.kontura), d = [0, 0, 0, 0], K4 = [g.x0, g.y0, g.x1, g.y1];
    for (const s of viso) { if (s.a !== r && s.b !== r) continue; const X = Math.abs(s.u[0]) > 0.5, v = X ? s.p0[1] : s.p0[0], i = X ? (Math.abs(v - g.y0) < Math.abs(v - g.y1) ? 1 : 3) : Math.abs(v - g.x0) < Math.abs(v - g.x1) ? 0 : 2; d[i] = Math.max(d[i], (s.isor ? 0 : s.t / 2) + APD); }
    const [a, b, c, e] = K4.map((v, i) => apv(v + (i < 2 ? 1 : -1) * d[i], 3)); z.vidus = [[a, b], [c, b], [c, e], [a, e]]; }
  if (tikMatavimui) { irenkPirti(zonos.filter((z) => /^(pers|dus|wcs)-/.test(z.id)), pl.baseinai, p, pl.pr, []); return { zonos }; }
  const kol = kolonuVietos(pl, viso, p.antras ? 2.9 : 3.2); kol.push(...fasadoKolonos(viso)); if (p.konstrukcija === 'muras') kol.push(...piliastrai(pl, viso, kol, 308)); kol.push(...anguKolonos(viso, kol));
  kolonuPlotai(pl, viso, kol);
  el.push(...irenkPirti(zonos, pl.baseinai, p, pl.pr, kol)); const { el: ke, kn } = konstrukcija(pl, viso, K, p, zonos, kol); el.push(...ke);
  return { pl, zonos, el, kn, viso, truksta, K };
}

function kilpos(at) {                                                 // aukšto kontūras iš išorinių atkarpų
  const S = at.filter(isorineAtk).map((s) => [s.p0, s.p1]), isv = [];
  while (S.length) { const k = [...S.pop()]; for (let i = 0; i < 4000; i++) { const g = k[k.length - 1], j = S.findIndex((q) => Math.hypot(q[0][0] - g[0], q[0][1] - g[1]) < 0.03); if (j < 0) break; k.push(S.splice(j, 1)[0][1]); } if (Math.hypot(k[0][0] - k[k.length - 1][0], k[0][1] - k[k.length - 1][1]) < 0.03) k.pop();
    const g = k.filter((q, i) => { const a = k[(i + k.length - 1) % k.length], b = k[(i + 1) % k.length]; return Math.abs((q[0] - a[0]) * (b[1] - q[1]) - (q[1] - a[1]) * (b[0] - q[0])) > 1e-3; }); if (g.length > 2) isv.push(g); }
  return isv.sort((a, b) => plotas(b) - plotas(a));
}
const isorineAtk = (s) => isorine(s);

export function sukurk(param = {}) {
  const { p, pataisyta } = normalizuok(param), kf = {}; let S;
  // Jei netelpa reikiami dušai, WC ar spintelės – patalpa didinama: pirma greitai be kolonų, tada galutinis planas tikrinamas su kolonomis
  const yra = (z) => z.iranga.dusai ?? z.iranga.wc ?? z.iranga.spinteles, maziau = () => { const maz = S.zonos.filter((z) => z.iranga?.reikia && z.iranga.reikia > yra(z)); for (const z of maz) kf[z.id] = (kf[z.id] || 1) * Math.min(1.45, Math.max(1.12, (z.iranga.reikia / Math.max(1, yra(z))) * 1.06)); return maz.length > 0; };
  for (let i = 0; i < 10; i++) { S = statyk(p, kf, true); if (!maziau()) break; }
  for (let i = 0; i < 6; i++) { S = statyk(p, kf); if (!maziau()) break; }
  const { pl, zonos, el, kn, viso, truksta, K } = S, aukstai = [];
  for (const nr of [-1, 0, 1]) {
    const pat = pl.patalpos.filter((r) => r.aukstas === nr && (!r.lauke || r.id === 'takas')); if (!pat.length) continue; const k = kilpos(atkarpos(pat.map((r) => ({ ...r, lauke: false }))));
    aukstai.push({ id: AID(nr), nr: nr < 0 ? -1 : nr + 1, z: nr < 0 ? -H_RUSIO : nr * H, h: nr < 0 ? H_RUSIO : H, paskirtis: nr < 0 ? 'technine' : 'pirtis', pav: nr < 0 ? 'Rūsys' : `${nr + 1} aukštas`, kontura: k[0], skyles: k.slice(1), pasukta: 0 });
  }
  for (const z of zonos) { delete z.nr0; delete z.vidus; if (z.durys.some((d) => d.tipas === 'anga')) z.atvira = true; } for (const e of el) if (typeof e.aukstas === 'number') e.aukstas = AID(e.aukstas);
  const lk = lankytojoKelias(zonos, pl.baseinai, el, pl.pr.grupes); el.push(...lk.elementai);
  const R = ribos(pl.patalpos.flatMap((r) => r.poly)), sal = Math.max(...pl.turiai.map((t) => t.h * (t.aukstu || 1)));
  const lb = pl.patalpos.filter((r) => r.r === 'laiptine' && r.aukstas === 0), iej = zonos.find((z) => z.id === 'vestibiulis').durys.find((d) => d.tipas === 'iejimas');
  // Dviejų aukštų priekis su dušų ir kabinetų eile nustelbtų salę – pradinis pjūvis eina prieš pagrindinį baseiną (kieme – prieš kiemo baseiną)
  const pb = p.antras && [...pl.baseinai].sort((a, b) => (p.kompozicija === 'kiemas' ? !!b.lauke - !!a.lauke : !!a.lauke - !!b.lauke) || b.w * b.d - a.w * a.d)[0], AY = aukstai.flatMap((a) => a.kontura.map((q) => q[1])), ay = Math.min(...AY), pjuvis = pb && { y: Math.min(0.95, Math.max(0.05, apv((pb.y + pb.d / 2 + 0.8 - ay) / (Math.max(...AY) - ay)))) };
  const SG = p.tvenkinys ? Math.max(24, (R.x1 - R.x0) * 0.7) : 10;
  const vt = talpa(zonos, pl), oras = zonos.reduce((s, z) => s + (z.lauke ? 0 : z.mikro?.oras || 0), 0), kub = 2.6 * vt.kubilai /* kubilo vandens paviršius, Ø 1,82 m */, van = pl.baseinai.reduce((s, b) => s + b.plotas, 0) + kub, sk = (v) => Math.round(v).toLocaleString('lt-LT');
  const rodikliai = [['Lankytojų vienu metu', sk(p.lankytojai)], ['Vietų pirtyse', sk(vt.pirtyse)], van && [kub ? 'Baseinų ir kubilų vandens plotas' : 'Baseinų vandens plotas', `${sk(van)} m²`], van && [kub ? 'Baseinų ir kubilų vandens tūris' : 'Baseinų vandens tūris', `${sk(pl.pr.turis + kub * 0.75)} m³`], vt.kubilai && ['Kubilų terasoje', sk(vt.kubilai)], ['Dušų', sk(vt.dusai)], ['WC kabinų', sk(vt.wc)], ['Krosnių ir garo galia', `${sk(vt.kW)} kW`], ['Ištraukiamas oras (prielaida – tikslinama)', `${sk(Math.max(1, Math.round(oras / 50)) * 50)} m³/h`]].filter(Boolean);
  return {
    v: 1, tipas: 'pirtis', rodikliai, param: p, pav: 'Pirtis', pataisyta, ...(pjuvis ? { pjuvis } : {}),
    sklypas: { kontura: [[R.x0 - 10, R.y0 - SG], [R.x1 + 10, R.y0 - SG], [R.x1 + 10, R.y1 + 20], [R.x0 - 10, R.y1 + 20]].map((q) => q.map((v) => apv(v))), ivaziavimai: [[apv((iej?.pos[0] || 0) + 6), apv(R.y1 + 20)]], uzimta: zonos.filter((z) => z.id === 'terasa' || z.lauke).map((z) => z.kontura), duobes: pl.baseinai.map((b) => [[b.x - b.w / 2, b.y - b.d / 2], [b.x + b.w / 2, b.y - b.d / 2], [b.x + b.w / 2, b.y + b.d / 2], [b.x - b.w / 2, b.y + b.d / 2]].map((q) => q.map((v) => apv(v)))) },
    asys: { x: [...new Set(pl.patalpos.filter((r) => r.st && r.aukstas === 0 && !r.lauke).flatMap((r) => [r.st[0], r.st[2]]))].sort((a, b) => a - b), y: [...new Set(pl.patalpos.filter((r) => r.st && r.aukstas === 0 && !r.lauke).flatMap((r) => [r.st[1], r.st[3]]))].sort((a, b) => a - b) },
    aukstai, branduoliai: lb.map((r) => ({ id: r.id, kontura: r.poly, nuo: p.rusys && r.id === 'laiptine1' ? -1 : 1, iki: p.antras ? 2 : 1, liftai: r.id === 'laiptine1' ? 1 : 0, laiptines: 1 })),
    zonos, elementai: el, fasadai: [{ id: 'apdaila', sistema: SISTEMA[p.fasadas], nuo: 1, iki: p.antras ? 2 : 1, krastas: 'visi', medz: FAS[p.fasadas], param: { stiklas: p.stiklas } }], stogas: { rusis: 'savas', nuolydis: 0, medz: 'p-stogo-danga', param: { salesStogas: p.stogas } },
    pirtis: { baseinai: pl.baseinai, turiai: pl.turiai.map((t) => ({ id: t.id, st: t.st, h: t.h, aukstu: t.aukstu || 1 })), konstrukcija: { ...kn, sistema: K.pav }, aukstis: apv(sal), truksta, vietos: vt, grupes: pl.pr.grupes.map(([id, pav, n]) => ({ id, pav, n })) },
    keliai: lk.keliai, stoteles: lk.stoteles,
    vartotojo: param.vartotojo || {},
  };
}
function talpa(zonos, pl) {
  const s = (f) => zonos.reduce((a, z) => a + (f(z) || 0), 0);
  return { pirtyse: s((z) => (PIRTYS[z.paskirtis] ? z.iranga?.vietos : 0)), gultai: s((z) => z.iranga?.gultai), baseinuose: Math.floor(pl.baseinai.reduce((a, b) => a + b.plotas, 0) / N('plotasZmogui')), dusai: s((z) => z.iranga?.dusai), wc: s((z) => z.iranga?.wc || z.iranga?.wcZn), spinteles: s((z) => z.iranga?.spinteles), kubilai: s((z) => z.iranga?.kubilai), kW: s((z) => z.iranga?.kW) };
}

export default { id: 'pirtis', pav: 'Pirtis, SPA ir baseinai', aprasymas: 'Nuo kaimo pirtelės iki didelių termų: saunos, garinės, hamamai, baseinai, dušai ir aiški sausos bei šlapios zonos riba.', parametrai, sablonai, sukurk, tikrink };
