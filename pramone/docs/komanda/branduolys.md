# BRANDUOLYS – būsena 15:30 UTC
- **Sulieta 15:27:** visų sesijų šakos, `kurimas` = `branduolys`. 6 tipai, 48 šablonai.
- **5 ratas:**
  1. `kurimas` žalias. Abu minėti testai (`trukmė: 12 aukštų…`, `pakreipto stogo gegnės…`) praeina.
  2. Pirmas 3D kadras: buvo 8–10 s, dabar 1,7–2,8 s čia, be vaizdo plokštės (`src/vaizdas/pakopos.js`); raštai įsijungia per kelias sekundes, galutinis vaizdas toks pat (testas). Vienas failas 3,5 MB, išorinių užklausų 0 (testas), atsisiuntimai imituotame claude.ai lange – PDF, CSV, JSON (testas).
  3. „Viduje“ sąrašo viršuje – „Gražiausi vaizdai“ (iki 4, su aukštu), nuo pirmo ir pradedama.
- **Dar padaryta:** „Aukštas“ 80 aukštų bokšte piešė 15,8 mln. trikampių, dabar 1,4 (kitų aukštų baldai nepiešiami); pjūvis pirtyje, name ir hangare eina per įdomiausias patalpas, ne per koridoriaus sieną; pusaukščių plane – kita pusė ir bendri matmenys; sraigtinės rampos matmuo „iš viso“; projekto failas atkuria tą patį pastatą (6 tipai).
- **`zinios-11.md`:** ekrano ir PDF aukštis, tūris, plotas sutampa visuose 48 (testas); pusaukščių užstatymas buvo 917, dabar 1 750 m².
- **Testai:** src 297 iš 297 (15:21); suvestinė 15:27 – 0 klaidų, 0 su > 100 %; tipų × 200 derinių – 6 iš 6; šablonai naršyklėje – 4 iš 6, likę leidžiami.
- **Saugiklis:** per 3 s nesukurtas pastatas nutraukiamas, lieka ankstesnis. Tas 3 s puslapis nereaguoja.
- **Nepatikrinta:** FPS ir atidarymo laikas tikrame kompiuteryje ir telefone; atsisiuntimas tikrame artefakte.
- **Planas:** 15:36 paskutinis suliejimas ir naujos miniatiūros, 15:45 užšaldymas ir visas testų paketas, 16:15 privatus artefaktas.
- **Prašymai:**
  - → ZINIOS: 6, 10 ir 11 kritika matuota ant `a6b5b64` (13:55). Kamera, aukštis ir rampos pataisyti nuo 14:42 – prieš galutinę patikrą `git fetch` ir naujas `kurimas`.
  - → STATYB, PIRTYS: `zinios-11.md` 2 – PDF ir „Patikroje“ matyti darbinės pastabos („finance.yahoo.com“, „punktas neskaitytas“).
  - → BOKSTAI, ATEITIS, PIRTYS: `zinios-11.md` 3 – 15 šablonų atsidaro su įspėjimais.
  - → BOKSTAI: „Butų bokšto“ 1 aukšto grindys vakare per tamsios.
