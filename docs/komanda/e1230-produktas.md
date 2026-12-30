# PRODUKTAS e1230 – būsena

PARUOŠTA: b676b453 (kodas ir puslapis; po jo tik ši būsena). `naktis-cedreo` nuo šakos pradžios (e6e6507b) nepasikeitusi. Sustota 2026-12-30 ~23:20 UTC savininko sprendimu.

## Padaryta
- 1 (pirmos 5 min.): 14 neaiškumų `docs/produktas/pirmos-5-min.md`; 4 įvadai `app/js/pagalba-ivadas.js` + css; `tests/pagalba-ivadai.js` – 4 keliai 1440×900 ir 390×844 PASS; core 7/7, golden 29/29.
- 2 (tekstai): 43 pataisos `docs/produktas/tekstai.csv`, taisyklės `tekstai.md`; `tests/pagalba-tekstai.js` PASS.
- 3 (pristatymas): `svetaine/index.html` (vienas failas, be išorinių nuorodų ir kainų), surinkimas `python3 -I svetaine/surinkti.py`; `tests/pagalba-svetaine.js` PASS. **Nepaskelbta.**

## Nebaigta
- Įvadai dar neprijungti prie `index.html` – programoje jų nesimato (testas įdeda pats).
- 43 tekstų pataisos neįdėtos (failai ne mano). Normų radinių (`norms.js`) ir katalogų tekstai neperžiūrėti.
- Įvadų EN vertimo nėra. Telefone nėra „?“ mygtuko, o įvado pabaiga jį mini – spręsti su žinynu (4 užd.).

## Nuo ko tęsti
4 (žinynas su `?`, ir telefone) → 5 (gamintojo režimas) → 6 (teisiniai juodraščiai) → 7 (Inter šriftas vietinis).
Pastaba 6-ai: projektai saugomi naršyklėje ir claude.ai paskyros db (`storage.js`); išorėn eina Google Fonts (`index.html`) ir kadastro užklausa į inspire-geoportal.lt (`siteplan.js`) – tai minėti privatumo juodraštyje.

## Reikia savininko leidimo (nedaryta)
- Skelbti `svetaine/index.html`.

## Sprendimai
- Įvadas pats neatsiveria (tik paspaudus). Testai `tests/pagalba-*.js`, nors failų sąraše `tests/` nepaminėtas.

## Prašymai
→ PAGRINDINIS: `app/index.html` prieš `</body>`: `<link rel="stylesheet" href="css/pagalba-ivadas.css"><script src="js/pagalba-ivadas.js"></script>`
→ PAGRINDINIS: radiniai N2–N11, N13, N14; N5 („Viskas nemokama“ gide) – pirmiausia.
→ PAGRINDINIS / savininkai: `docs/produktas/tekstai.csv` (stulpelis „kam“); pakeitus tekstą – ir `i18n-en*.js` raktą.
