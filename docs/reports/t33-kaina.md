# T33 – viena kaina, € dokumentuose, T41 – trukmės apvalinimas, V2-E1 (agentas S2)

Data: 2026-12-14 · Testai: `tests/t33-viena-kaina.js`, `tests/viena-kaina.js`, `tests/kaina-nedingsta.js` (visi įtraukti į tests/check.sh)

## Problema (T33)

Testuotojas matė keturis skirtingus skaičius be paaiškinimo: sąmatoje 204 695, „Statybos“ skiltyje „visa kaina“ 211 809,
P50 213 904, PDF – „205 000 € ±10 %“ ir „184–225 tūkst. €“. Priežastys:

| Rodinys | Iš kur buvo imama |
|---|---|
| Sąmatos skydelis, pilnas PDF, XLSX, pasiūlymas | `est.total` (sąmata be grafiko priedų) |
| „Statybos“ – „visa kaina“ | grafiko kaina su sertifikatais, priemonėmis, žiemos darbais, šildymu ir brangimu – priedai niekur nebuvo parodyti |
| P50 / P90 | Monte Karlo kaina su rizikomis |
| Kliento PDF | `est.total`, suapvalinta iki tūkstančio, su fiksuotu ±10 % |

## Sprendimas: viena sąmatos suma (architekto peržiūra 10:20, I3/I5)

- Priedai pagal statybų grafiką yra **sąmatos eilutės** etape `extras` („Priedai pagal statybų grafiką“, `N.STAGES`). Jas sukuria
  `N.Core.extrasLines(p, base)` (app/js/core/price-summary.js), o `N.estimate` jas prideda. Kiekviena eilutė turi kiekį, vieneto kainą ir pagrindimą iš grafiko:
  - darbai, kurių nėra sąmatoje (GRF-NIE, 1 kompl., etapo dalis % × sąmata be priedų);
  - pasirinktos priemonės (GRF-MIT; m² × €/m² arba % × bazė);
  - žiemos priemonės (GRF-ZIE, kiekvienam etapui: šaltos dienos, % × etapo kaina);
  - laikinas šildymas (GRF-SIL, **m²·d** × €/m²·d);
  - medžiagų brangimas statybų metu (GRF-BRA, kiekvienam etapui: medžiagos × ((1 + r)^(pradžia ÷ 30,44) − 1));
  - neužsakyti geologiniai tyrimai (GRF-GEO, minusas).
- Grafikas skaičiuojamas iš sąmatos be priedų (`est.base`, `est.subtotal`), todėl ciklo nėra. `schedule.js prepare()` skaito `est.base` ir praleidžia `extras` etapą.
  Tikrinta: `est.total` = grafiko kaina (`plan.detail.cost`) iki 1e-9 (seimos-100, kubas-160, su-garazu-120, vila-220).
- **Sąmatos suma `est.total` yra vienas skaičius.** Sąmata be priedų rodoma tik kaip tarpinė suma („Tarpinė suma (sąmata be priedų)“).
  „Statybos“ skydelis, P50 / P90 kortelės, kliento PDF, pilnas PDF (viršelis, santrauka, sąmata), XLSX, statybininko skydelis ir pasiūlymas rodo tą patį `est.total`.
- `N.Core.Price.summary(p, {cp})` (`N.Price` – tas pats objektas) grąžina pilno tikslumo sumas: `base` = tarpinė suma, `adds` = priedų eilutės sugrupuotos pagal rūšį, `total` = `est.total`,
  `p50/p90` (MC), `unc` (GRK-06). Apvalinama tik rodant – per `N.Core.money`.
- Rezervas dėl nepatikrintų kainų (GRK-06) į sumą neįskaičiuotas. Jis rodomas atskirai: „siūlomas rezervas N % (X €) – į sumą neįskaičiuotas“ (žr. savininko klausimus).
- **B7 – sąmata deterministinė.** Grafiko pradžia ir priemonės yra projekto duomenys `p.schedule = {start: 'YYYY-MM-DD' | null, mit, screedCm, order}`. Jie saugomi su projektu,
  o „Statybos“ skiltis juos nustato (mygtukai „Dabar“ / mėnesiai rašo `p.schedule.start`). Sąmata neskaito `Date.now()` ir UI būsenos.
  Kai pradžia nenurodyta, imama grafiko duomenų data (`N.SCHEDULE_DATA.checkedAt`, 2026-12-13). Kešo raktas – `N.Core.Price.optsKey(p)`.
  Anksčiau nustatymai buvo naršyklėje (`nk-simopts-<id>`); į projektą jie neperkeliami, kad suma nepriklausytų nuo naršyklės.

Pavyzdys (seimos-100, pradžia 2026-12-14): tarpinė suma 175 861 € + darbai ne sąmatoje 1 759 € + n50 bandymas 879 € + brangimas 2 150 € + šildymas 889 €
(2 962,7 m²·d) = **181 538 €**. P50 – 183 629 €, P90 – 189 825 €. Rezervas 9 % (16 338 €) į sumą neįskaičiuotas.

![Sąmatos skydelis](t33/samata.png) ![„Statybos“ skydelis](t33/statyba.png)

![Kliento PDF – kaina](t33/kliento-pdf-kaina-5.png)

![Pilnas PDF – santrauka](t33/pilnas-pdf-suvestine-03.png) ![Pilnas PDF – sąmatos pabaiga](t33/pilnas-pdf-samata-09.png)

## V2-E1: vienas kainynas ir viena daikto kaina

- `app/js/core/pricebook.js`: `N.Core.PriceBook.get(code)` → `{m, d, h, u, name, src, from: PRICES | SHEET | KAT | OWN, checked}`, `unit(code, mult)`, `missing(code, name)`.
  `N.unitPrice` ir `estimate.js` `add()` skaito per jį.
- `app/js/core/takeoff-items.js`: baldų šaka perkelta iš estimate.js. `N.Core.itemLines(p, it)` grąžina pagrindinę eilutę ir stalviršį pilnu tikslumu (b.el = daiktas),
  `N.Core.itemQuote(p, it)` = Σ eilučių. Jas naudoja estimate.js, kitchen.js `summary()` ir katalogo kortelė (`N.catalogQuote` → itemQuote; S4 laikinas `tempQuote` ištrintas).
- Vienas `N.itemMult` (catalog-plus.js). kat-import.js (KAT spalvos kaina) ir kitchen.js (stalviršio ilgis) registruoja taisykles `N.itemMultRules`; `grep -c "N.itemMult ="` = 1.
- `N.Core.money(v, ctx)` (core/format.js): `'doc'` – €, `'game'` – T, `{ctx, markup}` – antkainis kaip aiškus parametras.
  `N.fmtMoney`, `N.fmtTer`, `N.fmtT` (istorinis vardas, dabar €) ir `N.fmtE` – ploni apvalkalai. `N.Core.months` – T41.
- core/format.js, pricebook.js, takeoff-items.js ir price-summary.js kraunami app/index.html prieš model.js.
- **Trūkstama kaina eilutės neišmeta** (T42–T75 invariantas): `add()` ir `itemLines` sukuria eilutę su kiekiu, 0 € ir `src: 'missing'`.
  Sąmatos skydelyje rodomas perspėjimas „Trūksta kainos: X – kiekis Y“. Tokia eilutė yra GRK-06 nepatikrintų sąraše, neapibrėžtumo tekste
  („Trūksta kainų: n eil.“) ir statybininko PDF prielaidose (pirmiausia); XLSX šaltinio stulpelyje – „TRŪKSTA KAINOS (0 €)“. Šiandien šablonuose tokių eilučių nėra.

## € dokumentuose, T – tik žaidime (savininko sprendimas)

- Tereriais rodoma tik piniginė (`#bal`, piniginės langas), „jūsų tereriai“ ir mokėjimai bei įvykiai vykstant statyboms (simui.js runPanel, senas 1 modelis app.js).
- export.js nebekeičia globalaus `N.fmtT`: `N.PriceUnc.pdfPage`, `N.Norms.pdfPage` ir `N.Eng.pdfPages` gauna `{money}` parametrą su antkainiu.
- „1 T = 1 €“ ir „tereriais (T)“ pašalinti iš sąmatos, PDF (export.js, price-unc.js, engineering.js), XLSX, kiekių CSV, katalogo filtrų ir generatoriaus biudžeto.
  „1 T atitinka 1 €“ liko tik piniginėje.

## Kiti vieno šaltinio pataisymai

- Preliminarių kainų taisyklė: kliento PDF „±10 %“ pašalintas. `est.estShare` = GRK-06 būsena „įvertinimas“ (savi įkainiai nebelaikomi preliminariais). PDF slenkstis – 2 %, kaip skydelyje.
- `Pro.apply` didina `N.PRICES_REV`, kurį tikrina `App.est()`, `simModel` ir `N.Core.Price` talpyklos.
- T41: mėnesiai visur rodomi su vienu skaitmeniu po kablelio (14 → „14,0“). Tą pačią funkciją naudoja ir atsarginiai keliai (export.js, pdf-client.js, senas „Statybos“ skydelis).
- renovacija.js `N.estimate` apvalkalas perduoda parinktis (`{extras: false}`).

## Testai

- `tests/t33-viena-kaina.js` – **OK 63/63**. Tikrinami 3 šablonai (seimos-100, su-garazu-120, kubas-160):
  - `est.total` = tarpinė suma + priedų eilutės (kiekis × kaina, pagrindimas) iki 1e-6; = „Statybos“ etapų suma ≤ etapų × 0,5 €; P50/P90 = MC;
  - DOM: suma, eilutė „Sąmata be priedų … + priedai pagal grafiką … = …“, rodomų eilučių ir etapų (su priedų etapu) suma ≤ n × 0,5 € nuo rodomos sumos;
  - „Statybos“ skydelis; kliento PDF (visos € sumos iš N.Core.Price, be „±10 %“ ir „tūkst. €“); pilnas PDF (tarpinė suma, priedų etapas, iš viso, P50); XLSX (GRF-* eilutės);
  - nėra „ T“ valiutos; piniginė rodoma T; T41.
  
  Papildomai: pradžia lapkritį su žiemos priemonėmis, statybininko kaina užsakovui (skydelis, komercinis PDF, vidinė kalkuliacija, XLSX), antkainis kaip aiškus parametras,
  `Pro.apply` be `_rev`, `estShare` = GRK-06; B7: ta pati suma prieš ir po „Statybos“ skydelio ir „po 200 dienų“ (pakeistas `Date`), pradžios mygtukas rašo `p.schedule.start`.
- `tests/viena-kaina.js` – **OK 5/5**: 1124 deriniai (daiktas × dydis × su stalviršiu ir be). Kortelė = itemQuote = Σ sąmatos eilučių to daikto kodais (b.el); 51 virtuvės modulis – ir = virtuvės eilutė.
  Didžiausias skirtumas 0,0000 €. PriceBook: 809 kodai (PRICES / SHEET / KAT), vienas N.itemMult, core failų tvarka.
  Lauko daiktams S4 core/site.js prideda atskirus aplinkos darbus (mulčias, sodinimo duobė, kabelis – 54 deriniai); jie į kortelės kainą neįeina.
- `tests/kaina-nedingsta.js` – **OK 9/9** (renovacija.js eilutės irgi per `PriceBook.missing`):
  - 29 šablonuose kiekvienas daiktas (1964), patalpa (346) ir anga (672) turi sąmatos eilutę, Σ eilučių = suma;
  - netikras kodas (daiktas FAKE-99, grindų danga FAKE-98): eilutės lieka su kiekiu ir 0 €, sąmata be priedų = ankstesnė be tos kainos;
  - perspėjimas skydelyje, GRK-06, statybininko PDF prielaidos ir XLSX.
- Pakeisti kitų testų lūkesčiai:
  - `scenarijai-08-10.js`: kaina už m² su „€“;
  - `generatorius.js:150`: kortelės kaina su „€“;
  - `simuliacija.js`: „mokėjimai = 100 % sąmatos“ skaičiuojama nuo `subtotal`;
  - `kainu-neapibreztumas.js`: scenarijus „visos katalogo kainos patikrintos“ skaičiuojamas su `N.estimate(p, {extras: false})`. Priedai yra grafiko prielaidos, ne katalogo kainos.
- `kainu-neapibreztumas.js` patikra „eilučių būsena iš katalogo“ dabar krenta dėl TVR-* / TER-* eilučių (aplinkos objektai, ne S2): `checked`, bet be lentelės būsenos „Užpildyta“.

## Auksiniai vaizdai

- docs/golden-changes.md: 29 įrašai „V2-E1 (S2, T33)“ (etapas `extras`, `total`, tarpinė suma; pvz. cabin-40: + 3 242,20 €).
- Koordinatorius bazę perrašė (commit 663ccc1) su `extras` ir `p.schedule`; `node tests/golden.js --check` – 29/29 be skirtumų (po E4 elektros skaitiklių pašalinimo – taip pat).

## Atviri klausimai savininkui

1. Rezervas dėl nepatikrintų kainų (GRK-06) ir rizikos (P50/P90) į sumą **neįskaičiuoti**, rodomi atskirai. Architektas mini ir rezervą kaip priedą – jei norite, jis taptų dar viena `extras` eilute.
2. Statybininko antkainis taikomas ir priedams (tas pats koeficientas kaip sąmatai).
3. Šablonų ir generatoriaus kortelės rodo „~“ sumą iki tūkstančio.
