# Licencijų auditas (2026-12-28, KOKYBĖ; `59e22ab3`) → KOORDINATORIUS

CLAUDE.md leidžia tik CC0, MIT, Zlib (CC BY 4.0 – kadastro riboms). Šie failai **neatitinka taisyklės** ir `docs/licencijos.md` neaprašyti (26 eilutė žada, kad įrašys juos pridėję agentai – neįrašyta).

| Failas | Licencija | Kur naudojama |
|---|---|---|
| `app/vendor/fonts/WorkSans-Regular.ttf`, `-Bold.ttf`, `OFL.txt` | SIL OFL 1.1 | PDF (`app/js/export.js`) |
| `app/vendor/pdf.min.js`, `pdf.worker.min.js` | Apache 2.0 | PDF planų skaitymas |
| `app/vendor/jspdf.umd.min.js` | MIT, bet viduje Adobe JPEG koduotuvas BSD 3 sąlygų | PDF eksportas |
| `app/vendor/pathtracer.min.js` (~4229 eil., glslSmartDeNoise) | BSD 2-Clause dalis (aprašyta tik MIT) | foto režimas |
| Inter (Google Fonts, `app/index.html:9–10`) | SIL OFL 1.1, kraunama iš išorės | sąsaja |

**Sprendimas koordinatoriaus / savininko:** (a) leisti OFL, Apache 2.0 ir BSD (visos leidžia komercinį naudojimą, reikia palikti licencijos tekstą) ir įrašyti į `docs/licencijos.md`, arba (b) pakeisti bibliotekas. Rekomenduoju (a): pdf.js ir jsPDF keisti brangu.

Smulkiau: `three.min.js` (ir Mokykloje `mokykla.html`) palikta tik SPDX žyma be MIT leidimo teksto; kadastro numerio pavyzdį (`app/js/siteplan.js:581`) verta pakeisti aiškiai išgalvotu.

Švaru: raktų, žetonų, asmens kodų, IBAN istorijos tekstiniuose failuose nerasta (paieška pagal šablonus); EXIF GPS nėra; HDRI ir ambientCG įrašyti kaip CC0; katalogai be parduotuvių paveikslų. Netikrinta: ~2 290 ekrano nuotraukų vizualiai, tekstai nelyginti su parduotuvių puslapiais.
