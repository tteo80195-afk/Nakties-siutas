/* Kainos (€ su PVM) vienetui: m – medžiagos, d – darbas, h – darbo valandos vienetui.
   src: 'sheet' – paimta iš kainų katalogo lentelės; 'est' – preliminarus įvertinimas,
   kol kainų pokalbis neužpildė eilutės. 1 tereris = 1 €. */
(function () {
  const N = (window.N = window.N || {});
  const E = (m, d, h, u, name) => ({ m, d, h, u, name, src: 'est' });
  N.PRICES = {
    'PAR-01': E(0, 7000, 150, 'kompl.', 'Projektas ir statybos leidimas'),
    'PAR-02': E(0, 600, 16, 'kompl.', 'Geologiniai tyrimai'),
    'PAR-03': E(0, 500, 12, 'kompl.', 'Geodezinė nuotrauka ir nužymėjimas'),
    'PAR-04': E(0, 4, 0.05, 'm²', 'Augalinio grunto nukasimas'),
    'PAR-05': E(0, 800, 8, 'kompl.', 'Laikinas elektros pajungimas'),
    // Reljefas: grunto užpylimas žemoje sklypo pusėje (kiekis – iš N.Terrain.earthworks)
    'PAR-06': E(9, 7, 0.08, 'm³', 'Grunto užpylimas ir sutankinimas'),
    'PAM-01': E(110, 70, 3, 'm', 'Juostiniai pamatai'),
    'PAM-02': E(95, 45, 1.5, 'm²', 'Šiltinta pamatų plokštė'),
    'PAM-03': E(120, 80, 2.5, 'vnt', 'Poliniai pamatai'),
    'PAM-04': E(0, 14, 0.15, 'm³', 'Rūsio iškasa'),
    'PAM-05': E(85, 65, 2.5, 'm²', 'Rūsio sienos'),
    'PAM-06': E(28, 18, 0.6, 'm²', 'Rūsio hidroizoliacija'),
    'PAM-07': E(55, 30, 1.2, 'm²', 'Rūsio grindų plokštė'),
    // Šlaitiniam sklypui: atraminės sienutės ties namo aikštele (plotas = ilgis × aukštis)
    'PAM-08': E(75, 55, 1.6, 'm²', 'Atraminė gelžbetonio sienutė'),
    'PAM-09': E(14, 10, 0.3, 'm', 'Pamato atrama klinkerio apdailai'), // Modulis C (MC), įvertinimas
    'SIE-01': E(48, 30, 1.1, 'm²', 'Išorinės sienos – keraminiai blokeliai'),
    'SIE-02': E(42, 26, 0.9, 'm²', 'Išorinės sienos – akytasis betonas'),
    'SIE-03': E(30, 28, 1.0, 'm²', 'Išorinės sienos – silikatas'),
    'SIE-04': E(75, 40, 1.3, 'm²', 'Išorinės sienos – medinis karkasas'),
    'SIE-05': E(22, 20, 0.7, 'm²', 'Vidinės pertvaros – GK'),
    'SIE-06': E(18, 20, 0.8, 'm²', 'Vidinės sienos – mūrinės'),
    'SIE-07': E(25, 10, 0.3, 'm', 'Sąramos'),
    // T34 sijos ir kolonos (tarpatramio pasiūlymai, tarpatramis.js): kainų lentelėje eilučių nėra – įvertinimas, TODO-patikrinti.
    // SIJ-01 – už 1 m HEB 200 (61,3 kg/m × ~2,4 €/kg su gamyba ir gruntu + montavimas); kitiems profiliams daugiklis = kg/m ÷ 61,3.
    'SIJ-01': E(150, 45, 1.0, 'm', 'Plieninė sija (HEB) su atramomis ir montavimu'), // įvertinimas – TODO-patikrinti
    // SIJ-02 – už 1 m GL24h 140×360 (0,0504 m³/m × ~950 €/m³ + montavimas); kitiems – daugiklis pagal tūrį.
    'SIJ-02': E(50, 22, 0.5, 'm', 'Klijuotos medienos sija GL24h su montavimu'), // įvertinimas – TODO-patikrinti
    // V2-E5: kolona ir jos padinis pamatas – atskiros eilutės (virš kitos kolonos stovinti kolona pamato neturi); suma apatinei kolonai – kaip iki šiol 640 €
    'KOL-01': E(270, 140, 5, 'vnt', 'Plieninė kolona su padu ir inkarais'), // įvertinimas – TODO-patikrinti
    // T77: viršutinio aukšto lubos medinėmis sijomis (pasirinktinai vietoj g/b plokštės): C24 50×200 kas 60 cm (~0,017 m³/m² × ~450 €/m³),
    // mineralinė vata 20 cm, garo izoliacija, tvirtinimai; kainų lentelėje eilutės nėra – įvertinimas (prielaida – tikslinama), TODO-patikrinti
    'PER-03': E(24, 18, 0.6, 'm²', 'Medinės lubų sijos su šiltinimu'), // ≈ kainų pokalbis 2026-12-14: LT rinka 40–45 €/m² → 42 (TODO-patikrinti)
    'KOL-02': E(110, 120, 3, 'vnt', 'Padinis pamatas po kolona 0,8×0,8×0,6 m'), // įvertinimas – TODO-patikrinti (~0,38 m³ betono, ~25 kg armatūros, klojiniai, kasimas)
    'PER-01': E(55, 25, 0.8, 'm²', 'Gelžbetoninė perdanga'),
    'PER-02': E(45, 25, 1.0, 'm²', 'Medinė perdanga'),
    'LAI-01': E(3500, 900, 24, 'kompl.', 'Mediniai laiptai'),
    'LAI-02': E(2200, 1600, 40, 'kompl.', 'Gelžbetoniniai laiptai'),
    'LAI-03': E(3800, 900, 24, 'kompl.', 'Metaliniai laiptai'),
    'LAI-04': E(90, 30, 1, 'm', 'Laiptų turėklai'),
    'STO-01': E(55, 35, 1.4, 'm²', 'Dvišlaitis stogas'),
    'STO-02': E(60, 42, 1.6, 'm²', 'Keturšlaitis stogas'),
    'STO-03': E(50, 32, 1.2, 'm²', 'Vienšlaitis stogas'),
    'STO-04': E(70, 35, 1.3, 'm²', 'Plokščias stogas'),
    'STO-05': E(68, 45, 1.8, 'm²', 'Mansardinis stogas'),
    'STO-06': E(110, 50, 2.0, 'm²', 'Eksploatuojamas plokščias stogas'),
    'STO-07': E(180, 40, 1.2, 'm', 'Stogo terasos turėklai'),
    // Frontonėlis (stoglangis su sienele ir stogeliu): konstrukcija, apskarda, langas ~120×120
    'STO-08': E(1400, 1300, 32, 'vnt', 'Mansardinis langas (frontonėlis)'),
    'STD-01': E(18, 14, 0.5, 'm²', 'Betoninės čerpės'),
    'STD-02': E(32, 16, 0.6, 'm²', 'Keraminės čerpės'),
    'STD-03': E(28, 22, 0.7, 'm²', 'Falcinė skarda'),
    'STD-04': E(12, 9, 0.3, 'm²', 'Profiliuota skarda'),
    'STD-05': E(14, 10, 0.4, 'm²', 'Bituminė danga'),
    'STD-06': E(20, 12, 0.4, 'm²', 'PVC membrana'),
    'STD-07': E(55, 25, 0.8, 'm²', 'Žalias stogas'),
    'STD-08': E(75, 25, 0.8, 'm²', 'Terasos danga ant stogo'),
    'STD-09': E(22, 10, 0.3, 'm', 'Latakai ir lietvamzdžiai'),
    'STD-10': E(650, 180, 5, 'vnt', 'Stoglangis'),
    // Plokščio stogo stoglangis (kupolas) ~100×100 su pakėlimo rėmu
    'STD-15': E(900, 250, 6, 'vnt', 'Plokščio stogo stoglangis (kupolas)'),
    // Stogo linijos ir plokščio stogo detalės (kiekiai – iš N.RoofGeo modelio, roofgeo.js)
    'STD-16': E(160, 70, 1.5, 'vnt', 'Plokščio stogo įlaja su šildymu'),
    'STD-17': E(45, 35, 0.8, 'vnt', 'Avarinis persipylimas per parapetą'),
    'STD-18': E(16, 11, 0.35, 'm', 'Parapeto skarda'),
    'STD-19': E(14, 12, 0.4, 'm', 'Sandūros su siena apskarda'),
    'STD-20': E(18, 14, 0.5, 'm', 'Slėnio latakas'),
    'STD-21': E(14, 9, 0.3, 'm', 'Kraigo ir briaunų čerpės su vėdinama juosta'),
    'STD-22': E(11, 8, 0.25, 'm', 'Vėjalentės ir kraštų skarda'),
    // Modulis C (MC): įvertinimas, kol kainų pokalbis neužpildė (docs/reports/modulis-c.md)
    'STD-23': E(25, 20, 0.5, 'vnt', 'Lietvamzdžio išvadas (alkūnė, trapas su smėlio gaudykle, prijungimas)'),
    'STD-25': E(18, 8, 0.25, 'm', 'Sniego užtvarai'), // Modulis C (MC): R-ROOF-SNOW, įvertinimas
    // CED-11 stogo konstrukcija (įvertinimas – patikrinti)
    'STK-01': E(420, 220, 9, 'm³', 'Stogo mediena C24 (gegnės, briaunos, slėniai)'),
    'STK-02': E(0.65, 0.45, 0.015, 'm', 'Lotos 25×50'),
    'STK-03': E(0.6, 0.35, 0.012, 'm', 'Kontrlotos 25×50'),
    'STK-04': E(2.4, 0.9, 0.02, 'm²', 'Difuzinė plėvelė'),
    'FAS-01': E(38, 30, 1.0, 'm²', 'Tinkuojamas fasadas su šiltinimu'),
    'FAS-02': E(40, 25, 0.8, 'm²', 'Medinė dailylentė'),
    'FAS-03': E(70, 45, 1.5, 'm²', 'Klinkerio apdaila'),
    'FAS-04': E(60, 30, 0.9, 'm²', 'Fibrocementinės plokštės'),
    'FAS-05': E(22, 12, 0.4, 'm²', 'Šiltinimas ventiliuojamam fasadui'),
    'FAS-06': E(35, 25, 0.8, 'm²', 'Cokolio apdaila'),
    'LAN-01': E(210, 0, 0, 'm²', 'PVC langas'),
    'LAN-02': E(270, 0, 0, 'm²', 'PVC langas laminuotas'),
    'LAN-03': E(520, 0, 0, 'm²', 'Medžio–aliuminio langas'),
    'LAN-04': E(430, 0, 0, 'm²', 'Aliuminio langas'),
    'LAN-05': E(650, 0, 0, 'm²', 'HST terasos langas'),
    'LAN-06': E(15, 35, 0.8, 'm²', 'Langų montavimas'),
    'LAN-07': E(30, 10, 0.3, 'm', 'Vidinė palangė'),
    'LAN-08': E(18, 10, 0.3, 'm', 'Išorinė palangė'),
    'LAN-09': E(220, 30, 0.5, 'm²', 'Išorinės žaliuzės'),
    'DUR-01': E(650, 120, 4, 'vnt', 'Lauko durys – ekonominės'),
    'DUR-02': E(1400, 150, 5, 'vnt', 'Lauko durys – vidutinės'),
    'DUR-03': E(3200, 250, 6, 'vnt', 'Lauko durys – premium'),
    'DUR-04': E(180, 60, 2, 'vnt', 'Vidaus durys – ekonominės'),
    'DUR-05': E(350, 70, 2.5, 'vnt', 'Vidaus durys – vidutinės'),
    'DUR-06': E(650, 120, 4, 'vnt', 'Vidaus durys – paslėptos staktos'),
    'DUR-07': E(450, 100, 3, 'vnt', 'Stumdomos durys'),
    'DUR-08': E(1600, 300, 6, 'vnt', 'Garažo vartai'),
    'DUR-17': E(550, 90, 3, 'vnt', 'Priešgaisrinės durys EI 30 su pritraukėju'), // įvertinimas – patikrinti (durys į garažą, norms.js „Pataisyti“)
    'GRI-01': E(16, 10, 0.35, 'm²', 'Grindų pagrindas'),
    'GRI-02': E(18, 8, 0.3, 'm²', 'Grindinis šildymas'),
    'GRI-03': E(14, 8, 0.3, 'm²', 'Laminatas'),
    'GRI-04': E(25, 9, 0.3, 'm²', 'Vinilinės grindys'),
    'GRI-05': E(45, 14, 0.5, 'm²', 'Parketlentės'),
    'GRI-06': E(60, 22, 0.8, 'm²', 'Ąžuolinis parketas'),
    'GRI-07': E(30, 25, 0.9, 'm²', 'Grindų plytelės'),
    'GRI-08': E(35, 45, 1.2, 'm²', 'Mikrocementas'),
    'GRI-09': E(5, 3, 0.1, 'm', 'Grindjuostės'),
    'SAP-01': E(5, 9, 0.35, 'm²', 'Tinkavimas'),
    'SAP-02': E(3, 7, 0.3, 'm²', 'Glaistymas ir dažymas'),
    'SAP-03': E(10, 7, 0.3, 'm²', 'Tapetai'),
    'SAP-04': E(28, 30, 1.0, 'm²', 'Sienų plytelės'),
    'SAP-05': E(15, 22, 0.6, 'm²', 'Dekoratyvinis tinkas'),
    'LUB-01': E(14, 16, 0.6, 'm²', 'Gipso kartono lubos'),
    'LUB-02': E(14, 10, 0.3, 'm²', 'Įtempiamos lubos'),
    'LUB-03': E(30, 18, 0.7, 'm²', 'Medinės lubos'),
    'VON-01': E(380, 90, 3, 'vnt', 'Pakabinamas unitazas'),
    'VON-02': E(450, 70, 2.5, 'vnt', 'Praustuvas su spintele'),
    'VON-03': E(700, 350, 10, 'vnt', 'Dušo zona'),
    'VON-04': E(550, 150, 5, 'vnt', 'Vonia'),
    'VON-05': E(150, 50, 1.5, 'vnt', 'Rankšluosčių džiovintuvas'),
    'VON-06': E(8, 7, 0.25, 'm²', 'Vonios hidroizoliacija'),
    'VON-07': E(550, 30, 1, 'vnt', 'Skalbimo mašina'),
    'VON-08': E(600, 30, 1, 'vnt', 'Džiovyklė'),
    'VON-09': E(180, 30, 1, 'vnt', 'Veidrodis su apšvietimu'),
    'VIR-01': E(550, 80, 3, 'm', 'Virtuvės baldai'),
    'VIR-02': E(120, 30, 1, 'm', 'Stalviršis'),
    'VIR-03': E(3200, 150, 4, 'kompl.', 'Buitinės technikos komplektas'),
    'VIR-04': E(1800, 200, 6, 'vnt', 'Virtuvės sala'),
    'ELE-01': E(14, 12, 0.4, 'm²', 'Elektros instaliacija'),
    'ELE-02': E(6, 9, 0.3, 'vnt', 'Rozetė'),
    'ELE-03': E(6, 8, 0.3, 'vnt', 'Jungiklis'),
    'ELE-04': E(60, 15, 0.5, 'vnt', 'Šviestuvas'),
    'ELE-05': E(700, 500, 10, 'kompl.', 'Elektros įvadas'),
    'ELE-06': E(650, 200, 4, 'kW', 'Saulės elektrinė'),
    'INZ-01': E(14, 12, 0.4, 'm²', 'Vandentiekis ir kanalizacija'),
    'INZ-02': E(7500, 1500, 24, 'kompl.', 'Šilumos siurblys oras–vanduo'),
    'INZ-03': E(4500, 1500, 30, 'kompl.', 'Rekuperacija'),
    'INZ-04': E(2500, 2500, 16, 'kompl.', 'Vandens gręžinys'),
    'INZ-05': E(1800, 900, 12, 'kompl.', 'Nuotekų valymo įrenginiai'),
    'INZ-06': E(800, 1500, 16, 'kompl.', 'Prisijungimas prie miesto tinklų'),
    'INZ-07': E(3500, 900, 16, 'kompl.', 'Židinys'),
    'INZ-08': E(6000, 1500, 32, 'kompl.', 'Pirties įrengimas'),
    'BAL-01': E(900, 0, 0, 'vnt', 'Sofa'),
    'BAL-02': E(750, 0, 0.5, 'vnt', 'Dvigulė lova'),
    'BAL-03': E(350, 40, 1.5, 'm', 'Spinta'),
    'BAL-04': E(900, 0, 0, 'kompl.', 'Valgomojo stalas su kėdėmis'),
    'BAL-05': E(350, 0, 0.5, 'kompl.', 'Darbo stalas su kėde'),
    'BAL-06': E(1200, 60, 3, 'kompl.', 'Vaikų kambario baldai'),
    'BAL-07': E(1100, 0, 0.5, 'vnt', 'Kampinė sofa'),
    'BAL-08': E(300, 0, 0.3, 'vnt', 'Fotelis'),
    'BAL-09': E(250, 0, 0.5, 'vnt', 'TV spintelė'),
    'BAL-10': E(300, 0, 0.5, 'vnt', 'Komoda'),
    'BAL-11': E(80, 0, 0.2, 'vnt', 'Naktinė spintelė'),
    'BAL-12': E(900, 80, 3, 'vnt', 'Prieškambario spinta'),
    'BAL-13': E(600, 0, 0.5, 'kompl.', 'Lauko baldų komplektas'),
    'BAL-21': E(180, 0, 0, 'vnt', 'Kavos staliukas'),
    'BAL-22': E(250, 0, 0.5, 'vnt', 'Knygų lentyna'),
    'BAL-23': E(350, 0, 0.5, 'vnt', 'Viengulė lova su čiužiniu'),
    'BAL-24': E(550, 0, 1, 'vnt', 'Dviaukštė lova su čiužiniais'),
    'BAL-25': E(85, 0, 0, 'vnt', 'Kėdė'),
    'BAL-26': E(220, 0, 0, 'vnt', 'Biuro kėdė'),
    'BAL-27': E(220, 0, 0, 'vnt', 'Kilimas'),
    'BAL-28': E(60, 0, 0, 'vnt', 'Kambarinis augalas'),
    'BAL-29': E(120, 0, 0, 'vnt', 'Toršeras'),
    'BAL-30': E(3500, 0, 0, 'vnt', 'Pianinas'),
    'APL-01': E(35, 15, 0.5, 'm', 'Tvora'),
    'APL-02': E(1800, 400, 8, 'vnt', 'Įvažiavimo vartai'),
    'APL-03': E(22, 20, 0.8, 'm²', 'Trinkelės'),
    'APL-04': E(6, 5, 0.2, 'm²', 'Žvyras'),
    'APL-05': E(1.5, 2, 0.05, 'm²', 'Veja'),
    'APL-06': E(55, 30, 1.0, 'm²', 'Terasa'),
    'APL-07': E(80, 30, 1, 'vnt', 'Medis'),
    'APL-08': E(15, 8, 0.3, 'm', 'Gyvatvorė'),
    'APL-09': E(60, 30, 1, 'vnt', 'Lauko šviestuvas'),
    'APL-10': E(3500, 800, 24, 'vnt', 'Pavėsinė'),
    'APL-11': E(12000, 4000, 80, 'kompl.', 'Baseinas'),
    'APL-12': E(250, 0, 0.5, 'vnt', 'Suoliukas'),
    'APL-14': E(450, 0, 0, 'vnt', 'Grilis'),
    'APL-15': E(400, 0, 2, 'vnt', 'Batutas'),
    'APL-16': E(350, 0, 3, 'vnt', 'Sūpynės'),
    // Katalogo išplėtimas (agentas D) – įvertinimas – patikrinti kainų pokalbiu
    'BAL-31': E(750, 0, 0.3, 'vnt', 'Sofa-lova'), // įvertinimas – patikrinti
    'BAL-32': E(120, 0, 0, 'vnt', 'Pufas'), // įvertinimas – patikrinti
    'BAL-33': E(900, 100, 3, 'vnt', 'TV siena su lentynomis'), // įvertinimas – patikrinti
    'BAL-34': E(600, 0, 0.5, 'vnt', 'Indauja'), // įvertinimas – patikrinti
    'BAL-35': E(280, 0, 0.3, 'vnt', 'Tualetinis staliukas'), // įvertinimas – patikrinti
    'BAL-36': E(250, 40, 1, 'm', 'Drabužinės lentynų sistema'), // įvertinimas – patikrinti
    'BAL-37': E(90, 0, 0.2, 'vnt', 'Kabykla'), // įvertinimas – patikrinti
    'BAL-38': E(120, 0, 0.2, 'vnt', 'Vaikų žaislų baldai'), // įvertinimas – patikrinti
    'BAL-39': E(900, 0, 0.5, 'vnt', 'Sporto treniruoklis'), // įvertinimas – patikrinti
    'BAL-40': E(120, 0, 0.5, 'vnt', 'Metalinės lentynos'), // įvertinimas – patikrinti
    'BAL-41': E(90, 0, 0.2, 'vnt', 'Paveikslas, plakatas'), // įvertinimas – patikrinti
    'BAL-42': E(70, 15, 0.4, 'm', 'Užuolaidos su karnizu'), // įvertinimas – patikrinti
    'BAL-43': E(160, 0, 0.2, 'vnt', 'Pastatomas veidrodis'), // įvertinimas – patikrinti
    'BAL-44': E(110, 0, 0.3, 'vnt', 'Sieninė lentyna su dekoru'), // įvertinimas – patikrinti
    'VIR-21': E(600, 30, 0.5, 'vnt', 'Vyno šaldytuvas'), // įvertinimas – patikrinti
    'VON-21': E(220, 150, 2.5, 'vnt', 'Bidė'), // įvertinimas – patikrinti
    'VON-22': E(260, 30, 0.5, 'vnt', 'Aukšta vonios spintelė'), // įvertinimas – patikrinti
    'INZ-21': E(180, 70, 2, 'vnt', 'Radiatorius'), // įvertinimas – patikrinti
    'INZ-22': E(2200, 600, 10, 'kompl.', 'Dujinis kondensacinis katilas'), // įvertinimas – patikrinti
    'INZ-23': E(650, 200, 4, 'vnt', 'Vandens šildytuvas 200 l'), // įvertinimas – patikrinti
    'INZ-24': E(700, 200, 4, 'kompl.', 'Vandens filtrų sistema'), // įvertinimas – patikrinti
    'ELE-21': E(350, 150, 4, 'vnt', 'Tinklo spinta'), // įvertinimas – patikrinti
    'ELE-22': E(750, 300, 4, 'vnt', 'Elektromobilio įkroviklis'), // įvertinimas – patikrinti
    'ELE-23': E(25, 10, 0.2, 'vnt', 'Dūmų detektorius'), // įvertinimas – patikrinti
    'APL-41': E(5500, 500, 8, 'vnt', 'Kubilas (SPA)'), // įvertinimas – patikrinti
    'APL-42': E(120, 40, 1, 'm²', 'Šiltnamis'), // įvertinimas – patikrinti
    'APL-43': E(1800, 300, 8, 'kompl.', 'Vaikų žaidimų aikštelė'), // įvertinimas – patikrinti
    'APL-44': E(900, 300, 6, 'vnt', 'Dviračių stoginė'), // įvertinimas – patikrinti
    'APL-45': E(150, 40, 1, 'vnt', 'Pakelta daržo lysvė'), // įvertinimas – patikrinti
    'APL-46': E(150, 80, 1, 'vnt', 'Riedulys'), // įvertinimas – patikrinti
    'APL-47': E(2500, 700, 16, 'vnt', 'Pergolė'), // įvertinimas – patikrinti
    'APL-48': E(300, 100, 2, 'vnt', 'Laužavietė'), // įvertinimas – patikrinti
    'APL-49': E(350, 0, 0.3, 'vnt', 'Skėtis nuo saulės'), // įvertinimas – patikrinti
    'APL-50': E(800, 400, 6, 'kompl.', 'Lietaus vandens talpa'), // įvertinimas – patikrinti
    'APL-51': E(300, 50, 1, 'vnt', 'Atliekų konteinerių stoginė'), // įvertinimas – patikrinti
    'APL-52': E(1200, 800, 16, 'kompl.', 'Dekoratyvinis tvenkinys'), // įvertinimas – patikrinti
    'APL-53': E(300, 0, 0.5, 'vnt', 'Šuns būda'), // įvertinimas – patikrinti
    'APL-54': E(2500, 400, 8, 'kompl.', 'Lauko virtuvė'), // įvertinimas – patikrinti
    'APL-55': E(7000, 500, 8, 'vnt', 'Pirtis-statinė'), // įvertinimas – patikrinti
    // V2-E8 aplinkos objektai (core/site.js): kainos – lentelės lapas „Aplinka“ (prices-site.js, site-prices.js); čia tik tai, ko lapas dar neturi –
    // įvertinimai (src 'est', GRK-06 intervalas), kol kainų pokalbis neužpildė
    'APL-MUL-01': E(3, 2, 0.1, 'm²', 'Mulčias aplink augalus (žievė, ~5 cm)'), // įvertinimas – patikrinti
    'APL-GLN-01': E(15, 10, 0.5, 'm²', 'Gėlyno įrengimas (dirvos paruošimas)'), // įvertinimas – patikrinti
    'APL-AUG-01': E(4, 1, 0.05, 'vnt', 'Gėlyno augalai (daugiametės gėlės)'), // įvertinimas – patikrinti
    'APL-SNT-02': E(45, 35, 1, 'm', 'Atraminės sienutės pamatas'), // įvertinimas – patikrinti
    'APL-ZEM-01': E(0, 16.5, 0.1, 'm³', 'Aplinkos žemės darbai: iškasa ir grunto išvežimas'), // ≈ kainų pokalbis 2026-12-14: LT rinka kasimas+išvežimas 11–16 €/m³, siūloma 15–18 → 16,5 (prielaida – tikslinama); lape „Aplinka“ eilutės nėra. B8: ir reljefo žemės darbai šlaite, ir lauko tinklų tranšėjos (PAM-04 – tik rūsio iškasa)
    // V2-E8 sistemos komponentai – kiekiai rodomi, kaina įskaičiuota į sistemos eilutę (DNG-02 pagrindą, terasą, augalą, baseiną), todėl 0
    'APL-PGR-01': E(0, 0, 0, 'm³', 'Skaldos pagrindas'),
    'APL-PGR-02': E(0, 0, 0, 'm³', 'Smėlio sluoksnis'),
    'APL-TER-01': E(0, 0, 0, 'm', 'Terasos sijos'),
    'APL-SOD-01': E(0, 0, 0, 'm³', 'Sodinimo duobė'),
    'APL-BAS-01': E(0, 0, 0, 'm²', 'Baseino vonia'),
    'APL-BAS-02': E(0, 0, 0, 'm', 'Baseino kraštas'),
    'APL-BAS-03': E(0, 0, 0, 'kompl.', 'Baseino įranga'),
    // Šiltinimo storis ir šildymo variantai (agentas B) – įvertinimas – patikrinti kainų pokalbiu
    'SIL-01': E(4.3, 0.6, 0.02, 'm²', 'Fasado grafitinis EPS, 5 cm sluoksnis'), // įvertinimas – patikrinti
    'SIL-02': E(7.5, 0.9, 0.03, 'm²', 'Fasado akmens vata, 5 cm sluoksnis'), // įvertinimas – patikrinti
    'SIL-03': E(12.5, 0.6, 0.02, 'm²', 'PIR plokštės, 5 cm sluoksnis'), // įvertinimas – patikrinti
    'SIL-04': E(3.2, 0.8, 0.03, 'm²', 'Stogo mineralinė vata, 5 cm sluoksnis'), // įvertinimas – patikrinti
    'SIL-05': E(2.8, 0.3, 0.01, 'm²', 'EPS 100 šiltinimas, 5 cm sluoksnis'), // įvertinimas – patikrinti
    'SIL-06': E(3.8, 0.3, 0.01, 'm²', 'EPS 150 po pamatų plokšte, 5 cm sluoksnis'), // įvertinimas – patikrinti
    'INZ-31': E(9500, 4500, 40, 'kompl.', 'Geoterminis šilumos siurblys su gręžiniais'), // įvertinimas – patikrinti
    'INZ-32': E(3600, 1200, 24, 'kompl.', 'Šilumos siurbliai oras–oras (3–4 vidiniai blokai)'), // įvertinimas – patikrinti
    'INZ-33': E(6500, 2000, 32, 'kompl.', 'Granulių katilas su bunkeriu, talpa ir dūmtraukiu'), // įvertinimas – patikrinti
    'INZ-34': E(1200, 500, 8, 'kompl.', 'Elektrinis šildymo katilas'), // įvertinimas – patikrinti
    'INZ-35': E(1200, 1300, 12, 'kompl.', 'Dujų įvadas ir dūmtraukis'), // įvertinimas – patikrinti
    'GAR-01': E(90, 50, 1.5, 'm²', 'Pastogė automobiliui'),
    'GAR-02': E(300, 200, 6, 'm²', 'Ūkinis pastatas'),
  };
  /* Inžinerinių sistemų kiekių kainos (engineering.js) – įvertinimas – patikrinti */
  Object.assign(N.PRICES, {
    'ELE-40': E(0.9, 2.2, 0.03, 'm', 'Kabelis 3×1,5 mm² su montavimu'), // įvertinimas – patikrinti
    'ELE-41': E(1.3, 2.5, 0.03, 'm', 'Kabelis 3×2,5 mm² su montavimu'), // įvertinimas – patikrinti
    'ELE-42': E(2.2, 1.8, 0.04, 'm', 'Kabelis 5×2,5 mm² su montavimu'), // įvertinimas – patikrinti
    'ELE-43': E(5.5, 2.5, 0.05, 'm', 'Kabelis 5×6 mm² su montavimu'), // įvertinimas – patikrinti
    'ELE-44': E(12, 8, 0.2, 'vnt', 'Automatinis jungiklis (grandinė)'), // įvertinimas – patikrinti
    'ELE-45': E(45, 15, 0.3, 'vnt', 'Nuotėkio srovės relė 30 mA'), // įvertinimas – patikrinti
    'ELE-46': E(450, 350, 8, 'kompl.', 'Elektros skydas, įžeminimas, viršįtampių apsauga'), // įvertinimas – patikrinti
    'ELE-47': E(15, 30, 0.6, 'vnt', 'Galios išvadas prietaisui'), // įvertinimas – patikrinti
    'ELE-48': E(8, 30, 0.8, 'vnt', 'Elektros taško montavimas (dėžutė, gofra, frezavimas)'), // įvertinimas – patikrinti
    'ELE-50': E(25, 15, 0.3, 'vnt', 'Įleidžiamas taškinis šviestuvas'), // įvertinimas – patikrinti
    'ELE-51': E(18, 10, 0.25, 'm', 'LED juosta su profiliu ir maitinimo bloku'), // įvertinimas – patikrinti
    'ELE-52': E(55, 15, 0.4, 'vnt', 'Sieninis šviestuvas'), // įvertinimas – patikrinti
    'ELE-53': E(60, 20, 0.5, 'vnt', 'Lauko sieninis šviestuvas IP44'), // įvertinimas – patikrinti
    'ELE-54': E(90, 45, 1, 'vnt', 'Sodo stulpelinis šviestuvas su kabeliu žemėje'), // įvertinimas – patikrinti
    'ELE-55': E(35, 10, 0.3, 'vnt', 'Šviesos reguliatorius (dimeris)'), // įvertinimas – patikrinti
    'ELE-56': E(30, 12, 0.3, 'vnt', 'Judesio jutiklis'), // įvertinimas – patikrinti
    'ELE-57': E(25, 10, 0.3, 'vnt', 'Rozetė su USB lizdais'), // įvertinimas – patikrinti
    'ELE-58': E(70, 30, 0.6, 'vnt', 'Grindų rozečių dėžutė'), // įvertinimas – patikrinti
    'ELE-59': E(35, 25, 0.5, 'vnt', 'Trifazė rozetė 400 V'), // įvertinimas – patikrinti
    'ELE-60': E(15, 12, 0.3, 'vnt', 'Duomenų lizdas RJ45 (Cat6)'), // įvertinimas – patikrinti
    'ELE-61': E(10, 10, 0.3, 'vnt', 'TV lizdas'), // įvertinimas – patikrinti
    'ELE-62': E(40, 20, 0.5, 'vnt', 'Durų skambutis'), // įvertinimas – patikrinti
    'ELE-63': E(280, 80, 2, 'kompl.', 'Vaizdo telefonspynė (lauko ir vidaus blokai)'), // įvertinimas – patikrinti
    'ELE-64': E(35, 20, 0.5, 'vnt', 'Apsaugos signalizacijos jutiklis'), // įvertinimas – patikrinti
    'ELE-65': E(45, 5, 0.1, 'vnt', 'Dūmų ir CO detektorius'), // įvertinimas – patikrinti
    'ELE-66': E(0.6, 1.2, 0.02, 'm', 'Silpnų srovių kabelis (Cat6, koaksialinis, signalizacijos)'), // įvertinimas – patikrinti
    'ELE-67': E(250, 150, 3, 'kompl.', 'Apsaugos signalizacijos centralė su klaviatūra'), // įvertinimas – patikrinti
    'ELE-68': E(60, 20, 0.3, 'vnt', 'Lubinis garsiakalbis su kabeliu'), // įvertinimas – patikrinti
    'ELE-70': E(12, 5, 0.1, 'm', 'Įvado kabelis 4×16 mm² apsauginiame vamzdyje'), // įvertinimas – patikrinti
    'INZ-60': E(2.2, 3.5, 0.08, 'm', 'PEX 16 vamzdis su izoliacija'), // įvertinimas – patikrinti
    'INZ-61': E(3.5, 4, 0.1, 'm', 'PEX 20 vamzdis su izoliacija'), // įvertinimas – patikrinti
    'INZ-62': E(4, 6, 0.12, 'm', 'Nuotekų vamzdis PP Ø50'), // įvertinimas – patikrinti
    'INZ-63': E(9, 9, 0.2, 'm', 'Nuotekų vamzdis PP Ø110'), // įvertinimas – patikrinti
    'INZ-64': E(220, 120, 3, 'kompl.', 'Vandens įvadas, skaitiklis ir kolektorius'), // įvertinimas – patikrinti
    'INZ-65': E(45, 110, 2.5, 'vnt', 'Vandens ir nuotekų taškas'), // įvertinimas – patikrinti
    'INZ-66': E(60, 60, 1.5, 'vnt', 'Stovo vėdinimo išvadas per stogą'), // įvertinimas – patikrinti
    'INZ-67': E(90, 60, 1, 'vnt', 'Lauko neužšąlantis čiaupas'), // įvertinimas – patikrinti
    'INZ-68': E(900, 400, 8, 'kompl.', 'Nuotekų perpumpavimo stotelė'), // įvertinimas – patikrinti
    'INZ-70': E(2800, 500, 10, 'vnt', 'Rekuperatorius su automatika'), // įvertinimas – patikrinti
    'INZ-71': E(18, 10, 0.25, 'm', 'Ortakis Ø160 su izoliacija'), // įvertinimas – patikrinti
    'INZ-72': E(9, 9, 0.2, 'm', 'Ortakis Ø125'), // įvertinimas – patikrinti
    'INZ-73': E(35, 15, 0.4, 'vnt', 'Difuzorius su reguliavimo vožtuvu'), // įvertinimas – patikrinti
    'INZ-74': E(450, 350, 8, 'kompl.', 'Lauko grotelės, paskirstymo dėžės, slopintuvai'), // įvertinimas – patikrinti
    'INZ-75': E(30, 25, 0.6, 'm', 'Natūralios ventiliacijos kanalas'), // įvertinimas – patikrinti
    'INZ-76': E(25, 10, 0.3, 'vnt', 'Tiekimo vožtuvas lange'), // įvertinimas – patikrinti
    'INZ-77': E(300, 100, 3, 'vnt', 'Grindinio šildymo kolektorius su pavaromis'), // įvertinimas – patikrinti
    'INZ-78': E(70, 20, 0.5, 'vnt', 'Kambario termostatas'), // įvertinimas – patikrinti
    'INZ-80': E(5, 4, 0.08, 'm', 'Lauko vandentiekio vamzdis PE Ø32 su signaline juosta'), // įvertinimas – patikrinti
    'INZ-81': E(12, 7, 0.15, 'm', 'Lauko nuotekų vamzdis PVC Ø160'), // įvertinimas – patikrinti
    'INZ-82': E(220, 130, 3, 'vnt', 'Nuotekų apžiūros šulinys Ø400'), // įvertinimas – patikrinti
    'INZ-83': E(8, 7, 0.12, 'm', 'Lauko dujotiekio vamzdis PE Ø32'), // įvertinimas – patikrinti
    'INZ-84': E(16, 8, 0.15, 'm³', 'Smėlio pagrindas ir apsauginis sluoksnis tranšėjose'), // įvertinimas – patikrinti
    'INZ-85': E(1.3, 0.7, 0.02, 'm', 'Grindinio šildymo vamzdis PE-RT 16 (priedas)'), // įvertinimas – patikrinti
    'INZ-86': E(420, 60, 1, 'kW', 'Šilumos siurblio galios priedas'), // įvertinimas – patikrinti
  });
  /** Kaina vienetui (€) su daugikliu. */
  N.unitPrice = (id, mult = 1) => N.Core.PriceBook.unit(id, mult); // ARCHITEKTURA-v2 E1: vienas kainynas (core/pricebook.js)
  /** Sujungia kainas iš lentelės eksporto (prices-sheet.js). */
  N.mergeSheetPrices = (rows) => {
    for (const r of rows || []) {
      if (!r.id) continue;
      const cur = N.PRICES[r.id] || {};
      N.PRICES[r.id] = {
        m: r.m != null ? r.m : cur.m || 0,
        d: r.d != null ? r.d : cur.d || 0,
        h: r.h != null ? r.h : cur.h || 0,
        u: r.u || cur.u,
        name: r.name || cur.name,
        src: r.m != null || r.d != null ? 'sheet' : cur.src || 'est',
        checked: r.status === 'Užpildyta',
      };
    }
  };
  if (window.SHEET_PRICES) N.mergeSheetPrices(window.SHEET_PRICES);

  /* ---- K, 2026-12-19: kainų pataisos su šaltiniais (prices-sheet.js generuojamas iš lentelės ir ranka nekeičiamas, todėl pataisos – čia,
     kraunamos PO lentelės sujungimo; site-prices.js kviečia N.applyPriceRev dar kartą po lapo „Aplinka“) ----
     Eilutė: id, m, d (€/vnt), h; u, name – tik naujoms; source – šaltinis (paieška 2026-12-19; „±“ – skelbimų intervalas, ne statistika);
     est: true – prielaida (src 'est', „prielaida – tikslinama“), kitaip eilutė lieka lentelės (src 'sheet').
     Palyginimui: įrengtos dangos – pagrindas + danga (docs/komanda/kainos-saltiniai.md). */
  const REV_DATE = '2026-12-20';
  N.PRICE_REV = { date: REV_DATE, rows: [
    // --- 1) kainų lapo spragos (ATASKAITA-2026-12-14, 5 sk.) ---
    { id: 'PF-PAX-DRAWER50', m: 25, d: 0, h: 0, u: 'vnt', name: 'KOMPLEMENT stalčius 50×58', est: true, source: 'IKEA AT (ikea.com/at), 2026-02: 25 € (balta / tamsiai pilka); ikea.lt nepatikrinta' },
    { id: 'PF-PAX-DRAWER75', m: 30, d: 0, h: 0, u: 'vnt', name: 'KOMPLEMENT stalčius 75×58', est: true, source: 'IKEA AT, 2026-02: 30 € (balta; akcija 27 €); ikea.lt nepatikrinta' },
    { id: 'PF-PAX-DRAWER100', m: 35, d: 0, h: 0, u: 'vnt', name: 'KOMPLEMENT stalčius 100×58', est: true, source: 'IKEA BE / DE, 2026-03: 35 €; ikea.lt nepatikrinta' },
    { id: 'PF-PAX-SLIDE', m: 85, d: 12, h: 0.4, u: 'vnt', name: 'PAX stumdomos durys (1 varstas su bėgeliu) ir montavimas', est: true, source: 'IKEA EE / LV, 2026: HASVIK 150×236 pora 170 € ⇒ ~85 € varstui su bėgeliu; AULI su veidrodžiu 270 € / pora (premium ~135 €); montavimas 12 € / varstui – prielaida' },
    { id: 'PF-ENHET-DOORS', m: 13, d: 3, h: 0.1, u: 'vnt', name: 'ENHET durys su rankenėle ir pakabinimu', est: true, source: 'IKEA AT 2026-10: ENHET durys 40×75 – 11 €; DRAGSMARK rankenėlės 2 vnt. 3–4 €; kabinimas – prielaida' },
    { id: 'PF-ENHET-B40', m: 75, d: 0, h: 0, u: 'vnt', name: 'ENHET apatinė spintelė 40', est: true, source: 'proporcingai lapo ENHET 60 (95 €); prielaida – tikslinama pagal ikea.lt' },
    { id: 'PF-ENHET-B80', m: 115, d: 0, h: 0, u: 'vnt', name: 'ENHET apatinė spintelė 80', est: true, source: 'proporcingai lapo ENHET 60 (95 €); prielaida – tikslinama pagal ikea.lt' },
    { id: 'PF-VENTO-W30', m: 33, d: 0, h: 0, u: 'vnt', name: 'VENTO pakabinama spintelė 30', est: true, source: '≈ 75 % tos pačios linijos apatinės D-30 (44,92 €, lapas PS-03.1); prielaida – tikslinama' },
    { id: 'PF-VENTO-W50', m: 44, d: 0, h: 0, u: 'vnt', name: 'VENTO pakabinama spintelė 50', est: true, source: '≈ 75 % apatinės linijos (D-40 51,11 → D-60 68,15 €); prielaida – tikslinama' },
    { id: 'PF-VENTO-W60', m: 50, d: 0, h: 0, u: 'vnt', name: 'VENTO pakabinama spintelė 60', est: true, source: '≈ 75 % apatinės D-60 (68,15 €); prielaida – tikslinama' },
    { id: 'PF-VENTO-W80', m: 62, d: 0, h: 0, u: 'vnt', name: 'VENTO pakabinama spintelė 80', est: true, source: '≈ 75 % apatinės linijos (~80 cm ≈ 83 €); prielaida – tikslinama' },
    { id: 'PF-VENTO-W', m: 50, d: 0, h: 0, u: 'kompl.', name: 'VENTO pakabinamos spintelės (komplektas)', est: true, source: 'kaip PF-VENTO-W60; prielaida – tikslinama' },
    { id: 'PER-03', m: 24, d: 18, h: 0.6, source: 'sijos C24 ~8 €/m² medžiagų + ~8 € darbo; šiltinimas bire vata 10–12 €/m² (paslaugos.lt perdangos šiltinimas, 2026-12-19); garo plėvelė nuo 7 €/m²; kainų pokalbis 2026-12-14: 40–45 €/m² → 42', est: true },
    { id: 'APL-ZEM-01', m: 0, d: 16.5, h: 0.1, source: 'paslaugos.lt (2026-12-19): mini ekskavatorius su operatoriumi nuo 35–55 €/h, savivartis nuo 30 € pristatymas; mažiems kiekiams (< 30 m³) skelbiama ~25 €/m³; namo mastelio kiekiams ~12–18 €/m³ → 16,5', est: true },
    // --- 0) savininko sprendimai 2026-12-20 ---
    { id: 'PAM-08', m: 108, d: 92, h: 1.6, source: 'savininko sprendimas 2026-12-20: atraminė sienutė 200 €/m² (dabartinė ekonomika; lapas 130, informatoriai ~230 €/m²)' },
    // --- antresolės (tuštumos) turėklas: atskiras kodas (P p-erdves.js), kaina – iš IŠORĖ turėklų duomenų (data/isore/turekliai.json) ---
    { id: 'PAR-07', m: 0, d: 220, h: 5, u: 'kompl.', name: 'Pastato sandarumo bandymas (n50, akredituotas)', est: true, source: 'paslaugos.lt (Sandarumo centras, akredituotas bandymas nuo 200 €; kitas teikėjas 200 € galutinė; paieška 2026-12-21); dideliam namui + ~10 % – prielaida, tikslinama' },
    { id: 'PAR-08', m: 0, d: 850, h: 14, u: 'kompl.', name: 'Baigiamieji dokumentai: energinio naudingumo sertifikatas, kadastriniai matavimai, deklaracija', est: true, source: 'EN sertifikatas A+/A++ nuo 220–380 € (paslaugos.lt, 1551.lt; paieška 2026-12-21); kadastriniai matavimai ir inventorizacija ~ 550 € – kaina neskelbiama, prielaida, tikslinama' },
    { id: 'LAI-05', m: 100, d: 35, h: 1.2, u: 'm', name: 'Antresolės turėklas (plienas / nerūdijantis, metalas)', est: true, source: 'data/isore/turekliai.json (paieška 2026-12-19): plieno / inox turėklų medžiaga mediana 100 €/m (85–160; paslaugos.lt tiekėjai, turekluelementai.lt, tureklai.eu); montavimas ~35 €/m – prielaida, tikslinama' },
    // --- kaminai (X / Išorė p.roof.chimneys; gaminių kainos – data/isore/stogo-priedai.json, paieška 2026-12-19; montavimas – prielaida) ---
    { id: 'KAM-01', m: 228, d: 110, h: 1.5, u: 'm', name: 'Kaminas iš modulinių blokų, tinkuotas (Schiedel Isokern / Rondo)', est: true, source: 'ronali.lt (2026-12-19; https://ronali.lt/preke/schiedel-isokern-em-kamino-blokelis-o200-mm-025-m-ron1051044/): Schiedel Isokern EM kamino blokelis Ø200, 0,25 m – 57 € ⇒ 228 €/m; montavimas ir apdaila ~110 €/m – prielaida, tikslinama' },
    { id: 'KAM-02', m: 159, d: 45, h: 0.8, u: 'm', name: 'Izoliuotas plieninis dūmtraukis Ø150 (dvisienis)', est: true, source: 'enoriu.lt (2026-12-19; https://enoriu.lt/c-izoliuoti-kaminai-ir-jungtys/33170-dvisienis-izoliuotas-nerudijancio-plieno-dumtraukis-jeremias-dw13-dn150x1m-240000024071.html): Jeremias DW13 Dn150, 1 m – 159 €; montavimas ~45 €/m – prielaida, tikslinama' },
    { id: 'KAM-03', m: 38, d: 40, h: 0.8, u: 'vnt', name: 'Ventiliacinis kaminėlis Ø150', est: true, source: 'statybapigiau.lt (2026-12-19; https://www.statybapigiau.lt/ventiliacinis-kaminelis-ventos-x-150d-ral8004-plytine-597): Ventos X 150D – 37,82 € (su PVM); montavimas ~40 € – prielaida, tikslinama' },
    // --- 3) informatorių duomenys (data/informatoriai/darbai.csv, šaka duomenys/informatoriai): atraminė sienutė buvo per pigi ---
    // --- 2) lauko dangos: įrengta danga = pagrindas + danga (lapo „Aplinka“ DNG / TER; APL-* – senas lapas „Katalogas“) ---
    // trinkelės: DNG-01 27 + DNG-02 25 = 52 €/m² (rinka su medžiagomis 23–50, „sumuštinis“ nuo 42–48; granitas / klinkeris nuo 50); APL-03 buvo 65 (be pagrindo ir tos pačios kokybės)
    // terasa: pušis TER-01 67 + poliai ~4,4 = ~71; maumedis / WPC TER-02/03 85 + 4,4 = ~89; APL-06 „Terasa prie namo“ = maumedis / WPC klasė (89), buvo 95
    { id: 'APL-06', m: 48.5, d: 40.5, h: 1.3, source: 'TER-02 maumedis / TER-03 WPC (45 + 40 = 85 €/m²) + poliai TER-04 ~4,4 €/m² = ~89 €/m²; paslaugos.lt 2026-12-19: pušis su medžiagomis 50–90 €/m², maumedis / WPC 115 €/m² (įrengta neaišku). Anksčiau 95' },
    // --- 4) APLINKA / IŠORĖ prašymai (2026-12-19): atskiri žemės darbų kodai, trinkelės 16 €/m², priedų ir tvorų kainų sutikrinimas ---
    // žemės darbai: ekskavatorius su operatoriumi 30–45 €/h (paslaugos.lt kainų lentelė 2026; informatoriai darbai.csv), ~10 m³/h su sukrovimu → kasimas ~3,5 €/m³;
    // išvežimas savivarčiu (28–40 €/h) + priėmimo mokestis: skelbimai 10–30 €/m³ (statybinių atliekų / grunto išvežimas) → 13 €/m³; suma 16,5 = APL-ZEM-01
    { id: 'APL-ZEM-02', m: 0, d: 3.5, h: 0.05, u: 'm³', name: 'Grunto kasimas ir sukrovimas (be išvežimo)', est: true, source: 'paslaugos.lt kainų lentelė 2026: ekskavatorius su operatoriumi 30–45 €/h, mini 25–35 €/h; ~10 m³/h (kasimas + sukrovimas į krūvą / savivartį) → 3,5 €/m³ – prielaida; naudoti, kai gruntas lieka sklype (užpylimui)' },
    { id: 'APL-ZEM-03', m: 0, d: 13, h: 0.05, u: 'm³', name: 'Grunto išvežimas ir priėmimas', est: true, source: 'paslaugos.lt skelbimai 2026-12-19: statybinių atliekų / grunto išvežimas 10–30 €/m³; savivartis 28–40 €/h; 13 €/m³ – prielaida (be priėmimo vietos mokesčio ±5 €/m³)' },
    { id: 'APL-LYG-01', m: 0, d: 1.5, h: 0.02, u: 'm²', name: 'Aikštelės lyginimas ir planiravimas (mechanizuotai)', est: true, source: 'finonamai.lt mechanizuotas sklypo paruošimas nuo 1,2 €/m² (be juodžemio, data nenurodyta); paslaugos.lt lyginimas 30–45 €/val. (vid. 37) → 1,5 €/m² – prielaida' },
    { id: 'APL-COK-01', m: 55, d: 40, h: 1.6, u: 'm²', name: 'Cokolio / atraminė juosta, monolitinė 25 cm (aukštesnis cokolis)', est: true, source: 'monolitinė siena 25 cm: betonas ~0,25 m³ × ~220 €/m³ (su pompa) + armatūra, klojiniai, darbas; informatoriai darbai.csv: atraminė siena 120–800 €/m³ → ~95 €/m² – prielaida, tikslinti rangovo pasiūlyme' },
    // trinkelės (IŠORĖ): gamintojų kainynai BM 17, Brikers 16 €/m²; Senukai 10,5–14 → 16; DNG-01 16 + 15 klojimas + DNG-02 25 = 56 (45–58 rinka su pagrindu)
    { id: 'DNG-01', m: 16, d: 15, source: 'Betono mozaika kainynas 2026-03-02: Prizma 6 pilka 17 €/m²; Brikers 2026: 16 €/m²; Senukai 10,5–14 €/m²; klojimas 11–30 (vid. 15) €/m² paslaugos.lt (data/isore/lauko-dangos.json paverPriceCheck)' },
    { id: 'APL-03', m: 31, d: 25, h: 0.8, source: 'DNG-01 (16 + 15) + DNG-02 pagrindas (15 + 10) = 56 €/m² įrengta; paslaugos.lt 2026-12-19: su pagrindu ir medžiagomis 35–60 €/m² (mediana 44); gamintojų kainynai 2026: trinkelė 16–17 €/m²' },
    { id: 'DNG-02B', m: 15.5, d: 10, h: 0.33, u: 'm²', name: 'Pagrindas trinkelėms – sunkiajam transportui (automobiliai)', est: true, source: 'kiemodarbai.lt (per IŠORĖ data/isore/lauko-dangos.json): pagrindas sunkiajam transportui ~25,5 €/m² (storesnis skaldos sluoksnis); prielaida, tikslinti' },
    // sniego užtvarai: IŠORĖ 4 eil. mediana 5,9 €/m (1,5–13,6) tik medžiaga → 8 + montavimas
    { id: 'STD-25', m: 8, d: 11.5, h: 0.3, source: 'IŠORĖ stogo-priedai.json (4 eil. 2026-12-19): sniego užtvarai medžiaga mediana 5,9 €/m (1,5–13,6), plieninis komplektas ~8 €/m; montavimas 10–13 €/m paslaugos.lt' },
    // palangė: IŠORĖ 4 eil. mediana 4,9 €/m (3,6–6,7); lapo 10 + 30 montavimas (skardos / aliuminio palangė su sandarinimu)
    { id: 'LAN-08', m: 7, d: 15, h: 0.4, est: true, source: 'IŠORĖ stogo-priedai.json: išorinė aliuminio / skardos palangė mediana 4,9 €/m (3,6–6,7) su PVM; su kronšteinais / galiniais dangteliais ~7 €/m; montavimas ~15 €/m – prielaida (lape 10 + 30 „Reikia patikrinti“)' },
    { id: 'STD-21', m: 13, d: 9, h: 0.3, source: 'IŠORĖ stogo-priedai.json: kraigo elementai 5 eil. mediana 12,6 €/m (2026-12-19)' },
    { id: 'STD-22', m: 8, d: 8, h: 0.25, source: 'IŠORĖ stogo-priedai.json: vėjalentės 4 eil. mediana 7,8 €/m (2026-12-19)' },
    // tvoros: tvora.eu medžiaga (su PVM) 3D 4 mm 10,9; 3D 5 mm 14,7; 2D 6/5/6 21–24; 2DS 36,6 €/m (segmentas + stulpas); montavimas 8–15 €/m; surenkamas pamatas ~8 €/m
    { id: 'LAN-07', m: 12, d: 18, h: 0.4, est: true, source: 'informatoriai darbai.csv (paslaugos.lt kainų lentelė 2026): palangių montavimas 10–20 €/m (vid. 13); lapo „Reikia patikrinti“ buvo 24 €/m; vidinė palangė su sandarinimu ~18 €/m – prielaida' },
    { id: 'TVR-01B', m: 22.5, d: 12, h: 0.4, u: 'm', name: 'Segmentinė 2D tvora 6/5/6 su stulpais', est: true, source: 'tvora.eu 2026-12-19: 2D 6/5/6 H1430–1630 + stulpas 21,3–24 €/m medžiaga; montavimas 8–15 €/m (data/isore/tvoros.json priceCheck)' },
    { id: 'TVR-01C', m: 36.5, d: 13, h: 0.45, u: 'm', name: 'Segmentinė 2DS tvora (sustiprinta) su stulpais', est: true, source: 'tvora.eu 2026-12-19: 2DS H1830 + stulpas 36,6 €/m medžiaga; montavimas 8–15 €/m' },
    { id: 'TVR-PAM', m: 8, d: 2, h: 0.1, u: 'm', name: 'Tvoros surenkamas pamatas (DOX / pamatėlis)', est: true, source: 'tvora.eu 2026-12-19: surenkamas pamatas DOX20 ~8,1 €/m; montavimas ~2 €/m – prielaida' },
    { id: 'TVR-MED', m: 45, d: 25, h: 0.8, u: 'm²', name: 'Medinė (termomedžio) tvora', est: true, source: 'tvora.eu Thermo-D / paslaugos.lt 2026-12-19: įrengta ~58–83 €/m² (100–150 €/m esant 1,8 m); 70 €/m² – prielaida (data/isore/tvoros.json)' },
    // --- 5) stogo karkaso mediena ir plėvelė (paieška 2026-12-19; skelbimų / parduotuvių orientyrai, ne statistika) ---
    { id: 'STK-01', m: 420, d: 220, h: 9, est: true, source: 'paslaugos.lt / skelbiu.lt 2026-12-19: kalibruota C24 nuo 320–370 €/m³ (neto, be mokesčio), mažmena 45×145×4800 ≈ 420 €/m³; nekalibruota 165–240 €/m³; 420 – C24 mažmena su PVM, darbas 220 €/m³ – prielaida' },
    { id: 'INZ-81', m: 12, d: 7, h: 0.15, u: 'm', name: 'Lauko nuotekų vamzdis PVC Ø160', est: true, source: 'kaina24.lt / kainos.lt 2026-12-19: PVC Ø160 SN8 3 m 24,90–29,90 € ⇒ 8,3–10 €/m (SN4 ≈ 6,7 €/m); 12 €/m = vamzdis + jungtys / lenkiniai ~20 %; montavimas (7 €/m) ir šulinių kaina – prielaida, tikslinama' },
    { id: 'STD-18', m: 16, d: 11, h: 0.35, u: 'm', name: 'Parapeto skarda', est: true, source: 'informatoriai darbai.csv (paslaugos.lt, cpm-construction): PVC parapeto apdaila – darbas 12 €/m (mūsų darbas 11); medžiaga 16 €/m – prielaida, tikslinama' },
    { id: 'STK-04', m: 1.3, d: 0.9, h: 0.02, est: true, source: 'kaina24.lt (Ermitažas) 2026: difuzinė plėvelė 90–130 g/m² 0,6–0,9 €/m², Tyvek Pro 124 g/m² ≈ 2,25 €/m², Strotex Q 170 g/m² 1,13 €/m²; 1,3 €/m² su 10 % užlaidomis (buvo 2,4 – Tyvek klasė)' },
    // VISKAS-BEGIN (generuota: node tools/kainos-viskas.js iš data/informatoriai/viskas-namuose.js – ranka neredaguoti)
    { id: 'NAM-PAV-01-E', m: 13, d: 17, h: 0.7, u: 'm²', name: "Liejamos epoksidinės grindys – ekonomiškai: Liejama epoksido danga 2–3 mm, vienspalvė", est: true, date: '2026-12-21', source: "ekspertai.lt: liejamos nuo 25 €/m² + PVM (≈ 30 su PVM), poliuretaninės nuo 35 €/m² + PVM (≈ 42); paslaugos.lt epoksidinės grindys nuo 12–45 €/m² (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-PAV-01-O', m: 22, d: 20, h: 0.7, u: 'm²', name: "Liejamos epoksidinės grindys – optimaliai: Poliuretano-epoksido sistema 3–4 mm, atspari dilimui", est: true, date: '2026-12-21', source: "ekspertai.lt: liejamos nuo 25 €/m² + PVM (≈ 30 su PVM), poliuretaninės nuo 35 €/m² + PVM (≈ 42); paslaugos.lt epoksidinės grindys nuo 12–45 €/m² (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-PAV-01-P', m: 45, d: 35, h: 0.7, u: 'm²', name: "Liejamos epoksidinės grindys – premium: Dekoratyvinė (skeveldros / metalizuota) epoksido sistema su poliuretano lakavimu", est: true, date: '2026-12-21', source: "ekspertai.lt: liejamos nuo 25 €/m² + PVM (≈ 30 su PVM), poliuretaninės nuo 35 €/m² + PVM (≈ 42); paslaugos.lt epoksidinės grindys nuo 12–45 €/m² (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    { id: 'NAM-PAV-02-E', m: 20, d: 25, h: 1.2, u: 'm²', name: "Mikrocementas (grindims / sienoms) – ekonomiškai: Mikrocementas sienoms, 2 sluoksniai + lakas", est: true, date: '2026-12-21', source: "meba.lt: 45–150 €/m² su darbu (sienos 45–90, grindys 60–120, šlapios patalpos 80–150); balticdeco.lt: sienos nuo 55, grindys nuo 75 €/m² be PVM (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-PAV-02-O', m: 40, d: 45, h: 1.2, u: 'm²', name: "Mikrocementas (grindims / sienoms) – optimaliai: Mikrocementas grindims, pilna sistema (gruntas, 2 sluoksniai, hidrofobinis lakas)", est: true, date: '2026-12-21', source: "meba.lt: 45–150 €/m² su darbu (sienos 45–90, grindys 60–120, šlapios patalpos 80–150); balticdeco.lt: sienos nuo 55, grindys nuo 75 €/m² be PVM (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-PAV-02-P', m: 60, d: 75, h: 1.2, u: 'm²', name: "Mikrocementas (grindims / sienoms) – premium: Mikrocementas šlapioms patalpoms (dušas, vonia), su hidroizoliacija", est: true, date: '2026-12-21', source: "meba.lt: 45–150 €/m² su darbu (sienos 45–90, grindys 60–120, šlapios patalpos 80–150); balticdeco.lt: sienos nuo 55, grindys nuo 75 €/m² be PVM (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    { id: 'NAM-PAV-03-E', m: 4, d: 16, h: 0.5, u: 'm²', name: "Poliruotas (šlifuotas) betonas – ekonomiškai: Esamo betono šlifavimas + poliravimas (matinis)", est: true, date: '2026-12-21', source: "paslaugos.lt (Velve M.S.T., MAPEI): šlifavimas 6–12, poliravimas 15–30 €/m²; tiekėjas: pilna poliruota danga nuo ≈ 42 €/m² su PVM, esamo betono poliravimas nuo ≈ 50 (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-PAV-03-O', m: 20, d: 22, h: 0.5, u: 'm²', name: "Poliruotas (šlifuotas) betonas – optimaliai: Šlifuotas poliruotas betonas su impregnavimu (medžiaga ir darbas)", est: true, date: '2026-12-21', source: "paslaugos.lt (Velve M.S.T., MAPEI): šlifavimas 6–12, poliravimas 15–30 €/m²; tiekėjas: pilna poliruota danga nuo ≈ 42 €/m² su PVM, esamo betono poliravimas nuo ≈ 50 (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-PAV-03-P', m: 25, d: 35, h: 0.5, u: 'm²', name: "Poliruotas (šlifuotas) betonas – premium: Nauja šlifuojama betono plokštė su užpildu, aukštas blizgesys + remontas", est: true, date: '2026-12-21', source: "paslaugos.lt (Velve M.S.T., MAPEI): šlifavimas 6–12, poliravimas 15–30 €/m²; tiekėjas: pilna poliruota danga nuo ≈ 42 €/m² su PVM, esamo betono poliravimas nuo ≈ 50 (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    { id: 'NAM-PAV-04-E', m: 40, d: 50, h: 1.8, u: 'm²', name: "Teracas (terrazzo) grindys – ekonomiškai: Cementinis terrazzo, plonasluoksnis, pilkas užpildas", est: true, date: '2026-12-21', source: "paslaugos.lt (Velve M.S.T., MAPEI Lietuva): terrazzo (teracas) individualiems projektams nuo 150 €/m² – vienintelis aiškus šaltinis; kitos pakopos – prielaida (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-PAV-04-O', m: 70, d: 80, h: 1.8, u: 'm²', name: "Teracas (terrazzo) grindys – optimaliai: Terrazzo liejamas vietoje, spalvotas užpildas, šlifuotas", est: true, date: '2026-12-21', source: "paslaugos.lt (Velve M.S.T., MAPEI Lietuva): terrazzo (teracas) individualiems projektams nuo 150 €/m² – vienintelis aiškus šaltinis; kitos pakopos – prielaida (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-PAV-04-P', m: 110, d: 110, h: 1.8, u: 'm²', name: "Teracas (terrazzo) grindys – premium: Terrazzo individualus dizainas su marmuro užpildu ir žalvario juostomis", est: true, date: '2026-12-21', source: "paslaugos.lt (Velve M.S.T., MAPEI Lietuva): terrazzo (teracas) individualiems projektams nuo 150 €/m² – vienintelis aiškus šaltinis; kitos pakopos – prielaida (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    { id: 'NAM-PAV-05-E', m: 20, d: 18, h: 0.6, u: 'm²', name: "Kamštinės grindys – ekonomiškai: Klijuojamos kamščio plytelės, ploni (4 mm)", est: true, date: '2026-12-21', source: "statybos.lt / ekspertai.lt: kamštinė danga 20–65 €/m² (klijuojama pigesnė); gerosgrindys.lt Wicanders CorkPure 34,90 €/m²; klojimo darbas – analogiškas plytelėms 25–35 €/m² (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-PAV-05-O', m: 35, d: 25, h: 0.6, u: 'm²', name: "Kamštinės grindys – optimaliai: Klijuojamos kamščio plytelės Wicanders tipo + lakas", est: true, date: '2026-12-21', source: "statybos.lt / ekspertai.lt: kamštinė danga 20–65 €/m² (klijuojama pigesnė); gerosgrindys.lt Wicanders CorkPure 34,90 €/m²; klojimo darbas – analogiškas plytelėms 25–35 €/m² (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-PAV-05-P', m: 60, d: 30, h: 0.6, u: 'm²', name: "Kamštinės grindys – premium: Kamštinė parketlentė (plaukiojanti, 7–10 mm, Amorim) su pagrindu", est: true, date: '2026-12-21', source: "statybos.lt / ekspertai.lt: kamštinė danga 20–65 €/m² (klijuojama pigesnė); gerosgrindys.lt Wicanders CorkPure 34,90 €/m²; klojimo darbas – analogiškas plytelėms 25–35 €/m² (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    { id: 'NAM-PAV-06-E', m: 12, d: 23, h: 0.9, u: 'm²', name: "Dekoratyvinis tinkas (venecijietiškas, struktūrinis) – ekonomiškai: Struktūrinis dekoratyvinis tinkas (barkelis, „avinėlis“)", est: true, date: '2026-12-21', source: "meba.lt: dekoratyvinis tinkavimas nuo 15 €/m²; Vilniaus tinkuotojai 2026: Venecijos tinkas 35–80, klasikinis 40–70, poliruotas 60–120, su metalu 70–130 €/m² (darbas su medžiaga) (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-PAV-06-O', m: 22, d: 33, h: 0.9, u: 'm²', name: "Dekoratyvinis tinkas (venecijietiškas, struktūrinis) – optimaliai: Klasikinis Venecijos tinkas, 2–3 sluoksniai su vašku", est: true, date: '2026-12-21', source: "meba.lt: dekoratyvinis tinkavimas nuo 15 €/m²; Vilniaus tinkuotojai 2026: Venecijos tinkas 35–80, klasikinis 40–70, poliruotas 60–120, su metalu 70–130 €/m² (darbas su medžiaga) (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-PAV-06-P', m: 45, d: 55, h: 0.9, u: 'm²', name: "Dekoratyvinis tinkas (venecijietiškas, struktūrinis) – premium: Poliruotas / veidrodinis Venecijos tinkas su metalo dalelėmis", est: true, date: '2026-12-21', source: "meba.lt: dekoratyvinis tinkavimas nuo 15 €/m²; Vilniaus tinkuotojai 2026: Venecijos tinkas 35–80, klasikinis 40–70, poliruotas 60–120, su metalu 70–130 €/m² (darbas su medžiaga) (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    { id: 'NAM-PAV-07-E', m: 37, d: 30, h: 1.4, u: 'm²', name: "Natūralaus akmens plokštės (grindims / sienoms / fasadui) – ekonomiškai: Skalūnas / grindinio plokštės 1–3 cm + klijai ir siūlės", est: true, date: '2026-12-21', source: "akmenys.lt: grindinio plokštės 27–31 €/m²; skalūnas 28,55; akmensklasika.lt: kalkakmenis grindims 45–95, fasadui 85–160 €/m²; klijai 5–15, siūlės 3–5, klojimas 30–70 €/m² (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-PAV-07-O', m: 55, d: 50, h: 1.4, u: 'm²', name: "Natūralaus akmens plokštės (grindims / sienoms / fasadui) – optimaliai: Granitas / skalūnas 2 cm, klijai C2, siūlių užpildas", est: true, date: '2026-12-21', source: "akmenys.lt: grindinio plokštės 27–31 €/m²; skalūnas 28,55; akmensklasika.lt: kalkakmenis grindims 45–95, fasadui 85–160 €/m²; klijai 5–15, siūlės 3–5, klojimas 30–70 €/m² (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-PAV-07-P', m: 120, d: 70, h: 1.4, u: 'm²', name: "Natūralaus akmens plokštės (grindims / sienoms / fasadui) – premium: Kalkakmenis / travertinas 2,5 cm, didelis formatas", est: true, date: '2026-12-21', source: "akmenys.lt: grindinio plokštės 27–31 €/m²; skalūnas 28,55; akmensklasika.lt: kalkakmenis grindims 45–95, fasadui 85–160 €/m²; klijai 5–15, siūlės 3–5, klojimas 30–70 €/m² (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    { id: 'NAM-SAU-01-E', m: 3000, d: 1000, h: 40, u: 'kompl.', name: "Sauna – elektrinė (įrengta, kabina / pirtelė) – ekonomiškai: Surenkama kabina 2–4 vietų su elektrine krosnele", est: true, date: '2026-12-21', source: "pirciumeistrai.lt / ekspertai.lt: sauna 2 000–8 000 €, 10–15 m² modulinė su elektrine krosnele 8 000–15 000 €; krosnelės (Harvia 9 kW 359 €) kainos.lt (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-SAU-01-O', m: 6200, d: 2800, h: 40, u: 'kompl.', name: "Sauna – elektrinė (įrengta, kabina / pirtelė) – optimaliai: Individualiai įrengta sauna 6–8 m² su elektrine krosnele, apdaila, apšvietimu", est: true, date: '2026-12-21', source: "pirciumeistrai.lt / ekspertai.lt: sauna 2 000–8 000 €, 10–15 m² modulinė su elektrine krosnele 8 000–15 000 €; krosnelės (Harvia 9 kW 359 €) kainos.lt (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-SAU-01-P', m: 11000, d: 4000, h: 40, u: 'kompl.', name: "Sauna – elektrinė (įrengta, kabina / pirtelė) – premium: Modulinė 10–15 m² pirtis su premium krosnele, stiklu, prieškambariu", est: true, date: '2026-12-21', source: "pirciumeistrai.lt / ekspertai.lt: sauna 2 000–8 000 €, 10–15 m² modulinė su elektrine krosnele 8 000–15 000 €; krosnelės (Harvia 9 kW 359 €) kainos.lt (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    { id: 'NAM-SAU-02-E', m: 6000, d: 3000, h: 80, u: 'kompl.', name: "Sauna / pirtis – malkinė – ekonomiškai: Malkinė pirtelė 8–10 m² (krosnis, dūmtraukis, vidaus apdaila)", est: true, date: '2026-12-21', source: "pirciumeistrai.lt: 20–30 m² malkinė pirtis su persirengimu ir pilna apdaila 20 000–40 000 €; malkinės krosnys nuo ≈ 325 € (kainos.lt) – mažos pakopos prielaida (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-SAU-02-O', m: 13000, d: 6000, h: 80, u: 'kompl.', name: "Sauna / pirtis – malkinė – optimaliai: Malkinė pirtis 15–20 m² su poilsio patalpa ir apdaila", est: true, date: '2026-12-21', source: "pirciumeistrai.lt: 20–30 m² malkinė pirtis su persirengimu ir pilna apdaila 20 000–40 000 €; malkinės krosnys nuo ≈ 325 € (kainos.lt) – mažos pakopos prielaida (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-SAU-02-P', m: 24000, d: 12000, h: 80, u: 'kompl.', name: "Sauna / pirtis – malkinė – premium: 20–30 m² pirtis su malkine krosnimi, persirengimo patalpa, pilna apdaila", est: true, date: '2026-12-21', source: "pirciumeistrai.lt: 20–30 m² malkinė pirtis su persirengimu ir pilna apdaila 20 000–40 000 €; malkinės krosnys nuo ≈ 325 € (kainos.lt) – mažos pakopos prielaida (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    { id: 'NAM-SAU-03-E', m: 1300, d: 200, h: 8, u: 'vnt', name: "Infraraudonųjų spindulių sauna (kabina) – ekonomiškai: Kabina 1–2 vietų (kaina24.lt nuo 79 €, tipinė 1 000–1 500)", est: true, date: '2026-12-21', source: "kaina24.lt: infraraudonųjų saunų kainos 78,90–5 984 €; Harvia Onni Mini 2 850 € (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-SAU-03-O', m: 3000, d: 500, h: 8, u: 'vnt', name: "Infraraudonųjų spindulių sauna (kabina) – optimaliai: Kabina 2–3 vietų, medis (hemlock / kedras), pilno spektro", est: true, date: '2026-12-21', source: "kaina24.lt: infraraudonųjų saunų kainos 78,90–5 984 €; Harvia Onni Mini 2 850 € (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-SAU-03-P', m: 5500, d: 800, h: 8, u: 'vnt', name: "Infraraudonųjų spindulių sauna (kabina) – premium: Prabangi kabina 4 vietų (Harvia Onni, iki 5 984 €)", est: true, date: '2026-12-21', source: "kaina24.lt: infraraudonųjų saunų kainos 78,90–5 984 €; Harvia Onni Mini 2 850 € (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    { id: 'NAM-ZID-01-E', m: 1500, d: 1000, h: 40, u: 'vnt', name: "Židinys – malkinis (įdėklas su apdaila, be dūmtraukio) – ekonomiškai: Įdėklas 7 kW (Thorma Domino ≈ 720 €) su paprasta apdaila", est: true, date: '2026-12-21', source: "kaina24.lt (židinio įdėklai 11–7 756 €): Thorma 720–1 248 €, Kawmet 17,5 kW ≈ 1 321 €; montavimas ir apdaila – prielaida; dūmtraukis – KAM-02 (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-ZID-01-O', m: 2800, d: 1700, h: 40, u: 'vnt', name: "Židinys – malkinis (įdėklas su apdaila, be dūmtraukio) – optimaliai: Įdėklas 11,5 kW (Landscape ≈ 1 250 €) + mūrinė / plokščių apdaila", est: true, date: '2026-12-21', source: "kaina24.lt (židinio įdėklai 11–7 756 €): Thorma 720–1 248 €, Kawmet 17,5 kW ≈ 1 321 €; montavimas ir apdaila – prielaida; dūmtraukis – KAM-02 (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-ZID-01-P', m: 6000, d: 3000, h: 40, u: 'vnt', name: "Židinys – malkinis (įdėklas su apdaila, be dūmtraukio) – premium: Ketaus įdėklas 17,5 kW (Kawmet ≥ 1 320 €) + individuali akmens apdaila", est: true, date: '2026-12-21', source: "kaina24.lt (židinio įdėklai 11–7 756 €): Thorma 720–1 248 €, Kawmet 17,5 kW ≈ 1 321 €; montavimas ir apdaila – prielaida; dūmtraukis – KAM-02 (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    { id: 'NAM-ZID-02-E', m: 2000, d: 1000, h: 30, u: 'vnt', name: "Židinys – dujinis – ekonomiškai: Dujinis židinys su stikliniu fasadu (paprastas) + dujotiekio prijungimas", est: true, date: '2026-12-21', source: "Lietuvos viešų kainų dujiniams židiniams nerasta (paieška 2026-12-21) – visi skaičiai prielaida, tikslinama (palyginimas: bioetanolio 939–1 900 €, malkinio įdėklo 720–1 320 €) (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-ZID-02-O', m: 3800, d: 1700, h: 30, u: 'vnt', name: "Židinys – dujinis – optimaliai: Dujinis židinys, uždaras, su nuotolinio valdymo pultu", est: true, date: '2026-12-21', source: "Lietuvos viešų kainų dujiniams židiniams nerasta (paieška 2026-12-21) – visi skaičiai prielaida, tikslinama (palyginimas: bioetanolio 939–1 900 €, malkinio įdėklo 720–1 320 €) (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-ZID-02-P', m: 7500, d: 2500, h: 30, u: 'vnt', name: "Židinys – dujinis – premium: Dujinis židinys, panoraminis, individuali apdaila", est: true, date: '2026-12-21', source: "Lietuvos viešų kainų dujiniams židiniams nerasta (paieška 2026-12-21) – visi skaičiai prielaida, tikslinama (palyginimas: bioetanolio 939–1 900 €, malkinio įdėklo 720–1 320 €) (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    { id: 'NAM-ZID-03-E', m: 650, d: 50, h: 6, u: 'vnt', name: "Židinys – bioetanolio (biožidinys) – ekonomiškai: Biožidinys 60–80 cm (įmontuojamas arba sieninis)", est: true, date: '2026-12-21', source: "pigu.lt / lume.lt / antakmene.lt: biožidiniai 600–1 500 €; įmontuojami 939 (80 cm) – 1 099 € (120 cm); Foco One 1 000 – 1 900 € (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-ZID-03-O', m: 1000, d: 100, h: 6, u: 'vnt', name: "Židinys – bioetanolio (biožidinys) – optimaliai: Įmontuojamas biožidinys 80–120 cm (939–1 099 €)", est: true, date: '2026-12-21', source: "pigu.lt / lume.lt / antakmene.lt: biožidiniai 600–1 500 €; įmontuojami 939 (80 cm) – 1 099 € (120 cm); Foco One 1 000 – 1 900 € (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-ZID-03-P', m: 2300, d: 200, h: 6, u: 'vnt', name: "Židinys – bioetanolio (biožidinys) – premium: Biožidinys su stikliniu fasadu ir valdymu (Foco One 1 000 – 1 900 €) + nišos apdaila", est: true, date: '2026-12-21', source: "pigu.lt / lume.lt / antakmene.lt: biožidiniai 600–1 500 €; įmontuojami 939 (80 cm) – 1 099 € (120 cm); Foco One 1 000 – 1 900 € (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    { id: 'NAM-ZID-04-E', m: 1700, d: 1100, h: 50, u: 'vnt', name: "Židinys – įmontuojamas (uždaras, su stiklu, nišoje) – ekonomiškai: Uždaras įdėklas 8 kW nišoje, gipso kartono / plokščių apdaila", est: true, date: '2026-12-21', source: "kaina24.lt židinio įdėklai (Thorma 720–1 248 €, Kawmet iki 1 321+ €); apdailos ir montavimo kainos – prielaida, tikslinama (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-ZID-04-O', m: 3200, d: 2000, h: 50, u: 'vnt', name: "Židinys – įmontuojamas (uždaras, su stiklu, nišoje) – optimaliai: Uždaras įdėklas 11,5 kW + šilumos paskirstymo ortakiai, dekoratyvinė niša", est: true, date: '2026-12-21', source: "kaina24.lt židinio įdėklai (Thorma 720–1 248 €, Kawmet iki 1 321+ €); apdailos ir montavimo kainos – prielaida, tikslinama (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-ZID-04-P', m: 7500, d: 3800, h: 50, u: 'vnt', name: "Židinys – įmontuojamas (uždaras, su stiklu, nišoje) – premium: Panoraminis įdėklas ≥ 15 kW, stiklas iš 2–3 pusių, vandens šildymo kontūras", est: true, date: '2026-12-21', source: "kaina24.lt židinio įdėklai (Thorma 720–1 248 €, Kawmet iki 1 321+ €); apdailos ir montavimo kainos – prielaida, tikslinama (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    { id: 'NAM-KIN-01-E', m: 1700, d: 400, h: 16, u: 'kompl.', name: "Namų kino salė (garsas, vaizdas, laidai) – ekonomiškai: Televizorius / projektorius ≈ 1 500 € + 5.1 sistema ≈ 450 € + laidai", est: true, date: '2026-12-21', source: "kaina24.lt: 5.1 sistemos 62–2 049 €; elesen.lt: Hisense C3 projektorius 1 499 €; manonamai.lt: gera kino sistema 8–10 tūkst. €, projektorius ≥ 2 000 € (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-KIN-01-O', m: 4500, d: 1000, h: 16, u: 'kompl.', name: "Namų kino salė (garsas, vaizdas, laidai) – optimaliai: Projektorius ≥ 2 000 €, ekranas, 7.1 garsas, valdymas", est: true, date: '2026-12-21', source: "kaina24.lt: 5.1 sistemos 62–2 049 €; elesen.lt: Hisense C3 projektorius 1 499 €; manonamai.lt: gera kino sistema 8–10 tūkst. €, projektorius ≥ 2 000 € (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-KIN-01-P', m: 8000, d: 2000, h: 16, u: 'kompl.', name: "Namų kino salė (garsas, vaizdas, laidai) – premium: Specialus kino kambarys: 4K lazerinis projektorius, 9.2 garsas, akustika, tamsinimas", est: true, date: '2026-12-21', source: "kaina24.lt: 5.1 sistemos 62–2 049 €; elesen.lt: Hisense C3 projektorius 1 499 €; manonamai.lt: gera kino sistema 8–10 tūkst. €, projektorius ≥ 2 000 € (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    { id: 'NAM-SPT-01-E', m: 1400, d: 100, h: 16, u: 'kompl.', name: "Sporto salė namuose (įranga, grindys, veidrodžiai) – ekonomiškai: Hanteliai, gumos, kartelė, guminės grindys 15 m²", est: true, date: '2026-12-21', source: "lpli.lt / itwork.lt / mega-sport.lt: namų salė 200–20 000 €; grindys 10–30 €/m²; hanteliai 100–400 €; bėgtakis 2 140 €; kompleksas 1 236 € (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-SPT-01-O', m: 5500, d: 500, h: 16, u: 'kompl.', name: "Sporto salė namuose (įranga, grindys, veidrodžiai) – optimaliai: Bėgtakis ≈ 2 140 € + daugiafunkcis treniruoklis ≈ 1 236 € + svoriai, grindys, veidrodžiai", est: true, date: '2026-12-21', source: "lpli.lt / itwork.lt / mega-sport.lt: namų salė 200–20 000 €; grindys 10–30 €/m²; hanteliai 100–400 €; bėgtakis 2 140 €; kompleksas 1 236 € (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-SPT-01-P', m: 18500, d: 1500, h: 16, u: 'kompl.', name: "Sporto salė namuose (įranga, grindys, veidrodžiai) – premium: Pilnai įrengta salė (kardio, jėgos, laisvi svoriai, grindys, veidrodžiai, ventiliacija)", est: true, date: '2026-12-21', source: "lpli.lt / itwork.lt / mega-sport.lt: namų salė 200–20 000 €; grindys 10–30 €/m²; hanteliai 100–400 €; bėgtakis 2 140 €; kompleksas 1 236 € (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    { id: 'NAM-BAS-01-E', m: 250, d: 100, h: 12, u: 'm²', name: "Baseinas lauko (korpusas + įranga + dangos) – ekonomiškai: Modulinis / polimerinis lauko baseinas (vandens paviršiaus m²) su filtravimu", est: true, date: '2026-12-21', source: "baseinuiranga.eu: 9×3 m betoninis lauko-vidaus baseinas su filtravimo įranga 5 500 € su PVM (įranga 3 040, danga 2 460) BE korpuso betonavimo ir montavimo; ntzinios.lt / aquaspektras.lt: iškastas baseinas – dešimtys tūkst. €; korpuso ir montavimo dalys – prielaida (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-BAS-01-O', m: 400, d: 250, h: 12, u: 'm²', name: "Baseinas lauko (korpusas + įranga + dangos) – optimaliai: Betoninis lauko baseinas su plytelėmis / plėvele, smėlio filtru ir siurbliu", est: true, date: '2026-12-21', source: "baseinuiranga.eu: 9×3 m betoninis lauko-vidaus baseinas su filtravimo įranga 5 500 € su PVM (įranga 3 040, danga 2 460) BE korpuso betonavimo ir montavimo; ntzinios.lt / aquaspektras.lt: iškastas baseinas – dešimtys tūkst. €; korpuso ir montavimo dalys – prielaida (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-BAS-01-P', m: 650, d: 450, h: 12, u: 'm²', name: "Baseinas lauko (korpusas + įranga + dangos) – premium: Betoninis baseinas su skimmer / perpylimo latakais, šildymu, dezinfekcija, uždengimu", est: true, date: '2026-12-21', source: "baseinuiranga.eu: 9×3 m betoninis lauko-vidaus baseinas su filtravimo įranga 5 500 € su PVM (įranga 3 040, danga 2 460) BE korpuso betonavimo ir montavimo; ntzinios.lt / aquaspektras.lt: iškastas baseinas – dešimtys tūkst. €; korpuso ir montavimo dalys – prielaida (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    { id: 'NAM-BAS-02-E', m: 450, d: 150, h: 16, u: 'm²', name: "Baseinas vidaus (korpusas + įranga + vėdinimas) – ekonomiškai: Vidaus betoninis baseinas su plėvele, filtravimu ir kaitinimu", est: true, date: '2026-12-21', source: "Kaip lauko baseinas (baseinuiranga.eu 5 500 € komplektas 27 m² be korpuso) + patalpos vėdinimas / dehumidifikacija (≈ +20–30 %); prielaida, tikslinama (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-BAS-02-O', m: 700, d: 300, h: 16, u: 'm²', name: "Baseinas vidaus (korpusas + įranga + vėdinimas) – optimaliai: Vidaus baseinas su plytelėmis, šildymu, dezinfekcija, drėgmės šalinimu", est: true, date: '2026-12-21', source: "Kaip lauko baseinas (baseinuiranga.eu 5 500 € komplektas 27 m² be korpuso) + patalpos vėdinimas / dehumidifikacija (≈ +20–30 %); prielaida, tikslinama (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-BAS-02-P', m: 1100, d: 500, h: 16, u: 'm²', name: "Baseinas vidaus (korpusas + įranga + vėdinimas) – premium: Vidaus baseinas su perpylimo latakais, priešsrove, šildymu, rekuperacija ir šilumos siurbliu", est: true, date: '2026-12-21', source: "Kaip lauko baseinas (baseinuiranga.eu 5 500 € komplektas 27 m² be korpuso) + patalpos vėdinimas / dehumidifikacija (≈ +20–30 %); prielaida, tikslinama (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    { id: 'NAM-DZA-01-E', m: 1500, d: 250, h: 10, u: 'vnt', name: "Džakuzi / SPA vonia (lauko, 4–6 vietų) – ekonomiškai: Pripučiamas SPA baseinas su hidromasažu 4–6 vietų", est: true, date: '2026-12-21', source: "rinko.lt: pripučiami SPA nuo 1 467 €; skelbiu.lt: 4 vietų lauko vonia ≈ 4 300 €; loviaspa.lt: 6 vietų L507 – 8 690 € (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-DZA-01-O', m: 4300, d: 700, h: 10, u: 'vnt', name: "Džakuzi / SPA vonia (lauko, 4–6 vietų) – optimaliai: Stacionarus 4 vietų džakuzi (nauja ≈ 4 300 €)", est: true, date: '2026-12-21', source: "rinko.lt: pripučiami SPA nuo 1 467 €; skelbiu.lt: 4 vietų lauko vonia ≈ 4 300 €; loviaspa.lt: 6 vietų L507 – 8 690 € (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-DZA-01-P', m: 8700, d: 1500, h: 10, u: 'vnt', name: "Džakuzi / SPA vonia (lauko, 4–6 vietų) – premium: 6 vietų lauko SPA (Lovia L507 – 8 690 €) su pastatymu ir elektros įvadu", est: true, date: '2026-12-21', source: "rinko.lt: pripučiami SPA nuo 1 467 €; skelbiu.lt: 4 vietų lauko vonia ≈ 4 300 €; loviaspa.lt: 6 vietų L507 – 8 690 € (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    { id: 'NAM-LVI-01-E', m: 450, d: 150, h: 24, u: 'kompl.', name: "Lauko virtuvė / grilis – ekonomiškai: Stalas + anglinis grilis + spintelė (200–600 €)", est: true, date: '2026-12-21', source: "ntzinios.lt: lauko virtuvės 200–600 / 600–2 000 / 2 000–6 000 € ir daugiau; kainos.lt: įmontuojamas dujinis grilis 819 €; grillman.lt: Cabinex Premium 12 789 €; IKEA GRILLSKÄR 433 € (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-LVI-01-O', m: 1700, d: 800, h: 24, u: 'kompl.', name: "Lauko virtuvė / grilis – optimaliai: Pasirinkta stalviršis, spintelės, dujinis grilis ir kaitvietė (600–2 000 €)", est: true, date: '2026-12-21', source: "ntzinios.lt: lauko virtuvės 200–600 / 600–2 000 / 2 000–6 000 € ir daugiau; kainos.lt: įmontuojamas dujinis grilis 819 €; grillman.lt: Cabinex Premium 12 789 €; IKEA GRILLSKÄR 433 € (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-LVI-01-P', m: 6500, d: 2500, h: 24, u: 'kompl.', name: "Lauko virtuvė / grilis – premium: Pilna lauko virtuvė su vandeniu ir elektra, įmontuojamu premium grilu (2 000–6 000 €, premium iki 12 789 €)", est: true, date: '2026-12-21', source: "ntzinios.lt: lauko virtuvės 200–600 / 600–2 000 / 2 000–6 000 € ir daugiau; kainos.lt: įmontuojamas dujinis grilis 819 €; grillman.lt: Cabinex Premium 12 789 €; IKEA GRILLSKÄR 433 € (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    { id: 'NAM-EVC-01-E', m: 550, d: 450, h: 8, u: 'vnt', name: "Elektromobilio įkrovimo stotelė (namų, AC) – ekonomiškai: Stotelė 7,4 kW (vienfazė), paprastas montavimas", est: true, date: '2026-12-21', source: "unosol.lt: 11 kW su montavimu 1 000–1 500 € (sudėtingesniais 2 000–3 500); zaliaspulsas.lt: 900–1 800 €; ikrovimostoteles.lt: 11 kW stotelė 459–710 €; trifazis įvadas +500–1 200 € (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-EVC-01-O', m: 800, d: 700, h: 8, u: 'vnt', name: "Elektromobilio įkrovimo stotelė (namų, AC) – optimaliai: Stotelė 11 kW su apkrovos valdymu (459–710 €) + montavimas", est: true, date: '2026-12-21', source: "unosol.lt: 11 kW su montavimu 1 000–1 500 € (sudėtingesniais 2 000–3 500); zaliaspulsas.lt: 900–1 800 €; ikrovimostoteles.lt: 11 kW stotelė 459–710 €; trifazis įvadas +500–1 200 € (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-EVC-01-P', m: 1400, d: 1600, h: 8, u: 'vnt', name: "Elektromobilio įkrovimo stotelė (namų, AC) – premium: 22 kW / išmanioji stotelė su trifaziu įvadu, ilgu kabeliu ir apskaita", est: true, date: '2026-12-21', source: "unosol.lt: 11 kW su montavimu 1 000–1 500 € (sudėtingesniais 2 000–3 500); zaliaspulsas.lt: 900–1 800 €; ikrovimostoteles.lt: 11 kW stotelė 459–710 €; trifazis įvadas +500–1 200 € (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    { id: 'NAM-SAE-01-E', m: 520, d: 180, h: 6, u: 'kW', name: "Saulės elektrinė su baterija (pagal galią) – ekonomiškai: Saulės elektrinė be baterijos / su mažu kaupikliu (≈ 5 kWh per 10 kW), ≈ 700 €/kW", est: true, date: '2026-12-21', source: "LEA: vidutinė 10 kW saulės elektrinė 2026 II ketv. ≈ 5 910 € (be baterijos); pastatyk.lt / elpower.lt 10 kW nuo 5 600 € su montavimu; su ≈ 10 kWh kaupikliu 8 500–13 000 €; ExtraSafe 14 305–15 489 € (verslovitrina.lt, pastatyk.lt) (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-SAE-01-O', m: 850, d: 250, h: 6, u: 'kW', name: "Saulės elektrinė su baterija (pagal galią) – optimaliai: Hibridinė su ≈ 10 kWh baterija, ≈ 1 100 €/kW", est: true, date: '2026-12-21', source: "LEA: vidutinė 10 kW saulės elektrinė 2026 II ketv. ≈ 5 910 € (be baterijos); pastatyk.lt / elpower.lt 10 kW nuo 5 600 € su montavimu; su ≈ 10 kWh kaupikliu 8 500–13 000 €; ExtraSafe 14 305–15 489 € (verslovitrina.lt, pastatyk.lt) (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-SAE-01-P', m: 1200, d: 300, h: 6, u: 'kW', name: "Saulės elektrinė su baterija (pagal galią) – premium: Hibridinė su 16–20 kWh baterija ir atsarginio maitinimo funkcija, ≈ 1 500 €/kW", est: true, date: '2026-12-21', source: "LEA: vidutinė 10 kW saulės elektrinė 2026 II ketv. ≈ 5 910 € (be baterijos); pastatyk.lt / elpower.lt 10 kW nuo 5 600 € su montavimu; su ≈ 10 kWh kaupikliu 8 500–13 000 €; ExtraSafe 14 305–15 489 € (verslovitrina.lt, pastatyk.lt) (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    { id: 'NAM-SIL-01-E', m: 4800, d: 2200, h: 40, u: 'kompl.', name: "Šilumos siurblys oras–vanduo (8–12 kW su boileriu) – ekonomiškai: Monoblokas 8–10 kW (TCL ≈ 3 390 €) su boileriu ir montavimu", est: true, date: '2026-12-21', source: "klima.lt / termo1.lt / sildymokatilas.lt: 8–12 kW su montavimu 6 000–14 000 €; kainos.lt: įranga 3 390–8 833 €; montavimas 1 500–4 000 €. Be APVA paramos (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-SIL-01-O', m: 7500, d: 3000, h: 40, u: 'kompl.', name: "Šilumos siurblys oras–vanduo (8–12 kW su boileriu) – optimaliai: Split / monoblokas 8–12 kW su integruotu boileriu (vid. namui 8 000–13 000 €)", est: true, date: '2026-12-21', source: "klima.lt / termo1.lt / sildymokatilas.lt: 8–12 kW su montavimu 6 000–14 000 €; kainos.lt: įranga 3 390–8 833 €; montavimas 1 500–4 000 €. Be APVA paramos (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-SIL-01-P', m: 10200, d: 3800, h: 40, u: 'kompl.', name: "Šilumos siurblys oras–vanduo (8–12 kW su boileriu) – premium: Premium (Daikin Altherma, Midea 12 kW su boileriu) 9 000–14 000 €", est: true, date: '2026-12-21', source: "klima.lt / termo1.lt / sildymokatilas.lt: 8–12 kW su montavimu 6 000–14 000 €; kainos.lt: įranga 3 390–8 833 €; montavimas 1 500–4 000 €. Be APVA paramos (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    { id: 'NAM-REK-01-E', m: 2200, d: 1300, h: 40, u: 'kompl.', name: "Rekuperacinė sistema (namui ≈ 150 m²) – ekonomiškai: Rekuperatorius + ortakiai, iki 140 m² (nuo 3 040–3 490 €)", est: true, date: '2026-12-21', source: "rekuperatoriucentras.lt: iki 100 m² nuo 3 040 €, iki 140 m² nuo 3 490 € su montavimu; sildymokatilas.lt / ekspertai.lt: 150 m² namui 3 500–5 000 €, entalpinis 4 500–5 000 €, aukščiausia klasė 5 000–12 000 € (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-REK-01-O', m: 3000, d: 1800, h: 40, u: 'kompl.', name: "Rekuperacinė sistema (namui ≈ 150 m²) – optimaliai: Pilna sistema 150 m² namui su difuzoriais ir paleidimu (3 500–5 000 €)", est: true, date: '2026-12-21', source: "rekuperatoriucentras.lt: iki 100 m² nuo 3 040 €, iki 140 m² nuo 3 490 € su montavimu; sildymokatilas.lt / ekspertai.lt: 150 m² namui 3 500–5 000 €, entalpinis 4 500–5 000 €, aukščiausia klasė 5 000–12 000 € (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-REK-01-P', m: 5500, d: 2500, h: 40, u: 'kompl.', name: "Rekuperacinė sistema (namui ≈ 150 m²) – premium: Entalpinis rekuperatorius, izoliuoti ortakiai, valdymas, triukšmo slopintuvai (5 000–12 000 €)", est: true, date: '2026-12-21', source: "rekuperatoriucentras.lt: iki 100 m² nuo 3 040 €, iki 140 m² nuo 3 490 € su montavimu; sildymokatilas.lt / ekspertai.lt: 150 m² namui 3 500–5 000 €, entalpinis 4 500–5 000 €, aukščiausia klasė 5 000–12 000 € (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    { id: 'NAM-ISM-01-E', m: 8, d: 4, h: 0.5, u: 'm²', name: "Išmanieji namai (apšvietimas, užuolaidos, klimatas, valdymas) – ekonomiškai: Belaidė sistema (Zigbee / Wi-Fi), pagrindinės funkcijos", est: true, date: '2026-12-21', source: "asa.lt (gamintojo skaičiavimas): pagrindinių sistemų valdymas nuo 30 €/m²; paslaugos.lt: 25 €/m²; sviesosbroliai.lt: 600–1 200 € 100 m² namui (belaidė); KNX 10 000–20 000 € (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-ISM-01-O', m: 20, d: 10, h: 0.5, u: 'm²', name: "Išmanieji namai (apšvietimas, užuolaidos, klimatas, valdymas) – optimaliai: Laidinė sistema (Loxone tipo) – apšvietimas, žaliuzės, šildymas", est: true, date: '2026-12-21', source: "asa.lt (gamintojo skaičiavimas): pagrindinių sistemų valdymas nuo 30 €/m²; paslaugos.lt: 25 €/m²; sviesosbroliai.lt: 600–1 200 € 100 m² namui (belaidė); KNX 10 000–20 000 € (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-ISM-01-P', m: 55, d: 25, h: 0.5, u: 'm²', name: "Išmanieji namai (apšvietimas, užuolaidos, klimatas, valdymas) – premium: KNX – visa namo automatizacija, vizualizacija, integracijos", est: true, date: '2026-12-21', source: "asa.lt (gamintojo skaičiavimas): pagrindinių sistemų valdymas nuo 30 €/m²; paslaugos.lt: 25 €/m²; sviesosbroliai.lt: 600–1 200 € 100 m² namui (belaidė); KNX 10 000–20 000 € (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    { id: 'NAM-APS-01-E', m: 650, d: 350, h: 20, u: 'kompl.', name: "Apsaugos sistema (signalizacija + vaizdo stebėjimas) – ekonomiškai: Belaidė signalizacija 8 jutikliai (Ajax tipo)", est: true, date: '2026-12-21', source: "redpcline.lt: laidinė 600–1 200, belaidė 800–1 800, 4 kameros 600–1 500, pilnas paketas 2 250–4 500 €; bastionas.lt: Ajax komplektai 499–1 149 € (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-APS-01-O', m: 1500, d: 1000, h: 20, u: 'kompl.', name: "Apsaugos sistema (signalizacija + vaizdo stebėjimas) – optimaliai: Signalizacija + 4 lauko kameros su įrašymu", est: true, date: '2026-12-21', source: "redpcline.lt: laidinė 600–1 200, belaidė 800–1 800, 4 kameros 600–1 500, pilnas paketas 2 250–4 500 €; bastionas.lt: Ajax komplektai 499–1 149 € (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-APS-01-P', m: 2900, d: 1600, h: 20, u: 'kompl.', name: "Apsaugos sistema (signalizacija + vaizdo stebėjimas) – premium: Pilnas paketas: signalizacija, kameros, išmanusis užraktas, vartų automatika (2 250–4 500 €)", est: true, date: '2026-12-21', source: "redpcline.lt: laidinė 600–1 200, belaidė 800–1 800, 4 kameros 600–1 500, pilnas paketas 2 250–4 500 €; bastionas.lt: Ajax komplektai 499–1 149 € (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    { id: 'NAM-FLT-01-E', m: 550, d: 250, h: 10, u: 'kompl.', name: "Vandens filtrai namui (nugeležinimas, minkštinimas, osmosas) – ekonomiškai: Nugeležinimo filtras (≈ 500 €) + montavimas", est: true, date: '2026-12-21', source: "jauritas.lt / ltaqua.lt: nugeležinimo filtrai nuo 501 (Clack 920), minkštinimo 319–790, osmosas nuo 159; bestaquafilters.lt: minkštintuvai 980–1 520 €; montavimas 150–600 € (buksvarus.lt) (paieška 2026-12-21; kainos su PVM, Ekonomiškai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-FLT-01-O', m: 1700, d: 400, h: 10, u: 'kompl.', name: "Vandens filtrai namui (nugeležinimas, minkštinimas, osmosas) – optimaliai: Nugeležinimas (≈ 920 €) + minkštinimas (≈ 790 €) + montavimas", est: true, date: '2026-12-21', source: "jauritas.lt / ltaqua.lt: nugeležinimo filtrai nuo 501 (Clack 920), minkštinimo 319–790, osmosas nuo 159; bestaquafilters.lt: minkštintuvai 980–1 520 €; montavimas 150–600 € (buksvarus.lt) (paieška 2026-12-21; kainos su PVM, Optimaliai pakopa – prielaida, tikslinama)" },
    { id: 'NAM-FLT-01-P', m: 3000, d: 600, h: 10, u: 'kompl.', name: "Vandens filtrai namui (nugeležinimas, minkštinimas, osmosas) – premium: Nugeležinimas + minkštinimas (ROOSAMS) + UV + atvirkštinis osmosas", est: true, date: '2026-12-21', source: "jauritas.lt / ltaqua.lt: nugeležinimo filtrai nuo 501 (Clack 920), minkštinimo 319–790, osmosas nuo 159; bestaquafilters.lt: minkštintuvai 980–1 520 €; montavimas 150–600 € (buksvarus.lt) (paieška 2026-12-21; kainos su PVM, Premium pakopa – prielaida, tikslinama)" },
    // VISKAS-END
  ] };
  N.applyPriceRev = () => {
    (N.PRICE_REV.rows || []).forEach((r) => {
      const cur = N.PRICES[r.id] || {};
      N.PRICES[r.id] = Object.assign({}, cur, {
        m: r.m, d: r.d, h: r.h != null ? r.h : cur.h || 0, u: r.u || cur.u, name: r.name || cur.name,
        src: r.est ? 'est' : cur.src || 'sheet', checked: r.est ? false : cur.checked, source: r.source, date: r.date || N.PRICE_REV.date, revK: true,
      });
    });
  };
  N.applyPriceRev();
})();
