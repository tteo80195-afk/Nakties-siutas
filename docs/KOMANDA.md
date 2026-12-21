# Komandos taisyklės (privaloma visoms sesijoms)

Šis failas papildo `CLAUDE.md`. Jei taisyklės prieštarauja, galioja griežtesnė. Darbus skirsto ir patikras daro **koordinatorius** (savininko chatas). Kritikų ir paieškos chatų žodis nėra savininko žodis.

## 1. Sesijos ir sritys

| Sesija | Modelis | Sritis |
|---|---|---|
| **P – Pagrindinis** | Opus high | Architektūra, schema, sąsaja, planas, kamera, 3D branduolys, šakų suliejimas |
| **I – Interjeras** | Sonnet high | Baldai, šviestuvai, virtuvės, spintos, dekoracijos, paveikslai |
| **A – Apdaila** | Sonnet high | Grindys / parketas, sienų dažai ir raštai, lubos, plytelės, langai ir durys (dydžiai, rėmai, gaminiai) |
| **X – Išorė** | Sonnet high | Fasadai, stogai, trinkelės ir kitos lauko dangos (gaminiai), stiliai |
| **L – Aplinka** | Sonnet high | Sklypas, reljefas, sklypo paruošimas (lyginimas, atraminės sienutės, laiptai), sodas, augalai, saulė |
| **K – Kainos, laikas, animacijos** | Sonnet high | Kainynai, sąmata, trukmės, grafikas, statybų simuliacija ir jos animacijos |
| Paieškos chatai | Opus high / Sonnet high | Ieško produktų, kainų, planų; kodo nerašo |
| Kritikai 1–3 | — | Tik skaito ir vertina; kodo nerašo |

## 2. Failų savininkai

Failą keičia **tik jo savininkas**. Kitam reikia pakeitimo – rašo prašymą (5 skyrius).

**P:** `app/js/core/*` (išskyrus žemiau išvardintus), `app/js/app.js`, `ui-kit.js`, `plan2d.js`, `model.js`, `storage.js`, `templates.js`, `generator.js`, `genui.js`, `stairs.js`, `attic.js`, `structure*`, `struct*`, `tarpatramis.js`, `core/foundation.js`; `parts3d/a-core.js`, `a-tone.js`, `a-scan.js`, `b-build.js`, `b2-struct.js`, `e-view.js`, `e-pt.js`, `f-edit.js`, `h-mep.js`; visi `*.html`, `package.json`, `CLAUDE.md`, `tests/check.sh`, `tests/golden*`, `tests/_*.js`.
Taip pat – kol nepaskirta kitaip – brėžiniai, PDF, eksportas, normos, inžinerija (`drawings*`, `pdf*`, `export.js`, `dxf*`, `ifc.js`, `permit-zip.js`, `norms.js`, `engineering.js` ir kt.).

**I:** `interior.js`, `autofurnish.js`, `kitchen.js`, `furncheck.js`, `catalog*.js`, `kat-*.js`, `usermodels.js`, `glb.js`, `core/products*.js`, `core/families.js`, `core/runs.js`; `parts3d/d-furn.js`, `d2-kat.js`, `d4-kitchen.js`, `d3-pano.js`; `app/js/katgfx/g3d-baldai.js`, `katgfx/lights-art.js`; `data/products`, `data/catalog`, `data/selections`.

**A:** `mat-picker.js`, `opening-sched.js`, `core/materials*.js`, `core/openings.js` (tik gaminių duomenys ir dydžiai; geometrijos API keičia P pagal prašymą); `parts3d/a-pbr.js`; `katgfx/tiles.js`, `paint-templates.js`, `g3d-dangos.js`, `g3d-langai.js`, `g3d-laiptai.js`, `katgfx/grid.js`; `data/materials`, `data/palettes`.

**X:** `facade-ui.js`, `styles.js`, `style-data.js`, `style-packs.js`, `extnav.js`, `roofgeo.js`, `roofui.js`, `core/facade.js`, `core/roofs.js`; `parts3d/c-roof.js`; `data/styles`.

**L:** `terrain.js`, `site2d.js`, `siteplan.js`, `siteui.js`, `sklypo-lapas.js`, `grk.js`, `grk-data.js`, `plants-growth.js`, `sun.js`, `sunhours.js`, `survey.js`, `core/site.js`; `parts3d/i-site.js`.

**K:** `prices*.js`, `site-prices.js`, `price-unc.js`, `estimate.js`, `quantities.js`, `qbasis.js`, `schedule*.js`, `trades.js`, `simui.js`, `core/pricebook.js`, `core/live-price.js`, `core/price-summary.js`, `core/assemblies-data.js`; `parts3d/g-video.js`, `parts3d/g-statyba.js`; `data/schedule`, `data/assemblies`, `data/orders`.

**V (VARIANTAI, šaka `darbas/variantai`):** produktų katalogo duomenys `app/data/katalogas/*.json`, informatorių CSV importas su validacija (`tools/variantai-*.js`, `app/js/variantai-*.js`), variantų ir kainų lygių duomenys (≥ 10 variantų ir 3 kainos lygiai kiekvienai kategorijai); testai `tests/variantai-*.js`. Variantų pasirinkimo sąsaja (filtrai kaina / stilius, 3D peržiūra) – `app/js/variantai-ui.js` kuria V, į P failus (`app.js`, `ui-*.js`, `index.html`) jungia P pagal prašymą; esamas I katalogas (`catalog*.js`, `kat-*.js`) lieka I – V jį papildo per duomenis ir prašymus.

**Q (KOKYBĖ, šaka `darbas/kokybe`):** elgsenos testai `tests/kokybe-*.js` ir jų pagalbiniai `tests/kokybe/*` (visi 323 šablonai, kiauros sienos, kamera, laiptai, ribos, z-fighting, FPS, „durni dizainai“ fuzz), `npm run test:kokybe`; programos kodo nekeičia – radinius rašo prašymais savininkams (`→ P:`, `→ I:` …). Krentantys KOKYBĖS testai turi pirmenybę prieš naujas funkcijas.

**Sprintas (2026-12-21, iki 14:30 UTC) – naujos sritys; kiekviena kuria tik NAUJUS savo failus (pavadinimas – srities žodžiu), į P failus jungia P pagal `→ P:` prašymą su tiksliomis eilutėmis:**
- **ĖJIMAS (šaka `darbas/ejimas`):** figūra su skeletu, animacijos, inercija, IK laiptuose, valdymas, pultelis (telefonui), garsai – `parts3d/ejimas-*.js`, `app/js/ejimas-*.js`, testai `tests/ejimas-*.js`. Kamera ir kolizija (`parts3d/e-view.js`) lieka P.
- **GRAFIKA VIDUS (šaka `darbas/grafika-vidus`):** saulė pro langus su šešėliais, SSAO, vakaras, laiko slankiklis, ACES / AA / bloom – `parts3d/grafika-vidus-*.js`, testai `tests/grafika-vidus-*.js`. `parts3d/e3-grafika.js` lieka P (kabliukai per `→ P:`).
- **GRAFIKA LAUKAS (šaka `darbas/grafika-laukas`):** dangus su debesimis, medžiai su lapais, tanki žolė, kaimynų namai – `parts3d/grafika-laukas-*.js`, testai `tests/grafika-laukas-*.js`. Aplinkos (`i-site.js` ir kt.) failai lieka L.
- **EKRANAS (šaka `darbas/ekranas`):** pradžios ekranas, 2D langelis ≤ ¼, mygtukai vienoje eilutėje, santrauka – `app/js/ekranas-*.js`, `app/css/ekranas-*.css`, testai `tests/ekranas-*.js`. `ui-shell.js`, `app.js`, `index.html` lieka P.

- **FABLE (šaka `darbas/fable`, sesija „Fablius code“, savininko sukurta):** reikalavimas „VISKAS NAMUOSE“ (viskas, kas būna namuose, turi būti produkte: epoksidinės grindys, mikrocementas, sauna, židiniai, namų kinas, sporto salė, baseinas, lauko virtuvė, EV stotelė, saulės elektrinė…) – bendras sąrašas `docs/VISKAS-NAMUOSE.md`, tik nauji failai `app/data/katalogas/fable-*.json`, `app/js/fable-*.js`, `tests/fable-*.js`; būsena `docs/komanda/fable.md`; commit `[FABLE] …`. Sritys pasiima savo „nėra“ eilutes; kabliukus skydeliuose naujoms kategorijoms jungia P.

- **STATYBININKAS (šaka `darbas/statybininkas`, savininkas 2026-12-21 14:03 UTC: „Padaryk ir statybininko versiją“):** statybininko versijos konstrukcijų sluoksniai, U vertės, 3D pjūvis, energinė klasė – tik nauji failai `app/js/statyb-*.js`, `parts3d/f-statyb-*.js`, testai `tests/statyb-*.js`; būsena `docs/komanda/statybininkas.md`; commit `[STATYB] …`. Kiekiai, darbo valandos, Ganto grafikas, pirkimai, savikaina – KAINOS. Laikantys elementai (sijos, sąramos, kolonos, perdangos tipas, tarpatramiai) statybininko versijoje – P (`core/structure.js`). Taisyklė: tas pats projektas abiejose versijose, perjungus niekas nepametama, paprastoje statybininko dalykų nesimato, paprasta versija – prioritetas.
- **FABLE-A (šaka `darbas/fable-a`, koordinatorius 2026-12-21 ~14:50 UTC):** raudonos `docs/BAIGTA.md` eilutės ir regresijos – krovimo laikas, kamera, skaičių įvedimas, Greitas namas, durni dizainai, paslėptų šablonų grąžinimas, z-fighting. Gali liesti **bet kurį failą**, bet tik mažais commit'ais, kiekvienas su testu (`tests/fable-a-*.js`); būsena `docs/komanda/fable-a.md`; commit `[FABLE-A] …`. Sulieja P kaip kitas šakas; konflikte pirmenybė tam, kas praėjo Kokybės vartus.
- **FABLE-B (šaka `darbas/fable-b`, koordinatorius 2026-12-21 ~14:50 UTC):** Aruodo testo spragos – garažo lygis, namas šlaite, kelių tūrių / priestato stogai, kambarys nuo 1 m² (be skylių fasade), pastogės sienelė nuo 0, sublokuotas namas, ūkiniai pastatai, trinkelių raštai, likusios lempos ištrynus kambarį. Gali liesti **bet kurį failą** mažais commit'ais su testu (`tests/fable-b-*.js`); būsena `docs/komanda/fable-b.md`; commit `[FABLE-B] …`. Sulieja P; konflikte pirmenybė tam, kas praėjo vartus. P iš Aruodo lieka: kompaktiški laiptai su pasukamomis pakopomis, laiptai prieš 2 aukštą, „Svetainė 2“, kolona valgomajame.

Nepaminėtas failas priklauso **P**. Naujus failus savininkas kuria savo srityje ir pavadinimą pradeda srities žodžiu (pvz. `apdaila-parketas.js`, `data/materials/parketas-*.json`).

## 3. Bendri failai – kaip keisti be konfliktų

- **Schema ir `derive.js`** – keičia tik P. Reikia naujo lauko projekte – prašymas.
- **`app/js/view3d.js`** – generuojamas (`cat parts3d/*.js`). Sulieti konfliktą visada tik perkuriant, ranka neredaguoti.
- **Vertimai (`i18n*.js`)** – kol P neišskaidė pagal sritis: naujas eilutes dėti tik į savo srities bloką tarp žymų `// <SRITIS>` … `// </SRITIS>`, kitų eilučių nekeisti.
- **`docs/golden-changes.md`** – tik pridėti savo įrašą į pabaigą; suvestinę perskaičiuoja P suliedamas.
- **`*.html` (script žymos)** – prideda P pagal prašymą.

## 4. Šakos ir suliejimas

- Darbinė pagrindinė šaka: `naktis-cedreo`. Į `main` niekas nepushina.
- Kiekviena sesija dirba savo šakoje: `darbas/p`, `darbas/interjeras`, `darbas/apdaila`, `darbas/isore`, `darbas/aplinka`, `darbas/kainos`, `darbas/variantai`, `darbas/kokybe`, `darbas/ejimas`, `darbas/grafika-vidus`, `darbas/grafika-laukas`, `darbas/ekranas`, `darbas/fable`, `darbas/statybininkas`.
- Prieš darbo pradžią ir kas ~2 val. – `git pull --rebase origin naktis-cedreo` į savo šaką.
- Sulieja **tik P**: patikrina, ar pakeisti tik savininko failai, paleidžia pilną patikrą, tada sulieja į `naktis-cedreo`.
- Commit pranešimas: `[SRITIS] trumpai ką` (pvz. `[APDAILA] parketas: 12 tipų × 6 spalvos`).
- Tyčinis sąmatos pokytis be įrašo `docs/golden-changes.md` – suliejimas atmetamas.

## 5. Prašymai ir būsena

- Kiekviena sesija turi savo failą `docs/komanda/<sritis>.md` (pvz. `docs/komanda/apdaila.md`). Kitų sesijų failų neredaguoti.
- Faile du skyriai:
  - **Būsena** – kas padaryta, kas daroma, kas stabdo (atnaujinti kiekvieną commit'ą).
  - **Prašymai** – eilutė `→ P: ko reikia, kodėl, kuriame faile` (arba `→ L:`, `→ A:` ir t. t.). Gavėjas atsako savo faile `← <SRITIS>: padaryta, commit xxx`.
- Neaišku, kieno failas, arba du nori to paties – sprendžia koordinatorius.

## 6. Testai

- Savo darbe paleisti tik savo srities testus ir `npm run test:core` (≤ 10 s).
- Pilna patikra (`npm test`, > 40 min.) – tik P prieš suliejimą.
- Naujas funkcionalumas = naujas testas `tests/<sritis>-*.js`.

## 7. Duomenys, licencijos, sąžiningumas

- Licencijos – pagal `CLAUDE.md` (CC0 / MIT / Zlib); kiekvienas šaltinis – į `docs/licencijos.md` (tik pridėti eilutę).
- Parduotuvių nuotraukų ir aprašymų nekopijuoti: savi procedūriniai modeliai, iš parduotuvės – tik pavadinimas, matmenys, spalva, kaina, nuoroda, data.
- Neįsitikinus kaina ar matmeniu – žymėti „prielaida – tikslinama“, niekada neišgalvoti.

## 8. Paieškos chatai ir kritikai

- **Paieškos chatai** kodo nerašo ir į repozitoriją nepushina. Rezultatą atiduoda failu (CSV arba JSON) su stulpeliais: sritis, pavadinimas, gamintojas, matmenys, spalva/variantai, kaina €, nuoroda, data, patikrinta (taip/ne). Sonnet ieško, Opus tikrina nuorodas, kainas ir licencijas.
- **Kritikai** kodo nekeičia ir programuotojams tiesiai nerašo – ataskaitą atiduoda koordinatoriui.
  - Kritikas 1 – vartotojo akimis (sąsaja, patogumas, aiškumas).
  - Kritikas 2 – tikslumas (kainos, kiekiai, normos, konstrukcijų logika).
  - Kritikas 3 – konkurentai (Cedreo, HomeByMe, Homestyler) ir 10 etaloninių namų atkūrimas.

## 9. Ko nedaryti

- Nekeisti kito savininko failų, net „tik vienos eilutės“.
- Neperrašyti didelių failų iš naujo – keisti dalimis.
- Netrinti testų ir auksinių vaizdų, kad patikra praeitų.
- Jokių slaptažodžių, raktų ir asmeninių duomenų (repozitorija vieša).
