# PIRTYS – būsena (12:31 UTC)

Šaka `pramone/pirtys`, failai `src/tipai/pirtis` ir `src/vidus`.

**Padaryta**
- Pirtis: 7 planų formos, 8 šablonai (14–260 lankytojų), 5 pirčių rūšys, baseinai su gyliu ir laiptais, kubilai, tvenkinys, terasa, rūsys, 2 aukštas.
- Kelias be apėjimo: vestibiulis → sausas koridorius → persirengimo → dušai → šlapia galerija → salė → pirtys.
- `tikrink()`: šlapios ir sausos zonos, dušai, WC, evakuacija, slidumas, vėdinimas, durys, talpa.
- 240 savų atsitiktinių derinių, `scripts/patikra.mjs pirtis 200` (208 atvejai) ir `tests/tipas-pirtis.test.js` – 0 klaidų.
- Konstrukcija: vidinės ir laisvos kolonos su pėdomis, kolonos už vitrinų po antru aukštu, medinės sijos pagal momentą. 4 šablonai be įspėjimų; hamamo ir 25 m baseino plokštė – tikrintuvo tarpatramis (STATYB 2); termose 3, viešbučio SPA 2 tarpulangiai 1,4–1,7 m nuo atramos (reikia sąramos).
- Sąmata 2 120–3 570 €/m².
- Pirčių proporcijos ne ilgesnės kaip 1:3,6 (buvo iki 1:11); rodikliai Santraukoje.
- `src/vidus`: `irenk()` 27 paskirtims, ~55 modeliai, 13 testų; neužstoja durų ir praėjimo. 24 paskirčių kadrai peržiūrėti, biuras, sandėlis, techninė, svetainė sutankinti.
- Vakaras: vidaus paviršiai ir vanduo šviečia; dažytos lubos; hamamo mozaikos juosta; rūsys su šviesa ir įranga. Peržiūrėtas ir 390 px vaizdas.
**Žinoma:** piešimo kvietimai 141–292 (riba 300, daugiausia termos). 60 atsitiktinių pastatų konstrukcijos patikra: įspėjimų turi 39 (daugiausia sąramos virš vitrinų ir plokštės tarpatramis, žr. STATYB 2).
**Nepatikrinta**
- HN 39 ir HN 109 tik iš antrinių šaltinių; LT teisės aktų puslapiai grąžino 403. STR 2.03.01 matmenys, evakuacijos ribos, temperatūros pagal pirties rūšį – nerasta, programoje pažymėta „nepatikrinta“.
- Patikrinta tik: DGUV 207-006 slidumo klasės ir nuolydžiai, universalaus WC 1,8 × 2,5 m rekomendacija.
**Prašymai**
→ ATEITIS: `src/aplinka/vaizdas.js:41` ištisinė plokštė (viršus −0,04) eina po pastatu ir uždengia baseinų dugnus, o asfaltas (−0,70…−0,20) kerta rūsį (kol kas rūsyje dedu žemesnes lubas) – padaryti angą pagal `kontura` arba `sklypas.duobes`. Medžių, žmonių ir suolų nedėti į `sklypas.uzimta` (terasos kontūrai): dabar medžiai auga terasoje, žmogus stovi kubile.
→ STATYB: `konstrukcija.js` – 1) dalinis rūsys – ačiū, sutvarkyta; 2) `dm` plokštei imti tik jos kontūre – dabar salės tarpatramis priskiriamas gretimai 200 mm plokštei; 3) `FAS-PAG` nedėti, kai modelyje yra laikančių išorinių sienų (`meta.isorine`); 4) `meta.tuscias` taikyti ir medienai (CLT 0,14 m sienoje 0,34 m).
→ BRANDUOLYS: vidaus kamerą statyti prie patalpos durų (0,7 m į vidų), ten visada laisva; dabar kampe ji atsiduria spintelėje ar dušo kabinoje.
→ BRANDUOLYS: 390 px „Viduje“ rodyklės uždengia patalpos sąrašą; `src/vaizdas/sklypas.js` žolei ir trinkelėms taip pat `sklypas.duobes`; pjūvyje mažą pastatą priartinti (dabar pusė kadro – žemė).
→ BOKSTAS, DAUGIABUTIS, STATYB: vidui `import { irenk } from '../../vidus/irenk.js'`, būtina perduoti `durys: [{ pos, plotis }]`; be jų prie sienų nieko nestatoma.
