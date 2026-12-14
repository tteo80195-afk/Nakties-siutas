# Tikslumo invariantai: tas pats skaičius visur

Sugeneruota 2026-12-14 11:26 UTC (`node tests/tikslumas-invariantai.js`), 135 s. Projektai: 38 (29 šablonai, 9 auksiniai projektai).

**Suvestinė:** patikrinimų 2433: 2350 ok, 0 netaikoma, 0 žinomi radiniai, 83 radiniai TK-3xx, 0 nauji neužregistruoti pažeidimai. Mutacijų pagauta 9/9.

Tolerancijos: sumos ±0,01 €, rodomos (suapvalintos iki euro) – ±0,5 €; plotai ±0,01 m² (rodomi 1 skaitmens tikslumu – ±0,05 m², 2 skaitmenų – ±0,005 m²).

## Invariantai × projektai

| Projektas | I-KAINA | I-PLOTAS | I-KIEKIS | I-BEKAINOS | I-NORMOS | I-BALANSAS | I-DETERM |
|---|---|---|---|---|---|---|---|
| cabin-40 | TK | ok | ok | ok | ok | ok | TK |
| jaukus-80 | TK | TK | ok | ok | ok | ok | TK |
| seimos-100 | TK | ok | ok | ok | ok | ok | TK |
| su-garazu-120 | TK | TK | ok | ok | ok | ok | TK |
| erdvus-120 | TK | ok | ok | ok | ok | ok | TK |
| l-150 | TK | ok | ok | ok | ok | ok | TK |
| su-garazu-180 | TK | ok | ok | ok | ok | ok | TK |
| atriumas-170 | TK | TK | ok | ok | ok | ok | TK |
| barn-90 | TK | ok | ok | ok | ok | ok | TK |
| barn-15 | TK | TK | ok | ok | ok | ok | TK |
| mansarda-130 | TK | ok | ok | ok | ok | ok | TK |
| klasika-mansarda | TK | ok | ok | ok | ok | ok | TK |
| kubas-160 | TK | ok | ok | ok | ok | ok | TK |
| dviaukstis-terasa | TK | ok | ok | ok | ok | ok | TK |
| su-rusiu | TK | ok | ok | ok | ok | ok | TK |
| miesto-3 | TK | ok | ok | ok | ok | ok | TK |
| dvibutis | TK | ok | ok | ok | ok | ok | TK |
| vila-220 | TK | ok | ok | ok | ok | ok | TK |
| keturslaitis-140 | TK | TK | ok | ok | ok | ok | TK |
| drugelis-110 | TK | ok | ok | ok | ok | ok | TK |
| vienslaitis-100 | TK | ok | ok | ok | ok | ok | TK |
| zalias-130 | TK | ok | ok | ok | ok | ok | TK |
| skandinaviskas-120 | TK | ok | ok | ok | ok | ok | TK |
| dviaukstis-180 | TK | ok | ok | ok | ok | ok | TK |
| kompaktiskas-110 | TK | ok | ok | ok | ok | ok | TK |
| sodyba-pirtis | TK | ok | ok | ok | ok | ok | TK |
| su-kabinetu-garazu | TK | TK | ok | ok | ok | ok | TK |
| mini-barn-60 | TK | ok | ok | ok | ok | ok | TK |
| pusantro-160 | TK | ok | ok | ok | ok | ok | TK |
| projektas:du-aukstai-poslinkis | TK | ok | ok | ok | ok | ok | TK |
| projektas:l-istriza | TK | ok | ok | ok | ok | ok | TK |
| projektas:l-virtuve | TK | ok | ok | ok | ok | ok | TK |
| projektas:mansarda-130 | TK | ok | ok | ok | ok | ok | TK |
| projektas:mansarda | TK | TK | ok | ok | ok | ok | TK |
| projektas:rusys | TK | ok | ok | ok | ok | ok | TK |
| projektas:seimos-100 | TK | ok | ok | ok | ok | ok | TK |
| projektas:sklypas | TK | ok | ok | ok | ok | ok | TK |
| projektas:su-rusiu | TK | ok | ok | ok | ok | ok | TK |

Žymėjimas: ok – visi patikrinimai sutampa; žinomas – tik žinomi radiniai (KNOWN sąrašas); TK – šio testo radinys (žr. žemiau); KLAIDA – naujas neužregistruotas pažeidimas; – – netaikoma.

## Kas tikrinama

- **I-KAINA:** du skaičiai (ARCHITEKTURA-v2 E1): tarpinė suma = Σ ne-„extras“ eilučių = `E.base.total` (= `E.subtotal`), statybos kaina = `E.total` = tarpinė + Σ „extras“ eilučių; kiekviena priedo eilutė – pavadinimas, kiekis × vieneto kaina = suma, pagrindimas („kiti grafiko pokyčiai“ > 1 € – neįvardytas priedas); `N.Price.summary` (tarpinė, priedai, iš viso); sąmatos skydelis (DOM `.price1` data-base/data-total, antraštė, etapų juostos su „Priedai pagal statybų grafiką“, priedų eilutės); PDF (jsPDF `text` kvietimai: etapai sąmatos skyriuje, „Tarpinė suma (sąmata be priedų)“ santraukoje ir sąmatoje, sąmatos „Iš viso“, santraukos ir viršelio statybos kaina, priedų pavadinimai); XLSX (Santrauka B5, Sąmata IŠ VISO, Σ eilučių ir priedų eilučių sk., etapų SUMIF, tarpinė / priedai / iš viso, Etapai lapo suma ±n × 0,5 €); CSV („Iš viso, €“, IŠ VISO, Σ eilučių, priedų eilutės, tarpinė suma); simuliacija („Statybos“ skydelio `.price1` ir KPI, Σ grafiko etapų ±n × 0,5 €, sąmata be priedų paskirstyta grafiko etapams); statybininko režimas (antkainis 15 %): tie patys du skaičiai × antkainis, CSV ir XLSX kaina užsakovui.
- **I-PLOTAS:** etalonas `N.Core.areas(p)` (naud, bend, build ir `levels[].rooms[].area`); skydelio KPI, plotų lentelė ir patalpų lentelė (DOM), plano užrašai (`N.drawLevel`), PDF (santrauka, normų lapas, patalpų žiniaraštis ir „Iš viso“, plotai pagal aukštus), XLSX Santrauka B3/B4, CSV, IFC `IfcSpace` `NetFloorArea` (kiekis, reikšmės, Σ = bendrasis), DXF plano užrašai ir brėžinio lapo eksplikacijos „iš viso“.
- **I-KIEKIS:** poliai – projektas su `PAM-03`: sąmatos kiekis vs apskritimai `N.Drawings.primsFor(p, 'found')`; elektra – `N.Eng.forEstimate(p).elec` simboliai + baldų sąrašo elektros taškai vs ELE eilutės (rozetės ELE-02/57/58, jungikliai ELE-03, šviestuvai ELE-04/50/52/53/54, dūmų detektoriai ELE-23/65); langai ir durys – `N.OpenSched.marks` vs sąmatos angų eilutės (vnt., m², €) ir PDF „Kiekis ir plotas“; laiptai – plane vs sąmatoje (laiptai ir turėklai).
- **I-BEKAINOS:** `N.Core.PriceBook.get` įrašomas per `N.estimate` – kodas be kainos turi likti eilute su `src: 'missing'` (0 €) ir perspėjimu „Trūksta kainos“ skydelyje, kitaip – tylus dingimas; projekto kodai (add() eilutės, daiktų ir apdailos kainos) turi kainyno įrašą; „extras“ (GRF-*) eilutės – vieneto kaina ir pagrindimas (žr. TK-304); statinė patikra – visi `estimate.js` `add()` kodai.
- **I-NORMOS:** `N.Norms.checklist(p)` kiekvienos taisyklės būsena ∈ {atitinka, neatitinka, nepatikrinta, netaikoma}; rodoma etiketė „Atitinka“ – tik kai būsena atitinka.
- **I-BALANSAS:** Σ eilučių t = Σ etapų = total; Σ m + Σ d = total; Σ ne-extras etapų = bazė; kiekvienos eilutės m + d = t; skydelyje ir PDF Σ rodomų suapvalintų etapų sumų − rodoma „Iš viso“ ≤ n × 0,5 €, PDF etapo eilučių suma − etapo suma ≤ n × 0,5 €.
- **I-DETERM:** du `N.estimate` kvietimai sutampa; sumaišius `p.rooms` ir `p.items` (fiksuota sėkla) – ta pati suma, etapai, kiekiai pagal kodą ir plotai.

## Mutacijos (projektas `cabin-40`)

| Invariantas | Tyčinis gedimas | Pagauta | Kuo | Programos elgesys |
|---|---|---|---|---|
| I-KAINA | N.Price.summary bazė ir statybos kaina +100 € (dokumentai nebeatitinka sąmatos) | taip | kaina.suvestine, kaina.ui.baze, kaina.ui.statybos, kaina.ui.antraste, kaina.pdf.suma, kaina.pdf.baze, kaina.pdf.statybos, kaina.pdf.virselis, kaina.xlsx.priedai, kaina.sim.ui, kaina.sim.kpi, kaina.pro.baze: N.Price.summary bazė 125472.31 / iš viso 128688.91 ≠ sąmata be priedų 125372.31 / E.total 128588.91 | – |
| I-KAINA | N.Price.summary pridedamas priedas be pavadinimo (+250 €) | taip | kaina.priedai.ivardyti, kaina.xlsx.priedai: neįvardyti priedai: „“ 250.00 € | – |
| I-PLOTAS | N.Core.areas.roomArea vienai patalpai +0,5 m² | taip | plotas.pdf, plotas.ifc, plotas.dxf: patalpų žiniaraštis (5/5): nesutampa 30.14; trūksta 29.64; žiniaraščio „Iš viso“ 56,11 ≠ bendrasis 55.61 | – |
| I-KIEKIS | N.Eng.quantities ELE-03 kiekis −1 (dingsta jungiklis) | taip | kiekis.jungikliai: jungikliai: plane 6 vnt. (iš jų baldų sąraše 0), sąmatoje (ELE-03) 5 vnt. | – |
| I-BEKAINOS | N.Core.PriceBook.get(„PAR-01“) → nėra kainos, o N.estimate išmeta eilutes be kainos (tyčinis T49 regresas) | taip | bekainos.add: kodai be kainos, eilutė tyliai dingo (nėra eilutės su žyma „Trūksta kainos“): PAR-01 | teisingas |
| I-NORMOS | N.Struct.check meta išimtį, o N.Norms.checklist „nepatikrinta“ rodo kaip „atitinka“ (tyčinis N1 regresas) | taip | normos.mutacija: N.Struct.check išimtis → taisyklės „Konstrukcijos – patikrinti konstruktoriui“ būsena „atitinka“ (turi būti „nepatikrinta“) | teisingas |
| I-BALANSAS | N.estimate: pirmo etapo suma +5 € (eilutės nepakeistos) | taip | balansas.sumos: Σ eilučių 128588.91, Σ etapų 128593.91, Σ m + Σ d 128588.91, total 128588.91 | – |
| I-DETERM | N.estimate: kiekvienas kvietimas grąžina vis kitą sumą (+0,05 €) | taip | determ.kartojimas: du N.estimate kvietimai: 128588.96 ≠ 128589.06 arba skiriasi eilutės | – |
| I-DETERM | N.Core.areas: naudingasis plotas priklauso nuo p.rooms tvarkos (+0,01…0,97 m²) | taip | determ.plotai: sumaišius: naud. 56.26 → 55.70, bendr. 55.61 → 55.61, statyb. 70.72 → 70.72 | – |

## Radiniai TK-3xx

### TK-301. CSV sąmata nerodo tarpinės sumos (sąmatos be priedų) – rodo tik „Iš viso, €“ (statybos kaina)

- Paveikti projektai: 38 (cabin-40, jaukus-80, seimos-100, su-garazu-120, erdvus-120, l-150, su-garazu-180, atriumas-170, …).
- Pavyzdys (cabin-40): CSV nerodo tarpinės sumos (sąmatos be priedų) 125372 €; rodoma tik „Iš viso, €“ 128589 €
- Hipotezė: app/js/quantities.js:206 (N.estimateCSV) santraukoje rašo tik Math.round(est.total); priedų eilutės CSV yra (etapas „Priedai pagal statybų grafiką“), bet antrasis skaičius – tarpinė suma est.base.total, kurią rodo sąmatos ir „Statybos“ skydeliai, PDF ir XLSX („Tarpinė suma (sąmata be priedų)“), – CSV neįvardytas. Taisymas: prieš „Iš viso, €“ pridėti eilutę „Tarpinė suma (sąmata be priedų), €“ = est.base.total (arba N.Price.xlsxRows(PS), kaip xlsx.js:134). Ankstesnė TK-301 versija (CSV be priedų) išspręsta V2-E1 modeliu. Nepataisyta – kainos santrauka yra S2 (T33 / V2-E1) tema.

### TK-302. PDF normų lape naudingasis / bendrasis plotas apvalinamas dukart (103,548 → 103,55 → „103,6 m²“), santraukoje – „103,5 m²“

- Paveikti projektai: 7 (jaukus-80, su-garazu-120, atriumas-170, barn-15, keturslaitis-140, su-kabinetu-garazu, projektas:mansarda).
- Pavyzdys (jaukus-80): PDF normų lape: „Naudingasis plotas“ 103,6 m² ≠ 103.55 (103.548); „Bendrasis plotas“ 103,6 m² ≠ 103.55 (103.548)
- Hipotezė: app/js/norms.js:2336–2337 (pdfPage): plotai imami iš areaRows(p).rows[kind=total].area, kurie jau suapvalinti iki 0,01 (core/areas.js:312 r2), ir dar kartą formatuojami N.fmtN(v, 1). Taisymas: ar.forEach – imti nesuapvalintus A.naud / A.bend / A.gross (arba areaRows grąžinti ir nesuapvalintą reikšmę). Nepataisyta – norms.js šiuo metu keičia N1.

### TK-303. Sąmata priklauso nuo p.rooms ir p.items tvarkos: inžinerinių sistemų kiekiai (kabeliai ELE-40/41/42, vamzdžiai INZ-60…63, ortakiai INZ-72, tranšėjos PAM-04/PAR-06/INZ-81/84) keičiasi sumaišius masyvus

- Paveikti projektai: 38 (cabin-40, jaukus-80, seimos-100, su-garazu-120, erdvus-120, l-150, su-garazu-180, atriumas-170, …).
- Pavyzdys (cabin-40): sumaišius patalpas ir daiktus: suma 128588.91 → 128641.07; etapai mep, extras; kiekiai mep:ELE-41 130 → 127; mep:ELE-42 24 → 21; mep:INZ-60 17.9 → 15.5; mep:INZ-61 11 → 8.6; mep:INZ-63 14.1 → 11.7; mep:INZ-72 29.8 → 28.2 …
- Hipotezė: app/js/engineering.js:150–151 pickRoom() grąžina PIRMĄ tinkamo tipo patalpą pagal p.rooms tvarką (elektros skydo – engineering.js:1031, šilumos šaltinio ir kolektoriaus – :1268, rekuperatoriaus – :1485 vieta), todėl kai name dvi tokio paties tipo patalpos (du koridoriai, dvi vonios), sumaišius patalpas keičiasi trasų pradžia ir ilgiai; daiktų tvarka keičia p.items.find() pasirinkimus (pvz. rekuperatorius – engineering.js:1480) ir godžiai jungiamų taškų (prietaisų, stovų – engineering.js:1395–1440) eilę. Pataisymas – stabilus rūšiavimas (pvz. pagal patalpos plotą / koordinates / id) prieš pickRoom ir taškų jungimą. Netrivialu, nepataisyta.

## Patikrinta, ne defektas

### TK-304. GRF-* priedų kodai (GRF-NIE, GRF-MIT, GRF-BRA, GRF-SIL, GRF-ZIE, GRF-GEO, GRF-KIT) neturi N.Core.PriceBook įrašo – patikrinta, ne defektas

Priedų eilutes kuria core/price-summary.js extrasLines (ne estimate.js add()), jų kaina – grafiko vieneto kaina (l.unitPrice) su pagrindimu (l.b.f), kiekis × vieneto kaina = suma, src „est“. Kainyno (PriceBook) įrašas jiems nereikalingas: N.PriceUnc.status() juos laiko preliminariomis („est“, ne „missing“ – „Trūksta kainos“ neperspėja), užsakymai tiekėjams (grk.js) juos praleidžia (m = 0), statybininko įkainiai (pro.js) jų neperrašo – teisinga, nes kaina išvestinė iš grafiko. Ankstesnis „bekainos.projekto-kodai“ pažeidimas buvo testo taisyklės klaida: dabar kainyno patikra taikoma tik add() eilutėms ir projekto daiktų / apdailos kodams, o „extras“ eilutėms – atskira taisyklė „bekainos.priedai“ (pavadinimas, kiekis > 0, baigtinė vieneto kaina, kiekis × vieneto kaina = suma ±0,01 €, pagrindimas, ne „missing“). Liekamoji rizika: jei kas nors GRF-* eilutę pridėtų per add(), ji taptų „Trūksta kainos“ (0 €) – tai pagautų bekainos.perspejimas / kaina.modelis.

## Žinomi radiniai (taiso kiti agentai)

Nėra. Anksčiau žinomi T43 (normų 3 būsenos), T49 (eilutė be kainos nedingsta) ir T56 (poliai sąmatoje = pamatų plane) ištaisyti – atitinkami patikrinimai žali visuose projektuose ir mutacijose (programos elgesys „teisingas“).


### Poliai: sąmata vs pamatų planas (projektas perjungtas į PAM-03; buvęs T56)

| Projektas | Sąmata PAM-03, vnt. | Pamatų planas, vnt. |
|---|---:|---:|
| cabin-40 | 16 | 16 |
| jaukus-80 | 20 | 20 |
| seimos-100 | 24 | 24 |
| su-garazu-120 | 28 | 28 |
| erdvus-120 | 26 | 26 |
| l-150 | 32 | 32 |
| su-garazu-180 | 38 | 38 |
| atriumas-170 | 40 | 40 |
| barn-90 | 24 | 24 |
| barn-15 | 22 | 22 |
| mansarda-130 | 22 | 22 |
| klasika-mansarda | 22 | 22 |
| kubas-160 | 20 | 20 |
| dviaukstis-terasa | 24 | 24 |
| su-rusiu | 0 | 0 |
| miesto-3 | 20 | 20 |
| dvibutis | 28 | 28 |
| vila-220 | 33 | 33 |
| keturslaitis-140 | 28 | 28 |
| drugelis-110 | 26 | 26 |
| vienslaitis-100 | 24 | 24 |
| zalias-130 | 26 | 26 |
| skandinaviskas-120 | 30 | 30 |
| dviaukstis-180 | 28 | 28 |
| kompaktiskas-110 | 18 | 18 |
| sodyba-pirtis | 26 | 26 |
| su-kabinetu-garazu | 31 | 31 |
| mini-barn-60 | 20 | 20 |
| pusantro-160 | 30 | 30 |
| projektas:du-aukstai-poslinkis | 21 | 21 |
| projektas:l-istriza | 23 | 23 |
| projektas:l-virtuve | 22 | 22 |
| projektas:mansarda-130 | 22 | 22 |
| projektas:mansarda | 18 | 18 |
| projektas:rusys | 0 | 0 |
| projektas:seimos-100 | 24 | 24 |
| projektas:sklypas | 18 | 18 |
| projektas:su-rusiu | 0 | 0 |

### TK-303: sąmatos suma prieš ir po p.rooms / p.items sumaišymo

| Projektas | Suma, € | Sumaišius, € | Skirtumas, € | % |
|---|---:|---:|---:|---:|
| cabin-40 | 128588,91 | 128641,07 | 52,15 | 0,04 |
| jaukus-80 | 166404,48 | 166348,82 | -55,66 | -0,03 |
| seimos-100 | 191346,48 | 191366,88 | 20,4 | 0,01 |
| su-garazu-120 | 206107,35 | 206199,13 | 91,78 | 0,04 |
| erdvus-120 | 233957,19 | 233989,45 | 32,25 | 0,01 |
| l-150 | 266271,59 | 264851 | -1420,59 | -0,53 |
| su-garazu-180 | 338688,35 | 336585,83 | -2102,52 | -0,62 |
| atriumas-170 | 276756,87 | 276860,22 | 103,36 | 0,04 |
| barn-90 | 201662,01 | 201654,1 | -7,9 | 0 |
| barn-15 | 256405,82 | 256377,87 | -27,95 | -0,01 |
| mansarda-130 | 252174,42 | 252248,54 | 74,12 | 0,03 |
| klasika-mansarda | 256301,72 | 256375,45 | 73,73 | 0,03 |
| kubas-160 | 290425,97 | 290431,4 | 5,42 | 0 |
| dviaukstis-terasa | 264527,6 | 264549,51 | 21,91 | 0,01 |
| su-rusiu | 327483,53 | 327581,35 | 97,82 | 0,03 |
| miesto-3 | 270117,06 | 270108,42 | -8,64 | 0 |
| dvibutis | 353736,55 | 354351,27 | 614,72 | 0,17 |
| vila-220 | 417366,36 | 417463,3 | 96,94 | 0,02 |
| keturslaitis-140 | 264737,59 | 264821,06 | 83,47 | 0,03 |
| drugelis-110 | 216794,18 | 216795,12 | 0,94 | 0 |
| vienslaitis-100 | 195839,05 | 195877,31 | 38,26 | 0,02 |
| zalias-130 | 207352,43 | 207386,72 | 34,3 | 0,02 |
| skandinaviskas-120 | 246113,81 | 246161,35 | 47,53 | 0,02 |
| dviaukstis-180 | 315209,86 | 315366,08 | 156,22 | 0,05 |
| kompaktiskas-110 | 194142,36 | 194156,72 | 14,36 | 0,01 |
| sodyba-pirtis | 231803,51 | 231849,75 | 46,23 | 0,02 |
| su-kabinetu-garazu | 355760,7 | 355709,41 | -51,29 | -0,01 |
| mini-barn-60 | 159771,15 | 159749,43 | -21,72 | -0,01 |
| pusantro-160 | 285071,45 | 285253,96 | 182,51 | 0,06 |
| projektas:du-aukstai-poslinkis | 152969,03 | 152973,63 | 4,6 | 0 |
| projektas:l-istriza | 122860,1 | 122835,75 | -24,35 | -0,02 |
| projektas:l-virtuve | 137170,05 | 137239,09 | 69,04 | 0,05 |
| projektas:mansarda-130 | 252174,42 | 252248,54 | 74,12 | 0,03 |
| projektas:mansarda | 144048,44 | 144043,51 | -4,93 | 0 |
| projektas:rusys | 176200,81 | 176257,25 | 56,44 | 0,03 |
| projektas:seimos-100 | 191346,48 | 191366,88 | 20,4 | 0,01 |
| projektas:sklypas | 143318,59 | 143350,33 | 31,74 | 0,02 |
| projektas:su-rusiu | 327483,53 | 327581,35 | 97,82 | 0,03 |

## Nauji neužregistruoti pažeidimai

Nėra.


## Statinė kodų patikra

- `estimate.js` `add()` kodų: 0, be kainos: nėra.
- Katalogų (N.ITEMS, N.MAT, N.DOOR_TYPES, N.WIN_STYLES, N.WIN_FRAMES, N.ROOF_WIN, N.INSUL_TYPES, N.HEATING) kodai be kainos (informacija; šablonuose naudojami kodai tikrinami kiekviename projekte): nėra.
