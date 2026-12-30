# PRODUKTAS e1230 – būsena

## Būsena (2026-12-30)
- 1 užd. (pirmos 5 min.) – **padaryta**: neaiškumai 14 → `docs/produktas/pirmos-5-min.md`; 4 įvadai, `tests/pagalba-ivadai.js` 8/8 (1440×900 ir 390×844); core 7/7, golden 29/29, konsolėje 0 klaidų.
- 2 užd. (tekstai) – **padaryta lentelė**: 43 pataisos `docs/produktas/tekstai.csv` + taisyklės `tekstai.md`; `node tests/pagalba-tekstai.js` (laukia 43, įdėta 0 – keičia failų savininkai).
- 3 užd. (pristatymas) – **padaryta**: `svetaine/index.html` (vienas failas, 987 KB, be išorinių nuorodų ir kainų), `python3 -I svetaine/surinkti.py`; `tests/pagalba-svetaine.js` PASS 1440 ir 390. Nepaskelbta.
- Toliau: 4 (žinynas), 5, 6, 7.
- PARUOŠTA: (1 užd.) – žr. paskutinį šakos commit.

## Sprendimai
- Įvadas pats neatsiveria (tik paspaudus) – saugiau, netrukdo mokantiems.
- Testai `tests/pagalba-*.js` (etape reikalaujami testai, nors sąraše `tests/` nepaminėtas).

## Prašymai
→ PAGRINDINIS: `app/index.html` prieš `</body>`: `<link rel="stylesheet" href="css/pagalba-ivadas.css"><script src="js/pagalba-ivadas.js"></script>` (kol neprijungta, testas įdeda pats).
→ PAGRINDINIS: radiniai N2–N11, N13, N14 (`docs/produktas/pirmos-5-min.md`). N5 („Viskas nemokama“ gide) – pirmiausia.

→ PAGRINDINIS / savininkai: `docs/produktas/tekstai.csv` (stulpelis „kam“); pakeitus tekstą – ir `i18n-en*.js` raktą.
