# Stilių rinkiniai (sritis 17)

Kodas: `app/js/styles.js` (`N.STYLES`, `N.applyStyle`, `N.styleDelta`), kortelės – `app/js/catalog-ui.js` (`styleBlock`, `N.styleThumb`).

## 15 rinkinių (buvo 9)

| Raktas | Pavadinimas | Esmė |
|---|---|---|
| scandi | Skandinaviškas | Šviesus medis, balta, pilkšvai mėlyni akcentai |
| minimal | Modernus minimalistinis | Balta, šviesiai pilka, mikrocementas, juodi akcentai |
| industrial | Industrinis | Betonas, klinkeris, juodas metalas, tamsus medis |
| classic | Klasikinis | Eglutės parketas, kreminės sienos, filenginės durys |
| country | Kaimo / sodybos | Pušis, medinės lubos, žalsvi ir smėlio tonai |
| japandi | Japandi | Šviesus ąžuolas, molio ir šalavijų tonai |
| dark | Šiuolaikinis tamsus | Riešutas, grafito ir naktinės mėlynos sienos |
| mediterranean | Viduržemio | Terakota, balti tinkuoti paviršiai |
| boho | Boho | Žemės tonai, natūralūs pluoštai |
| **farmhouse** | **Modernus kaimo** | Balta lentelių apdaila, juodas skardinis stogas, masyvo stalviršis |
| **loft** | **Loftas** | Mikrocementas, raudona plyta, juodas metalas |
| **coastal** | **Pajūrio** | Balintas ąžuolas, jūros ir smėlio tonai, raudonas čerpių stogas |
| **eco** | **Ekologiškas** | Ąžuolas ir kamštis, medinės lamelės, medinis fasadas |
| **neoclassic** | **Modernioji klasika** | Prancūziška eglutė, marmuras, tamsiai mėlyna virtuvė |
| **warm** | **Šiltas minimalizmas** | Šiltas mikrocementas, smėlio tonai, tadelaktas, paslėptos durys |

Nauji rinkiniai naudoja kainų katalogo medžiagas su LT kainomis (KAT-GRD-003/011/016/022/040/041/050, KAT-SNA-002/022/031/034, KAT-VIR-033), todėl jų kainų skirtumas remiasi lentele.

## Miniatiūros

Kiekviena kortelė turi SVG miniatiūrą (168×64, `N.styleThumb`): kairėje – interjeras (grindų raštas pagal tekstūrą, sienos, akcentinė siena, virtuvė su stalviršiu, sofa, durys), dešinėje – eksterjeras (fasadas, viršutinis frontonas, stogas, rėmų spalva, lauko durys, cokolis). Spalvos imamos iš rinkinio medžiagų, todėl miniatiūra visada atitinka rinkinį.

## Patikra

`scratchpad/kat/styles-test.js` (Playwright, prievadas 8173) – **30 / 30 OK** (15 rinkinių × 2 šablonai):
- pritaikius rinkinį patikrinta, kad visos rinkinyje apibrėžtos medžiagos atsidūrė savo vietose (seimos-100 – 45 patikros, dviaukstis-180 – 74);
- kortelėje prieš pritaikymą rodomas kainų skirtumas sutampa su faktiniu sąmatos skirtumu po pritaikymo, Δ = 0 visais atvejais (tikrinama ir DOM tekste);
- kiekviena kortelė turi miniatiūrą; konsolėje klaidų nėra.

| Rinkinys | seimos-100, T | dviaukstis-180, T |
|---|---|---|
| Skandinaviškas | +838 | +3 317 |
| Modernus minimalistinis | +12 009 | +27 620 |
| Industrinis | +4 410 | +18 575 |
| Klasikinis | +15 624 | +20 644 |
| Kaimo / sodybos | +10 228 | +12 967 |
| Japandi | +9 541 | +18 379 |
| Šiuolaikinis tamsus | +24 031 | +30 884 |
| Viduržemio | +12 267 | +16 825 |
| Boho | +11 710 | +20 242 |
| Modernus kaimo | +6 104 | +7 436 |
| Loftas | +5 005 | +19 496 |
| Pajūrio | +13 922 | +20 157 |
| Ekologiškas | +9 899 | +13 753 |
| Modernioji klasika | +14 130 | +19 297 |
| Šiltas minimalizmas | +14 780 | +20 210 |

(Rodyta = faktas kiekvienoje eilutėje.)

Ekrano nuotraukos: `stiliai.png` (stilių skydelis), `stiliai-miniaturos.png` (visos 15 miniatiūrų).
