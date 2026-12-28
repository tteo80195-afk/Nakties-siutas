import { h, sk, stilius, eilute, dydziai, rodyk, zyma, vnt, skl, busena } from './vaizdeliai.js'; import { SKYRIAI, kainynas } from '../kainos/kainynas.js'; import { procentai } from './matas.js';
const KB = { gerai: ['Tinka', 'ger'], nepakanka: ['Nepakanka', 'blg'], tikslinama: ['Tikslinama', 'isp'] };
function kiekiai(el, k) {
  stilius(); const Q = k.D.kiekiai || [], pr = Q.filter((q) => q.prielaida).length; el.append(h('h3', {}, 'Kiekiai'), h('p', { style: 'color:var(--tek2)' }, `${Q.length} eilutės iš modelio; ${pr} – su prielaida. Paspauskite eilutę: iš kur kiekis ir kuo jis pagrįstas.`));
  for (const [id, pav] of SKYRIAI) { const e = Q.filter((q) => (kainynas[q.kodas]?.sk || 'ira') === id); if (!e.length) continue; el.append(h('h3', {}, pav), ...e.map((q, i) => eilute(`kiek-${q.kodas}-${q.variantas || ''}-${i}`, q.pav, `${skl(q.kiekis)} ${vnt(q.vnt)}`, q.prielaida ? 'su prielaida' : null, () => [h('p', {}, `Kilmė: ${q.saltinis}. Formulė: ${q.formule || '–'}.`), q.prielaida && h('p', {}, `Prielaida: ${q.prielaida}.`), h('p', {}, `Kodas ${q.kodas}${q.variantas ? `, ${q.variantas}` : ''}${q.is?.length ? `; elementų grupių – ${q.is.length}` : ''}.`), rodyk(k, q.is)]))); }
  el.append(zyma());
}
function konstrukcija(el, k) {
  stilius(); const C = k.D.konstrukcija; if (!C?.elementai) return el.append(h('p', {}, 'Laikančių elementų modelyje nėra.')); const bl = C.elementai.filter((e) => e.bukle === 'nepakanka').length;
  el.append(h('h3', {}, 'Preliminari patikra'), h('p', { style: 'color:var(--tek2)' }, bl ? `Nepakanka ${bl} iš ${C.elementai.length} patikrintų vietų.` : C.elementai.length ? `Patikrinta vietų: ${C.elementai.length}, visos telpa į ribas.` : 'Modelyje nėra kolonų, sienų ar sijų – tikrinti nėra ko.'));
  C.elementai.forEach((e, i) => { const [t, r] = KB[e.bukle] || [e.bukle, 'pil']; el.append(eilute(`kon-${i}-${e.rusis}`, e.pav, busena(e.isnaudojimas == null ? t : `${procentai(e.isnaudojimas)} % · ${t}`, r), [e.vieta, e.N != null && `N = ${sk(e.N)} kN`].filter(Boolean).join(' · '), () => [h('p', {}, `Formulė: ${e.formule}`), dydziai(e.dydziai), e.siulymas && h('p', { style: 'color:var(--tek)' }, `Siūlymas: ${e.siulymas}.`.replace('..', '.')), e.pagrindas && h('p', {}, `Pagrindas: ${e.pagrindas}`), rodyk(k, e.is)])); });
  if (C.apkrovos?.length) { el.append(h('h3', {}, 'Apkrovos')); C.apkrovos.forEach((a, i) => el.append(eilute('apk-' + i, a.pav, `${skl(a.reiksme)} ${vnt(a.vnt)}`, null, () => [a.formule && h('p', {}, `Formulė: ${a.formule}`), dydziai(a.dydziai), a.pagrindas && h('p', {}, `Pagrindas: ${a.pagrindas}`)]))); }
  const q = C.kelias; if (q?.atramu) el.append(h('h3', {}, 'Apkrovos kelias iki pamato'), dydziai([['Apatinių atramų', sk(q.atramu)], ['Iš jų remiasi į pamatą', sk(q.suPamatu)], ['Nuolatinė apkrova', `${sk(q.svoris)} kN`], ['Naudojimo ir sniego apkrova', `${sk(q.naudojimo)} kN`], ['Atramų be atramos po savimi', sk(q.neperduota)]]));
  el.append(h('p', { class: 'past' }, C.pastaba), zyma());
}
function inzinerija(el, k) {
  stilius(); const I = k.D.inzinerija; if (!I?.sistemos) return;
  for (const s of I.sistemos) el.append(h('h3', {}, s.pav), ...s.eilutes.map((e, i) => eilute(`inz-${s.id}-${e.kodas || i}`, e.pav, `${typeof e.reiksme === 'number' ? skl(e.reiksme) : e.reiksme} ${vnt(e.vnt)}`, null, () => [e.formule && h('p', {}, `Formulė: ${e.formule}`), dydziai(e.dydziai), e.pagrindas && h('p', {}, `Pagrindas: ${e.pagrindas}`)])));
  el.append(zyma());
}
export default (B) => { B.registruokSkydeli({ id: 'kiekiai', pav: 'Kiekiai', versija: 'statybininkams', eile: 20, piesk: kiekiai }); B.registruokSkydeli({ id: 'konstrukcija', pav: 'Konstrukcija', versija: 'statybininkams', eile: 30, piesk: konstrukcija }); B.registruokSkydeli({ id: 'inzinerija', pav: 'Inžinerija', versija: 'statybininkams', eile: 40, piesk: inzinerija }); };
