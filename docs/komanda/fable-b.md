# FABLE-B – Aruodo namų kopijavimo spragos (šaka `darbas/fable-b`, sulieja P)
Testai: `npm run test:fable-b` – 8/8 žali (15:18 UTC, ant `naktis-cedreo` 23bf827d); karkasas `tests/fable-b/_narsykle.js`. Visi punktai žemiau → P: galima sulieti.
- 1) Garažo grindys žemės lygyje: naujas / garažu paverstas 1 a. garažas gauna `r.floorOff = −40` (`N.Arch.GARAGE_DROP`, `garageDoorDrop`); vartai iki grindų, cokolis po jais iškirptas (`b-build.js`), sienų juosta nedengia vartų (`b6-architektura.js`), baldai / automobilis ant nuleistų grindų (`d-furn.js`), pakopos į namą, sąmatoje nuleistos grindys; Išorės nuovaža (`facade.js garageRamps`) – nuo garažo grindų (lygiame sklype nebereikia); šlaite > 90 cm ar įkasta – įspėjimas su „Pataisyti“. `fable-b-garazo-grindys` 14/14.
- 4) Kambarys nuo 1 m²: techninė, sandėliukas, drabužinė, WC, skalbykla (`N.Apsaugos.roomMinOf`); „Auto“ 1–2 m² → sandėliukas. `fable-b-mazas-kambarys` 10/10.
- 5) Pastogės sienelė nuo 0 cm (`attic.js`, `L.knee0`). `fable-b-pastoges-sienele` 12/12.
- 6) Sublokuotas namas: sienos skydelyje „Bendra siena su kaimynu“ (`fable-b-sublokuotas.js`, `N.Party`, `p.exterior.party`): be langų / durų, be fasado apdailos, 3D kaimyno tūris (`b7-fable-b-sublokuotas.js`), ARCH-24 – kai KAINOS kodas bus sulietas. `fable-b-sublokuotas` 13/13.
- 7) Ištrynus kambarį jo baldai ir šviestuvai ištrinami kartu (`apsaugos.js enforceGone`, vienas atšaukimo žingsnis). `fable-b-kambario-trynimas` 10/10.
- 10) Terasa ant terasos – įspėjimas su plotu ir „Pataisyti“ (kodas `stack`), `fable-b-terasos` 8/8; trinkelių raštas „eglutė“ (`out-paving-herring*`, `pat: 'herring'`), `fable-b-trinkeliu-rastai` 8/8.
- Pakeisti svetimi testai: `p-apsaugos`, `p-durni` – „tiny“ kambarys 1 → 0,9 m² (1 m² sandėliukas / WC dabar leidžiamas).
## Nepadaryta (kitai sesijai)
- 2) Namas šlaite su gruntu prie sienos: `terrain.js ground0` – `p.site.bury`: kai natūrali žemė > aikštelės ir taškas ne namo stačiakampyje, grąžinti natūralią; `retainingWalls` – praleisti aukštesnę pusę; 3D reljefo tinklelyje reikia dvigubos linijos ties namo kraštu (kitaip žemė lenda į kambarius); langai po žeme – įspėjimas.
- 3) Priestato stogas / parapeto aukštis; 8) ūkiniai pastatai (K kainos ARCH jau yra, FABLE turi malkinę); 9) frontono langas, kampų lentos; 10) terasos apkarpymas ties riba; 4) niša fasade; 5) kambarys po mansarda – nepradėta. 11) – P.
- → P: šablonų ir „Greito namo“ garažai nepakeisti (auksiniai vaizdai) – norint, `r.floorOff = N.Arch.GARAGE_DROP` šablonų kūrime + `golden --write`. → K: „eglutės“ klojimo priedas.
