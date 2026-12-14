# Angų žymėjimas ir langų bei durų žiniaraštis – P2D-08

Sugeneruota: 2026-12-14 09:49 · `node tests/angu-ziniarastis.js`.

**Rezultatas: 0/3, konsolės klaidų 2.**

Kiekvienas langas ir durys gauna tipo žymenį (L1, L2… – langai, D1, D2… – durys; vienodi gaminiai – tas pats žymuo). Plane prie angos – žymuo ir „plotis×aukštis, h=palangė“ mm (langai patalpos pusėje, durys – priešingoje varčiai pusėje, lygiagrečiai sienai; DXF sluoksnis ANGU_ZYMES). Lapas B-50 „Langų ir durų žiniaraštis“ (Brėžiniai → Planai): eskizas, žymuo, tipas, rėmas, dydis, palangė, kiekis, plotas, Uw, vnt. kaina, suma, aukštai. Kodas – `app/js/opening-sched.js`, žymenys plane – `drawings.js` `openingTags`.

Patikros kiekvienam šablonui: visi modelio langai ir durys pažymėti; kiekvieno tipo kiekis = modelio angų su tuo pačiu tipu, rėmu, dydžiu ir palange skaičius; kiekių suma = modelio angų skaičius; žiniaraščio suma = sąmatos langų ir durų eilučių suma (langas, montavimas LAN-06, palangės LAN-07/08, durys su rankena); kiekvienam žymeniui plano SVG yra ir žymuo, ir dydžio užrašas; pakeitus lango plotį (+300 mm) atsiranda naujas tipas, keičiasi plano užrašas ir žiniaraščio eilutė.

| Šablonas | Langai | Durys | Tipai | Modelis = žiniaraštis | Suma € = sąmata € | Žymės plane | Persidengia | Pakeitimas | Rezultatas |
|---|---|---|---|---|---|---|---|---|---|
| seimos-100 | 10 | 9 | 11 | 19 = 19 | 12019 = 12019 | 19/19 | 0 | 1500×1000, h=1100 → 1800×1000, h=1100 | ✗ |
| dviaukstis-180 | 17 | 16 | 13 | 33 = 33 | 18148 = 18148 | 33/33 | 0 | 1500×1000, h=1100 → 1800×1000, h=1100 | ✗ |
| su-garazu-120 | 11 | 11 | 13 | 22 = 22 | 13228 = 13228 | 22/22 | 0 | 1500×1000, h=1100 → 1800×1000, h=1100 | ✗ |

## Žiniaraštis – seimos-100

| Žymuo | Tipas | Rėmas | Dydis, mm | Palangė, mm | Kiekis | Plotas, m² | Uw | Vnt. €| Suma € | Aukštai |
|---|---|---|---|---|---|---|---|---|---|---|
| L1 | Dvivėris | PVC A++ (82 mm, šilčiausias) | 1500 × 1000 | 1100 | 1 | 1,50 | — | 540 | 540 | 1 aukštas |
| L2 | Vienvėris | PVC A++ (82 mm, šilčiausias) | 900 × 1000 | 1100 | 1 | 0,90 | — | 324 | 324 | 1 aukštas |
| L3 | Dvivėris | PVC A++ (82 mm, šilčiausias) | 1500 × 1500 | 850 | 3 | 6,75 | — | 753 | 2 259 | 1 aukštas |
| L4 | Iki grindų | PVC A++ (82 mm, šilčiausias) | 1200 × 2300 | 0 | 1 | 2,76 | — | 784 | 784 | 1 aukštas |
| L5 | Stumdomas terasos (HST) | PVC A++ (82 mm, šilčiausias) | 3000 × 2300 | 0 | 1 | 6,90 | — | 4 996 | 4 996 | 1 aukštas |
| L6 | Siauras vertikalus | PVC A++ (82 mm, šilčiausias) | 400 × 2000 | 300 | 1 | 0,80 | — | 258 | 258 | 1 aukštas |
| L7 | Vienvėris | PVC A++ (82 mm, šilčiausias) | 600 × 900 | 1400 | 1 | 0,54 | — | 199 | 199 | 1 aukštas |
| L8 | Vienvėris | PVC A++ (82 mm, šilčiausias) | 600 × 600 | 1500 | 1 | 0,36 | — | 148 | 148 | 1 aukštas |
| D1 | Vidaus durys – lygios | vidaus | 800 × 2100 | — | 7 | 11,76 | — | 194 | 1 358 | 1 aukštas |
| D2 | Vidaus durys – su stiklu | vidaus | 800 × 2100 | — | 1 | 1,68 | — | 394 | 394 | 1 aukštas |
| D3 | Lauko durys – klasikinės | lauko | 1000 × 2100 | — | 1 | 2,10 | — | 760 | 760 | 1 aukštas |

![Plano fragmentas su angų žymenimis](angu-zymes-planas.png)

![Langų ir durų žiniaraštis](angu-ziniarastis.png)

## Konsolės klaidos

- Cannot read properties of undefined (reading 'areas')
- Cannot read properties of undefined (reading 'Structure')
