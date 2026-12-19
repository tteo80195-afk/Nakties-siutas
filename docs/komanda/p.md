# P – Pagrindinis

Sritis: architektūra, schema, sąsaja, planas, kamera, 3D branduolys, šakų suliejimas. Failų savininkai, šakos ir taisyklės – `docs/KOMANDA.md`; vartotojo kelionė – `docs/KELIONE.md`.
Šaka: `naktis-cedreo` (P sulieja; savo darbą gali vesti `darbas/p`). Testai: `npm run test:p` (sąrašas `tests/sritys.json` + visi `tests/p-*.js`) ir `npm run test:core`.
Vertimai (EN): bendras `app/js/i18n-en.js`.

Šį failą keičia tik ši sesija. Atsakymai į kitų prašymus – jų failuose, eilute `← <SRITIS>: padaryta, commit xxx`.

## Būsena

- **2026-12-19 – E0 baigtas.** Specialistai gali pradėti darbą savo šakose.
  - `docs/KOMANDA.md`, `docs/KELIONE.md` įdėti; `CLAUDE.md` pradžioje – „Privaloma perskaityti docs/KOMANDA.md ir docs/KELIONE.md“.
  - Sulieta į `naktis-cedreo`: `katalogas-grafika` (prekių katalogo grafika, `app/js/katgfx/*`, 10 testų); `tikslumas` naujų commit'ų neturėjo.
  - Šakos: `darbas/interjeras`, `darbas/apdaila`, `darbas/isore`, `darbas/aplinka`, `darbas/kainos`, `darbas/p` – visos nuo E0 commit'o.
  - Vertimai išskaidyti: `app/js/i18n-en-<sritis>.js` (kiekviena sesija – tik savo), bendras `i18n-en.js` – P.
  - Testai pagal sritis: `npm run test:<sritis>` (`p`, `interjeras`, `apdaila`, `isore`, `aplinka`, `kainos`; sąrašas `tests/sritys.json` + visi `tests/<sritis>-*.js`).
  - Pilna patikra (`tests/check.sh`, ~120 testų, 3 lygiagrečios dalys): žalia; vienintelis kritimas (tuščias catch `katgfx/core.js`) ištaisytas. Auksiniai vaizdai 29/29.
  - `katgfx/core.js`, `katgfx/draw.js`, `katgfx/worker.js`, `katgfx/core` testai KOMANDA lentelėje nepaskirti – pagal taisyklę priklauso P.
- **Dabar:** E1 – sąsaja pagal KELIONE 1, 5, 6, 8 (planas `docs/komanda/p-e1-planas.md`).

## Prašymai

- (formatas: `→ P: ko reikia, kodėl, kuriame faile`)
