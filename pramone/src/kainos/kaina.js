// Sąmata: kiekis × (bazinė kaina × rinka 1,10 × priedai). Vieneto kaina ir eilutės suma suapvalinamos VIENĄ kartą čia –
// ekranas, PDF ir CSV rodo tas pačias suapvalintas reikšmes, todėl kiekis × kaina visur duoda tą pačią sumą.
import { kainynas, SKYRIAI, LYGIAI, RINKA, PVM, RANGOVAS, statybvietesDalis, BETONO_PRIEDAS, aukscioK, AUKSCIO_SKYRIAI, NEISKAICIUOTA, pagrindas } from './kainynas.js';
import { SALTINIAI } from './saltiniai.js'; import { etalonai } from './etalonai.js';
const c = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
export const lygioNr = (l) => { const i = LYGIAI.findIndex((x) => x[0] === l); return i < 0 ? 1 : i; };

export function vienetoKaina(kodas, variantas, li, aukstu) {
  const p = kainynas[kodas]; if (!p) return null;
  let k = p.k[li], dal = [`bazinė ${k}`]; const kl = variantas && /^C(\d+)/.exec(variantas);
  if (p.klase && kl && +kl[1] > 30) { const d = (+kl[1] - 30) * BETONO_PRIEDAS; k += d; dal.push(`+ ${c(d)} už ${variantas}`); }
  const ak = AUKSCIO_SKYRIAI.has(p.sk) ? aukscioK(aukstu) : 1; k *= RINKA * ak; dal.push(`× ${RINKA} rinka`); if (ak > 1) dal.push(`× ${ak.toFixed(3)} aukštis`);
  return { kaina: c(k), kaip: dal.join(' ') };
}

function lygis(kiekiai, li, aukstu) {
  const eil = []; const S = { saltinis: 0, isvestine: 0, prielaida: 0 }; let s = 0;
  for (const q of kiekiai) {
    const p = kainynas[q.kodas]; if (!p) { eil.push({ ...q, vntKaina: null, suma: null, skyrius: 'ira', bukle: 'nera', pastaba: 'Įkainio nėra – į sumą neįeina' }); continue; }
    if (p.neiskaiciuota) { eil.push({ kodas: q.kodas, pav: q.pav, kiekis: q.kiekis, vnt: q.vnt, is: q.is, vntKaina: null, suma: null, skyrius: p.sk, bukle: 'neiskaiciuota', pastaba: 'Neįskaičiuota į statybos kainą' }); continue; }
    const v = vienetoKaina(q.kodas, q.variantas, li, aukstu), suma = c(q.kiekis * v.kaina); const [bk0, sal, pagr] = pagrindas(q.kodas, li), Q = SALTINIAI[sal], bk = Q && !Q.ok ? 'prielaida' : bk0; s += suma; S[bk] += suma;
    eil.push({ kodas: q.kodas, variantas: q.variantas, pav: q.pav, kiekis: q.kiekis, vnt: q.vnt, vntKaina: v.kaina, suma, skyrius: p.sk, kaip: v.kaip, kas: Array.isArray(p.kas) ? p.kas[li] : p.kas, bukle: bk, saltinis: Q ? Q.trumpai + (Q.ok ? '' : ' – prielaida, tikslinama (šaltinis nepatikrintas)') : 'prielaida – tikslinama', pagrindimas: pagr, url: Q?.url || null, kiekioSaltinis: q.saltinis, kiekioFormule: q.formule, kiekioPrielaida: q.prielaida, is: q.is });
  }
  s = c(s); const dl = statybvietesDalis(aukstu), sv = c(s * dl), rg = c((s + sv) * RANGOVAS), pr = (x) => (x * 100).toLocaleString('lt-LT', { maximumFractionDigits: 2 }) + ' %', N = (kodas, pav, suma, kaip, kas, f) => { const [bk, sal, pagr] = pagrindas(kodas, li), Q = SALTINIAI[sal]; S[bk] += suma; eil.push({ kodas, pav, kiekis: 1, vnt: 'kompl', vntKaina: suma, suma, skyrius: 'svt', kaip, kas, bukle: bk, saltinis: Q ? Q.trumpai : 'prielaida – tikslinama', pagrindimas: pagr, url: Q?.url || null, kiekioSaltinis: 'sąmata', kiekioFormule: f, is: [] }); };
  N('SVT', 'Statybvietė, kranai ir draudimas', sv, `${pr(dl)} tiesioginių darbų`, 'laikini statiniai, kranai, aptvėrimas, sauga', `tiesioginiai darbai × ${pr(dl)}`); N('GEN', 'Rangovo pridėtinės išlaidos ir pelnas', rg, `${pr(RANGOVAS)} darbų su statybviete`, 'darbų vadovai, administracija, pelnas; tai ne rezervas', `(darbai + statybvietė) × ${pr(RANGOVAS)}`);
  const be = c(s + sv + rg), pvm = c(be * PVM), d = (x) => (be ? x / be : 0); return { eilutes: eil, sumaBePvm: be, pvm, suma: c(be + pvm), kilme: { saltinis: d(S.saltinis), isvestine: d(S.isvestine), prielaida: d(S.prielaida) } };
}

export function kaina(kiekiai, { bendras, aukstu, lygis: pas, ap, vietos }) {
  const visi = LYGIAI.map(([id, pav], i) => ({ id, pav, ...lygis(kiekiai, i, aukstu) })), li = lygioNr(pas), a = visi[li], uz = (x) => (bendras > 0 ? c(x / bendras) : 0);
  const skyriai = SKYRIAI.map(([id, pav]) => ({ id, pav, suma: c(a.eilutes.reduce((s, e) => s + (e.skyrius === id ? e.suma || 0 : 0), 0)) })).filter((x) => x.suma > 0);
  return {
    suma: a.suma, sumaBePvm: a.sumaBePvm, pvm: a.pvm, uzM2: uz(a.suma), uzM2BePvm: uz(a.sumaBePvm), plotas: bendras, eilutes: a.eilutes, skyriai, lygis: a.id, lygioPav: a.pav,
    lygiai: visi.map((v) => ({ id: v.id, pav: v.pav, suma: v.suma, sumaBePvm: v.sumaBePvm, uzM2: uz(v.suma), uzM2BePvm: uz(v.sumaBePvm) })),
    kilme: a.kilme, prielaiduDalis: a.kilme.prielaida, etalonas: etalonai(ap, a.sumaBePvm, bendras, vietos, ap?.tipas), neiskaiciuota: NEISKAICIUOTA, valiuta: 'EUR',
    pastaba: 'Rinkos kaina: bazinė kaina +10 %. Rezervo eilutės nėra. Neperžiūrėta specialisto – tik pagalbinė priemonė.',
  };
}
