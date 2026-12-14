# T33 – viena kaina, € dokumentuose, T41 – trukmės apvalinimas (agentas S2)

Data: 2026-12-14 · Testas: `node tests/t33-viena-kaina.js` (įtrauktas į check.sh)

## Problema (T33)

Testuotojas matė keturis skirtingus skaičius be paaiškinimo: sąmatoje 204 695, „Statybos“ skiltyje „visa kaina“ 211 809,
P50 213 904, PDF „205 000 € ±10 %“ ir „184–225 tūkst. €“. Priežastys:

| Rodinys | Iš kur buvo imama |
|---|---|
| Sąmatos skydelis | `est.total` (sąmatos suma) |
| „Statybos“ – „visa kaina“ | `plan.cost` – grafiko kaina su sertifikatais, priemonėmis, žiemos darbais, šildymu, brangimu (niekur nepaaiškinta) |
| P50 / P90 | Monte Karlo kaina su rizikomis |
| Kliento PDF | `est.total`, suapvalinta iki tūkstančio, ±10 % (fiksuota taisyklė, nesusijusi su GRK-06) |
| Pilnas PDF, XLSX, pasiūlymas | `est.total` |

## Sprendimas: `N.Price.summary(p)` (app/js/core/price-summary.js)

Viena funkcija grąžina:

- **base** – bazinė kaina = sąmatos suma (`Math.round(N.estimate(p).total)`);
- **adds** – pavadinti priedai su sumomis, iš to paties grafiko kaip „Statybos“ skiltis (`N.Schedule`, 2 modelis, be netikėtumų,
  projekto pradžios mėnuo ir pasirinktos priemonės): darbai, kurių nėra sąmatoje (sandarumas, sertifikatas, deklaracija),
  kiekviena pasirinkta rizikų mažinimo priemonė atskirai (`ctx.mitAdd` – schedule.js dabar užrašo, kiek kiekviena priemonė iš tikrųjų pridėjo),
  žiemos priemonės, laikinas šildymas, medžiagų brangimas statybų metu, (jei geologija neužsakyta – minusas);
- **total** – statybos kaina = **base + Σ adds tiksliai** = „Statybos“ etapų kainų suma (tiek sumokama statybų žaidime be netikėtumų).
  Kiekvienas priedas apvalinamas iki euro, apvalinimo likutis (0–2 €) priskiriamas didžiausiam priedui;
- **p50 / p90** – Monte Karlo (500 scenarijų su rizikomis R1–R12) kainos; į statybos kainą neįskaičiuotos, rodomos kaip intervalas;
- **unc** – GRK-06 (`N.PriceUnc`): nepatikrintų kainų intervalas −a…+b % ir siūlomas rezervas; rodomas atskirai, „į kainą neįskaičiuotas“;
- `{cp}` – kainos perskaičiavimas (statybininko kaina užsakovui): taikomas kiekvienai sumai, tapatybė išlieka.

Pagalbinės: `eqText` („Bazinė kaina 180 689 € + priedai 5 842 € = 186 531 €“), `rangeText`, `uncText`, `html`, `xlsxRows`.

### Kur naudojama

| Rodinys | Kas rodoma |
|---|---|
| Sąmatos skydelis (app.js) | didelis skaičius – statybos kaina; blokas: bazinė, priedai, statybos kaina, P50/P90; kaina už m² – bazinė |
| Plano skydelis „Kaina dabar“ | pervadinta „Bazinė kaina dabar“ (sąmatos suma; MC kiekvienam pakeitimui neskaičiuojamas) |
| „Statybos“ skydelis (simui.js) | KPI „statybos kaina“ = total, P50/P90 kortelės = p50/p90, tas pats blokas su rezervu |
| Kliento PDF (pdf-client.js) | viršelis „Statybos kaina“; kainos blokas: total, „bazinė + priedai“, P50 · P90, bazinė €/m², trukmė; po bloku – priedų sąrašas ir rezervas. „±10 %“ ir „tūkst. €“ pašalinta |
| Pilnas PDF (export.js) | viršelio KPI, suvestinė (bazinė, priedai, statybos kaina, P50/P90), etapų išnaša, sąmatos pabaiga: bazinė → priedai → statybos kaina → P50/P90 → rezervas |
| Statybininko pasiūlymas (export.js, pro.js) | etapų lentelė = bazinė, po jos priedai ir statybos kaina; vidinėje kalkuliacijoje – savikaina ir kaina užsakovui; skydelyje „statybos kaina užsakovui“ |
| XLSX | „Santrauka“: eilutė „bazinė + priedai“, kiekvienas priedas, statybos kaina, P50, P90, rezervas; „Etapai“ – tas pats grafikas (dabar su naudotojo darbų tvarka) |

Variantų palyginimas (pro.js) ir šablonų kortelės lieka bazinėmis kainomis – stulpelis pervadintas „Bazinė kaina užsakovui“.

## Pavyzdys (testas, 3 šablonai, pradžia 2026-12-14)

| Šablonas | Bazinė | Ne sąmatoje | n50 bandymas | Šildymas | Brangimas | **Statybos kaina** | P50 | P90 | Rezervas |
|---|---|---|---|---|---|---|---|---|---|
| seimos-100 | 180 689 | 1 807 | 903 | 889 | 2 243 | **186 531** | 188 639 | 194 989 | 9 % · 16 262 |
| su-garazu-120 | 193 824 | 1 938 | 969 | 808 | 2 387 | **199 926** | 201 772 | 208 801 | 9 % · 17 444 |
| kubas-160 | 279 994 | 2 800 | 1 400 | 4 378 | 4 343 | **292 915** | 295 737 | 302 535 | 11 % · 30 799 |

Pradžia lapkritį su žiemos priemonėmis (kubas-160): + žiemos priemonės 2 750 € (atskira eilutė), „Statybos“ KPI = 290 570 € = total.

![Sąmatos skydelis](t33/samata.png) ![„Statybos“ skydelis](t33/statyba.png)

![Kliento PDF – kaina](t33/kliento-pdf-kaina-5.png)

![Pilnas PDF – santrauka](t33/pilnas-pdf-suvestine-03.png) ![Pilnas PDF – sąmatos pabaiga](t33/pilnas-pdf-samata-08.png)

## € dokumentuose, T – tik žaidime (savininko sprendimas)

- Viena funkcija `N.Core.money(v, ctx)` (app/js/core/format.js): ctx `'doc'` – €, `'game'` – T, arba `{ctx, markup}` – antkainis aiškiu parametru. `N.fmtMoney(v, {markup})`, `N.fmtTer`, `N.fmtT`, `N.fmtE` – ploni apvalkalai į ją.
- `N.fmtTer(v)` – T, tik žaidimo balansui: piniginė (`#bal`, piniginės langas), „jūsų tereriai“, mokėjimai ir įvykiai vykstant statyboms (simui.js runPanel, senas 1 modelis app.js).
- `N.fmtT` – istorinis vardas (naudoja ~90 vietų), dabar = `N.fmtMoney` (€); `N.fmtE` – irgi €.
- export.js nebekeičia globalaus `N.fmtT` kitų modulių lapams: `N.PriceUnc.pdfPage`, `N.Norms.pdfPage`, `N.Eng.pdfPages` gauna `{money}` parametrą.
- Tekstai „1 T = 1 €“, „tereriais (T)“ pašalinti iš sąmatos, PDF (export.js, price-unc.js, engineering.js), XLSX, kiekių CSV; katalogo kainų filtrai ir generatoriaus „Biudžetas“ – €.
  „1 T atitinka 1 €“ liko tik piniginės lange ir jos užuominoje (žaidimo valiuta).

## Kiti vieno šaltinio pataisymai (koordinatoriaus pastabos)

- **Preliminarių kainų taisyklė**: fiksuotas „±10 %“ kliento PDF pašalintas; `est.estShare` dabar skaičiuoja tas pačias eilutes kaip GRK-06 būsena „įvertinimas“ (anksčiau savi įkainiai buvo laikomi preliminariais); PDF slenkstis suvienodintas su skydeliu (2 %).
- **Pro.apply** keičia `N.PRICES` vietoje nedidindamas `_rev` → dabar didina `N.PRICES_REV`; jį tikrina `App.est()` talpykla, `simModel` ir `N.Price` raktai.
- **T41**: `N.Core.months` (core/format.js; `N.fmtMonths` – apvalkalas), visada 1 skaitmuo po kablelio (14 → „14,0“); atsarginiai keliai (export.js, pdf-client.js, senas „Statybos“ skydelis) naudoja tą pačią funkciją.

## ARCHITEKTURA-v2 E1 (koordinatoriaus nurodymu)

- `app/js/core/pricebook.js` – `N.Core.PriceBook.get(code)` → {m, d, h, u, name, src, from: PRICES | SHEET | KAT | OWN, checked}, `PriceBook.unit(code, mult)`;
  `N.unitPrice` ir `estimate.js` `add()` skaito per jį.
- `app/js/core/takeoff-items.js` – baldų šaka perkelta iš estimate.js: `N.Core.itemLines(p, it)` (pagrindinė eilutė + stalviršis, kiekiai pilnu tikslumu, b.el = daiktas),
  `N.Core.itemQuote(p, it)` = Σ eilučių. estimate.js baldų šaka kviečia itemLines; kitchen.js `summary()` – itemQuote; katalogo kortelė – per S4 `N.catalogQuote` → itemQuote
  (S4 laikinas `tempQuote` catalog-variants.js nebenaudojamas – gali būti ištrintas).
- Vienas `N.itemMult` (catalog-plus.js); kat-import.js (KAT spalvos kaina) ir kitchen.js (stalviršio ilgis) registruoja taisykles `N.itemMultRules`. `grep -c "N.itemMult ="` = 1.
- Kainos santrauka perkelta į `app/js/core/price-summary.js` (`N.Core.priceSummary`, `N.Price` – tas pats objektas).
- core/format.js, pricebook.js, takeoff-items.js, price-summary.js kraunami app/index.html prieš model.js.
- Apvalinama tik rodant: itemLines kiekių nebeapvalina (`toFixed(2)` pašalintas). 29 šablonų sąmatos prieš / po – 0 skirtumų; `node tests/golden.js --check` –
  skirtumai tik `struct` kodai (str-span, S1 T34 darbas), sumų ir kiekių pokyčių nėra, todėl docs/golden-changes.md įrašų ir `--write` iš S2 nereikia.
- `tests/viena-kaina.js` – OK 5/5: 1124 deriniai (kiekvienas katalogo daiktas su kaina × dydis × su stalviršiu ir be): kortelė = itemQuote = Σ sąmatos eilučių su to daikto b.el
  (51 virtuvės modulis – ir = virtuvės eilutė), didžiausias skirtumas 0,0000 €; PriceBook 809 kodai (PRICES 61, SHEET 285, KAT 463); vienas N.itemMult; core failų tvarka.
  Elektros taškai (ELE-02/03/04) sąmatoje sumuojami bendroje eilutėje – jiems tikrinama kortelė = itemQuote.

## Testas `tests/t33-viena-kaina.js` – OK 61/61

3 šablonams (seimos-100, su-garazu-120, kubas-160): base + Σ adds = total tiksliai; total = „Statybos“ etapų suma; P50/P90 = MC;
sąmatos skydelio DOM (didelis skaičius, eilutė, eilutės, P50/P90; visos € sumos viršuje – iš N.Price arba medžiagos/darbai);
„Statybos“ skydelis; kliento PDF ir pilnas PDF (pdftotext: visos € sumos kliento PDF – iš N.Price; nėra „±10 %“, „tūkst. €“);
XLSX reikšmės; jokios „ T“ valiutos ar „1 T = 1 €“ sąmatoje, PDF, XLSX; piniginė – T; T41 mėnesiai su 1 skaitmeniu po kablelio.
Papildomai: žiemos pradžia su žiemos priemonėmis; statybininko kaina užsakovui (antkainis 15 %) skydelyje, komerciniame PDF, vidinėje kalkuliacijoje, XLSX;
antkainis – aiškiu parametru, globalus `N.fmtT` nekeičiamas; Σ rodomų etapų sumų vs bazinė kaina ≤ etapų × 0,5 €; `Pro.apply` be `_rev` – kaina perskaičiuojama; `estShare` = GRK-06 „įvertinimas“.

Pakeisti kitų testų lūkesčiai: `tests/scenarijai-08-10.js` – kaina už m² skydelyje ieškoma su „€“ vietoj „T“.

## Atviri klausimai savininkui

1. Rezervas dėl nepatikrintų kainų (GRK-06) ir rizikos (P50/P90) **į statybos kainą neįskaičiuoti** – rodomi atskirai. Jei norite „biudžeto su rezervu“ kaip vienos sumos, tai būtų dar viena eilutė po statybos kainos.
2. Statybininko antkainis taikomas ir priedams (žiemos priemonėms, brangimui) – tas pats koeficientas kaip sąmatai.
3. Šablonų / generatoriaus kortelės rodo „~“ bazinę kainą (iki tūkstančio) – ten Monte Karlo neskaičiuojamas dėl greičio.
