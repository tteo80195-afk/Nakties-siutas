# Interjero stiliaus paketai (STY-01…06)

Testas: `node tests/stiliaus-paketai.js` – visos patikros OK.

Failai:
- `data/styles/*.json` (8 paketai ir `index.json`);
- `tools/styles-gen.js` → `app/js/style-data.js`;
- `app/js/style-packs.js`;
- `tools/style-previews.js` → `data/styles/previews/`.

## STY-01. Duomenys – tik katalogo ID

- 8 failai: skandinaviskas, industrinis, modernus-klasikinis, modernus-minimalistinis, kaimo, japandi, siuolaikinis-tamsus, vidurzemio.
- Juose 85 nuorodos į 48 skirtingus `KAT-…` ID. Visi yra kataloge (`app/js/kat-data.js`, rev 9).
- Kitų reikšmių nėra, tik kiekiai (`qty`). Kainų, spalvų ir pavadinimų failuose nėra.
- Paletė irgi saugoma kaip katalogo ID: HEX imamas iš katalogo eilutės. Visos 48 dokumento paletės spalvos tiksliai sutampa su katalogo HEX.
- Programa veikia ir be serverio, todėl JSON įterpiamas į `app/js/style-data.js` (`node tools/styles-gen.js`). Testas tikrina, kad kopija sutampa (`--check`).
- Kaina imama tik iš katalogo (`N.KAT.byId[id].price`). Testas: sofa KAT-SVE-004 kataloge +100 T → paketo svetainė 4 054 → 4 154 T. Failas nekeičiamas.

## STY-02. Kilmė: numatyta, autopilotas, žmogus

- `N.Prov` (`p.prov`) įsimena sistemines reikšmes, kurias nustatė šablonas, naujas projektas ar senas failas, autopilotas (`auto`, virtuvės generatorius) arba ankstesnis paketas.
- Reikšmė, kuri nuo įrašo skiriasi, laikoma žmogaus. Žmogaus padėti daiktai – taip pat.
- Įrašai atnaujinami per `N.App.commit` (kablys), todėl `app.js` keisti nereikėjo.
- Testas:
  - žmogus pakeitė sofos spalvą (#2f4a3d) ir vaikų kambario grindis (kamštis); po „Skandinaviško“ abi lieka, kitkas pasikeičia;
  - prieš taikant išsaugoma versija „Prieš stiliaus paketą „Skandinaviškas““;
  - vienas Ctrl+Z grąžina visus laukus;
  - su „Perrašyti ir mano pasirinkimus“ pasikeičia ir sofa, ir grindys.

## STY-03. Kortelė

Kortelėje yra:
- 6 spalvų juosta;
- programos renderio miniatiūra (320 × 180);
- viso namo kainos pokytis: tas pats `N.estimate` skirtumas, skaičiuojamas fone po vieną paketą, kad skydelis nestrigtų;
- 4 etaloninių patalpų kainos;
- ženkliukas „preliminari kaina“, jei dalis kainų dar „prielaida – tikslinama“ (16–21 iš 35–44 elementų).

Testas: kortelėje −2 275 T, sąmatos skirtumas po pritaikymo −2 275 T (±1).

Etaloninės patalpos skaičiuojamos pagal dokumento taisykles:
- 25 m² / 48 m², 14 m² / 36 m², 3,6 m virtuvė, 6 m² vonia;
- dažai 0,2 l/m², grindų atsarga +8 %, plytelių +10 %;
- darbai: SAP-02, GRI-05, GRI-07, virtuvės montavimas 12 %, akcentinė siena 20 €/m².

32 kainų palyginimas su dokumento lentele:

| Paketas | Svetainė | Miegamasis | Virtuvė | Vonia |
|---|---|---|---|---|
| Skandinaviškas | 4 054 / 4 054 | 2 473 / 2 473 | 1 369 / 1 369 | 1 960 / 1 960 |
| Industrinis | 5 545 / 5 474 | 2 649 / 2 620 | 1 888 / 1 888 | 1 960 / 1 960 |
| Modernus klasikinis | 6 368 / 6 407 | 3 553 / 3 553 | 3 786 / 3 787 | 2 303 / 2 303 |
| Modernus minimalistinis | 4 687 / 4 651 | 3 253 / 3 230 | 2 904 / 2 904 | 2 790 / 2 814 |
| Kaimo / sodybos | 4 294 / 4 294 | 2 513 / 2 513 | 2 364 / 2 364 | 2 123 / 2 123 |
| Japandi | 4 987 / 4 987 | 3 085 / 3 085 | 2 859 / 2 859 | 2 033 / 2 033 |
| Šiuolaikinis tamsus | 4 635 / 4 671 | 2 936 / 2 936 | 3 473 / 3 473 | 2 823 / 2 823 |
| Viduržemio | 4 705 / 4 624 | 2 872 / 2 872 | 1 320 / 1 320 | 2 356 / 2 356 |

(programa / dokumentas, T su PVM)

24 iš 32 sutampa ±1 T. Didžiausias nuokrypis – 1,8 % (Viduržemio svetainė). Tikslios dokumento prielaidos šiai patalpai neatkuriamos.

Dokumentas nenurodo moldingų darbo kainos. Iš lentelės išvesta 8 €/m.

Miegamojo grindys: plytelių stiliuose (industrinis, minimalistinis, Viduržemio) dokumento darbų suma rodo, kad miegamajame klojamos lentos (9 €/m²), bet konkrečios grindys nenurodytos. Parinkta po elementą, kurio kaina artimiausia lentelei: KAT-GRD-010, KAT-GRD-021 ir KAT-GRD-020 (laukas `floorNight`). Juos turėtų patvirtinti savininkas.

![Kortelės](stiliaus-paketai-korteles.png)

## STY-04. Spalvų patikra

- Naudojama CIEDE2000 (Sharma, Wu, Dalal 2005). Neutralia spalva laikoma, kai C\*ab < 10.
- Daikto skydelyje rodomas „Nesiderina su stiliumi“ ir 3 alternatyvų mygtukai:
  1. paketo to paties tipo elementas;
  2. šio elemento spalva, kuri dera;
  3. paletės spalva.
- Dedant nederantį daiktą rodomas pranešimas.
- Testas:
  - smėlio sofa (KAT-SVE-006) – ΔE 5,3, be įspėjimo;
  - ryškiai raudona – ΔE 34,7, įspėjimas ir 3 alternatyvos (KAT-SVE-004 šviesiai pilka; smėlio; tamsiai pilka);
  - grafito toršeras – neutralus;
  - paspaudus alternatyvą, įspėjimas dingsta.

## STY-05. Kambariai be paketo baldų

- Visos patalpos, išskyrus garažą ir pirtį, gauna paketo grindis (sausos / miegamojo / šlapios ir techninės – vonios plytelės), sienas, grindjuostes, duris (tipas, katalogo spalvos variantas, rankena) ir šviestuvus.
- Vaikų kambariams, prieškambariui ir kabinetui šviestuvas imamas iš miegamojo ar vonios sąrašo.
- Testas:
  - „Šeimos namas“: 8 patalpos, 8 durys – visos iš paketo, numatytosios baltos nėra;
  - „Su kabinetu ir garažu“ + Japandi: 18 patalpų.
- Baldai keičiami katalogo elementu tik kai sutampa 3D modelis ir naujas nėra didesnis (iki 15 cm mažesnis, nugarėlė lieka prie sienos). Kitaip perimama tik paketo spalva.
- 29 šablonai × 8 paketai = 232 pritaikymai: klaidų 0, naujų baldų pastabų 0.

## STY-06. Peržiūros

`node tools/style-previews.js` sugeneruoja peržiūras:
- projektas „Namas pagal norus – L formos vieno aukšto“ (`N.Gen`, L forma), apstatytas autopilotu;
- kiekvienas paketas pritaikomas su „Perrašyti“;
- kadras – 3D vaikščiojimo kamera svetainės kampe (`v3.snapshot`).

Rezultatas – 8 failai `data/styles/previews/<id>.jpg` (1280 × 720) ir `<id>-mini.jpg` kortelei. Iš interneto nieko nenaudota.

![Peržiūros](stiliaus-paketai-perziuros.jpg)

## Atviri klausimai

- Virtuvės sienelė ir moldingai įskaičiuoti tik etaloninėse kainose. Programa neturi virtuvės sienelės ir moldingų lauko, todėl viso namo pokytyje jų nėra.
- Senieji 15 greitųjų stilių (`N.STYLES`, keičia ir išorę) palikti po paketais. Ar juos sujungti ar pašalinti – sprendžia savininkas.
