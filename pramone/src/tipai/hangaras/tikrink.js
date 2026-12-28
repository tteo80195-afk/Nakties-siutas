// Hangaro patikros. Normų reikšmės su šaltiniu – NORMOS; be šaltinio tekste rašoma „tikslinama“.
import { MASINOS, LEKTUVAI } from '../../bendra/masinos.js';
import { viduje } from './statyklis.js';

export const NORMOS = {
  // Cg kategorija, patalpa aukštesnė kaip 6 m: riba pagal tūrį (tūkst. m³ → m). Matyta tik antriniame šaltinyje – „tikslinama“.
  evakuacijaTuris: [[15, 85], [30, 100], [50, 115], [80, 130], [Infinity, 140]],
  dokoZingsnis: 3.66, aikstele: 32, perkrova: 1, praejimas: 1.2,
};
/** Atstumai iki artimiausio išėjimo salės tinklelyje (kliūtys – stelažai, staklės, kolonos). */
export function evakuacija(m, z = 1) {
  const i = m.isvestis, V = i.vidus, nx = Math.max(2, Math.ceil((V.x1 - V.x0) / z)), ny = Math.max(2, Math.ceil((V.y1 - V.y0) / z)), uz = new Uint8Array(nx * ny), D = new Float64Array(nx * ny).fill(Infinity), dx = (V.x1 - V.x0) / nx, dy = (V.y1 - V.y0) / ny;
  // 0,13 m: tarpas tarp suglaustų stelažų (0,25 m) nėra praėjimas
  for (const k of i.kliutys) { if (k.z) continue; const a = Math.max(0, Math.round((k.x0 - 0.13 - V.x0) / dx)), b = Math.min(nx, Math.round((k.x1 + 0.13 - V.x0) / dx)), c = Math.max(0, Math.round((k.y0 - 0.13 - V.y0) / dy)), d = Math.min(ny, Math.round((k.y1 + 0.13 - V.y0) / dy)); for (let y = c; y < d; y++) for (let x = a; x < b; x++) uz[y * nx + x] = 1; }
  const kib = Array.from({ length: Math.ceil((nx + ny) * 6 / 0.5) + 4 }, () => []), deti = (c, d) => { if (d < D[c]) { D[c] = d; const k = Math.floor(d * 2); (kib[k] ||= []).push(c); } };
  for (const e of i.isejimai) { if (e.siena === undefined) continue; const x = Math.min(nx - 1, Math.max(0, Math.floor((Math.min(V.x1, Math.max(V.x0, e.t[0])) - V.x0) / dx))), y = Math.min(ny - 1, Math.max(0, Math.floor((Math.min(V.y1, Math.max(V.y0, e.t[1])) - V.y0) / dy))); if (e.biuras) continue; uz[y * nx + x] = 0; deti(y * nx + x, 0); }
  const kr = [[1, 0, dx], [-1, 0, dx], [0, 1, dy], [0, -1, dy], [1, 1, Math.hypot(dx, dy)], [1, -1, Math.hypot(dx, dy)], [-1, 1, Math.hypot(dx, dy)], [-1, -1, Math.hypot(dx, dy)]];
  for (let k = 0; k < kib.length; k++) for (const c of kib[k] || []) { const d = D[c]; if (Math.floor(d * 2) !== k) continue; const x = c % nx, y = (c / nx) | 0; for (const [a, b, l] of kr) { const xx = x + a, yy = y + b; if (xx < 0 || yy < 0 || xx >= nx || yy >= ny) continue; const q = yy * nx + xx; if (!uz[q] && !(a && b && uz[y * nx + xx] && uz[yy * nx + x])) deti(q, d + l); } }
  // siauresnis kaip 2 langeliai uždaras plyšys (tarp suglaustų stelažų) nėra patalpos dalis, kurioje galėtų būti žmogus
  const laisva = (x, y) => x >= 0 && y >= 0 && x < nx && y < ny && !uz[y * nx + x], plati = (c) => { const x = c % nx, y = (c / nx) | 0; return [[-1, -1], [1, -1], [-1, 1], [1, 1]].some(([q, w]) => laisva(x + q, y) && laisva(x, y + w) && laisva(x + q, y + w)); };
  let max = 0, kur = null, uzdaryta = 0; for (let c = 0; c < nx * ny; c++) if (!uz[c]) { if (D[c] === Infinity) { if (plati(c)) uzdaryta++; } else if (D[c] > max) { max = D[c]; kur = [V.x0 + (c % nx + 0.5) * dx, V.y0 + (((c / nx) | 0) + 0.5) * dy, i.grindys]; } }
  return { max: Math.round(max * 10) / 10, kur, uzdaryta: uzdaryta * dx * dy };
}
export function tikrink(m) {
  const r = [], p = m.param, i = m.isvestis, K = i.karkasas, de = (lygis, kodas, tekstas, vieta = null, taisyti) => r.push({ lygis, kodas, tekstas, vieta, ...(taisyti ? { taisyti: { param: taisyti } } : {}) }), sk = (v, n = 1) => (+v).toFixed(n).replace('.', ',');
  if (!K.tinka) { const b = Object.entries(K.panaudojimas).sort((a, c) => c[1] - a[1])[0]; de(b[1] > 1 ? 'klaida' : 'ispejimas', 'H-KARKASAS', `Karkasas per silpnas: ${b[0]} išnaudojimas ${Math.round(b[1] * 100)} %, įlinkis ${sk(K.ilinkis * 1000, 0)} mm (riba ${sk(K.ilinkioRiba * 1000, 0)} mm), poslinkis ${sk(K.poslinkis * 1000, 0)} mm (riba ${sk(K.poslinkioRiba * 1000, 0)} mm).`, null, p.karkasas === 'reminis' ? { karkasas: 'santvarinis' } : { zingsnis: Math.max(4.5, p.zingsnis - 1) }); }
  if (i.laisvasAukstis < p.aukstis - 0.011) de('klaida', 'H-AUKSTIS', `Laisvas aukštis ${sk(i.laisvasAukstis, 2)} m mažesnis už užduotą ${sk(p.aukstis, 2)} m.`);
  const e = evakuacija(m), turis = (i.vidus.x1 - i.vidus.x0) * (i.vidus.y1 - i.vidus.y0) * i.laisvasAukstis / 1000, riba = NORMOS.evakuacijaTuris.find((q) => turis <= q[0])[1];
  if (e.uzdaryta > 1.5) de('klaida', 'H-UZDARYTA', `${sk(e.uzdaryta, 0)} m² salės neturi kelio iki išėjimo.`);
  if (e.max > riba) de('klaida', 'H-EVAKUACIJA', `Toliausias kelias iki išėjimo ${sk(e.max)} m, riba ${riba} m (tikslinama: priklauso nuo gaisro pavojaus kategorijos).`, e.kur); else de('info', 'H-EVAKUACIJA', `Toliausias kelias iki išėjimo ${sk(e.max)} m, išėjimų ${i.isejimai.length}; riba ${riba} m (tikslinama: priklauso nuo gaisro pavojaus kategorijos).`, e.kur);
  if (i.isejimai.length < 2) de('klaida', 'H-ISEJIMAI', 'Salei reikia bent dviejų išėjimų.');
  for (const v of i.vartai) if (v.h > i.laisvasAukstis + 0.02 && p.karkasas !== 'arkinis') de('klaida', 'H-VARTAI', 'Vartai aukštesni už laisvą salės aukštį.', null, { vartuAukstis: Math.floor(i.laisvasAukstis * 4) / 4 });
  if (p.dokai && i.vartai.length === 0) de('ispejimas', 'H-IVAZIAVIMAS', 'Į salę nėra įvažiavimo krautuvui ar automobiliui – tik dokai.', null, { vartai: 'sekciniai' });
  if (!p.dokai && !i.vartai.length && p.paskirtis !== 'sportas') de('ispejimas', 'H-IVAZIAVIMAS', 'Pastatas be vartų.', null, { vartai: 'sekciniai' });
  if (p.vartai !== 'nera' && ['sandelis', 'gamykla', 'servisas'].includes(p.paskirtis) && p.vartuAukstis < MASINOS.vilkikas.d[2] + 0.2) de('ispejimas', 'H-SUNKVEZIMIS', `Vartų aukštis ${sk(p.vartuAukstis, 2)} m – 4 m aukščio sunkvežimis neįvažiuos.`, null, { vartuAukstis: 4.5 });
  if (i.dokai.length > 1) { const y = [...i.dokai].sort((a, b) => a - b); let mn = Infinity; for (let k = 1; k < y.length; k++) mn = Math.min(mn, y[k] - y[k - 1]); if (mn < NORMOS.dokoZingsnis) de('klaida', 'H-DOKAI', `Tarp dokų ašių ${sk(mn, 2)} m – sunkvežimiams per ankšta.`); }
  if (p.dokai && p.aikstele < NORMOS.aikstele) de('ispejimas', 'H-AIKSTE', `Aikštės gylis ${p.aikstele} m: 16,5 m vilkikui atbuline eiga patogiau nuo ${NORMOS.aikstele} m (tikslinama).`, null, { aikstele: 35 });
  if (p.paskirtis === 'angaras') {
    if (!i.lektuvai.length) de('ispejimas', 'H-LEKTUVAS', 'Pro šiuos vartus netelpa nė vienas numatytas orlaivis.', null, { vartai: 'lektuvu', vartuPuse: 'galas', vartuPlotis: 14, vartuAukstis: 3.5 });
    else { const l = i.lektuvai[0], t = LEKTUVAI.indexOf(l.m); void t; de('info', 'H-LEKTUVAS', `Telpa: ${i.lektuvai.length} × ${MASINOS[l.m].pav} (sparnai ${sk(l.pl)} m, uodega ${sk(l.h)} m); vartai ${sk(p.vartuPlotis)} × ${sk(p.vartuAukstis)} m.`); }
  }
  if (p.kranas !== '0') for (const k of i.kranai) de('info', 'H-KRANAS', `${p.kranas} t kranas: tarpatramis ${sk(k.L)} m, kablys iki ${sk(k.kablys)} m virš grindų. Tarpai tikslinami pagal gamintoją.`);
  if (i.paletes) de('info', 'H-PALETES', `Paletinių vietų: ${i.paletes}.`);
  if (['gamykla', 'servisas', 'sportas'].includes(p.paskirtis) && i.naturaliSviesa < 3) de('ispejimas', 'H-SVIESA', `Šviesai laidžių angų – ${sk(i.naturaliSviesa)} % grindų ploto; nuolatinei darbo vietai mažai (tikslinama).`, null, { stoglangiai: 'juostos' });
  if (p.siena === 'skarda' && p.priestatas) de('ispejimas', 'H-SILTINIMAS', 'Salė nešildoma – siena tarp biurų ir salės turi būti šiltinta atskirai.');
  // zonų ir elementų vidinė darna
  for (const z of m.zonos) { const a = m.aukstai.find((q) => q.id === z.aukstas); if (!a) { de('klaida', 'H-ZONA', `Patalpa „${z.pav}“ be aukšto.`); continue; } const c = z.kontura.reduce((s, q) => [s[0] + q[0] / z.kontura.length, s[1] + q[1] / z.kontura.length], [0, 0]); if (!viduje(c[0], c[1], a.kontura)) de('klaida', 'H-ZONA', `Patalpa „${z.pav}“ už aukšto ribų.`, c); }
  for (const q of m.pataisyta || []) if (q.kodel && !/leistinų/.test(q.kodel)) de('info', 'H-PATAISYTA', `${q.kodel}.`);
  de('info', 'H-KONSTRUKTORIUS', 'Neperžiūrėta konstruktoriaus – tik pagalbinė priemonė.');
  return r;
}
