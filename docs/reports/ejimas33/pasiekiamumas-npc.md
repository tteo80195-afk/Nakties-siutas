# Pasiekiamumas gyventojų maršrutų ieškikliu (ĖJIMAS 33 → Kokybė)

Generuoja `node tests/ejimas-pasiekiamumas.js` (EJ_VISI=1 – visi šablonai). Tas pats ieškiklis, kuriuo eina gyventojai ir „spustelėk ir eik“ (P `_routeIn` → `_gridRoute`; atkarpos tikrinamos `_clearPath` su 16 cm atstumu nuo sienų ir baldų; kiti aukštai – laiptais). Nuo įėjimo (lauko durys, pirmiausia ne garažo) iki laisvos vietos kiekviename vidaus kambaryje. Nepasiekiama – kartojama be baldų: pasiekiama → **baldai**, ne → **planas**.

Skirtumas nuo `kokybe-pasiekiamumas` (paieška platyn 15 cm tinkleliu per `_collide`): čia – tikras maršrutas, kurį figūra ar gyventojas nueitų; jei platyn pasiekiama, o čia ne – ieškiklio (P) klaida.

Šablonų: 29; kambarių: 340/346 pasiekiami; gyventojų rato maršrutų: 336/336.

| Šablonas | Kambariai | Nepasiekiami (priežastis, kaltė) | Gyventojų ratas |
|---|---|---|---|
| cabin-40 | 5/5 | – | visi 8 |
| jaukus-80 | 7/7 | – | visi 12 |
| seimos-100 | 9/9 | – | visi 12 |
| su-garazu-120 | 10/10 | – | visi 12 |
| erdvus-120 | 9/9 | – | visi 12 |
| l-150 | 11/11 | – | visi 12 |
| su-garazu-180 | 13/13 | – | visi 12 |
| atriumas-170 | 12/12 | – | visi 12 |
| barn-90 | 8/8 | – | visi 12 |
| barn-15 | 14/15 | Skalbykla (1 a.; kelią užstoja laiptai (per laiptų plotą – pasiekiama); planas) | visi 8 |
| mansarda-130 | 13/13 | – | visi 12 |
| klasika-mansarda | 15/15 | – | visi 12 |
| kubas-160 | 13/13 | – | visi 12 |
| dviaukstis-terasa | 13/14 | Kabinetas (1 a.; kelią užstoja laiptai (per laiptų plotą – pasiekiama); planas) | visi 12 |
| su-rusiu | 16/16 | – | visi 12 |
| miesto-3 | 14/14 | – | visi 12 |
| dvibutis | 20/22 | Miegamasis (2 a.; kelias užstotas; baldai); Miegamasis (2 a.; kelias užstotas; baldai) | visi 12 |
| vila-220 | 19/19 | – | visi 12 |
| keturslaitis-140 | 9/10 | Techninė patalpa (1 a.; kelias užstotas; baldai) | visi 12 |
| drugelis-110 | 8/8 | – | visi 12 |
| vienslaitis-100 | 8/8 | – | visi 12 |
| zalias-130 | 9/9 | – | visi 12 |
| skandinaviskas-120 | 8/8 | – | visi 12 |
| dviaukstis-180 | 17/17 | – | visi 12 |
| kompaktiskas-110 | 11/11 | – | visi 12 |
| sodyba-pirtis | 8/9 | Poilsio kambarys (1 a.; kelias užstotas; baldai) | visi 8 |
| su-kabinetu-garazu | 19/19 | – | visi 12 |
| mini-barn-60 | 6/6 | – | visi 12 |
| pusantro-160 | 16/16 | – | visi 12 |
