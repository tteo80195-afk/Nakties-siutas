# „Pastatyk savo pirmą namą“ – vedlio patikra (CED-32)

Sugeneruota: 2026-12-13 23:37 · `node tests/misija.js`

Vedlys: 9 žingsniai paprasta kalba (sklypas → kambariai → durys → langai → stogas → apdaila → kaina → 3D pasivaikščiojimas → PDF), be taškų ir lygių.
Kiekvieno žingsnio atlikimas atpažįstamas iš projekto būsenos (tikrinama kas 0,6 s), reikiamas mygtukas paryškinamas pulsuojančiu rėmeliu. Galima praleisti, grįžti, užverti („×“ – tęsti vėliau);
būsena saugoma localStorage („nk-mission“). Pasiūlymas – pradžios ekrane ir meniu „Projektas“ → „Pastatyk savo pirmą namą (gidas)“. Jei 2 žingsnyje renkamasi šabloną, 1 žingsnio sklypo dydis perkeliamas.

## Automatinis naujoko perėjimas

Pasiūlymas pradžios ekrane matomas: taip. Iš viso: **14 veiksmai** (spustelėjimai ir įvedimai), **63.4 s** (įskaitant PDF su 4 vaizdais programiniu WebGL).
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
| pradėta | 4.3 | 1 | 0 |
| 1 sklypas | 7.0 | 3 | 1 |
| 2 kambariai (+3 durys, 4 langai – jau yra šablone) | 14.8 | 5 | 2 |
| 5 stogas | 18.6 | 7 | 5 |
| 6 apdaila | 20.3 | 8 | 6 |
| 7 kaina | 21.6 | 9 | 7 |
| 8 pasivaikščiojimas | 29.0 | 10 | 8 |
| 9 PDF | 63.3 | 14 | 9 |

Paskutinė kortelė: „Pastatyk savo pirmą namą / × / Jūsų pirmasis namas paruoštas! / Per 1 min. nupiešėte namą, pamatėte jo kainą, pasivaikščiojote 3D ir atsisiuntėte pristatymą. Viską galite keisti toliau – kaina ir brėžiniai atsinaujins patys. / Baigti“

## Tęsimas, praleidimas, užvėrimas

- Perkrovus puslapį su išsaugota būsena (5 žingsnis) kortelė atsidaro ten pat: „Pastatyk savo pirmą namą · 5 iš 9 | × | Stogas | “.
- „Praleisti“ → žingsnis 6 (laukta 6).
- „×“ (tęsti vėliau) → kortelė paslėpta, būsena on=false.

## Dar nepadaryta

- Žmonių bandymas (5 naujokai) – laukia; įrašyta „Ryte savininkui“. Automatinis perėjimas parodo tik, kad kelias veikia ir kiek veiksmų minimaliai reikia, ne ar tekstai suprantami.
- Naujokas, kuris piešia kambarius pats (be šablono), atliks daugiau veiksmų: 3 kambariai, 2 durys, 3 langai ≈ 10–14 papildomų veiksmų.

**Rezultatas: vedlys baigtas, klaidų 0.**
