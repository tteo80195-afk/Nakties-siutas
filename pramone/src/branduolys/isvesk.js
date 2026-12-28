// D – visi išvestiniai skaičiai vienoje vietoje. Sąsaja, PDF ir CSV ima tik iš čia.
import { plotas, plotasSuSkylemis } from './geom.js';
import { tipas } from '../tipai/registras.js';
import { gaukIsvestis, gaukPatikras } from './registrai.js';
import { tikrinkModeli, patalposBeDuru } from './tikrink.js';

const EILE = ['kiekiai', 'konstrukcija', 'inzinerija', 'kaina', 'trukme'];
const PAGALBINES = /laiptin|liftas|sacht|šacht|technin|koridor|holas|vestibiul|bendra|rampa|kelias|pravaz|sandeliuk|wc|tualet/i;

export function plotai(m) {
  let bendras = 0, turis = 0, naudingas = 0, nuomojamas = 0, uzstatymas = 0, antzeminis = 0, pozeminis = 0;
  const pagalPaskirti = {};
  // atviras kiemas – didelė anga jau pirmame aukšte (atriumas pirmame aukšte turi grindis); keli bokštai to paties lygio sudedami
  const pirmas = Math.min(...m.aukstai.filter((a) => a.nr >= 0).map((a) => a.nr)), lygiai = {}, didelis = (h) => plotas(h) > 30, kiemas = m.aukstai.some((a) => a.nr === pirmas && (a.skyles || []).some(didelis));
  for (const a of m.aukstai) {
    const p = plotasSuSkylemis(a.kontura, a.skyles), S = plotas(a.kontura) - (kiemas && a.nr >= 0 ? (a.skyles || []).filter(didelis).reduce((q, h) => q + plotas(h), 0) : 0);
    if (!a.stogas) bendras += p;
    turis += S * a.h;
    if (a.nr < 0) pozeminis += p; else { if (!a.stogas) antzeminis += p; lygiai[a.nr] = (lygiai[a.nr] || 0) + S; }
  }
  uzstatymas = Math.max(0, ...Object.values(lygiai));
  for (const z of m.zonos) {
    const p = plotas(z.kontura);
    pagalPaskirti[z.paskirtis] = (pagalPaskirti[z.paskirtis] || 0) + p;
    if (z.lauke || /sacht/i.test(z.paskirtis || '')) continue; // šachtos – ne patalpos (jų plotą atima ir `skyles`)
    naudingas += p;
    if (!PAGALBINES.test(z.paskirtis || '')) nuomojamas += p;
  }
  return { bendras, naudingas, nuomojamas, uzstatymas, turis, antzeminis, pozeminis, pagalPaskirti };
}

// patikra:false – greitam atnaujinimui; radiniai tada pridedami vėliau per `papildykRadiniais`
export function isvesk(m, { patikra = true } = {}) {
  const D = { plotai: plotai(m), kiekiai: null, kaina: null, trukme: null, konstrukcija: null, inzinerija: null, radiniai: [], triktys: [] };
  const v = gaukIsvestis(), vardai = [...EILE, ...[...v.keys()].filter((k) => !EILE.includes(k))];
  for (const dalis of vardai) for (const fn of v.get(dalis) || []) {
    try {
      const x = fn(m, D);
      if (x === undefined) continue;
      if (Array.isArray(x) && Array.isArray(D[dalis])) D[dalis] = D[dalis].concat(x);
      else if (x && typeof x === 'object' && !Array.isArray(x) && D[dalis] && !Array.isArray(D[dalis])) D[dalis] = { ...D[dalis], ...x };
      else D[dalis] = x;
    } catch (e) { D.triktys.push({ dalis, klaida: String(e && e.message || e) }); }
  }
  if (patikra) papildykRadiniais(m, D);
  return D;
}

export function papildykRadiniais(m, D) {
  const r = [];
  for (const p of m.pataisyta || []) r.push({ lygis: 'info', kodas: 'pataisyta', tekstas: `Pakeista „${p.param}“: ${p.buvo} → ${p.tapo}. ${p.kodel || ''}`, vieta: p.param });
  if (m.netinkaRankiniai) r.push({ lygis: 'ispejimas', kodas: 'rankiniai-netinka', tekstas: `Pakeitus pastatą, rankiniai pakeitimai ${m.netinkaRankiniai.length} aukšte (-uose) nebetinka ir laikinai nerodomi`, vieta: m.netinkaRankiniai[0] });
  for (const t of D.triktys) r.push({ lygis: 'klaida', kodas: 'isvestis', tekstas: `Nepavyko suskaičiuoti „${t.dalis}“: ${t.klaida}`, vieta: t.dalis });
  const bandyk = (kas, fn) => { try { r.push(...(fn() || [])); } catch (e) { r.push({ lygis: 'klaida', kodas: 'patikra-luzo', tekstas: `${kas}: ${e.message}` }); } };
  bandyk('Bendra patikra', () => tikrinkModeli(m));
  bandyk('Durys', () => patalposBeDuru(m));
  const t = tipas(m.tipas);
  if (t?.tikrink) bandyk('Tipo patikra', () => t.tikrink(m));
  for (const f of gaukPatikras()) bandyk('Normų patikra', () => f(m, D));
  const L = { klaida: 0, ispejimas: 1, info: 2 }, matyta = new Set();
  D.radiniai = r.filter((x) => { const k = `${x.kodas}|${x.vieta}|${x.tekstas}`; return matyta.has(k) ? false : matyta.add(k); }).sort((a, b) => L[a.lygis] - L[b.lygis]);
  return D;
}
