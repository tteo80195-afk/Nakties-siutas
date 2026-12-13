# 2D plano greitis (CED-07)

Matavimas: 2026-12-13, headless Chromium su SwiftShader (programinis piešimas, be GPU), langas 1440×900. Šablonas seimos-100, 1 aukšte baldai dauginami iki N. Kadro laikas – nuo veiksmo iki kito `requestAnimationFrame` (įskaitant naršyklės piešimą), 20 bandymų mediana. 16,7 ms = 60 kadrų/s.

| Baldų aukšte | Priartinimas (pelės ratukas) | Tempimas | Pilnas perpiešimas po pakeitimo | iš jo baldų patikra |
|---|---|---|---|---|
| 100 | 16,9 ms | 16,9 ms | 8 ms | 6 ms |
| 1 000 | 16,9–23 ms | 17–20 ms | 53 ms | 32 ms |
| 5 000 | **16,3 ms** | **16,7 ms** | 275 ms | 184 ms |

Prieš optimizavimą (5 000 baldų): priartinimas 141 ms, pilnas perpiešimas 805 ms, baldų patikra 642 ms.

## Kas padaryta
- Tempiant ir priartinant keičiama tik SVG transformacija ir tinklelis (`viewOnly`), turinys neperstatomas. Šriftai ir linijų storiai perskaičiuojami, kai ratukas sustoja (po 140 ms).
- Dideliame plane (> 800 elementų) per tempimą ir priartinimą perstumiamas visas SVG CSS transformacija `will-change: transform`. Jį sudeda GPU kompozitorius, todėl kadras nepriklauso nuo elementų skaičiaus. Plano turinys perpiešiamas po 160 ms ramybės.
- Baldų patikra (`furncheck.js`): poros atrenkamos rūšiuojant pagal x, laisvos erdvės atstumai „antspauduojami“ tik kliūties aplinkoje (O(kliūčių plotas), ne langeliai × kliūtys). Rezultatas kešuojamas pagal projekto versiją, o tempiant baldą neskaičiuojamas.

## Ribos
- Pilnas perpiešimas po pakeitimo su 5 000 baldų užtrunka 275 ms, t. y. vienas trūkčiojimas po kiekvieno pakeitimo. Realiuose namuose būna 60–140 baldų (28 šablonai), o ten perpiešimas trunka 8–25 ms.
- Matuota be GPU. Tikrame kompiuteryje SVG piešimas greitesnis, bet tai nepatikrinta.
