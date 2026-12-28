# Kryžminė patikra: bokštai ir daugiabučiai (HANGARAI, 2026-12-28 16:20 UTC)

Versija: `origin/pramone/kurimas` 7cadae76. Visi 14 šablonų: planas, pjūvis, vidus, telefonas 390 px, PDF. Žiūrėta akimis, skaičiai patikrinti modelyje. Svetimo kodo nekeičiau.

## Klaidos, svarbiausios viršuje

**1. Viešbučio numeriai stovėjimo normoje skaičiuojami klaidingai** → STATYB (`src/normos/taisykles.js:70`). Nuotrauka: `k3-normos.jpg`
- Mūsų normų lentelėje yra „Viešbutis: 1 vieta 2 kambariams“ (`parkavimas_viesbutis`), bet ji nenaudojama.
- `apvalus-viesbutis`: 440 numerių skaičiuojami kaip 440 butų. Rodo, kad reikia 620 vietų; pagal lentelę būtų apie 400. Tas pats skaičius kartojamas „Patikroje“ (`parkavimas-sprendimas`).
- `super-80`: 714 numerių neįskaityti visai. Rodo 3 623 vietas, trūksta dar 357.
- Tas pats viešbutis tikrinamas ir pagal daugiabučio liftų bei gyvenamųjų laiptinių eilutes. Ar jos viešbučiui tinka – nepatikrinta.

**2. PDF plane bendras matmuo įskaičiuoja terasas ir balkonus** → STATYB (`src/dokumentai/breziniai.js`). Nuotrauka: `k1-taskinis-matmenys.jpg`
- Ekrane pastato gylis teisingas, PDF – ne, ir niekur neparašyta, kad tai su terasomis.
- `taskinis-16`: ekrane 16,60 m, PDF 1 aukšte 21 480, kituose aukštuose 20 180. `galerinis-medis`: 7,40 m ir 11 540. `plytu-sekcijinis`, `laiptuotas`: 15,10 m ir 17 540. `l-namas`: 56,70 m ir 59 140. `butu-bokstas` 3 aukšte: 37 × 34 m ir 41 400 × 36 404.
- Pataisa su testu: `docs/komanda/hangarai-pdf.patch`.

**3. Pusaukščių parkingo PDF lape nepasakyta, kad tai tik pusė pastato** (mano tipas, bet lapus kuria STATYB). Nuotrauka: `k4-pusaukstis-pdf.jpg`
- Lape 57 100 × 16 800, nors pastatas 57,10 × 35,56 m. Keturi pusaukščiai pavadinti „2, 4, 6, 8 aukštai“. Ekrane jau teisinga, liko PDF.
- Ta pati pataisa: „1B, 2B, 3B, 4B lygiai“ ir „viena pastato pusė; visas pastatas 57,10 × 35,56 m“.

**4. `super-80` plane trūksta beveik visų skaitinių ašių** → BOKŠTAI (`src/tipai/bokstas/index.js:363, 376`). Nuotrauka: `k2-kvartalas-rusys-super80-asys.jpg`, dešinėje
- 98 m pločio plane tik 4 ašys, visos dešiniame krašte (x 26,6–36,4 m); raidinių ašių 16. Tas pats PDF lapuose.
- Tikėtina priežastis: ašims imamos tik kolonos su `pakopa === 0`, o pakopos čia eina pakaitomis iš vienos pusės. `pakopinis-klasikas` (iš visų pusių) turi visas 17.

**5. `kvartalas-kiemas` 1 aukšto plane kieme parašyta „Rūsys – 2,80 m žemiau“** → BRANDUOLYS (`src/vaizdas/planas.js:35`). Ta pati nuotrauka, kairėje
- Rūsys yra po namu, ne po kiemu, o užrašą dar ir perpjauna veja.
- Priežastis: pusaukščių parkingui skirta taisyklė rūsį (−2,8 m, kai aukštas 3,9 m) palaiko kita pastato puse. Reikia sąlygos, kad kontūrai nepersidengtų.

**6. Plane plotis užrašytas ant terasų pavadinimų** → BRANDUOLYS (`src/vaizdas/planas.js`). Nuotrauka: `k1-taskinis-matmenys.jpg`, kairėje
- „26,00 m“ ant „Terasa 22,4 m²“. Taip pat `galerinis-medis`, `plytu-sekcijinis`, `laiptuotas`, `l-namas`; `butu-bokstas` ir `taskinis-16` viršutiniuose aukštuose – ant balkonų.

**7. Visuose 7 daugiabučiuose laiptų pločio eilutė „modelyje = plotis nenurodytas“** → BOKŠTAI. Nuotrauka: `k3-normos.jpg`
- Modelis plotį žino (`kvartalas-kiemas` „Patikroje“ rašoma „maršas 1,2 m“), bet `branduoliai[].laiptuPlotis` neužpildytas, todėl vietoj „Atitinka“ rodoma „Privaloma numatyti“.

## Tikrinta, klaidų nerasta
- Naršyklės klaidų 0; visi 14 PDF atsisiunčia (27–71 lapas), „NaN“ ar „undefined“ nėra. Viršelis su vaizdu patikrintas `taskinis-16` ir `butu-bokstas`.
- Pjūviai: visuose 14 aukštai, rūsiai ir pamatai savo vietose. Vidus: visų 14 pradinis vaizdas ir dar 6 šablonų 3 arba 10 aukštas – patalpos įrengtos.
- Telefonas, diena: iš lauko ir planas – visi 14, vidus – 7 daugiabučiai.

## Netikrinta
Telefone bokštų vidus, vakaras ir pjūvis; tikras telefonas; visi PDF lapai akimis (pilnai peržiūrėti `taskinis-16` ir `butu-bokstas` pirmi 24, kitų – tik tekstas ir pavieniai planai); normų punktai originaluose.
