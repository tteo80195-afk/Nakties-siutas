# KRITIKA – GALUTINĖ (2026-12-24, 00:22–00:50 UTC)

Tikrinta ant `naktis-cedreo` **49d5ae32** (P suliejimas 00:40). Kopijos – 36 projektai iš `docs/aruodas/projektai` (atkurti iki 00:28). Kadrai: `docs/kritika/kadrai/galutine/`. Ant 00:40 versijos pakartoti langų, kraigo, virtuvių, PDF, blokelių, baldų ir kopijų testai bei namų 02, 11, 14, 18 kadrai; kita – iš 00:15 versijos ar anksčiau vakare.

**Kas patikrino:** ✔ – mano testas arba kadras šį vakarą; „sesija“ – taip rašo atsakinga sesija, pats nežiūrėjau.
**Netikrinau:** `npm test`, Aruodo matuoklio, greičio su tikra vaizdo plokšte.

## Trumpai
- **K1–K28:** pataisyta 22, iš dalies 5, liko 1.
- **S1–S48:** pataisyta 38, iš dalies 6, liko 4.
- Šablonų namai pagerėjo labai: vonios, garažai, virtuvės, sąmata. Silpniausios vietos – **PDF klientui, langų angokraščiai ir sudėtingi Aruodo stogai**.

## Kritinės, kurios liko (svarba iš eilės)

| Nr. | Kas blogai | Kiek | Kaip turi būti | Kam |
|---|---|---|---|---|
| **K29** | **PDF klientui: svetainė su plikais blokeliais**, nors programoje ji nudažyta. `pdf-client.js:54` sustabdo vaizdą per anksti (`v3._hold`) | tikrintame PDF; vidutinis skirtumas nuo programos 52 iš 255 | Fotografuoti tik kai apdaila užkrauta | P |
| **K32** | **Langų angokraščiai pilki ir šiurkštūs**, siena balta (`parts3d/b-build.js:106, 226`) | visuose žiūrėtuose namuose (00:20); šios kodo vietos iki 00:40 nepasikeitė | Angokraštis glaistytas ir dažytas sienos spalva | APDAILA |
| **K14** | **A formos namas (18) – jau atpažįstamas, bet nebaigtas:** stogo kraštas eina skersai 1 a. langų, šonuose du atskiri stogeliai, gale plokščia dėžė. Kadras 08 | namas 18 | Šlaitai nuo cokolio iki kraigo per visą plotį | P + IŠORĖ |
| **K13, K17, S51** | **Namas 14 (mansarda): baltos sienos lenda per stogą, langai stovi ore.** Matosi iškart atidarius. Kadras 02 | namas 14; dar 3 jo 1 a. angas 40 % dengia stogas | Siena baigiasi po šlaitu, langas – stoglangyje | P + IŠORĖ |
| **K16, S29** | **Lietvamzdis per langus Aruodo name 11** – kerta 1 a. ir 2 a. langą. Šablonuose sutvarkyta (132 → 3). Kadras 01 | namas 11 ir 3 šablonai | Vamzdis ≥ 15 cm nuo angos | IŠORĖ |
| **K30** | **Namas 02: stogas skersai, frontonas atviras**, matosi vidus. Tas pats kraigo ženklas ir name 30. Kadras 03 | 2 iš 25 tikrintų namų | Kraigas pagal nurodytą kryptį, frontonas uždarytas | IŠORĖ |
| **K12, S31** | **Kopijose uždengtos angos.** Visai nematomi 09 ir 34 namų palėpės langai ir dvejos namo 36 durys; name 22 vieno lango 3D nėra | 29 angos iš 490, 12 iš 36 namų | Kiekvienas nupieštas langas matomas iš abiejų pusių | P + IŠORĖ |

## K1–K28

| Nr. | Tema | Būsena | Patikra |
|---|---|---|---|
| K1 | Teraco „lauko akmenys“ | **pataisyta** | ✔ kadras; trupiniai dar stambūs ir kontrastingi |
| K2 | „Metro“ plytelės | **pataisyta** | ✔ kadras |
| K3 | Pliko betono juosta rūsyje | **pataisyta** | ✔ testas 8/8 |
| K4 | Garažo blokeliai, vartai | **pataisyta** | ✔ testas 8/8 |
| K5 | Klaidingai žalias vartų testas | **pataisyta** | sesija (38ba3d8e) |
| K6 | Mansardos blokeliai | **pataisyta** | ✔ testas |
| K7 | Tamsios juostos ant sienų | **pataisyta** | ✔ kadrai |
| K8 | Mansardos dušas be plytelių | **pataisyta** | ✔ kadras (1 mansarda) |
| K9 | Spintelės prieš langą | **pataisyta** | ✔ pataisa buvo sukėlusi K28, jis irgi sutvarkytas |
| K10 | Dingstantis šilumos siurblys, grilis | **pataisyta** | sesija |
| K11 | Kampinės lentos per stogą | **pataisyta** | ✔ IŠORĖS testas 9/9 |
| K12 | Dingę frontono langai | **iš dalies** | ✔ frontonai taisyti; kopijose dar 29 blogos angos iš 490 |
| K13 | Langas už stogo | **iš dalies** | ✔ liko 14, 15, 20 |
| K14 | A formos namas | **iš dalies** | ✔ kadras 08: forma jau A |
| K15 | Svetima apdaila pastogėje | **pataisyta** | ✔ 0 iš 122 kambarių |
| K16 | Lietvamzdžiai per langus | **iš dalies** | ✔ šablonuose 132 → 3; name 11 liko |
| K17 | Mansardos stogas ant 1 a. langų | **liko** | ✔ namas 14: 40 % lango |
| K18 | Žolė garaže | **pataisyta** | ✔ testas 2/2 |
| K19 | Balkonas ore | **pataisyta** | ✔ kadras |
| K20 | Neprašytas 3 aukštas (01) | **pataisyta** | ✔ kadras 04 |
| K21 | Užtinkuotas vartų viršus (01) | **pataisyta** | ✔ testas ir kadras |
| K22 | Dviejų aukštų vitrina | **pataisyta** | ✔ kadras |
| K23 | Žolė ant rūsio langų (08) | **pataisyta** | ✔ kadras; vakarų pusėje takai guli atskirais gabalais (kadras 05) |
| K24 | Įvažiavimas nesiekia garažo | **pataisyta** | ✔ testas 3/3, tarpas 20 cm |
| K25 | Virtuvės priešsienis | **pataisyta** | ✔ 3D ir sąmatoje |
| K26 | Raudonos klaidos kopijose | **iš dalies** | ✔ 82 → 38 klaidos, 14 iš 36 namų; „nėra durų“ nebeliko, didžioji dalis likusių teisingos (195 cm lubos, statūs laiptai) |
| K27 | Balkono aukštis `it.y` | **pataisyta** | ✔ testas |
| K28 | Virtuvė be kaitlentės | **pataisyta** | ✔ 87 → 0 iš 141 virtuvės |

## S1–S48

| Nr. | Tema | Būsena | Patikra |
|---|---|---|---|
| S1 | Rozetės ir jungikliai | **pataisyta** | ✔ kadrai (žr. S45) |
| S2 | Saulės elektrinė, stovai, difuzoriai | **iš dalies** | ✔ vėdinimo difuzorių dar nėra |
| S3 | Garažo lubos ir grindys sąmatoje | **pataisyta** | ✔ eilutės yra |
| S4 | Angokraščiai, pastoliai, atliekos, valymas | **pataisyta** | ✔ eilutės yra |
| S5 | Tinkas ir gruntas po plytelėmis | **pataisyta** | ✔; 4 rūsio dušuose eilutės neradau |
| S6 | Medinės lubos voniose | **pataisyta** | ✔ kadrai |
| S7 | Balta – ne balta | **iš dalies** | ✔ geriau, bet kai kurie kadrai dar pilki |
| S8 | Tamsūs stačiakampiai prie durų | **liko** | matyta vakaro kadruose; GRAFIKA-V irgi rašo „liko“ |
| S9 | Lietvamzdis sienoje, metrai | **pataisyta** | ✔ kadras ir sąmata |
| S10 | Pieva prieš vartus | **pataisyta** | ✔ |
| S11 | Laiptų angos kraštas | **pataisyta** | P ir APDAILOS sesijos |
| S12 | Priešsienis | **pataisyta** | ✔ (žr. S46) |
| S13 | Plytelių kraštas | **pataisyta** | sesija |
| S14 | Rūkas ant sofos | **pataisyta** | sesija |
| S15 | „Šlaito“ šablonai lygumoje | **pataisyta** | ✔ |
| S16 | Kampinis langas ant vartų | **pataisyta** | sesija (6058f30c) |
| S17 | Pusapvalio erkerio stogelis | **pataisyta** | sesija (5918cf87) |
| S18 | Kambario lubos 360–420 cm | **pataisyta** | sesija (b88452e0) |
| S19 | Išorinės sienos storis | **pataisyta** | sesija (f4cfc320) |
| S20 | Klaidingas patarimas „keisti stoglangiu“ | **liko** | atsakymo sesijų failuose neradau; pats nepertikrinau |
| S21 | Barnhouse mūro juosta | **pataisyta** | ✔ |
| S22 | Stiklinti frontonai | **pataisyta** | sesija (5d6067bc) |
| S23 | Garažas be automobilio | **pataisyta** | ✔ kiekviename bent 1; 5 iš 11 garažų trūksta antro |
| S24 | Darbastalis | **pataisyta** | ✔ kadras (mano testas dar rodo klaidą – jis tikrina tik modelio vardą) |
| S25 | Knygos skalbykloje | **pataisyta** | ✔ kadras |
| S26 | Lauko cokolis garaže | **pataisyta** | ✔ kadras (1 garažas) |
| S27 | Plyšys virš vartų | **pataisyta** | ✔ kadras (1 garažas) |
| S28 | Erkerio stogas ant langų (11) | **pataisyta** | ✔ kadras 01 |
| S29 | Vamzdis per langą (11) | **liko** | ✔ kadras 01 |
| S30 | Dviguba veranda (09) | **pataisyta** | ✔ kadre veranda viena; vamzdis eina per frontoną (kadras 06) |
| S31 | Palėpės langai 80×80 (09) | **liko** | ✔ P sako pataisyta (f54debdb), bet ir naujoje kopijoje abu langai 100 % uždengti |
| S32 | (sujungta su K23) | **pataisyta** | ✔ |
| S33 | Švytintis garas | **pataisyta** | sesija |
| S34 | Dvi trukmės | **pataisyta** | ✔ testas 6/6 |
| S35 | Kainos intervalas | **pataisyta** | ✔ 314 671 € telpa į 314–325 tūkst. €; 00:10 dviem namams ribos netiko per kelis eurus – pratikrinti |
| S36 | Atviros sijos | **pataisyta** | ✔ 3D ir sąmata |
| S37 | Sijų užrašai plane | **pataisyta** | ✔ kadras |
| S38 | Dvi antraštės telefone | **pataisyta** | ✔ kadras |
| S39–S41 | Kopijų klaidų priežastys | **pataisyta** | sesija; likutis – K26 |
| S42 | Nepilni kambariai kopijose | **iš dalies** | ✔ 30 iš 423; dažniausiai nėra šaldytuvo (6), lovos ar šviestuvo. INTERJERAS: dalis tikrai netelpa |
| S43 | Baldai ne prie sienos | **iš dalies** | ✔ 14 iš 1691 (8 lovos, 4 spintos) |
| S44 | Žalias dušo stiklas | **iš dalies** | ✔ šviesiau, bet stikle dar žalia dėmė su langeliais (kadras 07) |
| S45 | Rozetės langų ir durų angose | **iš dalies** | INTERJERAS 3D vaizde nuo langų patraukė; ✔ duomenyse dar 127 taškai 79 namuose – nuo jų priklauso planas ir kiekiai |
| S46 | Priešsienis ne per visą ilgį | **pataisyta** | sesija (ff5fef94) |
| S47 | Priešsienis sąmatoje | **pataisyta** | ✔ |
| S48 | Balta juosta ant vartų (01) | **pataisyta** | ✔ kadras 04 |

Vėliau rasti: **S49** PDF viršelyje pavadinimas užlipa ant skaičių (276 iš 282 šablonų) – liko; **S50** nukirptas PDF turinio tekstas, **S52** vazonas prieš garažo vartus (07), **S53** laiptai be dangos, **S54** tuščias „Įrankiai“ lapas telefone – pataisų nemačiau. **K31** ištrinti kritikos testai – grąžinti.

## 5 dalykai, kuriuos savininkas rytoj pamatys pirmiausia
1. **PDF** (K29, S49) – ant viršelio užlipęs pavadinimas, svetainė su blokeliais. Tas pats „pamiršta išglaistyti“. Kol netaisyta, PDF klientui nerodyti.
2. **Pilkus šiurkščius langų angokraščius** (K32) – matosi iš kiekvieno kambario.
3. **Aruodo namus 14 ir 02** – stogai akivaizdžiai blogi iškart atidarius.
4. **Lietvamzdį per langus name 11** – vienas vamzdis kerta du langus priekyje. Rodymui geriau namai 01, 08 arba 09.
5. **Gerą dalyką:** vonios, garažas su darbastaliu, plytelės virtuvėje, baltos lubos ir sąmata be spragų – skirtumas nuo vakar matomas iškart.

**Jei prieš rodymą liks valanda:** K29 su S49 → K32 → namo 11 vamzdis. Šios vietos aiškios, o matosi iškart.

## Patarimas kitam kartui
1. **Po kiekvienos pataisos – „ar nieko nepradingo“.** K9 pataisa išmetė kaitlentes ir testai liko žali; sutvarkyta tik paskutinę valandą. `kritika-virtuve-pilna` ir `kritika-kopija-apstatyta` dėti į vartus.
2. **Matuoti vaizdą, ne duomenis.** Matuoklis rodo ~95 %, bet namas 14 – su sienomis per stogą. Namas „atkurtas“ tik kai angos matomos, stogas uždarytas ir raudonų klaidų nėra.
3. **„Pataisyta“ rašyti tik patikrinus tą patį namą.** S31 ir S29 pažymėti kaip baigti, o tame pačiame name klaida tebėra.
4. **PDF, telefonas ir „Pirmu asmeniu“ – kiekviename rate**, ne gale: PDF klaidos rastos tik 00:10.
5. **Svetimų testų netrinti.** Trukdo – rašyti savininkui.
6. **Paskutinės 2 valandos – tik taisymas**, be naujų funkcijų; pabaigoje vienas žmogus pereina 5 namus nuo pradžios iki PDF.
