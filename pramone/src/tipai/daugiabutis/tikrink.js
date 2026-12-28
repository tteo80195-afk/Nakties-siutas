// Daugiabučio patikros. Reikšmės – iš data/zinios (punktai nurodyti). STR 2.02.01:2004 galioja iki 2026-12-31, nuo 2027 m. keičia STR 2.02.12:2026 – naujų punktų netikrinome.
import { nepasiekiamos } from '../bokstas/tikrink.js';
import { liftoReikia } from '../../bendra/liftai-laiptai.js';
import { plotas, remai } from '../bokstas/geom.js';
import { znVietu } from '../../bendra/liftai-laiptai.js';
const R = (lygis, kodas, tekstas, vieta, taisyti) => ({ lygis, kodas, tekstas, vieta, ...(taisyti ? { taisyti: { param: taisyti } } : {}) });
const sk = (v, n = 1) => String(Math.round(v * 10 ** n) / 10 ** n).replace('.', ',');
const STR = 'STR 2.02.01:2004', GAISR = 'Gyvenamųjų pastatų gaisrinės saugos taisyklės';

/** Butai, kurių saulės nepakanka: 1–3 k. – bent 1 kambarys, 4+ k. – bent 2 kambariai po 2 val. (213 p.). */
export const beSaules = (butai, val = 2) => butai.filter((b) => b.saule.filter((v) => v >= val).length < (b.kambariai >= 4 ? 2 : 1));
/** Stovai, kurie aukštyn neina viena vertikale (tas pats butas gretimuose tipiniuose aukštuose). */
export function kreiviStovai(m) {
  const T = new Map(); for (const b of m.butai) { const [a, ...r] = b.id.split('-'), k = r.join('-'), nr = +a.slice(1); if (nr >= 2) (T.get(k) || T.set(k, []).get(k)).push(b); }
  return [...T.values()].flatMap((l) => l.slice(1).filter((b, i) => b.stovai.length !== l[i].stovai.length || b.stovai.some((s, j) => Math.hypot(s[0] - l[i].stovai[j][0], s[1] - l[i].stovai[j][1]) > 0.05)));
}
/** Buto patalpų matmenys pagal 14 ir 196 punktus. Grąžina [[kodas, tekstas, zona]…]. */
export function mazosPatalpos(m) {
  const o = [], pagal = new Map(); for (const z of m.zonos) if (z.butas && !z.lauke) (pagal.get(z.butas) || pagal.set(z.butas, []).get(z.butas)).push(z);
  for (const [, l] of pagal) {
    const pl = (z) => { const r = remai(z.kontura); return Math.min(r.w, r.g); };
    if (Math.max(...l.filter((z) => /svet|mieg/.test(z.paskirtis)).map((z) => plotas(z.kontura))) < 16) o.push(['kambarys', 'nė vienas buto kambarys nesiekia 16 m² (14.2 p.)', l[0].id]);
    for (const z of l) { if (/svet/.test(z.paskirtis) && pl(z) < 3.29) o.push(['svetaine', `svetainė siauresnė nei 3,3 m (${sk(pl(z), 2)} m; 196 p.)`, z.id]); if (z.paskirtis === 'miegamasis' && pl(z) < 2.59) o.push(['miegamasis', `miegamasis siauresnis nei 2,6 m (${sk(pl(z), 2)} m; 196 p.)`, z.id]); if (z.paskirtis === 'vonia' && !l.some((q) => q.paskirtis === 'wc') && plotas(z.kontura) < 3.99) o.push(['vonia', `vonia su tualetu mažesnė nei 4 m² (${sk(plotas(z.kontura), 2)} m²; 14.1 p.)`, z.id]); }
  }
  return o;
}

export function tikrink(m) {
  const o = [], s = m.skaiciavimai, p = m.param; if (!s) return o; const n = p.aukstai, viso = m.butai.length;
  o.push(R('info', 'zyma', s.zyma, 'konstrukcija'));
  for (const z of nepasiekiamos(m).slice(0, 3)) o.push(R('klaida', 'nepasiekiama', `Į patalpą „${z.pav}“ (${z.aukstas.slice(1)} a.) nepatenkama`, z.id));
  // --- evakuacija ---
  const kel = m.butai.filter((b) => b.kelias.vid + b.kelias.kor > 30), ilg = Math.max(...m.butai.map((b) => b.kelias.vid + b.kelias.kor));
  if (kel.length) o.push(R('ispejimas', 'evakuacija-kelias', `${kel.length} iš ${viso} butų kelias iki laiptinės ilgesnis nei 30 m (ilgiausias ${sk(ilg, 0)} m) – ${GAISR}, 35 p.`, kel[0].aukstas, p.planas === 'koridorinis' ? { ilgis: Math.max(36, p.ilgis - 10) } : undefined));
  else o.push(R('info', 'evakuacija-kelias', `Ilgiausias kelias nuo buto kampo iki laiptinės – ${sk(ilg, 0)} m (riba 30 m, ${GAISR}, 35 p.)`, 'a2'));
  const H = s.H1;
  if (H > 26.5) o.push(R('ispejimas', 'evakuacija-laiptines', `Viršutinio aukšto grindys ${sk(H)} m aukštyje: virš 26,5 m reikia N1 tipo laiptinės (įėjimas per lauko zoną). Modelyje – tambūras su viršslėgiu, sprendimą tikrina gaisrinės saugos specialistas (${GAISR}, 3–4 lent.)`, 'laiptine1'));
  else o.push(R('info', 'evakuacija-laiptines', `Laiptinės L1 tipo – su langais kiekviename aukšte; maršas ${sk(s.laiptines.plotis, 2)} m, aikštelės ${sk(s.laiptines.aikstele, 2)} m, pakopa ${sk(s.laiptines.pakopa * 100)} cm (${STR} 198 p.)`, 'laiptine1'));
  // --- liftas ---
  const L = s.liftuNorma;
  if (liftoReikia(n) && !L.yra) o.push(R('klaida', 'liftas', `Virš 4 aukštų liftas privalomas (${STR} 200 p.)`, 'laiptine1', { liftas: true }));
  else if (!L.yra) o.push(R('ispejimas', 'prieiga-liftas', 'Be lifto į viršutinius aukštus žmogus su vežimėliu nepateks – prieinami tik pirmo aukšto butai', 'laiptine1', { liftas: true }));
  else if (L.yra < L.liftu || (L.plotas > L.riba && L.yra <= L.liftu)) o.push(R('ispejimas', 'liftas-skaicius', `Laiptinei tenka ${L.plotas} m² aukšto, o ${L.liftu} lift${L.liftu > 1 ? 'ams' : 'ui'} ${n} aukštų name – iki ${L.riba} m² (${STR} 202 p. 12 lent.)`, 'laiptine1', p.ilgis > 30 && p.planas === 'koridorinis' ? { ilgis: Math.max(36, p.ilgis - 8) } : undefined));
  else o.push(R('info', 'liftas-skaicius', `Liftų laiptinei – ${L.yra}, aukšto plotas laiptinei ${L.plotas} m² (${STR} 202 p. 12 lent.: iki ${L.riba} m²); kabina 1,1 × 1,4 m, 630 kg – tinka vežimėliui`, 'laiptine1'));
  // --- insoliacija ---
  const be = beSaules(m.butai), tank = beSaules(m.butai, 1.5);
  if (be.length) o.push(R('ispejimas', 'insoliacija', `${be.length} iš ${viso} butų kovo 22 d. gauna per mažai saulės: 1–3 kambarių butui 2 val. reikia bent viename kambaryje, didesniam – dviejuose (${STR} 213 p.).${tank.length <= viso / 5 ? ' Tankiame miesto centre gali užtekti 1,5 val. su išimtimi iki 1/5 butų.' : ''} Pasukite pastatą arba rinkitės kiaurinius butus`, be[0].aukstas, { siaure: geresneSiaure(p) }));
  else o.push(R('info', 'insoliacija', `Visi ${viso} butai kovo 22 d. gauna ≥ 2 val. saulės; įvertintas savo korpusų šešėlis, kaimyniniai pastatai ir balkonai – ne (${STR} 213 p.)`, 'a2'));
  // --- butai ---
  const kr = kreiviStovai(m); if (kr.length) o.push(R('klaida', 'stovai', `${kr.length} butų vandentiekio ir nuotekų stovai nesutampa su apatinio aukšto`, kr[0].aukstas));
  else o.push(R('info', 'stovai', 'Vonių ir virtuvių stovai visuose tipiniuose aukštuose – vienoje vertikalėje', 'a2'));
  const mz = mazosPatalpos(m), rus = new Map(); for (const q of mz) rus.set(q[0], [...(rus.get(q[0]) || []), q]); for (const [k, l] of rus) o.push(R('ispejimas', `butas-${k}`, `${l.length} vnt.: ${l[0][1]}`, l[0][2], { butoGylis: Math.min(8.6, p.butoGylis + 0.4) }));
  if (p.aukstoH - 0.35 < 2.5) o.push(R('ispejimas', 'butas-aukstis', `Patalpų aukštis mažesnis nei 2,5 m (${STR} 197 p.)`, 'a2', { aukstoH: 2.9 }));
  // --- prieiga ir kiemas ---
  const zn = znVietu(s.vietu), yra = s.kiemas.zn; if (yra < zn) o.push(R('klaida', 'prieiga-vietos', `Reikia ${zn} vietų žmonėms su negalia, yra ${yra} (STR 2.03.01:2019 1 lent.)`, 'sklypas'));
  o.push(R('info', 'prieiga', `Įėjimai be slenksčio, durys ≥ 0,85 m, aikštelė prieš liftą 1,7 m${s.vietu ? `, ${yra} vietos žmonėms su negalia iš ${s.vietu}` : ''} (STR 2.03.01:2019)`, 'a1'));
  if (s.vietu < viso) o.push(R(s.vietu < viso * 0.25 ? 'ispejimas' : 'info', 'automobiliai', `Kieme ${s.vietu} viet${s.vietu % 10 === 1 && s.vietu % 100 !== 11 ? 'a' : 'os'} ${viso} butams. Norma – 1 vieta butui, savivaldybė gali taikyti koeficientą 0,25–1 (STR 2.06.04:2014 30 lent., 108 p.)`, 'sklypas', s.vietu < viso * 0.25 ? { vietuButui: 0.3 } : undefined));
  if (p.zaidimai && !s.kiemas.zaidimuM2) o.push(R('ispejimas', 'zaidimai', 'Kieme neliko vietos vaikų žaidimų aikštelei', 'sklypas', { vietuButui: Math.max(0, Math.round((p.vietuButui - 0.3) * 10) / 10) }));
  // --- konstrukcija ---
  const k = s.konstrukcija; if (k.sienos.panaudojimas > 1) o.push(R('klaida', 'siena-perkrauta', `Laikančioms sienoms stiprio nepakanka: ${Math.round(k.sienos.panaudojimas * 100)} %`, 'konstrukcija', { konstrukcija: 'monolitas' }));
  if (k.pamatai.pakanka === false) o.push(R('ispejimas', 'poliai', `Po sienomis telpa ${k.pamatai.skaicius} polių, o reikia ~${k.pamatai.reikia}: ilgesni poliai arba stipresnis gruntas`, 'pamatai', { gruntas: 'stiprus' }));
  if (s.efektyvumas < 0.6) o.push(R('ispejimas', 'efektyvumas', `Butams tenka tik ${Math.round(s.efektyvumas * 100)} % ploto`, 'aukstai'));
  return o;
}
/** Siūlomas pasukimas: ilgos fasado pusės į rytus ir vakarus (koridoriniams) arba į pietus (kiauriniams). */
function geresneSiaure(p) { const c = ['koridorinis', 'taskinis'].includes(p.planas) ? 90 : p.planas === 'galerinis' || p.planas === 'sekcijinis' ? 0 : 45; return p.siaure === c ? (c + 180) % 360 : c; }
