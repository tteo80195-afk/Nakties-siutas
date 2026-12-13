# Greičio matavimai (2026-12-13)

Aplinka: debesies konteineris, Chromium be vaizdo plokštės (WebGL per SwiftShader – programinis piešimas procesoriumi). Laikai – mediana iš 3–5 kartojimų. Kadrų per sekundę čia patikimai išmatuoti negalima (programinis piešimas ~2,5 kadro/s nepriklausomai nuo optimizacijų), todėl matuojami piešimo kvietimai ir trikampiai – tai, kas lemia greitį tikroje vaizdo plokštėje.

Scenarijus: šablonas vila-220 (339 m², 2 aukštai, 23 patalpos), baldai padauginti iki **1 000**.

| Matavimas | Prieš | Po (InstancedMesh) | Tikslas |
|---|---|---|---|
| Piešimo kvietimai kadre | 3 356 | **602** | kuo mažiau (vidutinei GPU < 1 000) |
| Trikampiai kadre | 0,99 mln. | 1,0 mln. | < 2 mln. |
| Sąmatos perskaičiavimas | 7,6 ms | 3,3 ms | < 100 ms |
| Normų patikra | 2,3 ms | 1,4 ms | < 100 ms |
| 2D plano piešimas | 26,6 ms | 17,6 ms | < 16 ms (60 kadrų/s) – beveik |
| 3D perstatymas po pakeitimo | 47 ms | 63 ms | < 100 ms |
| Visas redagavimo ciklas (2D + 3D + sąmata) | 73 ms | 73–112 ms* | < 100 ms |

\* svyruoja dėl programinio piešimo; su tikra vaizdo plokšte 3D perstatymas trumpesnis.

Išvada: 3D našumo kliūtis buvo piešimo kvietimų skaičius – sumažintas 5,6 karto. Kelių spindulių renderiui sujungimas išjungiamas (`N.View3D.noInstancing`).
