# Pasiekiamumas: visi šablonai (gyventojų maršrutų ieškiklis)

Generuoja `tests/ejimas-pasiekiamumas-visi.js` (ĖJIMAS 33; dalimis ≤ 2 lygiagrečiai, tada `--sujungti`). Kiekvienam `N.TplPlus.all()` šablonui (su baldais, kaip atidaro vartotojas): nuo lauko durų iki laisvos vietos kiekviename vidaus kambaryje tuo pačiu maršrutų ieškikliu, kuriuo eina gyventojai ir „spustelėk ir eik“ (P `_routeIn` / `_gridRoute`, atkarpos – `_clearPath`, kiti aukštai – laiptais). Nepasiekiama → priežastis:
- **baldas užstoja** – be to vieno baldo pasiekiama (→ Interjeras, autofurnish); „keli baldai“ – tik be visų;
- **laiptai** – kelią (koridorių, duris) užstoja laiptų plotas; **laiptų pabaiga** – nepasiekiama laiptų apačia ar viršus (→ P);
- **nėra durų**, **durys per siauros** (< 70 cm), **planas** – ir be baldų nėra kelio (→ P);
- **ieškiklis** – platyn (15 cm, `_collide`) pasiekiama, o maršrutu – ne (→ ĖJIMAS / P ieškiklis); **nėra lauko durų** – šablone nėra įėjimo (→ P).
Laiptai: dažniausiai durys į laiptų angą (2 a. – anga su turėklu prieš duris) arba U laiptai užima visą koridorių; „kelią užstoja laiptai“ – per laiptų plotą būtų pasiekiama.

Šablonų: 282 (klaidų atidarant: 0); kambarių: 3509/4035 pasiekiami; šablonų su nepasiekiamais: 149; gyventojų rato maršrutų: 1238/1400.

Priežastys: baldas užstoja 200, laiptai 189, planas 117, nėra lauko durų 20. Kam: Interjeras 200, P 326.

| Šablonas | Nepasiekiami kambariai | Priežastis | Kam |
|---|---|---|---|
| inf-1a-0r-2m-02 | Miegamasis (1 a.) | baldas užstoja: Dvigulė lova 160×200 (bed160 @ 597, 147) – kelias užstotas | Interjeras |
| g-1-0-2-2 | Kambarys 2 (1 a.) | baldas užstoja: Viengulė lova 90×200 (bed90 @ 905, 224) – kelias užstotas | Interjeras |
| inf-1a-0r-2m-03 | Miegamasis (1 a.) | baldas užstoja: Dvigulė lova 160×200 (bed160 @ 597, 147) – kelias užstotas | Interjeras |
| inf-1a-0r-2m-04 | Vaikų kambarys (1 a.) | baldas užstoja: Viengulė lova 90×200 (bed90 @ 1195, 234) – kelias užstotas | Interjeras |
| g-1-0-2-4 | Vaikų kambarys (1 a.) | baldas užstoja: Viengulė lova 90×200 (bed90 @ 105, 214) – kelias užstotas | Interjeras |
| g-1-0-2-4 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | kelias užstotas | žr. kambarius |
| g-1-0-2-4 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| inf-1a-0r-2m-05 | Techninė patalpa (1 a.) | baldas užstoja: Rekuperatorius (recup @ 1190, 179) – kelias užstotas | Interjeras |
| g-1-0-3-1 | Techninė patalpa (1 a.) | baldas užstoja: Rekuperatorius (recup @ 1470, 209) – kelias užstotas | Interjeras |
| g-1-0-3-3 | Techninė patalpa (1 a.) | baldas užstoja: Rekuperatorius (recup @ 30, 199) – kelias užstotas | Interjeras |
| inf-1a-0r-3m-03 | Techninė patalpa (1 a.) | baldas užstoja: Rekuperatorius (recup @ 1570, 229) – kelias užstotas | Interjeras |
| g-1-0-3-5 | Vaikų kambarys 1 (1 a.) | baldas užstoja: Viengulė lova 90×200 (bed90 @ 949, 224) – kelias užstotas | Interjeras |
| g-1-0-3-5 | Vaikų kambarys 2 (1 a.) | baldas užstoja: Viengulė lova 90×200 (bed90 @ 1249, 224) – kelias užstotas | Interjeras |
| inf-1a-0r-3m-06 | Vaikų kambarys 2 (1 a.) | baldas užstoja – kelias užstotas (keli baldai) | Interjeras |
| inf-1a-0r-3m-06 | Vonia (1 a.) | baldas užstoja: undefined (k9vudv6h4) – kelias užstotas | Interjeras |
| inf-1a-0r-3m-06 | Skalbykla (1 a.) | baldas užstoja – kelias užstotas (keli baldai) | Interjeras |
| inf-1a-0r-3m-07 | Techninė patalpa (1 a.) | baldas užstoja: Rekuperatorius (recup @ 1630, 209) – kelias užstotas | Interjeras |
| inf-1a-0r-4m-02 | Techninė patalpa (1 a.) | baldas užstoja: Rekuperatorius (recup @ 1560, 581) – kelias užstotas | Interjeras |
| g-1-0-4-5 | Vaikų kambarys 2 (1 a.) | baldas užstoja: Viengulė lova 90×200 (bed90 @ 135, 224) – kelias užstotas | Interjeras |
| inf-1a-0r-4m-03 | Vaikų kambarys 2 (1 a.) | baldas užstoja: Viengulė lova 90×200 (bed90 @ 1585, 224) – kelias užstotas | Interjeras |
| inf-1a-0r-4m-04 | Techninė patalpa (1 a.) | baldas užstoja: Rekuperatorius (recup @ 1560, 581) – kelias užstotas | Interjeras |
| inf-1a-0r-4m-05 | Techninė patalpa (1 a.) | baldas užstoja: Rekuperatorius (recup @ 1560, 581) – kelias užstotas | Interjeras |
| inf-ma-0r-3m-01 | Vonia (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 770, 700) – kelias užstotas | Interjeras |
| inf-ma-0r-3m-02 | Skalbykla (1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| inf-ma-0r-3m-02 | Vonia (2 a.) | baldas užstoja: Dušo kabina 90×90 (shower-sq @ 782, 189) – kelias užstotas | Interjeras |
| inf-ma-0r-3m-03 | Kambarys 3 (2 a.) | laiptai – durys į laiptų angą | P |
| inf-ma-0r-3m-03 | gyventojų ratas: vaikas sofa → vaikų kambarys | kelias užstotas | žr. kambarius |
| inf-ma-0r-3m-03 | gyventojų ratas: vaikas vaikų kambarys → sofa | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-ma-0r-3m-03 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-ma-0r-3m-03 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| inf-ma-0r-3m-05 | Kabinetas (1 a.) | baldas užstoja: Virtuvės spintelės (apatinės + viršutinės) (kit-base @ 476, 131) – kelias užstotas | Interjeras |
| inf-ma-0r-3m-05 | Techninė patalpa (1 a.) | baldas užstoja – kelias užstotas (keli baldai) | Interjeras |
| inf-ma-0r-3m-05 | Vonia (2 a.) | baldas užstoja: Dušo kabina 90×90 (shower-sq @ 932, 189) – kelias užstotas | Interjeras |
| inf-ma-0r-4m-01 | Svečių kambarys (1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| inf-ma-0r-4m-01 | Kambarys 3 (2 a.) | laiptai – durys į laiptų angą | P |
| inf-ma-0r-4m-01 | Vonia (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 760, 660) – kelias užstotas | Interjeras |
| inf-ma-0r-4m-01 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-ma-0r-4m-01 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| inf-ma-0r-4m-02 | Drabužinė (2 a.) | baldas užstoja: Spinta (wardrobe @ 850, 170) – kelias užstotas | Interjeras |
| g-1-1-2-5 | Kambarys 2 (1 a.) | baldas užstoja: Viengulė lova 90×200 (bed90 @ 831, 224) – kelias užstotas | Interjeras |
| g-1-1-2-5 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | kelias užstotas | žr. kambarius |
| g-1-1-2-5 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| inf-ma-0r-4m-03 | Svečių kambarys (1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| inf-ma-0r-4m-03 | Kambarys 3 (2 a.) | laiptai – durys į laiptų angą | P |
| inf-ma-0r-4m-03 | Vonia (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 760, 680) – kelias užstotas | Interjeras |
| inf-ma-0r-4m-03 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-ma-0r-4m-03 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| inf-ma-0r-4m-04 | Svečių kambarys (1 a.) | baldas užstoja – kelias užstotas (keli baldai) | Interjeras |
| g-1-1-3-4 | Techninė patalpa (1 a.) | baldas užstoja: Rekuperatorius (recup @ 70, 179) – kelias užstotas | Interjeras |
| inf-2a-0r-2m-01 | Skalbykla (1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| inf-2a-0r-2m-01 | Vonia (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 720, 150) – kelias užstotas | Interjeras |
| g-1-1-4-3 | Techninė patalpa (1 a.) | baldas užstoja: Rekuperatorius (recup @ 60, 179) – kelias užstotas | Interjeras |
| g-1-1-4-4 | Kambarys 3 (1 a.) | baldas užstoja: Biuro kėdė (office-chair @ 1137, 181) – kelias užstotas | Interjeras |
| inf-2a-0r-3m-07 | Kambarys 3 (2 a.) | planas – kelias užstotas | P |
| inf-2a-0r-3m-07 | Vonia (2 a.) | planas – kelias užstotas | P |
| inf-2a-0r-3m-07 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-2a-0r-3m-07 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| inf-2a-0r-4m-02 | Svečių kambarys (1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| inf-2a-0r-4m-02 | Kambarys 3 (2 a.) | laiptai – durys į laiptų angą | P |
| inf-2a-0r-4m-02 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-2a-0r-4m-02 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| inf-2a-0r-4m-03 | Miegamasis (2 a.) | baldas užstoja: Dvigulė lova 180×200 (bed180 @ 707, 207) – kelias užstotas | Interjeras |
| inf-2a-0r-4m-04 | Svečių kambarys (1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| inf-2a-0r-4m-04 | Kambarys 3 (2 a.) | laiptai – durys į laiptų angą | P |
| inf-2a-0r-4m-04 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-2a-0r-4m-04 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| inf-ma-0r-3m-06 | Vonia (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 805, 70) – kelias užstotas | Interjeras |
| g-15-0-2-1 | Drabužinė (2 a.) | baldas užstoja: Spinta (wardrobe @ 695, 140) – kelias užstotas | Interjeras |
| g-15-0-2-4 | Miegamasis (2 a.) | baldas užstoja: Dvigulė lova 160×200 (bed160 @ 147, 142) – kelias užstotas | Interjeras |
| g-15-0-2-4 | Koridorius (2 a.) | baldas užstoja: Dvigulė lova 160×200 (bed160 @ 147, 142) – kelias užstotas | Interjeras |
| g-15-0-2-4 | Kambarys 2 (2 a.) | baldas užstoja: Dvigulė lova 160×200 (bed160 @ 147, 142) – kelias užstotas | Interjeras |
| inf-ma-0r-3m-10 | Kambarys 3 (2 a.) | laiptai – durys į laiptų angą | P |
| inf-ma-0r-3m-10 | gyventojų ratas: vaikas sofa → vaikų kambarys | kelias užstotas | žr. kambarius |
| inf-ma-0r-3m-10 | gyventojų ratas: vaikas vaikų kambarys → sofa | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-ma-0r-3m-10 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-ma-0r-3m-10 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| g-15-0-3-1 | WC (1 a.) | baldas užstoja: Pakabinamas unitazas (toilet @ 235, 48) – kelias užstotas | Interjeras |
| g-15-0-3-1 | Skalbykla (1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| inf-2a-1r-4m-01 | Svečių kambarys (1 a.) | planas – kelias užstotas | P |
| inf-2a-1r-4m-01 | Miegamasis (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| inf-2a-1r-4m-01 | Kambarys 3 (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| inf-2a-1r-4m-01 | Koridorius (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| inf-2a-1r-4m-01 | Kambarys 2 (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| inf-2a-1r-4m-01 | Vonia (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| inf-2a-1r-4m-01 | Techninė patalpa (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| inf-2a-1r-4m-01 | Rūsio koridorius (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| inf-2a-1r-4m-01 | Sandėlis (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| inf-2a-1r-4m-01 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-2a-1r-4m-01 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| inf-1a-0r-1m-01 | Kabinetas (1 a.) | laiptai – durys į laiptų plotą | P |
| inf-1a-0r-1m-01 | Koridorius (1 a.) | planas – kelias užstotas | P |
| inf-1a-0r-1m-01 | Techninė patalpa (1 a.) | planas – kambaryje nėra vietos stovėti (≥ 56 cm) | P |
| g-15-0-3-5 | WC (1 a.) | baldas užstoja: Pakabinamas unitazas (toilet @ 755, 48) – kelias užstotas | Interjeras |
| g-15-0-3-5 | Skalbykla (1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-15-0-4-1 | Dušas (2 a.) | laiptai – durys į laiptų angą | P |
| g-15-0-4-1 | Svečių kambarys (1 a.) | baldas užstoja: Spinta (wardrobe @ 681, 897) – kelias užstotas | Interjeras |
| g-15-0-4-2 | Svečių kambarys (1 a.) | planas – kelias užstotas | P |
| g-15-0-4-2 | Kambarys 3 (2 a.) | planas – kelias užstotas | P |
| g-15-0-4-2 | Vonia (2 a.) | planas – kelias užstotas | P |
| g-15-0-4-2 | gyventojų ratas: suauges virtuvė → miegamasis | kelias užstotas | žr. kambarius |
| g-15-0-4-2 | gyventojų ratas: suauges miegamasis → virtuvė | kelias užstotas | žr. kambarius |
| g-15-0-4-2 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| g-15-0-4-2 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| g-15-0-4-3 | Skalbykla (1 a.) | laiptai – durys į laiptų plotą | P |
| g-15-0-4-3 | Vonia (2 a.) | baldas užstoja: Pakabinamas unitazas (toilet @ 777, 141) – kelias užstotas | Interjeras |
| g-15-0-4-3 | Dušas (2 a.) | laiptai – durys į laiptų angą | P |
| g-15-0-4-3 | Svečių kambarys (1 a.) | baldas užstoja: Spinta (wardrobe @ 631, 917) – kelias užstotas | Interjeras |
| g-15-0-4-4 | Svečių kambarys (1 a.) | planas – kelias užstotas | P |
| g-15-0-4-4 | Kambarys 3 (2 a.) | planas – kelias užstotas | P |
| g-15-0-4-4 | Vonia (2 a.) | planas – kelias užstotas | P |
| g-15-0-4-4 | gyventojų ratas: suauges virtuvė → miegamasis | kelias užstotas | žr. kambarius |
| g-15-0-4-4 | gyventojų ratas: suauges miegamasis → virtuvė | kelias užstotas | žr. kambarius |
| g-15-0-4-4 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| g-15-0-4-4 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| g-15-0-4-5 | Skalbykla (1 a.) | planas – kelias užstotas | P |
| g-15-0-4-5 | Miegamasis (2 a.) | planas – kelias užstotas | P |
| g-15-0-4-5 | Drabužinė (2 a.) | planas – kelias užstotas | P |
| g-15-0-4-5 | Vonia (2 a.) | planas – kelias užstotas | P |
| g-15-0-4-5 | Koridorius (2 a.) | planas – kelias užstotas | P |
| g-15-0-4-5 | Vaikų kambarys 1 (2 a.) | planas – kelias užstotas | P |
| g-15-0-4-5 | Vaikų kambarys 2 (2 a.) | planas – kelias užstotas | P |
| g-15-0-4-5 | Sandėliukas (2 a.) | planas – kelias užstotas | P |
| g-15-0-4-5 | gyventojų ratas: suauges virtuvė → miegamasis | kelias užstotas | žr. kambarius |
| g-15-0-4-5 | gyventojų ratas: suauges miegamasis → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| g-15-0-4-5 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| g-15-0-4-5 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| g-15-0-5-2 | Svečių kambarys (1 a.) | baldas užstoja: Spinta (wardrobe @ 589, 917) – kelias užstotas | Interjeras |
| g-15-0-5-3 | Vonia (2 a.) | baldas užstoja: Pakabinamas unitazas (toilet @ 287, 141) – kelias užstotas | Interjeras |
| g-15-0-5-3 | Dušas (2 a.) | laiptai – durys į laiptų angą | P |
| g-15-0-5-3 | Svečių kambarys (1 a.) | baldas užstoja: Spinta (wardrobe @ 259, 917) – kelias užstotas | Interjeras |
| inf-1a-0r-4m-06 | Vaikų kambarys 2 (1 a.) | baldas užstoja: Biuro kėdė (office-chair @ 1497, 161) – kelias užstotas | Interjeras |
| g-15-0-5-4 | Vonia (2 a.) | baldas užstoja: Pakabinamas unitazas (toilet @ 817, 141) – kelias užstotas | Interjeras |
| g-15-0-5-4 | Dušas (2 a.) | laiptai – durys į laiptų angą | P |
| g-15-0-5-5 | Kabinetas (1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-15-0-5-5 | Vonia (2 a.) | planas – kelias užstotas | P |
| g-15-0-5-5 | Dušas (2 a.) | laiptai – durys į laiptų angą | P |
| inf-ma-0r-4m-09 | Dušas (1 a.) | baldas užstoja: Dušo kabina 90×90 (shower-sq @ 815, 65) – kelias užstotas | Interjeras |
| inf-ma-0r-4m-09 | Vonia (2 a.) | baldas užstoja: Pakabinamas unitazas (toilet @ 753, 150) – kelias užstotas | Interjeras |
| inf-ma-0r-4m-10 | Svečių kambarys (1 a.) | planas – kelias užstotas | P |
| inf-ma-0r-4m-10 | Dušas (2 a.) | laiptai – durys į laiptų angą | P |
| inf-ma-0r-4m-10 | gyventojų ratas: suauges virtuvė → miegamasis | kelias užstotas | žr. kambarius |
| inf-ma-0r-4m-10 | gyventojų ratas: suauges miegamasis → virtuvė | kelias užstotas | žr. kambarius |
| g-15-1-2-2 | Drabužinė (2 a.) | baldas užstoja: Spinta (wardrobe @ 695, 160) – kelias užstotas | Interjeras |
| g-15-1-2-2 | Kino kambarys (0 a.) | baldas užstoja: Sofa trivietė (sofa3 @ 793, 164) – kelias užstotas | Interjeras |
| inf-ma-0r-4m-11 | Svečių kambarys (1 a.) | planas – kelias užstotas | P |
| inf-ma-0r-4m-11 | Kambarys 3 (2 a.) | planas – kelias užstotas | P |
| inf-ma-0r-4m-11 | Vonia (2 a.) | planas – kelias užstotas | P |
| inf-ma-0r-4m-11 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-ma-0r-4m-11 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| g-15-1-2-3 | Skalbykla (1 a.) | baldas užstoja: Džiovyklė (dryer @ 491, 50) – kelias užstotas | Interjeras |
| g-15-1-2-3 | Miegamasis (2 a.) | baldas užstoja: Skalbimo mašina (washer @ 406, 130) – nepasiekiami laiptai (1 aukštas) | Interjeras |
| g-15-1-2-3 | Drabužinė (2 a.) | baldas užstoja: Džiovyklė (dryer @ 491, 50) – nepasiekiami laiptai (1 aukštas) | Interjeras |
| g-15-1-2-3 | Vonia (2 a.) | baldas užstoja – nepasiekiami laiptai (1 aukštas) (keli baldai) | Interjeras |
| g-15-1-2-3 | Koridorius (2 a.) | baldas užstoja: Skalbimo mašina (washer @ 406, 130) – nepasiekiami laiptai (1 aukštas) | Interjeras |
| g-15-1-2-3 | Vaikų kambarys (2 a.) | baldas užstoja – nepasiekiami laiptai (1 aukštas) (keli baldai) | Interjeras |
| g-15-1-2-3 | Sandėliukas (2 a.) | baldas užstoja – nepasiekiami laiptai (1 aukštas) (keli baldai) | Interjeras |
| g-15-1-2-3 | Vyno rūsys (0 a.) | baldas užstoja: Skalbimo mašina (washer @ 406, 130) – nepasiekiami laiptai (1 aukštas) | Interjeras |
| g-15-1-2-3 | Sporto salė (0 a.) | baldas užstoja: Džiovyklė (dryer @ 491, 50) – nepasiekiami laiptai (1 aukštas) | Interjeras |
| g-15-1-2-3 | Rūsio koridorius (0 a.) | baldas užstoja: Skalbimo mašina (washer @ 406, 130) – nepasiekiami laiptai (1 aukštas) | Interjeras |
| g-15-1-2-3 | Techninė patalpa (0 a.) | baldas užstoja – nepasiekiami laiptai (1 aukštas) (keli baldai) | Interjeras |
| g-15-1-2-3 | WC (0 a.) | baldas užstoja – nepasiekiami laiptai (1 aukštas) (keli baldai) | Interjeras |
| g-15-1-2-3 | gyventojų ratas: suauges virtuvė → miegamasis | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-15-1-2-3 | gyventojų ratas: suauges miegamasis → virtuvė | kelias užstotas | žr. kambarius |
| g-15-1-2-3 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | kelias užstotas | žr. kambarius |
| g-15-1-2-3 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| inf-ma-0r-4m-12 | Drabužinė (2 a.) | baldas užstoja: Spinta (wardrobe @ 800, 210) – kelias užstotas | Interjeras |
| g-15-1-2-4 | Techninė patalpa (1 a.) | baldas užstoja: Rekuperatorius (recup @ 697, 172) – kelias užstotas | Interjeras |
| g-15-1-3-1 | WC (1 a.) | baldas užstoja: Pakabinamas unitazas (toilet @ 425, 128) – kelias užstotas | Interjeras |
| g-15-1-3-1 | Skalbykla (1 a.) | laiptai – durys į laiptų plotą | P |
| g-15-1-3-1 | Vonia (2 a.) | baldas užstoja: Dušo kabina 90×90 (shower-sq @ 812, 169) – kelias užstotas | Interjeras |
| g-15-1-3-1 | Kino kambarys (0 a.) | baldas užstoja: Sofa trivietė (sofa3 @ 793, 164) – kelias užstotas | Interjeras |
| inf-ma-0r-5m-02 | Svečių kambarys (1 a.) | planas – kelias užstotas | P |
| inf-ma-0r-5m-02 | Kambarys 3 (2 a.) | laiptai – durys į laiptų angą | P |
| inf-ma-0r-5m-02 | Vonia (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 840, 700) – kelias užstotas | Interjeras |
| inf-ma-0r-5m-02 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-ma-0r-5m-02 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| g-15-1-3-2 | WC (1 a.) | baldas užstoja: Pakabinamas unitazas (toilet @ 795, 128) – kelias užstotas | Interjeras |
| g-15-1-3-2 | Skalbykla (1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-15-1-3-2 | Vyno rūsys (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-15-1-3-2 | Sporto salė (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-15-1-3-2 | Rūsio koridorius (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-15-1-3-2 | Techninė patalpa (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-15-1-3-2 | WC (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-15-1-3-3 | Miegamasis (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 125, 70) – kelias užstotas | Interjeras |
| g-15-1-3-3 | Drabužinė (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 125, 70) – kelias užstotas | Interjeras |
| g-15-1-3-3 | Koridorius (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 125, 70) – kelias užstotas | Interjeras |
| g-15-1-3-3 | Vaikų kambarys 1 (2 a.) | baldas užstoja – kelias užstotas (keli baldai) | Interjeras |
| g-15-1-3-3 | Vaikų kambarys 2 (2 a.) | baldas užstoja – kelias užstotas (keli baldai) | Interjeras |
| g-15-1-3-3 | Sandėliukas (2 a.) | baldas užstoja – kelias užstotas (keli baldai) | Interjeras |
| g-15-1-3-3 | gyventojų ratas: suauges virtuvė → miegamasis | kelias užstotas | žr. kambarius |
| g-15-1-3-3 | gyventojų ratas: suauges miegamasis → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| g-15-1-3-3 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| g-15-1-3-3 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| inf-2a-0r-4m-06 | Kambarys 3 (2 a.) | planas – kelias užstotas | P |
| inf-2a-0r-4m-06 | Vonia (2 a.) | planas – kelias užstotas | P |
| inf-2a-0r-4m-06 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-2a-0r-4m-06 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| g-15-1-3-4 | Techninė patalpa (1 a.) | baldas užstoja: Rekuperatorius (recup @ 950, 681) – kelias užstotas | Interjeras |
| g-15-1-3-4 | Drabužinė (2 a.) | baldas užstoja: Spinta (wardrobe @ 745, 160) – kelias užstotas | Interjeras |
| g-15-1-3-4 | Kino kambarys (0 a.) | baldas užstoja: Sofa trivietė (sofa3 @ 843, 184) – kelias užstotas | Interjeras |
| g-15-1-3-5 | Vonia (2 a.) | baldas užstoja: Dušo kabina 90×90 (shower-sq @ 972, 157) – nepasiekiami laiptai (1 aukštas) | Interjeras |
| g-15-1-3-5 | Sandėliukas (2 a.) | baldas užstoja: Knygų lentyna (shelf @ 1070, 703) – nepasiekiami laiptai (1 aukštas) | Interjeras |
| inf-2a-0r-5m-01 | Svečių kambarys (1 a.) | planas – kelias užstotas | P |
| inf-2a-0r-5m-01 | Holas (1 a.) | planas – kelias užstotas | P |
| inf-2a-0r-5m-01 | Kambarys 3 (2 a.) | planas – kelias užstotas | P |
| inf-2a-0r-5m-01 | Kambarys 4 (2 a.) | planas – kelias užstotas | P |
| inf-2a-0r-5m-01 | Vonia (2 a.) | planas – kelias užstotas | P |
| inf-2a-0r-5m-01 | gyventojų ratas: suauges virtuvė → miegamasis | kelias užstotas | žr. kambarius |
| inf-2a-0r-5m-01 | gyventojų ratas: suauges miegamasis → virtuvė | kelias užstotas | žr. kambarius |
| inf-2a-0r-5m-01 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-2a-0r-5m-01 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| g-15-1-4-1 | WC (1 a.) | baldas užstoja: Pakabinamas unitazas (toilet @ 230, 48) – kelias užstotas | Interjeras |
| g-15-1-4-1 | Skalbykla (1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-15-1-4-1 | Techninė patalpa (1 a.) | planas – kelias užstotas | P |
| g-15-1-4-1 | Koridorius į sparną (1 a.) | planas – kelias užstotas | P |
| g-15-1-4-1 | Dušas (2 a.) | laiptai – durys į laiptų angą | P |
| g-15-1-4-1 | Vyno rūsys (0 a.) | baldas užstoja: Pakabinamas unitazas (toilet @ 230, 48) – nepasiekiami laiptai (1 aukštas) | Interjeras |
| g-15-1-4-1 | Sporto salė (0 a.) | baldas užstoja: Pakabinamas unitazas (toilet @ 230, 48) – nepasiekiami laiptai (1 aukštas) | Interjeras |
| g-15-1-4-1 | Rūsio koridorius (0 a.) | baldas užstoja – nepasiekiami laiptai (1 aukštas) (keli baldai) | Interjeras |
| g-15-1-4-1 | Techninė patalpa (0 a.) | baldas užstoja – nepasiekiami laiptai (1 aukštas) (keli baldai) | Interjeras |
| g-15-1-4-1 | WC (0 a.) | baldas užstoja – nepasiekiami laiptai (1 aukštas) (keli baldai) | Interjeras |
| g-15-1-4-1 | Svečių kambarys (1 a.) | planas – kelias užstotas | P |
| inf-ma-1r-3m-01 | Vonia (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 770, 700) – kelias užstotas | Interjeras |
| g-15-1-4-2 | Techninė patalpa (1 a.) | baldas užstoja: Rekuperatorius (recup @ 60, 189) – kelias užstotas | Interjeras |
| g-15-1-4-3 | Vonia (2 a.) | planas – kelias užstotas | P |
| g-15-1-4-3 | Dušas (2 a.) | planas – kelias užstotas | P |
| g-15-1-4-3 | Vaikų kambarys 2 (2 a.) | planas – kelias užstotas | P |
| g-15-1-4-3 | Sandėliukas (2 a.) | planas – kelias užstotas | P |
| g-15-1-4-3 | Pirtis (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-15-1-4-3 | Dušas (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-15-1-4-3 | Kino kambarys (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-15-1-4-3 | Rūsio koridorius (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-15-1-4-3 | Techninė patalpa (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-15-1-4-3 | Sandėlis (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-15-1-4-4 | Drabužinė (2 a.) | baldas užstoja: Spinta (wardrobe @ 805, 160) – kelias užstotas | Interjeras |
| inf-ma-1r-4m-01 | Vonia (1 a.) | baldas užstoja: Dušo kabina 90×90 (shower-sq @ 519, 65) – kelias užstotas | Interjeras |
| inf-ma-1r-4m-01 | Svečių kambarys (1 a.) | laiptai – durys į laiptų plotą | P |
| inf-ma-1r-4m-01 | Kambarys 3 (2 a.) | laiptai – durys į laiptų angą | P |
| inf-ma-1r-4m-01 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-ma-1r-4m-01 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| g-15-1-4-5 | Skalbykla (1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-15-1-4-5 | Dušas (2 a.) | laiptai – durys į laiptų angą | P |
| g-15-1-4-5 | Svečių kambarys (1 a.) | baldas užstoja: Spinta (wardrobe @ 851, 937) – kelias užstotas | Interjeras |
| inf-ma-1r-4m-02 | Svečių kambarys (1 a.) | planas – kelias užstotas | P |
| inf-ma-1r-4m-02 | Kambarys 3 (2 a.) | planas – kelias užstotas | P |
| inf-ma-1r-4m-02 | Vonia (2 a.) | planas – kelias užstotas | P |
| inf-ma-1r-4m-02 | Techninė patalpa (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| inf-ma-1r-4m-02 | Rūsio koridorius (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| inf-ma-1r-4m-02 | Sandėlis (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| inf-ma-1r-4m-02 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-ma-1r-4m-02 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| g-15-1-5-1 | Drabužinė (2 a.) | baldas užstoja: Spinta (wardrobe @ 775, 180) – kelias užstotas | Interjeras |
| inf-ma-1r-5m-01 | Vaikų kambarys 3 (2 a.) | laiptai – durys į laiptų angą | P |
| inf-ma-1r-5m-01 | Pirtis (0 a.) | planas – kelias užstotas | P |
| inf-ma-1r-5m-01 | Dušas (0 a.) | planas – kelias užstotas | P |
| inf-ma-1r-5m-01 | Kino kambarys (0 a.) | baldas užstoja: Sofa trivietė (sofa3 @ 963, 164) – kelias užstotas | Interjeras |
| inf-ma-1r-5m-01 | gyventojų ratas: vaikas sofa → vaikų kambarys | kelias užstotas | žr. kambarius |
| inf-ma-1r-5m-01 | gyventojų ratas: vaikas vaikų kambarys → sofa | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-ma-1r-5m-01 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-ma-1r-5m-01 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| g-15-1-5-2 | Kabinetas (1 a.) | laiptai – durys į laiptų plotą | P |
| g-15-1-5-2 | Miegamasis (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-15-1-5-2 | Drabužinė (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-15-1-5-2 | Vonia (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-15-1-5-2 | Dušas (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-15-1-5-2 | Koridorius (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-15-1-5-2 | Vaikų kambarys 1 (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-15-1-5-2 | Vaikų kambarys 2 (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-15-1-5-2 | Vaikų kambarys 3 (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-15-1-5-2 | Sandėliukas (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-15-1-5-2 | Pirtis (0 a.) | planas – kelias užstotas | P |
| g-15-1-5-2 | Dušas (0 a.) | planas – kelias užstotas | P |
| g-15-1-5-2 | Kino kambarys (0 a.) | baldas užstoja: Sofa trivietė (sofa3 @ 1013, 224) – kelias užstotas | Interjeras |
| g-15-1-5-2 | gyventojų ratas: vaikas sofa → vaikų kambarys | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-15-1-5-2 | gyventojų ratas: vaikas vaikų kambarys → sofa | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-15-1-5-2 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | kelias užstotas | žr. kambarius |
| g-15-1-5-2 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-15-1-5-3 | WC (1 a.) | planas – kelias užstotas | P |
| g-15-1-5-3 | Skalbykla (1 a.) | planas – kelias užstotas | P |
| g-15-1-5-3 | Holas (1 a.) | planas – kelias užstotas | P |
| g-15-1-5-3 | Holas į sparną (1 a.) | planas – kelias užstotas | P |
| g-15-1-5-3 | Techninė patalpa (1 a.) | planas – kelias užstotas | P |
| g-15-1-5-3 | Drabužinė (2 a.) | baldas užstoja: Spinta (wardrobe @ 755, 180) – kelias užstotas | Interjeras |
| g-15-1-5-3 | Vonia (2 a.) | planas – kelias užstotas | P |
| g-15-1-5-3 | Dušas (2 a.) | planas – kelias užstotas | P |
| g-15-1-5-3 | Vaikų kambarys 3 (2 a.) | planas – kelias užstotas | P |
| g-15-1-5-3 | Sandėliukas (2 a.) | planas – kelias užstotas | P |
| g-15-1-5-3 | Vyno rūsys (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-15-1-5-3 | Sporto salė (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-15-1-5-3 | Rūsio koridorius (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-15-1-5-3 | Techninė patalpa (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-15-1-5-3 | WC (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-15-1-5-3 | Svečių kambarys (1 a.) | planas – kelias užstotas | P |
| g-15-1-5-4 | Skalbykla (1 a.) | laiptai – durys į laiptų plotą | P |
| g-15-1-5-4 | Vonia (2 a.) | planas – kelias užstotas | P |
| g-15-1-5-4 | Dušas (2 a.) | laiptai – durys į laiptų angą | P |
| g-15-1-5-5 | Svečių kambarys (1 a.) | baldas užstoja: Dvigulė lova 160×200 (bed160 @ 107, 1113) – kelias užstotas | Interjeras |
| g-2-0-2-2 | Skalbykla (1 a.) | baldas užstoja: Skalbimo mašina (washer @ 164, 130) – kelias užstotas | Interjeras |
| g-2-0-2-2 | Vonia (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 200, 150) – kelias užstotas | Interjeras |
| g-2-0-2-2 | Sandėliukas (2 a.) | baldas užstoja: Knygų lentyna (shelf @ 80, 693) – kelias užstotas | Interjeras |
| g-2-0-2-4 | Vonia (2 a.) | baldas užstoja: Dušo kabina 90×90 (shower-sq @ 742, 157) – kelias užstotas | Interjeras |
| g-2-0-2-4 | Sandėliukas (2 a.) | baldas užstoja: Knygų lentyna (shelf @ 840, 693) – kelias užstotas | Interjeras |
| g-2-0-2-5 | Virtuvė su svetaine (1 a.) | nėra lauko durų – nėra lauko durų | P |
| g-2-0-2-5 | Kabinetas (1 a.) | nėra lauko durų – nėra lauko durų | P |
| g-2-0-2-5 | Skalbykla (1 a.) | nėra lauko durų – nėra lauko durų | P |
| g-2-0-2-5 | Holas (1 a.) | nėra lauko durų – nėra lauko durų | P |
| g-2-0-2-5 | Prieškambaris (1 a.) | nėra lauko durų – nėra lauko durų | P |
| g-2-0-2-5 | Techninė patalpa (1 a.) | nėra lauko durų – nėra lauko durų | P |
| g-2-0-2-5 | Miegamasis (2 a.) | nėra lauko durų – nėra lauko durų | P |
| g-2-0-2-5 | Vonia (2 a.) | nėra lauko durų – nėra lauko durų | P |
| g-2-0-2-5 | Koridorius (2 a.) | nėra lauko durų – nėra lauko durų | P |
| g-2-0-2-5 | Vaikų kambarys (2 a.) | nėra lauko durų – nėra lauko durų | P |
| g-2-0-2-5 | Sandėliukas (2 a.) | nėra lauko durų – nėra lauko durų | P |
| g-2-0-2-5 | Garažas (1 a.) | nėra lauko durų – nėra lauko durų | P |
| inf-1a-0r-1m-05 | Virtuvė su svetaine (1 a.) | nėra lauko durų – nėra lauko durų | P |
| inf-1a-0r-1m-05 | Miegamasis (1 a.) | nėra lauko durų – nėra lauko durų | P |
| inf-1a-0r-1m-05 | Koridorius (1 a.) | nėra lauko durų – nėra lauko durų | P |
| inf-1a-0r-1m-05 | Prieškambaris (1 a.) | nėra lauko durų – nėra lauko durų | P |
| inf-1a-0r-1m-05 | Vonia (1 a.) | nėra lauko durų – nėra lauko durų | P |
| inf-1a-0r-1m-05 | Skalbykla (1 a.) | nėra lauko durų – nėra lauko durų | P |
| inf-1a-0r-1m-05 | Techninė patalpa (1 a.) | nėra lauko durų – nėra lauko durų | P |
| inf-1a-0r-1m-05 | Garažas (1 a.) | nėra lauko durų – nėra lauko durų | P |
| g-2-0-3-1 | Vonia (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 200, 150) – kelias užstotas | Interjeras |
| g-2-0-3-2 | Vonia (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 790, 150) – kelias užstotas | Interjeras |
| g-2-0-3-3 | Vonia (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 760, 150) – kelias užstotas | Interjeras |
| g-2-0-3-3 | Sandėliukas (2 a.) | baldas užstoja: Knygų lentyna (shelf @ 640, 693) – kelias užstotas | Interjeras |
| g-2-0-3-4 | Miegamasis (2 a.) | baldas užstoja: undefined (i9jpotj2) – kelias užstotas | Interjeras |
| g-2-0-3-4 | Koridorius (2 a.) | planas – kambaryje nėra vietos stovėti (≥ 56 cm) | P |
| g-2-0-3-4 | Vaikų kambarys 1 (2 a.) | planas – kambaryje nėra vietos stovėti (≥ 56 cm) | P |
| g-2-0-3-4 | Vaikų kambarys 2 (2 a.) | baldas užstoja: undefined (i4vtka9b) – kelias užstotas | Interjeras |
| g-2-0-3-5 | Miegamasis (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 140, 150) – kelias užstotas | Interjeras |
| g-2-0-3-5 | Drabužinė (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 140, 150) – kelias užstotas | Interjeras |
| g-2-0-3-5 | Koridorius (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 140, 150) – kelias užstotas | Interjeras |
| g-2-0-3-5 | Vaikų kambarys 1 (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 140, 150) – kelias užstotas | Interjeras |
| g-2-0-3-5 | Vaikų kambarys 2 (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 140, 150) – kelias užstotas | Interjeras |
| g-2-0-3-5 | Sandėliukas (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 140, 150) – kelias užstotas | Interjeras |
| g-2-0-3-5 | gyventojų ratas: suauges virtuvė → miegamasis | kelias užstotas | žr. kambarius |
| g-2-0-3-5 | gyventojų ratas: suauges miegamasis → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| g-2-0-3-5 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| g-2-0-3-5 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| inf-1a-0r-2m-13 | Techninė patalpa (1 a.) | baldas užstoja: Rekuperatorius (recup @ 1210, 581) – kelias užstotas | Interjeras |
| g-2-0-4-2 | WC (1 a.) | baldas užstoja: Pakabinamas unitazas (toilet @ 735, 128) – kelias užstotas | Interjeras |
| g-2-0-4-2 | Skalbykla (1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-0-4-2 | Vonia (2 a.) | baldas užstoja: Pakabinamas unitazas (toilet @ 657, 141) – kelias užstotas | Interjeras |
| g-2-0-4-2 | Dušas (2 a.) | laiptai – durys į laiptų angą | P |
| g-2-0-4-2 | Svečių kambarys (1 a.) | baldas užstoja: Dvigulė lova 160×200 (bed160 @ 823, 1093) – kelias užstotas | Interjeras |
| g-2-0-4-3 | Techninė patalpa (1 a.) | baldas užstoja: Rekuperatorius (recup @ 70, 681) – kelias užstotas | Interjeras |
| g-2-0-4-4 | Vonia (2 a.) | baldas užstoja: Dušo kabina 90×90 (shower-sq @ 221, 65) – kelias užstotas | Interjeras |
| g-2-0-4-4 | Dušas (2 a.) | laiptai – durys į laiptų angą | P |
| g-2-0-4-4 | Svečių kambarys (1 a.) | baldas užstoja: Spinta (wardrobe @ 249, 897) – kelias užstotas | Interjeras |
| g-2-0-4-5 | Vonia (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 700, 150) – kelias užstotas | Interjeras |
| g-2-0-4-5 | Dušas (2 a.) | laiptai – durys į laiptų angą | P |
| g-2-0-4-5 | Svečių kambarys (1 a.) | baldas užstoja: Spinta (wardrobe @ 611, 941) – kelias užstotas | Interjeras |
| inf-1a-0r-3m-16 | Vaikų kambarys 1 (1 a.) | baldas užstoja: Viengulė lova 90×200 (bed90 @ 1199, 234) – kelias užstotas | Interjeras |
| inf-1a-0r-3m-16 | Vaikų kambarys 2 (1 a.) | baldas užstoja: Viengulė lova 90×200 (bed90 @ 1495, 234) – kelias užstotas | Interjeras |
| g-2-0-5-1 | Sandėliukas (2 a.) | baldas užstoja: Knygų lentyna (shelf @ 50, 693) – kelias užstotas | Interjeras |
| g-2-0-5-1 | Svečių kambarys (1 a.) | baldas užstoja: Dvigulė lova 160×200 (bed160 @ 137, 1093) – kelias užstotas | Interjeras |
| inf-1a-0r-3m-17 | Miegamasis (1 a.) | baldas užstoja: Spinta (wardrobe @ 476, 125) – kelias užstotas | Interjeras |
| inf-1a-0r-3m-17 | Vaikų kambarys 2 (1 a.) | baldas užstoja: Viengulė lova 90×200 (bed90 @ 1475, 224) – kelias užstotas | Interjeras |
| g-2-0-5-3 | WC (1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-0-5-3 | Skalbykla (1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-0-5-3 | Vonia (2 a.) | planas – kelias užstotas | P |
| g-2-0-5-3 | Dušas (2 a.) | laiptai – durys į laiptų angą | P |
| inf-1a-0r-3m-19 | Vaikų kambarys 2 (1 a.) | baldas užstoja: Viengulė lova 90×200 (bed90 @ 1355, 234) – kelias užstotas | Interjeras |
| g-2-0-5-5 | Skalbykla (1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-0-5-5 | Vonia (2 a.) | baldas užstoja: Pakabinamas unitazas (toilet @ 837, 150) – kelias užstotas | Interjeras |
| g-2-0-5-5 | Dušas (2 a.) | laiptai – durys į laiptų angą | P |
| g-2-0-5-5 | Svečių kambarys (1 a.) | baldas užstoja: Spinta (wardrobe @ 871, 947) – kelias užstotas | Interjeras |
| g-2-1-2-2 | Sandėliukas (2 a.) | baldas užstoja: Knygų lentyna (shelf @ 1210, 703) – kelias užstotas | Interjeras |
| inf-1a-0r-4m-09 | Techninė patalpa (1 a.) | baldas užstoja: Rekuperatorius (recup @ 1560, 581) – kelias užstotas | Interjeras |
| g-2-1-2-3 | Vonia (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 850, 150) – kelias užstotas | Interjeras |
| g-2-1-2-3 | Sandėliukas (2 a.) | baldas užstoja: Knygų lentyna (shelf @ 970, 693) – kelias užstotas | Interjeras |
| g-2-1-2-3 | Kino kambarys (0 a.) | baldas užstoja: Sofa trivietė (sofa3 @ 853, 164) – kelias užstotas | Interjeras |
| inf-1a-0r-5m-02 | Vaikų kambarys 1 (1 a.) | baldas užstoja: undefined (kjqj3c05h9) – kelias užstotas | Interjeras |
| inf-1a-0r-5m-02 | gyventojų ratas: vaikas sofa → vaikų kambarys | kelias užstotas | žr. kambarius |
| inf-1a-0r-5m-02 | gyventojų ratas: vaikas vaikų kambarys → sofa | kelias užstotas | žr. kambarius |
| inf-1a-0r-5m-02 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | kelias užstotas | žr. kambarius |
| inf-1a-0r-5m-02 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| g-2-1-2-5 | Vonia (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 180, 150) – kelias užstotas | Interjeras |
| g-2-1-2-5 | Techninė patalpa (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-2-5 | Sandėlis (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-2-5 | Rūsio koridorius (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-2-5 | Sporto salė (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-2-5 | Skalbykla (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-3-1 | Vonia (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 750, 150) – kelias užstotas | Interjeras |
| g-2-1-3-1 | Sandėliukas (2 a.) | baldas užstoja: Knygų lentyna (shelf @ 870, 693) – kelias užstotas | Interjeras |
| g-2-1-3-2 | WC (1 a.) | baldas užstoja: Pakabinamas unitazas (toilet @ 230, 48) – kelias užstotas | Interjeras |
| g-2-1-3-2 | Skalbykla (1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-3-2 | Vonia (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 180, 150) – kelias užstotas | Interjeras |
| g-2-1-3-2 | Sandėliukas (2 a.) | baldas užstoja: Knygų lentyna (shelf @ 60, 693) – kelias užstotas | Interjeras |
| g-2-1-3-2 | Pirtis (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-3-2 | Dušas (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-3-2 | Kino kambarys (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-3-2 | Rūsio koridorius (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-3-2 | Techninė patalpa (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-3-2 | Sandėlis (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-3-2 | gyventojų ratas: suauges virtuvė → sofa | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-2-1-3-2 | gyventojų ratas: suauges sofa → virtuvė | kelias užstotas | žr. kambarius |
| g-2-1-3-2 | gyventojų ratas: suauges sofa → miegamasis | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-2-1-3-2 | gyventojų ratas: suauges miegamasis → sofa | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-2-1-3-2 | gyventojų ratas: vaikas sofa → vaikų kambarys | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-2-1-3-2 | gyventojų ratas: vaikas sofa → virtuvė | kelias užstotas | žr. kambarius |
| g-2-1-3-2 | gyventojų ratas: vaikas vaikų kambarys → sofa | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-2-1-3-2 | gyventojų ratas: vaikas virtuvė → sofa | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| inf-ma-0r-2m-05 | Techninė patalpa (1 a.) | baldas užstoja: Rekuperatorius (recup @ 807, 172) – kelias užstotas | Interjeras |
| g-2-1-3-3 | Miegamasis (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 150, 150) – kelias užstotas | Interjeras |
| g-2-1-3-3 | Drabužinė (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 150, 150) – kelias užstotas | Interjeras |
| g-2-1-3-3 | Koridorius (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 150, 150) – kelias užstotas | Interjeras |
| g-2-1-3-3 | Vaikų kambarys 1 (2 a.) | baldas užstoja – kelias užstotas (keli baldai) | Interjeras |
| g-2-1-3-3 | Vaikų kambarys 2 (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 150, 150) – kelias užstotas | Interjeras |
| g-2-1-3-3 | Sandėliukas (2 a.) | baldas užstoja – kelias užstotas (keli baldai) | Interjeras |
| g-2-1-3-3 | gyventojų ratas: suauges virtuvė → miegamasis | kelias užstotas | žr. kambarius |
| g-2-1-3-3 | gyventojų ratas: suauges miegamasis → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| g-2-1-3-3 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| g-2-1-3-3 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| inf-ma-0r-3m-11 | Kambarys 3 (2 a.) | laiptai – durys į laiptų angą | P |
| inf-ma-0r-3m-11 | gyventojų ratas: vaikas sofa → vaikų kambarys | kelias užstotas | žr. kambarius |
| inf-ma-0r-3m-11 | gyventojų ratas: vaikas vaikų kambarys → sofa | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-ma-0r-3m-11 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-ma-0r-3m-11 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| g-2-1-3-4 | Vonia (2 a.) | baldas užstoja: Dušo kabina 90×90 (shower-sq @ 972, 157) – nepasiekiami laiptai (1 aukštas) | Interjeras |
| g-2-1-3-4 | Sandėliukas (2 a.) | baldas užstoja: Knygų lentyna (shelf @ 1070, 693) – nepasiekiami laiptai (1 aukštas) | Interjeras |
| g-2-1-3-5 | WC (1 a.) | baldas užstoja: Pakabinamas unitazas (toilet @ 965, 48) – kelias užstotas | Interjeras |
| g-2-1-3-5 | Sandėliukas (2 a.) | baldas užstoja: Knygų lentyna (shelf @ 1160, 703) – kelias užstotas | Interjeras |
| inf-ma-0r-3m-13 | Vonia (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 780, 730) – kelias užstotas | Interjeras |
| g-2-1-4-1 | Svečių kambarys (1 a.) | planas – kelias užstotas | P |
| g-2-1-4-1 | Kambarys 3 (2 a.) | planas – kelias užstotas | P |
| g-2-1-4-1 | Vonia (2 a.) | planas – kelias užstotas | P |
| g-2-1-4-1 | Techninė patalpa (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-4-1 | Rūsio koridorius (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-4-1 | Sandėlis (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-4-1 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| g-2-1-4-1 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| g-2-1-4-2 | Vonia (2 a.) | baldas užstoja: Dušo kabina 90×90 (shower-sq @ 869, 65) – kelias užstotas | Interjeras |
| g-2-1-4-2 | Dušas (2 a.) | laiptai – durys į laiptų angą | P |
| g-2-1-4-2 | Sandėliukas (2 a.) | baldas užstoja: Knygų lentyna (shelf @ 1070, 693) – kelias užstotas | Interjeras |
| g-2-1-4-2 | Svečių kambarys (1 a.) | baldas užstoja: Spinta (wardrobe @ 841, 897) – kelias užstotas | Interjeras |
| inf-ma-0r-3m-15 | Miegamasis (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 125, 70) – kelias užstotas | Interjeras |
| inf-ma-0r-3m-15 | Koridorius (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 125, 70) – kelias užstotas | Interjeras |
| inf-ma-0r-3m-15 | Vaikų kambarys 1 (2 a.) | baldas užstoja – kelias užstotas (keli baldai) | Interjeras |
| inf-ma-0r-3m-15 | Vaikų kambarys 2 (2 a.) | baldas užstoja – kelias užstotas (keli baldai) | Interjeras |
| inf-ma-0r-3m-15 | Sandėliukas (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 125, 70) – kelias užstotas | Interjeras |
| inf-ma-0r-3m-15 | gyventojų ratas: suauges virtuvė → miegamasis | kelias užstotas | žr. kambarius |
| inf-ma-0r-3m-15 | gyventojų ratas: suauges miegamasis → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-ma-0r-3m-15 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-ma-0r-3m-15 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| g-2-1-4-3 | Svečių kambarys (1 a.) | baldas užstoja: Dvigulė lova 160×200 (bed160 @ 587, 167) – kelias užstotas | Interjeras |
| g-2-1-4-3 | WC (1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-4-3 | Skalbykla (1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-4-3 | Miegamasis (2 a.) | baldas užstoja – nepasiekiami laiptai (1 aukštas) (keli baldai) | Interjeras |
| g-2-1-4-3 | Drabužinė (2 a.) | baldas užstoja: Dvigulė lova 160×200 (bed160 @ 587, 167) – nepasiekiami laiptai (1 aukštas) | Interjeras |
| g-2-1-4-3 | Vonia (2 a.) | baldas užstoja – nepasiekiami laiptai (1 aukštas) (keli baldai) | Interjeras |
| g-2-1-4-3 | Dušas (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-1-4-3 | Koridorius (2 a.) | baldas užstoja – nepasiekiami laiptai (1 aukštas) (keli baldai) | Interjeras |
| g-2-1-4-3 | Vaikų kambarys 1 (2 a.) | baldas užstoja – nepasiekiami laiptai (1 aukštas) (keli baldai) | Interjeras |
| g-2-1-4-3 | Vaikų kambarys 2 (2 a.) | baldas užstoja – nepasiekiami laiptai (1 aukštas) (keli baldai) | Interjeras |
| g-2-1-4-3 | Sandėliukas (2 a.) | baldas užstoja – nepasiekiami laiptai (1 aukštas) (keli baldai) | Interjeras |
| g-2-1-4-3 | Techninė patalpa (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-4-3 | Sandėlis (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-4-3 | Rūsio koridorius (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-4-3 | Sporto salė (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-4-3 | Skalbykla (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-4-3 | gyventojų ratas: suauges virtuvė → miegamasis | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-2-1-4-3 | gyventojų ratas: suauges miegamasis → virtuvė | kelias užstotas | žr. kambarius |
| g-2-1-4-3 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | kelias užstotas | žr. kambarius |
| g-2-1-4-3 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| inf-ma-0r-4m-14 | Vonia (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 880, 700) – kelias užstotas | Interjeras |
| g-2-1-4-5 | WC (1 a.) | planas – kelias užstotas | P |
| g-2-1-4-5 | Skalbykla (1 a.) | planas – kelias užstotas | P |
| g-2-1-4-5 | Holas (1 a.) | planas – kelias užstotas | P |
| g-2-1-4-5 | Holas į sparną (1 a.) | planas – kelias užstotas | P |
| g-2-1-4-5 | Techninė patalpa (1 a.) | planas – kelias užstotas | P |
| g-2-1-4-5 | Vonia (2 a.) | planas – kelias užstotas | P |
| g-2-1-4-5 | Dušas (2 a.) | planas – kelias užstotas | P |
| g-2-1-4-5 | Vaikų kambarys 2 (2 a.) | planas – kelias užstotas | P |
| g-2-1-4-5 | Sandėliukas (2 a.) | planas – kelias užstotas | P |
| g-2-1-4-5 | Vyno rūsys (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-1-4-5 | Sporto salė (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-1-4-5 | Rūsio koridorius (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-1-4-5 | Techninė patalpa (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-1-4-5 | WC (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-1-4-5 | Svečių kambarys (1 a.) | planas – kelias užstotas | P |
| inf-ma-0r-4m-17 | Drabužinė (2 a.) | baldas užstoja: Spinta (wardrobe @ 845, 210) – kelias užstotas | Interjeras |
| g-2-1-5-1 | WC (1 a.) | planas – kelias užstotas | P |
| g-2-1-5-1 | Skalbykla (1 a.) | planas – kelias užstotas | P |
| g-2-1-5-1 | Dušas (2 a.) | laiptai – durys į laiptų angą | P |
| inf-ma-0r-5m-03 | Svečių kambarys (1 a.) | laiptai – durys į laiptų plotą | P |
| inf-ma-0r-5m-03 | Kambarys 3 (2 a.) | laiptai – durys į laiptų angą | P |
| inf-ma-0r-5m-03 | Vonia (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 760, 700) – kelias užstotas | Interjeras |
| inf-ma-0r-5m-03 | gyventojų ratas: vaikas sofa → vaikų kambarys | kelias užstotas | žr. kambarius |
| inf-ma-0r-5m-03 | gyventojų ratas: vaikas vaikų kambarys → sofa | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-ma-0r-5m-03 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-ma-0r-5m-03 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| g-2-1-5-2 | Skalbykla (1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-5-2 | Vonia (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 760, 150) – kelias užstotas | Interjeras |
| g-2-1-5-2 | Dušas (2 a.) | laiptai – durys į laiptų angą | P |
| inf-2a-1r-2m-01 | Techninė patalpa (0 a.) | laiptai – durys į laiptų plotą | P |
| inf-2a-0r-4m-11 | Svečių kambarys (1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| inf-2a-0r-4m-11 | Kambarys 3 (2 a.) | laiptai – durys į laiptų angą | P |
| inf-2a-0r-4m-11 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-2a-0r-4m-11 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| g-3-0-4-1 | Vonia (3 a.) | planas – kelias užstotas | P |
| g-3-0-4-1 | Sandėliukas (3 a.) | planas – kelias užstotas | P |
| inf-2a-0r-5m-03 | Vaikų kambarys 3 (2 a.) | planas – kelias užstotas | P |
| inf-2a-0r-5m-03 | Sandėliukas (2 a.) | planas – kelias užstotas | P |
| inf-2a-0r-5m-03 | gyventojų ratas: suauges virtuvė → miegamasis | kelias užstotas | žr. kambarius |
| inf-2a-0r-5m-03 | gyventojų ratas: suauges sofa → miegamasis | kelias užstotas | žr. kambarius |
| inf-2a-0r-5m-03 | gyventojų ratas: suauges miegamasis → virtuvė | kelias užstotas | žr. kambarius |
| inf-2a-0r-5m-03 | gyventojų ratas: suauges miegamasis → sofa | kelias užstotas | žr. kambarius |
| inf-2a-0r-5m-03 | gyventojų ratas: vaikas sofa → vaikų kambarys | kelias užstotas | žr. kambarius |
| inf-2a-0r-5m-03 | gyventojų ratas: vaikas vaikų kambarys → sofa | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-2a-0r-5m-03 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| inf-2a-0r-5m-03 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-3-1-4-2 | WC (1 a.) | baldas užstoja: Pakabinamas unitazas (toilet @ 230, 48) – kelias užstotas | Interjeras |
| g-3-1-4-2 | Skalbykla (1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-3-1-4-2 | Vonia (2 a.) | baldas užstoja: Dušo kabina 90×90 (shower-sq @ 261, 65) – kelias užstotas | Interjeras |
| g-3-1-4-2 | Dušas (2 a.) | laiptai – durys į laiptų angą | P |
| g-3-1-4-2 | Sandėliukas (2 a.) | baldas užstoja: Knygų lentyna (shelf @ 60, 693) – kelias užstotas | Interjeras |
| g-3-1-4-2 | Techninė patalpa (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-3-1-4-2 | Sandėlis (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-3-1-4-2 | Rūsio koridorius (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-3-1-4-2 | Sporto salė (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-3-1-4-2 | Skalbykla (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-2-4-1 | Skalbykla (1 a.) | laiptai – durys į laiptų plotą | P |
| g-2-2-4-1 | Vonia (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 370, 150) – kelias užstotas | Interjeras |
| g-2-2-4-1 | Dušas (2 a.) | laiptai – durys į laiptų angą | P |
| g-2-2-4-1 | Pirtis (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-1 | Dušas (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-1 | Kino kambarys (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-1 | Rūsio koridorius (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-1 | Techninė patalpa (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-1 | Sandėlis (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-1 | Sandėlis (-1 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-1 | Šilumos punktas (-1 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-1 | Rūsio koridorius (-1 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-1 | Kino kambarys (-1 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-1 | gyventojų ratas: suauges virtuvė → sofa | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-2-2-4-1 | gyventojų ratas: suauges sofa → virtuvė | nepasiekiami laiptai (0 aukštas) | žr. kambarius |
| g-2-2-4-1 | gyventojų ratas: suauges sofa → miegamasis | nepasiekiami laiptai (0 aukštas) | žr. kambarius |
| g-2-2-4-1 | gyventojų ratas: suauges miegamasis → sofa | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-2-2-4-1 | gyventojų ratas: vaikas sofa → vaikų kambarys | nepasiekiami laiptai (0 aukštas) | žr. kambarius |
| g-2-2-4-1 | gyventojų ratas: vaikas sofa → virtuvė | nepasiekiami laiptai (0 aukštas) | žr. kambarius |
| g-2-2-4-1 | gyventojų ratas: vaikas vaikų kambarys → sofa | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-2-2-4-1 | gyventojų ratas: vaikas virtuvė → sofa | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-2-2-4-2 | Skalbykla (1 a.) | laiptai – durys į laiptų plotą | P |
| g-2-2-4-2 | Miegamasis (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-2 | Drabužinė (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-2 | Vonia (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-2 | Dušas (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-2 | Koridorius (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-2 | Vaikų kambarys 1 (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-2 | Vaikų kambarys 2 (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-2 | Sandėliukas (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-2 | Pirtis (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-2 | Dušas (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-2 | Kino kambarys (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-2 | Rūsio koridorius (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-2 | Techninė patalpa (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-2 | Sandėlis (0 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-2 | Sandėlis (-1 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-2 | Šilumos punktas (-1 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-2 | Rūsio koridorius (-1 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-2 | Kino kambarys (-1 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-4-2 | Svečių kambarys (1 a.) | baldas užstoja: Spinta (wardrobe @ 741, 917) – kelias užstotas | Interjeras |
| g-2-2-4-2 | gyventojų ratas: suauges virtuvė → sofa | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-2-2-4-2 | gyventojų ratas: suauges virtuvė → miegamasis | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-2-2-4-2 | gyventojų ratas: suauges sofa → virtuvė | kelias užstotas | žr. kambarius |
| g-2-2-4-2 | gyventojų ratas: suauges miegamasis → virtuvė | kelias užstotas | žr. kambarius |
| g-2-2-4-2 | gyventojų ratas: vaikas sofa → virtuvė | kelias užstotas | žr. kambarius |
| g-2-2-4-2 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | kelias užstotas | žr. kambarius |
| g-2-2-4-2 | gyventojų ratas: vaikas virtuvė → sofa | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-2-2-4-2 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-2-2-5-1 | WC (1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-2-5-1 | Skalbykla (1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-2-5-1 | Miegamasis (2 a.) | planas – durys / kelias virš laiptų angos (per laiptų plotą – pasiekiama) | P |
| g-2-2-5-1 | Drabužinė (2 a.) | planas – durys / kelias virš laiptų angos (per laiptų plotą – pasiekiama) | P |
| g-2-2-5-1 | Vonia (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-5-1 | Dušas (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-2-5-1 | Koridorius (2 a.) | planas – durys / kelias virš laiptų angos (per laiptų plotą – pasiekiama) | P |
| g-2-2-5-1 | Vaikų kambarys 1 (2 a.) | planas – durys / kelias virš laiptų angos (per laiptų plotą – pasiekiama) | P |
| g-2-2-5-1 | Vaikų kambarys 2 (2 a.) | planas – durys / kelias virš laiptų angos (per laiptų plotą – pasiekiama) | P |
| g-2-2-5-1 | Vaikų kambarys 3 (2 a.) | planas – durys / kelias virš laiptų angos (per laiptų plotą – pasiekiama) | P |
| g-2-2-5-1 | Sandėliukas (2 a.) | planas – durys / kelias virš laiptų angos (per laiptų plotą – pasiekiama) | P |
| g-2-2-5-1 | Pirtis (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-2-5-1 | Dušas (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-2-5-1 | Kino kambarys (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-2-5-1 | Rūsio koridorius (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-2-5-1 | Techninė patalpa (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-2-5-1 | Sandėlis (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-2-5-1 | Sandėlis (-1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-2-5-1 | Šilumos punktas (-1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-2-5-1 | Rūsio koridorius (-1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-2-5-1 | Kino kambarys (-1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-2-5-1 | gyventojų ratas: suauges virtuvė → sofa | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-2-2-5-1 | gyventojų ratas: suauges virtuvė → miegamasis | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-2-2-5-1 | gyventojų ratas: suauges sofa → virtuvė | kelias užstotas | žr. kambarius |
| g-2-2-5-1 | gyventojų ratas: suauges sofa → miegamasis | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-2-2-5-1 | gyventojų ratas: suauges miegamasis → virtuvė | kelias užstotas | žr. kambarius |
| g-2-2-5-1 | gyventojų ratas: suauges miegamasis → sofa | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-2-2-5-1 | gyventojų ratas: vaikas sofa → vaikų kambarys | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-2-2-5-1 | gyventojų ratas: vaikas sofa → virtuvė | kelias užstotas | žr. kambarius |
| g-2-2-5-1 | gyventojų ratas: vaikas vaikų kambarys → sofa | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-2-2-5-1 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | kelias užstotas | žr. kambarius |
| g-2-2-5-1 | gyventojų ratas: vaikas virtuvė → sofa | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-2-2-5-1 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| inf-3a-0r-3m-03 | Vonia (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 720, 150) – kelias užstotas | Interjeras |
| g-2-2-5-2 | Skalbykla (1 a.) | laiptai – durys į laiptų plotą | P |
| g-2-2-5-2 | Vonia (2 a.) | baldas užstoja: Praustuvas su spintele (sink @ 860, 150) – kelias užstotas | Interjeras |
| g-2-2-5-2 | Dušas (2 a.) | laiptai – durys į laiptų angą | P |
| g-2-2-5-2 | Vyno rūsys (0 a.) | planas – kelias užstotas | P |
| g-2-2-5-2 | Sporto salė (0 a.) | planas – kelias užstotas | P |
| inf-1a-0r-5m-03 | Vaikų kambarys 1 (1 a.) | baldas užstoja: Viengulė lova 90×200 (bed90 @ 999, 234) – kelias užstotas | Interjeras |
| inf-1a-0r-5m-03 | Vaikų kambarys 2 (1 a.) | baldas užstoja: Viengulė lova 90×200 (bed90 @ 1299, 234) – kelias užstotas | Interjeras |
| inf-1a-0r-5m-03 | Vaikų kambarys 3 (1 a.) | baldas užstoja: Viengulė lova 90×200 (bed90 @ 1599, 234) – kelias užstotas | Interjeras |
| inf-1a-0r-5m-03 | Vaikų kambarys 4 (1 a.) | baldas užstoja: Viengulė lova 90×200 (bed90 @ 1895, 234) – kelias užstotas | Interjeras |
| g-1-0-1-2 | Techninė patalpa (1 a.) | baldas užstoja: Rekuperatorius (recup @ 70, 209) – kelias užstotas | Interjeras |
| inf-1a-0r-5m-04 | Vaikų kambarys 2 (1 a.) | baldas užstoja: undefined (kmm7vhrh97) – kelias užstotas | Interjeras |
| g-15-0-1-1 | Vonia (1 a.) | planas – kelias užstotas | P |
| g-15-0-1-1 | Holas (1 a.) | planas – kelias užstotas | P |
| g-15-0-1-1 | Miegamasis (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-15-0-1-1 | Koridorius (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-15-0-1-1 | Sandėliukas (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| inf-1a-1r-5m-01 | Kambarys 3 (1 a.) | baldas užstoja: Viengulė lova 90×200 (bed90 @ 1285, 214) – kelias užstotas | Interjeras |
| inf-1a-1r-5m-01 | Kambarys 5 (1 a.) | baldas užstoja: Biuro kėdė (office-chair @ 887, 787) – kelias užstotas | Interjeras |
| inf-1a-1r-5m-01 | Kambarys 4 (1 a.) | baldas užstoja: Viengulė lova 90×200 (bed90 @ 1295, 736) – kelias užstotas | Interjeras |
| g-15-0-1-2 | Miegamasis (2 a.) | planas – kelias užstotas | P |
| g-15-0-1-2 | Koridorius (2 a.) | planas – kelias užstotas | P |
| g-15-0-1-2 | Sandėliukas (2 a.) | planas – kelias užstotas | P |
| inf-2a-0r-2m-03 | Holas (1 a.) | planas – kambaryje nėra vietos stovėti (≥ 56 cm) | P |
| g-1-0-6-1 | Vaikų kambarys 3 (1 a.) | baldas užstoja: Viengulė lova 90×200 (bed90 @ 2055, 234) – kelias užstotas | Interjeras |
| g-1-0-6-2 | Vaikų kambarys 1 (1 a.) | baldas užstoja: undefined (k9tbq149ngo) – kelias užstotas | Interjeras |
| g-1-0-6-2 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | kelias užstotas | žr. kambarius |
| g-1-0-6-2 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| inf-ma-0r-1m-04 | Vonia (1 a.) | planas – kelias užstotas | P |
| inf-ma-0r-1m-04 | Holas (1 a.) | planas – kelias užstotas | P |
| inf-ma-0r-1m-04 | Miegamasis (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| inf-ma-0r-1m-04 | Koridorius (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| inf-ma-0r-1m-04 | Sandėliukas (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-0-6-1 | Miegamasis (2 a.) | planas – kelias užstotas | P |
| g-2-0-6-1 | Drabužinė (2 a.) | planas – kelias užstotas | P |
| g-2-0-6-1 | Vonia (2 a.) | planas – kelias užstotas | P |
| g-2-0-6-1 | Dušas (2 a.) | planas – kelias užstotas | P |
| g-2-0-6-1 | Koridorius (2 a.) | planas – kelias užstotas | P |
| g-2-0-6-1 | Vaikų kambarys 1 (2 a.) | planas – kelias užstotas | P |
| g-2-0-6-1 | Vaikų kambarys 2 (2 a.) | planas – kelias užstotas | P |
| g-2-0-6-1 | Vaikų kambarys 3 (2 a.) | planas – kelias užstotas | P |
| g-2-0-6-1 | Sandėliukas (2 a.) | planas – kelias užstotas | P |
| g-2-0-6-1 | gyventojų ratas: suauges virtuvė → miegamasis | kelias užstotas | žr. kambarius |
| g-2-0-6-1 | gyventojų ratas: suauges sofa → miegamasis | kelias užstotas | žr. kambarius |
| g-2-0-6-1 | gyventojų ratas: suauges miegamasis → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| g-2-0-6-1 | gyventojų ratas: suauges miegamasis → sofa | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| g-2-0-6-2 | Vaikų kambarys 4 (2 a.) | laiptai – durys į laiptų angą | P |
| g-2-0-6-2 | Svečių kambarys (1 a.) | baldas užstoja: Spinta (wardrobe @ 1001, 917) – kelias užstotas | Interjeras |
| g-2-0-6-2 | gyventojų ratas: vaikas sofa → vaikų kambarys | kelias užstotas | žr. kambarius |
| g-2-0-6-2 | gyventojų ratas: vaikas vaikų kambarys → sofa | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| g-2-0-6-2 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| g-2-0-6-2 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |
| g-2-1-6-1 | Svečių kambarys (1 a.) | baldas užstoja: Dvigulė lova 160×200 (bed160 @ 797, 187) – kelias užstotas | Interjeras |
| g-2-1-6-1 | WC (1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-6-1 | Skalbykla (1 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-6-1 | Miegamasis (2 a.) | planas – durys / kelias virš laiptų angos (per laiptų plotą – pasiekiama) | P |
| g-2-1-6-1 | Drabužinė (2 a.) | planas – durys / kelias virš laiptų angos (per laiptų plotą – pasiekiama) | P |
| g-2-1-6-1 | Vonia (2 a.) | planas – durys / kelias virš laiptų angos (per laiptų plotą – pasiekiama) | P |
| g-2-1-6-1 | Dušas (2 a.) | planas – durys / kelias virš laiptų angos (per laiptų plotą – pasiekiama) | P |
| g-2-1-6-1 | Vaikų kambarys 4 (2 a.) | laiptai – nepasiekiami laiptai (1 aukštas) | P |
| g-2-1-6-1 | Koridorius (2 a.) | planas – durys / kelias virš laiptų angos (per laiptų plotą – pasiekiama) | P |
| g-2-1-6-1 | Vaikų kambarys 1 (2 a.) | planas – durys / kelias virš laiptų angos (per laiptų plotą – pasiekiama) | P |
| g-2-1-6-1 | Vaikų kambarys 2 (2 a.) | planas – durys / kelias virš laiptų angos (per laiptų plotą – pasiekiama) | P |
| g-2-1-6-1 | Vaikų kambarys 3 (2 a.) | planas – durys / kelias virš laiptų angos (per laiptų plotą – pasiekiama) | P |
| g-2-1-6-1 | Sandėliukas (2 a.) | planas – durys / kelias virš laiptų angos (per laiptų plotą – pasiekiama) | P |
| g-2-1-6-1 | Techninė patalpa (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-6-1 | Sandėlis (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-6-1 | Rūsio koridorius (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-6-1 | Sporto salė (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-6-1 | Skalbykla (0 a.) | laiptai – kelią užstoja laiptai (per laiptų plotą – pasiekiama) | P |
| g-2-1-6-1 | gyventojų ratas: vaikas sofa → vaikų kambarys | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| g-2-1-6-1 | gyventojų ratas: vaikas vaikų kambarys → sofa | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| g-2-1-6-1 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| g-2-1-6-1 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | nepasiekiami laiptai (1 aukštas) | žr. kambarius |
| inf-2a-1r-3m-01 | Miegamasis (2 a.) | planas – kambaryje nėra vietos stovėti (≥ 56 cm) | P |
| g-2-1-6-2 | Skalbykla (1 a.) | laiptai – durys į laiptų plotą | P |
| g-2-1-6-2 | Dušas (2 a.) | planas – kelias užstotas | P |
| g-2-1-6-2 | Vaikų kambarys 4 (2 a.) | planas – kelias užstotas | P |
| g-2-1-6-2 | Kino kambarys (0 a.) | baldas užstoja: Sofa trivietė (sofa3 @ 963, 184) – kelias užstotas | Interjeras |
| g-2-1-6-2 | gyventojų ratas: vaikas sofa → vaikų kambarys | kelias užstotas | žr. kambarius |
| g-2-1-6-2 | gyventojų ratas: vaikas vaikų kambarys → sofa | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| g-2-1-6-2 | gyventojų ratas: vaikas vaikų kambarys → virtuvė | nepasiekiami laiptai (2 aukštas) | žr. kambarius |
| g-2-1-6-2 | gyventojų ratas: vaikas virtuvė → vaikų kambarys | kelias užstotas | žr. kambarius |

Visi kiti šablonai (133) – visi kambariai ir gyventojų ratas pasiekiami.
