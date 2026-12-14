# Pakeitimų žurnalas, revizijos ir Δ sąmata – GRK-10, GRK-02

Sugeneruota: 2026-12-14 06:37 · `node tests/pakeitimai-revizijos.js` (šablonas seimos-100).

**Rezultatas: OK – 10/10 patikrų, konsolės klaidų 0.**

Kodas: `app/js/changes.js` (žurnalas, revizijos, debesėliai, PDF, `N.estimateDiff`), kabliukai `drawings.js` (build → debesėliai, sheetSVG → revizijų lentelė virš spaudo), `dxf.js` (sluoksnis REVIZIJOS, revizijos po kiekvienu brėžiniu). Meniu → „Pakeitimų žurnalas ir revizijos“.

## GRK-02: pakeitimo įtaka (Δ kiekiai ir Δ €)

Savybių testas A→B→A (kiekvienam pakeitimui: Δ(A→A) = 0 eilučių ir 0 €; Δ(A→B) = −Δ(B→A)):

| Pakeitimas | Δ eilučių | Δ € | A→B→A = 0 |
|---|---|---|---|
| langas +300 mm | 11 | 98 | ✓ |
| durų tipas | 2 | 168 | ✓ |
| stogo nuolydis | 12 | 2328 | ✓ |
| fasadas | 2 | 0 | ✓ |
| patalpos tipas | 3 | 362 | ✓ |
| daiktas pašalintas | 2 | -1083 | ✓ |
| šiltinimas | 2 | 985 | ✓ |
| šildymas | 1 | 4800 | ✓ |

Langas 1200 → 1500 mm: 11 eilutės per 95 ms (< 300 ms), Δ 97 €, šilumos nuostolių ΔH 0.29 W/K.

| Eilutė | Δ kiekis | Δ € |
|---|---|---|
| SIE-01 Keraminiai blokeliai – 1 aukštas | -0.4 m² | -22 |
| SIE-07 Sąramos virš angų | 0.3 m | 16 |
| LAN-11 PVC A++ (82 mm, šilčiausias) langas, dvivėris 150×150 | 2.25 m² | 518 |
| LAN-11 PVC A++ (82 mm, šilčiausias) langas, dvivėris 120×150 | -1.8 m² | -414 |
| LAN-06 Langų montavimas (šiltas) | 0.45 m² | 24 |
| FAS-01 Fasadas: tinkas – kreminis – 1 aukštas | -0.5 m² | -30 |
| LAN-08 Išorinė palangė | 0.3 m | 12 |
| SIL-01 Fasado šiltinimas: grafitinis eps 20 → 25 cm – 1 aukštas | -0.5 m² | -3 |
| LAN-07 Vidinė palangė | 0.3 m | 11 |
| SAP-02 Dažai – smėlio – Tėvų miegamasis | -0.4 m² | -8 |
| SAP-01 Sienų tinkavimas – Tėvų miegamasis | -0.3 m² | -6 |

## GRK-10: pakeitimas Nr. 1 per sąsają

- pasiūlyta: įrašyta būsena „prieš“, versija 0;
- modelyje langas +300 mm → patvirtinta: elementai openings:obkcmw0h; Δ 98.48 €, -0.5 darbo val.;
- „Prieš / po“: 2 planai, pažymėta 2 vietos, Δ lentelėje 11 eilutės;
- įtraukta → Rev A; 13 lapai – visuose revizijų lentelė virš spaudo; debesėlis plane: 1, fasaduose: N; kituose aukštuose debesėlių nėra; DXF REVIZIJOS objektų: 25;
- PDF „Pakeitimų nurodymas“: 1 psl., 11 Δ eilučių, vietos parašams (užsakovas, rangovas, projektuotojas);
- pakeitimas Nr. 2 (patalpos tipas + naujas daiktas) → Rev B: elementai rooms:mod, items:add; debesėlių plane 1; lentelėje Rev A ir B: taip.

Patikros: g2props ✓, g2win ✓, propose ✓, approve ✓, view ✓, include ✓, sheets ✓, dxf ✓, pdf ✓, revB ✓

Neįgyvendinta: žymėjimas telefone / 3D ir sinchronizacija neprisijungus (programa – tik kompiuteriui; žurnalas saugomas projekte ir sinchronizuojamas kartu su juo, pakeitimai turi unikalų uid).

![Plano lapas: revizijų lentelė ir debesėlis](revizija-debeseliai.png)

![Prieš / po](pakeitimai-pries-po.png)

![Pakeitimų nurodymas, 1 psl.](pakeitimu-nurodymas.png)


