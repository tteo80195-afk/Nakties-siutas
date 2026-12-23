# Kritika 3 – 22:40 (po suliejimo 985cd6db)

Tikrinta: 19 iš 20 Aruodo kopijų iš lauko (10-dvibutis – dar ne), šlaitas, garažai, vakaras, kiemas. Kadrai – `kadrai/2240/`.

## Kas jau sutvarkyta
- **K1 plikas mūras – sutvarkyta**: `kritika-plikas-muras` 8/8 (K3, K4, K6, S11 – pagal P įrašą; atskirai netikrinau).
- **S15 šlaito šablonai atidaromi su šlaitu – taip**, bet atsirado K18.
- Plytelės tikro dydžio, su siūlėmis – aiškiai geriau.
- **Nepajudėjo:** langai už frontono 32/234 angų (13 iš 20 namų), svetima apdaila mansardoje 36/122 kambarių (8 iš 8 namų), lietvamzdžiai per angas 84/282 šablonų (132 vamzdžiai).

## KRITINĖS

| Nr. | Problema | Kaip turi būti | Kas |
|---|---|---|---|
| **K18** | Šlaito namo `inf-2a-1r-4m-02` **garaže auga žolė**: žemė 28 cm virš garažo grindų (`12-…`). Atsirado su S15 pataisa: be šlaito žemė po garažu −45, su šlaitu −15 cm. Vieta: `terrain.js` `platform()` (~250) – −45 taikoma tik PAM-02 be rūsio, čia PAM-01 su rūsiu. | Po namu žemė visada žemiau grindų pagrindo. | P |
| **K19** | Aruodas 08: **1 a. balkonas kabo ore virš stogo** (+10,2 m vietoj ~0), `01-…`. Matuoklis rašo „ok“ – tikrina tik x, y ir dydį. Balkonas laikomas daiktu (`arch-balcony-…`, 0 a.); name yra rūsys ir šlaitas. | Balkono plokštė – aukšto grindų lygyje, prie sienos. | P |
| **K20** | Aruodas 01 (pusaukščiai): **atsiranda neprašytas 3 aukštas** (`Patalpa`, 136 m²), nes laiptai 1 a. lygyje jį sukuria (`stairNewLevel`, app.js ~784). Namas aukštu per aukštas (`03-…`); nuo to ir stogas ne ten, ir sąmata didesnė. | Laiptai su `z0 < 0` (lipa iš žemesnio pusaukščio) naujo aukšto nekuria; kitais atvejais – klausti. | P |
| **K21** | Aruodas 01: garažo vartų viršus **užtinkuotas 40 %**, kitas langas 60×60 viduje užlipdytas visas (`04-…`). Dengia pusaukščio juosta `interior/splitband`. | Juosta iškerpama ties angomis. | P |
| **K22** | Aruodas 04: 4 × 5,6 m vitrina per du aukštus **nupjauta ties perdanga** – matoma tik apačia (`05-…`). | Stiklas per abu aukštus, perdangos juostos ties tuštuma nėra. | IŠORĖ + P |
| **K23** | Aruodas 08: žemoje šlaito pusėje **žolė uždengia rūsio langus ir išėjimą į kiemą** (`02-…`). Žemės skaičiavimas geras (−295 cm už 30 cm nuo sienos), bet prie pat sienos dar −99 cm, ir 3D paviršius tarp šių taškų tampa stačia žolės siena. | Pietinė rūsio siena atidengta per visą aukštį, šonuose atraminės sienelės (250 cm). | P + APLINKA |

K12 (langai už frontono) lieka didžiausia Aruodo spraga: 09, 15, 17, 18, 20.

## SVARBIOS

| Nr. | Problema | Kaip turi būti | Kas |
|---|---|---|---|
| S23 | **Garažuose nėra automobilių**: atidarant šabloną `furnCheckFix` išmeta automobilį 89 iš 93 namų; 51 lieka visai be jo. | Pataisa automobilį pastumia, o ne trina; vartų zona jam – ne kliūtis. | INTERJERAS |
| S24 | Garažo darbastalis rodomas kaip **biuro stalas su monitoriumi ir kėde** (89 garažai, `13-…`): `workbench` modelis = `desk`. | Medinis / metalinis stalviršis, įrankių lenta, stalčiai. | INTERJERAS |
| S25 | **Spalvotos knygos skalbykloje ir techninėje** (188 + 104 lentynos, `14-…`). | Metalinis stelažas: dėžės, skalbikliai, įrankiai. | INTERJERAS |
| S26 | Garaže prie vidinės sienos matosi **lauko cokolio plytos ir balta juosta** (`12-…`, `13-…`). | Garažo viduje – glaistas ir dažai arba betoninis cokolis 10–15 cm. | APDAILA |
| S27 | Virš uždarytų garažo vartų – **plyšys, matosi dangus** (abu tikrinti garažai). | Vartai dengia angą ir užeina už sąramos ≥ 5 cm; viduje bėgiai, spyruoklė. | IŠORĖ |
| S28 | Aruodas 11: erkerio stogas nuleistas ant 2 a. langų – **viršus uždengtas iki 60 %** (`07-…`). | Erkerio karnizas virš lango sąramos arba bendras karnizas su namu. | IŠORĖ |
| S29 | Aruodas 11: **lietvamzdis per 2 a. lango vidurį** (`08-…`). Tas pats kaip K17. | Vamzdis prie kampo, nuo angos ≥ 15 cm. | IŠORĖ |
| S30 | Aruodas 09: prie jau esančios verandos patalpos **dar pristatyta stiklinė veranda** (`06-…`) – kopijavimo įrankis „įstiklintą verandą“ uždeda antrą kartą, o matuoklis skaito „ok“. | Įstiklinama esama patalpa. | FABLE-B, KOKYBĖ |
| S31 | Aruodas 09: palėpės langai 80×80 – virš stogo plokštumos (100 %). | Langas už stogo ribų neleidžiamas arba perkeliamas su pranešimu. | P |
| S33 | Naktį kubilo garas – **šviečiantis baltas kamuolys** (`09-…`). | Garas šviesos neskleidžia: ima aplinkos šviesą, blanksta. | GRAFIKA-L |

## KOSMETINĖS
- Elektromobilio stotelė kabo **+45 cm** virš žemės (`10-…`), lietaus talpa +5 cm – APLINKA.
- Baseino vanduo beveik nematomas, atrodo kaip tuščias mėlynas dubuo (`11-…`): reikia bangelių, atspindžio, vandens linijos – GRAFIKA-L.
- Sodo žibintai naktį kiemo beveik neapšviečia – GRAFIKA-L.
- Vertikalūs ruožai ant sienų (šešėliavimas kampuose) – vis dar visuose vidaus kadruose – GRAFIKA-V.

## Testai → KOKYBĖ
| Testas | Ką gaudo | Dabar |
|---|---|---|
| `kritika-zeme-viduje.js` (naujas) | žemė ar veja virš 1 a. grindų | 1 iš 85 namų blogas |
| `kritika-baldai-ne-vietoje.js` (naujas) | dingęs automobilis, biuras garaže, knygos skalbykloje | 2/5 |
| `kritika-kiemas-kabo.js` (naujas) | kiemo daiktai ore | stotelė, talpa |
| `kritika-langai-matomi.js` | uždengti langai ir durys | 7/20 namų geri |
| `kritika-apdaila-kambario.js` | svetima apdaila mansardoje | 0/8 |
| `kritika-lietvamzdziai.js` | vamzdis per angą | 84 iš 282 blogi |

**Matuokliui trūksta trijų patikrų, todėl jo 94 % per geri:** (1) balkono, stogelio ir verandos **aukštis z**, ne tik x, y; (2) **neprašyti aukštai ir kambariai** – kaip klaida; (3) lango matomumas iš lauko (**ir rūsio langų** – mano testas jų dar netikrina) – įrašytas, bet uždengtas langas neturi būti „ok“.

## Patarimai koordinatoriui
1. **Pirma – K12, K19, K20, K21, K22, K23.** Savininkas pirmiausia žiūrės į kopijos fasadą; uždengtas langas ar balkonas danguje nubraukia visus procentus.
2. **Tada K13 (vonios mansardoje be plytelių).** Tai tiksliai savininko minėtas „pamiršta išglaistyti“ atvejis: `atticWall` turi naudoti `finishSegs`, kaip ir paprastos sienos.
3. S23–S25 – viena INTERJERO užduotis, o matosi 89 namuose.
4. **Nedaryti:** naujų Aruodo namų (30+), kol pirmi 20 nerodo visų langų; naujų dekoracijų, debesų ir augalų.
5. Po pataisos leisti kritiko testus, o ne tik auksinius vaizdus: K18 atsirado būtent S15 pataisoje.

## Ko netikrinau
10-dvibutis; 02, 05, 07, 19 iš lauko tik testais; laiptai iš arti; telefonas; `npm test` ir oficialus Aruodo matuoklis.
