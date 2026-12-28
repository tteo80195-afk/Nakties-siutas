// Patalpų paskirtys → skaičiavimo kategorijos. Kiekvienas skaičius turi būklę: 'norma' (dokumentas nurodytas) arba 'prielaida'.
import { raktas } from './matas.js';
// qk – naudojimo apkrova, STR 2.05.04:2003 141.3 p. 10.2 lentelė, 142.2 p. 10.4 lentelė, 143.2 p. 10.8 lentelė (patikrinta tekste, žr. data/normos-saltiniai.json)
// zm – m² žmogui; el – instaliuota elektra W/m²; oras – m³/(h·m²); vesa – vidinis šilumos išsiskyrimas W/m²; ti – vidaus temperatūra; vand – l/(žm·d)
const K = (pav, kat, qk, zm, el, oras, vesa, ti, vand, grindys, sienos, lubos, extra = {}) => ({ pav, kat, qk, zm, el, oras, vesa, ti, vand, grindys, sienos, lubos, ...extra });
export const KATEGORIJOS = {
  biuras: K('Biurai', 'B', 2, 10, 45, 4, 45, 21, 25, 'GRI-BIU', 'SIE-DAZ', 'LUB-PAK'),
  butas: K('Butai', 'A', 1.5, 28, 35, 1.8, 10, 21, 140, 'GRI-BUT', 'SIE-DAZ', 'LUB-DAZ', { gyv: true }),
  balkonas: K('Balkonai, terasos', 'A-balkonas', 2.5, 0, 1, 0, 0, null, 0, 'GRI-LAU', null, null, { laukas: true }),
  vestibiulis: K('Vestibiuliai', 'C3', 5, 10, 25, 6, 25, 20, 5, 'GRI-VES', 'SIE-VES', 'LUB-VES'),
  koridorius: K('Koridoriai', 'C1', 3, 0, 10, 1.5, 5, 18, 0, 'GRI-KOR', 'SIE-DAZ', 'LUB-PAK'),
  laiptine: K('Laiptinės', 'laiptai', 2, 0, 8, 0, 0, 16, 0, 'GRI-LAI', 'SIE-DAZ', null),
  sachta: K('Liftų ir inžinerinės šachtos', 'laiptai', 2, 0, 2, 0, 0, null, 0, null, null, null, { sachta: true }),
  sanitarine: K('Tualetai, dušai, vonios', 'B', 2, 0, 25, 15, 5, 22, 0, 'GRI-PLY', 'SIE-PLY', 'LUB-DRE'),
  virtuve: K('Virtuvės, maitinimas', 'C1', 3, 6, 200, 25, 80, 20, 40, 'GRI-PLY', 'SIE-PLY', 'LUB-DRE'),
  restoranas: K('Restoranai, kavinės', 'C1', 3, 2, 60, 18, 60, 21, 30, 'GRI-VES', 'SIE-DAZ', 'LUB-PAK'),
  konferencijos: K('Konferencijų ir susibūrimo salės', 'C2', 4, 2.5, 50, 15, 60, 21, 10, 'GRI-BIU', 'SIE-AKU', 'LUB-AKU'),
  prekyba: K('Prekyba', 'D1', 4, 5, 50, 8, 45, 20, 10, 'GRI-VES', 'SIE-DAZ', 'LUB-PAK'),
  technine: K('Techninės patalpos', 'E', 7.5, 0, 20, 5, 0, 12, 0, 'GRI-BET', 'SIE-DAZ', null),
  parkingas: K('Automobilių stovėjimas', 'F', 2.5, 0, 5, 0, 0, null, 0, 'GRI-PAR', null, null, { parkingas: true }),
  sandelis: K('Sandėliavimas', 'E1', 7.5, 0, 12, 1, 0, 12, 0, 'GRI-PRA', null, null, { pramone: true }),
  sandeliukai: K('Sandėliukai', 'E1', 7.5, 0, 5, 1, 0, 10, 0, 'GRI-BET', null, null),
  gamyba: K('Gamyba', 'E2', 7.5, 30, 80, 8, 60, 16, 50, 'GRI-PRA', null, null, { pramone: true }),
  hangaras: K('Orlaivių ar technikos hangaras', 'G', 5, 0, 20, 2, 0, 12, 0, 'GRI-PRA', null, null, { pramone: true }),
  baseinas: K('Baseinų salės', 'C3', 5, 8, 60, 25, 0, 30, 60, 'GRI-BAS', 'SIE-PLY', 'LUB-DRE', { slapia: true }),
  sauna: K('Saunos ir pirtys (sausos)', 'C3', 5, 2, 0, 12, 0, 22, 20, 'GRI-PLY', 'SIE-SAU', 'LUB-SAU', { pirtis: true }),
  garine: K('Garinės, hamamai', 'C3', 5, 2, 0, 12, 0, 40, 20, 'GRI-BAS', 'SIE-GAR', 'LUB-GAR', { slapia: true, pirtis: true }),
  persirengimas: K('Persirengimo patalpos', 'C3', 5, 3, 25, 15, 10, 24, 10, 'GRI-PLY', 'SIE-DAZ', 'LUB-DRE'),
  poilsis: K('Poilsio patalpos', 'C1', 3, 5, 25, 8, 20, 22, 10, 'GRI-VES', 'SIE-DAZ', 'LUB-PAK'),
  sportas: K('Sporto ir treniruočių salės', 'C4', 5, 10, 25, 12, 60, 18, 20, 'GRI-VES', 'SIE-DAZ', 'LUB-AKU'),
  atriumas: K('Atriumai', 'C3', 5, 15, 20, 6, 30, 20, 5, 'GRI-VES', 'SIE-VES', null),
  tuscia: K('Tuštumos', null, 0, 0, 0, 0, 0, null, 0, null, null, null, { sachta: true }),
  kita: K('Kitos patalpos', 'B', 2, 15, 25, 4, 15, 20, 10, 'GRI-BIU', 'SIE-DAZ', 'LUB-PAK'),
};
const TAIS = [
  [/drabuz/, 'kita'], [/kavos/, 'poilsis'], [/skaitykl|bendradarb|kurybin/, 'biuras'], [/svetain|miegam|prieskamb|garderob|viesbucio.kamb/, 'butas'], [/lift.*hol/, 'koridorius'], [/sport|treniruok/, 'sportas'], [/tustum|void|dvigubo auks|skyle/, 'tuscia'], [/atrium|sodas/, 'atriumas'], [/hamam|\bgar(in|as|o\b)|turkisk/, 'garine'], [/persireng|rubin/, 'persirengimas'],
  [/sauna|pirt|infra|kaitin|ruska|rusisk/, 'sauna'], [/basein|sukurin|vandens zon|kubil/, 'baseinas'], [/^(wc|san(?!d)|dus|von)|tualet|dusa|dusin|vonia|praus|slapi/, 'sanitarine'],
  [/lift|sacht/, 'sachta'], [/laipt/, 'laiptine'], [/korid|\bhol|tambur|galerij|praejim|rampa/, 'koridorius'], [/vestib|laukiam|registrat|recep|lobby|fojė|foje|iejim/, 'vestibiulis'],
  [/balkon|teras|lodz/, 'balkonas'], [/techn|serverin|skydin|transformat|kateline|sildymo punk|ventkam|siurbl|elektr/, 'technine'],
  [/park|automob|stovejim|aikstel/, 'parkingas'], [/sandeliuk|pagalbin/, 'sandeliukai'], [/orlaiv|lektuv|angar|hangar/, 'hangaras'], [/sandel|krovim|logist|priemim|\bukis/, 'sandelis'],
  [/gamyb|servis|cech|dirbtuv|pramon|surinkim/, 'gamyba'], [/virtuv(?!.*svet)/, 'virtuve'], [/restor|kavin|valgykl|baras/, 'restoranas'], [/konfer|susitik|posed|aukl|sale|audit|ekspoz|parod/, 'konferencijos'],
  [/preky|parduot|komerc/, 'prekyba'], [/poils|ramyb|masaz|spa|procedur|apzvalg|apzval|lounge/, 'poilsis'], [/pasitar|tylos|projekt|vadov|kabinet/, 'biuras'], [/but|gyven|miegam|svetain|kambar/, 'butas'], [/biur|kabinet|ofis|darbo|komand|laborat|administr/, 'biuras'],
];
const kes = new Map();
/** Paskirties tekstas (ir patalpos pavadinimas) → kategorijos raktas. */
export function kategorija(paskirtis, slapia, pav) {
  // bendras žodis („salė“, „kambarys“) ar nežinoma paskirtis, „koridorius“ su darbo vietomis – sprendžia patalpos pavadinimas
  if (pav && !KATEGORIJOS[raktas(paskirtis)]?.gyv) { const k0 = kategorija(paskirtis, slapia); if (k0 === 'kita' || k0 === 'koridorius' || /^(sale|patalpa|kambarys|zona)$/.test(raktas(paskirtis))) { const p = kategorija(pav, slapia); if (p !== 'kita' && (k0 !== 'koridorius' || ['biuras', 'poilsis', 'restoranas'].includes(p))) return p; } }
  const k = raktas(paskirtis) + (slapia ? '|s' : '');
  if (kes.has(k)) return kes.get(k);
  const s = raktas(paskirtis); let r = KATEGORIJOS[s] ? s : null;
  if (!r) for (const [re, c] of TAIS) if (re.test(s)) { r = c; break; }
  if (!r) r = slapia ? 'sanitarine' : 'kita';
  kes.set(k, r); return r;
}
// ψ0 – STR 2.05.04:2003 10 priedas, 1 lentelė (patikrinta tekste)
export const PSI0 = { A: 0.7, 'A-balkonas': 0.7, B: 0.7, C1: 0.7, C2: 0.7, C3: 0.7, C4: 0.7, D1: 0.7, E: 1, E1: 1, E2: 1, F: 0.7, G: 0.7, laiptai: 0.7 };
