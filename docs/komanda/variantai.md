# VARIANTAI – katalogai ir variantų pasirinkimas (šaka `darbas/variantai`, sulieja P)
Testai: `node tests/variantai-{importas,katalogas,aprepitis,filtrai,perziura,ui,programoje,fable}.js` (`programoje` – tikras index.html, ilgas ~5 min). Duomenys: `data/katalogas/` → `app/js/variantai-data/` (bundle) ir `app/data/katalogas/` (`tools/katalogas-sync.js`, P).
## Būsena
- 14 kategorijų programoje: procedūriniai variantai + tikri informatorių produktai su ženkleliu ir 3D atitikmeniu (`tikras` + `tools/variantai-ekvivalentai.js`). ≥ 10 tikrų: durys, grindys, sienos, lubos, virtuvės, vonios, šviestuvai, baldai. **DUOMENŲ SPRAGOS:** langai 4, laiptai 8, turėklai 3, stogai 0, fasadai 0, tvoros 0 (informatoriai).
- Bendras pagrindas kitoms sritims: `docs/KATALOGAS-FORMATAS.md`, schema be uždaros kategorijų sąrašo, `tools/variantai-validate.js`, `N.Variantai.registruok`.
## Prašymai
→ FABLE: rašyti `app/data/katalogas/fable-<kat>.json` + `fable-indeksas.json` pagal `docs/KATALOGAS-FORMATAS.md` (ne savo schemos / UI); prieš push – `node tools/variantai-validate.js`; kategorijos, kurioms trūksta 3D atitikmens (`taikymas.objektas`) – parašyti čia, pridėsiu.
→ P: `katalogas-sync.js` neturi trinti `fable-*.json`, o `indeksas.json` turi gauti `"papildomi": ["fable-indeksas.json"]`, kai tas failas yra; `ui-variantai.js` `apply()` → `N.VariantaiTaikymas.taikyk` (arba `variantai-integracija.js`) – laiptai, virtuvės, vonios, šviestuvai, baldai keistų 3D, ne tik spalvą.
