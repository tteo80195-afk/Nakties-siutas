# Tikslumo invariantai: tas pats skaičius visur

Sugeneruota 2026-12-14 11:09 UTC (`node tests/tikslumas-invariantai.js`), 83 s. Projektai: 29 (29 šablonai; tests/golden/projects/ – tik _bandymas, praleistas).

**Suvestinė:** patikrinimų 1654: 1536 ok, 0 netaikoma, 56 žinomi radiniai (T43/T49/T56), 64 radiniai TK-3xx, 0 nauji neužregistruoti pažeidimai. Mutacijų pagauta 9/9.

Tolerancijos: sumos ±0,01 €, rodomos (suapvalintos iki euro) – ±0,5 €; plotai ±0,01 m² (rodomi 1 skaitmens tikslumu – ±0,05 m², 2 skaitmenų – ±0,005 m²).

## Invariantai × projektai

| Projektas | I-KAINA | I-PLOTAS | I-KIEKIS | I-BEKAINOS | I-NORMOS | I-BALANSAS | I-DETERM |
|---|---|---|---|---|---|---|---|
| cabin-40 | TK | ok | žinomas | ok | žinomas | ok | TK |
| jaukus-80 | TK | TK | ok | ok | žinomas | ok | TK |
| seimos-100 | TK | ok | žinomas | ok | žinomas | ok | TK |
| su-garazu-120 | TK | TK | žinomas | ok | žinomas | ok | TK |
| erdvus-120 | TK | ok | žinomas | ok | žinomas | ok | TK |
| l-150 | TK | ok | žinomas | ok | žinomas | ok | TK |
| su-garazu-180 | TK | ok | žinomas | ok | žinomas | ok | TK |
| atriumas-170 | TK | TK | žinomas | ok | žinomas | ok | TK |
| barn-90 | TK | ok | žinomas | ok | žinomas | ok | TK |
| barn-15 | TK | TK | žinomas | ok | žinomas | ok | TK |
| mansarda-130 | TK | ok | žinomas | ok | žinomas | ok | TK |
| klasika-mansarda | TK | ok | žinomas | ok | žinomas | ok | TK |
| kubas-160 | TK | ok | žinomas | ok | žinomas | ok | TK |
| dviaukstis-terasa | TK | ok | žinomas | ok | žinomas | ok | TK |
| su-rusiu | TK | ok | žinomas | ok | žinomas | ok | TK |
| miesto-3 | TK | ok | ok | ok | žinomas | ok | TK |
| dvibutis | TK | ok | žinomas | ok | žinomas | ok | TK |
| vila-220 | TK | ok | žinomas | ok | žinomas | ok | TK |
| keturslaitis-140 | TK | TK | žinomas | ok | žinomas | ok | TK |
| drugelis-110 | TK | ok | žinomas | ok | žinomas | ok | TK |
| vienslaitis-100 | TK | ok | žinomas | ok | žinomas | ok | TK |
| zalias-130 | TK | ok | žinomas | ok | žinomas | ok | TK |
| skandinaviskas-120 | TK | ok | žinomas | ok | žinomas | ok | TK |
| dviaukstis-180 | TK | ok | ok | ok | žinomas | ok | TK |
| kompaktiskas-110 | TK | ok | žinomas | ok | žinomas | ok | TK |
| sodyba-pirtis | TK | ok | žinomas | ok | žinomas | ok | TK |
| su-kabinetu-garazu | TK | TK | žinomas | ok | žinomas | ok | TK |
| mini-barn-60 | TK | ok | ok | ok | žinomas | ok | TK |
| pusantro-160 | TK | ok | žinomas | ok | žinomas | ok | TK |

Žymėjimas: ok – visi patikrinimai sutampa; žinomas – tik žinomi radiniai (T43, T49, T56); TK – šio testo radinys (žr. žemiau); KLAIDA – naujas neužregistruotas pažeidimas; – – netaikoma.

## Kas tikrinama

- **I-KAINA:** `N.Price.summary` bazė = round(`N.estimate` total); priedai įvardyti; bazė + priedai = statybos kaina; sąmatos skydelis (DOM `.price1`, antraštė, etapų juostos, priedų eilutės); PDF (pilnas paketas be brėžinių – jsPDF `text` kvietimai: etapai sąmatos skyriuje, „Bazinė kaina – sąmatos suma“, santraukos ir viršelio statybos kaina, priedų pavadinimai); XLSX (Santrauka B5, Sąmata IŠ VISO ir Σ eilučių, etapų SUMIF reikšmės, bazė / priedai / statybos kaina, Etapai lapo suma); CSV („Iš viso, €“, IŠ VISO, Σ eilučių, priedai); simuliacija („Statybos“ skydelio `.price1` ir KPI, Σ grafiko etapų, sąmatos paskirstymas grafiko etapams); statybininko režimas (antkainis 15 %): bazė, priedai, CSV ir XLSX kaina užsakovui.
- **I-PLOTAS:** etalonas `N.Core.areas(p)` (naud, bend, build ir `levels[].rooms[].area`); skydelio KPI, plotų lentelė ir patalpų lentelė (DOM), plano užrašai (`N.drawLevel`), PDF (santrauka, normų lapas, patalpų žiniaraštis ir „Iš viso“, plotai pagal aukštus), XLSX Santrauka B3/B4, CSV, IFC `IfcSpace` `NetFloorArea` (kiekis, reikšmės, Σ = bendrasis), DXF plano užrašai ir brėžinio lapo eksplikacijos „iš viso“.
- **I-KIEKIS:** poliai – projektas su `PAM-03`: sąmatos kiekis vs apskritimai `N.Drawings.primsFor(p, 'found')`; elektra – `N.Eng.forEstimate(p).elec` simboliai + baldų sąrašo elektros taškai vs ELE eilutės (rozetės ELE-02/57/58, jungikliai ELE-03, šviestuvai ELE-04/50/52/53/54, dūmų detektoriai ELE-23/65); langai ir durys – `N.OpenSched.marks` vs sąmatos angų eilutės (vnt., m², €) ir PDF „Kiekis ir plotas“; laiptai – plane vs sąmatoje (laiptai ir turėklai).
- **I-BEKAINOS:** `N.Core.PriceBook.get` įrašomas per `N.estimate` – kodas be kainos, kurio eilutės nėra, = tylus dingimas; projekto kodai (sąmatos eilutės, daiktų ir apdailos kainos); statinė patikra – visi `estimate.js` `add()` kodai.
- **I-NORMOS:** `N.Norms.checklist(p)` kiekvienos taisyklės būsena ∈ {Atitinka, Neatitinka, Nepatikrinta, Netaikoma}.
- **I-BALANSAS:** Σ eilučių t = Σ etapų = total; Σ m + Σ d = total; kiekvienos eilutės m + d = t; skydelyje ir PDF Σ rodomų suapvalintų sumų − rodoma suma ≤ n × 0,5 €.
- **I-DETERM:** du `N.estimate` kvietimai sutampa; sumaišius `p.rooms` ir `p.items` (fiksuota sėkla) – ta pati suma, etapai, kiekiai pagal kodą ir plotai.

## Mutacijos (projektas `cabin-40`)

| Invariantas | Tyčinis gedimas | Pagauta | Kuo | Programos elgesys |
|---|---|---|---|---|
| I-KAINA | N.Price.summary bazė ir statybos kaina +100 € (dokumentai nebeatitinka sąmatos) | taip | kaina.suvestine.baze, kaina.ui.baze, kaina.pdf.baze, kaina.xlsx.grafikas, kaina.sim.grafikas, kaina.pro.baze: N.Price.summary bazė 122354 ≠ round(N.estimate total) 122254 | – |
| I-KAINA | N.Price.summary pridedamas priedas be pavadinimo (+250 €) | taip | kaina.priedai.ivardyti, kaina.xlsx.priedai: neįvardyti priedai: „“ 250 € | – |
| I-PLOTAS | N.Core.areas.roomArea vienai patalpai +0,5 m² | taip | plotas.pdf, plotas.ifc, plotas.dxf: patalpų žiniaraštis (5/5): nesutampa 30.14; trūksta 29.64; žiniaraščio „Iš viso“ 56,11 ≠ bendrasis 55.61 | – |
| I-KIEKIS | N.Eng.quantities ELE-03 kiekis −1 (dingsta jungiklis) | taip | kiekis.jungikliai: jungikliai: plane 6 vnt. (iš jų baldų sąraše 0), sąmatoje (ELE-03) 5 vnt. | – |
| I-BEKAINOS | N.Core.PriceBook.get(„PAR-01“) → nėra kainos | taip | bekainos.add: kodai be kainos, eilutė tyliai dingo: PAR-01 | žinomas radinys T49: PAR-01 be kainos: sąmatoje eilutės nėra, žymos „Trūksta kainos“ nėra (dingo tyliai) |
| I-NORMOS | N.Struct.check meta išimtį | taip | normos.mutacija: N.Struct.check išimtis → taisyklės „Konstrukcijos – patikrinti konstruktoriui“ būsena „Atitinka“ (turi būti „Nepatikrinta“) | žinomas radinys T43: N.Struct.check išimtis → taisyklės „Konstrukcijos – patikrinti konstruktoriui“ būsena „Atitinka“ (turi būti „Nepatikrinta“) |
| I-BALANSAS | N.estimate: pirmo etapo suma +5 € (eilutės nepakeistos) | taip | balansas.sumos: Σ eilučių 122253.74, Σ etapų 122258.74, Σ m + Σ d 122253.74, total 122253.74 | – |
| I-DETERM | N.estimate: kiekvienas kvietimas grąžina vis kitą sumą (+0,05 €) | taip | determ.kartojimas: du N.estimate kvietimai: 122253.79 ≠ 122253.89 arba skiriasi eilutės | – |
| I-DETERM | N.Core.areas: naudingasis plotas priklauso nuo p.rooms tvarkos (+0,01…0,97 m²) | taip | determ.plotai: sumaišius: naud. 56.09 → 56.56, bendr. 55.61 → 55.61, statyb. 70.72 → 70.72 | – |

## Radiniai TK-3xx

### TK-301. CSV sąmata rodo tik bazinę kainą („Iš viso, €“) be priedų ir be statybos kainos

- Paveikti projektai: 29 (cabin-40, jaukus-80, seimos-100, su-garazu-120, erdvus-120, l-150, su-garazu-180, atriumas-170, …).
- Pavyzdys (cabin-40): CSV „Iš viso, €“ = bazinė 122254 €; statybos kaina 125402 € ir priedai (Darbai, kurių nėra sąmatoje: Sandarumas, sertifikatas, deklaracija 1223 €; Priemonė: Tarpinis sandarumo bandymas n50 611 €; Medžiagų brangimas statybų metu 1314 €) CSV neįvardyti
- Hipotezė: app/js/quantities.js:193 (N.estimateCSV) rašo tik Math.round(est.total); N.Price.summary (bazinė + priedai = statybos kaina), kurį naudoja sąmatos skydelis, PDF ir XLSX, CSV nenaudojamas. Skydelio antraštė „Namo kaina“ = statybos kaina, o CSV „Iš viso, €“ = bazinė – dvi skirtingos sumos panašiu pavadinimu, priedai CSV neįvardyti (T53 principas). Taisymas: CSV santraukoje pridėti N.Price.xlsxRows(PS) eilutes (kaip xlsx.js:134) ir „Iš viso, €“ pervadinti „Bazinė kaina (sąmata), €“. Nepataisyta – kainos santrauka yra S2 (T33) tema.

### TK-302. PDF normų lape naudingasis / bendrasis plotas apvalinamas dukart (103,548 → 103,55 → „103,6 m²“), santraukoje – „103,5 m²“

- Paveikti projektai: 6 (jaukus-80, su-garazu-120, atriumas-170, barn-15, keturslaitis-140, su-kabinetu-garazu).
- Pavyzdys (jaukus-80): PDF normų lape: „Naudingasis plotas“ 103,6 m² ≠ 103.55 (103.548); „Bendrasis plotas“ 103,6 m² ≠ 103.55 (103.548)
- Hipotezė: app/js/norms.js:2184–2185 (pdfPage): plotai imami iš areaRows(p).rows[kind=total].area, kurie jau suapvalinti iki 0,01 (core/areas.js:312 r2), ir dar kartą formatuojami N.fmtN(v, 1). Taisymas: ar.forEach – imti nesuapvalintus A.naud / A.bend / A.gross (arba areaRows grąžinti ir nesuapvalintą reikšmę). Nepataisyta – norms.js šiuo metu keičia N1.

### TK-303. Sąmata priklauso nuo p.rooms ir p.items tvarkos: inžinerinių sistemų kiekiai (kabeliai ELE-40/41/42, vamzdžiai INZ-60…63, ortakiai INZ-72, tranšėjos PAM-04/PAR-06/INZ-81/84) keičiasi sumaišius masyvus

- Paveikti projektai: 29 (cabin-40, jaukus-80, seimos-100, su-garazu-120, erdvus-120, l-150, su-garazu-180, atriumas-170, …).
- Pavyzdys (cabin-40): sumaišius patalpas ir daiktus: suma 122253.74 → 122304.94; etapai mep; kiekiai mep:ELE-41 130 → 127; mep:ELE-42 24 → 21; mep:INZ-60 17.9 → 15.5; mep:INZ-61 11 → 8.6; mep:INZ-63 14.1 → 11.7; mep:INZ-72 29.8 → 28.2 …
- Hipotezė: app/js/engineering.js:150–151 pickRoom() grąžina PIRMĄ tinkamo tipo patalpą pagal p.rooms tvarką (elektros skydo – engineering.js:1015, šilumos šaltinio ir kolektoriaus – :1249, rekuperatoriaus – :1466 vieta), todėl kai name dvi tokio paties tipo patalpos (du koridoriai, dvi vonios), sumaišius patalpas keičiasi trasų pradžia ir ilgiai; daiktų tvarka keičia p.items.find() pasirinkimus (pvz. rekuperatorius – engineering.js:1460) ir godžiai jungiamų taškų (prietaisų, stovų – engineering.js:1376–1420) eilę. Pataisymas – stabilus rūšiavimas (pvz. pagal patalpos plotą / koordinates / id) prieš pickRoom ir taškų jungimą. Netrivialu, nepataisyta.

## Žinomi radiniai (taiso kiti agentai)

- **T56** – polių kiekis sąmatoje (PAM-03, ⌈L/2,2⌉) ≠ pamatų plano brėžinys (kas ≤ 2,5 m kiekvienai sienai) – taiso S5. Pasikartoja: 25; pvz. cabin-40: poliai: sąmatoje PAM-03 15 vnt., pamatų plane 14 vnt..
- **T43** – normų taisyklės neturi 3 būsenų (Atitinka / Neatitinka / Nepatikrinta); patikros klaida tampa „Atitinka“ – diegia N1. Pasikartoja: 30; pvz. cabin-40: 1 iš 38 taisyklių būsena ne iš {Atitinka, Neatitinka, Nepatikrinta, Netaikoma}: Patarimas ×1.
- **T49** – eilutė be kainos tyliai dingsta (estimate.js add(): if (!pr) return) – taiso S2. Pasikartoja: 1; pvz. (mutacija bekainos): PAR-01 be kainos: sąmatoje eilutės nėra, žymos „Trūksta kainos“ nėra (dingo tyliai).

### T56 poliai: sąmata vs pamatų planas (projektas perjungtas į PAM-03)

| Projektas | Sąmata PAM-03, vnt. | Pamatų planas, vnt. |
|---|---:|---:|
| cabin-40 | 15 | 14 |
| jaukus-80 | 20 | 20 |
| seimos-100 | 23 | 20 |
| su-garazu-120 | 26 | 25 |
| erdvus-120 | 25 | 24 |
| l-150 | 30 | 29 |
| su-garazu-180 | 35 | 33 |
| atriumas-170 | 37 | 35 |
| barn-90 | 23 | 22 |
| barn-15 | 21 | 20 |
| mansarda-130 | 21 | 20 |
| klasika-mansarda | 20 | 18 |
| kubas-160 | 20 | 18 |
| dviaukstis-terasa | 23 | 20 |
| su-rusiu | 25 | 28 |
| miesto-3 | 18 | 18 |
| dvibutis | 26 | 24 |
| vila-220 | 32 | 30 |
| keturslaitis-140 | 27 | 26 |
| drugelis-110 | 24 | 22 |
| vienslaitis-100 | 23 | 20 |
| zalias-130 | 25 | 22 |
| skandinaviskas-120 | 28 | 27 |
| dviaukstis-180 | 26 | 26 |
| kompaktiskas-110 | 17 | 16 |
| sodyba-pirtis | 25 | 22 |
| su-kabinetu-garazu | 30 | 29 |
| mini-barn-60 | 18 | 18 |
| pusantro-160 | 28 | 26 |

### TK-303: sąmatos suma prieš ir po p.rooms / p.items sumaišymo

| Projektas | Suma, € | Sumaišius, € | Skirtumas, € | % |
|---|---:|---:|---:|---:|
| cabin-40 | 122253,74 | 122304,94 | 51,2 | 0,04 |
| jaukus-80 | 158901,74 | 158847,44 | -54,3 | -0,03 |
| seimos-100 | 180731,06 | 180750,96 | 19,9 | 0,01 |
| su-garazu-120 | 193867,94 | 193957,54 | 89,6 | 0,05 |
| erdvus-120 | 218864,7 | 218896 | 31,3 | 0,01 |
| l-150 | 245951,35 | 244567,05 | -1384,3 | -0,56 |
| su-garazu-180 | 306758,09 | 304709,14 | -2048,95 | -0,67 |
| atriumas-170 | 257545,48 | 257646,18 | 100,7 | 0,04 |
| barn-90 | 195684,62 | 195676,92 | -7,7 | 0 |
| barn-15 | 248934,93 | 248907,78 | -27,15 | -0,01 |
| mansarda-130 | 243847,68 | 243919,98 | 72,3 | 0,03 |
| klasika-mansarda | 248938,44 | 249010,34 | 71,9 | 0,03 |
| kubas-160 | 280033,69 | 280039,09 | 5,4 | 0 |
| dviaukstis-terasa | 249050,26 | 249071,56 | 21,3 | 0,01 |
| su-rusiu | 305085,69 | 305180,84 | 95,15 | 0,03 |
| miesto-3 | 252464,66 | 252456,26 | -8,4 | 0 |
| dvibutis | 327804,97 | 328403,17 | 598,2 | 0,18 |
| vila-220 | 388283,97 | 388378,62 | 94,65 | 0,02 |
| keturslaitis-140 | 241621,58 | 241702,98 | 81,4 | 0,03 |
| drugelis-110 | 206865,87 | 206866,87 | 1 | 0 |
| vienslaitis-100 | 185874,84 | 185912,14 | 37,3 | 0,02 |
| zalias-130 | 189796,13 | 189829,63 | 33,5 | 0,02 |
| skandinaviskas-120 | 225834,56 | 225880,86 | 46,3 | 0,02 |
| dviaukstis-180 | 292643,33 | 292795,43 | 152,1 | 0,05 |
| kompaktiskas-110 | 187541,86 | 187555,86 | 14 | 0,01 |
| sodyba-pirtis | 214235,5 | 214280,6 | 45,1 | 0,02 |
| su-kabinetu-garazu | 328523,83 | 328474,03 | -49,8 | -0,02 |
| mini-barn-60 | 151246,61 | 151225,41 | -21,2 | -0,01 |
| pusantro-160 | 276452,51 | 276630,51 | 178 | 0,06 |

## Nauji neužregistruoti pažeidimai

Nėra.


## Statinė kodų patikra

- `estimate.js` `add()` kodų: 53, be kainos: nėra.
- Katalogų (N.ITEMS, N.MAT, N.DOOR_TYPES, N.WIN_STYLES, N.WIN_FRAMES, N.ROOF_WIN, N.INSUL_TYPES, N.HEATING) kodai be kainos (informacija; šablonuose naudojami kodai tikrinami kiekviename projekte): nėra.
