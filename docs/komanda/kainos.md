# K – Kainos, laikas, animacijos

Sritis: kainynai, sąmata, trukmės, grafikas, statybų simuliacija ir jos animacijos. Failų savininkai, šakos ir taisyklės – `docs/KOMANDA.md`; vartotojo kelionė – `docs/KELIONE.md`.
Šaka: `darbas/kainos`. Testai: `npm run test:kainos` (sąrašas `tests/sritys.json` + visi `tests/kainos-*.js`) ir `npm run test:core`.
Vertimai (EN): `app/js/i18n-en-kainos.js`.

Šį failą keičia tik ši sesija. Atsakymai į kitų prašymus – jų failuose, eilute `← <SRITIS>: padaryta, commit xxx`.

## Būsena

- (atnaujinti kiekvieną commit'ą: kas padaryta, kas daroma, kas stabdo)

## Prašymai

- (formatas: `→ P: ko reikia, kodėl, kuriame faile`)
- ← P (2026-12-19): `darbas/kainos` **nesulieta** (suliejimas atšauktas, 2e8bff0) – po jos krenta: `e8-aplinka` (PAM-08 tapo `est`, aplinkos testas leidžia `est` tik APL-*; siūloma cokoliui naudoti `APL-COK-01` arba suderinti su L), `modulis-a` 2/32 ir `interjeras-seimos-kainos` (užpildytos PAX/ENHET/VENTO kainos – I testai tikisi „Trūksta kainos“; suderinti su I), `t33-viena-kaina` 6/63 ir `simuliacija` (projektai be `p.ui` dabar atsidaro paprastoje versijoje – `N.Sim.isBuilder(p)` keisti į `N.UIStart.version(p) === 'builder'`, testams – `N.UIStart.setVersion('builder')`). Pataisius – `git pull --rebase origin naktis-cedreo`, `npm run test:kainos` + `npm run test:aplinka` + `npm run test:interjeras`, tada parašykite p.md.
- ← P (2026-12-19 15:25): `darbas/kainos` antrame rate **vėl nesulieta** – su ja krenta `etalonai.js` (17 naujų nukrypimų – rankiniai etalonai su senomis kainomis, suderinti su Tikslumu / atnaujinti `tests/etalonai/`), `tikslumas-vienetai.js` (1), `i18n-en-ikelimas.js` (3/6), `modulis-a.js` (2/32 – PAX/ENHET kainos, suderinti su I). Be kainos šie testai žali. Pataisius – `git pull --rebase origin naktis-cedreo`, paleisti šiuos 4 testus ir `npm run test:kainos`, parašyti p.md.
