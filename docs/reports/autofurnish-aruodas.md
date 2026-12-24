# Autofurnish 20 Aruodo namų (I – Interjeras)

Testas `tests/interjeras-aruodas.js`; namai – `docs/aruodas/namai/*.json`. Po „Apstatyti visą namą“ (replace + dekoras) tikrinama: į kambarį galima įeiti (N.reachRoom), baldai viduje (≥ 5 cm nuo sienos), žemiau pastogės šlaito, ne laiptų angoje, durų zona (60 cm) ir langų zona (30 cm) laisva, nesutampa.

| namas | kambariai | baldai | per sienas | šlaitas | laiptai | durys | langai | sutampa | tušti kambariai | netilpo |
|---|---|---|---|---|---|---|---|---|---|---|
| 01-split-level | 14 | 114 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 02-L-istriza | 10 | 59 | 0 | 0 | 0 | 0 | 0 | 0 | – | Vaikų kambarys: Viengulė lova 90×200 |
| 03-mansarda-stoglangiai | 13 | 85 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 04-antra-sviesa | 13 | 78 | 0 | 0 | 0 | 0 | 0 | 0 | – | Vonia: Dušo zona su stikline sienele |
| 05-ketursl-priestatas | 12 | 65 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 06-plokscias-konsoles | 14 | 98 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 07-sublokuotas | 11 | 62 | 0 | 0 | 0 | 0 | 0 | 0 | – | Svetainė: TV baldas su televizoriumi; Svetainė: Kavos staliukas; Miegamasis 1: Spinta |
| 08-slaitas-cokolis | 14 | 84 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 09-medinis-verandos | 6 | 29 | 0 | 0 | 0 | 0 | 0 | 0 | room:8 | Miegamasis: Spinta; Įstiklinta veranda: Sofa trivietė |
| 10-dvibutis | 22 | 133 | 0 | 0 | 0 | 0 | 0 | 0 | wardrobe:7, wardrobe:7 | – |
| 11-T-erkeris-balkonas | 12 | 77 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 12-U-atriumas | 10 | 80 | 0 | 0 | 0 | 0 | 0 | 0 | – | Svetainė: Valgomojo stalas 6 vietoms |
| 13-bokstelis-apvali | 11 | 89 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 14-mansardinis-rusio-garazas | 15 | 112 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 15-barnhouse-antresole | 4 | 42 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 16-miesto-3a | 12 | 79 | 0 | 0 | 0 | 0 | 0 | 0 | corridor:6 | Svetainė: TV baldas su televizoriumi |
| 17-Z-vienslaiciai | 10 | 79 | 0 | 0 | 0 | 0 | 0 | 0 | – | Svetainė: Valgomojo stalas 6 vietoms |
| 18-A-formos | 4 | 20 | 0 | 0 | 0 | 0 | 0 | 0 | – | Svetainė-virtuvė: Sofa trivietė; Miegamasis: Viengulė lova 90×200 |
| 19-ziemos-sodas-astuonkampis | 9 | 64 | 0 | 0 | 0 | 0 | 0 | 0 | – | Svetainė: Kavos staliukas; Žiemos sodas: TV baldas su televizoriumi; Aštuonkampis valgomasis: Valgomojo stalas 6 vietoms |
| 20-murinis-priestatai | 11 | 68 | 0 | 0 | 0 | 0 | 0 | 0 | hall:7 | Kambarys: Spinta; Veranda-priestatas: Sofa trivietė |
| 21-trobele-priestatai | 8 | 37 | 0 | 0 | 0 | 1 | 0 | 0 | – | Pastogės kambarėlis: Viengulė lova 90×200; Pastogės kambarėlis: Spinta; Verandėlė: Sofa trivietė |
| 22-kiemas-mansardos | 18 | 106 | 0 | 0 | 0 | 0 | 0 | 0 | – | Svetainė: Valgomojo stalas 6 vietoms; Vaikų kambarys: Viengulė lova 90×200 |
| 23-kampai-30-60 | 7 | 42 | 0 | 0 | 0 | 0 | 0 | 0 | room:5 | Svetainė: TV baldas su televizoriumi; Virtuvė: Virtuvės spintelės (apatinės + viršutinės); Šešiakampis valgomasis: Valgomojo stalas 6 vietoms; Trikampis žiemos sodas: Sofa trivietė |
| 24-laiptu-rusys | 20 | 109 | 0 | 0 | 0 | 0 | 0 | 0 | – | Svetainė: TV baldas su televizoriumi; Šeimos kambarys: Sofa trivietė |
| 25-zemos-pastoges | 14 | 62 | 0 | 0 | 0 | 0 | 0 | 0 | – | Svetainė: TV baldas su televizoriumi; Miegamasis 2: Spinta |
| 26-garazas-antresole | 8 | 45 | 0 | 0 | 0 | 0 | 0 | 0 | – | Svetainė-virtuvė: TV baldas su televizoriumi |
| 27-terasos-lygiai | 14 | 85 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 28-tvartas-rekonstruotas | 18 | 105 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 29-du-turiai-15 | 10 | 60 | 0 | 0 | 0 | 0 | 0 | 0 | – | Svetainė: Valgomojo stalas 6 vietoms; Miegamasis 2: Spinta |
| 30-dvarelis-portikas | 12 | 85 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 31-mazos-patalpos | 12 | 32 | 0 | 0 | 0 | 0 | 0 | 0 | – | Miegamoji niša: Viengulė lova 90×200; Virtuvėlė: Virtuvės spintelės (apatinės + viršutinės); Dušas: Dušo zona su stikline sienele; Dušas: Praustuvas su spintele; WC: Pakabinamas unitazas |
| 32-didziosios-erdves | 4 | 43 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 33-sala-pravaziavimas-pirtis | 9 | 69 | 0 | 0 | 0 | 0 | 0 | 0 | – | Priešpirtis: Sofa trivietė; Vonios sala: Dušo zona su stikline sienele |
| 34-zemos-lubos-195 | 4 | 26 | 0 | 0 | 0 | 0 | 0 | 0 | – | Troba: TV baldas su televizoriumi |
| 35-bokstas-7-lygiai | 7 | 71 | 0 | 0 | 0 | 0 | 0 | 0 | – | Apžvalgos kambarys: Virtuvės spintelės (apatinės + viršutinės) |
| 36-ribos-ilgi-siauri-smailus | 12 | 51 | 0 | 0 | 0 | 0 | 0 | 0 | – | Svetainė: TV baldas su televizoriumi; Svetainė: Kavos staliukas; Dvylikakampis kambarys: Valgomojo stalas 6 vietoms |

**Iš viso:** 36 namų, 404 kambarių, 2545 baldų; pažeidimų: sienos 0, šlaitai 0, laiptai 0, durys 1, langai 0, sutapimai 0, nepasiekiami kambariai 1; privalomų įrenginių netilpo (ankšti kambariai, įspėjimas) 9.

**Pastabos.** „Netilpo“ – daiktai, kurių planas nerado vietos (sąžiningai pranešama, jie nededami). Tušti kambariai: namo 10 abi drabužinės – laiptų anga (`stairs-l-winder`, 200×300 cm) pagal specifikaciją patenka į drabužinių kontūrą 1 a. (→ FABLE-B: specifikacijoje laiptų viršus turėtų išeiti į koridorių); 09 veranda – sofa netelpa; 16 koridorius 6 m² – be baldų. Garažo vartų zona (plotis ≥ 250 cm) netikrinama – automobilis stovi prie vartų sąmoningai. Vonioje / WC / techninėje durų zona 40 cm (kaip autofurnish `doorShallow`), kitur 60 cm.
