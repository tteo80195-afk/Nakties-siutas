# STATYBININKAS (e1228) – būsena

Šaka `darbas/e1228-statybininkas`. Žyma „neperžiūrėta specialisto – tik pagalbinė priemonė“ lieka.

**Padaryta** (1) 36617945 inžinerijos lapai: 5 planai aukštui + 4 schemos, PDF mastelis 29 šablonai, 331 lapas, nuokrypis 0,000 mm (`statyb-lapai` 1001/1001).
(2) normos: formulė, įstatyti dydžiai, riba, punktas lange, PDF, CSV; `statyb-normu-skaiciavimai` 4374/4374. Rasta ir rodoma „iš dalies“: miegamųjų langai 1:8, o STR 2.02.09 iki 2026-12-31 prašo 1:6. Signalizatorius kiekviename miegamajame (+31…186 €, golden įrašyta).
(3) vienas skaičius lange, sąmatoje, PDF, CSV: `statyb-vienas-skaicius` 1244/1244, 29 šablonai, skirtumas 0; U – 4aa4a425.
(5) etapų kortelės (skirtukas „Brigadai“, PDF, CSV): darbai, įrankiai, žmonės, valandos, patikros prieš uždengiant.

**Daroma** (4) trys namai nepriklausomai; (6) mazgai iš tikrų sluoksnių.

**Nepatikrinta** – grunto λ = 2,0 ir grindų temperatūros pataisa 0,6 (prielaidos); įrankių sąrašas – įprasta praktika, ne norma; normų punktai skaityti teisės aktų veidrodyje, ne e-tar.lt.

**Prašymai**
- → KAINOS: PAM-06 (`prices-sheet.js`, `quantities.js`) – „XPS 15 cm“, o rūsio sienai U ≤ 0,12 reikia 24 cm (su 15 cm U = 0,173). `simui.js:38` – vien parodžius kainas įrašoma šiandienos pradžia, trukmė `seimos-100` pasikeičia 285 → 275 d.
- → KOKYBĖ: `tikslumas-energija`, `energija-patikra`, `energija-rankinis` turi įrašytą lentelinę grindų U 0,105; iš sluoksnių ir B′ – 0,0916–0,1158. `kokybe-statybininkas` S1 grindų ir pamatų ieško `D.struct` (radiniai) – jie yra `N.Statyb.constructions(p).floor / found`. Ribų nekeičiau, testų neliečiau.
- → KOKYBĖ: `leidimo-zip` tikisi 8 failų, o pakete jų 11 (dabar 13); `dxf-audit` reikia python `ezdxf`. `regresija-t3` ELE-06 krinta ir bazėje.
- → APDAILA: MAT-CEIL-GK spalva `#fffffe` ≠ N.MAT `#fbfbf9` (`test:core` krito ir bazėje 9e3ba13e).
