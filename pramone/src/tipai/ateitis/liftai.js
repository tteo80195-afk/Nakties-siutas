// Liftų grupės pagal tikrus branduolius: kiekvienas branduolys aptarnauja tik savo bokšto ar bloko aukštus.
// Skaičiuoja bendra formulė (src/bendra/liftai-laiptai.js) su tuo pačiu žmonių tankiu kaip kitų tipų.
import { parinkLiftus, liftuGrupe, SRAUTAI } from '../../bendra/liftai-laiptai.js';
import { plotas } from './formos.js';

const DALIS = { biurai: 0.72, viesbutis: 0.66 }; // naudinga ploto dalis žmonių skaičiui – kaip bokšto tipe
const viduj = ([x, y], k) => { let r = false; for (let i = 0, j = k.length - 1; i < k.length; j = i++) if (k[i][1] > y !== k[j][1] > y && x < (k[j][0] - k[i][0]) * (y - k[i][1]) / (k[j][1] - k[i][1]) + k[i][0]) r = !r; return r; };

export function liftuGrupes(K, p) {
  const pask = p.paskirtis === 'viesbutis' ? 'viesbutis' : 'biurai', T = SRAUTAI[pask], br = K.branduoliai.filter((b) => b.liftai > 0), vid = (b) => b.kontura.reduce((s, q) => [s[0] + q[0] / b.kontura.length, s[1] + q[1] / b.kontura.length], [0, 0]);
  const tarn = new Map(br.map((b) => [b, []])); for (const a of K.aukstai) { if (a.nr < 2) continue; const B = br.filter((b) => a.nr <= b.iki && viduj(vid(b), a.kontura) && !(a.skyles || []).some((s) => viduj(vid(b), s))), S = Math.abs(plotas(a.kontura)) - (a.skyles || []).reduce((s, k) => s + Math.abs(plotas(k)), 0); for (const b of B) tarn.get(b).push({ nr: a.nr, z: a.z, h: a.h, zmones: S * DALIS[pask] / T.m2Zm / B.length }); }
  const o = new Map(); for (const [b, aukstai] of tarn) { if (!aukstai.length) continue; aukstai.sort((q, w) => q.nr - w.nr);
    const r = `${b.liftai}|${aukstai.length}|${aukstai[0].nr}|${Math.round(aukstai.reduce((s, q) => s + q.zmones, 0) / 20)}`; if (o.has(r)) { o.get(r).kiek++; continue; }
    const G = parinkLiftus([{ paskirtis: pask, aukstai }], { maksGrupeje: Math.max(8, b.liftai) }).grupes, n = G.map(() => 1), int = (i) => G[i].rtt / n[i]; for (let l = b.liftai - G.length; l > 0; l--) n[G.reduce((m, _, i) => (int(i) > int(m) ? i : m), 0)]++;
    o.set(r, { kiek: 1, G: G.map((g, i) => { const A = aukstai.filter((q) => q.nr >= g.nuo && q.nr <= g.iki), h = A.reduce((s, q) => s + q.h, 0) / A.length, q = liftuGrupe({ aukstai: A.length, ekspresas: Math.max(0, A[0].z - h), h, zmones: A.reduce((s, x) => s + x.zmones, 0), liftu: n[i], kabina: g.kabina, greitis: g.greitis }); return { ...g, ...q, n: n[i], pakanka: q.intervalas <= T.intervalas && q.dalis >= T.dalis }; }) }); }
  let nr = 0; return [...o.values()].flatMap(({ kiek, G }) => G.map((g) => ({ id: `G${++nr}`, paskirtis: g.paskirtis, nuo: g.nuo, iki: g.iki, aukstai: g.aukstai, branduoliu: kiek, liftu: g.n * kiek, kabina: g.kabina.kg, greitis: g.greitis, zmones: g.zmones * kiek, rtt: g.rtt, intervalas: g.intervalas, dalis: g.dalis, tikslas: g.tikslas, pakanka: g.pakanka })));
}
