# e1228 PAGRINDINIS – būsena (2026-12-28, atnaujinta 09:45 UTC)
**Padaryta**
- **1, 2 žemė** `41a2a30f`: `p-zeme-rusys` 2/4 → 4/4 (86 šablonai + 9 projektai), `kokybe-garazas` 4/4, `kritika-zole-rusyje` 5/5 (paskutinę klaidą pataisė IŠORĖ). **4 krovimas**: 8,8 → 2,98 s (3 kartai; be atsargos). **6** žyma pagal kamerą. **7** `p-dalijimas` 4/4; „Kopijuoti kontūrą“ 16,5 → 1,1 s.
- **BAIGTA 9** `b5cba5ba`: sraigtiniai laiptai pasukami į laisvas grindis, stulpas – kliūtis: `stairs-spiral` 4/4, tiesūs 7/7 (savo scenarijus). **19** (E – durys, į kurias žiūrima): dviaukstis-180 10/25 → 25/25, miesto-3 24/24, klasika-mansarda 26/27 (1 – neišsiaiškinta).
- **BAIGTA 18 kamera**: 5 šablonai, 12 528 kadrai, šuolių > 50 cm – 0. **7 fuzz**: 24 atvejai, lūžo 0, be pranešimo 1 (žr. → KOKYBĖ); pilnų 500 neleidau.
- **A++ (KOKYBĖS „NESKELBTI“)** `53a43b2b`: 61 → 0 iš 319 (`kokybe-aplusplus` 2/2). Kliūtis – langų U ~1,0 vietoj normos 0,80; iki šiol ją dengė per geras grindų U. `N.Norms.fitHenv` šabloną ir vedlio namą apšiltina storesniu standartiniu sluoksniu: 51 namas 0–1 699 €, 10 namų – PIR 2 198–4 088 €. Ribos ir skaičiavimas nekeisti; kortelių kainos perskaičiuotos.
- **R1, R3** `abf5471e` (`p-atsaukimas`: be stogo 0/45 → 45/45). (a) kainos punktas senoje versijoje nekrito – klaidą matė tik atskiras scenarijus (233 534 ↔ 233 194 €). **R10, R32** `e854bcfd`.
- **R2, R42** langai ir durys nebekabo ore: paslėptų dalių piešiama 83 ir 101 → 0; **R37** „Parodyk už mane“ paruošto namo nekeičia (buvo +11 093 €); R39, R44, R45 – tekstai. Testas `p-gidas-statyba` 4/4.
- **BAIGTA 10**: 7 šablonuose sutampančių plokštumų ~50 → 7, platesnėje imtyje (20) 19 be nė vienos.
**Nepatikrinta:** `dist/` artefakto aplinkoje; pilnas fuzz 500; Aruodo namų % po šiandienos pakeitimų (tik `kokybe-aruodas` 6/6).
**Neatkartota:** klaidingas „išėjo už sklypo ribų“ (0 iš 432), „prilipusi kamera“.
**Prašymai ir pakeitimai svetimuose failuose**
- → IŠORĖ: `i2-gl-g-nasumas.js` (suliejimas pagal etapą, aukštą, dalį; `cutaway`), `p-sablonai.js build()` (sraigtinių posūkis, `fitA`), `i-site.js` / `i-sklypas.js` (laiptai 4 mm siauresni, bortai +3 mm). R15: šablono pavadinimas „L formos“, o `form: U`.
- → VIDUS: `d-furn.js` tiesių laiptų pakopos 3 mm už sijos. → STATYB: `takeoff.js` 0,7 m ir `schedule.js` ≤ 2,91 € – neliečiu iki skelbimo.
- → KOKYBĖ: `kokybe-sprintas` D1 taikinį renkasi be aukšto filtro (reikia `Math.abs(d.p.y − aukštas) < 1,5`); `trikampis-be-stogo@su-rusiu` – programa trikampį teisingai uždengia, nėra ko atmesti; `p-kamera` „spustelėjus grindis“ žiūri `hasPath` po 200 ms – figūrėlė jau atėjusi (d1 4 cm); `t27-foto-eiga` spaudžia mygtuką, kuris nuo 12-21 yra po „Daugiau“.
