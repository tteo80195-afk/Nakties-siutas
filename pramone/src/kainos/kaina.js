// Sąmata: kiekis × (bazinė kaina × rinka 1,10 × priedai). Vieneto kaina ir eilutės suma suapvalinamos VIENĄ kartą čia –
// ekranas, PDF ir CSV rodo tas pačias suapvalintas reikšmes, todėl kiekis × kaina visur duoda tą pačią sumą.
import { kainynas, SKYRIAI, LYGIAI, RINKA, PVM, STATYBVIETE, BETONO_PRIEDAS, aukscioK, NEISKAICIUOTA } from './kainynas.js';
import { SALTINIAI } from './saltiniai.js';
const c = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
export const lygioNr = (l) => { const i = LYGIAI.findIndex((x) => x[0] === l); return i < 0 ? 1 : i; };

export function vienetoKaina(kodas, variantas, li, aukstu) {
  const p = kainynas[kodas]; if (!p) return null;
  let k = p.k[li], dal = [`bazinė ${k}`]; const kl = variantas && /^C(\d+)/.exec(variantas);
  if (p.klase && kl && +kl[1] > 30) { const d = (+kl[1] - 30) * BETONO_PRIEDAS; k += d; dal.push(`+ ${c(d)} už ${variantas}`); }
  const ak = p.auk ? aukscioK(aukstu) : 1; k *= RINKA * ak; dal.push(`× ${RINKA} rinka`); if (ak > 1) dal.push(`× ${ak.toFixed(3)} aukštis`);
  return { kaina: c(k), kaip: dal.join(' ') };
}

function lygis(kiekiai, li, aukstu) {
  const eil = []; let s = 0, prie = 0;
  for (const q of kiekiai) {
    const p = kainynas[q.kodas]; if (!p) { eil.push({ ...q, vntKaina: null, suma: null, skyrius: 'ira', bukle: 'nera', pastaba: 'Įkainio nėra – į sumą neįeina' }); continue; }
    if (p.neiskaiciuota) { eil.push({ kodas: q.kodas, pav: q.pav, kiekis: q.kiekis, vnt: q.vnt, is: q.is, vntKaina: null, suma: null, skyrius: p.sk, bukle: 'neiskaiciuota', pastaba: 'Neįskaičiuota į statybos kainą' }); continue; }
    const v = vienetoKaina(q.kodas, q.variantas, li, aukstu), suma = c(q.kiekis * v.kaina); s += suma; if (p.bukle === 'prielaida') prie += suma;
    eil.push({ kodas: q.kodas, variantas: q.variantas, pav: q.pav, kiekis: q.kiekis, vnt: q.vnt, vntKaina: v.kaina, suma, skyrius: p.sk, kaip: v.kaip, kas: Array.isArray(p.kas) ? p.kas[li] : p.kas, bukle: p.bukle, saltinis: SALTINIAI[p.sal]?.trumpai || (p.bukle === 'prielaida' ? 'prielaida – tikslinama' : p.sal), url: SALTINIAI[p.sal]?.url || null, kiekioSaltinis: q.saltinis, kiekioFormule: q.formule, kiekioPrielaida: q.prielaida, is: q.is });
  }
  s = c(s); const sv = c(s * STATYBVIETE);
  eil.push({ kodas: 'SVT', pav: 'Statybvietė, kranai, valdymas ir draudimas', kiekis: 1, vnt: 'kompl', vntKaina: sv, suma: sv, skyrius: 'svt', kaip: `${STATYBVIETE * 100} % tiesioginių darbų`, kas: 'laikini statiniai, kranai, aptvėrimas, sauga', bukle: 'prielaida', saltinis: 'prielaida – tikslinama', url: null, kiekioSaltinis: 'sąmata', kiekioFormule: 'tiesioginių darbų suma × 9 %', is: [] });
  const be = c(s + sv), pvm = c(be * PVM); return { eilutes: eil, sumaBePvm: be, pvm, suma: c(be + pvm), prielaiduDalis: s ? prie / s : 0 };
}

export function kaina(kiekiai, { bendras, aukstu, lygis: pas, etalonas }) {
  const visi = LYGIAI.map(([id, pav], i) => ({ id, pav, ...lygis(kiekiai, i, aukstu) })), li = lygioNr(pas), a = visi[li], uz = (x) => (bendras > 0 ? c(x / bendras) : 0);
  const skyriai = SKYRIAI.map(([id, pav]) => ({ id, pav, suma: c(a.eilutes.reduce((s, e) => s + (e.skyrius === id ? e.suma || 0 : 0), 0)) })).filter((x) => x.suma > 0);
  return {
    suma: a.suma, sumaBePvm: a.sumaBePvm, pvm: a.pvm, uzM2: uz(a.suma), uzM2BePvm: uz(a.sumaBePvm), plotas: bendras, eilutes: a.eilutes, skyriai, lygis: a.id, lygioPav: a.pav,
    lygiai: visi.map((v) => ({ id: v.id, pav: v.pav, suma: v.suma, sumaBePvm: v.sumaBePvm, uzM2: uz(v.suma), uzM2BePvm: uz(v.sumaBePvm) })),
    prielaiduDalis: a.prielaiduDalis, etalonas: etalonas || null, neiskaiciuota: NEISKAICIUOTA, valiuta: 'EUR',
    pastaba: 'Rinkos kaina: bazinė kaina +10 %. Rezervo eilutės nėra. Neperžiūrėta specialisto – tik pagalbinė priemonė.',
  };
}
