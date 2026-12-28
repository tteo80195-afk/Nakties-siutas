// Trukmė etapais iš tų pačių kiekių. Be animacijos ir be simuliatoriaus. Spartos – prielaidos, tikslinamos rangovo.
import { trukmiuPalyginimas } from './etalonai.js';
const f = (x, d = 1) => x.toLocaleString('lt-LT', { maximumFractionDigits: d }); const D_MEN = 21; // darbo dienos per mėnesį
export function trukme(kiekiai, ap) {
  const q = (...k) => kiekiai.filter((x) => k.includes(x.kodas)).reduce((s, x) => s + x.kiekis, 0), et = [], pram = ['sandelis', 'gamyba', 'hangaras'].reduce((s, k) => s + (ap.zKat[k]?.S || 0), 0), vid = ap.bendras - (ap.zKat.parkingas?.S || 0), pilna = Math.max(0, vid - pram);
  const E = (id, pav, pr, d, formule, dydziai) => { if (!(d > 0)) return pr; const pradzia = Math.round(pr / D_MEN * 10) / 10, men = Math.max(0.1, Math.round(d / D_MEN * 10) / 10); et.push({ id, pav, pradzia, men, pabaiga: Math.round((pradzia + men) * 10) / 10, dienos: Math.round(d), formule, dydziai, bukle: 'prielaida' }); return pr + d; };
  const didelis = ap.bendras > 5000;
  let t = E('paruosimas', 'Statybvietės paruošimas', 0, didelis ? 21 : 10, didelis ? '21 d. (> 5000 m²)' : '10 d.', []);
  const kas = q('ZEM-KAS'), kd = kas / Math.min(1200, Math.max(200, kas / 30)); const spr = q('ZEM-SPR') / 70;
  t = E('kasimas', 'Iškasos sutvirtinimas ir kasimas', t, kd + spr * 0.6, 't = V / sparta + 0,6·A / 70', [['V', f(kas, 0) + ' m³'], ['A sutvirtinimo', f(q('ZEM-SPR'), 0) + ' m²']]);
  const pol = q('POL-GRE'), pam = q('BET-PAM'), gr = Math.max(1, Math.min(6, Math.ceil(pol / 1500)));
  t = E('pamatai', 'Poliai ir pamatai', t, pol / (30 * gr) + Math.max(8, pam / Math.min(900, Math.max(90, pam / 20))), 't = Vpolių / (30·n) + Vpamatų / s', [['Vpolių', f(pol, 0) + ' m³'], ['n', gr + ' gręžimo įrenginiai'], ['Vpamatų', f(pam, 0) + ' m³'], ['s', f(Math.min(900, Math.max(90, pam / 20)), 0) + ' m³ per dieną']]);
  if (ap.nPoz) { const Ap = ap.pozeminis / ap.nPoz, kp = Math.min(4, Math.max(1, Math.ceil(Ap / 1500))); t = E('pozeminis', 'Požeminiai aukštai', t, ap.nPoz * Math.max(12, Ap / (70 * kp)), 't = n·max(12; A / (70·b))', [['n', String(ap.nPoz)], ['A aukšto', f(Ap, 0) + ' m²'], ['b', kp + ' brigados (viena – 1 500 m², ne daugiau 4)']]); }
  // Karkasas: betono ciklas ir plieno montavimas eina kartu, lemia lėtesnis. Kranų ir brigadų daugėja su aukšto plotu; keli bokštai statomi vienu metu.
  const pl = q('PLI-KON', 'PLI-SAN'), nPl = ap.plokVirs || ap.nVirs, korp = Math.max(1, nPl / Math.max(1, ap.nVirs)), tipA = ap.virsZemes / Math.max(1, nPl), bet = q('BET-PER') + q('SUR-PER') * 0.15 > 1 && tipA > 0;
  const kr = Math.min(4, Math.max(1, Math.ceil(tipA / 700))), cikl = Math.max(7, tipA / (110 * kr)), hale = ap.nVirs <= 3, kran = Math.min(4 * Math.ceil(korp - 1e-6), Math.max(1, Math.ceil(hale ? (ap.uzstatymas || 0) / 3000 : tipA * korp / 1000))), sP = hale ? 6 : 11;
  const dBet = ap.nVirs * (bet ? cikl : 4), dPl = pl / (sP * kran), dk = Math.max(dBet, dPl), t0 = t, plLemia = dPl > dBet;
  t = E('karkasas', 'Antžeminis karkasas', t, dk, `t = max(${bet ? 'n·max(7; A / (110·b))' : 'n·4'}; m / (${sP}·k))`, [['n', ap.nVirs + ' aukštai'], ...(bet ? [['A', f(tipA, 0) + ' m² aukštas'], ['b', kr + ' brigados'], ['ciklas', f(cikl) + ' d. aukštui']] : []), ...(korp > 1.05 ? [['korpusai', 'statomi vienu metu']] : []), ...(pl > 1 ? [['m', f(pl, 0) + ' t plieno'], ['k', kran + (kran === 1 ? ' kranas' : ' kranai')], ['sparta', hale ? '6 t per dieną kranui (halė) – prielaida' : '11 t per dieną kranui (SCI P-EP35: 10–12 t)']] : []), ['lemia', plLemia ? 'plieno montavimas' : 'perdangų ciklas']]);
  if (plLemia && !hale) Object.assign(et.at(-1), { saltinis: 'SCI P-EP35, „Installation rates“', url: 'https://www.steelconstruction.info/images/4/4a/SCI_EP35.pdf' });
  const Af = ap.visasFas, bf = Math.max(1, Math.min(Math.max(5, Math.round(nPl / 6)), Math.ceil(Af / 4000))), fPr = t0 + dk * (ap.nVirs > 5 ? 0.3 : 0.8), fd = Math.max(8, Af / (45 * bf)), fEnd = Math.max(fPr + fd, t + (ap.nVirs > 5 ? 15 : 0));
  if (Af > 1 && !ap.aikstele) E('fasadas', 'Fasadai, langai ir vartai', fPr, fEnd - fPr, 't = A / (45·b), baigiama po karkaso', [['A', f(Af, 0) + ' m²'], ['b', bf + ' brigados']]);
  const sEnd = t + Math.max(5, ap.stogas / 110); if (ap.stogas > 1 && !ap.aikstele) E('stogas', 'Stogas', t, sEnd - t, 't = A / 110', [['A', f(ap.stogas, 0) + ' m²']]);
  const bi = Math.max(1, Math.min(Math.max(10, Math.round(nPl * 0.6)), Math.ceil(ap.bendras / 4000))), iPr = t0 + dk * (ap.nVirs > 5 ? 0.35 : 0.9), idd = Math.max(15, (pilna * 0.55 + pram * 0.15 + (ap.bendras - vid) * 0.12) / (10 * bi)), iEnd = Math.max(iPr + idd, sEnd + 15);
  E('inzinerija', 'Inžinerinės sistemos ir liftai', iPr, iEnd - iPr, 't = (0,55·A + 0,15·Apram + 0,12·Aparkingo) / (10·b)', [['A', f(pilna, 0) + ' m²'], ['Apram', f(pram, 0) + ' m²'], ['Aparkingo', f(ap.bendras - vid, 0) + ' m²'], ['b', bi + ' brigados']]);
  const ba = Math.max(1, Math.min(Math.max(12, Math.round(nPl * 0.8)), Math.ceil(vid / 3000))), prA = vid > 0 ? (pilna * 0.7 + pram * 0.1) / vid : 0, aPr = Math.max(iPr + (iEnd - iPr) * 0.35, t0 + dk * 0.5), ad = Math.max(8, vid * prA / (10 * ba)), aEnd = Math.max(aPr + ad, iEnd + 5, fEnd + 10);
  if (vid > 0) E('apdaila', 'Vidaus apdaila', aPr, aEnd - aPr, 't = k·A / (10·b)', [['A', f(vid, 0) + ' m²'], ['k', f(prA, 2)], ['b', ba + ' brigados']]);
  const g = Math.max(vid > 0 ? aEnd : 0, fEnd, iEnd, sEnd); E('aplinka', 'Aplinkos sutvarkymas', Math.max(0, g - 20), 20 + Math.min(20, q('APL-DAN') / 250), 't = 20 + A dangų / 250', [['A dangų', f(q('APL-DAN'), 0) + ' m²']]);
  E('pridavimas', 'Derinimas, bandymai ir užbaigimas', g, 15 + Math.min(45, ap.bendras / 1000), 't = 15 + A / 1000 (≤ 60 d.)', [['A', f(ap.bendras, 0) + ' m²']]);
  const men = Math.max(...et.map((x) => x.pabaiga));
  return { men: Math.round(men * 10) / 10, etapai: et, palyginimas: trukmiuPalyginimas(ap), pastaba: 'Spartos ir brigadų skaičius – prielaida, tikslinama rangovo grafike. Projektavimas ir leidimai neįskaičiuoti.' };
}
