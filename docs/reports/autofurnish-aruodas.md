# Autofurnish 20 Aruodo namų (I – Interjeras)

Testas `tests/interjeras-aruodas.js`; namai – `docs/aruodas/namai/*.json`. Po „Apstatyti visą namą“ (replace + dekoras) tikrinama: baldai viduje (≥ 5 cm nuo sienos), žemiau pastogės šlaito, ne laiptų angoje, durų zona (60 cm) ir langų zona (30 cm) laisva, nesutampa.

| namas | kambariai | baldai | per sienas | šlaitas | laiptai | durys | langai | sutampa | tušti kambariai | netilpo |
|---|---|---|---|---|---|---|---|---|---|---|
| 01-split-level | 14 | 105 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 02-L-istriza | 10 | 52 | 0 | 0 | 0 | 0 | 0 | 0 | – | Vaikų kambarys: Viengulė lova 90×200 |
| 03-mansarda-stoglangiai | 13 | 80 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 04-antra-sviesa | 13 | 72 | 0 | 0 | 0 | 0 | 0 | 0 | – | Miegamasis 2: Spinta; Vonia: Dušo zona su stikline sienele |
| 05-ketursl-priestatas | 12 | 63 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 06-plokscias-konsoles | 14 | 82 | 0 | 0 | 0 | 0 | 0 | 0 | – | Svetainė: Valgomojo stalas 6 vietoms; Vonia 2: Praustuvas su spintele |
| 07-sublokuotas | 11 | 57 | 0 | 0 | 0 | 0 | 0 | 0 | – | Svetainė: TV baldas su televizoriumi; Svetainė: Kavos staliukas; Miegamasis 1: Spinta |
| 08-slaitas-cokolis | 14 | 80 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 09-medinis-verandos | 6 | 28 | 0 | 0 | 0 | 0 | 0 | 0 | room:8 | Miegamasis: Spinta; Įstiklinta veranda: Sofa trivietė |
| 10-dvibutis | 24 | 125 | 0 | 0 | 0 | 0 | 0 | 0 | wardrobe:7, wardrobe:7 | Svetainė A: TV baldas su televizoriumi; Svetainė B: TV baldas su televizoriumi |
| 11-T-erkeris-balkonas | 11 | 71 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 12-U-atriumas | 10 | 72 | 0 | 0 | 0 | 0 | 0 | 0 | – | Svetainė: Valgomojo stalas 6 vietoms |
| 13-bokstelis-apvali | 11 | 84 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 14-mansardinis-rusio-garazas | 14 | 110 | 0 | 0 | 0 | 0 | 0 | 0 | – | Miegamasis: Spinta |
| 15-barnhouse-antresole | 4 | 35 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 16-miesto-3a | 12 | 74 | 0 | 0 | 0 | 0 | 0 | 0 | corridor:6 | Svetainė: TV baldas su televizoriumi |
| 17-Z-vienslaiciai | 10 | 76 | 0 | 0 | 0 | 0 | 0 | 0 | – | Svetainė: Valgomojo stalas 6 vietoms |
| 18-A-formos | 4 | 18 | 0 | 0 | 0 | 0 | 0 | 0 | – | Svetainė-virtuvė: Sofa trivietė; Miegamasis: Viengulė lova 90×200 |
| 19-ziemos-sodas-astuonkampis | 9 | 59 | 0 | 0 | 0 | 0 | 0 | 0 | – | Žiemos sodas: TV baldas su televizoriumi; Aštuonkampis valgomasis: Valgomojo stalas 6 vietoms |
| 20-murinis-priestatai | 11 | 67 | 0 | 0 | 0 | 0 | 0 | 0 | – | Kambarys: Spinta; Veranda-priestatas: Sofa trivietė |

**Iš viso:** 20 namų, 227 kambarių, 1410 baldų; pažeidimų: sienos 0, šlaitai 0, laiptai 0, durys 0, langai 0, sutapimai 0.

**Pastabos.** „Netilpo“ – daiktai, kurių planas nerado vietos (sąžiningai pranešama, jie nededami). Tušti kambariai: namo 10 abi drabužinės – laiptų anga (`stairs-l-winder`, 200×300 cm) pagal specifikaciją patenka į drabužinių kontūrą 1 a. (→ FABLE-B: specifikacijoje laiptų viršus turėtų išeiti į koridorių); 09 veranda – sofa netelpa; 16 koridorius 6 m² – be baldų. Garažo vartų zona (plotis ≥ 250 cm) netikrinama – automobilis stovi prie vartų sąmoningai. Vonioje / WC / techninėje durų zona 40 cm (kaip autofurnish `doorShallow`), kitur 60 cm.
