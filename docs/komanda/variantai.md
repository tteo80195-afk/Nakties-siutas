# VARIANTAI – katalogai ir variantų pasirinkimas (šaka `darbas/variantai`, sulieja P)
Testai (iki `test:variantai`): `node tests/variantai-{importas,katalogas,aprepitis,filtrai,perziura,ui}.js`. Duomenys `data/katalogas/` (ne `app/data/`).
## Būsena
- **Padaryta:** schema; importeris `node tools/variantai-import.js --git origin/duomenys/informatoriai` (CSV atpažįsta pagal antraštę – nauji informatorių failai įtraukiami patys; validacija, dublikatai, >90 d.) – 3448 produktai (paskutinis importas: informatorių šaka 1f09326); generatorius `node tools/variantai-gen.js` – 1363 variantai (langai, durys, stogai, laiptai, turėklai, virtuvės, vonios, lubos, aplinka + nuorodos į `data/materials`; kaina tik iš kainyno kodų, koef. ≠ 1 = „prielaida – tikslinama“); 14/14 kategorijų ≥ 3 lygiai ir ≥ 10 vizualių.
- **Pasirinkimas:** `app/js/variantai-katalogas.js` (filtrai kaina/lygis/stilius, KatGfx adapteris) + `variantai-ui.js` (skydelis) + demo `app/variantai-katalogas.html`.
- **Žinomos spragos:** virtuvių ir vonių komplektų miniatiūros bendros (virtuvė – spalvos kortelė); laiptų miniatiūros (H≥2,5 m) atrodo kaip plona įstriža; stogų formos miniatiūroje nematomos (rodoma tik danga).
## Prašymai
→ P: `tests/sritys.json` pridėti `"variantai": []`, `package.json` – `test:variantai`; į `index.html` įdėti `variantai-katalogas.js` + `variantai-ui.js` ir prijungti `N.VariantaiUI.mount(host,{kategorija,onPick})` (onPick gauna įrašą; kainos – `rec.kaina.sudetis` kainyno kodai); patvirtinti `data/katalogas/` ir `tools/variantai-*.js` kaip VARIANTAI failus.
→ I: virtuvių ir vonių komplektų miniatiūroms reikia `kitchen.js` peržiūros (`rec.variantai.parametrai`: planas, fasadas, stalviršis). → A: `g3d-laiptai` miniatiūra aukštiems laiptams.
