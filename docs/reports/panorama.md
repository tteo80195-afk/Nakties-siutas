# 360° panoramos ir virtuali ekskursija

Kodas:

| Failas | Paskirtis |
|---|---|
| `parts3d/d3-pano.js` | savas IIFE, išplečia `N.View3D.prototype`: `renderPano360`, `renderTour`, `panoMaxWidth`; `N.Pano`: `tourPlan`, `gpanoXmp`, `addXmp`, `readGPano` |
| `app/js/pano-ui.js` | mygtukas „360°“ 3D įrankių juostoje, dialogas, peržiūra, HTML eksportas |
| `parts3d/e-view.js` | vienas naujas `renderPathTraced` parametras `vignette` (numatyta 0,18 kaip anksčiau) |

C1 failų (`e-pt.js`, `vendor/pathtracer`) nekeista – jie tik kviečiami.

## Kaip kuriama

- **Taškas:** akių aukštis 1,6 m. Ekskursijoje taškas parenkamas kiekviename pagrindiniame kambaryje: laisviausia vieta toliau nuo sienų ir baldų, arčiau vidurio (`_walkShot` freePoint logika). Į ekskursiją neįtraukiami WC, drabužinė, sandėliukas, techninė, skalbykla, garažas ir patalpos < 3 m².
- **Kubo sienelės:** 6 sienelės, kiekviena su apsaugine juosta (tan pusės kampo 1,2).
  - Greitas režimas – tas pats kaupimas kaip nuotraukos dialoge (`ACC_FS` – SSAO + švelnūs šešėliai, `FINAL_FS` – ACES tonai), 16 kadrų sienelei.
  - Saulės disko taškai visoms sienelėms vienodi (halton), todėl šešėlių kraštai siūlėse sutampa.
- **Projekcija:** šeideris perkelia sieneles į ekvidistantinę 2:1 projekciją (HalfFloat), tada tonai ir JPG.
  - 4096×2048 numatyta; 8192×4096, jei leidžia vaizdo plokštė (`MAX_TEXTURE_SIZE`, `MAX_RENDERBUFFER_SIZE`, `MAX_VIEWPORT_DIMS` ≥ 8192).
- **„Kokybiškas“ režimas:** kiekvienai sienelei kviečiamas C1 `renderPathTraced`.
  - Be vinjetės; ekspozicija nustatoma pirmajai sienelei ir taikoma visoms.
  - Sienelė be mėginių kartojama su dvigubu laiku. Jei ir tada mėginių nėra, sąsaja pereina į greitą režimą.
- **XMP GPano** (APP1 po JFIF): ProjectionType = equirectangular, UsePanoramaViewer = True, FullPano / CroppedArea… = tikri matmenys, PoseHeadingDegrees pagal šiaurės kryptį, InitialViewHeading – į kambario vidurį.
- **Peržiūra:**
  - savarankiška WebGL funkcija (be three.js): tempimas, ratukas ir dviejų pirštų priartinimas, rodyklių klavišai;
  - durų rodyklės su kito kambario pavadinimu; spustelėjus – sukimasis į duris, priartinimas ir užtemimas, atvykus žiūrima ėjimo kryptimi;
  - mažasis planas su vieta ir žiūrėjimo sektoriumi, kambarių mygtukai, aukštų mygtukai.
- **HTML eksportas:** viena byla – ta pati peržiūros funkcija, plano duomenys ir panoramos kaip JPG base64 (su GPano, ≤ 4096). Atsidaro be interneto; jei naršyklė neturi WebGL, rodoma plokščia panorama.

## Įrodymai – `tests/panorama.js` (SwiftShader, be vaizdo plokštės)

| Patikra | Rezultatas |
|---|---|
| 4096×2048 greitas, 16 kadrų sienelei (sienelė 1354 px su juosta) | **77,6 s**, 0,83 MB |
| 8192×4096 (4 kadrai sienelei) | 88 s, 3,46 MB |
| Kokybiškas 1024×512 (12 mėginių sienelei) | 585 s (SwiftShader; su tikra vaizdo plokšte – minutės) |
| Pilna ekskursija seimos-100: 7 panoramos 4096 (8 kadrai) | 299 s (42,7 s panoramai), **HTML 8,1 MB** (JPG vid. 0,87 MB) |

**Siūlės.** Matuojamas vidutinis šviesumo (0–255) skirtumas per siūlę („šuolis“ = skirtumas per siūlę − skirtumas tarp gretimų taškų). Kontrolė – sienelių viduriai. Abu matavimai yra ties JPEG 8×8 blokų riba, todėl lyginami tarpusavyje.

| | Šoninės siūlės | Kontrolė | Viršaus / apačios siūlė | Kontrolė |
|---|---|---|---|---|
| Greitas 4096 | 0,82 | 0,65 | −0,01 / 0,63 | −0,01 / −0,10 |
| Kokybiškas 1024 | 1,46 | 0,23 | 0,49 / 0,80 | −0,08 / 0,13 |

Riba – 1,5 (greitas) ir 4 (kokybiškas) – PASS. Kairys ir dešinys kraštai (u = 0/1) sutampa.

**GPano.** Savas baitų skaitytuvas: 1 XMP segmentas, ProjectionType = equirectangular, Full/Cropped = 4096×2048 = SOF matmenys. exiftool aplinkoje neįdiegtas – testas jį naudoja, jei yra.

**Ekskursijos perėjimai** (pele spaudžiama durų rodyklė, 3 kartus kiekviename šablone; tikrinamas kambarys, pavadinimas ir plano žymeklis):

| Šablonas | Panoramos | Rodyklės | Perėjimai |
|---|---|---|---|
| seimos-100 | 7 | 12 | 3/3 |
| dviaukstis-180 (2 aukštai) | 11 | 16 | 3/3 |
| vila-220 (2 aukštai) | 14 | 22 | 3/3 |

**HTML be interneto** (file://, visi tinklo užklausimai blokuojami), kompiuteris 1280×800 ir telefonas 390×844 (lietimas):
- atsidaro, durų rodyklė veda į kitą kambarį, tempimas suka vaizdą;
- tinklo užklausų 0, klaidų 0.

Ekrano nuotraukos:
- `panorama-dialogas.png` – mygtukas „360°“ ir dialogas;
- `panorama-ekskursija.png` – peržiūra programoje;
- `panorama-html-kompiuteris.png`, `panorama-html-telefonas.png` – eksportuotas HTML;
- `panorama-4096-mazesne.jpg` – pati panorama (sumažinta).

## Ribojimai

- Kambariai, į kuriuos patenkama tik per neįtrauktą patalpą (pvz., šeimininkų vonia per drabužinę), neturi durų rodyklės – pasiekiami per kambarių mygtukus ir planą.
- Tarp aukštų laiptų rodyklių nėra – aukštas keičiamas mažojo plano mygtukais.
- Kokybiškas režimas be vaizdo plokštės labai lėtas.
