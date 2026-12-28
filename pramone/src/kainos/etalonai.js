// Palyginimas su tikrais objektais: ne kalibruoja sumos, o parodo, ar ji patenka į žinomų projektų ribas.
import { SALTINIAI } from './saltiniai.js';
const R = { // [šaltinis, matas, pastaba]
  biurai: [['M2-BIURAI-SAVARZELE', 'm2', 'visa investicija; pav:Verslo centras „Sąvaržėlė“, Vilnius'], ['biurai-13a-talinas-merko', 'm2', '13 aukštų, be PVM'], ['de-biurai', 'm2de', ''], ['varso-tower-m2', 'm2', '53 aukštai, visa projekto kaina su sklypu ir projektavimu']],
  butai: [['socialinis-bustas-talinas', 'm2', 'už naudingą plotą'], ['daugiabutis-ranga-vilnius', 'm2', 'be vidaus įrengimo'], ['nuomos-namas-kuressaare', 'm2', 'už naudingą plotą']],
  parkingas: [['parkingas-talinas-d-vieta', 'vieta', '2020 m.'], ['parkingas-talinas-oro-uostas-vieta', 'vieta', '2017 m.'], ['parkingas-pozeminis-klaipeda-vieta', 'vieta', 'požeminis, su aikšte – viršutinė riba']],
  pramone: [['M2-SANDELIS-YIT-2026', 'm2', 'projekto vertė; pav:„YIT Lietuva“ sandėlis, Kaunas'], ['M2-SANDELIS-FREDA', 'm2', 'senesnis projektas; pav:„Freda IV“ sandėlis, Kaunas'], ['terminalas-venipak-vilnius', 'm2', 'visa investicija'], ['sandelis-komplektas-lt', 'm2', 'tik karkasas su atitvaromis']],
  pirtis: [['KAIN-BASEINAS-LENTVARIS', 'm2', 'visa projekto vertė; pav:Lentvario sporto centras su baseinu'], ['sporto-centras-baseinas-kretinga', 'm2', '2023 m.'], ['baseinas-pl-41793', 'm2', ''], ['baseinas-pl-dzialdowo', 'm2', 'už naudingą plotą'], ['sportas-baseinas-rudamina', 'm2', 'planuojama']],
};
export function etalonai(ap, be, bendras, vt = 0) {
  if (!ap || !(bendras > 0)) return null; const z = ap.zKat, S = (...k) => k.reduce((s, q) => s + (z[q]?.S || 0), 0);
  const tip = S('parkingas') > bendras * 0.7 ? 'parkingas' : S('sandelis', 'gamyba', 'hangaras') > bendras * 0.5 ? 'pramone' : S('butas') > bendras * 0.35 ? 'butai' : S('baseinas', 'sauna', 'garine') > 0 ? 'pirtis' : 'biurai';
  const eil = R[tip].map(([k, m, past]) => { const q = SALTINIAI[k]; if (!q) return null; const v = m === 'm2de' ? 2006 : q.kaina; const [pst, mp] = past.split(/;? ?pav:/); return { pav: mp || q.pav, reiksme: v, vnt: m === 'vieta' ? '€/vieta' : '€/m²', saltinis: q.trumpai, url: q.url, sutikrinta: !!q.ok, pastaba: m === 'm2de' ? 'perskaičiuota iš 2010 m. rodiklio 1040 €/m² į 2026 m. kainas, su PVM' : pst, musu: m === 'vieta' ? (vt ? be / vt : null) : be / bendras }; }).filter(Boolean);
  return { tipas: tip, eilutes: eil, pastaba: 'Palyginimui, be PVM. Objektų apimtis, metai ir plotų matavimas skiriasi.' };
}
