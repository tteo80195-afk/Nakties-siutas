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
