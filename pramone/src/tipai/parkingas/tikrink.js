// Parkingo patikros – iš paties modelio elementų (ne iš generatoriaus tarpinių duomenų).
// Ribos ir punktai – ZINIOS surinktos normos (src/normos/saltiniai.js). Ribos be patikrinto šaltinio – „tikslinama“.
import { reikiamasPravaziavimas, posukisTelpa } from '../../bendra/rampos.js';
import { NORMOS as Z, AKTAI } from '../../normos/saltiniai.js';
import { viduje } from '../hangaras/statyklis.js';
import { R, kertasi, pasiekiama } from './isdestymas.js';

/** „(STR 2.02.12:2026, 88 p.)“ – šaltinis tekstui. */
export const salt = (k) => { const n = Z[k]; return n?.ok ? `${/(STR [\d.]+:\d+|PAGD Nr\. [\d-]+)/.exec(AKTAI[n.a])?.[1] || AKTAI[n.a]}, ${/^[\d.,³–\s]+$/.test(n.p) ? n.p + ' p.' : n.p.replace(/^([\d.]+),/, '$1 p.,')}` : 'tikslinama'; };
const rn = Z.parkingas_rampos_nuolydis.d, nv = Z.neigaliuju_vietu_skaicius.d, kl_ = Z.parkingas_kelio_ilgis.d;
export const NORMOS = {
  laisvas: Z.parkingas_aukstis.d.min, laisvasSiekis: 2.1, gylis: Z.parkingas_pozeminis_gylis.d,
  // tiesi – uždara nuo lietaus (projektinė riba 15 %, norma 18 %); neuždengta – 10 %
  nuolydis: { tiesi: Math.min(15, rn.uzdara_tiesi), neuzdengta: rn.atvira, transeja: rn.atvira, sraigtas: rn.atvira },
};
/** Kelio iki laiptinės riba lygiui: z – grindų altitudė, atviras – dvi ilgosios pusės atviros ≥ 50 %. */
export const kelioRiba = (z, atviras) => (z < -0.01 ? (z >= -3 ? kl_.pozemine_iki_3m : kl_.pozemine_virs_3m) : atviras ? (z > 6 ? kl_.atvira_virs_6m : kl_.atvira_iki_6m) : z > 6 ? kl_.uzdara_virs_6m : kl_.uzdara_iki_6m);
/** Vietų žmonėms su negalia skaičius. */
export const neigaliujuReikia = (N) => (N <= 20 ? nv.iki_20 : N <= 50 ? nv['21_50'] : N <= 200 ? Math.ceil(N * nv['51_200']) : N <= 1000 ? Math.max(nv['201_1000'].min, Math.ceil(N * nv['201_1000'].dalis)) : Math.max(nv.virs_1000.min, Math.ceil(N * nv.virs_1000.dalis)));
export const neigaliujuA = (N) => { const d = Z.neigaliuju_A_tipo_skaicius.d; if (N <= 50) return d.iki_50; const [k, m] = N <= 100 ? d['51_100'] : N <= 200 ? d['101_200'] : N <= 1000 ? d['201_1000'] : d.virs_1000; return Math.max(m, Math.ceil(N * k)); };
/** Elemento stačiakampiai plane, kurie yra lygyje z (0,1…1,9 m virš grindų). */
function langeliai(e, z) {
  if (!e.dydis || !e.pos || e.kelias) return e.kelias && e.rusis === 'kolona' ? (e.kartoti || [[0, 0, 0]]).filter((k) => Math.abs(e.kelias[0][2] + k[2] - z) < 0.4 || (e.kelias[0][2] + k[2] < z && e.kelias[1][2] + k[2] > z + 1)).map((k) => { const x = e.kelias[0][0] + k[0], y = e.kelias[0][1] + k[1], s = /^R(\d+)/.exec(e.profilis) ? +e.profilis.slice(1) / 2000 : 0.16, h = /^HE.(\d+)/.exec(e.profilis) ? +e.profilis.slice(3) / 2000 : s; return R(x - s, y - h, x + s, y + h); }) : [];
  const o = []; for (const [dx, dy, dz, dk = 0] of e.kartoti || [[0, 0, 0]]) { const zz = e.pos[2] + dz; if (zz > z + (e.rusis === 'vieta' ? 0.3 : 1.9) || zz + Math.max(e.dydis[2], e.rusis === 'vieta' ? 0.2 : 0) < z + (e.rusis === 'vieta' ? 0 : 0.12)) continue; const k = ((e.kampas || 0) + dk) * Math.PI / 180, c = Math.abs(Math.cos(k)), s = Math.abs(Math.sin(k)), w = (e.dydis[0] * c + e.dydis[1] * s) / 2, h = (e.dydis[0] * s + e.dydis[1] * c) / 2; o.push(Object.assign(R(e.pos[0] + dx - w, e.pos[1] + dy - h, e.pos[0] + dx + w, e.pos[1] + dy + h), { k: (((e.kampas || 0) + dk) % 360 + 360) % 360 })); }
  return o;
}
export function surink(m) {
  const kl = m.elementai.filter((e) => ['kolona', 'siena', 'pertvara', 'liftas'].includes(e.rusis) || (e.rusis === 'iranga' && !['uzkarda', 'saules-stogine', 'ikroviklis', 'gaisrinis-skydas', 'rampos-stogelis'].includes(e.modelis) && e.sluoksnis === 'iranga')), vv = m.elementai.filter((e) => e.rusis === 'vieta');
  return m.aukstai.filter((a) => !a.stogas).map((a) => {
    const xs = a.kontura.map((p) => p[0]), ys = a.kontura.map((p) => p[1]), X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys), sav = (r) => r.x1 > X0 - 0.4 && r.x0 < X1 + 0.4 && (r.y0 + r.y1) / 2 > Y0 - 0.05 && (r.y0 + r.y1) / 2 < Y1 + 0.05;
    const vietos = vv.flatMap((e) => langeliai(e, a.z).map((r) => ({ ...r, tipas: e.meta.tipas }))).filter(sav);
    return { a, vietos, kolonos: kl.filter((e) => e.rusis === 'kolona').flatMap((e) => langeliai(e, a.z)).filter(sav), sienos: kl.filter((e) => e.rusis !== 'kolona').flatMap((e) => langeliai(e, a.z)).filter(sav) };
  });
}
const priekis = (v, d = 1.4) => (v.k % 180 === 90 ? [v.k === 90 ? v.x0 - d : v.x1 + d, (v.y0 + v.y1) / 2] : [(v.x0 + v.x1) / 2, Math.abs(v.k) < 1 ? v.y1 + d : v.y0 - d]);
/** Kiek vietų pasiekiama automobiliu nuo įvažiavimo per visas rampas. */
export function pasiekiamumas(m, duom = surink(m)) {
  const i = m.isvestis, L = new Map(duom.map((d) => [d.a.id, d])), start = new Map(), rez = new Map(), eil = [];
  const pridek = (id, t) => { const r = rez.get(id); if (r && r.ar(...t)) return; if (!start.has(id)) start.set(id, []); start.get(id).push(t); if (!eil.includes(id)) eil.push(id); };
  for (const p of i.pradzios) pridek(p.aukstas, p.t);
  while (eil.length) {
    const id = eil.shift(), d = L.get(id); if (!d) continue;
    const ramp = i.rampos.filter((r) => (r.nuo === id || r.iki === id) && r.r).map((r) => r.r);
    rez.set(id, pasiekiama({ kontura: d.a.kontura, kliutys: [...d.vietos, ...d.kolonos, ...d.sienos, ...ramp], pradzios: start.get(id) }));
    for (const r of i.rampos) { if (r.nuo === id && r.iki && rez.get(id).ar(...r.a)) pridek(r.iki, r.b); if (r.iki === id && rez.get(id).ar(...r.b)) pridek(r.nuo, r.a); }
  }
  const ne = []; let viso = 0; for (const d of duom) { const r = rez.get(d.a.id); for (const v of d.vietos) { viso++; if (!r || !r.ar(...priekis(v))) ne.push({ aukstas: d.a.id, x: (v.x0 + v.x1) / 2, y: (v.y0 + v.y1) / 2 }); } }
  return { viso, ne };
}
/** Didžiausias ėjimo kelias iki laiptinės ar lauko durų kiekviename lygyje, 1 m tinklelis. */
export function evakuacija(m, duom = surink(m), z = 1) {
  const out = [], jau = new Map();   // vienodi lygiai skaičiuojami vieną kartą
  for (const d of duom) {
    const k = d.a.kontura, xs = k.map((p) => p[0]), ys = k.map((p) => p[1]), X0 = Math.min(...xs), Y0 = Math.min(...ys), nx = Math.ceil((Math.max(...xs) - X0) / z), ny = Math.ceil((Math.max(...ys) - Y0) / z), uz = new Uint8Array(nx * ny);
    const kliut = [...d.sienos, ...m.branduoliai.filter((b) => d.a.nr >= b.nuo && d.a.nr <= b.iki && b.kontura.every((t) => t[1] >= Y0 - 0.1 && t[1] <= Y0 + ny * z + 0.1)).map((b) => R(b.kontura[0][0], b.kontura[0][1], b.kontura[2][0], b.kontura[2][1])), ...m.isvestis.rampos.filter((r) => r.r && (r.nuo === d.a.id || r.iki === d.a.id)).map((r) => r.r)];
    const rk = (r) => `${r.x0.toFixed(2)},${r.y0.toFixed(2)},${r.x1.toFixed(2)},${r.y1.toFixed(2)}`, raktas = [k.join(), kliut.map(rk).join('|'), m.isvestis.isejimai.filter((e) => e.aukstas === d.a.id).map((e) => e.t.join()).join('|')].join('#'), isj = m.isvestis.isejimai.filter((e) => e.aukstas === d.a.id); let D = jau.get(raktas);
    if (!D) { D = new Float64Array(nx * ny).fill(Infinity); jau.set(raktas, D);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = X0 + (i + 0.5) * z, y = Y0 + (j + 0.5) * z; if (!viduje(x, y, k)) uz[j * nx + i] = 1; }
    for (const r of kliut) for (let j = Math.max(0, Math.floor((r.y0 - Y0) / z - 0.5)); j < ny; j++) { const y = Y0 + (j + 0.5) * z; if (y >= r.y1) break; if (y <= r.y0) continue; for (let i = Math.max(0, Math.floor((r.x0 - X0) / z - 0.5)); i < nx; i++) { const x = X0 + (i + 0.5) * z; if (x >= r.x1) break; if (x > r.x0) uz[j * nx + i] = 1; } }   // kiekviena kliūtis dažo tik savo langelius
    const kib = []; const deti = (c, v) => { if (v < D[c]) { D[c] = v; (kib[Math.floor(v * 2)] ||= []).push(c); } };
    for (const e of isj) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const x = Math.floor((e.t[0] - X0) / z) + a, y = Math.floor((e.t[1] - Y0) / z) + b; if (x >= 0 && y >= 0 && x < nx && y < ny && !uz[y * nx + x]) deti(y * nx + x, Math.hypot(a, b) * z); }
    const dg = Math.SQRT2 * z;   // kaimynai išskleisti ranka – ši kilpa sukama milijonus kartų
    const eik = (s, v) => { if (!uz[s] && v < D[s]) { D[s] = v; const q = Math.floor(v * 2); (kib[q] ||= []).push(s); } };
    for (let q = 0; q < kib.length; q++) { const eile = kib[q]; if (!eile) continue; for (let n = 0; n < eile.length; n++) { const c = eile[n], v = D[c]; if (Math.floor(v * 2) !== q) continue; const x = c % nx, y = (c / nx) | 0, de = x + 1 < nx, ka = x > 0, vi = y + 1 < ny, ap = y > 0;
      if (de) eik(c + 1, v + z); if (ka) eik(c - 1, v + z); if (vi) eik(c + nx, v + z); if (ap) eik(c - nx, v + z);
      if (de && vi && !(uz[c + 1] && uz[c + nx])) eik(c + nx + 1, v + dg); if (de && ap && !(uz[c + 1] && uz[c - nx])) eik(c - nx + 1, v + dg); if (ka && vi && !(uz[c - 1] && uz[c + nx])) eik(c + nx - 1, v + dg); if (ka && ap && !(uz[c - 1] && uz[c - nx])) eik(c - nx - 1, v + dg); } }
    }
    // vertinamos vietos: nuo kiekvienos stovėjimo vietos
    let max = 0, kur = null, be = 0; for (const v of d.vietos) { const [x, y] = [(v.x0 + v.x1) / 2, (v.y0 + v.y1) / 2], c = Math.floor((y - Y0) / z) * nx + Math.floor((x - X0) / z), q = D[c]; if (q === Infinity || q === undefined) be++; else if (q > max) { max = q; kur = [x, y, d.a.z]; } }
    out.push({ aukstas: d.a, max: Math.round(max * 10) / 10, kur, be, isejimu: isj.length });
  }
  return out;
}
export function tikrink(m) {
  const r = [], p = m.param, i = m.isvestis, de = (lygis, kodas, tekstas, vieta = null, taisyti) => r.push({ lygis, kodas, tekstas, vieta, ...(taisyti ? { taisyti: { param: taisyti } } : {}) }), sk = (v, n = 1) => (+v).toFixed(n).replace('.', ','), duom = surink(m);
  const ps = pasiekiamumas(m, duom); if (!ps.viso) de('klaida', 'P-VIETOS', 'Parkinge nėra nė vienos vietos.');
  if (ps.ne.length) de('klaida', 'P-PASIEKIAMUMAS', `${ps.ne.length} iš ${ps.viso} vietų nepasiekiama automobiliu.`, ps.ne[0]); else de('info', 'P-PASIEKIAMUMAS', `Visos ${ps.viso} vietos pasiekiamos automobiliu nuo įvažiavimo.`);
  for (const d of duom) {                                 // kolonos vietose, vietų persidengimas
    for (const v of d.vietos) if (d.kolonos.some((k) => kertasi(k, v, 0.02))) { de('klaida', 'P-KOLONA', `${d.a.pav}: kolona stovi automobilio vietoje.`, v); break; }
    const s = [...d.vietos].sort((a, b) => a.x0 - b.x0); let blog = 0; for (let a = 0; a < s.length; a++) for (let b = a + 1; b < s.length && s[b].x0 < s[a].x1 - 0.01; b++) if (kertasi(s[a], s[b], 0.01)) blog++; if (blog) de('klaida', 'P-PERSIDENGIA', `${d.a.pav}: ${blog} vietų persidengia.`);
    const sn = d.vietos.filter((v) => d.sienos.some((q) => kertasi(q, v, 0.12))).length; if (sn) de('klaida', 'P-SIENA', `${d.a.pav}: ${sn} vietų kerta siena ar įranga.`);
  }
  const uzd = i.lygiai > 1 || (p.antzeminiai && !['vietos', 'saule'].includes(p.virsus)) || !p.antzeminiai;
  if (uzd) { if (i.laisvasAukstis < NORMOS.laisvas) de('klaida', 'P-AUKSTIS', `Laisvas aukštis ${sk(i.laisvasAukstis, 2)} m, reikia bent ${sk(NORMOS.laisvas)} m (${salt('parkingas_aukstis')}).`, null, { aukstis: Math.min(3.4, p.aukstis + 0.2) }); else de(i.laisvasAukstis < NORMOS.laisvasSiekis ? 'ispejimas' : 'info', 'P-AUKSTIS', `Laisvas aukštis ${sk(i.laisvasAukstis, 2)} m; mikroautobusams iki ${sk(i.laisvasAukstis - 0.2, 2)} m.`); }
  for (const q of i.rampos) { const rb = q.neuzdengta ? NORMOS.nuolydis.neuzdengta : NORMOS.nuolydis[q.tipas]; if (q.nuolydis > rb + 0.15) { de('klaida', 'P-NUOLYDIS', `Rampos nuolydis ${sk(q.nuolydis)} %, riba ${rb} % (${salt('parkingas_rampos_nuolydis')}).`, null, { nuolydis: rb }); break; } }
  if (i.rampos.length) { const g = i.rampos.reduce((a, b) => (b.nuolydis > a.nuolydis ? b : a)); de('info', 'P-RAMPA', `Rampų – ${i.rampos.length}, stačiausia ${sk(g.nuolydis)} %, plotis ${sk(g.plotis)} m.`); const zt = i.rampos.filter((q) => q.ziotis); if (zt.some((q) => !posukisTelpa(Math.min(6, i.pravaziavimas), q.ziotis))) de('klaida', 'P-POSUKIS', 'Iš skersinio pravažiavimo į rampą neįsukama.'); const Nr = duom.filter((d) => Math.abs(d.a.z) > 0.01).reduce((q, d) => q + d.vietos.length, 0), sr = i.rampos.filter((q) => q.tipas === 'sraigtas'), dvip = i.rampos[0].plotis >= 5.5, kiek = sr.length ? new Set(sr.map((q) => q.nr)).size : 1, reik = Nr <= 100 ? 1 : Nr <= 1000 ? 2 : 4, yra = kiek * (dvip ? 2 : 1); de(yra >= reik ? 'info' : 'klaida', 'P-RAMPOS', `${Nr} vietų ne žemės lygyje: reikia ${Nr <= 100 ? 'vienos vienpusės rampos' : Nr <= 1000 ? 'vienos dvipusės arba dviejų vienpusių rampų' : 'dviejų dvipusių rampų'}, yra ${kiek} ${dvip ? 'dvipus' : 'vienpus'}${kiek > 1 ? 'ės' : 'ė'} (${salt('parkingas_rampu_skaicius')}).`); }
  if (i.pravaziavimas < reikiamasPravaziavimas(i.vieta[0])) de('klaida', 'P-PRAVAZIAVIMAS', `Pravažiavimas ${sk(i.pravaziavimas, 2)} m per siauras ${sk(i.vieta[0], 2)} m pločio vietoms.`, null, { pravaziavimas: 6.5 });
  const nr = i.vietos.neigaliuju || 0, N = i.vietu, nk = neigaliujuReikia(N), nA = neigaliujuA(N);
  de(nr < nk ? (nr ? 'ispejimas' : 'klaida') : 'info', 'P-NEIGALIUJU', `Vietų žmonėms su negalia (B tipo, 3,9 × 5,2 m) – ${nr}, reikia ${nk} (${salt('neigaliuju_vietu_skaicius')}).`);
  de('info', 'P-NEIGALIUJU-A', `Iš jų mikroautobusams (A tipo, 4,9 × 8,2 m) reikia ${nA}: į ${sk(i.laisvasAukstis, 1)} m aukščio lygius jie netelpa, todėl numatyti sklype prie įėjimo – modelyje nenupiešta (${salt('neigaliuju_A_tipo_skaicius')}).`);
  if (p.pozeminiai) { const g = i.gylis; if (g > NORMOS.gylis + 0.01) de('klaida', 'P-GYLIS', `Žemiausios grindys ${sk(g)} m gylyje, riba ${NORMOS.gylis} m (${salt('parkingas_pozeminis_gylis')}).`, null, { pozeminiai: p.pozeminiai - 1 }); }
  if (m.branduoliai.length) {
    const ev = evakuacija(m, duom), g = ev.reduce((a, b) => (b.max > a.max ? b : a)), be = ev.reduce((s, q) => s + q.be, 0); if (be) de('klaida', 'P-UZDARYTA', `Nuo ${be} vietų nėra kelio iki laiptinės.`);
const bl = ev.map((q) => ({ ...q, riba: kelioRiba(q.aukstas.z, i.atviras) })).reduce((a, b) => (b.max / b.riba > a.max / a.riba ? b : a));
    de(bl.max > bl.riba ? 'klaida' : 'info', 'P-EVAKUACIJA', `${bl.aukstas.pav}: toliausias kelias iki laiptinės ${sk(bl.max)} m, riba ${bl.riba} m (${salt('parkingas_kelio_ilgis')}). Aklakelių riba – pusė šio ilgio – netikrinta.`, bl.kur); void g;
    for (const q of ev) if (q.isejimu < 2) { de('klaida', 'P-ISEJIMAI', `${q.aukstas.pav}: mažiau kaip du išėjimai.`); break; }
  }
  if (i.dumai.rusis === 'mechaninis') de('info', 'P-DUMAI', 'Uždaruose lygiuose – srautiniai ventiliatoriai, dūmų šachtos ir sprinkleriai; našumą skaičiuoja gaisrinės saugos projektuotojas.'); else if (uzd) de('info', 'P-DUMAI', 'Atviri fasadai: dūmai pasišalina natūraliai, kai dvi ilgiausios priešingos kraštinės atviros bent 50 %.');
  if (p.pozeminiai && p.ev > 0) de('info', 'P-IKROVA', 'Įkrovimas po žeme: papildomus gaisrinės saugos reikalavimus tikslinti su ugniagesiais.');
  de('info', 'P-NAUDINGUMAS', `Vienai vietai tenka ${sk(i.plotasVietai)} m² grindų.`);
  for (const q of m.pataisyta || []) if (q.kodel && !/leistinų/.test(q.kodel)) de('info', 'P-PATAISYTA', `${q.kodel}.`);
  de('info', 'P-KONSTRUKTORIUS', 'Neperžiūrėta konstruktoriaus – tik pagalbinė priemonė.');
  return r;
}
