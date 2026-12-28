// Santvarų strypų parinkimas: kiekvienam strypui – profilis pagal jėgą iš tos pačios konstrukcijų patikros, kurią mato naudotojas.
import { profilis } from '../../statybininkas/profiliai.js';
import { konstrukcija, plienoKlupdymas } from '../../statybininkas/konstrukcija.js';

export const EILE = [[250, 12], [300, 12], [300, 20], [400, 20], [400, 30], [500, 30], [500, 47], [600, 50], [600, 70], [700, 70], [800, 80], [900, 90]];
const vardas = ([b, t]) => `SHS${b}x${t}`, ATSARGA = 0.75;
export const santvaruStrypai = (m) => m.elementai.filter((e) => e.rusis === 'santvara' && e.meta?.konsoles && e.profilis);
const ilgis = (e) => Math.hypot(...[0, 1, 2].map((i) => e.kelias[0][i] - e.kelias[1][i])), nrd = (pav, L) => plienoKlupdymas(profilis(pav), L).Nb;

/** Konstrukcijų patikra ir kiekvieno strypo jėga, kN (gniuždymo atsarga): patikros metu profiliai laikinai pavadinami skirtingai, kad rezultatas būtų kiekvienam atskirai. */
export function patikraSuJegomis(m, ap) {
  const E = santvaruStrypai(m); if (!E.length) return { K: konstrukcija(m, ap), E, N: [] };
  const buvo = E.map((e) => e.profilis); let K; try { E.forEach((e, i) => { const [b, t] = buvo[i].slice(3).split('x'); e.profilis = `SHS${(+b + i * 1e-5).toFixed(5)}x${t}`; }); K = konstrukcija(m, ap); } finally { E.forEach((e, i) => { e.profilis = buvo[i]; }); }
  const U = new Map(); for (const q of K.elementai) if (q.rusis === 'santvara') for (const id of q.is) U.set(id, Math.max(U.get(id) || 0, q.isnaudojimas || 0));
  return { K, E, N: E.map((e) => (U.get(e.id) || 0) * nrd(e.profilis, ilgis(e))) };
}
/** Naujos eilės vietos strypams arba null, kai visi tinka. `dabar` – esamos vietos (null – pirmas parinkimas, po jo profiliai tik storinami). */
export function parink({ E, N }, dabar) {
  let keista = !dabar; const nauji = E.map((e, i) => { const L = ilgis(e); if (dabar && N[i] <= nrd(vardas(EILE[dabar[i]]), L) * 0.995) return dabar[i]; keista = true; let k = EILE.findIndex((s) => nrd(vardas(s), L) * ATSARGA >= N[i]); if (k < 0) k = EILE.length - 1; return dabar ? Math.max(Math.min(dabar[i] + 1, EILE.length - 1), k) : k; });
  return keista && !(dabar && nauji.every((k, i) => k === dabar[i])) ? nauji : null;
}
export function pritaikykStrypus(m, vietos) { santvaruStrypai(m).forEach((e, i) => { e.profilis = vardas(EILE[vietos[i]] || EILE.at(-1)); }); }
