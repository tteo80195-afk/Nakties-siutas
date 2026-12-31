/* Namo konfigūratorius — medžiagų kiekiai (žiniaraštis) ir CSV eksportas.
   Kiekviena sąmatos eilutė išskaidoma į medžiagas pagal tipines sąnaudų normas 1 vienetui.
   Normos apytikslės (gamintojų vidurkiai), su atsarga atraižoms; tikslūs kiekiai – darbo projekte. */
(function () {
  const N = (window.N = window.N || {});

  // [medžiaga, vienetas, kiekis 1 sąmatos vienetui]; pakuotės – viena lentelė N.ORDERS_DATA.packs (data/orders/lt-uzsakymai.json), N.Packs
  const R = {
    'PAR-04': [['Augalinis gruntas išvežti', 'm³', 0.25]],
    'PAM-01': [['Betonas C25/30', 'm³', 0.36], ['Armatūra A500', 'kg', 24], ['Klojiniai', 'm²', 2.2], ['XPS šiltinimas 10 cm', 'm²', 1.2], ['Hidroizoliacinė mastika', 'kg', 1.8]],
    'PAM-02': [['Betonas C25/30', 'm³', 0.13], ['Armatūra A500', 'kg', 11], ['EPS 150 šiltinimas', 'm³', 0.3], ['Skalda / smėlio pagrindas', 'm³', 0.35], ['Polietileno plėvelė 0,2 mm', 'm²', 1.15], ['Grindinio šildymo vamzdis 16 mm', 'm', 6.7]],
    'PAM-03': [['Betonas C25/30', 'm³', 0.28], ['Armatūra A500', 'kg', 22]],
    'PAM-04': [['Grunto kasimas ir išvežimas', 'm³', 1]],
    'APL-ZEM-01': [['Grunto kasimas ir išvežimas', 'm³', 1]], // B8: reljefo žemės darbai, tranšėjos, aplinkos iškasa
    'PAM-05': [['Betonas C30/37', 'm³', 0.25], ['Armatūra A500', 'kg', 28], ['Klojiniai', 'm²', 2]],
    'PAM-06': [['Bituminė hidroizoliacija', 'm²', 1.15], ['XPS šiltinimas 24 cm (2 × 12 cm)', 'm²', 1.05], ['Drenažinė membrana', 'm²', 1.1]],
    'PAM-07': [['Betonas C30/37', 'm³', 0.2], ['Armatūra A500', 'kg', 16], ['Hidroizoliacija po plokšte', 'm²', 1.15]],
    // e1230: rūsio sienų padas (1 m³; armatūra ir klojiniai – prielaida, tikslina konstruktorius), smėlis 200 mm (× 1,15 tankinimui), betono pagrindas 100 mm
    'PAM-10': [['Betonas C25/30 (rūsio sienų padas)', 'm³', 1.02], ['Armatūra A500', 'kg', 60], ['Klojiniai', 'm²', 2.9]],
    'PAM-11': [['Smėlis pagrindui (sutankinamas)', 'm³', 0.23]],
    'PAM-12': [['Betonas C20/25 (pagrindas)', 'm³', 0.103]],
    'SIE-01': [['Keraminiai blokeliai 25 cm', 'vnt', 10.7], ['Mūro skiedinys', 'kg', 32]],
    'SIE-02': [['Akytojo betono blokeliai 30×20×60', 'vnt', 8.6], ['Plonasluoksniai klijai', 'kg', 5.5]],
    'SIE-03': [['Silikatiniai blokeliai 17,5 cm', 'vnt', 15.5], ['Plonasluoksniai klijai', 'kg', 3.5]],
    'SIE-04': [['Karkaso mediena C24', 'm³', 0.055], ['Mineralinė vata 25 cm', 'm³', 0.23], ['OSB-3 plokštė', 'm²', 1.08], ['Garo izoliacinė plėvelė', 'm²', 1.12], ['Vėjo izoliacija', 'm²', 1.12]],
    'SIE-05': [['Gipso kartono plokštė 12,5 mm', 'm²', 2.1], ['Metaliniai profiliai CW/UW', 'm', 3.4], ['Garso izoliacinė vata 5 cm', 'm²', 1.05], ['Glaistas siūlėms', 'kg', 0.6]],
    'SIE-06': [['Silikatiniai blokeliai 11,5 cm', 'vnt', 15.5], ['Plonasluoksniai klijai', 'kg', 2.4]],
    'SIE-07': [['Gelžbetoninės sąramos', 'm', 1.1]],
    // V2-E5 (S1): sijos ir kolonos (p.supports). SIJ-01 – už 1 m HEB 200 (61,3 kg/m), kitiems profiliams – daugiklis kg/m ÷ 61,3 (SCALED);
    // SIJ-02 – už 1 m GL24h 140×360 (0,0504 m³/m), daugiklis pagal tūrį; KOL-01 – 1 kolona ~2,9 m su padu ir padiniu pamatu (TODO-patikrinti)
    'SIJ-01': [['Plieninis profilis HEB (S355), gruntuotas', 'kg', 61.3], ['Atramų plokštelės, varžtai ir suvirinimas', 'kg', 3.5]],
    'SIJ-02': [['Klijuota mediena GL24h (sijos)', 'm³', 0.0504], ['Plieniniai atramų kampuočiai ir varžtai', 'kg', 1.5]],
    'KOL-01': [['Plieninis vamzdis □100×100×5 (S355)', 'm', 2.9], ['Kolonos padas ir galvutė (plienas)', 'kg', 12], ['Inkariniai varžtai M16', 'vnt', 4]],
    'KOL-02': [['Betonas C25/30 (padinis pamatas)', 'm³', 0.38], ['Armatūra A500 (padinis pamatas)', 'kg', 25], ['Klojiniai', 'm²', 1.9]],
    // plokščio stogo g/b plokštė (tag 'mono') – monolitinė: betonas ir armatūra iš D.slabs (TK-703: storis tMm = perdangos storis − grindų
    // sluoksniai, armatūra slab.qty; žr. monoSlab) – lentelės normos (~200 mm, ~90 kg/m³) tik atsarginis kelias; klojiniai (prielaida – tikslinama)
    'PER-03': [['Medinės sijos C24 50×200 (lubos)', 'm³', 0.017], ['Mineralinė vata 20 cm', 'm²', 1.05], ['Garo izoliacinė plėvelė', 'm²', 1.15]], // T77
    'PER-01-MONO': [['Betonas C25/30', 'm³', 0.2], ['Armatūra A500', 'kg', 18], ['Klojiniai', 'm²', 1.05]],
    'PER-01': [['Kanalinės perdangos plokštės', 'm²', 1.0], ['Sandūrų betonas', 'm³', 0.015], ['Žiedinio sijos armatūra', 'kg', 2.5]],
    'PER-02': [['Perdangos sijos C24', 'm³', 0.045], ['Garso izoliacinė vata 20 cm', 'm³', 0.2], ['OSB-3 plokštė 22 mm', 'm²', 1.08]],
    'LAI-04': [['Turėklai', 'm', 1]],
    // S5: stogo mediena ir plėvelė – iš stogo modelio (N.RoofGeo.structure → sąmatos STK-01…04), tas pats kiekis kaip sąmatoje
    'STK-01': [['Stogo mediena C24 (gegnės, briaunos, slėniai)', 'm³', 1]],
    'STK-02': [['Lotos 25×50', 'm', 1]],
    'STK-03': [['Kontrlotos 25×50', 'm', 1]],
    'STK-04': [['Difuzinė plėvelė', 'm²', 1]], // sąmatos kiekis jau su +10 % užlaidomis
    // STO-01…05 gegnių, grebėstų ir plėvelės normos 1 m² – TIK senesniems (legacy) stogo tipams be stogo modelio konstrukcijos;
    // kai sąmatos stogo eilutė pažymėta tag 'stk' (konstrukcija atskiromis STK eilutėmis), šios medžiagos neįtraukiamos (STK_COVERED)
    'STO-01': [['Gegnės ir mūrlotas C24', 'm³', 0.032], ['Stogo mineralinė vata', 'm³', 0.3], ['Garo izoliacinė plėvelė', 'm²', 1.12], ['Difuzinė plėvelė', 'm²', 1.15], ['Grebėstai 50×32', 'm', 3.2], ['Kontragrebėstai 50×25', 'm', 1.3]],
    'STO-02': [['Gegnės ir mūrlotas C24', 'm³', 0.036], ['Stogo mineralinė vata', 'm³', 0.3], ['Garo izoliacinė plėvelė', 'm²', 1.12], ['Difuzinė plėvelė', 'm²', 1.18], ['Grebėstai 50×32', 'm', 3.3], ['Kontragrebėstai 50×25', 'm', 1.3]],
    'STO-03': [['Gegnės ir mūrlotas C24', 'm³', 0.03], ['Stogo mineralinė vata', 'm³', 0.3], ['Garo izoliacinė plėvelė', 'm²', 1.12], ['Difuzinė plėvelė', 'm²', 1.15], ['Grebėstai 50×32', 'm', 3.2], ['Kontragrebėstai 50×25', 'm', 1.3]],
    'STO-04': [['EPS 100 nuolydžio formavimas', 'm³', 0.32], ['Garo izoliacija (bituminė)', 'm²', 1.12], ['Parapeto skarda', 'm', 0.15]],
    'STO-05': [['Gegnės ir mūrlotas C24', 'm³', 0.04], ['Stogo mineralinė vata', 'm³', 0.3], ['Garo izoliacinė plėvelė', 'm²', 1.12], ['Difuzinė plėvelė', 'm²', 1.18], ['Grebėstai 50×32', 'm', 3.3]],
    'STO-06': [['EPS 150 nuolydžio formavimas', 'm³', 0.32], ['Garo izoliacija (bituminė)', 'm²', 1.12], ['Terasos atramos', 'vnt', 4]],
    'STO-07': [['Stiklo / metalo turėklai', 'm', 1]],
    'STD-01': [['Betoninės čerpės', 'vnt', 10], ['Kraigo čerpės', 'vnt', 0.12]],
    'STD-02': [['Keraminės čerpės', 'vnt', 12], ['Kraigo čerpės', 'vnt', 0.12]],
    'STD-03': [['Valcuota skarda', 'm²', 1.12], ['Savisriegiai / laikikliai', 'vnt', 5]],
    'STD-04': [['Profiliuota skarda', 'm²', 1.12], ['Savisriegiai', 'vnt', 8]],
    'STD-05': [['Prilydoma bituminė danga (2 sluoksniai)', 'm²', 2.3]],
    'STD-06': [['PVC membrana 1,5 mm', 'm²', 1.12], ['Geotekstilė', 'm²', 1.1]],
    'STD-07': [['Žalio stogo substratas', 'm³', 0.1], ['Drenažinis sluoksnis', 'm²', 1.1], ['Augalai (sedum kilimas)', 'm²', 1.0]],
    'STD-08': [['Kompozitinės terasos lentos', 'm²', 1.08], ['Reguliuojamos atramos', 'vnt', 4]],
    'STD-09': [['Latakai', 'm', 1], ['Latakų laikikliai', 'vnt', 1.6]],
    'STD-27': [['Lietvamzdžiai', 'm', 1], ['Lietvamzdžių laikikliai', 'vnt', 0.5]],
    'STD-11': [['Bituminės čerpelės', 'm²', 1.12], ['Pakloto danga', 'm²', 1.12], ['OSB-3 plokštė', 'm²', 1.05]],
    'STD-12': [['Plieninės čerpės', 'm²', 1.12], ['Savisriegiai', 'vnt', 8]],
    'STD-13': [['Šiferio lakštai', 'm²', 1.18], ['Vinys su tarpinėmis', 'vnt', 6]],
    'FAS-01': [['Fasadinis polistirenas EPS (grafitinis)', 'm³', 0.2], ['Klijai šiltinimui', 'kg', 5], ['Armavimo tinklelis', 'm²', 1.15], ['Armavimo mišinys', 'kg', 4.5], ['Dekoratyvinis tinkas', 'kg', 3], ['Smeigės', 'vnt', 6]],
    'FAS-02': [['Medinė dailylentė', 'm²', 1.12], ['Tašeliai 45×45', 'm', 3], ['Vėjo izoliacija', 'm²', 1.1]],
    'FAS-03': [['Klinkerio plytos', 'vnt', 50], ['Mūro skiedinys', 'kg', 35], ['Mūro ryšiai', 'vnt', 5]],
    'FAS-04': [['Fibrocementinės plokštės', 'm²', 1.1], ['Aliuminio karkasas', 'm', 3]],
    'FAS-05': [['Fasadinė akmens vata', 'm³', 0.2], ['Smeigės', 'vnt', 6], ['Vėjo izoliacija', 'm²', 1.1]],
    'FAS-06': [['Cokolio plytelės / tinkas', 'm²', 1.1], ['XPS 10 cm', 'm²', 1.05]],
    'FAS-07': [['Skalūno plokštelės', 'm²', 1.1], ['Karkasas', 'm', 3]],
    'FAS-08': [['Termomedienos dailylentė', 'm²', 1.1], ['Tašeliai', 'm', 3]],
    'FAS-09': [['Maumedžio dailylentė', 'm²', 1.12], ['Tašeliai', 'm', 3]],
    'FAS-10': [['Dekoratyvinis tinkas', 'kg', 3], ['Gruntas', 'l', 0.2]],
    'FAS-11': [['Fasado dažai', 'l', 0.3]],
    'FAS-12': [['Fasadinė akmens vata', 'm³', 0.2], ['Klijai šiltinimui', 'kg', 5], ['Armavimo tinklelis', 'm²', 1.15], ['Armavimo mišinys', 'kg', 4.5], ['Dekoratyvinis tinkas', 'kg', 3], ['Smeigės', 'vnt', 7]],
    'LAN-06': [['Langų montavimo juostos ir putos', 'm²', 1]],
    'LAN-07': [['Vidinės palangės', 'm', 1]],
    'LAN-08': [['Išorinės palangės', 'm', 1]],
    'GRI-01': [['EPS 100 šiltinimas', 'm³', 0.15], ['Išlyginamasis betonas', 'm³', 0.07], ['Polietileno plėvelė', 'm²', 1.1], ['Kraštinė juosta', 'm', 0.45]],
    'GRI-02': [['Grindinio šildymo vamzdis 16 mm', 'm', 6.7], ['Grindinio šildymo laikikliai', 'vnt', 8]],
    'GRI-03': [['Laminatas', 'm²', 1.08], ['Paklotas', 'm²', 1.05]],
    'GRI-04': [['Vinilinės grindys', 'm²', 1.07]],
    'GRI-05': [['Parketlentės', 'm²', 1.08], ['Paklotas', 'm²', 1.05]],
    'GRI-06': [['Ąžuolinis parketas', 'm²', 1.1], ['Parketo klijai', 'kg', 1.1], ['Lakas / alyva', 'l', 0.12]],
    'GRI-07': [['Grindų plytelės', 'm²', 1.1], ['Plytelių klijai', 'kg', 5], ['Siūlių glaistas', 'kg', 0.5]],
    'GRI-08': [['Mikrocemento sistema', 'kg', 3], ['Apsauginis lakas', 'l', 0.2]],
    'GRI-09': [['Grindjuostės', 'm', 1.05]],
    'SAP-01': [['Gipsinis tinkas', 'kg', 13]],
    'SAP-02': [['Vidaus dažai (2 sl.)', 'l', 0.25], ['Glaistas', 'kg', 1.5], ['Gruntas', 'l', 0.15]], // pirma – pagrindinis gaminys (užsakymų pakuotėms)
    'SAP-03': [['Tapetai', 'm²', 1.15], ['Tapetų klijai', 'kg', 0.03]],
    'SAP-04': [['Sienų plytelės', 'm²', 1.1], ['Plytelių klijai', 'kg', 4], ['Siūlių glaistas', 'kg', 0.4]],
    'SAP-05': [['Dekoratyvinis vidaus tinkas', 'kg', 2]],
    'SAP-06': [['Skysti tapetai', 'kg', 0.9]],
    'SAP-07': [['Klinkerio plytelės', 'm²', 1.1], ['Plytelių klijai', 'kg', 5]],
    'SAP-08': [['Medinės dailylentės', 'm²', 1.1], ['Tašeliai', 'm', 2.5]],
    'SAP-09': [['Mikrocemento sistema', 'kg', 2.5]],
    'LUB-01': [['Gipso kartono plokštė 12,5 mm', 'm²', 1.05], ['Lubų profiliai CD/UD', 'm', 3.2], ['Glaistas', 'kg', 1.2], ['Lubų dažai', 'l', 0.25]],
    'LUB-02': [['Įtempiamų lubų plėvelė', 'm²', 1.05], ['Profiliai', 'm', 0.6]],
    'LUB-03': [['Medinės lubų dailylentės', 'm²', 1.1], ['Tašeliai', 'm', 2.5]],
    'VON-06': [['Hidroizoliacinė mastika', 'kg', 1.5], ['Hidroizoliacinė juosta', 'm', 0.5]],
    'APL-01': [['Tvoros segmentai', 'm', 1], ['Stulpai', 'vnt', 0.4]],
    'APL-03': [['Betoninės trinkelės', 'm²', 1.05], ['Skalda pagrindui', 'm³', 0.25], ['Smėlis', 'm³', 0.05], ['Bordiūrai', 'm', 0.35]],
    'APL-04': [['Žvyras', 'm³', 0.1], ['Geotekstilė', 'm²', 1.1]],
    'APL-05': [['Vejos sėklos', 'kg', 0.035], ['Juodžemis', 'm³', 0.1]],
    'APL-06': [['Terasos lentos', 'm²', 1.1], ['Terasos sijos / atramos', 'm', 3]],
    'APL-08': [['Gyvatvorės sodinukai', 'vnt', 3]],
    'ELE-01': [['Kabelis 3×1,5 (apšvietimas)', 'm', 2.2], ['Kabelis 3×2,5 (rozetės)', 'm', 3.2], ['Gofruotas vamzdis', 'm', 4], ['Montavimo dėžutės', 'vnt', 0.7]],
    'INZ-01': [['PEX vamzdis 16–20 mm', 'm', 1.1], ['Kanalizacijos vamzdžiai PP 50–110', 'm', 0.5], ['Jungtys', 'vnt', 0.8]],
    // šiltinimo storio pokytis (agentas B): 5 cm sluoksnis, kiekis × eilutės daugiklis (gali būti neigiamas – plonesnis ar pakeistas šiltinimas)
    'SIL-01': [['Fasadinis polistirenas EPS (grafitinis)', 'm³', 0.05]],
    'SIL-02': [['Fasadinė akmens vata', 'm³', 0.05]],
    'SIL-03': [['PIR plokštės', 'm³', 0.05]],
    'SIL-04': [['Stogo mineralinė vata', 'm³', 0.05]],
    'SIL-05': [['EPS 100 šiltinimas', 'm³', 0.05]],
    'SIL-06': [['EPS 150 šiltinimas', 'm³', 0.05]],
  };
  const SCALED = new Set(['SIL-01', 'SIL-02', 'SIL-03', 'SIL-04', 'SIL-05', 'SIL-06', 'PAM-01', 'SIJ-01', 'SIJ-02']); // SIJ – profilio daugiklis (V2-E5) // PAM-01 su mult – pamatų gilinimo / pakopų priedas (T26: anksčiau medžiagos skaičiuotos kaip pilnas pamatas)
  // Kategorijų atsarginės normos naujiems ID. TK-407: vienetas – sąmatos eilutės (anksčiau visada „m²“, todėl kraigai, slėniai,
  // vėjalentės ir parapeto skarda STD-18/20/21/22, matuojami metrais, žiniaraštyje virsdavo „m²“ × 1,12);
  // tiesiniams elementams (m) – +5 % užlaidoms ir atraižoms (prielaida – tikslinama)
  const FALLBACK = (id, line) => {
    const pre = id.slice(0, 3);
    if (!['GRI', 'SAP', 'FAS', 'STD'].includes(pre)) return null;
    if (line.unit === 'm') return [[line.name, 'm', 1.05]];
    if (!/^m²/.test(line.unit || 'm²')) return [[line.name, line.unit, 1]]; // kitas vienetas – kaip sąmatoje, be atsargos
    return [[line.name, 'm²', pre === 'GRI' ? 1.08 : pre === 'STD' ? 1.12 : 1.1]];
  };

  // S5: medžiagos, kurias stogo modelis duoda atskiromis STK eilutėmis – iš STO normų 1 m² neįtraukiamos (kitaip mediena ir plėvelė dubliuotųsi)
  const STK_COVERED = new Set(['Gegnės ir mūrlotas C24', 'Difuzinė plėvelė', 'Grebėstai 50×32', 'Kontragrebėstai 50×25']);
  const recOf = (l) => {
    let rec = l.mats || (l.tag === 'mono' && R[l.id + '-MONO']) || R[l.id] || ((l.unit === 'vnt' || l.unit === 'kompl.') ? null : FALLBACK(l.id, l));
    if (rec && l.tag === 'stk') rec = rec.filter((x) => !STK_COVERED.has(x[0]));
    return rec;
  };
  const scaleOf = (l) => (SCALED.has(l.id) ? l.mult || 1 : 1);
  const UFH_PIPE = 'Grindinio šildymo vamzdis 16 mm'; // T54: PAM-02 ir GRI-02 normų vamzdis
  /* TK-106: juostinių pamatų betonas – iš to paties pamatų modelio kaip pjūviai ir pamatų gilinimo eilutė (N.Terrain.foundation:
     siena = išorinės sienos storis nuo pado viršaus iki −0,20, padas (storis + 0,3) × 0,3 m; pado altitudė pagal įšalą ir reljefą).
     Pagrindinė PAM-01 eilutė (išorės + laikančios vidinės sienos) – modelio tipinis tūris (pado altitudė be gilinimo) + vidinės × skerspjūvis (jų storis);
     gilinimo eilutė (mult ≠ 1) – modelio betono priedas (gilinti / pakopiniai pamatai − tipiniai). Anksčiau norma 0,36 m³/m
     prieštaravo geometrijai (0,4 × 1,2 + 0,7 × 0,3 = 0,69 m³/m). Be pamatų modelio – lentelės norma. */
  const STRIP_CONC = 'Betonas C25/30';
  const stripConcrete = (p, l) => {
    let FD = null;
    try { FD = N.Terrain && N.Terrain.foundation ? N.Terrain.foundation(p) : null; } catch (e) { FD = null; }
    if (!FD || !FD.section || !(FD.L > 0)) return null;
    const deep = l.mult != null && l.mult !== 1;
    // TK-704: dalinis rūsys – 1 a. juostinių pamatų (be rūsio) gilinimo eilutė (tag 'strip'): tipinis skerspjūvis iki gilinto pado
    // (FD.strip.base) − iki −1,50 (anksčiau – rūsio pamatų modelio priedas, t. y. 0)
    if (deep && l.tag === 'strip' && FD.strip) { const w = ((p.settings && p.settings.extWall) || 40) / 100; return l.qty * Math.max(0, N.Terrain.stripSection(-20, FD.strip.base, w) - N.Terrain.stripSection(-20, FD.strip.base0, w)); }
    if (deep) return Math.max(0, FD.concrete - FD.concrete0);
    // su rūsiu pamatų modelis – rūsio sienų padas; pirmo aukšto juostiniai pamatai – tipinis skerspjūvis (viršus −0,20, padas −1,50)
    if (FD.lo < 0) return l.qty * N.Terrain.stripSection(-20, -150, ((p.settings && p.settings.extWall) || 40) / 100);
    // išorės kontūras – modelio tūris; likusios (laikančios vidinės) sienos – tipinis skerspjūvis su jų vidutiniu storiu (kaip pjūvyje)
    const rest = Math.max(0, l.qty - FD.L);
    let tw = 0;
    if (rest > 0.05) {
      try {
        const ws = N.levelGeom(p, FD.lo).walls.filter((w) => !w.ext && w.kind !== 'fence' && (N.isBearingWall ? N.isBearingWall(w) : (w.t || 0) >= 15));
        const Lw = ws.reduce((s, w) => s + N.G.dist(w.a, w.b), 0);
        tw = Lw > 0 ? ws.reduce((s, w) => s + N.G.dist(w.a, w.b) * (w.t || 0), 0) / Lw / 100 : 0;
      } catch (e) { tw = 0; }
    }
    return FD.concrete0 + rest * FD.section(FD.base0, tw || undefined);
  };

  /** TK-703: monolitinės g/b plokštės (tag 'mono' – plokščio stogo plokštė, atvira žemesnio aukšto dalis) betonas ir armatūra 1 m² – iš to paties
      perdangos objekto kaip sąmatos pagrindimas ir konstrukcijos (N.Core.Structure D.slabs: plotas × tMm, armatūra slab.qty), ne lentelės „~200 mm“.
      Vienas šaltinis: pakeitus aukšto perdangos storį, keičiasi ir žiniaraštis. null – nėra D.slabs (lentelės norma). */
  const monoSlab = (p, l, name) => {
    if (l.tag !== 'mono' || (name !== STRIP_CONC && name !== 'Armatūra A500')) return null;
    let S = null;
    try { S = N.Core && N.Core.Structure && N.Core.Structure.derive ? N.Core.Structure.derive(p).slabs : null; } catch (e) { S = null; }
    const ds = (S || []).filter((d) => d.mono && d.code === 'PER-01' && d.li === l.level && d.area > 0);
    const A = ds.reduce((s, d) => s + d.area, 0);
    if (!(A > 0)) return null;
    return (l.qty * ds.reduce((s, d) => s + (name === STRIP_CONC ? d.concrete : d.rebarKg), 0)) / A;
  };

  /** S5: pakuotės – viena lentelė (N.ORDERS_DATA.packs, raktas – medžiagos pavadinimas, dydis – medžiagos vienetais) ir viena skaičiavimo
      funkcija medžiagų žiniaraščiui (N.BOM, CSV) ir užsakymams tiekėjams (grk.js N.Orders). */
  N.Packs = {
    table: () => (N.ORDERS_DATA && N.ORDERS_DATA.packs) || {},
    /** Medžiagos pakuotė {size, unit, name} arba null (vienetai turi sutapti). */
    of(name, unit) { const k = N.Packs.table()[name]; return k && (!k.unit || k.unit === unit) ? k : null; },
    /** Sąmatos eilutės pagrindinis gaminys (pirma sąnaudų lentelės medžiaga), jei jis pakuojamas: {material, unit, per, scale, need, pack} arba null.
        need = sąmatos kiekis × sąnaudos 1 vienetui × daugiklis (šiltinimo sluoksniams). Užsakymuose pakuotės skaičiuojamos šiai medžiagai. */
    line(l) {
      const rec = recOf(l);
      if (!rec || !rec.length || !(l.qty > 0)) return null;
      const [name, unit, per] = rec[0], pack = N.Packs.of(name, unit);
      if (!pack) return null;
      const scale = scaleOf(l);
      return { material: name, unit, per, scale, need: per * l.qty * scale, pack };
    },
    /** Pakuočių skaičius medžiagos kiekiui – visada aukštyn; slankiojo kablelio paklaida (pvz. 2,0000001 pakuotės) papildomos
        pakuotės neprideda (TK-404: santykinė tolerancija 1e-6 pakuotės), bet bet koks teigiamas kiekis – bent 1 pakuotė. */
    count: (need, pack) => (pack && pack.size > 0 && need > 1e-9 ? Math.max(1, N.Packs.ceilTo(need / pack.size, 1)) : 0),
    /** Apvalinimas aukštyn iki žingsnio (1 – sveiki vienetai, 0,1 – dešimtosios) su tolerancija 1e-6 žingsnio:
        24,200000000000003 m² → 24,2 (ne 24,3), 1656,0000000000002 vnt → 1656 (ne 1657). TK-405. */
    ceilTo: (x, step) => { const k = Math.ceil(x / step - 1e-6); return step === 1 ? k : Math.round(k * step * 1e6) / 1e6; },
    label: (pack) => (pack ? `${pack.name} ${String(pack.size).replace('.', ',')} ${pack.unit}` : ''),
  };

  /** Eilutės sąnaudų įrašas [[medžiaga, vnt., kiekis 1 vienetui]] ir daugiklis (šiltinimo sluoksniams, sijų profiliams) – testams (tests/v2-bom.js). */
  N.RECIPES = R; // tests/statyb-receptai.js
  N.BOM_REC = (l) => ({ rec: recOf(l), scale: scaleOf(l) });

  /** S5 (E4, „vienas kiekis visur“): bazinės kiekių eilutės medžiagų žiniaraščiui, užsakymams ir rangovų paketams.
      Konstrukcinės, apdailos ir inžinerijos eilutės – iš N.Core.takeoff (D.takeoff), įkainotos ta pačia formule kaip sąmata (N.Core.takeoff.priced);
      angos, baldai, aplinka ir priedai – sąmatos eilutės, kurias sukūrė jų core moduliai (core/openings.js, core/takeoff-items.js, core/site.js,
      core/price-summary.js). Tvarka – sąmatos; Σ t = sąmatos suma. Jei takeoff ir sąmata išsiskirtų (neturėtų), eilutė pažymima mismatch. */
  N.BOM_LINES = (p, est) => {
    est = est || N.estimate(p);
    const D = N.Core && N.Core.derive ? N.Core.derive(p) : null;
    const TL = D && D.takeoff && D.takeoff.src === 'core/takeoff' ? D.takeoff.lines : N.Core && N.Core.takeoff ? N.Core.takeoff(p) : [];
    let k = 0;
    return est.lines.map((l) => {
      if (l.origin !== 'takeoff') return l;
      const tl = TL[k++];
      if (!tl || tl.code !== l.id || Math.abs(tl.qty - l.qty) > 1e-9) return Object.assign({}, l, { mismatch: true });
      return N.Core.takeoff.priced(tl);
    });
  };

  /** Vienos bazinės eilutės medžiagos: [{name, unit, qty, rule, pipe}] – kiekis = eilutės (takeoff) kiekis × sąnaudos × daugiklis, išskyrus receptus:
      'strip' – PAM-01 betonas iš pamatų modelio (TK-106, N.Terrain.foundation: tas pats skerspjūvis kaip pjūviuose; bazė – ta pati takeoff eilutė);
      'ufh-off' – PAM-02 grindinio šildymo vamzdis, kai šildoma ne grindimis (T54) – praleidžiamas. Naudoja N.BOM ir tests/v2-bom.js. */
  function lineMats(p, l, ufh) {
    const rec = recOf(l);
    if (!rec) return [];
    const out = [];
    rec.forEach(([name, unit, per]) => {
      const pipe = l.id === 'PAM-02' && name === UFH_PIPE;
      if (pipe && !ufh) return;
      const fc = l.id === 'PAM-01' && name === STRIP_CONC ? stripConcrete(p, l) : l.tag === 'mono' ? monoSlab(p, l, name) : null; // TK-703: monolitinė plokštė iš D.slabs
      out.push({ name, unit, qty: fc != null ? fc : per * l.qty * scaleOf(l), norm: per * l.qty * scaleOf(l), rule: fc != null ? (l.tag === 'mono' ? 'mono' : 'strip') : null, pipe });
    });
    return out;
  }
  N.BOM_LINE_MATS = (p, l) => {
    const U = Object.assign({ heat: 'INZ-02' }, (p && p.utilities) || {});
    return lineMats(p, l, !((N.HEATING || {})[U.heat] || {}).noFloor && U.emit !== 'rad');
  };

  /** Medžiagų žiniaraštis: [{group, name, unit, qty, raw, pack, packs, from}] – kiekiai tik iš N.BOM_LINES (takeoff), × sąnaudos, pakuotės – ⌈kiekis ÷ pakuotė⌉. */
  N.BOM = (p, est) => {
    est = est || N.estimate(p);
    const out = new Map();
    const groupOf = (stage) => (N.GROUP_NAMES && N.GROUP_NAMES[stage]) || stage;
    // T54: ŠPP (PAM-02) normos grindinio šildymo vamzdis – tik kai šildoma grindimis (ne oras–oras noFloor, ne radiatoriai) ir inžinerijos grupėje
    const U = Object.assign({ heat: 'INZ-02' }, p.utilities || {});
    const ufh = !((N.HEATING || {})[U.heat] || {}).noFloor && U.emit !== 'rad';
    N.BOM_LINES(p, est).forEach((l) => {
      const rec = recOf(l);
      if (!rec) {
        // vienetiniai gaminiai (langai, durys, santechnika, baldai) – kaip yra
        if (/^(LAN|DUR|VON|VIR|BAL|APL|INZ|ELE|LAI|STD-10|STD-14)/.test(l.id) && !['ELE-01', 'INZ-01'].includes(l.id)) {
          const k = l.name + '|' + l.unit;
          const cur = out.get(k) || { group: 'Gaminiai ir įranga', name: l.name, unit: l.unit, qty: 0, pack: null, from: new Set() };
          cur.qty += l.qty; cur.from.add(l.id); out.set(k, cur);
        }
        return;
      }
      lineMats(p, l, ufh).forEach(({ name, unit, qty, pipe }) => {
        const k = name + '|' + unit;
        const cur = out.get(k) || { group: groupOf(pipe ? 'mep' : l.stage), name, unit, qty: 0, pack: N.Packs.of(name, unit), from: new Set() };
        cur.qty += qty; cur.from.add(l.id); out.set(k, cur);
      });
    });
    const arr = [...out.values()].filter((x) => x.qty > 1e-6).map((x) => {
      const q = N.Packs.ceilTo(x.qty, x.unit === 'vnt' || x.qty >= 100 ? 1 : 0.1);
      const packs = x.pack ? N.Packs.count(x.qty, x.pack) : null;
      return { group: x.group, name: x.name, unit: x.unit, qty: q, raw: x.qty, packs, pack: x.pack ? `${packs} ${x.pack.name} (po ${String(x.pack.size).replace('.', ',')} ${x.unit})` : '', from: [...x.from].join(', ') };
    });
    const order = Object.values(N.GROUP_NAMES || {});
    arr.sort((a, b) => (order.indexOf(a.group) === -1 ? 99 : order.indexOf(a.group)) - (order.indexOf(b.group) === -1 ? 99 : order.indexOf(b.group)) || a.name.localeCompare(b.name, 'lt'));
    return arr;
  };

  // CSV: kabliataškis ir kablelis – lietuviškas Excel atidaro be nustatymų
  const cell = (v) => {
    if (typeof v === 'number') return String(Math.round(v * 100) / 100).replace('.', ',');
    const s = String(v == null ? '' : v);
    return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const row = (a) => a.map(cell).join(';');

  N.estimateCSV = (p) => {
    const est = N.estimate(p);
    const L = [];
    L.push(row(['Projektas', p.name || 'Mano namas']));
    L.push(row(['Data', new Date().toLocaleDateString(N.LOCALE)]));
    L.push(row(['Naudingasis plotas, m²', est.net]));
    L.push(row(['Statybinis plotas (pagal išorinį sienų kontūrą), m²', est.gross]));
    // TK-301: du skaičiai kaip skydelyje, PDF ir XLSX – tarpinė suma (sąmata be grafiko priedų) ir statybos kaina (su priedų eilutėmis „extras“)
    if (est.base && Math.abs(est.base.total - est.total) >= 0.005) L.push(row(['Tarpinė suma (sąmata be priedų), € (su PVM)', est.base.total]));
    L.push(row(['Iš viso, € (su PVM)', est.total])); // TK-403: ta pati suma kaip eilučių „IŠ VISO“ (2 skaitmenys po kablelio, ne sveiki eurai)
    L.push(row(['Kainos su PVM, eurais.']));
    const Pro = N.Pro && N.Pro.on ? N.Pro : null;
    if (Pro) {
      const mk = +Pro.s.markup || 0, c = p.client || {};
      if (Pro.s.company) L.push(row(['Rangovas', Pro.s.company + (Pro.s.code ? ', įm. k. ' + Pro.s.code : ''), Pro.s.contacts || '']));
      if (c.name) L.push(row(['Užsakovas', c.name, c.contact || '']));
      if (c.address) L.push(row(['Statybos vieta', c.address]));
      L.push(row(['Antkainis, %', mk]));
      L.push(row(['Kaina užsakovui, € (su PVM)', Pro.client(est.total)]));
      L.push(row(['Pasiūlymas galioja, d.', Pro.s.validity]));
    }
    L.push('');
    L.push(row(['SĄMATA']));
    L.push(row(['Etapas', 'Kodas', 'Darbas / medžiaga', 'Kiekis', 'Vnt.', 'Medžiagos €', 'Darbas €', 'Iš viso €', 'Darbo val.', 'Kainos šaltinis']));
    const stageName = (s) => ((N.STAGES || []).find((x) => x.key === s) || {}).name || (N.GROUP_NAMES && N.GROUP_NAMES[s]) || s;
    est.lines.forEach((l) => L.push(row([stageName(l.stage), l.id, l.name, l.qty, l.unit, l.m, l.d, l.t, l.h, l.src === 'sheet' ? 'rinkos kaina' : l.src === 'own' ? 'savas įkainis' : 'įvertinimas'])));
    L.push(row(['', '', 'IŠ VISO', '', '', est.lines.reduce((s, l) => s + l.m, 0), est.lines.reduce((s, l) => s + l.d, 0), est.total, est.lines.reduce((s, l) => s + l.h, 0), '']));
    L.push('');
    L.push(row(['MEDŽIAGŲ KIEKIAI (apytiksliai, su atsarga atraižoms)']));
    L.push(row(['Grupė', 'Medžiaga', 'Kiekis', 'Vnt.', 'Pakuotės', 'Iš sąmatos eilučių']));
    N.BOM(p, est).forEach((b) => L.push(row([b.group, b.name, b.qty, b.unit, b.pack, b.from])));
    return '﻿' + L.join('\r\n');
  };
})();
