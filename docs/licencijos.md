# Trečiųjų šalių ištekliai ir licencijos

Leistinos licencijos ir taisyklės – `CLAUDE.md` („Trečiųjų šalių ištekliai ir licencijos“). Kiekvienas pridėtas failas įrašomas čia.

| Pavadinimas | Šaltinis | Licencija | Data | Kur naudojama |
|---|---|---|---|---|
| three-gpu-pathtracer 0.0.23 (© 2021 Garrett Johnson) | https://github.com/gkjohnson/three-gpu-pathtracer (npm `three-gpu-pathtracer@0.0.23`) | MIT – tekstas `app/vendor/pathtracer.min.js` antraštėje | 2026-12-13 (įtraukta), 2026-12-14 (antraštė) | `app/vendor/pathtracer.min.js` (sujungta su three-mesh-bvh į `window.THREE_PT`); fotorealistinis vaizdas (`renderPathTraced`, `parts3d/e-view.js`, `parts3d/e-pt.js`). Įkeliama tik atidarius nuotraukos langą |
| esbuild 0.28.2 (© 2020 Evan Wallace) – tik surinkimo įrankis, į programą nepatenka | https://github.com/evanw/esbuild (npm `esbuild@0.28.2`) | MIT | 2026-12-28 | `tools/surinkti.js` (devDependency) |
| three.js `app/vendor/three.min.js` (© 2010–2023 Three.js Authors) – **pakeista 2026-12-28:** pašalintas tik `console.warn` apie pasenusį `build/three.min.js` failą, kitas kodas nepaliestas | https://github.com/mrdoob/three.js | MIT – antraštė faile palikta | 2026-12-28 | `app/vendor/three.min.js` |
| three-mesh-bvh 0.7.8 (© 2018 Garrett Johnson) | https://github.com/gkjohnson/three-mesh-bvh (npm `three-mesh-bvh@0.7.8`) | MIT – tekstas `app/vendor/pathtracer.min.js` antraštėje | 2026-12-13 | tas pats failas, three-gpu-pathtracer priklausomybė |
| HDRI „Kloofendal 48d Partly Cloudy (Pure Sky)“, 2k, .hdr (Greg Zaal, Jarod Guest) | https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky (failas: https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/kloofendal_48d_partly_cloudy_puresky_2k.hdr) | CC0 | 2026-12-14 | `app/assets/hdri/kloofendal_48d_partly_cloudy_puresky_2k.rgbe.png` (2.2 MB; be nuostolių perkoduota iš .hdr į RGBE PNG – R, G, B, E baitai RGBA kanaluose, `tools/hdri-rgbe-png.py`; šaltinis `tools/hdri/kloofendal_48d_partly_cloudy_puresky_2k.hdr`). Dienos dangus fotorealistiniame vaizde (`ptLoadHdri` / `ptDecodeRgbePng` / `ptHdriSky`, `parts3d/e-pt.js`, `PT_HDRIS.partly`). Įkeliama tik kuriant fotorealistinį vaizdą dieną; saulės diskas pašalinamas programiškai, dangus pasukamas pagal saulės azimutą |
| QR kodo koduotojo algoritmas (Project Nayuki „QR Code generator library“, © Project Nayuki) | https://www.nayuki.io/page/qr-code-generator-library (https://github.com/nayuki/QR-Code-generator) | MIT – nuoroda ir licencijos pavadinimas `app/js/pdf-preview.js` antraštėje; kodas parašytas iš naujo (Reed–Solomon daliklis ir dauginimas GF(256), išdėstymo tvarka – pagal Nayuki aprašą), tik baitų režimas, M lygis, 1–10 versija | 2026-12-14 | `app/js/pdf-preview.js` (`N.QR`) – 3D peržiūros QR kodas kliento PDF (`app/js/pdf-client.js`) |
| ambientCG „Plaster001“ – albedo, normalės (OpenGL), šiurkštumas, 1K | https://ambientcg.com/view?id=Plaster001 (failas: https://ambientcg.com/get?file=Plaster001_1K-JPG.zip) | CC0 | 2026-12-14 | `app/assets/pbr/Plaster001_color.jpg`, `_normal.jpg`, `_rough.jpg` (perkoduota į JPG, 1024 px; normalės q88, kitos q80–82) – tinkas (fasado ir vidaus tinkas). Įkeliama tik kuriant nuotrauką / fotorealistinį vaizdą arba įjungus „Aukšta 3D kokybė“ (`parts3d/a-scan.js`), spalva – vartotojo pasirinkta |
| ambientCG „Concrete034“ – albedo, normalės (OpenGL), šiurkštumas, 1K | https://ambientcg.com/view?id=Concrete034 (failas: https://ambientcg.com/get?file=Concrete034_1K-JPG.zip) | CC0 | 2026-12-14 | `app/assets/pbr/Concrete034_color.jpg`, `_normal.jpg`, `_rough.jpg` (perkoduota į JPG, 1024 px; normalės q88, kitos q80–82) – betonas. Įkeliama tik kuriant nuotrauką / fotorealistinį vaizdą arba įjungus „Aukšta 3D kokybė“ (`parts3d/a-scan.js`), spalva – vartotojo pasirinkta |
| ambientCG „Bricks105“ – albedo, normalės (OpenGL), šiurkštumas, 1K | https://ambientcg.com/view?id=Bricks105 (failas: https://ambientcg.com/get?file=Bricks105_1K-JPG.zip) | CC0 | 2026-12-14 | `app/assets/pbr/Bricks105_color.jpg`, `_normal.jpg`, `_rough.jpg` (perkoduota į JPG, 1024 px; normalės q88, kitos q80–82) – plytos. Įkeliama tik kuriant nuotrauką / fotorealistinį vaizdą arba įjungus „Aukšta 3D kokybė“ (`parts3d/a-scan.js`), spalva – vartotojo pasirinkta |
| ambientCG „RoofingTiles014A“ – albedo, normalės (OpenGL), šiurkštumas, 1K | https://ambientcg.com/view?id=RoofingTiles014A (failas: https://ambientcg.com/get?file=RoofingTiles014A_1K-JPG.zip) | CC0 | 2026-12-14 | `app/assets/pbr/RoofingTiles014A_color.jpg`, `_normal.jpg`, `_rough.jpg` (perkoduota į JPG, 1024 px; normalės q88, kitos q80–82) – čerpės. Įkeliama tik kuriant nuotrauką / fotorealistinį vaizdą arba įjungus „Aukšta 3D kokybė“ (`parts3d/a-scan.js`), spalva – vartotojo pasirinkta |
| ambientCG „WoodSiding008“ – albedo, normalės (OpenGL), šiurkštumas, 1K | https://ambientcg.com/view?id=WoodSiding008 (failas: https://ambientcg.com/get?file=WoodSiding008_1K-JPG.zip) | CC0 | 2026-12-14 | `app/assets/pbr/WoodSiding008_color.jpg`, `_normal.jpg`, `_rough.jpg` (perkoduota į JPG, 1024 px; normalės q88, kitos q80–82) – medinės dailylentės (horizontalios ir vertikalios). Įkeliama tik kuriant nuotrauką / fotorealistinį vaizdą arba įjungus „Aukšta 3D kokybė“ (`parts3d/a-scan.js`), spalva – vartotojo pasirinkta |
| ambientCG „WoodFloor051“ – albedo, normalės (OpenGL), šiurkštumas, 1K | https://ambientcg.com/view?id=WoodFloor051 (failas: https://ambientcg.com/get?file=WoodFloor051_1K-JPG.zip) | CC0 | 2026-12-14 | `app/assets/pbr/WoodFloor051_color.jpg`, `_normal.jpg`, `_rough.jpg` (perkoduota į JPG, 1024 px; normalės q88, kitos q80–82) – parketas / laminatas. Įkeliama tik kuriant nuotrauką / fotorealistinį vaizdą arba įjungus „Aukšta 3D kokybė“ (`parts3d/a-scan.js`), spalva – vartotojo pasirinkta |
| ambientCG „Tiles107“ – albedo, normalės (OpenGL), šiurkštumas, 1K | https://ambientcg.com/view?id=Tiles107 (failas: https://ambientcg.com/get?file=Tiles107_1K-JPG.zip) | CC0 | 2026-12-14 | `app/assets/pbr/Tiles107_color.jpg`, `_normal.jpg`, `_rough.jpg` (perkoduota į JPG, 1024 px; normalės q88, kitos q80–82) – plytelės: plytelių paviršius imamas iš langelių vidaus ir sudedamas tikru katalogo dydžiu (pvz. 60×120 → 600×1200 mm, siūlė 3 mm, `scanTiles`) – pakeista (perdėliota) versija. Įkeliama tik kuriant nuotrauką / fotorealistinį vaizdą arba įjungus „Aukšta 3D kokybė“ (`parts3d/a-scan.js`), spalva – vartotojo pasirinkta |
| ambientCG „PavingStones128“ – albedo, normalės (OpenGL), šiurkštumas, 1K | https://ambientcg.com/view?id=PavingStones128 (failas: https://ambientcg.com/get?file=PavingStones128_1K-JPG.zip) | CC0 | 2026-12-14 | `app/assets/pbr/PavingStones128_color.jpg`, `_normal.jpg`, `_rough.jpg` (perkoduota į JPG, 1024 px; normalės q88, kitos q80–82) – trinkelės. Įkeliama tik kuriant nuotrauką / fotorealistinį vaizdą arba įjungus „Aukšta 3D kokybė“ (`parts3d/a-scan.js`), spalva – vartotojo pasirinkta |
| ambientCG „Grass004“ – albedo, normalės (OpenGL), šiurkštumas, 1K | https://ambientcg.com/view?id=Grass004 (failas: https://ambientcg.com/get?file=Grass004_1K-JPG.zip) | CC0 | 2026-12-14 | `app/assets/pbr/Grass004_color.jpg`, `_normal.jpg`, `_rough.jpg` (perkoduota į JPG, 1024 px) – veja. Įkeliama tik kuriant nuotrauką / fotorealistinį vaizdą arba įjungus „Aukšta 3D kokybė“ (`parts3d/a-scan.js`) |
| ambientCG „Wallpaper001A“ – albedo, normalės (OpenGL), šiurkštumas, 1K | https://ambientcg.com/view?id=Wallpaper001A (failas: https://ambientcg.com/get?file=Wallpaper001A_1K-JPG.zip) | CC0 | 2026-12-14 | `app/assets/pbr/Wallpaper001A_color.jpg`, `_normal.jpg`, `_rough.jpg` (perkoduota į JPG, 1024 px; normalės q88, kitos q82) – struktūriniai (vinilo, flizelino) tapetai: parduotuvės apdaila MAT-APD-T01…T03 (`data/materials/sets.json`, E7). Tikras dydis ambientCG nenurodytas – 1 × 1 m prielaida. Įkeliama tik kuriant nuotrauką / fotorealistinį vaizdą arba įjungus „Aukšta 3D kokybė“ (`parts3d/a-scan.js`), spalva – iš katalogo |
| Procedūrinės tekstūros (lentos, eglutė, plytelės, tinkas, betonas, dailylentės, čerpės, skarda, žolė, trinkelės, žvyras) – projekto kodas | `parts3d/a-pbr.js` (šioje repozitorijoje) | own | 2026-12-13 | Visos medžiagos be skenuoto rinkinio ir atsarginis vaizdas, kol skenuotas neįkeltas; medžiagų kataloge `source.license: "own"` (E7) |
| Medžiagų katalogas, lizdai, paletės ir medžiagų taisyklės – projekto duomenys | `data/materials/*.json`, `data/materials/legacy/*.json`, `data/palettes/*.json`, `data/rules/materials/*.json` → `app/js/core/materials-data.js` (`node tools/materials-gen.js`) | own | 2026-12-14 | `app/js/core/materials.js` (N.Core.materials, E7). Kiekvienas įrašas turi `source.license` ∈ {CC0, MIT, Zlib, own}; CC0 įrašai nurodo aukščiau išvardytus ambientCG rinkinius (`data/materials/sets.json`, tikri matmenys mm), `own` – procedūrinė tekstūra (`parts3d/a-pbr.js`) arba nevizualinė sluoksnio medžiaga. Tikrina `tests/materials.node.js` |

| HDRI „Kloofendal 43d Clear (Pure Sky)“, 2k, .hdr (Greg Zaal) | https://polyhaven.com/a/kloofendal_43d_clear_puresky (failas: https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/kloofendal_43d_clear_puresky_2k.hdr) | CC0 | 2026-12-14 | `app/assets/hdri/kloofendal_43d_clear_puresky_2k.rgbe.png` (1.5 MB; be nuostolių perkoduota iš .hdr į RGBE PNG – R, G, B, E baitai RGBA kanaluose, `tools/hdri-rgbe-png.py`; šaltinis `tools/hdri/kloofendal_43d_clear_puresky_2k.hdr`). Fotorealistinio vaizdo dangus „Giedra“ (`PT_HDRIS.clear`, `parts3d/e-pt.js`, REN-03). Įkeliama tik kuriant fotorealistinį vaizdą su šiuo dangumi; saulės diskas pašalinamas programiškai, dangus pasukamas pagal saulės azimutą ir projekto šiaurę |
| HDRI „Kloofendal Overcast (Pure Sky)“, 2k, .hdr (Greg Zaal) | https://polyhaven.com/a/kloofendal_overcast_puresky (failas: https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/kloofendal_overcast_puresky_2k.hdr) | CC0 | 2026-12-14 | `app/assets/hdri/kloofendal_overcast_puresky_2k.rgbe.png` (1.6 MB; be nuostolių perkoduota iš .hdr į RGBE PNG – R, G, B, E baitai RGBA kanaluose, `tools/hdri-rgbe-png.py`; šaltinis `tools/hdri/kloofendal_overcast_puresky_2k.hdr`). Fotorealistinio vaizdo dangus „Debesuota“ (`PT_HDRIS.overcast`, `parts3d/e-pt.js`, REN-03). Įkeliama tik kuriant fotorealistinį vaizdą su šiuo dangumi; saulės diskas pašalinamas programiškai, dangus pasukamas pagal saulės azimutą ir projekto šiaurę |
| HDRI „Qwantani Sunset (Pure Sky)“, 2k, .hdr (Greg Zaal, Jarod Guest) | https://polyhaven.com/a/qwantani_sunset_puresky (failas: https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/qwantani_sunset_puresky_2k.hdr) | CC0 | 2026-12-14 | `app/assets/hdri/qwantani_sunset_puresky_2k.rgbe.png` (1.4 MB; be nuostolių perkoduota iš .hdr į RGBE PNG – R, G, B, E baitai RGBA kanaluose, `tools/hdri-rgbe-png.py`; šaltinis `tools/hdri/qwantani_sunset_puresky_2k.hdr`). Fotorealistinio vaizdo dangus „Auksinė valanda“ (`PT_HDRIS.golden`, `parts3d/e-pt.js`, REN-03). Įkeliama tik kuriant fotorealistinį vaizdą su šiuo dangumi; saulės diskas pašalinamas programiškai, dangus pasukamas pagal saulės azimutą ir projekto šiaurę |
| HDRI „Qwantani Dusk 2 (Pure Sky)“, 2k, .hdr (Greg Zaal, Jarod Guest) | https://polyhaven.com/a/qwantani_dusk_2_puresky (failas: https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/qwantani_dusk_2_puresky_2k.hdr) | CC0 | 2026-12-14 | `app/assets/hdri/qwantani_dusk_2_puresky_2k.rgbe.png` (1.7 MB; be nuostolių perkoduota iš .hdr į RGBE PNG – R, G, B, E baitai RGBA kanaluose, `tools/hdri-rgbe-png.py`; šaltinis `tools/hdri/qwantani_dusk_2_puresky_2k.hdr`). Fotorealistinio vaizdo dangus „Prieblanda“ (`PT_HDRIS.dusk`, `parts3d/e-pt.js`, REN-03). Įkeliama tik kuriant fotorealistinį vaizdą su šiuo dangumi; saulės diskas pašalinamas programiškai, dangus pasukamas pagal saulės azimutą ir projekto šiaurę |
| HDRI „Snow Field (Pure Sky)“, 2k, .hdr (Jarod Guest, Sergej Majboroda) | https://polyhaven.com/a/snow_field_puresky (failas: https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/snow_field_puresky_2k.hdr) | CC0 | 2026-12-14 | `app/assets/hdri/snow_field_puresky_2k.rgbe.png` (1.3 MB; be nuostolių perkoduota iš .hdr į RGBE PNG – R, G, B, E baitai RGBA kanaluose, `tools/hdri-rgbe-png.py`; šaltinis `tools/hdri/snow_field_puresky_2k.hdr`). Fotorealistinio vaizdo dangus „Žiemos debesuota“ (`PT_HDRIS.winter`, `parts3d/e-pt.js`, REN-03). Įkeliama tik kuriant fotorealistinį vaizdą su šiuo dangumi; saulės diskas pašalinamas programiškai, dangus pasukamas pagal saulės azimutą ir projekto šiaurę |
| ambientCG „CorrugatedSteel007A“ – albedo, normalės (OpenGL), šiurkštumas, 1K | https://ambientcg.com/view?id=CorrugatedSteel007A (failas: https://ambientcg.com/get?file=CorrugatedSteel007A_1K-JPG.zip) | CC0 | 2026-12-14 | `app/assets/pbr/CorrugatedSteel007A_color.jpg`, `_normal.jpg`, `_rough.jpg` (perkoduota į JPG, 1024 px; normalės q88, kitos q82) – metalinis stogas ir metalinės fasado kasetės (`tex: 'seam'`). Įkeliama tik kuriant nuotrauką / fotorealistinį vaizdą arba įjungus „Aukšta 3D kokybė“ (`parts3d/a-scan.js`), spalva – vartotojo pasirinkta |
| Pavyzdinis katalogo rinkinys (203 prekės, 11 kategorijų) – projekto duomenys, išgalvoti gamintojai ir parduotuvės, nuorodos tik į example.com | `data/katalogas/pavyzdys.csv` (šioje repozitorijoje) | own | 2026-12-14 | Katalogo grafikos peržiūra `app/katalogas-grafika.html` (`app/js/katgfx/grid.js`), testas `tests/katgfx-katalogas.js`; formatas – `docs/katalogas-grafika.md`. Vaizdai kuriami procedūriškai, nuotraukų nėra |
| Prekių faktai (pavadinimas, matmenys, spalva, kaina, nuoroda, data) | ikea.com/lt, senukai.lt ir kt. parduotuvės (per paieškos chatus ir `data/catalog/ik/*.csv`) | faktai, ne turinys | 2026-12-19 | `app/js/ik-data-*.js` (tools/interjeras-gen.js). Nuotraukų ir aprašymų nekopijuojame; 3D modeliai – savi, procedūriniai. |
| Namų projektų skaičiai (naudingas ir užstatymo plotas, išoriniai matmenys, aukštai, rūsys, miegamieji, plano forma, stogo tipas ir nuolydis, kambarių sąrašas) – 154 realūs namai (informatorių surinkti, sablonai-01…07.csv) | lipinscy.pl (M&L Lipińscy), pro-arte.pl, architecturaldesigns.com, muratorprojekty.pl, domiporta.pl, theplancollection.com, eurodom.pl – vieši projektų puslapiai; nuorodos – `data/informatoriai/sablonai-*.csv` stulpelis „nuoroda“ | faktai, ne turinys | 2026-12-20 | `app/js/p-sablonai-inf.js` (tools/sablonai-import.js): šablonai atkuriami mūsų kūrėju (N.TplPlus) tik pagal skaičius. Brėžinių, nuotraukų, vizualizacijų ir aprašymų nekopijuojame. |

### E13 – 10 etaloninių namų faktai (P, 2026-12-20)

Tik skaičiai ir faktai (plotai, matmenys, aukščiai, stogo tipas ir kampas, patalpų sąrašai) iš viešų projektų puslapių; paveikslėliai ir brėžiniai nekopijuoti. Naudojama: `data/etalonai-10/` (projektai ir `saltiniai.json`), `tools/etalonai-10.js`, `tests/p-etalonai-10.js`, `docs/reports/etalonai-10.md`.

| Pavadinimas | Šaltinis | Licencija | Data | Kur naudojama |
|---|---|---|---|---|
| Zuza 333 (Archeton) – techniniai duomenys | https://www.domiporta.pl/projekty-domow/projekt/zuza-333 | faktai, ne turinys | 2026-12-20 | data/etalonai-10/01-zuza-333.json |
| Trypolis (Pro-Arte) – patalpų plotai, kampas, aukštis | https://pro-arte.pl/projekty-domow/417/trypolis/drukuj | faktai, ne turinys | 2026-12-20 | data/etalonai-10/02-trypolis.json |
| Igor Polo 656 (Archeton) – techniniai duomenys, aprašymo patalpos | https://www.domiporta.pl/projekty-domow/projekt/igor_polo-656 | faktai, ne turinys | 2026-12-20 | data/etalonai-10/03-igor-polo.json |
| Plan 42477DB (Architectural Designs) – plotai pagal aukštus, matmenys, aukščiai | https://www.architecturaldesigns.com/house-plans/modern-3-bedroom-house-plan-with-balcony-and-drive-under-garage-42477db | faktai, ne turinys | 2026-12-20 | data/etalonai-10/04-42477db.json |
| Izolda 638 – techniniai duomenys, aprašymo patalpos | https://www.domiporta.pl/projekty-domow/projekt/izolda-638 | faktai, ne turinys | 2026-12-20 | data/etalonai-10/05-izolda.json |
| Plan 44150TD (Architectural Designs) – puslapis 2026-12-20 grąžino 404; faktai iš `etalonai.csv` (informatoriai, 2026-11-30) ir paieškos santraukos | https://www.architecturaldesigns.com/house-plans/multi-level-modern-house-plan-for-the-rear-sloping-lot-44150td | faktai, ne turinys | 2026-12-20 | data/etalonai-10/06-44150td.json |
| Plan 57273HA (Architectural Designs) – plotai, garažai, aukščiai, nuolydžiai | https://www.architecturaldesigns.com/house-plans/57273HA | faktai, ne turinys | 2026-12-20 | data/etalonai-10/07-57273ha.json |
| Plan 48308FM (Architectural Designs) – plotai, lubų aukščiai, slaptas kambarys | https://www.architecturaldesigns.com/house-plans/secret-room-in-the-study-48308fm | faktai, ne turinys | 2026-12-20 | data/etalonai-10/08-48308fm.json |
| KOGE II (M&L Lipińscy) – PDF lapas: patalpų plotai, užstatymas, kalvis, kampas | https://lipinscy.pl/uploads/pdfs/koge-ii/ | faktai, ne turinys | 2026-12-20 | data/etalonai-10/09-koge-ii.json |
| Plan 370005SEN (Architectural Designs) – plotai, garažas, terasos, stogas | https://architecturaldesigns.com/house-plans/contemporary-oasis-house-plan-with-roof-top-terrace-370005sen | faktai, ne turinys | 2026-12-20 | data/etalonai-10/10-370005sen.json |
| Apdailos faktai: grindjuostės, palangės (aliuminio, skardos, akmens, PVC), laiptų dalys (balustrai, stulpai, turėklai, sraigtiniai / moduliniai komplektai), slaptų durų kainos, RAL / NCS spalvų (apytikslės ekrano) reikšmės, lubų darbų kainų orientyrai | parduotuvių ir gamintojų puslapiai (Dolle, Edelstahl Trummer, Doorstore.ie, Eclisse ir LT parduotuvės), paslaugos.lt skelbimai, Wikipedia RAL / NCS lentelės – `data/materials/apdaila/*.csv` | faktai, ne turinys (pavadinimas, gamintojas, matmenys, kaina, nuoroda, data); nuotraukos ir aprašymai nekopijuoti | 2026-12-20 |
| Sklypų kadastro ribos – VĮ Registrų centras, Nekilnojamojo turto kadastro atviri duomenys (INSPIRE „Cadastral Parcels“, Statybos sektoriaus plėtros agentūra), © VĮ Registrų centras | https://www.geoportal.lt/geoportal/atviri-duomenys · WFS `https://www.inspire-geoportal.lt/geoserver/cp/wfs` (sluoksnis `cp:CP.CadastralParcel`, laukas `label` – kadastro Nr., versija 2026-12-01) | **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/) – savininko sprendimas 2026-12-20: leidžiama su aiškia šaltinio nuoroda. Reikalavimai: nurodyti autorių, licenciją, pakeitimus | 2026-12-20 | Duomenys neįtraukti į repozitoriją; vartotojo įvesto numerio kontūras imamas vykdymo metu (`app/js/siteplan.js` `N.Cadastre`, `tools/kadastras.js`). Šaltinio eilutė rodoma sklypo plane ir dialoge, įrašoma `p.site.cadastre.att`; pakeitimas – perprojektavimas į plano koordinates. Pastaba: INSPIRE rinkinio metaduomenys nurodo „otherRestrictions“, o CC BY 4.0 nurodyta Registrų centro atvirų duomenų puslapyje geoportal.lt – jei pasikeistų sąlygos, išjungti. |
| Baldų, šviestuvų, vonios įrangos ir virtuvės 3D variantai (kainos lygiai, fasado stiliai) | – | savi procedūriniai modeliai ir medžiagos (three.js MeshStandard/Physical, tekstūros generuojamos kode); išorinių CC0 failų nenaudojama | 2026-12-21 | parts3d/d-furn.js, d4-kitchen.js, d5-interjeras.js |

## Bibliotekos ir šriftai: OFL, Apache 2.0, BSD (P, 2026-12-28)

Radinys – `docs/reports/licencijos-auditas.md` (KOKYBĖ); įrašyti nurodė koordinatorius (2026-12-28). Visos leidžia komercinį naudojimą, jei paliekamas licencijos ir autorių tekstas.

| Pavadinimas | Šaltinis | Licencija | Data | Kur naudojama |
|---|---|---|---|---|
| Work Sans (Regular, Bold) – © 2019 The Work Sans Project Authors | https://github.com/weiweihuanghuang/Work-Sans | SIL OFL 1.1 – visas tekstas `app/vendor/fonts/OFL.txt` | 2026-12-28 (įrašyta) | `app/vendor/fonts/WorkSans-*.ttf` → PDF (`app/js/export.js`) |
| Inter – © The Inter Project Authors | https://github.com/rsms/inter (kraunama iš https://fonts.googleapis.com) | SIL OFL 1.1 – https://openfontlicense.org ; failo repozitorijoje nėra | 2026-12-28 (įrašyta) | sąsajos šriftas (`app/index.html`) |
| pdf.js 3.11.174 – © 2023 Mozilla Foundation | https://github.com/mozilla/pdf.js | Apache License 2.0 – pranešimas failų antraštėse, visas tekstas http://www.apache.org/licenses/LICENSE-2.0 ; failai nekeisti | 2026-12-28 (įrašyta) | `app/vendor/pdf.min.js`, `pdf.worker.min.js` → PDF planų skaitymas |
| jsPDF 2.5.1 – © 2010–2021 James Hall, yWorks GmbH, Lukas Holländer ir kt. | https://github.com/parallax/jsPDF | MIT – antraštė faile | 2026-12-28 (įrašyta) | `app/vendor/jspdf.umd.min.js` → PDF eksportas |
| jsPDF viduje: JPEG koduotuvas – © 2008 Adobe Systems Incorporated | tas pats failas (nuo 232 eil.) | BSD 3-Clause – tekstas žemiau ir faile | 2026-12-28 (įrašyta) | paveikslai PDF |
| glslSmartDeNoise – © 2018–2019 Michele Morrone | https://github.com/BrutPitt/glslSmartDeNoise | BSD 2-Clause – tekstas žemiau, pranešimas `app/vendor/pathtracer.min.js` (~4229 eil.) | 2026-12-28 (įrašyta) | foto režimo triukšmo šalinimas |

**BSD 2-Clause (glslSmartDeNoise):**

```
Copyright (c) 2018-2019 Michele Morrone
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.
2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR
ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES
(INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES;
LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON
ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
(INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

**BSD 3-Clause (Adobe JPEG koduotuvas, jsPDF dalis; nukopijuota iš failo):**

```
Copyright (c) 2008, Adobe Systems Incorporated
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are
met:

* Redistributions of source code must retain the above copyright notice,
this list of conditions and the following disclaimer.

* Redistributions in binary form must reproduce the above copyright
notice, this list of conditions and the following disclaimer in the
documentation and/or other materials provided with the distribution.

* Neither the name of Adobe Systems Incorporated nor the names of its
contributors may be used to endorse or promote products derived from
this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS
IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO,
THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR
PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT OWNER OR
CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL,
EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO,
PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR
PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF
LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING
NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```
