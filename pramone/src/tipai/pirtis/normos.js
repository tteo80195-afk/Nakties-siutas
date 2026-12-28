// Pirčių ir baseinų skaičiai su šaltiniu ir būsena. „nepatikrinta“ – paties akto punkto neperskaitėme (e-tar ir e-seimas
// automatinių užklausų neįleido 2026-12-28); reikšmė naudojama kaip prielaida ir žmogui rodoma „prielaida – tikslinama“.
// Iš kur reikšmės: HN 39 – spaudos santrauka (msavaite.lt), HN 109 – NVSC santrauka (kaisiadorieciams.lt); vandens apykaita – paieškos santrauka, 3–4 h.
const HN39 = 'HN 39:2016', HN109 = 'HN 109:2016';
const DGUV = 'DGUV Information 207-006 (2026-04)', TH = 'Thermory pirties įrengimo vadovas (gamintojo patarimas, ne norma)', P = 'projekto prielaida – tikslinama';
const n = (reiksme, vnt, saltinis, busena = 'nepatikrinta') => ({ reiksme, vnt, saltinis, busena });
export const NORMOS = {
  zmoniuDusui: n(5, 'persirengimo vietos dušui', HN39), zmoniuWc: n(30, 'žm. unitazui', HN39), zmoniuDziovintuvui: n(10, 'žm. plaukų džiovintuvui', HN39),
  baseinoVanduo: n([25, 32], '°C', HN109), siltoVanduo: n([36, 40], '°C', HN109), saltoVanduo: n([0, 20], '°C', HN109), salesOras: n([26, 32], '°C', HN109), persirengimoOras: n([20, 27], '°C', HN109),
  gylioZenklai: n(1, 'm – gilesniam vandeniui gylio ženklai', HN109), sviezias: n(30, 'l lankytojui per parą', HN109), apykaita: n(4, 'h – vandens apykaita', HN109),
  slidumas: n({ sausa: 'A', slapia: 'B', laiptai: 'C' }, 'klasė basoms kojoms (A >12°, B >18°, C >24°)', DGUV + ', 1 ir 2 lentelės', 'patikrinta'),
  nuolydisBaseino: n(2, '% grindų nuolydis prie baseino', DGUV + ', 3.2', 'patikrinta'), nuolydisDuso: n(3, '% grindų nuolydis dušuose', DGUV + ', 3.2', 'patikrinta'),
  krosniesGalia: n(1, 'kW/m³ (+0,5 kW/m² stiklo)', TH, 'patikrinta'), suoloVieta: n(0.6, 'm suolo žmogui', TH, 'patikrinta'), saunosVedinimas: n(2, 'l/s·m²', TH, 'patikrinta'),
  wcZn: n([1.8, 2.5], 'm ZN tualeto patalpa', 'universalaus dizaino rekomendacija (ne STR)', 'patikrinta'),
  duIsejimai: n(50, 'žm. – nuo tiek reikia 2 išėjimų iš patalpos', P), kelias: n(30, 'm iki išėjimo į lauką ar laiptinę', P), pagrindinisIsejimas: n(0.6, 'm išėjimų pločio 100 žm.', P),
  plotasZmogui: n(3, 'm² baseino vandens plaukikui', P), takelis: n(2, 'm takelio plotis', P),
};
export const N = (k) => NORMOS[k].reiksme;
export const pastaba = (k) => `${NORMOS[k].saltinis}${NORMOS[k].busena === 'patikrinta' || NORMOS[k].saltinis === P ? '' : '; prielaida – tikslinama'}`;

// Patalpų mikroklimatas: t °C, rh %, oras m³/h·m² (ištraukimas), hidro – hidroizoliacija, slid – klasė basoms kojoms. Projektinės prielaidos, jei nenurodyta kitaip.
const M = (t, rh, oras, hidro, slid, zona) => ({ t, rh, oras, hidro, slid, zona });
const GR = 'grindys ir 0,3 m į sienas', IKI = 'grindys ir sienos iki lubų', VISA = 'grindys, sienos ir lubos', NE = '', BAS = 'baseino vonia ir 2 m juosta aplink, sienos 0,3 m';
export const MIKRO = {
  vestibiulis: M(20, 50, 8, NE, 'A', 'sausa'), koridorius: M(21, 50, 5, NE, 'A', 'sausa'), biuras: M(21, 50, 5, NE, 'A', 'sausa'), wc: M(21, 55, 25, GR, 'B', 'sausa'), kavine: M(21, 50, 15, NE, 'A', 'sausa'),
  laiptine: M(18, 50, 3, NE, 'A', 'sausa'), sandelis: M(18, 50, 5, NE, 'A', 'sausa'), technine: M(18, 50, 10, GR, 'A', 'sausa'),
  persirengimo: M(24, 50, 15, GR, 'A', 'tarpine'), dusai: M(25, 70, 40, IKI, 'B', 'slapia'), 'wc-slapias': M(24, 60, 30, GR, 'B', 'slapia'),
  sale: M(30, 55, 25, BAS, 'B', 'slapia'), galerija: M(28, 60, 20, GR, 'B', 'slapia'), sauna: M(90, 10, 18, GR, 'A', 'slapia'), garine: M(45, 100, 20, VISA, 'B', 'slapia'), rusiska: M(65, 45, 18, IKI, 'B', 'slapia'),
  hamamas: M(42, 80, 20, VISA, 'B', 'slapia'), infra: M(50, 30, 15, GR, 'A', 'slapia'), poilsis: M(24, 50, 12, NE, 'A', 'tarpine'), baras: M(24, 50, 15, GR, 'B', 'tarpine'), proceduros: M(24, 50, 12, NE, 'A', 'tarpine'), treniruokliu: M(18, 50, 25, NE, 'A', 'sausa'),
};
