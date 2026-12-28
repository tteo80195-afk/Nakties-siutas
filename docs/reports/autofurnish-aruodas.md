# Autofurnish 20 Aruodo namų (I – Interjeras)

Testas `tests/interjeras-aruodas.js`; namai – `docs/aruodas/namai/*.json`. Po „Apstatyti visą namą“ (replace + dekoras) tikrinama: į kambarį galima įeiti (N.reachRoom), baldai viduje (≥ 5 cm nuo sienos), žemiau pastogės šlaito, ne laiptų angoje, durų zona (60 cm) ir langų zona (30 cm) laisva, nesutampa.

| namas | kambariai | baldai | per sienas | šlaitas | laiptai | durys | langai | sutampa | tušti kambariai | netilpo |
|---|---|---|---|---|---|---|---|---|---|---|
| 01-split-level | 14 | 114 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 02-L-istriza | 10 | 59 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 03-mansarda-stoglangiai | 13 | 85 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 04-antra-sviesa | 13 | 78 | 0 | 0 | 0 | 0 | 0 | 0 | – | Vonia: Dušo zona su stikline sienele |
| 05-ketursl-priestatas | 12 | 65 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 06-plokscias-konsoles | 14 | 94 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 07-sublokuotas | 11 | 54 | 0 | 0 | 0 | 0 | 0 | 0 | – | Svetainė: TV baldas su televizoriumi; Svetainė: Kavos staliukas |
| 08-slaitas-cokolis | 14 | 84 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 09-medinis-verandos | 6 | 28 | 0 | 0 | 0 | 0 | 0 | 0 | room:8 | Įstiklinta veranda: Sofa trivietė |
| 10-dvibutis | 22 | 133 | 0 | 0 | 0 | 0 | 0 | 0 | wardrobe:7, wardrobe:7 | – |
| 11-T-erkeris-balkonas | 12 | 77 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 12-U-atriumas | 10 | 82 | 0 | 0 | 0 | 0 | 0 | 0 | – | Svetainė: Valgomojo stalas 6 vietoms |
| 13-bokstelis-apvali | 11 | 89 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 14-mansardinis-rusio-garazas | 15 | 112 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 15-barnhouse-antresole | 4 | 32 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 16-miesto-3a | 12 | 79 | 0 | 0 | 0 | 0 | 0 | 0 | corridor:6 | Svetainė: TV baldas su televizoriumi |
| 17-Z-vienslaiciai | 10 | 79 | 0 | 0 | 0 | 0 | 0 | 0 | – | Svetainė: Valgomojo stalas 6 vietoms |
| 18-A-formos | 4 | 18 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 19-ziemos-sodas-astuonkampis | 9 | 63 | 0 | 0 | 0 | 0 | 0 | 0 | – | Žiemos sodas: TV baldas su televizoriumi; Aštuonkampis valgomasis: Valgomojo stalas 6 vietoms |
| 20-murinis-priestatai | 11 | 71 | 0 | 0 | 0 | 0 | 0 | 0 | hall:7 | Veranda-priestatas: Sofa trivietė |
| 21-trobele-priestatai | 8 | 40 | 0 | 0 | 0 | 0 | 0 | 0 | – | Pastogės kambarėlis: Spinta; Kambarėlis: Viengulė lova 90×200; Verandėlė: Sofa trivietė |
| 22-kiemas-mansardos | 18 | 108 | 0 | 0 | 0 | 0 | 0 | 0 | – | Svetainė: Valgomojo stalas 6 vietoms |
| 23-kampai-30-60 | 7 | 42 | 0 | 0 | 0 | 0 | 0 | 0 | room:5 | Svetainė: TV baldas su televizoriumi; Virtuvė: Virtuvės spintelės (apatinės + viršutinės); Šešiakampis valgomasis: Valgomojo stalas 6 vietoms; Trikampis žiemos sodas: Sofa trivietė |
| 24-laiptu-rusys | 20 | 109 | 0 | 0 | 0 | 0 | 0 | 0 | – | Svetainė: TV baldas su televizoriumi; Šeimos kambarys: Sofa trivietė |
| 25-zemos-pastoges | 14 | 60 | 0 | 0 | 0 | 0 | 0 | 0 | – | Svetainė: TV baldas su televizoriumi |
| 26-garazas-antresole | 8 | 41 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 27-terasos-lygiai | 14 | 85 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 28-tvartas-rekonstruotas | 18 | 104 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 29-du-turiai-15 | 10 | 56 | 0 | 0 | 0 | 0 | 0 | 0 | – | Svetainė: Valgomojo stalas 6 vietoms |
| 30-dvarelis-portikas | 12 | 81 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 31-mazos-patalpos | 12 | 32 | 0 | 0 | 0 | 0 | 0 | 0 | – | Miegamoji niša: Viengulė lova 90×200; Virtuvėlė: Virtuvės spintelės (apatinės + viršutinės); Dušas: Dušo zona su stikline sienele; Dušas: Praustuvas su spintele; WC: Pakabinamas unitazas |
| 32-didziosios-erdves | 5 | 39 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 33-sala-pravaziavimas-pirtis | 9 | 65 | 0 | 0 | 0 | 0 | 0 | 0 | – | Priešpirtis: Sofa trivietė; Vonios sala: Dušo zona su stikline sienele |
| 34-zemos-lubos-195 | 4 | 26 | 0 | 0 | 0 | 0 | 0 | 0 | – | Troba: TV baldas su televizoriumi |
| 35-bokstas-7-lygiai | 9 | 79 | 0 | 0 | 0 | 0 | 0 | 0 | – | Apžvalgos kambarys: Kavos staliukas |
| 36-ribos-ilgi-siauri-smailus | 12 | 49 | 0 | 0 | 0 | 0 | 0 | 0 | – | Svetainė: TV baldas su televizoriumi; Svetainė: Kavos staliukas; Dvylikakampis kambarys: Valgomojo stalas 6 vietoms; Vonia-WC: Dušo zona su stikline sienele; Vonia-WC: Praustuvas su spintele |
| 37-kabantis-kubas | 19 | 79 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 38-dvaras-oficinos | 27 | 253 | 0 | 0 | 0 | 0 | 0 | 0 | – | Viršutinė salė: Kavos staliukas |
| 39-dvaras-mansarda | 21 | 184 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 40-perstumti-kubai | 14 | 93 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 41-kubas-slaite | 13 | 77 | 0 | 0 | 0 | 0 | 0 | 0 | – | Svetainė: Valgomojo stalas 6 vietoms |
| 42-pakopines-terasos | 17 | 118 | 0 | 0 | 0 | 0 | 0 | 0 | – | – |
| 43-du-barnhouse | 11 | 85 | 0 | 0 | 0 | 0 | 1 | 0 | – | – |
| 44-vila-bokstelis | 20 | 148 | 0 | 0 | 0 | 0 | 0 | 0 | – | Belvederis: Sofa trivietė |

**Iš viso:** 44 namų, 549 kambarių, 3549 baldų; pažeidimų: sienos 0, šlaitai 0, laiptai 0, durys 0, langai 1, sutapimai 0, nepasiekiami kambariai 0; privalomų įrenginių netilpo (ankšti kambariai, įspėjimas) 8.

**Pastabos.** „Netilpo“ – daiktai, kurių planas nerado vietos (sąžiningai pranešama, jie nededami). Tušti kambariai: namo 10 abi drabužinės – laiptų anga (`stairs-l-winder`, 200×300 cm) pagal specifikaciją patenka į drabužinių kontūrą 1 a. (→ FABLE-B: specifikacijoje laiptų viršus turėtų išeiti į koridorių); 09 veranda – sofa netelpa; 16 koridorius 6 m² – be baldų. Garažo vartų zona (plotis ≥ 250 cm) netikrinama – automobilis stovi prie vartų sąmoningai. Vonioje / WC / techninėje durų zona 40 cm (kaip autofurnish `doorShallow`), kitur 60 cm.
