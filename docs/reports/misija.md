# „Pastatyk savo pirmą namą“ – vedlio patikra (CED-32)

Sugeneruota: 2026-12-14 00:52 · `node tests/misija.js`

Vedlys: 9 žingsniai paprasta kalba (sklypas → kambariai → durys → langai → stogas → apdaila → kaina → 3D pasivaikščiojimas → PDF), be taškų ir lygių.
Kiekvieno žingsnio atlikimas atpažįstamas iš projekto būsenos (tikrinama kas 0,6 s), reikiamas mygtukas paryškinamas pulsuojančiu rėmeliu. Galima praleisti, grįžti, užverti („×“ – tęsti vėliau);
būsena saugoma localStorage („nk-mission“). Pasiūlymas – pradžios ekrane ir meniu „Projektas“ → „Pastatyk savo pirmą namą (gidas)“. Jei 2 žingsnyje renkamasi šabloną, 1 žingsnio sklypo dydis perkeliamas.

## Automatinis naujoko perėjimas

Pasiūlymas pradžios ekrane matomas: taip. Iš viso: **14 veiksmai** (spustelėjimai ir įvedimai), **69.4 s** (įskaitant PDF su 4 vaizdais programiniu WebGL).
Baigta: taip; atlikta 9 iš 9, praleista 0. PDF atsisiųstas: taip (download).

| # | Veiksmas | Spaudžiama | Tuo metu paryškinta |
|---|---|---|---|
| 1 | Pradėti gidą pradžios ekrane | `#start [data-msgo="start"]` | – |
| 2 | Atidaro „Išorė ir aplinka“ (paryškinta) | `#steps [data-step="ext"]` | tab ext |
| 3 | Sklypo plotis 25 m | `#f-sw = 25` | – |
| 4 | „Rinktis paruoštą namą“ | `#mission [data-ms="btn"]` | – |
| 5 | Pasirenka „Šeimos namas“ | `#start [data-tpl="seimos-100"]` | tc |
| 6 | Atidaro „Išorė ir aplinka“ | `#steps [data-step="ext"]` | tc |
| 7 | Keturšlaitis stogas | `#pb [data-roof="hip"]` | rt |
| 8 | Kita fasado apdaila | `#pb [data-facade="fac-plaster-white"]` | swb |
| 9 | Atidaro „Sąmata“ | `#steps [data-step="cost"]` | tab cost |
| 10 | „Vaikščioti“ | `#v3walk` | #v3walk |
| 11 | Meniu „Projektas“ | `#mbtn` | #mbtn |
| 12 | „Atsisiųsti PDF“ | `#menu [data-m="pdf"]` | menu pdf |
| 13 | „Pristatymas klientui“ | `#pdf-kind [data-k="client"]` | #mbtn |
| 14 | „Kurti PDF“ | `#dlg button[value="ok"]` | #mbtn |

| Etapas | Laikas nuo pradžios, s | Veiksmų | Dabartinis žingsnis (0–9) |
|---|---|---|---|
| pradėta | 3.0 | 1 | 0 |
| 1 sklypas | 5.3 | 3 | 1 |
| 2 kambariai (+3 durys, 4 langai – jau yra šablone) | 13.2 | 5 | 3 |
| 5 stogas | 17.4 | 7 | 5 |
| 6 apdaila | 19.0 | 8 | 6 |
| 7 kaina | 20.4 | 9 | 7 |
| 8 pasivaikščiojimas | 23.7 | 10 | 8 |
| 9 PDF | 69.1 | 14 | 9 |

Paskutinė kortelė: „Pastatyk savo pirmą namą / × / Jūsų pirmasis namas paruoštas! / Per 1 min. nupiešėte namą, pamatėte jo kainą, pasivaikščiojote 3D ir atsisiuntėte pristatymą. Viską galite keisti toliau – kaina ir brėžiniai atsinaujins patys. / Baigti“

## Tęsimas, praleidimas, užvėrimas

- Perkrovus puslapį su išsaugota būsena (5 žingsnis) kortelė atsidaro ten pat: „Pastatyk savo pirmą namą · 5 iš 9 | × | Stogas | “.
- „Praleisti“ → žingsnis 6 (laukta 6).
- „×“ (tęsti vėliau) → kortelė paslėpta, būsena on=false.

## T8: „Atidaryti“ kiekviename žingsnyje ir kortelės vieta

Testuotojo radinys T8: žingsniai liepė atidaryti skiltį, bet jos neatidarydavo; „Kaina“ turėjo tik „Praleisti“ ir „Atgal“; kortelė uždengdavo „Nubraižykite pirmą kambarį“ ir pradžios ekraną.
Dabar kiekvienas žingsnis turi „Atidaryti …“ (perjungia skiltį ar įrankį, paslenka iki valdiklio, paryškina jį), o kortelė dedama automatiškai ten, kur neuždengia paryškinto valdiklio, tuščio plano kortelės, įrankių ir 3D mygtukų (pirmiausia 3D lango apatinis kampas). Pradžios ekrane kortelė – apačioje, ekranas gauna tiek pat vietos.

| Žingsnis | Būsena | Patikra |
|---|---|---|
| site | OK | po „Atidaryti“: skiltis ext, įrankis select; paryškinta #f-sw (matoma); kortelė uždengia paryškintą: ne, tuščio plano kortelę: ne; kortelė [637,640,967,878] |
| rooms (pradžios ekranas) | OK | kortelė apačioje: taip, ekrano paraštė apačioje 230 px ≥ kortelės 206 px |
| rooms | OK | po „Atidaryti“: skiltis plan, įrankis room; paryškinta tool room (matoma); kortelė uždengia paryškintą: ne, tuščio plano kortelę: ne; kortelė [637,553,967,878] |
| doors | OK | po „Atidaryti“: skiltis plan, įrankis door; paryškinta tool door (matoma); kortelė uždengia paryškintą: ne, tuščio plano kortelę: ne; kortelė [637,613,967,878] |
| windows | OK | po „Atidaryti“: skiltis plan, įrankis window; paryškinta tool window (matoma); kortelė uždengia paryškintą: ne, tuščio plano kortelę: ne; kortelė [637,613,967,878] |
| roof | OK | po „Atidaryti“: skiltis ext, įrankis select; paryškinta rt (matoma); kortelė uždengia paryškintą: ne, tuščio plano kortelę: ne; kortelė [637,613,967,878] |
| finish | OK | po „Atidaryti“: skiltis ext, įrankis select; paryškinta facade (matoma); kortelė uždengia paryškintą: ne, tuščio plano kortelę: ne; kortelė [637,613,967,878] |
| price | OK | po „Atidaryti“: skiltis cost, įrankis select; paryškinta tab cost (matoma); kortelė uždengia paryškintą: ne, tuščio plano kortelę: ne; kortelė [637,632,967,878] |
| walk | OK | po „Atidaryti“: skiltis cost, įrankis select, vaikščiojama; paryškinta #mbtn (matoma); kortelė uždengia paryškintą: ne, tuščio plano kortelę: ne; kortelė [1100,684,1430,890] |
| pdf | OK | po „Atidaryti“: skiltis cost, įrankis select, meniu atidarytas; paryškinta menu pdf (matoma); kortelė uždengia paryškintą: ne, tuščio plano kortelę: ne; kortelė [637,672,967,878] |

Ekrano nuotraukos: misija-t8-pradzia.png, misija-t8-site.png, misija-t8-rooms.png, misija-t8-roof.png.

## Dar nepadaryta

- Žmonių bandymas (5 naujokai) – laukia; įrašyta „Ryte savininkui“. Automatinis perėjimas parodo tik, kad kelias veikia ir kiek veiksmų minimaliai reikia, ne ar tekstai suprantami.
- Naujokas, kuris piešia kambarius pats (be šablono), atliks daugiau veiksmų: 3 kambariai, 2 durys, 3 langai ≈ 10–14 papildomų veiksmų.

**Rezultatas: vedlys baigtas, klaidų 0.**
