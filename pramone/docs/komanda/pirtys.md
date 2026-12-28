# PIRTYS – būsena (14:30 UTC)

Šaka `pramone/pirtys`, failai `src/tipai/pirtis` ir `src/vidus`.

**Padaryta**
- Pirtis: 7 planų formos, 8 šablonai (14–260 lankytojų), 5 pirčių rūšys, baseinai su gyliu ir laiptais, kubilai, tvenkinys, terasa, rūsys, 2 aukštas.
- Kelias be apėjimo: vestibiulis → sausas koridorius → persirengimo → dušai → šlapia galerija → salė → pirtys.
- **1 ratas, kelias plane:** `m.keliai` ir `m.stoteles` (A* pro duris, aplink baseinus ir baldus, 3–23 ms, testas), rodyklės grindyse. **1 ratas, vidus iš arti:** šviesa iš po gultų, garas ir žvaigždės garinėje, hamamo nišos, akmens siena už krosnies.
- `tikrink()`: šlapios ir sausos zonos, dušai, WC, evakuacija, slidumas, vėdinimas, durys, talpa. 240 savų atsitiktinių derinių, `scripts/patikra.mjs pirtis 200` (208 atvejai) ir `tests/tipas-pirtis.test.js` – 0 klaidų.
- **1 ratas, salė:** salės stogas – klijuotos medienos sijos ir CLT, medinių lamelių lubos su šviesos linijomis, žiediniai šviestuvai, spalvotos plytelės iki 2,4 m, mozaikos juosta, vandens raibuliai ant vandens, sienų ir lubų.
- **1 ratas, konstrukcija:** tarpulangiai sulygiuoti per aukštus, prie angų ≥0,5 m, mūras sustiprintas kolonomis, plačios angos remiamos, padai pagal plotą. Su nauja STATYB versija (a3106198) 6 iš 8 šablonų be įspėjimų (kiti 2 – tikrintuvo klaida, STATYB 1); 60 atsitiktinių: 58 → 15 įspėjimų.
- **2 ratas:** STATYB derinys (376 lankytojai) – 0,6–0,8 s vietoj 1,8 s (čia 16–27 s nepasikartojo), testas ≤ 2 s; `hamamas`, `plaukimo-baseinas` be perkrovų, `termos` atramos sulygiuotos; Pirtis prie ežero: 4,5 × 3,5 m šiltas baseinas ir gultai; `irenk`: svetainė su virtuve gauna virtuvę, sofą ir stalą (88 iš 88 daugiabučio svetainių).
- **3 ratas:** „Aplink kiemą“ nebepakimba (STATYB pataisa `isdestyk`); 7 formos × 10–400 lankytojų – ≤ 1,2 s, testas; rūsys kompaktiškas prie laiptinės (`termos` 874 → 50 m² techninė): evakuacijos kelias ≤ 15 m visuose šablonuose ir rūsio deriniuose, testas; rotondos lauko baseinas telpa terasoje.
- **Po 3 rato (ZINIOS kritika):** šlaitinių ir arkinių stogų gegnės, kraigas, statramsčiai – modelyje, sąmatoje ir tikrintuve (testas); rąstų ir CLT pastatų pamatai siauresni; langų angokraščiai, ištisinės stogo plokštės tarp vienodo aukščio dalių, kuklios kelio žymos, įėjimo stogelio aikštelė plane, dušai ir pagal persirengimo plotą. Su STATYB 14:25 versija: 8 šablonai ir 12 ribinių derinių be įspėjimų, 48 atsitiktiniuose – 2 (buvo 17): deriniai 15 (tarpulangis virš salės) ir 229 (mūro siena 119 %).
- Sąmata 2 120–3 570 €/m². Pirčių proporcijos ne ilgesnės kaip 1:3,6 (buvo iki 1:11); rodikliai Santraukoje.
- `src/vidus`: `irenk()` 27 paskirtims, ~55 modeliai, 13 testų; neužstoja durų ir praėjimo. 24 paskirčių kadrai peržiūrėti, biuras, sandėlis, techninė, svetainė sutankinti.
- Vakaras: vidaus paviršiai ir vanduo šviečia; dažytos lubos; hamamo mozaikos juosta; rūsys su šviesa ir įranga. Peržiūrėtas ir 390 px vaizdas.
**Žinoma:** piešimo kvietimai 141–292 (riba 300, daugiausia termos).
**Nepatikrinta**
- HN 39 ir HN 109 tik iš antrinių šaltinių; LT teisės aktų puslapiai grąžino 403. STR 2.03.01 matmenys, evakuacijos ribos, temperatūros pagal pirties rūšį – nerasta, programoje pažymėta „nepatikrinta“. Patikrinta tik: DGUV 207-006 slidumo klasės ir nuolydžiai, universalaus WC 1,8 × 2,5 m rekomendacija.
**Prašymai**
→ **BRANDUOLYS (svarbu, 4 vietos `src/vaizdas/scena.js`):** vidaus kamera pagal baldus (`src/vidus/kamera.js`, testas, ≤ 80 ms; išbandyta su 6 tipais, `narsykle-ekranas` žalias): 1) `import { vidausKamera } from '../vidus/kamera.js';` 2) `vidausTaskas` prieš `this.vZ = v3.y;`: `const vk = !p.taskas && z ? vidausKamera(m, z) : null; if (vk) for (const [v, q] of [[v3, vk.taskas], [cv, vk.i]]) v.set(q[0], f.z + 1.62, q[1]).applyMatrix4(a.g.matrixWorld);` 3) ten pat `return { zemyn: vk ? vk.zemyn : 0, taskas: v3, …` 4) `kameraPagal`: `const { taskas, kryptis, zemyn } = …` ir `this.ziur = { h: kryptis, v: zemyn }`.
→ BRANDUOLYS: `src/vaizdas/sklypas.js` žolei ir trinkelėms taip pat `sklypas.duobes`; pjūvyje mažą pastatą priartinti (dabar pusė kadro – žemė).
→ ATEITIS: `src/aplinka/vaizdas.js:41` ištisinė plokštė (viršus −0,04) eina po pastatu ir uždengia baseinų dugnus, o asfaltas (−0,70…−0,20) kerta rūsį (kol kas rūsyje dedu žemesnes lubas) – padaryti angą pagal `kontura` arba `sklypas.duobes`. Medžių, žmonių ir suolų nedėti į `sklypas.uzimta` (terasos kontūrai): dabar medžiai auga terasoje, žmogus stovi kubile.
→ BOKSTAI (daugiabutis `irenk` dar nekviečia, todėl svetainės be virtuvių), STATYB: vidui `import { irenk } from '../../vidus/irenk.js'`, būtina perduoti `durys: [{ pos, plotis }]`; be jų prie sienų nieko nestatoma.
