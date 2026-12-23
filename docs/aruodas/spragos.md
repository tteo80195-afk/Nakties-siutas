# Aruodo kopijavimo spragos (Aruodo kopijuotojas, FABLE-B)

**Būsena 2026-12-23 20:47 UTC, programos kodas `e7c12d5c`** (`naktis-cedreo` su P, IŠORĖS ir EKRANO pataisomis iki 19:52). 20 sunkių tipinių namų (`docs/aruodas/namai/`) nukopijuoti per sąsają tikrais spustelėjimais ir laukų pildymu (`node tools/aruodas-kopija.js`, kadrai `docs/aruodas/kadrai/`).

**Visi 20 namų: 2 881 veiksmas, 872 elementai – tikslūs (±10 cm) 824 (94 %; iš bandytų 843 – 98 %), netikslūs 5, neįmanomi 14, nebandyti 29. Neįmanomų kambarių – 0** (visi 241 kambariai ir lauko zonos nubraižyti tiksliai; tarp jų penkiakampiai su 45° siena, aštuonkampis, 12 kampų bokštelis, terasos ant garažo ir stogo). Namų, kuriuose viskas, kas bandyta, tikslu: **10 iš 20** (02, 03, 04, 05, 06, 07, 09, 10, 11, 19).

| Ratas | Kodas | Tikslūs | Neįmanomi | Pastaba |
|---|---|---|---|---|
| 1 (18:53) | iki 18:38 | 736 / 876 = 84 % | 34 | dalis laiptų nuokrypių buvo mano specifikacijų klaida |
| 3 (19:52) | P pataisos iki 19:17 | 796 / 875 = 91 % | 28 | konsolė, laiptų „Centras X; Y“, vidinė bendra siena |
| 4 (20:47) | `e7c12d5c` | 824 / 872 = 94 % | 14 | + IŠORĖS tikslūs laukai, EKRANO savas angos dydis, P terasa viršutiniame aukšte |

Skaitant: (1) tai **mano paleidiklio** matavimas; oficialus – KOKYBĖS matuoklis (`npm run test:aruodo-kopija`, neįmanomas = 100 klaidų), jo skaičiai gali skirtis. (2) „Tikslu“ = kambario kampai, angos vieta ir matmenys, laiptų centras ir gabaritas, stogo tipas / nuolydis / karnizas / kraigo kryptis, priestato vieta ir matmenys ±10 cm. **Nematavau:** stogo 3D geometrijos (kraigų aukščių, sąlajų), fasado medžiagų, turėklų, langinių, kaminų – jie „nebandyta“ (29) arba neįtraukti.

## Kas liko – pagal svorį

### P – planas, sienos, aukštai

1. **Rūsio / pusrūsio langai atmetami „būtų po žeme“ – 6 langai** (08 – 2, 14 – 1, 20 – 3). (a) Pusrūsio, iškilusio 90 cm virš žemės (20), ir aukšto cokolio (14) padaryti negalima: žemės lygis prie namo nenustatomas. (b) Šlaite (08) nuolydis – tik viso sklypo aukščių skirtumas (≤ 6 m), todėl ties šonine siena žemė lieka virš lango; rūsio išėjimas (iškasimas pietų pusėje) veikia – žemė −295 cm, neprašytų angų nebeprideda.
2. **Lubos aukštesnės už aukštą vienaaukščiame name – 4 kambariai** (12 – 360 cm, 17 – 420 cm). Laukas „Lubų aukštis“ ≤ aukšto aukščio (patikrinta kode), „Tuštuma“ galima tik kai yra viršutinis aukštas. Apėjimo (pakelti visą aukštą ir žeminti kitus kambarius) nebandžiau – jis pakeistų visų išorinių sienų aukštį.
3. **A formos namas (18):** stogo nuo pat žemės (1 a. be vertikalių sienų) nėra – pastogės jungiklis tik viršutiniam aukštui.
4. Nebandyta: išorinės sienos storis (09 – 20 cm rąstai, 20 – 50 cm mūras; skydelyje storis tik rodomas, konstrukcijos keitimo nebandžiau), nuovaža į nuleistą / rūsio garažą (01, 14), atraminės sienelės vieta (08), galerijos turėklai (04, 15, 18), laiptinės antstatas ant stogo (16).

### IŠORĖ – stogai, langai, fasadas

1. **Trikampio (frontono formos) lango nėra** (15, 18): tarp 12 lango tipų tik stačiakampiai, arkinis ir vitrina – gaunamas stačiakampis tų pačių matmenų.
2. **Split-level sparno atskiras stogas (01):** dialoge „Atskiras stogas“ siūlomos tik 3 patalpos (Virtuvė, Prieškambaris, „Patalpa 125,8 m²“) – 2 a. kambarių, kuriems jo reikia, sąraše nėra. Priežasties neišsiaiškinau. Stogo karnizo aukščio atskirai nustatyti negalima (nebandyta).
3. **Nuolydžių slankiklių ribos:** mansardos apatinis 30–60° (14: norėta 70°; variantų „Mansarda su skirtingais nuolydžiais“ pažymėjęs stogą neradau – iki galo nebandyta), atskiro stogo 5–45° (13: kūgis 55° → 45°).
4. **Name su plokščiu stogu-terasa (16) stogo 3D vaizde pažymėti nepavyko** (4 bandymai) – tikslių priestato laukų nepasiekiau; per langą „Architektūra“ 2 aukšto erkeris atsiranda 1 aukšte be matmenų.
5. Nebandyta: kaminas („Pridėti kaminą“ yra), mūrinė krosnis, langinės, ištisinė stoglangio juosta (12), lenkti langai bokštelyje (13), stogo danga per sieną (15), sąlajų geometrija, lauko laiptai prie aukšto cokolio.

### EKRANAS – paspaudimų skaičius ir kelias

Vidutiniškai **144 veiksmai namui, 3,4 veiksmo bandytam elementui** (pirmame rate – 136; skaičius nesumažėjo, nors perjungimų liko mažiau).

- **21 % (590) – „Savas lango / durų dydis“**: 417 angų prireikė 590 pildymų, nes plotis, aukštis ir palangė – trys atskiri laukai, o gretimų angų dydžiai skiriasi. Siūlymas: vienas laukas „140×150/90“ arba paskutinių dydžių mygtukai.
- 6 % (174) – įrankio perjungimas (buvo 14 %), 6 % – Esc, 5 % (152) – kambario tipo keitimas po nubraižymo, 6 % – aukštai.
- **Tikslūs priestatų ir kukulių laukai pasiekiami tik dukart spustelėjus stogą 3D vaizde**; „Tikslūs matmenys ir vieta“ po kiekvieno „Pridėti“ vėl suskleidžiami (+1 paspaudimas elementui). Pažymėjus stogą skirtukai dingsta, Esc neatžymi – reikia išeiti į kitą zoną (+2).
- Langas „Architektūra“ po „Pridėti“ lieka atidarytas ir užstoja skydelį (reikia Esc).
- Priestato, padėto iš katalogo, plane spustelėjimu nebepažymėsi (Aplinka); katalogo grupė „Architektūra“ randama tik Aplinkos lauko daiktų paieškoje, plano baldų paieška „erkeris“ nieko neranda; su aktyviu 2 aukštu daiktas nepadedamas.

## Kas pataisyta nuo pirmo rato (patikrinta pakartotiniu kopijavimu)

- **P:** konsolė iki 4 m (06: 27 / 49 → 48 / 48); laiptų „Centras X; Y“ (laiptai 21 iš 21 tikslūs, buvo 0 iš 11); split-level grindų lygiai ir pusaukščio laiptai (01: 65 / 66 bandytų); vidinė bendra siena (10: 72 / 72); terasa ant garažo / stogo kaip zona viršutiniame aukšte (06, 07).
- **IŠORĖ:** tikslūs priestatų laukai – erkeris, prieangis, balkonas, prancūziškas balkonas, stoginė, žiemos sodas, pergolė: 13 iš 14 tikslūs (buvo 0 iš 6); kukulės laisvo pločio (03, 14); kūgio ir piramidės stogai (13, 19); „kraigas žemesnis“ (05); langas iki 6 m (04); šlaitinis stogas virš įstrižos sienos (02); pusvalmis (09, 20).
- **EKRANAS:** savas angos dydis įrankyje – 409 iš 417 angų tikslios be pakartotinio žymėjimo; „+ aukštas“ įsimena pasirinkimą.

## Mano paties klaidos, kurias radau ir pataisiau

- Pirmo rato „laiptai 11 iš 11 netikslūs“ – dalis buvo specifikacijų klaida (laiptai ant sienos storio); pataisyta 18:46, generatorius dabar tikrina laiptų ir angų tilpimą.
- Namas 20: grindų lygius buvau surašęs nuo žemės, ne nuo pagrindinių grindų – 8 „netikslūs“ lygiai buvo mano. Namas 11: erkeris ir kambario kontūre, ir kaip priestatas – 99 cm „nuokrypis“ buvo dvigubas reikalavimas.
- Paleidiklis po „Architektūra“ lango nespausdavo Esc – todėl „Terasa ant stogo“ (06, 16) ir stoglangis (15) atrodė neveikiantys; rūsio išėjimo varnelę (08) kartą nuspaudė dukart. Tai buvo ne programos klaidos.
- Trečias ratas (91 %) buvo paleistas dar be IŠORĖS ir EKRANO pataisų (jos sulietos 19:17, po mano atsinaujinimo) – todėl 19:52 lentelėje jų naudos nesimatė.

---

# Aruodo kopijavimo spragos – pagal svorį

Sugeneruota 2026-12-23T20:48Z iš 20 namų (`docs/aruodas/rezultatai.md`). Svoris: neįmanomas kambarys = 100, kitas neįmanomas elementas = 3, netikslus = 1, nebandytas = 0,5 (kiekvienam atvejui). Kas taiso: **P** – planas / sienos / aukštai / laiptai, **IŠORĖ** – stogai / langai / fasadas / išorės elementai, **EKRANAS** – paspaudimų skaičius.

| # | Svoris | Atvejų | Namai | Kas taiso | Spraga | Pavyzdžiai |
|---|---|---|---|---|---|---|
| 1 | 18 | 6 | 08, 14, 20 | P | window: neimanoma – anga nepadėta: Rūsio langas nepadėtas – jis būtų po žeme (rūsio lubos žemiau žemės paviršiaus). Langą rūsyje galima tik ten, kur siena virš žemės (nuolydis, rūsio išėjimo | 08 o22 · 08 o23 · 14 o25 · 20 o22 |
| 2 | 12 | 4 | 12, 17 | P | ceil-height: neimanoma – lubos aukštesnės už aukštą (270) – „Tuštumos“ kambarys viršuje nesukurtas | 12 Svetainė: norėta 360 · 12 Virtuvė: norėta 360 · 17 Svetainė: norėta 420 · 17 Virtuvė: norėta 420 |
| 3 | 6 | 2 | 15, 18 | IŠORĖ | gable-glazing: neimanoma – trikampio (frontono formos) lango tipo nėra (12 tipų: stačiakampiai, arkinis, vitrina); patikrinta N.WIN_STYLES | 15 f3 · 18 f3 |
| 4 | 3 | 1 | 01 | IŠORĖ | roof-part: neimanoma – dialoge nėra patalpų: Miegamasis 1, Miegamasis 2, Koridorius, Vonia, Vaikų kambarys; siūlomos tik: Virtuvė 17,7 m² / Prieškambaris 10,8 m² / Patalpa 125,8 m² | 01 part1: norėta gable |
| 5 | 3 | 1 | 18 | P | knee: neimanoma – pastogės jungiklio nėra | 18 L0 |
| 6 | 1.5 | 3 | 04, 15, 18 | P | gallery: nebandyta – kambario tipas „Antresolė (galerija)“ yra – tikrinama per kambarį; turėklo tipo ir atviros pusės pasirinkimo nebandžiau | 04 f2 · 15 f2 · 18 f4 |
| 7 | 1 | 2 | 02, 11 | IŠORĖ | valley: nebandyta – sąlajos susidaro pačios iš dviejų stogų – tikrinama per „roof-part“ | 02 f2 · 11 f3 |
| 8 | 1 | 2 | 08 | P | retaining-wall: nebandyta – atraminės sienelės kuriamos automatiškai pagal reljefą; rankinio brėžimo konkrečioje vietoje nebandžiau | 08 f3 · 08 f4 |
| 9 | 1 | 2 | 09, 20 | P | thick-walls: nebandyta – sienos skydelyje „Storis“ tik rodomas (laukas neredaguojamas); storis priklauso nuo sienų konstrukcijos, kurios keitimo (3 žingsnis) nebandžiau | 09 ext: norėta 20 cm · 20 ext: norėta 50 cm |
| 10 | 1 | 1 | 13 | IŠORĖ | roof-part: netikslu – kūginis stogas, viršūnė aukščiau pagrindinio kraigo | 13 part1: norėta cone 55° , gauta cone 45° −0 |
| 11 | 1 | 1 | 14 | IŠORĖ | roof: netikslu – nuolydžio ribos: Nuolydis, °: slankiklis leidžia tik 30–60, norėta 70 | 14 main: norėta mansard 70° karnizas 40 kraigas x, gauta mansard 60° karnizas 40 kraigas x |
| 12 | 1 | 2 | 14, 20 | P | high-plinth: nebandyta – cokolio aukštis: 1 a. grindys 45 cm virš žemės (pastovu); aukštesniam cokoliui reikėtų keisti aikštelės lygį reljefe – nebandžiau | 14 f3 · 20 f2 |
| 13 | 1 | 2 | 14, 20 | IŠORĖ | outside-stairs: nebandyta – lauko laiptai prie durų statomi automatiškai pagal cokolį; rankinio pakopų skaičiaus / aikštelės nustatymo nebandžiau | 14 f4 · 20 f3 |
| 14 | 1 | 1 | 15 | P | window: netikslu – trikampė vitrina virš 1 a. vitrinos iki kraigo | 15 o11: norėta gable-glass 500×300/0, gauta single 500×300/0 (nuokrypis 0 cm) |
| 15 | 1 | 1 | 16 | IŠORĖ | bay: netikslu – pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas | 16 f3: norėta 340×80 @270,0 a.1, gauta 240×80 @270,-20 a.0 (staciakampis) (nuokrypis 999 cm) |
| 16 | 1 | 1 | 18 | P | window: netikslu | 18 o7: norėta gable-glass 240×200/0, gauta single 240×200/0 (nuokrypis 0 cm) |
| 17 | 0.5 | 1 | 01 | IŠORĖ | roof-eave-height: nebandyta – stogo karnizo altitudė išvedama iš aukštų – atskirai nenustatoma | 01 main: norėta 590 |
| 18 | 0.5 | 1 | 01 | P | ramp: nebandyta – įrankis „Nuovaža“ yra (į rūsį); įvažai į 95 cm nuleistą garažą – nebandyta | 01 f2 |
| 19 | 0.5 | 1 | 04 | IŠORĖ | chimney: nebandyta – Išorės skydelyje (pažymėjus stogą) yra „Pridėti kaminą“; per sąsają nebandžiau | 04 f3 |
| 20 | 0.5 | 1 | 07 | P | neighbor-volume: nebandyta – kaimyno tūris atsiranda pažymėjus bendrą sieną – tikrinama per „party-wall“ | 07 f2 |
| 21 | 0.5 | 1 | 08 | P | no-windows-below-grade: nebandyta – tikrinama per cokolinio aukšto šoninius langus (angos) | 08 f5 |
| 22 | 0.5 | 1 | 09 | IŠORĖ | stove: nebandyta – krosnelė-židinys yra kataloge (60 × 50); mūrinė krosnis 100 × 120 su kaminu – tokio daikto nėra | 09 f5 |
| 23 | 0.5 | 1 | 09 | IŠORĖ | wood-trim: nebandyta – kampų lentos ir apvadai mediniam fasadui dedami automatiškai; langinių valdiklio neradau | 09 f6 |
| 24 | 0.5 | 1 | 12 | IŠORĖ | glass-wall: nebandyta – stiklo siena 10 m – tik kaip langų / vitrinų eilė (vitrina iki 6 m); tikrinama per angas | 12 f3 |
| 25 | 0.5 | 1 | 12 | IŠORĖ | skylight-strip: nebandyta – stoglangio ruošiniai – iki 134 × 140; ištisinės 8 m juostos tarp ruošinių nėra, tikslių laukų kelio (Išorės skydelis) nebandžiau | 12 f4 |
| 26 | 0.5 | 1 | 13 | IŠORĖ | curved-windows: nebandyta – lenkto lango tipo tarp 12 lango tipų nėra; siaurų tiesių langų kiekvienoje bokštelio atkarpoje nebandžiau | 13 f3 |
| 27 | 0.5 | 1 | 13 | IŠORĖ | tower-windows: nebandyta – siauri langai bokštelio atkarpose (60 cm atkarpa 70 cm ilgio) – nebandyta | 13 f4 |
| 28 | 0.5 | 1 | 14 | IŠORĖ | mansard-slopes: nebandyta – mansardos nuolydžiai – tik iš paruoštų variantų (Išorė → Stogas → „Mansarda su skirtingais nuolydžiais“); laisvų laukų 70° / 25° nėra, per sąsają nebandžiau | 14 f1 |
| 29 | 0.5 | 1 | 14 | P | basement-garage-ramp: nebandyta – įrankis „Nuovaža“ (į rūsį, tiesi / su posūkiu) yra; per sąsają nebandžiau | 14 f2 |
| 30 | 0.5 | 1 | 15 | IŠORĖ | roof-to-wall-cladding: nebandyta – fasadui galima parinkti skardos apdailą atskirai; „stogo danga pereina į sieną“ kaip vieno jungiklio nėra | 15 f4 |
| 31 | 0.5 | 1 | 16 | P | roof-access: nebandyta – laiptinės antstatas ant stogo terasos (dalinis 4 aukštas tik virš laiptų) – per sąsają nebandžiau | 16 f5 |
| 32 | 0.5 | 1 | 17 | IŠORĖ | clerestory: nebandyta – viršlangių juosta tarp dviejų stogų aukščių priklauso nuo atskirų stogų aukščio (raise) – tikrinama per „roof-part“ | 17 f1 |

## EKRANAS – paspaudimų skaičius

Visi 20 namai: 2881 veiksmų. Kur jie dingsta:

| Veiksmų rūšis | Veiksmų | Dalis |
|---|---|---|
| savas angos dydis (įrankio laukai) | 590 | 20 % |
| angos padėjimas | 417 | 14 % |
| kambario / zonos braižymas | 332 | 12 % |
| stogas | 187 | 6 % |
| įrankio (per)jungimas | 174 | 6 % |
| aukštai | 163 | 6 % |
| Esc | 162 | 6 % |
| kambario tipo keitimas po nubraižymo | 152 | 5 % |
| kita (išorės elementai ir kt.) | 152 | 5 % |
| išorės elementai (priestatai, stogo langai) | 135 | 5 % |
| angos tipo / ruošinio pasirinkimas | 119 | 4 % |
| navigacija | 91 | 3 % |
| laiptai | 87 | 3 % |
| žymėjimas (papildomas spustelėjimas) | 70 | 2 % |
| kambario laukai | 45 | 2 % |
| angos matmenų laukai | 5 | 0 % |

| Namas | Veiksmų | Elementų (bandytų) | Veiksmų vienam elementui |
|---|---|---|---|
| 01-split-level | 172 | 66 | 2.6 |
| 02-L-istriza | 119 | 32 | 3.7 |
| 03-mansarda-stoglangiai | 155 | 47 | 3.3 |
| 04-antra-sviesa | 125 | 43 | 2.9 |
| 05-ketursl-priestatas | 137 | 42 | 3.3 |
| 06-plokscias-konsoles | 154 | 48 | 3.2 |
| 07-sublokuotas | 113 | 36 | 3.1 |
| 08-slaitas-cokolis | 136 | 42 | 3.2 |
| 09-medinis-verandos | 174 | 37 | 4.7 |
| 10-dvibutis | 206 | 72 | 2.9 |
| 11-T-erkeris-balkonas | 161 | 42 | 3.8 |
| 12-U-atriumas | 133 | 40 | 3.3 |
| 13-bokstelis-apvali | 153 | 33 | 4.6 |
| 14-mansardinis-rusio-garazas | 157 | 46 | 3.4 |
| 15-barnhouse-antresole | 118 | 28 | 4.2 |
| 16-miesto-3a | 135 | 40 | 3.4 |
| 17-Z-vienslaiciai | 123 | 36 | 3.4 |
| 18-A-formos | 95 | 23 | 4.1 |
| 19-ziemos-sodas-astuonkampis | 133 | 35 | 3.8 |
| 20-murinis-priestatai | 182 | 55 | 3.3 |
