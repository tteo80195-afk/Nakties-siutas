// Elemento vaidmuo: laikantis, apdaila, stogo danga, išorinė siena… Tipų moduliai tą pačią `rusis` naudoja ir laikančiai plokštei, ir plytelėms,
// todėl kiekiai ir konstrukcijos patikra klausia vieno sprendėjo. Skaitomi tik `meta`, `sluoksnis`, medžiaga ir matmenys.
import { matuok, medziaga, raktas, plotas3 } from './matas.js';
const kes = new WeakMap(), LAIKO = new Set(['kolona', 'sija', 'siena', 'perdanga', 'pamatas', 'polis', 'santvara', 'rysys', 'rampa', 'laiptai']);
const STOGO = /stog|zol[eė]|zal|skard|bitum|zvyr/;
export function vaidmuo(e) {
  let r = kes.get(e); if (r) return r; const me = e.meta || {}, md = raktas(e.medz), mt = medziaga(e.medz).rusis, sl = e.sluoksnis, lai = mt === 'betonas' || mt === 'plienas' || mt === 'muras' || (mt === 'mediena' && /klt|clt|klij/.test(md));
  const v = (() => {
    if (me.kiekis?.kodas && me.kiekis.kiekis > 0) return 'kiekis';
    if (e.rusis === 'mazgas') return 'praleisti'; // jungčių svoris – plieno įkainyje
    if (e.rusis === 'uzpilas') return 'uzpilas';
    if (e.rusis === 'danga') return sl === 'aplinka' ? 'danga' : 'praleisti';
    if (e.rusis === 'baseinas' && (me.naturalus || (sl === 'aplinka' && !me.gyliai && !me.pav))) return 'vandens telkinys';
    if (me.stogelis || (e.rusis === 'stogas' && /stogel/.test(raktas(me.dalis)))) return 'stogelis';
    if (e.rusis === 'stogas' || (e.rusis === 'perdanga' && /stogo slait|slaitinis stog/.test(raktas(me.pav)))) return 'stogas'; // šlaito danga – stogas, ne fasado apkala
    if (!LAIKO.has(e.rusis)) return me.apdaila ? 'praleisti' : 'kita';
    if (me.apdaila || me.danga || me.lubos) return 'praleisti'; // apdailos plotas skaičiuojamas iš zonų
    if (sl === 'aplinka') return 'danga';
    if (e.rusis === 'perdanga') { if (sl === 'vidus' && !(lai && (e.storis || e.dydis?.[2] || 0) >= 0.1)) return 'praleisti'; if (me.stogoDanga || (me.stogas && !(lai && !STOGO.test(md)))) return 'stogas'; if (mt === 'aliuminis' || /^(kompozitas|aliumin)(?!.*c\d)/.test(md) || STOGO.test(md)) return 'apkala'; }
    if (e.rusis === 'siena') { if (me.parapetas || me.turekla) return 'parapetas'; if (sl === 'iranga' && /plokst/.test(md)) return 'apkala'; if (me.isorine && mt !== 'betonas') return 'isorine'; if (mt === 'aliuminis' || /^kompozitas(?!.*c\d)/.test(md)) return 'apkala'; }
    return 'laiko';
  })();
  kes.set(e, v); return v;
}
/** Ar elementas dalyvauja laikančioje schemoje (perima perdangų apkrovą). */
export function laikantis(e) { const v = vaidmuo(e), me = e.meta || {}; if (v === 'isorine') return me.laikanti !== false; if (v === 'kiekis') return e.rusis !== 'siena' && e.rusis !== 'perdanga'; if (v !== 'laiko' || me.puosyba) return false; if (e.rusis === 'kolona' && ['aliuminis', 'stiklas'].includes(medziaga(e.medz).rusis)) return false; if (e.rusis === 'siena' && (me.laikanti === false || e.sluoksnis === 'iranga' || medziaga(e.medz).rusis === 'stiklas')) return false; if (e.rusis === 'sija' && /rygelis|sarama|ilginis|begis|vejo/.test(raktas(me.dalis)) && !/priestat/.test(raktas(me.dalis))) return false; return true; }
/** Stogo dangos plotas: nurodytas, tikrasis erdvinis arba planas su nuolydžiu iš gabaritų. */
export function stogoPlotas(e) { if (e.meta?.plotas > 0) return { A: e.meta.plotas * (e.kartoti?.length || 1) }; if (e.plokstuma) return { A: plotas3(e.plokstuma) * (e.kartoti?.length || 1) }; const q = matuok(e); if (e.kontura || !e.dydis || e.dydis[2] < 0.4) return { A: q.A }; const [a, b, h] = e.dydis, w = Math.min(a, b) / 2; return { A: a * b * Math.hypot(1, h / Math.max(w, 0.1)), prielaida: 'nuolydis iš stogo gabaritų' }; }
/** Išorinės sienos apdaila → fasado kodas ir laikančioji dalis. */
export function isorine(e) { const s = raktas(e.medz); if (/rast/.test(s)) return { fas: null, laik: 'mediena', t: Math.min(0.24, e.dydis?.[1] || 0.24), pav: 'rąstai' }; if (/klt|clt/.test(s)) return { fas: 'FAS-MED', laik: 'mediena', t: 0.1 }; if (/medi|termo|degint|azuol|kedr/.test(s)) return { fas: 'FAS-MED', laik: 'mediena', t: 0.1 }; if (/plyt|mur|klink/.test(s)) return { fas: 'FAS-KLI', laik: 'muras' }; if (/tink/.test(s)) return { fas: 'FAS-TIN', laik: 'muras' }; return { fas: 'FAS-VED', laik: 'muras' }; }

/** Durų rūšis sąmatai. Lifto durys (null) neskaičiuojamos: jos įeina į lifto stotelės kainą. */
export function durys(e) {
  const me = e.meta || {}, md = raktas(e.modelis), s = `${md} ${raktas(e.medz)} ${raktas(e.meta?.tipas)} ${raktas(me.pav)}`, vid = e.sluoksnis === 'vidus';
  if (me.liftas || /lift/.test(md)) return null;
  if (me.priesgaisrines || me.gaisr || me.gaisrinis || me.ugnis || me.ei || /gaisr|\bei\d/.test(s)) return 'DUR-GAI';
  if (/durys-lauko|portal/.test(md) || me.iejimas || me.evakuacine || ['lauke', 'kiemas', 'takas', 'terasa'].includes(me.b)) return 'DUR-LAU';
  if (me.patalpa || me.wc) return 'DUR-VID';
  if (!vid && (e.sluoksnis === 'iranga' || /lauk|iejim|fasad|avarin|evakuac/.test(s))) return 'DUR-LAU';
  return /\bbut/.test(s) ? 'DUR-BUT' : 'DUR-VID';
}
