// Liftai: vienas skaičiavimas visam konfigūratoriui. Jei tipas pateikia liftų grupes (skaiciavimai.liftai) – rodomos jos,
// kitaip tos pačios bendros funkcijos (src/bendra/liftai-laiptai.js) su tuo pačiu žmonių tankiu ir srauto tikslais.
import { raktas } from './matas.js';
import { parinkLiftus, daugiabucioLiftai, greitisPagalAuksti, SRAUTAI, KABINOS } from '../bendra/liftai-laiptai.js';

const DALIS = { biurai: 0.72, viesbutis: 0.66, butai: 0.66 };     // naudinga ploto dalis žmonių skaičiui – kaip bokšto tipe
const sv = (x, z = 1) => x.toLocaleString('lt-LT', { maximumFractionDigits: z }), linksnis = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'liftas' : n % 10 === 0 || (n % 100 > 10 && n % 100 < 20) ? 'liftų' : 'liftai');

/** Grąžina { liftu, grupes:[{ pav, n, greitis, kg, intervalas, dalis, tikslas, pakanka, stoteles }], reik, gaisriniai, saltinis }. */
export function liftuSuvestine(m, ap, liftu) {
  const virs = ap.aukstai.filter((o) => o.nr >= 0), n = ap.nVirs || virs.length, tikros = (m.skaiciavimai?.liftai || []).filter((g) => g.liftu > 0 && g.intervalas > 0);
  if (tikros.length) {
    const kel = tikros.reduce((s, g) => s + g.liftu, 0), gaisriniai = Math.max(0, liftu - kel), v = Math.max(...tikros.map((g) => g.greitis));
    return { saltinis: 'modelis', liftu: kel + gaisriniai, gaisriniai, vGaisr: Math.min(v, 2.5), reik: tikros.some((g) => !g.pakanka) ? null : kel, pakanka: tikros.every((g) => g.pakanka),
      grupes: tikros.map((g) => ({ id: g.id, pav: `${g.nuo}–${g.iki} a.`, n: g.liftu, greitis: g.greitis, kg: g.kabina, zmones: g.zmones, rtt: g.rtt, intervalas: g.intervalas, dalis: g.dalis, tikslas: g.tikslas, pakanka: g.pakanka, stoteles: g.iki - Math.max(1, g.nuo) + 1 + (g.nuo > 1 ? 1 : 0) })) };
  }
  // Vyraujanti paskirtis pagal plotą: srauto metodas taikomas biurams ir viešbučiui, namui – STR lentelė, kitiems – ploto rodiklis
  const S = (k) => ap.zKat[k]?.S || 0, viesb = ap.zonos.some((z) => z.k === 'butas' && /viesb/.test(raktas(z.z.paskirtis + ' ' + z.pav))), gyv = S('butas') > S('biuras') && !viesb, pramone = Math.max(S('biuras'), S('butas')) < ap.bendras * 0.25;
  const br = Math.max(1, (m.branduoliai || []).filter((b) => b.liftai > 0).length), v = greitisPagalAuksti(virs.at(-1)?.z || 1);
  const visi = (kg, reik, kita = {}) => ({ saltinis: 'skaiciavimas', liftu, gaisriniai: 0, reik, grupes: liftu || reik ? [{ id: '', pav: 'visi aukštai', n: liftu || (n >= 4 ? reik : 0), greitis: v, kg, stoteles: ap.aukstai.length }] : [], ...kita });
  if (gyv) { const L = n > 4 ? daugiabucioLiftai(n).liftu * br : 0; return visi(KABINOS[n >= 10 ? 1 : 0].kg, L, { pagalNorma: true, laiptiniu: br, pakanka: !L || liftu >= L }); }
  if (pramone || n < 2) return visi(1000, n > 3 && !liftu ? Math.max(1, Math.ceil(ap.bendras / 8000)) : 0, { pakanka: true });
  const pask = viesb && S('butas') > S('biuras') ? 'viesbutis' : 'biurai', T = SRAUTAI[pask];
  // keli bokštai greta: to paties lygio aukštai – vienas sustojimas, žmonės dalijami bokštų branduoliams
  const lyg = []; for (const o of virs) { const q = lyg.find((x) => Math.abs(x.z - o.z) < 0.6); if (q) q.S += o.S; else lyg.push({ nr: o.nr, z: o.z, h: o.h, S: o.S }); } lyg.sort((a, b) => a.z - b.z);
  const aukstai = lyg.slice(1).map((o, i) => ({ nr: i + 1, z: o.z, h: o.h, zmones: (o.S * DALIS[pask]) / T.m2Zm / br }));
  const P = parinkLiftus([{ paskirtis: pask, aukstai }]), reik = P.viso * br, k = liftu ? liftu / reik : 1;
  const grupes = P.grupes.map((g) => ({ id: g.id, pav: `${g.nuo}–${g.iki} a.`, n: g.liftu * br * k, greitis: g.greitis, kg: g.kabina.kg, zmones: g.zmones * br, rtt: g.rtt, intervalas: g.rtt / (g.liftu * k), dalis: g.dalis * k, tikslas: g.tikslas, stoteles: g.aukstai.length + 1 }));
  for (const g of grupes) g.pakanka = g.intervalas <= g.tikslas.intervalas + 0.05 && g.dalis >= g.tikslas.dalis - 5e-4;
  return { saltinis: 'skaiciavimas', liftu, gaisriniai: 0, reik, grupes, paskirtis: T.pav, pakanka: grupes.every((g) => g.pakanka), talpos: grupes.every((g) => g.dalis >= g.tikslas.dalis - 5e-4) };
}
export const liftuTekstas = (n) => `${sv(n, 0)} ${linksnis(n)}`;
