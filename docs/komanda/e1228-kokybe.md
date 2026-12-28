# KOKYBĖ – etapas 2026-12-28 (`darbas/e1228-kokybe`)

## Padaryta
- `tests/kokybe-visas-kelias.js` + `docs/reports/visas-kelias.md`. Atskaita ant 9e3ba13e: 1280/1440/1920 171/225, 390 54/70.
- S1 testas taisytas: grindis ir pamatus skaito iš `D.constructions.floor/found` (6 ir 4 sluoksniai, U 0,133 / 0,316); `D.struct` jų neturi. Dabar S1 ✅.
- S6 testas taisytas: formules skaito iš `D.norms.rules` (39/39 su formule ir šaltiniu), o ne iš `N.Norms.check()` (4 radiniai). Dabar S6 ✅. Pridėtas šaltinio reikalavimas.
- Auksiniai „ŽINOMAI BLOGAS“ `dviaukstis-180-treciu`: **testas teisus, nekeičiau** – figūrėlė (320; 575) stovi pietinėje `dining6` kėdėje.

- ← STATYBININKAS (4aa4a425): `tikslumas-energija.js`, `energija-rankinis.js` skaičiavo grindų U iš lentelės; dabar iš sluoksnių (nepriklausomai, `tests/kokybe/iso13370.js`, ISO 6946/13370). Ant 36617945: 23/23 ir ≤ 2,9 % (buvo 17/20 ir 25,6 %); ant 3ffdd13e: 20/20, ≤ 1,4 %. Ribos tos pačios. **→ PAGRINDINIS: suliejant statybininką, sulieti ir šitą.**

## Daroma
- Greiti vartai ant 9e3ba13e (atskaita), tada ant naujausio `naktis-cedreo`.

## Liko
- „Padaryta“ punktų atrankos kas valandą · Aruodas ~09:30 · matuoklio „ko nebandė“ · Mokykla nuo 09:30 · pilni vartai po 10:45.

## Nepatikrinta
- 390 px „visas kelias“ (N) kameros patikra po testo pataisos.

## Prašymai
- → PAGRINDINIS: „visas kelias“ radiniai (žyma, kamera po vaikščiojimo, uždengimai, three.js įspėjimas) – lentelė `docs/reports/visas-kelias.md`.
- → PAGRINDINIS / VIDUS: `dining6` kėdės išsikiša už baldo pėdsako (`d-furn.js:469`, ±(d/2+12 cm)), todėl vaikščiojimo pradžia ir susidūrimai jų nemato.
- → VIDUS: `npm run test:core` raudonas jau nuo STABILI 40021f15: `MAT-CEIL-GK: spalva = N.MAT ["#fffffe","#fbfbf9"]` – `apdaila-lubu-sablonai.js:66` pašviesina `N.MAT`, o `materials-data.js` lieka sena.
