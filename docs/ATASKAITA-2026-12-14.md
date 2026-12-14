# Ataskaita savininkui – 2026-12-14 (dienos etapas „V2 pamatai“, 09:20–15:30 UTC)

**Galutinė versija:** artefaktas **1797260052-b004** (2026-12-14 14:54 UTC, kodas – commit 8e1f8c4), https://claude.ai/artifact/9ZE2sMGC8ztxGBnSUjhrKM
**Šaka:** `naktis-cedreo` (paskutinis commit b63e492: po skelbimo keitėsi tik testai ir dokumentai, programos failai – tie patys). `main` ir `katalogas-grafika` nepaliesti.

## 1. Rezultatas trumpai

- **3 zonų vertinimas** (kainų pokalbis, „KONKURENTAI – 3 zonos × 10 kriterijų“): **mes 197**, Cedreo 147, Homestyler 142, HomeByMe 113 (ryte: 189 / 147 / 142 / 113).
  Vidus buvo vienintelė pralaimima zona (56 prieš Homestyler 64) – šiandien jai skirta daugiausia darbo.
- **Architektūra:** visi 9 ARCHITEKTURA-v2 migracijos etapai (E0–E9) ir moduliai A (interjeras), B (aplinka), C (fasadai) – padaryti ir priimti pagal kriterijus.
- **Tikslumas:** 6 rankiniai etalonai – 483 patikros sutampa, 0 nukrypimų; invariantai – 0 pažeidimų.
- **Sąmatos suma nuo ryto (E0) 29 šablonuose: +6,67 %**, išskaidyta pagal priežastis (`docs/golden-changes.md`, `docs/TIKSLUMAS.md`): daugiausia – grafiko priedai įtraukti į sąmatą ir g/b lubų perdanga po šlaitiniu stogu (Jūsų sprendimas T77); kiekių tikslumo pataisos sumą mažina.

## 2. Kas padaryta

### Struktūrinės klaidos ir radiniai (T-numeriai)
| Radinys | Kas padaryta | Testas |
|---|---|---|
| T32 | Statybinis plotas vienas visur (planas, sąmata, normos, CSV, XLSX, PDF) | `t32-plotai` 8/8 |
| T33 | Viena kaina visur; dokumentuose ir sąmatoje €, tereriai – tik žaidimo piniginė | `t33-viena-kaina` 63/63, `viena-kaina` 5/5 |
| T34 | Perdangų tarpatramių patikra ir pasiūlymai (sijos, kolonos); šablonų pertvaros nekeistos | `t34-tarpatramis` 22/22 |
| T37 | Katalogo sąžiningumas: tikri / variantai / parametriniai skaičiuojami atskirai | `t37-katalogas` |
| T38–T41 | Baldų eilutė, pertvara už namo ribų, generatorius be tuščio projekto, mėnesiai su vienu skaitmeniu po kablelio | `t38-40` 16/16 |
| T42–T76 | Kainų pokalbio sąrašas: 36 patvirtinti radiniai ištaisyti (Tikslumas + pagrindiniai agentai) ir ~60 naujų tikslumo radinių (TK-1xx…7xx) | etalonai 483/483, invariantai |
| T77 | Viršutinio aukšto lubos – g/b plokštė pagal nutylėjimą (ir po dvišlaičiu stogu); medinės lubos – pasirenkamas variantas su kainos pokyčiu | `v2-perdangos` 30/30 |
| T78 | Šeimų virtuvės (METOD/ENHET/VENTO/užsakoma) kuria plautuvės, indaplovės ir kaitlentės taškus – vandentiekis ir nuotekos nebedingsta | `t78-virtuves-taskai` 10/10 |

Taip pat: architekto peržiūros radiniai A1–A3, B1–B13, B17, C1–C6 – uždaryti (lentelė „B/C peržiūros būsena“ `docs/CEDREO.md`).

### Pamatai (ARCHITEKTURA-v2)
- **E0** saugos tinklas: auksiniai vaizdai 29 šablonams, kiekvienas sąmatos pokytis – įrašas `docs/golden-changes.md`, check.sh krenta be įrašo.
- **E1–E2** viena kaina ir vienas plotas; trūkstama kaina – matoma eilutė „Trūksta kainos“, niekada tyliai nedingsta.
- **E3** schema v2, stabilūs sienų raktai, migracija su atgaliniu keliu; **E4** visa sąmata iš vienos kiekių ištraukos (žiniaraštis, užsakymai, rangovai – iš jos pat).
- **E5** perdangos, sijos ir kolonos (įrankiai, tempimas, padai, konstrukcijų schema); **E6** produktų šeimos ir taisyklės; **E7** medžiagos (544 įrašai, PBR, tikras mastelis);
  **E8** aplinka; **E9** keli stogai.

### Vidus (interjeras)
METOD/PAX/ENHET/VENTO ir užsakomos virtuvės šeimos su variantais; KIVIK/VIMLE sofų konfigūratorius; kampinė PAX ir PAX vidaus komplektacija; virtuvės planuoklio
taisyklės (darbo trikampis plane, praėjimai, technika prie taškų); sukama 3D peržiūra; šeimų virtuvių išklotinė brėžiniuose; +80 tikrų produktų ir apdailų (131 tikras
produktas), katalogo paieška ir filtrai; medžiagų parinkiklis, lapas „Apdaila“, „Taikyti visiems“, dažų spalvos, akcentinė siena.

### Aplinka
Lapas „Aplinka“ (38 eil.) ir „Augalų augimas“ (31 rūšis); augimo slankiklis 0–20 m. ir metų laikai; augalų filtrai (GRK-26); aplinkos pirkinių sąrašas (GRK-27, CSV/XLSX/PDF);
sodo objektų braižymas ir redagavimas; vandens nuotėkis ir lietaus talpa.

### Išorė
Fasado zonos (akcentai, cokolis, klinkeris), palangės, latakai ir lietvamzdžiai, dangų nuolydžio ribos, fasadų taisyklės, fasadų zonų lapas, išorės konfigūratorius
(15 stilių × variantai su kainos pokyčiu).

### Sąsaja
Zonų navigacija Planas · Vidus · Išorė · Aplinka · Sąmata · Statyba · Dokumentai; bendros žymos („Trūksta kainos“, „prielaida – tikslinama“, „Nepatikrinta“,
„parduotuvė“); zonų skaitikliai su filtru; tuščių zonų būsenos. Normų 3 būsenos (atitinka / neatitinka / nepatikrinta) ir evakuacinio lango patikra.

## 3. Kainų pakeitimai (kainų pokalbis, LT rinka) – parametrai su „≈“

| Kas | Buvo | Dabar | Kur keisti |
|---|---|---|---|
| APL-ZEM-01 grunto kasimas ir išvežimas | 24 €/m³ | ≈ 16,5 €/m³ | `app/js/prices.js` |
| PER-03 medinės lubos (T77, pasirenkama) | 33 €/m² | ≈ 42 €/m² | `app/js/prices.js` |
| Laikinas šildymas (GRF-SIL) | visos šaltos dienos | tik šildymo sezono mėnesiais (spal.–bal.), 0,3 €/m²·d | `data/schedule/lt-vienbutis.json` → `temporaryHeating.heatMonths` |
| Medžiagų brangimas (GRF-BRA) | 0,3 %/mėn. nuo pradžios iki etapo | medžiagos × ≈ 3,5 %/m. × pusė trukmės | tas pats failas → `priceDrift.annualPct` (2–5 %) |
| HST rėmo daugiklis | ×2,46 (aliuminis ribojamas ≤ ×1,6) | nekeista – pokalbis patvirtino | – |

Poveikis: 29 šablonai −0,17…−0,60 %. Pavyzdžiai: seimos-100 – šildymas 889 €, brangimas 2 048 €; mansarda-130 – 5 107 € ir 3 068 €; vila-220 – 12 072 € ir 6 693 €.
Anksčiau dieną: grafiko priedai tapo atskiromis sąmatos eilutėmis, sąmata nebepriklauso nuo atidarymo dienos (pradžia – projekto data).

## 4. Testai

- **Galutinė pilna patikra** (`tests/check.sh`, 106 testai, trys lygiagrečios dalys, kodas = paskelbta versija): 105 žali; vienas – `v2-schema` – buvo nestabilus teste
  (atidėtas automatinis išsaugojimas lenktyniavo su `localStorage.clear()`), ištaisytas ir 3 kartus iš eilės 41/41. Programos kodas dėl to nekeistas.
- Auksiniai vaizdai 29/29; rankiniai etalonai 483/483; invariantai 0 pažeidimų; sintaksė be klaidų; `view3d.js` = `parts3d`.
- Svarbiausi nauji šiandien: `kainu-prielaidos` 9/9, `t78-virtuves-taskai` 10/10, `modulis-a` 32/32, `modulis-c` ir `modulis-c2` 13/13, `b-sodo-redagavimas` 14/14,
  `katalogas-paieska` 14/14, `ui-zonos` 27/27, `normu-busenos` 31/31, `v2-bom` 5/5, `v2-perdangos` 30/30, `scenarijai-08-10` (SCN-08 19/19, SCN-10 50 atšaukimų be klaidų).

## 5. Kas liko

- **Interjero katalogo dydis:** 131 tikras produktas; Homestyler / HomeByMe lygiui (7+) reikia tūkstančių su šaltiniais – tai duomenų darbas (importas paruoštas).
- **Kainų lape trūksta eilučių:** PAX stalčiai ir slankiojančios durys, ENHET dalys, sniego užtvarai (STD-25), medinės lubos (PER-03), HST rėmai, APL-ZEM-01.
- **Konstrukcijos:** apkrovų kelias ir laikančių sienų storis iš apkrovos; ribų lentelės – konstruktoriui. **Energija:** A++ ribos ir TK-501…503 – energetikos auditoriui
  (sąrašas `docs/TIKSLUMAS.md`, „Laukia eksperto“).
- **Pilna patikra** su daug lygiagrečių agentų trunka > 40 min. ir stringa dėl atminties – reikia skaidyti į lengvesnes dalis.
- **Smulkmenos:** ištrynus plautuvę virtuvėje be vonios santechnikos taškų skaičius nekinta (planuoklio numatytieji taškai); 3D produkto peržiūra – be nuotraukų.

## 6. Sprendimai savininkui

1. **GRK-06 rezervas** – dabar rodomas atskirai, į sumą neįeina. Įtraukti kaip priedų eilutę?
2. **Laikinas šildymas dideliuose namuose** (vila-220 ~12 000 €, ilgas žiemos džiūvimas) – palikti pagal grafiką ar įvesti viršutinę ribą?
3. **D3 – augalinis gruntas po namu šlaite** dabar skaičiuojamas dvigubai (tik šlaito projektuose): A −218 € (etalone) arba B −419…−629 € (sluoksnis 0,2–0,3 m); rekomenduojama B, 0,25 m.
4. **Stogo dangų mažiausi nuolydžiai:** mūsų šaltiniai STD-01 16°, STD-03 8°, STD-04 10°; architekto lentelė 22°, 5°, 14° – kuris teisingas?
5. **Lauko dangų kainos:** lapas „Aplinka“ (pvz. trinkelės 27 €/m²) ir architekto dokumentas (65 €/m²) skiriasi iki 2,4 karto – patikrinti lapą.
6. **„Dokumentai“** – nauja skiltis šalia „Statybos“; palikti abi ar sujungti?
7. **Augalų rūšys** (31, su parduotuvės šaltiniu) – skaičiuoti tikrais produktais?
8. **Normų patikra:** insoliacija lieka „Nepatikrinta“, kol nenurodyta šiaurė (šablonuose jos nėra) – ar nustatyti numatytąją?

Išsamiau – `docs/CEDREO.md` (skiltys „V2 etapo suvestinė“ ir „Ryte savininkui“), `docs/TIKSLUMAS.md`, `docs/golden-changes.md`.
