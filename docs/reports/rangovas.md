# Statybininko režimas V2: kainoraštis ir variantai (sritis 23)

Rangovas skaičiuoja sąmatą savo kainomis ir užsakovui pateikia kelis to paties namo variantus viename komerciniame pasiūlyme. Abi funkcijos veikia statybininko režime (Sąmata → „Statybininkui“). Kodas – `app/js/pro.js`, PDF puslapis kviečiamas iš `export.js`.

## a) Savo kainoraščio importas (CSV, XLSX)

**Kelias:** Sąmata → „Importuoti kainoraštį“ (arba „Mano įkainiai“ → „Importuoti kainoraštį…“).

- **Failai:** `.csv` / `.txt` (skirtukas `;`, `,` arba tab nustatomas automatiškai; kabutės; UTF-8 su BOM arba Windows-1257) ir `.xlsx`. XLSX skaitomas be bibliotekų: ZIP (STORE ir DEFLATE per `DecompressionStream`), `sharedStrings`, pirmasis lapas pagal `workbook.xml`. Senas `.xls` – aiškus pranešimas „išsaugokite kaip .xlsx arba .csv“.
- **Stulpeliai:** kodas (ID) **arba** pavadinimas, mato vienetas, medžiagos € ir darbas € vienetui. Antraštė atpažįstama lietuviškai ir angliškai („Kodas“, „Pavadinimas“, „Mato vnt.“, „Medžiagų kaina“, „Darbo kaina“, „Material“, „Labour“…), net jei virš jos yra pavadinimo eilutė. Be antraštės stulpeliai spėjami pagal turinį (kodai `XXX-00`, mato vienetai, skaičiai).
- **Skaičiai:** „1 234,50 €“, „1.234,50“, „1234.5“.
- **Peržiūra prieš importą:**
  - kiekvieno lauko stulpelį galima pakeisti (išskleidžiamieji sąrašai);
  - jungiklis „Pirma eilutė – antraštė“;
  - lentelėje matyti failo eilutė, rasta katalogo pozicija, kaina „buvo → nauja“ ir būsena;
  - eilutes galima pažymėti arba atžymėti.
- **Būsenos:**

  | Būsena | Kada | Ar pažymėta iš anksto |
  |---|---|---|
  | **Tinka** | rasta pagal kodą, tikslų arba vienareikšmiškai panašų pavadinimą | taip |
  | **Kitas mato vnt.** | pvz., kataloge m², faile m | ne; galima pažymėti ranka |
  | **Nerasta kataloge** | pozicija nesuderinta | negalima pažymėti |
  | **Nėra kainų** | eilutėje nėra kainų | negalima pažymėti |

- **Įrašymas:**
  - įkainiai sujungiami su esamais savais įkainiais;
  - jei faile yra tik medžiagos arba tik darbas, kita dalis lieka iš katalogo;
  - saugoma statybininko nustatymuose (`nk-pro` naršyklėje arba paskyros dokumente `pro`) kartu su įrašu `priceList {file, at, n}`;
  - sąmatoje rodoma eilutė „Kainoraštis: failas · N poz. · data“.
- **Taikymas:**
  - savi įkainiai perrašo katalogo kainas visose sąmatose, XLSX ir PDF, kol įjungtas statybininko režimas;
  - sąmatos eilutės žymimos `src: 'own'`;
  - „Išvalyti visus“ grąžina katalogo kainas.
- **Šablonas:** „Atsisiųsti šabloną (CSV)“ – visos šio projekto sąmatos pozicijos su dabartinėmis kainomis. Rangovas jį užpildo ir importuoja atgal.

![Importo peržiūra](rangovas-importas.png)

## b) Projekto variantai ir palyginimas pasiūlyme

**Kelias:** Sąmata → „Variantai“.

- **Išsaugojimas:** „Išsaugoti dabartinį kaip variantą“ išsaugo visą projekto būseną (be užsakovo duomenų ir kitų variantų) su pavadinimu. Galima išsaugoti iki 3 variantų. Tada pakeiskite sienas, stogą, šildymą ar langus ir išsaugokite kitą.
- **Lentelė skydelyje:**
  - dabartinis projektas ir variantai: kaina užsakovui, skirtumas nuo dabartinio, energinė klasė, naudingasis plotas;
  - kiekvieno varianto paketas: sienos, stogas ir danga, šildymas su rekuperacija ir saulės elektrine.
- **Atkurti:**
  - varianto būsena tampa dabartiniu projektu;
  - užsakovas, pavadinimas ir variantų sąrašas išlieka;
  - grąžinama mygtuku „Atšaukti“, nes tai vienas istorijos žingsnis.
- **Kainų skaičiavimas:** palyginimo kainos ir klasės kiekvieną kartą perskaičiuojamos iš varianto būsenos dabartiniais įkainiais ir antkainiu. Pasikeitus kainoraščiui, palyginimas visada teisingas.
- **PDF:** komercinis pasiūlymas (PDF → „Pilnas paketas“, kainos užsakovui) iškart po pasiūlymo puslapio gauna puslapį **„Variantų palyginimas“** su stulpeliais:
  - variantas;
  - sienos;
  - stogas;
  - šildymas ir vėdinimas;
  - langai;
  - plotas;
  - klasė;
  - kaina su skirtumu nuo pasiūlyme aprašyto projekto.

  Vidinėje kalkuliacijoje tas pats puslapis rodo savikainą. Puslapis įtraukiamas į turinį.

![Variantų palyginimas PDF pasiūlyme](rangovas-variantai.png)

Pavyzdys (seimos-100, 10 % antkainis, testo kainoraštis):

| Variantas | Sienos | Šildymas | Klasė | Kaina užsakovui |
|---|---|---|---|---|
| Dabartinis | Akytasis betonas | Oras–vanduo, be rekuperacijos | A | 216 634 € |
| A | Keraminiai blokeliai | Oras–vanduo, rekuperacija | A++ | 210 814 € (−5 820) |
| B | Medinis karkasas | Granulių katilas, rekuperacija | A++ | 222 782 € (+6 148) |
| C | Akytasis betonas | Oras–vanduo, be rekuperacijos | A | 216 634 € (kaip dabartinis) |

## c) Testai

`node tests/rangovas.js [šablonas]` (įtrauktas į `check.sh`) – 24 patikros:

**CSV**
- antraštė su „Medžiagos kaina, €“ ir „Darbo kaina, €“ atpažįstama;
- skaitomi kabliataškis, kablelis, kabutės ir BOM;
- eilutė suderinama pagal kodą ir pagal pavadinimą be kodo;
- nežinoma eilutė → „Nerasta“, kitas mato vnt. → „Kitas mato vnt.“;
- „1 234,50“ → 1234,5;
- sąmatos eilutė pasikeičia ir pažymima kaip savas įkainis.

**XLSX**
- tikras DEFLATE failas: lapas `sheet3.xml` per `workbook.xml.rels`, pavadinimo eilutė virš antraštės;
- įkeliamas per failo pasirinkimą peržiūros lange;
- stulpelio susiejimą galima nuimti ir grąžinti;
- „Importuoti“ pritaiko kainas ir išsaugo `priceList` Pro nustatymuose (localStorage);
- sąmatos skydelyje rodomas kainoraščio įrašas.

**Variantai**
- išsaugomi 3, ketvirtas atmetamas;
- kainos skiriasi;
- B paketas aprašytas teisingai;
- kiekvienas variantas turi klasę ir plotą;
- variantas be rekuperacijos negauna A++;
- skydelyje rodomos 3 eilutės;
- „Atkurti“ ir „Atšaukti“ veikia.

**PDF**
- komerciniame pasiūlyme yra palyginimo puslapis su 4 eilutėmis;
- `pdftotext` tekste yra „Variantų palyginimas“, variantų pavadinimai, klasės ir plotai.

**Kita:** konsolėje nėra klaidų. Testas po savęs išvalo savus įkainius.

## Ribos

- Importuojamos tik katalogo pozicijos. Rangovo pozicijos, kurių kataloge nėra, sąmatos neprapildo, nes sąmata kiekius skaičiuoja tik katalogo pozicijoms.
- Pavadinimų derinimas tikslus arba pagal vienareikšmišką dalinį sutapimą, ne „protingas“ (sinonimų, vertimų ir pan. neatpažįsta). Kodas (ID) visada patikimiausias.
- Trumpas PDF „Pristatymas klientui“ (`pdf-client.js`) variantų puslapio neturi, jis yra tik pilname komerciniame pasiūlyme.
