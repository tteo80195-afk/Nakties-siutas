# PIRTYS – būsena (13:07 UTC)

Šaka `pramone/pirtys`, failai `src/tipai/pirtis` ir `src/vidus`.

**Padaryta**
- Pirtis: 7 planų formos, 8 šablonai (14–260 lankytojų), 5 pirčių rūšys, baseinai su gyliu ir laiptais, kubilai, tvenkinys, terasa, rūsys, 2 aukštas.
- Kelias be apėjimo: vestibiulis → sausas koridorius → persirengimo → dušai → šlapia galerija → salė → pirtys.
- **1 ratas, kelias plane:** `m.keliai` ir `m.stoteles` (A* pro duris, aplink baseinus ir baldus, 3–23 ms, testas), rodyklės grindyse. **1 ratas, vidus iš arti:** šviesa iš po gultų, garas ir žvaigždės garinėje, hamamo nišos, akmens siena už krosnies.
- `tikrink()`: šlapios ir sausos zonos, dušai, WC, evakuacija, slidumas, vėdinimas, durys, talpa.
- 240 savų atsitiktinių derinių, `scripts/patikra.mjs pirtis 200` (208 atvejai) ir `tests/tipas-pirtis.test.js` – 0 klaidų.
- **1 ratas, salė:** salės stogas – klijuotos medienos sijos ir CLT, medinių lamelių lubos su šviesos linijomis, žiediniai šviestuvai, spalvotos plytelės iki 2,4 m, mozaikos juosta, vandens raibuliai ant vandens, sienų ir lubų.
- **1 ratas, konstrukcija:** tarpulangiai sulygiuoti per aukštus, prie angų ≥0,5 m, mūras sustiprintas kolonomis, plačios angos remiamos, padai pagal plotą. Su nauja STATYB versija (a3106198) 6 iš 8 šablonų be įspėjimų (kiti 2 – tikrintuvo klaida, STATYB 1); 60 atsitiktinių: 58 → 15 įspėjimų.
- **2 ratas:** STATYB derinys (376 lankytojai) – 0,6–0,8 s vietoj 1,8 s (čia 16–27 s nepasikartojo), testas ≤ 2 s; `hamamas`, `plaukimo-baseinas` be perkrovų, `termos` atramos sulygiuotos; Pirtis prie ežero: 4,5 × 3,5 m šiltas baseinas ir gultai; `irenk`: svetainė su virtuve gauna virtuvę, sofą ir stalą (88 iš 88 daugiabučio svetainių).
- Sąmata 2 120–3 570 €/m². Pirčių proporcijos ne ilgesnės kaip 1:3,6 (buvo iki 1:11); rodikliai Santraukoje.
- `src/vidus`: `irenk()` 27 paskirtims, ~55 modeliai, 13 testų; neužstoja durų ir praėjimo. 24 paskirčių kadrai peržiūrėti, biuras, sandėlis, techninė, svetainė sutankinti.
- Vakaras: vidaus paviršiai ir vanduo šviečia; dažytos lubos; hamamo mozaikos juosta; rūsys su šviesa ir įranga. Peržiūrėtas ir 390 px vaizdas.
**Žinoma:** piešimo kvietimai 141–292 (riba 300, daugiausia termos).
**Nepatikrinta**
- HN 39 ir HN 109 tik iš antrinių šaltinių; LT teisės aktų puslapiai grąžino 403. STR 2.03.01 matmenys, evakuacijos ribos, temperatūros pagal pirties rūšį – nerasta, programoje pažymėta „nepatikrinta“. Patikrinta tik: DGUV 207-006 slidumo klasės ir nuolydžiai, universalaus WC 1,8 × 2,5 m rekomendacija.
**Prašymai**
→ ATEITIS: `src/aplinka/vaizdas.js:41` ištisinė plokštė (viršus −0,04) eina po pastatu ir uždengia baseinų dugnus, o asfaltas (−0,70…−0,20) kerta rūsį (kol kas rūsyje dedu žemesnes lubas) – padaryti angą pagal `kontura` arba `sklypas.duobes`. Medžių, žmonių ir suolų nedėti į `sklypas.uzimta` (terasos kontūrai): dabar medžiai auga terasoje, žmogus stovi kubile.
→ STATYB: 1) **salės stogo sijai dviejų aukštų pastate skaičiuojama aukšto grindų apkrova** („perdanga virš 1 aukšto“, nes sijos viršus 5,5 m tarp 3,6 ir 7,2): `termos` 110 %, `viesbucio-spa` 140 %, nors virš sijos tik stogas; 2) **atviras vidinis kiemas įskaitomas kaip stogas** (atsitiktinis pirties derinys 133: tarpulangis 0,73 m gauna 1 022 kN, 453 %); 3) `sale/plienas` 99, 205: gretimos 200 mm plokštės tarpatramis imamas iš salės (L 7,5–9,4 m); 4) `FAS-PAG` nedėti, kai yra laikančių išorinių sienų. 5) dvišlaičio, arkinio ar šėdinio salės stogo plotas (jį neša `sija-sale`) priskiriamas gretimoms kolonoms, todėl `Amax` ir plokštės L per dideli: `atsitiktiniai(97)` L = 7,26 m, 123 %, mano matavimu iki artimiausios atramos ne daugiau kaip 4,0 m (dar 14, 16, 112, 182). Greičio derinys: šioje šakoje 0,6–0,8 s – prašau pamatuoti iš naujo.
→ **BRANDUOLYS (svarbu, 2 eilutės):** `src/vaizdas/planas.js` – `import { keliuSvg } from '../vidus/keliai.js';` ir prieš `if (etiketes) {` įrašyti `if (etiketes && matmenys) o.push(keliuSvg(m, a.id, u, d));` – plane atsiras spalvotas lankytojo kelias su stotelėmis (išbandyta kopijoje su 8 šablonais).
→ BRANDUOLYS: vidaus kamerą statyti prie patalpos durų (0,7 m į vidų), ten visada laisva; dabar kampe ji atsiduria spintelėje ar dušo kabinoje. Telefone (390 px) „Viduje“ rodyklės uždengia patalpos sąrašą; `src/vaizdas/sklypas.js` žolei ir trinkelėms taip pat `sklypas.duobes`; pjūvyje mažą pastatą priartinti (dabar pusė kadro – žemė).
→ BOKSTAI (daugiabutis `irenk` dar nekviečia, todėl svetainės be virtuvių), STATYB: vidui `import { irenk } from '../../vidus/irenk.js'`, būtina perduoti `durys: [{ pos, plotis }]`; be jų prie sienų nieko nestatoma.
