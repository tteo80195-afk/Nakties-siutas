# Pjūvio perspektyva (4 sritis)

Sugeneruota: 2026-12-14 00:16 · `node tests/pjuvio-perspektyva.js`

3D vaizdas nupjaunamas A–A pjūvio plokštuma (`app/js/persp-section.js`). Plokštuma imama iš to paties `N.Drawings.secFrame` kaip 2D pjūvis, todėl naudotojui pastūmus A–A liniją plane pasislenka ir perspektyva.
Pjūvio paviršius – tie patys 2D pjūvio daugiakampiai (sienos, perdangos, pamatai, šiluma, žemė) su brėžinių legendos spalvomis ir brūkšniuote, uždėti ant plokštumos 1 cm atstumu. Kambariuose, 0,8–1,8 m už plokštumos, statomos žmonių figūros (1,78 / 1,68 / 1,20 m).
Nupjaunama ir šešėlių atvaizde (clipShadows), todėl nupjauta namo dalis šešėlio nemeta. Lapas įdėtas į kliento PDF (po vizualizacijų) ir į brėžinių PDF (po pjūvių).

## Patikra

| Šablonas | Pjūvis | Linija plokštumoje, cm | Matoma pusė = 2D žiūrėjimo kryptis | 2D sienų pjūviai 3D sienose | Siena atvaizde (RGB / legenda) | Šiluma atvaizde (RGB) | Žmonės | Laikas* | Rezultatas |
|---|---|---|---|---|---|---|---|---|---|
| seimos-100 | x=480 | 0.00 | taip | 2/2 | 107, 113, 125 / #6b7079 | 206, 199, 165 | 2 (Virtuvė su svetaine, Tėvų miegamasis) | 14.9 s | OK |
| kubas-160 | x=458 | 0.00 | taip | 4/4 | 108, 114, 126 / #6b7079 | 220, 215, 183 | 3 (Virtuvė su svetaine, Kabinetas, Miegamasis) | 14.4 s | OK |
| l-150 | x=710 | 0.00 | taip | 2/2 | 108, 113, 127 / #6b7079 | 220, 216, 181 | 2 (Virtuvė su svetaine, Svečių kambarys) | 11.4 s | OK |

\* programinis WebGL (swiftshader), 6 kadrai, 1600×1000; su vaizdo plokšte – kelis kartus greičiau.

Kriterijai: pjūvio linijos taškai nutolę nuo 3D plokštumos ≤ 0,5 cm; paliekama ta pusė, į kurią žiūri 2D pjūvis; kiekvieno 2D sienos pjūvio vidurys yra 3D sienos tūryje ties plokštuma;
atvaizde, projektavus ta pačia kamera, sienos pjūvio vietoje – legendos tamsi spalva (atstumas RGB < 60), šilumos vietoje – geltona; bent viena žmogaus figūra.

## Vaizdai

![seimos-100](pjuvio-perspektyva-seimos-100.jpg)
![kubas-160](pjuvio-perspektyva-kubas-160.jpg)
![l-150](pjuvio-perspektyva-l-150.jpg)



**Rezultatas: 3/3 šablonų OK, klaidų 0.**