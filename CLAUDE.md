# Namo konfigūratorius – taisyklės agentams

**Privaloma perskaityti docs/KOMANDA.md ir docs/KELIONE.md** (komandos taisyklės, failų savininkai, šakos; savininko patvirtinta vartotojo kelionė).

## Trečiųjų šalių ištekliai ir licencijos

Leistinos licencijos (savininko sprendimas, 2026-12-14):

| Licencija | Pavyzdžiai | Sąlygos |
|---|---|---|
| CC0 | Poly Haven (HDRI, tekstūros, modeliai), ambientCG (PBR medžiagos) | Priskyrimas nebūtinas, bet šaltinį įrašyti į `docs/licencijos.md` |
| MIT | three-gpu-pathtracer, three.js | Licencijos tekstą palikti failo antraštėje arba `docs/licencijos.md` |
| Zlib | pmndrs/postprocessing | Licencijos tekstą palikti, pakeistas versijas pažymėti |
| CC BY 4.0 | Tik sklypų kadastro ribos (VĮ Registrų centras, geoportal.lt; Aplinkos kadastro importas) – savininko patvirtinta 2026-12-20 | Būtina šaltinio nuoroda (rodoma plane ir `docs/licencijos.md`) |

Kitos licencijos (GPL, CC BY-NC, CC BY-SA, „nemokama asmeniniam naudojimui“, be licencijos ir pan.) **nenaudojamos**, kol jų nepatikrina koordinatorius ir neįrašo čia.

Kiekvienam pridėtam failui (biblioteka, tekstūra, HDRI, modelis) `docs/licencijos.md` įrašyti: pavadinimą, šaltinio URL, licenciją, datą ir kur naudojama.

## Kitos taisyklės

- Repozitorija vieša: jokių slaptažodžių, raktų ar asmeninių duomenų.
- Į `main` nepushinti; darbas eina į šaką `naktis-cedreo`.
- `app/js/view3d.js` = `cat parts3d/*.js` – po bet kurio `parts3d/` pakeitimo perkurti.
- Testai su Playwright naudoja `listen(0)` (laisvą prievadą).
- Vartotojui matomuose tekstuose nėra kūrėjų žymų („TODO-patikrinti“ rodoma kaip „prielaida – tikslinama“).

## Testai
- Visa patikra: `npm ci && npx playwright install chromium && npm test` (tests/check.sh). Konteineryje Chromium jau įdiegtas – `npm test` pakanka.
- Auksiniai vaizdai: `node tests/golden.js --check`. Tyčiniai sąmatos, kiekių ar plotų pokyčiai įrašomi `docs/golden-changes.md`, tada `node tests/golden.js --write`. check.sh krenta, jei `tests/golden/` pakeisti be įrašo.
- Branduolys be naršyklės: `npm run test:core` (tests/core.node.js, vm, ≤ 10 s; projektai – `tests/golden/projects/<šablonas>.json`, eksportas `node tests/v2-derive.js --export`).
- `docs/golden-changes.md` blokas „Suma nuo E0“ (tarp žymų SUMA-NUO-E0) – generuojamas tik `node tests/golden.js --write`; ranka ir kitais įrankiais neredaguoti. Jis be laiko žymos, todėl šakų suliejimas jame konfliktų nedaro (B17). Suliejant konfliktą – imti bet kurią pusę ir paleisti `node tools/golden-summary.js`.
- Commit'ų pranešimai: `[SRITIS] trumpai ką` (docs/KOMANDA.md 4 sk.; pvz. `[P] E1: …`, `[APDAILA] …`).
- Vertimai: bendras `app/js/i18n-en.js` – P; srities vertimai – `app/js/i18n-en-<sritis>.js` (interjeras, apdaila, isore, aplinka, kainos), kiekviena sesija rašo tik į savo failą.

## Architektūra (V2)
- **Naujas UI skaito D:** `const D = N.Core.derive(p)` (app/js/core/derive.js). Naujas UI kodas plotų, kiekių, kainų ir normų pats nebeskaičiuoja – rodo `D.areas`, `D.rooms`, `D.walls`, `D.slabs`, `D.takeoff`, `D.cost`, `D.price`, `D.norms`, `D.energy`, `D.site`, `D.facade`.
- derive.js tik sujungia core/* ir senųjų modulių rezultatus (be savo skaičiavimų); dalys tingios, talpykla pagal `_rev`, `N.PRICES_REV`, priedų nustatymus ir kalbą. Pakeitus duomenis be `_rev` – `D.refresh(dalis)` arba `N.Core.derive.invalidate(p)`.
- Plotai – tik `core/areas.js` (`N.Core.areas`): `axis` rodomas tik kaip „plotas pagal sienų ašis“, `build` – „statybinis plotas“, `bendr` – STR „bendrasis plotas“.
