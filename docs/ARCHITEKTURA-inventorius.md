# Kodo inventorius architektūros migracijai (S5)

Data: 2026-12-14. Rengė agentas S5. Kodas nekeistas, tik aprašyta esama būsena.
Mašinai skaitoma santrauka: `docs/architektura-inventorius.json`.

**Būsena:** inventorius rašytas tuo metu, kai S1 (konstrukcija, T34), S2 (kainos, T33), S3 (plotai, T32) ir S4 (katalogas, T37) dirbo su tais pačiais failais. Eilučių numeriai atitinka darbo kopiją rašymo metu ir per kelias eilutes gali pasislinkti. Ką nurodyti agentai jau buvo pakeitę, pažymėta „(T32)“ ir pan. Kur kalbama apie „dublikatus“, tai lygiagretūs to paties dydžio skaičiavimai, kurie gali duoti skirtingus skaičius. Ne visada tai klaida: dalis jų sąmoninga, tik nedokumentuota.

**Konvencijos.** Modelyje dydžiai saugomi centimetrais (plano x į dešinę, y žemyn). 3D dirba metrais. Plotai skaičiuojami cm² ir dalijami iš 1e4, kad gautųsi m². Kainos yra € su PVM. Formatuotojas `N.fmtT` nuo T33 = `N.fmtMoney` (€), o tereriai (T) lieka tik žaidimo piniginei (`N.fmtTer`, `N.TER`). Kešai remiasi `p._rev`: jį didina `N.App.commit()` ir `changed()`.

---

## 1. Duomenų modelis – projekto JSON `p`

Šaltinis: `model.js:17 N.newProject`, migracija `model.js:407 N.normalize`.

| Laukas | Struktūra (svarbiausi polaukiai) | Kur kuriamas / keičiamas | Pastabos |
|---|---|---|---|
| `v, id, name, created, updated, template` | skalarai | `newProject` | `v: 1` niekur netikrinamas, migracijų pagal versiją nėra |
| `settings` | `extWall` 40, `intWall` 12, `userHeight` 180 (cm) | `newProject`, app skydeliai | **sienų storis – vienas skaičius visam namui**, nesusietas su sluoksniais (`N.Layers`) |
| `levels[]` | `{idx, height, slab}` cm; idx −2…2 (`N.LEVEL_RANGE`) | `newProject`, app | `N.levelZ` (model.js:40) – altitudė |
| `rooms[]` | `id, level, type, name, pts[[x,y]]` (sienų **ašimis**), `floor, wall, ceil` (N.MAT id), `tile{mat,h}`, `sideMat{kraštinė: mat}`, `skirt` (KAT id), `kitchen{shape,…}`, `height`, `z`, `ren` | plan2d, app, templates, generator | Patalpa yra pagrindinis geometrijos objektas: iš jos išvedamos sienos |
| `walls[]` | laisvos sienos `{id, level, a, b, t, kind ('fence','bearing'), ext, bearing}` | plan2d | Didžioji dalis sienų **išvedama** iš patalpų (`N.levelGeom`) ir JSON nesaugoma |
| `openings[]` | `id, level, kind ('window'/door), x, y, w, h, sill, style, frame, type, handle, color, hinge, flip, kat` | plan2d, app | Siena priskiriama dinamiškai – artimiausia (model.js ~285–303) |
| `items[]` | `id, level, cat (N.ITEMS), x, y, rot, w, d, h, z, color, size, top, tmat, len, km/kg/kr (virtuvė), rail (laiptai), kat` | plan2d, autofurnish, kitchen, catalog-ui | Kaina per `N.ITEMS[cat].price` + `N.itemMult` grandinę |
| `roof` | `type, pitch, overhang, cover, exposed, edges[], windows[], rafterStep, parapet, fall` | roofui, siteui | Geometriją išveda `N.RoofGeo.model` (roofgeo.js:476) |
| `roofs[]` | atskiri stogai (priestatai, garažas) | roofui | `normalize` jų neinicializuoja |
| `exterior` | `facade, upper, accent, plinth, frame, foundation (PAM-*), structure (SIE-01..04), partition (SIE-05/06), slabType (PER-*), insWall/insRoof/insFloor/insType, wallFac[]` | app „Išorė“, styles | Kainų ID naudojami kaip konstrukcijų tipo raktai |
| `site` | `w, d, x, y, fence, ground, poly, z, north, street, lks, reg{…}, neighbors, consent, walkout, slope, points, geo, trenchShared, talus, frost, cadastre, ntrSrc` | siteui, siteplan, survey, ntr, reglamentas | Turi dvi formas: stačiakampis (`w×d`) ir daugiakampis (`poly`) |
| `utilities` | `water, sewer, solar (kW), heat (INZ-*), recup, emit ('ufh'/'rad'/'air'), te` | app „Inžinerija“ | Numatytosios reikšmės pakartotos `estimate.js:79` ir `engineering.js:30` |
| `eng` | `{v, sig, edited, mods, elec[], plumb[], vent[], heat[], circuits[], sum, notes}` | `N.Eng.generate` (engineering.js:2217) | Galioja, kai `sig === Eng.sig(p)`, kitaip naudojamas laikinas planas (`forEstimate` 2267) |
| `renov` | renovacijos būsenos | renovacija.js | Įjungus `N.estimate` apgaubiamas |
| `sim, rfi` | žaidimo simuliacija, RFI pastabos | simui, rfi | Į undo istoriją neįeina (`strip`, model.js:404) |
| `selections, orders, client, gen, sections, revisions, prov` | GRK-11/12, Pro, generatorius, brėžiniai, stilių kilmė | grk, pro, generator, drawings, style-packs | `normalize` jų nežino |

**`N.normalize` (model.js:407)** sujungia tik `settings`, `roof`, `exterior`, `site` su numatytosiomis reikšmėmis, užtikrina masyvus `rooms/walls/openings/items` ir bent vieną aukštą, padidina `_rev`. Versijų migracijų nėra. Senų laukų taisymai išbarstyti po modulius: `tplfix.js` (šablonų baldai), `roofgeo` `legacy` vėliava, `kitchen` ir `kat-import` (`it.kat`), `usermodels`. Kviečiama 20 vietų (app.js:110,178,1321,1417,1466…, storage.js:53,58,79, changes.js:23, generator.js:723, pro.js:351,472, rfi.js:368, templates.js:1413, tplfix.js:51, permit-zip.js:103).

**Išvestinė geometrija (kešuojama pagal `_rev`):**
- `N.levelGeom(p, li)` (model.js:155) grąžina `{walls[{a,b,t,ext,rooms,kind}], openings[{o,wall,along,L}], loops, raw}`. Tai vienintelis sienų šaltinis visiems moduliams.
- `N.RoofGeo.model(p)` (roofgeo.js:476): stogų paviršiai, linijos, `q` kiekiai. Šiuo modeliu remiasi 3D (`parts3d/c-roof.js`), brėžiniai ir sąmata.
- `N.Attic.info(p)` (attic.js:87): pastogės pjūvis, `extAreas`, `roomSurf`.
- `N.Terrain.info(p)` (terrain.js:~140): reljefas, zonos, pamatų profilis.
- `N.Eng.view/forEstimate(p)`: inžineriniai tinklai.

---

## 2. Duomenų šaltiniai

| Šaltinis | Kas jame | Kaip patenka į programą | Sinchronizacija / rizika |
|---|---|---|---|
| `app/js/prices-sheet.js` | `window.SHEET_PRICES` – 285 kainų katalogo eilutės `{id,cat,name,u,m,d,h,status}` | generuoja `node tools/prices-gen.js`; `prices.js:302` `N.mergeSheetPrices` perrašo `N.PRICES` | `status === 'Užpildyta'` virsta `checked` |
| `app/js/prices.js:7` | `N.PRICES` atsarginės kainos `E(m,d,h,u,name)`, `src:'est'`; `Object.assign` papildymai ELE-40..70, INZ-60..86 (233) | rankiniai | Inžinerijos kainos „įvertinimas – patikrinti“ |
| `app/js/kat-data.js` | `window.KAT_DATA` – 462 baldų ir medžiagų eilutės (KAT-…) | `tools/kat-gen.js`; `kat-import.js:33 setPrice` sukuria `N.PRICES['KAT-…']` (`src:'kat'`), papildo `N.ITEMS` ir `N.MAT` | `checked` = `status==='Patikrinta'`, bet `PriceUnc` `kat` eilučių nelaiko patikrintomis (D10) |
| `kitchen.js:44 mod()` | `N.PRICES['KM-…']` – virtuvės modulių sudėtinės kainos iš KAT-VIR eilučių | vykdymo metu | Sukuria ir paslėptus `N.ITEMS['km-…']` |
| `renovacija.js:176` | `DEM-01..06` kainos | vykdymo metu, jei dar nėra | Taip pat `N.STAGES.unshift(demo,new)` |
| `usermodels.js:279` | `N.PRICES['USR-…']` (`src:'own'`) | vartotojo modeliai | |
| `pro.js:41 apply()` | savi įkainiai **perrašo `N.PRICES` vietoje** (`src:'own'`), seni saugomi `BASE` | Pro režimas | Globali mutacija be `_rev` didinimo (D-K3) |
| `data/schedule/lt-vienbutis.json` → `schedule-data.js` | `N.SCHEDULE_DATA`: etapai, trukmės, priemonės, sezono taisyklės | `node tools/schedule-data.js` | testas `tests/simuliacija.js` tikrina sutapimą |
| `data/rules/sequence`, `data/selections`, `data/orders` → `grk-data.js` | `N.SEQUENCE_RULES`, `N.SELECTIONS_DATA`, `N.ORDERS_DATA` (grupės, **pakuotės**, pristatymas) | tas pats įrankis | Pakuotės dubliuoja `quantities.js` (D7) |
| `data/rules/structure/lt-konstrukcijos.json` → `struct-data.js` | `N.STRUCT_RULES` (sąramos, perdangų tarpatramiai) | **rankinė kopija** („atnaujinti abu failus“) | testas `tests/konstrukcijos.js` |
| `data/rules/prices/lt-kainu-neapibreztumas.json` → `price-unc.js:10` | `N.PRICE_UNC` juostos | **rankinė kopija** JS faile | testo nerasta |
| `data/styles/*.json` → `style-data.js` | `N.STYLE_DATA`, `N.STYLE_THUMBS` (8 stiliai) | `node tools/styles-gen.js` | |
| `styles.js:7` | `N.STYLES` – **antra, senesnė** stilių sistema (N.MAT id) | rankiniai | Lygiagreti `StylePacks` (D11) |
| `tplfix-data.js` | `N.TPLFIX_DATA` šablonų pataisos | `tests/sablonu-baldai.js --write` | |
| `catalog.js` (skliaustuose – eilutės) | `N.ROOM_TYPES` (8), `N.MAT` (41), `N.WIN_FRAMES/STYLES` (226/236), `N.DOOR_TYPES` (267), `N.HANDLES` (299), `N.ITEMS` (309), `N.ROOF_TYPES` (425), `N.FENCES` (436) | rankiniai | `catalog-plus.js` perrašo `FRAME_COLORS`, `ITEM_GROUPS` |
| `estimate.js:6–73` | `N.STRUCTURES, PARTITIONS, FOUNDATIONS, SLABS, INSUL_TYPES (λ), INSUL_WALL/ROOF/FLOOR, HEATING (eff), FUELS (kaina, fp), PV_SIZES, STAGES (crew), GROUP_NAMES` | rankiniai | Konstrukcijų ir šildymo katalogas laikomas sąmatos faile |
| `norms.js` | `NORM_RULES` (26), `ROOM_CLASS` (15), `U_WALL/U_WIN/U_DOOR/U_FLOOR/FLOOR_F` (936–949), `STR_A` (959, STR 2.01.02 klasės, klimatas, saulė), `PSI_FOUND`, `SOLAR`, `HDD`, `coverSTR` (777) | rankiniai | |
| `engineering.js` | `SOCK` (507), `DED`, `CABLE`, `LUX` (596), `VENT_NORM` (1473), `VENT_DUCT`, `HEAT_DESIGN` (1938), `TRENCH` (3029), `CLIMATE` (4486 → `STR_A.climate`) | rankiniai | |
| `stairs.js:17,20` | `N.STAIR_RULE`, `N.STAIR_RAIL`, `STAIR_SHAPE_MULT`, `MAT_ROW` (spalva → kainos ID) | rankiniai | Dubliuoja `NORM_RULES.stair*` (D12) |
| `quantities.js:8` | `R` – medžiagų sąnaudos sąmatos vienetui ir pakuotės | rankiniai | |
| `details.js:28` | `N.Layers` – sienos, grindų, perdangos ir stogo sluoksniai (storiai) | rankiniai | Nesusieta su `settings.extWall`, `U_WALL`, `quantities.R` (D13) |
| `style-packs.js:44` | `REF` etaloninės patalpos, `PAINT_L` 0,2, `FLOOR_RES` 1,08, `TILE_RES` 1,1 | rankiniai | |
| `terrain.js` | `FROST_SRC`, `SLOPE_PRESETS`, `ROOF_WIN` (stogo langų kainos) | rankiniai | |

---

## 3. (a) Kiekiai: medžiagos, skaičiai, ilgiai, tūriai

### 3.1 Pagrindinis kelias: `N.estimate(p)` (estimate.js:75)

Įvestis: `p`. Išvestis: `{lines[], total, totalM, totalD, hours, stages[], gross, net, heated, garage, estShare}`.
Eilutė: `{stage, sub, id (kainos ID), name, qty, unit, m, d, t, h, src, level, mult, b:{f, el[]}}`. Lauke `b` yra GRK-13 pagrindimas, kurį naudoja `qbasis.js`.
Vienintelė eilutės formulė yra `add()` (80): `m = PRICES[id].m·mult·qty + add·qty`, `d = PRICES[id].d·mult·qty`, `h = PRICES[id].h·qty·hmult`.

| Sritis (eil.) | Kiekis | Formulė / šaltinis | Vnt., apvalinimas | Kietos konstantos |
|---|---|---|---|---|
| Vidinės pagalbinės (100–113) | `grossArea(i)` | Σ`absArea(levelPolys)` – **sienų ašimis** | m² | – |
| | `extLen/intLen/bearIntLen` | Σ ilgis iš `levelGeom.walls` (ašimis) | m | `N.BEARING_T`=15 |
| | `openArea(i, ext)` | Σ o.w·o.h | m² | – |
| Paruošiamieji (116) | PAR-04 nuimamas gruntas | foot0·1,6 | m², `Math.round` | **1,6** |
| Pamatai (125–147) | PAM-01 juostiniai | per0 + bearIntLen | m, 0,1 | – |
| | PAM-02 ŠPP | foot0 (ašimis) | m², 0,1 | – |
| | PAM-03 poliai | ⌈(per0+bearInt)/2,2⌉ | vnt | **2,2 m** |
| | SIL-05/06 grindų šiltinimo priedas | plotas × (floor−floor0)/5 per `mult` | m² | 5 cm sluoksnis |
| | Rūsys PAM-04..07, SIE-06 | plotas·(h+slab+40), perimetras·h | m³/m² | **+40 cm** |
| Sienos ir perdangos (149–172) | Išorinės sienos (SIE-01..04) | extLen·(h+slab arba 25) − angos; pastogėje – `Attic.extAreas().wall` | m², 0,1 | viršutinis aukštas +**25 cm** |
| | Pertvaros SIE-05/06 | intLen·h − vidaus angos | m² | – |
| | Sąramos SIE-07 | Σ(o.w+50) | m | **+50 cm** |
| | Perdangos PER-* | grossArea(i>0) | m² | – |
| Laiptai (174) | laiptai, LAI-04 turėklai | `N.stairPrice`, `N.stairRail` | vnt, m | numatyta 4 m |
| Stogas (183–294) | Stogo plotas, plotas plane | `RoofGeo.quantities().main` (`MQ`); be jo – senas `coverRects`+nuolydis+mansardos formulė (214–235) | m² | mansarda **72°/18°/1,7 m**, `STK_REM`=**0,75** (konstrukcijos eilutei paliekama 75 % kainos) |
| | STK-01..04 gegnės, lotos, kontrlotos, plėvelė | `RoofGeo.structure()` (roofgeo.js:677) | m³, m, m², 2/0/0/1 sk. | `RAFTER_TABLE`, plėvelė ×**1,10** |
| | STD-16..22 kraigai, slėniai, apskardos, įlajos | `MQ` linijos | m | slenksčiai 0,3–0,5 m |
| | STD-09 latakai | `MQ.eave`, kitaip per·0,6 / per·0,3 | m | **0,6 / 0,3** |
| | STD-08 / STO-07 terasa ant stogo | plan·0,85, perimetras | m², m | **0,85** |
| | Atviros žemesnių aukštų dalys | `coverRects(freePolys(i), levelPolys(i+1))`; turėklai pp·0,6 | m² | **0,6** |
| Reljefas (296–308) | PAM-04 iškasa, PAR-06 užpylimas | `Terrain.earthworks` (terrain.js:317) | m³ | slenkstis 0,5 |
| | PAM-08 atraminės sienelės | `Terrain.wallSummary` (308) | m² | +30 cm pagrindas |
| | PAM-01 gilinimas | `Terrain.foundation` (389), mult=extraAvg/**130** | m | **130 cm** tipinis pamatas |
| Stogo langai (309–319) | vnt pagal `ROOF_WIN` | `N.roofWindows`, `getRoofPlanes` (iš 3D!) | vnt | – |
| Langai ir durys (320–345) | langas: KAT vnt arba m² (2 sk.), LAN-06 m², LAN-07/08 palangės = o.w | `N.katWindow` | m², m, vnt | – |
| Fasadas (346–395) | fasado plotas | extLen·h − angos (+ frontonai `MQ.gable` arba sena formulė); pastogėje `Attic.extAreas(p,99999).facade` | m², 0,1 | – |
| | atskirai dažytos sienos | `N.wallFacade`, ilgis·h − angos | m² | – |
| | šiltinimo pokytis | storio skirtumas/5 per `mult` (gali būti neigiamas) | m² | bazė 20 cm |
| | FAS-06 cokolis | per0·0,5 | m² | **0,5 m** |
| Vidaus apdaila (397–455) | grindys GRI-01/02, danga | `N.roomNetArea` | m², 0,1 | – |
| | grindjuostės | perimetras ašimis | m | – |
| | sienos | per·h − angos arba `Attic.roomSurf().wall` | m² | – |
| | plytelės (šlapios) | min(sienos, per·plytelių h) | m² | – |
| | VON-06 hidroizoliacija | plotas + per·0,3 | m² | **0,3 m** |
| | SAP-01 tinkavimas | sienos·0,5 | m² | **0,5** („prielaida“) |
| | lubos | plotas arba plotas·(AS.ceil/AS.floor) | m² | – |
| Baldai, elektra (456–520) | baldai: 1 / perM / perM2 | `N.itemDims`, `N.itemMult`, `N.itemName` | vnt/m/m² | – |
| | stalviršis | dm.w (+dm.d L formai) | m | – |
| | rozetės, jungikliai, šviestuvai (**tik be Eng**) | 2 rozetės ir 1 jungiklis kiekvienai patalpai + `c.sockets` | vnt | **2/1/1** |
| | inžinerija | `N.Eng.quantities(p)` (497) arba ELE-01/INZ-01 = totalGross | – | – |
| | šildymo šaltinis, rekuperatorius, šulinys, PV | iš `p.utilities` | vnt, kW | – |
| Aplinka (521–536) | lauko dangos | `absArea(r.pts)` (ašimis, be apkarpymo sklypu) | m² | – |
| | tvora | 2·(site.w+site.d) − 4 (**stačiakampis**) | m | **−4 m vartams** |
| | APL-05 veja | site.w·site.d − foot0 − kietosios dangos | m², sveiki | – |
| Sumos (537–558) | `total/totalM/totalD/hours` | Σ eilučių | € | – |
| | `stages[].days` | ⌈h/(crew·8)⌉ | d. d. | `N.STAGES[].crew`, 8 h |
| | `net` | `Norms.areas().naud`, kitaip Σ`roomNetArea` be garažo | m² | – |
| | `gross` (T32) | `Norms.areas().gross` | m² | – |
| | `estShare` | dalis, kurios `src !== 'sheet'` | – | – |

### 3.2 Kiti kiekių keliai

| Funkcija (failas:eil.) | Ką skaičiuoja | Įvestis → išvestis | Kur rodoma | Santykis su `N.estimate` |
|---|---|---|---|---|
| `N.BOM(p, est)` quantities.js:110 | medžiagų žiniaraštis (betonas m³, armatūra kg, blokeliai vnt, pakuotės) | `est.lines` × `R[id]` (8–97) → `[{group,name,unit,qty,pack,from}]` | CSV (`estimateCSV` 149), XLSX, trades | **Antrinis.** `mult` taiko tik `SCALED` ID (99). **STK-\* eilutės į BOM nepatenka**, o STO-01..05 sąnaudos (gegnės 0,032 m³/m², grebėstai 3,2 m/m², difuzinė plėvelė ×1,15) yra **kitas** medienos ir plėvelės kiekis nei STK-01..04 (D5). Apvalinimas: vnt ⌈⌉, ≥100 ⌈⌉, kitaip ⌈0,1⌉ |
| `N.Eng.quantities(p)` engineering.js:2271 | kabeliai pagal skersmenį (m), automatai, RCD, taškai, PEX/PP vamzdžiai (m), ortakiai, difuzoriai, kolektoriai, radiatoriai, tranšėjos (m³, m), šulinių vnt | `Eng.forEstimate(p)` → `{lines, lights, sockets, switches, circuits, emit, data, trenches}` | sąmatos `mep` etapas, trades, Eng skydelis | Įterpiamas į `estimate` (497). Pats **iš naujo** perskaičiuoja vartotojo ELE-02/03/04 baldus (2279–2287) |
| `Eng.trenches / trenchCalc` engineering.js:3056/3066 | tranšėjų tūris, smėlis, užpylimas, vamzdžių ilgiai | `p.site`, `p.utilities`, eng planas | sąmata (PAM-04, PAR-06, INZ-80..84) | **PAM-04 ir PAR-06** naudojami ir reljefui (estimate 300–302): tas pats kainos ID, dvi eilutės |
| `heatLoss` engineering.js:1957 | patalpų sienų, langų, stogo ir grindų plotai, šilumos nuostoliai W | Eng kontekstas + `Norms.energy` U | Eng ataskaita, `sizeUFH`, `sizeSource` → INZ-85/86 | Savas apvalkalo plotų skaičiavimas (D4) |
| `RoofGeo.quantities / structure` roofgeo.js:652/677 | stogo plotai, linijos, gegnių sk., ilgiai, m³, lotos, čerpės, lakštai | `model(p)` | sąmata, brėžiniai, 3D | Vienas šaltinis, bet sąmatoje liko **senoji atsarginė formulė** (D6) |
| `Attic.extAreas / roomSurf` attic.js:215/232 | pastogės sienų ir fasado plotai (išoriniu paviršiumi), lubų ir grindų plotai | `Attic.info` | estimate, energija (`kAtt`), heatLoss | Pastogėje plotas matuojamas **išoriniu paviršiumi**, kituose aukštuose – **ašimi** (D3) |
| `Terrain.earthworks/wallSummary/foundation` terrain.js:317/308/389 | m³, m, m² | reljefas | estimate, siteui | – |
| `REN.quantities` renovacija.js:130 | griaunamų sienų tūris, masė (t), angos | `levelGeom` + `DENS` | renovacijos sąmata (`N.estimate` apgaubimas, 188) | Savas sienų ploto skaičiavimas (L·H − angos) |
| `Kitchen.summary` kitchen.js:982 | virtuvės modulių kaina ir stalviršio ilgis | `p.items` su `kg` | virtuvės skydelis | Tos pačios kainos kaip sąmatoje, bet **atskira suma** (be kėdžių) |
| `OpenSched.unitPrice` opening-sched.js:29 | lango ar durų vieneto kaina | `PRICES` | langų žiniaraštis (brėžiniai, trades) | **Pakartota** estimate 320–345 logika (D9) |
| `REN.quantities`, `Terrain`, `Eng` | – | – | – | – |
| `N.stairGeom / stairRail` stairs.js:83/266 | pakopų sk., h, b, turėklų ilgis | item, p | estimate, normos, 3D | – |
| `Orders.orders` grk.js:242 | užsakymų kiekiai, apvalinti iki pakuotės, apvalinimo € | `est.lines` + `ORDERS_DATA.packs` | GRK-12 užsakymai, PDF, CSV | Pakuotės **skiriasi** nuo `quantities.R` (D7) |

---

## 4. (b) Plotai

### 4.1 Apibrėžimai (kas yra kas)

| Dydis | Funkcija | Formulė | Vnt. | Pastabos |
|---|---|---|---|---|
| Patalpos plotas ašimis | `N.roomArea(r)` model.js:329 | `absArea(r.pts)/1e4` | m² | Neišskaičiuoja sienų |
| Grynasis (senas) | `N.roomNetAreaRaw` model.js:306 | ašinis − Σ(kraštinė·t/2) − laiptų anga | m² | Kampai atimami du kartus; naudojamas kaip atsarginis |
| **Grynasis** (SSOT) | `Norms.netArea` norms.js:203 (+`netPoly` 174) | kontūras, pastumtas per t/2 į vidų, − laiptų anga | m² | `N.roomNetArea` (model.js:328) jį deleguoja |
| Skaičiuojamasis (be <1,6 m) | `Norms.roomArea` (N.Norms objekte, 2541+) | `areas().levels[].rooms[].area` = net − `lowPart` | m² | Plano užrašas, PDF patalpų žiniaraštis |
| Žemesnė nei 1,6 m dalis | `lowPart` norms.js:259 | lubų tinklelis 20 cm, marching squares | m² | `R.atticMinH` 160 |
| Naudingasis | `Norms.areas().naud` norms.js:331 | Σ(gyv+pag) skaičiuojamųjų | m² | `ROOM_CLASS` (15) |
| Bendrasis | `areas().bend` | naud + neg (garažas) | m² | Rodomas „bendrasis plotas“ |
| Statybinis / išorinis kontūras | `levelGross` norms.js:59 → `areas().gross`, `levels[].gross` | ašinis + perimetras·extWall/2 ± 4·d² | m² | T32: tai vienas šaltinis `est.gross` |
| Užstatymo plotas | `areas().footprint` = `levelGross(0)` | | m² | `siteReg.foot`, užstatymo tankis |
| Terasos ir balkonai | `areas().terrace/balcony/roofTerrace` | ašiniai + stogo terasa ×0,85 | m² | 0,85 pakartota iš estimate |
| Sklypas | `N.siteArea` terrain.js:86 | `absArea(sitePolygon)` | m² | |
| Želdynai | `siteReg().green` norms.js:~887 | sklypas − footprint − kietosios dangos (apkarpytos sklypu) | m² | |
| Šildomas plotas (energijai) | `energy().Ah` norms.js:~1065 | Σ`netArea` be garažo (**su** <1,6 m dalimi) | m² | Skiriasi nuo `naud` |
| Sienų plotas (sąmata) | estimate 149–172 | ašinis ilgis × (h+slab) − angos | m² | |
| Sienų plotas (energija) | energy ~1095 | ašinis ilgis × h × `kAtt` | m² | |
| Sienų plotas (heatLoss) | engineering.js:1957+ | pagal patalpų kraštines | m² | |
| Stogo plotas | `RoofGeo` `q.area`, `q.plan` | modelis | m² | Energijoje stogo plotas = šildomų patalpų plotas plane (`polyA`) |
| Fasado plotas | estimate 346–395 | sienų plotas + frontonai − savos sienos | m² | |

### 4.2 Vartotojai (kur koks plotas rodomas)

| Vieta | Naudoja | Pastaba |
|---|---|---|
| Plano užrašas `plan2d.js:294` | `Norms.roomArea` | be <1,6 m |
| PDF patalpų žiniaraštis `export.js:492, 511`; `pdf-client.js:275` | `Norms.roomArea` | |
| App patalpų sąrašas `app.js:712`, patalpos skydelis `app.js:771` | `N.roomNetArea` | **su** <1,6 m dalimi, todėl mansardoje skaičius kitoks nei plane (D2) |
| Brėžinių patalpų lentelė `drawings.js:1793`, užrašas `drawings.js:2575`, `drawings-ui.js:150` | `N.roomNetArea` | kaip aukščiau |
| IFC `Qto_SpaceBaseQuantities.NetFloorArea` `ifc.js:178` | `N.roomNetArea` | |
| pdf-client grindų dangos `pdf-client.js:142` | `N.roomNetArea` | |
| Aukštų mygtukai `app.js:335`, aukšto skydelis `app.js:703` | `Norms.levelArea().naud` | |
| Aukšto statybinis plotas `app.js:705` (T32) | `Norms.levelArea().gross` | |
| PDF aukšto antraštė `export.js:468` | `levelArea().naud`; `pdf-client.js:258` – `levelArea().bend` | Du PDF, du skirtingi dydžiai |
| Sąmatos KPI `app.js:937` | `e.net`, `Norms.areas().bend`, užuominoje `e.gross` | |
| CSV / XLSX „Statybinis plotas“ `quantities.js:155`, `xlsx.js:114` | `est.gross` (T32 → `areas().gross`) | |
| GRI-01 grindų eilutė | `N.roomNetArea` (su <1,6 m) | Sąmoninga, paaiškinta `b` lauke; tikrina `QBasis.crossCheck` (qbasis.js:213) |
| `templateStats` templates.js:1416, generatorius generator.js:500/579 | `Norms.areas().naud` | |
| Versijų sąrašas `storage.js:125` | `N.estimate(p).net` | Kiekvienam išsaugojimui skaičiuojama visa sąmata |
| Misijos tikslai `mission.js:18` | Σ`|G.area(pts)|` (**ašimis**) | Kitas „plotas“ (D2) |
| Video ir nuotraukos užrašas `parts3d/g-video.js:82` | `Norms.areas().naud` | |
| Autofurnish `autofurnish.js:180/1062` | `roomNetArea` / `roomArea` (rikiavimui) | Vidinis |
| pdf-pp parkavimas `pdf-pp.js:47`, dangos `pdf-pp.js:68, 401, 820`; `sklypo-lapas.js:42` | `absArea(r.pts)` | Lauko zonos (ašimis, be apkarpymo) |

---

## 5. (c) Kainos ir sumos

| Suma | Funkcija (eil.) | Formulė | Kur rodoma | Pastabos |
|---|---|---|---|---|
| **Sąmatos suma** (SSOT) | `N.estimate().total` estimate.js:538 | Σ`l.t` | app „Namo kaina“ (`app.js:931 panelCost`, kešas `App.est` 925), PDF, CSV, XLSX, trades, permit-zip, changes | Renovacijos režime apgaubiama (renovacija.js:188) |
| Kaina užsakovui | `N.Pro.client(total)` pro.js:53 | total·(1+antkainis/100) | `pro.costBlock`, `export.js:290, 355, 407–409, 719`, `pdf-client.js:201`, CSV, XLSX | `export.js:726` **laikinai perrašo `N.fmtT`**, kad kitų modulių PDF lapai rodytų kainas su antkainiu (D-K4) |
| Kainos intervalas ir rezervas | `PriceUnc.summary(est)` price-unc.js:50 | Σ t·(1±juosta pagal būseną) | sąmatos viršus, PDF lapas, XLSX | Būsena `status()` (43): `src==='sheet' && checked` → checked; **`kat` ir `own` (išskyrus own) → `est`** |
| Kliento PDF intervalas | `pdf-client.js:201–202` | total ±**10 %**, apvalinta iki 1000 | kliento PDF | Lygiagretus `PriceUnc` (D10) |
| Preliminari dalis | `estShare` estimate.js:555 | dalis su `src !== 'sheet'` | app pastaba, PDF | Kitas kriterijus nei `PriceUnc` (D10) |
| Simuliacijos kaina | `Schedule.prepare` schedule.js:223, kainos 295–330; `run` 385; `monteCarlo` 541 | `est.stages[].lines` paskirstomos `SCHEDULE_DATA` etapams (`estLines`, `share`); `notInEst` etapams share%·total; priemonės (`eur`, `pctTotal`, `pctMaterials`…) | „Statybos“ skiltis, `cost50/cost90` | Kita **viso namo suma** (D8) |
| Mokėjimai pagal mėnesius | `Schedule.cash` schedule.js:98 | Σ etapų `cost` per mėnesį | simui | |
| Žaidimo piniginė | `N.TER` estimate.js:575, `storage.js:157` | balansas tereriais | simui | |
| Stiliaus Δ | `N.styleDelta` styles.js:219; `StylePacks.delta` style-packs.js:237 (+`deltaCached` 321); `catalog-ui.js:17` kešas | klonas + `applyStyle` → `estimate(q).total − estimate(p).total` | stilių kortelės | Kiekvienas Δ = visa sąmata; klonas gauna netikrą `_rev` (+100000 / +200000 + atsitiktinis) |
| Etaloninių patalpų kainos | `StylePacks.roomPrices` style-packs.js:52 | `REF` plotai × KAT kainos + darbai iš `PRICES[*].d` | stilių paketų lentelė | **Atskira kainodara** (D11) |
| Virtuvės suma | `Kitchen.summary` kitchen.js:982 | Σ`unitPrice(c.price, itemMult).t·q` | virtuvės skydelis | Ta pati formulė kaip `add()`, atskira suma |
| Virtuvės modulio kaina | `mod()` kitchen.js:44 | Σ KAT-VIR + įvertinimai; d = lab | `N.PRICES['KM-…']` | |
| Langų žiniaraštis | `OpenSched.unitPrice` opening-sched.js:29 | kopija iš estimate | brėžiniai, trades | D9 |
| Reljefo sienelių kaina | `siteui.js:601 priceOf` | (m+d)·q | Reljefo skydelis | Be `mult`; formulė pakartota |
| Eng simbolio kaina | `symPrice` engineering.js:4565 | `unitPrice(priceOf(q))` | Eng paletė | |
| Katalogo kortelės | `N.catalogEntries` catalog-variants.js:80; `catalog-ui.js:13 itemPrice` | `unitPrice(price, mult).t·q`; **KAT variantams – `v.price` (tik medžiaga, be darbo)** | katalogas | Kitas pagrindas nei sąmatoje (D14) |
| Užsakymų sumos | `Orders.orders` grk.js:242 | Σ`l.m` (tik medžiagos) + pakuočių apvalinimas | GRK-12 | |
| Generatoriaus biudžetas | `N.genHouse` generator.js:97 (101–107); plotų ir biudžeto ciklas 575–592 | iteruojama `estimate().total` iki biudžeto | Vedlys | Iki 4–6 pilnų sąmatų vienam variantui |
| Šablonų kainos | `app.js:1330, 1407` | `estimate(t._p).total` | Pradžios ekranas | |
| Projektų palyginimas | `App.projStats` app.js:1473; `Pro.compare` pro.js:352 | estimate + energija + prognozė | palyginimo lentelė, Pro variantai | |
| Sąmatos Δ | `N.estimateDiff` changes.js:30 | dvi sąmatos, raktas stage+id+name+level | pakeitimų žurnalas | |
| Normų siūlymai | `Norms.improve` norms.js:1311, `foundations` 1358, `heatings` 1382 | variantų klonai → Δ `estimate().total` / etapo kaina | Energijos ir pamatų palyginimas | |
| Video kainos užrašas | `parts3d/g-video.js:85` | `estimate().total` | Video | |

**Kainos vienetui grandinė:** `N.PRICES[id]` ← `prices.js` → `mergeSheetPrices` (prices-sheet) → `kat-import setPrice` (KAT-*) → `kitchen mod` (KM-*) → `renovacija` (DEM-*) → `usermodels` (USR-*) → `Pro.apply` (savi įkainiai, perrašo vietoje).
**Baldo daugiklis `N.itemMult`** apibrėžtas 3 kartus ir sudaro grandinę pagal įkėlimo tvarką: `catalog-plus.js:409` (dydis) → `kat-import.js:274` (KAT varianto kaina / bazė) → `kitchen.js:99` (stalviršio ilgis). `N.itemName` – analogiškai.

---

## 6. (d) Normos ir patikros

| Patikra | Funkcija (eil.) | Įvestis | Išvestis / vartotojai | Konstantos |
|---|---|---|---|---|
| Visa normų patikra | `Norms.check` norms.js:491 | p | radiniai `{severity, code, title, text, fix, level, els}` → normų skydelis, PDF lapas (2412), ataskaitos CSV/HTML (1504/1510), PP paketas | `NORM_RULES` (26) |
| Greita patalpų patikra | `roomChecks` norms.js:376, `liveIssues` 1977, `planOverlay` 2026 | p, li | plano ženklai | minArea, minWidth, lightErr/Warn, aukščiai |
| Laiptai | `Norms.check` 568–594 + `N.stairGeom` stairs.js:83 | | | **dvi taisyklių lentelės:** `NORM_RULES.stairRise 20 / stairGoing 25 / stairStep [60,65] / stairRailH 90` ir `STAIR_RULE {hMax 18,5, min 60, max 65, bMin 25}` + `STAIR_RAIL.hMin 90` (D12) |
| Energija A++ | `Norms.energy` norms.js:1055, `classify` 1041, `insulAuto` 1012, `uWallOf` 1002 | p | `{cls, ep, Ah, uWall, uRoof, …}` → normų skydelis, KPI, PDF, `Eng.heatLoss`, `Eng.monthly` (4503), `opening-sched` (U) | `STR_A` (959), `U_*` (936–949), `HDD 4000`, `SEASON_H`, `SOLAR` (sezoninis) **ir** `STR_A.sol` (mėnesinis) – du saulės modeliai (D15) |
| Lango U | norms.js:1116, opening-sched.js:50, engineering.js:2005 | o | U | ta pati formulė 3 vietose (D16) |
| Numatytas šiltinimas | `N.insulOf` estimate.js:27 → `Norms.insulAuto` | p | storiai | `INSUL_*` – sąmatos faile |
| Šilumos nuostoliai (EN 12831) | `heatLoss` engineering.js:1957, `sizeUFH` 2064, `sizeSource` 2091 | Eng kontekstas, `Norms.energy` | W, kW → INZ-85/86 | `HEAT_DESIGN` (te −23, ti, KH, hpSizes) |
| Apšvieta | `Eng.lux` engineering.js:647 | `Norms.netArea` | `Norms.check` (689) | `Eng.LUX.req` |
| Vėdinimas | `ventReq` engineering.js:1490 | | | `VENT_NORM` |
| Inžinerijos patikros | `Eng.checks` engineering.js:4408, `Eng.clashes` 4005 | | Eng skydelis, `Struct` | |
| Konstrukcijos (GRK-14) | `N.Struct.check` structcheck.js:31 (`run` 38) | p, `STRUCT_RULES`, `Eng.clashes` | įspėjimai `Norms.check` (733) | `struct-data.js` |
| Baldų patikra | `N.FurnCheck.run/compute` furncheck.js:80/89 | p, li | susidūrimai, praėjimai → plano sluoksnis, `Norms` (2097), `autofurnish.furnCheckFix` | `PASS 75`, `REACH 60`, `CELL 10`; autofurnish ~90 cm, kitchen sala 120 cm (D17) |
| Virtuvė | `Kitchen.checks` kitchen.js:711 | p, r | darbo trikampis, praėjimai | kitchen konstantos 24–26 |
| Sklypo reglamentas | `Norms.siteReg` norms.js:828, `regChecks` 905; `reglamentas.js` (tik įvedimas) | p.site.reg | rodikliai (užstatymas, intensyvumas, aukščiai, atstumai, želdynai) → sklypo lapas (`sklypo-lapas.js`), PP, normos | `coverSTR` (777), `INTENS_STR 0,4`, `siteDist 300`, `siteDistK 0,5` |
| Pastato aukštis | `buildingHeight` norms.js:741 | | | `heightTip 850` |
| Patikros taisyklių sąrašas | `checklist` 1493, `CHECKS` / `RULE_LIST` | | PDF | |

---

## 7. Kietai įrašytos konstantos (atrinktos, turinčios įtakos skaičiams)

| Konstanta | Vieta | Reikšmė | Dubliuojasi |
|---|---|---|---|
| Sienų storiai | `newProject.settings` model.js:24 | ext 40, int 12 cm | `N.Layers` sluoksnių sumos, renovacija `insOf` (extWall−27) |
| Laikanti siena | model.js:148 | t ≥ 15 cm | – |
| Aukšto numatytasis | model.js:25 ir `lvl()` estimate.js:98, norms.js:50, engineering.js:26, structcheck.js:21, details.js:24 | 280/30 cm | **pakartota 5 vietose**, engineering heatLoss turi 270 |
| Grunto nuėmimas | estimate.js:121 | ×1,6 | – |
| Poliai | estimate.js:~131 | kas 2,2 m | – |
| Sąramos atrama | estimate.js:~170 | +50 cm | `STRUCT_RULES.lintel.minBearing` (kitas dydis – patikrai) |
| Tinkavimo dalis | estimate.js:437 | 0,5 | – |
| Cokolis | estimate.js:394 | 0,5 m | – |
| Stogo terasa | estimate.js, norms.js:~357 | 0,85 | 2 vietos |
| Stogo konstrukcijos likutis | estimate.js:~192 | 0,75 | – |
| Vartai tvoroje | estimate.js:~531 | −4 m | – |
| Rozetės / jungikliai be Eng | estimate.js:491–494 | 2/1/1 patalpai | `Eng SOCK` (507) – kita lentelė |
| Dažų sąnaudos | kat-import.js:20 (2 sl. / 10 m²/l = 0,2 l/m²), style-packs.js:45 (0,2), quantities.js SAP-02 (0,25), FAS-11 (0,3) | | 3–4 reikšmės |
| Atsargos | quantities.js R (1,05–1,18), style-packs `FLOOR_RES 1,08`, `TILE_RES 1,1`, roof membrana ×1,10 (RoofGeo) vs ×1,15 (BOM) | | – |
| Kuro kainos, fp | estimate.js:52 `N.FUELS` ir `STR_A.fp` norms.js | el 2,3, dujos 1,1, granulės 0,2 | 2 vietos |
| Klimatas | `HDD 4000` norms.js:954, `STR_A.climate`, `Eng.CLIMATE` (nuoroda), `HEAT_DESIGN.te −23` | | |
| Kainų juostos | price-unc.js:10, pdf-client.js:202 (±10 %) | | |
| Antkainis | pro.js:12 `DEF.markup 15` | | |
| Pakuotės | quantities.js R, grk-data.js `ORDERS_DATA.packs` | GRI-05 2,1 vs 1,9; GRI-04 2,2 vs 2,0 | D7 |

---

## 8. Priklausomybių grafas (N.* moduliai)

Automatinė analizė (`N.X` apibrėžimai ir nuorodos, be i18n), rašymo metu:

**Daugiausiai naudojami (kiek failų nuo jų priklauso):** model 54, catalog 47, estimate 44, plan2d 31, app 30, norms 27, export 22 (dėl `fmtT`, `_pdfLib`), terrain 20, prices 16, drawings 14, attic 12, engineering 11, roofgeo 10, kat-import 9, pro 8, stairs 8.
**Daugiausiai priklausantys:** app 43, view3d 20, export 19, estimate 15, grk 15, catalog-ui 13, norms 13, pdf-client 13.

### 8.1 Skaičiavimo branduolio grafas

```
model (G, levelGeom, roomNetArea*, coverRects, normalize)
  ├─► catalog (ROOM_TYPES, MAT, ITEMS, …) ◄─ catalog-plus ◄─ kat-import ◄─ kitchen   [itemMult/itemName grandinė]
  ├─► attic ◄──► roofgeo                       (attic.info naudoja RoofGeo.model; roofgeo naudoja Attic)
  ├─► terrain (siteArea, earthworks, ROOF_WIN; getRoofPlanes ← 3D setRoofPlanes)
  └─► norms (netArea, areas, energy, check, siteReg)
        ▲  model.roomNetArea → Norms.netArea        (CIKLAS model ↔ norms)
        ├─ naudoja estimate (INSUL_*, HEATING, FUELS, insulOf; improve/foundations/heatings → N.estimate)
        ├─ naudoja engineering (Eng.lux, Eng.view, monthlyHTML), structcheck, furncheck, stairs, attic, roofgeo, terrain
        ▼
estimate (N.estimate)
  ├─ naudoja norms (areas, roomArea, insulAuto), prices, attic, stairs, roofgeo, terrain, kat-import (katWindow, katSkirting),
  │  styles (wallFacade), engineering (Eng.quantities), itemMult/itemName grandinę
  └─ apgaubtas renovacija (N.estimate = wrapper)
engineering (Eng)
  ├─ naudoja norms (energy, U, STR_ENERGY), estimate (HEATING, insulOf), prices, roofgeo, attic, terrain, plan2d, App
  └─► estimate (Eng.quantities)                  (CIKLAS estimate ↔ engineering ↔ norms)
quantities (BOM) ← estimate
schedule ← estimate, SCHEDULE_DATA, SEQUENCE_RULES;   simui ← schedule, estimate, grk
price-unc ← estimate, PRICES;  pro ← estimate, PRICES (mutuoja);  qbasis ← estimate, norms, roofgeo
export / pdf-client / pdf-pp / xlsx / trades / permit-zip / changes ← estimate + norms + simui + price-unc + pro + drawings
styles, style-packs, catalog-ui, generator, app (wizard) → N.estimate kaip „juoda dėžė“ Δ kainai
view3d (parts3d) ← model, catalog, roofgeo, attic, terrain, styles, stairs, Eng; rašo terrain.setRoofPlanes (stogo langų tilpimas)
```

### 8.2 Ciklai ir paslėpti sąryšiai

| # | Sąryšis | Kodėl rizikinga |
|---|---|---|
| K1 | `model.roomNetArea` → `N.Norms.netArea` → `netPoly` → `N.roomNetAreaRaw` (model) | Duomenų modelio sluoksnis priklauso nuo normų modulio. Be `norms.js` grąžinamas kitas skaičius |
| K2 | `estimate` ↔ `norms` ↔ `engineering` | `estimate` kviečia `Norms.areas`, `insulAuto` ir `Eng.quantities`; `Eng.heatLoss` kviečia `Norms.energy`; `Norms.improve` kviečia `N.estimate` su klonais. Inicializavimo tvarka ir kešai pagal `_rev` palaiko tai, kad veiktų |
| K3 | `Pro.apply` mutuoja `N.PRICES` | Globali būsena. `App.est` kešas raktuojamas pagal `_rev`, todėl `pro.dialog` turi rankiniu būdu daryti `app.p._rev++`. Variantų palyginimas priklauso nuo Pro būsenos |
| K4 | `export.js:726` laikinai keičia `N.fmtT` (antkainis) | Visi formatuotojai yra globalūs. Jei PDF generavimo metu suveiktų asinchroninis atvaizdavimas, ekrane trumpam atsirastų kainos su antkainiu |
| K5 | `renovacija.js:187` apgaubia `N.estimate`, `mission.js:355` apgaubia `N.exportPDF` | Kas nuorodą į funkciją pasiima anksčiau, apeis apgaubimą. Iškviečiama tik per `N.estimate(...)`, todėl kol kas veikia |
| K6 | `N.itemMult/itemName` 3 apibrėžimai (catalog-plus → kat-import → kitchen) | Rezultatas priklauso nuo `<script>` tvarkos `index.html:116–199` |
| K7 | ~95 UI apgaubimai `wrap(N.App|Plan2D.prototype, …)` 11 failų (siteui 17, siteplan 16, seclines 15, roofui 11, ntr 10, kitchen 8, renovacija 6, planrec-ui 5, reglamentas 3, sunhours 3, extnav 2); dažniausi `panelClick` 11, `render` 9, `panelInput` 9 | Bet kuris App/Plan2D refaktoringas turi išlaikyti visus metodų vardus ir parašus |
| K8 | `terrain.setRoofPlanes` pildo 3D (`parts3d`), o skaito `estimate` (stogo langai) | Sąmatos rezultatas priklauso nuo to, ar 3D jau atvaizdavo (`fit.fits`) |
| K9 | Δ kainos per `N.clone` + netikrą `_rev` (styles, style-packs, norms variantai) | Kešai (`levelGeom`, `Norms.cached`, `RoofGeo`, `Terrain`) raktuojami per objektą (WeakMap) ir `_rev`. Netikras `_rev` apsaugo nuo susidūrimų tik tikimybiškai |
| K10 | `normalize` nežino `roofs`, `utilities`, `eng`, `renov`, `selections` | Numatytosios reikšmės išbarstytos po modulius (`utilities` default 2 vietose) |
| K11 | Duomenys `*.json` ir JS kopijos | `struct-data.js` ir `price-unc.js` palaikomi rankiniu būdu |
| K12 | Konstrukcijų ir šildymo katalogai (`N.STRUCTURES`, `HEATING`, `INSUL_*`, `FUELS`) gyvena `estimate.js` | Normos, inžinerija, detalės, PDF ir pro priklauso nuo sąmatos modulio dėl duomenų, ne dėl skaičiavimo |

---

## 9. Dublikatai ir lygiagretūs skaičiavimai

| ID | Dydis | Vietos | Skirtumas | Rimtumas |
|---|---|---|---|---|
| D1 | **„Bendrasis“ ir „statybinis“ plotas** | (a) `levelGross` norms.js:59 (išorinis kontūras); (b) `grossArea/totalGross` estimate.js:100 (ašimis, naudojamas ELE-01/INZ-01 per m² ir sąlygoms); (c) `areas().bend` = net + garažas; (d) `foot0` estimate (ašimis: PAR-04, PAM-02, APL-05) ir `areas().footprint` (išorinis) | T32 suvienodino `est.gross`, bet `foot0` ir `totalGross` sąmatos kiekiuose liko ašiniai. Žodis „bendrasis“ UI reiškia (c), CSV – (a) | Aukštas |
| D2 | **Patalpos plotas** | `Norms.roomArea` (plano užrašas, PDF) ir `N.roomNetArea` (app sąrašas, patalpos skydelis, brėžinių lentelė, IFC, GRI-01); `mission.js:18` ašimis; `roomNetAreaRaw` atsarginis | Mansardoje skirtumas – dalis žemiau 1,6 m | Vidutinis |
| D3 | **Išorinių sienų / fasado plotas** | estimate (ašinis ilgis × h+slab), energy (ašis × h × kAtt), heatLoss (pagal patalpas), `Attic.extAreas` (išorinis paviršius), `REN.quantities` (L·H) | Pastogėje matuojama paviršiumi, kitur – ašimi; aukštis su perdanga arba be jos | Vidutinis |
| D4 | **Apvalkalo plotai šilumai** | `Norms.energy` (metinis, STR) ir `Eng.heatLoss` (projektinis, EN 12831) | Skirtingi tikslai, bet du plotų skaičiavimai; U imamos iš vieno šaltinio (`Norms.U`) | Žemas–vidutinis |
| D5 | **Stogo mediena ir plėvelė** – ✅ SUVIENODINTA (S5, žr. 11 sk.) | STK-01..04 (`RoofGeo.structure`, m³ ir m) ir BOM `R['STO-0x']` (0,03–0,04 m³/m², grebėstai 3,2 m/m², plėvelė ×1,15) | Sąmata ir medžiagų sąrašas rodo skirtingą medienos kiekį; BOM STK eilučių neįtraukia | Aukštas (žiniaraštis) |
| D6 | **Stogo plotas** | `RoofGeo.quantities` ir sena `coverRects` + mansardos formulė (estimate 214–235, 351–358 frontonai) | Sena formulė naudojama tik `legacy` stogams (barn, butterfly, mansarda) | Vidutinis |
| D7 | **Pakuotės** – ✅ SUVIENODINTA (S5) | `quantities.js R` (pvz. GRI-05 2,1 m², GRI-04 2,2) ir `ORDERS_DATA.packs` (GRI-05 1,9, GRI-04 2,0) | CSV ir užsakymai rodo skirtingą pakuočių skaičių | Vidutinis |
| D8 | **Viso namo kaina ir trukmė** | `est.total` + `est.stages[].days` (h/(crew·8)) ir `Schedule` (`cost50/90`, P50/P90 mėn.) | Trukmė `export.js:283` (`days/21`) – atsarginė; app `projStats` turi abi | Vidutinis |
| D9 | **Langų ir durų kaina** – ✅ SUVIENODINTA (S5) | estimate 320–345 ir `OpenSched.unitPrice` opening-sched.js:29 | Kopija: pakeitus vieną, žiniaraštis išsiskirs su sąmata | Vidutinis |
| D10 | **Kainų patikimumas** | `PriceUnc.status` (checked tik `sheet`), `estShare` (`src!=='sheet'`), `pdf-client` ±10 %, `kat` eilutės su `checked` | Trys kriterijai „preliminarioms kainoms“ | Vidutinis |
| D11 | **Stiliai** | `N.STYLES` + `styleDelta` (styles.js) ir `N.StylePacks` (`delta`, `roomPrices` su `REF`) | Dvi stilių sistemos ir dvi kainodaros | Vidutinis |
| D12 | **Laiptų taisyklės** | `NORM_RULES.stair*` ir `STAIR_RULE` / `STAIR_RAIL` | Normos tikrina h ≤ 20, geometrija taiko 18,5 | Žemas |
| D13 | **Konstrukcijos sluoksniai** | `settings.extWall` (40), `N.Layers` (details.js:28), `U_WALL` (norms.js:936), `quantities.R['SIE-0x']` (blokelių sąnaudos 25 cm), `REN.insOf` | Keturios nesusietos to paties sienos reprezentacijos | **Aukštas** (medžiagų sistemai) |
| D14 | **Katalogo kortelės kaina** | `catalogEntries` (KAT variantams `v.price` – tik medžiaga) ir `itemPrice` / sąmata (m+d)·mult | Kortelėje ir sąmatoje skirtinga kaina | Vidutinis (S4 T37 zona) |
| D15 | **Saulė ir klimatas** | `SOLAR` (sezoninis) ir `STR_A.sol` (mėnesinis) norms.js; `HDD 4000` ir `STR_A.climate`; `HEAT_DESIGN.te` | Du modeliai viename faile | Žemas |
| D16 | **Lango U** – ✅ SUVIENODINTA (S5) | norms.js:1116, opening-sched.js:50, engineering.js:2005 | Tikslios kopijos | Žemas |
| D17 | **Praėjimų pločiai** | furncheck `PASS 75`, autofurnish ~90, kitchen 120 (sala), norms durys 80/85 | Skirtingos ergonomikos taisyklės be bendros lentelės | Žemas |
| D18 | **Rozetės, jungikliai, šviestuvai** | estimate atsarginis variantas (2/1/1) ir `Eng.quantities` (vartotojo baldai + simboliai) ir `Eng.SOCK` | Kai Eng planas sugeneruotas, kaina šokteli | Žemas (Eng beveik visada yra) |
| D19 | **Sklypo plotas ir tvora** | estimate (`site.w·d`, `2(w+d)−4`) ir `N.siteArea` / `sitePolygon` (norms, siteplan) | Daugiakampiam sklypui veja ir tvora skaičiuojami blogai | Vidutinis |
| D20 | **Žemės darbai PAM-04 / PAR-06** | reljefas (estimate 300–302) ir tranšėjos (`Eng.quantities`) | Du skirtingi kiekiai su tuo pačiu ID; `estimateDiff` raktas name+id atskiria | Žemas |
| D21 | **Grindinio šildymo vamzdis su ŠPP** – ✅ PATVIRTINTA IR PATAISYTA (S5) | PAM-02 kaina ir BOM („su grindinio šildymo vamzdžiais“, 6,7 m/m²) ir GRI-02 kiekvienai patalpai (be pamatų tipo patikros, estimate.js:408) | Galimas dvigubas skaičiavimas pirmame aukšte – tikslinti | Patikrinti |
| D22 | **Šildomas plotas** | `est.heated` (roomNetArea), `energy.Ah` (netArea), `naud` (be <1,6 m) | Trys „šildomo / naudingojo“ variantai | Žemas |
| D23 | **Utilities numatytosios** | estimate.js:79 ir engineering.js:30 (`emit` tik Eng) | | Žemas |
| D24 | **Formatuotojai** | `fmtT`, `fmtE`, `fmtMoney` (estimate.js:576–580), vietiniai `eur()` siteui.js:600, trades.js:17, kitchen.js:18, changes.js:252 | T33 suvienodino pagrindinius | Žemas |

---

## 10. „Vieno tiesos šaltinio“ kandidatai ir migracijos rizikos

### 10.1 SSOT kandidatai (esami)

| Sritis | Kandidatas | Būsena | Ką reikia sujungti |
|---|---|---|---|
| Sienos ir angos | `N.levelGeom` (model.js:155) | Jau naudoja visi | Išsaugoti kaip „vieno namo modelio“ branduolį; atskirti nuo `settings.extWall` |
| Patalpų plotai | `N.Norms.netArea`, `areas`, `roomArea`, `levelArea` | Faktinis SSOT | Perkelti iš `norms.js` į modelio arba plotų modulį (nutraukti K1); `roomNetArea` vartotojus perjungti į aiškų dydį (D2) |
| Statybinis plotas / užstatymas | `levelGross` → `areas().gross/footprint` | T32 | `foot0` ir `totalGross` sąmatoje (D1), `mission.js` |
| Stogas | `N.RoofGeo.model/quantities/structure` | Faktinis SSOT | Pašalinti legacy formulę estimate (D6); BOM medienai naudoti STK (D5) |
| Kiekiai ir kainos | `N.estimate().lines` su `b` pagrindimu | Faktinis SSOT kainai | Atskirti „kiekių“ sluoksnį (QTO) nuo „kainų“ sluoksnio; `OpenSched`, `Kitchen.summary`, `siteui.priceOf` turėtų imti eilutes, ne kartoti formules (D9) |
| Kainos vienetui | `N.PRICES` + `N.unitPrice` | Mutuojamas (Pro, KAT, kitchen, renovacija, usermodels) | Nekintamas kainų registras + „perrašymų sluoksnis“ (Pro) su versija; vienas `status` (D10) |
| Medžiagų sąnaudos | `quantities.R` | Atskiras | Medžiagų sistemai: konstrukcijos sluoksniai (`N.Layers`) → sąnaudos → pakuotės (vienas šaltinis su `ORDERS_DATA.packs`) |
| Konstrukcijos | `N.Layers` (details.js) | Tik brėžiniams | Iš jo išvesti `extWall`, U, BOM, renovacijos tankius (D13) |
| Energija | `N.Norms.energy` + `N.Norms.U` | SSOT U reikšmėms | Lango U formulę iškelti į vieną funkciją (D16) |
| Trukmė | `N.buildForecast` / `N.Schedule` | T41 | Atsisakyti `est.stages[].days` rodiniuose |
| Aplinka | `N.Terrain`, `N.sitePolygon/siteArea`, `N.Sun`, `Norms.siteReg`, `Eng.trenches`, klimatas `STR_A.climate` | Išbarstyta | Aplinkos modulis: sklypas (daugiakampis), reljefas, klimatas, saulė, reglamentas, inžineriniai tinklai |
| Normų konstantos | `NORM_RULES`, `STAIR_RULE`, `FurnCheck.PASS`, `Eng.LUX/VENT_NORM/HEAT_DESIGN`, `STRUCT_RULES` | Išbarstyta | Taisyklių variklis: viena lentelė su šaltiniais (`src`), versija, testais |
| Parametriniai gaminiai | `kitchen.mod()` (KM-*), `stairPrice` (forma × medžiaga), KAT variantai (`kat-import variant()`), `N.itemSize` (dydžiai), `applyVariant` (catalog-variants.js:112) | 4 atskiri mechanizmai | Variantų ir taisyklių variklis: gaminys = parametrai → geometrija + kaina + patikros |

### 10.2 Siūloma etapinė tvarka (rizikų požiūriu)

1. **Atskirti duomenų katalogus nuo skaičiavimo.** `STRUCTURES/HEATING/INSUL/FUELS` perkelti iš `estimate.js` į duomenų modulį (K12), `struct-data` ir `price-unc` generuoti iš JSON (K11). Rizika žema.
2. **Plotų modulis.** `netArea/lowPart/levelGross/areas` iškelti iš `norms.js`, `model.roomNetArea` paversti aliasu (K1); sutvarkyti vartotojus (D1, D2, D19). Rizika vidutinė: testai `QBasis.crossCheck`, plotų lentelė.
3. **QTO sluoksnis.** `N.estimate` padalyti į `quantities(p) → [{id, qty, unit, b}]` ir `price(lines)`. `OpenSched`, `Kitchen.summary`, `siteui`, `catalog` imtų iš jo (D9, D14). `Eng.quantities` ir `REN` tampa QTO teikėjais. Rizika vidutinė: renovacijos apgaubimas (K5) turi tapti teikėju.
4. **Kainų registras.** Nekintamas `PRICES` + perrašymai (Pro) + viena būsena (D10, K3, K4). Formatuotojas su aiškiu kontekstu (kaina su antkainiu ar be).
5. **Medžiagų sistema.** `N.Layers` → storiai, U, sąnaudos, pakuotės (D5, D7, D13); `N.MAT` ir KAT medžiagos – vienas registras su PBR (`parts3d/a-pbr.js` pagal `tex`).
6. **Variantų ir taisyklių variklis.** Sujungti `itemMult` grandinę (K6), `kitchen mod`, `stairPrice`, KAT variantus; normų konstantas sudėti į taisyklių lentelę (D12, D17).
7. **Aplinkos modulis.** Sklypas (daugiakampis kaip pagrindinis), reljefas, klimatas (D15), saulė, reglamentas, tranšėjos; nutraukti 3D → sąmatos sąryšį (K8).
8. **UI apgaubimai (K7)** – paskutiniai: App/Plan2D metodų vardai yra viešas 11 failų API.

### 10.3 Testų inkaras migracijai

Esami testai, kurie fiksuoja skaičius: `QBasis.crossCheck` (plotai plane = PDF = GRI-01), `tests/simuliacija.js` (schedule JSON = JS), `tests/konstrukcijos.js` (struct JSON = JS). Prieš 2–5 etapus verta užfiksuoti kiekvieno šablono `N.estimate().lines` (id, qty, t) ir `Norms.areas()` momentines kopijas (snapshot) ir lyginti su tolerancija.

---

## 11. Suvienodinta (S5, 2026-12-14, po inventoriaus)

Regresijos testas: `tests/s5-vienas-saltinis.js` (listen(0), įtrauktas į check.sh). Žemiau – kas pakeista ir kur dabar vienas šaltinis.

| # | Kas buvo | Kas dabar (vienas šaltinis) | Testas |
|---|---|---|---|
| D9 | Langų ir durų kainos logika – kopija `estimate.js` ir `opening-sched.js` (`prc`, `unitPrice`) | `N.Core.openingLines(o)` ir `N.Core.openingCost(o)` – **core/openings.js** (V2 `N.Core`, kaina per `N.Core.PriceBook`; `N.openingLines/openingCost` – apvalkalai): sąmata kuria eilutes iš `N.openingLines`, angų žiniaraštis (`N.OpenSched`) kainą ima iš `N.openingCost` | žiniaraščio suma = sąmatos vienos angos eilučių suma, 3 šablonai (seimos-100 12 018,84 €, keturslaitis-140 14 522,44 €, kubas-160 26 616,04 €), kiekvienos angos skirtumas 0 € |
| D16 | Lango Uw formulė 3 kopijos (norms.js energija, engineering.js šilumos nuostoliai, opening-sched.js) | `N.Core.winU(o)` ir rėmų lentelė `N.Core.U_WIN` – **core/openings.js**; norms.js (`U_WIN`, `U_WIN_OF`, `N.Norms.U.win/winOf` – apvalkalai), `Eng` šilumos nuostoliai ir žiniaraštis kviečia ją | žiniaraščio Uw = `winOf`; energijos Σ A·U = Σ A·`winOf` tiksliai; EN 12831 Σ A·U – su santraukos apvalinimo paklaida |
| D7 | Pakuotės dviejose lentelėse: `quantities.js R` (4-as elementas) ir `ORDERS_DATA.packs` (pagal sąmatos kodą, be atsargos), skirtingi dydžiai (GRI-05 2,1 / 1,9; GRI-04 2,2 / 2,0; SAP-01 30 kg / „3 m²“) | Viena lentelė `data/orders/lt-uzsakymai.json` → `packs`, raktas – **medžiagos pavadinimas** iš sąnaudų lentelės, dydis medžiagos vienetais (41 medžiaga). Viena funkcija `N.Packs` (quantities.js): `of`, `line`, `count`, `label`. `N.BOM` ir `N.Orders` (grk.js) skaičiuoja `ceil(kiekis × sąnaudos × daugiklis ÷ pakuotė)`; užsakymuose pakuotės skaičiuojamos vienam užsakymui ir medžiagai (ne kiekvienai patalpos eilutei atskirai) | žiniaraščio CSV pakuotės = užsakymų CSV pakuotės 8–12 medžiagų kiekviename šablone |
| D5 | Stogo mediena ir plėvelė: STK-01..04 (stogo modelis) sąmatoje, bet žiniaraštis jas ignoravo ir skaičiavo STO normomis 1 m² | `quantities.js R` turi STK-01..04 (1:1 su sąmatos kiekiu). Sąmatos stogo eilutė gauna `tag: 'stk'`, kai konstrukcija išskaidyta, ir tada žiniaraštis iš STO normų neįtraukia gegnių, grebėstų, kontragrebėstų ir difuzinės plėvelės (`STK_COVERED`). STO normos 1 m² lieka **tik senesniems (legacy) stogams** be stogo modelio konstrukcijos (pvz. mansarda) | žiniaraščio mediena = Σ STK-01 m³ (seimos-100 3,58; keturslaitis-140 5,28; barn-90 2,63), plėvelė = STK-04, lotos = STK-02, kontrlotos = STK-03; mansarda-130 – STO normos, STK nėra |
| D21 | ŠPP (PAM-02) kaina ir žiniaraštis jau su grindinio šildymo vamzdžiais (6,7 m/m²), o GRI-02 pridėtas ir pirmo aukšto patalpoms – **dvigubas skaičiavimas patvirtintas** (seimos-100: +120,8 m² GRI-02 ≈ +2 235 € ir +809 m vamzdžio) | `estimate.js`: kai pamatai PAM-02 ir nėra rūsio, pirmo aukšto patalpoms GRI-02 nebeskaičiuojamas; viršutiniams aukštams lieka | seimos-100 ir dviaukstis-180: PAM-02 → pirmo aukšto GRI-02 = 0, viršutinių nepakito, vamzdis = 6,7 × (ŠPP + viršutinių GRI-02) |

**Liko atvira / savininkui:**
- **GRI-01 su ŠPP (galimas antras dubliavimas).** `N.Layers.floor` (details.js) ŠPP atveju grindų danga klojama tiesiai ant g/b plokštės, be atskiro šiltinimo ir išlyginamojo sluoksnio, o sąmata pirmam aukštui vis tiek prideda GRI-01 „Šiltinimas + išlyginamasis betono sluoksnis“ (39 €/m²). Nekeista – reikia sprendimo (ar ant ŠPP numatomas išlyginamasis sluoksnis).
- **PAM-02 su rūsiu.** Sąmata prideda PAM-02 ir tada, kai yra rūsys (kartu su PAM-04..07). Nekeista.
- **Mūrlotas.** Kai stogo konstrukcija išskaidyta, mūrloto medienos žiniaraštyje nebėra (jo kaina lieka 75 % stogo konstrukcijos eilutėje). Kiekiui reikėtų `RoofGeo.structure` papildyti mūrloto ilgiu.
- **Pakuočių dydžiai.** Liko užsakymų lentelės reikšmės (GRI-04 2,0 m², GRI-05 1,9 m²). Gipsinis tinkas: 30 kg maišas ir 13 kg/m² sąnaudos (anksčiau užsakymuose buvo „3 m² maišui“). Visi dydžiai pažymėti „prielaida – tikslinama“ (`source`).
- **Užsakymų pakuočių apimtis.** Užsakymuose pakuotės dabar skaičiuojamos ir eilutėms, kurių pagrindinis gaminys (pirma sąnaudų lentelės medžiaga) pakuojamas: blokeliai, čerpės, EPS, dažai, plytelės ir kt. Apvalinimo € = pakuočių perteklius × eilutės medžiagų vieneto kaina; sistemoms (pvz. fasado FAS-01) tai apytikslis dydis.
- **Kur toliau.** `core/openings.js` laikosi S2 `core/takeoff-items.js` šablono (`N.Core.itemLines` → `N.Core.openingLines`). E4 etape jis gali tapti `core/takeoff/openings.js`.

### 11.1 Papildomai suvienodinta (S5, testuotojo radiniai „vienas kiekis plane ir sąmatoje“)

Testas: `tests/s5-poliai-laikancios.js` (įtrauktas į `tests/check.sh`).

| Radinys | Buvo | Dabar | Testas |
|---|---|---|---|
| Vidinės laikančios sienos įkainotos kaip GK pertvaros | T34 (S1) jau skyrė laikančias sienas (SIE-06), bet visada vienu kodu | estimate.js: laikančios vidinės sienos grupuojamos pagal sienos rinkinį (`N.Core.walls`, `w.asm`). Laikantis rinkinys – jo kodas (ASM-INT-SIL175 → SIE-06; išorinis rinkinys vidinei sienai → SIE-01…04). Nelaikantis rinkinys, kai siena laikanti (≥ 15 cm ar pažymėta), – ASM-INT-SIL175. Kiekis = Σ ilgis × aukštis − angos tose sienose | pažymėta siena: SIE-06 +11,8 m² = 11,76 m², GK −11,7 m²; ASM-EXT-SIE03: SIE-03 = ilgis × aukštis − angos; atšaukus – pradinė sąmata |
| Poliai: sąmata 19, planas 16 | Trys formulės: sąmata ⌈(perimetras + laikančios vidinės) ÷ 2,2⌉; pamatų planas kas ≤ 2,5 m kiekvienai sienai; 3D kas ~2,2 m tik po išorinėmis sienomis | `N.Core.piles(p)` (**core/foundation.js**): laikančių sienų galuose ir kas ≤ 2,2 m, sutampantys (< 60 cm) sujungiami. Naudoja sąmata (PAM-03 = `list.length`), pamatų planas (`drawings.js`, `info.piles`) ir 3D (`parts3d/b-build.js`, poliai ir po laikančiomis vidinėmis sienomis) | seimos-100 / keturslaitis-140 / dviaukstis-180 su PAM-03: sąmata = planas = 3D = 24 / 28 / 28 |

### 11.2 V2-E4: konstrukcinių dalių kiekių ištrauka (S5)

- **`app/js/core/takeoff.js` – `N.Core.takeoff(p)`.** Grąžina eilutes `{stage, code, qty, unit, basis, el, name, mult, hmult, add, level, sub, tag, opts}`. Dalys `found`, `shell`, `roof`, `terrain`, `facade`, kiekvieną galima kviesti atskirai (`N.Core.takeoff.found(p, X)` ir t. t.), `X = N.Core.takeoff.ctx(p)`. Kodas perkeltas iš estimate.js nepakeistas, todėl auksiniuose vaizduose šių etapų eilučių skirtumų nėra.
- **estimate.js.** Tos vietos pakeistos kvietimu `TK.<dalis>(p, TX).forEach(addT)`, kur `addT` = `add(stage, code, qty, opts)` (kaina – `N.Core.PriceBook`). Eilučių tvarka nepakito. Failas sutrumpėjo nuo ~590 iki ~350 eil.
- **Liko estimate.js.** Paruošiamieji darbai (PAR), laiptai, stogo langai, angos (`core/openings.js`), vidaus apdaila, baldai (`core/takeoff-items.js`, S2), inžinerija, aplinka (`core/site.js`, S4) ir priedai (S2).
- **Su rūsiu polių nėra.** `N.Core.piles(p).basement = true`, sąrašas tuščias: polių nėra nei sąmatoje, nei pamatų plane, nei 3D.
- **core/facade.js.** Kai MC zonos atsiras, `facade` dalis turi imti kiekius iš `N.Core.facade` (integracijos vieta pažymėta).
- **Testas** `tests/v2-takeoff.js`, 29 šablonai: Σ įkainotų takeoff eilučių = atitinkamos sąmatos eilutės, sąmatos suma = takeoff + kitos eilutės. Konstrukcinių etapų eilutės ateina tik iš takeoff, pagrindimai (GRK-13) sutampa.
- **E4 tęsinys (S5).** `N.Core.takeoff` turi visas ne S2/S4 dalis, sąmatos tvarka: `prep`, `found`, `shell`, `stairs`, `roof`, `terrain`, `roofWindows`, `facade`, `interior`, `mep`.
  - **Inžinerija:** `mep` kviečia `N.Eng.quantities`, formulė nepakeista. Elektros taškų skaičius vidurkių atvejui skaičiuoja `elecCounts` – tos pačios taisyklės kaip S2 baldų cikle; tame cikle likę skaitikliai nebenaudojami, S2 juos išvalys.
  - **Fasadas:** `facade` per MC kabliuką ima `N.Core.facade.takeoff(p, X)` (core/facade.js), o `roof` gale prideda `N.Core.facade.roofLines(p)`.
  - **estimate.js:** ~230 eil., tik kainos ir core modulių sujungimas.
  - **Testas:** `tests/v2-takeoff.js` praneša, iš kur ateina sąmatos suma. 29 šablonų suma: N.Core.takeoff 75,8 %, angos 6,3 %, baldai 7,4 %, aplinka 6,0 %, priedai 4,5 %, ne core – 0,00 %.

### 11.3 „Vienas kiekis visur“: žiniaraštis, užsakymai, rangovų paketai (S5)

- **`N.BOM_LINES(p, est)` (quantities.js).** Bazinės kiekių eilutės sąmatos tvarka. Eilutės su `origin: 'takeoff'` (estimate.js `addT` jas pažymi) imamos iš `N.Core.derive(p).takeoff.lines` (D.takeoff) ir įkainojamos `N.Core.takeoff.priced(l)` – ta pati formulė kaip sąmatos `add()`. Kitos eilutės (angos, baldai, aplinka, priedai) ateina iš jų core modulių. Σ t = sąmatos suma.
- **Kas skaito tik iš jos.**
  - `N.BOM` (medžiagų žiniaraštis, CSV, XLSX): kiekis = eilutės kiekis × sąnaudos × daugiklis; pakuotės = ⌈kiekis ÷ pakuotė⌉.
  - `N.Orders` (grk.js, užsakymai tiekėjams).
  - `N.Trades` (rangovų paketų CSV).
  Kiekių pačios nebeperskaičiuoja.
- **S1 sijų, kolonų ir monolitinės perdangos išskaidymai** (SIJ-01/02, KOL-01, PER-01-MONO) nepakeisti: jų bazė – takeoff eilutės kiekis, `tag` ir daugiklis.
- **Testas `tests/v2-bom.js`**, 29 šablonai:
  - takeoff eilutės = D.takeoff (kodas, kiekis, tvarka);
  - Σ = sąmata ±0,05 €;
  - kiekvienos medžiagos bazinis kiekis = Σ kiekis × sąnaudos, pakuotės = ⌈÷⌉;
  - užsakymų kiekiai = `N.BOM_LINES`.
  Auksiniai vaizdai 29/29 (kiekiai nepakito).
