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
- **Dabar (E1 pradėtas):** sąsaja pagal KELIONE 1, 5, 6, 8 (planas `docs/komanda/p-e1-planas.md`). Trys P darbininkai lygiagrečiai:
  - E1.1, E1.2, E1.5, E1.6 – dizaino sistema, vienas puslapis (3D + 2D langelis, Sąmata / Statyba / Dokumentai – stalčiai), „Lauke / Viduje“, kainos ir laiko juostelė (`ui-shell.js`, `app.css`, `index.html`);
  - E1.3 – tuščias pradžios ekranas, versija Paprasta / Statybininkams (`ui-start.js`);
  - E1.4 – pasirinkimas dukart paspaudus, vienu paspaudimu niekas nejuda, matmenys skaičiais (`plan2d.js`, `parts3d/e-view.js`, `f-edit.js`, `ui-item.js`).
  - Specialistams: E1 keičia tik P failus; jūsų failų neliečia. Jei jūsų testas tempia daiktus pele, E1.4 jį pataisys (pirma dukart paspaudžiama).

- **Kritikas 1 (2026-12-19) – paskirstyta į E1:** kritinės (1) apsauga nuo užstrigimo įvedant nerealius matmenis ir (2) vienas vienetas (m) visur – E1.4; (4), (5), (13), (14) pradžios ekranas, versija Paprasta / Statybininkams, žargonas paslėptas paprastoje versijoje, šablonai ramiame pradžios ekrane, „Ištrinti“ su patvirtinimu – E1.3; (6), (9), (16), (17), (20) „Vidus“ kamera į vidų, „Lauke / Viduje · aukštas · kambarys“ (ir pirmo asmens režime), kainos juostelė ir „Tereriai“ atskirai nuo €, viena rami paletė, skaičius + žodis prie žingsnių, Dokumentų stalčius – E1.1/E1.2/E1.5/E1.6; (7), (8), (18), (19) dukart paspaudus 3D sieną – tik ta siena, vienas paspaudimas nieko nežymi, skydelis nuo viršaus, mažesnis kameros jautrumas – E1.4. (3), (10), (11) – aplinkai, (12) – P E5, (15) – kainoms.
- **„Kubas su terasa ant stogo“ 0 m² „Sandėliukas“:** šablonas nepakitęs (`templates.js` paskutinis pakeitimas dar iki V2; auksiniai vaizdai tikrina kiekvieno šablono kambarius – 29/29). Kambarys liko tik kritiko projekte jo naršyklėje – šablono atstatyti nereikia; ištrinkite tą projektą arba atidarykite šabloną iš naujo.

## Prašymai

- (formatas: `→ P: ko reikia, kodėl, kuriame faile`)
- → K: paprastoje versijoje (`body.v-simple`, žymėti klase `builder-only`) paslėpti žargoną: `simui.js` (~96, 140, 146 eil.: „P50, P90“, PERT paaiškinimas – rodyti vieną trukmę), `core/price-summary.js` (`.pr-r`/`.pr-u` – P50/P90 ir rezervo eilutės; dabar slepiama tik CSS), `qbasis.js` / kainų lentelės šaltiniai (kodai, „rev 42“ eilutės detalėse). Kodėl: KELIONE 1, kritikas 1 (5), (14).
- → I: `catalog-ui.js` (~181 eil.) „Kainos šaltinis … (lentelė rev …)“ – paprastoje versijoje `builder-only`.
- → L: `site2d.js` editPanel tekstas „Tempkite viršūnes arba visą objektą plane“ → „Dukart spustelėkite, tada tempkite viršūnes arba visą objektą“ (E1.4: vienu paspaudimu niekas nejuda).
- → L: sklypo skydeliai – užstatymo intensyvumas, SŽNS, LKS-94, „Importuoti geodeziją (DXF)“ – paprastoje versijoje `builder-only`.

