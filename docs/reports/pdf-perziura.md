# PDF peržiūra programoje

Sugeneruota: 2026-12-19 10:55 · `node tests/pdf-perziura.js` · seimos-100.

**Rezultatas: 3/3, konsolės klaidų 0.**

Paspaudus „Kurti PDF“ (arba meniu „Statybos leidimo paketas (PP)“) dokumentas atidaromas dialoge „PDF peržiūra“: visi puslapiai atvaizduojami pdf.js (vendor/pdf.min.js) be atsisiuntimo; „Atsisiųsti PDF“ atsisiunčia failą, „Uždaryti“ – ne.

Kliento šablonas: viršelis, 2 vizualizacijos (lauko ir vidaus), apstatyti aukštų planai su plotais, gatvės ir kiemo fasadai (spalvoti), plotų lentelė, specifikacija ir kaina; 3D peržiūros QR kodas, kai PDF lange įrašyta nuoroda (saugoma `p.viewerUrl`), kitaip – vieta su paaiškinimu. QR koduotojas – pdf-preview.js `N.QR` (ISO/IEC 18004, M lygis, 1–10 versija); patikrintas jsQR dekoderiu (5 tekstai iki 150 baitų, versijos 1–8).

| Atvejis | Puslapių PDF | Atvaizduota peržiūroje | Tuščių | Atsisiuntimų iki paspaudimo | Atsisiųsta paspaudus | Vizualizacijų | QR | Laikas |
|---|---|---|---|---|---|---|---|---|
| klientas su QR | 7 | 7 | 0 | 0 | taip | 2 | https://example.lt/namas/3d | 28 s |
| klientas be nuorodos | 7 | 7 | 0 | 0 | taip | 2 | vieta su paaiškinimu | 14 s |
| PP paketas | 21 | 21 | 0 | 0 | taip | — | — | 12 s |

![PDF peržiūra](pdf-perziura.png)


