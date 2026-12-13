# Kainų katalogas su LT kainomis (sritis 7)

Šaltinis – kainų pokalbio lentelė „Katalogas“ (419 eilučių, 17 stulpelių: ID, kategorija, pavadinimas, matmenys, spalva, HEX, medžiaga, kaina, vienetas, intervalas, šaltinis, data, būsena, pastaba).
Asmeninių duomenų lentelėje nėra – šaltiniai yra parduotuvių ir kainų svetainių pavadinimai.

| Failas | Paskirtis |
|---|---|
| `tools/kat-gen.js` | `node tools/kat-gen.js <eksportas.json>` → `app/js/kat-data.js` (perkuriama atnaujinus lentelę) |
| `app/js/kat-data.js` | `window.KAT_DATA = {rev, cols, rows}` – 419 eilučių, KAT ID – pastovūs raktai |
| `app/js/kat-import.js` | susieja eilutes su daiktais, medžiagomis, durimis, rankenomis, grindjuostėmis ir langais; kainos į `N.PRICES` |
| `parts3d/d2-kat.js` | parametriniai 3D modeliai, kurių anksčiau nebuvo (žr. žemiau) |

## Susiejimas

Kiekviena eilutė pagal ID priešdėlį ir pavadinimą (`RULES`: [priešdėlis, šablonas, šabloninis daiktas]) gauna esamą 3D modelį arba artimiausią parametrinį tokiu pat dydžiu (mm iš lentelės → cm).
Spalvų variantai (tas pats pavadinimas be „, spalva“, tie patys matmenys) sujungiami į vieną daiktą: daikto ID = pirmojo varianto KAT ID, `def.colors` – variantai, kaina – pasirinkto varianto (`N.itemMult` = varianto kaina / bazinė).

| Rūšis | Eilučių | Kur atsiduria |
|---|---|---|
| Baldai, santechnika, šviestuvai, technika | 290 | **161** katalogo daiktas (su spalvų variantais) |
| Apdailos medžiagos | 94 | `N.MAT`: grindys, sienų dažai (su NCS kodu), plytelės, tapetai / tinkas / lamelės / plyta, stalviršiai, prieangio plytelės |
| Vidaus durys | 15 | 4 durų tipai `N.DOOR_TYPES` (KAT-DUR-002/013/014/015), dydžiai ir spalvos – variantai |
| Grindjuostės | 4 | pasirenkamos kambariui (`r.skirt`) apdailos skydelyje |
| Rankenos | 4 | `N.HANDLES` |
| Langai | 12 | rėmai „PVC (kainų katalogas)“ ir „PVC A++“; tikslus dydis (±1 cm) → konkreti KAT eilutė |
| **Iš viso** | **419** | **susieta 419, nesusieta 0** |

Nauji 3D modeliai (`d2-kat.js`): žemoji virtuvės spintelė su kriaukle / be (`katKitLow`), kaitlentė, orkaitė, gartraukis (įmontuojamas / sieninis / salos), plautuvė, maišytuvas, čiužinys, dušo padėklas, trapas, dušo komplektas (atviras / potinkinis), pisuaras, praustuvas, veidrodinė spintelė, stiklo sienelė, LED juosta, plokštė / lamelės.

## Kainų taisyklės

- Daiktai: kaina = lentelės kaina; montavimo darbai paimami iš artimiausio esamo įkainio (pvz. šviestuvams – ELE-04).
- Sienų dažai: lentelėje kaina už litrą → už m² = kaina × 2 sluoksniai / 10 m²/l, darbas – iš SAP įkainio.
- Grindys, plytelės, stalviršiai: medžiagos kaina iš lentelės, darbas – iš GRI-03/04/05/07, SAP-02…08, VIR-02, APL-03. Mikrocementui ir epoksidui darbas 0, nes lentelės kaina jau su darbu.
- Virtuvės spintelės: lentelės aukštis be cokolio ir stalviršio, todėl modelis 92 cm.
- Langai: lentelėje konkretūs dydžiai. Kitiems dydžiams – vidutinė kaina už m² (PVC – 121 €/m², A++ – 230 €/m²); sutapus dydžiui – tiksli eilutės kaina.
- Grindjuostės – m pagal kambario perimetrą (vietoj GRI-09), durys – varčia + rankena + montavimas (DUR-05/06/07).

## Kortelė, ženklas ir filtras

Kortelėje rodoma kaina, šaltinis ir data. Ženklas **„Orientacinė“** (žalias) – kaina patikrinta lentelėje, **„TODO-patikrinti“** (oranžinis) – lentelėje pažymėta tikrinti.
Daikto skydelyje – variantų spalvos su kainomis, intervalas ir pastaba. Katalogo filtras pagal šaltinį: Visi baldai / Kainų katalogas (LT kainos) / Be kainų katalogo.

## Sąmatos pavyzdys (seimos-100)

| Eilutė | Kiekis | Kaina |
|---|---|---|
| KAT-SVE-013 Kampinė sofa, tamsiai pilka | 1 | 799 |
| KAT-SVE-034 Stalas, šviesus ąžuolas | 1 | 99 |
| KAT-SVS-005 Šviestuvas | 1 | 129 |
| KAT-GRD-004 Grindys | 50,9 m² × (15 + 7 darbas) | 1 119,80 |
| KAT-DUR-018 Grindjuostė | 30,8 m × (6 + 4) | 308,00 |
| KAT-SNA-008 Dažai | 72,5 m² × (1,9 + 16) | 1 297,75 |
| KAT-DUR-002 Durys + rankena | 1 × (120 + 25 + 65) | 210,00 |
| KAT-LAN-010 Langas (tikslus dydis) | 1 | 386,00 |

Sąmatos suma po pakeitimų: 181 571 → 181 315 (−255).

## Patikra

`scratchpad/kat/test.js` (Playwright, prievadas 8171) – **PASS**:
- 419 / 419 eilučių susieta, 0 nesusietų;
- kiekviena eilutė nupiešta 3D (daiktai įdėti į planą, 94 medžiagos pritaikytos paviršiams) ir įkainota sąmatoje – 419 nupiešta, 419 įkainota, 0 klaidų;
- konsolėje klaidų nėra.

Ekrano nuotraukos: `katalogas-kainos.png` (katalogas su ženklais ir filtru), `katalogas-kainos-daiktas.png` (daikto skydelis su variantais).
