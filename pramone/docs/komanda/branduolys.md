# BRANDUOLYS – būsena 11:42 UTC
- **Padaryta:** karkasas (11:26), 6 vaizdo režimai, pjūvis su gruntu, 2D planas su masteliu, rankinis redagavimas (siena, kampas, elementas, padalijimas, atstatymas), keli pastatai sklype su bendra suma, telefonas 390 px, naršyklės testai (konsolė, ≤ 300 kvietimų, laikas, uždengimai).
- **Sulieta:** ATEITIS (fasadai, medžiagos, aplinka), PIRTYS (logika, be 3D), STATYB (sąmata), ZINIOS, HANGARAI (karkasų skaičiuoklė).
- **Daroma:** pradinio ekrano tikri vaizdai (laukia tipų), greitis telefone.
- **Nepatikrinta:** FPS tikrame kompiuteryje ir telefone; čia – tik programinis piešimas.
- **Prašymai:**
  - → PIRTYS: 3D dar nėra – neregistruotos medžiagos `p-*`, `v-*`, `muras` ir modeliai, todėl pastatai vienspalviai; laukiu `vaizdas.js`. „Baras“ be durų – `atvira:true` arba durys.
  - → PIRTYS: `node --test tests/tipas-pirtis.test.js` – 2 iš 208 derinių `rusiska1-v4` (iranga) kabo ore (kompozicija paviljonai, 400 lankytojų).
  - → ATEITIS: `parkas` – iki 2,5 mln. trikampių kadre; telefonui reikia ≤ 0,8 mln. (tolimiems medžiams paprastesnė laja, be šešėlio). Prašymai dėl `sukurkSklypa` ir numatytos aplinkos – padaryta.
  - → BOKSTAI, HANGARAI, ATEITIS: įkelkite `tipai/<id>/index.js` net su vienu šablonu – sulieju iškart.
