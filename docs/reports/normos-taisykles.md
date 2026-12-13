# Normų taisyklės: paaiškinimas, šaltinis, „Pataisyti“ (CED-33)

**Rezultatas: 27 iš 27 taisyklių (100 %) turi paprastą paaiškinimą su vertimu (`N.t`, anglų k. žodyne) ir šaltinį – dokumentą su punktu.**
- 4 taisyklių šaltinio punktas pažymėtas „patikrinti“: evakuaciniai langai, garažo EI 30 durys, katilinė, dūmų detektoriai. Jų dokumentai žinomi, bet suvestinės redakcijos punkto dar nesutikrinome.
- 9 taisyklės (33 %) turi „Pataisyti“ mygtuką. Kitose 18 taisymas nevienareikšmis – jis keistų kitas patalpas arba yra savininko sprendimas.

Patikra automatinė: `tests/normtest.js` → „taisyklės: 100 % su paaiškinimu, šaltiniu ir vertimu (CED-33)“. Testas tikrina:
- ar paaiškinimas ilgesnis nei 30 ženklų;
- ar šaltinis yra dokumentas (STR, reikalavimai, taisyklės, detalusis planas, kadastras) su punktu, lentele, priedu arba žyme „patikrinti“;
- ar pavadinimas ir paaiškinimas yra `i18n-en.js` žodyne.

Šio darbo pakeitimai:
- **Šaltiniai sutikrinti su suvestine Gaisrinės saugos pagrindinių reikalavimų redakcija** (PAGD 2010-12-07 Nr. 1-338):
  - priešgaisriniai atstumai – 92 p., 6 lentelė (6–15 m); 93.2–93.3 p. (vienbučiams viename sklype nenormuojama);
  - dūmtraukiai – 38.3 p.;
  - garažas – STR 2.02.12:2026 56–57 p.
- **Naujas „Pataisyti“ veiksmas: durys į garažą → priešgaisrinės EI 30.**
  - Nauji elementai: durų tipas `int-fire` ir kaina `DUR-17` (įvertinimas – patikrinti).
  - Šablonuose durys iš namo į garažą dabar EI 30, todėl patarimų „Durys iš garažo“ šablonuose sumažėjo nuo 6 iki 0.
- **Laiptų statumas šablonuose** pataisytas anksčiau: tiesūs laiptai ilginami pagal aukščio skirtumą.

| Nr. | Taisyklė | Šaltinis | „Pataisyti“ |
|---|---|---|---|
| 1 | Patalpų aukštis | STR 2.02.12:2026 43 p. 1 lentelė (kambarys ≥ 2,5 m, pagalbinės ≥ 2,2 m); STR 2.02.09:2005 14 p., 4 priedas | **Pakelti lubas iki reikiamo aukščio** |
| 2 | Mansardos aukštis ir plotas žemiau 1,6 m | STR 2.02.09:2005 4 priedas 3–4 eil. (pastogėje 2,3 m, po nuožulniomis lubomis 2,0 m); STR 2.02.01:2004 4.24 p. (žemiau 1,6 m – neįskaičiuojama); 50 % ploto ≥ 2,3 m – rekomendacija | nėra: Kaip pakelti lubas – pastogės sienelė, nuolydis ar kitas planas – sprendžia savininkas; mansardos langai taisomi per „šviesos“ taisyklę |
| 3 | Mažiausi patalpų plotai | STR 2.02.12:2026 43 p. 1 lentelė (vienas kambarys ≥ 16 m², kiti ≥ 9 m²; mansardai netaikoma); virtuvei, voniai, WC – rekomendacija | nėra: Plotą galima didinti įvairiai (stumti sieną, jungti patalpas) – kiekvienas būdas keičia kaimynines patalpas |
| 4 | Mažiausi patalpų pločiai | STR 2.02.12:2026 43 p. 1 lentelė (svetainė ≥ 3,3 m, kiti kambariai ≥ 2,6 m; mansardai netaikoma); kitoms patalpoms – rekomendacija | nėra: Kaip ir plotas – keičia kaimynines patalpas |
| 5 | Natūrali šviesa (langai ≥ 1:8 grindų) | STR 2.02.09:2005 18 p., 5 priedas (kambariai 1:6, virtuvė 1:8, per stoglangius 1:10; galioja iki 2026-12-31); nuo 2027 m. – STR 2.02.12:2026 49 p. (ISO/CIE 10916) | **Padidinti langus iki reikiamo ploto; mansardoje – paversti stoglangiais** |
| 6 | Insoliacija (langai į PR–PV) | STR 2.02.12:2026 36.3 p. (≥ 2 val. lygiadieniais; 4+ kambarių name – 2 kambariuose); STR 2.02.09:2005 19 p. | nėra: Langų vietos ir kryptys – architektūrinis sprendimas |
| 7 | Vėdinimas be langų esančiose patalpose | STR 2.02.12:2026 27 p. → STR 2.09.02:2005; HN 42:2009 | **Įjungti rekuperaciją** |
| 8 | Evakuaciniai langai miegamuosiuose | Gyvenamųjų pastatų gaisrinės saugos taisyklės (PAGD 2011-02-22 Nr. 1-64; punktas – patikrinti); evakuacinio lango matmenys – rekomendacija | **Padaryti langą evakuaciniu (atidaroma varčia, palangė ≤ 1,2 m)** |
| 9 | Virtuvė | STR 2.02.12:2026 42.2 p.; STR 2.02.09:2005 12.2 p. | nėra: Kurią patalpą paversti virtuve, sprendžia savininkas |
| 10 | Vonia ir jų skaičius | STR 2.02.12:2026 42.3–42.4 p.; STR 2.02.09:2005 12.3–12.4 p.; antra vonia – rekomendacija | nėra: Kur dėti vonią – sprendžia savininkas |
| 11 | Įėjimas į namą | STR 2.02.12:2026 34 p. (sauga ir patekimas į statinį) | nėra: Lauko durų vieta – sprendimas |
| 12 | Įėjimo prieinamumas (slenkstis, pandusas) | STR 2.02.12:2026 70 p. → STR 2.03.01:2019 (pandusai); STR 2.02.09:2005 47.7 p. (slenkstis ≤ 2,5 cm); rekomendacija | nėra: Pandusas ar žemesnis cokolis – keli lygiaverčiai sprendimai |
| 13 | Durų pločiai | STR 2.02.12:2026 35.6 p. (bekliūtis durų plotis ≥ 0,85 m); STR 2.02.09:2005 47.12 p.; kambarių durims 80 cm – rekomendacija | **Praplatinti duris (jei sienoje yra vietos)** |
| 14 | Garažo atskyrimas (EI 30 durys) | STR 2.02.12:2026 56–57 p. (garažas gyvenamajame pastate, vėdinimas); Gaisrinės saugos pagrindiniai reikalavimai (PAGD 2010-12-07 Nr. 1-338); EI 30 durys ir REI 30 siena – Gyvenamųjų pastatų gaisrinės saugos taisyklės (PAGD 2011-02-22 Nr. 1-64; punktas – patikrinti) | **Pakeisti duris į EI 30 (jei durys veda ne į miegamąjį)** |
| 15 | Laiptai tarp aukštų | STR 2.02.12:2026 34 p. (patekimas) | nėra: Laiptų vieta ir forma – sprendimas (ne vienareikšmė) |
| 16 | Laiptų plotis ir statumas | STR 2.02.09:2005 47.4 p. (pakopa ≤ 0,20 m, gylis ≥ 0,25 m); plotis ≥ 0,8–0,9 m – rekomendacija | **Praplatinti / pailginti laiptus** |
| 17 | Patekimas į visas patalpas | STR 2.02.12:2026 34 p. (patekimas) | nėra: Kur pridėti duris, kad patalpa būtų pasiekiama – keli variantai |
| 18 | Išėjimas į terasą ant stogo | STR 2.02.12:2026 34 p., 52 p. | nėra: Laiptų ar durų vieta – sprendimas |
| 19 | Namas sklype | STR 2.02.12:2026 10 p. (statoma savo sklype, ≥ 3 m iki ribos be kaimyno sutikimo); sklypo ribos – Nekilnojamojo turto kadastro duomenys | nėra: Namo perkėlimas sklype – sprendimas |
| 20 | Atstumas iki sklypo ribos pagal aukštį | STR 2.02.12:2026 10 p. (3 m; aukštesniems nei 8,5 m – +0,5 m kiekvienam metrui); STR 1.05.01:2017 | nėra: Kaimyno sutikimas arba namo perkėlimas – ne programos sprendimas |
| 21 | Priešgaisriniai atstumai iki kaimynų | Gaisrinės saugos pagrindiniai reikalavimai (PAGD 2010-12-07 Nr. 1-338) 92 p., 6 lentelė (6–15 m pagal atsparumo ugniai laipsnį); 93.2–93.3 p. (vienbučiams viename sklype nenormuojama; skirtinguose – galima neišlaikyti, jei neviršijamas gaisrinio skyriaus plotas) | nėra: Atstumas, priešgaisrinė siena ar medžiagos – keli būdai |
| 22 | Namo aukštis (≤ 8,5 m) | Detalusis planas; STR 2.02.12:2026 10 p. | nėra: Aukštį galima mažinti nuolydžiu, aukščių skaičiumi ar aukščiu – sprendimas |
| 23 | Užstatymo tankis | Detalusis planas; STR 2.02.12:2026 23 p., 1 priedas | nėra: Sklypo ar namo dydis – sprendimas |
| 24 | Energinė klasė A++ | STR 2.02.12:2026 40 p. → STR 2.01.02:2016 (nauji namai – A++) | **Taikyti pigiausią priemonę, pasiekiančią A++** |
| 25 | Katilinė (dujos ar granulės) | STR 2.02.12:2026 38 p. → Dujų sistemų pastatuose įrengimo taisyklės; granulėms – gaisrinės saugos reikalavimai (punktas – patikrinti) | nėra: Informacinė taisyklė (patalpos vieta ir dydis) |
| 26 | Dūmtraukis ir kuras | Gaisrinės saugos pagrindiniai reikalavimai (PAGD 2010-12-07 Nr. 1-338) 38.3 p. (židiniai, krosnys, jų dūmtraukiai ir šildymo prietaisai neturi kelti gaisro pavojaus); išsamiau – Bendrosios gaisrinės saugos taisyklės | nėra: Informacinė taisyklė (dūmtraukis įskaičiuotas sąmatoje) |
| 27 | Dūmų detektoriai | Bendrosios gaisrinės saugos taisyklės (autonominiai dūmų detektoriai visuose būstuose be gaisro signalizacijos nuo 2018-05-01, bent vienas kiekviename aukšte; punktas – patikrinti) | **Pridėti detektorių kiekviename aukšte be jo** |
