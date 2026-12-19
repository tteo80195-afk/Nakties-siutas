# Tikslumo invariantai: tas pats skaičius visur

Sugeneruota 2026-12-19 17:28 UTC (`node tests/tikslumas-invariantai.js`), 38 s. Projektai: 38 (29 šablonai, 9 auksiniai projektai).

**Suvestinė:** patikrinimų 2433: 2395 ok, 38 netaikoma, 0 žinomi radiniai, 0 radiniai TK-3xx, 0 nauji neužregistruoti pažeidimai. Mutacijų pagauta 9/9.

Tolerancijos: sumos ±0,01 €, rodomos (suapvalintos iki euro) – ±0,5 €; plotai ±0,01 m² (rodomi 1 skaitmens tikslumu – ±0,05 m², 2 skaitmenų – ±0,005 m²).

## Invariantai × projektai

| Projektas | I-KAINA | I-PLOTAS | I-KIEKIS | I-BEKAINOS | I-NORMOS | I-BALANSAS | I-DETERM |
|---|---|---|---|---|---|---|---|
| cabin-40 | ok | ok | ok | ok | ok | ok | ok |
| jaukus-80 | ok | ok | ok | ok | ok | ok | ok |
| seimos-100 | ok | ok | ok | ok | ok | ok | ok |
| su-garazu-120 | ok | ok | ok | ok | ok | ok | ok |
| erdvus-120 | ok | ok | ok | ok | ok | ok | ok |
| l-150 | ok | ok | ok | ok | ok | ok | ok |
| su-garazu-180 | ok | ok | ok | ok | ok | ok | ok |
| atriumas-170 | ok | ok | ok | ok | ok | ok | ok |
| barn-90 | ok | ok | ok | ok | ok | ok | ok |
| barn-15 | ok | ok | ok | ok | ok | ok | ok |
| mansarda-130 | ok | ok | ok | ok | ok | ok | ok |
| klasika-mansarda | ok | ok | ok | ok | ok | ok | ok |
| kubas-160 | ok | ok | ok | ok | ok | ok | ok |
| dviaukstis-terasa | ok | ok | ok | ok | ok | ok | ok |
| su-rusiu | ok | ok | ok | ok | ok | ok | ok |
| miesto-3 | ok | ok | ok | ok | ok | ok | ok |
| dvibutis | ok | ok | ok | ok | ok | ok | ok |
| vila-220 | ok | ok | ok | ok | ok | ok | ok |
| keturslaitis-140 | ok | ok | ok | ok | ok | ok | ok |
| drugelis-110 | ok | ok | ok | ok | ok | ok | ok |
| vienslaitis-100 | ok | ok | ok | ok | ok | ok | ok |
| zalias-130 | ok | ok | ok | ok | ok | ok | ok |
| skandinaviskas-120 | ok | ok | ok | ok | ok | ok | ok |
| dviaukstis-180 | ok | ok | ok | ok | ok | ok | ok |
| kompaktiskas-110 | ok | ok | ok | ok | ok | ok | ok |
| sodyba-pirtis | ok | ok | ok | ok | ok | ok | ok |
| su-kabinetu-garazu | ok | ok | ok | ok | ok | ok | ok |
| mini-barn-60 | ok | ok | ok | ok | ok | ok | ok |
| pusantro-160 | ok | ok | ok | ok | ok | ok | ok |
| projektas:du-aukstai-poslinkis | ok | ok | ok | ok | ok | ok | ok |
| projektas:l-istriza | ok | ok | ok | ok | ok | ok | ok |
| projektas:l-virtuve | ok | ok | ok | ok | ok | ok | ok |
| projektas:mansarda-130 | ok | ok | ok | ok | ok | ok | ok |
| projektas:mansarda | ok | ok | ok | ok | ok | ok | ok |
| projektas:rusys | ok | ok | ok | ok | ok | ok | ok |
| projektas:seimos-100 | ok | ok | ok | ok | ok | ok | ok |
| projektas:sklypas | ok | ok | ok | ok | ok | ok | ok |
| projektas:su-rusiu | ok | ok | ok | ok | ok | ok | ok |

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
| I-KAINA | N.Price.summary bazė ir statybos kaina +100 € (dokumentai nebeatitinka sąmatos) | taip | kaina.suvestine, kaina.ui.baze, kaina.ui.statybos, kaina.ui.antraste, kaina.pdf.suma, kaina.pdf.baze, kaina.pdf.statybos, kaina.pdf.virselis, kaina.xlsx.priedai, kaina.sim.kpi, kaina.pro.baze: N.Price.summary bazė 126862.67 / iš viso 130018.49 ≠ sąmata be priedų 126762.67 / E.total 129918.49 | – |
| I-KAINA | N.Price.summary pridedamas priedas be pavadinimo (+250 €) | taip | kaina.priedai.ivardyti, kaina.xlsx.priedai: neįvardyti priedai: „“ 250.00 € | – |
| I-PLOTAS | N.Core.areas.roomArea vienai patalpai +0,5 m² | taip | plotas.pdf, plotas.ifc, plotas.dxf: patalpų žiniaraštis (5/5): nesutampa 30.14; trūksta 29.64; žiniaraščio „Iš viso“ 56,11 ≠ bendrasis 55.61 | – |
| I-KIEKIS | N.Eng.quantities ELE-03 kiekis −1 (dingsta jungiklis) | taip | kiekis.jungikliai: jungikliai: plane 6 vnt. (iš jų baldų sąraše 0), sąmatoje (ELE-03) 5 vnt. | – |
| I-BEKAINOS | N.Core.PriceBook.get(„PAR-01“) → nėra kainos, o N.estimate išmeta eilutes be kainos (tyčinis T49 regresas) | taip | bekainos.add: kodai be kainos, eilutė tyliai dingo (nėra eilutės su žyma „Trūksta kainos“): PAR-01 | teisingas |
| I-NORMOS | N.Struct.check meta išimtį, o N.Norms.checklist „nepatikrinta“ rodo kaip „atitinka“ (tyčinis N1 regresas) | taip | normos.mutacija: N.Struct.check išimtis → taisyklės „Konstrukcijos – patikrinti konstruktoriui“ būsena „atitinka“ (turi būti „nepatikrinta“) | teisingas |
| I-BALANSAS | N.estimate: pirmo etapo suma +5 € (eilutės nepakeistos) | taip | balansas.sumos: Σ eilučių 129918.49, Σ etapų 129923.49, Σ m + Σ d 129918.49, total 129918.49 | – |
| I-DETERM | N.estimate: kiekvienas kvietimas grąžina vis kitą sumą (+0,05 €) | taip | determ.kartojimas: du N.estimate kvietimai: 129918.54 ≠ 129918.59 arba skiriasi eilutės | – |
| I-DETERM | N.Core.areas: naudingasis plotas priklauso nuo p.rooms tvarkos (+0,01…0,97 m²) | taip | determ.plotai: sumaišius: naud. 56.39 → 55.98, bendr. 55.61 → 55.61, statyb. 70.72 → 70.72 | – |

## Radiniai TK-3xx

### TK-301. CSV sąmata nerodo tarpinės sumos (sąmatos be priedų) – rodo tik „Iš viso, €“ (statybos kaina)

- Paveikti projektai: šiame paleidime nepasikartojo.
- Hipotezė: app/js/quantities.js:206 (N.estimateCSV) santraukoje rašo tik Math.round(est.total); priedų eilutės CSV yra (etapas „Priedai pagal statybų grafiką“), bet antrasis skaičius – tarpinė suma est.base.total, kurią rodo sąmatos ir „Statybos“ skydeliai, PDF ir XLSX („Tarpinė suma (sąmata be priedų)“), – CSV neįvardytas. Taisymas: prieš „Iš viso, €“ pridėti eilutę „Tarpinė suma (sąmata be priedų), €“ = est.base.total (arba N.Price.xlsxRows(PS), kaip xlsx.js:134). Ankstesnė TK-301 versija (CSV be priedų) išspręsta V2-E1 modeliu. Nepataisyta – kainos santrauka yra S2 (T33 / V2-E1) tema.

### TK-302. PDF normų lape naudingasis / bendrasis plotas apvalinamas dukart (103,548 → 103,55 → „103,6 m²“), santraukoje – „103,5 m²“

- Paveikti projektai: šiame paleidime nepasikartojo.
- Hipotezė: app/js/norms.js:2336–2337 (pdfPage): plotai imami iš areaRows(p).rows[kind=total].area, kurie jau suapvalinti iki 0,01 (core/areas.js:312 r2), ir dar kartą formatuojami N.fmtN(v, 1). Taisymas: ar.forEach – imti nesuapvalintus A.naud / A.bend / A.gross (arba areaRows grąžinti ir nesuapvalintą reikšmę). Nepataisyta – norms.js šiuo metu keičia N1.

### TK-303. Sąmata priklauso nuo p.rooms ir p.items tvarkos: inžinerinių sistemų kiekiai (kabeliai ELE-40/41/42, vamzdžiai INZ-60…63, ortakiai INZ-72, tranšėjos PAM-04/PAR-06/INZ-81/84) keičiasi sumaišius masyvus

- Paveikti projektai: šiame paleidime nepasikartojo.
- Hipotezė: app/js/engineering.js:150–151 pickRoom() grąžina PIRMĄ tinkamo tipo patalpą pagal p.rooms tvarką (elektros skydo – engineering.js:1031, šilumos šaltinio ir kolektoriaus – :1268, rekuperatoriaus – :1485 vieta), todėl kai name dvi tokio paties tipo patalpos (du koridoriai, dvi vonios), sumaišius patalpas keičiasi trasų pradžia ir ilgiai; daiktų tvarka keičia p.items.find() pasirinkimus (pvz. rekuperatorius – engineering.js:1480) ir godžiai jungiamų taškų (prietaisų, stovų – engineering.js:1395–1440) eilę. Ištaisyta: N.Eng.generate ir tranšėjų skaičiavimas dirba su N.Eng.canon(p) – patalpos surikiuotos (aukštas, plotas ↓, centroidas y, x), daiktai (aukštas, x, y, kodas), ne pagal id; pickRoom tarp to paties tipo patalpų – arčiau įvadų (gatvės) pusės; fasado kiekiai apvalinami be slankiojo kablelio triukšmo. Kontrolė – tests/tikslumas-determinizmas.js (29 šablonai × 3 permutacijos).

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
| cabin-40 | 129918,49 | 129918,49 | 0 | 0 |
| jaukus-80 | 168087,99 | 168087,99 | 0 | 0 |
| seimos-100 | 192732,08 | 192732,08 | 0 | 0 |
| su-garazu-120 | 207892,18 | 207892,18 | 0 | 0 |
| erdvus-120 | 231372,91 | 231372,91 | 0 | 0 |
| l-150 | 267035,4 | 267035,4 | 0 | 0 |
| su-garazu-180 | 336092,26 | 336092,26 | 0 | 0 |
| atriumas-170 | 276602,02 | 276602,02 | 0 | 0 |
| barn-90 | 204598,47 | 204598,47 | 0 | 0 |
| barn-15 | 255998,67 | 255998,67 | 0 | 0 |
| mansarda-130 | 245882,78 | 245882,78 | 0 | 0 |
| klasika-mansarda | 254993,05 | 254993,05 | 0 | 0 |
| kubas-160 | 291426,21 | 291426,21 | 0 | 0 |
| dviaukstis-terasa | 261770,58 | 261770,58 | 0 | 0 |
| su-rusiu | 325142,21 | 325142,21 | 0 | 0 |
| miesto-3 | 266716,85 | 266716,85 | 0 | 0 |
| dvibutis | 349970,94 | 349970,94 | 0 | 0 |
| vila-220 | 418352,92 | 418352,92 | 0 | 0 |
| keturslaitis-140 | 263936,16 | 263936,16 | 0 | 0 |
| drugelis-110 | 216102,88 | 216102,88 | 0 | 0 |
| vienslaitis-100 | 198920,14 | 198920,14 | 0 | 0 |
| zalias-130 | 206896,69 | 206896,69 | 0 | 0 |
| skandinaviskas-120 | 245730,78 | 245730,78 | 0 | 0 |
| dviaukstis-180 | 313087,92 | 313087,92 | 0 | 0 |
| kompaktiskas-110 | 194767,82 | 194767,82 | 0 | 0 |
| sodyba-pirtis | 233856,08 | 233856,08 | 0 | 0 |
| su-kabinetu-garazu | 352795,56 | 352795,56 | 0 | 0 |
| mini-barn-60 | 162408,19 | 162408,19 | 0 | 0 |
| pusantro-160 | 283296,41 | 283296,41 | 0 | 0 |
| projektas:du-aukstai-poslinkis | 153854,63 | 153854,63 | 0 | 0 |
| projektas:l-istriza | 121069,04 | 121069,04 | 0 | 0 |
| projektas:l-virtuve | 137330,25 | 137330,25 | 0 | 0 |
| projektas:mansarda-130 | 245882,78 | 245882,78 | 0 | 0 |
| projektas:mansarda | 142511,34 | 142511,34 | 0 | 0 |
| projektas:rusys | 174461,68 | 174461,68 | 0 | 0 |
| projektas:seimos-100 | 192732,08 | 192732,08 | 0 | 0 |
| projektas:sklypas | 150025,67 | 150025,67 | 0 | 0 |
| projektas:su-rusiu | 325142,21 | 325142,21 | 0 | 0 |

## Nauji neužregistruoti pažeidimai

Nėra.


## Statinė kodų patikra

- `estimate.js` `add()` kodų: 0, be kainos: nėra.
- Katalogų (N.ITEMS, N.MAT, N.DOOR_TYPES, N.WIN_STYLES, N.WIN_FRAMES, N.ROOF_WIN, N.INSUL_TYPES, N.HEATING) kodai be kainos (informacija; šablonuose naudojami kodai tikrinami kiekviename projekte): ITEMS.pf-metod → PF-METOD-B60x60, ITEMS.pf-pax-l → PF-PAX-K100x58x236, ITEMS.pf-pax → PF-PAX-K100x58x236.
