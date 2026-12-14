# „Pastatyk savo pirmą namą“ – vedlio patikra (CED-32)

Sugeneruota: 2026-12-14 09:52 · `node tests/misija.js`

Vedlys (pirmo paleidimo gidas): 10 žingsnių paprasta kalba (sveiki → nuo ko pradėti → sklypas → sienos → kambariai → langai ir durys → stogas ir 3D → perspėjimai → kaina ir statyba → paketas statybininkui), be taškų ir lygių. 4–6 žingsniai laukia veiksmo (yra „Parodyk už mane“).
Kiekvieno žingsnio atlikimas atpažįstamas iš projekto būsenos (tikrinama kas 0,6 s), reikiamas mygtukas paryškinamas pulsuojančiu rėmeliu. Galima praleisti, grįžti, užverti („×“ – tęsti vėliau);
būsena saugoma localStorage („nk-mission“). Pasiūlymas – pradžios ekrane, meniu „Projektas“ → „Pirmo paleidimo gidas“ ir „Pagalba“ → „Pirmo paleidimo gidas“. Enter – toliau, Esc – praleisti gidą.

## Automatinis naujoko perėjimas

Pasiūlymas pradžios ekrane matomas: taip. Iš viso: **16 veiksmai** (spustelėjimai ir įvedimai), **115.3 s** (įskaitant PDF su 4 vaizdais programiniu WebGL).
Baigta: taip; atlikta 10 iš 10, praleista 0. PDF atsisiųstas: ne.

| # | Veiksmas | Spaudžiama | Tuo metu paryškinta |
|---|---|---|---|
| 1 | Pradėti gidą pradžios ekrane | `#start [data-msgo="start"]` | – |
| 2 | „Toliau“ (sveiki) | `#mission [data-ms="ok"]` | – |
| 3 | Pasirenka „Šeimos namas“ | `#start [data-tpl="seimos-100"]` | #st-tpl |
| 4 | Sklypo plotis 25 m | `#f-sw = 25` | – |
| 5 | Nubrėžia kambarį (4 sienos) | `tempimas plane` | tool room |
| 6 | „Toliau“ (sienos nubrėžtos) | `#mission [data-ms="ok"]:not([disabled])` | tool room |
| 7 | Spustelėja kambarį | `plane` | – |
| 8 | „Toliau“ (kambarys pasirinktas) | `#mission [data-ms="ok"]:not([disabled])` | types |
| 9 | „Parodyk už mane“ (langas) | `#mission [data-ms="demo"]` | tool window |
| 10 | „Toliau“ (langas įdėtas) | `#mission [data-ms="ok"]:not([disabled])` | tool window |
| 11 | Keturšlaitis stogas | `#pb [data-roof="hip"]` | rt |
| 12 | „Toliau“ (perspėjimai) | `#mission [data-ms="ok"]` | #pb |
| 13 | „Toliau“ (kaina ir statyba) | `#mission [data-ms="ok"]` | tab build |
| 14 | „Atsisiųsti PDF“ | `#menu [data-m="pdf"]` | menu pdf |
| 15 | „Pristatymas klientui“ | `#pdf-kind [data-k="client"]` | #mbtn |
| 16 | „Kurti PDF“ | `#dlg button[value="ok"]` | #mbtn |

| Etapas | Laikas nuo pradžios, s | Veiksmų | Dabartinis žingsnis (0–10) |
|---|---|---|---|
| pradėta | 3.8 | 1 | 0 |
| 2 pasirinktas šablonas | 7.4 | 3 | 2 |
| 3 sklypas | 8.8 | 4 | 3 |
| 4 sienos | 12.8 | 6 | 4 |
| 5 kambariai | 15.6 | 8 | 5 |
| 6 langai ir durys | 19.8 | 10 | 6 |
| 7 stogas | 21.2 | 11 | 7 |
| 8 perspėjimai | 22.7 | 12 | 8 |
| 9 kaina | 23.5 | 13 | 9 |
| 10 PDF | 115.1 | 16 | 10 |

Paskutinė kortelė: „Pirmo paleidimo gidas / × / Jūsų pirmasis namas paruoštas! / Per 1 min. susikūrėte namą, pamatėte jo kainą ir sužinojote, kaip atsisiųsti paketą statybininkui. Viską galite keisti toliau – kaina ir brėžiniai atsinaujins patys. / Baigti“

## Tęsimas, praleidimas, užvėrimas

- Perkrovus puslapį su išsaugota būsena (5 žingsnis) kortelė atsidaro ten pat: „Pirmo paleidimo gidas · 5 iš 10 | × | Kambariai | “.
- „Praleisti“ → žingsnis 6 (laukta 6).
- „×“ (tęsti vėliau) → kortelė paslėpta, būsena on=false.

## T8: „Atidaryti“ kiekviename žingsnyje ir kortelės vieta

Testuotojo radinys T8: žingsniai liepė atidaryti skiltį, bet jos neatidarydavo; „Kaina“ turėjo tik „Praleisti“ ir „Atgal“; kortelė uždengdavo „Nubraižykite pirmą kambarį“ ir pradžios ekraną.
Dabar kiekvienas žingsnis turi „Atidaryti …“ (perjungia skiltį ar įrankį, paslenka iki valdiklio, paryškina jį), o kortelė dedama automatiškai ten, kur neuždengia paryškinto valdiklio, tuščio plano kortelės, įrankių ir 3D mygtukų (pirmiausia 3D lango apatinis kampas). Pradžios ekrane kortelė – apačioje, ekranas gauna tiek pat vietos.

| Žingsnis | Būsena | Patikra |
|---|---|---|
| welcome | OK | po „Atidaryti“: skiltis plan, įrankis select; paryškinta —; kortelė uždengia paryškintą: ne, tuščio plano kortelę: ne; kortelė [340,663,1100,890] |
| start (pradžios ekranas) | OK | kortelė apačioje: taip, ekrano paraštė apačioje 232 px ≥ kortelės 208 px |
| start | OK | po „Atidaryti“: skiltis plan, įrankis select; paryškinta #st-tpl (matoma); kortelė uždengia paryškintą: ne, tuščio plano kortelę: ne; kortelė [340,682,1100,890] |
| site | OK | po „Atidaryti“: skiltis ext, įrankis select; paryškinta #f-sw (matoma); kortelė uždengia paryškintą: ne, tuščio plano kortelę: ne; kortelė [637,591,967,878] |
| walls | OK | po „Atidaryti“: skiltis plan, įrankis room; paryškinta tool room (matoma); kortelė uždengia paryškintą: ne, tuščio plano kortelę: ne; kortelė [637,531,967,878] |
| rooms | OK | po „Atidaryti“: skiltis plan, įrankis select; paryškinta #svg (matoma); kortelė uždengia paryškintą: ne, tuščio plano kortelę: ne; kortelė [637,551,967,878] |
| openings | OK | po „Atidaryti“: skiltis plan, įrankis window; paryškinta tool window (matoma); kortelė uždengia paryškintą: ne, tuščio plano kortelę: ne; kortelė [637,551,967,878] |
| roof | OK | po „Atidaryti“: skiltis ext, įrankis select; paryškinta rt (matoma); kortelė uždengia paryškintą: ne, tuščio plano kortelę: ne; kortelė [637,571,967,878] |
| warnings | OK | po „Atidaryti“: skiltis cost, įrankis select; paryškinta #pb (matoma); kortelė uždengia paryškintą: ne, tuščio plano kortelę: ne; kortelė [637,571,967,878] |
| price | OK | po „Atidaryti“: skiltis cost, įrankis select; paryškinta tab build (matoma); kortelė uždengia paryškintą: ne, tuščio plano kortelę: ne; kortelė [637,591,967,878] |
| pdf | OK | po „Atidaryti“: skiltis cost, įrankis select, meniu atidarytas; paryškinta menu pdf (matoma); kortelė uždengia paryškintą: ne, tuščio plano kortelę: ne; kortelė [637,571,967,878] |

Ekrano nuotraukos: misija-t8-pradzia.png, misija-t8-site.png, misija-t8-walls.png, misija-t8-roof.png.

## Dar nepadaryta

- Žmonių bandymas (5 naujokai) – laukia; įrašyta „Ryte savininkui“. Automatinis perėjimas parodo tik, kad kelias veikia ir kiek veiksmų minimaliai reikia, ne ar tekstai suprantami.
- Naujokas, kuris piešia kambarius pats (be šablono), atliks daugiau veiksmų: 3 kambariai, 2 durys, 3 langai ≈ 10–14 papildomų veiksmų.

**KLAIDŲ: 3**

PAGEERR: Cannot read properties of undefined (reading 'classOf')
PAGEERR: Cannot read properties of undefined (reading 'classOf')
ERR pjūvio papildinys TypeError: S.allBeams is not a function
    at sectHook (http://localhost:45193/js/tarpatramis.js:73:7)
    at http://localhost:45193/js/drawings.js:2694:62
    at Array.forEach (<anonymous>)
    at build (http://localhost:45193/js/drawings.js:2694:39)
    at DR.primsFor (http://localhost:45193/js/drawings.js:2875:12)
    at cutPolys (http://localhost:45193/js/persp-section.js:19:30)
    at PS.render (http://localhost:45193/js/persp-section.js:128:19)
    at renders (http://localhost:45193/js/pdf-client.js:90:45)
    at async N.exportClientPDF (http://localhost:45193/js/pdf-client.js:217:15)
    at async N.exportPDF (http://localhost:45193/js/mission.js:355:53)
