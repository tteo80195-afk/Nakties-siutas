# Testuotojo radiniai T10, T15, T18, T19 – regresijos testas

Paleidimas: `node tests/tab-fokusas.js` (Playwright, 1440×900; veiksmai – spustelėjimai ir klaviatūra). Data: 2026-12-14.

**Rezultatas: 17/18.**

| Radinys | Patikra | Būsena | Pastaba |
|---|---|---|---|
| T15 | atidarius šabloną juosta paslėpta | OK | null |
| T15 | pažymėjus kambarį juosta rodoma | OK | sel=room |
| T15 | pažymėjus kambarį ir atidarius kitą šabloną juosta paslėpta | OK | null |
| T15 | perjungus skiltį juosta paslėpta | OK |  |
| T10 | Tab iš kambario „Plotis“ → „Ilgis“ | OK | fokusas f-rh |
| T10 | kambario plotis išsaugotas po Tab | OK | 580 → 600 cm |
| T10 | Enter išsaugo „Ilgis“, fokusas lieka, vienas atšaukimo žingsnis | OK | 1420 → 1430 cm, žingsnių +1, fokusas f-rh |
| T10 | Shift+Tab grįžta į „Plotis“ | OK | fokusas f-rw |
| T10 | Tab iš sklypo „Plotis“ → „Gylis“ | OK | fokusas f-sd |
| T10 | sklypo plotis išsaugotas | OK | 3100 |
| T10 | antras Tab – toliau, gylis išsaugotas | OK | d=4200, fokusas f-north |
| T10 | Ctrl+A be fokuso nežymi viso puslapio | OK | pažymėta simbolių: 0 |
| T18 | pranešimas „✓ Langai“ neuždengia mygtukų | OK | laisva vieta |
| T18 | pranešimas „✓ Kaina“ neuždengia mygtukų | OK | laisva vieta |
| T18 | pranešimas „Šablonas „Šeimos namas“ “ neuždengia mygtukų | OK | laisva vieta |
| T18 | mygtukuose nėra „Pataisyti: Taikyti:“ | OK | mygtukų 0, pasikartojančių 0 |
| T19 | įrankis „Kambarys“ toje pačioje vietoje (5 aukštai) | OK | pradžia: 438; + aukštas: 438; + rūsys: 438; + aukštas (3): 438; + rūsys (2): 438 |
| — | be konsolės klaidų | **NEPAVYKO** | PAGEERR: Cannot read properties of undefined (reading 'Structure') / PAGEERR: Cannot read properties of undefined (reading 'Structure') |

Pranešimo vietos: ✓ Langai → nieko; ✓ Kaina → nieko; Šablonas „Še → nieko.

Ekrano nuotraukos: `tab-fokusas-pranesimas.png` (pranešimas plano viršuje tarp aukštų stulpelio ir 3D), `tab-fokusas-aukstai.png` (5 aukštai, įrankiai vietoje).

Ką taisyta:
- T10 – `app.js`: Tab skydelyje įsimena kitą lauką; jei „change“ perpiešia skydelį, fokusas perkeliamas į naują to lauko kopiją (anksčiau naršyklė fokusavo ištrintą elementą ir fokusas dingdavo). Enter – naršyklės „change“ (vienas atšaukimo žingsnis). Ctrl+A be fokuso lauke nieko nežymi.
- T15 – `app.js`: `renderAll()` kviečia `renderMini()`, todėl nuėmus žymėjimą (šablonas, skilties keitimas) juosta paslepiama.
- T18 – `app.js`: pranešimas dedamas plano viršuje tarp aukštų stulpelio ir 3D lango; jei ten užimta – ekrano viršuje ar apačioje, kur neuždengia mygtukų. `norms.js`: „Taikyti: …“ be „Pataisyti:“ priešdėlio.
- T19 – `app.css`: aukštų sąrašas fiksuoto aukščio (3 aukštai, daugiau – slenkama), todėl įrankių juosta po juo nebejuda.
