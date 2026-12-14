# T34 – perdangos tarpatramis: įspėjimas ir pasiūlymai (agentas S1)

Testuotojo radinys (versija 1797230196-bb8e): pjūvyje A–A gelžbetoninė perdanga remiasi tik išorinėmis sienomis, tarpatramis 16,2 m, vidinės sienos – GK pertvaros, įspėjimo nėra.
Savininko sprendimas: šablonų pertvarų nekeisti – sprendžiama patikra ir pasiūlymais. Testas: `node tests/t34-tarpatramis.js` (įtrauktas į `tests/check.sh`).

## Kodėl įspėjimo nebuvo

GRK-14 patikra (structcheck.js) tikrino tik tarpaukštinę perdangą (kai virš aukšto yra kitas aukštas) ir rodė vieną didžiausią tarpatramį.
Vieno aukšto namuose pjūvis ir mazgas M-6 rodo g/b lubų perdangą po šlaitiniu stogu (plokščiame stoge – g/b stogo plokštę), bet ji nebuvo tikrinama – todėl 21 iš 29 šablonų perspėjimo neturėjo.

## Kas padaryta

**Patikra kiekvienam perdangos laukui** – `app/js/core/structure.js` (`N.Core.Structure`, ARCHITEKTURA-v2 E5; įkeliamas prieš model.js, structcheck.js jį kviečia):
- tikrinamos visos pjūviuose rodomos perdangos: tarpaukštinė, viršutinio aukšto lubų perdanga (be pastogės) ir plokščio stogo g/b plokštė (pastogės sąvaržos – ne);
- atramos: laikančios sienos (`N.isBearingWall`: išorinės, ≥ 15 cm, pažymėtos laikančiomis) ir sijos; kolonos remia sijas; pertvaros perdangos nelaiko;
- tinklelis 40 cm: kiekviename taške laisvas tarpatramis tarp atramų paviršių trumpesne kryptimi; taškai virš ribos jungiami į laukus (nekertant atramų) – vienas radinys laukui;
- ribos – `data/rules/structure/lt-konstrukcijos.json` (= `app/js/struct-data.js`): perdangos pagal tipą ir storį (PER-01 kanalinės 150–320 mm → 5,4–10,8 m; PER-02 medinės sijos 175–250 mm → 3,5–5,0 m), naujos lentelės `beam` (HEB 160–450, GL24h 140×360–200×720), `column` (□100×100×5 su padiniu pamatu), `bearingWall`, `span.mode` (šablonams `warn` su „Pataisyti“, generatoriui `auto`). Visos ribos – su šaltiniu ir žyma TODO-patikrinti (vartotojui – „prielaida – tikslinama“); sijų ribos – rankinis įvertinimas (S355, krovinio plotis ≤ 5 m, ~7 kN/m², įlinkis L/300).

Įspėjimas normų sąraše: **„Tarpatramis 9,6 m > 7,2 m – reikia laikančios sienos, sijos arba kolonos (patikrinti konstruktoriui)“**; tekste – perdanga, abi kryptys („~9,6 m trumpesne kryptimi (kita kryptimi – 16,2 m)“), perdangos tipas ir storis, šaltinis.
Paspaudus radinį – laukas paryškinamas plane (punktyrinis stačiakampis, tarpatramio linija, lauko patalpos) ir 3D; mygtukas „Rodyti pjūvyje“ atidaro pjūvį per lauką tarpatramio kryptimi su paryškinta perdanga ir užrašu (tik programoje, ne PDF).

**Pasiūlymai vienu paspaudimu** („Pataisyti: …“, kiekvienas – vienas `app.commit()`, t. y. vienas atšaukimo žingsnis; sąmata atsinaujina; mygtuke – kainos pokytis). Pasiūlymas rodomas tik jei bandomojoje kopijoje laukas išnyksta ir neatsiranda kitų konstrukcijų radinių:
- a) **laikanti siena** – centriškiausia ir storiausia tinkama vidinė pertvara (iki 3 sienų); keičiasi tik tipas (`p.wallProps[raktas].bearing`), todėl pamatai po ja atsiranda pagal T26, sąmatoje pertvarų m² mažėja, atsiranda „Vidinės laikančios sienos – mūrinės“ (SIE-06), PAM-01 ilgėja; žemesniuose aukštuose ta pačia linija einančios sienos irgi tampa laikančiomis (apkrovos kelias);
- b) **sija** – plieninė HEB per lauką (bandomos abi kryptys, imama pigesnė; virš pertvaros, jei ji arčiau nei 60 cm);
- c) **sija su kolonomis** – mažesnis profilis, kolonos kas ≤ 4,5 m; virš aukštesnio aukšto kolonos tęsiasi iki pamato.
- Sienos skydelyje (pažymėjus vidinę sieną plane) – „Padaryti laikančia siena“ / „Padaryti pertvara (nelaikanti)“.

**Duomenys** (ARCHITEKTURA-v2 E5): sijos ir kolonos – `p.supports` `{id, kind: 'beam'|'column', level, a, b | x, y, product, slab}`, koordinatės absoliučios, ne sienos id. Laikanti vidinė siena – tik `p.wallProps[stabilus raktas].bearing = true` (E3 sienų raktai; pažymimi visi sujungtos sienos raktai); `N.Core.Structure` atramas skaito tik per `N.isBearingWall(w)`. Rytinis tarpinis `p.bearing` `{level, a, b}` – tik migracijos šaltinis (E3 `core/migrate.js` perkelia į wallProps).

**Brėžiniai ir sąmata**: plane (programoje ir brėžinių lape) sijos – punktyru su žyma „S-1 HEB 200, L = … mm“, kolonos – juodi kvadratai „K-1“; laikančios vidinės sienos – mūro štrichuotė plane ir pjūvyje; pjūviuose perkirstos sijos ir kolonos užpildytos, už plokštumos – kontūru (`DR.sectHooks`). Sąmatoje: SIJ-01 (plieninė, m, daugiklis kg/m ÷ 61,3), SIJ-02 (GL24h), KOL-01 (vnt); kainų lentelėje jų nėra – įvertinimas `src: 'est'` su TODO-patikrinti (`app/js/prices.js`).

**PDF ir PP**: radinys yra PDF normų lape ir PP pakete (10 skyrius, „Konstrukcijos – patikrinti konstruktoriui“).

**Generatorius** („Namas pagal norus“): po visų kitų pataisymų `N.Core.Structure.auto(p)` prideda laikančią vidinę sieną (pirmiausia), siją arba siją su kolonomis, kol neliko laukų virš ribos; kortelės aprašyme – „Perdangai: vidinė siena laikanti …“. Biudžeto programose atramų kaina įskaičiuojama jau mažinant plotą pagal biudžetą (bandomoji `auto` kopija, 1 % atsarga), kad variantas su laikančia siena vis dar tilptų į biudžetą. Bandomosios kopijos lengvos (be inžinerijos, be kainos skaičiavimo `auto` režime) – `auto` užima ~0,3 s vienam variantui.

## Testuotojo atvejis (16,6 × 10,0 m, laukas 16,2 × 9,6 m)

| Pasiūlymas | Kiekių pokytis | Sąmata (paskutinio paleidimo; bazė keičiasi kartu su kitų agentų kainų darbais) |
|---|---|---|
| Laikanti siena vietoj pertvaros (16,6 m) | PAM-01 53,2 → 69,8 m; SIE-05 140,6 → 94,1 m²; SIE-06 0 → 46,5 m² | 160 979 → 163 547 € (+2 568) |
| 2 × HEB 400, L = 9,6 m | SIJ-01 20 m | → 171 122 € (+10 143) |
| HEB 200 su 3 kolonomis | SIJ-01 16,6 m, KOL-01 3 vnt. | → 166 275 € (+5 296) |

Kvadratinis 16,6 × 16,6 m namas: „Tarpatramis 16,2 m > 7,2 m“, pasiūlymas – 2 × HEB 200 su 6 kolonomis (+10 605 €).

![Radinys normų sąraše, laukas plane, pasiūlymai](t34/t34-tarpatramis-1-planas.png)
![„Rodyti pjūvyje“: pjūvis per lauką su paryškinta perdanga](t34/t34-tarpatramis-2-pjuvis.png)
![Po pasiūlymo „sija su kolonomis“: sija punktyru ir kolonos plane](t34/t34-tarpatramis-3-sija-kolonos.png)
![Pjūvis su sija ir kolonomis](t34/t34-tarpatramis-4-pjuvis-sija.png)
![Plano lapas su sija ir kolonomis](t34/t34-tarpatramis-5-planas-sija.png)

## 29 šablonai (nekeisti – įspėjimai tikėtini)

Įspėja 25 šablonai, 33 laukai; kiekvienam laukui yra bent vienas pasiūlymas, pirmasis pašalina įspėjimą 33/33. Neįspėja: cabin-40, barn-90, miesto-3, mini-barn-60.

| Šablonas | Aukštas | Perdanga | Tarpatramis | Riba | Pasiūlymai (kainos pokytis) |
|---|---|---|---|---|---|
| jaukus-80 | 1 aukštas | lubų (po stogu) | 8,4 m | ≤ 7,2 m | 2 vidinės sienos – laikančios (16,4 m, +2 567 €)<br>Plieninė sija HEB 360, L = 8,4 m (+4 084 €)<br>Plieninė sija HEB 200 su kolonomis: 2 vnt. (+3 956 €) |
| seimos-100 | 1 aukštas | lubų (po stogu) | 9,2 m | ≤ 7,2 m | 2 vidinės sienos – laikančios (18,8 m, +2 949 €)<br>2 × Plieninė sija HEB 400, L = 9,2 m (+9 731 €)<br>Plieninė sija HEB 200 su kolonomis: 3 vnt. (+4 972 €) |
| su-garazu-120 | 1 aukštas | lubų (po stogu) | 9,2 m | ≤ 7,2 m | 2 vidinės sienos – laikančios (18 m, +2 825 €)<br>2 × Plieninė sija HEB 400, L = 9,2 m (+9 731 €)<br>Plieninė sija HEB 200 su kolonomis: 3 vnt. (+5 613 €) |
| erdvus-120 | 1 aukštas | lubų (po stogu) | 10 m | ≤ 7,2 m | 2 vidinės sienos – laikančios (21 m, +3 299 €)<br>2 × Plieninė sija HEB 450, L = 10 m (+11 639 €)<br>Plieninė sija HEB 200 su kolonomis: 3 vnt. (+5 337 €) |
| l-150 | 1 aukštas | lubų (po stogu) | 13,8 m | ≤ 7,2 m | 2 vidinės sienos – laikančios (22,6 m, +3 557 €)<br>2 × Plieninė sija HEB 400, L = 9,6 m (+10 146 €)<br>Plieninė sija HEB 200 su kolonomis: 3 vnt. (+5 658 €) |
| su-garazu-180 | 1 aukštas | lubų (po stogu) | 10,8 m | ≤ 7,2 m | 3 × Plieninė sija HEB 450, L = 9,2 m (+14 998 €)<br>Plieninė sija HEB 200 su kolonomis: 5 vnt. (+8 740 €) |
| atriumas-170 | 1 aukštas | plokščio stogo | 16 m | ≤ 7,2 m | 3 vidinės sienos – laikančios (27,8 m, +4 361 €)<br>2 × Plieninė sija HEB 400, L = 9,6 m (+10 148 €)<br>2 × Plieninė sija HEB 160 su kolonomis: 4 vnt. (+5 412 €) |
| barn-15 | 1 aukštas | tarpaukštinė | 7,8 m | ≤ 7,2 m | 2 vidinės sienos – laikančios (16,7 m, +2 619 €)<br>Plieninė sija HEB 360, L = 7,8 m (+3 811 €)<br>Plieninė sija HEB 200 su kolonomis: 3 vnt. (+4 877 €) |
| mansarda-130 | 1 aukštas | tarpaukštinė | 9,2 m | ≤ 7,2 m | Laikanti siena vietoj pertvaros (9,6 m, +1 500 €)<br>Plieninė sija HEB 400, L = 9,2 m (+4 871 €)<br>Plieninė sija HEB 200 su kolonomis: 2 vnt. (+3 840 €) |
| klasika-mansarda | 1 aukštas | tarpaukštinė | 9,6 m | ≤ 7,2 m | Laikanti siena vietoj pertvaros (10 m, +1 562 €)<br>Plieninė sija HEB 400, L = 9,6 m (+5 074 €)<br>Plieninė sija HEB 200 su kolonomis: 2 vnt. (+3 719 €) |
| kubas-160 | 1 aukštas | tarpaukštinė | 9,6 m | ≤ 7,2 m | Laikanti siena vietoj pertvaros (10 m, +1 559 €)<br>Plieninė sija HEB 400, L = 9,6 m (+5 073 €)<br>Plieninė sija HEB 200 su kolonomis: 2 vnt. (+3 518 €) |
| kubas-160 | 2 aukštas | plokščio stogo | 9,6 m | ≤ 7,2 m | Plieninė sija HEB 400, L = 9,6 m (+5 073 €)<br>Plieninė sija HEB 200 su kolonomis: 2 vnt. (+4 829 €) |
| dviaukstis-terasa | 1 aukštas | tarpaukštinė | 9,6 m | ≤ 7,2 m | 2 vidinės sienos – laikančios (18,6 m, +2 912 €)<br>Plieninė sija HEB 400, L = 9,6 m (+5 074 €)<br>Plieninė sija HEB 200 su kolonomis: 3 vnt. (+4 896 €) |
| dviaukstis-terasa | 2 aukštas | lubų (po stogu) | 8,2 m | ≤ 7,2 m | Laikanti siena vietoj pertvaros (8,6 m, +1 224 €)<br>Plieninė sija HEB 360, L = 8,2 m (+3 996 €)<br>Plieninė sija HEB 160 su kolonomis: 2 vnt. (+4 017 €) |
| su-rusiu | Rūsys | tarpaukštinė | 9,6 m | ≤ 7,2 m | Laikanti siena vietoj pertvaros (10 m, +0 €)<br>Plieninė sija HEB 400, L = 9,6 m (+5 078 €)<br>Plieninė sija HEB 160 su kolonomis: 2 vnt. (+2 791 €) |
| su-rusiu | 1 aukštas | lubų (po stogu) | 10,2 m | ≤ 7,2 m | 2 vidinės sienos – laikančios (20,6 m, +3 232 €)<br>2 × Plieninė sija HEB 450, L = 10,2 m (+11 875 €)<br>Plieninė sija HEB 200 su kolonomis: 3 vnt. (+6 493 €) |
| dvibutis | 1 aukštas | tarpaukštinė | 9,6 m | ≤ 7,2 m | Laikanti siena vietoj pertvaros (18 m, +2 806 €)<br>2 × Plieninė sija HEB 400, L = 9,6 m (+10 171 €)<br>Plieninė sija HEB 200 su kolonomis: 3 vnt. (+5 589 €) |
| dvibutis | 2 aukštas | lubų (po stogu) | 9,6 m | ≤ 7,2 m | Laikanti siena vietoj pertvaros (18 m, +2 549 €)<br>2 × Plieninė sija HEB 400, L = 9,6 m (+10 171 €)<br>Plieninė sija HEB 200 su kolonomis: 3 vnt. (+7 559 €) |
| vila-220 | 1 aukštas | tarpaukštinė | 10,6 m | ≤ 7,2 m | 3 × Plieninė sija HEB 450, L = 9,3 m (+15 029 €)<br>Plieninė sija HEB 200 su kolonomis: 5 vnt. (+7 946 €) |
| vila-220 | 2 aukštas | plokščio stogo | 10,6 m | ≤ 7,2 m | 2 × Plieninė sija HEB 450, L = 10,6 m (+12 342 €)<br>Plieninė sija HEB 200 su kolonomis: 3 vnt. (+7 356 €) |
| keturslaitis-140 | 1 aukštas | lubų (po stogu) | 10,4 m | ≤ 7,2 m | 2 vidinės sienos – laikančios (22,4 m, +3 526 €)<br>2 × Plieninė sija HEB 450, L = 10,4 m (+12 087 €)<br>Plieninė sija HEB 200 su kolonomis: 3 vnt. (+5 577 €) |
| drugelis-110 | 1 aukštas | lubų (po stogu) | 9 m | ≤ 7,2 m | 2 vidinės sienos – laikančios (19,2 m, +3 000 €)<br>2 × Plieninė sija HEB 400, L = 9 m (+9 529 €)<br>Plieninė sija HEB 200 su kolonomis: 3 vnt. (+5 173 €) |
| vienslaitis-100 | 1 aukštas | lubų (po stogu) | 9 m | ≤ 7,2 m | 2 vidinės sienos – laikančios (18,6 m, +2 921 €)<br>2 × Plieninė sija HEB 400, L = 9 m (+9 527 €)<br>Plieninė sija HEB 200 su kolonomis: 3 vnt. (+4 972 €) |
| zalias-130 | 1 aukštas | plokščio stogo | 9,6 m | ≤ 7,2 m | 2 vidinės sienos – laikančios (21 m, +3 281 €)<br>2 × Plieninė sija HEB 400, L = 9,6 m (+10 142 €)<br>Plieninė sija HEB 200 su kolonomis: 3 vnt. (+5 416 €) |
| skandinaviskas-120 | 1 aukštas | lubų (po stogu) | 13,4 m | ≤ 7,2 m | 2 vidinės sienos – laikančios (20 m, +3 133 €)<br>2 × Plieninė sija HEB 400, L = 9,2 m (+9 738 €)<br>Plieninė sija HEB 200 su kolonomis: 3 vnt. (+5 256 €) |
| dviaukstis-180 | 1 aukštas | tarpaukštinė | 10,2 m | ≤ 7,2 m | 2 vidinės sienos – laikančios (18,2 m, +2 851 €)<br>2 × Plieninė sija HEB 450, L = 10,2 m (+11 881 €)<br>Plieninė sija HEB 200 su kolonomis: 3 vnt. (+5 584 €) |
| dviaukstis-180 | 2 aukštas | lubų (po stogu) | 10,2 m | ≤ 7,2 m | Plieninė sija HEB 450, L = 10,2 m (+5 941 €)<br>Plieninė sija HEB 160 su kolonomis: 3 vnt. (+5 892 €) |
| kompaktiskas-110 | 1 aukštas | tarpaukštinė | 8,2 m | ≤ 7,2 m | Laikanti siena vietoj pertvaros (8,6 m, +1 353 €)<br>Plieninė sija HEB 360, L = 8,2 m (+3 992 €)<br>Plieninė sija HEB 160 su kolonomis: 2 vnt. (+2 648 €) |
| kompaktiskas-110 | 2 aukštas | lubų (po stogu) | 8,2 m | ≤ 7,2 m | Plieninė sija HEB 360, L = 8,2 m (+3 992 €)<br>Plieninė sija HEB 160 su kolonomis: 2 vnt. (+3 959 €) |
| sodyba-pirtis | 1 aukštas | lubų (po stogu) | 9,4 m | ≤ 7,2 m | 2 vidinės sienos – laikančios (20,4 m, +3 196 €)<br>2 × Plieninė sija HEB 400, L = 9,4 m (+9 939 €)<br>Plieninė sija HEB 200 su kolonomis: 3 vnt. (+5 375 €) |
| su-kabinetu-garazu | 1 aukštas | tarpaukštinė | 10 m | ≤ 7,2 m | 2 vidinės sienos – laikančios (19,4 m, +3 051 €)<br>2 × Plieninė sija HEB 450, L = 10 m (+11 666 €)<br>Plieninė sija HEB 200 su kolonomis: 4 vnt. (+7 009 €) |
| su-kabinetu-garazu | 2 aukštas | lubų (po stogu) | 10 m | ≤ 7,2 m | 2 × Plieninė sija HEB 450, L = 10 m (+11 666 €)<br>Plieninė sija HEB 200 su kolonomis: 3 vnt. (+7 075 €) |
| pusantro-160 | 1 aukštas | tarpaukštinė | 13,4 m | ≤ 7,2 m | 3 vidinės sienos – laikančios (21,2 m, +3 315 €)<br>Plieninė sija HEB 400, L = 9,6 m (+5 078 €)<br>Plieninė sija HEB 160 su kolonomis: 2 vnt. (+2 708 €) |

## Generatorius: 10 programų × 3 variantai

0 įspėjimų „Tarpatramis > …“ (30/30 variantų); laikanti vidinė siena – 22 variantuose, sija – 7, be papildomų atramų – 5 (tarpatramis jau ≤ ribos).

| Programa | Variantas | Pridėta | Įspėjimų |
|---|---|---|---|
| 1 | compact-1 | bear | 0 |
| 1 | L-1 | bear | 0 |
| 1 | row-1 | — | 0 |
| 2 | compact-1 | bear | 0 |
| 2 | L-1 | bear | 0 |
| 2 | row-1 | — | 0 |
| 3 | compact-1 | bear | 0 |
| 3 | L-1 | bear | 0 |
| 3 | compact-2 | bear,beam | 0 |
| 4 | compact-1 | bear | 0 |
| 4 | L-1 | bear | 0 |
| 4 | wing-1 | bear | 0 |
| 5 | compact-1.5 | bear | 0 |
| 5 | L-1.5 | bear | 0 |
| 5 | split-1.5 | bear | 0 |
| 6 | compact-2 | bear | 0 |
| 6 | L-2 | bear | 0 |
| 6 | wing-2 | bear | 0 |
| 7 | compact-1 | bear | 0 |
| 7 | L-1 | beam | 0 |
| 7 | wing-1 | beam | 0 |
| 8 | compact-2 | bear,beam | 0 |
| 8 | L-2 | bear,beam | 0 |
| 8 | wing-2 | bear,beam | 0 |
| 9 | compact-2 | — | 0 |
| 9 | L-2 | — | 0 |
| 9 | compact-1.5 | — | 0 |
| 10 | compact-1 | bear | 0 |
| 10 | L-1 | bear | 0 |
| 10 | wing-1 | beam | 0 |

## Failai

- Nauja: `app/js/core/structure.js` (skaičiavimai), `app/js/tarpatramis.js` (UI: mygtukai, planas, pjūviai, sienos skydelis), `tests/t34-tarpatramis.js`.
- Pakeista: `app/js/structcheck.js` (2 dalis → N.Core.Structure), `app/js/model.js` (`N.onBearLine`; laisvų sienų `bearing` perkeliamas į levelGeom), `app/js/estimate.js` (laikančios vidinės – SIE-06, sijos ir kolonos), `app/js/prices.js` (SIJ-01, SIJ-02, KOL-01), `app/js/drawings.js` (`DR.sectHooks`, laikančių vidinių sienų užpildas), `app/js/drawings-ui.js` (`hi: true`), `app/js/plan2d.js` (sluoksnis), `app/js/norms.js` (pasiūlymų mygtukai ir paspaudimai), `app/js/app.js` (sienos skydelis), `app/js/generator.js` (auto, atramų kaina biudžete), `app/js/i18n-en.js` (48 EN eilutės), `app/index.html`, `data/rules/structure/lt-konstrukcijos.json` + `app/js/struct-data.js`, `tests/konstrukcijos.js` (tarpatramio atvejai skaičiuoja tik tarpaukštinę perdangą – dabar tikrinamos ir lubos).

## Auksiniai vaizdai

`node tests/golden.js --check`: sąmatos sumos nepakito (0,00 %) visuose 29 šablonuose; pasikeitė tik konstrukcijų radinių kodai 21 šablone (nauji `str-span` viršutinėms perdangoms). Įrašyta `docs/golden-changes.md` (21 eilutė, T34), perrašyta `node tests/golden.js --write`, po to `--check` – 29/29.

## Atviri klausimai

- Viršutinio aukšto lubų g/b perdanga brėžiama pjūvyje ir mazge M-6, bet sąmatoje eilutės neturi (PER-* skaičiuojama tik po aukštesniu aukštu) – kiekių ir brėžinių neatitikimas, ne T34 dalis; siūlau E4/E5 etape.
- Laikanti vidinė siena lieka plano storio (12 cm, silikatiniai blokeliai 115–120 mm); storio keitimas pakeistų grynuosius plotus (norms.js netArea naudoja settings.intWall) – sprendžiama E3 (stabilios sienos su sluoksniais). Tekste: „storį tikslina konstruktorius“.
- Sijos ir kolonos 3D vaizde nerodomos (tik plane, pjūviuose ir sąmatoje); BOM (quantities.js) SIJ/KOL medžiagų išskaidymo neturi.
- Kai kuriuose generuotuose 2 aukštų variantuose lieka GRK-14 „Laikanti siena be atramos apačioje“ (str-offset) – buvo ir be T34 (patikrinta išjungus `auto`).
- Sijų ir kolonų ribos ir kainos – įvertinimas (TODO-patikrinti), turi patvirtinti konstruktorius ir kainų pokalbis.
