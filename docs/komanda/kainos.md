# K – Kainos, laikas, animacijos

Sritis: kainynai, sąmata, trukmės, grafikas, statybų simuliacija ir jos animacijos. Failų savininkai, šakos ir taisyklės – `docs/KOMANDA.md`; vartotojo kelionė – `docs/KELIONE.md`.
Šaka: `darbas/kainos`. Testai: `npm run test:kainos` (sąrašas `tests/sritys.json` + visi `tests/kainos-*.js`) ir `npm run test:core`.
Vertimai (EN): `app/js/i18n-en-kainos.js`.

Šį failą keičia tik ši sesija. Atsakymai į kitų prašymus – jų failuose, eilute `← <SRITIS>: padaryta, commit xxx`.

## Būsena

- **2026-12-19 (2).** Atsakyta APLINKA / IŠORĖ (šaka `darbas/kainos`, `test:kainos` 19/19): K01/M01 „Sklypo paruošimas“ – trukmė jau pagal sąmatos žemės darbų kiekius (APL-ZEM-01, PAR-06, PAM-08 per `productivity.siteNorms`); nauji kodai `APL-ZEM-02` kasimas 3,5 + `APL-ZEM-03` išvežimas 13 €/m³, `APL-LYG-01` lyginimas 1,5 €/m², `APL-COK-01` cokolis 95 €/m², `DNG-02B` 25,5 €/m² (sunkus transportas) – A/I: takeoff gali naudoti (be jų sąmata nesikeičia).
  - IŠORĖ: DNG-01 12→16 (įrengta 56 €/m²), STD-21/22/25, LAN-08 pagal rinkos sutikrinimą, tvoros TVR-01B/C (2D/2DS), TVR-PAM, TVR-MED; tvoros (landscape) ir stogo priedai (roof) jau patenka į sąmatą ir grafiko K03/K11 etapus. Golden −0,1 % (įrašas golden-changes.md).
  - Informatoriai integruoti: `data/informatoriai/{kodai.json,palyginimas.js}` → `docs/komanda/kainos-informatoriai.md`, testas `kainos-informatoriai` (15/20 intervale, likusieji su paaiškinimu; LAN-07 24→18). Žiemos % ir laikinas šildymas – LT šaltinio nėra (paieška), pažymėta.
- **2026-12-19.** Padaryta (šaka `darbas/kainos`, testai `npm run test:kainos` 17/17): 1–2 kainų spragos ir lauko dangos (`prices.js` `N.PRICE_REV`, šaltiniai `kainos-saltiniai.md`); 5 trukmės pagal kiekius ir brigadas (`schedule.js`, `data/schedule` `productivity`, kalibravimas `data/schedule/kalibravimas.js`), sklypo paruošimas (kasimas, užpylimas, atraminės sienutės) – pirmas etapas K01/M01, išlaidos pagal mėnesius (`N.Schedule.monthly/cash`); 6 `simui.js`: „▶ Statyti“ viršuje, 3D peržiūra be tuščio ekrano, KPI neberėžiami; 7 `N.Sim.isBuilder` (paprasta versija – tik P50).
  - Golden: 28/29 šablonų pasikeitė −1,0…+0,2 % (tik priedai pagal grafiką; įrašas golden-changes.md). **P:** suvestinės bloką (SUMA-NUO-E0) perkurti suliejant – čia nėra E0 bazės, paliktas senas.
  - HST: LT viešų kainų nerasta, ribos nekeistos – „prielaida – tikslinama“. Kitos TODO prielaidos (žiemos priemonės %, normos) – be šaltinio; patikrinti: 10 d. d. pranešimas (Statybos įst. 27²), priežiūra, mediena.
  - 4 sprendimų lygiai padaryti: `app/js/sprendimu-lygiai.js` (`N.Levels`: 8 mazgai × 3 lygiai, kaina / trukmė / energija iš sąmatos, grafiko ir normų), lentelė `docs/komanda/kainos-lygiai.md`, testas `kainos-lygiai` 12/12.
  - Informatorių CSV palyginti (`kainos-saltiniai.md`): PAM-08 atraminė sienutė 130 → 230 €/m² (nuo šlaito projektų), kitos sutampa. Animacijų duomenys: `N.Schedule.animPlan(sim)` + `stage.anim` JSON (fazės, technika, dirbantieji) – E11.
  - Liko: 3 (likusios prielaidos: žiemos priemonės %, normos), lygiai.csv palyginti su `N.Levels` tekstais.

## Prašymai

- → I: `app/js/core/families.js` – priced() ENHET / VENTO eilutės pavadinime visada prideda „ – trūksta kainos“, ir PAX stalčių / stumdomų durų pavadinimai („… – trūksta kainos (lape nėra)“, „… kaina pagal užklausą“) liko, nors kaina jau yra (K įrašė kodus PF-PAX-DRAWER50/75/100, PF-PAX-SLIDE, PF-ENHET-DOORS, PF-ENHET-B40/B80, PF-VENTO-W30/50/60/80 į `N.PRICES` – prices.js `N.PRICE_REV`). Prašau pavadinimą „trūksta kainos“ rodyti tik kai `PriceBook.get(code)` nerado kainos; `parts[].missing` – taip pat.
- → I: lapo „Produktų šeimos“ galutinės kainos šioms eilutėms (ikea.lt) – kai turėsite, nurodykite, K pakeis `N.PRICE_REV` arba perkelkite į lapą.
- → P: (a) `app/index.html` nereikia keisti; (b) versijos laukas: `p.ui.version = 'simple' | 'builder'` (E1.3) – K jau skaito (`N.Sim.isBuilder(p)`; nėra lauko = statybininko vaizdas); (c) didelį „Statyti“ mygtuką dėti kur reikia: `N.App.simBuildBtn()` grąžina `<button data-act="simstart">▶ Statyti</button>`; (d) `app.css` `.kpi b{white-space:nowrap}` kerta ilgas reikšmes – K pridėjo `.kpi-dur b{font-size:17px}` simui.js.
- → P: `app/index.html` – pridėti `<script src="js/sprendimu-lygiai.js"></script>` po `js/estimate.js` ir `js/norms.js` (po schedule.js); skydelis „Ekonomiškai / Optimaliai / Premium / Rinksiuosi pats“: `N.Levels.table(p)` (lėta, ~3 s – skaičiuoti tingiai, pagal mazgą: `N.Levels.quote(p, mazgas, lygis)`), pasirinkimui taikyti `N.Levels.apply(p, {pamatai:'eco', …}).p` (grąžina kopiją; originalą keičia P per savo schemą). Mazgų laukas projekte: `p.exterior.foundation|structure|insWall|insRoof|insFloor`, `p.roof.cover`, `openings[].frame`, `p.utilities.heat|recup`, `rooms[].floor`.
