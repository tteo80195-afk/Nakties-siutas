# Interjeras – grafikos kartelė (1600×900, aukšta kokybė, šablonas dviaukstis-180)
Kadrai: `pries-*` ir `po-*` (`node tests/grafika-vidus-kadrai.js <žyma> high svetaine`).
Pakeista: augalai – lenktos lapų kortelės su gyslų normal žemėlapiu (8 rūšys: fikusas, kaučiukmedis, monstera, sansevjera, palmė, papartis, alyvmedis, orchidėja), vazonas su žeme, mulču ir lėkšte;
sofos audinys – metmenų / ataudų normal + roughness žemėlapis, siūlės ir sagos; kilimas – pluošto normal + roughness, apvadas ir kutai; smulkmenos ant staliukų (puodelis, žvakė, pultas, padėkliukas, vaisių dubuo).
Matavimai (swiftshader, ne tikras GPU): piešimo kvietimai 536 → 570 (+6 %), trikampiai 681 k → 662 k, kadro laikas – triukšmo ribose.

## 2 etapas (baldų grafika → 8/10)
`node tools/interjeras-kadrai.js <pries|po> high svetaine,sofa,stalas` – kadrai `*-v2-*` (1600×900): svetainė, arti sofos, arti staliuko, vakaras; `*-v2-matavimai.json` – kadro laikas (12 atvaizdavimų vidurkis), piešimo kvietimai, trikampiai.
Pakeista: audinio normal + roughness (pynė) sofose, kėdėse, pagalvėse; siūlės, apvadai su pyplyste ir sagos ant pagalvėlių (sofos sėdynės / atlošai, kėdės sėdynė ir atlošas, dekoratyvinės pagalvės); medienos rievių normal + roughness ir lako sluoksnis (clearcoat); juodo metalo kojos – šepetėlio roughness + metalness.
Matavimai (programinis atvaizdavimas, ne tikras GPU): kvietimų skaičius tas pats (581 → 581 svetainėje), trikampiai 678 289 → 678 449, kadro laikas triukšmo ribose.
Žinoma: terasos augalas (lauko „bush“ – aplinkos sritis) vis dar briauniuotas rutulys; kilimo pluoštas gerai matosi tik iš arti.
Vakaro kadras `po-v2-vakaras-lempa.jpg`: grindinės lempos švytėjimas (halo ryškesnis, 0,95 naktį vaikščiojant).

## 3 etapas – našumas: vidaus baldai iš lauko (piešimo kvietimai, aukšta kokybė, programinis atvaizdavimas)
Matavimas: kamera 7 m už namo ribos (4 šonai) ir viduje; `v._gfxStats.calls` po dviejų `_renderMain`. Kadrai `lod-pries-*` / `lod-po-*`, `lod-*-matavimai.json`.

| Šablonas / vieta | prieš | po | pokytis |
|---|---|---|---|
| dviaukstis-180, vakaras | 664 | 391 | −41 % |
| dviaukstis-180, pietūs | 668 | 416 | −38 % |
| dviaukstis-180, rytai | 693 | 412 | −41 % |
| dviaukstis-180, šiaurė | 703 | 417 | −41 % |
| dviaukstis-180, viduje | 236 | 173 | −27 % |
| seimos-100, vakarai | 382 | 246 | −36 % |
| seimos-100, pietūs | 395 | 258 | −35 % |
| seimos-100, rytai | 405 | 252 | −38 % |
| seimos-100, šiaurė | 410 | 258 | −37 % |
| seimos-100, viduje | 196 | 144 | −27 % |
| kiemo kadras `kiemas` (dviaukstis) | 748 | 440 | −41 % (kadro laikas 4,8 → 2,6 ms) |
| kiemo kadras `kiemas-siaure` | 758 | 446 | −41 % (4,8 → 2,1 ms) |

Kas pakeista (`parts3d/d-furn.js`): (1) toliau / iš lauko visos modelio dalys sujungiamos į VIENĄ tinklą su viršūnių spalvomis (1 kvietimas vietoj 4–8); (2) kai kamera už visų vidaus patalpų (be „Be stogo“ pjūvio) – nepiešiami daiktai, nuo kurių artimiausio lango (kuris žiūri į kamerą) toliau kaip 4,8 m (lubų – 6 m), smulkmenos (< 0,7 m) toliau kaip 8 m, viskas toliau kaip 30 m; (3) šviestuvų halo dieną nepiešiami. Viduje kokybė nekinta (LOD spindulys 16 m aukštoje kokybėje).

## 4 etapas – nauji daiktai gyvame plane
`SCENA=nauji node tools/interjeras-kadrai.js scena high nauji` – šablonas dviaukstis-180, į svetainę pridėti laikrodžiai (apvalus, gegutinis), pledas, žvakės ir žibintas ant staliuko, augintinio guolis, kačių draskyklė, žurnalų stovas, konsolė prie televizoriaus: `gyvas-planas-nauji-svetaine.jpg` (1600×900, aukšta kokybė; matosi mastelis ir kontaktiniai šešėliai).
